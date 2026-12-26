// Aankleden's catalog and its rules (pure, no DOM; tested in tests/aankleden.test.js and proven in
// tests/aankleden.solvable.test.js): every piece, the slot it takes, and what putting on and taking
// off does. There is no right answer: any piece goes on any friend, in any mix (Mark, 4 Dec 2026:
// "kinderen kunnen hem verschillende broekjes, shirts, jurken of accessoires geven"). Nothing is
// for boys or for girls; the catalog is sorted by kind of clothing only.
//
// One piece per slot: a new piece in a slot takes the old one off. A dress is a top and a bottom
// at once, so it takes off the shirt and the trousers, and a shirt or trousers take off the dress.
// The child's own clothes ("kleur zelf", coloured with Kleurplaten's palette) are pieces like the
// others (`own`), in the slot of their kind.

/** The slots, in the order they are drawn (back to front; art.js follows it). */
export const SLOTS = Object.freeze(['back', 'tail', 'legs', 'dress', 'feet', 'top', 'neck', 'head', 'clip', 'eyes', 'buddy']);

/** What a piece in a slot also takes off. */
const CLASH = Object.freeze({ dress: ['top', 'legs'], top: ['dress'], legs: ['dress'] });

/**
 * The catalog tabs, in order, with the slots they show. A tab's picture is its first piece.
 * `own` lists the pieces to colour yourself.
 */
export const TABS = Object.freeze([
  Object.freeze({ id: 'tops', slots: Object.freeze(['top']) }),
  Object.freeze({ id: 'bottoms', slots: Object.freeze(['legs']) }),
  Object.freeze({ id: 'dresses', slots: Object.freeze(['dress']) }),
  Object.freeze({ id: 'extras', slots: Object.freeze(['head', 'clip', 'neck', 'eyes', 'buddy']) }),
  Object.freeze({ id: 'wings', slots: Object.freeze(['back', 'tail']) }),
  Object.freeze({ id: 'shoes', slots: Object.freeze(['feet']) }),
  Object.freeze({ id: 'own', slots: Object.freeze([]), own: true }),
]);

const item = (id, slot, kind, free = false, own = false, grow = null) => Object.freeze({ id, slot, kind, free, own, grow });

/**
 * Every piece: `id` (its name is `aankleden.item.<id>`), `slot`, `kind` (how art.js draws it),
 * `free` (in the free part). The free ones come first in their tab.
 */
export const ITEMS = Object.freeze([
  // shirts (body-fitted, art.js)
  item('tshirt', 'top', 'garment', true),
  item('streep', 'top', 'garment', true),
  item('trui', 'top', 'garment'),
  item('sterren', 'top', 'garment'),
  item('blouse', 'top', 'garment'),
  // trousers and skirts
  item('broek', 'legs', 'garment', true),
  item('rok', 'legs', 'garment', true),
  item('kort', 'legs', 'garment'),
  item('ruit', 'legs', 'garment'),
  // dresses
  item('jurk', 'dress', 'garment', true),
  item('stippen', 'dress', 'garment'),
  item('feest', 'dress', 'garment'),
  // accessories: on the head, round the neck, on the eyes
  item('haarstrik', 'head', 'accessory', true),
  item('clips', 'clip', 'accessory', true),
  item('kroon', 'head', 'accessory', true),
  item('pet', 'head', 'accessory'),
  item('zonnehoed', 'head', 'accessory'),
  item('bloem', 'clip', 'accessory'),
  item('stropdas', 'neck', 'accessory', true),
  item('strik', 'neck', 'accessory', true),
  item('bril', 'eyes', 'accessory', true),
  item('sjaal', 'neck', 'accessory'),
  item('zonnebril', 'eyes', 'accessory'),
  // wings and tails
  item('vlinder', 'back', 'accessory', true),
  item('poes', 'tail', 'accessory', true),
  item('veren', 'back', 'accessory'),
  item('draak', 'back', 'accessory'),
  item('cape', 'back', 'accessory'),
  item('vos', 'tail', 'accessory'),
  item('dino', 'tail', 'accessory'),
  item('eenhoorn', 'tail', 'accessory'),
  // shoes
  item('gympen', 'feet', 'accessory', true),
  item('laarzen', 'feet', 'accessory'),
  item('sloffen', 'feet', 'accessory'),
  // Groeiend plantje of diertje (flag 'ouders-groeien', groeibeloning.js): what a child grew in the learning games, once
  // it was fully grown on this device (settings.growDone): a sunflower or a tulip as a hair clip, the cactus, the chick or
  // the dragon as a little friend beside the friend. Never bought, never random, never a count: hidden until grown
  // (meta.js isLocked; tabItems leaves it out), then free.
  item('zonnebloemclip', 'clip', 'grow', true, false, 'zonnebloem'),
  item('tulpclip', 'clip', 'grow', true, false, 'tulp'),
  item('cactusmaatje', 'buddy', 'grow', true, false, 'cactus'),
  item('kuikenmaatje', 'buddy', 'grow', true, false, 'kuiken'),
  item('draakmaatje', 'buddy', 'grow', true, false, 'draak'),
  // your own, coloured with Kleurplaten's palette (free: colouring is never locked)
  item('mijnshirt', 'top', 'own', true, true),
  item('mijnbroek', 'legs', 'own', true, true),
  item('mijnjurk', 'dress', 'own', true, true),
]);

