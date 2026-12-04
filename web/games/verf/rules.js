// Verf mengen (Mixing Paint): the rounds. Pure; the paint itself is mix.js. Tested in
// tests/verf.test.js and, for every round of the menu and 200 random seeds per tier, played to the
// end with the game's own rules in tests/verf.solvable.test.js.
//
// Tiers are harder by what must be known, never by speed:
//   t1 (3-5)  'see': two pots, put both on the palette and see what they make (nothing can go
//             wrong); 'goal': a goal card ("Maak groen" with a frog), three pots, pick two. Only the
//             three primary mixes.
//   t2 (6-7)  a target colour to match drop by drop with red, yellow, blue, white and black: amounts
//             ('amount': 2 yellow + 1 red is yellow-orange), lighter with white ('light'), darker
//             with black ('dark'), and grey. A calm meter says how close ("Bijna!"); a match is
//             within TOLERANCE and has the same name.
//   t3 (8-10) the tertiary colours with the colour wheel ('tertiary': mix red-orange from red and
//             orange), "which two colours made this brown?" ('brown': complementary colours), and
//             the empty place on the wheel ('wheel').
// Plus the studio (the full version): free mixing, every colour named.
import { POTS, PRIMARIES, SECONDARIES, WHEEL, MAX_DROPS, cleanDrops, totalDrops, nameOf, isMatch, nextStep } from './mix.js';

export const ROUND_LEN = 5;
export const ROUNDS_PER_TIER = 6;
export const TIERS = Object.freeze({ t1: { age: '3-5' }, t2: { age: '6-7' }, t3: { age: '8-10' } });
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const KINDS = Object.freeze({
  t1: Object.freeze(['see', 'goal', 'goal', 'see', 'goal']),
  t2: Object.freeze(['amount', 'light', 'amount', 'dark', 'any']),
  t3: Object.freeze(['tertiary', 'brown', 'wheel', 'tertiary', 'brown']),
});
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);
/** Wrong pairs before the right ones glow (t1 goals, t3 brown and wheel). */
export const MAX_TRIES = 1;
/** Drops on the palette without a match before the tip (the recipe) shows (t2, t3 tertiary). */
export const TIP_AFTER = 8;

/** The pots each kind puts on the table, in this order. */
export const MIX_POTS = Object.freeze(['rood', 'geel', 'blauw', 'wit', 'zwart']);
export const WHEEL_POTS = Object.freeze(['rood', 'geel', 'blauw', 'oranje', 'groen', 'paars']);
export const STUDIO_POTS = MIX_POTS;

/** The three primary mixes of 3-5, each with the things that show it (pictures in art.js). */
export const PAIRS = Object.freeze({
  oranje: Object.freeze({ pots: Object.freeze(['rood', 'geel']), things: Object.freeze(['sinaasappel', 'wortel']) }),
  groen: Object.freeze({ pots: Object.freeze(['geel', 'blauw']), things: Object.freeze(['kikker', 'blad']) }),
  paars: Object.freeze({ pots: Object.freeze(['rood', 'blauw']), things: Object.freeze(['druiven', 'viooltje']) }),
});
export const PAIR_IDS = Object.freeze(Object.keys(PAIRS));
export const THING_IDS = Object.freeze([...new Set(PAIR_IDS.flatMap((id) => PAIRS[id].things))]);

