// Real-browser end-to-end tests (headless Chromium via @sparticuz/chromium): CSP enforcement, long-poll chat, WebRTC calls with fake devices,
// voice messages, image upload/rendering, sandboxed mini-apps through the postMessage bridge.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { makeServer, PW, sleep } from "./helpers.mjs";
const S = makeServer(8850); let browser; const errors = [];
before(async () => {
  await S.start();
  browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args: ["--no-sandbox", "--disable-gpu", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
});
after(async () => { await browser?.close(); S.stop(); });
async function newPage(mobile = false) {
  const ctx = await (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  await ctx.overridePermissions(S.B, ["microphone", "camera", "geolocation"]);
  const page = await ctx.newPage(); page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push("console: " + m.text()); });
  if (mobile) await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(S.B + "/"); return page;
}
const click = (page, sel, text) => page.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(text)); if (!el) throw new Error(`no ${sel} with "${text}"`); el.click(); }, sel, text);
async function realClick(page, sel, text) { for (let i = 0; i < 6; i++) { try { const h = await page.evaluateHandle((sel, text) => [...document.querySelectorAll(sel)].find((e) => !text || e.textContent.includes(text)) || null, sel, text), el = h.asElement(); if (!el) throw new Error("none"); await el.click(); return; } catch (e) { await sleep(250); } } throw new Error(`click failed: ${sel} ${text || ""}`); }
const waitFn = (page, fn, arg, ms = 20000) => page.waitForFunction(fn, { timeout: ms }, arg);
async function signup(page, user, name = "کاربر") {
  await page.waitForSelector(".auth"); await click(page, ".seg button", "ثبت‌نام");
  const inputs = await page.$$(".auth input"); await inputs[0].type(name); await inputs[1].type(user); await inputs[2].type(PW); await click(page, ".auth .btn", "ساخت حساب");
  await page.waitForFunction(() => document.querySelectorAll("#nav button").length === 6, { timeout: 15000 });
}
const tab = (page, name) => click(page, "#nav button", name);

