// Tafels: every sum of every round can be finished (AGENTS.md, Hard rules: completability).
// The generator over every choice of tables (all 1023) and many seeds per choice, played with the
// game's own rules (rules.js):
//   - every sum has exactly one right number among its four options, and no two options are the same;
//   - the helping sum the support shows comes to that answer, and the grid shows exactly the answer
//     in dots, turned or not (so the support always leads to the right number);
//   - a child who taps every option in turn reaches the answer within the four taps (it glows after
//     GLOW_AFTER misses), so no sum is ever a dead end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../web/games/tafels/rules.js';

const SEEDS = 40;

function unfinishable(q) {
  const right = q.options.filter((n) => R.isRight(q, n));
  if (right.length !== 1) return `${right.length} right options`;
  if (q.options.length !== R.OPTIONS) return `${q.options.length} options`;
  if (new Set(q.options).size !== q.options.length) return 'two options are the same';
  if (R.supportValue(R.support(q.a, q.b)) !== q.answer) return 'the helping sum does not come to the answer';
  for (const turned of [false, true]) {
    const { rows, cols } = R.gridOf(q.a, q.b, turned);
    if (rows * cols !== q.answer) return 'the dots do not count to the answer';
  }
  // tapping the options one by one: the answer is reached, and glows after GLOW_AFTER misses
  let misses = 0;
  for (const n of q.options) {
    if (R.isRight(q, n)) return null;
    misses += 1;
    if (misses >= R.GLOW_AFTER) return null; // the glow shows the way from here
  }
  return 'no option was the answer';
}

test('every sum of every round, for every choice of tables, can be finished', () => {
  let rounds = 0;
  for (let mask = 1; mask < 1 << R.TABLES.length; mask++) {
    const tables = R.TABLES.filter((_, k) => mask & (1 << k));
    for (let seed = 1; seed <= SEEDS; seed++) {
      const qs = R.makeRound({ tables, seed: R.hashSeed(`${mask}:${seed}`) });
      assert.equal(qs.length, R.ROUND_LEN);
      for (const q of qs) {
        const why = unfinishable(q);
        assert.equal(why, null, `tables ${tables}, seed ${seed}, ${q.a} x ${q.b}: ${why}`);
      }
      rounds += 1;
    }
  }
  assert.equal(rounds, 1023 * SEEDS);
});

test('every sum of the tables 1 to 10 has a helping sum that comes to its answer', () => {
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) assert.equal(R.supportValue(R.support(a, b)), a * b, `${a} x ${b}`);
});

test('every choice of tables the menu allows can be played (never empty, free part without the full version)', () => {
  for (let mask = 0; mask < 1 << R.TABLES.length; mask++) {
    const saved = R.TABLES.filter((_, k) => mask & (1 << k));
    for (const owned of [false, true]) {
      const tables = R.cleanChoice(saved, owned);
      assert.ok(tables.length >= 1);
      if (!owned) assert.ok(tables.every(R.isFree));
      assert.equal(R.makeRound({ tables, seed: mask + 1 }).length, R.ROUND_LEN);
    }
  }
});

// Tafelbord (bord.js): every game on both boards ends (a row or a full board), and at every turn the player has
// something to do: a move of one marker to a free square, or (stuck) any free square. Played out over many seeds
// with Bol against a child who taps any move, a sensible child, and two children together.
import * as B from '../web/games/tafels/bord.js';

test('Tafelbord: every game ends, and no turn is ever a dead end', () => {
  const any = (g, r) => {
    if (B.stuck(g)) {
      const free = g.owner.map((o, i) => (o === null ? i : -1)).filter((i) => i >= 0);
      return { free: free[Math.floor(r() * free.length)] };
    }
    const m = B.movesOf(g);
    const x = m[Math.floor(r() * m.length)];
    return { marker: x.marker, factor: x.factor };
  };
  const players = { random: [any, B.computerMove], sensible: [B.sensibleMove, B.computerMove], together: [any, any] };
  for (const board of B.BOARD_IDS) {
    for (const [name, [p0, p1]] of Object.entries(players)) {
      for (let seed = 1; seed <= 250; seed++) {
        let g = B.newGame(board, seed);
        const r = B.rng(seed * 13 + 5);
        let turns = 0;
        while (g.winner === null) {
          const can = B.movesOf(g).length > 0 || B.stuck(g);
          assert.ok(can, `${board} ${name} seed ${seed}: a turn with nothing to do`);
          const next = B.apply(g, (g.turn === 0 ? p0 : p1)(g, r));
          assert.ok(next, `${board} ${name} seed ${seed}: a chosen move was refused`);
          g = next;
          turns++;
          assert.ok(turns <= g.cells.length, `${board} ${name} seed ${seed}: more turns than squares`);
        }
        if (g.winner === 'draw') assert.ok(g.owner.every((o) => o !== null), 'a draw only on a full board');
        else assert.ok(g.won && g.won.length === g.line && g.won.every((i) => g.owner[i] === g.winner), 'a win is a whole row');
      }
    }
  }
});

// Blikjes spuiten (blik.js): every round for every choice of tables, played by a child who squirts the cans in turn
// (the answer glows after GLOW_AFTER misses), ends after ROUND_LEN sums; no sum is ever a dead end.
import * as BK from '../web/games/tafels/blik.js';

test('Blikjes spuiten: every round for every choice of tables can be played to its end', () => {
  let rounds = 0;
  for (let mask = 1; mask < 1 << R.TABLES.length; mask++) {
    const tables = R.TABLES.filter((_, k) => mask & (1 << k));
    for (let seed = 1; seed <= 8; seed++) {
      const s = BK.newBlik({ tables, seed: R.hashSeed(`blik:${mask}:${seed}`) });
      let sums = 0;
      do {
        const q = BK.sumOf(s);
        assert.equal(q.options.filter((n) => n === q.answer).length, 1, `${tables} ${q.a}x${q.b}`);
        let hit = false;
        for (const n of q.options) {
          const r = BK.squirt(s, n);
          if (r === 'hit') {
            hit = true;
            break;
          }
          assert.equal(r, 'miss');
          assert.ok(BK.glowing(s), 'the answer glows after a miss');
        }
        assert.ok(hit, `${tables} ${q.a}x${q.b}: the answer was not reached`);
        sums += 1;
      } while (BK.nextSum(s));
      assert.equal(sums, BK.ROUND_LEN);
      assert.ok(s.done);
      rounds += 1;
    }
  }
  assert.equal(rounds, 1023 * 8);
});
