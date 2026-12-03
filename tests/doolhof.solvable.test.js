// Completability (AGENTS.md, Hard rules; #148): every Egeltje round can be finished. Every menu
// round (each kind, tier and language, upright and sideways) and random rounds are played to the
// end through the game's own rules (stepHog, continueDir, stepCrows) by a child who walks the
// short way (pathDirection), with the crows stepping every other step. The word rounds are played
// until every word of every tier's list has been picked up at least once in each language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../web/games/doolhof/rules.js';

const LANGS = ['nl', 'en'];
const RANDOM = 40;

function playToEnd(s, where) {
  const budget = 40 * s.seq.length + 40;
  let steps = 0;
  while (!s.over && steps < budget) {
    let dir = R.pathDirection(s);
    assert.ok(dir, `${where}: no way to ${R.expected(s)}`);
    let auto = false;
    while (dir) {
      const e = R.stepHog(s, dir, { auto });
      steps++;
      if (steps % 2 === 0) R.stepCrows(s);
      if (e.type !== 'move') break;
      dir = R.continueDir(s, dir);
      auto = true;
    }
  }
  assert.ok(s.over, `${where}: not finished in ${budget} steps (${s.i} of ${s.seq.length})`);
  assert.equal(s.i, s.seq.length, `${where}: every letter picked up`);
}

for (const mode of R.MODES) {
  test(`${mode}: every menu round and ${RANDOM} random rounds per tier, language and orientation can be finished`, () => {
    for (const tier of R.TIER_IDS) {
      for (const lang of LANGS) {
        for (const landscape of [false, true]) {
          for (let r = 1; r <= R.ROUNDS_PER_TIER; r++) {
            const id = `${mode}-${tier}-${r}`;
            playToEnd(R.createRound({ mode, tier, lang, landscape, round: r, seed: R.roundSeed(id, lang, landscape) }), `${lang} ${id} ${landscape ? 'side' : 'up'}`);
          }
          for (let seed = 1; seed <= RANDOM; seed++) playToEnd(R.createRound({ mode, tier, lang, landscape, round: 0, seed: seed * 7919 }), `${lang} ${mode} ${tier} random ${seed}`);
        }
      }
    }
  });
}

test('word: every word of every tier is asked by some round, and that round can be finished', () => {
  for (const tier of R.TIER_IDS) {
    for (const lang of LANGS) {
      const left = new Set(R.wordList(lang, tier));
      for (let seed = 1; left.size && seed <= 3000; seed++) {
        const s = R.createRound({ mode: 'word', tier, lang, landscape: seed % 2 === 1, round: 0, seed: seed * 104729 });
        if (!s.words.some((w) => left.has(w.word))) continue;
        playToEnd(s, `${lang} word ${tier} seed ${seed}`);
        for (const w of s.words) left.delete(w.word);
      }
      assert.deepEqual([...left], [], `${lang} ${tier}: words no round asked`);
    }
  }
});
