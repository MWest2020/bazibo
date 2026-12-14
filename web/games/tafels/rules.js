// Tafels (Times Tables): the rules, pure and seeded. No clock, no speed: a round is ROUND_LEN sums
// from the tables the child chose; every sum is answered by picking one of four numbers. A pick that
// is not the answer opens the support (the dots, a helping sum, the grid turned) and the child picks
// again; after a second miss the answer glows, so a sum never stays stuck. Stars count misses and
// help, never time.
//
// A sum is `a × b`: `a` groups (rows) of `b` (columns), the way it is read in Dutch ("6 keer 7" is
// six groups of seven). Its table is the one the child chose; the other number runs 1 to 10, and
// half the sums are turned round (7 × 6 for the table of 6), so 3 × 8 = 8 × 3 comes up by itself.

export const TABLES = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
/** Free: the tables a child learns first (1, 2, 5 and 10); the rest is the full version. */
export const FREE_TABLES = Object.freeze([1, 2, 5, 10]);
/** What a first visit starts with. */
export const DEFAULT_CHOICE = Object.freeze([2, 5, 10]);
export const ROUND_LEN = 10;
export const OPTIONS = 4;
/** After this many misses on one sum the answer glows (the way out, never a dead end). */
export const GLOW_AFTER = 2;

export function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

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

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Whether table `n` is free. */
export const isFree = (n) => FREE_TABLES.includes(n);

/**
 * The tables to practise: what was saved, cleaned (whole numbers 1-10, each once, in order), only
 * the free ones without the full version. Never empty: the default (or the free part of it).
 */
export function cleanChoice(list, owned = false) {
  const ok = Array.isArray(list) ? list : [];
  const out = TABLES.filter((n) => ok.includes(n) && (owned || isFree(n)));
  if (out.length) return out;
  return DEFAULT_CHOICE.filter((n) => owned || isFree(n));
}

/** Tap on table `n` in the menu: in or out of the choice, but the last one stays (at least one). */
export function toggleChoice(list, n) {
  if (!TABLES.includes(n)) return list.slice();
  if (list.includes(n)) return list.length > 1 ? list.filter((x) => x !== n) : list.slice();
  return TABLES.filter((x) => x === n || list.includes(x));
}

/**
 * Three other numbers that are close to the answer the way a child slips: one group more or less,
 * the neighbouring table, one off. All different, positive, never the answer.
 */
export function distractors(a, b, rand) {
  const p = a * b;
  const near = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, p + 1, p - 1, p + 2, p - 2, p + 10, p - 10, p + a, p + b];
  const pool = [...new Set(near.filter((x) => x > 0 && x !== p && x <= 110))];
  const picked = shuffle(pool, rand).slice(0, OPTIONS - 1);
  // a tiny product (1 × 1) has few neighbours: fill up with the next numbers that are free
  for (let x = p + 3; picked.length < OPTIONS - 1; x++) if (!picked.includes(x) && x !== p) picked.push(x);
  return picked;
}

/**
 * A round: ROUND_LEN sums from `tables` (cleaned by the caller), seeded. Each fact (5 × 10 and 10 × 5
 * are one) at most once while there are enough; with one table and ten sums that is exactly 1 to 10. Half
 * are turned round (a is the other number), so the table stands first or second.
 */
