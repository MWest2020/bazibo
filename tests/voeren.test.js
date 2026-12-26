// Dieren voeren (flag 'voeren'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the food data, the rounds,
// a choice, a count, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMALS, ANIMAL_IDS, FOODS, UNITS, UNIT_FOOD, TIERS, TIER_IDS } from '../web/games/voeren/data.js';
import { ROUND_LEN, ROUNDS_PER_TIER, fixedRound, makeRound, isRight, tryChoice, startQuestion, judgeCount, starsFor, askableFoods, MAX_TRIES } from '../web/games/voeren/rules.js';
import { meta } from '../web/games/voeren/meta.js';
import { allArt } from '../web/games/voeren/art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/voeren/strings.js';

const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];

test('the food data: own and never never overlap, every food and unit is known, and a unit is food the animal eats', () => {
  for (const [id, a] of Object.entries(ANIMALS)) {
    assert.ok(a.own.length >= 1 && a.never.length >= 2, id);
    for (const f of [...a.own, ...a.never]) assert.ok(FOODS.includes(f), `${id}: ${f}`);
    assert.ok(!a.own.some((f) => a.never.includes(f)), `${id}: own and never apart`);
    assert.ok(UNITS.includes(a.unit) && a.own.includes(UNIT_FOOD[a.unit]), `${id}: counts its own food`);
  }
  // nothing a child gives is called good or bad food, and nobody is hungry: no such words in the strings
  const T = allStrings();
  for (const l of ['nl', 'en', 'de']) {
    const all = Object.entries(T[l]).filter(([k]) => k.startsWith('voeren.')).map(([, v]) => v).join(' ');
    assert.ok(!/honger|hungry|hungrig|gezond|healthy|gesund|ongezond|fout|wrong|falsch/i.test(all), l);
  }
});

test('every round: ROUND_LEN questions, the same for the same id, one right answer among the options', () => {
  for (const tier of TIER_IDS) {
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
      const round = fixedRound(`${tier}-${r}`);
      assert.equal(round.questions.length, ROUND_LEN);
      assert.deepEqual(fixedRound(`${tier}-${r}`), round);
      round.questions.forEach((q, k) => {
        if (k) {
          const p = round.questions[k - 1];
          assert.notEqual(q.kind === 'animal' ? q.food : q.animal, p.kind === 'animal' ? p.food : p.animal, `${tier}-${r}: not the same twice in a row`);
        }
        assert.ok(TIERS[tier].animals.includes(q.animal), `${tier}: ${q.animal}`);
        if (q.kind === 'count') {
          assert.ok(q.n >= TIERS[tier].min && q.n <= TIERS[tier].max);
          assert.ok(q.pile.filter((u) => u === q.unit).length >= q.n, 'enough in the pile');
          assert.ok(q.pile.some((u) => u !== q.unit), 'another food in the pile');
          assert.ok(ANIMALS[q.animal].never.includes(q.other));
        } else {
          assert.equal(q.options.length, TIERS[tier].options);
          assert.equal(new Set(q.options).size, q.options.length);
          assert.equal(q.options.filter((o) => isRight(q, o)).length, 1, `${tier}-${r}: exactly one right`);
        }
      });
    }
  }
});

test('a choice: right, a first mistake counted once, the same one again nothing, the right one glows after MAX_TRIES', () => {
  const q = { kind: 'food', animal: 'koe', food: 'gras', options: ['gras', 'koekje', 'vis'] };
  let st = startQuestion();
  let r = tryChoice(st, q, 'koekje');
  assert.equal(r.right, false);
  assert.equal(r.counted, true);
  st = r.st;
  assert.equal(tryChoice(st, q, 'koekje').again, true);
  r = tryChoice(st, q, 'vis');
  assert.equal(r.counted, false, 'a mistake counts once per question');
  assert.equal(r.st.help, r.st.tried.length >= MAX_TRIES);
  assert.equal(tryChoice(r.st, q, 'gras').right, true);
  const q2 = { kind: 'animal', food: 'vis', animal: 'kat', options: ['koe', 'kat', 'paard'] };
  assert.equal(isRight(q2, 'kat'), true);
  assert.equal(isRight(q2, 'koe'), false);
});

test('a count: exactly the asked number of its food and nothing else', () => {
  const q = { kind: 'count', animal: 'kip', unit: 'korrel', n: 3, other: 'hooi', pile: [] };
  assert.equal(judgeCount(q, ['korrel', 'korrel', 'korrel']).right, true);
  assert.deepEqual(judgeCount(q, ['korrel', 'korrel']), { right: false, have: 2, other: 0, want: 3 });
  assert.equal(judgeCount(q, ['korrel', 'korrel', 'korrel', 'korrel']).right, false);
  assert.equal(judgeCount(q, ['korrel', 'korrel', 'korrel', 'hooi']).right, false);
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('"who eats this?" only asks a food that one animal eats and at least two never do', () => {
  for (const f of askableFoods(ANIMAL_IDS)) {
    assert.ok(ANIMAL_IDS.some((a) => ANIMALS[a].own.includes(f)), f);
    assert.ok(ANIMAL_IDS.filter((a) => ANIMALS[a].never.includes(f)).length >= 2, f);
  }
  assert.ok(askableFoods(ANIMAL_IDS).length >= 3);
});

test('the shell knows it: in GAMES, a loader, back to its menu, free 3-4, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'voeren'));
  assert.equal(typeof LOADERS.voeren, 'function');
  assert.equal(backAction({ screen: 'voeren' }), 'voeren-menu');
  assert.equal(backAction({ screen: 'voeren', overlay: 'card' }), 'voeren-menu');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
  assert.ok(['test', true, false].includes(RELEASE.voeren));
  for (const f of ['voeren.js', 'rules.js', 'data.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/voeren/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  const foods = [...FOODS];
  for (const svg of allArt(ANIMAL_IDS, foods, UNITS)) {
    assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
    assert.ok(svg.length > 60);
  }
});

test('every string in the eight languages, the same placeholders', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('voeren.') || k === 'games.voeren');
  assert.ok(keys.length > 80);
  for (const l of LANGS) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
});

test('a round is the same for a seed and different for others', () => {
  assert.deepEqual(makeRound({ tier: 't1', seed: 5 }), makeRound({ tier: 't1', seed: 5 }));
  assert.notDeepEqual(makeRound({ tier: 't1', seed: 5 }), makeRound({ tier: 't1', seed: 6 }));
});
