// Willekeurig per age (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md part 4; Mark's mail of 21 Dec 2026:
// "Willekeurige puzzels, ook voor de jongste, nu zijn ze alleen 8+"): Kralenketting's row of Willekeurig cards, one per
// age at the end of its rounds, in Woordzoeker, Zweedse puzzel, Verstoppertje, Egeltje, Picturedoku, Legpuzzel and
// Limonade, each behind its own flag ('<game>-willekeurig', 'test'). Here: the flags, the menus' wiring (as open as that
// age's rounds, the youngest's card free where its rounds are), and every generator per age over many seeds: a valid
// puzzle, finishable, and for the youngest genuinely easy. The smoke part `willekeurig` plays the cards by real taps.
//
// WILLEKEURIG_SEEDS=2000 node --test tests/willekeurig.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE } from '../web/js/release.js';
import * as wz from '../web/games/woordzoeker/rules.js';
import * as zw from '../web/games/zweeds/rules.js';
import * as vz from '../web/games/verstop/rules.js';
import * as dh from '../web/games/doolhof/rules.js';
import * as pd from '../web/games/picturedoku/rules.js';
import { RANDOM_TIERS as PD_TIERS, randomPuzzle as pdRandom } from '../web/games/picturedoku/generate.js';
import * as lp from '../web/games/legpuzzel/rules.js';
import { PICTURE_IDS } from '../web/games/legpuzzel/pictures.js';
import * as sk from '../web/games/schenken/rules.js';
import { LEVELS as SK_LEVELS } from '../web/games/schenken/levels.js';
import { meta as wzMeta } from '../web/games/woordzoeker/meta.js';
import { meta as zwMeta } from '../web/games/zweeds/meta.js';
import { meta as vzMeta } from '../web/games/verstop/meta.js';
import { meta as dhMeta } from '../web/games/doolhof/meta.js';
import { meta as lpMeta } from '../web/games/legpuzzel/meta.js';
import { meta as skMeta } from '../web/games/schenken/meta.js';