export function makeRound({ tables, seed }) {
  const rand = rng(seed);
  // each fact once: with the tables of 5 and 10 both chosen, 5 × 10 and 10 × 5 are one sum
  const pairs = [];
  const seen = new Set();
  for (const t of tables) {
    for (let m = 1; m <= 10; m++) {
      const key = `${Math.min(t, m)}x${Math.max(t, m)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push([t, m]);
    }
  }
  const same = (p, q) => p && Math.min(p.a, p.b) === Math.min(q[0], q[1]) && Math.max(p.a, p.b) === Math.max(q[0], q[1]);
  let pool = shuffle(pairs, rand);
  const qs = [];
  while (qs.length < ROUND_LEN) {
    if (!pool.length) pool = shuffle(pairs, rand);
    const [table, m] = pool.shift();
    // never the same sum twice in a row (a pool refilled for a short choice could do that)
    const prev = qs[qs.length - 1];
    if (same(prev, [table, m]) && pool.length) {
      pool.push([table, m]);
      continue;
    }
    const turn = table !== m && rand() < 0.5;
    const a = turn ? m : table;
    const b = turn ? table : m;
    const answer = a * b;
    const options = shuffle([answer, ...distractors(a, b, rand)], rand);
    // the chosen tables this fact belongs to: 10 × 5 with the 5 and the 10 chosen counts for both
    const of = [...new Set([a, b])].filter((n) => tables.includes(n)).sort((x, y) => x - y);
    qs.push({ a, b, table, other: m, tables: of, answer, options });
  }
  return qs;
}

/** Is `n` the answer to sum `q`? */
export const isRight = (q, n) => n === q.answer;

/** Stars for misses and help together (a round has ten sums): at most one 3, up to four 2, more 1.
 *  Never time. */
export function starsFor(slips) {
  if (slips <= 1) return 3;
  if (slips <= 4) return 2;
  return 1;
}

/**
 * Stars per table from one round's results ([{ tables, slips }]): each table the round practised gets
 * the stars of its own sums, a fact of two chosen tables counting for both (a table with no sum in it
 * gets nothing).
 */
export function tableStars(results) {
  const slips = {};
  for (const r of results) for (const t of r.tables || [r.table]) slips[t] = (slips[t] || 0) + r.slips;
  const out = {};
  for (const [t, s] of Object.entries(slips)) out[`t${t}`] = starsFor(s);
  return out;
}

const ANCHORS = [1, 2, 5, 10];

/**
 * The support for `a × b` (a rows of b): a helping sum the child can work out from a table it knows.
 *   - b is an easy table and a is not: turn it round (7 × 2 = 2 × 7);
 *   - otherwise from an anchor: 3 = 2 + 1, 4 = 2 + 2, 6 = 5 + 1, 7 = 5 + 2, 8 = 10 − 2, 9 = 10 − 1
 *     (rows added or taken away);
 *   - 1, 2, 5 and 10 groups: counted on (2 × b is b + b, 5 × b is half of 10 × b, 10 × b, 1 × b).
 * `rows`: how the grid shows it: the first part (`base` rows) and the rest (`extra` rows, added or,
 * with `minus`, taken away from the base and drawn hollow).
 */
export function support(a, b) {
  if (ANCHORS.includes(b) && !ANCHORS.includes(a)) return { kind: 'swap', a, b, sa: b, sb: a };
  const split = { 3: [2, 1], 4: [2, 2], 6: [5, 1], 7: [5, 2] }[a];
  if (split) {
    const [base, extra] = split;
    return { kind: 'plus', a, b, base, extra, first: base * b, second: extra * b };
  }
  const take = { 8: 2, 9: 1 }[a];
  if (take) return { kind: 'minus', a, b, base: 10, extra: take, first: 10 * b, second: take * b };
  if (a === 2) return { kind: 'double', a, b, first: b };
  if (a === 5) return { kind: 'half', a, b, first: 10 * b };
  if (a === 10) return { kind: 'ten', a, b };
  return { kind: 'one', a, b };
}

/** The value the helping sum leads to: always the answer (tests/tafels.solvable.test.js checks it). */
export function supportValue(s) {
  switch (s.kind) {
    case 'swap':
      return s.sa * s.sb;
    case 'plus':
      return s.first + s.second;
    case 'minus':
      return s.first - s.second;
    case 'double':
      return s.first + s.first;
    case 'half':
      return s.first / 2;
    case 'ten':
      return 10 * s.b;
    default:
      return s.a * s.b;
  }
}

/** The grid's rows and columns, turned or not (turning shows b rows of a: the same dots). */
export const gridOf = (a, b, turned = false) => (turned ? { rows: b, cols: a } : { rows: a, cols: b });
