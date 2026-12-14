// Limonade's drawings, all ours, in code (no ids, url(#), styles or text in any drawing): lemonade
// glasses with their layers, a straw and a lemon slice on a finished glass, and the home tile. Every
// colour has its own sign on each layer too (circle, square, triangle, diamond, star, heart, drop,
// leaf), so colour-blind children can tell them apart (tested: the colours differ and every sign is
// different).
import { isOn } from '../../js/release.js';


/** The lemonades: a colour and its sign, in the order the levels use them. */
export const FLAVOURS = Object.freeze([
  Object.freeze({ id: 'aardbei', colour: '#e5484d', sign: 'circle' }),
  Object.freeze({ id: 'sinaas', colour: '#f08a2c', sign: 'square' }),
  Object.freeze({ id: 'citroen', colour: '#f5c400', sign: 'triangle' }),
  Object.freeze({ id: 'appel', colour: '#3fb35f', sign: 'diamond' }),
  Object.freeze({ id: 'bes', colour: '#3a78c9', sign: 'star' }),
  Object.freeze({ id: 'druif', colour: '#8e5bd0', sign: 'heart' }),
  Object.freeze({ id: 'framboos', colour: '#f07fb0', sign: 'drop' }),
  Object.freeze({ id: 'munt', colour: '#2fb5b0', sign: 'leaf' }),
]);

const SIGNS = {
  circle: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 0.8}"/>`,
  square: (x, y, r) => `<rect x="${x - r * 0.75}" y="${y - r * 0.75}" width="${r * 1.5}" height="${r * 1.5}" rx="1"/>`,
  triangle: (x, y, r) => `<path d="M${x} ${y - r}L${x + r} ${y + r * 0.8}H${x - r}Z"/>`,
  diamond: (x, y, r) => `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z"/>`,
  star: (x, y, r) => {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const a = (Math.PI / 5) * k - Math.PI / 2;
      const rr = k % 2 ? r * 0.45 : r;
      d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
    }
    return `<path d="${d}Z"/>`;
  },
  heart: (x, y, r) => `<path d="M${x} ${y + r * 0.9}C${x - r * 1.4} ${y - r * 0.1} ${x - r * 0.6} ${y - r * 1.2} ${x} ${y - r * 0.35}C${x + r * 0.6} ${y - r * 1.2} ${x + r * 1.4} ${y - r * 0.1} ${x} ${y + r * 0.9}Z"/>`,
  drop: (x, y, r) => `<path d="M${x} ${y - r}C${x + r * 0.9} ${y} ${x + r * 0.8} ${y + r} ${x} ${y + r}C${x - r * 0.8} ${y + r} ${x - r * 0.9} ${y} ${x} ${y - r}Z"/>`,
  leaf: (x, y, r) => `<path d="M${x - r} ${y + r * 0.6}C${x - r} ${y - r * 0.6} ${x} ${y - r} ${x + r} ${y - r}C${x + r} ${y} ${x} ${y + r * 0.8} ${x - r} ${y + r * 0.6}Z"/>`,
};
export const SIGN_IDS = Object.freeze(Object.keys(SIGNS));
/** A sign's shape (no fill or stroke of its own) at x, y with radius r. */
export const signShape = (sign, x, y, r) => SIGNS[sign](x, y, r);

/** A sign on its own (viewBox 0 0 24 24), for the tests and the how-to card. */
export function signSvg(c) {
  const f = FLAVOURS[c];
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${f.colour}"/><g fill="#fff" stroke="#28245c" stroke-width="1.2">${SIGNS[f.sign](12, 12, 6)}</g></svg>`;
}

const W = 60;
const TOP = 22;
const BOTTOM = 134;

/**
 * A glass (viewBox 0 0 60 150) with its layers, bottom first (in a group `sk-fill`, so the glass can
 * fill up again after a drink). `done` adds a straw and a lemon slice.
 */
