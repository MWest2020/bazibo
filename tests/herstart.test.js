// The safety net of #221 (Mark, 10 Dec 2026: "Bouwen. geen risico en better quality zou de default
// moeten zijn. Kind verliest huidig spel dan niet?"): js/herstart.js reloads a start whose code did
// not come exactly once per session, then shows a calm card, and never does anything once the home
// screen works (a game may be open from then on). A game's code that did not come is asked once more
// (game-loaders.js loadCode), and Opnieuw loads it again in the page, never a reload. Smoke part
// `herstart` plays it in a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { RELEASE, released } from '../web/js/release.js';
import { isLoadFailure, loadCode, LOADERS } from '../web/js/game-loaders.js';

const WEB = join(import.meta.dirname, '..', 'web');
const SRC = readFileSync(join(WEB, 'js/herstart.js'), 'utf8');

/** js/herstart.js run in a sandbox: its api, as the browser would build it but with no install. */
function load() {
  const box = { __herstartTest: {} };
  box.window = box;
  vm.runInNewContext(SRC, box);
  return box.__herstartTest.api;
}
const api = load();

/** A tiny page: <html> with its dataset, the splash, a body; enough for the guard. */
function page({ splash = true } = {}) {
  const make = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      children: [],
      attrs: {},
      listeners: {},
      hidden: false,
      textContent: '',
      classList: { set: new Set(), contains(c) { return this.set.has(c); }, add(c) { this.set.add(c); } },
      appendChild(c) { this.children.push(c); return c; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      removeAttribute(k) { delete this.attrs[k]; },
      addEventListener(type, fn) { this.listeners[type] = fn; },
      querySelector(sel) { return sel === '.splash-spin' ? this.spin || null : null; },
      focus() { doc.focused = this; },
    };
    return el;
  };
  const doc = {
    documentElement: { dataset: {} },
    body: make('body'),
    createElement: make,
    getElementById: (id) => (id === 'splash' ? doc.splashEl : id === 'app' ? doc.appEl : null),
    focused: null,
  };
  doc.appEl = make('main');
  if (splash) {
    doc.splashEl = make('div');
    doc.splashEl.attrs['aria-hidden'] = 'true';
    doc.splashEl.spin = make('span');
  }
  return doc;
}

/** sessionStorage of one tab: kept across the reloads of one test, like the browser's. */
function session({ broken = false } = {}) {
  const data = {};
  return {
    data,
    getItem(k) { if (broken) throw new Error('SecurityError'); return Object.hasOwn(data, k) ? data[k] : null; },
    setItem(k, v) { if (broken) throw new Error('QuotaExceededError'); data[k] = String(v); },
  };
}

/** One start of the page: a guard with a fresh page in the same tab (store). */
function start(store, { flag = true, splash = true, lang = ['nl-NL'] } = {}) {
  const doc = page({ splash });
  const env = {
    doc,
    store,
    reloads: 0,
    reload() { env.reloads += 1; },
    timers: [],
    later(fn, ms) { env.timers.push({ fn, ms }); },
    flag: () => (flag === 'stall' ? new Promise(() => {}) : flag instanceof Error ? Promise.reject(flag) : Promise.resolve(flag)),
    search: '',
    langs: lang,
  };
  const guard = api.makeGuard(env);
  const win = { on: {}, addEventListener(type, fn) { win.on[type] = fn; } };
  guard.install(win);
  return { doc, env, guard, win };
}
const settle = () => new Promise((r) => setTimeout(r, 0));
/** The 20 s backstop's timer fires (and only that one: the flag's own wait is FLAG_MS). */
const backstop = (s) => s.env.timers.filter((tm) => tm.ms === api.WAIT_MS).forEach((tm) => tm.fn());
const scriptError = (s) => s.win.on.error({ target: { tagName: 'SCRIPT', src: 'js/main.js' } });
const card = (s) => (s.doc.splashEl || s.doc.body).children.find((c) => c.className === 'herstart-card');

