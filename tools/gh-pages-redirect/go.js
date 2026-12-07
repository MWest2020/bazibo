// The old address mwest2020.github.io/bazibo/ only sends visitors on to https://bazibo.nl (Mark,
// 6 Dec 2026: GitHub's terms do not allow Pages as hosting for a site that sells something, and
// Bazibo sells its full version). The same page, query and fragment on bazibo.nl, so an old link,
// a bookmark or a mail's `#unlock=` link keeps working. A web code bought on the old copy is kept
// in this browser's save (localStorage `bubbels.save`, `webUnlock.code`, which bazibo.nl cannot
// read: another origin), so it goes along as the mail's link does (`#unlock=<code>`): the parent
// does not pay again. Only to the home screen, where the app takes the code out of the address;
// a parents' page would keep it in the address bar (and break its own #anchor). Progress (stars, drawings) stays behind; Voortgang overzetten cannot run here.
// Pure `target` for tests/no-gh-pages.test.js; the last lines run it in a browser.
var BAZIBO = 'https://bazibo.nl';
var BASE = '/bazibo';
var CODE = /^BZB1\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{86}$/;

function savedCode(text) {
  try {
    var save = JSON.parse(text);
    var code = save && save.webUnlock && save.webUnlock.code;
    return typeof code === 'string' && CODE.test(code) ? code : null;
  } catch (e) {
    return null;
  }
}

function target(loc, saveText) {
  var path = String(loc.pathname || '/');
  path = path === BASE || path.indexOf(BASE + '/') === 0 ? path.slice(BASE.length) || '/' : '/';
  var search = String(loc.search || '');
  var hash = String(loc.hash || '');
  var home = path === '/' || path === '/index.html';
  var code = !home || /[?&#]unlock=/.test(search + hash) ? null : savedCode(saveText);
  if (code) hash = hash && hash !== '#' ? hash + '&unlock=' + code : '#unlock=' + code;
  return BAZIBO + path + search + hash;
}

if (typeof module === 'object' && module.exports) module.exports = { target: target, savedCode: savedCode, BAZIBO: BAZIBO };
if (typeof window === 'object' && window.location) {
  var saveText = null;
  try { saveText = window.localStorage.getItem('bubbels.save'); } catch (e) { /* storage blocked */ }
  window.location.replace(target(window.location, saveText));
}
