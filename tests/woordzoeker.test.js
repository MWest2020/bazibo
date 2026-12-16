// Woordzoeker (Word Search): the rules module. Lines and the snap of a drag, what a selection finds
// (either way round), the help in two steps, stars by help only, the tiers as Mark asked (4: 5x5,
// across and down, the last puzzles one diagonal word; 6-7: bigger; 8-10: also diagonal; backwards
// only at the top level), the word
// pools per language, the colours of found words under ink letters, the free part and the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, DIRS, dirsFor, isHard, LANGS, ROUNDS_PER_TIER, GRID_BLOCK, GRID_BLOCK_DE, blockedAt, starsFor, makePuzzle, menuPuzzle, rememberWords, roundSeed, judge, snapLine, lineCells, nextHint, wordPool, usable, holdsBlocked, cellsOf, problems } from '../web/games/woordzoeker/rules.js';
import { meta } from '../web/games/woordzoeker/meta.js';
import { FOUND_COLOURS, LETTER_INK, tileSvg, howSvg } from '../web/games/woordzoeker/art.js';
import { PICTURE_IDS } from '../web/games/letters/pictures.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('the ages as Mark asked: 5x5 at 4-5 across and down, its hardest also diagonal, then bigger grids and more directions; backwards only at the top', () => {
  assert.deepEqual(TIER_IDS, ['t1', 't2', 't3', 't4']);
  assert.equal(TIERS.t1.size, 5);
  // Mark, 4 Dec 2026: "Woordzoeker is enkel horizontaal? mag ook verticaal en moeilijkste level voor 3-5 diagonaal"
  assert.deepEqual(TIERS.t1.dirs, ['E', 'S']);
  assert.deepEqual(dirsFor('t1', 1), { dirs: ['E', 'S'], fresh: ['S'] });
  assert.deepEqual(dirsFor('t1', 4).dirs, ['E', 'S']);
  assert.deepEqual(dirsFor('t1', 5), { dirs: ['E', 'S', 'SE'], fresh: ['SE'] });
  assert.deepEqual(dirsFor('t1', 6).dirs, ['E', 'S', 'SE']);
  assert.deepEqual(dirsFor('t1', null).dirs, ['E', 'S'], 'random 4-5: across and down');
  assert.ok(!isHard('t1', 4) && isHard('t1', 5) && isHard('t1', 6) && !isHard('t1', null) && !isHard('t2', 6));
  for (let k = 1; k <= ROUNDS_PER_TIER; k++) {
    for (const lang of LANGS) {
      const p = makePuzzle({ tier: 't1', lang, seed: roundSeed(`t1-${k}`, lang), round: k });
      const dirs = p.words.map((w) => w.dir);
      assert.ok(dirs.includes('E') && dirs.includes(k >= 5 ? 'SE' : 'S'), `t1-${k} ${lang}: ${dirs}`);
      assert.ok(dirs.filter((d) => d === 'SE').length <= (k >= 5 ? 1 : 0), `t1-${k} ${lang}: one diagonal at most, only at the end (${dirs})`);
    }
  }
  assert.equal(TIERS.t1.count, 3);
  assert.equal(TIERS.t1.clue, 'pic');
  assert.equal(TIERS.t2.size, 7);
  assert.deepEqual([...TIERS.t2.dirs].sort(), ['E', 'S']);
  assert.equal(TIERS.t2.clue, 'both');
  assert.ok(TIERS.t3.size >= 9 && TIERS.t3.dirs.includes('SE'));
  assert.equal(TIERS.t3.clue, 'word');
  const back = ['W', 'N', 'NW', 'SW'];
  for (const t of ['t1', 't2', 't3']) for (const d of back) assert.ok(!TIERS[t].dirs.includes(d), `${t} never backwards`);
  for (const d of Object.keys(DIRS)) assert.ok(TIERS.t4.dirs.includes(d), `the top level has ${d}`);
  for (let k = 1; k < TIER_IDS.length; k++) assert.ok(TIERS[TIER_IDS[k]].size >= TIERS[TIER_IDS[k - 1]].size, 'grids grow with age');
});

