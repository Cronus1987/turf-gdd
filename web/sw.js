// Turf Pilot service worker: offline app shell and push notifications.
const VERSION = 'tp-46';
const SHELL = ['./', 'manifest.webmanifest', 'css/app.css', 'vendor/supabase.js', 'vendor/preact-htm.mjs',
  'js/app.js', 'js/ui.js', 'js/icons.js', 'js/charts.js', 'js/engine.js', 'js/records.js', 'js/store.js', 'js/sync.js', 'js/push.js',
  'js/webpush.js', 'js/home.js', 'js/trends.js', 'js/logs.js', 'js/dialogs.js', 'js/settings.js', 'js/config.js', 'js/importer.js', 'js/library.js', 'js/geo.js', 'js/report.js', 'js/reportui.js', 'js/alerts.js', 'js/csv.js', 'js/planner.js', 'js/planinput.js', 'js/work.js', 'js/disease.js', 'js/stock.js', 'js/clippings.js', 'js/clipui.js', 'js/irrigation.js', 'js/today.js', 'js/todaycard.js', 'js/setup.js', 'js/setupplan.js', 'js/logview.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// App files: network first (so updates show straight away). The saved copy when offline, when the server has a fault, or
// when nothing has come after a few seconds. Other sites: untouched.
const PATIENCE = 4000;
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined));
  const net = fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; }
    return r.status >= 500 ? saved().then(s => s || r) : r;
  });
  net.catch(() => {});
  const slow = new Promise(res => { setTimeout(res, PATIENCE); }).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(err => saved().then(r => { if (r) return r; throw err; })));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Turf Pilot', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Turf Pilot', {
    body: d.body || '', tag: d.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: './' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
