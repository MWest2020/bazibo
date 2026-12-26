// Rusttafel › Zandbak: the sand shapes a tap presses (Mark, 25 Dec 2026, on the castle with a face: "Lijkt alsof het
// kasteeltje gilt of zo. Die iets meer anders of beter enkel een torentje of andere figuurtjes en een schepje"): a
// tower of wet sand with a pennant, a sand pie out of the bucket, a shell and a starfish. Things, so no faces (faces
// are for the friends, Blokje and the others). Upright stickers standing on their heaps, as in Mijn tuintje (Fable's
// direction v3). One drawing each, as path data in a 48 x 48 box, for the canvas (`shapeSprite`, Path2D, at device
// pixels) and for the pictures in art.js (`shapeSvg`: the tools, the menu card, the tile). Our own art.
export const INK = '#28245c';
const SAND = '#d79c52'; // wet sand, darker and warmer than the dry tray, so it reads as sand pressed up and not a picture on it
const SAND_LINE = '#b47a3a'; // the mould's soft rings in the wet sand
const SAND_RIB = '#c4873f'; // every other rib of the sand pie
const SAND_LIGHT = '#efc888'; // the lit top of wet sand
const SAND_SHADE = '#c3853f'; // its side away from the light
const SHELL = '#f9c3d2';
const SHELL_LINE = '#e38fab';
const STAR = '#f59a5c';
const STAR_DOT = '#ffe2bd';
const SHADOW = '#8a5a2b'; // a warm shadow on the sand
/** The pennants' colours: one per tower in turn (the shape is the same, so colour carries no meaning). */
export const FLAGS = Object.freeze(['#ef84b6', '#74b4ea', '#e9b43f', '#4cc0b4', '#f08a5e', '#a79bf2']);
export const KINDS = Object.freeze(['toren', 'taart', 'schelp', 'zeester']);
export const BOX = 48;

// per kind, in the 48 box: `body` [path, fill ('flag': the pennant's colour)] filled and then outlined in ink, on top
// of everything else; `tones` [path, fill] (a lit top, a shaded side) and `lines` [path, colour] inside the body, under
// the outline (so they never cross it); the shine (one soft white line on the shiny shell only: sand is matte), dots
// [x, y, r, fill], its foot (where it stands in the box), its shadow [y, rx, ry] and its size on the sand next to the
// others (`scale`: the tower is the tallest, the shell and the starfish lie low)
const SHAPES = {
  // one tower of wet sand out of a mould: three round merlons, two soft rings, a pennant on a pole (no door, no windows)
  toren: {
    body: [
      ['M24 10.5V2.5', null],
      ['M24 2.5l9.5 3.5-9.5 3.5z', 'flag'],
      ['M12.5 43L14.5 20V11.7q0-1.2 1.2-1.2h2.4q1.2 0 1.2 1.2v3.8h2.3v-3.8q0-1.2 1.2-1.2h2.4q1.2 0 1.2 1.2v3.8h2.3v-3.8q0-1.2 1.2-1.2h2.4q1.2 0 1.2 1.2V20l2 23z', SAND],
    ],
    tones: [['M27.8 15.5h5.7V20l2 23h-6.3z', SAND_SHADE], ['M14.7 15.8h13.1v4.4H14.7z', SAND_LIGHT]],
    lines: [['M15.8 27q2-1 4.1 0t4.1 0 4.1 0 3.6 0M15 35.5q2.2-1 4.5 0t4.5 0 4.5 0 4.4 0', SAND_LINE]],
    shine: null,
    dots: [],
    foot: 43,
    shadow: [43, 15, 2.8],
    scale: 1.1,
  },
  // a sand pie, the bucket turned over and lifted: a flat top, five ribs down its side
  taart: {
    body: [['M13.2 23.2L9.8 40.2Q9.5 42.5 11.8 42.5H36.2Q38.5 42.5 38.2 40.2L34.8 23.2A10.8 3.6 0 0 0 13.2 23.2z', SAND]],
    // five ribs from the bucket, every other one a little darker, the right one in the shade; a flat lit top
    tones: [['M17.52 23.2L15.48 42.5H21.16L21.84 23.2z', SAND_RIB], ['M26.16 23.2L26.84 42.5H32.52L30.48 23.2z', SAND_RIB], ['M30.48 23.2L32.52 42.5H38.2L34.8 23.2z', SAND_SHADE], ['M13.2 23.2A10.8 3.6 0 0 1 34.8 23.2A10.8 3.6 0 0 1 13.2 23.2z', SAND_LIGHT]],
    lines: [],
    shine: null,
    dots: [],
    foot: 42.5,
    shadow: [42.5, 15.5, 2.8],
    scale: 1,
  },
  // a scallop shell, its hinge at the foot, ribs fanning out
  schelp: {
    body: [
      ['M19 38h10l2.6 4.5H16.4z', '#f3a7bd'],
      ['M24 38.5C19 38.5 9.5 30.5 8.5 23C7.5 14.5 15 8 24 8S40.5 14.5 39.5 23C38.5 30.5 29 38.5 24 38.5z', SHELL],
    ],
    tones: [],
    lines: [['M24 36L13 19M24 36L17.4 12.6M24 36V10.6M24 36L30.6 12.6M24 36L35 19', SHELL_LINE]],
    shine: 'M12.6 17q2.3-3.6 5.6-5.2',
    dots: [],
    foot: 42.5,
    shadow: [42.5, 13, 2.6],
    scale: 0.95,
  },
  // a starfish lying in the sand, five plump arms with light dots
  zeester: {
    body: [['M21 10C21 5.8 27 5.8 27 10Q27.6 20.5 37.8 17.9C41.8 16.6 43.7 22.3 39.7 23.6Q29.9 27.4 35.5 36.3C38 39.7 33.2 43.2 30.7 39.8Q24 31.7 17.3 39.8C14.8 43.2 10 39.7 12.5 36.3Q18.1 27.4 8.3 23.6C4.3 22.3 6.2 16.6 10.2 17.9Q20.4 20.5 21 10z', STAR]],
    tones: [],
    lines: [],
    shine: null,
    dots: [[24, 25.5, 1.8], [24, 16.5, 1.3], [32.6, 22.7, 1.3], [29.3, 32.8, 1.3], [18.7, 32.8, 1.3], [15.4, 22.7, 1.3]].map((d) => [...d, STAR_DOT]),
    foot: 41.5,
    shadow: [39, 15, 3.4], // lying flat: its shadow under its middle, not under its two lower arms
    scale: 0.95,
  },
};

