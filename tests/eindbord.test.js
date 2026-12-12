// Eindbord: the final board stays in sight (release flag eindbord; a parent's tip Mark forwarded on 10 Dec
// 2026: "Als de computer je schaakmat heeft gezet, zie je (in ieder geval mobiel) het speelveld niet meer door
// het menu dat meteen in beeld komt!"). Schaken, Dammen, Tijgers en geitjes and Vier op een rij: with the flag
// on no end card by a timer; the side panel's end line and Verder (#<game>-end), the card on Verder with
// "Bekijk het bord"; with it off the card after a moment, as before. js/endboard.js, the four games' wiring,
// the page and the words; and the position the smoke test uses for the computer's mate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE, useFlags } from '../web/js/release.js';
import { EINDBORD, endBoardOn, endButton, boardButton, endLine } from '../web/js/endboard.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/schaak/strings.js';
import '../web/games/dammen/strings.js';
import '../web/games/baghchal/strings.js';
import '../web/games/vier/strings.js';
import { newGame, legalMoves, play, squareName } from '../web/games/schaak/rules.js';
import { chooseMove, mulberry32 } from '../web/games/schaak/ai.js';

const WEB = new URL('../web/', import.meta.url);
const read = (path) => readFileSync(new URL(path, WEB), 'utf8');
const GAMES = [
  { id: 'schaak', file: 'games/schaak/schaak.js', over: 'g.over' },
  { id: 'dammen', file: 'games/dammen/dammen.js', over: 'g.over' },
  { id: 'baghchal', file: 'games/baghchal/baghchal.js', over: 'g.over' },
  { id: 'vier', file: 'games/vier/vier.js', over: 'game.over' },
  { id: 'kamertje', file: 'games/kamertje/kamertje.js', over: 'game.over' }, // the same end since its first version
];

test('the flag: test (on the acceptance site), true or false after Mark\'s word', () => {
  assert.equal(EINDBORD, 'eindbord');
  assert.ok([true, false, 'test'].includes(RELEASE.eindbord));
});

test('endboard.js: Verder shows only while a game is over and the flag is on, and opens the card', () => {
  const fake = () => {
    const b = { hidden: true, handlers: [], addEventListener: (type, fn) => b.handlers.push([type, fn]) };
    return b;
  };
  let opened = 0;
  let tapped = 0;
  try {
    useFlags({ eindbord: true });
    assert.ok(endBoardOn());
    const btn = fake();
    const sync = endButton(btn, { tap: () => tapped++, open: () => opened++ });
    assert.equal(sync(null), false, 'not over: nothing changes');
    assert.equal(btn.hidden, true);
    assert.equal(sync({ winner: 2 }), true, 'over: shown, the caller refits');
    assert.equal(btn.hidden, false);
    assert.equal(sync({ winner: 2 }), false, 'no change, no refit');
    const [[type, click]] = btn.handlers;
    assert.equal(type, 'click');
    click();
    assert.equal(opened, 1);
    assert.equal(tapped, 1);
    assert.equal(sync(null), true, 'a take-back or a new game: hidden again');
    assert.equal(btn.hidden, true);
    click();
    assert.equal(opened, 1, 'a hidden button opens nothing');
    useFlags({ eindbord: false });
    const off = fake();
    const syncOff = endButton(off, { tap() {}, open() {} });
    assert.equal(syncOff({ winner: 1 }), false, 'flag off: never shown');
    assert.equal(off.hidden, true);
    useFlags({ eindbord: 'test' });
    assert.ok(!endBoardOn(), "'test' is off unless resolved for a test build");
  } finally {
    useFlags(null);
  }
  const t = (k) => `<${k}>`;
  const back = () => {};
  assert.deepEqual(boardButton(t, back), ['<end.board>', 'big secondary', back]);
});