test('problems: a 4-5 puzzle without a word across, puzzles 1-4 without a word down or with a diagonal, puzzles 5-6 with none or two diagonals are refused', () => {
  const p1 = makePuzzle({ tier: 't1', lang: 'nl', seed: roundSeed('t1-1', 'nl'), round: 1 });
  assert.deepEqual(problems(p1), []);
  const across = p1.words.find((w) => w.dir === 'E');
  const down = p1.words.find((w) => w.dir === 'S');
  // the same words read as another direction: only the direction checks are of interest here
  const as = (p, w, dir) => problems({ ...p, words: p.words.map((x) => (x === w ? { ...x, dir } : x)) });
  assert.ok(as(p1, across, 'S').some((m) => m.includes('no word across')) || p1.words.filter((w) => w.dir === 'E').length > 1);
  if (p1.words.filter((w) => w.dir === 'S').length === 1) assert.ok(as(p1, down, 'E').some((m) => m.includes('no word S')), 'puzzle 1 needs a word down');
  assert.ok(as(p1, down, 'SE').some((m) => m.includes('direction SE is not for 4-5')), 'no diagonal before puzzle 5');
  const p5 = makePuzzle({ tier: 't1', lang: 'nl', seed: roundSeed('t1-5', 'nl'), round: 5 });
  assert.deepEqual(problems(p5), []);
  const diag = p5.words.find((w) => w.dir === 'SE');
  assert.ok(as(p5, diag, 'E').some((m) => m.includes('no word SE')), 'puzzle 5 needs a diagonal');
  const other = p5.words.find((w) => w.dir !== 'SE' && w !== p5.words.find((x) => x.dir === 'E'));
  if (other) assert.ok(as(p5, other, 'SE').some((m) => m.includes('diagonal words at 4-5')), 'two diagonals are too many');
  assert.ok(problems({ ...p5, round: 2 }).some((m) => m.includes('direction SE')), 'the same puzzle as puzzle 2 is refused');
});

test('lines: across, down and diagonal only; a drag snaps to the nearest of eight directions inside the grid', () => {
  assert.deepEqual(lineCells([0, 0], [0, 2]), [[0, 0], [0, 1], [0, 2]]);
  assert.deepEqual(lineCells([2, 2], [0, 0]), [[2, 2], [1, 1], [0, 0]]);
  assert.equal(lineCells([0, 0], [1, 2]), null);
  assert.deepEqual(snapLine(5, [0, 0], [0, 4]), [[0, 0], [0, 4]]);
  assert.deepEqual(snapLine(5, [0, 0], [1, 4]), [[0, 0], [0, 4]], 'nearly across is across');
  assert.deepEqual(snapLine(5, [0, 0], [3, 4]), [[0, 0], [4, 4]], 'nearly diagonal is diagonal');
  assert.deepEqual(snapLine(5, [4, 0], [0, 1]), [[4, 0], [0, 0]], 'nearly up is up');
  assert.deepEqual(snapLine(5, [2, 2], [2, 2]), [[2, 2], [2, 2]]);
  for (const [a, b] of [[[0, 0], [4, 3]], [[4, 4], [0, 1]], [[2, 0], [0, 4]]]) {
    const [, end] = snapLine(5, a, b);
    assert.ok(lineCells(a, end), 'always a straight line');
    assert.ok(end.every((v) => v >= 0 && v < 5), 'inside the grid');
  }
  assert.equal(cellsOf(5, 0, 3, 'E', 3), null, 'a word never runs off the grid');
});

test('a selection finds a word from its first letter to its last, either way round, once', () => {
  const p = makePuzzle({ tier: 't3', lang: 'nl', seed: 7 });
  const w = p.words[2];
  const a = w.cells[0];
  const b = w.cells[w.cells.length - 1];
  assert.equal(judge(p, [], a, b), 2);
  assert.equal(judge(p, [], b, a), 2, 'dragged from the end to the start');
  assert.equal(judge(p, [2], a, b), -1, 'a found word is not found again');
  assert.equal(judge(p, [], a, a), -1);
  if (w.cells.length > 2) assert.equal(judge(p, [], a, w.cells[w.cells.length - 2]), -1, 'half a word is not the word');
});

