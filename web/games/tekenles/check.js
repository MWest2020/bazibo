// Leren tekenen: the gentle look at a child's lines. Pure, tested in tests/tekenles.test.js.
//
// It never says "wrong" and never gives a score: it only chooses which kind words come next.
//   - 'good':  the line goes along most of the example ("Mooi zo!"). Verder glows.
//   - 'more':  a good start, part of the line is still to go ("Goed bezig! Maak de lijn af."). The start of the
//              piece still to draw glows.
//   - 'again': the lines are mostly away from the dotted line ("Probeer het nog eens langs de stippellijn.").
//              The start dot glows. Undo and Verder still work.
// With the dotted line off (Zelf tekenen) the child draws beside nothing, so nothing is compared: any line is
// 'good' ("Mooi! Zo teken jij het.").
// Verder is always there, whatever this says (Mark, 14 Dec 2026, the proposal: "Volgende stap is altijd tikbaar").
//
// Everything is in the page's 100 x 100 units (paths.js).
import { resample, polyLength } from './paths.js';

/** How far (page units) a child's line may be from the example and still count as "along it". */
export const NEAR = 7;
/** The share of the example a child's lines must go along for 'good', and for 'more'. */
export const GOOD_COVER = 0.6;
export const SOME_COVER = 0.2;
/** The share of a child's line that must be near the example (else it is scribbled somewhere else). */
export const GOOD_ON = 0.5;
/** A tap is a dot: a line shorter than this still counts where it is (an eye). */
const DOT = 0.5;

const near = (p, pts, tol) => {
  const t2 = tol * tol;
  for (const q of pts) {
    const dx = p[0] - q[0];
    const dy = p[1] - q[1];
    if (dx * dx + dy * dy <= t2) return true;
  }
  return false;
};

/** The child's lines as points every unit (a dot stays one point). */
const inkPoints = (strokes) => strokes.flatMap((s) => (polyLength(s) < DOT ? [s[0]] : resample(s, 1)));

/**
 * How the child's `strokes` (polylines) go along the example `guide` (polylines): `cover`, the share of the
 * example with a child's line near it; `on`, the share of the child's line near the example; `gaps`, per piece of
 * the example the first point that has no line near it yet (null when the piece is done).
 */
export function compare(guide, strokes, tol = NEAR) {
  const ink = inkPoints(strokes.filter((s) => s.length));
  const pieces = guide.map((g) => resample(g, 1.5));
  let total = 0;
  let covered = 0;
  const gaps = [];
  for (const pts of pieces) {
    let gap = null;
    for (const p of pts) {
      total++;
      if (near(p, ink, tol)) covered++;
      else if (!gap) gap = p;
    }
    // a small piece (an eye, a spot) with a dot in it counts as done: a dot at its middle is near only part of its ring
    if (gap && pts.length && pts.some((p) => near(p, ink, tol)) && polyLength(pts) < 30) {
      covered += pts.filter((p) => !near(p, ink, tol)).length;
      gap = null;
    }
    gaps.push(gap);
  }
  const guidePts = pieces.flat();
  const on = ink.length ? ink.filter((p) => near(p, guidePts, tol * 1.5)).length / ink.length : 0;
  return { cover: total ? covered / total : 0, on, gaps };
}

/**
 * Which kind words: 'none' (no line yet), 'good', 'more' or 'again' (see the top of this file). `guided`: the
 * dotted line is on; without it every line is 'good'.
 */
export function judge(guide, strokes, { guided = true, tol = NEAR } = {}) {
  if (!strokes.some((s) => s.length)) return { say: 'none', cover: 0, on: 0, gaps: guide.map((g) => g[0] || null) };
  const r = compare(guide, strokes, tol);
  if (!guided) return { ...r, say: 'good' };
  if (r.on < GOOD_ON && r.cover < GOOD_COVER) return { ...r, say: 'again' };
  if (r.cover >= GOOD_COVER) return { ...r, say: 'good' };
  return { ...r, say: r.cover >= SOME_COVER ? 'more' : 'again' };
}
