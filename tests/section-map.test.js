// The sections of the home screen as data (web/js/section-map.js): the layout of every flag off is GROUPS and meta.js
// `group`, exactly as before; 'sectie-tekenen' (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo
// een aparte sectie moet worden? niet enkel creatieve?") adds Tekenen after Creatief with the drawing games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUTS, sectionsFor, groupOf, orderGames, activeLayouts, migrateSections, foldTargets, FOLD_MIN, ALL_SECTION_IDS, flagOfSection, effectiveHidden, storeHidden, oldSections, offInLayoutOff } from '../web/js/section-map.js';
import { GAMES, GROUPS, hiddenForLang, shownHere } from '../web/js/games.js';
import { RELEASE, resolveFlags, released } from '../web/js/release.js';
import { gameShown } from '../web/js/ages.js';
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
  assert.deepEqual(sectionsFor(on).map((g) => g.id), ['learning', 'books', 'puzzles', 'board', 'creative', 'tekenen', 'action']);
  assert.equal(sectionsFor(on).find((g) => g.id === 'tekenen').titleKey, 'home.group.tekenen');
  const inDrawing = GAMES.filter((g) => groupOf(g, on) === 'tekenen').map((g) => g.id).sort();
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
  assert.deepEqual(sectionsFor(on, layouts).map((g) => g.id), ['books', 'counting', 'letters', 'puzzles', 'board', 'creative', 'tekenen', 'action']);
  assert.equal(groupOf({ id: 'puntjes', group: 'learning' }, on, layouts), 'counting', 'the later layout wins');
  assert.equal(groupOf({ id: 'puntjes', group: 'learning' }, only('sectie-tekenen'), layouts), 'tekenen');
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
      const mine = l.sections.map((x) => x.id);
      assert.ok(s.first || groups.has(s.after) || mine.includes(s.after), `${s.id} stands behind a section of GROUPS or of its own layout`);
      for (const f of s.from || []) assert.ok(groups.has(f));
      if (s.fold) assert.ok(groups.has(s.fold) || mine.includes(s.fold), `${s.id} folds into a section that is there`);
      assert.equal(flagOfSection(s.id, only(l.flag)), l.flag);
    }
    for (const id of Object.keys(l.games)) assert.ok(ids.has(id), `${id} is a game`);
    for (const f of l.supersedes || []) assert.ok(LAYOUTS.some((x) => x.flag === f), `${l.flag} supersedes a layout`);
  }
  assert.equal(flagOfSection('creative', off), null);
  assert.equal(flagOfSection('tekenen', off), 'sectie-tekenen', 'not on: the first layout that has it');
  assert.deepEqual(ALL_SECTION_IDS, [...GROUPS.map((g) => g.id), 'tekenen', 'rekenen', 'taal', 'wereld', 'ik', 'muziek', 'vrij', 'buiten']);
  assert.equal(RELEASE['sectie-tekenen'], 'test', "'test' until Mark says live");
  assert.equal(RELEASE['secties-v2'], true, 'live since Mark\'s mail of 25 Dec 2026, 10:31 CET: "Top. Mag live"');
  assert.ok(RELEASE['sectie-buitenspelen'] === 'test' || RELEASE['sectie-buitenspelen'] === false, "'test' until Mark says live");
});

test('the first start with Tekenen: a parent who had switched Creatief off finds Tekenen off too, once', () => {
  const on = only('sectie-tekenen');
  const pick = ({ hidden, met, order, changed }) => ({ hidden, met, order, changed });
  let r = migrateSections({ hidden: ['creative', 'action'], met: [] }, on);
  assert.deepEqual(pick(r), { hidden: ['creative', 'action', 'tekenen'], met: ['tekenen'], order: [], changed: true });
  assert.deepEqual(r.base, ['creative']);
  // once: a parent who then switches Tekenen on again keeps it on
  r = migrateSections({ hidden: ['creative', 'action'], met: r.met, base: r.base }, on);
  assert.deepEqual(pick(r), { hidden: ['creative', 'action'], met: ['tekenen'], order: [], changed: false });
  // Creatief on: Tekenen on
  assert.deepEqual(migrateSections({ hidden: ['action'], met: [] }, on).hidden, ['action']);
  // the flag off: nothing happens, nothing is met (it waits for the day the flag is on)
  assert.deepEqual(migrateSections({ hidden: ['creative'], met: [] }, off), { hidden: ['creative'], met: [], order: [], hiddenGames: [], base: [], changed: false });
  // junk in the save
  assert.deepEqual(pick(migrateSections({ hidden: 'creative', met: 7 }, on)), { hidden: [], met: ['tekenen'], order: [], changed: true });
  // a parent's order: Tekenen right where Creatief stands
  assert.deepEqual(migrateSections({ order: ['creative', 'learning', 'books'] }, on).order, ['creative', 'tekenen', 'learning', 'books']);
});