export function glassSvg(layers, cap, { done = false } = {}) {
  const h = (BOTTOM - TOP - 4) / cap;
  let s = '';
  layers.forEach((c, k) => {
    const f = FLAVOURS[c];
    const y1 = BOTTOM - 2 - k * h;
    const y0 = y1 - h;
    const r = Math.min(8, h * 0.3);
    const bottom = k === 0 ? `M9 ${y0}H51V${y1 - 8}Q51 ${y1} 43 ${y1}H17Q9 ${y1} 9 ${y1 - 8}Z` : `M9 ${y0}H51V${y1}H9Z`;
    s += `<path d="${bottom}" fill="${f.colour}"/><g fill="#fff" stroke="#28245c" stroke-width="1.4" opacity="0.92">${SIGNS[f.sign](30, (y0 + y1) / 2, r)}</g>`;
    if (k > 0 && layers[k - 1] !== c) s += `<path d="M9 ${y1}H51" stroke="#fff" stroke-width="1" opacity="0.6"/>`;
  });
  const extra = done
    ? `<path d="M40 30L50 2" stroke="#f07fb0" stroke-width="5" stroke-linecap="round"/><path d="M40 30L50 2" stroke="#fff" stroke-width="5" stroke-dasharray="4 5" stroke-linecap="round"/><circle cx="14" cy="${TOP + 2}" r="11" fill="#f5e36a" stroke="#b8a21a" stroke-width="2"/><circle cx="14" cy="${TOP + 2}" r="7" fill="#fbf2a8"/><path d="M14 ${TOP - 5}V${TOP + 9}M7 ${TOP + 2}H21M9 ${TOP - 3}l10 10M19 ${TOP - 3}L9 ${TOP + 7}" stroke="#e0c83a" stroke-width="1.4"/>`
    : '';
  return `<svg class="sk-glass-svg" viewBox="0 0 ${W} 150" aria-hidden="true"><path d="M6 ${TOP}H54V${BOTTOM - 6}Q54 ${BOTTOM + 2} 46 ${BOTTOM + 2}H14Q6 ${BOTTOM + 2} 6 ${BOTTOM - 6}Z" fill="#f2fafc" stroke="#9ab8c4" stroke-width="3"/><g class="sk-fill">${s}</g><path d="M13 ${TOP + 8}V${BOTTOM - 10}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.7"/><path d="M6 ${TOP}H54V${BOTTOM - 6}Q54 ${BOTTOM + 2} 46 ${BOTTOM + 2}H14Q6 ${BOTTOM + 2} 6 ${BOTTOM - 6}Z" fill="none" stroke="#9ab8c4" stroke-width="3"/><path d="M4 ${TOP}H56" stroke="#9ab8c4" stroke-width="4" stroke-linecap="round"/>${extra}</svg>`;
}

/** The home tile: three glasses, one finished with a straw and a lemon. */
export function tileSvg() {
  const g = (x, layers, done) => `<g transform="translate(${x} 6) scale(0.62)">${glassSvg(layers, 3, { done }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg class="sk-tile-svg" viewBox="0 0 120 104" aria-hidden="true">${g(4, [0, 2, 0], false)}${g(42, [1, 1, 1], true)}${g(80, [2, 0], false)}</svg>`;
}

/** The how-to picture: a pour from one glass onto the same colour. */
export function howSvg() {
  const g = (x, layers, done) => `<g transform="translate(${x} 8) scale(0.6)">${glassSvg(layers, 3, { done }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  return `<svg viewBox="0 0 150 104" aria-hidden="true">${g(10, [1, 0], false)}<path d="M52 30q20-24 40 0" fill="none" stroke="#28245c" stroke-width="3" stroke-linecap="round"/><path d="M86 22l7 9-11 2" fill="none" stroke="#28245c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${g(100, [0, 0], false)}</svg>`;
}

// ---------- the animals at the table (Mark, 2 Dec 2026: "een diertje of diertjes aan een tafel die de limonade opdrinken") ----------

const INK = '#28245c';
const CHEEK = '#ff8fb1';
const BEAK = { fill: '#ffb347', edge: '#c46b00' };
/**
 * One animal for every kind of lemonade, in FLAVOURS order (table.js ANIMALS): its fur, its edge, and
 * where its face sits. Each wears a napkin in its favourite colour with that kind's sign, so the
 * colour is never the only clue.
 */
