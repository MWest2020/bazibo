// Speelplek's places and their rules (pure, no DOM; tested in tests/speelplek.test.js). Free play: no goal,
// no score, no timer, nothing to win or lose. The child moves Blokje, Bol, Punt and the things of a place,
// opens and closes what opens (a fridge, a wardrobe, a door), turns lamps on and off, and puts things
// where they belong (food on a plate or in the fridge, a flower in a pot, a hat on a friend). Everything
// stays where the child left it (saved on the device; speelplek.js).
//
// A place is W x H units (the scene's viewBox). A thing stands on its foot point (x, y): the middle of its
// bottom edge. A thing let go lands on the nearest surface below it (a floor, a table top, the bed), or
// goes into the holder it was let go on (a plate, a pot, a friend's head, an open fridge). A thing in a
// holder moves with it; a thing in a closed cupboard is out of sight until it is opened again.

export const W = 400;
export const H = 440;
export const FRIENDS = Object.freeze(['blokje', 'bol', 'punt']);
export const MAX_THINGS = 24; // per place; the save keeps one place in one option of at most 32 values

/**
 * What each kind of movable thing is: its size in units (w wide, h high), and what it holds (`accepts`:
 * kinds; `slots`: where they sit, relative to its foot point). A friend holds one hat on its head
 * (speelplek.js draws it at the friend's head, `HAT_ON`).
 */
export const KINDS = Object.freeze({
  friend: Object.freeze({ w: 56, h: 70, accepts: Object.freeze(['hat']), slots: Object.freeze([[0, -70]]) }),
  hat: Object.freeze({ w: 38, h: 38 }),
  food: Object.freeze({ w: 30, h: 30 }),
  plate: Object.freeze({ w: 46, h: 12, accepts: Object.freeze(['food']), slots: Object.freeze([[-10, -3], [10, -3]]) }),
  // a basket takes food, and on the farm an egg or a vegetable too ('speelplek-boerderij'; the street has neither)
  basket: Object.freeze({ w: 52, h: 30, accepts: Object.freeze(['food', 'egg', 'veg']), slots: Object.freeze([[-14, -12], [0, -14], [14, -12]]) }),
  cup: Object.freeze({ w: 20, h: 22 }),
  pot: Object.freeze({ w: 28, h: 24, accepts: Object.freeze(['plant']), slots: Object.freeze([[0, -18]]) }),
  plant: Object.freeze({ w: 20, h: 40 }),
  toy: Object.freeze({ w: 28, h: 28 }),
  animal: Object.freeze({ w: 32, h: 30 }),
  letter: Object.freeze({ w: 28, h: 20 }),
  // the farm ('speelplek-boerderij'): its animals (drawn by farm-art.js), eggs, hay and vegetables
  beast: Object.freeze({ w: 60, h: 46 }),
  bird: Object.freeze({ w: 30, h: 30 }),
  egg: Object.freeze({ w: 14, h: 16 }),
  hay: Object.freeze({ w: 46, h: 28 }),
  veg: Object.freeze({ w: 24, h: 32 }),
});

/** What opens and closes (or turns on and off) and stays where it is. `holds`: it holds things (`hides`: only seen while open). */
export const FIXED_KINDS = Object.freeze(['fridge', 'wardrobe', 'door', 'lamp', 'tap', 'curtain', 'shed', 'mailbox', 'car', 'streetlamp', 'awning', 'barn', 'henhouse', 'patch', 'tractor']);

const thing = (id, kind, x, y, extra = {}) => Object.freeze({ id, kind, x, y, ...extra });
const fixed = (id, kind, box, extra = {}) => Object.freeze({ id, kind, box: Object.freeze(box), ...extra });
const holds = (accepts, slots, hides = true) => Object.freeze({ accepts: Object.freeze(accepts), slots: Object.freeze(slots.map((s) => Object.freeze(s))), hides });

/**
 * The places. `surfaces`: [y, x0, x1], where a thing can stand (the floor first). `fixed`: what stays put
 * (`box`: [x, y, w, h]). `things`: what the child can move, where it starts (`on`, `slot`: in a holder).
 * Free: the house. The full version adds the garden and the street, and the farm (`flag`: shown only while its
 * release flag 'speelplek-boerderij' is on; speelplek.js). A fixed thing that `moves` (the tractor) stands that many
 * units further while it is "open" (driven to the other side), and so does whatever it holds (boxOf, resolve).
 */
