// Verhaalreis as a picture book (Mark's mail of 28 Dec 2026, 09:30: "pages with per page some story and a question.
// What time is it in the picture, how many x. Spell y or seek z"; release flag 'reis-boek'; docs/plans/
// verhaalreis-boek-2026-12.md). Pure: the books, their pages and the questions about each page's picture, seeded.
// Each page is a painted background (web/games/reis/boek/<img>.webp, generated with agy, prompts in tools/reis-boek-prompts.txt)
// with everything a question is about drawn over it in code (boek-ui.js): the things to count, the clock, the hidden
// wolf, the coins. The scene's coordinates are 1000 by 750.
import { randomTime, answerOptions, sameFace } from '../klok/time.js';
import { rng, nearOptions } from './rules.js';

export const BOOK_IDS = Object.freeze(['geitjes', 'bonen']);
export const BOOK_TIERS = Object.freeze(['t1', 't2', 't3']);
/** Languages with words to spell (the word games' rule): elsewhere a spelling page asks its `alt` question. */
export const SPELL_LANGS = Object.freeze(['nl', 'en']);
/** Coins drawn in the pictures (plain discs with their value: never a real coin's design). */
export const COINS = Object.freeze([1, 2, 5]);

const area = (x, y, w, h) => Object.freeze([x, y, w, h]);
const spot = (id, x, y, w, h) => Object.freeze({ id, box: Object.freeze([x, y, w, h]) });
/** Count `thing`s (min..max) laid out in `box`. */
const tel = (thing, min, max, box) => ({ kind: 'tel', thing, min, max, box });
/** Two kinds of things, each counted, together: a sum from the picture. */
const som = (things, a, b, box) => ({ kind: 'som', things, a, b, box });
/** `thing`s in rows (rows x cols): a multiplication from the picture. */
const rijen = (thing, rows, cols, box) => ({ kind: 'rijen', thing, rows, cols, box });
/** The clock drawn at (x, y, r): Klok kijken's tier ('t1' whole hours, 't2' half, 't4' five minutes). */
const klok = (tier, x, y, r) => ({ kind: 'klok', tier, at: Object.freeze([x, y, r]) });
/** Find `who` hidden at one of the `spots` (tap it in the picture, or its named button). */
const zoek = (who, spots) => ({ kind: 'zoek', who, spots });
/** Which of the `spots` is the highest (fixed in the picture: the answer `answer`). */
const hoogst = (spots, ans) => ({ kind: 'hoogst', spots, answer: ans });
/** The first letter of `word` (a key reis.boek.word.<word>), three letters to choose from. */
const letter = (word, alt) => ({ kind: 'letter', word, alt });
/** Spell `word` with letter tiles (its letters and two more). */
const spel = (word, alt) => ({ kind: 'spel', word, alt });
/** Coins in `box` (values from `coins`, `n` of them): how many euro together. */
const geld = (coins, min, max, box) => ({ kind: 'geld', coins, min, max, box });
/** A ruler along `box` with ticks of `step` metres: how high is Punt (at tick k of min..max). */
const meten = (step, min, max, box) => ({ kind: 'meten', step, min, max, box });
const page = (img, q, extra = {}) => Object.freeze({ img, q: Object.freeze(q), ...extra });

