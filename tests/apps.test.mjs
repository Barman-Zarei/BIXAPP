import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { makeServer } from "./helpers.mjs";
const S = makeServer(8816); const { call, reg } = S;
before(() => S.start()); after(() => S.stop());
const find = async (t, name) => (await call("/api/apps?q=" + encodeURIComponent(name), { token: t })).d.find((a) => a.name.includes(name));

test("seeded built-in apps, search, categories, sorting", async () => {
  const a = await reg("app1"); const all = (await call("/api/apps", { token: a })).d;
  assert.deepEqual(all.map((x) => x.name).sort(), ["سلام روز", "ماشین‌حساب", "یادداشت‌ها"].sort()); assert.ok(all.every((x) => x.featured && x.developer.username === "bixapp"));
  assert.equal((await call("/api/apps?category=games", { token: a })).d.length, 0); assert.equal((await call("/api/apps?category=tools", { token: a })).d.length, 1);
  assert.equal((await call("/api/apps?q=%25", { token: a })).d.length, 0); assert.equal((await call("/api/apps?sort=new", { token: a })).s, 200);
});
test("install with permission grants, open, storage KV (permission-gated), uninstall wipes data", async () => {
  const a = await reg("app2"), notes = await find(a, "یادداشت");
  assert.equal(notes.installed, false); assert.deepEqual(notes.permissions, ["storage"]);
  assert.equal((await call(`/api/apps/${notes.id}/open`, { method: "POST", token: a })).s, 409, "must install first");
  assert.equal((await call(`/api/apps/${notes.id}/kv/notes`, { method: "PUT", token: a, body: { value: "x" } })).s, 403);
  assert.deepEqual((await call(`/api/apps/${notes.id}/install`, { method: "POST", token: a, body: { grant: ["storage", "profile"] } })).d.granted, ["storage"], "only requested perms can be granted");
  assert.deepEqual((await call(`/api/apps/${notes.id}/open`, { method: "POST", token: a })).d.granted, ["storage"]);
  assert.equal((await call(`/api/apps/${notes.id}/kv/notes`, { method: "PUT", token: a, body: { value: JSON.stringify(["a"]) } })).s, 200);
  assert.equal((await call(`/api/apps/${notes.id}/kv/notes`, { token: a })).d.value, '["a"]'); assert.equal((await call(`/api/apps/${notes.id}/kv/bad key!`, { token: a })).s, 400);
  assert.equal((await call(`/api/apps/${notes.id}/kv/k`, { method: "PUT", token: a, body: { value: "z".repeat(20001) } })).s, 400);
  const b = await reg("app3"); await call(`/api/apps/${notes.id}/install`, { method: "POST", token: b, body: { grant: ["storage"] } }); assert.equal((await call(`/api/apps/${notes.id}/kv/notes`, { token: b })).d.value, null, "data is per-user");
  assert.equal((await call(`/api/apps/${notes.id}/install`, { method: "DELETE", token: a })).s, 204); assert.equal((await call(`/api/apps/${notes.id}/kv/notes`, { token: a })).s, 403);
  assert.equal((await call("/api/apps?scope=recent", { token: b })).d.length, 0);
});
test("ratings need usage, favorites, recents, detail with reviews", async () => {
  const a = await reg("app4"), calc = await find(a, "ماشین"); 
  assert.equal((await call(`/api/apps/${calc.id}/rate`, { method: "POST", token: a, body: { stars: 5 } })).s, 409);
  await call(`/api/apps/${calc.id}/install`, { method: "POST", token: a, body: {} }); await call(`/api/apps/${calc.id}/open`, { method: "POST", token: a });
  assert.equal((await call(`/api/apps/${calc.id}/rate`, { method: "POST", token: a, body: { stars: 6 } })).s, 400);
  assert.equal((await call(`/api/apps/${calc.id}/rate`, { method: "POST", token: a, body: { stars: 4, review: "خوب" } })).s, 200);
  assert.equal((await call(`/api/apps/${calc.id}/rate`, { method: "POST", token: a, body: { stars: 5, review: "عالی" } })).s, 200);
  const d = (await call(`/api/apps/${calc.id}`, { token: a })).d; assert.equal(d.rating, 5); assert.equal(d.ratings, 1); assert.equal(d.reviews[0].review, "عالی"); assert.equal(d.my_rating.stars, 5);
  assert.equal((await call(`/api/apps/${calc.id}/fav`, { method: "POST", token: a })).d.favorite, true); assert.equal((await call("/api/apps?scope=fav", { token: a })).d.length, 1);
  assert.equal((await call("/api/apps?scope=recent", { token: a })).d[0].id, calc.id); assert.equal((await call("/api/apps/99999", { token: a })).s, 404);
});
test("developers: publish, validation, limit, update → version bump → update_available, ownership, delete", async () => {
  const dev = await reg("dev1"), u = await reg("user9"), html = "<!doctype html><title>t</title><body>hi</body>";
  assert.equal((await call("/api/apps", { method: "POST", token: dev, body: { name: "a", html } })).s, 400); assert.equal((await call("/api/apps", { method: "POST", token: dev, body: { name: "اپ من", html: "x".repeat(150001) } })).s, 400);
  const id = (await call("/api/apps", { method: "POST", token: dev, body: { name: "اپ من", description: "d", icon: "🚀", category: "games", html, permissions: ["profile", "evil"] } })).d.id;
  const app = (await call(`/api/apps/${id}`, { token: u })).d; assert.deepEqual(app.permissions, ["profile"]); assert.equal(app.developer.username, "dev1");
  await call(`/api/apps/${id}/install`, { method: "POST", token: u, body: { grant: ["profile"] } });
  assert.equal((await call(`/api/apps/${id}`, { method: "PUT", token: u, body: { name: "هک", html } })).s, 404);
  assert.equal((await call(`/api/apps/${id}`, { method: "PUT", token: dev, body: { name: "اپ من ۲", html, permissions: ["profile", "share"] } })).d.version, 2);
  const upd = (await call(`/api/apps/${id}`, { token: u })).d; assert.equal(upd.update_available, true); assert.deepEqual(upd.granted, ["profile"]);
  assert.equal((await call(`/api/apps?scope=mine`, { token: dev })).d.length, 1);
  for (let i = 0; i < 4; i++) await call("/api/apps", { method: "POST", token: dev, body: { name: "اپ " + i, html } });
  assert.equal((await call("/api/apps", { method: "POST", token: dev, body: { name: "ششم", html } })).s, 409);
  assert.equal((await call(`/api/apps/${id}`, { method: "DELETE", token: u })).s, 404); assert.equal((await call(`/api/apps/${id}`, { method: "DELETE", token: dev })).s, 204);
});
test("sandbox runner page: SDK injected, locked-down CSP, no framing by others, public", async () => {
  const a = await reg("run1"), calc = await find(a, "ماشین"); const r = await fetch(`${S.B}/run/${calc.id}`);
  assert.equal(r.status, 200); const csp = r.headers.get("content-security-policy");
  for (const part of ["sandbox allow-scripts", "default-src 'none'", "connect-src 'none'", "frame-ancestors 'self'"]) assert.ok(csp.includes(part), part);
  const body = await r.text(); assert.ok(body.includes("window.bix=")); assert.ok(body.indexOf("window.bix=") < body.indexOf("<div id=d>"), "SDK before app code"); assert.equal((await fetch(`${S.B}/run/9999`)).status, 404);
  const dev = await reg("run2"), id = (await call("/api/apps", { method: "POST", token: dev, body: { name: "head test", html: "<html><head><title>x</title></head><body>b</body></html>" } })).d.id;
  assert.ok((await (await fetch(`${S.B}/run/${id}`)).text()).includes("<head><script>(function(){"));
});