export const SCENES = Object.freeze([
  Object.freeze({
    id: 'huis',
    free: true,
    surfaces: Object.freeze([
      [420, 24, 376], // the ground floor
      [230, 24, 376], // upstairs
      [352, 94, 168], // the kitchen counter
      [362, 198, 292], // the table
      [196, 36, 150], // the bed
      [152, 172, 248], // the windowsill
    ].map((s) => Object.freeze(s))),
    fixed: Object.freeze([
      fixed('koelkast', 'fridge', [28, 296, 64, 124], { holds: holds(['food', 'cup', 'plate'], [[45, 346], [75, 346], [45, 404], [75, 404]]) }),
      fixed('kraan', 'tap', [118, 318, 30, 34]),
      fixed('voordeur', 'door', [332, 316, 44, 104]),
      fixed('lamp', 'lamp', [300, 330, 30, 90]),
      fixed('kast', 'wardrobe', [276, 108, 84, 122], { holds: holds(['hat', 'toy', 'food', 'cup'], [[298, 158], [338, 158], [298, 226], [338, 226]]) }),
      fixed('gordijn', 'curtain', [172, 92, 76, 58]),
    ]),
    things: Object.freeze([
      thing('blokje', 'friend', 186, 230),
      thing('bol', 'friend', 110, 196),
      thing('punt', 'friend', 176, 420),
      thing('bord', 'plate', 226, 362),
      thing('appel', 'food', 0, 0, { on: 'bord', slot: 0 }),
      thing('banaan', 'food', 0, 0, { on: 'koelkast', slot: 0 }),
      thing('kaas', 'food', 0, 0, { on: 'koelkast', slot: 2 }),
      thing('brood', 'food', 0, 0, { on: 'koelkast', slot: 1 }),
      thing('beker', 'cup', 272, 362),
      thing('pot', 'pot', 234, 152),
      thing('tulp', 'plant', 0, 0, { on: 'pot', slot: 0 }),
      thing('pet', 'hat', 0, 0, { on: 'kast', slot: 0 }),
      thing('kroon', 'hat', 240, 230),
      thing('bal', 'toy', 316, 420),
      thing('beer', 'toy', 62, 196),
    ]),
  }),
  Object.freeze({
    id: 'tuin',
    free: false,
    surfaces: Object.freeze([
      [420, 4, 396], // the lawn
      [372, 232, 320], // the bench
    ].map((s) => Object.freeze(s))),
    fixed: Object.freeze([
      fixed('schuur', 'shed', [16, 236, 120, 184], { holds: holds(['toy', 'pot', 'plant', 'hat', 'animal'], [[46, 360], [104, 360], [46, 416], [104, 416]]) }),
      fixed('sproeier', 'tap', [142, 372, 34, 48]),
      fixed('brievenbus', 'mailbox', [364, 330, 30, 90], { holds: holds(['letter'], [[379, 364]]) }),
      fixed('tuinlamp', 'lamp', [200, 330, 22, 90]),
    ]),
    things: Object.freeze([
      thing('blokje', 'friend', 262, 372),
      thing('bol', 'friend', 248, 420),
      thing('punt', 'friend', 100, 420),
      thing('pot', 'pot', 304, 372),
      thing('zonnebloem', 'plant', 0, 0, { on: 'pot', slot: 0 }),
      thing('pot2', 'pot', 186, 420),
      thing('madelief', 'plant', 0, 0, { on: 'schuur', slot: 1 }),
      thing('gieter', 'toy', 0, 0, { on: 'schuur', slot: 2 }),
      thing('bal', 'toy', 384, 420),
      thing('zonnehoed', 'hat', 346, 420),
      thing('egel', 'animal', 0, 0, { on: 'schuur', slot: 0 }),
      thing('konijn', 'animal', 0, 0, { on: 'schuur', slot: 3 }),
      thing('brief', 'letter', 0, 0, { on: 'brievenbus', slot: 0 }),
    ]),
  }),
  Object.freeze({
    id: 'straat',
    free: false,
    surfaces: Object.freeze([
      [420, 4, 396], // the pavement
      [338, 22, 142], // the stall's crates
    ].map((s) => Object.freeze(s))),
    fixed: Object.freeze([
      fixed('luifel', 'awning', [16, 236, 132, 44]),
      fixed('auto', 'car', [160, 312, 160, 108], { holds: holds(['friend'], [[214, 372], [270, 372]], false) }),
      fixed('lantaarn', 'streetlamp', [334, 190, 30, 230]),
      fixed('brievenbus', 'mailbox', [368, 330, 26, 90], { holds: holds(['letter'], [[381, 368]]) }),
    ]),
    things: Object.freeze([
      thing('blokje', 'friend', 40, 420),
      thing('bol', 'friend', 150, 420),
      thing('punt', 'friend', 0, 0, { on: 'auto', slot: 1 }),
      thing('mand', 'basket', 82, 338),
      thing('appel', 'food', 0, 0, { on: 'mand', slot: 0 }),
      thing('aardbei', 'food', 38, 338),
      thing('banaan', 'food', 126, 338),
      thing('tomaat', 'food', 0, 0, { on: 'mand', slot: 2 }),
      thing('haarstrik', 'hat', 300, 420),
      thing('pet', 'hat', 0, 0, { on: 'blokje', slot: 0 }),
      thing('bal', 'toy', 340, 420),
      thing('brief', 'letter', 0, 0, { on: 'brievenbus', slot: 0 }),
    ]),
  }),
  // the farm (Mark's mail of 26 Dec 2026: "Vrije speelplek: boerderij."; release flag 'speelplek-boerderij'): a barn
  // with hay (the pig and Punt inside), the meadow with the sheep and the cow, a hen, the henhouse with a chick and eggs,
  // a vegetable patch with its watering can and a basket, and a tractor (Blokje at the wheel) that drives over and back
  Object.freeze({
    id: 'boerderij',
    free: false,
    flag: 'speelplek-boerderij',
    surfaces: Object.freeze([
      [420, 4, 396], // the yard
      [306, 136, 396], // the meadow behind it
      [404, 162, 300], // the vegetable patch's soil
    ].map((s) => Object.freeze(s))),
    fixed: Object.freeze([
      fixed('stal', 'barn', [6, 196, 124, 224], { holds: holds(['beast', 'bird', 'hay', 'friend'], [[48, 418], [94, 418], [46, 322], [92, 322]]) }),
      // the watering can at the end of the patch: a tap and it waters the vegetables (the patch's soil is a surface)
      fixed('moestuin', 'patch', [132, 372, 28, 48]),
      fixed('kippenhok', 'henhouse', [322, 326, 72, 94], { holds: holds(['bird', 'egg'], [[338, 390], [358, 390], [378, 390]]) }),
      fixed('trekker', 'tractor', [148, 198, 140, 108], { holds: holds(['friend'], [[184, 274]], false), moves: Object.freeze([64, 0]) }),
    ]),
    things: Object.freeze([
      thing('blokje', 'friend', 0, 0, { on: 'trekker', slot: 0 }),
      thing('bol', 'friend', 46, 420),
      thing('punt', 'friend', 0, 0, { on: 'stal', slot: 3 }),
      thing('koe', 'beast', 366, 306),
      thing('schaap', 'beast', 314, 306),
      thing('varken', 'beast', 0, 0, { on: 'stal', slot: 1 }),
      thing('kip', 'bird', 382, 420),
      thing('kuiken', 'bird', 0, 0, { on: 'kippenhok', slot: 0 }),
      thing('hooi', 'hay', 0, 0, { on: 'stal', slot: 2 }),
      thing('mandje', 'basket', 280, 404),
      thing('ei1', 'egg', 0, 0, { on: 'kippenhok', slot: 1, art: 'ei' }),
      thing('ei2', 'egg', 0, 0, { on: 'kippenhok', slot: 2, art: 'ei' }),
      thing('wortel', 'veg', 186, 404),
      thing('kool', 'veg', 234, 404),
      thing('pompoen', 'veg', 0, 0, { on: 'mandje', slot: 1 }),
      thing('zonnehoed', 'hat', 0, 0, { on: 'blokje', slot: 0 }),
    ]),
  }),
]);

