// Tafels › Tafelbord (Times board): the board game with the tables (web/games/tafels/bord.js, bord-ui.js).
// The rules: the board holds every product once, a turn moves one marker and takes the product's square, a row
// of three (small board) or four (big board) wins, a full board is a draw, and a player is never stuck (any free
// square when no move of one marker reaches one). Bol is gentle: a child who thinks a little wins most games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../web/games/tafels/bord.js';
import { FREE_TABLES } from '../web/games/tafels/rules.js';
import { boardArt, signSvg, arrowSvg } from '../web/games/tafels/art.js';
import { backAction } from '../web/js/back.js';

const read = (f) => readFileSync(new URL(`../web/games/tafels/${f}`, import.meta.url), 'utf8');

test('the boards: the small one only the free tables (3 × 3), the big one every product of 1-10 once (6 × 7)', () => {
  assert.deepEqual([...B.BOARDS.klein.factors], [...FREE_TABLES]);
  assert.equal(B.BOARDS.klein.free, true);
  assert.equal(B.BOARDS.groot.free, false);
  const k = B.cellsOf('klein');
  assert.deepEqual(k.cells, [1, 2, 4, 5, 10, 20, 25, 50, 100]);
  assert.equal(k.cols * k.rows, k.cells.length);
  const g = B.cellsOf('groot');
  assert.equal(g.cells.length, 42);
  assert.equal(g.cols * g.rows, 42);
  assert.deepEqual(g.cells, [...g.cells].sort((a, b) => a - b), 'from small to big');
  for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) assert.ok(g.cells.includes(a * b), `${a} × ${b}`);
  assert.equal(new Set(g.cells).size, g.cells.length, 'each product once');
});

test('lines: three in a row on the small board (8 lines), four on the big one, across, down and slanting', () => {
  assert.equal(B.linesOf(3, 3, 3).length, 8);
  const big = B.linesOf(7, 6, 4);
  // across 7 × 3, down 4 × 6, two slants 4 × 3 each
  assert.equal(big.length, 21 + 24 + 12 + 12);
  for (const l of big) assert.equal(new Set(l).size, 4);
});

test('a move: one marker to another factor takes the product; a taken square or the same factor is no move', () => {
  let g = B.newGame('groot', 1);
  g = { ...g, markers: [3, 4] };
  const after = B.play(g, 0, 6);
  assert.ok(after);
  assert.deepEqual(after.markers, [6, 4]);
  assert.equal(after.owner[B.indexOf(after, 24)], 0);
  assert.equal(after.turn, 1);
  assert.equal(B.play(g, 0, 3), null, 'the marker must move');
  assert.equal(B.play(g, 0, 11), null, 'only factors of the board');
  // Bol may not take 24 again: 6 × 4 (moving the second marker back to 4 from 4 is no move; 3 × 8 is 24 as well)
  const bol = { ...after, markers: [3, 4] };
  assert.equal(B.play(bol, 1, 8), null, '3 × 8 = 24 is taken');
  assert.equal(B.play(B.newGame('klein', 3), 0, 7), null);
});

test('a row wins, a full board without a row is a draw', () => {
  // Blokje has 1 and 2 of the top row (1, 2, 4); the markers 4 and 10: moving the second to 1 makes 4 × 1 = 4
  const g = { ...B.newGame('klein', 2), owner: [0, 0, null, 1, 1, null, null, null, null], markers: [4, 10], turn: 0 };
  const w = B.play(g, 1, 1);
  assert.ok(w, 'a move');
  assert.equal(w.winner, 0);
  assert.deepEqual(w.won, [0, 1, 2]);
  assert.deepEqual(B.movesOf(w), [], 'no moves after the end');
  // the last square without a row: a draw
  const full = { ...B.newGame('klein', 4), owner: [0, 1, 0, 0, 1, 1, 1, 0, null], markers: [10, 1], turn: 0 };
  const end = B.play(full, 1, 10); // 10 × 10 = 100
  assert.ok(end);
  assert.equal(end.winner, 'draw');
});

