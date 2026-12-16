// Woordzoeker (Word Search; Mark, 4 Dec 2026: "klassieke woordzoeker misschien ook leuk met plaatjes?
// dus een beertje en dan beer zoeken", then "latere leeftijden mag wel met woorden, maar passend
// voor de leeftijdscategorie. 4 jaar dus een 5x5 blok of zo"). A grid of letters with the words to
// find beside it: pictures for the youngest, a picture with its word at 6-7, a list of written words
// from 8 on. The child drags from the first letter to the last (or picks both with the keyboard).
// Pure: no DOM. Tested in tests/woordzoeker.test.js and tests/woordzoeker.solvable.test.js.
//
// A puzzle is made from a seed (`makePuzzle`) and is only kept when `problems` finds nothing:
//   - every word lies in the grid once, in a direction its age allows, and nowhere else in any of
//     the eight directions (no second copy by accident, also not backwards);
//   - no word of the bank's BLOCKLIST (rude, scary, brands), no BLOCKED_PARTS and no GRID_BLOCK word
//     (more rude words and slurs a run of letters could spell) can be read anywhere, in any direction,
//     except a GRID_BLOCK word inside a placed word read its own way: the filler is drawn again;
//   - the age's newest direction is in every puzzle;
//   - for the youngest the filler never holds a word's first letter, so every start is a real one.
// Tiers are harder by the grid, the number of words, the directions and the clue (picture, picture
// with word, word), never by time. Within 4-5 the last puzzles add a diagonal (Mark, 4 Dec 2026:
// "mag ook verticaal en moeilijkste level voor 3-5 diagonaal"): `dirsFor`. Help shows a word's first letter, then the whole word: a child is
// never stuck, and stars count only the help asked.
import { wordsOf, buildWords, bankRows, BLOCKLIST, BLOCKED_PARTS } from '../letters/bank.js';
import { olderWordsOf, OLDER_DE_ACCENT } from '../letters/older.js';
import { DE_PICTURE_WORDS } from '../letters/words-de.js';
import { FR_PICTURE_WORDS, FR_BUILD, FR_WRITTEN } from '../letters/words-fr.js';
import { BLOCKLIST_FR, BLOCKED_PARTS_FR } from '../letters/lexicon-fr.js';
import { alphabetOf, spellableIn, PLAIN } from '../letters/alphabet.js';

/** The eight directions as [row step, column step]. */
export const DIRS = Object.freeze({
  E: [0, 1], S: [1, 0], SE: [1, 1], NE: [-1, 1], W: [0, -1], N: [-1, 0], NW: [-1, -1], SW: [1, -1],
});
export const DIR_IDS = Object.freeze(Object.keys(DIRS));

