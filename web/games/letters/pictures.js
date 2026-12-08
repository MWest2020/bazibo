// The word pictures of the word games (Letters, Egeltje, Slangetje): one drawing per word, shared by
// both languages. Almost every picture is a drawing another game already ships (Kleurplaten,
// Picturedoku, Paartjes, Kwartet, Keukentje, Winkeltje, Afval sorteren, Verstoppertje,
// Kleurenkermis, Ganzenbord, Mollentuin, Tijgers en geitjes, Papegaai), so the whole app keeps one
// drawing style; five short words get a new drawing here in the Picturedoku style (a bed, a bus, a
// cap, a mug and a coat: NEW). Each is re-wrapped in a plain <svg> with the class the word games size it
// by, so no other game's CSS is needed.
//
// A picture is only used for a word when it plainly shows that thing to a young child (checked on
// a contact sheet, `tools/word-pictures.html`); the words themselves are in bank.js.
import { wordPictureSvg as letterArt, PICTURE_IDS as LETTER_IDS } from './art.js';
import { cardPictureSvg } from '../memory/art.js';
import { pictureSvg as kwartetSvg } from '../kwartet/art.js';
import { ingredientSvg, dishSvg, sourceSvg } from '../keuken/art.js';
import { itemSvg as shopSvg } from '../winkel/art.js';
import { itemSvg as rubbishSvg } from '../afval/art.js';
import { figureSvg, SPOT_ART } from '../verstop/art.js';
import { thingSvg } from '../kermis/art.js';
import { gooseSvg, dieSvg } from '../ganzen/art.js';
import { moleSvg } from '../mollen/art.js';
import { pieceSvg } from '../baghchal/art.js';
import { parrotSvg } from '../papegaai/art.js';
import { MORE_ART } from './pictures-more.js';

/** The inside of an <svg>…</svg> string and its viewBox. */
function unwrap(svg) {
  const m = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(svg || '');
  if (!m) return null;
  const vb = /viewBox="([^"]+)"/.exec(m[1]);
  return { viewBox: vb ? vb[1] : '0 0 100 100', inner: m[2] };
}

/** Another game's drawing as a word picture: the same paths in a plain square svg. */
function rewrap(svg, cls) {
  const u = unwrap(svg);
  if (!u) return '';
  return `<svg class="pic letters-pic ${cls}" viewBox="${u.viewBox}" aria-hidden="true">${u.inner}</svg>`;
}

