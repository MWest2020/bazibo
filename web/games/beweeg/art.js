// Beweegdisco's drawings, all ours, in code (no ids, url(#), styles or text): a picture per move (a
// child doing it, with a mark that shows how), so children who do not read can follow, and the
// home tile. The room, the disco ball and Blokje come from Disco's art.js.
import { dancerSvg } from '../disco/art.js';
import { isOn } from '../../js/release.js';

const INK = '#28245c';
const SKIN = '#f4c7a1';
const SHIRT = '#56b6e8';
const MARK = '#f08a2c';

/** A child as lines: head at (hx, hy), the body from neck to hip, arms and legs as [x1 y1 x2 y2]. */
function kid({ head = [32, 14], body = [[32, 21], [32, 38]], arms = [], legs = [] }) {
  const line = ([x1, y1, x2, y2], c, w) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  return `${legs.map((l) => line(l, INK, 4.5)).join('')}${line([...body[0], ...body[1]], SHIRT, 9)}${arms.map((a) => line(a, SKIN, 4.5)).join('')}<circle cx="${head[0]}" cy="${head[1]}" r="6.5" fill="${SKIN}" stroke="${INK}" stroke-width="1.5"/><path d="M${head[0] - 2.5} ${head[1] + 1.5}q2.5 2.5 5 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`;
}

const ARC = (d) => `<path d="${d}" fill="none" stroke="${MARK}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 4"/>`;
const ARROW = (x, y, dir) => `<path d="M${x} ${y}l${dir === 'up' ? '-4 6M' + x + ' ' + y + 'l4 6' : dir === 'down' ? '-4 -6M' + x + ' ' + y + 'l4 -6' : '-6 -4M' + x + ' ' + y + 'l-6 4'}" stroke="${MARK}" stroke-width="2.5" stroke-linecap="round"/>`;
const GROUND = '<path d="M10 60H54" stroke="#c8c2f0" stroke-width="3" stroke-linecap="round"/>';

