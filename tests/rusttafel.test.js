// Rusttafel (Calm Table): the falling sand (pours, falls, keeps every grain, the bottle fills through its neck, Weer
// rustig empties it), the toverlepel (mixes as Verf mengen mixes paint), the tray from above (digging moves sand and
// never makes or loses any, a sand tower stands, water runs downhill into a moat and soaks in, Weer rustig smooths it
// flat), the scenes (rings, fish, lights, ribbons: capped, calm, still with reduced motion), the free part, the
// pictures, the soft sounds' cap, and the strings in eight languages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../web/games/rusttafel/sand.js';
import * as T from '../web/games/rusttafel/tray.js';
import * as SC from '../web/games/rusttafel/scenes.js';
import * as A from '../web/games/rusttafel/scene-art.js';
import { smoothLook, drawSand, drawTray, markAt, LOOSE } from '../web/games/rusttafel/sand-draw.js';
import { tileSvg, activitySvg, swatchSvg, toolSvg, bottleSvg, WIND_COLOURS } from '../web/games/rusttafel/art.js';
import { shapeSvg, KINDS } from '../web/games/rusttafel/shapes.js';
import { meta, ACTIVITIES, FREE_ACTIVITIES } from '../web/games/rusttafel/meta.js';
import { mix, nameOf } from '../web/games/verf/mix.js';
import { calmRoom, CALM_VOICES, CALM_SCALE } from '../web/js/audio.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/rusttafel/strings.js';
import '../web/games/verf/strings.js';

const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];
const count = (s) => s.grid.reduce((n, v) => n + (v && v !== S.WALL ? 1 : 0), 0);

test('falling sand: poured grains fall and pile up; no grain is lost or made by falling or by Schudden', () => {
  const s = S.createSand(60, 90, 3);
  for (let k = 0; k < 40; k++) {
    S.pour(s, 30, 10, 1);
    S.step(s);
  }
  const n = count(s);
  assert.ok(n > 300, `poured ${n}`);
  assert.equal(s.grains, n);
  for (let k = 0; k < 400; k++) S.step(s);
  assert.equal(count(s), n, 'falling keeps every grain');
  assert.equal(s.moving, 0, 'the pile comes to rest');
  // the grains lie at the bottom, a heap (wider at the bottom than at its top)
  const rowFill = (y) => [...s.grid.slice(y * 60, y * 60 + 60)].filter(Boolean).length;
  assert.ok(rowFill(89) > rowFill(85), 'a heap');
  for (let y = 0; y < 60; y++) assert.equal(rowFill(y), 0, `row ${y} is empty: the sand fell`);
  S.shake(s);
  for (let k = 0; k < 400; k++) S.step(s);
  assert.equal(count(s), n, 'shaking keeps every grain');
  assert.equal(s.shake, 0, 'the jolt ends by itself');
});

test('Weer rustig empties the tray slowly from the bottom, never at once', () => {
  const s = S.createSand(40, 60, 5);
  S.fill(s, 0.5);
  const n = count(s);
  S.calm(s);
  S.step(s);
  assert.ok(count(s) > n * 0.9, 'not at once');
  for (let k = 0; k < 2000 && s.grains; k++) S.step(s);
  assert.equal(count(s), 0);
  assert.equal(s.drain, false);
});

test('a bottle: glass round its inside, the sand goes in through the neck and fills it in layers; Weer rustig empties it', () => {
  for (const id of S.BOTTLES) {
    const s = S.createSand(120, 200, 7);
    S.setBottle(s, id);
    assert.ok(s.bottle && s.bottle.neckR > s.bottle.neckL, id);
    const inside = s.grid.filter((v) => v !== S.WALL).length;
    // two colours, one after the other: the first lies under the second
    for (let k = 0; k < 120; k++) {
      S.pour(s, Math.random() * 120, 100, 1);
      S.step(s);
    }
    for (let k = 0; k < 300; k++) S.step(s);
    for (let k = 0; k < 120; k++) {
      S.pour(s, 10, 100, 3);
      S.step(s);
    }
    for (let k = 0; k < 600; k++) S.step(s);
    assert.equal(s.moving, 0, `${id}: at rest`);
    const rowsOf = (v) => [...s.grid.keys()].filter((i) => s.grid[i] === v).map((i) => Math.floor(i / 120));
    const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
    assert.ok(Math.min(...rowsOf(1), ...rowsOf(3)) > s.bottle.top, `${id}: all sand inside, below the mouth`);
    assert.ok(mean(rowsOf(3)) < mean(rowsOf(1)), `${id}: the second colour lies on the first (layers)`);
    // nothing outside the glass
    const cx = (120 - 1) / 2;
    for (let i = 0; i < s.grid.length; i++) {
      if (!s.grid[i] || s.grid[i] === S.WALL) continue;
      const y = Math.floor(i / 120);
      const half = S.bottleHalf(id, 120, 200, y);
      if (half === -1) continue;
      assert.ok(Math.abs((i % 120) - cx) <= half + 0.5, `${id}: a grain outside the bottle at row ${y}`);
    }
    assert.ok(S.fullness(s) > 0 && S.fullness(s) < 1, id);
    assert.ok(inside > 1000, id);
    S.calm(s);
    for (let k = 0; k < 4000 && s.grains; k++) S.step(s);
    assert.equal(count(s), 0, `${id}: Weer rustig empties the bottle`);
  }
});

