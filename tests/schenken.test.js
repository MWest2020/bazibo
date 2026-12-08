// Limonade (web/games/schenken/): the pour rules, the solver (a found way really solves it, an
// unsolvable position is not "solved"), every menu level and 200 seeds per tier solvable and fair,
// the curve (harder from level 1 to 12) and the kinds per level (fresh, colour-blind safe), what a tap
// means, undo by history, the stars, the colours and signs, the free part, and the animals at the
// table (who sits there, who drinks when, the moods read from the glasses, the drawings clean).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, MAX_COLOURS, topRun, canPour, pour, glassDone, isSolved, solve, makeLevel, levelFor, starsFor, tapGlass, minMoves, withPalette } from '../web/games/schenken/rules.js';
import { LEVELS } from '../web/games/schenken/levels.js';
import { closestPair, seenApart, APART } from '../tools/colour-vision.mjs';
import { FLAVOURS, SIGN_IDS, glassSvg, signSvg, tileSvg, howSvg, seatSvg, SEAT_MOODS, ANIMAL_LOOKS } from '../web/games/schenken/art.js';
import { ANIMALS, MOODS, CUPS, FLY_MS, DRINK_MS, YUM_MS, CURIOUS_MS, seatsFor, served, finishedBy, seatView, seatRows } from '../web/games/schenken/table.js';
import { meta } from '../web/games/schenken/meta.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/schenken/strings.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('a pour: the whole top colour, as much as fits, only onto the same colour or into an empty glass', () => {
  const gs = [[0, 1, 1], [2, 1], [], [0, 0, 2]];
  assert.equal(topRun(gs[0]), 2);
  assert.ok(canPour(gs, 0, 1, 3));
  assert.ok(canPour(gs, 0, 2, 3));
  assert.ok(!canPour(gs, 0, 3, 3), 'full');
  assert.ok(!canPour(gs, 1, 3, 3));
  assert.ok(!canPour(gs, 2, 0, 3), 'nothing to pour');
  assert.ok(!canPour(gs, 0, 0, 3), 'not into itself');
  let r = pour(gs, 0, 1, 3);
  assert.equal(r.moved, 1, 'only as much as fits');
  assert.deepEqual(r.glasses, [[0, 1], [2, 1, 1], [], [0, 0, 2]]);
  assert.deepEqual(gs[0], [0, 1, 1], 'the glasses before are not changed');
  r = pour(gs, 0, 2, 3);
  assert.equal(r.moved, 2);
  assert.deepEqual(r.glasses[2], [1, 1]);
  assert.equal(pour(gs, 1, 3, 3).moved, 0);
  assert.ok(glassDone([], 3) && glassDone([2, 2, 2], 3) && !glassDone([2, 2], 3) && !glassDone([2, 1, 2], 3));
  assert.ok(isSolved([[1, 1, 1], [], [0, 0, 0]], 3));
  assert.ok(!isSolved([[1, 1], [1], [0, 0, 0]], 3));
});

test('the solver: its way really solves the level; a stuck position has no way', () => {
  const lv = levelFor('t2-3');
  const r = solve(lv.glasses, lv.cap);
  assert.ok(r.moves);
  let gs = lv.glasses;
  for (const [a, b] of r.moves) {
    assert.ok(canPour(gs, a, b, lv.cap), 'every pour of the way is allowed');
    gs = pour(gs, a, b, lv.cap).glasses;
  }
  assert.ok(isSolved(gs, lv.cap));
  // two full mixed glasses and no room: stuck
  assert.equal(solve([[0, 1], [1, 0]], 2).moves, null);
  assert.deepEqual(solve([[0, 0], []], 2).moves, [], 'already done');
});

