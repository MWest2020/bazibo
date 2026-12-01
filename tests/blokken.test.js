// Blokkenregen (Block Rain): the shapes, turning, moving, landing, full rows, the gentle emptying of
// a full well, the seeded bag and a careful player who always reaches the goal (200 seeds per age).
import test from 'node:test';
import assert from 'node:assert/strict';
import { AGES, AGE_IDS, SHAPES, SHAPE_IDS, FALL_MS, FACE, starsFor, cellsOf, sizeOf, newGame, move, rotate, landingY, fullRows, clearRows, lock, tick, drop, fits, squares, bestPlacement } from '../web/games/blokken/rules.js';
import { meta } from '../web/games/blokken/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';

const key = (cells) => cells.map(([x, y]) => `${x},${y}`).sort().join(' ');

test('every shape is one piece of 2 to 5 squares, and no age uses the classic set of seven fours', () => {
  for (const id of SHAPE_IDS) {
    const { cells, face } = SHAPES[id];
    assert.ok(cells.length >= 2 && cells.length <= 5, id);
    assert.ok(face >= 0 && face < cells.length, `${id}: the face sits on one of its squares`);
    // connected through sides
    const seen = new Set([key([cells[0]])]);
    const todo = [cells[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      for (const c of cells) if (Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1 && !seen.has(key([c]))) (seen.add(key([c])), todo.push(c));
    }
    assert.equal(seen.size, cells.length, `${id} is one piece`);
  }
  // never the classic T, S, Z, L or J of four: only the line and the square, which are any game's
  const norm = (cells) => {
    const mx = Math.min(...cells.map((c) => c[0]));
    const my = Math.min(...cells.map((c) => c[1]));
    return key(cells.map(([x, y]) => [x - mx, y - my]));
  };
  const spin = (cells) => {
    const out = [];
    let c = cells;
    for (let k = 0; k < 4; k++) {
      out.push(norm(c), norm(c.map(([x, y]) => [-x, y])));
      c = c.map(([x, y]) => [-y, x]);
    }
    return out;
  };
  const classic = [[[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]]];
  for (const id of SHAPE_IDS) for (const c of classic) assert.ok(!spin(c).includes(norm(SHAPES[id].cells)), `${id} is a classic four (T, S/Z or L/J)`);
  for (const age of AGE_IDS) {
    const fours = AGES[age].shapes.filter((s) => SHAPES[s].cells.length === 4);
    assert.ok(fours.length <= 2, `${age} has ${fours.length} shapes of four`);
    assert.ok(AGES[age].shapes.some((s) => SHAPES[s].cells.length !== 4), `${age} mixes in shapes that are not four squares`);
  }
  assert.deepEqual(AGES.a3.shapes.map((s) => SHAPES[s].cells.length).sort(), [2, 3, 3], 'the youngest get twos and threes only');
  assert.equal(FALL_MS, 1000, 'one row a second for every age');
});

test('a quarter turn four times is the shape again; a turn keeps the squares and their count', () => {
  for (const id of SHAPE_IDS) {
    const c0 = cellsOf(id, 0);
    assert.equal(key(cellsOf(id, 4)), key(c0), id);
    for (let r = 0; r < 4; r++) {
      const c = cellsOf(id, r);
      assert.equal(c.length, c0.length);
      assert.ok(c.every(([x, y]) => x >= 0 && y >= 0), `${id} rot ${r} starts at 0`);
      const [w, h] = sizeOf(c);
      const [w0, h0] = sizeOf(c0);
      assert.deepEqual(r % 2 ? [h, w] : [w, h], [w0, h0], `${id} rot ${r}: width and height swap`);
    }
  }
  // the hook turns clockwise: its foot goes from bottom-right to bottom-left
  assert.equal(key(cellsOf('hoek', 1)), key([[0, 0], [1, 0], [0, 1]]));
});

test('turning in the well: against a wall it is nudged in, never through a block or the floor', () => {
  let st = newGame('a8', 3);
  st = { ...st, piece: { kind: 'paal', rot: 1, x: st.w - 1, y: 3 } }; // standing up against the right wall
  assert.ok(fits(st, st.piece));
  const r = rotate(st);
  assert.notEqual(r, st, 'the turn happens');
  assert.ok(fits(r, r.piece), 'nudged inside the well');
  assert.equal(r.piece.rot, 2);
  // boxed in by blocks on every side: no turn
  const w = st.w;
  const board = new Array(st.w * st.h).fill(1);
  for (let y = 3; y < 7; y++) board[y * w + 2] = 0;
  const boxed = { ...st, board, piece: { kind: 'paal', rot: 1, x: 2, y: 3 } };
  assert.ok(fits(boxed, boxed.piece));
  assert.equal(rotate(boxed), boxed);
});

test('moving: one square at a time, never through a wall or a block', () => {
  let st = newGame('a3', 5);
  for (let i = 0; i < 10; i++) st = move(st, -1);
  assert.equal(st.piece.x, 0);
  assert.equal(move(st, -1), st);
  for (let i = 0; i < 10; i++) st = move(st, 1);
  const [pw] = sizeOf(cellsOf(st.piece.kind, st.piece.rot));
  assert.equal(st.piece.x + pw, st.w);
  const board = st.board.slice();
  board[st.piece.y * st.w + st.piece.x - 1] = 1;
  const blocked = { ...st, board };
  assert.equal(move(blocked, -1), blocked);
});

test('full rows float away and the rows above drop down; other rows stay as they were', () => {
  const w = 3;
  const board = [0, 2, 0, 1, 1, 1, 3, 0, 3, 4, 4, 4];
  assert.deepEqual(fullRows(board, w), [1, 3]);
  assert.deepEqual(clearRows(board, w, [1, 3]), [0, 0, 0, 0, 0, 0, 0, 2, 0, 3, 0, 3]);
  assert.deepEqual(clearRows(board, w, []), board);
});

test('a piece that lands joins the board with its face, clears a full row and the next shape comes', () => {
  let st = newGame('a3', 9);
  const w = st.w;
  const board = st.board.slice();
  for (let x = 0; x < w - 2; x++) board[(st.h - 1) * w + x] = 1; // a bottom row missing its last two
  st = { ...st, board, piece: { kind: 'duo', rot: 0, x: w - 2, y: 0 } };
  const next = st.next;
  const { st: after, cleared, emptied } = drop(st);
  assert.deepEqual(cleared, [st.h - 1]);
  assert.equal(emptied, false);
  assert.equal(after.rows, 1);
  assert.ok(after.board.every((v) => v === 0), 'the row floated away');
  assert.equal(after.piece.kind, next);
  assert.ok(fits(after, after.piece));
  // a landing without a full row keeps the shape on the board, one square with the face
  const { st: kept } = drop(after);
  const placed = kept.board.filter((v) => v);
  assert.equal(placed.length, SHAPES[after.piece.kind].cells.length);
  assert.equal(placed.filter((v) => v >= FACE).length, 1);
});

test('the fall: one row per tick, then the piece stops and the next shape starts at the top', () => {
  let st = newGame('a6', 21);
  const land = landingY(st);
  for (let i = 0; i < land; i++) {
    const r = tick(st);
    assert.equal(r.locked, false);
    st = r.st;
  }
  assert.equal(st.piece.y, land);
  const r = tick(st);
  assert.equal(r.locked, true);
  assert.equal(r.st.piece.y, 0);
});

test('a full well never ends the game: it empties gently, counts a help and play goes on', () => {
  let st = newGame('a3', 4);
  const board = new Array(st.w * st.h).fill(1);
  for (let y = 0; y < st.h; y++) board[y * st.w + st.w - 1] = 0; // every row one short: no row ever fills
  board[0] = board[st.w] = 0; // room for the piece in the top left
  st = { ...st, board, piece: { kind: 'duo', rot: 1, x: 0, y: 0 } };
  const { st: after, emptied } = lock(st);
  assert.equal(emptied, true);
  assert.equal(after.helps, 1);
  assert.equal(after.done, false);
  assert.ok(after.board.every((v) => v === 0), 'the well is empty again');
  assert.ok(fits(after, after.piece));
  assert.deepEqual([starsFor(0), starsFor(1), starsFor(2), starsFor(5)], [3, 2, 1, 1]);
});

test('the shapes come from a seeded bag: each of the age’s shapes once in every run of a bag', () => {
  for (const age of AGE_IDS) {
    let st = newGame(age, 77);
    const seen = [st.piece.kind, st.next];
    for (let i = 0; i < AGES[age].shapes.length * 3; i++) {
      st = drop(st).st;
      if (st.done) break;
      seen.push(st.next);
    }
    const n = AGES[age].shapes.length;
    for (let b = 0; b + n <= seen.length; b += n) assert.deepEqual(seen.slice(b, b + n).sort(), AGES[age].shapes.slice().sort(), `${age}: bag ${b / n}`);
    assert.deepEqual(newGame(age, 77), newGame(age, 77), 'the same seed, the same round');
  }
});

test('a careful player reaches the goal in every age, 200 seeds each, mostly without help', () => {
  for (const age of AGE_IDS) {
    let helps = 0;
    let pieces = 0;
    for (let seed = 1; seed <= 200; seed++) {
      let st = newGame(age, seed);
      while (!st.done) {
        const best = bestPlacement(st);
        assert.ok(best, `${age} seed ${seed}: a place for the piece`);
        // turn first (at the top), then slide; exactly as a child's taps and swipes would
        let guard = 0;
        while (st.piece.rot !== best.rot && guard++ < 4) st = rotate(st);
        guard = 0;
        while (st.piece.x !== best.x && guard++ < 20) {
          const m = move(st, Math.sign(best.x - st.piece.x));
          if (m === st) break;
          st = m;
        }
        st = drop(st).st;
        assert.ok(st.pieces < 400, `${age} seed ${seed}: the round ends`);
      }
      assert.ok(st.rows >= AGES[age].goal);
      helps += st.helps;
      pieces += st.pieces;
    }
    assert.ok(helps <= 20, `${age}: the careful player needed the well emptied ${helps} times in 200 rounds`);
    console.log(`blokken ${age}: ${(pieces / 200).toFixed(1)} shapes a round, ${helps} helps in 200 rounds`);
  }
});

test('the free part is ages 3-5; the full version opens 6-7 and 8-10', () => {
  assert.equal(meta.group, 'action');
  assert.equal(meta.isLocked({ age: 'a3' }, false), false);
  assert.equal(meta.isLocked({ age: 'a6' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, true), false);
});

test('a transfer keeps rounds per age, the how-to cards and the last age', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"blokken":{"random":{"a3":4,"a6":-2},"howSeen":{"a3":true},"lastAge":"a6","junk":{"x":{"y":1}}}}}'));
  assert.deepEqual(out.games.blokken.random, { a3: 4 });
  assert.deepEqual(out.games.blokken.howSeen, { a3: true });
  assert.equal(out.games.blokken.lastAge, 'a6');
});
