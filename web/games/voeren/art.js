// Dieren voeren's drawings, all ours, in code (no ids, url(#), styles or text; tested): the animals (Speelplek's farm
// art, Mijn tuintje's rabbit and duck), the food, the trough, the number sign, the home tile and the how-to card.
import { FARM_ART, FARM_FRAMES, farmSvg } from '../speelplek/farm-art.js';
import { GARDEN_ART, GARDEN_FRAMES } from '../tuintje/garden-art.js';
import { BOWL_FIT } from './rules.js';

const INK = '#28245c';
const LT = `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const box = (fr, pad = 1) => [fr[0] - pad, fr[1] - pad, fr[2] - fr[0] + 2 * pad, fr[3] - fr[1] + 2 * pad];
const svg = (vb, inner, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="${vb.map((v) => +v.toFixed(2)).join(' ')}" aria-hidden="true">${inner}</svg>`;

/** Where an animal's drawing comes from: the farm's, else Mijn tuintje's (the rabbit, the duck). */
const art = (id) => (FARM_ART[id] ? [FARM_ART[id], FARM_FRAMES[id]] : GARDEN_ART[id] ? [GARDEN_ART[id], GARDEN_FRAMES[id]] : null);

// One line weight on every animal button (the art consistency pass of 26 Dec 2026, as Wie hoort bij wie?'s faces): each
// animal is drawn at its own scale, so its stroke widths are multiplied by s / LINE_REF, `s` the box's height (the buttons
// are wider than any of these animals, so the height sets the scale; a very wide box by its width / 1.4); a duck's
// outline then shows as thick as a horse's. LINE_REF: the cow's box height, whose lines stay as drawn.
const LINE_REF = 61;
const lineFor = (inner, f) => inner.replace(/stroke-width="([\d.]+)"/g, (m, w) => `stroke-width="${+(+w * f).toFixed(2)}"`);

// One size table for the farm's animals (Mark's mail of 28 Dec 2026: "animal sizes bit weird: a sheep is smaller than a
// rabbit or hen"): how tall each one stands next to the others, the horse 100. Closer together than in life, so the
// smallest still shows its face on a small button (a hen about three quarters of a sheep): paard > koe > schaap > varken > hond > kat > kip > konijn, eend; the young ones
// (Wie hoort bij wie?) below their mothers. Every farm game that shows animals together draws them by it
// (animalBox's `among`: Dieren voeren's pen, its big animal and its buttons, Boerderijgeluiden's buttons; tested in
// tests/voeren.test.js).
export const ANIMAL_SIZE = Object.freeze({
  paard: 100, koe: 92, schaap: 80, varken: 76, hond: 74, kat: 64, kip: 62, konijn: 60, eend: 58,
  veulen: 76, kalf: 70, lam: 62, big: 56, kuiken: 40, eendje: 38,
});
/** Every animal Dieren voeren draws (the pen's and the big one's scale: one farm, one size). */
export const FARM_SET = Object.freeze(['paard', 'koe', 'schaap', 'hond', 'kat', 'kip', 'konijn', 'eend']);

/** The box an animal is drawn in: its own drawing's (a little margin round it), or, with `among` (the animals shown
 *  together, or a game's whole set), a box as big as the biggest of them by ANIMAL_SIZE, in this animal's units, its feet
 *  on the bottom in the middle; so in boxes of the same size on screen a hen stands smaller than a sheep. */
function boxIn(id, among) {
  const a = art(id);
  const b = box(a[1], 2);
  const set = among ? [...new Set([id, ...among])].filter((x) => art(x) && ANIMAL_SIZE[x]) : [];
  if (set.length < 2 || !ANIMAL_SIZE[id]) return b;
  const per = (x) => ANIMAL_SIZE[x] / (art(x)[1][3] - art(x)[1][1]); // size per unit of x's drawing
  const k = per(id);
  const W = Math.max(...set.map((x) => box(art(x)[1], 2)[2] * per(x)));
  const H = Math.max(...set.map((x) => box(art(x)[1], 2)[3] * per(x)));
  const cx = b[0] + b[2] / 2;
  return [cx - W / k / 2, b[1] + b[3] - H / k, W / k, H / k];
}

