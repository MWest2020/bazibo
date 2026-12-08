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
import { PLANET_IDS, PLANETS, MOONS, MOON_IDS, JUMP_BODIES, MOONS_AT_LEAST, moonsOf, hasGround, jumpCm, gravityRel, widthRel, diameterRounded, yearLength, value, clearlyApart, EARTH_JUMP_CM } from '../web/games/planeten/facts.js';
import { TIER_IDS, KINDS, ROUNDS_PER_TIER, QUIZ_LEN, HELP, T1_SETS, MOON_ROUNDS, ORBIT_TRIES, makeRound, fixedRound, makeOrbit, placeFits, spotOf, placeOf, judge, starsFor, rng, JUMP_CHOICES } from '../web/games/planeten/rules.js';
import { LAYOUTS, BIG_SUN, SUN_DISC, orbitLayout, spotXY, dropSpot, dropNear, angleAt, turnBy, releaseSpin, coast, showSpeeds, SHOW_SPEED, SHOW_MS, SHOW_STILL_MS, SUN_R, SUN_GAP, SPACING, MAX_SPIN, MAX_COAST, START_ROT } from '../web/games/planeten/orbit.js';
import { meta } from '../web/games/planeten/meta.js';
import { planetSvg, ghostSvg, ringSvg, orbitSvg, orbitSunSvg, sunSvg, jumpSvg, jumperTop, JUMP_UNIT, JUMP_H, tierArt, howSvg, tileSvg, SUN_MOODS, DRAW_SIZE, MOON_ART, MOON_SIZE, drawSize } from '../web/games/planeten/art.js';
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

// NASA's fact sheets for the moons (moonfact, marsfact, joviansatfact, saturniansatfact, neptuniansatfact):
// the width in km (twice the radius, or twice the mean of the three axis radii) and the gravity in m/s²
// (the Moon's as given, the others from mass and radius)
const NASA_MOONS = {
  maan: ['aarde', 3475, 1.62],
  phobos: ['mars', 22],
  deimos: ['mars', 13],
  io: ['jupiter', 3643, 1.797],
  europa: ['jupiter', 3122, 1.315],
  ganymedes: ['jupiter', 5262, 1.429],
  callisto: ['jupiter', 4821, 1.236],
  titan: ['saturnus', 5150, 1.354],
  enceladus: ['saturnus', 504],
  triton: ['neptunus', 2707],
};

test('the moons: NASA fact sheet numbers; the jump only where you jump clearly higher than on the Earth', () => {
  assert.deepEqual(MOON_IDS, Object.keys(NASA_MOONS));
  for (const [m, [planet, km, g]] of Object.entries(NASA_MOONS)) {
    assert.equal(MOONS[m].planet, planet, m);
    assert.equal(MOONS[m].diameter, km, m);
    if (g) assert.ok(Math.abs(MOONS[m].gravity - g) < 0.002, `${m}: ${MOONS[m].gravity}`);
  }
  assert.ok(MOONS.ganymedes.diameter > PLANETS.mercurius.diameter, 'Ganymede is wider than Mercury (the game says so)');
  assert.deepEqual(moonsOf('aarde'), ['maan']);
  assert.deepEqual(moonsOf('mars'), ['phobos', 'deimos']);
  assert.equal(moonsOf('jupiter').length, 4);
  for (const p of ['jupiter', 'saturnus', 'neptunus']) assert.ok(moonsOf(p).length < MOONS_AT_LEAST[p] && MOONS_AT_LEAST[p] < PLANETS[p].moons, p);
  assert.deepEqual(JUMP_BODIES.map(jumpCm), [130, 130, 300, 270, 370, 340, 360], 'from a metre up rounded once, to 10 cm (said as 2.7 m)');
  // Mark, 8 Dec 2026: "vooral als je hoger kan springen dan op aarde. lager hoeft niet. beetje anticlimax"
  for (const b of JUMP_BODIES) assert.ok(jumpCm(b) >= 2 * EARTH_JUMP_CM && hasGround(b), `${b}: clearly higher, on solid ground`);
  for (const p of ['venus', 'aarde', 'jupiter', 'saturnus', 'uranus', 'neptunus']) assert.ok(!JUMP_BODIES.includes(p), `${p} is no higher jump`);
  const src = readFileSync(new URL('../web/games/planeten/facts.js', import.meta.url), 'utf8');
  for (const sheet of ['moonfact', 'marsfact', 'joviansatfact', 'saturniansatfact', 'neptuniansatfact']) assert.match(src, new RegExp(`factsheet/${sheet}\\.html`), sheet);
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
  assert.equal(clearlyApart('jump', 360, 375), false, 'Titan and Europa are too close to choose between');
});

