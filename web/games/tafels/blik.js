// Tafels › Blikjes spuiten (Can splash): the rules, pure. Mark's mail of 15 Dec 2026: "Voor tafels... Misschien maken
// we het leuk om met een waterpistool op blikjes te schieten die de juiste cijfers heeft? Verkeerd blikje is uitkomst
// vertellen en nee... dat is niet het juiste antwoord". The screen is blik-ui.js.
//
// A round is ROUND_LEN sums from the chosen tables (rules.js makeRound: each fact once, the near misses). The four
// numbers of a sum stand on the fence as cans. The child squirts one: the right can tumbles off with a splash; another
// can stays standing and rests, the line says kindly what the sum is ("Nee, dat is niet het goede antwoord. 3 × 4 is
// 12.") and the right can glows, so a sum is never a dead end. No clock, no lives, no score: nothing is counted or
// saved but the how-to card (howSeen.blik).

import { ROUND_LEN, OPTIONS, makeRound, isRight } from './rules.js';

export { ROUND_LEN };
/** Cans on the fence for a sum: the four numbers of rules.js. */
export const CANS = OPTIONS;
/** The right can glows after this many misses: at the first, as the line tells the answer. */
export const GLOW_AFTER = 1;
/** The cans' looks: each its own colour and its own pattern (stripes, dots, zigzag, rings), so they differ by shape too. */
export const LOOKS = Object.freeze(['streep', 'stip', 'zigzag', 'ring']);

/** The looks of sum `i`'s cans, in the order the numbers stand: a turn of LOOKS, so a can's look moves on each sum. */
export function looksOf(i) {
  const k = ((i % LOOKS.length) + LOOKS.length) % LOOKS.length;
  return [...LOOKS.slice(k), ...LOOKS.slice(0, k)];
}

/** A new round from `tables` (cleaned by the caller), seeded. */
export function newBlik({ tables, seed }) {
  return { tables: tables.slice(), seed, qs: makeRound({ tables, seed }), i: 0, tried: [], misses: 0, hit: null, done: false };
}

/** The sum now. */
export const sumOf = (s) => s.qs[s.i];

/** Does the right can glow now? */
export const glowing = (s) => !s.hit && s.misses >= GLOW_AFTER;

/**
 * The child squirts the can with number `n`. Returns 'hit' (the right can: it tumbles), 'miss' (another can: it rests,
 * the answer is told and glows) or 'none' (between sums, after the round, a can that already rests, no such can).
 */
export function squirt(s, n) {
  if (!s || s.done || s.hit !== null) return 'none';
  const q = sumOf(s);
  if (!q.options.includes(n) || s.tried.includes(n)) return 'none';
  if (isRight(q, n)) {
    s.hit = n;
    return 'hit';
  }
  s.tried.push(n);
  s.misses += 1;
  return 'miss';
}

/** After a hit: the next sum with new cans, or the end of the round (done). Returns whether a sum follows. */
export function nextSum(s) {
  if (!s || s.done || s.hit === null) return false;
  if (s.i + 1 >= ROUND_LEN) {
    s.done = true;
    return false;
  }
  s.i += 1;
  s.tried = [];
  s.misses = 0;
  s.hit = null;
  return true;
}
