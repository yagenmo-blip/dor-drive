/**
 * Service worker — makes the app installable and lets it open without internet.
 * Strategy: network first (so updates show up right away), cached copy as a fallback when offline.
 */
const CACHE = 'dordrive-v2';
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cacheable = url.origin === self.location.origin || CDN_HOSTS.includes(url.hostname);
  if (!cacheable) return;

  event.respondWith(
    // Same-origin files: always revalidate with the server (GitHub Pages lets browsers keep files 10 min),
    // so a new password or update is picked up right away.
    fetch(url.origin === self.location.origin ? new Request(req, { cache: 'no-cache' }) : req)
      .then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') return caches.match('./index.html') || caches.match('./');
        return Response.error();
      })
  );
});
