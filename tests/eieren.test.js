// Eieren rapen (flag 'eieren'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the kinds, the rounds, a
// drop, a count, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, KIND_IDS, TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, NEST, MAX_TRIES, fixedRound, makeRound, startSort, dropEgg, sorted, countRight, starsFor } from '../web/games/eieren/rules.js';
import { meta } from '../web/games/eieren/meta.js';
import { allArt } from '../web/games/eieren/art.js';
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
