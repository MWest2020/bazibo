// Mollentuin: can every garden be cleared by looking, and is a child never stuck without knowing?
// The completability proof (AGENTS.md, Hard rules; #146): for every age, SOLVABLE_SEEDS seeds and
// every square as the first tap, makeGarden gives a garden that rules.js's `solvable` clears by
// looking and that a child who looks clears too: the test's own looker reads only the open squares'
// numbers and lifts the grass with the game's own dig, never on a mole (no peek), to the win.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a dig never loses
// (a mole only peeks), but a sign keeps the spade off its square, and with a sign on every closed
// square nothing seems left to tap. rules.js's `signsOnly` (what the game uses: the line says to tap
// a sign away, and the signs glow) must be exactly that position, with a sign that can come away on
// grass without a mole; and from any position a random child reaches, the garden is finished by
// tapping the wrong signs away and lifting the grass with the game's own toggleSign and dig.
//
// SOLVABLE_SEEDS=200 node --test tests/mollen.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGES, AGE_IDS, MAX_TRIES, neighbours, makeGarden, solvable, newPlay, dig, toggleSign, isWon, signsOnly, rng } from '../web/games/mollen/rules.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 30;
const seedOf = (i) => Math.imul(i + 3, 2246822519) >>> 0 || 1;

/**
 * A child who looks: only the numbers on open squares and the moles it worked out. A number with all
 * its moles found frees the rest around it; a number with as many closed squares as moles left has
 * a mole under each; and one number's closed squares inside another's tell about the difference.
 * Lifts grass only where it is sure (through dig); returns the play, or null when looking is not
 * enough.
 */
function lookAndClear(g, play) {
  const { w, h } = g;
  const n = w * h;
  const mole = new Array(n).fill(false);
  for (let round = 0; round < n * 4 && !play.done; round++) {
    const sure = new Set();
    const info = [];
    for (let i = 0; i < n; i++) {
      if (!play.opened[i] || !g.counts[i]) continue;
      const near = neighbours(w, h, i);
      const closed = near.filter((j) => !play.opened[j] && !mole[j]);
      if (!closed.length) continue;
      const rest = g.counts[i] - near.filter((j) => mole[j]).length;
      if (rest === 0) closed.forEach((j) => sure.add(j));
      else if (rest === closed.length) closed.forEach((j) => (mole[j] = true));
      else info.push({ closed, rest });
    }
    if (!sure.size) {
      for (const a of info) {
        for (const b of info) {
          if (a === b || !a.closed.every((j) => b.closed.includes(j))) continue;
          const diff = b.closed.filter((j) => !a.closed.includes(j));
          if (!diff.length) continue;
          if (b.rest === a.rest) diff.forEach((j) => sure.add(j));
          else if (b.rest - a.rest === diff.length) diff.forEach((j) => (mole[j] = true));
        }
      }
    }
    for (const j of sure) {
      if (mole[j] || play.opened[j]) continue;
      if (play.signs[j]) play = toggleSign(play, j);
      const r = dig(g, play, j);
      assert.equal(r.kind, 'open', 'the looker lifted grass over a mole');
      play = r.play;
    }
  }
  return play.done ? play : null;
}

for (const age of AGE_IDS) {
  const { w, h, moles } = AGES[age];
  test(`${age}: ${SEEDS} seeds, every first tap: a garden cleared by looking, through the game's own dig`, () => {
    let most = 0;
    for (let s = 0; s < SEEDS; s++) {
      for (let first = 0; first < w * h; first++) {
        const seed = seedOf(s * 101 + first);
        const g = makeGarden(age, seed, first);
        const where = `${age} seed ${seed} first ${first}`;
        assert.ok(g.tries <= MAX_TRIES && solvable(g), `${where}: only luck clears it`);
        assert.equal(g.moles.filter(Boolean).length, moles);
        const r = dig(g, newPlay(w, h), first);
        assert.equal(r.kind, 'open', `${where}: the first tap was not safe`);
        assert.ok(!r.play.done, `${where}: the first tap finished the garden`);
        const end = lookAndClear(g, r.play);
        assert.ok(end, `${where}: looking alone does not clear it`);
        assert.ok(isWon(g, end) && end.peeks.length === 0);
        most = Math.max(most, g.tries);
      }
    }
    console.log(`mollen ${age}: ${SEEDS * w * h} gardens cleared by looking, at most ${most} tried for one`);
  });
}

