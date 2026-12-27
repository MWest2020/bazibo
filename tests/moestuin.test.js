// Moestuin (flag 'moestuin'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the rounds, a choice, the
// stars, Groeiend plantje of diertje through its own handle, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, MAX_TRIES, VEGGIES, STAGES, TOOLS, TOOL_FOR, LIFE, fixedRound, makeRound, answerOf, after, startStep, choose, starsFor, harvestOf, endBasket, BASKET_MAX } from '../web/games/moestuin/rules.js';
import { meta } from '../web/games/moestuin/meta.js';
import { allArt, bedSvg, farmerSvg, harvestSvg } from '../web/games/moestuin/art.js';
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

test("Groeiend plantje of diertje: Moestuin is in its list and uses only its handle (start, endCard)", () => {
  assert.ok(GROW_GAMES.includes('moestuin'));
  const src = readFileSync(new URL('../web/games/moestuin/moestuin.js', import.meta.url), 'utf8');
  assert.match(src, /const grow = growHandle\(shell, 'moestuin'\);/);
  assert.match(src, /grow\.start\(\);/);
  assert.match(src, /shell\.showOverlay\(grow\.endCard\(\{/, 'a finished round grows it on the end card');
  assert.doesNotMatch(src, /grow\.step\(/);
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

test('the harvest (Mark, 26 Dec 2026: "Oogsten kan duidelijker en de groente laten zien"): the basket on a grown bed harvests its vegetable, nothing else does', () => {
  assert.equal(harvestOf({ kind: 'tool', veg: 'wortel', stage: 'grown' }), 'wortel');
  assert.equal(harvestOf({ kind: 'tool', veg: 'wortel', stage: 'sown' }), null);
  assert.equal(harvestOf({ kind: 'bed', beds: [{ veg: 'kool', stage: 'bare' }, { veg: 'pompoen', stage: 'grown' }, { veg: 'wortel', stage: 'sown' }], bed: 1, tool: 'mand' }), 'pompoen');
  assert.equal(harvestOf({ kind: 'bed', beds: [{ veg: 'kool', stage: 'bare' }], bed: 0, tool: 'zaadje' }), null);
  assert.equal(harvestOf({ kind: 'order', veg: 'kool', cards: ['zaad', 'plant', 'oogst'] }), null);
  // 4-5: every round harvests both its vegetables
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const steps = fixedRound(`t1-${r}`).steps;
    assert.deepEqual(steps.map(harvestOf).filter(Boolean), [steps[0].veg, steps[3].veg]);
  }
  // the end card's basket: what was harvested (at most BASKET_MAX), else the round's vegetables once each
  assert.deepEqual(endBasket(fixedRound('t1-1').steps, ['kool', 'wortel']), ['kool', 'wortel']);
  assert.equal(endBasket([], Array(9).fill('kool')).length, BASKET_MAX);
  const t3 = fixedRound('t3-1').steps;
  assert.deepEqual([...endBasket(t3, [])].sort(), [...new Set(t3.map((s) => s.veg))].sort());
  assert.ok(endBasket(fixedRound('t2-1').steps, []).length >= 1);
});

test('the art of the harvest: a grown bed shows its vegetable, the pulled-up one moves only with pull, the basket shows it', () => {
  for (const v of VEGGIES) {
    assert.match(bedSvg(v, 'grown'), new RegExp(v === 'wortel' ? '#ff8a3d' : v === 'kool' ? '#8fd18a' : '#ff9d3d'), `${v}: grown shows the vegetable`);
    const still = bedSvg(v, 'harvested');
    const pulled = bedSvg(v, 'harvested', { pull: true });
    assert.doesNotMatch(still, /ms-pull|ms-harvest/);
    assert.match(still, /class="ms-basket-veg"/);
    assert.match(pulled, /^<svg class="ms-harvest"/);
    assert.equal((pulled.match(/class="ms-pull /g) || []).length, v === 'wortel' ? 3 : 1);
    assert.match(pulled, new RegExp(`ms-pull-${v}0`));
  }
  // the carrots grow inside the soil: drawn before it, so the soil hides their roots until they are pulled up
  const grown = bedSvg('wortel', 'grown');
  assert.ok(grown.indexOf('#ff8a3d') < grown.indexOf('#8c5d3c'));
  const css = readFileSync(new URL('../web/games/moestuin/moestuin.css', import.meta.url), 'utf8');
  for (const k of ['wortel0', 'wortel1', 'wortel2', 'kool0', 'pompoen0']) assert.match(css, new RegExp(`\\.ms-pull-${k} \\{ --up`), k);
  // reduced motion: the end state at once (the animations only under no-preference)
  const calm = css.slice(css.indexOf('.ms-harvest .ms-pull { opacity: 0; }'));
  assert.ok(css.includes('.ms-harvest .ms-pull { opacity: 0; }'));
  assert.ok(calm.indexOf('@media (prefers-reduced-motion: no-preference)') < calm.indexOf('animation: ms-pull'));
  assert.ok(harvestSvg(['wortel', 'kool']).includes('#ff8a3d'));
});

test('the farmer (Mark: "Ook een blije boer kan mooi werken."): Blokje in a sun hat, a picture only, out of the way of taps', () => {
  const svg = farmerSvg();
  assert.match(svg, /aria-hidden="true"/);
  assert.match(svg, /data-item="zonnehoed"/);
  assert.match(svg, /class="dn-arm-l"/);
  assert.match(svg, /<g class="ms-farmer-smile"><path/, 'the smile, hidden only for the puzzled tilt');
  assert.match(svg, /class="ms-farmer-oh"/);
  const src = readFileSync(new URL('../web/games/moestuin/moestuin.js', import.meta.url), 'utf8');
  assert.match(src, /farmer\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(src, /react\('puzzled'\)/);
  assert.match(src, /react\('cheer'\)/);
  const css = readFileSync(new URL('../web/games/moestuin/moestuin.css', import.meta.url), 'utf8');
  assert.match(css, /\.ms-farmer \{[^}]*pointer-events: none/);
  // never sad or cross: only cheer and a puzzled tilt
  assert.deepEqual([...new Set(src.match(/react\('(\w+)'\)/g))].sort(), ["react('cheer')", "react('puzzled')"]);
});
