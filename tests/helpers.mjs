import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
export const PW = "Str0ng-pass-91";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function makeServer(port, vars = {}, config = null) {
  const B = `http://localhost:${port}`, state = `/tmp/bixtest-${port}`; let proc, n = 0;
  const S = { B, port };
  S.start = async () => {
    try { await fetch(B + "/api/health"); throw new Error(`port ${port} already in use by a stale server`); } catch (e) { if (/stale/.test(e.message)) throw e; }
    rmSync(state, { recursive: true, force: true });
    const args = ["wrangler", "dev", ...(config ? ["-c", config] : []), "--port", String(port), "--persist-to", state, "--inspector-port", String(port + 1000), ...Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`])];
    proc = spawn("npx", args, { stdio: "ignore", detached: true });
    for (let i = 0; i < 120; i++) { try { if ((await fetch(B + "/api/health")).ok) return; } catch {} await sleep(500); }
    throw new Error("wrangler dev did not start");
  };
  S.stop = () => { try { process.kill(-proc.pid, "SIGKILL"); } catch { proc?.kill("SIGKILL"); } };
  S.call = async (path, { method = "GET", token, body, headers = {}, raw, ip } = {}) => {
    const r = await fetch(B + path, { method, redirect: "manual", headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: "Bearer " + token } : {}), "cf-connecting-ip": ip || "10.0.0." + (++n % 250), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
    const t = await r.text(); let d = t; try { d = JSON.parse(t); } catch {}
    return { s: r.status, d, h: r.headers };
  };
  S.reg = async (name, extra = {}) => { const r = await S.call("/api/register", { method: "POST", body: { username: name, password: PW, ...extra } }); assert.equal(r.s, 201, JSON.stringify(r.d)); return r.d.token; };
  S.dm = async (a, peer) => (await S.call("/api/rooms", { method: "POST", token: a, body: { username: peer } })).d;
  S.send = (t, rid, body) => S.call(`/api/rooms/${rid}/messages`, { method: "POST", token: t, body });
  S.cursor = async (t) => (await S.call("/api/events?after=-1", { token: t })).d.cursor;
  S.events = async (t, after, wait = true) => (await S.call(`/api/events?after=${after}${wait ? "&wait=1" : ""}`, { token: t })).d;
  S.png = (extra = 100) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(extra, 7)]);
  S.upload = async (t, buf = S.png(), mime = "image/png", name = "a.png") => { const r = await S.call("/api/upload", { method: "POST", token: t, raw: buf, headers: { "content-type": mime, "x-filename": encodeURIComponent(name) } }); assert.equal(r.s, 201, JSON.stringify(r.d)); return r.d; };
  return S;
}
export function totp(secret, t = Date.now()) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = ""; for (const ch of secret) bits += A.indexOf(ch).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = createHmac("sha1", key).update(c).digest(), o = h[19] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1000000).padStart(6, "0");
}
import { JSDOM, VirtualConsole } from "jsdom";
export async function bootUI(B, hash = "") {
  const html = await (await fetch(B + "/")).text();
  const vc = new VirtualConsole(); vc.on("jsdomError", (e) => console.error("JSDOM ERR", e.message)); vc.on("error", (...a) => console.error("PAGE ERR", ...a));
  const dom = new JSDOM(html, { virtualConsole: vc, url: B + "/" + hash, runScripts: "outside-only", pretendToBeVisual: true }), w = dom.window;
  w.matchMedia = () => ({ matches: false, addEventListener() {} }); const ac = new AbortController(); w.__stop = () => ac.abort(); w.fetch = (u, o) => fetch(new URL(u, B), { ...o, signal: ac.signal }); w.Notification = undefined; w.confirm = () => true; w.IntersectionObserver = class { observe() {} disconnect() {} };
  w.eval(await (await fetch(B + "/app.js")).text());
  return w;
}
export const until = async (fn, ms = 8000) => { const t0 = Date.now(); let last; while (Date.now() - t0 < ms) { try { const v = fn(); if (v) return v; } catch (e) { last = e; } await sleep(50); } throw new Error("UI condition timed out" + (last ? ": " + last.message : "")); };
export const clickText = (w, sel, text) => { const el = [...w.document.querySelectorAll(sel)].find((e) => e.textContent.includes(text)); if (!el) throw new Error(`no ${sel} containing "${text}"`); el.click(); return el; };
export const setVal = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); };

export const closeUI = async (w) => { w.__stop(); await sleep(150); w.close(); };
