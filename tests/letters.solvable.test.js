// Completability (AGENTS.md, Hard rules; #148): every Letters round can be finished. Every question
// of every menu round (both languages, small letters and capitals) and of 300 random rounds per kind,
// tier and language is played through the game's own rules: the answer is among the tiles exactly
// once, and a word to build can be laid letter by letter from its tiles with nextLetterOk. The random
// rounds together ask every word of every list, so no word of the word bank is left untried.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, TIER_IDS, ROUNDS_PER_TIER, ROUND_LEN, makeRound, hashSeed, nextLetterOk } from '../web/games/letters/round.js';
import { buildFor, firstWords, middleWords } from '../web/games/letters/words.js';

const LANGS = ['nl', 'en', 'de']; // German: the words of the release flag woorden-de-2 (letters/words-de.js)
const RANDOM = 300;

/** Play one question by the rules; returns the word it asked (or the letter, for tap). */
function play(q, mode, where) {
  if (mode === 'build') {
    const tiles = [...q.tiles];
    const placed = [];
    while (placed.length < q.word.length) {
      const k = tiles.findIndex((l) => nextLetterOk(q.word, placed, l));
      assert.ok(k >= 0, `${where}: no tile for letter ${placed.length + 1} of ${q.word} in ${q.tiles}`);
      placed.push(tiles.splice(k, 1)[0]);
    }
    assert.equal(placed.join(''), q.word, where);
    return q.word;
  }
  const answer = mode === 'tap' ? q.letter : mode === 'first' ? q.word[0] : q.word[q.at];
  assert.equal(q.letter, answer, `${where}: the asked letter`);
  assert.equal(q.options.filter((o) => o === answer).length, 1, `${where}: ${answer} once among ${q.options}`);
  return mode === 'tap' ? q.letter : q.word;
}

const want = (mode, tier, lang, more = false) =>
  mode === 'first' ? firstWords(lang, tier, more).map(([w]) => w) : mode === 'middle' ? middleWords(lang, tier, more).map(([w]) => w) : mode === 'build' ? [...buildFor(lang, tier, more)] : null;

// with the release flag letters-meer (`more`, the bigger word lists) and without
for (const more of [false, true]) for (const mode of MODES) {
  test(`${mode}${more ? ', letters-meer' : ''}: every menu round and ${RANDOM} random rounds per tier and language can be finished, every word asked`, () => {
    for (const tier of TIER_IDS) {
      for (const lang of LANGS) {
        const asked = new Set();
        let recent = [];
        for (const upper of [false, true]) {
          for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
            const id = `${mode}-${tier}-${r}`;
            // the menu rounds also as letters-45 makes them (tap: a capital and its small letter)
            for (const f45 of [false, true]) {
            const qs = makeRound({ mode, tier, lang, upper, more, f45, seed: hashSeed(`letters:${lang}:${id}`) });
            assert.equal(qs.length, ROUND_LEN[mode], id);
            qs.forEach((q, i) => asked.add(play(q, mode, `${lang} ${id}${upper ? ' caps' : ''}${f45 ? ' 45' : ''} q${i + 1}`)));
            }
          }
        }
        for (let s = 1; s <= RANDOM; s++) {
          // a random or fresh round as the game makes it: with letters-meer the session's words last
          const qs = makeRound({ mode, tier, lang, upper: s % 2 === 0, more, f45: s % 3 === 0, avoid: more ? [...recent] : [], seed: hashSeed(`random:${lang}:${mode}:${tier}:${s}`) });
          if (more) recent = [...recent.filter((w) => !qs.some((q) => q.word === w)), ...qs.map((q) => q.word).filter(Boolean)].slice(-20);
          qs.forEach((q, i) => asked.add(play(q, mode, `${lang} ${mode} ${tier} random ${s} q${i + 1}`)));
        }
        const all = want(mode, tier, lang, more);
        if (all) assert.deepEqual(all.filter((w) => !asked.has(w)), [], `${lang} ${mode} ${tier}: words never asked`);
      }
    }
  });
}
