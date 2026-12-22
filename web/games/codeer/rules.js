// Code (id `codeer`): the rules, pure and tested (tests/codeer.test.js, tests/codeer.solvable.test.js).
//
// A garden of squares: Egeltje starts on S, apples lie on A, hedges (#) and puddles (P) are in the way. The child lays
// a row of cards (the program) and presses Lopen; Egeltje does the cards one by one. Cards:
//   'U' 'D' 'L' 'R'  one step up, down, left or right (Egeltje then faces that way);
//   'H'              the jump card, a condition: is there a puddle in front of Egeltje (the way of the last step)? Then
//                    jump over it, onto the square behind. No puddle: nothing happens;
//   { n, body }      Herhaal: the cards in `body` (one to BODY_MAX steps or jump cards, never another Herhaal) n times.
// A step into a hedge, out of the garden or into a puddle does not happen: Egeltje stops there, calmly, and the run
// ends (the child changes a card; never "wrong", nothing is lost). The run is won the moment the last apple is
// picked up; cards after that are not needed. A program that ends before is "not there yet".
//
// The solver (`solve`) is a shortest path over Egeltje's states (square, facing, apples picked up) where every card
// the puzzle allows (and every Herhaal with every body) is an edge as long as it has cards: it gives the fewest cards
// that finish a puzzle and one program that does. The menu puzzles (puzzles.js, written by tools/gen-codeer.mjs) are
// all checked with it in tests/codeer.solvable.test.js.

export const DIRS = Object.freeze({ U: Object.freeze([-1, 0]), D: Object.freeze([1, 0]), L: Object.freeze([0, -1]), R: Object.freeze([0, 1]) });
export const ARROWS = Object.freeze(['U', 'D', 'L', 'R']);
export const HOP = 'H';
/** How often a Herhaal can repeat: a tap on its number goes round these. */
export const LOOP_COUNTS = Object.freeze([2, 3, 4, 5]);
/** The most cards inside one Herhaal. */
export const BODY_MAX = 3;
/** The sets in the menu, in order: age, the cards they use, and how many misses before the footprints show. */
export const SETS = Object.freeze({
  t1: Object.freeze({ age: '3-5', cards: Object.freeze(['arrows']), hintAfter: 1 }),
  t2: Object.freeze({ age: '5-7', cards: Object.freeze(['arrows']), hintAfter: 2 }),
  t3: Object.freeze({ age: '6-8', cards: Object.freeze(['arrows', 'loop']), hintAfter: 2 }),
  t4: Object.freeze({ age: '8-10', cards: Object.freeze(['arrows', 'loop', 'hop']), hintAfter: 2 }),
});
export const SET_IDS = Object.freeze(Object.keys(SETS));
export const PUZZLES_PER_SET = 12;
/** After this many misses the whole way shows as ghost cards ("Zo kan het"). */
export const SHOW_AFTER = 4;

// ---------- the garden ----------

/**
 * A puzzle's rows ('S..#', '.A.P') as a board: { h, w, start, apples: [[r, c]], hedge: Set, puddle: Set } (squares as
 * r * w + c). Exactly one S, at least one A, all rows as wide.
 */
export function parseBoard(rows) {
  const h = rows.length;
  const w = rows[0]?.length || 0;
  let start = null;
  const apples = [];
  const hedge = new Set();
  const puddle = new Set();
  rows.forEach((row, r) => {
    if (row.length !== w) throw new Error(`codeer: row ${r} is ${row.length} wide, not ${w}`);
    [...row].forEach((ch, c) => {
      const i = r * w + c;
      if (ch === 'S') {
        if (start) throw new Error('codeer: two starts');
        start = [r, c];
      } else if (ch === 'A') apples.push([r, c]);
      else if (ch === '#') hedge.add(i);
      else if (ch === 'P') puddle.add(i);
      else if (ch !== '.') throw new Error(`codeer: unknown square ${ch}`);
    });
  });
  if (!start) throw new Error('codeer: no start');
  if (!apples.length) throw new Error('codeer: no apple');
  return { h, w, start, apples, hedge, puddle };
}

const inside = (b, r, c) => r >= 0 && c >= 0 && r < b.h && c < b.w;