export const SCENE_IDS = Object.freeze(SCENES.map((s) => s.id));
export const FREE_SCENES = Object.freeze(SCENES.filter((s) => s.free).map((s) => s.id));
export const sceneById = (id) => SCENES.find((s) => s.id === id) || null;

/** A thing or a fixed thing of a place, by id, or null. */
export const thingOf = (scene, id) => scene.things.find((t) => t.id === id) || null;
export const fixedOf = (scene, id) => scene.fixed.find((f) => f.id === id) || null;
export const sizeOf = (scene, id) => KINDS[thingOf(scene, id)?.kind] || { w: 20, h: 20 };

/** What holds things, and how: { accepts, slots, hides, fixed }, or null. */
export function holderOf(scene, id) {
  const f = fixedOf(scene, id);
  if (f) return f.holds ? { ...f.holds, fixed: true } : null;
  const k = KINDS[thingOf(scene, id)?.kind];
  return k?.accepts ? { accepts: k.accepts, slots: k.slots, hides: false, fixed: false } : null;
}

/** Where a fixed thing stands now: its box, moved by `moves` while it is open (the tractor driven over). */
export function boxOf(f, open = false) {
  if (!f?.moves || !open) return f?.box;
  return Object.freeze([f.box[0] + f.moves[0], f.box[1] + f.moves[1], f.box[2], f.box[3]]);
}

