// Code's pictures, all drawn in code (no image files): the garden (grass squares, hedges, puddles, apples, the
// footprints of a hint), the cards (four arrows, Herhaal, the jump card), the buttons' icons, the home tile, the menu
// pictures and the how-to pictures. Egeltje is the hedgehog of the garden maze (web/games/doolhof/art.js), the same
// brown hedgehog seen from the side; nothing here is from another game or app.
import { hogSvg, GARDEN, HOG } from '../doolhof/art.js';

export { GARDEN };
/** Each card its own colour and its own shape (an arrow's way, the round arrow, the hop), dark enough on its tint. */
export const CARD = Object.freeze({
  U: Object.freeze({ ink: '#1d6b66', tint: '#dff1ee' }),
  D: Object.freeze({ ink: '#2a5f94', tint: '#e2edf9' }),
  L: Object.freeze({ ink: '#9d4524', tint: '#fbe6db' }),
  R: Object.freeze({ ink: '#5b3fa8', tint: '#ece6fa' }),
  H: Object.freeze({ ink: '#1f5f8a', tint: '#ddf0fa' }),
  loop: Object.freeze({ ink: '#7d5606', tint: '#f7edd4' }),
});
export const WATER = Object.freeze({ fill: '#8fd0ee', edge: '#4f9cc4', shine: '#dff3fb' });
const APPLE = Object.freeze({ skin: '#e0503c', dark: '#a8321f', leaf: '#4fae5b', stem: '#6b3e1e' });

const inner = (svg) => svg.replace(/<\/?svg[^>]*>/g, '');
const ROT = Object.freeze({ U: 0, R: 90, D: 180, L: 270 });

/** The arrow on a card, pointing its way (a 24 x 24 picture). */
export function arrowPath(d) {
  return `<g transform="rotate(${ROT[d]} 12 12)"><path d="M12 3.5 4.5 11h4.6v9.5h5.8V11h4.6z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></g>`;
}

/** Herhaal in a picture: "2×" drawn as lines (24 x 24; a drawing holds no text), never a round arrow (Mark, 19 Dec
 *  2026: "de 2x moet niet een boogpijltje worden, maar een x beginnend met 2x"). The cards on the screen show the
 *  count as words (codeer.times). */
export const LOOP_PATH =
  '<path d="M3.6 8.6a3.6 3.6 0 0 1 7.2 0c0 2.6-3.4 4.6-7.2 9.6h7.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="m14.4 10.6 6 6m0-6-6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
/** The jump card: a drop of water with a jump over it (24 x 24). */
export const HOP_PATH =
  '<path d="M3.5 15C6 5.5 18 5.5 20.5 15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.1 4.2"/><path d="M17.4 13.6 20.8 16l1-4z" fill="currentColor"/><ellipse cx="12" cy="19.2" rx="5.6" ry="2.6" fill="currentColor" opacity=".55"/>';
export const ERASE_PATH =
  '<path d="M8.5 5.5h11a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-11L3 12z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="m11.5 9.2 5.6 5.6m0-5.6-5.6 5.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>';
export const PLAY_PATH = '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>';
export const STOP_PATH = '<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/>';
export const BULB_PATH =
  '<path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2v.5h5v-.5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M9.8 19h4.4M10.5 21.4h3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';

/** A card's face for a button: its picture only (the button's words are its name). Herhaal shows its count
 *  (`times`, "2×") in the card's own letters instead of a picture. */
export function cardFace(kind, times = '') {
  if (kind === 'loop' && times) return `<span class="cd-glyph cd-x" aria-hidden="true">${times}</span>`;
  const path = kind === 'loop' ? LOOP_PATH : kind === 'H' ? HOP_PATH : arrowPath(kind);
  return `<svg class="cd-glyph" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

/** An icon (24 x 24) for a button. */
export const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

// ---------- the garden (100 units a square) ----------

/** A hedge bush filling a square. */
export function hedgeSquare(x, y) {
  const blobs = [
    [30, 38, 24],
    [62, 34, 26],
    [44, 64, 27],
    [72, 66, 21],
  ];
  return `<g transform="translate(${x} ${y})">${blobs.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${GARDEN.hedge}"/>`).join('')}${blobs
    .map(([cx, cy, r]) => `<circle cx="${cx - r * 0.3}" cy="${cy - r * 0.32}" r="${r * 0.42}" fill="${GARDEN.hedgeLight}"/>`)
    .join('')}</g>`;
}

/** A puddle in a square. */
export function puddleSquare(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M14 52c0-20 22-30 40-26 20-6 36 8 32 26 6 16-12 28-34 26-22 4-44-6-38-26z" fill="${WATER.fill}" stroke="${WATER.edge}" stroke-width="4"/><path d="M30 46q10-8 22-4M56 62q10 2 16-6" fill="none" stroke="${WATER.shine}" stroke-width="4" stroke-linecap="round"/></g>`;
}