/** What stops a step onto square (r, c): 'edge', 'hedge', 'puddle', or null when Egeltje may stand there. */
export function blockedBy(b, r, c) {
  if (!inside(b, r, c)) return 'edge';
  const i = r * b.w + c;
  if (b.hedge.has(i)) return 'hedge';
  if (b.puddle.has(i)) return 'puddle';
  return null;
}

// ---------- the program ----------

export const isLoop = (item) => !!item && typeof item === 'object';
export const isCard = (item) => ARROWS.includes(item) || item === HOP;

/** The number of cards a program uses: a step or jump card 1, a Herhaal 1 and its cards. */
export function size(program) {
  let n = 0;
  for (const it of program) n += isLoop(it) ? 1 + it.body.length : 1;
  return n;
}

/** Is this a program the game can hold (the shape only; `cards` the kinds the puzzle allows)? */
export function validProgram(program, cards = ['arrows', 'loop', 'hop']) {
  if (!Array.isArray(program)) return false;
  const ok = (c) => (ARROWS.includes(c) && cards.includes('arrows')) || (c === HOP && cards.includes('hop'));
  return program.every((it) =>
    isLoop(it)
      ? cards.includes('loop') && LOOP_COUNTS.includes(it.n) && Array.isArray(it.body) && it.body.length <= BODY_MAX && it.body.every(ok)
      : ok(it),
  );
}

/** A deep copy (programs are small). */
export const copyProgram = (program) => program.map((it) => (isLoop(it) ? { n: it.n, body: it.body.slice() } : it));

/** The program as short text, for tests and the smoke test: 'R R 3x(U R) H'. */
export function programText(program) {
  return program.map((it) => (isLoop(it) ? `${it.n}x(${it.body.join(' ')})` : it)).join(' ');
}

// ---------- running ----------

/**
 * Runs a program from the start. Returns { steps, end, at, picked }: every step Egeltje takes, in order, as
 * { at: [i] or [i, j] (the card: main row i, inside Herhaal i card j), round (1..n inside a Herhaal, else 0),
 * kind: 'step' | 'jump' | 'look' | 'stop', r, c, face, why (for 'stop'), apple (index, when one is picked up) };
 * `end`: 'win' (the last apple), 'short' (the cards ran out first), 'empty' (no card that does something), or why a
 * step stopped ('hedge', 'edge', 'puddle'); `at` the card it ended on (null for 'short' and 'empty').
 */
export function run(board, program, face = 'R') {
  const steps = [];
  const picked = new Set();
  let [r, c] = board.start;
  let f = face;
  let end = null;
  let at = null;
  const pick = (step) => {
    const k = board.apples.findIndex(([ar, ac]) => ar === r && ac === c);
    if (k >= 0 && !picked.has(k)) {
      picked.add(k);
      step.apple = k;
    }
  };
  /** One card; false when the run is over. */
  const card = (it, where, round) => {
    if (ARROWS.includes(it)) {
      f = it;
      const [dr, dc] = DIRS[it];
      const why = blockedBy(board, r + dr, c + dc);
      if (why) {
        steps.push({ at: where, round, kind: 'stop', r, c, face: f, why });
        end = why;
        at = where;
        return false;
      }
      r += dr;
      c += dc;
      const step = { at: where, round, kind: 'step', r, c, face: f };
      pick(step);
      steps.push(step);
    } else if (it === HOP) {
      const [dr, dc] = DIRS[f];
      if (blockedBy(board, r + dr, c + dc) !== 'puddle') {
        steps.push({ at: where, round, kind: 'look', r, c, face: f });
        return true;
      }
      const why = blockedBy(board, r + 2 * dr, c + 2 * dc);
      if (why) {
        steps.push({ at: where, round, kind: 'stop', r, c, face: f, why });
        end = why;
        at = where;
        return false;
      }
      r += 2 * dr;
      c += 2 * dc;
      const step = { at: where, round, kind: 'jump', r, c, face: f };
      pick(step);
      steps.push(step);
    }
    if (picked.size === board.apples.length) {
      end = 'win';
      at = where;
      return false;
    }
    return true;
  };
  outer: for (let i = 0; i < program.length; i++) {
    const it = program[i];
    if (isLoop(it)) {
      for (let k = 1; k <= it.n; k++) for (let j = 0; j < it.body.length; j++) if (!card(it.body[j], [i, j], k)) break outer;
    } else if (!card(it, [i], 0)) break;
  }
  if (!end) end = steps.length ? 'short' : 'empty';
  return { steps, end, at, picked: picked.size };
}

