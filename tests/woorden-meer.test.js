// More words and pictures for the smallest word pools (release flags letters-meer, zweeds-meer,
// woordzoeker-meer and doolhof-meer; Mark's mail of
// 8 Dec 2026: "Ja, top. En ik snap dat er meer tekeningen gemaakt moeten worden. Het is wel nodig voor
// de speelbaarheid"). The bank's BANK_MORE and BUILD_MORE (web/games/letters/bank.js) keep every rule
// of the bank (tests/words.test.js checks the flag-off lists), each word has its own drawing, and the
// games take them only when asked (`more`): with it off, every pool is exactly as before. These tests
// pass `more` themselves, so they hold whatever the flag says (true, 'test' or false after a kill).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, BANK_MORE, BUILD_MORE, bankRows, buildWords, BUILD_WORDS, BLOCKLIST, BLOCKED_PARTS } from '../web/games/letters/bank.js';
import { WORDS, WORDS_MORE, firstWords, middleWords, pictureOf } from '../web/games/letters/words.js';
import { makeRound, roundWords, ROUND_LEN } from '../web/games/letters/round.js';
import { PICTURE_IDS, wordPictureSvg } from '../web/games/letters/pictures.js';
import { MORE_ART } from '../web/games/letters/pictures-more.js';
import { FIRST } from '../web/games/letters/pairs.js';
import * as WZ from '../web/games/woordzoeker/rules.js';
import * as ZW from '../web/games/zweeds/rules.js';
import { wordList } from '../web/games/doolhof/rules.js';
import { RELEASE } from '../web/js/release.js';

const LANGS = ['nl', 'en'];
const dupes = (list) => list.filter((x, k) => list.indexOf(x) !== k);

test('the flags exist, one per game, each a kill-switch line (true, false or test)', () => {
  for (const id of ['letters-meer', 'zweeds-meer', 'woordzoeker-meer', 'doolhof-meer']) {
    assert.ok(Object.prototype.hasOwnProperty.call(RELEASE, id), id);
    assert.ok([true, false, 'test'].includes(RELEASE[id]), id);
  }
});

test('BANK_MORE: one row per picture, no word twice per language, none already in the bank', () => {
  assert.deepEqual(dupes(bankRows(true).map(([p]) => p)), [], 'a picture twice');
  for (const lang of LANGS) {
    assert.deepEqual(dupes(WORDS_MORE[lang].map(([w]) => w)), [], `${lang}: a word twice`);
    assert.equal(WORDS_MORE[lang].length, BANK.length + BANK_MORE.length);
  }
  assert.deepEqual(WORDS_MORE.nl.map(([, p]) => p), WORDS_MORE.en.map(([, p]) => p), 'the same pictures in both languages');
});

test('every new word: plain letters, a picture of its own, nothing blocked', () => {
  for (const [pic, nl, en] of BANK_MORE) {
    for (const [lang, w] of [['nl', nl], ['en', en]]) {
      assert.match(w, /^[a-z]{3,12}$/, `${lang} ${w}`);
      assert.ok(!BLOCKLIST.includes(w), `${lang} ${w} is on the blocklist`);
      for (const part of BLOCKED_PARTS) assert.ok(!w.includes(part), `${lang} ${w} holds ${part}`);
      assert.equal(pictureOf(lang, w), pic, `${lang} ${w}: its picture`);
    }
    assert.ok(!nl.startsWith('ij'), `nl ${nl}: a capital IJ`);
    assert.ok(PICTURE_IDS.includes(pic), `${pic}: drawn`);
    const svg = wordPictureSvg(pic);
    assert.match(svg, /^<svg class="[^"]*\bletters-pic\b[^"]*" viewBox="[\d. ]+" aria-hidden="true">[\s\S]+<\/svg>$/, pic);
    assert.ok(!/\bid="|url\(#|<script|<image|<text|href=|style="|<use\b|<defs\b|filter=/.test(svg), `${pic}: self-contained, no ids, links, text or styles`);
  }
  // every drawing of pictures-more.js has its row, in the 48x48 outline style
  for (const [id, inner] of Object.entries(MORE_ART)) {
    assert.ok(BANK_MORE.some(([p]) => p === id), `${id}: a drawing without a word`);
    assert.match(inner, /stroke="#3b2a22"/, `${id}: the ink outline`);
  }
});

