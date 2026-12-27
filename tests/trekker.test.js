// Trekkerroute (flag 'trekker'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", and his feedback: the cow, the
// dairy, the happy child): the generator, a move (the stops in their order), the load, the dead-end check, a hint, the
// stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, PRODUCTS, KIDS, fixedField, generate, move, done, stillOpen, solve, hint, starsFor, neighbours, adjacent, dragStep, cellsOnMove, viaCorner, stopsDone, load, childOf, ahead } from '../web/games/trekker/rules.js';
import { meta } from '../web/games/trekker/meta.js';
import { allArt } from '../web/games/trekker/art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/trekker/strings.js';

test('every field: its size, the three stops on its route in order (the child at the end), its gates on it, the things beside it', () => {
  assert.deepEqual(TIER_IDS, ['s1', 's2', 's3', 's4'], 'the story fields have their own ids (the first t1-1…t4-6 keep their meaning in old saves)');
  for (let k = 1; k < TIER_IDS.length; k++) {
    const [a, b] = [TIERS[TIER_IDS[k - 1]], TIERS[TIER_IDS[k]]];
    assert.ok(b.size > a.size && b.gates > a.gates && b.things > a.things, 'each tier harder than the one before');
  }
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const f = fixedField(`${tier}-${r}`);
    const t = TIERS[tier];
    assert.equal(f.size, t.size);
    assert.equal(f.gates.length, t.gates);
    assert.equal(new Set(f.gates).size, t.gates);
    assert.equal(Object.keys(f.things).length, t.things);
    assert.equal(f.stops.length, 3);
    assert.equal(new Set([f.start, ...f.stops]).size, 4, 'start and stops apart');
    const at = f.stops.map((c) => f.route.indexOf(c));
    assert.ok(at[0] >= 2 && at[1] >= at[0] + 2 && at[2] === f.route.length - 1 && at[1] <= at[2] - 2, `${tier}-${r}: the stops in order along its route ${at}`);
    assert.equal(childOf(f), f.route[f.route.length - 1]);
    for (const g of f.gates) assert.ok(f.route.includes(g) && g !== f.start && !f.stops.includes(g));
    for (const c of Object.keys(f.things)) assert.ok(!f.route.includes(Number(c)), 'nothing in the way on the route it was made from');
    f.route.forEach((c, k) => k && assert.ok(adjacent(f.size, f.route[k - 1], c)));
    assert.equal(new Set(f.route).size, f.route.length, 'the route never crosses itself');
    assert.equal(f.product, r % 2 ? 'kaas' : 'ijs', 'cheese in the odd rounds, ice cream in the even ones');
    assert.ok(Number.isInteger(f.kid) && f.kid >= 0 && f.kid < KIDS);
    assert.deepEqual(fixedField(`${tier}-${r}`), f);
  }
  assert.equal(fixedField('t1-1'), null, 'the first fields are gone from the menu');
  for (let seed = 1; seed <= 60; seed++) assert.ok(PRODUCTS.includes(generate(TIERS.s2, seed).product));
});

// a 3 by 3 field: start 6, the cow 3, the dairy 1, the child 5, a gate at 2, a tree at 4: the way is 6 3 0 1 2 5
const F = { size: 3, start: 6, stops: [3, 1, 5], gates: [2], things: { 4: 'boom' }, product: 'ijs', kid: 0, route: [6, 3, 0, 1, 2, 5] };

test('a move: one square on, back over the route, never through a thing, never far, the stops in order, the child last', () => {
  const f = F;
  let p = [6];
  assert.equal(move(f, p, 4).why, 'thing', 'a thing says so');
  assert.equal(move(f, p, 1).why, 'far');
  assert.equal(move(f, p, 7).why, 'ok');
  assert.equal(move(f, [6, 7, 8], 5).why, 'order', 'the child is closed before the cow');
  assert.equal(move(f, [6, 7, 8], 5).path.length, 3, 'a closed stop changes nothing');
  p = move(f, p, 3).path;
  assert.deepEqual(p, [6, 3]);
  assert.equal(stopsDone(f, p), 1);
  p = move(f, p, 0).path;
  p = move(f, p, 1).path;
  assert.equal(stopsDone(f, p), 2);
  assert.equal(move(f, [6, 3, 0, 1], 2).why, 'ok');
  assert.equal(move(f, [6, 7, 8], 5).why, 'order');
  // the dairy is closed before the cow, the child before the dairy
  const g = { ...F, stops: [3, 8, 2], gates: [], things: {} };
  assert.equal(move(g, [6, 7], 8).why, 'order', 'the dairy before the cow');
  assert.equal(move(g, [6, 3, 4, 5], 2).why, 'order', 'the child before the dairy');
  assert.equal(move(g, [6, 3, 4, 5], 8).why, 'ok');
  // every gate before the child
  const h = { ...F, stops: [3, 0, 2], gates: [8], things: {} };
  assert.equal(move(h, [6, 3, 0, 1], 2).why, 'gates', 'not to the child before the gate');
  assert.deepEqual(move(f, [6, 3, 0, 1, 2], 0), { path: [6, 3, 0], why: 'back' });
  p = move(f, [6, 3, 0, 1, 2], 5).path;
  assert.equal(done(f, p), true);
  assert.equal(move(f, p, 8).why, 'far', 'nothing past the child');
});