// New drawings for short words, viewBox 48x48, the Picturedoku outline.
const INK = '#3b2a22';
const LINE = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const NEW = {
  bed:
    `<path d="M6 40V12" ${LINE} stroke-width="3"/><path d="M42 40V24" ${LINE} stroke-width="3"/>` +
    `<rect x="6" y="14" width="9" height="16" rx="3" fill="#b0723a" ${LINE}/>` +
    `<rect x="6" y="28" width="36" height="7" rx="2" fill="#f3ece0" ${LINE}/>` +
    `<ellipse cx="13.5" cy="25.5" rx="5" ry="3.2" fill="#fff" ${LINE}/>` +
    `<path d="M18 22h18a6 6 0 0 1 6 6v3H18z" fill="#4c95f5" ${LINE}/>` +
    `<path d="M23 26.5h14" stroke="#d6ecff" stroke-width="2" stroke-linecap="round"/>`,
  bus:
    `<rect x="4" y="11" width="40" height="24" rx="5" fill="#ffd23f" ${LINE}/>` +
    `<path d="M4 27h40" stroke="#e0a800" stroke-width="2"/>` +
    [7, 16, 25].map((x) => `<rect x="${x}" y="15" width="7" height="8" rx="1.5" fill="#d6ecff" ${LINE}/>`).join('') +
    `<rect x="34" y="15" width="7" height="14" rx="1.5" fill="#d6ecff" ${LINE}/>` +
    `<circle cx="13" cy="36" r="4.6" fill="${INK}"/><circle cx="13" cy="36" r="1.6" fill="#c8c0b8"/>` +
    `<circle cx="35" cy="36" r="4.6" fill="${INK}"/><circle cx="35" cy="36" r="1.6" fill="#c8c0b8"/>` +
    `<rect x="40" y="29" width="4" height="3" rx="1" fill="#fff06b"/>`,
  cap:
    `<path d="M9 30c0-10 6.6-17 15-17s15 7 15 17z" fill="#e5484d" ${LINE}/>` +
    `<path d="M24 13v17M16 15.5c-2 4-3 9-2.6 14.5M32 15.5c2 4 3 9 2.6 14.5" fill="none" stroke="#b8323a" stroke-width="1.6" stroke-linecap="round"/>` +
    `<circle cx="24" cy="12.6" r="2" fill="#b8323a"/>` +
    `<path d="M7 30h32c4.6 0 7 1.6 7 3.4S43.6 36 39 36H9c-2.2 0-3-1.4-3-3s.8-3 1-3z" fill="#e5484d" ${LINE}/>`,
  mug:
    `<path d="M16 6c-2 3 2 5 0 8M23 6c-2 3 2 5 0 8" fill="none" stroke="#9fb4c8" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M33 22h3.5a6 6 0 0 1 0 12H33" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>` +
    `<path d="M33 22h3.5a6 6 0 0 1 0 12H33" fill="none" stroke="#4cc38a" stroke-width="2.2" stroke-linecap="round"/>` +
    `<path d="M9 17h25v20a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z" fill="#4cc38a" ${LINE}/>` +
    `<circle cx="21.5" cy="29" r="4" fill="#fff" opacity=".85"/><path d="M19.6 29.2l1.4 1.4 2.6-2.8" fill="none" stroke="#e5484d" stroke-width="1.6" stroke-linecap="round"/>`,
};
NEW.coat =
  `<path d="M17 7l-9 5-4 18 6 1.5 3-10V42h22V21.5l3 10 6-1.5-4-18-9-5c-1.6 3-4 4.4-7 4.4S18.6 10 17 7z" fill="#ff8a3d" ${LINE}/>` +
  `<path d="M24 11.4V42" stroke="${INK}" stroke-width="2"/>` +
  `<path d="M17 7l7 8 7-8" fill="none" ${LINE}/>` +
  [20, 27, 34].map((y) => `<circle cx="27.5" cy="${y}" r="1.6" fill="${INK}"/>`).join('') +
  `<rect x="14" y="28" width="6.5" height="5.5" rx="1.2" fill="#ffb27a" stroke="#c95f17" stroke-width="1.6"/>`;
const svg48 = (inner) => `<svg viewBox="0 0 48 48">${inner}</svg>`;

const spot = (kind) => () => {
  const a = SPOT_ART[kind].draw(1);
  return `<svg viewBox="0 0 100 100">${a.under}${a.frame}${a.front || ''}${a.cover}</svg>`;
};
const animal = (id) => () => figureSvg({ kind: 'animal', id });
const creature = (id) => () => figureSvg({ kind: 'creature', id });

/**
 * Every picture a word can use, by id (English, as in the other games). The value draws it. The
 * first 19 are Letters' own (Kleurplaten and Picturedoku), unchanged.
 */
