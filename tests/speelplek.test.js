// Speelplek (Play Spot, #369): the places, where things start, landing on surfaces, dropping into holders and out
// again, what a closed cupboard hides, the keyboard's steps, drawing order, the save (and through a transfer, and
// a newer version's things kept), random children never breaking a rule, the free part, the art (no ids, url(#),
// styles or text) and the names in every language. The real screen is played by the smoke part `speelplek`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FARM_ART, FARM_FRAMES, farmSvg, eggArt } from '../web/games/speelplek/farm-art.js';
import { W, H, KINDS, SCENES, SCENE_IDS, FREE_SCENES, FRIENDS, MAX_THINGS, sceneById, thingOf, fixedOf, holderOf, startState, resolve, land, nextSurface, targetAt, dropAt, putInto, step, toggle, drawOrder, dropBox, encode, decode, encodeOpen, unknownEntries, unknownOpen, isInside, boxOf } from '../web/games/speelplek/rules.js';
import { allArt, thingSvg, drawnSize, sceneSvg, fixedSvg, fixedArt, lightArt, frontArt, tileSvg, SUN_AT, SUN_R } from '../web/games/speelplek/art.js';
import { meta } from '../web/games/speelplek/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { GAMES } from '../web/js/games.js';
import { RELEASE } from '../web/js/release.js';
import { backAction } from '../web/js/back.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { NO_PLAY_LINE } from '../web/js/voorlezen.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/speelplek/strings.js';

const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};
const onSurface = (sc, x, y) => sc.surfaces.some(([sy, x0, x1]) => sy === y && x >= x0 && x <= x1);

/** Every rule a place's state must keep, whatever a child did. */
function sound(sc, st, label) {
  const r = resolve(sc, st);
  const slots = new Set();
  for (const t of sc.things) {
    const s = st.things[t.id];
    assert.ok(s, `${label}: ${t.id} is there`);
    const p = r[t.id];
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${label}: ${t.id} has a place`);
    assert.ok(p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H, `${label}: ${t.id} inside the place (${p.x}, ${p.y})`);
    if (s.on) {
      const h = holderOf(sc, s.on);
      assert.ok(h, `${label}: ${t.id} on ${s.on}, a holder`);
      assert.ok(h.accepts.includes(t.kind), `${label}: ${s.on} takes ${t.kind}`);
      assert.ok(h.slots[s.slot], `${label}: ${s.on} has slot ${s.slot}`);
      const key = `${s.on}:${s.slot}`;
      assert.ok(!slots.has(key), `${label}: slot ${key} once`);
      slots.add(key);
      assert.ok(!isInside(sc, st, t.id, t.id), `${label}: ${t.id} never inside itself`);
      assert.equal(p.parent, s.on, `${label}: ${t.id} stands in its holder`);
    } else {
      assert.ok(onSurface(sc, s.x, s.y), `${label}: ${t.id} stands on a surface (${s.x}, ${s.y})`);
      assert.equal(p.hidden, false, `${label}: ${t.id} on a surface is seen`);
    }
  }
}

// ---------- the places ----------

test('four places: the house free, the garden, the street and the farm (behind its flag) in the full version', () => {
  assert.deepEqual([...SCENE_IDS], ['huis', 'tuin', 'straat', 'boerderij']);
  assert.deepEqual(SCENES.filter((s) => s.flag).map((s) => [s.id, s.flag]), [['boerderij', 'speelplek-boerderij']], 'only the farm has a flag');
  assert.deepEqual([...FREE_SCENES], ['huis']);
  for (const id of SCENE_IDS) {
    assert.equal(meta.isLocked(id, true), false, `${id} owned`);
    assert.equal(meta.isLocked(id, false), id !== 'huis', id);
  }
  assert.equal(meta.id, 'speelplek');
  assert.equal(meta.group, 'creative');
  assert.equal(meta.free, 1);
  assert.equal(meta.total, 4);
});

test('every place: Blokje, Bol and Punt, unique ids, at most MAX_THINGS, surfaces inside it, fixed things inside it', () => {
  for (const sc of SCENES) {
    const ids = [...sc.things.map((t) => t.id), ...sc.fixed.map((f) => f.id)];
    assert.equal(new Set(ids).size, ids.length, `${sc.id}: ids once`);
    for (const id of ids) assert.match(id, /^[a-z0-9]{1,16}$/, `${sc.id}: ${id}`);
    for (const f of FRIENDS) assert.equal(thingOf(sc, f)?.kind, 'friend', `${sc.id}: ${f}`);
    assert.ok(sc.things.length <= MAX_THINGS, sc.id);
    assert.ok(sc.things.length + sc.fixed.length <= 32, `${sc.id}: one option of at most 32 values`);
    assert.equal(sc.surfaces[0][1] <= 24 && sc.surfaces[0][2] >= 376, true, `${sc.id}: the floor runs across`);
    for (const [y, x0, x1] of sc.surfaces) assert.ok(y > 0 && y <= H && x0 >= 0 && x1 <= W && x0 < x1, `${sc.id}: surface ${y}`);
    for (const t of sc.things) assert.ok(KINDS[t.kind], `${sc.id}: ${t.id} a known kind`);
    for (const f of sc.fixed) {
      const [x, y, w, h] = f.box;
      assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, `${sc.id}: ${f.id} inside`);
      if (f.holds) for (const [sx, sy] of f.holds.slots) assert.ok(sx >= x && sx <= x + w && sy >= y && sy <= y + h, `${sc.id}: ${f.id}'s slots inside its box`);
    }
  }
});

