// Pure rules and round planner for Kleurvanger (Colour Catcher): sunlight-proof high-contrast colours,
// balanced non-repeating rounds of 1 to 5 minutes, and a pure phase clock. Zero DOM, zero audio, zero sensors.

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Six sunlit outdoor colours: every pair of bg and fg is >= 7.4:1 (WCAG AAA) for bright daylight,
 *  each with a distinct colourblind-friendly silhouette icon and its own warm marimba chord (MIDI). */
export const COLOURS = Object.freeze([
  Object.freeze({ id: 'groen', icon: 'leaf', bg: '#0b5e2e', fg: '#ffffff', edge: '#07401e', notes: Object.freeze([60, 64, 67]) }),
  Object.freeze({ id: 'geel', icon: 'sun', bg: '#ffd60a', fg: '#111111', edge: '#cca900', notes: Object.freeze([67, 71, 74]) }),
  Object.freeze({ id: 'blauw', icon: 'wave', bg: '#0b4da2', fg: '#ffffff', edge: '#073573', notes: Object.freeze([62, 67, 71]) }),
  Object.freeze({ id: 'rood', icon: 'berry', bg: '#a81226', fg: '#ffffff', edge: '#750c1a', notes: Object.freeze([64, 69, 72]) }),
  Object.freeze({ id: 'oranje', icon: 'flower', bg: '#ff8c1a', fg: '#111111', edge: '#cc6a00', notes: Object.freeze([65, 69, 74]) }),
  Object.freeze({ id: 'bruin', icon: 'acorn', bg: '#5c3415', fg: '#ffffff', edge: '#3d220d', notes: Object.freeze([57, 62, 64]) }),
]);

export const COLOUR_IDS = Object.freeze(COLOURS.map((c) => c.id));
export const FREE_COLOURS = Object.freeze(['groen', 'geel', 'blauw', 'rood']);
export const MIN_COLOURS = 2;

export const colourById = (id) => COLOURS.find((c) => c.id === id) || COLOURS[0];

/** Round lengths: 5, 8 or 12 colour calls, all landing cleanly within 1 to 5 minutes at either pace. */
export const LENGTHS = Object.freeze({
  short: Object.freeze({ id: 'short', count: 5 }),
  medium: Object.freeze({ id: 'medium', count: 8 }),
  long: Object.freeze({ id: 'long', count: 12 }),
});
export const LENGTH_IDS = Object.freeze(Object.keys(LENGTHS));

/** Two calm outdoor paces (ms): the woodblock stays steady at tickMs and never speeds up. */
export const PACES = Object.freeze({
  calm: Object.freeze({ id: 'calm', findMs: 15000, restMs: 4000, tickMs: 1500 }),
  normal: Object.freeze({ id: 'normal', findMs: 11000, restMs: 3000, tickMs: 1500 }),
});
export const PACE_IDS = Object.freeze(Object.keys(PACES));

export const READY_MS = 2500;

/** Clean a stored list of colour ids against `allowed`; at least MIN_COLOURS always stay active. */
export function cleanColours(list, allowed = COLOUR_IDS) {
  const ok = Array.isArray(allowed) && allowed.length >= MIN_COLOURS ? allowed : FREE_COLOURS;
  const seen = [];
  if (Array.isArray(list)) {
    for (const id of list) if (ok.includes(id) && !seen.includes(id)) seen.push(id);
  }
  if (seen.length >= MIN_COLOURS) return seen;
  const fallback = FREE_COLOURS.filter((id) => ok.includes(id));
  return fallback.length >= MIN_COLOURS ? fallback : ok.slice(0, Math.max(MIN_COLOURS, Math.min(4, ok.length)));
}

/** Toggle colour `id` in `list` (kept in COLOURS order); never leaves fewer than MIN_COLOURS selected. */
export function toggleColour(list, id, allowed = COLOUR_IDS) {
  const cur = cleanColours(list, allowed);
  if (!allowed.includes(id)) return cur;
  if (cur.includes(id)) {
    if (cur.length <= MIN_COLOURS) return cur;
    return cur.filter((c) => c !== id);
  }
  return COLOUR_IDS.filter((c) => cur.includes(c) || c === id);
}

