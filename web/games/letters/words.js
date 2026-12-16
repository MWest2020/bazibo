// Letters' words and letters. Every word has a picture (pictures.js), shared by both languages.
// Lowercase throughout: Dutch schools start with lowercase letters. The capitals option and the
// case-matching rounds only change how the letters are drawn. The words themselves are the word
// bank's (bank.js), shared with Egeltje and Slangetje; pairs.js (generated) lists the other words a
// wrong letter in a gap would spell.
import { wordsOf, BUILD_WORDS, buildWords, oddStart, plainVowel } from './bank.js';
import { FIRST, MIDDLE_PAIRS } from './pairs.js';
// German (the release flag woorden-de-2): the words from our own lexicon (words-de.js), their pairs from pairs-de.js
import { DE_PICTURE_WORDS, DE_BUILD, EXAMPLES_DE, CONFUSABLE_DE } from './words-de.js';
import { FIRST_DE, MIDDLE_DE } from './pairs-de.js';
// French (the release flag woorden-fr): the words from our own lexicon (words-fr.js), their pairs from pairs-fr.js
import { FR_PICTURE_WORDS, FR_BUILD, EXAMPLES_FR, CONFUSABLE_FR } from './words-fr.js';
import { FIRST_FR, MIDDLE_FR } from './pairs-fr.js';
import { alphabetOf, siblings, isAccented } from './alphabet.js';

export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
/**
 * The letters a round in `lang` may offer (alphabet.js): Dutch and English exactly ALPHABET (the same
 * letters in the same order, so their rounds are what they were), German and French with their accented
 * letters, each after its plain one.
 */
export const alphabetFor = (lang) => (lang === 'nl' || lang === 'en' || !lang ? ALPHABET : [...alphabetOf(lang)]);

/** Letters by tier: the first two sets are the letters children meet first, then the rest. */
export const LETTER_SETS = Object.freeze({
  t1: ['a', 'i', 'o', 'm', 's', 'k'],
  t2: ['a', 'i', 'o', 'm', 's', 'k', 'b', 'd', 'e', 'p', 'r', 't'],
  t3: ALPHABET,
});

/**
 * [word, picture] per language, from the word bank (bank.js). The picture names one drawing in
 * pictures.js, shared by both languages (the Dutch "hond" and the English "dog" are the same puppy).
 */
export const WORDS = Object.freeze({ nl: Object.freeze(wordsOf('nl')), en: Object.freeze(wordsOf('en')), de: DE_PICTURE_WORDS, fr: FR_PICTURE_WORDS });
/** The same with the bank's BANK_MORE (release flag letters-meer): the words a round takes with `more`. */
export const WORDS_MORE = Object.freeze({ nl: Object.freeze(wordsOf('nl', true)), en: Object.freeze(wordsOf('en', true)), de: DE_PICTURE_WORDS, fr: FR_PICTURE_WORDS });
/** The [word, picture] list of a language, with `more` the bigger one. */
export const wordsFor = (lang, more = false) => ((more ? WORDS_MORE : WORDS)[lang] || (more ? WORDS_MORE : WORDS).nl);

/**
 * Words to build letter by letter: short and as regular as the pictures allow (bank.js). Tier 1
 * three letters only; tiers 2 and 3 three or four. Not every word is spelled the way it sounds:
 * English "car" (an r-controlled vowel) is kept from the first list; "bird" and "pear" stay out
 * for that reason, and Dutch "auto" (au) too.
 */
export const BUILD = Object.freeze({
  nl: Object.freeze({ t1: BUILD_WORDS.nl.t1, t2: BUILD_WORDS.nl.t2, t3: BUILD_WORDS.nl.t2 }),
  en: Object.freeze({ t1: BUILD_WORDS.en.t1, t2: BUILD_WORDS.en.t2, t3: BUILD_WORDS.en.t2 }),
  de: Object.freeze({ t1: DE_BUILD.t1, t2: DE_BUILD.t2, t3: DE_BUILD.t2 }),
  fr: Object.freeze({ t1: FR_BUILD.t1, t2: FR_BUILD.t2, t3: FR_BUILD.t2 }),
});
/** The languages whose words come from a lexicon of their own (words-de.js, words-fr.js), not the word bank. */
export const LEXICON_LANGS = Object.freeze(['de', 'fr']);
/** The words to build in a tier, with `more` (letters-meer) also the bank's BUILD_MORE (tier 3 builds tier 2's). */
export const buildFor = (lang, tier, more = false) =>
  LEXICON_LANGS.includes(lang) ? BUILD[lang][tier] : more ? buildWords(lang, tier === 't3' ? 't2' : tier, true) : (BUILD[lang] || BUILD.nl)[tier];

/**
 * Letters that sound alike at the start of a word, per language. In "first letter" they are never
 * offered as a wrong choice next to each other: "cat" starts with a sound a child could fairly
 * write as k, and Dutch v/f and z/s are hard to hear apart.
 */