test('what a child can do in each place: open something, put food or a flower or a hat somewhere', () => {
  const house = sceneById('huis');
  for (const k of ['fridge', 'wardrobe', 'door', 'lamp']) assert.ok(house.fixed.some((f) => f.kind === k), `the house has a ${k}`);
  for (const sc of SCENES) {
    assert.ok(sc.fixed.length >= 3, `${sc.id}: things to open or turn on`);
    assert.ok(sc.things.some((t) => t.kind === 'hat'), `${sc.id}: a hat to put on`);
    assert.ok(sc.things.some((t) => ['plate', 'pot', 'basket'].includes(t.kind)), `${sc.id}: a thing to put things in`);
    for (const f of sc.fixed.filter((x) => x.moves)) {
      const [x, y, w, h] = boxOf(f, true);
      assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, `${sc.id}: ${f.id} driven over stays inside`);
    }
  }
});

test('every place starts sound: each thing on a surface or in a holder that takes it', () => {
  for (const sc of SCENES) {
    const st = startState(sc);
    sound(sc, st, `${sc.id} start`);
    for (const f of sc.fixed) assert.equal(st.open[f.id], false, `${sc.id}: ${f.id} closed at the start`);
  }
});

// ---------- landing, holders ----------

test('a thing let go lands on the nearest surface below it; never off the edge', () => {
  const sc = sceneById('huis');
  assert.deepEqual(land(sc, 'bal', 240, 300), [240, 362], 'above the table: on the table');
  assert.deepEqual(land(sc, 'bal', 240, 380), [240, 420], 'under the table top: on the floor');
  assert.deepEqual(land(sc, 'bal', 100, 100), [100, 196], 'over the bed: on the bed');
  assert.deepEqual(land(sc, 'bal', 300, 20), [300, 230], 'in the roof: upstairs');
  const [x] = land(sc, 'blokje', -50, 400);
  assert.ok(x >= KINDS.friend.w / 2, 'never off the left edge');
  assert.equal(nextSurface(sc, 240, 420, -1), 362);
  assert.equal(nextSurface(sc, 240, 362, -1), 230);
  assert.equal(nextSurface(sc, 240, 230, 1), 362);
  assert.equal(nextSurface(sc, 240, 420, 1), null);
});

test('food on the plate goes with the plate; a hat on a friend goes with the friend', () => {
  const sc = sceneById('huis');
  let st = startState(sc);
  const r0 = resolve(sc, st);
  st = toggle(sc, st, 'koelkast');
  let res = dropAt(sc, st, 'brood', r0.bord.x + 8, r0.bord.y - 4);
  assert.equal(res.holder, 'bord');
  st = res.state;
  res = dropAt(sc, st, 'bord', 300, 200);
  st = res.state;
  const r = resolve(sc, st);
  assert.equal(r.brood.parent, 'bord');
  assert.equal(r.appel.parent, 'bord');
  assert.deepEqual([r.bord.x, r.bord.y], [300, 230]);
  assert.ok(Math.abs(r.brood.x - r.bord.x) <= 12 && Math.abs(r.appel.x - r.bord.x) <= 12, 'the food moved with the plate');
  // a third food: no room on the plate, it lands beside it
  res = dropAt(sc, st, 'kroon', r.blokje.x, r.blokje.y - 40);
  assert.equal(res.holder, 'blokje', 'the crown on Blokje');
  st = res.state;
  st = dropAt(sc, st, 'blokje', 120, 400).state;
  const r2 = resolve(sc, st);
  assert.equal(r2.kroon.parent, 'blokje');
  assert.deepEqual([r2.kroon.x, r2.kroon.y], [r2.blokje.x, r2.blokje.y - KINDS.friend.h]);
  // pulled off again: on the floor
  res = dropAt(sc, st, 'kroon', 330, 410);
  assert.equal(res.holder, null);
  assert.equal(res.state.things.kroon.on, null);
});

