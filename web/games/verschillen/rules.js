// Zoek de verschillen (Spot the Difference): the rules, pure, no DOM (tests/verschillen.test.js,
// tests/verschillen.solvable.test.js). Built from the lab page's generator of the design round of 23 Dec 2026
// (tools/lab/verschillen-gen.js, docs/plans/designs-2026-12b.md), with the gaps of that page closed: the keep-out areas
// of each background (places.js), added and moved things only where the background has ground (or sky, for a cloud),
// and a moved thing always lands in another fifth of the picture (so the keyboard and screen-reader buttons, which name
// where a thing is, tell the two places apart).
//
// A puzzle takes one of Verhalen's scenes as data ({ bg, items: [[thing, x, y, scale, options]] },
// web/games/verhalen/scenes.js) and makes two pictures that differ in a few things. Every difference is a change of
// presence, shape, place, size or orientation (a thing gone or added, another look of it, moved, bigger or smaller,
// turned the other way); the one change of "colour" is a change of lightness (a big solid thing drawn much darker), from
// 6-7 only and at most one a puzzle (Mark's defaults of #529), so it shows in black and white too: never colour only.
//
// The caller gives `measure(item)`: the box { x, y, w, h } a thing covers on the 400 x 300 page (the game measures the
// drawn SVG with getBBox; the tests use a rough table). Nothing floats (scenes.js): a thing that another stands on, sits
// in or is held by is never taken away, moved or resized, and a thing that stands on another never changes at all.
import { FLOORS, MARKS as SCENE_MARKS, AFLOAT, FAR_SCALE } from '../verhalen/scenes.js';
import { surface, keepOut, NO_SKY } from './places.js';

export const AGE_IDS = Object.freeze(['a3', 'a6', 'a8']);
/** The age range of each band (Leeftijden, ages.js tagAges). */
export const RANGE = Object.freeze({ a3: '3-5', a6: '6-7', a8: '8-10' });

/**
 * The age bands: how many differences (`count`), how big a difference must be (`minArea`, a part of the page), how far
 * apart (`margin`), which kinds, how much a tap area is grown (`hit`), how many things a scene is filled up to first
 * (`dress`, the same in both pictures) and how big an added thing is (`extra`).
 */
export const BANDS = Object.freeze({
  a3: Object.freeze({ count: 3, minArea: 0.03, margin: 22, kinds: Object.freeze(['weg', 'erbij', 'anders']), hit: 30, dress: 5, extra: 1.45 }),
  a6: Object.freeze({ count: 5, minArea: 0.012, margin: 14, kinds: Object.freeze(['weg', 'erbij', 'anders', 'verplaatst', 'grootte', 'licht']), hit: 24, dress: 7, extra: 1.1 }),
  a8: Object.freeze({ count: 7, minArea: 0.004, margin: 8, kinds: Object.freeze(['weg', 'erbij', 'anders', 'verplaatst', 'grootte', 'licht', 'gespiegeld']), hit: 18, dress: 10, extra: 0.9 }),
});
export const KINDS = Object.freeze(['weg', 'erbij', 'anders', 'verplaatst', 'grootte', 'licht', 'gespiegeld']);
export const PAGE_W = 400;
export const PAGE_H = 300;
/** A thing drawn darker covers at least this part of the page (and is never a mark): a big patch in black and white. */
export const LIGHT_MIN_AREA = 0.02;
/** How much darker (CSS brightness, verschillen.css `.vd-dark`). */
export const DARK = 0.55;
/** A tap area is at least this wide and high (page units): 64 of 400 is 51 px on a 320 px wide picture. */
export const MIN_HIT = 64;
/** At most this many differences on the same kind of thing (three clouds is a dull puzzle). */
export const MAX_SAME_THING = 2;
/** At most this many of one kind in a puzzle, so a puzzle is not seven missing things; darker at most once (#529). */
export const MAX_PER_KIND = Object.freeze({ weg: 3, erbij: 3, anders: 2, verplaatst: 2, grootte: 2, licht: 1, gespiegeld: 2 });
/** The picture in fifths from left to right, the words the buttons use for where a thing is (`column`). */
export const COLUMNS = 5;
/** How often a scene is tried with another seed before the next scene is tried. */
export const TRIES = 6;
/** A thing's feet may sit this far above the edge they stand on (the outlines are round), as in Verhalen's lint. */
const SINK = 6;