const SOURCES = {
  // Paartjes: the new fruit and the shapes with a face
  strawberry: () => cardPictureSvg('strawberry'),
  cherries: () => cardPictureSvg('cherries'),
  lemon: () => cardPictureSvg('lemon'),
  melon: () => cardPictureSvg('melon'),
  heart: () => cardPictureSvg('heart'),
  star: () => cardPictureSvg('star'),
  moon: () => cardPictureSvg('moon'),
  cloud: () => cardPictureSvg('cloud'),
  drop: () => cardPictureSvg('drop'),
  triangle: () => cardPictureSvg('triangle'),
  square: () => cardPictureSvg('square'),
  circle: () => cardPictureSvg('circle'),
  // Kwartet
  train: () => kwartetSvg('train'),
  lion: () => kwartetSvg('lion'),
  giraffe: () => kwartetSvg('giraffe'),
  rainbow: () => kwartetSvg('rainbow'),
  snowman: () => kwartetSvg('snowman'),
  teddy: () => kwartetSvg('teddy'),
  kite: () => kwartetSvg('kite'),
  blocks: () => kwartetSvg('blocks'),
  // Keukentje: ingredients, dishes and where things come from
  water: () => ingredientSvg('water'),
  salt: () => ingredientSvg('zout'),
  milk: () => ingredientSvg('melk'),
  egg: () => ingredientSvg('ei'),
  bread: () => ingredientSvg('brood'),
  cheese: () => ingredientSvg('kaas'),
  tomato: () => ingredientSvg('tomaat'),
  lettuce: () => ingredientSvg('sla'),
  cucumber: () => ingredientSvg('komkommer'),
  pasta: () => ingredientSvg('pasta'),
  leek: () => ingredientSvg('prei'),
  onion: () => ingredientSvg('ui'),
  garlic: () => ingredientSvg('knoflook'),
  broccoli: () => ingredientSvg('broccoli'),
  potato: () => ingredientSvg('aardappel'),
  pancakes: () => dishSvg('pannenkoeken'),
  pizza: () => dishSvg('pizza'),
  soup: () => dishSvg('groentesoep'),
  pie: () => dishSvg('appeltaart'),
  salad: () => dishSvg('salade'),
  cow: () => sourceSvg('koe'),
  hen: () => sourceSvg('kip'),
  tree: () => sourceSvg('boom'),
  peanut: () => sourceSvg('pinda'),
  // Winkeltje
  lolly: () => shopSvg('lolly'),
  biscuit: () => shopSvg('cookie'),
  pencil: () => shopSvg('pencil'),
  balloon: () => shopSvg('balloon'),
  book: () => shopSvg('book'),
  // Afval sorteren
  newspaper: () => rubbishSvg('krant'),
  box: () => rubbishSvg('doos'),
  drawing: () => rubbishSvg('tekening'),
  envelope: () => rubbishSvg('envelop'),
  bottle: () => rubbishSvg('fles'),
  jar: () => rubbishSvg('jampot'),
  tin: () => rubbishSvg('blik'),
  torch: () => rubbishSvg('zaklamp'),
  phone: () => rubbishSvg('telefoon'),
  // Verstoppertje: the animals, the little creatures and the hiding spots
  hedgehog: animal('hedgehog'),
  rabbit: animal('rabbit'),
  squirrel: animal('squirrel'),
  owl: animal('owl'),
  crab: animal('crab'),
  piglet: animal('piglet'),
  lamb: animal('lamb'),
  snail: creature('snail'),
  mouse: creature('mouse'),
  frog: creature('frog'),
  butterfly: creature('butterfly'),
  stone: spot('stone'),
  bush: spot('bush'),
  bucket: spot('bucket'),
  hay: spot('hay'),
  shell: spot('shell'),
  castle: spot('castle'),
  log: spot('log'),
  door: spot('door'),
  pot: spot('pot'),
  // Kleurenkermis, each in its own colour
  chick: () => thingSvg('kuiken', 'geel'),
  orange: () => thingSvg('sinaasappel', 'oranje'),
  leaf: () => thingSvg('blad', 'groen'),
  pig: () => thingSvg('varken', 'roze'),
  flamingo: () => thingSvg('flamingo', 'roze'),
  blueberry: () => thingSvg('bosbes', 'blauw'),
  conker: () => thingSvg('kastanje', 'bruin'),
  // the board games and the rest
  goose: () => gooseSvg(0, { plain: true }),
  dice: () => dieSvg(5),
  mole: () => `<svg viewBox="0 0 100 100">${moleSvg('peek')}</svg>`,
  goat: () => pieceSvg('goat'),
  parrot: () => parrotSvg(''),
  // new
  ...Object.fromEntries(Object.entries(NEW).map(([id, inner]) => [id, () => svg48(inner)])),
  // the word bank's BANK_MORE (release flags <game>-meer): Kleurenkermis's bee, and new drawings in
  // the same outline (pictures-more.js). Always drawn; a game only deals their words with the flag on.
  bee: () => thingSvg('bij', 'geel'),
  ...Object.fromEntries(Object.entries(MORE_ART).map(([id, inner]) => [id, () => svg48(inner)])),
};

export const PICTURE_IDS = Object.freeze([...LETTER_IDS, ...Object.keys(SOURCES)]);

/** The picture for a word, as SVG (square-ish, sized by the word game's CSS). */
export function wordPictureSvg(picture, { cls = '' } = {}) {
  if (LETTER_IDS.includes(picture)) return letterArt(picture, { cls });
  const draw = SOURCES[picture];
  return draw ? rewrap(draw(), cls) : '';
}
