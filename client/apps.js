/* ---------- mini apps ---------- */
const CATS = [["", "همه"], ["tools", "ابزار"], ["productivity", "بهره‌وری"], ["games", "بازی"], ["social", "اجتماعی"], ["education", "آموزش"], ["lifestyle", "سبک زندگی"]];
const PERM = { profile: "دسترسی به نام و نام کاربری شما", storage: "ذخیره داده‌های اپ برای شما", share: "ارسال متن به «پیام‌های ذخیره‌شده» (با تأیید شما)" };
S.ap = { q: "", cat: "", scope: "all", list: null };
async function loadApps() { const a = S.ap; try { const p = new URLSearchParams(); if (a.q) p.set("q", a.q); if (a.cat) p.set("category", a.cat); if (a.scope !== "all") p.set("scope", a.scope); a.list = await api("apps?" + p); } catch (e) { fail(e); a.list = a.list || []; } render(false, a.focusSearch ? "apq" : undefined); a.focusSearch = false; }
const stars = (r) => r ? "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r)) + " " + r : "بدون امتیاز";
function appCard(a) { return h("button", { class: "appcard", onclick: () => appDetail(a.id) }, h("div", { class: "appicon" }, a.icon), h("div", { class: "grow" }, h("b", {}, a.name, a.update_available ? h("span", { class: "pill", style: "margin-inline-start:6px" }, "به‌روزرسانی") : null, a.status !== "approved" ? h("span", { class: "pill mute", style: "margin-inline-start:6px" }, a.status === "pending" ? "در انتظار تأیید" : "ردشده") : null, a.update_pending ? h("span", { class: "pill mute", style: "margin-inline-start:6px" }, "نسخه جدید در بررسی") : null), h("div", { class: "sub" }, a.description), h("div", { class: "sub" }, h("span", { class: "stars" }, stars(a.rating)), " · " + a.installs + " نصب · " + a.developer.display_name)), a.favorite ? "⭐" : null); }
function appsView() {
  const a = S.ap; if (!a.list) loadApps();
  const q = h("input", { placeholder: "جستجوی مینی‌اپ…", value: a.q, id: "apq", "aria-label": "جستجوی مینی‌اپ" });
  q.addEventListener("input", () => { a.q = q.value; a.focusSearch = true; clearTimeout(a.t); a.t = setTimeout(loadApps, 250); });
  const box = h("div", { class: "scroll" });
  if (!a.list) box.append(h("div", { class: "spin" })); else if (!a.list.length) box.append(h("div", { class: "center" }, "اپی پیدا نشد."));
  else { const feat = a.list.filter((x) => x.featured); if (a.scope === "all" && !a.q && !a.cat && feat.length) box.append(h("h3", { style: "padding:8px 14px 0" }, "ویژه"), ...feat.map(appCard), h("h3", { style: "padding:8px 14px 0" }, "همه‌ی اپ‌ها"), ...a.list.filter((x) => !x.featured).map(appCard)); else box.append(...a.list.map(appCard)); }
  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, "مینی‌اپ‌ها"), h("button", { class: "icon", onclick: publishDialog }, "＋ انتشار")), h("div", { class: "tools" }, q),
    h("div", { class: "chips" }, [["all", "همه"], ["recent", "اخیراً اجراشده"], ["fav", "علاقه‌مندی‌ها"], ["mine", "اپ‌های من"]].map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(a.scope === k), onclick: () => { a.scope = k; a.list = null; render(); } }, l))),
    h("div", { class: "chips" }, CATS.map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(a.cat === k), onclick: () => { a.cat = k; a.list = null; render(); } }, l))), box);
}
async function appDetail(id) {
  try {
    const a = await api("apps/" + id), body = [];
    body.push(h("div", { class: "pf" }, h("div", { class: "appicon", style: "width:72px;height:72px;font-size:2.4rem" }, a.icon), h("div", { class: "grow" }, h("b", {}, a.name + " "), h("span", { class: "sub" }, "نسخه " + a.version), h("div", { class: "stars" }, stars(a.rating) + " (" + a.ratings + ")"), h("div", { class: "sub" }, a.installs + " نصب · توسعه‌دهنده: @" + a.developer.username + " (" + a.developer.apps + " اپ)"))), h("p", { class: "wrap" }, a.description));
    body.push(h("div", { class: "field" }, h("label", {}, "مجوزهای درخواستی"), a.permissions.length ? a.permissions.map((p) => h("div", { class: "sub wrap" }, "• " + PERM[p])) : h("div", { class: "sub" }, "این اپ مجوز خاصی نمی‌خواهد.")));
    body.push(h("button", { class: "btn block", style: "margin-bottom:8px", onclick: () => launchApp(a) }, a.installed ? (a.update_available ? "به‌روزرسانی و اجرا" : "اجرا") : "فعال‌سازی و اجرا"));
    body.push(h("div", { class: "tools" }, h("button", { class: "btn ghost grow", onclick: async () => { try { const r = await api(`apps/${a.id}/fav`, { method: "POST" }); toast(r.favorite ? "به علاقه‌مندی‌ها اضافه شد" : "از علاقه‌مندی‌ها حذف شد"); S.ap.list = null; closeModal(); appDetail(a.id); } catch (e) { fail(e); } } }, a.favorite ? "⭐ حذف از علاقه‌مندی" : "☆ علاقه‌مندی"), a.installed ? h("button", { class: "btn ghost", onclick: async () => { if (!confirm("اپ غیرفعال و داده‌های آن پاک شود؟")) return; await api(`apps/${a.id}/install`, { method: "DELETE" }).catch(fail); S.ap.list = null; closeModal(); render(); } }, "غیرفعال‌سازی") : null, h("button", { class: "btn ghost", onclick: () => { closeModal(); reportDialog("app", a.id); } }, "گزارش")));
    if (a.installed) { const st = h("select", {}, [5, 4, 3, 2, 1].map((n) => h("option", { value: n }, "★".repeat(n)))), rv = h("input", { placeholder: "نظر شما (اختیاری)", maxlength: 500 }); if (a.my_rating) { st.value = a.my_rating.stars; rv.value = a.my_rating.review; } body.push(h("div", { class: "field" }, h("label", {}, "امتیاز شما"), st, rv, h("button", { class: "btn ghost block", style: "margin-top:6px", onclick: async () => { try { await api(`apps/${a.id}/rate`, { method: "POST", body: { stars: Number(st.value), review: rv.value } }); toast("ثبت شد"); S.ap.list = null; closeModal(); appDetail(a.id); } catch (e) { fail(e); } } }, "ثبت امتیاز"))); }
    if (a.reviews.length) body.push(h("h3", {}, "نظرها"), ...a.reviews.map((r) => h("div", { class: "row" }, avatar(r.user, "sm"), h("div", { class: "grow wrap" }, h("span", { class: "stars" }, "★".repeat(r.stars)), " " + r.user.display_name, h("div", {}, r.review)))));
    if (a.status !== "approved") body.push(h("p", { class: "sub wrap" }, a.status === "pending" ? "این اپ در انتظار تأیید مدیر است؛ فقط شما می‌توانید آن را آزمایش کنید." : "این اپ رد شده است."));
    if (a.update_pending) body.push(h("p", { class: "sub wrap" }, "نسخه جدید در صف بررسی است؛ تا تأیید، نسخه فعلی در دسترس کاربران می‌ماند."));
    if (a.developer.username === S.me.username) body.push(h("button", { class: "btn ghost block", style: "margin-top:8px", onclick: () => { closeModal(); publishDialog(a); } }, "ویرایش و انتشار نسخه جدید"));
    modal(a.name, ...body);
  } catch (e) { fail(e); }
}
async function launchApp(a) {
  try {
    if (!a.installed || a.update_available) {
      if (a.permissions.length && !confirm("این اپ مجوزهای زیر را می‌خواهد:\n" + a.permissions.map((p) => "• " + PERM[p]).join("\n") + "\n\nاجازه می‌دهید؟")) return;
      await api(`apps/${a.id}/install`, { method: "POST", body: { grant: a.permissions } });
    }
    const o = await api(`apps/${a.id}/open`, { method: "POST" }); closeModal(); S.ap.list = null;
    const own = a.developer.username === S.me.username || S.me.admin; let src = "/run/" + a.id;
    if (own && (a.status !== "approved" || a.update_pending)) src = (await api(`apps/${a.id}/preview`, { method: "POST" })).url;
    const ov = $("#overlay"), frame = h("iframe", { src, sandbox: "allow-scripts", title: a.name, style: "background:#fff" });
    S.run = { id: a.id, granted: o.granted, frame, name: a.name };
    ov.hidden = false; ov.replaceChildren(h("header", { class: "bar", style: "color:var(--ink)" }, h("h1", {}, a.icon + " " + a.name), h("button", { class: "icon", onclick: () => { ov.hidden = true; ov.replaceChildren(); S.run = null; render(); } }, "✕ بستن")), frame);
  } catch (e) { fail(e); }
}
window.addEventListener("message", async (e) => {
  const r = S.run; if (!r || e.source !== r.frame.contentWindow) return; const d = e.data; if (!d || d.bix !== 1 || d.reply || typeof d.method !== "string") return;
  const reply = (result, error) => r.frame.contentWindow && r.frame.contentWindow.postMessage({ bix: 1, reply: true, id: d.id, result, error }, "*"), need = (p) => { if (!r.granted.includes(p)) throw new Error("این اپ مجوز «" + p + "» ندارد"); };
  try {
    const p = d.params || {};
    switch (d.method) {
      case "profile": need("profile"); return reply({ username: S.me.username, display_name: S.me.display_name });
      case "storage.get": need("storage"); return reply((await api(`apps/${r.id}/kv/${encodeURIComponent(p.key)}`)).value);
      case "storage.set": need("storage"); await api(`apps/${r.id}/kv/${encodeURIComponent(p.key)}`, { method: "PUT", body: { value: String(p.value) } }); return reply(true);
      case "storage.remove": need("storage"); await api(`apps/${r.id}/kv/${encodeURIComponent(p.key)}`, { method: "DELETE" }); return reply(true);
      case "share": { need("share"); const t = String(p.text || "").slice(0, 1000); if (!confirm(`«${r.name}» می‌خواهد این متن را در پیام‌های ذخیره‌شده بگذارد:\n\n${t}`)) throw new Error("کاربر اجازه نداد"); const sv = await api("rooms/saved"); await api(`rooms/${sv.id}/messages`, { method: "POST", body: { text: t } }); return reply(true); }
      case "toast": toast(String(p.text || "").slice(0, 200)); return reply(true);
      default: throw new Error("متد ناشناخته");
    }
  } catch (x) { reply(null, x.message); }
});
const SAMPLE = '<!doctype html>\n<meta charset="utf-8">\n<body style="font-family:system-ui;direction:rtl;padding:16px">\n<h2>سلام!</h2>\n<button id="b">نام من</button>\n<script>\ndocument.getElementById("b").onclick = function () {\n  bix.profile().then(function (p) { bix.toast("سلام " + p.display_name); });\n};\n<\/script>';
function sdkDocs() { modal("راهنمای توسعه‌دهندگان", h("p", { class: "wrap" }, "هر مینی‌اپ یک فایل HTML تک‌فایلی (حداکثر ۱۵۰ کیلوبایت) است که داخل یک iframe ایزوله اجرا می‌شود: بدون دسترسی به شبکه، کوکی یا حافظه‌ی برنامه. همه‌ی کارها از طریق شیء سراسری bix انجام می‌شود:"), h("pre", { style: "white-space:pre-wrap;direction:ltr;text-align:left;font-size:.8rem" }, "bix.profile()        // مجوز profile → {username, display_name}\nbix.storage.get(k)   // مجوز storage → string|null\nbix.storage.set(k,v) // v رشته، حداکثر ۲۰هزار نویسه، ۵۰ کلید\nbix.storage.remove(k)\nbix.share(text)      // مجوز share → با تأیید کاربر در «پیام‌های ذخیره‌شده»\nbix.toast(text)      // بدون مجوز\n// همه‌ی متدها Promise برمی‌گردانند"), h("p", { class: "wrap" }, "مجوزها را هنگام انتشار اعلام کنید؛ کاربر قبل از فعال‌سازی آن‌ها را تأیید می‌کند. با هر انتشار نسخه‌ی جدید، کاربران پیام «به‌روزرسانی» می‌بینند.")); }
function publishDialog(existing) {
  const ex = existing && existing.id ? existing : null, name = h("input", { maxlength: 40, value: ex ? ex.name : "" }), desc = h("input", { maxlength: 300, value: ex ? ex.description : "" }), icon = h("input", { maxlength: 4, value: ex ? ex.icon : "🧩" }), cat = h("select", {}, CATS.slice(1).map(([k, l]) => h("option", { value: k }, l))), html = h("textarea", { rows: 10, dir: "ltr", style: "font-family:monospace;font-size:.8rem" }), er = h("div", { class: "err" });
  html.value = SAMPLE; if (ex) cat.value = ex.category;
  const perms = Object.keys(PERM).map((p) => [p, h("input", { type: "checkbox", checked: ex ? ex.permissions.includes(p) : false })]);
  modal(ex ? "نسخه جدید " + ex.name : "انتشار مینی‌اپ", field("نام", name), field("توضیح", desc), field("آیکن (ایموجی)", icon), field("دسته", cat), h("div", { class: "field" }, h("label", {}, "مجوزها"), perms.map(([p, c]) => h("label", { class: "row" }, c, " " + PERM[p]))), field("کد HTML", html), er,
    h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: sdkDocs }, "راهنمای SDK"), h("button", { class: "btn block", onclick: async () => { try { const body = { name: name.value, description: desc.value, icon: icon.value, category: cat.value, html: html.value, permissions: perms.filter(([, c]) => c.checked).map(([p]) => p) }; const r = await api(ex ? "apps/" + ex.id : "apps", { method: ex ? "PUT" : "POST", body }); closeModal(); S.ap.list = null; render(); toast(r.status === "pending" || r.pending_review ? "ثبت شد و پس از تأیید مدیر منتشر می‌شود" : "منتشر شد"); } catch (e) { er.textContent = e.message; } } }, "انتشار"));
}