test('help: first letter, then the whole word; it moves on when that word is found; stars by help only', () => {
  const p = makePuzzle({ tier: 't2', lang: 'en', seed: 3 });
  const h1 = nextHint(p, [], null);
  assert.equal(h1.word, 0);
  assert.equal(h1.step, 1);
  assert.deepEqual(h1.cells, [p.words[0].cells[0]]);
  const h2 = nextHint(p, [], h1);
  assert.equal(h2.step, 2);
  assert.deepEqual(h2.cells, p.words[0].cells);
  assert.equal(nextHint(p, [], h2).step, 2, 'stays on the whole word');
  assert.equal(nextHint(p, [0], h2).word, 1, 'the next word once that one is found');
  assert.equal(nextHint(p, p.words.map((_, k) => k), null), null);
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 1, 1, 1]);
});

test('words: the youngest only pictures from the build lists, 6-7 pictures with words, 8-10 also the older words; NL and EN about as many', () => {
  for (const tier of TIER_IDS) {
    const T = TIERS[tier];
    const sizes = {};
    for (const lang of LANGS) {
      const pool = wordPool(tier, lang);
      sizes[lang] = pool.length;
      assert.ok(pool.length >= T.count * 6, `${tier} ${lang}: ${pool.length} words, enough for many puzzles`);
      for (const { word, pic } of pool) {
        assert.ok(word.length >= T.minLen && word.length <= T.maxLen && word.length <= T.size, `${tier} ${lang} ${word}: length`);
        assert.ok(usable(word, lang), `${tier} ${lang} ${word}`);
        if (T.clue !== 'word') assert.ok(PICTURE_IDS.includes(pic), `${tier} ${lang} ${word}: a picture`);
      }
      if (tier === 't3' || tier === 't4') assert.ok(pool.some((x) => !x.pic), `${tier} ${lang}: older words too`);
    }
    assert.ok(Math.min(sizes.nl, sizes.en) / Math.max(sizes.nl, sizes.en) >= 0.75, `${tier}: NL ${sizes.nl}, EN ${sizes.en}`);
  }
  for (const w of ['kip', 'shell', 'butterfly', 'pop']) assert.ok(!usable(w), `${w}: blocked forwards or backwards, or a palindrome`);
  assert.ok(holdsBlocked('xxkutxx') && holdsBlocked('abfuckab') && !holdsBlocked('zonvis'));
});

test('found colours: ink letters stay readable on every one (4.5:1), and they differ', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  assert.ok(FOUND_COLOURS.length >= Math.max(...TIER_IDS.map((t) => TIERS[t].count)), 'a colour for every word of the biggest puzzle');
  assert.equal(new Set(FOUND_COLOURS).size, FOUND_COLOURS.length);
  for (const c of FOUND_COLOURS) assert.ok(ratio(c, LETTER_INK) >= 4.5, `${c}: ${ratio(c, LETTER_INK).toFixed(2)}`);
});

test('the drawings: no ids, links, scripts or styles', () => {
  for (const svg of [tileSvg(), howSvg()]) assert.ok(!/\bid="|url\(#|<script|href=|style="/.test(svg));
});

