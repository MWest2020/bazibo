// Kamertje verhuren's computer: three gentle levels, pure and seeded in the tests (tests/kamertje.test.js).
// It only looks at the board, as a child could (every line and box is in sight); it always plays one legal
// line per call (the game calls again while it keeps the turn).
//
// - Easy (1): closes a box when one is there for the taking; otherwise any free line at random, so it
//   often hands over the third side of a box. A child who takes boxes and avoids third sides beats it.
// - Medium (2): closes every box it can; otherwise a "safe" line (one that gives no box its third side);
//   when none is left it gives away as few boxes as it can.
// - Hard (3): basic chain counting. It plays like medium, but near the end it looks ahead over the last
//   safe lines to make the child open the first chain, it opens the smallest chains itself (a chain of
//   two in the middle, so it cannot be kept for later), and when a long chain is handed to it it can take
//   all but two and leave those two (keeping control) when the chains still to come are worth more.
import { lineBoxes, boxLines, sidesDrawn, freeLines, boxCount } from './rules.js';

/** The safe lines search only starts with this many safe lines left (a few thousand positions at most). */
export const SEARCH_SAFE = 12;
/** And stops after this many positions (then a safe line at random): a move never takes long. */
export const SEARCH_NODES = 4000;

const sides = (cfg, lines, b) => sidesDrawn(cfg, lines, b);

/** The free lines that close a box now. */
export function captureLines(cfg, lines, boxes) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]) continue;
    if (lineBoxes(cfg, i).some((b) => !boxes[b] && sides(cfg, lines, b) === 3)) out.push(i);
  }
  return out;
}

/** The free lines that give no box its third side (and close none). */
export function safeLines(cfg, lines, boxes) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]) continue;
    if (lineBoxes(cfg, i).every((b) => boxes[b] || sides(cfg, lines, b) < 2)) out.push(i);
  }
  return out;
}

/** Draw a line on copies (who drew it does not matter to the computer's sums): the new lines and boxes,
 *  and how many boxes it closed. */
function draw(cfg, lines, boxes, i, who = 1) {
  const l = lines.slice();
  const b = boxes.slice();
  l[i] = who;
  let closed = 0;
  for (const x of lineBoxes(cfg, i)) {
    if (!b[x] && sides(cfg, l, x) === 4) {
      b[x] = who;
      closed++;
    }
  }
  return { lines: l, boxes: b, closed };
}

/** Take every box that can be taken, one line at a time: the position after, and how many were taken. */
function takeAll(cfg, lines, boxes) {
  let cur = { lines, boxes };
  let taken = 0;
  for (;;) {
    const caps = captureLines(cfg, cur.lines, cur.boxes);
    if (!caps.length) return { ...cur, taken };
    const d = draw(cfg, cur.lines, cur.boxes, caps[0]);
    taken += d.closed;
    cur = d;
  }
}

/** How many boxes the other player can take straight after line `i` is drawn (the gift). */
export function giftOf(cfg, lines, boxes, i) {
  const d = draw(cfg, lines, boxes, i);
  return takeAll(cfg, d.lines, d.boxes).taken;
}

/**
 * The open boxes in groups (for a position with no box to take and no safe line): boxes joined by a free
 * line between them. Each group is a chain (a row of boxes, ending at the edge or a closed box) or a
 * cycle (a ring with no end). A group that branches is counted as a chain of its size (basic counting).
 * Returns [{ kind: 'chain'|'cycle', boxes: [...], lines: [...] }].
 */
export function components(cfg, lines, boxes) {
  const n = boxCount(cfg);
  const seen = new Array(n).fill(false);
  const out = [];
  for (let s = 0; s < n; s++) {
    if (boxes[s] || seen[s]) continue;
    const group = [];
    const groupLines = new Set();
    const stack = [s];
    seen[s] = true;
    let branches = false;
    let ends = 0;
    while (stack.length) {
      const b = stack.pop();
      group.push(b);
      let degree = 0;
      for (const l of boxLines(cfg, b)) {
        if (lines[l]) continue;
        degree++;
        groupLines.add(l);
        const nb = lineBoxes(cfg, l).find((x) => x !== b);
        if (nb === undefined || boxes[nb]) {
          ends++;
          continue;
        }
        if (!seen[nb]) {
          seen[nb] = true;
          stack.push(nb);
        }
      }
      if (degree > 2) branches = true;
    }
    const kind = !branches && ends === 0 && group.length >= 4 ? 'cycle' : 'chain';
    out.push({ kind, boxes: group, lines: [...groupLines] });
  }
  return out;
}

