// Planeten (Planets): the rounds, pure and seeded (tested in tests/planeten.test.js over 200 seeds per
// tier, and played to the end in tests/planeten.solvable.test.js).
//
// Every round starts with the turning solar system (orbit.js): the Sun in the middle, an orbit per planet
// of the round, and the child drags each planet from the tray to its spot on its orbit (or taps it and
// then the spot). Mark, 7 Dec 2026: "kunnen we een zonnestelsel maken dat een beetje te draaien is en
// dat de kleuter de planeten sleept? Oudere ages kan het wel, een compleet of deel van een zonnestelsel,
// maar zou ze ook slepen. het hele zonnestelsel is denk ik wel 8-10?"
//
// t1 (3-5): three or four planets that look nothing alike (T1_SETS: the Earth, Mars, Jupiter, Saturn,
//   and in some rounds Mercury, or Neptune without the Earth), every spot showing the ghost of its planet (`help: 'ghost'`): no
//   reading and no knowing needed, only looking.
// t2 (6-7): a part of the solar system, five planets in a row from the Sun (rounds 1-3) or six (4-6),
//   the spots only a dashed ring the size of their planet (`help: 'ring'`: knowing the order helps);
//   then QUIZ_LEN.t2 questions of before: big or small, warm or cold, how many moons.
// t3 (8-10): the whole solar system, all eight (rings), then QUIZ_LEN.t3 questions: the jump ("on
//   Earth you jump 50 cm: how high on Mars?"), where you jump highest, and a quiz: farthest from or
//   nearest to the Sun, the shortest year, the most moons, the hottest.
//
// Never "wrong": a planet dropped on a spot that is not its own floats back, counted once per planet;
// after ORBIT_TRIES its own spot glows stronger (and shows its ghost). A question's choice that does not
// fit is greyed and counted once per question; after MAX_TRIES the right one glows. Stars count mistakes
// only, never time.
import { PLANET_IDS, PLANETS, value, clearlyApart, jumpCm } from './facts.js';

export const TIERS = Object.freeze({ t1: { age: '3-5' }, t2: { age: '6-7' }, t3: { age: '8-10' } });
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const ROUNDS_PER_TIER = 6;
/** Questions after the solar system (none for 3-5). */
export const QUIZ_LEN = Object.freeze({ t1: 0, t2: 3, t3: 4 });
/** Tries at a question before the right answer glows. */
export const MAX_TRIES = Object.freeze({ t1: 1, t2: 1, t3: 1 });
/** Tries with one planet on spots that are not its own before its own spot glows stronger. */
export const ORBIT_TRIES = Object.freeze({ t1: 1, t2: 1, t3: 2 });
/** What an empty spot shows: the ghost of its planet (3-5), or only a ring of its size. */
export const HELP = Object.freeze({ t1: 'ghost', t2: 'ring', t3: 'ring' });
/** 3-5: the planets per round, few and nothing alike (seeds only shuffle the tray). */
export const T1_SETS = Object.freeze({
  1: Object.freeze(['aarde', 'mars', 'saturnus']),
  2: Object.freeze(['aarde', 'jupiter', 'saturnus']),
  3: Object.freeze(['mars', 'jupiter', 'neptunus']),
  4: Object.freeze(['aarde', 'mars', 'jupiter', 'saturnus']),
  5: Object.freeze(['mercurius', 'aarde', 'jupiter', 'saturnus']),
  6: Object.freeze(['mercurius', 'aarde', 'mars', 'saturnus']),
});
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

// the kinds of question per tier, in the order a round asks them (each round starts at its own place)
export const KINDS = Object.freeze({
  t2: Object.freeze(['size-max', 'temp-max', 'moons-count', 'size-min', 'temp-min', 'moons-none', 'moons-max']),
  t3: Object.freeze(['jump-height', 'jump-max', 'distance-max', 'year-min', 'jump-height', 'distance-min', 'moons-max', 'temp-max']),
});

/** The heights offered beside the right one in a jump question (cm). */
export const JUMP_CHOICES = Object.freeze([10, 20, 50, 130, 250, 500]);

export function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** mulberry32: a small seeded generator, [0, 1). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- the solar system: which planets, and the tray ----------

/** 6-7: how many planets in a round (a row from the Sun). */
export const T2_COUNT = Object.freeze({ 1: 5, 2: 5, 3: 5, 4: 6, 5: 6, 6: 6 });

/** The planets of a round's solar system, in order from the Sun. */
export function orbitPlanets(tier, round, rand) {
  if (tier === 't1') return PLANET_IDS.filter((p) => (T1_SETS[round] || T1_SETS[1]).includes(p));
  if (tier === 't2') {
    const n = T2_COUNT[round] || 5;
    const start = round === 1 ? 0 : Math.floor(rand() * (PLANET_IDS.length - n + 1));
    return PLANET_IDS.slice(start, start + n);
  }
  return PLANET_IDS.slice();
}

