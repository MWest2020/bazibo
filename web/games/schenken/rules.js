// Limonade (Lemonade Pour): the rules, the solver and the levels, pure (tested in
// tests/schenken.test.js).
//
// Glasses hold layers of lemonade, at most `cap` each. A pour moves the top layer of one glass (all
// of that colour on top, as much as fits) onto another glass that is empty or has the same colour on
// top. The puzzle is done when every glass is empty or full of one colour. Every level is made from
// a seed and proven solvable by a search (`solve`), which also gives the level's `par`: the number
// of pours of the way it found (not always the shortest, so a child can beat it).
//
// The 12 menu levels of an age get harder from 1 to 12 (Mark, 2 Dec 2026: "van level 1 en 11 in
// dezelfde categorie iets moeilijker worden, anders net zo goed randomizer"): more kinds of lemonade
// (TIERS[].colours) and, within the same number of kinds, a longer shortest way (`minMoves`, never
// shorter than the level before). Every level has its own kinds of lemonade ("kleurveranderingen"),
// a set that colour-blind children can tell apart as well as the number of kinds allows. The seed
// and the kinds of every menu level are chosen by tools/gen-schenken.mjs and kept in levels.js.
//
//   level = { tier, n, colours, cap, glasses: [[flavour, ...] bottom first], palette: [flavour], par }

import { LEVELS } from './levels.js';

