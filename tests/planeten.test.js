// Planeten (Planets): the facts against the NASA Planetary Fact Sheet (the values typed in facts.js, read
// back here as a second copy: a typo in one is caught), the rounding for children, the generator over
// 200 seeds per tier (every question has exactly one right answer, clearly apart from the others), the
// strings in both languages, the drawings (no ids, url(#), styles or text), the free part and a
// transfer round trip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANET_IDS, PLANETS, hasGround, jumpCm, gravityRel, widthRel, diameterRounded, yearLength, value, clearlyApart, EARTH_JUMP_CM } from '../web/games/planeten/facts.js';
import { TIER_IDS, KINDS, ROUNDS_PER_TIER, QUIZ_LEN, makeRound, fixedRound, makeOrder, placeFits, placeOf, judge, starsFor, JUMP_CHOICES } from '../web/games/planeten/rules.js';
import { meta } from '../web/games/planeten/meta.js';
import { planetSvg, ghostSvg, sunSvg, jumpSvg, tierArt, howSvg, tileSvg, SUN_MOODS, DRAW_SIZE } from '../web/games/planeten/art.js';
import { PLANET_ART, SUN_ART } from '../web/games/planeten/planet-art.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/planeten/strings.js';
import { sanitizePayload } from '../web/js/transfer.js';

// NASA Planetary Fact Sheet (metric), https://nssdc.gsfc.nasa.gov/planetary/factsheet/ : diameter km,
// mean temperature °C, gravity m/s², distance 10^6 km, orbital period days
const NASA = {
  mercurius: [4879, 167, 3.7, 57.9, 88.0],
  venus: [12104, 464, 8.9, 108.2, 224.7],
  aarde: [12756, 15, 9.8, 149.6, 365.2],
  mars: [6792, -65, 3.7, 228.0, 687.0],
  jupiter: [142984, -110, 23.1, 778.5, 4331],
  saturnus: [120536, -140, 9.0, 1432.0, 10747],
  uranus: [51118, -195, 8.7, 2867.0, 30589],
  neptunus: [49528, -200, 11.0, 4515.0, 59800],
};

test('the facts are the NASA fact sheet numbers, eight planets in order (no Pluto, no Moon)', () => {
  assert.deepEqual(PLANET_IDS, ['mercurius', 'venus', 'aarde', 'mars', 'jupiter', 'saturnus', 'uranus', 'neptunus']);
  for (const p of PLANET_IDS) {
    const f = PLANETS[p];
    assert.deepEqual([f.diameter, f.temp, f.gravity, f.distance, f.year], NASA[p], p);
  }
  // in order from the Sun
  for (let i = 1; i < 8; i++) assert.ok(PLANETS[PLANET_IDS[i]].distance > PLANETS[PLANET_IDS[i - 1]].distance);
  // moons: the settled ones exact, the giants (as of 2025) never asked exactly
  assert.deepEqual(PLANET_IDS.map((p) => PLANETS[p].moons), [0, 0, 1, 2, 97, 274, 29, 16]);
  assert.deepEqual(PLANET_IDS.filter((p) => PLANETS[p].moonsExact), ['mercurius', 'venus', 'aarde', 'mars']);
  assert.deepEqual(PLANET_IDS.map((p) => PLANETS[p].kind), ['rock', 'rock', 'rock', 'rock', 'gas', 'gas', 'ice', 'ice'], 'gas giants and ice giants, as NASA calls them');
  assert.deepEqual(PLANET_IDS.filter((p) => !hasGround(p)), ['jupiter', 'saturnus', 'uranus', 'neptunus']);
  const src = readFileSync(new URL('../web/games/planeten/facts.js', import.meta.url), 'utf8');
  assert.match(src, /nssdc\.gsfc\.nasa\.gov\/planetary\/factsheet/, 'the source is named');
  assert.match(src, /science\.nasa\.gov/, 'the moon counts have their source');
});

