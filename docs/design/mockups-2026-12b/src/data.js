// Real content for the mockups of docs/plans/designs-2026-12b.md: the pictures and the differences come from the lab
// generators (tools/lab/verschillen-gen.js, tools/lab/weg-gen.js) and Verhalen's own scene art, so a mockup shows what
// the generator really makes. Served from the repo root (render.py starts the server), hence the absolute paths.
import { sceneDataSvg } from '/web/games/verhalen/art.js';
import { SCENES, FLOORS } from '/web/games/verhalen/scenes.js';
import { makePuzzle, BANDS as SPOT_BANDS } from '/tools/lab/verschillen-gen.js';
import { measurer } from '/tools/lab/verschillen-dom.js';
import { makeMaze, BANDS as MAZE_BANDS } from '/tools/lab/weg-gen.js';

export { SPOT_BANDS, MAZE_BANDS, SCENES };
let measure = null;

/** A spot-the-difference puzzle from scene `sceneId` (e.g. 'schildpad.3') for band '3-5' | '6-7' | '8-10': the first
 *  seed from `seed` on that works. { id, seed, aSvg, bSvg, diffs: [{ kind, side, boxes: [{x,y,w,h}], hit }] }, the
 *  boxes on the 400 x 300 page of a picture. The SVGs have viewBox 0 0 400 300 and class `vh-art`. */
export function spot(sceneId, band, seed = 1) {
  measure ||= measurer(sceneDataSvg);
  const sc = SCENES[sceneId];
  if (!sc) throw new Error(`no scene ${sceneId}`);
  for (let s = seed; s < seed + 400; s++) {
    const p = makePuzzle(sc, FLOORS[sc.bg], measure, band, s);
    if (p) return { id: sceneId, seed: s, aSvg: sceneDataSvg(p.a), bSvg: sceneDataSvg(p.b), diffs: p.diffs };
  }
  throw new Error(`scene ${sceneId} holds no ${band} puzzle`);
}

/** A maze for band '3-5' | '6-7' | '8-10': { cols, rows, open (bit mask per cell: N 1, E 2, S 4, W 8), start, goal,
 *  way (the one way, a list of cells, cell = row * cols + col), turns }. `wide` for a sideways screen. */
export const maze = (band, seed = 1, { wide = false } = {}) => makeMaze(band, seed, { wide });
