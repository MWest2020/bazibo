import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readHidden, shownSections, canHide, setSection, readOrder, orderedSections, moveSection, canMove, isDefaultOrder, noteSwitches, applySwitches } from '../web/js/sections.js';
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

// ---------- Volgorde (flag 'ouders-volgorde'; Mark's chat of 24 Dec 2026: "en kan een ouder de sectie al ordenen?") ----------

test('the order: empty is the default; a stored order is followed, a section it does not name stands behind the one before it', () => {
  assert.deepEqual(orderedSections(ALL, []), ALL);
  assert.deepEqual(orderedSections(ALL, undefined), ALL);
  assert.deepEqual(orderedSections(ALL, ['action', 'creative', 'board', 'puzzles', 'books', 'learning']), ['action', 'creative', 'board', 'puzzles', 'books', 'learning']);
  // Boekenplank's flag off: not there, the rest in the stored order
  const noBooks = ALL.filter((x) => x !== 'books');
  assert.deepEqual(orderedSections(noBooks, ['action', 'books', 'learning']), ['action', 'learning', 'puzzles', 'board', 'creative']);
  // a section the list does not name at the front goes first (no section before it)
  assert.deepEqual(orderedSections(['learning', 'books', 'puzzles'], ['puzzles']), ['learning', 'books', 'puzzles']);
  assert.ok(isDefaultOrder(ALL, []) && isDefaultOrder(ALL, ALL) && !isDefaultOrder(ALL, ['books', 'learning']));
});

test('reading the order: section-like ids, each once, at most 16; an id this version does not know keeps its place', () => {
  for (const raw of [undefined, null, 'action', 3, { 0: 'action' }]) assert.deepEqual(readOrder(raw), []);
  assert.deepEqual(readOrder(['action', 'action', 'ruimte', '__proto__', 7, 'Board', 'x'.repeat(40), 'board']), ['action', 'ruimte', 'board']);
  assert.equal(readOrder(Array.from({ length: 40 }, (_, i) => `s${i}`)).length, 16);
});

test('moving: one place up or down among the sections there now; the top cannot go up nor the bottom down', () => {
  let order = [];
  assert.equal(canMove(ALL, order, 'learning', -1), false);
  assert.equal(canMove(ALL, order, 'action', 1), false);
  assert.equal(canMove(ALL, order, 'creative', -1), true);
  assert.deepEqual(moveSection(ALL, order, 'learning', -1), [], 'the top cannot go up: nothing changes');
  order = moveSection(ALL, order, 'creative', -1);
  assert.deepEqual(order, ['learning', 'books', 'puzzles', 'creative', 'board', 'action']);
  order = moveSection(ALL, order, 'creative', -1);
  order = moveSection(ALL, order, 'creative', -1);
  order = moveSection(ALL, order, 'creative', -1);
  assert.deepEqual(orderedSections(ALL, order), ['creative', 'learning', 'books', 'puzzles', 'board', 'action']);
  order = moveSection(ALL, order, 'learning', 1);
  assert.deepEqual(orderedSections(ALL, order), ['creative', 'books', 'learning', 'puzzles', 'board', 'action']);
  assert.deepEqual(moveSection(ALL, order, 'zzz', 1), order, 'not a section there: nothing');
  assert.deepEqual(moveSection(ALL, order, 'books', 2), order, 'one place at a time');
});

test('moving with a section not there now: it keeps its place in the list and comes back there', () => {
  const noBooks = ALL.filter((x) => x !== 'books');
  let order = ['books', 'action', 'learning'];
  order = moveSection(noBooks, order, 'learning', -1); // learning and action change places, books stays first
  assert.deepEqual(order.slice(0, 3), ['books', 'learning', 'action']);
  assert.deepEqual(orderedSections(ALL, order).slice(0, 3), ['books', 'learning', 'action']);
  // a new section (Tekenen, its flag on) behind Creatief wherever Creatief is
  const withDrawing = ['learning', 'books', 'puzzles', 'board', 'creative', 'tekenen', 'action'];
  assert.deepEqual(orderedSections(withDrawing, ['creative', 'learning', 'books', 'puzzles', 'board', 'action']), ['creative', 'tekenen', 'learning', 'books', 'puzzles', 'board', 'action']);
  assert.deepEqual(orderedSections(withDrawing, moveSection(withDrawing, [], 'tekenen', 1)), ['learning', 'books', 'puzzles', 'board', 'creative', 'action', 'tekenen']);
});

