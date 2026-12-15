// Tafels › Blikjes spuiten (web/games/tafels/blik.js, blik-ui.js; Mark's mail of 15 Dec 2026): the rules of a round, the
// kind line after a can that is not the answer, the pictures, the screen and the way back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../web/games/tafels/blik.js';
import { hashSeed, FREE_TABLES } from '../web/games/tafels/rules.js';
import { canSvg, squirterSvg, fenceSvg, splashSvg, blikMenuArt } from '../web/games/tafels/art.js';
import { t, setLang } from '../web/js/i18n.js';
import '../web/games/tafels/strings.js';
import { backAction } from '../web/js/back.js';
import { PLAY_LINES } from '../web/js/voorlezen.js';

const read = (f) => readFileSync(new URL(`../web/games/tafels/${f}`, import.meta.url), 'utf8');

test('a round: ten sums from the chosen tables, four cans each, one of them the answer', () => {
  const s = B.newBlik({ tables: [2, 5, 10], seed: hashSeed('blik') });
  assert.equal(s.qs.length, B.ROUND_LEN);
  assert.equal(B.CANS, 4);
  for (const q of s.qs) {
    assert.equal(q.options.length, B.CANS);
    assert.equal(new Set(q.options).size, B.CANS);
    assert.equal(q.options.filter((n) => n === q.answer).length, 1);
    assert.ok([q.a, q.b].some((n) => [2, 5, 10].includes(n)));
  }
});

test('the cans of a sum each have their own look (colour and pattern), and the looks move on', () => {
  for (let i = 0; i < 12; i++) assert.equal(new Set(B.looksOf(i)).size, B.LOOKS.length);
  assert.notDeepEqual(B.looksOf(0), B.looksOf(1));
  const svgs = B.LOOKS.map(canSvg);
  assert.equal(new Set(svgs).size, B.LOOKS.length);
  // the pattern differs by shape too: stripes are paths, dots and rings circles (filled or not), the zigzag a polyline path
  assert.match(canSvg('stip'), /<circle[^>]*fill="#ffffff"/);
  assert.match(canSvg('ring'), /<circle[^>]*fill="none"/);
});

test('a can that is not the answer rests, the answer glows at once, and a resting can does nothing', () => {
  const s = B.newBlik({ tables: [3], seed: 5 });
  const q = B.sumOf(s);
  const other = q.options.find((n) => n !== q.answer);
  assert.equal(B.glowing(s), false);
  assert.equal(B.squirt(s, other), 'miss');
  assert.deepEqual(s.tried, [other]);
  assert.equal(B.glowing(s), true, 'the right can glows after the first miss');
  assert.equal(B.squirt(s, other), 'none', 'a resting can is not squirted again');
  assert.equal(B.squirt(s, 999), 'none', 'no such can');
  assert.equal(B.squirt(s, q.answer), 'hit');
  assert.equal(B.glowing(s), false);
  assert.equal(B.squirt(s, q.answer), 'none', 'between sums nothing happens');
});

test('a round goes on sum by sum to its end, and is never stuck', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const s = B.newBlik({ tables: FREE_TABLES, seed });
    let sums = 0;
    for (;;) {
      const q = B.sumOf(s);
      // the worst child: every other can first, in order; the answer is still there after all of them
      for (const n of q.options) if (n !== q.answer) assert.equal(B.squirt(s, n), 'miss');
      assert.equal(B.squirt(s, q.answer), 'hit');
      sums += 1;
      if (!B.nextSum(s)) break;
      assert.equal(s.misses, 0);
      assert.deepEqual(s.tried, []);
    }
    assert.equal(sums, B.ROUND_LEN);
    assert.equal(s.done, true);
    assert.equal(B.squirt(s, B.sumOf(s).answer), 'none');
    assert.equal(B.nextSum(s), false);
  }
});

