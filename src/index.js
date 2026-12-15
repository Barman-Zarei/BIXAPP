import { SCHEMA, MIGRATIONS, SCHEMA_VERSION } from "./schema.js";
import { json, HttpError } from "./util.js";
import * as A from "./auth.js";
import * as C from "./chat.js";
import * as M from "./media.js";
import * as S from "./social.js";
import * as P from "./apps.js";
import * as K from "./calls.js";
import * as D from "./admin.js";
import { MAX_D1, MAX_R2 } from "./media.js";
import { pollHandler } from "./events.js";
import { ASSETS } from "./assets.js";

const DEF_BROKIPEDIA = "https://brokipedia.code-barman.worker.dev", DEF_BROK = "https://brok.code-barman.worker.dev";
const links = (env) => ({ brokipedia: env.BROKIPEDIA_URL || DEF_BROKIPEDIA, brok: env.BROK_URL || DEF_BROK });
const routes = [];
const add = (method, path, fn, pub = false) => routes.push({ method, pub, fn, re: new RegExp("^" + path.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$") });
// auth & account
add("GET", "/api/config", async (c) => json({ jamil: A.jamilOn(c.env), password_register: !A.jamilOn(c.env), links: links(c.env), max_upload_mb: (c.env.MEDIA ? MAX_R2 : MAX_D1) / 1048576, r2: !!c.env.MEDIA, turn: K.turnOn(c.env), moderation: P.moderationOn(c.env) }), true);
add("POST", "/api/register", A.register, true); add("POST", "/api/login", A.login, true);
add("GET", "/api/auth/jamil/start", A.jamilStart, true); add("GET", "/api/auth/jamil/callback", A.jamilCallback, true); add("POST", "/api/auth/ticket", A.exchangeTicket, true);
add("POST", "/api/logout", A.logout); add("GET", "/api/me", A.me); add("PATCH", "/api/me", A.me); add("DELETE", "/api/me", A.deleteAccount);
add("PATCH", "/api/me/prefs", A.prefs); add("PATCH", "/api/me/privacy", A.privacy); add("POST", "/api/me/password", A.changePassword); add("POST", "/api/me/deactivate", A.deactivate);
add("GET", "/api/me/export", A.exportData); add("GET", "/api/me/storage", M.storage); add("GET", "/api/me/logins", A.logins);
add("POST", "/api/me/2fa/setup", A.totpSetup); add("POST", "/api/me/2fa/enable", A.totpEnable); add("POST", "/api/me/2fa/disable", A.totpDisable);
add("GET", "/api/sessions", A.sessions); add("DELETE", "/api/sessions/:id", A.revokeSession);
// realtime
add("GET", "/api/events", pollHandler(C.deliverDue));
// users, blocks, reports
add("GET", "/api/users", C.searchUsers); add("GET", "/api/users/:username", S.profile); add("POST", "/api/users/:username/block", C.toggleBlock);
add("GET", "/api/blocks", C.listBlocks); add("POST", "/api/reports", C.report);
// messenger
add("GET", "/api/rooms", C.listRooms); add("POST", "/api/rooms", C.createRoom); add("GET", "/api/rooms/saved", C.savedRoom);
add("PATCH", "/api/rooms/:id", C.patchRoom); add("POST", "/api/rooms/:id/members", C.addMember); add("DELETE", "/api/rooms/:id/members/:username", C.removeMember);
add("GET", "/api/rooms/:id/messages", C.listMessages); add("POST", "/api/rooms/:id/messages", C.sendMessage); add("GET", "/api/rooms/:id/scheduled", C.listScheduled);
add("POST", "/api/rooms/:id/polls", C.sendPoll); add("POST", "/api/rooms/:id/read", C.markRead); add("POST", "/api/rooms/:id/typing", C.typing);
add("GET", "/api/rooms/:id/stats", C.stats); add("POST", "/api/rooms/:id/invite", C.makeInvite); add("POST", "/api/rooms/:id/join", C.joinPublic);
add("GET", "/api/join/:code", C.inviteInfo); add("POST", "/api/join/:code", C.joinInvite); add("GET", "/api/discover", C.discover);
add("PATCH", "/api/messages/:id", C.editMessage); add("DELETE", "/api/messages/:id", C.deleteMessage);
add("POST", "/api/messages/:id/react", C.react); add("POST", "/api/messages/:id/pin", C.pin); add("POST", "/api/messages/:id/forward", C.forward); add("POST", "/api/messages/:id/vote", C.vote);
add("GET", "/api/messages/:id/comments", C.comments); add("POST", "/api/messages/:id/comments", C.comments);
add("GET", "/api/folders", C.folders); add("POST", "/api/folders", C.folders); add("PATCH", "/api/folders/:id", C.folderItem); add("DELETE", "/api/folders/:id", C.folderItem);
add("GET", "/api/stickers", C.stickers); add("POST", "/api/stickers", C.stickers); add("DELETE", "/api/stickers/:id", C.deleteSticker);
add("POST", "/api/upload", M.upload); add("GET", "/api/media/:key", M.media, true);
// calls
add("GET", "/api/ice", K.ice); add("POST", "/api/calls", K.startCall); add("GET", "/api/calls", K.history); add("POST", "/api/calls/:id/signal", K.signal); add("POST", "/api/calls/:id/status", K.setStatus);
// social
add("POST", "/api/users/:username/follow", S.follow);
add("GET", "/api/follow-requests", S.requests); add("POST", "/api/follow-requests/:username/:action", S.answerRequest);
add("GET", "/api/users/:username/posts", S.userPosts); add("GET", "/api/users/:username/highlights", S.highlights);
add("POST", "/api/posts", S.createPost); add("GET", "/api/feed", S.feed); add("GET", "/api/bookmarks", S.bookmarks);
add("GET", "/api/posts/:id", S.postDetail); add("PATCH", "/api/posts/:id", S.postDetail); add("DELETE", "/api/posts/:id", S.postDetail);
add("POST", "/api/posts/:id/like", S.like); add("POST", "/api/posts/:id/bookmark", S.bookmark);
add("GET", "/api/posts/:id/comments", S.postComments); add("POST", "/api/posts/:id/comments", S.postComments); add("DELETE", "/api/comments/:id", S.deleteComment);
add("GET", "/api/explore", S.explore); add("GET", "/api/explore/search", S.exploreSearch); add("GET", "/api/tags/:tag/posts", S.tagPosts);
add("GET", "/api/notifications", S.notifications); add("POST", "/api/notifications/read", S.readNotifications);
add("POST", "/api/stories", S.createStory); add("GET", "/api/stories", S.stories); add("POST", "/api/stories/:id/view", S.viewStory); add("GET", "/api/stories/:id/viewers", S.storyViewers);
add("DELETE", "/api/stories/:id", S.deleteStory); add("POST", "/api/stories/:id/highlight", S.highlightStory); add("POST", "/api/stories/:id/reply", S.replyStory);
add("GET", "/api/close-friends", S.closeFriends); add("POST", "/api/close-friends/:username", S.toggleCloseFriend);
// mini apps
add("GET", "/api/apps", P.listApps); add("POST", "/api/apps", P.publishApp); add("GET", "/api/apps/:id", P.appDetail); add("PUT", "/api/apps/:id", P.updateApp); add("DELETE", "/api/apps/:id", P.deleteApp);
add("POST", "/api/apps/:id/install", P.installApp); add("DELETE", "/api/apps/:id/install", P.uninstallApp); add("POST", "/api/apps/:id/open", P.openApp);
add("POST", "/api/apps/:id/rate", P.rateApp); add("POST", "/api/apps/:id/fav", P.favApp);
for (const m of ["GET", "PUT", "DELETE"]) add(m, "/api/apps/:id/kv/:key", P.kv);
add("GET", "/run/:id", P.runApp, true); add("POST", "/api/apps/:id/preview", P.previewTicket);
add("GET", "/api/admin/overview", D.overview); add("GET", "/api/admin/reports", D.reports); add("POST", "/api/admin/reports/:id", D.actReport);
add("GET", "/api/admin/apps", D.pendingApps); add("POST", "/api/admin/apps/:id/:action", D.actApp); add("GET", "/api/admin/users", D.users); add("POST", "/api/admin/users/:username/:action", D.actUser);
add("GET", "/api/health", async () => json({ ok: true, time: Date.now() }), true);
// followers/following lists
add("GET", "/api/users/:username/followers", (c) => S.followList({ ...c, params: { ...c.params, kind: "followers" } }));
add("GET", "/api/users/:username/following", (c) => S.followList({ ...c, params: { ...c.params, kind: "following" } }));

let ready;
const ensureSchema = (env) => (ready ??= (async () => {
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  const v = await env.DB.prepare("SELECT v FROM meta WHERE k='schema'").first();
  if (!v || v.v !== SCHEMA_VERSION) {
    for (const m of MIGRATIONS) { try { await env.DB.prepare(m).run(); } catch (e) { if (!/duplicate column/i.test(String(e?.message))) throw e; } }
    await env.DB.prepare("INSERT INTO meta(k,v) VALUES('schema',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(SCHEMA_VERSION).run();
  }
  await P.seed(env);
})().catch((e) => { ready = undefined; throw e; }));
const page = (env, body, type) => {
  const l = links(env), o = (u) => { try { return new URL(u).origin; } catch { return ""; } };
  return new Response(body, { headers: { "content-type": type, "cache-control": type.startsWith("text/html") ? "no-cache" : "public, max-age=300", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer",
    "content-security-policy": `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-src 'self' ${o(l.brokipedia)} ${o(l.brok)}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'`,
    "permissions-policy": "camera=(self), microphone=(self), geolocation=(self)" } });
};
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (!url.pathname.startsWith("/api/") && !url.pathname.startsWith("/run/")) {
        if (url.pathname === "/app.js") return page(env, ASSETS.js, "text/javascript; charset=utf-8");
        if (url.pathname === "/app.css") return page(env, ASSETS.css, "text/css; charset=utf-8");
        if (url.pathname === "/favicon.svg") return page(env, ASSETS.icon, "image/svg+xml");
        return page(env, ASSETS.html, "text/html; charset=utf-8");
      }
      await ensureSchema(env);
      const user = await A.authenticate(env, req, url);
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = r.re.exec(url.pathname); if (!m) continue;
        if (!r.pub && !user) return json({ error: "ابتدا وارد حساب خود شوید" }, 401);
        return await r.fn({ env, req, url, user, params: m.groups || {}, wait: (p) => ctx.waitUntil(Promise.resolve(p).catch((e) => console.error("bg", e?.message))) });
      }
      return json({ error: "مسیر پیدا نشد" }, 404);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error("unhandled", e?.stack || e);
      return json({ error: "خطای داخلی سرور" }, 500);
    }
  },
};
