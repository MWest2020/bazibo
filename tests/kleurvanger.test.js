// Kleurvanger (Colour Catcher, ages 3-5): outdoor rules, sunlight AAA contrast, zero-sensor guard,
// drawing rules, save/transfer compatibility, and release flag checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { meta } from '../web/games/kleurvanger/meta.js';
import {
  COLOURS,
  COLOUR_IDS,
  FREE_COLOURS,
  LENGTH_IDS,
  MIN_COLOURS,
  PACE_IDS,
  cleanColours,
  colourById,
  durationSec,
  makeRound,
  phaseAt,
  stepStartMs,
  toggleColour,
} from '../web/games/kleurvanger/plan.js';
import { benchSvg, colourIconSvg, doneSvg, lengthSvg, paceSvg, restSvg, swatchSvg, tileSvg } from '../web/games/kleurvanger/art.js';
import { RELEASE, TEST, released, resolveFlags } from '../web/js/release.js';
import { encodeSave, decodeText } from '../web/js/transfer.js';
import { emptySave } from '../web/js/storage.js';

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('every outdoor colour meets >= 7:1 (WCAG AAA) sunlight contrast with a unique icon and musical chord', () => {
  assert.equal(COLOURS.length, 6);
  const icons = new Set();
  const chords = new Set();
  for (const c of COLOURS) {
    const r = ratio(c.bg, c.fg);
    assert.ok(r >= 7.0, `${c.id}: contrast ${r.toFixed(2)} < 7.0`);
    assert.ok(!icons.has(c.icon), `duplicate icon ${c.icon}`);
    icons.add(c.icon);
    const key = c.notes.join(',');
    assert.ok(!chords.has(key), `duplicate chord ${key}`);
    chords.add(key);
    assert.equal(colourById(c.id), c);
  }
});

test('colour selection: cleans unknown inputs, toggles cleanly, and never drops below two colours', () => {
  assert.deepEqual(cleanColours(undefined, FREE_COLOURS), FREE_COLOURS);
  assert.deepEqual(cleanColours(['groen'], FREE_COLOURS), FREE_COLOURS, 'fewer than MIN_COLOURS falls back');
  assert.deepEqual(cleanColours(['groen', 'oranje', 'blauw'], FREE_COLOURS), ['groen', 'blauw']);
  let cur = [...FREE_COLOURS];
  cur = toggleColour(cur, 'rood', FREE_COLOURS);
  assert.deepEqual(cur, ['groen', 'geel', 'blauw']);
  cur = toggleColour(cur, 'blauw', FREE_COLOURS);
  assert.deepEqual(cur, ['groen', 'geel']);
  // cannot remove below MIN_COLOURS
  assert.deepEqual(toggleColour(cur, 'groen', FREE_COLOURS), ['groen', 'geel']);
  // adding back keeps canonical order
  assert.deepEqual(toggleColour(cur, 'rood', FREE_COLOURS), ['groen', 'geel', 'rood']);
  assert.equal(MIN_COLOURS, 2);
});

test('makeRound: 200 seeds per length and pace, balanced, no immediate repeats, 1 to 5 minutes', () => {
  const counts = { short: 5, medium: 8, long: 12 };
  for (const length of LENGTH_IDS) {
    for (const pace of PACE_IDS) {
      for (let seed = 1; seed <= 200; seed++) {
        const pool = seed % 3 === 0 ? ['groen', 'geel'] : seed % 2 === 0 ? COLOUR_IDS : FREE_COLOURS;
        const r = makeRound({ length, pace, colours: pool, seed });
        assert.equal(r.steps.length, counts[length]);
        for (let i = 1; i < r.steps.length; i++) {
          assert.notEqual(r.steps[i], r.steps[i - 1], `repeat at ${i} (seed ${seed})`);
        }
        if (r.steps.length >= pool.length) {
          for (const c of pool) assert.ok(r.steps.includes(c), `missing ${c} in balanced round`);
        }
        const sec = durationSec(r);
        assert.ok(sec >= 60 && sec <= 300, `${length}/${pace}: ${sec}s outside 1-5 min`);
      }
    }
  }
});