test('the load: nothing, the milk after the cow, the product after the dairy, happy at the child', () => {
  assert.equal(load(F, [6]), null);
  assert.equal(load(F, [6, 3]), 'melk');
  assert.equal(load(F, [6, 3, 0]), 'melk');
  assert.equal(load(F, [6, 3, 0, 1]), 'ijs');
  assert.equal(load({ ...F, product: 'kaas' }, [6, 3, 0, 1, 2]), 'kaas');
  assert.equal(load(F, [6, 3, 0, 1, 2, 5]), 'blij');
  assert.equal(load(F, [6, 3]), 'melk', 'a step back takes the load back with it');
});

/**
 * A reference search that never uses stillOpen (solve prunes with it, so solve cannot check it): every move the game
 * allows, depth first, at most `budget` steps. true / false, or null when it ran out (not sure).
 */
function brute(f, p, budget = 3e6) {
  let steps = 0;
  const cur = p.slice();
  const go = () => {
    if (done(f, cur)) return true;
    if (++steps > budget) throw new Error('budget');
    for (const c of neighbours(f.size, cur[cur.length - 1])) {
      if (move(f, cur, c).why !== 'ok') continue;
      cur.push(c);
      if (go()) return true;
      cur.pop();
    }
    return false;
  };
  try {
    return go();
  } catch {
    return null;
  }
}

test('stillOpen never says no where a route can still be finished (checked by a search that does not use it)', () => {
  let checked = 0;
  for (const tier of ['s1', 's2', 's3']) for (let seed = 1; seed <= 150; seed++) {
    const f = generate(TIERS[tier], seed);
    let rs = seed * 7919;
    const rnd = () => (rs = (rs * 1103515245 + 12345) >>> 0) / 4294967296;
    for (let w = 0; w < 4; w++) {
      let p = [f.start];
      for (let k = 0; k < 30; k++) {
        const opts = neighbours(f.size, p[p.length - 1]).filter((c) => move(f, p, c).why === 'ok');
        if (!opts.length) break;
        p = move(f, p, opts[Math.floor(rnd() * opts.length)]).path;
        if (done(f, p)) break;
        if (stillOpen(f, p)) continue;
        checked++;
        assert.notEqual(brute(f, p), true, `${tier} ${seed}: stillOpen said no at ${p}, but there is a way`);
        break;
      }
    }
  }
  assert.ok(checked > 300, `enough dead ends checked (${checked})`);
});

test('ahead: a dead end the quick check misses is found by the short search; a hint is a step on a way, or back', () => {
  let missed = 0;
  for (const tier of ['s1', 's2']) for (let seed = 1; seed <= 60; seed++) {
    const f = generate(TIERS[tier], seed);
    let rs = seed * 31337;
    const rnd = () => (rs = (rs * 1103515245 + 12345) >>> 0) / 4294967296;
    for (let w = 0; w < 3; w++) {
      let p = [f.start];
      for (let k = 0; k < 30; k++) {
        const opts = neighbours(f.size, p[p.length - 1]).filter((c) => move(f, p, c).why === 'ok');
        if (!opts.length) break;
        p = move(f, p, opts[Math.floor(rnd() * opts.length)]).path;
        if (done(f, p)) break;
        const truth = brute(f, p);
        const a = ahead(f, p);
        assert.ok(!a.unsure, `${tier} ${seed}: the short search is sure on small fields`);
        assert.equal(!!a.stuck, truth === false, `${tier} ${seed}: stuck exactly when there is no way`);
        if (a.stuck && stillOpen(f, p)) missed++;
        const h = hint(f, p);
        if (truth) assert.ok(move(f, p, h).why === 'ok' && brute(f, [...p, h]) === true, `${tier} ${seed}: the hint is a step a way goes on from`);
        else assert.equal(h, 'back');
        if (a.stuck) break;
      }
    }
  }
  assert.ok(missed > 0, 'the quick check alone misses some dead ends: the search catches them');
  // a search cut short is not sure: no square and no "go back" (the game then says a calm word, never counted)
  const f = fixedField('s4-3');
  const p = [f.start, ...neighbours(f.size, f.start).filter((c) => c !== f.route[1] && move(f, [f.start], c).why === 'ok').slice(0, 1)];
  if (p.length === 2) {
    assert.deepEqual(ahead(f, p, 1), { unsure: true });
    assert.equal(hint(f, p, 1), null);
  }
});

