// The German lexicon (web/games/letters/lexicon-de.js), its clues (zweeds/clues-de.js) and the German
// word lists the word games take from it (letters/words-de.js, the release flag woorden-de-2;
// docs/reference/words-de.md): the rules a row keeps, the tiers, the counts, and that every word game can
// be played in German with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { LEXICON_DE, CATEGORIES_DE, AGES_DE, BLOCKLIST_DE, BLOCKED_PARTS_DE, LOANWORDS_DE, spellTierDe, pictureWordOf } from '../web/games/letters/lexicon-de.js';
import { CLUES_DE } from '../web/games/zweeds/clues-de.js';
import { DE_PICTURE_WORDS, DE_BUILD, DE_LONG, EXAMPLES_DE, CONFUSABLE_DE, SLANG_DE } from '../web/games/letters/words-de.js';
import { BANK, BANK_MORE, DE_BANK, DE_BANK_MORE, BLOCKLIST, BLOCKED_PARTS, gapsOf, oddStart } from '../web/games/letters/bank.js';
import { FIRST_DE, MIDDLE_DE } from '../web/games/letters/pairs-de.js';
import { makeRound, roundWords, ROUND_LEN } from '../web/games/letters/round.js';
import { exampleOf, firstWords, middleWords, buildFor, pictureOf } from '../web/games/letters/words.js';
import { wordPool, makePuzzle, menuSeed, TIER_IDS, ROUNDS_PER_TIER, tierOf, problems } from '../web/games/zweeds/rules.js';
import { WORDS as SNAKE_WORDS, letterSequence, spellable } from '../web/games/slang/rules.js';
import { randomLevel, RANDOM_TIERS } from '../web/games/slang/generate.js';
import { wordList } from '../web/games/doolhof/rules.js';
import { hiddenForLang, DE_WORDS_READY_2 } from '../web/js/games.js';
import { RELEASE } from '../web/js/release.js';

const ROOT = new URL('..', import.meta.url);
const PICTURES = new Set([...BANK, ...BANK_MORE].map(([pic]) => pic));
const blocked = new Set([...BLOCKLIST, ...BLOCKLIST_DE]);
// the hurtful words that are never part of a word either (the rest are whole words only)
const PARTS = [...BLOCKED_PARTS, ...BLOCKED_PARTS_DE];

test('every row: a German noun, its article, plural, age, spelling tier, category and picture', () => {
  for (const r of LEXICON_DE) {
    const [word, art, plural, age, spell, cat, pic, picPl] = r;
    assert.ok(r.length === 7 || r.length === 8, `${word}: ${r.length} fields`);
    assert.match(word, /^[A-ZÄÖÜ][a-zäöüß]*(-[A-ZÄÖÜ][a-zäöüß]*)?$/, `${word}: letters`);
    assert.ok(['der', 'die', 'das'].includes(art), `${word}: article ${art}`);
    assert.ok(plural === null || /^[A-ZÄÖÜ][a-zäöüß]*(-[A-ZÄÖÜ][a-zäöüß]*)?$/.test(plural), `${word}: plural ${plural}`);
    assert.ok(age in AGES_DE, `${word}: age ${age}`);
    assert.equal(spell, spellTierDe(word), `${word}: spelling tier`);
    assert.ok(CATEGORIES_DE.includes(cat), `${word}: category ${cat}`);
    assert.ok(pic === null || PICTURES.has(pic), `${word}: picture ${pic}`);
    if (r.length === 8) assert.ok(picPl === true && pic && plural, `${word}: a picture of several needs a plural`);
  }
});

test('no word twice, no picture twice, about a thousand words over both ages and every category', () => {
  const words = LEXICON_DE.map((r) => r[0].toLowerCase());
  assert.equal(new Set(words).size, words.length, 'a word twice');
  const pics = LEXICON_DE.map((r) => r[6]).filter(Boolean);
  assert.equal(new Set(pics).size, pics.length, 'a picture twice');
  assert.ok(LEXICON_DE.length >= 1000, `${LEXICON_DE.length} words`);
  for (const age of [1, 2]) assert.ok(LEXICON_DE.filter((r) => r[3] === age).length >= 300, `age ${AGES_DE[age]}`);
  for (const cat of CATEGORIES_DE) assert.ok(LEXICON_DE.filter((r) => r[5] === cat).length >= 10, cat);
  for (const tier of [1, 2, 3, 4]) assert.ok(LEXICON_DE.filter((r) => r[4] === tier).length >= 50, `spelling tier ${tier}`);
});

