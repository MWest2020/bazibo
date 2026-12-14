// Afval sorteren's bins and things, as data (tested in tests/afval.test.js). Mark checks these lists.
//
// The sorting follows the national guidance of Milieu Centraal (milieucentraal.nl, "Afval scheiden",
// checked 1 Dec 2026), the common way in the Netherlands:
//   gft     green bin: fruit and vegetable peels, food scraps, garden waste, tea bags, egg shells
//           (milieucentraal.nl/minder-afval/afval-scheiden/groente-fruit-en-tuinafval-gft/)
//   papier  blue bin: newspapers, cardboard boxes, egg cartons, toilet rolls, a CLEAN pizza box,
//           envelopes (also with a window); never drink cartons
//           (.../afval-scheiden/papier-en-karton/)
//   pmd     orange bin: plastic packaging, metal packaging (tins, aluminium trays) and drink cartons,
//           empty; crisp bags too (foil with a metal layer); never styrofoam, never citrus nets
//           (.../afval-scheiden/plastic-verpakkingen-en-voorwerpen/, .../drinkpakken/)
//   glas    the bottle bank: empty glass jars and bottles; never a drinking glass (other glass, it
//           melts differently: broken, it goes with the rest)
//   rest    grey bin: what fits nowhere else (nappies, chewing gum, styrofoam, a vacuum cleaner bag,
//           a broken drinking glass, a citrus net)
//   winkel  back to the shop: batteries and small electrical things (anything with a plug or a
//           battery) go into the collection box in a supermarket or a DIY shop
//           (.../afval-scheiden/apparaten-en-elektra/)
// Municipalities differ (some sort plastic out of the rest afterwards, "nascheiding", and then PMD
// goes into the grey bin; some put drink cartons with the rest). The game teaches the common way and
// docs/games/afval.md says so. Things whose bin really depends on where you live, or on how dirty
// they are, stay out: no plastic bags, no used tissues, no greasy pizza box, no deposit bottles or
// cans (those go back to the shop for their deposit), no textiles.
//
// Every thing has a tier (the youngest get only things that are plainly what they are), its bin,
// and a name, an article form and a short "why" in both languages (strings.js: afval.item.<id>,
// afval.the.<id>, afval.why.<id>).
//
// More for the youngest (Mark's playtest, 5 Dec 2026: "Weinig variatie in de troep in 'ages 3-5'"),
// behind the release flag `afval-meer` (web/js/release.js): `more` things are asked only with it on;
// `young` things are asked from 3-5 with it on (else from their own tier). Only things a toddler
// cannot sort two ways: peels, food scraps and garden waste; paper and cardboard with nothing else
// on it; glass jars and bottles. While the flag is off the game asks exactly what it did before.

export const BINS = Object.freeze({
  gft: Object.freeze({ colour: '#3f9a4a', dark: '#256b2f' }),
  papier: Object.freeze({ colour: '#3a78c9', dark: '#22508f' }),
  pmd: Object.freeze({ colour: '#f08a2c', dark: '#b45d10' }),
  glas: Object.freeze({ colour: '#2f8f7a', dark: '#1d5f51' }),
  rest: Object.freeze({ colour: '#8a8f99', dark: '#5b5f67' }),
  winkel: Object.freeze({ colour: '#d0504f', dark: '#963231' }),
});
export const BIN_IDS = Object.freeze(Object.keys(BINS));

/**
 * The German rule set (#262; Mark's answer to the digest, 14 Dec 2026), behind the release flag
 * `afval-de` and only while the app speaks German: the same bins by id, as Germany names and colours
 * them, after the Umweltbundesamt's poster "Wir trennen unseren Abfall" (umweltbundesamt.de, version of
 * 23 Mar 2026, docs/games/afval.md) and the dual systems' "Mülltrennung wirkt" table for children
 * (muelltrennung-wirkt.de, 31 Oct 2025):
 *   gft     the Biotonne (brown): kitchen waste (fruit, vegetables, food scraps, tea bags, egg shells)
 *           and garden waste (grass, hedge cuttings)
 *   papier  Altpapier, the blue bin: paper, cardboard, empty paper packaging; never drink cartons
 *   pmd     the Gelbe Tonne / Gelber Sack (yellow): every empty packaging that is not glass or paper,
 *           of plastic, metal (aluminium, tinplate) or composites, drink cartons too. So in Germany a
 *           styrofoam packaging piece and a plastic fruit net are packaging (Gelbe Tonne), where Milieu
 *           Centraal puts them with the rest.
 *   glas    the Altglascontainer: empty glass packaging without a deposit (jars, bottles), never
 *           drinking glasses, crockery or crystal
 *   rest    the Restmüll (grey): what cannot be recycled (nappies, hygiene things)
 *   winkel  back to the shop: batteries into the collection box wherever batteries are sold; small
 *           electrical things (under 25 cm) back to the larger shops that sell them, or the Wertstoffhof
 * Some towns have a Wertstofftonne (packaging and other plastic and metal together): the game teaches the
 * Gelbe Tonne, which every town has, and the doc page says so. Everything else of the list keeps its bin.
 */
