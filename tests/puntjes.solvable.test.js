// Completability (AGENTS.md, Hard rules): every Verbind de puntjes picture can be finished. For every picture of every
// set: its names are a proper sequence (1 … n; A … in alphabet order; step, 2·step …), every dot lies on the board,
// no two dots are closer than MIN_GAP (they stay apart at the smallest board), every name found a free spot (on the
// board, never on a line, a dot or another name), and tapping the dots in order, as a child does, joins them all and
// closes the drawing. Whatever a child taps first, the next dot is always one tap away and the light bulb rings it, so
// no picture can get stuck. The colouring page that follows has closed parts with unique ids. All of it twice: as
// before, and with 'puntjes-glad' (a round picture's dots on its smooth line, its round parts drawn smooth).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETS, SET_IDS, ALL_IDS, PICS_PER_SET } from '../web/games/puntjes/pictures.js';
import { boardFor, pageOf, newPlay, tapDot, askHelp, nearestDot, LETTERS, MIN_GAP, SIZE, DOT_R, TAP_R, dist } from '../web/games/puntjes/rules.js';

test('every picture: a proper sequence of names, dots on the board and apart, every name in a free spot', () => {
  let n = 0;
  for (const id of ALL_IDS) for (const smooth of [false, true]) {
    const b = boardFor(id, { smooth }); // 'puntjes-glad': a round picture's dots on its smooth line
    const { kind, step, count } = b.pic;
    assert.equal(b.dots.length, count, id);
    const want = Array.from({ length: count }, (_, i) => (kind === 'abc' ? LETTERS[i] : String((i + 1) * (kind === 'skip' ? step : 1))));
    assert.deepEqual(b.labels, want, `${id}: the names`);
    const r = DOT_R[b.size];
    for (const [x, y] of b.dots) assert.ok(x - r >= 0 && y - r >= 0 && x + r <= SIZE && y + r <= SIZE, `${id}: dot ${x},${y} on the board`);
    for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) assert.ok(dist(b.dots[i], b.dots[j]) >= MIN_GAP, `${id}: dots ${i + 1} and ${j + 1} too close`);
    assert.ok(b.ok, `${id}: a name found no free spot`);
    // every dot is the nearest one at its own centre (a tap on a dot never lands on a neighbour)
    b.dots.forEach(([x, y], i) => assert.equal(nearestDot(b.dots, x, y, TAP_R), i, `${id}: dot ${i + 1}`));
    n++;
  }
  assert.equal(n, SET_IDS.length * PICS_PER_SET * 2);
  console.log(`puntjes: ${n} pictures, ${ALL_IDS.reduce((a, id) => a + boardFor(id).dots.length, 0)} dots, every one with its name in a free spot`);
});

test('every picture is finished by tapping its dots in order, also after taps on other dots and the light bulb', () => {
  for (const id of ALL_IDS) for (const smooth of [false, true]) {
    const b = boardFor(id, { smooth });
    let p = newPlay(b.dots.length);
    for (let i = 0; i < b.dots.length; i++) {
      const r = tapDot(p, i);
      assert.equal(r.kind, i === b.dots.length - 1 ? 'done' : 'join', `${id}: dot ${i + 1}`);
      p = r.play;
    }
    assert.ok(p.done && p.misses === 0, id);
    // a child who taps everything else first: the ring always shows the next dot, and that dot always joins
    p = newPlay(b.dots.length);
    for (let i = 0; i < b.dots.length; i++) {
      for (let j = b.dots.length - 1; j > i; j--) {
        const r = tapDot(p, j);
        assert.equal(r.kind, 'hint');
        assert.equal(r.play.ring, i);
        p = r.play;
      }
      p = askHelp(p);
      assert.equal(p.ring, i);
      p = tapDot(p, i).play;
    }
    assert.ok(p.done, `${id}: finished after every kind of miss`);
  }
});

test('the colouring page after every picture: closed parts with unique ids, the background first', () => {
  for (const set of SET_IDS) {
    for (const [shape] of SETS[set].pics) {
      for (const smooth of [false, true]) {
        const page = pageOf(shape, { smooth });
        assert.equal(page.regions[0].id, 'bg');
        const ids = page.regions.map((r) => r.id);
        assert.equal(new Set(ids).size, ids.length, shape);
        for (const r of page.regions) assert.match(r.d.trim(), /Z$/, `${shape} ${r.id} closed`);
      }
    }
  }
});