test('a stored choice for Tekenen while the flag is off does nothing, and comes back with it', () => {
  // the list keeps 'tekenen' (a known id), but it is no section of the home screen then
  assert.deepEqual(readHidden(['tekenen', 'action']), ['tekenen', 'action']);
  const present = sectionsFor(off).map((g) => g.id);
  assert.deepEqual(shownSections(present, ['tekenen', 'action']), present.filter((x) => x !== 'action'));
  // and a stored order without Tekenen puts it right behind Creatief, wherever Creatief stands
  const now = sectionsFor(only('sectie-tekenen')).map((g) => g.id);
  assert.deepEqual(orderedSections(now, ['creative', 'learning', 'books', 'puzzles', 'board', 'action']), ['creative', 'tekenen', 'learning', 'books', 'puzzles', 'board', 'action']);
});

test('main.js asks section-map.js for a game\'s section everywhere (no `.group` of a game read directly)', () => {
  const main = read('web/js/main.js');
  assert.doesNotMatch(main, /\bg\.group\b|game\.group\b|\)\?\.group\b/, 'every game section through sectionOf()');
  assert.match(main, /const SECTIONS = sectionsFor\(isOn\);/);
  assert.doesNotMatch(main, /import \{[^}]*\bGROUPS\b[^}]*\} from '\.\/games\.js'/, 'the sections through SECTIONS, never GROUPS itself');
  const site = read('tools/gen-site.mjs');
  assert.match(site, /group: groupOf\(g, \(f\) => textOn\(f\)\)/, 'the website rows follow the app (players: the flag off)');
});

test('the fold rule: a section with a fold and fewer than FOLD_MIN tiles showing joins its fold section', () => {
  const on = only('sectie-tekenen');
  assert.equal(FOLD_MIN, 3);
  assert.deepEqual(foldTargets({ creative: 10, tekenen: 5 }, on), {});
  assert.deepEqual(foldTargets({ creative: 10, tekenen: 2 }, on), { tekenen: 'creative' });
  assert.deepEqual(foldTargets({ creative: 10, tekenen: 0 }, on), {}, 'nothing showing: the section just hides');
  assert.deepEqual(foldTargets({ tekenen: 2 }, on), {}, 'its fold is not there');
  assert.deepEqual(foldTargets({ creative: 0, tekenen: 2 }, on), {}, 'never into a section with no tiles showing');
  assert.deepEqual(foldTargets({ creative: 10, tekenen: 2 }, off), {}, 'flag off: no fold');
  // a chain, and a loop that never resolves
  const chain = [{ flag: 'x', sections: [{ id: 'a', fold: 'b' }, { id: 'b', fold: 'puzzles' }], games: {} }];
  assert.deepEqual(foldTargets({ a: 1, b: 2, puzzles: 9 }, only('x'), chain), { a: 'puzzles', b: 'puzzles' });
  const loop = [{ flag: 'x', sections: [{ id: 'a', fold: 'b' }, { id: 'b', fold: 'a' }], games: {} }];
  assert.deepEqual(foldTargets({ a: 1, b: 1 }, only('x'), loop), {});
});


// ---------- 'secties-v2': the eleven sections of the sections plan (Mark's mail of 24 Dec 2026, 17:03: "Akkoord. Top!") ----------

