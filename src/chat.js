import { bad, json, readJson, str, rand, limit, ph } from "./util.js";
import { push, memberIds } from "./events.js";
import { userView } from "./auth.js";
import { saveOwned } from "./owned.js";
import { listComments, addComment } from "./comments.js";
const EMOJI = ["👍", "❤️", "😂", "😮", "🙏"];
const MSG_SQL = `SELECT m.id,m.room_id,m.text,m.deleted,m.edited,m.pinned,m.created,m.fwd_from,m.media_key,m.media_mime,m.media_name,m.reply_to,m.extra,m.pending,m.send_at,m.sender_id,
 u.username sender,u.display_name sender_name,u.avatar_key sender_avatar,rt.text rt_text,rt.deleted rt_del,ru.username rt_sender,
 (SELECT COUNT(*) FROM comments c WHERE c.target='m:'||m.id) ncomments
 FROM messages m JOIN users u ON u.id=m.sender_id LEFT JOIN messages rt ON rt.id=m.reply_to LEFT JOIN users ru ON ru.id=rt.sender_id`;
const LIVE = "m.pending=0 AND (m.expires IS NULL OR m.expires>?)";
const memberRow = (env, rid, uid) => env.DB.prepare("SELECT * FROM members WHERE room_id=? AND user_id=?").bind(rid, uid).first();
const getRoom = (env, rid) => env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(rid).first();

export async function hydrate(env, rows, uid) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id), P = ph(ids);
  const [re, pl, vt] = await Promise.all([
    env.DB.prepare(`SELECT x.message_id,x.emoji,u.username FROM reactions x JOIN users u ON u.id=x.user_id WHERE x.message_id IN (${P})`).bind(...ids).all(),
    env.DB.prepare(`SELECT message_id,question,options,quiz,multi FROM polls WHERE message_id IN (${P})`).bind(...ids).all(),
    env.DB.prepare(`SELECT message_id,opt,COUNT(*) c,SUM(user_id=?) mine FROM poll_votes WHERE message_id IN (${P}) GROUP BY message_id,opt`).bind(uid, ...ids).all()]);
  const rx = {}; for (const r of re.results) ((rx[r.message_id] ??= {})[r.emoji] ??= []).push(r.username);
  const polls = {}; for (const p of pl.results) { const o = JSON.parse(p.options); polls[p.message_id] = { question: p.question, options: o.map((t) => ({ text: t, count: 0 })), mine: [], quiz: p.quiz >= 0, multi: !!p.multi, _c: p.quiz }; }
  for (const v of vt.results) { const p = polls[v.message_id]; if (p?.options[v.opt]) { p.options[v.opt].count = v.c; if (v.mine) p.mine.push(v.opt); } }
  for (const p of Object.values(polls)) { p.total = p.options.reduce((a, o) => a + o.count, 0); p.correct = p.quiz && p.mine.length ? p._c : null; delete p._c; }
  return rows.map((m) => ({ id: m.id, room: m.room_id, sender: m.sender, sender_name: m.sender_name || m.sender, sender_avatar: m.sender_avatar || null,
    text: m.deleted ? "" : m.text, deleted: !!m.deleted, edited: !!m.edited, pinned: !!m.pinned, created: m.created, fwd_from: m.fwd_from || null,
    media: !m.deleted && m.media_key ? { key: m.media_key, mime: m.media_mime, name: m.media_name } : null,
    extra: !m.deleted && m.extra ? JSON.parse(m.extra) : null, poll: m.deleted ? null : polls[m.id] || null, ncomments: m.ncomments,
    scheduled: m.pending ? m.send_at : null,
    reply_to: m.reply_to && m.rt_sender ? { id: m.reply_to, sender: m.rt_sender, text: m.rt_del ? "" : (m.rt_text || "").slice(0, 80) } : null, reactions: rx[m.id] || {} }));
}
const one = async (env, mid, uid) => (await hydrate(env, (await env.DB.prepare(`${MSG_SQL} WHERE m.id=?`).bind(mid).all()).results, uid))[0];