test('a closed fridge takes nothing and hides what is in it; open, it takes food and shows it', () => {
  const sc = sceneById('huis');
  let st = startState(sc);
  assert.equal(resolve(sc, st).banaan.hidden, true, 'the banana is in the closed fridge');
  assert.equal(targetAt(sc, st, 'beker', 50, 340), null, 'a closed fridge takes nothing');
  assert.equal(putInto(sc, st, 'beker', 'koelkast'), null);
  st = toggle(sc, st, 'koelkast');
  assert.equal(resolve(sc, st).banaan.hidden, false, 'open: the banana shows');
  // the fridge takes food, a cup and a plate; never a friend or a toy
  assert.equal(putInto(sc, st, 'bal', 'koelkast'), null);
  assert.equal(putInto(sc, st, 'bol', 'koelkast'), null);
  const res = putInto(sc, st, 'beker', 'koelkast');
  assert.equal(res.holder, 'koelkast');
  st = res.state;
  assert.equal(putInto(sc, st, 'appel', 'koelkast'), null, 'full: four slots');
  st = toggle(sc, st, 'koelkast');
  const r = resolve(sc, st);
  for (const id of ['banaan', 'kaas', 'brood', 'beker']) assert.equal(r[id].hidden, true, `${id} hidden again`);
  sound(sc, st, 'fridge');
});

test('a holder never takes itself or what holds it, a plate in the fridge keeps its food, a friend sits in the car', () => {
  const sc = sceneById('huis');
  let st = startState(sc);
  st = toggle(sc, st, 'koelkast');
  st = dropAt(sc, st, 'banaan', 300, 300).state;
  const res = putInto(sc, st, 'bord', 'koelkast');
  assert.equal(res.holder, 'koelkast');
  st = res.state;
  assert.equal(resolve(sc, st).appel.parent, 'bord');
  st = toggle(sc, st, 'koelkast');
  assert.equal(resolve(sc, st).appel.hidden, true, 'the apple on the plate in the closed fridge is hidden too');
  assert.equal(putInto(sc, st, 'bord', 'bord'), null);
  const street = sceneById('straat');
  let s2 = startState(street);
  assert.equal(resolve(street, s2).punt.parent, 'auto');
  assert.equal(resolve(street, s2).punt.hidden, false, 'a car shows who is in it');
  s2 = putInto(street, s2, 'bol', 'auto').state;
  assert.equal(putInto(street, s2, 'blokje', 'auto'), null, 'two seats');
  // Blokje wears the cap in the street; in the car with it
  s2 = dropAt(street, s2, 'punt', 60, 400).state;
  s2 = putInto(street, s2, 'blokje', 'auto').state;
  assert.equal(resolve(street, s2).pet.parent, 'blokje');
  sound(street, s2, 'car');
});

test('the drop box of a movable holder follows it; targetAt prefers a thing that moves over a fixed one', () => {
  const sc = sceneById('huis');
  let st = toggle(sc, startState(sc), 'koelkast');
  st = dropAt(sc, st, 'bord', 60, 300).state; // the plate on the floor in front of the open fridge
  const r = resolve(sc, st);
  const [x0, y0, x1, y1] = dropBox(sc, st, 'bord');
  assert.ok(x0 < r.bord.x && x1 > r.bord.x && y0 < r.bord.y && y1 > r.bord.y);
  assert.deepEqual(targetAt(sc, st, 'brood', r.bord.x, r.bord.y - 4)?.holder, 'bord', 'the plate, not the fridge behind it');
});

test('the keyboard: left and right along a surface, up and down to the next one, out of a holder', () => {
  const sc = sceneById('huis');
  let st = startState(sc);
  const x0 = st.things.kroon.x;
  st = step(sc, st, 'kroon', 'right');
  assert.deepEqual([st.things.kroon.x, st.things.kroon.y], [x0 + 12, 230]);
  st = step(sc, st, 'kroon', 'down');
  assert.equal(st.things.kroon.y, 362, 'down from upstairs: the table under it');
  st = step(sc, st, 'kroon', 'down');
  assert.equal(st.things.kroon.y, 420, 'then the ground floor');
  st = step(sc, st, 'kroon', 'down');
  assert.equal(st.things.kroon.y, 420, 'nothing below the floor');
  st = step(sc, st, 'appel', 'up');
  assert.equal(st.things.appel.on, null, 'a step takes it out of its holder');
  sound(sc, st, 'keys');
});

test('drawing order: lower in front, a thing in a holder just in front of its holder, each once', () => {
  for (const sc of SCENES) {
    const st = startState(sc);
    const order = drawOrder(sc, st);
    assert.deepEqual([...order].sort(), sc.things.map((t) => t.id).sort(), sc.id);
    const r = resolve(sc, st);
    for (const t of sc.things) {
      const p = r[t.id].parent;
      if (p && thingOf(sc, p)) assert.ok(order.indexOf(t.id) > order.indexOf(p), `${sc.id}: ${t.id} after ${p}`);
    }
  }
});

