// Mijn tuintje (My Garden): the things for the garden, where they may stand, planting, moving and
// taking away, a free place for a tap, the drawing order, the save's shape (and through a transfer),
// the free part, the art (no ids, url(#), styles or text; every frame round its drawing), the own
// flowers' colouring pages, and the names in Dutch and English.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, ITEM_IDS, TABS, FREE_ITEMS, OWN_KINDS, OWN_IDS, MAX_PLANTS, MAX_OWN, GROUND_TOP, itemById, tabItems, tabOf, clampSpot, depthScale, plant, move, remove, removeAll, freeSpot, drawOrder, encode, decode, cleanOwnKinds, nextOwnId, isOwnId, VARIANTS, baseOf, lookOf, pondOf, pondWater, swims } from '../web/games/tuintje/garden.js';
import { itemSvg, itemBox, sceneSvg, skySvg, firefliesSvg, tileSvg, howSvg, OWN_PAGES, ownRegions, ownFlowerArt } from '../web/games/tuintje/art.js';
import { readFileSync } from 'node:fs';
import { GARDEN_ART, GARDEN_FRAMES } from '../web/games/tuintje/garden-art.js';
import { meta } from '../web/games/tuintje/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';
import '../web/games/tuintje/strings.js';
import { allStrings } from '../web/js/i18n.js';

test('tuintje: the things: unique, every tab has them, free ones first, Mark\'s list is there', () => {
  assert.equal(new Set(ITEM_IDS).size, ITEM_IDS.length);
  const shown = new Set();
  for (const tb of TABS.filter((x) => !x.own)) {
    const list = tabItems(tb.id);
    assert.ok(list.length >= 3, tb.id);
    const firstLocked = list.findIndex((id) => !itemById(id).free);
    if (firstLocked >= 0) assert.ok(list.slice(firstLocked).every((id) => !itemById(id).free), `${tb.id}: free first`);
    assert.ok(list.some((id) => itemById(id).free), `${tb.id}: something free`);
    for (const id of list) {
      assert.equal(tabOf(id), tb.id);
      shown.add(id);
    }
  }
  assert.equal(shown.size, ITEMS.length);
  // flowers, shrubs, trees, little birds and animals (Mark, 4 Dec 2026)
  for (const kind of ['flower', 'shrub', 'tree', 'bird', 'animal']) assert.ok(ITEMS.some((i) => i.kind === kind), kind);
  for (const id of OWN_IDS) {
    assert.ok(isOwnId(id) && itemById(id).kind === 'own' && tabOf(id) === 'own');
    assert.equal(meta.isLocked(id, false), false, 'your own flowers are never locked');
  }
  for (const id of ITEM_IDS) assert.equal(meta.isLocked(id, false), !FREE_ITEMS.includes(id));
  assert.ok(FREE_ITEMS.length >= 8 && FREE_ITEMS.length < ITEM_IDS.length);
  assert.equal(meta.group, 'creative');
});

test('tuintje: where things stand: on the lawn, a butterfly in the air, never off the edge', () => {
  for (const id of [...ITEM_IDS, 'eigen1']) {
    for (const [x, y] of [[-50, -50], [150, 150], [50, 0], [50, 70], [NaN, 'x']]) {
      const [cx, cy] = clampSpot(id, x, y);
      assert.ok(cx >= 4 && cx <= 96 && cy <= 97, `${id} ${x},${y}`);
      assert.ok(cy >= (itemById(id).flies ? 14 : GROUND_TOP + 3), `${id} stands on the lawn`);
      assert.ok(Number.isInteger(cx) && Number.isInteger(cy));
    }
  }
  assert.ok(depthScale(GROUND_TOP) < depthScale(70) && depthScale(70) < depthScale(100) && depthScale(100) === 1);
});

