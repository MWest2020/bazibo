// The decoder of Tekenen's drawing text as it was on main before the paint bucket and "Gladde
// lijnen" (web/games/tekenen/drawing.js at f9b9335), frozen here so tests/tekenen.test.js can show
// what an older app makes of a text written by this version. Do not change it.
const DRAWING_MAX = 24000;
const PALETTE_LENGTH = 16;
const STAMPS_LENGTH = 5;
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
  for (const part of text.slice(0, DRAWING_MAX).split('.')) {
    if (part[0] === 'p' && part.length === 9) {
      const [s, c, z, a] = [VAL[part[1]], VAL[part[2]], VAL[part[3]], VAL[part[4]]];
      const x = read2(part, 5);
      const y = read2(part, 7);
      if (s < STAMPS_LENGTH && okColour(c) && okSize(z) && LINES.has(a) && x !== null && y !== null) out.push({ k: 'p', s, c, z, a, x, y });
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
      if (pts.length) out.push({ k: 's', c, z, a, pts });
    }
  }
  return out;
}
