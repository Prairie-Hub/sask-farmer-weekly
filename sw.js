const CACHE_NAME = 'baler-twine-cab-v6';

const PRECACHE_URLS = [
  '/styles.css',
  '/modern-prairie.css',
];

const NETWORK_FIRST_PATHS = new Set([]);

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
                try {
                  const p = new URL(req.url).pathname;
                  return p === '/' || p === '/index.html' || p.startsWith('/api/') || p.startsWith('/data/');
                } catch (_) {
                  return false;
                }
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

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        return cache.put(request, response.clone()).then(() => response).catch(() => response);
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    if (event && typeof event.waitUntil === 'function') {
      event.waitUntil(networkPromise);
    }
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

  // NEVER cache gated app shell, login, datasets, or /api/* responses (edge auth must stay authoritative)
  if (
    pathname === '/' ||
    pathname === '/index.html' ||
    pathname === '/login' ||
    pathname === '/login/' ||
    pathname === '/login.html' ||
    pathname.startsWith('/data/') ||
    pathname.startsWith('/api/')
  ) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          pathname.startsWith('/api/') || pathname.startsWith('/data/')
            ? JSON.stringify({
                ok: false,
                offline: true,
                error: 'Offline — live account data requires a connection.'
              })
            : 'Offline — please reconnect and sign in.',
          {
            status: 503,
            headers: {
              'Content-Type': pathname.startsWith('/api/') || pathname.startsWith('/data/')
                ? 'application/json; charset=utf-8'
                : 'text/plain; charset=utf-8',
              'Cache-Control': 'private, no-store'
            }
          }
        )
      )
    );
    return;
  }

  if (NETWORK_FIRST_PATHS.has(pathname)) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (CATALOG_JSON_RE.test(pathname) || STATIC_EXT_RE.test(pathname)) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
