// Verf mengen (Mixing Paint): the paint model mixes like paint (not like light), every colour has a
// name in both languages, the rounds are well formed over 200 seeds per tier, the patterns tell the
// pigments apart without colour, the free part, the drawings, and a transfer keeps the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { allStrings, LANGS } from '../web/js/i18n.js';
import '../web/games/verf/strings.js';
import { POTS, POT_IDS, WHEEL, HUES, TONES, CORNERS, mix, nameOf, hueOf, deltaE, lab, wheelColour, wheelRyb, wheelPos, meterLevel, isMatch, nextStep, potFits, MAX_DROPS, TOLERANCE, cleanDrops, totalDrops } from '../web/games/verf/mix.js';
import { TIERS, TIER_IDS, KINDS, ROUND_LEN, PAIRS, PAIR_IDS, THING_IDS, TARGETS, TARGET_IDS, TERTIARIES, TERTIARY_IDS, COMPLEMENTS, BRIGHT_PAIRS, MIX_POTS, WHEEL_POTS, makeRound, hashSeed, judgePair, addDrop, undoDrop, pairDrops, starsFor, stepFor } from '../web/games/verf/rules.js';
import { meta } from '../web/games/verf/meta.js';
import { patternMarks, patternSvg, potSvg, paletteSvg, wheelSvg, thingSvg, tileSvg, tierArt, howSvg, swatchSvg, dropSvg, studioArt, patternsArt, OWN_THINGS } from '../web/games/verf/art.js';
import { ART_IDS as KERMIS_ART } from '../web/games/kermis/art.js';
import { sanitizePayload } from '../web/js/transfer.js';

const S = allStrings();
const has = (key) => LANGS.every((l) => typeof S[l][key] === 'string' && S[l][key].trim());
const SEEDS = 200;

/** Hue (degrees), saturation and lightness (0-1) of a colour, the way a person describes it. */
function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
}
const colour = (drops) => mix(drops).colour;
/** Plain RGB averaging, the wrong model, to show the difference. */
function rgbAverage(drops) {
  const rgb = [0, 0, 0];
  let n = 0;
  for (const [pot, k] of Object.entries(drops)) {
    const c = colour({ [pot]: 1 });
    for (let i = 0; i < 3; i++) rgb[i] += k * parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
    n += k;
  }
  return `#${rgb.map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('')}`;
}

// ---------- the paint model ----------

test('the primary mixes: red + yellow is orange, yellow + blue is green, red + blue is purple', () => {
  const o = hsl(colour({ rood: 1, geel: 1 }));
  assert.ok(o.h >= 20 && o.h <= 45 && o.s > 0.6, `orange: hue ${o.h.toFixed(0)}, saturation ${o.s.toFixed(2)}`);
  const g = hsl(colour({ geel: 1, blauw: 1 }));
  assert.ok(g.h >= 90 && g.h <= 160 && g.s > 0.3, `green: hue ${g.h.toFixed(0)}, saturation ${g.s.toFixed(2)}`);
  const p = hsl(colour({ rood: 1, blauw: 1 }));
  assert.ok(p.h >= 260 && p.h <= 320 && p.s > 0.3, `purple: hue ${p.h.toFixed(0)}`);
  assert.equal(nameOf({ rood: 1, geel: 1 }).id, 'oranje');
  assert.equal(nameOf({ geel: 1, blauw: 1 }).id, 'groen');
  assert.equal(nameOf({ rood: 1, blauw: 1 }).id, 'paars');
});

test('paint, not light: yellow + blue is green and not the grey of RGB averaging; red + green is brown, not yellow', () => {
  const avg = hsl(rgbAverage({ geel: 1, blauw: 1 }));
  assert.ok(avg.s < 0.25, `the wrong model: RGB averaging gives a grey (saturation ${avg.s.toFixed(2)})`);
  const g = hsl(colour({ geel: 1, blauw: 1 }));
  assert.ok(g.s > 0.3 && g.h > 90 && g.h < 160, 'our model gives green');
  const brown = hsl(colour({ rood: 1, groen: 1 }));
  assert.ok(brown.h >= 10 && brown.h <= 45 && brown.l < 0.4, `red + green: hue ${brown.h.toFixed(0)}, lightness ${brown.l.toFixed(2)}`);
});

