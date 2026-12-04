// Zweedse puzzel (Picture Crossword): the rules module. The ages (a 2-word mini for 4-5, picture
// words for 6-7, pictures and sentences for 8-10), typing and wiping (kept squares keep their
// letter), Help always a step forward, stars by help only, the word pools per language, every
// written clue in both languages without its answer, the free part and the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, LANGS, ROUNDS_PER_TIER, CLUE_IDS, CROSSWORD_SKIP, starsFor, makePuzzle, roundSeed, menuSeed, firstWord, wordPool, emptyFill, typeLetter, wipeLetter, helpFor, wordRight, allRight, nextOpen, wordsAt, cellKey, problems } from '../web/games/zweeds/rules.js';
import { meta } from '../web/games/zweeds/meta.js';
import { CLUES } from '../web/games/zweeds/clues.js';
import { tileSvg, howSvg, arrowSvg, bubbleSvg } from '../web/games/zweeds/art.js';
import { OLDER_WORDS } from '../web/games/letters/older.js';
import { BUILD_WORDS, LONG_WORDS } from '../web/games/letters/bank.js';
import { PICTURE_IDS } from '../web/games/letters/pictures.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('the ages: a mini of two three-letter words for 4-5 (pictures, few keys), more and longer words later, sentences only from 8', () => {
  assert.deepEqual(TIER_IDS, ['t1', 't2', 't3']);
  assert.equal(TIERS.t1.count, 2);
  assert.equal(TIERS.t1.maxLen, 3);
  assert.equal(TIERS.t1.text, false);
  assert.equal(TIERS.t2.text, false);
  assert.equal(TIERS.t3.text, true);
  for (let k = 1; k < TIER_IDS.length; k++) assert.ok(TIERS[TIER_IDS[k]].count > TIERS[TIER_IDS[k - 1]].count, 'more words with age');
  for (const lang of LANGS) {
    for (let s = 1; s <= 30; s++) {
      const p = makePuzzle({ tier: 't1', lang, seed: s });
      assert.ok(p.keys[0].length <= 8, `4-5 ${lang} ${s}: ${p.keys[0].length} keys, few and big`);
      assert.ok(p.w <= 5 && p.h <= 5);
      assert.ok(p.words.every((w) => w.pic && !w.clue), '4-5: pictures only');
    }
  }
});

test('typing: the letter goes in, the cursor moves on past kept squares; wiping takes the letter or the one before', () => {
  const p = makePuzzle({ tier: 't2', lang: 'nl', seed: 5 });
  const i = 0;
  const w = p.words[i];
  let fill = emptyFill(p);
  const kept = new Set([cellKey(...w.cells[1])]);
  fill[cellKey(...w.cells[1])] = w.word[1];
  let r = typeLetter(p, fill, kept, i, 0, w.word[0]);
  assert.equal(r.fill[cellKey(...w.cells[0])], w.word[0]);
  assert.equal(r.next, 2, 'past the kept square');
  r = typeLetter(p, r.fill, kept, i, 1, 'x');
  assert.equal(r.fill[cellKey(...w.cells[1])], w.word[1], 'a kept square keeps its letter');
  let wiped = wipeLetter(p, r.fill, kept, i, 2);
  assert.equal(wiped.at, 0, 'an empty square wipes the one before, past the kept one');
  assert.equal(wiped.fill[cellKey(...w.cells[0])], '');
  wiped = wipeLetter(p, wiped.fill, kept, i, 0);
  assert.equal(wiped.at, 0, 'nothing before the first: stays');
  fill = emptyFill(p);
  w.cells.forEach(([a, b], k) => (fill[cellKey(a, b)] = w.word[k]));
  assert.ok(wordRight(p, fill, i));
  assert.ok(!allRight(p, fill) || p.words.length === 1);
  for (const [a, b] of w.cells) assert.ok(wordsAt(p, a, b).includes(i));
  assert.notEqual(nextOpen(p, fill, i), i);
});

test('Help always a step forward: marks the wrong letters, then puts the first right, then gives letters; never stuck', () => {
  const p = makePuzzle({ tier: 't3', lang: 'en', seed: 9 });
  const i = 0;
  const w = p.words[i];
  let fill = emptyFill(p);
  w.cells.forEach(([a, b], k) => (fill[cellKey(a, b)] = k % 2 ? 'q' : w.word[k]));
  const marked = new Set();
  let steps = 0;
  for (let h = helpFor(p, fill, i, marked); h; h = helpFor(p, fill, i, marked)) {
    assert.ok(++steps <= w.word.length * 2, 'help ends');
    if (h.kind === 'marks') {
      assert.ok(h.cells.length);
      for (const [a, b] of h.cells) {
        assert.equal(fill[cellKey(a, b)], 'q', 'only wrong letters are marked');
        marked.add(cellKey(a, b));
      }
    } else {
      fill = { ...fill, [cellKey(...h.cell)]: h.ch };
      marked.delete(cellKey(...h.cell));
    }
  }
  assert.ok(wordRight(p, fill, i));
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('words: pictures for every picture clue, a written clue for every older word; NL and EN about as many', () => {
  for (const tier of TIER_IDS) {
    const sizes = {};
    for (const lang of LANGS) {
      const pool = wordPool(tier, lang);
      sizes[lang] = pool.length;
      assert.ok(pool.length >= TIERS[tier].count * 5, `${tier} ${lang}: ${pool.length}`);
      for (const x of pool) {
        assert.match(x.word, /^[a-z]+$/);
        assert.ok(!x.word.includes('ij'));
        if (x.pic) assert.ok(PICTURE_IDS.includes(x.pic), x.pic);
        if (x.clue) assert.ok(CLUE_IDS.includes(x.clue), x.clue);
        assert.ok(x.pic || x.clue);
      }
      if (TIERS[tier].text) assert.ok(pool.some((x) => x.clue), `${tier} ${lang}: some sentences`);
    }
    assert.ok(Math.min(sizes.nl, sizes.en) / Math.max(sizes.nl, sizes.en) >= 0.8, `${tier}: NL ${sizes.nl}, EN ${sizes.en}`);
  }
});

test('the written clues: one per older word in both languages, short, never holding the answer', () => {
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(CLUES[lang]).sort(), OLDER_WORDS.map(([id]) => id).sort(), `${lang}: a clue for every older word`);
    for (const [id, nl, en] of OLDER_WORDS) {
      const clue = CLUES[lang][id];
      const answer = lang === 'en' ? en : nl;
      assert.ok(clue.length >= 8 && clue.length <= 70, `${lang} ${id}: ${clue.length} characters`);
      assert.ok(!clue.toLowerCase().includes(answer), `${lang} ${id}: "${clue}" holds "${answer}"`);
      // nor a part of it: no word of the clue inside the answer (zand, bak in zandbak) or sharing its
      // first four letters (paints, painter); the little words that are everywhere aside
      const STOP = new Set(['een', 'het', 'die', 'van', 'met', 'the', 'and', 'you', 'are', 'his', 'her', 'hij', 'zij', 'wie', 'was', 'end', 'ten']);
      for (const word of clue.toLowerCase().split(/[^a-zë]+/)) {
        if (word.length < 3 || STOP.has(word)) continue;
        let same = 0;
        while (same < word.length && word[same] === answer[same]) same++;
        assert.ok(!answer.includes(word) && same < 4, `${lang} ${id}: "${clue}" gives away "${answer}" with "${word}"`);
      }
      assert.match(clue, /[.!?]$/, `${lang} ${id}: a sentence`);
    }
  }
});

