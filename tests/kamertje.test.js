// Kamertje verhuren (Dots and Boxes): the rules (lines, boxes, the extra turn, the end, the score), the
// computer at every level (legal lines only, the balance between the levels, a child's simple strategy
// against easy), the boards per age band and the screens they fit, the free part, the save keys, the finger
// (point -> nearest dot -> the line a slide or a tap draws), the keyboard steps and the release flag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SIZES, SIZE_IDS, hCount, lineCount, boxCount, lineEnds, lineBetween, lineBoxes, boxLines, sidesDrawn, newGame, play,
  freeLines, isOver, scores, result, dotName, lineName, lineMid, stepLine, other, BANDS, sizesForBand, sizeFits,
  nearestDot, dragTarget, dragLine, tapLine, dotZone, freeNeighbours, DRAG_MIN, DRAG_MAX, DOT_PX,
} from '../web/games/kamertje/rules.js';
import { chooseMove, captureLines, safeLines, giftOf, components, endValue, mulberry32 } from '../web/games/kamertje/ai.js';
import { meta } from '../web/games/kamertje/meta.js';
import { winKey, PAD, OFF, MIN_CELL, DOT_R, DOT_MIN_PX } from '../web/games/kamertje/kamertje.js';
import { FRIENDS, TINT, nextFriend, friendSvg, markSvg, tileSvg, sizeSvg } from '../web/games/kamertje/art.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';

// 2×2 and 4×4 are no longer offered (Mark's mail of 12 Dec 2026), but they are handy small boards for the
// rules and the computer, which work on any size
const S2 = Object.freeze({ id: '2x2', rows: 2, cols: 2 });
const S3 = SIZES['3x3'];
const S4 = Object.freeze({ id: '4x4', rows: 4, cols: 4 });
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

/** Draw lines in order (the player to move draws each); returns the state. */
function drawAll(cfg, lines, starter = 1) {
  let s = newGame(cfg, starter);
  for (const l of lines) {
    const n = play(cfg, s, l);
    assert.ok(n, `line ${l} could not be drawn`);
    s = n;
  }
  return s;
}

test('boards: 3×3 to 10×10 boxes, their lines, and the ages', () => {
  assert.deepEqual(SIZE_IDS, ['3x3', '5x5', '6x6', '8x8', '10x10']);
  for (const id of SIZE_IDS) {
    const cfg = SIZES[id];
    assert.equal(cfg.rows, cfg.cols);
    assert.equal(lineCount(cfg), 2 * cfg.rows * (cfg.rows + 1), id);
    assert.equal(boxCount(cfg), cfg.rows * cfg.cols);
  }
  assert.deepEqual(SIZE_IDS.map((id) => SIZES[id].age), [3, 4, 6, 8, 8]);
  assert.equal(lineCount(S2), 12);
  assert.equal(lineCount(SIZES['6x6']), 84);
  assert.equal(lineCount(SIZES['10x10']), 220);
});

test('the boards per age band, as Mark gave them: 3-5 3×3 and 5×5, 6-7 6×6, 8-10 8×8 and 10×10', () => {
  assert.deepEqual(BANDS, ['3-5', '6-7', '8-10']);
  assert.deepEqual(sizesForBand('3-5'), ['3x3', '5x5']);
  assert.deepEqual(sizesForBand('6-7'), ['6x6']);
  assert.deepEqual(sizesForBand('8-10'), ['8x8', '10x10']);
  assert.deepEqual(BANDS.flatMap(sizesForBand), SIZE_IDS, 'every board in exactly one band, smallest first');
  for (const id of SIZE_IDS) {
    const { age, band } = SIZES[id];
    const [lo, hi] = band.split('-').map(Number);
    assert.ok(age >= lo && age <= hi, `${id}: from ${age} in ${band}`);
  }
  assert.equal(SIZES['3x3'].age, 3, '"3 jaar 3x3"');
  assert.equal(SIZES['5x5'].age, 4, '"4 jaar 5x5"');
});

