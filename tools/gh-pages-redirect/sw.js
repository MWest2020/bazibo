// Replaces the game's service worker at the old address (mwest2020.github.io/bazibo/): a browser
// that installed Bazibo there would otherwise keep serving the old game from its cache forever.
// It takes over, deletes Bazibo's caches (their names start with "bubbels"; other projects on
// this origin keep theirs), unregisters itself and reloads the open pages, which then get the
// page that sends them on to https://bazibo.nl (go.js). No fetch handler: everything is network,
// so the reloads never wait on this worker and may be started inside waitUntil (which keeps the
// worker alive until they are). Pure `reloadUrl` for tests/no-gh-pages.test.js.

/** The address that really reloads a page: a navigation to the same URL with a #fragment would only
 *  jump in the page. The fragment goes; a mail's #unlock= code moves to ?unlock= (as web/sw.js does). */
function reloadUrl(href) {
  const u = new URL(href);
  const code = /(?:^#|&)unlock=([^&]*)/.exec(u.hash);
  if (code && !u.searchParams.has('unlock')) u.searchParams.set('unlock', decodeURIComponent(code[1]));
  u.hash = '';
  return u.href;
}

if (typeof self === 'object' && typeof self.addEventListener === 'function') {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bubbels')).map((k) => caches.delete(k))))
        .then(() => self.registration.unregister())
        .then(() => self.clients.matchAll({ type: 'window' }))
        .then((clients) => clients.forEach((c) => c.navigate(reloadUrl(c.url)).catch(() => {})))
        .catch(() => {}),
    );
  });
}
