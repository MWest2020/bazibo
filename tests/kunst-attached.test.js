// Kunst (art) lint: a part that hangs on a body is joined to it along an edge, never by a single point.
// Mark's mail of 11 Dec 2026: "Iets meer refined images … visje met zwevende staart". Kleurplaten's fish (and with it the
// fish in Letters, Paartjes and Kwartet) had a tail that touched its body only with its tip; the bird's and the little
// fish's on the whale page the same. That class is mechanical: every Kleurplaten region is one closed path, so the
// overlap of a tail with its body can be measured. Here every page's parts that hang on another part (PARTS) are
// rasterised on a 0.5-unit grid of the 200 x 200 page and must overlap the part they hang on along MIN_JOINED of
// their own size or more, with the flag 'kunst-polish' on (its POLISHED parts); with it off the pages are as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PICTURES, POLISHED } from '../web/games/kleuren/pictures.js';
import { MORE_PICTURES } from '../web/games/kleuren/pictures-meer.js';

/** A part that hangs on another: [part, the part it hangs on], for every page that has both. */
const PARTS = [['tail', 'body'], ['fishtail', 'fish'], ['fin', 'body'], ['fin1', 'body'], ['fin2', 'body'], ['paw1', 'body'], ['paw2', 'body'],
  ['leg1', 'body'], ['leg2', 'body'], ['leg3', 'body'], ['leg4', 'body'], ['neck', 'body'], ['trunk', 'head'], ['beak', 'head'],
  ['ear', 'head'], ['ear1', 'head'], ['ear2', 'head'], ['tail', 'shell'], ['leg1', 'shell'], ['leg4', 'shell']];
/**
 * How wide a part must be joined (joined(): the overlap's length over the part's own): measured on the pages of 14 Dec
 * 2026, the tails that touched with a tip 0.10-0.19 (fish, bird, the whale's little fish, the tortoise's tail on its
 * shell, which is joined to the rim instead: ALSO_ON), every other part 0.27 or more.
 */
const MIN_JOINED = 0.25;
/** A part that is joined to another part than the one PARTS names: [page, part, the part it is joined to]. */
const ALSO_ON = [['schildpad', 'tail', 'rim']];
const STEP = 0.5;

/** An absolute SVG path (M L H V Q T C A Z, as pictures.js writes them) as polygons of points. */
export function flatten(d) {
  const tok = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const polys = [];
  let pts = [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let qx = 0;
  let qy = 0;
  const num = () => Number(tok[i++]);
  const close = () => { if (pts.length > 2) polys.push(pts); pts = []; };
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
    assert.ok(cmd === cmd.toUpperCase(), `relative command ${cmd} in ${d.slice(0, 40)}: write it absolute`);
    if (cmd === 'M') { close(); x = num(); y = num(); sx = x; sy = y; pts.push([x, y]); cmd = 'L'; }
    else if (cmd === 'L') { x = num(); y = num(); pts.push([x, y]); }
    else if (cmd === 'H') { x = num(); pts.push([x, y]); }
    else if (cmd === 'V') { y = num(); pts.push([x, y]); }
    else if (cmd === 'Q' || cmd === 'T') {
      if (cmd === 'Q') { qx = num(); qy = num(); } else { qx = 2 * x - qx; qy = 2 * y - qy; }
      const ex = num(); const ey = num();
      for (let k = 1; k <= 16; k += 1) { const t = k / 16; const u = 1 - t; pts.push([u * u * x + 2 * u * t * qx + t * t * ex, u * u * y + 2 * u * t * qy + t * t * ey]); }
      x = ex; y = ey;
    } else if (cmd === 'C') {
      const c1x = num(); const c1y = num(); const c2x = num(); const c2y = num(); const ex = num(); const ey = num();
      for (let k = 1; k <= 16; k += 1) { const t = k / 16; const u = 1 - t; pts.push([u ** 3 * x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t ** 3 * ex, u ** 3 * y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t ** 3 * ey]); }
      qx = c2x; qy = c2y; x = ex; y = ey;
    } else if (cmd === 'A') {
      // endpoint to centre (SVG 1.1 F.6.5), rotation 0 as pictures.js writes them
      let rx = Math.abs(num()); let ry = Math.abs(num()); num(); const large = num(); const sweep = num(); const ex = num(); const ey = num();
      const x1 = (x - ex) / 2; const y1 = (y - ey) / 2;
      const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
      if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
      const sign = large === sweep ? -1 : 1;
      const co = sign * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1) / (rx * rx * y1 * y1 + ry * ry * x1 * x1)));
      const cx = co * ((rx * y1) / ry) + (x + ex) / 2; const cy = co * (-(ry * x1) / rx) + (y + ey) / 2;
      const a0 = Math.atan2((y - cy) / ry, (x - cx) / rx); let da = Math.atan2((ey - cy) / ry, (ex - cx) / rx) - a0;
      if (sweep && da < 0) da += 2 * Math.PI;
      if (!sweep && da > 0) da -= 2 * Math.PI;
      for (let k = 1; k <= 24; k += 1) { const a = a0 + (da * k) / 24; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
      x = ex; y = ey;
    } else if (cmd === 'Z') { x = sx; y = sy; close(); }
    else throw new Error(`path command ${cmd}`);
  }
  close();
  return polys;
}