/** Things with no weight (scenes.js MARKS): they need nothing under them. */
const MARKS = new Set(SCENE_MARKS);
/** Effect marks (motion lines, a shake, the zzz): too thin to find and not a "thing"; never part of a difference. */
export const EFFECTS = new Set(['wind', 'rumble', 'shake', 'stomp', 'speed', 'rain', 'sand', 'water', 'sling', 'dream', 'zzz']);
/** Loose little marks (sparkles, confetti, notes, a heart): only ever gone or added, never moved, resized or darker. */
const LOOSE = new Set(['sparkles', 'confetti', 'notes', 'heart', 'love', 'bulb']);
/** Things drawn from the side, so turned the other way they clearly face the other way (people, frogs and mice are
 *  drawn from the front: turned, they hardly change; measured in grey by the smoke part verschillen_grey). */
const MIRRORS = new Set(['hare', 'tortoise', 'bird', 'fox', 'horse', 'dog', 'cat', 'elephant', 'heron', 'stork', 'raven', 'lion', 'parrot', 'toucan', 'sturgeon', 'cow', 'hen', 'boat', 'ship', 'guitar']);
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
  // people: waving, or not (an arm up is a change of shape); a pose of the story (pointing, arms up) waves. Not the
  // mice: a mouse's little hand changed too few pixels to find (the smoke part verschillen_grey)
  folk: (o) => ({ ...o, pose: wavesNot(o.pose) }),
  person: (o) => ({ ...o, pose: wavesNot(o.pose) }),
});
/** The poses a person can swap for waving (the others belong to what the story shows: holding, sitting, pulling). */
const SWAPS_POSE = Object.freeze({ folk: [undefined, 'stand', 'wave', 'up', 'point'], person: [undefined, 'stand', 'wave', 'up', 'point'] });
function wavesNot(pose) {
  return pose === 'wave' ? undefined : 'wave';
}
/** Things never drawn darker: a hole's front edge is a patch of grass (darker, the patch shows as a dark box), and
 *  the water's own marks are drawn in the water's colours. */
const NOT_DARKER = new Set(['hole', 'mousehole', 'hillDoor', 'splash', 'ripples', 'reflection', 'stream', 'sandbank', 'bridge']);
/** What may be added: [thing, where, scale range, options]. 'ground' on the near ground, 'sky' above it. */
const EXTRAS = Object.freeze([
  ['bush', 'ground', [0.6, 0.9]],
  ['tree', 'ground', [0.5, 0.7], { kind: 'round' }],
  ['tree', 'ground', [0.5, 0.7], { kind: 'pine' }],
  ['stones', 'ground', [0.45, 0.7]],
  ['acorn', 'ground', [0.9, 1.2]],
  ['frog', 'ground', [0.55, 0.75], { pose: 'sit' }],
  ['mouse', 'ground', [0.55, 0.7]],
  ['lily', 'water', [0.6, 0.9]],
  ['boat', 'water', [0.45, 0.6]],
  ['cloud', 'sky', [0.6, 0.9]],
  ['sparkles', 'sky', [0.8, 1.1]],
]);

/** Backgrounds with a river, a harbour or a lake wide enough for an added little boat. */
const BOAT_WATERS = Object.freeze(['river', 'harbour', 'lake']);

/** The near ground's top edge per background: the highest point of a 'ground' region running across the page. */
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
export function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const grow = (b, m) => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
export const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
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
/** The fifth of the picture (0 left to 4 right) the middle of a box is in. */
export const column = (b) => Math.max(0, Math.min(COLUMNS - 1, Math.floor(((b.x + b.w / 2) / PAGE_W) * COLUMNS)));

