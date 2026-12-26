// Aankleden's drawings (all in code; no ids, url(#), styles or text in any drawing, tested): the
// three friends of Disco dressed in any outfit, every piece of the catalog on its own for its
// button, the child's own clothes as colouring pages (Kleurplaten's palette and page drawing), and
// the home tile.
//
// A friend is drawn in layers, back to front: wings and cape, a tail, the legs, trousers or a
// skirt or a dress's skirt, shoes, the arms with their sleeves, the body, the shirt or the dress's
// top, the face, then what goes round the neck, on the head and on the eyes. The body-fitted pieces
// are cut by fit.js from the friend's own outline, so every piece lines up on every friend; the
// accessories are drawn in their own frame (items-art.js) and placed at the friend's anchors.
import { dancerParts, dancerSvg, LOOK } from '../disco/art.js';
import { PALETTE } from '../kleuren/art.js';
import { itemById, inDrawingOrder, GROW_PIECES } from './catalog.js';
import {
  FRIENDS,
  VIEWBOX,
  viewBoxText,
  ANCHORS,
  ankles,
  shirtPath,
  hemPath,
  pocketSpot,
  buttonRows,
  sleevePath,
  cuffPath,
  legPath,
  legHemPath,
  seatPath,
  skirtShape,
  patternSpots,
  stripePaths,
  printBox,
  pathBox,
} from './fit.js';
import { ACCESSORY_ART, ACCESSORY_FRAMES } from './items-art.js';
import { grownBody, flowerHead } from '../../js/groeibeloning-art.js';

export const INK = '#28245c';
const LINE = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;