test('the bottle never wipes a sand picture: the tray and each bottle keep their own sand (Mark, 25 Dec 2026)', () => {
  const s = S.createSand(120, 200, 5);
  for (let k = 0; k < 200; k++) {
    S.pour(s, 30 + (k % 5) * 12, 60, 1 + (k % 3));
    S.step(s);
  }
  for (let k = 0; k < 600; k++) S.step(s);
  const tray = Uint8Array.from(s.grid);
  const grains = s.grains;
  assert.ok(grains > 1000);
  S.setBottle(s, 'hoog');
  assert.equal(count(s), 0, 'a new bottle starts empty');
  for (let k = 0; k < 120; k++) {
    S.pour(s, 60, 60, 5);
    S.step(s);
  }
  for (let k = 0; k < 600; k++) S.step(s);
  const bottle = Uint8Array.from(s.grid);
  S.setBottle(s, 'rond');
  S.setBottle(s, 'pot');
  S.setBottle(s, null);
  assert.deepEqual(s.grid, tray, 'the open tray comes back exactly as it was, grain for grain');
  assert.equal(s.grains, grains);
  assert.equal(s.bottle, null);
  S.setBottle(s, 'hoog');
  assert.deepEqual(s.grid, bottle, 'the tall bottle comes back with its own sand');
  assert.equal(s.bottle.id, 'hoog');
  // Weer rustig asked to empty it: what it emptied stays empty, also when a bottle comes in halfway
  S.calm(s);
  S.step(s);
  S.setBottle(s, null);
  S.setBottle(s, 'hoog');
  assert.equal(count(s), 0, 'Weer rustig emptied the bottle; it stays empty');
  S.setBottle(s, null);
  assert.deepEqual(s.grid, tray, 'and the tray still waits as it was');
  // the screen turned: a tray of another size keeps the tray's picture and the bottle's sand, scaled, never wiped
  S.setBottle(s, 'hoog');
  for (let k = 0; k < 60; k++) {
    S.pour(s, 60, 60, 4);
    S.step(s);
  }
  S.setBottle(s, null);
  const big = S.resize(s, 180, 150, 5);
  assert.equal(big.bottle, null);
  assert.ok(count(big) > grains * 0.8, `the tray's picture, scaled: ${count(big)} of ${grains}`);
  const colours = new Set(big.grid.filter((v) => v && v !== S.WALL));
  assert.deepEqual([...colours].sort(), [1, 2, 3], 'its colours kept (the bottle\'s orange stays in the bottle)');
  S.setBottle(big, 'hoog');
  assert.ok(count(big) > 0, "the bottle's sand came along");
  S.setBottle(big, null);
  // pouring never overwrites a grain that is there
  const before = Uint8Array.from(s.grid);
  for (let k = 0; k < 50; k++) S.pour(s, 50, 150, 4);
  for (let i = 0; i < before.length; i++) if (before[i]) assert.equal(s.grid[i], before[i], 'a poured grain only lands where there is room');
});

test('the toverlepel mixes the grains under it as Verf mengen mixes paint (yellow and blue make green, never an RGB average)', () => {
  const s = S.createSand(40, 40, 9);
  const geel = 1 + S.SAND_COLOURS.indexOf('geel');
  const blauw = 1 + S.SAND_COLOURS.indexOf('blauw');
  for (let y = 20; y < 40; y++) for (let x = 0; x < 40; x++) s.grid[y * 40 + x] = x < 20 ? geel : blauw;
  const res = S.stir(s, 19.5, 30, 6);
  // yellow and blue in equal parts are Verf's green: the green sand itself (a new entry only for a new colour)
  assert.ok(res.entry !== 1 + S.SAND_COLOURS.indexOf('geel') && res.entry !== 1 + S.SAND_COLOURS.indexOf('blauw'), 'a new colour');
  const e = s.palette[res.entry];
  assert.equal(nameOf(e.drops).hue, 'groen');
  assert.equal(e.hex, mix(e.drops).colour);
  // a second stir of the same spot finds one colour: nothing new
  const again = S.stir(s, 19.5, 30, 6);
  assert.equal(again.entry, res.entry);
  // the palette never overflows: the nearest mix is reused
  for (let k = 0; k < 400; k++) S.entryFor(s, { rood: 1 + (k % 11), geel: 1 + ((k * 7) % 11), blauw: 1 + ((k * 3) % 5) });
  assert.ok(s.palette.length <= S.MAX_ENTRIES + 1);
  assert.deepEqual(S.mixDrops([[{ geel: 1 }, 10], [{ blauw: 1 }, 10]]), { geel: 6, blauw: 6 });
});

