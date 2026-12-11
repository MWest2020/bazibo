// Licht of donker (web/js/theme.js, release flag 'donker-instelling'; docs/reference/dark-mode.md): the choice,
// how it is kept, how it reaches the page, and the dark colours' contrast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES, cleanTheme, resolveTheme, colorSchemeFor, applyTheme, watchTheme, systemBarsFor, THEME_COLOR } from '../web/js/theme.js';
import * as store from '../web/js/storage.js';
import { sanitizePayload } from '../web/js/transfer.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// a document with the two metas and a root element, enough for applyTheme
function fakeDoc() {
  const attrs = new Map();
  const metas = { 'color-scheme': { content: 'light' }, 'theme-color': { content: '#fbf7f0' } };
  const meta = (name) => ({ setAttribute: (k, v) => k === 'content' && (metas[name].content = v), get content() { return metas[name].content; } });
  const root = {
    dataset: new Proxy({}, { set: (_, k, v) => (attrs.set(`data-${k}`, String(v)), true), get: (_, k) => attrs.get(`data-${k}`) }),
    style: { colorScheme: '' },
    removeAttribute: (k) => attrs.delete(k),
    hasAttribute: (k) => attrs.has(k),
  };
  return {
    documentElement: root,
    querySelector: (sel) => {
      const m = /meta\[name="([\w-]+)"\]/.exec(sel);
      return m ? meta(m[1]) : null;
    },
    metas,
    attrs,
  };
}

// a window whose device says dark or light, and can change its mind
function fakeWin(dark = false, { bars = null } = {}) {
  const listeners = new Set();
  const mq = { get matches() { return dark; }, addEventListener: (_, fn) => listeners.add(fn) };
  return {
    matchMedia: (q) => (q === '(prefers-color-scheme: dark)' ? mq : { matches: false, addEventListener() {} }),
    flip(next) {
      dark = next;
      for (const fn of listeners) fn();
    },
    Capacitor: bars ? { Plugins: { SystemBars: bars } } : undefined,
  };
}

test('the choice: Automatisch, Licht or Donker; anything else is Automatisch', () => {
  assert.deepEqual([...THEMES], ['auto', 'light', 'dark']);
  for (const t of THEMES) assert.equal(cleanTheme(t), t);
  for (const v of [undefined, null, '', 'Dark', 'night', 1, true, {}, ['dark']]) assert.equal(cleanTheme(v), 'auto', String(v));
});

test('Automatisch follows the device, Licht and Donker override it both ways', () => {
  assert.equal(resolveTheme('auto', true), 'dark');
  assert.equal(resolveTheme('auto', false), 'light');
  assert.equal(resolveTheme(undefined, true), 'dark', 'nothing stored is Automatisch');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('auto', 'yes'), 'light', 'only a real true is dark');
});

test("the page's color-scheme: dark for dark, `only light` when Licht is chosen (a browser then does not darken it), else light", () => {
  assert.equal(colorSchemeFor('auto', 'dark'), 'dark');
  assert.equal(colorSchemeFor('dark', 'dark'), 'dark');
  assert.equal(colorSchemeFor('light', 'light'), 'only light');
  assert.equal(colorSchemeFor('auto', 'light'), 'light');
});

test('with the flag off the page is left exactly as it ships: no attribute, the metas untouched', () => {
  for (const dark of [true, false]) {
    for (const choice of THEMES) {
      const doc = fakeDoc();
      assert.equal(applyTheme(doc, { on: false, choice, dark }), null);
      assert.equal(doc.attrs.has('data-theme'), false);
      assert.equal(doc.metas['color-scheme'].content, 'light');
      assert.equal(doc.metas['theme-color'].content, '#fbf7f0');
      assert.equal(doc.documentElement.style.colorScheme, '');
    }
  }
});

test('with the flag on: data-theme, the metas and the root color-scheme', () => {
  const doc = fakeDoc();
  assert.equal(applyTheme(doc, { on: true, choice: 'auto', dark: true }), 'dark');
  assert.equal(doc.attrs.get('data-theme'), 'dark');
  assert.equal(doc.metas['color-scheme'].content, 'dark');
  assert.equal(doc.metas['theme-color'].content, THEME_COLOR.dark);
  assert.equal(applyTheme(doc, { on: true, choice: 'light', dark: true }), 'light');
  assert.equal(doc.attrs.get('data-theme'), 'light');
  assert.equal(doc.metas['color-scheme'].content, 'only light');
  assert.equal(doc.documentElement.style.colorScheme, 'only light');
  assert.equal(doc.metas['theme-color'].content, THEME_COLOR.light);
  assert.equal(applyTheme(doc, { on: true, choice: 'auto', dark: false }), 'light');
  assert.equal(doc.documentElement.style.colorScheme, '', 'Automatisch on a light device: the stylesheet decides');
});

