/* ---------- embedded external services ---------- */
function embed(key, title) {
  const url = (S.cfg && S.cfg.links && S.cfg.links[key]) || LINKS[key], spin = h("div", { class: "spin", style: "position:absolute;inset:0" });
  const f = h("iframe", { src: url, title, referrerpolicy: "no-referrer", allow: "clipboard-write; microphone" }); f.addEventListener("load", () => spin.remove());
  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, title), h("a", { class: "btn ghost", href: url, target: "_blank", rel: "noopener" }, "باز کردن در صفحه جدید")), h("div", { class: "col", style: "position:relative" }, f, spin),
    h("div", { class: "sub wrap", style: "padding:4px 12px" }, "اگر صفحه خالی ماند، سرویس نمایش داخل برنامه را مسدود کرده؛ «باز کردن در صفحه جدید» را بزنید."));
}
/* ---------- shell ---------- */
function render(scroll, focusId) {
  const m = $("#main"), nav = $("#nav");
  const hadFocus = typeof composer !== "undefined" && composer && document.activeElement === composer.ta, ss = hadFocus ? [composer.ta.selectionStart, composer.ta.selectionEnd] : null; // must be read BEFORE views are rebuilt (moving the composer blurs it)
  if (!S.token) { nav.hidden = true; m.dataset.v = ""; m.replaceChildren(authView()); return; }
  if (!S.me) { nav.hidden = true; m.replaceChildren(h("div", { class: "spin" })); api("me").then((u) => { S.me = u; Object.assign(S.prefs, u.prefs); applyPrefs(); loadFolders(); poll(); render(); }).catch((e) => { console.error("boot", e); if (!S.token) return; m.replaceChildren(h("div", { class: "center" }, "خطا در بارگذاری: " + e.message, h("button", { class: "btn block", style: "margin-top:8px", onclick: () => render() }, "تلاش دوباره"))); }); return; }
  nav.hidden = false;
  const unread = S.rooms.reduce((a, r) => a + (r.muted ? 0 : r.unread), 0);
  nav.replaceChildren(...TABS.map(([k, l]) => h("button", { "aria-current": String(S.tab === k), onclick: () => { S.tab = k; render(); } }, svg(I[k]), l, k === "chat" && unread ? h("span", { class: "badge" }, unread) : k === "social" && S.soc.notif ? h("span", { class: "badge" }, S.soc.notif) : null)));
  document.title = (unread ? `(${unread}) ` : "") + "BIXAPP";
  const old = m.querySelector("#scroll"), stick = !old || old.scrollHeight - old.scrollTop - old.clientHeight < 90, oldTop = old ? old.scrollTop : 0, t = S.tab;
  if ((t === "brokipedia" || t === "brok") && m.dataset.v === t) return;
  if (S.tab !== "social" || S.soc.sub !== "reels") document.querySelectorAll(".reels video").forEach((v) => v.pause());
  const v = t === "chat" ? (S.room ? chatView() : chatList()) : t === "social" ? socialView() : t === "apps" ? appsView() : t === "brokipedia" ? embed("brokipedia", "بروکی‌پدیا") : t === "brok" ? embed("brok", "بروک") : settings();
  m.dataset.v = t === "brokipedia" || t === "brok" ? t : ""; m.replaceChildren(v);
  if (hadFocus && composer.isConnected) { composer.ta.focus({ preventScroll: true }); try { composer.ta.setSelectionRange(ss[0], ss[1]); } catch {} }
  if (focusId) { const i = document.getElementById(focusId); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch {} } }
  const ns = m.querySelector("#scroll"); if (ns) ns.scrollTop = scroll || (stick && old) ? ns.scrollHeight : oldTop;
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && S.room && S.token) api(`rooms/${S.room.id}/read`, { method: "POST" }).then(loadRooms).catch(() => {}); });
async function boot() {
  applyPrefs();
  try { S.cfg = await api("config", { noauth: true }); } catch { S.cfg = { jamil: false, password_register: true }; }
  const hash = location.hash.slice(1), q = new URLSearchParams(hash);
  if (q.get("ticket")) { history.replaceState(null, "", location.pathname); try { const r = await api("auth/ticket", { method: "POST", noauth: true, body: { ticket: q.get("ticket") } }); S.token = r.token; localStorage.setItem("bix_token", r.token); } catch (e) { S.authMsg = e.message; } }
  else if (q.get("error")) { S.authMsg = q.get("error"); history.replaceState(null, "", location.pathname); }
  render();
  if (S.token && q.get("join")) { const code = q.get("join"); history.replaceState(null, "", location.pathname); try { const info = await api("join/" + encodeURIComponent(code)); if (confirm(`به «${info.title}» (${info.members} عضو) بپیوندید؟`)) { const r = await api("join/" + encodeURIComponent(code), { method: "POST" }); await loadRooms(); openRoom(r); } } catch (e) { fail(e); } }
}
boot();