/** Shuffle `items` in place with `rng`. */
function shuffle(items, rng) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/**
 * Build a balanced outdoor round of colour calls:
 * - Never calls the same colour twice in a row.
 * - Uses a shuffle bag so every chosen colour gets fair turns (at least once when count >= colours.length).
 * - Total duration stays in 1 to 5 minutes (60 s to 300 s).
 */
export function makeRound({ length = 'medium', pace = 'calm', colours = FREE_COLOURS, seed = 1 } = {}) {
  const len = LENGTHS[length] || LENGTHS.medium;
  const p = PACES[pace] || PACES.calm;
  const pool = cleanColours(colours, COLOUR_IDS);
  const rng = mulberry32(seed >>> 0);
  const steps = [];
  let bag = [];
  let prev = null;
  for (let i = 0; i < len.count; i++) {
    if (!bag.length) {
      bag = shuffle([...pool], rng);
      // Avoid repeating the last colour across a bag boundary.
      if (prev && bag[0] === prev && bag.length > 1) {
        const swap = 1 + Math.floor(rng() * (bag.length - 1));
        [bag[0], bag[swap]] = [bag[swap], bag[0]];
      }
    }
    const next = bag.shift();
    steps.push(next);
    prev = next;
  }
  const totalMs = READY_MS + steps.length * p.findMs + Math.max(0, steps.length - 1) * p.restMs;
  return Object.freeze({
    length: len.id,
    pace: p.id,
    colours: Object.freeze([...pool]),
    steps: Object.freeze(steps),
    readyMs: READY_MS,
    findMs: p.findMs,
    restMs: p.restMs,
    tickMs: p.tickMs,
    totalMs,
  });
}

/** Whole round duration in seconds (without skipping early). */
export const durationSec = (round) => Math.round(round.totalMs / 1000);

/** Elapsed ms at the start of `phase` ('ready' | 'find' | 'rest' | 'done') for step `index`. */
export function stepStartMs(round, index, phase = 'find') {
  if (phase === 'ready') return 0;
  if (phase === 'done' || index >= round.steps.length) return round.totalMs;
  const base = round.readyMs + Math.max(0, index) * (round.findMs + round.restMs);
  return phase === 'rest' ? base + round.findMs : base;
}

/**
 * Pure state of `round` at `elapsedMs` milliseconds from start.
 * Returns { phase: 'ready'|'find'|'rest'|'done', index, total, colour, nextColour, remainingMs, progress, tickIndex }.
 */
export function phaseAt(round, elapsedMs) {
  const total = round.steps.length;
  const ms = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);
  if (ms < round.readyMs) {
    return {
      phase: 'ready',
      index: 0,
      total,
      colour: null,
      nextColour: round.steps[0] || null,
      remainingMs: round.readyMs - ms,
      progress: ms / round.readyMs,
      tickIndex: -1,
    };
  }
  if (ms >= round.totalMs) {
    return {
      phase: 'done',
      index: total,
      total,
      colour: null,
      nextColour: null,
      remainingMs: 0,
      progress: 1,
      tickIndex: -1,
    };
  }
  const slot = round.findMs + round.restMs;
  const since = ms - round.readyMs;
  const index = Math.min(total - 1, Math.floor(since / slot));
  const inSlot = since - index * slot;
  if (inSlot < round.findMs) {
    return {
      phase: 'find',
      index,
      total,
      colour: round.steps[index],
      nextColour: round.steps[index + 1] || null,
      remainingMs: round.findMs - inSlot,
      progress: inSlot / round.findMs,
      tickIndex: Math.floor(inSlot / round.tickMs),
    };
  }
  const inRest = inSlot - round.findMs;
  return {
    phase: 'rest',
    index,
    total,
    colour: round.steps[index],
    nextColour: round.steps[index + 1] || null,
    remainingMs: Math.max(0, round.restMs - inRest),
    progress: Math.min(1, inRest / round.restMs),
    tickIndex: -1,
  };
}