test('10×10 only from a tablet; every other board on every phone from 320 px', () => {
  for (const id of SIZE_IDS) if (id !== '10x10') for (const short of [320, 360, 390, 430, 768]) assert.ok(sizeFits(id, short), `${id} at ${short}`);
  for (const short of [320, 360, 390, 412, 430, 480]) assert.equal(sizeFits('10x10', short), false, `10x10 on a phone (${short})`);
  for (const short of [600, 768, 800, 1080]) assert.equal(sizeFits('10x10', short), true, `10x10 on a tablet (${short})`);
  assert.equal(sizeFits('2x2', 1000), false, 'a board no longer offered');
  // the cell it gets there: the shorter side (less the stage's 16 px) over the board with its paper
  const cellAt = (id, short) => (short - 16) / (SIZES[id].cols + PAD * 2);
  assert.ok(cellAt('10x10', 560) >= 44 * 1.1, 'from 560 px a 10x10 cell is well over 44 px');
  assert.ok(cellAt('10x10', 390) < 36, 'on a phone it would be too small');
  assert.ok(cellAt('8x8', 320) >= 34, '8x8 on the smallest phone: 34 px or more');
  for (const id of ['3x3', '5x5', '6x6']) assert.ok(cellAt(id, 320) >= MIN_CELL, `${id} at 320`);
});

test('every line joins two neighbouring dots and lies beside one or two boxes; every box has four lines', () => {
  for (const id of SIZE_IDS) {
    const cfg = SIZES[id];
    const seen = new Map();
    for (let i = 0; i < lineCount(cfg); i++) {
      const [a, b] = lineEnds(cfg, i);
      assert.equal(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), 1, `${id} line ${i}`);
      assert.equal(lineBetween(cfg, a, b), i);
      assert.equal(lineBetween(cfg, b, a), i);
      const bx = lineBoxes(cfg, i);
      assert.ok(bx.length === 1 || bx.length === 2);
      for (const x of bx) assert.ok(boxLines(cfg, x).includes(i));
      seen.set(i, bx.length);
    }
    for (let b = 0; b < boxCount(cfg); b++) assert.equal(new Set(boxLines(cfg, b)).size, 4);
    // edge lines: 4 * n
    assert.equal([...seen.values()].filter((n) => n === 1).length, 4 * cfg.rows);
  }
  assert.equal(lineBetween(S2, [0, 0], [1, 1]), -1, 'never a diagonal');
  assert.equal(lineBetween(S2, [0, 0], [0, 2]), -1, 'only neighbours');
  assert.equal(lineBetween(S2, [0, 2], [0, 3]), -1, 'never off the board');
});

test('dot names: a letter per column and a number per row, A1 top left', () => {
  assert.equal(dotName([0, 0]), 'A1');
  assert.equal(dotName([2, 1]), 'B3');
  assert.deepEqual(lineName(S2, 0), ['A1', 'B1']);
  assert.deepEqual(lineName(S2, hCount(S2)), ['A1', 'A2']);
  assert.deepEqual(lineName(SIZES['6x6'], lineCount(SIZES['6x6']) - 1), ['G6', 'G7']);
});

test('a line that closes no box passes the turn; one that closes a box keeps it and scores', () => {
  const [top, bottom, left, right] = boxLines(S2, 0);
  let s = newGame(S2, 1);
  s = play(S2, s, top);
  assert.equal(s.turn, 2);
  assert.deepEqual(s.closed, []);
  s = play(S2, s, left);
  s = play(S2, s, bottom);
  assert.equal(s.turn, 2);
  assert.equal(sidesDrawn(S2, s.lines, 0), 3);
  s = play(S2, s, right); // player 2 closes box 0
  assert.deepEqual(s.closed, [0]);
  assert.equal(s.boxes[0], 2);
  assert.equal(s.turn, 2, 'the extra turn');
  assert.deepEqual(scores(s), [0, 1]);
  assert.equal(play(S2, s, right), null, 'a line is drawn once');
  assert.equal(play(S2, s, 99), null);
  assert.equal(play(S2, s, -1), null);
  assert.equal(play(S2, s, 1.5), null);
});

test('one line can close two boxes: two points, one extra turn', () => {
  const [, , , mid] = boxLines(S2, 0); // the line between box 0 and box 1
  assert.ok(boxLines(S2, 1).includes(mid));
  const others = [...boxLines(S2, 0), ...boxLines(S2, 1)].filter((l) => l !== mid);
  const s0 = drawAll(S2, [...new Set(others)]);
  const p = s0.turn;
  const s = play(S2, s0, mid);
  assert.deepEqual(s.closed.sort(), [0, 1]);
  assert.equal(s.turn, p);
  assert.equal(scores(s)[p - 1] - scores(s0)[p - 1], 2);
});

