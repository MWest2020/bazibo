// Elastiekjesbord: every "Maak deze vorm na" round can be finished (AGENTS.md: every level can be finished). For
// every round of every age: the shape fits its board, never crosses itself, is never flat and has no pin that is
// not a corner; laid by tapping its pins one by one (rules.js touchPin, as the screen does) at every place it fits
// on the board, from every corner and both ways round, the band closes and the check says it fits; and a child who
// only follows the help (the orange pin, and Terug when the help asks for it) from any start makes it too; one stretch
// of a finger round it (on the lines, cutting the corners, wobbling) makes it (Mark, 26 Dec 2026: "vorm 9 bij
// elastiekjes is niet te doen" and "Diagonaal gaat heel moeilijk"); and each age's rounds go up in difficulty.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, newBoard, touchPin, tapPin, looseBands, check, placements, corners, simple, area2, nextHint, openBand, inBoard, sameShape, mirror, targetOf, stretch, hookAt, hookFor, PASS_GAP, PASS_WIDE } from '../web/games/elastiek/rules.js';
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

/** A child who only follows the help: taps the orange pin (as the screen taps: rules.js tapPin, which lets a band go
 *  of a pin it goes round), Terug when the help asks for it. */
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
    const r = tapPin(board, h.pin, 'blue', { loose: looseBands(board, round) });
    assert.notEqual(r.event, 'same', 'the help never points at the pin the band is on');
    assert.notEqual(r.event, 'used', 'the help never points at a pin the band already goes round');
    assert.notEqual(r.event, 'back', 'the help never points back at the pin before the last');
    assert.equal(r.event === 'release', !!h.release, 'a pin to let go of is said so (the line asks to tap it)');
    history.push(board);
    board = r.board;
    if (r.event === 'close') return check(board.bands[board.bands.length - 1].pins, round);
    if (r.event === 'release' && board.bands[r.band].closed && check(board.bands[r.band].pins, round).ok) return { ok: true };
  }
  return { ok: false, why: 'lost' };
}

/** As before round 2 (the flag 'elastiek-losmaken' off): taps only lay pins, the help never asks to let go. */
function followHelpBefore(round, n, pins = []) {
  let board = newBoard();
  const history = [];
  for (const p of pins) {
    history.push(board);
    board = touchPin(board, p, 'red').board;
  }
  for (let step = 0; step < 200; step++) {
    const h = nextHint(board, round, n, { letGo: false });
    assert.ok(!h.release);
    if (h.undo) {
      board = history.pop();
      continue;
    }
    const r = touchPin(board, h.pin, 'blue', { shorten: false });
    history.push(board);
    board = r.board;
    if (r.event === 'close') return check(board.bands[board.bands.length - 1].pins, round);
  }
  return { ok: false, why: 'lost' };
}

test("with the flag 'elastiek-losmaken' off the help leads to every shape as before", () => {
  let starts = 0;
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      assert.deepEqual(followHelpBefore(round, n), { ok: true });
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const astray = [x + 1 < n ? x + 1 : x - 1, y];
        assert.deepEqual(followHelpBefore(round, n, [[x, y], astray]), { ok: true }, `${tier}-${i + 1} from ${x},${y}`);
        starts++;
      }
    });
  }
  console.log(`elastiek: with the flag off the help led ${starts} started bands to their shape`);
});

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

