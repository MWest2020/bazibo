// Moestuin (flag 'moestuin'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the rounds, a choice, the
// stars, Groeiend plantje of diertje through its own handle, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, RETIRED_TIERS, HOW_KEY, ROUND_LEN, MAX_TRIES, VEGGIES, STAGES, TOOLS, TOOL_FOR, LIFE, fixedRound, makeRound, nextRoundId, stepKey, gardenKey, answerOf, after, startStep, choose, starsFor, harvestOf, endBasket, BASKET_MAX } from '../web/games/moestuin/rules.js';
import { meta } from '../web/games/moestuin/meta.js';
import { allArt, bedSvg, farmerSvg, harvestSvg, toolSvg } from '../web/games/moestuin/art.js';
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

/** Every menu round, and 300 generated ones per tier (m1 with each vegetable). */
function* allRounds() {
  for (const tier of TIER_IDS) {
    for (let r = 1; r <= TIERS[tier].rounds; r++) yield fixedRound(`${tier}-${r}`);
    for (let seed = 1; seed <= 300; seed++) yield makeRound({ tier, seed, veg: tier === 'm1' ? VEGGIES[seed % 3] : null });
  }
}
/** What a step is about: the tool's bed, the bed that needs the tool, the pictures' vegetable. */
const subject = (s) => (s.kind === 'bed' ? s.beds[s.bed].veg : s.veg);

test('every round: ROUND_LEN steps, the same for the same id, each with its answer among the choices', () => {
  for (const round of allRounds()) {
    const t = TIERS[round.tier];
    assert.equal(round.steps.length, ROUND_LEN);
    for (const s of round.steps) {
      assert.ok(VEGGIES.includes(subject(s)));
      if (s.kind === 'tool') assert.ok(TOOLS.includes(answerOf(s)));
      if (s.kind === 'bed') {
        assert.equal(s.beds.length, t.beds);
        assert.equal(new Set(s.beds.map((b) => b.stage)).size, t.beds, 'different stages');
        assert.equal(new Set(s.beds.map((b) => b.veg)).size, t.beds, 'different vegetables');
        assert.equal(s.beds.filter((b) => TOOL_FOR[b.stage] === s.tool).length, 1, 'exactly one bed needs the tool');
        assert.equal(TOOL_FOR[s.beds[s.bed].stage], s.tool);
      }
      if (s.kind === 'order') {
        assert.equal(s.cards.length, t.cards);
        assert.deepEqual(s.cards, LIFE.filter((c) => s.cards.includes(c)), 'the pictures in the order of a life');
        assert.deepEqual([...s.shown].sort(), [...s.cards].sort());
        assert.notDeepEqual(s.shown, s.cards, 'never shown in order');
      }
    }
  }
  for (const tier of TIER_IDS) for (let r = 1; r <= TIERS[tier].rounds; r++) assert.deepEqual(fixedRound(`${tier}-${r}`), fixedRound(`${tier}-${r}`));
});

