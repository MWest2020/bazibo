// Mollentuin (Mole Garden): the rules, pure (tested in tests/mollen.test.js). Little moles sleep
// under the lawn. The child lifts the grass where no mole sleeps; an open square shows how many moles
// sleep next to it (dots for the youngest, a number from 6). A little sign marks where a mole sleeps.
// Nothing ever explodes and nothing is lost: lifting the grass over a mole only makes it peek out,
// yawn and sleep on (it gets its sign at once; `peeks` count against the stars, never time). The
// garden is made after the first tap, which is always safe and opens an area; every garden can be
// solved by looking, never by guessing (`solvable`, checked over 200 seeds per age).

export const AGES = Object.freeze({
  a3: Object.freeze({ w: 5, h: 5, moles: 3, pips: true }),
  a6: Object.freeze({ w: 7, h: 7, moles: 7, pips: false }),
  a8: Object.freeze({ w: 9, h: 9, moles: 12, pips: false }),
});
export const AGE_IDS = Object.freeze(Object.keys(AGES));
export const MAX_TRIES = 600; // gardens tried per seed before taking one that needs a little luck

export const starsFor = (peeks) => (peeks === 0 ? 3 : peeks === 1 ? 2 : 1);

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The (up to 8) squares around square i. */
export function neighbours(w, h, i) {
  const x = i % w;
  const y = Math.floor(i / w);
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx);
    }
  }
  return out;
}

/** How many moles sleep next to every square. */
export function countsOf(w, h, moles) {
  return moles.map((_, i) => neighbours(w, h, i).filter((j) => moles[j]).length);
}

/** The squares that open from i: i itself and, when no mole is next to it, the area around it. */
export function floodFrom(g, opened, i) {
  const out = [];
  if (opened[i] || g.moles[i]) return out;
  const seen = new Set([i]);
  const todo = [i];
  while (todo.length) {
    const j = todo.pop();
    out.push(j);
    if (g.counts[j] !== 0) continue;
    for (const k of neighbours(g.w, g.h, j)) {
      if (seen.has(k) || opened[k] || g.moles[k]) continue;
      seen.add(k);
      todo.push(k);
    }
  }
  return out;
}

/**
 * Can this garden be solved from the first tap by looking alone? A child's reasoning: a number with
 * all its moles found frees the rest around it; a number with as many closed squares as moles left
 * marks them all; and one number's closed squares inside another's tells about the difference.
 */
export function solvable(g) {
  const n = g.w * g.h;
  const opened = new Array(n).fill(false);
  const known = new Array(n).fill(false); // moles found by reasoning
  const open = (i) => {
    for (const j of floodFrom(g, opened, i)) opened[j] = true;
  };
  open(g.first);
  const safeCount = n - g.moles.filter(Boolean).length;
  const left = () => opened.filter(Boolean).length < safeCount;
  let changed = true;
  while (changed && left()) {
    changed = false;
    const info = [];
    for (let i = 0; i < n; i++) {
      if (!opened[i] || !g.counts[i]) continue;
      const near = neighbours(g.w, g.h, i);
      const unknown = near.filter((j) => !opened[j] && !known[j]);
      if (!unknown.length) continue;
      const rest = g.counts[i] - near.filter((j) => known[j]).length;
      if (rest === 0) {
        for (const j of unknown) open(j);
        changed = true;
      } else if (rest === unknown.length) {
        for (const j of unknown) known[j] = true;
        changed = true;
      } else info.push({ unknown, rest });
    }
    if (changed) continue;
    // one number's closed squares inside another's
    for (const a of info) {
      for (const b of info) {
        if (a === b || a.unknown.length >= b.unknown.length) continue;
        if (!a.unknown.every((j) => b.unknown.includes(j))) continue;
        const diff = b.unknown.filter((j) => !a.unknown.includes(j));
        const more = b.rest - a.rest;
        if (more === 0) {
          for (const j of diff) open(j);
          changed = true;
        } else if (more === diff.length) {
          for (const j of diff) known[j] = true;
          changed = true;
        }
      }
      if (changed) break;
    }
  }
  return !left();
}

