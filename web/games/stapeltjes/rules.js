// Tegeltjes (id `stapeltjes`): the rules, pure and tested (no DOM). Picture tiles lie in one or two layers. Tap two
// tiles with the same picture to take them away, but only tiles that are free: nothing lies on them (not even a
// bit) and their left or right side is open (no tile of the same layer touches it there). Take them all away.
// The old public-domain tile patience, made small for children: our own layouts, Paartjes' pictures.
//
// Places are in half tiles: a tile at (x, y, z) covers x..x+2 by y..y+2 of layer z. Every deal holds each picture
// exactly once as a pair, and it is built backwards: pairs of free places are taken away from the full layout until
// it is empty (that order is a way to finish), and each pair gets one picture. With one pair per picture, a child
// can never get stuck: taking tiles away only frees others, so the first pair of that order still on the table is
// always free, whatever the child took before (tests/stapeltjes.solvable.test.js plays every age over many seeds by
// random children). `reshuffle` (new pictures over the same places, built backwards again) is a safety net the
// game uses only if no free pair is left, which the tests show never happens.

/** The ages: their layouts (rows of 'x' per layer, moved right by dx and down by dy half tiles) and the pictures. */
const L = (id, layers) => Object.freeze({ id, layers: Object.freeze(layers.map((l) => Object.freeze({ dx: 0, dy: 0, ...l }))) });

const ANIMALS = ['dog', 'cat', 'fish', 'bird', 'turtle', 'elephant'];
const VEHICLES = ['car', 'boat', 'rocket'];
const FRUIT = ['apple', 'banana', 'grapes', 'carrot', 'pear', 'mushroom', 'strawberry', 'cherries', 'lemon', 'melon'];
const MORE = ['sun', 'house', 'flower'];
// Paartjes' friendly shapes (each its own shape and colour), only at 8-10: the big tables get more different pictures
const SHAPES = ['heart', 'star', 'circle', 'triangle', 'square', 'diamond', 'moon', 'cloud', 'drop', 'hexagon'];

export const AGES = Object.freeze({
  // 3-5: one flat layer, six pairs; the pictures children name first (animals, things that ride, three fruits)
  a3: Object.freeze({
    pictures: Object.freeze([...ANIMALS, ...VEHICLES, 'banana', 'grapes', 'strawberry']),
    layouts: Object.freeze([
      L('rijtjes', [{ rows: ['xxxx', 'xxxx', 'xxxx'] }]),
      L('bloem', [{ rows: ['.xx.', 'xxxx', 'xxxx', '.xx.'] }]),
      L('vlinder', [{ rows: ['xx..xx', '.xxxx.', 'xx..xx'] }]),
    ]),
  }),
  // 6-7: two layers, eleven or twelve pairs; the top layer half over the tiles under it (Heuvel), over a bridge's deck
  // (Brug) or up a tower (Toren)
  a6: Object.freeze({
    pictures: Object.freeze([...ANIMALS, ...VEHICLES, ...FRUIT, ...MORE]),
    layouts: Object.freeze([
      L('heuvel', [{ rows: ['xxxx', 'xxxx', 'xxxx', 'xxxx'] }, { dx: 1, dy: 2, rows: ['xxx', 'xxx'] }]),
      L('brug', [{ rows: ['xxxxx', 'xxxxx', 'xx.xx', 'xx.xx'] }, { dx: 1, rows: ['xxxx'] }]),
      L('toren', [{ rows: ['.xx.', 'xxxx', 'xxxx', 'xxxx', 'xxxx'] }, { dx: 2, dy: 3, rows: ['xx', 'xx', 'xx'] }]),
    ]),
  }),
  // 8-10: two layers, sixteen to twenty pairs, from 32 pictures (so a big table looks different every time)
  a8: Object.freeze({
    pictures: Object.freeze([...ANIMALS, ...VEHICLES, ...FRUIT, ...MORE, ...SHAPES]),
    layouts: Object.freeze([
      L('berg', [{ rows: ['xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx'] }, { dx: 2, dy: 1, rows: ['xxxx', 'xxxx'] }]),
      L('kasteel', [{ rows: ['xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx'] }, { dx: 2, dy: 1, rows: ['xxxx', 'x..x', 'xxxx'] }]),
      L('golf', [{ rows: ['.xxxx.', 'xxxxxx', 'xxxxxx', 'xxxxxx', '.xxxx.'] }, { dx: 1, dy: 3, rows: ['xxxxx', 'xxxxx'] }]),
    ]),
  }),
});
export const AGE_IDS = Object.freeze(Object.keys(AGES));
export const ALL_PICTURES = Object.freeze([...ANIMALS, ...VEHICLES, ...FRUIT, ...MORE, ...SHAPES]);