test('every sand colour has its own pattern (colour is never the only cue); the heap is smooth, flat and outlined, no pixel grains', () => {
  assert.equal(new Set(S.PATTERNS).size, S.SAND_COLOURS.length);
  assert.equal(S.SAND_COLOURS.length, 8);
  const P = 16;
  for (const p of [...S.PATTERNS.filter((x) => x !== 'plain'), S.MIX_PATTERN]) {
    let marks = 0;
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) marks += markAt(p, x, y, P);
    assert.ok(marks > 40 && marks < 1300, `${p}: ${marks}`);
  }
  // the patterns differ from each other on a 48 x 48 patch
  const sig = (p) => Array.from({ length: 48 * 48 }, (_, i) => markAt(p, i % 48, Math.floor(i / 48), P)).join('');
  assert.equal(new Set(S.PATTERNS.map(sig)).size, S.PATTERNS.length);
  // the drawing: a flat heap of yellow (plain) settles; inside it one flat colour, an ink line on top, paper above
  const s = S.createSand(40, 40, 1);
  for (let y = 30; y < 40; y++) for (let x = 0; x < 40; x++) s.grid[y * 40 + x] = 1;
  const sc = 3;
  const look = smoothLook(s, sc, P, 0.5);
  const pix = new Uint32Array(40 * sc * 40 * sc);
  for (let k = 0; k <= LOOSE + 1; k++) drawSand(s, look, pix, k ? null : [0, 39], k === 0);
  const W = 40 * sc;
  const col = (x, y) => pix[y * W + x];
  const inside = new Set();
  for (let y = 34 * sc; y < 39 * sc; y++) for (let x = 3 * sc; x < 37 * sc; x++) inside.add(col(x, y));
  assert.equal(inside.size, 1, 'plain yellow: one flat colour inside, no grain noise');
  const ink = 0xff000000 | (0x5c << 16) | (0x24 << 8) | 0x28;
  const column = Array.from({ length: 40 * sc }, (_, y) => col(60, y));
  assert.ok(column.slice(25 * sc, 31 * sc).includes(ink >>> 0), 'an ink line on the heap');
  assert.notEqual(column[10 * sc], column[35 * sc], 'paper above, sand below');
  // drawn twice it is the same (the patterns are fixed to the canvas, nothing flickers)
  const again = new Uint32Array(pix.length);
  const look2 = smoothLook(s, sc, P, 0.5);
  for (let k = 0; k <= LOOSE + 1; k++) drawSand(s, look2, again, k ? null : [0, 39], k === 0);
  assert.deepEqual(again, pix);
  // a loose grain (it just moved) is a small grain of its colour, not part of the outlined heap
  s.grid[5 * 40 + 20] = 2;
  S.markAll(s);
  drawSand(s, look, pix, S.takeDirty(s));
  const mid = col(20 * sc + 1, 5 * sc + 1);
  assert.notEqual(mid, ink >>> 0);
  assert.notEqual(mid, col(5, 5));
});

test('the tray from above: digging moves sand, never makes or loses any; a sand tower stands; Weer rustig smooths it flat', () => {
  const t = T.createTray(80, 50);
  const before = T.totals(t).sand;
  for (let x = 10; x < 70; x += 0.8) T.dig(t, x, 25, T.DIG_R, 0.12, 2, 1, 0);
  for (let x = 10; x < 70; x += 0.8) T.rake(t, x, 10, 1, 0);
  for (let k = 0; k < 200; k++) T.step(t);
  assert.ok(Math.abs(T.totals(t).sand - before) < 1e-2, 'digging and sliding keep the sand');
  assert.ok(t.h[25 * 80 + 40] < T.BASE - 0.1, 'a furrow');
  assert.ok(Math.max(t.h[22 * 80 + 40], t.h[28 * 80 + 40], t.h[21 * 80 + 40], t.h[29 * 80 + 40]) > T.BASE, 'its edges heaped');
  // the tower: wet sand, it stands
  T.shape(t, 40, 40, 'toren');
  for (let k = 0; k < 300; k++) T.step(t);
  assert.ok(t.h[40 * 80 + 40] > T.BASE + 1.2, 'the tower stands');
  // dry sand the same height slides flatter
  const d = T.createTray(40, 40);
  for (let y = 15; y < 25; y++) for (let x = 15; x < 25; x++) d.h[y * 40 + x] = T.BASE + 1.5;
  T.touchBox(d, 15, 15, 24, 24); // heights set by hand: tell the tray where to look
  for (let k = 0; k < 600; k++) T.step(d);
  const steepest = (tr, x0, x1, y0, y1) => {
    let m = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) m = Math.max(m, Math.abs(tr.h[y * tr.cols + x] - tr.h[y * tr.cols + x + 1]), Math.abs(tr.h[y * tr.cols + x] - tr.h[(y + 1) * tr.cols + x]));
    return m;
  };
  assert.ok(steepest(d, 5, 34, 5, 34) < T.DRY_SLOPE + 0.02, 'a dry heap slides to a gentle slope');
  assert.ok(steepest(t, 28, 52, 28, 49) > T.DRY_SLOPE + 0.3, 'the wet tower keeps its steep walls');
  T.calm(t);
  for (let k = 0; k < 200 && t.active; k++) T.step(t);
  assert.ok(t.h.every((v) => Math.abs(v - T.BASE) < 1e-6), 'flat again');
  assert.equal(t.active, 0, 'still: the loop sleeps');
});

test('water runs downhill into a dug moat and stays there, then soaks in slowly; nothing is made', () => {
  const t = T.createTray(60, 60);
  // a ring-shaped moat round a tower
  for (let a = 0; a < Math.PI * 2; a += 0.05) T.dig(t, 30 + Math.cos(a) * 14, 30 + Math.sin(a) * 14, 2.6, 0.3, 2, -Math.sin(a), Math.cos(a));
  T.shape(t, 30, 30, 'toren', 6);
  for (let k = 0; k < 400; k++) {
    T.pourWater(t, 44, 30, 0.08);
    T.step(t);
  }
  const poured = T.totals(t).water;
  for (let k = 0; k < 400; k++) T.step(t);
  const w = T.totals(t).water;
  assert.ok(w <= poured + 1e-6, 'water is never made');
  // the water lies in the moat: more in the ring than on the flat sand outside it
  let inRing = 0;
  let outside = 0;
  for (let y = 0; y < 60; y++) {
    for (let x = 0; x < 60; x++) {
      const r = Math.hypot(x - 30, y - 30);
      const v = t.w[y * 60 + x];
      if (r > 11 && r < 17) inRing += v;
      else if (r > 22) outside += v;
    }
  }
  assert.ok(inRing > outside * 3, `moat ${inRing.toFixed(2)} vs outside ${outside.toFixed(2)}`);
  // it ran round the ring, both ways from where it was poured
  let wetRing = 0;
  for (let a = 0; a < 6.28; a += 0.5) wetRing += t.w[Math.round(30 + Math.sin(a) * 14) * 60 + Math.round(30 + Math.cos(a) * 14)] > 0 ? 1 : 0;
  assert.ok(wetRing >= 9, `water in ${wetRing} of 13 places round the moat`);
  // wet sand where the water was
  assert.ok(t.wet[30 * 60 + 44] > 0.5);
  for (let k = 0; k < 20000 && T.totals(t).water > 0; k++) T.step(t);
  assert.equal(T.totals(t).water, 0, 'it soaks in at last');
});