test('the help lets a band go of a wrong pin in its middle, and of the corner too many of a band that did not fit', () => {
  let middle = 0;
  let closedFixed = 0;
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      const id = `${tier}-${i + 1}`;
      for (const place of placements(round, n).slice(0, 4)) {
        const ring = [];
        const cs = corners(place);
        cs.forEach((a, k) => {
          const b = cs[(k + 1) % cs.length];
          const g = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
          const steps = [b[0] - a[0], b[1] - a[1]].map((v) => v / g);
          for (let j = 0; j < g; j++) if (Number.isInteger(steps[0] * j) && Number.isInteger(steps[1] * j)) ring.push([a[0] + steps[0] * j, a[1] + steps[1] * j]);
        });
        // a band along the shape with one pin astray after its first corner: the help asks to tap that pin
        for (const off of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const astray = [cs[0][0] + off[0], cs[0][1] + off[1]];
          if (!inBoard(astray, n) || ring.some((p) => p[0] === astray[0] && p[1] === astray[1])) continue;
          const pins = [cs[0], astray, ...ring.slice(1, 3)];
          if (new Set(pins.map(String)).size !== pins.length) continue;
          let b = newBoard();
          for (const p of pins) b = touchPin(b, p).board;
          const h = nextHint(b, round, n);
          assert.ok(h.release && h.pin[0] === astray[0] && h.pin[1] === astray[1], `${id}: the help asks to let go of ${astray}: ${JSON.stringify(h)}`);
          assert.deepEqual(followHelp(round, n, pins), { ok: true }, `${id} with ${astray} astray`);
          middle++;
        }
        // the shape laid by taps with one pin beside a side too many, closed: one tap on that corner makes it fit
        for (let k = 0; k < cs.length; k++) {
          const [a, b] = [cs[k], cs[(k + 1) % cs.length]];
          const mid = [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
          for (const off of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
            const extra = [mid[0] + off[0], mid[1] + off[1]];
            if (!inBoard(extra, n) || ring.some((p) => p[0] === extra[0] && p[1] === extra[1])) continue;
            const order = [...cs.slice(0, k + 1), extra, ...cs.slice(k + 1)];
            if (!simple(order) || corners(order).length !== cs.length + 1) continue;
            let bd = newBoard();
            for (const p of [...order, order[0]]) bd = touchPin(bd, p).board;
            if (!bd.bands[0].closed || check(bd.bands[0].pins, round).ok) continue;
            const h = nextHint(bd, round, n);
            assert.ok(h.release && h.pin[0] === extra[0] && h.pin[1] === extra[1], `${id}: the help asks to let go of the corner ${extra}: ${JSON.stringify(h)}`);
            assert.deepEqual(followHelp(round, n, [], bd), { ok: true }, `${id}: a corner too many at ${extra}`);
            closedFixed++;
            break;
          }
        }
      }
    });
  }
  assert.ok(middle > 100 && closedFixed > 100, `${middle} and ${closedFixed}`);
  console.log(`elastiek: the help let ${middle} bands go of a pin astray and ${closedFixed} shapes of a corner too many`);
});

test('every round is made by a stretch lifted halfway along any side and carried on from where it was lifted', () => {
  let made = 0;
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      const id = `${tier}-${i + 1}`;
      for (const place of placements(round, n).slice(0, 3)) {
        const k = place.length;
        for (const dir of [1, -1]) {
          const order = [];
          for (let j = 0; j <= k; j++) order.push(place[(dir * j + k * k) % k]);
          const pts = fingerRound(order, 0, 0.1);
          // lifted at every tenth of the way round (never in the last bit: the band closes there)
          for (let f = 1; f < 10; f++) {
            const cut = Math.floor((pts.length * f) / 10);
            const first = stretch(newBoard(), pts.slice(0, cut + 1), n, { ...guide(tier, round), snap: true });
            if (first.event === 'close') continue;
            const r = stretch(first.board, pts.slice(cut + 1), n, { ...guide(tier, round), snap: true, trail: first.trail });
            assert.equal(r.event, 'close', `${id} lifted at ${f}/10, ${dir}: ${JSON.stringify(r.board.bands[0])}`);
            assert.deepEqual(check(r.board.bands[0].pins, round), { ok: true }, `${id} lifted at ${f}/10, ${dir}`);
            made++;
          }
        }
      }
    });
  }
  console.log(`elastiek: ${made} stretches lifted halfway and carried on, every one accepted`);
});

/**
 * A straight finger along a side hooks every pin beside it closer than the age's reach (`hookFor`). Each round's sides
 * either keep the pins beside them at least the reach + 0.08 away, or bring them so close that the stretch lets them go
 * again (in a round, with the shape as the guide: closer than PASS_WIDE, 0.75), with 0.08 to spare either way: one
 * across and two down (0.447: 6-7 #4, #6, #7 and 8-10 #7, which a finger bowed by a tenth of a step could not stretch
 * until 26 Dec 2026), two across and three down (0.277: 6-7 #9, 8-10 #2 and #8).
 */
const SPARE = 0.08;

/** How close the pins beside a side (not on it) come to it, for every side of the shape. */
function clearances(shape, n) {
  const out = [];
  const pts = corners(shape);
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let best = Infinity;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const t = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (len * len);
        if (t <= 0 || t >= 1) continue;
        const d = Math.abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / len;
        if (d > 1e-9) best = Math.min(best, d);
      }
    }
    out.push(best);
  });
  return out;
}

test('every side of a round keeps the pins beside it out of reach, or so close that a stretch lets them go', () => {
  assert.ok(PASS_GAP < PASS_WIDE && PASS_WIDE < 1);
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      for (const c of clearances(placements(round, n)[0], n)) {
        assert.ok(c >= hookFor(tier) + SPARE || c <= PASS_WIDE - SPARE, `${tier}-${i + 1}: a side passes ${c.toFixed(3)} from a pin`);
      }
    });
  }
});

/** A finger round these corners and back to the first: every 0.02 of a step, each corner cut by `cut` (straight
 *  across), each side bowed up to `wobble` to one side, the next side to the other (`s`: an S along each side). */