/** The layout of an age with this id, or null. */
export function layoutOf(age, id) {
  return AGES[age]?.layouts.find((l) => l.id === id) ?? null;
}

/** A small seeded random number generator (mulberry32): a seed always gives the same deal. */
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
const pickInt = (rand, n) => Math.floor(rand() * n);
function shuffled(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = pickInt(rand, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The places of a layout: [{ x, y, z }], the bottom layer first, each layer row by row. */
export function places(layout) {
  const out = [];
  layout.layers.forEach((layer, z) => {
    layer.rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        if (ch === 'x') out.push({ x: layer.dx + 2 * c, y: layer.dy + 2 * r, z });
      });
    });
  });
  return out;
}

/** Who blocks whom: per place the places on it, its left and right neighbours, the places under it; and the size. */
export function geometry(pl) {
  const above = pl.map(() => []);
  const under = pl.map(() => []);
  const left = pl.map(() => []);
  const right = pl.map(() => []);
  for (let i = 0; i < pl.length; i++) {
    const a = pl[i];
    for (let j = 0; j < pl.length; j++) {
      if (i === j) continue;
      const b = pl[j];
      const ox = Math.abs(a.x - b.x) < 2;
      const oy = Math.abs(a.y - b.y) < 2;
      // only the layer just above blocks: a tile two layers up always lies on one in between
      if (b.z === a.z + 1 && ox && oy) { above[i].push(j); under[j].push(i); }
      if (b.z === a.z && oy && b.x === a.x - 2) left[i].push(j);
      if (b.z === a.z && oy && b.x === a.x + 2) right[i].push(j);
    }
  }
  return {
    n: pl.length,
    above, under, left, right,
    w: Math.max(...pl.map((p) => p.x)) + 2,
    h: Math.max(...pl.map((p) => p.y)) + 2,
    depth: Math.max(...pl.map((p) => p.z)) + 1,
  };
}

/** True when the tile at i lies there and is free among `on` (a boolean per place). */
export function isFree(i, on, geo) {
  if (!on[i]) return false;
  if (geo.above[i].some((j) => on[j])) return false;
  return !geo.left[i].some((j) => on[j]) || !geo.right[i].some((j) => on[j]);
}

/** The free tiles among `on`. */
export function freeTiles(on, geo) {
  const out = [];
  for (let i = 0; i < geo.n; i++) if (isFree(i, on, geo)) out.push(i);
  return out;
}

/** Every pair of free tiles with the same picture: [[i, j], ...]. */
export function freePairs(on, pics, geo) {
  const free = freeTiles(on, geo);
  const out = [];
  for (let a = 0; a < free.length; a++) {
    for (let b = a + 1; b < free.length; b++) if (pics[free[a]] === pics[free[b]]) out.push([free[a], free[b]]);
  }
  return out;
}

/**
 * An order that takes the tiles at `on` away two free ones at a time ([[i, j], ...]), found at random, or null when
 * `tries` attempts found none. A tile with tiles under it, or with a neighbour that it frees, is taken a bit more
 * often, so the last tiles are seldom one on top of the other.
 */
export function clearingOrder(on, geo, rand, tries = 60) {
  const total = on.filter(Boolean).length;
  for (let t = 0; t < tries; t++) {
    const left = on.slice();
    const order = [];
    let count = total;
    while (count > 0) {
      const free = freeTiles(left, geo);
      if (free.length < 2) break;
      const weight = (i) => 4 * (1 + geo.under[i].filter((j) => left[j]).length + (geo.left[i].some((j) => left[j]) || geo.right[i].some((j) => left[j]) ? 1 : 0));
      // the second of a pair seldom lies right beside the first (a pair side by side is found without looking)
      const near = (i, a) => geo.left[a].includes(i) || geo.right[a].includes(i) || geo.above[a].includes(i) || geo.under[a].includes(i);
      const pickOne = (pool, a = -1) => {
        const ws = pool.map((i) => (a >= 0 && near(i, a) ? 1 : weight(i)));
        let r = pickInt(rand, ws.reduce((s, x) => s + x, 0));
        for (let k = 0; k < pool.length; k++) { r -= ws[k]; if (r < 0) return pool[k]; }
        return pool[pool.length - 1];
      };
      const a = pickOne(free);
      const b = pickOne(free.filter((i) => i !== a), a);
      left[a] = false;
      left[b] = false;
      count -= 2;
      order.push([a, b]);
    }
    if (count === 0) return order;
  }
  return null;
}

