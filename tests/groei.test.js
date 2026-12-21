// Groeitegels (Grow Tiles): the rules (a slide, a merge once per slide, the new tile, the goal), the gentle new tile
// of 3-5, the art (shapes and colours per stage, no beige-and-orange look), the free part and a transfer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, FREE_ID, DIRS, valueOf, starsFor, step, lines, slideCells, spawn, newGame, move, canMoveCells, stuck, movesNow, hint, best } from '../web/games/groei/rules.js';
import { STAGE, tileSvgOf, ageArt, tileSvg, howSvg } from '../web/games/groei/art.js';
import { meta } from '../web/games/groei/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/groei/strings.js';

const C = (stages) => stages.map((s, k) => (s ? { id: k + 1, s } : null));
const S = (cells) => cells.map((c) => (c ? c.s : 0));

test('the ages: 3 by 3 with dots up to 8 for the youngest, 4 by 4 with numbers up to 64 and 256', () => {
  assert.deepEqual(TIER_IDS, ['a3', 'a6', 'a8']);
  assert.deepEqual([TIERS.a3.size, valueOf(TIERS.a3.goal), TIERS.a3.pips, TIERS.a3.gentle, TIERS.a3.two], [3, 8, true, true, 0]);
  assert.deepEqual([TIERS.a6.size, valueOf(TIERS.a6.goal), TIERS.a6.pips], [4, 64, false]);
  assert.deepEqual([TIERS.a8.size, valueOf(TIERS.a8.goal), TIERS.a8.pips], [4, 256, false]);
  assert.deepEqual([1, 2, 3, 4].map(valueOf), [1, 2, 4, 8]);
});

test('the random source is pure and the same for the same state', () => {
  const [a, x] = step(42);
  assert.deepEqual(step(42), [a, x]);
  assert.ok(x >= 0 && x < 1);
  assert.notEqual(step(a)[1], x);
});

test('lines run the way the tiles travel', () => {
  assert.deepEqual(lines(3, 'left')[0], [0, 1, 2]);
  assert.deepEqual(lines(3, 'right')[0], [2, 1, 0]);
  assert.deepEqual(lines(3, 'up')[1], [1, 4, 7]);
  assert.deepEqual(lines(3, 'down')[1], [7, 4, 1]);
});

