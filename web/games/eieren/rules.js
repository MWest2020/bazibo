// Eieren rapen's rounds and what a move means, pure (tested in tests/eieren.test.js and tests/eieren.solvable.test.js).
// Sorting (3 and 4): the nest holds ROUND_LEN eggs of two or three kinds; each kind has its basket, which shows the
// same colour and the same pattern, so colour is never the only cue (AGENTS.md: pictures in a set differ by shape and
// colour). An egg let go in its own basket stays there; in another one it goes back to the nest, a mistake counted
// once per egg, and after MAX_TRIES its basket glows. Counting (4-5): ROUND_LEN baskets one after another, each with a
// sign of 2 to 5 dots; the child puts that many eggs in and says Klaar. Stars count mistakes only, never time.
// With 'eieren-cijfers' the counting rounds are t3c (below): the sign shows dots, the numeral or the word.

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
  if (!(TIER_IDS.includes(tier) || tier === WISSEL || tier === CIJFERS) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const seed = hashSeed(`eieren:${id}`);
  const r = tier === WISSEL ? makeSwitchRound(seed) : tier === CIJFERS ? makeCijfersRound(seed, Number(n) > CIJFERS_STAGED, STAGED_WORDS[Number(n)] || []) : makeRound({ tier, seed });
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

// ---------- Wissel (flag 'eieren-wissel', 'test'; docs/reference/executive-function.md, proposal 1) ----------
// A rule switch for 3-5 (the guideline's "Rule switch" pattern): first every egg goes by its colour, then the hen shows
// a card and the same baskets take the eggs by their number of dots. One switch per round, announced (the card, and
// the baskets' labels change where the child sees them); the first wrong drop after it costs no star, the hen only
// says to count the dots now: sticking to the old rule is what three-year-olds do. The two colours each have their own
// band (zigzag, stripes), so colour is never the only cue; the dots are ink. Nothing is timed. "The first wrong drop"
// is the first one by the old rule (the egg taken where its colour went); a drop that follows neither rule counts as
// in every round.

export const WISSEL = 't4';
export const WISSEL_FLAG = 'eieren-wissel';
export const WISSEL_TIER = Object.freeze({ age: '3-5', range: '3-5', kind: 'switch' });
/** The two colours of a Wissel round, each with a band of its own (drawn in ink, so it shows without colour too). */
export const WISSEL_COLOURS = Object.freeze({
  geel: Object.freeze({ fill: '#ffd166', band: 'zigzag' }),
  blauw: Object.freeze({ fill: '#7cc6fe', band: 'stripes' }),
});
export const WISSEL_COLOUR_IDS = Object.freeze(Object.keys(WISSEL_COLOURS));
/** The pairs of dot counts a round may ask (1 to 3: a three-year-old sees them at a glance). */
export const WISSEL_DOTS = Object.freeze([Object.freeze([1, 2]), Object.freeze([1, 3]), Object.freeze([2, 3])]);
/** Eggs per half: every colour with every number of dots once. */
export const WISSEL_HALF = 4;

/** A tier by id, Wissel and Cijfers included (never in TIER_IDS: each shows only with its flag, `menuTiers`). */
export const tierOf = (id) => TIERS[id] || (id === WISSEL ? WISSEL_TIER : id === CIJFERS ? CIJFERS_TIER : null);
/** The tiers of the menu, in order: with 'eieren-cijfers' its counting rounds in the place of t3; Wissel last, only with
 *  its flag on. Both off: exactly the three rows of before. */
export const menuTiers = (wissel, cijfers = false) => {
  const out = cijfers ? TIER_IDS.map((t) => (t === 't3' ? CIJFERS : t)) : TIER_IDS.slice();
  return wissel ? [...out, WISSEL] : out;
};
/** The round after `id` in the menu with these flags (the end card's Volgende ronde), or null after the last row. */
export function nextRoundId(id, wissel = false, cijfers = false) {
  const [tier, r] = String(id).split('-');
  if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
  const tiers = menuTiers(wissel, cijfers);
  const k = tiers.indexOf(tier);
  return k >= 0 && k + 1 < tiers.length ? `${tiers[k + 1]}-1` : null;
}

/** The basket id of a dot count ("d2"), and back. */
export const dotsBasket = (n) => `d${n}`;
export const dotsOf = (basket) => (/^d[1-3]$/.test(basket) ? Number(basket.slice(1)) : null);

/**
 * A Wissel round: { tier: 't4', kind: 'switch', colours: [c, c], dots: [a, b], halves: [colour half, dots half] }.
 * Each half is a sorting round as `dropEgg` knows it ({ rule, baskets, eggs: [basket], looks: [{ colour, dots }] }):
 * the colour half's baskets are the colours, the dots half's are `dotsBasket(n)`, in the same places (left, right).
 * Each half holds every colour with every count once, shuffled, so in the dots half two eggs go where their colour
 * would not (the switch is real) and two where it would.
 */
export function makeSwitchRound(seed) {
  const rand = rng(seed);
  const colours = shuffle(WISSEL_COLOUR_IDS.slice(), rand);
  const dots = WISSEL_DOTS[Math.floor(rand() * WISSEL_DOTS.length)].slice(); // fewer dots on the left, as a child counts
  const looks = () => shuffle(colours.flatMap((colour) => dots.map((n) => ({ colour, dots: n }))), rand);
  const a = looks();
  let b = looks();
  // the dots half never starts with the same egg the colour half ended with (it would look as if nothing changed)
  while (b[0].colour === a[a.length - 1].colour && b[0].dots === a[a.length - 1].dots) b = looks();
  return {
    tier: WISSEL,
    kind: 'switch',
    colours,
    dots,
    halves: [
      { rule: 'colour', baskets: colours.slice(), eggs: a.map((l) => l.colour), looks: a },
      { rule: 'dots', baskets: dots.map(dotsBasket), eggs: b.map((l) => dotsBasket(l.dots)), looks: b },
    ],
  };
}

/** Where egg `k` of the dots half would go by the old rule (its colour's place): a basket of the dots half. */
export function oldRuleBasket(round, k) {
  const look = round.halves[1].looks[k];
  return round.halves[1].baskets[round.colours.indexOf(look.colour)];
}

/** The state of a Wissel round: the half (0, 1), that half's sorting state, the mistakes of the first half kept,
 *  whether the free try after the switch was used and on which egg (`graceK`: its progress dot stays a good one). */
export function startSwitch(round) {
  return { half: 0, st: startSort(round.halves[0]), before: 0, graceUsed: false, graceK: null };
}

/**
 * Egg `k` of the half now let go in `basket`: `dropEgg`'s answer, plus `grace` (the first drop by the old rule after
 * the switch: not counted) and `oldRule` (it went where its colour would have gone).
 */
export function dropSwitch(round, sw, k, basket) {
  const half = round.halves[sw.half];
  const r = dropEgg(half, sw.st, k, basket);
  const oldRule = sw.half === 1 && !r.right && basket === oldRuleBasket(round, k);
  if (oldRule && r.counted && !sw.graceUsed) {
    // the first drop by the old rule costs nothing: the egg's try is kept (so it is not asked again), the count not
    return { ...r, st: undefined, sw: { ...sw, st: { ...r.st, mistakes: r.st.mistakes - 1 }, graceUsed: true, graceK: k }, counted: false, grace: true, oldRule };
  }
  return { ...r, st: undefined, sw: { ...sw, st: r.st }, grace: false, oldRule };
}

/** The half now done: on to the dots half (the switch), keeping the mistakes so far. */
export function switchRule(round, sw) {
  if (sw.half !== 0 || !sorted(sw.st)) return sw;
  return { half: 1, st: startSort(round.halves[1]), before: sw.st.mistakes, graceUsed: false, graceK: null };
}

/** Mistakes in the whole round. */
export const switchMistakes = (sw) => sw.before + sw.st.mistakes;
/** Both halves done? */
export const switchDone = (sw) => sw.half === 1 && sorted(sw.st);

// ---------- Cijfers (flag 'eieren-cijfers', 'test'; Mark, 28 Dec 2026: "Eieren rapen tellen is saai met 6 oefeningen.
// Misschien ipv dobbelstenen een x cijfers of uitgeschreven?") ----------
// The counting rounds again, with the number on the basket's sign shown three ways: a die's dots, the numeral ("4")
// and the word ("vier"). A round goes from what a child of 4 knows to what it is learning: dots first (counted, or
// seen at a glance), then the numeral, then the word, and in the last three menu rounds the three mixed after one of
// each. A numeral or a word that was not yet right gets the dots under it (the game shows the way, never a dead end).
// The counts vary: every number 2 to 5 at least once and at most twice, never the same twice in a row, never three
// in a row that step by one (2-3-4: a staircase is guessed, not counted), and never the same number shown the same way
// twice in a round, and never two ways with the same two numbers; the staged rounds 1 to 3 together show every
// number as a word. These are new rounds with ids of their own (`t3c-1` to `t3c-6`): t3's ids keep their counts and
// their stars (AGENTS.md: ids keep their meaning), and the menu shows t3c in t3's place only with the flag on.

export const CIJFERS = 't3c';
export const CIJFERS_FLAG = 'eieren-cijfers';
export const CIJFERS_TIER = Object.freeze({ age: '4-5', kind: 'count', min: 2, max: 5 });
/** The ways a sign shows its number: the die's dots, the numeral, the word. */
export const SHOWS = Object.freeze(['dots', 'digit', 'word']);
/** Menu rounds 1 to CIJFERS_STAGED keep the stages (two dots, two numerals, two words); the later ones mix. */
export const CIJFERS_STAGED = 3;
const STAGED = Object.freeze(['dots', 'dots', 'digit', 'digit', 'word', 'word']);

/** The ways the six signs of a round show their number: staged, or (mixed) one of each and then the three shuffled,
 *  never in the same order again. */
export function cijfersShows(rand, mixed) {
  if (!mixed) return STAGED.slice();
  let tail;
  do tail = shuffle(SHOWS.slice(), rand);
  while (tail.every((s, k) => s === SHOWS[k]));
  return [...SHOWS, ...tail];
}

/** Do these counts and shows keep the rules above? */
export function variedEnough(counts, shows, min = CIJFERS_TIER.min, max = CIJFERS_TIER.max) {
  for (let n = min; n <= max; n++) {
    const times = counts.filter((x) => x === n).length;
    if (times < 1 || times > 2) return false;
  }
  for (let k = 1; k < counts.length; k++) if (counts[k] === counts[k - 1]) return false;
  for (let k = 2; k < counts.length; k++) {
    const a = counts[k - 1] - counts[k - 2];
    if (Math.abs(a) === 1 && counts[k] - counts[k - 1] === a) return false;
  }
  const pairs = new Set(counts.map((n, k) => `${n}${shows[k]}`));
  if (pairs.size !== counts.length) return false;
  // two ways that each come twice never show the same two numbers (dots 2 and 4, then numerals 2 and 4: a repeat)
  const shown = SHOWS.map((s) => counts.filter((_, k) => shows[k] === s).sort().join(',')).filter((x) => x.includes(','));
  return new Set(shown).size === shown.length;
}

/** The numbers the words of staged menu round r must include, so rounds 1 to 3 together show every number 2 to 5 as
 *  a word (round 3 is free). */
export const STAGED_WORDS = Object.freeze({ 1: Object.freeze([2, 4]), 2: Object.freeze([3, 5]) });

/**
 * A Cijfers round: { tier: 't3c', kind: 'count', counts: [n] (ROUND_LEN), shows: ['dots' | 'digit' | 'word'] }.
 * `words`: numbers that must be among those shown as a word (the staged menu rounds, STAGED_WORDS).
 */
export function makeCijfersRound(seed, mixed = false, words = []) {
  const rand = rng(seed);
  const t = CIJFERS_TIER;
  const shows = cijfersShows(rand, mixed);
  const all = [];
  for (let n = t.min; n <= t.max; n++) all.push(n);
  let counts;
  do {
    // two more numbers, never the same one twice (so no number comes three times)
    const extra = shuffle(all.slice(), rand).slice(0, ROUND_LEN - all.length);
    counts = shuffle([...all, ...extra], rand);
  } while (!variedEnough(counts, shows) || !words.every((n) => counts.some((x, k) => x === n && shows[k] === 'word')));
  return { tier: CIJFERS, kind: 'count', counts, shows };
}