/** The targets of 6-7, by kind: a name (mix.js) and its recipe in drops. */
export const TARGETS = Object.freeze({
  geeloranje: Object.freeze({ kind: 'amount', recipe: Object.freeze({ geel: 2, rood: 1 }) }),
  roodoranje: Object.freeze({ kind: 'amount', recipe: Object.freeze({ rood: 2, geel: 1 }) }),
  geelgroen: Object.freeze({ kind: 'amount', recipe: Object.freeze({ geel: 2, blauw: 1 }) }),
  blauwgroen: Object.freeze({ kind: 'amount', recipe: Object.freeze({ blauw: 2, geel: 1 }) }),
  roodpaars: Object.freeze({ kind: 'amount', recipe: Object.freeze({ rood: 2, blauw: 1 }) }),
  blauwpaars: Object.freeze({ kind: 'amount', recipe: Object.freeze({ blauw: 2, rood: 1 }) }),
  roze: Object.freeze({ kind: 'light', recipe: Object.freeze({ rood: 1, wit: 1 }) }),
  lichtblauw: Object.freeze({ kind: 'light', recipe: Object.freeze({ blauw: 1, wit: 1 }) }),
  lichtgroen: Object.freeze({ kind: 'light', recipe: Object.freeze({ geel: 1, blauw: 1, wit: 1 }) }),
  lichtpaars: Object.freeze({ kind: 'light', recipe: Object.freeze({ rood: 1, blauw: 1, wit: 1 }) }),
  lichtoranje: Object.freeze({ kind: 'light', recipe: Object.freeze({ rood: 1, geel: 1, wit: 1 }) }),
  donkerrood: Object.freeze({ kind: 'dark', recipe: Object.freeze({ rood: 2, zwart: 1 }) }),
  donkerblauw: Object.freeze({ kind: 'dark', recipe: Object.freeze({ blauw: 2, zwart: 1 }) }),
  donkergroen: Object.freeze({ kind: 'dark', recipe: Object.freeze({ geel: 1, blauw: 1, zwart: 1 }) }),
  donkerpaars: Object.freeze({ kind: 'dark', recipe: Object.freeze({ rood: 1, blauw: 1, zwart: 1 }) }),
  grijs: Object.freeze({ kind: 'grey', recipe: Object.freeze({ wit: 2, zwart: 1 }) }),
});
export const TARGET_IDS = Object.freeze(Object.keys(TARGETS));

/** 8-10: the six in-between colours of the wheel, each made from a primary and a secondary. */
export const TERTIARIES = Object.freeze({
  roodoranje: Object.freeze({ rood: 1, oranje: 1 }),
  geeloranje: Object.freeze({ geel: 1, oranje: 1 }),
  geelgroen: Object.freeze({ geel: 1, groen: 1 }),
  blauwgroen: Object.freeze({ blauw: 1, groen: 1 }),
  blauwpaars: Object.freeze({ blauw: 1, paars: 1 }),
  roodpaars: Object.freeze({ rood: 1, paars: 1 }),
});
export const TERTIARY_IDS = Object.freeze(Object.keys(TERTIARIES));
/** Complementary pairs: opposite on the wheel, together they head for brown. */
export const COMPLEMENTS = Object.freeze([['rood', 'groen'], ['blauw', 'oranje'], ['geel', 'paars']]);
/** Pairs that make a clear colour (no brown): a primary with another primary or a secondary next to it. */
export const BRIGHT_PAIRS = Object.freeze([
  ['rood', 'geel'], ['geel', 'blauw'], ['rood', 'blauw'],
  ['rood', 'oranje'], ['geel', 'oranje'], ['geel', 'groen'], ['blauw', 'groen'], ['blauw', 'paars'], ['rood', 'paars'],
]);
export const pairDrops = ([a, b]) => ({ [a]: 1, [b]: (a === b ? 2 : 1) });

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
/** Pick from a list, avoiding what was used in this round while something else is left. */
function fresh(r, list, used) {
  const left = list.filter((x) => !used.has(x));
  const v = pickOne(r, left.length ? left : list);
  used.add(v);
  return v;
}

/**
 * One question. Its shape by kind:
 *   see      { kind, pots: [a, b], answer: pairId }
 *   goal     { kind, pots: PRIMARIES, answer: pairId, thing }
 *   amount, light, dark, grey  { kind, pots: MIX_POTS, target: id, recipe }
 *   tertiary { kind, pots: WHEEL_POTS, target: id, recipe }
 *   brown    { kind, options: [[a, b] x3], answer: index }
 *   wheel    { kind, gap: step (0-11), options: [name x3], answer: index }
 */
