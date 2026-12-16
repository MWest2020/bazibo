// Dutch and English (and Woordzoeker's live German without 'woorden-de-2') stay byte for byte as they were
// when the word games got their per-language alphabets (accents, Mark's assignment of 16 Dec 2026;
// docs/reference/words-de.md, docs/reference/words-fr.md): every round, puzzle and garden the five word games
// make from many seeds is hashed, and the hashes are the ones recorded from main before the change
// (tests/golden/words/nl-en.json, made by `UPDATE_GOLDEN=1 node --test tests/words-golden.test.js` on
// 60f4736). A change that moves one Dutch or English tile fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { MODES, TIER_IDS, makeRound, hashSeed } from '../web/games/letters/round.js';
import { WORDS, BUILD, EXAMPLES, CONFUSABLE, MIDDLE, ALSO_A_WORD, firstWords, middleWords, buildFor } from '../web/games/letters/words.js';
import * as zweeds from '../web/games/zweeds/rules.js';
import * as wz from '../web/games/woordzoeker/rules.js';
import { WORDS as SNAKE_WORDS, letterSequence } from '../web/games/slang/rules.js';
import { randomLevel, RANDOM_TIERS, WORDS_BY_TIER } from '../web/games/slang/generate.js';
import * as hog from '../web/games/doolhof/rules.js';

const FILE = new URL('./golden/words/nl-en.json', import.meta.url);
const h = (x) => createHash('sha256').update(JSON.stringify(x, (k, v) => (typeof v === 'function' ? undefined : v))).digest('hex').slice(0, 20);
const LANGS = ['nl', 'en'];

function fingerprints() {
  const out = {};
  // Letters: every kind, tier, language, case, list size and letters-45, 24 seeds each, and the lists
  for (const lang of LANGS) {
    out[`letters:lists:${lang}`] = h([WORDS[lang], BUILD[lang], EXAMPLES[lang], CONFUSABLE[lang], MIDDLE[lang], ALSO_A_WORD[lang]]);
    for (const mode of MODES) {
      for (const tier of TIER_IDS) {
        const rounds = [];
        for (const more of [false, true]) {
          rounds.push(firstWords(lang, tier, more), middleWords(lang, tier, more), buildFor(lang, tier, more));
          for (const upper of [false, true]) {
            for (const f45 of [false, true]) {
              for (let s = 0; s < 24; s++) rounds.push(makeRound({ mode, tier, lang, upper, more, f45, seed: hashSeed(`g:${lang}:${mode}:${tier}:${s}`), avoid: s % 4 === 3 ? ['zon', 'sun', 'kat', 'cat'] : [] }));
            }
          }
        }
        out[`letters:${mode}:${tier}:${lang}`] = h(rounds);
      }
    }
  }
  // Zweedse puzzel: the pools, 12 random puzzles per tier, and the first three menu seeds
  for (const lang of LANGS) {
    for (const tier of zweeds.TIER_IDS) {
      for (const more of [false, true]) {
        const ps = [zweeds.wordPool(tier, lang, more)];
        for (let s = 0; s < 12; s++) ps.push(zweeds.makePuzzle({ tier, lang, seed: hashSeed(`gz:${s}`), more, avoid: s % 3 === 2 ? ['zon', 'sun'] : [] }));
        for (let r = 1; r <= 3; r++) ps.push(zweeds.menuSeed(`${tier}-${r}`, lang, more));
        out[`zweeds:${tier}:${lang}:${more}`] = h(ps);
      }
    }
  }
  // Woordzoeker: Dutch, English and German (live with 'woorden-de'; the accents only come with 'woorden-de-2')
  for (const lang of [...LANGS, 'de']) {
    for (const tier of wz.TIER_IDS) {
      for (const more of [false, true]) {
        const ps = [wz.wordPool(tier, lang, more)];
        for (let s = 0; s < 10; s++) ps.push(wz.makePuzzle({ tier, lang, seed: hashSeed(`gw:${s}`), more, round: s % 2 ? null : 1 + (s % 6) }));
        for (let r = 1; r <= 6; r++) ps.push(wz.menuPuzzle(tier, r, lang, more));
        out[`woordzoeker:${tier}:${lang}:${more}`] = h(ps);
      }
    }
  }
  // Slangetje: the words, the fixed levels' letters and 40 random rounds per tier and mode
  const levels = JSON.parse(readFileSync(new URL('../web/games/slang/levels.json', import.meta.url), 'utf8'));
  const list = Array.isArray(levels) ? levels : levels.levels || Object.values(levels).flat();
  for (const lang of LANGS) {
    out[`slang:words:${lang}`] = h([Object.entries(SNAKE_WORDS).map(([id, w]) => [id, w.nl, w.en]), WORDS_BY_TIER]);
    out[`slang:levels:${lang}`] = h(list.filter((l) => l && l.words).map((l) => letterSequence(l, lang)));
    for (const tier of RANDOM_TIERS) {
      for (const mode of ['count', 'letters', 'colors']) {
        out[`slang:${mode}:${tier}:${lang}`] = h(Array.from({ length: 40 }, (_, s) => randomLevel(mode, tier, hashSeed(`gs:${s}`), lang)));
      }
    }
  }
  // Egeltje: the word lists and 20 gardens per kind, tier and language, upright and sideways
  for (const lang of LANGS) {
    for (const tier of hog.TIER_IDS) {
      for (const more of [false, true]) {
        const gs = [hog.wordList(lang, tier, more)];
        for (const mode of hog.MODES) {
          for (let s = 0; s < 20; s++) {
            const st = hog.createRound({ mode, tier, lang, seed: hashSeed(`gh:${s}`), landscape: s % 2 === 1, round: s % 4, more, avoid: s % 5 === 4 ? ['zon', 'sun'] : [] });
            gs.push({ seq: st.seq, words: st.words, tiles: st.tiles, crows: st.crows, maze: st.maze });
          }
        }
        out[`doolhof:${tier}:${lang}:${more}`] = h(gs);
      }
    }
  }
  return out;
}

const now = fingerprints();
if (process.env.UPDATE_GOLDEN) {
  mkdirSync(new URL('./golden/words/', import.meta.url), { recursive: true });
  writeFileSync(FILE, `${JSON.stringify(now, null, 1)}\n`);
}

test('Dutch and English word games (and Woordzoeker\'s live German) are exactly as before the accents', () => {
  const want = JSON.parse(readFileSync(FILE, 'utf8'));
  assert.deepEqual(Object.keys(now).sort(), Object.keys(want).sort(), 'the same things are fingerprinted');
  const changed = Object.keys(want).filter((k) => want[k] !== now[k]);
  assert.deepEqual(changed, [], 'these Dutch or English rounds changed');
});
