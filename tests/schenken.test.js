// Limonade (web/games/schenken/): the pour rules, the solver (a found way really solves it, an
// unsolvable position is not "solved"), every menu level and 200 seeds per tier solvable and fair,
// what a tap means, undo by history, the stars, the colours and signs, and the free part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, MAX_COLOURS, topRun, canPour, pour, glassDone, isSolved, solve, makeLevel, levelFor, starsFor, tapGlass } from '../web/games/schenken/rules.js';
import { FLAVOURS, SIGN_IDS, glassSvg, signSvg, tileSvg, howSvg } from '../web/games/schenken/art.js';
import { meta } from '../web/games/schenken/meta.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/schenken/strings.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('a pour: the whole top colour, as much as fits, only onto the same colour or into an empty glass', () => {
  const gs = [[0, 1, 1], [2, 1], [], [0, 0, 2]];
  assert.equal(topRun(gs[0]), 2);
  assert.ok(canPour(gs, 0, 1, 3));
  assert.ok(canPour(gs, 0, 2, 3));
  assert.ok(!canPour(gs, 0, 3, 3), 'full');
  assert.ok(!canPour(gs, 1, 3, 3));
  assert.ok(!canPour(gs, 2, 0, 3), 'nothing to pour');
  assert.ok(!canPour(gs, 0, 0, 3), 'not into itself');
  let r = pour(gs, 0, 1, 3);
  assert.equal(r.moved, 1, 'only as much as fits');
  assert.deepEqual(r.glasses, [[0, 1], [2, 1, 1], [], [0, 0, 2]]);
  assert.deepEqual(gs[0], [0, 1, 1], 'the glasses before are not changed');
  r = pour(gs, 0, 2, 3);
  assert.equal(r.moved, 2);
  assert.deepEqual(r.glasses[2], [1, 1]);
  assert.equal(pour(gs, 1, 3, 3).moved, 0);
  assert.ok(glassDone([], 3) && glassDone([2, 2, 2], 3) && !glassDone([2, 2], 3) && !glassDone([2, 1, 2], 3));
  assert.ok(isSolved([[1, 1, 1], [], [0, 0, 0]], 3));
  assert.ok(!isSolved([[1, 1], [1], [0, 0, 0]], 3));
});

test('the solver: its way really solves the level; a stuck position has no way', () => {
  const lv = levelFor('t2-3');
  const r = solve(lv.glasses, lv.cap);
  assert.ok(r.moves);
  let gs = lv.glasses;
  for (const [a, b] of r.moves) {
    assert.ok(canPour(gs, a, b, lv.cap), 'every pour of the way is allowed');
    gs = pour(gs, a, b, lv.cap).glasses;
  }
  assert.ok(isSolved(gs, lv.cap));
  // two full mixed glasses and no room: stuck
  assert.equal(solve([[0, 1], [1, 0]], 2).moves, null);
  assert.deepEqual(solve([[0, 0], []], 2).moves, [], 'already done');
});

for (const tier of TIER_IDS) {
  test(`${tier}: the 12 menu levels and 200 seeds: solvable, the right size, a puzzle (no glass done at the start), in time`, () => {
    const t = TIERS[tier];
    const times = [];
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      assert.equal(lv.colours, t.colours[n - 1]);
      assert.equal(lv.glasses.length, lv.colours + t.empty);
      assert.ok(lv.par > 0);
      assert.deepEqual(levelFor(`${tier}-${n}`), lv, 'the same id, the same level');
    }
    assert.equal(levelFor(`${tier}-13`), null);
    for (let seed = 1; seed <= 200; seed++) {
      const colours = t.colours[seed % LEVELS_PER_TIER];
      const a = performance.now();
      const lv = makeLevel({ colours, cap: t.cap, empty: t.empty, seed });
      times.push(performance.now() - a);
      const units = lv.glasses.flat();
      for (let c = 0; c < colours; c++) assert.equal(units.filter((x) => x === c).length, t.cap, `${tier} seed ${seed}: colour ${c}`);
      assert.ok(lv.glasses.slice(0, colours).every((g) => g.length === t.cap && !glassDone(g, t.cap)), `${tier} seed ${seed}: a glass done at the start`);
      assert.ok(lv.glasses.slice(colours).every((g) => g.length === 0));
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves, `${tier} seed ${seed}: not solvable`);
    }
    times.sort((x, y) => x - y);
    console.log(`schenken ${tier}: median ${times[100].toFixed(2)} ms, max ${times[199].toFixed(1)} ms`);
    assert.ok(times[199] < 300, `${tier}: ${times[199]} ms`);
  });
}

