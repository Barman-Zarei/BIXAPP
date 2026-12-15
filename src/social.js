import { bad, json, readJson, str, ph, limit } from "./util.js";
import { push, ONLINE_MS } from "./events.js";
import { userView } from "./auth.js";
import { saveOwned } from "./owned.js";
import { listComments, addComment } from "./comments.js";
import { dmTo } from "./chat.js";
const DAY = 86400000;
async function notify(env, uid, kind, actor, target) {
  if (!uid || uid === actor.id) return;
  await env.DB.prepare("INSERT INTO notifications(user_id,kind,actor_id,target,created) VALUES(?,?,?,?,?)").bind(uid, kind, actor.id, target, Date.now()).run();
  await push(env, [uid], { type: "notif", kind, actor: actor.username });
}
const VISIBLE = `p.deleted=0 AND u.deactivated=0 AND (u.private=0 OR u.id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=u.id AND f.status='accepted'))
 AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=?1 AND b.blocked_id=u.id) OR (b.user_id=u.id AND b.blocked_id=?1))`;
const POST_SQL = `SELECT p.id,p.kind,p.caption,p.media,p.created,u.username,u.display_name,u.avatar_key,
 (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) likes,(SELECT COUNT(*) FROM comments c WHERE c.target='p:'||p.id) ncomments,
 EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=?1) liked,EXISTS(SELECT 1 FROM bookmarks b WHERE b.post_id=p.id AND b.user_id=?1) bookmarked
 FROM posts p JOIN users u ON u.id=p.user_id`;
