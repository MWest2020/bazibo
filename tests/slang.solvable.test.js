// Completability (AGENTS.md, Hard rules; #148): every Slangetje round can be eaten up. Every level of
// levels.json (both languages, upright and sideways, full and compact boards) and 60 random rounds
// per kind, tier and language from the generator (generate.js) are played through the game's own
// rules (turn, step) by a careful child (pathDirection) without a single mistake or bump. The
// letters rounds are played until every word of every tier has been eaten at least once.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRound, turn, step, total, pathDirection, canCompact, START_LENGTH, MODES } from '../web/games/slang/rules.js';
import { randomLevel, RANDOM_TIERS, WORDS_BY_TIER, mulberry32 } from '../web/games/slang/generate.js';

const LEVELS = JSON.parse(readFileSync(new URL('../web/games/slang/levels.json', import.meta.url), 'utf8'));
const LANGS = ['nl', 'en'];
const RANDOM = 60;

function eatUp(level, { lang, landscape = false, compact = false, seed = 1 }, where) {
  const rng = mulberry32(seed);
  const s = createRound(level, { lang, rng, landscape, compact });
  assert.ok(s.items.length > 0, `${where}: nothing on the board`);
  let steps = 0;
  while (!s.over && steps < 4000) {
    const d = pathDirection(s);
    assert.ok(d, `${where}: no safe move at step ${steps}`);
    turn(s, d) || (s.started = true);
    step(s, rng);
    steps++;
  }
  assert.equal(s.over, 'done', `${where}: ended ${s.over} after ${steps} steps (${s.idx}/${total(s)})`);
  assert.equal(s.mistakes, 0, `${where}: mistakes`);
  assert.equal(s.snake.length, START_LENGTH + total(s), `${where}: one longer per bite`);
}

test('every level of levels.json can be eaten up, in both languages, both orientations, full and compact', () => {
  for (const l of LEVELS) {
    for (const lang of LANGS) {
      for (const [landscape, compact] of [[false, false], [true, false], [false, true], [true, true]]) {
        if (compact && !canCompact(l)) continue;
        eatUp(l, { lang, landscape, compact, seed: l.id }, `level ${l.id} ${lang} ${landscape ? 'side' : 'up'}${compact ? ' compact' : ''}`);
      }
    }
  }
});

for (const mode of MODES) {
  test(`${mode}: ${RANDOM} random rounds per tier and language can be eaten up`, () => {
    for (const tier of RANDOM_TIERS) {
      for (const lang of LANGS) {
        for (let k = 1; k <= RANDOM; k++) {
          const seed = k * 2654435761;
          eatUp(randomLevel(mode, tier, seed), { lang, landscape: k % 2 === 0, seed: k }, `${lang} ${mode} ${tier} random ${k}`);
        }
      }
    }
  });
}

test('letters: every word of every tier is asked by some random round, and that round can be eaten up', () => {
  for (const tier of RANDOM_TIERS) {
    const left = new Set(WORDS_BY_TIER[tier]);
    for (let k = 1; left.size && k <= 3000; k++) {
      const level = randomLevel('letters', tier, k * 40503);
      if (!level.words.some((w) => left.has(w))) continue;
      for (const lang of LANGS) eatUp(level, { lang, landscape: k % 2 === 0, seed: k }, `${lang} letters ${tier} seed ${k}`);
      for (const w of level.words) left.delete(w);
    }
    assert.deepEqual([...left], [], `${tier}: words no round asked`);
  }
});
