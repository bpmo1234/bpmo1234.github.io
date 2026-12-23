const CACHE_NAME = 'elnino-offline-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './styles.css',
  './project-logo.png',
  './elfldr.elf',
  './payloads/pldmgr_v0.6.6.elf',
  './src/main.js',
  './src/core.js',
  './src/userland.js',
  './src/firmware/supported.js',
  './src/firmware/impl.js',
  './src/firmware/offsets/14.00.js',
  './src/firmware/offsets/14.10.js',
  './src/firmware/offsets/14.20.js',
  './src/firmware/offsets/14.22.js',
  './src/firmware/offsets/14.23.js',
  './src/firmware/calibration/14.00.js',
  './src/firmware/calibration/14.10.js',
  './src/firmware/calibration/14.20.js',
  './src/firmware/calibration/14.22.js',
  './src/firmware/calibration/14.23.js',
  './src/native/boot.fast.js',
  './src/native/boot.original.js',
  './src/native/boot.js',
  './src/native/rop.js',
  './src/native/call.js',
  './src/native/arena.js',
  './src/webkit/arw.js',
  './src/webkit/fontranges-entry.js',
  './src/poc/payload.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_URLS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key.startsWith('elnino-offline-') && key !== CACHE_NAME;
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(event.request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;

        return fetch(event.request).then(function (response) {
          if (response.ok) {
            cache.put(event.request, response.clone());
          }
          return response;
        }).catch(function () {
          if (event.request.mode === 'navigate') {
            return cache.match('./index.html');
          }
          return Response.error();
        });
      });
    })
  );
});
