import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHOICES, NEW_SESSION_MS, REST_MS, calmScreen, createClock, readChoice, resting } from '../web/js/speeltijd.js';
import { RELEASE } from '../web/js/release.js';
import { GROUPS as TILE_GROUPS } from '../web/js/settings-tiles.js';
import { allStrings } from '../web/js/i18n.js';
import * as store from '../web/js/storage.js';
import { payloadOf, sanitizePayload, mergeTransfer, replaceTransfer } from '../web/js/transfer.js';
import { backAction } from '../web/js/back.js';

// Rustig stoppen (#417; the default "stoppen ja" to the question in mail 1a27545f3edad678, 14 Dec 2026), behind the
// release flag 'ouders-speeltijd'.

const MIN = 60 * 1000;
function fakeNow(start = 1_000_000) {
  let t = start;
  const now = () => t;
  now.add = (ms) => (t += ms);
  return now;
}

test("the release flag: live; set up in one place, only with the flag on; nothing in the HTML", () => {
  assert.ok(RELEASE['ouders-speeltijd'] === true || RELEASE['ouders-speeltijd'] === false, "live since Mark's \"alles mag live\" (15 Dec 2026, with its hourglass #443), or false after a kill");
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.equal((main.match(/setupSpeeltijd\(/g) || []).length, 1);
  const at = main.indexOf('speeltijd = setupSpeeltijd(');
  assert.match(main.slice(main.lastIndexOf('if (', at), at), /^if \(isOn\('ouders-speeltijd'\)\) \{/);
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html.replace(/<link rel="modulepreload"[^>]*>/g, ''), /speeltijd/i, 'only its module in the preload list');
  const ui = readFileSync(new URL('../web/js/speeltijd-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon/, 'only the save, through storage.js');
  assert.match(ui, /open\.addEventListener\('click', \(\) => \{[\s\S]*?askParent\(\(\) => \{/, 'the choices only after the gate');
  assert.match(ui, /parents\.addEventListener\('click', \(\) => \{[\s\S]*?askParent\(\(\) => \{[\s\S]*?wake\(\);/, 'only a grown-up opens the app again');
  assert.doesNotMatch(ui, /textContent = [^;]*(used\(\)|remaining|countdown)/i, 'no time is ever shown');
  assert.doesNotMatch(ui, /setInterval/, 'nothing runs all the time: one timeout, only with a play time chosen');
  assert.match(ui, /\$\('#overlay'\)\.before\(card\)/, 'the card beside #overlay, so the gate over it stays reachable');
  assert.match(main, /hideSplash\(\);\n\s+speeltijd\?\.start\(\);/, 'the rest checked after the splash');
  assert.match(main, /!speeltijd\?\.sleeping\(\); \/\/ never while/, 'no update reload under the card');
  assert.match(main, /if \(speeltijd\?\.sleeping\(\)\) \{\n[^\n]*\n\s+if \(overlayState\(\) !== 'none'\) hideOverlay\(\);\n\s+return;/, 'Android back never reaches the screens under it');
  assert.equal(backAction({ screen: 'speeltijd' }), 'settings');
});

test('the choices: off, 10, 20, 30 minutes; anything else is off', () => {
  assert.deepEqual([...CHOICES], [0, 10, 20, 30]);
  for (const v of [undefined, null, '20', 15, -10, 20.5, {}]) assert.equal(readChoice(v), 0);
  assert.equal(readChoice(20), 20);
});

test('the clock counts only while visible; a long time away starts a new session', () => {
  const now = fakeNow();
  const clock = createClock({ now });
  now.add(9 * MIN);
  assert.equal(clock.due(10), false);
  clock.visible(false);
  now.add(5 * MIN); // a short break: the time stays
  clock.visible(true);
  assert.equal(clock.used(), 9 * MIN);
  now.add(1 * MIN);
  assert.equal(clock.due(10), true);
  assert.equal(clock.due(0), false, 'off never ends');
  clock.visible(false);
  now.add(NEW_SESSION_MS);
  clock.visible(true);
  assert.equal(clock.used(), 0, 'a new session after a long time away');
  now.add(3 * MIN);
  clock.reset();
  assert.equal(clock.used(), 0);
  clock.visible(true); // twice visible changes nothing
  now.add(MIN);
  assert.equal(clock.used(), MIN);
});

test('the rest after the closing card', () => {
  assert.equal(resting(0, 5), false);
  assert.equal(resting(1000, 1000 + REST_MS - 1), true);
  assert.equal(resting(1000, 1000 + REST_MS), false);
  assert.equal(resting(5000, 1000), false, 'a clock set back does not lock the app');
  assert.equal(resting(NaN, 5), false);
});

test('only calm screens: the home screen, Settings and menus, never a game', () => {
  for (const s of ['home', 'settings', 'levels', 'tafels-menu', 'dogudoku-levels', 'kleuren-list', 'tekenen-list', 'piano-songs', 'drums-list']) assert.equal(calmScreen(s), true, s);
  for (const s of ['game', 'tafels', 'dogudoku', 'kleuren-page', undefined, '']) assert.equal(calmScreen(s), false, String(s));
});

test('stored on this device only, never in a transfer; a merge keeps a choice made meanwhile', () => {
  store.savePlayTime(20);
  assert.equal(store.loadPlayTime(), 20);
  store.savePlayTime('30');
  assert.equal(store.loadPlayTime(), 20, 'only a whole number');
  store.savePlayEnded(123);
  assert.equal(store.loadPlayEnded(), 123);
  const sent = payloadOf(store.snapshot()).settings;
  assert.equal('playTime' in sent || 'playEnded' in sent, false, 'not in Voortgang overzetten');
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en' }, purchase: {} };
  assert.equal('playTime' in store.mergeSaves(stored, { games: {}, settings: {} }, false).settings, false);
  assert.equal(store.mergeSaves(stored, { games: {}, settings: { playTime: 10, playEnded: 7 } }, false).settings.playTime, 10);
  assert.equal(store.mergeSaves(stored, { games: {}, settings: { playEnded: 9 } }, false).settings.playEnded, 9);
  // what comes in from another device never sets them, and the receiver keeps its own
  const evil = { ...payloadOf(store.snapshot()), settings: { muted: false, lang: 'nl', playTime: 30, playEnded: 99 } };
  const clean = sanitizePayload(evil);
  assert.equal('playTime' in (clean.settings || {}) || 'playEnded' in (clean.settings || {}), false);
  const mine = { version: 1, games: {}, settings: { playTime: 10, playEnded: 5 }, purchase: {} };
  for (const merged of [mergeTransfer(mine, clean), replaceTransfer(mine, clean)]) {
    assert.equal(merged.settings.playTime, 10);
    assert.equal(merged.settings.playEnded, 5);
  }
  store.savePlayTime(0);
  store.savePlayEnded(0);
});

test('a tile in Voor ouders that asks a grown-up first; its words in every language, du', () => {
  const tile = TILE_GROUPS.find((g) => g.id === 'parents').tiles.find((x) => x.id === 'speeltijd');
  assert.equal(tile.press, '#btn-speeltijd');
  assert.equal(tile.gate, true);
  const keys = ['title', 'text', 'textOn', 'open', 'lead', 'minutes', 'sleepTitle', 'sleepText', 'parents'].map((k) => `speeltijd.${k}`);
  for (const lang of ['nl', 'en', 'de']) for (const k of [...keys, 'settings.tile.speeltijd', 'settings.tile.speeltijdSub']) assert.ok(allStrings()[lang][k], `${lang} ${k}`);
  for (const k of keys) assert.doesNotMatch(allStrings().de[k], /\bSie\b|\bIhnen\b|\bIhr\b/, k);
});

test('due, then a long time away: a new session, nothing due any more', () => {
  const now = fakeNow();
  const clock = createClock({ now });
  now.add(25 * MIN);
  assert.equal(clock.due(20), true);
  clock.visible(false);
  now.add(NEW_SESSION_MS + MIN);
  clock.visible(true);
  assert.equal(clock.due(20), false);
  const ui = readFileSync(new URL('../web/js/speeltijd-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /\bpending\b/, 'no latched state: due is asked of the clock every time');
  assert.match(ui, /else if \(shown\) check\(\);\n\s+else schedule\(\);/, 'never a card in the background');
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /function offerUnlock\([^\n]*\) \{\n\s+if \(speeltijd\?\.sleeping\(\)\) return;/, 'no offer over the card');
});

// ---------- het zandlopertje ----------
import { sandLeft, minutesLeft, readGlass, glassSvg, GLASS_STEP_MS } from '../web/js/speeltijd.js';

test('zandloper: the sand runs from full to empty with the play clock, and off means full', () => {
  assert.equal(sandLeft(0, 10), 1);
  assert.equal(sandLeft(5 * 60000, 10), 0.5);
  assert.equal(sandLeft(10 * 60000, 10), 0);
  assert.equal(sandLeft(99 * 60000, 10), 0, 'never below empty');
  assert.equal(sandLeft(-5, 10), 1, 'never above full');
  assert.equal(sandLeft(5 * 60000, 0), 1);
  assert.equal(sandLeft(5 * 60000, 7), 1, 'a stored choice that is not one of the choices is off');
  assert.equal(sandLeft(NaN, 20), 1);
  assert.ok(GLASS_STEP_MS >= 10000, 'redrawn slowly, never a ticking counter');
});

test('zandloper: the minutes for the parent round up, and are 0 when the time is up', () => {
  assert.equal(minutesLeft(0, 20), 20);
  assert.equal(minutesLeft(1, 20), 20);
  assert.equal(minutesLeft(60000, 20), 19);
  assert.equal(minutesLeft(19 * 60000 + 1, 20), 1);
  assert.equal(minutesLeft(20 * 60000, 20), 0);
  assert.equal(minutesLeft(25 * 60000, 20), 0);
  assert.equal(minutesLeft(0, 0), 0);
});

test('zandloper: on unless a parent switched it off', () => {
  assert.equal(readGlass(undefined), true);
  assert.equal(readGlass(true), true);
  assert.equal(readGlass(false), false);
  assert.equal(readGlass('nee'), true);
});

test('zandloper: the drawing (no ids, url(#), <use>, styles or text), sand on top only while some is left', () => {
  for (const f of [1, 0.75, 0.5, 0.1, 0]) {
    const svg = glassSvg(f);
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|<text|NaN|undefined/);
    assert.match(svg, /aria-hidden="true"/);
  }
  const sand = (svg) => (svg.match(/fill="#f2b33d"/g) || []).length;
  assert.equal(sand(glassSvg(1)), 1, 'full: only the sand on top');
  assert.equal(sand(glassSvg(0.5)), 2, 'half: on top and below');
  assert.equal(sand(glassSvg(0)), 1, 'empty: only the heap');
  assert.doesNotMatch(glassSvg(1), /stroke="#e0a02e"/, 'no stream before it starts');
  assert.match(glassSvg(0.5), /stroke="#e0a02e"/, 'a thin stream while it runs');
  // the top's level goes down as the sand runs out
  const level = (svg) => Number(svg.match(/<path d="M[\d.]+ ([\d.]+)H[\d.]+L20 27Z"/)[1]);
  assert.ok(level(glassSvg(0.9)) < level(glassSvg(0.5)) && level(glassSvg(0.5)) < level(glassSvg(0.1)));
});

test('zandloper: never more minutes than chosen, and on this device only (never in a transfer)', () => {
  assert.equal(minutesLeft(-5 * 60000, 20), 20);
  store.savePlayGlass(false);
  assert.equal(store.loadPlayGlass(), false);
  store.savePlayGlass('nee');
  assert.equal(store.loadPlayGlass(), false, 'only a yes or no');
  assert.equal('playGlass' in payloadOf(store.snapshot()).settings, false, 'not in Voortgang overzetten');
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'nl' }, purchase: {} };
  assert.equal(store.mergeSaves(stored, { games: {}, settings: { playGlass: false } }, false).settings.playGlass, false, 'a choice made meanwhile wins');
  const clean = sanitizePayload({ ...payloadOf(store.snapshot()), settings: { muted: false, lang: 'nl', playGlass: true } });
  assert.equal('playGlass' in (clean.settings || {}), false);
  const mine = { version: 1, games: {}, settings: { playGlass: false }, purchase: {} };
  for (const merged of [mergeTransfer(mine, clean), replaceTransfer(mine, clean)]) assert.equal(merged.settings.playGlass, false);
  store.savePlayGlass(true);
});

test('zandloper: the parent card and the setting have their words in every language, German says du', () => {
  const all = allStrings();
  for (const lang of ['nl', 'en', 'de']) {
    for (const k of ['glassTitle', 'glassText', 'glassAria', 'left', 'leftOne', 'leftNone']) assert.ok(all[lang][`speeltijd.${k}`], `${lang} speeltijd.${k}`);
    assert.doesNotMatch(all[lang]['speeltijd.glassText'], /\d/, 'no number for the child');
  }
  assert.match(all.de['speeltijd.glassText'], /\bTippe\b/);
  assert.doesNotMatch(Object.values(all.de).filter((v) => typeof v === 'string').join(' '), /\bSie\b/);
  const ui = readFileSync(new URL('../web/js/speeltijd-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /askParent\(\(\) => \{\s*if \(!card\.hidden \|\| !choice\(\)\)/, 'the minutes only behind the gate, and only while a time runs');
  assert.match(ui, /glass\.inert = !\$\('#overlay'\)\.hidden/, 'out of reach under a card');
});

// Mark, 15 Dec 2026, 15:47: "ik vroeg een zandloper als klok. Bijna op: je vriendjes gaan slapen. zandloper leeg.
// spelletje afmaken en daarna: iedereen slaapt."
import { almostOut, yawnSvg, ALMOST_MS } from '../web/js/speeltijd.js';

test('zandloper: almost out only in the last minutes with sand left, never when off', () => {
  assert.equal(ALMOST_MS, 2 * MIN);
  assert.equal(almostOut(0, 10), false);
  assert.equal(almostOut(7.9 * MIN, 10), false);
  assert.equal(almostOut(8 * MIN, 10), true);
  assert.equal(almostOut(9.9 * MIN, 10), true);
  assert.equal(almostOut(10 * MIN, 10), false, 'empty is not almost');
  assert.equal(almostOut(9 * MIN, 0), false);
  assert.equal(almostOut(NaN, 10), false);
});

test('zandloper: the friends yawn (a square, a circle, a triangle), and everyone sleeps on the card, in every language', () => {
  const svg = yawnSvg(['#111111', '#222222', '#333333']);
  assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|<text/);
  assert.match(svg, /aria-hidden="true"/);
  assert.match(svg, /<rect[^>]*fill="#111111"/);
  assert.match(svg, /<circle[^>]*fill="#222222"/);
  assert.match(svg, /<path d="M108 6L128 42H88Z" fill="#333333"/);
  assert.equal((svg.match(/<ellipse/g) || []).length, 3, 'three yawning mouths');
  const all = allStrings();
  assert.equal(all.nl['speeltijd.almost'], 'Je vriendjes gaan bijna slapen.');
  assert.equal(all.nl['speeltijd.sleepTitle'], 'Iedereen slaapt');
  for (const lang of ['nl', 'en', 'de']) {
    for (const k of ['almost', 'sleepTitle', 'sleepText']) assert.ok(all[lang][`speeltijd.${k}`], `${lang} ${k}`);
    assert.doesNotMatch(all[lang]['speeltijd.almost'] + all[lang]['speeltijd.sleepTitle'], /\d/, 'no number for the child');
  }
  const ui = readFileSync(new URL('../web/js/speeltijd-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /almostLive\.setAttribute\('role', 'status'\)/, 'an always-present live region');
  const css = readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.speeltijd-bijna \{[^}]*pointer-events: none/, 'never in the way of a tap');
});