const fillPath = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${LINE}${extra}/>`;

/** The colours of the ready-made clothes: [main, second] (soft, never close to the friend they are on is not needed: the outline keeps them apart). */
export const COLOURS = Object.freeze({
  tshirt: ['#ffd166', '#f2b134'],
  streep: ['#7cc6fe', '#ffffff'],
  trui: ['#8fd3c7', '#5fb3a6'],
  sterren: ['#5b6ee1', '#ffd166'],
  blouse: ['#fff6e0', '#ff8fb1'],
  broek: ['#4a78c2', '#7fa6e6'],
  rok: ['#ff8fb1', '#ffc4d6'],
  kort: ['#2ec4b6', '#9be7de'],
  ruit: ['#e5604d', '#fff1d6'],
  jurk: ['#7cc47a', '#c6ecb4'],
  stippen: ['#ff6f91', '#ffffff'],
  feest: ['#c3a6ff', '#e9e0ff'],
});

/**
 * The child's own clothes: each a colouring page (regions in Kleurplaten's way: closed paths with
 * an id, coloured by a palette index, white when empty) drawn flat and big for colouring, and the
 * same regions cut to the friend (`fitted`). Region ids are the same in both, so a colour chosen
 * on the page shows on every friend.
 */
export const OWN_PAGES = Object.freeze({
  mijnshirt: Object.freeze({
    viewBox: '0 0 200 200',
    stroke: 3,
    regions: Object.freeze([
      { id: 'romp', d: 'M62 52H82Q100 78 118 52H138V172H62Z' },
      { id: 'mouw-l', d: 'M62 52L28 78L44 106L62 92Z' },
      { id: 'mouw-r', d: 'M138 52L172 78L156 106L138 92Z' },
      { id: 'band', d: 'M62 154H138V172H62Z' },
      { id: 'zak', d: 'M106 104H130V126Q130 134 122 134H114Q106 134 106 126Z' },
    ]),
  }),
  mijnbroek: Object.freeze({
    viewBox: '0 0 200 200',
    stroke: 3,
    regions: Object.freeze([
      { id: 'band', d: 'M56 30H144V52H56Z' },
      { id: 'been-l', d: 'M56 52H100V92L95 174H58Z' },
      { id: 'been-r', d: 'M100 52H144L142 174H105L100 92Z' },
      { id: 'zoom-l', d: 'M58 154H96L95 174H58Z' },
      { id: 'zoom-r', d: 'M104 154H142L142 174H105Z' },
    ]),
  }),
  mijnjurk: Object.freeze({
    viewBox: '0 0 200 200',
    stroke: 3,
    regions: Object.freeze([
      { id: 'lijf', d: 'M70 40H86Q100 60 114 40H130L136 98H64Z' },
      { id: 'rok', d: 'M64 98H136L170 178H30Z' },
      { id: 'zoom', d: 'M36 162H164L170 178H30Z' },
      { id: 'mouw-l', d: 'M70 40L42 58L54 82L67 72Z' },
      { id: 'mouw-r', d: 'M130 40L158 58L146 82L133 72Z' },
    ]),
  }),
});

/**
 * Which own pieces can carry a print (a drawing from Tekenen, print.js) and on which region: the
 * shirt's body and the dress's skirt (Mark, 5 Dec 2026).
 */
export const PRINT_ON = Object.freeze({ mijnshirt: 'romp', mijnjurk: 'rok' });
export const PRINT_ITEMS = Object.freeze(Object.keys(PRINT_ON));

/**
 * The print over a region: `print(d, box)` (print.js printImage, bound to the drawing) gives the
 * picture clipped to `d`; the region's outline is drawn again over it so the edge stays crisp.
 */
const withPrint = (print, d, box) => {
  const img = typeof print === 'function' ? print(d, box) : '';
  return img ? `${img}<path d="${d}" fill="none" ${LINE}/>` : '';
};

/** The region ids of an own piece (also what storage keeps for it). */
export const ownRegions = (id) => (OWN_PAGES[id]?.regions || []).map((r) => r.id);

/** A rounded box round (x, y) as a path of coordinate pairs only (M, L, Q). */
const rounded = ([x, y], w, h, r) => {
  const [a, b, c, d] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2].map((n) => Math.round(n * 10) / 10);
  return `M${a + r} ${c}L${b - r} ${c}Q${b} ${c} ${b} ${c + r}L${b} ${d - r}Q${b} ${d} ${b - r} ${d}L${a + r} ${d}Q${a} ${d} ${a} ${d - r}L${a} ${c + r}Q${a} ${c} ${a + r} ${c}Z`;
};

/** An own piece's regions cut to a friend: [{ id, d, layer }] with layer 'under' (behind the body: legs, skirt, sleeves) or 'over'. */
export function fittedOwn(friend, id) {
  if (id === 'mijnshirt')
    return [
      { id: 'mouw-l', d: sleevePath(friend, -1, 0.5), layer: 'sleeve' },
      { id: 'mouw-r', d: sleevePath(friend, 1, 0.5), layer: 'sleeve' },
      { id: 'romp', d: shirtPath(friend), layer: 'over' },
      { id: 'band', d: hemPath(friend, 5), layer: 'over' },
      { id: 'zak', d: (([x, y, h]) => rounded([x, y], 9, h, 2))(pocketSpot(friend, 5)), layer: 'over' },
    ];
  if (id === 'mijnbroek')
    return [
      { id: 'band', d: seatPath(friend), layer: 'under' },
      { id: 'been-l', d: legPath(friend, -1), layer: 'under' },
      { id: 'been-r', d: legPath(friend, 1), layer: 'under' },
      { id: 'zoom-l', d: legHemPath(friend, -1), layer: 'under' },
      { id: 'zoom-r', d: legHemPath(friend, 1), layer: 'under' },
    ];
  if (id === 'mijnjurk') {
    const sk = skirtShape(friend, 24, 14);
    return [
      { id: 'rok', d: sk.path, layer: 'skirt' },
      { id: 'zoom', d: sk.hem, layer: 'skirt' },
      { id: 'mouw-l', d: sleevePath(friend, -1, 0.4, 7), layer: 'sleeve' },
      { id: 'mouw-r', d: sleevePath(friend, 1, 0.4, 7), layer: 'sleeve' },
      { id: 'lijf', d: shirtPath(friend), layer: 'over' },
    ];
  }
  return [];
}

const ownFill = (fills, region) => {
  const c = fills?.[region];
  return Number.isInteger(c) && PALETTE[c] ? PALETTE[c] : '#ffffff';
};

const star = ([x, y], r, fill) => {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`;
};

/**
 * A ready-made body-fitted piece cut to a friend, as layers: { under, skirt, sleeve, over } (SVG
 * strings). `under` (trousers) goes behind the shoes, `skirt` (skirts, a dress's skirt) in front of
 * them, both behind the body; `sleeve` on the arms, `over` on the body.
 */
