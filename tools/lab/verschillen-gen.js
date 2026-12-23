// Zoek de verschillen (spot the differences), the generator of the lab page (docs/plans/designs-2026-12b.md): pure, no
// DOM, no imports, so the tests run it in Node and the lab page in the browser. It takes one of Verhalen's scenes as
// data ({ bg, items: [[thing, x, y, scale, options]] }, web/games/verhalen/scenes.js) and makes two pictures that differ
// in a few things. Every difference is a change of shape, place, size or presence (an object gone or added, turned the
// other way, opened or closed, moved, bigger or smaller); the one change of colour is always a change of lightness too
// (a thing drawn much darker or lighter), so it still shows in black and white (colour-blind children).
//
// The caller gives `measure(item)`: the box { x, y, w, h } a thing covers on the 400 x 300 page (the lab page measures
// the drawn SVG with getBBox; the tests use a rough table). Nothing floats (scenes.js): a thing that another stands on,
// sits in or is held by is never taken away or moved, and a thing that stands on another never moves.

/** The age bands: how many differences, how big a difference must be (a part of the page), and which kinds. */
export const BANDS = Object.freeze({
  // dress: the scene is first filled up to this many things (the same in both pictures), extra: how big an added thing is
  '3-5': Object.freeze({ count: 3, minArea: 0.03, margin: 22, kinds: Object.freeze(['weg', 'erbij', 'anders']), hit: 30, dress: 5, extra: 1.45 }),
  '6-7': Object.freeze({ count: 5, minArea: 0.012, margin: 14, kinds: Object.freeze(['weg', 'erbij', 'anders', 'verplaatst', 'grootte', 'licht']), hit: 24, dress: 7, extra: 1.1 }),
  '8-10': Object.freeze({ count: 7, minArea: 0.004, margin: 8, kinds: Object.freeze(['weg', 'erbij', 'anders', 'verplaatst', 'grootte', 'licht', 'gespiegeld']), hit: 18, dress: 10, extra: 0.9 }),
});
export const PAGE_W = 400;
export const PAGE_H = 300;
/** A thing drawn lighter or darker covers at least this part of the page (and is never a mark), so the change of
 *  lightness is a big patch in black and white too. */
export const LIGHT_MIN_AREA = 0.02;
/** A tap area is at least this wide and high (page units): 64 of 400 is 51 px on a 320 px wide phone picture. */
export const MIN_HIT = 64;
/** At most this many differences on the same kind of thing (three clouds is a dull puzzle). */
export const MAX_SAME_THING = 2;
/** At most this many of one kind in a puzzle, so a puzzle is not seven missing things. */
export const MAX_PER_KIND = Object.freeze({ weg: 3, erbij: 3, anders: 2, verplaatst: 2, grootte: 2, licht: 1, gespiegeld: 2 });

/** Things with no weight (scenes.js MARKS), copied: they need nothing under them. */
const MARKS = new Set(['cloud', 'sparkles', 'notes', 'heart', 'love', 'zzz', 'bulb', 'confetti', 'wind', 'rumble', 'shake', 'stomp', 'speed', 'rain', 'sand', 'garland', 'dream', 'water', 'sling']);
/** Effect marks (motion lines, a shake): too thin to find and not a "thing"; never part of a difference. */
const EFFECTS = new Set(['wind', 'rumble', 'shake', 'stomp', 'speed', 'rain', 'sand', 'water', 'sling', 'dream', 'zzz']);
/** Loose little marks (a sky of sparkles, confetti, notes): only ever gone or added, never moved, resized or tinted, so a
 *  difference is a thing a child can name. */