test('all three primaries make a dark brown; so does every complementary pair', () => {
  for (const drops of [{ rood: 1, geel: 1, blauw: 1 }, ...COMPLEMENTS.map(pairDrops)]) {
    const c = hsl(colour(drops));
    assert.ok(c.l < 0.4 && c.h >= 10 && c.h <= 45, `${JSON.stringify(drops)}: hue ${c.h.toFixed(0)}, lightness ${c.l.toFixed(2)}`);
    assert.equal(nameOf(drops).id, 'bruin', JSON.stringify(drops));
  }
  for (const p of BRIGHT_PAIRS) assert.notEqual(nameOf(pairDrops(p)).hue, 'bruin', `${p} is no brown`);
});

test('amounts matter: 2 yellow + 1 red is yellow-orange, between yellow and orange; the ratio counts, not the number of drops', () => {
  const yo = hsl(colour({ geel: 2, rood: 1 }));
  const o = hsl(colour({ geel: 1, rood: 1 }));
  const y = hsl(colour({ geel: 1 }));
  assert.ok(yo.h > o.h && yo.h < y.h, `yellow-orange hue ${yo.h.toFixed(0)} between orange ${o.h.toFixed(0)} and yellow ${y.h.toFixed(0)}`);
  assert.equal(nameOf({ geel: 2, rood: 1 }).id, 'geeloranje');
  assert.equal(nameOf({ rood: 2, geel: 1 }).id, 'roodoranje');
  assert.equal(colour({ geel: 4, rood: 2 }), colour({ geel: 2, rood: 1 }));
  // a tertiary from a primary and its secondary is the same as from the primaries 2:1
  assert.equal(colour({ rood: 1, oranje: 1 }), colour({ rood: 2, geel: 1 }));
});

test('white makes lighter and black makes darker, without changing the hue name; white and black alone make grey', () => {
  for (const pot of ['rood', 'geel', 'blauw', 'oranje', 'groen', 'paars']) {
    const L = lab(colour({ [pot]: 1 }))[0];
    const lighter = lab(colour({ [pot]: 1, wit: 1 }))[0];
    const darker = lab(colour({ [pot]: 1, zwart: 1 }))[0];
    assert.ok(lighter > L + 4, `${pot} + white is lighter (${L.toFixed(0)} -> ${lighter.toFixed(0)})`);
    assert.ok(darker < L - 15, `${pot} + black is darker (${L.toFixed(0)} -> ${darker.toFixed(0)})`);
    assert.equal(nameOf({ [pot]: 1, wit: 1 }).hue, pot);
    assert.equal(nameOf({ [pot]: 1, zwart: 1 }).tone, 'donker');
  }
  assert.equal(nameOf({ rood: 1, wit: 1 }).id, 'roze');
  assert.equal(nameOf({ blauw: 1, wit: 1 }).id, 'lichtblauw');
  const grey = hsl(colour({ wit: 2, zwart: 1 }));
  assert.ok(grey.s < 0.06 && grey.l > 0.3 && grey.l < 0.7, 'grey is grey');
  assert.equal(nameOf({ wit: 1 }).id, 'wit');
  assert.equal(nameOf({ zwart: 2 }).id, 'zwart');
  assert.equal(nameOf({ wit: 1, zwart: 1 }).id, 'grijs');
  assert.equal(nameOf({}).id, null);
});