function checkQuestion(tier, q, where) {
  assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${where}: the answer is an option`);
  assert.equal(new Set(q.options).size, q.options.length, `${where}: options all different`);
  assert.equal(judge(q, q.answer), 'right');
  assert.equal(q.options.filter((_, k) => judge(q, k) === 'right').length, 1, `${where}: exactly one right option`);
  if (q.type === 'planet') {
    assert.equal(q.options.length, 3, where);
    for (const p of q.options) assert.ok(q.prop === 'jump' ? JUMP_BODIES.includes(p) : PLANET_IDS.includes(p), `${where}: ${p}`);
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
      assert.ok(JUMP_BODIES.includes(q.subject), `${where}: only where you jump higher (${q.subject})`);
      for (const o of q.options) assert.ok(o >= EARTH_JUMP_CM, `${where}: never a height under the Earth's`);
      assert.equal(q.options[q.answer], jumpCm(q.subject), where);
      for (const [k, o] of q.options.entries()) if (k !== q.answer) assert.ok(JUMP_CHOICES.includes(o) && clearlyApart('jump', o, q.options[q.answer]), `${where}: ${o}`);
      assert.deepEqual(q.options.slice().sort((a, b) => a - b), q.options, `${where}: heights from low to high`);
    }
  }
}

function checkMoons(o, where) {
  assert.equal(o.kind, 'moons');
  assert.equal(o.help, 'ghost', where);
  assert.ok(o.hosts.length >= 2 && o.hosts.length <= 3, `${where}: two or three planets`);
  assert.ok(o.hosts.every((h, i) => i === 0 || placeOf(h) > placeOf(o.hosts[i - 1])), `${where}: from the Sun out`);
  assert.deepEqual(o.planets, o.hosts.flatMap(moonsOf), `${where}: a spot per moon, planet by planet`);
  assert.ok(o.planets.length >= 3 && o.planets.length <= 6, `${where}: ${o.planets.length} moons`);
  assert.deepEqual(o.tray.slice().sort(), o.planets.slice().sort(), `${where}: every moon once`);
  assert.notDeepEqual(o.tray, o.planets, `${where}: never already in order`);
  for (const m of o.tray) assert.deepEqual(o.planets.map((_, k) => k).filter((k) => placeFits(o, m, k)), [spotOf(o, m)], `${where}: ${m} fits one spot`);
}

function checkOrbit(tier, o, where) {
  if (tier === 't2') return checkMoons(o, where);
  assert.equal(o.kind, 'orbit');
  assert.equal(o.big, tier === 't1', `${where}: the big Sun for 3-5`);
  assert.equal(o.help, HELP[tier], where);
  // the planets in order from the Sun, each once, a row without gaps for 6-7, all eight for 8-10
  const idx = o.planets.map(placeOf);
  assert.ok(idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1])), `${where}: in order from the Sun`);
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
    assert.deepEqual(fixedRound(`t2-${r}`).orbit.hosts, MOON_ROUNDS[r].slice(), `t2-${r}: the moons of its planets`);
    assert.equal(fixedRound(`t3-${r}`).orbit.planets.length, 8);
    assert.equal(fixedRound(`t3-${r}`).qs[0].kind, 'jump-height', `t3-${r} starts with the jump`);
  }
  assert.deepEqual(fixedRound('t2-1').orbit.planets, ['maan', 'phobos', 'deimos'], 't2-1: the Moon, Phobos and Deimos');
  // every moon in the game is dragged in some round
  assert.deepEqual([...new Set(Object.values(MOON_ROUNDS).flatMap((h) => h.flatMap(moonsOf)))].sort(), MOON_IDS.slice().sort());
  assert.deepEqual(fixedRound('t2-3'), fixedRound('t2-3'));
  assert.deepEqual(ORBIT_TRIES, { t1: 1, t2: 1, t3: 2 });
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
  assert.equal(makeOrbit('t1', 1, rng(1)).planets.length, 3);
});

const ALL_LAYOUTS = [3, 4, 5, 6, 7, 8].map((n) => orbitLayout(n)).concat([3, 4].map((n) => orbitLayout(n, true)));

