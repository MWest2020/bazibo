// Verbind de puntjes: our own drawings (made for this app, MIT, see CREDITS.md). Each picture is one outline (the
// corners, in the order the dots go round; rules.js spreads the dots over it) and the parts a child colours in once
// the dots are joined, drawn with Kleurplaten's helpers (kleuren/pictures.js) on a 200 x 200 page. A part's id names
// it (strings: puntjes.part.<id without its number>). Nothing here comes from a franchise: plain things a child knows.
import { C, E, Rr, P, eye, smile, line } from '../kleuren/pictures.js';

const n1 = (v) => Math.round(v * 10) / 10;
/** The points of a star: `k` tips round (cx, cy), the first tip straight up. */
function starPts(cx, cy, r1, r2, k = 5) {
  const out = [];
  for (let i = 0; i < k * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / k;
    const r = i % 2 ? r2 : r1;
    out.push([n1(cx + r * Math.cos(a)), n1(cy + r * Math.sin(a))]);
  }
  return out;
}
/** A heart as `k` points evenly along its edge, from its top dip round clockwise (`k` even: the tip is one). */
function heartPts(cx, cy, s, k) {
  const fine = [];
  const N = 720;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    fine.push([cx + x * s, cy - y * s]);
  }
  const at = [0];
  for (let i = 1; i <= N; i++) at.push(at[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const out = [];
  for (let j = 0, i = 0; j < k; j++) {
    const want = (at[N] * j) / k;
    while (at[i + 1] < want) i++;
    const f = (want - at[i]) / (at[i + 1] - at[i] || 1);
    out.push([n1(fine[i][0] + (fine[i + 1][0] - fine[i][0]) * f), n1(fine[i][1] + (fine[i + 1][1] - fine[i][1]) * f)]);
  }
  return out;
}

/**
 * A closed, smooth line through `pts`: one cubic curve per side, each handle a third of its side long, along the line
 * through the point's neighbours, or along its own side at a corner (the indices in `corners`), so between two corners
 * a side stays straight. Returns [[a, c1, c2, b]] per side, from point i to point i + 1 (the last back to the first).
 */
export function smoothSegs(pts, corners = []) {
  const k = pts.length;
  const mod = (i) => ((i % k) + k) % k;
  const sharp = new Set(corners.map(mod));
  const at = (i) => pts[mod(i)];
  const unit = (a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };
  const dirOut = (i) => (sharp.has(mod(i)) ? unit(at(i), at(i + 1)) : unit(at(i - 1), at(i + 1)));
  const dirIn = (i) => (sharp.has(mod(i)) ? unit(at(i - 1), at(i)) : unit(at(i - 1), at(i + 1)));
  return pts.map((a, i) => {
    const b = at(i + 1);
    const third = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3;
    const [ox, oy] = dirOut(i);
    const [ix, iy] = dirIn(i + 1);
    return [a, [a[0] + ox * third, a[1] + oy * third], [b[0] - ix * third, b[1] - iy * third], b];
  });
}

/**
 * `smoothSegs` as a closed path, for the parts that are round in the picture: drawn as a polygon they looked blocky
 * once the dots were joined (Mark, 21 Dec 2026: "Connect the dots is bij een oplossing blokkerig. Dat mag smooth").
 */
export function smoothPath(pts, corners = []) {
  const segs = smoothSegs(pts, corners);
  const f = ([x, y]) => `${n1(x)} ${n1(y)}`;
  return `M${f(pts[0])}${segs.map(([, c1, c2, b]) => `C${f(c1)} ${f(c2)} ${f(b)}`).join('')}Z`;
}

/**
 * 'puntjes-glad' (Mark, 21 Dec 2026: "Dat mag smooth, met de dots in lichtgrijs"): the pictures whose outline is round,
 * with the corners of their outline (indices into `outline`; every other point is passed through smoothly). With the
 * flag on, rules.js puts the dots on that smooth line (`boardFor(id, { smooth: true })`) and the round parts are drawn
 * along the very same line (`SMOOTH`, `pageOf(shape, { smooth: true })`), so every dot stays on the drawing. The
 * heart's outline points are all dots, so its parts keep their own finer points. Off: every picture as before.
 */
export const ROUND = Object.freeze({
  vis: [2, 3, 4, 5, 6], // the tail sharp, the body round
  ijsje: [0, 1, 8], // the cone sharp, the scoop round
  kat: [4, 5, 6, 7], // the ears sharp, the head round
  paddenstoel: [0, 1, 2, 10, 11, 12], // the stem sharp, the cap round
  hart: [0, 11], // the dip and the tip
  vlinder: [0, 4, 8, 12], // where the wings meet the body, and between each pair
});

/** The pictures: `outline` the corners in dot order (the first dot is the first corner), `parts` the colouring
 *  regions (drawn in this order, later on top), `deco` small details on top (eyes, lines; never a part). */
export const SHAPES = Object.freeze({
  vlieger: {
    outline: [[100, 24], [152, 84], [100, 150], [48, 84]],
    parts: [
      ['kite1', P([100, 24], [152, 84], [100, 84])],
      ['kite2', P([100, 24], [100, 84], [48, 84])],
      ['kite3', P([48, 84], [100, 84], [100, 150])],
      ['kite4', P([100, 84], [152, 84], [100, 150])],
      ['bow1', P([88, 160], [112, 172], [112, 160], [88, 172])],
      ['bow2', P([62, 176], [84, 188], [84, 176], [62, 188])],
    ],
    deco: line('M100 150Q112 160 100 166T73 182T50 190', 2.6),
  },
  huis: {
    outline: [[44, 172], [156, 172], [156, 102], [172, 102], [100, 38], [28, 102], [44, 102]],
    parts: [
      ['house', P([44, 172], [156, 172], [156, 102], [172, 102], [100, 38], [28, 102], [44, 102])],
      ['roof', P([28, 102], [100, 38], [172, 102])],
      ['door', Rr(88, 128, 26, 44, 6)],
      ['window1', Rr(56, 114, 24, 24, 3)],
      ['window2', Rr(124, 114, 24, 24, 3)],
    ],
    deco: line('M68 114V138M56 126H80M136 114V138M124 126H148', 2.2) + '<circle cx="107" cy="152" r="2.4" fill="#3a2f6b"/>',
  },
  vis: {
    outline: [[176, 100], [122, 60], [68, 92], [24, 62], [30, 100], [24, 138], [68, 108], [122, 140]],
    parts: [
      ['fish', P([176, 100], [122, 60], [68, 92], [24, 62], [30, 100], [24, 138], [68, 108], [122, 140])],
      ['fin', P([104, 86], [126, 100], [104, 116])],
      ['bubble1', C(178, 52, 8)],
      ['bubble2', C(184, 30, 5)],
    ],
    deco: eye(146, 92, 6) + smile(160, 108, 6),
  },
  kroon: {
    outline: [[36, 160], [36, 62], [68, 104], [100, 44], [132, 104], [164, 62], [164, 160]],
    parts: [
      ['crown', P([36, 160], [36, 62], [68, 104], [100, 44], [132, 104], [164, 62], [164, 160])],
      ['band', Rr(36, 128, 128, 32)],
      ['gem1', C(66, 144, 9)],
      ['gem2', C(100, 144, 9)],
      ['gem3', C(134, 144, 9)],
    ],
  },
  boot: {
    outline: [[22, 140], [98, 140], [98, 28], [160, 140], [178, 140], [150, 172], [50, 172]],
    parts: [
      ['water', 'M0 168Q25 160 50 168T100 168T150 168T200 168V200H0Z'],
      ['hull', P([22, 140], [178, 140], [150, 172], [50, 172])],
      ['sail', P([98, 28], [160, 140], [98, 140])],
      ['flag', P([98, 28], [74, 36], [98, 44])],
    ],
    deco: '<circle cx="70" cy="156" r="5" fill="none" stroke="#3a2f6b" stroke-width="2.4"/><circle cx="130" cy="156" r="5" fill="none" stroke="#3a2f6b" stroke-width="2.4"/>',
  },
  ster: {
    outline: starPts(100, 106, 82, 36),
    parts: [['star', P(...starPts(100, 106, 82, 36))], ['cheek1', C(82, 122, 7)], ['cheek2', C(118, 122, 7)]],
    deco: eye(86, 104, 5) + eye(114, 104, 5) + smile(100, 118, 8),
  },
  auto: {
    outline: [[22, 150], [22, 118], [52, 110], [72, 76], [132, 76], [154, 110], [180, 118], [180, 150]],
    parts: [
      ['car', P([22, 150], [22, 118], [52, 110], [72, 76], [132, 76], [154, 110], [180, 118], [180, 150])],
      ['window1', P([80, 86], [98, 86], [98, 110], [64, 110])],
      ['window2', P([106, 86], [126, 86], [142, 110], [106, 110])],
      ['lamp', Rr(166, 124, 12, 10, 3)],
      ['wheel1', C(60, 152, 17)],
      ['wheel2', C(144, 152, 17)],
    ],
    deco: '<circle cx="60" cy="152" r="5" fill="#3a2f6b"/><circle cx="144" cy="152" r="5" fill="#3a2f6b"/>',
  },
  ijsje: {
    outline: [[100, 182], [72, 102], [56, 96], [58, 70], [78, 50], [122, 50], [142, 70], [144, 96], [128, 102]],
    parts: [
      ['scoop', P([72, 102], [56, 96], [58, 70], [78, 50], [122, 50], [142, 70], [144, 96], [128, 102])],
      ['cone', P([100, 182], [72, 102], [128, 102])],
      ['cherry', C(100, 40, 10)],
    ],
    deco: line('M82 118L116 140M88 138L120 118M94 158L108 148', 2) + line('M100 30Q104 18 114 14', 2.4),
  },
  raket: {
    outline: [[100, 22], [124, 58], [124, 126], [150, 164], [122, 152], [78, 152], [50, 164], [76, 126], [76, 58]],
    parts: [
      ['flame', P([84, 152], [116, 152], [100, 186])],
      ['rocket', P([100, 22], [124, 58], [124, 126], [150, 164], [122, 152], [78, 152], [50, 164], [76, 126], [76, 58])],
      ['nose', P([100, 22], [124, 58], [76, 58])],
      ['window', C(100, 88, 13)],
      ['fin1', P([76, 126], [50, 164], [76, 152])],
      ['fin2', P([124, 126], [150, 164], [124, 152])],
    ],
  },
  kat: {
    outline: [[100, 170], [62, 160], [42, 130], [42, 96], [50, 36], [80, 70], [120, 70], [150, 36], [158, 96], [158, 130], [138, 160]],
    parts: [
      ['cat', P([100, 170], [62, 160], [42, 130], [42, 96], [50, 36], [80, 70], [120, 70], [150, 36], [158, 96], [158, 130], [138, 160])],
      ['ear1', P([54, 52], [72, 72], [56, 82])],
      ['ear2', P([146, 52], [128, 72], [144, 82])],
      ['nose', P([92, 122], [108, 122], [100, 132])],
    ],
    deco: eye(80, 106, 7) + eye(120, 106, 7) + line('M100 132Q92 144 84 140M100 132Q108 144 116 140M60 124H84M60 134L84 130M140 124H116M140 134L116 130', 2.2),
  },
  paddenstoel: {
    outline: [[84, 178], [82, 122], [40, 122], [36, 100], [50, 72], [74, 52], [100, 46], [126, 52], [150, 72], [164, 100], [160, 122], [118, 122], [116, 178]],
    parts: [
      ['grass', 'M0 178Q40 170 100 176T200 174V200H0Z'],
      ['stem', P([84, 178], [82, 122], [118, 122], [116, 178])],
      ['cap', P([40, 122], [36, 100], [50, 72], [74, 52], [100, 46], [126, 52], [150, 72], [164, 100], [160, 122])],
      ['spot1', C(74, 90, 10)],
      ['spot2', C(110, 70, 9)],
      ['spot3', C(136, 100, 8)],
    ],
    deco: eye(92, 150, 4) + eye(108, 150, 4) + smile(100, 160, 6),
  },
  boom: {
    outline: [[88, 180], [88, 142], [40, 142], [70, 112], [50, 112], [80, 78], [64, 78], [100, 28], [136, 78], [120, 78], [150, 112], [130, 112], [160, 142], [112, 142], [112, 180]],
    parts: [
      ['trunk', Rr(88, 136, 24, 44)],
      ['tree', P([40, 142], [70, 112], [50, 112], [80, 78], [64, 78], [100, 28], [136, 78], [120, 78], [150, 112], [130, 112], [160, 142])],
      ['ball1', C(84, 100, 7)],
      ['ball2', C(118, 122, 7)],
      ['ball3', C(100, 64, 6)],
    ],
  },
  hart: {
    outline: heartPts(100, 104, 4.8, 22),
    parts: [['heart', P(...heartPts(100, 104, 4.8, 44))], ['heart2', P(...heartPts(100, 102, 2.2, 36))]],
  },
  vlinder: {
    outline: [[100, 66], [128, 34], [168, 38], [174, 86], [140, 104], [166, 140], [150, 172], [112, 152], [100, 166], [88, 152], [50, 172], [34, 140], [60, 104], [26, 86], [32, 38], [72, 34]],
    parts: [
      ['butterfly', P([100, 66], [128, 34], [168, 38], [174, 86], [140, 104], [166, 140], [150, 172], [112, 152], [100, 166], [88, 152], [50, 172], [34, 140], [60, 104], [26, 86], [32, 38], [72, 34])],
      ['spot1', C(140, 66, 14)],
      ['spot2', C(60, 66, 14)],
      ['spot3', C(136, 140, 10)],
      ['spot4', C(64, 140, 10)],
      ['body', E(100, 112, 9, 50)],
    ],
    deco: line('M96 64Q88 44 80 40M104 64Q112 44 120 40', 2.4),
  },
  kasteel: {
    outline: [[30, 180], [30, 60], [50, 60], [50, 76], [70, 76], [70, 60], [90, 60], [90, 76], [110, 76], [110, 60], [130, 60], [130, 76], [150, 76], [150, 60], [170, 60], [170, 180]],
    parts: [
      ['castle', P([30, 180], [30, 60], [50, 60], [50, 76], [70, 76], [70, 60], [90, 60], [90, 76], [110, 76], [110, 60], [130, 60], [130, 76], [150, 76], [150, 60], [170, 60], [170, 180])],
      ['door', 'M80 180V146A20 20 0 0 1 120 146V180Z'],
      ['window1', 'M48 120V104A10 10 0 0 1 68 104V120Z'],
      ['window2', 'M132 120V104A10 10 0 0 1 152 104V120Z'],
    ],
  },
});
export const SHAPE_IDS = Object.freeze(Object.keys(SHAPES));

/** The round parts redrawn along the smooth line of `ROUND` (the same ids), for `pageOf(shape, { smooth: true })`. */
const outlineOf = (id) => SHAPES[id].outline;
export const SMOOTH = Object.freeze({
  vis: { fish: smoothPath(outlineOf('vis'), ROUND.vis) },
  ijsje: { scoop: smoothPath(outlineOf('ijsje').slice(1), [0, 7]) },
  kat: { cat: smoothPath(outlineOf('kat'), ROUND.kat) },
  paddenstoel: { cap: smoothPath(outlineOf('paddenstoel').slice(2, 11), [0, 8]) },
  hart: { heart: smoothPath(heartPts(100, 104, 4.8, 44), [0, 22]), heart2: smoothPath(heartPts(100, 102, 2.2, 36), [0, 18]) },
  vlinder: { butterfly: smoothPath(outlineOf('vlinder'), ROUND.vlinder) },
});

/**
 * The sets in the menu: what the dots are called, for which ages, and per picture its shape and how many dots.
 * `kind`: 'num' (1, 2, 3 …), 'abc' (A, B, C …) or 'skip' (`step`, 2·step, 3·step …).
 */
export const SETS = Object.freeze({
  s10: { age: '3-5', kind: 'num', pics: [['vlieger', 6], ['huis', 7], ['vis', 8], ['kroon', 8], ['boot', 9], ['ster', 10]] },
  s20: { age: '6-7', kind: 'num', pics: [['auto', 12], ['ijsje', 14], ['raket', 15], ['kat', 16], ['paddenstoel', 18], ['boom', 20]] },
  s30: { age: '6-7', kind: 'num', pics: [['hart', 22], ['paddenstoel', 24], ['vis', 25], ['kat', 26], ['vlinder', 28], ['kasteel', 30]] },
  abc: { age: '8-10', kind: 'abc', pics: [['kroon', 12], ['auto', 14], ['raket', 18], ['vlinder', 20], ['boom', 24], ['kasteel', 26]] },
  skip: { age: '8-10', kind: 'skip', pics: [['huis', 10, 2], ['vis', 12, 5], ['ster', 10, 10], ['ijsje', 14, 3], ['boot', 12, 4], ['boom', 20, 5]] },
});
export const SET_IDS = Object.freeze(Object.keys(SETS));
export const PICS_PER_SET = 6;

/** The picture of menu cell `id` ('s10-3'): { id, set, n, shape, count, step, kind } or null. */
export function pictureFor(id) {
  const m = /^([a-z0-9]+)-(\d+)$/.exec(String(id));
  if (!m || !SETS[m[1]]) return null;
  const set = SETS[m[1]];
  const k = Number(m[2]);
  const p = set.pics[k - 1];
  if (!p) return null;
  return { id: `${m[1]}-${k}`, set: m[1], n: k, shape: p[0], count: p[1], step: p[2] || 1, kind: set.kind, age: set.age };
}
export const ALL_IDS = Object.freeze(SET_IDS.flatMap((s) => SETS[s].pics.map((_, i) => `${s}-${i + 1}`)));
