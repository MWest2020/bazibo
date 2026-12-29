// Verhaalreis (flag 'reis'; Mark in chat, 27 Dec 2026: "a game that progresses on each right answer. like a train or
// car. with an actual story."): the questions per age, an answer (the route never goes back), the stories, the stars,
// the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS, TIER_IDS, STEPS, MAX_TRIES, COLOURS, SHAPES, COUNT_MAX, SUM_MAX, makeQuestions, startTrip, answer, questionOf, glowing, finished, isRight, starsFor, nearOptions, rng } from '../web/games/reis/rules.js';
import { STORIES, STORY_IDS, TALES, BEATS, GIANT_GAP, lineKey, waitKey, startKey, giantPoint, giantGap, wayDown } from '../web/games/reis/stories.js';
import { fromTemplate, SIZES } from '../web/games/reis/rules.js';
import { meta } from '../web/games/reis/meta.js';
import { allArt, facing, tenFrameSvg } from '../web/games/reis/art.js';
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
      assert.ok(q.a >= 2 && q.b >= 2 && q.a + q.b <= SUM_MAX && q.answer === q.a + q.b, 'never a trivial + 1');
      for (const o of q.options) assert.ok(o >= 0 && o <= SUM_MAX);
    } else if (q.kind === 'min') {
      assert.ok(q.a <= SUM_MAX && q.b >= 2 && q.a - q.b >= 2 && q.answer === q.a - q.b, 'never a trivial − 1');
      for (const o of q.options) assert.ok(o >= 0 && o <= SUM_MAX);
    } else if (q.kind === 'gat') {
      assert.ok(q.c <= SUM_MAX && q.a >= 2 && q.answer === q.c - q.a && q.answer >= 2, `a missing addend ${JSON.stringify(q)}`);
      for (const o of q.options) assert.ok(o >= 0 && o <= SUM_MAX);
    } else if (q.kind === 'tien') {
      assert.ok(q.c === 10 && q.a >= 2 && q.a <= 8 && q.answer === 10 - q.a, 'a bond to ten, never 1 or 9');
      for (const o of q.options) assert.ok(o >= 0 && o <= 10);
      for (const o of q.options) assert.ok(o >= 0 && o <= SUM_MAX);
    } else if (q.kind === 'keer') {
      assert.ok(q.a >= 2 && q.a <= 10 && q.b >= 2 && q.b <= 10 && q.answer === q.a * q.b, 'never a trivial × 1');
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
      const keys = qs.map((q) => `${q.kind}:${q.a}:${q.b}:${q.c}:${q.t}`);
      assert.equal(new Set(keys).size, keys.length, `${tier} ${seed}: ${keys}`);
    }
  }
});

test('the same seed, the same trip (pure); another seed, other questions', () => {
  assert.deepEqual(makeQuestions({ tier: 't2', seed: 7 }), makeQuestions({ tier: 't2', seed: 7 }));
  assert.notDeepEqual(makeQuestions({ tier: 't2', seed: 7 }), makeQuestions({ tier: 't2', seed: 8 }));
});

test('an answer: right is one step on, wrong only greys that choice (never back, counted once), the glow after MAX_TRIES', () => {
  let trip = startTrip({ story: 'trein', tier: 't3', seed: 5 }); // the old generator (the parked train)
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
  assert.deepEqual(STORY_IDS, ['geitjes', 'bonen', 'terug', 'trein', 'auto']);
  assert.deepEqual(TALES, ['geitjes', 'bonen']);
  assert.equal(STORIES.trein.flag, 'reis-reizen');
  assert.equal(STORIES.auto.flag, 'reis-reizen');
  assert.equal(STORIES.terug.flag, 'reis-terug');
  assert.deepEqual(BEATS, [2, 4, 6, 8]);
  for (const s of STORY_IDS) {
    const pts = STORIES[s].points;
    assert.equal(pts.length, STEPS + 1);
    for (const [x, y] of pts) assert.ok(x >= 20 && x <= 340 && y >= 20 && y <= 340, `${s}: ${x},${y} inside the map`);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      assert.ok(d >= 30, `${s}: stones ${i - 1} and ${i} apart (${d})`);
    }
    if (!TALES.includes(s)) for (const p of BEATS) assert.equal(lineKey(s, p), `reis.${s}.beat${p}`);
    assert.equal(lineKey(s, STEPS), `reis.${s}.end`);
    for (let p = 0; p <= STEPS; p++) assert.ok([1, -1].includes(facing(s, p)));
  }
  assert.equal(waitKey('trein', 9), 'reis.trein.wait');
  assert.equal(waitKey('bonen', 3), 'reis.bonen.wait');
  assert.equal(waitKey('bonen', 7), 'reis.bonen.wait', 'the giant is met at stone 8');
  assert.equal(waitKey('bonen', 8), 'reis.bonen.snore');
  for (const s of STORY_IDS.filter((x) => !TALES.includes(x))) for (const p of [1, 3, 5, 7, 9]) assert.equal(lineKey(s, p), `reis.${s}.step${p}`, 'a line of its own for every stone');
  for (const s of TALES) {
    assert.equal(startKey(s), `reis.${s}.line1`);
    for (let p = 0; p < STEPS; p++) assert.equal(lineKey(s, p), `reis.${s}.line${p + 1}`, 'a fairy tale: what happens next, then its question');
  }
  assert.equal(waitKey('terug', 8), 'reis.terug.wait', 'on the way down Punt catches breath');
});

