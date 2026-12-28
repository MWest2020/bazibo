// Dieren voeren's rounds and what a choice means, pure (tested in tests/voeren.test.js and
// tests/voeren.solvable.test.js). A round is ROUND_LEN questions of one tier, the same for the same id (its seed comes
// from the id). A choice is right or not; a wrong one is counted once per question, and after MAX_TRIES the right one
// glows. A count is right when the trough holds exactly the asked number of the animal's food and nothing else. Stars
// count mistakes only, never time.
import { ANIMALS, TIERS, TIER_IDS, FOODS, UNIT_FOOD, BOWLS } from './data.js';

export const ROUNDS_PER_TIER = 6;
export const ROUND_LEN = 6;
export const MAX_TRIES = 2;
/** How many things lie in the pile of a counting question: the asked number and a few more, and a few of another food. */
export const PILE_EXTRA = 2;
export const PILE_OTHER = 3;
/** How long the line after a right answer stays before the next question, per age (ms; never a clock for the child).
 *  3-4 a quarter of a second shorter than the others (Mark's accept test of 27 Dec 2026: its animation ran too long);
 *  4-5 keeps room for the animal eating (EAT_MS) and the line after it. */
export const NEXT_MS = Object.freeze({ t1: 1950, t2: 2200, t3: 2200 });
export const nextDelay = (tier) => NEXT_MS[tier] ?? 2200;
/** The animal eating at 4-5 (voeren.css vo-eat: the food to its mouth, then three bites). */
export const EAT_MS = 1100;

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

function shuffle(arr, rand) {
  for (let k = arr.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [arr[k], arr[j]] = [arr[j], arr[k]];
  }
  return arr;
}
const pickOne = (arr, rand) => arr[Math.floor(rand() * arr.length)];

/** The animals that never eat `food` (for "who eats this?"). */
export const neverEaters = (food) => Object.keys(ANIMALS).filter((a) => ANIMALS[a].never.includes(food));
/** The animals that eat `food`. */
export const eaters = (food) => Object.keys(ANIMALS).filter((a) => ANIMALS[a].own.includes(food));
/** The foods a "who eats this?" question can ask: eaten by one of the tier's animals, and never eaten by at least two others. */
export const askableFoods = (animals) => FOODS.filter((f) => animals.some((a) => ANIMALS[a].own.includes(f)) && neverEaters(f).filter((a) => animals.includes(a)).length >= 2);

/**
 * One question. t1 { kind: 'food', animal, food (the right one), options: [food] }; t2 { kind: 'animal', food,
 * animal (the right one), options: [animal] }; t3 { kind: 'count', animal, unit, n, other, pile: [unit or other] }.
 */
export function makeQuestion(tier, rand, prev = null) {
  const t = TIERS[tier];
  if (t.kind === 'food') {
    const animal = pickOne(t.animals.filter((a) => a !== prev), rand);
    const food = pickOne(ANIMALS[animal].own, rand);
    const options = shuffle([food, ...shuffle(ANIMALS[animal].never.slice(), rand).slice(0, t.options - 1)], rand);
    return { kind: 'food', animal, food, options };
  }
  if (t.kind === 'animal') {
    const foods = askableFoods(t.animals);
    const food = pickOne(foods.filter((f) => f !== prev), rand);
    const animal = pickOne(eaters(food).filter((a) => t.animals.includes(a)), rand);
    const others = shuffle(neverEaters(food).filter((a) => t.animals.includes(a)), rand).slice(0, t.options - 1);
    return { kind: 'animal', food, animal, options: shuffle([animal, ...others], rand) };
  }
  const animal = pickOne(t.animals.filter((a) => a !== prev), rand);
  const unit = ANIMALS[animal].unit;
  const n = t.min + Math.floor(rand() * (t.max - t.min + 1));
  const other = pickOne(ANIMALS[animal].never, rand);
  const pile = shuffle([...Array(n + PILE_EXTRA).fill(unit), ...Array(PILE_OTHER).fill(other)], rand);
  return { kind: 'count', animal, unit, n, other, pile };
}

