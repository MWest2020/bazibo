// Verf mengen (Mixing Paint): the paint model. Pure, no DOM; tested in tests/verf.test.js.
//
// Paint mixes subtractively: every pigment takes light away, so yellow and blue make green (plain
// RGB averaging would make grey, and red and green would make a dull yellow). We use our own small
// model of the painter's colour wheel (red, yellow and blue as the primaries, in the spirit of the
// RYB cube of Gossett and Chen, "Paint Inspired Color Compositing", 2004; no library, no copied code):
//
//   1. Hue. Every coloured pot is a point in the RYB cube, as strong as paint from the pot: red is
//      (1, 0, 0), orange (1, 1, 0) (full red and full yellow pigment), and so on. A mix is the
//      drop-weighted average of its pots, scaled back up so its strongest pigment is 1 again (paint
//      does not get paler by mixing two colours). So only the ratio counts: 2 yellow + 1 red is the
//      same yellow-orange as 4 yellow + 2 red. The point is turned into a colour by trilinear
//      interpolation between the cube's eight corners, curated by hand (`CORNERS`): red, yellow,
//      blue, the three secondaries and, where all three pigments are full, brown. So red + green,
//      blue + orange and yellow + purple (complementary colours) all head for brown, like real paint.
//   2. Tone. White and black do not change the hue; they are mixed in by amount (on the sRGB values,
//      which keeps a tint as clear as paint and white, not grey), black twice as strong as a coloured
//      drop (`BLACK_STRENGTH`: a little black goes a long way).
//
// Every colour also has a name (`nameOf`): the hue on the 12-step wheel (rood, roodoranje, oranje,
// ... roodpaars, or bruin when all three pigments are strong), with licht / donker / grijsachtig for
// white and black (licht + rood = roze), or wit, zwart and grijs without colour. The name is what a
// child who cannot tell the colours apart plays by: every match also checks the name (`judgeMix`).

/** The pots, as RYB points (coloured pots) or as white and black. */
export const POTS = Object.freeze({
  rood: Object.freeze({ ryb: Object.freeze([1, 0, 0]) }),
  geel: Object.freeze({ ryb: Object.freeze([0, 1, 0]) }),
  blauw: Object.freeze({ ryb: Object.freeze([0, 0, 1]) }),
  oranje: Object.freeze({ ryb: Object.freeze([1, 1, 0]) }),
  groen: Object.freeze({ ryb: Object.freeze([0, 1, 1]) }),
  paars: Object.freeze({ ryb: Object.freeze([1, 0, 1]) }),
  wit: Object.freeze({ tone: 'white' }),
  zwart: Object.freeze({ tone: 'black' }),
});
export const POT_IDS = Object.freeze(Object.keys(POTS));
export const PRIMARIES = Object.freeze(['rood', 'geel', 'blauw']);
export const SECONDARIES = Object.freeze(['oranje', 'groen', 'paars']);

/** The corners of the RYB cube (red, yellow, blue each 0 or 1), as sRGB. White is never reached by a mix with colour in it (its strongest pigment is always 1). */
export const CORNERS = Object.freeze({
  '000': '#ffffff',
  100: '#d32f2b', // red
  '010': '#f8d22a', // yellow
  '001': '#2b5fb4', // blue
  110: '#f28a22', // orange
  '011': '#3e9e4f', // green
  101: '#7c3f99', // purple
  111: '#6e4526', // brown: all three pigments
});
export const WHITE = '#fbfaf6';
export const BLACK = '#1f1d1d';
export const BLACK_STRENGTH = 2;
export const EMPTY = '#f3efe6'; // the bare palette

/** The 12 steps of the painter's colour wheel, from red round to red-purple (each a name key). */
export const WHEEL = Object.freeze(['rood', 'roodoranje', 'oranje', 'geeloranje', 'geel', 'geelgroen', 'groen', 'blauwgroen', 'blauw', 'blauwpaars', 'paars', 'roodpaars']);
/** Every hue name a mix can get: the wheel and brown. */
export const HUES = Object.freeze([...WHEEL, 'bruin']);
export const TONES = Object.freeze(['', 'licht', 'donker', 'grijs']);
export const NEUTRALS = Object.freeze(['wit', 'zwart', 'grijs']);

// ---------- colour maths ----------

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const rgbToHex = (rgb) => `#${rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('')}`;
const toLin = (hex) => hexToRgb(hex).map(lin);