/** What a thing of a scene stands on (Verhalen's lint): 'ground', 'water', or what its options say ('on', 'air', ...). */
export function standsOn([thing, , , , o = {}]) {
  if (MARKS.has(thing) && !o.on) return 'mark';
  return o.on || (o.pose === 'held' ? 'held' : AFLOAT.includes(thing) || o.float ? 'water' : 'ground');
}

/** Does background `bg` hold a thing standing at (x, y) of scale s the way it stood ('ground' or 'water')? */
function holds(bg, on, x, y, s, box) {
  const feet = Math.min(y + SINK, PAGE_H - 1);
  const here = surface(bg, x, feet);
  if (on === 'ground' && here === 'far') return s <= FAR_SCALE;
  if (here !== on) return false;
  // and under both sides of it too, so it never hangs over the water's edge or the end of a dyke
  const half = Math.max(4, box.w * 0.3);
  return surface(bg, x - half, feet) === here && surface(bg, x + half, feet) === here;
}

/** Is a box all in the sky of `bg` (for a cloud or sparkles: never over the ground, the water or a wall)? */
function inSky(bg, b) {
  if (NO_SKY.includes(bg)) return false;
  return [[b.x, b.y + b.h], [b.x + b.w, b.y + b.h], [b.x + b.w / 2, b.y + b.h], [b.x, b.y], [b.x + b.w, b.y]].every(([x, y]) => surface(bg, x, Math.min(y, PAGE_H - 1)) === 'sky');
}

/**
 * Two pictures with the band's number of differences, or null when this scene cannot hold them.
 * scene: { bg, items }; measure(item) => { x, y, w, h }; ageId: 'a3' | 'a6' | 'a8'.
 * Returns { a: { bg, items }, b: { bg, items }, diffs, tags: { a, b }, dressed }. A difference is
 * { kind, side, thing, boxes, hits, hit, change }: `side` the picture that was changed, `boxes` where it is in either
 * picture (two for a moved thing: its old and its new place), `hits` the areas a tap counts in (each box grown by the
 * band's hit margin, at least MIN_HIT), `hit` their union, `change` 'bigger' / 'smaller' for a resized thing.
 * `tags[side][k]` says which difference the k-th thing of that picture belongs to ({ diff, change } or null).
 */