test('the end: every box closed; the most boxes wins, the same number is a draw', () => {
  const all = Array.from({ length: lineCount(S2) }, (_, i) => i);
  const s = drawAll(S2, all);
  assert.ok(isOver(s));
  assert.deepEqual(freeLines(s), []);
  const [a, b] = scores(s);
  assert.equal(a + b, 4);
  const r = result(s);
  if (a === b) assert.deepEqual(r, { draw: true, scores: [2, 2] });
  else assert.equal(r.winner, a > b ? 1 : 2);
  assert.equal(play(S2, s, 0), null, 'nothing after the end');
  assert.equal(result(newGame(S2)), null);
  assert.deepEqual(result({ boxes: [1, 1, 2, 2], lines: [] }), { draw: true, scores: [2, 2] });
  assert.deepEqual(result({ boxes: [1, 1, 2, 1], lines: [] }), { winner: 1, scores: [3, 1] });
  assert.equal(other(1), 2);
  assert.equal(other(2), 1);
});

test('a finger: the nearest dot, on the whole board and its paper', () => {
  for (const id of SIZE_IDS) {
    const cfg = SIZES[id];
    for (let y = -PAD - OFF; y <= cfg.rows + PAD + OFF; y += 0.09) {
      for (let x = -PAD - OFF; x <= cfg.cols + PAD + OFF; x += 0.09) {
        const { dot, d } = nearestDot(cfg, x, y);
        const [r, c] = dot;
        assert.ok(r >= 0 && c >= 0 && r <= cfg.rows && c <= cfg.cols, `${id} ${x},${y}`);
        // no other dot is nearer
        for (let rr = 0; rr <= cfg.rows; rr++) for (let cc = 0; cc <= cfg.cols; cc++) assert.ok(Math.hypot(x - cc, y - rr) >= d - 1e-9);
      }
    }
  }
  assert.deepEqual(nearestDot(S3, 0.2, -0.3).dot, [0, 0], 'on the paper above A1');
  assert.deepEqual(nearestDot(S3, 2.6, 1.4).dot, [1, 3]);
});

test('a slide from a dot: its direction picks the neighbour, not where it stops', () => {
  assert.deepEqual(dragTarget(S3, [1, 1], 2, 1), [1, 2], 'right');
  assert.deepEqual(dragTarget(S3, [1, 1], 0.1, 1.2), [1, 0], 'left, a little low');
  assert.deepEqual(dragTarget(S3, [1, 1], 1.3, 0.2), [0, 1], 'up, a little right');
  assert.deepEqual(dragTarget(S3, [1, 1], 0.8, 2.3), [2, 1], 'down, a little past');
  assert.equal(dragTarget(S3, [1, 1], 1.1, 1.1), null, 'too short: still on the dot');
  assert.equal(dragTarget(S3, [1, 1], 1 + DRAG_MIN * 0.9, 1), null);
  assert.deepEqual(dragTarget(S3, [1, 1], 1 + DRAG_MIN * 1.1, 1), [1, 2]);
  assert.equal(dragTarget(S3, [1, 1], 1.8, 1.8), null, 'diagonal: which line? none');
  assert.equal(dragTarget(S3, [1, 1], 1 + DRAG_MAX + 0.1, 1), null, 'far past the neighbour: none');
  assert.equal(dragTarget(S3, [0, 0], -1, 0), null, 'off the dots: none');
  assert.equal(dragTarget(S3, [0, 0], 0, -0.9), null);
  assert.equal(dragLine(S3, [0, 0], 1, 0), 0, 'A1 to B1');
  assert.equal(dragLine(S3, [0, 1], 0, 0), 0, 'B1 to A1: the same line');
  assert.equal(dragLine(S3, [0, 0], 0, 1), hCount(S3), 'A1 to A2');
  assert.equal(dragLine(S3, [0, 0], 0.7, 0.7), -1);
});

