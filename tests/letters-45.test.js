// Letters for 4-5 (release flag letters-45; Mark's mail of 8 Dec 2026: "Tik dezelfde letter is stom.
// mijn vierjarige lacht er zelfs om. Wat wel kan... met welke letter begint dit? Of de kleine letter
// zoeken"): with `f45` "tap the letter" never shows the same letter again: every question is a capital
// and its small letter (the other way round with the capitals option). The tests pass `f45` themselves,
// so they hold whatever the flag says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRound, hashSeed, tapGlyphs, TIER_IDS, TAP_CASE, TAP_CASE_45, ROUND_LEN } from '../web/games/letters/round.js';
import { caseClash } from '../web/games/letters/words.js';
import { RELEASE } from '../web/js/release.js';
import { readFileSync } from 'node:fs';

test('the flag is a kill-switch line (true, false or test)', () => {
  assert.ok([true, false, 'test'].includes(RELEASE['letters-45']));
});

test('with letters-45 every tap question is a capital and its small letter, in every tier and both cases', () => {
  assert.deepEqual(Object.keys(TAP_CASE_45), [...TIER_IDS]);
  for (const tier of TIER_IDS) {
    for (const upper of [false, true]) {
      for (let s = 0; s < 120; s++) {
        const qs = makeRound({ mode: 'tap', tier, lang: 'nl', upper, f45: true, seed: hashSeed(`45:${tier}:${upper}:${s}`) });
        assert.equal(qs.length, ROUND_LEN.tap);
        for (const q of qs) {
          assert.equal(q.cross, true, `${tier} ${q.letter}: the same letter again`);
          assert.ok(q.options.includes(q.letter), `${tier} ${q.letter}: its tile is there`);
          const g = tapGlyphs(q, upper);
          assert.notEqual(g.big, g.tiles[q.options.indexOf(q.letter)], `${tier} ${q.letter}: drawn the same as its tile`);
          // a capital I never next to a small l (the same stroke)
          for (const c of caseClash(q.letter)) assert.ok(!q.options.includes(c), `${tier} ${q.letter} next to ${c}`);
        }
      }
    }
  }
});

test('without the flag, and in the other kinds of round, nothing changes', () => {
  assert.equal(TAP_CASE.t1, 'same');
  for (const mode of ['tap', 'first', 'middle', 'build']) {
    for (const tier of TIER_IDS) {
      const seed = hashSeed(`same:${mode}:${tier}`);
      const off = makeRound({ mode, tier, lang: 'en', seed });
      assert.deepEqual(makeRound({ mode, tier, lang: 'en', seed, f45: false }), off);
      if (mode !== 'tap') assert.deepEqual(makeRound({ mode, tier, lang: 'en', seed, f45: true }), off, `${mode} ${tier}`);
    }
  }
});

test('the menu with letters-45: Beginletter first, the new names and 4-5 on every tier (letters.js)', () => {
  const src = readFileSync(new URL('../web/games/letters/letters.js', import.meta.url), 'utf8');
  assert.match(src, /isOn\('letters-45'\)/);
  assert.match(src, /\['first', 'tap', 'middle', 'build'\]/);
  const strings = readFileSync(new URL('../web/games/letters/strings.js', import.meta.url), 'utf8');
  assert.match(strings, /'letters\.mode\.firstSub45': 'met welke letter begint dit\?'/);
  assert.match(strings, /'letters\.mode\.tap45': 'Kleine letter zoeken'/);
});