test('the rake leaves four even grooves at any speed, and Weer rustig smooths them away', () => {
  // Mark, 24 Dec 2026: "Zandharkje werkte niet goed" (v2 dug a little per call: a normal stroke left nothing to see)
  const grooves = (stepLen) => {
    const t = T.createTray(120, 60);
    for (let x = 10; x <= 110; x += stepLen) T.rake(t, x, 30, 1, 0, 5);
    for (let k = 0; k < 300; k++) T.step(t);
    return t;
  };
  const slow = grooves(0.1);
  const fast = grooves(0.9);
  const col = (t, x) => Array.from({ length: 60 }, (_, y) => t.h[y * 120 + x]);
  for (const t of [slow, fast]) {
    const c = col(t, 60);
    // four grooves below the furrow band, with ridges between them above flat sand
    let down = 0;
    for (let y = 1; y < 60; y++) if (c[y] < T.BASE - T.BAND_STEP && c[y - 1] >= T.BASE - T.BAND_STEP) down++;
    assert.equal(down, 4, `four grooves: ${c.map((v) => v.toFixed(2)).join(' ')}`);
    assert.ok(Math.max(...c) > T.BASE + 0.05, 'ridges between them');
  }
  // the same grooves whether the finger was slow (many points) or fast (few)
  const a = col(slow, 60);
  const b = col(fast, 60);
  for (let y = 0; y < 60; y++) assert.ok(Math.abs(a[y] - b[y]) < 0.08, `row ${y}: ${a[y]} ${b[y]}`);
  // raking never makes or loses sand; Weer rustig leaves the tray flat
  const before = T.totals(T.createTray(120, 60)).sand;
  assert.ok(Math.abs(T.totals(slow).sand - before) < 1e-2);
  T.calm(slow);
  for (let k = 0; k < 200; k++) T.step(slow);
  assert.ok(slow.h.every((v) => Math.abs(v - T.BASE) < 1e-6), 'flat again');
});