test('BUILD_MORE keeps the build rules: tier 1 three letters, one sound per letter; tier 2 three or four; no ij', () => {
  const groups = { nl: /(sch|ch|ng|ij|ei|ui|ou|au|eu|oe|ie|aa|ee|oo|uu)/, en: /(sh|ch|th|wh|ph|ck|ng|qu|ai|ay|ea|ee|oa|oo|ou|ow|oi|au|aw|er|ir|ur|(.)\2)/ };
  for (const lang of LANGS) {
    const words = new Set(WORDS_MORE[lang].map(([w]) => w));
    const base = new Set([...BUILD_WORDS[lang].t1, ...BUILD_WORDS[lang].t2]);
    assert.deepEqual(dupes([...BUILD_MORE[lang].t1, ...BUILD_MORE[lang].t2]), [], `${lang}: a word twice`);
    for (const w of BUILD_MORE[lang].t1) {
      assert.equal(w.length, 3, `${lang} t1 ${w}`);
      assert.ok(!groups[lang].test(w), `${lang} t1 ${w}: one sound per letter`);
      if (lang === 'nl') assert.ok(!/[db]$/.test(w), `nl t1 ${w}: a final d or b sounds like t or p`);
      if (lang === 'en') assert.ok(!w.endsWith('e'), `en t1 ${w}: a silent e`);
    }
    for (const w of [...BUILD_MORE[lang].t1, ...BUILD_MORE[lang].t2]) {
      assert.ok(w.length >= 3 && w.length <= 4, `${lang} ${w}`);
      assert.ok(!w.includes('ij'), `${lang} ${w}: the lange ij`);
      assert.ok(words.has(w), `${lang} ${w} is a bank word`);
      assert.ok(!base.has(w), `${lang} ${w} is already a build word`);
      assert.ok(BANK_MORE.some(([, nl, en]) => (lang === 'en' ? en : nl) === w), `${lang} ${w}: a new word of BANK_MORE`);
    }
    // tier 2 keeps every tier-1 word, as before
    for (const w of buildWords(lang, 't1', true)) assert.ok(buildWords(lang, 't2', true).includes(w), `${lang} ${w} in tier 2`);
  }
});

test('flag off: every list exactly as before; flag on: the old words first, then the new', () => {
  for (const lang of LANGS) {
    for (const t of ['t1', 't2']) {
      assert.deepEqual([...buildWords(lang, t)], [...BUILD_WORDS[lang][t]], `${lang} build ${t}`);
      const on = buildWords(lang, t, true);
      assert.deepEqual(on.slice(0, BUILD_WORDS[lang][t].length), [...BUILD_WORDS[lang][t]], `${lang} build ${t} on`);
    }
    assert.deepEqual(WORDS_MORE[lang].slice(0, WORDS[lang].length), [...WORDS[lang]]);
    const old = new Set(WORDS[lang].map(([w]) => w));
    for (const t of ['t1', 't2', 't3']) {
      for (const [w] of firstWords(lang, t)) assert.ok(old.has(w), `${lang} first ${t} ${w} without the flag`);
      for (const [w] of middleWords(lang, t)) assert.ok(old.has(w), `${lang} middle ${t} ${w} without the flag`);
    }
    for (const tier of WZ.TIER_IDS) for (const x of WZ.wordPool(tier, lang)) assert.ok(old.has(x.word) || !x.pic, `woordzoeker ${tier} ${lang} ${x.word}`);
    for (const tier of ZW.TIER_IDS) for (const x of ZW.wordPool(tier, lang)) assert.ok(old.has(x.word) || !x.pic, `zweeds ${tier} ${lang} ${x.word}`);
    // pairs.js knows the new words (first letter: kat no m for mat), so a wrong tap is never a fair answer
    assert.ok(Object.keys(FIRST[lang]).some((w) => !old.has(w)), `${lang}: pairs for the new words`);
  }
});