const fMemo = new Map();
/**
 * The end of the game in chains and cycles (no safe line left): the best the player who must open one
 * can get from here on, in boxes (theirs minus the other's), when both play well. `parts`: sizes, a
 * cycle written as a negative number. The other player answers an opened chain of 3 or more either by
 * taking it all (and opening the next) or by taking all but two and leaving those two (then the opener
 * takes them and must open the next); a cycle the same with four left. A chain of one or two (opened in
 * the middle) can only be taken.
 */
export function endValue(parts) {
  if (!parts.length) return 0;
  const key = parts.slice().sort((a, b) => a - b).join(',');
  if (fMemo.has(key)) return fMemo.get(key);
  let best = -Infinity;
  const tried = new Set();
  for (let k = 0; k < parts.length; k++) {
    if (tried.has(parts[k])) continue;
    tried.add(parts[k]);
    const rest = parts.slice(0, k).concat(parts.slice(k + 1));
    const fr = endValue(rest);
    const size = Math.abs(parts[k]);
    const cycle = parts[k] < 0;
    let them = size + fr; // the other takes everything and opens the next
    if (cycle && size >= 4) them = Math.max(them, size - 8 - fr);
    else if (!cycle && size >= 3) them = Math.max(them, size - 4 - fr);
    best = Math.max(best, -them);
  }
  if (fMemo.size > 20000) fMemo.clear();
  fMemo.set(key, best);
  return best;
}

const partsOf = (comps) => comps.map((c) => (c.kind === 'cycle' ? -c.boxes.length : c.boxes.length));

/** Hard, with no safe line left: the line that opens the group that costs least, opened well. */
function bestSacrifice(cfg, lines, boxes, rand) {
  const comps = components(cfg, lines, boxes);
  if (!comps.length) return -1;
  const parts = partsOf(comps);
  let best = null;
  let bestV = -Infinity;
  comps.forEach((c, k) => {
    const rest = parts.slice(0, k).concat(parts.slice(k + 1));
    const fr = endValue(rest);
    const size = c.boxes.length;
    let them = size + fr;
    if (c.kind === 'cycle' && size >= 4) them = Math.max(them, size - 8 - fr);
    else if (c.kind === 'chain' && size >= 3) them = Math.max(them, size - 4 - fr);
    const v = -them + rand() * 1e-3; // equal choices: any of them
    if (v > bestV) {
      bestV = v;
      best = c;
    }
  });
  const inside = best.lines.filter((l) => lineBoxes(cfg, l).every((b) => best.boxes.includes(b)) && lineBoxes(cfg, l).length === 2);
  // a chain of two: the line between its boxes (two single boxes: nothing to leave for later)
  if (best.kind === 'chain' && best.boxes.length === 2 && inside.length) return inside[0];
  // otherwise from an end: a line that goes to the edge or a closed box, if there is one
  const ends = best.lines.filter((l) => !inside.includes(l));
  const pool = ends.length ? ends : best.lines;
  // of those, the one that gives least straight away (a branching group: do not open its middle)
  let line = pool[0];
  let gift = Infinity;
  for (const l of pool) {
    const g = giftOf(cfg, lines, boxes, l);
    if (g < gift) {
      gift = g;
      line = l;
    }
  }
  return line;
}

/** Medium (and easy's fallback when it must): the line that gives the fewest boxes away. */
function leastGift(cfg, lines, boxes, free, rand) {
  let best = [];
  let bestG = Infinity;
  for (const l of free) {
    const g = giftOf(cfg, lines, boxes, l);
    if (g < bestG) {
      bestG = g;
      best = [l];
    } else if (g === bestG) best.push(l);
  }
  return best[Math.floor(rand() * best.length)];
}