test('the tray is drawn in flat bands: a furrow has a dark contour, its banks are light', () => {
  const t = T.createTray(40, 40);
  for (let y = 5; y < 35; y++) T.dig(t, 20, y);
  const pix = new Uint32Array(1600);
  drawTray(t, pix);
  const lum = (v) => (v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11;
  const row = 20 * 40;
  let darkest = Infinity;
  let lightest = 0;
  for (let x = 14; x <= 26; x++) {
    darkest = Math.min(darkest, lum(pix[row + x]));
    lightest = Math.max(lightest, lum(pix[row + x]));
  }
  const flat = lum(pix[row + 2]);
  assert.ok(darkest < flat * 0.85 && lightest > flat * 1.05, `${darkest} ${flat} ${lightest}`);
});

test('the pond: rings capped and fading, a note by place; fish come to a finger and turn away; with reduced motion nothing travels', () => {
  const p = SC.createPond(800, 600);
  for (let k = 0; k < 40; k++) SC.pondTouch(p, 100 + k * 10, 300);
  assert.equal(p.rings.length, SC.MAX_RINGS);
  const n = SC.pondTouch(p, 400, 300);
  assert.ok(Number.isInteger(n) && n >= 0 && n <= 9);
  for (let k = 0; k < 200; k++) SC.pondStep(p, 1 / 60, []);
  assert.equal(p.rings.length, 0, 'the rings fade');
  // a held finger on a fresh pond: the nearest fish drifts to it, never closer than it likes, then turns away
  const finger = { x: 400, y: 300 };
  const held = SC.createPond(800, 600);
  const dist = () => Math.min(...held.fish.map((f) => Math.hypot(f.x - finger.x, f.y - finger.y)));
  const d0 = dist();
  for (let k = 0; k < 600; k++) SC.pondStep(held, 1 / 60, [finger]);
  assert.ok(dist() < d0, 'a fish came closer');
  for (const f of [...p.fish, ...held.fish]) assert.ok(f.x >= 40 && f.x <= 760 && f.y >= 40 && f.y <= 560, 'fish stay in the pond');
  const still = SC.createPond(800, 600);
  const at = still.fish.map((f) => [f.x, f.y]);
  for (let k = 0; k < 100; k++) SC.pondStep(still, 1 / 60, [finger], true);
  assert.deepEqual(still.fish.map((f) => [f.x, f.y]), at, 'reduced motion: the fish stay where they are');
});

test('the fish answer a touch within a second: a gentle tap calls them, a fast one scatters them, a ring makes them flick', () => {
  const dists = (p, x, y) => p.fish.map((f) => Math.hypot(f.x - x, f.y - y));
  const near = (p, x, y) => p.fish.map((f, i) => [i, Math.hypot(f.x - x, f.y - y)]).filter(([, d]) => d < SC.NOTICE_R);
  // a gentle tap: every fish within reach comes closer within one second
  const p = SC.createPond(800, 600);
  const [x, y] = [400, 300];
  const reach = near(p, x, y);
  assert.ok(reach.length >= 3, `${reach.length} fish in reach`);
  SC.pondTouch(p, x, y, false);
  for (let k = 0; k < 60; k++) SC.pondStep(p, 1 / 60, []);
  const after = dists(p, x, y);
  for (const [i, d] of reach) assert.ok(after[i] < d - 25 || after[i] < 60, `fish ${i}: ${d.toFixed(0)} -> ${after[i].toFixed(0)}`);
  // a fast touch: the fish within reach go away from it within one second
  const q = SC.createPond(800, 600);
  const reachQ = near(q, x, y);
  SC.pondTouch(q, x, y, true);
  for (let k = 0; k < 60; k++) SC.pondStep(q, 1 / 60, []);
  const afterQ = dists(q, x, y);
  for (const [i, d] of reachQ) assert.ok(afterQ[i] > d + 25, `fish ${i}: ${d.toFixed(0)} -> ${afterQ[i].toFixed(0)}`);
  // a ring passing a fish: a flick (startled)
  const r = SC.createPond(800, 600);
  const f = r.fish[0];
  SC.pondTouch(r, f.x + 120, f.y, false);
  f.lure = 0;
  let flicked = false;
  for (let k = 0; k < 120; k++) {
    SC.pondStep(r, 1 / 60, []);
    if (f.ring) flicked = true;
  }
  assert.ok(flicked, 'the ring reached the fish and it flicked');
  // reduced motion: they turn to face the tap, but do not travel
  const s = SC.createPond(800, 600);
  const at = s.fish.map((g) => [g.x, g.y]);
  const angles = s.fish.map((g) => g.a);
  SC.pondTouch(s, x, y, false);
  for (let k = 0; k < 60; k++) SC.pondStep(s, 1 / 60, [], true);
  assert.deepEqual(s.fish.map((g) => [g.x, g.y]), at);
  assert.ok(s.fish.some((g, i) => Math.abs(g.a - angles[i]) > 0.1), 'they turn where they are');
});

test('the colour wind: a chosen colour for every swipe; leaves and petals ride the wind, capped, and fade; reduced motion keeps them still', () => {
  const k = SC.createWind(800, 600);
  k.colour = 2;
  for (let i = 0; i < 3; i++) assert.equal(SC.windStart(k, i, 10, 10).c, 2);
  k.colour = -1;
  k.mode = 'blaadjes';
  const r = SC.windStart(k, 9, 100, 300);
  assert.equal(r.bits, true);
  assert.ok(k.bits.length >= 5, 'a tap: a little puff');
  for (let x = 110; x < 700; x += 8) SC.windMove(k, 9, x, 300);
  SC.windEnd(k, 9);
  assert.ok(k.bits.length > 15 && k.bits.every((b) => b.shape === 'blad'));
  const xs = k.bits.map((b) => b.x);
  for (let s = 0; s < 60; s++) SC.windStep(k, 1 / 60);
  assert.ok(k.bits.filter((b, i) => b.x > xs[i]).length > k.bits.length / 2, 'they drift with the breeze');
  for (let s = 0; s < 60 * (SC.BIT_LIFE * 1.3); s++) SC.windStep(k, 1 / 60);
  assert.equal(k.bits.length, 0, 'all faded');
  assert.equal(k.ribbons.filter((q) => q.bits).length, 0);
  // capped
  k.mode = 'bloemen';
  for (let i = 0; i < 40; i++) {
    SC.windStart(k, 100 + i, 50, 50 + i * 10);
    for (let x = 60; x < 700; x += 8) SC.windMove(k, 100 + i, x, 50 + i * 10);
    SC.windEnd(k, 100 + i);
  }
  assert.ok(k.bits.filter((b) => !b.fast).length <= SC.MAX_BITS);
  assert.ok(k.bits.every((b) => b.shape === 'bloem'));
  // reduced motion: they only fade where they are
  const still = SC.createWind(800, 600);
  still.mode = 'blaadjes';
  SC.windStart(still, 1, 300, 300);
  const at = still.bits.map((b) => [b.x, b.y, b.rot]);
  for (let s = 0; s < 30; s++) SC.windStep(still, 1 / 60, true);
  assert.deepEqual(still.bits.map((b) => [b.x, b.y, b.rot]), at);
  assert.deepEqual(SC.WIND_MODES, ['linten', 'blaadjes', 'bloemen']);
});

test('the spade is a real spade: a scoop digs a hole the blade\'s shape and throws its sand beside it, none made or lost', () => {
  const t = T.createTray(90, 70);
  const before = T.totals(t).sand;
  const r = T.scoop(t, 30, 35);
  assert.ok(r.taken > 3, 'it took sand');
  assert.equal(r.side, 1);
  assert.ok(Math.abs(T.totals(t).sand - before) < 1e-6, 'none made or lost');
  assert.ok(t.h[35 * 90 + 30] < T.DEEP, 'a hole, down into the darker deep sand at its middle');
  assert.ok(r.hx > 30 + T.SCOOP_R * 1.5 && Math.abs(r.hy - 35) < 1e-9, 'the heap lies beside it, against its edge, to the right of a blade going up');
  const hx = Math.round(r.hx);
  assert.ok(t.h[35 * 90 + hx] > T.BASE + T.BAND_STEP, 'a heap beside the hole');
  // the heap is beside the hole, not round it as a finger's furrow: nothing heaped on its other side
  assert.ok(t.h[35 * 90 + Math.round(30 - T.SCOOP_R * 2.3)] <= T.BASE + 1e-6, 'nothing thrown to the other side');
  for (let k = 0; k < 300; k++) T.step(t);
  assert.ok(t.h[35 * 90 + 30] < T.BASE - T.BAND_STEP, 'the damp hole keeps its shape');
  assert.ok(Math.max(...[-1, 0, 1].map((d) => t.h[35 * 90 + hx + d])) > T.BASE + T.BAND_STEP, 'and so does its heap');
  assert.ok(Math.abs(T.totals(t).sand - before) < 1e-2, 'sliding keeps the sand');
  // scooped again it goes deeper, never through the floor
  const deep = t.h[35 * 90 + 30];
  for (let k = 0; k < 6; k++) T.scoop(t, 30, 35);
  assert.ok(t.h[35 * 90 + 30] < deep && t.h[35 * 90 + 30] >= T.FLOOR, 'deeper, down to the floor');
  // at the right edge it throws to the other side
  const e = T.createTray(90, 70);
  const re = T.scoop(e, 86, 35);
  assert.equal(re.side, -1, 'near the edge: thrown to the other side');
  assert.ok(re.hx < 86);
  // a blade going right throws its sand down the screen (across the blade), and through a shape it knocks it down
  const g = T.createTray(90, 70);
  T.shape(g, 50, 30, 'schelp');
  const rg = T.scoop(g, 50, 30, 1, 0);
  assert.ok(rg.hy > 30 + T.SCOOP_R && Math.abs(rg.hx - 50) < 1e-9, 'thrown across the blade');
  assert.equal(g.shapes.length, 0, 'the spade through a shape knocks it down');
  // the screen turned: the same holes, heaps and shapes, scaled
  const tt = T.createTray(90, 70);
  T.scoop(tt, 30, 35);
  T.shape(tt, 60, 30, 'zeester');
  const turned = T.resizeTray(tt, 70, 90);
  assert.ok(Math.abs(T.totals(turned).sand / (70 * 90) - T.totals(tt).sand / (90 * 70)) < 0.01, 'the same sand per cell');
  assert.ok(turned.h[Math.round(35 * 90 / 70) * 70 + Math.round(30 * 70 / 90)] < T.DEEP, 'the hole is there');
  assert.equal(turned.shapes.length, 1);
  assert.ok(Math.abs(turned.shapes[0].x - 60 * 70 / 90) < 1e-9, 'the starfish in its place');
});

test('the spade\'s shaded sand is drawn again wherever it changes: drawn tile by tile it equals a whole drawing, also after Weer rustig', () => {
  const t = T.createTray(70, 60);
  const sc = 3;
  const W = 70 * sc;
  const pix = new Uint32Array(W * 60 * sc);
  drawTray(t, pix, undefined, sc, null, 2);
  T.takeTiles(t);
  const byTiles = () => {
    for (const b of T.takeTiles(t)) drawTray(t, pix, b, sc, null, 2);
  };
  const whole = () => {
    const p = new Uint32Array(pix.length);
    drawTray(t, p, undefined, sc, null, 2);
    return p;
  };
  // a pixel off by more than a shade (a few levels in a channel); a light step of a slope change too small to count is fine
  const ch = (v, k) => (v >>> (k * 8)) & 255;
  const diff = (a, b, tol = 6) => a.reduce((n, v, i) => n + ([0, 1, 2].some((k) => Math.abs(ch(v, k) - ch(b[i], k)) > tol) ? 1 : 0), 0);
  for (let x = 10; x < 60; x += 4) {
    T.scoop(t, x, 30, 1, 0);
    T.step(t);
    byTiles();
  }
  for (let k = 0; k < 300 && t.active; k++) {
    T.step(t);
    byTiles();
  }
  assert.equal(diff(pix, whole()), 0, 'dug and settled');
  T.calm(t);
  for (let k = 0; k < 200 && t.active; k++) {
    T.step(t);
    byTiles();
  }
  assert.equal(diff(pix, whole(), 0), 0, 'after Weer rustig: no old shading left, not one pixel');
});

test('every scene but Kleurenwind has its friend inside the scene; laughing it keeps its box and its kind face', () => {
  for (const [w, h] of [[366, 640], [296, 380], [744, 820], [900, 700]]) {
    for (const act of ['strooien', 'graven', 'vijver', 'lichtjes']) {
      const p = SC.friendPlace(act, w, h);
      assert.ok(p && p.w > 30 && p.h > 20, `${act} ${w}x${h}`);
      const c = p.clip || { x: 0, y: 0, w, h };
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= w + 0.5 && c.y + c.h <= h + 0.5, `${act} ${w}x${h}: inside the scene`);
      // seen: at least half of it inside its clip
      const vis = Math.max(0, Math.min(p.x + p.w, c.x + c.w) - Math.max(p.x, c.x)) * Math.max(0, Math.min(p.y + p.h, c.y + c.h) - Math.max(p.y, c.y));
      assert.ok(vis > p.w * p.h * 0.5, `${act} ${w}x${h}: seen`);
    }
    assert.equal(SC.friendPlace('kleurenwind', w, h), null);
  }
  assert.equal(SC.friendPlace('strooien', 366, 640).kind, 'bol');
  assert.equal(SC.friendPlace('lichtjes', 366, 640).kind, 'bol-slaap');
  for (const kind of ['bol', 'bol-slaap', 'punt', 'blokje']) {
    const a = A.friendArt(kind);
    const b = A.friendArt(kind, 'blij');
    assert.deepEqual(b.box, a.box, `${kind}: the same box`);
    assert.notEqual(b.svg, a.svg, `${kind}: laughing looks different`);
    assert.match(b.svg, /#ff8fb1/i, `${kind}: a tongue, a kind laugh`);
    assert.doesNotMatch(b.svg, /NaN|undefined/);
  }
});

test('a sand shape is a picture over its wet sand: pressed again it takes the place, digging or raking its middle knocks it down', () => {
  assert.deepEqual(T.SHAPES, ['toren', 'taart', 'schelp', 'zeester']);
  assert.deepEqual(T.TOOLS, ['graven', 'harken', 'water'], 'the spade, the rake and the bucket; no castle');
  const t = T.createTray(80, 60);
  T.shape(t, 20, 20, 'toren');
  T.shape(t, 21, 21, 'schelp');
  assert.deepEqual(t.shapes.map((c) => c.kind), ['schelp'], 'one shape in one place: the new one');
  T.shape(t, 55, 35, 'taart');
  assert.equal(t.shapes.length, 2);
  T.shape(t, 40, 50, 'kasteel');
  assert.equal(t.shapes.at(-1).kind, 'toren', 'an unknown kind is a tower');
  for (let k = 0; k < 200; k++) T.step(t);
  assert.ok(t.h[35 * 80 + 55] > T.BASE + 1.0, 'its wet sand stands');
  T.dig(t, 55, 35);
  assert.equal(t.shapes.length, 2, 'dug through: knocked down');
  // the rake knocks a shape down too (one tine through its middle)
  T.shape(t, 60, 20, 'zeester');
  T.rake(t, 60, 20 - 1.5 * T.RAKE_GAP, 1, 0);
  assert.ok(!t.shapes.some((c) => c.kind === 'zeester'), 'raked: knocked down');
  for (let k = 0; k < 20; k++) T.shape(t, 5 + (k % 7) * 11, 8 + Math.floor(k / 7) * 22, T.SHAPES[k % 4], 4);
  assert.ok(t.shapes.length <= T.MAX_SHAPES);
  T.calm(t);
  for (let k = 0; k < 200 && t.active; k++) T.step(t);
  assert.equal(t.shapes.length, 0, 'Weer rustig takes them away');
});

test('the sand shapes are things: no face (no eyes, cheeks or mouth), each its own drawing', () => {
  const svgs = KINDS.map((k) => shapeSvg(k));
  assert.deepEqual(KINDS, T.SHAPES);
  assert.equal(new Set(svgs).size, KINDS.length);
  for (const svg of svgs) {
    assert.doesNotMatch(svg, /#ff8fb1/i, 'no cheeks');
    assert.doesNotMatch(svg, /<circle[^>]*fill="#28245c"/i, 'no ink dots (eyes)');
    const dots = [...svg.matchAll(/<circle[^>]*fill="(#[0-9a-f]{6})"/gi)].map((m) => m[1].toLowerCase());
    assert.ok(dots.every((c) => c === '#ffe2bd'), `only the starfish's light dots: ${dots}`);
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text|NaN|undefined/);
  }
  // the old castle with a face is gone, and nothing imports it
  const dir = new URL('../web/games/rusttafel/', import.meta.url);
  assert.throws(() => readFileSync(new URL('castle.js', dir)));
  for (const f of ['rusttafel.js', 'art.js', 'shapes.js']) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /castle\.js|EYES|CHEEK/, f);
});