// Mark, 8 Dec 2026: "Bij woordzoeker krijg ik wel 2x dezelfde woordzoeker 2x achter elkaar op age
// 4-5": with 38 words and a seed per puzzle, 4-5's puzzles 1 and 2 (and 3 and 4) shared two of their
// three pictures. Now the six puzzles of an age share no word, and random puzzles in a row neither.
test('the menu puzzles of an age share no word, so the next puzzle never shows the same pictures', () => {
  for (const lang of LANGS) {
    for (const tier of TIER_IDS) {
      const all = [];
      for (let k = 1; k <= ROUNDS_PER_TIER; k++) all.push(...menuPuzzle(tier, k, lang).words.map((w) => w.word));
      assert.equal(new Set(all).size, all.length, `${tier} ${lang}: ${all.join(' ')}`);
      assert.equal(all.length, ROUNDS_PER_TIER * TIERS[tier].count);
    }
    // puzzle 1 is the puzzle of before; every menu puzzle is the same every time
    assert.deepEqual(menuPuzzle('t1', 1, lang), makePuzzle({ tier: 't1', lang, seed: roundSeed('t1-1', lang), round: 1 }));
    assert.equal(menuPuzzle('t1', 3, lang), menuPuzzle('t1', 3, lang));
    assert.ok(Object.isFrozen(menuPuzzle('t1', 3, lang).words[0].cells[0]), 'the shared puzzle cannot be changed');
    assert.ok(menuPuzzle('t1', 5, lang).words.some((w) => w.dir === 'SE'), `${lang}: 4-5 puzzle 5 keeps its diagonal`);
  }
  // the case Mark saw (English 4-5: puzzles 1 and 2 had salt and star, 3 and 4 jar and owl)
  const words = (k) => menuPuzzle('t1', k, 'en').words.map((w) => w.word);
  for (let k = 1; k < ROUNDS_PER_TIER; k++) assert.ok(!words(k).some((w) => words(k + 1).includes(w)), `en t1-${k} and t1-${k + 1}`);
});

test('random puzzles in a row: never a word of the puzzle before, every word once before one comes back', () => {
  for (const lang of LANGS) {
    for (const tier of TIER_IDS) {
      const per = TIERS[tier].count;
      const pool = wordPool(tier, lang).length;
      let recent = [];
      let prev = [];
      const seen = [];
      for (let k = 0; k < 30; k++) {
        const p = makePuzzle({ tier, lang, seed: (k + 1) * 2654435761, avoid: recent });
        const ws = p.words.map((w) => w.word);
        assert.ok(!ws.some((w) => prev.includes(w)), `${tier} ${lang} puzzle ${k + 1} repeats a word of the one before: ${ws} after ${prev}`);
        // a word comes back only when most of the pool has been shown since (the bag)
        for (const w of ws) {
          const at = seen.lastIndexOf(w);
          if (at >= 0) assert.ok(seen.length - at >= pool - 2 * per - per, `${tier} ${lang}: ${w} back after ${seen.length - at} words`);
        }
        seen.push(...ws);
        recent = rememberWords(tier, lang, recent, ws);
        assert.ok(recent.length <= pool - 2 * per, `${tier} ${lang}: the bag leaves room for fresh words`);
        prev = ws;
      }
    }
  }
  // without words to avoid, a seed gives exactly the puzzle of before
  assert.deepEqual(makePuzzle({ tier: 't2', lang: 'nl', seed: 42, avoid: [] }), makePuzzle({ tier: 't2', lang: 'nl', seed: 42 }));
  // rememberWords: newest last, each word once
  assert.deepEqual(rememberWords('t1', 'nl', ['zon', 'vis', 'kat'], ['vis', 'bal', 'pet']), ['zon', 'kat', 'vis', 'bal', 'pet']);
});

test('menu rounds are fixed per round and language; random seeds differ', () => {
  assert.deepEqual(makePuzzle({ tier: 't1', lang: 'nl', seed: roundSeed('t1-1', 'nl') }), makePuzzle({ tier: 't1', lang: 'nl', seed: roundSeed('t1-1', 'nl') }));
  assert.notDeepEqual(makePuzzle({ tier: 't1', lang: 'nl', seed: roundSeed('t1-1', 'nl') }).grid, makePuzzle({ tier: 't1', lang: 'nl', seed: roundSeed('t1-2', 'nl') }).grid);
  assert.notEqual(roundSeed('t2-3', 'nl'), roundSeed('t2-3', 'en'));
  assert.equal(ROUNDS_PER_TIER, 6);
});