/** The questions of one round: ROUND_LEN, never the same animal (or food) twice in a row. */
export function makeRound({ tier, seed }) {
  if (!TIERS[tier]) throw new Error(`voeren: unknown tier ${tier}`);
  const rand = rng(seed);
  const qs = [];
  for (let k = 0; k < ROUND_LEN; k++) {
    const last = qs[k - 1];
    qs.push(makeQuestion(tier, rand, last ? (last.kind === 'animal' ? last.food : last.animal) : null));
  }
  return { tier, questions: qs };
}

const fixed = new Map();
/** The round with this id ("t2-4"): always the same (its seed comes from the id), or null. */
export function fixedRound(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const r = makeRound({ tier, seed: hashSeed(`voeren:${id}`) });
  fixed.set(id, r);
  return r;
}

/** Is `choice` the answer to question `q` (a food for 'food', an animal for 'animal')? */
export function isRight(q, choice) {
  if (q.kind === 'food') return ANIMALS[q.animal].own.includes(choice);
  if (q.kind === 'animal') return ANIMALS[choice]?.own.includes(q.food) === true;
  return false;
}

/** The state of one question: the options tried (greyed), whether the right one glows. */
export function startQuestion() {
  return { tried: [], help: false };
}

/** A choice: { st, right, counted (a first mistake on this question), again (tried before) }. */
export function tryChoice(st, q, choice) {
  if (isRight(q, choice)) return { st, right: true, counted: false };
  if (st.tried.includes(choice)) return { st, right: false, counted: false, again: true };
  const tried = [...st.tried, choice];
  return { st: { tried, help: tried.length >= MAX_TRIES }, right: false, counted: st.tried.length === 0 };
}

/**
 * A count, when the child says Klaar: `trough` the units in the trough (an array of unit ids). { right, have (the
 * animal's food in it), other (anything else in it), want }.
 */
export function judgeCount(q, trough) {
  const have = trough.filter((u) => u === q.unit).length;
  const other = trough.length - have;
  return { right: have === q.n && other === 0, have, other, want: q.n };
}

/** The food a unit is (one grain is graan). */
export const foodOf = (unit) => UNIT_FOOD[unit] || unit;

/** Three stars without a mistake, two with one or two, one with more. */
export function starsFor(mistakes) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

/**
 * Where the things in the trough lie at 5-7, in the order they went in (Mark's mail of 26 Dec 2026 about food that
 * floats; the review of #615): [x, row], x in item widths from the trough's middle, row 0 the front row whose feet are
 * behind the trough's front wall. A row holds `perRow` (as many as fit side by side), the row on it one less, half a
 * width along, so each thing there rests on two below it (as bricks): never floating, never lying on another's box, so
 * every thing keeps its whole square to tap (tested in tests/voeren.test.js).
 */
export function heapSpots(count, perRow) {
  const k = Math.max(1, Math.floor(perRow));
  const out = [];
  for (let row = 0; out.length < count; row++) {
    const cap = row % 2 === 0 ? k : Math.max(1, k - 1);
    const n = Math.min(cap, count - out.length);
    for (let i = 0; i < n; i++) out.push([i - (n - 1) / 2, row]);
  }
  return out;
}

/** What an animal eats from: 'trough', or its own bowl ('bowl-dog', 'bowl-cat'). */
export const dishOf = (animal) => (BOWLS[animal] ? `bowl-${BOWLS[animal]}` : 'trough');

/**
 * The bowl at 5-7 (the dog's and the cat's): its rim spans BOWL_FIT.rim of the trough's box, and where the front row's
 * feet stand (behind its front wall) it is BOWL_FIT.floor wide; art.js draws it so. The front row holds as many as fit
 * on that floor; the rows on it are laid by heapSpots as in the trough (each on two below, never past the rim).
 */
export const BOWL_FIT = Object.freeze({ floor: 0.84, rim: 0.9 });

