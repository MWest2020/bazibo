// Mijn tuintje's garden and its rules (pure, no DOM; tested in tests/tuintje.test.js and proven in
// tests/tuintje.solvable.test.js): the things a child can put in the garden, where they may stand,
// and what planting, moving and taking away do. There is nothing to win: every thing can be put in,
// moved and taken away again, and the garden is kept on the device.
//
// A place in the garden is x and y in percent of the garden (0-100): x across, y down, the point
// where the thing stands on the lawn (a butterfly: where it flies). The lawn starts at `GROUND_TOP`;
// things further back (a smaller y) are drawn first and a little smaller (`depthScale`).

export const GROUND_TOP = 40; // the horizon, in percent of the garden's height
export const MAX_PLANTS = 32; // a full garden (and what the save can hold: one option of 32 values)
export const MAX_OWN = 6; // flowers of your own ("kleur je bloem")

/** The kinds of flower to colour yourself (their pages are in art.js). */
export const OWN_KINDS = Object.freeze(['tulp', 'madelief', 'bloem']);

/**
 * The tabs of the catalog, in order. `own`: the flowers you colour yourself.
 */
export const TABS = Object.freeze([
  Object.freeze({ id: 'flowers', kinds: Object.freeze(['flower']) }),
  Object.freeze({ id: 'bushes', kinds: Object.freeze(['shrub', 'tree']) }),
  Object.freeze({ id: 'birds', kinds: Object.freeze(['bird']) }),
  Object.freeze({ id: 'animals', kinds: Object.freeze(['animal']) }),
  Object.freeze({ id: 'things', kinds: Object.freeze(['thing']) }),
  Object.freeze({ id: 'own', kinds: Object.freeze([]), own: true }),
]);

const thing = (id, kind, w, h, free = false, extra = {}) => Object.freeze({ id, kind, w, h, free, ...extra });

/**
 * Everything for the garden: `id` (its name `tuintje.item.<id>`), `kind`, its size in garden units
 * (`w` wide, `h` high; the drawing's own frame), `free`. A bird hops now and then, a butterfly
 * flutters, a flower sways (never with reduced motion).
 */
export const ITEMS = Object.freeze([
  thing('tulp', 'flower', 18, 42, true),
  thing('zonnebloem', 'flower', 30, 64, true),
  thing('madelief', 'flower', 18, 34, true),
  thing('roos', 'flower', 20, 40),
  thing('lavendel', 'flower', 22, 36),
  thing('korenbloem', 'flower', 18, 38),
  thing('struik', 'shrub', 52, 36, true),
  thing('appelboom', 'tree', 76, 112, true),
  thing('bessen', 'shrub', 48, 34),
  thing('bloeistruik', 'shrub', 50, 36),
  thing('den', 'tree', 60, 116),
  thing('bloesemboom', 'tree', 80, 108),
  thing('merel', 'bird', 26, 22, true),
  thing('roodborstje', 'bird', 22, 20),
  thing('koolmees', 'bird', 22, 20),
  thing('eend', 'bird', 32, 28),
  thing('egel', 'animal', 34, 22, true),
  thing('konijn', 'animal', 30, 34, true),
  thing('vlinder', 'animal', 30, 24, true, { flies: true }),
  thing('kikker', 'animal', 26, 20),
  thing('slak', 'animal', 28, 18),
  thing('lieveheersbeestje', 'animal', 16, 12),
  thing('eekhoorn', 'animal', 30, 36),
  thing('vijver', 'thing', 64, 20, true),
  thing('bankje', 'thing', 50, 28),
  thing('vogelhuisje', 'thing', 24, 56),
]);

export const ITEM_IDS = Object.freeze(ITEMS.map((i) => i.id));
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const FREE_ITEMS = Object.freeze(ITEMS.filter((i) => i.free).map((i) => i.id));

/** An own flower's id: eigen1 .. eigen6. */
export const OWN_IDS = Object.freeze(Array.from({ length: MAX_OWN }, (_, k) => `eigen${k + 1}`));
export const isOwnId = (id) => OWN_IDS.includes(id);
/** The size of an own flower (all kinds are drawn on the same page). */
export const OWN_SIZE = Object.freeze({ w: 28, h: 38 });

/** A thing (or an own flower: { id, kind: 'own', w, h, free: true }), or null. */
export function itemById(id) {
  if (BY_ID.has(id)) return BY_ID.get(id);
  if (isOwnId(id)) return { id, kind: 'own', ...OWN_SIZE, free: true };
  return null;
}

/** The things of a tab, free ones first. */
export function tabItems(tabId) {
  const tab = TABS.find((x) => x.id === tabId);
  if (!tab || tab.own) return [];
  const list = ITEMS.filter((i) => tab.kinds.includes(i.kind));
  return [...list.filter((i) => i.free), ...list.filter((i) => !i.free)].map((i) => i.id);
}