const PLAN = JSON.parse(read('docs/design/mockups-2026-12-sections/taxonomy.json')).aanbevolen;
const V2 = LAYOUTS.find((l) => l.flag === 'secties-v2');
// Mark's default order (mail of 25 Dec 2026, 00:05; Bordspellen, not named, right before Actie)
const DEFAULT_V2 = ['tekenen', 'puzzles', 'rekenen', 'taal', 'books', 'ik', 'wereld', 'muziek', 'vrij', 'board', 'action'];
const v2 = only('secties-v2');
const PLAYERS = resolveFlags(RELEASE, false);
const ACCEPT = resolveFlags(RELEASE, true);
// the flags of players (or of the acceptance site) with 'secties-v2' on
const flagsOn = (base) => (f) => released(f, { ...base, 'secties-v2': true });

test("'secties-v2' on: the eleven sections in the proposed default order, every game where taxonomy.json puts it, in its tile order", () => {
  assert.ok(V2, 'the layout is there');
  // the default order: Mark's of 25 Dec 2026, 00:05
  assert.deepEqual(sectionsFor(v2).map((g) => g.id), DEFAULT_V2);
  assert.deepEqual([...V2.order].sort(), PLAN.map(([id]) => id).sort(), 'the plan\'s eleven, each once');
  for (const g of sectionsFor(v2)) assert.equal(g.titleKey, `home.group.${g.id}`);
  // the table is the plan's, exactly: the same games, the same sections, the same order
  assert.deepEqual(Object.entries(V2.games), PLAN.flatMap(([id, , games]) => games.map((g) => [g, id])));
  assert.equal(Object.keys(V2.games).length, GAMES.length, 'every game named once');
  for (const g of GAMES) assert.equal(groupOf(g, v2), V2.games[g.id], g.id);
  for (const [id, , games] of PLAN) assert.deepEqual(orderGames(GAMES, v2).filter((g) => groupOf(g, v2) === id).map((g) => g.id), games, `${id} in its tile order`);
  // the family of each new section is where it came from (the plan's second column), Dit ben ik from three
  for (const [id, family] of PLAN) {
    const s = V2.sections.find((x) => x.id === id);
    if (!s) assert.ok(GROUPS.some((g) => g.id === id), `${id} is a section of before`);
    else if (id === 'ik') assert.deepEqual(s.from, ['learning', 'creative', 'action']);
    else assert.deepEqual(s.from, [family], id);
  }
  // Mark's corrections of the second round
  assert.equal(groupOf(GAMES.find((g) => g.id === 'gevoelens'), v2), 'ik', 'Gevoelens is geen wereld');
  assert.equal(groupOf(GAMES.find((g) => g.id === 'elastiek'), v2), 'puzzles', 'elastiekje is geen rekenen');
  assert.equal(groupOf(GAMES.find((g) => g.id === 'codeer'), v2), 'rekenen', 'learning, niet echt een puzzel');
  // flag off: the order of GAMES, untouched
  assert.deepEqual(orderGames(GAMES, off), GAMES);
});

test("'secties-v2' supersedes 'sectie-tekenen': with both on the layout is secties-v2's alone; a kill of either is coherent", () => {
  const both = only('sectie-tekenen', 'secties-v2');
  assert.deepEqual(activeLayouts(both).map((l) => l.flag), ['secties-v2']);
  assert.deepEqual(sectionsFor(both), sectionsFor(v2));
  for (const g of GAMES) assert.equal(groupOf(g, both), groupOf(g, v2), g.id);
  assert.equal(flagOfSection('tekenen', both), 'secties-v2', "Tekenen's red mark is secties-v2's then");
  assert.equal(flagOfSection('tekenen', only('sectie-tekenen')), 'sectie-tekenen');
  assert.equal(flagOfSection('puzzles', v2), 'secties-v2', 'Puzzels gets games from elsewhere');
  assert.equal(flagOfSection('board', v2), null, 'Bordspellen is as it was');
  // Tekenen has the same five games either way
  const drawing = (on) => GAMES.filter((g) => groupOf(g, on) === 'tekenen').map((g) => g.id).sort();
  assert.deepEqual(drawing(v2), drawing(only('sectie-tekenen')));
  // the fold of 'sectie-tekenen' (Tekenen into Creatief) is gone with Creatief
  assert.deepEqual(foldTargets({ tekenen: 2, muziek: 4, puzzles: 13 }, both), {});
});

