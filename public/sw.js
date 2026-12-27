/* Service worker de El Tiempo.
 * Guarda la "cáscara" de la app (HTML, JS, CSS, fuentes e iconos) para que se
 * pueda abrir como aplicación instalada y arrancar sin conexión. Los datos
 * meteorológicos y los mapas siempre se piden a la red.
 */

const CACHE_PREFIX = 'el-tiempo-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const SCOPE = self.registration.scope;
const INDEX_URL = new URL('index.html', SCOPE).href;
const ROOT_URL = SCOPE;

const SHELL = [
  'manifest.webmanifest',
  'favicon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  // Los recursos de Vite (/assets/...) llevan un hash en el nombre: cache-first.
  if (url.pathname.includes('/assets/')) {
    event.respondWith(handleHashedAsset(request));
    return;
  }

  // Iconos, manifiesto y favicon: se sirven de caché y se refrescan en segundo plano.
  event.respondWith(staleWhileRevalidate(event));
});

async function precache() {
  const cache = await caches.open(CACHE_NAME);

  await Promise.allSettled(
    SHELL.map(async (path) => {
      const url = new URL(path, SCOPE).href;
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok) await cache.put(url, response);
    }),
  );

  try {
    const response = await fetch(INDEX_URL, { cache: 'reload' });
    if (!response.ok) return;
    const html = await response.text();
    const headers = { 'Content-Type': 'text/html; charset=utf-8' };
    await cache.put(INDEX_URL, new Response(html, { headers }));
    await cache.put(ROOT_URL, new Response(html, { headers }));

    // Recursos compilados (JS, CSS y fuentes) referenciados por index.html.
    const assets = new Set(
      [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((match) => new URL(match[1], SCOPE).href),
    );
    await Promise.allSettled([...assets].map((url) => cacheHashedAsset(cache, url)));
  } catch {
    // Sin conexión durante la instalación: se cacheará todo al navegar.
  }
}

async function cacheHashedAsset(cache, url) {
  const response = await fetch(url, { cache: 'reload' });
  if (!response.ok) return;
  await cache.put(url, response.clone());

  if (url.endsWith('.css')) {
    const css = await response.text();
    const nested = new Set(
      [...css.matchAll(/url\((['"]?)(\.\/[^'")]+)\1\)/g)].map((match) => new URL(match[2], url).href),
    );
    await Promise.allSettled(
      [...nested].map(async (nestedUrl) => {
        const nestedResponse = await fetch(nestedUrl, { cache: 'reload' });
        if (nestedResponse.ok) await cache.put(nestedUrl, nestedResponse);
      }),
    );
  }
}

async function handleNavigation(request) {
  const cache = await caches.open(CACHE_NAME);

  let response = null;
  try {
    response = await fetch(request);
    if (response.ok) {
      const forIndex = response.clone();
      const forRoot = response.clone();
      await Promise.allSettled([cache.put(INDEX_URL, forIndex), cache.put(ROOT_URL, forRoot)]);
      return response;
    }
  } catch {
    // Sin conexión: se intenta responder con la copia guardada.
  }

  // Si no hay red o el servidor falla, se abre la cáscara cacheada.
  const cached = (await cache.match(INDEX_URL, { ignoreVary: true })) || (await cache.match(ROOT_URL, { ignoreVary: true }));
  if (cached) return cached;
  return response || Response.error();
}

async function handleHashedAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  // ignoreVary: algunos servidores añaden "Vary: Origin" y los <script crossorigin>
  // envían Origin; sin esto la copia precacheada no coincidiría.
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // Sin espacio en caché: se devuelve la respuesta de la red igualmente.
    }
  }
  return response;
}

function staleWhileRevalidate(event) {
  const { request } = event;

  const networkUpdate = (async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })();

  // waitUntil se llama de forma síncrona para que el navegador no corte la actualización.
  event.waitUntil(networkUpdate.catch(() => undefined));

  return caches.match(request, { ignoreVary: true }).then((cached) => cached || networkUpdate.catch(() => Response.error()));
}
