const files = ['./', 'index.html', 'styles.css', 'fx.css', 'wow.css', 'main.js', 'fx.js', 'wow.js', 'more.css', 'more.js', 'vendor/bootstrap.min.css', 'vendor/bootstrap-icons.min.css', 'vendor/fonts/archivo.woff2', 'vendor/fonts/bootstrap-icons.woff2', 'assets/icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open('lyrix-v1').then(c => c.addAll(files)).then(() => self.skipWaiting())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.url.includes('/downloads/') || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open('lyrix-v1').then(c => c.put(r, copy)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || Response.error())));
});
