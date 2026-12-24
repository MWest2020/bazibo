// American English (flag 'en-us', web/js/en-us.js; Mark's mail of 24 Dec 2026: "aanpassen voor de amerikaanse
// markt", the default "apart"): US spelling and words on an en-US device, British English everywhere else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allStrings, setLang, setDeviceLangs, t, usEnglish } from '../web/js/i18n.js';
import { RELEASE, resolveFlags, useFlags } from '../web/js/release.js';
import { usSpelling, americanize, isUsDevice, US_LINES, BRITISH, britishSpelling } from '../web/js/en-us.js';
import { planText, keyOf } from '../web/js/voorlezen-clips.js';
import { digital, digLabel, alarmDisplay, label, isPm, TIERS } from '../web/games/klok/time.js';
import { stripHour } from '../web/games/klok/klok-kunst.js';
import { BRAND } from '../web/js/brand.js';

const ROOT = new URL('..', import.meta.url).pathname;
// every game's strings, as main.js loads them
for (const g of readdirSync(join(ROOT, 'web/games'))) {
  try {
    await import(`../web/games/${g}/strings.js`);
  } catch (e) {
    if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
  }
}
await import('../web/js/random.js');
const EN = allStrings().en;
const AMPM = ['a.m.', 'p.m.'];

test('only an en-US device is American: the first language decides', () => {
  assert.equal(isUsDevice(['en-US']), true);
  assert.equal(isUsDevice(['en-us']), true);
  assert.equal(isUsDevice(['en_US']), true);
  assert.equal(isUsDevice(['en-US', 'en']), true);
  assert.equal(isUsDevice(['nl-NL', 'nl', 'en-US', 'en']), false); // Chrome's default in the Netherlands: British
  assert.equal(isUsDevice(['es-US', 'en-US']), false);
  assert.equal(isUsDevice(['en-GB', 'en-US']), false);
  assert.equal(isUsDevice(['en']), false);
  assert.equal(isUsDevice(['en-AU']), false);
  assert.equal(isUsDevice(['en-CA']), false);
  assert.equal(isUsDevice(['nl-NL']), false);
  assert.equal(isUsDevice([]), false);
});

test('US spelling: whole words and word starts, case kept, never inside a {placeholder}', () => {
  assert.equal(usSpelling('Colour the colours in your favourite colour'), 'Color the colors in your favorite color');
  assert.equal(usSpelling('COLOUR'), 'COLOR');
  assert.equal(usSpelling('Great maths!'), 'Great math!');
  assert.equal(usSpelling('a grey cat in the centre'), 'a gray cat in the center');
  assert.equal(usSpelling('{colour} is grey'), '{colour} is gray');
  assert.equal(usSpelling('a greyhound'), 'a greyhound');
  assert.equal(usSpelling('Mum and the mummy'), 'Mom and the mummy');
  assert.equal(usSpelling('no change here'), 'no change here');
});