test('the kind line after a miss tells the sum and its answer, in Dutch, English and German (du)', () => {
  const vars = { a: 3, b: 4, n: 12 };
  setLang('nl');
  assert.equal(t('tafels.blik.miss', { ...vars, x: t('tafels.times') }), 'Nee, dat is niet het goede antwoord. 3 × 4 is 12.');
  setLang('en');
  assert.equal(t('tafels.blik.miss', { ...vars, x: t('tafels.times') }), 'No, that is not the right answer. 3 × 4 is 12.');
  setLang('de');
  assert.equal(t('tafels.blik.miss', { ...vars, x: t('tafels.times') }), 'Nein, das ist nicht das richtige Ergebnis. 3 · 4 ist 12.');
  assert.match(t('tafels.blik.how'), /\bdu\b/);
  for (const lang of ['nl', 'en', 'de']) {
    setLang(lang);
    for (const k of ['head', 'line', 'card', 'cardSub', 'continue', 'howTitle', 'how', 'ask', 'hit', 'miss', 'cans', 'can', 'winTitle', 'winText', 'again']) {
      const v = t(`tafels.blik.${k}`, { ...vars, x: t('tafels.times') });
      assert.notEqual(v, `tafels.blik.${k}`, `${lang} ${k}`);
      assert.doesNotMatch(v, /[{}]|undefined/, `${lang} ${k}`);
      assert.doesNotMatch(v.toLowerCase(), /\bfout|\bwrong\b|\bfalsch\b|leben|lives|levens|punten|points|punkte|\bsnel|\bschnell|\bfast\b/, `${lang} ${k}: no lives, score or speed`);
    }
  }
  setLang('nl');
});

test('the pictures: no ids, url(#), <use>, styles or text, hidden from screen readers; a toy, not a gun', () => {
  for (const svg of [...B.LOOKS.map(canSvg), squirterSvg(), fenceSvg(), splashSvg(), blikMenuArt()]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|<text/);
    assert.match(svg, /aria-hidden="true"/);
  }
  assert.match(squirterSvg(), /<circle[^>]*#dff3ff/, 'the squirter has its see-through water tank');
});

test('the screen: its elements, the way back to the Tafels menu, its line for Voorlezen', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  for (const id of ['screen-tafels-blik', 'tafels-blik-back', 'tk-sum', 'tk-cans', 'tk-squirter', 'tk-jet', 'tk-status', 'tk-dots']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /id="tk-status"[^>]*aria-live="polite"/);
  assert.match(html, /id="tk-jet"[^>]*aria-hidden="true"/);
  assert.equal(backAction({ screen: 'tafels-blik' }), 'tafels-blik-menu');
  assert.equal(backAction({ screen: 'tafels-blik', overlay: 'card' }), 'tafels-blik-menu');
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /action === 'tafels-blik-menu'\) games\.tafels\.leaveBlik\(\)/);
  assert.match(main, /if \(gameId === 'tafels'\) shell\.say = /, 'only Tafels reads a line by itself');
  assert.deepEqual(PLAY_LINES['tafels-blik'], ['#tk-status']);
  const ui = read('blik-ui.js');
  assert.match(ui, /b\.type = 'button'/);
  assert.match(ui, /aria-disabled/, 'a can tried rests, it is not red');
  assert.match(ui, /shell\.say\?\.\(t\('tafels\.blik\.miss', \{ \.\.\.vars, x: t\('tafels\.timesWord'\) \}\), SCREEN\)/, 'the kind line is read aloud with Voorlezen on, the sign as a word');
  assert.match(ui, /shell\.say\?\.\('', SCREEN\)/, 'a hit stops the kind line');
  assert.doesNotMatch(ui, /innerHTML = [^;]*\$\{t\(/, 'words go in as text, never as HTML');
  assert.doesNotMatch(ui, /saveGameOption\(meta\.id, '(?!howSeen)/, 'nothing saved but the how-to card');
  assert.doesNotMatch(ui, /recordStars|stars/, 'no score');
});
