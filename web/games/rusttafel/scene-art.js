// The pictures of Rusttafel's Vijver, Lichtjes and Kleurenwind as data (our own art, in Bazibo's sticker style: ink
// #28245c round an object, flat fills, one white shine), and a small painter that draws such a picture onto a canvas
// with Path2D (synchronous: no image to load). No ids, no url(#), no styles, no text. scenes.js makes the sprites.

export const INK = '#28245c';
const TAU = Math.PI * 2;

/**
 * Paints a piece of SVG (only g, path, rect, circle and ellipse; fill, stroke, stroke-width, stroke-linecap, stroke-linejoin
 * and opacity as presentation attributes, inherited from a g) onto `ctx`. `line`: every stroke width times this (so an
 * outline keeps its width in CSS px whatever the picture's scale).
 */
export function paintSvg(ctx, markup, line = 1) {
  const stack = [{ fill: '#000', stroke: 'none', sw: 1, cap: 'butt', join: 'miter', op: 1 }];
  const tags = /<(\/?)(g|path|circle|ellipse|rect)\b([^>]*)>/g;
  let m;
  while ((m = tags.exec(markup))) {
    if (m[1]) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const at = {};
    for (const a of m[3].matchAll(/([a-z-]+)="([^"]*)"/g)) at[a[1]] = a[2];
    const up = stack[stack.length - 1];
    const st = {
      fill: at.fill ?? up.fill,
      stroke: at.stroke ?? up.stroke,
      sw: at['stroke-width'] !== undefined ? +at['stroke-width'] : up.sw,
      cap: at['stroke-linecap'] ?? up.cap,
      join: at['stroke-linejoin'] ?? up.join,
      op: up.op * (at.opacity !== undefined ? +at.opacity : 1),
    };
    if (m[2] === 'g') {
      if (!/\/\s*$/.test(m[3])) stack.push(st);
      continue;
    }
    let p;
    if (m[2] === 'path') p = new Path2D(at.d || '');
    else if (m[2] === 'rect') {
      const [x, y, w, h] = [+(at.x || 0), +(at.y || 0), +(at.width || 0), +(at.height || 0)];
      const r = Math.min(+(at.rx || 0), w / 2, h / 2);
      p = new Path2D(`M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`);
    } else {
      p = new Path2D();
      const rx = +(at.r ?? at.rx ?? 0);
      const ry = +(at.r ?? at.ry ?? 0);
      p.ellipse(+(at.cx || 0), +(at.cy || 0), rx, ry, 0, 0, TAU);
    }
    ctx.globalAlpha = st.op;
    if (st.fill !== 'none') {
      ctx.fillStyle = st.fill;
      ctx.fill(p);
    }
    if (st.stroke !== 'none') {
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = st.sw * line;
      ctx.lineCap = st.cap;
      ctx.lineJoin = st.join;
      ctx.stroke(p);
    }
  }
  ctx.globalAlpha = 1;
}

/** A colour a step darker (for a vein in a leaf's own hue). */
export function tone(hex, k = 0.72) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

// ---------- Vijver ----------

export const POND = Object.freeze({
  water: '#9ed8f5',
  deep: '#7fcaf0',
  lawn: '#a7dc92',
  grass: '#86c472',
  lip: '#f1dfb8',
  stone: '#e8e2d6',
  pad: '#7cc47a',
  vein: '#4f9a55',
  padShade: '#6fbfea',
  petal: '#ff8fb1',
  petal2: '#ffd0e0',
  heart: '#ffd166',
});

/** The lily pads' sizes across (CSS px on a phone), in the order of createPond's places; the third carries the frog. */
export const PAD_SIZES = Object.freeze([84, 64, 104, 96, 68, 76]);
export const FROG_PAD = 2;

/** The fish, body and second colour. */
export const FISH_COLOURS = Object.freeze([
  ['#ff8a5b', '#fff6e0'],
  ['#ffc531', '#fff6e0'],
  ['#fff6e0', '#ff8a5b'],
  ['#ff8fb1', '#fff6e0'],
  ['#ffd166', '#f08a5e'],
  ['#a58cf0', '#fff6e0'],
  ['#fff6e0', '#ffc531'],
]);

/** A fish from above, heading +x, in a 48 x 32 box, its pivot at (26, 16); the tail apart (it wags about (13, 16)). */
export const FISH_BOX = Object.freeze({ w: 48, h: 32, px: 26, py: 16, tx: 13, ty: 16 });
export const fishTail = (c2) =>
  `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M13 16L2 6q4 10 0 20z" fill="${c2}"/></g>`;
