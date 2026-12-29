// Verhaalreis's picture books (release flag 'reis-boek'; boek.js has the books and the questions, pure). A book is a
// cover, its pages and an end card. A page is a painted background (boek/<img>.webp) with, drawn over it in code,
// what the page's question is about: the things to count (in rows where they multiply), the clock, the coins, the
// ruler, the characters and the one who hides. The story's lines (#rb-text) and the question (#rb-q) are live and
// Voorlezen's play lines. A right answer turns the page (a calm slide, nothing with reduced motion); a wrong one greys
// that choice and the line gives a gentle hint: the book never goes back. Stars count mistakes only.
import { BOOKS, makeBook, wordQuestion, spellTap, SCENES, BOOK_IDS, COVERS, ENDS, placed, footOf, hiders, PEEK_SIZE, faceTime } from './boek.js';
import { starsFor, rng } from './rules.js';
import { friend, countThingSvg } from './art.js';
import { friendSvg } from '../aankleden/art.js';
import * as art from './boek-art.js';
import { FARM_ART } from '../speelplek/farm-art.js';
import { GARDEN_ART } from '../tuintje/garden-art.js';
import { phrase, sameFace } from '../klok/time.js';
import { getLang } from '../../js/i18n.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const TURN_MS = 450;
/** The wolf on the ladder: the brick house of that page (p-roof) is 0.76 of the house on the other pages, the wolf 0.76 of his 0.9. */
const LADDER_WOLF = 0.68;
const INK = `stroke="${art.INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

/** An svg string drawn centred on (x, y) at `size` units wide (its own viewBox kept). */
const place = (svg, x, y, size) => svg.replace('<svg', `<svg x="${Math.round(x - size / 2)}" y="${Math.round(y - size / 2)}" width="${size}" height="${size}"`);
/** One thing to count (or a coin with its value), its middle at (x, y), `size` scene units big; `i` its number (every
 *  other one looks the other way), `pg` its page (a bird sits in a tree, a flower stands in the earth at `floor`). */
function thingArt(thing, x, y, size, i = 0, pg = {}) {
  const foot = y + footOf(thing) * size;
  if (thing.startsWith('munt')) return art.coin(x, foot, size * 0.86, thing.slice(4));
  if (thing === 'geitje') return art.kidGoat(x, foot, size, i % 3 === 1, i);
  if (thing === 'kip') return art.hen(x, foot, size * 0.9, i % 2 === 1);
  if (thing === 'vogel') return art.bird(x, y, size * 0.82, { sits: !!pg.perch, flip: i % 2 === 1 });
  if (thing === 'bloem') return pg.floor ? art.flower(x, pg.floor, Math.min(size * 1.15, 100), i, y) : art.flower(x, foot, size, i);
  if (thing === 'appel') return art.apple(x, y, size * 0.74);
  if (thing === 'ei') return art.egg(x, foot, size * 0.84);
  if (thing === 'boon') return art.bean(x, foot, size * 0.84, i);
  if (thing === 'sla') return art.lettuce(x, foot, size * 0.92);
  // the second shelf ('reis-boek-2')
  if (thing === 'tak') return art.stick(x, foot, size * 0.94, i);
  if (thing === 'steen') return art.brick(x, foot, size * 0.9);
  if (thing === 'strootje') return art.strawWisp(x, y, size * 0.84, i);
  if (thing === 'blok') return art.log(x, foot, size * 0.92);
  if (thing === 'kom') return art.bowl(x, foot, size * 0.9);
  if (thing === 'bord') return art.plate(x, foot, size * 0.94);
  if (thing === 'korrel') return art.grain(x, foot, size * 0.9, i);
  if (thing === 'schoof') return art.sheaf(x, foot, size * 0.96);
  if (thing === 'zak') return art.sack(x, foot, size * 0.92);
  if (thing === 'brood') return art.loaf(x, foot, size * 0.94);
  if (thing === 'bol') return art.bun(x, foot, size * 0.9);
  return place(countThingSvg(thing), x, y, size);
}
/** The things a page's question is about, where they belong (boek.js `placed`). */
const thingsArt = (pg, q) => placed(pg, q).map((it) => thingArt(it.thing, it.x, it.y, it.size, it.i, pg)).join('');
/** The picture of a word to spell (by its Dutch id), in a 100 x 100 box: the child sees the thing, never the word. */
function wordArt(word) {
  const inner = {
    mand: () => place(countThingSvg('mand'), 50, 52, 84),
    boon: () => art.bean(50, 78, 76),
    bonen: () => art.bean(30, 52, 44) + art.bean(70, 56, 44, 1) + art.bean(48, 88, 44, 2),
    wolf: () => art.wolfFace(),
    reus: () => art.giantFace(),
    deur: () => `<path d="M26 92V30Q26 10 50 10Q74 10 74 30V92Z" fill="#b9824f" ${INK}/><path d="M38 14V92M50 10V92M62 14V92" stroke="#a06e48" stroke-width="2.4"/><circle cx="64" cy="60" r="4" fill="#ffd166" ${INK}/><path d="M18 92H82" ${INK}/>`,
    meel: () => `<path d="M28 34Q22 60 26 88H74Q78 60 72 34Q60 40 50 34Q40 40 28 34Z" fill="#f4efe4" ${INK}/><path d="M30 34Q50 20 70 34" fill="none" ${INK}/><path d="M50 50V78M50 56l-7 -6M50 56l7 -6M50 64l-7 -6M50 64l7 -6M50 72l-7 -6M50 72l7 -6" fill="none" stroke="#e0a100" stroke-width="3" stroke-linecap="round"/>`,
    markt: () => `<path d="M14 40L22 18H78L86 40Z" fill="#f7a8b8" ${INK}/><path d="M34 18L30 40M50 18V40M66 18L70 40" stroke="#ffffff" stroke-width="6"/><path d="M14 40L22 18H78L86 40Z" fill="none" ${INK}/><path d="M20 40V88M80 40V88" ${INK}/><rect x="16" y="62" width="68" height="14" rx="3" fill="#c98a5a" ${INK}/><circle cx="34" cy="56" r="6" fill="#f0626a" ${INK}/><circle cx="50" cy="56" r="6" fill="#ffd166" ${INK}/><circle cx="66" cy="56" r="6" fill="#8fd07f" ${INK}/>`,
    kasteel: () => `<path d="M14 90V40H30V90M70 90V40H86V90" fill="#d9d2f5" ${INK}/><path d="M28 90V54H72V90Z" fill="#e8e2fb" ${INK}/><path d="M42 90V74Q50 64 58 74V90Z" fill="#a06e48" ${INK}/><path d="M12 40L22 22L32 40ZM68 40L78 22L88 40Z" fill="#9a8cf0" ${INK}/><path d="M22 22V10l10 4l-10 4" fill="#f7a8b8" ${INK}/><path d="M8 90H92" ${INK}/>`,
  }[word];
  const draw = inner || art.WORD_ART[word]; // the second shelf's words are drawn in boek-art.js
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${draw ? draw() : ''}</svg>`;
}
/** Punt's arms begin at Punt's side: the shared drawing starts them a little outside the triangle (Mark, 28 Dec 2026:
 *  "Tri's arms float"), so in the books the shoulders are moved onto the body's edge. */
