// Woordzoeker: every puzzle can be finished (AGENTS.md, Hard rules: completability). Every menu
// puzzle of every age in both languages, and SOLVABLE_SEEDS random puzzles per age and language:
//   - every word lies in the grid exactly once, in a direction its age allows, read with a scanner
//     of its own here (not the rules module's), and no other copy can be read in any direction;
//   - no BLOCKLIST word or BLOCKED_PART can be read anywhere, in any of the eight directions, and no
//     GRID_BLOCK word (rude words and slurs filler could spell) except inside a placed word read its
//     own way ("rape" in "grapes"); a German puzzle (woorden-de) no GRID_BLOCK_DE word either;
//   - the puzzle's newest direction is in it (down 4-5 and 6-7, diagonal in 4-5's last two puzzles
//     and at 8-10, backwards 9-10), and 4-5 always has a word across and one diagonal at most;
//   - for 4-5 the filler holds no first letter of a word;
//   - played to the end with the game's own rules: a child who drags each word (from either end)
//     finds them all, and a child who only asks for help is always led to a word it can then drag,
//     so nobody is ever stuck. A drag that finds nothing changes nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, LANGS, dirsFor, ROUNDS_PER_TIER, GRID_BLOCK, GRID_BLOCK_DE, makePuzzle, menuPuzzle, rememberWords, roundSeed, judge, nextHint, snapLine, rng } from '../web/games/woordzoeker/rules.js';
import { BLOCKLIST, BLOCKED_PARTS } from '../web/games/letters/bank.js';

const SOLVABLE_SEEDS = 200;
const STEP = { E: [0, 1], S: [1, 0], SE: [1, 1], NE: [-1, 1], W: [0, -1], N: [-1, 0], NW: [-1, -1], SW: [1, -1] };

/** Every reading of the grid: from every cell in every direction, the letters to the edge. */
function readings(grid) {
  const n = grid.length;
  const out = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      for (const [dir, [dr, dc]] of Object.entries(STEP)) {
        let s = '';
        for (let k = 0, rr = r, cc = c; rr >= 0 && cc >= 0 && rr < n && cc < n; k++, rr += dr, cc += dc) s += grid[rr][cc];
        out.push({ r, c, dir, s });
      }
    }
  }
  return out;
}

function check(p, where) {
  const T = TIERS[p.tier];
  // written out here, not taken from the rules module: 4-5 across and down, its puzzles 5 and 6 also diagonal
  const DIRS = p.tier === 't1' ? (p.round >= 5 ? ['E', 'S', 'SE'] : ['E', 'S']) : T.dirs;
  assert.deepEqual(dirsFor(p.tier, p.round).dirs, DIRS, `${where}: the directions`);
  const reads = readings(p.grid);
  for (const w of p.words) {
    const at = reads.filter((x) => x.s.startsWith(w.word));
    assert.equal(at.length, 1, `${where}: "${w.word}" can be read ${at.length} times`);
    const [one] = at;
    assert.ok(DIRS.includes(one.dir), `${where}: "${w.word}" runs ${one.dir}, not allowed at ${T.age}`);
    assert.deepEqual([one.r, one.c], w.cells[0], `${where}: "${w.word}" starts where the game thinks`);
  }
  const own = (x, len) => p.words.some((w) => {
    // the run from (x.r, x.c) in x.dir of `len` letters lies inside w, read w's own way
    if (w.dir !== x.dir) return false;
    const i = w.cells.findIndex(([r, c]) => r === x.r && c === x.c);
    return i >= 0 && i + len <= w.cells.length;
  });
  for (const x of reads) {
    for (const b of BLOCKLIST) assert.ok(!x.s.startsWith(b), `${where}: "${b}" can be read at ${x.r},${x.c} ${x.dir}`);
    for (const b of BLOCKED_PARTS) assert.ok(!x.s.includes(b), `${where}: "${b}"`);
    for (const b of p.lang === 'de' ? [...GRID_BLOCK, ...GRID_BLOCK_DE] : GRID_BLOCK) assert.ok(!x.s.startsWith(b) || own(x, b.length), `${where}: "${b}" can be read at ${x.r},${x.c} ${x.dir}`); // German puzzles: German words too (woorden-de)
  }
  const NEW = { t1: p.round >= 5 ? ['SE'] : ['S'], t2: ['S'], t3: ['SE', 'NE'], t4: ['W', 'N', 'NW', 'SW'] }[p.tier];
  assert.ok(p.words.some((w) => NEW.includes(w.dir)), `${where}: no word ${NEW.join('/')}`);
  if (p.tier === 't1') {
    assert.ok(p.words.some((w) => w.dir === 'E'), `${where}: no word across`);
    assert.ok(p.words.filter((w) => w.dir === 'SE').length <= 1, `${where}: more than one diagonal`);
    const firsts = new Set(p.words.map((w) => w.word[0]));
    const inWord = new Set(p.words.flatMap((w) => w.cells.map(([r, c]) => `${r},${c}`)));
    p.grid.forEach((row, r) => row.forEach((ch, c) => assert.ok(inWord.has(`${r},${c}`) || !firsts.has(ch), `${where}: filler ${ch} at ${r},${c}`)));
  }
}

