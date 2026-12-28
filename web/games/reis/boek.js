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
export const COINS = Object.freeze([1, 2]); // the euro coins a child knows; a 5 is a note, never a coin

const area = (x, y, w, h) => Object.freeze([x, y, w, h]);
/** A place to look: its box (the button) and where the one who hides looks out: over the top edge at (px, py)
 *  ('top', by default the middle of the box's top), past its left or right edge, sitting under it ('under': the
 *  feet on px, py) or inside it, its door open ('in': px, py the foot of the opening). `puff`: the edge is a cloud
 *  without an outline, so a little outlined cloud is drawn in front of the one who hides. */
const spot = (id, x, y, w, h, peek = null, puff = false) => {
  const pk = peek || [x + w / 2, y, 'top'];
  // the button is the place and the face that looks out of it: a tap on the one who hides is a tap on the place
  const face =
    pk[2] === 'top' ? [pk[0] - 100, pk[1] - 95, 200, 100] : pk[2] === 'right' ? [pk[0], pk[1] - 75, 75, 150] : pk[2] === 'left' ? [pk[0] - 75, pk[1] - 75, 75, 150] : [pk[0] - 50, pk[1] - 100, 100, 100]; // 'under' (sitting on px, py) and 'in' (px, py the middle of the opening's foot)
  const x0 = Math.max(0, Math.min(x, face[0]));
  const y0 = Math.max(0, Math.min(y, face[1]));
  const x1 = Math.min(1000, Math.max(x + w, face[0] + face[2]));
  const y1 = Math.min(750, Math.max(y + h, face[1] + face[3]));
  return Object.freeze({ id, box: Object.freeze([x0, y0, x1 - x0, y1 - y0]), peek: Object.freeze(pk), puff });
};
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
 * `pile` (the things lie on each other: coins in a jar), `hide` (the counted kids are hiding: they look out of the picture's hiding places instead of standing in a row),
 * `castBy` (who is there besides, per age: the story's own people when that age counts something else). A question
 * may carry a `key` of its own: the words of another page (the oldest count mother's coins on the last page).
 */
const page = (img, q, extra = {}) => Object.freeze({ img, q: Object.freeze(q), ...extra });
// `key`: the number of the page's words (reis.boek.<book>.p<key>): since the round of 28 Dec 2026 a book has fewer
// pages than it has words for ("een paar pagina's": each page stronger); the words of the pages left out stay in
// strings-boek.js and in the voice packs, so a page can come back without a new recording.

// ---------- De wolf en de zeven geitjes (Grimm, public domain; our gentle retelling) ----------
const GRASS = area(300, 545, 660, 190);
const GEITJES = Object.freeze([
  page('g-meadow', { t1: tel('geitje', 3, 7, GRASS), t2: som(['geitje', 'kip'], [3, 7], [2, 5], GRASS), t3: rijen('kip', [2, 3], [3, 6], GRASS) }, { key: 1, cast: ['moeder@150,705'], castBy: { t3: ['geitje0@300,532', 'geitje1@395,532', 'geitje2@490,532', 'geitje3@585,532', 'geitje4@680,532', 'geitje5@775,532', 'geitje6@870,532'] } }),
  page('g-room', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 2, clock: true, cast: ['moeder@330,725'] }),
  page('g-door', { t1: zoek('wolf', 3), t2: zoek('wolf', 4), t3: zoek('wolf', 4) }, { key: 4 }),
  page('g-window', { t1: tel('bloem', 2, 6, area(255, 385, 500, 110)), t2: tel('bloem', 5, 8, area(250, 330, 510, 165)), t3: rijen('bloem', [2, 2], [3, 5], area(250, 330, 510, 165)) }, { key: 5, floor: 512, cast: ['wolfraam@118,748'] }),
  page('g-kitchen', { t1: letter('deur', tel('ei', 2, 4, area(545, 395, 330, 60))), t2: spel('meel', tel('ei', 3, 6, area(545, 395, 330, 60))), t3: spel('wolf', tel('ei', 3, 6, area(545, 395, 330, 60))) }, { key: 6, floor: 472, cast: ['wolfmeel@250,705'] }),
  page('g-room', { t1: tel('geitje', 1, 4, area(170, 610, 460, 130)), t2: tel('geitje', 3, 5, area(170, 610, 460, 130)), t3: zoek('geitje', 5) }, { key: 7, hide: true, cast: ['wolf@905,745'] }),
  page('g-room', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 8, clock: true, peek: true }),
  page('g-home', { t1: tel('geitje', 7, 7, area(300, 575, 640, 150)), t2: som(['geitje', 'kip'], [7, 7], [2, 6], area(250, 560, 730, 170)), t3: { ...geld([1, 2], 5, 8, area(330, 620, 420, 100)), key: 10 } }, { key: 11, cast: ['moeder@140,705', 'wolfweg@930,565'], castBy: { t3: ['geitje0@300,600', 'geitje1@395,575', 'geitje2@490,600', 'geitje3@585,575', 'geitje4@680,600', 'geitje5@775,575', 'geitje6@860,610'] } }),
]);

// ---------- Punt en de bonenstaak (the English folk tale, Jack and the Beanstalk, with Punt) ----------
const JAR = area(198, 440, 124, 100);
const MARKET = area(315, 470, 370, 112);
const SOIL = area(360, 585, 440, 90);
const CLOTH = area(215, 468, 590, 84);
const BONEN = Object.freeze([
  page('b-garden', { t1: tel('vogel', 2, 6, area(300, 30, 640, 150)), t2: geld([1, 2], 2, 4, JAR), t3: geld([1, 2], 3, 4, JAR) }, { key: 1, floor: 548, pile: true, cast: ['punt@520,738', 'koe@715,742'] }),
  page('b-market', { t1: tel('boon', 3, 6, MARKET), t2: som(['boon', 'boon'], [2, 5], [2, 5], MARKET), t3: rijen('boon', [2, 2], [3, 5], MARKET) }, { key: 2, floor: 580, cast: ['punt@150,735', 'koe@855,742'] }),
  page('b-window', { t1: letter('boon', tel('boon', 2, 5, SOIL)), t2: spel('boon', tel('boon', 3, 8, SOIL)), t3: spel('bonen', tel('boon', 4, 9, SOIL)) }, { key: 3, cast: ['punt@150,738', 'moederraam@292,356'] }),
  page('b-morning', { t1: hoogst(3, 'staak'), t2: tel('vogel', 5, 10, area(50, 30, 480, 210)), t3: rijen('vogel', [2, 2], [3, 5], area(50, 30, 480, 210)) }, { key: 5, cast: ['punt@430,742'] }),
  page('b-climb', { t1: meten(1, 2, 6, area(900, 50, 40, 640)), t2: meten(2, 2, 6, area(900, 50, 40, 640)), t3: meten(5, 3, 9, area(900, 50, 40, 640)) }, { key: 6 }),
  page('b-clouds', { t1: zoek('kip', 3), t2: zoek('kip', 4), t3: zoek('kip', 4) }, { key: 7 }),
  page('b-giantroom', { t1: klok('t1'), t2: klok('t2'), t3: klok('t4') }, { key: 10, clock: true, cast: ['reusslaap@345,655'] }),
  page('b-waydown', { t1: letter('reus', tel('vogel', 2, 5, area(60, 500, 880, 150))), t2: spel('reus', tel('vogel', 3, 8, area(60, 500, 880, 150))), t3: spel('kasteel', tel('vogel', 4, 10, area(60, 500, 880, 150))) }, { key: 11, cast: ['puntklein@505,455', 'reus@790,215'] }),
  page('b-home', { t1: tel('ei', 1, 3, CLOTH), t2: som(['ei', 'munt'], [1, 3], [3, 5], CLOTH), t3: geld([1, 2], 6, 8, CLOTH) }, { key: 12, floor: 560, cast: ['punt@120,738', 'moederpunt@885,742'], castBy: { t3: ['goudei@502,432'] } }),
]);

export const BOOKS = Object.freeze({ geitjes: GEITJES, bonen: BONEN });
export const PAGE_COUNT = Object.freeze({ geitjes: GEITJES.length, bonen: BONEN.length });
/** Who stands on each book's cover and on its last picture (the end page): 'who@x,y' as a page's `cast`. */
export const COVERS = Object.freeze({
  geitjes: Object.freeze({ img: 'g-cover', cast: Object.freeze(['wolfloert@70,640', 'moeder@560,710', 'geitje0@330,700', 'geitje1@760,665', 'geitje2@880,725']) }),
  bonen: Object.freeze({ img: 'b-cover', cast: Object.freeze(['punt@170,738']) }),
});
export const ENDS = Object.freeze({
  geitjes: Object.freeze({ img: 'g-home', cast: Object.freeze(['moeder@150,665', 'geitje0@300,660', 'geitje1@400,610', 'geitje2@500,660', 'geitje3@600,610', 'geitje4@700,660', 'geitje5@800,610', 'geitje6@900,660']) }),
  bonen: Object.freeze({ img: 'b-home', cast: Object.freeze(['punt@120,690', 'moederpunt@905,690', 'goudei@502,432']) }),
});

/**
 * What each background shows, measured on the pictures: its clock ([x, y, r]: the painted blank face; with `rim` there
 * is none painted and the whole clock is drawn; `mini`: a little painted face that shows the same time), its hiding places.
 */
export const SCENES = Object.freeze({
  'g-door': Object.freeze({ spots: Object.freeze([spot('ton', 230, 462, 150, 230), spot('struik', 625, 462, 190, 200), spot('boom', 30, 150, 150, 560, [144, 340, 'right']), spot('muur', 835, 355, 165, 300)]) }),
  'g-room': Object.freeze({
    // a wall clock of its own beside the door (drawn whole); the tall clock's little face shows the same time
    clock: Object.freeze([752, 222, 90]),
    rim: true,
    mini: Object.freeze([905, 280, 33]),
    spots: Object.freeze([spot('bed', 600, 400, 280, 270, [778, 486, 'top']), spot('tafel', 294, 494, 186, 140, [452, 626, 'under']), spot('kast', 160, 432, 175, 160, [245, 576, 'in']), spot('gordijn', 575, 190, 90, 260, [612, 392, 'right']), spot('deur', 30, 190, 120, 460, [142, 368, 'right'])]),
  }),
  'b-giantroom': Object.freeze({ clock: Object.freeze([268, 230, 112]) }),
  'b-clouds': Object.freeze({ spots: Object.freeze([spot('wolkstruik', 0, 430, 145, 200, [72, 436, 'top']), spot('wolk', 80, 160, 180, 110, [165, 172, 'top'], true), spot('toren', 545, 300, 110, 240, [573, 450, 'left']), spot('poort', 690, 470, 120, 120, [746, 566, 'top'], true)]) }),
  'b-morning': Object.freeze({ spots: Object.freeze([spot('huis', 50, 360, 300, 270), spot('appelboom', 350, 300, 165, 330), spot('staak', 550, 10, 290, 700)]) }),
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
 * flowers all stand in the earth at `floor`, the ones at the back on longer stems.
 */
export function placed(pg, q) {
  const list = (q.kind === 'tel' ? q.things : q.drawn) || [];
  if (!list.length) return [];
  const size = q.size || 90;
  const items = list.map((d, i) => ({ thing: d.thing, x: d.at[0], y: d.at[1], i, size }));
  const stands = items.some((it) => footOf(it.thing) > 0); // a bird in the air has no floor
  if (pg.floor && stands && items[0].thing !== 'bloem') {
    const ys = items.map((it) => it.y);
    const flip = Math.min(...ys) + Math.max(...ys);
    for (const it of items) it.y = flip - it.y;
    const low = Math.max(...items.map((it) => it.y + footOf(it.thing) * size));
    for (const it of items) it.y += pg.floor - low;
    // a pile (coins in a jar): the rows lie on each other
    if (pg.pile) for (const it of items) it.y = pg.floor - footOf(it.thing) * size - (pg.floor - footOf(it.thing) * size - it.y) * 0.5;
    // a row behind that is not full lies in the middle, behind the others (never alone at the table's edge)
    const frontY = Math.max(...items.map((it) => it.y));
    const front = items.filter((it) => frontY - it.y < size * 0.4);
    const back = items.filter((it) => frontY - it.y >= size * 0.4);
    if (back.length && back.length < front.length && q.kind !== 'rijen') {
      const mid = (list) => (Math.min(...list.map((it) => it.x)) + Math.max(...list.map((it) => it.x))) / 2;
      const shift = Math.round(mid(front) - mid(back));
      for (const it of back) it.x += shift;
    }
  }
  if (!pg.floor && stands && q.kind !== 'rijen') {
    // on the grass a short row behind stands between the ones in front, never head to foot
    const ys = [...items].sort((a, c) => a.y - c.y);
    const rowOf = new Map();
    let row = 0;
    ys.forEach((it, k) => {
      if (k && it.y - ys[k - 1].y > size * 0.5) row++;
      rowOf.set(it, row);
    });
    const xs = [...new Set(items.filter((it) => rowOf.get(it) === 0).map((it) => it.x))].sort((a, c) => a - c);
    const step = xs.length > 1 ? (xs[xs.length - 1] - xs[0]) / (xs.length - 1) : 0;
    // the last row, if it is a short one, moves half a step: it stays within the row before it
    const last = items.filter((it) => rowOf.get(it) === row);
    if (row > 0 && step && last.length < xs.length) for (const it of last) it.x += Math.round(step / 2);
  }
  if (pg.floor && items[0].thing === 'bloem') {
    // the flowers of a row behind stand between the ones in front, so every stem is seen
    const front = Math.max(...items.map((it) => it.y));
    const xs = [...new Set(items.map((it) => it.x))].sort((a, c) => a - c);
    const step = xs.length > 1 ? xs[1] - xs[0] : size;
    for (const it of items) if (front - it.y > size * 0.3) it.x += Math.round(step / 2); // half a place: its whole stem down to the earth
  }
  for (const it of items) it.y = Math.round(it.y);
  return items.sort((a, b) => a.y - b.y || a.i - b.i);
}
/** On a page where the counted ones hide (`hide`): the `n` hiding places they look out of, seeded by the question. */
export function hiders(q, scene) {
  const n = (q.things || []).length;
  const spots = (scene.spots || []).slice();
  const rand = rng(q.things.reduce((s, d) => s + d.at[0] * 31 + d.at[1], n));
  return shuffle(spots, rand).slice(0, n);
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
  return { ...question(q, rand, scene), ...(q.key ? { key: q.key } : {}) };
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
    return { kind: 'klok', time: t, answer: t, options: shuffle([t, ...shuffle(wrong, rand).slice(0, 2)], rand), at: scene.clock || q.at, rim: !!scene.rim, mini: scene.mini || null };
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
  const qs = BOOKS[book].map((pg, i) => pageQuestion(pg, tier, lang, rng(seed + 7919 * (i + 1)), scenes[pg.img] || {}));
  // the story's time only goes on: where two pages of one book show the same room's clock, the later page is later
  const clocks = qs.map((q, i) => (q.kind === 'klok' ? i : -1)).filter((i) => i >= 0 && BOOKS[book][i].img === BOOKS[book][qs.findIndex((x) => x.kind === 'klok')].img);
  if (clocks.length === 2 && qs[clocks[0]].time > qs[clocks[1]].time) [qs[clocks[0]], qs[clocks[1]]] = [qs[clocks[1]], qs[clocks[0]]];
  return qs;
}

export { rng };