/** The solar system of a round: its planets (from the Sun out), the tray (shuffled, never already in
 *  order) and what the empty spots show. */
export function makeOrbit(tier, round, rand) {
  const planets = orbitPlanets(tier, round, rand);
  const tray = shuffle(planets, rand);
  if (tray.every((p, i) => p === planets[i])) tray.push(tray.shift());
  return { kind: 'orbit', planets, tray, help: HELP[tier] };
}

/** Spot k of the round's solar system is planet p's own. */
export const placeFits = (orbit, p, k) => orbit.planets[k] === p;

/** The spot of planet p in the round's solar system. */
export const spotOf = (orbit, p) => orbit.planets.indexOf(p);

/** Planet p's place from the Sun (0 = next to the Sun). */
export const placeOf = (p) => PLANET_IDS.indexOf(p);

// ---------- t2 and t3: questions ----------

/** Three planets of which exactly one is the clear max (or min) of `prop`. */
function pickThree(prop, dir, rand, avoid) {
  for (let tries = 0; tries < 400; tries++) {
    const three = shuffle(PLANET_IDS, rand).slice(0, 3);
    const vals = three.map((p) => value(p, prop));
    const best = dir === 'max' ? Math.max(...vals) : Math.min(...vals);
    const k = vals.indexOf(best);
    if (vals.filter((v) => v === best).length !== 1) continue;
    if (!vals.every((v, i) => i === k || clearlyApart(prop, v, best))) continue;
    const key = `${prop}-${dir}-${three[k]}`;
    if (avoid.has(key) && tries < 300) continue;
    avoid.add(key);
    return { options: three, answer: k };
  }
  throw new Error(`no three planets for ${prop} ${dir}`);
}

/** One question of kind `kind` (see KINDS). `avoid` keeps a round from asking the same thing twice. */
export function makeQuestion(kind, rand, avoid = new Set()) {
  const [what, how] = kind.split('-');
  if (kind === 'moons-count') {
    // only the planets whose count is settled (0, 0, 1, 2): never a giant's ever-changing number
    const exact = shuffle(PLANET_IDS.filter((p) => PLANETS[p].moonsExact), rand);
    const subject = exact.find((p) => !avoid.has(`moons-count-${p}`)) || exact[0];
    avoid.add(`moons-count-${subject}`);
    const options = [0, 1, 2];
    return { kind, prop: 'moons', type: 'number', subject, options, answer: options.indexOf(PLANETS[subject].moons) };
  }
  if (kind === 'moons-none') {
    // one planet without a moon among two with moons
    const none = shuffle(PLANET_IDS.filter((p) => PLANETS[p].moons === 0), rand)[0];
    const some = shuffle(PLANET_IDS.filter((p) => PLANETS[p].moons > 0), rand).slice(0, 2);
    const options = shuffle([none, ...some], rand);
    return { kind, prop: 'moons', type: 'planet', options, answer: options.indexOf(none) };
  }
  if (kind === 'jump-height') {
    const pool = shuffle(PLANET_IDS.filter((p) => p !== 'aarde'), rand);
    const subject = pool.find((p) => !avoid.has(`jump-height-${p}`)) || pool[0];
    avoid.add(`jump-height-${subject}`);
    const right = jumpCm(subject);
    const others = shuffle(JUMP_CHOICES.filter((c) => clearlyApart('jump', c, right)), rand);
    const two = [];
    for (const c of others) if (two.length < 2 && two.every((d) => clearlyApart('jump', c, d))) two.push(c);
    const options = [right, ...two].sort((a, b) => a - b);
    return { kind, prop: 'jump', type: 'number', subject, options, answer: options.indexOf(right) };
  }
  const prop = what === 'jump' ? 'jump' : what;
  const { options, answer } = pickThree(prop, how, rand, avoid);
  return { kind, prop, dir: how, type: 'planet', options, answer };
}

/** A round of a tier: `{ orbit, qs }`, the solar system to fill, then QUIZ_LEN[tier] questions. */
export function makeRound({ tier, round, seed }) {
  const rand = rng(seed);
  const r = round || 1;
  const orbit = makeOrbit(tier, r, rand);
  const qs = [];
  const len = QUIZ_LEN[tier] || 0;
  if (len) {
    const kinds = KINDS[tier];
    const avoid = new Set();
    const start = ((r - 1) * len) % kinds.length;
    for (let i = 0; i < len; i++) qs.push(makeQuestion(kinds[(start + i) % kinds.length], rand, avoid));
  }
  return { orbit, qs };
}

/** The round of menu cell `id` ("t2-3"). */
export function fixedRound(id) {
  const [tier, r] = String(id).split('-');
  return makeRound({ tier, round: Number(r), seed: hashSeed(`planeten:${id}`) });
}

/** Is option k the answer of question q? */
export const judge = (q, k) => (k === q.answer ? 'right' : 'try');