// ---------- the solver ----------

/** Every single card the puzzle allows. */
function singles(cards) {
  return [...(cards.includes('arrows') ? ARROWS : []), ...(cards.includes('hop') ? [HOP] : [])];
}

/** Every item the puzzle allows: the single cards, and every Herhaal with every body of 1 to BODY_MAX of them. */
export function itemsFor(cards) {
  const one = singles(cards);
  const items = one.slice();
  if (cards.includes('loop')) {
    let bodies = one.map((x) => [x]);
    const all = [...bodies];
    for (let k = 2; k <= BODY_MAX; k++) {
      bodies = bodies.flatMap((b) => one.map((x) => [...b, x]));
      all.push(...bodies);
    }
    for (const n of LOOP_COUNTS) for (const body of all) items.push({ n, body });
  }
  return items;
}

const FACES = ['U', 'D', 'L', 'R'];

/**
 * The fewest cards that finish the puzzle with the cards it allows, and a program that does: { min, program } or null
 * when no program finishes it. `limit`: never look past this many cards. Dijkstra over (square, facing, apples).
 */
export function solve(board, { cards = ['arrows'], face = 'R', limit = 40 } = {}) {
  const items = itemsFor(cards);
  const costOf = (it) => (isLoop(it) ? 1 + it.body.length : 1);
  const full = (1 << board.apples.length) - 1;
  const key = (r, c, f, m) => ((r * board.w + c) * 4 + FACES.indexOf(f)) * (full + 1) + m;
  // apply one item to a state: the state after it, 'win' with the state, or null when it stops
  const apply = (s, it) => {
    let { r, c, f, m } = s;
    const one = (x) => {
      if (ARROWS.includes(x)) {
        f = x;
        const [dr, dc] = DIRS[x];
        if (blockedBy(board, r + dr, c + dc)) return false;
        r += dr;
        c += dc;
      } else {
        const [dr, dc] = DIRS[f];
        if (blockedBy(board, r + dr, c + dc) === 'puddle') {
          if (blockedBy(board, r + 2 * dr, c + 2 * dc)) return false;
          r += 2 * dr;
          c += 2 * dc;
        }
      }
      const k = board.apples.findIndex(([ar, ac]) => ar === r && ac === c);
      if (k >= 0) m |= 1 << k;
      return true;
    };
    const seq = isLoop(it) ? Array.from({ length: it.n }, () => it.body).flat() : [it];
    for (const x of seq) {
      if (!one(x)) return null;
      if (m === full) return { r, c, f, m, win: true };
    }
    return { r, c, f, m, win: false };
  };
  const start = { r: board.start[0], c: board.start[1], f: face, m: 0 };
  const best = new Map([[key(start.r, start.c, start.f, 0), 0]]);
  // a small bucket queue: costs are whole numbers up to `limit`
  const buckets = [[{ s: start, prog: [] }]];
  for (let cost = 0; cost <= limit; cost++) {
    const here = buckets[cost] || [];
    // every win of this cost came from a state of a lower cost, all expanded already: the first is the cheapest
    const win = here.find((x) => x.win);
    if (win) return { min: cost, program: win.prog };
    if (!here.length && buckets.slice(cost + 1).every((b) => !b?.length)) return null;
    for (let q = 0; q < here.length; q++) {
      const { s, prog, win: done } = here[q];
      if (done || best.get(key(s.r, s.c, s.f, s.m)) !== cost) continue;
      for (const it of items) {
        const nc = cost + costOf(it);
        if (nc > limit) continue;
        const t = apply(s, it);
        if (!t) continue;
        const np = [...prog, isLoop(it) ? { n: it.n, body: it.body.slice() } : it];
        if (t.win) {
          (buckets[nc] ||= []).push({ s: t, prog: np, win: true });
          continue;
        }
        const k = key(t.r, t.c, t.f, t.m);
        if (best.has(k) && best.get(k) <= nc) continue;
        best.set(k, nc);
        (buckets[nc] ||= []).push({ s: t, prog: np });
      }
    }
  }
  return null;
}