test('phaseAt and stepStartMs: deterministic progression from ready through every colour and rest to done', () => {
  const r = makeRound({ length: 'short', pace: 'normal', colours: FREE_COLOURS, seed: 42 });
  assert.equal(phaseAt(r, 0).phase, 'ready');
  assert.equal(phaseAt(r, r.readyMs - 1).phase, 'ready');
  for (let i = 0; i < r.steps.length; i++) {
    const start = stepStartMs(r, i, 'find');
    const st = phaseAt(r, start);
    assert.equal(st.phase, 'find');
    assert.equal(st.index, i);
    assert.equal(st.colour, r.steps[i]);
    assert.equal(st.tickIndex, 0);
    // steady woodblock spacing (never speeds up)
    const mid = phaseAt(r, start + r.tickMs * 2 + 10);
    assert.equal(mid.tickIndex, 2);
    assert.ok(mid.progress > 0 && mid.progress < 1);
    if (i < r.steps.length - 1) {
      const rest = phaseAt(r, stepStartMs(r, i, 'rest'));
      assert.equal(rest.phase, 'rest');
      assert.equal(rest.index, i);
      assert.equal(rest.nextColour, r.steps[i + 1]);
    }
  }
  const done = phaseAt(r, r.totalMs);
  assert.equal(done.phase, 'done');
  assert.equal(done.progress, 1);
});

test('free vs full split: Short, Standard and four colours free; Long and two extra nature colours in full version', () => {
  assert.equal(meta.isLocked({ length: 'short' }, false), false);
  assert.equal(meta.isLocked({ length: 'medium' }, false), false);
  assert.equal(meta.isLocked({ length: 'long' }, false), true);
  assert.equal(meta.isLocked({ length: 'long' }, true), false);
  for (const c of FREE_COLOURS) assert.equal(meta.isLocked({ colour: c }, false), false, c);
  for (const c of ['oranje', 'bruin']) {
    assert.equal(meta.isLocked({ colour: c }, false), true, c);
    assert.equal(meta.isLocked({ colour: c }, true), false, c);
  }
});

test('ZERO sensors, mic, camera, GPS, network or raw browser storage anywhere in web/games/kleurvanger/', () => {
  const dir = new URL('../web/games/kleurvanger/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 6);
  const forbidden = /getUserMedia|mediaDevices|geolocation|DeviceMotion|DeviceOrientation|Accelerometer|Gyroscope|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|speechSynthesis/i;
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    assert.doesNotMatch(src, forbidden, `${f} must not touch sensors, network or raw storage`);
  }
});

test('all SVGs keep Bazibo drawing rules: aria-hidden, no ids, url(#), style, <use or <text', () => {
  const svgs = [
    tileSvg(),
    benchSvg(),
    restSvg(),
    doneSvg(),
    ...COLOUR_IDS.map((id) => colourIconSvg(id)),
    ...COLOUR_IDS.map((id) => swatchSvg(id)),
    ...LENGTH_IDS.map((id) => lengthSvg(id)),
    ...PACE_IDS.map((id) => paceSvg(id)),
  ];
  for (const svg of svgs) {
    assert.match(svg, /^<svg [^>]*aria-hidden="true"/);
    assert.doesNotMatch(svg, /\sid=|url\(#|style=|<use|href=|<text/);
  }
});

test('choices and howSeen survive Voortgang overzetten round-trip', async () => {
  const save = emptySave();
  save.games.kleurvanger = { lastLength: 'short', lastPace: 'normal', lastColours: ['groen', 'geel', 'blauw'], howSeen: { how: true } };
  const back = await decodeText(await encodeSave(save));
  assert.deepEqual(back.games.kleurvanger, save.games.kleurvanger);
});

test("release flags: kleurvanger and sectie-buitenspelen are 'test' (hidden from players, shown on acceptance)", () => {
  assert.ok(RELEASE.kleurvanger === TEST || RELEASE.kleurvanger === false);
  assert.ok(RELEASE['sectie-buitenspelen'] === TEST || RELEASE['sectie-buitenspelen'] === false);
  assert.equal(released('kleurvanger', resolveFlags(RELEASE, false)), false);
  assert.equal(released('sectie-buitenspelen', resolveFlags(RELEASE, false)), false);
  if (RELEASE.kleurvanger === TEST) assert.equal(released('kleurvanger', resolveFlags(RELEASE, true)), true);
  if (RELEASE['sectie-buitenspelen'] === TEST) assert.equal(released('sectie-buitenspelen', resolveFlags(RELEASE, true)), true);
});