test('the lights gather round a held finger, each to its nearest; let go they drift apart; with reduced motion they only glow', () => {
  const l = SC.createLights(800, 600);
  const a = { id: 1, x: 200, y: 300 };
  const b = { id: 2, x: 600, y: 300 };
  for (let k = 0; k < 180; k++) SC.lightsStep(l, 1 / 60, [a, b]);
  const near = (f) => l.lights.filter((p) => Math.hypot(p.x - f.x, p.y - f.y) < 110).length;
  assert.ok(near(a) >= 8 && near(b) >= 8, `${near(a)} ${near(b)}`);
  const held = near(a);
  for (let k = 0; k < 360; k++) SC.lightsStep(l, 1 / 60, []);
  assert.ok(near(a) < held / 2, `apart again: ${held} -> ${near(a)}`);
  assert.ok(l.lights.every((p) => p.owner === -1));
  const r = SC.createLights(800, 600);
  const at = r.lights.map((p) => [p.x, p.y]);
  for (let k = 0; k < 60; k++) SC.lightsStep(r, 1 / 60, [a], true);
  assert.deepEqual(r.lights.map((p) => [p.x, p.y]), at, 'reduced motion: still');
  assert.ok(r.lights.some((p) => p.glow > 0.5), 'but they glow');
});

