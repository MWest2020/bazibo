// Eieren rapen (flag 'eieren'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the kinds, the rounds, a
// drop, a count, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, KIND_IDS, TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, NEST, MAX_TRIES, fixedRound, makeRound, startSort, dropEgg, sorted, countRight, starsFor } from '../web/games/eieren/rules.js';
import { meta } from '../web/games/eieren/meta.js';
import { allArt, EGG_SPOTS, basketSvg } from '../web/games/eieren/art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/eieren/strings.js';

test('each kind of egg differs by colour and by pattern (never colour alone)', () => {
  assert.equal(new Set(KIND_IDS.map((k) => KINDS[k].fill)).size, KIND_IDS.length);
  assert.equal(new Set(KIND_IDS.map((k) => KINDS[k].mark)).size, KIND_IDS.length);
});

test('every round: sorting has every basket as often, counting asks 2 to 5 and never more than the nest', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${tier}-${r}`);
    assert.deepEqual(fixedRound(`${tier}-${r}`), round);
    if (round.kind === 'sort') {
      assert.equal(round.baskets.length, TIERS[tier].baskets);
      assert.equal(round.eggs.length, ROUND_LEN);
      for (const b of round.baskets) assert.equal(round.eggs.filter((e) => e === b).length, ROUND_LEN / round.baskets.length);
    } else {
      assert.equal(round.counts.length, ROUND_LEN);
      for (const n of round.counts) assert.ok(n >= TIERS[tier].min && n <= TIERS[tier].max && n <= NEST);
      for (let n = TIERS[tier].min; n <= TIERS[tier].max; n++) assert.ok(round.counts.includes(n), `${tier}-${r}: ${n}`);
      round.counts.forEach((n, k) => k && assert.notEqual(n, round.counts[k - 1]));
    }
  }
});

test('a drop: its own basket keeps it; another sends it back, counted once per egg; after MAX_TRIES its basket glows', () => {
  const round = { kind: 'sort', baskets: ['stip', 'streep', 'hart'], eggs: ['stip', 'streep', 'hart', 'stip', 'streep', 'hart'] };
  let st = startSort(round);
  let r = dropEgg(round, st, 0, 'streep');
  assert.equal(r.right, false);
  assert.equal(r.counted, true);
  st = r.st;
  assert.equal(dropEgg(round, st, 0, 'streep').again, true);
  r = dropEgg(round, st, 0, 'hart');
  assert.equal(r.counted, false);
  assert.equal(r.help, r.st.tries[0].length >= MAX_TRIES);
  st = r.st;
  assert.equal(st.mistakes, 1);
  r = dropEgg(round, st, 0, 'stip');
  assert.equal(r.right, true);
  assert.equal(r.st.at[0], 'stip');
  assert.equal(dropEgg(round, r.st, 0, 'stip').again, true, 'an egg in a basket stays there');
  assert.equal(sorted(r.st), false);
  assert.equal(countRight(3, 3), true);
  assert.equal(countRight(3, 4), false);
  assert.deepEqual([0, 1, 2, 3].map(starsFor), [3, 2, 2, 1]);
});

test('the shell knows it: in GAMES, a loader, back to its menu, free at 3, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'eieren'));
  assert.equal(typeof LOADERS.eieren, 'function');
  assert.equal(backAction({ screen: 'eieren' }), 'eieren-menu');
  assert.equal(backAction({ screen: 'eieren', overlay: 'card' }), 'eieren-menu');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.ok(['test', true, false].includes(RELEASE.eieren));
  for (const f of ['eieren.js', 'rules.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/eieren/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  for (const svg of allArt()) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
});

test('eggs lie in the basket (Mark, 26 Dec 2026: "Boven 3 zweven ze."): 0 to 6, every foot inside the opening or behind the front wall', () => {
  // the basket's opening: the ellipse round (40, 26), rx 35, ry 8; the front wall from its front half down to y 68; an
  // egg is 13.2 wide and 16 high at scale 1, standing on its foot (x, y); the handle's top is at y 7.5
  for (let n = 0; n <= 6; n++) {
    const spots = EGG_SPOTS[n];
    assert.equal(spots.length, n, `${n} eggs, ${n} spots`);
    for (const [x, y, s] of spots) {
      const u = (x - 40) / 35;
      const inOpening = u * u + ((y - 26) / 8) ** 2 < 1;
      const behindWall = Math.abs(u) < 1 && y > 26 + 8 * Math.sqrt(1 - u * u) && y < 68;
      assert.ok(inOpening || behindWall, `${n} eggs: the foot at ${x},${y} floats`);
      assert.ok(x - 6.6 * s > 5 && x + 6.6 * s < 75, `${n} eggs: ${x} sticks out at the side`);
      assert.ok(y - 16 * s > 7.5, `${n} eggs: ${x},${y} over the handle`);
    }
    // the front row in front of the back row: drawn later, lower
    for (let i = 1; i < spots.length; i++) assert.ok(spots[i][1] >= spots[i - 1][1] - 1.2, `${n} eggs: drawn back to front`);
  }
  // a basket draws as many eggs as it holds (each egg has its outline path twice: fill and line)
  const eggs = (svg) => (svg.match(/M0,-16 C4\.6,-16/g) || []).length;
  for (let n = 0; n <= 6; n++) assert.equal(eggs(basketSvg('stip', n)), 2 * n + 2, `stip ${n}`); // + the label's egg
  for (let n = 0; n <= 6; n++) assert.equal(eggs(basketSvg(null, n)), 2 * n, `plain ${n}`);
  assert.equal(eggs(basketSvg(null, 9)), 12, 'never more than six drawn');
});

test('the art: no tag with the same attribute twice', () => {
  for (const svg of allArt()) for (const tag of svg.match(/<[a-z]+\s[^>]*>/g) || []) {
    const names = [...tag.matchAll(/\s([a-zA-Z:-]+)=/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length, tag.slice(0, 120));
  }
});

test('every string in the eight languages, the same placeholders', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('eieren.') || k === 'games.eieren');
  assert.ok(keys.length > 40);
  for (const l of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
});

test('a round is the same for a seed', () => {
  assert.deepEqual(makeRound({ tier: 't2', seed: 9 }), makeRound({ tier: 't2', seed: 9 }));
});
