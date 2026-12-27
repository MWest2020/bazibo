// Wie hoort bij wie? (flag 'wiebijwie'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the families, the
// rounds, a turn, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIES, ANIMALS, TIERS, TIER_IDS, ROUNDS_PER_TIER, fixedRound, makeRound, startGame, flip, hide, canFlip, mustHide, starsFor, familyOf } from '../web/games/wiebijwie/rules.js';
import { meta } from '../web/games/wiebijwie/meta.js';
import { allArt, faceSvg } from '../web/games/wiebijwie/art.js';
import { FARM_FRAMES } from '../web/games/speelplek/farm-art.js';
import { GARDEN_FRAMES } from '../web/games/tuintje/garden-art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/wiebijwie/strings.js';

test('six families of a mother and her young, every animal once', () => {
  assert.equal(FAMILIES.length, 6);
  assert.equal(new Set(ANIMALS).size, 12);
  for (const f of FAMILIES) assert.equal(familyOf(f.young), f);
});

test('every round: the tier\'s pairs, each family mother and young once', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${tier}-${r}`);
    assert.deepEqual(fixedRound(`${tier}-${r}`), round);
    assert.equal(round.cards.length, TIERS[tier].pairs * 2);
    assert.equal(new Set(round.cards).size, round.cards.length);
    for (const id of round.families) {
      const f = FAMILIES.find((x) => x.id === id);
      assert.ok(round.cards.includes(f.mother) && round.cards.includes(f.young), `${tier}-${r}: ${id}`);
    }
  }
});

test('a turn: a mother and her own young stay up; anything else turns back by hide; a found card never turns again', () => {
  const round = { tier: 't1', families: ['koe', 'kip', 'eend'], cards: ['koe', 'kip', 'kalf', 'eendje', 'kuiken', 'eend'] };
  let g = startGame(round);
  let r = flip(g, 0);
  assert.equal(r.result, 'first');
  r = flip(r.game, 1); // koe + kip
  assert.equal(r.result, 'miss');
  assert.ok(mustHide(r.game));
  assert.equal(canFlip(r.game, 2), false, 'two up: hide first');
  g = hide(r.game);
  assert.deepEqual(g.open, []);
  r = flip(flip(g, 0).game, 2); // koe + kalf
  assert.equal(r.result, 'pair');
  assert.equal(canFlip(r.game, 0), false);
  assert.equal(flip(r.game, 0).result, null);
  g = r.game;
  g = flip(flip(g, 1).game, 4).game; // kip + kuiken
  r = flip(flip(g, 3).game, 5); // eendje + eend
  assert.equal(r.result, 'over');
  assert.equal(r.game.turns, 4);
  assert.deepEqual([3, 6, 7, 9, 10].map((t) => starsFor(t, 3)), [3, 3, 2, 2, 1]);
});

test('the shell knows it: in GAMES, a loader, back to its menu, free at 3, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'wiebijwie'));
  assert.equal(typeof LOADERS.wiebijwie, 'function');
  assert.equal(backAction({ screen: 'wiebijwie' }), 'wiebijwie-menu');
  assert.equal(backAction({ screen: 'wiebijwie', overlay: 'card' }), 'wiebijwie-menu');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  assert.ok(['test', true, false].includes(RELEASE.wiebijwie));
  for (const f of ['wiebijwie.js', 'rules.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/wiebijwie/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: no ids, url(#), styles, scripts or text; a young one drawn smaller on its card than its mother', () => {
  for (const svg of allArt(ANIMALS)) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
  // a young one a little smaller than its mother on her card, but filling its card (no half card of sky): its size (the
  // square root of width x height, as a share of the card) 0.8 to 0.9 of hers; every animal clear of the card's sides
  const share = (id) => {
    const [x0, y0, x1, y1] = FARM_FRAMES[id] || GARDEN_FRAMES[id];
    const s = +faceSvg(id).match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/)[1];
    assert.ok((x1 - x0) / s <= 0.9005 && (y1 - y0 + 1) / s <= 0.8305, `${id}: margins`);
    return Math.sqrt((x1 - x0) * (y1 - y0)) / s;
  };
  for (const f of FAMILIES) {
    const k = share(f.young) / share(f.mother);
    assert.ok(k >= 0.8 && k <= 0.9, `${f.young}: ${k.toFixed(3)} of ${f.mother}`);
  }
});

test('every string in the eight languages, the same placeholders, never the word Memory', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('wiebijwie.') || k === 'games.wiebijwie');
  assert.ok(keys.length > 40);
  for (const l of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
    assert.ok(!/memory/i.test(T[l][k]), `${l}: ${k}`);
  }
});

test('a round is the same for a seed', () => {
  assert.deepEqual(makeRound({ tier: 't2', seed: 3 }), makeRound({ tier: 't2', seed: 3 }));
});