test('the rounding for children', () => {
  assert.deepEqual(PLANET_IDS.map(jumpCm), [130, 55, 50, 130, 20, 55, 55, 45]);
  assert.equal(jumpCm('aarde'), EARTH_JUMP_CM);
  assert.deepEqual(PLANET_IDS.map(gravityRel), [0.4, 0.9, 1, 0.4, 2.4, 0.9, 0.9, 1.1]);
  assert.deepEqual(PLANET_IDS.map(widthRel), [0.4, 0.9, 1, 0.5, 11, 9, 4, 4]);
  assert.deepEqual(PLANET_IDS.map(diameterRounded), [4900, 12100, 12800, 6800, 143000, 120500, 51100, 49500]);
  assert.deepEqual(PLANET_IDS.map((p) => yearLength(p)), [
    { n: 88, unit: 'days' }, { n: 225, unit: 'days' }, { n: 365, unit: 'days' }, { n: 687, unit: 'days' },
    { n: 12, unit: 'years' }, { n: 29, unit: 'years' }, { n: 84, unit: 'years' }, { n: 164, unit: 'years' },
  ]);
  // never a question on a few percent: Venus and Earth in size, Uranus and Neptune in size and temperature
  assert.equal(clearlyApart('size', value('venus', 'size'), value('aarde', 'size')), false);
  assert.equal(clearlyApart('size', value('uranus', 'size'), value('neptunus', 'size')), false);
  assert.equal(clearlyApart('temp', value('uranus', 'temp'), value('neptunus', 'temp')), false);
  assert.equal(clearlyApart('jump', 130, 130), false);
});

function checkQuestion(tier, q, where) {
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${where}: the answer is an option`);
  assert.equal(new Set(q.options).size, q.options.length, `${where}: options all different`);
  assert.equal(judge(q, q.answer), 'right');
  assert.equal(q.options.filter((_, k) => judge(q, k) === 'right').length, 1, `${where}: exactly one right option`);
  if (q.type === 'planet') {
    assert.equal(q.options.length, 3, where);
    for (const p of q.options) assert.ok(PLANET_IDS.includes(p), `${where}: ${p}`);
    if (q.dir) {
      const vals = q.options.map((p) => value(p, q.prop));
      const best = vals[q.answer];
      for (const [k, v] of vals.entries()) {
        if (k === q.answer) continue;
        assert.ok(q.dir === 'max' ? v < best : v > best, `${where}: ${q.options[q.answer]} is the ${q.dir} of ${q.prop}`);
        assert.ok(clearlyApart(q.prop, v, best), `${where}: clearly apart (${v} vs ${best})`);
      }
    }
    if (q.kind === 'moons-none') {
      assert.equal(PLANETS[q.options[q.answer]].moons, 0, where);
      for (const [k, p] of q.options.entries()) if (k !== q.answer) assert.ok(PLANETS[p].moons > 0, `${where}: ${p} has moons`);
    }
  } else {
    if (q.kind === 'moons-count') {
      assert.ok(PLANETS[q.subject].moonsExact, `${where}: never a giant's changing count`);
      assert.equal(q.options[q.answer], PLANETS[q.subject].moons, where);
    }
    if (q.kind === 'jump-height') {
      assert.notEqual(q.subject, 'aarde', where);
      assert.equal(q.options[q.answer], jumpCm(q.subject), where);
      for (const [k, o] of q.options.entries()) if (k !== q.answer) assert.ok(JUMP_CHOICES.includes(o) && clearlyApart('jump', o, q.options[q.answer]), `${where}: ${o}`);
      assert.deepEqual(q.options.slice().sort((a, b) => a - b), q.options, `${where}: heights from low to high`);
    }
  }
}

test('200 rounds per tier: every question has one right answer, clearly apart; t1 always has something to place', () => {
  for (const tier of TIER_IDS) {
    const kinds = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const qs = makeRound({ tier, round: r, seed: seed * 7919 + r });
        if (tier === 't1') {
          assert.equal(qs.length, 1);
          const o = qs[0];
          assert.ok(o.tray.length >= 4, 'at least four to place');
          assert.deepEqual([...o.tray, ...o.placed].sort(), PLANET_IDS.slice().sort(), 'every planet once');
          assert.ok(o.tray.some((p, i) => i > 0 && placeOf(p) < placeOf(o.tray[i - 1])), 'the tray is never already in order');
          continue;
        }
        assert.equal(qs.length, QUIZ_LEN);
        const keys = new Set();
        qs.forEach((q, i) => {
          kinds.add(q.kind);
          checkQuestion(tier, q, `${tier}-${r} seed ${seed} q${i} ${q.kind}`);
          keys.add(JSON.stringify([q.kind, q.subject, q.options.slice().sort()]));
        });
        assert.equal(keys.size, QUIZ_LEN, `${tier}-${r} seed ${seed}: no question twice`);
      }
    }
    if (tier !== 't1') assert.deepEqual([...kinds].sort(), [...new Set(KINDS[tier])].sort(), `${tier}: every kind is asked`);
  }
});