test('tuintje: plant, move, take away; full at MAX_PLANTS; a tap finds a free place', () => {
  let g = [];
  g = plant(g, 'tulp', 30, 70);
  assert.deepEqual(g, [{ id: 'tulp', x: 30, y: 70 }]);
  assert.equal(plant(g, 'nope', 1, 1), null);
  g = move(g, 0, 200, 10);
  assert.deepEqual(g[0], { id: 'tulp', x: 96, y: GROUND_TOP + 3 });
  assert.deepEqual(move(g, 5, 1, 1), g, 'moving nothing changes nothing');
  g = remove(g, 0);
  assert.deepEqual(g, []);
  for (let k = 0; k < MAX_PLANTS; k++) {
    const id = ITEM_IDS[k % ITEM_IDS.length];
    const spot = freeSpot(g, id);
    const before = g.map((p) => [p.x, p.y]);
    g = plant(g, id, ...spot);
    assert.ok(g, `plant ${k}`);
    if (k < 8) for (const [x, y] of before) assert.ok(Math.hypot(x - spot[0], y - spot[1]) > 5, `a free place for ${k} is away from the rest`);
  }
  assert.equal(plant(g, 'tulp', 50, 50), null, 'full');
  assert.equal(removeAll(g, 'tulp').some((p) => p.id === 'tulp'), false);
  const order = drawOrder([{ id: 'vlinder', x: 1, y: 20 }, { id: 'tulp', x: 1, y: 90 }, { id: 'appelboom', x: 1, y: 50 }]);
  assert.deepEqual(order, [2, 1, 0], 'back to front, the butterfly last');
});

test('tuintje: the save: encode and decode, only known things, at most MAX_PLANTS, through a transfer', () => {
  const g = [{ id: 'tulp', x: 10, y: 60 }, { id: 'vlinder', x: 50, y: 20 }, { id: 'eigen2', x: 70, y: 90 }];
  const enc = encode(g);
  assert.deepEqual(enc, { p0: 'tulp:10:60', p1: 'vlinder:50:20', p2: 'eigen2:70:90' });
  assert.deepEqual(decode(enc, (id) => id === 'eigen2'), g);
  assert.deepEqual(decode(enc), g.slice(0, 2), 'an own flower that is not known is left out');
  assert.deepEqual(decode({ p0: 'tulp:10:5', p1: 'x:1:1', p2: 3, q: 'tulp:1:1', p3: 'tulp:999:50' }), [{ id: 'tulp', x: 10, y: GROUND_TOP + 3 }, { id: 'tulp', x: 96, y: 50 }], 'a place off the garden is brought back onto it');
  assert.deepEqual(decode(null), []);
  assert.deepEqual(decode(['tulp:1:50']), []);
  assert.deepEqual(cleanOwnKinds({ eigen1: 'tulp', eigen2: 'boom', eigen9: 'tulp', eigen3: 'bloem' }), { eigen1: 'tulp', eigen3: 'bloem' });
  assert.equal(nextOwnId({ eigen1: 'tulp' }), 'eigen2');
  assert.equal(nextOwnId(Object.fromEntries(OWN_IDS.map((id) => [id, 'tulp']))), null);
  assert.equal(OWN_IDS.length, MAX_OWN);
  // a full garden travels: one option of 32 small values (cleanOption's limits)
  const full = [];
  for (let k = 0; k < MAX_PLANTS; k++) full.push({ id: 'lieveheersbeestje', x: 4 + k, y: 97 });
  const doc = { games: { tuintje: { plants: encode(full), ownKinds: { eigen1: 'madelief' }, howSeen: { seen: true }, art: { eigen1: { f: { hart: 2, b1: 9 }, t: 5, done: false } } } } };
  const out = sanitizePayload(JSON.parse(JSON.stringify(doc))).games.tuintje;
  assert.deepEqual(decode(out.plants), full);
  assert.deepEqual(out.ownKinds, { eigen1: 'madelief' });
  assert.deepEqual(out.art.eigen1.f, { hart: 2, b1: 9 });
});

