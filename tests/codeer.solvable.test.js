// Completability (AGENTS.md, Hard rules): every Code puzzle can be finished. For every menu puzzle of every set the
// solver (rules.js `solve`, a shortest path over Egeltje's states with every card and Herhaal the set allows) finds a
// way with exactly the fewest cards puzzles.js says, within the places of its row; the stored way is laid card by card
// through the game's own laying rule (addCard, as taps do) and walked with `run` to the last apple. The sets' own
// promises are checked too: Herhalen and Als-dan need a Herhaal (without one the way does not fit), Als-dan needs the
// jump card (no way without it), and from Als-dan 4 on the stored way has a jump card that jumps in one round and only
// looks in another. And whatever a child lays, the help after misses always leads to a way: the footprints are the
// stored way's squares and the whole way is shown after SHOW_AFTER misses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETS, SET_IDS, PUZZLES_PER_SET, SHOW_AFTER, ARROWS, HOP, parseBoard, solve, run, size, isLoop, addCard, cycleCount, validProgram, footprints, helpAfter, programText } from '../web/games/codeer/rules.js';
import { PUZZLES } from '../web/games/codeer/puzzles.js';

/** Lay a program by taps, as a child does: each card on the box, a Herhaal's count by taps on its number. */
function layByTaps(program, slots) {
  let p = [];
  let cursor = { loop: -1 };
  for (const it of program) {
    if (isLoop(it)) {
      let r = addCard(p, cursor, 'loop', slots);
      assert.equal(r.why, null, 'Herhaal goes in');
      ({ program: p, cursor } = r);
      const i = p.length - 1;
      assert.deepEqual(cursor, { loop: i }, 'the next card goes into the Herhaal');
      while (p[i].n !== it.n) p = cycleCount(p, i); // taps on its number
      for (const c of it.body) {
        r = addCard(p, cursor, c, slots);
        assert.equal(r.why, null);
        ({ program: p, cursor } = r);
      }
      cursor = { loop: -1 }; // the child taps the row's own empty place
    } else {
      const r = addCard(p, cursor, it, slots);
      assert.equal(r.why, null, `${it} goes in`);
      ({ program: p, cursor } = r);
    }
  }
  return p;
}

test('the menu: four sets of twelve puzzles, each garden well formed', () => {
  assert.deepEqual(Object.keys(PUZZLES), SET_IDS);
  const seen = new Set();
  for (const set of SET_IDS) {
    assert.equal(PUZZLES[set].length, PUZZLES_PER_SET, set);
    PUZZLES[set].forEach((pz, k) => {
      const where = `${set}-${k + 1}`;
      const b = parseBoard(pz.rows);
      assert.ok(b.w >= 3 && b.w <= 6 && b.h >= 3 && b.h <= 6, where);
      assert.ok(!seen.has(pz.rows.join('/')), `${where}: the same garden twice`);
      seen.add(pz.rows.join('/'));
      assert.ok(b.apples.length >= 1 && b.apples.length <= 3, where);
      if (!SETS[set].cards.includes('hop')) assert.equal(b.puddle.size, 0, `${where}: a puddle without the jump card`);
      assert.ok(validProgram(pz.way, SETS[set].cards), `${where}: the way uses cards the set does not have`);
      assert.equal(size(pz.way), pz.min, `${where}: the way has ${size(pz.way)} cards, min says ${pz.min}`);
      assert.ok(pz.slots >= pz.min && pz.slots <= pz.min + 2, `${where}: ${pz.slots} places for ${pz.min} cards`);
      if (k) assert.ok(pz.min >= PUZZLES[set][k - 1].min, `${where}: easier than the puzzle before`);
    });
  }
});

test('every puzzle: the solver finds the fewest cards puzzles.js says, and the way is laid by taps and walked to the last apple', () => {
  for (const set of SET_IDS) {
    PUZZLES[set].forEach((pz, k) => {
      const where = `${set}-${k + 1}`;
      const b = parseBoard(pz.rows);
      const best = solve(b, { cards: SETS[set].cards.slice(), limit: pz.slots });
      assert.ok(best, `${where}: no way within ${pz.slots} cards`);
      assert.equal(best.min, pz.min, `${where}: the solver says ${best.min}, puzzles.js ${pz.min} (run tools/gen-codeer.mjs)`);
      assert.equal(run(b, best.program).end, 'win', `${where}: the solver's own way ${programText(best.program)}`);
      const laid = layByTaps(pz.way, pz.slots);
      assert.deepEqual(laid, pz.way, `${where}: laid by taps`);
      const r = run(b, laid);
      assert.equal(r.end, 'win', `${where}: ${programText(pz.way)} ends ${r.end}`);
      assert.equal(r.picked, b.apples.length, where);
    });
  }
});

