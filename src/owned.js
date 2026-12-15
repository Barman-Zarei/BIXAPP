// Returns the upload row if it belongs to the user (and optionally matches a MIME prefix).
export const saveOwned = async (env, uid, key, prefix = "") => {
  if (!/^[a-f0-9]{32}$/.test(String(key))) return null;
  const r = await env.DB.prepare("SELECT key,mime,name,size FROM uploads WHERE key=? AND user_id=?").bind(key, uid).first();
  return r && r.mime.startsWith(prefix) ? r : null;
};