/** How far a fixed holder stands from its own box now ([dx, dy]): what it holds moves with it. */
const shiftOf = (scene, st, id) => {
  const f = fixedOf(scene, id);
  return f?.moves && st.open?.[id] ? f.moves : [0, 0];
};

/** Can this fixed thing be opened and closed (turned on and off)? Every one can. */
export const togglable = (scene, id) => !!fixedOf(scene, id);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Keep a thing's foot point inside the place: never off the edge, never above the top. */
export function clampSpot(scene, id, x, y) {
  const half = sizeOf(scene, id).w / 2;
  return [Math.round(clamp(Number(x) || 0, half + 2, W - half - 2)), Math.round(clamp(Number(y) || 0, 8, H - 4))];
}

/** The surfaces under x: [y, x0, x1] with x0 <= x <= x1. */
const under = (scene, x) => scene.surfaces.filter(([, x0, x1]) => x >= x0 && x <= x1);

/**
 * Where a thing let go at (x, y) lands: the nearest surface at or below y under x (a thing let go under
 * every surface, which cannot happen inside the place, stands on the lowest one there). Returns [x, y].
 */
export function land(scene, id, x, y) {
  const [x0, cy] = clampSpot(scene, id, x, y);
  const floor = scene.surfaces[0];
  const cx = Math.min(floor[2], Math.max(floor[1], x0)); // never beside the floor (outside the house's walls)
  const list = under(scene, cx);
  const below = list.filter(([sy]) => sy >= cy - 3).sort((a, b) => a[0] - b[0]);
  const s = below[0] || list.sort((a, b) => b[0] - a[0])[0] || scene.surfaces[0];
  return [cx, s[0]];
}

/** The next surface above (`dir` -1) or below (+1) the one at y, under x; null when there is none (the keyboard's up and down). */
export function nextSurface(scene, x, y, dir) {
  const list = under(scene, x).map(([sy]) => sy);
  const pick = dir < 0 ? list.filter((sy) => sy < y - 2).sort((a, b) => b - a) : list.filter((sy) => sy > y + 2).sort((a, b) => a - b);
  return pick.length ? pick[0] : null;
}

/** A new state of a place, as it starts: every thing where its place says, everything closed and off. */
export function startState(scene) {
  const things = {};
  for (const t of scene.things) {
    const [x, y] = land(scene, t.id, t.x, t.y);
    things[t.id] = t.on ? { x: 0, y: 0, on: t.on, slot: t.slot } : { x, y, on: null, slot: 0 };
  }
  const open = {};
  for (const f of scene.fixed) open[f.id] = false;
  const st = { things, open };
  // a thing in a holder keeps a place of its own too, for when its holder is gone (a newer save)
  const r = resolve(scene, st);
  for (const t of scene.things) if (t.on) Object.assign(things[t.id], { x: r[t.id].x, y: r[t.id].y });
  return st;
}