test('the spelling tiers: simple words first, umlauts and long words later, ß, hyphens and borrowed spellings last', () => {
  for (const w of ['Hase', 'Igel', 'Hut', 'Dose', 'Tomate', 'Banane']) assert.equal(spellTierDe(w), 1, w);
  for (const w of ['Hund', 'Schaf', 'Eule', 'Bett', 'Stern', 'Kuh', 'Vogel', 'Tiger']) assert.equal(spellTierDe(w), 2, w);
  for (const w of ['Käse', 'Löwe', 'Tür', 'Kartoffel']) assert.equal(spellTierDe(w), 3, w);
  for (const w of ['Fuß', 'T-Shirt', 'Schmetterling', 'Baby', 'Clown']) assert.equal(spellTierDe(w), 4, w);
  for (const w of LOANWORDS_DE) assert.equal(w, w.toLowerCase());
});

test('nothing unsuitable: no word on a blocklist, no hurtful part inside a word, no brand', () => {
  for (const r of LEXICON_DE) {
    for (const w of [r[0], r[2]].filter(Boolean).map((x) => x.toLowerCase())) {
      assert.ok(!blocked.has(w), `${w} is blocked`);
      for (const p of PARTS) assert.ok(!w.includes(p), `${w} holds "${p}"`);
    }
  }
  for (const brand of ['thermoskanne', 'frisbee', 'tempo', 'tesa', 'lego', 'playmobil', 'nutella']) assert.ok(!LEXICON_DE.some((r) => r[0].toLowerCase() === brand), brand);
});

test('the German words of Woordzoeker (bank.js DE_BANK, woorden-de) are the lexicon\'s words for the same pictures', () => {
  const byPic = new Map(LEXICON_DE.filter((r) => r[6]).map((r) => [r[6], pictureWordOf(r)]));
  for (const [pic, w] of Object.entries({ ...DE_BANK, ...DE_BANK_MORE })) assert.equal(byPic.get(pic), w, pic);
});

test('a written clue for every word: short, a sentence, "du" never "Sie", never holding the answer', () => {
  const STOP = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'und', 'mit', 'von', 'auf', 'aus', 'für', 'ist', 'sie', 'sich',
    'hat', 'wie', 'was', 'wer', 'dir', 'dich', 'dein', 'deine', 'oder', 'aber', 'auch', 'man', 'vom', 'zum', 'zur', 'bei', 'nach', 'oft', 'wenn',
    'dann', 'gern', 'sehr', 'viel', 'viele', 'ganz', 'kann', 'wird', 'sind', 'damit', 'darin', 'darauf', 'hier']);
  assert.deepEqual(Object.keys(CLUES_DE).sort(), LEXICON_DE.map((r) => r[0]).sort());
  for (const r of LEXICON_DE) {
    const clue = CLUES_DE[r[0]];
    const answer = r[0].toLowerCase();
    assert.ok(clue.length >= 8 && clue.length <= 80, `${r[0]}: ${clue.length} characters`);
    assert.match(clue, /[.!?]$/, `${r[0]}: a sentence`);
    assert.ok(!/\b(Sie|Ihnen|Ihr|Ihre)\b/.test(clue.slice(1)), `${r[0]}: "${clue}" polite form`);
    for (const word of clue.toLowerCase().split(/[^a-zäöüß]+/)) {
      if (word.length < 3 || STOP.has(word)) continue;
      let same = 0;
      while (same < word.length && word[same] === answer[same]) same++;
      assert.ok(!answer.includes(word) && same < 4, `${r[0]}: "${clue}" gives away "${answer}" with "${word}"`);
    }
  }
});