test('the free part is 4-5; a transfer keeps stars, random puzzles and the last tier', () => {
  assert.equal(meta.group, 'puzzles');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  for (const t of ['t2', 't3', 't4']) assert.equal(meta.isLocked({ tier: t }, false), true);
  assert.equal(meta.isLocked({ tier: 't4' }, true), false);
  const out = sanitizePayload(JSON.parse('{"games":{"woordzoeker":{"stars":{"t1-1":3},"random":{"t3":2},"howSeen":{"t1":true},"lastTier":"t3"}}}'));
  assert.deepEqual(out.games.woordzoeker.stars, { 't1-1': 3 });
  assert.deepEqual(out.games.woordzoeker.random, { t3: 2 });
  assert.equal(out.games.woordzoeker.lastTier, 't3');
});

test('the grid blocklist: the words agy found in filler are on it, and a placed word may hold one only read its own way', () => {
  for (const w of ['anal', 'isis', 'fck', 'fuk', 'kike', 'ruk', 'teef', 'neuk', 'trut', 'drol', 'kots', 'porn', 'anus', 'twat', 'turd', 'wank', 'shag', 'kkk', 'gvd', 'spic', 'tard', 'suck', 'slag']) {
    assert.ok(GRID_BLOCK.includes(w), w);
  }
  assert.ok(blockedAt('xxneukxx').length && !blockedAt('zonvis').length);
  for (const w of ['grapes', 'cucumber', 'schelp']) assert.ok(usable(w), `${w}: may be hidden (its blocked part is read only its own way)`);
  const p = makePuzzle({ tier: 't4', lang: 'en', seed: 11 });
  assert.deepEqual(problems(p), []);
});

// German (#261, the shared release flag woorden-de): its own words, its own blocked words, and the Dutch and
// English puzzles exactly as before (the German blocklist only checks German puzzles).
test('German: picture words for 4-5 and 6-7, written words for 8-10, nothing with an umlaut, no rude word in any line', async () => {
  const { DE_BANK, DE_BANK_MORE, BANK, BANK_MORE } = await import('../web/games/letters/bank.js');
  const { OLDER_DE, OLDER_WORDS } = await import('../web/games/letters/older.js');
  const pics = new Set([...BANK, ...BANK_MORE].map(([p]) => p));
  for (const [pic, w] of [...Object.entries(DE_BANK), ...Object.entries(DE_BANK_MORE)]) {
    assert.ok(pics.has(pic), `${pic}: a picture of the bank`);
    assert.match(w, /^[a-z]+$/, `${pic}: ${w} a-z only (no ä, ö, ü or ß)`);
  }
  const olderIds = new Set(OLDER_WORDS.map(([id]) => id));
  for (const [id, w] of Object.entries(OLDER_DE)) {
    assert.ok(olderIds.has(id), id);
    assert.match(w, /^[a-z]{4,9}$/, `${id}: ${w}`);
  }
  const all = [...Object.values(DE_BANK), ...Object.values(DE_BANK_MORE), ...Object.values(OLDER_DE)];
  assert.equal(new Set(all).size, all.length, 'no German word twice');
  for (const tier of TIER_IDS) for (const more of [false, true]) {
    assert.ok(wordPool(tier, 'de', more).length >= TIERS[tier].count * 6, `${tier}${more ? ' more' : ''}: enough German words`);
    for (let k = 1; k <= ROUNDS_PER_TIER; k++) assert.deepEqual(problems(menuPuzzle(tier, k, 'de', more)), [], `${tier}-${k} de`);
  }
  assert.ok(blockedAt('xxarschxx', 'de').length && !blockedAt('xxarschxx', 'nl').length, 'the German blocklist checks German puzzles only');
  // a-z, and with an umlaut or ß the words a grid can only hold with woorden-de-2 (letters/alphabet.js)
  for (const w of GRID_BLOCK_DE) assert.match(w, /^[a-zäöüß]+$/, w);
  for (const w of all) assert.ok(!GRID_BLOCK_DE.some((b) => w === b), `${w} is not itself blocked`);
});
