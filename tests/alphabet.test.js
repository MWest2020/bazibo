// The per-language alphabets of the word games (web/games/letters/alphabet.js; Mark's assignment of 16 Dec 2026,
// docs/reference/words-de.md#the-letters, docs/reference/words-fr.md): each language's letters, capitals with ß,
// the screen-reader names, and that German words with ä, ö, ü and ß are played in every word game by its rules:
// never an accented letter against its plain one in the easiest tier or for a sound in a word, every round
// solvable. Dutch and English are byte for byte as before (tests/words-golden.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCENTED, alphabetOf, baseOf, siblings, spellableIn, upper, named, letterName, LETTER_NAMES, wordsInCaps } from '../web/games/letters/alphabet.js';
import { ALPHABET, alphabetFor, confusable, similar, WORDS, buildFor } from '../web/games/letters/words.js';
import { MODES, TIER_IDS, makeRound, hashSeed, tapGlyphs } from '../web/games/letters/round.js';
import { DE_PICTURE_WORDS, DE_BUILD, SLANG_DE } from '../web/games/letters/words-de.js';
import * as zweeds from '../web/games/zweeds/rules.js';
import * as wz from '../web/games/woordzoeker/rules.js';
import { WORDS as SNAKE_WORDS } from '../web/games/slang/rules.js';
import { randomLevel, WORDS_BY_TIER_DE } from '../web/games/slang/generate.js';
import * as hog from '../web/games/doolhof/rules.js';

const ACCENT_RE = /[äöüß]/;

test('each language\'s letters: Dutch and English exactly a-z, German with ä ö ü ß, French and Spanish with theirs', () => {
  assert.equal(alphabetOf('nl').join(''), 'abcdefghijklmnopqrstuvwxyz');
  assert.equal(alphabetOf('en').join(''), 'abcdefghijklmnopqrstuvwxyz');
  assert.equal(alphabetFor('nl'), ALPHABET, 'Dutch rounds draw from the very same array as before');
  assert.equal(alphabetFor('en'), ALPHABET);
  assert.equal(alphabetOf('de').join(''), 'aäbcdefghijklmnoöpqrsßtuüvwxyz');
  assert.deepEqual([...ACCENTED.fr].sort(), [...'éèêàâçùûôîïë'].sort());
  assert.deepEqual([...ACCENTED.es].sort(), [...'ñáéíóúü'].sort());
  for (const lang of Object.keys(ACCENTED)) {
    const abc = alphabetOf(lang);
    assert.equal(new Set(abc).size, abc.length, `${lang}: a letter twice`);
    for (const ch of abc) assert.equal(ch, ch.normalize('NFC'), `${lang}: ${ch} is one character`);
    // each accented letter right after its plain one or another accent on it (the keys' order)
    abc.forEach((ch, k) => k && baseOf(ch) !== ch && assert.equal(baseOf(abc[k - 1]), baseOf(ch), `${lang}: ${ch}`));
  }
  assert.equal(baseOf('ß'), 's');
  assert.equal(baseOf('ç'), 'c');
  assert.equal(baseOf('ñ'), 'n');
  assert.deepEqual(siblings('fr', 'e'), ['é', 'è', 'ê', 'ë']);
  assert.deepEqual(siblings('de', 'ü'), ['u']);
  assert.deepEqual(siblings('nl', 'e'), []);
  assert.ok(spellableIn('de', 'fuß') && !spellableIn('nl', 'fuß') && !spellableIn('de', 't-shirt') && !spellableIn('fr', 'œuf'));
});

