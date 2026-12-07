// Planeten (Planets): the facts against the NASA Planetary Fact Sheet (the values typed in facts.js, read
// back here as a second copy: a typo in one is caught), the rounding for children, the generator over
// 200 seeds per tier (every solar system has a spot per planet; every question has exactly one right
// answer, clearly apart from the others), the turning solar system's geometry (no two spots overlap,
// every spot on screen at any angle, a drop on the right spot always fits, the turning calm), the
// strings in both languages, the drawings (no ids, url(#), styles or text), the free part and a
// transfer round trip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANET_IDS, PLANETS, hasGround, jumpCm, gravityRel, widthRel, diameterRounded, yearLength, value, clearlyApart, EARTH_JUMP_CM } from '../web/games/planeten/facts.js';
import { TIER_IDS, KINDS, ROUNDS_PER_TIER, QUIZ_LEN, HELP, T1_SETS, ORBIT_TRIES, makeRound, fixedRound, makeOrbit, placeFits, spotOf, placeOf, judge, starsFor, rng, JUMP_CHOICES } from '../web/games/planeten/rules.js';
import { LAYOUTS, orbitLayout, spotXY, dropSpot, angleAt, turnBy, releaseSpin, coast, SUN_R, SUN_GAP, SPACING, MAX_SPIN, MAX_COAST, START_ROT } from '../web/games/planeten/orbit.js';
import { meta } from '../web/games/planeten/meta.js';
import { planetSvg, ghostSvg, ringSvg, orbitSvg, orbitSunSvg, sunSvg, jumpSvg, tierArt, howSvg, tileSvg, SUN_MOODS, DRAW_SIZE } from '../web/games/planeten/art.js';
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

function checkOrbit(tier, o, where) {
  assert.equal(o.kind, 'orbit');
  assert.equal(o.help, HELP[tier], where);
  // the planets in order from the Sun, each once, a row without gaps for 6-7, all eight for 8-10
  const idx = o.planets.map(placeOf);
  assert.ok(idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1])), `${where}: in order from the Sun`);
  if (tier === 't2') assert.ok(idx.every((v, i) => i === 0 || v === idx[i - 1] + 1), `${where}: a row from the Sun`);
  if (tier === 't3') assert.deepEqual(o.planets, PLANET_IDS, where);
  assert.ok(o.planets.length >= 3 && o.planets.length <= 8 && LAYOUTS[o.planets.length], `${where}: ${o.planets.length} planets`);
  assert.deepEqual(o.tray.slice().sort(), o.planets.slice().sort(), `${where}: the tray holds every planet once`);
  assert.notDeepEqual(o.tray, o.planets, `${where}: the tray is never already in order`);
  // every planet has exactly one spot it fits
  for (const p of o.tray) {
    const fits = o.planets.map((_, k) => k).filter((k) => placeFits(o, p, k));
    assert.deepEqual(fits, [spotOf(o, p)], `${where}: ${p} fits one spot`);
  }
}

test('200 rounds per tier: every solar system has a spot per planet; every question has one right answer, clearly apart', () => {
  for (const tier of TIER_IDS) {
    const kinds = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const { orbit, qs } = makeRound({ tier, round: r, seed: seed * 7919 + r });
        checkOrbit(tier, orbit, `${tier}-${r} seed ${seed}`);
        assert.equal(qs.length, QUIZ_LEN[tier]);
        const keys = new Set();
        qs.forEach((q, i) => {
          kinds.add(q.kind);
          checkQuestion(tier, q, `${tier}-${r} seed ${seed} q${i} ${q.kind}`);
          keys.add(JSON.stringify([q.kind, q.subject, q.options.slice().sort()]));
        });
        assert.equal(keys.size, qs.length, `${tier}-${r} seed ${seed}: no question twice`);
      }
    }
    if (tier !== 't1') assert.deepEqual([...kinds].sort(), [...new Set(KINDS[tier])].sort(), `${tier}: every kind is asked`);
  }
});