test('the way down: the giant stays GIANT_GAP stones behind Punt after every answer, never closer; on the clouds before the stalk', () => {
  assert.equal(GIANT_GAP, 3);
  for (let pos = 0; pos <= STEPS; pos++) {
    assert.equal(giantGap(pos), pos >= STEPS ? STEPS + GIANT_GAP : GIANT_GAP, 'at the end the giant is back at the castle');
    const [gx, gy] = giantPoint(pos);
    const [px, py] = STORIES.terug.points[pos];
    assert.ok(gy <= py, `step ${pos}: the giant is above Punt (${gy} <= ${py})`);
    assert.ok(Math.hypot(gx - px, gy - py) >= 60, `step ${pos}: the giant is never close to Punt on screen`);
    assert.deepEqual(giantPoint(pos), pos >= STEPS ? STORIES.terug.giantPoints[0] : wayDown()[pos], `step ${pos}: GIANT_GAP behind on the way down`);
    assert.deepEqual(STORIES.terug.points[pos], wayDown()[pos + GIANT_GAP], 'Punt is GIANT_GAP ahead');
  }
  assert.deepEqual(giantPoint(0), STORIES.terug.giantPoints[0], 'at the start the giant is at the castle');
  // after any answer, right or wrong, the gap is what it was or more (a trip played by a random child)
  let trip = startTrip({ story: 'terug', tier: 't2', seed: 11 });
  const rand = rng(5);
  while (!finished(trip)) {
    const before = giantGap(trip.pos);
    const q = questionOf(trip);
    trip = answer(trip, q.options[Math.floor(rand() * q.options.length)]).trip;
    assert.ok(giantGap(trip.pos) >= before);
  }
});

test('ten-frames: one frame for ten, two for up to twenty; white cells up to the total, grey past it, the counters only in white', () => {
  const count = (svg, re) => (svg.match(re) || []).length;
  const ten = tenFrameSvg(7);
  assert.equal(count(ten, /<rect /g), 10);
  assert.equal(count(ten, /<circle /g), 7);
  assert.equal(count(ten, /stroke-dasharray/g), 0);
  assert.match(ten, /viewBox="0 0 98 44"/);
  for (let total = 11; total <= 20; total++) for (let n = 2; n <= total - 2; n++) {
    const svg = tenFrameSvg(n, total);
    assert.equal(count(svg, /<rect /g), 20);
    assert.equal(count(svg, /stroke-dasharray/g), 20 - total, 'grey cells past the total');
    assert.equal(count(svg, /<circle /g), n);
    assert.match(svg, /viewBox="0 0 198 44"/);
  }
});

