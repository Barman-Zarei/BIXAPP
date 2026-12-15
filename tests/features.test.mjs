import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { makeServer, PW } from "./helpers.mjs";
// Mock Cloudflare TURN credentials API
const TURN = 8841; let turnCalls = []; 
const turn = http.createServer(async (req, res) => { let b = ""; for await (const c of req) b += c; turnCalls.push({ url: req.url, auth: req.headers.authorization, body: b });
  if (req.headers.authorization !== "Bearer tok") { res.writeHead(401); return res.end("{}"); }
  res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ iceServers: [{ urls: ["stun:stun.cloudflare.com:3478", "turn:turn.cloudflare.com:3478?transport=udp"], username: "u123", credential: "c456" }] })); });
const S = makeServer(8840, { ADMIN_USERNAMES: "boss, Chief", TURN_KEY_ID: "kid", TURN_KEY_API_TOKEN: "tok", TURN_API_BASE: `http://localhost:${TURN}` }, "wrangler.r2.jsonc"); const { call, reg } = S;
before(async () => { await new Promise((r) => turn.listen(TURN, r)); await S.start(); }); after(() => { S.stop(); turn.close(); });

test("R2 storage: >8 MB file accepted, round-trips, Range works, config advertises limits, purge on account deletion", async () => {
  const cfg = (await call("/api/config")).d; assert.equal(cfg.r2, true); assert.equal(cfg.max_upload_mb, 50); assert.equal(cfg.moderation, true); assert.equal(cfg.turn, true);
  const t = await reg("r2user"); const big = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from(Array.from({ length: 12_000_000 }, (_, i) => (i * 7) % 253))]);
  const up = await S.upload(t, big, "image/png", "big.png"); assert.equal(up.size, big.length);
  const r = await fetch(`${S.B}/api/media/${up.key}`); assert.equal(r.status, 200); assert.ok(Buffer.from(await r.arrayBuffer()).equals(big), "12 MB round trip identical");
  const rg = await fetch(`${S.B}/api/media/${up.key}`, { headers: { range: "bytes=5-14" } }); assert.equal(rg.status, 206); assert.equal(rg.headers.get("content-range"), `bytes 5-14/${big.length}`); assert.ok(Buffer.from(await rg.arrayBuffer()).equals(big.subarray(5, 15)));
  assert.equal((await fetch(`${S.B}/api/media/${up.key}`, { headers: { range: "bytes=999999999-" } })).status, 416);
  assert.equal((await call("/api/upload", { method: "POST", token: t, raw: Buffer.alloc(51 * 1024 * 1024, 1), headers: { "content-type": "application/zip" } })).s, 413);
  assert.equal((await call("/api/me", { method: "DELETE", token: t, body: { password: PW } })).s, 204);
  assert.equal((await fetch(`${S.B}/api/media/${up.key}`)).status, 404, "file gone after account deletion");
});
test("TURN: /api/ice returns Cloudflare TURN credentials via the credentials API (auth + ttl), cached", async () => {
  const t = await reg("turnuser"); turnCalls = [];
  const r = (await call("/api/ice", { token: t })).d; assert.equal(r.turn, true);
  const t1 = r.iceServers.find((s) => s.username === "u123"); assert.ok(t1 && t1.credential === "c456" && t1.urls.some((u) => u.startsWith("turn:")));
  assert.ok(r.iceServers.some((s) => String(s.urls).includes("stun:")));
  assert.equal(turnCalls[0].url, "/v1/turn/keys/kid/credentials/generate-ice-servers"); assert.equal(turnCalls[0].auth, "Bearer tok"); assert.equal(JSON.parse(turnCalls[0].body).ttl, 86400);
  await call("/api/ice", { token: t }); assert.equal(turnCalls.length, 1, "credentials cached"); assert.equal((await call("/api/ice")).s, 401);
});
test("admin: only listed admins; overview; app review (new + update) with preview ticket; reports → remove/suspend; user suspension", async () => {
  const boss = await reg("boss"), dev = await reg("devx"), u = await reg("userx"), html = "<!doctype html><body>v1</body>";
  assert.equal((await call("/api/me", { token: boss })).d.admin, true); assert.equal((await call("/api/me", { token: u })).d.admin, false);
  for (const p of ["/api/admin/overview", "/api/admin/reports", "/api/admin/apps", "/api/admin/users"]) assert.equal((await call(p, { token: u })).s, 403);
  assert.equal((await call("/api/admin/overview", { token: boss })).d.users >= 3, true);
  // new app goes to review
  const app = (await call("/api/apps", { method: "POST", token: dev, body: { name: "اپ بررسی", html, permissions: ["profile"] } })).d; assert.equal(app.status, "pending");
  assert.equal((await call("/api/apps?q=" + encodeURIComponent("بررسی"), { token: u })).d.length, 0, "hidden from others"); assert.equal((await call("/api/apps/" + app.id, { token: u })).s, 404);
  assert.equal((await call("/api/apps/" + app.id, { token: dev })).d.status, "pending"); assert.equal((await fetch(`${S.B}/run/${app.id}`)).status, 404, "pending app not public");
  assert.equal((await call(`/api/apps/${app.id}/install`, { method: "POST", token: u, body: {} })).s, 404);
  const tk = (await call(`/api/apps/${app.id}/preview`, { method: "POST", token: dev })).d.url; assert.equal((await call(`/api/apps/${app.id}/preview`, { method: "POST", token: u })).s, 404);
  assert.equal((await fetch(S.B + tk)).status, 200); assert.equal((await fetch(S.B + tk)).status, 404, "preview ticket is single-use");
  const q = (await call("/api/admin/apps", { token: boss })).d; assert.equal(q[0].kind, "new"); assert.ok(q[0].code.includes("v1"));
  assert.equal((await call(`/api/admin/apps/${app.id}/approve`, { method: "POST", token: boss })).s, 200);
  assert.equal((await call("/api/apps/" + app.id, { token: u })).s, 200); assert.equal((await fetch(`${S.B}/run/${app.id}`)).status, 200);
  await call(`/api/apps/${app.id}/install`, { method: "POST", token: u, body: { grant: ["profile"] } });
  // update goes to review but the live version keeps serving
  const up = (await call(`/api/apps/${app.id}`, { method: "PUT", token: dev, body: { name: "اپ بررسی", html: "<body>v2 NEW</body>", permissions: ["profile", "share"] } })).d; assert.equal(up.pending_review, true);
  assert.ok((await (await fetch(`${S.B}/run/${app.id}`)).text()).includes("v1")); const d = (await call("/api/apps/" + app.id, { token: dev })).d; assert.equal(d.update_pending, true); assert.equal(d.version, 1);
  const ptk = (await call(`/api/apps/${app.id}/preview`, { method: "POST", token: dev })).d.url; assert.ok((await (await fetch(S.B + ptk)).text()).includes("v2 NEW"));
  assert.equal((await call("/api/admin/apps", { token: boss })).d[0].kind, "update");
  await call(`/api/admin/apps/${app.id}/approve`, { method: "POST", token: boss });
  const after = (await call("/api/apps/" + app.id, { token: u })).d; assert.equal(after.version, 2); assert.deepEqual(after.permissions, ["profile", "share"]); assert.equal(after.update_available, true); assert.ok((await (await fetch(`${S.B}/run/${app.id}`)).text()).includes("v2 NEW"));
  const rej = (await call("/api/apps", { method: "POST", token: dev, body: { name: "ردشونده", html } })).d; await call(`/api/admin/apps/${rej.id}/reject`, { method: "POST", token: boss }); assert.equal((await call("/api/apps/" + rej.id, { token: dev })).d.status, "rejected");
  // admin-published apps skip review
  assert.equal((await call("/api/apps", { method: "POST", token: boss, body: { name: "اپ مدیر", html } })).d.status, "approved");
  // reports
  const r1 = await S.dm(u, "devx"); const m = (await S.send(dev, r1.id, { text: "پیام بد" })).d;
  await call("/api/reports", { method: "POST", token: u, body: { kind: "message", target: String(m.id), reason: "توهین" } });
  const rp = (await call("/api/admin/reports", { token: boss })).d.find((x) => x.target === String(m.id)); assert.equal(rp.owner, "devx"); assert.equal(rp.preview, "پیام بد");
  assert.equal((await call("/api/admin/reports/" + rp.id, { method: "POST", token: u, body: { action: "dismiss" } })).s, 403);
  assert.equal((await call("/api/admin/reports/" + rp.id, { method: "POST", token: boss, body: { action: "remove_content" } })).s, 200);
  assert.equal((await call(`/api/rooms/${r1.id}/messages`, { token: u })).d.results[0].deleted, true); assert.equal((await call("/api/admin/reports?status=closed", { token: boss })).d.some((x) => x.id === rp.id), true);
  // suspension
  await call("/api/reports", { method: "POST", token: u, body: { kind: "user", target: "devx", reason: "spam" } });
  const r2 = (await call("/api/admin/reports", { token: boss })).d.find((x) => x.target === "devx"); assert.equal((await call("/api/admin/reports/" + r2.id, { method: "POST", token: boss, body: { action: "suspend_user" } })).s, 200);
  assert.equal((await call("/api/me", { token: dev })).s, 401, "sessions revoked"); assert.equal((await call("/api/login", { method: "POST", body: { username: "devx", password: PW } })).s, 403);
  assert.equal((await call("/api/users/devx", { token: u })).s, 404, "hidden profile");
  assert.equal((await call("/api/admin/users/boss/suspend", { method: "POST", token: boss })).s, 400, "admins can't be suspended"); assert.equal((await call("/api/admin/users/bixapp/suspend", { method: "POST", token: boss })).s, 400);
  assert.equal((await call("/api/admin/users/devx/unsuspend", { method: "POST", token: boss })).s, 200); assert.equal((await call("/api/login", { method: "POST", body: { username: "devx", password: PW } })).s, 200);
  assert.ok((await call("/api/admin/users?q=dev", { token: boss })).d.some((x) => x.username === "devx"));
});
test("migrations are idempotent and built-in apps remain approved", async () => {
  const t = await reg("migr1"); const apps = (await call("/api/apps", { token: t })).d; assert.ok(apps.length >= 3 && apps.filter((a) => a.featured).every((a) => a.status === "approved"));
});