const fillOf = (fill, flag) => (fill === 'flag' ? flag : fill || 'none');
const kindOf = (kind) => (SHAPES[kind] ? kind : 'toren');

/** Where a shape stands in its box (its foot, y). */
export const footOf = (kind) => SHAPES[kindOf(kind)].foot;
/** A shape's size on the sand next to the others (the tower a little taller, the shell and the starfish lower). */
export const scaleOf = (kind) => SHAPES[kindOf(kind)].scale;
/** The ink outline in the box's units: 2.5 for a picture; on the sand a thinner line (shapeSprite's `outline`). */
export const OUTLINE = 2.5;

/**
 * A shape as SVG (for a picture): inside a <g>, in the 48 box. No ids, no text. `shadow`: its flat shadow on the sand
 * (the menu card and the tile; the tool buttons have none, as the other tools).
 */
export function shapeSvg(kind = 'toren', flag = FLAGS[0], shadow = true, outline = OUTLINE) {
  const sh = SHAPES[kindOf(kind)];
  const [sy, rx, ry] = sh.shadow;
  let s = shadow ? `<ellipse cx="24" cy="${sy}" rx="${rx}" ry="${ry}" fill="${SHADOW}" opacity="0.18"/>` : '';
  s += '<g stroke-linejoin="round" stroke-linecap="round">';
  for (const [d, fill] of sh.body) if (fill) s += `<path d="${d}" fill="${fillOf(fill, flag)}"/>`;
  for (const [d, fill] of sh.tones) s += `<path d="${d}" fill="${fill}"/>`;
  for (const [d, c] of sh.lines) s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2"/>`;
  if (sh.shine) s += `<path d="${sh.shine}" fill="none" stroke="#fff" stroke-width="2" opacity="0.5"/>`;
  for (const [x, y, r, fill] of sh.dots) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  for (const [d] of sh.body) s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${outline}"/>`;
  return `${s}</g>`;
}

