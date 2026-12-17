// Schuifpuzzel's drawings, all in code: the home tile (a little picture of our own cut in 3 by 3, one square
// sliding into the gap), the age cards (a board with its gap), the how-to picture and the buttons' icons. The
// pictures to slide are Legpuzzel's scenes (web/games/legpuzzel/pictures.js). No ids, url(#), <use> or text.

const INK = '#3a2f6b';
const n = (v) => Math.round(v * 10) / 10;

/** A small scene of our own for the tile and the how-to card: sky, sun, a hill with a tree and a flower. */
function miniScene(s) {
  return (
    `<rect width="${s}" height="${s}" fill="#bfe6ff"/>` +
    `<circle cx="${n(s * 0.78)}" cy="${n(s * 0.22)}" r="${n(s * 0.11)}" fill="#ffd23f" stroke="#f0a020" stroke-width="${n(s * 0.015)}"/>` +
    `<ellipse cx="${n(s * 0.26)}" cy="${n(s * 0.2)}" rx="${n(s * 0.16)}" ry="${n(s * 0.06)}" fill="#fff"/>` +
    `<path d="M0 ${n(s * 0.62)}Q${n(s * 0.35)} ${n(s * 0.46)} ${n(s * 0.62)} ${n(s * 0.6)}T${s} ${n(s * 0.56)}V${s}H0z" fill="#8fd16b"/>` +
    `<path d="M0 ${n(s * 0.8)}Q${n(s * 0.5)} ${n(s * 0.7)} ${s} ${n(s * 0.82)}V${s}H0z" fill="#6fbf4f"/>` +
    `<rect x="${n(s * 0.2)}" y="${n(s * 0.42)}" width="${n(s * 0.06)}" height="${n(s * 0.2)}" fill="#a8652f" stroke="${INK}" stroke-width="${n(s * 0.012)}"/>` +
    `<circle cx="${n(s * 0.23)}" cy="${n(s * 0.38)}" r="${n(s * 0.13)}" fill="#4fa457" stroke="${INK}" stroke-width="${n(s * 0.012)}"/>` +
    `<circle cx="${n(s * 0.68)}" cy="${n(s * 0.78)}" r="${n(s * 0.05)}" fill="#ff7eb6" stroke="${INK}" stroke-width="${n(s * 0.012)}"/>` +
    `<circle cx="${n(s * 0.68)}" cy="${n(s * 0.78)}" r="${n(s * 0.018)}" fill="#ffd23f"/>`
  );
}

/**
 * The scene cut into cols × rows squares, `gap` (a place) empty, the square at `moving` drawn shifted by
 * (dx, dy) of a square toward the gap. `pos` maps a place to the piece drawn there (identity by default).
 */
function cutScene({ size, cols, rows, gap, moving = -1, dx = 0, dy = 0, pos = null, scene = miniScene }) {
  const cell = size / cols;
  const pad = cell * 0.04;
  const inner = scene(size);
  let out = '';
  for (let p = 0; p < cols * rows; p++) {
    if (p === gap) continue;
    const piece = pos ? pos[p] : p;
    const pc = piece % cols;
    const pr = Math.floor(piece / cols);
    let x = (p % cols) * cell;
    let y = Math.floor(p / cols) * cell;
    if (p === moving) {
      x += dx * cell;
      y += dy * cell;
    }
    out +=
      `<svg x="${n(x + pad)}" y="${n(y + pad)}" width="${n(cell - 2 * pad)}" height="${n(cell - 2 * pad)}" viewBox="${n(pc * cell + pad)} ${n(pr * cell + pad)} ${n(cell - 2 * pad)} ${n(cell - 2 * pad)}">${inner}</svg>` +
      `<rect x="${n(x + pad)}" y="${n(y + pad)}" width="${n(cell - 2 * pad)}" height="${n(cell - 2 * pad)}" rx="${n(cell * 0.06)}" fill="none" stroke="#fff" stroke-width="${n(cell * 0.04)}"/>`;
  }
  const gx = (gap % cols) * cell;
  const gy = Math.floor(gap / cols) * cell;
  return `<rect x="${n(gx + pad)}" y="${n(gy + pad)}" width="${n(cell - 2 * pad)}" height="${n(cell - 2 * pad)}" rx="${n(cell * 0.06)}" fill="#e9e4f7"/>${out}`;
}

/** The home tile: our little picture in 3 by 3, the gap bottom right, the square left of it half slid in. */
export function tileSvg() {
  const s = 96;
  return `<svg class="sf-tile-svg" viewBox="-4 -4 104 104" aria-hidden="true"><rect x="-4" y="-4" width="104" height="104" rx="14" fill="${INK}"/>${cutScene({ size: s, cols: 3, rows: 3, gap: 8, moving: 7, dx: 0.45 })}</svg>`;
}

/** An age card: a board of cols × rows with its gap, two squares in another place. */
export function ageArt(age) {
  const cols = age === 'a8' ? 4 : 3;
  const s = 54 / cols;
  const N = cols * cols;
  const swapped = age === 'a3' ? [N - 2] : age === 'a6' ? [1, 4, N - 2] : [2, 5, 9, N - 2];
  let out = '';
  for (let p = 0; p < N; p++) {
    if (p === N - 1) {
      out += `<rect x="${n((p % cols) * s + 1)}" y="${n(Math.floor(p / cols) * s + 1)}" width="${n(s - 2)}" height="${n(s - 2)}" rx="2" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 2"/>`;
      continue;
    }
    const odd = swapped.includes(p);
    out += `<rect x="${n((p % cols) * s + 1)}" y="${n(Math.floor(p / cols) * s + 1)}" width="${n(s - 2)}" height="${n(s - 2)}" rx="2" fill="${odd ? '#ffd23f' : (Math.floor(p / cols) + (p % cols)) % 2 ? '#8fd0ff' : '#b9e1ff'}" stroke="${INK}" stroke-width="1.4"/>`;
  }
  return `<svg class="sf-age-svg" viewBox="-2 -2 58 58" aria-hidden="true">${out}</svg>`;
}

/** The how-to card: the little picture with an arrow, the square sliding into the gap. */
export function howSvg() {
  const s = 120;
  const arrow = `<path d="M${n(s * 0.48)} ${n(s * 0.835)}h${n(s * 0.3)}" stroke="#f08a2c" stroke-width="5" stroke-linecap="round"/><path d="M${n(s * 0.8)} ${n(s * 0.835)}l-10 -8v16z" fill="#f08a2c"/>`;
  return `<svg class="sf-how-svg" viewBox="-4 -4 128 128" aria-hidden="true"><rect x="-4" y="-4" width="128" height="128" rx="14" fill="${INK}"/>${cutScene({ size: s, cols: 3, rows: 3, gap: 8, moving: 7, dx: 0.2 })}${arrow}</svg>`;
}

export const EYE = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>';
export const BULB = '<path d="M12 2.8a6.6 6.6 0 0 0-4 11.9c.7.6 1.1 1.4 1.1 2.3v.6h5.8V17c0-.9.4-1.7 1.1-2.3A6.6 6.6 0 0 0 12 2.8z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M9.4 20.2h5.2M10.4 22.4h3.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
/** Little numbers: a square with a 1 in its corner (a path, no text). */
export const NUMS = '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7 8.5l2-1.5v7.5M7 14.5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
export const SHUFFLE = '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';
