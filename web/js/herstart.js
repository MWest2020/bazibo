// The safety net for a start whose code did not come (issue #221; Mark, 10 Dec 2026: "Bouwen. geen
// risico en better quality zou de default moeten zijn. Kind verliest huidig spel dan niet?").
//
// Now and then a browser cancels some of the module scripts of a start (Chromium, scripts served by
// the service worker: net::ERR_ABORTED; seen in CI, #245) or a bad connection drops one. When that is
// main.js or one of its static imports, main.js never runs and the splash stays for ever. This
// classic script (not a module: it must run even when the modules do not) watches the start, and
// before the home screen works (`data-home` on <html>, set by main.js) it:
//   - reloads the page ONCE when a module script failed to load (its `error` event, an unhandled
//     "Failed to fetch dynamically imported module" / ChunkLoadError, or main.js still not running
//     after WAIT_MS with the splash up). Once per session (sessionStorage `bazibo-herstart`), so it
//     can never loop; without sessionStorage it never reloads by itself.
//   - after that one try, shows a calm card on the splash with "Opnieuw proberen" (a reload the
//     parent or child asks for). main.js removes the splash, and the card with it, when it does start.
// From `data-home` on it does nothing at all: a game may be open then, and a game in progress is never
// reloaded. A game's own code that fails later is main.js's business (loadGame tries once more, then
// the "Opnieuw" card that loads it again in the page, never a reload).
//
// Release flag `herstart-vangnet` (web/js/release.js; kill switch: promote.yml kill=herstart-vangnet).
// The flag is read only when something went wrong (import of release.js); when even that cannot
// load, the net acts: a start that does not come is what it is for.
//
// Its three lines cannot go through t() (i18n.js is a module that may be what failed), so they are
// here in Dutch, English and German; tests/herstart.test.js checks them.
(function (root) {
  'use strict';

  var KEY = 'bazibo-herstart';
  var WAIT_MS = 20000; // main.js not running by then, with the splash still up: treat it as failed
  var FLAG_MS = 3000; // the flag (release.js) not in by then: a stalled connection, act as on
  var TEXT = {
    nl: { title: 'Even geduld', text: 'Bazibo kon niet goed starten. Probeer het nog eens.', retry: 'Opnieuw proberen' },
    en: { title: 'One moment', text: 'Bazibo could not start properly. Please try again.', retry: 'Try again' },
    de: { title: 'Einen Moment', text: 'Bazibo konnte nicht richtig starten. Probier es noch mal.', retry: 'Nochmal versuchen' },
  };
  var LOAD_FAILURE = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk [^ ]+ failed|Failed to load module script/i;

  /** Whether an error (or its message) says that a piece of code did not load. */
  function isLoadFailure(err) {
    if (!err) return false;
    if (err.name === 'ChunkLoadError') return true;
    var msg = typeof err === 'string' ? err : String(err.message || '');
    return LOAD_FAILURE.test(msg);
  }

  /** The language of the card: ?lang= first, then the browser's. */
  function pickText(search, langs) {
    var m = /[?&]lang=([a-z]{2})/.exec(search || '');
    var list = (m ? [m[1]] : []).concat(langs || []);
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i] || '').slice(0, 2).toLowerCase();
      if (TEXT[l]) return TEXT[l];
    }
    return TEXT.en;
  }

  /**
   * The guard. `env`: { doc, store (sessionStorage or null), reload(), later(fn, ms), flag() (a promise:
   * is herstart-vangnet on), search, langs, waitMs }. Pure apart from env, so the tests drive it.
   */
  function makeGuard(env) {
    var doc = env.doc;
    var html = doc.documentElement;
    var acted = false;
    var state = { reloaded: false, card: false };

    // the home screen works: a game can be open from here, so never reload
    var home = function () { return !!(html.dataset && html.dataset.home); };
    // (main.js's hideSplash gives #app back to the keyboard and screen readers when a late start comes after all)
    var mainRan = function () { return !!(html.dataset && html.dataset.boot); };
    var splash = function () { return doc.getElementById('splash'); };
    var splashUp = function () {
      var s = splash();
      return !!s && !(s.classList && s.classList.contains('out'));
    };

    /** Whether this session already had its one reload; null when sessionStorage cannot be read. */
    function triedBefore() {
      try {
        return env.store ? env.store.getItem(KEY) === '1' : null;
      } catch (e) {
        return null;
      }
    }
    /** Remember the one reload; false when it cannot be remembered (then never reload: no loop). */
    function remember() {
      try {
        env.store.setItem(KEY, '1');
        return env.store.getItem(KEY) === '1';
      } catch (e) {
        return false;
      }
    }

    function showCard() {
      // only on the splash: once main.js took it away (a start that failed with its own card) it is main.js's
      if (state.card || !splashUp()) return;
      var host = splash() || doc.body;
      if (!host) return;
      state.card = true;
      var words = pickText(env.search, env.langs);
      if (host.removeAttribute) host.removeAttribute('aria-hidden'); // the splash is hidden from screen readers; the card is not
      // the app's markup behind the splash never started: out of reach for screen readers and the keyboard
      var app = doc.getElementById('app');
      if (app) {
        app.setAttribute('aria-hidden', 'true');
        app.inert = true;
      }
      var spin = host.querySelector && host.querySelector('.splash-spin');
      if (spin) spin.hidden = true;
      var card = doc.createElement('div');
      card.className = 'herstart-card';
      card.setAttribute('role', 'alert');
      var title = doc.createElement('h2');
      title.textContent = words.title;
      var text = doc.createElement('p');
      text.textContent = words.text;
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'herstart-retry';
      btn.textContent = words.retry;
      btn.addEventListener('click', function () {
        env.reload(); // asked for: the one automatic try is spent, this is the parent's or child's own
      });
      card.appendChild(title);
      card.appendChild(text);
      card.appendChild(btn);
      host.appendChild(card);
      if (btn.focus) btn.focus();
    }

    /** Something did not load: reload once, or the card. Never once the home screen works. */
    function trouble() {
      if (acted || home()) return;
      acted = true;
      // the flag, but never waiting for it longer than FLAG_MS: a stalled release.js is no reason to wait for ever
      var flag = Promise.resolve().then(env.flag);
      var stalled = new Promise(function (done) {
        env.later(function () { done(true); }, env.flagMs || FLAG_MS);
      });
      Promise.race([flag, stalled])
        .then(
          function (on) { return on !== false; },
          function () { return true; }, // release.js did not load either: the net is what this start needs
        )
        .then(function (on) {
          if (!on || home()) {
            acted = false; // switched off (or the start came after all): stay out of the way
            return;
          }
          if (triedBefore() === false && remember()) {
            state.reloaded = true;
            env.reload();
          } else {
            showCard();
          }
        });
    }

    /** A script element that failed, or an error event that says code did not load. */
    function onError(e) {
      var t = e && e.target;
      if (t && t.tagName === 'SCRIPT') return trouble();
      if (e && (isLoadFailure(e.error) || isLoadFailure(e.message))) trouble();
    }
    function onRejection(e) {
      if (e && isLoadFailure(e.reason)) trouble();
    }
    /** The backstop: main.js has not even started by now and the splash is still up. */
    function check() {
      if (!home() && !mainRan() && splashUp()) trouble();
    }
    function install(win) {
      win.addEventListener('error', onError, true); // capture: a script's error event does not bubble
      win.addEventListener('unhandledrejection', onRejection);
      env.later(check, env.waitMs || WAIT_MS);
    }
    return { onError: onError, onRejection: onRejection, check: check, install: install, state: state };
  }

  var api = { makeGuard: makeGuard, isLoadFailure: isLoadFailure, pickText: pickText, KEY: KEY, WAIT_MS: WAIT_MS, FLAG_MS: FLAG_MS, TEXT: TEXT };
  if (root.__herstartTest) {
    root.__herstartTest.api = api; // tests/herstart.test.js runs this file in a sandbox
    return;
  }
  var win = root;
  var store = null;
  try {
    store = win.sessionStorage;
  } catch (e) {
    store = null;
  }
  var testing = false;
  try {
    testing = new URLSearchParams(win.location.search).has('test'); // as main.js
  } catch (e) {
    testing = false;
  }
  // release.js beside this script, wherever the page is (never resolved against the page's address)
  var here = win.document.currentScript && win.document.currentScript.src;
  var releaseUrl = here ? new URL('release.js', here).href : new URL('js/release.js', win.location.href).href;
  makeGuard({
    doc: win.document,
    store: store,
    reload: function () { win.location.reload(); },
    later: function (fn, ms) { win.setTimeout(fn, ms); },
    // the kill switch: release.js's flag (with ?test the smoke test's own on top, as main.js does)
    flag: function () {
      return import(releaseUrl).then(function (m) {
        var own = testing && win.__baziboRelease;
        return m.released('herstart-vangnet', own ? Object.assign({}, m.RELEASE, own) : m.RELEASE);
      });
    },
    search: win.location.search,
    langs: win.navigator && (win.navigator.languages || [win.navigator.language]),
    // the smoke test shortens the wait (only with ?test)
    waitMs: testing && typeof win.__baziboHerstartMs === 'number' ? win.__baziboHerstartMs : WAIT_MS,
  }).install(win);
})(typeof window !== 'undefined' ? window : globalThis);
