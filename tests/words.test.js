// The word bank of the word games (Letters, Egeltje, Slangetje): web/games/letters/bank.js, with
// the pairs from tools/gen-word-pairs.mjs and the pictures in pictures.js. What a word must be to
// reach a child's screen: no doubles, the right length and difficulty for its age band, plain
// letters, nothing on the blocklist, every word in both languages, and at least three times the
// words of 3 Dec 2026 in every band (Mark: "de woordspelletjes moeten meer woorden gaan bevatten").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANK, bankRows, BUILD_WORDS, LONG_WORDS, BLOCKLIST, BLOCKED_PARTS, gapsOf, oddStart, plainVowel, wordsOf } from '../web/games/letters/bank.js';
import { FIRST, MIDDLE_PAIRS } from '../web/games/letters/pairs.js';
import { WORDS, WORDS_MORE, BUILD, firstWords, middleWords, pictureOf } from '../web/games/letters/words.js';
import { PICTURE_IDS, wordPictureSvg } from '../web/games/letters/pictures.js';
import { WORDS as SNAKE_WORDS, MORE_WORDS } from '../web/games/slang/rules.js';
import { WORDS_BY_TIER } from '../web/games/slang/generate.js';
import { wordList, TIER_IDS as HOG_TIERS } from '../web/games/doolhof/rules.js';

const LANGS = ['nl', 'en'];
const TIERS = ['t1', 't2', 't3'];
const dupes = (list) => list.filter((x, k) => list.indexOf(x) !== k);

/** Every word that can be on a child's screen, per language, with where it comes from. */
function shown(lang) {
  const out = WORDS[lang].map(([w]) => [w, 'Letters']);
  for (const t of TIERS) for (const w of BUILD[lang][t]) out.push([w, `build ${t}`]);
  for (const t of HOG_TIERS) for (const w of wordList(lang, t)) out.push([w, `Egeltje ${t}`]);
  for (const [id, w] of Object.entries(SNAKE_WORDS)) out.push([w[lang].toLowerCase(), `Slangetje ${id}`]);
  return out;
}

/** Built letter by letter: Letters' build, Egeltje and Slangetje. */
function built(lang) {
  return [...BUILD[lang].t2, ...LONG_WORDS[lang], ...Object.values(SNAKE_WORDS).map((w) => w[lang].toLowerCase())];
}

// The counts of 3 Dec 2026, before the bank: Letters' 19 words, its build lists of 4 and 8 (7 in
// English), "first letter" 8 short words (9 in English) and 18 in all (19), "middle letter" 5, 12
// and 16 words (6, 12, 15), Egeltje's 7 long words and Slangetje's 11.
const BEFORE = {
  words: 19,
  first: { nl: { t1: 8, t3: 18 }, en: { t1: 9, t3: 19 } },
  middle: { nl: { t1: 5, t2: 12, t3: 16 }, en: { t1: 6, t2: 12, t3: 15 } },
  build: { nl: { t1: 4, t2: 8 }, en: { t1: 4, t2: 7 } },
  long: 7,
  snake: 11,
};

test('no doubles: one line per picture, every word once per language, every list without repeats', () => {
  assert.deepEqual(dupes(BANK.map(([p]) => p)), [], 'a picture twice');
  for (const lang of LANGS) {
    assert.deepEqual(dupes(WORDS[lang].map(([w]) => w)), [], `${lang}: a word twice`);
    for (const t of ['t1', 't2']) assert.deepEqual(dupes(BUILD_WORDS[lang][t]), [], `${lang} build ${t}`);
    assert.deepEqual(dupes(LONG_WORDS[lang]), [], `${lang} long words`);
    assert.deepEqual(dupes(Object.values(SNAKE_WORDS).map((w) => w[lang])), [], `${lang} Slangetje`);
  }
  assert.deepEqual(dupes(MORE_WORDS), []);
  assert.deepEqual(dupes(Object.keys(SNAKE_WORDS)), []);
});

