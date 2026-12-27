// Trekkerroute: every field it ships or generates can be finished under its own rules (AGENTS.md: completability).
// The solver lays a route move by move with the game's own `move` (never through a thing, never over itself, the stops in
// their order: the cow, the dairy, the child; a stop not yet its turn is closed; the child only after every gate) and ends
// with `done`; every menu field and 300 generated fields per tier. The route each field was made from works too, and the
// hint at the start (that route's first step) never leaves a child without help.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, fixedField, generate, solve, move, done, stopsDone, hint } from '../web/games/trekker/rules.js';

function replay(f, route, label) {
  let p = [f.start];
  let made = 0;
  for (const c of route.slice(1)) {
    const r = move(f, p, c);
    assert.equal(r.why, 'ok', `${label}: ${c}`);
    p = r.path;
    const k = stopsDone(f, p);
    assert.ok(k === made || k === made + 1, `${label}: one stop at a time`);
    if (k > made) assert.equal(c, f.stops[made], `${label}: the stops in their order`);
    made = k;
  }
  assert.ok(done(f, p), label);
  assert.equal(made, 3, `${label}: every stop`);
}

function check(f, label) {
  const info = {};
  const full = solve(f, [f.start], 200000, info);
  assert.ok(full, `${label}: no route${info.unsure ? ' (the search stopped at its limit)' : ''}`);
  replay(f, full, label); // as a child would lay it
  replay(f, f.route, `${label}: its own route`);
  assert.equal(hint(f, [f.start]), f.route[1], `${label}: a hint at the start`);
}

test('every menu field of every tier can be finished, the stops in order', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) check(fixedField(`${tier}-${r}`), `${tier}-${r}`);
});

test('300 generated fields per tier can be finished, the stops in order', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 300; seed++) check(generate(TIERS[tier], seed), `${tier} seed ${seed}`);
});