export function makePuzzle(scene, measure, ageId, seed) {
  const band = BANDS[ageId];
  if (!band) throw new Error(`no band ${ageId}`);
  const bg = scene.bg;
  const rand = rng(seed);
  const minArea = band.minArea * PAGE_W * PAGE_H;
  const ground = groundTop(FLOORS[bg]);
  // the keep-outs hold for things in the sky (a cloud, sparkles): a thing on the ground stands in front of the
  // background's drawings, as the scene's own things do (a mouse before the window, a tree before the low sun)
  const keep = keepOut(bg);
  const clearOfKeep = (thing, b) => !MARKS.has(thing) || !keep.some((k) => overlaps(grow(k, 2), b));
  // an extra thing at a random place on the near ground or in the sky; for the dressing only things on the ground and
  // clouds (a sky full of sparkles is noise)
  const water = (FLOORS[bg] || []).some(([k]) => k === 'water');
  const extraAt = (dress = false) => {
    const opts = EXTRAS.filter(([thing, where]) => (where === 'ground' ? ground != null : where === 'water' ? water && (thing !== 'boat' || BOAT_WATERS.includes(bg)) : !NO_SKY.includes(bg) && (!dress || thing === 'cloud') && (thing !== 'sparkles' || ageId !== 'a3')));
    if (!opts.length) return null;
    const [thing, where, [s0, s1], o = {}] = pick(opts, rand);
    const s = (s0 + rand() * (s1 - s0)) * band.extra;
    const x = 30 + rand() * (PAGE_W - 60);
    const y = where === 'ground' ? ground + 12 + rand() * Math.max(0, PAGE_H - ground - 30) : where === 'water' ? 150 + rand() * 140 : 40 + rand() * 70;
    return [thing, Math.round(x), Math.round(y), Math.round(s * 100) / 100, { ...o }];
  };
  /** Does an added thing sit right: on the near ground (or a lily on the water) under it, or all in the sky; a cloud
   *  clear of the keep-outs. */
  const placed = (it, box) => {
    if (!inside(box) || !clearOfKeep(it[0], box)) return false;
    if (MARKS.has(it[0])) return inSky(bg, box);
    const on = AFLOAT.includes(it[0]) ? 'water' : 'ground';
    return holds(bg, on, it[1], it[2], it[3], box) && surface(bg, it[1], Math.min(it[2] + SINK, PAGE_H - 1)) === on;
  };
  // dressing: the same extra things in both pictures, so a scene with few things still holds the differences; drawn
  // before the scene's own things (behind them), placed where they cover none of them
  const dressing = [];
  const own = scene.items.map((it) => grow(measure(it), 6));
  for (let n = 0; n < 60 && scene.items.length + dressing.length < band.dress; n++) {
    const it = extraAt(true);
    if (!it) break;
    const box = measure(it);
    const bx = grow(box, 6);
    if (placed(it, box) && ![...own, ...dressing.map((d) => grow(measure(d), 6))].some((o) => overlaps(o, bx))) dressing.push(it);
  }
  const base = [...dressing, ...scene.items].map(copy);
  const boxes = base.map((it) => measure(it));
  // the things another thing stands on, sits in or is held by (`by`): those of that kind that touch it (the two fishers
  // under the carrying pole, not the mayor beside them), or every one of that kind when none touches it
  const holders = new Set();
  base.forEach((it, j) => {
    const by = it[4].by;
    if (!by) return;
    const near = base.map((h, k) => (h[0] === by && k !== j && overlaps(grow(boxes[k], 12), boxes[j]) ? k : -1)).filter((k) => k >= 0);
    for (const k of near.length ? near : base.map((h, k) => (h[0] === by && k !== j ? k : -1)).filter((k) => k >= 0)) holders.add(k);
  });
  const named = { has: (k) => holders.has(k) };
  const taken = []; // the boxes of the differences so far, grown by the margin
  const counts = {};
  const diffs = [];
  const a = base.map(copy);
  const b = base.map(copy);
  const tagOf = { a: base.map(() => null), b: base.map(() => null) }; // per thing of the base: its difference
  const added = { a: [], b: [] }; // things added to one picture, with their difference
  const used = new Set();
  const free = (box) => inside(box) && !taken.some((t) => overlaps(t, box));
  // a box clear of every thing of the scene too (for a thing that is added or moved there)
  const clear = (box) => free(box) && !boxes.some((bx, k) => !used.has(`gone${k}`) && overlaps(grow(bx, 4), box));
  // a new look, size or turn of a thing: on the page, clear of other differences, and (a cloud) over no keep-out it did
  // not cover before
  const fits = (thing, box, box2) => inside(box2) && !taken.some((t) => overlaps(t, box2)) && (!MARKS.has(thing) || keep.every((k) => !overlaps(grow(k, 2), box2) || overlaps(grow(k, 2), box)));
  const ok = (kind) => band.kinds.includes(kind) && (counts[kind] || 0) < MAX_PER_KIND[kind];
  const sameThing = {};
  const add = (kind, side, bxs, thing, extra = {}) => {
    const hits = bxs.map((bx) => atLeast(grow(bx, band.hit), MIN_HIT));
    for (const bx of bxs) taken.push(grow(bx, band.margin));
    counts[kind] = (counts[kind] || 0) + 1;
    sameThing[thing] = (sameThing[thing] || 0) + 1;
    diffs.push({ kind, side, thing, boxes: bxs, hits, hit: hits.slice(1).reduce(union, hits[0]), ...extra });
    return diffs.length - 1;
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
      if (area(box) < minArea || !clear(box) || !placed(it, box)) continue;
      if ((sameThing[it[0]] || 0) >= MAX_SAME_THING) continue;
      const side = sideOf();
      const i = add(kind, side, [box], it[0]);
      added[side].push([it, i]);
      continue;
    }
    const it = base[k];
    const [thing, x, y, s] = it;
    const o = it[4];
    if (used.has(k) || EFFECTS.has(thing) || (LOOSE.has(thing) && (kind !== 'weg' || ageId === 'a3')) || hasEffect(k)) continue;
    if ((sameThing[thing] || 0) >= MAX_SAME_THING) continue;
    // a thing that stands on, sits in or is held by another changes in nothing (it would float or leave its holder)
    if (o.by && kind !== 'licht') continue;
    // a hole with its front edge (someone stands in it, the edge in front of the legs): neither part ever changes
    if (o.front || base.some((h) => h !== it && h[4].front && h[0] === thing && h[1] === x && h[2] === it[2])) continue;
    const box = boxes[k];
    if (area(box) < minArea || !free(box)) continue;
    const side = sideOf();
    const pic = side === 'a' ? a : b;
    if (kind === 'weg') {
      if (named.has(k)) continue; // something stands on it: it stays
      pic[k] = null;
      used.add(k).add(`gone${k}`);
      tagOf[side === 'a' ? 'b' : 'a'][k] = { diff: add(kind, side, [box], thing) };
    } else if (kind === 'anders') {
      const f = OTHER_LOOK[thing];
      if (!f || named.has(k) || (SWAPS_POSE[thing] && !SWAPS_POSE[thing].includes(o.pose))) continue;
      const r = f(o);
      const other = Array.isArray(r) ? [r[0], x, y, s, { ...o, ...r[1] }] : [thing, x, y, s, r];
      const box2 = measure(other);
      if (!fits(thing, box, box2)) continue;
      pic[k] = other;
      used.add(k);
      const i = add(kind, side, [union(box, box2)], thing);
      tagOf.a[k] = { diff: i };
      tagOf.b[k] = { diff: i };
    } else if (kind === 'gespiegeld') {
      if (!MIRRORS.has(thing) || named.has(k)) continue;
      const flipped = [thing, x, y, s, { ...o, flip: !o.flip }];
      const box2 = measure(flipped);
      if (!fits(thing, box, box2)) continue;
      pic[k] = flipped;
      used.add(k);
      const i = add(kind, side, [union(box, box2)], thing);
      tagOf[side][k] = { diff: i, change: 'turned' };
      tagOf[side === 'a' ? 'b' : 'a'][k] = { diff: i };
    } else if (kind === 'licht') {
      // only a solid thing of some size: a darker sparkle or confetti hardly shows in black and white; always darker,
      // since a lighter pale thing (a white cloud, a pale bird) can vanish in black and white
      if (MARKS.has(thing) || NOT_DARKER.has(thing) || area(box) < LIGHT_MIN_AREA * PAGE_W * PAGE_H) continue;
      pic[k] = [thing, x, y, s, { ...o, tint: 'dark' }];
      used.add(k);
      const i = add(kind, side, [box], thing);
      tagOf[side][k] = { diff: i, change: 'dark' };
      tagOf[side === 'a' ? 'b' : 'a'][k] = { diff: i };
    } else if (kind === 'grootte') {
      if (named.has(k) || o.in) continue;
      const on = standsOn(it);
      if (on !== 'ground' && on !== 'water' && on !== 'mark') continue;
      const f = rand() < 0.5 ? 0.72 : 1.32;
      const ns = Math.round(s * f * 100) / 100;
      const sized = [thing, x, y, ns, { ...o }];
      const box2 = measure(sized);
      if (!fits(thing, box, box2)) continue;
      // bigger on the far ground is too big for the distance; a cloud stays in the sky
      if (on === 'ground' && surface(bg, x, Math.min(y + SINK, PAGE_H - 1)) === 'far' && ns > FAR_SCALE) continue;
      if (on === 'mark' && !inSky(bg, box2)) continue;
      pic[k] = sized;
      used.add(k);
      const i = add(kind, side, [union(box, box2)], thing, { change: f > 1 ? 'bigger' : 'smaller' });
      tagOf[side][k] = { diff: i, change: f > 1 ? 'bigger' : 'smaller' };
      tagOf[side === 'a' ? 'b' : 'a'][k] = { diff: i };
    } else if (kind === 'verplaatst') {
      if (named.has(k) || o.on) continue;
      const on = standsOn(it);
      if (on !== 'ground' && on !== 'water' && on !== 'mark') continue;
      let done = false;
      for (const dx of shuffle([-90, -70, -55, 55, 70, 90], rand)) {
        const moved = [thing, x + dx, y, s, { ...o }];
        const box2 = measure(moved);
        if (column(box2) === column(box)) continue; // the buttons name the fifth it is in: it must be another
        used.add(`gone${k}`); // its own old place does not block its new one
        const sits = on === 'mark' ? inSky(bg, box2) : holds(bg, on, x + dx, y, s, box2);
        if (sits && clear(box2) && clearOfKeep(thing, box2) && !overlaps(grow(box2, 4), box)) {
          pic[k] = moved;
          used.add(k);
          const i = add(kind, side, [box, box2], thing);
          tagOf.a[k] = { diff: i };
          tagOf.b[k] = { diff: i };
          done = true;
          break;
        }
        used.delete(`gone${k}`);
      }
      if (!done) continue;
    }
  }
  if (diffs.length < band.count) return null;
  // the pictures: the base things that are there (in order), then the added ones; the tags follow them
  const out = {};
  const tags = {};
  for (const side of ['a', 'b']) {
    const pic = side === 'a' ? a : b;
    const items = [];
    const t = [];
    pic.forEach((it, k) => {
      if (!it) return;
      items.push(it);
      t.push(tagOf[side][k]);
    });
    for (const [it, i] of added[side]) {
      items.push(it);
      t.push({ diff: i });
    }
    out[side] = { bg, items };
    tags[side] = t;
  }
  return { a: out.a, b: out.b, diffs, tags, dressed: dressing.length };
}

