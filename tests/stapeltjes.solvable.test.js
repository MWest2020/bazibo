// Tegeltjes (id `stapeltjes`): every deal of every age can be finished under its own rules (AGENTS.md: every level can be finished).
// Each age is an endless stream of deals over its layouts, so the generator is the level content; here, for SEEDS
// seeds per layout of every age:
//   - the deal's own order clears the table by legal moves (each pair free and the same picture when taken);
//   - random children (any free pair, at random) always clear it too: with one pair per picture there is always a
//     free pair (the first pair of the deal's order still on the table is free, whatever was taken before), so the
//     reshuffle safety net never fires;
//   - a child who follows only the light bulb clears it in exactly as many taps as there are pairs.
// SOLVABLE_SEEDS=5000 node --test tests/stapeltjes.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGES, AGE_IDS, deal, isFree, freePairs, hintPair, rng } from '../web/games/stapeltjes/rules.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 1000;
const CHILDREN = 3;

for (const age of AGE_IDS) {
  for (const l of AGES[age].layouts) {
    test(`${age} ${l.id}: ${SEEDS} deals, each cleared by its own order, by ${CHILDREN} random children and by the bulb`, () => {
      for (let s = 1; s <= SEEDS; s++) {
        const d = deal(age, l.id, (s * 2654435761) >>> 0);
        let on = d.places.map(() => true);
        for (const [a, b] of d.order) {
          assert.ok(isFree(a, on, d.geo) && isFree(b, on, d.geo) && d.pics[a] === d.pics[b], `${l.id} seed ${s}`);
          on[a] = false;
          on[b] = false;
        }
        for (let c = 0; c < CHILDREN; c++) {
          const r = rng(s * 31 + c);
          on = d.places.map(() => true);
          while (on.some(Boolean)) {
            const ps = freePairs(on, d.pics, d.geo);
            assert.ok(ps.length > 0, `${l.id} seed ${s} child ${c}: no free pair left`);
            const [a, b] = ps[Math.floor(r() * ps.length)];
            on[a] = false;
            on[b] = false;
          }
        }
        on = d.places.map(() => true);
        let taps = 0;
        while (on.some(Boolean)) {
          const [a, b] = hintPair(on, d.pics, d.geo, d.order);
          on[a] = false;
          on[b] = false;
          taps++;
        }
        assert.equal(taps, d.places.length / 2);
      }
    });
  }
}