export function garmentLayers(friend, id) {
  const [c1, c2] = COLOURS[id] || ['#ffffff', '#dddddd'];
  // `seat` and `sides` (each side's sleeve and trouser leg on its own) are for a friend that moves
  // its arms and legs (dancerLayers); `under` and `sleeve` hold the same, both sides together
  const L = { under: '', skirt: '', sleeve: '', over: '', seat: '', sides: { sleeve: ['', ''], leg: ['', ''] } };
  const sleeves = (reach, w = 6.5, cuff = false) => {
    const one = (side) => fillPath(sleevePath(friend, side, reach, w), c1);
    const cf = (side) => (cuff ? fillPath(cuffPath(friend, side, reach), c2) : '');
    L.sides.sleeve = [one(-1) + cf(-1), one(1) + cf(1)];
    return one(-1) + one(1) + cf(-1) + cf(1);
  };
  // trousers: the seat, then both legs, then both hems (`y1`, `hem`: where they end and their band)
  const trousers = (y1, hem = []) => {
    const leg = (side) => fillPath(y1 ? legPath(friend, side, y1) : legPath(friend, side), c1);
    const band = (side) => (hem ? fillPath(y1 ? legHemPath(friend, side, y1, ...hem) : legHemPath(friend, side), c2) : '');
    L.seat = fillPath(seatPath(friend), c1);
    L.sides.leg = [leg(-1) + band(-1), leg(1) + band(1)];
    return L.seat + leg(-1) + leg(1) + band(-1) + band(1);
  };
  switch (id) {
    case 'tshirt':
      L.sleeve = sleeves(0.45);
      L.over = fillPath(shirtPath(friend), c1) + fillPath(hemPath(friend, 6), c2);
      break;
    case 'streep':
      L.sleeve = sleeves(0.45);
      L.over = fillPath(shirtPath(friend), c1) + stripePaths(friend, 4).map((d) => `<path d="${d}" fill="${c2}"/>`).join('') + `<path d="${shirtPath(friend)}" fill="none" ${LINE}/>`;
      break;
    case 'trui':
      L.sleeve = sleeves(0.85, 6.5, true);
      L.over = fillPath(shirtPath(friend), c1) + fillPath(hemPath(friend, 7), c2);
      break;
    case 'sterren':
      L.sleeve = sleeves(0.45);
      L.over = fillPath(shirtPath(friend), c1) + patternSpots(friend, 5, 12).map((p) => star(p, 3.6, c2)).join('');
      break;
    case 'blouse': {
      L.sleeve = sleeves(0.8, 6.5, true);
      L.over = fillPath(shirtPath(friend), c1) + buttonRows(friend).map((y) => `<circle cx="50" cy="${y.toFixed(1)}" r="1.6" fill="${c2}" stroke="${INK}" stroke-width="1"/>`).join('');
      break;
    }
    case 'broek':
      L.under = trousers(0);
      break;
    case 'kort':
      L.under = trousers(110, [8, 4]);
      break;
    case 'ruit': {
      L.under = trousers(0, null);
      const checks = ([ax]) => [104, 113, 121].map((y) => `<path d="M${(ax - 7).toFixed(1)} ${y}L${(ax + 7).toFixed(1)} ${y}" stroke="${c2}" stroke-width="2"/>`).join('') + `<path d="M${(ax - 1).toFixed(1)} 98L${(ax - 1).toFixed(1)} 124" stroke="${c2}" stroke-width="2"/>`;
      const outline = (side) => `<path d="${legPath(friend, side)}" fill="none" ${LINE}/>`;
      const [la, ra] = ankles(friend);
      L.under += checks(la) + checks(ra) + outline(-1) + outline(1);
      L.sides.leg = [L.sides.leg[0] + checks(la) + outline(-1), L.sides.leg[1] + checks(ra) + outline(1)];
      break;
    }
    case 'rok': {
      const sk = skirtShape(friend, 18, 10);
      L.skirt = fillPath(sk.path, c1) + fillPath(sk.hem, c2);
      break;
    }
    case 'jurk': {
      const sk = skirtShape(friend, 24, 14);
      L.skirt = fillPath(sk.path, c1) + fillPath(sk.hem, c2);
      L.sleeve = sleeves(0.4, 7);
      L.over = fillPath(shirtPath(friend), c1);
      break;
    }
    case 'stippen': {
      const sk = skirtShape(friend, 24, 14);
      const dots = [];
      for (let k = 0; k < 5; k++) {
        const y = sk.y0 + 12 + (k % 2) * 7;
        const span = (sk.top + (sk.bot - sk.top) * ((y - sk.y0) / (sk.y1 - sk.y0))) - 5;
        dots.push(`<circle cx="${(50 - span + (2 * span * k) / 4).toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${c2}"/>`);
      }
      L.skirt = fillPath(sk.path, c1) + dots.join('') + `<path d="${sk.path}" fill="none" ${LINE}/>`;
      L.sleeve = sleeves(0.4, 7);
      L.over = fillPath(shirtPath(friend), c1) + patternSpots(friend, 5, 11).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${c2}"/>`).join('');
      break;
    }
    case 'feest': {
      const sk = skirtShape(friend, 26, 18);
      const inner = skirtShape(friend, 20, 12);
      L.skirt = fillPath(sk.path, c2) + fillPath(inner.path, c1);
      L.sleeve = sleeves(0.35, 7.5);
      const w = hemPath(friend, 6);
      L.over = fillPath(shirtPath(friend), c1) + fillPath(w, c2);
      break;
    }
    default:
      break;
  }
  return L;
}