/** Which difference a tap at (x, y) on either picture finds (page units), or -1. Found ones are skipped. */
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

/**
 * A puzzle from a list of scene ids (`sceneOf(id)` gives its data), trying the scenes in a seeded order, each up to
 * TRIES seeds, until one holds the band. { id, seed, ...puzzle }, or null when none does.
 */
export function puzzleFrom(ids, sceneOf, measure, ageId, seed) {
  const rand = rng((seed ^ 0x9e3779b9) >>> 0);
  for (const id of shuffle(ids, rand)) {
    const sc = sceneOf(id);
    if (!sc) continue;
    for (let t = 0; t < TRIES; t++) {
      const s = (seed * 31 + t * 7919) >>> 0;
      const p = makePuzzle(sc, measure, ageId, s);
      if (p) return { id, seed: s, ...p };
    }
  }
  return null;
}

/** Stars count hints only, never time or misses; 3-5 always gets 3 (the youngest tier is never losable). */
export function starsFor(ageId, hints) {
  if (ageId === 'a3') return 3;
  return hints <= 0 ? 3 : hints === 1 ? 2 : 1;
}

// ---------- how big a thing is drawn ----------

// A thing's box only depends on what it is and how it looks: Verhalen draws it with translate(x y) rotate(r)
// scale(+-s s) (draw.js place), so the box at (x, y) and scale s is its box at (0, 0) and scale 1, scaled and moved.
// boxes.js holds those boxes for every thing the scenes and this generator draw, measured in the browser
// (tools/gen-verschillen-boxes.py); a thing not in it is measured on the page (verschillen.js).

