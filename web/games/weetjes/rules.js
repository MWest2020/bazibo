// Weetjeskaarten (Fact cards): the rules, pure. Which cards a child sees today, and which this week.
//
// A finite stack a day, never a feed (Mark's #370, from the research on his mail of 12 Dec 2026: "Ipv
// doomscrollen ... maar dan goed uitgewerkt"): the stack is chosen from the date on the device alone, with no
// server and nothing saved about the child. Everyone of the same age band gets the same stack on the same day.
// After the last card: "Klaar voor vandaag", one small thing to do, and no button for more.
//
// Within a round of the 30 cards no card comes back: a round is 10 days for 3-5 (3 a day) and 6 days for 6-7 and
// 8-10 (5 a day). Each round is a fresh order (seeded by the round and the age band), and a round never starts
// with a card of the day before.

/** The age bands: the cards a day, and which texts a card shows (cards.js). */
export const AGES = Object.freeze({
  t1: Object.freeze({ age: '3-5', perDay: 3 }),
  t2: Object.freeze({ age: '6-7', perDay: 5 }),
  t3: Object.freeze({ age: '8-10', perDay: 5 }),
});
export const AGE_IDS = Object.freeze(Object.keys(AGES));

/** How many days "Kaarten van deze week" looks back: today and the six days before. */
export const WEEK_DAYS = 7;

/** A small seeded random (mulberry32): the same seed, the same numbers, on every device. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** The day number of a date on this device's own calendar (its local year, month and day), so a stack
 *  changes at the child's midnight, not at midnight in Greenwich. */
export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
}

const ageIndex = (age) => Math.max(0, AGE_IDS.indexOf(age));

/** The plain order of round `round` for an age band: every card once (Fisher-Yates on the seeded random). */
function plainOrder(ids, round, age) {
  const rand = mulberry32((round + 1) * 7919 + ageIndex(age) * 104729 + 17);
  const out = ids.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The order of round `round`: the plain order, with any card of the round before's last day that would come on
 *  this round's first day swapped with one from the middle of the round (never from its last day, so the round
 *  after can still read this round's last day from the plain order). Every card stays once in a round. */
export function roundOrder(ids, round, age, n) {
  const order = plainOrder(ids, round, age);
  const per = Math.floor(ids.length / n);
  const before = plainOrder(ids, round - 1, age).slice((per - 1) * n, per * n);
  let m = n; // the next middle place to swap with
  for (let i = 0; i < n; i++) {
    if (!before.includes(order[i])) continue;
    while (m < (per - 1) * n && before.includes(order[m])) m++;
    if (m >= (per - 1) * n) break; // cannot happen with 30 cards (at least 20 in the middle)
    [order[i], order[m]] = [order[m], order[i]];
    m++;
  }
  return order;
}

/** The stack of a day (`day`: dayNumber) for an age band: `perDay` card ids, none of them shown the day before. */
export function dailyStack(ids, day, age) {
  const n = (AGES[age] || AGES.t1).perDay;
  const per = Math.floor(ids.length / n); // days in a round
  const d = Math.floor(day);
  const round = Math.floor(d / per);
  const k = d - round * per; // the day within its round
  return roundOrder(ids, round, age, n).slice(k * n, k * n + n);
}

/** The cards of the last WEEK_DAYS days (today first), each once: "Kaarten van deze week" (full version). */
export function weekCards(ids, day, age) {
  const out = [];
  for (let k = 0; k < WEEK_DAYS; k++) for (const id of dailyStack(ids, day - k, age)) if (!out.includes(id)) out.push(id);
  return out;
}

/** The small thing to do after today's stack ("Klaar voor vandaag"): one of `count`, by the day. */
export const doTask = (day, count) => ((Math.floor(day) % count) + count) % count;
