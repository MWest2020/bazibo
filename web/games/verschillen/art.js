// Zoek de verschillen's own drawings, all in code: the home tile (two little pictures side by side, one thing different,
// a ring round it in both), the age cards (as many dots as differences), the how-to picture and the light bulb of the
// hint. The pictures to compare are Verhalen's scenes (web/games/verhalen/art.js). No ids, url(#), <use> or text.

const INK = '#28245c';
const RING = '#4f43c4';
const n = (v) => Math.round(v * 10) / 10;

/** A little picture of our own at (x, y), w wide (4:3): sky, sun, a hill, a tree, a bush; `diff` leaves the bush out. */
function mini(x, y, w, { bush = true, sun = true } = {}) {
  const h = (w * 3) / 4;
  const s = w / 100;
  const X = (v) => n(x + v * s);
  const Y = (v) => n(y + v * s);
  return (
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(8 * s)}" fill="#cfe8ff" stroke="${INK}" stroke-width="${n(2.4 * s)}"/>` +
    (sun ? `<circle cx="${X(78)}" cy="${Y(18)}" r="${n(9 * s)}" fill="#ffd166" stroke="${INK}" stroke-width="${n(2 * s)}"/>` : '') +
    `<path d="M${X(1.2)} ${Y(52)}Q${X(40)} ${Y(38)} ${X(98.8)} ${Y(50)}V${Y(70)}a${n(6.8 * s)} ${n(6.8 * s)} 0 0 1 ${n(-6.8 * s)} ${n(4 * s)}H${X(8)}a${n(6.8 * s)} ${n(6.8 * s)} 0 0 1 ${n(-6.8 * s)} ${n(-4 * s)}z" fill="#9fd67a" stroke="${INK}" stroke-width="${n(2 * s)}"/>` +
    `<rect x="${X(22)}" y="${Y(30)}" width="${n(5 * s)}" height="${n(18 * s)}" fill="#a0703f" stroke="${INK}" stroke-width="${n(1.6 * s)}"/>` +
    `<circle cx="${X(24.5)}" cy="${Y(26)}" r="${n(12 * s)}" fill="#6cbf5a" stroke="${INK}" stroke-width="${n(2 * s)}"/>` +
    (bush ? `<ellipse cx="${X(66)}" cy="${Y(52)}" rx="${n(11 * s)}" ry="${n(8 * s)}" fill="#4bbf6a" stroke="${INK}" stroke-width="${n(2 * s)}"/>` : '')
  );
}

/** A found mark: a ring and a tick, as in the game (a shape, never a colour only). */
function found(cx, cy, r) {
  return (
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="#fff" stroke-width="${n(r * 0.42)}"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${RING}" stroke-width="${n(r * 0.22)}"/>`
  );
}

/** The home tile: two little pictures, the bush gone in the second, a ring there in both. */
export function tileSvg() {
  // two pictures as two cards, the second over the first a little lower and to the right
  const [ax, ay, bx, by, w] = [2, 4, 30, 42, 70];
  return `<svg class="vd-tile-svg" viewBox="0 0 104 100" aria-hidden="true">${mini(ax, ay, w)}${found(ax + 0.66 * w, ay + 0.52 * w, 10)}${mini(bx, by, w, { bush: false })}${found(bx + 0.66 * w, by + 0.52 * w, 10)}</svg>`;
}

/** An age card: as many dots as the puzzles have differences (3, 5, 7), in rows as in the design. */
export function ageArt(age) {
  const count = age === 'a3' ? 3 : age === 'a6' ? 5 : 7;
  const rows = count === 3 ? [1, 2] : count === 5 ? [2, 3] : [3, 4];
  let out = '';
  rows.forEach((k, r) => {
    for (let i = 0; i < k; i++) {
      const cx = 50 + (i - (k - 1) / 2) * 20;
      const cy = 34 + r * 20;
      out += `<circle cx="${n(cx)}" cy="${n(cy)}" r="8" fill="#2a8f88" stroke="${INK}" stroke-width="2.4"/>`;
    }
  });
  return `<svg class="vd-age-svg" viewBox="0 0 100 80" aria-hidden="true">${out}</svg>`;
}

/** The how-to picture: the two pictures, a finger tapping the bush in the first, the rings in both. */
export function howSvg() {
  return `<svg class="vd-how-svg" viewBox="0 0 230 110" aria-hidden="true">${mini(6, 10, 106)}${mini(118, 10, 106, { bush: false })}${found(6 + 66 * 1.06, 10 + 52 * 1.06, 15)}${found(118 + 66 * 1.06, 10 + 52 * 1.06, 15)}<g transform="translate(${n(6 + 70 * 1.06)} ${n(10 + 60 * 1.06)}) rotate(-18)"><path d="M0 0c-3 0-5 2-5 5v22c-4-3-9-2-10 2-1 3 1 5 3 7l12 13c2 2 4 3 7 3h9c5 0 9-4 9-9V25c0-3-2-5-5-5s-4 2-4 4c0-3-2-5-5-5s-4 2-4 4c0-3-2-5-5-5-1 0-2 0-2 1V5c0-3-2-5-5-5z" fill="#ffe0c2" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g></svg>`;
}

/** The light bulb of the hint (24 x 24, currentColor). */
export const BULB = '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
/** A new puzzle (24 x 24): the round arrow, as Schuifpuzzel's. */
export const AGAIN = '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';