/** Options that say where a thing is or how it is shaded, never its shape: not part of its box key. */
const NOT_SHAPE = new Set(['on', 'by', 'in', 'behind', 'tint']);
/** The key of a thing's box at (0, 0) and scale 1: its name and the options that change its shape. */
export function boxKey([thing, , , , o = {}]) {
  const keep = Object.keys(o).filter((k) => !NOT_SHAPE.has(k) && o[k] !== undefined).sort();
  return keep.length ? `${thing}${JSON.stringify(Object.fromEntries(keep.map((k) => [k, o[k]])))}` : thing;
}
/** The box of `item` from the box of its key (at (0, 0), scale 1). */
export function placeBox(base, [, x, y, s = 1]) {
  return { x: x + base.x * s, y: y + base.y * s, w: base.w * s, h: base.h * s };
}
/** A measure(item) from a lookup of base boxes by key (`base(key, item)` gives { x, y, w, h } at (0, 0), scale 1). */
export function measurer(base) {
  return (item) => placeBox(base(boxKey(item), item), item);
}

/**
 * Every thing whose box a puzzle can need, as items at (0, 0) and scale 1: the things of the scenes, their other looks,
 * turned the other way, and the things that can be added. (tools/gen-verschillen-boxes.py measures them.)
 */
export function thingsToMeasure(scenes) {
  const out = new Map();
  const put = (it) => {
    const item = [it[0], 0, 0, 1, Object.fromEntries(Object.entries(it[4] || {}).filter(([k]) => !NOT_SHAPE.has(k)))];
    out.set(boxKey(item), item);
  };
  const looks = (it) => {
    put(it);
    const o = it[4] || {};
    const f = OTHER_LOOK[it[0]];
    if (f) {
      const r = f(o);
      put(Array.isArray(r) ? [r[0], 0, 0, 1, { ...o, ...r[1] }] : [it[0], 0, 0, 1, r]);
    }
    if (MIRRORS.has(it[0])) put([it[0], 0, 0, 1, { ...o, flip: !o.flip }]);
  };
  for (const sc of scenes) for (const it of sc.items) looks(it);
  for (const [thing, , , o = {}] of EXTRAS) looks([thing, 0, 0, 1, o]);
  return [...out.values()];
}

