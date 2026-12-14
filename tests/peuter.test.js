// Peuterregel (#366, release flag 'peuterregel', js/peuter.js): in a 3-5 question at most one choice does not fit.
// Kralenketting 3-5: two beads, the right one and another (not on the string when it had one); Keukentje 3-5 "Wat hoort
// erbij?": the dish's own things and one more. With the flag off every round exactly as before; 6-7 and 8-10
// never change; every trimmed question still has its answers among the choices (it can be finished).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE } from '../web/js/release.js';
import { PEUTERREGEL, PEUTER_WRONG, peuterOptions, draw } from '../web/js/peuter.js';
import * as kralen from '../web/games/kralen/rules.js';
import * as keuken from '../web/games/keuken/rules.js';

const read = (path) => readFileSync(new URL(`../web/${path}`, import.meta.url), 'utf8');
const SEEDS = 200;

test("the flag: 'test' (on the acceptance site), true or false after Mark's word", () => {
  assert.equal(PEUTERREGEL, 'peuterregel');
  assert.ok([true, false, 'test'].includes(RELEASE.peuterregel));
  assert.equal(PEUTER_WRONG, 1);
});

test('peuterOptions: every right one, one that does not fit (a preferred one when there is), in the order they were', () => {
  const opts = ['a', 'B', 'c', 'D', 'e'];
  const right = (o) => o === o.toUpperCase();
  const seen = new Set();
  for (let s = 0; s < SEEDS; s++) {
    const out = peuterOptions(opts, right, `t:${s}`);
    assert.equal(out.length, 3);
    assert.deepEqual(out.filter(right), ['B', 'D']);
    assert.deepEqual(out, opts.filter((o) => out.includes(o)), 'the order stays');
    seen.add(out.find((o) => !right(o)));
    assert.equal(peuterOptions(opts, right, `t:${s}`, { prefer: (o) => o === 'e' }).find((o) => !right(o)), 'e');
  }
  assert.deepEqual([...seen].sort(), ['a', 'c', 'e'], 'each wrong one can stay');
  assert.deepEqual(peuterOptions(['A', 'b'], right, 'x'), ['A', 'b'], 'already two: unchanged');
  for (let s = 0; s < 1000; s++) assert.ok(draw(s) >= 0 && draw(s) < 1);
});

test('Kralenketting: the flag off is exactly as before; 3-5 with it on: two beads, one right, the other not on the string when it had one', () => {
  for (const tier of kralen.TIER_IDS) {
    for (let s = 0; s < SEEDS; s++) {
      const seed = kralen.hashSeed(`peuter:${tier}:${s}`);
      const off = kralen.makeRound({ tier, seed });
      assert.deepEqual(kralen.makeRound({ tier, seed, peuter: false }), off);
      const on = kralen.makeRound({ tier, seed, peuter: true });
      if (kralen.TIERS[tier].age !== '3-5') {
        assert.deepEqual(on, off, `${tier} never changes`);
        continue;
      }
      on.forEach((q, i) => {
        const was = off[i];
        assert.deepEqual({ ...q, options: null }, { ...was, options: null }, 'the same question');
        assert.equal(q.options.length, 2, `${tier} ${s}/${i}: two beads`);
        assert.equal(q.options.filter((b) => kralen.judge(q, b) === 'right').length, 1, 'exactly one right bead: it can be finished');
        const other = q.options.find((b) => kralen.judge(q, b) !== 'right');
        assert.ok(was.options.some((b) => kralen.sameBead(b, other)), 'one of the beads it had');
        if (was.options.some((b) => !q.seq.some((x) => kralen.sameBead(x, b)))) assert.ok(!q.seq.some((x) => kralen.sameBead(x, other)), `${s}/${i}: plainly not on the string`);
      });
    }
  }
});

test('Keukentje: the flag off is exactly as before; 3-5 with it on: the dish\'s own things and one more, from another dish', () => {
  for (const tier of keuken.TIER_IDS) {
    const rounds = [0, ...Array.from({ length: keuken.ROUNDS_PER_TIER }, (_, k) => k + 1)];
    for (const round of rounds) {
      for (let s = 0; s < (round ? 1 : SEEDS); s++) {
        const seed = round ? keuken.hashSeed(`keuken:${tier}-${round}`) : keuken.hashSeed(`peuter:${tier}:${s}`);
        const off = keuken.makeRound({ tier, seed, round });
        assert.deepEqual(keuken.makeRound({ tier, seed, round, peuter: false }), off);
        const on = keuken.makeRound({ tier, seed, round, peuter: true });
        if (keuken.TIERS[tier].age !== '3-5') {
          assert.deepEqual(on, off, `${tier} never changes`);
          continue;
        }
        on.forEach((q, i) => {
          const was = off[i];
          assert.equal(q.kind, 'fill');
          assert.deepEqual(q.need, was.need);
          assert.equal(q.options.length, q.need.length + 1, `${seed}/${i}`);
          for (const id of keuken.answersOf(q)) assert.ok(q.options.includes(id), 'every answer among the choices: it can be finished');
          const other = q.options.filter((id) => !q.need.includes(id));
          assert.equal(other.length, 1);
          assert.ok(was.options.includes(other[0]), 'one of the things it had');
          assert.ok(!keuken.inDish(q.dish).has(other[0]), 'never something that is in the dish');
          // played through: the right ones go in, the other one is a try
          let st = keuken.startState();
          for (const id of q.need) {
            const r = keuken.tapOption(q, st, id);
            assert.equal(r.ok, true);
            st = r.st;
          }
          assert.equal(keuken.stillToTap(q, st).length, 0);
          assert.equal(keuken.tapOption(q, keuken.startState(), other[0]).ok, false);
        });
      }
    }
  }
});

test('the screens pass the flag to the rounds', () => {
  for (const [file, call] of [['games/kralen/kralen.js', 'makeRound({ tier, seed, peuter: isOn(PEUTERREGEL) })'], ['games/keuken/keuken.js', 'makeRound({ tier, seed, round, peuter: isOn(PEUTERREGEL) })']]) {
    const src = read(file);
    assert.ok(src.includes(call), file);
    assert.ok(src.includes("import { PEUTERREGEL } from '../../js/peuter.js';"), file);
  }
});

test('peuterOptions: with more wrong ones wanted than preferred, the rest tops them up', () => {
  const out = peuterOptions(['A', 'b', 'c', 'd'], (o) => o === 'A', 'top', { prefer: (o) => o === 'b', wrong: 2 });
  assert.equal(out.length, 3);
  assert.ok(out.includes('A') && out.includes('b'));
});
