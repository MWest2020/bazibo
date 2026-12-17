// Klok kijken: every question of every round can be finished (AGENTS.md, Hard rules: completability).
// Every fixed round (all kinds, all tiers, both languages) and the random generator over 200 seeds per
// kind and tier, played with the game's own rules (time.js):
//   - a question with options has exactly one right option, it is the asked time, and no two options
//     are written the same (so the child can tell the right one from the rest);
//   - a question that is set (Zet de klok, the digital set kinds, Wekker zetten) can be set from its
//     start to the target with only the buttons the screen offers: a search over the clock's states
//     with the round's own nudge / stepper functions and step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../web/games/klok/time.js';

const SEEDS = 200;

/** The states reachable from `start` with `moves` (functions of a time), until `done` holds. */
function reachable(start, moves, done, limit = 1440) {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const x = queue.shift();
    if (done(x)) return true;
    for (const m of moves) {
      const y = m(x);
      if (!seen.has(y) && seen.size < limit + 1) {
        seen.add(y);
        queue.push(y);
      }
    }
  }
  return false;
}

/** Can this question be finished? Returns a reason when it cannot, else null. */
function unfinishable(mode, tier, round, q, lang = 'nl') {
  if (mode === 'set') {
    // the + and − of the short hand (an hour) and, below whole hours, of the long hand (the step)
    const step = Math.min(T.TIERS[tier].step, 60);
    const moves = [60, -60, ...(step < 60 ? [step, -step] : [])].map((d) => (x) => T.nudge(x, d));
    return reachable(q.start, moves, (x) => T.sameFace(x, q.target)) ? null : 'the target cannot be set with + and −';
  }
  if (mode === 'alarm') {
    const { h24 } = T.ALARM_TIERS[tier];
    const step = T.alarmStep(tier, round);
    const moves = [['hour', 1], ['hour', -1], ...(step < 60 ? [['minute', 1], ['minute', -1]] : [])].map(([p, d]) => (x) => T.stepAlarm(x, p, d, step, h24));
    return reachable(q.start, moves, (x) => T.alarmRight(x, q.target, h24)) ? null : 'the alarm cannot be set with the arrows';
  }
  if (mode === 'dig' && T.DIG_SET_KINDS.includes(q.kind)) {
    const step = T.digStep(tier, round);
    const moves = [['hour', 1], ['hour', -1], ['minute', 1], ['minute', -1]].map(([p, d]) => (x) => T.stepDigit(x, p, d, step));
    return reachable(q.start, moves, (x) => T.sameFace(x, q.target)) ? null : 'the digital clock cannot be set with + and −';
  }
  const right = q.options.filter((o) => o.correct);
  if (right.length !== 1) return `${right.length} right options`;
  const whole = mode === 'dig' ? T.digIs24(q.kind) : mode === 'read' && T.TIERS[tier].digital24;
  const same = whole || mode === 'day' ? (a, b) => ((a % 1440) + 1440) % 1440 === ((b % 1440) + 1440) % 1440 : T.sameFace;
  if (!same(right[0].t, q.target)) return 'the right option is not the asked time';
  if (q.options.some((o) => !o.correct && same(o.t, q.target))) return 'a wrong option shows the asked time too';
  if (q.options[0].text !== undefined && new Set(q.options.map((o) => o.text)).size !== q.options.length) return 'two options are written the same';
  if (mode === 'read' && new Set(q.options.map((o) => T.label(o.t, tier, lang))).size !== q.options.length) return 'two options read the same';
  if (q.kind === 'later' && q.options.some((o) => !o.correct && ((o.t % 1440) + 1440) % 1440 >= ((right[0].t % 1440) + 1440) % 1440)) return 'the right option is not the later time';
  return null;
}

function check(mode, tier, round, seed, lang, where, dayParts = false) {
  const qs = T.makeRound({ mode, tier, seed, lang, round, dayParts });
  const len = dayParts && mode === 'day' ? (round ? T.DAY_PART_LEN : T.DAY_RANDOM_LEN) : T.ROUND_LEN;
  assert.equal(qs.length, len, where);
  qs.forEach((q, i) => {
    const why = unfinishable(mode, tier, round, q, lang);
    assert.equal(why, null, `${where} q${i + 1}: ${why}`);
  });
}

test('every fixed round of every kind and tier can be finished, in Dutch and English', () => {
  let n = 0;
  for (const id of T.roundIds()) {
    const { mode, tier, round } = T.parseRoundId(id);
    for (const lang of ['nl', 'en', 'de']) {
      check(mode, tier, round, T.hashSeed(`klok:${id}`), lang, `${id} ${lang}`);
      n++;
    }
  }
  assert.equal(n, T.roundIds().length * 3);
  assert.ok(T.roundIds().some((id) => id.startsWith('alarm-')), 'Wekker zetten is among the rounds');
});

test(`random practice: ${SEEDS} seeds per kind and tier can be finished`, () => {
  for (const mode of T.MODES) {
    for (const tier of T.tiersOf(mode)) {
      for (let s = 0; s < SEEDS; s++) {
        const lang = ['nl', 'en', 'de'][s % 3];
        check(mode, tier, 0, T.hashSeed(`klok-random:${mode}:${tier}:${s}`), lang, `random ${mode}-${tier} seed ${s} ${lang}`);
      }
    }
  }
});

test("Dagritme in three parts ('klok-kunst'): every fixed round and the random generator can be finished", () => {
  for (let r = 1; r <= T.ROUNDS_PER_TIER; r++) for (const lang of ['nl', 'en', 'de']) check('day', 't1', r, T.hashSeed(`klok:day-t1-${r}`), lang, `day-t1-${r} parts ${lang}`, true);
  for (let s = 0; s < SEEDS; s++) {
    check('day', 't1', 0, T.hashSeed(`klok-random:day:t1:${s}`), 'nl', `random day parts seed ${s}`, true);
    for (let r = 1; r <= T.ROUNDS_PER_TIER; r++) check('day', 't1', r, s, 'nl', `day round ${r} parts seed ${s}`, true);
  }
});

test('the solver itself: a target the buttons cannot reach is caught', () => {
  // whole-hour buttons cannot reach 7:30
  assert.notEqual(unfinishable('set', 't1', 1, { target: 7 * 60 + 30, start: 3 * 60 }), null);
  assert.equal(unfinishable('set', 't1', 1, { target: 7 * 60, start: 3 * 60 }), null);
  // alarm tier 1 round 1 has no minute buttons: 7:30 cannot be set
  assert.notEqual(unfinishable('alarm', 't1', 1, { target: 7 * 60 + 30, start: 3 * 60 }), null);
  assert.equal(unfinishable('alarm', 't3', 2, { target: 15 * 60 + 15, start: 4 * 60 + 40 }), null);
  // a question with two right options, or none
  assert.notEqual(unfinishable('read', 't1', 1, { target: 60, options: [{ t: 60, correct: true }, { t: 120, correct: true }] }), null);
  assert.notEqual(unfinishable('read', 't1', 1, { target: 60, options: [{ t: 60, correct: false }, { t: 120, correct: false }] }), null);
});