// ---------- the names of things, for the keyboard and screen-reader buttons ----------

/** The name key of a thing (strings: `verschillen.aria.thing.<key>`): people are "someone", a pine is not a tree. */
export function nameKey([thing, , , , o = {}]) {
  if (thing === 'folk' || thing === 'person') return 'person';
  if (thing === 'tree') return o.kind === 'pine' ? 'pine' : 'tree';
  if (thing === 'potOpen') return 'pot';
  if (thing === 'netOpen') return 'net';
  if (thing === 'icon') return `icon${o.id === 'ZH' || o.id === 'LI' ? o.id : 'DR'}`;
  return thing;
}

/** The look a thing has that the other look of it changes (strings: `verschillen.aria.state.<key>`), or ''. */
export function stateKey([thing, , , , o = {}]) {
  if (thing === 'box') return o.open ? 'open' : 'closed';
  if (thing === 'pot' || thing === 'potOpen') return thing === 'potOpen' || o.open ? 'noLid' : 'lid';
  if (thing === 'net' || thing === 'netOpen') return thing === 'netOpen' ? 'open' : 'closed';
  if (thing === 'lily') return o.flower === false ? 'noFlower' : 'flower';
  if ((thing === 'folk' || thing === 'person' || thing === 'mouse') && o.pose === 'wave') return 'waves';
  return '';
}

/**
 * The buttons of one picture for keyboard and screen-reader play: every thing that is not an effect mark, with its
 * name, its look and where it is, and an empty place where the other picture has a thing this one does not. Each is
 * { box, name, state, change, col, diff } (`diff` the difference it belongs to, or -1; `name` 'empty' for an empty
 * place), in reading order (left to right). `boxes(side)[k]` is the box of the k-th thing of that picture.
 */
export function buttonsOf(puzzle, side, boxOf) {
  const other = side === 'a' ? 'b' : 'a';
  const out = [];
  puzzle[side].items.forEach((it, k) => {
    if (EFFECTS.has(it[0])) return;
    const tag = puzzle.tags[side][k];
    const box = boxOf(it);
    out.push({ box, name: nameKey(it), state: stateKey(it), change: tag?.change || '', col: column(box), diff: tag ? tag.diff : -1 });
  });
  puzzle.diffs.forEach((d, i) => {
    // a thing gone from this picture (weg, changed here) or added to the other one (erbij, changed there)
    const missingHere = (d.kind === 'weg' && d.side === side) || (d.kind === 'erbij' && d.side === other);
    if (missingHere) out.push({ box: d.boxes[0], name: 'empty', state: '', change: '', col: column(d.boxes[0]), diff: i });
  });
  return out.sort((p, q) => p.box.x + p.box.w / 2 - (q.box.x + q.box.w / 2));
}
