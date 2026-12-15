// Kralenketting (Bead Patterns): continue the pattern on a string of beads. The patterns are data
// (KINDS per tier) and made by a pure generator (tested in tests/kralen.test.js over 200 seeds per
// tier): every question has exactly one bead among the options that continues the rule, and the rule
// can be seen in what is shown (a repeating pattern is shown at least twice before the gap).
//
// A bead is { c (colour), s (shape), z (size: 'big' or 'small'), n (a number or null) }. Tiers are
// harder by what must be seen, never by speed: t1 (3-5) colours ABAB, AABB, ABB, ABC with the next
// bead to find; t2 (6-7) shapes, sizes, colour and shape together, a bead missing in the middle; t3
// (8-10) numbers that count on or back, doubling, growing patterns (AB ABB ABBB) and two patterns at
// once (the colour every 2, the shape every 3). A wrong bead is never "wrong": it rolls back, counted
// once; after MAX_TRIES the right one glows. Stars count mistakes only.

import { peuterOptions } from '../../js/peuter.js';

export const COLOURS = Object.freeze({
  rood: '#c8372d', // dark red
  geel: '#f6c431', // light yellow
  blauw: '#3b7bd4', // middle blue
  groen: '#5cbf4a', // light green (red dark, green light: never told apart by hue alone)
  wit: '#f7f3ea', // white
});
export const COLOUR_IDS = Object.freeze(Object.keys(COLOURS));
export const SHAPES = Object.freeze(['rond', 'blok', 'hart', 'ster']);
export const SIZES = Object.freeze(['big', 'small']);

export const ROUND_LEN = 6;
export const ROUNDS_PER_TIER = 6;
export const MAX_TRIES = Object.freeze({ t1: 1, t2: 1, t3: 2 }); // wrong tries before the right bead glows
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

// what each tier asks (a round goes through its kinds); `units` are the repeating parts, by letter
export const KINDS = Object.freeze({
  t1: Object.freeze([
    { kind: 'colour', units: ['AB'], gap: 'end' },
    { kind: 'colour', units: ['AABB', 'AAB'], gap: 'end' },
    { kind: 'colour', units: ['ABB', 'AB'], gap: 'end' },
    { kind: 'colour', units: ['ABC'], gap: 'end' },
  ]),
  t2: Object.freeze([
    { kind: 'shape', units: ['AB', 'ABC', 'AAB'], gap: 'end' },
    { kind: 'size', units: ['AB', 'ABB', 'AABB'], gap: 'end' },
    { kind: 'both', units: ['ABC', 'AB'], gap: 'end' },
    { kind: 'colour', units: ['ABCD', 'ABBC', 'AABC'], gap: 'middle' },
    { kind: 'shape', units: ['ABC', 'ABB'], gap: 'middle' },
  ]),
  t3: Object.freeze([
    { kind: 'count', gap: 'end' },
    { kind: 'back', gap: 'end' },
    { kind: 'count', gap: 'middle' },
    { kind: 'double', gap: 'end' },
    { kind: 'grow', gap: 'end' },
    { kind: 'two', gap: 'end' },
  ]),
});
export const TIER_IDS = Object.freeze(Object.keys(KINDS));
export const TIERS = Object.freeze({ t1: { age: '3-5', options: 3 }, t2: { age: '6-7', options: 3 }, t3: { age: '8-10', options: 4 } });

export function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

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

