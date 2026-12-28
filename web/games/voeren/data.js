// Dieren voeren's animals and their food, as data (tested in tests/voeren.test.js). Everyday farm knowledge, kept to
// what is plainly true and never hangs on a detail: `own` is what the animal is fed on a farm, `never` only food that
// is plainly not its food. A question offers one `own` food and only `never` foods beside it (or, the other way round,
// one animal whose `own` it is and only animals whose `never` it is), so there is always exactly one right answer.
// Nothing is ever hungry: the food goes into the animal's trough (the dog's and the cat's: their bowl) and the animal is
// glad; at 4-5 the right animal eats it, glad (Mark's accept test of 27 Dec 2026).
// Mark checks this list (as Keukentje's). `unit` is the food a child counts into the trough at 5-7.

export const ANIMALS = Object.freeze({
  koe: Object.freeze({ own: Object.freeze(['gras', 'hooi']), never: Object.freeze(['koekje', 'vis']), unit: 'gras' }),
  schaap: Object.freeze({ own: Object.freeze(['gras', 'hooi']), never: Object.freeze(['koekje', 'vis']), unit: 'gras' }),
  paard: Object.freeze({ own: Object.freeze(['hooi', 'wortel', 'appel']), never: Object.freeze(['koekje', 'vis']), unit: 'appel' }),
  konijn: Object.freeze({ own: Object.freeze(['wortel', 'hooi', 'gras']), never: Object.freeze(['koekje', 'vis']), unit: 'wortel' }),
  kip: Object.freeze({ own: Object.freeze(['graan']), never: Object.freeze(['koekje', 'hooi']), unit: 'korrel' }),
  eend: Object.freeze({ own: Object.freeze(['graan']), never: Object.freeze(['koekje', 'hooi']), unit: 'korrel' }),
  hond: Object.freeze({ own: Object.freeze(['koekje']), never: Object.freeze(['hooi', 'gras']), unit: 'koekje' }),
  kat: Object.freeze({ own: Object.freeze(['vis']), never: Object.freeze(['hooi', 'gras']), unit: 'vis' }),
});
export const ANIMAL_IDS = Object.freeze(Object.keys(ANIMALS));
/** The farm's dog and cat eat from their own bowl, not from the trough (Mark's accept test of 27 Dec 2026): which one. */
export const BOWLS = Object.freeze({ hond: 'dog', kat: 'cat' });
/** The foods a child gives (the counted unit `korrel` is one grain of `graan`). */
export const FOODS = Object.freeze(['gras', 'hooi', 'wortel', 'appel', 'graan', 'koekje', 'vis']);
/** The unit counted into the trough: its food (for the line "Ja, de kip eet graag graan"). */
export const UNIT_FOOD = Object.freeze({ gras: 'gras', appel: 'appel', wortel: 'wortel', korrel: 'graan', koekje: 'koekje', vis: 'vis' });
export const UNITS = Object.freeze(Object.keys(UNIT_FOOD));

/** The tiers: which animals, what kind of question, the ages. */
export const TIERS = Object.freeze({
  // which food for this animal? one own and two never
  t1: Object.freeze({ age: '3-4', kind: 'food', animals: Object.freeze(['koe', 'kip', 'hond', 'kat', 'schaap', 'konijn']), options: 3 }),
  // who eats this? one animal and two that never do
  t2: Object.freeze({ age: '4-5', kind: 'animal', animals: Object.freeze(ANIMAL_IDS), options: 3 }),
  // count: "Geef de kip 3 korrels." from a pile with another food mixed in, then Klaar
  t3: Object.freeze({ age: '5-7', kind: 'count', animals: Object.freeze(ANIMAL_IDS), min: 2, max: 6 }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