test('the ages: 3 kinds for the youngest, up to 8 for the oldest', () => {
  assert.ok(TIERS.t1.colours.every((c) => c === 3));
  assert.equal(TIERS.t1.cap, 3);
  assert.equal(Math.max(...TIERS.t3.colours), MAX_COLOURS);
  assert.ok(FLAVOURS.length >= MAX_COLOURS);
});

test('a tap: pick up, put down, pour, or say why not', () => {
  const gs = [[0, 1, 1], [2, 1], [], [0, 0, 2], [2, 2, 2]];
  assert.deepEqual(tapGlass(gs, 3, null, 2), { sel: null, pour: null, why: null }, 'an empty glass first: nothing');
  assert.deepEqual(tapGlass(gs, 3, null, 4), { sel: null, pour: null, why: 'done' }, 'a finished glass is not picked up');
  assert.deepEqual(tapGlass(gs, 3, null, 0), { sel: 0, pour: null, why: null });
  assert.deepEqual(tapGlass(gs, 3, 0, 0), { sel: null, pour: null, why: null }, 'the same glass: put it down');
  assert.deepEqual(tapGlass(gs, 3, 0, 1), { sel: null, pour: [0, 1], why: null });
  assert.deepEqual(tapGlass(gs, 3, 0, 3), { sel: 3, pour: null, why: 'full' }, 'full: that glass is picked up instead');
  assert.deepEqual(tapGlass(gs, 3, 1, 3), { sel: 3, pour: null, why: 'full' });
  assert.deepEqual(tapGlass([[0, 1], [2]], 3, 0, 1), { sel: 1, pour: null, why: 'colour' });
  assert.deepEqual(tapGlass(gs, 3, 0, 9), { sel: 0, pour: null, why: null });
});

test('stars by pours against the level’s par, never time', () => {
  assert.equal(starsFor(8, 10), 3);
  assert.equal(starsFor(10, 10), 3);
  assert.equal(starsFor(15, 10), 2);
  assert.equal(starsFor(16, 10), 1);
});

test('the lemonades: 8 colours far apart and 8 different signs (colour-blind), names in both languages; the drawings are clean', () => {
  const s = allStrings();
  const rgb = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
  for (let a = 0; a < FLAVOURS.length; a++) {
    for (let b = a + 1; b < FLAVOURS.length; b++) {
      const [x, y] = [rgb(FLAVOURS[a].colour), rgb(FLAVOURS[b].colour)];
      const d = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
      assert.ok(d > 60, `${FLAVOURS[a].id} and ${FLAVOURS[b].id} are only ${d.toFixed(0)} apart`);
    }
  }
  assert.equal(new Set(FLAVOURS.map((f) => f.sign)).size, FLAVOURS.length);
  for (const f of FLAVOURS) {
    assert.ok(SIGN_IDS.includes(f.sign));
    for (const l of ['nl', 'en']) assert.ok(s[l][`schenken.flavour.${f.id}`]);
  }
  const all = [glassSvg([0, 1, 2, 3], 4), glassSvg([5, 5, 5], 3, { done: true }), glassSvg([], 4), ...FLAVOURS.map((_, c) => signSvg(c)), tileSvg(), howSvg()];
  for (const x of all) assert.ok(!/\sid=|url\(#|style=|<text/.test(x));
});

test('free: ages 3-5; the rest in the full version; stars travel', () => {
  assert.equal(meta.group, 'puzzles');
  assert.ok(!meta.isLocked({ tier: 't1' }, false));
  assert.ok(meta.isLocked({ tier: 't2' }, false));
  assert.ok(!meta.isLocked({ tier: 't3' }, true));
  const out = sanitizePayload({ games: { schenken: { stars: { 't1-1': 3 }, howSeen: { how: true }, lastTier: 't1' } } });
  assert.deepEqual(out.games.schenken, { stars: { 't1-1': 3 }, howSeen: { how: true }, lastTier: 't1' });
});
