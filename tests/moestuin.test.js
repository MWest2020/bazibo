// Moestuin (flag 'moestuin'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the rounds, a choice, the
// stars, Groeiend plantje of diertje through its own handle, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, MAX_TRIES, VEGGIES, STAGES, TOOLS, TOOL_FOR, LIFE, fixedRound, makeRound, answerOf, after, startStep, choose, starsFor } from '../web/games/moestuin/rules.js';
import { meta } from '../web/games/moestuin/meta.js';
import { allArt } from '../web/games/moestuin/art.js';
import { GAMES as GROW_GAMES } from '../web/js/groeibeloning.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/moestuin/strings.js';

test('a bed: bare, sown, grown, harvested; the seed sows, water grows, the basket harvests', () => {
  assert.deepEqual(STAGES.slice(0, 3).map((s) => TOOL_FOR[s]), TOOLS);
  assert.equal(after('bare'), 'sown');
  assert.equal(after('sown'), 'grown');
  assert.equal(after('grown'), 'harvested');
});

test('every round: ROUND_LEN steps, the same for the same id, each with its answer among the choices', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${tier}-${r}`);
    assert.deepEqual(fixedRound(`${tier}-${r}`), round);
    assert.equal(round.steps.length, ROUND_LEN);
    for (const s of round.steps) {
      assert.ok(VEGGIES.includes(s.veg ?? s.beds?.[0].veg));
      if (s.kind === 'tool') assert.ok(TOOLS.includes(answerOf(s)));
      if (s.kind === 'bed') {
        assert.equal(new Set(s.beds.map((b) => b.stage)).size, 3, 'three different stages');
        assert.equal(s.beds.filter((b) => TOOL_FOR[b.stage] === s.tool).length, 1, 'exactly one bed needs the tool');
      }
      if (s.kind === 'order') {
        assert.deepEqual(s.cards.filter((c) => LIFE.includes(c)), s.cards);
        assert.deepEqual([...s.shown].sort(), [...s.cards].sort());
        assert.notDeepEqual(s.shown, s.cards, 'never shown in order');
      }
    }
  }
  // t1: two vegetables, sown, watered, harvested in that order
  const t1 = fixedRound('t1-1').steps;
  assert.deepEqual(t1.map((s) => s.stage), ['bare', 'sown', 'grown', 'bare', 'sown', 'grown']);
});

test('a choice: right moves on, a mistake counted once per step, the same one again nothing, the right one glows after MAX_TRIES', () => {
  const s = { kind: 'tool', veg: 'kool', stage: 'sown' };
  let st = startStep();
  let r = choose(s, st, 'mand');
  assert.equal(r.right, false);
  assert.equal(r.counted, true);
  st = r.st;
  assert.equal(choose(s, st, 'mand').again, true);
  r = choose(s, st, 'zaadje');
  assert.equal(r.counted, false);
  assert.equal(r.st.help, r.st.tried.length >= MAX_TRIES);
  assert.equal(choose(s, r.st, 'gieter').done, true);
  // in order: a card at a time, a mistake counted once for the whole step
  const o = { kind: 'order', veg: 'wortel', cards: ['zaad', 'plant', 'oogst'], shown: ['oogst', 'zaad', 'plant'] };
  st = startStep();
  r = choose(o, st, 'plant');
  assert.equal(r.counted, true);
  r = choose(o, r.st, 'zaad');
  assert.equal(r.right && !r.done, true);
  r = choose(o, r.st, 'oogst');
  assert.equal(r.counted, false, 'counted once per step');
  r = choose(o, r.st, 'plant');
  r = choose(o, r.st, 'oogst');
  assert.equal(r.done, true);
  assert.deepEqual([0, 1, 2, 3].map(starsFor), [3, 2, 2, 1]);
});

test("Groeiend plantje of diertje: Moestuin is in its list and uses only its handle (start, step, endCard)", () => {
  assert.ok(GROW_GAMES.includes('moestuin'));
  const src = readFileSync(new URL('../web/games/moestuin/moestuin.js', import.meta.url), 'utf8');
  assert.match(src, /const grow = growHandle\(shell, 'moestuin'\);/);
  assert.match(src, /grow\.start\(ROUND_LEN, \$\('#ms-dots'\)\);/);
  assert.match(src, /grow\.step\(\); \/\/ the step is done/);
  assert.match(src, /shell\.showOverlay\(grow\.endCard\(\{/);
  // a step only after a right choice that ends the step (never on a mistake)
  const pickFn = src.slice(src.indexOf('function pick('), src.indexOf('function next('));
  assert.ok(pickFn.indexOf('grow.step()') > pickFn.indexOf('if (!r.done)'), 'only when the step is done');
});

test('the shell knows it: in GAMES, a loader, back to its menu, free 4-5, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'moestuin'));
  assert.equal(typeof LOADERS.moestuin, 'function');
  assert.equal(backAction({ screen: 'moestuin' }), 'moestuin-menu');
  assert.equal(backAction({ screen: 'moestuin', overlay: 'card' }), 'moestuin-menu');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.ok(['test', true, false].includes(RELEASE.moestuin));
  for (const f of ['moestuin.js', 'rules.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/moestuin/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  for (const svg of allArt(VEGGIES, STAGES, TOOLS, LIFE)) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
});

test('every string in the eight languages, the same placeholders', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('moestuin.') || k === 'games.moestuin');
  assert.ok(keys.length > 50);
  for (const l of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
});

test('a round is the same for a seed', () => {
  for (const tier of TIER_IDS) assert.deepEqual(makeRound({ tier, seed: 3 }), makeRound({ tier, seed: 3 }));
  assert.ok(TIERS.t1 && TIERS.t3);
});