/** The squares the stored way walks, in order, for the footprints (the start not included). */
export function footprints(board, program, face = 'R') {
  return run(board, program, face)
    .steps.filter((s) => s.kind === 'step' || s.kind === 'jump')
    .map((s) => [s.r, s.c]);
}

/**
 * The footprints as a trail ('codeer-hulp', Mark, 22 Dec 2026: "Change a card?"): Egeltje's start square first, then every
 * square of the way, each with the way Egeltje goes on from it (the last one: the way it came in), so the paw prints
 * start where Egeltje started and point where to go. [[r, c, way], ...]; [] for a way that never moves.
 */
export function pawTrail(board, program, face = 'R') {
  const moves = run(board, program, face).steps.filter((s) => s.kind === 'step' || s.kind === 'jump');
  if (!moves.length) return [];
  const [r0, c0] = board.start;
  return [[r0, c0, moves[0].face], ...moves.map((s, k) => [s.r, s.c, (moves[k + 1] || s).face])];
}

/**
 * The key of the line after a miss (`result.many`: more than one apple). With 'codeer-hulp' (`short`) the short lines that name the arrow ("Verander het oranje
 * pijltje", "Leg er een pijltje bij") where an arrow is what to change: a bump on an arrow card, too few cards in a set of
 * arrows only (Volgorde, Appels rapen); the lines of before elsewhere (a bump on the jump card, too short with Herhaal).
 */
export function missKey(set, program, result, short = false) {
  const end = result.end === 'short' ? (result.many ? 'shortMany' : 'short') : result.end;
  let oops = false;
  if (short && result.end === 'short') oops = SETS[set].cards.length === 1;
  else if (short && result.at) {
    const [i, j] = result.at;
    const it = j === undefined ? program[i] : program[i].body[j];
    oops = ARROWS.includes(it);
  }
  return `codeer.${oops ? 'oops' : 'why'}.${end}`;
}

/** Where a run bumped ('codeer-hulp'): the square Egeltje stopped on and the way it wanted to go, or null. */
export function bumpOf(result) {
  const last = result && result.steps[result.steps.length - 1];
  return last && last.kind === 'stop' ? { r: last.r, c: last.c, face: last.face, why: last.why } : null;
}

// ---------- laying cards ----------

/**
 * Where the next card goes: `{ loop: -1 }` at the end of the row, `{ loop: i }` at the end of Herhaal i. A tap on a
 * card in the box adds it there; returns { program, cursor, why } (why: 'full' when every place is used, 'nest' for a
 * Herhaal inside a Herhaal: it goes at the end of the row instead, 'count' when Herhaal is tapped again while the
 * glowing place is in a Herhaal that is still empty: that one counts one more, 2× then 3× (Mark, 19 Dec 2026: "een x
 * beginnend met 2x, nog een keer klikken is 3x")).
 */
export function addCard(program, cursor, card, slots) {
  if (card === 'loop' && cursor && cursor.loop >= 0 && isLoop(program[cursor.loop]) && !program[cursor.loop].body.length) {
    return { program: cycleCount(program, cursor.loop), cursor, why: 'count' };
  }
  if (size(program) >= slots) return { program, cursor, why: 'full' };
  const p = copyProgram(program);
  const inLoop = cursor && cursor.loop >= 0 && isLoop(p[cursor.loop]) && p[cursor.loop].body.length < BODY_MAX;
  if (card === 'loop') {
    if (size(p) + 1 > slots) return { program, cursor, why: 'full' };
    p.push({ n: LOOP_COUNTS[0], body: [] });
    return { program: p, cursor: { loop: p.length - 1 }, why: inLoop ? 'nest' : null };
  }
  if (inLoop) {
    const body = p[cursor.loop].body;
    body.push(card);
    const room = size(p) < slots;
    return { program: p, cursor: body.length >= BODY_MAX || !room ? { loop: -1 } : cursor, why: null };
  }
  p.push(card);
  return { program: p, cursor: { loop: -1 }, why: null };
}

/**
 * A card dropped (dragged) into the row before main index `index` (or at the end), or into Herhaal `loop` before body
 * index `index`. Same answers as addCard.
 */