test('the fairy tales ask their own questions: every stone, every age, many seeds; one right answer among different choices; the words of every question exist with its numbers', () => {
  const T = allStrings();
  for (const s of TALES) {
    const steps = STORIES[s].steps;
    assert.equal(steps.length, STEPS);
    for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) {
      const qs = makeQuestions({ tier, seed, steps });
      qs.forEach((q, i) => {
        assert.equal(q.key, `reis.${s}.q${i + 1}.${tier}`);
        assert.equal(new Set(q.options).size, q.options.length, `${s} ${i + 1} ${tier} ${seed}: ${q.options}`);
        assert.equal(q.options.filter((o) => isRight(q, o)).length, 1, `${s} ${i + 1} ${tier} ${seed}: one right ${JSON.stringify(q)}`);
        if (q.kind === 'num' || q.kind === 'tel') {
          assert.ok(Number.isInteger(q.answer) && q.answer >= 0, `${s} ${i + 1}: ${q.answer}`);
          for (const o of q.options) assert.ok(Number.isInteger(o) && o >= 0);
        }
        if (q.kind === 'num') for (const [name, v] of Object.entries(q.vars)) assert.ok(Number.isInteger(v) && v >= 0, `${s} ${i + 1} ${name}=${v}`);
        if (q.kind === 'kleinst' || q.kind === 'hoogst') assert.deepEqual([...q.options].sort(), [...SIZES].sort());
        // the story's words: the key exists, and its placeholders are exactly the numbers the story gives
        const words = T.nl[q.key];
        assert.ok(words, q.key);
        const want = Object.keys(q.vars || {}).sort();
        assert.deepEqual((words.match(/\{(\w+)\}/g) || []).map((x) => x.slice(1, -1)).sort(), want, q.key);
      });
    }
    // the ages: 3-5 count, compare and match; 6-7 sums, money and hours; 8-10 tables, clock with minutes, metres, money
    for (const st of steps) {
      assert.ok(['tel', 'kleinst', 'hoogst', 'zelfde'].includes(st.q.t1.kind), `${s} t1 ${st.q.t1.kind}`);
      assert.ok(['num', 'klok', 'klokuur'].includes(st.q.t2.kind), `${s} t2 ${st.q.t2.kind}`);
      assert.ok(['num', 'klok'].includes(st.q.t3.kind), `${s} t3 ${st.q.t3.kind}`);
      if (st.q.t2.kind === 'klok') assert.equal(st.q.t2.tier, 't2', 'whole and half hours at 6-7');
      if (st.q.t3.kind === 'klok') assert.equal(st.q.t3.tier, 't4', 'minutes at 8-10');
    }
  }
  // seven kids stay seven: every count of all the kids is 7, the rest never below 0
  for (let seed = 1; seed <= SEEDS; seed++) {
    const qs = makeQuestions({ tier: 't1', seed, steps: STORIES.geitjes.steps });
    assert.equal(qs[0].answer, 7);
    assert.equal(qs[9].answer, 7);
    const q6 = makeQuestions({ tier: 't2', seed, steps: STORIES.geitjes.steps })[5];
    assert.ok(q6.answer >= 1 && q6.answer === 7 - q6.vars.a - q6.vars.b);
  }
  // never more kids in the story than seven
  for (const tier of TIER_IDS) for (let seed = 1; seed <= SEEDS; seed++) for (const q of makeQuestions({ tier, seed, steps: STORIES.geitjes.steps })) {
    if (q.kind === 'tel' && q.thing === 'geitje') assert.ok(q.n <= 7);
    if (q.kind === 'num' && /geitjes (kruipen|komen)/.test(allStrings().nl[q.key])) assert.ok(q.answer <= 7, `${q.key} ${q.answer}`);
    if (q.kind === 'num' && 'n' in q.vars && /geitje/.test(allStrings().nl[q.key])) assert.ok(q.vars.n <= 7);
  }
  // times that agree within a trip: mother is home when she said; the wolf sleeps until then; the sun is up after Punt
  // wakes; 8-10: leaving, searching, the clock and coming home in that order (on a 12-hour face)
  for (let seed = 1; seed <= SEEDS; seed++) {
    const g = makeQuestions({ tier: 't2', seed, steps: STORIES.geitjes.steps });
    assert.ok(sameFace(g[8].t, g[1].answer), `seed ${seed}: home at the time said`);
    assert.ok(sameFace(g[7].answer, g[1].answer), `seed ${seed}: the wolf sleeps until mother is home`);
    assert.ok(g[1].vars.h >= 2 && g[7].vars.h >= 2, 'never "1 heures" / "las 1"');
    for (const q of [...g, ...makeQuestions({ tier: 't2', seed, steps: STORIES.bonen.steps })]) if (q.vars && 'd' in q.vars) assert.ok(q.vars.d >= 2, `${q.key}: never "1 hours" (${q.vars.d})`);
    const b = makeQuestions({ tier: 't2', seed, steps: STORIES.bonen.steps });
    assert.equal(Math.floor(b[3].t / 60), b[2].vars.m, 'the sun is up at the hour Punt wakes');
    const b3 = makeQuestions({ tier: 't3', seed, steps: STORIES.bonen.steps });
    assert.ok(b3[4].answer <= b3[2].answer, `seed ${seed}: the climb (${b3[4].answer} m) fits in the night's growth (${b3[2].answer} m)`);
    // the answer is not always in the same place among the choices
  }
  const place = { 0: 0, 1: 0, 2: 0 };
  for (let seed = 1; seed <= 600; seed++) for (const q of makeQuestions({ tier: 't3', seed, steps: STORIES.geitjes.steps })) if (q.kind === 'klok') place[q.options.findIndex((o) => isRight(q, o))]++;
  for (const n of Object.values(place)) assert.ok(n > 400, `the clock answer spread over the places: ${JSON.stringify(place)}`);
  const mid = { yes: 0, no: 0 };
  for (let seed = 1; seed <= 600; seed++) { const q = makeQuestions({ tier: 't2', seed, steps: STORIES.geitjes.steps })[1]; const sorted = [...q.options].sort((x, y) => x - y); mid[sorted[1] === q.answer ? 'yes' : 'no']++; }
  assert.ok(mid.no > 150, `hours later: the answer is not always the middle one ${JSON.stringify(mid)}`);
  assert.equal(waitKey('bonen', 9), 'reis.bonen.wait', 'the giant is awake at question 10');
  assert.throws(() => fromTemplate({ kind: 'nope' }, () => 0.5));
});

