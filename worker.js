// src/schema.js
var SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, pw_hash TEXT NOT NULL, pw_salt TEXT NOT NULL, display_name TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '', avatar_key TEXT, jamil_id TEXT UNIQUE, prefs TEXT NOT NULL DEFAULT '{}', private INTEGER NOT NULL DEFAULT 0, dm_policy TEXT NOT NULL DEFAULT 'all', hide_seen INTEGER NOT NULL DEFAULT 0, deactivated INTEGER NOT NULL DEFAULT 0, totp_secret TEXT, totp_on INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, last_seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sessions(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, token_hash TEXT NOT NULL UNIQUE, ua TEXT, created INTEGER NOT NULL, last_used INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_events(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ua TEXT, ok INTEGER NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', is_public INTEGER NOT NULL DEFAULT 0, invite_code TEXT, ttl INTEGER NOT NULL DEFAULT 0, created_by INTEGER, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS members(room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL DEFAULT 'member', muted INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, last_read_id INTEGER NOT NULL DEFAULT 0, joined INTEGER NOT NULL, PRIMARY KEY(room_id,user_id))`,
  `CREATE INDEX IF NOT EXISTS members_user ON members(user_id)`,
  `CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, text TEXT NOT NULL DEFAULT '', reply_to INTEGER, fwd_from TEXT, media_key TEXT, media_mime TEXT, media_name TEXT, extra TEXT, edited INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, pending INTEGER NOT NULL DEFAULT 0, send_at INTEGER, expires INTEGER, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS messages_room ON messages(room_id,id)`,
  `CREATE TABLE IF NOT EXISTS reactions(message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, emoji TEXT NOT NULL, PRIMARY KEY(message_id,user_id,emoji))`,
  `CREATE TABLE IF NOT EXISTS polls(message_id INTEGER PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE, question TEXT NOT NULL, options TEXT NOT NULL, quiz INTEGER NOT NULL DEFAULT -1, multi INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS poll_votes(message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, opt INTEGER NOT NULL, PRIMARY KEY(message_id,user_id,opt))`,
  `CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY AUTOINCREMENT, target TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, text TEXT NOT NULL, parent_id INTEGER, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS comments_target ON comments(target,id)`,
  `CREATE TABLE IF NOT EXISTS folders(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, rooms TEXT NOT NULL DEFAULT '[]')`,
  `CREATE TABLE IF NOT EXISTS uploads(key TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, mime TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS blobs(key TEXT NOT NULL REFERENCES uploads(key) ON DELETE CASCADE, idx INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(key,idx))`,
  `CREATE TABLE IF NOT EXISTS stickers(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, key TEXT NOT NULL, mime TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS blocks(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(user_id,blocked_id))`,
  `CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT, reporter_id INTEGER NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ratelimit(k TEXT PRIMARY KEY, w INTEGER NOT NULL, c INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, payload TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS events_user ON events(user_id,id)`,
  `CREATE TABLE IF NOT EXISTS follows(follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'accepted', created INTEGER NOT NULL, PRIMARY KEY(follower_id,followee_id))`,
  `CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee_id)`,
  `CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL DEFAULT 'post', caption TEXT NOT NULL DEFAULT '', media TEXT NOT NULL DEFAULT '[]', deleted INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id,id)`,
  `CREATE TABLE IF NOT EXISTS likes(post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY(post_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS bookmarks(post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(post_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS post_tags(tag TEXT NOT NULL, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE, PRIMARY KEY(tag,post_id))`,
  `CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, actor_id INTEGER, target TEXT, created INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS stories(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', bg TEXT NOT NULL DEFAULT '', media_key TEXT, media_mime TEXT, close_friends INTEGER NOT NULL DEFAULT 0, highlight TEXT, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS story_views(story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY(story_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS close_friends(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(user_id,friend_id))`,
  `CREATE TABLE IF NOT EXISTS miniapps(id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '\u{1F9E9}', category TEXT NOT NULL DEFAULT 'tools', developer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, html TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, permissions TEXT NOT NULL DEFAULT '[]', featured INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS app_ratings(app_id INTEGER NOT NULL REFERENCES miniapps(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, stars INTEGER NOT NULL, review TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, PRIMARY KEY(app_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS app_favs(app_id INTEGER NOT NULL REFERENCES miniapps(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(app_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS app_usage(app_id INTEGER NOT NULL REFERENCES miniapps(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, installed_version INTEGER NOT NULL, granted TEXT NOT NULL DEFAULT '[]', last_used INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(app_id,user_id))`,
  `CREATE TABLE IF NOT EXISTS app_kv(app_id INTEGER NOT NULL REFERENCES miniapps(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, k TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY(app_id,user_id,k))`,
  `CREATE TABLE IF NOT EXISTS calls(id INTEGER PRIMARY KEY AUTOINCREMENT, caller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, callee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL, ended INTEGER)`,
  `CREATE TABLE IF NOT EXISTS oauth_states(state TEXT PRIMARY KEY, verifier TEXT NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS oauth_tickets(ticket TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL)`
];
var MIGRATIONS = [
  "ALTER TABLE uploads ADD COLUMN store TEXT NOT NULL DEFAULT 'd1'",
  "ALTER TABLE reports ADD COLUMN status TEXT NOT NULL DEFAULT 'open'",
  "ALTER TABLE reports ADD COLUMN note TEXT",
  "ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE users ADD COLUMN email TEXT",
  "ALTER TABLE users ADD COLUMN phone TEXT",
  "ALTER TABLE miniapps ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'",
  "ALTER TABLE miniapps ADD COLUMN p_html TEXT",
  "ALTER TABLE miniapps ADD COLUMN p_perms TEXT"
];
var SCHEMA_VERSION = "2";

// src/util.js
var SEC = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
var HttpError = class extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
};
var bad = (msg, status = 400) => {
  throw new HttpError(status, msg);
};
var json = (data, status = 200, extra = {}) => new Response(status === 204 ? null : JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SEC, ...extra }
});
async function readJson(req, max = 2e4) {
  const t = await req.text();
  if (t.length > max) bad("\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0628\u0632\u0631\u06AF \u0627\u0633\u062A", 413);
  if (!t) return {};
  try {
    const d = JSON.parse(t);
    return d && typeof d === "object" ? d : bad("\u0628\u062F\u0646\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    return bad("\u0628\u062F\u0646\u0647 \u062F\u0631\u062E\u0648\u0627\u0633\u062A JSON \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A");
  }
}
var str = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
var hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
var rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
var sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 1e5 }, k, 256));
}
function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
var COMMON = /* @__PURE__ */ new Set(["password", "12345678", "123456789", "qwertyui", "11111111", "iloveyou", "abc12345", "password1"]);
function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 8) bad("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F8 \u0646\u0648\u06CC\u0633\u0647 \u0628\u0627\u0634\u062F");
  if (pw.length > 128) bad("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0637\u0648\u0644\u0627\u0646\u06CC \u0627\u0633\u062A");
  if (/^\d+$/.test(pw) || COMMON.has(pw.toLowerCase())) bad("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0628\u06CC\u0634 \u0627\u0632 \u062D\u062F \u0633\u0627\u062F\u0647 \u0627\u0633\u062A");
}
async function limit(env, key, max, windowSec = 60) {
  const w = Math.floor(Date.now() / 1e3 / windowSec);
  const r = await env.DB.prepare("INSERT INTO ratelimit(k,w,c) VALUES(?1,?2,1) ON CONFLICT(k) DO UPDATE SET c=CASE WHEN w=?2 THEN c+1 ELSE 1 END, w=?2 RETURNING c").bind(key, w).first();
  if (r.c > max) bad("\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u062E\u0648\u0627\u0633\u062A\u200C\u0647\u0627 \u0632\u06CC\u0627\u062F \u0627\u0633\u062A\u061B \u06A9\u0645\u06CC \u0628\u0639\u062F \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F", 429);
}
var ip = (req) => req.headers.get("cf-connecting-ip") || "local";
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function b64(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  return btoa(s);
}
function unb64(s) {
  const bin = atob(s), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
var ph = (a) => a.map(() => "?").join(",");

// src/owned.js
var saveOwned = async (env, uid, key, prefix = "") => {
  if (!/^[a-f0-9]{32}$/.test(String(key))) return null;
  const r = await env.DB.prepare("SELECT key,mime,name,size FROM uploads WHERE key=? AND user_id=?").bind(key, uid).first();
  return r && r.mime.startsWith(prefix) ? r : null;
};

// src/media.js
var MAX_D1 = 8 * 1024 * 1024;
var MAX_R2 = 50 * 1024 * 1024;
var CHUNK = 400 * 1024;
var ALLOWED = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "video/mp4", "video/webm", "text/plain", "application/zip"]);
var INLINE = (m) => /^(image|audio|video)\//.test(m);
var MAGIC = { "image/png": [137, 80, 78, 71], "image/jpeg": [255, 216, 255], "image/gif": [71, 73, 70], "application/pdf": [37, 80, 68, 70] };
async function saveUpload(env, userId, buf, mime, name) {
  const u8 = new Uint8Array(buf), key = rand(16);
  if (env.MEDIA) {
    await env.MEDIA.put(key, buf, { httpMetadata: { contentType: mime } });
    await env.DB.prepare("INSERT INTO uploads(key,user_id,mime,name,size,created,store) VALUES(?,?,?,?,?,?,'r2')").bind(key, userId, mime, name, u8.length, Date.now()).run();
    return key;
  }
  const stmts = [env.DB.prepare("INSERT INTO uploads(key,user_id,mime,name,size,created,store) VALUES(?,?,?,?,?,?,'d1')").bind(key, userId, mime, name, u8.length, Date.now())];
  for (let i = 0, n = 0; i < u8.length; i += CHUNK, n++) stmts.push(env.DB.prepare("INSERT INTO blobs(key,idx,data) VALUES(?,?,?)").bind(key, n, b64(u8.subarray(i, i + CHUNK))));
  await env.DB.batch(stmts);
  return key;
}
async function purgeUserFiles(env, userId) {
  const keys = (await env.DB.prepare("SELECT key FROM uploads WHERE user_id=? AND store='r2'").bind(userId).all()).results.map((r) => r.key);
  if (env.MEDIA) for (let i = 0; i < keys.length; i += 500) await env.MEDIA.delete(keys.slice(i, i + 500));
}
async function upload(c) {
  await limit(c.env, "up:" + c.user.id, 30);
  const max = c.env.MEDIA ? MAX_R2 : MAX_D1, mb = max / 1048576;
  const mime = (c.req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED.has(mime)) bad("\u0646\u0648\u0639 \u0641\u0627\u06CC\u0644 \u0645\u062C\u0627\u0632 \u0646\u06CC\u0633\u062A", 415);
  if (Number(c.req.headers.get("content-length") || 0) > max) bad(`\u062D\u062C\u0645 \u0641\u0627\u06CC\u0644 \u0628\u06CC\u0634 \u0627\u0632 ${mb} \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A \u0627\u0633\u062A`, 413);
  const buf = await c.req.arrayBuffer();
  if (!buf.byteLength) bad("\u0641\u0627\u06CC\u0644 \u062E\u0627\u0644\u06CC \u0627\u0633\u062A");
  if (buf.byteLength > max) bad(`\u062D\u062C\u0645 \u0641\u0627\u06CC\u0644 \u0628\u06CC\u0634 \u0627\u0632 ${mb} \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A \u0627\u0633\u062A`, 413);
  const magic = MAGIC[mime], head = new Uint8Array(buf.slice(0, 4));
  if (magic && !magic.every((b, i) => head[i] === b)) bad("\u0645\u062D\u062A\u0648\u0627\u06CC \u0641\u0627\u06CC\u0644 \u0628\u0627 \u0646\u0648\u0639 \u0627\u0639\u0644\u0627\u0645\u200C\u0634\u062F\u0647 \u0646\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u062F", 415);
  let name = "file";
  try {
    name = decodeURIComponent(c.req.headers.get("x-filename") || "file");
  } catch {
  }
  name = str(name, 100).replace(/[\r\n"\\/]/g, "_") || "file";
  const key = await saveUpload(c.env, c.user.id, buf, mime, name);
  return json({ key, mime, name, size: buf.byteLength }, 201);
}
async function media(c) {
  if (!/^[a-f0-9]{32}$/.test(c.params.key)) bad("\u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const meta = await c.env.DB.prepare("SELECT mime,name,size,store FROM uploads WHERE key=?").bind(c.params.key).first();
  if (!meta) bad("\u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const h = {
    "content-type": meta.mime,
    "x-content-type-options": "nosniff",
    "cache-control": "private, max-age=86400",
    "accept-ranges": "bytes",
    "content-security-policy": "default-src 'none'; sandbox",
    "content-disposition": `${INLINE(meta.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(meta.name)}`
  };
  const m = /^bytes=(\d*)-(\d*)$/.exec(c.req.headers.get("range") || "");
  let s = 0, e = meta.size - 1, ranged = false;
  if (m && (m[1] || m[2])) {
    s = m[1] ? Number(m[1]) : meta.size - Number(m[2]);
    e = m[1] && m[2] ? Number(m[2]) : meta.size - 1;
    e = Math.min(e, meta.size - 1);
    ranged = true;
    if (s > e || s >= meta.size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${meta.size}` } });
  }
  let body;
  if (meta.store === "r2") {
    if (!c.env.MEDIA) bad("\u0641\u0636\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0641\u0627\u06CC\u0644 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A", 503);
    const obj = await c.env.MEDIA.get(c.params.key, ranged ? { range: { offset: s, length: e - s + 1 } } : void 0);
    if (!obj) bad("\u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
    body = obj.body;
  } else {
    const rows = (await c.env.DB.prepare("SELECT data FROM blobs WHERE key=? ORDER BY idx").bind(c.params.key).all()).results;
    const all = new Uint8Array(meta.size);
    let o = 0;
    for (const r of rows) {
      const u = unb64(r.data);
      all.set(u, o);
      o += u.length;
    }
    body = ranged ? all.subarray(s, e + 1) : all;
  }
  return new Response(body, { status: ranged ? 206 : 200, headers: { ...h, ...ranged ? { "content-range": `bytes ${s}-${e}/${meta.size}` } : {}, "content-length": String(e - s + 1) } });
}
async function storage(c) {
  const r = await c.env.DB.prepare("SELECT COALESCE(SUM(size),0) bytes, COUNT(*) files FROM uploads WHERE user_id=?").bind(c.user.id).first();
  return json(r);
}

// src/auth.js
var NAME_RE = /^[A-Za-z0-9_]{3,30}$/;
var PREF_KEYS = {
  theme: ["system", "light", "dark"],
  accent: ["indigo", "saffron", "teal", "rose"],
  fs: [14, 16, 19, 22],
  density: ["comfortable", "compact"],
  motion: ["full", "reduced"],
  sound: [true, false],
  notify: [true, false],
  autodl: [true, false],
  nmsg: [true, false],
  nlike: [true, false],
  ncomment: [true, false],
  nfollow: [true, false],
  ncall: [true, false],
  quiet: [true, false],
  qfrom: Array.from({ length: 24 }, (_, i) => i),
  qto: Array.from({ length: 24 }, (_, i) => i)
};
var userView = (u) => ({ username: u.username, display_name: u.display_name || u.username, bio: u.bio || "", avatar: u.avatar_key || null });
var isAdmin = (env, u) => !!(env.ADMIN_USERNAMES && u && String(env.ADMIN_USERNAMES).toLowerCase().split(",").map((x) => x.trim()).filter(Boolean).includes(String(u.username).toLowerCase()));
var jamilOn = (env) => !!(env.JAMIL_CLIENT_ID && env.JAMIL_AUTH_URL && env.JAMIL_TOKEN_URL && env.JAMIL_USERINFO_URL);
async function authenticate(env, req, url) {
  const h = req.headers.get("authorization") || "";
  const tok = h.startsWith("Bearer ") ? h.slice(7) : url.searchParams.get("token") || "";
  if (!/^[a-f0-9]{64}$/.test(tok)) return null;
  const row = await env.DB.prepare("SELECT s.id sid, s.last_used, u.id, u.username, u.display_name, u.bio, u.avatar_key, u.suspended FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?").bind(await sha256(tok)).first();
  if (!row || row.suspended) return null;
  if (Date.now() - row.last_used > 6e5) await env.DB.prepare("UPDATE sessions SET last_used=? WHERE id=?").bind(Date.now(), row.sid).run();
  return row;
}
async function newSession(env, req, uid, ok = true) {
  const token = rand(32), now = Date.now(), ua = (req.headers.get("user-agent") || "").slice(0, 120);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions(user_id,token_hash,ua,created,last_used) VALUES(?,?,?,?,?)").bind(uid, await sha256(token), ua, now, now),
    env.DB.prepare("INSERT INTO login_events(user_id,ua,ok,created) VALUES(?,?,1,?)").bind(uid, ua, now)
  ]);
  return token;
}
async function createUser(env, name, pwHash, salt, display, jamilId = null) {
  const now = Date.now();
  const r = await env.DB.prepare("INSERT INTO users(username,pw_hash,pw_salt,display_name,jamil_id,created) VALUES(?,?,?,?,?,?)").bind(name, pwHash, salt, display, jamilId, now).run();
  const uid = r.meta.last_row_id;
  const room = await env.DB.prepare("INSERT INTO rooms(kind,title,created_by,created) VALUES('saved','\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647',?,?)").bind(uid, now).run();
  await env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,'admin',?)").bind(room.meta.last_row_id, uid, now).run();
  return uid;
}
async function register(c) {
  if (jamilOn(c.env)) bad("\u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0641\u0642\u0637 \u0627\u0632 \u0637\u0631\u06CC\u0642 \xAB\u0648\u0631\u0648\u062F \u0628\u0627 \u062C\u0645\u06CC\u0644\xBB \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A", 403);
  await limit(c.env, "reg:" + ip(c.req), 10);
  const b = await readJson(c.req), name = str(b.username, 30);
  if (!NAME_RE.test(name)) bad("\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0628\u0627\u06CC\u062F \u06F3 \u062A\u0627 \u06F3\u06F0 \u062D\u0631\u0641 \u0627\u0646\u06AF\u0644\u06CC\u0633\u06CC\u060C \u0639\u062F\u062F \u06CC\u0627 _ \u0628\u0627\u0634\u062F");
  checkPassword(b.password);
  if (await c.env.DB.prepare("SELECT 1 FROM users WHERE username=?").bind(name).first()) bad("\u0627\u06CC\u0646 \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  const salt = rand(16);
  let uid;
  try {
    uid = await createUser(c.env, name, await hashPw(b.password, salt), salt, str(b.display_name, 60));
  } catch {
    bad("\u0627\u06CC\u0646 \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  }
  const user = await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE id=?").bind(uid).first();
  return json({ token: await newSession(c.env, c.req, uid), user: userView(user) }, 201);
}
var B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
var b32enc = (u8) => {
  let bits = "", o = "";
  for (const b of u8) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i < bits.length; i += 5) o += B32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return o;
};
var b32dec = (s) => {
  let bits = "";
  for (const ch of s) bits += B32.indexOf(ch).toString(2).padStart(5, "0");
  const o = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) o.push(parseInt(bits.slice(i, i + 8), 2));
  return new Uint8Array(o);
};
async function totpAt(secret, counter) {
  const key = await crypto.subtle.importKey("raw", b32dec(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8);
  new DataView(buf).setBigUint64(0, BigInt(counter));
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf)), o = h[19] & 15;
  return String(((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1e6).padStart(6, "0");
}
async function verifyTotp(secret, code) {
  const c = Math.floor(Date.now() / 3e4);
  code = String(code || "").trim();
  for (const d of [-1, 0, 1]) if (safeEq(await totpAt(secret, c + d), code)) return true;
  return false;
}
async function totpSetup(c) {
  const secret = b32enc(crypto.getRandomValues(new Uint8Array(20)));
  await c.env.DB.prepare("UPDATE users SET totp_secret=?,totp_on=0 WHERE id=?").bind(secret, c.user.id).run();
  return json({ secret, uri: `otpauth://totp/BIXAPP:${c.user.username}?secret=${secret}&issuer=BIXAPP` });
}
async function totpEnable(c) {
  const u = await c.env.DB.prepare("SELECT totp_secret FROM users WHERE id=?").bind(c.user.id).first();
  if (!u.totp_secret) bad("\u0627\u0628\u062A\u062F\u0627 \u0631\u0627\u0647\u200C\u0627\u0646\u062F\u0627\u0632\u06CC \u0631\u0627 \u0634\u0631\u0648\u0639 \u06A9\u0646\u06CC\u062F");
  await limit(c.env, "totp:" + c.user.id, 8);
  if (!await verifyTotp(u.totp_secret, (await readJson(c.req)).code)) bad("\u06A9\u062F \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A", 403);
  await c.env.DB.prepare("UPDATE users SET totp_on=1 WHERE id=?").bind(c.user.id).run();
  return json({ ok: true });
}
async function totpDisable(c) {
  const u = await c.env.DB.prepare("SELECT pw_hash,pw_salt,jamil_id,totp_secret FROM users WHERE id=?").bind(c.user.id).first(), b = await readJson(c.req);
  const okPw = !u.jamil_id && safeEq(await hashPw(String(b.password || ""), u.pw_salt), u.pw_hash), okCode = u.totp_secret && await verifyTotp(u.totp_secret, b.code);
  if (!okPw && !okCode) bad("\u0631\u0645\u0632 \u06CC\u0627 \u06A9\u062F \u062F\u0631\u0633\u062A \u0646\u06CC\u0633\u062A", 403);
  await c.env.DB.prepare("UPDATE users SET totp_on=0,totp_secret=NULL WHERE id=?").bind(c.user.id).run();
  return json({ ok: true });
}
async function login(c) {
  const b = await readJson(c.req), name = str(b.username, 30);
  await limit(c.env, "login:" + ip(c.req), 10);
  await limit(c.env, "loginu:" + name.toLowerCase(), 10);
  const u = await c.env.DB.prepare("SELECT * FROM users WHERE username=? AND jamil_id IS NULL").bind(name).first();
  const given = await hashPw(String(b.password || ""), u ? u.pw_salt : "0".repeat(32));
  if (!u || !safeEq(given, u.pw_hash)) bad("\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u06CC\u0627 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A", 401);
  if (u.suspended) bad("\u0627\u06CC\u0646 \u062D\u0633\u0627\u0628 \u062A\u0648\u0633\u0637 \u0645\u062F\u06CC\u0631 \u0645\u0633\u062F\u0648\u062F \u0634\u062F\u0647 \u0627\u0633\u062A", 403);
  if (u.totp_on && !await verifyTotp(u.totp_secret, b.code)) return json({ error: "\u06A9\u062F \u062A\u0623\u06CC\u06CC\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F", need_2fa: true }, 401);
  if (u.deactivated) await c.env.DB.prepare("UPDATE users SET deactivated=0 WHERE id=?").bind(u.id).run();
  return json({ token: await newSession(c.env, c.req, u.id), user: userView(u) });
}
async function logout(c) {
  await c.env.DB.prepare("DELETE FROM sessions WHERE id=?").bind(c.user.sid).run();
  return json(null, 204);
}
async function me(c) {
  if (c.req.method === "PATCH") {
    const b = await readJson(c.req);
    if ("display_name" in b) await c.env.DB.prepare("UPDATE users SET display_name=? WHERE id=?").bind(str(b.display_name, 60), c.user.id).run();
    if ("bio" in b) await c.env.DB.prepare("UPDATE users SET bio=? WHERE id=?").bind(str(b.bio, 200), c.user.id).run();
    if ("website" in b) {
      const w = str(b.website, 200);
      if (w && !/^https?:\/\/[^\s]+$/i.test(w)) bad("\u0646\u0634\u0627\u0646\u06CC \u0648\u0628\u200C\u0633\u0627\u06CC\u062A \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A");
      await c.env.DB.prepare("UPDATE users SET website=? WHERE id=?").bind(w, c.user.id).run();
    }
    if ("avatar" in b) {
      if (b.avatar && !await saveOwned(c.env, c.user.id, b.avatar, "image/")) bad("\u062A\u0635\u0648\u06CC\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
      await c.env.DB.prepare("UPDATE users SET avatar_key=? WHERE id=?").bind(b.avatar || null, c.user.id).run();
    }
  }
  const u = await c.env.DB.prepare("SELECT username,display_name,bio,website,avatar_key,prefs,private,dm_policy,hide_seen,totp_on,jamil_id,email,phone FROM users WHERE id=?").bind(c.user.id).first();
  return json({ ...userView(u), website: u.website, prefs: JSON.parse(u.prefs), private: !!u.private, dm_policy: u.dm_policy, hide_seen: !!u.hide_seen, totp_on: !!u.totp_on, jamil: !!u.jamil_id, verified: !!u.jamil_id, email: u.email || null, phone: u.phone || null, admin: isAdmin(c.env, c.user) });
}
async function privacy(c) {
  const b = await readJson(c.req);
  if ("private" in b) await c.env.DB.prepare("UPDATE users SET private=? WHERE id=?").bind(b.private ? 1 : 0, c.user.id).run();
  if ("hide_seen" in b) await c.env.DB.prepare("UPDATE users SET hide_seen=? WHERE id=?").bind(b.hide_seen ? 1 : 0, c.user.id).run();
  if ("dm_policy" in b) {
    if (!["all", "following"].includes(b.dm_policy)) bad("\u0645\u0642\u062F\u0627\u0631 \u0646\u0627\u0645\u0639\u062A\u0628\u0631");
    await c.env.DB.prepare("UPDATE users SET dm_policy=? WHERE id=?").bind(b.dm_policy, c.user.id).run();
  }
  return me({ ...c, req: { method: "GET" } });
}
async function prefs(c) {
  const b = await readJson(c.req);
  const cur = JSON.parse((await c.env.DB.prepare("SELECT prefs FROM users WHERE id=?").bind(c.user.id).first()).prefs);
  for (const [k, v] of Object.entries(b)) if (PREF_KEYS[k] && PREF_KEYS[k].includes(v)) cur[k] = v;
  await c.env.DB.prepare("UPDATE users SET prefs=? WHERE id=?").bind(JSON.stringify(cur), c.user.id).run();
  return json(cur);
}
async function changePassword(c) {
  await limit(c.env, "pw:" + c.user.id, 5);
  const b = await readJson(c.req), u = await c.env.DB.prepare("SELECT pw_hash,pw_salt,jamil_id FROM users WHERE id=?").bind(c.user.id).first();
  if (u.jamil_id) bad("\u062D\u0633\u0627\u0628 \u0634\u0645\u0627 \u0628\u0627 \u062C\u0645\u06CC\u0644 \u0633\u0627\u062E\u062A\u0647 \u0634\u062F\u0647 \u0648 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0646\u062F\u0627\u0631\u062F", 400);
  if (!safeEq(await hashPw(String(b.current || ""), u.pw_salt), u.pw_hash)) bad("\u0631\u0645\u0632 \u0641\u0639\u0644\u06CC \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A", 403);
  checkPassword(b.next);
  const salt = rand(16);
  await c.env.DB.batch([c.env.DB.prepare("UPDATE users SET pw_hash=?,pw_salt=? WHERE id=?").bind(await hashPw(b.next, salt), salt, c.user.id), c.env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND id!=?").bind(c.user.id, c.user.sid)]);
  return json({ ok: true });
}
async function sessions(c) {
  const r = await c.env.DB.prepare("SELECT id,ua,created,last_used FROM sessions WHERE user_id=? ORDER BY last_used DESC").bind(c.user.id).all();
  return json(r.results.map((s) => ({ ...s, current: s.id === c.user.sid })));
}
async function revokeSession(c) {
  await c.env.DB.prepare("DELETE FROM sessions WHERE id=? AND user_id=?").bind(Number(c.params.id), c.user.id).run();
  return json(null, 204);
}
async function logins(c) {
  return json((await c.env.DB.prepare("SELECT ua,created FROM login_events WHERE user_id=? ORDER BY id DESC LIMIT 20").bind(c.user.id).all()).results);
}
async function confirmIdentity(c, b) {
  const u = await c.env.DB.prepare("SELECT pw_hash,pw_salt,jamil_id,username FROM users WHERE id=?").bind(c.user.id).first();
  const ok = u.jamil_id ? b.confirm === u.username : safeEq(await hashPw(String(b.password || ""), u.pw_salt), u.pw_hash);
  if (!ok) bad(u.jamil_id ? "\u0628\u0631\u0627\u06CC \u062A\u0623\u06CC\u06CC\u062F\u060C \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u062E\u0648\u062F \u0631\u0627 \u062F\u0642\u06CC\u0642\u0627\u064B \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F" : "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0627\u0634\u062A\u0628\u0627\u0647 \u0627\u0633\u062A", 403);
}
async function deleteAccount(c) {
  await confirmIdentity(c, await readJson(c.req));
  await purgeUserFiles(c.env, c.user.id);
  await c.env.DB.prepare("DELETE FROM users WHERE id=?").bind(c.user.id).run();
  return json(null, 204);
}
async function deactivate(c) {
  await confirmIdentity(c, await readJson(c.req));
  await c.env.DB.batch([c.env.DB.prepare("UPDATE users SET deactivated=1 WHERE id=?").bind(c.user.id), c.env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(c.user.id)]);
  return json(null, 204);
}
async function exportData(c) {
  const [u, m, s, p, f] = await Promise.all([
    c.env.DB.prepare("SELECT username,display_name,bio,website,prefs,created FROM users WHERE id=?").bind(c.user.id).first(),
    c.env.DB.prepare("SELECT id,room_id,text,created,edited,deleted FROM messages WHERE sender_id=? ORDER BY id").bind(c.user.id).all(),
    c.env.DB.prepare("SELECT ua,created,last_used FROM sessions WHERE user_id=?").bind(c.user.id).all(),
    c.env.DB.prepare("SELECT id,kind,caption,created FROM posts WHERE user_id=? AND deleted=0").bind(c.user.id).all(),
    c.env.DB.prepare("SELECT u.username FROM follows f JOIN users u ON u.id=f.followee_id WHERE f.follower_id=?").bind(c.user.id).all()
  ]);
  return json({ exported_at: Date.now(), profile: u, messages: m.results, posts: p.results, following: f.results.map((r) => r.username), sessions: s.results }, 200, { "content-disposition": 'attachment; filename="bixapp-export.json"' });
}
var b64url = (u8) => b64(u8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function jamilStart(c) {
  if (!jamilOn(c.env)) bad("\u0648\u0631\u0648\u062F \u0628\u0627 \u062C\u0645\u06CC\u0644 \u067E\u06CC\u06A9\u0631\u0628\u0646\u062F\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A", 503);
  await limit(c.env, "jstart:" + ip(c.req), 30);
  const state = rand(16), verifier = rand(32), challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM oauth_states WHERE created<?").bind(Date.now() - 6e5), c.env.DB.prepare("INSERT INTO oauth_states(state,verifier,created) VALUES(?,?,?)").bind(state, verifier, Date.now())]);
  const u = new URL(c.env.JAMIL_AUTH_URL);
  for (const [k, v] of Object.entries({ response_type: "code", client_id: c.env.JAMIL_CLIENT_ID, redirect_uri: redirectUri(c), scope: c.env.JAMIL_SCOPE || "openid profile", state, code_challenge: challenge, code_challenge_method: "S256" })) u.searchParams.set(k, v);
  return new Response(null, { status: 302, headers: { location: u.toString(), "cache-control": "no-store" } });
}
var redirectUri = (c) => c.env.JAMIL_REDIRECT || new URL("/api/auth/jamil/callback", c.url.origin).toString();
var back = (c, frag) => new Response(null, { status: 302, headers: { location: new URL("/", c.url.origin) + "#" + frag, "cache-control": "no-store" } });
var pick = (o, ...ks) => {
  for (const k of ks) if (k && o[k] != null && o[k] !== "") return o[k];
};
async function jamilCallback(c) {
  if (!jamilOn(c.env)) bad("\u0648\u0631\u0648\u062F \u0628\u0627 \u062C\u0645\u06CC\u0644 \u067E\u06CC\u06A9\u0631\u0628\u0646\u062F\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A", 503);
  const q = c.url.searchParams, fail = (m) => back(c, "error=" + encodeURIComponent(m));
  if (q.get("error")) return fail("\u0648\u0631\u0648\u062F \u0628\u0627 \u062C\u0645\u06CC\u0644 \u0644\u063A\u0648 \u0634\u062F");
  const st = await c.env.DB.prepare("DELETE FROM oauth_states WHERE state=? AND created>? RETURNING verifier").bind(q.get("state") || "", Date.now() - 6e5).first();
  if (!st || !q.get("code")) return fail("\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0648\u0631\u0648\u062F \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0645\u0646\u0642\u0636\u06CC \u0627\u0633\u062A");
  try {
    const form = new URLSearchParams({ grant_type: "authorization_code", code: q.get("code"), redirect_uri: redirectUri(c), client_id: c.env.JAMIL_CLIENT_ID, code_verifier: st.verifier });
    const headers = { "content-type": "application/x-www-form-urlencoded", accept: "application/json" };
    if (c.env.JAMIL_CLIENT_SECRET) {
      if (c.env.JAMIL_AUTH_STYLE === "basic") headers.authorization = "Basic " + btoa(c.env.JAMIL_CLIENT_ID + ":" + c.env.JAMIL_CLIENT_SECRET);
      else form.set("client_secret", c.env.JAMIL_CLIENT_SECRET);
    }
    const tr = await fetch(c.env.JAMIL_TOKEN_URL, { method: "POST", headers, body: form });
    const tok = await tr.json().catch(() => ({}));
    if (!tr.ok || !tok.access_token) return fail("\u062C\u0645\u06CC\u0644 \u062A\u0648\u06A9\u0646 \u0631\u0627 \u0635\u0627\u062F\u0631 \u0646\u06A9\u0631\u062F");
    const ur = await fetch(c.env.JAMIL_USERINFO_URL, { headers: { authorization: "Bearer " + tok.access_token, accept: "application/json" } });
    const raw = await ur.json().catch(() => ({})), p = raw.user || raw.data || raw;
    const jid = pick(p, c.env.JAMIL_ID_FIELD, "sub", "id", "user_id", "uid");
    if (!ur.ok || jid == null) return fail("\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u06A9\u0627\u0631\u0628\u0631 \u0627\u0632 \u062C\u0645\u06CC\u0644 \u062F\u0631\u06CC\u0627\u0641\u062A \u0646\u0634\u062F");
    const jamilId = String(jid).slice(0, 100);
    const email = str(String(pick(p, "email") || ""), 120) || null, phone = str(String(pick(p, "phone_number", "phone", "mobile") || ""), 30) || null;
    let u = await c.env.DB.prepare("SELECT id,suspended FROM users WHERE jamil_id=?").bind(jamilId).first();
    if (u && u.suspended) return fail("\u0627\u06CC\u0646 \u062D\u0633\u0627\u0628 \u062A\u0648\u0633\u0637 \u0645\u062F\u06CC\u0631 \u0645\u0633\u062F\u0648\u062F \u0634\u062F\u0647 \u0627\u0633\u062A");
    if (!u) {
      const display = str(String(pick(p, c.env.JAMIL_NAME_FIELD, "name", "display_name", "fullname") || [p.first_name, p.last_name].filter(Boolean).join(" ") || ""), 60);
      let base = String(pick(p, "preferred_username", "username", "nickname") || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 24);
      if (base.length < 3) base = "user";
      let name = base;
      for (let i = 0; i < 8 && await c.env.DB.prepare("SELECT 1 FROM users WHERE username=?").bind(name).first(); i++) name = base + Math.floor(1e3 + Math.random() * 9e3);
      u = { id: await createUser(c.env, name, rand(32), rand(16), display, jamilId) };
    } else await c.env.DB.prepare("UPDATE users SET deactivated=0 WHERE id=?").bind(u.id).run();
    await c.env.DB.prepare("UPDATE users SET email=?,phone=? WHERE id=?").bind(email, phone, u.id).run();
    const ticket = rand(24);
    await c.env.DB.batch([c.env.DB.prepare("DELETE FROM oauth_tickets WHERE created<?").bind(Date.now() - 12e4), c.env.DB.prepare("INSERT INTO oauth_tickets(ticket,user_id,created) VALUES(?,?,?)").bind(ticket, u.id, Date.now())]);
    return back(c, "ticket=" + ticket);
  } catch (e) {
    console.error("jamil", e?.message);
    return fail("\u062E\u0637\u0627 \u062F\u0631 \u0627\u0631\u062A\u0628\u0627\u0637 \u0628\u0627 \u062C\u0645\u06CC\u0644");
  }
}
async function exchangeTicket(c) {
  await limit(c.env, "tkt:" + ip(c.req), 30);
  const t = str((await readJson(c.req)).ticket, 64);
  const row = await c.env.DB.prepare("DELETE FROM oauth_tickets WHERE ticket=? AND created>? RETURNING user_id").bind(t, Date.now() - 12e4).first();
  if (!row) bad("\u0628\u0644\u06CC\u062A \u0648\u0631\u0648\u062F \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u06CC\u0627 \u0645\u0646\u0642\u0636\u06CC \u0627\u0633\u062A", 401);
  const u = await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE id=?").bind(row.user_id).first();
  return json({ token: await newSession(c.env, c.req, row.user_id), user: userView(u) });
}

// src/events.js
async function push(env, uids, payload) {
  const u = [...new Set(uids)];
  if (!u.length) return;
  const body = JSON.stringify(payload), now = Date.now();
  await env.DB.batch(u.map((id) => env.DB.prepare("INSERT INTO events(user_id,payload,created) VALUES(?,?,?)").bind(id, body, now)));
}
var memberIds = async (env, rid) => (await env.DB.prepare("SELECT user_id FROM members WHERE room_id=?").bind(rid).all()).results.map((r) => r.user_id);
var lastDue = 0;
async function maintenance(env, deliver) {
  const now = Date.now();
  if (now - lastDue < 4e3) return;
  lastDue = now;
  await deliver(env, now);
  if (Math.random() < 0.05) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM events WHERE created<?").bind(now - 6e5),
      env.DB.prepare("DELETE FROM messages WHERE expires IS NOT NULL AND expires<?").bind(now),
      env.DB.prepare("DELETE FROM stories WHERE highlight IS NULL AND created<?").bind(now - 864e5 * 2)
    ]);
  }
}
var ONLINE_MS = 45e3;
function pollHandler(deliver) {
  return async (c) => {
    const q = c.url.searchParams, after = Number(q.get("after") || 0), uid = c.user.id;
    const touch = () => c.env.DB.prepare("UPDATE users SET last_seen=? WHERE id=?").bind(Date.now(), uid).run();
    await touch();
    if (after < 0) return json({ events: [], cursor: (await c.env.DB.prepare("SELECT COALESCE(MAX(id),0) m FROM events WHERE user_id=?").bind(uid).first()).m });
    const deadline = Date.now() + (q.get("wait") === "1" ? 2e4 : 0);
    for (; ; ) {
      await maintenance(c.env, deliver);
      const rows = (await c.env.DB.prepare("SELECT id,payload FROM events WHERE user_id=? AND id>? ORDER BY id LIMIT 100").bind(uid, after).all()).results;
      if (rows.length || Date.now() >= deadline) {
        await touch();
        return json({ events: rows.map((r) => ({ id: r.id, ...JSON.parse(r.payload) })), cursor: rows.length ? rows[rows.length - 1].id : after });
      }
      await sleep(1200);
    }
  };
}

// src/comments.js
async function listComments(env, target) {
  const r = await env.DB.prepare("SELECT c.id,c.text,c.parent_id,c.created,u.username,u.display_name,u.avatar_key FROM comments c JOIN users u ON u.id=c.user_id WHERE c.target=? ORDER BY c.id LIMIT 300").bind(target).all();
  return r.results.map((c) => ({ id: c.id, text: c.text, parent_id: c.parent_id, created: c.created, username: c.username, display_name: c.display_name || c.username, avatar: c.avatar_key }));
}
async function addComment(c, target) {
  await limit(c.env, "cmt:" + c.user.id, 40);
  const b = await readJson(c.req), text = str(b.text, 1e3);
  if (!text) bad("\u0645\u062A\u0646 \u0646\u0638\u0631 \u062E\u0627\u0644\u06CC \u0627\u0633\u062A");
  let parent = null;
  if (b.parent_id) {
    parent = await c.env.DB.prepare("SELECT id FROM comments WHERE id=? AND target=?").bind(Number(b.parent_id), target).first();
    if (!parent) bad("\u0646\u0638\u0631 \u0648\u0627\u0644\u062F \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  }
  const r = await c.env.DB.prepare("INSERT INTO comments(target,user_id,text,parent_id,created) VALUES(?,?,?,?,?)").bind(target, c.user.id, text, parent?.id ?? null, Date.now()).run();
  return { id: r.meta.last_row_id, text, parent_id: parent?.id ?? null, created: Date.now(), username: c.user.username, display_name: c.user.display_name || c.user.username, avatar: c.user.avatar_key };
}

// src/chat.js
var EMOJI = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F62E}", "\u{1F64F}"];
var MSG_SQL = `SELECT m.id,m.room_id,m.text,m.deleted,m.edited,m.pinned,m.created,m.fwd_from,m.media_key,m.media_mime,m.media_name,m.reply_to,m.extra,m.pending,m.send_at,m.sender_id,
 u.username sender,u.display_name sender_name,u.avatar_key sender_avatar,rt.text rt_text,rt.deleted rt_del,ru.username rt_sender,
 (SELECT COUNT(*) FROM comments c WHERE c.target='m:'||m.id) ncomments
 FROM messages m JOIN users u ON u.id=m.sender_id LEFT JOIN messages rt ON rt.id=m.reply_to LEFT JOIN users ru ON ru.id=rt.sender_id`;
var LIVE = "m.pending=0 AND (m.expires IS NULL OR m.expires>?)";
var memberRow = (env, rid, uid) => env.DB.prepare("SELECT * FROM members WHERE room_id=? AND user_id=?").bind(rid, uid).first();
var getRoom = (env, rid) => env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(rid).first();
async function hydrate(env, rows, uid) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id), P = ph(ids);
  const [re, pl, vt] = await Promise.all([
    env.DB.prepare(`SELECT x.message_id,x.emoji,u.username FROM reactions x JOIN users u ON u.id=x.user_id WHERE x.message_id IN (${P})`).bind(...ids).all(),
    env.DB.prepare(`SELECT message_id,question,options,quiz,multi FROM polls WHERE message_id IN (${P})`).bind(...ids).all(),
    env.DB.prepare(`SELECT message_id,opt,COUNT(*) c,SUM(user_id=?) mine FROM poll_votes WHERE message_id IN (${P}) GROUP BY message_id,opt`).bind(uid, ...ids).all()
  ]);
  const rx = {};
  for (const r of re.results) ((rx[r.message_id] ??= {})[r.emoji] ??= []).push(r.username);
  const polls = {};
  for (const p of pl.results) {
    const o = JSON.parse(p.options);
    polls[p.message_id] = { question: p.question, options: o.map((t) => ({ text: t, count: 0 })), mine: [], quiz: p.quiz >= 0, multi: !!p.multi, _c: p.quiz };
  }
  for (const v of vt.results) {
    const p = polls[v.message_id];
    if (p?.options[v.opt]) {
      p.options[v.opt].count = v.c;
      if (v.mine) p.mine.push(v.opt);
    }
  }
  for (const p of Object.values(polls)) {
    p.total = p.options.reduce((a, o) => a + o.count, 0);
    p.correct = p.quiz && p.mine.length ? p._c : null;
    delete p._c;
  }
  return rows.map((m) => ({
    id: m.id,
    room: m.room_id,
    sender: m.sender,
    sender_name: m.sender_name || m.sender,
    sender_avatar: m.sender_avatar || null,
    text: m.deleted ? "" : m.text,
    deleted: !!m.deleted,
    edited: !!m.edited,
    pinned: !!m.pinned,
    created: m.created,
    fwd_from: m.fwd_from || null,
    media: !m.deleted && m.media_key ? { key: m.media_key, mime: m.media_mime, name: m.media_name } : null,
    extra: !m.deleted && m.extra ? JSON.parse(m.extra) : null,
    poll: m.deleted ? null : polls[m.id] || null,
    ncomments: m.ncomments,
    scheduled: m.pending ? m.send_at : null,
    reply_to: m.reply_to && m.rt_sender ? { id: m.reply_to, sender: m.rt_sender, text: m.rt_del ? "" : (m.rt_text || "").slice(0, 80) } : null,
    reactions: rx[m.id] || {}
  }));
}
var one = async (env, mid, uid) => (await hydrate(env, (await env.DB.prepare(`${MSG_SQL} WHERE m.id=?`).bind(mid).all()).results, uid))[0];
async function roomViews(env, user, ids) {
  if (!ids.length) return [];
  const now = Date.now(), uid = user.id;
  const base = (await env.DB.prepare(`SELECT r.id,r.kind,r.title,r.description,r.is_public,r.ttl,r.invite_code,mem.role,mem.muted,mem.archived,mem.last_read_id,
    (SELECT COUNT(*) FROM messages x WHERE x.room_id=r.id AND x.id>mem.last_read_id AND x.sender_id!=? AND x.deleted=0 AND x.pending=0 AND (x.expires IS NULL OR x.expires>?)) unread,
    (SELECT MAX(id) FROM messages x WHERE x.room_id=r.id AND x.pending=0 AND (x.expires IS NULL OR x.expires>?)) last_id,
    (SELECT COUNT(*) FROM members q WHERE q.room_id=r.id) mcount
    FROM members mem JOIN rooms r ON r.id=mem.room_id WHERE mem.user_id=? AND r.id IN (${ph(ids)})`).bind(uid, now, now, uid, ...ids).all()).results;
  const small = base.filter((r) => r.kind !== "channel").map((r) => r.id);
  const mem = small.length ? (await env.DB.prepare(`SELECT mm.room_id,u.username,u.display_name,u.avatar_key,mm.role,mm.last_read_id FROM members mm JOIN users u ON u.id=mm.user_id WHERE mm.room_id IN (${ph(small)})`).bind(...small).all()).results : [];
  const lastIds = base.map((r) => r.last_id).filter(Boolean);
  const lasts = lastIds.length ? await hydrate(env, (await env.DB.prepare(`${MSG_SQL} WHERE m.id IN (${ph(lastIds)})`).bind(...lastIds).all()).results, uid) : [];
  const lastBy = Object.fromEntries(lasts.map((m) => [m.room, m])), memBy = {};
  for (const m of mem) (memBy[m.room_id] ??= []).push(m);
  return base.map((r) => {
    const ms = memBy[r.id] || [], peer = r.kind === "direct" ? ms.find((m) => m.username !== user.username) : null, admin = r.role === "admin";
    return {
      id: r.id,
      kind: r.kind,
      role: r.role,
      muted: !!r.muted,
      archived: !!r.archived,
      unread: r.unread,
      last: lastBy[r.id] || null,
      description: r.description,
      is_public: !!r.is_public,
      ttl: r.ttl,
      invite: admin ? r.invite_code : null,
      member_count: r.mcount,
      title: r.kind === "direct" ? peer ? peer.display_name || peer.username : "\u2014" : r.title,
      peer: peer?.username || null,
      peer_avatar: peer?.avatar_key || null,
      peer_read_id: peer?.last_read_id ?? null,
      members: ms.map((m) => ({ username: m.username, display_name: m.display_name || m.username, avatar: m.avatar_key, role: m.role }))
    };
  });
}
async function listRooms(c) {
  const ids = (await c.env.DB.prepare("SELECT room_id FROM members WHERE user_id=? ORDER BY (SELECT COALESCE(MAX(id),0) FROM messages WHERE room_id=members.room_id) DESC, room_id DESC LIMIT 80").bind(c.user.id).all()).results.map((r) => r.room_id);
  const v = await roomViews(c.env, c.user, ids);
  return json(ids.map((id) => v.find((r) => r.id === id)).filter(Boolean));
}
var one1 = async (c, rid) => (await roomViews(c.env, c.user, [rid]))[0];
var isBlocked = async (env, a, b) => !!await env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=?1 AND blocked_id=?2) OR (user_id=?2 AND blocked_id=?1)").bind(a, b).first();
async function createRoom(c) {
  const b = await readJson(c.req), now = Date.now(), uid = c.user.id;
  const kind = b.kind === "channel" ? "channel" : null;
  const names = [...new Set((Array.isArray(b.usernames) ? b.usernames : b.username ? [b.username] : []).map((n) => str(n, 30)).filter(Boolean))].slice(0, 200);
  const others = names.length ? (await c.env.DB.prepare(`SELECT id,username,dm_policy FROM users WHERE username IN (${ph(names)}) AND id!=? AND deactivated=0`).bind(...names, uid).all()).results : [];
  if (!kind && !others.length) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  let rid, created = true;
  if (kind) {
    const title = str(b.title, 80);
    if (!title) bad("\u0639\u0646\u0648\u0627\u0646 \u06A9\u0627\u0646\u0627\u0644 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A");
    rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,title,description,is_public,created_by,created) VALUES('channel',?,?,?,?,?)").bind(title, str(b.description, 300), b.public ? 1 : 0, uid, now).run()).meta.last_row_id;
  } else if (others.length === 1 && !b.title) {
    if (await isBlocked(c.env, uid, others[0].id)) bad("\u0627\u0645\u06A9\u0627\u0646 \u06AF\u0641\u062A\u06AF\u0648 \u0628\u0627 \u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F", 403);
    const ex = await c.env.DB.prepare("SELECT r.id FROM rooms r JOIN members a ON a.room_id=r.id AND a.user_id=? JOIN members b ON b.room_id=r.id AND b.user_id=? WHERE r.kind='direct'").bind(uid, others[0].id).first();
    if (ex) {
      rid = ex.id;
      created = false;
    } else rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,created_by,created) VALUES('direct',?,?)").bind(uid, now).run()).meta.last_row_id;
  } else {
    const title = str(b.title, 80);
    if (!title) bad("\u0639\u0646\u0648\u0627\u0646 \u06AF\u0631\u0648\u0647 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A");
    rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,title,description,created_by,created) VALUES('group',?,?,?,?)").bind(title, str(b.description, 300), uid, now).run()).meta.last_row_id;
  }
  if (created) {
    const direct = !kind && others.length === 1 && !b.title;
    await c.env.DB.batch([c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,?,?)").bind(rid, uid, "admin", now), ...others.map((o) => c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,?,?)").bind(rid, o.id, direct ? "admin" : "member", now))]);
    c.wait(push(c.env, others.map((o) => o.id), { type: "room", room: { id: rid } }));
  }
  return json(await one1(c, rid), created ? 201 : 200);
}
async function savedRoom(c) {
  const r = await c.env.DB.prepare("SELECT r.id FROM rooms r JOIN members m ON m.room_id=r.id WHERE r.kind='saved' AND m.user_id=?").bind(c.user.id).first();
  return json(await one1(c, r.id));
}
async function patchRoom(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id);
  if (!m) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const room = await getRoom(c.env, rid), b = await readJson(c.req), admin = m.role === "admin" && room.kind !== "direct" && room.kind !== "saved";
  if ("muted" in b) await c.env.DB.prepare("UPDATE members SET muted=? WHERE room_id=? AND user_id=?").bind(b.muted ? 1 : 0, rid, c.user.id).run();
  if ("archived" in b) await c.env.DB.prepare("UPDATE members SET archived=? WHERE room_id=? AND user_id=?").bind(b.archived ? 1 : 0, rid, c.user.id).run();
  if ("ttl" in b) {
    if (![0, 3600, 86400, 604800].includes(b.ttl)) bad("\u0645\u0642\u062F\u0627\u0631 \u0646\u0627\u0645\u0639\u062A\u0628\u0631");
    if (room.kind === "group" || room.kind === "channel" ? !admin : false) bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0645\u062C\u0627\u0632 \u0627\u0633\u062A", 403);
    await c.env.DB.prepare("UPDATE rooms SET ttl=? WHERE id=?").bind(b.ttl, rid).run();
  }
  for (const f of ["title", "description", "public"]) if (f in b) {
    if (!admin) bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0627\u06CC\u0646 \u0631\u0627 \u062A\u063A\u06CC\u06CC\u0631 \u062F\u0647\u062F", 403);
    if (f === "title") {
      const t = str(b.title, 80);
      if (!t) bad("\u0639\u0646\u0648\u0627\u0646 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
      await c.env.DB.prepare("UPDATE rooms SET title=? WHERE id=?").bind(t, rid).run();
    }
    if (f === "description") await c.env.DB.prepare("UPDATE rooms SET description=? WHERE id=?").bind(str(b.description, 300), rid).run();
    if (f === "public" && room.kind === "channel") await c.env.DB.prepare("UPDATE rooms SET is_public=? WHERE id=?").bind(b.public ? 1 : 0, rid).run();
  }
  if ("title" in b || "description" in b) c.wait(memberIds(c.env, rid).then((ids) => push(c.env, ids, { type: "room", room: { id: rid } })));
  return json(await one1(c, rid));
}
async function addMember(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id);
  if (!m) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const room = await getRoom(c.env, rid);
  if (!["group", "channel"].includes(room.kind) || m.role !== "admin") bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0639\u0636\u0648 \u0627\u0636\u0627\u0641\u0647 \u06A9\u0646\u062F", 403);
  const u = await c.env.DB.prepare("SELECT id FROM users WHERE username=? AND deactivated=0").bind(str((await readJson(c.req)).username, 30)).first();
  if (!u) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO members(room_id,user_id,role,joined) VALUES(?,?,'member',?)").bind(rid, u.id, Date.now()).run();
  c.wait(push(c.env, [u.id], { type: "room", room: { id: rid } }));
  return json(await one1(c, rid));
}
async function removeMember(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id);
  if (!m) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const room = await getRoom(c.env, rid);
  if (!["group", "channel"].includes(room.kind)) bad("\u0641\u0642\u0637 \u062F\u0631 \u06AF\u0631\u0648\u0647\u200C\u0647\u0627 \u0648 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627 \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A");
  const t = await c.env.DB.prepare("SELECT id FROM users WHERE username=?").bind(c.params.username).first();
  if (!t) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (t.id !== c.user.id && m.role !== "admin") bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0639\u0636\u0648 \u0631\u0627 \u062D\u0630\u0641 \u06A9\u0646\u062F", 403);
  const before = room.kind === "channel" ? [t.id] : await memberIds(c.env, rid);
  await c.env.DB.prepare("DELETE FROM members WHERE room_id=? AND user_id=?").bind(rid, t.id).run();
  const left = (await c.env.DB.prepare("SELECT user_id,role FROM members WHERE room_id=? ORDER BY joined").bind(rid).all()).results;
  if (!left.length) await c.env.DB.prepare("DELETE FROM rooms WHERE id=?").bind(rid).run();
  else if (!left.some((r) => r.role === "admin")) await c.env.DB.prepare("UPDATE members SET role='admin' WHERE room_id=? AND user_id=?").bind(rid, left[0].user_id).run();
  c.wait(push(c.env, before, { type: "room", room: { id: rid } }));
  return json(null, 204);
}
async function listMessages(c) {
  const rid = Number(c.params.id);
  if (!await memberRow(c.env, rid, c.user.id)) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const q = c.url.searchParams, args = [rid, Date.now()];
  let where = "m.room_id=? AND " + LIVE;
  if (q.get("pinned")) where += " AND m.pinned=1 AND m.deleted=0";
  if (q.get("q")) {
    where += " AND m.deleted=0 AND m.text LIKE ? ESCAPE '\\'";
    args.push("%" + str(q.get("q"), 100).replace(/[\\%_]/g, "\\$&") + "%");
  }
  if (/^\d+$/.test(q.get("before") || "")) {
    where += " AND m.id<?";
    args.push(Number(q.get("before")));
  }
  const rows = (await c.env.DB.prepare(`${MSG_SQL} WHERE ${where} ORDER BY m.id DESC LIMIT 31`).bind(...args).all()).results;
  return json({ results: await hydrate(c.env, rows.slice(0, 30).reverse(), c.user.id), has_more: rows.length > 30 });
}
async function listScheduled(c) {
  const rid = Number(c.params.id);
  if (!await memberRow(c.env, rid, c.user.id)) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const rows = (await c.env.DB.prepare(`${MSG_SQL} WHERE m.room_id=? AND m.pending=1 AND m.sender_id=? ORDER BY m.send_at`).bind(rid, c.user.id).all()).results;
  return json(await hydrate(c.env, rows, c.user.id));
}
async function insertMessage(c, rid, o) {
  const room = await getRoom(c.env, rid), mem = await memberRow(c.env, rid, c.user.id), ids = await memberIds(c.env, rid);
  if (room.kind === "channel" && mem.role !== "admin") bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631\u0627\u0646 \u06A9\u0627\u0646\u0627\u0644 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u0646\u062F \u067E\u0633\u062A \u0628\u06AF\u0630\u0627\u0631\u0646\u062F", 403);
  if (room.kind === "direct") {
    const peer = ids.find((i) => i !== c.user.id);
    if (peer) {
      if (await isBlocked(c.env, c.user.id, peer)) bad("\u0627\u0631\u0633\u0627\u0644 \u067E\u06CC\u0627\u0645 \u0628\u0647 \u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0645\u0645\u06A9\u0646 \u0646\u06CC\u0633\u062A", 403);
      const p = await c.env.DB.prepare("SELECT dm_policy,deactivated FROM users WHERE id=?").bind(peer).first();
      if (p.deactivated) bad("\u0627\u06CC\u0646 \u062D\u0633\u0627\u0628 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0627\u0633\u062A", 403);
      if (p.dm_policy === "following" && !await c.env.DB.prepare("SELECT 1 FROM follows WHERE follower_id=? AND followee_id=? AND status='accepted'").bind(peer, c.user.id).first()) bad("\u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0641\u0642\u0637 \u0627\u0632 \u0627\u0641\u0631\u0627\u062F\u06CC \u06A9\u0647 \u062F\u0646\u0628\u0627\u0644 \u0645\u06CC\u200C\u06A9\u0646\u062F \u067E\u06CC\u0627\u0645 \u0645\u06CC\u200C\u067E\u0630\u06CC\u0631\u062F", 403);
    }
  }
  await limit(c.env, "msg:" + c.user.id, 90);
  const rt = o.reply_to ? await c.env.DB.prepare("SELECT id FROM messages WHERE id=? AND room_id=?").bind(Number(o.reply_to), rid).first() : null;
  const now = Date.now(), pending = o.send_at && o.send_at > now + 2e3 ? 1 : 0;
  const r = await c.env.DB.prepare("INSERT INTO messages(room_id,sender_id,text,reply_to,fwd_from,media_key,media_mime,media_name,extra,pending,send_at,expires,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(rid, c.user.id, o.text, rt?.id ?? null, o.fwd_from ?? null, o.media?.key ?? null, o.media?.mime ?? null, o.media?.name ?? null, o.extra ? JSON.stringify(o.extra) : null, pending, pending ? o.send_at : null, room.ttl ? now + room.ttl * 1e3 : null, now).run();
  const id = r.meta.last_row_id;
  if (o.poll) await c.env.DB.prepare("INSERT INTO polls(message_id,question,options,quiz,multi) VALUES(?,?,?,?,?)").bind(id, o.poll.question, JSON.stringify(o.poll.options), o.poll.quiz, o.poll.multi ? 1 : 0).run();
  const msg = await one(c.env, id, c.user.id);
  if (!pending) {
    await c.env.DB.prepare("UPDATE members SET last_read_id=MAX(last_read_id,?) WHERE room_id=? AND user_id=?").bind(id, rid, c.user.id).run();
    c.wait(push(c.env, ids, { type: "message", message: msg }));
  }
  return msg;
}
async function sendMessage(c) {
  const rid = Number(c.params.id);
  if (!await memberRow(c.env, rid, c.user.id)) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const b = await readJson(c.req);
  let text = str(b.text, 4e3), media2 = null, extra = null;
  if (b.upload) {
    media2 = await saveOwned(c.env, c.user.id, b.upload);
    if (!media2) bad("\u0641\u0627\u06CC\u0644 \u067E\u06CC\u0648\u0633\u062A \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
    if (b.sticker) extra = { type: "sticker" };
  }
  if (b.location) {
    const la = Number(b.location.lat), lo = Number(b.location.lng);
    if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) bad("\u0645\u062E\u062A\u0635\u0627\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
    extra = { type: "location", lat: la, lng: lo };
  }
  if (b.contact) {
    const u = await c.env.DB.prepare("SELECT username,display_name FROM users WHERE username=? AND deactivated=0").bind(str(b.contact, 30)).first();
    if (!u) bad("\u0645\u062E\u0627\u0637\u0628 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
    extra = { type: "contact", username: u.username, display_name: u.display_name || u.username };
  }
  if (!text && !media2 && !extra) bad("\u067E\u06CC\u0627\u0645 \u062E\u0627\u0644\u06CC \u0627\u0633\u062A");
  const sendAt = b.send_at ? Number(b.send_at) : 0;
  if (sendAt && sendAt > Date.now() + 30 * 864e5) bad("\u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC \u062D\u062F\u0627\u06A9\u062B\u0631 \u06F3\u06F0 \u0631\u0648\u0632 \u0622\u06CC\u0646\u062F\u0647 \u0627\u0633\u062A");
  return json(await insertMessage(c, rid, { text, reply_to: b.reply_to, media: media2, extra, send_at: sendAt }), 201);
}
async function sendPoll(c) {
  const rid = Number(c.params.id);
  if (!await memberRow(c.env, rid, c.user.id)) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const room = await getRoom(c.env, rid);
  if (room.kind === "saved") bad("\u0646\u0638\u0631\u0633\u0646\u062C\u06CC \u062F\u0631 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647 \u0645\u0645\u06A9\u0646 \u0646\u06CC\u0633\u062A");
  const b = await readJson(c.req), q = str(b.question, 200), opts = (Array.isArray(b.options) ? b.options : []).map((o) => str(o, 100)).filter(Boolean).slice(0, 10);
  if (!q || opts.length < 2) bad("\u0633\u0624\u0627\u0644 \u0648 \u062D\u062F\u0627\u0642\u0644 \u06F2 \u06AF\u0632\u06CC\u0646\u0647 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A");
  let quiz = -1;
  if (b.quiz != null) {
    quiz = Number(b.quiz);
    if (!Number.isInteger(quiz) || quiz < 0 || quiz >= opts.length) bad("\u06AF\u0632\u06CC\u0646\u0647 \u0635\u062D\u06CC\u062D \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  }
  return json(await insertMessage(c, rid, { text: q, poll: { question: q, options: opts, quiz, multi: !!b.multi && quiz < 0 } }), 201);
}
async function vote(c) {
  const m = await accessible(c, Number(c.params.id));
  const p = await c.env.DB.prepare("SELECT * FROM polls WHERE message_id=?").bind(m.id).first();
  if (!p) bad("\u0646\u0638\u0631\u0633\u0646\u062C\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const opt = (await readJson(c.req)).option, n = JSON.parse(p.options).length;
  if (!Number.isInteger(opt) || opt < 0 || opt >= n) bad("\u06AF\u0632\u06CC\u0646\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  const had = await c.env.DB.prepare("SELECT opt FROM poll_votes WHERE message_id=? AND user_id=?").bind(m.id, c.user.id).all();
  if (p.quiz >= 0 && had.results.length) bad("\u062F\u0631 \u0622\u0632\u0645\u0648\u0646 \u0641\u0642\u0637 \u06CC\u06A9\u200C\u0628\u0627\u0631 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u067E\u0627\u0633\u062E \u062F\u0647\u06CC\u062F", 409);
  if (p.multi) {
    const d = await c.env.DB.prepare("DELETE FROM poll_votes WHERE message_id=? AND user_id=? AND opt=?").bind(m.id, c.user.id, opt).run();
    if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO poll_votes(message_id,user_id,opt) VALUES(?,?,?)").bind(m.id, c.user.id, opt).run();
  } else await c.env.DB.batch([c.env.DB.prepare("DELETE FROM poll_votes WHERE message_id=? AND user_id=?").bind(m.id, c.user.id), c.env.DB.prepare("INSERT INTO poll_votes(message_id,user_id,opt) VALUES(?,?,?)").bind(m.id, c.user.id, opt)]);
  c.wait(memberIds(c.env, m.room_id).then(async (ids) => {
    for (const id of ids) push(c.env, [id], { type: "message_update", message: await one(c.env, m.id, id) });
  }));
  return json(await one(c.env, m.id, c.user.id));
}
async function accessible(c, mid) {
  return await c.env.DB.prepare("SELECT m.*, mem.role FROM messages m JOIN members mem ON mem.room_id=m.room_id AND mem.user_id=? WHERE m.id=? AND m.pending=0").bind(c.user.id, mid).first() || bad("\u067E\u06CC\u0627\u0645 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
}
async function broadcastUpdate(c, m) {
  const ids = await memberIds(c.env, m.room_id);
  c.wait((async () => {
    for (const id of ids) await push(c.env, [id], { type: "message_update", message: await one(c.env, m.id, id) });
  })());
  return one(c.env, m.id, c.user.id);
}
async function editMessage(c) {
  const m = await accessible(c, Number(c.params.id));
  if (m.sender_id !== c.user.id) bad("\u0641\u0642\u0637 \u0641\u0631\u0633\u062A\u0646\u062F\u0647 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u067E\u06CC\u0627\u0645 \u0631\u0627 \u0648\u06CC\u0631\u0627\u06CC\u0634 \u06A9\u0646\u062F", 403);
  if (m.deleted) bad("\u067E\u06CC\u0627\u0645 \u062D\u0630\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  const t = str((await readJson(c.req)).text, 4e3);
  if (!t) bad("\u067E\u06CC\u0627\u0645 \u062E\u0627\u0644\u06CC \u0627\u0633\u062A");
  await c.env.DB.prepare("UPDATE messages SET text=?,edited=1 WHERE id=?").bind(t, m.id).run();
  return json(await broadcastUpdate(c, m));
}
async function deleteMessage(c) {
  const mid = Number(c.params.id);
  const pend = await c.env.DB.prepare("SELECT id FROM messages WHERE id=? AND sender_id=? AND pending=1").bind(mid, c.user.id).first();
  if (pend) {
    await c.env.DB.prepare("DELETE FROM messages WHERE id=?").bind(mid).run();
    return json(null, 204);
  }
  const m = await accessible(c, mid), room = await getRoom(c.env, m.room_id);
  if (m.sender_id !== c.user.id && !(["group", "channel"].includes(room.kind) && m.role === "admin")) bad("\u0627\u062C\u0627\u0632\u0647 \u062D\u0630\u0641 \u0627\u06CC\u0646 \u067E\u06CC\u0627\u0645 \u0631\u0627 \u0646\u062F\u0627\u0631\u06CC\u062F", 403);
  await c.env.DB.prepare("UPDATE messages SET deleted=1,pinned=0 WHERE id=?").bind(m.id).run();
  return json(await broadcastUpdate(c, m));
}
async function react(c) {
  const m = await accessible(c, Number(c.params.id)), e = (await readJson(c.req)).emoji;
  if (!EMOJI.includes(e)) bad("\u0627\u06CC\u0645\u0648\u062C\u06CC \u0645\u062C\u0627\u0632 \u0646\u06CC\u0633\u062A");
  const del = await c.env.DB.prepare("DELETE FROM reactions WHERE message_id=? AND user_id=? AND emoji=?").bind(m.id, c.user.id, e).run();
  if (!del.meta.changes) await c.env.DB.prepare("INSERT INTO reactions(message_id,user_id,emoji) VALUES(?,?,?)").bind(m.id, c.user.id, e).run();
  return json(await broadcastUpdate(c, m));
}
async function pin(c) {
  const m = await accessible(c, Number(c.params.id)), room = await getRoom(c.env, m.room_id);
  if (["group", "channel"].includes(room.kind) && m.role !== "admin") bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u067E\u06CC\u0627\u0645 \u0631\u0627 \u0633\u0646\u062C\u0627\u0642 \u06A9\u0646\u062F", 403);
  if (m.deleted) bad("\u067E\u06CC\u0627\u0645 \u062D\u0630\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  await c.env.DB.prepare("UPDATE messages SET pinned=1-pinned WHERE id=?").bind(m.id).run();
  return json(await broadcastUpdate(c, m));
}
async function forward(c) {
  const m = await accessible(c, Number(c.params.id));
  if (m.deleted) bad("\u067E\u06CC\u0627\u0645 \u062D\u0630\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  const to = Number((await readJson(c.req)).room_id);
  if (!await memberRow(c.env, to, c.user.id)) bad("\u0627\u062A\u0627\u0642 \u0645\u0642\u0635\u062F \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const src = await c.env.DB.prepare("SELECT username FROM users WHERE id=?").bind(m.sender_id).first();
  return json(await insertMessage(c, to, { text: m.text, fwd_from: m.fwd_from || src.username, media: m.media_key ? { key: m.media_key, mime: m.media_mime, name: m.media_name } : null, extra: m.extra ? JSON.parse(m.extra) : null }), 201);
}
async function markRead(c) {
  const rid = Number(c.params.id);
  const mem = await memberRow(c.env, rid, c.user.id);
  if (!mem) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const last = (await c.env.DB.prepare("SELECT COALESCE(MAX(id),0) id FROM messages WHERE room_id=? AND pending=0").bind(rid).first()).id;
  await c.env.DB.prepare("UPDATE members SET last_read_id=MAX(last_read_id,?) WHERE room_id=? AND user_id=?").bind(last, rid, c.user.id).run();
  const me2 = await c.env.DB.prepare("SELECT hide_seen FROM users WHERE id=?").bind(c.user.id).first();
  if (!me2.hide_seen) c.wait(memberIds(c.env, rid).then((ids) => push(c.env, ids.filter((i) => i !== c.user.id), { type: "read", room: rid, user: c.user.username, last_read_id: last })));
  return json(null, 204);
}
async function typing(c) {
  const rid = Number(c.params.id);
  if (!await memberRow(c.env, rid, c.user.id)) bad("\u0627\u062A\u0627\u0642 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  await limit(c.env, "typ:" + c.user.id, 60);
  c.wait(memberIds(c.env, rid).then((ids) => push(c.env, ids.filter((i) => i !== c.user.id), { type: "typing", room: rid, user: c.user.username })));
  return json(null, 204);
}
async function deliverDue(env, now) {
  const due = (await env.DB.prepare("SELECT id,room_id,sender_id FROM messages WHERE pending=1 AND send_at<=? LIMIT 20").bind(now).all()).results;
  for (const d of due) {
    const r = await env.DB.prepare("INSERT INTO messages(room_id,sender_id,text,reply_to,fwd_from,media_key,media_mime,media_name,extra,expires,created) SELECT room_id,sender_id,text,reply_to,fwd_from,media_key,media_mime,media_name,extra,(SELECT CASE WHEN ttl>0 THEN ?1+ttl*1000 END FROM rooms WHERE id=messages.room_id),?1 FROM messages WHERE id=?2 AND pending=1").bind(now, d.id).run();
    await env.DB.prepare("DELETE FROM messages WHERE id=? AND pending=1").bind(d.id).run();
    const id = r.meta.last_row_id;
    if (!id) continue;
    const ids = await memberIds(env, d.room_id);
    await env.DB.prepare("UPDATE members SET last_read_id=MAX(last_read_id,?) WHERE room_id=? AND user_id=?").bind(id, d.room_id, d.sender_id).run();
    for (const uid of ids) await push(env, [uid], { type: "message", message: await one(env, id, uid) });
  }
}
async function comments(c) {
  const m = await accessible(c, Number(c.params.id)), room = await getRoom(c.env, m.room_id);
  if (room.kind !== "channel") bad("\u0646\u0638\u0631 \u0641\u0642\u0637 \u0628\u0631\u0627\u06CC \u067E\u0633\u062A\u200C\u0647\u0627\u06CC \u06A9\u0627\u0646\u0627\u0644 \u0627\u0633\u062A");
  if (c.req.method === "GET") return json(await listComments(c.env, "m:" + m.id));
  return json(await addComment(c, "m:" + m.id), 201);
}
async function stats(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id);
  if (!m || m.role !== "admin") bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u06A9\u0627\u0646\u0627\u0644", 403);
  const r = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM members WHERE room_id=?1) subscribers,(SELECT COUNT(*) FROM messages WHERE room_id=?1 AND deleted=0 AND pending=0) posts,
    (SELECT COUNT(*) FROM reactions x JOIN messages g ON g.id=x.message_id WHERE g.room_id=?1) reactions,(SELECT COUNT(*) FROM comments x JOIN messages g ON 'm:'||g.id=x.target WHERE g.room_id=?1) comments`).bind(rid).first();
  return json(r);
}
async function discover(c) {
  const q = str(c.url.searchParams.get("q"), 50).replace(/[\\%_]/g, "\\$&");
  const r = await c.env.DB.prepare(`SELECT r.id,r.title,r.description,(SELECT COUNT(*) FROM members m WHERE m.room_id=r.id) members,EXISTS(SELECT 1 FROM members m WHERE m.room_id=r.id AND m.user_id=?) joined FROM rooms r WHERE r.kind='channel' AND r.is_public=1 AND (r.title LIKE ? ESCAPE '\\' OR r.description LIKE ? ESCAPE '\\') ORDER BY members DESC LIMIT 30`).bind(c.user.id, "%" + q + "%", "%" + q + "%").all();
  return json(r.results.map((x) => ({ ...x, joined: !!x.joined })));
}
async function joinPublic(c) {
  const rid = Number(c.params.id), room = await getRoom(c.env, rid);
  if (!room || room.kind !== "channel" || !room.is_public) bad("\u06A9\u0627\u0646\u0627\u0644 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO members(room_id,user_id,role,joined) VALUES(?,?,'member',?)").bind(rid, c.user.id, Date.now()).run();
  return json(await one1(c, rid));
}
async function makeInvite(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id), room = await getRoom(c.env, rid);
  if (!m || m.role !== "admin" || !["group", "channel"].includes(room.kind)) bad("\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A \u0628\u0633\u0627\u0632\u062F", 403);
  const code = rand(8);
  await c.env.DB.prepare("UPDATE rooms SET invite_code=? WHERE id=?").bind(code, rid).run();
  return json({ code });
}
async function inviteInfo(c) {
  const r = await c.env.DB.prepare("SELECT id,kind,title,description,(SELECT COUNT(*) FROM members m WHERE m.room_id=rooms.id) members FROM rooms WHERE invite_code=?").bind(c.params.code).first();
  return r ? json(r) : bad("\u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A", 404);
}
async function joinInvite(c) {
  const r = await c.env.DB.prepare("SELECT id FROM rooms WHERE invite_code=?").bind(c.params.code).first();
  if (!r) bad("\u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO members(room_id,user_id,role,joined) VALUES(?,?,'member',?)").bind(r.id, c.user.id, Date.now()).run();
  return json(await one1(c, r.id));
}
async function folders(c) {
  if (c.req.method === "POST") {
    const b = await readJson(c.req), name = str(b.name, 30);
    if (!name) bad("\u0646\u0627\u0645 \u067E\u0648\u0634\u0647 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A");
    if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM folders WHERE user_id=?").bind(c.user.id).first()).n >= 10) bad("\u062D\u062F\u0627\u06A9\u062B\u0631 \u06F1\u06F0 \u067E\u0648\u0634\u0647");
    const r = await c.env.DB.prepare("INSERT INTO folders(user_id,name) VALUES(?,?)").bind(c.user.id, name).run();
    return json({ id: r.meta.last_row_id, name, rooms: [] }, 201);
  }
  return json((await c.env.DB.prepare("SELECT id,name,rooms FROM folders WHERE user_id=? ORDER BY id").bind(c.user.id).all()).results.map((f) => ({ ...f, rooms: JSON.parse(f.rooms) })));
}
async function folderItem(c) {
  const id = Number(c.params.id), f = await c.env.DB.prepare("SELECT id FROM folders WHERE id=? AND user_id=?").bind(id, c.user.id).first();
  if (!f) bad("\u067E\u0648\u0634\u0647 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (c.req.method === "DELETE") {
    await c.env.DB.prepare("DELETE FROM folders WHERE id=?").bind(id).run();
    return json(null, 204);
  }
  const b = await readJson(c.req);
  if ("name" in b) await c.env.DB.prepare("UPDATE folders SET name=? WHERE id=?").bind(str(b.name, 30) || "\u067E\u0648\u0634\u0647", id).run();
  if (Array.isArray(b.rooms)) {
    const ids = [...new Set(b.rooms.map(Number).filter(Number.isInteger))].slice(0, 80);
    const ok = ids.length ? (await c.env.DB.prepare(`SELECT room_id FROM members WHERE user_id=? AND room_id IN (${ph(ids)})`).bind(c.user.id, ...ids).all()).results.map((r) => r.room_id) : [];
    await c.env.DB.prepare("UPDATE folders SET rooms=? WHERE id=?").bind(JSON.stringify(ok), id).run();
  }
  const x = await c.env.DB.prepare("SELECT id,name,rooms FROM folders WHERE id=?").bind(id).first();
  return json({ ...x, rooms: JSON.parse(x.rooms) });
}
async function stickers(c) {
  if (c.req.method === "POST") {
    const up = await saveOwned(c.env, c.user.id, (await readJson(c.req)).upload, "image/");
    if (!up) bad("\u062A\u0635\u0648\u06CC\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
    if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM stickers WHERE user_id=?").bind(c.user.id).first()).n >= 40) bad("\u062D\u062F\u0627\u06A9\u062B\u0631 \u06F4\u06F0 \u0627\u0633\u062A\u06CC\u06A9\u0631");
    const r = await c.env.DB.prepare("INSERT INTO stickers(user_id,key,mime) VALUES(?,?,?)").bind(c.user.id, up.key, up.mime).run();
    return json({ id: r.meta.last_row_id, key: up.key, mime: up.mime }, 201);
  }
  return json((await c.env.DB.prepare("SELECT id,key,mime FROM stickers WHERE user_id=? ORDER BY id DESC").bind(c.user.id).all()).results);
}
async function deleteSticker(c) {
  await c.env.DB.prepare("DELETE FROM stickers WHERE id=? AND user_id=?").bind(Number(c.params.id), c.user.id).run();
  return json(null, 204);
}
async function searchUsers(c) {
  const q = str(c.url.searchParams.get("q"), 30).replace(/[\\%_]/g, "\\$&");
  if (q.length < 2) return json([]);
  const r = await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE deactivated=0 AND username!='bixapp' AND (username LIKE ?1 ESCAPE '\\' OR display_name LIKE ?1 ESCAPE '\\') AND id!=?2 LIMIT 10").bind("%" + q + "%", c.user.id).all();
  return json(r.results.map(userView));
}
async function toggleBlock(c) {
  const u = await c.env.DB.prepare("SELECT id FROM users WHERE username=?").bind(c.params.username).first();
  if (!u) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (u.id === c.user.id) bad("\u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u062E\u0648\u062F\u062A\u0627\u0646 \u0631\u0627 \u0645\u0633\u062F\u0648\u062F \u06A9\u0646\u06CC\u062F");
  const d = await c.env.DB.prepare("DELETE FROM blocks WHERE user_id=? AND blocked_id=?").bind(c.user.id, u.id).run();
  if (!d.meta.changes) await c.env.DB.batch([c.env.DB.prepare("INSERT INTO blocks(user_id,blocked_id) VALUES(?,?)").bind(c.user.id, u.id), c.env.DB.prepare("DELETE FROM follows WHERE (follower_id=?1 AND followee_id=?2) OR (follower_id=?2 AND followee_id=?1)").bind(c.user.id, u.id)]);
  return json({ blocked: !d.meta.changes });
}
async function listBlocks(c) {
  return json((await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key FROM blocks b JOIN users u ON u.id=b.blocked_id WHERE b.user_id=?").bind(c.user.id).all()).results.map(userView));
}
async function report(c) {
  await limit(c.env, "rep:" + c.user.id, 10);
  const b = await readJson(c.req), kind = str(b.kind, 20), target = str(b.target, 60), reason = str(b.reason, 500);
  if (!["user", "message", "post", "app"].includes(kind) || !target || !reason) bad("\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u06AF\u0632\u0627\u0631\u0634 \u06A9\u0627\u0645\u0644 \u0646\u06CC\u0633\u062A");
  await c.env.DB.prepare("INSERT INTO reports(reporter_id,kind,target,reason,created) VALUES(?,?,?,?,?)").bind(c.user.id, kind, target, reason, Date.now()).run();
  return json({ ok: true }, 201);
}
async function dmTo(c, peerId, text) {
  const uid = c.user.id;
  let room = await c.env.DB.prepare("SELECT r.id FROM rooms r JOIN members a ON a.room_id=r.id AND a.user_id=?1 JOIN members b ON b.room_id=r.id AND b.user_id=?2 WHERE r.kind='direct'").bind(uid, peerId).first(), rid = room?.id;
  if (!rid) {
    const now = Date.now();
    rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,created_by,created) VALUES('direct',?,?)").bind(uid, now).run()).meta.last_row_id;
    await c.env.DB.batch([c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,'admin',?)").bind(rid, uid, now), c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,'admin',?)").bind(rid, peerId, now)]);
    c.wait(push(c.env, [peerId], { type: "room", room: { id: rid } }));
  }
  return insertMessage(c, rid, { text });
}

// src/social.js
var DAY = 864e5;
async function notify(env, uid, kind, actor, target) {
  if (!uid || uid === actor.id) return;
  await env.DB.prepare("INSERT INTO notifications(user_id,kind,actor_id,target,created) VALUES(?,?,?,?,?)").bind(uid, kind, actor.id, target, Date.now()).run();
  await push(env, [uid], { type: "notif", kind, actor: actor.username });
}
var VISIBLE = `p.deleted=0 AND u.deactivated=0 AND (u.private=0 OR u.id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=u.id AND f.status='accepted'))
 AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=?1 AND b.blocked_id=u.id) OR (b.user_id=u.id AND b.blocked_id=?1))`;
var POST_SQL = `SELECT p.id,p.kind,p.caption,p.media,p.created,u.username,u.display_name,u.avatar_key,
 (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) likes,(SELECT COUNT(*) FROM comments c WHERE c.target='p:'||p.id) ncomments,
 EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=?1) liked,EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id=p.id AND b.user_id=?1) bookmarked
 FROM posts p JOIN users u ON u.id=p.user_id`;
var pv = (r) => ({ id: r.id, kind: r.kind, caption: r.caption, media: JSON.parse(r.media), created: r.created, user: { username: r.username, display_name: r.display_name || r.username, avatar: r.avatar_key }, likes: r.likes, comments: r.ncomments, liked: !!r.liked, bookmarked: !!r.bookmarked });
var SCORE = "((SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id)*3+(SELECT COUNT(*) FROM comments c WHERE c.target='p:'||p.id)*2+1)*1.0/(1.0+(?2-p.created)/43200000.0)";
async function userBy(env, name) {
  const u = await env.DB.prepare("SELECT id,username,display_name,private,deactivated FROM users WHERE username=?").bind(name).first();
  return u && !u.deactivated ? u : null;
}
async function canView(env, viewer, u) {
  if (viewer === u.id || !u.private) return true;
  return !!await env.DB.prepare("SELECT 1 FROM follows WHERE follower_id=? AND followee_id=? AND status='accepted'").bind(viewer, u.id).first();
}
var blockedEither = async (env, a, b) => !!await env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=?1 AND blocked_id=?2) OR (user_id=?2 AND blocked_id=?1)").bind(a, b).first();
async function profile(c) {
  const u = await c.env.DB.prepare("SELECT id,username,display_name,bio,website,avatar_key,last_seen,private,hide_seen,deactivated FROM users WHERE username=?").bind(c.params.username).first();
  if (!u || u.deactivated) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const me2 = c.user.id, self = me2 === u.id;
  const [n, rel, back2, blk] = await Promise.all([
    c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM follows WHERE followee_id=?1 AND status='accepted') followers,(SELECT COUNT(*) FROM follows WHERE follower_id=?1 AND status='accepted') following,(SELECT COUNT(*) FROM posts WHERE user_id=?1 AND deleted=0) posts`).bind(u.id).first(),
    c.env.DB.prepare("SELECT status FROM follows WHERE follower_id=? AND followee_id=?").bind(me2, u.id).first(),
    c.env.DB.prepare("SELECT 1 FROM follows WHERE follower_id=? AND followee_id=? AND status='accepted'").bind(u.id, me2).first(),
    c.env.DB.prepare("SELECT 1 FROM blocks WHERE user_id=? AND blocked_id=?").bind(me2, u.id).first()
  ]);
  const show = self || !u.hide_seen;
  return json({
    ...userView(u),
    website: u.website,
    private: !!u.private,
    ...n,
    relation: self ? "self" : rel ? rel.status === "accepted" ? "following" : "requested" : "none",
    follows_me: !!back2,
    blocked: !!blk,
    can_view: self || !u.private || rel?.status === "accepted",
    online: show && !!u.last_seen && Date.now() - u.last_seen < ONLINE_MS,
    last_seen: show ? u.last_seen : null
  });
}
async function follow(c) {
  const t = await userBy(c.env, c.params.username);
  if (!t) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (t.id === c.user.id) bad("\u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u062E\u0648\u062F\u062A\u0627\u0646 \u0631\u0627 \u062F\u0646\u0628\u0627\u0644 \u06A9\u0646\u06CC\u062F");
  if (await blockedEither(c.env, c.user.id, t.id)) bad("\u0627\u0645\u06A9\u0627\u0646 \u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0631\u062F\u0646 \u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F", 403);
  const d = await c.env.DB.prepare("DELETE FROM follows WHERE follower_id=? AND followee_id=?").bind(c.user.id, t.id).run();
  if (d.meta.changes) return json({ relation: "none" });
  const status = t.private ? "pending" : "accepted";
  await c.env.DB.prepare("INSERT INTO follows(follower_id,followee_id,status,created) VALUES(?,?,?,?)").bind(c.user.id, t.id, status, Date.now()).run();
  c.wait(notify(c.env, t.id, status === "pending" ? "follow_request" : "follow", c.user, "u:" + c.user.username));
  return json({ relation: status === "pending" ? "requested" : "following" });
}
async function requests(c) {
  const r = await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key FROM follows f JOIN users u ON u.id=f.follower_id WHERE f.followee_id=? AND f.status='pending' ORDER BY f.created DESC").bind(c.user.id).all();
  return json(r.results.map(userView));
}
async function answerRequest(c) {
  const t = await userBy(c.env, c.params.username);
  if (!t) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const act = c.params.action;
  if (!["accept", "decline"].includes(act)) bad("\u0639\u0645\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631");
  const r = act === "accept" ? await c.env.DB.prepare("UPDATE follows SET status='accepted' WHERE follower_id=? AND followee_id=? AND status='pending'").bind(t.id, c.user.id).run() : await c.env.DB.prepare("DELETE FROM follows WHERE follower_id=? AND followee_id=? AND status='pending'").bind(t.id, c.user.id).run();
  if (!r.meta.changes) bad("\u062F\u0631\u062E\u0648\u0627\u0633\u062A\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (act === "accept") c.wait(notify(c.env, t.id, "follow_accepted", c.user, "u:" + c.user.username));
  return json({ ok: true });
}
async function followList(c) {
  const t = await userBy(c.env, c.params.username);
  if (!t) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (!await canView(c.env, c.user.id, t)) bad("\u0627\u06CC\u0646 \u062D\u0633\u0627\u0628 \u062E\u0635\u0648\u0635\u06CC \u0627\u0633\u062A", 403);
  const followers = c.params.kind === "followers";
  const r = await c.env.DB.prepare(`SELECT u.username,u.display_name,u.bio,u.avatar_key FROM follows f JOIN users u ON u.id=f.${followers ? "follower_id" : "followee_id"} WHERE f.${followers ? "followee_id" : "follower_id"}=? AND f.status='accepted' AND u.deactivated=0 ORDER BY f.created DESC LIMIT 100`).bind(t.id).all();
  return json(r.results.map(userView));
}
var tags = (s) => [...new Set([...s.matchAll(/#([\p{L}\p{N}_]{2,40})/gu)].map((m) => m[1].toLowerCase()))].slice(0, 20);
async function indexCaption(c, id, caption) {
  await c.env.DB.prepare("DELETE FROM post_tags WHERE post_id=?").bind(id).run();
  const t = tags(caption);
  if (t.length) await c.env.DB.batch(t.map((x) => c.env.DB.prepare("INSERT OR IGNORE INTO post_tags(tag,post_id) VALUES(?,?)").bind(x, id)));
  const names = [...new Set([...caption.matchAll(/@([A-Za-z0-9_]{3,30})/g)].map((m) => m[1]))].slice(0, 5);
  for (const n of names) {
    const u = await userBy(c.env, n);
    if (u && !await blockedEither(c.env, c.user.id, u.id)) await notify(c.env, u.id, "mention", c.user, "p:" + id);
  }
}
async function createPost(c) {
  await limit(c.env, "post:" + c.user.id, 20);
  const b = await readJson(c.req), kind = b.kind === "reel" ? "reel" : "post", caption = str(b.caption, 2200), keys = Array.isArray(b.media) ? b.media.slice(0, 10) : [];
  if (!keys.length) bad("\u062D\u062F\u0627\u0642\u0644 \u06CC\u06A9 \u062A\u0635\u0648\u06CC\u0631 \u06CC\u0627 \u0648\u06CC\u062F\u06CC\u0648 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A");
  const media2 = [];
  for (const k of keys) {
    const up = await saveOwned(c.env, c.user.id, k);
    if (!up || !/^(image|video)\//.test(up.mime)) bad("\u0641\u0627\u06CC\u0644 \u0631\u0633\u0627\u0646\u0647 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A", 400);
    media2.push({ key: up.key, mime: up.mime });
  }
  if (kind === "reel" && (media2.length !== 1 || !media2[0].mime.startsWith("video/"))) bad("\u0631\u06CC\u0644\u0632 \u0628\u0627\u06CC\u062F \u062F\u0642\u06CC\u0642\u0627\u064B \u06CC\u06A9 \u0648\u06CC\u062F\u06CC\u0648 \u0628\u0627\u0634\u062F");
  const r = await c.env.DB.prepare("INSERT INTO posts(user_id,kind,caption,media,created) VALUES(?,?,?,?,?)").bind(c.user.id, kind, caption, JSON.stringify(media2), Date.now()).run();
  await indexCaption(c, r.meta.last_row_id, caption);
  return json(pv(await c.env.DB.prepare(`${POST_SQL} WHERE p.id=?2`).bind(c.user.id, r.meta.last_row_id).first()), 201);
}
var postRows = async (c, where, args, tail = "") => (await c.env.DB.prepare(`${POST_SQL} WHERE ${VISIBLE} AND ${where} ${tail}`).bind(c.user.id, ...args).all()).results.map(pv);
async function feed(c) {
  const t = c.url.searchParams.get("type") || "home", before = Number(c.url.searchParams.get("before") || 0), off = Math.max(0, Number(c.url.searchParams.get("offset") || 0)), now = Date.now();
  let items;
  if (t === "home") items = await postRows(c, `p.kind='post' AND (p.user_id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=p.user_id AND f.status='accepted'))${before ? " AND p.id<?2" : ""}`, before ? [before] : [], "ORDER BY p.id DESC LIMIT 15");
  if (t === "home") return json({ items, next: items.length === 15 ? { before: items[items.length - 1].id } : null });
  const kind = t === "reels" ? "reel" : "post";
  items = await postRows(c, `p.kind=?3 AND p.user_id!=?1`, [now, kind], `ORDER BY ${SCORE} DESC, p.id DESC LIMIT 12 OFFSET ${off}`);
  return json({ items, next: items.length === 12 ? { offset: off + 12 } : null });
}
async function userPosts(c) {
  const t = await userBy(c.env, c.params.username);
  if (!t) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (!await canView(c.env, c.user.id, t)) return json({ items: [], private: true });
  const kind = c.url.searchParams.get("kind") === "reel" ? "reel" : null, before = Number(c.url.searchParams.get("before") || 0);
  const items = await postRows(c, `p.user_id=?2${kind ? " AND p.kind='reel'" : ""}${before ? " AND p.id<?3" : ""}`, before ? [t.id, before] : [t.id], "ORDER BY p.id DESC LIMIT 30");
  return json({ items });
}
async function getPost(c, id) {
  const r = await c.env.DB.prepare(`${POST_SQL} WHERE ${VISIBLE} AND p.id=?2`).bind(c.user.id, id).first();
  return r || bad("\u067E\u0633\u062A \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
}
async function postDetail(c) {
  const id = Number(c.params.id);
  if (c.req.method === "GET") return json(pv(await getPost(c, id)));
  const own = await c.env.DB.prepare("SELECT id FROM posts WHERE id=? AND user_id=? AND deleted=0").bind(id, c.user.id).first();
  if (!own) bad("\u067E\u0633\u062A \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (c.req.method === "DELETE") {
    await c.env.DB.prepare("UPDATE posts SET deleted=1 WHERE id=?").bind(id).run();
    return json(null, 204);
  }
  const cap = str((await readJson(c.req)).caption, 2200);
  await c.env.DB.prepare("UPDATE posts SET caption=? WHERE id=?").bind(cap, id).run();
  await indexCaption(c, id, cap);
  return json(pv(await getPost(c, id)));
}
async function like(c) {
  const p = await getPost(c, Number(c.params.id)), owner = await c.env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(p.id).first();
  const d = await c.env.DB.prepare("DELETE FROM likes WHERE post_id=? AND user_id=?").bind(p.id, c.user.id).run();
  if (!d.meta.changes) {
    await c.env.DB.prepare("INSERT INTO likes(post_id,user_id,created) VALUES(?,?,?)").bind(p.id, c.user.id, Date.now()).run();
    c.wait(notify(c.env, owner.user_id, "like", c.user, "p:" + p.id));
  }
  return json(pv(await getPost(c, p.id)));
}
async function bookmark(c) {
  const p = await getPost(c, Number(c.params.id));
  const d = await c.env.DB.prepare("DELETE FROM bookmarks WHERE post_id=? AND user_id=?").bind(p.id, c.user.id).run();
  if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO bookmarks(post_id,user_id) VALUES(?,?)").bind(p.id, c.user.id).run();
  return json(pv(await getPost(c, p.id)));
}
async function bookmarks(c) {
  return json({ items: await postRows(c, "p.id IN (SELECT post_id FROM bookmarks WHERE user_id=?1)", [], "ORDER BY p.id DESC LIMIT 50") });
}
async function postComments(c) {
  const p = await getPost(c, Number(c.params.id));
  if (c.req.method === "GET") return json(await listComments(c.env, "p:" + p.id));
  const cm = await addComment(c, "p:" + p.id), owner = await c.env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(p.id).first();
  c.wait(notify(c.env, owner.user_id, "comment", c.user, "p:" + p.id));
  if (cm.parent_id) {
    const pc = await c.env.DB.prepare("SELECT user_id FROM comments WHERE id=?").bind(cm.parent_id).first();
    c.wait(notify(c.env, pc?.user_id, "reply", c.user, "p:" + p.id));
  }
  return json(cm, 201);
}
async function deleteComment(c) {
  const cm = await c.env.DB.prepare("SELECT id,user_id,target FROM comments WHERE id=?").bind(Number(c.params.id)).first();
  if (!cm) bad("\u0646\u0638\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  let ok = cm.user_id === c.user.id;
  if (!ok && cm.target.startsWith("p:")) ok = !!await c.env.DB.prepare("SELECT 1 FROM posts WHERE id=? AND user_id=?").bind(Number(cm.target.slice(2)), c.user.id).first();
  if (!ok) bad("\u0627\u062C\u0627\u0632\u0647 \u062D\u0630\u0641 \u0646\u062F\u0627\u0631\u06CC\u062F", 403);
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM comments WHERE parent_id=?").bind(cm.id), c.env.DB.prepare("DELETE FROM comments WHERE id=?").bind(cm.id)]);
  return json(null, 204);
}
async function explore(c) {
  const now = Date.now(), me2 = c.user.id;
  const trending = await postRows(c, `p.kind='post' AND p.created>?3`, [now, now - 7 * DAY], `ORDER BY ${SCORE} DESC LIMIT 18`);
  const videos = await postRows(c, `p.kind='reel' AND p.created>?3`, [now, now - 14 * DAY], `ORDER BY ${SCORE} DESC LIMIT 9`);
  const people = (await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key,(SELECT COUNT(*) FROM follows f WHERE f.followee_id=u.id AND f.status='accepted') followers FROM users u WHERE u.deactivated=0 AND u.id!=?1 AND u.username!='bixapp' AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=?1 AND b.blocked_id=u.id) OR (b.user_id=u.id AND b.blocked_id=?1)) ORDER BY followers DESC LIMIT 30").bind(me2).all()).results;
  const followed = new Set((await c.env.DB.prepare("SELECT u.username FROM follows f JOIN users u ON u.id=f.followee_id WHERE f.follower_id=?").bind(me2).all()).results.map((r) => r.username));
  const hash = (await c.env.DB.prepare("SELECT t.tag,COUNT(*) n FROM post_tags t JOIN posts p ON p.id=t.post_id WHERE p.created>? AND p.deleted=0 GROUP BY t.tag ORDER BY n DESC LIMIT 15").bind(now - 7 * DAY).all()).results;
  return json({ trending, videos, hashtags: hash, creators: people.slice(0, 10).map((u) => ({ ...userView(u), followers: u.followers })), recommended: people.filter((u) => !followed.has(u.username)).slice(0, 10).map((u) => ({ ...userView(u), followers: u.followers })) });
}
async function exploreSearch(c) {
  const raw = str(c.url.searchParams.get("q"), 40).replace(/^#/, ""), q = raw.replace(/[\\%_]/g, "\\$&");
  if (raw.length < 2) return json({ users: [], tags: [] });
  const users2 = (await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE deactivated=0 AND username!='bixapp' AND (username LIKE ?1 ESCAPE '\\' OR display_name LIKE ?1 ESCAPE '\\') AND id!=?2 LIMIT 10").bind("%" + q + "%", c.user.id).all()).results.map(userView);
  const tg = (await c.env.DB.prepare("SELECT tag,COUNT(*) n FROM post_tags WHERE tag LIKE ? ESCAPE '\\' GROUP BY tag ORDER BY n DESC LIMIT 10").bind(q.toLowerCase() + "%").all()).results;
  return json({ users: users2, tags: tg });
}
async function tagPosts(c) {
  return json({ items: await postRows(c, "p.id IN (SELECT post_id FROM post_tags WHERE tag=?2)", [decodeURIComponent(c.params.tag).toLowerCase()], "ORDER BY p.id DESC LIMIT 30") });
}
async function notifications(c) {
  const r = await c.env.DB.prepare("SELECT n.id,n.kind,n.target,n.created,n.read,u.username,u.display_name,u.avatar_key FROM notifications n LEFT JOIN users u ON u.id=n.actor_id WHERE n.user_id=? ORDER BY n.id DESC LIMIT 50").bind(c.user.id).all();
  const unread = (await c.env.DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read=0").bind(c.user.id).first()).n;
  return json({ unread, items: r.results.map((n) => ({ id: n.id, kind: n.kind, target: n.target, created: n.created, read: !!n.read, actor: n.username ? { username: n.username, display_name: n.display_name || n.username, avatar: n.avatar_key } : null })) });
}
async function readNotifications(c) {
  await c.env.DB.prepare("UPDATE notifications SET read=1 WHERE user_id=?").bind(c.user.id).run();
  return json(null, 204);
}
var SV = `s.created>?2 AND (s.close_friends=0 OR s.user_id=?1 OR EXISTS(SELECT 1 FROM close_friends cf WHERE cf.user_id=s.user_id AND cf.friend_id=?1)) AND u.deactivated=0 AND (u.private=0 OR u.id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=u.id AND f.status='accepted'))`;
var sv = (s, uid) => ({ id: s.id, kind: s.kind, text: s.text, bg: s.bg, media: s.media_key ? { key: s.media_key, mime: s.media_mime } : null, created: s.created, close_friends: !!s.close_friends, seen: !!s.seen, highlight: s.highlight, views: s.user_id === uid ? s.views : void 0 });
async function createStory(c) {
  await limit(c.env, "story:" + c.user.id, 30);
  const b = await readJson(c.req), kind = ["text", "image", "video"].includes(b.kind) ? b.kind : bad("\u0646\u0648\u0639 \u0627\u0633\u062A\u0648\u0631\u06CC \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  let up = null, text = str(b.text, 300);
  if (kind === "text") {
    if (!text) bad("\u0645\u062A\u0646 \u0627\u0633\u062A\u0648\u0631\u06CC \u0644\u0627\u0632\u0645 \u0627\u0633\u062A");
  } else {
    up = await saveOwned(c.env, c.user.id, b.upload);
    if (!up || !up.mime.startsWith(kind + "/")) bad("\u0631\u0633\u0627\u0646\u0647 \u0627\u0633\u062A\u0648\u0631\u06CC \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A");
  }
  const bg = /^#[0-9a-fA-F]{6}$/.test(b.bg || "") ? b.bg : "#2a3fa8";
  const r = await c.env.DB.prepare("INSERT INTO stories(user_id,kind,text,bg,media_key,media_mime,close_friends,created) VALUES(?,?,?,?,?,?,?,?)").bind(c.user.id, kind, text, bg, up?.key ?? null, up?.mime ?? null, b.close_friends ? 1 : 0, Date.now()).run();
  return json({ id: r.meta.last_row_id }, 201);
}
async function stories(c) {
  const me2 = c.user.id, now = Date.now();
  const rows = (await c.env.DB.prepare(`SELECT s.*,u.username,u.display_name,u.avatar_key,EXISTS(SELECT 1 FROM story_views v WHERE v.story_id=s.id AND v.user_id=?1) seen,(SELECT COUNT(*) FROM story_views v WHERE v.story_id=s.id) views FROM stories s JOIN users u ON u.id=s.user_id
    WHERE ${SV} AND (s.user_id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=s.user_id AND f.status='accepted')) ORDER BY s.id`).bind(me2, now - DAY).all()).results;
  const g = /* @__PURE__ */ new Map();
  for (const s of rows) {
    if (!g.has(s.user_id)) g.set(s.user_id, { user: { username: s.username, display_name: s.display_name || s.username, avatar: s.avatar_key }, self: s.user_id === me2, stories: [] });
    g.get(s.user_id).stories.push(sv(s, me2));
  }
  const out = [...g.values()].map((x) => ({ ...x, all_seen: x.stories.every((s) => s.seen) }));
  out.sort((a, b) => b.self - a.self || a.all_seen - b.all_seen);
  return json(out);
}
async function viewStory(c) {
  const s = await c.env.DB.prepare(`SELECT s.id FROM stories s JOIN users u ON u.id=s.user_id WHERE s.id=?3 AND ${SV}`).bind(c.user.id, Date.now() - DAY, Number(c.params.id)).first();
  if (!s) bad("\u0627\u0633\u062A\u0648\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO story_views(story_id,user_id,created) VALUES(?,?,?)").bind(s.id, c.user.id, Date.now()).run();
  return json(null, 204);
}
var ownStory = async (c) => await c.env.DB.prepare("SELECT * FROM stories WHERE id=? AND user_id=?").bind(Number(c.params.id), c.user.id).first() || bad("\u0627\u0633\u062A\u0648\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
async function storyViewers(c) {
  const s = await ownStory(c);
  const r = await c.env.DB.prepare("SELECT u.username,u.display_name,u.avatar_key,v.created FROM story_views v JOIN users u ON u.id=v.user_id WHERE v.story_id=? ORDER BY v.created DESC").bind(s.id).all();
  return json(r.results.map((x) => ({ ...userView(x), at: x.created })));
}
async function deleteStory(c) {
  const s = await ownStory(c);
  await c.env.DB.prepare("DELETE FROM stories WHERE id=?").bind(s.id).run();
  return json(null, 204);
}
async function highlightStory(c) {
  const s = await ownStory(c), t = str((await readJson(c.req)).title, 30);
  await c.env.DB.prepare("UPDATE stories SET highlight=? WHERE id=?").bind(t || null, s.id).run();
  return json({ ok: true });
}
async function highlights(c) {
  const t = await userBy(c.env, c.params.username);
  if (!t) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (!await canView(c.env, c.user.id, t)) return json([]);
  const r = (await c.env.DB.prepare(`SELECT s.*,0 seen,0 views FROM stories s JOIN users u ON u.id=s.user_id WHERE s.user_id=?2 AND s.highlight IS NOT NULL AND (s.close_friends=0 OR s.user_id=?1 OR EXISTS(SELECT 1 FROM close_friends cf WHERE cf.user_id=s.user_id AND cf.friend_id=?1)) ORDER BY s.id`).bind(c.user.id, t.id).all()).results;
  const g = {};
  for (const s of r) (g[s.highlight] ??= []).push(sv(s, c.user.id));
  return json(Object.entries(g).map(([title, stories2]) => ({ title, stories: stories2 })));
}
async function replyStory(c) {
  const s = await c.env.DB.prepare(`SELECT s.id,s.user_id,s.text,s.kind FROM stories s JOIN users u ON u.id=s.user_id WHERE s.id=?3 AND ${SV}`).bind(c.user.id, Date.now() - DAY, Number(c.params.id)).first();
  if (!s) bad("\u0627\u0633\u062A\u0648\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (s.user_id === c.user.id) bad("\u0628\u0647 \u0627\u0633\u062A\u0648\u0631\u06CC \u062E\u0648\u062F\u062A\u0627\u0646 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u067E\u0627\u0633\u062E \u062F\u0647\u06CC\u062F");
  const text = str((await readJson(c.req)).text, 500);
  if (!text) bad("\u0645\u062A\u0646 \u067E\u0627\u0633\u062E \u062E\u0627\u0644\u06CC \u0627\u0633\u062A");
  return json(await dmTo(c, s.user_id, "\u21A9\uFE0F \u067E\u0627\u0633\u062E \u0628\u0647 \u0627\u0633\u062A\u0648\u0631\u06CC: " + text), 201);
}
async function closeFriends(c) {
  const r = await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key FROM close_friends f JOIN users u ON u.id=f.friend_id WHERE f.user_id=?").bind(c.user.id).all();
  return json(r.results.map(userView));
}
async function toggleCloseFriend(c) {
  const t = await userBy(c.env, c.params.username);
  if (!t || t.id === c.user.id) bad("\u06A9\u0627\u0631\u0628\u0631\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const d = await c.env.DB.prepare("DELETE FROM close_friends WHERE user_id=? AND friend_id=?").bind(c.user.id, t.id).run();
  if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO close_friends(user_id,friend_id) VALUES(?,?)").bind(c.user.id, t.id).run();
  return json({ close_friend: !d.meta.changes });
}

// src/apps.js
var PERMS = ["profile", "storage", "share"];
var CATS = ["tools", "productivity", "games", "social", "education", "lifestyle"];
var PERM_LABELS = { profile: "\u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0646\u0627\u0645 \u0648 \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0645\u0627", storage: "\u0630\u062E\u06CC\u0631\u0647 \u062F\u0627\u062F\u0647\u200C\u0647\u0627\u06CC \u0627\u067E \u0628\u0631\u0627\u06CC \u0634\u0645\u0627", share: "\u0627\u0631\u0633\u0627\u0644 \u0645\u062A\u0646 \u0628\u0647 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647 (\u0628\u0627 \u062A\u0623\u06CC\u06CC\u062F \u0634\u0645\u0627)" };
var SDK = `<script>(function(){var p={},n=0;function call(m,a){return new Promise(function(res,rej){var id=++n;p[id]={res:res,rej:rej};parent.postMessage({bix:1,id:id,method:m,params:a||{}},"*")})}
addEventListener("message",function(e){var d=e.data;if(!d||!d.bix||!d.reply)return;var q=p[d.id];if(!q)return;delete p[d.id];d.error?q.rej(new Error(d.error)):q.res(d.result)});
window.bix={version:1,profile:function(){return call("profile")},storage:{get:function(k){return call("storage.get",{key:k})},set:function(k,v){return call("storage.set",{key:k,value:v})},remove:function(k){return call("storage.remove",{key:k})}},share:function(t){return call("share",{text:t})},toast:function(t){return call("toast",{text:t})}};})();<\/script>`;
var CALC = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:20px system-ui;background:#111;color:#fff;display:flex;flex-direction:column;height:100vh}#d{padding:24px 16px;text-align:left;direction:ltr;font-size:2.4rem;min-height:90px;word-break:break-all}.g{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:#333}button{border:0;background:#222;color:#fff;font:inherit}button.o{background:#f2a93b;color:#111}button:active{opacity:.7}</style><div id=d>0</div><div class=g id=g></div><script>
var a=null,op=null,cur="0",fresh=false,d=document.getElementById("d");function show(){d.textContent=cur}
function calc(x,o,y){x=+x;y=+y;return o=="+"?x+y:o=="-"?x-y:o=="\xD7"?x*y:o=="\xF7"?(y?x/y:NaN):y}
function fmt(v){return String(+v.toPrecision(12))}
function press(k){if(/\\d/.test(k)){cur=(fresh||cur=="0")?k:cur+k;fresh=false}else if(k=="."){if(fresh){cur="0";fresh=false}if(cur.indexOf(".")<0)cur+="."}else if(k=="C"){a=op=null;cur="0"}else if(k=="\xB1"){cur=cur[0]=="-"?cur.slice(1):(cur=="0"?cur:"-"+cur)}else if(k=="%"){cur=fmt(+cur/100)}else if(k=="="){if(op!=null){cur=fmt(calc(a,op,cur));a=op=null;fresh=true}}else{if(op!=null&&!fresh){cur=fmt(calc(a,op,cur))}a=cur;op=k;fresh=true}show()}
"C,\xB1,%,\xF7,7,8,9,\xD7,4,5,6,-,1,2,3,+,0,.,=".split(",").forEach(function(k){var b=document.createElement("button");b.textContent=k;if("\xF7\xD7-+=".indexOf(k)>=0)b.className="o";if(k=="0"){b.style.gridColumn="span 2"}b.onclick=function(){press(k)};document.getElementById("g").appendChild(b)});
<\/script>`;
var NOTES = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:16px system-ui;background:#f6f7fb;color:#111;padding:12px;direction:rtl}textarea{width:100%;height:90px;box-sizing:border-box;padding:10px;border:1px solid #ccd;border-radius:10px;font:inherit}button{background:#2a3fa8;color:#fff;border:0;border-radius:10px;padding:8px 14px;font:inherit}.n{background:#fff;border:1px solid #dde;border-radius:10px;padding:10px;margin-top:8px;display:flex;gap:8px;white-space:pre-wrap}.n span{flex:1}.n b{cursor:pointer;color:#c0392b}</style><textarea id=t placeholder="\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062C\u062F\u06CC\u062F\u2026"></textarea><button id=add>\u0627\u0641\u0632\u0648\u062F\u0646</button><div id=l></div><script>
var notes=[];function draw(){var l=document.getElementById("l");l.textContent="";notes.forEach(function(n,i){var d=document.createElement("div");d.className="n";var s=document.createElement("span");s.textContent=n;var x=document.createElement("b");x.textContent="\u2715";x.onclick=function(){notes.splice(i,1);save();draw()};d.appendChild(s);d.appendChild(x);l.appendChild(d)})}
function save(){return bix.storage.set("notes",JSON.stringify(notes)).catch(function(e){bix.toast(e.message)})}
bix.storage.get("notes").then(function(v){try{notes=JSON.parse(v||"[]")}catch(e){notes=[]}draw()}).catch(function(e){bix.toast(e.message)});
document.getElementById("add").onclick=function(){var t=document.getElementById("t");if(!t.value.trim())return;notes.unshift(t.value.trim());t.value="";save();draw()};
<\/script>`;
var GREET = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:18px system-ui;background:linear-gradient(160deg,#1f2f86,#3a4fc4);color:#fff;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;direction:rtl;padding:20px;box-sizing:border-box;text-align:center}button{background:#f2a93b;color:#222;border:0;border-radius:12px;padding:10px 18px;font:inherit;font-weight:700}</style><div id=m style="font-size:1.4rem">\u2026</div><button id=s>\u0630\u062E\u06CC\u0631\u0647 \u062F\u0631 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0645\u0646</button><script>
var h=new Date().getHours(),g=h<12?"\u0635\u0628\u062D \u0628\u062E\u06CC\u0631":h<18?"\u0639\u0635\u0631 \u0628\u062E\u06CC\u0631":"\u0634\u0628 \u0628\u062E\u06CC\u0631",msg="";
bix.profile().then(function(p){msg=g+" "+p.display_name+" \u{1F33F}";document.getElementById("m").textContent=msg}).catch(function(e){document.getElementById("m").textContent=g});
document.getElementById("s").onclick=function(){bix.share(msg||g).then(function(){bix.toast("\u0630\u062E\u06CC\u0631\u0647 \u0634\u062F")}).catch(function(e){bix.toast(e.message)})};
<\/script>`;
var BUILTIN = [
  { slug: "calculator", name: "\u0645\u0627\u0634\u06CC\u0646\u200C\u062D\u0633\u0627\u0628", description: "\u0645\u0627\u0634\u06CC\u0646\u200C\u062D\u0633\u0627\u0628 \u0633\u0627\u062F\u0647 \u0648 \u0633\u0631\u06CC\u0639\u061B \u0628\u062F\u0648\u0646 \u0647\u06CC\u0686 \u0645\u062C\u0648\u0632\u06CC \u0627\u062C\u0631\u0627 \u0645\u06CC\u200C\u0634\u0648\u062F.", icon: "\u{1F9EE}", category: "tools", html: CALC, permissions: [] },
  { slug: "notes", name: "\u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627", description: "\u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627\u06CC \u06A9\u0648\u062A\u0627\u0647 \u06A9\u0647 \u0628\u0631\u0627\u06CC \u0647\u0631 \u06A9\u0627\u0631\u0628\u0631 \u062C\u062F\u0627\u06AF\u0627\u0646\u0647 \u0631\u0648\u06CC \u0633\u0631\u0648\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F.", icon: "\u{1F4DD}", category: "productivity", html: NOTES, permissions: ["storage"] },
  { slug: "greeting", name: "\u0633\u0644\u0627\u0645 \u0631\u0648\u0632", description: "\u0628\u0627 \u0646\u0627\u0645 \u0634\u0645\u0627 \u0633\u0644\u0627\u0645 \u0645\u06CC\u200C\u06A9\u0646\u062F \u0648 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u067E\u06CC\u0627\u0645 \u0631\u0627 \u062F\u0631 \xAB\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647\xBB \u0628\u06AF\u0630\u0627\u0631\u062F.", icon: "\u{1F33F}", category: "lifestyle", html: GREET, permissions: ["profile", "share"] }
];
var moderationOn = (env) => !!String(env.ADMIN_USERNAMES || "").trim();
async function seed(env) {
  const now = Date.now();
  await env.DB.prepare("INSERT OR IGNORE INTO users(username,pw_hash,pw_salt,display_name,created) VALUES('bixapp','!','!','BIXAPP',?)").bind(now).run();
  const sys = await env.DB.prepare("SELECT id FROM users WHERE username='bixapp'").first();
  for (const a of BUILTIN) await env.DB.prepare("INSERT OR IGNORE INTO miniapps(slug,name,description,icon,category,developer_id,html,permissions,featured,created) VALUES(?,?,?,?,?,?,?,?,1,?)").bind(a.slug, a.name, a.description, a.icon, a.category, sys.id, a.html, JSON.stringify(a.permissions), now).run();
}
var LIST_SQL = `SELECT a.id,a.name,a.description,a.icon,a.category,a.version,a.permissions,a.featured,a.created,a.status,a.developer_id,(a.p_html IS NOT NULL) pu,u.username dev,u.display_name dev_name,
 (SELECT AVG(stars) FROM app_ratings r WHERE r.app_id=a.id) rating,(SELECT COUNT(*) FROM app_ratings r WHERE r.app_id=a.id) nratings,(SELECT COUNT(*) FROM app_usage x WHERE x.app_id=a.id) installs,
 EXISTS(SELECT 1 FROM app_favs f WHERE f.app_id=a.id AND f.user_id=?1) fav,(SELECT installed_version FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1) iv,(SELECT last_used FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1) last_used,
 (SELECT granted FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1) granted FROM miniapps a JOIN users u ON u.id=a.developer_id`;
var av = (r) => ({
  id: r.id,
  name: r.name,
  description: r.description,
  icon: r.icon,
  category: r.category,
  version: r.version,
  permissions: JSON.parse(r.permissions),
  featured: !!r.featured,
  created: r.created,
  developer: { username: r.dev, display_name: r.dev_name || r.dev },
  rating: r.rating ? Math.round(r.rating * 10) / 10 : null,
  ratings: r.nratings,
  installs: r.installs,
  favorite: !!r.fav,
  status: r.status,
  update_pending: !!r.pu,
  installed: r.iv != null,
  update_available: r.iv != null && r.iv < r.version,
  last_used: r.last_used || null,
  granted: r.granted ? JSON.parse(r.granted) : []
});
async function listApps(c) {
  const q = c.url.searchParams, uid = c.user.id;
  const where = ["(a.status='approved' OR a.developer_id=?1)"], args = [uid];
  const text = str(q.get("q"), 40).replace(/[\\%_]/g, "\\$&");
  if (text) {
    where.push("(a.name LIKE ?2 ESCAPE '\\' OR a.description LIKE ?2 ESCAPE '\\')");
    args.push("%" + text + "%");
  }
  if (CATS.includes(q.get("category"))) {
    where.push(`a.category=?${args.length + 1}`);
    args.push(q.get("category"));
  }
  const scope = q.get("scope");
  if (scope === "fav") where.push("EXISTS(SELECT 1 FROM app_favs f WHERE f.app_id=a.id AND f.user_id=?1)");
  if (scope === "recent") where.push("EXISTS(SELECT 1 FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1 AND x.uses>0)");
  if (scope === "mine") where.push("a.developer_id=?1");
  const order = { popular: "installs DESC", new: "a.id DESC", rating: "rating DESC", featured: "a.featured DESC, installs DESC" }[q.get("sort")] || (scope === "recent" ? "last_used DESC" : "a.featured DESC, installs DESC");
  const sql = `${LIST_SQL} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order} LIMIT 60`;
  const stmt = text ? c.env.DB.prepare(sql.replace("?2", "?2")) : c.env.DB.prepare(sql);
  return json((await stmt.bind(...args).all()).results.map(av));
}
async function appDetail(c) {
  const r = await c.env.DB.prepare(`${LIST_SQL} WHERE a.id=?2`).bind(c.user.id, Number(c.params.id)).first();
  if (!r || r.status !== "approved" && r.developer_id !== c.user.id && !isAdmin(c.env, c.user)) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const reviews = (await c.env.DB.prepare("SELECT r.stars,r.review,r.created,u.username,u.display_name,u.avatar_key FROM app_ratings r JOIN users u ON u.id=r.user_id WHERE r.app_id=? AND r.review!='' ORDER BY r.created DESC LIMIT 20").bind(r.id).all()).results.map((x) => ({ stars: x.stars, review: x.review, created: x.created, user: userView(x) }));
  const mine2 = await c.env.DB.prepare("SELECT stars,review FROM app_ratings WHERE app_id=? AND user_id=?").bind(r.id, c.user.id).first();
  const devApps = (await c.env.DB.prepare("SELECT COUNT(*) n FROM miniapps WHERE developer_id=(SELECT developer_id FROM miniapps WHERE id=?)").bind(r.id).first()).n;
  return json({ ...av(r), reviews, my_rating: mine2 || null, developer: { ...av(r).developer, apps: devApps }, permission_labels: PERM_LABELS });
}
function parseApp(b) {
  const name = str(b.name, 40), html = typeof b.html === "string" ? b.html : "", perms = (Array.isArray(b.permissions) ? b.permissions : []).filter((p) => PERMS.includes(p));
  if (name.length < 2) bad("\u0646\u0627\u0645 \u0627\u067E \u062D\u062F\u0627\u0642\u0644 \u06F2 \u0646\u0648\u06CC\u0633\u0647 \u0628\u0627\u0634\u062F");
  if (!html.trim() || html.length > 15e4) bad("\u06A9\u062F HTML \u0627\u067E \u0644\u0627\u0632\u0645 \u0627\u0633\u062A \u0648 \u062D\u062F\u0627\u06A9\u062B\u0631 \u06F1\u06F5\u06F0 \u06A9\u06CC\u0644\u0648\u0628\u0627\u06CC\u062A");
  return { name, html, perms: [...new Set(perms)], description: str(b.description, 300), icon: str(b.icon, 4) || "\u{1F9E9}", category: CATS.includes(b.category) ? b.category : "tools" };
}
async function publishApp(c) {
  await limit(c.env, "app:" + c.user.id, 10);
  if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM miniapps WHERE developer_id=?").bind(c.user.id).first()).n >= 5) bad("\u062D\u062F\u0627\u06A9\u062B\u0631 \u06F5 \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u0645\u0646\u062A\u0634\u0631 \u06A9\u0646\u06CC\u062F", 409);
  const a = parseApp(await readJson(c.req, 6e5));
  const status = !moderationOn(c.env) || isAdmin(c.env, c.user) ? "approved" : "pending";
  const r = await c.env.DB.prepare("INSERT INTO miniapps(name,description,icon,category,developer_id,html,permissions,status,created) VALUES(?,?,?,?,?,?,?,?,?)").bind(a.name, a.description, a.icon, a.category, c.user.id, a.html, JSON.stringify(a.perms), status, Date.now()).run();
  return json({ id: r.meta.last_row_id, status }, 201);
}
var ownApp = async (c) => await c.env.DB.prepare("SELECT id,version FROM miniapps WHERE id=? AND developer_id=?").bind(Number(c.params.id), c.user.id).first() || bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F \u06CC\u0627 \u0645\u0627\u0644\u06A9 \u0646\u06CC\u0633\u062A\u06CC\u062F", 404);
async function updateApp(c) {
  const o = await ownApp(c), a = parseApp(await readJson(c.req, 6e5));
  const review = moderationOn(c.env) && !isAdmin(c.env, c.user);
  if (review) {
    await c.env.DB.prepare("UPDATE miniapps SET name=?,description=?,icon=?,category=?,p_html=?,p_perms=? WHERE id=?").bind(a.name, a.description, a.icon, a.category, a.html, JSON.stringify(a.perms), o.id).run();
    return json({ id: o.id, version: o.version, pending_review: true });
  }
  await c.env.DB.prepare("UPDATE miniapps SET name=?,description=?,icon=?,category=?,html=?,permissions=?,version=version+1,p_html=NULL,p_perms=NULL WHERE id=?").bind(a.name, a.description, a.icon, a.category, a.html, JSON.stringify(a.perms), o.id).run();
  return json({ id: o.id, version: o.version + 1 });
}
async function deleteApp(c) {
  const o = await ownApp(c);
  await c.env.DB.prepare("DELETE FROM miniapps WHERE id=?").bind(o.id).run();
  return json(null, 204);
}
async function installApp(c) {
  const id = Number(c.params.id), a = await c.env.DB.prepare("SELECT id,version,permissions,status,developer_id FROM miniapps WHERE id=?").bind(id).first();
  if (!a || a.status !== "approved" && a.developer_id !== c.user.id) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const body = await readJson(c.req), need2 = JSON.parse(a.permissions), grant = (Array.isArray(body.grant) ? body.grant : []).filter((p) => need2.includes(p));
  await c.env.DB.prepare("INSERT INTO app_usage(app_id,user_id,installed_version,granted,last_used,uses) VALUES(?,?,?,?,?,0) ON CONFLICT(app_id,user_id) DO UPDATE SET installed_version=excluded.installed_version,granted=excluded.granted").bind(id, c.user.id, a.version, JSON.stringify(grant), Date.now()).run();
  return json({ installed_version: a.version, granted: grant });
}
async function uninstallApp(c) {
  const id = Number(c.params.id);
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM app_usage WHERE app_id=? AND user_id=?").bind(id, c.user.id), c.env.DB.prepare("DELETE FROM app_kv WHERE app_id=? AND user_id=?").bind(id, c.user.id)]);
  return json(null, 204);
}
async function openApp(c) {
  const id = Number(c.params.id), u = await c.env.DB.prepare("SELECT installed_version,granted FROM app_usage WHERE app_id=? AND user_id=?").bind(id, c.user.id).first();
  if (!u) bad("\u0627\u0628\u062A\u062F\u0627 \u0627\u067E \u0631\u0627 \u0646\u0635\u0628/\u0641\u0639\u0627\u0644 \u06A9\u0646\u06CC\u062F", 409);
  await c.env.DB.prepare("UPDATE app_usage SET last_used=?,uses=uses+1 WHERE app_id=? AND user_id=?").bind(Date.now(), id, c.user.id).run();
  return json({ granted: JSON.parse(u.granted), version: u.installed_version });
}
async function rateApp(c) {
  const id = Number(c.params.id);
  if (!await c.env.DB.prepare("SELECT 1 FROM app_usage WHERE app_id=? AND user_id=? AND uses>0").bind(id, c.user.id).first()) bad("\u0627\u0628\u062A\u062F\u0627 \u0627\u067E \u0631\u0627 \u0627\u062C\u0631\u0627 \u06A9\u0646\u06CC\u062F", 409);
  const b = await readJson(c.req), stars = Number(b.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) bad("\u0627\u0645\u062A\u06CC\u0627\u0632 \u0628\u0627\u06CC\u062F \u06F1 \u062A\u0627 \u06F5 \u0628\u0627\u0634\u062F");
  await c.env.DB.prepare("INSERT INTO app_ratings(app_id,user_id,stars,review,created) VALUES(?,?,?,?,?) ON CONFLICT(app_id,user_id) DO UPDATE SET stars=excluded.stars,review=excluded.review,created=excluded.created").bind(id, c.user.id, stars, str(b.review, 500), Date.now()).run();
  return json({ ok: true });
}
async function favApp(c) {
  const id = Number(c.params.id);
  if (!await c.env.DB.prepare("SELECT 1 FROM miniapps WHERE id=?").bind(id).first()) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const d = await c.env.DB.prepare("DELETE FROM app_favs WHERE app_id=? AND user_id=?").bind(id, c.user.id).run();
  if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO app_favs(app_id,user_id) VALUES(?,?)").bind(id, c.user.id).run();
  return json({ favorite: !d.meta.changes });
}
async function kv(c) {
  const id = Number(c.params.id), key = c.params.key;
  if (!/^[\w.-]{1,60}$/.test(key)) bad("\u06A9\u0644\u06CC\u062F \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  const u = await c.env.DB.prepare("SELECT granted FROM app_usage WHERE app_id=? AND user_id=?").bind(id, c.user.id).first();
  if (!u || !JSON.parse(u.granted).includes("storage")) bad("\u0627\u06CC\u0646 \u0627\u067E \u0645\u062C\u0648\u0632 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0646\u062F\u0627\u0631\u062F", 403);
  if (c.req.method === "GET") {
    const r = await c.env.DB.prepare("SELECT v FROM app_kv WHERE app_id=? AND user_id=? AND k=?").bind(id, c.user.id, key).first();
    return json({ value: r ? r.v : null });
  }
  if (c.req.method === "DELETE") {
    await c.env.DB.prepare("DELETE FROM app_kv WHERE app_id=? AND user_id=? AND k=?").bind(id, c.user.id, key).run();
    return json(null, 204);
  }
  const v = (await readJson(c.req, 1e5)).value;
  if (typeof v !== "string" || v.length > 2e4) bad("\u0645\u0642\u062F\u0627\u0631 \u0628\u0627\u06CC\u062F \u0631\u0634\u062A\u0647\u200C\u0627\u06CC \u062D\u062F\u0627\u06A9\u062B\u0631 \u06F2\u06F0 \u0647\u0632\u0627\u0631 \u0646\u0648\u06CC\u0633\u0647 \u0628\u0627\u0634\u062F");
  if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM app_kv WHERE app_id=? AND user_id=?").bind(id, c.user.id).first()).n >= 50 && !await c.env.DB.prepare("SELECT 1 FROM app_kv WHERE app_id=? AND user_id=? AND k=?").bind(id, c.user.id, key).first()) bad("\u0633\u0642\u0641 \u06F5\u06F0 \u06A9\u0644\u06CC\u062F \u067E\u0631 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  await c.env.DB.prepare("INSERT INTO app_kv(app_id,user_id,k,v) VALUES(?,?,?,?) ON CONFLICT(app_id,user_id,k) DO UPDATE SET v=excluded.v").bind(id, c.user.id, key, v).run();
  return json({ ok: true });
}
async function previewTicket(c) {
  const a = await c.env.DB.prepare("SELECT id,developer_id FROM miniapps WHERE id=?").bind(Number(c.params.id)).first();
  if (!a || a.developer_id !== c.user.id && !isAdmin(c.env, c.user)) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const t = crypto.randomUUID().replaceAll("-", "");
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM oauth_tickets WHERE created<?").bind(Date.now() - 12e4), c.env.DB.prepare("INSERT INTO oauth_tickets(ticket,user_id,created) VALUES(?,?,?)").bind("p" + t, c.user.id, Date.now())]);
  return json({ url: `/run/${a.id}?ticket=p${t}` });
}
async function runApp(c) {
  const a = await c.env.DB.prepare("SELECT html,p_html,status,developer_id FROM miniapps WHERE id=?").bind(Number(c.params.id)).first();
  if (!a) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  let html = a.html;
  const ticket = c.url.searchParams.get("ticket");
  if (ticket) {
    const row = await c.env.DB.prepare("DELETE FROM oauth_tickets WHERE ticket=? AND created>? RETURNING user_id").bind(ticket, Date.now() - 12e4).first();
    const u = row && await c.env.DB.prepare("SELECT username FROM users WHERE id=?").bind(row.user_id).first();
    if (!row || a.developer_id !== row.user_id && !isAdmin(c.env, u)) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
    if (a.p_html != null) html = a.p_html;
  } else if (a.status !== "approved") bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + SDK) : SDK + html;
  return new Response(html, { headers: {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "content-security-policy": "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-ancestors 'self'"
  } });
}

// src/calls.js
var STATUS = ["accepted", "declined", "ended", "missed"];
var turnOn = (env) => !!(env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN || env.TURN_URLS);
var iceCache = null;
async function ice(c) {
  await limit(c.env, "ice:" + c.user.id, 30);
  const servers = [{ urls: "stun:stun.cloudflare.com:3478" }, { urls: "stun:stun.l.google.com:19302" }];
  if (c.env.TURN_KEY_ID && c.env.TURN_KEY_API_TOKEN) {
    if (!iceCache || iceCache.exp < Date.now()) {
      try {
        const base = c.env.TURN_API_BASE || "https://rtc.live.cloudflare.com";
        const r = await fetch(`${base}/v1/turn/keys/${encodeURIComponent(c.env.TURN_KEY_ID)}/credentials/generate-ice-servers`, { method: "POST", headers: { authorization: "Bearer " + c.env.TURN_KEY_API_TOKEN, "content-type": "application/json" }, body: JSON.stringify({ ttl: 86400 }) });
        const j = await r.json().catch(() => ({})), list = Array.isArray(j.iceServers) ? j.iceServers : j.iceServers ? [j.iceServers] : [];
        if (r.ok && list.length) iceCache = { list, exp: Date.now() + 36e5 };
        else console.error("turn api", r.status);
      } catch (e) {
        console.error("turn api", e?.message);
      }
    }
    if (iceCache) servers.push(...iceCache.list);
  } else if (c.env.TURN_URLS) servers.push({ urls: c.env.TURN_URLS.split(",").map((x) => x.trim()).filter(Boolean), username: c.env.TURN_USERNAME || "", credential: c.env.TURN_CREDENTIAL || "" });
  return json({ iceServers: servers, turn: servers.length > 2 });
}
async function startCall(c) {
  await limit(c.env, "call:" + c.user.id, 15);
  const b = await readJson(c.req), kind = b.kind === "video" ? "video" : "audio";
  const callee = await c.env.DB.prepare("SELECT id,username FROM users WHERE username=? AND deactivated=0").bind(str(b.to, 30)).first();
  if (!callee || callee.id === c.user.id) bad("\u06A9\u0627\u0631\u0628\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (await c.env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=?1 AND blocked_id=?2) OR (user_id=?2 AND blocked_id=?1)").bind(c.user.id, callee.id).first()) bad("\u062A\u0645\u0627\u0633 \u0628\u0627 \u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0645\u0645\u06A9\u0646 \u0646\u06CC\u0633\u062A", 403);
  const r = await c.env.DB.prepare("INSERT INTO calls(caller_id,callee_id,kind,status,created) VALUES(?,?,?,'ringing',?)").bind(c.user.id, callee.id, kind, Date.now()).run();
  const call = { id: r.meta.last_row_id, from: c.user.username, from_name: c.user.display_name || c.user.username, kind };
  c.wait(push(c.env, [callee.id], { type: "call_invite", call }));
  return json({ id: call.id, kind }, 201);
}
async function mine(c) {
  const k = await c.env.DB.prepare("SELECT * FROM calls WHERE id=?1 AND (caller_id=?2 OR callee_id=?2)").bind(Number(c.params.id), c.user.id).first();
  return k || bad("\u062A\u0645\u0627\u0633 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
}
var peerOf = (k, uid) => k.caller_id === uid ? k.callee_id : k.caller_id;
async function signal(c) {
  const k = await mine(c), b = await readJson(c.req), data = JSON.stringify(b.data ?? null);
  if (data.length > 2e4) bad("\u067E\u06CC\u0627\u0645 \u0633\u06CC\u06AF\u0646\u0627\u0644 \u0628\u0632\u0631\u06AF \u0627\u0633\u062A", 413);
  if (k.status === "ended" || k.status === "declined") bad("\u062A\u0645\u0627\u0633 \u062A\u0645\u0627\u0645 \u0634\u062F\u0647 \u0627\u0633\u062A", 409);
  c.wait(push(c.env, [peerOf(k, c.user.id)], { type: "call_signal", call_id: k.id, from: c.user.username, data: b.data }));
  return json({ ok: true });
}
async function setStatus(c) {
  const k = await mine(c), s = (await readJson(c.req)).status;
  if (!STATUS.includes(s)) bad("\u0648\u0636\u0639\u06CC\u062A \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  if (["ended", "declined", "missed"].includes(k.status)) return json({ ok: true });
  if (s === "accepted" && k.callee_id !== c.user.id) bad("\u0641\u0642\u0637 \u06AF\u06CC\u0631\u0646\u062F\u0647 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0628\u067E\u0630\u06CC\u0631\u062F", 403);
  await c.env.DB.prepare("UPDATE calls SET status=?,ended=? WHERE id=?").bind(s, s === "accepted" ? null : Date.now(), k.id).run();
  c.wait(push(c.env, [peerOf(k, c.user.id)], { type: "call_status", call_id: k.id, status: s, from: c.user.username }));
  return json({ ok: true });
}
async function history(c) {
  const r = await c.env.DB.prepare(`SELECT c.id,c.kind,c.status,c.created,c.ended,a.username caller,b.username callee FROM calls c JOIN users a ON a.id=c.caller_id JOIN users b ON b.id=c.callee_id WHERE c.caller_id=?1 OR c.callee_id=?1 ORDER BY c.id DESC LIMIT 50`).bind(c.user.id).all();
  return json(r.results.map((x) => ({ ...x, outgoing: x.caller === c.user.username })));
}

// src/admin.js
var need = (c) => {
  if (!isAdmin(c.env, c.user)) bad("\u062F\u0633\u062A\u0631\u0633\u06CC \u0645\u062F\u06CC\u0631 \u0644\u0627\u0632\u0645 \u0627\u0633\u062A", 403);
};
var protectedName = (c, name) => String(name).toLowerCase() === "bixapp" || isAdmin(c.env, { username: name });
async function overview(c) {
  need(c);
  const r = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM users WHERE username!='bixapp') users,(SELECT COUNT(*) FROM users WHERE suspended=1) suspended,(SELECT COUNT(*) FROM messages) messages,(SELECT COUNT(*) FROM posts WHERE deleted=0) posts,
    (SELECT COUNT(*) FROM reports WHERE status='open') open_reports,(SELECT COUNT(*) FROM miniapps WHERE status='pending' OR p_html IS NOT NULL) pending_apps,(SELECT COUNT(*) FROM miniapps) apps,(SELECT COALESCE(SUM(size),0) FROM uploads) bytes`).first();
  return json(r);
}
async function describe(env, r) {
  let preview = "", owner = null;
  if (r.kind === "message") {
    const m = await env.DB.prepare("SELECT m.text,m.deleted,u.username FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.id=?").bind(Number(r.target)).first();
    if (m) {
      preview = m.deleted ? "(\u062D\u0630\u0641\u200C\u0634\u062F\u0647)" : m.text.slice(0, 200);
      owner = m.username;
    }
  } else if (r.kind === "post") {
    const p = await env.DB.prepare("SELECT p.caption,u.username FROM posts p JOIN users u ON u.id=p.user_id WHERE p.id=?").bind(Number(r.target)).first();
    if (p) {
      preview = p.caption.slice(0, 200);
      owner = p.username;
    }
  } else if (r.kind === "app") {
    const a = await env.DB.prepare("SELECT a.name,u.username FROM miniapps a JOIN users u ON u.id=a.developer_id WHERE a.id=?").bind(Number(r.target)).first();
    if (a) {
      preview = a.name;
      owner = a.username;
    }
  } else owner = r.target;
  return { preview, owner };
}
async function reports(c) {
  need(c);
  const st = c.url.searchParams.get("status") === "closed" ? "closed" : "open";
  const rows = (await c.env.DB.prepare(`SELECT r.id,r.kind,r.target,r.reason,r.created,r.status,r.note,u.username reporter FROM reports r LEFT JOIN users u ON u.id=r.reporter_id WHERE ${st === "open" ? "r.status='open'" : "r.status!='open'"} ORDER BY r.id DESC LIMIT 50`).all()).results;
  return json(await Promise.all(rows.map(async (r) => ({ ...r, ...await describe(c.env, r) }))));
}
var suspend = async (env, username, on) => {
  const u = await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(username).first();
  if (!u) return false;
  await env.DB.batch([env.DB.prepare("UPDATE users SET suspended=?1,deactivated=?1 WHERE id=?2").bind(on ? 1 : 0, u.id), ...on ? [env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id)] : []]);
  return true;
};
async function actReport(c) {
  need(c);
  const rid = Number(c.params.id), r = await c.env.DB.prepare("SELECT * FROM reports WHERE id=?").bind(rid).first();
  if (!r) bad("\u06AF\u0632\u0627\u0631\u0634 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  const b = await readJson(c.req), action = b.action, note = str(b.note, 300);
  if (!["dismiss", "resolve", "remove_content", "suspend_user"].includes(action)) bad("\u0639\u0645\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  const d = await describe(c.env, r);
  if (action === "remove_content") {
    if (r.kind === "message") await c.env.DB.prepare("UPDATE messages SET deleted=1,pinned=0 WHERE id=?").bind(Number(r.target)).run();
    else if (r.kind === "post") await c.env.DB.prepare("UPDATE posts SET deleted=1 WHERE id=?").bind(Number(r.target)).run();
    else if (r.kind === "app") await c.env.DB.prepare("DELETE FROM miniapps WHERE id=?").bind(Number(r.target)).run();
    else bad("\u0628\u0631\u0627\u06CC \u06A9\u0627\u0631\u0628\u0631 \u0627\u0632 \xAB\u0645\u0633\u062F\u0648\u062F\u0633\u0627\u0632\u06CC \u06A9\u0627\u0631\u0628\u0631\xBB \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646\u06CC\u062F");
  }
  if (action === "suspend_user") {
    if (!d.owner || protectedName(c, d.owner)) bad("\u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0642\u0627\u0628\u0644 \u0645\u0633\u062F\u0648\u062F\u0633\u0627\u0632\u06CC \u0646\u06CC\u0633\u062A", 400);
    await suspend(c.env, d.owner, true);
  }
  await c.env.DB.prepare("UPDATE reports SET status=?,note=? WHERE id=?").bind(action === "dismiss" ? "dismissed" : "resolved", note || action, rid).run();
  return json({ ok: true });
}
async function pendingApps(c) {
  need(c);
  const rows = (await c.env.DB.prepare(`SELECT a.id,a.name,a.description,a.icon,a.status,a.version,a.permissions,a.p_perms,a.html,a.p_html,u.username dev FROM miniapps a JOIN users u ON u.id=a.developer_id WHERE a.status='pending' OR a.p_html IS NOT NULL ORDER BY a.id`).all()).results;
  return json(rows.map((a) => {
    const code = a.p_html ?? a.html;
    return { id: a.id, name: a.name, description: a.description, icon: a.icon, developer: a.dev, version: a.version, kind: a.status === "pending" ? "new" : "update", permissions: JSON.parse(a.p_perms ?? a.permissions), size: code.length, code: code.slice(0, 4e3) };
  }));
}
async function actApp(c) {
  need(c);
  const id = Number(c.params.id), act = c.params.action, a = await c.env.DB.prepare("SELECT * FROM miniapps WHERE id=?").bind(id).first();
  if (!a) bad("\u0627\u067E \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  if (act === "approve") {
    if (a.p_html != null) await c.env.DB.prepare("UPDATE miniapps SET html=p_html,permissions=COALESCE(p_perms,permissions),p_html=NULL,p_perms=NULL,version=version+1,status='approved' WHERE id=?").bind(id).run();
    else await c.env.DB.prepare("UPDATE miniapps SET status='approved' WHERE id=?").bind(id).run();
  } else if (act === "reject") {
    if (a.p_html != null) await c.env.DB.prepare("UPDATE miniapps SET p_html=NULL,p_perms=NULL WHERE id=?").bind(id).run();
    else await c.env.DB.prepare("UPDATE miniapps SET status='rejected' WHERE id=?").bind(id).run();
  } else if (act === "remove") await c.env.DB.prepare("DELETE FROM miniapps WHERE id=?").bind(id).run();
  else bad("\u0639\u0645\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  return json({ ok: true });
}
async function users(c) {
  need(c);
  const q = str(c.url.searchParams.get("q"), 30).replace(/[\\%_]/g, "\\$&");
  const r = await c.env.DB.prepare("SELECT username,display_name,created,last_seen,suspended,jamil_id IS NOT NULL jamil FROM users WHERE username!='bixapp' AND (username LIKE ?1 ESCAPE '\\' OR display_name LIKE ?1 ESCAPE '\\') ORDER BY id DESC LIMIT 40").bind("%" + q + "%").all();
  return json(r.results.map((u) => ({ ...u, suspended: !!u.suspended, jamil: !!u.jamil })));
}
async function actUser(c) {
  need(c);
  const act = c.params.action;
  if (!["suspend", "unsuspend"].includes(act)) bad("\u0639\u0645\u0644 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0627\u0633\u062A");
  if (protectedName(c, c.params.username)) bad("\u0627\u06CC\u0646 \u06A9\u0627\u0631\u0628\u0631 \u0642\u0627\u0628\u0644 \u0645\u0633\u062F\u0648\u062F\u0633\u0627\u0632\u06CC \u0646\u06CC\u0633\u062A");
  if (!await suspend(c.env, c.params.username, act === "suspend")) bad("\u06A9\u0627\u0631\u0628\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F", 404);
  return json({ ok: true });
}

// src/assets.js
var ASSETS = { "html": '<!doctype html>\n<html lang="fa" dir="rtl" data-theme="light" data-accent="indigo">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#1f2f86">\n<meta name="description" content="BIXAPP\u061B \u067E\u06CC\u0627\u0645\u200C\u0631\u0633\u0627\u0646\u060C \u0634\u0628\u06A9\u0647 \u0627\u062C\u062A\u0645\u0627\u0639\u06CC\u060C \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u060C \u0628\u0631\u0648\u06A9\u06CC\u200C\u067E\u062F\u06CC\u0627 \u0648 \u0628\u0631\u0648\u06A9 \u062F\u0631 \u06CC\u06A9 \u0628\u0631\u0646\u0627\u0645\u0647">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n<title>BIXAPP</title>\n<link rel="stylesheet" href="/app.css">\n</head>\n<body>\n<div id="app"><div id="offline" role="status" hidden>\u0627\u062A\u0635\u0627\u0644 \u0628\u0631\u0642\u0631\u0627\u0631 \u0646\u06CC\u0633\u062A\u061B \u062F\u0631 \u062D\u0627\u0644 \u062A\u0644\u0627\u0634 \u0645\u062C\u062F\u062F\u2026</div><main id="main" tabindex="-1"></main><nav id="nav" aria-label="\u0628\u062E\u0634\u200C\u0647\u0627\u06CC \u0628\u0631\u0646\u0627\u0645\u0647" hidden></nav></div>\n<div id="toast" role="status" aria-live="polite"></div>\n<div id="modal" hidden></div>\n<div id="overlay" hidden></div>\n<script src="/app.js"><\/script>\n</body>\n</html>\n', "css": ':root{--bg:#f3f5fb;--surface:#fff;--ink:#14182b;--muted:#646c86;--line:#e1e5f0;--accent:#2a3fa8;--accent-ink:#fff;--sun:#f2a93b;--mine:var(--accent);--mine-ink:#fff;--theirs:#fff;--danger:#c0392b;--fs:16px;--r:14px;--pad:12px}\n[data-theme=dark]{--bg:#0c1120;--surface:#151c30;--ink:#e8ebf6;--muted:#8f97b5;--line:#252e4a;--accent:#8a9cff;--accent-ink:#0c1120;--mine:#3447b8;--theirs:#1c2540}\n[data-accent=saffron]{--accent:#b8730a}[data-theme=dark][data-accent=saffron]{--accent:#f2a93b;--mine:#8a5a10}\n[data-accent=teal]{--accent:#0f766e}[data-theme=dark][data-accent=teal]{--accent:#5eead4;--mine:#0f766e}\n[data-accent=rose]{--accent:#be1e5a}[data-theme=dark][data-accent=rose]{--accent:#fb7aa5;--mine:#9d1c4c}\n[data-density=compact]{--pad:7px}\n*{box-sizing:border-box}html,body{height:100%;margin:0}\nbody{font:var(--fs)/1.6 Vazirmatn,Tahoma,system-ui,sans-serif;background:var(--bg);color:var(--ink);overscroll-behavior:none}\nbutton,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer;border:0;background:none}\n:focus-visible{outline:2px solid var(--sun);outline-offset:2px}\n#app{height:100%;display:flex;flex-direction:column;max-width:760px;margin:auto;background:var(--bg);padding-top:env(safe-area-inset-top)}\nmain{flex:1;min-height:0;display:flex;flex-direction:column;position:relative;outline:0}\nnav{display:grid;grid-template-columns:repeat(6,1fr);background:var(--surface);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}\n[hidden]{display:none!important}\nnav button{padding:8px 2px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:.68rem;color:var(--muted);position:relative}\nnav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\nnav button[aria-current=true]{color:var(--accent);font-weight:700}\nnav button[aria-current=true]::before{content:"";position:absolute;top:0;width:28px;height:3px;border-radius:0 0 3px 3px;background:var(--sun)}\n.badge{position:absolute;top:3px;inset-inline-start:calc(50% + 6px);background:var(--sun);color:#222;border-radius:9px;font-size:.62rem;min-width:16px;padding:0 4px;font-weight:700}\n.col{display:flex;flex-direction:column;flex:1;min-height:0}\nheader.bar{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--surface);border-bottom:1px solid var(--line);min-height:54px}\nheader.bar h1{font-size:1.05rem;margin:0;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.btn{background:var(--accent);color:var(--accent-ink);padding:9px 16px;border-radius:10px;font-weight:600;display:inline-block;text-decoration:none;text-align:center}\n.btn.ghost{background:transparent;color:var(--accent);border:1px solid var(--line)}.btn.danger{background:var(--danger);color:#fff}.btn.block{width:100%}.btn.sm{padding:4px 12px;font-size:.85rem}\n.btn[disabled]{opacity:.5;cursor:default}\n.icon{padding:6px 10px;border-radius:8px;color:var(--accent);font-size:1rem}.icon:hover{background:var(--bg)}\n.scroll{flex:1;overflow-y:auto;min-height:0}\ninput,textarea,select{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}\ninput[type=checkbox]{width:auto}\n.row{display:flex;gap:10px;align-items:center;padding:var(--pad) 14px;border-bottom:1px solid var(--line);background:var(--surface);width:100%;text-align:start}\n.row:hover{background:color-mix(in srgb,var(--accent) 6%,var(--surface))}\n.av{width:42px;height:42px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-weight:700;flex:none;overflow:hidden}\n.av img{width:100%;height:100%;object-fit:cover}\n.av.sm{width:34px;height:34px;font-size:.9rem}.av.lg{width:84px;height:84px;font-size:2rem}\n.grow{flex:1;min-width:0}.sub{color:var(--muted);font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wrap{white-space:normal}\n.pill{background:var(--sun);color:#222;border-radius:10px;padding:0 7px;font-size:.75rem;font-weight:700}.pill.mute{background:var(--line);color:var(--muted)}\n.chips{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;flex:none}.chip{padding:4px 12px;border:1px solid var(--line);border-radius:16px;white-space:nowrap;background:var(--surface);font-size:.85rem}.chip[aria-pressed=true]{background:var(--accent);color:var(--accent-ink);border-color:transparent}\n.msgs{padding:10px;display:flex;flex-direction:column;gap:5px}\n.m{max-width:82%;padding:6px 11px;border-radius:var(--r);background:var(--theirs);border:1px solid var(--line);align-self:flex-start;word-break:break-word;white-space:pre-wrap}\n.m.me{align-self:flex-end;background:var(--mine);color:var(--mine-ink);border-color:transparent}\n.m.wide{max-width:96%;align-self:stretch}\n.m .meta{font-size:.7rem;opacity:.75;margin-top:2px;display:flex;gap:6px}.m .who{font-size:.75rem;font-weight:700;color:var(--accent)}.m.me .who{color:inherit}\n.m.del{font-style:italic;opacity:.6}.m.pinned{box-shadow:0 0 0 2px var(--sun)}\n.m img,.m video{max-width:100%;max-height:300px;border-radius:10px;display:block;margin-bottom:4px}.m audio{max-width:100%}.m img.sticker{max-height:140px;border:0;background:none}\n.m a.file,.m a.loc{color:inherit;text-decoration:underline}\n.quote,.fwd{border-inline-start:3px solid var(--sun);padding:0 8px;margin-bottom:4px;font-size:.8rem;opacity:.85}\n.reacts{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}.reacts span{background:color-mix(in srgb,var(--sun) 30%,transparent);border-radius:10px;padding:0 6px;font-size:.8rem}\n.actions{display:flex;gap:2px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:4px;margin:2px 0;align-self:center}\n.actions button{padding:4px 9px;border-radius:8px;font-size:.85rem}.actions button:hover{background:var(--bg)}\n.poll .opt{display:block;width:100%;text-align:start;margin:4px 0;padding:6px 10px;border:1px solid var(--line);border-radius:10px;position:relative;overflow:hidden;background:var(--surface);color:var(--ink)}\n.poll .opt i{position:absolute;inset:0 auto 0 0;background:color-mix(in srgb,var(--sun) 40%,transparent);z-index:0}.poll .opt span{position:relative;z-index:1}\n.poll .opt.mine{border-color:var(--accent)}.poll .opt.ok{border-color:#2ecc71}.poll .opt.no{border-color:var(--danger)}\n.composer{display:flex;gap:4px;padding:8px 8px;background:var(--surface);border-top:1px solid var(--line);align-items:flex-end}\n.composer textarea{resize:none;max-height:120px}\n.ctx{display:flex;align-items:center;gap:8px;padding:6px 12px;background:var(--surface);border-top:1px solid var(--line);font-size:.85rem}\n.pinbar{display:flex;gap:8px;padding:6px 12px;background:color-mix(in srgb,var(--sun) 18%,var(--surface));border-bottom:1px solid var(--line);font-size:.85rem;align-items:center}\n.center{margin:auto;padding:24px;text-align:center;color:var(--muted);max-width:340px}\n.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px;margin:12px}.card h2{margin:0 0 8px;font-size:1rem}\n.field{margin:10px 0}.field label{display:block;font-size:.85rem;color:var(--muted);margin-bottom:4px}\n.auth{max-width:380px;margin:auto;padding:28px 20px;width:100%}\n.logo{font-size:2.2rem;font-weight:800;color:var(--accent);letter-spacing:-1px}.logo b{color:var(--sun)}\n.err{color:var(--danger);font-size:.9rem;min-height:1.4em}\n#toast{position:fixed;bottom:84px;inset-inline:0;margin:auto;width:max-content;max-width:90%;background:#222;color:#fff;padding:8px 16px;border-radius:20px;font-size:.9rem;opacity:0;transition:opacity .2s;pointer-events:none;z-index:90}#toast.on{opacity:1}\n#offline{background:var(--danger);color:#fff;text-align:center;font-size:.8rem;padding:2px}\n#modal{position:fixed;inset:0;background:#0008;display:flex;align-items:flex-end;justify-content:center;z-index:60}\n#modal .sheet{background:var(--surface);width:100%;max-width:600px;max-height:88%;overflow:auto;border-radius:18px 18px 0 0;padding:16px}\n#overlay{position:fixed;inset:0;background:#000;z-index:70;display:flex;flex-direction:column;color:#fff}\niframe{flex:1;width:100%;border:0;background:#fff}\n.seg{display:flex;gap:6px;flex-wrap:wrap}.seg button{flex:1;padding:8px;border:1px solid var(--line);border-radius:10px;min-width:60px}.seg button[aria-pressed=true]{background:var(--accent);color:var(--accent-ink);border-color:transparent}\n.spin{width:28px;height:28px;border:3px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:s .8s linear infinite;margin:auto}@keyframes s{to{transform:rotate(360deg)}}\n.dot{width:8px;height:8px;border-radius:50%;background:#2ecc71;display:inline-block;margin-inline-end:4px}\n.ltr{direction:ltr;text-align:end}.tools{display:flex;gap:8px;padding:8px 12px;flex:none}.gap{gap:8px}\n.stories{display:flex;gap:12px;overflow-x:auto;padding:10px 12px;background:var(--surface);border-bottom:1px solid var(--line);flex:none}\n.story{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.72rem;min-width:62px}\n.story .ring{padding:2px;border-radius:50%;background:linear-gradient(135deg,var(--sun),var(--accent))}.story .ring.seen{background:var(--line)}.story .ring .av{border:2px solid var(--surface)}\n.post{background:var(--surface);border-bottom:1px solid var(--line);padding-bottom:6px}\n.post .hd{display:flex;gap:10px;align-items:center;padding:8px 12px}\n.carousel{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;background:#000}.carousel>*{flex:0 0 100%;scroll-snap-align:center;max-height:520px;width:100%;object-fit:contain}\n.acts{display:flex;gap:4px;padding:2px 8px}.acts button{padding:6px 8px;font-size:1.05rem}\n.cap{padding:0 12px}.cap a{color:var(--accent);cursor:pointer}\n.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}.grid>*{aspect-ratio:1;background:var(--line);object-fit:cover;width:100%;position:relative;overflow:hidden}\n.grid img,.grid video{width:100%;height:100%;object-fit:cover;display:block}\n.reels{flex:1;overflow-y:auto;scroll-snap-type:y mandatory;background:#000}\n.reel{height:100%;scroll-snap-align:start;position:relative;display:flex;align-items:center;background:#000;color:#fff}.reel video{width:100%;height:100%;object-fit:contain}\n.reel .side{position:absolute;inset-inline-end:8px;bottom:90px;display:flex;flex-direction:column;gap:10px;align-items:center}.reel .side button{color:#fff;font-size:1.5rem;text-shadow:0 0 4px #000}\n.reel .info{position:absolute;inset-inline:12px 70px;bottom:20px;text-shadow:0 0 4px #000}\n.pf{display:flex;gap:16px;align-items:center;padding:14px}.pf .n{display:flex;gap:16px;text-align:center}.pf .n b{display:block}\n.appcard{display:flex;gap:12px;align-items:center;padding:12px 14px;background:var(--surface);border-bottom:1px solid var(--line);width:100%;text-align:start}\n.appicon{width:48px;height:48px;border-radius:12px;background:var(--bg);display:grid;place-items:center;font-size:1.6rem;flex:none}\n.stars{color:var(--sun)}\n.callvid{flex:1;position:relative;display:flex;min-height:0}.callvid video{width:100%;height:100%;object-fit:cover;background:#111}.callvid video.me{position:absolute;width:30%;height:30%;inset-inline-start:8px;bottom:8px;border-radius:10px}\n.ctrl{display:flex;justify-content:center;gap:16px;padding:16px}.ctrl button{width:52px;height:52px;border-radius:50%;background:#333;color:#fff;font-size:1.3rem}.ctrl button.end{background:var(--danger)}.ctrl button.on{background:var(--sun);color:#111}\n.prog{display:flex;gap:3px;padding:8px}.prog i{flex:1;height:3px;background:#fff5;border-radius:2px;overflow:hidden;position:relative}.prog i b{position:absolute;inset:0 100% 0 0;background:#fff}\n[data-motion=reduced] *,[data-motion=reduced] *::before{transition:none!important;animation-duration:0s!important}\n@media(prefers-reduced-motion:reduce){*{transition:none!important;animation-duration:0s!important}}\n', "js": '"use strict";\n/* BIXAPP web client \u2014 vanilla JS, strict CSP (no inline handlers/styles). All user text is rendered with textContent. */\nconst LINKS = { brokipedia: "https://brokipedia.code-barman.worker.dev", brok: "https://brok.code-barman.worker.dev" };\nconst I = { chat: "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.2A8 8 0 1 1 21 12z", social: "M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z", apps: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", brokipedia: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3", brok: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z", settings: "M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4" };\nconst TABS = [["chat", "\u067E\u06CC\u0627\u0645\u200C\u0631\u0633\u0627\u0646"], ["social", "\u0627\u062C\u062A\u0645\u0627\u0639\u06CC"], ["apps", "\u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u200C\u0647\u0627"], ["brokipedia", "\u0628\u0631\u0648\u06A9\u06CC\u200C\u067E\u062F\u06CC\u0627"], ["brok", "\u0628\u0631\u0648\u06A9"], ["settings", "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A"]];\nconst DEF = { theme: "system", accent: "indigo", fs: 16, density: "comfortable", motion: "full", sound: true, notify: false, autodl: true, nmsg: true, nlike: true, ncomment: true, nfollow: true, ncall: true, quiet: false, qfrom: 23, qto: 7 };\nconst S = { token: localStorage.getItem("bix_token"), me: null, cfg: null, prefs: { ...DEF }, tab: "chat", rooms: [], folders: [], folder: 0, room: null, msgs: [], hasMore: false, pinned: [], typing: {}, peer: null, sel: null, reply: null, edit: null, q: "", found: [], showArch: false, chatQ: null, chatRes: [], cursor: null, polling: false, retry: 0, rec: null, soc: { sub: "home", feed: [], next: null, stories: [], notif: 0 }, call: null };\nconst $ = (s) => document.querySelector(s);\nconst sleep = (ms) => new Promise((r) => setTimeout(r, ms));\nfunction h(tag, a = {}, ...kids) {\n  const e = document.createElement(tag);\n  for (const [k, v] of Object.entries(a)) {\n    if (v == null || v === false) continue;\n    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);\n    else if (k === "style") e.style.cssText = v;\n    else if (k === "value") e.value = v;\n    else if (k === "checked") e.checked = !!v;\n    else if (v === true) e.setAttribute(k, "");\n    else e.setAttribute(k, v);\n  }\n  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));\n  return e;\n}\nconst svg = (d) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p); return s; };\nconst toast = (t) => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2800); };\nconst init = (t) => (t || "?").trim().charAt(0).toUpperCase();\nconst tm = (ms) => new Date(ms).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });\nconst dt = (ms) => new Date(ms).toLocaleDateString("fa-IR") + " " + tm(ms);\nconst ago = (ms) => { if (!ms) return "\u0645\u062F\u062A\u200C\u0647\u0627 \u067E\u06CC\u0634"; const d = (Date.now() - ms) / 60000; return d < 1 ? "\u0647\u0645\u06CC\u0646 \u0627\u0644\u0627\u0646" : d < 60 ? Math.floor(d) + " \u062F\u0642\u06CC\u0642\u0647 \u067E\u06CC\u0634" : d < 1440 ? Math.floor(d / 60) + " \u0633\u0627\u0639\u062A \u067E\u06CC\u0634" : new Date(ms).toLocaleDateString("fa-IR"); };\nconst mediaUrl = (k) => "/api/media/" + k;\nconst avatar = (u, cls = "") => { const t = (u && (u.display_name || u.title || u.username)) || "?", k = u && (u.avatar || u.peer_avatar || u.sender_avatar); return h("div", { class: "av " + cls }, k ? h("img", { src: mediaUrl(k), alt: "", loading: "lazy" }) : init(t)); };\nasync function api(path, { method = "GET", body, raw, headers = {}, noauth } = {}) {\n  let r;\n  try { r = await fetch("/api/" + path, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(S.token && !noauth ? { authorization: "Bearer " + S.token } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) }); }\n  catch { throw new Error("\u0627\u0631\u062A\u0628\u0627\u0637 \u0628\u0627 \u0633\u0631\u0648\u0631 \u0628\u0631\u0642\u0631\u0627\u0631 \u0646\u0634\u062F\u061B \u0627\u06CC\u0646\u062A\u0631\u0646\u062A \u062E\u0648\u062F \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F"); }\n  if (r.status === 401 && S.token && !noauth) { logoutLocal(); throw new Error("\u0646\u0634\u0633\u062A \u0634\u0645\u0627 \u067E\u0627\u06CC\u0627\u0646 \u06CC\u0627\u0641\u062A\u0647\u061B \u062F\u0648\u0628\u0627\u0631\u0647 \u0648\u0627\u0631\u062F \u0634\u0648\u06CC\u062F"); }\n  const d = r.status === 204 ? null : await r.json().catch(() => ({}));\n  if (!r.ok) { const e = new Error(d?.error || "\u062E\u0637\u0627\u06CC \u0646\u0627\u0634\u0646\u0627\u062E\u062A\u0647 (" + r.status + ")"); e.data = d; e.status = r.status; throw e; }\n  return d;\n}\nconst fail = (e) => toast(e.message);\nasync function prepImage(file, max = 1280) {\n  if (!/^image\\/(jpeg|png|webp)$/.test(file.type) || file.size < 250000 || !window.createImageBitmap) return file;\n  try { const bmp = await createImageBitmap(file), sc = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc); cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); return await new Promise((r) => cv.toBlob((b) => r(b || file), "image/jpeg", 0.82)); } catch { return file; }\n}\nasync function uploadFile(file, name) {\n  const blob = await prepImage(file), cap = ((S.cfg && S.cfg.max_upload_mb) || 8); if (blob.size > cap * 1048576) throw new Error(`\u062D\u062C\u0645 \u0641\u0627\u06CC\u0644 \u0628\u06CC\u0634 \u0627\u0632 ${cap} \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A \u0627\u0633\u062A`);\n  return api("upload", { method: "POST", raw: blob, headers: { "content-type": (blob.type || file.type || "application/octet-stream").split(";")[0], "x-filename": encodeURIComponent(name || file.name || "file") } });\n}\nfunction pickFile(accept, multiple) { return new Promise((res) => { const i = h("input", { type: "file", accept, multiple: !!multiple, hidden: true }); i.addEventListener("change", () => res([...i.files])); document.body.append(i); i.click(); setTimeout(() => i.remove(), 60000); }); }\n/* prefs */\nfunction applyPrefs() {\n  const p = S.prefs, d = document.documentElement, dark = p.theme === "dark" || (p.theme === "system" && matchMedia("(prefers-color-scheme:dark)").matches);\n  d.dataset.theme = dark ? "dark" : "light"; d.dataset.accent = p.accent; d.dataset.density = p.density; d.dataset.motion = p.motion; d.style.setProperty("--fs", p.fs + "px");\n}\nasync function setPref(k, v) { S.prefs[k] = v; localStorage.setItem("bix_prefs", JSON.stringify(S.prefs)); applyPrefs(); render(); if (S.token) api("me/prefs", { method: "PATCH", body: { [k]: v } }).catch(() => {}); }\ntry { Object.assign(S.prefs, JSON.parse(localStorage.getItem("bix_prefs") || "{}")); } catch {}\nmatchMedia("(prefers-color-scheme:dark)").addEventListener("change", applyPrefs);\nconst quietNow = () => { const p = S.prefs; if (!p.quiet) return false; const h = new Date().getHours(); return p.qfrom > p.qto ? h >= p.qfrom || h < p.qto : h >= p.qfrom && h < p.qto; };\n/* modal */\nfunction modal(title, ...body) {\n  const m = $("#modal"), close = () => { m.hidden = true; m.replaceChildren(); };\n  m.replaceChildren(h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": title }, h("div", { class: "tools" }, h("h2", { class: "grow", style: "margin:0;font-size:1.05rem" }, title), h("button", { class: "icon", "aria-label": "\u0628\u0633\u062A\u0646", onclick: close }, "\u2715")), ...body));\n  m.onclick = (e) => { if (e.target === m) close(); }; m.hidden = false; return close;\n}\nconst closeModal = () => { const m = $("#modal"); m.hidden = true; m.replaceChildren(); };\nconst field = (label, el) => { const id = "f" + Math.random().toString(36).slice(2, 8); el.id = id; return h("div", { class: "field" }, h("label", { for: id }, label), el); };\nconst seg = (opts, cur, fn) => h("div", { class: "seg" }, opts.map(([v, l]) => h("button", { "aria-pressed": String(cur === v), onclick: () => fn(v) }, l)));\nconst userRow = (u, onclick, extra) => h("button", { class: "row", onclick }, avatar(u, "sm"), h("div", { class: "grow" }, h("div", {}, u.display_name), h("div", { class: "sub ltr" }, "@" + u.username)), extra);\nfunction tagText(text, onTag) { const out = []; for (const part of String(text).split(/(#[\\p{L}\\p{N}_]{2,40})/gu)) out.push(part.startsWith("#") && part.length > 2 ? h("a", { onclick: (e) => { e.stopPropagation(); onTag(part.slice(1)); } }, part) : part); return out; }\n/* realtime: long-poll */\nasync function poll() {\n  if (!S.token || S.polling) return; S.polling = true;\n  try {\n    while (S.token) {\n      try {\n        if (S.cursor == null) S.cursor = (await api("events?after=-1")).cursor;\n        const r = await api(`events?after=${S.cursor}&wait=1`); $("#offline").hidden = true; S.retry = 0; S.cursor = r.cursor;\n        for (const e of r.events) { try { onEvent(e); } catch (x) { console.error(x); } }\n      } catch (e) { if (!S.token) break; $("#offline").hidden = false; await sleep(Math.min(15000, 1000 * 2 ** S.retry++)); }\n    }\n  } finally { S.polling = false; }\n}\nfunction notifySound() { if (!S.prefs.sound || quietNow()) return; try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); g.gain.value = 0.05; o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.12); } catch {} }\nfunction desktopNotify(title, body, tag) { if (S.prefs.notify && !quietNow() && document.hidden && window.Notification && Notification.permission === "granted") new Notification(title, { body, tag }); }\nfunction logoutLocal() { localStorage.removeItem("bix_token"); S.token = null; S.me = null; S.rooms = []; S.room = null; S.msgs = []; S.cursor = null; S.soc = { sub: "home", feed: [], next: null, stories: [], notif: 0 }; render(); }\n\nfunction authView() {\n  let mode = "login", need2fa = false; const box = h("div", { class: "auth" });\n  const cfg = S.cfg || { jamil: false, password_register: true };\n  const draw = (msg) => {\n    const u = h("input", { dir: "ltr", autocomplete: "username", autocapitalize: "none" }), p = h("input", { type: "password", dir: "ltr", autocomplete: mode === "login" ? "current-password" : "new-password" }), d = h("input", { autocomplete: "name" }), code = h("input", { dir: "ltr", inputmode: "numeric", maxlength: 6, autocomplete: "one-time-code" }), er = h("div", { class: "err", role: "alert" }, msg || "");\n    const go = async () => { er.textContent = ""; try { const r = await api(mode === "login" ? "login" : "register", { method: "POST", noauth: true, body: { username: u.value.trim(), password: p.value, display_name: d.value, code: code.value } }); S.token = r.token; localStorage.setItem("bix_token", r.token); S.me = null; S.cursor = null; render(); } catch (x) { if (x.data && x.data.need_2fa) { need2fa = true; draw(x.message); } else er.textContent = x.message; } };\n    p.addEventListener("keydown", (e) => e.key === "Enter" && go());\n    const parts = [h("div", { class: "logo" }, "BIX", h("b", {}, "APP")), h("p", { class: "sub wrap" }, "\u067E\u06CC\u0627\u0645\u200C\u0631\u0633\u0627\u0646\u060C \u0634\u0628\u06A9\u0647 \u0627\u062C\u062A\u0645\u0627\u0639\u06CC\u060C \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u060C \u062C\u0633\u062A\u062C\u0648 \u0648 \u0647\u0648\u0634 \u0645\u0635\u0646\u0648\u0639\u06CC \u062F\u0631 \u06CC\u06A9 \u0628\u0631\u0646\u0627\u0645\u0647")];\n    if (cfg.jamil) parts.push(h("a", { class: "btn block", id: "jamil-login", href: "/api/auth/jamil/start" }, "\u0648\u0631\u0648\u062F / \u062B\u0628\u062A\u200C\u0646\u0627\u0645 \u0628\u0627 \u062C\u0645\u06CC\u0644"), h("p", { class: "sub wrap", style: "text-align:center" }, "\u062D\u0633\u0627\u0628 \u0634\u0645\u0627 \u0628\u0627 \u062C\u0645\u06CC\u0644 \u0633\u0627\u062E\u062A\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F \u0648 \u0646\u06CC\u0627\u0632\u06CC \u0628\u0647 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062C\u062F\u0627 \u0646\u06CC\u0633\u062A."));\n    if (cfg.jamil) { parts.push(h("details", {}, h("summary", { class: "sub" }, "\u0648\u0631\u0648\u062F \u0628\u0627 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 (\u062D\u0633\u0627\u0628\u200C\u0647\u0627\u06CC \u0642\u062F\u06CC\u0645\u06CC)"), h("div", {}, field("\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC", u), field("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631", p), need2fa ? field("\u06A9\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC", code) : null, er, h("button", { class: "btn block ghost", onclick: go }, "\u0648\u0631\u0648\u062F")))); }\n    else parts.push(h("div", { class: "seg" }, h("button", { "aria-pressed": String(mode === "login"), onclick: () => { mode = "login"; draw(); } }, "\u0648\u0631\u0648\u062F"), h("button", { "aria-pressed": String(mode === "register"), onclick: () => { mode = "register"; draw(); } }, "\u062B\u0628\u062A\u200C\u0646\u0627\u0645")),\n      mode === "register" ? field("\u0646\u0627\u0645 \u0646\u0645\u0627\u06CC\u0634\u06CC", d) : null, field("\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC (\u062D\u0631\u0648\u0641 \u0627\u0646\u06AF\u0644\u06CC\u0633\u06CC\u060C \u0639\u062F\u062F\u060C _)", u), field("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 (\u062D\u062F\u0627\u0642\u0644 \u06F8 \u0646\u0648\u06CC\u0633\u0647)", p), need2fa ? field("\u06A9\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC", code) : null, er, h("button", { class: "btn block", onclick: go }, mode === "login" ? "\u0648\u0631\u0648\u062F" : "\u0633\u0627\u062E\u062A \u062D\u0633\u0627\u0628"));\n    box.replaceChildren(...parts.filter(Boolean));\n  };\n  draw(S.authMsg); S.authMsg = ""; return h("div", { class: "scroll" }, box);\n}\n\n/* ---------- realtime events ---------- */\nfunction onEvent(e) {\n  if (e.type === "message") {\n    const m = e.message;\n    if (S.room && m.room === S.room.id && !m.scheduled) { if (!S.msgs.some((x) => x.id === m.id)) S.msgs.push(m); if (m.sender !== S.me.username && S.tab === "chat" && !document.hidden) api(`rooms/${m.room}/read`, { method: "POST" }).catch(() => {}); }\n    const room = S.rooms.find((r) => r.id === m.room);\n    if (m.sender !== S.me.username && !(room && room.muted) && S.prefs.nmsg) { notifySound(); desktopNotify(m.sender_name, m.text || "\u067E\u06CC\u0648\u0633\u062A", "r" + m.room); }\n    loadRooms(); render(true);\n  } else if (e.type === "message_update") { const i = S.msgs.findIndex((x) => x.id === e.message.id); if (i > -1) S.msgs[i] = e.message; S.pinned = S.msgs.filter((x) => x.pinned); loadRooms(); render(); }\n  else if (e.type === "room") loadRooms();\n  else if (e.type === "read") { const r = S.rooms.find((x) => x.id === e.room); if (r && r.kind === "direct") r.peer_read_id = e.last_read_id; render(); }\n  else if (e.type === "typing") { const k = e.room + ":" + e.user; clearTimeout(S.typing[k]); S.typing[k] = setTimeout(() => { delete S.typing[k]; render(); }, 3500); render(); }\n  else if (e.type === "notif") { const ok = { like: S.prefs.nlike, comment: S.prefs.ncomment, reply: S.prefs.ncomment, follow: S.prefs.nfollow, follow_request: S.prefs.nfollow }[e.kind] !== false; if (ok) { S.soc.notif++; notifySound(); desktopNotify("BIXAPP", "\u0627\u0639\u0644\u0627\u0646 \u062C\u062F\u06CC\u062F \u0627\u0632 @" + e.actor, "n"); render(); } }\n  else if (e.type === "call_invite") incomingCall(e.call);\n  else if (e.type === "call_signal") callSignal(e);\n  else if (e.type === "call_status") callStatus(e);\n}\nasync function loadRooms() { try { S.rooms = await api("rooms"); if (S.room) S.room = S.rooms.find((r) => r.id === S.room.id) || S.room; } catch {} render(); }\nasync function loadFolders() { try { S.folders = await api("folders"); } catch {} }\nasync function openRoom(r, silent) {\n  S.room = r; if (!silent) { S.msgs = []; S.sel = S.reply = S.edit = null; S.chatQ = null; S.peer = null; }\n  render();\n  try {\n    const d = await api(`rooms/${r.id}/messages`); S.msgs = d.results; S.hasMore = d.has_more; S.pinned = S.msgs.filter((x) => x.pinned);\n    api(`rooms/${r.id}/read`, { method: "POST" }).then(loadRooms).catch(() => {});\n    if (r.kind === "direct" && r.peer) api("users/" + encodeURIComponent(r.peer)).then((p) => { S.peer = p; render(); }).catch(() => {});\n  } catch (e) { fail(e); }\n  render(true);\n}\nasync function openRoomByUser(username) { try { const r = await api("rooms", { method: "POST", body: { username } }); S.tab = "chat"; closeModal(); $("#overlay").hidden = true; await loadRooms(); openRoom(r); } catch (e) { fail(e); } }\nasync function older() { try { const d = await api(`rooms/${S.room.id}/messages?before=${S.msgs[0].id}`); S.msgs = [...d.results, ...S.msgs]; S.hasMore = d.has_more; render(); } catch (e) { fail(e); } }\nasync function runChatSearch(q) { try { S.chatRes = (await api(`rooms/${S.room.id}/messages?q=${encodeURIComponent(q)}`)).results; } catch (e) { fail(e); } render(); }\n/* ---------- chat list ---------- */\nconst lastText = (m) => !m ? "\u0628\u062F\u0648\u0646 \u067E\u06CC\u0627\u0645" : m.deleted ? "\u0627\u06CC\u0646 \u067E\u06CC\u0627\u0645 \u062D\u0630\u0641 \u0634\u062F" : m.poll ? "\u{1F4CA} " + m.poll.question : m.extra ? ({ location: "\u{1F4CD} \u0645\u0648\u0642\u0639\u06CC\u062A \u0645\u06A9\u0627\u0646\u06CC", contact: "\u{1F464} \u0645\u062E\u0627\u0637\u0628", sticker: "\u0627\u0633\u062A\u06CC\u06A9\u0631" }[m.extra.type] || "") : m.text || (m.media ? (m.media.mime.startsWith("image/") ? "\u{1F5BC} \u062A\u0635\u0648\u06CC\u0631" : m.media.mime.startsWith("audio/") ? "\u{1F3A4} \u067E\u06CC\u0627\u0645 \u0635\u0648\u062A\u06CC" : m.media.mime.startsWith("video/") ? "\u{1F3AC} \u0648\u06CC\u062F\u06CC\u0648" : "\u{1F4CE} " + m.media.name) : "");\nfunction newRoomDialog(kind) {\n  const t = h("input", { maxlength: 80 }), n = h("input", { dir: "ltr", placeholder: "user1, user2" }), d = h("input", { maxlength: 300 }), pub = h("input", { type: "checkbox" }), er = h("div", { class: "err", role: "alert" });\n  const close = modal(kind === "channel" ? "\u06A9\u0627\u0646\u0627\u0644 \u062C\u062F\u06CC\u062F" : "\u06AF\u0631\u0648\u0647 \u062C\u062F\u06CC\u062F", field("\u0646\u0627\u0645", t), field("\u062A\u0648\u0636\u06CC\u062D\u0627\u062A", d), kind === "channel" ? h("label", { class: "row" }, pub, " \u06A9\u0627\u0646\u0627\u0644 \u0639\u0645\u0648\u0645\u06CC (\u062F\u0631 \u062C\u0633\u062A\u062C\u0648 \u062F\u06CC\u062F\u0647 \u0634\u0648\u062F)") : field("\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0627\u0639\u0636\u0627 (\u0628\u0627 \u0648\u06CC\u0631\u06AF\u0648\u0644 \u062C\u062F\u0627 \u06A9\u0646\u06CC\u062F)", n), er,\n    h("button", { class: "btn block", onclick: async () => { try { const body = { title: t.value, description: d.value }; if (kind === "channel") { body.kind = "channel"; body.public = pub.checked; } else body.usernames = n.value.split(",").map((s) => s.trim()).filter(Boolean); const r = await api("rooms", { method: "POST", body }); close(); await loadRooms(); openRoom(r); } catch (e) { er.textContent = e.message; } } }, "\u0633\u0627\u062E\u062A"));\n}\nfunction discoverDialog() {\n  const q = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0639\u0645\u0648\u0645\u06CC\u2026" }), list = h("div", {});\n  const load = async () => { try { const r = await api("discover?q=" + encodeURIComponent(q.value)); list.replaceChildren(...(r.length ? r.map((c) => h("div", { class: "row" }, h("div", { class: "av sm" }, init(c.title)), h("div", { class: "grow" }, h("div", {}, c.title), h("div", { class: "sub" }, c.members + " \u0639\u0636\u0648 \xB7 " + c.description)), c.joined ? h("span", { class: "sub" }, "\u0639\u0636\u0648 \u0647\u0633\u062A\u06CC\u062F") : h("button", { class: "btn sm", onclick: async () => { try { const room = await api(`rooms/${c.id}/join`, { method: "POST" }); closeModal(); await loadRooms(); openRoom(room); } catch (e) { fail(e); } } }, "\u0639\u0636\u0648\u06CC\u062A"))) : [h("div", { class: "center" }, "\u06A9\u0627\u0646\u0627\u0644\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.")])); } catch (e) { fail(e); } };\n  q.addEventListener("input", () => load()); modal("\u06A9\u0634\u0641 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627", q, list); load();\n}\nfunction joinDialog() {\n  const c = h("input", { dir: "ltr", placeholder: "\u06A9\u062F \u06CC\u0627 \u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A" });\n  const close = modal("\u067E\u06CC\u0648\u0633\u062A\u0646 \u0628\u0627 \u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A", c, h("button", { class: "btn block", style: "margin-top:8px", onclick: async () => { const code = c.value.trim().split("/").pop().split("#").pop(); try { const info = await api("join/" + encodeURIComponent(code)); if (!confirm(`\u0628\u0647 \xAB${info.title}\xBB (${info.members} \u0639\u0636\u0648) \u0628\u067E\u06CC\u0648\u0646\u062F\u06CC\u062F\u061F`)) return; const r = await api("join/" + encodeURIComponent(code), { method: "POST" }); close(); await loadRooms(); openRoom(r); } catch (e) { fail(e); } } }, "\u067E\u06CC\u0648\u0633\u062A\u0646"));\n}\nfunction foldersDialog() {\n  const body = [];\n  S.folders.forEach((f) => body.push(h("div", { class: "row" }, h("div", { class: "grow" }, f.name, h("span", { class: "sub" }, " (" + f.rooms.length + " \u06AF\u0641\u062A\u06AF\u0648)")), h("button", { class: "icon", onclick: async () => { await api("folders/" + f.id, { method: "DELETE" }).catch(fail); await loadFolders(); if (S.folder === f.id) S.folder = 0; closeModal(); render(); } }, "\u062D\u0630\u0641"))));\n  const n = h("input", { placeholder: "\u0646\u0627\u0645 \u067E\u0648\u0634\u0647 \u062C\u062F\u06CC\u062F" });\n  body.push(n, h("p", { class: "sub wrap" }, "\u06AF\u0641\u062A\u06AF\u0648\u0647\u0627\u06CC \u0647\u0631 \u067E\u0648\u0634\u0647 \u0631\u0627 \u0627\u0632 \xAB\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u06AF\u0641\u062A\u06AF\u0648\xBB \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F."), h("button", { class: "btn block", onclick: async () => { try { await api("folders", { method: "POST", body: { name: n.value } }); await loadFolders(); closeModal(); render(); } catch (e) { fail(e); } } }, "\u0627\u0641\u0632\u0648\u062F\u0646 \u067E\u0648\u0634\u0647"));\n  modal("\u067E\u0648\u0634\u0647\u200C\u0647\u0627\u06CC \u06AF\u0641\u062A\u06AF\u0648", ...body);\n}\nfunction callsDialog() {\n  api("calls").then((l) => modal("\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u062A\u0645\u0627\u0633\u200C\u0647\u0627", ...(l.length ? l.map((c) => { const peer = c.outgoing ? c.callee : c.caller; return h("div", { class: "row" }, h("div", { class: "av sm" }, init(peer)), h("div", { class: "grow" }, h("div", {}, "@" + peer), h("div", { class: "sub" }, (c.outgoing ? "\u2197 \u062E\u0631\u0648\u062C\u06CC" : "\u2199 \u0648\u0631\u0648\u062F\u06CC") + " \xB7 " + (c.kind === "video" ? "\u062A\u0635\u0648\u06CC\u0631\u06CC" : "\u0635\u0648\u062A\u06CC") + " \xB7 " + ({ ended: "\u067E\u0627\u06CC\u0627\u0646\u200C\u06CC\u0627\u0641\u062A\u0647", declined: "\u0631\u062F\u0634\u062F\u0647", missed: "\u0628\u06CC\u200C\u067E\u0627\u0633\u062E", ringing: "\u0628\u06CC\u200C\u067E\u0627\u0633\u062E", accepted: "\u067E\u0627\u0633\u062E\u200C\u062F\u0627\u062F\u0647\u200C\u0634\u062F\u0647" }[c.status] || c.status) + " \xB7 " + dt(c.created))), h("button", { class: "icon", onclick: () => { closeModal(); startCall(peer, c.kind); } }, "\u{1F4DE}")); }) : [h("div", { class: "center" }, "\u0647\u0646\u0648\u0632 \u062A\u0645\u0627\u0633\u06CC \u0646\u062F\u0627\u0634\u062A\u0647\u200C\u0627\u06CC\u062F.")]))).catch(fail);\n}\nfunction chatList() {\n  const q = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u06A9\u0627\u0631\u0628\u0631 \u0628\u0631\u0627\u06CC \u0634\u0631\u0648\u0639 \u06AF\u0641\u062A\u06AF\u0648\u2026", value: S.q, dir: "auto", "aria-label": "\u062C\u0633\u062A\u062C\u0648\u06CC \u06A9\u0627\u0631\u0628\u0631", id: "usersearch" });\n  q.addEventListener("input", async () => { S.q = q.value; try { S.found = S.q.trim().length >= 2 ? await api("users?q=" + encodeURIComponent(S.q.trim())) : []; } catch { S.found = []; } render(false, "usersearch"); });\n  const list = h("div", { class: "scroll" });\n  if (S.q.trim().length >= 2) { S.found.forEach((u) => list.append(userRow(u, async () => { try { const r = await api("rooms", { method: "POST", body: { username: u.username } }); S.q = ""; S.found = []; await loadRooms(); openRoom(r); } catch (e) { fail(e); } }))); if (!S.found.length) list.append(h("div", { class: "center" }, "\u06A9\u0627\u0631\u0628\u0631\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0646\u0627\u0645 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.")); }\n  else {\n    const f = S.folders.find((x) => x.id === S.folder), vis = S.rooms.filter((r) => !!r.archived === S.showArch && (!f || f.rooms.includes(r.id)));\n    if (!vis.length) list.append(h("div", { class: "center" }, h("p", {}, S.showArch ? "\u06AF\u0641\u062A\u06AF\u0648\u06CC \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC\u200C\u0634\u062F\u0647\u200C\u0627\u06CC \u0646\u062F\u0627\u0631\u06CC\u062F." : "\u0647\u0646\u0648\u0632 \u06AF\u0641\u062A\u06AF\u0648\u06CC\u06CC \u0646\u062F\u0627\u0631\u06CC\u062F."), h("p", { class: "sub wrap" }, "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u06CC\u06A9 \u0646\u0641\u0631 \u0631\u0627 \u062F\u0631 \u06A9\u0627\u062F\u0631 \u0628\u0627\u0644\u0627 \u062C\u0633\u062A\u062C\u0648 \u06A9\u0646\u06CC\u062F.")));\n    vis.forEach((r) => list.append(h("button", { class: "row", onclick: () => openRoom(r) }, r.kind === "saved" ? h("div", { class: "av" }, "\u2605") : avatar({ title: r.title, avatar: r.peer_avatar }), h("div", { class: "grow" }, h("div", {}, (r.kind === "channel" ? "\u{1F4E2} " : r.kind === "group" ? "\u{1F465} " : "") + r.title), h("div", { class: "sub" }, lastText(r.last))), r.muted ? h("span", { class: "sub" }, "\u{1F515}") : null, r.unread ? h("span", { class: "pill" + (r.muted ? " mute" : "") }, r.unread) : null)));\n  }\n  const menu = () => modal("\u0627\u06CC\u062C\u0627\u062F \u0648 \u06A9\u0634\u0641", ...[["\u06AF\u0631\u0648\u0647 \u062C\u062F\u06CC\u062F", () => newRoomDialog("group")], ["\u06A9\u0627\u0646\u0627\u0644 \u062C\u062F\u06CC\u062F", () => newRoomDialog("channel")], ["\u06A9\u0634\u0641 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627\u06CC \u0639\u0645\u0648\u0645\u06CC", discoverDialog], ["\u067E\u06CC\u0648\u0633\u062A\u0646 \u0628\u0627 \u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A", joinDialog], ["\u067E\u0648\u0634\u0647\u200C\u0647\u0627\u06CC \u06AF\u0641\u062A\u06AF\u0648", foldersDialog], ["\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u062A\u0645\u0627\u0633\u200C\u0647\u0627", callsDialog]].map(([t, fn]) => h("button", { class: "row", onclick: () => { closeModal(); fn(); } }, t)));\n  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, S.showArch ? "\u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC" : "\u06AF\u0641\u062A\u06AF\u0648\u0647\u0627"), h("button", { class: "icon", onclick: () => { S.showArch = !S.showArch; render(); } }, S.showArch ? "\u0647\u0645\u0647" : "\u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC"), h("button", { class: "icon", "aria-label": "\u0645\u0646\u0648", onclick: menu }, "\uFF0B")),\n    h("div", { class: "tools" }, q), S.folders.length ? h("div", { class: "chips" }, h("button", { class: "chip", "aria-pressed": String(!S.folder), onclick: () => { S.folder = 0; render(); } }, "\u0647\u0645\u0647"), S.folders.map((f) => h("button", { class: "chip", "aria-pressed": String(S.folder === f.id), onclick: () => { S.folder = f.id; render(); } }, f.name))) : null, list);\n}\n/* ---------- composer & sending ---------- */\nlet composer;\nfunction getComposer() {\n  if (composer) return composer;\n  const ta = h("textarea", { rows: 1, placeholder: "\u067E\u06CC\u0627\u0645\u2026", "aria-label": "\u0645\u062A\u0646 \u067E\u06CC\u0627\u0645", dir: "auto", id: "composer-text" });\n  let lastTyping = 0; const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight) + "px"; };\n  ta.addEventListener("input", () => { grow(); if (S.room) localStorage.setItem("bix_draft_" + S.room.id, ta.value); if (S.room && Date.now() - lastTyping > 2500) { lastTyping = Date.now(); api(`rooms/${S.room.id}/typing`, { method: "POST" }).catch(() => {}); } });\n  const go = async () => { const t = ta.value.trim(); if (!t) return; ta.value = ""; grow(); localStorage.removeItem("bix_draft_" + S.room.id); await sendText(t); };\n  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } });\n  const mic = h("button", { class: "icon", "aria-label": "\u0636\u0628\u0637 \u067E\u06CC\u0627\u0645 \u0635\u0648\u062A\u06CC", onclick: toggleRec }, "\u{1F3A4}");\n  composer = Object.assign(h("div", { class: "composer" }, h("button", { class: "icon", "aria-label": "\u067E\u06CC\u0648\u0633\u062A", onclick: attachMenu }, "\u{1F4CE}"), h("button", { class: "icon", "aria-label": "\u0627\u06CC\u0645\u0648\u062C\u06CC \u0648 \u0627\u0633\u062A\u06CC\u06A9\u0631", onclick: emojiPicker }, "\u{1F60A}"), ta, mic, h("button", { class: "btn", onclick: go }, "\u0627\u0631\u0633\u0627\u0644")), { ta, mic });\n  return composer;\n}\nasync function sendText(text, extra = {}) {\n  try {\n    if (S.edit) { const id = S.edit.id; S.edit = null; await api("messages/" + id, { method: "PATCH", body: { text } }); }\n    else { const reply = S.reply && S.reply.id; S.reply = null; await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { text, reply_to: reply, ...extra } }); }\n  } catch (e) { fail(e); } render(true);\n}\nasync function sendFile(file, name, extra = {}) { try { toast("\u062F\u0631 \u062D\u0627\u0644 \u0627\u0631\u0633\u0627\u0644 \u0641\u0627\u06CC\u0644\u2026"); const u = await uploadFile(file, name); await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { upload: u.key, ...extra } }); } catch (e) { fail(e); } }\nasync function toggleRec() {\n  if (S.rec) { S.rec.stop(); return; }\n  try {\n    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), rec = new MediaRecorder(stream), chunks = [];\n    rec.ondataavailable = (e) => chunks.push(e.data);\n    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); S.rec = null; composer.mic.textContent = "\u{1F3A4}"; const type = (rec.mimeType || "audio/webm").split(";")[0]; sendFile(new Blob(chunks, { type }), "voice." + (type.includes("mp4") ? "m4a" : "webm")); };\n    rec.start(); S.rec = rec; composer.mic.textContent = "\u23F9";\n  } catch { toast("\u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0645\u06CC\u06A9\u0631\u0648\u0641\u0648\u0646 \u0645\u0645\u06A9\u0646 \u0646\u0634\u062F"); }\n}\nfunction attachMenu() {\n  const items = [["\u{1F5BC} \u0639\u06A9\u0633 / \u0648\u06CC\u062F\u06CC\u0648 / \u0641\u0627\u06CC\u0644", async () => { const [f] = await pickFile("image/*,video/mp4,video/webm,audio/*,application/pdf,text/plain,application/zip"); if (f) sendFile(f, f.name); }],\n    ["\u{1F4CD} \u0627\u0631\u0633\u0627\u0644 \u0645\u0648\u0642\u0639\u06CC\u062A \u0645\u0646", () => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => sendText("", { location: { lat: p.coords.latitude, lng: p.coords.longitude } }), () => toast("\u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0645\u0648\u0642\u0639\u06CC\u062A \u0645\u0645\u06A9\u0646 \u0646\u0634\u062F")) : toast("\u0645\u0631\u0648\u0631\u06AF\u0631 \u0627\u0632 \u0645\u0648\u0642\u0639\u06CC\u062A \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0646\u0645\u06CC\u200C\u06A9\u0646\u062F")],\n    ["\u{1F464} \u0627\u0631\u0633\u0627\u0644 \u0645\u062E\u0627\u0637\u0628", contactDialog], ["\u{1F4CA} \u0646\u0638\u0631\u0633\u0646\u062C\u06CC", () => pollDialog(false)], ["\u2753 \u0622\u0632\u0645\u0648\u0646 (\u06A9\u0648\u06CC\u06CC\u0632)", () => pollDialog(true)], ["\u23F0 \u0627\u0631\u0633\u0627\u0644 \u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC\u200C\u0634\u062F\u0647", scheduleDialog]];\n  modal("\u067E\u06CC\u0648\u0633\u062A", ...items.map(([t, fn]) => h("button", { class: "row", onclick: () => { closeModal(); fn(); } }, t)));\n}\nconst EMOJIS = "\u{1F600} \u{1F602} \u{1F979} \u{1F60D} \u{1F618} \u{1F60E} \u{1F914} \u{1F622} \u{1F621} \u{1F44D} \u{1F44E} \u{1F44F} \u{1F64F} \u{1F4AA} \u{1F525} \u2764\uFE0F \u{1F494} \u{1F389} \u2728 \u{1F339} \u2615 \u{1F355} \u{1F382} \u{1F319} \u2B50 \u2705 \u274C \u{1F634} \u{1F91D} \u{1F440}".split(" ");\nasync function emojiPicker() {\n  const ta = getComposer().ta, grid = h("div", { class: "seg" }, EMOJIS.map((e) => h("button", { style: "flex:none;min-width:44px;font-size:1.3rem", onclick: () => { ta.value += e; ta.dispatchEvent(new Event("input")); } }, e)));\n  const st = h("div", { class: "seg" }); let list = []; try { list = await api("stickers"); } catch {}\n  list.forEach((s) => st.append(h("button", { style: "flex:none;padding:2px", onclick: async () => { closeModal(); try { await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { upload: s.key, sticker: true } }); } catch (e) { fail(e); } } }, h("img", { src: mediaUrl(s.key), alt: "\u0627\u0633\u062A\u06CC\u06A9\u0631", style: "width:64px;height:64px;object-fit:contain" }))));\n  modal("\u0627\u06CC\u0645\u0648\u062C\u06CC \u0648 \u0627\u0633\u062A\u06CC\u06A9\u0631", grid, h("h3", {}, "\u0627\u0633\u062A\u06CC\u06A9\u0631\u0647\u0627\u06CC \u0645\u0646"), st, h("button", { class: "btn ghost block", style: "margin-top:8px", onclick: async () => { const [f] = await pickFile("image/png,image/webp,image/gif,image/jpeg"); if (!f) return; try { const u = await uploadFile(f, f.name); await api("stickers", { method: "POST", body: { upload: u.key } }); closeModal(); emojiPicker(); } catch (e) { fail(e); } } }, "\u0627\u0641\u0632\u0648\u062F\u0646 \u0627\u0633\u062A\u06CC\u06A9\u0631 \u0633\u0641\u0627\u0631\u0634\u06CC"));\n}\nfunction contactDialog() {\n  const q = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u06A9\u0627\u0631\u0628\u0631\u2026" }), list = h("div", {});\n  q.addEventListener("input", async () => { try { const r = q.value.trim().length >= 2 ? await api("users?q=" + encodeURIComponent(q.value.trim())) : []; list.replaceChildren(...r.map((u) => userRow(u, () => { closeModal(); sendText("", { contact: u.username }); }))); } catch {} });\n  modal("\u0627\u0631\u0633\u0627\u0644 \u0645\u062E\u0627\u0637\u0628", q, list);\n}\nfunction pollDialog(quiz) {\n  const q = h("input", { maxlength: 200 }), opts = [h("input", { maxlength: 100 }), h("input", { maxlength: 100 })], box = h("div", {}), multi = h("input", { type: "checkbox" }), right = h("select", {}), er = h("div", { class: "err" });\n  const redraw = () => { box.replaceChildren(...opts.map((o, i) => field("\u06AF\u0632\u06CC\u0646\u0647 " + (i + 1), o))); right.replaceChildren(...opts.map((o, i) => h("option", { value: i }, "\u06AF\u0632\u06CC\u0646\u0647 " + (i + 1)))); };\n  redraw();\n  modal(quiz ? "\u0622\u0632\u0645\u0648\u0646 \u062C\u062F\u06CC\u062F" : "\u0646\u0638\u0631\u0633\u0646\u062C\u06CC \u062C\u062F\u06CC\u062F", field("\u0633\u0624\u0627\u0644", q), box, h("button", { class: "btn ghost sm", onclick: () => { if (opts.length < 10) { opts.push(h("input", { maxlength: 100 })); redraw(); } } }, "+ \u06AF\u0632\u06CC\u0646\u0647"), quiz ? field("\u067E\u0627\u0633\u062E \u0635\u062D\u06CC\u062D", right) : h("label", { class: "row" }, multi, " \u0627\u0646\u062A\u062E\u0627\u0628 \u0686\u0646\u062F\u06AF\u0627\u0646\u0647"), er,\n    h("button", { class: "btn block", onclick: async () => { try { await api(`rooms/${S.room.id}/polls`, { method: "POST", body: { question: q.value, options: opts.map((o) => o.value), multi: multi.checked, quiz: quiz ? Number(right.value) : undefined } }); closeModal(); } catch (e) { er.textContent = e.message; } } }, "\u0627\u0631\u0633\u0627\u0644"));\n}\nfunction scheduleDialog() {\n  const t = getComposer().ta, when = h("input", { type: "datetime-local" }), er = h("div", { class: "err" });\n  modal("\u0627\u0631\u0633\u0627\u0644 \u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC\u200C\u0634\u062F\u0647", h("p", { class: "sub wrap" }, "\u0645\u062A\u0646 \u06A9\u0627\u062F\u0631 \u067E\u06CC\u0627\u0645 \u062F\u0631 \u0632\u0645\u0627\u0646 \u0627\u0646\u062A\u062E\u0627\u0628\u06CC \u0627\u0631\u0633\u0627\u0644 \u0645\u06CC\u200C\u0634\u0648\u062F."), field("\u0632\u0645\u0627\u0646 \u0627\u0631\u0633\u0627\u0644", when), er, h("button", { class: "btn block", onclick: async () => { const ts = new Date(when.value).getTime(); if (!t.value.trim() || !ts || ts < Date.now() + 10000) { er.textContent = "\u0645\u062A\u0646 \u0648 \u0632\u0645\u0627\u0646\u06CC \u062F\u0633\u062A\u200C\u06A9\u0645 \u06F1\u06F0 \u062B\u0627\u0646\u06CC\u0647 \u0628\u0639\u062F \u0644\u0627\u0632\u0645 \u0627\u0633\u062A"; return; } try { await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { text: t.value.trim(), send_at: ts } }); t.value = ""; localStorage.removeItem("bix_draft_" + S.room.id); closeModal(); toast("\u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC \u0634\u062F"); } catch (e) { er.textContent = e.message; } } }, "\u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC"));\n}\nasync function scheduledDialog() { try { const l = await api(`rooms/${S.room.id}/scheduled`); modal("\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC\u200C\u0634\u062F\u0647", ...(l.length ? l.map((m) => h("div", { class: "row" }, h("div", { class: "grow" }, h("div", {}, m.text), h("div", { class: "sub" }, dt(m.scheduled))), h("button", { class: "icon", onclick: async () => { await api("messages/" + m.id, { method: "DELETE" }).catch(fail); scheduledDialog(); } }, "\u0644\u063A\u0648"))) : [h("div", { class: "center" }, "\u067E\u06CC\u0627\u0645 \u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC\u200C\u0634\u062F\u0647\u200C\u0627\u06CC \u0646\u062F\u0627\u0631\u06CC\u062F.")])); } catch (e) { fail(e); } }\n/* ---------- messages ---------- */\nconst ticks = (m, room) => (room.kind === "direct" && room.peer_read_id != null ? (room.peer_read_id >= m.id ? "\u2713\u2713" : "\u2713") : "");\nfunction mediaEl(md) {\n  const u = mediaUrl(md.key);\n  if (md.mime.startsWith("image/")) { if (S.prefs.autodl === false) { const b = h("button", { class: "btn ghost sm", onclick: () => b.replaceWith(h("img", { src: u, alt: md.name })) }, "\u062F\u0627\u0646\u0644\u0648\u062F \u062A\u0635\u0648\u06CC\u0631"); return b; } return h("img", { src: u, alt: md.name, loading: "lazy" }); }\n  if (md.mime.startsWith("audio/")) return h("audio", { src: u, controls: true, preload: "none" });\n  if (md.mime.startsWith("video/")) return h("video", { src: u, controls: true, preload: "metadata" });\n  return h("a", { class: "file", href: u, download: md.name }, "\u{1F4CE} " + md.name);\n}\nfunction pollEl(m) {\n  const p = m.poll, w = h("div", { class: "poll" }, h("b", {}, (p.quiz ? "\u2753 " : "\u{1F4CA} ") + p.question));\n  p.options.forEach((o, i) => { const pct = p.total ? Math.round((o.count / p.total) * 100) : 0, cls = "opt" + (p.mine.includes(i) ? " mine" : "") + (p.correct != null ? (i === p.correct ? " ok" : p.mine.includes(i) ? " no" : "") : ""); w.append(h("button", { class: cls, onclick: (ev) => { ev.stopPropagation(); api(`messages/${m.id}/vote`, { method: "POST", body: { option: i } }).catch(fail); } }, h("i", { style: `width:${pct}%` }), h("span", {}, o.text + (p.mine.length || p.total ? " \u2014 " + o.count : "")))); });\n  w.append(h("div", { class: "sub" }, p.total + " \u0631\u0623\u06CC" + (p.quiz ? " \xB7 \u0622\u0632\u0645\u0648\u0646" : p.multi ? " \xB7 \u0686\u0646\u062F\u06AF\u0632\u06CC\u0646\u0647\u200C\u0627\u06CC" : ""))); return w;\n}\nfunction forwardPicker(m) { modal("\u0627\u0631\u0633\u0627\u0644 \u0628\u0647\u2026", ...S.rooms.filter((r) => r.kind !== "channel" || r.role === "admin").map((r) => h("button", { class: "row", onclick: async () => { try { await api(`messages/${m.id}/forward`, { method: "POST", body: { room_id: r.id } }); closeModal(); toast("\u0627\u0631\u0633\u0627\u0644 \u0634\u062F"); } catch (e) { fail(e); } } }, h("div", { class: "av sm" }, r.kind === "saved" ? "\u2605" : init(r.title)), h("div", {}, r.title)))); }\nfunction reportDialog(kind, target) { const t = h("textarea", { rows: 3, maxlength: 500 }); const close = modal("\u06AF\u0632\u0627\u0631\u0634 \u062A\u062E\u0644\u0641", field("\u062F\u0644\u06CC\u0644 \u06AF\u0632\u0627\u0631\u0634", t), h("button", { class: "btn block", onclick: async () => { try { await api("reports", { method: "POST", body: { kind, target: String(target), reason: t.value } }); close(); toast("\u06AF\u0632\u0627\u0631\u0634 \u062B\u0628\u062A \u0634\u062F"); } catch (e) { fail(e); } } }, "\u062B\u0628\u062A \u06AF\u0632\u0627\u0631\u0634")); }\nfunction commentsDialog(loadUrl, title) {\n  const list = h("div", {}), t = h("input", { placeholder: "\u0646\u0638\u0631 \u0634\u0645\u0627\u2026", maxlength: 1000 }); let parent = null;\n  const load = async () => { try { const cs = await api(loadUrl); const by = {}; cs.forEach((c) => (by[c.parent_id || 0] ??= []).push(c)); const rows = []; const walk = (pid, d) => (by[pid] || []).forEach((c) => { rows.push(h("div", { class: "row", style: `padding-inline-start:${14 + d * 24}px` }, avatar(c, "sm"), h("div", { class: "grow" }, h("div", { class: "sub" }, c.display_name + " \xB7 " + ago(c.created)), h("div", { class: "wrap" }, c.text)), h("button", { class: "icon", onclick: () => { parent = c.id; t.placeholder = "\u067E\u0627\u0633\u062E \u0628\u0647 " + c.display_name; t.focus(); } }, "\u21A9"), c.username === S.me.username || (title && title.own) ? h("button", { class: "icon", onclick: async () => { await api("comments/" + c.id, { method: "DELETE" }).catch(fail); load(); } }, "\u{1F5D1}") : null)); walk(c.id, Math.min(d + 1, 3)); }); walk(0, 0); list.replaceChildren(...(rows.length ? rows : [h("div", { class: "center" }, "\u0647\u0646\u0648\u0632 \u0646\u0638\u0631\u06CC \u0646\u06CC\u0633\u062A.")])); } catch (e) { fail(e); } };\n  const send = async () => { if (!t.value.trim()) return; try { await api(loadUrl, { method: "POST", body: { text: t.value, parent_id: parent } }); t.value = ""; parent = null; t.placeholder = "\u0646\u0638\u0631 \u0634\u0645\u0627\u2026"; load(); } catch (e) { fail(e); } };\n  t.addEventListener("keydown", (e) => e.key === "Enter" && send()); modal("\u0646\u0638\u0631\u0647\u0627", list, h("div", { class: "tools" }, t, h("button", { class: "btn", onclick: send }, "\u0627\u0631\u0633\u0627\u0644"))); load();\n}\nfunction msgEl(m) {\n  const room = S.room, mine = m.sender === S.me.username, ch = room.kind === "channel";\n  const el = h("div", { class: "m" + (mine && !ch ? " me" : "") + (ch ? " wide" : "") + (m.deleted ? " del" : "") + (m.pinned ? " pinned" : ""), onclick: () => { S.sel = S.sel === m.id ? null : m.id; render(); } });\n  if (!mine && room.kind === "group") el.append(h("div", { class: "who" }, m.sender_name));\n  if (m.fwd_from) el.append(h("div", { class: "fwd" }, "\u0647\u062F\u0627\u06CC\u062A\u200C\u0634\u062F\u0647 \u0627\u0632 @" + m.fwd_from));\n  if (m.reply_to) el.append(h("div", { class: "quote" }, m.reply_to.sender + ": " + (m.reply_to.text || "\u067E\u06CC\u0627\u0645 \u062D\u0630\u0641\u200C\u0634\u062F\u0647")));\n  if (m.deleted) el.append("\u0627\u06CC\u0646 \u067E\u06CC\u0627\u0645 \u062D\u0630\u0641 \u0634\u062F");\n  else {\n    if (m.media) { const x = mediaEl(m.media); if (m.extra && m.extra.type === "sticker") x.className = "sticker"; el.append(x); }\n    if (m.extra && m.extra.type === "location") el.append(h("a", { class: "loc", href: `https://www.openstreetmap.org/?mlat=${m.extra.lat}&mlon=${m.extra.lng}#map=16/${m.extra.lat}/${m.extra.lng}`, target: "_blank", rel: "noopener" }, "\u{1F4CD} \u0645\u0648\u0642\u0639\u06CC\u062A \u0645\u06A9\u0627\u0646\u06CC (\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u0646\u0642\u0634\u0647)"));\n    if (m.extra && m.extra.type === "contact") el.append(h("div", {}, "\u{1F464} " + m.extra.display_name + " ", h("button", { class: "btn sm ghost", onclick: (ev) => { ev.stopPropagation(); openRoomByUser(m.extra.username); } }, "\u067E\u06CC\u0627\u0645 @" + m.extra.username)));\n    if (m.poll) el.append(pollEl(m));\n    if (m.text && !m.poll) el.append(h("span", {}, m.text));\n  }\n  const rs = Object.entries(m.reactions); if (rs.length) el.append(h("div", { class: "reacts" }, rs.map(([e, u]) => h("span", {}, e + " " + u.length))));\n  if (ch && !m.deleted) el.append(h("button", { class: "btn sm ghost", style: "margin-top:4px", onclick: (ev) => { ev.stopPropagation(); commentsDialog(`messages/${m.id}/comments`, { own: room.role === "admin" }); } }, "\u{1F4AC} " + m.ncomments + " \u0646\u0638\u0631"));\n  el.append(h("div", { class: "meta" }, h("span", {}, tm(m.created)), m.edited ? h("span", {}, "\u0648\u06CC\u0631\u0627\u06CC\u0634\u200C\u0634\u062F\u0647") : null, mine && !ch ? h("span", {}, ticks(m, room)) : null));\n  const wrap = h("div", { class: "col", style: "flex:none" }, el);\n  if (S.sel === m.id && !m.deleted) {\n    const stop = (fn) => (ev) => { ev.stopPropagation(); S.sel = null; fn(); render(); }, a = h("div", { class: "actions" });\n    ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F62E}", "\u{1F64F}"].forEach((e) => a.append(h("button", { "aria-label": "\u0648\u0627\u06A9\u0646\u0634 " + e, onclick: stop(() => api(`messages/${m.id}/react`, { method: "POST", body: { emoji: e } }).catch(fail)) }, e)));\n    a.append(h("button", { onclick: stop(() => { S.reply = m; S.edit = null; }) }, "\u067E\u0627\u0633\u062E"), h("button", { onclick: stop(() => forwardPicker(m)) }, "\u0647\u062F\u0627\u06CC\u062A"));\n    if (m.text) a.append(h("button", { onclick: stop(() => { (navigator.clipboard ? navigator.clipboard.writeText(m.text) : Promise.reject()).then(() => toast("\u06A9\u067E\u06CC \u0634\u062F"), () => toast("\u06A9\u067E\u06CC \u0645\u0645\u06A9\u0646 \u0646\u06CC\u0633\u062A")); }) }, "\u06A9\u067E\u06CC"));\n    if (!(["group", "channel"].includes(room.kind)) || room.role === "admin") a.append(h("button", { onclick: stop(() => api(`messages/${m.id}/pin`, { method: "POST" }).catch(fail)) }, m.pinned ? "\u0628\u0631\u062F\u0627\u0634\u062A\u0646 \u0633\u0646\u062C\u0627\u0642" : "\u0633\u0646\u062C\u0627\u0642"));\n    if (mine && m.text && !m.poll) a.append(h("button", { onclick: stop(() => { S.edit = m; S.reply = null; composer.ta.value = m.text; }) }, "\u0648\u06CC\u0631\u0627\u06CC\u0634"));\n    if (mine || (["group", "channel"].includes(room.kind) && room.role === "admin")) a.append(h("button", { onclick: stop(() => { if (confirm("\u0627\u06CC\u0646 \u067E\u06CC\u0627\u0645 \u062D\u0630\u0641 \u0634\u0648\u062F\u061F")) api("messages/" + m.id, { method: "DELETE" }).catch(fail); }) }, "\u062D\u0630\u0641"));\n    if (!mine) a.append(h("button", { onclick: stop(() => reportDialog("message", m.id)) }, "\u06AF\u0632\u0627\u0631\u0634"));\n    wrap.append(a);\n  }\n  return wrap;\n}\nfunction roomInfo() {\n  const r = S.room, body = [], admin = r.role === "admin" && ["group", "channel"].includes(r.kind);\n  const tg = (label, key) => h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { S.room = await api("rooms/" + r.id, { method: "PATCH", body: { [key]: !r[key] } }); await loadRooms(); closeModal(); } catch (e) { fail(e); } } }, (r[key] ? "\u0644\u063A\u0648 " : "") + label);\n  if (r.description) body.push(h("p", { class: "wrap" }, r.description));\n  body.push(tg("\u0628\u06CC\u200C\u0635\u062F\u0627 \u06A9\u0631\u062F\u0646", "muted"), tg("\u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC", "archived"));\n  body.push(h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: scheduledDialog }, "\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0632\u0645\u0627\u0646\u200C\u0628\u0646\u062F\u06CC\u200C\u0634\u062F\u0647 \u0645\u0646"));\n  if (S.folders.length) body.push(h("div", { class: "field" }, h("label", {}, "\u0627\u0641\u0632\u0648\u062F\u0646 \u0628\u0647 \u067E\u0648\u0634\u0647"), h("div", { class: "seg" }, S.folders.map((f) => h("button", { "aria-pressed": String(f.rooms.includes(r.id)), onclick: async () => { const rooms = f.rooms.includes(r.id) ? f.rooms.filter((x) => x !== r.id) : [...f.rooms, r.id]; await api("folders/" + f.id, { method: "PATCH", body: { rooms } }).catch(fail); await loadFolders(); closeModal(); render(); } }, f.name)))));\n  if (r.kind !== "saved") body.push(h("div", { class: "field" }, h("label", {}, "\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0646\u0627\u067E\u062F\u06CC\u062F\u0634\u0648\u0646\u062F\u0647"), seg([[0, "\u062E\u0627\u0645\u0648\u0634"], [3600, "\u06F1 \u0633\u0627\u0639\u062A"], [86400, "\u06F1 \u0631\u0648\u0632"], [604800, "\u06F1 \u0647\u0641\u062A\u0647"]], r.ttl, async (v) => { try { S.room = await api("rooms/" + r.id, { method: "PATCH", body: { ttl: v } }); await loadRooms(); closeModal(); roomInfo(); } catch (e) { fail(e); } })));\n  if (r.kind === "direct" && r.peer) body.push(h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { const d = await api(`users/${r.peer}/block`, { method: "POST" }); toast(d.blocked ? "\u06A9\u0627\u0631\u0628\u0631 \u0645\u0633\u062F\u0648\u062F \u0634\u062F" : "\u0645\u0633\u062F\u0648\u062F\u06CC\u062A \u0628\u0631\u062F\u0627\u0634\u062A\u0647 \u0634\u062F"); } catch (e) { fail(e); } } }, "\u0645\u0633\u062F\u0648\u062F / \u0631\u0641\u0639 \u0645\u0633\u062F\u0648\u062F\u06CC\u062A"), h("button", { class: "btn ghost block", onclick: () => reportDialog("user", r.peer) }, "\u06AF\u0632\u0627\u0631\u0634 \u06A9\u0627\u0631\u0628\u0631"));\n  if (["group", "channel"].includes(r.kind)) {\n    if (admin) {\n      const nm = h("input", { value: r.title }), add = h("input", { dir: "ltr", placeholder: "\u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0639\u0636\u0648 \u062C\u062F\u06CC\u062F" });\n      body.push(field("\u0646\u0627\u0645", nm), h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { await api("rooms/" + r.id, { method: "PATCH", body: { title: nm.value } }); await loadRooms(); toast("\u0630\u062E\u06CC\u0631\u0647 \u0634\u062F"); } catch (e) { fail(e); } } }, "\u0630\u062E\u06CC\u0631\u0647 \u0646\u0627\u0645"), field("\u0627\u0641\u0632\u0648\u062F\u0646 \u0639\u0636\u0648", add), h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { await api(`rooms/${r.id}/members`, { method: "POST", body: { username: add.value } }); add.value = ""; await loadRooms(); closeModal(); } catch (e) { fail(e); } } }, "\u0627\u0641\u0632\u0648\u062F\u0646"),\n        h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { const d = await api(`rooms/${r.id}/invite`, { method: "POST" }); const link = location.origin + "/#join=" + d.code; modal("\u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A", h("input", { value: link, dir: "ltr", readonly: true }), h("p", { class: "sub wrap" }, "\u06A9\u062F \u062F\u0639\u0648\u062A: " + d.code), h("button", { class: "btn block", onclick: () => { navigator.clipboard && navigator.clipboard.writeText(link); toast("\u06A9\u067E\u06CC \u0634\u062F"); } }, "\u06A9\u067E\u06CC \u0644\u06CC\u0646\u06A9")); } catch (e) { fail(e); } } }, r.invite ? "\u0633\u0627\u062E\u062A \u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A \u062C\u062F\u06CC\u062F" : "\u0633\u0627\u062E\u062A \u0644\u06CC\u0646\u06A9 \u062F\u0639\u0648\u062A"));\n      if (r.kind === "channel") body.push(h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { const s = await api(`rooms/${r.id}/stats`); modal("\u0622\u0645\u0627\u0631 \u06A9\u0627\u0646\u0627\u0644", h("div", { class: "row" }, "\u0645\u0634\u062A\u0631\u06A9\u06CC\u0646: " + s.subscribers), h("div", { class: "row" }, "\u067E\u0633\u062A\u200C\u0647\u0627: " + s.posts), h("div", { class: "row" }, "\u0648\u0627\u06A9\u0646\u0634\u200C\u0647\u0627: " + s.reactions), h("div", { class: "row" }, "\u0646\u0638\u0631\u0647\u0627: " + s.comments)); } catch (e) { fail(e); } } }, "\u0622\u0645\u0627\u0631 \u06A9\u0627\u0646\u0627\u0644"), h("label", { class: "row" }, h("input", { type: "checkbox", checked: r.is_public, onchange: async (ev) => { try { await api("rooms/" + r.id, { method: "PATCH", body: { public: ev.target.checked } }); await loadRooms(); } catch (e) { fail(e); } } }), " \u06A9\u0627\u0646\u0627\u0644 \u0639\u0645\u0648\u0645\u06CC"));\n    }\n    body.push(h("h3", {}, (r.kind === "channel" ? "\u0645\u0634\u062A\u0631\u06A9\u06CC\u0646: " + r.member_count : "\u0627\u0639\u0636\u0627 (" + r.members.length + ")")), ...(r.kind === "group" ? r.members.map((m) => h("div", { class: "row" }, avatar(m, "sm"), h("div", { class: "grow" }, m.display_name, h("span", { class: "sub" }, " @" + m.username + (m.role === "admin" ? " \xB7 \u0645\u062F\u06CC\u0631" : ""))), r.role === "admin" && m.username !== S.me.username ? h("button", { class: "icon", onclick: async () => { try { await api(`rooms/${r.id}/members/${m.username}`, { method: "DELETE" }); await loadRooms(); closeModal(); } catch (e) { fail(e); } } }, "\u062D\u0630\u0641") : null)) : []));\n    body.push(h("button", { class: "btn danger block", style: "margin-top:10px", onclick: async () => { if (!confirm("\u062E\u0627\u0631\u062C \u0645\u06CC\u200C\u0634\u0648\u06CC\u062F\u061F")) return; try { await api(`rooms/${r.id}/members/${S.me.username}`, { method: "DELETE" }); S.room = null; closeModal(); loadRooms(); } catch (e) { fail(e); } } }, r.kind === "channel" ? "\u062A\u0631\u06A9 \u06A9\u0627\u0646\u0627\u0644" : "\u062E\u0631\u0648\u062C \u0627\u0632 \u06AF\u0631\u0648\u0647"));\n  }\n  modal(r.title, ...body);\n}\nfunction statusLine(r) {\n  const typers = Object.keys(S.typing).filter((k) => k.startsWith(r.id + ":"));\n  if (typers.length) return h("div", { class: "sub" }, "\u062F\u0631 \u062D\u0627\u0644 \u0646\u0648\u0634\u062A\u0646\u2026");\n  if (r.kind === "direct" && S.peer) return h("div", { class: "sub" }, S.peer.online ? [h("span", { class: "dot" }), "\u0622\u0646\u0644\u0627\u06CC\u0646"] : S.peer.last_seen ? "\u0622\u062E\u0631\u06CC\u0646 \u0628\u0627\u0632\u062F\u06CC\u062F " + ago(S.peer.last_seen) : "\u0622\u062E\u0631\u06CC\u0646 \u0628\u0627\u0632\u062F\u06CC\u062F: \u0646\u0627\u0645\u0634\u062E\u0635");\n  if (r.kind === "group") return h("div", { class: "sub" }, r.members.length + " \u0639\u0636\u0648");\n  if (r.kind === "channel") return h("div", { class: "sub" }, r.member_count + " \u0645\u0634\u062A\u0631\u06A9");\n  return null;\n}\nfunction chatView() {\n  const r = S.room, c = getComposer(), had = document.activeElement === c.ta, searching = S.chatQ !== null, list = searching ? S.chatRes : S.msgs, canPost = r.kind !== "channel" || r.role === "admin";\n  const hdr = h("header", { class: "bar" }, h("button", { class: "icon", "aria-label": "\u0628\u0627\u0632\u06AF\u0634\u062A", onclick: () => { S.room = null; S.chatQ = null; render(); } }, "\u2192"), r.kind === "saved" ? h("div", { class: "av sm" }, "\u2605") : avatar({ title: r.title, avatar: r.peer_avatar }, "sm"), h("h1", {}, r.title, statusLine(r)),\n    r.kind === "direct" && r.peer ? [h("button", { class: "icon", "aria-label": "\u062A\u0645\u0627\u0633 \u0635\u0648\u062A\u06CC", onclick: () => startCall(r.peer, "audio") }, "\u{1F4DE}"), h("button", { class: "icon", "aria-label": "\u062A\u0645\u0627\u0633 \u062A\u0635\u0648\u06CC\u0631\u06CC", onclick: () => startCall(r.peer, "video") }, "\u{1F3A5}")] : null,\n    h("button", { class: "icon", "aria-label": "\u062C\u0633\u062A\u062C\u0648 \u062F\u0631 \u06AF\u0641\u062A\u06AF\u0648", onclick: () => { S.chatQ = S.chatQ === null ? "" : null; S.chatRes = []; render(); } }, "\u{1F50D}"), r.kind !== "saved" ? h("button", { class: "icon", "aria-label": "\u0627\u0637\u0644\u0627\u0639\u0627\u062A", onclick: roomInfo }, "\u24D8") : null);\n  const w = h("div", { class: "col" }, hdr);\n  if (searching) { const si = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648 \u062F\u0631 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u2026 (Enter)", value: S.chatQ, id: "chatsearch", dir: "auto" }); si.addEventListener("keydown", (e) => { if (e.key === "Enter") { S.chatQ = si.value; runChatSearch(si.value); } }); w.append(h("div", { class: "tools" }, si)); setTimeout(() => si.focus(), 0); }\n  if (S.pinned.length && !searching) w.append(h("div", { class: "pinbar" }, "\u{1F4CC}", h("span", { class: "grow sub" }, S.pinned[S.pinned.length - 1].text || "\u067E\u06CC\u0648\u0633\u062A")));\n  const box = h("div", { class: "scroll", id: "scroll" }), l = h("div", { class: "msgs" });\n  if (S.hasMore && !searching) l.append(h("button", { class: "btn ghost", onclick: older }, "\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0642\u062F\u06CC\u0645\u06CC\u200C\u062A\u0631"));\n  if (!list.length) l.append(h("div", { class: "center" }, searching ? "\u0646\u062A\u06CC\u062C\u0647\u200C\u0627\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F." : "\u0627\u0648\u0644\u06CC\u0646 \u067E\u06CC\u0627\u0645 \u0631\u0627 \u0628\u0641\u0631\u0633\u062A\u06CC\u062F."));\n  list.forEach((m) => l.append(msgEl(m))); box.append(l); w.append(box);\n  const ctx = S.reply || S.edit;\n  if (ctx) w.append(h("div", { class: "ctx" }, h("span", { class: "grow sub" }, (S.edit ? "\u0648\u06CC\u0631\u0627\u06CC\u0634: " : "\u067E\u0627\u0633\u062E \u0628\u0647 ") + (ctx.text || "\u067E\u06CC\u0648\u0633\u062A")), h("button", { class: "icon", "aria-label": "\u0644\u063A\u0648", onclick: () => { if (S.edit) c.ta.value = ""; S.reply = S.edit = null; render(); } }, "\u2715")));\n  if (canPost) { w.append(c); if (c.dataset.room !== String(r.id)) { c.dataset.room = r.id; c.ta.value = localStorage.getItem("bix_draft_" + r.id) || ""; } }\n  else w.append(h("div", { class: "center sub", style: "padding:12px" }, "\u0641\u0642\u0637 \u0645\u062F\u06CC\u0631\u0627\u0646 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u0646\u062F \u062F\u0631 \u0627\u06CC\u0646 \u06A9\u0627\u0646\u0627\u0644 \u067E\u0633\u062A \u0628\u06AF\u0630\u0627\u0631\u0646\u062F."));\n  return w;\n}\n/* ---------- calls (1:1 WebRTC; signaling via the server, STUN only) ---------- */\nconst ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };\nfunction callUI() {\n  const c = S.call, ov = $("#overlay"); if (!c) { ov.hidden = true; ov.replaceChildren(); return; }\n  ov.hidden = false;\n  const rv = h("video", { autoplay: true, playsinline: true }), lv = h("video", { autoplay: true, playsinline: true, muted: true, class: "me" }); rv.srcObject = c.remote || null; lv.srcObject = c.stream || null; c.rv = rv;\n  const btn = (t, cls, fn, label) => h("button", { class: cls, "aria-label": label, onclick: fn }, t);\n  ov.replaceChildren(h("div", { style: "padding:16px;text-align:center" }, h("b", {}, "@" + c.peer), h("div", { class: "sub" }, { ringing: c.caller ? "\u062F\u0631 \u062D\u0627\u0644 \u0632\u0646\u06AF\u200C\u062E\u0648\u0631\u062F\u0646\u2026" : "\u062A\u0645\u0627\u0633 \u0648\u0631\u0648\u062F\u06CC", connecting: "\u062F\u0631 \u062D\u0627\u0644 \u0627\u062A\u0635\u0627\u0644\u2026", live: "\u0628\u0631\u0642\u0631\u0627\u0631", }[c.state] || "")),\n    h("div", { class: "callvid" }, rv, c.kind === "video" ? lv : null),\n    h("div", { class: "ctrl" }, !c.caller && c.state === "ringing" ? btn("\u2705", "", () => acceptCall(), "\u067E\u0630\u06CC\u0631\u0634") : null, c.state !== "ringing" || c.caller ? btn(c.muted ? "\u{1F507}" : "\u{1F3A4}", c.muted ? "on" : "", () => { c.muted = !c.muted; c.stream && c.stream.getAudioTracks().forEach((t) => (t.enabled = !c.muted)); callUI(); }, "\u0645\u06CC\u06A9\u0631\u0648\u0641\u0648\u0646") : null,\n      c.kind === "video" && c.state !== "ringing" ? btn("\u{1F3A5}", c.camOff ? "on" : "", () => { c.camOff = !c.camOff; c.stream && c.stream.getVideoTracks().forEach((t) => (t.enabled = !c.camOff)); callUI(); }, "\u062F\u0648\u0631\u0628\u06CC\u0646") : null,\n      rv.setSinkId ? btn("\u{1F50A}", "", async () => { try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audiooutput"); if (ds.length) { c.sink = ((c.sink || 0) + 1) % ds.length; await rv.setSinkId(ds[c.sink].deviceId); toast("\u062E\u0631\u0648\u062C\u06CC: " + (ds[c.sink].label || "\u062F\u0633\u062A\u06AF\u0627\u0647 " + (c.sink + 1))); } } catch { toast("\u062A\u063A\u06CC\u06CC\u0631 \u062E\u0631\u0648\u062C\u06CC \u0645\u0645\u06A9\u0646 \u0646\u06CC\u0633\u062A"); } }, "\u0627\u0646\u062A\u062E\u0627\u0628 \u0628\u0644\u0646\u062F\u06AF\u0648") : null, btn("\u{1F4F5}", "end", () => endCall("ended"), "\u0642\u0637\u0639 \u062A\u0645\u0627\u0633"))); \n}\nasync function makePc(c) {\n  c.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: c.kind === "video" });\n  let ice = ICE; try { ice = await api("ice"); } catch {} const pc = new RTCPeerConnection({ iceServers: ice.iceServers }); c.pc = pc; c.relay = !!ice.turn; c.queue = []; c.stream.getTracks().forEach((t) => pc.addTrack(t, c.stream));\n  pc.onicecandidate = (e) => e.candidate && api(`calls/${c.id}/signal`, { method: "POST", body: { data: { ice: e.candidate } } }).catch(() => {});\n  pc.ontrack = (e) => { c.remote = e.streams[0]; if (c.rv) c.rv.srcObject = c.remote; };\n  pc.onconnectionstatechange = () => { if (pc.connectionState === "connected") { c.state = "live"; callUI(); } if (["failed", "disconnected"].includes(pc.connectionState) && S.call === c) setTimeout(() => S.call === c && pc.connectionState !== "connected" && endCall("ended"), 4000); };\n}\nasync function startCall(peer, kind) {\n  if (S.call) return toast("\u062A\u0645\u0627\u0633 \u062F\u06CC\u06AF\u0631\u06CC \u062F\u0631 \u062C\u0631\u06CC\u0627\u0646 \u0627\u0633\u062A");\n  if (!navigator.mediaDevices || !window.RTCPeerConnection) return toast("\u0645\u0631\u0648\u0631\u06AF\u0631 \u0634\u0645\u0627 \u0627\u0632 \u062A\u0645\u0627\u0633 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0646\u0645\u06CC\u200C\u06A9\u0646\u062F");\n  try { const r = await api("calls", { method: "POST", body: { to: peer, kind } }); S.call = { id: r.id, peer, kind, caller: true, state: "ringing" }; await makePc(S.call); callUI(); S.call.timer = setTimeout(() => S.call && S.call.state === "ringing" && endCall("missed"), 40000); } catch (e) { S.call = null; callUI(); fail(e); }\n}\nfunction incomingCall(c) { if (S.call || !S.prefs.ncall) { api(`calls/${c.id}/status`, { method: "POST", body: { status: "declined" } }).catch(() => {}); return; } S.call = { id: c.id, peer: c.from, kind: c.kind, caller: false, state: "ringing" }; notifySound(); desktopNotify("\u062A\u0645\u0627\u0633 \u0648\u0631\u0648\u062F\u06CC", "@" + c.from, "call"); callUI(); }\nasync function acceptCall() { const c = S.call; try { await makePc(c); c.state = "connecting"; callUI(); await api(`calls/${c.id}/status`, { method: "POST", body: { status: "accepted" } }); } catch (e) { fail(e); endCall("declined"); } }\nasync function callStatus(e) {\n  const c = S.call; if (!c || c.id !== e.call_id) return;\n  if (e.status === "accepted" && c.caller) { c.state = "connecting"; clearTimeout(c.timer); callUI(); const offer = await c.pc.createOffer(); await c.pc.setLocalDescription(offer); api(`calls/${c.id}/signal`, { method: "POST", body: { data: { sdp: c.pc.localDescription } } }).catch(fail); }\n  else if (["ended", "declined", "missed"].includes(e.status)) { toast(e.status === "declined" ? "\u062A\u0645\u0627\u0633 \u0631\u062F \u0634\u062F" : "\u062A\u0645\u0627\u0633 \u067E\u0627\u06CC\u0627\u0646 \u06CC\u0627\u0641\u062A"); cleanupCall(); }\n}\nasync function callSignal(e) {\n  const c = S.call; if (!c || c.id !== e.call_id || !c.pc) return; const d = e.data || {};\n  try {\n    if (d.sdp) { await c.pc.setRemoteDescription(d.sdp); for (const x of c.queue.splice(0)) await c.pc.addIceCandidate(x); if (d.sdp.type === "offer") { const ans = await c.pc.createAnswer(); await c.pc.setLocalDescription(ans); api(`calls/${c.id}/signal`, { method: "POST", body: { data: { sdp: c.pc.localDescription } } }).catch(fail); } }\n    else if (d.ice) { if (c.pc.remoteDescription) await c.pc.addIceCandidate(d.ice); else c.queue.push(d.ice); }\n  } catch (x) { console.error(x); }\n}\nfunction cleanupCall() { const c = S.call; if (!c) return; clearTimeout(c.timer); if (c.stream) c.stream.getTracks().forEach((t) => t.stop()); if (c.pc) c.pc.close(); S.call = null; callUI(); }\nfunction endCall(status) { const c = S.call; if (!c) return; api(`calls/${c.id}/status`, { method: "POST", body: { status } }).catch(() => {}); cleanupCall(); }\n\n/* ---------- social tab ---------- */\nconst SUBS = [["home", "\u062E\u0627\u0646\u0647"], ["explore", "\u0627\u06A9\u062A\u0634\u0627\u0641"], ["reels", "\u0631\u06CC\u0644\u0632"], ["me", "\u067E\u0631\u0648\u0641\u0627\u06CC\u0644"]];\nasync function loadFeed(reset) {\n  const so = S.soc; if (so.loading) return; so.loading = true; if (reset) so.feedType = "home";\n  try { const q = new URLSearchParams({ type: so.sub === "reels" ? "reels" : so.feedType || "home" }); if (!reset && so.next) for (const [k, v] of Object.entries(so.next)) q.set(k, v);\n    const r = await api("feed?" + q); const mine = so.sub === "reels" ? "reels" : "feed"; so[mine] = reset ? r.items : [...(so[mine] || []), ...r.items]; so.next = r.next;\n    if (so.sub !== "reels" && reset && !r.items.length && so.feedType !== "recommended") { so.feedType = "recommended"; so.loading = false; return loadFeed(true); }\n  } catch (e) { fail(e); } so.loading = false; render();\n}\nasync function loadStories() { try { S.soc.stories = await api("stories"); } catch {} render(); }\nasync function loadNotifCount() { try { S.soc.notif = (await api("notifications")).unread; } catch {} render(); }\nfunction socialInit() { if (S.soc.ready) return; S.soc.ready = true; loadStories(); loadNotifCount(); loadFeed(true); }\nfunction openTag(tag) { closeModal(); S.soc.sub = "explore"; S.soc.tag = tag; api("tags/" + encodeURIComponent(tag) + "/posts").then((r) => { S.soc.tagPosts = r.items; render(); }).catch(fail); render(); }\nfunction openProfile(username) { closeModal(); S.tab = "social"; S.soc.sub = "me"; S.soc.profile = username; S.soc.pdata = null; api("users/" + encodeURIComponent(username)).then(async (p) => { S.soc.pdata = p; S.soc.pposts = []; S.soc.preels = []; S.soc.phl = []; render(); const [a, b, c] = await Promise.all([api(`users/${username}/posts`).catch(() => ({ items: [] })), api(`users/${username}/posts?kind=reel`).catch(() => ({ items: [] })), api(`users/${username}/highlights`).catch(() => [])]); S.soc.pposts = a.items; S.soc.preels = b.items; S.soc.phl = c; if (p.relation === "self") S.soc.bm = (await api("bookmarks").catch(() => ({ items: [] }))).items; render(); }).catch(fail); render(); }\nfunction postMedia(m) { const u = mediaUrl(m.key); return m.mime.startsWith("video/") ? h("video", { src: u, controls: true, preload: "metadata", playsinline: true }) : h("img", { src: u, alt: "", loading: "lazy" }); }\nfunction sharePost(p) { modal("\u0627\u0634\u062A\u0631\u0627\u06A9\u200C\u06AF\u0630\u0627\u0631\u06CC \u067E\u0633\u062A", ...S.rooms.filter((r) => r.kind !== "channel" || r.role === "admin").map((r) => h("button", { class: "row", onclick: async () => { try { await api(`rooms/${r.id}/messages`, { method: "POST", body: { text: `\u{1F4F7} \u067E\u0633\u062A @${p.user.username}: ${p.caption.slice(0, 80)}\\n${location.origin}/#post=${p.id}` } }); closeModal(); toast("\u0627\u0631\u0633\u0627\u0644 \u0634\u062F"); } catch (e) { fail(e); } } }, h("div", { class: "av sm" }, r.kind === "saved" ? "\u2605" : init(r.title)), h("div", {}, r.title)))); }\nfunction postEl(p, refresh) {\n  const upd = (np) => { for (const k of ["feed", "reels", "pposts", "bm", "tagPosts"]) { const a = S.soc[k]; if (a) { const i = a.findIndex((x) => x.id === p.id); if (i > -1) a[i] = np; } } render(); };\n  const mine = p.user.username === S.me.username;\n  const car = h("div", { class: "carousel" }, p.media.map(postMedia));\n  return h("article", { class: "post" }, h("div", { class: "hd" }, h("button", { onclick: () => openProfile(p.user.username) }, avatar(p.user, "sm")), h("div", { class: "grow" }, h("b", {}, p.user.display_name), h("div", { class: "sub" }, ago(p.created))),\n    h("button", { class: "icon", "aria-label": "\u06AF\u0632\u06CC\u0646\u0647\u200C\u0647\u0627", onclick: () => modal("\u06AF\u0632\u06CC\u0646\u0647\u200C\u0647\u0627\u06CC \u067E\u0633\u062A", ...(mine ? [h("button", { class: "row", onclick: () => { closeModal(); const t = h("textarea", { rows: 4, maxlength: 2200 }, ""); t.value = p.caption; modal("\u0648\u06CC\u0631\u0627\u06CC\u0634 \u062A\u0648\u0636\u06CC\u062D", t, h("button", { class: "btn block", style: "margin-top:8px", onclick: async () => { try { upd(await api("posts/" + p.id, { method: "PATCH", body: { caption: t.value } })); closeModal(); } catch (e) { fail(e); } } }, "\u0630\u062E\u06CC\u0631\u0647")); } }, "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u062A\u0648\u0636\u06CC\u062D"), h("button", { class: "row", onclick: async () => { if (!confirm("\u067E\u0633\u062A \u062D\u0630\u0641 \u0634\u0648\u062F\u061F")) return; try { await api("posts/" + p.id, { method: "DELETE" }); for (const k of ["feed", "reels", "pposts", "bm", "tagPosts", "preels"]) if (S.soc[k]) S.soc[k] = S.soc[k].filter((x) => x.id !== p.id); closeModal(); render(); } catch (e) { fail(e); } } }, "\u062D\u0630\u0641 \u067E\u0633\u062A")] : [h("button", { class: "row", onclick: () => { closeModal(); reportDialog("post", p.id); } }, "\u06AF\u0632\u0627\u0631\u0634 \u067E\u0633\u062A")])) }, "\u22EF")),\n    car, h("div", { class: "acts" }, h("button", { "aria-label": "\u067E\u0633\u0646\u062F\u06CC\u062F\u0646", onclick: () => api(`posts/${p.id}/like`, { method: "POST" }).then(upd).catch(fail) }, p.liked ? "\u2764\uFE0F" : "\u{1F90D}"), h("button", { "aria-label": "\u0646\u0638\u0631", onclick: () => commentsDialog(`posts/${p.id}/comments`, { own: mine }) }, "\u{1F4AC}"), h("button", { "aria-label": "\u0627\u0631\u0633\u0627\u0644", onclick: () => sharePost(p) }, "\u{1F4E4}"), h("span", { class: "grow" }), h("button", { "aria-label": "\u0630\u062E\u06CC\u0631\u0647", onclick: () => api(`posts/${p.id}/bookmark`, { method: "POST" }).then(upd).catch(fail) }, p.bookmarked ? "\u{1F516}" : "\u{1F4D1}")),\n    h("div", { class: "cap" }, h("b", {}, p.likes + " \u067E\u0633\u0646\u062F \xB7 " + p.comments + " \u0646\u0638\u0631")), p.caption ? h("div", { class: "cap wrap" }, h("b", {}, p.user.username + " "), tagText(p.caption, openTag)) : null);\n}\nfunction followBtn(u, after) { const label = { none: "\u062F\u0646\u0628\u0627\u0644 \u06A9\u0631\u062F\u0646", following: "\u062F\u0646\u0628\u0627\u0644 \u0645\u06CC\u200C\u06A9\u0646\u06CC\u062F", requested: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u062F\u0627\u062F\u0647\u200C\u0634\u062F", self: "" }; const b = h("button", { class: "btn sm" + (u.relation === "none" ? "" : " ghost"), onclick: async () => { try { const r = await api(`users/${u.username}/follow`, { method: "POST" }); u.relation = r.relation; b.textContent = label[r.relation]; b.className = "btn sm" + (r.relation === "none" ? "" : " ghost"); after && after(); } catch (e) { fail(e); } } }, label[u.relation || "none"]); return b; }\n/* stories */\nfunction storyViewer(groups, gi) {\n  const ov = $("#overlay"); let si = 0, timer = null, vid = null; const g = groups[gi]; if (!g) { ov.hidden = true; ov.replaceChildren(); loadStories(); return; }\n  const next = () => { clearTimeout(timer); if (si + 1 < g.stories.length) { si++; show(); } else storyViewer(groups, gi + 1); }, prev = () => { clearTimeout(timer); if (si > 0) si--; show(); }, close = () => { clearTimeout(timer); ov.hidden = true; ov.replaceChildren(); loadStories(); };\n  function show() {\n    const s = g.stories[si]; ov.hidden = false; api(`stories/${s.id}/view`, { method: "POST" }).catch(() => {});\n    const body = h("div", { style: `flex:1;display:flex;align-items:center;justify-content:center;background:${s.kind === "text" ? s.bg : "#000"};position:relative;min-height:0` });\n    if (s.kind === "text") body.append(h("div", { style: "font-size:1.6rem;padding:24px;text-align:center;white-space:pre-wrap" }, s.text));\n    else if (s.kind === "image") body.append(h("img", { src: mediaUrl(s.media.key), alt: "", style: "max-width:100%;max-height:100%" }));\n    else { vid = h("video", { src: mediaUrl(s.media.key), autoplay: true, playsinline: true, style: "max-width:100%;max-height:100%" }); vid.addEventListener("ended", next); body.append(vid); }\n    body.append(h("button", { "aria-label": "\u0642\u0628\u0644\u06CC", style: "position:absolute;inset:0 50% 0 0;opacity:0", onclick: prev }), h("button", { "aria-label": "\u0628\u0639\u062F\u06CC", style: "position:absolute;inset:0 0 0 50%;opacity:0", onclick: next }));\n    if (s.kind === "image" || s.kind === "text") { clearTimeout(timer); timer = setTimeout(next, 6000); }\n    const reply = h("input", { placeholder: "\u067E\u0627\u0633\u062E \u0628\u0647 \u0627\u0633\u062A\u0648\u0631\u06CC\u2026", style: "color:#111" }), send = async (t) => { if (!t.trim()) return; try { await api(`stories/${s.id}/reply`, { method: "POST", body: { text: t } }); toast("\u0627\u0631\u0633\u0627\u0644 \u0634\u062F"); reply.value = ""; } catch (e) { fail(e); } };\n    reply.addEventListener("keydown", (e) => e.key === "Enter" && send(reply.value));\n    ov.replaceChildren(h("div", { class: "prog" }, g.stories.map((_, i) => h("i", {}, h("b", { style: i < si ? "inset:0" : i === si ? "inset:0" : "" })))), h("div", { class: "tools" }, avatar(g.user, "sm"), h("b", { class: "grow" }, g.user.display_name + (s.close_friends ? " \u{1F49A}" : "")), h("span", { class: "sub" }, ago(s.created)), g.self ? h("button", { class: "icon", style: "color:#fff", onclick: () => { clearTimeout(timer); vid && vid.pause(); api(`stories/${s.id}/viewers`).then((v) => modal("\u0628\u06CC\u0646\u0646\u062F\u06AF\u0627\u0646 (" + v.length + ")", ...(v.length ? v.map((u) => userRow(u, () => {})) : [h("div", { class: "center" }, "\u0647\u0646\u0648\u0632 \u06A9\u0633\u06CC \u0646\u062F\u06CC\u062F\u0647 \u0627\u0633\u062A.")]), h("button", { class: "btn ghost block", style: "margin-top:8px", onclick: async () => { const t = prompt("\u0639\u0646\u0648\u0627\u0646 \u0647\u0627\u06CC\u0644\u0627\u06CC\u062A:"); if (t) { await api(`stories/${s.id}/highlight`, { method: "POST", body: { title: t } }).catch(fail); toast("\u0628\u0647 \u0647\u0627\u06CC\u0644\u0627\u06CC\u062A\u200C\u0647\u0627 \u0627\u0636\u0627\u0641\u0647 \u0634\u062F"); } } }, "\u0627\u0641\u0632\u0648\u062F\u0646 \u0628\u0647 \u0647\u0627\u06CC\u0644\u0627\u06CC\u062A"), h("button", { class: "btn danger block", style: "margin-top:8px", onclick: async () => { await api("stories/" + s.id, { method: "DELETE" }).catch(fail); closeModal(); close(); } }, "\u062D\u0630\u0641 \u0627\u0633\u062A\u0648\u0631\u06CC"))).catch(fail); } }, "\u{1F441} " + (s.views ?? 0)) : null, h("button", { class: "icon", style: "color:#fff", "aria-label": "\u0628\u0633\u062A\u0646", onclick: close }, "\u2715")), body,\n      !g.self ? h("div", { class: "tools", style: "background:#111" }, reply, ["\u2764\uFE0F", "\u{1F602}", "\u{1F62E}"].map((e) => h("button", { class: "icon", onclick: () => send(e) }, e))) : null);\n  }\n  show();\n}\nfunction createDialog() {\n  const items = [["\u{1F4F7} \u067E\u0633\u062A \u062C\u062F\u06CC\u062F", () => composePost("post")], ["\u{1F3AC} \u0631\u06CC\u0644\u0632 \u062C\u062F\u06CC\u062F", () => composePost("reel")], ["\u2B55 \u0627\u0633\u062A\u0648\u0631\u06CC \u0645\u062A\u0646\u06CC", () => composeStory("text")], ["\u{1F5BC} \u0627\u0633\u062A\u0648\u0631\u06CC \u062A\u0635\u0648\u06CC\u0631/\u0648\u06CC\u062F\u06CC\u0648", () => composeStory("media")]];\n  modal("\u0627\u06CC\u062C\u0627\u062F", ...items.map(([t, fn]) => h("button", { class: "row", onclick: () => { closeModal(); fn(); } }, t)));\n}\nasync function composePost(kind) {\n  const files = await pickFile(kind === "reel" ? "video/mp4,video/webm" : "image/*,video/mp4,video/webm", kind !== "reel"); if (!files.length) return;\n  const cap = h("textarea", { rows: 3, maxlength: 2200, placeholder: "\u062A\u0648\u0636\u06CC\u062D\u2026 (\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F #\u0647\u0634\u062A\u06AF \u0648 @\u0646\u0627\u0645\u200C\u06A9\u0627\u0631\u0628\u0631\u06CC \u0628\u0646\u0648\u06CC\u0633\u06CC\u062F)" }), er = h("div", { class: "err" });\n  const close = modal(kind === "reel" ? "\u0631\u06CC\u0644\u0632 \u062C\u062F\u06CC\u062F" : "\u067E\u0633\u062A \u062C\u062F\u06CC\u062F", h("p", { class: "sub" }, files.length + " \u0641\u0627\u06CC\u0644 \u0627\u0646\u062A\u062E\u0627\u0628 \u0634\u062F"), cap, er, h("button", { class: "btn block", style: "margin-top:8px", onclick: async (ev) => { ev.target.disabled = true; try { const keys = []; for (const f of files.slice(0, 10)) keys.push((await uploadFile(f, f.name)).key); await api("posts", { method: "POST", body: { caption: cap.value, media: keys, kind } }); close(); S.soc.sub = kind === "reel" ? "reels" : "home"; S.soc.next = null; loadFeed(true); toast("\u0645\u0646\u062A\u0634\u0631 \u0634\u062F"); } catch (e) { er.textContent = e.message; ev.target.disabled = false; } } }, "\u0627\u0646\u062A\u0634\u0627\u0631"));\n}\nasync function composeStory(mode) {\n  let file = null; if (mode === "media") { [file] = await pickFile("image/*,video/mp4,video/webm"); if (!file) return; }\n  const txt = h("textarea", { rows: 4, maxlength: 300, placeholder: "\u0645\u062A\u0646 \u0627\u0633\u062A\u0648\u0631\u06CC\u2026" }), bg = h("input", { type: "color", value: "#2a3fa8" }), cf = h("input", { type: "checkbox" }), er = h("div", { class: "err" });\n  const close = modal("\u0627\u0633\u062A\u0648\u0631\u06CC \u062C\u062F\u06CC\u062F", mode === "text" ? [txt, field("\u0631\u0646\u06AF \u067E\u0633\u200C\u0632\u0645\u06CC\u0646\u0647", bg)] : h("p", { class: "sub" }, file.name), h("label", { class: "row" }, cf, " \u0641\u0642\u0637 \u062F\u0648\u0633\u062A\u0627\u0646 \u0646\u0632\u062F\u06CC\u06A9 \u{1F49A}"), er, h("button", { class: "btn block", onclick: async (ev) => { ev.target.disabled = true; try { const body = { close_friends: cf.checked }; if (mode === "text") Object.assign(body, { kind: "text", text: txt.value, bg: bg.value }); else { const u = await uploadFile(file, file.name); Object.assign(body, { kind: file.type.startsWith("video/") ? "video" : "image", upload: u.key }); } await api("stories", { method: "POST", body }); close(); loadStories(); toast("\u0627\u0633\u062A\u0648\u0631\u06CC \u0645\u0646\u062A\u0634\u0631 \u0634\u062F"); } catch (e) { er.textContent = e.message; ev.target.disabled = false; } } }, "\u0627\u0646\u062A\u0634\u0627\u0631"));\n}\nasync function notifDialog() {\n  try { const r = await api("notifications"); S.soc.notif = 0; api("notifications/read", { method: "POST" }).catch(() => {}); const txt = { like: "\u067E\u0633\u062A \u0634\u0645\u0627 \u0631\u0627 \u067E\u0633\u0646\u062F\u06CC\u062F", comment: "\u0628\u0631\u0627\u06CC \u067E\u0633\u062A \u0634\u0645\u0627 \u0646\u0638\u0631 \u06AF\u0630\u0627\u0634\u062A", reply: "\u0628\u0647 \u0646\u0638\u0631 \u0634\u0645\u0627 \u067E\u0627\u0633\u062E \u062F\u0627\u062F", follow: "\u0634\u0645\u0627 \u0631\u0627 \u062F\u0646\u0628\u0627\u0644 \u06A9\u0631\u062F", follow_request: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0631\u062F\u0646 \u062F\u0627\u062F", follow_accepted: "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0634\u0645\u0627 \u0631\u0627 \u067E\u0630\u06CC\u0631\u0641\u062A", mention: "\u0634\u0645\u0627 \u0631\u0627 \u0645\u0646\u0634\u0646 \u06A9\u0631\u062F" };\n    modal("\u0627\u0639\u0644\u0627\u0646\u200C\u0647\u0627", ...(r.items.length ? r.items.map((n) => h("button", { class: "row", onclick: () => n.actor && openProfile(n.actor.username) }, n.actor ? avatar(n.actor, "sm") : null, h("div", { class: "grow wrap" }, h("b", {}, n.actor ? n.actor.display_name : "\u06A9\u0627\u0631\u0628\u0631"), " " + (txt[n.kind] || n.kind), h("div", { class: "sub" }, ago(n.created))))) : [h("div", { class: "center" }, "\u0627\u0639\u0644\u0627\u0646\u06CC \u0646\u062F\u0627\u0631\u06CC\u062F.")])); render(); } catch (e) { fail(e); }\n}\nfunction exploreView() {\n  const so = S.soc, q = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u06A9\u0627\u0631\u0628\u0631 \u06CC\u0627 #\u0647\u0634\u062A\u06AF\u2026", id: "exq", value: so.eq || "" }), box = h("div", { class: "scroll" });\n  q.addEventListener("input", async () => { so.eq = q.value; if (q.value.replace(/^#/, "").trim().length < 2) { so.sr = null; return render(false, "exq"); } try { so.sr = await api("explore/search?q=" + encodeURIComponent(q.value.trim())); } catch {} render(false, "exq"); });\n  if (so.tag) { box.append(h("div", { class: "tools" }, h("b", { class: "grow" }, "#" + so.tag), h("button", { class: "btn ghost sm", onclick: () => { so.tag = null; render(); } }, "\u0628\u0627\u0632\u06AF\u0634\u062A")), ...(so.tagPosts || []).map((p) => postEl(p))); return wrapSub(box, q); }\n  if (so.sr) { box.append(...so.sr.users.map((u) => userRow(u, () => openProfile(u.username))), h("div", { class: "chips" }, so.sr.tags.map((t) => h("button", { class: "chip", onclick: () => openTag(t.tag) }, "#" + t.tag + " (" + t.n + ")")))); if (!so.sr.users.length && !so.sr.tags.length) box.append(h("div", { class: "center" }, "\u0646\u062A\u06CC\u062C\u0647\u200C\u0627\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.")); return wrapSub(box, q); }\n  if (!so.ex) { api("explore").then((r) => { so.ex = r; render(); }).catch(fail); box.append(h("div", { class: "spin" })); return wrapSub(box, q); }\n  const e = so.ex; box.append(h("div", { class: "chips" }, e.hashtags.map((t) => h("button", { class: "chip", onclick: () => openTag(t.tag) }, "#" + t.tag))));\n  if (e.recommended.length) box.append(h("h3", { style: "padding:0 12px" }, "\u062D\u0633\u0627\u0628\u200C\u0647\u0627\u06CC \u067E\u06CC\u0634\u0646\u0647\u0627\u062F\u06CC"), ...e.recommended.map((u) => { const x = { ...u, relation: "none" }; return h("div", { class: "row" }, h("button", { onclick: () => openProfile(u.username) }, avatar(u, "sm")), h("div", { class: "grow" }, h("div", {}, u.display_name), h("div", { class: "sub" }, u.followers + " \u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0646\u0646\u062F\u0647")), followBtn(x)); }));\n  box.append(h("h3", { style: "padding:0 12px" }, "\u067E\u0631\u0628\u0627\u0632\u062F\u06CC\u062F\u0647\u0627"), h("div", { class: "grid" }, e.trending.map((p) => h("button", { onclick: () => modal("\u067E\u0633\u062A", postEl(p)) }, p.media[0].mime.startsWith("video/") ? h("video", { src: mediaUrl(p.media[0].key), muted: true }) : h("img", { src: mediaUrl(p.media[0].key), alt: "", loading: "lazy" })))));\n  if (e.videos.length) box.append(h("h3", { style: "padding:0 12px" }, "\u0648\u06CC\u062F\u06CC\u0648\u0647\u0627\u06CC \u0645\u062D\u0628\u0648\u0628"), h("div", { class: "grid" }, e.videos.map((p) => h("button", { onclick: () => modal("\u0631\u06CC\u0644\u0632", postEl(p)) }, h("video", { src: mediaUrl(p.media[0].key), muted: true })))));\n  if (!e.trending.length && !e.videos.length && !e.recommended.length) box.append(h("div", { class: "center" }, "\u0647\u0646\u0648\u0632 \u0645\u062D\u062A\u0648\u0627\u06CC\u06CC \u0628\u0631\u0627\u06CC \u06A9\u0634\u0641 \u0646\u06CC\u0633\u062A."));\n  return wrapSub(box, q);\n}\nconst wrapSub = (box, top) => h("div", { class: "col" }, h("div", { class: "tools" }, top), box);\nfunction reelsView() {\n  const so = S.soc, box = h("div", { class: "reels" }); if (!so.reels) { loadFeed(true); return h("div", { class: "spin" }); }\n  if (!so.reels.length) return h("div", { class: "center" }, "\u0647\u0646\u0648\u0632 \u0631\u06CC\u0644\u0632\u06CC \u0646\u06CC\u0633\u062A. \u0627\u0648\u0644\u06CC\u0646 \u0631\u06CC\u0644\u0632 \u0631\u0627 \u0634\u0645\u0627 \u0628\u0633\u0627\u0632\u06CC\u062F!");\n  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target.querySelector("video"); if (!v) return; if (e.isIntersecting) { v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.7 });\n  so.reels.forEach((p, i) => { const v = h("video", { src: mediaUrl(p.media[0].key), loop: true, playsinline: true, preload: "metadata" }), el = h("div", { class: "reel" }, v, h("div", { class: "info" }, h("b", { onclick: () => openProfile(p.user.username) }, "@" + p.user.username), h("div", { class: "wrap" }, tagText(p.caption, openTag))),\n    h("div", { class: "side" }, h("button", { "aria-label": "\u067E\u0633\u0646\u062F\u06CC\u062F\u0646", onclick: () => api(`posts/${p.id}/like`, { method: "POST" }).then((np) => { so.reels[i] = np; render(); }).catch(fail) }, p.liked ? "\u2764\uFE0F" : "\u{1F90D}"), h("small", {}, p.likes), h("button", { "aria-label": "\u0646\u0638\u0631", onclick: () => commentsDialog(`posts/${p.id}/comments`, { own: false }) }, "\u{1F4AC}"), h("small", {}, p.comments), h("button", { "aria-label": "\u0627\u0631\u0633\u0627\u0644", onclick: () => sharePost(p) }, "\u{1F4E4}"), h("button", { "aria-label": "\u0630\u062E\u06CC\u0631\u0647", onclick: () => api(`posts/${p.id}/bookmark`, { method: "POST" }).then((np) => { so.reels[i] = np; render(); }).catch(fail) }, p.bookmarked ? "\u{1F516}" : "\u{1F4D1}"), h("button", { "aria-label": "\u0635\u062F\u0627", onclick: () => { v.muted = !v.muted; } }, "\u{1F50A}"))); v.muted = true; box.append(el); setTimeout(() => io.observe(el), 0); });\n  if (so.next) box.addEventListener("scroll", () => { if (box.scrollTop + box.clientHeight * 2 > box.scrollHeight && !so.loading) loadFeed(false); });\n  return box;\n}\nfunction profileView() {\n  const so = S.soc, un = so.profile || S.me.username; if (!so.pdata || so.pdata.username !== un) { openProfile(un); return h("div", { class: "spin" }); }\n  const p = so.pdata, self = p.relation === "self", tab = so.ptab || "posts", box = h("div", { class: "scroll" });\n  box.append(h("div", { class: "pf" }, avatar(p, "lg"), h("div", { class: "grow" }, h("b", {}, p.display_name), h("div", { class: "sub ltr" }, "@" + p.username + (p.private ? " \u{1F512}" : "")), h("div", { class: "n" }, [["posts", "\u067E\u0633\u062A"], ["followers", "\u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0646\u0646\u062F\u0647"], ["following", "\u062F\u0646\u0628\u0627\u0644\u200C\u0634\u0648\u0646\u062F\u0647"]].map(([k, l]) => h("button", { onclick: () => { if (k !== "posts") api(`users/${un}/${k}`).then((r) => modal(l, ...(r.length ? r.map((u) => userRow(u, () => openProfile(u.username))) : [h("div", { class: "center" }, "\u062E\u0627\u0644\u06CC \u0627\u0633\u062A")]))).catch(fail); } }, h("b", {}, p[k]), l))))),\n    p.bio ? h("div", { class: "cap wrap" }, p.bio) : null, p.website ? h("div", { class: "cap" }, h("a", { href: p.website, target: "_blank", rel: "noopener noreferrer nofollow" }, p.website)) : null,\n    h("div", { class: "tools" }, self ? [h("button", { class: "btn ghost sm grow", onclick: () => { S.tab = "settings"; render(); } }, "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u067E\u0631\u0648\u0641\u0627\u06CC\u0644"), h("button", { class: "btn ghost sm", onclick: async () => { try { const r = await api("follow-requests"); modal("\u062F\u0631\u062E\u0648\u0627\u0633\u062A\u200C\u0647\u0627\u06CC \u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0631\u062F\u0646", ...(r.length ? r.map((u) => h("div", { class: "row" }, avatar(u, "sm"), h("div", { class: "grow" }, u.display_name), h("button", { class: "btn sm", onclick: async () => { await api(`follow-requests/${u.username}/accept`, { method: "POST" }).catch(fail); closeModal(); } }, "\u0642\u0628\u0648\u0644"), h("button", { class: "btn sm ghost", onclick: async () => { await api(`follow-requests/${u.username}/decline`, { method: "POST" }).catch(fail); closeModal(); } }, "\u0631\u062F"))) : [h("div", { class: "center" }, "\u062F\u0631\u062E\u0648\u0627\u0633\u062A\u06CC \u0646\u06CC\u0633\u062A")])); } catch (e) { fail(e); } } }, "\u062F\u0631\u062E\u0648\u0627\u0633\u062A\u200C\u0647\u0627")] : [followBtn(p, () => openProfile(un)), h("button", { class: "btn ghost sm", onclick: () => openRoomByUser(un) }, "\u067E\u06CC\u0627\u0645")]));\n  if (so.phl && so.phl.length) box.append(h("div", { class: "stories" }, so.phl.map((hl) => h("button", { class: "story", onclick: () => storyViewer([{ user: p, self: false, stories: hl.stories }], 0) }, h("div", { class: "ring" }, h("div", { class: "av" }, "\u2605")), hl.title))));\n  const tabs = [["posts", "\u067E\u0633\u062A\u200C\u0647\u0627"], ["reels", "\u0631\u06CC\u0644\u0632"], ...(self ? [["saved", "\u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647"]] : [])];\n  box.append(h("div", { class: "chips" }, tabs.map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(tab === k), onclick: () => { so.ptab = k; render(); } }, l))));\n  const items = tab === "posts" ? so.pposts : tab === "reels" ? so.preels : so.bm; if (!p.can_view) box.append(h("div", { class: "center" }, "\u{1F512} \u0627\u06CC\u0646 \u062D\u0633\u0627\u0628 \u062E\u0635\u0648\u0635\u06CC \u0627\u0633\u062A. \u0628\u0631\u0627\u06CC \u062F\u06CC\u062F\u0646 \u067E\u0633\u062A\u200C\u0647\u0627 \u062F\u0646\u0628\u0627\u0644\u0634 \u06A9\u0646\u06CC\u062F."));\n  else if (!items) box.append(h("div", { class: "spin" })); else if (!items.length) box.append(h("div", { class: "center" }, "\u0686\u06CC\u0632\u06CC \u0628\u0631\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634 \u0646\u06CC\u0633\u062A."));\n  else box.append(h("div", { class: "grid" }, items.map((x) => h("button", { onclick: () => modal("\u067E\u0633\u062A", postEl(x)) }, x.media[0].mime.startsWith("video/") ? h("video", { src: mediaUrl(x.media[0].key), muted: true }) : h("img", { src: mediaUrl(x.media[0].key), alt: "", loading: "lazy" })))));\n  return h("div", { class: "col" }, so.profile && so.profile !== S.me.username ? h("header", { class: "bar" }, h("button", { class: "icon", onclick: () => { so.profile = null; so.pdata = null; render(); } }, "\u2192"), h("h1", {}, "@" + un)) : null, box);\n}\nfunction socialView() {\n  socialInit(); const so = S.soc; let v;\n  if (so.sub === "home") {\n    const box = h("div", { class: "scroll" }); const st = h("div", { class: "stories" }, h("button", { class: "story", onclick: createDialog }, h("div", { class: "av", style: "font-size:1.6rem" }, "+"), "\u0627\u06CC\u062C\u0627\u062F"));\n    so.stories.forEach((g, i) => st.append(h("button", { class: "story", onclick: () => storyViewer(so.stories, i) }, h("div", { class: "ring" + (g.all_seen ? " seen" : "") }, avatar(g.user)), g.self ? "\u0634\u0645\u0627" : g.user.display_name.slice(0, 10))));\n    box.append(st); (so.feed || []).forEach((p) => box.append(postEl(p)));\n    if (!so.feed) box.append(h("div", { class: "spin" })); else if (!so.feed.length) box.append(h("div", { class: "center" }, "\u0647\u0646\u0648\u0632 \u067E\u0633\u062A\u06CC \u0646\u06CC\u0633\u062A. \u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u0631\u0627 \u062F\u0646\u0628\u0627\u0644 \u06A9\u0646\u06CC\u062F \u06CC\u0627 \u0627\u0648\u0644\u06CC\u0646 \u067E\u0633\u062A \u0631\u0627 \u0628\u0633\u0627\u0632\u06CC\u062F."));\n    if (so.next) box.append(h("div", { class: "tools" }, h("button", { class: "btn ghost block", onclick: () => loadFeed(false) }, "\u0628\u06CC\u0634\u062A\u0631")));\n    v = box;\n  } else v = so.sub === "explore" ? exploreView() : so.sub === "reels" ? reelsView() : profileView();\n  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, "\u0627\u062C\u062A\u0645\u0627\u0639\u06CC"), h("button", { class: "icon", "aria-label": "\u0627\u0639\u0644\u0627\u0646\u200C\u0647\u0627", onclick: notifDialog }, "\u{1F514}", so.notif ? h("span", { class: "pill" }, so.notif) : null), h("button", { class: "icon", "aria-label": "\u0627\u06CC\u062C\u0627\u062F", onclick: createDialog }, "\uFF0B")),\n    h("div", { class: "chips" }, SUBS.map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(so.sub === k), onclick: () => { so.sub = k; if (k === "home" && !so.feed) loadFeed(true); if (k === "me") { so.profile = null; so.pdata = null; } render(); } }, l))), v);\n}\n\n/* ---------- mini apps ---------- */\nconst CATS = [["", "\u0647\u0645\u0647"], ["tools", "\u0627\u0628\u0632\u0627\u0631"], ["productivity", "\u0628\u0647\u0631\u0647\u200C\u0648\u0631\u06CC"], ["games", "\u0628\u0627\u0632\u06CC"], ["social", "\u0627\u062C\u062A\u0645\u0627\u0639\u06CC"], ["education", "\u0622\u0645\u0648\u0632\u0634"], ["lifestyle", "\u0633\u0628\u06A9 \u0632\u0646\u062F\u06AF\u06CC"]];\nconst PERM = { profile: "\u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0646\u0627\u0645 \u0648 \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0645\u0627", storage: "\u0630\u062E\u06CC\u0631\u0647 \u062F\u0627\u062F\u0647\u200C\u0647\u0627\u06CC \u0627\u067E \u0628\u0631\u0627\u06CC \u0634\u0645\u0627", share: "\u0627\u0631\u0633\u0627\u0644 \u0645\u062A\u0646 \u0628\u0647 \xAB\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647\xBB (\u0628\u0627 \u062A\u0623\u06CC\u06CC\u062F \u0634\u0645\u0627)" };\nS.ap = { q: "", cat: "", scope: "all", list: null };\nasync function loadApps() { const a = S.ap; try { const p = new URLSearchParams(); if (a.q) p.set("q", a.q); if (a.cat) p.set("category", a.cat); if (a.scope !== "all") p.set("scope", a.scope); a.list = await api("apps?" + p); } catch (e) { fail(e); a.list = a.list || []; } render(false, a.focusSearch ? "apq" : undefined); a.focusSearch = false; }\nconst stars = (r) => r ? "\u2605".repeat(Math.round(r)) + "\u2606".repeat(5 - Math.round(r)) + " " + r : "\u0628\u062F\u0648\u0646 \u0627\u0645\u062A\u06CC\u0627\u0632";\nfunction appCard(a) { return h("button", { class: "appcard", onclick: () => appDetail(a.id) }, h("div", { class: "appicon" }, a.icon), h("div", { class: "grow" }, h("b", {}, a.name, a.update_available ? h("span", { class: "pill", style: "margin-inline-start:6px" }, "\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC") : null, a.status !== "approved" ? h("span", { class: "pill mute", style: "margin-inline-start:6px" }, a.status === "pending" ? "\u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0623\u06CC\u06CC\u062F" : "\u0631\u062F\u0634\u062F\u0647") : null, a.update_pending ? h("span", { class: "pill mute", style: "margin-inline-start:6px" }, "\u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F \u062F\u0631 \u0628\u0631\u0631\u0633\u06CC") : null), h("div", { class: "sub" }, a.description), h("div", { class: "sub" }, h("span", { class: "stars" }, stars(a.rating)), " \xB7 " + a.installs + " \u0646\u0635\u0628 \xB7 " + a.developer.display_name)), a.favorite ? "\u2B50" : null); }\nfunction appsView() {\n  const a = S.ap; if (!a.list) loadApps();\n  const q = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u2026", value: a.q, id: "apq", "aria-label": "\u062C\u0633\u062A\u062C\u0648\u06CC \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E" });\n  q.addEventListener("input", () => { a.q = q.value; a.focusSearch = true; clearTimeout(a.t); a.t = setTimeout(loadApps, 250); });\n  const box = h("div", { class: "scroll" });\n  if (!a.list) box.append(h("div", { class: "spin" })); else if (!a.list.length) box.append(h("div", { class: "center" }, "\u0627\u067E\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F."));\n  else { const feat = a.list.filter((x) => x.featured); if (a.scope === "all" && !a.q && !a.cat && feat.length) box.append(h("h3", { style: "padding:8px 14px 0" }, "\u0648\u06CC\u0698\u0647"), ...feat.map(appCard), h("h3", { style: "padding:8px 14px 0" }, "\u0647\u0645\u0647\u200C\u06CC \u0627\u067E\u200C\u0647\u0627"), ...a.list.filter((x) => !x.featured).map(appCard)); else box.append(...a.list.map(appCard)); }\n  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, "\u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u200C\u0647\u0627"), h("button", { class: "icon", onclick: publishDialog }, "\uFF0B \u0627\u0646\u062A\u0634\u0627\u0631")), h("div", { class: "tools" }, q),\n    h("div", { class: "chips" }, [["all", "\u0647\u0645\u0647"], ["recent", "\u0627\u062E\u06CC\u0631\u0627\u064B \u0627\u062C\u0631\u0627\u0634\u062F\u0647"], ["fav", "\u0639\u0644\u0627\u0642\u0647\u200C\u0645\u0646\u062F\u06CC\u200C\u0647\u0627"], ["mine", "\u0627\u067E\u200C\u0647\u0627\u06CC \u0645\u0646"]].map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(a.scope === k), onclick: () => { a.scope = k; a.list = null; render(); } }, l))),\n    h("div", { class: "chips" }, CATS.map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(a.cat === k), onclick: () => { a.cat = k; a.list = null; render(); } }, l))), box);\n}\nasync function appDetail(id) {\n  try {\n    const a = await api("apps/" + id), body = [];\n    body.push(h("div", { class: "pf" }, h("div", { class: "appicon", style: "width:72px;height:72px;font-size:2.4rem" }, a.icon), h("div", { class: "grow" }, h("b", {}, a.name + " "), h("span", { class: "sub" }, "\u0646\u0633\u062E\u0647 " + a.version), h("div", { class: "stars" }, stars(a.rating) + " (" + a.ratings + ")"), h("div", { class: "sub" }, a.installs + " \u0646\u0635\u0628 \xB7 \u062A\u0648\u0633\u0639\u0647\u200C\u062F\u0647\u0646\u062F\u0647: @" + a.developer.username + " (" + a.developer.apps + " \u0627\u067E)"))), h("p", { class: "wrap" }, a.description));\n    body.push(h("div", { class: "field" }, h("label", {}, "\u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u062F\u0631\u062E\u0648\u0627\u0633\u062A\u06CC"), a.permissions.length ? a.permissions.map((p) => h("div", { class: "sub wrap" }, "\u2022 " + PERM[p])) : h("div", { class: "sub" }, "\u0627\u06CC\u0646 \u0627\u067E \u0645\u062C\u0648\u0632 \u062E\u0627\u0635\u06CC \u0646\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u062F.")));\n    body.push(h("button", { class: "btn block", style: "margin-bottom:8px", onclick: () => launchApp(a) }, a.installed ? (a.update_available ? "\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0648 \u0627\u062C\u0631\u0627" : "\u0627\u062C\u0631\u0627") : "\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0648 \u0627\u062C\u0631\u0627"));\n    body.push(h("div", { class: "tools" }, h("button", { class: "btn ghost grow", onclick: async () => { try { const r = await api(`apps/${a.id}/fav`, { method: "POST" }); toast(r.favorite ? "\u0628\u0647 \u0639\u0644\u0627\u0642\u0647\u200C\u0645\u0646\u062F\u06CC\u200C\u0647\u0627 \u0627\u0636\u0627\u0641\u0647 \u0634\u062F" : "\u0627\u0632 \u0639\u0644\u0627\u0642\u0647\u200C\u0645\u0646\u062F\u06CC\u200C\u0647\u0627 \u062D\u0630\u0641 \u0634\u062F"); S.ap.list = null; closeModal(); appDetail(a.id); } catch (e) { fail(e); } } }, a.favorite ? "\u2B50 \u062D\u0630\u0641 \u0627\u0632 \u0639\u0644\u0627\u0642\u0647\u200C\u0645\u0646\u062F\u06CC" : "\u2606 \u0639\u0644\u0627\u0642\u0647\u200C\u0645\u0646\u062F\u06CC"), a.installed ? h("button", { class: "btn ghost", onclick: async () => { if (!confirm("\u0627\u067E \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0648 \u062F\u0627\u062F\u0647\u200C\u0647\u0627\u06CC \u0622\u0646 \u067E\u0627\u06A9 \u0634\u0648\u062F\u061F")) return; await api(`apps/${a.id}/install`, { method: "DELETE" }).catch(fail); S.ap.list = null; closeModal(); render(); } }, "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC") : null, h("button", { class: "btn ghost", onclick: () => { closeModal(); reportDialog("app", a.id); } }, "\u06AF\u0632\u0627\u0631\u0634")));\n    if (a.installed) { const st = h("select", {}, [5, 4, 3, 2, 1].map((n) => h("option", { value: n }, "\u2605".repeat(n)))), rv = h("input", { placeholder: "\u0646\u0638\u0631 \u0634\u0645\u0627 (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", maxlength: 500 }); if (a.my_rating) { st.value = a.my_rating.stars; rv.value = a.my_rating.review; } body.push(h("div", { class: "field" }, h("label", {}, "\u0627\u0645\u062A\u06CC\u0627\u0632 \u0634\u0645\u0627"), st, rv, h("button", { class: "btn ghost block", style: "margin-top:6px", onclick: async () => { try { await api(`apps/${a.id}/rate`, { method: "POST", body: { stars: Number(st.value), review: rv.value } }); toast("\u062B\u0628\u062A \u0634\u062F"); S.ap.list = null; closeModal(); appDetail(a.id); } catch (e) { fail(e); } } }, "\u062B\u0628\u062A \u0627\u0645\u062A\u06CC\u0627\u0632"))); }\n    if (a.reviews.length) body.push(h("h3", {}, "\u0646\u0638\u0631\u0647\u0627"), ...a.reviews.map((r) => h("div", { class: "row" }, avatar(r.user, "sm"), h("div", { class: "grow wrap" }, h("span", { class: "stars" }, "\u2605".repeat(r.stars)), " " + r.user.display_name, h("div", {}, r.review)))));\n    if (a.status !== "approved") body.push(h("p", { class: "sub wrap" }, a.status === "pending" ? "\u0627\u06CC\u0646 \u0627\u067E \u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0623\u06CC\u06CC\u062F \u0645\u062F\u06CC\u0631 \u0627\u0633\u062A\u061B \u0641\u0642\u0637 \u0634\u0645\u0627 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u0622\u0646 \u0631\u0627 \u0622\u0632\u0645\u0627\u06CC\u0634 \u06A9\u0646\u06CC\u062F." : "\u0627\u06CC\u0646 \u0627\u067E \u0631\u062F \u0634\u062F\u0647 \u0627\u0633\u062A."));\n    if (a.update_pending) body.push(h("p", { class: "sub wrap" }, "\u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F \u062F\u0631 \u0635\u0641 \u0628\u0631\u0631\u0633\u06CC \u0627\u0633\u062A\u061B \u062A\u0627 \u062A\u0623\u06CC\u06CC\u062F\u060C \u0646\u0633\u062E\u0647 \u0641\u0639\u0644\u06CC \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u0645\u06CC\u200C\u0645\u0627\u0646\u062F."));\n    if (a.developer.username === S.me.username) body.push(h("button", { class: "btn ghost block", style: "margin-top:8px", onclick: () => { closeModal(); publishDialog(a); } }, "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0648 \u0627\u0646\u062A\u0634\u0627\u0631 \u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F"));\n    modal(a.name, ...body);\n  } catch (e) { fail(e); }\n}\nasync function launchApp(a) {\n  try {\n    if (!a.installed || a.update_available) {\n      if (a.permissions.length && !confirm("\u0627\u06CC\u0646 \u0627\u067E \u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u0632\u06CC\u0631 \u0631\u0627 \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u062F:\\n" + a.permissions.map((p) => "\u2022 " + PERM[p]).join("\\n") + "\\n\\n\u0627\u062C\u0627\u0632\u0647 \u0645\u06CC\u200C\u062F\u0647\u06CC\u062F\u061F")) return;\n      await api(`apps/${a.id}/install`, { method: "POST", body: { grant: a.permissions } });\n    }\n    const o = await api(`apps/${a.id}/open`, { method: "POST" }); closeModal(); S.ap.list = null;\n    const own = a.developer.username === S.me.username || S.me.admin; let src = "/run/" + a.id;\n    if (own && (a.status !== "approved" || a.update_pending)) src = (await api(`apps/${a.id}/preview`, { method: "POST" })).url;\n    const ov = $("#overlay"), frame = h("iframe", { src, sandbox: "allow-scripts", title: a.name, style: "background:#fff" });\n    S.run = { id: a.id, granted: o.granted, frame, name: a.name };\n    ov.hidden = false; ov.replaceChildren(h("header", { class: "bar", style: "color:var(--ink)" }, h("h1", {}, a.icon + " " + a.name), h("button", { class: "icon", onclick: () => { ov.hidden = true; ov.replaceChildren(); S.run = null; render(); } }, "\u2715 \u0628\u0633\u062A\u0646")), frame);\n  } catch (e) { fail(e); }\n}\nwindow.addEventListener("message", async (e) => {\n  const r = S.run; if (!r || e.source !== r.frame.contentWindow) return; const d = e.data; if (!d || d.bix !== 1 || d.reply || typeof d.method !== "string") return;\n  const reply = (result, error) => r.frame.contentWindow && r.frame.contentWindow.postMessage({ bix: 1, reply: true, id: d.id, result, error }, "*"), need = (p) => { if (!r.granted.includes(p)) throw new Error("\u0627\u06CC\u0646 \u0627\u067E \u0645\u062C\u0648\u0632 \xAB" + p + "\xBB \u0646\u062F\u0627\u0631\u062F"); };\n  try {\n    const p = d.params || {};\n    switch (d.method) {\n      case "profile": need("profile"); return reply({ username: S.me.username, display_name: S.me.display_name });\n      case "storage.get": need("storage"); return reply((await api(`apps/${r.id}/kv/${encodeURIComponent(p.key)}`)).value);\n      case "storage.set": need("storage"); await api(`apps/${r.id}/kv/${encodeURIComponent(p.key)}`, { method: "PUT", body: { value: String(p.value) } }); return reply(true);\n      case "storage.remove": need("storage"); await api(`apps/${r.id}/kv/${encodeURIComponent(p.key)}`, { method: "DELETE" }); return reply(true);\n      case "share": { need("share"); const t = String(p.text || "").slice(0, 1000); if (!confirm(`\xAB${r.name}\xBB \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u062F \u0627\u06CC\u0646 \u0645\u062A\u0646 \u0631\u0627 \u062F\u0631 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647 \u0628\u06AF\u0630\u0627\u0631\u062F:\\n\\n${t}`)) throw new Error("\u06A9\u0627\u0631\u0628\u0631 \u0627\u062C\u0627\u0632\u0647 \u0646\u062F\u0627\u062F"); const sv = await api("rooms/saved"); await api(`rooms/${sv.id}/messages`, { method: "POST", body: { text: t } }); return reply(true); }\n      case "toast": toast(String(p.text || "").slice(0, 200)); return reply(true);\n      default: throw new Error("\u0645\u062A\u062F \u0646\u0627\u0634\u0646\u0627\u062E\u062A\u0647");\n    }\n  } catch (x) { reply(null, x.message); }\n});\nconst SAMPLE = \'<!doctype html>\\n<meta charset="utf-8">\\n<body style="font-family:system-ui;direction:rtl;padding:16px">\\n<h2>\u0633\u0644\u0627\u0645!</h2>\\n<button id="b">\u0646\u0627\u0645 \u0645\u0646</button>\\n<script>\\ndocument.getElementById("b").onclick = function () {\\n  bix.profile().then(function (p) { bix.toast("\u0633\u0644\u0627\u0645 " + p.display_name); });\\n};\\n<\\/script>\';\nfunction sdkDocs() { modal("\u0631\u0627\u0647\u0646\u0645\u0627\u06CC \u062A\u0648\u0633\u0639\u0647\u200C\u062F\u0647\u0646\u062F\u06AF\u0627\u0646", h("p", { class: "wrap" }, "\u0647\u0631 \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E \u06CC\u06A9 \u0641\u0627\u06CC\u0644 HTML \u062A\u06A9\u200C\u0641\u0627\u06CC\u0644\u06CC (\u062D\u062F\u0627\u06A9\u062B\u0631 \u06F1\u06F5\u06F0 \u06A9\u06CC\u0644\u0648\u0628\u0627\u06CC\u062A) \u0627\u0633\u062A \u06A9\u0647 \u062F\u0627\u062E\u0644 \u06CC\u06A9 iframe \u0627\u06CC\u0632\u0648\u0644\u0647 \u0627\u062C\u0631\u0627 \u0645\u06CC\u200C\u0634\u0648\u062F: \u0628\u062F\u0648\u0646 \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u0634\u0628\u06A9\u0647\u060C \u06A9\u0648\u06A9\u06CC \u06CC\u0627 \u062D\u0627\u0641\u0638\u0647\u200C\u06CC \u0628\u0631\u0646\u0627\u0645\u0647. \u0647\u0645\u0647\u200C\u06CC \u06A9\u0627\u0631\u0647\u0627 \u0627\u0632 \u0637\u0631\u06CC\u0642 \u0634\u06CC\u0621 \u0633\u0631\u0627\u0633\u0631\u06CC bix \u0627\u0646\u062C\u0627\u0645 \u0645\u06CC\u200C\u0634\u0648\u062F:"), h("pre", { style: "white-space:pre-wrap;direction:ltr;text-align:left;font-size:.8rem" }, "bix.profile()        // \u0645\u062C\u0648\u0632 profile \u2192 {username, display_name}\\nbix.storage.get(k)   // \u0645\u062C\u0648\u0632 storage \u2192 string|null\\nbix.storage.set(k,v) // v \u0631\u0634\u062A\u0647\u060C \u062D\u062F\u0627\u06A9\u062B\u0631 \u06F2\u06F0\u0647\u0632\u0627\u0631 \u0646\u0648\u06CC\u0633\u0647\u060C \u06F5\u06F0 \u06A9\u0644\u06CC\u062F\\nbix.storage.remove(k)\\nbix.share(text)      // \u0645\u062C\u0648\u0632 share \u2192 \u0628\u0627 \u062A\u0623\u06CC\u06CC\u062F \u06A9\u0627\u0631\u0628\u0631 \u062F\u0631 \xAB\u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647\xBB\\nbix.toast(text)      // \u0628\u062F\u0648\u0646 \u0645\u062C\u0648\u0632\\n// \u0647\u0645\u0647\u200C\u06CC \u0645\u062A\u062F\u0647\u0627 Promise \u0628\u0631\u0645\u06CC\u200C\u06AF\u0631\u062F\u0627\u0646\u0646\u062F"), h("p", { class: "wrap" }, "\u0645\u062C\u0648\u0632\u0647\u0627 \u0631\u0627 \u0647\u0646\u06AF\u0627\u0645 \u0627\u0646\u062A\u0634\u0627\u0631 \u0627\u0639\u0644\u0627\u0645 \u06A9\u0646\u06CC\u062F\u061B \u06A9\u0627\u0631\u0628\u0631 \u0642\u0628\u0644 \u0627\u0632 \u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0622\u0646\u200C\u0647\u0627 \u0631\u0627 \u062A\u0623\u06CC\u06CC\u062F \u0645\u06CC\u200C\u06A9\u0646\u062F. \u0628\u0627 \u0647\u0631 \u0627\u0646\u062A\u0634\u0627\u0631 \u0646\u0633\u062E\u0647\u200C\u06CC \u062C\u062F\u06CC\u062F\u060C \u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u067E\u06CC\u0627\u0645 \xAB\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC\xBB \u0645\u06CC\u200C\u0628\u06CC\u0646\u0646\u062F.")); }\nfunction publishDialog(existing) {\n  const ex = existing && existing.id ? existing : null, name = h("input", { maxlength: 40, value: ex ? ex.name : "" }), desc = h("input", { maxlength: 300, value: ex ? ex.description : "" }), icon = h("input", { maxlength: 4, value: ex ? ex.icon : "\u{1F9E9}" }), cat = h("select", {}, CATS.slice(1).map(([k, l]) => h("option", { value: k }, l))), html = h("textarea", { rows: 10, dir: "ltr", style: "font-family:monospace;font-size:.8rem" }), er = h("div", { class: "err" });\n  html.value = SAMPLE; if (ex) cat.value = ex.category;\n  const perms = Object.keys(PERM).map((p) => [p, h("input", { type: "checkbox", checked: ex ? ex.permissions.includes(p) : false })]);\n  modal(ex ? "\u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F " + ex.name : "\u0627\u0646\u062A\u0634\u0627\u0631 \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E", field("\u0646\u0627\u0645", name), field("\u062A\u0648\u0636\u06CC\u062D", desc), field("\u0622\u06CC\u06A9\u0646 (\u0627\u06CC\u0645\u0648\u062C\u06CC)", icon), field("\u062F\u0633\u062A\u0647", cat), h("div", { class: "field" }, h("label", {}, "\u0645\u062C\u0648\u0632\u0647\u0627"), perms.map(([p, c]) => h("label", { class: "row" }, c, " " + PERM[p]))), field("\u06A9\u062F HTML", html), er,\n    h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: sdkDocs }, "\u0631\u0627\u0647\u0646\u0645\u0627\u06CC SDK"), h("button", { class: "btn block", onclick: async () => { try { const body = { name: name.value, description: desc.value, icon: icon.value, category: cat.value, html: html.value, permissions: perms.filter(([, c]) => c.checked).map(([p]) => p) }; const r = await api(ex ? "apps/" + ex.id : "apps", { method: ex ? "PUT" : "POST", body }); closeModal(); S.ap.list = null; render(); toast(r.status === "pending" || r.pending_review ? "\u062B\u0628\u062A \u0634\u062F \u0648 \u067E\u0633 \u0627\u0632 \u062A\u0623\u06CC\u06CC\u062F \u0645\u062F\u06CC\u0631 \u0645\u0646\u062A\u0634\u0631 \u0645\u06CC\u200C\u0634\u0648\u062F" : "\u0645\u0646\u062A\u0634\u0631 \u0634\u062F"); } catch (e) { er.textContent = e.message; } } }, "\u0627\u0646\u062A\u0634\u0627\u0631"));\n}\n\n/* ---------- settings ---------- */\nasync function sessionsDialog() { try { const list = await api("sessions"); modal("\u0646\u0634\u0633\u062A\u200C\u0647\u0627\u06CC \u0641\u0639\u0627\u0644 \u0648 \u062F\u0633\u062A\u06AF\u0627\u0647\u200C\u0647\u0627", ...list.map((s) => h("div", { class: "row" }, h("div", { class: "grow" }, h("div", { class: "wrap" }, (s.ua || "\u062F\u0633\u062A\u06AF\u0627\u0647 \u0646\u0627\u0634\u0646\u0627\u0633").slice(0, 70) + (s.current ? " (\u0627\u06CC\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647)" : "")), h("div", { class: "sub" }, "\u0622\u062E\u0631\u06CC\u0646 \u0641\u0639\u0627\u0644\u06CC\u062A: " + ago(s.last_used))), !s.current ? h("button", { class: "icon", onclick: async () => { await api("sessions/" + s.id, { method: "DELETE" }).catch(fail); sessionsDialog(); } }, "\u062E\u0631\u0648\u062C") : null))); } catch (e) { fail(e); } }\nasync function loginsDialog() { try { const l = await api("me/logins"); modal("\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u0648\u0631\u0648\u062F", ...l.map((x) => h("div", { class: "row" }, h("div", { class: "grow wrap" }, h("div", {}, dt(x.created)), h("div", { class: "sub" }, (x.ua || "").slice(0, 70)))))); } catch (e) { fail(e); } }\nasync function blocksDialog() { try { const l = await api("blocks"); modal("\u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u0645\u0633\u062F\u0648\u062F", ...(l.length ? l.map((u) => h("div", { class: "row" }, avatar(u, "sm"), h("div", { class: "grow" }, u.display_name, h("span", { class: "sub" }, " @" + u.username)), h("button", { class: "icon", onclick: async () => { await api(`users/${u.username}/block`, { method: "POST" }).catch(fail); blocksDialog(); } }, "\u0631\u0641\u0639 \u0645\u0633\u062F\u0648\u062F\u06CC\u062A"))) : [h("div", { class: "center" }, "\u06A9\u0633\u06CC \u0631\u0627 \u0645\u0633\u062F\u0648\u062F \u0646\u06A9\u0631\u062F\u0647\u200C\u0627\u06CC\u062F.")])); } catch (e) { fail(e); } }\nasync function closeFriendsDialog() { try { const l = await api("close-friends"), q = h("input", { placeholder: "\u0627\u0641\u0632\u0648\u062F\u0646 \u0628\u0627 \u062C\u0633\u062A\u062C\u0648\u06CC \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC\u2026" }), res = h("div", {}); q.addEventListener("input", async () => { try { const r = q.value.trim().length >= 2 ? await api("users?q=" + encodeURIComponent(q.value.trim())) : []; res.replaceChildren(...r.map((u) => userRow(u, async () => { await api("close-friends/" + u.username, { method: "POST" }).catch(fail); closeFriendsDialog(); }))); } catch {} }); modal("\u062F\u0648\u0633\u062A\u0627\u0646 \u0646\u0632\u062F\u06CC\u06A9 \u{1F49A}", q, res, ...l.map((u) => h("div", { class: "row" }, avatar(u, "sm"), h("div", { class: "grow" }, u.display_name), h("button", { class: "icon", onclick: async () => { await api("close-friends/" + u.username, { method: "POST" }).catch(fail); closeFriendsDialog(); } }, "\u062D\u0630\u0641")))); } catch (e) { fail(e); } }\nfunction passwordDialog() { const a = h("input", { type: "password", autocomplete: "current-password" }), b = h("input", { type: "password", autocomplete: "new-password" }), er = h("div", { class: "err", role: "alert" }); const close = modal("\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631", field("\u0631\u0645\u0632 \u0641\u0639\u0644\u06CC", a), field("\u0631\u0645\u0632 \u062C\u062F\u06CC\u062F (\u062D\u062F\u0627\u0642\u0644 \u06F8 \u0646\u0648\u06CC\u0633\u0647)", b), er, h("button", { class: "btn block", onclick: async () => { try { await api("me/password", { method: "POST", body: { current: a.value, next: b.value } }); close(); toast("\u0631\u0645\u0632 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F\u061B \u0633\u0627\u06CC\u0631 \u062F\u0633\u062A\u06AF\u0627\u0647\u200C\u0647\u0627 \u062E\u0627\u0631\u062C \u0634\u062F\u0646\u062F"); } catch (e) { er.textContent = e.message; } } }, "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632")); }\nasync function twoFaDialog() {\n  if (S.me.totp_on) { const p = h("input", { type: "password", placeholder: "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631" }), er = h("div", { class: "err" }); const close = modal("\u063A\u06CC\u0631\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u062A\u0623\u06CC\u06CC\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC", p, er, h("button", { class: "btn danger block", style: "margin-top:8px", onclick: async () => { try { await api("me/2fa/disable", { method: "POST", body: { password: p.value } }); S.me.totp_on = false; close(); render(); toast("\u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0634\u062F"); } catch (e) { er.textContent = e.message; } } }, "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u06A9\u0646")); return; }\n  try { const s = await api("me/2fa/setup", { method: "POST" }), c = h("input", { dir: "ltr", inputmode: "numeric", maxlength: 6, placeholder: "\u06A9\u062F \u06F6 \u0631\u0642\u0645\u06CC" }), er = h("div", { class: "err" });\n    const close = modal("\u062A\u0623\u06CC\u06CC\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC (TOTP)", h("p", { class: "wrap" }, "\u0627\u06CC\u0646 \u06A9\u0644\u06CC\u062F \u0631\u0627 \u062F\u0631 \u0628\u0631\u0646\u0627\u0645\u0647\u200C\u06CC \u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A (Google Authenticator\u060C Aegis \u0648 \u2026) \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F \u0648 \u0633\u067E\u0633 \u06A9\u062F \u06F6 \u0631\u0642\u0645\u06CC \u0631\u0627 \u0628\u0632\u0646\u06CC\u062F:"), h("input", { value: s.secret, dir: "ltr", readonly: true }), h("a", { href: s.uri, class: "sub" }, "\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u062F\u0631 \u0628\u0631\u0646\u0627\u0645\u0647 \u0627\u062D\u0631\u0627\u0632 \u0647\u0648\u06CC\u062A"), field("\u06A9\u062F \u062A\u0623\u06CC\u06CC\u062F", c), er, h("button", { class: "btn block", onclick: async () => { try { await api("me/2fa/enable", { method: "POST", body: { code: c.value } }); S.me.totp_on = true; close(); render(); toast("\u0641\u0639\u0627\u0644 \u0634\u062F"); } catch (e) { er.textContent = e.message; } } }, "\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC")); } catch (e) { fail(e); }\n}\nfunction confirmDialog(title, text, path, after) {\n  const jam = S.me.jamil, p = h("input", jam ? { placeholder: S.me.username, dir: "ltr" } : { type: "password" }), er = h("div", { class: "err", role: "alert" });\n  modal(title, h("p", { class: "wrap" }, text), field(jam ? "\u0628\u0631\u0627\u06CC \u062A\u0623\u06CC\u06CC\u062F\u060C \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u062E\u0648\u062F \u0631\u0627 \u0628\u0646\u0648\u06CC\u0633\u06CC\u062F" : "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0628\u0631\u0627\u06CC \u062A\u0623\u06CC\u06CC\u062F", p), er, h("button", { class: "btn danger block", onclick: async () => { try { await api(path, { method: path === "me" ? "DELETE" : "POST", body: jam ? { confirm: p.value } : { password: p.value } }); closeModal(); after(); } catch (e) { er.textContent = e.message; } } }, "\u062A\u0623\u06CC\u06CC\u062F"));\n}\nasync function exportData() { try { const r = await fetch("/api/me/export", { headers: { authorization: "Bearer " + S.token } }); const url = URL.createObjectURL(await r.blob()); const a = h("a", { href: url, download: "bixapp-export.json" }); document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url); } catch { toast("\u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0645\u0645\u06A9\u0646 \u0646\u0634\u062F"); } }\nconst info = (t, text) => modal(t, h("p", { style: "white-space:pre-wrap" }, text));\nconst TERMS = "\u0634\u0631\u0627\u06CC\u0637 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0627\u0632 BIXAPP\\n\\n\u06F1. \u0634\u0645\u0627 \u0645\u0633\u0626\u0648\u0644 \u0645\u062D\u062A\u0648\u0627\u06CC\u06CC \u0647\u0633\u062A\u06CC\u062F \u06A9\u0647 \u0645\u0646\u062A\u0634\u0631 \u0645\u06CC\u200C\u06A9\u0646\u06CC\u062F.\\n\u06F2. \u0627\u0646\u062A\u0634\u0627\u0631 \u0645\u062D\u062A\u0648\u0627\u06CC \u063A\u06CC\u0631\u0642\u0627\u0646\u0648\u0646\u06CC\u060C \u0622\u0632\u0627\u0631\u062F\u0647\u0646\u062F\u0647 \u06CC\u0627 \u0647\u0631\u0632\u0646\u0627\u0645\u0647 \u0645\u0645\u0646\u0648\u0639 \u0627\u0633\u062A \u0648 \u062D\u0633\u0627\u0628 \u062E\u0627\u0637\u06CC \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A \u0645\u062D\u062F\u0648\u062F \u0634\u0648\u062F.\\n\u06F3. \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u200C\u0647\u0627 \u062A\u0648\u0633\u0637 \u062A\u0648\u0633\u0639\u0647\u200C\u062F\u0647\u0646\u062F\u06AF\u0627\u0646 \u0634\u062E\u0635 \u062B\u0627\u0644\u062B \u0633\u0627\u062E\u062A\u0647 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F\u061B \u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u0622\u0646\u200C\u0647\u0627 \u0631\u0627 \u0642\u0628\u0644 \u0627\u0632 \u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0628\u062E\u0648\u0627\u0646\u06CC\u062F.\\n\u06F4. \u0627\u06CC\u0646 \u0633\u0631\u0648\u06CC\u0633 \xAB\u0647\u0645\u0627\u0646\u200C\u0637\u0648\u0631 \u06A9\u0647 \u0647\u0633\u062A\xBB \u0627\u0631\u0627\u0626\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F.";\nconst PRIVACY = "\u062D\u0631\u06CC\u0645 \u062E\u0635\u0648\u0635\u06CC\\n\\n\u2022 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631\u0647\u0627 \u0628\u0647\u200C\u0635\u0648\u0631\u062A \u0647\u0634\u200C\u0634\u062F\u0647 (PBKDF2) \u0646\u06AF\u0647\u062F\u0627\u0631\u06CC \u0645\u06CC\u200C\u0634\u0648\u0646\u062F.\\n\u2022 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627 \u0628\u0627 HTTPS \u0645\u0646\u062A\u0642\u0644 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F \u0627\u0645\u0627 \u0631\u0645\u0632\u06AF\u0630\u0627\u0631\u06CC \u0633\u0631\u062A\u0627\u0633\u0631\u06CC (E2E) \u0646\u062F\u0627\u0631\u0646\u062F\u061B \u0645\u062F\u06CC\u0631 \u0633\u0631\u0648\u0631 \u0627\u0632 \u0646\u0638\u0631 \u0641\u0646\u06CC \u0628\u0647 \u0622\u0646\u200C\u0647\u0627 \u062F\u0633\u062A\u0631\u0633\u06CC \u062F\u0627\u0631\u062F.\\n\u2022 \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u0647\u0631 \u0632\u0645\u0627\u0646 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062E\u0648\u062F \u0631\u0627 \u062F\u0631\u06CC\u0627\u0641\u062A (JSON)\u060C \u062D\u0633\u0627\u0628 \u0631\u0627 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u06CC\u0627 \u0628\u0631\u0627\u06CC \u0647\u0645\u06CC\u0634\u0647 \u062D\u0630\u0641 \u06A9\u0646\u06CC\u062F.\\n\u2022 \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0628\u0631\u0627\u06CC \u0628\u0631\u0631\u0633\u06CC \u062A\u062E\u0644\u0641\u0627\u062A \u0630\u062E\u06CC\u0631\u0647 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F.";\nconst LICENSES = "\u0646\u0631\u0645\u200C\u0627\u0641\u0632\u0627\u0631\u0647\u0627\u06CC \u0645\u062A\u0646\u200C\u0628\u0627\u0632 \u0648 \u0633\u0631\u0648\u06CC\u0633\u200C\u0647\u0627\\n\\n\u2022 Cloudflare Workers \u0648 D1 (\u0633\u0631\u0648\u06CC\u0633 \u0645\u06CC\u0632\u0628\u0627\u0646\u06CC)\\n\u2022 esbuild (MIT) \u2014 \u0641\u0642\u0637 \u062F\u0631 \u0632\u0645\u0627\u0646 \u0633\u0627\u062E\u062A\\n\u2022 \u0646\u0645\u0627\u062F\u0647\u0627 \u0648 \u0641\u0648\u0646\u062A\u200C\u0647\u0627: \u0641\u0648\u0646\u062A\u200C\u0647\u0627\u06CC \u0633\u06CC\u0633\u062A\u0645 \u06A9\u0627\u0631\u0628\u0631";\nasync function storageInfo() { try { const s = await api("me/storage"); toast(`${s.files} \u0641\u0627\u06CC\u0644 \xB7 ${(s.bytes / 1048576).toFixed(1)} \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A`); } catch (e) { fail(e); } }\nfunction settings() {\n  const m = S.me, p = S.prefs, s = h("div", { class: "scroll" }), dn = h("input", { value: m.display_name, maxlength: 60 }), bio = h("input", { value: m.bio || "", maxlength: 200 }), web = h("input", { value: m.website || "", dir: "ltr", placeholder: "https://\u2026" });\n  const sw = (label, key) => h("div", { class: "field" }, h("label", {}, label), seg([[true, "\u0631\u0648\u0634\u0646"], [false, "\u062E\u0627\u0645\u0648\u0634"]], p[key] !== false, (v) => setPref(key, v)));\n  const priv = async (patch) => { try { Object.assign(S.me, await api("me/privacy", { method: "PATCH", body: patch })); render(); } catch (e) { fail(e); } };\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC"), h("div", { style: "display:flex;gap:12px;align-items:center" }, avatar(m, "lg"), h("button", { class: "btn ghost sm", onclick: async () => { const [f] = await pickFile("image/*"); if (!f) return; try { const u = await uploadFile(f, f.name); Object.assign(S.me, await api("me", { method: "PATCH", body: { avatar: u.key } })); render(); } catch (e) { fail(e); } } }, "\u062A\u063A\u06CC\u06CC\u0631 \u0639\u06A9\u0633 \u067E\u0631\u0648\u0641\u0627\u06CC\u0644")), h("div", { class: "sub ltr" }, "@" + m.username + (m.jamil ? " \xB7 \u062D\u0633\u0627\u0628 \u062C\u0645\u06CC\u0644" : "")), h("div", { class: "sub wrap" }, m.verified ? "\u2714 \u0647\u0648\u06CC\u062A \u062A\u0623\u06CC\u06CC\u062F\u0634\u062F\u0647 \u062A\u0648\u0633\u0637 \u062C\u0645\u06CC\u0644" : "\u0647\u0648\u06CC\u062A \u062A\u0623\u06CC\u06CC\u062F\u0646\u0634\u062F\u0647 (\u062D\u0633\u0627\u0628 \u0628\u0627 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631)"), m.email ? h("div", { class: "sub ltr" }, "\u0627\u06CC\u0645\u06CC\u0644: " + m.email) : null, m.phone ? h("div", { class: "sub ltr" }, "\u0634\u0645\u0627\u0631\u0647: " + m.phone) : null, h("div", { class: "sub wrap" }, "\u062D\u0633\u0627\u0628\u200C\u0647\u0627\u06CC \u0645\u062A\u0635\u0644: " + (m.jamil ? "\u062C\u0645\u06CC\u0644 \u2714" : "\u0647\u06CC\u0686\u200C\u06A9\u062F\u0627\u0645")), field("\u0646\u0627\u0645 \u0646\u0645\u0627\u06CC\u0634\u06CC", dn), field("\u062F\u0631\u0628\u0627\u0631\u0647 \u0645\u0646", bio), field("\u0648\u0628\u200C\u0633\u0627\u06CC\u062A", web),\n    h("button", { class: "btn", onclick: async () => { try { Object.assign(S.me, await api("me", { method: "PATCH", body: { display_name: dn.value, bio: bio.value, website: web.value } })); toast("\u0630\u062E\u06CC\u0631\u0647 \u0634\u062F"); } catch (e) { fail(e); } } }, "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A")));\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u0638\u0627\u0647\u0631 \u0648 \u062F\u0633\u062A\u0631\u0633\u06CC\u200C\u067E\u0630\u06CC\u0631\u06CC"), h("div", { class: "field" }, h("label", {}, "\u067E\u0648\u0633\u062A\u0647"), seg([["system", "\u0633\u06CC\u0633\u062A\u0645"], ["light", "\u0631\u0648\u0634\u0646"], ["dark", "\u062A\u06CC\u0631\u0647"]], p.theme, (v) => setPref("theme", v))), h("div", { class: "field" }, h("label", {}, "\u0631\u0646\u06AF \u062A\u0623\u06A9\u06CC\u062F"), seg([["indigo", "\u0644\u0627\u062C\u0648\u0631\u062F"], ["saffron", "\u0632\u0639\u0641\u0631\u0627\u0646\u06CC"], ["teal", "\u0641\u06CC\u0631\u0648\u0632\u0647\u200C\u0627\u06CC"], ["rose", "\u06AF\u0644\u200C\u0633\u0631\u062E\u06CC"]], p.accent, (v) => setPref("accent", v))),\n    h("div", { class: "field" }, h("label", {}, "\u0627\u0646\u062F\u0627\u0632\u0647 \u0645\u062A\u0646"), seg([[14, "\u06A9\u0648\u0686\u06A9"], [16, "\u0639\u0627\u062F\u06CC"], [19, "\u0628\u0632\u0631\u06AF"], [22, "\u062E\u06CC\u0644\u06CC \u0628\u0632\u0631\u06AF"]], p.fs, (v) => setPref("fs", v))), h("div", { class: "field" }, h("label", {}, "\u062A\u0631\u0627\u06A9\u0645 \u0631\u0627\u0628\u0637"), seg([["comfortable", "\u0631\u0627\u062D\u062A"], ["compact", "\u0641\u0634\u0631\u062F\u0647"]], p.density, (v) => setPref("density", v))),\n    h("div", { class: "field" }, h("label", {}, "\u0627\u0646\u06CC\u0645\u06CC\u0634\u0646\u200C\u0647\u0627"), seg([["full", "\u0639\u0627\u062F\u06CC"], ["reduced", "\u06A9\u0627\u0647\u0634\u200C\u06CC\u0627\u0641\u062A\u0647"]], p.motion, (v) => setPref("motion", v))), h("p", { class: "sub wrap" }, "\u0631\u0627\u0628\u0637 \u0641\u0627\u0631\u0633\u06CC \u0648 \u0631\u0627\u0633\u062A\u200C\u0628\u0647\u200C\u0686\u067E (RTL) \u0627\u0633\u062A \u0648 \u0628\u0627 \u0635\u0641\u062D\u0647\u200C\u062E\u0648\u0627\u0646\u200C\u0647\u0627 \u0633\u0627\u0632\u06AF\u0627\u0631 \u0637\u0631\u0627\u062D\u06CC \u0634\u062F\u0647.")));\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u0627\u0639\u0644\u0627\u0646\u200C\u0647\u0627"), sw("\u0635\u062F\u0627\u06CC \u0627\u0639\u0644\u0627\u0646", "sound"), h("div", { class: "field" }, h("label", {}, "\u0627\u0639\u0644\u0627\u0646 \u0645\u0631\u0648\u0631\u06AF\u0631 (\u0648\u0642\u062A\u06CC \u0628\u0631\u0646\u0627\u0645\u0647 \u062F\u0631 \u067E\u0633\u200C\u0632\u0645\u06CC\u0646\u0647 \u0627\u0633\u062A)"), seg([[true, "\u0631\u0648\u0634\u0646"], [false, "\u062E\u0627\u0645\u0648\u0634"]], !!p.notify, async (v) => { if (v) { if (!window.Notification) return toast("\u0645\u0631\u0648\u0631\u06AF\u0631 \u0634\u0645\u0627 \u0627\u0639\u0644\u0627\u0646 \u0631\u0627 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0646\u0645\u06CC\u200C\u06A9\u0646\u062F"); if (Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") return toast("\u0627\u062C\u0627\u0632\u0647 \u0627\u0639\u0644\u0627\u0646 \u062F\u0627\u062F\u0647 \u0646\u0634\u062F"); } setPref("notify", v); })),\n    sw("\u067E\u06CC\u0627\u0645\u200C\u0647\u0627 \u0648 \u06AF\u0631\u0648\u0647\u200C\u0647\u0627 \u0648 \u06A9\u0627\u0646\u0627\u0644\u200C\u0647\u0627", "nmsg"), sw("\u067E\u0633\u0646\u062F\u0647\u0627", "nlike"), sw("\u0646\u0638\u0631\u0647\u0627 \u0648 \u067E\u0627\u0633\u062E\u200C\u0647\u0627", "ncomment"), sw("\u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0631\u062F\u0646\u200C\u0647\u0627", "nfollow"), sw("\u062A\u0645\u0627\u0633\u200C\u0647\u0627", "ncall"), h("div", { class: "field" }, h("label", {}, "\u0633\u0627\u0639\u062A \u0633\u06A9\u0648\u062A (\u0628\u062F\u0648\u0646 \u0635\u062F\u0627 \u0648 \u0627\u0639\u0644\u0627\u0646)"), seg([[true, "\u0631\u0648\u0634\u0646"], [false, "\u062E\u0627\u0645\u0648\u0634"]], !!p.quiet, (v) => setPref("quiet", v))),\n    p.quiet ? h("div", { class: "tools" }, h("label", { class: "grow sub" }, "\u0627\u0632 \u0633\u0627\u0639\u062A", h("select", { onchange: (e) => setPref("qfrom", Number(e.target.value)) }, Array.from({ length: 24 }, (_, i) => h("option", { value: i, selected: p.qfrom === i }, i + ":00")))), h("label", { class: "grow sub" }, "\u062A\u0627 \u0633\u0627\u0639\u062A", h("select", { onchange: (e) => setPref("qto", Number(e.target.value)) }, Array.from({ length: 24 }, (_, i) => h("option", { value: i, selected: p.qto === i }, i + ":00"))))) : null));\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u062D\u0631\u06CC\u0645 \u062E\u0635\u0648\u0635\u06CC"), h("div", { class: "field" }, h("label", {}, "\u062D\u0633\u0627\u0628 \u062E\u0635\u0648\u0635\u06CC (\u067E\u0633\u062A\u200C\u0647\u0627 \u0641\u0642\u0637 \u0628\u0631\u0627\u06CC \u062F\u0646\u0628\u0627\u0644\u200C\u06A9\u0646\u0646\u062F\u06AF\u0627\u0646 \u062A\u0623\u06CC\u06CC\u062F\u0634\u062F\u0647)"), seg([[true, "\u062E\u0635\u0648\u0635\u06CC"], [false, "\u0639\u0645\u0648\u0645\u06CC"]], !!m.private, (v) => priv({ private: v }))), h("div", { class: "field" }, h("label", {}, "\u0646\u0645\u0627\u06CC\u0634 \u0622\u0646\u0644\u0627\u06CC\u0646/\u0622\u062E\u0631\u06CC\u0646 \u0628\u0627\u0632\u062F\u06CC\u062F \u0648 \u0631\u0633\u06CC\u062F \u062E\u0648\u0627\u0646\u062F\u0646"), seg([[false, "\u0647\u0645\u0647 \u0628\u0628\u06CC\u0646\u0646\u062F"], [true, "\u067E\u0646\u0647\u0627\u0646"]], !!m.hide_seen, (v) => priv({ hide_seen: v }))),\n    h("div", { class: "field" }, h("label", {}, "\u0686\u0647 \u06A9\u0633\u06CC \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u0628\u0647 \u0645\u0646 \u067E\u06CC\u0627\u0645 \u062E\u0635\u0648\u0635\u06CC \u0628\u062F\u0647\u062F\u061F"), seg([["all", "\u0647\u0645\u0647"], ["following", "\u0641\u0642\u0637 \u06A9\u0633\u0627\u0646\u06CC \u06A9\u0647 \u062F\u0646\u0628\u0627\u0644 \u0645\u06CC\u200C\u06A9\u0646\u0645"]], m.dm_policy, (v) => priv({ dm_policy: v }))), h("button", { class: "btn ghost block", onclick: closeFriendsDialog }, "\u062F\u0648\u0633\u062A\u0627\u0646 \u0646\u0632\u062F\u06CC\u06A9 (\u0627\u0633\u062A\u0648\u0631\u06CC)")));\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u0627\u0645\u0646\u06CC\u062A"), h("div", { class: "col", style: "gap:8px;flex:none" }, !m.jamil ? h("button", { class: "btn ghost", onclick: passwordDialog }, "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631") : h("p", { class: "sub wrap" }, "\u062D\u0633\u0627\u0628 \u0634\u0645\u0627 \u0628\u0627 \u062C\u0645\u06CC\u0644 \u0633\u0627\u062E\u062A\u0647 \u0634\u062F\u0647\u061B \u0631\u0645\u0632 \u0648 \u0648\u0631\u0648\u062F \u0631\u0627 \u062C\u0645\u06CC\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A \u0645\u06CC\u200C\u06A9\u0646\u062F."), !m.jamil ? h("button", { class: "btn ghost", onclick: twoFaDialog }, m.totp_on ? "\u062A\u0623\u06CC\u06CC\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC: \u0641\u0639\u0627\u0644 \u2714" : "\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u062A\u0623\u06CC\u06CC\u062F \u062F\u0648 \u0645\u0631\u062D\u0644\u0647\u200C\u0627\u06CC") : null, h("button", { class: "btn ghost", onclick: sessionsDialog }, "\u0646\u0634\u0633\u062A\u200C\u0647\u0627\u06CC \u0641\u0639\u0627\u0644 \u0648 \u062F\u0633\u062A\u06AF\u0627\u0647\u200C\u0647\u0627"), h("button", { class: "btn ghost", onclick: loginsDialog }, "\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u0648\u0631\u0648\u062F"), h("button", { class: "btn ghost", onclick: blocksDialog }, "\u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u0645\u0633\u062F\u0648\u062F"))));\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u062F\u0627\u062F\u0647\u200C\u0647\u0627 \u0648 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC"), h("div", { class: "field" }, h("label", {}, "\u062F\u0627\u0646\u0644\u0648\u062F \u062E\u0648\u062F\u06A9\u0627\u0631 \u062A\u0635\u0627\u0648\u06CC\u0631"), seg([[true, "\u0631\u0648\u0634\u0646"], [false, "\u062E\u0627\u0645\u0648\u0634 (\u0635\u0631\u0641\u0647\u200C\u062C\u0648\u06CC\u06CC \u062F\u0631 \u0627\u06CC\u0646\u062A\u0631\u0646\u062A)"]], p.autodl !== false, (v) => setPref("autodl", v))), h("div", { class: "col", style: "gap:8px;flex:none" }, h("button", { class: "btn ghost", onclick: storageInfo }, "\u0641\u0636\u0627\u06CC \u0645\u0635\u0631\u0641\u06CC \u0645\u0646"), h("button", { class: "btn ghost", onclick: exportData }, "\u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0645\u0646 (JSON)"), h("button", { class: "btn ghost", onclick: () => { Object.keys(localStorage).filter((k) => k.startsWith("bix_draft_")).forEach((k) => localStorage.removeItem(k)); toast("\u067E\u06CC\u0634\u200C\u0646\u0648\u06CC\u0633\u200C\u0647\u0627 \u067E\u0627\u06A9 \u0634\u062F"); } }, "\u067E\u0627\u06A9\u200C\u06A9\u0631\u062F\u0646 \u062D\u0627\u0641\u0638\u0647 \u0645\u062D\u0644\u06CC (\u067E\u06CC\u0634\u200C\u0646\u0648\u06CC\u0633\u200C\u0647\u0627)"), h("button", { class: "btn ghost", onclick: () => confirmDialog("\u063A\u06CC\u0631\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u062D\u0633\u0627\u0628", "\u062D\u0633\u0627\u0628 \u0634\u0645\u0627 \u0627\u0632 \u062F\u06CC\u062F \u062F\u06CC\u06AF\u0631\u0627\u0646 \u067E\u0646\u0647\u0627\u0646 \u0645\u06CC\u200C\u0634\u0648\u062F. \u0628\u0627 \u0648\u0631\u0648\u062F \u062F\u0648\u0628\u0627\u0631\u0647 \u0641\u0639\u0627\u0644 \u0645\u06CC\u200C\u0634\u0648\u062F.", "me/deactivate", logoutLocal) }, "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u062D\u0633\u0627\u0628"), h("button", { class: "btn danger", onclick: () => confirmDialog("\u062D\u0630\u0641 \u062F\u0627\u0626\u0645\u06CC \u062D\u0633\u0627\u0628", "\u0647\u0645\u0647 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627 \u0648 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0634\u0645\u0627 \u0628\u0631\u0627\u06CC \u0647\u0645\u06CC\u0634\u0647 \u062D\u0630\u0641 \u0645\u06CC\u200C\u0634\u0648\u062F.", "me", logoutLocal) }, "\u062D\u0630\u0641 \u062F\u0627\u0626\u0645\u06CC \u062D\u0633\u0627\u0628"))));\n  s.append(h("div", { class: "card" }, h("h2", {}, "\u0631\u0627\u0647\u0646\u0645\u0627 \u0648 \u062F\u0631\u0628\u0627\u0631\u0647"), h("div", { class: "col", style: "gap:8px;flex:none" },\n    h("button", { class: "btn ghost", onclick: () => info("\u0645\u0631\u06A9\u0632 \u0631\u0627\u0647\u0646\u0645\u0627 \u0648 \u067E\u0631\u0633\u0634\u200C\u0647\u0627\u06CC \u0645\u062A\u062F\u0627\u0648\u0644", "\u2022 \u0628\u0631\u0627\u06CC \u0634\u0631\u0648\u0639 \u06AF\u0641\u062A\u06AF\u0648\u060C \u0646\u0627\u0645 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0637\u0631\u0641 \u0645\u0642\u0627\u0628\u0644 \u0631\u0627 \u062F\u0631 \u062A\u0628 \u067E\u06CC\u0627\u0645\u200C\u0631\u0633\u0627\u0646 \u062C\u0633\u062A\u062C\u0648 \u06A9\u0646\u06CC\u062F.\\n\u2022 \u0631\u0648\u06CC \u0647\u0631 \u067E\u06CC\u0627\u0645 \u0628\u0632\u0646\u06CC\u062F \u062A\u0627 \u067E\u0627\u0633\u062E\u060C \u0647\u062F\u0627\u06CC\u062A\u060C \u0633\u0646\u062C\u0627\u0642\u060C \u0648\u06CC\u0631\u0627\u06CC\u0634 \u0648 \u062D\u0630\u0641 \u0631\u0627 \u0628\u0628\u06CC\u0646\u06CC\u062F.\\n\u2022 \u062F\u0631 \u062A\u0628 \u0627\u062C\u062A\u0645\u0627\u0639\u06CC \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u06CC\u062F \u067E\u0633\u062A\u060C \u0631\u06CC\u0644\u0632 \u0648 \u0627\u0633\u062A\u0648\u0631\u06CC \u0645\u0646\u062A\u0634\u0631 \u06A9\u0646\u06CC\u062F.\\n\u2022 \u0645\u06CC\u0646\u06CC\u200C\u0627\u067E\u200C\u0647\u0627 \u062F\u0631 \u0645\u062D\u06CC\u0637 \u0627\u06CC\u0632\u0648\u0644\u0647 \u0627\u062C\u0631\u0627 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F \u0648 \u0641\u0642\u0637 \u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u062A\u0623\u06CC\u06CC\u062F\u0634\u062F\u0647 \u0631\u0627 \u062F\u0627\u0631\u0646\u062F.\\n\u2022 \u0628\u0631\u0648\u06A9\u06CC\u200C\u067E\u062F\u06CC\u0627 \u0648 \u0628\u0631\u0648\u06A9 \u0633\u0631\u0648\u06CC\u0633\u200C\u0647\u0627\u06CC \u0645\u0633\u062A\u0642\u0644\u06CC \u0647\u0633\u062A\u0646\u062F \u06A9\u0647 \u062F\u0627\u062E\u0644 \u0628\u0631\u0646\u0627\u0645\u0647 \u0628\u0627\u0632 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F.\\n\u2022 \u062A\u0645\u0627\u0633 \u062A\u0635\u0648\u06CC\u0631\u06CC \u0641\u0642\u0637 \u06CC\u06A9\u200C\u0628\u0647\u200C\u06CC\u06A9 \u0627\u0633\u062A \u0648 \u0631\u0648\u06CC \u0628\u0631\u062E\u06CC \u0634\u0628\u06A9\u0647\u200C\u0647\u0627 (NAT \u0633\u062E\u062A) \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A \u0648\u0635\u0644 \u0646\u0634\u0648\u062F.") }, "\u0631\u0627\u0647\u0646\u0645\u0627 \u0648 \u067E\u0631\u0633\u0634\u200C\u0647\u0627\u06CC \u0645\u062A\u062F\u0627\u0648\u0644"),\n    h("button", { class: "btn ghost", onclick: () => { const t = h("textarea", { rows: 4, maxlength: 500 }); const close = modal("\u06AF\u0632\u0627\u0631\u0634 \u0645\u0634\u06A9\u0644 / \u062A\u0645\u0627\u0633 \u0628\u0627 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC", field("\u0645\u0634\u06A9\u0644 \u06CC\u0627 \u067E\u06CC\u0627\u0645 \u062E\u0648\u062F \u0631\u0627 \u0628\u0646\u0648\u06CC\u0633\u06CC\u062F", t), h("button", { class: "btn block", onclick: async () => { try { await api("reports", { method: "POST", body: { kind: "user", target: "support", reason: t.value } }); close(); toast("\u0628\u0631\u0627\u06CC \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u062B\u0628\u062A \u0634\u062F"); } catch (e) { fail(e); } } }, "\u0627\u0631\u0633\u0627\u0644")); } }, "\u06AF\u0632\u0627\u0631\u0634 \u0645\u0634\u06A9\u0644 / \u062A\u0645\u0627\u0633 \u0628\u0627 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC"),\n    h("button", { class: "btn ghost", onclick: () => info("\u0634\u0631\u0627\u06CC\u0637 \u0627\u0633\u062A\u0641\u0627\u062F\u0647", TERMS) }, "\u0634\u0631\u0627\u06CC\u0637 \u0627\u0633\u062A\u0641\u0627\u062F\u0647"), h("button", { class: "btn ghost", onclick: () => info("\u062D\u0631\u06CC\u0645 \u062E\u0635\u0648\u0635\u06CC", PRIVACY) }, "\u0633\u06CC\u0627\u0633\u062A \u062D\u0631\u06CC\u0645 \u062E\u0635\u0648\u0635\u06CC"), h("button", { class: "btn ghost", onclick: () => info("\u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u0645\u062A\u0646\u200C\u0628\u0627\u0632", LICENSES) }, "\u0645\u062C\u0648\u0632\u0647\u0627\u06CC \u0645\u062A\u0646\u200C\u0628\u0627\u0632"),\n    h("button", { class: "btn ghost", onclick: () => info("\u062F\u0631\u0628\u0627\u0631\u0647 BIXAPP", "BIXAPP \u0646\u0633\u062E\u0647 \u06F1\u066B\u06F0\u066B\u06F0\\n\u0633\u0627\u062E\u062A\u0647\u200C\u0634\u062F\u0647 \u0631\u0648\u06CC Cloudflare Workers \u0648 D1.\\n\u0631\u0645\u0632\u06AF\u0630\u0627\u0631\u06CC \u0633\u0631\u062A\u0627\u0633\u0631\u06CC (E2E) \u0646\u062F\u0627\u0631\u062F\u061B \u0627\u0631\u062A\u0628\u0627\u0637\u200C\u0647\u0627 \u0628\u0627 HTTPS \u0627\u0645\u0646 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F.") }, "\u062F\u0631\u0628\u0627\u0631\u0647 BIXAPP (\u0646\u0633\u062E\u0647 \u06F1\u066B\u06F0\u066B\u06F0)"))));\n  if (m.admin) s.append(h("div", { class: "card" }, h("h2", {}, "\u0645\u062F\u06CC\u0631\u06CC\u062A"), h("button", { class: "btn", onclick: adminPanel }, "\u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A (\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627\u060C \u0627\u067E\u200C\u0647\u0627\u060C \u06A9\u0627\u0631\u0628\u0631\u0627\u0646)")));\n  s.append(h("div", { style: "padding:12px" }, h("button", { class: "btn danger block", onclick: async () => { try { await api("logout", { method: "POST" }); } catch {} logoutLocal(); } }, "\u062E\u0631\u0648\u062C \u0627\u0632 \u062D\u0633\u0627\u0628")));\n  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A")), s);\n}\n\n/* ---------- admin panel (visible only to users listed in ADMIN_USERNAMES) ---------- */\nasync function adminPanel(tab = "reports") {\n  try {\n    const body = [h("div", { class: "chips" }, [["reports", "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627"], ["apps", "\u0627\u067E\u200C\u0647\u0627\u06CC \u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631"], ["users", "\u06A9\u0627\u0631\u0628\u0631\u0627\u0646"], ["stats", "\u0622\u0645\u0627\u0631"]].map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(tab === k), onclick: () => adminPanel(k) }, l)))];\n    const act = (fn) => async () => { try { await fn(); adminPanel(tab); } catch (e) { fail(e); } };\n    if (tab === "reports") { const l = await api("admin/reports"); body.push(...(l.length ? l.map((r) => h("div", { class: "card", style: "margin:8px 0" }, h("b", {}, r.kind + " \xB7 " + r.target), h("div", { class: "sub wrap" }, "\u06AF\u0632\u0627\u0631\u0634\u200C\u062F\u0647\u0646\u062F\u0647: @" + (r.reporter || "\u061F") + " \xB7 \u0645\u0627\u0644\u06A9: @" + (r.owner || "\u061F")), r.preview ? h("div", { class: "wrap" }, "\xAB" + r.preview + "\xBB") : null, h("div", { class: "wrap" }, "\u062F\u0644\u06CC\u0644: " + r.reason),\n      h("div", { class: "seg", style: "margin-top:8px" }, h("button", { onclick: act(() => api("admin/reports/" + r.id, { method: "POST", body: { action: "dismiss" } })) }, "\u0631\u062F \u06AF\u0632\u0627\u0631\u0634"), r.kind !== "user" ? h("button", { onclick: act(() => api("admin/reports/" + r.id, { method: "POST", body: { action: "remove_content" } })) }, "\u062D\u0630\u0641 \u0645\u062D\u062A\u0648\u0627") : null, h("button", { onclick: act(() => api("admin/reports/" + r.id, { method: "POST", body: { action: "suspend_user" } })) }, "\u0645\u0633\u062F\u0648\u062F\u0633\u0627\u0632\u06CC \u06A9\u0627\u0631\u0628\u0631")))) : [h("div", { class: "center" }, "\u06AF\u0632\u0627\u0631\u0634 \u0628\u0627\u0632\u06CC \u0646\u06CC\u0633\u062A.")])); }\n    if (tab === "apps") { const l = await api("admin/apps"); body.push(...(l.length ? l.map((a) => h("div", { class: "card", style: "margin:8px 0" }, h("b", {}, a.icon + " " + a.name + (a.kind === "update" ? " (\u0646\u0633\u062E\u0647 \u062C\u062F\u06CC\u062F)" : " (\u062C\u062F\u06CC\u062F)")), h("div", { class: "sub wrap" }, "\u062A\u0648\u0633\u0639\u0647\u200C\u062F\u0647\u0646\u062F\u0647: @" + a.developer + " \xB7 \u0645\u062C\u0648\u0632\u0647\u0627: " + (a.permissions.join("\u060C ") || "\u0646\u062F\u0627\u0631\u062F") + " \xB7 " + a.size + " \u0646\u0648\u06CC\u0633\u0647"), h("pre", { style: "max-height:160px;overflow:auto;white-space:pre-wrap;direction:ltr;text-align:left;font-size:.75rem" }, a.code),\n      h("div", { class: "seg" }, h("button", { onclick: async () => { try { const t = await api(`apps/${a.id}/preview`, { method: "POST" }); closeModal(); const ov = $("#overlay"); ov.hidden = false; ov.replaceChildren(h("header", { class: "bar", style: "color:var(--ink)" }, h("h1", {}, "\u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 " + a.name), h("button", { class: "icon", onclick: () => { ov.hidden = true; ov.replaceChildren(); } }, "\u2715 \u0628\u0633\u062A\u0646")), h("iframe", { src: t.url, sandbox: "allow-scripts", title: a.name })); } catch (e) { fail(e); } } }, "\u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634"), h("button", { onclick: act(() => api(`admin/apps/${a.id}/approve`, { method: "POST" })) }, "\u062A\u0623\u06CC\u06CC\u062F"), h("button", { onclick: act(() => api(`admin/apps/${a.id}/reject`, { method: "POST" })) }, "\u0631\u062F")))) : [h("div", { class: "center" }, "\u0627\u067E\u06CC \u062F\u0631 \u0635\u0641 \u0628\u0631\u0631\u0633\u06CC \u0646\u06CC\u0633\u062A.")])); }\n    if (tab === "users") { const q = h("input", { placeholder: "\u062C\u0633\u062A\u062C\u0648\u06CC \u06A9\u0627\u0631\u0628\u0631\u2026" }), list = h("div", {}); const load = async () => { const u = await api("admin/users?q=" + encodeURIComponent(q.value)); list.replaceChildren(...u.map((x) => h("div", { class: "row" }, h("div", { class: "grow" }, h("div", {}, x.display_name || x.username, x.suspended ? " \u{1F6AB}" : ""), h("div", { class: "sub ltr" }, "@" + x.username + (x.jamil ? " \xB7 \u062C\u0645\u06CC\u0644" : ""))), h("button", { class: "btn sm " + (x.suspended ? "" : "danger"), onclick: async () => { try { await api(`admin/users/${x.username}/${x.suspended ? "unsuspend" : "suspend"}`, { method: "POST" }); load(); } catch (e) { fail(e); } } }, x.suspended ? "\u0631\u0641\u0639 \u0645\u0633\u062F\u0648\u062F\u06CC\u062A" : "\u0645\u0633\u062F\u0648\u062F")))); }; q.addEventListener("input", () => load().catch(fail)); body.push(q, list); load().catch(fail); }\n    if (tab === "stats") { const o = await api("admin/overview"); body.push(...[["\u06A9\u0627\u0631\u0628\u0631\u0627\u0646", o.users], ["\u0645\u0633\u062F\u0648\u062F\u0634\u062F\u0647", o.suspended], ["\u067E\u06CC\u0627\u0645\u200C\u0647\u0627", o.messages], ["\u067E\u0633\u062A\u200C\u0647\u0627", o.posts], ["\u06AF\u0632\u0627\u0631\u0634 \u0628\u0627\u0632", o.open_reports], ["\u0627\u067E \u062F\u0631 \u0627\u0646\u062A\u0638\u0627\u0631", o.pending_apps], ["\u062D\u062C\u0645 \u0641\u0627\u06CC\u0644\u200C\u0647\u0627 (MB)", (o.bytes / 1048576).toFixed(1)]].map(([l, v]) => h("div", { class: "row" }, h("div", { class: "grow" }, l), h("b", {}, v)))); }\n    modal("\u067E\u0646\u0644 \u0645\u062F\u06CC\u0631\u06CC\u062A", ...body);\n  } catch (e) { fail(e); }\n}\n\n/* ---------- embedded external services ---------- */\nfunction embed(key, title) {\n  const url = (S.cfg && S.cfg.links && S.cfg.links[key]) || LINKS[key], spin = h("div", { class: "spin", style: "position:absolute;inset:0" });\n  const f = h("iframe", { src: url, title, referrerpolicy: "no-referrer", allow: "clipboard-write; microphone" }); f.addEventListener("load", () => spin.remove());\n  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, title), h("a", { class: "btn ghost", href: url, target: "_blank", rel: "noopener" }, "\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u062F\u0631 \u0635\u0641\u062D\u0647 \u062C\u062F\u06CC\u062F")), h("div", { class: "col", style: "position:relative" }, f, spin),\n    h("div", { class: "sub wrap", style: "padding:4px 12px" }, "\u0627\u06AF\u0631 \u0635\u0641\u062D\u0647 \u062E\u0627\u0644\u06CC \u0645\u0627\u0646\u062F\u060C \u0633\u0631\u0648\u06CC\u0633 \u0646\u0645\u0627\u06CC\u0634 \u062F\u0627\u062E\u0644 \u0628\u0631\u0646\u0627\u0645\u0647 \u0631\u0627 \u0645\u0633\u062F\u0648\u062F \u06A9\u0631\u062F\u0647\u061B \xAB\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u062F\u0631 \u0635\u0641\u062D\u0647 \u062C\u062F\u06CC\u062F\xBB \u0631\u0627 \u0628\u0632\u0646\u06CC\u062F."));\n}\n/* ---------- shell ---------- */\nfunction render(scroll, focusId) {\n  const m = $("#main"), nav = $("#nav");\n  const hadFocus = typeof composer !== "undefined" && composer && document.activeElement === composer.ta, ss = hadFocus ? [composer.ta.selectionStart, composer.ta.selectionEnd] : null; // must be read BEFORE views are rebuilt (moving the composer blurs it)\n  if (!S.token) { nav.hidden = true; m.dataset.v = ""; m.replaceChildren(authView()); return; }\n  if (!S.me) { nav.hidden = true; m.replaceChildren(h("div", { class: "spin" })); api("me").then((u) => { S.me = u; Object.assign(S.prefs, u.prefs); applyPrefs(); loadFolders(); poll(); render(); }).catch((e) => { console.error("boot", e); if (!S.token) return; m.replaceChildren(h("div", { class: "center" }, "\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC: " + e.message, h("button", { class: "btn block", style: "margin-top:8px", onclick: () => render() }, "\u062A\u0644\u0627\u0634 \u062F\u0648\u0628\u0627\u0631\u0647"))); }); return; }\n  nav.hidden = false;\n  const unread = S.rooms.reduce((a, r) => a + (r.muted ? 0 : r.unread), 0);\n  nav.replaceChildren(...TABS.map(([k, l]) => h("button", { "aria-current": String(S.tab === k), onclick: () => { S.tab = k; render(); } }, svg(I[k]), l, k === "chat" && unread ? h("span", { class: "badge" }, unread) : k === "social" && S.soc.notif ? h("span", { class: "badge" }, S.soc.notif) : null)));\n  document.title = (unread ? `(${unread}) ` : "") + "BIXAPP";\n  const old = m.querySelector("#scroll"), stick = !old || old.scrollHeight - old.scrollTop - old.clientHeight < 90, oldTop = old ? old.scrollTop : 0, t = S.tab;\n  if ((t === "brokipedia" || t === "brok") && m.dataset.v === t) return;\n  if (S.tab !== "social" || S.soc.sub !== "reels") document.querySelectorAll(".reels video").forEach((v) => v.pause());\n  const v = t === "chat" ? (S.room ? chatView() : chatList()) : t === "social" ? socialView() : t === "apps" ? appsView() : t === "brokipedia" ? embed("brokipedia", "\u0628\u0631\u0648\u06A9\u06CC\u200C\u067E\u062F\u06CC\u0627") : t === "brok" ? embed("brok", "\u0628\u0631\u0648\u06A9") : settings();\n  m.dataset.v = t === "brokipedia" || t === "brok" ? t : ""; m.replaceChildren(v);\n  if (hadFocus && composer.isConnected) { composer.ta.focus({ preventScroll: true }); try { composer.ta.setSelectionRange(ss[0], ss[1]); } catch {} }\n  if (focusId) { const i = document.getElementById(focusId); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch {} } }\n  const ns = m.querySelector("#scroll"); if (ns) ns.scrollTop = scroll || (stick && old) ? ns.scrollHeight : oldTop;\n}\ndocument.addEventListener("visibilitychange", () => { if (!document.hidden && S.room && S.token) api(`rooms/${S.room.id}/read`, { method: "POST" }).then(loadRooms).catch(() => {}); });\nasync function boot() {\n  applyPrefs();\n  try { S.cfg = await api("config", { noauth: true }); } catch { S.cfg = { jamil: false, password_register: true }; }\n  const hash = location.hash.slice(1), q = new URLSearchParams(hash);\n  if (q.get("ticket")) { history.replaceState(null, "", location.pathname); try { const r = await api("auth/ticket", { method: "POST", noauth: true, body: { ticket: q.get("ticket") } }); S.token = r.token; localStorage.setItem("bix_token", r.token); } catch (e) { S.authMsg = e.message; } }\n  else if (q.get("error")) { S.authMsg = q.get("error"); history.replaceState(null, "", location.pathname); }\n  render();\n  if (S.token && q.get("join")) { const code = q.get("join"); history.replaceState(null, "", location.pathname); try { const info = await api("join/" + encodeURIComponent(code)); if (confirm(`\u0628\u0647 \xAB${info.title}\xBB (${info.members} \u0639\u0636\u0648) \u0628\u067E\u06CC\u0648\u0646\u062F\u06CC\u062F\u061F`)) { const r = await api("join/" + encodeURIComponent(code), { method: "POST" }); await loadRooms(); openRoom(r); } } catch (e) { fail(e); } }\n}\nboot();\n', "icon": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#2a3fa8"/><text x="32" y="43" font-size="30" font-family="system-ui" font-weight="800" fill="#fff" text-anchor="middle">B<tspan fill="#f2a93b">X</tspan></text></svg>\n' };

// src/index.js
var DEF_BROKIPEDIA = "https://brokipedia.code-barman.worker.dev";
var DEF_BROK = "https://brok.code-barman.worker.dev";
var links = (env) => ({ brokipedia: env.BROKIPEDIA_URL || DEF_BROKIPEDIA, brok: env.BROK_URL || DEF_BROK });
var routes = [];
var add = (method, path, fn, pub = false) => routes.push({ method, pub, fn, re: new RegExp("^" + path.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$") });
add("GET", "/api/config", async (c) => json({ jamil: jamilOn(c.env), password_register: !jamilOn(c.env), links: links(c.env), max_upload_mb: (c.env.MEDIA ? MAX_R2 : MAX_D1) / 1048576, r2: !!c.env.MEDIA, turn: turnOn(c.env), moderation: moderationOn(c.env) }), true);
add("POST", "/api/register", register, true);
add("POST", "/api/login", login, true);
add("GET", "/api/auth/jamil/start", jamilStart, true);
add("GET", "/api/auth/jamil/callback", jamilCallback, true);
add("POST", "/api/auth/ticket", exchangeTicket, true);
add("POST", "/api/logout", logout);
add("GET", "/api/me", me);
add("PATCH", "/api/me", me);
add("DELETE", "/api/me", deleteAccount);
add("PATCH", "/api/me/prefs", prefs);
add("PATCH", "/api/me/privacy", privacy);
add("POST", "/api/me/password", changePassword);
add("POST", "/api/me/deactivate", deactivate);
add("GET", "/api/me/export", exportData);
add("GET", "/api/me/storage", storage);
add("GET", "/api/me/logins", logins);
add("POST", "/api/me/2fa/setup", totpSetup);
add("POST", "/api/me/2fa/enable", totpEnable);
add("POST", "/api/me/2fa/disable", totpDisable);
add("GET", "/api/sessions", sessions);
add("DELETE", "/api/sessions/:id", revokeSession);
add("GET", "/api/events", pollHandler(deliverDue));
add("GET", "/api/users", searchUsers);
add("GET", "/api/users/:username", profile);
add("POST", "/api/users/:username/block", toggleBlock);
add("GET", "/api/blocks", listBlocks);
add("POST", "/api/reports", report);
add("GET", "/api/rooms", listRooms);
add("POST", "/api/rooms", createRoom);
add("GET", "/api/rooms/saved", savedRoom);
add("PATCH", "/api/rooms/:id", patchRoom);
add("POST", "/api/rooms/:id/members", addMember);
add("DELETE", "/api/rooms/:id/members/:username", removeMember);
add("GET", "/api/rooms/:id/messages", listMessages);
add("POST", "/api/rooms/:id/messages", sendMessage);
add("GET", "/api/rooms/:id/scheduled", listScheduled);
add("POST", "/api/rooms/:id/polls", sendPoll);
add("POST", "/api/rooms/:id/read", markRead);
add("POST", "/api/rooms/:id/typing", typing);
add("GET", "/api/rooms/:id/stats", stats);
add("POST", "/api/rooms/:id/invite", makeInvite);
add("POST", "/api/rooms/:id/join", joinPublic);
add("GET", "/api/join/:code", inviteInfo);
add("POST", "/api/join/:code", joinInvite);
add("GET", "/api/discover", discover);
add("PATCH", "/api/messages/:id", editMessage);
add("DELETE", "/api/messages/:id", deleteMessage);
add("POST", "/api/messages/:id/react", react);
add("POST", "/api/messages/:id/pin", pin);
add("POST", "/api/messages/:id/forward", forward);
add("POST", "/api/messages/:id/vote", vote);
add("GET", "/api/messages/:id/comments", comments);
add("POST", "/api/messages/:id/comments", comments);
add("GET", "/api/folders", folders);
add("POST", "/api/folders", folders);
add("PATCH", "/api/folders/:id", folderItem);
add("DELETE", "/api/folders/:id", folderItem);
add("GET", "/api/stickers", stickers);
add("POST", "/api/stickers", stickers);
add("DELETE", "/api/stickers/:id", deleteSticker);
add("POST", "/api/upload", upload);
add("GET", "/api/media/:key", media, true);
add("GET", "/api/ice", ice);
add("POST", "/api/calls", startCall);
add("GET", "/api/calls", history);
add("POST", "/api/calls/:id/signal", signal);
add("POST", "/api/calls/:id/status", setStatus);
add("POST", "/api/users/:username/follow", follow);
add("GET", "/api/follow-requests", requests);
add("POST", "/api/follow-requests/:username/:action", answerRequest);
add("GET", "/api/users/:username/posts", userPosts);
add("GET", "/api/users/:username/highlights", highlights);
add("POST", "/api/posts", createPost);
add("GET", "/api/feed", feed);
add("GET", "/api/bookmarks", bookmarks);
add("GET", "/api/posts/:id", postDetail);
add("PATCH", "/api/posts/:id", postDetail);
add("DELETE", "/api/posts/:id", postDetail);
add("POST", "/api/posts/:id/like", like);
add("POST", "/api/posts/:id/bookmark", bookmark);
add("GET", "/api/posts/:id/comments", postComments);
add("POST", "/api/posts/:id/comments", postComments);
add("DELETE", "/api/comments/:id", deleteComment);
add("GET", "/api/explore", explore);
add("GET", "/api/explore/search", exploreSearch);
add("GET", "/api/tags/:tag/posts", tagPosts);
add("GET", "/api/notifications", notifications);
add("POST", "/api/notifications/read", readNotifications);
add("POST", "/api/stories", createStory);
add("GET", "/api/stories", stories);
add("POST", "/api/stories/:id/view", viewStory);
add("GET", "/api/stories/:id/viewers", storyViewers);
add("DELETE", "/api/stories/:id", deleteStory);
add("POST", "/api/stories/:id/highlight", highlightStory);
add("POST", "/api/stories/:id/reply", replyStory);
add("GET", "/api/close-friends", closeFriends);
add("POST", "/api/close-friends/:username", toggleCloseFriend);
add("GET", "/api/apps", listApps);
add("POST", "/api/apps", publishApp);
add("GET", "/api/apps/:id", appDetail);
add("PUT", "/api/apps/:id", updateApp);
add("DELETE", "/api/apps/:id", deleteApp);
add("POST", "/api/apps/:id/install", installApp);
add("DELETE", "/api/apps/:id/install", uninstallApp);
add("POST", "/api/apps/:id/open", openApp);
add("POST", "/api/apps/:id/rate", rateApp);
add("POST", "/api/apps/:id/fav", favApp);
for (const m of ["GET", "PUT", "DELETE"]) add(m, "/api/apps/:id/kv/:key", kv);
add("GET", "/run/:id", runApp, true);
add("POST", "/api/apps/:id/preview", previewTicket);
add("GET", "/api/admin/overview", overview);
add("GET", "/api/admin/reports", reports);
add("POST", "/api/admin/reports/:id", actReport);
add("GET", "/api/admin/apps", pendingApps);
add("POST", "/api/admin/apps/:id/:action", actApp);
add("GET", "/api/admin/users", users);
add("POST", "/api/admin/users/:username/:action", actUser);
add("GET", "/api/health", async () => json({ ok: true, time: Date.now() }), true);
add("GET", "/api/users/:username/followers", (c) => followList({ ...c, params: { ...c.params, kind: "followers" } }));
add("GET", "/api/users/:username/following", (c) => followList({ ...c, params: { ...c.params, kind: "following" } }));
var ready;
var ensureSchema = (env) => ready ??= (async () => {
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  const v = await env.DB.prepare("SELECT v FROM meta WHERE k='schema'").first();
  if (!v || v.v !== SCHEMA_VERSION) {
    for (const m of MIGRATIONS) {
      try {
        await env.DB.prepare(m).run();
      } catch (e) {
        if (!/duplicate column/i.test(String(e?.message))) throw e;
      }
    }
    await env.DB.prepare("INSERT INTO meta(k,v) VALUES('schema',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(SCHEMA_VERSION).run();
  }
  await seed(env);
})().catch((e) => {
  ready = void 0;
  throw e;
});
var page = (env, body, type) => {
  const l = links(env), o = (u) => {
    try {
      return new URL(u).origin;
    } catch {
      return "";
    }
  };
  return new Response(body, { headers: {
    "content-type": type,
    "cache-control": type.startsWith("text/html") ? "no-cache" : "public, max-age=300",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "content-security-policy": `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-src 'self' ${o(l.brokipedia)} ${o(l.brok)}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'`,
    "permissions-policy": "camera=(self), microphone=(self), geolocation=(self)"
  } });
};
var index_default = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (!url.pathname.startsWith("/api/") && !url.pathname.startsWith("/run/")) {
        if (url.pathname === "/app.js") return page(env, ASSETS.js, "text/javascript; charset=utf-8");
        if (url.pathname === "/app.css") return page(env, ASSETS.css, "text/css; charset=utf-8");
        if (url.pathname === "/favicon.svg") return page(env, ASSETS.icon, "image/svg+xml");
        return page(env, ASSETS.html, "text/html; charset=utf-8");
      }
      await ensureSchema(env);
      const user = await authenticate(env, req, url);
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = r.re.exec(url.pathname);
        if (!m) continue;
        if (!r.pub && !user) return json({ error: "\u0627\u0628\u062A\u062F\u0627 \u0648\u0627\u0631\u062F \u062D\u0633\u0627\u0628 \u062E\u0648\u062F \u0634\u0648\u06CC\u062F" }, 401);
        return await r.fn({ env, req, url, user, params: m.groups || {}, wait: (p) => ctx.waitUntil(Promise.resolve(p).catch((e) => console.error("bg", e?.message))) });
      }
      return json({ error: "\u0645\u0633\u06CC\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F" }, 404);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error("unhandled", e?.stack || e);
      return json({ error: "\u062E\u0637\u0627\u06CC \u062F\u0627\u062E\u0644\u06CC \u0633\u0631\u0648\u0631" }, 500);
    }
  }
};
export {
  index_default as default
};