export const CONFUSABLE = Object.freeze({
  nl: { k: ['c', 'q'], c: ['k', 's'], q: ['k'], v: ['f'], f: ['v'], z: ['s'], s: ['z', 'c'] },
  en: { c: ['k', 's'], k: ['c'], s: ['c'], g: ['j'], j: ['g'] },
  de: CONFUSABLE_DE,
  fr: CONFUSABLE_FR,
});
/**
 * The letters that sound like `letter` at the start of a word, and its accent siblings (é for e, a for ä:
 * alphabet.js `siblings`), which are never a wrong choice for a sound in a word. Dutch and English have no
 * siblings: their lists are exactly CONFUSABLE's.
 */
export const confusable = (lang, letter) => {
  const base = (CONFUSABLE[lang] || CONFUSABLE.nl)[letter] || [];
  const sib = siblings(lang, letter);
  return sib.length ? [...base, ...sib.filter((x) => !base.includes(x))] : base;
};

/**
 * Small letters that are the same shape turned or mirrored. "Tap the letter" in tier 3 puts one of
 * them next to the answer on purpose: telling b from d is part of learning them.
 */
export const LOOKALIKE = Object.freeze({
  b: ['d', 'p', 'q'], d: ['b', 'q', 'p'], p: ['q', 'b', 'd'], q: ['p', 'd', 'b'],
  n: ['u'], u: ['n'], m: ['w'], w: ['m'],
});
export const lookalike = (letter) => LOOKALIKE[letter] || [];

/**
 * Small letters that look alike without being mirror images (the mirrors are in LOOKALIKE): an m
 * next to an n, an i next to an l or a j, an o next to a c. From tier 1 on, "tap the letter" puts
 * one of them among the tiles, so a child has to look closely instead of picking the only round
 * one. The number of tiles is not what makes it hard for a four-year-old; the shapes are.
 */
export const SIMILAR = Object.freeze({
  a: ['o', 'e', 'd'], b: ['h', 'k'], c: ['o', 'e'], d: ['a', 'o'], e: ['c', 'o'], f: ['t', 'l'],
  g: ['y', 'q'], h: ['n', 'b'], i: ['l', 'j', 't'], j: ['i', 'y'], k: ['h', 'x'], l: ['i', 't', 'f'],
  m: ['n', 'r'], n: ['h', 'r'], o: ['c', 'a', 'e'], p: ['r', 'g'], q: ['g', 'a'], r: ['n', 'f'],
  s: ['z', 'c'], t: ['f', 'l'], u: ['v', 'y'], v: ['y', 'u'], w: ['v', 'x'], x: ['k', 'y'],
  y: ['v', 'g'], z: ['s', 'x'],
});

/** The same for capitals (by their small letter: 'e' means E, which looks like F). */
export const SIMILAR_UPPER = Object.freeze({
  a: ['h', 'r'], b: ['p', 'r'], c: ['o', 'g'], d: ['o', 'b'], e: ['f', 'b'], f: ['e', 'p'],
  g: ['c', 'o'], h: ['n', 'a'], i: ['t', 'j', 'l'], j: ['i', 'u'], k: ['x', 'r'], l: ['t', 'i', 'e'],
  m: ['n', 'h'], n: ['m', 'h'], o: ['q', 'c'], p: ['r', 'b'], q: ['o', 'g'], r: ['p', 'b'],
  s: ['z', 'c'], t: ['f', 'i'], u: ['v', 'j'], v: ['u', 'y'], w: ['v', 'm'], x: ['k', 'y'],
  y: ['v', 'x'], z: ['s', 'n'],
});
/**
 * Look-alikes of `letter` as it is drawn on the tiles: small letters or capitals. An accented letter looks
 * like its plain letter and the other accents on it (é: e, è, ê, ë in French; ä: a), and ß like a b (ẞ and
 * B): only `lang`'s letters. A plain letter's look-alikes stay those of SIMILAR in every language.
 */
export const similar = (letter, upper = false, lang = null) => {
  if (!isAccented(letter) && letter !== 'ß') return (upper ? SIMILAR_UPPER : SIMILAR)[letter] || [];
  const L = lang || ['de', 'fr', 'es'].find((x) => alphabetOf(x).includes(letter));
  return [...(letter === 'ß' ? ['b'] : []), ...siblings(L, letter)];
};

/**
 * Letters that cannot be told apart once one is a capital and the other is not: a capital I and a
 * small l are the same stroke in most fonts. Never offered together when the cases differ.
 */
const CASE_CLASH = Object.freeze({ i: ['l'], l: ['i'] });
export const caseClash = (letter) => CASE_CLASH[letter] || [];

/**
 * "First letter": other words a wrong letter in the gap would spell (kat -> mat), from pairs.js.
 * Those letters are never offered for that word, or a wrong tap would be a fair answer. Every
 * listed word differs from its key in the first letter only (tested).
 */
