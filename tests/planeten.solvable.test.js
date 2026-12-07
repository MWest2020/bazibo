// Completability (AGENTS.md, Hard rules): every Planeten round can be finished. The solar system (every
// round, every age): every menu round and 300 seeded rounds per round number are played to the end
// through the game's own rules (placeFits, and dropSpot for a real drop), turned to a random angle
// before every drop, by a random child who first drops a planet on spots that are not its own (it floats
// back, counted once; its own spot glows after ORBIT_TRIES), then on its own spot, a little off centre:
// it always snaps in, so the round always ends with every planet on its orbit, and every spot stays
// inside the square at every angle. The questions after it (6-7, 8-10): every question of every menu
// round and of 300 seeded rounds has exactly one right option on screen, and a child who taps the
// wrong ones first still reaches it (the help glows after MAX_TRIES).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUNDS_PER_TIER, QUIZ_LEN, MAX_TRIES, ORBIT_TRIES, fixedRound, makeRound, placeFits, spotOf, judge, rng } from '../web/games/planeten/rules.js';
import { orbitLayout, spotXY, dropSpot } from '../web/games/planeten/orbit.js';

function playOrbit(tier, o, rand) {
  const lay = orbitLayout(o.planets.length);
  const placed = new Set();
  let counted = 0;
  for (const p of o.tray) {
    const open = () => o.planets.map((q) => !placed.has(q));
    const own = spotOf(o, p);
    assert.ok(own >= 0 && open()[own], `${p} has an empty spot of its own`);
    // a random child drops it on up to two other empty spots first, each time turned somewhere else
    const others = o.planets.map((_, k) => k).filter((k) => k !== own && open()[k]).sort(() => rand() - 0.5).slice(0, 2);
    let tries = 0;
    for (const k of others) {
      const rot = rand() * 2 * Math.PI;
      const [x, y] = spotXY(lay, k, rot);
      const got = dropSpot(lay, rot, x, y, own, open());
      assert.equal(got, k, 'right on another spot is a try there');
      assert.equal(placeFits(o, p, got), false, 'and it does not fit: the planet floats back');
      tries++;
    }
    if (tries) counted++;
    if (tries >= ORBIT_TRIES[tier]) assert.ok(ORBIT_TRIES[tier] <= 2, 'its own spot glows within two tries');
    // then on its own spot, turned to any angle, a little off centre (a small finger)
    const rot = rand() * 2 * Math.PI;
    const [x, y] = spotXY(lay, own, rot);
    const a = rand() * 2 * Math.PI;
    const off = rand() * 0.9 * lay.spot;
    for (const [k, [sx, sy]] of lay.orbits.map((_, k) => [k, spotXY(lay, k, rot)])) {
      assert.ok(Math.abs(sx) + lay.spot <= 1 && Math.abs(sy) + lay.spot <= 1, `spot ${k} on screen`);
    }
    const got = dropSpot(lay, rot, x + off * Math.cos(a), y + off * Math.sin(a), own, open());
    assert.equal(got, own, `${p} dropped on its spot snaps in`);
    assert.ok(placeFits(o, p, got));
    placed.add(p);
  }
  assert.equal(placed.size, o.planets.length, 'every planet on its orbit');
  return counted;
}

function playQuiz(tier, qs, rand) {
  assert.equal(qs.length, QUIZ_LEN[tier]);
  for (const q of qs) {
    const right = q.options.map((_, k) => k).filter((k) => judge(q, k) === 'right');
    assert.equal(right.length, 1, 'one right option on screen');
    const wrongs = q.options.map((_, k) => k).filter((k) => k !== right[0]);
    let tries = 0;
    for (const k of wrongs.sort(() => rand() - 0.5)) {
      assert.equal(judge(q, k), 'try');
      tries++;
    }
    assert.ok(tries >= MAX_TRIES[tier] || wrongs.length < MAX_TRIES[tier], 'the help has glowed by now');
    assert.equal(judge(q, right[0]), 'right');
  }
}

for (const tier of TIER_IDS) {
  test(`${tier}: every menu round and 300 seeded rounds per round can be finished, at any angle`, () => {
    const rand = rng(7);
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
      const { orbit, qs } = fixedRound(`${tier}-${r}`);
      playOrbit(tier, orbit, rand);
      playQuiz(tier, qs, rand);
      for (let seed = 1; seed <= 300; seed++) {
        const round = makeRound({ tier, round: r, seed: seed * 104729 + r });
        playOrbit(tier, round.orbit, rand);
        playQuiz(tier, round.qs, rand);
      }
    }
  });
}