test('3-5 drags only a few planets that look nothing alike, with the ghost on every spot; 6-7 five or six; 8-10 all eight and a jump question in every round', () => {
  assert.equal(QUIZ_LEN.t1, 0, '3-5 has no questions');
  assert.equal(HELP.t1, 'ghost');
  // pairs a toddler could mix up (about the same size and colour): never together in a 3-5 round
  const alike = [['venus', 'aarde'], ['uranus', 'neptunus'], ['venus', 'saturnus'], ['venus', 'jupiter'], ['aarde', 'neptunus']];
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const set = T1_SETS[r];
    assert.ok(set.length >= 3 && set.length <= 4, `t1-${r}: three or four`);
    for (const [a, b] of alike) assert.ok(!(set.includes(a) && set.includes(b)), `t1-${r}: ${a} and ${b} look too alike`);
    assert.ok(!set.includes('venus') && !set.includes('uranus'), `t1-${r}: only the most distinct planets`);
    assert.deepEqual(fixedRound(`t1-${r}`).orbit.planets.slice().sort(), set.slice().sort());
    const n2 = fixedRound(`t2-${r}`).orbit.planets.length;
    assert.ok(n2 === 5 || n2 === 6, `t2-${r}: ${n2}`);
    assert.equal(fixedRound(`t3-${r}`).orbit.planets.length, 8);
    assert.equal(fixedRound(`t3-${r}`).qs[0].kind, 'jump-height', `t3-${r} starts with the jump`);
  }
  assert.deepEqual(fixedRound('t2-1').orbit.planets, PLANET_IDS.slice(0, 5), 't2-1: Mercury to Jupiter');
  assert.deepEqual(fixedRound('t2-3'), fixedRound('t2-3'));
  assert.deepEqual(ORBIT_TRIES, { t1: 1, t2: 1, t3: 2 });
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
  assert.equal(makeOrbit('t1', 1, rng(1)).planets.length, 3);
});

test('the solar system: no two spots overlap, the Sun stays clear, every spot inside the square at any angle', () => {
  for (let n = 3; n <= 8; n++) {
    const lay = orbitLayout(n);
    assert.equal(lay.orbits.length, n);
    assert.ok(lay.orbits.every((r, k) => k === 0 || r > lay.orbits[k - 1]), `${n}: orbits from the Sun out`);
    assert.ok(lay.orbits[0] - lay.spot >= SUN_R + SUN_GAP - 1e-9, `${n}: the first spot clear of the Sun`);
    if (n > 3) assert.ok(lay.spot <= orbitLayout(n - 1).spot, `${n}: more planets, never bigger spots`);
    for (let deg = 0; deg < 360; deg += 1) {
      const rot = (deg * Math.PI) / 180;
      const pts = lay.orbits.map((_, k) => spotXY(lay, k, rot));
      for (const [k, [x, y]] of pts.entries()) {
        assert.ok(Math.abs(x) + lay.spot <= 1 && Math.abs(y) + lay.spot <= 1, `${n} spot ${k} at ${deg}°: on screen`);
        assert.ok(Math.abs(Math.hypot(x, y) - lay.orbits[k]) < 1e-9, `${n} spot ${k}: on its orbit`);
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        assert.ok(d >= 2 * lay.spot * SPACING, `${n}: spots ${i} and ${j} at ${deg}° are ${d.toFixed(3)} apart`);
      }
    }
  }
  // on a phone a spot is 48 px or more: the solar system of 8 needs a square of 48 / 0.39 = 124 px half
  assert.ok(48 / (2 * LAYOUTS[8].spot) <= 130, 'eight planets fit a 260 px square with 48 px spots');
  assert.ok(LAYOUTS[3].spot >= 0.25 && LAYOUTS[4].spot >= 0.25, '3-5: big spots');
});

test('a drop on the right spot always fits, at any angle; right on another spot is a try there; far away floats back', () => {
  for (let n = 3; n <= 8; n++) {
    const lay = orbitLayout(n);
    const all = Array(n).fill(true);
    for (let deg = 0; deg < 360; deg += 3) {
      const rot = (deg * Math.PI) / 180 + START_ROT;
      for (let own = 0; own < n; own++) {
        const [x, y] = spotXY(lay, own, rot);
        assert.equal(dropSpot(lay, rot, x, y, own, all), own, `${n} at ${deg}°: the centre of ${own}`);
        // anywhere on the spot (a small finger is never exact), and a little beside it
        for (let a = 0; a < 8; a++) {
          const t = (a * Math.PI) / 4;
          assert.equal(dropSpot(lay, rot, x + 0.95 * lay.spot * Math.cos(t), y + 0.95 * lay.spot * Math.sin(t), own, all), own, `${n} at ${deg}°: on ${own}`);
        }
        for (let other = 0; other < n; other++) {
          if (other === own) continue;
          const [ox, oy] = spotXY(lay, other, rot);
          assert.equal(dropSpot(lay, rot, ox, oy, own, all), other, `${n} at ${deg}°: right on ${other}`);
          // a filled spot takes nothing: dropped there it goes to its own spot or floats back
          const open = all.slice();
          open[other] = false;
          assert.notEqual(dropSpot(lay, rot, ox, oy, own, open), other);
        }
      }
      assert.equal(dropSpot(lay, rot, 5, 5, 0, all), null, 'outside the solar system');
    }
  }
});