export const BINS_DE = Object.freeze({
  ...BINS,
  gft: Object.freeze({ colour: '#8a5a35', dark: '#5a3a1f' }),
  pmd: Object.freeze({ colour: '#f2c81f', dark: '#8a6d00' }),
});
/** Where a thing goes in Germany when that differs from the Dutch bin. */
export const DE_BIN = Object.freeze({ piepschuim: 'pmd', netje: 'pmd' });
/** The texts the German rule set says its own way: `afval.<key>` becomes `afval.de.<key>` (strings.js). */
export const DE_TEXT = Object.freeze([
  'bin.gft', 'bin.pmd', 'not.gft', 'not.pmd', 'how.t1', 'how.t2', 'how.t3',
  ...['piepschuim', 'netje', 'melkpak', 'shampoo', 'yoghurt', 'blik', 'chips', 'bakje', 'jampot', 'appelmoes', 'augurken', 'zaklamp', 'telefoon'].map((id) => `why.${id}`),
]);

/** [id, bin, tier]: the tier is the youngest age it is asked at (1: 3-5, 2: 6-7, 3: 8-10). */
const RAW = [
  ['banaan', 'gft', 1],
  ['klokhuis', 'gft', 1],
  ['bladeren', 'gft', 1],
  ['sinaasappel', 'gft', 1, 'more'],
  ['meloen', 'gft', 1, 'more'],
  ['wortel', 'gft', 1, 'more'],
  ['gras', 'gft', 1, 'more'],
  ['bloemen', 'gft', 2, 'young'],
  ['eierschalen', 'gft', 2],
  ['schillen', 'gft', 2, 'young'],
  ['theezakje', 'gft', 3],
  ['korst', 'gft', 3],
  ['krant', 'papier', 1],
  ['doos', 'papier', 1],
  ['tekening', 'papier', 1],
  ['cornflakes', 'papier', 1, 'more'],
  ['papierzak', 'papier', 1, 'more'],
  ['tijdschrift', 'papier', 1, 'more'],
  ['eierdoos', 'papier', 2],
  ['wcrol', 'papier', 2, 'young'],
  ['pizzadoos', 'papier', 3],
  ['envelop', 'papier', 3],
  ['shampoo', 'pmd', 2],
  ['yoghurt', 'pmd', 2],
  ['melkpak', 'pmd', 2],
  ['blik', 'pmd', 2],
  ['chips', 'pmd', 3],
  ['bakje', 'pmd', 3],
  ['jampot', 'glas', 1],
  ['fles', 'glas', 1],
  ['appelmoes', 'glas', 1, 'more'],
  ['augurken', 'glas', 1, 'more'],
  ['olie', 'glas', 1, 'more'],
  ['potje', 'glas', 2, 'young'],
  ['luier', 'rest', 2],
  ['kauwgom', 'rest', 2],
  ['drinkglas', 'rest', 3],
  ['piepschuim', 'rest', 3],
  ['stofzak', 'rest', 3],
  ['netje', 'rest', 3],
  ['batterij', 'winkel', 3],
  ['zaklamp', 'winkel', 3],
  ['telefoon', 'winkel', 3],
];

export const ITEMS = Object.freeze(
  RAW.map(([id, bin, tier, extra]) => Object.freeze({ id, bin, tier, ...(extra === 'more' ? { more: true } : extra === 'young' ? { young: true } : {}) })),
);
export const ITEM_IDS = Object.freeze(ITEMS.map((it) => it.id));
export const itemById = (id) => ITEMS.find((it) => it.id === id) || null;
/** The bin of a thing: the Dutch one, or with `de` (the German rule set) Germany's. */
export const binOf = (it, de = false) => (de && DE_BIN[it.id]) || it.bin;

/** The youngest tier a thing is asked at: with `afval-meer` on (`more`), a `young` thing from 3-5; a `more` thing never without it (Infinity). */
export function tierOf(it, more = false) {
  if (it.more && !more) return Infinity;
  return more && it.young ? 1 : it.tier;
}

/**
 * The tiers by age, harder by what must be told apart, never by speed:
 *   t1 (3-5)  three bins, things that are plainly what they are
 *   t2 (6-7)  the five bins at home, PMD and the rest too
 *   t3 (8-10) the five bins and the shop, with the tricky ones (a tea bag is gft, a drink carton
 *             and a crisp bag are pmd, a drinking glass is not glass for the bottle bank)
 */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '3-5', n: 1, bins: Object.freeze(['gft', 'papier', 'glas']) }),
  t2: Object.freeze({ age: '6-7', n: 2, bins: Object.freeze(['gft', 'papier', 'pmd', 'glas', 'rest']) }),
  t3: Object.freeze({ age: '8-10', n: 3, bins: Object.freeze(['gft', 'papier', 'pmd', 'glas', 'rest', 'winkel']) }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
