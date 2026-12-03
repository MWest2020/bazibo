// Egeltje (Doolhof): can every round be finished, from wherever a child walked? The completability
// proof (AGENTS.md, Hard rules; #146). tests/doolhof.test.js already plays every kind, tier,
// language and orientation to the end from the start (200 seeds each, a greedy, a cautious and a
// turn-back child, crows walking). This file adds what a real child does: walk anywhere, bump into
// wrong letters, walk into crows, go to and fro.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): random children walk
// every kind, tier, language, orientation and round (the three fixed rounds and random ones), with
// the crows stepping between, through the game's own stepHog and stepCrows. After every step the
// letter to find is on the board, there is a way to it that no crow stands on, and no tile cuts the
// garden in two; and from wherever the child is when it stops, the guide (rules.js pathDirection)
// finishes the round through the same rules.
//
// SOLVABLE_SEEDS=200 node --test tests/doolhof.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../web/games/doolhof/rules.js';
import { DIR_NAMES } from '../web/games/doolhof/maze.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 24;
const LANGS = ['nl', 'en'];

function rand32(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The promises that keep a round finishable, after every step. */
function promises(s, where) {
  if (s.over) return;
  assert.ok(R.targetTile(s), `${where}: ${R.expected(s)} is not on the board`);
  assert.ok(R.hasFreeWay(s), `${where}: no crow-free way to ${R.expected(s)}`);
  assert.ok(R.placementOk(s), `${where}: a tile cuts the garden in two`);
}

/** The guide from here to the end, the crows stepping every other step; fails past the budget. */
function guideHome(s, where) {
  const budget = 40 * s.seq.length + 40;
  for (let steps = 1; !s.over; steps++) {
    const d = R.pathDirection(s);
    assert.ok(d, `${where}: the guide has no way to ${R.expected(s)}`);
    R.stepHog(s, d);
    if (steps % 2 === 0) R.stepCrows(s);
    promises(s, `${where} (guide)`);
    assert.ok(steps < budget, `${where}: the guide did not finish in ${budget} steps (${s.i} of ${s.seq.length})`);
  }
}

for (const mode of R.MODES) {
  test(`${mode}: random children in every tier, language, orientation and round (${SEEDS} seeds each): always a way, and finished from wherever they stop`, () => {
    const seen = { wrong: 0, crow: 0, eat: 0 };
    let rounds = 0;
    for (const tier of R.TIER_IDS) {
      for (const lang of LANGS) {
        for (const landscape of [false, true]) {
          for (let seed = 1; seed <= SEEDS; seed++) {
            const round = seed % (R.ROUNDS_PER_TIER + 1); // 0: a random round, 1-3: the fixed ones
            const s = R.createRound({ mode, tier, lang, seed: round ? R.roundSeed(`${mode}-${tier}-${round}`, lang, landscape) : seed * 7919, landscape, round });
            const rand = rand32(seed * 31 + (landscape ? 7 : 0) + (lang === 'en' ? 3 : 0));
            const where = `${mode} ${tier} ${lang} ${landscape ? 'side' : 'up'} round ${round} seed ${seed}`;
            promises(s, where);
            // wander: mostly any way (bumps into hedges, wrong letters and crows included), now and
            // then towards the letter, now and then a walk on to the next crossing as the game does
            const stopAt = 50 + Math.floor(rand() * 400);
            for (let steps = 1; steps <= stopAt && !s.over; steps++) {
              const d = rand() < 0.3 ? R.pathDirection(s) || DIR_NAMES[Math.floor(rand() * 4)] : DIR_NAMES[Math.floor(rand() * 4)];
              let e = R.stepHog(s, d);
              if (e.type in seen) seen[e.type]++;
              if (e.type === 'move' && rand() < 0.5) {
                const on = R.continueDir(s, d);
                if (on) e = R.stepHog(s, on, { auto: true });
              }
              if (steps % 2 === 0) R.stepCrows(s);
              promises(s, `${where} step ${steps}`);
            }
            guideHome(s, where);
            assert.equal(s.i, s.seq.length);
            rounds++;
          }
        }
      }
    }
    console.log(`doolhof ${mode}: ${rounds} rounds by random children (${seen.eat} letters picked up, ${seen.wrong} wrong bumps, ${seen.crow} crows walked into), every one finished`);
  });
}

test('the letter to find is always placed: with no cell left that can take it, wrong tiles make room (review of #181)', () => {
  // the reviewer's round (abc t2 nl sideways round 1), where after a pick-up no free cell could take
  // a tile; a letter further on missed out then, never yet the one to find, but nothing stopped that
  for (const r of [{ mode: 'abc', tier: 't2', lang: 'nl', landscape: true, round: 1, seed: 2654435769 }, { mode: 'word', tier: 't3', lang: 'en', landscape: false, round: 0, seed: 77 }, { mode: 'count', tier: 't3', lang: 'nl', landscape: true, round: 2, seed: 5 }]) {
    const s = R.createRound(r);
    const want = R.expected(s);
    s.tiles = s.tiles.filter((t) => t.value !== want);
    // stones on every cell that could still take a tile
    for (let k = 0; ; k++) {
      const free = [...Array(s.cols * s.rows).keys()].filter((c) => c !== s.hog && !R.tileAt(s, c) && R.placementOk(s, c));
      if (!free.length) break;
      s.tiles.push({ cell: free[0], value: `#${k}` });
    }
    assert.equal(R.targetTile(s), null);
    R.refill(s);
    R.keepWay(s); // as stepHog does after every refill: a crow on the new way flies off
    assert.ok(R.targetTile(s), `${r.mode} ${r.tier}: ${want} is still not on the board`);
    promises(s, `${r.mode} ${r.tier} after refill`);
    guideHome(s, `${r.mode} ${r.tier} after refill`);
  }
});