/** Finish from here as the game lets a child: tap the signs on grass without a mole away, lift the rest. */
function finishFrom(g, play) {
  for (let i = 0; i < g.w * g.h; i++) {
    if (g.moles[i] || play.opened[i]) continue;
    if (play.signs[i]) {
      const before = play;
      play = toggleSign(play, i);
      assert.notEqual(play, before, `the sign on ${i} (no mole) cannot be tapped away`);
    }
    play = dig(g, play, i).play;
  }
  return play;
}

const PLAYS = Math.max(20, SEEDS * 4);
for (const age of AGE_IDS) {
  const { w, h } = AGES[age];
  const n = w * h;
  test(`${age}: ${PLAYS} children digging and putting up signs at random: the sign line is exactly right, and every position can be finished`, () => {
    let stuck = 0;
    for (let k = 0; k < PLAYS; k++) {
      const rand = rng(k * 7 + 11);
      const signy = 0.15 + 0.5 * rand(); // some children put up many signs, some few
      const first = Math.floor(rand() * n);
      const g = makeGarden(age, seedOf(k), first);
      let play = dig(g, newPlay(w, h), first).play;
      let wasStuck = false;
      for (let m = 0; m < 400 && !play.done; m++) {
        const closed = [...Array(n).keys()].filter((i) => !play.opened[i]);
        const i = closed[Math.floor(rand() * closed.length)];
        // the sign tool or a held finger toggles a sign; the spade lifts grass, or takes a sign away
        if (rand() < signy) play = toggleSign(play, i);
        else if (play.signs[i]) play = toggleSign(play, i);
        else play = dig(g, play, i).play;
        const where = `${age} child ${k} move ${m}`;
        const free = closed.filter((j) => !play.opened[j] && !play.signs[j]);
        assert.equal(signsOnly(g, play), !play.done && free.length === 0, `${where}: the sign line`);
        if (signsOnly(g, play)) {
          wasStuck = true;
          // the way out the line names: a sign that comes away, on grass without a mole
          const away = closed.filter((j) => play.signs[j] && !g.moles[j]);
          assert.ok(away.length, `${where}: no sign to tap away`);
          for (const j of away) assert.ok(!play.peeks.includes(j), `${where}: the sign on ${j} is a peeked mole's`);
        }
        // from here: the wrong signs away, the rest of the grass up, won
        if (m % 7 === 0) assert.ok(finishFrom(g, play).done, `${where}: cannot be finished from here`);
      }
      if (!play.done) assert.ok(finishFrom(g, play).done);
      if (wasStuck) stuck++;
    }
    console.log(`mollen ${age}: ${stuck} of ${PLAYS} random children had a sign on every closed square (now the line says to tap one away)`);
  });
}

test('the sign line: a sign on the last grass without a mole, then tapped away and the garden won', () => {
  const g = makeGarden('a3', 3, 12);
  let play = dig(g, newPlay(5, 5), 12).play;
  assert.equal(signsOnly(null, play), false, 'before the first tap there is no garden');
  const safe = g.moles.map((m, i) => (!m && !play.opened[i] ? i : -1)).filter((i) => i >= 0);
  const last = safe.pop();
  for (const i of safe) play = dig(g, play, i).play;
  assert.equal(signsOnly(g, play), false, 'grass without a sign is left');
  play = toggleSign(play, last);
  assert.equal(signsOnly(g, play), false, 'the moles have no signs yet');
  // a sign on every mole, one of them after a peek
  const [peek, ...rest] = g.moles.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
  play = dig(g, play, peek).play;
  for (const i of rest) play = toggleSign(play, i);
  assert.equal(signsOnly(g, play), true, 'a sign on every closed square, one on grass without a mole');
  assert.equal(toggleSign(play, peek), play, 'a peeked mole keeps its sign');
  play = toggleSign(play, last);
  assert.equal(signsOnly(g, play), false);
  play = dig(g, play, last).play;
  assert.ok(play.done);
  assert.equal(signsOnly(g, play), false, 'won: no line');
});
