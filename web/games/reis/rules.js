// Verhaalreis's questions and what an answer does, pure (tested in tests/reis.test.js and tests/reis.solvable.test.js).
// A trip is STEPS questions; every right answer moves the train, the car or Punt one step on (`pos` is the number of
// right answers, so it only ever goes up). A wrong answer greys that one choice, counts one mistake and changes
// nothing else: the route never goes back (AGENTS.md: never "wrong", nothing lost). After MAX_TRIES wrong tries on
// one question the right answer glows, so a question never stays stuck. Stars count mistakes only, never time.
//
// The questions per age reuse what the other games already have, pure and seeded: Tafels' sums (`makeRound`, the
// child's slips as the other choices), Klok kijken's quarter hours (`randomTime`, `answerOptions`: real slips) and
// Kleurenkermis's colour-blind-safe colours with their shapes. Counting, shapes and the sums to 20 are small
// generators of their own here.
import { makeRound as tafelRound, TABLES } from '../tafels/rules.js';
import { randomTime, answerOptions, sameFace } from '../klok/time.js';
import { WORD_COLOURS } from '../kermis/colours.js';

export const STEPS = 10;
export const MAX_TRIES = 2;

/** The ages: the kinds of question (in turn) and how many choices. */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3-5', kinds: Object.freeze(['tel', 'kleur', 'vorm']), options: 3 }),
  t2: Object.freeze({ age: '6-7', kinds: Object.freeze(['plus', 'gat', 'min', 'tien']), options: 3 }),
  t3: Object.freeze({ age: '8-10', kinds: Object.freeze(['keer', 'klok']), options: 4 }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));

/** Counting: 1 to COUNT_MAX things of the story. */
export const COUNT_MAX = 5;
/** The colours (Kleurenkermis's tier 2: told apart for every kind of colour vision, each with its own shape). */
export const COLOURS = WORD_COLOURS;
/** The shapes, all in one colour, so only the shape tells. */
export const SHAPES = Object.freeze(['rondje', 'vierkant', 'driehoek', 'ster']);
/** Klok kijken's tier used for 8-10: quarter hours, four choices in words. */
export const CLOCK_TIER = 't3';
/** Sums to 20 for 6-7. */
export const SUM_MAX = 20;

export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}
function shuffle(arr, rand) {
  for (let k = arr.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [arr[k], arr[j]] = [arr[j], arr[k]];
  }
  return arr;
}
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/** `n` numbers near `answer` (never the answer, within lo..hi, all different), the answer among them, shuffled. */
export function nearOptions(answer, n, rand, lo, hi) {
  const out = [answer];
  // one or two off first (the slips a child makes when counting on), three off only when the edge leaves no room
  const near = [...shuffle([answer + 1, answer - 1, answer + 2, answer - 2], rand), answer + 3, answer - 3];
  for (const x of near) {
    if (out.length >= n) break;
    if (x >= lo && x <= hi && !out.includes(x)) out.push(x);
  }
  for (let x = lo; out.length < n && x <= hi; x++) if (!out.includes(x)) out.push(x);
  return shuffle(out, rand);
}

/** A counting question: how many (1 to COUNT_MAX), three numbers to choose from. */
function countQ(rand, avoid) {
  let n;
  do n = 1 + Math.floor(rand() * COUNT_MAX);
  while (avoid.has(`tel:${n}`) && avoid.size < 40 && rand() < 0.9);
  return { kind: 'tel', n, answer: n, options: nearOptions(n, TIERS.t1.options, rand, 1, COUNT_MAX + 1) };
}
/** A colour question: which one is `colour`? Three of the four colours. */
function colourQ(rand, avoid) {
  let c;
  do c = pick(COLOURS, rand);
  while (avoid.has(`kleur:${c}`) && rand() < 0.9);
  const others = shuffle(COLOURS.filter((x) => x !== c), rand).slice(0, TIERS.t1.options - 1);
  return { kind: 'kleur', colour: c, answer: c, options: shuffle([c, ...others], rand) };
}
/** A shape question: where is the `shape`? Three of the four shapes. */
function shapeQ(rand, avoid) {
  let s;
  do s = pick(SHAPES, rand);
  while (avoid.has(`vorm:${s}`) && rand() < 0.9);
  const others = shuffle(SHAPES.filter((x) => x !== s), rand).slice(0, TIERS.t1.options - 1);
  return { kind: 'vorm', shape: s, answer: s, options: shuffle([s, ...others], rand) };
}
/** A sum to SUM_MAX: a + b (both 2 or more: no trivial + 1), the other choices one or two off. */
function plusQ(rand) {
  const total = 4 + Math.floor(rand() * (SUM_MAX - 3)); // 4..20
  const a = 2 + Math.floor(rand() * (total - 3)); // 2..total-2
  const b = total - a;
  return { kind: 'plus', a, b, answer: total, options: nearOptions(total, TIERS.t2.options, rand, 0, SUM_MAX) };
}
/** A take-away to SUM_MAX: a − b, never below 0; the slip of adding instead is never offered (it is above 20 often). */
function minQ(rand) {
  const a = 4 + Math.floor(rand() * (SUM_MAX - 3)); // 4..20
  const b = 2 + Math.floor(rand() * (a - 3)); // 2..a-2: the answer is 2 or more, never a trivial − 1
  const answer = a - b;
  return { kind: 'min', a, b, answer, options: nearOptions(answer, TIERS.t2.options, rand, 0, SUM_MAX) };
}
/** A missing addend: a + □ = c (c up to SUM_MAX, the gap 2 or more); the answer is the gap. */
function gapQ(rand) {
  const c = 5 + Math.floor(rand() * (SUM_MAX - 4)); // 5..20
  const a = 2 + Math.floor(rand() * (c - 3)); // 2..c-2: never 1 + □
  const answer = c - a;
  return { kind: 'gat', a, c, answer, options: nearOptions(answer, TIERS.t2.options, rand, 0, SUM_MAX) };
}
/** A bond to ten: a + □ = 10 (a 2..8), with a ten-frame to see it in. */
function tenQ(rand) {
  const a = 2 + Math.floor(rand() * 7); // 2..8: never a trivial 1 or 9
  return { kind: 'tien', a, c: 10, answer: 10 - a, options: nearOptions(10 - a, TIERS.t2.options, rand, 0, 10) };
}
/** A clock: Klok kijken's quarter hours, four times (as minutes since midnight) that are real slips. */
function clockQ(rand) {
  const t = randomTime(CLOCK_TIER, rand);
  const opts = answerOptions(t, CLOCK_TIER, rand, 'nl').map((o) => o.t);
  return { kind: 'klok', t, answer: opts.find((x) => sameFace(x, t)), options: opts };
}