test('a jittered slide between neighbours never picks another line, on every board at its smallest cell', () => {
  // the finger goes down and lets go up to 10 px off each dot (as the smoke test kamertje_touch does by real
  // touch), on the smallest cell each board gets on a phone (8x8: 34 px at 320 wide; 10x10 from a tablet)
  const rand = mulberry32(5);
  const smallest = { '3x3': 44, '5x5': 44, '6x6': 44, '8x8': 34, '10x10': 44 };
  for (const id of SIZE_IDS) {
    const cfg = SIZES[id];
    const j = 10 / smallest[id];
    for (let k = 0; k < 4000; k++) {
      const i = Math.floor(rand() * lineCount(cfg));
      const ends = lineEnds(cfg, i);
      const [a, b] = rand() < 0.5 ? ends : [ends[1], ends[0]];
      const down = { x: a[1] + (rand() * 2 - 1) * j, y: a[0] + (rand() * 2 - 1) * j };
      const up = { x: b[1] + (rand() * 2 - 1) * j, y: b[0] + (rand() * 2 - 1) * j };
      const from = nearestDot(cfg, down.x, down.y).dot;
      assert.deepEqual(from, a, `${id}: the finger down near ${dotName(a)}`);
      assert.equal(dragLine(cfg, from, up.x, up.y), i, `${id}: ${dotName(a)} to ${dotName(b)}`);
    }
  }
  // even at the 32 px a 10x10 board would get on a phone
  const cfg = SIZES['10x10'];
  for (let k = 0; k < 2000; k++) {
    const i = Math.floor(rand() * lineCount(cfg));
    const [a, b] = lineEnds(cfg, i);
    const j = 10 / 32;
    const from = nearestDot(cfg, a[1] + (rand() * 2 - 1) * j, a[0] + (rand() * 2 - 1) * j).dot;
    assert.equal(dragLine(cfg, from, b[1] + (rand() * 2 - 1) * j, b[0] + (rand() * 2 - 1) * j), i);
  }
});

test('a tap: on a line away from the dots draws it; on a dot or between lines nothing', () => {
  const z = dotZone(90);
  assert.equal(z, 0.22, 'a big cell: 0.22 of it');
  assert.equal(dotZone(60), DOT_PX / 60, `${DOT_PX} px`);
  assert.equal(dotZone(34), 0.4, 'a small cell: never up to the middle of a line');
  assert.equal(tapLine(S3, 0.5, 0.05, z), 0, 'the middle of A1-B1');
  assert.equal(tapLine(S3, 0.5, -0.2, z), 0, 'just above it, on the paper');
  assert.equal(tapLine(S3, 0.05, 0.5, z), hCount(S3), 'the middle of A1-A2');
  assert.equal(tapLine(S3, 0.1, 0.1, z), -1, 'on a dot: no line');
  assert.equal(tapLine(S3, 1.5, 1.5, z), -1, 'the middle of a box: four lines as near');
  assert.equal(tapLine(S3, 1.5, 1.4, z), -1, 'not near enough to a line');
  assert.equal(tapLine(S3, 1.5, 1.3, z), 4, 'near enough to B2-C2');
  // jittered taps on the middle of a line (10 px off at the cell each board gets at 360x640, 8x8 at 320x568):
  // that line, or nothing; never another; on the bigger cells nearly always the line
  const rand = mulberry32(9);
  for (const [id, cell] of [['3x3', 90], ['5x5', 59], ['6x6', 50], ['8x8', 34]]) {
    const cfg = SIZES[id];
    let hit = 0;
    for (let k = 0; k < 3000; k++) {
      const i = Math.floor(rand() * lineCount(cfg));
      const m = lineMid(cfg, i);
      const j = 10 / cell;
      const l = tapLine(cfg, m.x + (rand() * 2 - 1) * j, m.y + (rand() * 2 - 1) * j, dotZone(cell));
      assert.ok(l === i || l === -1, `${id}: a tap on ${i} drew ${l}`);
      if (l === i) hit++;
    }
    assert.ok(hit >= { '3x3': 2950, '5x5': 2950, '6x6': 2600, '8x8': 900 }[id], `${id}: ${hit}/3000 taps drew their line`);
  }
});