test('every word has its picture, drawn, the same picture in both languages', () => {
  // BANK_MORE's pictures too (release flags <game>-meer: tests/woorden-meer.test.js checks its words)
  assert.deepEqual([...PICTURE_IDS].sort(), bankRows(true).map(([p]) => p).sort(), 'every picture has a word and every word a picture');
  for (const [pic] of BANK) assert.match(wordPictureSvg(pic), /^<svg class="[^"]*\bletters-pic\b[^"]*" viewBox="[\d. ]+" aria-hidden="true">[\s\S]+<\/svg>$/, pic);
  for (const pic of PICTURE_IDS) {
    const svg = wordPictureSvg(pic);
    assert.ok(!/\bid="|url\(#|<script|<image|href=|style="/.test(svg), `${pic}: self-contained, no ids, links or styles`);
  }
  for (const lang of LANGS) {
    for (const [w, where] of shown(lang)) assert.ok(PICTURE_IDS.includes(pictureOf(lang, w)), `${lang} ${w} (${where}) has no picture`);
  }
  for (const [id, w] of Object.entries(SNAKE_WORDS)) {
    if (!['egg', 'sun'].includes(id)) assert.ok(PICTURE_IDS.includes(id), `Slangetje ${id}`);
    for (const lang of LANGS) assert.equal(pictureOf(lang, w[lang].toLowerCase()), id, `Slangetje ${lang} ${w[lang]} is the bank's word for ${id}`);
  }
});

test('allowed characters: a-z only, no Dutch word starts with the lange ij, nothing built has an ij', () => {
  for (const lang of LANGS) {
    for (const [w, where] of shown(lang)) assert.match(w, /^[a-z]+$/, `${lang} ${w} (${where})`);
    for (const [w] of WORDS[lang]) assert.ok(w.length >= 2 && w.length <= 12, `${lang} ${w}: length`);
    for (const w of built(lang)) assert.ok(!w.includes('ij'), `${lang} ${w}: the lange ij is one letter, never an i and a j to build`);
  }
  for (const [w] of WORDS.nl) assert.ok(!w.startsWith('ij'), `nl ${w}: a capital IJ`);
  for (const w of Object.values(SNAKE_WORDS)) for (const lang of LANGS) assert.match(w[lang], /^[A-Z]+$/);
});

test('the blocklist: no rude, scary or violent word and no brand name on any screen', () => {
  for (const must of ['kut', 'poep', 'dood', 'mes', 'gun', 'kill', 'lego', 'cola']) assert.ok(BLOCKLIST.includes(must), must);
  for (const lang of LANGS) {
    for (const [w, where] of shown(lang)) {
      assert.ok(!BLOCKLIST.includes(w), `${lang} ${w} (${where}) is on the blocklist`);
      for (const part of BLOCKED_PARTS) assert.ok(!w.includes(part), `${lang} ${w} (${where}) contains ${part}`);
    }
  }
});

test('per band: length and difficulty', () => {
  // groups of letters that make one sound: never in a tier-1 word to build
  const groups = { nl: /(sch|ch|ng|ij|ei|ui|ou|au|eu|oe|ie|aa|ee|oo|uu)/, en: /(sh|ch|th|wh|ph|ck|ng|qu|ai|ay|ea|ee|oa|oo|ou|ow|oi|au|aw|er|ir|ur|(.)\2)/ };
  for (const lang of LANGS) {
    const words = new Set(WORDS[lang].map(([w]) => w));
    for (const w of BUILD[lang].t1) {
      assert.equal(w.length, 3, `${lang} build t1 ${w}: three letters`);
      assert.ok(!groups[lang].test(w), `${lang} build t1 ${w}: one sound per letter`);
    }
    for (const t of ['t2', 't3']) for (const w of BUILD[lang][t]) assert.ok(w.length >= 3 && w.length <= 4, `${lang} build ${t} ${w}`);
    for (const w of BUILD[lang].t1) assert.ok(BUILD[lang].t2.includes(w), `${lang} ${w}: tier 2 keeps the tier-1 words`);
    for (const t of TIERS) for (const w of BUILD[lang][t]) assert.ok(words.has(w), `${lang} build ${w} is a bank word`);
    for (const t of TIERS) {
      for (const [w] of firstWords(lang, t)) {
        assert.ok(!oddStart(lang, w), `${lang} first ${t} ${w}: starts with the plain sound of its letter`);
        if (t === 't1') assert.ok(w.length <= 4, `${lang} first t1 ${w}`);
      }
      for (const [w, at] of middleWords(lang, t)) {
        for (const k of at) assert.ok(gapsOf(lang, w).includes(k), `${lang} middle ${w} gap ${k}`);
        if (t === 't1') assert.ok(w.length <= 4 && at.every((k) => 'aeiou'.includes(w[k])), `${lang} middle t1 ${w}`);
        if (t === 't2') assert.ok(w.length <= 6, `${lang} middle t2 ${w}`);
      }
    }
    for (const w of LONG_WORDS[lang]) {
      assert.ok(w.length >= 5 && w.length <= 8, `${lang} long ${w}: 5 to 8 letters`);
      assert.ok(words.has(w), `${lang} long ${w} is a bank word`);
    }
    assert.deepEqual(wordList(lang, 't1'), [...BUILD[lang].t1]);
    assert.deepEqual(wordList(lang, 't3'), [...LONG_WORDS[lang]]);
  }
  // the snake: the youngest eat one short word, then up to six letters, the oldest any
  const longest = (id) => Math.max(SNAKE_WORDS[id].nl.length, SNAKE_WORDS[id].en.length);
  for (const id of WORDS_BY_TIER.tiny) assert.ok(longest(id) <= 4, `Slangetje tiny ${id}`);
  for (const id of WORDS_BY_TIER.small) assert.ok(longest(id) <= 6, `Slangetje small ${id}`);
  assert.deepEqual([...WORDS_BY_TIER.big].sort(), Object.keys(SNAKE_WORDS).sort());
});