const keyOf = (q) => {
  if (q.kind === 'tel') return `tel:${q.n}`;
  if (q.kind === 'kleur') return `kleur:${q.colour}`;
  if (q.kind === 'vorm') return `vorm:${q.shape}`;
  if (q.kind === 'klok') return `klok:${q.t % 720}`;
  if (q.kind === 'gat' || q.kind === 'tien') return `${q.kind}:${q.a}:${q.c}`;
  return `${q.kind}:${q.a}:${q.b}`;
};

/**
 * The STEPS questions of a trip for age `tier`, seeded. The kinds take turns (the first one drawn); no question twice
 * in a trip where there are enough (and never the same twice in a row); never the same answer twice in a row for
 * counting, colours and shapes (a child tapping the same place again would get it right by chance).
 */
export function makeQuestions({ tier, seed }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`reis: unknown tier ${tier}`);
  const rand = rng(seed);
  const start = Math.floor(rand() * t.kinds.length);
  // Tafels' sums, the trivial × 1 left out (Tafels itself keeps them; here a story step should ask something)
  const tafels = t.kinds.includes('keer') ? tafelRound({ tables: TABLES.filter((n) => n > 1), seed: (seed ^ 0x5bd1e995) >>> 0 }).filter((q) => q.a > 1 && q.b > 1) : [];
  const seen = new Set();
  const qs = [];
  let tafel = 0;
  for (let i = 0; qs.length < STEPS; i++) {
    const kind = t.kinds[(start + qs.length) % t.kinds.length];
    let q = null;
    for (let tries = 0; tries < 30; tries++) {
      if (kind === 'tel') q = countQ(rand, seen);
      else if (kind === 'kleur') q = colourQ(rand, seen);
      else if (kind === 'vorm') q = shapeQ(rand, seen);
      else if (kind === 'plus') q = plusQ(rand);
      else if (kind === 'min') q = minQ(rand);
      else if (kind === 'gat') q = gapQ(rand);
      else if (kind === 'tien') q = tenQ(rand);
      else if (kind === 'klok') q = clockQ(rand);
      else if (kind === 'keer') {
        const s = tafels[tafel++ % tafels.length];
        q = { kind: 'keer', a: s.a, b: s.b, answer: s.answer, options: s.options.slice() };
      }
      const prev = qs.filter((x) => x.kind === kind).pop();
      const sameAnswer = prev && ['tel', 'kleur', 'vorm'].includes(kind) && prev.answer === q.answer;
      if (!seen.has(keyOf(q)) && !sameAnswer) break;
    }
    seen.add(keyOf(q));
    qs.push(Object.freeze({ ...q, options: Object.freeze(q.options.slice()) }));
    if (i > STEPS * 40) throw new Error('reis: no questions');
  }
  return qs;
}

/** Is `value` the answer to `q`? (A clock's answer is the same face, morning or afternoon alike.) */
export const isRight = (q, value) => (q.kind === 'klok' ? sameFace(value, q.t) : value === q.answer);

/** A new trip: { story, tier, qs, pos (steps made, 0..STEPS), tried (wrong choices on this question), mistakes }. */
export function startTrip({ story, tier, seed }) {
  return Object.freeze({ story, tier, seed, qs: makeQuestions({ tier, seed }), pos: 0, tried: Object.freeze([]), mistakes: 0 });
}

/** The question now, or null at the end. */
export const questionOf = (trip) => (trip.pos < STEPS ? trip.qs[trip.pos] : null);
/** Has the right answer begun to glow (after MAX_TRIES wrong tries on this question)? */
export const glowing = (trip) => trip.tried.length >= MAX_TRIES;
export const finished = (trip) => trip.pos >= STEPS;

/**
 * Answer the question now with `value`. Returns { trip, result }:
 * 'right'  one step on (pos + 1), the next question, nothing tried;
 * 'again'  a wrong choice, now greyed: one mistake, the position as it was;
 * 'same'   a choice already greyed, not a choice, or the trip is over: nothing changes, nothing counted.
 * The position never goes down, whatever is answered.
 */
export function answer(trip, value) {
  const q = questionOf(trip);
  if (!q || !q.options.some((o) => o === value)) return { trip, result: 'same' };
  if (isRight(q, value)) return { trip: Object.freeze({ ...trip, pos: trip.pos + 1, tried: Object.freeze([]) }), result: 'right' };
  if (trip.tried.includes(value)) return { trip, result: 'same' };
  return { trip: Object.freeze({ ...trip, tried: Object.freeze([...trip.tried, value]), mistakes: trip.mistakes + 1 }), result: 'again' };
}
