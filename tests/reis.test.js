// Verhaalreis (flag 'reis'; Mark in chat, 27 Dec 2026: "a game that progresses on each right answer. like a train or
// car. with an actual story."): the questions per age, an answer (the route never goes back), the stories, the stars,
// the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, STEPS, MAX_TRIES, COLOURS, SHAPES, COUNT_MAX, SUM_MAX, makeQuestions, startTrip, answer, questionOf, glowing, finished, isRight, starsFor, nearOptions, rng } from '../web/games/reis/rules.js';
import { STORIES, STORY_IDS, BEATS, lineKey, waitKey } from '../web/games/reis/stories.js';
import { meta } from '../web/games/reis/meta.js';
import { allArt, facing } from '../web/games/reis/art.js';
import { sameFace, phrase } from '../web/games/klok/time.js';
import { SHAPES as COLOUR_SHAPES } from '../web/games/kermis/colours.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import '../web/games/reis/strings.js';

const SEEDS = 300;

test('every trip: ten questions of its age, the kinds in turn, the answer among different choices', () => {
  assert.equal(STEPS, 10);
  for (const tier of TIER_IDS) {
    const t = TIERS[tier];
    for (let seed = 1; seed <= SEEDS; seed++) {
      const qs = makeQuestions({ tier, seed });
      assert.equal(qs.length, STEPS);
      qs.forEach((q, i) => {
        assert.ok(t.kinds.includes(q.kind), `${tier} ${seed}: ${q.kind}`);
        if (i) assert.notEqual(q.kind, qs[i - 1].kind, `${tier} ${seed}: the kinds take turns`);
        assert.equal(q.options.length, t.options, `${tier} ${seed} ${q.kind}: ${q.options}`);
        assert.equal(new Set(q.options).size, q.options.length, `${tier} ${seed}: choices differ ${q.options}`);
        assert.equal(q.options.filter((o) => isRight(q, o)).length, 1, `${tier} ${seed}: exactly one right choice ${JSON.stringify(q)}`);
      });
    }
  }
});

test('the questions per kind: counting 1-5, the four colours, the four shapes, sums to 20 never below 0, Tafels 1-10, Klok quarter hours', () => {
  const seen = { tel: new Set(), kleur: new Set(), vorm: new Set() };
  for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) for (const q of makeQuestions({ tier, seed })) {
    if (q.kind === 'tel') {
      assert.ok(q.n >= 1 && q.n <= COUNT_MAX && q.answer === q.n);
      for (const o of q.options) assert.ok(Number.isInteger(o) && o >= 1 && o <= COUNT_MAX + 1);
      seen.tel.add(q.n);
    } else if (q.kind === 'kleur') {
      assert.ok(COLOURS.includes(q.colour) && q.options.every((o) => COLOURS.includes(o)));
      assert.ok(q.options.every((o) => COLOUR_SHAPES[o]), 'every colour has its own shape (Kleurenkermis)');
      seen.kleur.add(q.colour);
    } else if (q.kind === 'vorm') {
      assert.ok(SHAPES.includes(q.shape) && q.options.every((o) => SHAPES.includes(o)));
      seen.vorm.add(q.shape);
    } else if (q.kind === 'plus') {
      assert.ok(q.a >= 1 && q.b >= 1 && q.a + q.b <= SUM_MAX && q.answer === q.a + q.b);
      for (const o of q.options) assert.ok(o >= 0 && o <= SUM_MAX);
    } else if (q.kind === 'min') {
      assert.ok(q.a <= SUM_MAX && q.b >= 1 && q.a - q.b >= 1 && q.answer === q.a - q.b);
      for (const o of q.options) assert.ok(o >= 0 && o <= SUM_MAX);
    } else if (q.kind === 'keer') {
      assert.ok(q.a >= 1 && q.a <= 10 && q.b >= 1 && q.b <= 10 && q.answer === q.a * q.b);
    } else if (q.kind === 'klok') {
      assert.equal(q.t % 15, 0, 'quarter hours');
      for (const o of q.options) assert.equal(o % 15, 0);
      // every choice reads differently in every language (the button's name is its words)
      for (const lang of LANGS) assert.equal(new Set(q.options.map((o) => phrase(o, lang))).size, q.options.length, `${lang}: ${q.options}`);
      assert.equal(q.options.filter((o) => sameFace(o, q.t)).length, 1);
    }
  }
  assert.deepEqual([...seen.tel].sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual([...seen.kleur].sort(), [...COLOURS].sort());
  assert.deepEqual([...seen.vorm].sort(), [...SHAPES].sort());
});

test('never the same counting, colour or shape answer twice in a row; no question twice in a trip where there are enough', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) {
    const qs = makeQuestions({ tier, seed });
    for (const kind of ['tel', 'kleur', 'vorm']) {
      const of = qs.filter((q) => q.kind === kind);
      for (let i = 1; i < of.length; i++) assert.notEqual(of[i].answer, of[i - 1].answer, `${tier} ${seed} ${kind}`);
    }
    if (tier !== 't1') {
      const keys = qs.map((q) => `${q.kind}:${q.a}:${q.b}:${q.t}`);
      assert.equal(new Set(keys).size, keys.length, `${tier} ${seed}: ${keys}`);
    }
  }
});

test('the same seed, the same trip (pure); another seed, other questions', () => {
  assert.deepEqual(makeQuestions({ tier: 't2', seed: 7 }), makeQuestions({ tier: 't2', seed: 7 }));
  assert.notDeepEqual(makeQuestions({ tier: 't2', seed: 7 }), makeQuestions({ tier: 't2', seed: 8 }));
});

