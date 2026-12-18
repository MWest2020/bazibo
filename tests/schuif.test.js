import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AGES, AGE_IDS, NUMBERS_DEFAULT, solved, isSolved, neighbours, canSlide, slide, step, inversions, isSolvable, manhattan, heuristic, solve, walk, afterSteps, makePuzzle, shorten, nextWay, starsFor, keyTarget, gapOf } from '../web/games/schuif/rules.js';
import { meta } from '../web/games/schuif/meta.js';
import { tileSvg, ageArt, howSvg } from '../web/games/schuif/art.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/schuif/strings.js';
import '../web/games/legpuzzel/strings.js';
import { PICTURE_IDS } from '../web/games/legpuzzel/pictures.js';

const src = (p) => readFileSync(new URL(`../web/games/schuif/${p}`, import.meta.url), 'utf8');

test('the solved board, neighbours and single steps', () => {
  assert.deepEqual(solved(3, 3), [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.ok(isSolved(solved(4, 4)));
  assert.deepEqual(neighbours(4, 3, 3).sort(), [1, 3, 5, 7]);
  assert.deepEqual(neighbours(0, 3, 3).sort(), [1, 3]);
  assert.deepEqual(neighbours(15, 4, 4).sort((a, b) => a - b), [11, 14]);
  const b = step(solved(3, 3), 3, 7);
  assert.deepEqual(b, [1, 2, 3, 4, 5, 6, 7, 0, 8]);
  assert.equal(step(solved(3, 3), 3, 0), null, 'a square away from the gap does not step');
});

test('a slide moves a whole row or column toward the gap; anything else does nothing', () => {
  const r = slide(solved(3, 3), 3, 6); // the bottom row slides right by one
  assert.deepEqual(r.tiles, [1, 2, 3, 4, 5, 6, 0, 7, 8]);
  assert.deepEqual(r.steps, [7, 6]);
  const c = slide(solved(4, 4), 4, 3); // the right column slides down
  assert.deepEqual(c.tiles.filter((_, i) => i % 4 === 3), [0, 4, 8, 12]);
  assert.equal(slide(solved(3, 3), 3, 0), null, 'not in line with the gap');
  assert.equal(slide(solved(3, 3), 3, 8), null, 'the gap itself');
  assert.equal(canSlide(solved(3, 3), 3, 2), true);
  assert.equal(canSlide(solved(3, 3), 3, 4), false);
  // the steps of a slide, walked one by one, give the same board
  for (const p of [6, 2]) {
    const s = slide(solved(3, 3), 3, p);
    assert.deepEqual(walk(solved(3, 3), 3, s.steps), s.tiles);
  }
});

test('the arrow keys: the square on that side of the gap moves in', () => {
  const b = solved(3, 3); // gap bottom right
  assert.equal(keyTarget(b, 3, 'ArrowRight'), 7);
  assert.equal(keyTarget(b, 3, 'ArrowDown'), 5);
  assert.equal(keyTarget(b, 3, 'ArrowLeft'), -1);
  assert.equal(keyTarget(b, 3, 'ArrowUp'), -1);
  assert.equal(keyTarget(b, 3, 'Enter'), -1);
});

/** Every arrangement reachable from solved (breadth first), as strings. */
function reachable(w, h) {
  const start = solved(w, h);
  const seen = new Set([start.join(',')]);
  const queue = [start];
  while (queue.length) {
    const b = queue.pop();
    for (const p of neighbours(gapOf(b), w, h)) {
      const nb = step(b, w, p);
      const k = nb.join(',');
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(nb);
      }
    }
  }
  return seen;
}

function permutations(a) {
  if (a.length <= 1) return [a];
  return a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}

test('the parity rule agrees with every arrangement a search reaches: 2x2, 2x3, 3x2 and 3x3', () => {
  for (const [w, h] of [[2, 2], [2, 3], [3, 2], [3, 3]]) {
    const all = permutations([...Array(w * h).keys()]);
    const seen = reachable(w, h);
    let yes = 0;
    for (const p of all) {
      const can = seen.has(p.join(','));
      assert.equal(isSolvable(p, w, h), can, `${w}x${h} ${p}`);
      if (can) yes++;
    }
    assert.equal(yes * 2, all.length, `${w}x${h}: exactly half can be solved`);
  }
});

test('the parity rule on 4x4: random walks are solvable, one swap of two squares is not', () => {
  let b = solved(4, 4);
  let seed = 7;
  for (let k = 0; k < 2000; k++) {
    const opts = neighbours(gapOf(b), 4, 4);
    seed = (seed * 1103515245 + 12345) >>> 0;
    b = step(b, 4, opts[seed % opts.length]);
    assert.ok(isSolvable(b, 4, 4));
    const swapped = b.slice();
    const [i, j] = swapped[0] && swapped[1] ? [0, 1] : [2, 3];
    [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
    assert.equal(isSolvable(swapped, 4, 4), false);
  }
  assert.equal(isSolvable([1, 2, 3], 2, 2), false, 'wrong length');
  assert.equal(isSolvable([1, 1, 2, 0], 2, 2), false, 'a square twice');
  assert.equal(inversions([2, 1, 0, 3]), 1);
});

test('the solver: shortest on 3x3 (against the search), never past a bound, the heuristic never too much', () => {
  // distances by breadth first from solved, for a sample of boards
  const start = solved(3, 3);
  const dist = new Map([[start.join(','), 0]]);
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const b = queue[q];
    const d = dist.get(b.join(','));
    for (const p of neighbours(gapOf(b), 3, 3)) {
      const nb = step(b, 3, p);
      const k = nb.join(',');
      if (!dist.has(k)) {
        dist.set(k, d + 1);
        queue.push(nb);
      }
    }
  }
  assert.equal(dist.size, 181440);
  // the heuristic never says more than the true distance, for every one of the 181440 boards (a pair count of
  // linear conflicts would: [0,8,7,6,5,4,3,2,1] is 28 away)
  for (const b of queue) assert.ok(heuristic(b, 3) <= dist.get(b.join(',')), `admissible on ${b}`);
  for (const [b, d] of [[[7, 8, 0, 6, 5, 4, 1, 2, 3], 26], [[0, 8, 7, 6, 5, 4, 3, 2, 1], 28]]) {
    assert.equal(dist.get(b.join(',')), d);
    assert.equal(solve(b, 3).length, d, `shortest for ${b}`);
  }
  for (let i = 0; i < queue.length; i += 1777) {
    const b = queue[i];
    const d = dist.get(b.join(','));
    assert.ok(heuristic(b, 3) <= d && manhattan(b, 3) <= d, 'admissible');
    const way = solve(b, 3);
    assert.equal(way.length, d, `shortest for ${b}`);
    assert.ok(isSolved(walk(b, 3, way)));
  }
  assert.deepEqual(solve(solved(3, 3), 3), []);
  assert.equal(solve([2, 1, 3, 4, 5, 6, 7, 8, 0], 3), null, 'an unsolvable board has no way');
  assert.equal(solve(makePuzzle('a8', 5).tiles, 4, { maxNodes: 10 }), null, 'past the budget: no answer');
});

test('afterSteps keeps a sure way home whatever the child does; shorten cuts loops', () => {
  let { tiles, way } = makePuzzle('a8', 42);
  let seed = 9;
  for (let k = 0; k < 300; k++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const p = seed % 16;
    const r = slide(tiles, 4, p);
    if (!r) continue;
    way = nextWay(r.tiles, 4, afterSteps(way, tiles, 4, r.steps));
    tiles = r.tiles;
    assert.ok(isSolved(walk(tiles, 4, way)), `move ${k}: the way still leads home`);
  }
  // a way with a loop in it (there and back) is cut
  const { tiles: b, way: w0 } = makePuzzle('a8', 3);
  const g = gapOf(b);
  const p = neighbours(g, 4, 4)[0];
  const looped = [p, g, ...w0];
  assert.ok(isSolved(walk(b, 4, looped)));
  const cut = shorten(b, 4, looped);
  assert.ok(cut.length <= w0.length && isSolved(walk(b, 4, cut)));
});

test('makePuzzle: deterministic, never solved, within the age\'s shuffle, with a way that solves it', () => {
  for (const age of AGE_IDS) {
    const { w, h } = AGES[age];
    const a = makePuzzle(age, 1234);
    assert.deepEqual(a, makePuzzle(age, 1234));
    assert.equal(a.tiles.length, w * h);
    assert.ok(!isSolved(a.tiles));
    assert.ok(isSolvable(a.tiles, w, h));
    assert.ok(isSolved(walk(a.tiles, w, a.way)));
    if (w === 3) assert.ok(a.way.length >= AGES[age].min && a.way.length <= AGES[age].max, `${age}: ${a.way.length}`);
    else assert.ok(manhattan(a.tiles, w) >= AGES[age].minMan);
  }
});

test('stars count only hints; the numbers are on by default only on 4x4', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
  assert.deepEqual(NUMBERS_DEFAULT, { a3: false, a6: false, a8: true });
  assert.equal(AGES.a8.w, 4);
  assert.equal(AGES.a3.w, 3);
});

