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
/** A place to look: its box (the button) and where the one who hides looks out: over the top edge at (px, py)
 *  ('top', by default the middle of the box's top), or past its left or right edge. */
const spot = (id, x, y, w, h, peek = null) => Object.freeze({ id, box: Object.freeze([x, y, w, h]), peek: Object.freeze(peek || [x + w / 2, y, 'top']) });
/** Count `thing`s (min..max) laid out in `box`. */
const tel = (thing, min, max, box) => ({ kind: 'tel', thing, min, max, box });
/** Two kinds of things, each counted, together: a sum from the picture. */
const som = (things, a, b, box) => ({ kind: 'som', things, a, b, box });
/** `thing`s in rows (rows x cols): a multiplication from the picture. */
const rijen = (thing, rows, cols, box) => ({ kind: 'rijen', thing, rows, cols, box });
/** The clock of the page's picture (SCENES): Klok kijken's tier ('t1' whole hours, 't2' half, 't4' five minutes). */
const klok = (tier) => ({ kind: 'klok', tier, at: Object.freeze([0, 0, 0]) });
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
/**
 * A page: its picture, its question per age, and what the picture needs to know to draw things where they belong:
 * `cast` (who stands where: 'who@x,y', the point their feet touch), `floor` (the y of the surface the counted things
 * stand on: a table top, the earth of the flower box; the front row stands on it, a row behind a little further back),
 * `slope` (a surface that runs down across the picture: [y per x, the x where `floor` is measured]) and `perch` (the birds sit, in a tree).
 */
const page = (img, q, extra = {}) => Object.freeze({ img, q: Object.freeze(q), ...extra });

// ---------- De wolf en de zeven geitjes (Grimm, public domain; our gentle retelling) ----------
const GRASS = area(300, 545, 660, 190);
const SKY = area(80, 30, 840, 170);
const GEITJES = Object.freeze([
  page('g-meadow', { t1: tel('geitje', 3, 7, GRASS), t2: som(['geitje', 'kip'], [3, 7], [2, 5], GRASS), t3: rijen('kip', [2, 3], [3, 6], GRASS) }, { cast: ['moeder@150,705'] }),
  page('g-room', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { clock: true, cast: ['moeder@330,725'] }),
  page('g-path', { t1: letter('mand', tel('vogel', 2, 5, SKY)), t2: spel('mand', tel('vogel', 3, 8, SKY)), t3: spel('markt', tel('vogel', 4, 10, SKY)) }, { cast: ['moeder@500,700'] }),
  page('g-door', { t1: zoek('wolf', 3), t2: zoek('wolf', 4), t3: zoek('wolf', 4) }),
  page('g-window', { t1: tel('bloem', 2, 6, area(270, 400, 460, 110)), t2: tel('bloem', 6, 10, area(265, 350, 470, 160)), t3: rijen('bloem', [2, 2], [3, 6], area(265, 350, 470, 160)) }, { floor: 522, cast: ['poot@205,480'] }),
  page('g-kitchen', { t1: letter('deur', tel('ei', 2, 4, area(545, 395, 330, 60))), t2: spel('meel', tel('ei', 3, 6, area(545, 395, 330, 60))), t3: spel('wolf', tel('ei', 3, 6, area(545, 395, 330, 60))) }, { floor: 472, cast: ['wolfmeel@250,705'] }),
  page('g-room', { t1: tel('geitje', 1, 4, area(170, 610, 460, 130)), t2: tel('geitje', 4, 7, area(160, 600, 560, 140)), t3: zoek('geitje', 5) }, { cast: ['wolf@900,738'] }),
  page('g-room', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { clock: true, peek: true }),
  page('g-tree', { t1: tel('vogel', 2, 6, area(150, 110, 420, 270)), t2: tel('appel', 5, 12, area(130, 110, 450, 300)), t3: rijen('appel', [2, 4], [3, 6], area(130, 110, 450, 300)) }, { perch: true, cast: ['wolfslaap@545,690'] }),
  page('g-home', { t1: tel('munt', 2, 6, area(330, 590, 420, 120)), t2: geld([1, 2], 3, 6, area(330, 590, 420, 120)), t3: geld([1, 2, 5], 4, 7, area(300, 590, 480, 120)) }, { cast: ['moeder@190,700'] }),
  page('g-home', { t1: tel('geitje', 7, 7, area(300, 575, 640, 150)), t2: som(['geitje', 'kip'], [7, 7], [2, 6], area(250, 560, 730, 170)), t3: klok('t4') }, { clock: 'small', cast: ['moeder@140,705', 'wolfweg@915,520'] }),
]);