export const ANIMAL_LOOKS = Object.freeze({
  vos: { fur: '#f0804f', edge: '#a83f1c', mouth: 'smile', mouthY: 31 },
  poes: { fur: '#f6b26b', edge: '#b8661f', mouth: 'smile', mouthY: 30 },
  kuiken: { fur: '#ffe27a', edge: '#c99a00', mouth: 'beak', mouthY: 27.5 },
  kikker: { fur: '#8fd68b', edge: '#3f8a3a', mouth: 'smile', mouthY: 29, eyeY: 11, eyeDx: 8, wide: true },
  olifant: { fur: '#a9c3e8', edge: '#4a6fa5', mouth: 'trunk', mouthY: 33 },
  uil: { fur: '#c4aaea', edge: '#6a48a8', mouth: 'beak', mouthY: 27.5, eyeDx: 6 },
  big: { fur: '#ffc2d6', edge: '#c76a8e', mouth: 'smile', mouthY: 33 },
  schildpad: { fur: '#9fe0d8', edge: '#2a8a85', mouth: 'smile', mouthY: 30 },
});
export const SEAT_MOODS = Object.freeze(['wait', 'curious', 'drink', 'yum', 'happy', 'party']);
// the glass on the table (viewBox units of a seat): where a flying glass lands
export const CUP_BOX = Object.freeze({ x: 42, y: 29, w: 11, h: 19 });
const HEAD = { x: 30, y: 22, r: 14 };

/** What sits behind the head (ears, eye bumps, tufts) and on it (muzzle, snout, stripes), per animal. */
function animalParts(animal, L) {
  const { fur, edge } = L;
  const st = `stroke="${edge}" stroke-width="2" stroke-linejoin="round"`;
  const pair = (fn) => fn(1) + fn(-1);
  const mx = (x, s) => 30 + (x - 30) * s; // mirrored around the middle
  switch (animal) {
    case 'vos':
      return {
        back: pair((s) => `<path d="M${mx(18, s)} 15L${mx(16, s)} 2L${mx(27, s)} 10Z" fill="${fur}" ${st}/><path d="M${mx(17.6, s)} 8L${mx(16.6, s)} 3.6L${mx(21, s)} 6.6Z" fill="#5a2a1a"/>`),
        front: `<path d="M17 24Q30 19 43 24Q41 35.5 30 36Q19 35.5 17 24Z" fill="#fff6ec"/><ellipse cx="30" cy="27.2" rx="2.4" ry="1.7" fill="${INK}"/>`,
      };
    case 'poes':
      return {
        back: pair((s) => `<path d="M${mx(17, s)} 17L${mx(18, s)} 4.5L${mx(27.5, s)} 11Z" fill="${fur}" ${st}/><path d="M${mx(19.2, s)} 13.5L${mx(19.6, s)} 8L${mx(24, s)} 11.2Z" fill="#ffb3c6"/>`),
        front: `<path d="M30 8.5v4.5M25.2 9.6l1.2 3.8M34.8 9.6l-1.2 3.8" stroke="${edge}" stroke-width="1.7" stroke-linecap="round"/><path d="M28.4 26.2h3.2l-1.6 2z" fill="#f07fb0"/><path d="M13.5 26.5h6M13.8 30l6-1.2M46.5 26.5h-6M46.2 30l-6-1.2" stroke="${edge}" stroke-width="1" stroke-linecap="round" opacity="0.7"/>`,
      };
    case 'kuiken':
      return {
        back: `<path d="M29 9.5q-3-5 0-8q.5 4 2 6q1.5-4 5-4.5q-2.5 2.5-3.5 6.5z" fill="${fur}" ${st}/>`,
        front: '',
      };
    case 'kikker':
      return {
        back: pair((s) => `<circle cx="${mx(22, s)}" cy="11" r="6.5" fill="${fur}" ${st}/>`),
        front: pair((s) => `<circle cx="${mx(22, s)}" cy="11" r="4.6" fill="#ffffff"/>`),
      };
    case 'olifant':
      return {
        back: pair((s) => `<circle cx="${mx(14, s)}" cy="21" r="9.5" fill="${fur}" ${st}/><circle cx="${mx(14, s)}" cy="21" r="5.5" fill="#f3c1d3"/>`),
        front: '',
      };
    case 'uil':
      return {
        back: pair((s) => `<path d="M${mx(18, s)} 13L${mx(15, s)} 2.5L${mx(25, s)} 9Z" fill="${fur}" ${st}/>`),
        front: pair((s) => `<circle cx="${mx(24, s)}" cy="21" r="6.4" fill="#f6efff" stroke="${edge}" stroke-width="1.2"/>`),
      };
    case 'big':
      return {
        back: pair((s) => `<path d="M${mx(18.5, s)} 13L${mx(15, s)} 3.5L${mx(26, s)} 9Z" fill="${fur}" ${st}/><path d="M${mx(19, s)} 10.5L${mx(17, s)} 6L${mx(23, s)} 9Z" fill="#f59ab9"/>`),
        front: `<ellipse cx="30" cy="27.5" rx="6" ry="4.3" fill="#ffa7c4" stroke="${edge}" stroke-width="1.4"/><ellipse cx="28" cy="27.5" rx="0.9" ry="1.4" fill="${edge}"/><ellipse cx="32" cy="27.5" rx="0.9" ry="1.4" fill="${edge}"/>`,
      };
    case 'schildpad':
    default:
      return { back: '', front: '' };
  }
}

