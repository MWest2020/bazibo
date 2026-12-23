// Zoek de verschillen: where a thing may go in a Verhalen background (pure, no DOM). What the background has at a point
// (the ground, the far ground, the water, a branch, a wall, or the sky) is read from Verhalen's own FLOORS
// (web/games/verhalen/scenes.js), the same way its scene lint does (tests/verhalen-scenes.test.js); the keep-out areas
// are the drawings of the background that no added, moved or grown thing may cover: the sun and the moon, the
// background's own clouds, a window, a lamp, the houses of a town, a tree's crown, the bunting (the gap of the design,
// docs/plans/designs-2026-12b.md: "an added cloud can sit over the sun").
import { FLOORS } from '../verhalen/scenes.js';

/** A closed path of the backgrounds (M L H V Q T, absolute or relative, Z) as a polygon of points. */
export function polygon(d) {
  const pts = [];
  let x = 0;
  let y = 0;
  let cx = 0; // the last control point, for T
  let cy = 0;
  let prevQ = false;
  const quad = (x1, y1, x2, y2) => {
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      pts.push([(1 - t) ** 2 * x + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) ** 2 * y + 2 * t * (1 - t) * y1 + t * t * y2]);
    }
    [cx, cy, x, y, prevQ] = [x1, y1, x2, y2, true];
  };
  const toks = d.match(/[MLHVQTZmlhvqtz]|-?\d*\.?\d+/g) || [];
  let cmd = '';
  for (let i = 0; i < toks.length; ) {
    if (/[A-Za-z]/.test(toks[i])) cmd = toks[i++];
    const n = () => Number(toks[i++]);
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0;
    const by = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
      case 'L':
        x = bx + n();
        y = by + n();
        pts.push([x, y]);
        prevQ = false;
        break;
      case 'H':
        x = bx + n();
        pts.push([x, y]);
        prevQ = false;
        break;
      case 'V':
        y = (rel ? y : 0) + n();
        pts.push([x, y]);
        prevQ = false;
        break;
      case 'Q': {
        const x1 = bx + n();
        const y1 = by + n();
        quad(x1, y1, bx + n(), by + n());
        break;
      }
      case 'T': {
        const x1 = prevQ ? 2 * x - cx : x;
        const y1 = prevQ ? 2 * y - cy : y;
        quad(x1, y1, bx + n(), by + n());
        break;
      }
      case 'Z':
        break;
      default:
        throw new Error(`path command ${cmd}`);
    }
  }
  return pts;
}