test('the dots a finger on a dot can go to', () => {
  const lines = newGame(S3).lines;
  assert.deepEqual(freeNeighbours(S3, lines, [0, 0]), [[1, 0], [0, 1]]);
  assert.equal(freeNeighbours(S3, lines, [1, 1]).length, 4);
  const l2 = lines.slice();
  l2[0] = 1;
  assert.deepEqual(freeNeighbours(S3, l2, [0, 0]), [[1, 0]], 'a drawn line: not that way');
  assert.ok(PAD + OFF >= 0.6, 'a finger a little off the paper still draws');
  assert.ok(MIN_CELL >= 44);
  assert.ok(DOT_R >= 0.12 && DOT_MIN_PX >= 5, 'the dots: big enough to see');
});

test('keys: the arrows move over the lines, down and up come back, Home and End', () => {
  for (const cfg of [S2, S4, SIZES['10x10']]) {
    const id = cfg.id;
    const L = lineCount(cfg);
    assert.equal(stepLine(cfg, 5, 'Home'), 0);
    assert.equal(stepLine(cfg, 0, 'End'), L - 1);
    assert.equal(stepLine(cfg, 0, 'ArrowLeft'), 0, 'the edge stays');
    assert.equal(stepLine(cfg, 0, 'ArrowUp'), 0);
    assert.equal(stepLine(cfg, 0, 'ArrowRight'), 1);
    // every line can be reached from line 0
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length) {
      const i = queue.shift();
      for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
        const n = stepLine(cfg, i, k);
        assert.ok(n >= 0 && n < L);
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      }
    }
    assert.equal(seen.size, L, `${id}: every line reachable by the arrows`);
    for (let i = 0; i < L; i++) {
      const d = stepLine(cfg, i, 'ArrowDown');
      // down then up comes back to the line or its neighbour (a row of verticals has one line more)
      if (d !== i) assert.ok(Math.abs(lineMid(cfg, stepLine(cfg, d, 'ArrowUp')).x - lineMid(cfg, i).x) <= 1, `${id}: down then up from ${i}`);
      if (d !== i) assert.ok(Math.abs(lineMid(cfg, d).x - lineMid(cfg, i).x) <= 0.5, `${id}: down from ${i} goes straight down`);
      const r = stepLine(cfg, i, 'ArrowRight');
      if (r !== i) assert.equal(stepLine(cfg, r, 'ArrowLeft'), i);
    }
  }
});

// ---------- the computer ----------

const simple = (cfg, s, rand) => {
  // a child's simple strategy: take a box when there is one, never give a third side when that can be helped
  const c = captureLines(cfg, s.lines, s.boxes);
  if (c.length) return c[0];
  const sf = safeLines(cfg, s.lines, s.boxes);
  const pool = sf.length ? sf : freeLines(s);
  return pool[Math.floor(rand() * pool.length)];
};
const level = (n) => (cfg, s, rand) => chooseMove(cfg, s, n, rand);

/** Play one game: 1 if `a` wins, 2 if `b` wins, 0 a draw. Fails on an illegal line. */
function match(cfg, a, b, seed, starter) {
  const rand = mulberry32(seed);
  let s = newGame(cfg, starter);
  let moves = 0;
  while (!isOver(s)) {
    const l = (s.turn === 1 ? a : b)(cfg, s, rand);
    const n = play(cfg, s, l);
    assert.ok(n, `an illegal line ${l}`);
    s = n;
    assert.ok(++moves <= lineCount(cfg));
  }
  const [x, y] = scores(s);
  return x > y ? 1 : x < y ? 2 : 0;
}
function tally(cfg, a, b, n, seed0 = 1) {
  const w = [0, 0, 0];
  for (let k = 0; k < n; k++) w[match(cfg, a, b, seed0 + k * 7, (k % 2) + 1)]++;
  return { a: w[1], b: w[2], draw: w[0] };
}

test('every level plays only free lines, one at a time, to the end of every board', () => {
  for (const id of SIZE_IDS) {
    for (const lv of [1, 2, 3]) {
      const n = SIZES[id].cols >= 6 ? 3 : 6;
      const r = tally(SIZES[id], level(lv), level(lv), n, 11);
      assert.equal(r.a + r.b + r.draw, n);
    }
  }
  assert.equal(chooseMove(S2, drawAll(S2, Array.from({ length: 12 }, (_, i) => i)), 3), -1, 'nothing to draw');
});