for (const tier of TIER_IDS) {
  test(`${tier}: the 12 menu levels and 200 seeds: solvable, the right size, a puzzle (no glass done at the start), in time`, () => {
    const t = TIERS[tier];
    const times = [];
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      assert.equal(lv.colours, t.colours[n - 1]);
      assert.equal(lv.glasses.length, lv.colours + t.empty);
      assert.ok(lv.par > 0);
      assert.deepEqual(levelFor(`${tier}-${n}`), lv, 'the same id, the same level');
    }
    assert.equal(levelFor(`${tier}-13`), null);
    for (let seed = 1; seed <= 200; seed++) {
      const colours = t.colours[seed % LEVELS_PER_TIER];
      const a = performance.now();
      const lv = makeLevel({ colours, cap: t.cap, empty: t.empty, seed });
      times.push(performance.now() - a);
      const units = lv.glasses.flat();
      for (let c = 0; c < colours; c++) assert.equal(units.filter((x) => x === c).length, t.cap, `${tier} seed ${seed}: colour ${c}`);
      assert.ok(lv.glasses.slice(0, colours).every((g) => g.length === t.cap && !glassDone(g, t.cap)), `${tier} seed ${seed}: a glass done at the start`);
      assert.ok(lv.glasses.slice(colours).every((g) => g.length === 0));
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves, `${tier} seed ${seed}: not solvable`);
    }
    times.sort((x, y) => x - y);
    console.log(`schenken ${tier}: median ${times[100].toFixed(2)} ms, max ${times[199].toFixed(1)} ms`);
    assert.ok(times[199] < 300, `${tier}: ${times[199]} ms`);
  });
}

test('the ages: 2 to 4 kinds for the youngest, up to 8 for the oldest; never fewer kinds than the level before', () => {
  assert.equal(TIERS.t1.colours[0], 2);
  assert.equal(Math.max(...TIERS.t1.colours), 4);
  assert.equal(TIERS.t1.cap, 3);
  for (const tier of TIER_IDS) {
    const cs = TIERS[tier].colours;
    assert.equal(cs.length, LEVELS_PER_TIER);
    for (let n = 1; n < cs.length; n++) assert.ok(cs[n] >= cs[n - 1], `${tier}-${n + 1} has fewer kinds than the level before`);
  }
  assert.equal(Math.max(...TIERS.t3.colours), MAX_COLOURS);
  assert.ok(FLAVOURS.length >= MAX_COLOURS);
});

test('the fewest pours (minMoves): exact on small positions, never more than the solver’s way', () => {
  assert.equal(minMoves([[0, 0], []], 2), 0, 'already done');
  assert.equal(minMoves([[0, 1], [1, 0], []], 2), 3);
  assert.equal(minMoves([[0, 1], [1, 0]], 2), null, 'stuck');
  for (const id of ['t1-1', 't2-3', 't3-5']) {
    const lv = levelFor(id);
    assert.ok(minMoves(lv.glasses, lv.cap) <= solve(lv.glasses, lv.cap).moves.length, id);
  }
  // the pruning loses nothing: the same answer as a plain breadth-first search over every pour
  const plain = (start, cap) => {
    const k = (gs) => JSON.stringify(gs);
    let frontier = [start];
    const seen = new Set([k(start)]);
    for (let d = 0; frontier.length; d++) {
      const next = [];
      for (const gs of frontier) {
        if (isSolved(gs, cap)) return d;
        for (let a = 0; a < gs.length; a++) {
          for (let b = 0; b < gs.length; b++) {
            if (!canPour(gs, a, b, cap)) continue;
            const out = pour(gs, a, b, cap).glasses;
            if (!seen.has(k(out))) seen.add(k(out)) && next.push(out);
          }
        }
      }
      frontier = next;
    }
    return null;
  };
  for (let n = 1; n <= LEVELS_PER_TIER; n++) {
    const lv = levelFor(`t1-${n}`);
    assert.equal(minMoves(lv.glasses, lv.cap), plain(lv.glasses, lv.cap), `t1-${n}`);
  }
  for (let seed = 1; seed <= 30; seed++) {
    const lv = makeLevel({ colours: 3, cap: 3, empty: 2, seed });
    assert.equal(minMoves(lv.glasses, lv.cap), plain(lv.glasses, lv.cap), `seed ${seed}`);
  }
});

// Mark, 2 Dec 2026: "van level 1 en 11 in dezelfde categorie iets moeilijker worden, anders net zo
// goed randomizer" — the shortest way never gets shorter from level 1 to 12, and clearly longer.
for (const tier of TIER_IDS) {
  test(`${tier}: harder from level 1 to 12 (more kinds, the fewest pours never fewer than the level before)`, () => {
    const mins = [];
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      const min = minMoves(lv.glasses, lv.cap);
      assert.ok(min > 0, `${tier}-${n}`);
      assert.equal(min, LEVELS[tier][n - 1].min, `${tier}-${n}: levels.js says ${LEVELS[tier][n - 1].min} (run tools/gen-schenken.mjs)`);
      if (n > 1) assert.ok(min >= mins[n - 2], `${tier}-${n}: ${min} pours, fewer than level ${n - 1} (${mins[n - 2]})`);
      mins.push(min);
    }
    console.log(`schenken ${tier}: fewest pours ${mins.join(' ')}`);
    assert.ok(mins[11] >= mins[0] * 1.5 && mins[11] - mins[0] >= 5, `${tier}: level 12 (${mins[11]}) is not clearly harder than level 1 (${mins[0]})`);
    assert.ok(mins[10] > mins[0], `${tier}: level 11 is not harder than level 1`);
    // more pours in the second half than in the first: a curve, not a random walk
    const half = (a, b) => mins.slice(a, b).reduce((x, y) => x + y, 0);
    assert.ok(half(6, 12) > half(0, 6));
  });
}