/**
 * A body-fitted piece laid flat, as a child knows it (a T-shirt, trousers, a dress), for its button
 * in the catalog and its tab: viewBox 0 0 200 200, the same shapes as the own clothes' pages.
 */
const FLAT = {
  romp: 'M62 52L82 52Q100 78 118 52L138 52L138 172L62 172Z',
  short: ['M62 52L28 78L44 106L62 92Z', 'M138 52L172 78L156 106L138 92Z'],
  long: ['M62 52L26 130L48 140L62 100Z', 'M138 52L174 130L152 140L138 100Z'],
  cuffs: ['M29 123L50 133L48 140L26 130Z', 'M171 123L150 133L152 140L174 130Z'],
  band: 'M62 156L138 156L138 172L62 172Z',
  waist: 'M56 30L144 30L144 52L56 52Z',
  legs: ['M56 52L100 52L100 92L95 174L58 174Z', 'M100 52L144 52L142 174L105 174L100 92Z'],
  hems: ['M58 156L96 156L95 174L58 174Z', 'M104 156L142 156L142 174L105 174Z'],
  shorts: ['M56 52L100 52L100 92L98 116L58 116Z', 'M100 52L144 52L142 116L102 116L100 92Z'],
  shortHems: ['M58 104L99 104L98 116L58 116Z', 'M101 104L142 104L142 116L102 116Z'],
  skirt: 'M62 40L138 40L166 150Q100 164 34 150Z',
  skirtHem: 'M39 134Q100 148 161 134L166 150Q100 164 34 150Z',
  lijf: 'M70 40L86 40Q100 60 114 40L130 40L136 98L64 98Z',
  rok: 'M64 98L136 98L170 178L30 178Z',
  zoom: 'M36 162L164 162L170 178L30 178Z',
  puff: ['M70 40L42 58L54 82L67 72Z', 'M130 40L158 58L146 82L133 72Z'],
};
const flatPath = (d, fill, w = 3) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