/** An apple, centred at (cx, cy), about r across half. */
export function appleSvg(cx, cy, r = 26, { cls = '' } = {}) {
  const k = r / 26;
  return `<g class="cd-apple ${cls}" transform="translate(${cx} ${cy}) scale(${k.toFixed(3)})"><path d="M0 -14c-10-8-28-6-28 12 0 18 14 30 22 30 4 0 4-2 6-2s2 2 6 2c8 0 22-12 22-30 0-18-18-20-28-12z" fill="${APPLE.skin}" stroke="${APPLE.dark}" stroke-width="3"/><path d="M-16-4c0-6 4-10 8-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/><path d="M0-14c0-6 1-10 4-14" fill="none" stroke="${APPLE.stem}" stroke-width="4" stroke-linecap="round"/><path d="M4-24c6-8 16-8 20-4-6 6-14 8-20 4z" fill="${APPLE.leaf}"/></g>`;
}

/** Two little paw prints in a square: the footprints of a hint. */
export function pawSquare(x, y, k) {
  const paw = (px, py) => `<g transform="translate(${px} ${py})"><ellipse cx="0" cy="4" rx="7" ry="6"/><circle cx="-7" cy="-5" r="3"/><circle cx="0" cy="-8" r="3"/><circle cx="7" cy="-5" r="3"/></g>`;
  return `<g class="cd-paw" data-k="${k}" transform="translate(${x} ${y})" fill="${HOG.spines}" opacity=".55">${paw(36, 40)}${paw(62, 64)}</g>`;
}

/** 'codeer-hulp': two paw prints stepping the way Egeltje goes on from this square (toes pointing that way). */
export function pawStep(x, y, way, k) {
  const paw = (px, py) => `<g transform="translate(${px} ${py})"><ellipse cx="0" cy="4" rx="7" ry="6"/><circle cx="-7" cy="-5" r="3"/><circle cx="0" cy="-8" r="3"/><circle cx="7" cy="-5" r="3"/></g>`;
  return `<g class="cd-paw" data-k="${k}" data-way="${way}" transform="translate(${x} ${y}) rotate(${ROT[way]} 50 50)" fill="${HOG.spines}" opacity=".6">${paw(38, 66)}${paw(62, 38)}</g>`;
}

/** 'codeer-hulp': the bump, an orange star (24 x 24 around 0, 0): where Egeltje bumped, and on the card it stopped on. */
export const BUMP = '#f08a2c';
export const bumpPath = () =>
  `<path d="M0-11.5v4M0 7.5v4M-11.5 0h4M7.5 0h4M-8.1-8.1l2.8 2.8M5.3 5.3l2.8 2.8M-8.1 8.1l2.8-2.8M5.3-5.3l2.8-2.8" stroke="${BUMP}" stroke-width="2.6" stroke-linecap="round"/><circle r="5.4" fill="${BUMP}" stroke="#fff" stroke-width="1.6"/>`;
export const bumpSvg = (cls = 'cd-bump-pic') => `<svg class="${cls}" viewBox="-12 -12 24 24" aria-hidden="true">${bumpPath()}</svg>`;

/**
 * The garden as an SVG: grass squares in two greens, hedges, puddles, the apples (`picked`: the indexes already
 * picked up, drawn faint), and the footprints (`paws`: [r, c] squares). Egeltje is drawn apart (hogSvg), on top.
 */
export function gardenSvg(board, { picked = [], paws = [] } = {}) {
  // paws: [r, c] squares, or ('codeer-hulp') [r, c, way] with the way the prints point
  const { h, w } = board;
  const parts = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const x = c * 100;
      const y = r * 100;
      parts.push(`<rect x="${x}" y="${y}" width="100" height="100" fill="${(r + c) % 2 ? GARDEN.grass2 : GARDEN.grass}"/>`);
    }
  }
  paws.forEach(([r, c, way], k) => parts.push(way ? pawStep(c * 100, r * 100, way, k) : pawSquare(c * 100, r * 100, k)));
  for (const i of board.puddle) parts.push(puddleSquare((i % w) * 100, Math.floor(i / w) * 100));
  for (const i of board.hedge) parts.push(hedgeSquare((i % w) * 100, Math.floor(i / w) * 100));
  board.apples.forEach(([r, c], k) => parts.push(appleSvg(c * 100 + 50, r * 100 + 54, 26, { cls: picked.includes(k) ? 'picked' : '' })));
  // thin lines between the squares, so a child can count them
  const lines = [];
  for (let r = 1; r < h; r++) lines.push(`M0 ${r * 100}H${w * 100}`);
  for (let c = 1; c < w; c++) lines.push(`M${c * 100} 0V${h * 100}`);
  parts.push(`<path d="${lines.join('')}" stroke="#b9d79d" stroke-width="2"/>`);
  return `<svg class="cd-garden" viewBox="0 0 ${w * 100} ${h * 100}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${parts.join('')}</svg>`;
}

