// Service worker: makes the game installable as an app and keeps a copy of it for fast starts.
// The page itself is always fetched fresh first (network-first), so a new deploy reaches
// installed players on their next start; the saved copy is only used when the network fails.
// API calls, sign-in and everything on other hosts go straight to the network (except fonts).
const CACHE = 'pythonborne-v3';
// the game's scripts in /assets/ have a content hash in their name, so a saved copy never goes stale
const ASSETS = 'pythonborne-assets';
const ASSETS_KEEP = 60; // about a dozen deploys' worth; older files are dropped
const SHELL = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/favicon-32.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== ASSETS).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // a page (the game at /, the Study Quest tracker at /tracker/): network first, its own saved copy if offline.
  // Each page is saved under its own key, so opening the tracker never replaces the saved game.
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    const key = url.pathname.startsWith('/tracker') ? '/tracker/' : '/';
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
          return res;
        })
        .catch(() => caches.match(key).then(r => r || Response.error())),
    );
    return;
  }

  // the game's own scripts (hashed names): saved copy first, else fetch and save it; trim the oldest
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(ASSETS).then(cache => cache.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) {
          event.waitUntil(cache.put(req, res.clone())
            .then(() => cache.keys())
            .then(keys => Promise.all(keys.slice(0, Math.max(0, keys.length - ASSETS_KEEP)).map(k => cache.delete(k)))));
        }
        return res;
      }))),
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

// Study Quest review reminders (sent by the server's reminder job; see server/app/routers/reminders.py)
self.addEventListener('push', event => {
  let msg = { title: 'Study Quest', body: 'A topic is ready for review.', url: '/tracker/' };
  try { msg = { ...msg, ...event.data.json() }; } catch { /* plain or empty push */ }
  event.waitUntil(self.registration.showNotification(msg.title, {
    body: msg.body, icon: '/icons/icon-192.png', badge: '/icons/favicon-32.png', tag: 'study-review', data: { url: msg.url },
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/tracker/', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(url));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
});
