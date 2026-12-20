/* Honey의 바둑공부 - 오프라인 캐시 */
var CACHE = 'baduk-v1.00-r3';
var FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './tf.min.js', './tf-backend-wasm.min.js', './tfjs-backend-wasm.wasm', './tfjs-backend-wasm-simd.wasm',
  './tfjs-backend-wasm-threaded-simd.wasm', './katanet.min.js', './honey-net.bin.gz'
  , './honey-app.json'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('baduk-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  var name = url.pathname.split('/').pop();
  if (e.request.mode === 'navigate' || name === '' || name === 'index.html' || name === 'honey-app.json') {
    // 앱 본체는 새 버전을 먼저 확인하고, 안 되면(오프라인) 저장본 사용
    e.respondWith(Promise.race([
      fetch(e.request, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
        return res;
      }),
      new Promise(function (_, rej) { setTimeout(rej, 4000); })
    ]).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    });
  }));
});