// ---------- De wolf en de zeven geitjes (Grimm, public domain; our gentle retelling) ----------
const GRASS = area(250, 440, 710, 290);
const GEITJES = Object.freeze([
  page('g-meadow', { t1: tel('geitje', 3, 7, GRASS), t2: som(['geitje', 'kip'], [3, 7], [2, 5], GRASS), t3: rijen('kip', [2, 3], [3, 6], GRASS) }, { cast: ['moeder@130,650'] }),
  page('g-room', { t1: klok('t1', 0, 0, 0), t2: klok('t2', 0, 0, 0), t3: klok('t4', 0, 0, 0) }, { clock: true, cast: ['moeder@470,640'] }),
  page('g-path', { t1: letter('mand', tel('vogel', 2, 5, area(80, 40, 840, 170))), t2: spel('mand', tel('vogel', 3, 8, area(80, 40, 840, 170))), t3: spel('markt', tel('vogel', 4, 10, area(80, 40, 840, 170))) }, { cast: ['moeder@520,640'] }),
  page('g-door', { t1: zoek('wolf', 3), t2: zoek('wolf', 4), t3: zoek('wolf', 4) }),
  page('g-window', { t1: tel('bloem', 2, 6, area(330, 440, 430, 90)), t2: tel('bloem', 6, 10, area(330, 420, 430, 110)), t3: rijen('bloem', [2, 2], [3, 6], area(330, 390, 430, 140)) }, { cast: ['poot@250,505'] }),
  page('g-kitchen', { t1: letter('deur', tel('ei', 2, 4, area(520, 355, 440, 60))), t2: spel('meel', tel('ei', 3, 6, area(520, 355, 440, 60))), t3: spel('wolf', tel('ei', 3, 6, area(520, 355, 440, 60))) }, { cast: ['wolf@180,640'] }),
  page('g-room', { t1: tel('geitje', 1, 4, area(160, 590, 460, 140)), t2: tel('geitje', 4, 7, area(160, 590, 560, 150)), t3: zoek('geitje', 5) }, { cast: ['wolf@930,720'] }),
  page('g-room', { t1: klok('t1', 0, 0, 0), t2: klok('t2', 0, 0, 0), t3: klok('t4', 0, 0, 0) }, { clock: true, peek: true }),
  page('g-tree', { t1: tel('vogel', 2, 6, area(150, 100, 420, 280)), t2: tel('appel', 5, 12, area(140, 120, 440, 300)), t3: rijen('appel', [2, 4], [3, 6], area(140, 120, 440, 300)) }, { cast: ['wolfslaap@470,650'] }),
  page('g-home', { t1: tel('munt', 2, 6, area(300, 560, 400, 140)), t2: geld([1, 2], 3, 6, area(300, 560, 400, 140)), t3: geld([1, 2, 5], 4, 7, area(250, 560, 500, 140)) }, { cast: ['moeder@180,640'] }),
  page('g-home', { t1: tel('geitje', 7, 7, area(250, 560, 650, 160)), t2: som(['geitje', 'kip'], [7, 7], [2, 6], area(200, 540, 750, 180)), t3: klok('t4', 0, 0, 0) }, { clock: 'small', cast: ['moeder@140,640', 'wolfweg@960,420'] }),
]);

// ---------- Punt en de bonenstaak (the English folk tale, Jack and the Beanstalk, with Punt) ----------
const BONEN = Object.freeze([
  page('b-garden', { t1: tel('vogel', 2, 6, area(300, 40, 640, 140)), t2: geld([1, 2], 2, 5, area(195, 330, 130, 200)), t3: geld([1, 2, 5], 3, 5, area(195, 330, 130, 200)) }, { cast: ['punt@470,720', 'koe@760,640'] }),
  page('b-market', { t1: tel('boon', 3, 6, area(330, 470, 360, 60)), t2: som(['boon', 'boon'], [2, 6], [2, 6], area(300, 450, 420, 80)), t3: rijen('boon', [2, 3], [3, 6], area(310, 420, 400, 110)) }, { cast: ['punt@140,700', 'koe@860,690'] }),
  page('b-window', { t1: letter('boon', tel('boon', 2, 5, area(300, 570, 560, 100))), t2: spel('boon', tel('boon', 3, 8, area(300, 570, 560, 100))), t3: spel('bonen', tel('boon', 4, 9, area(300, 570, 560, 100))) }),
  page('b-night', { t1: klok('t1', 0, 0, 0), t2: klok('t2', 0, 0, 0), t3: klok('t4', 0, 0, 0) }, { clock: true }),
  page('b-morning', { t1: hoogst(3, 'staak'), t2: tel('vogel', 5, 10, area(80, 40, 840, 170)), t3: rijen('vogel', [2, 3], [3, 6], area(80, 40, 840, 170)) }, { cast: ['punt@450,720'] }),
  page('b-climb', { t1: meten(1, 2, 6, area(900, 50, 40, 640)), t2: meten(2, 2, 6, area(900, 50, 40, 640)), t3: meten(5, 3, 9, area(900, 50, 40, 640)) }),
  page('b-clouds', { t1: zoek('kip', 3), t2: zoek('kip', 4), t3: zoek('kip', 4) }),
  page('b-hall', { t1: tel('munt', 3, 7, area(200, 470, 480, 110)), t2: geld([1, 2], 4, 7, area(200, 470, 480, 110)), t3: geld([1, 2, 5], 5, 8, area(200, 470, 480, 110)) }, { cast: ['punt@880,720'] }),
  page('b-henroom', { t1: tel('ei', 2, 6, area(500, 420, 460, 80)), t2: som(['ei', 'ei'], [2, 4], [2, 4], area(500, 400, 460, 110)), t3: rijen('ei', [2, 2], [3, 6], area(500, 380, 460, 130)) }, { cast: ['kip@280,690'] }),
  page('b-giantroom', { t1: klok('t1', 0, 0, 0), t2: klok('t2', 0, 0, 0), t3: klok('t4', 0, 0, 0) }, { clock: true, cast: ['reusslaap@-30,455'] }),
  page('b-waydown', { t1: letter('reus', tel('vogel', 2, 5, area(80, 40, 840, 170))), t2: spel('reus', tel('vogel', 3, 8, area(80, 40, 840, 170))), t3: spel('kasteel', tel('vogel', 4, 10, area(80, 40, 840, 170))) }, { cast: ['punt@500,470', 'reus@113,0'] }),
  page('b-home', { t1: tel('ei', 1, 3, area(240, 440, 520, 80)), t2: som(['ei', 'munt'], [1, 3], [3, 6], area(240, 430, 560, 100)), t3: geld([1, 2, 5], 5, 7, area(240, 430, 560, 100)) }, { cast: ['punt@130,730'] }),
]);