test('gaps: never the first or last letter, never half of a sound pair, a doubled or a silent letter', () => {
  const cases = {
    nl: { huis: [], boot: [], peer: [], kat: [1], hond: [1, 2], appel: [3], druiven: [1, 4, 5], schildpad: [3, 4, 5, 6, 7], paddenstoel: [1, 4, 5, 6, 7], auto: [2] },
    en: { fish: [1], rocket: [1, 4], mushroom: [1, 4], grapes: [1, 2, 3], carrot: [1, 4], castle: [1, 2], bird: [], flower: [1], elephant: [1, 2, 5, 6],
      star: [1], car: [], torch: [], heart: [], square: [], garlic: [3, 4], parrot: [1, 4], orange: [1, 2] },
  };
  for (const lang of LANGS) {
    for (const [w, want] of Object.entries(cases[lang])) assert.deepEqual(gapsOf(lang, w), want, `${lang} ${w}`);
    for (const [w] of WORDS[lang]) for (const k of gapsOf(lang, w)) assert.ok(k >= 1 && k <= w.length - 2, `${lang} ${w}: ${k}`);
  }
  for (const w of ['auto', 'uil', 'ei', 'ui', 'giraf', 'citroen', 'cirkel', 'eekhoorn', 'aardbei', 'aardappel']) assert.ok(oddStart('nl', w), w);
  for (const w of ['owl', 'cheese', 'chick', 'shell', 'phone', 'onion', 'giraffe', 'circle']) assert.ok(oddStart('en', w), w);
  for (const w of ['geit', 'gans', 'kat', 'appel', 'egel', 'olifant']) assert.ok(!oddStart('nl', w), w);
  // middle letter, tier 1: a plain short vowel only
  for (const [lang, w, k] of [['nl', 'kat', 1], ['nl', 'bed', 1], ['en', 'cat', 1], ['en', 'frog', 2]]) assert.ok(plainVowel(lang, w, k), `${w} ${k}`);
  for (const [lang, w, k] of [['nl', 'egel', 2], ['en', 'ball', 1], ['en', 'salt', 1], ['en', 'kite', 1], ['en', 'lion', 1], ['en', 'bush', 1], ['en', 'star', 2]]) assert.ok(!plainVowel(lang, w, k), `${w} ${k}`);
});

test('pairs.js is made from this bank: every word with a first-letter or gap pair is a bank word, every pair differs in one letter', () => {
  // pairs.js covers BANK_MORE's words too (<game>-meer), so the checks run over the bigger list
  for (const lang of LANGS) {
    const words = new Set(WORDS_MORE[lang].map(([w]) => w));
    for (const [w, alts] of Object.entries(FIRST[lang])) {
      assert.ok(words.has(w), `${lang} FIRST ${w}`);
      for (const a of alts) assert.ok(a !== w && a.slice(1) === w.slice(1), `${lang} ${w}/${a}`);
    }
    for (const [w, gaps] of Object.entries(MIDDLE_PAIRS[lang])) {
      assert.ok(words.has(w), `${lang} MIDDLE ${w}`);
      assert.deepEqual(Object.keys(gaps).map(Number), gapsOf(lang, w), `${lang} ${w}: the gaps of bank.js (run tools/gen-word-pairs.mjs)`);
      for (const [at, alts] of Object.entries(gaps)) for (const a of alts) assert.ok(a[at] !== w[at] && a.slice(0, at) + a.slice(+at + 1) === w.slice(0, at) + w.slice(+at + 1), `${lang} ${w}/${a}`);
    }
    for (const [w] of WORDS_MORE[lang]) if (gapsOf(lang, w).length) assert.ok(w in MIDDLE_PAIRS[lang], `${lang} ${w} has gaps but no pairs (run tools/gen-word-pairs.mjs)`);
  }
  // the rude words a wrong letter would spell are among the pairs, so that letter is never offered
  assert.ok(MIDDLE_PAIRS.nl.kat[1].includes('kut'));
  assert.ok(FIRST.nl.soep.includes('poep'));
  for (const lang of LANGS) {
    for (const [w] of WORDS_MORE[lang]) {
      for (const bad of BLOCKLIST) {
        if (bad.length !== w.length || bad === w) continue;
        const diff = [...w].map((c, k) => (c === bad[k] ? -1 : k)).filter((k) => k >= 0);
        if (diff.length !== 1) continue;
        const at = diff[0];
        if (at === 0 && !oddStart(lang, w)) assert.ok((FIRST[lang][w] || []).includes(bad), `${lang} ${w}: a wrong first letter spells "${bad}" (run tools/gen-word-pairs.mjs)`);
        if (gapsOf(lang, w).includes(at)) assert.ok((MIDDLE_PAIRS[lang][w]?.[at] || []).includes(bad), `${lang} ${w}: a wrong letter in gap ${at} spells "${bad}"`);
      }
    }
  }
});