export const ALSO_A_WORD = Object.freeze({ ...FIRST, de: FIRST_DE, fr: FIRST_FR });
/** The letters that would turn `word` into another word on the list. */
export const alsoAWord = (lang, word) => ((ALSO_A_WORD[lang] || ALSO_A_WORD.nl)[word] || []).map((w) => w[0]);

/**
 * "Middle letter": per word, the letters inside it that may be left out (bank.js, gapsOf), each with
 * the words a different letter in that gap would spell (kat: k_t could be kit, kot or kut, so never
 * i, o or u). Never the first or the last letter, and never one half of a pair that makes one
 * sound (the ui in huis, the oo in boot, the ee in peer, the ea in pear, the sh in fish, the ck in
 * rocket), so the gap is always a sound of its own. Words without such a letter are left out.
 * Every listed word differs from its key in that one letter only (tested).
 */
export const MIDDLE = Object.freeze({ ...MIDDLE_PAIRS, de: MIDDLE_DE, fr: MIDDLE_FR });

/**
 * "Middle letter" by tier, as [word, gaps]: tier 1 the short words (up to 4 letters) with a plain
 * short vowel in the gap (bank.js, plainVowel), tier 2 words up to 6 letters and every gap, tier 3
 * every word.
 */
export function middleWords(lang, tier, more = false) {
  const table = MIDDLE[lang] || MIDDLE.nl;
  // pairs.js lists every word of the bank, BANK_MORE's too: only those of this round's list
  const known = new Set(wordsFor(lang, more).map(([w]) => w));
  const out = [];
  for (const [word, gaps] of Object.entries(table)) {
    if (!known.has(word)) continue;
    let at = Object.keys(gaps).map(Number);
    if (tier === 't1') at = word.length <= 4 ? at.filter((k) => plainVowel(lang, word, k)) : [];
    if (tier === 't2' && word.length > 6) at = [];
    if (at.length) out.push([word, at]);
  }
  return out;
}
/** The letters that would turn `word` into another word with `at` changed. */
export const middleAlso = (lang, word, at) => (((MIDDLE[lang] || MIDDLE.nl)[word] || {})[at] || []).map((w) => w[at]);

/**
 * Words for "first letter" by tier: tier 1 the short ones, then all of them; never a word that does
 * not start with the plain sound of its first letter (auto, uil, cheese: bank.js, oddStart).
 */
export function firstWords(lang, tier, more = false) {
  const all = wordsFor(lang, more).filter(([w]) => !oddStart(lang, w));
  return tier === 't1' ? all.filter(([w]) => w.length <= 4) : all;
}

/** The picture of a word (BANK_MORE's words too: a word has one picture whichever list it came from). */
export const pictureOf = (lang, word) => wordsFor(lang, true).find(([w]) => w === word)?.[1] || null;

/**
 * "Tap the letter": the drawn example a right answer shows (Mark, 4 Dec 2026: "bij tap de letter een
 * getekend voorbeeldje, een plaatje van een s, nu is het pretty much identiek"): one word per letter
 * and language from the word bank, that starts with the plain sound of that letter (no auto, uil or
 * cheese: bank.js, oddStart) and whose picture a young child knows. null where the bank has no such
 * word (Dutch c, i, n, q, u, x, y; English i, q, u, v, x, y, z): those letters are traced instead.
 * English n too: its only word, newspaper, is long and starts with "nyoo" in British English.
 */
export const EXAMPLES = Object.freeze({
  nl: Object.freeze({
    a: 'appel', b: 'bal', c: null, d: 'deur', e: 'egel', f: 'flamingo', g: 'geit', h: 'hond', i: null,
    j: 'jas', k: 'kat', l: 'leeuw', m: 'muis', n: null, o: 'olifant', p: 'peer', q: null, r: 'raket',
    s: 'slak', t: 'trein', u: null, v: 'vis', w: 'wortel', x: null, y: null, z: 'zon',
  }),
  en: Object.freeze({
    a: 'apple', b: 'ball', c: 'cat', d: 'dog', e: 'egg', f: 'fish', g: 'goat', h: 'hen', i: null,
    j: 'jar', k: 'kite', l: 'lion', m: 'moon', n: null, o: 'orange', p: 'pig', q: null, r: 'rabbit',
    s: 'sun', t: 'train', u: null, v: null, w: 'water', x: null, y: null, z: null,
  }),
  de: EXAMPLES_DE,
  fr: EXAMPLES_FR,
});

/** The example for `letter` (small) in `lang`: { word, picture }, or null (the letter is traced). */
export function exampleOf(lang, letter) {
  const word = (EXAMPLES[lang] || EXAMPLES.nl)[letter] || null;
  const picture = word && pictureOf(lang, word);
  return picture ? { word, picture } : null;
}
