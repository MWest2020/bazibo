// Letters' rounds, pure (no DOM, no sound) so the tests can play them. Everything is seen, nothing
// is spoken (Mark, 13 Nov 2026: no voice). What makes a tier harder is never the number of tiles
// (Mark, 18 Nov: "3 or 6 letters doesn't matter to a 4-year-old") but what the child must tell
// apart, and how much of the word is given.
//   tap    one big letter: tap the same letter. Tier 1 the same shape with a look-alike among the
//          tiles (m next to n, i next to l), tier 2 a capital to match with its small letter, again
//          with a look-alike, tier 3 mixed cases with two look-alikes, mirrored ones (b/d/p/q, n/u,
//          m/w) for half the round
//   first  a picture with its word below it, the first letter left out ("_oon"): tap that letter
//   middle the same, with a letter inside the word left out ("ma_n"), never the first or last.
//          Tier 1 a vowel in a short word, tier 2 a look-alike among the choices, tier 3 two
//   build  a picture: put the word's letters in order. Tier 1 sees the word for a moment (a tap on
//          the picture shows it again) with one extra tile, tier 2 the picture only with two extra
//          tiles, one a look-alike of a letter in the word, tier 3 two look-alikes, mirrored first
import { upper as caps } from './alphabet.js';
import { ALPHABET, LETTER_SETS, WORDS, buildFor, firstWords, middleWords, middleAlso, confusable, lookalike, similar, caseClash, alsoAWord, LOOKALIKE, alphabetFor } from './words.js';

export const MODES = Object.freeze(['tap', 'first', 'middle', 'build']);
export const TIER_IDS = Object.freeze(['t1', 't2', 't3']);
export const ROUNDS_PER_TIER = 3;
export const ROUND_LEN = Object.freeze({ tap: 8, first: 8, middle: 8, build: 5 });
export const OPTIONS = Object.freeze({ t1: 3, t2: 4, t3: 6 }); // tiles to choose from
export const EXTRA_TILES = Object.freeze({ t1: 1, t2: 2, t3: 2 }); // extra letters when building
/** Tap: is the big letter drawn in the tiles' case ('same'), the other case, or a mix per question? */
export const TAP_CASE = Object.freeze({ t1: 'same', t2: 'other', t3: 'mixed' });
/**
 * The same with the release flag letters-45 (Mark's mail of 8 Dec 2026: "Tik dezelfde letter is stom.
 * mijn vierjarige lacht er zelfs om. Wat wel kan... met welke letter begint dit? Of de kleine letter
 * zoeken"): never the same letter again, every question a capital and its small letter (with the
 * capitals option the other way round); the tiers still differ by the letters (a i o m s k, twelve,
 * all of them with mirrored look-alikes).
 */
export const TAP_CASE_45 = Object.freeze({ t1: 'other', t2: 'other', t3: 'other' });
/**
 * Look-alike tiles per question (tap and middle) or per word (build's extra tiles): letters that
 * are the same shape mirrored (tier 3, small letters only) or simply look alike (SIMILAR).
 */
export const LOOKALIKES = Object.freeze({
  tap: Object.freeze({ t1: 1, t2: 1, t3: 2 }),
  middle: Object.freeze({ t1: 0, t2: 1, t3: 2 }),
  build: Object.freeze({ t1: 0, t2: 1, t3: 2 }),
});
/** Tap, tier 3: how many questions of a round are letters with a mirrored look-alike. */
export const LOOKALIKE_QS = 4;
/** Build: how the word is shown. ghost: always, faint, to trace; flash: for a moment; none. */
export const BUILD_HINT = Object.freeze({ t1: 'flash', t2: 'none', t3: 'none' });

/** Stars by mistakes: none 3, one or two 2, more 1. */
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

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

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `n` distinct letters from `pool` without any of `not`. */
function pick(pool, n, not, rand) {
  return shuffle(pool.filter((l) => !not.includes(l)), rand).slice(0, n);
}

/**
 * A sequence of `n` items from `list` with no item twice in a row (and each used before repeats).
 * `avoid`: words shown lately (oldest first): the first bag deals the others first and those last,
 * the newest at the very end (Woordzoeker's and Kleurenkermis's `dealOrder`), so a fresh round takes
 * a word just seen only when the list runs out. Empty: exactly the sequence of before.
 */