test('the flag herstart-vangnet is live, one line, and killable (true or false after a kill)', () => {
  assert.ok(RELEASE['herstart-vangnet'] === true || RELEASE['herstart-vangnet'] === false);
  const line = readFileSync(join(WEB, 'js/release.js'), 'utf8').split('\n').filter((l) => /^\s*'herstart-vangnet':/.test(l));
  assert.equal(line.length, 1);
  assert.match(line[0], /^\s*'herstart-vangnet': (true|false), \/\//);
  // the kill switch only kills a flag the code checks (tools/kill-flag.mjs `mentioned`)
  assert.match(SRC, /\breleased\('herstart-vangnet'/);
  assert.match(readFileSync(join(WEB, 'js/main.js'), 'utf8'), /isOn\('herstart-vangnet'\)/);
});

test('a start whose script failed reloads once, and the start after it is left alone', async () => {
  const tab = session();
  const first = start(tab);
  scriptError(first);
  scriptError(first); // more failed scripts of the same start: still one reload
  await settle();
  assert.equal(first.env.reloads, 1);
  assert.equal(tab.data[api.KEY], '1');
  assert.equal(card(first), undefined, 'no card while the reload is on its way');
  // the reloaded start works: main.js runs, the home screen comes; nothing happens
  const second = start(tab);
  second.doc.documentElement.dataset.boot = '1';
  second.doc.documentElement.dataset.home = '1';
  backstop(second);
  await settle();
  assert.equal(second.env.reloads, 0);
  assert.equal(card(second), undefined);
});

test('exactly once per session: a second failure shows the calm card, never a second reload', async () => {
  const tab = session();
  const first = start(tab);
  scriptError(first);
  await settle();
  const second = start(tab);
  scriptError(second);
  await settle();
  assert.equal(second.env.reloads, 0, 'never a loop');
  const c = card(second);
  assert.ok(c, 'the card');
  assert.equal(c.attrs.role, 'alert');
  assert.deepEqual(c.children.map((x) => x.textContent), ['Even geduld', 'Bazibo kon niet goed starten. Probeer het nog eens.', 'Opnieuw proberen']);
  assert.equal(second.doc.splashEl.attrs['aria-hidden'], undefined, 'screen readers hear the card');
  assert.equal(second.doc.splashEl.spin.hidden, true, 'no spinner beside it');
  assert.equal(second.doc.appEl.attrs['aria-hidden'], 'true', 'the app that never started is not read out');
  assert.equal(second.doc.appEl.inert, true);
  const btn = c.children[2];
  assert.equal(btn.tagName, 'BUTTON');
  assert.equal(second.doc.focused, btn);
  btn.listeners.click();
  assert.equal(second.env.reloads, 1, 'Opnieuw proberen is a reload the child or parent asks for');
  // a third start in the same tab that fails again: the card again, nothing by itself
  const third = start(tab);
  scriptError(third);
  await settle();
  assert.equal(third.env.reloads, 0);
  assert.ok(card(third));
});

test('never once the home screen works: a game may be open, so no reload and no card, whatever fails', async () => {
  const tab = session();
  const s = start(tab);
  s.doc.documentElement.dataset.boot = '1';
  s.doc.documentElement.dataset.home = '1';
  scriptError(s);
  s.win.on.unhandledrejection({ reason: new TypeError('Failed to fetch dynamically imported module: https://bazibo.nl/games/tekenen/tekenen.js') });
  s.win.on.error({ message: 'ChunkLoadError', error: { name: 'ChunkLoadError' } });
  backstop(s);
  await settle();
  assert.equal(s.env.reloads, 0);
  assert.equal(card(s), undefined);
  assert.equal(tab.data[api.KEY], undefined, 'the one reload is still there for a later start');
  // and a failure that is seen while the flag is asked, with the home screen coming meanwhile: nothing
  const late = start(session());
  scriptError(late);
  late.doc.documentElement.dataset.home = '1';
  await settle();
  assert.equal(late.env.reloads, 0);
  assert.equal(card(late), undefined);
});

test('what counts: a failed script, a code-loading rejection or error; not an ordinary bug', async () => {
  for (const reason of [
    new TypeError('Failed to fetch dynamically imported module: https://bazibo.nl/js/storage.js'),
    new TypeError('error loading dynamically imported module: https://bazibo.nl/js/i18n.js'),
    new TypeError('Importing a module script failed.'),
    Object.assign(new Error('Loading chunk 7 failed.'), { name: 'ChunkLoadError' }),
  ]) {
    const s = start(session());
    s.win.on.unhandledrejection({ reason });
    await settle();
    assert.equal(s.env.reloads, 1, reason.message);
  }
  for (const reason of [new TypeError("Cannot read properties of undefined (reading 'testHook')"), new Error('boom'), undefined, null, 'x']) {
    const s = start(session());
    s.win.on.unhandledrejection({ reason });
    s.win.on.error({ message: String(reason), error: reason, target: s.win });
    s.win.on.error({ target: { tagName: 'IMG' } }); // a picture that did not load is no reason
    await settle();
    assert.equal(s.env.reloads, 0, String(reason));
  }
});

test('the backstop: main.js not running after the wait with the splash up; not when it runs or the splash is gone', async () => {
  const a = start(session());
  assert.equal(a.env.timers.length, 1);
  assert.equal(a.env.timers[0].ms, api.WAIT_MS);
  assert.ok(api.WAIT_MS >= 15000, 'long enough for a slow first visit');
  backstop(a);
  await settle();
  assert.equal(a.env.reloads, 1);
  const b = start(session());
  b.doc.documentElement.dataset.boot = '1'; // main.js runs, boot is slow (fonts, styles): not a failed load
  backstop(b);
  await settle();
  assert.equal(b.env.reloads, 0);
  const c = start(session());
  c.doc.splashEl.classList.add('out'); // main.js took the splash away (a start that failed with its own card)
  backstop(c);
  await settle();
  assert.equal(c.env.reloads, 0);
});

test('no card once main.js took the splash away (a start that failed with its own card): main.js has it', async () => {
  const tab = session();
  tab.setItem(api.KEY, '1'); // the one reload is spent
  const s = start(tab);
  s.doc.splashEl.classList.add('out');
  s.win.on.unhandledrejection({ reason: new TypeError('Failed to fetch dynamically imported module: x') });
  await settle();
  assert.equal(s.env.reloads, 0);
  assert.equal(card(s), undefined);
  assert.notEqual(s.doc.appEl.inert, true, '#app untouched');
});

test('without sessionStorage it never reloads by itself (no loop): the card at once', async () => {
  for (const store of [session({ broken: true }), null]) {
    const s = start(store);
    scriptError(s);
    await settle();
    assert.equal(s.env.reloads, 0);
    assert.ok(card(s));
  }
});

test('the kill switch: with herstart-vangnet off nothing happens; when release.js cannot load the net acts', async () => {
  const off = start(session(), { flag: false });
  scriptError(off);
  backstop(off);
  await settle();
  assert.equal(off.env.reloads, 0);
  assert.equal(card(off), undefined);
  const lost = start(session(), { flag: new TypeError('Failed to fetch dynamically imported module: js/release.js') });
  scriptError(lost);
  await settle();
  assert.equal(lost.env.reloads, 1);
  // a release.js that never comes (a stalled connection) does not hold the net: after FLAG_MS it acts
  const stall = start(session(), { flag: 'stall' });
  scriptError(stall);
  await settle();
  assert.equal(stall.env.reloads, 0, 'still waiting for the flag');
  stall.env.timers.filter((tm) => tm.ms === api.FLAG_MS).forEach((tm) => tm.fn());
  await settle();
  assert.equal(stall.env.reloads, 1);
  assert.ok(api.FLAG_MS <= 5000);
  // the real flag check reads release.js beside herstart.js (document.currentScript), its released()
  assert.match(SRC, /new URL\('release\.js', here\)/);
  assert.match(SRC, /import\(releaseUrl\)/);
  assert.equal(released('herstart-vangnet', { 'herstart-vangnet': false }), false);
});

test('the card speaks the language of the address or the device: Dutch, English, German', () => {
  assert.equal(api.pickText('?lang=de', ['nl-NL']).retry, 'Nochmal versuchen');
  assert.equal(api.pickText('', ['en-GB', 'nl']).retry, 'Try again');
  assert.equal(api.pickText('', ['fr-FR', 'nl-BE']).retry, 'Opnieuw proberen');
  assert.equal(api.pickText('', ['fr-FR']).retry, 'Try again');
  assert.equal(api.pickText('', []).retry, 'Try again');
  for (const words of Object.values(api.TEXT)) {
    assert.deepEqual(Object.keys(words), ['title', 'text', 'retry']);
    for (const w of Object.values(words)) assert.ok(!/\bSie\b/.test(w), 'German says du, never Sie');
  }
  // calm: never "fout", "error" or "wrong"
  assert.ok(!/fout|error|wrong|fehler/i.test(JSON.stringify(api.TEXT)));
});

test('herstart.js and game-loaders.js agree on what a load failure is', () => {
  const samples = [
    'Failed to fetch dynamically imported module: x', 'error loading dynamically imported module: x', 'Importing a module script failed.',
    'Loading chunk 12 failed.', 'ChunkLoadError', 'Failed to load module script: x', 'boom', "Cannot read properties of undefined (reading 'open')", '',
  ];
  for (const m of samples) {
    assert.equal(api.isLoadFailure(m), isLoadFailure(m), m);
    assert.equal(api.isLoadFailure(new TypeError(m)), isLoadFailure(new TypeError(m)), m);
  }
  assert.equal(isLoadFailure({ name: 'ChunkLoadError', message: '' }), true);
  assert.equal(isLoadFailure(null), false);
});

test("a game's code that did not come is asked once more, before any card; a bug in it is not", async () => {
  const fail = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: https://bazibo.nl/games/tekenen/tekenen.js'));
  let n = 0;
  const flaky = () => (++n === 1 ? fail() : Promise.resolve('made'));
  assert.equal(await loadCode(flaky, true), 'made');
  assert.equal(n, 2);
  n = 0;
  await assert.rejects(loadCode(flaky, false)); // flag killed: as before
  assert.equal(n, 1);
  n = 0;
  await assert.rejects(loadCode(() => (++n, fail()), true)); // twice gone: the card (main.js)
  assert.equal(n, 2, 'once more, not more');
  n = 0;
  await assert.rejects(loadCode(() => (++n, Promise.reject(new SyntaxError('Unexpected token'))), true));
  assert.equal(n, 1, 'a broken module is not asked again');
  assert.ok(Object.keys(LOADERS).length > 40);
});

test('main.js: one more try for every game, Opnieuw in the page (never a reload) with the flag, the mark for the backstop', () => {
  const src = readFileSync(join(WEB, 'js/main.js'), 'utf8');
  assert.match(src, /loadCode\(LOADERS\[id\], isOn\('herstart-vangnet'\)\)/);
  const fn = src.slice(src.indexOf('function showLoadFailed('), src.indexOf('const whenIdle'));
  assert.ok(fn.length > 100, 'showLoadFailed found');
  // with the flag: Opnieuw opens the same game again in this page; a new start only on the home screen after an
  // Opnieuw in the page failed too (a browser that keeps a failed module), or with the flag off
  assert.match(fn, /const inPage = \(\) => \{[^}]*startGame\(id, book\);\s*\}/); // a book of the Boekenplank opens again as the book tapped
  assert.match(fn, /const calmRestart = \(\) => currentScreen\(\) === 'home' && failedInPage\.has\(id\);/);
  assert.match(fn, /isOn\('herstart-vangnet'\) \? \(\) => \(calmRestart\(\) \? location\.reload\(\) : inPage\(\)\) : \(\) => location\.reload\(\)/);
  assert.equal((fn.match(/location\.reload/g) || []).length, 2);
  assert.match(src, /showLoadFailed\(id, want\.book\)/);
  // the only other reloads in main.js: the update at a calm moment (home, no card, no tap waiting)
  const reloads = src.split('\n').filter((l) => /location\.reload\(\)/.test(l) && !l.trim().startsWith('//'));
  assert.equal(reloads.length, 2, reloads.join('\n')); // showLoadFailed's line (home only, or killed) and the calm update
  // main.js marks that it runs, right after its imports (the backstop's "main.js never ran")
  const body = src.slice(src.lastIndexOf('\nimport '));
  assert.ok(body.indexOf("document.documentElement.dataset.boot = '1'") > 0 && body.indexOf("document.documentElement.dataset.boot = '1'") < body.indexOf('async function boot'));
});

test("main.js's hideSplash gives #app back (inert, aria-hidden) when a start comes after the card", () => {
  const src = readFileSync(join(WEB, 'js/main.js'), 'utf8');
  const fn = src.slice(src.indexOf('function hideSplash('), src.indexOf('boot().catch'));
  assert.match(fn, /app\.inert = false/);
  assert.match(fn, /removeAttribute\('aria-hidden'\)/);
  assert.ok(fn.indexOf('app.inert = false') < fn.indexOf("classList.contains('out')"), 'also when the splash is already on its way out');
});

test('index.html: herstart.js is a classic script in the head, before main.js, after app-csp.js; cached by the worker', () => {
  const html = readFileSync(join(WEB, 'index.html'), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const guard = head.indexOf('<script src="js/herstart.js"></script>');
  assert.ok(guard > 0, 'in the head, no type=module, no defer or async');
  assert.ok(head.indexOf('<script src="js/app-csp.js"></script>') < guard, 'app-csp.js stays the first script');
  assert.ok(guard < html.indexOf('<script type="module" src="js/main.js">'));
  assert.match(readFileSync(join(WEB, 'sw.js'), 'utf8'), /'js\/herstart\.js',/);
  // no storage but its own sessionStorage mark, no network, no log
  assert.doesNotMatch(SRC, /localStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|console\./);
  assert.equal((SRC.match(/\.sessionStorage/g) || []).length, 1, 'one way to its own mark');
  // its card is styled by the one sheet that is sure to be in (css/splash.css)
  const css = readFileSync(join(WEB, 'css/splash.css'), 'utf8');
  assert.match(css, /\.herstart-card \{/);
  assert.match(css, /\.herstart-retry \{[^}]*min-height: (4[89]|[5-9]\d)px/);
});
