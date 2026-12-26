// Elastiekjesbord's drawings, all in code and all our own: a light wooden board with round pins, the rubber bands
// (four colours, each with its own line too: solid, long dashes, dots, dash-dot, so they differ without colour), the
// help (an orange ring round the next pin, the shape as an orange dotted line), the grey half and the dotted mirror
// line of a mirror round, the menu pictures and the home tile. Presentation attributes only, no ids or text.
// A board of n x n pins is drawn in board units: pin [x, y] sits at (x, y), the board from -0.5 to n - 0.5.

const WOOD = '#f1d9ae';
const WOOD_EDGE = '#c99a5e';
const GRAIN = '#e6c895';
const PIN = '#fbf8f2';
const PIN_EDGE = '#7a5430';
const INK = '#28245c';
const HELP = '#e0761c';
const GIVEN = '#8d8378';

/** Each colour's stroke and its own line: solid, long dashes, dots, dash-dot (lengths in board units). */
export const BAND = Object.freeze({
  red: Object.freeze({ stroke: '#cf3a35', dash: '' }),
  blue: Object.freeze({ stroke: '#2462c4', dash: '0.42 0.2' }),
  green: Object.freeze({ stroke: '#23813d', dash: '0.01 0.22' }),
  purple: Object.freeze({ stroke: '#7a45c0', dash: '0.38 0.14 0.01 0.14' }),
});
const W = 0.15; // a band's width

const pts = (list) => list.map((p) => `${+p[0].toFixed(3)},${+p[1].toFixed(3)}`).join(' ');

function bandSvg(band, { lifted = false } = {}) {
  const st = BAND[band.colour] || BAND.red;
  const dash = st.dash ? ` stroke-dasharray="${st.dash}"` : '';
  const halo = lifted ? `<polyline points="${pts(band.closed ? [...band.pins, band.pins[0]] : band.pins)}" fill="none" stroke="#fff" stroke-width="${W * 2.6}" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>` : '';
  if (band.closed) {
    return `<g class="ek-band">${halo}<polygon points="${pts(band.pins)}" fill="${st.stroke}" fill-opacity="0.13" stroke="${st.stroke}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"${dash}/></g>`;
  }
  const first = band.pins[0];
  return `<g class="ek-band open">${halo}<circle cx="${first[0]}" cy="${first[1]}" r="0.27" fill="none" stroke="${st.stroke}" stroke-width="0.07" stroke-dasharray="0.12 0.08"/>${band.pins.length > 1 ? `<polyline points="${pts(band.pins)}" fill="none" stroke="${st.stroke}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"${dash}/>` : ''}</g>`;
}

/** The wooden board with its pins. */
function woodSvg(n) {
  let grain = '';
  for (let k = 0; k < n; k++) grain += `<path d="M-0.4 ${(k + 0.05).toFixed(2)}q${(n / 2).toFixed(2)} 0.12 ${(n - 0.2).toFixed(2)} 0" fill="none" stroke="${GRAIN}" stroke-width="0.05"/>`;
  return `<rect x="-0.5" y="-0.5" width="${n}" height="${n}" rx="0.34" fill="${WOOD}" stroke="${WOOD_EDGE}" stroke-width="0.08"/>${grain}`;
}
function pinsSvg(n) {
  let s = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) s += `<circle cx="${x + 0.03}" cy="${y + 0.05}" r="0.13" fill="${PIN_EDGE}" opacity="0.35"/><circle cx="${x}" cy="${y}" r="0.12" fill="${PIN}" stroke="${PIN_EDGE}" stroke-width="0.045"/>`;
  return s;
}

/**
 * The whole board: wood, the grey half and the mirror line (`given`, `axis`), the bands (`lifted`: true while the take-away tool
 * is on, every band shown lifted with a white edge), the live stretch from the open band's last pin to the finger (`live` [x, y]),
 * the help: the shape as an orange dotted line (`ghost`) and an orange ring round the next pin (`hint`; with `release`
 * a second dashed ring: a pin to tap so the band lets go of it), and where the
 * band lands when the finger is lifted now (`land` { pin, colour }: a ring in the band's colour round that pin).
 */