const polys = new Map();
/** Is (px, py) inside a region of FLOORS: a closed path, or an ellipse [cx, cy, rx, ry]? */
export function insideRegion(region, px, py) {
  if (Array.isArray(region) && typeof region[0] === 'number') {
    const [ex, ey, rx, ry] = region;
    return ((px - ex) / rx) ** 2 + ((py - ey) / ry) ** 2 <= 1;
  }
  if (!polys.has(region)) polys.set(region, polygon(region));
  const poly = polys.get(region);
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** What background `bg` has at (x, y): the last region painted there ('ground', 'far', 'water', 'perch', 'wall'), or 'sky'. */
export function surface(bg, x, y) {
  let what = 'sky';
  for (const [kind, region] of FLOORS[bg] || []) if (insideRegion(region, x, y)) what = kind;
  return what;
}

/** Backgrounds with no sky (a burrow, a room): nothing is added in the air there. */
export const NO_SKY = Object.freeze(['burrow', 'burrowDark', 'room', 'kitchen', 'warmroom']);

// The keep-out areas per background, [x, y, w, h] on the 400 x 300 page: the drawings of each background in
// art.js, art-ll.js and art-esopet.js, measured in the browser (getBoundingClientRect of each drawing) and rounded
// outwards. A new background needs its line (tests/verschillen.test.js: every background of FLOORS has one).
const SUN_TL = (x, y, r = 24) => [x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4];
const CLOUD_AT = (x, y, s) => [Math.round(x - 48 * s), Math.round(y - 44 * s), Math.round(98 * s), Math.round(54 * s)];
const STARS = [[40, 30], [110, 60], [200, 24], [290, 50], [360, 28], [70, 100], [330, 96]].map(([x, y]) => [x - 7, y - 7, 14, 14]);
const BUNTING = [0, 10, 400, 40];
export const KEEP_OUT = Object.freeze({
  meadow: [SUN_TL(340, 52), CLOUD_AT(90, 60, 0.8)],
  sunset: [SUN_TL(320, 150, 34)],
  mountain: [[160, 46, 62, 42]], // the snow on the high top
  oak: [[0, 0, 262, 122], [56, 84, 28, 154]], // the oak's crown and branch (the raven's perch), its trunk
  picnic: [SUN_TL(70, 54, 22)],
  wheatfield: [SUN_TL(60, 54, 22), [240, 180, 140, 58]], // the wheat
  forest: [[0, 74, 146, 128], [282, 72, 118, 130]], // the bushes at both sides
  world: [SUN_TL(60, 60)],
  slope: [],
  burrow: [[75, 75, 30, 30], [295, 75, 30, 30], [56, 28, 24, 64], [318, 28, 22, 64]], // the two lamps, the roots
  burrowDark: [[75, 75, 30, 30], [295, 75, 30, 30], [56, 28, 24, 64], [318, 28, 22, 64]],
  room: [[246, 36, 128, 104]], // the window
  kitchen: [[286, 46, 88, 78]],
  warmroom: [[36, 46, 108, 88]],
  lake: [SUN_TL(70, 54, 22), [278, 185, 44, 28]], // the sun, the lily of the background
  jungle: [[0, 0, 400, 124]], // the leaves and the hanging vines
  party: [CLOUD_AT(70, 110, 1.2), CLOUD_AT(330, 90, 1.1), BUNTING],
  night: [[304, 44, 52, 52], BUNTING, ...STARS], // the moon, the bunting, the stars
  sky: [CLOUD_AT(70, 70, 0.9), CLOUD_AT(340, 50, 0.8), CLOUD_AT(90, 270, 1.4), CLOUD_AT(320, 280, 1.3)],
  above: [CLOUD_AT(330, 50, 0.8)],
  pond: [SUN_TL(60, 50, 22), [4, 76, 104, 138], [328, 80, 72, 124]], // the sun, the two palms
  harbour: [SUN_TL(330, 50), CLOUD_AT(110, 60, 0.8), [4, 96, 44, 82], [48, 84, 44, 94], [92, 72, 44, 106], [136, 96, 44, 82]], // the sun, the cloud, the gables on the quay
  heath: [SUN_TL(330, 56), CLOUD_AT(90, 70, 0.8), [12, 118, 60, 74], [338, 114, 60, 74]], // the sun, the cloud, the birches
  river: [CLOUD_AT(320, 50, 0.8), [34, 70, 38, 100], [78, 96, 64, 74], [146, 46, 34, 124], [198, 95, 124, 75]], // the cloud, the towers and gables on the far bank
  square: [[0, 104, 400, 108], [12, 30, 16, 190], [372, 30, 16, 190], [16, 30, 368, 48]], // the gables, the posts, the garland
  storm: [[28, 3, 126, 70], [234, 0, 135, 65]], // the grey clouds
  flood: [SUN_TL(320, 70, 26), [48, 121, 44, 51], [131, 127, 38, 43], [320, 125, 41, 47]], // the sun, the mills
  dyke: [SUN_TL(360, 60), [310, 145, 41, 47]], // the sun, the mill
  dykestorm: [[234, 0, 135, 65], [310, 145, 41, 47]], // the grey cloud, the mill
  hills: [SUN_TL(340, 50), CLOUD_AT(100, 56, 0.8)],
  dawn: [SUN_TL(330, 120, 30)],
  nighthills: [[306, 46, 48, 48], ...STARS], // the moon, the stars
  fields: [SUN_TL(320, 54), CLOUD_AT(100, 60, 0.8), [16, 104, 28, 100], [56, 104, 28, 100], [336, 104, 28, 100]], // the sun, the cloud, the poplars
  village: [SUN_TL(320, 54), CLOUD_AT(100, 60, 0.8), [16, 104, 28, 100], [56, 104, 28, 100], [336, 104, 28, 100], [72, 138, 56, 66], [286, 172, 61, 32]], // and the village far off
  ardennes: [SUN_TL(80, 150, 30), [158, 132, 234, 76]], // the sun, the pines
  brook: [SUN_TL(330, 50)],
  savanna: [SUN_TL(330, 60, 28), [272, 134, 68, 70]], // the sun, the tree
  frogpond: [SUN_TL(330, 50, 22), [22, 146, 32, 68], [352, 146, 32, 68]], // the sun, the reeds
});

/** The keep-out areas of background `bg` as boxes { x, y, w, h }. */
export function keepOut(bg) {
  return (KEEP_OUT[bg] || []).map(([x, y, w, h]) => ({ x, y, w, h }));
}
