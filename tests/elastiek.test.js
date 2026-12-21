// Elastiekjesbord (Rubber Band Board): the rules (rules.js), the free part (meta.js), the save and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { corners, canon, toOrigin, sameShape, turnedShape, check, touchPin, dropLast, sameBoard, newBoard, openBand, removeBand, recolour, bandAt, bandWithPin, starsFor, helpAfter, nextHint, placements, mirror, COLOURS, FREE, TIERS } from '../web/games/elastiek/rules.js';
import { ROUNDS } from '../web/games/elastiek/rounds.js';
import { BAND } from '../web/games/elastiek/art.js';
import { meta } from '../web/games/elastiek/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/elastiek/strings.js';

const lay = (pins) => {
  let b = newBoard();
  for (const p of [...pins, pins[0]]) b = touchPin(b, p).board;
  return b;
};

test('corners: a pin on a straight side is no corner, nor a pin twice in a row', () => {
  assert.deepEqual(corners([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2], [0, 1]]), [[0, 0], [2, 0], [2, 2], [0, 2]]);
  assert.deepEqual(corners([[0, 0], [0, 0], [2, 0], [0, 2]]), [[0, 0], [2, 0], [0, 2]]);
  assert.deepEqual(corners([[0, 0], [1, 1], [2, 2]]).length < 3, true, 'a flat band has no corners to speak of');
  assert.equal(corners([[0, 0], [4, 0], [2, 0], [0, 2]]).length, 4, 'a band folded back on itself keeps its tip (review of PR #487)');
  assert.deepEqual(check([[0, 0], [4, 0], [2, 0], [0, 2]], ROUNDS.t1[1]), { ok: false, why: 'more' }, 'a spike is no triangle');
  assert.equal(canon(toOrigin([[2, 2], [3, 2], [3, 3], [2, 3]])), canon([[0, 1], [0, 0], [1, 0], [1, 1]]), 'any start, either way round, anywhere');
});

test('the same shape: moved anywhere, started at any corner, either way round; turned or flipped is another', () => {
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  assert.ok(sameShape([[3, 3], [3, 4], [4, 4], [4, 3]], sq));
  assert.ok(!sameShape([[3, 3], [3, 4], [4, 4], [4, 3]], sq, { move: false }));
  assert.ok(sameShape([[0, 0], [2, 0], [2, 1], [0, 1]], [[1, 1], [2, 1], [3, 1], [3, 2], [1, 2]]), 'a pin on a side changes nothing');
  const tri = [[0, 0], [2, 0], [0, 2]];
  assert.ok(!sameShape([[0, 0], [0, 2], [2, 2]], tri), 'turned');
  assert.ok(turnedShape([[0, 0], [0, 2], [2, 2]], tri));
  assert.ok(!sameShape([[0, 0], [1, 0], [0, 1]], tri), 'smaller');
});

test('the check: kind reasons, never wrong', () => {
  const r = ROUNDS.t1[1]; // the triangle with a square corner
  assert.deepEqual(check([[2, 2], [4, 2], [2, 4]], r), { ok: true });
  assert.deepEqual(check([[0, 0], [2, 0], [2, 2], [0, 2]], r), { ok: false, why: 'more' });
  assert.deepEqual(check([[0, 0], [2, 2], [0, 2]], r), { ok: false, why: 'turned' });
  assert.deepEqual(check([[0, 0], [1, 0], [0, 1]], r), { ok: false, why: 'corner' });
  assert.deepEqual(check([[0, 0], [2, 0], [2, 2], [0, 2]], ROUNDS.t2[0]), { ok: false, why: 'fewer' });
  const m = ROUNDS.t3[1]; // a mirror round: a triangle
  assert.deepEqual(check(mirror(m.given, m.axis), m), { ok: true });
  assert.deepEqual(check(m.given, m), { ok: false, why: 'mirror' }, 'the grey half copied');
  assert.deepEqual(check(mirror(m.given, m.axis).map(([x, y]) => [x - 1, y]), m), { ok: false, why: 'place' }, 'the mirror image one pin off');
});

