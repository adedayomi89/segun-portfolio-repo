/* Service worker (browser version of the site only; the Windows/Android apps bundle the files instead).
   - Pages, scripts, styles and content: network first (always the newest when online), saved copy when offline.
   - Images and fonts: saved after the first view, so they load instantly and offline.
   - /admin and every other website's requests are never touched. */
const V = "v5.1";
const CORE = "so-core-" + V, MEDIA = "so-media-" + V;
const PRECACHE = ["./", "index.html", "css/style.css", "js/store.js", "js/render.js", "js/main.js", "content/content.js", "config.js", "site.webmanifest", "assets/favicon.svg", "assets/icon-192.png", "assets/apple-touch-icon.png", "assets/portrait.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CORE).then(c => Promise.all(PRECACHE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (![CORE, MEDIA].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

const timeout = (ms, p) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("timeout")), ms); p.then(v => { clearTimeout(t); res(v); }, er => { clearTimeout(t); rej(er); }); });
async function networkFirst(req, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await timeout(4500, fetch(req));
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true })) || (fallbackUrl && await cache.match(fallbackUrl)) || Response.error();
  }
}
async function cacheFirst(req, cacheName, max) {
  const cache = await caches.open(cacheName), hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === "opaque")) { cache.put(req, res.clone()); trim(cacheName, max); }
  return res;
}
async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName), hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
async function trim(name, max) { const c = await caches.open(name), keys = await c.keys(); if (keys.length > max) await c.delete(keys[0]); }

self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.includes("/admin/") || u.pathname.includes("/.well-known/") || u.pathname.endsWith("/sw.js")) return;
    if (req.mode === "navigate") return e.respondWith(networkFirst(req, CORE, "index.html"));
    if (/\.(js|css|json|webmanifest|html)$/.test(u.pathname) || u.pathname.endsWith("/")) return e.respondWith(networkFirst(req, CORE));
    return e.respondWith(staleWhileRevalidate(req, MEDIA));
  }
  if (u.hostname === "fonts.googleapis.com") return e.respondWith(staleWhileRevalidate(req, MEDIA));
  if (u.hostname === "fonts.gstatic.com" || u.pathname.includes("/storage/v1/object/public/")) return e.respondWith(cacheFirst(req, MEDIA, 160));
});