test('NL and EN: the same pictures, about as many words in every band, and three times the words of 3 Dec 2026', () => {
  assert.deepEqual(wordsOf('nl').map(([, p]) => p), wordsOf('en').map(([, p]) => p));
  const near = (a, b, what) => assert.ok(Math.min(a, b) >= 0.75 * Math.max(a, b), `${what}: nl ${a}, en ${b}`);
  for (const t of TIERS) {
    near(firstWords('nl', t).length, firstWords('en', t).length, `first ${t}`);
    near(middleWords('nl', t).length, middleWords('en', t).length, `middle ${t}`);
    near(BUILD.nl[t].length, BUILD.en[t].length, `build ${t}`);
  }
  near(LONG_WORDS.nl.length, LONG_WORDS.en.length, 'long words');
  for (const lang of LANGS) {
    assert.ok(WORDS[lang].length >= 3 * BEFORE.words, `${lang}: ${WORDS[lang].length} words`);
    for (const [t, n] of Object.entries(BEFORE.first[lang])) assert.ok(firstWords(lang, t).length >= 3 * n, `${lang} first ${t}: ${firstWords(lang, t).length}`);
    for (const [t, n] of Object.entries(BEFORE.middle[lang])) assert.ok(middleWords(lang, t).length >= 3 * n, `${lang} middle ${t}: ${middleWords(lang, t).length}`);
    for (const [t, n] of Object.entries(BEFORE.build[lang])) assert.ok(BUILD[lang][t].length >= 3 * n, `${lang} build ${t}: ${BUILD[lang][t].length}`);
    assert.ok(LONG_WORDS[lang].length >= 3 * BEFORE.long, `${lang} long: ${LONG_WORDS[lang].length}`);
  }
  assert.ok(Object.keys(SNAKE_WORDS).length >= 3 * BEFORE.snake, `Slangetje: ${Object.keys(SNAKE_WORDS).length}`);
});

test('the older words (older.js, Woordzoeker 8-10): plain, 4-9 letters, no lange ij, nothing blocked forwards or backwards, not in the bank, NL and EN line by line', async () => {
  const { OLDER_WORDS, olderWordsOf } = await import('../web/games/letters/older.js');
  const rev = (w) => [...w].reverse().join('');
  const blocked = (w) => BLOCKED_PARTS.some((p) => w.includes(p)) || BLOCKLIST.some((b) => b.length >= 3 && w.includes(b));
  assert.ok(OLDER_WORDS.length >= 80, `${OLDER_WORDS.length} words`);
  assert.deepEqual(dupes(OLDER_WORDS.map(([id]) => id)), [], 'an id twice');
  const bank = { nl: new Set(bankRows(true).map(([, nl]) => nl)), en: new Set(bankRows(true).map(([, , en]) => en)) };
  for (const lang of LANGS) {
    const list = olderWordsOf(lang);
    assert.equal(list.length, OLDER_WORDS.length, `${lang}: a word for every line`);
    assert.deepEqual(dupes(list), [], `${lang}: a word twice`);
    for (const w of list) {
      assert.match(w, /^[a-z]{4,9}$/, `${lang} ${w}`);
      assert.ok(!w.includes('ij'), `${lang} ${w}: no lange ij`);
      assert.ok(!blocked(w) && !blocked(rev(w)), `${lang} ${w}: holds a blocked word (forwards or backwards)`);
      assert.ok(!bank[lang].has(w), `${lang} ${w} is already in the bank`);
    }
  }
});