const joined = (svg) => svg.replace('M20 66L', 'M30 66L').replace('M80 66L', 'M70 66L');
const punt = (x, y, h) => joined(friend('punt', x, y, h));
/** The same friend not glad: the smile turned down. */
const glum = (svg) => svg.replace(/M([\d.]+) ([\d.]+)Q50 [\d.]+ ([\d.]+) ([\d.]+)(?=" fill="none" stroke="#28245c")/, (m, x1, y1, x2, y2) => `M${x1} ${Number(y1) + 5}Q50 ${Number(y1) - 2} ${x2} ${Number(y2) + 5}`);
/** Punt's mother: a grown-up of Punt's own kind (Aankleden's dress and scarf), `h` high, the feet on (x, y); `crop`:
 *  only the head and shoulders (at a window), their lower edge on y; `cross`: not glad (a mouth turned down, a frown). */
function mother(x, y, h, crop = false, cross = false) {
  const vb = crop ? { x: 4, y: 12, w: 92, h: 70 } : { x: -2, y: 8, w: 104, h: 132 };
  const w = (h * vb.w) / vb.h;
  let svg = joined(friendSvg('punt', ['jurk', 'sjaal'], {}, { viewBox: vb }));
  if (cross) svg = glum(svg).replace('</svg>', `<path d="M33 60l10 4M67 60l-10 4" fill="none" stroke="${art.INK}" stroke-width="3" stroke-linecap="round"/></svg>`);
  return svg.replace('<svg', `<svg x="${Math.round(x - w / 2)}" y="${Math.round(y - h)}" width="${Math.round(w)}" height="${Math.round(h)}"`);
}
/** At the open window (cut off by its frame), the beans in the air. */
// (x, y): the middle of the flower box's upper edge, which hides her from the shoulders down: the whole face is seen
const atWindow = (x, y) => `<defs><clipPath id="rb-window"><rect x="${x - 54}" y="${y - 112}" width="108" height="112"/></clipPath></defs><g clip-path="url(#rb-window)">${mother(x, y - 14, 96, true, true)}</g>` + art.beansThrown(x + 60, y - 56);
/** An animal of the farm games (speelplek/farm-art.js, drawn as it is there) with its feet on (x, y), `k` times its own size. */
const farm = (id, x, y, k, left, shade, from = FARM_ART) => art.shadow(x, y - 2, shade) + `<g transform="translate(${x} ${y}) scale(${left ? -k : k} ${k})">${from[id]}</g>`;
/** A character of the story with its feet on (x, y). One size each in a book: a kid 104, mother goat 270, the wolf
 *  about 250, Punt 190, Punt's mother 250, the cow 240 at the shoulder's height of a grown-up, the hen 90. */
export function castArt(who, x, y) {
  if (who === 'moeder') return art.motherGoat(x, y);
  if (who === 'moederschaar') return art.motherGoat(x, y, { scissors: true });
  if (who === 'moederl') return art.motherGoat(x, y, { flip: true }); // looking left: at whoever stands there
  if (who.startsWith('geitje')) return art.kidGoat(x, y, 104, Number(who.slice(6) || 0) % 2 === 1, Number(who.slice(6) || 0)); // geitje0 … geitje6: each its own colour
  if (who === 'wolf') return art.wolf(x, y, { k: 0.9 });
  if (who === 'wolfbinnen') return art.wolf(x, y, { k: 0.9, flip: true }); // just inside the door, looking into the room
  if (who === 'wolfdik') return art.wolf(x, y, { k: 0.95, fat: true }); // six kids in his belly, all well
  if (who === 'wolfvol') return art.wolfAsleep(x, y, 0.95, true); // asleep on his back, the belly full
  if (who === 'wolfopen') return art.wolfAsleep(x, y, 0.95, true, true); // the same, the belly open where mother cut: the kids come out
  if (who === 'wolfraam') return art.wolf(x, y, { flip: true, k: 0.95, reach: [124, -276] }); // outside under the window, a paw on the sill
  if (who === 'wolfmeel') return art.wolf(x, y, { white: true, flip: true, k: 0.95 });
  if (who === 'wolfslaap') return art.wolfAsleep(x, y, 0.95);
  if (who === 'wolfweg') return art.wolfRun(x, y, 0.55, true);
  if (who === 'wolfnat') return art.wolfRun(x, y, 0.45, true, true); // out of the well, dripping, off to the wood
  if (who === 'wolfloert') return art.wolf(x, y, { flip: true, k: 0.62 }); // on the cover: the whole wolf, by the tree, looking at the house
  if (who === 'plons') return art.splash(x, y, 0.8); // on the well's rim
  if (who === 'wolfput') return art.splash(x, y - 14, 0.72) + art.peeker('wolf', x, y, { id: 'rb-put', size: 1 }) + art.drops(x, y - 96); // the wolf in the well, at his own size, dripping: only wet
  if (who === 'punt') return art.shadow(x, y - 4, 48) + punt(x, y, 190);
  if (who === 'puntsip') return art.shadow(x, y - 4, 48) + glum(punt(x, y, 190)); // mother is not glad, and neither is Punt
  if (who === 'koopman') return art.shadow(x, y - 4, 62) + friendSvg('bol', ['sjaal'], {}, { viewBox: { x: -2, y: 8, w: 104, h: 132 } }).replace('<svg', `<svg x="${x - 91}" y="${y - 230}" width="182" height="230"`); // the man at the market: a grown-up of Bol's kind, behind the table
  if (who === 'puntklein') return art.shadow(x, y - 3, 36) + punt(x, y, 140); // in the giant's castle: a giant's room makes Punt small
  if (who === 'puntstaak') return art.stalkLeaf(x + 62, y + 2, 190) + punt(x - 10, y, 140) + art.hen(x - 86, y - 8, 64, true); // on a leaf of the beanstalk, high up, the hen beside
  if (who === 'koe') return art.shadow(x, y - 2, 150) + `<g transform="translate(${x} ${y}) scale(4)">${FARM_ART.koe}</g>`; // a cow is bigger than Punt
  if (who === 'kip') return art.hen(x, y, 90);
  if (who === 'goudei') return art.egg(x, y, 76);
  if (who === 'bonen') return art.beanHeap(x, y);
  if (who === 'appels') return [[-90, -40], [0, -62], [92, -36], [-48, 38], [50, 44]].map(([dx, dy]) => art.apple(x + dx, y + dy, 50)).join(''); // the apple tree keeps its apples on the page after
  if (who === 'nest') return art.nest(x, y, 310);
  if (who === 'reus') return art.giantAwake(x, y, 0.85) + art.cloudBank(x, y + 6);
  if (who === 'reusslaap') return art.giantAsleep(x, y, 1.1); // in his own bed
  if (who === 'reuswakker') return art.giantUp(x, y, 1.1);
  if (who === 'moederpunt') return art.shadow(x, y - 4, 60) + mother(x, y, 250);
  if (who === 'moederboos') return art.shadow(x, y - 4, 60) + mother(x, y, 250, false, true);
  if (who === 'moederraam') return atWindow(x, y);
  // ----- the second shelf ('reis-boek-2'): De drie biggetjes -----
  if (/^big\d$/.test(who)) return art.pig(x, y, 104, Number(who.slice(3)) % 2 === 1, Number(who.slice(3))); // big0, big1, big2: each its own colour, 104 high as a kid of the goats
  if (who === 'wolfblaast') return art.wolf(x, y, { k: 0.9, flip: true, puff: true }) + art.blow(x + 112, y - 198, 1); // the wolf blows: his breath goes to the right
  if (who === 'pan') return art.soupPot(x, y); // the big soup pot on the fire
  if (who === 'wolfpan') return art.soupPot(x, y, { inside: art.wolf(x, y + 30, { k: 0.9, ouch: true, up: true, ground: false }), splash: true }); // "Plons! Au, warm!": the same wolf at the same size, sitting in the soup up to the chest (the pot's front wall over the rest)
  // ----- De kleine rode kip: the hen in red, the farm games' cat, dog and duckling (a trailing l: looking left) -----
  if (who === 'rodekip' || who === 'rodekipl') return art.hen(x, y, 90, who.endsWith('l'), true);
  if (who === 'kat' || who === 'katl') return farm('kat', x, y, 2.6, who === 'katl', 62);
  if (who === 'hond' || who === 'hondl') return farm('hond', x, y, 2.9, who === 'hondl', 76);
  if (who === 'eend' || who === 'eendl') return farm('eend', x, y, 2.9, who === 'eendl', 42, GARDEN_ART); // Mijn tuintje's white duck: a grown duck, never taken for a chick beside the hen
  if (who === 'staandgraan') return art.wheatRow(x - 90, x + 70, y, y - 250); // the wheat that still stands at the field's end: the hen is mowing
  if (who === 'hondbord') return farm('hond', x, y, 2.9, false, 76) + art.plate(x + 104, y - 72, 52, false); // the dog brings a plate, in its mouth (no shadow: it is carried)
  if (who === 'bigraam') return art.pigAtWindow(x, y, 27); // the first little pig, safe inside, at the straw house's round window
  if (who === 'ovenvuur') return art.ovenGlow(x - 57, y - 90, 114, 90); // the oven's mouth (k-kitchen): a warm glow and the dough in it
  if (who === 'graanzak') return art.sack(x, y, 80);
  if (who === 'meelzak') return art.sack(x, y, 80, true);
  if (who === 'tafelbrood') return art.loaf(x, y, 52);
  if (who === 'kommen') return [-68, 0, 68].map((dx) => art.bowl(x + dx, y, 56)).join(''); // three bowls of soup on the table, one for each little pig
  if (who === 'borden') return [-136, -80, 108].map((dx) => art.plate(x + dx, y, 52)).join(''); // three plates on the table; the dog brings the fourth
  return '';
}
const castOf = (list) =>
  (list || [])
    .map((c) => {
      const [who, at] = c.split('@');
      const [x, y] = at.split(',').map(Number);
      return castArt(who, x, y);
    })
    .join('');
/** A painted picture with what is drawn over it. */
const pictureHtml = (img, svg) => `<img src="games/reis/boek/${img}.webp" alt="" draggable="false"><svg viewBox="0 0 1000 750" aria-hidden="true">${svg}</svg>`;

export function createBoek(shell, { onLeave, locked, offer, shown = () => true }) {
  const { t, tap } = shell;
  // { book, tier, seed, qs, page (0 = the cover), tried, mistakes, spell, done, turning }
  let b = null;
  let turnTimer = 0;
  const onScreen = () => $('#screen-reis-boek').classList.contains('active');
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pages = () => BOOKS[b.book];
  const pageOf = (n) => pages()[n - 1];

  shell.onShow((name) => {
    if (name !== 'reis-boek') clearTimeout(turnTimer);
  });
  shell.onLangChange(() => {
    if (b && onScreen()) open(b.book, b.tier, b.seed, b.page); // the words (and a spelling's word) in the new language
  });

  function open(book, tier, seed = null, at = 0) {
    if (!BOOKS[book] || !shown(book)) return; // a book whose release flag is off is not on the shelf and does not open
    if (locked(book)) return offer();
    clearTimeout(turnTimer);
    const s = seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
    const lang = getLang();
    const qs = makeBook({ book, tier, seed: s, lang });
    // the words to spell, in the reader's language (a-z only), with their tiles
    qs.forEach((q, i) => {
      if (q.kind === 'letter' || q.kind === 'spel') qs[i] = wordQuestion(q, t(`reis.boek.word.${q.word}`), rng((s ^ 0x9e3779b9) + i));
    });
    b = { book, tier, seed: s, qs, page: at, tried: [], mistakes: b && b.book === book && b.seed === s ? b.mistakes : 0, spell: '', done: false, turning: false, flipping: false };
    $('#rb-page').classList.remove('turn-out', 'turn-in');
    delete $('#rb-pic').dataset.key;
    shell.show('reis-boek');
    render();
  }

  function leave() {
    clearTimeout(turnTimer);
    $('#rb-page').classList.remove('turn-out', 'turn-in');
    if (b) b.flipping = false;
    shell.hideOverlay();
    onLeave();
  }
  $('#reis-boek-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  function sceneSvg(n) {
    const pg = pageOf(n);
    const q = b.qs[n - 1];
    const cast = castOf(pg.cast) + castOf(pg.castBy?.[b.tier]);
    let s = pg.hide ? '' : cast; // on a hiding page the cast stands in front of the hiding places (the wolf before the wardrobe's door)
    if (pg.hide && (q.kind === 'tel' || q.kind === 'rest')) {
      // the counted kids hide: each looks out of one of the picture's hiding places
      hiders(q, SCENES[pg.img] || {}).forEach((sp, k) => (s += art.peeker(q.thing, sp.peek[0], sp.peek[1], { side: sp.peek[2], id: `rb-hide-${k}`, size: PEEK_SIZE[q.thing] || 1, hole: sp.hole, n: k + 1 })));
      s += cast;
    } else s += (pg.hide ? cast : '') + thingsArt(pg, q);
    if (q.kind === 'klok' && q.at) {
      const [x, y, r] = q.at;
      s += art.wallClock(x, y, r, q.time, { bare: !q.rim }); // the clock on the wall, its hands the question
      if (q.mini) s += art.wallClock(q.mini[0], q.mini[1], q.mini[2], q.time, { bare: true }); // the tall clock tells the same time
    } else if (SCENES[pg.img]?.clock) {
      // a room's clock hangs there on every page (never a blank face): between the times of the pages that ask it, or
      // ten minutes before or after the one page that does (the story's time goes on)
      const sc = SCENES[pg.img];
      const at = b.qs.map((x, i) => (x.kind === 'klok' && pageOf(i + 1).img === pg.img ? i : -1)).filter((i) => i >= 0);
      const asked = at.map((i) => faceTime(b.qs[i].time));
      // before the first page that asks it ten minutes earlier, after the last ten minutes later, between two of them halfway
      const now = !asked.length ? 610 : n - 1 < at[0] ? (asked[0] - 10 + 720) % 720 : n - 1 > at[at.length - 1] ? (asked[asked.length - 1] + 10) % 720 : Math.round((asked[0] + asked[1]) / 10) * 5;
      s = art.wallClock(sc.clock[0], sc.clock[1], sc.clock[2], now, { bare: !sc.rim }) + (sc.mini ? art.wallClock(sc.mini[0], sc.mini[1], sc.mini[2], now, { bare: true }) : '') + s;
    }
    if (q.kind === 'zoek') {
      const sp = q.spots.find((p) => p.id === q.answer);
      if (sp) {
        // over the cast: a hider never sits under another drawing. Behind a cloud without an outline: a little more of
        // the head, and a little outlined cloud that lies over the cut
        s += art.peeker(q.who, sp.peek[0], sp.peek[1], { side: sp.peek[2], ears: b.tier === 't3', size: PEEK_SIZE[q.who] || 1, hole: sp.hole, arc: !!sp.round });
        if (sp.puff) s += art.cloudBank(sp.peek[0], sp.peek[1] + 12, { outline: true, k: 0.3 });
      }
    }
    if (q.kind === 'meten') {
      const [x, y, w, h] = q.box;
      const step = h / q.ticks;
      const at = y + h - q.at * step;
      let from = 450; // where the dotted line to the measuring pole starts
      if (pg.climb === 'ladder') {
        // the wolf on a ladder against the house (De drie biggetjes): a rung at every mark, the wolf's feet on the rung asked
        const [x0, x1, top] = pg.ladder;
        const xa = (yy) => x0 + ((x1 - x0) * (y + h - yy)) / (y + h - top);
        s += art.ladder(x0, y + h, x1, top, Array.from({ length: q.ticks }, (_, k) => y + h - (k + 1) * step).filter((yy) => yy > top + 8));
        s += art.wolf(xa(at), at + 3, { k: LADDER_WOLF, up: true, ground: false }); // the house is seen from farther away here (its door three quarters as high), and so is the wolf
        from = xa(at) + 78;
      } else if (pg.climb === 'graan') {
        // the wheat that grows (De kleine rode kip): a row of stalks in the earth, the ears at the mark asked
        s = art.wheatRow(pg.wheat[0], pg.wheat[1], y + h, at) + s;
        from = pg.wheat[1] + 40;
      } else {
        // Punt on the beanstalk, a dotted line across to the measuring pole (a mark per step, from the ground up)
        s += art.stalkLeaf(468, at + 64, 150) + punt(392, at + 62, 124); // on a leaf of the stalk: nobody hangs in the air
      }
      s += `<path d="M${Math.round(from)} ${at}H${x - 46}" fill="none" stroke="${art.INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 16"/>`;
      s += `<rect x="${x - 10}" y="${y - 10}" width="${w + 30}" height="${h + 20}" rx="10" fill="#ffd166" stroke="${art.INK}" stroke-width="${art.LINE}"/>`;
      for (let k = 1; k <= q.ticks; k++) s += `<path d="M${x - 10} ${y + h - k * step}h${w}" stroke="${art.INK}" stroke-width="${art.LINE}" stroke-linecap="round"/>`;
      s += `<path d="M${x - 16} ${at}l-28 -17v34z" fill="#ff8a3d" stroke="${art.INK}" stroke-width="${art.LINE}" stroke-linejoin="round"/>`;
      s += `<path d="M${x - 18} ${y + h + 6}h${w + 46}" stroke="${art.INK}" stroke-width="8" stroke-linecap="round"/>`; // the ground: where the pole starts
    }
    if (pg.peek && SCENES[pg.img]?.case) s += art.inDoor(SCENES[pg.img].case, { id: 'rb-case', n: 6, leaf: 'right' }); // the youngest (green dungarees: the one kid that is never among the six counted) in the tall clock's case, its door open
    return s;
  }

  /** Everything on the screen: when a page's words need more room than its kind of question was given (a long line
   *  in German, three lines of story on a small phone), first the leaf takes the whole width, so its words need fewer
   *  lines, and then the picture gives way (never under 190 px) until the last choice is inside the screen. Only
   *  where the leaf stands above the question (a phone held upright). */
  function fit() {
    const pageEl = $('#rb-page');
    const pic = $('#rb-pic');
    delete pageEl.dataset.tight;
    pic.style.removeProperty('width');
    if (!b || getComputedStyle(pageEl).flexDirection !== 'column') return;
    for (let i = 0; i < 6; i++) {
      const last = $('#rb-options').lastElementChild || $('#rb-q');
      const over = Math.ceil(Math.max(last.getBoundingClientRect().bottom, $('#rb-q').getBoundingClientRect().bottom) + 6 - window.innerHeight);
      if (over <= 0) return;
      if (!pageEl.dataset.tight) {
        pic.style.width = `${Math.floor(pic.getBoundingClientRect().width)}px`; // the picture as big as it was
        pageEl.dataset.tight = '1'; // the leaf at full width: look again before the picture shrinks
        continue;
      }
      const w = pic.getBoundingClientRect().width;
      const next = Math.max(190, Math.floor(w - (over * 4) / 3));
      if (next >= w) return;
      pic.style.width = `${next}px`;
    }
  }
  window.addEventListener('resize', () => {
    if (b && onScreen()) fit();
  });

  function render() {
    draw();
    fit();
  }
  function draw() {
    const tier = b.tier;
    $('#rb-title').textContent = t(`reis.boek.${b.book}.title`);
    const total = pages().length;
    $('#rb-page').dataset.book = b.book;
    $('#rb-num').textContent = b.page === 0 ? '' : t('reis.boek.page', { n: b.page, total });
    const pic = $('#rb-pic');
    const opts = $('#rb-options');
    if (b.page === 0) {
      // the cover: the picture, the title, the age and a button to begin
      pic.innerHTML = pictureHtml(COVERS[b.book].img, castOf(COVERS[b.book].cast)); // the cover: the picture and who the story is about
      $('#rb-text').textContent = t(`reis.boek.${b.book}.title`);
      $('#rb-q').textContent = t('reis.age', { age: { t1: '3-5', t2: '6-7', t3: '8-10' }[tier] });
      $('#rb-q').dataset.words = ''; // page 1 writes its question again, also when the same book is opened twice
      opts.textContent = '';
      opts.dataset.kind = 'cover';
      $('#rb-page').dataset.kind = 'cover';
      delete pic.dataset.key;
      $('#rb-page').classList.add('cover');
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'btn big primary rb-start';
      go.textContent = t('reis.boek.begin');
      go.addEventListener('click', () => turn());
      opts.appendChild(go);
      return;
    }
    $('#rb-page').classList.remove('cover');
    const n = b.page;
    const pg = pageOf(n);
    const q = b.qs[n - 1];
    const key = `${b.book}:${b.tier}:${b.seed}:${n}:${getLang()}`;
    if (pic.dataset.key !== key) {
      pic.dataset.key = key;
      pic.innerHTML = pictureHtml(pg.img, sceneSvg(n));
      // seek and find, or which is highest: the places are real buttons over the picture, named for screen readers
      if (q.kind === 'zoek' || q.kind === 'hoogst') {
        // the place where someone hides last: where two places overlap, a tap on the face is that place
        for (const sp of [...q.spots].sort((a, c) => (a.id === q.answer) - (c.id === q.answer))) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'rb-spot';
          btn.dataset.value = sp.id;
          const [x, y, w, h] = sp.box;
          btn.style.left = `${x / 10}%`;
          btn.style.top = `${y / 7.5}%`;
          btn.style.width = `${w / 10}%`;
          btn.style.height = `${h / 7.5}%`;
          btn.setAttribute('aria-label', t(`reis.boek.spot.${sp.id}`));
          btn.addEventListener('click', () => choose(sp.id));
          pic.appendChild(btn);
        }
      }
      $('#rb-text').textContent = t(`reis.boek.${b.book}.p${pg.key}`);
      buildOptions(q);
    }
    const qKey = q.alt ? `reis.boek.${b.book}.p${pg.key}.alt` : `reis.boek.${b.book}.p${q.key || pg.key}.${tier}`; // a question may bring another page's words
    const words = t(qKey, { ...(q.vars || {}) });
    if (!b.hint && $('#rb-q').dataset.words !== words) {
      const qEl = $('#rb-q');
      qEl.dataset.words = words;
      qEl.textContent = words;
      if (q.kind === 'letter' || q.kind === 'spel') {
        // the word, heard (Voorlezen, a screen reader) but not seen: the picture shows what it is
        const said = document.createElement('span');
        said.className = 'sr-only';
        said.textContent = ` ${q.text.toLowerCase()}`;
        qEl.appendChild(said);
      }
    }
    for (const btn of document.querySelectorAll('#rb-options .rs-opt, #rb-pic .rb-spot, #rb-options .rb-tile')) {
      const v = btn.dataset.value;
      const tried = b.tried.includes(v);
      btn.classList.toggle('tried', tried);
      btn.setAttribute('aria-disabled', String(tried || b.turning));
      const glow = b.tried.length >= 2 && String(q.answer) === v && !b.turning && q.kind !== 'spel';
      btn.classList.toggle('help', glow);
      if (glow) btn.setAttribute('aria-describedby', 'rb-q');
      else btn.removeAttribute('aria-describedby');
    }
    if (q.kind === 'spel') {
      const slots = $('#rb-slots');
      if (slots) slots.textContent = q.text.split('').map((c, i) => (i < b.spell.length ? c : '_')).join(' ');
      for (const btn of document.querySelectorAll('#rb-options .rb-tile')) btn.classList.toggle('help', b.tried.length >= 2 && btn.dataset.value === q.text[b.spell.length] && !btn.disabled);
    }
  }

  function buildOptions(q) {
    const opts = $('#rb-options');
    opts.textContent = '';
    opts.dataset.kind = q.kind;
    $('#rb-page').dataset.kind = q.kind === 'klok' && b.tier === 't1' ? 'klokken' : q.kind; // the page gives a question the room it needs
    b.tried = [];
    b.spell = '';
    b.hint = false;
    if (q.kind === 'zoek' || q.kind === 'hoogst') return; // the picture is the answer
    if (q.kind === 'letter' || q.kind === 'spel') {
      // the word is a picture (and spoken: the question carries it for Voorlezen and screen readers), never written
      const card = document.createElement('div');
      card.className = 'rb-word';
      card.innerHTML = wordArt(q.word);
      opts.appendChild(card);
    }
    if (q.kind === 'spel') {
      const slots = document.createElement('p');
      slots.id = 'rb-slots';
      slots.className = 'rb-slots';
      slots.setAttribute('aria-live', 'polite');
      opts.appendChild(slots);
      const row = document.createElement('div');
      row.className = 'rb-tiles';
      q.tiles.forEach((c, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn secondary rb-tile';
        btn.dataset.value = c;
        btn.dataset.i = String(i);
        btn.textContent = c;
        btn.addEventListener('click', () => spellTile(btn));
        row.appendChild(btn);
      });
      opts.appendChild(row);
      return;
    }
    for (const v of q.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn secondary rs-opt';
      btn.dataset.value = String(v);
      const label = q.kind === 'klok' ? capital(phrase(v, getLang())) : q.kind === 'geld' ? t('reis.unit.euro', { n: v }) : q.kind === 'meten' && q.step > 1 ? t(q.unit === 'cm' ? 'reis.unit.cm' : 'reis.unit.meter', { n: v }) : String(v);
      if (q.kind === 'klok' && b.tier === 't1') {
        // the youngest cannot read "drie uur": they find the same clock (its words for Voorlezen and screen readers)
        btn.classList.add('rb-face');
        btn.innerHTML = art.clockFace(v);
      } else {
        btn.innerHTML = q.kind === 'klok' ? '<span class="rs-time"></span>' : '<span class="rs-num"></span>';
        btn.firstChild.textContent = label;
      }
      btn.setAttribute('aria-label', label);
      btn.addEventListener('click', () => choose(v));
      opts.appendChild(btn);
    }
  }

  // ---------- answers ----------

  const isRight = (q, v) => (q.kind === 'klok' ? sameFace(Number(v), q.answer) : String(v) === String(q.answer));

  function choose(v) {
    if (!b || b.turning || b.page === 0) return;
    const q = b.qs[b.page - 1];
    if (b.tried.includes(String(v))) return;
    tap();
    if (isRight(q, v)) return right();
    wrong(String(v));
  }
  function wrong(v) {
    const q = b.qs[b.page - 1];
    b.tried.push(v);
    b.mistakes++;
    sfx.boop();
    b.hint = true;
    $('#rb-q').dataset.words = '';
    $('#rb-q').textContent = q.kind === 'letter' ? t('reis.boek.hintSpell', { word: q.text.toLowerCase() }) : t(b.tried.length >= 2 ? 'reis.boek.glow' : 'reis.boek.hint');
    render();
  }
  function spellTile(btn) {
    if (!b || b.turning || btn.disabled || b.tried.includes(btn.dataset.value)) return;
    const q = b.qs[b.page - 1];
    const r = spellTap(q.text, b.spell, btn.dataset.value);
    tap();
    if (r.result === 'again') {
      b.mistakes++;
      if (!b.tried.includes(btn.dataset.value)) b.tried.push(btn.dataset.value);
      btn.classList.add('shake');
      setTimeout(() => btn.classList.remove('shake'), 400);
      sfx.boop();
      b.hint = true;
      $('#rb-q').dataset.words = '';
      $('#rb-q').textContent = t('reis.boek.hintSpell', { word: q.text.toLowerCase() });
      render();
      return;
    }
    b.spell = r.done;
    if (btn === document.activeElement) [...document.querySelectorAll('#rb-options .rb-tile')].find((x) => x !== btn && !x.disabled)?.focus(); // focus stays in the tiles
    btn.disabled = true;
    btn.classList.add('used');
    b.tried = [];
    sfx.plink(2);
    if (r.result === 'word') return right();
    render();
  }

  function right() {
    sfx.chime();
    b.turning = true;
    b.hint = true; // the question's line says well done until the page turns
    $('#rb-q').dataset.words = '';
    $('#rb-q').textContent = t('reis.boek.yes');
    render();
    clearTimeout(turnTimer);
    turnTimer = setTimeout(() => turn(), reduced() ? 300 : 900);
  }

  function turn() {
    if (b.flipping) return; // one turn at a time (a double tap on the cover is one turn)
    b.flipping = true;
    const pageEl = $('#rb-page');
    const next = () => {
      b.turning = false;
      b.flipping = false;
      pageEl.classList.remove('turn-out');
      if (b.page >= pages().length) return finish();
      b.page++;
      const hadFocus = pageEl.contains(document.activeElement) || document.activeElement === document.body;
      render();
      if (hadFocus) $('#rb-q').focus({ preventScroll: true }); // keyboard and screen readers go on at the new question
      if (!reduced()) {
        pageEl.classList.add('turn-in');
        setTimeout(() => pageEl.classList.remove('turn-in'), TURN_MS);
      }
    };
    if (reduced()) return next();
    pageEl.classList.add('turn-out');
    turnTimer = setTimeout(next, TURN_MS);
  }

  function finish() {
    b.done = true;
    const n = starsFor(b.mistakes);
    store.recordStars('reis', `boek-${b.book}-${b.tier}`, n);
    const g = b;
    shell.showOverlay({
      // the last picture with everyone in it, framed as the book's last leaf, the stars on a ribbon over its lower edge
      art: `<span class="rb-end" data-book="${g.book}"><span class="rb-end-pic">${pictureHtml(ENDS[g.book].img, castOf(ENDS[g.book].cast))}</span><span class="rs-stars rb-ribbon">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`reis.win${n}`),
      text: t(`reis.boek.${g.book}.end`),
      buttons: [
        [t('reis.again2'), 'big primary', () => (shell.hideOverlay(), open(g.book, g.tier))],
        [t('reis.stories'), 'big secondary', () => (shell.hideOverlay(), leave())],
      ],
    });
  }

  return {
    open,
    leave,
    books: BOOK_IDS,
    testHook: () => ({
      state: () => b && { book: b.book, tier: b.tier, page: b.page, mistakes: b.mistakes, turning: b.turning, done: b.done, spell: b.spell, tried: b.tried.slice(), question: b.page ? JSON.parse(JSON.stringify(b.qs[b.page - 1])) : null },
      open: (book, tier, seed) => open(book, tier, seed ?? 1),
      choose: (v) => choose(v),
      turn: () => turn(),
      go: (n) => {
        // straight to page n (the layout checks), as if read up to there
        clearTimeout(turnTimer);
        b.page = n;
        b.turning = false;
        render();
      },
    }),
  };
}

export { SCENES };
