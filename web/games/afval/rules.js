// Afval sorteren's rounds and what a choice means, pure (tested in tests/afval.test.js).
// A round is ROUND_LEN things to sort, picked from the tier's things (never one twice, every bin of
// the tier at least once where there are enough, the newest things of the tier at least half of an
// older child's round). A choice is right (the thing goes in) or not (it bounces back with a short
// line, that bin is greyed for this thing, a mistake is counted once per thing); after MAX_TRIES the
// right bin glows. Stars count mistakes only, never time.
import { ITEMS, TIERS, TIER_IDS, itemById, tierOf, binOf } from './items.js';

export const ROUNDS_PER_TIER = 6;
export const ROUND_LEN = 6;
export const MAX_TRIES = 2;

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

/** The things a tier may ask: up to its age, into its bins. `more`: the release flag `afval-meer`;
 *  `de`: the German rule set (`afval-de` while the app speaks German; items.js). */
export function itemsFor(tier, more = false, de = false) {
  const t = TIERS[tier];
  return ITEMS.filter((it) => tierOf(it, more) <= t.n && t.bins.includes(binOf(it, de)));
}

/**
 * Is thing `it` new at `tier`? Its own tier; with `afval-meer` on (`more`) a `young` thing is new at
 * 3-5 too, and stays new at its own tier, so 6-7 keeps the same new things as without the flag.
 */
export function isFresh(it, tier, more = false) {
  const n = TIERS[tier].n;
  return it.tier === n || (n === 1 && tierOf(it, more) === 1);
}

/**
 * The things of one round: { tier, items: [id] }. The same tier and seed give the same round. Every
 * bin of the tier is in it (t3: the five at home and, in every round, the shop); from t2 on at least
 * half are things new at that tier; never one thing twice.
 */
export function makeRound({ tier, seed, shown = null, more = false, de = false }) {
  const t = TIERS[tier];
  if (!t) throw new Error(`afval: unknown tier ${tier}`);
  const rand = rng(seed);
  const fresh = (it) => isFresh(it, tier, more); // new at this tier
  // things not shown yet in this tier's rounds first (the menu's rounds go round all of them)
  const pool = shuffle(itemsFor(tier, more, de).slice(), rand).sort((a, b) => (shown ? shown.has(a.id) - shown.has(b.id) : 0));
  const picked = [];
  const take = (it) => {
    if (it && !picked.includes(it) && picked.length < ROUND_LEN) picked.push(it);
  };
  // one of every bin first (the newest kind of thing for that bin when there is one)
  for (const bin of shuffle(t.bins.slice(), rand)) {
    const own = pool.filter((it) => binOf(it, de) === bin);
    take(own.find(fresh) || own[0]);
  }
  // then the tier's own things until they are at least half, then anything
  const want = t.n > 1 ? Math.ceil(ROUND_LEN / 2) : 0;
  for (const it of pool) if (fresh(it) && picked.filter(fresh).length < want) take(it);
  for (const it of pool) take(it);
  return { tier, items: shuffle(picked, rand).map((it) => it.id) };
}

const fixed = new Map();
/**
 * The round with this id ("t2-4"): its seed comes from the id, so it is always the same, and it
 * prefers the things the tier's rounds before it did not show yet, so the menu's rounds together
 * show every thing of the tier (tested).
 */
export function fixedRound(id, more = false, de = false) {
  const key = `${id}|${more ? 1 : 0}|${de ? 'de' : ''}`;
  if (fixed.has(key)) return fixed.get(key);
  const [tier, n] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(n) >= 1 && Number(n) <= ROUNDS_PER_TIER)) return null;
  const shown = new Set();
  for (let k = 1; k < Number(n); k++) {
    for (const x of fixedRound(`${tier}-${k}`, more, de).items) shown.add(x);
    if (shown.size >= itemsFor(tier, more, de).length) shown.clear(); // all shown: go round again
  }
  const r = makeRound({ tier, seed: hashSeed(`afval:${id}`), shown, more, de });
  fixed.set(key, r);
  return r;
}

/**
 * The child puts thing `id` into `bin`. Returns { right, why }: `why` is the line's key: the thing's
 * own reason when right; when not, the line names the bin that was tried.
 */
export function judge(id, bin, de = false) {
  const it = itemById(id);
  if (!it) return { right: false, why: null };
  if (binOf(it, de) === bin) return { right: true, why: `afval.why.${id}` };
  return { right: false, why: `afval.not.${bin}` };
}

/** Three stars without a mistake, two with one or two, one with more. */
export function starsFor(mistakes) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

/** The state of one thing being sorted: the bins tried (greyed), and whether the right one glows. */
export function startThing() {
  return { tried: [], help: false };
}

export function tryBin(st, id, bin, de = false) {
  const r = judge(id, bin, de);
  if (r.right) return { st, ...r, counted: false };
  if (st.tried.includes(bin)) return { st, ...r, counted: false, again: true };
  const tried = [...st.tried, bin];
  return { st: { tried, help: tried.length >= MAX_TRIES }, ...r, counted: st.tried.length === 0 };
}