test('the turning is calm: it follows the finger the short way, coasts a little and never fast, and not at all with reduced motion', () => {
  assert.ok(Math.abs(turnBy(3.1, -3.1) - (2 * Math.PI - 6.2)) < 1e-9, 'across -PI/PI the short way');
  assert.equal(turnBy(0.2, 0.5).toFixed(6), (0.3).toFixed(6));
  assert.equal(angleAt(0.01, 0.01), null, 'inside the Sun it does not jump');
  assert.ok(Math.abs(angleAt(0, 0.5) - Math.PI / 2) < 1e-9);
  const fling = [{ t: 0, rot: 0 }, { t: 16, rot: 1 }, { t: 32, rot: 2 }, { t: 48, rot: 3 }];
  assert.equal(releaseSpin(fling, false), MAX_SPIN, 'a wild flick still coasts gently');
  assert.equal(releaseSpin(fling.map((s) => ({ ...s, rot: -s.rot })), false), -MAX_SPIN);
  assert.equal(releaseSpin(fling, true), 0, 'reduced motion: no coasting at all');
  assert.equal(releaseSpin([{ t: 0, rot: 0 }, { t: 400, rot: 0.0001 }], false), 0, 'a slow drag stops where it is');
  assert.ok(MAX_SPIN * 1000 <= 1, 'at most 1 radian a second');
  // the coasting dies out within a second and turns at most MAX_COAST
  let v = MAX_SPIN;
  let turned = 0;
  let ms = 0;
  while (v && ms < 5000) {
    turned += v * 16;
    v = coast(v, 16);
    ms += 16;
  }
  assert.ok(ms <= 1000, `stops within a second (${ms} ms)`);
  assert.ok(turned <= MAX_COAST + 0.01 && MAX_COAST < 0.25, `coasts ${turned.toFixed(3)} rad at most`);
});

test('strings: both languages, every planet, every question, the names not mixed up', () => {
  const s = allStrings();
  const keys = [];
  for (const p of PLANET_IDS) keys.push(`planeten.p.${p}`, `planeten.the.${p}`, `planeten.hint.${p}`, `planeten.moons.${p}`);
  for (const k of new Set([...KINDS.t2, ...KINDS.t3])) keys.push(`planeten.q.${k}`);
  for (const tier of TIER_IDS) keys.push(`planeten.tier.${tier}`, `planeten.how.${tier}`, `planeten.short.${tier}`);
  keys.push('planeten.how.explore', 'planeten.q.jump-heightGas', 'planeten.orbit', 'planeten.leadGhost', 'planeten.leadRing', 'planeten.slotRing', 'planeten.slotEmpty', 'planeten.slotGlow', 'planeten.slotFull', 'planeten.orbitDone', 'planeten.toQuestions', 'planeten.winBoth', 'planeten.winOrder');
  // every key the game asks for exists in both languages (planeten.js read for t('planeten....'))
  const src = readFileSync(new URL('../web/games/planeten/planeten.js', import.meta.url), 'utf8');
  for (const m of src.matchAll(/t\('(planeten\.[\w.-]+)'/g)) keys.push(m[1]);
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
    ...PLANET_IDS.flatMap((p) => [planetSvg(p), ghostSvg(p), ringSvg(p), PLANET_ART[p], jumpSvg(p, { cm: jumpCm(p), jumped: true, gas: !hasGround(p) })]),
    ...[3, 4, 5, 6, 7, 8].map(orbitSvg),
    orbitSunSvg(),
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