test('pictures only that plainly show one word (no door in a tree stump, no haystack); tractor never asked', () => {
  for (const tier of TIER_IDS) {
    for (const lang of LANGS) {
      const plain = new Set([...BUILD_WORDS[lang].t1, ...BUILD_WORDS[lang].t2, ...LONG_WORDS[lang]]);
      for (const x of wordPool(tier, lang)) if (x.pic) assert.ok(plain.has(x.word), `${tier} ${lang} ${x.word}: a picture outside the build and long lists`);
      for (const id of CROSSWORD_SKIP) assert.ok(!wordPool(tier, lang).some((x) => x.clue === id), `${tier} ${lang}: ${id}`);
    }
  }
  assert.ok(!wordPool('t2', 'nl').some((x) => x.word === 'deur' || x.word === 'hooi'));
});

test('the menu: six different puzzles per age and language, the minis showing many words; the first word picked is across', () => {
  for (const tier of TIER_IDS) {
    for (const lang of LANGS) {
      const ps = [1, 2, 3, 4, 5, 6].map((k) => makePuzzle({ tier, lang, seed: menuSeed(`${tier}-${k}`, lang) }));
      const sets = ps.map((p) => p.words.map((w) => w.word).sort().join(' '));
      assert.equal(new Set(sets).size, 6, `${tier} ${lang}: ${sets.join(' | ')}`);
      if (tier === 't1') {
        const count = {};
        for (const p of ps) for (const w of p.words) count[w.word] = (count[w.word] || 0) + 1;
        assert.ok(Object.values(count).every((n) => n <= 2), `${lang} minis: ${JSON.stringify(count)}`);
        assert.ok(Object.keys(count).length >= 10, `${lang} minis show ${Object.keys(count).length} words`);
      }
      for (const p of ps) assert.equal(p.words[firstWord(p)].dir, 'A', `${tier} ${lang}: starts across`);
    }
  }
});

test('the drawings: no ids, links, scripts or styles; arrows both ways', () => {
  for (const svg of [tileSvg(), howSvg('nl'), howSvg('en'), arrowSvg('A'), arrowSvg('D'), bubbleSvg()]) assert.ok(!/\bid="|url\(#|<script|href=|style="/.test(svg));
  assert.notEqual(arrowSvg('A'), arrowSvg('D'));
  assert.notEqual(howSvg('nl'), howSvg('en'), 'the how-to word is in the language of play');
});

test('menu rounds are fixed per round and language; puzzles have no problems', () => {
  const a = makePuzzle({ tier: 't2', lang: 'nl', seed: roundSeed('t2-1', 'nl') });
  assert.deepEqual(a, makePuzzle({ tier: 't2', lang: 'nl', seed: roundSeed('t2-1', 'nl') }));
  assert.deepEqual(problems(a), []);
  assert.notEqual(roundSeed('t2-1', 'nl'), roundSeed('t2-1', 'en'));
  assert.equal(ROUNDS_PER_TIER, 6);
});

test('the free part: the 4-5 minis and the first two 6-7 puzzles; a transfer keeps stars, random puzzles and the last tier', () => {
  assert.equal(meta.group, 'puzzles');
  assert.equal(meta.isLocked({ tier: 't1', id: 't1-6' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2', id: 't2-2' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2', id: 't2-3' }, false), true);
  assert.equal(meta.isLocked({ tier: 't2', id: null }, false), true, 'random 6-7 is in the full version');
  assert.equal(meta.isLocked({ tier: 't3', id: 't3-1' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3', id: 't3-1' }, true), false);
  const out = sanitizePayload(JSON.parse('{"games":{"zweeds":{"stars":{"t1-1":3},"random":{"t3":2},"howSeen":{"t1":true},"lastTier":"t2"}}}'));
  assert.deepEqual(out.games.zweeds.stars, { 't1-1': 3 });
  assert.deepEqual(out.games.zweeds.random, { t3: 2 });
  assert.equal(out.games.zweeds.lastTier, 't2');
});
