const CACHE_NAME = 'elnino-offline-v2';

const FALLBACK_PAYLOAD_URLS = [
  './payloads/pldmgr_v0.6.6.elf',
  './payloads/nexHEN-PS5.elf',
  './payloads/kstuff-14.00.elf'
];

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './styles.css',
  './project-logo.png',
  './elfldr.elf',
  './payloads/manifest.json',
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
      return cache.addAll(PRECACHE_URLS).then(function () {
        return fetch('./payloads/manifest.json', { cache: 'no-store' })
          .then(function (response) {
            if (!response.ok) throw new Error('Payload manifest request failed');
            return response.json();
          })
          .then(function (manifest) {
            if (!manifest || !Array.isArray(manifest.payloads)) {
              throw new Error('Invalid payload manifest');
            }

            const payloadUrls = manifest.payloads
              .filter(function (name) {
                return typeof name === 'string' &&
                  name.length > 0 &&
                  !name.includes('/') &&
                  !name.includes('\\') &&
                  name.indexOf('..') === -1;
              })
              .map(function (name) {
                return './payloads/' + name;
              });

            return cache.addAll(payloadUrls.length ? payloadUrls : FALLBACK_PAYLOAD_URLS);
          })
          .catch(function () {
            return cache.addAll(FALLBACK_PAYLOAD_URLS);
          });
      });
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
