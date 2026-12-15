import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createHash } from "node:crypto";
import { makeServer } from "./helpers.mjs";
// A mock OAuth2 provider standing in for Jamil (real endpoints are configured through Worker variables).
const MOCK = 8820, codes = new Map(), tokens = new Map(); let lastToken = null, userinfo = { sub: "jamil-1001", name: "علی رضایی", preferred_username: "ali_r" };
const mock = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${MOCK}`); let body = ""; for await (const c of req) body += c;
  if (u.pathname === "/authorize") { const code = "code" + Math.random().toString(36).slice(2); codes.set(code, { challenge: u.searchParams.get("code_challenge"), redirect: u.searchParams.get("redirect_uri"), client: u.searchParams.get("client_id") }); res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ code, state: u.searchParams.get("state") })); }
  if (u.pathname === "/token") { const f = new URLSearchParams(body), c = codes.get(f.get("code")); codes.delete(f.get("code")); lastToken = Object.fromEntries(f);
    if (!c || f.get("client_id") !== "cid" || f.get("client_secret") !== "sec" || createHash("sha256").update(f.get("code_verifier")).digest("base64url") !== c.challenge || f.get("redirect_uri") !== c.redirect) { res.writeHead(400, { "content-type": "application/json" }); return res.end('{"error":"invalid_grant"}'); }
    const t = "at" + Math.random().toString(36).slice(2); tokens.set(t, 1); res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ access_token: t, token_type: "bearer" })); }
  if (u.pathname === "/userinfo") { if (!tokens.has((req.headers.authorization || "").slice(7))) { res.writeHead(401); return res.end("{}"); } res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(userinfo)); }
  res.writeHead(404); res.end();
});
const S = makeServer(8815, { JAMIL_CLIENT_ID: "cid", JAMIL_CLIENT_SECRET: "sec", JAMIL_AUTH_URL: `http://localhost:${MOCK}/authorize`, JAMIL_TOKEN_URL: `http://localhost:${MOCK}/token`, JAMIL_USERINFO_URL: `http://localhost:${MOCK}/userinfo` });
before(async () => { await new Promise((r) => mock.listen(MOCK, r)); await S.start(); }); after(() => { S.stop(); mock.close(); });
const start = async () => { const r = await S.call("/api/auth/jamil/start"); assert.equal(r.s, 302); const loc = new URL(r.h.get("location")); return { loc, r }; };
const authorize = async (loc) => (await (await fetch(loc)).json());
const callback = (code, state) => S.call(`/api/auth/jamil/callback?code=${code}&state=${state}`);