export function boardSvg(n, bands, { given = null, axis = null, live = null, hint = null, release = false, ghost = null, lifted = false, land = null } = {}) {
  let s = woodSvg(n);
  if (axis !== null) s += `<path d="M${axis} -0.42V${n - 0.58}" stroke="${INK}" stroke-width="0.06" stroke-dasharray="0.16 0.12" opacity="0.75"/>`;
  if (given) s += `<polygon points="${pts(given)}" fill="${GIVEN}" fill-opacity="0.3" stroke="${GIVEN}" stroke-width="0.12" stroke-linejoin="round"/>`;
  if (ghost) s += `<polygon points="${pts(ghost)}" fill="none" stroke="${HELP}" stroke-width="0.08" stroke-dasharray="0.02 0.16" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += pinsSvg(n);
  bands.forEach((b) => (s += bandSvg(b, { lifted })));
  const open = bands.find((b) => !b.closed);
  if (open && live) {
    const st = BAND[open.colour] || BAND.red;
    const last = open.pins[open.pins.length - 1];
    s += `<line x1="${last[0]}" y1="${last[1]}" x2="${+live[0].toFixed(3)}" y2="${+live[1].toFixed(3)}" stroke="${st.stroke}" stroke-width="${W * 0.8}" stroke-linecap="round" opacity="0.8"/>`;
  }
  if (land) {
    const st = BAND[land.colour] || BAND.red;
    s += `<circle class="ek-land" cx="${land.pin[0]}" cy="${land.pin[1]}" r="0.4" fill="${st.stroke}" fill-opacity="0.14" stroke="${st.stroke}" stroke-width="0.07"/>`;
  }
  // the help's ring; round a pin to let go of, a second dashed ring outside it (tap there: the band comes off)
  if (hint) s += `<circle class="ek-glow" cx="${hint[0]}" cy="${hint[1]}" r="0.32" fill="none" stroke="${HELP}" stroke-width="0.1"/>${release ? `<circle class="ek-glow" cx="${hint[0]}" cy="${hint[1]}" r="0.46" fill="none" stroke="${HELP}" stroke-width="0.06" stroke-dasharray="0.1 0.09"/>` : ''}`;
  return `<svg class="ek-board-svg" viewBox="-0.5 -0.5 ${n} ${n}" aria-hidden="true">${s}</svg>`;
}

/** A shape drawn small on its own little board (the round's example, menu pictures). */
export function shapeSvg(shape, n, { colour = 'blue', given = null, axis = null, cls = 'ek-shape-svg' } = {}) {
  let s = woodSvg(n) + pinsSvg(n);
  if (axis !== null) s += `<path d="M${axis} -0.42V${n - 0.58}" stroke="${INK}" stroke-width="0.07" stroke-dasharray="0.16 0.12" opacity="0.75"/>`;
  if (given) s += `<polygon points="${pts(given)}" fill="${GIVEN}" fill-opacity="0.3" stroke="${GIVEN}" stroke-width="0.14" stroke-linejoin="round"/>`;
  if (shape) s += bandSvg({ pins: shape, closed: true, colour });
  return `<svg class="${cls}" viewBox="-0.5 -0.5 ${n} ${n}" aria-hidden="true">${s}</svg>`;
}

/** A colour's swatch: a short piece of band in its colour and its own line. */
export function swatchSvg(colour) {
  const st = BAND[colour] || BAND.red;
  const dash = st.dash ? ` stroke-dasharray="${st.dash.split(' ').map((v) => +(v * 20).toFixed(2)).join(' ')}"` : '';
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff" stroke="${st.stroke}" stroke-width="2"/><path d="M8 26q12-16 24-8" fill="none" stroke="${st.stroke}" stroke-width="4.5" stroke-linecap="round"${dash}/></svg>`;
}

/** The buttons' pictures. */
export const UNDO_PATH = '<path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
export const TAKE_PATH = '<path d="M4 18.5 9 13l5 4.5 5.5-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 9.5V3M9 5.6 12 2.6l3 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
export const BULB_PATH = '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
export const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

const TIER_ART = {
  t1: () => shapeSvg([[1, 1], [3, 1], [3, 3], [1, 3]], 5, { colour: 'red' }),
  t2: () => shapeSvg([[1, 2], [3, 0], [5, 2], [5, 5], [1, 5]], 7, { colour: 'blue' }),
  t3: () => shapeSvg([[3, 1], [4, 0], [5, 0], [6, 1], [6, 3], [3, 6]], 7, { colour: 'purple', given: [[3, 1], [2, 0], [1, 0], [0, 1], [0, 3], [3, 6]], axis: 3 }),
};
/** The picture of an age's rounds in the menu. */
export const tierSvg = (tier) => (TIER_ART[tier] || TIER_ART.t1)();

/** Vrij spelen's pictures: a small board and a big one with a few bands. */
export function freeSvg(size) {
  if (size === 's9') {
    const bands = [
      { pins: [[1, 1], [4, 1], [1, 4]], closed: true, colour: 'red' },
      { pins: [[3, 3], [7, 3], [7, 7], [3, 7]], closed: true, colour: 'blue' },
      { pins: [[5, 0], [8, 2], [6, 4]], closed: true, colour: 'green' },
    ];
    return `<svg class="ek-shape-svg" viewBox="-0.5 -0.5 9 9" aria-hidden="true">${woodSvg(9)}${pinsSvg(9)}${bands.map((b) => bandSvg(b)).join('')}</svg>`;
  }
  const bands = [
    { pins: [[0, 3], [2, 1], [4, 3]], closed: true, colour: 'green' },
    { pins: [[1, 0], [3, 0], [3, 4], [1, 4]], closed: true, colour: 'red' },
  ];
  return `<svg class="ek-shape-svg" viewBox="-0.5 -0.5 5 5" aria-hidden="true">${woodSvg(5)}${pinsSvg(5)}${bands.map((b) => bandSvg(b)).join('')}</svg>`;
}

/** The how-to picture: a band stretched from pin to pin and back to its first pin. */
export function howSvg() {
  const n = 4;
  const band = { pins: [[0, 2], [1, 0], [3, 0], [3, 2]], closed: false, colour: 'red' };
  return `<svg class="ek-how-svg" viewBox="-0.5 -0.5 ${n} ${n}" aria-hidden="true">${woodSvg(n)}${pinsSvg(n)}${bandSvg(band)}<path d="M2.8 2.6Q1.6 3.3 0.35 2.45" fill="none" stroke="${INK}" stroke-width="0.07" stroke-dasharray="0.12 0.1" stroke-linecap="round"/><path d="M0.55 2.25 0.3 2.45 0.6 2.62" fill="none" stroke="${INK}" stroke-width="0.07" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** The home tile: a wooden board with a red triangle and a blue square (dashed) round the pins. */
export function tileSvg() {
  const bands = [
    { pins: [[0, 3], [2, 0], [3, 3]], closed: true, colour: 'red' },
    { pins: [[1, 1], [4, 1], [4, 4], [1, 4]], closed: true, colour: 'blue' },
  ];
  return `<svg class="ek-tile-svg" viewBox="-0.5 -0.5 5 5" aria-hidden="true">${woodSvg(5)}${pinsSvg(5)}${bands.map((b) => bandSvg(b)).join('')}</svg>`;
}