/** Egeltje on the board (looks right; the game mirrors and tilts it for the other ways). */
export const hogPicture = () => hogSvg({ cls: 'cd-hog-pic' });

// ---------- the tile, the menu, the how-to cards ----------

const miniCard = (x, y, kind, s = 22) => {
  const col = CARD[kind];
  const path = kind === 'loop' ? LOOP_PATH : kind === 'H' ? HOP_PATH : arrowPath(kind);
  return `<g transform="translate(${x} ${y})"><rect width="${s}" height="${s}" rx="${s * 0.22}" fill="${col.tint}" stroke="${col.ink}" stroke-width="1.6"/><g transform="translate(${s * 0.12} ${s * 0.12}) scale(${((s * 0.76) / 24).toFixed(3)})" color="${col.ink}" fill="${col.ink}">${path}</g></g>`;
};

/** The home tile: a little garden with Egeltje and an apple, and two arrow cards under it. */
export function tileSvg() {
  return `<svg class="cd-tile-svg" viewBox="0 0 120 104" aria-hidden="true">
    <rect x="6" y="6" width="108" height="56" rx="12" fill="${GARDEN.grass}"/>
    <path d="M42 6v56M78 6v56" stroke="#b9d79d" stroke-width="1.5"/>
    <g transform="translate(6 12) scale(.56)">${inner(hogSvg())}</g>
    ${appleSvg(96, 36, 13)}
    <path d="M46 34h24" stroke="${HOG.spines}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 6"/>
    ${miniCard(26, 70, 'R', 28)}${miniCard(62, 70, 'R', 28)}
  </svg>`;
}

/** The menu picture of a set: t1 two arrows, t2 apples, t3 Herhaal, t4 the jump card over a puddle. */
export function setSvg(set) {
  const garden = `<rect x="4" y="6" width="112" height="44" rx="10" fill="${GARDEN.grass}"/>`;
  const hog = `<g transform="translate(6 10) scale(.5)">${inner(hogSvg())}</g>`;
  let rest = '';
  if (set === 't1') rest = `${appleSvg(98, 30, 12)}${miniCard(36, 56, 'R')}${miniCard(62, 56, 'R')}`;
  else if (set === 't2') rest = `${appleSvg(66, 30, 11)}${appleSvg(98, 30, 11)}${miniCard(24, 56, 'R')}${miniCard(50, 56, 'U')}${miniCard(76, 56, 'R')}`;
  else if (set === 't3') rest = `${appleSvg(98, 30, 12)}${miniCard(30, 56, 'loop')}${[0, 1, 2].map((k) => `<circle cx="${60 + k * 7}" cy="67" r="2.6" fill="${CARD.loop.ink}"/>`).join('')}${miniCard(80, 56, 'R')}`;
  else rest = `<g transform="translate(52 6) scale(.42)">${puddleSquare(0, 0)}</g>${appleSvg(100, 30, 11)}${miniCard(36, 56, 'R')}${miniCard(62, 56, 'H')}`;
  return `<svg class="cd-set-svg" viewBox="0 0 120 82" aria-hidden="true">${garden}${hog}${rest}</svg>`;
}

/** The how-to picture: Egeltje, two squares, an apple, and the two arrow cards that walk there. */
export function howSvg() {
  return `<svg viewBox="0 0 200 130" aria-hidden="true">
    <rect x="10" y="8" width="180" height="62" rx="12" fill="${GARDEN.grass}"/>
    <path d="M70 8v62M130 8v62" stroke="#b9d79d" stroke-width="2"/>
    <g transform="translate(12 12) scale(.82)">${inner(hogSvg())}</g>
    <g transform="translate(74 10) scale(.58)">${pawSquare(0, 0, 0)}</g>
    ${appleSvg(160, 42, 20)}
    ${miniCard(58, 82, 'R', 36)}${miniCard(106, 82, 'R', 36)}
  </svg>`;
}