test('the colour wheel: 12 steps in order of hue, each step named as itself, primaries and secondaries where they belong', () => {
  assert.equal(WHEEL.length, 12);
  let last = -1;
  for (let i = 0; i < 12; i++) {
    assert.equal(hueOf(wheelRyb(i)), WHEEL[i], `step ${i}`);
    const p = wheelPos(wheelRyb(i));
    assert.ok(Math.abs(p - i) < 1e-9, `wheelPos is the inverse of wheelRyb at step ${i} (${p})`);
    assert.ok(p > last, 'the steps go round in order');
    last = p;
  }
  assert.equal(wheelColour(0), CORNERS[100]);
  assert.equal(wheelColour(4), CORNERS['010']);
  assert.equal(wheelColour(8), CORNERS['001']);
  for (const [k, id] of [[2, 'oranje'], [6, 'groen'], [10, 'paars']]) assert.equal(wheelColour(k), colour({ [id]: 1 }));
  // neighbours on the wheel look alike, opposite steps look far apart
  for (let i = 0; i < 12; i++) {
    assert.ok(deltaE(wheelColour(i), wheelColour((i + 1) % 12)) < deltaE(wheelColour(i), wheelColour((i + 6) % 12)), `step ${i}`);
  }
});

test('every pot is a real pigment with a name in both languages, and every hue, tone and grey has its words', () => {
  for (const id of POT_IDS) assert.ok(has(`verf.c.${id}`), id);
  for (const id of [...HUES, 'wit', 'zwart', 'grijs', 'roze']) assert.ok(has(`verf.c.${id}`), id);
  for (const tone of TONES.filter(Boolean)) {
    assert.ok(has(`verf.tone.${tone}`), tone);
    for (const l of LANGS) assert.match(S[l][`verf.tone.${tone}`], /\{c\}/);
  }
  assert.equal(S.nl['verf.c.oranje'], 'oranje');
  assert.equal(S.en['verf.c.oranje'], 'orange');
  assert.equal(S.en['verf.c.geeloranje'], 'yellow-orange');
  for (const id of THING_IDS) assert.ok(has(`verf.the.${id}`), id);
});

test('the meter and the match: the recipe itself is a match; a colour with another name never is; the next step always leads there', () => {
  for (const [id, { recipe }] of [...Object.entries(TARGETS), ...Object.entries(TERTIARIES).map(([k, r]) => [k, { recipe: r }])]) {
    assert.equal(nameOf(recipe).id, id, `${id}: the recipe's name`);
    assert.equal(meterLevel(recipe, recipe), 5);
    assert.ok(totalDrops(recipe) <= MAX_DROPS);
    assert.equal(meterLevel({}, recipe), 0);
  }
  // every mix of up to 6 drops of red, yellow, blue, white and black: a match is close and has the target's name
  const pots = ['rood', 'geel', 'blauw', 'wit', 'zwart'];
  const all = [];
  const walk = (k, d, left) => {
    if (k === pots.length) return void (totalDrops(d) && all.push({ ...d }));
    for (let n = 0; n <= left; n++) walk(k + 1, n ? { ...d, [pots[k]]: n } : d, left - n);
  };
  walk(0, {}, 6);
  for (const id of TARGET_IDS) {
    const r = TARGETS[id].recipe;
    for (const d of all) {
      if (!isMatch(d, r)) continue;
      assert.equal(nameOf(d).id, id);
      assert.ok(deltaE(colour(d), colour(r)) <= TOLERANCE);
    }
  }
  // the meter only rises when a mix comes closer
  const r = TARGETS.geeloranje.recipe;
  assert.ok(meterLevel({ geel: 1, rood: 1 }, r) >= meterLevel({ blauw: 1 }, r));
  assert.deepEqual(nextStep({ geel: 1, rood: 1 }, r), { add: 'geel' });
  assert.deepEqual(nextStep({ blauw: 1 }, r), { clean: 'blauw' });
  assert.deepEqual(nextStep({ rood: 7, geel: 1 }, r), { clean: null }, 'would need 21 drops');
  assert.deepEqual(nextStep({ geel: 2, rood: 1 }, r), { done: true });
});

