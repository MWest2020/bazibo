// Planeten (Planets): the rounds, pure and seeded (tested in tests/planeten.test.js over 200 seeds per
// tier, and played to the end in tests/planeten.solvable.test.js).
//
// t1 (3-5): put the planets in order from the Sun. The row of eight places shows each planet's ghost
//   (its size and colour, faint), so a child who does not know the order yet still finds the place by
//   looking; the names are said in the line. Round 1 the four rocky planets, round 2 the four giants,
//   then 4, 5, 6 and all 8 from a seed.
// t2 (6-7): big or small, warm or cold, how many moons: pick one of three planets (or a number).
// t3 (8-10): the jump ("on Earth you jump 50 cm: how high on Mars?"), where you jump highest, and a
//   quiz: farthest from or nearest to the Sun, the shortest year, the most moons, the hottest.
//
// Never "wrong": a choice that does not fit is greyed and counted once per question (once per planet
// in t1); after MAX_TRIES the right one glows. Stars count mistakes only, never time.
import { PLANET_IDS, PLANETS, value, clearlyApart, jumpCm } from './facts.js';

export const TIERS = Object.freeze({ t1: { age: '3-5' }, t2: { age: '6-7' }, t3: { age: '8-10' } });
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const ROUNDS_PER_TIER = 6;
export const QUIZ_LEN = 6;
export const MAX_TRIES = Object.freeze({ t1: 1, t2: 1, t3: 1 });
export const starsFor = (mistakes) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

/** How many planets a t1 round leaves to place (round 1 and 2 have their own four). */
const ORDER_MISSING = Object.freeze({ 1: 4, 2: 4, 3: 4, 4: 5, 5: 6, 6: 8 });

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

// ---------- t1: the order ----------

/** A t1 round: which planets are still to place (in the tray, shuffled) and which stand already. */
export function makeOrder(round, seed) {
  const rand = rng(seed);
  let missing;
  if (round === 1) missing = PLANET_IDS.slice(0, 4);
  else if (round === 2) missing = PLANET_IDS.slice(4);
  else missing = shuffle(PLANET_IDS, rand).slice(0, ORDER_MISSING[round] || 4);
  const tray = shuffle(missing, rand);
  // never the tray in the order of the row (nothing to find then)
  if (tray.length > 1 && tray.every((p, i) => i === 0 || PLANET_IDS.indexOf(p) > PLANET_IDS.indexOf(tray[i - 1]))) tray.push(tray.shift());
  return { kind: 'order', tray, placed: PLANET_IDS.filter((p) => !missing.includes(p)) };
}

/** Does planet `p` belong in place `i` (0 = next to the Sun)? */
export const placeFits = (p, i) => PLANET_IDS[i] === p;

/** The place where planet `p` belongs. */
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

/** A round of a tier. t1: one order puzzle; t2 and t3: QUIZ_LEN questions. */
export function makeRound({ tier, round, seed }) {
  if (tier === 't1') return [makeOrder(round, seed)];
  const rand = rng(seed);
  const kinds = KINDS[tier];
  const avoid = new Set();
  const start = ((round || 1) - 1) % kinds.length;
  const qs = [];
  for (let i = 0; i < QUIZ_LEN; i++) qs.push(makeQuestion(kinds[(start + i) % kinds.length], rand, avoid));
  return qs;
}

/** The round of menu cell `id` ("t2-3"). */
export function fixedRound(id) {
  const [tier, r] = String(id).split('-');
  return makeRound({ tier, round: Number(r), seed: hashSeed(`planeten:${id}`) });
}

/** Is option k the answer of question q? */
export const judge = (q, k) => (k === q.answer ? 'right' : 'try');
