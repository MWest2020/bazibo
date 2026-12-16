// Zweedse puzzel: every puzzle can be finished (AGENTS.md, Hard rules: completability). Every menu
// puzzle of every age in both languages, and SOLVABLE_SEEDS random puzzles per age and language:
//   - checked here on their own (not with the rules module's `problems`): every word has its own clue
//     square right before its first letter, never on a letter; every run of two or more letters
//     across or down is exactly one of the words; crossings share their letter; the words hang
//     together; every letter of every word is on that word's keys;
//   - typed to the end with the game's own typing rules (squares of right words and Help's letters
//     are kept), word by word, from the keys only;
//   - a child who types random keys into random words and then only taps Help always ends with
//     every word right: nobody is ever stuck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, tierOf, TIER_IDS, PUZZLE_LANGS, ROUNDS_PER_TIER, makePuzzle, menuSeed, rememberWords, emptyFill, typeLetter, helpFor, wordRight, allRight, cellKey, rng } from '../web/games/zweeds/rules.js';

const SOLVABLE_SEEDS = 200;

function check(p, where) {
  const T = tierOf(p.tier, p.lang);
  assert.equal(p.words.length, T.count, where);
  assert.ok(p.w <= T.maxW && p.h <= T.maxH, `${where}: ${p.w}x${p.h}`);
  const grid = Array.from({ length: p.h }, () => Array(p.w).fill(''));
  for (const w of p.words) {
    const [dr, dc] = w.dir === 'A' ? [0, 1] : [1, 0];
    w.cells.forEach(([r, c], k) => {
      assert.deepEqual([r, c], [w.cells[0][0] + dr * k, w.cells[0][1] + dc * k], `${where}: ${w.word} is a straight line`);
      assert.ok(r >= 0 && c >= 0 && r < p.h && c < p.w, `${where}: ${w.word} on the grid`);
      assert.ok(!grid[r][c] || grid[r][c] === w.word[k], `${where}: ${w.word} crosses another letter at ${r},${c}`);
      grid[r][c] = w.word[k];
    });
    assert.deepEqual(w.clueAt, [w.cells[0][0] - dr, w.cells[0][1] - dc], `${where}: ${w.word}'s clue right before it`);
    for (const ch of w.word) assert.ok(p.keys[p.words.indexOf(w)].includes(ch), `${where}: ${ch} of ${w.word} on its keys`);
    if (!T.text) assert.ok(w.pic && !w.clue && !w.text, `${where}: ${w.word} a picture`);
    if (p.lang === 'de' && w.text) assert.ok(!w.pic && !w.clue, `${where}: ${w.word} a German written clue`); // woorden-de-2
  }
  const clues = p.words.map((w) => cellKey(...w.clueAt));
  assert.equal(new Set(clues).size, clues.length, `${where}: a clue square each`);
  for (const w of p.words) assert.ok(w.clueAt[0] >= 0 && w.clueAt[1] >= 0 && w.clueAt[0] < p.h && w.clueAt[1] < p.w && !grid[w.clueAt[0]][w.clueAt[1]], `${where}: ${w.word}'s clue on the grid, not on a letter`);
  // every run of letters is a word
  let runs = 0;
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    for (let r = 0; r < p.h; r++) {
      for (let c = 0; c < p.w; c++) {
        if (!grid[r][c] || (grid[r - dr]?.[c - dc])) continue;
        let len = 0;
        while (grid[r + dr * len]?.[c + dc * len]) len++;
        if (len < 2) continue;
        runs++;
        const dir = dr ? 'D' : 'A';
        assert.ok(p.words.some((w) => w.dir === dir && w.cells[0][0] === r && w.cells[0][1] === c && w.word.length === len), `${where}: the run at ${r},${c} ${dir} (${len}) is no word`);
      }
    }
  }
  assert.equal(runs, p.words.length, `${where}: one run per word`);
  // hang together
  const seen = new Set([0]);
  for (let grow = true; grow; ) {
    grow = false;
    p.words.forEach((w, i) => {
      if (!seen.has(i) && [...seen].some((j) => p.words[j].cells.some(([a, b]) => w.cells.some(([x, y]) => a === x && b === y)))) {
        seen.add(i);
        grow = true;
      }
    });
  }
  assert.equal(seen.size, p.words.length, `${where}: the words hang together`);
}