const SEEDS = Number(process.env.WILLEKEURIG_SEEDS) || 200;
const seedOf = (k) => (Math.imul(k + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
const src = (game) => readFileSync(new URL(`../web/games/${game}/${game}.js`, import.meta.url), 'utf8');
const GAMES = ['woordzoeker', 'zweeds', 'verstop', 'doolhof', 'picturedoku', 'legpuzzel', 'schenken'];

test("one flag per game, 'test' (or true/false once Mark has said live or a kill), each checked by its game", () => {
  for (const g of GAMES) {
    const flag = `${g}-willekeurig`;
    assert.ok([true, false, 'test'].includes(RELEASE[flag]), `${flag} in RELEASE`);
    assert.match(src(g), new RegExp(`const WILLEKEURIG = '${flag}';`), `${g} names its flag`);
    assert.match(src(g), /markTest\(card, WILLEKEURIG\)/, `${g}: the red mark on acceptance`);
  }
});

test('the menus: a card per age as open as that age; off, the card of before', () => {
  // the games that had one card for the last age: that card only while the flag is off
  for (const g of ['woordzoeker', 'zweeds', 'verstop', 'doolhof']) {
    const s = src(g);
    assert.match(s, /const perAge = \(\) => isOn\(WILLEKEURIG\);/, g);
    assert.match(s, /if \(!perAge\(\)\) \{\n\s+const rtier = /, `${g}: off, the one card of before`);
    assert.match(s, /if \(perAge\(\)\) \{\n\s+\/\/ Willekeurig for this age/, `${g}: per age, a card at the end of each age's rounds`);
  }
  assert.match(src('woordzoeker'), /if \(perAge\(\) \? locked\(tier\) : !owned\(\)\)/);
  assert.match(src('zweeds'), /if \(perAge\(\) \? locked\(tier\) : !owned\(\)\)/);
  assert.match(src('doolhof'), /if \(perAge\(\) \? locked\(mode, tier\) : !shell\.unlock\.owned\)/);
  assert.match(src('verstop'), /if \(perAge\(\) \? randomLocked\(tier\) : !shell\.unlock\.owned\)/);
  assert.match(src('verstop'), /const places = perAge\(\) \? randomScenes\(\) : SCENE_IDS;/, 'per age without the full version: the free place only');
  // the youngest free, like its rounds; the rest the full version's
  for (const [m, extra] of [[wzMeta, {}], [zwMeta, {}], [dhMeta, { mode: 'abc' }], [skMeta, {}]]) {
    assert.equal(m.isLocked({ tier: 't1', ...extra }, false), false, `${m.id}: the youngest free`);
    assert.equal(m.isLocked({ tier: 't2', ...extra }, false), true, `${m.id}: 6-7 or so with the full version`);
    assert.equal(m.isLocked({ tier: 't2', ...extra }, true), false, m.id);
  }
  assert.equal(zwMeta.isLocked({ tier: 't2', id: null }, false), true, "Zweeds 6-7's random: no id, so not one of its two free puzzles");
  assert.equal(vzMeta.isLocked({ scene: vzMeta.freeScenes[0], tier: 't1' }, false), false, 'Verstoppertje 3-4 free in the garden');
  assert.equal(vzMeta.isLocked({ scene: 'beach', tier: 't1' }, false), true);
  // Legpuzzel: 3-5 in its free sizes and pictures; 6-7 and 8-10 in sizes of the full version only
  for (const s of lp.RANDOM_BANDS.t1.sizes) assert.ok(lpMeta.freeSizes.includes(s), `legpuzzel 3-5: ${s} is free`);
  for (const b of ['t2', 't3']) for (const s of lp.RANDOM_BANDS[b].sizes) assert.ok(!lpMeta.freeSizes.includes(s), `legpuzzel ${b}: ${s}`);
  assert.match(src('picturedoku'), /locked: !randomOpen\(key\)/);
  assert.match(src('picturedoku'), /if \(tier && !perAge\(\)\) \{/, 'picturedoku off: the card of before, first in its size');
});

test('Woordzoeker: a random puzzle of every age is a valid word search; 4-5 across and down only, three picture words in 5×5', () => {
  for (const tier of wz.TIER_IDS) {
    const T = wz.TIERS[tier];
    for (let k = 0; k < SEEDS; k++) {
      const p = wz.makePuzzle({ tier, lang: 'nl', seed: seedOf(k) });
      assert.equal(p.grid.length, T.size, `${tier} ${k}`);
      assert.equal(p.words.length, T.count, `${tier} ${k}`);
      for (const w of p.words) {
        assert.ok(T.dirs.includes(w.dir), `${tier} ${k}: ${w.word} ${w.dir}`);
        assert.equal(w.cells.map(([r, c]) => p.grid[r][c]).join('').toLowerCase(), w.word.toLowerCase(), `${tier} ${k}: ${w.word} lies in the grid`);
      }
      if (tier === 't1') for (const w of p.words) assert.ok(['E', 'S'].includes(w.dir) && w.word.length <= 4, `4-5 ${k}: ${w.word} ${w.dir}`);
    }
  }
});

test('Zweedse puzzel: a random mini of every age fits its age; 4-5 two words of three letters on at most 5×5', () => {
  for (const tier of zw.TIER_IDS) {
    const T = zw.TIERS[tier];
    for (let k = 0; k < SEEDS; k++) {
      const p = zw.makePuzzle({ tier, lang: 'nl', seed: seedOf(k) });
      assert.ok(p.w <= T.maxW && p.h <= T.maxH, `${tier} ${k}: ${p.w}×${p.h}`);
      assert.ok(p.words.length >= Math.min(2, T.count), `${tier} ${k}: ${p.words.length} words`);
      for (const w of p.words) assert.ok(w.word.length >= T.minLen && w.word.length <= T.maxLen, `${tier} ${k}: ${w.word}`);
      if (tier === 't1') assert.ok(p.words.every((w) => w.word.length === 3) && p.words.length === 2, `4-5 ${k}`);
    }
  }
});

test('Verstoppertje: a random round of every age in every place hides its animals; 3-4 one animal, 4-5 spots, no look-alikes', () => {
  for (const tier of vz.TIER_IDS) {
    const T = vz.TIERS[tier];
    for (const scene of vz.SCENE_IDS) {
      for (let k = 0; k < SEEDS / 4; k++) {
        const r = vz.makeRound({ scene, tier, seed: seedOf(k), n: 0 });
        assert.ok(r.spots.length >= T.spots[0] && r.spots.length <= T.spots[1], `${tier} ${scene} ${k}`);
        assert.equal(r.find.length, T.find);
        for (const f of r.find) assert.ok(r.spots.some((s) => vz.isTarget(r, s.who) && s.who.id === f.id), `${tier} ${scene} ${k}: ${f.id} is hidden somewhere`);
        if (tier === 't1') assert.ok(r.find.length === 1 && r.spots.length <= 5 && !r.memory && r.spots.every((s) => s.who.kind !== 'animal' || !s.who.feature), `3-4 ${scene} ${k}`);
      }
    }
  }
});

test("Egeltje: a random garden of every age and kind asks its age's run; 4-5 counts to 5 and spells a to e", () => {
  for (const mode of dh.MODES) {
    for (const tier of dh.TIER_IDS) {
      for (let k = 0; k < SEEDS / 4; k++) {
        const r = dh.createRound({ mode, tier, seed: seedOf(k), round: 0 });
        assert.ok(r.seq.length > 0 && r.tiles.length > 0, `${mode} ${tier} ${k}`);
        if (tier === 't1' && mode === 'count') assert.deepEqual(r.seq, ['1', '2', '3', '4', '5']);
        if (tier === 't1' && mode === 'abc') assert.deepEqual(r.seq, ['a', 'b', 'c', 'd', 'e']);
        if (tier === 't1' && mode === 'word') assert.equal(dh.WORD_HINT.t1, 'ghost', 'every letter faint, the next one big');
      }
    }
  }
});

test('Picturedoku: the 3-5 card is a very easy 4×4 (3 to 5 squares to fill), one solution reached by singles', () => {
  const easy = PD_TIERS.find((x) => x.easy);
  assert.equal(easy?.key, 's4e');
  assert.equal(easy.n, 4);
  assert.equal(PD_TIERS.find((x) => x.n === 4).key, 's4', 'the 4×4 card of before stays the first of its size');
  for (let k = 0; k < SEEDS; k++) {
    const p = pdRandom('s4e', seedOf(k));
    const given = [...p.givens].filter((c) => c !== '.' && c !== '0').length;
    assert.ok(given >= 11 && given <= 13, `${p.id}: ${given} given`);
    assert.equal(pd.solve(p.n, p.givens, 2).count, 1, `${p.id}: one solution`);
    assert.ok(pd.solveWithSingles(p.n, p.givens).solved, `${p.id}: singles finish it`);
  }
});

test('Legpuzzel: a random puzzle of an age is an open picture in a size of that age, never the picture just laid', () => {
  for (const band of lp.BAND_IDS) {
    const sizes = new Set();
    const pics = new Set();
    for (let k = 0; k < SEEDS; k++) {
      const pictures = band === 't1' ? PICTURE_IDS.filter((id) => lpMeta.freePictures.includes(id)) : PICTURE_IDS;
      const not = pictures[k % pictures.length];
      const p = lp.randomPuzzle(band, seedOf(k), pictures, not);
      assert.ok(pictures.includes(p.picture) && p.picture !== not, `${band} ${k}: ${p.picture} after ${not}`);
      assert.ok(lp.RANDOM_BANDS[band].sizes.includes(p.size), `${band} ${k}: ${p.size}`);
      if (band === 't1') assert.equal(lpMeta.isLocked(p, false), false, `3-5 ${k}: free`);
      sizes.add(p.size);
      pics.add(p.picture);
      assert.deepEqual(lp.randomPuzzle(band, seedOf(k), pictures, not), p, 'the same seed, the same puzzle');
    }
    assert.deepEqual([...sizes].sort(), [...lp.RANDOM_BANDS[band].sizes].sort(), `${band}: every size of the age comes`);
    assert.ok(pics.size >= 3, `${band}: many pictures`);
  }
  assert.ok(lp.RANDOM_BANDS.t1.sizes.every((s) => lp.SIZES[s].age <= 4), '3-5: the two smallest sizes');
});

test('Limonade: a random level of every age can be poured to the end by taps; 3-5 never harder than its first nine levels', () => {
  for (const tier of sk.TIER_IDS) {
    const T = sk.TIERS[tier];
    for (let k = 0; k < SEEDS / 2; k++) {
      const lv = sk.randomLevel(tier, seedOf(k));
      assert.equal(lv.n, 0, 'no menu level');
      assert.equal(lv.cap, T.cap);
      assert.ok(SK_LEVELS[tier].some((p) => p.palette.join() === lv.palette.join()), `${tier} ${k}: the kinds of a menu level`);
      const r = sk.solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves, `${tier} ${k}: a way through`);
      let gs = lv.glasses.map((g) => g.slice());
      for (const [a, b] of r.moves) {
        let x = sk.tapGlass(gs, lv.cap, null, a);
        x = sk.tapGlass(gs, lv.cap, x.sel, b);
        assert.deepEqual(x.pour, [a, b]);
        gs = sk.pour(gs, a, b, lv.cap).glasses;
      }
      assert.ok(sk.isSolved(gs, lv.cap), `${tier} ${k}: poured to the end`);
      if (tier === 't1') {
        assert.ok(lv.colours <= 3, `3-5 ${k}: ${lv.colours} kinds`);
        assert.ok(sk.minMoves(lv.glasses, lv.cap) <= sk.RANDOM_EASY.t1, `3-5 ${k}: no longer than its menu's first nine`);
      }
      assert.deepEqual(sk.randomLevel(tier, seedOf(k)), lv, 'the same seed, the same level');
    }
  }
});