/** A child who drags every word, from a random end, with a few drags that find nothing in between. */
function playByDrags(p, r, where) {
  const found = [];
  const n = p.grid.length;
  let guard = 0;
  while (found.length < p.words.length && guard++ < 200) {
    // a drag somewhere (often nothing): it finds a word only if it is exactly one
    const a = [Math.floor(r() * n), Math.floor(r() * n)];
    const [, end] = snapLine(n, a, [Math.floor(r() * n), Math.floor(r() * n)]);
    const k0 = judge(p, found, a, end);
    if (k0 >= 0) found.push(k0);
    const k = p.words.findIndex((_, i) => !found.includes(i));
    if (k < 0) break;
    const cs = p.words[k].cells;
    const [x, y] = r() < 0.5 ? [cs[0], cs[cs.length - 1]] : [cs[cs.length - 1], cs[0]];
    // the drag as the finger moves: snapped from the start to the end
    const [, snapped] = snapLine(n, x, y);
    const got = judge(p, found, x, snapped);
    assert.equal(got, k, `${where}: dragging "${p.words[k].word}" finds it`);
    found.push(got);
  }
  assert.equal(found.length, p.words.length, `${where}: every word found`);
  assert.equal(new Set(found).size, found.length);
}

/** A child who only asks for help: led to every word, then drags what glows. */
function playByHelp(p, where) {
  const found = [];
  let asked = null;
  for (let guard = 0; guard < p.words.length * 3 + 2 && found.length < p.words.length; guard++) {
    asked = nextHint(p, found, asked);
    assert.ok(asked, `${where}: help has something to show while words are left`);
    if (asked.step === 2) {
      const cs = asked.cells;
      const k = judge(p, found, cs[0], cs[cs.length - 1]);
      assert.equal(k, asked.word, `${where}: what help shows is a word to drag`);
      found.push(k);
    }
  }
  assert.equal(found.length, p.words.length, `${where}: help leads to every word`);
  assert.equal(nextHint(p, found, asked), null);
}

// with the release flag woordzoeker-meer (`more`) and without: both word pools
for (const more of [false, true]) for (const tier of TIER_IDS) {
  test(`${tier} (${TIERS[tier].age})${more ? ', woordzoeker-meer' : ''}: every menu puzzle and ${SOLVABLE_SEEDS} random ones per language can be finished`, () => {
    for (const lang of LANGS) {
      const seeds = [];
      for (let k = 1; k <= ROUNDS_PER_TIER; k++) seeds.push([`menu ${tier}-${k}`, roundSeed(`${tier}-${k}`, lang), k]);
      for (let s = 1; s <= SOLVABLE_SEEDS; s++) seeds.push([`seed ${s}`, s * 7919, null]);
      // 4-5's hardest puzzles (with a diagonal) over as many seeds too
      if (TIERS[tier].hardFrom) for (let s = 1; s <= SOLVABLE_SEEDS; s++) seeds.push([`hard seed ${s}`, s * 7919, TIERS[tier].hardFrom]);
      for (const [name, seed, round] of seeds) {
        const where = `${tier} ${lang} ${name}${more ? ' more' : ''}`;
        // a menu puzzle as the game makes it (none of the words of the puzzles before it, menuPuzzle)
        const p = name.startsWith('menu') ? menuPuzzle(tier, round, lang, more) : makePuzzle({ tier, lang, seed, round, more });
        assert.equal(p.words.length, TIERS[tier].count, where);
        check(p, where);
        playByDrags(p, rng(seed ^ 0x9e37), where);
        playByHelp(p, where);
      }
    }
  });
}

// a session of puzzles as the game makes them: random ones, and with woordzoeker-groter every menu
// puzzle from a new seed with its round's directions (4-5's 5 and 6 with a diagonal), the words shown
// lately last (`rememberWords`)
const SESSION = 42;
for (const more of [false, true]) for (const tier of TIER_IDS) {
  test(`${tier} (${TIERS[tier].age})${more ? ', woordzoeker-meer' : ''}: ${SESSION} random puzzles in a row in one session can be finished`, () => {
    for (const lang of LANGS) {
      let recent = [];
      for (let k = 1; k <= SESSION; k++) {
        const seed = k * 104729;
        const round = k % 7 || null; // menu rounds 1-6 and random, in turn
        const where = `${tier} ${lang} session puzzle ${k} (${round ? `round ${round}` : 'random'})${more ? ' more' : ''}`;
        const p = makePuzzle({ tier, lang, seed, round, avoid: recent, more });
        assert.equal(p.words.length, TIERS[tier].count, where);
        check(p, where);
        playByDrags(p, rng(seed ^ 0x9e37), where);
        playByHelp(p, where);
        recent = rememberWords(tier, lang, recent, p.words.map((w) => w.word), more);
      }
    }
  });
}