test('an answer: right is one step on, wrong only greys that choice (never back, counted once), the glow after MAX_TRIES', () => {
  let trip = startTrip({ story: 'trein', tier: 't3', seed: 5 });
  assert.equal(trip.pos, 0);
  const q = questionOf(trip);
  const wrong = q.options.filter((o) => !isRight(q, o));
  let r = answer(trip, wrong[0]);
  assert.equal(r.result, 'again');
  assert.equal(r.trip.pos, 0, 'a wrong answer never moves');
  assert.equal(r.trip.mistakes, 1);
  assert.deepEqual(r.trip.tried, [wrong[0]]);
  assert.equal(glowing(r.trip), false);
  const again = answer(r.trip, wrong[0]);
  assert.equal(again.result, 'same', 'a greyed choice again counts nothing');
  assert.equal(again.trip.mistakes, 1);
  r = answer(r.trip, wrong[1]);
  assert.equal(MAX_TRIES, 2);
  assert.equal(glowing(r.trip), true, 'after two wrong tries the right answer glows');
  assert.equal(r.trip.pos, 0);
  assert.equal(answer(r.trip, 999).result, 'same', 'not a choice: nothing');
  r = answer(r.trip, q.answer);
  assert.equal(r.result, 'right');
  assert.equal(r.trip.pos, 1);
  assert.deepEqual(r.trip.tried, []);
  assert.equal(r.trip.mistakes, 2, 'mistakes stay (for the stars)');
  trip = r.trip;
  while (!finished(trip)) trip = answer(trip, questionOf(trip).answer).trip;
  assert.equal(trip.pos, STEPS);
  assert.equal(questionOf(trip), null);
  assert.equal(answer(trip, 1).result, 'same', 'after the end nothing changes');
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('nearOptions: the answer, numbers one or two off, inside the range, all different', () => {
  const rand = rng(3);
  for (let a = 0; a <= 20; a++) {
    const o = nearOptions(a, 3, rand, 0, 20);
    assert.ok(o.includes(a) && new Set(o).size === 3 && o.every((x) => x >= 0 && x <= 20));
  }
});

test('the stories: ten steps on the map, a beat at 2, 4, 6 and 8, the end at 10, the giant only on the beanstalk near the castle', () => {
  assert.deepEqual(STORY_IDS, ['trein', 'auto', 'bonen']);
  assert.deepEqual(BEATS, [2, 4, 6, 8]);
  for (const s of STORY_IDS) {
    const pts = STORIES[s].points;
    assert.equal(pts.length, STEPS + 1);
    for (const [x, y] of pts) assert.ok(x >= 20 && x <= 340 && y >= 20 && y <= 340, `${s}: ${x},${y} inside the map`);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      assert.ok(d >= 30, `${s}: stones ${i - 1} and ${i} apart (${d})`);
    }
    for (const p of BEATS) assert.equal(lineKey(s, p), `reis.${s}.beat${p}`);
    assert.equal(lineKey(s, STEPS), `reis.${s}.end`);
    for (let p = 0; p <= STEPS; p++) assert.ok([1, -1].includes(facing(s, p)));
  }
  assert.equal(waitKey('trein', 9), 'reis.trein.wait');
  assert.equal(waitKey('bonen', 3), 'reis.bonen.wait');
  assert.equal(waitKey('bonen', 8), 'reis.bonen.snore');
  assert.equal(lineKey('bonen', 9), 'reis.bonen.tiptoe');
});

test('the shell knows it: in GAMES, a loader, back to its menu, the train free, behind its release flag', () => {
  assert.ok(GAMES.some((g) => g.id === 'reis'));
  assert.equal(typeof LOADERS.reis, 'function');
  assert.equal(backAction({ screen: 'reis' }), 'reis-menu');
  assert.equal(backAction({ screen: 'reis', overlay: 'card' }), 'reis-menu');
  assert.equal(meta.isLocked({ story: 'trein' }, false), false);
  assert.equal(meta.isLocked({ story: 'auto' }, false), true);
  assert.equal(meta.isLocked({ story: 'bonen' }, false), true);
  assert.equal(meta.isLocked({ story: 'bonen' }, true), false);
  assert.ok(['test', true, false].includes(RELEASE.reis));
  for (const f of ['reis.js', 'rules.js', 'stories.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/reis/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  const art = allArt();
  assert.ok(art.length > 40);
  for (const svg of art) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
});

test('every string in the eight languages, the same placeholders, no he or she for a friend', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('reis.') || k === 'games.reis');
  assert.ok(keys.length > 70);
  for (const l of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
  // the stories have every line the game asks for
  for (const s of STORY_IDS) for (const k of ['title', 'blurb', 'start', 'step', 'beat2', 'beat4', 'beat6', 'beat8', 'end', 'wait']) assert.ok(T.nl[`reis.${s}.${k}`], `${s}.${k}`);
  for (const k of ['tiptoe', 'snore']) assert.ok(T.nl[`reis.bonen.${k}`]);
  // never "zijn"/"haar"/"hij"/"zij" (or he/she/his/her) for a friend (AGENTS.md); never "fout" or "wrong"
  for (const k of keys) {
    assert.ok(!/\b(zijn|haar|hij|zij|fout)\b/i.test(T.nl[k]), `nl ${k}: ${T.nl[k]}`);
    assert.ok(!/\b(he|she|his|her|wrong)\b/i.test(T.en[k]), `en ${k}: ${T.en[k]}`);
    assert.ok(!/\b(falsch)\b/i.test(T.de[k]), `de ${k}: ${T.de[k]}`);
  }
});