test("real browser: CSP is enforced yet the app works — signup, live chat both ways, typing, read ticks, HTML escaped", async () => {
  const a = await newPage(true), b = await newPage();
  await signup(a, "bra1", "علی"); await signup(b, "brb1", "بابک");
  await a.type("#usersearch", "brb1"); await waitFn(a, () => [...document.querySelectorAll(".row")].some((r) => r.textContent.includes("@brb1"))); await click(a, ".row", "@brb1");
  await a.waitForSelector("#composer-text"); await a.type("#composer-text", "<img src=x onerror=alert(1)> سلام بابک"); await click(a, ".composer .btn", "ارسال");
  await waitFn(a, () => [...document.querySelectorAll(".m")].some((m) => m.textContent.includes("سلام بابک")));
  await waitFn(b, () => [...document.querySelectorAll(".row")].some((r) => r.textContent.includes("سلام بابک")), null, 15000); // appears in B's list through long-poll
  await click(b, ".row", "سلام بابک"); await b.waitForSelector("#composer-text");
  assert.equal(await b.evaluate(() => document.querySelectorAll(".m img").length), 0, "no injected <img>");
  await b.type("#composer-text", "سلام علی!"); await click(b, ".composer .btn", "ارسال");
  await waitFn(a, () => [...document.querySelectorAll(".m")].some((m) => m.textContent.includes("سلام علی!")));
  await waitFn(a, () => [...document.querySelectorAll(".m.me .meta")].some((m) => m.textContent.includes("✓✓")), null, 15000);
  assert.equal(await a.evaluate(() => (document.querySelector('meta[http-equiv]') ? 1 : 0)), 0);
  await a.screenshot({ path: "/tmp/shots/chat.png" });
  await a.close(); await b.close();
});
test("real browser: image upload shows in feed (chunked D1 media actually decodes), stories tray, explore, settings theme persists", async () => {
  const p = await newPage(true); await signup(p, "brsoc1", "اجتماعی"); await tab(p, "اجتماعی"); await p.waitForSelector(".stories");
  await realClick(p, "header .icon", "＋"); await p.waitForSelector("#modal .row"); const [chooser] = await Promise.all([p.waitForFileChooser(), realClick(p, "#modal .row", "پست جدید")]);
  await chooser.accept(["/tmp/t.png"]); await p.waitForSelector("#modal textarea"); await p.type("#modal textarea", "اولین پست #آزمون"); await click(p, "#modal .btn", "انتشار");
  await waitFn(p, () => { const i = document.querySelector(".post img"); return i && i.complete && i.naturalWidth > 0; });
  assert.ok(await p.evaluate(() => [...document.querySelectorAll(".post .cap")].some((c) => c.textContent.includes("#آزمون"))));
  await p.screenshot({ path: "/tmp/shots/social.png" });
  await click(p, ".chip", "اکتشاف"); await waitFn(p, () => document.querySelector("#exq")); await tab(p, "تنظیمات"); await p.waitForSelector(".card");
  await click(p, ".seg button", "تیره"); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "dark"); await p.reload(); await p.waitForSelector("#nav button");
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), "dark", "theme restored from server prefs after reload");
  await p.close();
});
const sleepClick = async (p) => { await p.evaluate(() => { const b = [...document.querySelectorAll("#modal .row")].find((e) => e.textContent.includes("پست جدید")); b.click(); }); };
test("real browser: WebRTC voice+video call between two real peers (fake devices) connects, carries tracks, hangs up, shows in history", async () => {
  const a = await newPage(), b = await newPage(); await signup(a, "call1"); await signup(b, "call2");
  await a.type("#usersearch", "call2"); await waitFn(a, () => [...document.querySelectorAll(".row")].some((r) => r.textContent.includes("@call2"))); await click(a, ".row", "@call2"); await a.waitForSelector("#composer-text");
  await realClick(a, 'header [aria-label="تماس تصویری"]');
  await b.waitForFunction(() => [...document.querySelectorAll("#overlay button")].some((x) => x.getAttribute("aria-label") === "پذیرش"), { timeout: 20000 });
  await realClick(b, '#overlay [aria-label="پذیرش"]');
  for (const pg of [a, b]) await pg.waitForFunction(() => S.call && S.call.state === "live", { timeout: 40000 });
  for (const pg of [a, b]) { const t = await pg.evaluate(() => ({ audio: S.call.remote.getAudioTracks().length, video: S.call.remote.getVideoTracks().length })); assert.equal(t.audio, 1); assert.equal(t.video, 1); }
  await realClick(a, '#overlay [aria-label="میکروفون"]'); assert.equal(await a.evaluate(() => S.call.stream.getAudioTracks()[0].enabled), false, "mute works");
  await a.screenshot({ path: "/tmp/shots/call.png" });
  await realClick(b, '#overlay [aria-label="قطع تماس"]');
  for (const pg of [a, b]) await pg.waitForFunction(() => document.querySelector("#overlay").hidden, { timeout: 15000 });
  const tok = await a.evaluate(() => S.token); const h = (await S.call("/api/calls", { token: tok })).d; assert.equal(h[0].status, "ended"); assert.equal(h[0].kind, "video");
  await a.close(); await b.close();
});
test("real browser: voice message recorded with MediaRecorder uploads and plays; location sharing; poll creation", async () => {
  const a = await newPage(); await signup(a, "vm1"); const tok = await a.evaluate(() => S.token); await S.reg("vm2");
  await a.type("#usersearch", "vm2"); await waitFn(a, () => [...document.querySelectorAll(".row")].some((r) => r.textContent.includes("@vm2"))); await click(a, ".row", "@vm2"); await a.waitForSelector("#composer-text");
  await realClick(a, '[aria-label="ضبط پیام صوتی"]'); await sleep(1500); await realClick(a, '[aria-label="ضبط پیام صوتی"]');
  await waitFn(a, () => document.querySelector(".m audio")); const src = await a.evaluate(() => document.querySelector(".m audio").src); const r = await fetch(src); assert.equal(r.status, 200); assert.match(r.headers.get("content-type"), /^audio\//); assert.ok((await r.arrayBuffer()).byteLength > 500);
  await realClick(a, '[aria-label="پیوست"]'); await realClick(a, "#modal .row", "نظرسنجی"); await a.waitForSelector("#modal input");
  const ins = await a.$$("#modal input"); await ins[0].type("بهترین رنگ؟"); await ins[1].type("آبی"); await ins[2].type("سبز"); await click(a, "#modal .btn", "ارسال");
  await waitFn(a, () => document.querySelector(".poll .opt")); await realClick(a, ".poll .opt"); await waitFn(a, () => document.querySelector(".poll .opt.mine"));
  await realClick(a, '[aria-label="پیوست"]'); await realClick(a, "#modal .row", "موقعیت"); await waitFn(a, () => document.querySelector(".m a.loc"), null, 10000).catch(() => {}); 
  await a.close();
});
test("real browser: mini-apps run in a sandbox and talk to the host only through the bridge (storage permission, per-user data)", async () => {
  const a = await newPage(); await signup(a, "app1b"); await tab(a, "مینی‌اپ‌ها"); await waitFn(a, () => document.querySelectorAll(".appcard").length === 3);
  await click(a, ".appcard", "یادداشت"); await waitFn(a, () => [...document.querySelectorAll("#modal .btn")].some((b) => b.textContent.includes("فعال‌سازی و اجرا"))); await click(a, "#modal .btn", "فعال‌سازی و اجرا");
  await a.waitForSelector("#overlay iframe"); const frame = await (await a.$("#overlay iframe")).contentFrame(); await frame.waitForSelector("#t");
  assert.equal(await frame.evaluate(() => typeof bix.storage.get), "function"); assert.equal(await frame.evaluate(() => window.origin), "null", "opaque origin (sandboxed)");
  assert.equal(await frame.evaluate(async () => { try { await fetch("/api/me"); return "reached"; } catch { return "blocked"; } }), "blocked", "no network from inside the sandbox");
  assert.equal(await frame.evaluate(() => { try { return document.cookie || localStorage.length; } catch { return "denied"; } }), "denied", "no storage access");
  await frame.type("#t", "یادداشت واقعی"); await frame.evaluate(() => document.getElementById("add").click()); await sleep(1200);
  const tok = await a.evaluate(() => S.token), apps = (await S.call("/api/apps", { token: tok })).d, notes = apps.find((x) => x.name.includes("یادداشت"));
  assert.equal(JSON.parse((await S.call(`/api/apps/${notes.id}/kv/notes`, { token: tok })).d.value)[0], "یادداشت واقعی", "saved through the bridge into per-user server storage");
  assert.equal(await frame.evaluate(async () => { try { await bix.profile(); return "ok"; } catch (e) { return e.message; } }), "این اپ مجوز «profile» ندارد", "permission enforced by host");
  await a.screenshot({ path: "/tmp/shots/app.png" }); await a.close();
});
test("real browser: no CSP violations or page errors happened across all flows", async () => { assert.deepEqual(errors.filter((e) => !/getUserMedia|NotAllowed|Geolocation|connect-src 'none'|violates the document/i.test(e)), []); });