/** The body: shoulders (a shell for the turtle) and the napkin in its favourite colour with its sign. */
function animalBody(animal, L, colour) {
  const f = FLAVOURS[colour];
  const body =
    animal === 'schildpad'
      ? `<path d="M9 49Q11 33.5 30 33.5Q49 33.5 51 49Z" fill="#6fbf8f" stroke="#2f7a55" stroke-width="2"/><path d="M17 49l4-9h18l4 9M21 40l-3-4M39 40l3-4M30 40v-6.5" fill="none" stroke="#2f7a55" stroke-width="1.4" opacity="0.7"/>`
      : `<path d="M11 49Q11 38 22 36.5H38Q49 38 49 49Z" fill="${L.fur}" stroke="${L.edge}" stroke-width="2"/>`;
  const napkin = `<path d="M22 35.5H38L31.2 46.2Q30 47.6 28.8 46.2Z" fill="${f.colour}" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/><g fill="#ffffff" stroke="${INK}" stroke-width="0.9">${signShape(f.sign, 30, 39.6, 3)}</g>`;
  return body + napkin;
}

/** The eyes, the cheeks and the mouth for a mood. Curious is round-eyed with a brow up: never sad. */
function animalFace(L, mood) {
  const ey = L.eyeY ?? 21;
  const dx = L.eyeDx ?? 5;
  const [x1, x2] = [30 - dx, 30 + dx];
  const my = L.mouthY;
  let s = `<circle cx="${30 - 10}" cy="${28}" r="${mood === 'drink' ? 3.6 : 2.8}" fill="${CHEEK}" opacity="0.65"/><circle cx="${30 + 10}" cy="${28}" r="${mood === 'drink' ? 3.6 : 2.8}" fill="${CHEEK}" opacity="0.65"/>`;
  const closedHappy = `<path d="M${x1 - 2.6} ${ey + 1}q2.6-3.2 5.2 0M${x2 - 2.6} ${ey + 1}q2.6-3.2 5.2 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
  if (mood === 'yum' || mood === 'party') s += closedHappy;
  else if (mood === 'drink') s += `<path d="M${x1 - 2.6} ${ey}q2.6 2.4 5.2 0M${x2 - 2.6} ${ey}q2.6 2.4 5.2 0" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
  else if (mood === 'curious') s += `<circle cx="${x1}" cy="${ey}" r="2.9" fill="${INK}"/><circle cx="${x2}" cy="${ey}" r="2.9" fill="${INK}"/><circle cx="${x1 + 1}" cy="${ey - 1}" r="1" fill="#ffffff"/><circle cx="${x2 + 1}" cy="${ey - 1}" r="1" fill="#ffffff"/><path d="M${x2 - 3} ${ey - 5.5}l6.2-2.2" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  else s += `<circle cx="${x1}" cy="${ey}" r="2.2" fill="${INK}"/><circle cx="${x2}" cy="${ey}" r="2.2" fill="${INK}"/><circle cx="${x1 + 0.8}" cy="${ey - 0.8}" r="0.8" fill="#ffffff"/><circle cx="${x2 + 0.8}" cy="${ey - 0.8}" r="0.8" fill="#ffffff"/>`;
  const open = mood === 'yum' || mood === 'party';
  if (L.mouth === 'beak') {
    if (open) s += `<path d="M26.5 ${my - 1.5}h7L30 ${my + 1.8}z" fill="${BEAK.fill}" stroke="${BEAK.edge}" stroke-width="1.2" stroke-linejoin="round"/><path d="M27.5 ${my + 2.8}h5L30 ${my + 5.6}z" fill="${BEAK.fill}" stroke="${BEAK.edge}" stroke-width="1.2" stroke-linejoin="round"/>`;
    else s += `<path d="M27 ${my - 1.5}h6L30 ${my + 3.5}z" fill="${BEAK.fill}" stroke="${BEAK.edge}" stroke-width="1.2" stroke-linejoin="round"/>`;
  } else if (L.mouth === 'trunk') {
    // the trunk: curled down at rest, reaching into the glass to drink
    const trunk = mood === 'drink' ? 'M29 25Q29 34 37 34Q42 34 45.5 31' : 'M29 25Q28 33.5 31.5 35.5Q35 37 35.5 33.5';
    s += `<path d="${trunk}" fill="none" stroke="${L.edge}" stroke-width="7" stroke-linecap="round"/><path d="${trunk}" fill="none" stroke="${L.fur}" stroke-width="4.6" stroke-linecap="round"/>`;
    if (open) s += `<path d="M22.5 29.5q2.5 3.5 5 1.5" fill="#a33a52" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`;
  } else if (open) s += `<path d="M25.5 ${my - 0.5}Q30 ${my + 6} 34.5 ${my - 0.5}Z" fill="#a33a52" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M27.8 ${my + 2.2}q2.2-1.6 4.4 0" fill="#ff8fa3"/>`;
  else if (mood === 'drink') s += `<circle cx="31.5" cy="${my}" r="1.6" fill="${INK}"/>`;
  else if (mood === 'curious') s += `<circle cx="30" cy="${my + 0.5}" r="1.5" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
  else {
    const w = L.wide ? 6 : mood === 'happy' ? 4 : 3;
    s += `<path d="M${30 - w} ${my}q${w} ${mood === 'happy' ? 3.6 : 2.6} ${2 * w} 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  return s;
}

