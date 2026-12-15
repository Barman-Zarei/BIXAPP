import { bad, json, readJson, str, limit } from "./util.js";
import { push } from "./events.js";
// 1:1 WebRTC calls. This only does signaling (via the event queue); media flows peer-to-peer (STUN only, no TURN).
const STATUS = ["accepted", "declined", "ended", "missed"];
export const turnOn = (env) => !!((env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) || env.TURN_URLS);
let iceCache = null;
// ICE servers for WebRTC: public STUN always; TURN from Cloudflare Realtime (TURN_KEY_ID + TURN_KEY_API_TOKEN) or any static TURN (TURN_URLS/TURN_USERNAME/TURN_CREDENTIAL).
export async function ice(c) {
  await limit(c.env, "ice:" + c.user.id, 30);
  const servers = [{ urls: "stun:stun.cloudflare.com:3478" }, { urls: "stun:stun.l.google.com:19302" }];
  if (c.env.TURN_KEY_ID && c.env.TURN_KEY_API_TOKEN) {
    if (!iceCache || iceCache.exp < Date.now()) {
      try {
        const base = c.env.TURN_API_BASE || "https://rtc.live.cloudflare.com";
        const r = await fetch(`${base}/v1/turn/keys/${encodeURIComponent(c.env.TURN_KEY_ID)}/credentials/generate-ice-servers`, { method: "POST", headers: { authorization: "Bearer " + c.env.TURN_KEY_API_TOKEN, "content-type": "application/json" }, body: JSON.stringify({ ttl: 86400 }) });
        const j = await r.json().catch(() => ({})), list = Array.isArray(j.iceServers) ? j.iceServers : j.iceServers ? [j.iceServers] : [];
        if (r.ok && list.length) iceCache = { list, exp: Date.now() + 3600000 }; else console.error("turn api", r.status);
      } catch (e) { console.error("turn api", e?.message); }
    }
    if (iceCache) servers.push(...iceCache.list);
  } else if (c.env.TURN_URLS) servers.push({ urls: c.env.TURN_URLS.split(",").map((x) => x.trim()).filter(Boolean), username: c.env.TURN_USERNAME || "", credential: c.env.TURN_CREDENTIAL || "" });
  return json({ iceServers: servers, turn: servers.length > 2 });
}
export async function startCall(c) {
  await limit(c.env, "call:" + c.user.id, 15);
  const b = await readJson(c.req), kind = b.kind === "video" ? "video" : "audio";
  const callee = await c.env.DB.prepare("SELECT id,username FROM users WHERE username=? AND deactivated=0").bind(str(b.to, 30)).first();
  if (!callee || callee.id === c.user.id) bad("کاربر پیدا نشد", 404);
  if (await c.env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=?1 AND blocked_id=?2) OR (user_id=?2 AND blocked_id=?1)").bind(c.user.id, callee.id).first()) bad("تماس با این کاربر ممکن نیست", 403);
  const r = await c.env.DB.prepare("INSERT INTO calls(caller_id,callee_id,kind,status,created) VALUES(?,?,?,'ringing',?)").bind(c.user.id, callee.id, kind, Date.now()).run();
  const call = { id: r.meta.last_row_id, from: c.user.username, from_name: c.user.display_name || c.user.username, kind };
  c.wait(push(c.env, [callee.id], { type: "call_invite", call }));
  return json({ id: call.id, kind }, 201);
}
async function mine(c) {
  const k = await c.env.DB.prepare("SELECT * FROM calls WHERE id=?1 AND (caller_id=?2 OR callee_id=?2)").bind(Number(c.params.id), c.user.id).first();
  return k || bad("تماس پیدا نشد", 404);
}
const peerOf = (k, uid) => (k.caller_id === uid ? k.callee_id : k.caller_id);
export async function signal(c) {
  const k = await mine(c), b = await readJson(c.req), data = JSON.stringify(b.data ?? null);
  if (data.length > 20000) bad("پیام سیگنال بزرگ است", 413);
  if (k.status === "ended" || k.status === "declined") bad("تماس تمام شده است", 409);
  c.wait(push(c.env, [peerOf(k, c.user.id)], { type: "call_signal", call_id: k.id, from: c.user.username, data: b.data }));
  return json({ ok: true });
}
export async function setStatus(c) {
  const k = await mine(c), s = (await readJson(c.req)).status;
  if (!STATUS.includes(s)) bad("وضعیت نامعتبر است");
  if (["ended", "declined", "missed"].includes(k.status)) return json({ ok: true });
  if (s === "accepted" && k.callee_id !== c.user.id) bad("فقط گیرنده می‌تواند بپذیرد", 403);
  await c.env.DB.prepare("UPDATE calls SET status=?,ended=? WHERE id=?").bind(s, s === "accepted" ? null : Date.now(), k.id).run();
  c.wait(push(c.env, [peerOf(k, c.user.id)], { type: "call_status", call_id: k.id, status: s, from: c.user.username }));
  return json({ ok: true });
}
export async function history(c) {
  const r = await c.env.DB.prepare(`SELECT c.id,c.kind,c.status,c.created,c.ended,a.username caller,b.username callee FROM calls c JOIN users a ON a.id=c.caller_id JOIN users b ON b.id=c.callee_id WHERE c.caller_id=?1 OR c.callee_id=?1 ORDER BY c.id DESC LIMIT 50`).bind(c.user.id).all();
  return json(r.results.map((x) => ({ ...x, outgoing: x.caller === c.user.username })));
}
