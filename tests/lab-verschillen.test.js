// Zoek de verschillen's generator (tools/lab/verschillen-gen.js, the lab page of docs/plans/designs-2026-12b.md): every
// puzzle has its band's number of differences, apart from each other, each big enough, each findable by a tap, none of
// colour only, and nothing that stands on or holds another thing is taken away or moved (nothing floats).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, MAX_PER_KIND, LIGHT_MIN_AREA, MIN_HIT, MAX_SAME_THING, makePuzzle, hitAt, puzzleFrom, groundTop } from '../tools/lab/verschillen-gen.js';
import { SCENES, FLOORS } from '../web/games/verhalen/scenes.js';

// a rough stand-in for the page's getBBox: a thing covers about 70 x 70 at scale 1, standing on its feet
const measure = ([, x, y, s = 1]) => ({ x: x - 35 * s, y: y - 70 * s, w: 70 * s, h: 70 * s });
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const centre = (b) => [b.x + b.w / 2, b.y + b.h / 2];

test('every band: the right number of differences, apart, big enough, findable, the kinds of its band', () => {
  for (const [band, cfg] of Object.entries(BANDS)) {
    let made = 0;
    for (const [id, sc] of Object.entries(SCENES)) {
      for (const seed of [1, 2, 3]) {
        const p = makePuzzle(sc, FLOORS[sc.bg], measure, band, seed);
        if (!p) continue;
        made++;
        assert.equal(p.diffs.length, cfg.count, `${id} ${band}`);
        const per = {};
        for (const d of p.diffs) {
          assert.ok(cfg.kinds.includes(d.kind), `${id} ${band}: ${d.kind}`);
          per[d.kind] = (per[d.kind] || 0) + 1;
          assert.ok(per[d.kind] <= MAX_PER_KIND[d.kind], `${id} ${band}: too many ${d.kind}`);
          for (const b of d.boxes) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 400 && b.y + b.h <= 300, `${id}: a difference off the page`);
        }
        // apart: no two differences' boxes overlap, and a tap in the middle of each finds that one
        p.diffs.forEach((d, i) => {
          p.diffs.forEach((e, j) => {
            if (j > i) for (const a of d.boxes) for (const b of e.boxes) assert.ok(!overlaps(a, b), `${id} ${band}: differences ${i} and ${j} overlap`);
          });
          for (const b of d.boxes) assert.equal(hitAt(p, ...centre(b)), i, `${id} ${band}: a tap on difference ${i}`);
          for (const h of d.hits) assert.ok(h.w >= MIN_HIT && h.h >= MIN_HIT, `${id} ${band}: a small tap area`);
        });
        // found ones are not found again; with all found, nothing is
        assert.equal(hitAt(p, ...centre(p.diffs[0].boxes[0]), new Set(p.diffs.map((_, i) => i))), -1);
        // nothing floats: a thing another stands on is in both pictures, at the same place and size
        const named = new Set(sc.items.map((it) => it[4]?.by).filter(Boolean));
        for (const it of sc.items.filter((x) => named.has(x[0]))) {
          const same = (pic) => pic.items.some((x) => x[0] === it[0] && x[1] === it[1] && x[2] === it[2] && x[3] === (it[3] ?? 1) && !x[4].flip === !it[4]?.flip);
          assert.ok(same(p.a) && same(p.b), `${id} ${band}: ${it[0]} carries another thing and changed`);
        }
        // colour is never the only change: a 'licht' thing is drawn much lighter or darker (a tint the page draws)
        for (const pic of [p.a, p.b]) for (const it of pic.items) if (it[4]?.tint) assert.ok(['dark', 'light'].includes(it[4].tint));
        for (const pic of [p.a, p.b]) for (const it of pic.items) if (it[4]?.tint) assert.equal(it[4].tint, 'dark', 'lightness changes are always darker');
        for (const d of p.diffs.filter((x) => x.kind === 'licht')) assert.ok(d.boxes[0].w * d.boxes[0].h >= LIGHT_MIN_AREA * 400 * 300, `${id} ${band}: a small lighter/darker thing`);
      }
    }
    assert.ok(made > 100, `${band}: only ${made} puzzles from ${Object.keys(SCENES).length} scenes x 3 seeds`);
  }
});

test('the same seed makes the same puzzle', () => {
  const sc = SCENES['schildpad.3'];
  const a = makePuzzle(sc, FLOORS[sc.bg], measure, '8-10', 7);
  const b = makePuzzle(sc, FLOORS[sc.bg], measure, '8-10', 7);
  assert.deepEqual(a, b);
});

test('puzzleFrom always finds a puzzle for every band', () => {
  for (const band of Object.keys(BANDS)) for (let seed = 1; seed <= 40; seed++) assert.ok(puzzleFrom(SCENES, (bg) => FLOORS[bg], measure, band, seed), `${band} ${seed}`);
});

test('the ground is read from the floors', () => {
  assert.equal(groundTop(FLOORS.meadow), 232);
  assert.equal(groundTop(FLOORS.sky), null);
});
