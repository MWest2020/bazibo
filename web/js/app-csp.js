// The app's own Content-Security-Policy. index.html allows one address outside the origin
// (connect-src https://api.westerweel.work/bazibo/activate: the one activation call of an unlock code,
// unlock-code.js). The Android and iOS apps ship the same index.html, so here, as the first script
// of the page and before any other runs, the app adds a second policy that allows exactly that
// address and nothing else outside the app: the Android app counts a code too (issue #174, Mark's
// mail of 10 Dec 2026: "Mag, we tracken geen user-gebruik. codes voor unlock is een ander verhaal").
// Two policies are both enforced. While the release flag 'app-code-tellen' is off, main.js adds a
// third, connect-src 'self', so the app reaches nothing outside the origin at all.
// One code for all our apps (Mark, 16 Dec 2026; code-devices.js, docs/reference/one-code-all-apps.md): two
// more single addresses, each used only behind its flag ('test' until Mark's "live"): /bazibo/devices/forget
// ('apparaten-vergeten': a parent forgets devices of a code) and /bazibo/store-claim ('app-code-ophalen': the
// code of the store purchase). With either flag off, main.js narrows this again (code-devices.js narrowConnect),
// so nothing new is reachable.
// A classic script (not a module) so it runs at once, while the head is parsed. The test of "is
// this the app" is store-links.js `inApp`, repeated here (tests/unlock-code.test.js keeps them equal).
(function (win, doc) {
  var loc = win.location || {};
  var app = !!(win.Capacitor && win.Capacitor.isNativePlatform && win.Capacitor.isNativePlatform()) ||
    loc.protocol === 'capacitor:' || (loc.protocol === 'https:' && loc.hostname === 'localhost');
  if (!app || !doc || !doc.head) return;
  var meta = doc.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = "connect-src 'self' https://api.westerweel.work/bazibo/activate https://api.westerweel.work/bazibo/devices/forget https://api.westerweel.work/bazibo/store-claim";
  meta.setAttribute('data-app-csp', '');
  doc.head.appendChild(meta);
})(window, document);