test('tuintje: the art: every thing drawn clean, its frame round its drawing, standing on its ground point', () => {
  for (const id of [...ITEM_IDS, ...Object.keys(VARIANTS)]) {
    const art = GARDEN_ART[id];
    assert.ok(art, `${id} has a drawing`);
    assert.doesNotMatch(art, /\sid=|url\(|style=|class=|<text|<use|<defs|<image/, `${id}: clean`);
    assert.ok(art.length < 1700, `${id}: small`);
    const fr = GARDEN_FRAMES[id];
    assert.ok(fr && fr[0] < 0 && fr[2] > 0 && fr[1] < 0, `${id}: a frame round (0,0)`);
    if (!itemById(id).flies) assert.equal(fr[3], 0, `${id}: stands on the ground`);
    const it = itemById(id);
    assert.ok(Math.abs(fr[2] - fr[0] - it.w) <= 0.25 * it.w + 4, `${id}: about as wide as its size`);
    assert.match(itemSvg(id), /^<svg viewBox="[-\d. ]+" aria-hidden="true">/);
    const b = itemBox(id);
    assert.ok(b.below >= 0 && (b.below < 0.2 || it.flies) && b.left > 0.2 && b.left < 0.8, `${id}: the ground point (a butterfly: its body) inside its box`);
  }
  for (const svg of [sceneSvg(), skySvg(), sceneSvg(true), skySvg(true), firefliesSvg(), tileSvg(), howSvg(), itemSvg('eigen1', { kind: 'bloem', fills: { hart: 2 } })]) assert.doesNotMatch(svg, /\sid=|url\(|style=|<text/);
});

test('tuintje: the own flowers: closed parts with unique ids, coloured from the palette', () => {
  for (const kind of OWN_KINDS) {
    const ids = ownRegions(kind);
    assert.equal(new Set(ids).size, ids.length, kind);
    assert.ok(ids.includes('steel') && ids.length >= 5, kind);
    for (const r of OWN_PAGES[kind].regions) assert.match(r.d, /^M[\d. HVLQAZ-]+Z$/, `${kind}: ${r.id} one closed path`);
    const art = ownFlowerArt(kind, { [ids[0]]: 0 });
    assert.ok(art.includes('#e5484d') && art.includes('#ffffff'));
  }
});

test('tuintje: every thing, tab and part has a name in Dutch and English', () => {
  const tables = allStrings();
  const keys = [
    ...[...ITEM_IDS, ...Object.keys(VARIANTS)].flatMap((id) => [`tuintje.item.${id}`, `tuintje.the.${id}`]),
    'tuintje.title', 'tuintje.night', 'tuintje.nightOn', 'tuintje.dayOn', 'tuintje.gardenNight', 'tuintje.gardenEmptyNight',
    ...TABS.map((tb) => `tuintje.tab.${tb.id}`),
    ...OWN_KINDS.map((k) => `tuintje.kind.${k}`),
    ...OWN_KINDS.flatMap((k) => ownRegions(k).map((r) => `tuintje.part.${r}`)),
  ];
  for (const lang of ['nl', 'en', 'de']) for (const k of keys) assert.ok(tables[lang][k], `${lang}: ${k}`);
});

// ---------- Mark's playtest of 5 Dec 2026 ----------

test('tuintje: the blackbird: a yellow beak, eye ring and legs; the female is brown with a duller beak, half of the time, kept as its id', () => {
  const YELLOW = '#ffc12e';
  const male = GARDEN_ART.merel;
  assert.ok((male.match(new RegExp(YELLOW, 'g')) || []).length >= 3, 'beak, eye ring and legs are yellow');
  assert.doesNotMatch(male, /#ff8a5b/, 'no orange left');
  const female = GARDEN_ART.merelv;
  assert.doesNotMatch(female, new RegExp(YELLOW), 'the female has no bright yellow');
  assert.match(female, /#9a7048/, 'brown body');
  assert.deepEqual(GARDEN_FRAMES.merelv, GARDEN_FRAMES.merel);
  // a look of the blackbird: not in the catalog, free as the blackbird, a bird in the birds tab
  assert.equal(baseOf('merelv'), 'merel');
  assert.ok(!ITEM_IDS.includes('merelv') && !tabItems('birds').includes('merelv'));
  assert.equal(itemById('merelv').kind, 'bird');
  assert.equal(tabOf('merelv'), 'birds');
  assert.equal(meta.isLocked('merelv', false), meta.isLocked('merel', false));
  assert.equal(meta.total, ITEM_IDS.length);
  // half of the time
  assert.equal(lookOf('merel', () => 0.2), 'merelv');
  assert.equal(lookOf('merel', () => 0.7), 'merel');
  assert.equal(lookOf('tulp', () => 0.2), 'tulp');
  // a name from Object's prototype is never a thing (a save or a transfer is untrusted)
  for (const id of ['constructor', 'tostring', 'valueof', 'hasownproperty']) {
    assert.equal(itemById(id), null, id);
    assert.equal(baseOf(id), id);
    assert.deepEqual(decode({ p0: `${id}:50:70` }), [], id);
  }
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const n = Array.from({ length: 2000 }, () => lookOf('merel', rnd)).filter((id) => id === 'merelv').length;
  assert.ok(n > 900 && n < 1100, `about half: ${n}`);
  // kept as its id: a reload (decode) and a transfer give the same bird
  const g = [{ id: 'merelv', x: 30, y: 70 }, { id: 'merel', x: 60, y: 80 }];
  assert.deepEqual(decode(encode(g)), g);
  const out = sanitizePayload({ games: { tuintje: { plants: encode(g) } } }).games.tuintje;
  assert.deepEqual(decode(out.plants), g);
});

test('tuintje: a creature on the pond is drawn in front of it, never behind; a duck there swims', () => {
  for (const aspect of [0.6, 1, 1.6, 2.6]) {
    const pond = { id: 'vijver', x: 50, y: 80 };
    const w = pondWater(pond, aspect);
    assert.ok(w.cy < pond.y && w.cy + w.ry < pond.y, 'the water is above its ground point');
    for (const id of ['egel', 'konijn', 'kikker', 'merel', 'eend', 'tulp', 'eigen1']) {
      const g = [pond, { id, x: 50, y: Math.round(w.cy) }];
      assert.equal(pondOf(g, 1, aspect), 0, `${id} on the water (aspect ${aspect})`);
      assert.deepEqual(drawOrder(g, aspect), [0, 1], `${id} in front of the pond (aspect ${aspect})`);
      // something further back than the pond but not on its water stays behind it
      const behind = [pond, { id, x: 50 + w.rx * 2 + 5, y: 60 }];
      assert.equal(pondOf(behind, 1, aspect), -1);
      assert.deepEqual(drawOrder(behind, aspect), [1, 0]);
    }
    // a tree, a bush, a bench or the butterfly never sits on the water
    for (const id of ['appelboom', 'struik', 'bankje', 'vlinder']) assert.equal(pondOf([pond, { id, x: 50, y: Math.round(w.cy) }], 1, aspect), -1, id);
    // a thing in front of the pond stays in front of a creature on it
    const g = [pond, { id: 'egel', x: 50, y: Math.round(w.cy) }, { id: 'tulp', x: 50, y: 90 }];
    assert.deepEqual(drawOrder(g, aspect), [0, 1, 2]);
    // the duck swims on the water and just beside it; other creatures do not swim
    assert.ok(swims([pond, { id: 'eend', x: 50, y: Math.round(w.cy) }], 1, aspect));
    assert.ok(swims([pond, { id: 'eend', x: Math.round(50 + w.rx * 1.1), y: Math.round(w.cy) }], 1, aspect), 'near the pond');
    assert.ok(!swims([pond, { id: 'eend', x: 50, y: 50 }], 1, aspect));
    assert.ok(!swims([pond, { id: 'egel', x: 50, y: Math.round(w.cy) }], 1, aspect));
    assert.ok(!swims([{ id: 'eend', x: 50, y: 70 }], 0, aspect), 'no pond, no swimming');
  }
  // of two ponds, the creature sits on the front one where both overlap
  const g = [{ id: 'vijver', x: 50, y: 78 }, { id: 'vijver', x: 50, y: 80 }, { id: 'kikker', x: 50, y: 75 }];
  assert.equal(pondOf(g, 2), 1);
  assert.deepEqual(drawOrder(g), [0, 1, 2]);
});

test('tuintje: the night garden is saved as a plain option that survives a transfer', () => {
  const out = sanitizePayload({ games: { tuintje: { night: true, plants: { p0: 'tulp:30:70' } } } }).games.tuintje;
  assert.equal(out.night, true);
  assert.match(sceneSvg(true), /#26315f/);
  assert.match(skySvg(true), /#fff1b8/, 'a moon');
  assert.equal((firefliesSvg().match(/class="tj-ff"/g) || []).length, 8);
  // the fireflies glow only without reduced motion; on the pond the duck swims only without it too
  const css = readFileSync(new URL('../web/games/tuintje/tuintje.css', import.meta.url), 'utf8');
  const calm = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'), css.indexOf('@keyframes tj-hop'));
  for (const rule of ['.tj-ff {', '.tj-plant.swims .tj-art { animation']) {
    assert.ok(calm.includes(rule), `${rule} only without reduced motion`);
    assert.equal(css.split(rule).length - 1, 1, `${rule} nowhere else`);
  }
});

test('tuintje: a thing in the garden can never stand in front of a card or the bar (its own stacking context)', () => {
  const css = readFileSync(new URL('../web/games/tuintje/tuintje.css', import.meta.url), 'utf8');
  const garden = css.slice(css.indexOf('#tj-garden {'), css.indexOf('}', css.indexOf('#tj-garden {')));
  assert.match(garden, /isolation:\s*isolate/);
});
