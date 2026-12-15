import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freeOnlyStrings, isFreeOnly, setFreeChoice } from '../web/js/free-only.js';
import { allStrings, addStrings } from '../web/js/i18n.js';
import { RELEASE } from '../web/js/release.js';
import * as store from '../web/js/storage.js';
import { payloadOf } from '../web/js/transfer.js';
import '../web/games/memory/strings.js';
import '../web/games/bubbels/strings.js';
import '../web/games/tekenen/strings.js';

// Alleen gratis spellen (#407; Mark's answer to the question in mail 1a27545f3edad678, default "gratis tonen ja"):
// in Onderdelen op het beginscherm a parent hides everything of the full version on this device, behind the release
// flag 'ouders-gratis'.

function fakeDoc() {
  const set = new Set();
  return { documentElement: { classList: { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) } } };
}

test('the release flag: live; set up in one place, only with the flag on and never in an app that sells nothing', () => {
  assert.ok(RELEASE['ouders-gratis'] === true || RELEASE['ouders-gratis'] === false, "live since Mark's \"alles mag live\" (15 Dec 2026), or false after a kill; never back to 'test'");
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /onlyFree: isOn\('ouders-gratis'\) && !isFreeOnly\(\) && !unlock\.builtIn \?/, 'the block only with the flag on, not in the iOS app that sells nothing');
  assert.match(main, /if \(isOn\('ouders-secties'\) && isOn\('ouders-gratis'\) && !isFreeOnly\(\) && !unlock\.builtIn\) \{\n\s+applyFreeChoice\(\);/, 'a stored choice does nothing with the flag off');
  assert.match(main, /freeChosen = store\.loadOnlyFree\(\) && !unlock\.owned;/, 'owned: nothing to hide');
  const offer = main.slice(main.indexOf('function offerUnlock('));
  assert.ok(offer.indexOf('if (freeChosen && !fromSettings) {') > 0 && offer.indexOf('if (freeChosen && !fromSettings) {') < offer.indexOf("if (unlock.kind === 'code') {"), 'no offer in the games while it is on, on the website too');
  assert.match(main, /offerUnlock\('', \{ fromSettings: true \}\)/, "Settings' own button still offers the full version");
  assert.match(main, /offerUnlock: \(lead\) => offerUnlock\(lead\)/, 'a game can never pass fromSettings');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /sections-free|Alleen gratis/, 'nothing of it ships in the HTML');
});

test('the choice hides the locks like the app that sells nothing, but keeps the words about buying', () => {
  const css = readFileSync(new URL('../web/css/style.css', import.meta.url), 'utf8');
  for (const sel of ['.free-choice .full-fold', '.free-choice .locked', '.free-choice .kleur-badge.lock', '.free-choice #btn-random-jump']) {
    assert.ok(css.includes(sel), `style.css hides ${sel}`);
  }
  assert.ok(!css.includes('.free-choice [data-sales]'), 'Plannen and the price stay: a parent can still buy');
});

test('on renames the end-of-free words, off puts every one back exactly', () => {
  const doc = fakeDoc();
  const tables = allStrings();
  const keep = JSON.stringify(tables);
  const over = freeOnlyStrings(tables);
  const some = Object.keys(over.nl).filter((k) => over.nl[k] !== tables.nl[k] && k !== 'teken.more');
  assert.ok(some.length >= 2, 'there are words to rename');
  assert.equal(isFreeOnly(doc), false);
  setFreeChoice(true, doc, { allStrings, addStrings });
  assert.equal(isFreeOnly(doc), true, 'the games see it as the free-only mode');
  assert.equal(doc.documentElement.classList.contains('free-only'), false, 'not the class that hides [data-sales]');
  for (const k of some) assert.equal(allStrings().nl[k], over.nl[k], k);
  setFreeChoice(true, doc, { allStrings, addStrings }); // twice on is once on: the words before stay the first ones
  setFreeChoice(false, doc, { allStrings, addStrings });
  assert.equal(isFreeOnly(doc), false);
  assert.equal(JSON.stringify(allStrings()), keep, 'every word back as it was');
});

test('stored on this device only, never in a transfer; a merge keeps a choice made meanwhile', () => {
  assert.equal(store.loadOnlyFree(), false, 'none = off');
  store.saveOnlyFree('ja');
  assert.equal(store.loadOnlyFree(), false, 'only a boolean is stored');
  store.saveOnlyFree(true);
  assert.equal(store.loadOnlyFree(), true);
  assert.equal('onlyFree' in payloadOf(store.snapshot()).settings, false, 'Voortgang overzetten does not carry it');
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en' }, purchase: {} };
  assert.equal('onlyFree' in store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: 'nl' } }, false).settings, false);
  assert.equal(store.mergeSaves(stored, { games: {}, settings: { onlyFree: true } }, false).settings.onlyFree, true);
  store.saveOnlyFree(false);
  assert.equal(store.loadOnlyFree(), false);
});

test('its words in every language', () => {
  for (const lang of ['nl', 'en', 'de']) {
    for (const k of ['sections.free.title', 'sections.free.text']) assert.ok(allStrings()[lang][k], `${lang} ${k}`);
  }
  assert.doesNotMatch(allStrings().de['sections.free.text'], /\bSie\b|\bIhnen\b/, 'du, never Sie');
});

test("Tekenen's Meer kleuren keeps its name, and Gevoelens' full album says so instead of a silent offer", () => {
  const doc = fakeDoc();
  const name = allStrings().nl['teken.more'];
  setFreeChoice(true, doc, { allStrings, addStrings });
  assert.equal(allStrings().nl['teken.more'], name);
  setFreeChoice(false, doc, { allStrings, addStrings });
  const extras = readFileSync(new URL('../web/games/gevoelens/extras.js', import.meta.url), 'utf8');
  assert.match(extras, /if \(owned \|\| isFreeChoice\(\)\) \{/);
});