export function flatSvg(id, own = {}, print = null) {
  const [c1, c2] = COLOURS[id] || ['#ffffff', '#dddddd'];
  let b = '';
  const each = (list, fill) => list.map((d) => flatPath(d, fill)).join('');
  switch (id) {
    case 'tshirt':
      b = each(FLAT.short, c1) + flatPath(FLAT.romp, c1) + flatPath(FLAT.band, c2);
      break;
    case 'streep':
      b = each(FLAT.short, c1) + flatPath(FLAT.romp, c1) + [92, 116, 140].map((y) => `<path d="M62 ${y}L138 ${y}L138 ${y + 12}L62 ${y + 12}Z" fill="${c2}"/>`).join('') + flatPath(FLAT.romp, 'none');
      break;
    case 'trui':
      b = each(FLAT.long, c1) + each(FLAT.cuffs, c2) + flatPath(FLAT.romp, c1) + flatPath(FLAT.band, c2);
      break;
    case 'sterren':
      b = each(FLAT.short, c1) + flatPath(FLAT.romp, c1) + [[80, 100], [120, 100], [100, 124], [80, 148], [120, 148]].map((pt) => star(pt, 10, c2)).join('');
      break;
    case 'blouse':
      b = each(FLAT.long, c1) + each(FLAT.cuffs, c1) + flatPath(FLAT.romp, c1) + flatPath('M82 52L100 78L86 90Z', c2) + flatPath('M118 52L100 78L114 90Z', c2) + [100, 122, 144].map((y) => `<circle cx="100" cy="${y}" r="5" fill="${c2}" stroke="${INK}" stroke-width="2"/>`).join('');
      break;
    case 'broek':
      b = flatPath(FLAT.waist, c1) + each(FLAT.legs, c1) + each(FLAT.hems, c2);
      break;
    case 'kort':
      b = flatPath(FLAT.waist, c1) + each(FLAT.shorts, c1) + each(FLAT.shortHems, c2);
      break;
    case 'ruit':
      b = flatPath(FLAT.waist, c1) + each(FLAT.legs, c1) + [90, 120, 150].map((y) => `<path d="M60 ${y}L98 ${y}M102 ${y}L142 ${y}" stroke="${c2}" stroke-width="5"/>`).join('') + '<path d="M78 56L77 172M122 56L123 172" stroke="' + c2 + '" stroke-width="5"/>' + each(FLAT.legs, 'none');
      break;
    case 'rok':
      b = flatPath(FLAT.skirt, c1) + flatPath(FLAT.skirtHem, c2);
      break;
    case 'jurk':
      b = each(FLAT.puff, c1) + flatPath(FLAT.rok, c1) + flatPath(FLAT.zoom, c2) + flatPath(FLAT.lijf, c1);
      break;
    case 'stippen':
      b = each(FLAT.puff, c1) + flatPath(FLAT.rok, c1) + [[84, 70], [116, 70], [70, 124], [100, 140], [130, 124], [56, 160], [100, 166], [144, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c2}"/>`).join('') + flatPath(FLAT.rok, 'none') + flatPath(FLAT.lijf, c1) + [[84, 70], [116, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c2}"/>`).join('');
      break;
    case 'feest':
      b = each(FLAT.puff, c1) + flatPath('M64 98L136 98L182 186L18 186Z', c2) + flatPath('M64 98L136 98L162 164L38 164Z', c1) + flatPath(FLAT.lijf, c1) + flatPath('M64 88L136 88L136 98L64 98Z', c2);
      break;
    default:
      if (OWN_PAGES[id]) {
        const f = own[id] || {};
        b = OWN_PAGES[id].regions.map((r) => flatPath(r.d, ownFill(f, r.id)) + (PRINT_ON[id] === r.id ? withPrint(print, r.d, pathBox(r.d)) : '')).join('');
      }
  }
  return `<svg viewBox="16 16 172 172" aria-hidden="true">${b}</svg>`;
}

/**
 * An own piece cut to a friend, as the same layers, coloured from `fills` (region id -> palette
 * index), with its print (`print`, see withPrint) on the shirt's body below the neckline or on the
 * dress's skirt.
 */
export function ownLayers(friend, id, fills = {}, print = null) {
  const L = { under: '', skirt: '', sleeve: '', over: '' };
  for (const r of fittedOwn(friend, id)) {
    L[r.layer] += fillPath(r.d, ownFill(fills, r.id));
    if (print && PRINT_ON[id] === r.id) L[r.layer] += withPrint(print, r.d, r.id === 'romp' ? printBox(friend) : pathBox(r.d));
  }
  return L;
}

/** An accessory placed at (x, y), scaled, optionally turned and mirrored. */
function place(id, x, y, s = 1, rot = 0, mirror = false) {
  const art = ACCESSORY_ART[id];
  if (!art) return '';
  const r = rot ? ` rotate(${rot})` : '';
  return `<g transform="translate(${x} ${y})${r} scale(${mirror ? -s : s} ${s})">${art}</g>`;
}

/** Where each accessory goes on a friend: SVG at its anchors. */
export function accessoryOn(friend, id) {
  const a = ANCHORS[friend] || ANCHORS.blokje;
  switch (id) {
    case 'stropdas':
      return place('tie', a.tie[0], a.tie[1], a.tie[2]);
    case 'strik':
      return place('bowtie', a.neck[0], a.neck[1] + 1, a.neck[2]);
    case 'sjaal':
      return place('scarf', a.neck[0], a.neck[1], a.neck[2]);
    case 'haarstrik':
      return place('hairbow', a.head[0], a.head[1] - 6 * a.head[2], a.head[2]);
    case 'kroon':
      return place('crown', a.head[0], a.head[1] + 1, a.head[2]);
    case 'pet':
      return place('cap', a.head[0], a.head[1] + 2, a.head[2]);
    case 'zonnehoed':
      return place('sunhat', a.head[0], a.head[1] + 2, a.head[2]);
    case 'clips': {
      const [l, r, s] = a.clips;
      return place('clip', l[0], l[1], s, l[2]) + place('clip', r[0], r[1], s, r[2], true);
    }
    case 'bloem':
      return place('flower', a.flower[0], a.flower[1], a.flower[2]);
    case 'bril':
      return place('glasses', a.eyes[0], a.eyes[1], a.eyes[2]);
    case 'zonnebril':
      return place('sunglasses', a.eyes[0], a.eyes[1], a.eyes[2]);
    case 'vlinder':
      return place('wings_butterfly', a.back[0], a.back[1], a.back[2]);
    case 'veren':
      return place('wings_feather', a.back[0], a.back[1], a.back[2]);
    case 'draak':
      return place('wings_dragon', a.back[0], a.back[1], a.back[2]);
    case 'cape':
      return `<g transform="translate(${a.cape[0]} ${a.cape[1]}) scale(${a.cape[2]} ${a.cape[3]})">${ACCESSORY_ART.cape}</g>`;
    case 'poes':
      return place('tail_cat', a.tail[0], a.tail[1], a.tail[2]);
    case 'vos':
      return place('tail_fox', a.tail[0], a.tail[1], a.tail[2]);
    case 'dino':
      return place('tail_dino', a.tail[0], a.tail[1], a.tail[2]);
    case 'eenhoorn':
      return place('tail_unicorn', a.tail[0], a.tail[1], a.tail[2]);
    case 'gympen':
    case 'laarzen':
    case 'sloffen':
      return shoesOn(friend, id).join('');
    case 'zonnebloemclip':
    case 'tulpclip': {
      // a grown flower as a hair clip, where the hair flower goes (Groeiend plantje of diertje)
      const [x, y, k] = a.flower;
      const s2 = r2(k * (id === 'tulpclip' ? 0.62 : 0.56));
      return `<g transform="translate(${x} ${y}) scale(${s2} ${s2})">${flowerHead(GROW_PIECES[id])}</g>`;
    }
    case 'cactusmaatje':
    case 'kuikenmaatje':
    case 'draakmaatje':
      return buddyOn(friend, id);
    default:
      return '';
  }
}

const r2 = (v) => Math.round(v * 100) / 100;

/** Where a grown little friend stands: on the floor beside the friend's right foot, in its 48-unit frame scaled down. */
export const BUDDY = Object.freeze({ scale: 0.66, x: 93 });

/** A grown little friend (the cactus, the chick, the dragon of Groeiend plantje of diertje) beside the friend. */
export function buddyOn(friend, id) {
  const skin = GROW_PIECES[id];
  if (!skin) return '';
  const floor = ankles(friend)[1][1] + 7; // where the shoes stand
  return `<g transform="translate(${BUDDY.x} ${r2(floor - 46 * BUDDY.scale)}) scale(${BUDDY.scale} ${BUDDY.scale})">${grownBody(skin)}</g>`;
}

/** A pair of shoes on a friend, one per foot: [left, right]. */
export function shoesOn(friend, id) {
  const art = { gympen: 'sneakers', laarzen: 'boots', sloffen: 'slippers' }[id];
  if (!art) return ['', ''];
  const [l, r] = ankles(friend);
  return [place(art, l[0], l[1], 1, 0, true), place(art, r[0], r[1])];
}

/** The accessory art each catalog piece uses (for its thumbnail's frame). */
export const ART_OF = Object.freeze({
  stropdas: 'tie', strik: 'bowtie', sjaal: 'scarf', haarstrik: 'hairbow', kroon: 'crown', pet: 'cap', zonnehoed: 'sunhat',
  clips: 'clip', bloem: 'flower', bril: 'glasses', zonnebril: 'sunglasses', vlinder: 'wings_butterfly', veren: 'wings_feather',
  draak: 'wings_dragon', cape: 'cape', poes: 'tail_cat', vos: 'tail_fox', dino: 'tail_dino', eenhoorn: 'tail_unicorn',
  gympen: 'sneakers', laarzen: 'boots', sloffen: 'slippers',
});

/** Every piece's drawing on a friend, as layers { under, sleeve, over, front, back } (SVG strings); `prints`: per own piece, see withPrint. */
export function pieceLayers(friend, id, own = {}, prints = null) {
  const it = itemById(id);
  const L = { back: '', under: '', feet: '', skirt: '', sleeve: '', over: '', front: '' };
  if (!it) return L;
  if (it.kind === 'garment' || it.kind === 'own') {
    const g = it.own ? ownLayers(friend, id, own[id], prints?.[id]) : garmentLayers(friend, id);
    L.under = g.under;
    L.skirt = g.skirt;
    L.sleeve = g.sleeve;
    L.over = g.over;
  } else if (it.slot === 'back' || it.slot === 'tail') L.back = accessoryOn(friend, id);
  else if (it.slot === 'feet') L.feet = accessoryOn(friend, id);
  else L.front = accessoryOn(friend, id);
  return L;
}

/**
 * A friend in an outfit (catalog ids; `own`: the child's colours per own piece; `prints`: a print
 * per own piece, see withPrint). Each piece sits in a `<g data-item="<id>">` (the tests find them
 * there). `cls` goes on the svg.
 */
export function friendSvg(friend, outfit = [], own = {}, { cls = '', viewBox = VIEWBOX, prints = null } = {}) {
  const f = FRIENDS.includes(friend) ? friend : 'blokje';
  const parts = dancerParts(f);
  // shoes stand where the bare feet were: the feet are not drawn under them
  const legs = outfit.some((id) => itemById(id)?.slot === 'feet') ? parts.legs.replace(/<ellipse[^>]*\/>/g, '') : parts.legs;
  const L = { back: '', under: '', feet: '', skirt: '', sleeve: '', over: '', front: '' };
  for (const id of inDrawingOrder(outfit)) {
    const p = pieceLayers(f, id, own, prints);
    for (const k of Object.keys(L)) if (p[k]) L[k] += `<g data-item="${id}">${p[k]}</g>`;
  }
  return (
    `<svg${cls ? ` class="${cls}"` : ''} viewBox="${viewBoxText(viewBox)}" aria-hidden="true">` +
    `${L.back}${legs}${L.under}${L.feet}${L.skirt}${parts.arms}${L.sleeve}${parts.body}${L.over}${parts.face}${L.front}</svg>`
  );
}

/**
 * A piece on its own, for its catalog button: a body-fitted piece laid flat (flatSvg), an
 * accessory in its own frame (both feet for shoes, both clips).
 */
export function pieceSvg(id, friend = 'blokje', own = {}, prints = null) {
  const it = itemById(id);
  if (!it) return '<svg viewBox="0 0 10 10" aria-hidden="true"></svg>';
  if (it.kind === 'garment' || it.kind === 'own') return flatSvg(id, own, prints?.[id]);
  if (it.kind === 'grow') {
    return it.slot === 'clip'
      ? `<svg viewBox="-15 -15 30 30" aria-hidden="true">${flowerHead(it.grow)}</svg>`
      : `<svg viewBox="2 4 44 44" aria-hidden="true">${grownBody(it.grow)}</svg>`;
  }
  const art = ART_OF[id];
  const fr = ACCESSORY_FRAMES[art] || [-20, -20, 20, 20];
  let body = place(art, 0, 0);
  let box = fr;
  if (id === 'clips') {
    body = place('clip', -9, 0, 1, -30) + place('clip', 9, 0, 1, 30, true);
    box = [fr[0] - 12, fr[1] - 8, fr[2] + 12, fr[3] + 8];
  } else if (it.slot === 'feet') {
    body = place(art, -12, 0, 1, 0, true) + place(art, 12, 0);
    box = [-30, fr[1], 30, fr[3]];
  }
  const pad = 4;
  const w = box[2] - box[0] + 2 * pad;
  const h = box[3] - box[1] + 2 * pad;
  const side = Math.max(w, h);
  const x = box[0] - pad - (side - w) / 2;
  const y = box[1] - pad - (side - h) / 2;
  return `<svg viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}" aria-hidden="true">${body}</svg>`;
}

/**
 * A piece on a friend that moves (Disco, Beweegdisco, a cameo): the same drawing as pieceLayers,
 * with what sits on an arm or a leg split per side, so it can move with that limb: { back, seat,
 * leg: [l, r], feet: [l, r], skirt, sleeve: [l, r], over, front }.
 */
export function dancerLayers(friend, id, own = {}, prints = null) {
  const it = itemById(id);
  const L = { back: '', seat: '', leg: ['', ''], feet: ['', ''], skirt: '', sleeve: ['', ''], over: '', front: '' };
  if (!it) return L;
  if (it.own) {
    const fills = own[id] || {};
    const print = prints?.[id];
    for (const r of fittedOwn(friend, id)) {
      let svg = fillPath(r.d, ownFill(fills, r.id));
      if (print && PRINT_ON[id] === r.id) svg += withPrint(print, r.d, r.id === 'romp' ? printBox(friend) : pathBox(r.d));
      const side = r.id.endsWith('-l') ? 0 : r.id.endsWith('-r') ? 1 : -1;
      if (r.layer === 'sleeve' && side >= 0) L.sleeve[side] += svg;
      else if (r.layer === 'under') {
        if (side >= 0) L.leg[side] += svg;
        else L.seat += svg;
      } else L[r.layer] += svg;
    }
  } else if (it.kind === 'garment') {
    const g = garmentLayers(friend, id);
    L.seat = g.seat;
    L.leg = g.sides.leg.slice();
    L.skirt = g.skirt;
    L.sleeve = g.sides.sleeve.slice();
    L.over = g.over;
  } else if (it.slot === 'feet') L.feet = shoesOn(friend, id);
  else if (it.slot === 'back' || it.slot === 'tail') L.back = accessoryOn(friend, id);
  else if (it.slot !== 'buddy') L.front = accessoryOn(friend, id); // a little friend beside it stays in the dressing room
  return L;
}

/**
 * A friend in its outfit as one of Disco's dancers (viewBox 0 0 100 140, the groups Disco's and
 * Beweegdisco's CSS moves: `dn-leg-l`/`-r`, `dn-body` with `dn-arm-l`/`-r` inside): a sleeve moves
 * with its arm, a trouser leg and a shoe with their leg, the rest with the body (wings, tails and the
 * trousers' seat in a `dn-body` group of their own behind the legs, as in the dressing room). With nothing on it is exactly `dancerSvg`.
 */
export function dressedDancerSvg(friend, outfit = [], own = {}, { prints = null, cls = 'dn-svg' } = {}) {
  const f = FRIENDS.includes(friend) ? friend : 'blokje';
  if (!outfit.length && cls === 'dn-svg') return dancerSvg(f);
  const p = dancerParts(f);
  const L = { back: '', seat: '', leg: ['', ''], feet: ['', ''], skirt: '', sleeve: ['', ''], over: '', front: '' };
  const wrap = (id, svg) => (svg ? `<g data-item="${id}">${svg}</g>` : '');
  for (const id of inDrawingOrder(outfit)) {
    const d = dancerLayers(f, id, own, prints);
    for (const k of ['back', 'seat', 'skirt', 'over', 'front']) L[k] += wrap(id, d[k]);
    for (const k of ['leg', 'feet', 'sleeve']) for (const i of [0, 1]) L[k][i] += wrap(id, d[k][i]);
  }
  const shoes = outfit.some((id) => itemById(id)?.slot === 'feet');
  const leg = (i) => `<g class="dn-leg-${i ? 'r' : 'l'}">${i ? p.legR : p.legL}${L.leg[i]}${shoes ? L.feet[i] : i ? p.footR : p.footL}</g>`;
  const arm = (i) => `<g class="dn-arm-${i ? 'r' : 'l'}">${i ? p.armR : p.armL}${L.sleeve[i]}</g>`;
  return (
    `<svg class="${cls}" viewBox="0 0 100 140" aria-hidden="true">` +
    `${L.back || L.seat ? `<g class="dn-body">${L.back}${L.seat}</g>` : ''}${leg(0)}${leg(1)}` +
    `<g class="dn-body">${L.skirt}${arm(0)}${arm(1)}${p.body}${L.over}${p.face}${L.front}</g></svg>`
  );
}

/** A friend's picture for its menu card (with its outfit). */
export function friendCardSvg(friend, outfit, own, prints = null) {
  return friendSvg(friend, outfit, own, { prints });
}

/** The colours each friend's outline uses (from Disco), for the stage's soft backdrop. */
export const FRIEND_LOOK = LOOK;

/** The home tile: Blokje in a striped shirt, a bow tie and a crown, on a soft wardrobe backdrop. */
export function tileSvg() {
  const inner = friendSvg('blokje', ['streep', 'broek', 'strik', 'kroon', 'gympen']).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#fde7d8"/>
<path d="M14 18H40M14 24H34" stroke="#f3c3a6" stroke-width="3" stroke-linecap="round"/><path d="M84 12q6 -6 12 0M90 6v-2" fill="none" stroke="#e7a98a" stroke-width="3" stroke-linecap="round"/>
<g transform="translate(18 6) scale(0.62)">${inner}</g></svg>`;
}

/** The how-to picture on the first card: a shirt, an arrow, Bol wearing it. */
export function howSvg() {
  const inner = friendSvg('bol', ['tshirt']).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  const L = garmentLayers('bol', 'tshirt');
  return `<svg viewBox="0 0 200 100" aria-hidden="true"><g transform="translate(-5 -15) scale(0.9)">${L.sleeve}${L.over}</g>
<path d="M70 50H112M102 40l10 10-10 10" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<g transform="translate(118 0) scale(0.66)">${inner}</g></svg>`;
}