test('the games\' German words: German\'s letters (ä, ö, ü, ß too, no hyphen), from pictures, the build tiers, long words and examples', () => {
  const words = new Set(DE_PICTURE_WORDS.map(([w]) => w));
  for (const [w, pic] of DE_PICTURE_WORDS) {
    assert.match(w, /^[a-zäöüß]+$/, w);
    assert.ok(PICTURES.has(pic), pic);
  }
  assert.ok(DE_PICTURE_WORDS.length >= 120, `${DE_PICTURE_WORDS.length} picture words`);
  for (const w of DE_BUILD.t1) {
    assert.ok(words.has(w) && w.length >= 3 && w.length <= 4, `t1 ${w}`);
    assert.equal(spellTierDe(w), 1, `t1 ${w} is spelled as it sounds`);
  }
  for (const w of DE_BUILD.t1) assert.ok(DE_BUILD.t2.includes(w), `t2 has t1's ${w}`);
  // tier 2 also the words children learn by heart early, and two with an umlaut (Käse, Löwe: spelling tier 3)
  for (const w of DE_BUILD.t2) assert.ok(words.has(w) && w.length >= 3 && w.length <= 4 && (spellTierDe(w) <= 2 || ['käse', 'löwe'].includes(w)), `t2 ${w}`);
  for (const w of DE_LONG) assert.ok(words.has(w) && w.length >= 5 && w.length <= 8, `long ${w}`);
  assert.ok(DE_BUILD.t1.length >= 12 && DE_BUILD.t2.length >= 35 && DE_LONG.length >= 25);
  for (const [l, w] of Object.entries(EXAMPLES_DE)) {
    if (!w) continue;
    assert.ok(words.has(w) && w[0] === l && !oddStart('de', w), `example ${l}: ${w}`);
    assert.deepEqual(exampleOf('de', l), { word: w, picture: pictureOf('de', w) });
  }
  for (const [l, alike] of Object.entries(CONFUSABLE_DE)) for (const x of alike) assert.ok(CONFUSABLE_DE[x]?.includes(l) || ['g', 'q', 'c', 'w', 's', 'z'].includes(x), `${l}/${x}`);
});

test('German gaps and starts: never half of sch, ch, ei, ie, au, eu, a doubled letter or a lengthening h', () => {
  assert.deepEqual(gapsOf('de', 'hund'), [1, 2]);
  assert.deepEqual(gapsOf('de', 'fisch'), [1]);
  assert.deepEqual(gapsOf('de', 'ball'), [1]);
  assert.deepEqual(gapsOf('de', 'huhn'), []);
  assert.deepEqual(gapsOf('de', 'eule'), [2]);
  assert.deepEqual(gapsOf('de', 'igel'), [1]);
  assert.deepEqual(gapsOf('de', 'stern'), [2, 3]);
  for (const w of ['schaf', 'stern', 'eule', 'auto', 'vogel', 'zitrone']) assert.equal(oddStart('de', w), !['zitrone'].includes(w), w);
});

test('pairs-de.js is current, and a wrong letter never spells a rude word', () => {
  execFileSync(process.execPath, ['tools/gen-word-pairs-de.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' });
  assert.ok(FIRST_DE.hund.includes('mund'));
  assert.ok(MIDDLE_DE.hund[1].includes('hand'));
  const ABC = 'abcdefghijklmnopqrstuvwxyz';
  for (const [w] of DE_PICTURE_WORDS) {
    for (let at = 0; at < w.length; at++) {
      for (const ch of ABC) {
        const bad = w.slice(0, at) + ch + w.slice(at + 1);
        if (bad === w || !blocked.has(bad)) continue;
        if (at === 0) assert.ok((FIRST_DE[w] || []).includes(bad), `${w}: ${bad}`);
        if (gapsOf('de', w).includes(at)) assert.ok((MIDDLE_DE[w]?.[at] || []).includes(bad), `${w}: ${bad}`);
      }
    }
  }
  // Katze: never the o that spells a rude word
  assert.ok(MIDDLE_DE.katze[1].includes('kotze'));
});

test('Letters in German: every kind and tier deals German words with pictures, never a letter that spells another word', () => {
  for (const mode of ['first', 'middle', 'build']) {
    for (const tier of ['t1', 't2', 't3']) {
      assert.ok(roundWords(mode, tier, 'de').length >= ROUND_LEN[mode], `${mode} ${tier}: ${roundWords(mode, tier, 'de').length} words`);
      for (let seed = 1; seed <= 60; seed++) {
        for (const q of makeRound({ mode, tier, lang: 'de', seed, upper: seed % 2 === 0 })) {
          assert.ok(pictureOf('de', q.word), `${q.word}: a picture`);
          if (mode === 'first') {
            assert.ok(q.options.includes(q.letter) && !q.options.some((l) => l !== q.letter && (FIRST_DE[q.word] || []).includes(l + q.word.slice(1))), `${q.word} ${q.options}`);
            assert.ok(!oddStart('de', q.word), q.word);
          }
          if (mode === 'middle') assert.ok(!q.options.some((l) => l !== q.letter && (MIDDLE_DE[q.word]?.[q.at] || []).includes(q.word.slice(0, q.at) + l + q.word.slice(q.at + 1))), `${q.word}`);
          if (mode === 'build') assert.ok(buildFor('de', tier).includes(q.word) && q.word.split('').every((l) => q.tiles.includes(l)), q.word);
        }
      }
    }
  }
  assert.ok(firstWords('de', 't1').length >= 20 && middleWords('de', 't1').length >= 8);
});

