// Zoek de verschillen (web/games/verschillen/): the generator over many seeds per age with the real boxes of the
// drawings (boxes.js, measured in the browser): the band's number of differences, each of a kind of its band, big
// enough, apart, findable by a tap, with tap areas of at least MIN_HIT; never colour only (darker is a big solid thing,
// from 6-7, at most once); nothing floats (a holder never changes, an added thing stands on the ground or the water or
// floats in the sky, a moved one keeps its ground); no cloud over the sun (the keep-out areas); every thing named for the
// keyboard and screen-reader buttons, and every difference reachable by one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AGE_IDS, BANDS, KINDS, MAX_PER_KIND, LIGHT_MIN_AREA, MIN_HIT, MAX_SAME_THING, PAGE_W, PAGE_H, EFFECTS,
  makePuzzle, hitAt, starsFor, measurer, boxKey, thingsToMeasure, buttonsOf, nameKey, stateKey, column, groundTop, standsOn,
} from '../web/games/verschillen/rules.js';
import { KEEP_OUT, keepOut, surface, NO_SKY } from '../web/games/verschillen/places.js';
import { BOXES } from '../web/games/verschillen/boxes.js';
import { THING_NAMES } from '../web/games/verschillen/strings.js';
import { meta } from '../web/games/verschillen/meta.js';
import { meta as verhalen } from '../web/games/verhalen/meta.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import { sceneData } from '../web/games/verhalen/art.js';
import { SCENES, KUNST_SCENES, KUNST2_SCENES, FLOORS, MARKS, AFLOAT, FAR_SCALE } from '../web/games/verhalen/scenes.js';
import { STORIES, scenesOf } from '../web/games/verhalen/stories.js';

const box = (k) => {
  const b = BOXES[k];
  assert.ok(b, `no box for ${k}: run tools/gen-verschillen-boxes.py`);
  return { x: b[0], y: b[1], w: b[2], h: b[3] };
};
const measure = measurer(box);
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const centre = (b) => [b.x + b.w / 2, b.y + b.h / 2];
const PAGES = STORIES.flatMap(scenesOf);
const SEEDS = 12; // per page and age: 146 pages x 12 seeds x 3 ages, about a third of them make a puzzle

/** Every puzzle the generator makes for these pages and seeds, per age. */
const made = Object.fromEntries(AGE_IDS.map((age) => [age, []]));
for (const age of AGE_IDS) {
  for (const id of PAGES) {
    for (let s = 1; s <= SEEDS; s++) {
      const p = makePuzzle(sceneData(id), measure, age, s * 7919 + 13);
      if (p) made[age].push({ id, seed: s, p, scene: sceneData(id) });
    }
  }
}

test('the generator makes many puzzles at every age, from many pages', () => {
  for (const age of AGE_IDS) {
    const pages = new Set(made[age].map((m) => m.id));
    assert.ok(made[age].length > 250, `${age}: only ${made[age].length} puzzles`);
    assert.ok(pages.size > 60, `${age}: only ${pages.size} pages`);
  }
});

test('every puzzle: its band\'s number of differences, of its kinds, at most so many of a kind and of a thing', () => {
  for (const age of AGE_IDS) {
    const band = BANDS[age];
    for (const { id, p } of made[age]) {
      assert.equal(p.diffs.length, band.count, `${id} ${age}`);
      const per = {};
      const things = {};
      for (const d of p.diffs) {
        assert.ok(band.kinds.includes(d.kind), `${id} ${age}: ${d.kind}`);
        per[d.kind] = (per[d.kind] || 0) + 1;
        things[d.thing] = (things[d.thing] || 0) + 1;
        assert.ok(per[d.kind] <= MAX_PER_KIND[d.kind], `${id} ${age}: too many ${d.kind}`);
        assert.ok(things[d.thing] <= MAX_SAME_THING, `${id} ${age}: too many on ${d.thing}`);
        assert.ok(!EFFECTS.has(d.thing), `${id} ${age}: an effect mark (${d.thing}) is a difference`);
      }
    }
  }
});