/** An animal, standing on the bottom of its svg, its outline as heavy as every other animal's at the same size. With
 *  `lines: false` its strokes stay as drawn: for a big animal whose stylesheet sets one px line itself (non-scaling
 *  stroke: the pen's animal, Boerderijgeluiden's shadow), where scaled widths would fight that. With `among`: at its
 *  size among those animals (ANIMAL_SIZE, boxIn). */
export function animalSvg(id, cls = '', { lines = true, among = null } = {}) {
  const a = art(id);
  if (!a) return svg([0, 0, 10, 10], '', cls);
  const b = boxIn(id, among);
  const s = Math.max(b[3], b[2] / 1.4);
  return svg(b, lines ? lineFor(a[0], s / LINE_REF) : a[0], cls);
}

// The faces at 4-5 (Mark's accept test of 27 Dec 2026): glad while it eats, a mild "nee, dank je" for food it does not
// eat. Overlays on the shared drawing, never a change to it (speelplek/farm-art.js stays as it is): an svg in the same
// box as animalSvg's, laid over it. FACE is each animal's anchor in its own drawing's units: its eye (centre and radius,
// from farm-art.js's face() and eye(), and Mijn tuintje's), the colour of the head round it (to cover the open eye), its
// mouth (under the muzzle, or a bird's beak tip) and whether it has a beak. Never sad or cross (AGENTS.md: at most
// curious or puzzled): glad is the eye closed in a smile, a smile and a chewing mouth; "nee, dank je" the eye squeezed
// shut and the tongue out, as a child pulls a face.
export const FACE = Object.freeze({
  koe: Object.freeze({ eye: [28.4, -44.8], r: 2.4, skin: '#ffffff', mouth: [32, -28.4] }),
  schaap: Object.freeze({ eye: [24.4, -35], r: 1.85, skin: '#a499b8', mouth: [27.8, -27] }),
  paard: Object.freeze({ eye: [30.4, -59.8], r: 2.6, skin: '#a87650', mouth: [37.6, -45.6] }),
  konijn: Object.freeze({ eye: [8, -19.5], r: 1.4, skin: '#b8a496', mouth: [11, -15.4] }),
  kip: Object.freeze({ eye: [10.4, -26.6], r: 1.56, skin: '#ffffff', mouth: [17.2, -25.4], beak: true }),
  eend: Object.freeze({ eye: [7.4, -22.2], r: 1.4, skin: '#ffffff', mouth: [14.4, -19.2], beak: true }),
  hond: Object.freeze({ eye: [20.2, -35.2], r: 2.42, skin: '#c98a5a', mouth: [27.4, -25.2] }),
  kat: Object.freeze({ eye: [16.2, -27.8], r: 2.18, skin: '#a7a1b8', mouth: [21.2, -22.4] }),
});
const n2 = (v) => +v.toFixed(2);
/** The box an animal is drawn in (animalSvg's viewBox, with the same `among`), and its line factor. */
export function animalBox(id, among = null) {
  const a = art(id);
  if (!a) return null;
  const b = boxIn(id, among);
  return { vb: b, line: Math.max(b[3], b[2] / 1.4) / LINE_REF };
}
/** An animal's face as it eats or is glad (`mood` 'happy') or says no thank you ('bah'), in animalSvg's box: lay it over
 *  the animal (the same size). The chewing mouth is a group with the class vo-chew (voeren.css opens and closes it).
 *  `px`: for a big animal whose stylesheet draws its lines in screen px (non-scaling stroke: the pen's animal, 4-5's big
 *  one in the farm), so its widths are px; `bottom`: standing on the bottom of its svg (xMidYMax meet, as the pen's);
 *  `among`: as animalSvg's, so the face sits on the animal drawn at its size. */