test("'secties-v2' migration: Leren off -> Rekenen, Taal, Wereld off; Creatief off -> Tekenen, Muziek, Vrij spelen off; Dit ben ik only when all three of its sections were", () => {
  const m = (hidden, met = []) => migrateSections({ hidden, met }, v2).hidden;
  assert.deepEqual(m(['learning']), ['learning', 'rekenen', 'taal', 'wereld']);
  assert.deepEqual(m(['creative']), ['creative', 'tekenen', 'muziek', 'vrij']);
  assert.deepEqual(m(['learning', 'creative']), ['learning', 'creative', 'rekenen', 'taal', 'wereld', 'tekenen', 'muziek', 'vrij']);
  assert.deepEqual(m(['learning', 'creative', 'action']), ['learning', 'creative', 'action', 'rekenen', 'taal', 'wereld', 'ik', 'tekenen', 'muziek', 'vrij']);
  assert.deepEqual(m(['action']), ['action'], 'Actie off alone: Dit ben ik stays on');
  assert.deepEqual(m(['books', 'board']), ['books', 'board'], 'the sections that stay keep their ids');
  // Tekenen met before ('sectie-tekenen' on acceptance): the parent's word on it holds
  assert.deepEqual(m(['creative'], ['tekenen']), ['creative', 'muziek', 'vrij']);
  assert.deepEqual(migrateSections({ hidden: ['learning'], met: [] }, v2).met, ['rekenen', 'taal', 'wereld', 'ik', 'tekenen', 'muziek', 'vrij']);
  // once: a parent who then switches Taal on again keeps it on
  const first = migrateSections({ hidden: ['learning'], met: [] }, v2);
  const again = migrateSections({ hidden: ['learning', 'rekenen', 'wereld'], met: first.met, base: first.base, hiddenGames: first.hiddenGames }, v2);
  assert.deepEqual([again.hidden, again.changed], [['learning', 'rekenen', 'wereld'], false]);
  // flag off: nothing happens
  assert.deepEqual(migrateSections({ hidden: ['learning'], met: [] }, off), { hidden: ['learning'], met: [], order: [], hiddenGames: [], base: [], changed: false });
});

test("'secties-v2' and a parent's order: the new sections stand where their old one stood, in the plan's order", () => {
  const order = (o, met = []) => migrateSections({ order: o, met }, v2).order;
  const shown = (o) => orderedSections(sectionsFor(v2).map((g) => g.id), o);
  // Actie on top, Creatief before Leren
  const o1 = order(['action', 'creative', 'books', 'learning', 'puzzles', 'board']);
  assert.deepEqual(shown(o1), ['action', 'tekenen', 'muziek', 'vrij', 'books', 'rekenen', 'taal', 'wereld', 'ik', 'puzzles', 'board']);
  // with Tekenen already in it right behind Creatief ('sectie-tekenen' met): Muziek and Vrij spelen behind Tekenen
  const o2 = order(['creative', 'tekenen', 'learning', 'books', 'puzzles', 'board', 'action'], ['tekenen']);
  assert.deepEqual(shown(o2), ['tekenen', 'muziek', 'vrij', 'rekenen', 'taal', 'wereld', 'ik', 'books', 'puzzles', 'board', 'action']);
  // Tekenen moved far from Creatief by the parent: it stays there, Muziek and Vrij spelen take Creatief's place
  const o3 = order(['tekenen', 'learning', 'books', 'puzzles', 'board', 'creative', 'action'], ['tekenen']);
  assert.deepEqual(shown(o3), ['tekenen', 'rekenen', 'taal', 'wereld', 'ik', 'books', 'puzzles', 'board', 'muziek', 'vrij', 'action']);
  // no stored order: the default
  assert.deepEqual(order([]), []);
  assert.deepEqual(shown([]), DEFAULT_V2);
  // and with the flag off again the stored ids of before still work (the new ones are not there then)
  assert.deepEqual(orderedSections(sectionsFor(off).map((g) => g.id), o1), ['action', 'creative', 'books', 'learning', 'puzzles', 'board']);
});

/** { section: tiles that show } as the home screen counts them (main.js foldTiles): the release flags, apps or website,
 *  the language, the ages a parent chose. */
