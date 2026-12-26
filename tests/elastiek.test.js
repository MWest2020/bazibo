// Elastiekjesbord (Rubber Band Board): the rules (rules.js), the free part (meta.js), the save and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { corners, canon, toOrigin, sameShape, turnedShape, check, touchPin, dropLast, sameBoard, newBoard, openBand, removeBand, recolour, bandAt, bandWithPin, starsFor, helpAfter, nextHint, placements, mirror, COLOURS, FREE, TIERS, HOOK, hookAt, passedBy, stretch } from '../web/games/elastiek/rules.js';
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

/** An open band's pins without the ones on a straight run (its ends and its bends). */
const bends = (pins) => pins.filter((p, i) => i === 0 || i === pins.length - 1 || (pins[i + 1][0] - p[0]) * (p[1] - pins[i - 1][1]) !== (pins[i + 1][1] - p[1]) * (p[0] - pins[i - 1][0]));

/** A finger along these pins (board units), every 0.02 of a step, its path bowed `bow` to one side between pins. */
const finger = (pins, bow = 0) => {
  const pts = [pins[0]];
  for (let i = 1; i < pins.length; i++) {
    const [a, b] = [pins[i - 1], pins[i]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.ceil(len / 0.02);
    for (let k = 1; k <= m; k++) {
      const t = k / m;
      const w = Math.sin(t * Math.PI) * bow;
      pts.push([a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / len) * w, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / len) * w]);
    }
  }
  return pts;
};

test('a stretching finger hooks the nearest pin within HOOK, never the one it is on', () => {
  assert.deepEqual(hookAt([2.2, 3.1], 7), [2, 3]);
  assert.equal(hookAt([2.3, 3.3], 7), null, 'between pins: nothing');
  assert.equal(hookAt([2.1, 3], 7, [2, 3]), null, 'the pin the finger is on');
  assert.deepEqual(hookAt([-0.2, 6.1], 7), [0, 6], 'the edge pins from outside the board');
  assert.ok(HOOK > 0.3 && HOOK < 0.45);
});

test('diagonals (Mark, 26 Dec 2026: "Diagonaal gaat heel moeilijk"): a pin only passed beside a steep side is let go', () => {
  // two across and three down: a straight stretch comes 0.28 of a step from (2,2) and (2,3), inside HOOK
  for (const [a, b] of [[[1, 1], [3, 4]], [[3, 4], [1, 1]], [[3, 1], [1, 4]], [[1, 4], [3, 1]], [[0, 0], [1, 3]], [[1, 3], [0, 0]], [[1, 1], [4, 3]]]) {
    for (const bow of [0, 0.08, -0.08]) {
      const r = stretch(newBoard(), finger([a, b], bow), 7);
      assert.deepEqual(bends(openBand(r.board).pins), [a, b], `${a} to ${b}, bowed ${bow}: one straight band`);
    }
  }
  // the old way (every pin within HOOK) hooked them: what made the 6-7 kite and the 8-10 triangle impossible to stretch
  const pts = finger([[1, 1], [3, 4]]);
  assert.ok([[2, 2], [2, 3]].every((p) => pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < HOOK)), 'the finger came within HOOK of both');
  // straight lines and 45 degrees as before: the pins on the way are on the side, and nothing else hooks
  for (const [a, b] of [[[0, 3], [6, 3]], [[3, 6], [3, 0]], [[0, 0], [6, 6]], [[6, 0], [0, 6]]]) {
    for (const bow of [0, 0.3, -0.3]) {
      const pins = openBand(stretch(newBoard(), finger([a, b], bow), 7).board).pins;
      assert.deepEqual(bends(pins), [a, b], `${a} to ${b} bowed ${bow}`);
    }
  }
});