test('the kinds of lemonade change from level to level, at every age, and colour-blind children can tell them apart', () => {
  for (const tier of TIER_IDS) {
    const seen = new Set();
    let prev = null;
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      const pal = lv.palette;
      assert.equal(pal.length, lv.colours);
      assert.equal(new Set(pal).size, pal.length, `${tier}-${n}: a kind twice`);
      assert.deepEqual([...new Set(lv.glasses.flat())].sort(), [...pal].sort(), `${tier}-${n}: the glasses hold exactly its kinds`);
      for (const f of pal) assert.equal(lv.glasses.flat().filter((x) => x === f).length, lv.cap, `${tier}-${n}: ${FLAVOURS[f].id}`);
      const apart = closestPair(pal.map((f) => FLAVOURS[f].colour));
      assert.ok(apart >= APART[pal.length], `${tier}-${n}: two kinds only ${apart.toFixed(1)} apart`);
      if (pal.length <= 4) {
        // red and green, and blue and purple, never together when the colour alone must tell them apart
        const ids = pal.map((f) => FLAVOURS[f].id);
        assert.ok(!(ids.includes('aardbei') && ids.includes('appel')), `${tier}-${n}: red and green`);
        assert.ok(!(ids.includes('bes') && ids.includes('druif')), `${tier}-${n}: blue and purple`);
      }
      if (prev && pal.length < FLAVOURS.length) assert.notDeepEqual([...pal].sort(), [...prev].sort(), `${tier}-${n}: the same kinds as the level before`);
      prev = pal;
      for (const f of pal) seen.add(f);
    }
    assert.equal(seen.size, FLAVOURS.length, `${tier}: every kind of lemonade comes along`);
  }
  // the 3-5 levels: no two levels in a row share more than one kind
  for (let n = 2; n <= LEVELS_PER_TIER; n++) {
    const [a, b] = [levelFor(`t1-${n - 1}`).palette, levelFor(`t1-${n}`).palette];
    assert.ok(b.filter((f) => a.includes(f)).length <= 1, `t1-${n} looks like t1-${n - 1}`);
  }
  assert.ok(seenApart('#e5484d', '#3fb35f') < 15, 'red and green are close for a colour-blind child (the check works)');
  assert.throws(() => withPalette(makeLevel({ colours: 3, cap: 3, empty: 2, seed: 1 }), [0, 1]));
});

test('a tap: pick up, put down, pour, or say why not', () => {
  const gs = [[0, 1, 1], [2, 1], [], [0, 0, 2], [2, 2, 2]];
  assert.deepEqual(tapGlass(gs, 3, null, 2), { sel: null, pour: null, why: null }, 'an empty glass first: nothing');
  assert.deepEqual(tapGlass(gs, 3, null, 4), { sel: null, pour: null, why: 'done' }, 'a finished glass is not picked up');
  assert.deepEqual(tapGlass(gs, 3, null, 0), { sel: 0, pour: null, why: null });
  assert.deepEqual(tapGlass(gs, 3, 0, 0), { sel: null, pour: null, why: null }, 'the same glass: put it down');
  assert.deepEqual(tapGlass(gs, 3, 0, 1), { sel: null, pour: [0, 1], why: null });
  assert.deepEqual(tapGlass(gs, 3, 0, 3), { sel: 3, pour: null, why: 'full' }, 'full: that glass is picked up instead');
  assert.deepEqual(tapGlass(gs, 3, 1, 3), { sel: 3, pour: null, why: 'full' });
  assert.deepEqual(tapGlass([[0, 1], [2]], 3, 0, 1), { sel: 1, pour: null, why: 'colour' });
  assert.deepEqual(tapGlass(gs, 3, 0, 9), { sel: 0, pour: null, why: null });
});

test('stars by pours against the level’s par, never time', () => {
  assert.equal(starsFor(8, 10), 3);
  assert.equal(starsFor(10, 10), 3);
  assert.equal(starsFor(15, 10), 2);
  assert.equal(starsFor(16, 10), 1);
});