/** CIE Lab (D65) of an sRGB colour. */
export function lab(hex) {
  const [r, g, b] = toLin(hex);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
/** CIE76 colour difference. */
export function deltaE(a, b) {
  const p = lab(a);
  const q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
/** Relative luminance (0-1): which ink a pattern or label is drawn in on this colour. */
export function luminance(hex) {
  const [r, g, b] = toLin(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** A point of the RYB cube as sRGB (trilinear between the corners). */
export function rybToHex([r, y, b]) {
  const out = [0, 0, 0];
  for (const cr of [0, 1]) {
    for (const cy of [0, 1]) {
      for (const cb of [0, 1]) {
        const w = (cr ? r : 1 - r) * (cy ? y : 1 - y) * (cb ? b : 1 - b);
        if (!w) continue;
        const c = hexToRgb(CORNERS[`${cr}${cy}${cb}`]);
        for (let i = 0; i < 3; i++) out[i] += w * c[i];
      }
    }
  }
  return rgbToHex(out);
}

// ---------- mixing ----------

/** Only known pots with whole, positive counts. */
export function cleanDrops(drops) {
  const out = {};
  for (const id of POT_IDS) {
    const n = Number(drops?.[id]) || 0;
    if (n > 0) out[id] = Math.floor(n);
  }
  return out;
}
export const totalDrops = (drops) => Object.values(cleanDrops(drops)).reduce((s, n) => s + n, 0);

/**
 * What is on the palette: `{ ryb, colour, white, black, chroma, total }`. `ryb` is the hue as a cube
 * point with its strongest pigment 1 (null without colour); `white`, `black`, `chroma` are drop
 * counts; `colour` the sRGB the child sees (EMPTY for an empty palette).
 */
export function mix(drops) {
  const d = cleanDrops(drops);
  let chroma = 0;
  const sum = [0, 0, 0];
  for (const [id, n] of Object.entries(d)) {
    const p = POTS[id];
    if (!p.ryb) continue;
    chroma += n;
    for (let i = 0; i < 3; i++) sum[i] += n * p.ryb[i];
  }
  const white = d.wit || 0;
  const black = d.zwart || 0;
  const total = chroma + white + black;
  if (!total) return { ryb: null, colour: EMPTY, white: 0, black: 0, chroma: 0, total: 0 };
  let ryb = null;
  const parts = []; // [rgb, weight]
  if (chroma) {
    const top = Math.max(...sum);
    ryb = sum.map((v) => v / top);
    parts.push([hexToRgb(rybToHex(ryb)), chroma]);
  }
  if (white) parts.push([hexToRgb(WHITE), white]);
  if (black) parts.push([hexToRgb(BLACK), black * BLACK_STRENGTH]);
  const weight = parts.reduce((s, [, w]) => s + w, 0);
  const out = [0, 1, 2].map((i) => parts.reduce((s, [c, w]) => s + c[i] * w, 0) / weight);
  return { ryb, colour: rgbToHex(out), white, black, chroma, total };
}

/** Where a hue sits on the wheel (0-12, red 0, yellow 4, blue 8), from its RYB point. */
export function wheelPos(ryb) {
  const g = Math.min(...ryb);
  const [r, y, b] = ryb.map((v) => v - g);
  if (r + y + b === 0) return null;
  // the inverse of wheelRyb: along a segment the second pigment rises to full, then the first falls
  const seg = (a, c) => (a >= c ? (2 * c) / a : 4 - (2 * a) / c);
  if (b === 0) return seg(r, y); // red to yellow
  if (r === 0) return 4 + seg(y, b); // yellow to blue
  return 8 + seg(b, r); // blue to red
}

/** The RYB point of a step of the wheel (0-11). */
export function wheelRyb(step) {
  const s = ((step % 12) + 12) % 12;
  const seg = Math.floor(s / 4);
  const f = (s % 4) / 4;
  // from each primary to the next: the second pigment rises to 1, then the first falls
  const up = Math.min(1, 2 * f);
  const down = Math.min(1, 2 * (1 - f));
  const v = [0, 0, 0];
  v[seg] = down;
  v[(seg + 1) % 3] = up;
  return v;
}
export const wheelColour = (step) => rybToHex(wheelRyb(step));
export const BROWN_AT = 0.75; // all three pigments at least this strong: brown (the brown corner leads)
export const MUTED_AT = 0.4; // all three at least this strong, not yet brown: a greyish colour

/** The hue name of a cube point: a step of the wheel, or bruin. */
export function hueOf(ryb) {
  if (!ryb) return null;
  if (Math.min(...ryb) >= BROWN_AT) return 'bruin';
  const p = wheelPos(ryb);
  return WHEEL[Math.round(p) % 12];
}

/**
 * The name of what is on the palette: `{ hue, tone, id }`. `tone` is '' , 'licht', 'donker' or
 * 'grijs' (both white and black); without colour the hue is wit, zwart or grijs. `id` is one word
 * for matching ('lichtblauw', 'roze', 'grijs'); null for an empty palette.
 */
export function nameOf(drops) {
  const m = mix(drops);
  if (!m.total) return { hue: null, tone: '', id: null };
  if (!m.chroma) {
    const w = m.white / (m.white + m.black * BLACK_STRENGTH);
    const hue = w >= 0.9 ? 'wit' : w <= 0.1 ? 'zwart' : 'grijs';
    return { hue, tone: '', id: hue };
  }
  const hue = hueOf(m.ryb);
  // shares by strength: black counts BLACK_STRENGTH times, as in the colour
  const weight = m.chroma + m.white + m.black * BLACK_STRENGTH;
  const ws = m.white / weight;
  const ks = (m.black * BLACK_STRENGTH) / weight;
  let tone = '';
  if (m.white && m.black) tone = ks >= 0.6 ? 'donker' : ws >= 0.6 ? 'licht' : ws + ks >= 0.25 ? 'grijs' : '';
  else if (ws >= 0.25) tone = 'licht';
  else if (ks >= 0.3) tone = 'donker';
  if (!tone && hue !== 'bruin' && Math.min(...m.ryb) >= MUTED_AT) tone = 'grijs';
  const id = tone === 'licht' && hue === 'rood' ? 'roze' : `${tone}${hue}`;
  return { hue, tone, id };
}

// ---------- matching a target (6-7, 8-10) ----------

export const MAX_DROPS = 12; // what fits on the palette
export const TOLERANCE = 8; // CIE76: closer than this, with the same name, is a match
/** The calm meter: 1 (far) to 5 (a match). Never "wrong", only how close. */
export const METER = Object.freeze([40, 25, 15]); // ΔE edges between levels 1-2, 2-3, 3-4
export function meterLevel(drops, target) {
  if (!totalDrops(drops)) return 0;
  const d = deltaE(mix(drops).colour, mix(target).colour);
  if (d <= TOLERANCE && nameOf(drops).id === nameOf(target).id) return 5;
  if (d < METER[2]) return 4;
  if (d < METER[1]) return 3;
  if (d < METER[0]) return 2;
  return 1;
}
export const isMatch = (drops, target) => meterLevel(drops, target) === 5;
/** Is a pot's paint part of this target (its pigments, or its white or black, are in it)? */
export function potFits(pot, recipe) {
  const p = POTS[pot];
  const m = mix(recipe);
  if (p.tone === 'white') return m.white > 0;
  if (p.tone === 'black') return m.black > 0;
  return !!m.ryb && p.ryb.every((v, i) => !v || m.ryb[i] > 0);
}

/**
 * The next step towards a target recipe from what is on the palette (always one that leads there):
 * `{ add: pot }`, or `{ clean: pot }` when a pot is on it that the recipe does not use, or
 * `{ clean: null }` when the palette would overflow on the way. Aims at the smallest multiple of the
 * recipe that holds every drop already there.
 */
export function nextStep(drops, recipe, others = []) {
  // a recipe that needs nothing taken away comes first (red-orange from red and yellow as well as from red and orange)
  for (const alt of [recipe, ...others]) {
    const step = stepTo(drops, alt);
    if (!('clean' in step)) return step;
  }
  return stepTo(drops, recipe);
}
function stepTo(drops, recipe) {
  const d = cleanDrops(drops);
  const r = cleanDrops(recipe);
  for (const id of Object.keys(d)) if (!r[id]) return { clean: id };
  const size = totalDrops(r);
  for (let k = 1; k * size <= MAX_DROPS; k++) {
    if (Object.keys(d).every((id) => d[id] <= k * r[id])) {
      let best = null;
      for (const id of Object.keys(r)) {
        const short = k * r[id] - (d[id] || 0);
        if (short > 0 && (!best || short > best[1])) best = [id, short];
      }
      return best ? { add: best[0] } : { done: true };
    }
  }
  return { clean: null };
}
