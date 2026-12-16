// Zweedse puzzel (Picture Crossword; Mark, 4 Dec 2026: "zweedse kruiswoordpuzzels werken ook
// misschien?", then "latere leeftijden mag wel met woorden, maar passend voor de leeftijdscategorie").
// A small crossword whose clue cells hold a picture (or, from 8 on, sometimes a short sentence) with
// an arrow: the word runs from the next cell to the right (→) or down (↓). The child types the
// letters on big keys or the device keyboard. Pure: no DOM. Tested in tests/zweeds.test.js and
// tests/zweeds.solvable.test.js.
//
// A puzzle is made from a seed (`makePuzzle`) and is only kept when `problems` finds nothing:
//   - every word has its own clue cell right before its first letter (left of an across word, above
//     a down word), never on a letter and never shared;
//   - every run of two or more letters across or down in the grid is exactly one of the words (no
//     word continues into another by accident), and the words hang together through crossings,
//     each crossing on a shared letter;
//   - every letter of every word is on that word's keys (4-7: the puzzle's letters and a few more;
//     8-10: fourteen keys per word), so the puzzle can always be typed to the end.
// Tiers are harder by the number and length of the words and by the clue, never by time. A word
// turns green when it is right; Help marks the letters that are not right yet, or gives the next
// letter, so a child is never stuck. Stars count only the help asked.
import { wordsOf, buildWords, LONG_WORDS } from '../letters/bank.js';
import { OLDER_WORDS } from '../letters/older.js';
// German (the release flag woorden-de-2): the words from our own lexicon, the clues written for it
import { DE_PICTURE_WORDS, DE_BUILD, DE_LONG, DE_CROSS } from '../letters/words-de.js';
import { LEXICON_DE, BLOCKLIST_DE, pictureWordOf } from '../letters/lexicon-de.js';
import { BLOCKLIST } from '../letters/bank.js';
import { CLUES_DE } from './clues-de.js';
// French (the release flag woorden-fr): the words from our own French lexicon, the clues written for it
import { FR_PICTURE_WORDS, FR_BUILD, FR_LONG, FR_CROSS } from '../letters/words-fr.js';
import { LEXICON_FR, BLOCKLIST_FR, pictureWordOf as pictureWordOfFr } from '../letters/lexicon-fr.js';
import { CLUES_FR } from './clues-fr.js';
import { alphabetFor, ALPHABET as PLAIN } from '../letters/words.js';
import { siblings, spellableIn } from '../letters/alphabet.js';

