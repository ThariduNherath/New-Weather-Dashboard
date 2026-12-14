const V = "wp-v3";
const STATIC = V + "-static", PAGES = V + "-pages", ASSETS = V + "-assets";
const KEEP = [STATIC, PAGES, ASSETS];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(PAGES).then((c) => c.add(new Request("/offline", { cache: "reload" }))).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

const put = (name, req, res) => {
  if (res && res.ok && res.type !== "opaque") { const copy = res.clone(); caches.open(name).then((c) => c.put(req, copy)); }
  return res;
};

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  const globe = url.hostname === "cdn.jsdelivr.net" && url.pathname.includes("three-globe");
  if (req.method !== "GET" || (url.origin !== location.origin && !globe)) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return;

  // pages: network first, then cached copy, then offline page
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((r) => put(PAGES, req, r)).catch(async () =>
        (await caches.match(req)) || (await caches.match("/")) || (await caches.match("/offline")) || Response.error())
    );
    return;
  }
  // hashed build files + globe textures: cache first
  if (globe || url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((r) => put(STATIC, req, r)).catch(() => Response.error()))
    );
    return;
  }
  // icons, images, fonts, manifest: stale while revalidate
  if (url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest" || /\.(png|jpe?g|svg|webp|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((r) => put(ASSETS, req, r)).catch(() => hit || Response.error());
        return hit || net;
      })
    );
  }
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => (cs.length ? cs[0].focus() : clients.openWindow("/"))));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "Weather Pro", {
    body: d.body || "", tag: d.tag || "rain", icon: "/icons/192", badge: "/icons/192", data: { url: d.url || "/" },
  }));
});