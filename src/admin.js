import { bad, json, readJson, str } from "./util.js";
import { isAdmin } from "./auth.js";
const need = (c) => { if (!isAdmin(c.env, c.user)) bad("دسترسی مدیر لازم است", 403); };
const protectedName = (c, name) => String(name).toLowerCase() === "bixapp" || isAdmin(c.env, { username: name });
export async function overview(c) {
  need(c);
  const r = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM users WHERE username!='bixapp') users,(SELECT COUNT(*) FROM users WHERE suspended=1) suspended,(SELECT COUNT(*) FROM messages) messages,(SELECT COUNT(*) FROM posts WHERE deleted=0) posts,
    (SELECT COUNT(*) FROM reports WHERE status='open') open_reports,(SELECT COUNT(*) FROM miniapps WHERE status='pending' OR p_html IS NOT NULL) pending_apps,(SELECT COUNT(*) FROM miniapps) apps,(SELECT COALESCE(SUM(size),0) FROM uploads) bytes`).first();
  return json(r);
}
async function describe(env, r) {
  let preview = "", owner = null;
  if (r.kind === "message") { const m = await env.DB.prepare("SELECT m.text,m.deleted,u.username FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.id=?").bind(Number(r.target)).first(); if (m) { preview = m.deleted ? "(حذف‌شده)" : m.text.slice(0, 200); owner = m.username; } }
  else if (r.kind === "post") { const p = await env.DB.prepare("SELECT p.caption,u.username FROM posts p JOIN users u ON u.id=p.user_id WHERE p.id=?").bind(Number(r.target)).first(); if (p) { preview = p.caption.slice(0, 200); owner = p.username; } }
  else if (r.kind === "app") { const a = await env.DB.prepare("SELECT a.name,u.username FROM miniapps a JOIN users u ON u.id=a.developer_id WHERE a.id=?").bind(Number(r.target)).first(); if (a) { preview = a.name; owner = a.username; } }
  else owner = r.target;
  return { preview, owner };
}
export async function reports(c) {
  need(c); const st = c.url.searchParams.get("status") === "closed" ? "closed" : "open";
  const rows = (await c.env.DB.prepare(`SELECT r.id,r.kind,r.target,r.reason,r.created,r.status,r.note,u.username reporter FROM reports r LEFT JOIN users u ON u.id=r.reporter_id WHERE ${st === "open" ? "r.status='open'" : "r.status!='open'"} ORDER BY r.id DESC LIMIT 50`).all()).results;
  return json(await Promise.all(rows.map(async (r) => ({ ...r, ...(await describe(c.env, r)) }))));
}
const suspend = async (env, username, on) => {
  const u = await env.DB.prepare("SELECT id FROM users WHERE username=?").bind(username).first(); if (!u) return false;
  await env.DB.batch([env.DB.prepare("UPDATE users SET suspended=?1,deactivated=?1 WHERE id=?2").bind(on ? 1 : 0, u.id), ...(on ? [env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id)] : [])]); return true;
};
export async function actReport(c) {
  need(c); const rid = Number(c.params.id), r = await c.env.DB.prepare("SELECT * FROM reports WHERE id=?").bind(rid).first(); if (!r) bad("گزارش پیدا نشد", 404);
  const b = await readJson(c.req), action = b.action, note = str(b.note, 300);
  if (!["dismiss", "resolve", "remove_content", "suspend_user"].includes(action)) bad("عمل نامعتبر است");
  const d = await describe(c.env, r);
  if (action === "remove_content") {
    if (r.kind === "message") await c.env.DB.prepare("UPDATE messages SET deleted=1,pinned=0 WHERE id=?").bind(Number(r.target)).run();
    else if (r.kind === "post") await c.env.DB.prepare("UPDATE posts SET deleted=1 WHERE id=?").bind(Number(r.target)).run();
    else if (r.kind === "app") await c.env.DB.prepare("DELETE FROM miniapps WHERE id=?").bind(Number(r.target)).run();
    else bad("برای کاربر از «مسدودسازی کاربر» استفاده کنید");
  }
  if (action === "suspend_user") { if (!d.owner || protectedName(c, d.owner)) bad("این کاربر قابل مسدودسازی نیست", 400); await suspend(c.env, d.owner, true); }
  await c.env.DB.prepare("UPDATE reports SET status=?,note=? WHERE id=?").bind(action === "dismiss" ? "dismissed" : "resolved", note || action, rid).run();
  return json({ ok: true });
}
export async function pendingApps(c) {
  need(c);
  const rows = (await c.env.DB.prepare(`SELECT a.id,a.name,a.description,a.icon,a.status,a.version,a.permissions,a.p_perms,a.html,a.p_html,u.username dev FROM miniapps a JOIN users u ON u.id=a.developer_id WHERE a.status='pending' OR a.p_html IS NOT NULL ORDER BY a.id`).all()).results;
  return json(rows.map((a) => { const code = a.p_html ?? a.html; return { id: a.id, name: a.name, description: a.description, icon: a.icon, developer: a.dev, version: a.version, kind: a.status === "pending" ? "new" : "update", permissions: JSON.parse(a.p_perms ?? a.permissions), size: code.length, code: code.slice(0, 4000) }; }));
}
export async function actApp(c) {
  need(c); const id = Number(c.params.id), act = c.params.action, a = await c.env.DB.prepare("SELECT * FROM miniapps WHERE id=?").bind(id).first(); if (!a) bad("اپ پیدا نشد", 404);
  if (act === "approve") {
    if (a.p_html != null) await c.env.DB.prepare("UPDATE miniapps SET html=p_html,permissions=COALESCE(p_perms,permissions),p_html=NULL,p_perms=NULL,version=version+1,status='approved' WHERE id=?").bind(id).run();
    else await c.env.DB.prepare("UPDATE miniapps SET status='approved' WHERE id=?").bind(id).run();
  } else if (act === "reject") {
    if (a.p_html != null) await c.env.DB.prepare("UPDATE miniapps SET p_html=NULL,p_perms=NULL WHERE id=?").bind(id).run();
    else await c.env.DB.prepare("UPDATE miniapps SET status='rejected' WHERE id=?").bind(id).run();
  } else if (act === "remove") await c.env.DB.prepare("DELETE FROM miniapps WHERE id=?").bind(id).run();
  else bad("عمل نامعتبر است");
  return json({ ok: true });
}
export async function users(c) {
  need(c); const q = str(c.url.searchParams.get("q"), 30).replace(/[\\%_]/g, "\\$&");
  const r = await c.env.DB.prepare("SELECT username,display_name,created,last_seen,suspended,jamil_id IS NOT NULL jamil FROM users WHERE username!='bixapp' AND (username LIKE ?1 ESCAPE '\\' OR display_name LIKE ?1 ESCAPE '\\') ORDER BY id DESC LIMIT 40").bind("%" + q + "%").all();
  return json(r.results.map((u) => ({ ...u, suspended: !!u.suspended, jamil: !!u.jamil })));
}
export async function actUser(c) {
  need(c); const act = c.params.action; if (!["suspend", "unsuspend"].includes(act)) bad("عمل نامعتبر است");
  if (protectedName(c, c.params.username)) bad("این کاربر قابل مسدودسازی نیست");
  if (!(await suspend(c.env, c.params.username, act === "suspend"))) bad("کاربر پیدا نشد", 404);
  return json({ ok: true });
}