test('darker (the one change of lightness) only from 6-7, at most once, a big solid thing, never lighter (#529)', () => {
  assert.ok(!BANDS.a3.kinds.includes('licht'));
  assert.equal(MAX_PER_KIND.licht, 1);
  for (const age of AGE_IDS) {
    for (const { id, p } of made[age]) {
      for (const pic of [p.a, p.b]) for (const it of pic.items) if (it[4]?.tint) assert.equal(it[4].tint, 'dark', `${id}: a tint that is not darker`);
      for (const d of p.diffs.filter((x) => x.kind === 'licht')) {
        assert.ok(d.boxes[0].w * d.boxes[0].h >= LIGHT_MIN_AREA * PAGE_W * PAGE_H, `${id} ${age}: a small darker thing`);
        assert.ok(!MARKS.includes(d.thing), `${id} ${age}: a darker mark`);
      }
    }
  }
});

test('never colour only: every other difference changes presence, shape, place, size or orientation', () => {
  for (const age of AGE_IDS) {
    for (const { id, p } of made[age]) {
      // the pictures differ in nothing but what the differences say: same things, except the changed ones
      p.diffs.forEach((d, i) => {
        const tagged = (side) => p[side].items.filter((_, k) => p.tags[side][k]?.diff === i);
        const [A, B] = [tagged('a'), tagged('b')];
        if (d.kind === 'weg' || d.kind === 'erbij') {
          assert.equal(A.length + B.length, 1, `${id} ${age} ${d.kind}: in one picture only`);
          return;
        }
        assert.equal(A.length, 1, `${id} ${age} ${d.kind}`);
        assert.equal(B.length, 1, `${id} ${age} ${d.kind}`);
        const [a, b] = [A[0], B[0]];
        const shape = (it) => boxKey(it);
        if (d.kind === 'anders') assert.notEqual(shape(a), shape(b), `${id} ${age}: anders without a new shape`);
        if (d.kind === 'gespiegeld') assert.notEqual(!!a[4].flip, !!b[4].flip, `${id} ${age}: not turned`);
        if (d.kind === 'grootte') assert.ok(Math.abs(a[3] / b[3] - 1) > 0.2, `${id} ${age}: hardly resized`);
        if (d.kind === 'verplaatst') assert.ok(Math.abs(a[1] - b[1]) >= 55 && a[2] === b[2], `${id} ${age}: hardly moved`);
        if (d.kind === 'licht') assert.ok(shape(a) === shape(b) && a[1] === b[1] && a[3] === b[3] && (a[4].tint === 'dark') !== (b[4].tint === 'dark'), `${id} ${age}: darker changes only lightness`);
      });
      // and nothing else differs: the untagged things are the same in both pictures, in order
      const plain = (side) => p[side].items.filter((_, k) => !p.tags[side][k]).map((it) => JSON.stringify(it));
      assert.deepEqual(plain('a'), plain('b'), `${id} ${age}: a change that is no difference`);
    }
  }
});

test('apart, big enough, on the page, and a tap in the middle of each finds it; tap areas at least MIN_HIT', () => {
  for (const age of AGE_IDS) {
    const band = BANDS[age];
    for (const { id, p } of made[age]) {
      p.diffs.forEach((d, i) => {
        for (const b of d.boxes) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= PAGE_W && b.y + b.h <= PAGE_H, `${id} ${age}: off the page`);
        assert.ok(d.boxes[0].w * d.boxes[0].h >= band.minArea * PAGE_W * PAGE_H - 1e-6 || d.kind === 'verplaatst', `${id} ${age}: ${d.kind} ${d.thing} too small`);
        for (const h of d.hits) assert.ok(h.w >= MIN_HIT && h.h >= MIN_HIT, `${id} ${age}: a tap area of ${h.w} x ${h.h}`);
        for (const b of d.boxes) assert.equal(hitAt(p, ...centre(b)), i, `${id} ${age}: a tap on difference ${i}`);
        p.diffs.forEach((e, j) => {
          if (j > i) for (const a of d.boxes) for (const b of e.boxes) assert.ok(!overlaps(a, b), `${id} ${age}: differences ${i} and ${j} overlap`);
        });
        // a moved thing lands in another fifth of the picture (the buttons say where a thing is)
        if (d.kind === 'verplaatst') assert.notEqual(column(d.boxes[0]), column(d.boxes[1]), `${id} ${age}: moved within its fifth`);
      });
      // found ones are not found again; with all found, nothing is
      assert.equal(hitAt(p, ...centre(p.diffs[0].boxes[0]), new Set(p.diffs.map((_, i) => i))), -1);
    }
  }
});