/**
 * A deal for an age: the layout (`layoutId`, else one picked by the seed), its places and geometry, a picture per place
 * (each picture exactly one pair) and the order it was built in (a way to finish). The same seed gives the same deal.
 */
export function deal(age, layoutId, seed) {
  const spec = AGES[age] ?? AGES.a3;
  const rand = rng(seed);
  const layout = spec.layouts.find((l) => l.id === layoutId) ?? spec.layouts[pickInt(rand, spec.layouts.length)];
  const pl = places(layout);
  const geo = geometry(pl);
  // built again until the start offers enough pairs to choose from (which tiles pair up is the order's)
  const want = START_PAIRS[age] ?? 2;
  const on = pl.map(() => true);
  let order = null;
  let best = -1;
  for (let tries = 0; tries < 200 && best < want; tries++) {
    const o = clearingOrder(on, geo, rand, 400);
    if (!o) throw new Error(`stapeltjes: layout ${layout.id} cannot be cleared`);
    const n = startPairs(o, on, geo);
    if (n > best) { best = n; order = o; }
  }
  const chosen = shuffled(spec.pictures, rand).slice(0, order.length);
  const pics = new Array(pl.length);
  order.forEach(([a, b], k) => { pics[a] = chosen[k]; pics[b] = chosen[k]; });
  return { age, layout: layout.id, seed: seed >>> 0, places: pl, geo, pics, order };
}

/** How many pairs of `order` are free together at `on`. */
const startPairs = (order, on, geo) => order.filter(([a, b]) => isFree(a, on, geo) && isFree(b, on, geo)).length;

/** At least this many pairs free at the start of a deal, so the first taps seldom meet a partner that is held in (3-5
 *  two: Rijtjes has only six free tiles at the start). */
export const START_PAIRS = Object.freeze({ a3: 2, a6: 3, a8: 3 });

/** True when every quarter of tile i is under a tile of the layer above (the child cannot see its picture). */
export function covered(i, on, geo, pl) {
  const a = pl[i];
  const tops = geo.above[i].filter((j) => on[j]).map((j) => pl[j]);
  if (!tops.length) return false;
  return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([qx, qy]) => tops.some((b) => a.x + qx >= b.x && a.x + qx < b.x + 2 && a.y + qy >= b.y && a.y + qy < b.y + 2));
}

/**
 * The pictures at `on` dealt again over the same places, built backwards like a new deal (each picture keeps its
 * pair). Returns { pics, order } (the new pictures and the order they were built in, the bulb's new way), or null
 * when the places cannot be cleared in pairs. A safety net only.
 */
export function reshuffle(on, pics, geo, seed) {
  const rand = rng(seed);
  const order = clearingOrder(on, geo, rand, 200);
  if (!order) return null;
  // one entry per pair left (a picture twice on the table is one pair; four times, two)
  const count = new Map();
  for (let i = 0; i < geo.n; i++) if (on[i]) count.set(pics[i], (count.get(pics[i]) ?? 0) + 1);
  const left = [];
  for (const [p, c] of count) for (let k = 0; k < c / 2; k++) left.push(p);
  const mixed = shuffled(left, rand);
  const out = pics.slice();
  order.forEach(([a, b], k) => { out[a] = mixed[k]; out[b] = mixed[k]; });
  return { pics: out, order };
}

/** The pair the light bulb shows: the first pair of the deal's own order still on the table (always free). */
export function hintPair(on, pics, geo, order) {
  for (const [a, b] of order) if (on[a] && on[b] && pics[a] === pics[b] && isFree(a, on, geo) && isFree(b, on, geo)) return [a, b];
  return freePairs(on, pics, geo)[0] ?? null;
}

/** Stars count only the light bulb, never time, never a tap on two different pictures. */
export function starsFor(hints) {
  return hints === 0 ? 3 : hints <= 2 ? 2 : 1;
}
