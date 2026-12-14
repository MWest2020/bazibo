// Lachspiegel's pictures, SVG drawn in code (CREDITS.md): the home tile (a fairground mirror on its foot with a
// funny face in it), one small picture per effect (the same friendly face, bent the way that effect bends it)
// and the mirror on the parent's card. No ids, url(#), <use>, style attributes or text (AGENTS.md).

const INK = '#2b2340';
const FACE = '#ffd76a';
const CHEEK = '#ff9fae';

/** Eyes and a smile on a face whose middle is (cx, cy) and size r (a plain round face). */
function features(cx, cy, r, { wide = 1, tall = 1 } = {}) {
  const ex = r * 0.38 * wide;
  const ey = r * 0.22 * tall;
  const er = Math.max(1.6, r * 0.14);
  const m = r * 0.42 * wide;
  return (
    `<circle cx="${cx - ex}" cy="${cy - ey}" r="${er}" fill="${INK}"/>` +
    `<circle cx="${cx + ex}" cy="${cy - ey}" r="${er}" fill="${INK}"/>` +
    `<circle cx="${cx - ex - er * 0.4}" cy="${cy - ey - er * 0.4}" r="${er * 0.35}" fill="#fff"/>` +
    `<circle cx="${cx + ex - er * 0.4}" cy="${cy - ey - er * 0.4}" r="${er * 0.35}" fill="#fff"/>` +
    `<ellipse cx="${cx - ex * 1.25}" cy="${cy + r * 0.2 * tall}" rx="${r * 0.16}" ry="${r * 0.1}" fill="${CHEEK}"/>` +
    `<ellipse cx="${cx + ex * 1.25}" cy="${cy + r * 0.2 * tall}" rx="${r * 0.16}" ry="${r * 0.1}" fill="${CHEEK}"/>` +
    `<path d="M${cx - m} ${cy + r * 0.28 * tall}q${m} ${r * 0.42 * tall} ${m * 2} 0" fill="none" stroke="${INK}" stroke-width="${Math.max(1.6, r * 0.1)}" stroke-linecap="round"/>`
  );
}

/** A wavy circle as a path: radius r, `n` bumps of height `a`. */
function wobblyCircle(cx, cy, r, n, a, rot = 0) {
  const pts = [];
  const steps = 72;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const rr = r + a * Math.sin(n * t + rot);
    pts.push(`${(cx + rr * Math.cos(t)).toFixed(1)} ${(cy + rr * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// Each effect's picture: its own frame colour and its own shape, so no two look alike (AGENTS.md: pictures in a
// set differ by shape and colour).
const FRAME = Object.freeze({
  wiebel: '#ef6aa8',
  bol: '#3a7bd5',
  golf: '#1fa39a',
  knijp: '#f08a24',
  rek: '#3f9b3a',
  tweeling: '#7a5cd6',
  draaikolk: '#d8463c',
});

const PICS = Object.freeze({
  // Pudding: the face's edge wobbles
  wiebel: () => `<path d="${wobblyCircle(24, 25, 15, 6, 2.2)}" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/>${features(24, 25, 14)}`,
  // Ballonhoofd: a big round head on a tiny neck, with a balloon's knot
  bol: () =>
    `<path d="M22 44h4l-1-4h-2z" fill="${FACE}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<circle cx="24" cy="21" r="18" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/>${features(24, 21, 18, { wide: 1.15 })}`,
  // Golven: the face cut in bands that slide left and right
  golf: () => {
    const bands = [-6, 4, -3, 5, -5];
    let s = '';
    bands.forEach((dx, i) => {
      s += `<rect x="${9 + dx}" y="${9 + i * 6.4}" width="30" height="6.6" rx="3" fill="${FACE}"/>`;
    });
    return `${s}${features(24 + 2, 24, 13)}<path d="M6 42q4-3 8 0t8 0 8 0 8 0 8 0" fill="none" stroke="#7fd3e6" stroke-width="2.2" stroke-linecap="round"/>`;
  },
  // Deukje: pinched in at the middle, an hourglass of a face
  knijp: () =>
    `<path d="M10 8q14-6 28 0q-2 9-8 16q6 7 8 16q-14 6-28 0q2-9 8-16q-6-7-8-16z" fill="${FACE}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` +
    features(24, 22, 10, { wide: 0.9 }),
  // Elastiek: a very tall face
  rek: () => `<ellipse cx="24" cy="24" rx="10" ry="21" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/>${features(24, 22, 10, { tall: 2.6 })}`,
  // Tweeling: two faces, the second the mirror image of the first
  tweeling: () =>
    `<circle cx="14" cy="24" r="11" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/>${features(14, 24, 11)}` +
    `<circle cx="34" cy="24" r="11" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/>${features(34, 24, 11)}` +
    `<path d="M24 8v32" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 2"/>`,
  // Draaikolk: a face turned in a swirl
  draaikolk: () =>
    `<circle cx="24" cy="24" r="17" fill="${FACE}" stroke="${INK}" stroke-width="1.6"/>` +
    `<path d="M24 24m-2 0a2 2 0 1 1 4 0a5 5 0 1 1 -9 -1a9 9 0 1 1 14 6" fill="none" stroke="#e0a400" stroke-width="2" stroke-linecap="round"/>` +
    `<g transform="rotate(-28 24 24)">${features(24, 24, 15)}</g>`,
});

/** The picture of effect `id`: the face bent that way in a rounded frame of its own colour. */
export function effectSvg(id) {
  const frame = FRAME[id] || INK;
  const pic = PICS[id] ? PICS[id]() : '';
  return `<svg class="lsp-fx-svg" viewBox="0 0 48 48" aria-hidden="true"><rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#fff" stroke="${frame}" stroke-width="3"/>${pic}</svg>`;
}

/** The fairground mirror: an oval glass in a wooden frame on a foot, a funny (stretched, wobbly) face in it. */
function mirror({ face = true } = {}) {
  return (
    `<path d="M50 84v10M38 96h24" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/>` +
    `<ellipse cx="50" cy="44" rx="31" ry="42" fill="#c98a4b" stroke="#8a5a34" stroke-width="3"/>` +
    `<ellipse cx="50" cy="44" rx="24" ry="35" fill="#d9f1fb"/>` +
    `<path d="M33 22q4-8 12-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    (face
      ? `<path d="${wobblyCircle(50, 46, 15, 5, 1.8, 0.6)}" transform="matrix(1 0 0 1.45 0 -20.7)" fill="${FACE}" stroke="${INK}" stroke-width="1.4"/>` +
        features(50, 44, 13, { tall: 1.9, wide: 0.95 })
      : '') +
    `<circle cx="27" cy="18" r="2.4" fill="#ffd23f"/><circle cx="74" cy="22" r="2.4" fill="#ef6aa8"/><circle cx="22" cy="58" r="2.4" fill="#3a7bd5"/><circle cx="78" cy="62" r="2.4" fill="#3f9b3a"/>`
  );
}

/** The home tile. */
export function tileSvg() {
  return `<svg class="lsp-tile-svg" viewBox="0 0 100 100" aria-hidden="true">${mirror()}</svg>`;
}

/** The picture on the parent's card before the camera. */
export const GATE_ART = `<svg class="lsp-gate-art" viewBox="0 0 100 100" aria-hidden="true">${mirror({ face: false })}<path d="M42 40h16a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H42a3 3 0 0 1-3-3V43a3 3 0 0 1 3-3zm3-3h10l2 3H43z" fill="${INK}"/><circle cx="50" cy="48" r="4.6" fill="#d9f1fb"/></svg>`;