test('nothing floats: a holder never changes, a held thing changes at most in lightness, added and moved things stand', () => {
  for (const age of AGE_IDS) {
    for (const { id, p, scene } of made[age]) {
      // a thing that stands on, sits in or is held by another: its holder (of that kind, touching it) is in both pictures as it was
      for (const it of scene.items) {
        const by = it[4]?.by;
        if (!by) continue;
        const same = (pic, x) => pic.items.some((y) => y[0] === x[0] && y[1] === x[1] && y[2] === x[2] && y[3] === (x[3] ?? 1) && !y[4].flip === !x[4]?.flip && boxKey(y) === boxKey(x));
        assert.ok(same(p.a, it) && same(p.b, it), `${id} ${age}: ${it[0]} (on ${by}) moved, went or changed shape`);
        const held = measure(it);
        const holders = scene.items.filter((h) => h[0] === by && overlaps({ ...measure(h), x: measure(h).x - 12, y: measure(h).y - 12, w: measure(h).w + 24, h: measure(h).h + 24 }, held));
        for (const h of holders) assert.ok(same(p.a, h) && same(p.b, h), `${id} ${age}: ${h[0]} holds ${it[0]} and changed`);
      }
      // a hole someone stands in (its front edge before the legs) stays as it is, both parts, never darker either
      for (const f of scene.items.filter((it) => it[4]?.front)) {
        for (const it of scene.items.filter((h) => h[0] === f[0] && h[1] === f[1] && h[2] === f[2])) {
          const same = (pic) => pic.items.some((y) => y[0] === it[0] && y[1] === it[1] && y[2] === it[2] && y[3] === (it[3] ?? 1) && !y[4].tint && boxKey(y) === boxKey(it));
          assert.ok(same(p.a) && same(p.b), `${id} ${age}: the ${it[0]} someone stands in changed`);
        }
      }
      for (const d of p.diffs) {
        const side = d.kind === 'erbij' ? d.side : null;
        if (d.kind === 'erbij') {
          const it = p[side].items.find((_, k) => p.tags[side][k]?.diff === p.diffs.indexOf(d));
          const b = measure(it);
          if (MARKS.includes(it[0])) {
            assert.ok(!NO_SKY.includes(scene.bg), `${id}: a ${it[0]} added under a roof`);
            for (const [x, y] of [[b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) assert.equal(surface(scene.bg, x, Math.min(y, PAGE_H - 1)), 'sky', `${id} ${age}: an added ${it[0]} over the ground`);
            for (const k of keepOut(scene.bg)) assert.ok(!overlaps(k, b), `${id} ${age}: an added ${it[0]} over the background's drawing ${JSON.stringify(k)}`);
          } else {
            const on = AFLOAT.includes(it[0]) ? 'water' : 'ground';
            assert.equal(surface(scene.bg, it[1], Math.min(it[2] + 6, PAGE_H - 1)), on, `${id} ${age}: an added ${it[0]} at ${it[1]},${it[2]} not on the ${on}`);
          }
        }
        if (d.kind === 'verplaatst') {
          const i = p.diffs.indexOf(d);
          const moved = p[d.side].items.find((_, k) => p.tags[d.side][k]?.diff === i);
          const other = p[d.side === 'a' ? 'b' : 'a'].items.find((_, k) => p.tags[d.side === 'a' ? 'b' : 'a'][k]?.diff === i);
          const on = standsOn(moved);
          if (on === 'mark') continue;
          const was = surface(scene.bg, other[1], Math.min(other[2] + 6, PAGE_H - 1));
          const now = surface(scene.bg, moved[1], Math.min(moved[2] + 6, PAGE_H - 1));
          assert.ok(now === was || (now === 'far' && moved[3] <= FAR_SCALE) || (was === 'far' && now === 'ground'), `${id} ${age}: ${moved[0]} moved from ${was} to ${now}`);
        }
        if (d.kind === 'grootte' && MARKS.includes(d.thing)) {
          // a cloud grows only in the sky, never over the grass (the design's v5)
          const i = p.diffs.indexOf(d);
          const it = p[d.side].items.find((_, k) => p.tags[d.side][k]?.diff === i);
          const b = measure(it);
          assert.equal(surface(scene.bg, b.x + b.w / 2, Math.min(b.y + b.h, PAGE_H - 1)), 'sky', `${id} ${age}: a ${d.thing} grown onto the ground`);
        }
      }
    }
  }
});

test('an effect mark (zzz, motion lines) never loses the thing it belongs to', () => {
  for (const age of AGE_IDS) {
    for (const { id, p, scene } of made[age]) {
      for (const fx of scene.items.filter((it) => EFFECTS.has(it[0]))) {
        const near = { ...measure(fx) };
        const zone = { x: near.x - 30, y: near.y - 30, w: near.w + 60, h: near.h + 60 };
        for (const d of p.diffs) {
          if (d.kind === 'erbij') continue;
          for (const b of d.boxes) {
            const own = scene.items.find((it) => it[0] === d.thing && overlaps(measure(it), b) && overlaps(measure(it), zone));
            assert.ok(!own, `${id} ${age}: ${d.thing} by the ${fx[0]} changed (${d.kind})`);
          }
        }
      }
    }
  }
});

test('the same scene and seed give the same puzzle', () => {
  const sc = sceneData('schildpad.3');
  for (const age of AGE_IDS) assert.deepEqual(makePuzzle(sc, measure, age, 77), makePuzzle(sc, measure, age, 77));
});

test('stars count hints only; 3-5 always 3', () => {
  for (const h of [0, 1, 2, 9]) assert.equal(starsFor('a3', h), 3);
  assert.deepEqual([0, 1, 2, 5].map((h) => starsFor('a6', h)), [3, 2, 1, 1]);
  assert.deepEqual([0, 1, 2, 5].map((h) => starsFor('a8', h)), [3, 2, 1, 1]);
});

test('every background has keep-out areas on the page, and the sun of the meadow is one', () => {
  for (const bg of Object.keys(FLOORS)) {
    assert.ok(Object.hasOwn(KEEP_OUT, bg), `KEEP_OUT.${bg}`);
    for (const [x, y, w, h] of KEEP_OUT[bg]) assert.ok(w > 0 && h > 0 && x < PAGE_W && y < PAGE_H && x + w > 0 && y + h > 0, `${bg}: ${[x, y, w, h]}`);
  }
  assert.ok(keepOut('meadow').some((k) => overlaps(k, { x: 338, y: 50, w: 4, h: 4 })), 'the sun of the meadow');
  assert.equal(groundTop(FLOORS.meadow), 232);
  assert.equal(surface('dyke', 300, 250), 'water');
});

test('every thing a puzzle can draw has its box (boxes.js), and the boxes follow place (translate, scale)', () => {
  const scenes = [...Object.values(SCENES), ...Object.values(KUNST_SCENES), ...Object.values(KUNST2_SCENES)];
  const missing = thingsToMeasure(scenes).map((it) => boxKey(it)).filter((k) => !BOXES[k]);
  assert.deepEqual(missing, [], 'run tools/gen-verschillen-boxes.py');
  const b = box('bush');
  assert.deepEqual(measure(['bush', 100, 200, 2, { on: 'on', by: 'x', tint: 'dark' }]), { x: 100 + 2 * b.x, y: 200 + 2 * b.y, w: 2 * b.w, h: 2 * b.h });
});

test('every thing has a name in every language, and every look and change its words (the keyboard buttons)', () => {
  const T = allStrings();
  const scenes = [...Object.values(SCENES), ...Object.values(KUNST_SCENES), ...Object.values(KUNST2_SCENES)];
  const keys = new Set(['empty']);
  for (const it of thingsToMeasure(scenes)) if (!EFFECTS.has(it[0])) keys.add(nameKey(it));
  for (const k of keys) assert.ok(THING_NAMES.includes(k), `no name for ${k}`);
  for (const l of LANGS) {
    for (const k of THING_NAMES) assert.ok(T[l][`verschillen.aria.thing.${k}`]?.trim(), `${l}: verschillen.thing.${k}`);
    for (const it of thingsToMeasure(scenes)) {
      const s = stateKey(it);
      if (s) assert.ok(T[l][`verschillen.aria.state.${s}`], `${l}: state ${s}`);
    }
    for (const c of ['bigger', 'smaller', 'turned', 'dark']) assert.ok(T[l][`verschillen.aria.change.${c}`], `${l}: change ${c}`);
    for (let c = 0; c < 5; c++) assert.ok(T[l][`verschillen.aria.where.${c}`], `${l}: where ${c}`);
  }
});

test('keyboard and screen readers: every difference has a button, a thing that went has its empty place', () => {
  for (const age of AGE_IDS) {
    for (const { id, p } of made[age]) {
      const a = buttonsOf(p, 'a', measure);
      const b = buttonsOf(p, 'b', measure);
      p.diffs.forEach((d, i) => {
        assert.ok([...a, ...b].some((x) => x.diff === i), `${id} ${age}: no button for difference ${i} (${d.kind})`);
        if (d.kind === 'weg') assert.ok((d.side === 'a' ? a : b).some((x) => x.diff === i && x.name === 'empty'), `${id} ${age}: no empty place where the ${d.thing} went`);
        if (d.kind === 'erbij') assert.ok((d.side === 'a' ? b : a).some((x) => x.diff === i && x.name === 'empty'), `${id} ${age}: no empty place for the added ${d.thing}`);
      });
      for (const x of [...a, ...b]) assert.ok(x.name && x.col >= 0 && x.col < 5, `${id}: a button without a name or place`);
      // in reading order, left to right
      for (const list of [a, b]) for (let k = 1; k < list.length; k++) assert.ok(centre(list[k - 1].box)[0] <= centre(list[k].box)[0]);
      // two pictures' buttons tell each difference apart: the same name, look, change and place on both sides is no difference
      p.diffs.forEach((d, i) => {
        if (d.kind === 'weg' || d.kind === 'erbij') return;
        const words = (x) => `${x.name}|${x.state}|${x.change}|${x.col}`;
        const wa = a.filter((x) => x.diff === i).map(words);
        const wb = b.filter((x) => x.diff === i).map(words);
        assert.notDeepEqual(wa, wb, `${id} ${age}: difference ${i} (${d.kind} ${d.thing}) reads the same on both sides`);
      });
    }
  }
});

test('free: the pictures of the free stories, the same split as Verhalen (#529), at every age', () => {
  assert.deepEqual(meta.freeStories, verhalen.freeStories);
  for (const s of STORIES) assert.equal(meta.isLocked({ story: s.id }, false), !verhalen.freeStories.includes(s.id), s.id);
  for (const s of STORIES) assert.equal(meta.isLocked({ story: s.id }, true), false);
  assert.deepEqual(KINDS, ['weg', 'erbij', 'anders', 'verplaatst', 'grootte', 'licht', 'gespiegeld']);
});