// ---------- moulded sand (Mark, 25 Dec 2026: "De figuurtjes zouden helemaal geweldig zijn als het echt zand lijkt. Nu
// is het echt een getekend iets.") ----------
//
// On the sand the shapes are not drawn pictures but sand out of a mould: the silhouette above (crumbly at its edge),
// lit from the upper left as a form (the tower and the pie round like a cylinder, row by row; the shell and the
// starfish domed), the mould's rings and ribs pressed in as grooves, the starfish's dots as little bumps, and grain:
// fine specks and a soft mottling, in the tray's own sand colours (sand-draw.js BANDS), wet and so a little darker.
// No ink line: a soft darker rim where the sand turns away. Only the tower's pennant is a thing stuck in it (ink round
// it). Computed once per kind and size, then stamped (rusttafel.js).
const RAMP = [[128, 84, 42], [176, 124, 66], [206, 156, 90], [226, 186, 122], [242, 210, 156]];
const MOULD = {
  // the silhouette's sand paths (the tower without its pole and pennant), grooves pressed in, bumps, the form, the
  // pie's flat top, the edge blur (box units), the dome's blur, and crumbs round the foot [x, y, r]
  toren: { sand: [2], grooves: SHAPES.toren.lines.map(([d]) => d).concat(['M14.7 20.2H33.3', 'M15.2 15.6H32.8']), bumps: [], form: 'cylinder', top: null, dome: 2.2, crumbs: [[10.5, 42.6, 1.3], [37.6, 42.2, 1.1], [35.2, 43.6, 0.8], [13.4, 43.8, 0.7]] },
  taart: { sand: [0], grooves: ['M17.52 23.2L15.48 42.5', 'M21.84 23.2L21.16 42.5', 'M26.16 23.2L26.84 42.5', 'M30.48 23.2L32.52 42.5'], bumps: [], form: 'cylinder', top: 'M13.2 23.2A10.8 3.6 0 0 1 34.8 23.2A10.8 3.6 0 0 1 13.2 23.2z', dome: 2.2, crumbs: [[7.8, 42.2, 1.2], [40.4, 42, 1.1], [38, 43.6, 0.7], [10.6, 43.8, 0.8]] },
  schelp: { sand: [0, 1], grooves: SHAPES.schelp.lines.map(([d]) => d).concat(['M19.4 38.2h9.2']), bumps: [], form: 'dome', top: null, dome: 5, crumbs: [[13.2, 41.8, 1.1], [34.6, 42.2, 1.2], [31.6, 43.6, 0.7]] },
  zeester: { sand: [0], grooves: [], bumps: SHAPES.zeester.dots.map(([x, y, r]) => [x, y, r * 1.25]), form: 'dome', top: null, dome: 4.4, crumbs: [[6.4, 26.4, 1], [41.4, 27.2, 1.1], [24, 41.6, 0.9]] },
};

// grain: a table of fixed random values (a small seeded generator, the same every time), tiled; much cheaper than a
// hash per pixel, and 128 px is far too large to see it repeat in sand
const GRAIN_N = 128;
const GRAIN = (() => {
  const g = new Float32Array(GRAIN_N * GRAIN_N);
  let v = 0x2f6b9e1d;
  for (let i = 0; i < g.length; i++) {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
    g[i] = v / 4294967296;
  }
  return g;
})();
/** A fixed random value (0-1) for pixel (x, y), `s` another table offset. */
const hash = (x, y, s = 0) => GRAIN[((y + s * 37) & (GRAIN_N - 1)) * GRAIN_N + ((x + s * 59) & (GRAIN_N - 1))];

/** Soft value noise at pixel (x, y) with cells of `q` pixels (0-1). */
function vnoise(x, y, q, s) {
  const fx = x / q;
  const fy = y / q;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const u = tx * tx * (3 - 2 * tx);
  const v = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, s + 5);
  const b = hash(ix + 1, iy, s + 5);
  const c = hash(ix, iy + 1, s + 5);
  const d = hash(ix + 1, iy + 1, s + 5);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** A box blur of a w x h field, `r` pixels each way, twice (close to a soft round blur). */
