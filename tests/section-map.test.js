// The sections of the home screen as data (web/js/section-map.js): the layout of every flag off is GROUPS and meta.js
// `group`, exactly as before; 'sectie-tekenen' (Mark's chat of 24 Dec 2026: "ik denk dat alles met tekennen in bazibo
// een aparte sectie moet worden? niet enkel creatieve?") adds Tekenen after Creatief with the drawing games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAYOUTS, sectionsFor, groupOf, orderGames, activeLayouts, migrateSections, foldTargets, FOLD_MIN, ALL_SECTION_IDS, flagOfSection } from '../web/js/section-map.js';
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
  assert.deepEqual(ALL_SECTION_IDS, [...GROUPS.map((g) => g.id), 'tekenen', 'rekenen', 'taal', 'wereld', 'ik', 'muziek', 'vrij']);
  assert.equal(RELEASE['sectie-tekenen'], 'test', "'test' until Mark says live");
  assert.equal(RELEASE['secties-v2'], 'test', "'test' until Mark says live");
});

test('the first start with Tekenen: a parent who had switched Creatief off finds Tekenen off too, once', () => {
  const on = only('sectie-tekenen');
  let r = migrateSections({ hidden: ['creative', 'action'], met: [] }, on);
  assert.deepEqual(r, { hidden: ['creative', 'action', 'tekenen'], met: ['tekenen'], order: [], changed: true });
  // once: a parent who then switches Tekenen on again keeps it on
  r = migrateSections({ hidden: ['creative', 'action'], met: r.met }, on);
  assert.deepEqual(r, { hidden: ['creative', 'action'], met: ['tekenen'], order: [], changed: false });
  // Creatief on: Tekenen on
  assert.deepEqual(migrateSections({ hidden: ['action'], met: [] }, on).hidden, ['action']);
  // the flag off: nothing happens, nothing is met (it waits for the day the flag is on)
  assert.deepEqual(migrateSections({ hidden: ['creative'], met: [] }, off), { hidden: ['creative'], met: [], order: [], changed: false });
  // junk in the save
  assert.deepEqual(migrateSections({ hidden: 'creative', met: 7 }, on), { hidden: [], met: ['tekenen'], order: [], changed: true });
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
  assert.deepEqual(foldTargets({ creative: 10, tekenen: 2 }, on, LAYOUTS, (id) => id !== 'creative'), {}, 'never into a section a parent switched off');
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
const v2 = only('secties-v2');
const PLAYERS = resolveFlags(RELEASE, false);
const ACCEPT = resolveFlags(RELEASE, true);
// the flags of players (or of the acceptance site) with 'secties-v2' on
const flagsOn = (base) => (f) => released(f, { ...base, 'secties-v2': true });

test("'secties-v2' on: the eleven sections in the plan's order, every game where taxonomy.json puts it, in its tile order", () => {
  assert.ok(V2, 'the layout is there');
  assert.deepEqual(sectionsFor(v2).map((g) => g.id), PLAN.map(([id]) => id));
  assert.deepEqual(sectionsFor(v2).map((g) => g.titleKey), PLAN.map(([id]) => `home.group.${id}`));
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
  const again = migrateSections({ hidden: ['learning', 'rekenen', 'wereld'], met: first.met }, v2);
  assert.deepEqual([again.hidden, again.changed], [['learning', 'rekenen', 'wereld'], false]);
  // flag off: nothing happens
  assert.deepEqual(migrateSections({ hidden: ['learning'], met: [] }, off), { hidden: ['learning'], met: [], order: [], changed: false });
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
  assert.deepEqual(shown([]), PLAN.map(([id]) => id));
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
      // never into a section a parent switched off
      assert.deepEqual(foldTargets(c, players, LAYOUTS, (id) => id !== 'puzzles'), {}, `${lang}: Puzzels off`);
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
  assert.equal(tileCounts({ on: players, ages: ['3-5'] }).rekenen, 5, 'Tafels drops for 3-5');
  assert.equal(tileCounts({ on: players, ages: ['8-10'] }).taal, 3, 'Letters drops for 8 and up');
  assert.equal(tileCounts({ on: players, ages: ['8-10'] }).puzzles, 12, 'Verstoppertje drops for 8 and up');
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