export function makeQuestion(kind, r, used = new Set()) {
  if (kind === 'see' || kind === 'goal') {
    const answer = fresh(r, PAIR_IDS, used);
    if (kind === 'see') return { kind, pots: shuffle(r, PAIRS[answer].pots), answer };
    return { kind, pots: PRIMARIES.slice(), answer, thing: pickOne(r, PAIRS[answer].things) };
  }
  if (['amount', 'light', 'dark', 'any'].includes(kind)) {
    const ids = TARGET_IDS.filter((id) => kind === 'any' ? TARGETS[id].kind !== 'amount' : TARGETS[id].kind === kind);
    const target = fresh(r, ids, used);
    return { kind: TARGETS[target].kind, pots: MIX_POTS.slice(), target, recipe: { ...TARGETS[target].recipe } };
  }
  if (kind === 'tertiary') {
    const target = fresh(r, TERTIARY_IDS, used);
    return { kind, pots: WHEEL_POTS.slice(), target, recipe: { ...TERTIARIES[target] } };
  }
  if (kind === 'brown') {
    const right = fresh(r, COMPLEMENTS.map((p) => p.join('+')), used).split('+');
    const others = shuffle(r, BRIGHT_PAIRS).slice(0, 2);
    const options = shuffle(r, [right, ...others]).map((p) => shuffle(r, p));
    return { kind, options, answer: options.findIndex((p) => p.slice().sort().join() === right.slice().sort().join()) };
  }
  if (kind === 'wheel') {
    // an in-between colour or a secondary goes missing; the options are three names of the wheel
    const steps = WHEEL.map((_, i) => i).filter((i) => i % 4 !== 0);
    const gap = fresh(r, steps.map(String), used);
    const g = Number(gap);
    const far = WHEEL.map((_, i) => i).filter((i) => Math.min(Math.abs(i - g), 12 - Math.abs(i - g)) >= 2 && i % 4 !== 0);
    const options = shuffle(r, [WHEEL[g], ...shuffle(r, far).slice(0, 2).map((i) => WHEEL[i])]);
    return { kind, gap: g, options, answer: options.indexOf(WHEEL[g]) };
  }
  throw new Error(`unknown kind ${kind}`);
}

/** The questions of a round, fixed by its seed. */
export function makeRound({ tier, seed }) {
  const r = rng(seed);
  const used = new Set();
  return KINDS[tier].map((kind) => makeQuestion(kind, r, used));
}

/** Does this question mix drop by drop (pots, the meter, undo and clean)? */
export const dropKind = (q) => !!q.recipe;
/** Does this question pick a pair or a name (t3 brown and wheel)? */
export const pickKind = (q) => q.kind === 'brown' || q.kind === 'wheel';

/** 3-5: what two pots on the palette make ({ id: name id, right }), for a 'see' or 'goal' question. */
export function judgePair(q, a, b) {
  const id = nameOf(pairDrops([a, b])).id;
  return { id, right: id === q.answer };
}

/** A drop of `pot` added to the palette, if it fits: the new drops, or null when the palette is full or the pot is not on the table. */
export function addDrop(q, drops, pot) {
  if (!q.pots.includes(pot) || !POTS[pot]) return null;
  if (totalDrops(drops) >= MAX_DROPS) return null;
  const d = cleanDrops(drops);
  d[pot] = (d[pot] || 0) + 1;
  return d;
}
/** The palette after taking the last drop away (`order`: the pots in the order they went on). */
export function undoDrop(drops, order) {
  if (!order.length) return { drops: cleanDrops(drops), order: [] };
  const d = cleanDrops(drops);
  const pot = order[order.length - 1];
  d[pot] -= 1;
  if (!d[pot]) delete d[pot];
  return { drops: d, order: order.slice(0, -1) };
}
export const matched = (q, drops) => dropKind(q) && isMatch(drops, q.recipe);
/** Other recipes for the same colour with the pots on the table (a tertiary also from two primaries, 2:1). */
export const otherRecipes = (q) => (q.kind === 'tertiary' && TARGETS[q.target] ? [TARGETS[q.target].recipe] : []);
/** The line's next step for a question: add, or take a pot away, or start again. */
export const stepFor = (q, drops) => nextStep(drops, q.recipe, otherRecipes(q));
