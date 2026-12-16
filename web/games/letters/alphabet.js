// The letters of each language's word games (Mark's assignment of 16 Dec 2026: "accented letters in word
// games"; docs/reference/words-de.md, docs/reference/words-fr.md). The tiles, keys and letter pools of Letters,
// Zweedse puzzel, Woordzoeker, Slangetje and Egeltje come from the language a round is played in: Dutch and
// English keep a-z exactly as before (tests/words-golden.test.js), German adds ä ö ü ß, French é è ê à â ç ù û
// ô î ï ë, Spanish (later) ñ á é í ó ú ü. Plain data and pure rules, no DOM.
//
// Rules a game keeps with these letters:
//   - an accented letter and its plain letter (é and e, ä and a: `siblings`) are never offered against each
//     other in the easiest tier, and never as a wrong letter for a sound in a word (a child sounding out
//     "voilà" cannot hear à from a); only the older tiers put one next to the other, as a look-alike;
//   - German words are shown in capitals (a German noun starts with a capital, words-de.md), and the ß stays
//     ß in capitals (FUß, never FUSS or FUẞ: `upper`); French and Spanish words are shown in small letters
//     like Dutch, the way their schools teach reading (words-fr.md);
//   - a screen reader hears an accented tile by its name in the round's language (`letterName`: "e accent
//     aigu", "A-Umlaut", "eñe"), never as a bare symbol.

const BASE = 'abcdefghijklmnopqrstuvwxyz';

/** The letters a language adds to a-z, in the order its keys show them (each right after its plain letter). */
export const ACCENTED = Object.freeze({
  nl: Object.freeze([]),
  en: Object.freeze([]),
  de: Object.freeze(['ä', 'ö', 'ß', 'ü']),
  fr: Object.freeze(['à', 'â', 'ç', 'é', 'è', 'ê', 'ë', 'î', 'ï', 'ô', 'ù', 'û']),
  es: Object.freeze(['á', 'é', 'í', 'ñ', 'ó', 'ú', 'ü']),
});

/** The plain letter under an accented one (ä → a, ç → c, ñ → n, ß → s); a plain letter is itself. */
export const baseOf = (ch) => (ch === 'ß' ? 's' : ch.normalize('NFD').replace(/[̀-ͯ]/g, '')) || ch;

const ALPHABETS = new Map();
/**
 * Every letter a round in `lang` may show, a-z with each accented letter right after its plain one
 * (a ä b ... o ö ... s ß t u ü ...). Dutch and English: exactly a-z (the same array every time).
 */
export function alphabetOf(lang) {
  const L = ACCENTED[lang] ? lang : 'nl';
  if (!ALPHABETS.has(L)) {
    const out = [];
    for (const ch of BASE) out.push(ch, ...ACCENTED[L].filter((x) => baseOf(x) === ch));
    ALPHABETS.set(L, Object.freeze(out));
  }
  return ALPHABETS.get(L);
}
/** The plain a-z (the alphabet of Dutch and English). */
export const PLAIN = alphabetOf('nl');

/** Is `ch` one of the accented letters of any language? */
export const isAccented = (ch) => ch !== baseOf(ch);

/** The other letters of `lang`'s alphabet on the same plain letter (fr e: é è ê ë; é: e è ê ë); none in Dutch and English. */
export function siblings(lang, ch) {
  const b = baseOf(ch);
  return alphabetOf(lang).filter((x) => x !== ch && baseOf(x) === b);
}

/** Is every letter of `word` in `lang`'s alphabet (no space, hyphen, apostrophe or œ)? */
export function spellableIn(lang, word) {
  const abc = alphabetOf(lang);
  return word.length > 0 && [...word].every((ch) => abc.includes(ch));
}

/** The languages whose words the games show in capitals (German: a noun starts with a capital). */
export const CAPS_LANGS = Object.freeze(['de']);
/** Whether words of `lang` are shown in capitals. */
export const wordsInCaps = (lang) => CAPS_LANGS.includes(lang);

/**
 * Capitals as the games draw them: every letter its capital, but ß stays ß (German primary schools teach ß
 * as a small letter without a capital; ẞ looks like a B to a beginning reader, and SS would change the
 * number of letters and the spelling the child learns: docs/reference/words-de.md#capitals-and-ß).
 * For a-z exactly `toUpperCase`.
 */
export const upper = (s) => [...String(s ?? '')].map((ch) => (ch === 'ß' ? 'ß' : ch.toUpperCase())).join('');

/** Small letters (ẞ, should one ever come in, is ß). */
export const lower = (s) => String(s ?? '').toLowerCase();

/** A noun as its language writes it in a sentence: German with its capital (Fuß, Käse), the others as they are. */
export const named = (lang, word) => (wordsInCaps(lang) ? upper(word.charAt(0)) + word.slice(1) : word);

/**
 * The names a screen reader says for the accented letters, in the language whose letters they are (the
 * games only show a language's accented letters while the app speaks it). Content, not interface text: a
 * name belongs to its letter, like a word to its picture.
 */
const NAMES = Object.freeze({
  de: Object.freeze({ ä: 'A-Umlaut', ö: 'O-Umlaut', ü: 'U-Umlaut', ß: 'scharfes S' }),
  fr: Object.freeze({
    à: 'a accent grave', â: 'a accent circonflexe', ç: 'c cédille', é: 'e accent aigu', è: 'e accent grave', ê: 'e accent circonflexe',
    ë: 'e tréma', î: 'i accent circonflexe', ï: 'i tréma', ô: 'o accent circonflexe', ù: 'u accent grave', û: 'u accent circonflexe',
  }),
  es: Object.freeze({ á: 'a con tilde', é: 'e con tilde', í: 'i con tilde', ñ: 'eñe', ó: 'o con tilde', ú: 'u con tilde', ü: 'u con diéresis' }),
});

/**
 * What a screen reader hears for a tile showing `glyph` (as drawn: small or capital) in `lang`: the glyph
 * itself for a plain letter (exactly as before), the letter's name for an accented one ("e accent aigu",
 * "A-Umlaut", "eñe"; a capital's name starts with its capital: "E accent aigu").
 */
export function letterName(lang, glyph) {
  const g = String(glyph ?? '');
  const small = g === 'ß' ? 'ß' : g.toLowerCase();
  const name = NAMES[lang]?.[small];
  if (!name) return g;
  return g !== small ? upper(name.charAt(0)) + name.slice(1) : name;
}

/** The names, for the tests: every accented letter of every language has one. */
export const LETTER_NAMES = NAMES;
