// Lachspiegel's effects, pure (tests/lachspiegel.test.js): where each point of the mirror takes its picture
// from. Every effect is a map from a point of the mirror (u, v in 0..1, (0, 0) top left) and the time t (in
// seconds) to the point of the camera picture shown there. The same maps exist twice: as GLSL for the WebGL
// shader (one fragment shader, the camera as a texture) and in JS, for the tests and for the canvas-2D way
// (rowSource: a strip of rows, each row a slice of the picture, so the 2D way never reads a pixel).
//
// Only absurd, cartoon distortions (docs/games/lachspiegel.md#only-funny): a wobble, a bulge, a dent, a
// stretch, waves, a twin and a whirlpool, each strong and uneven over the picture. Never a map that makes a
// face or a body thinner, fatter, smoother or "prettier" as a whole, no face detection, no slider for a
// body or a face (research: "goofy" filters were not linked to body worries, beautifying ones were;
// ~/.local/state/experiments/analyses-2026-12/7-lachspiegel.md).

export const EFFECTS = Object.freeze(['wiebel', 'bol', 'golf', 'knijp', 'rek', 'tweeling', 'draaikolk']);
export const RADIUS = 0.46; // the bulge, the dent and the whirlpool: their circle round the middle (fraction of the picture)
export const STILL_T = 0.7; // the time used with reduced motion: the effect stands still (and still looks funny)

const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** The point of the camera picture shown at mirror point (u, v) at time t, for effect `id`. */
export function warp(id, u, v, t = 0) {
  const dx = u - 0.5;
  const dy = v - 0.5;
  const r = Math.hypot(dx, dy);
  const s = r / RADIUS;
  let su = u;
  let sv = v;
  switch (id) {
    case 'wiebel': // Pudding: everything wobbles like jelly, both ways
      su = u + 0.045 * Math.sin(v * 11 + t * 5.2);
      sv = v + 0.035 * Math.sin(u * 9 + t * 4.1);
      break;
    case 'bol': // Ballonhoofd: the middle blown up like a balloon
      if (s < 1 && r > 0) {
        const nr = RADIUS * Math.pow(s, 1.85 + 0.15 * Math.sin(t * 2.2));
        su = 0.5 + (dx / r) * nr;
        sv = 0.5 + (dy / r) * nr;
      }
      break;
    case 'golf': // Golven: as in rippling water
      su = u + 0.06 * Math.sin(v * 17 + t * 3.1);
      break;
    case 'knijp': // Deukje: the middle pressed small, a dent
      if (s < 1 && r > 0) {
        const nr = RADIUS * Math.pow(s, 0.5);
        su = 0.5 + (dx / r) * nr;
        sv = 0.5 + (dy / r) * nr;
      }
      break;
    case 'rek': { // Elastiek: the middle band pulled out tall, springing a little
      const k = 2.1 + 0.35 * Math.sin(t * 2.4);
      sv = 0.5 + Math.sign(dy) * 0.5 * Math.pow(Math.min(1, Math.abs(dy) * 2), k);
      break;
    }
    case 'tweeling': // Tweeling: the left half and its mirror image, two of you
      su = u < 0.5 ? u : 1 - u;
      break;
    case 'draaikolk': // Draaikolk: everything turned round the middle, most in the middle
      if (s < 1) {
        const a = 2.6 * (1 - s) * (1 - s) * (1 + 0.25 * Math.sin(t * 1.3));
        const c = Math.cos(a);
        const n = Math.sin(a);
        su = 0.5 + dx * c - dy * n;
        sv = 0.5 + dx * n + dy * c;
      }
      break;
    default:
      break;
  }
  return [clamp01(su), clamp01(sv)];
}

/** The GLSL of each effect: `p` is the mirror point, `t` the time; it sets `p` to the camera point. */
const GLSL = Object.freeze({
  wiebel: 'p = vec2(p.x + 0.045 * sin(p.y * 11.0 + t * 5.2), p.y + 0.035 * sin(p.x * 9.0 + t * 4.1));',
  bol: 'vec2 d = p - 0.5; float r = length(d); float s = r / R; if (s < 1.0 && r > 0.0) p = 0.5 + d / r * R * pow(s, 1.85 + 0.15 * sin(t * 2.2));',
  golf: 'p.x = p.x + 0.06 * sin(p.y * 17.0 + t * 3.1);',
  knijp: 'vec2 d = p - 0.5; float r = length(d); float s = r / R; if (s < 1.0 && r > 0.0) p = 0.5 + d / r * R * pow(s, 0.5);',
  rek: 'float dy = p.y - 0.5; float a = min(1.0, abs(dy) * 2.0); float k = 2.1 + 0.35 * sin(t * 2.4); if (a > 0.0) p.y = 0.5 + sign(dy) * 0.5 * pow(a, k);', // no pow(0, k): NaN on some GPUs
  tweeling: 'if (p.x >= 0.5) p.x = 1.0 - p.x;',
  draaikolk: 'vec2 d = p - 0.5; float s = length(d) / R; if (s < 1.0) { float a = 2.6 * (1.0 - s) * (1.0 - s) * (1.0 + 0.25 * sin(t * 1.3)); float c = cos(a); float n = sin(a); p = 0.5 + vec2(d.x * c - d.y * n, d.x * n + d.y * c); }',
});

