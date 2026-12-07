// The decoder of Tekenen's drawing text as it was on main with the paint bucket and "Gladde lijnen"
// but before the circle and square stamps and "Meer kleuren" (web/games/tekenen/drawing.js at
// 8b48b08, the version in the hands of players on 7 Dec 2026), frozen here so tests/tekenen.test.js
// can show what that app makes of a text written by this version. Do not change it.
const DRAWING_MAX = 24000;
const PALETTE_LENGTH = 16;
const STAMPS_LENGTH = 5;
const MAX_FILLS = 200;
const LINES = new Set([0, 2, 4, 6, 8]);
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VAL = Object.fromEntries([...B64].map((ch, i) => [ch, i]));
const read2 = (s, i) => {
  const hi = VAL[s[i]];
  const lo = VAL[s[i + 1]];
  return hi === undefined || lo === undefined ? null : hi * 64 + lo;
};
const okColour = (c) => Number.isInteger(c) && c >= 0 && c < PALETTE_LENGTH;
const okSize = (z) => Number.isInteger(z) && z >= 0 && z < 3;

/** Items from a saved text. Never throws; a damaged item is skipped, the rest is kept. */
export function decode(text) {
  const out = [];
  if (typeof text !== 'string' || !text) return out;
  let fills = 0;
  let prev = null; // the stroke read from the part just before, which an 'R' may mark
  for (const part of text.slice(0, DRAWING_MAX).split('.')) {
    const before = prev;
    prev = null;
    if (part === 'R') {
      if (before) before.r = 1;
    } else if (part[0] === 'p' && part.length === 9) {
      const [s, c, z, a] = [VAL[part[1]], VAL[part[2]], VAL[part[3]], VAL[part[4]]];
      const x = read2(part, 5);
      const y = read2(part, 7);
      if (s < STAMPS_LENGTH && okColour(c) && okSize(z) && LINES.has(a) && x !== null && y !== null) out.push({ k: 'p', s, c, z, a, x, y });
    } else if (part[0] === 'f' && part.length === 7) {
      const [c, a] = [VAL[part[1]], VAL[part[2]]];
      const x = read2(part, 3);
      const y = read2(part, 5);
      if (okColour(c) && LINES.has(a) && x !== null && y !== null && fills < MAX_FILLS) {
        out.push({ k: 'f', c, a, x, y });
        fills++;
      }
    } else if (part[0] === 's' && part.length >= 8 && (part.length - 4) % 4 === 0) {
      const [c, z, a] = [VAL[part[1]], VAL[part[2]], VAL[part[3]]];
      if (!okColour(c) || !okSize(z) || !LINES.has(a)) continue;
      const pts = [];
      for (let i = 4; i < part.length; i += 4) {
        const x = read2(part, i);
        const y = read2(part, i + 2);
        if (x === null || y === null) {
          pts.length = 0;
          break;
        }
        pts.push([x, y]);
      }
      if (pts.length) {
        prev = { k: 's', c, z, a, pts };
        out.push(prev);
      }
    }
  }
  return out;
}

/** A text the old app may store: the alphabet, the cap, and at least one item it can read. */
export const isDrawingText = (s) => typeof s === 'string' && s.length > 0 && s.length <= DRAWING_MAX && /^[A-Za-z0-9_.-]*$/.test(s) && decode(s).length > 0;
