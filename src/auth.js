import { bad, json, readJson, str, rand, sha256, hashPw, safeEq, checkPassword, limit, ip, b64 } from "./util.js";
import { saveOwned } from "./owned.js";
import { purgeUserFiles } from "./media.js";
const NAME_RE = /^[A-Za-z0-9_]{3,30}$/;
const PREF_KEYS = { theme: ["system", "light", "dark"], accent: ["indigo", "saffron", "teal", "rose"], fs: [14, 16, 19, 22], density: ["comfortable", "compact"], motion: ["full", "reduced"], sound: [true, false], notify: [true, false], autodl: [true, false],
  nmsg: [true, false], nlike: [true, false], ncomment: [true, false], nfollow: [true, false], ncall: [true, false], quiet: [true, false], qfrom: Array.from({ length: 24 }, (_, i) => i), qto: Array.from({ length: 24 }, (_, i) => i) };
export const userView = (u) => ({ username: u.username, display_name: u.display_name || u.username, bio: u.bio || "", avatar: u.avatar_key || null });
export const isAdmin = (env, u) => !!(env.ADMIN_USERNAMES && u && String(env.ADMIN_USERNAMES).toLowerCase().split(",").map((x) => x.trim()).filter(Boolean).includes(String(u.username).toLowerCase()));
export const jamilOn = (env) => !!(env.JAMIL_CLIENT_ID && env.JAMIL_AUTH_URL && env.JAMIL_TOKEN_URL && env.JAMIL_USERINFO_URL);