/** The glass in front of an animal: being drunk (full, in a group `sk-cup-fill` that drains) or empty. */
function cupSvg(colour, cup) {
  if (cup === 'none') return '';
  const f = FLAVOURS[colour];
  const { x, y, w, h } = CUP_BOX;
  const glass = `M${x} ${y}H${x + w}L${x + w - 1} ${y + h - 1.5}Q${x + w - 1.2} ${y + h} ${x + w - 2.6} ${y + h}H${x + 2.6}Q${x + 1.2} ${y + h} ${x + 1} ${y + h - 1.5}Z`;
  let s = `<path d="${glass}" fill="#f2fafc" stroke="#9ab8c4" stroke-width="1.4" stroke-linejoin="round"/>`;
  if (cup === 'drink') {
    s += `<g class="sk-cup-fill"><path d="M${x + 1.3} ${y + 3}H${x + w - 1.3}L${x + w - 2} ${y + h - 1.6}Q${x + w - 2.2} ${y + h - 0.8} ${x + w - 3.2} ${y + h - 0.8}H${x + 3.2}Q${x + 2.2} ${y + h - 0.8} ${x + 2} ${y + h - 1.6}Z" fill="${f.colour}"/><g fill="#ffffff" stroke="${INK}" stroke-width="0.8">${signShape(f.sign, x + w / 2, y + h / 2 + 1.5, 2.6)}</g></g>`;
  } else {
    s += `<path d="M${x + 3} ${y + h - 2}H${x + w - 3}" stroke="${f.colour}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/><path d="M${x + w - 3.5} ${y + h - 2}L${x + w + 2} ${y - 7}" stroke="#f07fb0" stroke-width="2" stroke-linecap="round"/>`;
  }
  return s;
}

/**
 * One seat at the table (viewBox 0 0 60 60): the animal that loves kind `colour`, behind its stretch
 * of the table, in a mood (SEAT_MOODS) with its glass (`cup`: 'none', 'drink' or 'empty'). Seats side
 * by side make one table. Moods: wait (dot eyes), curious (a pour that could not happen: round eyes,
 * a brow up, never sad), drink (eyes shut, sipping through a straw; the elephant with its trunk), yum
 * (eyes shut with joy, mouth open, a heart), happy (had its drink: a big smile), party (the level
 * done: paws up, sparkles). Groups `sk-animal` and `sk-head` are what the CSS moves; no ids, url(#),
 * styles or text.
 */