test('stillOpen and solve agree; a few fixed cases', () => {
  for (const tier of ['s1', 's2', 's3']) for (let seed = 1; seed <= 40; seed++) {
    const f = generate(TIERS[tier], seed);
    // walk a random route and compare the quick check with the full search
    let p = [f.start];
    for (let k = 0; k < 10; k++) {
      const end = p[p.length - 1];
      const opts = neighbours(f.size, end).filter((c) => move(f, p, c).why === 'ok');
      if (!opts.length) break;
      p = move(f, p, opts[(seed + k) % opts.length]).path;
      if (done(f, p)) break;
      const info = {};
      const full = solve(f, p, 200000, info);
      if (full) assert.equal(stillOpen(f, p), true, `${tier} ${seed}`);
      if (!stillOpen(f, p)) assert.equal(full, null, `${tier} ${seed}: stillOpen said no, but there is a way`);
      const h = hint(f, p);
      if (!full && !info.unsure) assert.equal(h, 'back');
      else if (full) assert.ok(move(f, p, h).why === 'ok' && solve(f, [...p, h]), `${tier} ${seed}: the hint is a step a way goes on from`);
    }
  }
  // a stop cut off: the cow behind the route's own track, or the dairy reachable only through the closed child
  assert.equal(stillOpen(F, [6, 7, 8, 5]), false, 'at the child before the stops');
  const g = { size: 3, start: 0, stops: [8, 6, 2], gates: [], things: { 4: 'steen' }, product: 'kaas', kid: 0, route: [0, 1, 2] };
  assert.equal(stillOpen(g, [0, 1]), false, 'the cow only past the closed child: no way');
  assert.deepEqual([0, 1, 2, 5].map(starsFor), [3, 2, 1, 1]);
  // at the start the hint is the field's own route at once; a finished route has none
  const f = fixedField('s4-2');
  assert.equal(hint(f, [f.start]), f.route[1]);
  assert.equal(hint(f, f.route), null);
});

test('the shell knows it: in GAMES, a loader, back to its menu, free 6-7, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'trekker'));
  assert.equal(typeof LOADERS.trekker, 'function');
  assert.equal(backAction({ screen: 'trekker' }), 'trekker-menu');
  assert.equal(backAction({ screen: 'trekker', overlay: 'card' }), 'trekker-menu');
  assert.equal(meta.isLocked({ tier: 's1' }, false), false);
  assert.equal(meta.isLocked({ tier: 's4' }, false), true);
  assert.ok(['test', true, false].includes(RELEASE.trekker));
  for (const f of ['trekker.js', 'rules.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/trekker/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  const fields = TIER_IDS.map((t) => fixedField(`${t}-1`));
  for (const svg of allArt(fields)) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
});

test('every string in the eight languages, the same placeholders', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('trekker.') || k === 'games.trekker');
  assert.ok(keys.length > 40);
  for (const l of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
});

test('a sliding finger: on to the next square, one back to the square before the end, never cut back further (only a tap)', () => {
  const f = { size: 4, start: 0, stops: [2, 11, 15], gates: [], things: {}, product: 'kaas', kid: 0, route: [0, 1, 2, 3, 7, 11, 15] };
  const p = [0, 1, 2, 3, 7];
  assert.deepEqual(dragStep(f, p, 11), { path: [...p, 11], why: 'ok' });
  assert.deepEqual(dragStep(f, p, 3), { path: [0, 1, 2, 3], why: 'back' });
  assert.deepEqual(dragStep(f, p, 1), { path: p, why: 'drag' }, 'a drag over an older square changes nothing');
  assert.deepEqual(move(f, p, 1).path, [0, 1], 'a tap on it goes back there');
  // a quick move passes every square in between; a corner cut takes the square the route can take
  assert.deepEqual(cellsOnMove(4, 0.5, 0.5, 3.5, 0.5), [0, 1, 2, 3]);
  assert.deepEqual(cellsOnMove(4, 0.5, 1.0, 3.5, 1.0), [], 'along the line between two rows: nothing (no flicker)');
  assert.deepEqual(viaCorner(f, [0], 5), [1, 5]);
  assert.deepEqual(viaCorner({ ...f, things: { 1: 'steen' } }, [0], 5), [4, 5]);
  assert.deepEqual(viaCorner(f, [0], 10), []);
});