async function roomViews(env, user, ids) {
  if (!ids.length) return [];
  const now = Date.now(), uid = user.id;
  const base = (await env.DB.prepare(`SELECT r.id,r.kind,r.title,r.description,r.is_public,r.ttl,r.invite_code,mem.role,mem.muted,mem.archived,mem.last_read_id,
    (SELECT COUNT(*) FROM messages x WHERE x.room_id=r.id AND x.id>mem.last_read_id AND x.sender_id!=? AND x.deleted=0 AND x.pending=0 AND (x.expires IS NULL OR x.expires>?)) unread,
    (SELECT MAX(id) FROM messages x WHERE x.room_id=r.id AND x.pending=0 AND (x.expires IS NULL OR x.expires>?)) last_id,
    (SELECT COUNT(*) FROM members q WHERE q.room_id=r.id) mcount
    FROM members mem JOIN rooms r ON r.id=mem.room_id WHERE mem.user_id=? AND r.id IN (${ph(ids)})`).bind(uid, now, now, uid, ...ids).all()).results;
  const small = base.filter((r) => r.kind !== "channel").map((r) => r.id);
  const mem = small.length ? (await env.DB.prepare(`SELECT mm.room_id,u.username,u.display_name,u.avatar_key,mm.role,mm.last_read_id FROM members mm JOIN users u ON u.id=mm.user_id WHERE mm.room_id IN (${ph(small)})`).bind(...small).all()).results : [];
  const lastIds = base.map((r) => r.last_id).filter(Boolean);
  const lasts = lastIds.length ? await hydrate(env, (await env.DB.prepare(`${MSG_SQL} WHERE m.id IN (${ph(lastIds)})`).bind(...lastIds).all()).results, uid) : [];
  const lastBy = Object.fromEntries(lasts.map((m) => [m.room, m])), memBy = {};
  for (const m of mem) (memBy[m.room_id] ??= []).push(m);
  return base.map((r) => {
    const ms = memBy[r.id] || [], peer = r.kind === "direct" ? ms.find((m) => m.username !== user.username) : null, admin = r.role === "admin";
    return { id: r.id, kind: r.kind, role: r.role, muted: !!r.muted, archived: !!r.archived, unread: r.unread, last: lastBy[r.id] || null, description: r.description, is_public: !!r.is_public, ttl: r.ttl,
      invite: admin ? r.invite_code : null, member_count: r.mcount, title: r.kind === "direct" ? (peer ? peer.display_name || peer.username : "—") : r.title,
      peer: peer?.username || null, peer_avatar: peer?.avatar_key || null, peer_read_id: peer?.last_read_id ?? null,
      members: ms.map((m) => ({ username: m.username, display_name: m.display_name || m.username, avatar: m.avatar_key, role: m.role })) };
  });
}
export async function listRooms(c) {
  const ids = (await c.env.DB.prepare("SELECT room_id FROM members WHERE user_id=? ORDER BY (SELECT COALESCE(MAX(id),0) FROM messages WHERE room_id=members.room_id) DESC, room_id DESC LIMIT 80").bind(c.user.id).all()).results.map((r) => r.room_id);
  const v = await roomViews(c.env, c.user, ids);
  return json(ids.map((id) => v.find((r) => r.id === id)).filter(Boolean));
}
const one1 = async (c, rid) => (await roomViews(c.env, c.user, [rid]))[0];
const isBlocked = async (env, a, b) => !!(await env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=?1 AND blocked_id=?2) OR (user_id=?2 AND blocked_id=?1)").bind(a, b).first());
export async function createRoom(c) {
  const b = await readJson(c.req), now = Date.now(), uid = c.user.id;
  const kind = b.kind === "channel" ? "channel" : null;
  const names = [...new Set((Array.isArray(b.usernames) ? b.usernames : b.username ? [b.username] : []).map((n) => str(n, 30)).filter(Boolean))].slice(0, 200);
  const others = names.length ? (await c.env.DB.prepare(`SELECT id,username,dm_policy FROM users WHERE username IN (${ph(names)}) AND id!=? AND deactivated=0`).bind(...names, uid).all()).results : [];
  if (!kind && !others.length) bad("کاربری پیدا نشد", 404);
  let rid, created = true;
  if (kind) {
    const title = str(b.title, 80); if (!title) bad("عنوان کانال لازم است");
    rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,title,description,is_public,created_by,created) VALUES('channel',?,?,?,?,?)").bind(title, str(b.description, 300), b.public ? 1 : 0, uid, now).run()).meta.last_row_id;
  } else if (others.length === 1 && !b.title) {
    if (await isBlocked(c.env, uid, others[0].id)) bad("امکان گفتگو با این کاربر وجود ندارد", 403);
    const ex = await c.env.DB.prepare("SELECT r.id FROM rooms r JOIN members a ON a.room_id=r.id AND a.user_id=? JOIN members b ON b.room_id=r.id AND b.user_id=? WHERE r.kind='direct'").bind(uid, others[0].id).first();
    if (ex) { rid = ex.id; created = false; } else rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,created_by,created) VALUES('direct',?,?)").bind(uid, now).run()).meta.last_row_id;
  } else {
    const title = str(b.title, 80); if (!title) bad("عنوان گروه لازم است");
    rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,title,description,created_by,created) VALUES('group',?,?,?,?)").bind(title, str(b.description, 300), uid, now).run()).meta.last_row_id;
  }
  if (created) {
    const direct = !kind && others.length === 1 && !b.title;
    await c.env.DB.batch([c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,?,?)").bind(rid, uid, "admin", now), ...others.map((o) => c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,?,?)").bind(rid, o.id, direct ? "admin" : "member", now))]);
    c.wait(push(c.env, others.map((o) => o.id), { type: "room", room: { id: rid } }));
  }
  return json(await one1(c, rid), created ? 201 : 200);
}
export async function savedRoom(c) {
  const r = await c.env.DB.prepare("SELECT r.id FROM rooms r JOIN members m ON m.room_id=r.id WHERE r.kind='saved' AND m.user_id=?").bind(c.user.id).first();
  return json(await one1(c, r.id));
}
export async function patchRoom(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id); if (!m) bad("اتاق پیدا نشد", 404);
  const room = await getRoom(c.env, rid), b = await readJson(c.req), admin = m.role === "admin" && room.kind !== "direct" && room.kind !== "saved";
  if ("muted" in b) await c.env.DB.prepare("UPDATE members SET muted=? WHERE room_id=? AND user_id=?").bind(b.muted ? 1 : 0, rid, c.user.id).run();
  if ("archived" in b) await c.env.DB.prepare("UPDATE members SET archived=? WHERE room_id=? AND user_id=?").bind(b.archived ? 1 : 0, rid, c.user.id).run();
  if ("ttl" in b) { if (![0, 3600, 86400, 604800].includes(b.ttl)) bad("مقدار نامعتبر"); if (room.kind === "group" || room.kind === "channel" ? !admin : false) bad("فقط مدیر مجاز است", 403); await c.env.DB.prepare("UPDATE rooms SET ttl=? WHERE id=?").bind(b.ttl, rid).run(); }
  for (const f of ["title", "description", "public"]) if (f in b) {
    if (!admin) bad("فقط مدیر می‌تواند این را تغییر دهد", 403);
    if (f === "title") { const t = str(b.title, 80); if (!t) bad("عنوان نمی‌تواند خالی باشد"); await c.env.DB.prepare("UPDATE rooms SET title=? WHERE id=?").bind(t, rid).run(); }
    if (f === "description") await c.env.DB.prepare("UPDATE rooms SET description=? WHERE id=?").bind(str(b.description, 300), rid).run();
    if (f === "public" && room.kind === "channel") await c.env.DB.prepare("UPDATE rooms SET is_public=? WHERE id=?").bind(b.public ? 1 : 0, rid).run();
  }
  if ("title" in b || "description" in b) c.wait(memberIds(c.env, rid).then((ids) => push(c.env, ids, { type: "room", room: { id: rid } })));
  return json(await one1(c, rid));
}
export async function addMember(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id); if (!m) bad("اتاق پیدا نشد", 404);
  const room = await getRoom(c.env, rid);
  if (!["group", "channel"].includes(room.kind) || m.role !== "admin") bad("فقط مدیر می‌تواند عضو اضافه کند", 403);
  const u = await c.env.DB.prepare("SELECT id FROM users WHERE username=? AND deactivated=0").bind(str((await readJson(c.req)).username, 30)).first(); if (!u) bad("کاربری پیدا نشد", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO members(room_id,user_id,role,joined) VALUES(?,?,'member',?)").bind(rid, u.id, Date.now()).run();
  c.wait(push(c.env, [u.id], { type: "room", room: { id: rid } }));
  return json(await one1(c, rid));
}
export async function removeMember(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id); if (!m) bad("اتاق پیدا نشد", 404);
  const room = await getRoom(c.env, rid); if (!["group", "channel"].includes(room.kind)) bad("فقط در گروه‌ها و کانال‌ها ممکن است");
  const t = await c.env.DB.prepare("SELECT id FROM users WHERE username=?").bind(c.params.username).first(); if (!t) bad("کاربری پیدا نشد", 404);
  if (t.id !== c.user.id && m.role !== "admin") bad("فقط مدیر می‌تواند عضو را حذف کند", 403);
  const before = room.kind === "channel" ? [t.id] : await memberIds(c.env, rid);
  await c.env.DB.prepare("DELETE FROM members WHERE room_id=? AND user_id=?").bind(rid, t.id).run();
  const left = (await c.env.DB.prepare("SELECT user_id,role FROM members WHERE room_id=? ORDER BY joined").bind(rid).all()).results;
  if (!left.length) await c.env.DB.prepare("DELETE FROM rooms WHERE id=?").bind(rid).run();
  else if (!left.some((r) => r.role === "admin")) await c.env.DB.prepare("UPDATE members SET role='admin' WHERE room_id=? AND user_id=?").bind(rid, left[0].user_id).run();
  c.wait(push(c.env, before, { type: "room", room: { id: rid } }));
  return json(null, 204);
}
export async function listMessages(c) {
  const rid = Number(c.params.id); if (!(await memberRow(c.env, rid, c.user.id))) bad("اتاق پیدا نشد", 404);
  const q = c.url.searchParams, args = [rid, Date.now()]; let where = "m.room_id=? AND " + LIVE;
  if (q.get("pinned")) where += " AND m.pinned=1 AND m.deleted=0";
  if (q.get("q")) { where += " AND m.deleted=0 AND m.text LIKE ? ESCAPE '\\'"; args.push("%" + str(q.get("q"), 100).replace(/[\\%_]/g, "\\$&") + "%"); }
  if (/^\d+$/.test(q.get("before") || "")) { where += " AND m.id<?"; args.push(Number(q.get("before"))); }
  const rows = (await c.env.DB.prepare(`${MSG_SQL} WHERE ${where} ORDER BY m.id DESC LIMIT 31`).bind(...args).all()).results;
  return json({ results: await hydrate(c.env, rows.slice(0, 30).reverse(), c.user.id), has_more: rows.length > 30 });
}
export async function listScheduled(c) {
  const rid = Number(c.params.id); if (!(await memberRow(c.env, rid, c.user.id))) bad("اتاق پیدا نشد", 404);
  const rows = (await c.env.DB.prepare(`${MSG_SQL} WHERE m.room_id=? AND m.pending=1 AND m.sender_id=? ORDER BY m.send_at`).bind(rid, c.user.id).all()).results;
  return json(await hydrate(c.env, rows, c.user.id));
}
async function insertMessage(c, rid, o) {
  const room = await getRoom(c.env, rid), mem = await memberRow(c.env, rid, c.user.id), ids = await memberIds(c.env, rid);
  if (room.kind === "channel" && mem.role !== "admin") bad("فقط مدیران کانال می‌توانند پست بگذارند", 403);
  if (room.kind === "direct") {
    const peer = ids.find((i) => i !== c.user.id);
    if (peer) {
      if (await isBlocked(c.env, c.user.id, peer)) bad("ارسال پیام به این کاربر ممکن نیست", 403);
      const p = await c.env.DB.prepare("SELECT dm_policy,deactivated FROM users WHERE id=?").bind(peer).first();
      if (p.deactivated) bad("این حساب غیرفعال است", 403);
      if (p.dm_policy === "following" && !(await c.env.DB.prepare("SELECT 1 FROM follows WHERE follower_id=? AND followee_id=? AND status='accepted'").bind(peer, c.user.id).first())) bad("این کاربر فقط از افرادی که دنبال می‌کند پیام می‌پذیرد", 403);
    }
  }
  await limit(c.env, "msg:" + c.user.id, 90);
  const rt = o.reply_to ? await c.env.DB.prepare("SELECT id FROM messages WHERE id=? AND room_id=?").bind(Number(o.reply_to), rid).first() : null;
  const now = Date.now(), pending = o.send_at && o.send_at > now + 2000 ? 1 : 0;
  const r = await c.env.DB.prepare("INSERT INTO messages(room_id,sender_id,text,reply_to,fwd_from,media_key,media_mime,media_name,extra,pending,send_at,expires,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(rid, c.user.id, o.text, rt?.id ?? null, o.fwd_from ?? null, o.media?.key ?? null, o.media?.mime ?? null, o.media?.name ?? null, o.extra ? JSON.stringify(o.extra) : null, pending, pending ? o.send_at : null, room.ttl ? now + room.ttl * 1000 : null, now).run();
  const id = r.meta.last_row_id;
  if (o.poll) await c.env.DB.prepare("INSERT INTO polls(message_id,question,options,quiz,multi) VALUES(?,?,?,?,?)").bind(id, o.poll.question, JSON.stringify(o.poll.options), o.poll.quiz, o.poll.multi ? 1 : 0).run();
  const msg = await one(c.env, id, c.user.id);
  if (!pending) { await c.env.DB.prepare("UPDATE members SET last_read_id=MAX(last_read_id,?) WHERE room_id=? AND user_id=?").bind(id, rid, c.user.id).run(); c.wait(push(c.env, ids, { type: "message", message: msg })); }
  return msg;
}
export async function sendMessage(c) {
  const rid = Number(c.params.id); if (!(await memberRow(c.env, rid, c.user.id))) bad("اتاق پیدا نشد", 404);
  const b = await readJson(c.req); let text = str(b.text, 4000), media = null, extra = null;
  if (b.upload) { media = await saveOwned(c.env, c.user.id, b.upload); if (!media) bad("فایل پیوست پیدا نشد", 404); if (b.sticker) extra = { type: "sticker" }; }
  if (b.location) { const la = Number(b.location.lat), lo = Number(b.location.lng); if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) bad("مختصات نامعتبر است"); extra = { type: "location", lat: la, lng: lo }; }
  if (b.contact) { const u = await c.env.DB.prepare("SELECT username,display_name FROM users WHERE username=? AND deactivated=0").bind(str(b.contact, 30)).first(); if (!u) bad("مخاطب پیدا نشد", 404); extra = { type: "contact", username: u.username, display_name: u.display_name || u.username }; }
  if (!text && !media && !extra) bad("پیام خالی است");
  const sendAt = b.send_at ? Number(b.send_at) : 0;
  if (sendAt && (sendAt > Date.now() + 30 * 86400000)) bad("زمان‌بندی حداکثر ۳۰ روز آینده است");
  return json(await insertMessage(c, rid, { text, reply_to: b.reply_to, media, extra, send_at: sendAt }), 201);
}
export async function sendPoll(c) {
  const rid = Number(c.params.id); if (!(await memberRow(c.env, rid, c.user.id))) bad("اتاق پیدا نشد", 404);
  const room = await getRoom(c.env, rid); if (room.kind === "saved") bad("نظرسنجی در پیام‌های ذخیره‌شده ممکن نیست");
  const b = await readJson(c.req), q = str(b.question, 200), opts = (Array.isArray(b.options) ? b.options : []).map((o) => str(o, 100)).filter(Boolean).slice(0, 10);
  if (!q || opts.length < 2) bad("سؤال و حداقل ۲ گزینه لازم است");
  let quiz = -1; if (b.quiz != null) { quiz = Number(b.quiz); if (!Number.isInteger(quiz) || quiz < 0 || quiz >= opts.length) bad("گزینه صحیح نامعتبر است"); }
  return json(await insertMessage(c, rid, { text: q, poll: { question: q, options: opts, quiz, multi: !!b.multi && quiz < 0 } }), 201);
}
export async function vote(c) {
  const m = await accessible(c, Number(c.params.id));
  const p = await c.env.DB.prepare("SELECT * FROM polls WHERE message_id=?").bind(m.id).first(); if (!p) bad("نظرسنجی پیدا نشد", 404);
  const opt = (await readJson(c.req)).option, n = JSON.parse(p.options).length;
  if (!Number.isInteger(opt) || opt < 0 || opt >= n) bad("گزینه نامعتبر است");
  const had = await c.env.DB.prepare("SELECT opt FROM poll_votes WHERE message_id=? AND user_id=?").bind(m.id, c.user.id).all();
  if (p.quiz >= 0 && had.results.length) bad("در آزمون فقط یک‌بار می‌توانید پاسخ دهید", 409);
  if (p.multi) { const d = await c.env.DB.prepare("DELETE FROM poll_votes WHERE message_id=? AND user_id=? AND opt=?").bind(m.id, c.user.id, opt).run(); if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO poll_votes(message_id,user_id,opt) VALUES(?,?,?)").bind(m.id, c.user.id, opt).run(); }
  else await c.env.DB.batch([c.env.DB.prepare("DELETE FROM poll_votes WHERE message_id=? AND user_id=?").bind(m.id, c.user.id), c.env.DB.prepare("INSERT INTO poll_votes(message_id,user_id,opt) VALUES(?,?,?)").bind(m.id, c.user.id, opt)]);
  c.wait(memberIds(c.env, m.room_id).then(async (ids) => { for (const id of ids) push(c.env, [id], { type: "message_update", message: await one(c.env, m.id, id) }); }));
  return json(await one(c.env, m.id, c.user.id));
}
async function accessible(c, mid) {
  return (await c.env.DB.prepare("SELECT m.*, mem.role FROM messages m JOIN members mem ON mem.room_id=m.room_id AND mem.user_id=? WHERE m.id=? AND m.pending=0").bind(c.user.id, mid).first()) || bad("پیام پیدا نشد", 404);
}
async function broadcastUpdate(c, m) { const ids = await memberIds(c.env, m.room_id); c.wait((async () => { for (const id of ids) await push(c.env, [id], { type: "message_update", message: await one(c.env, m.id, id) }); })()); return one(c.env, m.id, c.user.id); }
export async function editMessage(c) {
  const m = await accessible(c, Number(c.params.id));
  if (m.sender_id !== c.user.id) bad("فقط فرستنده می‌تواند پیام را ویرایش کند", 403); if (m.deleted) bad("پیام حذف شده است", 409);
  const t = str((await readJson(c.req)).text, 4000); if (!t) bad("پیام خالی است");
  await c.env.DB.prepare("UPDATE messages SET text=?,edited=1 WHERE id=?").bind(t, m.id).run();
  return json(await broadcastUpdate(c, m));
}
export async function deleteMessage(c) {
  const mid = Number(c.params.id);
  const pend = await c.env.DB.prepare("SELECT id FROM messages WHERE id=? AND sender_id=? AND pending=1").bind(mid, c.user.id).first();
  if (pend) { await c.env.DB.prepare("DELETE FROM messages WHERE id=?").bind(mid).run(); return json(null, 204); }
  const m = await accessible(c, mid), room = await getRoom(c.env, m.room_id);
  if (m.sender_id !== c.user.id && !(["group", "channel"].includes(room.kind) && m.role === "admin")) bad("اجازه حذف این پیام را ندارید", 403);
  await c.env.DB.prepare("UPDATE messages SET deleted=1,pinned=0 WHERE id=?").bind(m.id).run();
  return json(await broadcastUpdate(c, m));
}
export async function react(c) {
  const m = await accessible(c, Number(c.params.id)), e = (await readJson(c.req)).emoji;
  if (!EMOJI.includes(e)) bad("ایموجی مجاز نیست");
  const del = await c.env.DB.prepare("DELETE FROM reactions WHERE message_id=? AND user_id=? AND emoji=?").bind(m.id, c.user.id, e).run();
  if (!del.meta.changes) await c.env.DB.prepare("INSERT INTO reactions(message_id,user_id,emoji) VALUES(?,?,?)").bind(m.id, c.user.id, e).run();
  return json(await broadcastUpdate(c, m));
}
export async function pin(c) {
  const m = await accessible(c, Number(c.params.id)), room = await getRoom(c.env, m.room_id);
  if (["group", "channel"].includes(room.kind) && m.role !== "admin") bad("فقط مدیر می‌تواند پیام را سنجاق کند", 403); if (m.deleted) bad("پیام حذف شده است", 409);
  await c.env.DB.prepare("UPDATE messages SET pinned=1-pinned WHERE id=?").bind(m.id).run();
  return json(await broadcastUpdate(c, m));
}
export async function forward(c) {
  const m = await accessible(c, Number(c.params.id)); if (m.deleted) bad("پیام حذف شده است", 409);
  const to = Number((await readJson(c.req)).room_id); if (!(await memberRow(c.env, to, c.user.id))) bad("اتاق مقصد پیدا نشد", 404);
  const src = await c.env.DB.prepare("SELECT username FROM users WHERE id=?").bind(m.sender_id).first();
  return json(await insertMessage(c, to, { text: m.text, fwd_from: m.fwd_from || src.username, media: m.media_key ? { key: m.media_key, mime: m.media_mime, name: m.media_name } : null, extra: m.extra ? JSON.parse(m.extra) : null }), 201);
}
export async function markRead(c) {
  const rid = Number(c.params.id); const mem = await memberRow(c.env, rid, c.user.id); if (!mem) bad("اتاق پیدا نشد", 404);
  const last = (await c.env.DB.prepare("SELECT COALESCE(MAX(id),0) id FROM messages WHERE room_id=? AND pending=0").bind(rid).first()).id;
  await c.env.DB.prepare("UPDATE members SET last_read_id=MAX(last_read_id,?) WHERE room_id=? AND user_id=?").bind(last, rid, c.user.id).run();
  const me = await c.env.DB.prepare("SELECT hide_seen FROM users WHERE id=?").bind(c.user.id).first();
  if (!me.hide_seen) c.wait(memberIds(c.env, rid).then((ids) => push(c.env, ids.filter((i) => i !== c.user.id), { type: "read", room: rid, user: c.user.username, last_read_id: last })));
  return json(null, 204);
}
export async function typing(c) {
  const rid = Number(c.params.id); if (!(await memberRow(c.env, rid, c.user.id))) bad("اتاق پیدا نشد", 404);
  await limit(c.env, "typ:" + c.user.id, 60);
  c.wait(memberIds(c.env, rid).then((ids) => push(c.env, ids.filter((i) => i !== c.user.id), { type: "typing", room: rid, user: c.user.username })));
  return json(null, 204);
}
/* scheduled delivery (called from the poll loop) */
export async function deliverDue(env, now) {
  const due = (await env.DB.prepare("SELECT id,room_id,sender_id FROM messages WHERE pending=1 AND send_at<=? LIMIT 20").bind(now).all()).results;
  for (const d of due) {
    const r = await env.DB.prepare("INSERT INTO messages(room_id,sender_id,text,reply_to,fwd_from,media_key,media_mime,media_name,extra,expires,created) SELECT room_id,sender_id,text,reply_to,fwd_from,media_key,media_mime,media_name,extra,(SELECT CASE WHEN ttl>0 THEN ?1+ttl*1000 END FROM rooms WHERE id=messages.room_id),?1 FROM messages WHERE id=?2 AND pending=1").bind(now, d.id).run();
    await env.DB.prepare("DELETE FROM messages WHERE id=? AND pending=1").bind(d.id).run();
    const id = r.meta.last_row_id; if (!id) continue;
    const ids = await memberIds(env, d.room_id);
    await env.DB.prepare("UPDATE members SET last_read_id=MAX(last_read_id,?) WHERE room_id=? AND user_id=?").bind(id, d.room_id, d.sender_id).run();
    for (const uid of ids) await push(env, [uid], { type: "message", message: await one(env, id, uid) });
  }
}
/* channels, discovery, invites */
export async function comments(c) {
  const m = await accessible(c, Number(c.params.id)), room = await getRoom(c.env, m.room_id);
  if (room.kind !== "channel") bad("نظر فقط برای پست‌های کانال است");
  if (c.req.method === "GET") return json(await listComments(c.env, "m:" + m.id));
  return json(await addComment(c, "m:" + m.id), 201);
}
export async function stats(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id); if (!m || m.role !== "admin") bad("فقط مدیر کانال", 403);
  const r = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM members WHERE room_id=?1) subscribers,(SELECT COUNT(*) FROM messages WHERE room_id=?1 AND deleted=0 AND pending=0) posts,
    (SELECT COUNT(*) FROM reactions x JOIN messages g ON g.id=x.message_id WHERE g.room_id=?1) reactions,(SELECT COUNT(*) FROM comments x JOIN messages g ON 'm:'||g.id=x.target WHERE g.room_id=?1) comments`).bind(rid).first();
  return json(r);
}
export async function discover(c) {
  const q = str(c.url.searchParams.get("q"), 50).replace(/[\\%_]/g, "\\$&");
  const r = await c.env.DB.prepare(`SELECT r.id,r.title,r.description,(SELECT COUNT(*) FROM members m WHERE m.room_id=r.id) members,EXISTS(SELECT 1 FROM members m WHERE m.room_id=r.id AND m.user_id=?) joined FROM rooms r WHERE r.kind='channel' AND r.is_public=1 AND (r.title LIKE ? ESCAPE '\\' OR r.description LIKE ? ESCAPE '\\') ORDER BY members DESC LIMIT 30`).bind(c.user.id, "%" + q + "%", "%" + q + "%").all();
  return json(r.results.map((x) => ({ ...x, joined: !!x.joined })));
}
export async function joinPublic(c) {
  const rid = Number(c.params.id), room = await getRoom(c.env, rid);
  if (!room || room.kind !== "channel" || !room.is_public) bad("کانال پیدا نشد", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO members(room_id,user_id,role,joined) VALUES(?,?,'member',?)").bind(rid, c.user.id, Date.now()).run();
  return json(await one1(c, rid));
}
export async function makeInvite(c) {
  const rid = Number(c.params.id), m = await memberRow(c.env, rid, c.user.id), room = await getRoom(c.env, rid);
  if (!m || m.role !== "admin" || !["group", "channel"].includes(room.kind)) bad("فقط مدیر می‌تواند لینک دعوت بسازد", 403);
  const code = rand(8); await c.env.DB.prepare("UPDATE rooms SET invite_code=? WHERE id=?").bind(code, rid).run();
  return json({ code });
}
export async function inviteInfo(c) {
  const r = await c.env.DB.prepare("SELECT id,kind,title,description,(SELECT COUNT(*) FROM members m WHERE m.room_id=rooms.id) members FROM rooms WHERE invite_code=?").bind(c.params.code).first();
  return r ? json(r) : bad("لینک دعوت معتبر نیست", 404);
}
export async function joinInvite(c) {
  const r = await c.env.DB.prepare("SELECT id FROM rooms WHERE invite_code=?").bind(c.params.code).first(); if (!r) bad("لینک دعوت معتبر نیست", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO members(room_id,user_id,role,joined) VALUES(?,?,'member',?)").bind(r.id, c.user.id, Date.now()).run();
  return json(await one1(c, r.id));
}
/* folders & stickers */
export async function folders(c) {
  if (c.req.method === "POST") {
    const b = await readJson(c.req), name = str(b.name, 30); if (!name) bad("نام پوشه لازم است");
    if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM folders WHERE user_id=?").bind(c.user.id).first()).n >= 10) bad("حداکثر ۱۰ پوشه");
    const r = await c.env.DB.prepare("INSERT INTO folders(user_id,name) VALUES(?,?)").bind(c.user.id, name).run();
    return json({ id: r.meta.last_row_id, name, rooms: [] }, 201);
  }
  return json((await c.env.DB.prepare("SELECT id,name,rooms FROM folders WHERE user_id=? ORDER BY id").bind(c.user.id).all()).results.map((f) => ({ ...f, rooms: JSON.parse(f.rooms) })));
}
export async function folderItem(c) {
  const id = Number(c.params.id), f = await c.env.DB.prepare("SELECT id FROM folders WHERE id=? AND user_id=?").bind(id, c.user.id).first(); if (!f) bad("پوشه پیدا نشد", 404);
  if (c.req.method === "DELETE") { await c.env.DB.prepare("DELETE FROM folders WHERE id=?").bind(id).run(); return json(null, 204); }
  const b = await readJson(c.req);
  if ("name" in b) await c.env.DB.prepare("UPDATE folders SET name=? WHERE id=?").bind(str(b.name, 30) || "پوشه", id).run();
  if (Array.isArray(b.rooms)) {
    const ids = [...new Set(b.rooms.map(Number).filter(Number.isInteger))].slice(0, 80);
    const ok = ids.length ? (await c.env.DB.prepare(`SELECT room_id FROM members WHERE user_id=? AND room_id IN (${ph(ids)})`).bind(c.user.id, ...ids).all()).results.map((r) => r.room_id) : [];
    await c.env.DB.prepare("UPDATE folders SET rooms=? WHERE id=?").bind(JSON.stringify(ok), id).run();
  }
  const x = await c.env.DB.prepare("SELECT id,name,rooms FROM folders WHERE id=?").bind(id).first();
  return json({ ...x, rooms: JSON.parse(x.rooms) });
}
export async function stickers(c) {
  if (c.req.method === "POST") {
    const up = await saveOwned(c.env, c.user.id, (await readJson(c.req)).upload, "image/"); if (!up) bad("تصویر پیدا نشد", 404);
    if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM stickers WHERE user_id=?").bind(c.user.id).first()).n >= 40) bad("حداکثر ۴۰ استیکر");
    const r = await c.env.DB.prepare("INSERT INTO stickers(user_id,key,mime) VALUES(?,?,?)").bind(c.user.id, up.key, up.mime).run();
    return json({ id: r.meta.last_row_id, key: up.key, mime: up.mime }, 201);
  }
  return json((await c.env.DB.prepare("SELECT id,key,mime FROM stickers WHERE user_id=? ORDER BY id DESC").bind(c.user.id).all()).results);
}
export async function deleteSticker(c) { await c.env.DB.prepare("DELETE FROM stickers WHERE id=? AND user_id=?").bind(Number(c.params.id), c.user.id).run(); return json(null, 204); }
/* users */
export async function searchUsers(c) {
  const q = str(c.url.searchParams.get("q"), 30).replace(/[\\%_]/g, "\\$&"); if (q.length < 2) return json([]);
  const r = await c.env.DB.prepare("SELECT username,display_name,bio,avatar_key FROM users WHERE deactivated=0 AND username!='bixapp' AND (username LIKE ?1 ESCAPE '\\' OR display_name LIKE ?1 ESCAPE '\\') AND id!=?2 LIMIT 10").bind("%" + q + "%", c.user.id).all();
  return json(r.results.map(userView));
}
export async function toggleBlock(c) {
  const u = await c.env.DB.prepare("SELECT id FROM users WHERE username=?").bind(c.params.username).first(); if (!u) bad("کاربری پیدا نشد", 404);
  if (u.id === c.user.id) bad("نمی‌توانید خودتان را مسدود کنید");
  const d = await c.env.DB.prepare("DELETE FROM blocks WHERE user_id=? AND blocked_id=?").bind(c.user.id, u.id).run();
  if (!d.meta.changes) await c.env.DB.batch([c.env.DB.prepare("INSERT INTO blocks(user_id,blocked_id) VALUES(?,?)").bind(c.user.id, u.id), c.env.DB.prepare("DELETE FROM follows WHERE (follower_id=?1 AND followee_id=?2) OR (follower_id=?2 AND followee_id=?1)").bind(c.user.id, u.id)]);
  return json({ blocked: !d.meta.changes });
}
export async function listBlocks(c) { return json((await c.env.DB.prepare("SELECT u.username,u.display_name,u.bio,u.avatar_key FROM blocks b JOIN users u ON u.id=b.blocked_id WHERE b.user_id=?").bind(c.user.id).all()).results.map(userView)); }
export async function report(c) {
  await limit(c.env, "rep:" + c.user.id, 10);
  const b = await readJson(c.req), kind = str(b.kind, 20), target = str(b.target, 60), reason = str(b.reason, 500);
  if (!["user", "message", "post", "app"].includes(kind) || !target || !reason) bad("اطلاعات گزارش کامل نیست");
  await c.env.DB.prepare("INSERT INTO reports(reporter_id,kind,target,reason,created) VALUES(?,?,?,?,?)").bind(c.user.id, kind, target, reason, Date.now()).run();
  return json({ ok: true }, 201);
}
/* used by social (story replies / "message" button): find or create the direct room and send */
export async function dmTo(c, peerId, text) {
  const uid = c.user.id; let room = await c.env.DB.prepare("SELECT r.id FROM rooms r JOIN members a ON a.room_id=r.id AND a.user_id=?1 JOIN members b ON b.room_id=r.id AND b.user_id=?2 WHERE r.kind='direct'").bind(uid, peerId).first(), rid = room?.id;
  if (!rid) {
    const now = Date.now(); rid = (await c.env.DB.prepare("INSERT INTO rooms(kind,created_by,created) VALUES('direct',?,?)").bind(uid, now).run()).meta.last_row_id;
    await c.env.DB.batch([c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,'admin',?)").bind(rid, uid, now), c.env.DB.prepare("INSERT INTO members(room_id,user_id,role,joined) VALUES(?,?,'admin',?)").bind(rid, peerId, now)]);
    c.wait(push(c.env, [peerId], { type: "room", room: { id: rid } }));
  }
  return insertMessage(c, rid, { text });
}
