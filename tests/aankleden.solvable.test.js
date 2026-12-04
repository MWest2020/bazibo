// Aankleden's completability proof (AGENTS.md, hard rules: every game can be finished). Dressing up
// has no level to win: what must always work is that every piece can be put on and taken off again,
// on every friend, from wherever a child got to. Checked with the game's own rules (catalog.js) and
// drawing (art.js): every piece on every friend from nothing, and random children (200 seeds per
// friend) tapping pieces on and off, with these promises on every step: one piece per slot, never a
// dress with a top or trousers, the tapped piece on (or off when it was on), the friend drawn with
// exactly what it wears, and from any outfit every piece can come off, one tap each, back to nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_IDS, SLOTS, itemById, toggle, wear, takeOff, cleanOutfit } from '../web/games/aankleden/catalog.js';
import { FRIENDS } from '../web/games/aankleden/fit.js';
import { friendSvg } from '../web/games/aankleden/art.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 200;
const STEPS = 60;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

const drawn = (svg) => [...new Set([...svg.matchAll(/data-item="([a-z]+)"/g)].map((m) => m[1]))]; // a piece may have more than one layer

function checkOutfit(o, where) {
  assert.equal(new Set(o).size, o.length, `${where}: each piece once`);
  const slots = o.map((id) => itemById(id).slot);
  assert.equal(new Set(slots).size, slots.length, `${where}: one piece per slot`);
  if (slots.includes('dress')) assert.ok(!slots.includes('top') && !slots.includes('legs'), `${where}: a dress alone`);
  assert.ok(o.length <= SLOTS.length);
  assert.deepEqual(cleanOutfit(o).slice().sort(), o.slice().sort(), `${where}: a saved outfit loads the same`);
}

function undress(o, f, where) {
  let cur = o.slice();
  for (const id of o) {
    cur = toggle(cur, id);
    assert.ok(!cur.includes(id), `${where}: ${id} comes off with one tap`);
  }
  assert.deepEqual(cur, [], `${where}: everything off again`);
  assert.deepEqual(drawn(friendSvg(f, cur)), [], `${where}: nothing drawn`);
}

test('aankleden solvable: every piece goes on every friend and comes off again', () => {
  for (const f of FRIENDS) {
    for (const id of ITEM_IDS) {
      const on = toggle([], id);
      assert.deepEqual(on, [id], `${f}: ${id} on`);
      assert.deepEqual(new Set(drawn(friendSvg(f, on))), new Set([id]), `${f}: ${id} drawn`);
      assert.deepEqual(toggle(on, id), [], `${f}: ${id} off`);
      // and over any other piece: it goes on, and the rest stays as the rules say
      for (const other of ITEM_IDS) {
        const o = wear(wear([], other), id);
        assert.ok(o.includes(id), `${f}: ${id} over ${other}`);
        checkOutfit(o, `${f}: ${other} then ${id}`);
        undress(o, f, `${f}: ${other} then ${id}`);
      }
    }
  }
});

test(`aankleden solvable: random children on every friend (${SEEDS} seeds, ${STEPS} taps each)`, () => {
  for (const f of FRIENDS) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = rng(seed * 7919 + f.length);
      let o = [];
      for (let k = 0; k < STEPS; k++) {
        const where = `${f} seed ${seed} tap ${k}`;
        // mostly a piece of the catalog, sometimes one it already wears (to take it off)
        const id = o.length && r() < 0.3 ? o[Math.floor(r() * o.length)] : ITEM_IDS[Math.floor(r() * ITEM_IDS.length)];
        const was = o.includes(id);
        o = toggle(o, id);
        assert.equal(o.includes(id), !was, `${where}: ${id} ${was ? 'off' : 'on'}`);
        checkOutfit(o, where);
        assert.deepEqual(drawn(friendSvg(f, o)).slice().sort(), o.slice().sort(), `${where}: drawn as worn`);
        if (k % 15 === 14) undress(o, f, where);
      }
      undress(o, f, `${f} seed ${seed}`);
      assert.deepEqual(takeOff(o, 'nothing'), o);
    }
  }
});
