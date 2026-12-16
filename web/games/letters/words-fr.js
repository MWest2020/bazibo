// The French words of the word games Letters, Zweedse puzzel, Woordzoeker, Slangetje and Egeltje (the release flag
// woorden-fr; docs/reference/words-fr.md): taken from our own French lexicon (lexicon-fr.js), the way the German
// ones come from lexicon-de.js (words-de.js). Plain data and pure rules, no DOM. A game reaches these only while
// the app speaks French and woorden-fr is on (games.js hiddenForLang), so with the flag off nothing here is used.
//
// The games' letters are French's own (alphabet.js: a-z with é è ê ë à â ç ù û ô î ï), so a word is played as
// it is spelled (éléphant, fusée, château); a word with œ (œuf, cœur), a space, a hyphen or an apostrophe stays
// out (pomme de terre, arc-en-ciel). French words are shown in small letters, as French schools teach reading
// (the capitals option of Letters still shows them in capitals, accents kept: ÉLÉPHANT).
import { LEXICON_FR, BLOCKLIST_FR, pictureWordOf } from './lexicon-fr.js';
import { BLOCKLIST } from './bank.js';
import { spellableIn } from './alphabet.js';

const plain = (w) => spellableIn('fr', w);
const blocked = new Set([...BLOCKLIST, ...BLOCKLIST_FR]);

/** [word, picture] for every lexicon row with a picture whose game word is spelled with French's letters, in the lexicon's order. */
export const FR_PICTURE_WORDS = Object.freeze(
  LEXICON_FR.map((r) => [pictureWordOf(r), r[6]]).filter(([w]) => w && plain(w) && !blocked.has(w)).map((x) => Object.freeze(x)),
);

const known = new Set(FR_PICTURE_WORDS.map(([w]) => w));
const listed = (words) => Object.freeze(words.filter((w) => known.has(w)));

/**
 * Words to build letter by letter (Letters' "Woordje maken", Egeltje's tiers 1 and 2, the Zweedse puzzel's
 * 4-5 and 6-7), with the picture only from tier 2 on, so only pictures that cannot be read as another word.
 * Tier 1 three to five letters where every letter is heard but a final e, which French children meet at once
 * (sac, bol, lune, jupe): no letter group, no accent, no doubled letter, no other silent letter. Tier 2 also
 * the short words children learn early with a silent ending, ou, oi, ch, ai or an accent (chat, lit, poule,
 * vache, poire, lait, dé is too short).
 */
export const FR_BUILD = Object.freeze({
  t1: listed(['sac', 'bol', 'bus', 'sel', 'lune', 'jupe', 'tarte', 'carte']),
  t2: listed(['sac', 'bol', 'bus', 'sel', 'lune', 'jupe', 'tarte', 'carte', 'chat', 'lit', 'poule', 'vache', 'poire', 'pomme', 'lion', 'pain',
    'lait', 'tasse', 'train', 'arbre', 'fleur', 'livre', 'stylo', 'gomme', 'seau', 'noix', 'jus', 'oie', 'tente', 'crabe', 'taupe', 'fusée',
    'nuage', 'lampe', 'eau', 'ail', 'foin']),
});

/**
 * Egeltje's tier 3 and the longer picture words of the crossword: 5 to 8 letters, found by the picture alone,
 * so only pictures that plainly show one word.
 */
export const FR_LONG = listed(['banane', 'tomate', 'carotte', 'fraise', 'citron', 'poisson', 'oiseau', 'maison', 'soleil', 'ballon', 'crayon',
  'voiture', 'bateau', 'éléphant', 'girafe', 'lapin', 'escargot', 'tortue', 'papillon', 'cerises', 'étoile', 'hérisson', 'cochon', 'mouton',
  'renard', 'abeille', 'poussin', 'chapeau', 'château', 'cloche', 'toupie', 'poupée', 'pizza', 'fromage']);

/**
 * More picture words for the crossword's 6-7 and 8-10 (Zweedse puzzel): its squares give the length, so a
 * picture that could be a longer word too is still found.
 */
export const FR_CROSS = listed(['souris', 'chien', 'oiseau', 'lapin', 'tortue', 'fourmi', 'escargot', 'raisin', 'poire', 'orange', 'soupe',
  'salade', 'biscuit', 'manteau', 'chaussette', 'écharpe', 'porte', 'boîte', 'bouteille', 'tasse', 'livre', 'dessin', 'gomme', 'carte',
  'nounours', 'toupie', 'feuille', 'arbre', 'branche', 'goutte', 'nuage', 'fusée', 'bateau', 'train', 'cloche', 'filet', 'cercle', 'triangle',
  'carré', 'casquette', 'bavoir', 'poubelle', 'robinet', 'peigne', 'marron', 'citron', 'cochon', 'agneau', 'chèvre', 'crêpes', 'pâtes', 'dé',
  'os', 'eau', 'lait', 'pain', 'sel', 'jus', 'noix', 'bol', 'sac', 'lit', 'bus', 'lune', 'jupe', 'tente', 'seau']);

/**
 * "Tap the letter"'s drawn example in French: a picture word that starts with the plain sound of its letter
 * (bank.js oddStart); null where no picture word does (e, h, i, k, q, u, w, x, y, z), and the letter is traced
 * instead. é has one (étoile); the other accented letters are traced.
 */
export const EXAMPLES_FR = Object.freeze({
  a: 'arbre', b: 'banane', c: 'carotte', d: 'dessin', e: null, f: 'fraise', g: 'gomme', h: null, i: null, j: 'jupe', k: null, l: 'lune',
  m: 'maison', n: 'nuage', o: 'orange', p: 'poire', q: null, r: 'renard', s: 'soleil', t: 'tomate', u: null, v: 'vache', w: null, x: null,
  y: null, z: null, é: 'étoile',
});

/**
 * Letters that sound alike at the start of a French word, never offered next to each other in "first letter"
 * (the accent siblings come on top, alphabet.js): c, k and q (k), s, c and ç (s), z and s, g and j (the soft
 * g of girafe), f and v, b and p, d and t (hard to hear apart for a young child), i and y.
 */
export const CONFUSABLE_FR = Object.freeze({
  c: ['k', 'q', 's', 'ç'], k: ['c', 'q'], q: ['c', 'k'], s: ['c', 'z', 'ç'], z: ['s'], ç: ['s', 'c'], g: ['j'], j: ['g'], f: ['v'], v: ['f', 'w'],
  w: ['v'], b: ['p'], p: ['b'], d: ['t'], t: ['d'], i: ['y'], y: ['i'],
});

/**
 * Slangetje's French words by the bank's picture ids (rules.js WORDS): every id a fixed level or the random
 * rounds use, at most 7 letters, in capitals with their accents (FUSÉE): Slangetje writes every word in
 * capitals, its letters big on the board. Ids whose French word is longer or cannot be eaten letter by letter
 * (œuf) have none: French random rounds leave them out (generate.js).
 */
export const SLANG_FR = Object.freeze(Object.fromEntries(
  FR_PICTURE_WORDS.filter(([w]) => w.length >= 2 && w.length <= 7).map(([w, pic]) => [pic, w.toUpperCase()]),
));

/**
 * Woordzoeker's French written words for 8-10 and 9-10 (no picture): the lexicon's single words of 4 to 9 letters
 * spelled with French's letters, not blocked, that are not a picture word already.
 */
export const FR_WRITTEN = Object.freeze(
  LEXICON_FR.map((r) => r[0]).filter((w) => plain(w) && w.length >= 4 && w.length <= 9 && !blocked.has(w) && !known.has(w)),
);
