// Trekkerroute (flag 'trekker'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the generator, a move, the
// dead-end check, a hint, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, fixedField, generate, move, done, stillOpen, solve, hint, starsFor, neighbours, adjacent, dragStep, cellsOnMove, viaCorner } from '../web/games/trekker/rules.js';
import { meta } from '../web/games/trekker/meta.js';
import { allArt } from '../web/games/trekker/art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/trekker/strings.js';

test('every field: its size, its gates on its route, the things beside it, start and barn apart', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const f = fixedField(`${tier}-${r}`);
    const t = TIERS[tier];
    assert.equal(f.size, t.size);
    assert.equal(f.gates.length, t.gates);
    assert.equal(new Set(f.gates).size, t.gates);
    assert.equal(Object.keys(f.things).length, t.things);
    assert.notEqual(f.start, f.barn);
    for (const g of f.gates) assert.ok(f.route.includes(g) && g !== f.start && g !== f.barn);
    for (const c of Object.keys(f.things)) assert.ok(!f.route.includes(Number(c)), 'nothing in the way on the route it was made from');
    f.route.forEach((c, k) => k && assert.ok(adjacent(f.size, f.route[k - 1], c)));
    assert.equal(new Set(f.route).size, f.route.length, 'the route never crosses itself');
    assert.deepEqual(fixedField(`${tier}-${r}`), f);
  }
});

test('a move: one square on, back over the route, never through a thing, never far, the barn only after every gate', () => {
  const f = { size: 3, start: 6, barn: 2, gates: [4], things: { 0: 'boom' }, route: [6, 7, 4, 1, 2] };
  let p = [6];
  assert.equal(move(f, p, 1).why, 'far');
  assert.equal(move(f, p, 0).why, 'thing', 'a thing says so, wherever it is');
  assert.equal(move(f, p, 8).why, 'far');
  assert.equal(move(f, [6, 3], 0).why, 'thing');
  p = move(f, p, 7).path;
  p = move(f, p, 8).path;
  p = move(f, p, 5).path;
  assert.equal(move(f, p, 2).why, 'gates', 'not into the barn before the gate');
  assert.deepEqual(move(f, p, 7), { path: [6, 7], why: 'back' });
  p = [6, 7, 4, 1];
  p = move(f, p, 2).path;
  assert.equal(done(f, p), true);
  assert.equal(move(f, p, 5).why, 'far', 'nothing past the barn');
});

test('stillOpen never says no where a route can still be finished; solve and hint agree', () => {
  for (const tier of ['t1', 't2']) for (let seed = 1; seed <= 40; seed++) {
    const f = generate(TIERS[tier], seed);
    // walk a random route and compare the quick check with the full search
    let p = [f.start];
    for (let k = 0; k < 8; k++) {
      const end = p[p.length - 1];
      const opts = neighbours(f.size, end).filter((c) => move(f, p, c).why === 'ok');
      if (!opts.length) break;
      p = move(f, p, opts[(seed + k) % opts.length]).path;
      if (done(f, p)) break;
      const full = solve(f, p);
      if (full) assert.equal(stillOpen(f, p), true, `${tier} ${seed}`);
      const h = hint(f, p);
      if (!full) assert.equal(h, 'back');
      else assert.ok(move(f, p, h).why === 'ok' && solve(f, [...p, h]), `${tier} ${seed}: the hint is a step a way goes on from`);
    }
  }
  assert.deepEqual([0, 1, 2, 5].map(starsFor), [3, 2, 1, 1]);
  // at the start the hint is the field's own route at once; a finished route has none
  const f = fixedField('t4-2');
  assert.equal(hint(f, [f.start]), f.route[1]);
  assert.equal(hint(f, f.route), null);
});

test('the shell knows it: in GAMES, a loader, back to its menu, free 6-7, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'trekker'));
  assert.equal(typeof LOADERS.trekker, 'function');
  assert.equal(backAction({ screen: 'trekker' }), 'trekker-menu');
  assert.equal(backAction({ screen: 'trekker', overlay: 'card' }), 'trekker-menu');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't4' }, false), true);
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
  const f = { size: 4, start: 0, barn: 15, gates: [], things: {}, route: [0, 1, 2, 3, 7, 11, 15] };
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