// ---------- Punt en de bonenstaak (the English folk tale, Jack and the Beanstalk, with Punt) ----------
const JAR = area(200, 335, 120, 200);
const MARKET = area(315, 470, 370, 112);
const SOIL = area(360, 585, 440, 90);
const GOLD = area(230, 395, 370, 90);
const STRAW = area(520, 490, 370, 100);
const CLOTH = area(220, 450, 580, 84);
const BONEN = Object.freeze([
  page('b-garden', { t1: tel('vogel', 2, 6, area(300, 30, 640, 150)), t2: geld([1, 2], 2, 5, JAR), t3: geld([1, 2, 5], 3, 5, JAR) }, { floor: 545, cast: ['punt@440,735', 'koe@660,738'] }),
  page('b-market', { t1: tel('boon', 3, 6, MARKET), t2: som(['boon', 'boon'], [2, 5], [2, 5], MARKET), t3: rijen('boon', [2, 3], [3, 6], MARKET) }, { floor: 580, cast: ['punt@150,735', 'koe@855,742'] }),
  page('b-window', { t1: letter('boon', tel('boon', 2, 5, SOIL)), t2: spel('boon', tel('boon', 3, 8, SOIL)), t3: spel('bonen', tel('boon', 4, 9, SOIL)) }),
  page('b-night', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { clock: true }),
  page('b-morning', { t1: hoogst(3, 'staak'), t2: tel('vogel', 5, 10, area(50, 30, 480, 210)), t3: rijen('vogel', [2, 3], [3, 6], area(50, 30, 480, 210)) }, { cast: ['punt@440,738'] }),
  page('b-climb', { t1: meten(1, 2, 6, area(900, 50, 40, 640)), t2: meten(2, 2, 6, area(900, 50, 40, 640)), t3: meten(5, 3, 9, area(900, 50, 40, 640)) }),
  page('b-clouds', { t1: zoek('kip', 3), t2: zoek('kip', 4), t3: zoek('kip', 4) }),
  page('b-hall', { t1: tel('munt', 3, 7, GOLD), t2: geld([1, 2], 4, 7, GOLD), t3: geld([1, 2, 5], 5, 8, GOLD) }, { floor: 482, cast: ['punt@880,725'] }),
  page('b-henroom', { t1: tel('ei', 2, 6, STRAW), t2: som(['ei', 'ei'], [2, 4], [2, 4], STRAW), t3: rijen('ei', [2, 2], [3, 6], STRAW) }, { floor: 606, slope: Object.freeze([0.2, 705]), cast: ['kip@280,690'] }),
  page('b-giantroom', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { clock: true, cast: ['reusslaap@330,640'] }),
  page('b-waydown', { t1: letter('reus', tel('vogel', 2, 5, area(60, 300, 880, 150))), t2: spel('reus', tel('vogel', 3, 8, area(60, 300, 880, 150))), t3: spel('kasteel', tel('vogel', 4, 10, area(60, 300, 880, 150))) }, { cast: ['punt@505,665', 'reus@800,170'] }),
  page('b-home', { t1: tel('ei', 1, 3, CLOTH), t2: som(['ei', 'munt'], [1, 3], [3, 6], CLOTH), t3: geld([1, 2, 5], 5, 7, CLOTH) }, { floor: 538, cast: ['punt@120,735'] }),
]);

export const BOOKS = Object.freeze({ geitjes: GEITJES, bonen: BONEN });
export const PAGE_COUNT = Object.freeze({ geitjes: GEITJES.length, bonen: BONEN.length });
/** Who stands on each book's cover and on its last picture (the end page): 'who@x,y' as a page's `cast`. */
export const COVERS = Object.freeze({
  geitjes: Object.freeze({ img: 'g-cover', cast: Object.freeze(['wolfkijkt@166,430', 'moeder@560,700', 'geitje@330,690', 'geitje2@760,655', 'geitje@880,720']) }),
  bonen: Object.freeze({ img: 'b-cover', cast: Object.freeze(['koe@190,738', 'punt@400,738']) }),
});
export const ENDS = Object.freeze({
  geitjes: Object.freeze({ img: 'g-home', cast: Object.freeze(['moeder@150,705', 'geitje@330,640', 'geitje2@450,690', 'geitje@560,640', 'geitje2@670,700', 'geitje@790,650', 'geitje2@890,710', 'geitje@250,725']) }),
  bonen: Object.freeze({ img: 'b-home', cast: Object.freeze(['punt@120,735', 'kip@900,735', 'goudei@505,440']) }),
});

