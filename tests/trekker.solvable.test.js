// Trekkerroute: every field it ships or generates can be finished under its own rules (AGENTS.md: completability).
// The solver lays a route move by move with the game's own `move` (never through a thing, never over itself, the barn
// only after every gate) and ends with `done`; every menu field and 300 generated fields per tier.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, fixedField, generate, solve, move, done } from '../web/games/trekker/rules.js';

function check(f, label) {
  const full = solve(f, [f.start]);
  assert.ok(full, `${label}: no route`);
  // replayed with the game's own moves, as a child would lay it
  let p = [f.start];
  for (const c of full.slice(1)) {
    const r = move(f, p, c);
    assert.equal(r.why, 'ok', `${label}: ${c}`);
    p = r.path;
  }
  assert.ok(done(f, p), label);
  // the route the field was made from works too
  p = [f.start];
  for (const c of f.route.slice(1)) p = move(f, p, c).path;
  assert.ok(done(f, p), `${label}: its own route`);
}

test('every menu field of every tier can be finished', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) check(fixedField(`${tier}-${r}`), `${tier}-${r}`);
});

test('300 generated fields per tier can be finished', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 300; seed++) check(generate(TIERS[tier], seed), `${tier} seed ${seed}`);
});