test('stretching a band: start, hook pins, close on the first pin with three or more', () => {
  let r = touchPin(newBoard(), [0, 0], 'blue');
  assert.equal(r.event, 'start');
  assert.equal(r.board.bands[0].colour, 'blue');
  let b = r.board;
  assert.equal(touchPin(b, [0, 0]).event, 'same');
  b = touchPin(b, [2, 0]).board;
  r = touchPin(b, [0, 0]);
  assert.equal(r.event, 'back', 'two pins: back on the first takes the last off, never closes');
  assert.deepEqual(openBand(r.board).pins, [[0, 0]]);
  assert.deepEqual(openBand(b).pins, [[0, 0], [2, 0]], 'the board before is never changed');
  b = touchPin(b, [2, 2]).board;
  b = touchPin(b, [1, 2]).board;
  assert.equal(touchPin(b, [2, 0]).event, 'used');
  r = touchPin(b, [0, 0]);
  assert.equal(r.event, 'close');
  assert.equal(openBand(r.board), null);
  assert.equal(b.bands[0].closed, false, 'the board before is never changed');
  r = touchPin(r.board, [0, 0], 'green');
  assert.equal(r.event, 'start', 'a new band can start on a pin of another');
  assert.equal(r.board.bands.length, 2);
});

test('the last pin can always be picked up: back on the pin before it is the undo of that pin (Mark, 19 Dec)', () => {
  let b = newBoard();
  for (const p of [[0, 0], [2, 0], [2, 2], [0, 2]]) b = touchPin(b, p, 'blue').board;
  let r = touchPin(b, [2, 2]);
  assert.equal(r.event, 'back');
  assert.deepEqual(openBand(r.board).pins, [[0, 0], [2, 0], [2, 2]]);
  assert.equal(openBand(r.board).colour, 'blue');
  r = touchPin(r.board, [2, 0]);
  assert.equal(r.event, 'back', 'pin by pin, a finger reels the band back');
  r = touchPin(r.board, [0, 0]);
  assert.equal(r.event, 'back');
  assert.deepEqual(openBand(r.board).pins, [[0, 0]], 'one pin stays: the band has just started');
  assert.equal(touchPin(r.board, [0, 0]).event, 'same');
  assert.equal(dropLast(r.board), r.board, 'nothing to drop from a band of one pin');
  // the pin before the last only: an older pin is still 'used', the first one still closes
  assert.equal(touchPin(b, [2, 0]).event, 'used');
  assert.equal(touchPin(b, [0, 0]).event, 'close');
  // the screen pops Terug's stack when its top is that board
  const before = touchPin(touchPin(touchPin(newBoard(), [0, 0]).board, [2, 0]).board, [2, 2]).board;
  const after = touchPin(before, [4, 4]).board;
  assert.ok(sameBoard(touchPin(after, [2, 2]).board, before));
  assert.ok(!sameBoard(touchPin(after, [2, 2]).board, recolour(before, 0, 'green')));
  assert.equal(dropLast(lay([[0, 0], [2, 0], [2, 2]])).bands[0].pins.length, 3, 'a closed band keeps its pins');
});

test('taking a band off: the one under the finger, the top one first; by a pin for the keyboard', () => {
  let b = lay([[0, 0], [2, 0], [2, 2], [0, 2]]);
  for (const p of [[1, 1], [3, 1], [3, 3], [1, 1]]) b = touchPin(b, p).board; // a triangle over it
  assert.equal(b.bands.length, 2);
  assert.equal(bandAt(b, [1, 0.05]), 0, 'on the top side of the square');
  assert.equal(bandAt(b, [3, 2]), 1, 'on the side of the triangle');
  assert.equal(bandAt(b, [4, 4]), -1, 'nothing there');
  assert.equal(bandWithPin(b, [1, 1]), 1, 'the top band first');
  assert.equal(bandWithPin(b, [1, 0]), 0, 'a pin on a side counts');
  assert.equal(bandWithPin(b, [4, 0]), -1);
  const one = removeBand(b, 1);
  assert.equal(one.bands.length, 1);
  assert.equal(b.bands.length, 2, 'the board before is never changed');
  assert.equal(recolour(b, 0, 'purple').bands[0].colour, 'purple');
  assert.equal(recolour(b, 0, 'pink'), b, 'only our colours');
});

