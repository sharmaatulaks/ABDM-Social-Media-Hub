/**
 * ABDM Social Media Hub — Service Worker (Network-First + Offline Cache)
 *
 * Strategy:
 *   - POST / non-GET requests (Admin Google Sheet sync writes): ALWAYS bypass SW.
 *   - Google Sheet API reads (script.google.com / script.googleusercontent.com): Network-First,
 *     cache last successful JSON response so offline / weak-signal devices still show posts.
 *   - Same-origin app shell (index.html, icons, manifest, data/social_posts.xlsx): Network-First,
 *     fall back to cached copy instantly if offline.
 */
const CACHE_NAME = 'abdm-social-hub-v13';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './abdm-logo.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return; // Never intercept Admin POST writes

  let url;
  try { url = new URL(req.url); } catch (_) { return; }

  const isSameOrigin = url.origin === self.location.origin;
  const isAppsScript = /script\.google(usercontent)?\.com$/i.test(url.hostname);
  if (!isSameOrigin && !isAppsScript) return;

  // Network-First: always fetch fresh data when online, cache response for offline use
  event.respondWith(
    fetch(req)
      .then(resp => {
        if (resp && resp.ok && (resp.type === 'basic' || resp.type === 'cors' || isAppsScript)) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(cache => {
            // Strip timestamp query param when caching Apps Script data so offline fallback matches!
            if (isAppsScript && url.searchParams.get('action') === 'data') {
              cache.put('./__cached_sheet_data__', clone).catch(() => {});
            } else {
              cache.put(req, clone).catch(() => {});
            }
          }).catch(() => {});
        }
        return resp;
      })
      .catch(() => {
        if (isAppsScript && url.searchParams.get('action') === 'data') {
          return caches.match('./__cached_sheet_data__').then(hit => hit || Response.error());
        }
        return caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
      })
  );
});
