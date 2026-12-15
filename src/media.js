import { bad, json, rand, str, limit, b64, unb64 } from "./util.js";
// Storage: if an R2 bucket is bound as MEDIA, files go there (up to 50 MB). Otherwise they are stored in D1 as base64 chunks (up to 8 MB).
export const MAX_D1 = 8 * 1024 * 1024, MAX_R2 = 50 * 1024 * 1024; const CHUNK = 400 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp4", "video/mp4", "video/webm", "text/plain", "application/zip"]);
const INLINE = (m) => /^(image|audio|video)\//.test(m);
const MAGIC = { "image/png": [0x89, 0x50, 0x4e, 0x47], "image/jpeg": [0xff, 0xd8, 0xff], "image/gif": [0x47, 0x49, 0x46], "application/pdf": [0x25, 0x50, 0x44, 0x46] };
export async function saveUpload(env, userId, buf, mime, name) {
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
export async function purgeUserFiles(env, userId) {
  const keys = (await env.DB.prepare("SELECT key FROM uploads WHERE user_id=? AND store='r2'").bind(userId).all()).results.map((r) => r.key);
  if (env.MEDIA) for (let i = 0; i < keys.length; i += 500) await env.MEDIA.delete(keys.slice(i, i + 500));
}
export async function upload(c) {
  await limit(c.env, "up:" + c.user.id, 30);
  const max = c.env.MEDIA ? MAX_R2 : MAX_D1, mb = max / 1048576;
  const mime = (c.req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED.has(mime)) bad("نوع فایل مجاز نیست", 415);
  if (Number(c.req.headers.get("content-length") || 0) > max) bad(`حجم فایل بیش از ${mb} مگابایت است`, 413);
  const buf = await c.req.arrayBuffer();
  if (!buf.byteLength) bad("فایل خالی است");
  if (buf.byteLength > max) bad(`حجم فایل بیش از ${mb} مگابایت است`, 413);
  const magic = MAGIC[mime], head = new Uint8Array(buf.slice(0, 4));
  if (magic && !magic.every((b, i) => head[i] === b)) bad("محتوای فایل با نوع اعلام‌شده نمی‌خواهد", 415);
  let name = "file"; try { name = decodeURIComponent(c.req.headers.get("x-filename") || "file"); } catch {}
  name = str(name, 100).replace(/[\r\n"\\/]/g, "_") || "file";
  const key = await saveUpload(c.env, c.user.id, buf, mime, name);
  return json({ key, mime, name, size: buf.byteLength }, 201);
}
// Keys are 128-bit random, so <img>/<audio>/<video> can load them without auth headers.
export async function media(c) {
  if (!/^[a-f0-9]{32}$/.test(c.params.key)) bad("پیدا نشد", 404);
  const meta = await c.env.DB.prepare("SELECT mime,name,size,store FROM uploads WHERE key=?").bind(c.params.key).first();
  if (!meta) bad("پیدا نشد", 404);
  const h = { "content-type": meta.mime, "x-content-type-options": "nosniff", "cache-control": "private, max-age=86400", "accept-ranges": "bytes",
    "content-security-policy": "default-src 'none'; sandbox", "content-disposition": `${INLINE(meta.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(meta.name)}` };
  const m = /^bytes=(\d*)-(\d*)$/.exec(c.req.headers.get("range") || "");
  let s = 0, e = meta.size - 1, ranged = false;
  if (m && (m[1] || m[2])) {
    s = m[1] ? Number(m[1]) : meta.size - Number(m[2]); e = m[1] && m[2] ? Number(m[2]) : meta.size - 1; e = Math.min(e, meta.size - 1); ranged = true;
    if (s > e || s >= meta.size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${meta.size}` } });
  }
  let body;
  if (meta.store === "r2") {
    if (!c.env.MEDIA) bad("فضای ذخیره‌سازی فایل در دسترس نیست", 503);
    const obj = await c.env.MEDIA.get(c.params.key, ranged ? { range: { offset: s, length: e - s + 1 } } : undefined);
    if (!obj) bad("پیدا نشد", 404); body = obj.body;
  } else {
    const rows = (await c.env.DB.prepare("SELECT data FROM blobs WHERE key=? ORDER BY idx").bind(c.params.key).all()).results;
    const all = new Uint8Array(meta.size); let o = 0; for (const r of rows) { const u = unb64(r.data); all.set(u, o); o += u.length; }
    body = ranged ? all.subarray(s, e + 1) : all;
  }
  return new Response(body, { status: ranged ? 206 : 200, headers: { ...h, ...(ranged ? { "content-range": `bytes ${s}-${e}/${meta.size}` } : {}), "content-length": String(e - s + 1) } });
}
export async function storage(c) {
  const r = await c.env.DB.prepare("SELECT COALESCE(SUM(size),0) bytes, COUNT(*) files FROM uploads WHERE user_id=?").bind(c.user.id).first();
  return json(r);
}
