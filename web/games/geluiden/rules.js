// Boerderijgeluiden's rounds and what a choice means, pure (tested in tests/geluiden.test.js and
// tests/geluiden.solvable.test.js). A question is one animal's sound and some animals to choose from, the right one
// among them; never the same animal twice in a row. A choice that does not fit is counted once per question and that
// animal goes quiet; after MAX_TRIES the right one glows. Stars count mistakes only, never time. With the sound off the
// same question asks for the animal whose shadow is shown (the visual variant; the game decides, the rules are the same).

export const ANIMALS = Object.freeze(['koe', 'schaap', 'varken', 'kip', 'eend', 'paard']);
export const ROUNDS_PER_TIER = 6;
export const ROUND_LEN = 6;
export const MAX_TRIES = 2;
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3', options: 3 }),
  t2: Object.freeze({ age: '4', options: 4 }),
  t3: Object.freeze({ age: '5', options: 6 }),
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

/** A round: ROUND_LEN questions { animal, options }, never the same animal twice in a row, each animal at most twice. */
export function makeRound({ tier, seed }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`geluiden: unknown tier ${tier}`);
  const rand = rng(seed);
  const qs = [];
  const count = {};
  for (let k = 0; k < ROUND_LEN; k++) {
    const prev = qs[k - 1]?.animal;
    const pool = ANIMALS.filter((a) => a !== prev && (count[a] || 0) < 2);
    const animal = pool[Math.floor(rand() * pool.length)];
    count[animal] = (count[animal] || 0) + 1;
    const others = shuffle(ANIMALS.filter((a) => a !== animal), rand).slice(0, t.options - 1);
    qs.push({ animal, options: shuffle([animal, ...others], rand) });
  }
  return { tier, questions: qs };
}

const fixed = new Map();
/** The round with this id ("t2-4"): always the same, or null. */
export function fixedRound(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const r = makeRound({ tier, seed: hashSeed(`geluiden:${id}`) });
  fixed.set(id, r);
  return r;
}

export const startQuestion = () => ({ tried: [], help: false });

/** A choice: { st, right, counted (a first mistake on this question), again (tried before) }. */
export function tryChoice(st, q, choice) {
  if (choice === q.animal) return { st, right: true, counted: false };
  if (st.tried.includes(choice) || !q.options.includes(choice)) return { st, right: false, counted: false, again: true };
  const tried = [...st.tried, choice];
  return { st: { tried, help: tried.length >= MAX_TRIES }, right: false, counted: st.tried.length === 0 };
}

/** Three stars without a mistake, two with one or two, one with more. */
export function starsFor(mistakes) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}