test('stars count tries and help, never time; the help comes by itself after a try and after three', () => {
  assert.equal(starsFor(0, 0), 3);
  assert.equal(starsFor(1, 0), 2);
  assert.equal(starsFor(1, 1), 2);
  assert.equal(starsFor(2, 1), 1);
  assert.deepEqual([0, 1, 2, 3, 9].map(helpAfter), [0, 1, 1, 2, 2]);
});

test('the help: the first corner of the shape most in the middle, then the next corner of the way the band follows', () => {
  const r = ROUNDS.t1[3]; // a 2 x 2 square on 5 x 5: in the middle at 1..3
  const first = nextHint(newBoard(), r, 5);
  assert.deepEqual(first.place, placements(r, 5)[0]);
  assert.deepEqual(first.pin, [1, 1]);
  let b = touchPin(newBoard(), [0, 0]).board;
  b = touchPin(b, [1, 0]).board; // a pin on the side
  assert.deepEqual(nextHint(b, r, 5).pin, [2, 0], 'the next corner along');
  b = touchPin(b, [1, 1]).board;
  assert.equal(nextHint(b, r, 5).undo, true, 'off every way: Terug');
});

test('four colours, each with its own line, so they differ without colour', () => {
  assert.deepEqual(Object.keys(BAND), [...COLOURS]);
  assert.equal(new Set(COLOURS.map((c) => BAND[c].dash)).size, COLOURS.length);
  assert.equal(new Set(COLOURS.map((c) => BAND[c].stroke)).size, COLOURS.length);
});

test('free part: Vrij spelen and 3-5; 6-7 and 8-10 in the full version', () => {
  assert.equal(meta.group, 'learning');
  assert.equal(meta.isLocked({ tier: 'free' }, false), false);
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
  assert.deepEqual(Object.values(FREE), [5, 9]);
  assert.deepEqual(Object.values(TIERS).map((x) => x.size), [5, 7, 7]);
});

test('the save travels: stars, the how-to cards and the last age; nothing else is kept', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"elastiek":{"stars":{"t1-1":3,"t2-4":"x"},"howSeen":{"how":true,"mirror":true},"lastTier":"t2"}}}'));
  assert.deepEqual(out.games.elastiek.stars, { 't1-1': 3 });
  assert.deepEqual(out.games.elastiek.howSeen, { how: true, mirror: true });
  assert.equal(out.games.elastiek.lastTier, 't2');
  const src = readFileSync(new URL('../web/games/elastiek/elastiek.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|speechSynthesis|saveArt|saveDrawing/);
  assert.doesNotMatch(src, /setInterval/, 'no clock');
});

test('kind words in every language: never wrong or lost', () => {
  const T = allStrings();
  const HARSH = { nl: /\b(fout|verkeerd|verloren)\b/i, en: /\b(wrong|lost|fail)\b/i, de: /\b(falsch|verloren)\b/i, fr: /(^|[^\p{L}])(faux|fausse|perdu|raté)(?![\p{L}])/iu, es: /(^|[^\p{L}])(incorrecto|perdiste|fallaste|equivocado)(?![\p{L}])/iu };
  for (const [lang, re] of Object.entries(HARSH)) {
    const keys = Object.keys(T.nl).filter((k) => k.startsWith('elastiek.') || k === 'games.elastiek');
    assert.ok(keys.length > 60, `${keys.length} keys`);
    for (const k of keys) {
      assert.equal(typeof T[lang][k], 'string', `${lang} ${k}`);
      assert.doesNotMatch(T[lang][k], re, `${lang} ${k}`);
    }
  }
});