test('every board game: no card by a timer with the flag, Verder in the panel, the card with Bekijk het bord', () => {
  for (const g of GAMES) {
    const src = read(g.file);
    assert.match(src, /import \{ endBoardOn, endButton, boardButton, endLine \} from '\.\.\/\.\.\/js\/endboard\.js';/, g.id);
    // finish(): with the flag the function returns before the end card's timer
    const fin = src.slice(src.indexOf('function finish('), src.indexOf('function showEndCard('));
    const early = fin.indexOf('if (endBoardOn()) {');
    assert.ok(early > 0 && early < fin.indexOf('cardTimer = setTimeout('), `${g.id}: the flag stops the card's timer`);
    assert.match(fin.slice(early, fin.indexOf('cardTimer = setTimeout(')), new RegExp(`\\$\\('#${g.id}-end'\\)\\.focus\\(\\{ preventScroll: true \\}\\);\\s*return;`), `${g.id}: focus on Verder`);
    // the end line and the button follow the game in hand
    assert.match(src, new RegExp(`const atEnd = !!${g.over.replace('.', '\\.')} && endBoardOn\\(\\);`), `${g.id}: the end line`);
    assert.match(src, /if \(atEnd\) text = endLine\(t, /, `${g.id}: "... Bekijk hoe het afliep."`);
    assert.match(src, new RegExp(`if \\(syncEnd\\(${g.over.replace('.', '\\.')}\\) \\|\\| \\(atEnd && text !== was\\)\\) fitBoard\\(\\);`), `${g.id}: the board fits the panel again`);
    assert.match(src, new RegExp(`const syncEnd = endButton\\(\\$\\('#${g.id}-end'\\)`), `${g.id}: Verder wired`);
    // the end card has the way back to the board, only with the flag
    const card = src.slice(src.indexOf('function showEndCard('), src.indexOf('shell.showOverlay({ art, title, text, buttons });', src.indexOf('function showEndCard(')));
    assert.match(card, /if \(endBoardOn\(\)\) buttons\.push\(boardButton\(t, \(\) => \(shell\.hideOverlay\(\), /, `${g.id}: Bekijk het bord`);
    // keep playing a finished game (schaak, baghchal): the final board, not the card, with the flag
    if (/the game ended while the child was on the menu/.test(src)) assert.match(src, /if \(!endBoardOn\(\)\) showEndCard\(\);/, `${g.id}: resume`);
  }
});

test('the page: one hidden Verder in each side panel, under the end line, never over the board', () => {
  const html = read('index.html');
  for (const g of GAMES) {
    const re = new RegExp(`<p id="${g.id}-status" class="vier-status" aria-live="polite"></p>\\s*<button id="${g.id}-end" class="btn primary vier-end" type="button" aria-describedby="${g.id}-status" hidden><span data-i18n="end\\.open">Verder</span></button>`);
    assert.match(html, re, g.id);
    const side = html.slice(html.lastIndexOf('<div class="vier-side', html.indexOf(`id="${g.id}-end"`)), html.indexOf(`id="${g.id}-end"`));
    assert.ok(!side.includes(`id="${g.id}-board"`), `${g.id}: in the side panel, not in the board`);
  }
  const css = read('games/vier/vier.css');
  assert.match(css, /\.vier-end \{ min-height: 48px;/);
  assert.match(css, /\.vier-end\[hidden\] \{ display: none; \}/);
  assert.match(read('games/schaak/schaak.css'), /\.schaak-board\.endboard \.ssq\.last \{ box-shadow:/, 'the mating move ringed');
  assert.match(read('games/schaak/schaak.css'), /\.schaak-board\.endboard \.ssq\.check \{ box-shadow:/, 'the king that is mate ringed');
  assert.ok(read('sw.js').includes("'js/endboard.js',"), 'endboard.js in the worker');
});

test('the words in NL, EN and DE, du never Sie', () => {
  const s = allStrings();
  assert.equal(s.nl['end.look'], 'Bekijk hoe het afliep.');
  assert.equal(s.nl['end.open'], 'Verder');
  assert.equal(s.nl['end.board'], 'Bekijk het bord');
  for (const l of ['nl', 'en', 'de']) for (const k of ['end.look', 'end.open', 'end.board']) assert.ok(s[l][k], `${l} ${k}`);
  for (const k of ['end.look', 'end.open', 'end.board']) assert.doesNotMatch(s.de[k], /\b(Sie|Ihnen|Ihr)\b/);
  const tt = (l) => (k) => s[l][k];
  assert.equal(endLine(tt('nl'), s.nl['schaak.mate']), 'Schaakmat! Bekijk hoe het afliep.');
  // every end title reads as a sentence before the line, also the computer's win without a full stop
  for (const l of ['nl', 'en', 'de']) {
    for (const k of ['schaak.mate', 'schaak.draw', 'dam.cpuWins', 'dam.draw', 'dam.youWin', 'bagh.cpuWins', 'bagh.draw', 'bagh.youWin', 'bagh.goatsWin', 'bagh.tigersWin', 'vier.cpuWins', 'vier.draw', 'vier.youWin']) {
      assert.ok(s[l][k], `${l} ${k}`);
      assert.match(endLine(tt(l), s[l][k]), /[.!?…] \S/u, `${l} ${k}: ${endLine(tt(l), s[l][k])}`);
    }
  }
  assert.equal(endLine(tt('nl'), s.nl['vier.cpuWins']), `${s.nl['vier.cpuWins']}. Bekijk hoe het afliep.`);
});

test('the smoke test\'s position: after b2-b3 the easy computer always gives mate (200 seeds)', () => {
  const g0 = newGame('7k/5P2/6PP/8/8/8/PPp5/K7 w - - 0 1');
  const kid = legalMoves(g0.pos).find((m) => squareName(m.from) === 'b2' && squareName(m.to) === 'b3');
  assert.ok(kid);
  const g1 = play(g0, kid);
  assert.ok(!g1.over);
  for (let seed = 1; seed <= 200; seed++) {
    const m = chooseMove(g1.pos, 1, mulberry32(seed));
    assert.equal(`${squareName(m.from)}${squareName(m.to)}`, 'c2c1', `seed ${seed}`);
    assert.deepEqual(play(g1, m).over, { winner: 2, reason: 'mate' }, `seed ${seed}`);
  }
});
