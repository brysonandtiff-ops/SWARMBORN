'use strict';
const PREFIX = 'swarmborn-pwa:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v3-scorpion-combat';
const CORE = [
  './index.html', './manifest.webmanifest', './register.js', './fonts.css',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable.png',
  './vendor/three.min.js',
  './fonts/ChakraPetch-Medium.ttf', './fonts/ChakraPetch-SemiBold.ttf', './fonts/ChakraPetch-Bold.ttf',
  './fonts/Barlow-Regular.ttf', './fonts/Barlow-Medium.ttf', './fonts/Barlow-SemiBold.ttf', './fonts/Barlow-Bold.ttf'
];
const url = path => new URL(path, self.registration.scope).href;
const assets = new Set(CORE.map(url));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(path => new Request(url(path), { cache: 'reload' })));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const target = new URL(req.url);
  if (target.origin !== new URL(self.registration.scope).origin) return;
  let key = req.url;
  if (req.mode === 'navigate' && (target.pathname === new URL('./', self.registration.scope).pathname || target.pathname === new URL('./index.html', self.registration.scope).pathname)) key = url('./index.html');
  if (!assets.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    return cached || fetch(req);
  })());
});
