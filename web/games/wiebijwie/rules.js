// Wie hoort bij wie?'s rounds and moves, pure (tested in tests/wiebijwie.test.js and tests/wiebijwie.solvable.test.js).
// A pairs game of mothers and their young, alone, without a clock: the cards lie face down; a turn is two cards. A
// mother and her own young: a pair, they stay face up and the child turns two more. Anything else: both are shown a
// moment and turned back (`hide`). Every card is one animal, so a pair is always one mother and one young. Stars count
// the turns (never time): at most twice the pairs three stars, three times two, else one. Nothing can be lost.

export const FAMILIES = Object.freeze([
  Object.freeze({ id: 'koe', mother: 'koe', young: 'kalf' }),
  Object.freeze({ id: 'kip', mother: 'kip', young: 'kuiken' }),
  Object.freeze({ id: 'schaap', mother: 'schaap', young: 'lam' }),
  Object.freeze({ id: 'varken', mother: 'varken', young: 'big' }),
  Object.freeze({ id: 'paard', mother: 'paard', young: 'veulen' }),
  Object.freeze({ id: 'eend', mother: 'eend', young: 'eendje' }),
]);
export const FAMILY_IDS = Object.freeze(FAMILIES.map((f) => f.id));
export const familyOf = (animal) => FAMILIES.find((f) => f.mother === animal || f.young === animal) || null;
export const ANIMALS = Object.freeze(FAMILIES.flatMap((f) => [f.mother, f.young]));

export const ROUNDS_PER_TIER = 6;
/** The ages: how many pairs, and the grid on an upright phone (cols x rows: upright, so the cards are big). */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3', pairs: 3, cols: 2 }),
  t2: Object.freeze({ age: '4', pairs: 4, cols: 2 }),
  t3: Object.freeze({ age: '5', pairs: 6, cols: 3 }),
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

/** A round: its families and the cards (animal ids) in their order, face down. */
export function makeRound({ tier, seed }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`wiebijwie: unknown tier ${tier}`);
  const rand = rng(seed);
  const fams = shuffle(FAMILY_IDS.slice(), rand).slice(0, t.pairs);
  const cards = shuffle(fams.flatMap((id) => {
    const f = FAMILIES.find((x) => x.id === id);
    return [f.mother, f.young];
  }), rand);
  return { tier, families: fams, cards };
}

const fixed = new Map();
/** The round with this id ("t2-4"): always the same, or null. */
export function fixedRound(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const r = makeRound({ tier, seed: hashSeed(`wiebijwie:${id}`) });
  fixed.set(id, r);
  return r;
}

/** A game of a round: every card face down, nothing open, no turns yet. */
export function startGame(round) {
  return { cards: round.cards.map((animal) => ({ animal, found: false })), open: [], turns: 0, over: false };
}

/** May card i be turned over now? */
export const canFlip = (g, i) => !!g.cards[i] && !g.over && g.open.length < 2 && !g.cards[i].found && !g.open.includes(i);
/** Two different families are open: they must be turned back (`hide`) first. */
export const mustHide = (g) => g.open.length === 2;

/**
 * Turn card i over: { game, result } with result 'first', 'pair', 'miss' (call `hide` next), 'over' (the last pair),
 * or null when it may not be turned.
 */
export function flip(g, i) {
  if (!canFlip(g, i)) return { game: g, result: null };
  const open = [...g.open, i];
  if (open.length === 1) return { game: { ...g, open }, result: 'first' };
  const [a, b] = open;
  const turns = g.turns + 1;
  if (familyOf(g.cards[a].animal) === familyOf(g.cards[b].animal)) {
    const cards = g.cards.map((c, k) => (k === a || k === b ? { ...c, found: true } : c));
    const over = cards.every((c) => c.found);
    return { game: { ...g, cards, open: [], turns, over }, result: over ? 'over' : 'pair' };
  }
  return { game: { ...g, open, turns }, result: 'miss' };
}

/** Turn the two open cards of a miss back. */
export const hide = (g) => (mustHide(g) ? { ...g, open: [] } : g);

/** Three stars in at most twice the pairs' turns, two in three times, else one. */
export function starsFor(turns, pairs) {
  if (turns <= pairs * 2) return 3;
  if (turns <= pairs * 3) return 2;
  return 1;
}