test("every US line names its British line exactly as it is now (change one, change both)", () => {
  for (const [key, [gb, us]] of Object.entries(US_LINES)) {
    assert.ok(key in EN, `${key}: no such English string`);
    assert.equal(EN[key], gb, `${key}: the British line changed; update its US line in web/js/en-us.js`);
    assert.notEqual(gb, us, `${key}: the US line is the same as the British one`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    assert.equal(ph(us), ph(gb), `${key}: the US line has other {placeholders}`);
  }
});

test('no British word reaches a US screen', () => {
  const left = [];
  for (const [key, gb] of Object.entries(EN)) {
    // German bins are named in English as the German ones (afval.de.*: shown only with 'afval-de' in German)
    if (key.startsWith('afval.de.')) continue;
    const us = americanize(key, gb);
    const m = us.replace(/\{\w+\}/g, "").match(BRITISH);
    if (m) left.push(`${key}: "${m[0]}" in "${us}"`);
  }
  assert.deepEqual(left, [], 'add a US line (web/js/en-us.js US_LINES) or a spelling for each');
});

test("t(): American English only with 'en-us' on, the app in English and an en-US device; British everywhere else", () => {
  useFlags(resolveFlags({ ...RELEASE, 'en-us': true }));
  try {
    setDeviceLangs(['en-US']);
    setLang('en');
    assert.equal(usEnglish(), true);
    assert.equal(t('games.afval'), 'Sort the Trash');
    assert.equal(t('aankleden.item.broek'), 'Pants');
    assert.match(t('meta.description'), /\bmath\b/);
    // another language on the same device: untouched
    setLang('nl');
    assert.equal(usEnglish(), false);
    assert.equal(t('games.afval'), allStrings().nl['games.afval']);
    // British device: British English
    setDeviceLangs(['en-GB']);
    setLang('en');
    assert.equal(usEnglish(), false);
    assert.equal(t('games.afval'), 'Sort the Rubbish');
    // flag off: British English on an en-US device too, exactly as before
    setDeviceLangs(['en-US']);
    useFlags(resolveFlags({ ...RELEASE, 'en-us': false }));
    assert.equal(usEnglish(), false);
    for (const key of Object.keys(US_LINES)) assert.equal(t(key), EN[key].replace(/\{brand\}/g, BRAND.name));
  } finally {
    setDeviceLangs([]);
    setLang('nl');
    useFlags(resolveFlags(RELEASE));
  }
});

test("Klok kijken on en-US: a.m. and p.m. instead of the 24-hour clock, the same times", () => {
  assert.equal(digital(14 * 60 + 25, { h24: true, ampm: AMPM }), '2:25 p.m.');
  assert.equal(digital(0, { h24: true, ampm: AMPM }), '12:00 a.m.');
  assert.equal(digital(12 * 60, { h24: true, ampm: AMPM }), '12:00 p.m.');
  assert.equal(digital(11 * 60 + 59, { h24: true, ampm: AMPM }), '11:59 a.m.');
  assert.equal(digital(23 * 60 + 5, { h24: true, ampm: AMPM }), '11:05 p.m.');
  // without ampm exactly as before
  assert.equal(digital(14 * 60 + 25, { h24: true }), '14:25');
  assert.equal(digLabel('later', 21 * 60 + 15, 'en', AMPM), '9:15 p.m.');
  assert.equal(digLabel('later', 21 * 60 + 15, 'en'), '21:15');
  assert.equal(digLabel('d2a', 21 * 60 + 15, 'en', AMPM), '09:15'); // 12-hour kinds keep their face
  assert.equal(alarmDisplay(6 * 60 + 30, true, AMPM), '6:30 a.m.');
  assert.equal(alarmDisplay(6 * 60 + 30, false, AMPM), '06:30');
  const t5 = Object.keys(TIERS).find((k) => TIERS[k].digital24);
  assert.equal(label(15 * 60, t5, 'en', AMPM), '3:00 p.m.');
  // every minute of the day is written once: the options can never show the same time twice
  const seen = new Set();
  for (let m = 0; m < 1440; m++) seen.add(digital(m, { h24: true, ampm: AMPM }));
  assert.equal(seen.size, 1440);
  assert.equal(isPm(12 * 60), true);
  assert.equal(isPm(0), false);
  assert.deepEqual([0, 6, 12, 18, 24].map((h) => stripHour(h, AMPM)), ['12', '6 a.m.', '12 p.m.', '6 p.m.', '12']);
  assert.deepEqual([0, 6, 12, 18, 24].map((h) => stripHour(h, null)), ['0', '6', '12', '18', '24']);
});

test('Winkeltje starts in dollars on en-US only when nothing was chosen', () => {
  const src = readFileSync(join(ROOT, 'web/games/winkel/winkel.js'), 'utf8');
  assert.match(src, /loadGameOption\(meta\.id, 'currency', usEnglish\(\) \? 'usd' : 'eur'\)/);
});

test("Voorlezen in American English: a same-sounding spelling finds the British clip, other words do not", () => {
  assert.equal(britishSpelling('Pick a color and tap a gray part in the center.'), 'Pick a colour and tap a grey part in the centre.');
  assert.equal(britishSpelling('Great math!'), 'Great math!'); // math and maths sound different: no clip borrowed
  const index = { s: { [keyOf('Pick a colour and tap a part')]: ['p', 0, 1], [keyOf('Sort the Rubbish')]: ['p', 1, 1] }, t: [] };
  assert.equal(planText('Pick a color and tap a part', index).missing, 1, 'without alt: as before');
  assert.equal(planText('Pick a color and tap a part', index, britishSpelling).missing, 0);
  assert.equal(planText('Sort the Trash', index, britishSpelling).missing, 1, 'other words: no British clip read for them');
});
