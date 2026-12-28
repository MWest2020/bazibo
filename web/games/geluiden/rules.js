// Boerderijgeluiden's rounds and what a choice means, pure (tested in tests/geluiden.test.js and
// tests/geluiden.solvable.test.js). A question is one animal's sound and the round's animals to choose from, the right
// one among them. A choice that does not fit is counted once per question and that animal goes quiet; after MAX_TRIES the
// right one glows. Stars count mistakes only, never time. With the sound off the same question asks for the animal whose
// shadow is shown (the visual variant; the game decides, the rules are the same).
//
// One set of four rounds that grows (Mark, 28 Dec 2026, after the first real recordings: "too repetitive. 1 set with
// first 3, then 4, 5 and 6 with different animals is enough"): three animals, then four, five and six, each round with
// its own animals (the second shares none with the first, each later one brings animals the one before did not have).
// In the set every animal is asked equally often (ROUND_LEN x 4 = 24 questions, 8 animals: three times each), never the
// same animal twice in a row (also from the last question of a round to the first of the next), and in a round at most
// ceil(ROUND_LEN / its animals) times. The round ids are new ('s1-1' to 's1-4'); the old 't1-1' to 't3-6' (six random
// rounds per age, Dec 26-28) are retired and their stars stay in the save untouched (AGENTS.md: save ids keep their meaning).

export const ANIMALS = Object.freeze(['koe', 'schaap', 'varken', 'kip', 'eend', 'paard', 'hond', 'kat']);
export const ROUND_LEN = 6;
export const MAX_TRIES = 2;
/** The menu's age lines: the free part is t1 (meta.js). */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3' }),
  t2: Object.freeze({ age: '4' }),
  t3: Object.freeze({ age: '5' }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const SET_ID = 's1';
/** The set, in the order it is played: its id, age line and animals (the options of every question in it). The first
 *  has the three calls most unlike each other (a low moo, a nasal quack, a bark); the pools are chosen so the counts
 *  can be exactly even (see `makeSet`). */
export const SET = Object.freeze(
  [
    { id: 's1-1', tier: 't1', animals: ['koe', 'eend', 'hond'] },
    { id: 's1-2', tier: 't2', animals: ['schaap', 'varken', 'kip', 'kat'] },
    { id: 's1-3', tier: 't3', animals: ['paard', 'varken', 'kat', 'koe', 'schaap'] },
    { id: 's1-4', tier: 't3', animals: ['paard', 'varken', 'kat', 'kip', 'eend', 'hond'] },
  ].map((r) => Object.freeze({ ...r, animals: Object.freeze(r.animals) })),
);
export const ROUND_IDS = Object.freeze(SET.map((r) => r.id));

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

/** How often each animal is asked in each round of `set`: every animal of a round at least floor(ROUND_LEN / n) times;
 *  the questions left over go, round by round, to the animals that still need the most to reach an even share over the
 *  whole set (ties by `rand`). Returns one { animal: count } per round. */
export function setCounts(set, rand) {
  const total = set.length * ROUND_LEN;
  const used = new Set(set.flatMap((r) => r.animals));
  const share = total / used.size;
  const need = {};
  for (const a of used) need[a] = share;
  const base = set.map((r) => Math.floor(ROUND_LEN / r.animals.length));
  set.forEach((r, k) => r.animals.forEach((a) => (need[a] -= base[k])));
  return set.map((r, k) => {
    const c = Object.fromEntries(r.animals.map((a) => [a, base[k]]));
    let extra = ROUND_LEN - base[k] * r.animals.length;
    const order = shuffle(r.animals.slice(), rand).sort((x, y) => need[y] - need[x]);
    for (const a of order) {
      if (!extra) break;
      c[a]++;
      need[a]--;
      extra--;
    }
    return c;
  });
}

/** The questions of one round from its counts: never the same animal twice in a row, nor the first the same as `prev`
 *  (the last animal of the round before). Deterministic for `rand`. */
function order(counts, prev, rand) {
  for (let tries = 0; tries < 500; tries++) {
    const left = { ...counts };
    const out = [];
    let ok = true;
    for (let k = 0; k < ROUND_LEN; k++) {
      const last = k ? out[k - 1] : prev;
      const pool = Object.keys(left).filter((a) => left[a] > 0 && a !== last);
      if (!pool.length) {
        ok = false;
        break;
      }
      // the animal with the most still to ask goes first when it would otherwise be left for a repeat at the end
      const most = Math.max(...pool.map((a) => left[a]));
      const remaining = ROUND_LEN - k;
      const pick = most * 2 > remaining ? pool.filter((a) => left[a] === most) : pool;
      const a = pick[Math.floor(rand() * pick.length)];
      left[a]--;
      out.push(a);
    }
    if (ok) return out;
  }
  throw new Error('geluiden: no order without a repeat');
}

/** A whole set: one round per entry of `set`, each ROUND_LEN questions { animal, options } (options: the round's
 *  animals, shuffled per question). */
export function makeSet({ seed, set = SET }) {
  const rand = rng(seed);
  const counts = setCounts(set, rand);
  let prev = null;
  return set.map((r, k) => {
    const animals = order(counts[k], prev, rand);
    prev = animals[animals.length - 1];
    return { id: r.id, tier: r.tier, questions: animals.map((animal) => ({ animal, options: shuffle(r.animals.slice(), rand) })) };
  });
}

let fixed = null;
/** The round with this id ("s1-3"): always the same, or null (also for the retired 't1-1' to 't3-6'). */
export function fixedRound(id) {
  fixed ??= makeSet({ seed: hashSeed(`geluiden:${SET_ID}`) });
  return fixed.find((r) => r.id === id) || null;
}
/** The round after this one in the set, or null after the last. */
export function nextRoundId(id) {
  const k = ROUND_IDS.indexOf(id);
  return k >= 0 && k + 1 < ROUND_IDS.length ? ROUND_IDS[k + 1] : null;
}
/** The round's number in the set (1 to 4), its title and cell. */
export const roundNumber = (id) => ROUND_IDS.indexOf(id) + 1;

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