function tileCounts({ on, app = false, lang = 'nl', ages = [] }) {
  const counts = {};
  for (const g of GAMES) {
    if (!released(g.id, Object.fromEntries(Object.keys(RELEASE).map((k) => [k, on(k)]))) || !shownHere(g, app)) continue;
    if (hiddenForLang(g.id, lang, on) || !gameShown(g.id, ages, on)) continue;
    const sec = groupOf(g, on);
    counts[sec] = (counts[sec] || 0) + (g.shelves ? g.booksShown(on).length : 1);
  }
  return counts;
}

test("'secties-v2' fold rule per language: Taal joins Puzzels where fewer than three of its tiles show (fr, es, cs, sv, tr), never elsewhere", () => {
  const players = flagsOn(PLAYERS);
  for (const app of [false, true]) {
    for (const lang of ['nl', 'en', 'de']) {
      const c = tileCounts({ on: players, app, lang });
      assert.deepEqual(foldTargets(c, players), {}, `${lang}${app ? ' app' : ''}: nothing folds`);
      assert.equal(c.taal, 4, `${lang}: Taal has its four`);
      for (const [id] of PLAN) assert.ok(c[id] >= 3, `${lang}${app ? ' app' : ''}: ${id} has ${c[id]}`);
    }
    for (const lang of ['fr', 'es', 'cs', 'sv', 'tr']) {
      const c = tileCounts({ on: players, app, lang });
      assert.equal(c.taal, 1, `${lang}: Taal is Egeltje alone`);
      assert.deepEqual(foldTargets(c, players), { taal: 'puzzles' }, `${lang}${app ? ' app' : ''}`);
      // into Puzzels also when a parent switched it off: Egeltje is off with it, Taal never pops out on its own
      assert.deepEqual(foldTargets(c, players), { taal: 'puzzles' }, `${lang}: Puzzels off`);
    }
  }
  // French with its words (woorden-fr, 'test' on acceptance): Taal stays
  const accept = flagsOn(ACCEPT);
  assert.equal(tileCounts({ on: accept, lang: 'fr' }).taal, 4);
  assert.deepEqual(foldTargets(tileCounts({ on: accept, lang: 'fr' }), accept), {});
  // Dit ben ik in the apps: three (Lachspiegel is for the website only), four on the website
  assert.equal(tileCounts({ on: players, app: true }).ik, 3);
  assert.equal(tileCounts({ on: players }).ik, 4);
  // its fold is Vrij spelen, should it ever run short
  assert.deepEqual(foldTargets({ ik: 2, vrij: 3, puzzles: 13 }, v2), { ik: 'vrij' });
});

test("'secties-v2' with Leeftijden: no section gets thin or empty in any band, in the apps or on the website", () => {
  const players = flagsOn(PLAYERS);
  const bands = [['3-5'], ['6-7'], ['8-10'], ['3-5', '6-7'], ['6-7', '8-10'], []];
  for (const app of [false, true]) {
    for (const ages of bands) {
      const c = tileCounts({ on: players, app, ages });
      for (const [id] of PLAN) assert.ok(c[id] >= 3, `${ages.join('+') || 'all'}${app ? ' app' : ''}: ${id} has ${c[id]}`);
      assert.deepEqual(foldTargets(c, players), {}, `${ages.join('+')}: nothing folds in Dutch`);
    }
  }
  // the counts the plan names
  assert.equal(tileCounts({ on: players, ages: ['3-5'] }).rekenen, 6, 'Tafels drops for 3-5 (Eieren rapen, 3-5, live since 27 Dec 2026)');
  assert.equal(tileCounts({ on: players, ages: ['8-10'] }).taal, 3, 'Letters drops for 8 and up');
  assert.equal(tileCounts({ on: players, ages: ['8-10'] }).puzzles, 14, 'Verstoppertje drops for 8 and up (Trekkerroute, 6-10, live since 27 Dec 2026; Tegeltjes, 3-10, since 30 Dec 2026)');
});

test("'secties-v2' with Alleen gratis spellen: nothing of the layout depends on it (every game keeps its tile, free parts inside)", () => {
  // Alleen gratis spellen hides what is locked inside a game, never a tile (main.js applyFreeChoice); the sections and
  // their counts are the same as without it
  const src = read('web/js/main.js');
  assert.doesNotMatch(src.slice(src.indexOf('function showTilesForLang'), src.indexOf('function foldTiles')), /freeChosen|onlyFree/);
  const players = flagsOn(PLAYERS);
  assert.deepEqual(Object.keys(tileCounts({ on: players })).sort(), PLAN.map(([id]) => id).sort());
});