const pv = (r) => ({ id: r.id, kind: r.kind, caption: r.caption, media: JSON.parse(r.media), created: r.created, user: { username: r.username, display_name: r.display_name || r.username, avatar: r.avatar_key }, likes: r.likes, comments: r.ncomments, liked: !!r.liked, bookmarked: !!r.bookmarked });
const SCORE = "((SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id)*3+(SELECT COUNT(*) FROM comments c WHERE c.target='p:'||p.id)*2+1)*1.0/(1.0+(?2-p.created)/43200000.0)";
async function userBy(env, name) { const u = await env.DB.prepare("SELECT id,username,display_name,private,deactivated FROM users WHERE username=?").bind(name).first(); return u && !u.deactivated ? u : null; }
async function canView(env, viewer, u) {
  if (viewer === u.id || !u.private) return true;
  return !!(await env.DB.prepare("SELECT 1 FROM follows WHERE follower_id=? AND followee_id=? AND status='accepted'").bind(viewer, u.id).first());
}
const blockedEither = async (env, a, b) => !!(await env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=?1 AND blocked_id=?2) OR (user_id=?2 AND blocked_id=?1)").bind(a, b).first());
/* ---- profiles & follow ---- */
export async function profile(c) {
  const u = await c.env.DB.prepare("SELECT id,username,display_name,bio,website,avatar_key,last_seen,private,hide_seen,deactivated FROM users WHERE username=?").bind(c.params.username).first();
  if (!u || u.deactivated) bad("کاربری پیدا نشد", 404);
  const me = c.user.id, self = me === u.id;
  const [n, rel, back, blk] = await Promise.all([
    c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM follows WHERE followee_id=?1 AND status='accepted') followers,(SELECT COUNT(*) FROM follows WHERE follower_id=?1 AND status='accepted') following,(SELECT COUNT(*) FROM posts WHERE user_id=?1 AND deleted=0) posts`).bind(u.id).first(),
    c.env.DB.prepare("SELECT status FROM follows WHERE follower_id=? AND followee_id=?").bind(me, u.id).first(),
    c.env.DB.prepare("SELECT 1 FROM follows WHERE follower_id=? AND followee_id=? AND status='accepted'").bind(u.id, me).first(),
    c.env.DB.prepare("SELECT 1 FROM blocks WHERE user_id=? AND blocked_id=?").bind(me, u.id).first()]);
  const show = self || !u.hide_seen;
  return json({ ...userView(u), website: u.website, private: !!u.private, ...n, relation: self ? "self" : rel ? (rel.status === "accepted" ? "following" : "requested") : "none", follows_me: !!back, blocked: !!blk,
    can_view: self || !u.private || rel?.status === "accepted", online: show && !!u.last_seen && Date.now() - u.last_seen < ONLINE_MS, last_seen: show ? u.last_seen : null });
}
export async function follow(c) {
  const t = await userBy(c.env, c.params.username); if (!t) bad("کاربری پیدا نشد", 404);
  if (t.id === c.user.id) bad("نمی‌توانید خودتان را دنبال کنید");
  if (await blockedEither(c.env, c.user.id, t.id)) bad("امکان دنبال‌کردن این کاربر وجود ندارد", 403);
  const d = await c.env.DB.prepare("DELETE FROM follows WHERE follower_id=? AND followee_id=?").bind(c.user.id, t.id).run();
  if (d.meta.changes) return json({ relation: "none" });
  const status = t.private ? "pending" : "accepted";
  await c.env.DB.prepare("INSERT INTO follows(follower_id,followee_id,status,created) VALUES(?,?,?,?)").bind(c.user.id, t.id, status, Date.now()).run();
  c.wait(notify(c.env, t.id, status === "pending" ? "follow_request" : "follow", c.user, "u:" + c.user.username));
  return json({ relation: status === "pending" ? "requested" : "following" });
}
export async function requests(c) {
  const r = await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key FROM follows f JOIN users u ON u.id=f.follower_id WHERE f.followee_id=? AND f.status='pending' ORDER BY f.created DESC").bind(c.user.id).all();
  return json(r.results.map(userView));
}
export async function answerRequest(c) {
  const t = await userBy(c.env, c.params.username); if (!t) bad("کاربری پیدا نشد", 404);
  const act = c.params.action; if (!["accept", "decline"].includes(act)) bad("عمل نامعتبر");
  const r = act === "accept" ? await c.env.DB.prepare("UPDATE follows SET status='accepted' WHERE follower_id=? AND followee_id=? AND status='pending'").bind(t.id, c.user.id).run() : await c.env.DB.prepare("DELETE FROM follows WHERE follower_id=? AND followee_id=? AND status='pending'").bind(t.id, c.user.id).run();
  if (!r.meta.changes) bad("درخواستی پیدا نشد", 404);
  if (act === "accept") c.wait(notify(c.env, t.id, "follow_accepted", c.user, "u:" + c.user.username));
  return json({ ok: true });
}
export async function followList(c) {
  const t = await userBy(c.env, c.params.username); if (!t) bad("کاربری پیدا نشد", 404);
  if (!(await canView(c.env, c.user.id, t))) bad("این حساب خصوصی است", 403);
  const followers = c.params.kind === "followers";
  const r = await c.env.DB.prepare(`SELECT u.username,u.display_name,u.bio,u.avatar_key FROM follows f JOIN users u ON u.id=f.${followers ? "follower_id" : "followee_id"} WHERE f.${followers ? "followee_id" : "follower_id"}=? AND f.status='accepted' AND u.deactivated=0 ORDER BY f.created DESC LIMIT 100`).bind(t.id).all();
  return json(r.results.map(userView));
}
/* ---- posts ---- */
const tags = (s) => [...new Set([...s.matchAll(/#([\p{L}\p{N}_]{2,40})/gu)].map((m) => m[1].toLowerCase()))].slice(0, 20);
async function indexCaption(c, id, caption) {
  await c.env.DB.prepare("DELETE FROM post_tags WHERE post_id=?").bind(id).run();
  const t = tags(caption); if (t.length) await c.env.DB.batch(t.map((x) => c.env.DB.prepare("INSERT OR IGNORE INTO post_tags(tag,post_id) VALUES(?,?)").bind(x, id)));
  const names = [...new Set([...caption.matchAll(/@([A-Za-z0-9_]{3,30})/g)].map((m) => m[1]))].slice(0, 5);
  for (const n of names) { const u = await userBy(c.env, n); if (u && !(await blockedEither(c.env, c.user.id, u.id))) await notify(c.env, u.id, "mention", c.user, "p:" + id); }
}
export async function createPost(c) {
  await limit(c.env, "post:" + c.user.id, 20);
  const b = await readJson(c.req), kind = b.kind === "reel" ? "reel" : "post", caption = str(b.caption, 2200), keys = Array.isArray(b.media) ? b.media.slice(0, 10) : [];
  if (!keys.length) bad("حداقل یک تصویر یا ویدیو لازم است");
  const media = [];
  for (const k of keys) { const up = await saveOwned(c.env, c.user.id, k); if (!up || !/^(image|video)\//.test(up.mime)) bad("فایل رسانه معتبر نیست", 400); media.push({ key: up.key, mime: up.mime }); }
  if (kind === "reel" && (media.length !== 1 || !media[0].mime.startsWith("video/"))) bad("ریلز باید دقیقاً یک ویدیو باشد");
  const r = await c.env.DB.prepare("INSERT INTO posts(user_id,kind,caption,media,created) VALUES(?,?,?,?,?)").bind(c.user.id, kind, caption, JSON.stringify(media), Date.now()).run();
  await indexCaption(c, r.meta.last_row_id, caption);
  return json(pv((await c.env.DB.prepare(`${POST_SQL} WHERE p.id=?2`).bind(c.user.id, r.meta.last_row_id).first())), 201);
}
const postRows = async (c, where, args, tail = "") => (await c.env.DB.prepare(`${POST_SQL} WHERE ${VISIBLE} AND ${where} ${tail}`).bind(c.user.id, ...args).all()).results.map(pv);
export async function feed(c) {
  const t = c.url.searchParams.get("type") || "home", before = Number(c.url.searchParams.get("before") || 0), off = Math.max(0, Number(c.url.searchParams.get("offset") || 0)), now = Date.now();
  let items;
  if (t === "home") items = await postRows(c, `p.kind='post' AND (p.user_id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=p.user_id AND f.status='accepted'))${before ? " AND p.id<?2" : ""}`, before ? [before] : [], "ORDER BY p.id DESC LIMIT 15");
  if (t === "home") return json({ items, next: items.length === 15 ? { before: items[items.length - 1].id } : null });
  const kind = t === "reels" ? "reel" : "post";
  items = await postRows(c, `p.kind=?3 AND p.user_id!=?1`, [now, kind], `ORDER BY ${SCORE} DESC, p.id DESC LIMIT 12 OFFSET ${off}`);
  return json({ items, next: items.length === 12 ? { offset: off + 12 } : null });
}
export async function userPosts(c) {
  const t = await userBy(c.env, c.params.username); if (!t) bad("کاربری پیدا نشد", 404);
  if (!(await canView(c.env, c.user.id, t))) return json({ items: [], private: true });
  const kind = c.url.searchParams.get("kind") === "reel" ? "reel" : null, before = Number(c.url.searchParams.get("before") || 0);
  const items = await postRows(c, `p.user_id=?2${kind ? " AND p.kind='reel'" : ""}${before ? " AND p.id<?3" : ""}`, before ? [t.id, before] : [t.id], "ORDER BY p.id DESC LIMIT 30");
  return json({ items });
}
async function getPost(c, id) { const r = await c.env.DB.prepare(`${POST_SQL} WHERE ${VISIBLE} AND p.id=?2`).bind(c.user.id, id).first(); return r || bad("پست پیدا نشد", 404); }
export async function postDetail(c) {
  const id = Number(c.params.id);
  if (c.req.method === "GET") return json(pv(await getPost(c, id)));
  const own = await c.env.DB.prepare("SELECT id FROM posts WHERE id=? AND user_id=? AND deleted=0").bind(id, c.user.id).first(); if (!own) bad("پست پیدا نشد", 404);
  if (c.req.method === "DELETE") { await c.env.DB.prepare("UPDATE posts SET deleted=1 WHERE id=?").bind(id).run(); return json(null, 204); }
  const cap = str((await readJson(c.req)).caption, 2200);
  await c.env.DB.prepare("UPDATE posts SET caption=? WHERE id=?").bind(cap, id).run(); await indexCaption(c, id, cap);
  return json(pv(await getPost(c, id)));
}
export async function like(c) {
  const p = await getPost(c, Number(c.params.id)), owner = await c.env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(p.id).first();
  const d = await c.env.DB.prepare("DELETE FROM likes WHERE post_id=? AND user_id=?").bind(p.id, c.user.id).run();
  if (!d.meta.changes) { await c.env.DB.prepare("INSERT INTO likes(post_id,user_id,created) VALUES(?,?,?)").bind(p.id, c.user.id, Date.now()).run(); c.wait(notify(c.env, owner.user_id, "like", c.user, "p:" + p.id)); }
  return json(pv(await getPost(c, p.id)));
}
export async function bookmark(c) {
  const p = await getPost(c, Number(c.params.id));
  const d = await c.env.DB.prepare("DELETE FROM bookmarks WHERE post_id=? AND user_id=?").bind(p.id, c.user.id).run();
  if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO bookmarks(post_id,user_id) VALUES(?,?)").bind(p.id, c.user.id).run();
  return json(pv(await getPost(c, p.id)));
}
export async function bookmarks(c) { return json({ items: await postRows(c, "p.id IN (SELECT post_id FROM bookmarks WHERE user_id=?1)", [], "ORDER BY p.id DESC LIMIT 50") }); }
export async function postComments(c) {
  const p = await getPost(c, Number(c.params.id));
  if (c.req.method === "GET") return json(await listComments(c.env, "p:" + p.id));
  const cm = await addComment(c, "p:" + p.id), owner = await c.env.DB.prepare("SELECT user_id FROM posts WHERE id=?").bind(p.id).first();
  c.wait(notify(c.env, owner.user_id, "comment", c.user, "p:" + p.id));
  if (cm.parent_id) { const pc = await c.env.DB.prepare("SELECT user_id FROM comments WHERE id=?").bind(cm.parent_id).first(); c.wait(notify(c.env, pc?.user_id, "reply", c.user, "p:" + p.id)); }
  return json(cm, 201);
}
export async function deleteComment(c) {
  const cm = await c.env.DB.prepare("SELECT id,user_id,target FROM comments WHERE id=?").bind(Number(c.params.id)).first(); if (!cm) bad("نظر پیدا نشد", 404);
  let ok = cm.user_id === c.user.id;
  if (!ok && cm.target.startsWith("p:")) ok = !!(await c.env.DB.prepare("SELECT 1 FROM posts WHERE id=? AND user_id=?").bind(Number(cm.target.slice(2)), c.user.id).first());
  if (!ok) bad("اجازه حذف ندارید", 403);
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM comments WHERE parent_id=?").bind(cm.id), c.env.DB.prepare("DELETE FROM comments WHERE id=?").bind(cm.id)]);
  return json(null, 204);
}
/* ---- explore ---- */
export async function explore(c) {
  const now = Date.now(), me = c.user.id;
  const trending = await postRows(c, `p.kind='post' AND p.created>?3`, [now, now - 7 * DAY], `ORDER BY ${SCORE} DESC LIMIT 18`);
  const videos = await postRows(c, `p.kind='reel' AND p.created>?3`, [now, now - 14 * DAY], `ORDER BY ${SCORE} DESC LIMIT 9`);
  const people = (await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key,(SELECT COUNT(*) FROM follows f WHERE f.followee_id=u.id AND f.status='accepted') followers FROM users u WHERE u.deactivated=0 AND u.id!=?1 AND u.username!='bixapp' AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=?1 AND b.blocked_id=u.id) OR (b.user_id=u.id AND b.blocked_id=?1)) ORDER BY followers DESC LIMIT 30").bind(me).all()).results;
  const followed = new Set((await c.env.DB.prepare("SELECT u.username FROM follows f JOIN users u ON u.id=f.followee_id WHERE f.follower_id=?").bind(me).all()).results.map((r) => r.username));
  const hash = (await c.env.DB.prepare("SELECT t.tag,COUNT(*) n FROM post_tags t JOIN posts p ON p.id=t.post_id WHERE p.created>? AND p.deleted=0 GROUP BY t.tag ORDER BY n DESC LIMIT 15").bind(now - 7 * DAY).all()).results;
  return json({ trending, videos, hashtags: hash, creators: people.slice(0, 10).map((u) => ({ ...userView(u), followers: u.followers })), recommended: people.filter((u) => !followed.has(u.username)).slice(0, 10).map((u) => ({ ...userView(u), followers: u.followers })) });
}
export async function exploreSearch(c) {
  const raw = str(c.url.searchParams.get("q"), 40).replace(/^#/, ""), q = raw.replace(/[\\%_]/g, "\\$&"); if (raw.length < 2) return json({ users: [], tags: [] });
  const users = (await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE deactivated=0 AND username!='bixapp' AND (username LIKE ?1 ESCAPE '\\' OR display_name LIKE ?1 ESCAPE '\\') AND id!=?2 LIMIT 10").bind("%" + q + "%", c.user.id).all()).results.map(userView);
  const tg = (await c.env.DB.prepare("SELECT tag,COUNT(*) n FROM post_tags WHERE tag LIKE ? ESCAPE '\\' GROUP BY tag ORDER BY n DESC LIMIT 10").bind(q.toLowerCase() + "%").all()).results;
  return json({ users, tags: tg });
}
export async function tagPosts(c) { return json({ items: await postRows(c, "p.id IN (SELECT post_id FROM post_tags WHERE tag=?2)", [decodeURIComponent(c.params.tag).toLowerCase()], "ORDER BY p.id DESC LIMIT 30") }); }
/* ---- notifications ---- */
export async function notifications(c) {
  const r = await c.env.DB.prepare("SELECT n.id,n.kind,n.target,n.created,n.read,u.username,u.display_name,u.avatar_key FROM notifications n LEFT JOIN users u ON u.id=n.actor_id WHERE n.user_id=? ORDER BY n.id DESC LIMIT 50").bind(c.user.id).all();
  const unread = (await c.env.DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND read=0").bind(c.user.id).first()).n;
  return json({ unread, items: r.results.map((n) => ({ id: n.id, kind: n.kind, target: n.target, created: n.created, read: !!n.read, actor: n.username ? { username: n.username, display_name: n.display_name || n.username, avatar: n.avatar_key } : null })) });
}
export async function readNotifications(c) { await c.env.DB.prepare("UPDATE notifications SET read=1 WHERE user_id=?").bind(c.user.id).run(); return json(null, 204); }
/* ---- stories ---- */
const SV = `s.created>?2 AND (s.close_friends=0 OR s.user_id=?1 OR EXISTS(SELECT 1 FROM close_friends cf WHERE cf.user_id=s.user_id AND cf.friend_id=?1)) AND u.deactivated=0 AND (u.private=0 OR u.id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=u.id AND f.status='accepted'))`;
const sv = (s, uid) => ({ id: s.id, kind: s.kind, text: s.text, bg: s.bg, media: s.media_key ? { key: s.media_key, mime: s.media_mime } : null, created: s.created, close_friends: !!s.close_friends, seen: !!s.seen, highlight: s.highlight, views: s.user_id === uid ? s.views : undefined });
export async function createStory(c) {
  await limit(c.env, "story:" + c.user.id, 30);
  const b = await readJson(c.req), kind = ["text", "image", "video"].includes(b.kind) ? b.kind : bad("نوع استوری نامعتبر است");
  let up = null, text = str(b.text, 300);
  if (kind === "text") { if (!text) bad("متن استوری لازم است"); } else { up = await saveOwned(c.env, c.user.id, b.upload); if (!up || !up.mime.startsWith(kind + "/")) bad("رسانه استوری معتبر نیست"); }
  const bg = /^#[0-9a-fA-F]{6}$/.test(b.bg || "") ? b.bg : "#2a3fa8";
  const r = await c.env.DB.prepare("INSERT INTO stories(user_id,kind,text,bg,media_key,media_mime,close_friends,created) VALUES(?,?,?,?,?,?,?,?)").bind(c.user.id, kind, text, bg, up?.key ?? null, up?.mime ?? null, b.close_friends ? 1 : 0, Date.now()).run();
  return json({ id: r.meta.last_row_id }, 201);
}
export async function stories(c) {
  const me = c.user.id, now = Date.now();
  const rows = (await c.env.DB.prepare(`SELECT s.*,u.username,u.display_name,u.avatar_key,EXISTS(SELECT 1 FROM story_views v WHERE v.story_id=s.id AND v.user_id=?1) seen,(SELECT COUNT(*) FROM story_views v WHERE v.story_id=s.id) views FROM stories s JOIN users u ON u.id=s.user_id
    WHERE ${SV} AND (s.user_id=?1 OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=?1 AND f.followee_id=s.user_id AND f.status='accepted')) ORDER BY s.id`).bind(me, now - DAY).all()).results;
  const g = new Map();
  for (const s of rows) { if (!g.has(s.user_id)) g.set(s.user_id, { user: { username: s.username, display_name: s.display_name || s.username, avatar: s.avatar_key }, self: s.user_id === me, stories: [] }); g.get(s.user_id).stories.push(sv(s, me)); }
  const out = [...g.values()].map((x) => ({ ...x, all_seen: x.stories.every((s) => s.seen) }));
  out.sort((a, b) => (b.self - a.self) || (a.all_seen - b.all_seen));
  return json(out);
}
export async function viewStory(c) {
  const s = await c.env.DB.prepare(`SELECT s.id FROM stories s JOIN users u ON u.id=s.user_id WHERE s.id=?3 AND ${SV}`).bind(c.user.id, Date.now() - DAY, Number(c.params.id)).first(); if (!s) bad("استوری پیدا نشد", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO story_views(story_id,user_id,created) VALUES(?,?,?)").bind(s.id, c.user.id, Date.now()).run(); return json(null, 204);
}
const ownStory = async (c) => (await c.env.DB.prepare("SELECT * FROM stories WHERE id=? AND user_id=?").bind(Number(c.params.id), c.user.id).first()) || bad("استوری پیدا نشد", 404);
export async function storyViewers(c) {
  const s = await ownStory(c);
  const r = await c.env.DB.prepare("SELECT u.username,u.display_name,u.avatar_key,v.created FROM story_views v JOIN users u ON u.id=v.user_id WHERE v.story_id=? ORDER BY v.created DESC").bind(s.id).all();
  return json(r.results.map((x) => ({ ...userView(x), at: x.created })));
}
export async function deleteStory(c) { const s = await ownStory(c); await c.env.DB.prepare("DELETE FROM stories WHERE id=?").bind(s.id).run(); return json(null, 204); }
export async function highlightStory(c) {
  const s = await ownStory(c), t = str((await readJson(c.req)).title, 30);
  await c.env.DB.prepare("UPDATE stories SET highlight=? WHERE id=?").bind(t || null, s.id).run(); return json({ ok: true });
}
export async function highlights(c) {
  const t = await userBy(c.env, c.params.username); if (!t) bad("کاربری پیدا نشد", 404);
  if (!(await canView(c.env, c.user.id, t))) return json([]);
  const r = (await c.env.DB.prepare(`SELECT s.*,0 seen,0 views FROM stories s JOIN users u ON u.id=s.user_id WHERE s.user_id=?2 AND s.highlight IS NOT NULL AND (s.close_friends=0 OR s.user_id=?1 OR EXISTS(SELECT 1 FROM close_friends cf WHERE cf.user_id=s.user_id AND cf.friend_id=?1)) ORDER BY s.id`).bind(c.user.id, t.id).all()).results;
  const g = {}; for (const s of r) (g[s.highlight] ??= []).push(sv(s, c.user.id));
  return json(Object.entries(g).map(([title, stories]) => ({ title, stories })));
}
export async function replyStory(c) {
  const s = await c.env.DB.prepare(`SELECT s.id,s.user_id,s.text,s.kind FROM stories s JOIN users u ON u.id=s.user_id WHERE s.id=?3 AND ${SV}`).bind(c.user.id, Date.now() - DAY, Number(c.params.id)).first(); if (!s) bad("استوری پیدا نشد", 404);
  if (s.user_id === c.user.id) bad("به استوری خودتان نمی‌توانید پاسخ دهید");
  const text = str((await readJson(c.req)).text, 500); if (!text) bad("متن پاسخ خالی است");
  return json(await dmTo(c, s.user_id, "↩️ پاسخ به استوری: " + text), 201);
}
export async function closeFriends(c) {
  const r = await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key FROM close_friends f JOIN users u ON u.id=f.friend_id WHERE f.user_id=?").bind(c.user.id).all();
  return json(r.results.map(userView));
}
export async function toggleCloseFriend(c) {
  const t = await userBy(c.env, c.params.username); if (!t || t.id === c.user.id) bad("کاربری پیدا نشد", 404);
  const d = await c.env.DB.prepare("DELETE FROM close_friends WHERE user_id=? AND friend_id=?").bind(c.user.id, t.id).run();
  if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO close_friends(user_id,friend_id) VALUES(?,?)").bind(c.user.id, t.id).run();
  return json({ close_friend: !d.meta.changes });
}
