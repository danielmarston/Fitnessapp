// Offline cache for the app shell, plus a daily test-day nudge where the browser supports periodic sync (Android Chrome).
const CACHE = 'testprep-shell-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('testprep-shell-') && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Same-origin pages: network first so updates arrive, cache when offline.
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // Fonts: cache first.
  if (url.host.includes('fonts.g')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    })));
  }
});

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monday = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); };

async function dailyCheck() {
  const c = await caches.open('testprep-state');
  const r = await c.match('/state.json');
  if (!r) return;
  const s = await r.json();
  const now = new Date();
  if (now.getDay() !== Number(s.testDay)) return;
  if ((s.testWeeks || []).includes(monday(now))) return;
  const last = await c.match('/notified.txt');
  if (last && (await last.text()) === ymd(now)) return;
  await c.put('/notified.txt', new Response(ymd(now)));
  await self.registration.showNotification('Weekly test day', {
    body: 'Your weekly test is due. Beep test last.', icon: 'icon-192.png', tag: 'weekly'
  });
}

self.addEventListener('periodicsync', e => {
  if (e.tag === 'testprep-daily') e.waitUntil(dailyCheck());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow('./#today')));
});