test('the shell knows it: in GAMES, a loader, back to its menu, the goats free, behind its release flag', () => {
  assert.ok(GAMES.some((g) => g.id === 'reis'));
  assert.equal(typeof LOADERS.reis, 'function');
  assert.equal(backAction({ screen: 'reis' }), 'reis-menu');
  assert.equal(backAction({ screen: 'reis', overlay: 'card' }), 'reis-menu');
  const off = () => false;
  assert.equal(meta.isLocked({ story: 'geitjes' }, false, off), false);
  assert.equal(meta.isLocked({ story: 'auto' }, false, off), true);
  assert.equal(RELEASE['reis-reizen'], false, 'the train and the car are parked');
  assert.equal(meta.isLocked({ story: 'bonen' }, false, off), true);
  // on the Boekenplank everything is free while 'boekenplank-gratis' is on (Mark, 22 Dec 2026): Verhaalreis stands there since 28 Dec
  assert.equal(meta.isLocked({ story: 'bonen' }, false, (f) => f === 'boekenplank-gratis'), false);
  assert.equal(meta.isLocked({ story: 'bonen' }, true), false);
  assert.equal(meta.isLocked({ story: 'terug' }, false, off), true);
  assert.ok(['test', true, false].includes(RELEASE['reis-terug']));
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
  for (const s of STORY_IDS.filter((x) => !TALES.includes(x))) for (const k of ['title', 'blurb', 'start', 'step1', 'beat2', 'step3', 'beat4', 'step5', 'beat6', 'step7', 'beat8', 'step9', 'end', 'wait']) assert.ok(T.nl[`reis.${s}.${k}`], `${s}.${k}`);
  for (const s of TALES) for (const k of ['title', 'blurb', 'end', 'wait', ...Array.from({ length: STEPS }, (_, i) => `line${i + 1}`)]) assert.ok(T.nl[`reis.${s}.${k}`], `${s}.${k}`);
  // the app never names what it practises (Mark, 28 Dec 2026)
  for (const k of keys) assert.ok(!/\b(tellen|rekenen|sommen|klokkijken|tafels)\b/i.test(T.nl[k]), `nl ${k} names a skill: ${T.nl[k]}`);
  assert.ok(T.nl['reis.bonen.snore']);
  // every stone between the beats says something different within a story
  for (const s of STORY_IDS.filter((x) => !TALES.includes(x))) assert.equal(new Set([1, 3, 5, 7, 9].map((p) => T.nl[`reis.${s}.step${p}`])).size, 5, s);
  // never "zijn"/"haar"/"hij"/"zij" (or he/she/his/her) for a friend (AGENTS.md); never "fout" or "wrong"
  for (const k of keys) {
    // "zijn" as a verb ("Hoeveel bonen zijn dat?") is fine; as a possessive for a friend it is not
    assert.ok(!/\b(haar|hij|zij|fout)\b/i.test(T.nl[k]) && !/\bzijn\b(?! (dat|er|ze|het|verstopt|\{))/i.test(T.nl[k]), `nl ${k}: ${T.nl[k]}`);
    assert.ok(!/\b(he|she|his|her|wrong)\b/i.test(T.en[k]), `en ${k}: ${T.en[k]}`);
    assert.ok(!/\b(falsch)\b/i.test(T.de[k]), `de ${k}: ${T.de[k]}`);
    assert.ok(!/\b(snel|sneller|haast|vlug)\b/i.test(T.nl[k]), `nl ${k}: no hurry (${T.nl[k]})`);
    assert.ok(!/\b(quick|quicker|fast|faster|hurry)\b/i.test(T.en[k]), `en ${k}: no hurry (${T.en[k]})`);
  }
});
