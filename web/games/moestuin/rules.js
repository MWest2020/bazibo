// Moestuin's rounds and what a choice means, pure (tested in tests/moestuin.test.js and tests/moestuin.solvable.test.js).
// A bed goes bare → sown → grown → harvested: a seed makes it sown, water makes the seed grow into the vegetable, the
// basket harvests it. Every round is ROUND_LEN steps (the dots, and Groeiend plantje of diertje's set), of three kinds:
//   tool   one bed and three tools: which tool does the bed need now?
//   bed    two or three beds at different stages and one tool: which bed needs it?
//   order  a vegetable's pictures from seed to harvest, shuffled: tap them in order (three cards, or four with the sprout).
// Mark, 27 Dec 2026: "de volgorde van zaadjes, water en plukken is leuk, maar werkt maar voor elke groente 1x. Geen 6
// rondes." So the tiers have three rounds each and mix the kinds, and no step comes twice in a round:
//   m1 (4-5)  one vegetable sown, watered and harvested (round n: VEGGIES[n-1], so each vegetable's sequence once), then
//             two beds twice (the other two vegetables), then that vegetable's three pictures in order.
//   m2 (5-6)  two of each kind, never the same kind twice in a row: one bed at a single stage twice (other vegetables,
//             other stages, so never a sequence), three beds twice, three pictures twice.
//   m3 (6-7)  three beds three times (each tool once) and four pictures three times (each vegetable once), taking turns.
// A round's bed steps never show the same garden twice (the same vegetables at the same stages, `gardenKey`).
// The first version's tiers t1-t3 (six rounds each, 26 Dec 2026) are retired: their round ids keep their stars in a save
// and are never reused (AGENTS.md: ids keep their meaning).
// A choice that does not fit changes nothing (a mistake counted once per step); after MAX_TRIES the right one glows.
// Stars count mistakes only, never time.

export const ROUND_LEN = 6;
export const MAX_TRIES = 2;

export const VEGGIES = Object.freeze(['wortel', 'kool', 'pompoen']);
/** The stages of a bed, in order, and the tool that takes it to the next one. */
export const STAGES = Object.freeze(['bare', 'sown', 'grown', 'harvested']);
export const TOOLS = Object.freeze(['zaadje', 'gieter', 'mand']);
export const TOOL_FOR = Object.freeze({ bare: 'zaadje', sown: 'gieter', grown: 'mand' });
const STAGE_FOR = Object.freeze({ zaadje: 'bare', gieter: 'sown', mand: 'grown' });
/** The pictures of a vegetable's life (order): 3 cards, or 4 with the sprout. */
export const LIFE = Object.freeze(['zaad', 'kiem', 'plant', 'oogst']);
const CARDS = Object.freeze({ 3: Object.freeze(['zaad', 'plant', 'oogst']), 4: LIFE });