test('the menu rounds are fixed, t1 rounds 1 and 2 are the rocky and the giant planets', () => {
  assert.deepEqual(fixedRound('t2-3'), fixedRound('t2-3'));
  assert.deepEqual(fixedRound('t1-1')[0].tray.slice().sort(), ['aarde', 'mars', 'mercurius', 'venus']);
  assert.deepEqual(fixedRound('t1-2')[0].tray.slice().sort(), ['jupiter', 'neptunus', 'saturnus', 'uranus']);
  assert.equal(fixedRound('t1-6')[0].tray.length, 8);
  for (const p of PLANET_IDS) {
    assert.ok(placeFits(p, placeOf(p)));
    for (let i = 0; i < 8; i++) if (i !== placeOf(p)) assert.equal(placeFits(p, i), false);
  }
  assert.equal(makeOrder(3, 1).kind, 'order');
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('strings: both languages, every planet, every question, the names not mixed up', () => {
  const s = allStrings();
  const keys = [];
  for (const p of PLANET_IDS) keys.push(`planeten.p.${p}`, `planeten.the.${p}`, `planeten.hint.${p}`, `planeten.moons.${p}`);
  for (const k of new Set([...KINDS.t2, ...KINDS.t3])) keys.push(`planeten.q.${k}`);
  for (const tier of TIER_IDS) keys.push(`planeten.tier.${tier}`, `planeten.how.${tier}`, `planeten.short.${tier}`);
  keys.push('planeten.how.explore', 'planeten.q.jump-heightGas');
  for (const lang of ['nl', 'en']) for (const k of keys) assert.ok(s[lang][k], `${lang} ${k}`);
  assert.equal(s.nl['games.planeten'], 'Planeten');
  assert.equal(s.en['games.planeten'], 'Planets');
  // the giants' moons as a lower bound ("more than"), never an exact count that goes stale
  assert.match(s.nl['planeten.moons.jupiter'], /meer dan 90/);
  assert.match(s.nl['planeten.moons.saturnus'], /meer dan 250/);
  assert.match(s.en['planeten.moons.uranus'], /more than 25/);
  assert.match(s.en['planeten.moons.neptunus'], /more than 15/);
  // a temperature always says Celsius, a year says Earth days or years, a jump says the 50 cm on Earth
  for (const lang of ['nl', 'en']) {
    for (const k of ['planeten.fact.tempWarm', 'planeten.fact.tempCold']) assert.match(s[lang][k], /°C/, `${lang} ${k}`);
    for (const k of ['planeten.fact.yearDays', 'planeten.fact.yearYears']) assert.match(s[lang][k], /aardse|Earth/, `${lang} ${k}`);
    for (const k of ['planeten.fact.jump', 'planeten.fact.jumpGas']) assert.match(s[lang][k], /50 cm/, `${lang} ${k}`);
  }
  // no word of Pluto as a planet
  for (const lang of ['nl', 'en']) for (const [k, v] of Object.entries(s[lang])) if (k.startsWith('planeten.')) assert.doesNotMatch(v, /pluto/i, k);
});

test('drawings: every planet and the Sun drawn, no ids, url(#), styles, text or scripts', () => {
  const all = [
    ...PLANET_IDS.flatMap((p) => [planetSvg(p), ghostSvg(p), PLANET_ART[p], jumpSvg(p, { cm: jumpCm(p), jumped: true, gas: !hasGround(p) })]),
    ...SUN_MOODS.map(sunSvg),
    SUN_ART,
    ...TIER_IDS.map(tierArt),
    howSvg(),
    tileSvg(),
  ];
  for (const svg of all) {
    assert.ok(svg.length > 20);
    assert.doesNotMatch(svg, /\bid=|url\(|style=|<style|<text|<script|<use|<image|href=|on\w+=/i);
  }
  for (const p of PLANET_IDS) assert.ok(DRAW_SIZE[p] > 0 && DRAW_SIZE[p] <= 1, p);
  // the drawn sizes keep the order of the real ones where they differ clearly
  assert.ok(DRAW_SIZE.jupiter > DRAW_SIZE.saturnus && DRAW_SIZE.saturnus > DRAW_SIZE.uranus && DRAW_SIZE.uranus > DRAW_SIZE.aarde && DRAW_SIZE.aarde > DRAW_SIZE.mars && DRAW_SIZE.mars > DRAW_SIZE.mercurius);
});

test('free: 3-5 only; the full version opens 6-7 and 8-10', () => {
  assert.equal(meta.id, 'planeten');
  assert.equal(meta.group, 'learning');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  for (const tier of TIER_IDS) assert.equal(meta.isLocked({ tier }, true), false);
});

test('the save travels: stars, howSeen, lastTier and the planets looked at survive a transfer', () => {
  const section = { stars: { 't1-1': 3, 't2-4': 2 }, howSeen: { t1: true, explore: true }, lastTier: 't2', seen: ['aarde', 'mars'] };
  const out = sanitizePayload({ v: 1, games: { planeten: section }, settings: {} });
  assert.deepEqual(out.games.planeten, section);
});