export const ITEM_IDS = Object.freeze(ITEMS.map((i) => i.id));
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id) => BY_ID.get(id) || null;
export const FREE_ITEMS = Object.freeze(ITEMS.filter((i) => i.free && !i.grow).map((i) => i.id));
/** The pieces a child grows (Groeiend plantje of diertje): piece id -> the skin that unlocks it. */
export const GROW_PIECES = Object.freeze(Object.fromEntries(ITEMS.filter((i) => i.grow).map((i) => [i.id, i.grow])));
export const OWN_ITEMS = Object.freeze(ITEMS.filter((i) => i.own).map((i) => i.id));

/** The pieces of a tab, free ones first (the catalog's order); a grown piece only when `grown(id)` says it was grown
 *  (none otherwise: never a hint of what could come). */
export function tabItems(tabId, grown = () => false) {
  const tab = TABS.find((x) => x.id === tabId);
  if (!tab) return [];
  const list = tab.own ? ITEMS.filter((i) => i.own) : ITEMS.filter((i) => !i.own && tab.slots.includes(i.slot) && (!i.grow || grown(i.id)));
  return [...list.filter((i) => i.free), ...list.filter((i) => !i.free)].map((i) => i.id);
}

/** The tab a piece is shown in. */
export function tabOf(id) {
  const it = itemById(id);
  if (!it) return null;
  if (it.own) return 'own';
  return TABS.find((x) => x.slots.includes(it.slot))?.id || null;
}

/**
 * An outfit from anything (a save, a transfer): known pieces only, each once, one per slot and
 * no clash (the later piece wins, as if put on in that order). Always a fresh array.
 */
export function cleanOutfit(list) {
  let out = [];
  for (const id of Array.isArray(list) ? list.slice(0, 32) : []) if (typeof id === 'string' && BY_ID.has(id)) out = wear(out, id);
  return out;
}

/**
 * The pieces in a saved outfit that this version does not know (a newer version had them), as they
 * were stored: saved back before the known ones, so a rollback never takes them off and a piece the
 * child puts on here still wins its slot in the newer version (wear() order).
 */
export function unknownPieces(list) {
  return (Array.isArray(list) ? list.slice(0, 32) : []).filter((id) => typeof id === 'string' && KEPT_ID.test(id) && !BY_ID.has(id)).slice(0, KEPT_MAX);
}

/** What a kept id (friend, piece, print) may look like, and how many of each are kept: small, so an
 *  outfit stays well inside cleanOutfit's 32 and the transfer's 16 (transfer.js cleanOption). */
export const KEPT_ID = /^[a-z0-9-]{1,24}$/;
export const KEPT_MAX = 8;

/** Put a piece on: what was in its slot (and what clashes) comes off. Returns a new outfit. */
export function wear(outfit, id) {
  const it = itemById(id);
  if (!it) return outfit.slice();
  const off = new Set([it.slot, ...(CLASH[it.slot] || [])]);
  return [...outfit.filter((x) => x !== id && !off.has(itemById(x)?.slot)), id];
}

/** Take a piece off. Returns a new outfit. */
export function takeOff(outfit, id) {
  return outfit.filter((x) => x !== id);
}

/** A tap on a piece: on when it is off, off when it is on. */
export function toggle(outfit, id) {
  return outfit.includes(id) ? takeOff(outfit, id) : wear(outfit, id);
}

/** What `wear` would take off to put `id` on (for the screen reader's line). */
export function wouldReplace(outfit, id) {
  const it = itemById(id);
  if (!it || outfit.includes(id)) return [];
  const off = new Set([it.slot, ...(CLASH[it.slot] || [])]);
  return outfit.filter((x) => off.has(itemById(x)?.slot));
}

/** The outfit in drawing order (back to front). */
export function inDrawingOrder(outfit) {
  return SLOTS.flatMap((slot) => outfit.filter((id) => itemById(id)?.slot === slot));
}
