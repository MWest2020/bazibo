// Eieren rapen's rounds and what a move means, pure (tested in tests/eieren.test.js and tests/eieren.solvable.test.js).
// Sorting (3 and 4): the nest holds ROUND_LEN eggs of two or three kinds; each kind has its basket, which shows the
// same colour and the same pattern, so colour is never the only cue (AGENTS.md: pictures in a set differ by shape and
// colour). An egg let go in its own basket stays there; in another one it goes back to the nest, a mistake counted
// once per egg, and after MAX_TRIES its basket glows. Counting (4-5): ROUND_LEN baskets one after another, each with a
// sign of 2 to 5 dots; the child puts that many eggs in and says Klaar. Stars count mistakes only, never time.

export const ROUNDS_PER_TIER = 6;
export const ROUND_LEN = 6;
export const MAX_TRIES = 2;
export const NEST = 6; // eggs in the nest of a counting basket

/** The kinds of egg: a colour and a pattern each (the pattern drawn in ink, so it shows without colour too). */
export const KINDS = Object.freeze({
  stip: Object.freeze({ fill: '#ffd166', mark: 'dots' }),
  streep: Object.freeze({ fill: '#7cc6fe', mark: 'stripes' }),
  zigzag: Object.freeze({ fill: '#ff8fb1', mark: 'zigzag' }),
  hart: Object.freeze({ fill: '#a7dc92', mark: 'hearts' }),
});
export const KIND_IDS = Object.freeze(Object.keys(KINDS));

export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3', range: '3-3', kind: 'sort', baskets: 2 }),
  t2: Object.freeze({ age: '4', range: '4-4', kind: 'sort', baskets: 3 }),
  t3: Object.freeze({ age: '4-5', kind: 'count', min: 2, max: 5 }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));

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

/**
 * One round. Sorting: { kind: 'sort', baskets: [kind], eggs: [kind] (ROUND_LEN, every basket's kind as often as the
 * others) }. Counting: { kind: 'count', counts: [n] (ROUND_LEN, never the same twice in a row, every number of the
 * tier at least once) }.
 */
export function makeRound({ tier, seed }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`eieren: unknown tier ${tier}`);
  const rand = rng(seed);
  if (t.kind === 'sort') {
    const baskets = shuffle(KIND_IDS.slice(), rand).slice(0, t.baskets);
    const eggs = [];
    for (let k = 0; k < ROUND_LEN; k++) eggs.push(baskets[k % baskets.length]);
    return { tier, kind: 'sort', baskets, eggs: shuffle(eggs, rand) };
  }
  const all = [];
  for (let n = t.min; n <= t.max; n++) all.push(n);
  let counts;
  do {
    counts = shuffle([...all, ...Array.from({ length: ROUND_LEN - all.length }, () => t.min + Math.floor(rand() * (t.max - t.min + 1)))], rand);
  } while (counts.some((n, k) => k && n === counts[k - 1]));
  return { tier, kind: 'count', counts };
}

const fixed = new Map();
/** The round with this id ("t2-4"): always the same, or null. */
export function fixedRound(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const r = makeRound({ tier, seed: hashSeed(`eieren:${id}`) });
  fixed.set(id, r);
  return r;
}

/** The state of a sorting round: where each egg is (null: in the nest, or its basket), the tries per egg. */
export function startSort(round) {
  return { at: round.eggs.map(() => null), tries: round.eggs.map(() => []), mistakes: 0 };
}

/**
 * Egg `k` let go in `basket`. Returns { st, right, counted, again, help } (`help`: this egg's basket glows now).
 */
export function dropEgg(round, st, k, basket) {
  if (st.at[k] !== null || !round.baskets.includes(basket)) return { st, right: false, counted: false, again: true, help: false };
  if (round.eggs[k] === basket) {
    const at = st.at.slice();
    at[k] = basket;
    return { st: { ...st, at }, right: true, counted: false, help: false };
  }
  if (st.tries[k].includes(basket)) return { st, right: false, counted: false, again: true, help: st.tries[k].length >= MAX_TRIES };
  const tries = st.tries.map((x, i) => (i === k ? [...x, basket] : x));
  const counted = st.tries[k].length === 0;
  return { st: { ...st, tries, mistakes: st.mistakes + (counted ? 1 : 0) }, right: false, counted, help: tries[k].length >= MAX_TRIES };
}

/** Every egg in its basket? */
export const sorted = (st) => st.at.every((b) => b !== null);

/** A counting basket: right when it holds exactly `n` eggs. */
export const countRight = (n, inBasket) => inBasket === n;

/** Three stars without a mistake, two with one or two, one with more. */
export function starsFor(mistakes) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}