test('the colour wind: each swipe the next colour, ribbons fade after the finger lifts, at most MAX_RIBBONS at once', () => {
  const k = SC.createWind(800, 600);
  for (let i = 0; i < 14; i++) {
    const r = SC.windStart(k, i, 10, 10 + i * 30);
    assert.equal(r.c, i % WIND_COLOURS.length);
    for (let x = 20; x < 400; x += 10) SC.windMove(k, i, x, 10 + i * 30);
    SC.windEnd(k, i);
  }
  assert.ok(k.ribbons.every((r) => r.pts.length <= SC.RIBBON_POINTS));
  for (let s = 0; s < 60 * (SC.RIBBON_FADE + 0.5); s++) SC.windStep(k, 1 / 60);
  assert.equal(k.ribbons.length, 0, 'all faded');
  // each colour its own pattern, and light colours (where they cross they multiply, like pigment)
  assert.equal(new Set(WIND_COLOURS.map((c) => c.pattern)).size, WIND_COLOURS.length);
  for (const c of WIND_COLOURS) {
    const v = [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16));
    assert.ok(Math.min(...v) > 100, `${c.id} is light`);
  }
});

test('the colour wind: a quick back-and-forth swipe turns on a corner, never on a cusp (no white wedge)', () => {
  // what ribbonPath draws, as a list of pieces from the pen's place
  const spine = (pts) => {
    const ops = [];
    let at = null;
    SC.ribbonPath({
      moveTo: (x, y) => (at = [x, y]),
      lineTo: (x, y) => (ops.push({ from: at, to: [x, y] }), (at = [x, y])),
      quadraticCurveTo: (cx, cy, x, y) => (ops.push({ from: at, c: [cx, cy], to: [x, y] }), (at = [x, y])),
    }, pts);
    return ops;
  };
  const k = SC.createWind(800, 600);
  SC.windStart(k, 1, 100, 300);
  // right, sharply back left (a few px lower), right again, then a soft bend
  for (let x = 114; x <= 394; x += 14) SC.windMove(k, 1, x, 300);
  for (let x = 380; x >= 128; x -= 14) SC.windMove(k, 1, x, 304);
  for (let x = 142; x <= 330; x += 14) SC.windMove(k, 1, x, 308);
  for (let a = 0.2; a < 1.6; a += 0.2) SC.windMove(k, 1, 330 + 120 * Math.sin(a), 308 + 120 * (1 - Math.cos(a)));
  const r = k.ribbons[0];
  const ops = spine(r.pts);
  const curves = ops.filter((o) => o.c);
  assert.ok(curves.length > 20, 'the ribbon is still a smooth curve');
  for (const { from, c, to } of curves) {
    const dot = (c[0] - from[0]) * (to[0] - c[0]) + (c[1] - from[1]) * (to[1] - c[1]);
    assert.ok(dot >= 0, `a quadratic piece turns back on itself (cusp) at ${c}`);
  }
  // both turns are corners on the finger's own turning point (the round join draws them)
  for (const turn of [[394, 300], [128, 304]]) {
    assert.ok(ops.some((o) => !o.c && o.to[0] === turn[0] && o.to[1] === turn[1]), `a corner at ${turn}`);
  }
  // the pieces join up end to end, from the first point to the last
  assert.deepEqual(ops[0].from, r.pts[0]);
  assert.deepEqual(ops.at(-1).to, r.pts.at(-1));
  // one point: still a dot
  assert.equal(spine([[5, 5]]).length, 1);
});

