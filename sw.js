const CACHE = 'kaartverkenner-v40';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-180.png',
  'https://cdn.jsdelivr.net/npm/ol@10.6.1/ol.css',
  'https://cdn.jsdelivr.net/npm/ol@10.6.1/dist/ol.js',
  'https://cdn.jsdelivr.net/npm/proj4@2.11.0/dist/proj4.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isMinuut = url.hostname === 'tileserver.huc.knaw.nl';
  const isTile = isMinuut || /tile\.openstreetmap\.org|tiles\.arcgis\.com|service\.pdok\.nl/.test(url.hostname);
  if (isTile) {
    // Tegels: eerst cache (offline hergebruik van bekeken gebied), anders netwerk en bewaren.
    e.respondWith(caches.open(CACHE + '-tiles').then(async cache => {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  // App-shell en CDN: cache-first, netwerk als terugval. WMTS-capabilities: netwerk eerst.
  if (url.pathname.includes('WMTSCapabilities')) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