/**
 * The garden for this age, made after the first tap: no mole on the first square or around it (so it
 * opens an area), and solvable by looking. Pure: the same seed and first tap give the same garden.
 */
export function makeGarden(age, seed, first) {
  const a = AGES[age];
  if (!a) throw new Error(`no age ${age}`);
  const { w, h } = a;
  const n = w * h;
  const r = rng(seed);
  const calm = new Set([first, ...neighbours(w, h, first)]);
  const free = [];
  for (let i = 0; i < n; i++) if (!calm.has(i)) free.push(i);
  let last = null;
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    const pool = free.slice();
    const moles = new Array(n).fill(false);
    for (let k = 0; k < a.moles; k++) {
      const j = Math.floor(r() * pool.length);
      moles[pool[j]] = true;
      pool.splice(j, 1);
    }
    const g = { age, w, h, moles, counts: countsOf(w, h, moles), first, seed, tries };
    // never a garden the first tap finishes on its own (no puzzle left; 1 Dec 2026, seen in CI)
    const whole = floodFrom(g, new Array(n).fill(false), first).length === n - a.moles;
    if (solvable(g) && !whole) return g;
    last = g;
  }
  return last;
}

// ---------- playing ----------

/** A garden being played: what is open, where the signs stand, the peeks. */
export function newPlay(w, h) {
  return { opened: new Array(w * h).fill(false), signs: new Array(w * h).fill(false), peeks: [], done: false };
}

/** Lift the grass at i. Returns { play, kind: 'open' | 'peek' | 'none', cells (newly opened) }. */
export function dig(g, play, i) {
  if (play.done || play.opened[i] || play.signs[i]) return { play, kind: 'none', cells: [] };
  if (g.moles[i]) {
    const signs = play.signs.slice();
    signs[i] = true; // it peeks, yawns and sleeps on under its own sign
    return { play: { ...play, signs, peeks: [...play.peeks, i] }, kind: 'peek', cells: [] };
  }
  const cells = floodFrom(g, play.opened, i);
  const opened = play.opened.slice();
  const signs = play.signs.slice();
  for (const j of cells) {
    opened[j] = true;
    signs[j] = false; // a sign on grass that opens goes away
  }
  const next = { ...play, opened, signs };
  return { play: { ...next, done: isWon(g, next) }, kind: 'open', cells };
}

/** Put a sign on closed grass, or take it away again (a mole that peeked keeps its sign). */
export function toggleSign(play, i) {
  if (play.done || play.opened[i] || play.peeks.includes(i)) return play;
  const signs = play.signs.slice();
  signs[i] = !signs[i];
  return { ...play, signs };
}

/** Won when every square without a mole is open (the signs are a help, never required). */
export function isWon(g, play) {
  return g.moles.every((m, i) => m || play.opened[i]);
}

/**
 * Is every square still under grass signed while the garden is not done (Mark, 3 Dec 2026: "games
 * moeten altijd uitspeelbaar zijn")? A dig never loses, but a sign on grass without a mole keeps the
 * spade off it; with a sign on every closed square nothing seems left to tap, and the garden is not
 * finished. Then at least one sign stands where no mole sleeps (a garden is done when every square
 * without a mole is open), and the line says to tap a sign away.
 */
export function signsOnly(g, play) {
  if (!g || play.done) return false;
  return play.opened.every((o, i) => o || play.signs[i]);
}

/** A sure next step for a child who looks well (the smoke test plays with it): a square that is
 *  safe to open, or null. */
export function safeStep(g, play) {
  for (let i = 0; i < g.w * g.h; i++) {
    if (play.opened[i] || g.moles[i]) continue;
    // safe and next to something open: a child can see it from the numbers
    if (neighbours(g.w, g.h, i).some((j) => play.opened[j])) return i;
  }
  return g.moles.findIndex((m, i) => !m && !play.opened[i]);
}