test('the rounds (Mark, 27 Dec 2026: "werkt maar voor elke groente 1x. Geen 6 rondes."): no step twice in a round, every vegetable in every round, the kinds mixed', () => {
  for (const round of allRounds()) {
    const { steps, tier } = round;
    const keys = steps.map(stepKey);
    assert.equal(new Set(keys).size, keys.length, `${tier}: a step twice: ${keys}`);
    assert.deepEqual([...new Set(steps.map(subject))].sort(), [...VEGGIES].sort(), `${tier}: every vegetable`);
    assert.ok(new Set(steps.map((s) => s.kind)).size >= 2, `${tier}: more than one kind of step`);
    // sow, water, harvest of one vegetable: at most once a round (only at 4-5, where it is the round's start)
    const runs = VEGGIES.filter((v) => ['bare', 'sown', 'grown'].every((st) => steps.some((s) => s.kind === 'tool' && s.veg === v && s.stage === st)));
    assert.equal(runs.length, tier === 'm1' ? 1 : 0, `${tier}: the sequence ${runs}`);
    if (tier !== 'm1') assert.ok(steps.every((s, i) => i === 0 || s.kind !== steps[i - 1].kind), `${tier}: the same kind twice in a row`);
    assert.ok(steps.some((s) => harvestOf(s)), `${tier}: something harvested`);
    // never the same garden twice in a round (the same vegetables at the same stages, wherever the beds stand)
    const gardens = steps.filter((s) => s.kind === 'bed').map(gardenKey);
    assert.equal(new Set(gardens).size, gardens.length, `${tier}: a garden twice: ${gardens}`);
    // a bed step never asks for the same tool twice in a round
    const bedTools = steps.filter((s) => s.kind === 'bed').map((s) => s.tool);
    assert.equal(new Set(bedTools).size, bedTools.length);
  }
  // 4-5: round n sows, waters and harvests VEGGIES[n-1] (each vegetable's sequence once in the menu), then two beds,
  // then the same vegetable's pictures in order
  assert.equal(TIERS.m1.rounds, VEGGIES.length);
  for (let r = 1; r <= TIERS.m1.rounds; r++) {
    const steps = fixedRound(`m1-${r}`).steps;
    assert.deepEqual(steps.slice(0, 3).map((s) => [s.kind, s.veg, s.stage]), ['bare', 'sown', 'grown'].map((st) => ['tool', VEGGIES[r - 1], st]));
    assert.deepEqual(steps.slice(3).map((s) => s.kind), ['bed', 'bed', 'order']);
    assert.equal(steps[5].veg, VEGGIES[r - 1]);
  }
  // no two menu rounds of a tier the same
  for (const tier of TIER_IDS) {
    const all = Array.from({ length: TIERS[tier].rounds }, (_, k) => fixedRound(`${tier}-${k + 1}`).steps.map(stepKey).join('|'));
    assert.equal(new Set(all).size, all.length, tier);
  }
  // harder by age: more beds and pictures, never fewer
  const ages = TIER_IDS.map((id) => TIERS[id]);
  assert.deepEqual(ages.map((t) => t.age), ['4-5', '5-6', '6-7']);
  for (let k = 1; k < ages.length; k++) assert.ok(ages[k].beds >= ages[k - 1].beds && ages[k].cards >= ages[k - 1].cards);
  assert.ok(ages[2].beds > ages[0].beds && ages[2].cards > ages[0].cards);
});

test('ids keep their meaning: the first version\'s t1-t3 rounds are retired, never a menu round again; the menu goes on in order', () => {
  for (const tier of RETIRED_TIERS) {
    assert.ok(!TIER_IDS.includes(tier));
    for (let r = 1; r <= 6; r++) assert.equal(fixedRound(`${tier}-${r}`), null);
  }
  assert.equal(fixedRound('m1-4'), null);
  assert.equal(fixedRound('m1-01'), null);
  assert.equal(nextRoundId('m1-1'), 'm1-2');
  assert.equal(nextRoundId('m1-3'), 'm2-1');
  assert.equal(nextRoundId('m3-3'), null);
  assert.equal(nextRoundId('t1-1'), null);
  // the how-to cards: one per kind, saved under the keys of the first version's tiers (whose cards they were)
  assert.deepEqual(HOW_KEY, { tool: 't1', bed: 't2', order: 't3' });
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
  assert.equal(meta.isLocked({ tier: 'm1' }, false), false);
  assert.equal(meta.isLocked({ tier: 'm2' }, false), true);
  assert.equal(meta.isLocked({ tier: 'm3' }, false), true);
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
  assert.ok(TIERS.m1 && TIERS.m3);
});