export const VERTEX_SHADER = `attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/** One fragment shader for every effect (`u_effect` picks it), the camera picture as `u_cam`. `u_crop`
 *  (scale x, scale y, offset x, offset y) fits the picture over the mirror without stretching it (cover);
 *  `u_flip` 1.0 shows it as a mirror does (left and right swapped). */
export function fragmentShader() {
  const branches = EFFECTS.map((id, i) => `${i ? 'else ' : ''}if (u_effect == ${i}) { ${GLSL[id]} }`).join('\n  ');
  return `precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_cam;
uniform int u_effect;
uniform float u_time;
uniform float u_flip;
uniform vec4 u_crop;
const float R = ${RADIUS.toFixed(2)};
void main() {
  vec2 p = v_uv;
  float t = u_time;
  ${branches}
  p = clamp(p, 0.0, 1.0);
  vec2 c = p * u_crop.xy + u_crop.zw;
  if (u_flip > 0.5) c.x = 1.0 - c.x;
  gl_FragColor = texture2D(u_cam, c);
}`;
}

/** The part of the camera picture that covers a mirror of cw x ch (like CSS object-fit: cover): [scale x,
 *  scale y, offset x, offset y] in texture units. A picture of 0 x 0 (not there yet) gives the whole picture. */
export function cover(vw, vh, cw, ch) {
  if (!(vw > 0 && vh > 0 && cw > 0 && ch > 0)) return [1, 1, 0, 0];
  const pic = vw / vh;
  const box = cw / ch;
  if (pic > box) {
    const sx = box / pic; // the picture is wider: its sides fall off
    return [sx, 1, (1 - sx) / 2, 0];
  }
  const sy = pic / box; // the picture is taller: top and bottom fall off
  return [1, sy, 0, (1 - sy) / 2];
}

/** The canvas-2D way, row by row: for the mirror's row at height v, the camera row it shows and the slice
 *  [u0, u1] of that row stretched over the whole width. The middle column decides the row; the slice is
 *  read off the effect at a quarter and three quarters of the width, so it bends as the effect does. The
 *  twin is drawn as two halves instead (twinHalves). */
export function rowSource(id, v, t = 0) {
  const sv = warp(id, 0.5, v, t)[1];
  const a = warp(id, 0.25, v, t)[0];
  const b = warp(id, 0.75, v, t)[0];
  // extended from the quarters to the edges: a quarter of the width each side
  let u0 = a - (b - a) / 2;
  let u1 = b + (b - a) / 2;
  if (u1 - u0 < 0.05) {
    const m = (u0 + u1) / 2; // never a slice so thin it turns into a smear
    u0 = m - 0.025;
    u1 = m + 0.025;
  }
  const lo = Math.max(0, u0);
  const hi = Math.min(1, u1);
  return { v: clamp01(sv), u0: lo, u1: hi };
}

/** The 2D way's twin: the left half of the camera picture, then the same half mirrored on the right. */
export const twinHalves = () => [
  { from: [0, 0.5], to: [0, 0.5], mirrored: false },
  { from: [0, 0.5], to: [0.5, 1], mirrored: true },
];

/** How strongly effect `id` moves the picture: the largest distance (in fractions of the picture) between a
 *  mirror point and the camera point it shows, over a grid of n x n points at time t. */
export function strength(id, t = 0, n = 33) {
  let most = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const u = i / (n - 1);
      const v = j / (n - 1);
      const [su, sv] = warp(id, u, v, t);
      most = Math.max(most, Math.hypot(su - u, sv - v));
    }
  }
  return most;
}

/** The next effect a tap on the mirror goes to, among those the child may use (`open`, in EFFECTS order). */
export function nextEffect(current, open) {
  const list = EFFECTS.filter((id) => open.includes(id));
  if (!list.length) return current;
  const i = list.indexOf(current);
  return list[(i + 1) % list.length];
}
