import { bad, json, readJson, str, limit } from "./util.js";
import { userView, isAdmin, authenticate } from "./auth.js";
const PERMS = ["profile", "storage", "share"], CATS = ["tools", "productivity", "games", "social", "education", "lifestyle"];
export const PERM_LABELS = { profile: "دسترسی به نام و نام کاربری شما", storage: "ذخیره داده‌های اپ برای شما", share: "ارسال متن به پیام‌های ذخیره‌شده (با تأیید شما)" };
// SDK injected into every mini-app. Apps run in a sandboxed frame with no network; the host mediates every call.
const SDK = `<script>(function(){var p={},n=0;function call(m,a){return new Promise(function(res,rej){var id=++n;p[id]={res:res,rej:rej};parent.postMessage({bix:1,id:id,method:m,params:a||{}},"*")})}
addEventListener("message",function(e){var d=e.data;if(!d||!d.bix||!d.reply)return;var q=p[d.id];if(!q)return;delete p[d.id];d.error?q.rej(new Error(d.error)):q.res(d.result)});
window.bix={version:1,profile:function(){return call("profile")},storage:{get:function(k){return call("storage.get",{key:k})},set:function(k,v){return call("storage.set",{key:k,value:v})},remove:function(k){return call("storage.remove",{key:k})}},share:function(t){return call("share",{text:t})},toast:function(t){return call("toast",{text:t})}};})();<\/script>`;
const CALC = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:20px system-ui;background:#111;color:#fff;display:flex;flex-direction:column;height:100vh}#d{padding:24px 16px;text-align:left;direction:ltr;font-size:2.4rem;min-height:90px;word-break:break-all}.g{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:#333}button{border:0;background:#222;color:#fff;font:inherit}button.o{background:#f2a93b;color:#111}button:active{opacity:.7}</style><div id=d>0</div><div class=g id=g></div><script>
var a=null,op=null,cur="0",fresh=false,d=document.getElementById("d");function show(){d.textContent=cur}
function calc(x,o,y){x=+x;y=+y;return o=="+"?x+y:o=="-"?x-y:o=="×"?x*y:o=="÷"?(y?x/y:NaN):y}
function fmt(v){return String(+v.toPrecision(12))}
function press(k){if(/\\d/.test(k)){cur=(fresh||cur=="0")?k:cur+k;fresh=false}else if(k=="."){if(fresh){cur="0";fresh=false}if(cur.indexOf(".")<0)cur+="."}else if(k=="C"){a=op=null;cur="0"}else if(k=="±"){cur=cur[0]=="-"?cur.slice(1):(cur=="0"?cur:"-"+cur)}else if(k=="%"){cur=fmt(+cur/100)}else if(k=="="){if(op!=null){cur=fmt(calc(a,op,cur));a=op=null;fresh=true}}else{if(op!=null&&!fresh){cur=fmt(calc(a,op,cur))}a=cur;op=k;fresh=true}show()}
"C,±,%,÷,7,8,9,×,4,5,6,-,1,2,3,+,0,.,=".split(",").forEach(function(k){var b=document.createElement("button");b.textContent=k;if("÷×-+=".indexOf(k)>=0)b.className="o";if(k=="0"){b.style.gridColumn="span 2"}b.onclick=function(){press(k)};document.getElementById("g").appendChild(b)});
<\/script>`;
const NOTES = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:16px system-ui;background:#f6f7fb;color:#111;padding:12px;direction:rtl}textarea{width:100%;height:90px;box-sizing:border-box;padding:10px;border:1px solid #ccd;border-radius:10px;font:inherit}button{background:#2a3fa8;color:#fff;border:0;border-radius:10px;padding:8px 14px;font:inherit}.n{background:#fff;border:1px solid #dde;border-radius:10px;padding:10px;margin-top:8px;display:flex;gap:8px;white-space:pre-wrap}.n span{flex:1}.n b{cursor:pointer;color:#c0392b}</style><textarea id=t placeholder="یادداشت جدید…"></textarea><button id=add>افزودن</button><div id=l></div><script>
var notes=[];function draw(){var l=document.getElementById("l");l.textContent="";notes.forEach(function(n,i){var d=document.createElement("div");d.className="n";var s=document.createElement("span");s.textContent=n;var x=document.createElement("b");x.textContent="✕";x.onclick=function(){notes.splice(i,1);save();draw()};d.appendChild(s);d.appendChild(x);l.appendChild(d)})}
function save(){return bix.storage.set("notes",JSON.stringify(notes)).catch(function(e){bix.toast(e.message)})}
bix.storage.get("notes").then(function(v){try{notes=JSON.parse(v||"[]")}catch(e){notes=[]}draw()}).catch(function(e){bix.toast(e.message)});
document.getElementById("add").onclick=function(){var t=document.getElementById("t");if(!t.value.trim())return;notes.unshift(t.value.trim());t.value="";save();draw()};
<\/script>`;
const GREET = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:18px system-ui;background:linear-gradient(160deg,#1f2f86,#3a4fc4);color:#fff;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;direction:rtl;padding:20px;box-sizing:border-box;text-align:center}button{background:#f2a93b;color:#222;border:0;border-radius:12px;padding:10px 18px;font:inherit;font-weight:700}</style><div id=m style="font-size:1.4rem">…</div><button id=s>ذخیره در پیام‌های من</button><script>
var h=new Date().getHours(),g=h<12?"صبح بخیر":h<18?"عصر بخیر":"شب بخیر",msg="";
bix.profile().then(function(p){msg=g+" "+p.display_name+" 🌿";document.getElementById("m").textContent=msg}).catch(function(e){document.getElementById("m").textContent=g});
document.getElementById("s").onclick=function(){bix.share(msg||g).then(function(){bix.toast("ذخیره شد")}).catch(function(e){bix.toast(e.message)})};
<\/script>`;
const BUILTIN = [
  { slug: "calculator", name: "ماشین‌حساب", description: "ماشین‌حساب ساده و سریع؛ بدون هیچ مجوزی اجرا می‌شود.", icon: "🧮", category: "tools", html: CALC, permissions: [] },
  { slug: "notes", name: "یادداشت‌ها", description: "یادداشت‌های کوتاه که برای هر کاربر جداگانه روی سرور ذخیره می‌شود.", icon: "📝", category: "productivity", html: NOTES, permissions: ["storage"] },
  { slug: "greeting", name: "سلام روز", description: "با نام شما سلام می‌کند و می‌تواند پیام را در «پیام‌های ذخیره‌شده» بگذارد.", icon: "🌿", category: "lifestyle", html: GREET, permissions: ["profile", "share"] },
];
export const moderationOn = (env) => !!String(env.ADMIN_USERNAMES || "").trim();
export async function seed(env) {
  const now = Date.now();
  await env.DB.prepare("INSERT OR IGNORE INTO users(username,pw_hash,pw_salt,display_name,created) VALUES('bixapp','!','!','BIXAPP',?)").bind(now).run();
  const sys = await env.DB.prepare("SELECT id FROM users WHERE username='bixapp'").first();
  for (const a of BUILTIN) await env.DB.prepare("INSERT OR IGNORE INTO miniapps(slug,name,description,icon,category,developer_id,html,permissions,featured,created) VALUES(?,?,?,?,?,?,?,?,1,?)").bind(a.slug, a.name, a.description, a.icon, a.category, sys.id, a.html, JSON.stringify(a.permissions), now).run();
}
const LIST_SQL = `SELECT a.id,a.name,a.description,a.icon,a.category,a.version,a.permissions,a.featured,a.created,a.status,a.developer_id,(a.p_html IS NOT NULL) pu,u.username dev,u.display_name dev_name,
 (SELECT AVG(stars) FROM app_ratings r WHERE r.app_id=a.id) rating,(SELECT COUNT(*) FROM app_ratings r WHERE r.app_id=a.id) nratings,(SELECT COUNT(*) FROM app_usage x WHERE x.app_id=a.id) installs,
 EXISTS(SELECT 1 FROM app_favs f WHERE f.app_id=a.id AND f.user_id=?1) fav,(SELECT installed_version FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1) iv,(SELECT last_used FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1) last_used,
 (SELECT granted FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1) granted FROM miniapps a JOIN users u ON u.id=a.developer_id`;
const av = (r) => ({ id: r.id, name: r.name, description: r.description, icon: r.icon, category: r.category, version: r.version, permissions: JSON.parse(r.permissions), featured: !!r.featured, created: r.created,
  developer: { username: r.dev, display_name: r.dev_name || r.dev }, rating: r.rating ? Math.round(r.rating * 10) / 10 : null, ratings: r.nratings, installs: r.installs, favorite: !!r.fav,
  status: r.status, update_pending: !!r.pu, installed: r.iv != null, update_available: r.iv != null && r.iv < r.version, last_used: r.last_used || null, granted: r.granted ? JSON.parse(r.granted) : [] });
export async function listApps(c) {
  const q = c.url.searchParams, uid = c.user.id; const where = ["(a.status='approved' OR a.developer_id=?1)"], args = [uid];
  const text = str(q.get("q"), 40).replace(/[\\%_]/g, "\\$&");
  if (text) { where.push("(a.name LIKE ?2 ESCAPE '\\' OR a.description LIKE ?2 ESCAPE '\\')"); args.push("%" + text + "%"); }
  if (CATS.includes(q.get("category"))) { where.push(`a.category=?${args.length + 1}`); args.push(q.get("category")); }
  const scope = q.get("scope");
  if (scope === "fav") where.push("EXISTS(SELECT 1 FROM app_favs f WHERE f.app_id=a.id AND f.user_id=?1)");
  if (scope === "recent") where.push("EXISTS(SELECT 1 FROM app_usage x WHERE x.app_id=a.id AND x.user_id=?1 AND x.uses>0)");
  if (scope === "mine") where.push("a.developer_id=?1");
  const order = { popular: "installs DESC", new: "a.id DESC", rating: "rating DESC", featured: "a.featured DESC, installs DESC" }[q.get("sort")] || (scope === "recent" ? "last_used DESC" : "a.featured DESC, installs DESC");
  const sql = `${LIST_SQL} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order} LIMIT 60`;
  const stmt = text ? c.env.DB.prepare(sql.replace("?2", "?2")) : c.env.DB.prepare(sql);
  return json((await stmt.bind(...args).all()).results.map(av));
}
export async function appDetail(c) {
  const r = await c.env.DB.prepare(`${LIST_SQL} WHERE a.id=?2`).bind(c.user.id, Number(c.params.id)).first(); if (!r || (r.status !== "approved" && r.developer_id !== c.user.id && !isAdmin(c.env, c.user))) bad("اپ پیدا نشد", 404);
  const reviews = (await c.env.DB.prepare("SELECT r.stars,r.review,r.created,u.username,u.display_name,u.avatar_key FROM app_ratings r JOIN users u ON u.id=r.user_id WHERE r.app_id=? AND r.review!='' ORDER BY r.created DESC LIMIT 20").bind(r.id).all()).results.map((x) => ({ stars: x.stars, review: x.review, created: x.created, user: userView(x) }));
  const mine = await c.env.DB.prepare("SELECT stars,review FROM app_ratings WHERE app_id=? AND user_id=?").bind(r.id, c.user.id).first();
  const devApps = (await c.env.DB.prepare("SELECT COUNT(*) n FROM miniapps WHERE developer_id=(SELECT developer_id FROM miniapps WHERE id=?)").bind(r.id).first()).n;
  return json({ ...av(r), reviews, my_rating: mine || null, developer: { ...av(r).developer, apps: devApps }, permission_labels: PERM_LABELS });
}
function parseApp(b) {
  const name = str(b.name, 40), html = typeof b.html === "string" ? b.html : "", perms = (Array.isArray(b.permissions) ? b.permissions : []).filter((p) => PERMS.includes(p));
  if (name.length < 2) bad("نام اپ حداقل ۲ نویسه باشد");
  if (!html.trim() || html.length > 150000) bad("کد HTML اپ لازم است و حداکثر ۱۵۰ کیلوبایت");
  return { name, html, perms: [...new Set(perms)], description: str(b.description, 300), icon: str(b.icon, 4) || "🧩", category: CATS.includes(b.category) ? b.category : "tools" };
}
export async function publishApp(c) {
  await limit(c.env, "app:" + c.user.id, 10);
  if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM miniapps WHERE developer_id=?").bind(c.user.id).first()).n >= 5) bad("حداکثر ۵ مینی‌اپ می‌توانید منتشر کنید", 409);
  const a = parseApp(await readJson(c.req, 600000));
  const status = !moderationOn(c.env) || isAdmin(c.env, c.user) ? "approved" : "pending";
  const r = await c.env.DB.prepare("INSERT INTO miniapps(name,description,icon,category,developer_id,html,permissions,status,created) VALUES(?,?,?,?,?,?,?,?,?)").bind(a.name, a.description, a.icon, a.category, c.user.id, a.html, JSON.stringify(a.perms), status, Date.now()).run();
  return json({ id: r.meta.last_row_id, status }, 201);
}
const ownApp = async (c) => (await c.env.DB.prepare("SELECT id,version FROM miniapps WHERE id=? AND developer_id=?").bind(Number(c.params.id), c.user.id).first()) || bad("اپ پیدا نشد یا مالک نیستید", 404);
export async function updateApp(c) {
  const o = await ownApp(c), a = parseApp(await readJson(c.req, 600000));
  const review = moderationOn(c.env) && !isAdmin(c.env, c.user);
  if (review) { await c.env.DB.prepare("UPDATE miniapps SET name=?,description=?,icon=?,category=?,p_html=?,p_perms=? WHERE id=?").bind(a.name, a.description, a.icon, a.category, a.html, JSON.stringify(a.perms), o.id).run(); return json({ id: o.id, version: o.version, pending_review: true }); }
  await c.env.DB.prepare("UPDATE miniapps SET name=?,description=?,icon=?,category=?,html=?,permissions=?,version=version+1,p_html=NULL,p_perms=NULL WHERE id=?").bind(a.name, a.description, a.icon, a.category, a.html, JSON.stringify(a.perms), o.id).run();
  return json({ id: o.id, version: o.version + 1 });
}
export async function deleteApp(c) { const o = await ownApp(c); await c.env.DB.prepare("DELETE FROM miniapps WHERE id=?").bind(o.id).run(); return json(null, 204); }
export async function installApp(c) {
  const id = Number(c.params.id), a = await c.env.DB.prepare("SELECT id,version,permissions,status,developer_id FROM miniapps WHERE id=?").bind(id).first(); if (!a || (a.status !== "approved" && a.developer_id !== c.user.id)) bad("اپ پیدا نشد", 404);
  const body = await readJson(c.req), need = JSON.parse(a.permissions), grant = (Array.isArray(body.grant) ? body.grant : []).filter((p) => need.includes(p));
  await c.env.DB.prepare("INSERT INTO app_usage(app_id,user_id,installed_version,granted,last_used,uses) VALUES(?,?,?,?,?,0) ON CONFLICT(app_id,user_id) DO UPDATE SET installed_version=excluded.installed_version,granted=excluded.granted").bind(id, c.user.id, a.version, JSON.stringify(grant), Date.now()).run();
  return json({ installed_version: a.version, granted: grant });
}
export async function uninstallApp(c) {
  const id = Number(c.params.id);
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM app_usage WHERE app_id=? AND user_id=?").bind(id, c.user.id), c.env.DB.prepare("DELETE FROM app_kv WHERE app_id=? AND user_id=?").bind(id, c.user.id)]);
  return json(null, 204);
}
export async function openApp(c) {
  const id = Number(c.params.id), u = await c.env.DB.prepare("SELECT installed_version,granted FROM app_usage WHERE app_id=? AND user_id=?").bind(id, c.user.id).first(); if (!u) bad("ابتدا اپ را نصب/فعال کنید", 409);
  await c.env.DB.prepare("UPDATE app_usage SET last_used=?,uses=uses+1 WHERE app_id=? AND user_id=?").bind(Date.now(), id, c.user.id).run();
  return json({ granted: JSON.parse(u.granted), version: u.installed_version });
}
export async function rateApp(c) {
  const id = Number(c.params.id); if (!(await c.env.DB.prepare("SELECT 1 FROM app_usage WHERE app_id=? AND user_id=? AND uses>0").bind(id, c.user.id).first())) bad("ابتدا اپ را اجرا کنید", 409);
  const b = await readJson(c.req), stars = Number(b.stars); if (!Number.isInteger(stars) || stars < 1 || stars > 5) bad("امتیاز باید ۱ تا ۵ باشد");
  await c.env.DB.prepare("INSERT INTO app_ratings(app_id,user_id,stars,review,created) VALUES(?,?,?,?,?) ON CONFLICT(app_id,user_id) DO UPDATE SET stars=excluded.stars,review=excluded.review,created=excluded.created").bind(id, c.user.id, stars, str(b.review, 500), Date.now()).run();
  return json({ ok: true });
}
export async function favApp(c) {
  const id = Number(c.params.id); if (!(await c.env.DB.prepare("SELECT 1 FROM miniapps WHERE id=?").bind(id).first())) bad("اپ پیدا نشد", 404);
  const d = await c.env.DB.prepare("DELETE FROM app_favs WHERE app_id=? AND user_id=?").bind(id, c.user.id).run();
  if (!d.meta.changes) await c.env.DB.prepare("INSERT INTO app_favs(app_id,user_id) VALUES(?,?)").bind(id, c.user.id).run();
  return json({ favorite: !d.meta.changes });
}
export async function kv(c) {
  const id = Number(c.params.id), key = c.params.key;
  if (!/^[\w.-]{1,60}$/.test(key)) bad("کلید نامعتبر است");
  const u = await c.env.DB.prepare("SELECT granted FROM app_usage WHERE app_id=? AND user_id=?").bind(id, c.user.id).first();
  if (!u || !JSON.parse(u.granted).includes("storage")) bad("این اپ مجوز ذخیره‌سازی ندارد", 403);
  if (c.req.method === "GET") { const r = await c.env.DB.prepare("SELECT v FROM app_kv WHERE app_id=? AND user_id=? AND k=?").bind(id, c.user.id, key).first(); return json({ value: r ? r.v : null }); }
  if (c.req.method === "DELETE") { await c.env.DB.prepare("DELETE FROM app_kv WHERE app_id=? AND user_id=? AND k=?").bind(id, c.user.id, key).run(); return json(null, 204); }
  const v = (await readJson(c.req, 100000)).value; if (typeof v !== "string" || v.length > 20000) bad("مقدار باید رشته‌ای حداکثر ۲۰ هزار نویسه باشد");
  if ((await c.env.DB.prepare("SELECT COUNT(*) n FROM app_kv WHERE app_id=? AND user_id=?").bind(id, c.user.id).first()).n >= 50 && !(await c.env.DB.prepare("SELECT 1 FROM app_kv WHERE app_id=? AND user_id=? AND k=?").bind(id, c.user.id, key).first())) bad("سقف ۵۰ کلید پر شده است", 409);
  await c.env.DB.prepare("INSERT INTO app_kv(app_id,user_id,k,v) VALUES(?,?,?,?) ON CONFLICT(app_id,user_id,k) DO UPDATE SET v=excluded.v").bind(id, c.user.id, key, v).run();
  return json({ ok: true });
}
export async function previewTicket(c) {
  const a = await c.env.DB.prepare("SELECT id,developer_id FROM miniapps WHERE id=?").bind(Number(c.params.id)).first();
  if (!a || (a.developer_id !== c.user.id && !isAdmin(c.env, c.user))) bad("اپ پیدا نشد", 404);
  const t = crypto.randomUUID().replaceAll("-", "");
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM oauth_tickets WHERE created<?").bind(Date.now() - 120000), c.env.DB.prepare("INSERT INTO oauth_tickets(ticket,user_id,created) VALUES(?,?,?)").bind("p" + t, c.user.id, Date.now())]);
  return json({ url: `/run/${a.id}?ticket=p${t}` });
}
// The page that runs inside the sandboxed iframe. Approved apps are public (no data); pending ones need a one-time owner/admin ticket.
export async function runApp(c) {
  const a = await c.env.DB.prepare("SELECT html,p_html,status,developer_id FROM miniapps WHERE id=?").bind(Number(c.params.id)).first(); if (!a) bad("اپ پیدا نشد", 404);
  let html = a.html;
  const ticket = c.url.searchParams.get("ticket");
  if (ticket) {
    const row = await c.env.DB.prepare("DELETE FROM oauth_tickets WHERE ticket=? AND created>? RETURNING user_id").bind(ticket, Date.now() - 120000).first();
    const u = row && (await c.env.DB.prepare("SELECT username FROM users WHERE id=?").bind(row.user_id).first());
    if (!row || (a.developer_id !== row.user_id && !isAdmin(c.env, u))) bad("اپ پیدا نشد", 404);
    if (a.p_html != null) html = a.p_html;
  } else if (a.status !== "approved") bad("اپ پیدا نشد", 404);
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + SDK) : SDK + html;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer",
    "content-security-policy": "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-ancestors 'self'" } });
}
