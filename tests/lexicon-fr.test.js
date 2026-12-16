// The French lexicon (web/games/letters/lexicon-fr.js), its clues (zweeds/clues-fr.js) and the French word lists
// the word games take from it (letters/words-fr.js, the release flag woorden-fr; docs/reference/words-fr.md): the
// rules a row keeps, the tiers, the counts, the French phonics of Letters, and that every word game can be
// played in French with them, accents and all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { LEXICON_FR, CATEGORIES_FR, AGES_FR, BLOCKLIST_FR, BLOCKED_PARTS_FR, LOANWORDS_FR, H_ASPIRE_FR, spellTierFr, definiteFr, regularPluralFr, pictureWordOf } from '../web/games/letters/lexicon-fr.js';
import { CLUES_FR } from '../web/games/zweeds/clues-fr.js';
import { FR_PICTURE_WORDS, FR_BUILD, FR_LONG, FR_CROSS, EXAMPLES_FR, CONFUSABLE_FR, SLANG_FR } from '../web/games/letters/words-fr.js';
import { BANK, BANK_MORE, BLOCKLIST, BLOCKED_PARTS, gapsOf, oddStart, plainVowel } from '../web/games/letters/bank.js';
import { FIRST_FR, MIDDLE_FR } from '../web/games/letters/pairs-fr.js';
import { makeRound, roundWords, ROUND_LEN, MODES, TIER_IDS, hashSeed } from '../web/games/letters/round.js';
import { exampleOf, firstWords, middleWords, buildFor, pictureOf, confusable } from '../web/games/letters/words.js';
import { alphabetOf, siblings, spellableIn } from '../web/games/letters/alphabet.js';
import * as zweeds from '../web/games/zweeds/rules.js';
import * as wz from '../web/games/woordzoeker/rules.js';
import { WORDS as SNAKE_WORDS, letterSequence, spellable, levelWords } from '../web/games/slang/rules.js';
import { randomLevel, RANDOM_TIERS } from '../web/games/slang/generate.js';
import * as hog from '../web/games/doolhof/rules.js';
import { hiddenForLang, FR_WORDS_READY } from '../web/js/games.js';
import { RELEASE } from '../web/js/release.js';