function fingerRound(order, cut, wobble, s = false) {
  const pts = [order[0]];
  const towards = (c, p, d) => {
    const len = Math.hypot(p[0] - c[0], p[1] - c[1]);
    return [c[0] + ((p[0] - c[0]) * d) / len, c[1] + ((p[1] - c[1]) * d) / len];
  };
  const way = [order[0]];
  for (let i = 1; i < order.length; i++) {
    if (i < order.length - 1 && cut) way.push(towards(order[i], order[i - 1], cut), towards(order[i], order[i + 1], cut));
    else way.push(order[i]);
  }
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.max(1, Math.ceil(len / 0.02));
    for (let k = 1; k <= m; k++) {
      const t = k / m;
      const w = wobble * (i % 2 ? 1 : -1) * Math.sin(t * Math.PI * (s ? 2 : 1));
      pts.push([a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / len) * w, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / len) * w]);
    }
  }
  return pts;
}

/** A finger round these corners that rounds each one, passing it `d` of a step away on the inside (review, 26 Dec). */
function roundedRound(order, d) {
  const way = [order[0]];
  for (let i = 1; i < order.length; i++) {
    const c = order[i];
    if (i === order.length - 1) {
      way.push(c);
      continue;
    }
    const unit = (p) => [(p[0] - c[0]) / Math.hypot(p[0] - c[0], p[1] - c[1]), (p[1] - c[1]) / Math.hypot(p[0] - c[0], p[1] - c[1])];
    const [u, v] = [unit(order[i - 1]), unit(order[i + 1])];
    const along = d / Math.cos(Math.acos(u[0] * v[0] + u[1] * v[1]) / 2);
    way.push([c[0] + u[0] * along, c[1] + u[1] * along], [c[0] + v[0] * along, c[1] + v[1] * along]);
  }
  return fingerRound(way, 0, 0);
}

/** As the screen stretches in a round: the reach for that age and the round's places as the guide (rules.js passedRun). */
const guide = (tier, round) => ({ hook: hookFor(tier), places: placements(round, TIERS[tier].size) });

test('every round is made by one stretch of a finger round it: on its lines, cutting the corners, wobbling', () => {
  let made = 0;
  for (const tier of TIER_IDS) {
    const n = TIERS[tier].size;
    ROUNDS[tier].forEach((round, i) => {
      const id = `${tier}-${i + 1}`;
      for (const place of placements(round, n)) {
        for (let s = 0; s < place.length; s++) {
          for (const dir of [1, -1]) {
            const k = place.length;
            const order = [];
            for (let j = 0; j <= k; j++) order.push(place[(s + dir * j + k * k) % k]);
            for (const [cut, wobble, sway] of [[0, 0], [0.3, 0], [0, 0.08], [0, -0.08], [0.2, 0.07, true], [0.2, -0.07, true], ['d', 0.25], ['d', 0.3], ['d', 0.34]]) {
              const pts = cut === 'd' ? roundedRound(order, wobble) : fingerRound(order, cut, wobble, sway);
              const r = stretch(newBoard(), pts, n, guide(tier, round));
              assert.equal(r.event, 'close', `${id} from corner ${s}, cut ${cut}, wobble ${wobble}: the band closes`);
              assert.deepEqual(check(r.board.bands[0].pins, round), { ok: true }, `${id} from corner ${s}, cut ${cut}, wobble ${wobble}`);
              made++;
            }
          }
        }
      }
    });
  }
  console.log(`elastiek: ${made} stretches round the 30 shapes, every one accepted`);
});

/** The stretch as it was until 26 Dec 2026: every pin within HOOK hooked, none let go. */
function plainStretch(points, n) {
  let last = [Math.round(points[0][0]), Math.round(points[0][1])];
  let r = touchPin(newBoard(), last);
  for (const q of points.slice(1)) {
    const p = hookAt(q, n, last);
    if (!p) continue;
    last = p;
    r = touchPin(r.board, p);
    if (r.event === 'close') break;
  }
  return r;
}