const LOOSE = new Set(['sparkles', 'confetti', 'notes', 'heart', 'love', 'bulb']);
/** Things that look the same mirrored: turning them is no difference. */
const SYMMETRIC = new Set(['cloud', 'sparkles', 'confetti', 'heart', 'love', 'bulb', 'tree', 'bush', 'stones', 'pot', 'potOpen', 'box', 'table', 'lily', 'house', 'hole', 'web', 'cakes', 'riceball', 'finish', 'startLine', 'jar', 'bowl', 'dish', 'sack', 'icon', 'notes']);
/** A second look of a thing, a change of shape (never of colour only): options to set, or another thing in its place. */
const OTHER_LOOK = Object.freeze({
  box: (o) => ({ ...o, open: !o.open }),
  pot: () => ['potOpen', {}],
  potOpen: () => ['pot', {}],
  lily: (o) => ({ ...o, flower: o.flower === false }),
  tree: (o) => ({ ...o, kind: o.kind === 'pine' ? 'round' : 'pine' }),
  net: () => ['netOpen', {}],
  netOpen: () => ['net', {}],
  stones: () => ['pebble', {}],
});
/** What may be added: [thing, where, scale range]. 'ground' on the near ground, 'sky' above it. */
const EXTRAS = Object.freeze([
  ['bush', 'ground', [0.6, 0.9]],
  ['tree', 'ground', [0.5, 0.7], { kind: 'round' }],
  ['tree', 'ground', [0.5, 0.7], { kind: 'pine' }],
  ['stones', 'ground', [0.45, 0.7]],
  ['acorn', 'ground', [0.9, 1.2]],
  ['frog', 'ground', [0.55, 0.75], { pose: 'sit' }],
  ['mouse', 'ground', [0.55, 0.7]],
  ['cloud', 'sky', [0.6, 0.9]],
  ['sparkles', 'sky', [0.8, 1.1]],
]);
/** The near ground's top edge per background, read from FLOORS' first point of each 'ground' path (scenes.js); none =
 *  nothing is added on the ground. A thing is added a little below it, so its feet are inside the region. */
export function groundTop(floors) {
  const tops = (floors || []).filter(([k, r]) => k === 'ground' && typeof r === 'string').map(([, r]) => {
    const m = /^M\s*(-?\d+)[ ,](-?\d+)/.exec(r);
    return m && Number(m[1]) <= 0 ? Number(m[2]) : null; // only a region that starts at the page's left edge runs across it
  }).filter((v) => v != null);
  return tops.length ? Math.max(...tops) : null;
}

/** A seeded random in [0, 1) (mulberry32): the same seed, the same puzzle. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const grow = (b, m) => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (b, m = 4) => b.x >= m && b.y >= m && b.x + b.w <= PAGE_W - m && b.y + b.h <= PAGE_H - m;
const area = (b) => b.w * b.h;
const union = (a, b) => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
/** A box grown round its middle to at least `min` wide and high. */
const atLeast = (b, min) => {
  const w = Math.max(b.w, min);
  const h = Math.max(b.h, min);
  return { x: b.x - (w - b.w) / 2, y: b.y - (h - b.h) / 2, w, h };
};
const copy = (it) => [it[0], it[1], it[2], it[3] ?? 1, { ...(it[4] || {}) }];

/**
 * Two pictures with `band.count` differences, or null when this scene cannot hold them.
 * scene: { bg, items }; floors: FLOORS[scene.bg]; measure(item) => { x, y, w, h }.
 * Returns { a: { bg, items }, b: { bg, items }, diffs: [{ kind, side, boxes: [box...], hit: box }] }: `side` is the
 * picture that was changed ('a' or 'b'), `boxes` where the difference is in either picture (two for a moved thing),
 * `hit` the area a tap counts in (the boxes grown by the band's hit margin, in both pictures).
 */