function blur(src, w, h, r) {
  r = Math.max(1, Math.round(r));
  let a = Float32Array.from(src);
  const b = new Float32Array(a.length);
  const n = 2 * r + 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += a[o + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        b[o + x] = sum / n;
        sum += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum / n;
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

/** A field (0-1 per pixel) of paths filled (`fill`) or stroked `line` box units wide, on a w x w canvas of k px a unit. */
function field(doc, w, k, paths, line = 0, dots = []) {
  const c = doc.createElement('canvas');
  c.width = w;
  c.height = w;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.scale(k, k);
  x.fillStyle = '#fff';
  x.strokeStyle = '#fff';
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.lineWidth = line;
  for (const d of paths) {
    if (line) x.stroke(new Path2D(d));
    else x.fill(new Path2D(d));
  }
  for (const [cx, cy, r] of dots) {
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }
  const px = x.getImageData(0, 0, w, w).data;
  const out = new Float32Array(w * w);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4 + 3] / 255;
  return out;
}

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * A shape of moulded sand as a sprite: a canvas `px` device pixels wide (the 48 box scaled), its foot where footOf
 * says, a soft shadow under it. `flag`: the tower's pennant colour, `outline` the pennant's ink line in box units.
 */
export function sandSprite(doc, kind, flag, px, outline = OUTLINE) {
  kind = kindOf(kind);
  const sh = SHAPES[kind];
  const W = Math.max(8, Math.round(px));
  const k = W / BOX;
  // the sand itself does not depend on the pennant: made once per kind and size, then a cheap copy with its pennant
  const key = `${kind}|${W}`;
  let body = BODIES.get(key);
  if (!body) {
    if (BODIES.size > 24) BODIES.clear();
    body = sandBody(doc, kind, W);
    BODIES.set(key, body);
  }
  const c = doc.createElement('canvas');
  c.width = W;
  c.height = W;
  const ctx = c.getContext('2d');
  ctx.drawImage(body, 0, 0);
  if (kind === 'toren') {
    // the pennant: a thing stuck in the sand, so ink round it (as Blokje's spade)
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = outline;
    ctx.stroke(new Path2D(sh.body[0][0]));
    const p = new Path2D(sh.body[1][0]);
    ctx.fillStyle = flag;
    ctx.fill(p);
    ctx.stroke(p);
  }
  return c;
}
const BODIES = new Map();

/** A shape's moulded sand and its shadow, W x W pixels (sandSprite adds the pennant). */
function sandBody(doc, kind, W) {
  const sh = SHAPES[kind];
  const mo = MOULD[kind];
  const k = W / BOX;
  const sandPaths = mo.sand.map((j) => sh.body[j][0]);
  // the silhouette, with its crumbs, a little blurred and broken by noise: a crumbly edge, never a cut line
  const mask = field(doc, W, k, sandPaths, 0, mo.crumbs);
  const soft = blur(mask, W, W, 0.55 * k);
  const grooves = mo.grooves.length ? blur(field(doc, W, k, mo.grooves, 1.5), W, W, 0.4 * k) : null;
  const top = mo.top ? field(doc, W, k, [mo.top]) : null;
  // the form: a cylinder row by row (each run of sand in a row its own, so the tower's merlons are round too), or a dome
  const form = new Float32Array(W * W);
  if (mo.form === 'cylinder') {
    for (let y = 0; y < W; y++) {
      const o = y * W;
      let x = 0;
      while (x < W) {
        while (x < W && mask[o + x] < 0.5) x++;
        const a = x;
        while (x < W && mask[o + x] >= 0.5) x++;
        const b = x;
        if (b > a) {
          const mid = (a + b - 1) / 2;
          const half = Math.max(1, (b - a) / 2);
          for (let j = a; j < b; j++) form[o + j] = Math.sqrt(Math.max(0, 1 - ((j - mid) / half) ** 2));
        }
      }
    }
  }
  const dome = blur(mask, W, W, mo.dome * k);
  const H = new Float32Array(W * W);
  for (let i = 0; i < H.length; i++) {
    let v = mo.form === 'cylinder' ? form[i] * 0.55 + dome[i] * 0.6 : dome[i] * 1.2;
    if (top && top[i] > 0.5) v = 1.15; // the pie's flat top
    if (grooves) v -= grooves[i] * 0.35;
    H[i] = v;
  }
  for (const [bx, by, br] of mo.bumps) {
    const R = br * k * 1.6;
    for (let y = Math.max(0, Math.floor(by * k - R)); y < Math.min(W, Math.ceil(by * k + R)); y++) {
      for (let x = Math.max(0, Math.floor(bx * k - R)); x < Math.min(W, Math.ceil(bx * k + R)); x++) {
        const d = Math.sqrt((x - bx * k) ** 2 + (y - by * k) ** 2) / R;
        if (d < 1) H[y * W + x] += 0.22 * (1 - d * d) ** 2;
      }
    }
  }
  // light from the upper left and the front
  const L = [-0.5, -0.62, 0.6];
  const ll = Math.hypot(...L);
  const lx = L[0] / ll;
  const ly = L[1] / ll;
  const lz = L[2] / ll;
  const lift = 5.5 * k; // the form's height in pixels: how strongly it is lit and shaded
  const img = new ImageData(W, W);
  const d32 = new Uint32Array(img.data.buffer);
  const seed = KINDS.indexOf(kind) + 1;
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (soft[i] < 0.14) continue; // far outside: the noise below never reaches the edge from here
      // the crumbly edge: the soft silhouette broken by fine noise
      const edge = soft[i] + (vnoise(x, y, 1.1 * k, seed) - 0.5) * 0.42 + (hash(x, y, seed) - 0.5) * 0.12;
      const alpha = smooth(0.42, 0.58, edge);
      if (alpha <= 0) continue;
      const hl = H[i - (x > 0 ? 1 : 0)];
      const hr = H[i + (x < W - 1 ? 1 : 0)];
      const hu = H[i - (y > 0 ? W : 0)];
      const hd = H[i + (y < W - 1 ? W : 0)];
      let nx = -(hr - hl) * lift * 0.5;
      let ny = -(hd - hu) * lift * 0.5;
      let nz = 1;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= nl;
      ny /= nl;
      nz /= nl;
      let lit = Math.max(0, nx * lx + ny * ly + nz * lz);
      if (top && top[i] > 0.5) lit = Math.min(1, lit + 0.12);
      // a soft darker rim where the sand turns away (no ink), and the foot in its own shadow
      lit *= 0.72 + 0.28 * smooth(0.5, 0.92, soft[i]);
      lit -= 0.1 * smooth((sh.foot - 5) * k, sh.foot * k, y);
      // grain: a soft mottling and fine specks, darker and lighter
      lit += (vnoise(x, y, 2.6 * k, seed + 7) - 0.5) * 0.12 + (hash(x, y, seed + 3) - 0.5) * 0.1;
      const g = hash(x, y, seed + 11);
      if (g < 0.04) lit -= 0.16;
      else if (g > 0.975) lit += 0.13;
      const t = Math.min(0.999, Math.max(0, lit)) * (RAMP.length - 1);
      const j = Math.floor(t);
      const f = t - j;
      const c0 = RAMP[j];
      const c1 = RAMP[j + 1];
      const r = lerp(c0[0], c1[0], f);
      const gg = lerp(c0[1], c1[1], f);
      const b = lerp(c0[2], c1[2], f);
      d32[i] = ((Math.round(alpha * 255) << 24) | (Math.round(b) << 16) | (Math.round(gg) << 8) | Math.round(r)) >>> 0;
    }
  }
  const sand = doc.createElement('canvas');
  sand.width = W;
  sand.height = W;
  sand.getContext('2d').putImageData(img, 0, 0);
  const c = doc.createElement('canvas');
  c.width = W;
  c.height = W;
  const ctx = c.getContext('2d');
  // a soft shadow on the tray under it (a radial fade, no filter: every engine)
  const [sy, rx, ry] = sh.shadow;
  ctx.save();
  ctx.translate(24 * k, sy * k);
  ctx.scale(rx * k * 1.15, ry * k * 1.5);
  const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  grd.addColorStop(0, 'rgba(120, 78, 34, 0.32)');
  grd.addColorStop(0.6, 'rgba(120, 78, 34, 0.16)');
  grd.addColorStop(1, 'rgba(120, 78, 34, 0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.drawImage(sand, 0, 0);
  return c;
}

/**
 * Draw a shape's sprite with its foot at (x, y) CSS px, `d` CSS px wide, growing in (`grow`), fading (`alpha`) and
 * turned `turn` radians round its foot (a little wiggle when a finger passes over it).
 */
export function drawShape(ctx, sprite, kind, x, y, d, alpha = 1, grow = 1, turn = 0) {
  if (alpha <= 0) return;
  const s = d * grow;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (turn) {
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.translate(-x, -y);
  }
  ctx.drawImage(sprite, x - s / 2, y - (s * footOf(kind)) / BOX, s, s);
  ctx.restore();
}
