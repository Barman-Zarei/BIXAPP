import { json, sleep } from "./util.js";
// Realtime without Durable Objects: events are rows in D1, clients long-poll /api/events.
export async function push(env, uids, payload) {
  const u = [...new Set(uids)]; if (!u.length) return;
  const body = JSON.stringify(payload), now = Date.now();
  await env.DB.batch(u.map((id) => env.DB.prepare("INSERT INTO events(user_id,payload,created) VALUES(?,?,?)").bind(id, body, now)));
}
export const memberIds = async (env, rid) => (await env.DB.prepare("SELECT user_id FROM members WHERE room_id=?").bind(rid).all()).results.map((r) => r.user_id);
let lastDue = 0;
export async function maintenance(env, deliver) {
  const now = Date.now(); if (now - lastDue < 4000) return; lastDue = now;
  await deliver(env, now);
  if (Math.random() < 0.05) {
    await env.DB.batch([env.DB.prepare("DELETE FROM events WHERE created<?").bind(now - 600000), env.DB.prepare("DELETE FROM messages WHERE expires IS NOT NULL AND expires<?").bind(now),
      env.DB.prepare("DELETE FROM stories WHERE highlight IS NULL AND created<?").bind(now - 86400000 * 2)]);
  }
}
export const ONLINE_MS = 45000;
export function pollHandler(deliver) {
  return async (c) => {
    const q = c.url.searchParams, after = Number(q.get("after") || 0), uid = c.user.id;
    const touch = () => c.env.DB.prepare("UPDATE users SET last_seen=? WHERE id=?").bind(Date.now(), uid).run();
    await touch();
    if (after < 0) return json({ events: [], cursor: (await c.env.DB.prepare("SELECT COALESCE(MAX(id),0) m FROM events WHERE user_id=?").bind(uid).first()).m });
    const deadline = Date.now() + (q.get("wait") === "1" ? 20000 : 0);
    for (;;) {
      await maintenance(c.env, deliver);
      const rows = (await c.env.DB.prepare("SELECT id,payload FROM events WHERE user_id=? AND id>? ORDER BY id LIMIT 100").bind(uid, after).all()).results;
      if (rows.length || Date.now() >= deadline) { await touch(); return json({ events: rows.map((r) => ({ id: r.id, ...JSON.parse(r.payload) })), cursor: rows.length ? rows[rows.length - 1].id : after }); }
      await sleep(1200);
    }
  };
}
