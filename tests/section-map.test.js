// The sections of the home screen as data (web/js/section-map.js): the layout of every flag off is GROUPS and meta.js
// `group`, exactly as before; 'sectie-tekenen' (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo
// een aparte sectie moet worden? niet enkel creatieve?") adds Tekenen after Creatief with the drawing games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUTS, sectionsFor, groupOf, activeLayouts, migrateSections, ALL_SECTION_IDS, flagOfSection } from '../web/js/section-map.js';
import { GAMES, GROUPS } from '../web/js/games.js';
import { RELEASE } from '../web/js/release.js';
import { readHidden, shownSections, orderedSections } from '../web/js/sections.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const off = () => false;
const only = (...flags) => (f) => flags.includes(f);
const DRAWING = ['kleuren', 'tekenen', 'tekenles', 'verf', 'puntjes'];

test("flag off: the sections and every game's section are exactly GROUPS and meta.js group", () => {
  assert.deepEqual(sectionsFor(off), GROUPS.map((g) => ({ id: g.id, titleKey: g.titleKey })));
  for (const g of GAMES) assert.equal(groupOf(g, off), g.group, g.id);
  assert.deepEqual(activeLayouts(off), []);
  // the games keep their group in meta.js: a kill of the flag puts them back at once
  for (const id of ['kleuren', 'tekenen', 'tekenles', 'verf']) assert.equal(GAMES.find((g) => g.id === id).group, 'creative', id);
  assert.equal(GAMES.find((g) => g.id === 'puntjes').group, 'learning');
});

test("'sectie-tekenen' on: Tekenen right after Creatief, with Tekenen, Tekenles, Kleurplaten, Verf mengen and Verbind de puntjes", () => {
  const on = only('sectie-tekenen');
  assert.deepEqual(sectionsFor(on).map((g) => g.id), ['learning', 'books', 'puzzles', 'board', 'creative', 'drawing', 'action']);
  assert.equal(sectionsFor(on).find((g) => g.id === 'drawing').titleKey, 'home.group.drawing');
  const inDrawing = GAMES.filter((g) => groupOf(g, on) === 'drawing').map((g) => g.id).sort();
  assert.deepEqual(inDrawing, [...DRAWING].sort());
  assert.equal(groupOf(GAMES.find((g) => g.id === 'elastiek'), on), 'learning', 'Elastiekbord stays in Leren');
  // everything else where it was, and Creatief keeps its other games
  for (const g of GAMES) if (!DRAWING.includes(g.id)) assert.equal(groupOf(g, on), g.group, g.id);
  assert.ok(GAMES.some((g) => groupOf(g, on) === 'creative'), 'Creatief is not left empty');
  // every game lands in a section that is there
  const ids = sectionsFor(on).map((g) => g.id);
  for (const g of GAMES) assert.ok(ids.includes(groupOf(g, on)), g.id);
});

test('the layouts are data: a later restructure (sections removed, two behind one anchor, a later move wins) needs no code', () => {
  const layouts = [
    ...LAYOUTS,
    {
      flag: 'x',
      remove: ['learning'],
      sections: [
        { id: 'counting', titleKey: 'k1', after: 'books', from: ['learning'] },
        { id: 'letters', titleKey: 'k2', after: 'books', from: ['learning'] },
      ],
      games: { klok: 'counting', letters: 'letters', puntjes: 'counting' },
    },
  ];
  const on = only('sectie-tekenen', 'x');
  assert.deepEqual(sectionsFor(on, layouts).map((g) => g.id), ['books', 'counting', 'letters', 'puzzles', 'board', 'creative', 'drawing', 'action']);
  assert.equal(groupOf({ id: 'puntjes', group: 'learning' }, on, layouts), 'counting', 'the later layout wins');
  assert.equal(groupOf({ id: 'puntjes', group: 'learning' }, only('sectie-tekenen'), layouts), 'drawing');
  assert.equal(groupOf({ id: 'klok', group: 'learning' }, only('x'), layouts), 'counting');
  // a section with no anchor there goes to the end
  assert.deepEqual(sectionsFor(only('y'), [{ flag: 'y', sections: [{ id: 'z', titleKey: 'k', after: 'nope' }], games: {} }]).map((g) => g.id).at(-1), 'z');
  // migration from several old sections: off only when every one was off
  const m = (hidden) => migrateSections({ hidden, met: [] }, only('x'), layouts).hidden;
  assert.deepEqual(m(['learning']), ['learning', 'counting', 'letters']);
  assert.deepEqual(m([]), []);
});