test('a slide: tiles go as far as they can, two the same become one of the next stage, once per slide', () => {
  // 1 1 1 0 left -> 2 1 0 0 (the first pair merges, the third tile stays itself)
  let r = slideCells(C([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 4, 'left');
  assert.deepEqual(S(r.cells).slice(0, 4), [2, 1, 0, 0]);
  assert.equal(r.merges.length, 1);
  assert.deepEqual(r.merges[0], { id: 1, gone: 2, to: 0, s: 2 });
  // 1 1 1 1 -> 2 2 (never 3 in one slide)
  r = slideCells(C([1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 4, 'left');
  assert.deepEqual(S(r.cells).slice(0, 4), [2, 2, 0, 0]);
  // 2 1 1 0 right -> 0 0 2 2
  r = slideCells(C([2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 4, 'right');
  assert.deepEqual(S(r.cells).slice(0, 4), [0, 0, 2, 2]);
  // nothing to move: moved false
  r = slideCells(C([1, 2, 0, 0, 0, 0, 0, 0, 0]), 3, 'left');
  assert.equal(r.moved, false);
  r = slideCells(C([1, 0, 0, 1, 0, 0, 0, 0, 0]), 3, 'up');
  assert.deepEqual(S(r.cells), [2, 0, 0, 0, 0, 0, 0, 0, 0]);
  // every tile keeps its id while it glides
  r = slideCells(C([0, 0, 3, 0, 0, 0, 0, 0, 0]), 3, 'left');
  assert.equal(r.cells[0].id, 3);
  assert.deepEqual(r.moves, [{ id: 3, from: 2, to: 0 }]);
});

test('a new game: two tiles of stage 1; a slide that moves nothing changes nothing; a slide grows one new tile', () => {
  for (const tier of TIER_IDS) {
    const st = newGame(tier, 7);
    assert.equal(st.cells.filter(Boolean).length, 2);
    assert.ok(st.cells.filter(Boolean).every((c) => c.s === 1));
    assert.deepEqual(S(newGame(tier, 7).cells), S(st.cells), 'the same seed, the same board');
    const d = movesNow(st)[0];
    const r = move(st, d);
    assert.ok(r.moved && r.at >= 0 && r.st.slides === 1);
    const before = r.st.cells.filter(Boolean).length;
    assert.equal(before, 3 - r.merges.length);
    const still = DIRS.find((x) => !movesNow(r.st).includes(x));
    if (still) assert.equal(move(r.st, still).st, r.st);
  }
});

test('taking a slide back and doing it again grows the same tile (the random source is in the state)', () => {
  const st = newGame('a6', 99);
  const d = movesNow(st)[0];
  assert.deepEqual(S(move(st, d).st.cells), S(move(st, d).st.cells));
});

test('the goal ends the round, with no new tile after it', () => {
  const st = Object.freeze({ ...newGame('a3', 1), cells: Object.freeze(C([3, 3, 0, 0, 0, 0, 0, 0, 0])) });
  const r = move(st, 'left');
  assert.ok(r.st.done);
  assert.equal(r.at, -1);
  assert.deepEqual(S(r.st.cells), [4, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(move(r.st, 'right').moved, false, 'nothing slides after the goal');
  assert.equal(stuck(r.st), false);
});

test('the new tile goes where a slide stays possible, and for 3-5 on the last square it takes a neighbour’s stage', () => {
  // 3-5: one square left, a 1 there would leave no slide: it gets the lowest neighbour's stage
  const cells = C([1, 2, 1, 2, 1, 2, 3, 2, 0]);
  const sp = spawn(cells, 3, 'a3', 5, 50);
  assert.equal(sp.at, 8);
  assert.equal(sp.cells[8].s, 2);
  assert.ok(canMoveCells(sp.cells, 3));
  // from 6 the same board can be full: the tile is a stage-1 tile and the board is stuck (Stap terug then)
  const four = C([1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 0]);
  const sp6 = spawn(four, 4, 'a6', 3, 50);
  assert.equal(sp6.at, 15);
  // two empty squares: the tile goes where a slide stays possible
  for (let r = 1; r < 200; r++) {
    const two = spawn(C([1, 2, 1, 2, 1, 2, 3, 0, 0]), 3, 'a3', r, 50);
    assert.ok(canMoveCells(two.cells, 3));
  }
});

test('stars: 3-5 always three; from 6 the steps taken back count', () => {
  assert.deepEqual([starsFor('a3', 0), starsFor('a3', 20)], [3, 3]);
  assert.deepEqual([starsFor('a6', 0), starsFor('a6', 1), starsFor('a6', 3), starsFor('a8', 4)], [3, 2, 2, 1]);
});

test('the helper always names a slide that moves something', () => {
  let st = newGame('a6', 5);
  for (let k = 0; k < 30 && !st.done; k++) {
    const d = hint(st);
    assert.ok(movesNow(st).includes(d));
    st = move(st, d).st;
  }
});

test('the art: each stage its own colour, the 3-5 shapes grow, no beige-and-orange numbered look', () => {
  const fills = STAGE.slice(1).map((c) => c.fill);
  assert.equal(new Set(fills).size, fills.length, 'every stage its own fill');
  for (const c of STAGE.slice(1)) {
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.fill.slice(k, k + 2), 16));
    assert.ok(!(r > 230 && g > 200 && b < 190 && r - b > 50 && g - b > 30 && r - g < 40 && c.fill !== '#fff0b0'), `${c.fill}: no beige tile`);
  }
  const shapes = [1, 2, 3, 4].map((s) => tileSvgOf(s, true).replace(/<circle cx="\d+" cy="\d+" r="[79]" fill="#28245c"\/>/g, ''));
  assert.equal(new Set(shapes).size, 4, 'the four 3-5 stages differ in shape');
  for (const s of [1, 2, 3, 4]) assert.equal((tileSvgOf(s, true).match(/r="[79]" fill="#28245c"/g) || []).length, 2 ** (s - 1), `stage ${s}: its dots`);
  assert.match(tileSvgOf(7, false), />64</);
  assert.match(tileSvgOf(9, false), />256</);
  for (const svg of [tileSvg(), ageArt('a3'), ageArt('a6'), ageArt('a8'), howSvg(true), howSvg(false)]) {
    assert.doesNotMatch(svg, /\bid=|url\(#|<use|style=/);
    assert.match(svg, /aria-hidden="true"/);
  }
  const all = readFileSync(new URL('../web/games/groei/', import.meta.url).pathname + 'strings.js', 'utf8') + readFileSync(new URL('../web/games/groei/art.js', import.meta.url), 'utf8');
  assert.doesNotMatch(all, /2048/, 'no franchise name');
});

test('the strings: never "fout", "verloren", "game over" or a lost word', () => {
  const T = allStrings();
  for (const lang of ['nl', 'en', 'de', 'fr', 'es']) {
    for (const [k, v] of Object.entries(T[lang])) {
      if (!k.startsWith('groei.') && k !== 'games.groei') continue;
      assert.doesNotMatch(v, /\b(fout|verloren|verlies|wrong|lost|lose|game over|falsch|verloren|perdu|perdido|faute|error)\b/i, `${lang} ${k}`);
    }
  }
});

test('Vrij spelen: 4 by 4 with numbers, no goal, never done, free; colours and numerals past 512 (Mark, 19 Dec 2026)', () => {
  assert.equal(FREE_ID, 'vrij');
  assert.ok(!TIER_IDS.includes(FREE_ID), 'not an age');
  assert.deepEqual([TIERS.vrij.size, TIERS.vrij.goal, TIERS.vrij.pips, TIERS.vrij.gentle, TIERS.vrij.endless], [4, Infinity, false, false, true]);
  // the last empty square, where a new tile would leave no slide: nothing grows, the square stays empty (no present)
  const check = [1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 3, 0].map((v, i) => (v ? { id: i + 1, s: v } : null));
  const sp = spawn(check, 4, FREE_ID, 12345, 99);
  assert.equal(sp.at, -1);
  assert.equal(sp.cells, check);
  assert.ok(canMoveCells(sp.cells, 4));
  const roomy = spawn([...check.slice(0, 14), null, null], 4, FREE_ID, 12345, 99);
  assert.ok(roomy.at >= 0 && roomy.cells[roomy.at].s <= 2, 'with room, a small tile grows as before');
  assert.equal(meta.isLocked({ age: FREE_ID }, false), false, 'free, like Elastiekjesbord\'s Vrij spelen');
  // a board with big tiles: a slide that makes 1024 does not end it, and a new tile still grows
  let st = newGame(FREE_ID, 7);
  const cells = Object.freeze([10, 10, 0, 0, 1, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0].map((v, i) => (v ? { id: 100 + i, s: v } : null)));
  st = Object.freeze({ ...st, cells, nextId: 200 });
  const r = move(st, 'left');
  assert.ok(r.moved && !r.st.done && r.at >= 0);
  assert.equal(best(r.st), 11);
  assert.match(tileSvgOf(11, false), />1024</);
  assert.match(tileSvgOf(15, false), />16384</);
  assert.match(tileSvgOf(18, false), />131072<.*/);
  for (let s2 = 14; s2 <= 34; s2++) {
    const digits = String(2 ** (s2 - 1)).length;
    const size = Number(tileSvgOf(s2, false).match(/font-size="(\d+)"/)[1]);
    assert.ok(digits * size * 0.62 <= 90, `stage ${s2}: ${digits} digits at ${size} fit the tile`);
  }
  for (const s2 of [11, 12, 13, 14, 15, 16, 20]) assert.ok(tileSvgOf(s2, false).includes('fill="#'), `stage ${s2} has a colour`);
  for (let s2 = 2; s2 <= 20; s2++) assert.notEqual(tileSvgOf(s2, false).match(/fill="(#[0-9a-f]{6})"/)[1], tileSvgOf(s2 - 1, false).match(/fill="(#[0-9a-f]{6})"/)[1], `stage ${s2} differs from the one before`);
  const art = ageArt(FREE_ID);
  assert.doesNotMatch(art, /\bid=|url\(#|<use|style=/);
  const T = allStrings();
  for (const lang of ['nl', 'en', 'de', 'fr', 'es']) for (const k of ['groei.freeHead', 'groei.age.vrij', 'groei.sub.vrij', 'groei.best', 'groei.bestNum', 'groei.how.vrij']) assert.ok(T[lang][k], `${lang} ${k}`);
});

test('the free part is ages 3-5; a transfer keeps the boards per age', () => {
  assert.equal(meta.group, 'puzzles');
  assert.equal(meta.isLocked({ age: 'a3' }, false), false);
  assert.equal(meta.isLocked({ age: 'a6' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, true), false);
  const out = sanitizePayload(JSON.parse('{"games":{"groei":{"random":{"a3":2,"a8":"x"},"howSeen":{"a3":true},"lastAge":"a6"}}}'));
  assert.deepEqual(out.games.groei.random, { a3: 2 });
  assert.deepEqual(out.games.groei.howSeen, { a3: true });
  assert.equal(out.games.groei.lastAge, 'a6');
});