test('the order persists on this device in settings.sectionOrder, never in a transfer; a session that could not read the save keeps its choice', async () => {
  const m = new Map();
  const ls = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadSectionOrder(), []);
  store.saveSectionOrder(['action', 'learning', 7, 'action']);
  store.saveSectionsMet(['tekenen']);
  await store.flushed();
  assert.deepEqual(JSON.parse(m.get(store.SAVE_KEY)).settings.sectionOrder, ['action', 'learning']);
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadSectionOrder(), ['action', 'learning']);
  assert.deepEqual(store.loadSectionsMet(), ['tekenen']);
  const sent = payloadOf(store.snapshot()).settings;
  assert.equal('sectionOrder' in sent || 'sectionsMet' in sent, false, 'Voortgang overzetten does not carry them');
  store.saveSectionOrder([]);
  await store.flushed();
  assert.deepEqual(store.loadSectionOrder(), []);
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en', sectionOrder: ['board'], sectionsMet: ['tekenen'] }, purchase: {} };
  const merged = store.mergeSaves(stored, { games: {}, settings: { sectionOrder: ['action'], sectionsMet: ['tekenen'] } }, false).settings;
  assert.deepEqual(merged.sectionOrder, ['action']);
  assert.deepEqual(merged.sectionsMet, ['tekenen'], 'the stored step stays as it was');
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: {} }, false).settings.sectionOrder, ['board']);
});

