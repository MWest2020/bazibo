// Mijn tuintje's completability proof (AGENTS.md, hard rules: every game can be finished). A garden
// has no level to win: what must always work is that every thing can be put in the garden, moved
// and taken away again, from wherever a child got to, and that the garden is kept as it is. Checked
// with the game's own rules (garden.js): every thing planted by a tap (a free place) and by a drop
// anywhere, moved and taken away; random children (200 seeds, 120 actions each) planting, moving,
// taking away and filling the garden, with these promises on every step: every thing on the lawn
// (a butterfly over it), never more than MAX_PLANTS, a full garden always has something to take away,
// the saved garden loads back the same, and from any garden everything can be taken away again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_IDS, VARIANTS, OWN_IDS, MAX_PLANTS, GROUND_TOP, itemById, plant, move, remove, freeSpot, encode, decode } from '../web/games/tuintje/garden.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 200;
const STEPS = 120;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function check(g, where) {
  assert.ok(g.length <= MAX_PLANTS, `${where}: not more than a full garden`);
  for (const p of g) {
    assert.ok(itemById(p.id), `${where}: ${p.id} known`);
    assert.ok(p.x >= 4 && p.x <= 96 && p.y <= 97 && p.y >= (itemById(p.id).flies ? 14 : GROUND_TOP + 3), `${where}: ${p.id} at ${p.x},${p.y}`);
  }
  assert.deepEqual(decode(encode(g), () => true), g, `${where}: kept as it is`);
}

function empty(g, where) {
  let cur = g.slice();
  while (cur.length) cur = remove(cur, cur.length - 1);
  assert.deepEqual(cur, [], `${where}: everything can be taken away`);
}

const ALL = [...ITEM_IDS, ...Object.keys(VARIANTS), ...OWN_IDS]; // with the looks a thing gets in the garden (the female blackbird)

test('tuintje solvable: every thing goes in by a tap and by a drop anywhere, moves, and comes out', () => {
  for (const id of ALL) {
    const g = plant([], id, ...freeSpot([], id));
    check(g, `${id} by a tap`);
    for (const [x, y] of [[0, 0], [50, 50], [100, 100], [12, 97], [96, 41]]) {
      const d = plant([], id, x, y);
      check(d, `${id} dropped at ${x},${y}`);
      const m = move(d, 0, 100 - x, 100 - y);
      check(m, `${id} moved`);
      assert.deepEqual(remove(m, 0), [], `${id} taken away`);
    }
  }
});

test(`tuintje solvable: random children (${SEEDS} seeds, ${STEPS} actions each)`, () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = rng(seed * 104729);
    let g = [];
    for (let k = 0; k < STEPS; k++) {
      const where = `seed ${seed} step ${k}`;
      const a = r();
      if (a < 0.55) {
        const id = ALL[Math.floor(r() * ALL.length)];
        const next = r() < 0.5 ? plant(g, id, ...freeSpot(g, id)) : plant(g, id, r() * 120 - 10, r() * 120 - 10);
        if (g.length >= MAX_PLANTS) {
          assert.equal(next, null, `${where}: a full garden takes nothing more`);
          assert.ok(g.length > 0, `${where}: and has something to take away`);
        } else {
          assert.ok(next && next.length === g.length + 1, `${where}: ${id} planted`);
          g = next;
        }
      } else if (a < 0.85 && g.length) {
        const i = Math.floor(r() * g.length);
        g = move(g, i, r() * 120 - 10, r() * 120 - 10);
      } else if (g.length) {
        const i = Math.floor(r() * g.length);
        const before = g.length;
        g = remove(g, i);
        assert.equal(g.length, before - 1, `${where}: taken away`);
      }
      check(g, where);
    }
    empty(g, `seed ${seed}`);
  }
});