export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3-5', cap: 3, empty: 2, colours: Object.freeze([2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4]) }),
  t2: Object.freeze({ age: '6-7', cap: 4, empty: 2, colours: Object.freeze([4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6]) }),
  t3: Object.freeze({ age: '8-10', cap: 4, empty: 2, colours: Object.freeze([6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 8]) }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const LEVELS_PER_TIER = 12;
export const MAX_COLOURS = 8;
export const SOLVE_BUDGET = 60000; // search nodes for one level
export const MAX_TRIES = 40; // seeds tried for one level before giving up (never reached in the tests)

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

export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

const top = (g) => g[g.length - 1];

/** How many layers of the top colour lie on top of each other. */
export function topRun(g) {
  if (!g.length) return 0;
  const c = top(g);
  let n = 0;
  for (let k = g.length - 1; k >= 0 && g[k] === c; k--) n++;
  return n;
}

/** Can glass a pour into glass b? */
export function canPour(gs, a, b, cap) {
  if (a === b || !gs[a] || !gs[b] || !gs[a].length || gs[b].length >= cap) return false;
  return !gs[b].length || top(gs[b]) === top(gs[a]);
}

/** Pour a into b: { glasses, moved } (the same glasses and 0 when it cannot). */
export function pour(gs, a, b, cap) {
  if (!canPour(gs, a, b, cap)) return { glasses: gs, moved: 0 };
  const moved = Math.min(topRun(gs[a]), cap - gs[b].length);
  const out = gs.map((g) => g.slice());
  for (let k = 0; k < moved; k++) out[b].push(out[a].pop());
  return { glasses: out, moved };
}

/** Is this glass done: empty, or full of one colour? */
export const glassDone = (g, cap) => g.length === 0 || (g.length === cap && topRun(g) === cap);

export function isSolved(gs, cap) {
  return gs.every((g) => glassDone(g, cap));
}

/** The same position, whatever the order of the glasses (for the search). */
const key = (gs) => gs.map((g) => g.join(',')).sort().join('|');

/**
 * The pours worth trying from a position: never from a finished glass, never a whole one-colour glass
 * into an empty one, and into only one of the empty glasses (the others give the same position).
 */
function usefulPours(gs, cap) {
  const list = [];
  for (let a = 0; a < gs.length; a++) {
    if (!gs[a].length || glassDone(gs[a], cap)) continue;
    const run = topRun(gs[a]);
    let emptyTried = false;
    for (let b = 0; b < gs.length; b++) {
      if (!canPour(gs, a, b, cap)) continue;
      if (!gs[b].length) {
        if (run === gs[a].length || emptyTried) continue;
        emptyTried = true;
      }
      list.push([a, b]);
    }
  }
  return list;
}

/**
 * The fewest pours that finish this position (a breadth-first search over positions), or null when
 * there is no way or more than `budget` positions were seen. For the level tool and the tests (how
 * hard a level is); the game itself never needs it.
 */
export function minMoves(glasses, cap, budget = 2000000) {
  let frontier = [glasses.map((g) => g.slice())];
  const seen = new Set([key(frontier[0])]);
  for (let d = 0; frontier.length; d++) {
    const next = [];
    for (const gs of frontier) {
      if (isSolved(gs, cap)) return d;
      for (const [a, b] of usefulPours(gs, cap)) {
        const out = pour(gs, a, b, cap).glasses;
        const k = key(out);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push(out);
      }
    }
    if (seen.size > budget) return null;
    frontier = next;
  }
  return null;
}

/**
 * A way to solve it, or null: a depth-first search over positions (each seen once), trying the pours
 * that finish a glass first, then onto the same colour, then into an empty glass; a pour that only
 * moves a whole one-colour glass into an empty one is never tried. Returns { moves: [[a, b]], nodes }
 * or { moves: null, nodes, out } when the budget ran out.
 */
export function solve(glasses, cap, budget = SOLVE_BUDGET) {
  const seen = new Set();
  const path = [];
  let nodes = 0;
  let out = false;
  const moves = (gs) => {
    const list = [];
    for (let a = 0; a < gs.length; a++) {
      if (!gs[a].length || glassDone(gs[a], cap)) continue;
      const run = topRun(gs[a]);
      let emptyTried = false;
      for (let b = 0; b < gs.length; b++) {
        if (!canPour(gs, a, b, cap)) continue;
        if (!gs[b].length) {
          if (run === gs[a].length || emptyTried) continue; // a one-colour glass into an empty one, or a second empty one: nothing new
          emptyTried = true;
          list.push([a, b, 1]);
        } else {
          const fits = cap - gs[b].length;
          list.push([a, b, run <= fits && gs[b].length + run === cap && topRun(gs[b]) === gs[b].length ? 3 : 2]);
        }
      }
    }
    return list.sort((x, y) => y[2] - x[2]);
  };
  const dfs = (gs) => {
    if (isSolved(gs, cap)) return true;
    if (++nodes > budget) {
      out = true;
      return false;
    }
    const k = key(gs);
    if (seen.has(k)) return false;
    seen.add(k);
    for (const [a, b] of moves(gs)) {
      path.push([a, b]);
      if (dfs(pour(gs, a, b, cap).glasses)) return true;
      path.pop();
      if (out) return false;
    }
    return false;
  };
  const ok = dfs(glasses.map((g) => g.slice()));
  return ok ? { moves: path.slice(), nodes } : { moves: null, nodes, out };
}

/**
 * Can this position still be finished? true or false, or null when the search ran out (Mark, 3 Dec
 * 2026: "games moeten altijd uitspeelbaar zijn": a pour can be allowed and still leave no way to the
 * end; the game then says so).
 */
export function canFinish(glasses, cap, budget = SOLVE_BUDGET) {
  const r = solve(glasses, cap, budget);
  return r.moves ? true : r.out ? null : false;
}

/**
 * How many undos take `glasses` back to a position that can still be finished: 0 when it can be
 * finished as it is, null when a search ran out. `history` is the game's: the positions before each
 * pour, oldest first (the start can always be finished: every level is proven).
 */
export function stepsBack(history, glasses, cap, budget = SOLVE_BUDGET) {
  const all = [...history, glasses];
  for (let k = all.length - 1; k >= 0; k--) {
    const r = canFinish(all[k], cap, budget);
    if (r === null) return null;
    if (r) return all.length - 1 - k;
  }
  return all.length - 1;
}

function shuffle(arr, rand) {
  for (let k = arr.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [arr[k], arr[j]] = [arr[j], arr[k]];
  }
  return arr;
}

/**
 * A level: `colours` colours of `cap` layers each, shuffled into `colours` full glasses, with `empty`
 * empty glasses beside them. Never a glass already done at the start, never two layers of the same
 * colour on top of each other in more than a third of the places (so it is a puzzle, not a tidy-up),
 * and solvable (proven by solve()); `par` is the length of the way it found.
 */
export function makeLevel({ colours, cap, empty, seed, tier = null, n = 0 }) {
  const rand = rng(seed);
  for (let tryN = 0; tryN < MAX_TRIES; tryN++) {
    const units = [];
    for (let c = 0; c < colours; c++) for (let k = 0; k < cap; k++) units.push(c);
    shuffle(units, rand);
    const glasses = [];
    for (let g = 0; g < colours; g++) glasses.push(units.slice(g * cap, (g + 1) * cap));
    if (glasses.some((g) => topRun(g) === cap)) continue;
    let same = 0;
    for (const g of glasses) for (let k = 1; k < g.length; k++) if (g[k] === g[k - 1]) same++;
    if (same > Math.floor((colours * (cap - 1)) / 3)) continue;
    for (let k = 0; k < empty; k++) glasses.push([]);
    const r = solve(glasses, cap);
    if (!r.moves) continue;
    return { tier, n, colours, cap, glasses, par: r.moves.length };
  }
  throw new Error(`schenken: no solvable level for seed ${seed}`);
}

/** A level with its kinds of lemonade: colour k of the level becomes flavour palette[k]. */
export function withPalette(level, palette) {
  if (!palette || palette.length !== level.colours) throw new Error(`schenken: a palette of ${palette?.length} for ${level.colours} kinds`);
  return { ...level, glasses: level.glasses.map((g) => g.map((c) => palette[c])), palette: palette.slice() };
}

/** The seed of a menu level: from levels.js (chosen by tools/gen-schenken.mjs for the curve). */
export const levelSeed = (id, k = 0) => hashSeed(k ? `schenken:${id}:${k}` : `schenken:${id}`);

/** The level with this id ("t2-7"): the seed and the kinds of lemonade from levels.js. */
export function levelFor(id) {
  const [tier, nn] = String(id).split('-');
  const t = TIERS[tier];
  const n = Number(nn);
  if (!t || !(n >= 1 && n <= LEVELS_PER_TIER)) return null;
  const pick = LEVELS[tier]?.[n - 1];
  if (!pick) throw new Error(`schenken: ${id} is missing from levels.js (run tools/gen-schenken.mjs)`);
  const level = makeLevel({ colours: t.colours[n - 1], cap: t.cap, empty: t.empty, seed: levelSeed(id, pick.k), tier, n });
  return withPalette(level, pick.palette);
}

/**
 * Willekeurig per age (release flag 'schenken-willekeurig', the design round of 22 Dec 2026: "Willekeurige puzzels, ook voor
 * de jongste"): a level of the age from a new seed. It takes the number of kinds and the kinds of one of the age's menu
 * levels (`RANDOM_FROM`: 3-5 only its first nine, 2 or 3 kinds, so its kinds stay apart for a colour-blind child as the
 * menu's do), pours its glasses from the seed, and keeps it only when the solver finds a way (makeLevel) and, for 3-5,
 * when its shortest way is no longer than the longest of those nine levels (`RANDOM_EASY`): never harder than its menu.
 * `n` is 0: it is no menu level. The same seed gives the same level.
 */
export const RANDOM_FROM = Object.freeze({ t1: 9, t2: LEVELS_PER_TIER, t3: LEVELS_PER_TIER });
export const RANDOM_EASY = Object.freeze({ t1: Math.max(...LEVELS.t1.slice(0, RANDOM_FROM.t1).map((p) => p.min)) });
export const RANDOM_BUDGET = 200000; // positions minMoves may look at for a 3-5 level (a few thousand at most)

export function randomLevel(tier, seed) {
  const t = TIERS[tier];
  if (!t) throw new Error(`schenken: no tier ${tier}`);
  const rand = rng(seed);
  for (let k = 0; k < MAX_TRIES; k++) {
    const n = 1 + Math.floor(rand() * RANDOM_FROM[tier]);
    const s = Math.floor(rand() * 4294967296) >>> 0;
    let level;
    try {
      level = makeLevel({ colours: t.colours[n - 1], cap: t.cap, empty: t.empty, seed: s, tier, n: 0 });
    } catch {
      continue;
    }
    if (RANDOM_EASY[tier] !== undefined) {
      const min = minMoves(level.glasses, t.cap, RANDOM_BUDGET);
      if (min === null || min > RANDOM_EASY[tier]) continue;
    }
    return withPalette(level, LEVELS[tier][n - 1].palette);
  }
  throw new Error(`schenken: no random level for ${tier} seed ${seed}`);
}

/** Three stars at par or better, two up to half as many pours again, one after that. Never time. */
export function starsFor(pours, par) {
  if (pours <= par) return 3;
  if (pours <= Math.ceil(par * 1.5)) return 2;
  return 1;
}

// ---------- what a tap means ----------

/**
 * The child taps glass i. `sel` is the glass picked up (or null). Returns { sel, pour: [a, b] | null,
 * why }: a first tap on a glass with lemonade picks it up; a tap on the same glass puts it down; a
 * tap on another glass pours when it can (why null) or, when it cannot, says why ('full', 'colour')
 * and picks that glass up instead when it has lemonade; a tap on an empty glass with nothing picked
 * up does nothing.
 */
export function tapGlass(gs, cap, sel, i) {
  if (!gs[i]) return { sel, pour: null, why: null };
  if (sel === null || sel === undefined) return gs[i].length && !glassDone(gs[i], cap) ? { sel: i, pour: null, why: null } : { sel: null, pour: null, why: gs[i].length ? 'done' : null };
  if (sel === i) return { sel: null, pour: null, why: null };
  if (canPour(gs, sel, i, cap)) return { sel: null, pour: [sel, i], why: null };
  const why = gs[i].length >= cap ? 'full' : 'colour';
  return { sel: gs[i].length && !glassDone(gs[i], cap) ? i : null, pour: null, why };
}
