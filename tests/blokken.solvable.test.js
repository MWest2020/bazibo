// Blokkenregen: can every round be finished, and does play never get stuck? The completability proof
// (AGENTS.md, Hard rules; #146): for every age, SOLVABLE_SEEDS seeds, a careful player (rules.js
// bestPlacement: turn at the top, then slide, then drop, exactly as taps and swipes do) reaches the
// age's goal through the game's own move, rotate and drop.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): for an action game
// that means no stuck well. There is no game over at all: a shape with no room at the top empties
// the well (and the game says so). So random children tap, swipe, wait and drop for a long while,
// and after every action there is a shape in the well where it fits (or the round is won), the well
// never stays full; from wherever they leave it, the careful player still reaches the goal. A child
// who never touches anything is never stuck either: the well fills, empties and play goes on.
//
// SOLVABLE_SEEDS=1000 node --test tests/blokken.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGES, AGE_IDS, newGame, move, rotate, tick, drop, fits, bestPlacement } from '../web/games/blokken/rules.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 200;
const seedOf = (i) => Math.imul(i + 5, 2654435761) >>> 0 || 1;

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

/** The well's promise after every action: won, or a shape in the well where it fits. */
function inPlay(st, where) {
  if (st.done) {
    assert.ok(st.rows >= st.goal, `${where}: done before the goal`);
    return;
  }
  assert.ok(st.piece, `${where}: no shape in the well`);
  assert.ok(fits(st, st.piece), `${where}: the shape overlaps the blocks`);
}

/** The careful player from here to the goal; returns the state (or fails after `limit` shapes). */
function carefully(st, where, limit = 400) {
  const start = st.pieces;
  while (!st.done) {
    const best = bestPlacement(st);
    assert.ok(best, `${where}: no place for the shape`);
    let guard = 0;
    while (st.piece.rot !== best.rot && guard++ < 4) st = rotate(st);
    guard = 0;
    while (st.piece.x !== best.x && guard++ < 20) {
      const m = move(st, Math.sign(best.x - st.piece.x));
      if (m === st) break;
      st = m;
    }
    st = drop(st).st;
    inPlay(st, where);
    assert.ok(st.pieces - start < limit, `${where}: the careful player did not reach the goal in ${limit} shapes`);
  }
  return st;
}

for (const age of AGE_IDS) {
  test(`${age}: ${SEEDS} seeds, a careful player reaches the goal through the game's own moves`, () => {
    let most = 0;
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      const st = carefully(newGame(age, seed), `${age} seed ${seed}`);
      assert.ok(st.rows >= AGES[age].goal);
      most = Math.max(most, st.pieces);
    }
    console.log(`blokken ${age}: every round reached the goal, the longest in ${most} shapes`);
  });
}

const PLAYS = Math.max(20, Math.round(SEEDS / 2));
for (const age of AGE_IDS) {
  test(`${age}: ${PLAYS} children tapping, swiping and dropping at random: never a stuck well, and the goal from wherever they stop`, () => {
    let emptied = 0;
    for (let k = 0; k < PLAYS; k++) {
      const rand = rand32(k * 13 + 1);
      let st = newGame(age, seedOf(k + 7000));
      const where = `${age} child ${k}`;
      const stopAt = 5 + Math.floor(rand() * 60);
      for (let a = 0; a < 6000 && !st.done && st.pieces < stopAt; a++) {
        const x = rand();
        if (x < 0.2) st = rotate(st);
        else if (x < 0.45) st = move(st, -1);
        else if (x < 0.7) st = move(st, 1);
        else if (x < 0.76) st = drop(st).st;
        else st = tick(st).st;
        inPlay(st, `${where} action ${a}`);
      }
      emptied += st.helps;
      carefully(st, `${where} from shape ${st.pieces}`);
    }
    console.log(`blokken ${age}: random children had the well emptied ${emptied} times (said on screen), never stuck`);
  });
}

test('a child who never touches anything: the well fills, empties and play goes on, never stuck', () => {
  for (const age of AGE_IDS) {
    let st = newGame(age, 99);
    let ticks = 0;
    while (st.helps < 3 && ticks < 20000) {
      st = tick(st).st;
      inPlay(st, `${age} tick ${ticks}`);
      ticks++;
    }
    assert.equal(st.helps, 3, `${age}: the well never emptied`);
    // and from that full-and-emptied well, careful play still reaches the goal
    carefully(st, `${age} after three empties`);
  }
});