test('a finger that goes to a pin and turns there still makes a corner, also cutting the corner a little', () => {
  // corners of 90 and 135 degrees with sides of one step, the hardest to tell from a pin passed
  const shapes = [
    [[1, 1], [2, 1], [3, 2]],
    [[1, 1], [2, 2], [2, 3]],
    [[3, 3], [2, 3], [1, 2]],
    [[1, 1], [2, 1], [2, 2]],
    [[2, 2], [3, 1], [4, 1], [4, 3]],
  ];
  for (const pins of shapes) {
    for (const cut of [0, 0.2, 0.3]) {
      const path = [pins[0]];
      for (let i = 1; i < pins.length; i++) {
        const c = pins[i];
        const towards = (p, d) => [c[0] + ((p[0] - c[0]) * d) / Math.hypot(p[0] - c[0], p[1] - c[1]), c[1] + ((p[1] - c[1]) * d) / Math.hypot(p[0] - c[0], p[1] - c[1])];
        if (i < pins.length - 1 && cut) path.push(towards(pins[i - 1], cut), towards(pins[i + 1], cut));
        else path.push(c);
      }
      const r = stretch(newBoard(), finger(path), 7);
      assert.deepEqual(bends(openBand(r.board).pins), pins, `${JSON.stringify(pins)} cut ${cut}`);
    }
  }
  // passedBy itself: beside the line and the finger along it; on the line; too far off to be a pin passed
  assert.equal(passedBy([1, 1], [2, 2], [3, 4], finger([[1, 1], [3, 4]])), true);
  assert.equal(passedBy([1, 1], [2, 2], [3, 4], finger([[1, 1], [2, 2], [3, 4]])), false, 'the finger went to the pin');
  assert.equal(passedBy([0, 0], [1, 1], [2, 2], finger([[0, 0], [2, 2]])), false, 'a pin on the side');
  assert.equal(passedBy([0, 0], [1, 0], [1, 1], finger([[0, 0], [1, 1]])), false, 'a square corner is never one passed');
  assert.equal(passedBy([0, 0], [4, 1], [3, 1], finger([[0, 0], [3, 1]])), false, 'beyond the end of the line');
});

/** A finger along these pins that rounds each corner between them, passing it `d` of a step away on the inside. */
const rounded = (pins, d) => {
  const way = [pins[0]];
  for (let i = 1; i < pins.length; i++) {
    const c = pins[i];
    if (i === pins.length - 1 || !d) {
      way.push(c);
      continue;
    }
    const unit = (p) => [(p[0] - c[0]) / Math.hypot(p[0] - c[0], p[1] - c[1]), (p[1] - c[1]) / Math.hypot(p[0] - c[0], p[1] - c[1])];
    const [u, v] = [unit(pins[i - 1]), unit(pins[i + 1])];
    const along = d / Math.cos(Math.acos(u[0] * v[0] + u[1] * v[1]) / 2);
    way.push([c[0] + u[0] * along, c[1] + u[1] * along], [c[0] + v[0] * along, c[1] + v[1] * along]);
  }
  return finger(way);
};

test('a corner a child rounds without touching the pin stays a corner (review of 26 Dec 2026)', () => {
  // turns of 90, 45, 26.6 degrees, after a long side and after a side of one step, on the big board
  const shapes = [
    [[1, 4], [4, 4], [4, 8]],
    [[1, 4], [4, 4], [7, 7]],
    [[1, 1], [4, 4], [4, 8]],
    [[0, 4], [4, 4], [8, 6]],
    [[3, 4], [4, 4], [5, 5]],
    [[2, 2], [3, 1], [4, 1], [4, 3]],
  ];
  for (const pins of shapes) {
    for (const d of [0.1, 0.2, 0.25, 0.3, 0.34]) {
      const got = bends(openBand(stretch(newBoard(), rounded(pins, d), 9).board).pins);
      assert.deepEqual(got, pins, `${JSON.stringify(pins)} rounded ${d} from the pin`);
    }
  }
  // the one known limit (free play only, no round has it): a zigzag of two opposite 45-degree corners one diagonal
  // step apart, both rounded 0.2 or more from their pins, is a straight finger along one across and three down
  for (const d of [0.05, 0.1, 0.15]) assert.deepEqual(bends(openBand(stretch(newBoard(), rounded([[4, 3], [4, 4], [5, 5], [5, 7]], d), 9).board).pins), [[4, 3], [4, 4], [5, 5], [5, 7]]);
});

test('stretching keeps Terug and the last pin as before: back on the pin before takes the last off', () => {
  const r = stretch(newBoard(), finger([[0, 0], [2, 0], [2, 2], [2, 0]]), 5);
  assert.deepEqual(bends(openBand(r.board).pins), [[0, 0], [2, 0]], 'reeled back pin by pin to (2,0)');
  const c = stretch(newBoard(), finger([[1, 1], [3, 4], [1, 4], [1, 1]]), 7);
  assert.equal(c.event, 'close');
  assert.deepEqual(corners(c.board.bands[0].pins), [[1, 1], [3, 4], [1, 4]], 'a triangle with a steep side, in one stretch');
  // a stretch that picks up the open band's last pin (a tapped band) carries on from it
  let b = touchPin(touchPin(newBoard(), [0, 0]).board, [2, 0]).board;
  b = stretch(b, finger([[2.2, 0.1], [4, 3], [0, 0]]), 7).board;
  assert.deepEqual(corners(b.bands[0].pins), [[0, 0], [2, 0], [4, 3]]);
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