test('the harvest (Mark, 26 Dec 2026: "Oogsten kan duidelijker en de groente laten zien"): the basket on a grown bed harvests its vegetable, nothing else does', () => {
  assert.equal(harvestOf({ kind: 'tool', veg: 'wortel', stage: 'grown' }), 'wortel');
  assert.equal(harvestOf({ kind: 'tool', veg: 'wortel', stage: 'sown' }), null);
  assert.equal(harvestOf({ kind: 'bed', beds: [{ veg: 'kool', stage: 'bare' }, { veg: 'pompoen', stage: 'grown' }, { veg: 'wortel', stage: 'sown' }], bed: 1, tool: 'mand' }), 'pompoen');
  assert.equal(harvestOf({ kind: 'bed', beds: [{ veg: 'kool', stage: 'bare' }], bed: 0, tool: 'zaadje' }), null);
  assert.equal(harvestOf({ kind: 'order', veg: 'kool', cards: ['zaad', 'plant', 'oogst'] }), null);
  // 4-5: every round harvests its own vegetable first (the sequence's third step)
  for (let r = 1; r <= TIERS.m1.rounds; r++) {
    const steps = fixedRound(`m1-${r}`).steps;
    assert.equal(steps.map(harvestOf).filter(Boolean)[0], steps[0].veg);
    assert.equal(harvestOf(steps[2]), steps[0].veg);
  }
  // the end card's basket: what was harvested (at most BASKET_MAX), else the round's vegetables once each
  assert.deepEqual(endBasket(fixedRound('m1-1').steps, ['kool', 'wortel']), ['kool', 'wortel']);
  assert.equal(endBasket([], Array(9).fill('kool')).length, BASKET_MAX);
  const orders = fixedRound('m3-1').steps.filter((s) => s.kind === 'order');
  assert.deepEqual([...endBasket(orders, [])].sort(), [...new Set(orders.map((s) => s.veg))].sort());
  assert.deepEqual([...endBasket(fixedRound('m2-1').steps, [])].sort(), [...VEGGIES].sort());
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

test('the 4-5 tool step: a bare bed shows its plant label (the vegetable on a stake, no tool look), the bed steps\' bare beds do not', () => {
  for (const v of VEGGIES) {
    const plain = bedSvg(v, 'bare');
    const labelled = bedSvg(v, 'bare', { label: true });
    assert.doesNotMatch(plain, /<rect /);
    assert.match(labelled, /<rect x="74" y="22"/);
    assert.ok(bedSvg(v, 'sown').includes(labelled.replace(/^<svg[^>]*>.*?(<path d="M86 54V34")/, '$1').replace('</svg>', '')), 'the same label as a sown bed');
  }
  const src = readFileSync(new URL('../web/games/moestuin/moestuin.js', import.meta.url), 'utf8');
  assert.match(src, /label: true/);
  // the Zaadjes tool is a plain packet: seeds on it, no vegetable drawing
  const pack = toolSvg('zaadje');
  for (const c of ['#7cc47a', '#63ad66', '#8fd18a', '#ff8a3d', '#ff9d3d', '#a7dc92']) assert.ok(!pack.includes(c), c);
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

// Mark's mail of 28 Dec 2026: "should be below each other with sets of three, four is ok; otherwise the empty spot looks off".
test('an order step: three places one under the other beside the farmer, four two by two; sideways three pictures in a row', () => {
  const src = readFileSync(new URL('../web/games/moestuin/moestuin.js', import.meta.url), 'utf8');
  assert.ok(src.includes('row.dataset.n = String(s.cards.length);'));
  assert.ok(src.includes("opts.dataset.n = s?.kind === 'order' ? String(s.cards.length) : '';"));
  const css = readFileSync(new URL('../web/games/moestuin/moestuin.css', import.meta.url), 'utf8');
  assert.ok(src.includes('beds.dataset.n = opts.dataset.n;'));
  assert.match(css, /\.ms-k-order \.ms-row\[data-n="3"\] \{ grid-template-columns: auto;/);
  assert.match(css, /\.ms-beds\.ms-k-order\[data-n="3"\] \{ padding: 8px 10px 8px calc\(var\(--ms-fw\) \+ 14px\); \}/, 'beside the farmer, the garden\'s whole height');
  assert.match(css, /\.ms-options\.ms-k-order\[data-n="3"\] \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
});
