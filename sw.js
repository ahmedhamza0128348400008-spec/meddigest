/* الديجست الطبي — service worker
 *
 * الفكرة:
 *   - ملفات JSON (index.json و specialties.json وملفات الأيام): الشبكة الأول، ولو مفيش نت يقرا من الكاش.
 *     يعني أي يوم جديد بيظهر على طول، ومش بنعرض بيانات قديمة والنت شغال.
 *   - الملفات الثابتة (HTML و CSS و JS والأيقونات): الكاش الأول، عشان الصفحة تفتح على طول وبدون نت.
 *
 * لو غيّرت style.css أو app.js أو specialty.js أو أي HTML:
 *   زوّد CACHE_VERSION هنا، وزوّد ?v= في ملفات HTML (دلوقتي v=13).
 *   كده الكاش القديم بيتمسح والجديد بيتحمّل. ملفات الأيام مش محتاجة أي حاجة.
 */
const CACHE_VERSION = 'v13';
const CACHE = 'meddigest-' + CACHE_VERSION;
const CACHE_PREFIX = 'meddigest-';

/* الملفات اللي بتتحفظ أول مرة (بدون ?v=، والمطابقة بتتجاهل الـ query) */
const SHELL = [

  './',
  'index.html',
  'specialty.html',
  'journals.html',
  'journal/annals-of-thoracic-surgery.html',
  'journal/jbjs.html',
  'style.css',
  'shared.js',
  'app.js',
  'specialty.js',
  'counter.js',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'digests/index.json',
  'digests/specialties.json',
  'specialty/cardiac.html',
  'specialty/ortho.html',
  'specialty/neurosurgery.html',
  'specialty/general-surgery.html',
  'specialty/internal-medicine.html',
  'specialty/pediatrics.html',
  'specialty/obgyn.html',
  'specialty/urology.html',
  'specialty/psychiatry.html'
];

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

/* عدّاد الزيارات: طلباته بتخرج للشبكة على طول، مش بتتحفظ في الكاش ومش بتتقري منه */
const COUNTER_HOST = 'abacus.jasoncameron.dev';

function canonical(url) {
  const u = new URL(url);
  return u.origin + u.pathname;
}

function isData(url) {
  return url.origin === self.location.origin &&
    url.pathname.indexOf('/digests/') !== -1 &&
    /\.json$/.test(url.pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async (url) => {
      try { await cache.add(new Request(url, { cache: 'reload' })); } catch (e) { /* one miss must not stop the install */ }
    }));
    /* كمان كل ملفات الأيام اللي في الفهرس، عشان أول فتحة من غير نت تبقى كاملة */
    try {
      const res = await fetch(new Request('digests/index.json', { cache: 'reload' }));
      if (res.ok) {
        const idx = await res.json();
        await Promise.all((idx.days || []).map(async (iso) => {
          try { await cache.add(new Request('digests/' + iso + '.json', { cache: 'reload' })); } catch (e) {}
        }));
      }
    } catch (e) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => {
      if (k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE) return caches.delete(k);
    }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  /* فحص وجود صفحة القسم (HEAD): نرد من الكاش لو الصفحة محفوظة */
  if (req.method === 'HEAD') {
    if (url.origin !== self.location.origin) return;
    event.respondWith((async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return new Response('', { status: 200, statusText: 'OK' });
      try { return await fetch(req); } catch (e) { return new Response('', { status: 404 }); }
    })());
    return;
  }

  if (req.method !== 'GET') return;

  /* العدّاد: لا كاش ولا تدخّل — الطلب بيروح للخدمة زي ما هو */
  if (url.hostname === COUNTER_HOST) return;

  if (isData(url)) {
    event.respondWith(networkFirst(req));
    return;
  }
  if (url.origin === self.location.origin || FONT_HOSTS.indexOf(url.hostname) !== -1) {
    event.respondWith(cacheFirst(req));
  }
});

async function networkFirst(req) {
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res && res.ok) {
      const cache = await caches.open(CACHE);
      cache.put(canonical(req.url), res.clone());
    }
    return res;
  } catch (e) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    return new Response(JSON.stringify({ offline: true }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && (res.ok || res.type === 'opaque')) {
      const cache = await caches.open(CACHE);
      cache.put(canonical(req.url), res.clone());
    }
    return res;
  } catch (e) {
    if (req.mode === 'navigate') {
      const shell = await caches.match('index.html', { ignoreSearch: true });
      if (shell) return shell;
    }
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}