// ---------- the rounds ----------

function checkQuestion(tier, q, where) {
  const k = q.kind;
  if (k === 'see' || k === 'goal') {
    assert.ok(PAIR_IDS.includes(q.answer), where);
    const right = PAIRS[q.answer].pots;
    for (const p of right) assert.ok(q.pots.includes(p), `${where}: the right pots are on the table`);
    assert.equal(judgePair(q, right[0], right[1]).right, true, where);
    if (k === 'see') assert.equal(q.pots.length, 2);
    else {
      assert.deepEqual(q.pots, ['rood', 'geel', 'blauw']);
      assert.ok(PAIRS[q.answer].things.includes(q.thing), where);
      // every other pair makes something else
      for (const [a, b] of [['rood', 'geel'], ['geel', 'blauw'], ['rood', 'blauw']]) {
        if ([a, b].sort().join() !== right.slice().sort().join()) assert.equal(judgePair(q, a, b).right, false, where);
      }
    }
  } else if (q.recipe) {
    const pots = k === 'tertiary' ? WHEEL_POTS : MIX_POTS;
    assert.deepEqual(q.pots, pots, where);
    for (const p of Object.keys(q.recipe)) assert.ok(q.pots.includes(p), `${where}: ${p} on the table`);
    assert.equal(nameOf(q.recipe).id, q.target, where);
    if (tier === 't2') assert.ok(['amount', 'light', 'dark', 'grey'].includes(k), where);
  } else if (k === 'brown') {
    assert.equal(q.options.length, 3);
    const browns = q.options.map((p, i) => [i, nameOf(pairDrops(p)).id]).filter(([, id]) => id === 'bruin');
    assert.deepEqual(browns.map(([i]) => i), [q.answer], `${where}: exactly one pair makes brown`);
    assert.equal(new Set(q.options.map((p) => p.slice().sort().join())).size, 3, `${where}: three different pairs`);
  } else if (k === 'wheel') {
    assert.equal(q.options.length, 3);
    assert.equal(q.options[q.answer], WHEEL[q.gap]);
    assert.equal(new Set(q.options).size, 3);
    assert.notEqual(q.gap % 4, 0, 'a secondary or tertiary goes missing');
  } else assert.fail(`${where}: kind ${k}`);
}

test(`the rounds: ${SEEDS} seeds per tier, every question well formed; the menu's rounds are fixed`, () => {
  for (const tier of TIER_IDS) {
    for (let s = 1; s <= SEEDS; s++) {
      const qs = makeRound({ tier, seed: s });
      assert.equal(qs.length, ROUND_LEN);
      qs.forEach((q, i) => checkQuestion(tier, q, `${tier} seed ${s} q${i}`));
      if (tier === 't1') {
        // each of the three primary mixes comes up in a round
        assert.equal(new Set(qs.map((q) => q.answer)).size, 3, `${tier} seed ${s}: all three mixes`);
      }
    }
    for (let r = 1; r <= 6; r++) assert.deepEqual(makeRound({ tier, seed: hashSeed(`verf:${tier}-${r}`) }), makeRound({ tier, seed: hashSeed(`verf:${tier}-${r}`) }));
  }
  assert.deepEqual(Object.keys(KINDS), TIER_IDS);
  assert.deepEqual(TIERS.t1.age, '3-5');
  // every target and every tertiary comes up somewhere in 200 random rounds
  const seen = new Set();
  for (let s = 1; s <= SEEDS; s++) for (const tier of ['t2', 't3']) for (const q of makeRound({ tier, seed: s })) if (q.target) seen.add(`${tier}:${q.target}`);
  for (const id of TARGET_IDS) assert.ok(seen.has(`t2:${id}`), `t2 never asks ${id}`);
  for (const id of TERTIARY_IDS) assert.ok(seen.has(`t3:${id}`), `t3 never asks ${id}`);
});