// ---------- random children ----------

test('random children (300 per place, 120 actions each) never break a rule, and every state saves and loads the same', () => {
  for (const sc of SCENES) {
    for (let seed = 1; seed <= 300; seed++) {
      const r = rng(seed * 7919 + sc.id.length);
      let st = startState(sc);
      const ids = sc.things.map((t) => t.id);
      const fixedIds = sc.fixed.map((f) => f.id);
      for (let n = 0; n < 120; n++) {
        const a = r();
        const id = ids[Math.floor(r() * ids.length)];
        if (a < 0.45) st = dropAt(sc, st, id, r() * (W + 40) - 20, r() * (H + 40) - 20).state;
        else if (a < 0.65) st = toggle(sc, st, fixedIds[Math.floor(r() * fixedIds.length)]);
        else if (a < 0.85) {
          const h = [...ids, ...fixedIds][Math.floor(r() * (ids.length + fixedIds.length))];
          st = putInto(sc, st, id, h)?.state || st;
        } else st = step(sc, st, id, ['left', 'right', 'up', 'down'][Math.floor(r() * 4)]);
      }
      sound(sc, st, `${sc.id} seed ${seed}`);
      const back = decode(sc, encode(sc, st), encodeOpen(sc, st));
      assert.deepEqual(resolve(sc, back), resolve(sc, st), `${sc.id} seed ${seed}: saved and loaded the same`);
      assert.deepEqual(back.open, st.open);
    }
  }
});

test('every thing can go into every holder that takes it and come out again', () => {
  for (const sc of SCENES) {
    for (const t of sc.things) {
      for (const h of [...sc.things, ...sc.fixed]) {
        const hd = holderOf(sc, h.id);
        if (!hd || !hd.accepts.includes(t.kind) || h.id === t.id) continue;
        let st = startState(sc);
        for (const f of sc.fixed) st.open[f.id] = true;
        // room: everything else out of that holder, and the holder out of the thing
        const free = (id) => {
          const [fx, fy] = land(sc, id, 380, 0);
          st = { ...st, things: { ...st.things, [id]: { x: fx, y: fy, on: null, slot: 0 } } };
        };
        for (const x of sc.things) if (st.things[x.id].on === h.id || st.things[x.id].on === t.id) free(x.id);
        if (st.things[h.id]) free(h.id);
        const res = putInto(sc, st, t.id, h.id);
        assert.equal(res?.holder, h.id, `${sc.id}: ${t.id} into ${h.id}`);
        sound(sc, res.state, `${sc.id}: ${t.id} in ${h.id}`);
        const out = dropAt(sc, res.state, t.id, 200, 100).state;
        assert.equal(out.things[t.id].on, null, `${sc.id}: ${t.id} out of ${h.id}`);
        sound(sc, out, `${sc.id}: ${t.id} out of ${h.id}`);
      }
    }
  }
});

// ---------- the save ----------

test('the save: one small option per place, its shape, what a newer version kept, and through a transfer', () => {
  const sc = sceneById('huis');
  let st = toggle(sc, startState(sc), 'koelkast');
  st = putInto(sc, st, 'brood', 'koelkast').state;
  const enc = encode(sc, st);
  assert.ok(Object.keys(enc).length <= 32);
  for (const v of Object.values(enc)) assert.match(v, /^\d{1,3}:\d{1,3}(:[a-z0-9]+:\d)?$/);
  assert.equal(enc.brood.split(':')[2], 'koelkast');
  assert.deepEqual(encodeOpen(sc, st), { koelkast: true });
  // through Voortgang overzetten as it is
  const payload = sanitizePayload({ games: { speelplek: { huis: enc, 'open-huis': encodeOpen(sc, st), scene: 'huis', night: true, howSeen: { seen: true } } } });
  assert.deepEqual(payload.games.speelplek.huis, enc);
  assert.deepEqual(payload.games.speelplek['open-huis'], { koelkast: true });
  assert.equal(payload.games.speelplek.night, true);
  // a newer version's things and fixed things are kept, written back after this version's own
  const future = { ...enc, raket: '100:230', kat: '12:420:mand:0' };
  const keep = unknownEntries(sc, future);
  assert.deepEqual(keep, { raket: '100:230', kat: '12:420:mand:0' });
  const again = encode(sc, decode(sc, future, { koelkast: true }), keep);
  assert.equal(again.raket, '100:230');
  assert.equal(again.kat, '12:420:mand:0');
  assert.deepEqual(unknownOpen(sc, { koelkast: true, oven: true, bad: 'x' }), { oven: true });
  // never more than 32 values, and this version's own things always in (agy's review)
  const many = Object.fromEntries(Array.from({ length: 40 }, (_, n) => [`nieuw${n}`, '10:420']));
  const full = encode(sc, st, unknownEntries(sc, many));
  assert.ok(Object.keys(full).length <= 32);
  for (const t of sc.things) assert.ok(full[t.id], `${t.id} kept`);
  const manyOpen = Object.fromEntries(Array.from({ length: 40 }, (_, n) => [`deur${n}`, true]));
  const fullOpen = encodeOpen(sc, st, unknownOpen(sc, manyOpen));
  assert.ok(Object.keys(fullOpen).length <= 32 && fullOpen.koelkast === true);
});