test("'secties-v2' titles in all eight languages, and the meta.js comments of the moved games say why", () => {
  const i18n = read('web/js/i18n.js');
  for (const [id] of PLAN) assert.equal((i18n.match(new RegExp(`'home.group.${id}':`, 'g')) || []).length, 8, `home.group.${id}`);
  const design = JSON.parse(read('docs/design/mockups-2026-12-sections/design.json')).sections;
  for (const s of design.filter((x) => PLAN.some(([id]) => id === x.id) && !['books', 'puzzles', 'board', 'action'].includes(x.id))) {
    for (const lang of ['nl', 'en', 'de']) assert.ok(i18n.includes(`'home.group.${s.id}': '${s[lang]}',`), `${s.id} ${lang}: ${s[lang]}`);
  }
  for (const [game, why] of [['elastiek', /elastiekje is geen rekenen/], ['beweeg', /Dit ben ik/], ['codeer', /Rekenen/]]) {
    assert.match(read(`web/games/${game}/meta.js`), new RegExp(`group: '[a-z]+', //.*'secties-v2'.*${why.source}`), game);
  }
});

// ---------- the review of #560: a parent's "off" holds through the new sections, a rollback and a later change ----------

test("review #560: games that move out of a section a parent switched off stay hidden in the section they move to", () => {
  const kept = (hidden, on = v2, met = []) => migrateSections({ hidden, met }, on).hiddenGames.sort();
  // Leren off: Rekenen, Taal and Wereld are off; what went elsewhere stays hidden there
  assert.deepEqual(kept(['learning']), ['elastiek', 'gevoelens', 'kermis', 'puntjes']);
  // with Tekenen met before ('sectie-tekenen' on): Verbind de puntjes was in Tekenen, which is on, so it shows
  assert.deepEqual(kept(['learning'], only('sectie-tekenen', 'secties-v2'), ['tekenen']), ['elastiek', 'gevoelens', 'kermis']);
  // Creatief off: Papegaai (the microphone) and Lachspiegel (the camera) do not come back in Dit ben ik
  assert.deepEqual(kept(['creative']), ['lachspiegel', 'papegaai']);
  assert.deepEqual(kept(['action']), ['beweeg'], 'Actie off: Beweegdisco stays hidden');
  assert.deepEqual(kept(['puzzles']), ['woordzoeker', 'zweeds'], 'Puzzels off: the word games stay hidden in Taal');
  // a section that is off itself hides its games anyway: nothing to keep for those
  assert.deepEqual(kept(['learning', 'creative', 'action']), ['elastiek', 'kermis']);
  assert.deepEqual(kept([]), []);
  // once: a parent who shows them again (an empty list) keeps them shown
  const first = migrateSections({ hidden: ['creative'], met: [] }, v2);
  const again = migrateSections({ hidden: first.hidden, met: first.met, base: first.base, hiddenGames: [] }, v2);
  assert.deepEqual([again.hiddenGames, again.changed], [[], false]);
});

test("review #560: an old section switched off or on while 'secties-v2' was off is mapped again when it comes back", () => {
  const first = migrateSections({ hidden: [], met: [] }, v2);
  assert.deepEqual(first.base, []);
  assert.deepEqual(oldSections(v2), ['learning', 'creative', 'action', 'puzzles']);
  // the flag killed, the parent switches Leren off, the flag on again
  const back = migrateSections({ hidden: ['learning'], met: first.met, base: first.base, hiddenGames: first.hiddenGames }, v2);
  assert.deepEqual(back.hidden, ['learning', 'rekenen', 'taal', 'wereld']);
  assert.deepEqual(back.hiddenGames.sort(), ['elastiek', 'gevoelens', 'kermis', 'puntjes']);
  assert.deepEqual(back.base, ['learning']);
  // and Puzzels off meanwhile: the word games stay hidden in Taal
  assert.deepEqual(migrateSections({ hidden: ['puzzles'], met: first.met, base: [], hiddenGames: [] }, v2).hiddenGames, ['woordzoeker', 'zweeds']);
  // Leren on again while the flag was off: its new sections and games come back with it
  const on = migrateSections({ hidden: ['rekenen', 'taal', 'wereld'], met: back.met, base: ['learning'], hiddenGames: back.hiddenGames }, v2);
  assert.deepEqual([on.hidden, on.hiddenGames, on.base], [[], [], []]);
  // Dit ben ik: off again only when all three of its sections are off
  const all = migrateSections({ hidden: ['learning', 'creative', 'action'], met: first.met, base: ['learning', 'creative'] }, v2);
  assert.ok(all.hidden.includes('ik'));
  // a device that met the sections before `base` was kept (null): nothing is mapped again, base is written
  const legacy = migrateSections({ hidden: ['learning'], met: first.met }, v2);
  assert.deepEqual([legacy.hidden, legacy.hiddenGames, legacy.base, legacy.changed], [['learning'], [], ['learning'], true]);
});

