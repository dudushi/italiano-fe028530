/* Offline support: app shell cached on install, daily packs network-first (last 7 kept). */
const SHELL = 'mvi-shell-v6', PACKS = 'mvi-packs';
const FILES = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))); // skip the browser's HTTP cache
    // Also grab today's pack so the very first offline open works
    try {
      const idx = await fetch('packs/index.json', {cache: 'no-cache'});
      const p = await caches.open(PACKS); await p.put('packs/index.json', idx.clone());
      const {latest} = await idx.json();
      if (latest) await p.add(`packs/${latest}.json`);
    } catch (err) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== SHELL && k !== PACKS) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trimPacks(c) {
  const ks = (await c.keys()).filter(r => /\d{4}-\d\d-\d\d\.json$/.test(r.url)).sort((a, b) => a.url < b.url ? 1 : -1);
  for (const r of ks.slice(7)) await c.delete(r);
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/packs/')) {
    // Network first, so a new pack shows up as soon as there's signal
    e.respondWith((async () => {
      const c = await caches.open(PACKS), key = u.pathname.slice(u.pathname.indexOf('packs/'));
      try {
        const r = await fetch(e.request, {cache: 'no-cache'});
        if (r.ok) { await c.put(key, r.clone()); trimPacks(c); }
        return r;
      } catch (err) {
        return (await c.match(key)) || new Response('{}', {status: 503, headers: {'Content-Type': 'application/json'}});
      }
    })());
    return;
  }
  // App shell: cache first, refresh in the background
  e.respondWith((async () => {
    const c = await caches.open(SHELL), hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
  })());
});
