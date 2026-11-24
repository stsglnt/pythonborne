// Service worker: makes the game installable as an app and keeps a copy of it for fast starts.
// The page itself is always fetched fresh first (network-first), so a new deploy reaches
// installed players on their next start; the saved copy is only used when the network fails.
// API calls, sign-in and everything on other hosts go straight to the network (except fonts).
const CACHE = 'pythonborne-v1';
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // the game page: network first, saved copy if offline
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/', copy)); }
          return res;
        })
        .catch(() => caches.match('/').then(r => r || Response.error())),
    );
    return;
  }

  // icons and manifest: saved copy, refreshed in the background
  // fonts: same, so text looks right even on a bad connection
  if ((url.origin === self.location.origin && url.pathname !== '/sw.js') || FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(CACHE).then(cache => cache.match(req).then(hit => {
        const fresh = fetch(req).then(res => {
          if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
          return res;
        });
        if (hit) { event.waitUntil(fresh.catch(() => {})); return hit; }
        return fresh;
      })),
    );
  }
});