test('every level takes a box that is there for the taking (easy too)', () => {
  const [top, bottom, left] = boxLines(S3, 4); // the middle box with three sides
  for (const lv of [1, 2, 3]) {
    for (let seed = 1; seed <= 20; seed++) {
      const s = drawAll(S3, [top, bottom, left]);
      const l = chooseMove(S3, s, lv, mulberry32(seed));
      assert.ok(play(S3, s, l).closed.length > 0, `level ${lv} seed ${seed}`);
    }
  }
});

test('medium and hard never give a third side while a safe line is left', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const rand = mulberry32(seed);
    let s = newGame(S4, 1);
    while (!isOver(s)) {
      const lv = s.turn === 1 ? 2 : 3;
      const caps = captureLines(S4, s.lines, s.boxes);
      const safe = safeLines(S4, s.lines, s.boxes);
      const l = chooseMove(S4, s, lv, rand);
      if (!caps.length && safe.length) assert.ok(safe.includes(l), `level ${lv} gave a third side with ${safe.length} safe lines left`);
      s = play(S4, s, l);
    }
  }
});

test('medium, out of safe lines, gives away as few boxes as it can', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const rand = mulberry32(seed);
    let s = newGame(S3, 1);
    while (!isOver(s)) {
      const caps = captureLines(S3, s.lines, s.boxes);
      const safe = safeLines(S3, s.lines, s.boxes);
      const l = chooseMove(S3, s, 2, rand);
      if (s.turn === 2 && !caps.length && !safe.length) {
        const least = Math.min(...freeLines(s).map((x) => giftOf(S3, s.lines, s.boxes, x)));
        assert.equal(giftOf(S3, s.lines, s.boxes, l), least);
      }
      s = play(S3, s, s.turn === 2 ? l : simple(S3, s, rand));
    }
  }
});

test('chain counting: the end in chains and cycles', () => {
  assert.equal(endValue([]), 0);
  assert.equal(endValue([1]), -1, 'one box: the other takes it');
  assert.equal(endValue([2]), -2);
  assert.equal(endValue([3]), -3, 'the last chain: all of it');
  // two chains of three: the other takes one and leaves two (keeps control), the opener then gives the last three
  assert.equal(endValue([3, 3]), -2);
  assert.equal(endValue([4, 4, 4]), -4);
  assert.ok(endValue([1, 1]) === 0, 'two single boxes: one each');
  assert.equal(endValue([-4]), -4, 'a cycle alone: all four');
  assert.ok(endValue([3, 4, 5]) < 0, 'opening long chains loses');
});

test('components: chains and a cycle in a position with no safe line', () => {
  // 2×2: draw only the four inner lines' complement... the outer ring of 8 lines: the four boxes form a cycle
  const outer = [];
  for (let i = 0; i < lineCount(S2); i++) if (lineBoxes(S2, i).length === 1) outer.push(i);
  const s = drawAll(S2, outer);
  const comps = components(S2, s.lines, s.boxes);
  assert.equal(comps.length, 1);
  assert.equal(comps[0].kind, 'cycle');
  assert.equal(comps[0].boxes.length, 4);
});

test('hard keeps control: with a long chain handed over and more to come, it leaves the last two', () => {
  // 4×4 with every horizontal line drawn: four rows, each a chain of four boxes open at both ends
  const cfg = S4;
  const drawn = [];
  for (let i = 0; i < hCount(cfg); i++) drawn.push(i);
  const base = drawAll(cfg, drawn, 1);
  assert.equal(safeLines(cfg, base.lines, base.boxes).length, 0, 'a position of four chains');
  assert.equal(components(cfg, base.lines, base.boxes).length, 4);
  // the child opens the top row at its right end
  const right = hCount(cfg) + cfg.cols;
  const opened = (lv) => {
    let s = play(cfg, { ...base, turn: 1 }, right);
    assert.equal(s.turn, 2);
    let took = 0;
    while (s.turn === 2 && !isOver(s)) {
      const n = play(cfg, s, chooseMove(cfg, s, lv, mulberry32(3)));
      took += n.closed.length;
      s = n;
    }
    return { took, s };
  };
  const hard = opened(3);
  assert.equal(hard.took, 2, 'hard takes two and leaves two');
  assert.equal(captureLines(cfg, hard.s.lines, hard.s.boxes).length, 1, 'the child takes the two with one line');
  const medium = opened(2);
  assert.equal(medium.took, 4, 'medium takes the whole chain');
});