test('the counts: about 40 words in each of the smallest pools with the flag on (Mark: "nodig voor de speelbaarheid")', () => {
  const sizes = {};
  for (const lang of LANGS) {
    sizes[`letters build t1 ${lang}`] = [buildWords(lang, 't1').length, buildWords(lang, 't1', true).length];
    sizes[`zweeds 4-5 ${lang}`] = [ZW.wordPool('t1', lang).length, ZW.wordPool('t1', lang, true).length];
    sizes[`woordzoeker 4-5 ${lang}`] = [WZ.wordPool('t1', lang).length, WZ.wordPool('t1', lang, true).length];
    sizes[`egeltje t1 ${lang}`] = [wordList(lang, 't1').length, wordList(lang, 't1', true).length];
  }
  for (const [what, [off, on]] of Object.entries(sizes)) {
    assert.ok(off < 50, what);
    assert.ok(on >= 38, `${what}: ${on} with the flag on (${off} before)`);
    assert.ok(on >= 2.5 * off || off >= 30, `${what}: ${off} -> ${on}`);
  }
});

test('Letters: a fresh round deals the words shown lately last, so two in a row share none', () => {
  for (const lang of LANGS) {
    for (const mode of ['build', 'first', 'middle']) {
      const pool = roundWords(mode, 't1', lang, true);
      assert.ok(pool.length >= 2 * ROUND_LEN[mode], `${lang} ${mode}: ${pool.length} words`);
      let recent = [];
      let before = [];
      for (let s = 1; s <= 30; s++) {
        const qs = makeRound({ mode, tier: 't1', lang, seed: s * 7919, more: true, avoid: recent });
        const words = qs.map((q) => q.word);
        assert.equal(new Set(words).size, words.length, `${lang} ${mode} ${s}: a word twice in a round`);
        assert.deepEqual(words.filter((w) => before.includes(w)), [], `${lang} ${mode} ${s}: a word of the round before`);
        before = words;
        recent = [...recent.filter((w) => !words.includes(w)), ...words].slice(-Math.max(0, pool.length - 2 * ROUND_LEN[mode]));
      }
    }
    // without avoid and more: exactly the round of before (the same seed, the same questions)
    const a = makeRound({ mode: 'build', tier: 't1', lang, seed: 42 });
    const b = makeRound({ mode: 'build', tier: 't1', lang, seed: 42, more: false, avoid: [] });
    assert.deepEqual(a, b);
  }
});

test('Zweedse puzzel and Woordzoeker: the menu puzzles with the flag on show many of the new words, each the same every time', () => {
  for (const lang of LANGS) {
    const zw = new Set();
    for (let k = 1; k <= ZW.ROUNDS_PER_TIER; k++) {
      const seed = ZW.menuSeed(`t1-${k}`, lang, true);
      assert.equal(seed, ZW.menuSeed(`t1-${k}`, lang, true));
      for (const w of ZW.makePuzzle({ tier: 't1', lang, seed, more: true }).words) zw.add(w.word);
    }
    assert.ok(zw.size >= 10, `zweeds ${lang} 4-5: ${zw.size} different words in the six puzzles`);
    const wz = new Set();
    for (let k = 1; k <= WZ.ROUNDS_PER_TIER; k++) for (const w of WZ.menuPuzzle('t1', k, lang, true).words) wz.add(w.word);
    assert.equal(wz.size, WZ.ROUNDS_PER_TIER * WZ.TIERS.t1.count, `woordzoeker ${lang} 4-5: the six puzzles share no word`);
  }
});

test('Egeltje: a fresh Woordjes garden deals the words of the gardens before last', async () => {
  const R = await import('../web/games/doolhof/rules.js');
  for (const lang of LANGS) {
    for (const tier of ['t1', 't2']) {
      let recent = [];
      let before = [];
      for (let s = 1; s <= 30; s++) {
        const words = R.createRound({ mode: 'word', tier, lang, seed: s * 7919, more: true, avoid: recent }).words.map((w) => w.word);
        assert.deepEqual(words.filter((w) => before.includes(w)), [], `${lang} ${tier} ${s}: a word of the garden before`);
        before = words;
        recent = [...recent.filter((w) => !words.includes(w)), ...words].slice(-20);
      }
      // without avoid: exactly the garden of before
      assert.deepEqual(R.createRound({ mode: 'word', tier, lang, seed: 5 }).words, R.createRound({ mode: 'word', tier, lang, seed: 5, avoid: [] }).words);
    }
  }
});