export function tabOf(id) {
  const it = itemById(id);
  if (!it) return null;
  if (it.kind === 'own') return 'own';
  return TABS.find((x) => x.kinds.includes(it.kind))?.id || null;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Where a thing may stand: on the lawn (a butterfly anywhere in the air over it), never off the edge. */
export function clampSpot(id, x, y) {
  const it = itemById(id);
  const lowY = it?.flies ? 14 : GROUND_TOP + 3;
  return [Math.round(clamp(Number(x) || 0, 4, 96)), Math.round(clamp(Number(y) || 0, lowY, 97))];
}

/** How much smaller a thing is drawn further back on the lawn (1 at the front). */
export function depthScale(y) {
  return 0.72 + (0.28 * clamp(y - GROUND_TOP, 0, 100 - GROUND_TOP)) / (100 - GROUND_TOP);
}

/** Plant a thing at (x, y): a new garden, or null when the garden is full or the thing unknown. */
export function plant(garden, id, x, y) {
  if (!itemById(id) || garden.length >= MAX_PLANTS) return null;
  const [cx, cy] = clampSpot(id, x, y);
  return [...garden, { id, x: cx, y: cy }];
}

/** Move the thing at index i. Returns a new garden. */
export function move(garden, i, x, y) {
  if (!garden[i]) return garden.slice();
  const [cx, cy] = clampSpot(garden[i].id, x, y);
  return garden.map((p, k) => (k === i ? { ...p, x: cx, y: cy } : p));
}

/** Take the thing at index i away. Returns a new garden. */
export function remove(garden, i) {
  return garden.filter((_, k) => k !== i);
}

/** Take away every copy of an own flower (when it is no longer known). */
export function removeAll(garden, id) {
  return garden.filter((p) => p.id !== id);
}

/**
 * A good free place for a new thing (a tap in the catalog plants it there): of a fixed grid of
 * places on the lawn, the one furthest from everything already there (the first such, so the same
 * garden always gives the same place).
 */
export function freeSpot(garden, id) {
  const it = itemById(id);
  const ys = it?.flies ? [24, 32, 50, 64] : [52, 62, 72, 82, 92];
  let best = null;
  let bestD = -1;
  for (const y of ys) {
    for (let x = 12; x <= 88; x += 12.66) {
      const [cx, cy] = clampSpot(id, x, y);
      let d = Infinity;
      for (const p of garden) d = Math.min(d, Math.hypot(p.x - cx, (p.y - cy) * 1.4));
      if (d > bestD + 0.01) {
        bestD = d;
        best = [cx, cy];
      }
    }
  }
  return best;
}

/** The indices of the garden in drawing order: back (smaller y) to front; a butterfly last. */
export function drawOrder(garden) {
  return garden
    .map((p, i) => [i, itemById(p.id)?.flies ? 1000 + p.y : p.y])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map(([i]) => i);
}

/** The garden as the save keeps it: { p0: 'id:x:y', ... } (one option of at most 32 small values). */
export function encode(garden, keep = []) {
  const out = {};
  const all = [...garden.map((p) => `${p.id}:${p.x}:${p.y}`), ...keep];
  all.slice(0, MAX_PLANTS).forEach((v, k) => (out[`p${k}`] = v));
  return out;
}

const PLANT_RE = /^([a-z0-9]{1,24}):(\d{1,3}):(\d{1,3})$/;

/** A garden from anything (a save, a transfer): known things only, in their place, at most MAX_PLANTS. `ownOk(id)`: is this own flower known. */
export function decode(obj, ownOk = () => false) {
  const out = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  const keys = Object.keys(obj)
    .filter((k) => /^p\d{1,2}$/.test(k))
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  for (const k of keys) {
    const m = PLANT_RE.exec(String(obj[k]));
    if (!m) continue;
    const id = m[1];
    if (!BY_ID.has(id) && !(isOwnId(id) && ownOk(id))) continue;
    const [x, y] = clampSpot(id, Number(m[2]), Number(m[3]));
    out.push({ id, x, y });
    if (out.length >= MAX_PLANTS) break;
  }
  return out;
}

/**
 * The things in a saved garden that this version does not know (a newer version planted them), as
 * they were stored: encode() writes them back after the known ones, so going back to an older
 * version (a rollback) never takes them out of the garden. Not drawn, not counted, not moved here.
 */
export function unknownPlants(obj, ownOk = () => false, ownKept = () => false) {
  const out = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const k of Object.keys(obj).filter((key) => /^p\d{1,2}$/.test(key)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))) {
    const m = PLANT_RE.exec(String(obj[k]));
    if (!m || BY_ID.has(m[1]) || ownOk(m[1])) continue;
    // an own flower of a kind this version does not know is kept (ownKept); one without any kind is
    // nobody's (no version can draw it), and its id may be given to a new flower here
    if (isOwnId(m[1]) && !ownKept(m[1])) continue;
    out.push(m[0]);
  }
  return out.slice(0, MAX_PLANTS);
}

/** Own flowers' kinds this version does not know (another id or kind, from a newer version): kept as they are. */
export function unknownOwnKinds(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [id, kind] of Object.entries(obj).slice(0, 16)) {
    if (/^[a-z0-9]{1,24}$/.test(id) && typeof kind === 'string' && /^[a-z0-9]{1,24}$/.test(kind) && !(OWN_IDS.includes(id) && OWN_KINDS.includes(kind))) out[id] = kind;
  }
  return out;
}

/** The own flowers' kinds from anything: { eigen1: 'tulp', ... } for known ids and kinds only. */
export function cleanOwnKinds(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const id of OWN_IDS) if (OWN_KINDS.includes(obj[id])) out[id] = obj[id];
  return out;
}

/** The next free own flower id, or null when there are MAX_OWN. */
export function nextOwnId(kinds) {
  return OWN_IDS.find((id) => !kinds[id]) || null;
}