test('hard opens a chain of two in the middle (nothing to keep for later)', () => {
  // 2×2 with every horizontal line drawn: two rows, each a chain of two boxes
  const cfg = S2;
  const H = hCount(cfg);
  const s = drawAll(cfg, Array.from({ length: H }, (_, i) => i), 1);
  assert.equal(safeLines(cfg, s.lines, s.boxes).length, 0);
  for (let seed = 1; seed <= 10; seed++) {
    const l = chooseMove(cfg, s, 3, mulberry32(seed));
    assert.equal(lineBoxes(cfg, l).length, 2, 'the line between the two boxes');
    assert.ok(l >= H, 'a vertical middle line');
  }
});

test('balance: a child who takes boxes and avoids third sides beats easy most of the time', () => {
  for (const cfg of [S2, S3, S4]) {
    const id = cfg.id;
    const r = tally(cfg, simple, level(1), 120);
    assert.ok(r.a >= 2 * r.b, `${id}: simple ${r.a}, easy ${r.b}, draws ${r.draw}`);
    assert.ok(r.b > 0 || id !== '2x2' || r.draw > 0, `${id}: easy is not a wall`);
  }
  const r3 = tally(S3, simple, level(1), 200);
  assert.ok(r3.a >= 150, `3x3: the simple strategy wins ${r3.a}/200 against easy`);
  assert.ok(r3.b >= 1, `3x3: easy still wins sometimes (${r3.b}/200)`);
});

test('balance: medium beats easy, hard beats easy nearly always and medium most of the time', () => {
  for (const cfg of [S3, S4, SIZES['5x5']]) {
    const id = cfg.id;
    const n = id === '5x5' ? 60 : 120;
    const me = tally(cfg, level(2), level(1), n);
    assert.ok(me.a >= 0.8 * n, `${id}: medium ${me.a}/${n} against easy`);
    const he = tally(cfg, level(3), level(1), n);
    assert.ok(he.a >= 0.85 * n, `${id}: hard ${he.a}/${n} against easy`);
    const hm = tally(cfg, level(3), level(2), n);
    assert.ok(hm.a > hm.b, `${id}: hard ${hm.a}, medium ${hm.b}, draws ${hm.draw}`);
    assert.ok(hm.b > 0, `${id}: hard can be beaten (by medium ${hm.b}/${n})`);
  }
});

test('the hard level answers quickly on every board', () => {
  for (const id of SIZE_IDS) {
    const cfg = SIZES[id];
    let worst = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const rand = mulberry32(seed);
      let s = newGame(cfg, 1);
      while (!isOver(s)) {
        const t0 = performance.now();
        const l = chooseMove(cfg, s, s.turn === 2 ? 3 : 2, rand);
        if (s.turn === 2) worst = Math.max(worst, performance.now() - t0);
        s = play(cfg, s, l);
      }
    }
    assert.ok(worst < 250, `${id}: a hard move took ${worst.toFixed(0)} ms`);
  }
});

// ---------- the game around it ----------

test('meta: the smallest board of each age band, together and easy and medium are free; the rest and hard are full', () => {
  assert.equal(meta.id, 'kamertje');
  assert.equal(meta.group, 'board');
  assert.deepEqual(meta.freeSizes, BANDS.map((b) => sizesForBand(b)[0]), 'the smallest of each band');
  for (const size of ['3x3', '6x6', '8x8']) {
    assert.equal(meta.isLocked({ size, mode: 'duo', level: 1 }, false), false, size);
    assert.equal(meta.isLocked({ size, mode: 'cpu', level: 1 }, false), false);
    assert.equal(meta.isLocked({ size, mode: 'cpu', level: 2 }, false), false);
    assert.equal(meta.isLocked({ size, mode: 'cpu', level: 3 }, false), true);
  }
  for (const size of ['5x5', '10x10']) {
    assert.equal(meta.isLocked({ size, mode: 'duo', level: 1 }, false), true, size);
    assert.equal(meta.isLocked({ size, mode: 'cpu', level: 1 }, false), true);
  }
  for (const size of SIZE_IDS) for (const lv of [1, 2, 3]) assert.equal(meta.isLocked({ size, mode: 'cpu', level: lv }, true), false);
});

