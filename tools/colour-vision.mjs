// How far apart two colours look for children with the common kinds of colour blindness (red-green:
// deuteranopia and protanopia, simulated with Machado, Oliveira and Fernandes 2009 at full severity),
// as a CIE Lab distance (ΔE 1976). Used by tools/gen-schenken.mjs to pick Limonade's kinds of lemonade
// per level and by tests/schenken.test.js to check them. Never served.

const lin = (v) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const MACHADO = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
};
const hexLin = (hex) => [1, 3, 5].map((k) => lin(parseInt(hex.slice(k, k + 2), 16)));
const clamp = (v) => Math.max(0, Math.min(1, v));
function lab([r, g, b]) {
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dE = (p, q) => {
  const [a, b] = [lab(p), lab(q)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};
const simulate = (l, m) => m.map((row) => clamp(row[0] * l[0] + row[1] * l[1] + row[2] * l[2]));

/** The smallest distance between two colours: as seen normally, with deuteranopia and with protanopia. */
export function seenApart(hexA, hexB) {
  const [a, b] = [hexLin(hexA), hexLin(hexB)];
  return Math.min(dE(a, b), ...Object.values(MACHADO).map((m) => dE(simulate(a, m), simulate(b, m))));
}

/** The closest pair in a set of colours (Infinity for fewer than two). */
export function closestPair(hexes) {
  let min = Infinity;
  for (let i = 0; i < hexes.length; i++) for (let j = i + 1; j < hexes.length; j++) min = Math.min(min, seenApart(hexes[i], hexes[j]));
  return min;
}

/**
 * How far apart the kinds of a level must look, by their number. Up to four kinds can always be told
 * apart by colour alone (red and green are never together); with five or more of our eight, some pair
 * is close for a colour-blind child, and the sign on every layer tells them apart (the best sets only).
 */
export const APART = Object.freeze({ 2: 35, 3: 35, 4: 25, 5: 20, 6: 11, 7: 9.5, 8: 0 });