/**
 * Where every thing is now: { id: { x, y, hidden, parent, depth } }. A thing in a holder stands in its
 * slot (and is hidden while a holder that hides is closed, or while its holder is hidden); a broken chain
 * (an unknown holder, a loop) leaves a thing where it was kept.
 */
export function resolve(scene, st) {
  const out = {};
  const visit = (id, seen) => {
    if (out[id]) return out[id];
    const s = st.things[id];
    const free = { x: s?.x ?? 0, y: s?.y ?? 0, hidden: false, parent: null, depth: 0 };
    if (!s?.on || seen.has(id) || seen.size > 4) return (out[id] = free);
    const h = holderOf(scene, s.on);
    const slot = h?.slots[s.slot];
    if (!h || !slot || !h.accepts.includes(thingOf(scene, id)?.kind)) return (out[id] = free);
    if (h.fixed) {
      const closed = h.hides && !st.open[s.on];
      const [dx, dy] = shiftOf(scene, st, s.on);
      return (out[id] = { x: slot[0] + dx, y: slot[1] + dy, hidden: closed, parent: s.on, depth: 1 });
    }
    const p = visit(s.on, new Set([...seen, id]));
    return (out[id] = { x: p.x + slot[0], y: p.y + slot[1], hidden: p.hidden, parent: s.on, depth: p.depth + 1 });
  };
  for (const t of scene.things) visit(t.id, new Set());
  return out;
}

/** Is `id` inside `holder` (directly or deeper)? */
export function isInside(scene, st, id, holder) {
  let cur = st.things[holder]?.on;
  for (let k = 0; cur && k < 6; k++) {
    if (cur === id) return true;
    cur = st.things[cur]?.on;
  }
  return false;
}

/** The slots of a holder that are taken (by anything but `except`). */
function taken(st, holder, except) {
  const out = new Set();
  for (const [id, s] of Object.entries(st.things)) if (id !== except && s.on === holder) out.add(s.slot);
  return out;
}

/** The box a holder takes a thing on, in units: [x0, y0, x1, y1] (a little bigger than it is, for small fingers). */
export function dropBox(scene, st, id, r = resolve(scene, st)) {
  const f = fixedOf(scene, id);
  if (f) {
    const b = boxOf(f, !!st.open?.[id]);
    return [b[0], b[1], b[0] + b[2], b[1] + b[3]];
  }
  const k = sizeOf(scene, id);
  const p = r[id];
  const pad = 10;
  return [p.x - k.w / 2 - pad, p.y - k.h - pad, p.x + k.w / 2 + pad, p.y + pad];
}

/**
 * The holder a thing let go at (x, y) goes into, with its slot: { holder, slot }, or null. Only a holder
 * that takes this kind, can be seen, is open (when it hides what it holds), has room, and is not the thing
 * itself or inside it. A thing that can be moved comes before a fixed one (a plate on the table, not the
 * fridge behind it); then the nearest.
 */
export function targetAt(scene, st, id, x, y) {
  const kind = thingOf(scene, id)?.kind;
  if (!kind) return null;
  const r = resolve(scene, st);
  const ids = [...scene.things.map((t) => t.id), ...scene.fixed.map((f) => f.id)];
  let best = null;
  for (const hid of ids) {
    if (hid === id) continue;
    const h = holderOf(scene, hid);
    if (!h || !h.accepts.includes(kind)) continue;
    if (!h.fixed && (r[hid].hidden || isInside(scene, st, id, hid))) continue;
    if (h.fixed && h.hides && !st.open[hid]) continue;
    const [x0, y0, x1, y1] = dropBox(scene, st, hid, r);
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const used = taken(st, hid, id);
    const [dx, dy] = h.fixed ? shiftOf(scene, st, hid) : [0, 0];
    const at = (slot) => (h.fixed ? [slot[0] + dx, slot[1] + dy] : [r[hid].x + slot[0], r[hid].y + slot[1]]);
    let slot = -1;
    let d = Infinity;
    h.slots.forEach((s, k) => {
      if (used.has(k)) return;
      const [sx, sy] = at(s);
      const dk = Math.hypot(sx - x, sy - y);
      if (dk < d) {
        d = dk;
        slot = k;
      }
    });
    if (slot < 0) continue;
    const rank = (h.fixed ? 1e6 : 0) + Math.hypot((x0 + x1) / 2 - x, (y0 + y1) / 2 - y);
    if (!best || rank < best.rank) best = { holder: hid, slot, rank };
  }
  return best && { holder: best.holder, slot: best.slot };
}