test('save: wins against the computer per board and level, only through recordStars; keys travel', () => {
  assert.equal(winKey({ size: '3x3', level: 2 }), 'cpu-3x3-2');
  for (const id of SIZE_IDS) for (const lv of [1, 2, 3]) assert.match(winKey({ size: id, level: lv }), /^[A-Za-z0-9:_.\-]{1,64}$/);
  const src = read('web/games/kamertje/kamertje.js');
  assert.match(src, /store\.recordStars\(meta\.id, key, \(wins\(\)\[key\] \|\| 0\) \+ 1\)/);
  assert.match(src, /if \(over\.winner === 1 && setup\.mode === 'cpu' && !game\.counted\)/, 'only the child\'s wins against the computer, once a game');
  assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|speechSynthesis/);
  assert.doesNotMatch(src, /setInterval|requestAnimationFrame\(loop/, 'no clock in play');
  assert.match(src, /'friends'/);
  assert.match(src, /'duoStarter'/);
});

test('art: three friends, each its own colour and sign; no ids, url(#), use, styles or text', () => {
  assert.deepEqual(FRIENDS, ['blokje', 'bol', 'punt']);
  assert.equal(new Set(Object.values(TINT)).size, 3);
  assert.equal(nextFriend('blokje', 'bol'), 'punt');
  assert.equal(nextFriend('punt', 'blokje'), 'bol');
  assert.match(markSvg('blokje', 0.5, 0.5, 0.4), /^<rect /);
  assert.match(markSvg('bol', 0.5, 0.5, 0.4), /^<circle /);
  assert.match(markSvg('punt', 0.5, 0.5, 0.4), /^<path /);
  for (const svg of [tileSvg(), sizeSvg(3), sizeSvg(10), ...FRIENDS.map((f) => friendSvg(f))]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text|<image/);
    assert.match(svg, /aria-hidden="true"/);
  }
});

test('the game: one tile in Bordspellen, a menu and a board screen, the board pointer-driven', () => {
  assert.ok(GAMES.some((g) => g.id === 'kamertje' && g.group === 'board'));
  const html = read('web/index.html');
  for (const id of ['screen-kamertje-menu', 'screen-kamertje', 'kamertje-menu', 'kamertje-board', 'kamertje-undo', 'kamertje-end', 'kamertje-status']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(read('web/games/kamertje/kamertje.css'), /\.kv-board \{[^}]*touch-action: none;/);
  assert.match(read('web/js/game-loaders.js'), /kamertje: \(\) => import\('\.\.\/games\/kamertje\/kamertje\.js'\)/);
  const src = read('web/games/kamertje/kamertje.js');
  assert.match(src, /boardEl\.addEventListener\('pointerup'/, 'a line is drawn on letting go');
  assert.doesNotMatch(src, /addEventListener\('pointerdown'[^]*?playLine\([^]*?boardEl\.addEventListener\('pointermove'/, 'never on the finger going down');
});

// Live on Mark's "Top zo goed, mag live" (mail of 12 Dec 2026, 12:59): true, or false after a kill (promote.yml).
test('release flag: kamertje is live (true), or false after a kill; its Plannen / Roadmap line follows the flag', () => {
  assert.ok([true, false].includes(RELEASE.kamertje), 'true, or false after a kill; never back to test');
  assert.equal(released('kamertje'), RELEASE.kamertje === true);
  assert.equal(resolveFlags(RELEASE, false).kamertje, RELEASE.kamertje);
  // the line carries data-release, so a kill hides it again (showReleased); shipped hidden only while off
  const hidden = RELEASE.kamertje === true ? '' : ' hidden';
  assert.match(read('web/nl/plannen/index.html'), new RegExp(`<li data-release="kamertje"${hidden}><strong>Kamertje verhuren</strong>`));
  assert.match(read('web/en/roadmap/index.html'), new RegExp(`<li data-release="kamertje"${hidden}><strong>Dots and Boxes</strong>`));
});