test('never stuck: when no move of one marker reaches a free square, any free square may be taken', () => {
  // markers 5 and 5 on the small board, every square one marker reaches taken: 5, 10, 25 (5×1, 5×2, 5×10) etc.
  const g0 = B.newGame('klein', 5);
  const owner = g0.cells.map((n) => ([5, 10, 50, 25].includes(n) ? 1 : null));
  const g = { ...g0, owner, markers: [5, 5], turn: 0 };
  assert.equal(B.movesOf(g).length, 0);
  assert.equal(B.stuck(g), true);
  const i = g.cells.indexOf(4);
  const after = B.takeFree(g, i);
  assert.ok(after);
  assert.equal(after.owner[i], 0);
  assert.equal(after.markers[0] * after.markers[1], 4, 'the markers jump to two factors of it');
  assert.equal(B.takeFree(g, g.cells.indexOf(5)), null, 'not a taken square');
  assert.equal(B.takeFree(B.newGame('klein', 6), 0), null, 'only when stuck');
});

/** One whole game: player 0 by `child`, player 1 by Bol (or a second child). */
function playOut(board, seed, child) {
  let g = B.newGame(board, seed);
  const r = B.rng(seed * 31 + 7);
  for (let n = 0; n < 200 && g.winner === null; n++) {
    const mv = g.turn === 0 ? child(g, r) : B.computerMove(g, r);
    const next = B.apply(g, mv);
    assert.ok(next, `${board} seed ${seed}: a move that is no move ${JSON.stringify(mv)}`);
    g = next;
  }
  assert.notEqual(g.winner, null, `${board} seed ${seed}: the game ends`);
  return g;
}

const randomChild = (g, r) => {
  if (B.stuck(g)) {
    const free = g.owner.map((o, i) => (o === null ? i : -1)).filter((i) => i >= 0);
    return { free: free[Math.floor(r() * free.length)] };
  }
  const m = B.movesOf(g);
  const x = m[Math.floor(r() * m.length)];
  return { marker: x.marker, factor: x.factor };
};

test('Bol is gentle: a child who thinks a little wins most games, and Bol still plays to win', () => {
  const N = 300;
  for (const board of ['klein', 'groot']) {
    const w = { 0: 0, 1: 0, draw: 0 };
    for (let s = 1; s <= N; s++) w[playOut(board, s, B.sensibleMove).winner]++;
    // a sensible child: the small board 65%+ won and 90%+ won or drawn, the big board 85%+ won
    if (board === 'klein') {
      assert.ok(w[0] >= N * 0.65, `klein: the child wins ${w[0]}/${N}`);
      assert.ok(w[0] + w.draw >= N * 0.9, `klein: the child wins or draws ${w[0] + w.draw}/${N}`);
    } else assert.ok(w[0] >= N * 0.85, `groot: the child wins ${w[0]}/${N}`);
    // against a child who taps any move Bol wins now and then: it is a game, not a gift
    const v = { 0: 0, 1: 0, draw: 0 };
    for (let s = 1; s <= N; s++) v[playOut(board, s, randomChild).winner]++;
    assert.ok(v[1] >= N * 0.1, `${board}: Bol wins ${v[1]}/${N} against random taps`);
  }
});

test('Bol uses only what a child sees: the board and the markers (no seed, no peeking ahead in the game)', () => {
  const src = read('bord.js');
  const fn = src.slice(src.indexOf('export function computerMove'), src.indexOf('function pickOne'));
  assert.doesNotMatch(fn, /seed|sensibleMove/);
});

test('the pictures: no ids, url(#), <use>, styles or text', () => {
  for (const svg of [boardArt(3, 3, 'bol'), boardArt(6, 7, 'samen'), signSvg('blokje'), signSvg('bol'), arrowSvg()]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text/);
    assert.match(svg, /aria-hidden="true"/);
  }
  assert.match(signSvg('blokje'), /<rect/, 'Blokje a square');
  assert.match(signSvg('bol'), /<circle/, 'Bol a circle');
});

test('the screen: real buttons, the back button goes to the Tafels menu, the game is kept', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  for (const id of ['screen-tafels-bord', 'tafels-bord-back', 'tb-board', 'tb-strip-0', 'tb-strip-1', 'tb-status']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /id="tb-status"[^>]*aria-live="polite"/);
  assert.equal(backAction({ screen: 'tafels-bord' }), 'tafels-bord-menu');
  assert.equal(backAction({ screen: 'tafels-bord', overlay: 'card' }), 'tafels-bord-menu');
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /action === 'tafels-bord-menu'\) games\.tafels\.leaveBord\(\)/);
  const ui = read('bord-ui.js');
  assert.match(ui, /b\.type = 'button'/);
  assert.match(ui, /aria-disabled/, 'a square tried rests, it is not red');
  assert.doesNotMatch(ui, /innerHTML = [^;]*\$\{t\(/, 'words go in as text, never as HTML');
});
