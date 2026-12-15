// Offline cache for the app shell, plus a daily test-day nudge where the browser supports periodic sync (Android Chrome).
const CACHE = 'testprep-shell-v2';
// Exercise photos (Free Exercise DB, public domain), fetched after install so they work offline.
const IMGS = ["img/3_4_Sit-Up-0.jpg", "img/3_4_Sit-Up-1.jpg", "img/Bent_Over_Two-Dumbbell_Row-0.jpg", "img/Bent_Over_Two-Dumbbell_Row-1.jpg", "img/Chair_Squat-0.jpg", "img/Chair_Squat-1.jpg", "img/Dead_Bug-0.jpg", "img/Dead_Bug-1.jpg", "img/Farmers_Walk-0.jpg", "img/Farmers_Walk-1.jpg", "img/Flat_Bench_Lying_Leg_Raise-0.jpg", "img/Flat_Bench_Lying_Leg_Raise-1.jpg", "img/Hanging_Leg_Raise-0.jpg", "img/Hanging_Leg_Raise-1.jpg", "img/Incline_Push-Up-0.jpg", "img/Incline_Push-Up-1.jpg", "img/Incline_Push-Up_Close-Grip-0.jpg", "img/Incline_Push-Up_Close-Grip-1.jpg", "img/Jogging_Treadmill-0.jpg", "img/Jogging_Treadmill-1.jpg", "img/Kneeling_Hip_Flexor-0.jpg", "img/Kneeling_Hip_Flexor-1.jpg", "img/Lateral_Bound-0.jpg", "img/Lateral_Bound-1.jpg", "img/Plank-0.jpg", "img/Plank-1.jpg", "img/Power_Stairs-0.jpg", "img/Power_Stairs-1.jpg", "img/Pullups-0.jpg", "img/Pullups-1.jpg", "img/Pushups-0.jpg", "img/Pushups-1.jpg", "img/Seated_Dumbbell_Palms-Up_Wrist_Curl-0.jpg", "img/Seated_Dumbbell_Palms-Up_Wrist_Curl-1.jpg", "img/Seated_Floor_Hamstring_Stretch-0.jpg", "img/Seated_Floor_Hamstring_Stretch-1.jpg", "img/Shoulder_Press_-_With_Bands-0.jpg", "img/Shoulder_Press_-_With_Bands-1.jpg", "img/Single-Cone_Sprint_Drill-0.jpg", "img/Single-Cone_Sprint_Drill-1.jpg", "img/Sit-Up-0.jpg", "img/Sit-Up-1.jpg", "img/Standing_Olympic_Plate_Hand_Squeeze-0.jpg", "img/Standing_Olympic_Plate_Hand_Squeeze-1.jpg"];
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).then(() => { c.addAll(IMGS).catch(() => {}); })).then(() => self.skipWaiting()));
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