/** The grid cells (centres, STEP apart) inside a path (non-zero winding off; even-odd as the pages are simple shapes). */
function cells(d) {
  const polys = flatten(d);
  const inside = (px, py) => {
    let n = 0;
    for (const p of polys) for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
      const [xa, ya] = p[a]; const [xb, yb] = p[b];
      if ((ya > py) !== (yb > py) && px < ((xb - xa) * (py - ya)) / (yb - ya) + xa) n += 1;
    }
    return n % 2 === 1;
  };
  const xs = polys.flat().map((q) => q[0]); const ys = polys.flat().map((q) => q[1]);
  const set = new Set();
  for (let gx = Math.floor(Math.min(...xs)); gx <= Math.max(...xs); gx += STEP) {
    for (let gy = Math.floor(Math.min(...ys)); gy <= Math.max(...ys); gy += STEP) if (inside(gx + STEP / 2, gy + STEP / 2)) set.add(`${gx},${gy}`);
  }
  return set;
}

const extent = (set) => {
  const xy = [...set].map((c) => c.split(',').map(Number));
  if (!xy.length) return 0;
  const xs = xy.map((q) => q[0]); const ys = xy.map((q) => q[1]);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + STEP;
};

/** The overlap of two regions, in units². */
export function overlap(d1, d2) {
  const a = cells(d1);
  let n = 0;
  for (const c of cells(d2)) if (a.has(c)) n += 1;
  return n * STEP * STEP;
}

/**
 * How wide a part is joined to what it hangs on, against its own size: the longer side of their overlap over the
 * longer side of the part (a tail tucked under its body along its base about 0.4-1; a tail touching with its tip 0.1-0.2).
 */
export function joined(part, on) {
  const a = cells(on);
  const p = cells(part);
  const both = new Set([...p].filter((c) => a.has(c)));
  return extent(both) / extent(p);
}

const pages = [...PICTURES, ...MORE_PICTURES];
const polishedD = (page, id) => (POLISHED[page.id] && POLISHED[page.id][id]) || page.regions.find((r) => r.id === id)?.d;

test('the path reader: a circle and a square overlap by what geometry says', () => {
  const sq = 'M0 0H10V10H0Z';
  assert.equal(overlap(sq, 'M5 0H15V10H5Z'), 50);
  const circle = 'M0 50A50 50 0 1 0 100 50A50 50 0 1 0 0 50Z';
  assert.ok(Math.abs(overlap(circle, circle) - Math.PI * 2500) < 60);
});

test('with kunst-polish, every part that hangs on another is joined to it along an edge, not by a point', () => {
  const thin = [];
  for (const page of pages) {
    const ids = new Set(page.regions.map((r) => r.id));
    for (const [part, on] of PARTS) {
      if (!ids.has(part) || !ids.has(on)) continue;
      const also = ALSO_ON.find(([p, q]) => p === page.id && q === part);
      const j = Math.max(joined(polishedD(page, part), polishedD(page, on)), also ? joined(polishedD(page, part), polishedD(page, also[2])) : 0);
      if (!(j >= MIN_JOINED)) thin.push(`${page.id}: ${part} on ${on} is joined over ${j.toFixed(2)} of its size`);
    }
  }
  assert.deepEqual(thin, [], 'redraw these parts in POLISHED (web/games/kleuren/pictures.js) so they reach into what they hang on');
});

test('POLISHED only redraws parts that exist, with the same ids (a saved colouring keeps its colours)', () => {
  for (const [id, parts] of Object.entries(POLISHED)) {
    const page = pages.find((p) => p.id === id);
    assert.ok(page, `POLISHED.${id}: no such page`);
    for (const part of Object.keys(parts)) assert.ok(page.regions.some((r) => r.id === part), `POLISHED.${id}.${part}: no such part`);
  }
});