test('drops: a pot that is not on the table or a full palette adds nothing; take one back undoes the last', () => {
  const q = makeRound({ tier: 't2', seed: 3 })[0];
  assert.equal(addDrop(q, {}, 'oranje'), null);
  let d = {};
  const order = [];
  for (let k = 0; k < MAX_DROPS; k++) {
    d = addDrop(q, d, k % 2 ? 'geel' : 'rood');
    order.push(k % 2 ? 'geel' : 'rood');
  }
  assert.equal(totalDrops(d), MAX_DROPS);
  assert.equal(addDrop(q, d, 'geel'), null, 'the palette is full');
  const u = undoDrop(d, order);
  assert.equal(totalDrops(u.drops), MAX_DROPS - 1);
  assert.equal(u.drops.geel, MAX_DROPS / 2 - 1);
  assert.deepEqual(cleanDrops({ rood: 2, x: 3, geel: -1, blauw: 1.7 }), { rood: 2, blauw: 1 });
  assert.equal(starsFor(0), 3);
  assert.equal(starsFor(2), 2);
  assert.equal(starsFor(3), 1);
});

// ---------- colour-blind play ----------

test('patterns: every pot carries its own marks, every name on the wheel its own pattern of marks and weights', () => {
  const sig = (ryb) => patternMarks(ryb).map((m) => m.join(':')).join(',');
  const coloured = POT_IDS.filter((id) => POTS[id].ryb);
  assert.equal(new Set(coloured.map((id) => sig(POTS[id].ryb))).size, coloured.length, 'two pots with the same marks');
  for (const id of coloured) assert.ok(sig(POTS[id].ryb), `${id} has no marks`);
  const wheelSigs = WHEEL.map((_, i) => sig(wheelRyb(i)));
  assert.equal(new Set(wheelSigs).size, 12, `two steps of the wheel with the same pattern: ${wheelSigs}`);
  assert.equal(sig([1, 1, 1]), 'dots:bold,slash:bold,back:bold', 'brown has all three');
  assert.match(patternSvg(50, 50, 30, [1, 0, 0], colour({ rood: 1 })), /<circle/);
  assert.match(patternSvg(50, 50, 30, [0, 1, 0], colour({ geel: 1 })), /<path d="M/);
  assert.equal(patternSvg(50, 50, 30, null, '#ffffff'), '');
});

test('the drawings: no ids, no url(#), no style attributes and no text; the pictures of every goal exist', () => {
  const svgs = [tileSvg(), studioArt(), patternsArt(), ...TIER_IDS.map(tierArt), ...TIER_IDS.map(howSvg), wheelSvg({ mark: 3, gap: 5, patterns: true }),
    paletteSvg({ drops: { rood: 1, geel: 1 }, swirl: ['#ff0000', '#ffff00'], patterns: true }), paletteSvg({ dollops: ['rood'] }), paletteSvg({ dollops: ['rood', 'geel'], mixed: true, drops: { rood: 1, geel: 1 } }),
    ...POT_IDS.map((p) => potSvg(p, { patterns: true })), ...POT_IDS.map((p) => dropSvg(p, { patterns: true })), swatchSvg({ geel: 2, rood: 1 }, { patterns: true }),
    ...THING_IDS.map((id) => thingSvg(id)), ...THING_IDS.map((id) => thingSvg(id, '#3e9e4f'))];
  for (const s of svgs) {
    assert.doesNotMatch(s, /\bid=|url\(#|style=|<text/, s.slice(0, 80));
    assert.match(s, /aria-hidden="true"/);
  }
  for (const id of THING_IDS) assert.ok(OWN_THINGS.includes(id) || KERMIS_ART.includes(id), `no drawing for ${id}`);
});

// ---------- free part and save ----------

test('the free part is 3-5; the studio and the other ages are in the full version; a transfer keeps the save', () => {
  assert.equal(meta.id, 'verf');
  assert.equal(meta.group, 'creative');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  assert.equal(meta.isLocked({ studio: true }, false), true);
  assert.equal(meta.isLocked({ studio: true }, true), false);
  assert.ok(has('games.verf'));
  assert.equal(S.nl['games.verf'], 'Verf mengen');
  assert.equal(S.en['games.verf'], 'Mixing Paint');
  const out = sanitizePayload(JSON.parse('{"games":{"verf":{"stars":{"t1-1":3,"t2-4":2},"random":{"t3":2},"howSeen":{"t1":true,"studio":true},"lastTier":"t2","patterns":true}}}'));
  assert.deepEqual(out.games.verf.stars, { 't1-1': 3, 't2-4': 2 });
  assert.deepEqual(out.games.verf.random, { t3: 2 });
  assert.deepEqual(out.games.verf.howSeen, { t1: true, studio: true });
  assert.equal(out.games.verf.lastTier, 't2');
  assert.equal(out.games.verf.patterns, true);
});

test('review of #195: brown only where brown leads; names, patterns and the line agree', () => {
  // mixes where all three pigments are present but not all strong are no brown: a greyish colour of their hue
  for (const d of [{ groen: 1, paars: 1 }, { rood: 1, groen: 2 }, { geel: 1, paars: 2 }, { oranje: 1, paars: 1 }, { oranje: 1, groen: 1 }, { rood: 1, geel: 1, blauw: 2 }]) {
    assert.notEqual(nameOf(d).hue, 'bruin', JSON.stringify(d));
    assert.equal(nameOf(d).tone, 'grijs', `${JSON.stringify(d)} is greyish`);
  }
  // every mix of two primaries up to 12 drops: the name's step and the pattern tell the same story
  const sig = (ryb) => patternMarks(ryb).map((m) => m.join(':')).join(',');
  const wheelSig = WHEEL.map((_, i) => sig(wheelRyb(i)));
  for (const [a, b] of [['rood', 'geel'], ['geel', 'blauw'], ['rood', 'blauw']]) {
    for (let x = 1; x <= 11; x++) {
      for (let y = 1; x + y <= 12; y++) {
        const d = { [a]: x, [b]: y };
        const n = nameOf(d);
        assert.equal(sig(mix(d).ryb), wheelSig[WHEEL.indexOf(n.hue)], `${JSON.stringify(d)} is called ${n.id} but carries another pattern`);
      }
    }
  }
  // close mixes with the same name and pattern count: 3 yellow + 2 red is yellow-orange too
  assert.equal(nameOf({ rood: 2, geel: 3 }).id, 'geeloranje');
  assert.ok(isMatch({ rood: 2, geel: 3 }, TARGETS.geeloranje.recipe));
  assert.equal(nameOf({ rood: 5, geel: 1 }).id, 'rood');
  // black counts by its strength in the name too
  assert.equal(nameOf({ wit: 1, zwart: 10 }).id, 'zwart');
  assert.equal(nameOf({ wit: 10, zwart: 1 }).id, 'grijs');
  assert.equal(nameOf({ wit: 30, zwart: 1 }).id, 'wit');
  assert.equal(nameOf({ rood: 1, wit: 1, zwart: 4 }).id, 'donkerrood');
  // a tertiary from two primaries: the line never says yellow does not belong in red-orange
  const q = { kind: 'tertiary', target: 'roodoranje', pots: WHEEL_POTS, recipe: TERTIARIES.roodoranje };
  assert.deepEqual(stepFor(q, { rood: 1, geel: 1 }), { add: 'rood' });
  assert.ok(potFits('geel', q.recipe) && potFits('oranje', q.recipe) && !potFits('blauw', q.recipe) && !potFits('wit', q.recipe));
  assert.deepEqual(stepFor(q, { rood: 1, oranje: 1, geel: 1 }).clean !== undefined, true);
});