const pickOne = (r, list) => list[Math.floor(r() * list.length)];
function shuffle(r, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const bead = (c, s = 'rond', z = 'big', n = null) => ({ c, s, z, n });
export const sameBead = (a, b) => a.c === b.c && a.s === b.s && a.z === b.z && a.n === b.n;
export const beadKey = (b) => `${b.c}/${b.s}/${b.z}/${b.n ?? ''}`;

/** A repeating pattern: the unit's letters mapped to values, as long as `len`. */
export function repeat(unit, len) {
  const out = [];
  for (let i = 0; i < len; i++) out.push(unit[i % unit.length]);
  return out;
}

// ---------- the questions ----------

/** One repeating question: what varies (`kind`), the unit, how many beads, where the gap is. */
function repeatingQuestion(r, spec, tier) {
  const unit = pickOne(r, spec.units);
  const letters = [...new Set(unit)];
  const vary = spec.kind;
  let colours = shuffle(r, COLOUR_IDS);
  // yellow and green are close for many colour-blind children: when only the colour tells beads
  // apart, a question never has both (the later of the two is left out)
  if (vary === 'colour') colours = colours.filter((c) => c !== (colours.indexOf('geel') < colours.indexOf('groen') ? 'groen' : 'geel'));
  const shapes = shuffle(r, SHAPES);
  const sizes = r() < 0.5 ? ['big', 'small'] : ['small', 'big'];
  const fixC = colours[colours.length - 1];
  const sizeC = colours.find((c) => c !== 'wit');
  const fixS = 'rond';
  // value of a letter for this kind
  const at = (L) => {
    const k = letters.indexOf(L);
    if (vary === 'colour') return bead(colours[k], fixS);
    if (vary === 'shape') return bead(fixC, shapes[k]);
    if (vary === 'size') return bead(sizeC, fixS, sizes[k]);
    return bead(colours[k], shapes[k]); // both: colour and shape change together
  };
  // at least two whole units shown before the gap (three for short units), then the gap
  const reps = unit.length <= 2 ? 3 : 2;
  let len = unit.length * reps + 1;
  let gap = len - 1;
  if (spec.gap === 'middle') {
    len = unit.length * 3 + 1;
    gap = unit.length * 2 + Math.floor(r() * unit.length);
  }
  const seq = repeat(unit, len).map(at);
  const answer = seq[gap];
  // options: the answer and other beads of the pattern, then beads that plainly do not fit
  const others = letters.map(at).filter((b) => !sameBead(b, answer));
  const wrongSize = answer.z === 'big' ? 'small' : 'big';
  const outside = [];
  if (vary === 'colour') for (const c of colours.slice(letters.length)) outside.push(bead(c, fixS));
  else if (vary === 'shape') for (const sh of shapes.slice(letters.length)) outside.push(bead(fixC, sh));
  else if (vary === 'size') for (const sh of shapes.filter((x) => x !== fixS)) outside.push(bead(sizeC, sh, wrongSize));
  else for (let k = 0; k < letters.length; k++) for (let j = 0; j < shapes.length; j++) if (j !== k) outside.push(bead(colours[k], shapes[j]));
  const n = TIERS[tier].options;
  const options = shuffle(r, [answer, ...shuffle(r, others).slice(0, n - 1), ...shuffle(r, outside)].slice(0, n));
  return { kind: vary, unit, seq, gap, answer, options, repeat: unit.length };
}

const num = (n, c) => bead(c, 'rond', 'big', n);

function numberQuestion(r, spec) {
  const c = pickOne(r, ['geel', 'blauw', 'groen', 'wit']);
  let seq = [];
  let step = 0;
  if (spec.kind === 'count') {
    step = pickOne(r, [1, 2, 2, 3, 5, 10]);
    const start = step === 10 ? 10 * Math.floor(r() * 4) : Math.floor(r() * 10) + (step > 1 ? 0 : 1);
    seq = Array.from({ length: 6 }, (_, k) => start + k * step);
  } else if (spec.kind === 'back') {
    step = pickOne(r, [1, 2, 5, 10]);
    const end = step === 10 ? 10 * Math.floor(r() * 3) : Math.floor(r() * 6);
    seq = Array.from({ length: 6 }, (_, k) => end + (5 - k) * step);
  } else {
    const start = pickOne(r, [1, 1, 2, 3]);
    seq = Array.from({ length: 5 }, (_, k) => start * 2 ** k);
  }
  const gap = spec.gap === 'middle' ? 2 + Math.floor(r() * 3) : seq.length - 1;
  const ans = seq[gap];
  const d = Math.max(1, Math.abs(step) || Math.abs(seq[gap] - seq[gap - 1]));
  const near = [ans + 1, ans - 1, ans + d, ans - d, ans + 2 * d, ans + 10, ans - 10, ans * 2, seq[gap - 1]].filter((v, k, a) => v >= 0 && v <= 100 && v !== ans && a.indexOf(v) === k);
  const options = shuffle(r, [ans, ...shuffle(r, near).slice(0, 3)]).map((v) => num(v, c));
  return { kind: spec.kind, seq: seq.map((v) => num(v, c)), gap, answer: num(ans, c), options, step };
}

/** Growing: A then B, A then B B, A then B B B... the gap in the last group or at the next A. */
function growQuestion(r) {
  const [ca, cb, cx] = shuffle(r, COLOUR_IDS);
  const A = bead(ca, 'ster');
  const B = bead(cb, 'rond');
  const seq = [];
  for (let k = 1; k <= 3; k++) seq.push(A, ...Array(k).fill(B));
  seq.push(A, B, B, B, B);
  // the gap: the 4th B of the last group (a child who sees only AB would say A) or its first A
  const gap = r() < 0.5 ? seq.length - 1 : 9;
  const answer = seq[gap];
  const other = sameBead(answer, A) ? B : A;
  const options = shuffle(r, [answer, other, bead(cx, 'rond'), bead(cx, 'ster')]);
  return { kind: 'grow', seq, gap, answer, options };
}

/** Two at once: the colour goes A B A B, the shape A B C A B C. */
function twoQuestion(r) {
  const [c1, c2, c3] = shuffle(r, COLOUR_IDS);
  const [s1, s2, s3, s4] = shuffle(r, SHAPES);
  const len = 8;
  const seq = Array.from({ length: len }, (_, k) => bead([c1, c2][k % 2], [s1, s2, s3][k % 3]));
  const gap = len - 1;
  const answer = seq[gap];
  const wrongC = answer.c === c1 ? c2 : c1;
  const wrongS = [s1, s2, s3].find((s) => s !== answer.s && s !== seq[gap - 1].s) || s4;
  const options = shuffle(r, [answer, bead(wrongC, answer.s), bead(answer.c, wrongS), bead(c3, s4)]);
  return { kind: 'two', seq, gap, answer, options };
}

/** One question of this tier, of the kind at index k of its list. */
export function makeQuestion(tier, k, r) {
  const spec = KINDS[tier][k % KINDS[tier].length];
  if (['count', 'back', 'double'].includes(spec.kind)) return numberQuestion(r, spec);
  if (spec.kind === 'grow') return growQuestion(r);
  if (spec.kind === 'two') return twoQuestion(r);
  return repeatingQuestion(r, spec, tier);
}

/** A round: ROUND_LEN questions going through the tier's kinds, from a seed (pure). `peuter` (the release flag
 *  'peuterregel', js/peuter.js): in 3-5 two beads to choose from, the right one and another, one that is not on the
 *  string when the question had one (an ABC string's three choices are all on it);
 *  the trim has a stream of its own, so the round is otherwise exactly the same. */
export function makeRound({ tier, seed, peuter = false }) {
  if (!KINDS[tier]) throw new Error(`no tier ${tier}`);
  const r = rng(seed);
  const order = shuffle(r, KINDS[tier].map((_, k) => k));
  const qs = [];
  for (let i = 0; i < ROUND_LEN; i++) qs.push(makeQuestion(tier, order[i % order.length], r));
  if (!peuter || TIERS[tier].age !== '3-5') return qs;
  return qs.map((q, i) => ({
    ...q,
    options: peuterOptions(q.options, (b) => sameBead(b, q.answer), `kralen:${seed}:${i}`, { prefer: (b) => !q.seq.some((s) => sameBead(s, b)) }),
  }));
}

/** What a bead dropped on the gap means: 'right' or 'try' (it rolls back). */
export const judge = (q, b) => (sameBead(q.answer, b) ? 'right' : 'try');