const keptOf = (p, given, right) => {
  const s = new Set(given);
  for (const i of right) for (const [r, c] of p.words[i].cells) s.add(cellKey(r, c));
  return s;
};

function typeAll(p, where) {
  let fill = emptyFill(p);
  const right = new Set();
  p.words.forEach((w, i) => {
    const kept = keptOf(p, [], right);
    let k = w.cells.findIndex(([r, c]) => !kept.has(cellKey(r, c)));
    while (k >= 0 && !wordRight(p, fill, i)) {
      assert.ok(p.keys[i].includes(w.word[k]));
      const out = typeLetter(p, fill, kept, i, k, w.word[k]);
      fill = out.fill;
      if (out.next === k) break;
      k = out.next;
    }
    assert.ok(wordRight(p, fill, i), `${where}: ${w.word} typed right`);
    p.words.forEach((_, j) => wordRight(p, fill, j) && right.add(j));
  });
  assert.ok(allRight(p, fill), `${where}: every word right`);
}

function randomThenHelp(p, r, where) {
  let fill = emptyFill(p);
  const given = new Set();
  const marks = new Set();
  const right = new Set();
  const update = () => p.words.forEach((_, j) => wordRight(p, fill, j) && right.add(j));
  for (let n = 0; n < 30; n++) {
    const i = Math.floor(r() * p.words.length);
    const k = Math.floor(r() * p.words[i].cells.length);
    const keys = p.keys[i];
    fill = typeLetter(p, fill, keptOf(p, given, right), i, k, keys[Math.floor(r() * keys.length)]).fill;
    update();
  }
  let helps = 0;
  for (let i = 0; i < p.words.length; i++) {
    for (let h = helpFor(p, fill, i, marks); h; h = helpFor(p, fill, i, marks)) {
      assert.ok(++helps < 200, `${where}: help ends`);
      if (h.kind === 'marks') for (const [a, b] of h.cells) marks.add(cellKey(a, b));
      else {
        fill = { ...fill, [cellKey(...h.cell)]: h.ch };
        given.add(cellKey(...h.cell));
        marks.delete(cellKey(...h.cell));
      }
      update();
    }
  }
  assert.ok(allRight(p, fill), `${where}: help alone leads to the end`);
}

// with the release flag zweeds-meer (`more`) and without: both word pools, menu and random
for (const more of [false, true]) for (const tier of TIER_IDS) {
  test(`${tier} (${TIERS[tier].age})${more ? ', zweeds-meer' : ''}: every menu puzzle and ${SOLVABLE_SEEDS} random ones per language can be finished`, () => {
    for (const lang of PUZZLE_LANGS) {
      const seeds = [];
      for (let k = 1; k <= ROUNDS_PER_TIER; k++) seeds.push([`menu ${tier}-${k}`, menuSeed(`${tier}-${k}`, lang, more)]);
      for (let s = 1; s <= SOLVABLE_SEEDS; s++) seeds.push([`seed ${s}`, s * 7919]);
      for (const [name, seed] of seeds) {
        const where = `${tier} ${lang} ${name}${more ? ' more' : ''}`;
        const p = makePuzzle({ tier, lang, seed, more });
        check(p, where);
        typeAll(p, where);
        randomThenHelp(p, rng(seed ^ 0x5bd1), where);
      }
    }
  });
}

// zweeds-meer: fresh and random puzzles in a row in one session (the session's words last, as the game deals them)
for (const tier of TIER_IDS) {
  test(`${tier} (${TIERS[tier].age}), zweeds-meer: 60 fresh puzzles in a row in one session can be finished, and the next never repeats a word of the one before`, () => {
    for (const lang of PUZZLE_LANGS) {
      let recent = [];
      let before = [];
      for (let s = 1; s <= 60; s++) {
        const seed = s * 104729;
        const p = makePuzzle({ tier, lang, seed, more: true, avoid: recent });
        const where = `${tier} ${lang} session ${s}`;
        check(p, where);
        typeAll(p, where);
        const words = p.words.map((w) => w.word);
        assert.deepEqual(words.filter((w) => before.includes(w)), [], `${where}: a word of the puzzle before`);
        before = words;
        recent = rememberWords(tier, lang, recent, words, true);
      }
    }
  });
}