test('Zweedse puzzel in German: every menu puzzle and random ones are right, 8-10 with German written clues', () => {
  for (const tier of TIER_IDS) {
    const pool = wordPool(tier, 'de');
    const T = tierOf(tier, 'de');
    assert.ok(pool.length >= 4 * T.count, `${tier}: ${pool.length} words`);
    for (const x of pool) assert.ok(/^[a-zäöüß]+$/.test(x.word) && (x.pic || x.text), x.word);
    if (T.text) assert.ok(pool.filter((x) => x.text).length >= 200, `${tier}: ${pool.filter((x) => x.text).length} written clues`);
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) {
      const p = makePuzzle({ tier, lang: 'de', seed: menuSeed(`${tier}-${n}`, 'de') });
      assert.deepEqual(problems(p), [], `${tier}-${n}`);
      assert.equal(p.lang, 'de');
    }
    for (let seed = 1; seed <= 60; seed++) assert.deepEqual(problems(makePuzzle({ tier, lang: 'de', seed })), [], `${tier} seed ${seed}`);
  }
});

test('Slangetje in German: every letters level and random round spells German words, at most 7 capitals (LÖWE, KÄSE)', () => {
  const levels = JSON.parse(readFileSync(new URL('web/games/slang/levels.json', ROOT), 'utf8'));
  for (const l of (Array.isArray(levels) ? levels : levels.levels).filter((x) => x.mode === 'letters')) {
    assert.ok(spellable(l, 'de'), `level ${l.id}`);
    assert.ok(letterSequence(l, 'de').join('') === l.words.map((w) => SNAKE_WORDS[w].de).join(''), `level ${l.id}`);
  }
  for (const [id, w] of Object.entries(SLANG_DE)) assert.match(w, /^[A-ZÄÖÜß]{2,7}$/, id); // capitals, the ß stays ß
  for (const tier of RANDOM_TIERS) {
    for (let seed = 1; seed <= 200; seed++) {
      const l = randomLevel('letters', tier, seed, 'de');
      assert.ok(spellable(l, 'de'), `${tier} ${seed}: ${l.words}`);
      if (tier === 'tiny') assert.ok(l.words.every((w) => SNAKE_WORDS[w].de.length <= 4), `${tier} ${seed}`);
    }
    // Dutch and English random rounds are exactly as before
    for (let seed = 1; seed <= 50; seed++) assert.deepEqual(randomLevel('letters', tier, seed, 'nl'), randomLevel('letters', tier, seed));
  }
});

test('Egeltje in German: Woordjes take the German build lists and long words, each with a picture', () => {
  for (const tier of ['t1', 't2', 't3']) {
    const list = wordList('de', tier);
    assert.ok(list.length >= 12, `${tier}: ${list.length}`);
    for (const w of list) assert.ok(pictureOf('de', w), w);
  }
});

test('the flag: woorden-de-2 shows Letters, Zweedse puzzel, Slangetje\'s letters and Egeltje\'s words in German; live on Mark\'s "woorden-de-2 live" (16 Dec 2026)', () => {
  assert.ok(RELEASE['woorden-de-2'] === true || RELEASE['woorden-de-2'] === false, 'true, or false after a kill');
  const on = (f) => f === 'woorden-de-2';
  for (const id of DE_WORDS_READY_2) {
    assert.equal(hiddenForLang(id, 'de', on), false, id);
    assert.equal(hiddenForLang(id, 'de', () => false), true, id);
    assert.equal(hiddenForLang(id, 'fr', (f) => f !== 'woorden-fr'), true, id);
  }
  assert.equal(hiddenForLang('woordzoeker', 'de', on), true, 'Woordzoeker stays on its own flag');
});