test('watchTheme: the device watched while the app is open, the choice saved, the stored one loaded without a save', () => {
  const win = fakeWin(false);
  const doc = fakeDoc();
  const saved = [];
  const lines = [];
  const theme = watchTheme({ win, doc, on: true, save: (v) => saved.push(v), log: (l) => lines.push(l) });
  assert.equal(theme.get(), 'auto');
  assert.equal(doc.attrs.get('data-theme'), 'light');
  win.flip(true);
  assert.equal(doc.attrs.get('data-theme'), 'dark', 'Automatisch follows a change of the device at once');
  theme.load('light');
  assert.deepEqual(saved, [], 'loading the stored choice saves nothing');
  assert.equal(doc.attrs.get('data-theme'), 'light');
  win.flip(false);
  win.flip(true);
  assert.equal(doc.attrs.get('data-theme'), 'light', 'Licht stays light whatever the device does');
  theme.set('dark');
  assert.deepEqual(saved, ['dark']);
  assert.equal(theme.shown(), 'dark');
  theme.set('nonsense');
  assert.deepEqual(saved, ['dark', 'auto'], 'an unknown choice is saved as Automatisch');
  assert.match(lines[0], /^bazibo theme: system light, page light$/);
  assert.ok(lines.includes('bazibo theme: system dark, page dark'));
});

test('watchTheme with the flag off: nothing on the page, the device still logged in the app (the emulator check)', () => {
  const win = fakeWin(true);
  const doc = fakeDoc();
  const lines = [];
  const theme = watchTheme({ win, doc, on: false, log: (l) => lines.push(l) });
  assert.equal(doc.attrs.has('data-theme'), false);
  assert.equal(theme.shown(), null);
  assert.deepEqual(lines, ['bazibo theme: system dark, page light (flag off)']);
  theme.set('dark');
  assert.equal(doc.attrs.has('data-theme'), false, 'not even a stored Donker shows while the flag is off');
});

test("the app's system bars follow the page: dark icons on the light page, light icons on the dark one; never a throw", () => {
  const calls = [];
  const bars = { setStyle: (o) => (calls.push(o.style), Promise.resolve()) };
  systemBarsFor(fakeWin(false, { bars }), 'dark');
  systemBarsFor(fakeWin(false, { bars }), 'light');
  assert.deepEqual(calls, ['DARK', 'LIGHT']);
  systemBarsFor(fakeWin(false), 'dark'); // the website: no plugin
  systemBarsFor(fakeWin(false, { bars: { setStyle: () => { throw new Error('x'); } } }), 'dark');
  systemBarsFor(fakeWin(false, { bars: { setStyle: () => Promise.reject(new Error('x')) } }), 'dark');
  // with the flag off watchTheme still keeps the bars LIGHT (the page is light; capacitor.config.json starts them so)
  const off = [];
  watchTheme({ win: fakeWin(true, { bars: { setStyle: (o) => (off.push(o.style), Promise.resolve()) } }), doc: fakeDoc(), on: false });
  assert.deepEqual(off, ['LIGHT']);
  assert.equal(JSON.parse(read('capacitor.config.json')).plugins?.SystemBars?.style, 'LIGHT');
});

// ---- the save ----

function memBackend(initial = null) {
  let v = initial;
  return { name: 'mem', get: async () => v, set: async (_, text) => void (v = text), raw: () => v };
}

test('the choice is kept in the save (settings.theme), read back after a start; unknown values read as Automatisch and are kept', async () => {
  const b = memBackend();
  await store.init({ backend: b, legacyStorage: null });
  assert.equal(store.loadTheme(), 'auto');
  store.saveTheme('dark');
  await store.flushed();
  assert.equal(JSON.parse(b.raw()).settings.theme, 'dark');
  store.saveTheme('purple'); // never stored
  await store.flushed();
  assert.equal(JSON.parse(b.raw()).settings.theme, 'dark');
  await store.init({ backend: b, legacyStorage: null });
  assert.equal(store.loadTheme(), 'dark');
  // the sound and the language do not touch it
  store.saveSettings({ muted: true, lang: 'en' });
  await store.flushed();
  assert.equal(JSON.parse(b.raw()).settings.theme, 'dark');
  // a newer version's value: read as Automatisch, never dropped
  const newer = memBackend(JSON.stringify({ version: 1, games: {}, settings: { muted: false, lang: null, theme: 'sepia' }, purchase: { owned: false } }));
  await store.init({ backend: newer, legacyStorage: null });
  assert.equal(store.loadTheme(), 'auto');
  store.saveSettings({ muted: true, lang: null });
  await store.flushed();
  assert.equal(JSON.parse(newer.raw()).settings.theme, 'sepia');
});