export async function authenticate(env, req, url) {
  const h = req.headers.get("authorization") || "";
  const tok = h.startsWith("Bearer ") ? h.slice(7) : url.searchParams.get("token") || "";
  if (!/^[a-f0-9]{64}$/.test(tok)) return null;
  const row = await env.DB.prepare("SELECT s.id sid, s.last_used, u.id, u.username, u.display_name, u.bio, u.avatar_key, u.suspended FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?").bind(await sha256(tok)).first();
  if (!row || row.suspended) return null;
  if (Date.now() - row.last_used > 600000) await env.DB.prepare("UPDATE sessions SET last_used=? WHERE id=?").bind(Date.now(), row.sid).run();
  return row;
}
export async function newSession(env, req, uid, ok = true) {
  const token = rand(32), now = Date.now(), ua = (req.headers.get("user-agent") || "").slice(0, 120);
  await env.DB.batch([env.DB.prepare("INSERT INTO sessions(user_id,token_hash,ua,created,last_used) VALUES(?,?,?,?,?)").bind(uid, await sha256(token), ua, now, now),
    env.DB.prepare("INSERT INTO login_events(user_id,ua,ok,created) VALUES(?,?,1,?)").bind(uid, ua, now)]);
  return token;
}
export async function createUser(env, name, pwHash, salt, display, jamilId = null) {
  const now = Date.now();
  const r = await env.DB.prepare("INSERT INTO users(username,pw_hash,pw_salt,display_name,jamil_id,created) VALUES(?,?,?,?,?,?)").bind(name, pwHash, salt, display, jamilId, now).run();
  const uid = r.meta.last_row_id;
  const room = await env.DB.prepare("INSERT INTO rooms(kind,title,created_by,created) VALUES('saved','پیام‌های ذخیره‌شده',?,?)").bind(uid, now).run();
  await env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,'admin',?)").bind(room.meta.last_row_id, uid, now).run();
  return uid;
}
export async function register(c) {
  if (jamilOn(c.env)) bad("ثبت‌نام فقط از طریق «ورود با جمیل» ممکن است", 403);
  await limit(c.env, "reg:" + ip(c.req), 10);
  const b = await readJson(c.req), name = str(b.username, 30);
  if (!NAME_RE.test(name)) bad("نام کاربری باید ۳ تا ۳۰ حرف انگلیسی، عدد یا _ باشد");
  checkPassword(b.password);
  if (await c.env.DB.prepare("SELECT 1 FROM users WHERE username=?").bind(name).first()) bad("این نام کاربری گرفته شده است", 409);
  const salt = rand(16); let uid;
  try { uid = await createUser(c.env, name, await hashPw(b.password, salt), salt, str(b.display_name, 60)); } catch { bad("این نام کاربری گرفته شده است", 409); }
  const user = await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE id=?").bind(uid).first();
  return json({ token: await newSession(c.env, c.req, uid), user: userView(user) }, 201);
}
/* ---- TOTP (RFC 6238) ---- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const b32enc = (u8) => { let bits = "", o = ""; for (const b of u8) bits += b.toString(2).padStart(8, "0"); for (let i = 0; i < bits.length; i += 5) o += B32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)]; return o; };
const b32dec = (s) => { let bits = ""; for (const ch of s) bits += B32.indexOf(ch).toString(2).padStart(5, "0"); const o = []; for (let i = 0; i + 8 <= bits.length; i += 8) o.push(parseInt(bits.slice(i, i + 8), 2)); return new Uint8Array(o); };
async function totpAt(secret, counter) {
  const key = await crypto.subtle.importKey("raw", b32dec(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8); new DataView(buf).setBigUint64(0, BigInt(counter));
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf)), o = h[19] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000).padStart(6, "0");
}
async function verifyTotp(secret, code) { const c = Math.floor(Date.now() / 30000); code = String(code || "").trim(); for (const d of [-1, 0, 1]) if (safeEq(await totpAt(secret, c + d), code)) return true; return false; }
export async function totpSetup(c) {
  const secret = b32enc(crypto.getRandomValues(new Uint8Array(20)));
  await c.env.DB.prepare("UPDATE users SET totp_secret=?,totp_on=0 WHERE id=?").bind(secret, c.user.id).run();
  return json({ secret, uri: `otpauth://totp/BIXAPP:${c.user.username}?secret=${secret}&issuer=BIXAPP` });
}
export async function totpEnable(c) {
  const u = await c.env.DB.prepare("SELECT totp_secret FROM users WHERE id=?").bind(c.user.id).first();
  if (!u.totp_secret) bad("ابتدا راه‌اندازی را شروع کنید");
  await limit(c.env, "totp:" + c.user.id, 8);
  if (!(await verifyTotp(u.totp_secret, (await readJson(c.req)).code))) bad("کد اشتباه است", 403);
  await c.env.DB.prepare("UPDATE users SET totp_on=1 WHERE id=?").bind(c.user.id).run();
  return json({ ok: true });
}
export async function totpDisable(c) {
  const u = await c.env.DB.prepare("SELECT pw_hash,pw_salt,jamil_id,totp_secret FROM users WHERE id=?").bind(c.user.id).first(), b = await readJson(c.req);
  const okPw = !u.jamil_id && safeEq(await hashPw(String(b.password || ""), u.pw_salt), u.pw_hash), okCode = u.totp_secret && (await verifyTotp(u.totp_secret, b.code));
  if (!okPw && !okCode) bad("رمز یا کد درست نیست", 403);
  await c.env.DB.prepare("UPDATE users SET totp_on=0,totp_secret=NULL WHERE id=?").bind(c.user.id).run();
  return json({ ok: true });
}
export async function login(c) {
  const b = await readJson(c.req), name = str(b.username, 30);
  await limit(c.env, "login:" + ip(c.req), 10); await limit(c.env, "loginu:" + name.toLowerCase(), 10);
  const u = await c.env.DB.prepare("SELECT * FROM users WHERE username=? AND jamil_id IS NULL").bind(name).first();
  const given = await hashPw(String(b.password || ""), u ? u.pw_salt : "0".repeat(32));
  if (!u || !safeEq(given, u.pw_hash)) bad("نام کاربری یا رمز عبور اشتباه است", 401);
  if (u.suspended) bad("این حساب توسط مدیر مسدود شده است", 403);
  if (u.totp_on && !(await verifyTotp(u.totp_secret, b.code))) return json({ error: "کد تأیید دو مرحله‌ای را وارد کنید", need_2fa: true }, 401);
  if (u.deactivated) await c.env.DB.prepare("UPDATE users SET deactivated=0 WHERE id=?").bind(u.id).run();
  return json({ token: await newSession(c.env, c.req, u.id), user: userView(u) });
}
export async function logout(c) { await c.env.DB.prepare("DELETE FROM sessions WHERE id=?").bind(c.user.sid).run(); return json(null, 204); }
export async function me(c) {
  if (c.req.method === "PATCH") {
    const b = await readJson(c.req);
    if ("display_name" in b) await c.env.DB.prepare("UPDATE users SET display_name=? WHERE id=?").bind(str(b.display_name, 60), c.user.id).run();
    if ("bio" in b) await c.env.DB.prepare("UPDATE users SET bio=? WHERE id=?").bind(str(b.bio, 200), c.user.id).run();
    if ("website" in b) { const w = str(b.website, 200); if (w && !/^https?:\/\/[^\s]+$/i.test(w)) bad("نشانی وب‌سایت معتبر نیست"); await c.env.DB.prepare("UPDATE users SET website=? WHERE id=?").bind(w, c.user.id).run(); }
    if ("avatar" in b) { if (b.avatar && !(await saveOwned(c.env, c.user.id, b.avatar, "image/"))) bad("تصویر پیدا نشد", 404); await c.env.DB.prepare("UPDATE users SET avatar_key=? WHERE id=?").bind(b.avatar || null, c.user.id).run(); }
  }
  const u = await c.env.DB.prepare("SELECT username,display_name,bio,website,avatar_key,prefs,private,dm_policy,hide_seen,totp_on,jamil_id,email,phone FROM users WHERE id=?").bind(c.user.id).first();
  return json({ ...userView(u), website: u.website, prefs: JSON.parse(u.prefs), private: !!u.private, dm_policy: u.dm_policy, hide_seen: !!u.hide_seen, totp_on: !!u.totp_on, jamil: !!u.jamil_id, verified: !!u.jamil_id, email: u.email || null, phone: u.phone || null, admin: isAdmin(c.env, c.user) });
}
export async function privacy(c) {
  const b = await readJson(c.req);
  if ("private" in b) await c.env.DB.prepare("UPDATE users SET private=? WHERE id=?").bind(b.private ? 1 : 0, c.user.id).run();
  if ("hide_seen" in b) await c.env.DB.prepare("UPDATE users SET hide_seen=? WHERE id=?").bind(b.hide_seen ? 1 : 0, c.user.id).run();
  if ("dm_policy" in b) { if (!["all", "following"].includes(b.dm_policy)) bad("مقدار نامعتبر"); await c.env.DB.prepare("UPDATE users SET dm_policy=? WHERE id=?").bind(b.dm_policy, c.user.id).run(); }
  return me({ ...c, req: { method: "GET" } });
}
export async function prefs(c) {
  const b = await readJson(c.req);
  const cur = JSON.parse((await c.env.DB.prepare("SELECT prefs FROM users WHERE id=?").bind(c.user.id).first()).prefs);
  for (const [k, v] of Object.entries(b)) if (PREF_KEYS[k] && PREF_KEYS[k].includes(v)) cur[k] = v;
  await c.env.DB.prepare("UPDATE users SET prefs=? WHERE id=?").bind(JSON.stringify(cur), c.user.id).run();
  return json(cur);
}
export async function changePassword(c) {
  await limit(c.env, "pw:" + c.user.id, 5);
  const b = await readJson(c.req), u = await c.env.DB.prepare("SELECT pw_hash,pw_salt,jamil_id FROM users WHERE id=?").bind(c.user.id).first();
  if (u.jamil_id) bad("حساب شما با جمیل ساخته شده و رمز عبور ندارد", 400);
  if (!safeEq(await hashPw(String(b.current || ""), u.pw_salt), u.pw_hash)) bad("رمز فعلی اشتباه است", 403);
  checkPassword(b.next);
  const salt = rand(16);
  await c.env.DB.batch([c.env.DB.prepare("UPDATE users SET pw_hash=?,pw_salt=? WHERE id=?").bind(await hashPw(b.next, salt), salt, c.user.id), c.env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND id!=?").bind(c.user.id, c.user.sid)]);
  return json({ ok: true });
}
export async function sessions(c) {
  const r = await c.env.DB.prepare("SELECT id,ua,created,last_used FROM sessions WHERE user_id=? ORDER BY last_used DESC").bind(c.user.id).all();
  return json(r.results.map((s) => ({ ...s, current: s.id === c.user.sid })));
}
export async function revokeSession(c) { await c.env.DB.prepare("DELETE FROM sessions WHERE id=? AND user_id=?").bind(Number(c.params.id), c.user.id).run(); return json(null, 204); }
export async function logins(c) { return json((await c.env.DB.prepare("SELECT ua,created FROM login_events WHERE user_id=? ORDER BY id DESC LIMIT 20").bind(c.user.id).all()).results); }
async function confirmIdentity(c, b) {
  const u = await c.env.DB.prepare("SELECT pw_hash,pw_salt,jamil_id,username FROM users WHERE id=?").bind(c.user.id).first();
  const ok = u.jamil_id ? b.confirm === u.username : safeEq(await hashPw(String(b.password || ""), u.pw_salt), u.pw_hash);
  if (!ok) bad(u.jamil_id ? "برای تأیید، نام کاربری خود را دقیقاً وارد کنید" : "رمز عبور اشتباه است", 403);
}
export async function deleteAccount(c) { await confirmIdentity(c, await readJson(c.req)); await purgeUserFiles(c.env, c.user.id); await c.env.DB.prepare("DELETE FROM users WHERE id=?").bind(c.user.id).run(); return json(null, 204); }
export async function deactivate(c) {
  await confirmIdentity(c, await readJson(c.req));
  await c.env.DB.batch([c.env.DB.prepare("UPDATE users SET deactivated=1 WHERE id=?").bind(c.user.id), c.env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(c.user.id)]);
  return json(null, 204);
}
export async function exportData(c) {
  const [u, m, s, p, f] = await Promise.all([
    c.env.DB.prepare("SELECT username,display_name,bio,website,prefs,created FROM users WHERE id=?").bind(c.user.id).first(),
    c.env.DB.prepare("SELECT id,room_id,text,created,edited,deleted FROM messages WHERE sender_id=? ORDER BY id").bind(c.user.id).all(),
    c.env.DB.prepare("SELECT ua,created,last_used FROM sessions WHERE user_id=?").bind(c.user.id).all(),
    c.env.DB.prepare("SELECT id,kind,caption,created FROM posts WHERE user_id=? AND deleted=0").bind(c.user.id).all(),
    c.env.DB.prepare("SELECT u.username FROM follows f JOIN users u ON u.id=f.followee_id WHERE f.follower_id=?").bind(c.user.id).all()]);
  return json({ exported_at: Date.now(), profile: u, messages: m.results, posts: p.results, following: f.results.map((r) => r.username), sessions: s.results }, 200, { "content-disposition": 'attachment; filename="bixapp-export.json"' });
}
/* ---- Login with Jamil (OAuth 2.0 authorization code + PKCE). Endpoints come from Worker variables. ---- */
const b64url = (u8) => b64(u8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const config = async (c) => json({ jamil: jamilOn(c.env), password_register: !jamilOn(c.env) });
export async function jamilStart(c) {
  if (!jamilOn(c.env)) bad("ورود با جمیل پیکربندی نشده است", 503);
  await limit(c.env, "jstart:" + ip(c.req), 30);
  const state = rand(16), verifier = rand(32), challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM oauth_states WHERE created<?").bind(Date.now() - 600000), c.env.DB.prepare("INSERT INTO oauth_states(state,verifier,created) VALUES(?,?,?)").bind(state, verifier, Date.now())]);
  const u = new URL(c.env.JAMIL_AUTH_URL);
  for (const [k, v] of Object.entries({ response_type: "code", client_id: c.env.JAMIL_CLIENT_ID, redirect_uri: redirectUri(c), scope: c.env.JAMIL_SCOPE || "openid profile", state, code_challenge: challenge, code_challenge_method: "S256" })) u.searchParams.set(k, v);
  return new Response(null, { status: 302, headers: { location: u.toString(), "cache-control": "no-store" } });
}
const redirectUri = (c) => c.env.JAMIL_REDIRECT || new URL("/api/auth/jamil/callback", c.url.origin).toString();
const back = (c, frag) => new Response(null, { status: 302, headers: { location: new URL("/", c.url.origin) + "#" + frag, "cache-control": "no-store" } });
const pick = (o, ...ks) => { for (const k of ks) if (k && o[k] != null && o[k] !== "") return o[k]; };
export async function jamilCallback(c) {
  if (!jamilOn(c.env)) bad("ورود با جمیل پیکربندی نشده است", 503);
  const q = c.url.searchParams, fail = (m) => back(c, "error=" + encodeURIComponent(m));
  if (q.get("error")) return fail("ورود با جمیل لغو شد");
  const st = await c.env.DB.prepare("DELETE FROM oauth_states WHERE state=? AND created>? RETURNING verifier").bind(q.get("state") || "", Date.now() - 600000).first();
  if (!st || !q.get("code")) return fail("درخواست ورود نامعتبر یا منقضی است");
  try {
    const form = new URLSearchParams({ grant_type: "authorization_code", code: q.get("code"), redirect_uri: redirectUri(c), client_id: c.env.JAMIL_CLIENT_ID, code_verifier: st.verifier });
    const headers = { "content-type": "application/x-www-form-urlencoded", accept: "application/json" };
    if (c.env.JAMIL_CLIENT_SECRET) { if (c.env.JAMIL_AUTH_STYLE === "basic") headers.authorization = "Basic " + btoa(c.env.JAMIL_CLIENT_ID + ":" + c.env.JAMIL_CLIENT_SECRET); else form.set("client_secret", c.env.JAMIL_CLIENT_SECRET); }
    const tr = await fetch(c.env.JAMIL_TOKEN_URL, { method: "POST", headers, body: form });
    const tok = await tr.json().catch(() => ({}));
    if (!tr.ok || !tok.access_token) return fail("جمیل توکن را صادر نکرد");
    const ur = await fetch(c.env.JAMIL_USERINFO_URL, { headers: { authorization: "Bearer " + tok.access_token, accept: "application/json" } });
    const raw = await ur.json().catch(() => ({})), p = raw.user || raw.data || raw;
    const jid = pick(p, c.env.JAMIL_ID_FIELD, "sub", "id", "user_id", "uid");
    if (!ur.ok || jid == null) return fail("اطلاعات کاربر از جمیل دریافت نشد");
    const jamilId = String(jid).slice(0, 100);
    const email = str(String(pick(p, "email") || ""), 120) || null, phone = str(String(pick(p, "phone_number", "phone", "mobile") || ""), 30) || null;
    let u = await c.env.DB.prepare("SELECT id,suspended FROM users WHERE jamil_id=?").bind(jamilId).first();
    if (u && u.suspended) return fail("این حساب توسط مدیر مسدود شده است");
    if (!u) {
      const display = str(String(pick(p, c.env.JAMIL_NAME_FIELD, "name", "display_name", "fullname") || [p.first_name, p.last_name].filter(Boolean).join(" ") || ""), 60);
      let base = String(pick(p, "preferred_username", "username", "nickname") || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 24); if (base.length < 3) base = "user";
      let name = base; for (let i = 0; i < 8 && await c.env.DB.prepare("SELECT 1 FROM users WHERE username=?").bind(name).first(); i++) name = base + Math.floor(1000 + Math.random() * 9000);
      u = { id: await createUser(c.env, name, rand(32), rand(16), display, jamilId) };
    } else await c.env.DB.prepare("UPDATE users SET deactivated=0 WHERE id=?").bind(u.id).run();
    await c.env.DB.prepare("UPDATE users SET email=?,phone=? WHERE id=?").bind(email, phone, u.id).run();
    const ticket = rand(24);
    await c.env.DB.batch([c.env.DB.prepare("DELETE FROM oauth_tickets WHERE created<?").bind(Date.now() - 120000), c.env.DB.prepare("INSERT INTO oauth_tickets(ticket,user_id,created) VALUES(?,?,?)").bind(ticket, u.id, Date.now())]);
    return back(c, "ticket=" + ticket);
  } catch (e) { console.error("jamil", e?.message); return fail("خطا در ارتباط با جمیل"); }
}
export async function exchangeTicket(c) {
  await limit(c.env, "tkt:" + ip(c.req), 30);
  const t = str((await readJson(c.req)).ticket, 64);
  const row = await c.env.DB.prepare("DELETE FROM oauth_tickets WHERE ticket=? AND created>? RETURNING user_id").bind(t, Date.now() - 120000).first();
  if (!row) bad("بلیت ورود نامعتبر یا منقضی است", 401);
  const u = await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE id=?").bind(row.user_id).first();
  return json({ token: await newSession(c.env, c.req, row.user_id), user: userView(u) });
}