const ROOT = new URL('..', import.meta.url);
const PICTURES = new Set([...BANK, ...BANK_MORE].map(([pic]) => pic));
const blocked = new Set([...BLOCKLIST, ...BLOCKLIST_FR]);
const PARTS = [...BLOCKED_PARTS, ...BLOCKED_PARTS_FR];
const WORD = /^[a-zàâçéèêëîïôûùüÿœæ]+(?:[- ’'][a-zàâçéèêëîïôûùüÿœæA-Z]+)*$/;
const ACCENT = /[àâçéèêëîïôûù]/;

test('every row: a French noun, its article, plural, age, spelling tier, category and picture', () => {
  for (const r of LEXICON_FR) {
    const [word, art, plural, age, spell, cat, pic, picPl] = r;
    assert.ok(r.length === 7 || r.length === 8, `${word}: ${r.length} fields`);
    assert.match(word, WORD, `${word}: letters`);
    assert.equal(word, word.normalize('NFC'), `${word}: NFC`);
    assert.ok(['un', 'une', 'des'].includes(art), `${word}: article ${art}`);
    assert.ok(plural === null || WORD.test(plural), `${word}: plural ${plural}`);
    assert.ok(art !== 'des' || plural === null, `${word}: a plural-only word has no plural`);
    assert.ok(age in AGES_FR, `${word}: age ${age}`);
    assert.equal(spell, spellTierFr(word), `${word}: spelling tier`);
    assert.ok(CATEGORIES_FR.includes(cat), `${word}: category ${cat}`);
    assert.ok(pic === null || PICTURES.has(pic), `${word}: picture ${pic}`);
    if (r.length === 8) assert.ok(picPl === true && pic, `${word}: a picture of several`);
  }
});

test('no word twice, no picture twice, about a thousand words over both ages and every category', () => {
  const words = LEXICON_FR.map((r) => r[0]);
  assert.equal(new Set(words).size, words.length, 'a word twice');
  const pics = LEXICON_FR.map((r) => r[6]).filter(Boolean);
  assert.equal(new Set(pics).size, pics.length, 'a picture twice');
  assert.ok(LEXICON_FR.length >= 1000, `${LEXICON_FR.length} words`);
  for (const age of [1, 2]) assert.ok(LEXICON_FR.filter((r) => r[3] === age).length >= 300, `age ${AGES_FR[age]}`);
  for (const cat of CATEGORIES_FR) assert.ok(LEXICON_FR.filter((r) => r[5] === cat).length >= 10, cat);
  for (const tier of [1, 2, 3, 4]) assert.ok(LEXICON_FR.filter((r) => r[4] === tier).length >= 20, `spelling tier ${tier}`);
  assert.ok(pics.length >= 140, `${pics.length} pictures`);
});

test('the spelling tiers: transparent words first, silent endings, é and the common groups next, the other accents and hard groups later', () => {
  for (const w of ['moto', 'lama', 'sac', 'bol', 'domino', 'tuba']) assert.equal(spellTierFr(w), 1, w);
  for (const w of ['lune', 'chat', 'lit', 'vélo', 'poule', 'mouton', 'lapin', 'tasse', 'cerise', 'rose']) assert.equal(spellTierFr(w), 2, w);
  for (const w of ['chèvre', 'garçon', 'âne', 'île', 'oiseau', 'montagne', 'papillon', 'pharmacie', 'hibou']) assert.equal(spellTierFr(w), 3, w);
  for (const w of ['œuf', 'arc-en-ciel', 'pomme de terre', 'pizza', 'sandwich']) assert.equal(spellTierFr(w), 4, w);
  for (const w of LOANWORDS_FR) assert.equal(w, w.toLowerCase());
});

test('articles: le, la, l\' before a vowel or a silent h, le before an h aspiré, les for a plural-only word', () => {
  const row = (w) => LEXICON_FR.find((r) => r[0] === w);
  assert.equal(definiteFr(row('chien')), 'le');
  assert.equal(definiteFr(row('vache')), 'la');
  assert.equal(definiteFr(row('arbre')), 'l’');
  assert.equal(definiteFr(row('école')), 'l’');
  assert.equal(definiteFr(row('hélicoptère')), 'l’');
  assert.equal(definiteFr(row('hibou')), 'le');
  assert.equal(definiteFr(row('hérisson')), 'le');
  assert.equal(definiteFr(row('lunettes')), 'les');
  for (const w of H_ASPIRE_FR) assert.ok(w.startsWith('h'), w);
  assert.equal(regularPluralFr('bateau'), 'bateaux');
  assert.equal(regularPluralFr('souris'), 'souris');
  assert.equal(regularPluralFr('pneu'), 'pneus');
});

test('nothing unsuitable: no word on a blocklist, no hurtful part inside a word, no brand', () => {
  for (const r of LEXICON_FR) {
    for (const w of [r[0], r[2]].filter(Boolean).map((x) => x.toLowerCase())) {
      assert.ok(!blocked.has(w), `${w} is blocked`);
      for (const p of PARTS) assert.ok(!w.includes(p), `${w} holds "${p}"`);
    }
  }
  for (const brand of ['nutella', 'lego', 'playmobil', 'kleenex', 'scotch', 'frigidaire', 'coca', 'barbie']) assert.ok(!LEXICON_FR.some((r) => r[0] === brand), brand);
});

const STOP = new Set(['les', 'une', 'des', 'aux', 'que', 'qui', 'quand', 'avec', 'pour', 'par', 'sur', 'sous', 'dans', 'elle', 'elles', 'ils', 'ton',
  'tes', 'son', 'ses', 'leur', 'est', 'sont', 'ont', 'fait', 'très', 'plus', 'pas', 'tout', 'toute', 'tous', 'toutes', 'mais', 'comme', 'entre',
  'peut', 'aussi', 'bien', 'mot', 'fois', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'douze', 'cette', 'ces', 'cet',
  'petit', 'petite', 'petits', 'petites', 'grand', 'grande', 'grands', 'grandes', 'gros', 'grosse', 'long', 'longue', 'longues', 'longs']);
test('a written clue for every word: short, a sentence, "tu" never "vous", French typography, never holding the answer', () => {
  assert.deepEqual(Object.keys(CLUES_FR).sort(), LEXICON_FR.map((r) => r[0]).sort());
  for (const r of LEXICON_FR) {
    const clue = CLUES_FR[r[0]];
    const answer = r[0].toLowerCase();
    assert.ok(clue.length >= 8 && clue.length <= 80, `${r[0]}: ${clue.length} characters`);
    assert.match(clue, /[.!?]$/, `${r[0]}: a sentence`);
    assert.ok(!/\b(vous|votre|vos)\b/i.test(clue), `${r[0]}: "${clue}" polite form`);
    assert.ok(!clue.includes("'"), `${r[0]}: a straight apostrophe`);
    assert.ok(!/ [?!:;]/.test(clue), `${r[0]}: no non-breaking space before ? ! : ;`);
    for (const word of clue.toLowerCase().split(/[^a-zàâçéèêëîïôûùüÿœæ]+/)) {
      if (word.length < 3 || STOP.has(word)) continue;
      let same = 0;
      while (same < word.length && word[same] === answer[same]) same++;
      assert.ok(!answer.includes(word) && same < 4, `${r[0]}: "${clue}" gives away "${answer}" with "${word}"`);
    }
  }
});

test('the games\' French words: French\'s letters only (no œ, space or hyphen), from pictures, build tiers, long words, examples', () => {
  const words = new Set(FR_PICTURE_WORDS.map(([w]) => w));
  for (const [w, pic] of FR_PICTURE_WORDS) {
    assert.ok(spellableIn('fr', w), w);
    assert.ok(PICTURES.has(pic), pic);
  }
  assert.ok(FR_PICTURE_WORDS.length >= 120, `${FR_PICTURE_WORDS.length} picture words`);
  assert.ok(FR_PICTURE_WORDS.filter(([w]) => ACCENT.test(w)).length >= 20, 'words with accents');
  for (const w of FR_BUILD.t1) {
    assert.ok(words.has(w) && w.length >= 3 && w.length <= 5, `t1 ${w}`);
    assert.ok(spellTierFr(w) <= 2 && !ACCENT.test(w) && !/[aeiou]{2}|ch|(.)\1/.test(w), `t1 ${w}: every letter heard but a final e`);
  }
  for (const w of FR_BUILD.t1) assert.ok(FR_BUILD.t2.includes(w), `t2 has t1's ${w}`);
  for (const w of FR_BUILD.t2) assert.ok(words.has(w) && w.length >= 3 && w.length <= 5, `t2 ${w}`);
  for (const w of FR_LONG) assert.ok(words.has(w) && w.length >= 5 && w.length <= 8, `long ${w}`);
  for (const w of FR_CROSS) assert.ok(words.has(w), `cross ${w}`);
  assert.ok(FR_BUILD.t1.length >= 8 && FR_BUILD.t2.length >= 25 && FR_LONG.length >= 25);
  for (const [l, w] of Object.entries(EXAMPLES_FR)) {
    if (!w) continue;
    assert.ok(words.has(w) && w[0] === l && !oddStart('fr', w), `example ${l}: ${w}`);
    assert.deepEqual(exampleOf('fr', l), { word: w, picture: pictureOf('fr', w) });
  }
  for (const [l, alike] of Object.entries(CONFUSABLE_FR)) for (const x of alike) assert.ok(alphabetOf('fr').includes(x), `${l}/${x}`);
});

test('French phonics: starts, gaps and tier-1 vowels', () => {
  for (const w of ['chat', 'chien', 'oiseau', 'ours', 'orange', 'hibou', 'girafe', 'cerise', 'escargot', 'éléphant', 'citron', 'ananas', 'enfant'])
    assert.equal(oddStart('fr', w), !['orange', 'éléphant', 'ananas'].includes(w), w);
  assert.deepEqual(gapsOf('fr', 'sac'), [1]);
  assert.deepEqual(gapsOf('fr', 'chat'), [2]);
  assert.deepEqual(gapsOf('fr', 'poule'), [3]);
  assert.deepEqual(gapsOf('fr', 'lapin'), [1, 2]);
  assert.deepEqual(gapsOf('fr', 'tasse'), [1]);
  assert.deepEqual(gapsOf('fr', 'vache'), [1]);
  assert.deepEqual(gapsOf('fr', 'rose'), [1]);
  assert.ok(gapsOf('fr', 'château').includes(2), 'â is a sound of its own');
  // silent endings, also before a plural s, and the groups the review of #458 named
  for (const w of ['pieds', 'dents', 'gants', 'doigt', 'doigts', 'poêle', 'noyau']) assert.deepEqual(gapsOf('fr', w).filter((k) => 'tdgpeoêiy'.includes(w[k]) && k >= w.length - 3), [], w);
  assert.ok(!gapsOf('fr', 'écureuil').includes(6) && !gapsOf('fr', 'station').includes(4), 'euil, tion');
  assert.ok(plainVowel('fr', 'gomme', 1) && !plainVowel('fr', 'poêle', 1), 'a doubled m is no nasal; never next to an accented vowel');
  assert.ok(plainVowel('fr', 'sac', 1) && plainVowel('fr', 'lune', 1) && !plainVowel('fr', 'sel', 1) && !plainVowel('fr', 'lapin', 3));
  assert.ok(confusable('fr', 'e').includes('é') && confusable('fr', 'c').includes('ç') && confusable('fr', 's').includes('ç'));
});

test('pairs-fr.js is current, and a wrong letter never spells a rude word', () => {
  execFileSync(process.execPath, ['tools/gen-word-pairs-fr.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' });
  const ABC = alphabetOf('fr');
  for (const [w] of FR_PICTURE_WORDS) {
    for (let at = 0; at < w.length; at++) {
      for (const ch of ABC) {
        const bad = w.slice(0, at) + ch + w.slice(at + 1);
        if (bad === w || !blocked.has(bad)) continue;
        if (at === 0) assert.ok((FIRST_FR[w] || []).includes(bad), `${w}: ${bad}`);
        if (gapsOf('fr', w).includes(at)) assert.ok((MIDDLE_FR[w]?.[at] || []).includes(bad), `${w}: ${bad}`);
      }
    }
  }
});

test('Letters in French: every kind and tier, small letters, accents, never a letter that spells another word or its sibling for a sound', () => {
  for (const mode of ['first', 'middle', 'build']) {
    for (const tier of TIER_IDS) {
      assert.ok(roundWords(mode, tier, 'fr').length >= ROUND_LEN[mode], `${mode} ${tier}: ${roundWords(mode, tier, 'fr').length} words`);
    }
  }
  let accented = 0;
  for (const mode of MODES) {
    for (const tier of TIER_IDS) {
      for (let seed = 1; seed <= 80; seed++) {
        for (const q of makeRound({ mode, tier, lang: 'fr', seed: hashSeed(`fr:${mode}:${tier}:${seed}`), upper: seed % 2 === 0, f45: true })) {
          if (mode === 'tap') {
            assert.ok(q.options.includes(q.letter));
            continue;
          }
          assert.ok(pictureOf('fr', q.word), `${q.word}: a picture`);
          if (ACCENT.test(q.word)) accented++;
          const opts = mode === 'build' ? q.tiles : q.options;
          for (const x of opts) assert.ok(alphabetOf('fr').includes(x), x);
          if (mode === 'first') {
            assert.ok(q.options.includes(q.letter) && !q.options.some((l) => l !== q.letter && (FIRST_FR[q.word] || []).includes(l + q.word.slice(1))), `${q.word} ${q.options}`);
            assert.ok(!oddStart('fr', q.word), q.word);
            for (const x of q.options) assert.ok(x === q.letter || !siblings('fr', q.letter).includes(x), `${q.word}: ${x}`);
          }
          if (mode === 'middle') {
            assert.ok(!q.options.some((l) => l !== q.letter && (MIDDLE_FR[q.word]?.[q.at] || []).includes(q.word.slice(0, q.at) + l + q.word.slice(q.at + 1))), `${q.word}`);
            for (const x of q.options) assert.ok(x === q.letter || !siblings('fr', q.letter).includes(x), `${q.word}: ${x} next to ${q.letter}`);
            if (tier === 't1') assert.ok(!ACCENT.test(q.letter), `${q.word}: tier 1 asks a plain vowel`);
          }
          if (mode === 'build') assert.ok(buildFor('fr', tier).includes(q.word) && q.word.split('').every((l) => q.tiles.includes(l)), q.word);
        }
      }
    }
  }
  assert.ok(accented > 50, `${accented} questions with an accented word`);
  assert.ok(firstWords('fr', 't1').length >= 15 && middleWords('fr', 't1').length >= 8);
});

test('Zweedse puzzel in French: every menu puzzle and random ones are right, accented keys, 8-10 with French written clues', () => {
  for (const tier of zweeds.TIER_IDS) {
    const pool = zweeds.wordPool(tier, 'fr');
    const T = zweeds.tierOf(tier, 'fr');
    assert.ok(pool.length >= 4 * T.count, `${tier}: ${pool.length} words`);
    for (const x of pool) assert.ok(spellableIn('fr', x.word) && (x.pic || x.text), x.word);
    if (T.text) assert.ok(pool.filter((x) => x.text).length >= 200, `${tier}: ${pool.filter((x) => x.text).length} written clues`);
    for (let n = 1; n <= zweeds.ROUNDS_PER_TIER; n++) {
      const p = zweeds.makePuzzle({ tier, lang: 'fr', seed: zweeds.menuSeed(`${tier}-${n}`, 'fr') });
      assert.deepEqual(zweeds.problems(p), [], `${tier}-${n}`);
      assert.equal(p.lang, 'fr');
    }
    for (let seed = 1; seed <= 60; seed++) assert.deepEqual(zweeds.problems(zweeds.makePuzzle({ tier, lang: 'fr', seed })), [], `${tier} seed ${seed}`);
  }
  assert.ok(zweeds.wordPool('t3', 'fr').some((x) => ACCENT.test(x.word)));
});

test('Woordzoeker in French: picture words and written words with accents, every puzzle right, no French rude word in any line', () => {
  for (const tier of wz.TIER_IDS) {
    const pool = wz.wordPool(tier, 'fr', true);
    assert.ok(pool.length >= 3 * wz.TIERS[tier].count, `${tier}: ${pool.length}`);
    for (let seed = 1; seed <= 25; seed++) assert.deepEqual(wz.problems(wz.makePuzzle({ tier, lang: 'fr', seed, more: seed % 2 === 0 })), [], `${tier} ${seed}`);
    for (let r = 1; r <= wz.ROUNDS_PER_TIER; r++) assert.deepEqual(wz.problems(wz.menuPuzzle(tier, r, 'fr', true)), [], `${tier}-${r}`);
  }
  assert.ok(wz.wordPool('t3', 'fr', true).some((x) => ACCENT.test(x.word)));
  assert.ok(wz.blockedAt('xxmerdexx', 'fr').length && !wz.blockedAt('xxmerdexx', 'nl').length);
});

test('Slangetje in French: every letters level and random round spells French words, small letters with their accents', () => {
  const levels = JSON.parse(readFileSync(new URL('web/games/slang/levels.json', ROOT), 'utf8'));
  for (const l of (Array.isArray(levels) ? levels : levels.levels).filter((x) => x.mode === 'letters')) {
    assert.ok(spellable(l, 'fr'), `level ${l.id}`);
    assert.equal(letterSequence(l, 'fr').join(''), levelWords(l, 'fr').map((w) => SNAKE_WORDS[w].fr).join(''), `level ${l.id}`);
  }
  for (const [id, w] of Object.entries(SLANG_FR)) assert.ok(w.length >= 2 && w.length <= 7 && spellableIn('fr', w.toLowerCase()), id);
  for (const tier of RANDOM_TIERS) {
    for (let seed = 1; seed <= 200; seed++) assert.ok(spellable(randomLevel('letters', tier, seed, 'fr'), 'fr'), `${tier} ${seed}`);
  }
});

test('Egeltje in French: Woordjes take the French build lists and long words, each with a picture', () => {
  for (const tier of hog.TIER_IDS) {
    const list = hog.wordList('fr', tier);
    assert.ok(list.length >= 8, `${tier}: ${list.length}`);
    for (const w of list) assert.ok(pictureOf('fr', w), w);
    for (let s = 0; s < 40; s++) {
      const st = hog.createRound({ mode: 'word', tier, lang: 'fr', seed: s + 1, round: 0 });
      for (const t of st.tiles) assert.ok(alphabetOf('fr').includes(t.value), t.value);
    }
  }
});

test('the word games in French only with the release flag woorden-fr, which is \'test\'', () => {
  assert.equal(RELEASE['woorden-fr'], 'test');
  for (const id of FR_WORDS_READY) {
    assert.equal(hiddenForLang(id, 'fr', () => false), true, `${id} hidden with the flag off`);
    assert.equal(hiddenForLang(id, 'fr', (f) => f === 'woorden-fr'), false, `${id} shown with the flag on`);
    assert.equal(hiddenForLang(id, 'es', () => true), true, `${id} still hidden in Spanish`);
  }
});
