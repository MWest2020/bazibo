// Moestuin's rounds and what a choice means, pure (tested in tests/moestuin.test.js and tests/moestuin.solvable.test.js).
// A bed goes bare → sown → grown → harvested: a seed makes it sown, water makes the seed grow into the vegetable, the
// basket harvests it. Every round is ROUND_LEN steps (the dots, and Groeiend plantje of diertje's set):
//   t1 (4-5)  one bed at a time, three tools: which tool does the bed need now? Two vegetables, three steps each.
//   t2 (5-6)  three beds at different stages and one tool: which bed needs it?
//   t3 (6-7)  a vegetable's pictures from seed to harvest, shuffled: tap them in order.
// A choice that does not fit changes nothing (a mistake counted once per step); after MAX_TRIES the right one glows.
// Stars count mistakes only, never time.

export const ROUNDS_PER_TIER = 6;
export const ROUND_LEN = 6;
export const MAX_TRIES = 2;

export const VEGGIES = Object.freeze(['wortel', 'kool', 'pompoen']);
/** The stages of a bed, in order, and the tool that takes it to the next one. */
export const STAGES = Object.freeze(['bare', 'sown', 'grown', 'harvested']);
export const TOOLS = Object.freeze(['zaadje', 'gieter', 'mand']);
export const TOOL_FOR = Object.freeze({ bare: 'zaadje', sown: 'gieter', grown: 'mand' });
/** The pictures of a vegetable's life (t3): 3 cards, or 4 with the sprout. */
export const LIFE = Object.freeze(['zaad', 'kiem', 'plant', 'oogst']);

export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '4-5', kind: 'tool' }),
  t2: Object.freeze({ age: '5-6', kind: 'bed' }),
  t3: Object.freeze({ age: '6-7', kind: 'order' }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));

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
/** A shuffle that is never the order itself (the child always has something to do). */
function shuffledOut(arr, rand) {
  if (arr.length < 2) return arr.slice();
  let out;
  do out = shuffle(arr.slice(), rand);
  while (out.every((x, k) => x === arr[k]));
  return out;
}

/**
 * One round's steps. t1: { kind: 'tool', veg, stage } × 6 (two vegetables, bare → sown → grown each);
 * t2: { kind: 'bed', beds: [{ veg, stage }] × 3 (three different stages), tool, bed (its index) } × 6;
 * t3: { kind: 'order', veg, cards: [LIFE ids in order], shown: [the same, shuffled] } × 6.
 */
export function makeRound({ tier, seed }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`moestuin: unknown tier ${tier}`);
  const rand = rng(seed);
  const steps = [];
  if (t.kind === 'tool') {
    const vegs = shuffle(VEGGIES.slice(), rand).slice(0, 2);
    for (const veg of vegs) for (const stage of ['bare', 'sown', 'grown']) steps.push({ kind: 'tool', veg, stage });
  } else if (t.kind === 'bed') {
    for (let k = 0; k < ROUND_LEN; k++) {
      const stages = shuffle(['bare', 'sown', 'grown'], rand);
      const vegs = shuffle(VEGGIES.slice(), rand);
      const beds = stages.map((stage, i) => ({ veg: vegs[i], stage }));
      let bed = Math.floor(rand() * 3);
      // never the same bed (place and tool) as the step before
      const prev = steps[k - 1];
      if (prev && prev.bed === bed && TOOL_FOR[beds[bed].stage] === prev.tool) bed = (bed + 1) % 3;
      steps.push({ kind: 'bed', beds, bed, tool: TOOL_FOR[beds[bed].stage] });
    }
  } else {
    const order = shuffle(VEGGIES.slice(), rand);
    for (let k = 0; k < ROUND_LEN; k++) {
      const veg = order[k % VEGGIES.length];
      const cards = k < VEGGIES.length ? ['zaad', 'plant', 'oogst'] : LIFE.slice(); // three cards first, then four
      steps.push({ kind: 'order', veg, cards, shown: shuffledOut(cards, rand) });
    }
  }
  return { tier, steps };
}

const fixed = new Map();
/** The round with this id ("t2-4"): always the same, or null. */
export function fixedRound(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const r = makeRound({ tier, seed: hashSeed(`moestuin:${id}`) });
  fixed.set(id, r);
  return r;
}

/** The right answer of a step: a tool (t1), a bed's index (t2), or the next card (t3, after `placed` cards). */
export function answerOf(step, placed = 0) {
  if (step.kind === 'tool') return TOOL_FOR[step.stage];
  if (step.kind === 'bed') return step.bed;
  return step.cards[placed];
}

/** The stage after a tool (a seed sows, water grows, the basket harvests). */
export const after = (stage) => STAGES[STAGES.indexOf(stage) + 1];

export function startStep() {
  return { tried: [], help: false, placed: 0 };
}

/**
 * A choice: { st, right, done (the step is over), counted, again }. t3: a card tapped; right when it is the next one,
 * done when it was the last.
 */
export function choose(step, st, choice) {
  const want = answerOf(step, st.placed);
  if (choice === want) {
    if (step.kind === 'order') {
      const placed = st.placed + 1;
      return { st: { tried: [], help: false, placed, counted: st.counted }, right: true, done: placed >= step.cards.length, counted: false };
    }
    return { st, right: true, done: true, counted: false };
  }
  if (st.tried.includes(choice)) return { st, right: false, done: false, counted: false, again: true };
  const tried = [...st.tried, choice];
  const first = !st.counted;
  return { st: { ...st, tried, help: tried.length >= MAX_TRIES, counted: true }, right: false, done: false, counted: first };
}

/** Three stars without a mistake, two with one or two, one with more. */
export function starsFor(mistakes) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

/** The vegetable a step's right choice harvests (the basket on a grown bed), or null: what the harvest shows pulled up. */
export function harvestOf(step) {
  if (step?.kind === 'tool') return step.stage === 'grown' ? step.veg : null;
  if (step?.kind === 'bed') return step.tool === 'mand' ? step.beds[step.bed].veg : null;
  return null;
}

export const BASKET_MAX = 5;
/** The end card's basket: what the round harvested (at most BASKET_MAX), or, when it harvested nothing (6-7, or a 5-6
 *  round without the basket), the round's vegetables, each once. */
export function endBasket(steps, harvested) {
  if (harvested.length) return harvested.slice(0, BASKET_MAX);
  const seen = [];
  for (const s of steps) for (const v of s.beds ? s.beds.map((b) => b.veg) : [s.veg]) if (!seen.includes(v)) seen.push(v);
  return seen;
}