test('a shaky finger (review of 26 Dec 2026): whatever the plain stretch made, the stretch makes too, and the steep rounds', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let both = 0;
  let onlyNew = 0;
  for (const amp of [0.05, 0.1]) {
    for (const tier of TIER_IDS) {
      const n = TIERS[tier].size;
      ROUNDS[tier].forEach((round, i) => {
        const id = `${tier}-${i + 1}`;
        for (const place of placements(round, n).slice(0, 3)) {
          const k = place.length;
          for (let s = 0; s < k; s++) {
            for (const dir of [1, -1]) {
              for (const d of [0, 0.2, 0.3]) {
                const order = [];
                for (let j = 0; j <= k; j++) order.push(place[(s + dir * j + k * k) % k]);
                // a smooth shake of the finger, up to `amp` of a step each way, sampled unevenly
                const [f1, f2, p1, p2] = [0.5 + rnd() * 2, 0.5 + rnd() * 2, rnd() * 6.3, rnd() * 6.3];
                const clean = d ? roundedRound(order, d) : fingerRound(order, 0, 0);
                let walked = 0;
                const pts = clean.map((q, j) => {
                  if (j) walked += Math.hypot(q[0] - clean[j - 1][0], q[1] - clean[j - 1][1]);
                  const end = j === clean.length - 1 ? 0 : 1;
                  return [q[0] + end * amp * Math.sin(f1 * walked + p1), q[1] + end * amp * Math.sin(f2 * walked + p2)];
                }).filter((q, j, all) => j === 0 || j === all.length - 1 || rnd() < 0.4);
                const r = stretch(newBoard(), pts, n, guide(tier, round));
                const ok = r.event === 'close' && check(r.board.bands[0].pins, round).ok;
                const o = plainStretch(pts, n);
                const wasOk = o.event === 'close' && check(o.board.bands[0].pins, round).ok;
                assert.ok(ok || !wasOk, `${id} from corner ${s}, rounded ${d}, shaking ${amp}: the plain stretch made it, the stretch did not`);
                // the steep rounds by a slightly shaky finger (rounding by 0.3 and shaking can miss a pin's HOOK altogether)
                if (['t2-9', 't3-2', 't3-8'].includes(id) && amp === 0.05 && d < 0.3) assert.ok(ok, `${id} from corner ${s}, rounded ${d}, shaking ${amp}`);
                if (ok && wasOk) both++;
                if (ok && !wasOk) onlyNew++;
              }
            }
          }
        }
      });
    }
  }
  console.log(`elastiek: shaky fingers: ${both} made both ways, ${onlyNew} only by the new stretch, none only by the old`);
});

/**
 * How hard a round is, to keep each age's rounds going up (Mark, 26 Dec 2026): a point per corner (a pin to find and
 * count to), per slanted side, per steep slanted side (not 45 degrees: one across and two down), per corner that
 * points inwards, and three for a mirror round (the child makes the shape the other way round).
 */
function difficulty(round) {
  const pts = corners(targetOf(round));
  const k = pts.length;
  let turn = 0;
  for (let i = 0; i < k; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % k]];
    turn += a[0] * b[1] - b[0] * a[1];
  }
  let d = k + (round.kind === 'mirror' ? 3 : 0);
  for (let i = 0; i < k; i++) {
    const [a, b, c] = [pts[(i + k - 1) % k], pts[i], pts[(i + 1) % k]];
    const [dx, dy] = [Math.abs(c[0] - b[0]), Math.abs(c[1] - b[1])];
    if (dx && dy) d += dx === dy ? 1 : 2;
    const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (cr && Math.sign(cr) !== Math.sign(turn)) d += 1;
  }
  return d;
}

/**
 * Rounds that break the rising curve today. A round id keeps its number and content (AGENTS.md, save data: stars stay
 * with it), so these stay where they are until Mark decides on moving them (waiting-on-mark issue #593, "Elastiekjesbord:
 * put the 6-7 and 8-10 rounds in order of difficulty?"). Never add to this list: a new round goes where it fits.
 */
const OUT_OF_ORDER = Object.freeze(['t2-5', 't3-1', 't3-7', 't3-10']);

test("each age's rounds go up in difficulty: never more than a point below a round before, never a jump of more than three", () => {
  const table = {};
  for (const tier of TIER_IDS) {
    const ds = ROUNDS[tier].map(difficulty);
    table[tier] = ds.join(' ');
    let max = 0;
    let prev = null;
    ds.forEach((d, i) => {
      const id = `${tier}-${i + 1}`;
      if (OUT_OF_ORDER.includes(id)) return; // the curve is judged without it
      assert.ok(d >= max - 1, `${id}: ${d}, easier than a round before it (${max})`);
      if (prev !== null) assert.ok(d - prev <= 3, `${id}: ${d}, a jump from ${prev}`);
      max = Math.max(max, d);
      prev = d;
    });
  }
  assert.ok(OUT_OF_ORDER.every((id) => ROUNDS[id.split('-')[0]][id.split('-')[1] - 1]), 'only rounds that exist');
  // without the list the curve breaks: the list is still needed (when Mark's decision moves them, it goes)
  assert.ok(TIER_IDS.some((tier) => ROUNDS[tier].map(difficulty).some((d, i, ds) => i && (d < Math.max(...ds.slice(0, i)) - 1 || d - ds[i - 1] > 3))));
  console.log(`elastiek difficulty: ${JSON.stringify(table)}`);
});