/** rounds: in the menu; beds: per bed step; cards: per order step. */
export const TIERS = Object.freeze({
  m1: Object.freeze({ age: '4-5', rounds: 3, beds: 2, cards: 3 }),
  m2: Object.freeze({ age: '5-6', rounds: 3, beds: 3, cards: 3 }),
  m3: Object.freeze({ age: '6-7', rounds: 3, beds: 3, cards: 4 }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
/** The first version's tiers (t1-1 … t3-6): retired, never a menu round again; their stars stay in the save. */
export const RETIRED_TIERS = Object.freeze(['t1', 't2', 't3']);
/** The how-to card of each kind, shown the first time a round reaches it: its string `moestuin.how.<key>` and its key in
 *  the saved `howSeen` (the keys of the first version's tiers, whose cards these were). */
export const HOW_KEY = Object.freeze({ tool: 't1', bed: 't2', order: 't3' });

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

/** A step's signature: no two steps of a round have the same one (tested). */
export function stepKey(s) {
  if (s.kind === 'tool') return `tool:${s.veg}:${s.stage}`;
  if (s.kind === 'bed') return `bed:${s.beds.map((b) => `${b.veg}.${b.stage}`).join(',')}:${s.bed}`;
  return `order:${s.veg}:${s.cards.length}`;
}

/** A bed step's garden: which vegetable stands at which stage, wherever the beds stand (tested: never twice a round). */
export const gardenKey = (s) => s.beds.map((b) => `${b.veg}.${b.stage}`).sort().join(',');

/** n beds at different stages: the one with `veg` is the only one the tool fits; never a garden in `used` (a bed step
 *  with the same vegetables at the same stages as before in the round). null when every garden is used. */
function bedStep(veg, tool, n, rand, used = new Set()) {
  const others = VEGGIES.filter((v) => v !== veg);
  const stages = ['bare', 'sown', 'grown'].filter((st) => st !== STAGE_FOR[tool]);
  const options = [];
  for (const a of others) for (const b of others) for (const sa of stages) for (const sb of stages) {
    if (n === 2 && (b !== others[0] || sb !== stages[0])) continue; // two beds: one other bed (a and sa vary)
    if (n === 3 && (a === b || sa === sb)) continue;
    const beds = [{ veg, stage: STAGE_FOR[tool] }, { veg: a, stage: sa }, ...(n === 3 ? [{ veg: b, stage: sb }] : [])];
    if (!used.has(gardenKey({ beds }))) options.push(beds);
  }
  if (!options.length) return null;
  const beds = shuffle(options[Math.floor(rand() * options.length)].slice(), rand);
  const step = { kind: 'bed', beds, bed: beds.findIndex((b) => b.veg === veg), tool };
  used.add(gardenKey(step));
  return step;
}
function orderStep(veg, n, rand) {
  const cards = CARDS[n].slice();
  return { kind: 'order', veg, cards, shown: shuffledOut(cards, rand) };
}
/** The kinds in a shuffled order with never the same kind twice in a row. */
function mixed(kinds, rand) {
  for (;;) {
    const out = shuffle(kinds.slice(), rand);
    if (out.every((k, i) => i === 0 || k !== out[i - 1])) return out;
  }
}

/**
 * One round's ROUND_LEN steps: { kind: 'tool', veg, stage }, { kind: 'bed', beds: [{ veg, stage }] (different stages),
 * bed (its index), tool } or { kind: 'order', veg, cards: [LIFE ids in order], shown: [the same, shuffled] }.
 * `veg`: m1's vegetable (fixedRound gives each round its own); else one from the seed.
 */
export function makeRound({ tier, seed, veg = null }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`moestuin: unknown tier ${tier}`);
  const rand = rng(seed);
  const steps = [];
  if (tier === 'm1') {
    const v = VEGGIES.includes(veg) ? veg : VEGGIES[Math.floor(rand() * VEGGIES.length)];
    for (const stage of ['bare', 'sown', 'grown']) steps.push({ kind: 'tool', veg: v, stage });
    const others = shuffle(VEGGIES.filter((x) => x !== v), rand);
    const tools = shuffle(TOOLS.slice(), rand);
    const used = new Set();
    for (const [k, o] of others.entries()) steps.push(bedStep(o, tools[k], t.beds, rand, used)); // two beds: four gardens each, so never all used
    steps.push(orderStep(v, t.cards, rand));
  } else {
    const kinds = tier === 'm2' ? mixed(['tool', 'tool', 'bed', 'bed', 'order', 'order'], rand) : rand() < 0.5 ? ['bed', 'order', 'bed', 'order', 'bed', 'order'] : ['order', 'bed', 'order', 'bed', 'order', 'bed'];
    const per = (n) => {
      // the vegetables of each kind, each different within a kind; together every vegetable at least once
      for (;;) {
        const pick = { tool: shuffle(VEGGIES.slice(), rand).slice(0, n.tool), bed: shuffle(VEGGIES.slice(), rand).slice(0, n.bed), order: shuffle(VEGGIES.slice(), rand).slice(0, n.order) };
        if (new Set([...pick.tool, ...pick.bed, ...pick.order]).size === VEGGIES.length) return pick;
      }
    };
    const count = { tool: 0, bed: 0, order: 0 };
    for (const k of kinds) count[k]++;
    const vegs = per(count);
    // the bed steps' tools and the single beds' stages, all different; every round harvests something (the basket on a
    // grown bed: the pulled-up vegetable, Mark's mail of 26 Dec 2026)
    let tools, stages;
    do {
      tools = shuffle(TOOLS.slice(), rand);
      stages = shuffle(['bare', 'sown', 'grown'], rand);
    } while (!tools.slice(0, count.bed).includes('mand') && !stages.slice(0, count.tool).includes('grown'));
    const at = { tool: 0, bed: 0, order: 0 };
    const gardens = new Set();
    for (const k of kinds) {
      const i = at[k]++;
      if (k === 'tool') steps.push({ kind: 'tool', veg: vegs.tool[i], stage: stages[i] });
      else if (k === 'bed') {
        const b = bedStep(vegs.bed[i], tools[i], t.beds, rand, gardens);
        if (!b) return makeRound({ tier, seed: seed + 7919 }); // every garden for this bed used: another round from the seed
        steps.push(b);
      } else steps.push(orderStep(vegs.order[i], t.cards, rand));
    }
  }
  return { tier, steps };
}

const fixed = new Map();
/** The round with this id ("m2-3"): always the same, or null (also for a retired tier's id). */
export function fixedRound(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= TIERS[tier].rounds) || String(Number(n)) !== n) return null;
  const r = makeRound({ tier, seed: hashSeed(`moestuin:${id}`), veg: tier === 'm1' ? VEGGIES[(Number(n) - 1) % VEGGIES.length] : null });
  fixed.set(id, r);
  return r;
}

/** The id of the round after this one in the menu (the next tier's first after a tier's last), or null. */
export function nextRoundId(id) {
  const [tier, r] = String(id).split('-');
  if (!TIERS[tier]) return null;
  if (Number(r) < TIERS[tier].rounds) return `${tier}-${Number(r) + 1}`;
  const k = TIER_IDS.indexOf(tier);
  return k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
}

/** The right answer of a step: a tool (tool), a bed's index (bed), or the next card (order, after `placed` cards). */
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
 * A choice: { st, right, done (the step is over), counted, again }. order: a card tapped; right when it is the next one,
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
/** The end card's basket: what the round harvested (at most BASKET_MAX), or, when it harvested nothing (a round
 *  without the basket), the round's vegetables, each once. */
export function endBasket(steps, harvested) {
  if (harvested.length) return harvested.slice(0, BASKET_MAX);
  const seen = [];
  for (const s of steps) for (const v of s.beds ? s.beds.map((b) => b.veg) : [s.veg]) if (!seen.includes(v)) seen.push(v);
  return seen;
}