test('every layout: a known flag in RELEASE, one line each (killable), sections with a title in i18n, games that exist', () => {
  const i18n = read('web/js/i18n.js');
  const ids = new Set(GAMES.map((g) => g.id));
  const groups = new Set(GROUPS.map((g) => g.id));
  for (const l of LAYOUTS) {
    assert.ok(l.flag in RELEASE, `${l.flag} is a release flag`);
    assert.match(read('web/js/release.js'), new RegExp(`^  '${l.flag}': (true|false|'test'),`, 'm'));
    for (const s of l.sections) {
      assert.ok(!groups.has(s.id), `${s.id} is a new id, never one of GROUPS`);
      assert.equal((i18n.match(new RegExp(`'${s.titleKey}':`, 'g')) || []).length, 8, `${s.titleKey} in all eight languages`);
      assert.ok(groups.has(s.after), `${s.id} stands behind a section of GROUPS`);
      for (const f of s.from || []) assert.ok(groups.has(f));
      assert.equal(flagOfSection(s.id), l.flag);
    }
    for (const id of Object.keys(l.games)) assert.ok(ids.has(id), `${id} is a game`);
  }
  assert.equal(flagOfSection('creative'), null);
  assert.deepEqual(ALL_SECTION_IDS, [...GROUPS.map((g) => g.id), 'drawing']);
  assert.equal(RELEASE['sectie-tekenen'], 'test', "'test' until Mark says live");
});

test('the first start with Tekenen: a parent who had switched Creatief off finds Tekenen off too, once', () => {
  const on = only('sectie-tekenen');
  let r = migrateSections({ hidden: ['creative', 'action'], met: [] }, on);
  assert.deepEqual(r, { hidden: ['creative', 'action', 'drawing'], met: ['drawing'], changed: true });
  // once: a parent who then switches Tekenen on again keeps it on
  r = migrateSections({ hidden: ['creative', 'action'], met: r.met }, on);
  assert.deepEqual(r, { hidden: ['creative', 'action'], met: ['drawing'], changed: false });
  // Creatief on: Tekenen on
  assert.deepEqual(migrateSections({ hidden: ['action'], met: [] }, on).hidden, ['action']);
  // the flag off: nothing happens, nothing is met (it waits for the day the flag is on)
  assert.deepEqual(migrateSections({ hidden: ['creative'], met: [] }, off), { hidden: ['creative'], met: [], changed: false });
  // junk in the save
  assert.deepEqual(migrateSections({ hidden: 'creative', met: 7 }, on), { hidden: [], met: ['drawing'], changed: true });
});

test('a stored choice for Tekenen while the flag is off does nothing, and comes back with it', () => {
  // the list keeps 'drawing' (a known id), but it is no section of the home screen then
  assert.deepEqual(readHidden(['drawing', 'action']), ['drawing', 'action']);
  const present = sectionsFor(off).map((g) => g.id);
  assert.deepEqual(shownSections(present, ['drawing', 'action']), present.filter((x) => x !== 'action'));
  // and a stored order without Tekenen puts it right behind Creatief, wherever Creatief stands
  const now = sectionsFor(only('sectie-tekenen')).map((g) => g.id);
  assert.deepEqual(orderedSections(now, ['creative', 'learning', 'books', 'puzzles', 'board', 'action']), ['creative', 'drawing', 'learning', 'books', 'puzzles', 'board', 'action']);
});

test('main.js asks section-map.js for a game\'s section everywhere (no `.group` of a game read directly)', () => {
  const main = read('web/js/main.js');
  assert.doesNotMatch(main, /\bg\.group\b|game\.group\b|\)\?\.group\b/, 'every game section through sectionOf()');
  assert.match(main, /const SECTIONS = sectionsFor\(isOn\);/);
  assert.doesNotMatch(main, /import \{[^}]*\bGROUPS\b[^}]*\} from '\.\/games\.js'/, 'the sections through SECTIONS, never GROUPS itself');
  const site = read('tools/gen-site.mjs');
  assert.match(site, /group: groupOf\(g, \(f\) => textOn\(f\)\)/, 'the website rows follow the app (players: the flag off)');
});