/** How many things lie side by side in the front row of a dish `width` px wide, things `u` px wide. */
export function perRowIn(dish, width, u) {
  const fit = dish === 'trough' ? 1 : BOWL_FIT.floor;
  return Math.max(1, Math.floor((width * fit) / u + 1e-9));
}

/** A point [x, y] of an svg's viewBox `vb` ([x, y, w, h], drawn 'xMidYMid meet', or 'xMidYMax meet' with `bottom`) on
 *  the screen, for a box `rect` ({ left, top, width, height }): where the animal's mouth is, for the food that goes to
 *  it at 4-5. Also gives the scale (px per unit). */
export function meetPoint(vb, rect, [x, y], bottom = false) {
  const s = Math.min(rect.width / vb[2], rect.height / vb[3]);
  const ox = rect.left + (rect.width - vb[2] * s) / 2;
  const oy = rect.top + (rect.height - vb[3] * s) * (bottom ? 1 : 0.5);
  return [ox + (x - vb[0]) * s, oy + (y - vb[1]) * s, s];
}

/** The most rows a heap gets (the review of #627: a full pile was a tower over the dog's head). */
export const HEAP_ROWS = 3;
/** How close flat things may lie, middle to middle, in squares, before the heap takes another row: their tails may
 *  touch a little (a fish is about 1.4 squares long). */
export const PITCH_MIN = 1.15;

/**
 * How the things in the trough or bowl lie side by side: { pitch (px, middle to middle), scale (of their drawing) }.
 * Fewer rows first (the review of #627: three fish in two rows left the top one in the air): for one row, then two, then
 * HEAP_ROWS, the widest pitch from their full width (`wide` times their square `u`, art.js footWide, and a small gap)
 * down to PITCH_MIN squares that lays all `count` on a floor `width` px wide (`dish`'s, perRowIn). Never closer than `u`,
 * so every button keeps its whole width; when even that needs more rows, a square apart with the drawings smaller.
 */
export function heapLayout(dish, width, u, count, wide = 1) {
  const full = Math.max(u, Math.round(u * (wide + 0.06)));
  const least = Math.max(u, Math.min(full, Math.round(u * PITCH_MIN)));
  const rowsAt = (pitch) => {
    const spots = heapSpots(count, perRowIn(dish, width, pitch));
    return spots.length ? spots[spots.length - 1][1] + 1 : 0;
  };
  for (let rows = 1; rows <= HEAP_ROWS; rows++) {
    for (let pitch = full; pitch > least; pitch -= 2) if (rowsAt(pitch) <= rows) return { pitch, scale: 1 };
    if (rowsAt(least) <= rows) return { pitch: least, scale: 1 };
  }
  return { pitch: u, scale: Math.min(1, PITCH_MIN / Math.max(1, wide)) };
}

/**
 * How high each thing of a heap lies (px, its button's bottom over the floor), so its drawing rests on the drawings
 * below it, never in the air, and its button never lies over a drawing below it (the review of #627): `spots` from
 * heapSpots (front row first), `pitch` and `scale` from heapLayout, `boxes[i]` its food's drawing (art.js footBox:
 * { wide, tall, foot } as parts of a `u` square). A thing in a row above rests on the highest drawing under it (its
 * drawing or its button over that one's), so a fish on a bone lies lower than a fish on a bale.
 */
export function heapBottoms(spots, pitch, u, boxes, scale = 1) {
  const half = (i) => (Math.max(1, boxes[i].wide * scale) * u) / 2;
  const tops = [];
  return spots.map(([x, row], i) => {
    let base = 0;
    for (let j = 0; j < i; j++) {
      if (spots[j][1] >= row) continue;
      if (Math.abs(x - spots[j][0]) * pitch < half(i) + half(j) - 0.5) base = Math.max(base, tops[j] - boxes[i].foot * u * scale);
    }
    tops[i] = base + (boxes[i].foot + boxes[i].tall) * u * scale;
    return Math.round(base * 10) / 10;
  });
}