export function dropCard(program, { loop = -1, index = Infinity } = {}, card, slots) {
  if (size(program) >= slots || (card === 'loop' && size(program) + 1 > slots)) return { program, cursor: { loop: -1 }, why: 'full' };
  const p = copyProgram(program);
  if (loop >= 0 && isLoop(p[loop])) {
    if (card === 'loop') {
      p.splice(loop + 1, 0, { n: LOOP_COUNTS[0], body: [] });
      return { program: p, cursor: { loop: loop + 1 }, why: 'nest' };
    }
    const body = p[loop].body;
    if (body.length >= BODY_MAX) return dropCard(program, { loop: -1, index: loop + 1 }, card, slots);
    body.splice(Math.max(0, Math.min(index, body.length)), 0, card);
    return { program: p, cursor: body.length < BODY_MAX && size(p) < slots ? { loop } : { loop: -1 }, why: null };
  }
  const at = Math.max(0, Math.min(index, p.length));
  if (card === 'loop') {
    p.splice(at, 0, { n: LOOP_COUNTS[0], body: [] });
    return { program: p, cursor: { loop: at }, why: null };
  }
  p.splice(at, 0, card);
  return { program: p, cursor: { loop: -1 }, why: null };
}

/** Keeps a cursor pointing at a Herhaal that is still there (else the end of the row). */
export function fixCursor(program, cursor) {
  if (cursor && cursor.loop >= 0 && isLoop(program[cursor.loop]) && program[cursor.loop].body.length < BODY_MAX) return cursor;
  return { loop: -1 };
}

/**
 * Takes the card at `at` away ([i]: a card or a whole Herhaal of the row, [i, j]: card j inside Herhaal i). Returns
 * { program, cursor }.
 */
export function removeAt(program, cursor, at) {
  const p = copyProgram(program);
  const [i, j] = at;
  if (!p[i]) return { program, cursor };
  if (j !== undefined) {
    if (!isLoop(p[i]) || j >= p[i].body.length) return { program, cursor };
    p[i].body.splice(j, 1);
    return { program: p, cursor: fixCursor(p, cursor) };
  }
  p.splice(i, 1);
  let cur = cursor;
  if (cur && cur.loop === i) cur = { loop: -1 };
  else if (cur && cur.loop > i) cur = { loop: cur.loop - 1 };
  return { program: p, cursor: fixCursor(p, cur) };
}

/**
 * The wis button: the card before the cursor goes. At the end of a Herhaal: its last card, or the empty Herhaal itself
 * (the cursor back at the end of the row); at the end of the row: the last card, or the last Herhaal with its cards.
 */
export function eraseLast(program, cursor) {
  if (cursor && cursor.loop >= 0 && isLoop(program[cursor.loop])) {
    const body = program[cursor.loop].body;
    if (body.length) return removeAt(program, cursor, [cursor.loop, body.length - 1]);
    return removeAt(program, cursor, [cursor.loop]);
  }
  if (!program.length) return { program, cursor: { loop: -1 } };
  return removeAt(program, cursor, [program.length - 1]);
}

/** A tap on a Herhaal's number: the next count (2, 3, 4, 5, then 2 again). */
export function cycleCount(program, i) {
  const p = copyProgram(program);
  if (!isLoop(p[i])) return program;
  const k = LOOP_COUNTS.indexOf(p[i].n);
  p[i].n = LOOP_COUNTS[(k + 1) % LOOP_COUNTS.length];
  return p;
}

// ---------- stars ----------

/**
 * Stars count misses and help, never time or the number of cards: 3 with at most one miss and no help, 2 with at most
 * three misses and at most the footprints, else 1. `help`: what the child asked for with the light bulb: 0 none, 1 the
 * footprints, 2 the whole way.
 */
export function starsFor(misses, help) {
  if (misses <= 1 && help === 0) return 3;
  if (misses <= 3 && help <= 1) return 2;
  return 1;
}

/** The help the child gets after `misses` misses in set `set` (0, 1 footprints, 2 the whole way). */
export function helpAfter(set, misses) {
  if (misses >= SHOW_AFTER) return 2;
  if (misses >= (SETS[set]?.hintAfter ?? 2)) return 1;
  return 0;
}
