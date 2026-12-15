const SEC = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
export const bad = (msg, status = 400) => { throw new HttpError(status, msg); };
export const json = (data, status = 200, extra = {}) => new Response(status === 204 ? null : JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SEC, ...extra } });
export async function readJson(req, max = 20000) {
  const t = await req.text();
  if (t.length > max) bad("درخواست بیش از حد بزرگ است", 413);
  if (!t) return {};
  try { const d = JSON.parse(t); return d && typeof d === "object" ? d : bad("بدنه نامعتبر است"); } catch (e) { if (e instanceof HttpError) throw e; return bad("بدنه درخواست JSON معتبر نیست"); }
}
export const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
export async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256));
}
export function safeEq(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const COMMON = new Set(["password", "12345678", "123456789", "qwertyui", "11111111", "iloveyou", "abc12345", "password1"]);
export function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 8) bad("رمز عبور باید حداقل ۸ نویسه باشد");
  if (pw.length > 128) bad("رمز عبور بیش از حد طولانی است");
  if (/^\d+$/.test(pw) || COMMON.has(pw.toLowerCase())) bad("رمز عبور بیش از حد ساده است");
}
export async function limit(env, key, max, windowSec = 60) {
  const w = Math.floor(Date.now() / 1000 / windowSec);
  const r = await env.DB.prepare("INSERT INTO ratelimit(k,w,c) VALUES(?1,?2,1) ON CONFLICT(k) DO UPDATE SET c=CASE WHEN w=?2 THEN c+1 ELSE 1 END, w=?2 RETURNING c").bind(key, w).first();
  if (r.c > max) bad("تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کنید", 429);
}
export const ip = (req) => req.headers.get("cf-connecting-ip") || "local";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function b64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
export function unb64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
export const ph = (a) => a.map(() => "?").join(",");