/**
 * The ages: the grid (`size` square), how many words, which directions, the word lengths and how a
 * word is given (`clue`: 'pic' a picture, 'both' a picture with its word, 'word' the word only).
 * 4-5: left to right and down (Mark, 4 Dec 2026: "Woordzoeker is enkel horizontaal? mag ook
 * verticaal"), and from puzzle `hardFrom` on also diagonally down to the right (`hardDirs`: "moeilijkste
 * level voor 3-5 diagonaal"), still big letters and three words; 6-7 a bigger grid with more words,
 * across and down; also diagonally (still read left to right) for 8-10; backwards and upwards only
 * at the top level.
 */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '4-5', size: 5, count: 3, dirs: ['E', 'S'], hardFrom: 5, hardDirs: ['E', 'S', 'SE'], minLen: 3, maxLen: 4, clue: 'pic', overlap: false }),
  t2: Object.freeze({ age: '6-7', size: 7, count: 5, dirs: ['E', 'S'], minLen: 3, maxLen: 6, clue: 'both', overlap: false }),
  t3: Object.freeze({ age: '8-10', size: 9, count: 7, dirs: ['E', 'S', 'SE', 'NE'], minLen: 4, maxLen: 8, clue: 'word', overlap: true }),
  t4: Object.freeze({ age: '9-10', size: 10, count: 8, dirs: DIR_IDS, minLen: 4, maxLen: 9, clue: 'word', overlap: true }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const ROUNDS_PER_TIER = 6;

/** Is this menu puzzle one of its age's hardest (4-5: puzzles 5 and 6, with a diagonal)? Random: no. */
export const isHard = (tier, round) => !!(TIERS[tier]?.hardFrom && Number(round) >= TIERS[tier].hardFrom);

/**
 * The directions of one puzzle and the newest of them, which every puzzle must use at least once
 * (down at 4-5 and 6-7, diagonal in 4-5's hardest and at 8-10, backwards at the top). `round` is the
 * menu puzzle's number, or null for a random puzzle (4-5 random: across and down).
 */
export function dirsFor(tier, round = null) {
  const T = TIERS[tier];
  if (isHard(tier, round)) return { dirs: T.hardDirs, fresh: ['SE'] };
  const fresh = { t1: ['S'], t2: ['S'], t3: ['SE', 'NE'], t4: ['W', 'N', 'NW', 'SW'] }[tier];
  return { dirs: T.dirs, fresh };
}
export const LANGS = Object.freeze(['nl', 'en', 'de', 'fr']); // German only with the release flag woorden-de, French with woorden-fr (woordzoeker.js)

/** Stars by the help asked (never time, never a drag that found nothing). */
export const starsFor = (hints) => (hints === 0 ? 3 : hints === 1 ? 2 : 1);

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

function shuffle(r, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const reverse = (w) => [...w].reverse().join('');
const BLOCKED = new Set(BLOCKLIST);
const BLOCK_MAX = Math.max(...BLOCKLIST.map((w) => w.length));

/** Does this run of letters hold a blocked word (a whole BLOCKLIST word as a part, or a BLOCKED_PART)? */
export function holdsBlocked(s) {
  for (const p of BLOCKED_PARTS) if (s.includes(p)) return true;
  for (let i = 0; i < s.length; i++) {
    for (let n = 3; n <= BLOCK_MAX && i + n <= s.length; n++) if (BLOCKED.has(s.slice(i, i + n))) return true;
  }
  return false;
}

/**
 * Words that must never be readable in a grid of letters by accident, on top of the bank's BLOCKLIST:
 * rude, sexual and teasing words, slurs, swearing and scary names, in Dutch and English, that a
 * random run of filler letters could spell (found by scanning many grids). A placed word may hold
 * one inside itself, read its own way ("rape" in "grapes", "cum" in "cucumber", "hel" in "schelp"):
 * that is the word the child looks for, already in the bank. Read any other way, or across filler,
 * the puzzle is drawn again.
 */
export const GRID_BLOCK = Object.freeze([
  // Dutch
  'anaal', 'anus', 'neuk', 'trut', 'drol', 'kots', 'zeik', 'teef', 'gvd', 'ruk', 'bef', 'lul', 'pik', 'kut', 'piemel', 'snol', 'flikker',
  'mof', 'nikker', 'neger', 'pedo', 'hitler', 'satan', 'duivel', 'hel', 'godver', 'tyf', 'kolere', 'klere', 'kloot', 'aars', 'geil',
  'porno', 'idioot', 'debiel', 'spast', 'mongol', 'pest', 'flik', 'hoer', 'slet', 'pis', 'kak', 'poep', 'dood', 'lijk', 'graf', 'gif',
  // English
  'kkr', 'anal', 'porn', 'twat', 'turd', 'wank', 'shag', 'slag', 'suck', 'bitch', 'kike', 'spic', 'tard', 'retard', 'nig', 'fuk', 'fck', 'fuc',
  'cum', 'jizz', 'dildo', 'rape', 'penis', 'vagina', 'boner', 'horny', 'bastard', 'bollock', 'bugger', 'sod', 'prick', 'knob', 'tosser',
  'hoe', 'thot', 'milf', 'kys', 'chink', 'gook', 'paki', 'coon', 'wop', 'jap', 'devil', 'xxx', 'kkk', 'isis', 'sex', 'nude',
  'arse', 'piss', 'poo', 'crap', 'tit', 'cock', 'dick', 'fag', 'gay', 'die', 'kill', 'gun', 'war',
]);
/**
 * On top of GRID_BLOCK in a German puzzle only (release flag woorden-de, #261), so the Dutch and English
 * puzzles stay exactly as they were: German swearing, rude and teasing words, slurs, and scary words a run of
 * letters could spell (without ä, ö, ü or ß, as the grid has none: "blod" for blöd, "scheis" for scheiß).
 */
export const GRID_BLOCK_DE = Object.freeze([
  'arsch', 'fick', 'fotze', 'hure', 'nutte', 'sau', 'kacke', 'scheis', 'pisse', 'titte', 'muschi', 'schwanz', 'pimmel', 'furz', 'kotz',
  'idiot', 'depp', 'doof', 'dumm', 'blod', 'spast', 'schwul', 'neger', 'porno', 'geil', 'nackt', 'hitler', 'teufel', 'holle', 'tod',
  'tot', 'mord', 'blut', 'leiche', 'grab', 'gift', 'waffe', 'bombe', 'krieg', 'messer', 'fett',
  'kot', 'kack', 'pipi', 'popo', 'pups', 'wichs', 'mongo', 'hoden', 'sarg',
  // with an umlaut or ß, which a grid only has with 'woorden-de-2' (the language's own letters, alphabet.js)
  'blöd', 'scheiß', 'hölle', 'mörder', 'schädel', 'kötz', 'tötet', 'töten',
]);
/**
 * On top of GRID_BLOCK in a French puzzle only (release flag woorden-fr), so the Dutch, English and German puzzles
 * stay exactly as they were: French swearing, rude and teasing words, slurs and scary words a run of letters could
 * spell, with and without their accents.
 */
export const GRID_BLOCK_FR = Object.freeze([
  'merde', 'pute', 'putain', 'con', 'conne', 'cul', 'bite', 'chier', 'caca', 'pipi', 'zizi', 'nichon', 'salop', 'connard', 'encul', 'nazi',
  'nègre', 'negre', 'pédé', 'pede', 'foutre', 'nique', 'niqu', 'baise', 'branl', 'couille', 'crotte', 'prout', 'mort', 'tuer', 'sang', 'tombe',
  'débile', 'debile', 'idiot', 'moche', 'gros', 'vomi', 'diable', 'enfer', 'fesse',
]);
const GRID_BLOCKED = [...new Set(GRID_BLOCK)];
// and the French lexicon's own blocklist and hurtful parts (words of three letters or more; nul and nue are left
// to whole words, or lune, which reads enul backwards, could not be hidden)
const GRID_BLOCKED_FR = [...new Set([...GRID_BLOCK, ...GRID_BLOCK_FR, ...BLOCKED_PARTS_FR,
  ...BLOCKLIST_FR.filter((w) => w.length >= 3 && !['nul', 'nue', 'pet'].includes(w))])];
const GRID_BLOCKED_DE = [...new Set([...GRID_BLOCK, ...GRID_BLOCK_DE])];

/** Every place in `s` where a GRID_BLOCK word (in German GRID_BLOCK_DE too, or a bank-blocked word) starts, as [index, length]. */
export function blockedAt(s, lang = 'nl') {
  const out = [];
  for (const b of lang === 'de' ? GRID_BLOCKED_DE : lang === 'fr' ? GRID_BLOCKED_FR : GRID_BLOCKED) for (let i = s.indexOf(b); i >= 0; i = s.indexOf(b, i + 1)) out.push([i, b.length]);
  for (const p of BLOCKED_PARTS) for (let i = s.indexOf(p); i >= 0; i = s.indexOf(p, i + 1)) out.push([i, p.length]);
  for (let i = 0; i < s.length; i++) {
    for (let n = 3; n <= BLOCK_MAX && i + n <= s.length; n++) if (BLOCKED.has(s.slice(i, i + n))) out.push([i, n]);
  }
  return out;
}

/**
 * Does a puzzle in `lang` have the language's accented letters (alphabet.js)? German only with the release
 * flag woorden-de-2 (`accents`; with woorden-de alone a-z exactly as before).
 */
export const hasAccents = (lang, accents = false) => lang === 'fr' || (lang === 'de' && accents === true); // French always (woorden-fr)
/** The letters a grid of `lang` may hold: a-z, or with `accents` the language's own (ä ö ü ß). */
export const gridLetters = (lang, accents = false) => (hasAccents(lang, accents) ? alphabetOf(lang) : PLAIN);

/** May this word be hidden at all (in a puzzle of `lang`)? Its letters, no lange ij, not the same backwards, nothing blocked either way. */
export const usable = (w, lang = 'nl', accents = false) =>
  (hasAccents(lang, accents) ? spellableIn(lang, w) : /^[a-z]+$/.test(w)) && !w.includes('ij') && w !== reverse(w) && !holdsBlocked(w) && !holdsBlocked(reverse(w)) && !blockedAt(reverse(w), lang).length;

/**
 * German's picture words with an umlaut or ß (the release flag woorden-de-2): the pictures of the bank that
 * have no a-z German word (bank.js DE_BANK leaves Löwe, Käse, Tür, Küken out), with their lexicon word.
 */
function accentWordsDe(more) {
  const pics = new Set(bankRows(more).map(([pic]) => pic));
  return DE_PICTURE_WORDS.filter(([w, pic]) => /[äöüß]/.test(w) && pics.has(pic));
}

/**
 * The words of a tier in a language, as { word, pic } (pic: the bank's picture id, or null for an
 * older word, which is only ever shown written). 4-5: the short words children build in Letters
 * (BUILD_WORDS t2, three or four letters, pictures that cannot be read as another word); 6-7 every
 * picture word that fits; 8-10 the picture words and the older words (older.js) by length. `more`
 * (release flag woordzoeker-meer): the bank's BANK_MORE and BUILD_MORE too (4-5: 60 words or more instead of 38).
 */
export function wordPool(tier, lang, more = false, accents = false) {
  const T = TIERS[tier];
  const acc = hasAccents(lang, accents);
  const fits = (w) => w.length >= T.minLen && w.length <= T.maxLen && w.length <= T.size && usable(w, lang, accents);
  // [word, pic]; German with woorden-de-2 also the pictures whose word has an umlaut or ß (from 6-7 on: 4-5's
  // words are the build list, plain letters for the youngest)
  const bank = lang === 'fr' ? FR_PICTURE_WORDS : acc ? [...wordsOf(lang, more), ...accentWordsDe(more)] : wordsOf(lang, more);
  const picOf = new Map(bank.map(([w, p]) => [w, p]));
  let out;
  // French 4-5: the build words without an accent (plain letters for the youngest, and none in the filler)
  if (tier === 't1') out = (lang === 'fr' ? FR_BUILD.t2.filter((w) => /^[a-z]+$/.test(w)) : buildWords(lang, 't2', more)).map((w) => ({ word: w, pic: picOf.get(w) }));
  else out = bank.map(([w, p]) => ({ word: w, pic: p }));
  if (T.clue === 'word') {
    const known = new Set(out.map((x) => x.word));
    for (const w of lang === 'fr' ? FR_WRITTEN : olderWordsOf(lang)) if (!known.has(w)) out.push({ word: w, pic: null });
    if (acc && lang === 'de') for (const w of Object.values(OLDER_DE_ACCENT)) if (!known.has(w)) out.push({ word: w, pic: null });
  }
  return out.filter((x) => fits(x.word) && (T.clue === 'word' || x.pic));
}

const inGrid = (n, r, c) => r >= 0 && c >= 0 && r < n && c < n;

/** The cells of a word laid from (r, c) in direction `dir`, or null if it runs off the grid. */
export function cellsOf(n, r, c, dir, len) {
  const [dr, dc] = DIRS[dir];
  const out = [];
  for (let k = 0; k < len; k++) {
    const rr = r + dr * k;
    const cc = c + dc * k;
    if (!inGrid(n, rr, cc)) return null;
    out.push([rr, cc]);
  }
  return out;
}

/** The straight line from cell a to cell b (across, down or exactly diagonal), or null. */
export function lineCells(a, b) {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const len = Math.max(Math.abs(dr), Math.abs(dc)) + 1;
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  return Array.from({ length: len }, (_, k) => [a[0] + sr * k, a[1] + sc * k]);
}

/**
 * Where a drag or a keyboard pick from `a` to `b` lands: the nearest straight line (the end snapped
 * onto the closest of the eight directions, kept inside the grid). Returns [a, end].
 */
export function snapLine(n, a, b) {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  if (!dr && !dc) return [a, a];
  const ang = Math.atan2(dr, dc);
  const step = Math.round(ang / (Math.PI / 4));
  const sr = Math.round(Math.sin((step * Math.PI) / 4));
  const sc = Math.round(Math.cos((step * Math.PI) / 4));
  let len = Math.max(Math.abs(dr), Math.abs(dc));
  if (sr && sc) len = Math.round((Math.abs(dr) + Math.abs(dc)) / 2);
  let end = [a[0] + sr * len, a[1] + sc * len];
  while (len > 0 && !inGrid(n, end[0], end[1])) {
    len -= 1;
    end = [a[0] + sr * len, a[1] + sc * len];
  }
  return [a, end];
}

/** Every straight run of letters in the grid: each row, column and diagonal, both ways. */
function lines(grid) {
  const n = grid.length;
  const out = [];
  const walk = (r, c, dr, dc) => {
    const cells = [];
    while (inGrid(n, r, c)) {
      cells.push([r, c]);
      r += dr;
      c += dc;
    }
    if (cells.length) {
      out.push(cells);
      out.push(cells.slice().reverse());
    }
  };
  for (let k = 0; k < n; k++) {
    walk(k, 0, 0, 1);
    walk(0, k, 1, 0);
  }
  for (let k = 0; k < n; k++) {
    walk(0, k, 1, 1);
    if (k) walk(k, 0, 1, 1);
    walk(0, k, 1, -1);
    if (k) walk(k, n - 1, 1, -1);
  }
  return out;
}

/** Every place a word can be read in the grid (any direction), as lists of cells. */
export function findAll(grid, word) {
  const out = [];
  for (const line of lines(grid)) {
    const s = line.map(([r, c]) => grid[r][c]).join('');
    for (let i = s.indexOf(word); i >= 0; i = s.indexOf(word, i + 1)) out.push(line.slice(i, i + word.length));
  }
  return out;
}

const sameCells = (a, b) => a.length === b.length && a.every(([r, c], k) => r === b[k][0] && c === b[k][1]);

/** What is wrong with a puzzle (an empty list for a good one). The generator keeps only those. */
export function problems(p) {
  const out = [];
  const T = TIERS[p.tier];
  const { dirs, fresh } = dirsFor(p.tier, p.round ?? null);
  const n = p.grid.length;
  if (n !== T.size || p.grid.some((row) => row.length !== n)) out.push('the grid is not its size');
  const abc = gridLetters(p.lang, p.accents);
  if (p.grid.some((row) => row.some((ch) => !abc.includes(ch)))) out.push('a cell without one letter of its language');
  if (p.words.length !== T.count) out.push(`${p.words.length} words, not ${T.count}`);
  const words = p.words.map((w) => w.word);
  if (new Set(words).size !== words.length) out.push('a word twice');
  for (const w of p.words) {
    if (!usable(w.word, p.lang, p.accents)) out.push(`${w.word}: not a word to hide`);
    if (!dirs.includes(w.dir)) out.push(`${w.word}: direction ${w.dir} is not for ${T.age}${p.round ? ` puzzle ${p.round}` : ''}`);
    const want = cellsOf(n, w.cells[0][0], w.cells[0][1], w.dir, w.word.length);
    if (!want || !sameCells(want, w.cells)) out.push(`${w.word}: its cells are not a line in ${w.dir}`);
    if (w.cells.map(([r, c]) => p.grid[r]?.[c]).join('') !== w.word) out.push(`${w.word}: not spelled in its cells`);
    const found = findAll(p.grid, w.word);
    if (found.length !== 1) out.push(`${w.word}: can be read ${found.length} times`);
    if (T.clue !== 'word' && !w.pic) out.push(`${w.word}: no picture`);
  }
  for (let a = 0; a < words.length; a++) {
    for (let b = 0; b < words.length; b++) if (a !== b && (words[b].includes(words[a]) || reverse(words[b]).includes(words[a]))) out.push(`${words[a]} is inside ${words[b]}`);
  }
  if (!T.overlap) {
    const seen = new Set();
    for (const w of p.words) for (const [r, c] of w.cells) {
      if (seen.has(`${r},${c}`)) out.push(`${w.word}: shares a cell (not at ${T.age})`);
      seen.add(`${r},${c}`);
    }
  }
  // nothing blocked can be read anywhere, except inside a placed word read its own way
  const inside = (cells) => p.words.some((w) => {
    const i = w.cells.findIndex(([r, c]) => r === cells[0][0] && c === cells[0][1]);
    return i >= 0 && i + cells.length <= w.cells.length && cells.every(([r, c], k) => w.cells[i + k][0] === r && w.cells[i + k][1] === c);
  });
  for (const line of lines(p.grid)) {
    const s = line.map(([r, c]) => p.grid[r][c]).join('');
    for (const [i, len] of blockedAt(s, p.lang)) {
      const cells = line.slice(i, i + len);
      if (!inside(cells) || holdsBlocked(s.slice(i, i + len))) out.push(`"${s.slice(i, i + len)}" can be read in "${s}"`);
    }
  }
  // the puzzle's newest direction is in it (down at 4-5 and 6-7, diagonal in 4-5's hardest and at
  // 8-10, backwards at the top)
  if (!p.words.some((w) => fresh.includes(w.dir))) out.push(`no word ${fresh.join(' or ')} at ${T.age}`);
  if (p.tier === 't1') {
    // gentle: always a word across, and in the hardest puzzles one diagonal word, never more
    if (!p.words.some((w) => w.dir === 'E')) out.push('no word across at 4-5');
    const diag = p.words.filter((w) => w.dir === 'SE').length;
    if (diag > 1) out.push(`${diag} diagonal words at 4-5 (one at most)`);
    const starts = new Set(p.words.map((w) => `${w.cells[0][0]},${w.cells[0][1]}`));
    const firsts = new Set(words.map((w) => w[0]));
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (firsts.has(p.grid[r][c]) && !starts.has(`${r},${c}`) && !inWord(p, r, c)) out.push(`filler ${p.grid[r][c]} is a first letter`);
  }
  return out;
}

const inWord = (p, r, c) => p.words.some((w) => w.cells.some(([rr, cc]) => rr === r && cc === c));

// Filler letters: everyday letters of the language, weighted a little like real text (no q, x or y
// in Dutch, no q, x or z in English, no q, x, y, j or v in German), so the grid looks like words without forming them.
const FILL = {
  nl: 'aaaabbcddeeeeeffgghhiiijkkllmmnnnooopprrrsssttttuuvwz',
  en: 'aaaabbccddeeeeeffgghhiiijkllmmnnnooopprrrsssttttuuvwy',
  de: 'aaaabbcddeeeeeeffgghhhiiiikllmmnnnnooprrrsssstttuuuwz', // no q, x, y, j or v
  fr: 'aaaabccddeeeeeeffggiiiijllmmnnnoooprrrrsssstttuuuuv', // no h, k, q, w, x, y or z
};
// German with woorden-de-2, from 6-7 on: an ä, ö and ü now and then, so the umlaut of a word (KÄSE) is not the
// one in the grid; never at 4-5, whose words have none
const FILL_ACCENTS = { de: `${FILL.de}äöü`, fr: `${FILL.fr}ééèàçê` };

/**
 * The direction to try for the k-th word laid: the puzzle's newest direction first (so every puzzle
 * has it), at 4-5 then one across, and after that any but a second diagonal at 4-5.
 */
function dirPicker(tier, dirs, fresh) {
  return (k, r) => {
    let from = dirs;
    if (k === 0) from = fresh;
    else if (tier === 't1') from = k === 1 ? ['E'] : dirs.filter((d) => d !== 'SE');
    return from[Math.floor(r() * from.length)];
  };
}

/**
 * The pool in the order to try its words: a shuffle of it, or with `avoid` (words shown lately,
 * oldest first) the fresh words shuffled first and the lately shown ones last, the newest at the very
 * end (Kleurenkermis's `dealOrder`, #251), so a puzzle takes a word just seen only when nothing else fits.
 */
function dealOrder(r, pool, avoid) {
  if (!avoid.length) return shuffle(r, pool);
  const at = new Map(avoid.map((w, k) => [w, k])); // each word at its latest place
  const fresh = pool.filter((x) => !at.has(x.word));
  const seen = pool.filter((x) => at.has(x.word)).sort((a, b) => at.get(a.word) - at.get(b.word));
  return [...shuffle(r, fresh), ...seen];
}

function place(r, T, pickDir, pool, avoid = []) {
  const n = T.size;
  const grid = Array.from({ length: n }, () => Array(n).fill(''));
  const words = [];
  for (const cand of dealOrder(r, pool, avoid)) {
    if (words.length >= T.count) break;
    const w = cand.word;
    if (words.some((x) => x.word.includes(w) || w.includes(x.word) || reverse(x.word).includes(w) || w.includes(reverse(x.word)))) continue;
    let spot = null;
    for (let tries = 0; tries < 60 && !spot; tries++) {
      const dir = pickDir(words.length, r);
      // a start from which the word fits (so diagonals are as likely as the rest)
      const [dr, dc] = DIRS[dir];
      const span = (d) => (d > 0 ? [0, n - w.length] : d < 0 ? [w.length - 1, n - 1] : [0, n - 1]);
      const [r0, r1] = span(dr);
      const [c0, c1] = span(dc);
      const rr = r0 + Math.floor(r() * (r1 - r0 + 1));
      const cc = c0 + Math.floor(r() * (c1 - c0 + 1));
      const cells = cellsOf(n, rr, cc, dir, w.length);
      if (!cells) continue;
      if (cells.every(([a, b], k) => grid[a][b] === '' || (T.overlap && grid[a][b] === w[k]))) spot = { dir, cells };
    }
    if (!spot) continue;
    spot.cells.forEach(([a, b], k) => (grid[a][b] = w[k]));
    words.push({ word: w, pic: cand.pic, dir: spot.dir, cells: spot.cells });
  }
  return words.length === T.count ? { grid, words } : null;
}

/**
 * A puzzle for a tier in a language from a seed: { tier, lang, seed, round, grid (rows of letters),
 * words ([{ word, pic, dir, cells }], in the order shown) }. `round` is the menu puzzle's number (its
 * directions, `dirsFor`), or null for a random puzzle. `avoid`: words shown lately (oldest first),
 * taken only when nothing else fits (empty: exactly the puzzle of before). Always one with no
 * problems: placing and filling are tried again (from the same seed, so the same puzzle every time)
 * until it is right.
 */
export function makePuzzle({ tier, lang, seed, round = null, avoid = [], more = false, accents = false }) {
  const T = TIERS[tier];
  if (!T) throw new Error(`unknown tier ${tier}`);
  const L = LANGS.includes(lang) ? lang : 'nl';
  const R = round == null ? null : Number(round);
  const { dirs, fresh } = dirsFor(tier, R);
  const pickDir = dirPicker(tier, dirs, fresh);
  const r = rng(seed);
  const acc = hasAccents(L, accents);
  const pool = wordPool(tier, L, more, acc);
  for (let attempt = 0; attempt < 400; attempt++) {
    const laid = place(r, T, pickDir, pool, avoid);
    if (!laid) continue;
    const firsts = new Set(laid.words.map((w) => w.word[0]));
    const letters = [...(acc && tier !== 't1' ? FILL_ACCENTS[L] : FILL[L])].filter((ch) => tier !== 't1' || !firsts.has(ch));
    for (let fill = 0; fill < 30; fill++) {
      const grid = laid.grid.map((row) => row.map((ch) => ch || letters[Math.floor(r() * letters.length)]));
      // shown in reading order: top to bottom, then left to right
      const words = laid.words.slice().sort((a, b) => a.cells[0][0] - b.cells[0][0] || a.cells[0][1] - b.cells[0][1]);
      const p = { tier, lang: L, seed, round: R, grid, words, ...(acc ? { accents: true } : {}) };
      if (!problems(p).length) return p;
    }
  }
  throw new Error(`no puzzle for ${tier} ${L} ${seed}`);
}

/** The seed of a menu round: the same puzzle for that round and language every time. */
export const roundSeed = (id, lang) => hashSeed(`woordzoeker:${id}:${lang}`);

const menuCache = new Map();
const deepFreeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
};
/**
 * A menu puzzle: its round's seed, and none of the words of the puzzles before it in its age (Mark,
 * 8 Dec 2026: "2x dezelfde woordzoeker 2x achter elkaar op age 4-5": 4-5's 38 words gave puzzles
 * 1 and 2 two of their three pictures in common). Puzzle 1 is the puzzle of before; the six of an
 * age share no word (tested), so "Volgende" always brings other pictures. The same every time.
 */
export function menuPuzzle(tier, round, lang, more = false, accents = false) {
  const R = Number(round);
  const acc = hasAccents(lang, accents);
  const key = `${tier}-${R}:${lang}${more ? ':more' : ''}${acc ? ':accents' : ''}`;
  if (!menuCache.has(key)) {
    const avoid = [];
    for (let k = 1; k < R; k++) avoid.push(...menuPuzzle(tier, k, lang, more, acc).words.map((w) => w.word));
    // frozen: one shared puzzle per round, never changed by whoever shows it
    menuCache.set(key, deepFreeze(makePuzzle({ tier, lang, seed: roundSeed(`${tier}-${R}`, lang), round: R, avoid, more, accents: acc })));
  }
  return menuCache.get(key);
}

/**
 * The words shown lately in this session for random puzzles of an age (oldest first), with the
 * puzzle just made added: a shuffled bag, every word once before one comes back. Kept at most the
 * pool less two puzzles' worth, so the next puzzle always has fresh words to choose from.
 */
export function rememberWords(tier, lang, recent, words, more = false, accents = false) {
  const keep = Math.max(0, wordPool(tier, lang, more, accents).length - 2 * TIERS[tier].count);
  const out = [...recent.filter((w) => !words.includes(w)), ...words];
  return out.slice(Math.max(0, out.length - keep));
}

/**
 * What a selection from cell a to cell b finds: the index of the word lying exactly there (from
 * its first letter to its last, or the other way round) that is not found yet, or -1.
 */
export function judge(p, found, a, b) {
  for (let k = 0; k < p.words.length; k++) {
    if (found.includes(k)) continue;
    const cs = p.words[k].cells;
    const first = cs[0];
    const last = cs[cs.length - 1];
    const is = (x, y) => x[0] === y[0] && x[1] === y[1];
    if ((is(a, first) && is(b, last)) || (is(a, last) && is(b, first))) return k;
  }
  return -1;
}

/**
 * The next help for a puzzle: the first word not found yet, at step 1 (its first letter glows) or
 * step 2 (the whole word glows). `asked` is { word, step } of the help shown last, or null.
 */
export function nextHint(p, found, asked) {
  const k = p.words.findIndex((_, i) => !found.includes(i));
  if (k < 0) return null;
  const step = asked && asked.word === k ? Math.min(2, asked.step + 1) : 1;
  return { word: k, step, cells: step === 1 ? [p.words[k].cells[0]] : p.words[k].cells };
}