export function seatSvg(colour, animal, mood = 'wait', cup = 'none') {
  const L = ANIMAL_LOOKS[animal] || ANIMAL_LOOKS.vos;
  const m = SEAT_MOODS.includes(mood) ? mood : 'wait';
  const parts = animalParts(animal, L);
  const party = m === 'party';
  let s = '';
  if (party) {
    s += `<g class="sk-sparkles">${[[6, 8], [54, 7], [4, 30], [56, 31]].map(([x, y]) => `<path d="M${x} ${y - 4}L${x + 1.2} ${y - 1.2}L${x + 4} ${y}L${x + 1.2} ${y + 1.2}L${x} ${y + 4}L${x - 1.2} ${y + 1.2}L${x - 4} ${y}L${x - 1.2} ${y - 1.2}Z" fill="#ffd166" stroke="#c98a00" stroke-width="0.8"/>`).join('')}</g>`;
  }
  // the animal behind the table
  s += `<g class="sk-animal">${animalBody(animal, L, colour)}`;
  const head = L.wide ? `<ellipse cx="30" cy="23.5" rx="15.5" ry="12.5" fill="${L.fur}" stroke="${L.edge}" stroke-width="2"/>` : `<circle cx="${HEAD.x}" cy="${HEAD.y}" r="${HEAD.r}" fill="${L.fur}" stroke="${L.edge}" stroke-width="2"/>`;
  s += `<g class="sk-head">${parts.back}${head}${parts.front}${animalFace(L, m)}</g></g>`;
  // the table: a wooden top with its front
  s += `<path d="M0 48H60V60H0Z" fill="#f2c993"/><path d="M0 48.5H60" stroke="#c98d4a" stroke-width="2"/><path d="M0 53.5H60" stroke="#e0ad6c" stroke-width="1" opacity="0.7"/>`;
  if (!party) s += cupSvg(colour, cup);
  // a straw from the glass to the mouth while drinking (not the elephant: its trunk)
  // ('kunst-polish': the straw went in through the glass's side below its rim; now it bends over the rim into the drink)
  if (m === 'drink' && L.mouth !== 'trunk' && isOn('kunst-polish')) {
    const straw = `M${CUP_BOX.x + 5} ${CUP_BOX.y + 10}L${CUP_BOX.x + 3.4} ${CUP_BOX.y - 1.6}L${L.mouth === 'beak' ? 31 : 32.5} ${L.mouthY + 0.4}`;
    s += `<path d="${straw}" fill="none" stroke="#f07fb0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="${straw}" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="2 2.4"/>`;
  } else if (m === 'drink' && L.mouth !== 'trunk') s += `<path d="M${CUP_BOX.x + 6} ${CUP_BOX.y + 8}L${L.mouth === 'beak' ? 31 : 32.5} ${L.mouthY + 0.4}" stroke="#f07fb0" stroke-width="2" stroke-linecap="round"/><path d="M${CUP_BOX.x + 6} ${CUP_BOX.y + 8}L${L.mouth === 'beak' ? 31 : 32.5} ${L.mouthY + 0.4}" stroke="#ffffff" stroke-width="2" stroke-dasharray="2 2.4"/>`;

  // the paws on the table, or up in the air at a party (its glass is empty and put away then)
  if (party) s += `<g class="sk-animal">${[1, -1].map((k) => `<path d="M${30 - 15 * k} 41L${30 - 23 * k} 26" stroke="${L.edge}" stroke-width="6.4" stroke-linecap="round"/><path d="M${30 - 15 * k} 41L${30 - 23 * k} 26" stroke="${L.fur}" stroke-width="4.2" stroke-linecap="round"/><circle cx="${30 - 23.4 * k}" cy="24.6" r="3.4" fill="${L.fur}" stroke="${L.edge}" stroke-width="1.6"/>`).join('')}</g>`;
  else s += `<g class="sk-animal">${[21, 39].map((x) => `<ellipse cx="${x}" cy="48.6" rx="4.2" ry="2.7" fill="${L.fur}" stroke="${L.edge}" stroke-width="1.6"/>`).join('')}</g>`;
  if (m === 'yum') s += `<path class="sk-heart" d="M50 15.5C44.5 11.5 46 6.5 49 7.3C49.6 7.5 50 8 50 8.6C50 8 50.4 7.5 51 7.3C54 6.5 55.5 11.5 50 15.5Z" fill="#ff6b8f" stroke="#c23a63" stroke-width="1"/>`;
  return `<svg class="sk-seat-svg" viewBox="0 0 60 60" aria-hidden="true">${s}</svg>`;
}