test('the soft sounds: one calm scale, at most CALM_VOICES at once', () => {
  assert.ok(CALM_SCALE.every((f, i) => i === 0 || f > CALM_SCALE[i - 1]));
  assert.ok(Math.max(...CALM_SCALE) < 1000, 'low and soft');
  const ends = Array.from({ length: CALM_VOICES }, () => 5);
  assert.equal(calmRoom(ends, 1), false);
  assert.equal(calmRoom(ends, 6), true);
});

test('the free part: Strooien with the first four colours and the Vijver; the rest in the full version', () => {
  assert.deepEqual(ACTIVITIES.filter((a) => !meta.isLocked({ activity: a }, false)), FREE_ACTIVITIES);
  for (const a of ACTIVITIES) assert.equal(meta.isLocked({ activity: a }, true), false);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((c) => meta.isLocked({ colour: c }, false)), [false, false, false, false, true, true, true, true]);
  assert.equal(meta.isLocked({ tool: 'lepel' }, false), true);
  assert.equal(meta.isLocked({ tool: 'fles' }, false), true);
  assert.equal(meta.isLocked({ tool: 'schud' }, false), false);
  assert.equal(meta.isLocked({ tool: 'lepel' }, true), false);
  assert.equal(meta.group, 'creative');
});

test('the pictures: our own, no ids, url(#), use, style or text', () => {
  const all = [tileSvg(), ...ACTIVITIES.map(activitySvg), ...S.SAND_COLOURS.map(swatchSvg), ...['lepel', 'schud', 'fles', 'graven', 'harken', 'water', ...T.SHAPES, 'rustig'].map(toolSvg), ...[null, ...S.BOTTLES].map(bottleSvg)];
  for (const svg of all) {
    assert.match(svg, /^<svg[^>]*aria-hidden="true"/);
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text|NaN|undefined/);
  }
});

test('the strings: in eight languages; calm words only; "du", "tu", "tú"; no ending on a placeholder', () => {
  const Tt = allStrings();
  const keys = Object.keys(Tt.nl).filter((k) => k.startsWith('rusttafel.') || k === 'games.rusttafel');
  assert.ok(keys.length > 40);
  for (const lang of LANGS) {
    for (const k of keys) assert.ok(Tt[lang][k], `${lang} ${k}`);
    for (const k of keys) assert.doesNotMatch(Tt[lang][k], /\b(fout|verloren|wrong|falsch|Sie|vous|usted|winnen|win)\b/, `${lang} ${k}`);
  }
  for (const k of keys) assert.doesNotMatch(Tt.fr[k], / [?!:;]/, `fr ${k}: a non-breaking space before ? ! : ;`);
  for (const lang of ['cs', 'tr']) for (const k of keys) assert.doesNotMatch(Tt[lang][k], /\}[\p{L}’']/u, `${lang} ${k}`);
  // every sand colour has its name in every language (Verf mengen's)
  for (const lang of LANGS) for (const pot of S.SAND_COLOURS) assert.ok(Tt[lang][`verf.c.${pot}`], `${lang} ${pot}`);
});

test('nothing is saved but the carer\'s two switches; they travel; no network, no clock of its own, no stars', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"rusttafel":{"sound":false,"soft":true}}}'));
  assert.deepEqual(out.games.rusttafel, { sound: false, soft: true });
  const src = readFileSync(new URL('../web/games/rusttafel/rusttafel.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /recordStars|saveProgress|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon/);
  const saves = [...src.matchAll(/saveGameOption\(meta\.id, '([a-z]+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(saves)].sort(), ['soft', 'sound']);
  for (const f of ['sand.js', 'tray.js', 'scenes.js', 'sand-draw.js', 'art.js', 'shapes.js', 'meta.js']) {
    const s = readFileSync(new URL(`../web/games/rusttafel/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /storage\.js|localStorage|fetch\(|XMLHttpRequest|Math\.random/, f);
  }
});