test('capitals: ß stays ß (FUß, never FUSS or FUẞ), the accents stay on French and Spanish capitals; German only in capitals', () => {
  assert.equal(upper('fuß'), 'FUß');
  assert.equal(upper('käse'), 'KÄSE');
  assert.equal(upper('école'), 'ÉCOLE');
  assert.equal(upper('niño'), 'NIÑO');
  assert.equal(upper('abcdefghijklmnopqrstuvwxyz'), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  assert.equal(named('de', 'fuß'), 'Fuß');
  assert.equal(named('fr', 'école'), 'école');
  assert.ok(wordsInCaps('de') && !wordsInCaps('fr') && !wordsInCaps('es') && !wordsInCaps('nl'));
});

test('screen readers hear every accented letter by its name in its language; a plain letter as before', () => {
  for (const [lang, extra] of Object.entries(ACCENTED)) {
    for (const ch of extra) {
      assert.ok(LETTER_NAMES[lang]?.[ch], `${lang} ${ch}: a name`);
      assert.notEqual(letterName(lang, ch), ch);
      if (ch !== 'ß') assert.notEqual(letterName(lang, upper(ch)), upper(ch));
    }
  }
  assert.equal(letterName('fr', 'é'), 'e accent aigu');
  assert.equal(letterName('fr', 'É'), 'E accent aigu');
  assert.equal(letterName('de', 'Ä'), 'A-Umlaut');
  assert.equal(letterName('de', 'ß'), 'scharfes S');
  assert.equal(letterName('es', 'ñ'), 'eñe');
  for (const lang of ['nl', 'en', 'de', 'fr']) for (const ch of 'aAbZ') assert.equal(letterName(lang, ch), ch);
});

test('an accented letter and its plain one: siblings, confusable in words, look-alikes in the older tiers', () => {
  assert.ok(confusable('de', 'a').includes('ä') && confusable('de', 'ä').includes('a'));
  assert.ok(confusable('de', 's').includes('ß') && confusable('de', 'ß').includes('s'));
  assert.deepEqual(confusable('nl', 'e'), []);
  assert.deepEqual(similar('ä', false, 'de'), ['a']);
  assert.deepEqual(similar('ß', false, 'de'), ['b', 's']);
  assert.deepEqual(similar('a', false, 'de'), similar('a', false, 'nl'), 'a plain letter\'s look-alikes are the same in every language');
});

// ---------- German words with ä, ö, ü, ß in every word game ----------

const accented = DE_PICTURE_WORDS.filter(([w]) => ACCENT_RE.test(w)).map(([w]) => w);

test('German: the picture words with an umlaut or ß reach the games (Löwe, Käse, Küken, Tür)', () => {
  for (const w of ['löwe', 'käse', 'küken', 'tür', 'würfel']) assert.ok(accented.includes(w), w);
  assert.ok(WORDS.de.some(([w]) => w === 'löwe'));
  assert.ok(buildFor('de', 't2').includes('käse') && !buildFor('de', 't1').some((w) => ACCENT_RE.test(w)), 'tier 1 builds only plain words');
  for (const w of DE_BUILD.t1) assert.ok(!ACCENT_RE.test(w), w);
  assert.equal(SLANG_DE.lion, 'LÖWE');
  assert.equal(SLANG_DE.cheese, 'KÄSE');
});

/** Every question of a Letters round can be answered, and no wrong tile is the answer's accent sibling where that is not allowed. */
function checkLetters(lang, qs, mode, tier, upperCase) {
  for (const q of qs) {
    if (mode === 'build') {
      for (const ch of q.word) assert.ok(q.tiles.includes(ch), `${q.word}: ${ch} on a tile`);
      const extra = [...q.tiles];
      for (const ch of q.word) extra.splice(extra.indexOf(ch), 1);
      for (const x of extra) assert.ok(!q.word.split('').some((ch) => siblings(lang, ch).includes(x)), `${q.word}: extra ${x} is a sibling of one of its letters`);
      for (const x of q.tiles) assert.ok(alphabetOf(lang).includes(x), x);
      continue;
    }
    assert.ok(q.options.includes(q.letter), `${mode} ${tier}: ${q.letter} offered`);
    assert.equal(new Set(q.options).size, q.options.length, 'a tile twice');
    for (const x of q.options) assert.ok(alphabetOf(lang).includes(x), x);
    const sib = siblings(lang, q.letter);
    if (mode !== 'tap' || tier !== 't3') for (const x of q.options) assert.ok(!sib.includes(x), `${mode} ${tier} ${q.word || q.letter}: ${x} next to ${q.letter}`);
    if (mode === 'tap') {
      assert.notEqual(q.letter, 'ß', 'ß has no capital to match');
      const g = tapGlyphs(q, upperCase);
      assert.equal(g.tiles.length, q.options.length);
    }
  }
}

test('Letters in German: every kind and tier, ä ö ü ß in the words, never against its plain letter where it is not allowed', () => {
  const seen = new Set();
  for (const mode of MODES) {
    for (const tier of TIER_IDS) {
      for (let s = 0; s < 120; s++) {
        const upperCase = s % 2 === 1;
        const qs = makeRound({ mode, tier, lang: 'de', seed: hashSeed(`acc:${mode}:${tier}:${s}`), upper: upperCase, more: s % 3 === 0, f45: s % 4 !== 0 });
        checkLetters('de', qs, mode, tier, upperCase);
        for (const q of qs) {
          if (mode === 'build') for (const ch of q.word) seen.add(`build:${ch}`);
          else seen.add(`${mode}:${q.letter}`);
        }
      }
    }
  }
  for (const k of ['middle:ö', 'middle:ü', 'build:ä', 'build:ö', 'tap:ä', 'tap:ö', 'tap:ü']) assert.ok(seen.has(k), `${k} is asked`);
  assert.ok(!seen.has('tap:ß'), 'ß is never asked in Kleine letter zoeken');
});

test('Zweedse puzzel in German: words with umlauts and ß, keys in German order, no sibling key at 4-7, the device keyboard\'s ä', () => {
  let withAccent = 0;
  for (const tier of zweeds.TIER_IDS) {
    for (let seed = 1; seed <= 80; seed++) {
      const p = zweeds.makePuzzle({ tier, lang: 'de', seed: hashSeed(`acc:${seed}`) });
      assert.deepEqual(zweeds.problems(p), [], `${tier} ${seed}`);
      const abc = alphabetOf('de');
      for (const keys of p.keys) assert.deepEqual(keys, abc.filter((ch) => keys.includes(ch)), 'in German alphabet order');
      if (p.words.some((w) => ACCENT_RE.test(w.word))) withAccent++;
      if (tier === 't1') assert.ok(!p.words.some((w) => ACCENT_RE.test(w.word)), '4-5 builds plain words');
    }
  }
  assert.ok(withAccent >= 30, `${withAccent} German puzzles with an umlaut or ß`);
  assert.ok(zweeds.wordPool('t3', 'de').some((x) => x.word === 'straße'), 'Straße is in the 8-10 crossword');
});

test('Woordzoeker in German: with woorden-de-2 the umlaut words and ä ö ü in the grid from 6-7 on; without it a-z exactly as before', () => {
  for (const tier of wz.TIER_IDS) {
    const plainPool = wz.wordPool(tier, 'de', true);
    assert.ok(plainPool.every((x) => /^[a-z]+$/.test(x.word)), `${tier}: woorden-de alone stays a-z`);
    const pool = wz.wordPool(tier, 'de', true, true);
    if (tier === 't1') assert.deepEqual(pool, plainPool, '4-5 stays plain');
    else assert.ok(pool.some((x) => ACCENT_RE.test(x.word)), `${tier}: umlaut words`);
    for (let seed = 1; seed <= 25; seed++) {
      const p = wz.makePuzzle({ tier, lang: 'de', seed: hashSeed(`acc:${seed}`), more: seed % 2 === 0, accents: true });
      assert.deepEqual(wz.problems(p), [], `${tier} ${seed}`);
      if (tier === 't1') assert.ok(p.grid.flat().every((ch) => /^[a-z]$/.test(ch)), '4-5: no umlaut in the grid');
      const q = wz.makePuzzle({ tier, lang: 'de', seed: hashSeed(`acc:${seed}`), more: seed % 2 === 0 });
      assert.ok(q.grid.flat().every((ch) => /^[a-z]$/.test(ch)) && !('accents' in q), 'without the flag: a-z');
    }
    for (let r = 1; r <= 6; r++) assert.deepEqual(wz.problems(wz.menuPuzzle(tier, r, 'de', true, true)), [], `${tier}-${r}`);
  }
  assert.ok(wz.blockedAt('xxblödxx', 'de').length > 0, 'blöd is blocked in a German grid');
});

test('Slangetje in German: LÖWE, KÄSE and KÜKEN are eaten letter by letter, the random rounds take them', () => {
  assert.equal(SNAKE_WORDS.lion.de, 'LÖWE');
  assert.ok(WORDS_BY_TIER_DE.tiny.includes('lion'));
  let seen = false;
  for (let seed = 1; seed <= 300 && !seen; seed++) seen = randomLevel('letters', 'small', seed, 'de').words.some((w) => ACCENT_RE.test(SNAKE_WORDS[w].de.toLowerCase()));
  assert.ok(seen, 'a random German round with an umlaut word');
});

test('Egeltje in German: Käse and Löwe in Woordjes, tier 1 never an accented letter next to its plain one', () => {
  assert.ok(hog.wordList('de', 't2').includes('käse'));
  assert.ok(hog.wordList('de', 't3').includes('küken'));
  for (const tier of hog.TIER_IDS) {
    for (let s = 0; s < 60; s++) {
      const st = hog.createRound({ mode: 'word', tier, lang: 'de', seed: hashSeed(`acc:${s}`), round: 0, avoid: [] });
      for (const t of st.tiles) assert.ok(alphabetOf('de').includes(t.value), t.value);
      if (tier === 't1') {
        const want = new Set(st.seq.slice(0, hog.windowEnd(st)));
        for (const t of st.tiles) if (!want.has(t.value)) assert.ok(![...want].some((v) => siblings('de', v).includes(t.value)), `tier 1: ${t.value} next to its sibling`);
      }
    }
  }
});