export const TIERS = Object.freeze({
  // 4-5: two three-letter words that share a letter, pictures only, the letters needed and two more
  t1: Object.freeze({ age: '4-5', count: 2, minLen: 3, maxLen: 3, maxW: 5, maxH: 5, keys: 'few', decoys: 2, text: false }),
  // 6-7: three or four short picture words, the letters needed and four more
  t2: Object.freeze({ age: '6-7', count: 4, minLen: 3, maxLen: 5, maxW: 7, maxH: 7, keys: 'few', decoys: 4, text: false }),
  // 8-10: five longer words, pictures and short sentences; fourteen keys per word (its letters and
  // more), so the grid keeps its room on a small phone (the device keyboard takes every letter)
  t3: Object.freeze({ age: '8-10', count: 5, minLen: 4, maxLen: 7, maxW: 8, maxH: 8, keys: 'word', decoys: 14, text: true }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const ROUNDS_PER_TIER = 6;
export const LANGS = Object.freeze(['nl', 'en']);
/** The languages a puzzle is made in: German only reaches the game with the release flag woorden-de-2 (games.js hiddenForLang). */
export const PUZZLE_LANGS = Object.freeze([...LANGS, 'de', 'fr']);
/**
 * German's tiers: the same, but 4-5 lays two words of three or four letters (German has few three-letter
 * nouns with a picture: Hut, Ast, Bus, Tor), still in a grid of 5 by 5.
 */
export const TIERS_DE = Object.freeze({ ...TIERS, t1: Object.freeze({ ...TIERS.t1, maxLen: 4 }) });
/**
 * French's tiers: 4-5 lays two words of three to five letters in a grid of 6 by 6 (French's words where every
 * letter is heard but a final e: sac, bol, lune, jupe, tarte).
 */
export const TIERS_FR = Object.freeze({ ...TIERS, t1: Object.freeze({ ...TIERS.t1, maxLen: 5, maxW: 6, maxH: 6 }) });
/** The tier's rules in a language. */
export const tierOf = (tier, lang) => (lang === 'de' ? TIERS_DE : lang === 'fr' ? TIERS_FR : TIERS)[tier];
export const ALPHABET = Object.freeze('abcdefghijklmnopqrstuvwxyz'.split(''));

/** Stars by the help asked (never time, never a letter typed wrong). */
export const starsFor = (hints) => (hints === 0 ? 3 : hints <= 2 ? 2 : 1);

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

/** The older words (8-10) that have a written clue: their ids (`zweeds.clue.<id>` in strings.js). */
export const CLUE_IDS = Object.freeze(OLDER_WORDS.map(([id]) => id));

/**
 * Older words never asked in the crossword: their clue fits another word of the same length that a
 * child would rightly try first (Dutch "tractor" and "trekker").
 */
export const CROSSWORD_SKIP = Object.freeze(['tractor']);

/**
 * The words of a tier in a language, as { word, pic, clue } (pic: the bank's picture id; clue: the id
 * of a written clue, for an older word). A picture is the only clue here (no word under it), so only
 * the bank's pictures that plainly show one word: the build lists (BUILD_WORDS: no door in a tree
 * stump, no haystack) and the long words found by the picture alone (LONG_WORDS). 4-5 the
 * three-letter words children build first in Letters (t1); 6-7 those of 3-5 letters; 8-10 those of
 * 4-7 letters and the older words with a written clue. a-z only, no lange ij. `more` (release flag
 * zweeds-meer): the build lists with the bank's BUILD_MORE, so 4-5 has 39 or 40 words instead of 12 or 14.
 */
export function wordPool(tier, lang, more = false) {
  if (lang === 'de') return wordPoolDe(tier);
  if (lang === 'fr') return wordPoolFr(tier);
  const T = TIERS[tier];
  const ok = (w) => /^[a-z]+$/.test(w) && !w.includes('ij') && w.length >= T.minLen && w.length <= T.maxLen;
  const picOf = new Map(wordsOf(lang, more).map(([w, p]) => [w, p]));
  const plain = tier === 't1' ? buildWords(lang, 't1', more) : [...new Set([...buildWords(lang, 't2', more), ...LONG_WORDS[lang]])];
  const out = plain.map((w) => ({ word: w, pic: picOf.get(w), clue: null }));
  if (T.text) {
    const known = new Set(out.map((x) => x.word));
    for (const [id, nl, en] of OLDER_WORDS) {
      const w = lang === 'en' ? en : nl;
      if (!known.has(w) && !CROSSWORD_SKIP.includes(id)) out.push({ word: w, pic: null, clue: id });
    }
  }
  return out.filter((x) => ok(x.word) && (x.pic || x.clue));
}

/**
 * Lexicon words never asked in the German crossword: their clue fits another word of the same length a
 * child would rightly try first.
 */
export const CROSSWORD_SKIP_DE = Object.freeze(['wagen', 'henne']);

/**
 * German's words (woorden-de-2), as wordPool: 4-5 and 6-7 the picture words to build (words-de.js
 * DE_BUILD), 6-7 and 8-10 also the long picture words (DE_LONG, DE_CROSS), 8-10 also every word of the lexicon with
 * 4-7 letters a-z (no ä, ö, ü or ß: the keys are a-z) and its written clue (clues-de.js, `text`).
 */
function wordPoolDe(tier) {
  const T = TIERS_DE[tier];
  // German's own letters (ä, ö, ü, ß too: Käse, Löwe, Fuß; alphabet.js), the keys have them
  const ok = (w) => spellableIn('de', w) && w.length >= T.minLen && w.length <= T.maxLen;
  const picOf = new Map(DE_PICTURE_WORDS.map(([w, p]) => [w, p]));
  const plain = tier === 't1' ? DE_BUILD.t1 : [...new Set([...DE_BUILD.t2, ...DE_LONG, ...DE_CROSS])];
  const out = plain.map((w) => ({ word: w, pic: picOf.get(w), clue: null }));
  if (T.text) {
    const known = new Set([...out.map((x) => x.word), ...picOf.keys()]);
    const blocked = new Set([...BLOCKLIST, ...BLOCKLIST_DE]);
    for (const row of LEXICON_DE) {
      const w = row[0].toLowerCase();
      // a word whose picture is in the pool already (Trauben) never comes again as a written clue (Traube)
      if (known.has(w) || (row[6] && known.has(pictureWordOf(row))) || blocked.has(w) || CROSSWORD_SKIP_DE.includes(w) || !CLUES_DE[row[0]]) continue;
      known.add(w);
      out.push({ word: w, pic: null, clue: null, text: CLUES_DE[row[0]] });
    }
  }
  return out.filter((x) => ok(x.word) && (x.pic || x.text));
}

/**
 * French's words (woorden-fr), as wordPoolDe: 4-5 the picture words to build (words-fr.js FR_BUILD.t1), 6-7
 * also the long picture words (FR_LONG, FR_CROSS), 8-10 also every single word of the lexicon with 4-7 of
 * French's letters (accents too: école, fusée; never œ, a space or a hyphen) and its written clue (clues-fr.js).
 */
function wordPoolFr(tier) {
  const T = TIERS_FR[tier];
  const ok = (w) => spellableIn('fr', w) && w.length >= T.minLen && w.length <= T.maxLen;
  const picOf = new Map(FR_PICTURE_WORDS.map(([w, p]) => [w, p]));
  const plain = tier === 't1' ? FR_BUILD.t1 : [...new Set([...FR_BUILD.t2, ...FR_LONG, ...FR_CROSS])];
  const out = plain.map((w) => ({ word: w, pic: picOf.get(w), clue: null }));
  if (T.text) {
    const known = new Set([...out.map((x) => x.word), ...picOf.keys()]);
    const blocked = new Set([...BLOCKLIST, ...BLOCKLIST_FR]);
    for (const row of LEXICON_FR) {
      const w = row[0];
      // a word whose picture is in the pool already (cerises) never comes again as a written clue (cerise)
      if (known.has(w) || (row[6] && known.has(pictureWordOfFr(row))) || blocked.has(w) || !CLUES_FR[w]) continue;
      known.add(w);
      out.push({ word: w, pic: null, clue: null, text: CLUES_FR[w] });
    }
  }
  return out.filter((x) => ok(x.word) && (x.pic || x.text));
}

const STEP = { A: [0, 1], D: [1, 0] };
const key = (r, c) => `${r},${c}`;

/** The cells of a word starting at (r, c) in direction 'A' (across) or 'D' (down), and its clue cell. */
export function layWord(r, c, dir, len) {
  const [dr, dc] = STEP[dir];
  const cells = Array.from({ length: len }, (_, k) => [r + dr * k, c + dc * k]);
  return { cells, clue: [r - dr, c - dc] };
}

// ---------- laying the words on a scratch board ----------

const SCRATCH = 24;

function canLay(board, clues, word, r, c, dir) {
  const [dr, dc] = STEP[dir];
  const { cells, clue } = layWord(r, c, dir, word.length);
  const inb = (rr, cc) => rr >= 0 && cc >= 0 && rr < SCRATCH && cc < SCRATCH;
  if (!inb(clue[0], clue[1]) || board.has(key(...clue)) || clues.has(key(...clue))) return null;
  const after = [r + dr * word.length, c + dc * word.length];
  if (board.has(key(...after))) return null;
  let crossings = 0;
  for (let k = 0; k < cells.length; k++) {
    const [rr, cc] = cells[k];
    if (!inb(rr, cc) || clues.has(key(rr, cc))) return null;
    const have = board.get(key(rr, cc));
    if (have) {
      if (have.ch !== word[k] || have.dirs.includes(dir)) return null;
      crossings += 1;
    } else {
      // a new letter never touches another letter at its sides (that would make a word by accident)
      const side = dir === 'A' ? [[rr - 1, cc], [rr + 1, cc]] : [[rr, cc - 1], [rr, cc + 1]];
      if (side.some(([a, b]) => board.has(key(a, b)))) return null;
    }
  }
  return { cells, clue, crossings };
}

function bounds(board, clues) {
  let r0 = Infinity, c0 = Infinity, r1 = -Infinity, c1 = -Infinity;
  for (const k of [...board.keys(), ...clues.keys()]) {
    const [r, c] = k.split(',').map(Number);
    r0 = Math.min(r0, r); c0 = Math.min(c0, c);
    r1 = Math.max(r1, r); c1 = Math.max(c1, c);
  }
  return { r0, c0, w: c1 - c0 + 1, h: r1 - r0 + 1 };
}

/**
 * The pool in the order to try its words: a shuffle of it, or with `avoid` (words shown lately, oldest
 * first) the others shuffled first and those last, the newest at the very end (Woordzoeker's
 * `dealOrder`), so a puzzle takes a word just seen only when nothing else fits.
 */
function dealOrder(r, pool, avoid) {
  if (!avoid.length) return shuffle(r, pool);
  const at = new Map(avoid.map((w, k) => [w, k]));
  const fresh = pool.filter((x) => !at.has(x.word));
  const seen = pool.filter((x) => at.has(x.word)).sort((a, b) => at.get(a.word) - at.get(b.word));
  return [...shuffle(r, fresh), ...seen];
}

function lay(r, T, pool, avoid = []) {
  const board = new Map(); // "r,c" -> { ch, dirs }
  const clues = new Map(); // "r,c" -> word index
  const words = [];
  const put = (cand, spot, dir) => {
    spot.cells.forEach(([a, b], k) => {
      const have = board.get(key(a, b));
      if (have) have.dirs.push(dir);
      else board.set(key(a, b), { ch: cand.word[k], dirs: [dir] });
    });
    clues.set(key(...spot.clue), words.length);
    words.push({ ...cand, dir, cells: spot.cells, clueAt: spot.clue });
  };
  const list = dealOrder(r, pool, avoid);
  const first = list[0];
  const dir0 = r() < 0.5 ? 'A' : 'D';
  const mid = Math.floor(SCRATCH / 2);
  put(first, layWord(mid, mid, dir0, first.word.length), dir0);
  for (const cand of list.slice(1)) {
    if (words.length >= T.count) break;
    if (words.some((w) => w.word === cand.word)) continue;
    const spots = [];
    for (const w of words) {
      const dir = w.dir === 'A' ? 'D' : 'A';
      w.cells.forEach(([a, b], i) => {
        for (let k = 0; k < cand.word.length; k++) {
          if (cand.word[k] !== w.word[i]) continue;
          const [dr, dc] = STEP[dir];
          const spot = canLay(board, clues, cand.word, a - dr * k, b - dc * k, dir);
          if (!spot) continue;
          // try it: the whole stays within the age's grid
          const tb = new Map(clues);
          tb.set(key(...spot.clue), -1);
          const tboard = new Map(board);
          spot.cells.forEach(([x, y]) => tboard.set(key(x, y), { ch: '?', dirs: [] }));
          const bb = bounds(tboard, tb);
          if (bb.w <= T.maxW && bb.h <= T.maxH) spots.push({ spot, dir, area: bb.w * bb.h });
        }
      });
    }
    if (!spots.length) continue;
    spots.sort((x, y) => x.area - y.area);
    const pick = spots[Math.floor(r() * Math.min(3, spots.length))];
    put(cand, pick.spot, pick.dir);
  }
  if (words.length !== T.count) return null;
  const bb = bounds(board, clues);
  const shift = ([a, b]) => [a - bb.r0, b - bb.c0];
  return {
    w: bb.w,
    h: bb.h,
    words: words.map((w) => ({ word: w.word, pic: w.pic || null, clue: w.clue || null, ...(w.text ? { text: w.text } : {}), dir: w.dir, cells: w.cells.map(shift), clueAt: shift(w.clueAt) })),
  };
}

/** The letters of a puzzle as rows ('' for a cell without a letter). */
export function solutionGrid(p) {
  const g = Array.from({ length: p.h }, () => Array(p.w).fill(''));
  for (const w of p.words) w.cells.forEach(([r, c], k) => (g[r][c] = w.word[k]));
  return g;
}

/** Every run of two or more letters across and down, as lists of cells. */
function runs(g) {
  const out = [];
  const h = g.length;
  const w = g[0].length;
  for (const dir of ['A', 'D']) {
    const outer = dir === 'A' ? h : w;
    const inner = dir === 'A' ? w : h;
    for (let i = 0; i < outer; i++) {
      let run = [];
      for (let j = 0; j <= inner; j++) {
        const [r, c] = dir === 'A' ? [i, j] : [j, i];
        if (j < inner && g[r][c]) run.push([r, c]);
        else {
          if (run.length >= 2) out.push({ dir, cells: run });
          run = [];
        }
      }
    }
  }
  return out;
}

const same = (a, b) => a.length === b.length && a.every(([r, c], k) => r === b[k][0] && c === b[k][1]);

/** What is wrong with a puzzle (an empty list for a good one). The generator keeps only those. */
export function problems(p) {
  const out = [];
  const T = tierOf(p.tier, p.lang);
  if (p.words.length !== T.count) out.push(`${p.words.length} words, not ${T.count}`);
  if (p.w > T.maxW || p.h > T.maxH) out.push(`the grid is ${p.w}x${p.h}`);
  if (new Set(p.words.map((w) => w.word)).size !== p.words.length) out.push('a word twice');
  const inb = ([r, c]) => r >= 0 && c >= 0 && r < p.h && c < p.w;
  const g = solutionGrid(p);
  const clueCells = new Set();
  for (const w of p.words) {
    if (!spellableIn(p.lang, w.word) || w.word.includes('ij')) out.push(`${w.word}: not the language's letters`);
    if (w.word.length < T.minLen || w.word.length > T.maxLen) out.push(`${w.word}: length`);
    if (!w.pic && !w.clue && !w.text) out.push(`${w.word}: no clue`);
    if ((w.clue || w.text) && !T.text) out.push(`${w.word}: a written clue at ${T.age}`);
    const want = layWord(w.cells[0][0], w.cells[0][1], w.dir, w.word.length);
    if (!same(want.cells, w.cells)) out.push(`${w.word}: its cells are not a line ${w.dir}`);
    if (!same([want.clue], [w.clueAt])) out.push(`${w.word}: its clue is not right before it`);
    if (!inb(w.clueAt) || !w.cells.every(inb)) out.push(`${w.word}: off the grid`);
    if (g[w.clueAt[0]]?.[w.clueAt[1]]) out.push(`${w.word}: its clue sits on a letter`);
    if (clueCells.has(key(...w.clueAt))) out.push(`${w.word}: shares its clue cell`);
    clueCells.add(key(...w.clueAt));
    w.cells.forEach(([r, c], k) => {
      if (g[r]?.[c] !== w.word[k]) out.push(`${w.word}: crosses a different letter at ${r},${c}`);
    });
  }
  if (!Array.isArray(p.keys) || p.keys.length !== p.words.length) out.push('no keys for every word');
  p.words.forEach((w, i) => {
    const keys = p.keys?.[i] || [];
    for (const ch of w.word) if (!keys.includes(ch)) out.push(`${w.word}: ${ch} is not on its keys`);
    if (new Set(keys).size !== keys.length) out.push(`${w.word}: a key twice`);
    if (keys.some((ch) => !alphabetFor(p.lang).includes(ch))) out.push(`${w.word}: a key that is no letter`);
    // 4-7: never an accented letter next to its plain one when only one of them is needed (Käse: no a key)
    if (T.keys === 'few') for (const ch of keys) if (!p.words.some((v) => v.word.includes(ch)) && siblings(p.lang, ch).some((x) => p.words.some((v) => v.word.includes(x)))) out.push(`${w.word}: ${ch} next to its accented or plain sibling`);
  });
  const found = runs(g);
  for (const run of found) {
    if (!p.words.some((w) => w.dir === run.dir && same(w.cells, run.cells))) out.push(`a run of letters ${run.dir} at ${run.cells[0]} is no word`);
  }
  if (found.length !== p.words.length) out.push(`${found.length} runs for ${p.words.length} words`);
  // the words hang together through crossings
  const seen = new Set([0]);
  for (let grow = true; grow; ) {
    grow = false;
    p.words.forEach((w, i) => {
      if (seen.has(i)) return;
      const touches = [...seen].some((j) => p.words[j].cells.some(([a, b]) => w.cells.some(([x, y]) => a === x && b === y)));
      if (touches) {
        seen.add(i);
        grow = true;
      }
    });
  }
  if (seen.size !== p.words.length) out.push('the words do not hang together');
  return out;
}

/**
 * The keys of every word, in alphabet order: 4-7 one set for the whole puzzle (its letters and a
 * few more); 8-10 a set per word, its letters filled up to fourteen. In a language with accented letters
 * (alphabet.js) the keys are its own: the needed accented letters, each right after its plain one; the
 * extra keys are plain letters, at 4-7 never the plain or accented sibling of a needed letter (Käse: no a),
 * at 8-10 also those siblings (Käse: a next to ä, the spelling to tell apart).
 */
function keysFor(r, T, words, lang = 'nl') {
  const abc = alphabetFor(lang);
  const spare = (need) => {
    if (abc === PLAIN) return PLAIN.filter((ch) => !need.has(ch) && !'qxy'.includes(ch)); // Dutch and English exactly as before
    const sib = new Set([...need].flatMap((ch) => siblings(lang, ch)));
    return abc.filter((ch) => !need.has(ch) && !'qxy'.includes(ch) && (T.keys === 'few' ? PLAIN.includes(ch) && !sib.has(ch) : PLAIN.includes(ch) || sib.has(ch)));
  };
  const fillUp = (need, n) => {
    const more = shuffle(r, spare(need)).slice(0, Math.max(0, n));
    return abc.filter((ch) => need.has(ch) || more.includes(ch));
  };
  if (T.keys === 'word') {
    return words.map((w) => {
      const need = new Set(w.word);
      return fillUp(need, T.decoys - need.size);
    });
  }
  const all = fillUp(new Set(words.flatMap((w) => [...w.word])), T.decoys);
  return words.map(() => all);
}

/**
 * A puzzle for a tier in a language from a seed: { tier, lang, seed, w, h, words ([{ word, pic, clue,
 * dir, cells, clueAt }]), keys (per word, the letters on the big keys) }. Always one with no problems: laying is tried again (from the same
 * seed, so the same puzzle every time) until it is right.
 */
export function makePuzzle({ tier, lang, seed, more = false, avoid = [] }) {
  const L = PUZZLE_LANGS.includes(lang) ? lang : 'nl';
  const T = tierOf(tier, L);
  if (!T) throw new Error(`unknown tier ${tier}`);
  const r = rng(seed);
  const pool = wordPool(tier, L, more);
  for (let attempt = 0; attempt < 500; attempt++) {
    const laid = lay(r, T, pool, avoid);
    if (!laid) continue;
    // in reading order: by clue cell, top to bottom, then left to right
    laid.words.sort((a, b) => a.clueAt[0] - b.clueAt[0] || a.clueAt[1] - b.clueAt[1]);
    const p = { tier, lang: L, seed, ...laid, keys: keysFor(r, T, laid.words, L) };
    // German (woorden-de-2): its big 8-10 pool can still lay a word of the puzzle just played in a tight spot, so
    // a puzzle with one is tried again (the newest words of `avoid`); Dutch and English exactly as before
    if ((L === 'de' || L === 'fr') && avoid.length && p.words.some((w) => avoid.slice(-T.count).includes(w.word))) continue;
    if (!problems(p).length) return p;
  }
  throw new Error(`no puzzle for ${tier} ${L} ${seed}`);
}

/** A seed for a round and language (`j` tries another one). */
export const roundSeed = (id, lang, j = 0) => hashSeed(`zweeds:${id}:${lang}${j ? `#${j}` : ''}`);

const menuCache = new Map();
/**
 * The seed of a menu round: the same puzzle for that round and language every time, and never the
 * same words as an earlier round of that age (the first of up to 40 seeds that reuses the fewest of
 * the earlier rounds' words, so the six minis of 4-5 show as many words as they can).
 */
export function menuSeed(id, lang, more = false) {
  const k = `${id}:${lang}${more ? ':more' : ''}`;
  if (menuCache.has(k)) return menuCache.get(k);
  const [tier, r] = id.split('-');
  const used = new Map();
  const pairs = new Set();
  for (let n = 1; n < Number(r); n++) {
    const p = makePuzzle({ tier, lang, seed: menuSeed(`${tier}-${n}`, lang, more), more });
    for (const w of p.words) used.set(w.word, (used.get(w.word) || 0) + 1);
    pairs.add(p.words.map((w) => w.word).sort().join(' '));
  }
  let best = null;
  for (let j = 0; j < 40; j++) {
    const seed = roundSeed(id, lang, j);
    const p = makePuzzle({ tier, lang, seed, more });
    if (pairs.has(p.words.map((w) => w.word).sort().join(' '))) continue;
    const score = p.words.reduce((s, w) => s + (used.get(w.word) || 0) ** 2, 0);
    if (!best || score < best.score) best = { seed, score };
    if (score === 0) break;
  }
  menuCache.set(k, best.seed);
  return best.seed;
}

/**
 * The words shown lately in this session for fresh and random puzzles of an age (oldest first), with
 * the puzzle just made added (zweeds-meer): a shuffled bag, every word once before one comes back,
 * kept at most the pool less two puzzles' worth, so the next puzzle always has fresh words to take.
 */
export function rememberWords(tier, lang, recent, words, more = false) {
  const keep = Math.max(0, wordPool(tier, lang, more).length - 2 * tierOf(tier, lang).count);
  const out = [...recent.filter((w) => !words.includes(w)), ...words];
  return out.slice(Math.max(0, out.length - keep));
}

/** The word to start on: the first one across (read left to right first), else the first. */
export const firstWord = (p) => Math.max(0, p.words.findIndex((w) => w.dir === 'A'));

// ---------- playing: the letters typed, pure ----------

/** An empty fill: one '' per letter cell, by "r,c". */
export function emptyFill(p) {
  const f = {};
  for (const w of p.words) for (const [r, c] of w.cells) f[key(r, c)] = '';
  return f;
}

/** Is word i typed right? */
export const wordRight = (p, fill, i) => p.words[i].cells.every(([r, c], k) => fill[key(r, c)] === p.words[i].word[k]);
/** Is every word right? */
export const allRight = (p, fill) => p.words.every((_, i) => wordRight(p, fill, i));

/** The words through a cell (one, or two at a crossing), by index. */
export const wordsAt = (p, r, c) => p.words.map((w, i) => (w.cells.some(([a, b]) => a === r && b === c) ? i : -1)).filter((i) => i >= 0);

/**
 * Typing `ch` into word i at position k: the new fill and where the cursor goes next (the next
 * cell of the word that is not right yet, else the next cell, else it stays). A cell given by Help
 * keeps its letter.
 */
export function typeLetter(p, fill, given, i, k, ch) {
  const w = p.words[i];
  const [r, c] = w.cells[k];
  const out = { ...fill };
  if (!given.has(key(r, c))) out[key(r, c)] = ch;
  let next = k;
  for (let j = k + 1; j < w.cells.length; j++) {
    if (!given.has(key(...w.cells[j]))) {
      next = j;
      break;
    }
  }
  return { fill: out, next };
}

/** Wiping in word i at k: the letter there, or (if empty) the one before it; never a given one. */
export function wipeLetter(p, fill, given, i, k) {
  const w = p.words[i];
  const out = { ...fill };
  let at = k;
  if (!out[key(...w.cells[at])] || given.has(key(...w.cells[at]))) {
    for (at = k - 1; at >= 0 && given.has(key(...w.cells[at])); at--);
    if (at < 0) return { fill: out, at: k };
  }
  if (!given.has(key(...w.cells[at]))) out[key(...w.cells[at])] = '';
  return { fill: out, at };
}

/**
 * Help for word i, always a step forward: the letters typed that are not right yet and not marked
 * yet (to mark softly, orange); when every wrong letter is marked already, the first of them is put
 * right (given); with no wrong letter, the next empty square's letter is given. Returns { kind:
 * 'marks', cells } or { kind: 'give', cell, ch }, or null when the word is right already.
 */
export function helpFor(p, fill, i, marked = new Set()) {
  if (wordRight(p, fill, i)) return null;
  const w = p.words[i];
  const off = w.cells.filter(([r, c], k) => fill[key(r, c)] && fill[key(r, c)] !== w.word[k]);
  const fresh = off.filter(([r, c]) => !marked.has(key(r, c)));
  if (fresh.length) return { kind: 'marks', cells: fresh };
  const k = off.length ? w.cells.findIndex(([r, c]) => r === off[0][0] && c === off[0][1]) : w.cells.findIndex(([r, c], j) => fill[key(r, c)] !== w.word[j]);
  return { kind: 'give', cell: w.cells[k], ch: w.word[k] };
}

/** The first word not right yet after word i (round the grid), or -1 when all are right. */
export function nextOpen(p, fill, i) {
  for (let d = 1; d <= p.words.length; d++) {
    const j = (i + d) % p.words.length;
    if (!wordRight(p, fill, j)) return j;
  }
  return -1;
}

export { key as cellKey };