/**
 * Let a thing go at (x, y): into the holder there, else on the surface below. Returns { state, holder }
 * (the holder it went into, or null). Whatever the thing holds goes with it.
 */
export function dropAt(scene, st, id, x, y) {
  if (!st.things[id]) return { state: st, holder: null };
  const tg = targetAt(scene, st, id, x, y);
  const things = { ...st.things };
  if (tg) {
    const r = resolve(scene, { ...st, things: { ...things, [id]: { ...things[id], on: tg.holder, slot: tg.slot } } });
    things[id] = { x: r[id].x, y: r[id].y, on: tg.holder, slot: tg.slot };
    return { state: { ...st, things }, holder: tg.holder };
  }
  const [lx, ly] = land(scene, id, x, y);
  things[id] = { x: lx, y: ly, on: null, slot: 0 };
  return { state: { ...st, things }, holder: null };
}

/** Put a thing into a holder (the picked thing, then a tap or Enter on a holder): { state, holder }, or null when it does not fit there. */
export function putInto(scene, st, id, holder) {
  const h = holderOf(scene, holder);
  const kind = thingOf(scene, id)?.kind;
  if (!h || !kind || !st.things[id] || !h.accepts.includes(kind) || holder === id) return null;
  if (h.fixed && h.hides && !st.open[holder]) return null;
  if (!h.fixed && (isInside(scene, st, id, holder) || resolve(scene, st)[holder].hidden)) return null;
  const used = taken(st, holder, id);
  const slot = h.slots.findIndex((_, k) => !used.has(k));
  if (slot < 0) return null;
  const things = { ...st.things, [id]: { ...st.things[id], on: holder, slot } };
  const r = resolve(scene, { ...st, things });
  things[id] = { x: r[id].x, y: r[id].y, on: holder, slot };
  return { state: { ...st, things }, holder };
}

/** A keyboard step: left or right (`dx` units, on the surface it is on or the one below), up or down to the next surface. */
export function step(scene, st, id, key) {
  const s = st.things[id];
  if (!s) return st;
  const p = resolve(scene, st)[id];
  let { x, y } = p;
  if (key === 'left' || key === 'right') {
    x += key === 'left' ? -12 : 12;
    [x, y] = land(scene, id, x, y);
  } else {
    const ny = nextSurface(scene, x, y, key === 'up' ? -1 : 1);
    if (ny === null) {
      if (!s.on) return st;
    } else y = ny;
    [x, y] = land(scene, id, x, y);
  }
  return { ...st, things: { ...st.things, [id]: { x, y, on: null, slot: 0 } } };
}

/** Open or close (turn on or off) a fixed thing. */
export function toggle(scene, st, id) {
  if (!fixedOf(scene, id)) return st;
  return { ...st, open: { ...st.open, [id]: !st.open[id] } };
}

/**
 * The order things are drawn in, back to front: the lower a thing stands the further in front, a thing
 * in a holder just in front of its holder (a hat on its friend, an apple on its plate).
 */
export function drawOrder(scene, st) {
  const r = resolve(scene, st);
  const key = (id) => {
    let root = id;
    for (let k = 0; k < 6 && r[root]?.parent && st.things[r[root].parent]; k++) root = r[root].parent;
    return [r[root].y, root, r[id].depth];
  };
  return scene.things
    .map((t) => t.id)
    .sort((a, b) => {
      const [ya, ra, da] = key(a);
      const [yb, rb, db] = key(b);
      return ya - yb || (ra < rb ? -1 : ra > rb ? 1 : 0) || da - db;
    });
}

// ---------- the save ----------