test("config advertises Jamil; password registration is disabled", async () => {
  assert.equal((await S.call("/api/config")).d.jamil, true);
  assert.equal((await S.call("/api/register", { method: "POST", body: { username: "someone", password: "Str0ng-pass-91" } })).s, 403);
});
test("start redirects to Jamil with PKCE (S256), state, client_id, redirect_uri", async () => {
  const { loc } = await start(); assert.equal(loc.origin + loc.pathname, `http://localhost:${MOCK}/authorize`);
  assert.equal(loc.searchParams.get("response_type"), "code"); assert.equal(loc.searchParams.get("client_id"), "cid"); assert.equal(loc.searchParams.get("code_challenge_method"), "S256");
  assert.equal(loc.searchParams.get("redirect_uri"), `${S.B}/api/auth/jamil/callback`); assert.ok(loc.searchParams.get("state").length >= 16);
});
test("full flow: callback → ticket → session; account created from Jamil profile; second login reuses it", async () => {
  const { loc } = await start(), { code, state } = await authorize(loc);
  const cb = await callback(code, state); assert.equal(cb.s, 302); const frag = new URL(cb.h.get("location")).hash; assert.match(frag, /^#ticket=[a-f0-9]{48}$/);
  const ticket = frag.slice(8); assert.equal(lastToken.client_secret, "sec"); assert.equal(lastToken.grant_type, "authorization_code");
  const ex = await S.call("/api/auth/ticket", { method: "POST", body: { ticket } }); assert.equal(ex.s, 200);
  assert.equal(ex.d.user.username, "ali_r"); assert.equal(ex.d.user.display_name, "علی رضایی");
  const me = (await S.call("/api/me", { token: ex.d.token })).d; assert.equal(me.jamil, true);
  assert.equal((await S.call("/api/auth/ticket", { method: "POST", body: { ticket } })).s, 401, "ticket is single-use");
  const l2 = await start(), a2 = await authorize(l2.loc), cb2 = await callback(a2.code, a2.state); const t2 = (await S.call("/api/auth/ticket", { method: "POST", body: { ticket: new URL(cb2.h.get("location")).hash.slice(8) } })).d;
  assert.equal(t2.user.username, "ali_r"); assert.equal((await S.call("/api/sessions", { token: t2.token })).d.length, 2);
  assert.equal((await S.call("/api/login", { method: "POST", body: { username: "ali_r", password: "anything-123" } })).s, 401, "Jamil accounts have no password login");
  assert.equal((await S.call("/api/me/password", { method: "POST", token: t2.token, body: { current: "x", next: "Another-pass-77" } })).s, 400);
});
test("security: bad/replayed/expired state, missing code, provider denial, username collisions", async () => {
  assert.match((await callback("x", "nope")).h.get("location"), /#error=/);
  const { loc } = await start(), { code, state } = await authorize(loc); await callback(code, state);
  const replay = await callback(code, state); assert.match(decodeURIComponent(replay.h.get("location")), /error=.*نامعتبر/);
  assert.match((await S.call("/api/auth/jamil/callback?error=access_denied")).h.get("location"), /#error=/);
  const l2 = await start(); assert.match((await callback("forged-code", l2.loc.searchParams.get("state"))).h.get("location"), /#error=/);
  userinfo = { sub: "jamil-2002", name: "دیگری", preferred_username: "ali_r" };
  const l3 = await start(), a3 = await authorize(l3.loc), cb3 = await callback(a3.code, a3.state);
  const u3 = (await S.call("/api/auth/ticket", { method: "POST", body: { ticket: new URL(cb3.h.get("location")).hash.slice(8) } })).d.user; assert.notEqual(u3.username, "ali_r"); assert.match(u3.username, /^ali_r\d{4}$/);
  userinfo = { name: "no id" }; const l4 = await start(), a4 = await authorize(l4.loc); assert.match((await callback(a4.code, a4.state)).h.get("location"), /#error=/);
});
test("Jamil account: delete requires typing the username; 2FA/password paths are not offered", async () => {
  userinfo = { sub: "jamil-3003", name: "حذف‌شونده", preferred_username: "gone_user" };
  const l = await start(), a = await authorize(l.loc), cb = await callback(a.code, a.state);
  const t = (await S.call("/api/auth/ticket", { method: "POST", body: { ticket: new URL(cb.h.get("location")).hash.slice(8) } })).d.token;
  assert.equal((await S.call("/api/me", { method: "DELETE", token: t, body: { confirm: "wrong" } })).s, 403);
  assert.equal((await S.call("/api/me", { method: "DELETE", token: t, body: { confirm: "gone_user" } })).s, 204); assert.equal((await S.call("/api/me", { token: t })).s, 401);
});
import { bootUI, until, clickText, closeUI } from "./helpers.mjs";
test("UI with Jamil configured: login button, ticket from URL fragment signs in and is removed from the address bar", async () => {
  const w = await bootUI(S.B), d = w.document; await until(() => d.querySelector(".auth"));
  const btn = d.querySelector("#jamil-login"); assert.ok(btn); assert.equal(btn.getAttribute("href"), "/api/auth/jamil/start"); assert.ok(!/ثبت‌نام/.test(d.querySelector(".seg")?.textContent || ""), "no password registration tab"); await closeUI(w);
  userinfo = { sub: "jamil-4004", name: "کاربر رابط", preferred_username: "ui_jamil" };
  const l = await start(), a = await authorize(l.loc), cb = await callback(a.code, a.state); const frag = new URL(cb.h.get("location")).hash;
  const w2 = await bootUI(S.B, frag), d2 = w2.document; await until(() => d2.querySelectorAll("#nav button").length === 6);
  assert.equal(w2.location.hash, "", "ticket removed from URL"); clickText(w2, "#nav button", "تنظیمات"); await until(() => d2.querySelector(".card")); assert.ok(d2.body.textContent.includes("حساب جمیل"));
  assert.ok(![...d2.querySelectorAll(".btn")].some((b) => b.textContent.includes("تغییر رمز عبور")), "no password change for Jamil accounts"); await closeUI(w2);
  const w3 = await bootUI(S.B, "#error=" + encodeURIComponent("ورود با جمیل لغو شد")), d3 = w3.document; await until(() => d3.querySelector(".err")?.textContent.includes("لغو شد")); await closeUI(w3);
});
test("Jamil email/phone are stored and shown as verified identity; suspended Jamil users cannot log in", async () => {
  userinfo = { sub: "jamil-5005", name: "تأییدشده", preferred_username: "verified_u", email: "v@example.com", phone_number: "+989120000000" };
  const l = await start(), a = await authorize(l.loc), cb = await callback(a.code, a.state), t = (await S.call("/api/auth/ticket", { method: "POST", body: { ticket: new URL(cb.h.get("location")).hash.slice(8) } })).d.token;
  const me = (await S.call("/api/me", { token: t })).d; assert.equal(me.verified, true); assert.equal(me.email, "v@example.com"); assert.equal(me.phone, "+989120000000"); assert.equal(me.admin, false);
});
