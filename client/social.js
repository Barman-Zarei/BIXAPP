/* ---------- social tab ---------- */
const SUBS = [["home", "خانه"], ["explore", "اکتشاف"], ["reels", "ریلز"], ["me", "پروفایل"]];
async function loadFeed(reset) {
  const so = S.soc; if (so.loading) return; so.loading = true; if (reset) so.feedType = "home";
  try { const q = new URLSearchParams({ type: so.sub === "reels" ? "reels" : so.feedType || "home" }); if (!reset && so.next) for (const [k, v] of Object.entries(so.next)) q.set(k, v);
    const r = await api("feed?" + q); const mine = so.sub === "reels" ? "reels" : "feed"; so[mine] = reset ? r.items : [...(so[mine] || []), ...r.items]; so.next = r.next;
    if (so.sub !== "reels" && reset && !r.items.length && so.feedType !== "recommended") { so.feedType = "recommended"; so.loading = false; return loadFeed(true); }
  } catch (e) { fail(e); } so.loading = false; render();
}
async function loadStories() { try { S.soc.stories = await api("stories"); } catch {} render(); }
async function loadNotifCount() { try { S.soc.notif = (await api("notifications")).unread; } catch {} render(); }
function socialInit() { if (S.soc.ready) return; S.soc.ready = true; loadStories(); loadNotifCount(); loadFeed(true); }
function openTag(tag) { closeModal(); S.soc.sub = "explore"; S.soc.tag = tag; api("tags/" + encodeURIComponent(tag) + "/posts").then((r) => { S.soc.tagPosts = r.items; render(); }).catch(fail); render(); }
function openProfile(username) { closeModal(); S.tab = "social"; S.soc.sub = "me"; S.soc.profile = username; S.soc.pdata = null; api("users/" + encodeURIComponent(username)).then(async (p) => { S.soc.pdata = p; S.soc.pposts = []; S.soc.preels = []; S.soc.phl = []; render(); const [a, b, c] = await Promise.all([api(`users/${username}/posts`).catch(() => ({ items: [] })), api(`users/${username}/posts?kind=reel`).catch(() => ({ items: [] })), api(`users/${username}/highlights`).catch(() => [])]); S.soc.pposts = a.items; S.soc.preels = b.items; S.soc.phl = c; if (p.relation === "self") S.soc.bm = (await api("bookmarks").catch(() => ({ items: [] }))).items; render(); }).catch(fail); render(); }
function postMedia(m) { const u = mediaUrl(m.key); return m.mime.startsWith("video/") ? h("video", { src: u, controls: true, preload: "metadata", playsinline: true }) : h("img", { src: u, alt: "", loading: "lazy" }); }
function sharePost(p) { modal("اشتراک‌گذاری پست", ...S.rooms.filter((r) => r.kind !== "channel" || r.role === "admin").map((r) => h("button", { class: "row", onclick: async () => { try { await api(`rooms/${r.id}/messages`, { method: "POST", body: { text: `📷 پست @${p.user.username}: ${p.caption.slice(0, 80)}\n${location.origin}/#post=${p.id}` } }); closeModal(); toast("ارسال شد"); } catch (e) { fail(e); } } }, h("div", { class: "av sm" }, r.kind === "saved" ? "★" : init(r.title)), h("div", {}, r.title)))); }
function postEl(p, refresh) {
  const upd = (np) => { for (const k of ["feed", "reels", "pposts", "bm", "tagPosts"]) { const a = S.soc[k]; if (a) { const i = a.findIndex((x) => x.id === p.id); if (i > -1) a[i] = np; } } render(); };
  const mine = p.user.username === S.me.username;
  const car = h("div", { class: "carousel" }, p.media.map(postMedia));
  return h("article", { class: "post" }, h("div", { class: "hd" }, h("button", { onclick: () => openProfile(p.user.username) }, avatar(p.user, "sm")), h("div", { class: "grow" }, h("b", {}, p.user.display_name), h("div", { class: "sub" }, ago(p.created))),
    h("button", { class: "icon", "aria-label": "گزینه‌ها", onclick: () => modal("گزینه‌های پست", ...(mine ? [h("button", { class: "row", onclick: () => { closeModal(); const t = h("textarea", { rows: 4, maxlength: 2200 }, ""); t.value = p.caption; modal("ویرایش توضیح", t, h("button", { class: "btn block", style: "margin-top:8px", onclick: async () => { try { upd(await api("posts/" + p.id, { method: "PATCH", body: { caption: t.value } })); closeModal(); } catch (e) { fail(e); } } }, "ذخیره")); } }, "ویرایش توضیح"), h("button", { class: "row", onclick: async () => { if (!confirm("پست حذف شود؟")) return; try { await api("posts/" + p.id, { method: "DELETE" }); for (const k of ["feed", "reels", "pposts", "bm", "tagPosts", "preels"]) if (S.soc[k]) S.soc[k] = S.soc[k].filter((x) => x.id !== p.id); closeModal(); render(); } catch (e) { fail(e); } } }, "حذف پست")] : [h("button", { class: "row", onclick: () => { closeModal(); reportDialog("post", p.id); } }, "گزارش پست")])) }, "⋯")),
    car, h("div", { class: "acts" }, h("button", { "aria-label": "پسندیدن", onclick: () => api(`posts/${p.id}/like`, { method: "POST" }).then(upd).catch(fail) }, p.liked ? "❤️" : "🤍"), h("button", { "aria-label": "نظر", onclick: () => commentsDialog(`posts/${p.id}/comments`, { own: mine }) }, "💬"), h("button", { "aria-label": "ارسال", onclick: () => sharePost(p) }, "📤"), h("span", { class: "grow" }), h("button", { "aria-label": "ذخیره", onclick: () => api(`posts/${p.id}/bookmark`, { method: "POST" }).then(upd).catch(fail) }, p.bookmarked ? "🔖" : "📑")),
    h("div", { class: "cap" }, h("b", {}, p.likes + " پسند · " + p.comments + " نظر")), p.caption ? h("div", { class: "cap wrap" }, h("b", {}, p.user.username + " "), tagText(p.caption, openTag)) : null);
}
function followBtn(u, after) { const label = { none: "دنبال کردن", following: "دنبال می‌کنید", requested: "درخواست داده‌شد", self: "" }; const b = h("button", { class: "btn sm" + (u.relation === "none" ? "" : " ghost"), onclick: async () => { try { const r = await api(`users/${u.username}/follow`, { method: "POST" }); u.relation = r.relation; b.textContent = label[r.relation]; b.className = "btn sm" + (r.relation === "none" ? "" : " ghost"); after && after(); } catch (e) { fail(e); } } }, label[u.relation || "none"]); return b; }
/* stories */
function storyViewer(groups, gi) {
  const ov = $("#overlay"); let si = 0, timer = null, vid = null; const g = groups[gi]; if (!g) { ov.hidden = true; ov.replaceChildren(); loadStories(); return; }
  const next = () => { clearTimeout(timer); if (si + 1 < g.stories.length) { si++; show(); } else storyViewer(groups, gi + 1); }, prev = () => { clearTimeout(timer); if (si > 0) si--; show(); }, close = () => { clearTimeout(timer); ov.hidden = true; ov.replaceChildren(); loadStories(); };
  function show() {
    const s = g.stories[si]; ov.hidden = false; api(`stories/${s.id}/view`, { method: "POST" }).catch(() => {});
    const body = h("div", { style: `flex:1;display:flex;align-items:center;justify-content:center;background:${s.kind === "text" ? s.bg : "#000"};position:relative;min-height:0` });
    if (s.kind === "text") body.append(h("div", { style: "font-size:1.6rem;padding:24px;text-align:center;white-space:pre-wrap" }, s.text));
    else if (s.kind === "image") body.append(h("img", { src: mediaUrl(s.media.key), alt: "", style: "max-width:100%;max-height:100%" }));
    else { vid = h("video", { src: mediaUrl(s.media.key), autoplay: true, playsinline: true, style: "max-width:100%;max-height:100%" }); vid.addEventListener("ended", next); body.append(vid); }
    body.append(h("button", { "aria-label": "قبلی", style: "position:absolute;inset:0 50% 0 0;opacity:0", onclick: prev }), h("button", { "aria-label": "بعدی", style: "position:absolute;inset:0 0 0 50%;opacity:0", onclick: next }));
    if (s.kind === "image" || s.kind === "text") { clearTimeout(timer); timer = setTimeout(next, 6000); }
    const reply = h("input", { placeholder: "پاسخ به استوری…", style: "color:#111" }), send = async (t) => { if (!t.trim()) return; try { await api(`stories/${s.id}/reply`, { method: "POST", body: { text: t } }); toast("ارسال شد"); reply.value = ""; } catch (e) { fail(e); } };
    reply.addEventListener("keydown", (e) => e.key === "Enter" && send(reply.value));
    ov.replaceChildren(h("div", { class: "prog" }, g.stories.map((_, i) => h("i", {}, h("b", { style: i < si ? "inset:0" : i === si ? "inset:0" : "" })))), h("div", { class: "tools" }, avatar(g.user, "sm"), h("b", { class: "grow" }, g.user.display_name + (s.close_friends ? " 💚" : "")), h("span", { class: "sub" }, ago(s.created)), g.self ? h("button", { class: "icon", style: "color:#fff", onclick: () => { clearTimeout(timer); vid && vid.pause(); api(`stories/${s.id}/viewers`).then((v) => modal("بینندگان (" + v.length + ")", ...(v.length ? v.map((u) => userRow(u, () => {})) : [h("div", { class: "center" }, "هنوز کسی ندیده است.")]), h("button", { class: "btn ghost block", style: "margin-top:8px", onclick: async () => { const t = prompt("عنوان هایلایت:"); if (t) { await api(`stories/${s.id}/highlight`, { method: "POST", body: { title: t } }).catch(fail); toast("به هایلایت‌ها اضافه شد"); } } }, "افزودن به هایلایت"), h("button", { class: "btn danger block", style: "margin-top:8px", onclick: async () => { await api("stories/" + s.id, { method: "DELETE" }).catch(fail); closeModal(); close(); } }, "حذف استوری"))).catch(fail); } }, "👁 " + (s.views ?? 0)) : null, h("button", { class: "icon", style: "color:#fff", "aria-label": "بستن", onclick: close }, "✕")), body,
      !g.self ? h("div", { class: "tools", style: "background:#111" }, reply, ["❤️", "😂", "😮"].map((e) => h("button", { class: "icon", onclick: () => send(e) }, e))) : null);
  }
  show();
}
function createDialog() {
  const items = [["📷 پست جدید", () => composePost("post")], ["🎬 ریلز جدید", () => composePost("reel")], ["⭕ استوری متنی", () => composeStory("text")], ["🖼 استوری تصویر/ویدیو", () => composeStory("media")]];
  modal("ایجاد", ...items.map(([t, fn]) => h("button", { class: "row", onclick: () => { closeModal(); fn(); } }, t)));
}
async function composePost(kind) {
  const files = await pickFile(kind === "reel" ? "video/mp4,video/webm" : "image/*,video/mp4,video/webm", kind !== "reel"); if (!files.length) return;
  const cap = h("textarea", { rows: 3, maxlength: 2200, placeholder: "توضیح… (می‌توانید #هشتگ و @نام‌کاربری بنویسید)" }), er = h("div", { class: "err" });
  const close = modal(kind === "reel" ? "ریلز جدید" : "پست جدید", h("p", { class: "sub" }, files.length + " فایل انتخاب شد"), cap, er, h("button", { class: "btn block", style: "margin-top:8px", onclick: async (ev) => { ev.target.disabled = true; try { const keys = []; for (const f of files.slice(0, 10)) keys.push((await uploadFile(f, f.name)).key); await api("posts", { method: "POST", body: { caption: cap.value, media: keys, kind } }); close(); S.soc.sub = kind === "reel" ? "reels" : "home"; S.soc.next = null; loadFeed(true); toast("منتشر شد"); } catch (e) { er.textContent = e.message; ev.target.disabled = false; } } }, "انتشار"));
}
async function composeStory(mode) {
  let file = null; if (mode === "media") { [file] = await pickFile("image/*,video/mp4,video/webm"); if (!file) return; }
  const txt = h("textarea", { rows: 4, maxlength: 300, placeholder: "متن استوری…" }), bg = h("input", { type: "color", value: "#2a3fa8" }), cf = h("input", { type: "checkbox" }), er = h("div", { class: "err" });
  const close = modal("استوری جدید", mode === "text" ? [txt, field("رنگ پس‌زمینه", bg)] : h("p", { class: "sub" }, file.name), h("label", { class: "row" }, cf, " فقط دوستان نزدیک 💚"), er, h("button", { class: "btn block", onclick: async (ev) => { ev.target.disabled = true; try { const body = { close_friends: cf.checked }; if (mode === "text") Object.assign(body, { kind: "text", text: txt.value, bg: bg.value }); else { const u = await uploadFile(file, file.name); Object.assign(body, { kind: file.type.startsWith("video/") ? "video" : "image", upload: u.key }); } await api("stories", { method: "POST", body }); close(); loadStories(); toast("استوری منتشر شد"); } catch (e) { er.textContent = e.message; ev.target.disabled = false; } } }, "انتشار"));
}
async function notifDialog() {
  try { const r = await api("notifications"); S.soc.notif = 0; api("notifications/read", { method: "POST" }).catch(() => {}); const txt = { like: "پست شما را پسندید", comment: "برای پست شما نظر گذاشت", reply: "به نظر شما پاسخ داد", follow: "شما را دنبال کرد", follow_request: "درخواست دنبال‌کردن داد", follow_accepted: "درخواست شما را پذیرفت", mention: "شما را منشن کرد" };
    modal("اعلان‌ها", ...(r.items.length ? r.items.map((n) => h("button", { class: "row", onclick: () => n.actor && openProfile(n.actor.username) }, n.actor ? avatar(n.actor, "sm") : null, h("div", { class: "grow wrap" }, h("b", {}, n.actor ? n.actor.display_name : "کاربر"), " " + (txt[n.kind] || n.kind), h("div", { class: "sub" }, ago(n.created))))) : [h("div", { class: "center" }, "اعلانی ندارید.")])); render(); } catch (e) { fail(e); }
}
function exploreView() {
  const so = S.soc, q = h("input", { placeholder: "جستجوی کاربر یا #هشتگ…", id: "exq", value: so.eq || "" }), box = h("div", { class: "scroll" });
  q.addEventListener("input", async () => { so.eq = q.value; if (q.value.replace(/^#/, "").trim().length < 2) { so.sr = null; return render(false, "exq"); } try { so.sr = await api("explore/search?q=" + encodeURIComponent(q.value.trim())); } catch {} render(false, "exq"); });
  if (so.tag) { box.append(h("div", { class: "tools" }, h("b", { class: "grow" }, "#" + so.tag), h("button", { class: "btn ghost sm", onclick: () => { so.tag = null; render(); } }, "بازگشت")), ...(so.tagPosts || []).map((p) => postEl(p))); return wrapSub(box, q); }
  if (so.sr) { box.append(...so.sr.users.map((u) => userRow(u, () => openProfile(u.username))), h("div", { class: "chips" }, so.sr.tags.map((t) => h("button", { class: "chip", onclick: () => openTag(t.tag) }, "#" + t.tag + " (" + t.n + ")")))); if (!so.sr.users.length && !so.sr.tags.length) box.append(h("div", { class: "center" }, "نتیجه‌ای پیدا نشد.")); return wrapSub(box, q); }
  if (!so.ex) { api("explore").then((r) => { so.ex = r; render(); }).catch(fail); box.append(h("div", { class: "spin" })); return wrapSub(box, q); }
  const e = so.ex; box.append(h("div", { class: "chips" }, e.hashtags.map((t) => h("button", { class: "chip", onclick: () => openTag(t.tag) }, "#" + t.tag))));
  if (e.recommended.length) box.append(h("h3", { style: "padding:0 12px" }, "حساب‌های پیشنهادی"), ...e.recommended.map((u) => { const x = { ...u, relation: "none" }; return h("div", { class: "row" }, h("button", { onclick: () => openProfile(u.username) }, avatar(u, "sm")), h("div", { class: "grow" }, h("div", {}, u.display_name), h("div", { class: "sub" }, u.followers + " دنبال‌کننده")), followBtn(x)); }));
  box.append(h("h3", { style: "padding:0 12px" }, "پربازدیدها"), h("div", { class: "grid" }, e.trending.map((p) => h("button", { onclick: () => modal("پست", postEl(p)) }, p.media[0].mime.startsWith("video/") ? h("video", { src: mediaUrl(p.media[0].key), muted: true }) : h("img", { src: mediaUrl(p.media[0].key), alt: "", loading: "lazy" })))));
  if (e.videos.length) box.append(h("h3", { style: "padding:0 12px" }, "ویدیوهای محبوب"), h("div", { class: "grid" }, e.videos.map((p) => h("button", { onclick: () => modal("ریلز", postEl(p)) }, h("video", { src: mediaUrl(p.media[0].key), muted: true })))));
  if (!e.trending.length && !e.videos.length && !e.recommended.length) box.append(h("div", { class: "center" }, "هنوز محتوایی برای کشف نیست."));
  return wrapSub(box, q);
}
const wrapSub = (box, top) => h("div", { class: "col" }, h("div", { class: "tools" }, top), box);
function reelsView() {
  const so = S.soc, box = h("div", { class: "reels" }); if (!so.reels) { loadFeed(true); return h("div", { class: "spin" }); }
  if (!so.reels.length) return h("div", { class: "center" }, "هنوز ریلزی نیست. اولین ریلز را شما بسازید!");
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target.querySelector("video"); if (!v) return; if (e.isIntersecting) { v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.7 });
  so.reels.forEach((p, i) => { const v = h("video", { src: mediaUrl(p.media[0].key), loop: true, playsinline: true, preload: "metadata" }), el = h("div", { class: "reel" }, v, h("div", { class: "info" }, h("b", { onclick: () => openProfile(p.user.username) }, "@" + p.user.username), h("div", { class: "wrap" }, tagText(p.caption, openTag))),
    h("div", { class: "side" }, h("button", { "aria-label": "پسندیدن", onclick: () => api(`posts/${p.id}/like`, { method: "POST" }).then((np) => { so.reels[i] = np; render(); }).catch(fail) }, p.liked ? "❤️" : "🤍"), h("small", {}, p.likes), h("button", { "aria-label": "نظر", onclick: () => commentsDialog(`posts/${p.id}/comments`, { own: false }) }, "💬"), h("small", {}, p.comments), h("button", { "aria-label": "ارسال", onclick: () => sharePost(p) }, "📤"), h("button", { "aria-label": "ذخیره", onclick: () => api(`posts/${p.id}/bookmark`, { method: "POST" }).then((np) => { so.reels[i] = np; render(); }).catch(fail) }, p.bookmarked ? "🔖" : "📑"), h("button", { "aria-label": "صدا", onclick: () => { v.muted = !v.muted; } }, "🔊"))); v.muted = true; box.append(el); setTimeout(() => io.observe(el), 0); });
  if (so.next) box.addEventListener("scroll", () => { if (box.scrollTop + box.clientHeight * 2 > box.scrollHeight && !so.loading) loadFeed(false); });
  return box;
}
function profileView() {
  const so = S.soc, un = so.profile || S.me.username; if (!so.pdata || so.pdata.username !== un) { openProfile(un); return h("div", { class: "spin" }); }
  const p = so.pdata, self = p.relation === "self", tab = so.ptab || "posts", box = h("div", { class: "scroll" });
  box.append(h("div", { class: "pf" }, avatar(p, "lg"), h("div", { class: "grow" }, h("b", {}, p.display_name), h("div", { class: "sub ltr" }, "@" + p.username + (p.private ? " 🔒" : "")), h("div", { class: "n" }, [["posts", "پست"], ["followers", "دنبال‌کننده"], ["following", "دنبال‌شونده"]].map(([k, l]) => h("button", { onclick: () => { if (k !== "posts") api(`users/${un}/${k}`).then((r) => modal(l, ...(r.length ? r.map((u) => userRow(u, () => openProfile(u.username))) : [h("div", { class: "center" }, "خالی است")]))).catch(fail); } }, h("b", {}, p[k]), l))))),
    p.bio ? h("div", { class: "cap wrap" }, p.bio) : null, p.website ? h("div", { class: "cap" }, h("a", { href: p.website, target: "_blank", rel: "noopener noreferrer nofollow" }, p.website)) : null,
    h("div", { class: "tools" }, self ? [h("button", { class: "btn ghost sm grow", onclick: () => { S.tab = "settings"; render(); } }, "ویرایش پروفایل"), h("button", { class: "btn ghost sm", onclick: async () => { try { const r = await api("follow-requests"); modal("درخواست‌های دنبال‌کردن", ...(r.length ? r.map((u) => h("div", { class: "row" }, avatar(u, "sm"), h("div", { class: "grow" }, u.display_name), h("button", { class: "btn sm", onclick: async () => { await api(`follow-requests/${u.username}/accept`, { method: "POST" }).catch(fail); closeModal(); } }, "قبول"), h("button", { class: "btn sm ghost", onclick: async () => { await api(`follow-requests/${u.username}/decline`, { method: "POST" }).catch(fail); closeModal(); } }, "رد"))) : [h("div", { class: "center" }, "درخواستی نیست")])); } catch (e) { fail(e); } } }, "درخواست‌ها")] : [followBtn(p, () => openProfile(un)), h("button", { class: "btn ghost sm", onclick: () => openRoomByUser(un) }, "پیام")]));
  if (so.phl && so.phl.length) box.append(h("div", { class: "stories" }, so.phl.map((hl) => h("button", { class: "story", onclick: () => storyViewer([{ user: p, self: false, stories: hl.stories }], 0) }, h("div", { class: "ring" }, h("div", { class: "av" }, "★")), hl.title))));
  const tabs = [["posts", "پست‌ها"], ["reels", "ریلز"], ...(self ? [["saved", "ذخیره‌شده"]] : [])];
  box.append(h("div", { class: "chips" }, tabs.map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(tab === k), onclick: () => { so.ptab = k; render(); } }, l))));
  const items = tab === "posts" ? so.pposts : tab === "reels" ? so.preels : so.bm; if (!p.can_view) box.append(h("div", { class: "center" }, "🔒 این حساب خصوصی است. برای دیدن پست‌ها دنبالش کنید."));
  else if (!items) box.append(h("div", { class: "spin" })); else if (!items.length) box.append(h("div", { class: "center" }, "چیزی برای نمایش نیست."));
  else box.append(h("div", { class: "grid" }, items.map((x) => h("button", { onclick: () => modal("پست", postEl(x)) }, x.media[0].mime.startsWith("video/") ? h("video", { src: mediaUrl(x.media[0].key), muted: true }) : h("img", { src: mediaUrl(x.media[0].key), alt: "", loading: "lazy" })))));
  return h("div", { class: "col" }, so.profile && so.profile !== S.me.username ? h("header", { class: "bar" }, h("button", { class: "icon", onclick: () => { so.profile = null; so.pdata = null; render(); } }, "→"), h("h1", {}, "@" + un)) : null, box);
}
function socialView() {
  socialInit(); const so = S.soc; let v;
  if (so.sub === "home") {
    const box = h("div", { class: "scroll" }); const st = h("div", { class: "stories" }, h("button", { class: "story", onclick: createDialog }, h("div", { class: "av", style: "font-size:1.6rem" }, "+"), "ایجاد"));
    so.stories.forEach((g, i) => st.append(h("button", { class: "story", onclick: () => storyViewer(so.stories, i) }, h("div", { class: "ring" + (g.all_seen ? " seen" : "") }, avatar(g.user)), g.self ? "شما" : g.user.display_name.slice(0, 10))));
    box.append(st); (so.feed || []).forEach((p) => box.append(postEl(p)));
    if (!so.feed) box.append(h("div", { class: "spin" })); else if (!so.feed.length) box.append(h("div", { class: "center" }, "هنوز پستی نیست. کاربران را دنبال کنید یا اولین پست را بسازید."));
    if (so.next) box.append(h("div", { class: "tools" }, h("button", { class: "btn ghost block", onclick: () => loadFeed(false) }, "بیشتر")));
    v = box;
  } else v = so.sub === "explore" ? exploreView() : so.sub === "reels" ? reelsView() : profileView();
  return h("div", { class: "col" }, h("header", { class: "bar" }, h("h1", {}, "اجتماعی"), h("button", { class: "icon", "aria-label": "اعلان‌ها", onclick: notifDialog }, "🔔", so.notif ? h("span", { class: "pill" }, so.notif) : null), h("button", { class: "icon", "aria-label": "ایجاد", onclick: createDialog }, "＋")),
    h("div", { class: "chips" }, SUBS.map(([k, l]) => h("button", { class: "chip", "aria-pressed": String(so.sub === k), onclick: () => { so.sub = k; if (k === "home" && !so.feed) loadFeed(true); if (k === "me") { so.profile = null; so.pdata = null; } render(); } }, l))), v);
}