export const BOOKS = Object.freeze({ geitjes: GEITJES, bonen: BONEN });
export const PAGE_COUNT = Object.freeze({ geitjes: GEITJES.length, bonen: BONEN.length });

/** Where each background's clock is (x, y, r) and its hiding places (for seek and find), measured on the pictures. */
export const SCENES = Object.freeze({
  'g-door': Object.freeze({ spots: Object.freeze([spot('ton', 220, 440, 150, 250), spot('struik', 630, 470, 190, 220), spot('boom', 20, 250, 150, 450), spot('muur', 840, 350, 160, 330)]) }),
  // a small painted clock gets a big one beside it (`zoom`, with a line to it), so the hands can be read on a phone
  'g-room': Object.freeze({ clock: Object.freeze([906, 278, 36]), zoom: Object.freeze([700, 230, 105]), spots: Object.freeze([spot('bed', 600, 560, 270, 100), spot('tafel', 300, 500, 180, 120), spot('kast', 160, 430, 170, 150), spot('gordijn', 370, 190, 90, 250), spot('deur', 30, 170, 120, 480)]) }),
  'g-home': Object.freeze({ clock: Object.freeze([600, 300, 44]), zoom: Object.freeze([250, 240, 100]) }),
  'b-night': Object.freeze({ clock: Object.freeze([545, 160, 52]), zoom: Object.freeze([270, 230, 110]) }),
  'b-giantroom': Object.freeze({ clock: Object.freeze([262, 292, 118]) }),
  'b-clouds': Object.freeze({ spots: Object.freeze([spot('wolkstruik', 40, 380, 170, 150), spot('wolk', 60, 110, 230, 110), spot('toren', 820, 160, 130, 220), spot('poort', 690, 400, 130, 140)]) }),
  'b-morning': Object.freeze({ spots: Object.freeze([spot('huis', 40, 360, 300, 320), spot('appelboom', 340, 220, 150, 330), spot('staak', 560, 20, 300, 700)]) }),
});

const between = (rand, [lo, hi]) => lo + Math.floor(rand() * (hi - lo + 1));
const shuffle = (a, rand) => {
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
};

/** Positions for `n` things inside `box` (x, y, w, h), as an even grid with a little seeded jitter; never overlapping. */
export function layout(n, box, rand) {
  const [x, y, w, h] = box;
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  const rows = Math.ceil(n / cols);
  const cw = w / cols;
  const ch = h / rows;
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    out.push([Math.round(x + cw * (c + 0.5) + (rand() - 0.5) * cw * 0.1), Math.round(y + ch * (r + 0.5) + (rand() - 0.5) * ch * 0.1)]);
  }
  return out;
}
/** How big (in scene units) `n` things laid out in `box` can be drawn: their cell, a little overlap allowed, at most 150. */
export function thingSize(n, box, cols = null) {
  const [, , w, h] = box;
  const c = cols ?? Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  const r = Math.ceil(n / c);
  return Math.round(Math.min((w / c) * 0.88, (h / r) * 1.1, 150));
}
/** Positions for rows x cols things inside `box`, in straight rows (a multiplication to see). */
export function gridLayout(rows, cols, box) {
  const [x, y, w, h] = box;
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push([Math.round(x + (w / cols) * (c + 0.5)), Math.round(y + (h / rows) * (r + 0.5))]);
  return out;
}

/**
 * The question of one page for age `tier` in language `lang`, seeded: { kind, answer, options, ... and what the picture
 * must show (`things`: [{ thing, at }], `time`, `hide`) }. `scene` is the background's measurements (SCENES).
 */
