import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { makeServer, bootUI, until, clickText, setVal, PW, closeUI } from "./helpers.mjs";
const S = makeServer(8812); before(() => S.start()); after(() => S.stop());

test("UI: register → six tabs → chat → message (long-poll) → pin → embedded services → settings → logout", async () => {
  const w = await bootUI(S.B), d = w.document;
  await until(() => d.querySelector(".auth")); assert.ok(!d.querySelector(".auth").textContent.includes("null"), "no stray null text");
  assert.equal(d.querySelector("#jamil-login"), null, "no Jamil button when not configured");
  clickText(w, ".seg button", "ثبت‌نام"); const [dn, un, pw] = d.querySelectorAll(".auth input"); dn.value = "علی"; un.value = "uiuser1"; pw.value = PW; clickText(w, ".auth .btn", "ساخت حساب");
  await until(() => d.querySelectorAll("#nav button").length === 6);
  assert.deepEqual([...d.querySelectorAll("#nav button")].map((b) => b.textContent), ["پیام‌رسان", "اجتماعی", "مینی‌اپ‌ها", "بروکی‌پدیا", "بروک", "تنظیمات"]);
  await S.reg("uiuser2"); setVal(w, d.querySelector("#usersearch"), "uiuser2");
  await until(() => [...d.querySelectorAll(".row")].some((r) => r.textContent.includes("@uiuser2"))); clickText(w, ".row", "@uiuser2");
  const ta = await until(() => d.querySelector("#composer-text")); ta.value = "<b>سلام</b> دنیا"; clickText(w, ".composer .btn", "ارسال");
  const bubble = await until(() => [...d.querySelectorAll(".m")].find((m) => m.textContent.includes("دنیا"))); assert.equal(bubble.querySelector("b"), null, "HTML rendered as text");
  // incoming message from the other user arrives through long-polling, without any user action
  const t2 = (await S.call("/api/login", { method: "POST", body: { username: "uiuser2", password: PW } })).d.token, room = (await S.call("/api/rooms", { token: t2 })).d[0];
  await S.send(t2, room.id, { text: "پاسخ زنده" }); await until(() => [...d.querySelectorAll(".m")].some((m) => m.textContent.includes("پاسخ زنده")));
  bubble.click(); await until(() => d.querySelector(".actions")); clickText(w, ".actions button", "سنجاق"); await until(() => d.querySelector(".pinbar"));
  clickText(w, "header .icon", "ⓘ"); await until(() => d.querySelector("#modal .sheet")); clickText(w, "#modal .btn", "بی‌صدا"); await until(() => d.querySelector("#modal").hidden);
  [...d.querySelectorAll("#nav button")].find((b) => b.textContent === "بروکی‌پدیا").click(); assert.equal((await until(() => d.querySelector("iframe"))).src, "https://brokipedia.code-barman.worker.dev/");
  [...d.querySelectorAll("#nav button")].find((b) => b.textContent === "بروک").click(); await until(() => d.querySelector("iframe")?.src === "https://brok.code-barman.worker.dev/");
  assert.ok(d.querySelector('a[href="https://brok.code-barman.worker.dev"][target=_blank]'), "fallback open link");
  [...d.querySelectorAll("#nav button")].find((b) => b.textContent === "تنظیمات").click(); await until(() => d.querySelector(".card"));
  clickText(w, ".seg button", "تیره"); await until(() => d.documentElement.dataset.theme === "dark"); clickText(w, ".seg button", "بزرگ"); await until(() => d.documentElement.style.getPropertyValue("--fs") === "19px");
  clickText(w, ".seg button", "زعفرانی"); await until(() => d.documentElement.dataset.accent === "saffron");
  clickText(w, ".btn.danger", "خروج از حساب"); await until(() => d.querySelector(".auth") && d.querySelector("#nav").hidden); await closeUI(w);
});
test("UI: social tab (feed, create flow), mini-app marketplace and detail, compose/poll dialogs", async () => {
  const w = await bootUI(S.B), d = w.document; await until(() => d.querySelector(".auth"));
  const [un, pw] = d.querySelectorAll(".auth input"); un.value = "uiuser1"; pw.value = PW; clickText(w, ".auth .btn", "ورود"); await until(() => d.querySelectorAll("#nav button").length === 6);
  [...d.querySelectorAll("#nav button")].find((b) => b.textContent.startsWith("اجتماعی")).click(); await until(() => d.querySelector(".stories"));
  assert.ok([...d.querySelectorAll(".chip")].map((c) => c.textContent).join().includes("ریلز")); clickText(w, "header .icon", "＋"); await until(() => d.querySelector("#modal .sheet")); assert.ok(d.querySelector("#modal").textContent.includes("استوری متنی")); d.querySelector("#modal .icon").click();
  clickText(w, ".chip", "اکتشاف"); await until(() => d.querySelector("#exq"));
  [...d.querySelectorAll("#nav button")].find((b) => b.textContent === "مینی‌اپ‌ها").click();
  await until(() => d.querySelectorAll(".appcard").length === 3); assert.ok(d.querySelector(".appcard").textContent.includes("نصب"));
  clickText(w, ".appcard", "ماشین"); await until(() => [...d.querySelectorAll("#modal .btn")].some((b) => b.textContent.includes("فعال‌سازی و اجرا")));
  clickText(w, "#modal .btn", "فعال‌سازی و اجرا"); const fr = await until(() => d.querySelector("#overlay iframe")); assert.match(fr.src, /\/run\/\d+$/); assert.equal(fr.getAttribute("sandbox"), "allow-scripts");
  clickText(w, "#overlay .icon", "بستن"); await until(() => d.querySelector("#overlay").hidden);
  clickText(w, "header .icon", "انتشار"); await until(() => d.querySelector("#modal textarea")); d.querySelector("#modal .icon").click();
  [...d.querySelectorAll("#nav button")].find((b) => b.textContent === "پیام‌رسان").click(); await until(() => d.querySelector("#usersearch"));
  clickText(w, "header .icon", "＋"); await until(() => d.querySelector("#modal .sheet")); assert.ok(["گروه جدید", "کانال جدید", "کشف کانال", "تاریخچه تماس"].every((t) => d.querySelector("#modal").textContent.includes(t))); await closeUI(w);
});
test("UI: wrong password shows an error message", async () => {
  const w = await bootUI(S.B), d = w.document; await until(() => d.querySelector(".auth"));
  const [un, pw] = d.querySelectorAll(".auth input"); un.value = "nobody"; pw.value = "wrong-password"; clickText(w, ".auth .btn", "ورود");
  await until(() => d.querySelector(".err")?.textContent.includes("اشتباه")); await closeUI(w);
});