test('Volgorde and Appels rapen: arrows only, and the fewest cards are the shortest walk', () => {
  for (const set of ['t1', 't2']) {
    PUZZLES[set].forEach((pz, k) => {
      assert.ok(pz.way.every((x) => ARROWS.includes(x)), `${set}-${k + 1}`);
      const steps = run(parseBoard(pz.rows), pz.way).steps.length;
      assert.equal(steps, pz.min, `${set}-${k + 1}: one card a step`);
    });
  }
  // the first puzzles are short: a child of 3 starts with one card
  assert.equal(PUZZLES.t1[0].min, 1);
  assert.ok(PUZZLES.t1.every((pz) => pz.min <= 6));
});

test('Herhalen and Als-dan: without Herhaal the way does not fit in the row', () => {
  for (const set of ['t3', 't4']) {
    PUZZLES[set].forEach((pz, k) => {
      if (set === 't4' && k < 2) return; // the first two jump puzzles bring in the jump card
      const b = parseBoard(pz.rows);
      const cards = SETS[set].cards.filter((c) => c !== 'loop');
      const without = solve(b, { cards, limit: pz.slots });
      assert.equal(without, null, `${set}-${k + 1}: ${programText(without?.program || [])} fits without Herhaal`);
      assert.ok(pz.way.some(isLoop), `${set}-${k + 1}: the way has no Herhaal`);
    });
  }
  // and some need a Herhaal of more than one card
  assert.ok(PUZZLES.t3.filter((pz) => pz.way.some((it) => isLoop(it) && it.body.length >= 2)).length >= 4);
});

test('Als-dan: no way without the jump card, and from puzzle 4 on the jump card is a real "als"', () => {
  PUZZLES.t4.forEach((pz, k) => {
    const where = `t4-${k + 1}`;
    const b = parseBoard(pz.rows);
    assert.ok(b.puddle.size >= 1, where);
    assert.equal(solve(b, { cards: ['arrows', 'loop'], limit: 20 }), null, `${where}: a way without jumping`);
    if (k < 3) return;
    const kinds = new Map();
    for (const s of run(b, pz.way).steps) {
      const it = pz.way[s.at[0]];
      if (s.at.length === 2 && isLoop(it) && it.body[s.at[1]] === HOP) {
        const key = s.at.join(',');
        kinds.set(key, (kinds.get(key) || new Set()).add(s.kind));
      }
    }
    assert.ok([...kinds.values()].some((v) => v.has('jump') && v.has('look')), `${where}: the jump card never both jumps and looks`);
  });
});

test('random children: whatever they lay, the run ends calmly, and the help leads to a way', () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  for (const set of SET_IDS) {
    const kinds = [...ARROWS, ...(SETS[set].cards.includes('hop') ? [HOP] : []), ...(SETS[set].cards.includes('loop') ? ['loop'] : [])];
    PUZZLES[set].forEach((pz, k) => {
      const b = parseBoard(pz.rows);
      for (let child = 0; child < 30; child++) {
        let p = [];
        let cursor = { loop: -1 };
        const taps = 1 + Math.floor(rand() * (pz.slots + 2));
        for (let n = 0; n < taps; n++) ({ program: p, cursor } = addCard(p, cursor, kinds[Math.floor(rand() * kinds.length)], pz.slots));
        assert.ok(size(p) <= pz.slots, 'never more cards than places');
        const r = run(b, p);
        assert.ok(['win', 'short', 'hedge', 'edge', 'puddle', 'empty'].includes(r.end), r.end);
        if (r.end !== 'win' && r.end !== 'short' && r.end !== 'empty') {
          const last = r.steps[r.steps.length - 1];
          assert.equal(last.kind, 'stop', 'a step that cannot happen is the last');
          assert.deepEqual(r.at, last.at, 'the orange ring is on the card it stopped on');
        }
      }
      // the help: the footprints walk the stored way, the whole way comes after SHOW_AFTER misses
      const paws = footprints(b, pz.way);
      assert.ok(paws.length >= 1, `${set}-${k + 1}`);
      const [lr, lc] = paws[paws.length - 1];
      assert.ok(b.apples.some(([r, c]) => r === lr && c === lc), `${set}-${k + 1}: the footprints end on an apple`);
      assert.equal(helpAfter(set, SHOW_AFTER), 2);
      assert.equal(helpAfter(set, SETS[set].hintAfter), 1);
    });
  }
});