test('a choice made while the save could not be read is merged in once it can', () => {
  const stored = { version: 1, games: {}, settings: { muted: false, lang: 'nl', theme: 'light' }, purchase: { owned: false } };
  const session = { games: {}, settings: { muted: false, lang: 'nl', theme: 'dark' }, purchase: { owned: false } };
  assert.equal(store.mergeSaves(stored, session, true).settings.theme, 'dark');
  assert.equal(store.mergeSaves(stored, session, false).settings.theme, 'light', 'untouched in the session: the stored one');
  assert.equal(store.mergeSaves(stored, { ...session, settings: { muted: true, lang: 'nl' } }, true).settings.theme, 'light');
});

test('the choice never travels in Voortgang overzetten: a phone and a tablet each keep their own', () => {
  const out = sanitizePayload({ v: 1, games: {}, settings: { muted: true, lang: 'nl', theme: 'dark' } });
  assert.equal('theme' in out.settings, false);
});

// ---- the page ----

test('Settings: the block ships hidden with three buttons and their words in every language; the flag is waiting', () => {
  const html = read('web/index.html');
  const block = /<div id="setting-theme" class="setting" hidden>([\s\S]*?)<\/div>\s*<\/div>/.exec(html);
  assert.ok(block, 'the Licht of donker block, shipped hidden');
  assert.deepEqual([...block[1].matchAll(/data-theme-choice="(\w+)"/g)].map((m) => m[1]), ['auto', 'light', 'dark']);
  assert.match(read('web/js/release.js'), /'donker-instelling': 'test',/);
  assert.match(read('web/js/main.js'), /\$\('#setting-theme'\)\.hidden = !isOn\('donker-instelling'\)/);
});

test('the dark look lives only under :root[data-theme="dark"]: no prefers-color-scheme in any stylesheet (the flag decides)', () => {
  const sheets = ['web/css/style.css', 'web/css/splash.css', 'web/css/groot.css'];
  for (const s of sheets) assert.doesNotMatch(read(s), /prefers-color-scheme/, s);
  assert.match(read('web/index.html'), /<meta name="color-scheme" content="light">/, 'the page ships light, as before');
});

// the same rules as tests/brand.test.js, for the dark tokens
function darkTokens() {
  const css = read('web/css/style.css');
  const at = css.indexOf(':root[data-theme="dark"] {');
  assert.ok(at > 0, 'the dark block');
  const block = css.slice(at, css.indexOf('\n}', at));
  const out = {};
  for (const [, name, val] of block.matchAll(/--bz-([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) out[name] = val.toLowerCase();
  return out;
}
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('the dark tokens keep the contrast rules: text 4.5:1 on the page, the cards and the tint; accents 3:1; group ink 4.5:1 on its tint', () => {
  const t = darkTokens();
  const bgs = [t.base, t.surface, t['brand-tint']];
  for (const k of ['ink', 'ink-soft', 'ink-quiet', 'brand', 'brand-dark']) {
    for (const bg of bgs) assert.ok(ratio(t[k], bg) >= 4.5, `${k} on ${bg}: ${ratio(t[k], bg).toFixed(2)}`);
  }
  assert.ok(ratio(t['on-brand'], t.brand) >= 4.5, 'text on the brand button');
  assert.ok(ratio(t['on-accent'], '#f08a5e') >= 4.5, 'ink on the accent button');
  for (const g of ['learning', 'puzzles', 'board', 'creative', 'action']) {
    for (const bg of [t.base, t.surface]) assert.ok(ratio(t[`${g}-acc`], bg) >= 3, `${g} accent on ${bg}`);
    for (const bg of [t[`${g}-tint`], t.base, t.surface]) assert.ok(ratio(t[`${g}-ink`], bg) >= 4.5, `${g} ink on ${bg}`);
  }
  assert.equal(t.base, THEME_COLOR.dark, "the browser bar's colour is the dark page");
  assert.match(read('web/css/splash.css'), new RegExp(`html\\[data-theme="dark"\\][^{]*\\{ background: ${t.base}; \\}`), 'the splash in the dark page colour');
});
