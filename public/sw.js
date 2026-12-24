const CACHE_NAME = 'ilmialfaridzi-portfolio-v47';
const PRECACHE_URLS = ['/', '/cv/', '/en/', '/karya/', '/publikasi/', '/admin/', '/teak.svg', '/manifest.webmanifest', '/favicon.svg', '/icon-512.png', '/og-image.png', '/sw-register.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async cache=>{
        // Keep the previous worker if essential reading routes fail to download.
        await cache.addAll(PRECACHE_URLS)
        const paths=new Set()
        for(const page of ['/cv/','/karya/','/en/','/publikasi/']){
          const html=await (await cache.match(page)).text()
          for(const m of html.matchAll(/(?:src|href)="(\/_astro\/[\w.-]+\.(?:js|css|woff2))"/g))paths.add(m[1])
          for(const m of html.matchAll(/href="(\/(?:karya|publikasi)\/[\w-]+\/)"/g))paths.add(m[1])
        }
        // Prioritize reading and avoid forcing the 3D bundle onto CV-only visits.
        await Promise.allSettled([...paths].map(path=>cache.add(path)))
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('ilmialfaridzi-portfolio-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if(request.method!=='GET'||request.headers.has('range'))return

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__admin-save')) return;

  // Hashed static bundles: cache-first for instant repeat loads
  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(request, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Pages, manifest & media: network-first with offline cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if(res.ok&&res.type==='basic'&&!res.redirected&&!url.search){
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.open(CACHE_NAME).then(async cache => {
        const hit = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
        if (hit) return hit;
        if(request.mode!=='navigate')return Response.error()
        if(url.pathname.startsWith('/karya/'))return cache.match('/karya/')
        if(url.pathname.startsWith('/publikasi/'))return cache.match('/publikasi/')
        return (await cache.match('/cv/')) || Response.error();
      }))
  );
});