function sequence(list, n, rand, avoid = []) {
  const out = [];
  let bag = [];
  let first = avoid.length > 0;
  while (out.length < n) {
    if (!bag.length && first) {
      first = false;
      const at = new Map(avoid.map((w, k) => [w, k]));
      bag = [...shuffle(list.filter((x) => !at.has(x)), rand), ...list.filter((x) => at.has(x)).sort((a, b) => at.get(a) - at.get(b))];
    }
    if (!bag.length) bag = shuffle(list, rand);
    let k = bag.findIndex((x) => x !== out[out.length - 1]);
    if (k < 0) k = 0;
    out.push(bag.splice(k, 1)[0]);
  }
  return out;
}

/**
 * Up to `n` look-alikes of `letter` as the tiles draw it, none of `not`. Mirror images (b/d/p/q,
 * n/u, m/w) come first when `mirrors` is on and the tiles are small letters: capital B, D, P and Q
 * are not mirror images of each other.
 */
function lookalikes(letter, n, { upper = false, mirrors = false, not = [], lang = null }, rand) {
  if (n <= 0) return [];
  const twins = mirrors && !upper ? pick(lookalike(letter), n, not, rand) : [];
  return [...twins, ...pick(similar(letter, upper, lang), n - twins.length, [...not, ...twins], rand)];
}

/** Every look-alike of `letter`, mirrored or not, in both cases: kept out of the plain choices. */
const allLookalikes = (letter, lang = null) => [...lookalike(letter), ...similar(letter, false, lang), ...similar(letter, true, lang)];

/**
 * "Tap the letter"'s whole alphabet (tier 3) in `lang`: Dutch and English exactly ALPHABET; German and French
 * with their accented letters (alphabet.js), but no ß, which has no capital to match (words-de.md).
 */
const tapAlphabet = (lang) => {
  const abc = alphabetFor(lang);
  return abc === ALPHABET ? ALPHABET : abc.filter((l) => l !== 'ß');
};

/**
 * "First letter"'s tier-3 choices: the plain alphabet, and in a language with accents also the accented
 * letters its words start with (école, île), never an accent no word of the round starts with.
 */
const firstPool = (lang, words) => {
  const abc = alphabetFor(lang);
  if (abc === ALPHABET) return ALPHABET;
  const starts = new Set(words.map((w) => w[0]));
  return abc.filter((l) => ALPHABET.includes(l) || starts.has(l));
};

/**
 * A round: ROUND_LEN[mode] questions, the same for the same seed and capitals option (`upper`: the
 * look-alikes are picked for the case the tiles are drawn in).
 *   tap:    { letter, cross, options }   cross: the big letter is in the other case than the tiles
 *   first:  { word, letter, options }
 *   middle: { word, at, letter, options }   at: the index of the missing letter
 *   build:  { word, hint, tiles }         hint: BUILD_HINT of the tier
 * `more`: the bigger word lists of the release flag letters-meer (bank.js, BANK_MORE and BUILD_MORE);
 * `avoid`: words shown lately in this session, dealt last (`sequence`). Both off: the round of before.
 * `f45` (release flag letters-45): tap never asks for the same letter (TAP_CASE_45).
 */
