import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freeSizeDone } from '../web/js/random.js';
import { RELEASE } from '../web/js/release.js';

// Dogudoku and Picturedoku (#269, Mark's "Doe maar", 14 Dec 2026): fresh puzzles after the free ones of a size, behind
// the release flag 'doku-meer'.

const load = (g) => {
  const p = JSON.parse(readFileSync(new URL(`../web/games/${g}/puzzles.json`, import.meta.url), 'utf8'));
  return Array.isArray(p) ? p : p.puzzles;
};

test("the release flag: live since Mark's \"alles mag live\" (15 Dec 2026)", () => {
  assert.ok(RELEASE['doku-meer'] === true || RELEASE['doku-meer'] === false, "true, or false after a kill; never back to 'test'");
});

test('a size opens only when every free puzzle of it has stars', () => {
  const puzzles = [
    { id: 1, n: 4, free: true },
    { id: 2, n: 4, free: true },
    { id: 3, n: 4 },
    { id: 4, n: 5 },
  ];
  assert.equal(freeSizeDone(puzzles, {}, 4), false);
  assert.equal(freeSizeDone(puzzles, { 1: 3 }, 4), false, 'one of two');
  assert.equal(freeSizeDone(puzzles, { 1: 3, 2: 1 }, 4), true);
  assert.equal(freeSizeDone(puzzles, { 1: 3, 2: 0 }, 4), false, 'no stars is not done');
  assert.equal(freeSizeDone(puzzles, { 1: 3, 2: 1, 3: 3, 4: 3 }, 5), false, 'a size without free puzzles never opens this way');
  assert.equal(freeSizeDone(puzzles, null, 4), false);
});

test('every size with a random card has free puzzles, so each can open', () => {
  for (const g of ['dogudoku', 'picturedoku']) {
    const puzzles = load(g);
    for (const n of new Set(puzzles.map((p) => p.n))) {
      const stars = Object.fromEntries(puzzles.filter((p) => p.free && p.n === n).map((p) => [p.id, 1]));
      assert.equal(freeSizeDone(puzzles, stars, n), true, `${g} ${n}x${n}`);
    }
  }
});

test('both games ask freshOpen for the card, the play and the win card; the full version as before', () => {
  // Picturedoku counts the free puzzles without the starters of 'picturedoku-4plus' (tests/picturedoku-4plus.test.js)
  for (const g of ['dogudoku', 'picturedoku']) {
    const src = readFileSync(new URL(`../web/games/${g}/${g}.js`, import.meta.url), 'utf8');
    assert.match(src, /const freshOpen = \(n\) => shell\.unlock\.owned \|\| \(isOn\('doku-meer'\) && freeSizeDone\((?:puzzles|shownPuzzles\(all, false\)), store\.loadProgress\(meta\.id\)\.stars, n\)\);/, g);
    assert.match(src, /locked: !freshOpen\(n\),/, `${g}: the card`);
    // Picturedoku asks randomOpen (Willekeurig per age, 'picturedoku-willekeurig'): freshOpen for every size's card but
    // the youngest's very easy 4×4, which is open like the free 4×4s
    assert.match(src, /if \(!(?:freshOpen\(sizeOf\(key\)\)|randomOpen\(key\))\) \{/, `${g}: playRandom`);
    assert.match(src, /nav === token && (?:freshOpen\(sizeOf\(key\)\)|randomOpen\(key\))/, `${g}: a puzzle made in the background is kept only while still open`);
    if (g === 'picturedoku') assert.match(src, /const randomOpen = \(key\) => \(RANDOM_TIERS\.find\(\(x\) => x\.key === key\)\?\.easy \? [^:]+ : freshOpen\(sizeOf\(key\)\)\);/, 'randomOpen: freshOpen but for the easy 4×4');
    assert.match(src, /if \(!shell\.unlock\.owned && tier && freshOpen\(done\.n\)\) \{/, `${g}: the win card`);
    assert.doesNotMatch(src, /locked: !shell\.unlock\.owned,/, `${g}: no card locked by ownership alone`);
  }
});