export function makePuzzle(scene, floors, measure, bandId, seed) {
  const band = BANDS[bandId];
  if (!band) throw new Error(`no band ${bandId}`);
  const rand = rng(seed);
  const minArea = band.minArea * PAGE_W * PAGE_H;
  const ground = groundTop(floors);
  const hasSky = scene.bg !== 'burrow' && scene.bg !== 'burrowDark' && scene.bg !== 'room' && scene.bg !== 'kitchen' && scene.bg !== 'warmroom';
  // an extra thing at a random place; for the dressing only things on the ground and clouds (a sky full of sparkles is noise)
  const extraAt = (dress = false) => {
    const opts = EXTRAS.filter(([thing, where]) => (where === 'ground' ? ground != null : hasSky && (!dress || thing === 'cloud')));
    if (!opts.length) return null;
    const [thing, where, [s0, s1], o = {}] = pick(opts, rand);
    const s = (s0 + rand() * (s1 - s0)) * band.extra;
    const x = 30 + rand() * (PAGE_W - 60);
    const y = where === 'ground' ? ground + 12 + rand() * Math.max(0, PAGE_H - ground - 30) : 40 + rand() * 60;
    return [thing, Math.round(x), Math.round(y), Math.round(s * 100) / 100, { ...o }];
  };
  // dressing: the same extra things in both pictures, so a scene with few things still holds the differences; drawn
  // before the scene's own things (behind them), placed where they cover none of them
  const dressing = [];
  const own = scene.items.map((it) => grow(measure(it), 6));
  for (let n = 0; n < 40 && scene.items.length + dressing.length < band.dress; n++) {
    const it = extraAt(true);
    if (!it) break;
    const bx = grow(measure(it), 6);
    if (inside(bx) && ![...own, ...dressing.map((d) => grow(measure(d), 6))].some((o) => overlaps(o, bx))) dressing.push(it);
  }
  const base = [...dressing, ...scene.items].map(copy);
  const named = new Set(base.map((it) => it[4].by).filter(Boolean));
  const boxes = base.map((it) => measure(it));
  const taken = []; // the boxes of the differences so far, grown by the margin
  const counts = {};
  const diffs = [];
  const a = base.map(copy);
  const b = base.map(copy);
  const used = new Set();
  const free = (box) => inside(box) && !taken.some((t) => overlaps(t, box));
  // a box clear of every thing of the scene too (for a thing that is added or moved there)
  const clear = (box) => free(box) && !boxes.some((bx, k) => !used.has(`gone${k}`) && overlaps(grow(bx, 4), box));
  const ok = (kind) => band.kinds.includes(kind) && (counts[kind] || 0) < MAX_PER_KIND[kind];
  const sameThing = {};
  const add = (kind, side, bxs, thing) => {
    const hits = bxs.map((bx) => atLeast(grow(bx, band.hit), MIN_HIT));
    for (const bx of bxs) taken.push(grow(bx, band.margin));
    counts[kind] = (counts[kind] || 0) + 1;
    sameThing[thing] = (sameThing[thing] || 0) + 1;
    diffs.push({ kind, side, boxes: bxs, hits, hit: hits.slice(1).reduce(union, hits[0]) });
  };
  // an effect mark (zzz, motion lines) belongs to the thing it is drawn by: that thing never changes, or the mark would
  // hang in the air over nothing
  const effects = base.map((it, k) => (EFFECTS.has(it[0]) ? grow(boxes[k], 30) : null)).filter(Boolean);
  const hasEffect = (k) => effects.some((e) => overlaps(e, boxes[k]));
  const sideOf = () => (rand() < 0.5 ? 'a' : 'b');

  const tries = [];
  for (let k = 0; k < base.length; k++) for (const kind of band.kinds) if (kind !== 'erbij') tries.push([kind, k]);
  for (let n = 0; n < band.count * 8; n++) tries.push(['erbij', -1]);
  for (const [kind, k] of shuffle(tries, rand)) {
    if (diffs.length >= band.count) break;
    if (!ok(kind)) continue;
    if (kind === 'erbij') {
      const it = extraAt();
      if (!it) continue;
      const box = measure(it);
      if (area(box) < minArea || !clear(box)) continue;
      const side = sideOf();
      if ((sameThing[it[0]] || 0) >= MAX_SAME_THING) continue;
      (side === 'a' ? a : b).push(it);
      add(kind, side, [box], it[0]);
      continue;
    }
    const it = base[k];
    const [thing] = it;
    const o = it[4];
    if (used.has(k) || EFFECTS.has(thing) || (LOOSE.has(thing) && kind !== 'weg') || hasEffect(k)) continue;
    if ((sameThing[thing] || 0) >= MAX_SAME_THING) continue;
    const box = boxes[k];
    if (area(box) < minArea || !free(box)) continue;
    const side = sideOf();
    const pic = side === 'a' ? a : b;
    if (kind === 'weg') {
      if (named.has(thing) || o.by) continue; // something stands on it, or it stands on something: it stays
      pic[k] = null;
      used.add(k).add(`gone${k}`);
      add(kind, side, [box], thing);
    } else if (kind === 'anders') {
      const f = OTHER_LOOK[thing];
      if (!f || named.has(thing)) continue;
      const r = f(o);
      const other = Array.isArray(r) ? [r[0], it[1], it[2], it[3], { ...o, ...r[1] }] : [thing, it[1], it[2], it[3], r];
      const box2 = measure(other);
      if (!inside(box2) || taken.some((t) => overlaps(t, box2))) continue;
      pic[k] = other;
      used.add(k);
      add(kind, side, [union(box, box2)], thing);
    } else if (kind === 'gespiegeld') {
      if (SYMMETRIC.has(thing) || MARKS.has(thing) || named.has(thing)) continue;
      const flipped = [thing, it[1], it[2], it[3], { ...o, flip: !o.flip }];
      const box2 = measure(flipped);
      if (!inside(box2) || taken.some((t) => overlaps(t, box2))) continue;
      pic[k] = flipped;
      used.add(k);
      add(kind, side, [union(box, box2)], thing);
    } else if (kind === 'licht') {
      // only a solid thing of some size: a lighter or darker sparkle or confetti hardly shows in black and white
      if (MARKS.has(thing) || area(box) < LIGHT_MIN_AREA * PAGE_W * PAGE_H) continue;
      // always darker: a lighter pale thing (a white cloud, a pale bird) can vanish in black and white
      pic[k] = [thing, it[1], it[2], it[3], { ...o, tint: 'dark' }];
      used.add(k);
      add(kind, side, [box], thing);
    } else if (kind === 'grootte') {
      if (named.has(thing) || o.by || o.in) continue;
      const f = rand() < 0.5 ? 0.72 : 1.32;
      const moved = [thing, it[1], it[2], Math.round(it[3] * f * 100) / 100, { ...o }];
      const box2 = measure(moved);
      if (!inside(box2) || taken.some((t) => overlaps(t, box2))) continue;
      pic[k] = moved;
      used.add(k);
      add(kind, side, [union(box, box2)], thing);
    } else if (kind === 'verplaatst') {
      if (named.has(thing) || o.by || o.on) continue;
      let done = false;
      for (const dx of shuffle([-90, -70, -55, 55, 70, 90], rand)) {
        const moved = [thing, it[1] + dx, it[2], it[3], { ...o }];
        const box2 = measure(moved);
        used.add(`gone${k}`); // its own old place does not block its new one
        if (clear(box2) && !overlaps(grow(box2, 4), box)) {
          pic[k] = moved;
          used.add(k);
          add(kind, side, [box, box2], thing);
          done = true;
          break;
        }
        used.delete(`gone${k}`);
      }
      if (!done) continue;
    }
  }
  if (diffs.length < band.count) return null;
  return { a: { bg: scene.bg, items: a.filter(Boolean) }, b: { bg: scene.bg, items: b.filter(Boolean) }, diffs, dressed: dressing.length };
}

/** Which difference a tap at (x, y) on either picture finds (page coordinates), or -1. Found ones are skipped. */
export function hitAt(puzzle, x, y, found = new Set()) {
  let best = -1;
  let bestD = Infinity;
  puzzle.diffs.forEach((d, i) => {
    if (found.has(i)) return;
    for (const h of d.hits) {
      if (x < h.x || y < h.y || x > h.x + h.w || y > h.y + h.h) continue;
      const dd = (x - (h.x + h.w / 2)) ** 2 + (y - (h.y + h.h / 2)) ** 2;
      if (dd < bestD) {
        bestD = dd;
        best = i;
      }
    }
  });
  return best;
}

/** A puzzle for a band from a list of scenes, trying scene after scene (seeded) until one holds it. */
export function puzzleFrom(scenes, floorsOf, measure, bandId, seed) {
  const rand = rng(seed ^ 0x9e3779b9);
  const ids = shuffle(Object.keys(scenes), rand);
  for (const id of ids) {
    for (let t = 0; t < 6; t++) {
      const p = makePuzzle(scenes[id], floorsOf(scenes[id].bg), measure, bandId, (seed * 31 + t * 7919) >>> 0);
      if (p) return { id, ...p };
    }
  }
  return null;
}
