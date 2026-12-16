// The German words of the word games Letters, Zweedse puzzel, Slangetje and Egeltje (the release flag
// woorden-de-2; docs/reference/words-de.md): taken from our own German lexicon (lexicon-de.js), the
// same way the Dutch and English come from the word bank (bank.js). Plain data and pure rules, no DOM.
// A game reaches these only while the app speaks German and woorden-de-2 is on (games.js hiddenForLang),
// so with the flag off nothing here is used. Woordzoeker keeps its own German words (bank.js DE_BANK,
// the flag woorden-de), unchanged.
//
// The games' letters are German's own (alphabet.js: a-z with ä, ö, ü and ß), so a word with an umlaut or ß
// is played as it is spelled (Löwe, Käse, Küken); only a word with a hyphen is left out (T-Shirt). German
// nouns are written with a capital, so every German word is shown in capitals (HUND, KÄSE; the ß stays ß:
// FUß), as in Woordzoeker and Slangetje.
import { LEXICON_DE, BLOCKLIST_DE, pictureWordOf } from './lexicon-de.js';
import { BLOCKLIST } from './bank.js';
import { spellableIn, upper } from './alphabet.js';

const plain = (w) => spellableIn('de', w);
const blocked = new Set([...BLOCKLIST, ...BLOCKLIST_DE]);

/** [word, picture] for every lexicon row with a picture whose game word is spelled with German's letters (no hyphen), in the lexicon's order. */
export const DE_PICTURE_WORDS = Object.freeze(
  LEXICON_DE.map((r) => [pictureWordOf(r), r[6]]).filter(([w]) => w && plain(w) && !blocked.has(w)).map((x) => Object.freeze(x)),
);

const known = new Set(DE_PICTURE_WORDS.map(([w]) => w));
const listed = (words) => Object.freeze(words.filter((w) => known.has(w)));

/**
 * Words to build letter by letter (Letters' "Woordje maken", Egeltje's tiers 1 and 2, the Zweedse puzzel's
 * 4-5 and 6-7), with the picture only from tier 2 on, so only pictures that cannot be read as another word
 * (the same choice as Woordzoeker's German 4-5, bank.js BUILD_WORDS.de and BUILD_MORE.de). Tier 1 three or
 * four letters spelled as they sound (spelling tier 1: every letter its own sound, Hase, Igel, Hut; German
 * has few three-letter nouns with a picture, so four letters too); tier 2 also the common letter groups
 * children learn early (Haus, Hund, Baum, Bett, Topf, Zug).
 */
export const DE_BUILD = Object.freeze({
  t1: listed(['hut', 'ast', 'bus', 'tor', 'hase', 'igel', 'dose', 'keks', 'pilz', 'salz', 'saft', 'zelt', 'gans', 'glas', 'brot', 'herz']),
  t2: listed(['hut', 'ast', 'bus', 'tor', 'hase', 'igel', 'dose', 'keks', 'pilz', 'salz', 'saft', 'zelt', 'gans', 'glas', 'brot', 'herz',
    'hund', 'haus', 'ball', 'boot', 'baum', 'maus', 'lamm', 'eule', 'bett', 'topf', 'zug', 'buch', 'mond', 'burg', 'kuh', 'huhn', 'auto',
    'rock', 'kamm', 'netz', 'fass', 'nuss', 'koch', 'käse', 'löwe']),
});

/**
 * Egeltje's tier 3 and the longer picture words of the crossword: 5 to 8 letters, found by the picture
 * alone, so only pictures that plainly show one word (no Drachen, which is also the dragon).
 */
export const DE_LONG = listed(['blume', 'vogel', 'apfel', 'rakete', 'karotte', 'banane', 'elefant', 'frosch', 'papagei', 'tomate', 'pizza',
  'salat', 'erdbeere', 'zitrone', 'ballon', 'telefon', 'flamingo', 'muschel', 'giraffe', 'kirschen', 'trauben', 'schnecke', 'sonne', 'katze',
  'birne', 'wolke', 'stern', 'fisch', 'schwein', 'küken', 'würfel']);

/**
 * More picture words for the crossword's 6-7 and 8-10 (Zweedse puzzel): its squares give the length, so a
 * picture that could be a longer word too (Stift and Bleistift) is still found.
 */
export const DE_CROSS = listed(['fuchs', 'biene', 'tasse', 'socke', 'jacke', 'puppe', 'kanne', 'schaf', 'ziege', 'gurke', 'kiste', 'eimer',
  'stift', 'stein', 'blatt', 'milch', 'suppe', 'wolle', 'schal', 'karte', 'busch', 'kappe', 'nadel', 'knochen', 'tasche', 'glocke', 'flasche',
  'pfanne', 'melone', 'tropfen', 'zwiebel', 'kuchen', 'wasser', 'orange', 'ferkel', 'krabbe', 'ameise', 'kreisel', 'karren', 'zeitung',
  'tür', 'mücke', 'fächer', 'lätzchen']);

/**
 * "Tap the letter"'s drawn example in German: a picture word that starts with the plain sound of its letter
 * (bank.js oddStart); null where no picture word does (c, o, q, u, v, x, y: the v of Vogel sounds like f),
 * and the letter is traced instead.
 */
export const EXAMPLES_DE = Object.freeze({
  a: 'apfel', b: 'banane', c: null, d: 'dose', e: 'elefant', f: 'fisch', g: 'gans', h: 'hund', i: 'igel', j: 'jacke', k: 'katze', l: 'lamm',
  m: 'maus', n: 'nuss', o: null, p: 'puppe', q: null, r: 'rakete', s: 'sonne', t: 'tomate', u: null, v: null, w: 'wolke', x: null, y: null,
  z: 'zitrone',
});

/**
 * Letters that sound alike at the start of a German word, never offered next to each other in "first
 * letter": f and v (Vogel), k with c, q and g, d and t, b and p (hard to hear apart for a young child),
 * z with c and s.
 */
export const CONFUSABLE_DE = Object.freeze({
  f: ['v'], v: ['f', 'w'], w: ['v'], k: ['c', 'q', 'g'], c: ['k', 'z', 'ß'], q: ['k'], g: ['k'], d: ['t'], t: ['d'], b: ['p'], p: ['b'],
  z: ['c', 's', 'ß'], s: ['z'], ß: ['s', 'z', 'c'],
  // ä sounds like e (Käse, Fächer), so the two are never offered for each other either (the review of #457)
  ä: ['e'], e: ['ä'],
});

/**
 * Slangetje's German words by the bank's picture ids (rules.js WORDS): every id a fixed level or the random
 * rounds use, in capitals (LÖWE, KÄSE, KÜKEN), at most 7 letters. Ids whose German word is longer
 * (Schnecke) have none: German random rounds leave them out (generate.js).
 */
export const SLANG_DE = Object.freeze(Object.fromEntries(
  DE_PICTURE_WORDS.filter(([w]) => w.length <= 7).map(([w, pic]) => [pic, upper(w)]),
));