test('the lemonades: 8 colours far apart and 8 different signs (colour-blind), names in both languages; the drawings are clean', () => {
  const s = allStrings();
  const rgb = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
  for (let a = 0; a < FLAVOURS.length; a++) {
    for (let b = a + 1; b < FLAVOURS.length; b++) {
      const [x, y] = [rgb(FLAVOURS[a].colour), rgb(FLAVOURS[b].colour)];
      const d = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
      assert.ok(d > 60, `${FLAVOURS[a].id} and ${FLAVOURS[b].id} are only ${d.toFixed(0)} apart`);
    }
  }
  assert.equal(new Set(FLAVOURS.map((f) => f.sign)).size, FLAVOURS.length);
  for (const f of FLAVOURS) {
    assert.ok(SIGN_IDS.includes(f.sign));
    for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`schenken.flavour.${f.id}`]);
  }
  const all = [glassSvg([0, 1, 2, 3], 4), glassSvg([5, 5, 5], 3, { done: true }), glassSvg([], 4), ...FLAVOURS.map((_, c) => signSvg(c)), tileSvg(), howSvg()];
  for (const x of all) assert.ok(!/\sid=|url\(#|style=|<text/.test(x));
});

test('free: ages 3-5; the rest in the full version; stars travel', () => {
  assert.equal(meta.group, 'puzzles');
  assert.ok(!meta.isLocked({ tier: 't1' }, false));
  assert.ok(meta.isLocked({ tier: 't2' }, false));
  assert.ok(!meta.isLocked({ tier: 't3' }, true));
  const out = sanitizePayload({ games: { schenken: { stars: { 't1-1': 3 }, howSeen: { how: true }, lastTier: 't1' } } });
  assert.deepEqual(out.games.schenken, { stars: { 't1-1': 3 }, howSeen: { how: true }, lastTier: 't1' });
});

// ---------- the animals at the table (Mark, 2 Dec 2026: "een diertje of diertjes aan een tafel die de limonade opdrinken") ----------

test('the table: one animal for every kind of the level, each loving its own kind', () => {
  assert.equal(ANIMALS.length, FLAVOURS.length);
  assert.equal(new Set(ANIMALS).size, ANIMALS.length);
  for (const a of ANIMALS) assert.ok(ANIMAL_LOOKS[a], a);
  for (const tier of TIER_IDS) {
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      assert.deepEqual(seatsFor(lv), lv.palette, `${tier}-${n}: the animals follow the level's kinds`);
    }
  }
  assert.deepEqual(seatsFor({ colours: 3 }), [0, 1, 2]);
  assert.deepEqual(seatsFor({ palette: [7, 2, 99, -1] }), [7, 2], 'never a kind that is not there');
  assert.deepEqual(seatRows(3, 8), { rows: 1, cols: 3 });
  assert.deepEqual(seatRows(7, 4), { rows: 2, cols: 4 });
  assert.deepEqual(seatRows(6, 4), { rows: 2, cols: 3 });
  assert.deepEqual(seatRows(0, 4), { rows: 0, cols: 0 });
});

test('the table: a pour that fills a glass with one kind is the drink of the animal that loves it', () => {
  const cap = 3;
  assert.equal(finishedBy([[4, 4], [4], []], [[4, 4, 4], [], []], cap), 4);
  assert.equal(finishedBy([[4, 4, 4], [2, 1], []], [[4, 4, 4], [2], [1]], cap), null, 'a glass full before is no new drink');
  assert.equal(finishedBy([[2, 1], [1], []], [[2], [1, 1], []], cap), null, 'not full yet');
  assert.equal(finishedBy([[2, 1], [1, 2], []], [[2, 1], [1], [2]], cap), null, 'an empty glass is no drink');
  assert.deepEqual([...served([[3, 3, 3], [1, 1], [], [5, 5, 5]], cap)].sort(), [3, 5]);
  // on every menu level, along the solver's way: exactly one drink per kind, in the order the glasses fill
  for (const id of ['t1-1', 't1-12', 't2-6', 't3-12']) {
    const lv = levelFor(id);
    let gs = lv.glasses;
    const drinks = [];
    for (const [a, b] of solve(gs, lv.cap).moves) {
      const after = pour(gs, a, b, lv.cap).glasses;
      const k = finishedBy(gs, after, lv.cap);
      if (k !== null) drinks.push(k);
      gs = after;
    }
    assert.deepEqual([...drinks].sort(), [...lv.palette].sort(), `${id}: every animal drinks once`);
  }
});

