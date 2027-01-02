const CACHE_NAME = 'baler-twine-cab-v2';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/styles.css',
  '/modern-prairie.css',
  '/app.js',
  '/modern-prairie.js',
  '/lib/economics.js',
  '/assets/js/crop_units.js',
  '/assets/js/equipment_npv.js',
  '/assets/js/cab_pwa.js',
  '/data/weekly-issue.json',
  '/data/sk_recropping_restrictions.json'
];

const NETWORK_FIRST_PATHS = new Set([
  '/',
  '/index.html',
  '/data/weekly-issue.json',
  '/data/editions.json'
]);

const STATIC_EXT_RE = /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|ico|woff2?)$/i;
const CATALOG_JSON_RE = /^\/data\/(?:sk_|saskseed_)[^/]+\.json$/i;

function isCacheableResponse(response) {
  if (!response || !response.ok || response.type !== 'basic') return false;
  const cc = String(response.headers.get('Cache-Control') || '').toLowerCase();
  if (cc.includes('no-store') || cc.includes('private')) return false;
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('baler-twine-cab-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'CLEAR_USER_CACHES') {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        cache.keys().then((requests) =>
          Promise.all(
            requests
              .filter((req) => {
                try { return new URL(req.url).pathname.startsWith('/api/'); } catch (_) { return false; }
              })
              .map((req) => cache.delete(req))
          )
        )
      ).catch(() => {})
    );
  }
});

async function networkFirst(request, offlineResponseFactory) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (_) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (typeof offlineResponseFactory === 'function') {
      return offlineResponseFactory();
    }
    throw _;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) return networkResponse;

  return new Response('', { status: 504, statusText: 'Gateway Timeout' });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request || request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  const pathname = url.pathname;

  // NEVER cache authenticated or dynamic /api/* responses in Cache Storage (PIPEDA Safeguards)
  if (pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({
            ok: false,
            offline: true,
            error: 'Offline — live account data requires a connection.'
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
          }
        )
      )
    );
    return;
  }

  // Core HTML shell & live weekly edition JSON: network-first
  if (NETWORK_FIRST_PATHS.has(pathname)) {
    event.respondWith(
      networkFirst(request, async () => {
        if (pathname === '/' || pathname === '/index.html') {
          const cache = await caches.open(CACHE_NAME);
          const shell = (await cache.match('/index.html')) || (await cache.match('/'));
          if (shell) return shell;
        }
        return new Response('Offline', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

  // Static assets & catalog JSONs: stale-while-revalidate
  if (STATIC_EXT_RE.test(pathname) || CATALOG_JSON_RE.test(pathname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
