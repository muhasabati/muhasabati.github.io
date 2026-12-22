/* Service Worker لموقع مُحَاسَبَتِي الرسمي — تحديث فوري للكود (HTML/CSS/JS) وتخزين سريع للأصول */
const CACHE_NAME = 'muhasabati-web-v1.4.4-pwa41';
const STATIC_ASSETS = [
  './',
  './index.html',
  './mobile.html',
  './privacy.html',
  './manifest.webmanifest',
  './css/styles.min.css?v=40',
  './css/mobile.min.css?v=40',
  './js/app.min.js?v=40',
  './js/mobile-app.min.js?v=40',
  './js/i18n.js?v=18',
  './js/theme.js?v=18',
  './js/main.js?v=18',
  './assets/screenshots/thumbs/01-dashboard-top-light.webp',
  './assets/logo.webp',
  './assets/qr-download.svg',
  './assets/fonts/alexandria.woff2',
  './assets/fonts/jameel_noori_kasheeda.woff2',
  './assets/fonts/uthmani_quran.woff2',
  './assets/screenshots/01-dashboard-top-light.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // عدم التدخل في API الدعم الفني أو GitHub API أو الموارد الخارجية الديناميكية
  if (url.origin !== self.location.origin || url.pathname.endsWith('/releases.json')) {
    return;
  }

  // استراتيجية Network-first لصفحات HTML وملفات CSS/JS لضمان تطابق الكود مع الواجهة فوراً بعد أي تحديث
  if (req.mode === 'navigate' || /\.(?:html|css|js)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first مع تحديث خلفي للأصول الثابتة (CSS/JS/Fonts/Images)
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
