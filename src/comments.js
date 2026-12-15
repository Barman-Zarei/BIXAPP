import { bad, json, readJson, str, limit } from "./util.js";
export async function listComments(env, target) {
  const r = await env.DB.prepare("SELECT c.id,c.text,c.parent_id,c.created,u.username,u.display_name,u.avatar_key FROM comments c JOIN users u ON u.id=c.user_id WHERE c.target=? ORDER BY c.id LIMIT 300").bind(target).all();
  return r.results.map((c) => ({ id: c.id, text: c.text, parent_id: c.parent_id, created: c.created, username: c.username, display_name: c.display_name || c.username, avatar: c.avatar_key }));
}
export async function addComment(c, target) {
  await limit(c.env, "cmt:" + c.user.id, 40);
  const b = await readJson(c.req), text = str(b.text, 1000); if (!text) bad("متن نظر خالی است");
  let parent = null;
  if (b.parent_id) { parent = await c.env.DB.prepare("SELECT id FROM comments WHERE id=? AND target=?").bind(Number(b.parent_id), target).first(); if (!parent) bad("نظر والد پیدا نشد", 404); }
  const r = await c.env.DB.prepare("INSERT INTO comments(target,user_id,text,parent_id,created) VALUES(?,?,?,?,?)").bind(target, c.user.id, text, parent?.id ?? null, Date.now()).run();
  return { id: r.meta.last_row_id, text, parent_id: parent?.id ?? null, created: Date.now(), username: c.user.username, display_name: c.user.display_name || c.user.username, avatar: c.user.avatar_key };
}
