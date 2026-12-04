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
import { dancerParts, LOOK } from '../disco/art.js';
import { PALETTE } from '../kleuren/art.js';
import { itemById, inDrawingOrder } from './catalog.js';
import {
  FRIENDS,
  VIEWBOX,
  viewBoxText,
  ANCHORS,
  ankles,
  shirtPath,
  hemPath,
  chestSpot,
  sleevePath,
  cuffPath,
  legPath,
  legHemPath,
  seatPath,
  skirtShape,
  patternSpots,
  stripePaths,
} from './fit.js';
import { ACCESSORY_ART, ACCESSORY_FRAMES } from './items-art.js';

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

/** The region ids of an own piece (also what storage keeps for it). */
export const ownRegions = (id) => (OWN_PAGES[id]?.regions || []).map((r) => r.id);

const rounded = ([x, y], w, h, r) => `M${x - w / 2 + r} ${y - h / 2}H${x + w / 2 - r}Q${x + w / 2} ${y - h / 2} ${x + w / 2} ${y - h / 2 + r}V${y + h / 2 - r}Q${x + w / 2} ${y + h / 2} ${x + w / 2 - r} ${y + h / 2}H${x - w / 2 + r}Q${x - w / 2} ${y + h / 2} ${x - w / 2} ${y + h / 2 - r}V${y - h / 2 + r}Q${x - w / 2} ${y - h / 2} ${x - w / 2 + r} ${y - h / 2}Z`;