export const MOVE_ART = Object.freeze({
  march: GROUND + kid({ arms: [[32, 24, 24, 32], [32, 24, 40, 18]], legs: [[32, 38, 28, 59], [32, 38, 40, 44], [40, 44, 38, 54]] }) + ARC('M44 40q6 -6 0 -12'),
  arms: GROUND + kid({ arms: [[32, 23, 24, 4], [32, 23, 40, 4]], legs: [[32, 38, 27, 59], [32, 38, 37, 59]] }) + ARROW(18, 6, 'up') + ARROW(46, 6, 'up'),
  tall: GROUND + kid({ head: [32, 12], body: [[32, 19], [32, 36]], arms: [[32, 21, 30, 2], [32, 21, 34, 2]], legs: [[32, 36, 30, 56], [32, 36, 34, 56]] }) + ARROW(46, 10, 'up') + '<path d="M46 10V28" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round"/>',
  toes: GROUND + kid({ head: [44, 34], body: [[40, 30], [26, 32]], arms: [[38, 31, 40, 56], [36, 31, 34, 56]], legs: [[26, 32, 26, 59], [26, 32, 32, 59]] }) + ARC('M50 22q6 10 -2 18'),
  breathe: GROUND + kid({ arms: [[32, 23, 20, 8], [32, 23, 44, 8]], legs: [[32, 38, 27, 59], [32, 38, 37, 59]] }) + '<path d="M50 20q6 -4 10 0M50 26q6 -4 10 0M4 20q6 -4 10 0" fill="none" stroke="#7bdff2" stroke-width="2.5" stroke-linecap="round"/>',
  sway: GROUND + kid({ head: [26, 14], body: [[28, 21], [32, 38]], arms: [[28, 23, 18, 6], [28, 23, 34, 4]], legs: [[32, 38, 27, 59], [32, 38, 37, 59]] }) + ARC('M44 12q8 8 0 16'),
  clap: GROUND + kid({ arms: [[32, 24, 38, 18], [32, 24, 38, 22]], legs: [[32, 38, 27, 59], [32, 38, 37, 59]] }) + '<path d="M44 12l4 -4M46 18h6M44 24l4 4" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round"/>',
  spin: GROUND + kid({ arms: [[32, 24, 20, 28], [32, 24, 44, 28]], legs: [[32, 38, 28, 59], [32, 38, 36, 59]] }) + '<path d="M14 46a20 7 0 1 0 8 -6" fill="none" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round"/><path d="M22 40l1 6 -6 0" fill="none" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  shake: GROUND + kid({ arms: [[32, 24, 18, 30], [32, 24, 46, 30]], legs: [[32, 38, 25, 59], [32, 38, 39, 59]] }) + '<path d="M12 24l-4 4 4 4M52 24l4 4 -4 4M20 54l-4 3M44 54l4 3" fill="none" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  freeze: GROUND + kid({ arms: [[32, 24, 22, 16], [32, 24, 42, 32]], legs: [[32, 38, 26, 59], [32, 38, 38, 59]] }) + '<g stroke="#5fb8e8" stroke-width="2.5" stroke-linecap="round"><path d="M50 6v16M43 10l14 8M57 10l-14 8"/></g>',
  jump: '<path d="M10 62H54" stroke="#c8c2f0" stroke-width="3" stroke-linecap="round"/>' + kid({ head: [32, 10], body: [[32, 17], [32, 33]], arms: [[32, 20, 22, 12], [32, 20, 42, 12]], legs: [[32, 33, 27, 48], [32, 33, 37, 48]] }) + ARROW(50, 30, 'up') + '<path d="M50 30V50" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="3 4"/>',
  star: GROUND + kid({ arms: [[32, 24, 14, 10], [32, 24, 50, 10]], legs: [[32, 38, 18, 59], [32, 38, 46, 59]] }) + '<path d="M8 34l4 -2M56 34l-4 -2" stroke="#f08a2c" stroke-width="2.5" stroke-linecap="round"/>',
  hop: GROUND + kid({ head: [30, 10], body: [[30, 17], [30, 34]], arms: [[30, 20, 20, 24], [30, 20, 40, 24]], legs: [[30, 34, 30, 54], [30, 34, 38, 40], [38, 40, 36, 46]] }) + ARC('M44 52q6 -10 12 0'),
});

/** A move's picture (viewBox 0 0 64 64). */
export function moveSvg(id) {
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${(isOn('kunst-polish') && POLISHED[id]) || MOVE_ART[id] || ''}</svg>`;
}

// 'kunst-polish' (Mark, 11 Dec 2026: "Iets meer refined images"): standing tall, the hands reached past the top of the
// picture and were cut off flat; they stop just inside it now
const POLISHED = Object.freeze({
  tall: MOVE_ART.tall.replace('M32 21L30 2', 'M32 21L30 4').replace('M32 21L34 2', 'M32 21L34 4'),
});

/** The home tile: Blokje doing a star jump on a dance floor, with a little heart for moving. */
export function tileSvg() {
  return `<svg class="bw-tile-svg" viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" rx="18" fill="#2f6f9a"/>
<rect x="0" y="96" width="40" height="24" fill="#b8f2a0" opacity="0.85"/><rect x="40" y="96" width="40" height="24" fill="#ffd166" opacity="0.85"/><rect x="80" y="96" width="40" height="24" fill="#ff8fb1" opacity="0.85"/>
<path d="M90 18c-4-6-14-3-12 4 1 5 12 12 12 12s11-7 12-12c2-7-8-10-12-4z" fill="#ff6f91" stroke="#c43e63" stroke-width="2"/>
<path d="M14 30l6-4M18 44l7 0" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>
<g transform="translate(30 30) scale(0.6)">${dancerSvg('blokje').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
}

/** The how-to picture: three of the moves side by side. */
export function howSvg() {
  return `<svg viewBox="0 0 192 64" aria-hidden="true"><g>${MOVE_ART.march}</g><g transform="translate(64 0)">${MOVE_ART.star}</g><g transform="translate(128 0)">${MOVE_ART.freeze}</g></svg>`;
}
