import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readHidden, shownSections, canHide, setSection } from '../web/js/sections.js';
import { GROUPS } from '../web/js/games.js';
import { RELEASE } from '../web/js/release.js';
import { GROUPS as TILE_GROUPS } from '../web/js/settings-tiles.js';
import * as store from '../web/js/storage.js';
import { payloadOf } from '../web/js/transfer.js';

// Onderdelen op het beginscherm (Mark's mail of 14 Dec 2026: "in instellignen de mogelijkheid hele secties aan /
// uit te zetten voor ouders"), behind the release flag 'ouders-secties'.

const ALL = GROUPS.map((g) => g.id);

test('the sections are the home groups: Leren, Boekenplank, Puzzels, Bordspellen, Creatief, Actie', () => {
  assert.deepEqual(ALL, ['learning', 'books', 'puzzles', 'board', 'creative', 'action']);
});

test('reading: known section ids only, each once, in order; anything else is an empty list', () => {
  for (const raw of [undefined, null, 'action', 3, { 0: 'action' }]) assert.deepEqual(readHidden(raw), []);
  assert.deepEqual(readHidden(['action', 'action', 'mine', 'other', '__proto__', 7, 'board']), ['action', 'board']);
});

test('switching off and on: a new list, never the last section that shows', () => {
  let hidden = [];
  hidden = setSection(ALL, hidden, 'action', false);
  assert.deepEqual(hidden, ['action']);
  hidden = setSection(ALL, hidden, 'action', false);
  assert.deepEqual(hidden, ['action'], 'twice off is once off');
  for (const id of ['learning', 'books', 'puzzles', 'board']) hidden = setSection(ALL, hidden, id, false);
  assert.deepEqual(shownSections(ALL, hidden), ['creative']);
  assert.equal(canHide(ALL, hidden, 'creative'), false, 'the last one stays on');
  assert.deepEqual(setSection(ALL, hidden, 'creative', false), hidden, 'switching off the last one changes nothing');
  hidden = setSection(ALL, hidden, 'books', true);
  assert.deepEqual(hidden, ['action', 'learning', 'puzzles', 'board']);
  assert.equal(canHide(ALL, hidden, 'creative'), true, 'with another one on it may go');
  assert.equal(canHide(ALL, hidden, 'zzz'), false, 'not a section of the home screen');
});

test('never an empty home screen: a stored list that would hide every section that is there shows them all', () => {
  // e.g. Boekenplank was the one left on and its flag went off, or the language hides a section's games
  const present = ['learning', 'puzzles'];
  assert.deepEqual(shownSections(present, ['learning', 'puzzles']), present);
  assert.deepEqual(shownSections(present, ['learning']), ['puzzles']);
  assert.deepEqual(shownSections([], ['learning']), []);
});

test('a list that hides every section there now (all shown again): each switch works from what the parent sees', () => {
  const present = ['learning', 'puzzles', 'board'];
  const all = ['learning', 'puzzles', 'board', 'books']; // books: a shelf whose flag went off meanwhile
  assert.deepEqual(shownSections(present, all), present, 'they all show');
  assert.deepEqual(setSection(present, all, 'puzzles', false), ['books', 'puzzles'], 'Uit hides only that one');
  assert.deepEqual(setSection(present, all, 'learning', true), ['books'], 'Aan keeps every one on');
  assert.equal(canHide(present, all, 'board'), true);
});

test('persist: on this device in settings.hiddenSections, kept over a restart, never in a transfer; an unknown id stays', async () => {
  const m = new Map();
  const ls = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadHiddenSections(), []);
  store.saveSettings({ muted: true, lang: 'nl' });
  store.saveHiddenSections(['action', 'books'], ALL);
  await store.flushed();
  assert.deepEqual(JSON.parse(m.get(store.SAVE_KEY)).settings, { muted: true, lang: 'nl', hiddenSections: ['action', 'books'] });
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadHiddenSections(), ['action', 'books']);
  assert.equal('hiddenSections' in payloadOf(store.snapshot()).settings, false, 'Voortgang overzetten does not carry it');
  // a newer version's section stays switched off when this version writes the list again (rollback safety)
  m.set(store.SAVE_KEY, JSON.stringify({ version: 1, games: {}, settings: { hiddenSections: ['ruimte', 'action'] }, purchase: {} }));
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(readHidden(store.loadHiddenSections()), ['action']);
  store.saveHiddenSections([], ALL);
  await store.flushed();
  assert.deepEqual(JSON.parse(m.get(store.SAVE_KEY)).settings.hiddenSections, ['ruimte']);
});

test('mergeSaves: a choice made in a session that could not read the save is kept', () => {
  store.saveHiddenSections([], ALL); // this version's sections known to storage.js
  const future = { version: 1, games: {}, settings: { hiddenSections: ['ruimte', 'action'] }, purchase: {} };
  assert.deepEqual(store.mergeSaves(future, { games: {}, settings: { hiddenSections: ['board'] } }, false).settings.hiddenSections, ['board', 'ruimte'], "a newer version's section stays off");
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en' }, purchase: {} };
  assert.equal('hiddenSections' in store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: 'nl' } }, false).settings, false);
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: { hiddenSections: ['board'] } }, false).settings, { muted: true, lang: 'en', hiddenSections: ['board'] });
});

test('the release flag: live (true, or false after a kill); with it off nothing is built and no section is switched off', () => {
  // live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06); never back to 'test'
  assert.ok(RELEASE['ouders-secties'] === true || RELEASE['ouders-secties'] === false, 'true, or false after a kill');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /id="(setting-sections|btn-sections|screen-sections)"|Onderdelen/, 'nothing of it ships in the HTML');
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.equal((main.match(/setupSections\(/g) || []).length, 1, 'set up in one place');
  const at = main.indexOf('sectionsUi = setupSections(');
  assert.match(main.slice(main.lastIndexOf('if (', at), at), /^if \(isOn\('ouders-secties'\)\) \{/, 'only with the flag on');
  assert.match(main, /const on = sectionsUi \? shownSections\(/, 'without the screen (flag off) every section shows');
  const ui = readFileSync(new URL('../web/js/sections-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon/, 'only the save, through storage.js');
  assert.match(ui, /askParent\(\(\) => \{/, 'the screen opens only after the parental gate');
});

test('Settings as tiles: a tile for it in Voor ouders that asks a grown-up first', () => {
  const tile = TILE_GROUPS.find((g) => g.id === 'parents').tiles.find((x) => x.id === 'sections');
  assert.ok(tile, 'a tile');
  assert.equal(tile.press, '#btn-sections');
  assert.equal(tile.gate, true);
});
