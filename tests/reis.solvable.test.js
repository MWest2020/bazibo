// Verhaalreis: every trip of every story and age can be finished under the game's own rules (AGENTS.md:
// completability), and a wrong answer never sets the child back. Three children play every story and age over many
// seeds: one who always answers right, one who first taps every wrong choice (the right one glows after MAX_TRIES and
// is then tapped), and a random child; each reaches the end in at most STEPS right answers, and the position never
// goes down after any answer. `SOLVABLE_SEEDS` for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, STEPS, MAX_TRIES, startTrip, answer, questionOf, glowing, finished, isRight, rng } from '../web/games/reis/rules.js';
import { STORIES, STORY_IDS, giantGap } from '../web/games/reis/stories.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 300;

/** Plays a trip with `pick(question, trip)`; checks the position after every answer. Returns the trip at the end. */
function play(story, tier, seed, pick) {
  let trip = startTrip({ story, tier, seed, steps: STORIES[story].steps || null }); // a fairy tale asks its own questions
  for (let taps = 0; !finished(trip); taps++) {
    assert.ok(taps < STEPS * 10, `${story} ${tier} ${seed}: no end`);
    const q = questionOf(trip);
    const before = trip.pos;
    const r = answer(trip, pick(q, trip));
    assert.ok(r.trip.pos >= before, `${story} ${tier} ${seed}: back from ${before} to ${r.trip.pos}`);
    assert.ok(r.trip.pos <= before + 1, 'at most one step on');
    if (r.result === 'right') assert.equal(r.trip.pos, before + 1);
    else assert.equal(r.trip.pos, before, 'a wrong answer never moves');
    if (story === 'terug') assert.ok(giantGap(r.trip.pos) >= giantGap(before), 'the giant never gets closer');
    trip = r.trip;
  }
  assert.equal(trip.pos, STEPS);
  return trip;
}

test('a child who always answers right finishes every trip with three stars', () => {
  for (const story of STORY_IDS) for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) {
    assert.equal(play(story, tier, seed, (q) => q.answer).mistakes, 0);
  }
});

test('a child who taps every wrong choice first still finishes: the right one glows after MAX_TRIES, never a dead end', () => {
  for (const story of STORY_IDS) for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) {
    const end = play(story, tier, seed, (q, trip) => {
      const wrong = q.options.filter((o) => !isRight(q, o) && !trip.tried.includes(o));
      if (trip.tried.length >= MAX_TRIES) assert.ok(glowing(trip) && q.options.includes(q.answer) && !trip.tried.includes(q.answer), 'the right answer glows, a choice still open');
      return wrong.length ? wrong[0] : q.answer;
    });
    assert.ok(end.mistakes >= STEPS, `${story} ${tier} ${seed}`);
  }
});

test('a random child (any choice, also a greyed one) always gets there, never set back', () => {
  for (const story of STORY_IDS) for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) {
    const rand = rng(seed * 31 + tier.length);
    play(story, tier, seed, (q) => q.options[Math.floor(rand() * q.options.length)]);
  }
});
