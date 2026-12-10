// Completability (AGENTS.md, Hard rules): every Gevoelens round can be finished, with the release flag
// gevoelens-ok off and on. Every question of every menu round and of 300 seeded rounds per tier is played to its end through the game's own
// rule (choose): first a tap on every option that does not fit (never counted; then what fits glows), then the options that fit, in the order the question wants (a face, two feelings at
// once, the thermometer from a little to a lot); a help question ends with whichever helper is picked.
// With the flag on, a child who always picks oké finishes every 3-5 round too (oké is always good, Mark 9 Dec 2026).
// With gevoelens-meer, every other face that fits a story and is on screen ends its question too (Mark 10 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUNDS_PER_TIER, ROUND_LEN, MAX_TRIES, OK, fixedRound, makeRound, startQuestion, choose, expected, accepted, alsoFits } from '../web/games/gevoelens/rules.js';

function playQuestion(q, where, pickLast = false) {
  let st = startQuestion();
  let taps = 0;
  while (!st.done) {
    assert.ok(taps++ < 40, `${where}: ends`);
    const want = expected(q, st);
    assert.ok(want.length >= 1, `${where}: something fits`);
    for (const w of want) assert.ok(q.options.includes(w) && !st.picked.includes(w), `${where}: ${w} is on screen and open`);
    // a child who first taps everything else: each one only asks to look again (oké, always good, ends it)
    const ends = accepted(q, st);
    const rest = q.options.filter((x) => !ends.includes(x) && !st.picked.includes(x) && !st.tried.includes(x));
    for (const o of rest) {
      const r = choose(q, st, o);
      assert.ok(!r.fits && !r.done, `${where}: ${o} does not end the question`);
      st = r.st;
      assert.deepEqual(expected(q, st), want, `${where}: what fits stays the same`);
    }
    // once only what fits is left it glows; a face that fits for some children too (gevoelens-meer) still
    // counts as left, so then only after MAX_TRIES
    const alsoLeft = q.options.some((o) => alsoFits(q, o) && !st.picked.includes(o));
    if (rest.length) assert.equal(st.help, !alsoLeft || st.tries >= MAX_TRIES, `${where}: the glow after ${st.tries} tries`);
    const r = choose(q, st, pickLast ? want[want.length - 1] : want[0]);
    assert.ok(r.fits, `${where}: ${want[0]} fits`);
    st = r.st;
  }
  return true;
}

/** A child who always picks oké where it is a face (Mark, 9 Dec 2026: oké is always good): each question
 *  ends with that one tap, after or without a face that did not fit first. */
function playOk(q, where) {
  if (!q.options.includes(OK)) return playQuestion(q, where);
  const r = choose(q, startQuestion(), OK);
  assert.ok(r.fits && r.done, `${where}: oké ends it`);
  // a face that does not fit first (with gevoelens-meer a face that fits too would end it already)
  const other = q.options.find((x) => !accepted(q, startQuestion()).includes(x));
  if (!other) return true;
  const late = choose(q, choose(q, startQuestion(), other).st, OK);
  assert.ok(late.fits && late.done, `${where}: oké after ${other} ends it`);
  return true;
}

function playRound(qs, where) {
  assert.equal(qs.length, ROUND_LEN);
  qs.forEach((q, i) => {
    playQuestion(q, `${where} q${i} ${q.kind}`);
    playQuestion(q, `${where} q${i} ${q.kind} (other order)`, true);
    playOk(q, `${where} q${i} ${q.kind} (always oké)`);
  });
  return true;
}

/** With gevoelens-meer: every other face that fits and is on screen ends the question too, straight away
 *  and after a face that did not fit. */
function playAlso(q, where) {
  for (const f of (q.also || []).filter((x) => q.options.includes(x) && x !== q.right)) {
    const r = choose(q, startQuestion(), f);
    assert.ok(r.fits && r.done, `${where}: ${f} ends it`);
    const other = q.options.find((x) => !accepted(q, startQuestion()).includes(x));
    if (other) {
      const late = choose(q, choose(q, startQuestion(), other).st, f);
      assert.ok(late.fits && late.done, `${where}: ${f} after ${other} ends it`);
    }
  }
  return true;
}

for (const meer of [false, true]) {
  for (const ok of [false, true]) {
    // ok: the release flag gevoelens-ok (oké as a fourth face in 3-5, and one oké story a round);
    // meer: gevoelens-meer (the other faces that fit a story are accepted too)
    const flag = `${ok ? ' with oké' : ''}${meer ? ' with meer' : ''}`;
    const play = (qs, where) => playRound(qs, where) && qs.every((q, i) => playAlso(q, `${where} q${i}`));
    for (const tier of TIER_IDS) {
      test(`${tier}${flag}: every menu round and 300 seeded rounds can be finished`, () => {
        for (let n = 1; n <= ROUNDS_PER_TIER; n++) assert.ok(play(fixedRound(`${tier}-${n}`, ok, meer), `${tier}-${n}${flag}`));
        for (let seed = 1; seed <= 300; seed++) assert.ok(play(makeRound({ tier, seed: seed * 104729, ok, meer }), `${tier} seed ${seed}${flag}`));
      });
    }
  }
}