test('meta: 3-5 is free, 6-7 and 8-10 in the full version', () => {
  assert.equal(meta.isLocked({ age: 'a3' }, false), false);
  assert.equal(meta.isLocked({ age: 'a6' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, true), false);
  assert.equal(meta.group, 'puzzles');
});

test('the drawings: no ids, url(#), <use>, style or text', () => {
  for (const svg of [tileSvg(), howSvg(), ...AGE_IDS.map(ageArt)]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text/);
  }
});

test('calm: no timers that change play, no "fout", no speech, no storage outside storage.js', () => {
  const js = src('schuif.js') + src('rules.js');
  assert.doesNotMatch(js, /setInterval|speechSynthesis|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest/);
  assert.doesNotMatch(src('rules.js'), /document|window\./, 'rules.js is pure');
  const T = allStrings();
  for (const lang of ['nl', 'en', 'de', 'fr', 'es']) {
    for (const [k, v] of Object.entries(T[lang])) {
      if (!k.startsWith('schuif.')) continue;
      assert.doesNotMatch(v, /\b(fout|wrong|falsch|faux|erreur|incorrect[oa]?)\b/i, `${lang} ${k}`);
    }
    for (const id of PICTURE_IDS) assert.ok(T[lang][`puzzel.pic.${id}`], `${lang}: the picture's name`);
  }
});

test('the save travels: random counts, howSeen, lastAge and the numbers per age', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"schuif":{"random":{"a3":2,"a8":"x"},"howSeen":{"a3":true},"lastAge":"a6","numbers":{"a3":true,"a8":false}}}}'));
  assert.deepEqual(out.games.schuif.random, { a3: 2 });
  assert.equal(out.games.schuif.lastAge, 'a6');
  assert.deepEqual(out.games.schuif.numbers, { a3: true, a8: false });
  assert.deepEqual(out.games.schuif.howSeen, { a3: true });
});