/**
 * What each background shows, measured on the pictures: its clock ([x, y, r]: the painted blank face; with `rim` there
 * is none painted and the whole clock is drawn), a looking glass beside a small clock (`zoom`), its hiding places.
 */
export const SCENES = Object.freeze({
  'g-door': Object.freeze({ spots: Object.freeze([spot('ton', 230, 462, 150, 230), spot('struik', 625, 462, 190, 200), spot('boom', 40, 150, 190, 560, [178, 330, 'right']), spot('muur', 835, 355, 165, 300)]) }),
  // a small painted clock gets a looking glass beside it (`zoom`), so the hands can be read on a phone
  'g-room': Object.freeze({
    clock: Object.freeze([905, 280, 33]),
    zoom: Object.freeze([715, 200, 92]),
    spots: Object.freeze([spot('bed', 600, 400, 280, 270, [735, 402, 'top']), spot('tafel', 420, 490, 180, 140, [430, 590, 'left']), spot('kast', 160, 432, 175, 160), spot('gordijn', 575, 190, 90, 260, [612, 330, 'right']), spot('deur', 30, 190, 120, 460, [142, 400, 'right'])]),
  }),
  'g-home': Object.freeze({ clock: Object.freeze([630, 318, 19]), rim: true, zoom: Object.freeze([285, 365, 95]) }),
  'b-night': Object.freeze({ clock: Object.freeze([538, 162, 44]), zoom: Object.freeze([250, 235, 105]) }),
  'b-giantroom': Object.freeze({ clock: Object.freeze([268, 230, 112]) }),
  'b-clouds': Object.freeze({ spots: Object.freeze([spot('wolkstruik', 0, 425, 125, 190, [55, 428, 'top']), spot('wolk', 30, 118, 220, 110, [135, 120, 'top']), spot('toren', 540, 290, 110, 240, [572, 430, 'left']), spot('poort', 695, 440, 120, 110, [752, 528, 'top'])]) }),
  'b-morning': Object.freeze({ spots: Object.freeze([spot('huis', 50, 340, 290, 340), spot('appelboom', 350, 300, 170, 340), spot('staak', 540, 10, 300, 700)]) }),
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
/** How far below its middle a thing touches the ground, as a part of its size (0: it hangs or flies). */
const FOOT = Object.freeze({ geitje: 0.45, kip: 0.45, bloem: 0.5, ei: 0.42, boon: 0.3, munt: 0.45 });
export const footOf = (thing) => FOOT[thing.startsWith('munt') ? 'munt' : thing] || 0;
/**
 * Where a page's counted things are drawn: [{ thing, x, y (its middle), i, size }], the ones at the back first. On a
 * page with a `floor` the front row is the full one and stands on the floor (a row that is not full lies behind it);
 * flowers all stand in the earth at `floor`, the ones at the back on longer stems; a `slope` follows the surface.
 */
export function placed(pg, q) {
  const list = (q.kind === 'tel' ? q.things : q.drawn) || [];
  if (!list.length) return [];
  const size = q.size || 90;
  const items = list.map((d, i) => ({ thing: d.thing, x: d.at[0], y: d.at[1], i, size }));
  if (pg.floor && items[0].thing !== 'bloem') {
    const ys = items.map((it) => it.y);
    const flip = Math.min(...ys) + Math.max(...ys);
    for (const it of items) it.y = flip - it.y;
    const low = Math.max(...items.map((it) => it.y + footOf(it.thing) * size));
    for (const it of items) it.y += pg.floor - low;
  }
  if (pg.floor && items[0].thing === 'bloem') {
    // the flowers of a row behind stand a little to the side, so every stem is seen
    const front = Math.max(...items.map((it) => it.y));
    for (const it of items) if (front - it.y > size * 0.3) it.x += Math.round(size * 0.2);
  }
  if (pg.slope) for (const it of items) it.y += (it.x - pg.slope[1]) * pg.slope[0];
  for (const it of items) it.y = Math.round(it.y);
  return items.sort((a, b) => a.y - b.y || a.i - b.i);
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
    return { kind: 'klok', time: t, answer: t, options: shuffle([t, ...shuffle(wrong, rand).slice(0, 2)], rand), at: scene.clock || q.at, rim: !!scene.rim, zoom: scene.zoom || null };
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
