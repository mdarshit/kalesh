// The old Game Lab site at games.mdarshit.dev installed a service worker that answers every page from its own cache.
// Browsers keep checking this address for a newer worker; this one replaces it, deletes its caches, removes itself
// and reloads open tabs, so returning visitors get this app from the network. Keep it served for some months
// (until about mid-2027). This app does not use a service worker of its own.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const tab of await self.clients.matchAll({ type: 'window' })) tab.navigate(tab.url);
  })());
});