test('a broken or strange save still opens the place sound', () => {
  const sc = sceneById('huis');
  const bad = [null, 'x', [], { appel: 42 }, { appel: '999:999' }, { appel: '10:10:raket:0' }, { appel: '10:10:koelkast:9' }, { appel: '10:10:bal:0' },
    { appel: '10:10:appel:0' }, { appel: '10:10:bord:0', brood: '10:10:bord:0', kaas: '10:10:bord:1' }, { __proto__: { x: 1 }, appel: '50:300' }];
  for (const raw of bad) {
    const st = decode(sc, raw, { koelkast: 'yes', kast: true });
    sound(sc, st, JSON.stringify(raw));
    assert.equal(st.open.koelkast, false, 'only true opens');
    assert.equal(st.open.kast, true);
  }
  // the same slot twice: the first keeps it, the next one lands where it was kept
  const st = decode(sc, { appel: '10:10:bord:0', brood: '226:362:bord:0' });
  assert.equal(st.things.appel.on, 'bord');
  assert.equal(st.things.brood.on, null);
});

// ---------- the shell, the flag, the art, the strings ----------

test('the shell knows it: in GAMES, a loader, back to home, no Voorlezen line, behind a release flag (live since 16 Dec 2026)', () => {
  assert.ok(GAMES.some((g) => g.id === 'speelplek'));
  assert.equal(typeof LOADERS.speelplek, 'function');
  assert.equal(backAction({ screen: 'speelplek' }), 'speelplek-leave');
  assert.equal(backAction({ screen: 'speelplek', overlay: 'card' }), 'close');
  assert.ok(NO_PLAY_LINE.includes('speelplek'));
  assert.ok(RELEASE.speelplek === true || RELEASE.speelplek === false, 'live on Mark\'s "Mag live." (16 Dec 2026): true, or false after a kill');
});