export const fishBody = (c, c2) =>
  `<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">` +
  `<path d="M27 7q-5-6-10-3 4 2 4.5 5zM27 25q-5 6-10 3 4-2 4.5-5z" fill="${c2}"/>` +
  `<path d="M10 16C10 8 21 4.5 31 6c9 1.4 15 5.5 15 10s-6 8.6-15 10C21 27.500 10 24 10 16z" fill="${c}"/></g>` +
  `<path d="M17 13c3-3 9-2.5 10 2.5-1 5.5-7 6-10 3.500z" fill="${c2}"/>` +
  `<path d="M20 8.800q6-2.300 12-.6" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>` +
  `<circle cx="38.5" cy="10.8" r="2.9" fill="${INK}"/><circle cx="38.5" cy="21.2" r="2.9" fill="${INK}"/>` +
  `<circle cx="39.4" cy="9.9" r="1" fill="#ffffff"/><circle cx="39.4" cy="20.3" r="1" fill="#ffffff"/>` +
  `<circle cx="33.8" cy="9.600" r="2" fill="#ff8fb1" opacity="0.75"/><circle cx="33.8" cy="22.4" r="2" fill="#ff8fb1" opacity="0.75"/>`;

/** Mijn tuintje's frog (our own, garden-art.js kikker), sitting on (0, 0); its frame is -12.5..13 by -20.8..0. */
export const FROG_BOX = Object.freeze({ x0: -12.5, y0: -20.8, x1: 13, y1: 0 });
export const FROG =
  '<g stroke="#28245c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.8" cy="-15.5" r="3" fill="#7cc47a"/><path d="M-10,-4 C-11,-11 -5,-15 2,-15.5 C7,-16 11,-13 11.5,-9 C12,-5 8,-2 2,-1.5 L-7,-1.5 C-9,-1.5 -10,-2.5 -10,-4 Z" fill="#7cc47a"/><path d="M3,-10 C6.5,-10 9.5,-8.5 9.8,-5.8 C9.8,-3.5 6.8,-2.5 3.5,-2.5 C2,-4.5 2,-8 3,-10 Z" fill="#fff6e0" stroke="none"/><path d="M-9.5,-4.5 C-11,-9 -7.5,-11.5 -4,-10.5 C-1,-9.5 -0.5,-5.5 -3.5,-3.5 L-11,-1.5 L-5,-1.5" fill="#4f9a55"/><path d="M5,-7.5 L7,-2 L10,-1.5 M6.5,-10.5 Q9.2,-9.5 11,-11" fill="none"/><circle cx="3.8" cy="-16" r="3.3" fill="#7cc47a"/><circle cx="4.2" cy="-16" r="2" fill="#ffffff" stroke="none"/><circle cx="4.7" cy="-16" r="1.2" fill="#28245c" stroke="none"/><circle cx="5.1" cy="-16.5" r="0.45" fill="#ffffff" stroke="none"/><circle cx="8" cy="-15.5" r="1.9" fill="#ffffff" stroke="none"/><circle cx="8.2" cy="-15.5" r="1.2" fill="#28245c" stroke="none"/><circle cx="8.6" cy="-16" r="0.45" fill="#ffffff" stroke="none"/><circle cx="5.2" cy="-11.5" r="1.4" fill="#ff8fb1" opacity="0.55" stroke="none"/></g>';

// ---------- Lichtjes: Mijn tuintje's garden by night ----------

export const NIGHT = Object.freeze({
  sky: '#26315f',
  star: '#fff6d8',
  hillBack: '#34506a',
  hillFront: '#3d6b5c',
  lawn: '#477a5a',
  edge: '#3c6a4e',
  fence: '#7d6a58',
  grass: '#5d9a68',
  moon: '#fff1b8',
  moonRim: '#e6cf7a',
  cloud: '#8e9bc4',
  bol: '#4a86b8',
  bolEdge: '#2d5f8c',
});
/** The hills in Tuintje's 400 x 300 box (the lawn's line at y 120). */
export const HILL_BACK = 'M0 118Q60 84 130 104T260 96T400 108V130H0Z';
export const HILL_FRONT = 'M0 128Q90 104 190 118T400 116V140H0Z';
/** The stars' places in a 400 x 130 sky. */
export const STARS = Object.freeze([[24, 22], [62, 48], [96, 16], [138, 36], [176, 12], [214, 54], [248, 26], [284, 64], [318, 18], [352, 44], [386, 28], [44, 80], [160, 74], [270, 88], [120, 96], [338, 90], [200, 100], [70, 112], [306, 116], [232, 122]]);
/** Tuintje's moon and its thin cloud, in its 120 x 50 sky box (the moon's middle about (101, 19), 24 high). */
export const MOON = 'M104 7a12 12 0 1 0 8 21 10 10 0 1 1-8-21z';
export const THIN_CLOUD = 'M58 30a5 5 0 0 1 9-3 6 6 0 0 1 11 2 4 4 0 0 1 0 8H61a4 4 0 0 1-3-7z';