test("review #560: a rollback ('secties-v2' off) counts an old section off when all its new sections are, and a parent's choice keeps the two in step", () => {
  // the flag off: Leren off when Rekenen, Taal and Wereld are all off (Dit ben ik came from three: it does not count)
  assert.deepEqual(effectiveHidden(['rekenen', 'taal', 'wereld'], off), ['rekenen', 'taal', 'wereld', 'learning']);
  assert.deepEqual(effectiveHidden(['rekenen', 'taal'], off), ['rekenen', 'taal'], 'Wereld on: Leren shows');
  assert.deepEqual(effectiveHidden(['tekenen', 'muziek', 'vrij', 'ik'], off), ['tekenen', 'muziek', 'vrij', 'ik', 'creative']);
  // only for a layout that took the old section away: Tekenen of 'sectie-tekenen' off says nothing about Creatief
  assert.deepEqual(effectiveHidden(['tekenen'], off), ['tekenen']);
  // the flag on: nothing derived (Leren is not there)
  assert.deepEqual(effectiveHidden(['rekenen', 'taal', 'wereld'], v2), ['rekenen', 'taal', 'wereld']);
  // a parent's choice with the flag on: the old section follows its new ones
  assert.deepEqual(storeHidden(['rekenen', 'taal', 'wereld'], v2), ['rekenen', 'taal', 'wereld', 'learning']);
  assert.deepEqual(storeHidden(['learning', 'rekenen', 'wereld'], v2), ['rekenen', 'wereld'], 'Taal on again: Leren is no longer off');
  // with the flag off: Leren switched on again takes Rekenen, Taal and Wereld with it (else it would stay off)
  assert.deepEqual(storeHidden([], off).length, 0);
  assert.deepEqual(storeHidden(['rekenen', 'taal', 'wereld', 'action'].filter((x) => x !== 'learning'), off), ['action']);
  assert.deepEqual(storeHidden(['learning', 'rekenen', 'taal', 'wereld'], off), ['learning', 'rekenen', 'taal', 'wereld']);
});

test("re-review of #567: Tekenen of 'sectie-tekenen' is a parent's own switch; a kept choice survives an unrelated change", () => {
  const tekenOnly = only('sectie-tekenen');
  // only 'sectie-tekenen' on: switching Tekenen off keeps it off (it is a section there, not one of secties-v2's)
  assert.deepEqual(storeHidden(['tekenen'], tekenOnly), ['tekenen']);
  assert.deepEqual(storeHidden(['tekenen'], tekenOnly, LAYOUTS, []), ['tekenen']);
  // and it never makes Creatief count as off by itself
  assert.deepEqual(effectiveHidden(['tekenen'], tekenOnly), ['tekenen']);
  assert.deepEqual(effectiveHidden(['tekenen', 'muziek', 'vrij'], tekenOnly), ['tekenen', 'muziek', 'vrij', 'creative'], 'the ones not there now');
  // every flag off: a stale Tekenen choice stays when the parent changes something else (Creatief never was off)
  assert.deepEqual(storeHidden(['tekenen', 'action'], off, LAYOUTS, ['tekenen']), ['tekenen', 'action']);
  // but Creatief switched on again (it was off by its new sections) takes them with it
  assert.deepEqual(storeHidden([], off, LAYOUTS, ['tekenen', 'muziek', 'vrij']), []);
  assert.deepEqual(storeHidden(['action'], off, LAYOUTS, ['rekenen', 'taal', 'wereld']), ['action'], 'Leren on again');
});