const SPOT_RE = /^(\d{1,3}):(\d{1,3})(?::([a-z0-9]{1,16}):(\d))?$/;

/** A place as the save keeps it: { id: 'x:y' or 'x:y:holder:slot', ... } (one option of at most 32 small values). */
export function encode(scene, st, keep = {}) {
  const out = {};
  for (const t of scene.things) {
    const s = st.things[t.id];
    if (s) out[t.id] = s.on ? `${s.x}:${s.y}:${s.on}:${s.slot}` : `${s.x}:${s.y}`;
  }
  // then what a newer version kept, while there is room (this version's own things are never pushed out)
  for (const [k, v] of Object.entries(keep)) if (Object.keys(out).length < 32 && !Object.hasOwn(out, k)) out[k] = v;
  return out;
}

/** What a newer version kept in a place that this one does not know: written back as it was. */
export function unknownEntries(scene, raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const known = new Set(scene.things.map((t) => t.id));
  for (const [k, v] of Object.entries(raw).slice(0, 32)) if (!known.has(k) && /^[a-z0-9]{1,24}$/.test(k) && typeof v === 'string' && v.length <= 64) out[k] = v;
  return out;
}

/**
 * A place from anything (a save, a transfer): every thing of the place, where it was kept when that is
 * sound, else where it starts. A holder that is unknown, takes another kind, has no such slot, or whose
 * slot another thing has already, leaves the thing on the surface under its kept spot. `open`: { id: true }.
 */
export function decode(scene, raw, open = {}) {
  const st = startState(scene);
  for (const f of scene.fixed) st.open[f.id] = open?.[f.id] === true;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return st;
  const kept = {};
  for (const t of scene.things) {
    const m = SPOT_RE.exec(typeof raw[t.id] === 'string' ? raw[t.id] : '');
    if (m) kept[t.id] = { x: Number(m[1]), y: Number(m[2]), on: m[3] || null, slot: m[4] ? Number(m[4]) : 0 };
  }
  const start = st.things;
  st.things = {};
  // every thing first stands free: where it was kept (on the surface there), else where it starts
  for (const t of scene.things) {
    const p = kept[t.id] || start[t.id];
    const [x, y] = land(scene, t.id, p.x, p.y);
    st.things[t.id] = { x, y, on: null, slot: 0 };
  }
  // then into their holders: the kept ones first, then the ones that start in one; a slot is taken once
  const want = [...scene.things.filter((t) => kept[t.id]?.on).map((t) => [t.id, kept[t.id]]), ...scene.things.filter((t) => !kept[t.id] && start[t.id].on).map((t) => [t.id, start[t.id]])];
  for (const [id, p] of want) {
    const h = holderOf(scene, p.on);
    if (!h || p.on === id || !h.accepts.includes(thingOf(scene, id).kind) || !h.slots[p.slot] || taken(st, p.on, id).has(p.slot)) continue;
    const things = { ...st.things, [id]: { ...st.things[id], on: p.on, slot: p.slot } };
    if (isInside(scene, { things }, id, id)) continue; // a loop: never (no holder holds its own kind), but never trusted either
    st.things = things;
  }
  // a thing in a holder keeps its spot there too (for a save of a version that does not know that holder)
  const r = resolve(scene, st);
  for (const [id, s] of Object.entries(st.things)) if (s.on) st.things[id] = { ...s, x: Math.round(r[id].x), y: Math.round(r[id].y) };
  return st;
}

/** The open (and on) fixed things of a place, as the save keeps them: { id: true }. */
export function encodeOpen(scene, st, keep = {}) {
  const out = {};
  for (const f of scene.fixed) if (st.open[f.id]) out[f.id] = true;
  for (const [k, v] of Object.entries(keep)) if (Object.keys(out).length < 32 && !Object.hasOwn(out, k)) out[k] = v;
  return out;
}

/** Open entries this version does not know (a newer version's): kept as they are. */
export function unknownOpen(scene, raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const known = new Set(scene.fixed.map((f) => f.id));
  for (const [k, v] of Object.entries(raw).slice(0, 32)) if (!known.has(k) && /^[a-z0-9]{1,24}$/.test(k) && v === true) out[k] = true;
  return out;
}