export function makeRound({ mode, tier, lang = 'nl', seed, upper = false, more = false, avoid = [], f45 = false }) {
  const rand = rng(seed);
  const n = ROUND_LEN[mode];
  const mirrors = tier === 't3';
  if (mode === 'tap') {
    const set = tier === 't3' ? tapAlphabet(lang) : LETTER_SETS[tier];
    let letters;
    if (tier === 't3') {
      const look = Object.keys(LOOKALIKE);
      letters = shuffle([...sequence(look, LOOKALIKE_QS, rand), ...sequence(set.filter((l) => !look.includes(l)), n - LOOKALIKE_QS, rand)], rand);
    } else letters = sequence(set, n, rand);
    const tapCase = (f45 ? TAP_CASE_45 : TAP_CASE)[tier];
    const crosses = tapCase === 'mixed' ? shuffle(Array.from({ length: n }, (_, k) => k % 2 === 0), rand) : null;
    return letters.map((letter, k) => {
      const cross = crosses ? crosses[k] : tapCase === 'other';
      // a capital I is never offered next to a small l when the cases differ: the same stroke
      const clash = cross ? caseClash(letter) : [];
      const twins = lookalikes(letter, LOOKALIKES.tap[tier], { upper, mirrors, not: clash, lang }, rand);
      const pool = set.length > OPTIONS[tier] ? set : ALPHABET;
      const rest = pick(pool, OPTIONS[tier] - 1 - twins.length, [letter, ...allLookalikes(letter, lang), ...clash], rand);
      return { letter, cross, options: shuffle([letter, ...twins, ...rest], rand) };
    });
  }
  if (mode === 'first') {
    const words = firstWords(lang, tier, more).map(([w]) => w);
    return sequence(words, n, rand, avoid).map((word) => {
      const letter = word[0];
      // tiers 1 and 2: the tier's letters and the first letters of its words (so the answer is not
      // the only letter from outside the set); tier 3: the alphabet. Never a letter that sounds the
      // same, and never one that spells another word in the gap (kat: no m for "mat").
      const pool = tier === 't3' ? firstPool(lang, words) : LETTER_SETS[tier].concat(words.map((w) => w[0]));
      const uniq = [...new Set(pool)];
      const not = [letter, ...confusable(lang, letter), ...alsoAWord(lang, word)];
      return { word, letter, options: shuffle([letter, ...pick(uniq, OPTIONS[tier] - 1, not, rand)], rand) };
    });
  }
  if (mode === 'middle') {
    const items = middleWords(lang, tier, more);
    const gaps = Object.fromEntries(items);
    return sequence(items.map(([w]) => w), n, rand, avoid).map((word) => {
      const at = gaps[word][Math.floor(rand() * gaps[word].length)];
      const letter = word[at];
      // never a letter that sounds the same or that spells another word in the gap (k_t: no i for
      // "kit"); from tier 2 on, look-alikes of the missing letter among the choices
      const not = [letter, ...confusable(lang, letter), ...middleAlso(lang, word, at)];
      const twins = lookalikes(letter, LOOKALIKES.middle[tier], { upper, mirrors, not, lang }, rand);
      const pool = tier === 't3' ? alphabetFor(lang) : [...new Set(LETTER_SETS[tier].concat(items.flatMap(([w, ks]) => ks.map((k) => w[k]))))];
      const rest = pick(pool, OPTIONS[tier] - 1 - twins.length, [...not, ...twins, ...allLookalikes(letter, lang)], rand);
      return { word, at, letter, options: shuffle([letter, ...twins, ...rest], rand) };
    });
  }
  const words = buildFor(lang, tier, more);
  return sequence(words, n, rand, avoid).map((word) => {
    const letters = word.split('');
    // extra tiles: never a letter of the word or one that sounds like one; from tier 2 on some are
    // look-alikes of the word's letters (a d next to "bal", mirrored first in tier 3)
    const not = [...letters, ...letters.flatMap((l) => confusable(lang, l))];
    const want = LOOKALIKES.build[tier];
    const mirrored = mirrors && !upper ? [...new Set(letters.flatMap(lookalike))].filter((x) => !not.includes(x)) : [];
    const shaped = [...new Set(letters.flatMap((l) => similar(l, upper, lang)))].filter((x) => !not.includes(x));
    const twins = pick(mirrored, Math.min(1, want), [], rand); // tier 3: one mirrored letter first
    twins.push(...pick([...new Set([...shaped, ...mirrored])], want - twins.length, twins, rand));
    // the plain letters fill up, in tier 3 also the language's accented ones (never one of the word's letters' siblings)
    const fill = tier === 't3' ? alphabetFor(lang) : ALPHABET;
    const extra = [...twins, ...pick(fill, EXTRA_TILES[tier] - twins.length, [...not, ...twins, ...letters.flatMap((l) => allLookalikes(l, lang))], rand)];
    return { word, hint: BUILD_HINT[tier], tiles: shuffle([...letters, ...extra], rand) };
  });
}

/** The words a round of this kind and tier deals from (none for "tap the letter"); `more`: letters-meer. */
export function roundWords(mode, tier, lang = 'nl', more = false) {
  if (mode === 'first') return firstWords(lang, tier, more).map(([w]) => w);
  if (mode === 'middle') return middleWords(lang, tier, more).map(([w]) => w);
  if (mode === 'build') return [...buildFor(lang, tier, more)];
  return [];
}

/**
 * How a tap question is drawn: the big letter and the tiles. The tiles follow the player's case
 * option (`upper`); a cross question draws the big letter in the other case.
 */
export function tapGlyphs(q, upper = false) {
  const tile = (l) => (upper ? caps(l) : l);
  const other = (l) => (upper ? l : caps(l));
  return { big: q.cross ? other(q.letter) : tile(q.letter), tiles: q.options.map(tile) };
}

/** First letter: the word with its first letter left out, as [gap, rest] ("_", "oon"). */
export const gapped = (word) => ['_', word.slice(1)];

/** First or middle letter: the word around its gap, as [before, after] ("m", "an" for "ma_n"). */
export const around = (word, at = 0) => [word.slice(0, at), word.slice(at + 1)];

/** Building a word: is `letter` right as the next letter? (Repeated letters: any matching tile.) */
export const nextLetterOk = (word, placed, letter) => word[placed.length] === letter;

export { WORDS };
