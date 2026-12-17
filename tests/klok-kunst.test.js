// Klok kijken, the pictures redrawn behind 'klok-kunst' (Mark, 16 Dec 2026: "Die images zijn wat simplistisch").
// Off, every picture is what art.js always drew; on, klok-kunst.js draws them with the same viewBoxes, ids and
// classes, so the game (dragging, setHands, the hint, the ringing bells) works the same with either.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE, useFlags, released, resolveFlags } from '../web/js/release.js';
import * as A from '../web/games/klok/art.js';
import * as K from '../web/games/klok/klok-kunst.js';
import { MODES, HOUR_REACH, DAY_ACTIVITIES } from '../web/games/klok/time.js';
import { tilePictures } from '../tools/gen-tile-art.mjs';

const read = (f) => readFileSync(new URL(`../web/games/klok/${f}`, import.meta.url), 'utf8');
const TIMES = [0, 3 * 60, 7 * 60 + 30, 10 * 60 + 10, 12 * 60 + 45, 21 * 60 + 22];

/** Every picture art.js draws, with the flag on or off. */
function all(on) {
  useFlags({ ...RELEASE, 'klok-kunst': on });
  try {
    const out = {};
    for (const t of TIMES) {
      out[`clock ${t}`] = A.clockSvg(t, { id: 'kc' });
      out[`clock ${t} day`] = A.clockSvg(t, { id: 'kc', dayPart: true });
      out[`small ${t}`] = A.clockSvg(t, { small: true, dayPart: true });
    }
    for (const m of MODES) out[`mode ${m}`] = A.modeSvg(m);
    for (const id of A.ACTIVITY_IDS) out[`act ${id}`] = A.activitySvg(id);
    out.digital = A.digitalSvg('07:30', { blink: true, labels: ['uur', 'minuten'] });
    out.alarm = A.alarmClockSvg('14:25', { labels: ['uur', 'minuten'] });
    out.strip = A.dayStripSvg({ part: 'morning', marks: [{ t: 8 * 60, text: '08:00', good: true }] });
    out.day = A.dayPartSvg(true);
    out.night = A.dayPartSvg(false);
    out.tile = A.tileSvg();
    return out;
  } finally {
    useFlags(null);
  }
}

// 'test' from 16 Dec 2026, live on Mark's "Fix die drie en mag live." (mail of 17 Dec 2026, 07:55): true, or false
// after a kill (promote.yml), never back to 'test'
test("release flag: klok-kunst is live (true), or false after a kill; never 'test' again", () => {
  assert.ok([true, false].includes(RELEASE['klok-kunst']));
  if (RELEASE['klok-kunst'] === true) {
    assert.equal(released('klok-kunst'), true);
    assert.equal(resolveFlags(RELEASE, false)['klok-kunst'], true, 'on for players and in the apps');
  }
  assert.match(readFileSync(new URL('../docs/reference/release-flags.md', import.meta.url), 'utf8'), /`'klok-kunst'`/);
});

test('every picture changes with the flag on, and the flag off draws none of the new ones', () => {
  const off = all(false);
  const on = all(true);
  for (const k of Object.keys(off)) assert.notEqual(on[k], off[k], `${k}: redrawn`);
  const fresh = new Set(Object.values(K.SCENES));
  for (const [k, svg] of Object.entries(off)) for (const scene of fresh) assert.ok(!svg.includes(scene), `${k}: a new scene with the flag off`);
});

test('the home tile is the redrawn alarm clock whatever the flag says (tools/gen-tile-art.mjs draws it with the flag on)', () => {
  useFlags({ ...RELEASE, 'klok-kunst': true });
  const tile = A.tileSvg();
  const alarm = A.clockSvg(10 * 60 + 10, { cls: 'klok-tile-svg' });
  const small = A.clockSvg(10 * 60 + 10, { small: true, cls: 'klok-tile-svg' });
  useFlags(null);
  assert.equal(tile, alarm, 'the redrawn alarm clock with its bells, not the small answer clock');
  assert.notEqual(tile, small);
  assert.equal(tilePictures().klok, tile);
  assert.ok(readFileSync(new URL('../web/js/tile-art.js', import.meta.url), 'utf8').includes(JSON.stringify(tile)), 'web/js/tile-art.js made again (npm run tiles)');
});

