// Keeps the shell on the phone, shows an offline page, and receives push notifications.
const CACHE = 'jb-1', SHELL = ['/offline', '/app.css', '/icons.svg', '/logo.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('/offline'))); return; }
  // Versioned files and fonts never change, so the saved copy is always right.
  if (u.searchParams.has('v') || u.pathname.startsWith('/fonts/')) e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request).catch(() => c.match(u.pathname)); if (r?.ok) { for (const k of await c.keys()) if (new URL(k.url).pathname === u.pathname) await c.delete(k); await c.put(e.request, r.clone()); } return r ?? Response.error(); }));
});
self.addEventListener('push', (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => { if (cs.some((c) => c.focused)) return; return self.registration.showNotification(d.title ?? '', { body: d.body, icon: '/icons/icon-192.png', badge: '/icons/badge.png', tag: d.tag, renotify: !!d.tag, data: { url: d.url ?? '/' } }); }));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); const url = new URL(e.notification.data.url, location.origin).href; e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => { const c = cs.find((x) => x.url === url) ?? cs[0]; return c ? c.focus().then((w) => (w.url === url ? w : w.navigate(url))) : self.clients.openWindow(url); })); });