test('no score, no timer, no network, no browser storage, nothing spoken: the code never reaches for them', () => {
  for (const f of ['speelplek.js', 'rules.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/speelplek/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'indexedDB', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'recordStars', 'Date.now', 'location.reload', 'innerText']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the art: every drawing without ids, url(#), styles, scripts or text; each thing has a drawing and a size', () => {
  for (const svg of allArt()) {
    assert.ok(!/\sid=/.test(svg), 'no ids');
    assert.ok(!/url\(/.test(svg), 'no url()');
    assert.ok(!/\sstyle=|<style/.test(svg), 'no styles');
    assert.ok(!/<text|<script|<image|<foreignObject/.test(svg), 'no text, scripts or images');
  }
  for (const sc of SCENES) {
    for (const t of sc.things) {
      const svg = thingSvg(sc.id, t.id);
      assert.match(svg, /^<svg[^>]*viewBox="[-\d. ]+"/, `${sc.id}: ${t.id}`);
      assert.ok(svg.length > 120, `${sc.id}: ${t.id} drawn`);
      const s = drawnSize(sc.id, t.id);
      assert.ok(s.w >= 10 && s.h >= 10 && s.w <= 80 && s.h <= 90, `${sc.id}: ${t.id} ${JSON.stringify(s)}`);
    }
    for (const f of sc.fixed) assert.ok(fixedSvg(sc.id, f.id, false).length > 100 && fixedSvg(sc.id, f.id, true).length > 100, `${sc.id}: ${f.id}`);
    assert.notEqual(sceneSvg(sc.id, false), sceneSvg(sc.id, true), `${sc.id}: night differs`);
  }
  assert.match(tileSvg(), /^<svg viewBox="0 0 120 120"/);
  // the farm's drawings (farm-art.js), also those only the farm games draw (the horse, the young ones, the eggs with marks)
  for (const [id, art] of Object.entries(FARM_ART)) {
    assert.ok(FARM_FRAMES[id], `${id}: a frame`);
    for (const svg of [art, farmSvg(id)]) assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), `${id}: clean`);
  }
  for (const m of [null, 'stripes', 'dots', 'zigzag', 'hearts']) assert.ok(!/\sid=|url\(|\sstyle=/.test(eggArt('#ffd166', m)), `egg ${m}`);
});

test('names in every language for everything a screen reader says', () => {
  const T = allStrings();
  const keys = ['games.speelplek', 'speelplek.title', 'speelplek.howText', 'speelplek.lockedLead', 'speelplek.lockedLeadFarm', 'speelplek.picked', 'speelplek.in', 'speelplek.moved'];
  for (const sc of SCENES) {
    keys.push(`speelplek.place.${sc.id}`);
    for (const x of [...sc.things, ...sc.fixed]) keys.push(`speelplek.n.${x.id}`);
    for (const f of sc.fixed) keys.push(`speelplek.on.${f.id}`, `speelplek.off.${f.id}`);
    for (const x of [...sc.things, ...sc.fixed]) if (holderOf(sc, x.id)) keys.push(`speelplek.at.${x.id}`);
  }
  for (const lang of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) for (const k of keys) assert.ok(typeof T[lang]?.[k] === 'string' && T[lang][k].length, `${lang}: ${k}`);
  // never "jongens"/"meisjes", never he/she for a friend
  for (const lang of ['nl', 'en', 'de']) {
    const all = Object.entries(T[lang]).filter(([k]) => k.startsWith('speelplek.')).map(([, v]) => v).join(' ');
    assert.ok(!/\b(jongens|meisjes|boys|girls|his|her|he|she)\b/i.test(all), lang); // ('zijn' here is only the verb or "alles ... op zijn plek")
  }
});

// The sun turns night (Mark's mail of 17 Dec 2026, 13:04: "I think it would be nice if we click on the sun in the garden
// for it to turn night?"), release flag 'speelplek-zon'
test("the sun in every place's sky is a button that turns day into night and back ('speelplek-zon')", () => {
  assert.ok(RELEASE['speelplek-zon'] === true || RELEASE['speelplek-zon'] === false || RELEASE['speelplek-zon'] === 'test');
  assert.deepEqual(Object.keys(SUN_AT).sort(), [...SCENE_IDS].sort(), 'a sun in every place');
  for (const sc of SCENES) {
    const [x, y] = SUN_AT[sc.id];
    // the drawing puts the sun (by day) and the moon (by night) where the button is
    assert.ok(sceneSvg(sc.id, false).includes(`<circle cx="${x}" cy="${y}" r="${SUN_R}" fill="#ffd166"`), `${sc.id}: the sun at ${x},${y}`);
    assert.ok(sceneSvg(sc.id, true).includes(`<path d="M${x + 6} ${y - 14}a15 15 0 1 0 9 25`), `${sc.id}: the moon at ${x},${y}`);
    assert.ok(!sceneSvg(sc.id, true).includes('fill="#ffd166" stroke="#f0b43c"'), `${sc.id}: no sun by night`);
    // inside the place, and no fixed thing under it (a tap on the sun is never a tap on the fridge or the shed)
    const r = SUN_R + 3;
    assert.ok(x - r >= 0 && x + r <= W && y - r >= 0 && y + r <= H, `${sc.id}: the sun inside the place`);
    for (const f of sc.fixed) {
      const [fx, fy, fw, fh] = f.box;
      assert.ok(fx > x + r || fx + fw < x - r || fy > y + r || fy + fh < y - r, `${sc.id}: ${f.id} under the sun`);
    }
  }
  const src = readFileSync(new URL('../web/games/speelplek/speelplek.js', import.meta.url), 'utf8');
  assert.match(src, /const SUN_FLAG = 'speelplek-zon';/);
  assert.match(src, /if \(!isOn\(SUN_FLAG\) \|\| !at\) return;/, 'only with the flag on: off, the sky is a drawing as before');
  assert.match(src, /b\.className = 'sp-fix sp-sun';/, 'a real button, styled and placed like the fixed things (44 px or more)');
  assert.match(src, /b\.setAttribute\('aria-label', t\(night \? 'speelplek\.moonTap' : 'speelplek\.sunTap'\)\);/, 'named for what it is and what a tap does');
  assert.match(src, /const act = \(\) => \{\n\s+tap\(\);\n\s+setNight\(!night\);\n\s+\};/, 'the same as the bar button: setNight, which saves and says it');
  assert.match(src, /function setNight\(on\) \{[^}]*store\.saveGameOption\(meta\.id, 'night', night\);/);
  assert.match(src, /if \(onSun\) \$\('#sp-fixed \.sp-sun'\)\?\.focus\(\);/, 'the keyboard stays on it after the place is drawn again');
  assert.match(src, /b\.addEventListener\('click', onClick\(act\)\);[^\n]*\n\s+b\.addEventListener\('pointerdown', \(e\) => startPress\(e, null, act\)\);\n\s+b\.addEventListener\('keydown'/, 'Enter and Space (click), a finger on pointerup');
  const css = readFileSync(new URL('../web/games/speelplek/speelplek.css', import.meta.url), 'utf8');
  assert.match(css, /\.sp-sun \{ border-radius: 50%; \}/);
  assert.ok(!/\.sp-sun[^{]*\{[^}]*(animation|transition)/.test(css), 'nothing moves: still with reduced motion too');
  const T = allStrings();
  for (const lang of ['nl', 'en', 'de', 'fr', 'es']) for (const k of ['speelplek.sunTap', 'speelplek.moonTap']) assert.ok(typeof T[lang]?.[k] === 'string' && T[lang][k].length, `${lang}: ${k}`);
});

// Mark's mail of 17 Dec 2026, 19:49 ("Wel mag je de light/dark-knop iets groter.", "het koelkastraam kleurt mee?", "De
// autodeuren open en dicht slaan nergens op… alsof er een kofferbak opengaat in plaats van de deuren."), release flag
// 'speelplek-fijn'
test("'speelplek-fijn': a bigger day-and-night button, by night what opens dims but what gives light not, the car's doors swing", () => {
  assert.ok(['test', true, false].includes(RELEASE['speelplek-fijn']), "'test' until Mark's live");
  // off: every drawing exactly as before
  for (const sc of SCENES) {
    for (const f of sc.fixed) {
      for (const open of [false, true]) {
        for (const night of [false, true]) assert.equal(fixedArt(sc.id, f.id, open, night, false), fixedArt(sc.id, f.id, open, night), `${sc.id}: ${f.id}`);
        assert.equal(frontArt(sc.id, f.id, open, false), frontArt(sc.id, f.id, open), `${sc.id}: ${f.id} front`);
      }
    }
  }
  // the fridge: open, white and lit inside (never the windows' sky blue), the same light by night in the light layer
  const fridgeOpen = fixedArt('huis', 'koelkast', true, true, true);
  assert.ok(!fridgeOpen.includes('#dff3ff') && fixedArt('huis', 'koelkast', true, true).includes('#dff3ff'), 'the inside no longer sky blue');
  assert.match(lightArt('huis', 'koelkast', true), /fill="#fffdf4"/, 'the open fridge lit');
  assert.equal(lightArt('huis', 'koelkast', false), '', 'a closed fridge gives no light');
  // a lamp's glow only in the light layer, only while it is on
  assert.ok(!fixedArt('huis', 'lamp', true, true, true).includes('#ffe9a0') && fixedArt('huis', 'lamp', true, true).includes('#ffe9a0'));
  assert.match(lightArt('huis', 'lamp', true), /#ffe9a0/);
  assert.ok(lightArt('huis', 'lamp', true).endsWith(fixedArt('huis', 'lamp', true, true, true).replace(/^<g[^>]*>|<\/g>$/g, '')), 'the lamp drawn again over its glow');
  assert.equal(lightArt('huis', 'lamp', false), '');
  assert.match(lightArt('straat', 'lantaarn', true), /#ffe9a0/);
  for (const sc of SCENES) for (const f of sc.fixed) if (!['fridge', 'lamp', 'streetlamp'].includes(f.kind)) assert.equal(lightArt(sc.id, f.id, true), '', `${sc.id}: ${f.id} gives no light`);
  // the car: closed as before; open, the body's outline goes round the two door openings and two doors stand out from their
  // hinges at the front edges (x + 84 and x + 136, the car faces right), never a lid over the back
  const [cx, cy] = fixedOf(sceneById('straat'), 'auto').box;
  assert.equal(frontArt('straat', 'auto', false, true), frontArt('straat', 'auto', false));
  const open = frontArt('straat', 'auto', true, true);
  assert.ok(open.includes(`H${cx + 36}V${cy + 82}H${cx + 84}V${cy + 40}H${cx + 92}V${cy + 82}H${cx + 136}V${cy + 40}`), 'both door openings, open at the top (no bar across a friend)');
  assert.equal((open.match(/fill="#ffb3a8"/g) || []).length, 2, 'two open doors, their insides showing');
  for (const hinge of [cx + 84, cx + 136]) assert.ok(open.includes(`<path d="M${hinge} ${cy + 44}L`), `a door on its hinge at ${hinge}`);
  assert.ok(!open.includes(`M${cx + 136} ${cy + 44}l22 -8v40l-22 6z`), 'not the old lid');
  assert.match(fixedArt('straat', 'auto', true, false, true), /#5b6ee1/, 'the seats behind the open doors');
  // the screen: the flag, the light layer between what opens and the things, the bigger button only with it
  const src = readFileSync(new URL('../web/games/speelplek/speelplek.js', import.meta.url), 'utf8');
  assert.match(src, /const FIJN_FLAG = 'speelplek-fijn';/);
  assert.match(src, /const fijn = \(\) => isOn\(FIJN_FLAG\);/);
  assert.match(src, /const light = fijn\(\) \? /, 'no light layer with the flag off');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /<div id="sp-fixed-art" aria-hidden="true"><\/div>\s*<div id="sp-light" aria-hidden="true"><\/div>\s*<div id="sp-fixed">/);
  const css = readFileSync(new URL('../web/games/speelplek/speelplek.css', import.meta.url), 'utf8');
  assert.match(css, /\.sp-fijn \.sp-hud #sp-night \{ width: 60px; height: 60px; \}/, 'as big as the back button');
  assert.match(css, /\.sp-fijn \.sp-hud #sp-night svg \{ width: 40px; height: 40px; \}/);
  assert.match(css, /\.sp-fijn \.sp-hud \.sp-tools \{ align-items: center; \}/, 'the reset button beside it in the middle');
  assert.match(css, /#sp-scene\.night\.fijn #sp-fixed-art \{ filter: brightness\(0\.86\) saturate\(0\.88\); \}/, 'what opens as dark as the things by night');
  assert.ok(!/#sp-light[^{}]*\{[^}]*filter/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'the light layer is never darkened');
});

// The farm ('speelplek-boerderij'; Mark's mail of 26 Dec 2026: "Vrije speelplek: boerderij.")
test("the farm: a barn, a henhouse, a watering can and a tractor; cow, sheep, pig, hen, chick, eggs, hay, vegetables", () => {
  const sc = sceneById('boerderij');
  assert.equal(sc.free, false);
  assert.deepEqual(sc.fixed.map((f) => f.kind), ['barn', 'patch', 'henhouse', 'tractor']);
  for (const id of ['koe', 'schaap', 'varken', 'kip', 'kuiken', 'ei1', 'ei2', 'hooi', 'wortel', 'kool', 'pompoen', 'mandje']) assert.ok(thingOf(sc, id), id);
  assert.equal(meta.isLocked('boerderij', false), true);
  assert.equal(meta.isLocked('boerderij', true), false);
  // the barn takes the animals, the hay and a friend; the henhouse a hen, a chick or an egg; the basket eggs and vegetables
  let st = startState(sc);
  for (const f of sc.fixed) st = toggle(sc, st, f.id);
  assert.equal(putInto(sc, st, 'koe', 'stal')?.holder, 'stal');
  assert.equal(putInto(sc, st, 'ei1', 'mandje')?.holder, 'mandje');
  assert.equal(putInto(sc, st, 'wortel', 'mandje')?.holder, 'mandje');
  assert.equal(st.things.pompoen.on, 'mandje', 'the pumpkin starts in the basket');
  assert.equal(putInto(sc, st, 'koe', 'kippenhok'), null, 'no cow in the henhouse');
  assert.equal(putInto(sc, st, 'kip', 'kippenhok'), null, 'the henhouse is full: the chick and two eggs');
  assert.equal(putInto(sc, putInto(sc, st, 'ei1', 'mandje').state, 'kip', 'kippenhok')?.holder, 'kippenhok', 'an egg out, the hen in');
  assert.equal(putInto(sc, st, 'koe', 'trekker'), null, 'only a friend drives');
  // the street's basket took food before and still does; it holds no egg or vegetable of its own
  assert.ok(!sceneById('straat').things.some((t) => ['egg', 'veg'].includes(t.kind)));
});

test('the tractor drives over and back; the friend in it (and the hat on that friend) rides along, and so does its drop box', () => {
  const sc = sceneById('boerderij');
  let st = startState(sc);
  const t = fixedOf(sc, 'trekker');
  const r0 = resolve(sc, st);
  assert.equal(r0.blokje.parent, 'trekker');
  const box0 = dropBox(sc, st, 'trekker');
  st = toggle(sc, st, 'trekker');
  const r1 = resolve(sc, st);
  assert.equal(r1.blokje.x, r0.blokje.x + t.moves[0]);
  assert.equal(r1.zonnehoed.x, r0.zonnehoed.x + t.moves[0], 'the hat on Blokje too');
  assert.deepEqual(dropBox(sc, st, 'trekker'), [box0[0] + t.moves[0], box0[1], box0[2] + t.moves[0], box0[3]]);
  // a friend let go where the tractor is now goes into it; where it was, not
  st = dropAt(sc, st, 'blokje', 40, 420).state;
  assert.equal(targetAt(sc, st, 'punt', box0[0] + 30, box0[1] + 60), null);
  assert.equal(targetAt(sc, st, 'punt', box0[0] + 130, box0[1] + 60)?.holder, 'trekker');
  st = putInto(sc, st, 'punt', 'trekker').state;
  const back = decode(sc, encode(sc, st), encodeOpen(sc, st));
  assert.deepEqual(resolve(sc, back), resolve(sc, st), 'a tractor driven over with a friend in it saves and loads the same');
  st = toggle(sc, st, 'trekker');
  assert.equal(resolve(sc, st).punt.x, r0.blokje.x, 'and back');
});
