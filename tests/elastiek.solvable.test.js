// Elastiekjesbord: every "Maak deze vorm na" round can be finished (AGENTS.md: every level can be finished). For
// every round of every age: the shape fits its board, never crosses itself, is never flat and has no pin that is
// not a corner; laid by tapping its pins one by one (rules.js touchPin, as the screen does) at every place it fits
// on the board, from every corner and both ways round, the band closes and the check says it fits; and a child who
// only follows the help (the orange pin, and Terug when the help asks for it) from any start makes it too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, newBoard, touchPin, check, placements, corners, simple, area2, nextHint, openBand, inBoard, sameShape, mirror } from '../web/games/elastiek/rules.js';
import { ROUNDS, ROUNDS_PER_TIER } from '../web/games/elastiek/rounds.js';

const lay = (pins, start = 0, dir = 1) => {
  let b = newBoard();
  const n = pins.length;
  const order = [];
  for (let k = 0; k <= n; k++) order.push(pins[(start + dir * k + n * n) % n]);
  let last = null;
  for (const p of order) last = touchPin(b, p, 'red'), (b = last.board);
  return { board: b, event: last.event };
};

test('every age has ten rounds, every round fits its board and is a real shape', () => {
  for (const tier of TIER_IDS) {
    assert.equal(ROUNDS[tier].length, ROUNDS_PER_TIER, tier);
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      const id = `${tier}-${i + 1}`;
      const shapes = round.kind === 'mirror' ? [round.given, mirror(round.given, round.axis)] : [round.shape];
      for (const s of shapes) {
        assert.ok(s.length >= 3, `${id}: at least three corners`);
        assert.equal(corners(s).length, s.length, `${id}: every pin listed is a corner`);
        assert.ok(simple(s), `${id}: its sides never cross`);
        assert.ok(area2(s) > 0, `${id}: not flat`);
      }
      if (round.kind === 'mirror') {
        assert.ok(round.given.every((p) => inBoard(p, n) && p[0] <= round.axis), `${id}: the grey half left of the line`);
        assert.ok(mirror(round.given, round.axis).every((p) => inBoard(p, n)), `${id}: its mirror image on the board`);
        assert.ok(!sameShape(round.given, mirror(round.given, round.axis), { move: false }), `${id}: the mirror image is not the grey half itself`);
        assert.equal(TIERS[tier].age, '8-10', `${id}: mirror rounds only for 8-10`);
      }
      assert.ok(placements(round, n).length >= 1, `${id}: fits the board`);
    });
  }
});

test('every round is made by tapping its pins, at every place, from every corner, both ways round', () => {
  let made = 0;
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      const id = `${tier}-${i + 1}`;
      for (const place of placements(round, n)) {
        assert.ok(place.every((p) => inBoard(p, n)), `${id}: a place off the board`);
        for (let s = 0; s < place.length; s++) {
          for (const dir of [1, -1]) {
            const { board, event } = lay(place, s, dir);
            assert.equal(event, 'close', `${id}: the band closes`);
            assert.deepEqual(check(board.bands[0].pins, round), { ok: true }, `${id} from corner ${s}`);
            made++;
          }
        }
      }
    });
  }
  console.log(`elastiek: ${made} ways of laying the 30 shapes, every one accepted`);
});

test('a copy round is accepted anywhere on the board, a mirror round only in its place', () => {
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    for (const round of ROUNDS[tier]) {
      const places = placements(round, n);
      if (round.kind === 'copy') assert.ok(places.length >= 1);
      else assert.equal(places.length, 1);
    }
  }
});

/** A child who only follows the help: the orange pin, Terug when the help asks for it. */
function followHelp(round, n, pins = [], board = newBoard()) {
  const history = [];
  for (const p of pins) {
    history.push(board);
    board = touchPin(board, p, 'red').board;
  }
  for (let step = 0; step < 200; step++) {
    const h = nextHint(board, round, n);
    if (h.undo) {
      board = history.pop();
      continue;
    }
    const r = touchPin(board, h.pin, 'blue');
    assert.notEqual(r.event, 'same', 'the help never points at the pin the band is on');
    assert.notEqual(r.event, 'used', 'the help never points at a pin the band already goes round');
    assert.notEqual(r.event, 'back', 'the help never points back at the pin before the last');
    history.push(board);
    board = r.board;
    if (r.event === 'close') return check(board.bands[board.bands.length - 1].pins, round);
  }
  return { ok: false, why: 'lost' };
}

test('the help leads to the shape from an empty board and from a band that went astray', () => {
  let starts = 0;
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      const id = `${tier}-${i + 1}`;
      assert.deepEqual(followHelp(round, n), { ok: true }, `${id} from an empty board`);
      // a band started on every pin of the board, and one that went one step astray from there
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          assert.deepEqual(followHelp(round, n, [[x, y]]), { ok: true }, `${id} from pin ${x},${y}`);
          const astray = [x + 1 < n ? x + 1 : x - 1, y];
          assert.deepEqual(followHelp(round, n, [[x, y], astray]), { ok: true }, `${id} from ${x},${y} then ${astray}`);
          starts += 2;
        }
      }
    });
  }
  console.log(`elastiek: the help led ${starts} started bands to their shape`);
});

test('the help is there for a band left open on the board next to closed ones', () => {
  const round = ROUNDS.t1[0];
  let b = newBoard();
  for (const p of [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]) b = touchPin(b, p).board; // a big square that did not fit
  assert.equal(openBand(b), null);
  assert.deepEqual(followHelp(round, 5, [], b), { ok: true });
});