/** An own piece's regions cut to a friend: [{ id, d, layer }] with layer 'under' (behind the body: legs, skirt, sleeves) or 'over'. */
export function fittedOwn(friend, id) {
  if (id === 'mijnshirt')
    return [
      { id: 'mouw-l', d: sleevePath(friend, -1, 0.5), layer: 'sleeve' },
      { id: 'mouw-r', d: sleevePath(friend, 1, 0.5), layer: 'sleeve' },
      { id: 'romp', d: shirtPath(friend), layer: 'over' },
      { id: 'band', d: hemPath(friend, 7), layer: 'over' },
      { id: 'zak', d: rounded(chestSpot(friend), 9, 8, 2), layer: 'over' },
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
      { id: 'rok', d: sk.path, layer: 'under' },
      { id: 'zoom', d: sk.hem, layer: 'under' },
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
 * A ready-made body-fitted piece cut to a friend, as layers: { under, sleeve, over } (SVG strings).
 * `under` goes behind the body (trousers, skirts), `sleeve` on the arms, `over` on the body.
 */
export function garmentLayers(friend, id) {
  const [c1, c2] = COLOURS[id] || ['#ffffff', '#dddddd'];
  const L = { under: '', sleeve: '', over: '' };
  const sleeves = (reach, w = 6.5, cuff = false) => {
    let s = fillPath(sleevePath(friend, -1, reach, w), c1) + fillPath(sleevePath(friend, 1, reach, w), c1);
    if (cuff) s += fillPath(cuffPath(friend, -1, reach), c2) + fillPath(cuffPath(friend, 1, reach), c2);
    return s;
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
      const top = chestSpot(friend)[1] - 9;
      L.over = fillPath(shirtPath(friend), c1) + [0, 1, 2].map((k) => `<circle cx="50" cy="${(top + 1 + k * 6).toFixed(1)}" r="1.6" fill="${c2}" stroke="${INK}" stroke-width="1"/>`).join('');
      break;
    }
    case 'broek':
      L.under = fillPath(seatPath(friend), c1) + fillPath(legPath(friend, -1), c1) + fillPath(legPath(friend, 1), c1) + fillPath(legHemPath(friend, -1), c2) + fillPath(legHemPath(friend, 1), c2);
      break;
    case 'kort':
      L.under = fillPath(seatPath(friend), c1) + fillPath(legPath(friend, -1, 110), c1) + fillPath(legPath(friend, 1, 110), c1) + fillPath(legHemPath(friend, -1, 110, 8, 4), c2) + fillPath(legHemPath(friend, 1, 110, 8, 4), c2);
      break;
    case 'ruit': {
      L.under = fillPath(seatPath(friend), c1) + fillPath(legPath(friend, -1), c1) + fillPath(legPath(friend, 1), c1);
      const [la, ra] = ankles(friend);
      for (const [ax] of [la, ra]) {
        for (const y of [104, 113, 121]) L.under += `<path d="M${(ax - 7).toFixed(1)} ${y}H${(ax + 7).toFixed(1)}" stroke="${c2}" stroke-width="2"/>`;
        L.under += `<path d="M${(ax - 1).toFixed(1)} 98V124" stroke="${c2}" stroke-width="2"/>`;
      }
      L.under += `<path d="${legPath(friend, -1)}" fill="none" ${LINE}/><path d="${legPath(friend, 1)}" fill="none" ${LINE}/>`;
      break;
    }
    case 'rok': {
      const sk = skirtShape(friend, 18, 10);
      L.under = fillPath(sk.path, c1) + fillPath(sk.hem, c2);
      break;
    }
    case 'jurk': {
      const sk = skirtShape(friend, 24, 14);
      L.under = fillPath(sk.path, c1) + fillPath(sk.hem, c2);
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
      L.under = fillPath(sk.path, c1) + dots.join('') + `<path d="${sk.path}" fill="none" ${LINE}/>`;
      L.sleeve = sleeves(0.4, 7);
      L.over = fillPath(shirtPath(friend), c1) + patternSpots(friend, 5, 11).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${c2}"/>`).join('');
      break;
    }
    case 'feest': {
      const sk = skirtShape(friend, 26, 18);
      const inner = skirtShape(friend, 20, 12);
      L.under = fillPath(sk.path, c2) + fillPath(inner.path, c1);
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

/** An own piece cut to a friend, as the same layers, coloured from `fills` (region id -> palette index). */
export function ownLayers(friend, id, fills = {}) {
  const L = { under: '', sleeve: '', over: '' };
  for (const r of fittedOwn(friend, id)) L[r.layer] += fillPath(r.d, ownFill(fills, r.id));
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
      return place('cape', a.back[0], a.back[1], a.back[2]);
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
    case 'sloffen': {
      const art = { gympen: 'sneakers', laarzen: 'boots', sloffen: 'slippers' }[id];
      const [l, r] = ankles(friend);
      return place(art, l[0], l[1], 1, 0, true) + place(art, r[0], r[1]);
    }
    default:
      return '';
  }
}

/** The accessory art each catalog piece uses (for its thumbnail's frame). */
export const ART_OF = Object.freeze({
  stropdas: 'tie', strik: 'bowtie', sjaal: 'scarf', haarstrik: 'hairbow', kroon: 'crown', pet: 'cap', zonnehoed: 'sunhat',
  clips: 'clip', bloem: 'flower', bril: 'glasses', zonnebril: 'sunglasses', vlinder: 'wings_butterfly', veren: 'wings_feather',
  draak: 'wings_dragon', cape: 'cape', poes: 'tail_cat', vos: 'tail_fox', dino: 'tail_dino', eenhoorn: 'tail_unicorn',
  gympen: 'sneakers', laarzen: 'boots', sloffen: 'slippers',
});

/** Every piece's drawing on a friend, as layers { under, sleeve, over, front, back } (SVG strings). */
export function pieceLayers(friend, id, own = {}) {
  const it = itemById(id);
  const L = { back: '', under: '', feet: '', sleeve: '', over: '', front: '' };
  if (!it) return L;
  if (it.kind === 'garment' || it.kind === 'own') {
    const g = it.own ? ownLayers(friend, id, own[id]) : garmentLayers(friend, id);
    L.under = g.under;
    L.sleeve = g.sleeve;
    L.over = g.over;
  } else if (it.slot === 'back' || it.slot === 'tail') L.back = accessoryOn(friend, id);
  else if (it.slot === 'feet') L.feet = accessoryOn(friend, id);
  else L.front = accessoryOn(friend, id);
  return L;
}

/**
 * A friend in an outfit (catalog ids; `own`: the child's colours per own piece). Each piece sits
 * in a `<g data-item="<id>">` (the tests find them there). `cls` goes on the svg.
 */
export function friendSvg(friend, outfit = [], own = {}, { cls = '', viewBox = VIEWBOX } = {}) {
  const f = FRIENDS.includes(friend) ? friend : 'blokje';
  const parts = dancerParts(f);
  const L = { back: '', under: '', feet: '', sleeve: '', over: '', front: '' };
  for (const id of inDrawingOrder(outfit)) {
    const p = pieceLayers(f, id, own);
    for (const k of Object.keys(L)) if (p[k]) L[k] += `<g data-item="${id}">${p[k]}</g>`;
  }
  return (
    `<svg${cls ? ` class="${cls}"` : ''} viewBox="${viewBoxText(viewBox)}" aria-hidden="true">` +
    `${L.back}${parts.legs}${L.under}${L.feet}${parts.arms}${L.sleeve}${parts.body}${L.over}${parts.face}${L.front}</svg>`
  );
}

/** The box (in friend units) round a set of paths: [x0, y0, x1, y1], from their numbers. */
function boxOf(svg) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
    const nums = (m[1].match(/-?\d*\.?\d+/g) || []).map(Number);
    for (let k = 0; k + 1 < nums.length; k += 2) {
      x0 = Math.min(x0, nums[k]);
      x1 = Math.max(x1, nums[k]);
      y0 = Math.min(y0, nums[k + 1]);
      y1 = Math.max(y1, nums[k + 1]);
    }
  }
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : [0, 0, 100, 140];
}

/**
 * A piece on its own, for its catalog button: a body-fitted piece as cut for `friend` (framed
 * round its own outline), an accessory in its own frame (both feet for shoes, both clips).
 */
export function pieceSvg(id, friend = 'blokje', own = {}) {
  const it = itemById(id);
  if (!it) return '<svg viewBox="0 0 10 10" aria-hidden="true"></svg>';
  let body;
  let box;
  if (it.kind === 'garment' || it.kind === 'own') {
    const p = pieceLayers(friend, id, own);
    body = `${p.under}${p.sleeve}${p.over}`;
    box = boxOf(body);
  } else {
    const art = ART_OF[id];
    const fr = ACCESSORY_FRAMES[art] || [-20, -20, 20, 20];
    if (id === 'clips') {
      body = place('clip', -9, 0, 1, -30) + place('clip', 9, 0, 1, 30, true);
      box = [fr[0] - 12, fr[1] - 8, fr[2] + 12, fr[3] + 8];
    } else if (it.slot === 'feet') {
      body = place(art, -12, 0, 1, 0, true) + place(art, 12, 0);
      box = [-30, fr[1], 30, fr[3]];
    } else {
      body = place(art, 0, 0);
      box = fr;
    }
  }
  const pad = 4;
  const w = box[2] - box[0] + 2 * pad;
  const h = box[3] - box[1] + 2 * pad;
  const side = Math.max(w, h);
  const x = box[0] - pad - (side - w) / 2;
  const y = box[1] - pad - (side - h) / 2;
  return `<svg viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}" aria-hidden="true">${body}</svg>`;
}

/** A friend's picture for its menu card (with its outfit). */
export function friendCardSvg(friend, outfit, own) {
  return friendSvg(friend, outfit, own, { viewBox: { x: -20, y: 0, w: 140, h: 146 } });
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