// The table never touches the puzzle by its structure (schenken.js only reads the glasses for it, and
// the smoke checks the glasses are unchanged after a drink); here: the moods are a pure view of them.
test('the table: the moods are read from the glasses and never change them; undone, an animal waits again', () => {
  const seats = [0, 3, 5];
  const cap = 3;
  const start = [[0, 3, 5], [5, 0, 3], [3, 5, 0], [], []];
  const frozen = JSON.stringify(start);
  let v = seatView(seats, start, cap);
  assert.deepEqual(v.map((x) => [x.animal, x.mood, x.cup]), [['vos', 'wait', 'none'], ['kikker', 'wait', 'none'], ['uil', 'wait', 'none']]);
  const one = [[0, 0, 0], [5, 3], [3, 5], [3], [5]];
  v = seatView(seats, one, cap, { drinks: { 0: 'fly' } });
  assert.deepEqual(v[0], { colour: 0, animal: 'vos', mood: 'wait', cup: 'none' }, 'the glass is on its way');
  assert.deepEqual(seatView(seats, one, cap, { drinks: { 0: 'drink' } })[0].mood, 'drink');
  assert.deepEqual(seatView(seats, one, cap, { drinks: { 0: 'drink' } })[0].cup, 'drink');
  assert.deepEqual(seatView(seats, one, cap, { drinks: { 0: 'yum' } })[0].cup, 'empty');
  v = seatView(seats, one, cap);
  assert.deepEqual(v.map((x) => x.mood), ['happy', 'wait', 'wait'], 'after the drink: a happy fox with its empty glass');
  assert.equal(v[0].cup, 'empty');
  v = seatView(seats, one, cap, { curious: true });
  assert.deepEqual(v.map((x) => x.mood), ['curious', 'curious', 'curious'], 'a pour that cannot happen: curious, never sad');
  assert.ok(!MOODS.some((m) => /sad|cry|angry/.test(m)));
  assert.equal(seatView(seats, one, cap, { curious: true, drinks: { 0: 'drink' } })[0].mood, 'drink', 'a drink goes on');
  assert.deepEqual(seatView(seats, start, cap).map((x) => x.mood), ['wait', 'wait', 'wait'], 'undone: waiting again');
  assert.deepEqual(seatView(seats, one, cap, { party: true }).map((x) => x.mood), ['party', 'party', 'party']);
  assert.equal(JSON.stringify(start), frozen, 'the glasses are never changed');
  for (const x of seatView(seats, one, cap, { drinks: { 3: 'yum' }, curious: true })) {
    assert.ok(MOODS.includes(x.mood) && CUPS.includes(x.cup), JSON.stringify(x));
  }
  assert.ok(FLY_MS + DRINK_MS + YUM_MS < 4000 && CURIOUS_MS < 1500, 'short');
  assert.deepEqual([...SEAT_MOODS], [...MOODS], 'the drawing knows every mood');
});

test('the animals: every animal in every mood is drawn clean (no ids, url(#), styles or text), the napkin carries its sign', () => {
  for (const [c, a] of ANIMALS.entries()) {
    for (const m of SEAT_MOODS) {
      for (const cup of CUPS) {
        const svg = seatSvg(c, a, m, cup);
        assert.ok(!/\sid=|url\(#|style=|<text/.test(svg), `${a} ${m} ${cup}`);
        assert.ok(svg.includes('aria-hidden="true"'));
        assert.ok(svg.includes(FLAVOURS[c].colour), `${a}: its napkin`);
      }
    }
    assert.ok(seatSvg(c, a, 'drink', 'drink').includes('sk-cup-fill'), `${a}: the glass that drains`);
    assert.ok(!seatSvg(c, a, 'wait', 'none').includes('sk-cup-fill'));
    assert.ok(seatSvg(c, a, 'party').includes('sk-sparkles'));
    assert.ok(seatSvg(c, a, 'yum', 'empty').includes('sk-heart'));
    assert.notEqual(seatSvg(c, a, 'curious'), seatSvg(c, a, 'wait'), `${a}: curious looks different (also with reduced motion)`);
    assert.notEqual(seatSvg(c, a, 'party'), seatSvg(c, a, 'happy'), `${a}: a party pose`);
  }
  assert.ok(glassSvg([1, 1], 3).includes('class="sk-fill"'), 'a glass can fill up again');
});
