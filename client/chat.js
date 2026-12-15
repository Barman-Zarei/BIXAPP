/* ---------- realtime events ---------- */
function onEvent(e) {
  if (e.type === "message") {
    const m = e.message;
    if (S.room && m.room === S.room.id && !m.scheduled) { if (!S.msgs.some((x) => x.id === m.id)) S.msgs.push(m); if (m.sender !== S.me.username && S.tab === "chat" && !document.hidden) api(`rooms/${m.room}/read`, { method: "POST" }).catch(() => {}); }
    const room = S.rooms.find((r) => r.id === m.room);
    if (m.sender !== S.me.username && !(room && room.muted) && S.prefs.nmsg) { notifySound(); desktopNotify(m.sender_name, m.text || "پیوست", "r" + m.room); }
    loadRooms(); render(true);
  } else if (e.type === "message_update") { const i = S.msgs.findIndex((x) => x.id === e.message.id); if (i > -1) S.msgs[i] = e.message; S.pinned = S.msgs.filter((x) => x.pinned); loadRooms(); render(); }
  else if (e.type === "room") loadRooms();
  else if (e.type === "read") { const r = S.rooms.find((x) => x.id === e.room); if (r && r.kind === "direct") r.peer_read_id = e.last_read_id; render(); }
  else if (e.type === "typing") { const k = e.room + ":" + e.user; clearTimeout(S.typing[k]); S.typing[k] = setTimeout(() => { delete S.typing[k]; render(); }, 3500); render(); }
  else if (e.type === "notif") { const ok = { like: S.prefs.nlike, comment: S.prefs.ncomment, reply: S.prefs.ncomment, follow: S.prefs.nfollow, follow_request: S.prefs.nfollow }[e.kind] !== false; if (ok) { S.soc.notif++; notifySound(); desktopNotify("BIXAPP", "اعلان جدید از @" + e.actor, "n"); render(); } }
  else if (e.type === "call_invite") incomingCall(e.call);
  else if (e.type === "call_signal") callSignal(e);
  else if (e.type === "call_status") callStatus(e);
}
async function loadRooms() { try { S.rooms = await api("rooms"); if (S.room) S.room = S.rooms.find((r) => r.id === S.room.id) || S.room; } catch {} render(); }
async function loadFolders() { try { S.folders = await api("folders"); } catch {} }
async function openRoom(r, silent) {
  S.room = r; if (!silent) { S.msgs = []; S.sel = S.reply = S.edit = null; S.chatQ = null; S.peer = null; }
  render();
  try {
    const d = await api(`rooms/${r.id}/messages`); S.msgs = d.results; S.hasMore = d.has_more; S.pinned = S.msgs.filter((x) => x.pinned);
    api(`rooms/${r.id}/read`, { method: "POST" }).then(loadRooms).catch(() => {});
    if (r.kind === "direct" && r.peer) api("users/" + encodeURIComponent(r.peer)).then((p) => { S.peer = p; render(); }).catch(() => {});
  } catch (e) { fail(e); }
  render(true);
}
async function openRoomByUser(username) { try { const r = await api("rooms", { method: "POST", body: { username } }); S.tab = "chat"; closeModal(); $("#overlay").hidden = true; await loadRooms(); openRoom(r); } catch (e) { fail(e); } }
async function older() { try { const d = await api(`rooms/${S.room.id}/messages?before=${S.msgs[0].id}`); S.msgs = [...d.results, ...S.msgs]; S.hasMore = d.has_more; render(); } catch (e) { fail(e); } }
async function runChatSearch(q) { try { S.chatRes = (await api(`rooms/${S.room.id}/messages?q=${encodeURIComponent(q)}`)).results; } catch (e) { fail(e); } render(); }
/* ---------- chat list ---------- */
const lastText = (m) => !m ? "بدون پیام" : m.deleted ? "این پیام حذف شد" : m.poll ? "📊 " + m.poll.question : m.extra ? ({ location: "📍 موقعیت مکانی", contact: "👤 مخاطب", sticker: "استیکر" }[m.extra.type] || "") : m.text || (m.media ? (m.media.mime.startsWith("image/") ? "🖼 تصویر" : m.media.mime.startsWith("audio/") ? "🎤 پیام صوتی" : m.media.mime.startsWith("video/") ? "🎬 ویدیو" : "📎 " + m.media.name) : "");
function newRoomDialog(kind) {
  const t = h("input", { maxlength: 80 }), n = h("input", { dir: "ltr", placeholder: "user1, user2" }), d = h("input", { maxlength: 300 }), pub = h("input", { type: "checkbox" }), er = h("div", { class: "err", role: "alert" });
  const close = modal(kind === "channel" ? "کانال جدید" : "گروه جدید", field("نام", t), field("توضیحات", d), kind === "channel" ? h("label", { class: "row" }, pub, " کانال عمومی (در جستجو دیده شود)") : field("نام کاربری اعضا (با ویرگول جدا کنید)", n), er,
    h("button", { class: "btn block", onclick: async () => { try { const body = { title: t.value, description: d.value }; if (kind === "channel") { body.kind = "channel"; body.public = pub.checked; } else body.usernames = n.value.split(",").map((s) => s.trim()).filter(Boolean); const r = await api("rooms", { method: "POST", body }); close(); await loadRooms(); openRoom(r); } catch (e) { er.textContent = e.message; } } }, "ساخت"));
}
function discoverDialog() {
  const q = h("input", { placeholder: "جستجوی کانال‌های عمومی…" }), list = h("div", {});
  const load = async () => { try { const r = await api("discover?q=" + encodeURIComponent(q.value)); list.replaceChildren(...(r.length ? r.map((c) => h("div", { class: "row" }, h("div", { class: "av sm" }, init(c.title)), h("div", { class: "grow" }, h("div", {}, c.title), h("div", { class: "sub" }, c.members + " عضو · " + c.description)), c.joined ? h("span", { class: "sub" }, "عضو هستید") : h("button", { class: "btn sm", onclick: async () => { try { const room = await api(`rooms/${c.id}/join`, { method: "POST" }); closeModal(); await loadRooms(); openRoom(room); } catch (e) { fail(e); } } }, "عضویت"))) : [h("div", { class: "center" }, "کانالی پیدا نشد.")])); } catch (e) { fail(e); } };
  q.addEventListener("input", () => load()); modal("کشف کانال‌ها", q, list); load();
}
function joinDialog() {
  const c = h("input", { dir: "ltr", placeholder: "کد یا لینک دعوت" });
  const close = modal("پیوستن با لینک دعوت", c, h("button", { class: "btn block", style: "margin-top:8px", onclick: async () => { const code = c.value.trim().split("/").pop().split("#").pop(); try { const info = await api("join/" + encodeURIComponent(code)); if (!confirm(`به «${info.title}» (${info.members} عضو) بپیوندید؟`)) return; const r = await api("join/" + encodeURIComponent(code), { method: "POST" }); close(); await loadRooms(); openRoom(r); } catch (e) { fail(e); } } }, "پیوستن"));
}
function foldersDialog() {
  const body = [];
  S.folders.forEach((f) => body.push(h("div", { class: "row" }, h("div", { class: "grow" }, f.name, h("span", { class: "sub" }, " (" + f.rooms.length + " گفتگو)")), h("button", { class: "icon", onclick: async () => { await api("folders/" + f.id, { method: "DELETE" }).catch(fail); await loadFolders(); if (S.folder === f.id) S.folder = 0; closeModal(); render(); } }, "حذف"))));
  const n = h("input", { placeholder: "نام پوشه جدید" });
  body.push(n, h("p", { class: "sub wrap" }, "گفتگوهای هر پوشه را از «اطلاعات گفتگو» انتخاب کنید."), h("button", { class: "btn block", onclick: async () => { try { await api("folders", { method: "POST", body: { name: n.value } }); await loadFolders(); closeModal(); render(); } catch (e) { fail(e); } } }, "افزودن پوشه"));
  modal("پوشه‌های گفتگو", ...body);
}
function callsDialog() {
  api("calls").then((l) => modal("تاریخچه تماس‌ها", ...(l.length ? l.map((c) => { const peer = c.outgoing ? c.callee : c.caller; return h("div", { class: "row" }, h("div", { class: "av sm" }, init(peer)), h("div", { class: "grow" }, h("div", {}, "@" + peer), h("div", { class: "sub" }, (c.outgoing ? "↗ خروجی" : "↙ ورودی") + " · " + (c.kind === "video" ? "تصویری" : "صوتی") + " · " + ({ ended: "پایان‌یافته", declined: "ردشده", missed: "بی‌پاسخ", ringing: "بی‌پاسخ", accepted: "پاسخ‌داده‌شده" }[c.status] || c.status) + " · " + dt(c.created))), h("button", { class: "icon", onclick: () => { closeModal(); startCall(peer, c.kind); } }, "📞")); }) : [h("div", { class: "center" }, "هنوز تماسی نداشته‌اید.")]))).catch(fail);
}
function chatList() {
  const q = h("input", { placeholder: "جستجوی کاربر برای شروع گفتگو…", value: S.q, dir: "auto", "aria-label": "جستجوی کاربر", id: "usersearch" });
  q.addEventListener("input", async () => { S.q = q.value; try { S.found = S.q.trim().length >= 2 ? await api("users?q=" + encodeURIComponent(S.q.trim())) : []; } catch { S.found = []; } render(false, "usersearch"); });
  const list = h("div", { class: "scroll" });
  if (S.q.trim().length >= 2) { S.found.forEach((u) => list.append(userRow(u, async () => { try { const r = await api("rooms", { method: "POST", body: { username: u.username } }); S.q = ""; S.found = []; await loadRooms(); openRoom(r); } catch (e) { fail(e); } }))); if (!S.found.length) list.append(h("div", { class: "center" }, "کاربری با این نام پیدا نشد.")); }
  else {
    const f = S.folders.find((x) => x.id === S.folder), vis = S.rooms.filter((r) => !!r.archived === S.showArch && (!f || f.rooms.includes(r.id)));
    if (!vis.length) list.append(h("div", { class: "center" }, h("p", {}, S.showArch ? "گفتگوی بایگانی‌شده‌ای ندارید." : "هنوز گفتگویی ندارید."), h("p", { class: "sub wrap" }, "نام کاربری یک نفر را در کادر بالا جستجو کنید.")));
    vis.forEach((r) => list.append(h("button", { class: "row", onclick: () => openRoom(r) }, r.kind === "saved" ? h("div", { class: "av" }, "★") : avatar({ title: r.title, avatar: r.peer_avatar }), h("div", { class: "grow" }, h("div", {}, (r.kind === "channel" ? "📢 " : r.kind === "group" ? "👥 " : "") + r.title), h("div", { class: "sub" }, lastText(r.last))), r.muted ? h("span", { class: "sub" }, "🔕") : null, r.unread ? h("span", { class: "pill" + (r.muted ? " mute" : "") }, r.unread) : null)));
  }
  const menu = () => modal("ایجاد و کشف", ...[["گروه جدید", () => newRoomDialog("group")], ["کانال جدید", () => newRoomDialog("channel")], ["کشف کانال‌های عمومی", discoverDialog], ["پیوستن با لینک دعوت", joinDialog], ["پوشه‌های گفتگو", foldersDialog], ["تاریخچه تماس‌ها", callsDialog]].map(([t, fn]) => h("button", { class: "row", onclick: () => { closeModal(); fn(); } }, t)));
  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, S.showArch ? "بایگانی" : "گفتگوها"), h("button", { class: "icon", onclick: () => { S.showArch = !S.showArch; render(); } }, S.showArch ? "همه" : "بایگانی"), h("button", { class: "icon", "aria-label": "منو", onclick: menu }, "＋")),
    h("div", { class: "tools" }, q), S.folders.length ? h("div", { class: "chips" }, h("button", { class: "chip", "aria-pressed": String(!S.folder), onclick: () => { S.folder = 0; render(); } }, "همه"), S.folders.map((f) => h("button", { class: "chip", "aria-pressed": String(S.folder === f.id), onclick: () => { S.folder = f.id; render(); } }, f.name))) : null, list);
}
/* ---------- composer & sending ---------- */
let composer;
function getComposer() {
  if (composer) return composer;
  const ta = h("textarea", { rows: 1, placeholder: "پیام…", "aria-label": "متن پیام", dir: "auto", id: "composer-text" });
  let lastTyping = 0; const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight) + "px"; };
  ta.addEventListener("input", () => { grow(); if (S.room) localStorage.setItem("bix_draft_" + S.room.id, ta.value); if (S.room && Date.now() - lastTyping > 2500) { lastTyping = Date.now(); api(`rooms/${S.room.id}/typing`, { method: "POST" }).catch(() => {}); } });
  const go = async () => { const t = ta.value.trim(); if (!t) return; ta.value = ""; grow(); localStorage.removeItem("bix_draft_" + S.room.id); await sendText(t); };
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } });
  const mic = h("button", { class: "icon", "aria-label": "ضبط پیام صوتی", onclick: toggleRec }, "🎤");
  composer = Object.assign(h("div", { class: "composer" }, h("button", { class: "icon", "aria-label": "پیوست", onclick: attachMenu }, "📎"), h("button", { class: "icon", "aria-label": "ایموجی و استیکر", onclick: emojiPicker }, "😊"), ta, mic, h("button", { class: "btn", onclick: go }, "ارسال")), { ta, mic });
  return composer;
}
async function sendText(text, extra = {}) {
  try {
    if (S.edit) { const id = S.edit.id; S.edit = null; await api("messages/" + id, { method: "PATCH", body: { text } }); }
    else { const reply = S.reply && S.reply.id; S.reply = null; await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { text, reply_to: reply, ...extra } }); }
  } catch (e) { fail(e); } render(true);
}
async function sendFile(file, name, extra = {}) { try { toast("در حال ارسال فایل…"); const u = await uploadFile(file, name); await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { upload: u.key, ...extra } }); } catch (e) { fail(e); } }
async function toggleRec() {
  if (S.rec) { S.rec.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), rec = new MediaRecorder(stream), chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); S.rec = null; composer.mic.textContent = "🎤"; const type = (rec.mimeType || "audio/webm").split(";")[0]; sendFile(new Blob(chunks, { type }), "voice." + (type.includes("mp4") ? "m4a" : "webm")); };
    rec.start(); S.rec = rec; composer.mic.textContent = "⏹";
  } catch { toast("دسترسی به میکروفون ممکن نشد"); }
}
function attachMenu() {
  const items = [["🖼 عکس / ویدیو / فایل", async () => { const [f] = await pickFile("image/*,video/mp4,video/webm,audio/*,application/pdf,text/plain,application/zip"); if (f) sendFile(f, f.name); }],
    ["📍 ارسال موقعیت من", () => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => sendText("", { location: { lat: p.coords.latitude, lng: p.coords.longitude } }), () => toast("دسترسی به موقعیت ممکن نشد")) : toast("مرورگر از موقعیت پشتیبانی نمی‌کند")],
    ["👤 ارسال مخاطب", contactDialog], ["📊 نظرسنجی", () => pollDialog(false)], ["❓ آزمون (کوییز)", () => pollDialog(true)], ["⏰ ارسال زمان‌بندی‌شده", scheduleDialog]];
  modal("پیوست", ...items.map(([t, fn]) => h("button", { class: "row", onclick: () => { closeModal(); fn(); } }, t)));
}
const EMOJIS = "😀 😂 🥹 😍 😘 😎 🤔 😢 😡 👍 👎 👏 🙏 💪 🔥 ❤️ 💔 🎉 ✨ 🌹 ☕ 🍕 🎂 🌙 ⭐ ✅ ❌ 😴 🤝 👀".split(" ");
async function emojiPicker() {
  const ta = getComposer().ta, grid = h("div", { class: "seg" }, EMOJIS.map((e) => h("button", { style: "flex:none;min-width:44px;font-size:1.3rem", onclick: () => { ta.value += e; ta.dispatchEvent(new Event("input")); } }, e)));
  const st = h("div", { class: "seg" }); let list = []; try { list = await api("stickers"); } catch {}
  list.forEach((s) => st.append(h("button", { style: "flex:none;padding:2px", onclick: async () => { closeModal(); try { await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { upload: s.key, sticker: true } }); } catch (e) { fail(e); } } }, h("img", { src: mediaUrl(s.key), alt: "استیکر", style: "width:64px;height:64px;object-fit:contain" }))));
  modal("ایموجی و استیکر", grid, h("h3", {}, "استیکرهای من"), st, h("button", { class: "btn ghost block", style: "margin-top:8px", onclick: async () => { const [f] = await pickFile("image/png,image/webp,image/gif,image/jpeg"); if (!f) return; try { const u = await uploadFile(f, f.name); await api("stickers", { method: "POST", body: { upload: u.key } }); closeModal(); emojiPicker(); } catch (e) { fail(e); } } }, "افزودن استیکر سفارشی"));
}
function contactDialog() {
  const q = h("input", { placeholder: "جستجوی کاربر…" }), list = h("div", {});
  q.addEventListener("input", async () => { try { const r = q.value.trim().length >= 2 ? await api("users?q=" + encodeURIComponent(q.value.trim())) : []; list.replaceChildren(...r.map((u) => userRow(u, () => { closeModal(); sendText("", { contact: u.username }); }))); } catch {} });
  modal("ارسال مخاطب", q, list);
}
function pollDialog(quiz) {
  const q = h("input", { maxlength: 200 }), opts = [h("input", { maxlength: 100 }), h("input", { maxlength: 100 })], box = h("div", {}), multi = h("input", { type: "checkbox" }), right = h("select", {}), er = h("div", { class: "err" });
  const redraw = () => { box.replaceChildren(...opts.map((o, i) => field("گزینه " + (i + 1), o))); right.replaceChildren(...opts.map((o, i) => h("option", { value: i }, "گزینه " + (i + 1)))); };
  redraw();
  modal(quiz ? "آزمون جدید" : "نظرسنجی جدید", field("سؤال", q), box, h("button", { class: "btn ghost sm", onclick: () => { if (opts.length < 10) { opts.push(h("input", { maxlength: 100 })); redraw(); } } }, "+ گزینه"), quiz ? field("پاسخ صحیح", right) : h("label", { class: "row" }, multi, " انتخاب چندگانه"), er,
    h("button", { class: "btn block", onclick: async () => { try { await api(`rooms/${S.room.id}/polls`, { method: "POST", body: { question: q.value, options: opts.map((o) => o.value), multi: multi.checked, quiz: quiz ? Number(right.value) : undefined } }); closeModal(); } catch (e) { er.textContent = e.message; } } }, "ارسال"));
}
function scheduleDialog() {
  const t = getComposer().ta, when = h("input", { type: "datetime-local" }), er = h("div", { class: "err" });
  modal("ارسال زمان‌بندی‌شده", h("p", { class: "sub wrap" }, "متن کادر پیام در زمان انتخابی ارسال می‌شود."), field("زمان ارسال", when), er, h("button", { class: "btn block", onclick: async () => { const ts = new Date(when.value).getTime(); if (!t.value.trim() || !ts || ts < Date.now() + 10000) { er.textContent = "متن و زمانی دست‌کم ۱۰ ثانیه بعد لازم است"; return; } try { await api(`rooms/${S.room.id}/messages`, { method: "POST", body: { text: t.value.trim(), send_at: ts } }); t.value = ""; localStorage.removeItem("bix_draft_" + S.room.id); closeModal(); toast("زمان‌بندی شد"); } catch (e) { er.textContent = e.message; } } }, "زمان‌بندی"));
}
async function scheduledDialog() { try { const l = await api(`rooms/${S.room.id}/scheduled`); modal("پیام‌های زمان‌بندی‌شده", ...(l.length ? l.map((m) => h("div", { class: "row" }, h("div", { class: "grow" }, h("div", {}, m.text), h("div", { class: "sub" }, dt(m.scheduled))), h("button", { class: "icon", onclick: async () => { await api("messages/" + m.id, { method: "DELETE" }).catch(fail); scheduledDialog(); } }, "لغو"))) : [h("div", { class: "center" }, "پیام زمان‌بندی‌شده‌ای ندارید.")])); } catch (e) { fail(e); } }
/* ---------- messages ---------- */
const ticks = (m, room) => (room.kind === "direct" && room.peer_read_id != null ? (room.peer_read_id >= m.id ? "✓✓" : "✓") : "");
function mediaEl(md) {
  const u = mediaUrl(md.key);
  if (md.mime.startsWith("image/")) { if (S.prefs.autodl === false) { const b = h("button", { class: "btn ghost sm", onclick: () => b.replaceWith(h("img", { src: u, alt: md.name })) }, "دانلود تصویر"); return b; } return h("img", { src: u, alt: md.name, loading: "lazy" }); }
  if (md.mime.startsWith("audio/")) return h("audio", { src: u, controls: true, preload: "none" });
  if (md.mime.startsWith("video/")) return h("video", { src: u, controls: true, preload: "metadata" });
  return h("a", { class: "file", href: u, download: md.name }, "📎 " + md.name);
}
function pollEl(m) {
  const p = m.poll, w = h("div", { class: "poll" }, h("b", {}, (p.quiz ? "❓ " : "📊 ") + p.question));
  p.options.forEach((o, i) => { const pct = p.total ? Math.round((o.count / p.total) * 100) : 0, cls = "opt" + (p.mine.includes(i) ? " mine" : "") + (p.correct != null ? (i === p.correct ? " ok" : p.mine.includes(i) ? " no" : "") : ""); w.append(h("button", { class: cls, onclick: (ev) => { ev.stopPropagation(); api(`messages/${m.id}/vote`, { method: "POST", body: { option: i } }).catch(fail); } }, h("i", { style: `width:${pct}%` }), h("span", {}, o.text + (p.mine.length || p.total ? " — " + o.count : "")))); });
  w.append(h("div", { class: "sub" }, p.total + " رأی" + (p.quiz ? " · آزمون" : p.multi ? " · چندگزینه‌ای" : ""))); return w;
}
function forwardPicker(m) { modal("ارسال به…", ...S.rooms.filter((r) => r.kind !== "channel" || r.role === "admin").map((r) => h("button", { class: "row", onclick: async () => { try { await api(`messages/${m.id}/forward`, { method: "POST", body: { room_id: r.id } }); closeModal(); toast("ارسال شد"); } catch (e) { fail(e); } } }, h("div", { class: "av sm" }, r.kind === "saved" ? "★" : init(r.title)), h("div", {}, r.title)))); }
function reportDialog(kind, target) { const t = h("textarea", { rows: 3, maxlength: 500 }); const close = modal("گزارش تخلف", field("دلیل گزارش", t), h("button", { class: "btn block", onclick: async () => { try { await api("reports", { method: "POST", body: { kind, target: String(target), reason: t.value } }); close(); toast("گزارش ثبت شد"); } catch (e) { fail(e); } } }, "ثبت گزارش")); }
function commentsDialog(loadUrl, title) {
  const list = h("div", {}), t = h("input", { placeholder: "نظر شما…", maxlength: 1000 }); let parent = null;
  const load = async () => { try { const cs = await api(loadUrl); const by = {}; cs.forEach((c) => (by[c.parent_id || 0] ??= []).push(c)); const rows = []; const walk = (pid, d) => (by[pid] || []).forEach((c) => { rows.push(h("div", { class: "row", style: `padding-inline-start:${14 + d * 24}px` }, avatar(c, "sm"), h("div", { class: "grow" }, h("div", { class: "sub" }, c.display_name + " · " + ago(c.created)), h("div", { class: "wrap" }, c.text)), h("button", { class: "icon", onclick: () => { parent = c.id; t.placeholder = "پاسخ به " + c.display_name; t.focus(); } }, "↩"), c.username === S.me.username || (title && title.own) ? h("button", { class: "icon", onclick: async () => { await api("comments/" + c.id, { method: "DELETE" }).catch(fail); load(); } }, "🗑") : null)); walk(c.id, Math.min(d + 1, 3)); }); walk(0, 0); list.replaceChildren(...(rows.length ? rows : [h("div", { class: "center" }, "هنوز نظری نیست.")])); } catch (e) { fail(e); } };
  const send = async () => { if (!t.value.trim()) return; try { await api(loadUrl, { method: "POST", body: { text: t.value, parent_id: parent } }); t.value = ""; parent = null; t.placeholder = "نظر شما…"; load(); } catch (e) { fail(e); } };
  t.addEventListener("keydown", (e) => e.key === "Enter" && send()); modal("نظرها", list, h("div", { class: "tools" }, t, h("button", { class: "btn", onclick: send }, "ارسال"))); load();
}
function msgEl(m) {
  const room = S.room, mine = m.sender === S.me.username, ch = room.kind === "channel";
  const el = h("div", { class: "m" + (mine && !ch ? " me" : "") + (ch ? " wide" : "") + (m.deleted ? " del" : "") + (m.pinned ? " pinned" : ""), onclick: () => { S.sel = S.sel === m.id ? null : m.id; render(); } });
  if (!mine && room.kind === "group") el.append(h("div", { class: "who" }, m.sender_name));
  if (m.fwd_from) el.append(h("div", { class: "fwd" }, "هدایت‌شده از @" + m.fwd_from));
  if (m.reply_to) el.append(h("div", { class: "quote" }, m.reply_to.sender + ": " + (m.reply_to.text || "پیام حذف‌شده")));
  if (m.deleted) el.append("این پیام حذف شد");
  else {
    if (m.media) { const x = mediaEl(m.media); if (m.extra && m.extra.type === "sticker") x.className = "sticker"; el.append(x); }
    if (m.extra && m.extra.type === "location") el.append(h("a", { class: "loc", href: `https://www.openstreetmap.org/?mlat=${m.extra.lat}&mlon=${m.extra.lng}#map=16/${m.extra.lat}/${m.extra.lng}`, target: "_blank", rel: "noopener" }, "📍 موقعیت مکانی (باز کردن نقشه)"));
    if (m.extra && m.extra.type === "contact") el.append(h("div", {}, "👤 " + m.extra.display_name + " ", h("button", { class: "btn sm ghost", onclick: (ev) => { ev.stopPropagation(); openRoomByUser(m.extra.username); } }, "پیام @" + m.extra.username)));
    if (m.poll) el.append(pollEl(m));
    if (m.text && !m.poll) el.append(h("span", {}, m.text));
  }
  const rs = Object.entries(m.reactions); if (rs.length) el.append(h("div", { class: "reacts" }, rs.map(([e, u]) => h("span", {}, e + " " + u.length))));
  if (ch && !m.deleted) el.append(h("button", { class: "btn sm ghost", style: "margin-top:4px", onclick: (ev) => { ev.stopPropagation(); commentsDialog(`messages/${m.id}/comments`, { own: room.role === "admin" }); } }, "💬 " + m.ncomments + " نظر"));
  el.append(h("div", { class: "meta" }, h("span", {}, tm(m.created)), m.edited ? h("span", {}, "ویرایش‌شده") : null, mine && !ch ? h("span", {}, ticks(m, room)) : null));
  const wrap = h("div", { class: "col", style: "flex:none" }, el);
  if (S.sel === m.id && !m.deleted) {
    const stop = (fn) => (ev) => { ev.stopPropagation(); S.sel = null; fn(); render(); }, a = h("div", { class: "actions" });
    ["👍", "❤️", "😂", "😮", "🙏"].forEach((e) => a.append(h("button", { "aria-label": "واکنش " + e, onclick: stop(() => api(`messages/${m.id}/react`, { method: "POST", body: { emoji: e } }).catch(fail)) }, e)));
    a.append(h("button", { onclick: stop(() => { S.reply = m; S.edit = null; }) }, "پاسخ"), h("button", { onclick: stop(() => forwardPicker(m)) }, "هدایت"));
    if (m.text) a.append(h("button", { onclick: stop(() => { (navigator.clipboard ? navigator.clipboard.writeText(m.text) : Promise.reject()).then(() => toast("کپی شد"), () => toast("کپی ممکن نیست")); }) }, "کپی"));
    if (!(["group", "channel"].includes(room.kind)) || room.role === "admin") a.append(h("button", { onclick: stop(() => api(`messages/${m.id}/pin`, { method: "POST" }).catch(fail)) }, m.pinned ? "برداشتن سنجاق" : "سنجاق"));
    if (mine && m.text && !m.poll) a.append(h("button", { onclick: stop(() => { S.edit = m; S.reply = null; composer.ta.value = m.text; }) }, "ویرایش"));
    if (mine || (["group", "channel"].includes(room.kind) && room.role === "admin")) a.append(h("button", { onclick: stop(() => { if (confirm("این پیام حذف شود؟")) api("messages/" + m.id, { method: "DELETE" }).catch(fail); }) }, "حذف"));
    if (!mine) a.append(h("button", { onclick: stop(() => reportDialog("message", m.id)) }, "گزارش"));
    wrap.append(a);
  }
  return wrap;
}
function roomInfo() {
  const r = S.room, body = [], admin = r.role === "admin" && ["group", "channel"].includes(r.kind);
  const tg = (label, key) => h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { S.room = await api("rooms/" + r.id, { method: "PATCH", body: { [key]: !r[key] } }); await loadRooms(); closeModal(); } catch (e) { fail(e); } } }, (r[key] ? "لغو " : "") + label);
  if (r.description) body.push(h("p", { class: "wrap" }, r.description));
  body.push(tg("بی‌صدا کردن", "muted"), tg("بایگانی", "archived"));
  body.push(h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: scheduledDialog }, "پیام‌های زمان‌بندی‌شده من"));
  if (S.folders.length) body.push(h("div", { class: "field" }, h("label", {}, "افزودن به پوشه"), h("div", { class: "seg" }, S.folders.map((f) => h("button", { "aria-pressed": String(f.rooms.includes(r.id)), onclick: async () => { const rooms = f.rooms.includes(r.id) ? f.rooms.filter((x) => x !== r.id) : [...f.rooms, r.id]; await api("folders/" + f.id, { method: "PATCH", body: { rooms } }).catch(fail); await loadFolders(); closeModal(); render(); } }, f.name)))));
  if (r.kind !== "saved") body.push(h("div", { class: "field" }, h("label", {}, "پیام‌های ناپدیدشونده"), seg([[0, "خاموش"], [3600, "۱ ساعت"], [86400, "۱ روز"], [604800, "۱ هفته"]], r.ttl, async (v) => { try { S.room = await api("rooms/" + r.id, { method: "PATCH", body: { ttl: v } }); await loadRooms(); closeModal(); roomInfo(); } catch (e) { fail(e); } })));
  if (r.kind === "direct" && r.peer) body.push(h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { const d = await api(`users/${r.peer}/block`, { method: "POST" }); toast(d.blocked ? "کاربر مسدود شد" : "مسدودیت برداشته شد"); } catch (e) { fail(e); } } }, "مسدود / رفع مسدودیت"), h("button", { class: "btn ghost block", onclick: () => reportDialog("user", r.peer) }, "گزارش کاربر"));
  if (["group", "channel"].includes(r.kind)) {
    if (admin) {
      const nm = h("input", { value: r.title }), add = h("input", { dir: "ltr", placeholder: "نام کاربری عضو جدید" });
      body.push(field("نام", nm), h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { await api("rooms/" + r.id, { method: "PATCH", body: { title: nm.value } }); await loadRooms(); toast("ذخیره شد"); } catch (e) { fail(e); } } }, "ذخیره نام"), field("افزودن عضو", add), h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { await api(`rooms/${r.id}/members`, { method: "POST", body: { username: add.value } }); add.value = ""; await loadRooms(); closeModal(); } catch (e) { fail(e); } } }, "افزودن"),
        h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { const d = await api(`rooms/${r.id}/invite`, { method: "POST" }); const link = location.origin + "/#join=" + d.code; modal("لینک دعوت", h("input", { value: link, dir: "ltr", readonly: true }), h("p", { class: "sub wrap" }, "کد دعوت: " + d.code), h("button", { class: "btn block", onclick: () => { navigator.clipboard && navigator.clipboard.writeText(link); toast("کپی شد"); } }, "کپی لینک")); } catch (e) { fail(e); } } }, r.invite ? "ساخت لینک دعوت جدید" : "ساخت لینک دعوت"));
      if (r.kind === "channel") body.push(h("button", { class: "btn ghost block", style: "margin-bottom:8px", onclick: async () => { try { const s = await api(`rooms/${r.id}/stats`); modal("آمار کانال", h("div", { class: "row" }, "مشترکین: " + s.subscribers), h("div", { class: "row" }, "پست‌ها: " + s.posts), h("div", { class: "row" }, "واکنش‌ها: " + s.reactions), h("div", { class: "row" }, "نظرها: " + s.comments)); } catch (e) { fail(e); } } }, "آمار کانال"), h("label", { class: "row" }, h("input", { type: "checkbox", checked: r.is_public, onchange: async (ev) => { try { await api("rooms/" + r.id, { method: "PATCH", body: { public: ev.target.checked } }); await loadRooms(); } catch (e) { fail(e); } } }), " کانال عمومی"));
    }
    body.push(h("h3", {}, (r.kind === "channel" ? "مشترکین: " + r.member_count : "اعضا (" + r.members.length + ")")), ...(r.kind === "group" ? r.members.map((m) => h("div", { class: "row" }, avatar(m, "sm"), h("div", { class: "grow" }, m.display_name, h("span", { class: "sub" }, " @" + m.username + (m.role === "admin" ? " · مدیر" : ""))), r.role === "admin" && m.username !== S.me.username ? h("button", { class: "icon", onclick: async () => { try { await api(`rooms/${r.id}/members/${m.username}`, { method: "DELETE" }); await loadRooms(); closeModal(); } catch (e) { fail(e); } } }, "حذف") : null)) : []));
    body.push(h("button", { class: "btn danger block", style: "margin-top:10px", onclick: async () => { if (!confirm("خارج می‌شوید؟")) return; try { await api(`rooms/${r.id}/members/${S.me.username}`, { method: "DELETE" }); S.room = null; closeModal(); loadRooms(); } catch (e) { fail(e); } } }, r.kind === "channel" ? "ترک کانال" : "خروج از گروه"));
  }
  modal(r.title, ...body);
}
function statusLine(r) {
  const typers = Object.keys(S.typing).filter((k) => k.startsWith(r.id + ":"));
  if (typers.length) return h("div", { class: "sub" }, "در حال نوشتن…");
  if (r.kind === "direct" && S.peer) return h("div", { class: "sub" }, S.peer.online ? [h("span", { class: "dot" }), "آنلاین"] : S.peer.last_seen ? "آخرین بازدید " + ago(S.peer.last_seen) : "آخرین بازدید: نامشخص");
  if (r.kind === "group") return h("div", { class: "sub" }, r.members.length + " عضو");
  if (r.kind === "channel") return h("div", { class: "sub" }, r.member_count + " مشترک");
  return null;
}
function chatView() {
  const r = S.room, c = getComposer(), had = document.activeElement === c.ta, searching = S.chatQ !== null, list = searching ? S.chatRes : S.msgs, canPost = r.kind !== "channel" || r.role === "admin";
  const hdr = h("header", { class: "bar" }, h("button", { class: "icon", "aria-label": "بازگشت", onclick: () => { S.room = null; S.chatQ = null; render(); } }, "→"), r.kind === "saved" ? h("div", { class: "av sm" }, "★") : avatar({ title: r.title, avatar: r.peer_avatar }, "sm"), h("h1", {}, r.title, statusLine(r)),
    r.kind === "direct" && r.peer ? [h("button", { class: "icon", "aria-label": "تماس صوتی", onclick: () => startCall(r.peer, "audio") }, "📞"), h("button", { class: "icon", "aria-label": "تماس تصویری", onclick: () => startCall(r.peer, "video") }, "🎥")] : null,
    h("button", { class: "icon", "aria-label": "جستجو در گفتگو", onclick: () => { S.chatQ = S.chatQ === null ? "" : null; S.chatRes = []; render(); } }, "🔍"), r.kind !== "saved" ? h("button", { class: "icon", "aria-label": "اطلاعات", onclick: roomInfo }, "ⓘ") : null);
  const w = h("div", { class: "col" }, hdr);
  if (searching) { const si = h("input", { placeholder: "جستجو در پیام‌ها… (Enter)", value: S.chatQ, id: "chatsearch", dir: "auto" }); si.addEventListener("keydown", (e) => { if (e.key === "Enter") { S.chatQ = si.value; runChatSearch(si.value); } }); w.append(h("div", { class: "tools" }, si)); setTimeout(() => si.focus(), 0); }
  if (S.pinned.length && !searching) w.append(h("div", { class: "pinbar" }, "📌", h("span", { class: "grow sub" }, S.pinned[S.pinned.length - 1].text || "پیوست")));
  const box = h("div", { class: "scroll", id: "scroll" }), l = h("div", { class: "msgs" });
  if (S.hasMore && !searching) l.append(h("button", { class: "btn ghost", onclick: older }, "پیام‌های قدیمی‌تر"));
  if (!list.length) l.append(h("div", { class: "center" }, searching ? "نتیجه‌ای پیدا نشد." : "اولین پیام را بفرستید."));
  list.forEach((m) => l.append(msgEl(m))); box.append(l); w.append(box);
  const ctx = S.reply || S.edit;
  if (ctx) w.append(h("div", { class: "ctx" }, h("span", { class: "grow sub" }, (S.edit ? "ویرایش: " : "پاسخ به ") + (ctx.text || "پیوست")), h("button", { class: "icon", "aria-label": "لغو", onclick: () => { if (S.edit) c.ta.value = ""; S.reply = S.edit = null; render(); } }, "✕")));
  if (canPost) { w.append(c); if (c.dataset.room !== String(r.id)) { c.dataset.room = r.id; c.ta.value = localStorage.getItem("bix_draft_" + r.id) || ""; } }
  else w.append(h("div", { class: "center sub", style: "padding:12px" }, "فقط مدیران می‌توانند در این کانال پست بگذارند."));
  return w;
}
/* ---------- calls (1:1 WebRTC; signaling via the server, STUN only) ---------- */
const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
function callUI() {
  const c = S.call, ov = $("#overlay"); if (!c) { ov.hidden = true; ov.replaceChildren(); return; }
  ov.hidden = false;
  const rv = h("video", { autoplay: true, playsinline: true }), lv = h("video", { autoplay: true, playsinline: true, muted: true, class: "me" }); rv.srcObject = c.remote || null; lv.srcObject = c.stream || null; c.rv = rv;
  const btn = (t, cls, fn, label) => h("button", { class: cls, "aria-label": label, onclick: fn }, t);
  ov.replaceChildren(h("div", { style: "padding:16px;text-align:center" }, h("b", {}, "@" + c.peer), h("div", { class: "sub" }, { ringing: c.caller ? "در حال زنگ‌خوردن…" : "تماس ورودی", connecting: "در حال اتصال…", live: "برقرار", }[c.state] || "")),
    h("div", { class: "callvid" }, rv, c.kind === "video" ? lv : null),
    h("div", { class: "ctrl" }, !c.caller && c.state === "ringing" ? btn("✅", "", () => acceptCall(), "پذیرش") : null, c.state !== "ringing" || c.caller ? btn(c.muted ? "🔇" : "🎤", c.muted ? "on" : "", () => { c.muted = !c.muted; c.stream && c.stream.getAudioTracks().forEach((t) => (t.enabled = !c.muted)); callUI(); }, "میکروفون") : null,
      c.kind === "video" && c.state !== "ringing" ? btn("🎥", c.camOff ? "on" : "", () => { c.camOff = !c.camOff; c.stream && c.stream.getVideoTracks().forEach((t) => (t.enabled = !c.camOff)); callUI(); }, "دوربین") : null,
      rv.setSinkId ? btn("🔊", "", async () => { try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audiooutput"); if (ds.length) { c.sink = ((c.sink || 0) + 1) % ds.length; await rv.setSinkId(ds[c.sink].deviceId); toast("خروجی: " + (ds[c.sink].label || "دستگاه " + (c.sink + 1))); } } catch { toast("تغییر خروجی ممکن نیست"); } }, "انتخاب بلندگو") : null, btn("📵", "end", () => endCall("ended"), "قطع تماس"))); 
}
async function makePc(c) {
  c.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: c.kind === "video" });
  let ice = ICE; try { ice = await api("ice"); } catch {} const pc = new RTCPeerConnection({ iceServers: ice.iceServers }); c.pc = pc; c.relay = !!ice.turn; c.queue = []; c.stream.getTracks().forEach((t) => pc.addTrack(t, c.stream));
  pc.onicecandidate = (e) => e.candidate && api(`calls/${c.id}/signal`, { method: "POST", body: { data: { ice: e.candidate } } }).catch(() => {});
  pc.ontrack = (e) => { c.remote = e.streams[0]; if (c.rv) c.rv.srcObject = c.remote; };
  pc.onconnectionstatechange = () => { if (pc.connectionState === "connected") { c.state = "live"; callUI(); } if (["failed", "disconnected"].includes(pc.connectionState) && S.call === c) setTimeout(() => S.call === c && pc.connectionState !== "connected" && endCall("ended"), 4000); };
}
async function startCall(peer, kind) {
  if (S.call) return toast("تماس دیگری در جریان است");
  if (!navigator.mediaDevices || !window.RTCPeerConnection) return toast("مرورگر شما از تماس پشتیبانی نمی‌کند");
  try { const r = await api("calls", { method: "POST", body: { to: peer, kind } }); S.call = { id: r.id, peer, kind, caller: true, state: "ringing" }; await makePc(S.call); callUI(); S.call.timer = setTimeout(() => S.call && S.call.state === "ringing" && endCall("missed"), 40000); } catch (e) { S.call = null; callUI(); fail(e); }
}
function incomingCall(c) { if (S.call || !S.prefs.ncall) { api(`calls/${c.id}/status`, { method: "POST", body: { status: "declined" } }).catch(() => {}); return; } S.call = { id: c.id, peer: c.from, kind: c.kind, caller: false, state: "ringing" }; notifySound(); desktopNotify("تماس ورودی", "@" + c.from, "call"); callUI(); }
async function acceptCall() { const c = S.call; try { await makePc(c); c.state = "connecting"; callUI(); await api(`calls/${c.id}/status`, { method: "POST", body: { status: "accepted" } }); } catch (e) { fail(e); endCall("declined"); } }
async function callStatus(e) {
  const c = S.call; if (!c || c.id !== e.call_id) return;
  if (e.status === "accepted" && c.caller) { c.state = "connecting"; clearTimeout(c.timer); callUI(); const offer = await c.pc.createOffer(); await c.pc.setLocalDescription(offer); api(`calls/${c.id}/signal`, { method: "POST", body: { data: { sdp: c.pc.localDescription } } }).catch(fail); }
  else if (["ended", "declined", "missed"].includes(e.status)) { toast(e.status === "declined" ? "تماس رد شد" : "تماس پایان یافت"); cleanupCall(); }
}
async function callSignal(e) {
  const c = S.call; if (!c || c.id !== e.call_id || !c.pc) return; const d = e.data || {};
  try {
    if (d.sdp) { await c.pc.setRemoteDescription(d.sdp); for (const x of c.queue.splice(0)) await c.pc.addIceCandidate(x); if (d.sdp.type === "offer") { const ans = await c.pc.createAnswer(); await c.pc.setLocalDescription(ans); api(`calls/${c.id}/signal`, { method: "POST", body: { data: { sdp: c.pc.localDescription } } }).catch(fail); } }
    else if (d.ice) { if (c.pc.remoteDescription) await c.pc.addIceCandidate(d.ice); else c.queue.push(d.ice); }
  } catch (x) { console.error(x); }
}
function cleanupCall() { const c = S.call; if (!c) return; clearTimeout(c.timer); if (c.stream) c.stream.getTracks().forEach((t) => t.stop()); if (c.pc) c.pc.close(); S.call = null; callUI(); }
function endCall(status) { const c = S.call; if (!c) return; api(`calls/${c.id}/status`, { method: "POST", body: { status } }).catch(() => {}); cleanupCall(); }