test('the solar system: no two spots overlap, the Sun stays clear, every spot inside the square at any angle', () => {
  for (const lay of ALL_LAYOUTS) {
    const n = lay.n;
    assert.equal(lay.orbits.length, n);
    assert.ok(lay.orbits.every((r, k) => k === 0 || r > lay.orbits[k - 1]), `${n}: orbits from the Sun out`);
    assert.ok(lay.orbits[0] - lay.spot >= lay.sun + (lay.big ? BIG_SUN.gap : SUN_GAP) - 1e-9, `${n}: the first spot clear of the Sun`);
    if (n > 3 && !lay.big) assert.ok(lay.spot <= orbitLayout(n - 1).spot, `${n}: more planets, never bigger spots`);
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
  assert.ok(LAYOUTS[3].spot >= 0.25 && LAYOUTS[4].spot >= 0.25, 'big spots for few planets');
});

test('3-5: the big Sun is clearly bigger than every planet; 8-10 shows a bigger Sun that stays clear of Mercury', () => {
  for (const n of [3, 4]) {
    const lay = orbitLayout(n, true);
    assert.equal(lay.disc, BIG_SUN.disc);
    // the biggest planet as drawn on its spot (Jupiter, 0.8 of the spot at 1.05 x its size): the Sun's disc is
    // at least 1.6 times as wide, and its rays (46.5 of the 34 of its disc) end inside its clear zone
    const jupiter = lay.spot * 0.8 * 1.05 * DRAW_SIZE.jupiter;
    assert.ok(lay.disc >= 1.6 * jupiter, `${n}: the Sun ${lay.disc} vs Jupiter ${jupiter.toFixed(3)}`);
    assert.ok((lay.disc * 46.5) / 34 <= lay.sun + 1e-9, `${n}: the rays inside the clear zone`);
    assert.ok(lay.spot >= 0.2, '3-5: spots still big (48 px on every phone, smoke-tested)');
    assert.equal(makeOrbit('t1', n === 3 ? 1 : 4, rng(1)).big, true);
  }
  const eight = orbitLayout(8);
  assert.ok(SUN_DISC > SUN_R, 'the Sun drawn bigger than before');
  // Mercury's ring (40 x 0.5 of 100 of a spot) stays clear of the Sun's rays
  assert.ok((SUN_DISC * 46.5) / 34 < eight.orbits[0] - 2 * eight.spot * 0.2, 'the rays clear of Mercury');
});

test('3-5 done: the planets go slowly round the Sun, the inner ones faster, never fast; not with reduced motion', () => {
  for (const n of [3, 4]) {
    const v = showSpeeds(orbitLayout(n, true));
    assert.equal(v[0], SHOW_SPEED);
    assert.ok(v.every((x, k) => k === 0 || x < v[k - 1]), 'inner orbits faster, like the real ones');
  }
  assert.ok(SHOW_SPEED * 1000 <= 0.5, 'at most half a radian (about 29°) a second');
  assert.ok(SHOW_MS >= 2500 && SHOW_MS <= 5000 && SHOW_STILL_MS <= 2000, 'time to look, not a wait');
  const src = readFileSync(new URL('../web/games/planeten/planeten.js', import.meta.url), 'utf8');
  assert.match(src, /if \(o\.big && !reduced\(\)\) startShow\(\)/, 'the show starts only without reduced motion');
});

test('6-7: a drop near a moon\'s own spot (spots measured on the screen) snaps in; right on another is a try there', () => {
  const pts = [[100, 100], [100, 170], [170, 170], [240, 170]];
  const all = [true, true, true, true];
  for (let own = 0; own < 4; own++) {
    assert.equal(dropNear(pts, 29, pts[own][0] + 20, pts[own][1] - 10, own, all), own);
    for (let k = 0; k < 4; k++) if (k !== own) assert.equal(dropNear(pts, 29, pts[k][0], pts[k][1], own, all), k);
  }
  assert.equal(dropNear(pts, 29, 600, 600, 0, all), null);
});

test('a drop on the right spot always fits, at any angle; right on another spot is a try there; far away floats back', () => {
  for (const lay of ALL_LAYOUTS) {
    const n = lay.n;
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
  assert.equal(angleAt(0.3, 0, BIG_SUN.sun), null, 'nor inside the big Sun');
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
  for (const m of MOON_IDS) keys.push(`planeten.p.${m}`, `planeten.the.${m}`, `planeten.hint.${m}`, `planeten.moonFact.${m}`);
  keys.push('planeten.how.explore', 'planeten.q.jump-heightGas', 'planeten.orbit', 'planeten.leadGhost', 'planeten.leadRing', 'planeten.slotRing', 'planeten.slotEmpty', 'planeten.slotGlow', 'planeten.slotFull', 'planeten.orbitDone', 'planeten.toQuestions', 'planeten.winBoth', 'planeten.winOrder');
  // every key the game asks for exists in both languages (planeten.js read for t('planeten....'))
  const src = readFileSync(new URL('../web/games/planeten/planeten.js', import.meta.url), 'utf8');
  // every 'planeten.…' literal in the game, also those picked by a condition (t(a ? 'planeten.x' : 'planeten.y'))
  for (const m of src.matchAll(/'(planeten\.[\w-]+(?:\.[\w-]+)*)'/g)) keys.push(m[1]);
  for (const lang of ['nl', 'en', 'de']) for (const k of keys) assert.ok(s[lang][k], `${lang} ${k}`);
  assert.equal(s.nl['games.planeten'], 'Planeten');
  assert.equal(s.en['games.planeten'], 'Planets');
  // the giants' moons as a lower bound ("more than"), never an exact count that goes stale
  assert.match(s.nl['planeten.moons.jupiter'], /meer dan 90/);
  assert.match(s.nl['planeten.moons.saturnus'], /meer dan 250/);
  assert.match(s.en['planeten.moons.uranus'], /more than 25/);
  assert.match(s.en['planeten.moons.neptunus'], /more than 15/);
  // a temperature always says Celsius, a year says Earth days or years, a jump says the 50 cm on Earth
  for (const lang of ['nl', 'en', 'de']) {
    for (const k of ['planeten.fact.tempWarm', 'planeten.fact.tempCold']) assert.match(s[lang][k], /°C/, `${lang} ${k}`);
    for (const k of ['planeten.fact.yearDays', 'planeten.fact.yearYears']) assert.match(s[lang][k], /aardse|Earth|Erd/, `${lang} ${k}`);
    for (const k of ['planeten.fact.jump', 'planeten.fact.jumpGas']) assert.match(s[lang][k], /50 cm/, `${lang} ${k}`);
  }
  // no word of Pluto as a planet
  for (const lang of ['nl', 'en', 'de']) for (const [k, v] of Object.entries(s[lang])) if (k.startsWith('planeten.')) assert.doesNotMatch(v, /pluto/i, k);
});

test('drawings: every planet and the Sun drawn, no ids, url(#), styles, text or scripts', () => {
  const all = [
    ...PLANET_IDS.flatMap((p) => [planetSvg(p), ghostSvg(p), ringSvg(p), PLANET_ART[p], jumpSvg(p, { cm: jumpCm(p), jumped: true, gas: !hasGround(p) })]),
    ...MOON_IDS.flatMap((m) => [planetSvg(m), ghostSvg(m), MOON_ART[m]]),
    ...JUMP_BODIES.map((b) => jumpSvg(b, { cm: jumpCm(b), jumped: true })),
    ...[3, 4, 5, 6, 7, 8].map(orbitSvg),
    ...ALL_LAYOUTS.map((l) => orbitSvg(l)),
    orbitSunSvg(),
    orbitSunSvg(BIG_SUN.disc),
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
  // the moons drawn in the order of their real widths
  const byWidth = MOON_IDS.slice().sort((a, b) => MOONS[b].diameter - MOONS[a].diameter);
  for (let i = 1; i < byWidth.length; i++) assert.ok(MOON_SIZE[byWidth[i]] < MOON_SIZE[byWidth[i - 1]], `${byWidth[i]} drawn smaller than ${byWidth[i - 1]}`);
  for (const m of MOON_IDS) assert.equal(drawSize(m), MOON_SIZE[m]);
  // the jump scene: Blokje's head inside it at every height asked, the 4 m pole too
  for (const b of JUMP_BODIES) assert.ok(jumperTop(jumpCm(b)) >= 4, `${b}: Blokje at ${jumpCm(b)} cm stays in the scene (${jumperTop(jumpCm(b))})`);
  assert.ok(200 - 400 * JUMP_UNIT >= 4 && JUMP_H > 200, 'the pole of 4 m and the ground fit');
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