// the review before 'secties-v2' went live (25 Dec 2026, MED 2): a rollback must not show games a parent hid with a
// section of the layout that is off now (Dit ben ik or Muziek off: no Papegaai's microphone, Lachspiegel's camera or
// Piano back in Creatief), computed at each look, never stored; switching the old section off and on shows them again
test("review before live: with 'secties-v2' off, games of a section a parent switched off stay hidden; the old section off and on shows them", () => {
  const game = (id) => GAMES.find((g) => g.id === id);
  const v2on = only('secties-v2');
  const hiddenNow = (stored, on) => GAMES.filter((g) => offInLayoutOff(g, stored, on)).map((g) => g.id).sort();
  assert.deepEqual(hiddenNow(['ik'], off), ['beweeg', 'gevoelens', 'lachspiegel', 'papegaai']);
  assert.deepEqual(hiddenNow(['muziek'], off), ['disco', 'dj', 'drums', 'piano', 'xylofoon']);
  assert.deepEqual(hiddenNow(['ik', 'muziek'], v2on), [], 'the layout on: its sections hide by themselves');
  assert.deepEqual(hiddenNow([], off), []);
  assert.deepEqual(hiddenNow(['creative', 'action'], off), [], 'old sections hide by themselves');
  // Tekenen is a section of its own with only 'sectie-tekenen' on: hidden as a section, not game by game
  assert.deepEqual(hiddenNow(['tekenen'], only('sectie-tekenen')), []);
  // every flag off: Tekenen of either layout off keeps the drawing games hidden in Creatief
  assert.deepEqual(hiddenNow(['tekenen'], off), [...DRAWING].sort());
  assert.equal(offInLayoutOff(undefined, ['ik'], off), false);
  // the way back: Creatief off and on again takes Dit ben ik (in part from Creatief) and Muziek along
  assert.deepEqual(storeHidden(['ik', 'muziek', 'creative'], off, LAYOUTS, ['ik', 'muziek']), ['ik', 'muziek', 'creative']);
  const back = storeHidden(['ik', 'muziek'], off, LAYOUTS, ['ik', 'muziek', 'creative']);
  assert.deepEqual(back, []);
  assert.equal(offInLayoutOff(game('papegaai'), back, off), false);
  // an unrelated change keeps the choice (Actie was never off, Creatief never switched on again)
  assert.deepEqual(storeHidden(['ik', 'board'], off, LAYOUTS, ['ik']), ['ik', 'board']);
  // the flag on again: the stored choice is as it was (Dit ben ik off)
  assert.deepEqual(effectiveHidden(['ik'], v2on), ['ik']);
});

test("'sectie-buitenspelen' on: Buitenspelen after Actie with Kleurvanger, alongside secties-v2 or alone", () => {
  const withV2 = only('secties-v2', 'sectie-buitenspelen');
  assert.deepEqual(sectionsFor(withV2).map((g) => g.id), [...DEFAULT_V2, 'buiten']);
  assert.equal(groupOf(GAMES.find((g) => g.id === 'kleurvanger'), withV2), 'buiten');
  assert.equal(flagOfSection('buiten', withV2), 'sectie-buitenspelen');
  const alone = only('sectie-buitenspelen');
  assert.deepEqual(sectionsFor(alone).map((g) => g.id), ['learning', 'books', 'puzzles', 'board', 'creative', 'action', 'buiten']);
  assert.equal(groupOf(GAMES.find((g) => g.id === 'kleurvanger'), alone), 'buiten');
  // flag off: Kleurvanger falls back cleanly to action
  assert.equal(groupOf(GAMES.find((g) => g.id === 'kleurvanger'), v2), 'action');
  assert.equal(groupOf(GAMES.find((g) => g.id === 'kleurvanger'), off), 'action');
  // migration: Actie switched off before Buitenspelen starts Buitenspelen off too
  assert.deepEqual(migrateSections({ hidden: ['action'], met: [] }, alone).hidden, ['action', 'buiten']);
});