/** The lights: core, halo, rim. Five warm, three gold, two pink in every ten. */
export const LIGHT_HUES = Object.freeze([
  ['#fbffd0', '#f4ff9a', '#c9a94a'],
  ['#fff1b8', '#ffd166', '#c9a94a'],
  ['#ffe1ec', '#ff8fb1', '#c96a8c'],
]);
export const LIGHT_SCALES = Object.freeze([0.75, 1, 1.25]);

// ---------- Kleurenwind ----------

export const DAY = Object.freeze({ sky: '#eaf6fd', hill: '#d9efd0', hill2: '#cbe8c0', sun: '#ffd166', sunRim: '#f0b43c' });
/** Tuintje's two clouds: [path, x0, y0, width] in its sky box. */
export const CLOUDS = Object.freeze([
  ['M14 26a7 7 0 0 1 12-5 8 8 0 0 1 15 3 6 6 0 0 1 0 12H17a6 6 0 0 1-3-10z', 11, 15.5, 36],
  ['M58 14a5 5 0 0 1 9-3 6 6 0 0 1 11 2 4 4 0 0 1 0 8H61a4 4 0 0 1-3-7z', 56, 8, 26],
]);

/**
 * What rides the wind, the long axis along x, the middle at (0, 0): [outline, vein or shine, long axis in units].
 * A leaf has a vein in its own darker tone, a petal one white shine.
 */
export const LEAF_SHAPES = Object.freeze([
  ['M-10 0C-6-7 3-8 10 0 3 8-6 7-10 0z', 'M-7 0h13M-2 0l3-3M0 0l3 3', 20],
  ['M-9 0C-9-3-7-4-5.500-3C-6-6-3-7.500-1-5.500C0-8 4-8 4.500-5C7-5.500 9.500-3 9 0C9.500 3 7 5.500 4.500 5C4 8 0 8-1 5.500C-3 7.500-6 6-5.500 3C-7 4-9 3-9 0z', 'M-7 0h13M-2 0l2.500-2.500M1 0l2.500 2.500', 18.5],
  ['M-9 0L0-7.500C5-7.500 9-4 9-1L6.500 0L9 1C9 4 5 7.500 0 7.500z', 'M-6 0h9M-1 0l4-3.500M-1 0l4 3.500', 18],
]);
export const PETAL_SHAPES = Object.freeze([
  ['M-8 0C-6-6 2-8 8-2c1 1 1 3 0 4C2 8-6 6-8 0z', 'M-4-2q4-2 8 0', 16.5],
  ['M-8 0A8 5.500 0 1 0 8 0A8 5.500 0 1 0-8 0z', 'M-4.500-2q4.500-2.200 8 0', 16],
  ['M-8 0C-5-5 0-6.500 5-5c4 1.200 4.500 3.500 2.500 5c2 1.500 1.500 3.800-2.500 5C0 6.500-5 5-8 0z', 'M-4-2q3.500-2 7-.5', 16],
]);

// ---------- The friends: Blokje, Bol and Punt, as in Disco (web/games/disco/art.js) ----------
// No ink round a friend: a thick edge in its own darker hue, ink eyes with a white glint, rosy cheeks, a smile, ink shoes.

export const FRIENDS = Object.freeze({
  blokje: Object.freeze({ body: '#ff8a5b', edge: '#c4532a', cheek: '#ff6f91' }),
  bol: Object.freeze({ body: '#56b6e8', edge: '#2a7bb0', cheek: '#ff8fb1' }),
  punt: Object.freeze({ body: '#a58cf0', edge: '#6a4fc4', cheek: '#ff8fb1' }),
});

/** A face centred at (cx, cy), scaled by s (Disco's): two eyes with a glint, rosy cheeks and a smile. */
export function faceSvg(cx, cy, cheek, s = 1, smile = true) {
  const e = 5 * s;
  return (
    `<circle cx="${cx - 11 * s}" cy="${cy}" r="${e}" fill="${INK}"/><circle cx="${cx + 11 * s}" cy="${cy}" r="${e}" fill="${INK}"/>` +
    `<circle cx="${cx - 12.5 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#ffffff"/><circle cx="${cx + 9.5 * s}" cy="${cy - 2 * s}" r="${1.8 * s}" fill="#ffffff"/>` +
    `<circle cx="${cx - 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${cheek}" opacity="0.7"/><circle cx="${cx + 19 * s}" cy="${cy + 9 * s}" r="${4.5 * s}" fill="${cheek}" opacity="0.7"/>` +
    (smile ? `<path d="M${cx - 9 * s} ${cy + 9 * s}Q${cx} ${cy + 18 * s} ${cx + 9 * s} ${cy + 9 * s}" fill="none" stroke="${INK}" stroke-width="${3.5 * s}" stroke-linecap="round"/>` : '')
  );
}