test("the flag 'ouders-volgorde': live since Mark's mail of 25 Dec 2026 (\"Top. Mag live\"), set up only with it on, real buttons with names, nothing outside the save", () => {
  assert.equal(RELEASE['ouders-volgorde'], true);
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /order: isOn\('ouders-volgorde'\) \? \{ get: \(\) => store\.loadSectionOrder\(\), set: \(list\) => store\.saveSectionOrder\(list, \{ parent: true \}\)/);
  assert.match(main, /function orderHome\(\) \{\n  if \(!sectionsUi\?\.order\) return false;/, 'without the flag the home screen keeps the default order');
  assert.match(main, /if \(fav\) box\.prepend\(fav\);/, 'Mijn spelletjes stays on top');
  const ui = readFileSync(new URL('../web/js/sections-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /b\.type = 'button';\n\s+b\.className = 'btn icon sections-move-btn';/);
  assert.match(ui, /b\.setAttribute\('aria-label', t\(`sections\.order\.\$\{dir\}`, \{ name: t\(group\.titleKey\) \}\)\)/);
  // drag and drop (Mark's mail of 24 Dec 2026, 19:30) by pointer events on a grip, never HTML5 drag (no touch) and never
  // drag only: the grip is hidden from screen readers, Omhoog / Omlaag stay the way for the keyboard
  assert.doesNotMatch(ui, /draggable|dragstart/, 'no HTML5 drag');
  assert.match(ui, /grip\.setAttribute\('aria-hidden', 'true'\);/);
  assert.match(ui, /list\.addEventListener\('pointerdown'/);
  assert.match(ui, /const next = placeSection\(ids, order\.get\(\), id, to\);\n\s+order\.set\(next\);/);
});

test('drag and drop (placeSection): a section to any place in one go, the same as that many moves; out of range is the end', async () => {
  const { placeSection } = await import('../web/js/sections.js');
  const present = ['learning', 'books', 'puzzles', 'board', 'creative', 'action'];
  assert.deepEqual(orderedSections(present, placeSection(present, [], 'action', 0)), ['action', 'learning', 'books', 'puzzles', 'board', 'creative']);
  assert.deepEqual(orderedSections(present, placeSection(present, [], 'learning', 3)), ['books', 'puzzles', 'board', 'learning', 'creative', 'action']);
  assert.deepEqual(orderedSections(present, placeSection(present, [], 'books', 99)), ['learning', 'puzzles', 'board', 'creative', 'action', 'books']);
  assert.deepEqual(placeSection(present, ['board'], 'nope', 0), ['board'], 'not a section there: nothing changes');
  // a section not there now (tekenen, its flag off) keeps its place in the stored list
  const stored = ['tekenen', 'action', 'learning'];
  const next = placeSection(present, stored, 'board', 0);
  assert.ok(next.includes('tekenen'));
  assert.equal(orderedSections(present, next)[0], 'board');
  // the same as moving one place at a time
  let step = [];
  for (let i = 0; i < 4; i++) step = moveSection(present, step, 'action', -1);
  assert.deepEqual(orderedSections(present, placeSection(present, [], 'action', 1)), orderedSections(present, step));
});

// the review before 'secties-v2' went live (25 Dec 2026, MED 1): a parent's switch in a session that could not read the
// save started from an empty list; carried over whole, it switched the stored "off"s back on (Creatief, Tekenen, Muziek,
// Vrij spelen) and the migration then showed Papegaai and Lachspiegel again. Only what the parent changed is applied now.
test("review before live: a switch made while the save could not be read changes only that section of the stored list", async () => {
  const { migrateSections } = await import('../web/js/section-map.js');
  const v2 = (f) => f === 'secties-v2';
  const switches = noteSwitches(new Map(), [], ['action']);
  assert.deepEqual([...switches], [['action', true]]);
  noteSwitches(switches, ['action'], ['action', 'board']);
  noteSwitches(switches, ['action', 'board'], ['action']);
  assert.deepEqual([...switches], [['action', true], ['board', false]], 'the last change of an id wins');
  const stored = ['creative', 'tekenen', 'muziek', 'vrij'];
  const merged = applySwitches(stored, switches);
  assert.deepEqual(merged, ['creative', 'tekenen', 'muziek', 'vrij', 'action']);
  assert.deepEqual(applySwitches(['muziek', 'board'], new Map([['muziek', false]])), ['board'], 'a switch on: only that one');
  assert.deepEqual(applySwitches(undefined, new Map()), []);
  // what the adopt hook then runs: the kept games stay kept (no Creatief "on again")
  const met = migrateSections({ hidden: merged, met: ['rekenen', 'taal', 'wereld', 'ik', 'tekenen', 'muziek', 'vrij'], order: [], hiddenGames: ['papegaai', 'lachspiegel'], base: ['creative'] }, v2);
  assert.ok(met.hiddenGames.includes('papegaai') && met.hiddenGames.includes('lachspiegel'), `kept: ${met.hiddenGames}`);
  assert.ok(['creative', 'tekenen', 'muziek', 'vrij', 'action'].every((id) => met.hidden.includes(id)), `hidden: ${met.hidden}`);
  // main.js: while the read failed only the switches are noted (not a parent's whole list), applied after the migration
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /if \(store\.readFailed\(\)\) \{\n[^}]*noteSwitches\(pendingSwitches, before, list\);[^}]*store\.saveHiddenSections\(storeHidden\(list, isOn, undefined, store\.loadHiddenSections\(\)\), known\);\n\s*return;/);
  assert.match(main, /meetNewSections\(\);\n\s*applyPendingSwitches\(\);/);
  assert.match(main, /applySwitches\(effectiveHidden\(store\.loadHiddenSections\(\), isOn\), pendingSwitches\)/);
});

// found while going live (25 Dec 2026): with Mijn spelletjes killed ('home-mijn-spelletjes' false) Volgorde must not say
// that Mijn spelletjes stays on top; its sentence is a key of its own, said only with the flag on
test("Volgorde says 'Mijn spelletjes blijft altijd bovenaan' only while Mijn spelletjes is there", async () => {
  const { STRINGS } = await import('../web/js/i18n.js').catch(() => ({}));
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /flag: 'ouders-volgorde', mine: isOn\('home-mijn-spelletjes'\) \}/);
  const ui = readFileSync(new URL('../web/js/sections-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /order\.mine \? `\$\{t\('sections\.order\.text'\)\} \$\{t\('sections\.order\.mine'\)\}` : t\('sections\.order\.text'\)/);
  const i18n = readFileSync(new URL('../web/js/i18n.js', import.meta.url), 'utf8');
  const texts = [...i18n.matchAll(/'sections\.order\.text': '([^']*)'/g)].map((m) => m[1]);
  const mines = [...i18n.matchAll(/'sections\.order\.mine': '([^']*)'/g)].map((m) => m[1]);
  assert.equal(texts.length, 8);
  assert.equal(mines.length, 8);
  for (const t of texts) assert.doesNotMatch(t, /Mijn spelletjes|My games|Meine Spiele|Mes jeux|Mis juegos|Moje hry|Mina spel|Oyunlarım/, t);
  void STRINGS;
});

// Single games (flag 'ouders-spellen'; Mark's mail of 26 Dec 2026: "een spelletje wel of niet te tonen? Dan maximale grip ouders.")
import { readGamesOff, canHideGame, setGame } from '../web/js/sections.js';

test('single games: a clean list, on and off, never the last game that shows, apart from the sections', () => {
  assert.deepEqual(readGamesOff(['memory', 'memory', 3, 'Bad!', 'legpuzzel', 'nieuwspel']), ['memory', 'legpuzzel', 'nieuwspel'], 'an unknown id stays (a newer version)');
  assert.deepEqual(readGamesOff(null), []);
  assert.deepEqual(setGame([], 'memory', false, ['memory', 'schuif']), ['memory']);
  assert.deepEqual(setGame(['memory'], 'memory', false, ['schuif']), ['memory'], 'twice off is once');
  assert.deepEqual(setGame(['memory'], 'memory', true), []);
  assert.deepEqual(setGame([], 'schuif', false, ['schuif']), [], 'the last game that shows stays');
  assert.equal(canHideGame(['schuif'], 'schuif'), false);
  assert.equal(canHideGame(['schuif', 'memory'], 'schuif'), true);
  assert.equal(canHideGame(['memory'], 'schuif'), false, 'a game not showing cannot be switched off from here');
});

test("single games: main.js hides a game switched off on the home screen and keeps no other game opening it; the list survives a section's off and on", () => {
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /keptOff\(tile\.dataset\.game\) \|\| gameOff\(tile\.dataset\.game\)/);
  assert.match(main, /if \(ageOff\(id\) \|\| keptOff\(id\) \|\| gameOff\(id\)\) return true;/);
  assert.match(main, /function gameOff\(id\) \{\n  return GAMES_FLAG_ON\(\) && !gamesOffIgnored && readGamesOff\(store\.loadGamesOff\(\)\)\.includes\(id\);/);
  assert.match(main, /const GAMES_FLAG_ON = \(\) => !!sectionsUi && isOn\(GAMES_FLAG\);/);
  // never an empty home screen because of games switched off; switches after a failed read go onto the list as read
  assert.match(main, /gamesOffIgnored = true;/);
  assert.match(main, /const next = applySwitches\(readGamesOff\(store\.loadGamesOff\(\)\), pendingGameSwitches\);/);
  // the sections' switches never touch the list of single games
  const block = main.slice(main.indexOf('const sectionsStore = {'), main.indexOf('const pendingSwitches'));
  assert.ok(!block.includes('GamesOff'), 'sectionsStore leaves settings.gamesOff alone');
  const storage = readFileSync(new URL('../web/js/storage.js', import.meta.url), 'utf8');
  assert.match(storage, /export function saveGamesOff/);
  const transfer = readFileSync(new URL('../web/js/transfer.js', import.meta.url), 'utf8');
  assert.ok(!transfer.includes('gamesOff'), 'never in a transfer');
});