export function faceSvg(id, mood, cls = '', { px = false, bottom = false, among = null } = {}) {
  const f = FACE[id];
  const ab = animalBox(id, among);
  if (!f || !ab) return svg([0, 0, 10, 10], '', cls);
  const [ex, ey] = f.eye;
  const [mx, my] = f.mouth;
  const r = f.r;
  const m = r / 2.4; // the face's size: the eye grows with the head (farm-art.js eyeR)
  const w = (v) => n2(v * (px ? 1.8 : ab.line));
  const cover = `<circle cx="${ex}" cy="${ey}" r="${n2(r * 1.3)}" fill="${f.skin}" stroke="none"/>`;
  let inner;
  if (mood === 'happy') {
    const eye = `<path d="M${n2(ex - 1.1 * r)},${n2(ey + 0.3 * r)} Q${ex},${n2(ey - 1.3 * r)} ${n2(ex + 1.1 * r)},${n2(ey + 0.3 * r)}" fill="none" stroke="${INK}" stroke-width="${w(1.7)}" stroke-linecap="round"/>`;
    const mouth = f.beak
      ? `<g class="vo-chew"><path d="M${n2(mx - 2.4 * m)},${n2(my)} L${n2(mx + 0.4 * m)},${n2(my + 1.6 * m)} L${n2(mx - 2.6 * m)},${n2(my + 1.8 * m)} Z" fill="#ff8a5b" stroke="${INK}" stroke-width="${w(1.2)}" stroke-linejoin="round"/></g>`
      : `<g class="vo-chew"><ellipse cx="${n2(mx - 0.5 * m)}" cy="${n2(my + 1.5 * m)}" rx="${n2(2.3 * m)}" ry="${n2(1.8 * m)}" fill="#8c3a5c" stroke="${INK}" stroke-width="${w(1.2)}"/></g><path d="M${n2(mx - 3.4 * m)},${n2(my - 0.4 * m)} Q${n2(mx - 1 * m)},${n2(my + 2 * m)} ${n2(mx + 1.6 * m)},${n2(my - 0.7 * m)}" fill="none" stroke="${INK}" stroke-width="${w(1.5)}" stroke-linecap="round"/>`;
    inner = `${cover}${eye}${mouth}`;
  } else {
    const eye = `<path d="M${n2(ex - 0.9 * r)},${n2(ey - 0.95 * r)} L${n2(ex + 0.9 * r)},${n2(ey)} L${n2(ex - 0.9 * r)},${n2(ey + 0.95 * r)}" fill="none" stroke="${INK}" stroke-width="${w(1.7)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const t = (f.beak ? 0.9 : 1.1) * m; // a small tongue, a bird's smaller still, out of its beak: a playful "bah", never rude
    const tongue = `<path d="M${n2(mx - 1.3 * t)},${n2(my - 0.2 * t)} C${n2(mx - 1.6 * t)},${n2(my + 3.4 * t)} ${n2(mx + 2.6 * t)},${n2(my + 3.8 * t)} ${n2(mx + 2 * t)},${n2(my - 0.4 * t)} Z" fill="#ff8fb1" stroke="${INK}" stroke-width="${w(1.3)}" stroke-linejoin="round"/><path d="M${n2(mx + 0.4 * t)},${n2(my + 0.4 * t)} L${n2(mx + 0.5 * t)},${n2(my + 2 * t)}" fill="none" stroke="#e0607f" stroke-width="${w(1)}" stroke-linecap="round"/>`;
    inner = `${cover}${eye}${tongue}`;
  }
  const out = svg(ab.vb, inner, cls);
  return bottom ? out.replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ') : out;
}

/** The square a food's `foot` drawing (in the trough) takes, in its own units: drawn by its height, a flat one by 0.7
 *  of its width, so it is wider than its square. */
const footSide = (fr) => Math.max(fr[3] - fr[1], (fr[2] - fr[0]) * 0.7) * 1.04;
/** How much wider than its square a food lies in the trough (foodSvg's `foot` drawing; 1 or less: it fits its square),
 *  so a heap can space flat things (a fish, a bone, a hay bale) to never lie over each other (rules.js heapLayout). */
export function footWide(id) {
  const a = art(id);
  return a ? (a[1][2] - a[1][0]) / footSide(a[1]) : 1;
}
/** How tall a food's `foot` drawing is without its outline (the frame holds a 1-unit outline round it; the stylesheet
 *  draws it 3 px), as a part of its square (a fish about 0.6). */
export function footTall(id) {
  const a = art(id);
  return a ? Math.min(1, (a[1][3] - a[1][1] - 2) / footSide(a[1])) : 1;
}
/** A food's `foot` drawing in its square, as parts of the square: { wide (its width, footWide), tall (footTall), foot
 *  (how far above the square's bottom its drawing starts: the 0.6 margin and the outline's unit) }, so a heap can lay
 *  each thing on the drawings below it (rules.js heapBottoms). */
export function footBox(id) {
  const a = art(id);
  return a ? { wide: footWide(id), tall: footTall(id), foot: 1.6 / footSide(a[1]) } : { wide: 1, tall: 1, foot: 0 };
}

/** A food card's picture: the food on a square (graan as its stalks, the counted grain as `korrel`), in its middle.
 *  With `foot`, what lies in the trough: standing on the square's bottom edge (on the trough's floor, never floating),
 *  and drawn by its height (about 0.9 of the square), a flat one (a bone, a hay bale) wider than its square, so a heap
 *  of flat things still lies close; the drawing may reach over its neighbours' squares, its tap stays its own square. */
export function foodSvg(id, cls = '', foot = false) {
  const a = art(id);
  if (!a) return svg([0, 0, 10, 10], '', cls);
  const fr = a[1];
  const w = fr[2] - fr[0];
  const h = fr[3] - fr[1];
  const cx = (fr[0] + fr[2]) / 2;
  if (foot) {
    const s = footSide(fr); // (its outline may reach past the square: overflow visible)
    return svg([cx - s / 2, fr[3] + 0.6 - s, s, s], a[0], cls);
  }
  const s = Math.max(w, h) + 3; // a thin margin for the outline: the food as big as its card allows
  const cy = (fr[1] + fr[3]) / 2;
  return svg([cx - s / 2, cy - s / 2, s, s], a[0], cls);
}

/** The trough, standing on the bottom of its svg. */
export const troughSvg = (cls = '') => farmSvg('bak', cls);

// The pen's trough in two layers, so what lies in it lies inside (Mark's mail of 26 Dec 2026): its back (the far wall
// a little higher, the inside, the legs) under the food, its front wall over the food's foot. Both in the same box.
// `long`: the long trough of counting (5-7), the animal standing behind it, so up to six things lie side by side.
const G = (inner, w = 2) => `<g stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
const half = (long) => (long ? 59 : 29); // half the trough's top edge
const troughVb = (long) => [-half(long) - 2, -25, 2 * half(long) + 4, 26];
const face = (long) => `M${-half(long)},-20 H${half(long)} L${half(long) - 5},-4 H${5 - half(long)} Z`;
/** The trough's back: the far wall, the dark inside, the legs (and the front, for when nothing lies in it). */
export const troughBackSvg = (long = false) => {
  const h = half(long);
  return svg(troughVb(long), G(`<path d="M${3 - h},-4 V-1 M${h - 3},-4 V-1" fill="none" stroke-width="4"/><path d="M${1.5 - h},-20 L${3 - h},-23.6 H${h - 3} L${h - 1.5},-20 Z" fill="#a06e48"/><path d="M${4 - h},-21.8 H${h - 4}" fill="none" stroke="#8c5d3c" stroke-width="1.6"/><path d="${face(long)}" fill="#c98a5a"/>`));
};
/** The trough's front wall, drawn over what lies in it (its foot hides behind it). */
export const troughFrontSvg = (long = false) => {
  const h = half(long);
  return svg(troughVb(long), G(`<path d="${face(long)}" fill="#c98a5a"/><path d="M${4 - h},-15 H${h - 4} M${6 - h},-9 H${h - 6}" fill="none" stroke="#a06e48" stroke-width="1.8"/><path d="M${-h},-20 H${h}" fill="none" stroke="#e2b07a" stroke-width="2"/><path d="${face(long)}" fill="none"/>`));
};
// The dog's and the cat's bowls (Mark's accept test of 27 Dec 2026): a round bowl in the trough's own box, so what lies in it lies as in the trough (its rim at y -20, a foot
// 4.5 below it behind the front wall). Seen a little from above: the dark opening, the front wall with its light lip,
// a round foot; the dog's blue with a bone on its front, the cat's pink with a fish. `long`: the big bowl of counting,
// its rim BOWL_FIT.rim of the box wide (rules.js lays the heap to fit it).
const BOWL_COL = Object.freeze({
  dog: { body: '#7f9ccf', foot: '#5d7cb3', lip: '#b9cdee', inside: '#4a5f8f' },
  cat: { body: '#f49ac1', foot: '#d9739f', lip: '#ffd0e2', inside: '#a9577c' },
});
const bowlRim = (long) => (long ? +(BOWL_FIT.rim * 61).toFixed(1) : 26);
const bowlBase = (long) => (long ? 38 : 17);
const bowlBody = (long, top) => {
  const h = bowlRim(long);
  const b = bowlBase(long);
  const k = long ? 10 : 6;
  return `M${-h},-20 ${top} C${h},-9 ${b + k},-2 ${b},-2 H${-b} C${-b - k},-2 ${-h},-9 ${-h},-20 Z`;
};
/** The rim's front half, from the left to the right through its low middle. */
const lipFront = (long) => `A${bowlRim(long)} 3.6 0 0 0 ${bowlRim(long)},-20`;
/** The bowl's mark on its front wall: the dog's a bone, the cat's a fish. The big bowl of counting has none: a fish on
 *  it beside the fish to count would get in the way (both re-score reviews of 27 Dec 2026); its colour and the die sign
 *  are enough there. */
function bowlMark(kind, long) {
  if (long) return '';
  const at = 'translate(0 -9.4)';
  if (kind === 'dog') return `<g transform="${at}" fill="#ffffff" stroke="none"><rect x="-5.6" y="-1.5" width="11.2" height="3" rx="1.2"/><circle cx="-5.8" cy="-1.6" r="1.9"/><circle cx="-5.8" cy="1.6" r="1.9"/><circle cx="5.8" cy="-1.6" r="1.9"/><circle cx="5.8" cy="1.6" r="1.9"/></g>`;
  return `<g transform="${at}" fill="#ffffff" stroke="none"><path d="M-6.4,0 C-4,-3.6 2.6,-3.8 5,0 C2.6,3.8 -4,3.6 -6.4,0 Z M4.2,0 L8.6,-3.2 L8.6,3.2 Z"/><circle cx="-3.4" cy="-0.5" r="0.8" fill="${BOWL_COL.cat.foot}"/></g>`;
}
const bowlFoot = (kind, long) => {
  const w = bowlBase(long) - 3;
  return `<rect x="${-w}" y="-3.4" width="${2 * w}" height="3.4" rx="1.6" fill="${BOWL_COL[kind].foot}"/>`;
};
/** The bowl's shadow on the grass, under its foot: the meadow's tufts never poke out under the bowl. */
const bowlShadow = (long) => `<ellipse cx="0" cy="-1.6" rx="${n2(bowlRim(long) * 0.92)}" ry="2.4" fill="#8cc978" stroke="none"/>`;
/** The bowl's back: the shadow, the foot, the wall (for when nothing lies in it) and the dark opening, its far rim. */
const bowlBack = (kind, long) => `${bowlShadow(long)}${bowlFoot(kind, long)}<path d="${bowlBody(long, lipFront(long))}" fill="${BOWL_COL[kind].body}"/><ellipse cx="0" cy="-20" rx="${bowlRim(long)}" ry="3.6" fill="${BOWL_COL[kind].inside}"/>`;
/** The bowl's front wall, drawn over what lies in it: the wall up to the rim's front half, its light lip, its mark. */
const bowlFront = (kind, long) => {
  const h = bowlRim(long);
  return `${bowlFoot(kind, long)}<path d="${bowlBody(long, lipFront(long))}" fill="${BOWL_COL[kind].body}"/>${bowlMark(kind, long)}<path d="M${-h + 1.6},-19.2 A${h - 1.6} 3 0 0 0 ${h - 1.6},-19.2" fill="none" stroke="${BOWL_COL[kind].lip}" stroke-width="2"/><path d="${bowlBody(long, lipFront(long))}" fill="none"/>`;
};
export const bowlBackSvg = (kind, long = false) => svg(troughVb(long), G(bowlBack(kind, long)));
export const bowlFrontSvg = (kind, long = false) => svg(troughVb(long), G(bowlFront(kind, long)));
/** A whole bowl (4-5's animal buttons): its back and front in one. */
export const bowlSvg = (kind) => svg(troughVb(false), G(`${bowlBack(kind, false)}${bowlFront(kind, false)}`));

/** Where the trough's rim and the foot of what lies in it are, as parts of the trough svg's height from its bottom
 *  (the box runs from y -25 to 1; the rim at -20; a foot 4.5 units below the rim, behind the front wall). */
export const TROUGH_RIM = 21 / 26;
export const TROUGH_FOOT = 16.5 / 26;

const LSW = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const LS = LSW(2.5);
/** The henhouse's side (Speelplek's henhouse: planks, a blue roof, a door with its round hole, a ramp), on `ground`. */
function henhouse(ground) {
  const x = 232;
  const w = 100;
  const top = ground - 84;
  return `<path d="M${x + 10} ${ground - 26}V${ground}M${x + w - 10} ${ground - 26}V${ground}" ${LSW(5)}/><path d="M${x + 10} ${ground - 26}V${ground}M${x + w - 10} ${ground - 26}V${ground}" stroke="#a06e48" stroke-width="2.4"/>
<path d="M${x - 26} ${ground}L${x + 6} ${ground - 30}" ${LSW(7)}/><path d="M${x - 26} ${ground}L${x + 6} ${ground - 30}" stroke="#e9c38a" stroke-width="3.6"/>
<rect x="${x}" y="${top + 24}" width="${w}" height="${58}" rx="3" fill="#f4c27a" ${LS}/>${[1, 2, 3].map((k) => `<path d="M${x + 2} ${top + 24 + k * 14.5}H${x + w - 2}" stroke="#d9a05a" stroke-width="2"/>`).join('')}
<path d="M${x - 8} ${top + 28}L${x + w / 2} ${top - 4}L${x + w + 8} ${top + 28}Z" fill="#7f9ccf" ${LS}/>
<rect x="${x + 14}" y="${top + 34}" width="${w - 28}" height="40" rx="4" fill="#e9a85a" ${LS}/><path d="M${x + w / 2 - 9} ${top + 74}v-14a9 9 0 0 1 18 0v14z" fill="#5a3d28" ${LT}/><circle cx="${x + w - 24}" cy="${top + 52}" r="2.8" fill="#ffd166" ${LT}/>`;
}

/** The farm behind the animal and its food (Mark's mail of 26 Dec 2026: "de achtergrond bij het eten of dier echt
 *  leeg"), in Speelplek's farm style and colours (speelplek/art.js farmScene): sky with the sun and clouds, hills far
 *  off, the red barn's side on the right, a tree, the meadow's fence low behind the animal's body (its head against
 *  the sky and the hills), tufts of grass. 400 x 360, cut evenly at the sides or at the top (never the meadow the
 *  animal and the trough stand on). Nothing in it moves.
 *  Eieren rapen's yard draws the same farm (`yard`): taller (400 x 600, the meadow's edge in the middle, so its baskets
 *  stand on the grass), the henhouse's side in place of the barn and the hen on the grass beside its ramp.
 *  The hayloft's window sits wholly inside the gable, clear of the roof's inner line (Mark's mail of 28 Dec 2026: "the
 *  inner window of feed the animal ages 5-6 crossed the roof"; tests/voeren.test.js). */
export function farmBackdropSvg({ yard = false } = {}) {
  const bx = 262;
  const bw = 104;
  const by = 128;
  const ground = 250;
  const trim = '#fff6e0';
  const barn = `<path d="M${bx - 6} ${by + 58}L${bx + bw / 2} ${by}L${bx + bw + 6} ${by + 58}Z" fill="#a8483f" ${LS}/><path d="M${bx + 5} ${by + 56}L${bx + bw / 2} ${by + 12}L${bx + bw - 5} ${by + 56}Z" fill="#e5604d" ${LT}/>
<rect x="${bx}" y="${by + 54}" width="${bw}" height="${ground - by - 54}" fill="#e5604d" ${LS}/>${[1, 2, 3, 4, 5].map((k) => `<path d="M${bx + (k * bw) / 6} ${by + 56}V${ground}" stroke="#cc5444" stroke-width="2"/>`).join('')}
<rect x="${bx + bw / 2 - 9}" y="${by + 31}" width="18" height="15" fill="#6b4a32" ${LS}/><rect x="${bx + bw / 2 - 9}" y="${by + 31}" width="18" height="15" fill="none" stroke="${trim}" stroke-width="3"/><path d="M${bx + bw / 2 - 7.5} ${by + 46}q3-7 7.5-4q4.5-4 7.5 4z" fill="#f2cf6b" ${LT}/>
<rect x="${bx + 18}" y="${by + 64}" width="${bw - 36}" height="${ground - by - 64}" fill="#e5604d" ${LS}/><rect x="${bx + 22}" y="${by + 68}" width="${bw - 44}" height="${ground - by - 68}" fill="none" stroke="${trim}" stroke-width="3.5"/><path d="M${bx + 22} ${by + 68}L${bx + bw - 22} ${ground}M${bx + bw - 22} ${by + 68}L${bx + 22} ${ground}" stroke="${trim}" stroke-width="3.5"/>`;
  const posts = [6, 50, 94, 138, 182, 226, 270, 314, 358].map((x) => `<rect x="${x}" y="224" width="10" height="44" rx="3" fill="#c98a5a" ${LT}/>`).join('');
  const rails = [231, 249].map((y) => `<rect x="-6" y="${y}" width="412" height="8" rx="3" fill="#c98a5a" ${LT}/><path d="M0 ${y + 2.4}H400" stroke="#e2b07a" stroke-width="1.6"/>`).join('');
  const tufts = [[34, 298], [150, 272], [214, 330], [296, 280], [372, 326], [92, 350], [250, 352]].map(([x, y]) => `<path d="M${x} ${y}l3-8 3 8M${x + 8} ${y}l2-6 2 6" fill="none" stroke="#5fa84c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  // a tree on the far left of the meadow (no hay bale here: hay is one of the foods to give)
  const tree = `<rect x="58" y="174" width="14" height="72" rx="3" fill="#8c5d3c" ${LS}/><circle cx="65" cy="160" r="34" fill="#7cc47a" ${LS}/><circle cx="40" cy="182" r="19" fill="#7cc47a" ${LS}/><circle cx="90" cy="180" r="20" fill="#7cc47a" ${LS}/><path d="M52 148q8-8 18-6" fill="none" stroke="#a7dc92" stroke-width="3" stroke-linecap="round"/>`;
  const inner = `<circle cx="104" cy="74" r="16" fill="#ffd166" stroke="#f0b43c" stroke-width="2"/><path d="M166 48q10-13 23-5q10-10 23 0q10 0 10 10H140q-5-5 6-5z" fill="#ffffff" opacity="0.92"/><path d="M196 104q7-9 16-4q8-7 16 0q8 0 8 7H192q-4-3 4-3z" fill="#ffffff" opacity="0.85"/>
<path d="M0 222Q80 186 170 208T330 200T400 208V286H0Z" fill="#c6ecb4"/>
${yard ? henhouse(ground) : barn}${tree}
<path d="M0 250Q120 238 220 248T400 244V360H0Z" fill="#a7dc92"/>${posts}${rails}
<path d="M0 258Q200 248 400 256" fill="none" stroke="#86c56f" stroke-width="4"/>${tufts}${yard ? `<g transform="translate(168 286) scale(1.7)">${FARM_ART.kip}</g>` : ''}`;
  if (!yard) return `<svg viewBox="0 0 400 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="400" height="360" fill="#cdeefc"/>
${inner}</svg>`;
  // the yard: 50 more sky above, the meadow on down to 600
  return `<svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="600" fill="#cdeefc"/><rect y="400" width="400" height="200" fill="#a7dc92"/>
<g transform="translate(0 50)">${inner}</g></svg>`;
}

/** The sign by the trough at 5-7: the number to give as a numeral's dots (a die's), so a child who cannot read sees it too. */
export function countSignSvg(n) {
  const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n] || [];
  return svg([-16, -16, 32, 32], `<rect x="-14" y="-14" width="28" height="28" rx="6" fill="#fff6e0" ${LT}/>${spots.map(([x, y]) => `<circle cx="${x * 7}" cy="${y * 7}" r="3" fill="${INK}"/>`).join('')}`);
}

/** The home tile: the cow at its trough with hay, a hen with a grain. */
export function tileSvg() {
  const put = (id, x, y, s) => {
    const a = art(id);
    return `<g transform="translate(${x} ${y}) scale(${s})">${a[0]}</g>`;
  };
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#cdeefc"/><path d="M0 84H120V102Q120 120 102 120H18Q0 120 0 102Z" fill="#a7dc92"/>
${put('koe', 52, 96, 1.05)}${put('bak', 72, 104, 0.8)}${put('hooi', 72, 92, 0.55)}${put('kip', 18, 106, 0.8)}${put('korrel', 33, 106, 0.8)}</svg>`;
}

/** The how-to card: a finger takes the hay to the cow's trough. */
export function howSvg() {
  const put = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${art(id)[0]}</g>`;
  return `<svg viewBox="0 0 220 100" aria-hidden="true"><rect x="2" y="2" width="216" height="96" rx="14" fill="#e9f7df"/>
${put('koe', 140, 90, 1.1)}${put('bak', 182, 94, 0.7)}${put('hooi', 40, 70, 0.9)}
<path d="M62 52Q130 8 178 72M180 60l-2 12-10-6" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Every drawing this game makes, for the tests. */
export function allArt(animals, foods, units) {
  return [...['dog', 'cat'].flatMap((k) => [bowlSvg(k), bowlBackSvg(k), bowlFrontSvg(k), bowlBackSvg(k, true), bowlFrontSvg(k, true)]), ...animals.flatMap((a) => [faceSvg(a, 'happy'), faceSvg(a, 'bah')]), tileSvg(), howSvg(), troughSvg(), troughBackSvg(), troughFrontSvg(), troughBackSvg(true), troughFrontSvg(true), farmBackdropSvg(), farmBackdropSvg({ yard: true }), ...[1, 2, 3, 4, 5, 6].map(countSignSvg), ...animals.map((a) => animalSvg(a)), ...foods.map((f) => foodSvg(f)), ...units.map((u) => foodSvg(u)), ...units.map((u) => foodSvg(u, '', true))];
}