/**
 * The friends' pictures: { box: [x0, y0, x1, y1], svg }, each standing or sitting on the bottom of its box.
 * punt: sitting (its feet in front of it, its hands at its sides); blokje: standing with a red toy spade; bol: Bol's
 * head and hands only, for peeking over a sill (the sill at y 80).
 */
export function friendArt(kind) {
  if (kind === 'punt') {
    const c = FRIENDS.punt;
    return {
      box: [8, 10, 92, 104],
      svg:
        `<path d="M50 20L86 96H14Z" fill="${c.body}" stroke="${c.edge}" stroke-width="4" stroke-linejoin="round"/>` +
        `<path d="M41 47L47 34" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>` +
        `<circle cx="50" cy="20" r="6" fill="#ffd166" stroke="${c.edge}" stroke-width="3"/>` +
        faceSvg(50, 68, c.cheek, 0.85) +
        `<ellipse cx="36" cy="97.500" rx="10" ry="5.500" fill="${INK}"/><ellipse cx="64" cy="97.500" rx="10" ry="5.500" fill="${INK}"/>` +
        `<circle cx="17" cy="88" r="6" fill="${c.body}" stroke="${c.edge}" stroke-width="3"/><circle cx="83" cy="88" r="6" fill="${c.body}" stroke="${c.edge}" stroke-width="3"/>`,
    };
  }
  if (kind === 'bol') {
    const c = FRIENDS.bol;
    return {
      box: [10, 24, 90, 80],
      svg:
        `<circle cx="50" cy="62" r="34" fill="${c.body}" stroke="${c.edge}" stroke-width="4"/>` +
        `<path d="M28 46Q36 34 50 32" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.6"/>` +
        faceSvg(50, 56, c.cheek, 1, false) +
        `<circle cx="24" cy="80" r="7" fill="${c.body}" stroke="${c.edge}" stroke-width="3"/><circle cx="76" cy="80" r="7" fill="${c.body}" stroke="${c.edge}" stroke-width="3"/>`,
    };
  }
  const c = FRIENDS.blokje;
  return {
    box: [-6, 22, 116, 138],
    svg:
      // legs and shoes
      `<path d="M35 94L33 128M65 94L67 128" fill="none" stroke="${c.edge}" stroke-width="7" stroke-linecap="round"/>` +
      `<ellipse cx="29" cy="131" rx="10" ry="5.500" fill="${INK}"/><ellipse cx="71" cy="131" rx="10" ry="5.500" fill="${INK}"/>` +
      // the arms: one down, one out to the spade
      `<path d="M20 58L5 76M80 60L98 74" fill="none" stroke="${c.edge}" stroke-width="7" stroke-linecap="round"/>` +
      `<circle cx="4" cy="78" r="6" fill="${c.body}" stroke="${c.edge}" stroke-width="3"/>` +
      `<rect x="17" y="28" width="66" height="66" rx="12" fill="${c.body}" stroke="${c.edge}" stroke-width="4"/>` +
      `<path d="M17 40Q17 28 29 28H71" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>` +
      faceSvg(50, 58, c.cheek, 1) +
      // a red toy spade standing beside it (a thing: ink round it)
      `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">` +
      `<rect x="97" y="50" width="6" height="62" rx="2" fill="#ffd166"/>` +
      `<rect x="90" y="42" width="20" height="9" rx="4" fill="#e85d56"/>` +
      `<path d="M88 106H112V116Q112 130 100 135Q88 130 88 116Z" fill="#e85d56"/></g>` +
      `<path d="M93 111V119" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.55"/>` +
      `<circle cx="100" cy="76" r="6.500" fill="${c.body}" stroke="${c.edge}" stroke-width="3"/>`,
  };
}

/** Strooien's back wall. */
export const ROOM = Object.freeze({ wall: '#dde6f9', dot: '#e9effc', frame: '#ffffff', sky: '#cdeefc', lawn: '#a7dc92', sun: '#ffd166', sunRim: '#f0b43c', shelf: '#d9b48a', pot: '#ff8a5b', leaf: '#7cc47a' });
