// Eieren rapen (flag 'eieren'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the kinds, the rounds, a
// drop, a count, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, KIND_IDS, TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, NEST, MAX_TRIES, fixedRound, makeRound, startSort, dropEgg, sorted, countRight, starsFor } from '../web/games/eieren/rules.js';
import { meta } from '../web/games/eieren/meta.js';
import { allArt, EGG_SPOTS, basketSvg } from '../web/games/eieren/art.js';
import { WISSEL, WISSEL_FLAG, WISSEL_COLOURS, WISSEL_COLOUR_IDS, WISSEL_DOTS, WISSEL_HALF, tierOf, menuTiers, dotsBasket, dotsOf, makeSwitchRound, oldRuleBasket, startSwitch, dropSwitch, switchRule, switchMistakes, switchDone } from '../web/games/eieren/rules.js';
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

// ---------- Wissel (flag 'eieren-wissel'; docs/reference/executive-function.md, proposal 1) ----------

test('Wissel: its own flag (test), only in the menu with it, after the other tiers, for 3-5, full version', () => {
  assert.equal(WISSEL_FLAG, 'eieren-wissel');
  assert.ok(['test', true, false].includes(RELEASE[WISSEL_FLAG]));
  assert.deepEqual(menuTiers(false), TIER_IDS);
  assert.deepEqual(menuTiers(true), [...TIER_IDS, WISSEL]);
  assert.ok(!TIER_IDS.includes(WISSEL), 'never in TIER_IDS: the menu shows it only with its flag');
  assert.equal(tierOf(WISSEL).age, '3-5');
  assert.equal(meta.isLocked({ tier: WISSEL }, false), true);
  assert.equal(meta.isLocked({ tier: WISSEL }, true), false);
  assert.equal(fixedRound('t4-7'), null);
  assert.equal(fixedRound('t5-1'), null);
});

test('Wissel: the two colours differ by colour and by band (never colour alone); 1 to 3 dots in ink', () => {
  assert.equal(new Set(WISSEL_COLOUR_IDS.map((c) => WISSEL_COLOURS[c].fill)).size, WISSEL_COLOUR_IDS.length);
  assert.equal(new Set(WISSEL_COLOUR_IDS.map((c) => WISSEL_COLOURS[c].band)).size, WISSEL_COLOUR_IDS.length);
  for (const [a, b] of WISSEL_DOTS) assert.ok(a >= 1 && b <= 3 && a < b);
  assert.equal(dotsOf(dotsBasket(2)), 2);
  assert.equal(dotsOf('geel'), null);
});

test('Wissel rounds: every colour with every count once per half, the baskets in the same places, and the switch is real', () => {
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${WISSEL}-${r}`);
    assert.deepEqual(fixedRound(`${WISSEL}-${r}`), round);
    assert.equal(round.kind, 'switch');
    const [colour, dots] = round.halves;
    assert.equal(colour.rule, 'colour');
    assert.equal(dots.rule, 'dots');
    assert.deepEqual(colour.baskets, round.colours);
    assert.deepEqual(dots.baskets, round.dots.map(dotsBasket));
    assert.ok(round.dots[0] < round.dots[1], 'fewer dots on the left');
    for (const h of round.halves) {
      assert.equal(h.eggs.length, WISSEL_HALF);
      const seen = new Set(h.looks.map((l) => `${l.colour}${l.dots}`));
      assert.equal(seen.size, WISSEL_HALF, 'every colour with every count once');
      h.looks.forEach((l, k) => assert.equal(h.eggs[k], h.rule === 'colour' ? l.colour : dotsBasket(l.dots)));
    }
    // after the switch two eggs go where their colour would not, two where it would
    const against = dots.eggs.filter((b, k) => oldRuleBasket(round, k) !== b).length;
    assert.equal(against, 2, `${WISSEL}-${r}`);
  }
});

test('Wissel: a wrong drop before the switch counts; after it the first one is free (the hen\'s line), the next counts', () => {
  const round = fixedRound(`${WISSEL}-1`);
  let sw = startSwitch(round);
  const [h0, h1] = round.halves;
  // before the switch: a wrong basket counts once, like every sorting round
  const wrong0 = h0.baskets.find((b) => b !== h0.eggs[0]);
  let r = dropSwitch(round, sw, 0, wrong0);
  assert.equal(r.counted, true);
  assert.equal(r.grace, false);
  sw = r.sw;
  assert.equal(switchMistakes(sw), 1);
  assert.equal(switchRule(round, sw), sw, 'no switch before every egg is in');
  h0.eggs.forEach((b, k) => (sw = dropSwitch(round, sw, k, b).sw));
  sw = switchRule(round, sw);
  assert.equal(sw.half, 1);
  assert.equal(switchMistakes(sw), 1, 'the mistakes before the switch are kept');
  // after the switch: by the old rule (its colour's place), the first time free
  const k1 = h1.eggs.findIndex((b, k) => oldRuleBasket(round, k) !== b);
  r = dropSwitch(round, sw, k1, oldRuleBasket(round, k1));
  assert.equal(r.right, false);
  assert.equal(r.grace, true);
  assert.equal(r.oldRule, true);
  assert.equal(r.counted, false);
  sw = r.sw;
  assert.equal(switchMistakes(sw), 1);
  assert.equal(dropSwitch(round, sw, k1, oldRuleBasket(round, k1)).again, true, 'the same basket again: nothing new');
  // the next wrong egg counts
  const k2 = h1.eggs.findIndex((b, k) => k !== k1 && oldRuleBasket(round, k) !== b);
  r = dropSwitch(round, sw, k2, oldRuleBasket(round, k2));
  assert.equal(r.grace, false);
  assert.equal(r.counted, true);
  sw = r.sw;
  assert.equal(switchMistakes(sw), 2);
  h1.eggs.forEach((b, k) => (sw = dropSwitch(round, sw, k, b).sw));
  assert.equal(switchDone(sw), true);
  assert.equal(starsFor(switchMistakes(sw)), 2);
});

test('Wissel: only a drop by the old rule is free; one that follows neither rule counts, and the free one keeps its egg\'s good dot', () => {
  const round = fixedRound(`${WISSEL}-2`);
  let sw = startSwitch(round);
  round.halves[0].eggs.forEach((b, k) => (sw = dropSwitch(round, sw, k, b).sw));
  sw = switchRule(round, sw);
  const h1 = round.halves[1];
  // an egg whose colour and dots go the same way, into the other basket: neither rule, counted, the free try kept
  const k = h1.eggs.findIndex((b, i) => oldRuleBasket(round, i) === b);
  const r = dropSwitch(round, sw, k, h1.baskets.find((b) => b !== h1.eggs[k]));
  assert.equal(r.oldRule, false);
  assert.equal(r.grace, false);
  assert.equal(r.counted, true);
  assert.equal(r.sw.graceUsed, false);
  assert.equal(r.sw.graceK, null);
  const k1 = h1.eggs.findIndex((b, i) => oldRuleBasket(round, i) !== b);
  const g = dropSwitch(round, r.sw, k1, oldRuleBasket(round, k1));
  assert.equal(g.grace, true);
  assert.equal(g.sw.graceK, k1);
});

test('Wissel strings: never a skill name, and the switch is announced in words a child knows', () => {
  let langs = 0;
  for (const [lang, table] of Object.entries(allStrings())) {
    if (!table['eieren.w.switchText']) continue;
    langs++;
    assert.ok(table['eieren.how.t4'], lang);
    assert.ok(!/flex|regel ?switch|cogni/i.test(table['eieren.how.t4'] + table['eieren.w.switchText']), lang);
  }
  assert.equal(langs, 8);
});