test('the new pictures keep the viewBoxes, ids and classes the game relies on', () => {
  const off = all(false);
  const on = all(true);
  const box = (s) => s.match(/viewBox="([^"]+)"/)[1];
  for (const k of Object.keys(off).filter((x) => x !== 'day' && x !== 'night')) assert.equal(box(on[k]), box(off[k]), `${k}: the same viewBox`);
  for (const t of TIMES) {
    const s = on[`clock ${t} day`];
    for (const sel of ['id="kc-hour"', 'id="kc-minute"', 'class="klok-hand hour"', 'class="klok-hand minute"', 'class="hit"', 'klok-daypart-slot', 'klok-daypart"']) assert.ok(s.includes(sel), `${t}: ${sel}`);
    assert.ok(!on[`small ${t}`].includes(' id="'), 'small clocks have no ids');
  }
  for (const k of ['digital', 'alarm']) {
    assert.match(on[k], /klok-dig-part hour/);
    assert.match(on[k], /klok-dig-part minute/);
    assert.match(on[k], /class="klok-colon/);
  }
  assert.match(on.digital, /klok-colon blink/);
  assert.match(on.alarm, /klok-bell left/);
  assert.match(on.alarm, /klok-bell right/);
  assert.match(on.strip, /class="klok-strip-part" data-part="morning"/);
  assert.match(on.day, /data-day="1"/);
  assert.match(on.night, /data-day="0"/);
});

test('drawings in code: no url(#), <use>, style attributes or scripts; words only where art.js had them', () => {
  const on = all(true);
  for (const [k, s] of Object.entries(on)) {
    assert.doesNotMatch(s, /url\(#|<use\b|\sstyle=|<script|<image\b|href=/, k);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(ids.every((id) => id === 'kc-hour' || id === 'kc-minute'), `${k}: ids ${ids}`);
  }
  for (const id of A.ACTIVITY_IDS) assert.doesNotMatch(on[`act ${id}`], /<text/, `${id}: no words in a scene (the old bed had zzz)`);
  for (const m of MODES) assert.doesNotMatch(on[`mode ${m}`], /<text/, `${m}: the question mark is drawn`);
  const ids = [...new Set([...A.ACTIVITY_IDS, ...DAY_ACTIVITIES.map((a) => a.id)])];
  assert.deepEqual(Object.keys(K.SCENES).sort(), ids.sort(), 'a scene for every activity, old and new, and nothing else');
  for (const [id, svg] of Object.entries(K.SCENES)) assert.doesNotMatch(svg, /<text|url\(#|<use\b|\sstyle=|\sid=/, `${id}: no words, ids or references in a scene`);
});

test("Dagritme's fifteen scenes (Mark, 17 Dec 2026: \"10 tekeningen waarvan 4 hetzelfde?\"): each its own picture on the disc", () => {
  const scenes = DAY_ACTIVITIES.map((a) => K.SCENES[a.id]);
  assert.equal(new Set(scenes).size, DAY_ACTIVITIES.length, 'no two activities share a picture');
  useFlags({ ...RELEASE, 'klok-kunst': true });
  try {
    for (const a of DAY_ACTIVITIES) {
      const svg = A.activitySvg(a.id);
      assert.match(svg, /viewBox="0 0 80 72"/, a.id);
      assert.match(svg, /<circle cx="40" cy="36" r="33"/, `${a.id}: the disc the smoke test looks for`);
    }
  } finally {
    useFlags(null);
  }
});

test('the hands: the hour leaf stays inside the grip of time.js and short of the numbers, the minute arrow reaches the marks', () => {
  for (const [size, h] of Object.entries(K.HANDS)) {
    assert.ok(h.hour < HOUR_REACH, `${size}: the hour hand (${h.hour}) inside HOUR_REACH ${HOUR_REACH}`);
    assert.ok(h.hour <= h.numbers - 10, `${size}: the hour tip stays short of the numbers`);
    assert.ok(h.minute >= h.numbers + 20, `${size}: the minute hand reaches past the numbers to the marks`);
  }
  useFlags({ ...RELEASE, 'klok-kunst': true });
  const s = A.clockSvg(0, { id: 'kc' });
  useFlags(null);
  // pointing at 12 the tips are at y = 100 - reach
  assert.match(s.match(/class="klok-hand hour"[^]*?<\/g>/)[0], new RegExp(` 100 ${100 - K.HANDS.big.hour} `));
  assert.match(s.match(/class="klok-hand minute"[^]*?<\/g>/)[0], new RegExp(`L100 ${100 - K.HANDS.big.minute} `));
});

test('klok-kunst.js: no network, storage, clock or run-time imports; in the worker and imported only by art.js', () => {
  const src = read('klok-kunst.js');
  assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|indexedDB|setInterval|setTimeout|console\.log)\b/);
  assert.doesNotMatch(src, /\bimport\s*\(/);
  assert.match(readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8'), /'games\/klok\/klok-kunst\.js'/);
  assert.match(read('art.js'), /from '\.\/klok-kunst\.js'/);
  // klok.js reads the flag (Dagritme's rounds in three parts come with the new pictures) but never imports the drawings
  assert.doesNotMatch(read('klok.js'), /klok-kunst\.js/);
  assert.match(read('klok.js'), /makeRound\(\{[^}]*dayParts: isOn\('klok-kunst'\)/);
});
