/* BIXAPP web client — vanilla JS, strict CSP (no inline handlers/styles). All user text is rendered with textContent. */
const LINKS = { brokipedia: "https://brokipedia.code-barman.worker.dev", brok: "https://brok.code-barman.worker.dev" };
const I = { chat: "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.2A8 8 0 1 1 21 12z", social: "M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z", apps: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", brokipedia: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3", brok: "M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z", settings: "M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4" };
const TABS = [["chat", "پیام‌رسان"], ["social", "اجتماعی"], ["apps", "مینی‌اپ‌ها"], ["brokipedia", "بروکی‌پدیا"], ["brok", "بروک"], ["settings", "تنظیمات"]];
const DEF = { theme: "system", accent: "indigo", fs: 16, density: "comfortable", motion: "full", sound: true, notify: false, autodl: true, nmsg: true, nlike: true, ncomment: true, nfollow: true, ncall: true, quiet: false, qfrom: 23, qto: 7 };
const S = { token: localStorage.getItem("bix_token"), me: null, cfg: null, prefs: { ...DEF }, tab: "chat", rooms: [], folders: [], folder: 0, room: null, msgs: [], hasMore: false, pinned: [], typing: {}, peer: null, sel: null, reply: null, edit: null, q: "", found: [], showArch: false, chatQ: null, chatRes: [], cursor: null, polling: false, retry: 0, rec: null, soc: { sub: "home", feed: [], next: null, stories: [], notif: 0 }, call: null };
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function h(tag, a = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style") e.style.cssText = v;
    else if (k === "value") e.value = v;
    else if (k === "checked") e.checked = !!v;
    else if (v === true) e.setAttribute(k, "");
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const svg = (d) => { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p); return s; };
const toast = (t) => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2800); };
const init = (t) => (t || "?").trim().charAt(0).toUpperCase();
const tm = (ms) => new Date(ms).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
const dt = (ms) => new Date(ms).toLocaleDateString("fa-IR") + " " + tm(ms);
const ago = (ms) => { if (!ms) return "مدت‌ها پیش"; const d = (Date.now() - ms) / 60000; return d < 1 ? "همین الان" : d < 60 ? Math.floor(d) + " دقیقه پیش" : d < 1440 ? Math.floor(d / 60) + " ساعت پیش" : new Date(ms).toLocaleDateString("fa-IR"); };
const mediaUrl = (k) => "/api/media/" + k;
const avatar = (u, cls = "") => { const t = (u && (u.display_name || u.title || u.username)) || "?", k = u && (u.avatar || u.peer_avatar || u.sender_avatar); return h("div", { class: "av " + cls }, k ? h("img", { src: mediaUrl(k), alt: "", loading: "lazy" }) : init(t)); };
async function api(path, { method = "GET", body, raw, headers = {}, noauth } = {}) {
  let r;
  try { r = await fetch("/api/" + path, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(S.token && !noauth ? { authorization: "Bearer " + S.token } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) }); }
  catch { throw new Error("ارتباط با سرور برقرار نشد؛ اینترنت خود را بررسی کنید"); }
  if (r.status === 401 && S.token && !noauth) { logoutLocal(); throw new Error("نشست شما پایان یافته؛ دوباره وارد شوید"); }
  const d = r.status === 204 ? null : await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d?.error || "خطای ناشناخته (" + r.status + ")"); e.data = d; e.status = r.status; throw e; }
  return d;
}
const fail = (e) => toast(e.message);
async function prepImage(file, max = 1280) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 250000 || !window.createImageBitmap) return file;
  try { const bmp = await createImageBitmap(file), sc = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc); cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height); return await new Promise((r) => cv.toBlob((b) => r(b || file), "image/jpeg", 0.82)); } catch { return file; }
}
async function uploadFile(file, name) {
  const blob = await prepImage(file), cap = ((S.cfg && S.cfg.max_upload_mb) || 8); if (blob.size > cap * 1048576) throw new Error(`حجم فایل بیش از ${cap} مگابایت است`);
  return api("upload", { method: "POST", raw: blob, headers: { "content-type": (blob.type || file.type || "application/octet-stream").split(";")[0], "x-filename": encodeURIComponent(name || file.name || "file") } });
}
function pickFile(accept, multiple) { return new Promise((res) => { const i = h("input", { type: "file", accept, multiple: !!multiple, hidden: true }); i.addEventListener("change", () => res([...i.files])); document.body.append(i); i.click(); setTimeout(() => i.remove(), 60000); }); }
/* prefs */
function applyPrefs() {
  const p = S.prefs, d = document.documentElement, dark = p.theme === "dark" || (p.theme === "system" && matchMedia("(prefers-color-scheme:dark)").matches);
  d.dataset.theme = dark ? "dark" : "light"; d.dataset.accent = p.accent; d.dataset.density = p.density; d.dataset.motion = p.motion; d.style.setProperty("--fs", p.fs + "px");
}
async function setPref(k, v) { S.prefs[k] = v; localStorage.setItem("bix_prefs", JSON.stringify(S.prefs)); applyPrefs(); render(); if (S.token) api("me/prefs", { method: "PATCH", body: { [k]: v } }).catch(() => {}); }
try { Object.assign(S.prefs, JSON.parse(localStorage.getItem("bix_prefs") || "{}")); } catch {}
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", applyPrefs);
const quietNow = () => { const p = S.prefs; if (!p.quiet) return false; const h = new Date().getHours(); return p.qfrom > p.qto ? h >= p.qfrom || h < p.qto : h >= p.qfrom && h < p.qto; };
/* modal */
function modal(title, ...body) {
  const m = $("#modal"), close = () => { m.hidden = true; m.replaceChildren(); };
  m.replaceChildren(h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": title }, h("div", { class: "tools" }, h("h2", { class: "grow", style: "margin:0;font-size:1.05rem" }, title), h("button", { class: "icon", "aria-label": "بستن", onclick: close }, "✕")), ...body));
  m.onclick = (e) => { if (e.target === m) close(); }; m.hidden = false; return close;
}
const closeModal = () => { const m = $("#modal"); m.hidden = true; m.replaceChildren(); };
const field = (label, el) => { const id = "f" + Math.random().toString(36).slice(2, 8); el.id = id; return h("div", { class: "field" }, h("label", { for: id }, label), el); };
const seg = (opts, cur, fn) => h("div", { class: "seg" }, opts.map(([v, l]) => h("button", { "aria-pressed": String(cur === v), onclick: () => fn(v) }, l)));
const userRow = (u, onclick, extra) => h("button", { class: "row", onclick }, avatar(u, "sm"), h("div", { class: "grow" }, h("div", {}, u.display_name), h("div", { class: "sub ltr" }, "@" + u.username)), extra);
function tagText(text, onTag) { const out = []; for (const part of String(text).split(/(#[\p{L}\p{N}_]{2,40})/gu)) out.push(part.startsWith("#") && part.length > 2 ? h("a", { onclick: (e) => { e.stopPropagation(); onTag(part.slice(1)); } }, part) : part); return out; }
/* realtime: long-poll */
async function poll() {
  if (!S.token || S.polling) return; S.polling = true;
  try {
    while (S.token) {
      try {
        if (S.cursor == null) S.cursor = (await api("events?after=-1")).cursor;
        const r = await api(`events?after=${S.cursor}&wait=1`); $("#offline").hidden = true; S.retry = 0; S.cursor = r.cursor;
        for (const e of r.events) { try { onEvent(e); } catch (x) { console.error(x); } }
      } catch (e) { if (!S.token) break; $("#offline").hidden = false; await sleep(Math.min(15000, 1000 * 2 ** S.retry++)); }
    }
  } finally { S.polling = false; }
}
function notifySound() { if (!S.prefs.sound || quietNow()) return; try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); g.gain.value = 0.05; o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.12); } catch {} }
function desktopNotify(title, body, tag) { if (S.prefs.notify && !quietNow() && document.hidden && window.Notification && Notification.permission === "granted") new Notification(title, { body, tag }); }
function logoutLocal() { localStorage.removeItem("bix_token"); S.token = null; S.me = null; S.rooms = []; S.room = null; S.msgs = []; S.cursor = null; S.soc = { sub: "home", feed: [], next: null, stories: [], notif: 0 }; render(); }
