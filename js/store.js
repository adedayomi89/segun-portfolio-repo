/* Shared by the public site and the admin: loads content, talks to Supabase when configured. */
window.SOStore = (() => {
  const cfg = window.SO_CONFIG || {};
  const URL_ = String(cfg.supabaseUrl || "").trim().replace(/\/(rest|auth|storage)\/v1.*$/i, "").replace(/\/+$/, "");
  const KEY = String(cfg.supabaseAnonKey || "").trim();
  const live = !!(URL_ && KEY);
  const BUCKET = cfg.bucket || "media";
  const me = document.currentScript && document.currentScript.src;
  const base = me ? me.replace(/js\/store\.js.*$/, "") : "";
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  function merge(def, rem) {
    if (Array.isArray(def) || Array.isArray(rem)) return rem === undefined || rem === null ? def : rem;
    if (def && typeof def === "object") {
      const out = { ...def };
      if (rem && typeof rem === "object") for (const k of Object.keys(rem)) out[k] = merge(def[k], rem[k]);
      return out;
    }
    return rem === undefined || rem === null ? def : rem;
  }

  async function defaults() {
    if (!window.SO_DEFAULT) throw new Error("content/content.js missing");
    return JSON.parse(JSON.stringify(window.SO_DEFAULT));
  }

  /* ----- Supabase REST ----- */
  const hdr = (token, extra) => ({ apikey: KEY, ...(token ? { Authorization: "Bearer " + token } : {}), ...(extra || {}) });

  async function remoteRow(id, token) {
    const r = await fetch(`${URL_}/rest/v1/site_content?id=eq.${encodeURIComponent(id)}&select=data,updated_at`, { headers: hdr(token), cache: "no-store" });
    if (!r.ok) throw new Error("read " + r.status);
    const rows = await r.json();
    return rows[0] || null;
  }

  /* Published content = what visitors see */
  async function loadPublished() {
    const def = await defaults();
    if (!live) return { data: def, source: "file", def };
    try {
      const row = await remoteRow("main");
      if (row && row.data && Object.keys(row.data).length) return { data: merge(def, row.data), source: "live", def, updated: row.updated_at };
    } catch (e) { console.warn("Live content unavailable, using shipped content.json", e); }
    return { data: def, source: "file", def };
  }

  /* ----- Auth ----- */
  const SKEY = "so-sb-session";
  function session() { try { return JSON.parse(ls.get(SKEY) || "null"); } catch (e) { return null; } }
  function saveSession(j) {
    const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600) - 30, email: (j.user && j.user.email) || (session() || {}).email };
    ls.set(SKEY, JSON.stringify(s)); return s;
  }
  async function login(email, password) {
    let r;
    try { r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, { method: "POST", headers: hdr(null, { "Content-Type": "application/json" }), body: JSON.stringify({ email, password }) }); }
    catch (e) { throw new Error(`Can't reach Supabase at "${URL_}". Check supabaseUrl in config.js (it should look like https://abcdefgh.supabase.co), that the project isn't paused, and that no ad-blocker or shield is blocking supabase.co.`); }
    const j = await r.json();
    if (!r.ok) throw new Error(j.error_description || j.msg || "Login failed");
    return saveSession(j);
  }
  async function token() {
    let s = session(); if (!s) return null;
    if (Date.now() / 1000 < s.expires_at) return s.access_token;
    const r = await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: hdr(null, { "Content-Type": "application/json" }), body: JSON.stringify({ refresh_token: s.refresh_token }) });
    if (!r.ok) { ls.del(SKEY); return null; }
    return saveSession(await r.json()).access_token;
  }
  function logout() { ls.del(SKEY); }

  /* ----- Writes (admin only; row-level security enforces it server-side) ----- */
  async function upsert(id, data, tk) {
    const r = await fetch(`${URL_}/rest/v1/site_content?on_conflict=id`, {
      method: "POST", headers: hdr(tk, { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify({ id, data, updated_at: new Date().toISOString() })
    });
    if (!r.ok) throw new Error("Save failed (" + r.status + "). " + (await r.text()).slice(0, 160));
  }
  async function publish(data) {
    const tk = await token(); if (!tk) throw new Error("Session expired. Please sign in again.");
    try { const cur = await remoteRow("main", tk); if (cur && cur.data) await upsert("prev", cur.data, tk); } catch (e) { /* first publish: nothing to back up */ }
    await upsert("main", data, tk);
  }
  async function loadPrev() { const tk = await token(); const row = await remoteRow("prev", tk); return row && row.data; }
  async function upload(blob, path) {
    const tk = await token(); if (!tk) throw new Error("Session expired. Please sign in again.");
    const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: hdr(tk, { "Content-Type": blob.type || "application/octet-stream", "x-upsert": "true", "cache-control": "31536000" }), body: blob });
    if (!r.ok) throw new Error("Upload failed (" + r.status + "). " + (await r.text()).slice(0, 160));
    return `${URL_}/storage/v1/object/public/${BUCKET}/${path}`;
  }

  /* ----- Visitor analytics (anonymous; needs supabase/upgrade.sql) ----- */
  async function track(rows) {
    if (!live || !rows.length) return;
    try { await fetch(`${URL_}/rest/v1/site_events`, { method: "POST", keepalive: true, headers: hdr(null, { "Content-Type": "application/json", Prefer: "return=minimal" }), body: JSON.stringify(rows) }); } catch (e) { /* analytics must never break the site */ }
  }
  async function events(days) {
    const tk = await token(); if (!tk) throw new Error("Session expired. Please sign in again.");
    const since = new Date(Date.now() - days * 864e5).toISOString(), out = [];
    for (let page = 0; page < 8; page++) {
      const r = await fetch(`${URL_}/rest/v1/site_events?select=created_at,type,label,ref,device,sid&created_at=gte.${encodeURIComponent(since)}&order=created_at.desc&limit=1000&offset=${page * 1000}`, { headers: hdr(tk), cache: "no-store" });
      if (r.status === 404 || r.status === 400) throw new Error("NO_TABLE");
      if (!r.ok) throw new Error("Could not read stats (" + r.status + ")");
      const rows = await r.json(); out.push(...rows); if (rows.length < 1000) break;
    }
    return out;
  }
  /* ----- Media library ----- */
  const publicUrl = name => `${URL_}/storage/v1/object/public/${BUCKET}/uploads/${name}`;
  async function listMedia() {
    const tk = await token(); if (!tk) throw new Error("Session expired. Please sign in again.");
    const r = await fetch(`${URL_}/storage/v1/object/list/${BUCKET}`, { method: "POST", headers: hdr(tk, { "Content-Type": "application/json" }), body: JSON.stringify({ prefix: "uploads", limit: 300, offset: 0, sortBy: { column: "created_at", order: "desc" } }) });
    if (!r.ok) throw new Error("Couldn't load the library (" + r.status + ")");
    return (await r.json()).filter(o => o && o.name && o.metadata).map(o => ({ name: o.name, size: o.metadata.size, created: o.created_at, url: publicUrl(o.name) }));
  }
  async function removeMedia(name) {
    const tk = await token(); if (!tk) throw new Error("Session expired. Please sign in again.");
    const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/uploads/${encodeURIComponent(name)}`, { method: "DELETE", headers: hdr(tk) });
    if (!r.ok) throw new Error("Couldn't delete (" + r.status + ")");
  }
  const hasAdmin = () => !!session();

  return { live, base, merge, defaults, loadPublished, login, logout, session, token, publish, loadPrev, upload, ls, track, events, listMedia, removeMedia, hasAdmin, publicUrl };
})();