/**
 * Hard, with boxes to take: take them, but with the last two boxes of a chain the other opened, decide
 * whether to leave them (draw the line at the far end: the other gets two boxes with one line and must
 * open the next chain). Only worth it when what is still to come is worth more than the two.
 */
function hardCapture(cfg, lines, boxes, caps) {
  const after = takeAll(cfg, lines, boxes);
  const done = after.boxes.every((v) => v);
  if (done || safeLines(cfg, after.lines, after.boxes).length) return caps[0];
  const fRest = endValue(partsOf(components(cfg, after.lines, after.boxes)));
  if (fRest >= -2) return caps[0]; // keeping control is not worth two boxes: take all and open the next
  // look for the end of a chain: box A to take through line x, then box B with two sides and one more free
  // line y; y goes to the edge, a closed box, or a box that would still have only two sides
  for (const x of caps) {
    const bs = lineBoxes(cfg, x);
    const a = bs.find((b) => !boxes[b] && sides(cfg, lines, b) === 3);
    const bb = bs.find((b) => b !== a && !boxes[b]);
    if (a === undefined || bb === undefined || sides(cfg, lines, bb) !== 2) continue;
    const y = boxLines(cfg, bb).find((l) => !lines[l] && l !== x);
    if (y === undefined) continue;
    const far = lineBoxes(cfg, y).find((b) => b !== bb);
    if (far !== undefined && !boxes[far] && sides(cfg, lines, far) >= 2) continue; // the chain goes on
    // first take every other box that can be taken (not this pair)
    const others = caps.filter((l) => l !== x && l !== y && !lineBoxes(cfg, l).includes(bb));
    if (others.length) return others[0];
    return y;
  }
  return caps[0];
}

/** Hard, a few safe lines left: look ahead over them so the other player has to open the first chain. */
function searchSafe(cfg, lines, boxes, safe, rand) {
  const memo = new Map();
  let nodes = 0;
  const value = (l) => {
    if (++nodes > SEARCH_NODES) throw new Error('budget');
    const key = l.join('');
    if (memo.has(key)) return memo.get(key);
    const s = safeLines(cfg, l, boxes);
    let v;
    if (!s.length) v = endValue(partsOf(components(cfg, l, boxes)));
    else {
      v = -Infinity;
      for (const m of s) {
        const nl = l.slice();
        nl[m] = 1;
        v = Math.max(v, -value(nl));
      }
    }
    memo.set(key, v);
    return v;
  };
  try {
    const base = lines.map((x) => (x ? 1 : 0));
    let best = [];
    let bestV = -Infinity;
    for (const m of safe) {
      const nl = base.slice();
      nl[m] = 1;
      const v = -value(nl);
      if (v > bestV) {
        bestV = v;
        best = [m];
      } else if (v === bestV) best.push(m);
    }
    return best[Math.floor(rand() * best.length)];
  } catch {
    return safe[Math.floor(rand() * safe.length)];
  }
}

/**
 * The computer's next line for `state` ({ lines, boxes }) at `level` 1-3; -1 when no line is free.
 * `rand`: a function giving numbers in [0, 1) (seeded in the tests).
 */
export function chooseMove(cfg, state, level, rand = Math.random) {
  const { lines, boxes } = state;
  const free = freeLines(state);
  if (!free.length) return -1;
  const caps = captureLines(cfg, lines, boxes);
  if (level <= 1) {
    if (caps.length) return caps[Math.floor(rand() * caps.length)];
    return free[Math.floor(rand() * free.length)];
  }
  if (caps.length) return level >= 3 ? hardCapture(cfg, lines, boxes, caps) : caps[Math.floor(rand() * caps.length)];
  const safe = safeLines(cfg, lines, boxes);
  if (safe.length) {
    if (level >= 3 && safe.length <= SEARCH_SAFE) return searchSafe(cfg, lines, boxes, safe, rand);
    return safe[Math.floor(rand() * safe.length)];
  }
  if (level >= 3) return bestSacrifice(cfg, lines, boxes, rand);
  return leastGift(cfg, lines, boxes, free, rand);
}

/** A seeded random source for the tests (mulberry32). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
