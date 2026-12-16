// Leren tekenen: every drawing can be finished. Verder is always there (tekenles.js next() never waits on a check),
// and a child who draws each step along its example gets the kind 'good' for every step of every drawing; the whole
// drawing then fits a Tekenen drawing (pack) and so can be kept in Tekenen's album.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LESSONS } from '../web/games/tekenles/lessons.js';
import { flatten, SIZE } from '../web/games/tekenles/paths.js';
import { judge } from '../web/games/tekenles/check.js';
import { GRID, finishStroke, pack, isDrawingText, clampCoord } from '../web/games/tekenen/drawing.js';

const toGrid = (p) => p.map(([x, y]) => [clampCoord((x / SIZE) * GRID), clampCoord((y / SIZE) * GRID)]);
const toUnits = (p) => p.map(([x, y]) => [(x / GRID) * SIZE, (y / GRID) * SIZE]);

test('every step of every drawing: drawn along its example it is "good", and the drawing fits a Tekenen drawing', () => {
  for (const l of LESSONS) {
    const items = [];
    for (const [i, s] of l.steps.entries()) {
      const guide = flatten(s.d);
      // as the page keeps it: in grid units and smoothed (drawing.js finishStroke), then back in page units
      const strokes = guide.map((p) => finishStroke({ k: 's', c: 14, z: 1, a: 0, pts: toGrid(p) }, true));
      items.push(...strokes);
      const r = judge(guide, strokes.map((it) => toUnits(it.pts)));
      assert.equal(r.say, 'good', `${l.id} step ${i + 1}: ${r.say} (${r.cover.toFixed(2)} along, ${r.on.toFixed(2)} on)`);
    }
    const text = pack(items);
    assert.ok(text && isDrawingText(text), `${l.id}: the whole drawing packs`);
  }
});

test('a child who draws a little shaky (2 units off, every point) still gets "good" on every step', () => {
  for (const l of LESSONS) {
    for (const [i, s] of l.steps.entries()) {
      const guide = flatten(s.d);
      const shaky = guide.map((p) => p.map(([x, y], k) => [x + (k % 2 ? 2 : -2), y + (k % 3 ? 1.5 : -1.5)]));
      assert.equal(judge(guide, shaky).say, 'good', `${l.id} step ${i + 1}`);
    }
  }
});

test('Verder never waits for the check: next() goes on whatever the kind words were', () => {
  const src = readFileSync(new URL('../web/games/tekenles/tekenles.js', import.meta.url), 'utf8');
  const next = src.slice(src.indexOf('function next()'), src.indexOf('function finish()'));
  assert.doesNotMatch(next, /lesson\.say|judge|\bgood\b/, 'next() does not look at the kind words');
  assert.match(src, /\$\('#tl-next'\)\.addEventListener\('click', \(\) => \{\s*tap\(\);\s*next\(\);/);
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html.match(/<button id="tl-next"[^>]*>/)[0], /disabled/, 'Verder is never disabled');
  assert.doesNotMatch(src, /tl-next'\)\.disabled|nextBtn\.disabled/);
});
