// Replaces the game's service worker at the old address (mwest2020.github.io/bazibo/): a browser
// that installed Bazibo there would otherwise keep serving the old game from its cache forever.
// It takes over, deletes Bazibo's caches (their names start with "bubbels"; other projects on
// this origin keep theirs), unregisters itself and reloads the open pages, which then get the
// page that sends them on to https://bazibo.nl (go.js). No fetch handler: everything is network.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  const done = caches
    .keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bubbels')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister());
  event.waitUntil(done);
  // the reload after activate has settled: a navigation never waits on this worker
  done
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((clients) => clients.forEach((c) => c.navigate(c.url).catch(() => {})))
    .catch(() => {});
});