export function pageQuestion(pg, tier, lang, rand, scene = {}) {
  const q = pg.q[tier];
  // spelling only where the words are plain a-z (SPELL_LANGS); elsewhere the page's other question (`alt`)
  if ((q.kind === 'letter' || q.kind === 'spel') && !SPELL_LANGS.includes(lang)) return { ...question(q.alt, rand, scene), alt: true };
  return question(q, rand, scene);
}
function question(q, rand, scene) {
  if (q.kind === 'tel') {
    const n = between(rand, [q.min, q.max]);
    return { kind: 'tel', thing: q.thing, answer: n, options: nearOptions(n, 3, rand, 1, Math.max(q.max + 2, n + 2)), things: layout(n, q.box, rand).map((at) => ({ thing: q.thing, at })), size: thingSize(n, q.box) };
  }
  if (q.kind === 'som') {
    const a = between(rand, q.a);
    const b = between(rand, q.b);
    const pos = shuffle(layout(a + b, q.box, rand), rand);
    const things = pos.map((at, i) => ({ thing: i < a ? q.things[0] : q.things[1], at }));
    return { kind: 'som', things: q.things, vars: { a, b }, answer: a + b, options: nearOptions(a + b, 3, rand, 1, a + b + 4), drawn: things, size: thingSize(a + b, q.box) };
  }
  if (q.kind === 'rijen') {
    const r = between(rand, q.rows);
    const c = between(rand, q.cols);
    return { kind: 'rijen', thing: q.thing, vars: { r, c }, answer: r * c, options: nearOptions(r * c, 3, rand, 1, r * c + 10), drawn: gridLayout(r, c, q.box).map((at) => ({ thing: q.thing, at })), size: thingSize(r * c, q.box, c) };
  }
  if (q.kind === 'klok') {
    const t = randomTime(q.tier, rand);
    const wrong = answerOptions(t, q.tier, rand, 'nl').map((o) => o.t).filter((x) => !sameFace(x, t));
    return { kind: 'klok', time: t, answer: t, options: shuffle([t, ...shuffle(wrong, rand).slice(0, 2)], rand), at: scene.clock || q.at, zoom: scene.zoom || null };
  }
  if (q.kind === 'zoek') {
    const spots = (scene.spots || []).slice(0, q.spots);
    const hide = spots[Math.floor(rand() * spots.length)]?.id;
    return { kind: 'zoek', who: q.who, answer: hide, options: spots.map((s) => s.id), spots };
  }
  if (q.kind === 'hoogst') {
    const spots = (scene.spots || []).slice(0, q.spots);
    return { kind: 'hoogst', answer: q.answer, options: shuffle(spots.map((s) => s.id), rand), spots };
  }
  if (q.kind === 'letter') return { kind: 'letter', word: q.word, answer: null, options: null }; // filled by the UI with the word in `lang`
  if (q.kind === 'spel') return { kind: 'spel', word: q.word, answer: null, options: null };
  if (q.kind === 'geld') {
    const n = between(rand, [q.min, q.max]);
    const coins = Array.from({ length: n }, () => q.coins[Math.floor(rand() * q.coins.length)]);
    const sum = coins.reduce((s, v) => s + v, 0);
    return { kind: 'geld', answer: sum, options: nearOptions(sum, 3, rand, 1, sum + 6), drawn: layout(n, q.box, rand).map((at, i) => ({ thing: `munt${coins[i]}`, at })), size: thingSize(n, q.box) };
  }
  if (q.kind === 'meten') {
    const k = between(rand, [q.min, q.max]);
    return { kind: 'meten', step: q.step, ticks: q.max + 1, at: k, answer: k * q.step, options: stepOptions(k, q.step, q.max, rand), box: q.box };
  }
  throw new Error(`reis boek: unknown question ${q.kind}`);
}
/** Three choices on the ruler's own steps: the right one and its neighbours. */
function stepOptions(k, step, max, rand) {
  const ks = [k, k + 1, k - 1, k + 2].filter((x) => x >= 1 && x <= max + 1);
  return shuffle([k, ...ks.filter((x) => x !== k).slice(0, 2)].map((x) => x * step), rand);
}

/** A letter question or a spelling, now that the word in the reader's language is known (upper case, a-z only). */
export function wordQuestion(q, word, rand) {
  const w = word.toUpperCase();
  if (q.kind === 'letter') {
    const others = shuffle('ABDEGKLMNOPRSTW'.split('').filter((c) => c !== w[0]), rand).slice(0, 2);
    return { ...q, text: w, answer: w[0], options: shuffle([w[0], ...others], rand) };
  }
  const extra = shuffle('ABDEGKLMNOPRSTW'.split('').filter((c) => !w.includes(c)), rand).slice(0, 2);
  return { ...q, text: w, answer: w, tiles: shuffle([...w.split(''), ...extra], rand) };
}

/** A spelling under way: the letters laid so far (`done`), a tile tapped. Returns { done, result: 'ok'|'again'|'word' }. */
export function spellTap(word, done, letterTapped) {
  const next = word[done.length];
  if (letterTapped !== next) return { done, result: 'again' };
  const d = done + letterTapped;
  return { done: d, result: d === word ? 'word' : 'ok' };
}

/** The whole book for one reading: every page's question, seeded (the same seed, the same book). */
export function makeBook({ book, tier, seed, lang = 'nl', scenes = SCENES }) {
  // every page its own random stream: a language change mid-book leaves the other pages as they were
  return BOOKS[book].map((pg, i) => pageQuestion(pg, tier, lang, rng(seed + 7919 * (i + 1)), scenes[pg.img] || {}));
}

export { rng };
