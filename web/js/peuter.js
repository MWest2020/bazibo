// Peuterregel (the toddler rule, release flag 'peuterregel'; #366, the speel123 lesson of the research of 12 Dec
// 2026, Mark's "propose en dan test-preview", 14 Dec 2026): in a 3-5 question at most ONE choice does not fit. With
// one right answer that is two choices; with several (Keukentje's bowls) the right ones and one more. The rest of the
// lesson Bazibo already had everywhere: never "wrong" (no cross, no red), a tap that does not fit is greyed with a
// friendly line, and the right answer glows after a try or two.
//
// Pure. The trim draws from a stream of its own (`seed`), so a game's own generator stream is never touched: with
// the flag off every round is exactly as before.

export const PEUTERREGEL = 'peuterregel';
/** Choices that do not fit, at most, in a question of the youngest. */
export const PEUTER_WRONG = 1;

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

/** A number in [0, 1) from a seed (mulberry32, one draw). */
export function draw(seed) {
  let a = (hash(seed) + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * The choices of a question for the youngest: every right one, and of the rest only `wrong` (1), picked by
 * `seed` from those `prefer` likes (what plainly does not fit) first, then from the rest. The order stays as it was.
 */
export function peuterOptions(options, isRight, seed, { prefer = null, wrong = PEUTER_WRONG } = {}) {
  const rest = options.filter((o) => !isRight(o));
  if (rest.length <= wrong) return options.slice();
  const liked = prefer ? rest.filter(prefer) : [];
  const others = rest.filter((o) => !liked.includes(o));
  const keep = new Set();
  // the liked ones first, then the rest when there are too few
  for (const pool of [liked.slice(), others.slice()]) {
    while (keep.size < wrong && pool.length) keep.add(pool.splice(Math.floor(draw(`${seed}:${keep.size}`) * pool.length), 1)[0]);
  }
  return options.filter((o) => isRight(o) || keep.has(o));
}
