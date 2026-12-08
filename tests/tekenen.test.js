// Tekenen: the mirror maths, a drawing as text (encode, decode, simplify, the size cap), the paint
// bucket's flood fill and the unsmoothed strokes of "Gladde lijnen" off, the free cap, the save
// section in storage.js and its rule for Voortgang overzetten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXES, axisAngles, transforms, apply, copies } from '../web/games/tekenen/symmetry.js';
import { GRID, STAMPS, SIZES, FREE_DRAWINGS, MAX_DRAWINGS, MAX_FILLS, STROKE_TOLERANCE, RAW_TOLERANCE, encode, decode, visible, simplify, pack, mayKeep, newId, isDrawingText, finishStroke } from '../web/games/tekenen/drawing.js';
import { FILL_PX, FILL_TOLERANCE, FILL_GROW, CORE, floodMask, grow, crop, fillArea, changesNothing, rgbOf } from '../web/games/tekenen/fill.js';
import { PALETTE, WHITE } from '../web/games/kleuren/art.js';
import { createSession } from '../web/games/tekenen/session.js';
import { meta } from '../web/games/tekenen/meta.js';
import * as store from '../web/js/storage.js';
import { sanitizePayload, mergeTransfer, replaceTransfer, payloadOf, hasArt, countDrawings, droppedDrawings, summarize, encodeSave, decodeText, fitParts, saveToParts, DRAWINGS_BUDGET } from '../web/js/transfer.js';
import { backAction } from '../web/js/back.js';
import { GAMES } from '../web/js/games.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;
const sameMap = (m, n) => near(m.a, n.a) && near(m.b, n.b) && near(m.c, n.c) && near(m.d, n.d);
const compose = (m, n) => ({ a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d });

// ---------- symmetry ----------

test('symmetry: n mirror lines give the 2n maps of the dihedral group, closed and distinct', () => {
  assert.deepEqual([...AXES], [2, 4, 6, 8]);
  assert.deepEqual(transforms(0), [{ a: 1, b: 0, c: 0, d: 1 }]);
  for (const n of AXES) {
    const g = transforms(n);
    assert.equal(g.length, 2 * n);
    assert.ok(sameMap(g[0], { a: 1, b: 0, c: 0, d: 1 }), 'the first copy is the stroke as drawn');
    for (const m of g) {
      const det = m.a * m.d - m.b * m.c;
      assert.ok(near(Math.abs(det), 1), 'no stretching');
      assert.ok(near(m.a * m.a + m.b * m.b, 1) && near(m.a * m.c + m.b * m.d, 0), 'turns and mirrors only');
    }
    assert.equal(g.filter((m) => near(m.a * m.d - m.b * m.c, -1)).length, n, 'n mirror images');
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) assert.ok(!sameMap(g[i], g[j]), `n=${n}: maps ${i} and ${j} are the same`);
    for (const m of g) for (const k of g) assert.ok(g.some((x) => sameMap(x, compose(m, k))), `n=${n}: not closed`);
  }
});

test('symmetry: the first line is upright (left and right mirror), every line is a fixed line of its mirror', () => {
  for (const n of AXES) {
    const angles = axisAngles(n);
    assert.equal(angles.length, n);
    assert.ok(near(angles[0], Math.PI / 2));
    const g = transforms(n);
    assert.ok(g.some((m) => sameMap(m, { a: -1, b: 0, c: 0, d: 1 })), `n=${n}: no left-right mirror`);
    angles.forEach((th, k) => {
      const [x, y] = apply(g[n + k], 100 * Math.cos(th), 100 * Math.sin(th));
      assert.ok(near(x, 100 * Math.cos(th)) && near(y, 100 * Math.sin(th)), `n=${n}: line ${k} moves`);
    });
    // lines at equal angles, all different
    for (let k = 1; k < n; k++) assert.ok(near(angles[k] - angles[k - 1], Math.PI / n));
  }
});

test('symmetry: copies of a point keep their distance to the middle and are all different', () => {
  for (const n of AXES) {
    const pts = copies(3000, 1200, n, GRID);
    assert.equal(pts.length, 2 * n);
    const r = Math.hypot(3000 - GRID / 2, 1200 - GRID / 2);
    for (const [x, y] of pts) assert.ok(near(Math.hypot(x - GRID / 2, y - GRID / 2), r));
    assert.equal(new Set(pts.map(([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`)).size, 2 * n);
    // the middle stays the middle
    for (const [x, y] of copies(GRID / 2, GRID / 2, n, GRID)) assert.ok(near(x, GRID / 2) && near(y, GRID / 2));
  }
  assert.deepEqual(copies(10, 20, 0, GRID), [[10, 20]]);
  // two lines: the four corners of a rectangle around the middle
  const four = copies(2048 + 300, 2048 - 100, 2, GRID).map(([x, y]) => [Math.round(x), Math.round(y)]);
  assert.deepEqual(four.sort(), [[1748, 1948], [1748, 2148], [2348, 1948], [2348, 2148]].sort());
});

// ---------- a drawing as text ----------

const sample = () => [
  { k: 's', c: 7, z: 1, a: 0, pts: [[10, 20], [400, 380], [4095, 0]] },
  { k: 'p', s: 4, c: 10, z: 2, a: 6, x: 2048, y: 3000 },
  { k: 's', c: 15, z: 0, a: 8, pts: [[1000, 1000]] },
];

test('drawing: encode and decode give the same items back; a "clear" hides what came before', () => {
  const items = sample();
  const text = encode(items);
  assert.match(text, store.DRAWING_RE);
  assert.deepEqual(decode(text), items);
  assert.deepEqual(decode(encode([...items, { k: 'c' }, items[1]])), [items[1]]);
  assert.deepEqual(visible([...items, { k: 'c' }]), []);
  assert.equal(encode([]), '');
  assert.deepEqual(decode(''), []);
  // coordinates stay on the page
  assert.deepEqual(decode(encode([{ k: 'p', s: 0, c: 0, z: 0, a: 0, x: -50, y: 99999 }]))[0], { k: 'p', s: 0, c: 0, z: 0, a: 0, x: 0, y: GRID - 1 });
});

test('drawing: damaged items are skipped and decode never throws', () => {
  const good = encode(sample());
  for (const bad of ['x', '....', 'sAAA', 'sHB', 'sHBdAAAA', 'p9AAAAAAA', 'pAAAZAAAA', 'sZZAAAAA', 'sHBAAA', 'sHBA!!AA', null, 42, {}, 'p'.repeat(1e5)]) {
    assert.doesNotThrow(() => decode(bad));
  }
  assert.deepEqual(decode(`zz.${good}.sHB`), sample()); // the good ones are kept
  assert.equal(decode('sHBdAAAA').length, 0, 'a mirror of 3 lines does not exist');
  assert.equal(STAMPS.length, 7, 'five stamps, then the circle and the square (7 Dec 2026)');
});

test('drawing: simplify keeps the shape with fewer points', () => {
  const line = Array.from({ length: 200 }, (_, i) => [i * 10, i * 10]);
  assert.deepEqual(simplify(line, 4), [[0, 0], [1990, 1990]]);
  const zig = [[0, 0], [100, 300], [200, 0], [300, 300]];
  assert.deepEqual(simplify(zig, 4), zig);
  assert.deepEqual(simplify([[5, 5], [5, 5], [5, 5]], 4), [[5, 5]]);
  const wave = Array.from({ length: 400 }, (_, i) => [i * 8, Math.round(2000 + 600 * Math.sin(i / 20))]);
  const s = simplify(wave, 4);
  assert.ok(s.length < wave.length / 3, `${s.length} points left`);
  for (const p of wave) {
    // every original point stays close to the kept line
    const d = Math.min(...s.slice(1).map((q, i) => segDist(p, s[i], q)));
    assert.ok(d <= 4.0001, `a point moved ${d}`);
  }
});

function segDist([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

test('drawing: pack stays under the cap, coarser if needed, and says when the page is full', () => {
  assert.equal(pack(sample()), encode(sample()));
  // a long wobbly scribble: too big as drawn, fits when coarser
  const wobble = Array.from({ length: 1500 }, (_, i) => [100 + (i % 400) * 9, 200 + Math.floor(i / 400) * 900 + (i % 2) * 12]);
  const items = Array.from({ length: 4 }, () => ({ k: 's', c: 1, z: 1, a: 0, pts: wobble }));
  assert.ok(encode(items).length > store.DRAWING_MAX);
  const text = pack(items);
  assert.ok(text && text.length <= store.DRAWING_MAX);
  assert.equal(decode(text).length, 4);
  // thousands of dots cannot get coarser: full
  const dots = Array.from({ length: 4000 }, (_, i) => ({ k: 's', c: 0, z: 0, a: 0, pts: [[i, i]] }));
  assert.equal(pack(dots), null);
  assert.equal(pack([]), '');
  assert.equal(SIZES.length, 3);
});

test('drawing: the free version keeps 3 drawings, the full version up to MAX_DRAWINGS', () => {
  assert.equal(FREE_DRAWINGS, 3);
  assert.equal(meta.free, FREE_DRAWINGS);
  assert.equal(mayKeep({ owned: false, count: 0, saved: false }), true);
  assert.equal(mayKeep({ owned: false, count: 2, saved: false }), true);
  assert.equal(mayKeep({ owned: false, count: 3, saved: false }), false);
  assert.equal(mayKeep({ owned: false, count: 7, saved: true }), true, 'a kept drawing can always be changed');
  assert.equal(mayKeep({ owned: true, count: 3, saved: false }), true);
  assert.equal(mayKeep({ owned: true, count: MAX_DRAWINGS - 1, saved: false }), true);
  assert.equal(mayKeep({ owned: true, count: MAX_DRAWINGS, saved: false }), false);
  assert.equal(MAX_DRAWINGS, store.DRAWINGS_KEEP);
  const id = newId(1.7e12, 0.5);
  assert.match(id, /^d[0-9a-z]+$/);
  assert.notEqual(newId(1.7e12, 0.1), newId(1.7e12, 0.9));
});

test('the game is registered after Kleurplaten, and back on a drawing goes to "my drawings"', () => {
  const ids = GAMES.map((g) => g.id);
  assert.equal(ids.indexOf('tekenen'), ids.indexOf('kleuren') + 1);
  assert.equal(GAMES.find((g) => g.id === 'tekenen').status, 'ready');
  assert.equal(backAction({ screen: 'tekenen' }), 'tekenen-list');
  assert.equal(backAction({ screen: 'tekenen', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'tekenen-list' }), 'home');
});

// ---------- the save ----------

function fakePreferences() {
  const m = new Map();
  return { get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }), set: async ({ key, value }) => void m.set(key, value), dump: () => Object.fromEntries(m) };
}
const noLegacy = { getItem: () => null };
const fresh = () => store.init({ backend: store.preferencesBackend(fakePreferences()), legacyStorage: noLegacy });
const dot = (c = 0) => `s${'ABCDEFGHIJKLMNOP'[c]}AAAAAA`; // one dot in colour c: the smallest drawing

test('storage: drawings are kept in their own section; an empty one is deleted; bad text is refused', async () => {
  const prefs = fakePreferences();
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: noLegacy });
  const text = encode(sample());
  assert.equal(store.saveDrawing('tekenen', 'd1', text, 1000), true);
  assert.equal(store.saveDrawing('tekenen', 'd2', dot(), 2000), true);
  assert.equal(store.countDrawings('tekenen'), 2);
  assert.deepEqual(store.loadDrawing('tekenen', 'd1'), { s: text, t: 1000 });
  for (const bad of ['no spaces!', 'A'.repeat(store.DRAWING_MAX + 1), 'sAAA.', '....', 'zzzzzzzz', 42, null]) {
    assert.equal(store.saveDrawing('tekenen', 'd3', bad, 3000), false, `stored ${String(bad).slice(0, 12)}`);
  }
  assert.equal(isDrawingText('sAAA.'), false, 'a text without a stroke is no drawing');
  assert.equal(store.loadDrawing('tekenen', 'd3'), null);
  assert.equal(store.saveDrawing('tekenen', 'd2', '', 4000), true); // deleted
  assert.equal(store.loadDrawing('tekenen', 'd2'), null);
  assert.deepEqual(Object.keys(store.loadDrawings('tekenen')), ['d1']);
  assert.equal(store.saveDrawing('tekenen', 'never', '', 5000), true); // nothing to delete: no marker
  await store.flushed();
  const saved = JSON.parse(prefs.dump()[store.SAVE_KEY]);
  assert.deepEqual(saved.games.tekenen, { drawings: { d1: { s: text, t: 1000 }, d2: { t: 4000, gone: true } } });
  assert.equal(store.loadGameOption('tekenen', 'drawings', 'none'), 'none');
  assert.throws(() => store.saveGameOption('tekenen', 'drawings', {}), /saveDrawing/);
});

test('storage: a drawing keeps fields a newer version wrote', async () => {
  const prefs = fakePreferences();
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: noLegacy });
  store.saveDrawing('tekenen', 'd1', dot(1), 10);
  // a newer app added a field; this version must not drop it
  store.snapshot(); // (read-only copy)
  const doc = { version: 1, games: { tekenen: { drawings: { d1: { s: dot(1), t: 10, title: 'Zon' } } } }, settings: {}, purchase: {} };
  await store.init({ backend: store.preferencesBackend({ get: async () => ({ value: JSON.stringify(doc) }), set: async () => {} }), legacyStorage: noLegacy });
  store.saveDrawing('tekenen', 'd1', dot(2), 20);
  assert.deepEqual(store.snapshot().games.tekenen.drawings.d1, { s: dot(2), t: 20, title: 'Zon' });
  store.saveDrawing('tekenen', 'd1', '', 30);
  assert.deepEqual(store.snapshot().games.tekenen.drawings.d1, { t: 30, gone: true, title: 'Zon' });
});

test('storage: a new drawing beyond DRAWINGS_KEEP is refused, never one of the kept ones dropped', async () => {
  await fresh();
  for (let i = 0; i < store.DRAWINGS_KEEP; i++) assert.equal(store.saveDrawing('tekenen', `d${i}`, dot(), 1000 + i), true);
  assert.equal(store.saveDrawing('tekenen', 'one-more', dot(), 5000), false);
  assert.equal(store.countDrawings('tekenen'), store.DRAWINGS_KEEP);
  assert.ok(store.loadDrawing('tekenen', 'd0'), 'the oldest is still there');
  assert.equal(store.saveDrawing('tekenen', 'd0', dot(3), 6000), true, 'a kept one can still change');
});

test('storage: a full or blocked web storage is reported (writeFailing), and the save stays in memory', async () => {
  let full = true;
  const m = new Map();
  const ls = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      if (full) {
        const e = new Error('quota');
        e.name = 'QuotaExceededError';
        throw e;
      }
      m.set(k, v);
    },
  };
  const warn = console.warn;
  console.warn = () => {};
  try {
    await store.init({ backend: store.localStorageBackend(ls), legacyStorage: noLegacy });
    store.saveDrawing('tekenen', 'd1', dot(), 1);
    await store.flushed();
    assert.equal(store.writeFailing(), true);
    assert.ok(store.loadDrawing('tekenen', 'd1'), 'still in memory');
    full = false;
    store.retryFailedWrite();
    await store.flushed();
    assert.equal(store.writeFailing(), false);
    assert.ok(JSON.parse(m.get(store.SAVE_KEY)).games.tekenen.drawings.d1);
  } finally {
    console.warn = warn;
  }
});

test('mergeSaves: per drawing the newer one wins, a later delete stays deleted', () => {
  const stored = { version: 1, games: { tekenen: { drawings: { a: { s: 'sAAAAAAA', t: 10 }, b: { s: 'sBAAAAAA', t: 30 }, c: { s: 'sCAAAAAA', t: 5 } } } }, settings: {}, purchase: {} };
  const session = { games: { tekenen: { drawings: { a: { s: 'sDAAAAAA', t: 20 }, b: { s: 'sEAAAAAA', t: 25 }, c: { t: 8, gone: true }, d: { s: 'sFAAAAAA', t: 1 } } } }, purchase: {}, settings: {} };
  const out = store.mergeSaves(stored, session, false).games.tekenen.drawings;
  assert.deepEqual(out, { a: { s: 'sDAAAAAA', t: 20 }, b: { s: 'sBAAAAAA', t: 30 }, c: { t: 8, gone: true }, d: { s: 'sFAAAAAA', t: 1 } });
});

test('mergeDrawings: the receiver never loses its own drawings; the oldest that came in are left out', () => {
  const many = (prefix, n, t0) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${prefix}${i}`, { s: dot(i % 16), t: t0 + i }]));
  // a full album receives 100 newer drawings: all of its own stay, none of the new ones fit
  const full = many('mine', 100, 1000);
  const fullBefore = JSON.parse(JSON.stringify(full));
  assert.equal(store.mergeDrawings(full, many('new', 100, 9000)), 100);
  assert.deepEqual(full, fullBefore);
  // a free device with 3 receives 100: its 3 stay, the 97 newest come in, the 3 oldest stay out
  const three = many('mine', 3, 50000);
  assert.equal(store.mergeDrawings(three, many('new', 100, 1)), 3);
  assert.equal(Object.keys(three).length, 100);
  for (const id of ['mine0', 'mine1', 'mine2', 'new3', 'new99']) assert.ok(three[id], id);
  for (const id of ['new0', 'new1', 'new2']) assert.equal(three[id], undefined, id);
  // a drawing deleted here that comes back newer, but does not fit: the delete marker stays
  const mine = { ...many('k', 100, 10), gone1: { t: 5, gone: true } };
  assert.equal(store.mergeDrawings(mine, { gone1: { s: dot(), t: 6 } }), 1);
  assert.deepEqual(mine.gone1, { t: 5, gone: true });
  // and the transfer summary card can say how many will not fit
  const stored = { games: { tekenen: { drawings: many('mine', 98, 1000) } } };
  assert.equal(droppedDrawings(stored, { games: { tekenen: { drawings: many('new', 5, 1) } } }), 3);
  assert.equal(droppedDrawings(stored, { games: {} }), 0);
});

test('storage: deleteDrawing leaves a newer marker, keeps unknown fields, and a merge never brings the drawing back', async () => {
  const doc = { version: 1, games: { tekenen: { drawings: { d1: { s: dot(1), t: 9000, title: 'Zon' }, d2: { s: dot(2), t: 20 } } } }, settings: {}, purchase: {} };
  await store.init({ backend: store.preferencesBackend({ get: async () => ({ value: JSON.stringify(doc) }), set: async () => {} }), legacyStorage: noLegacy });
  assert.equal(store.deleteDrawing('tekenen', 'nope', 100), false);
  assert.equal(store.snapshot().games.tekenen.drawings.nope, undefined, 'no marker for a drawing that was never kept');
  assert.equal(store.deleteDrawing('tekenen', 'd1', 100), true, 'a clock behind the drawing still deletes it');
  assert.deepEqual(store.snapshot().games.tekenen.drawings.d1, { title: 'Zon', t: 9001, gone: true });
  assert.equal(store.deleteDrawing('tekenen', 'd1', 9500), false, 'already gone');
  assert.deepEqual(Object.keys(store.loadDrawings('tekenen')), ['d2']);
  assert.equal(store.countDrawings('tekenen'), 1);
  // the save as it was before (another device, an older backup): the delete wins both ways
  const before = { version: 1, games: { tekenen: { drawings: { d1: { s: dot(1), t: 9000 }, d2: { s: dot(2), t: 20 } } } }, settings: {}, purchase: {} };
  assert.equal(store.mergeSaves(before, store.snapshot(), false).games.tekenen.drawings.d1.gone, true);
  const mine = store.snapshot().games.tekenen.drawings;
  store.mergeDrawings(mine, before.games.tekenen.drawings);
  assert.equal(mine.d1.gone, true);
  assert.equal(mine.d2.s, dot(2));
});

// ---------- the drawing on the page (session.js) ----------

/** A stand-in for storage.js with only the drawing calls, so the session can be tested alone. */
function fakeStore(drawings = {}) {
  const d = JSON.parse(JSON.stringify(drawings));
  const live = (e) => e && !e.gone && e.s;
  return {
    d,
    writes: 0,
    loadDrawing: (g, id) => (live(d[id]) ? { s: d[id].s, t: d[id].t } : null),
    countDrawings: () => Object.values(d).filter(live).length,
    saveDrawing(g, id, s, t) {
      this.writes++;
      d[id] = s ? { s, t } : { t, gone: true };
      return true;
    },
    deleteDrawing(g, id, t) {
      if (!live(d[id])) return false;
      this.writes++;
      d[id] = { t: Math.max(t, d[id].t + 1), gone: true };
      return true;
    },
  };
}
const line = (c = 0) => ({ k: 's', c, z: 1, a: 0, pts: [[100, 100], [900, 900]] });
const fourKept = () => Object.fromEntries([1, 2, 3, 4].map((i) => [`k${i}`, { s: encode([line(i)]), t: i }]));

test('session: clear, the autosave, then undo keeps the drawing on a locked device with 4 drawings', () => {
  const st = fakeStore(fourKept());
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => false, now: () => 100 });
  s.open('k2');
  assert.equal(s.kept(), true);
  assert.equal(s.clear(), true);
  assert.equal(s.write(), 'empty', 'the autosave never writes an empty page');
  assert.ok(st.loadDrawing('tekenen', 'k2'), 'still kept after the autosave');
  assert.equal(s.undo(), true);
  assert.equal(s.write(), 'saved', 'kept again, although the free album is over its 3');
  assert.deepEqual(decode(st.d.k2.s), [line(2)]);
  // and leaving after the clear (no undo) does delete it
  s.clear();
  assert.equal(s.write({ final: true }), 'deleted');
  assert.equal(st.loadDrawing('tekenen', 'k2'), null);
});

test('session: undo stops at the drawing as it was opened, so it can never empty a kept drawing', () => {
  const st = fakeStore({ k1: { s: encode([line(1), line(2)]), t: 1 } });
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => false });
  s.open('k1');
  assert.equal(s.canUndo(), false);
  assert.equal(s.undo(), false);
  assert.equal(s.add(line(3)), true);
  assert.equal(s.canUndo(), true);
  assert.equal(s.undo(), true);
  assert.equal(s.undo(), false);
  assert.equal(s.items.length, 2);
  assert.equal(s.write({ final: true }), 'saved');
  assert.equal(decode(st.d.k1.s).length, 2);
});

test('session: a new drawing is kept while the album has room; the 4th waits for the full version', () => {
  const st = fakeStore(Object.fromEntries(Object.entries(fourKept()).slice(0, 3)));
  let full = false;
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => full, now: () => 500 });
  s.open(null);
  assert.equal(s.write(), 'empty');
  assert.equal(st.writes, 0);
  s.add(line(5));
  assert.equal(s.write(), 'nospace');
  assert.equal(s.id, null);
  full = true;
  assert.equal(s.write(), 'saved');
  assert.ok(s.id && st.loadDrawing('tekenen', s.id));
  // the free version again (a refund): the drawing it just kept may still be kept
  full = false;
  s.add(line(6));
  assert.equal(s.write(), 'saved');
});

test('session: a new drawing undone to nothing is deleted when the child leaves, not before', () => {
  const st = fakeStore();
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => false });
  s.open(null);
  s.add(line(1));
  assert.equal(s.write(), 'saved');
  const id = s.id;
  s.undo();
  assert.equal(s.write(), 'empty');
  assert.ok(st.loadDrawing('tekenen', id));
  assert.equal(s.write({ final: true }), 'deleted');
  assert.equal(st.loadDrawing('tekenen', id), null);
});

test('session: a page too full to save is never taken for an empty one', () => {
  const st = fakeStore({ k1: { s: encode([line(1)]), t: 1 } });
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => true });
  s.open('k1');
  const dots = Array.from({ length: 4000 }, (_, i) => ({ k: 's', c: 0, z: 0, a: 0, pts: [[i, i]] }));
  let added = 0;
  for (const d of dots) if (s.add(d)) added++;
  assert.ok(added < dots.length, 'add refuses once the page is full');
  assert.equal(s.write({ final: true }), 'saved');
  assert.ok(st.loadDrawing('tekenen', 'k1'), 'not deleted');
  s.items.push(...dots.slice(added)); // as if something slipped past add()
  assert.equal(s.write({ final: true }), 'full');
  assert.ok(st.loadDrawing('tekenen', 'k1'), 'still not deleted');
});

test('session: a drawing thrown away while the page holds it never comes back from the autosave or leaving', () => {
  const st = fakeStore({ k1: { s: encode([line(1)]), t: 1 }, k2: { s: encode([line(2)]), t: 2 } });
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => false, now: () => 50 });
  s.open('k1');
  s.add(line(3)); // a stroke waiting for the autosave
  assert.equal(s.remove('k1'), true);
  assert.equal(st.loadDrawing('tekenen', 'k1'), null);
  assert.equal(s.id, null);
  assert.equal(s.kept(), false);
  assert.equal(s.hasInk(), false);
  assert.equal(s.canUndo(), false, 'undo can not bring it back either');
  assert.equal(s.undo(), false);
  assert.equal(s.write(), 'empty', 'the autosave');
  assert.equal(s.write({ final: true }), 'empty', 'leaving');
  assert.equal(st.loadDrawing('tekenen', 'k1'), null);
  assert.deepEqual(st.d.k1, { t: 50, gone: true });
  assert.ok(st.loadDrawing('tekenen', 'k2'), 'the other drawing stays');
  assert.equal(s.remove('k1'), false, 'twice: nothing more happens');
  assert.equal(s.remove(null), false);
});

test('session: throwing away another drawing leaves the page alone', () => {
  const st = fakeStore({ k1: { s: encode([line(1)]), t: 1 }, k2: { s: encode([line(2)]), t: 2 } });
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => false, now: () => 50 });
  s.open('k1');
  s.add(line(3));
  assert.equal(s.remove('k2'), true);
  assert.equal(s.id, 'k1');
  assert.equal(s.items.length, 2);
  assert.equal(s.write(), 'saved');
  assert.equal(decode(st.d.k1.s).length, 2);
  assert.equal(st.loadDrawing('tekenen', 'k2'), null);
});

test('session: on the free version a thrown-away drawing frees its place, so a 4th can be kept again (real storage)', async () => {
  await fresh();
  let t = 1000;
  const s = createSession({ store, gameId: 'tekenen', owned: () => false, now: () => ++t });
  const kept = [];
  for (let i = 0; i < FREE_DRAWINGS; i++) {
    s.open(null);
    s.add(line(i));
    assert.equal(s.write({ final: true }), 'saved');
    kept.push(s.id);
  }
  assert.equal(store.countDrawings('tekenen'), FREE_DRAWINGS);
  s.open(null);
  s.add(line(9));
  assert.equal(s.write(), 'nospace', 'the free album is full');
  assert.equal(mayKeep({ owned: false, count: store.countDrawings('tekenen'), saved: false }), false);
  // throw one away from "my drawings" (the page holds the new one, not kept yet)
  assert.equal(s.remove(kept[1]), true);
  assert.equal(store.countDrawings('tekenen'), FREE_DRAWINGS - 1);
  assert.equal(mayKeep({ owned: false, count: store.countDrawings('tekenen'), saved: false }), true, '"+" is open again');
  assert.equal(s.write({ final: true }), 'saved', 'the 4th is kept now');
  assert.equal(store.countDrawings('tekenen'), FREE_DRAWINGS);
  assert.deepEqual(Object.keys(store.loadDrawings('tekenen')).sort(), [kept[0], kept[2], s.id].sort());
  assert.equal(store.snapshot().games.tekenen.drawings[kept[1]].gone, true);
  // and the album is full again: one more waits for the full version
  s.open(null);
  s.add(line(10));
  assert.equal(s.write(), 'nospace');
});

// ---------- Voortgang overzetten ----------

test('transfer: drawings pass sanitizePayload only in their own shape, and only for Tekenen', () => {
  const ok = encode(sample());
  const doc = {
    games: {
      tekenen: {
        drawings: {
          d1: { s: ok, t: 100 },
          d2: { t: 200, gone: true, s: 'ignored' },
          d3: { s: 'has spaces', t: 1 },
          d4: { s: 'A'.repeat(store.DRAWING_MAX + 1), t: 1 },
          d5: { s: '', t: 1 },
          d6: { s: { evil: true }, t: 1 },
          d7: 'nope',
          dz: { s: 'sAAA.zzzz', t: 1 },
          __proto__x: { s: ok, t: 1 },
          'bad key!': { s: ok, t: 1 },
          d8: { s: ok, t: 9e15 },
          d9: { s: ok, t: -4, extra: '<script>' },
        },
        stars: { 1: 3 },
      },
      bubbels: { drawings: { d1: { s: ok, t: 1 } }, stars: { 1: 2 } },
      zzz: { drawings: { d1: { s: ok, t: 1 } } },
    },
  };
  const out = sanitizePayload(doc).games;
  assert.deepEqual(Object.keys(out.tekenen.drawings).sort(), ['__proto__x', 'd1', 'd2', 'd8', 'd9']);
  assert.deepEqual(out.tekenen.drawings.d2, { t: 200, gone: true });
  assert.deepEqual(out.tekenen.drawings.d9, { s: ok, t: 0 });
  assert.ok(out.tekenen.drawings.d8.t <= Date.now() + 864e5, 'a far-future time is clamped');
  assert.equal(out.bubbels.drawings, undefined, 'drawings only in the Tekenen section');
  assert.deepEqual(out.bubbels.stars, { 1: 2 });
  assert.equal(out.zzz.drawings, undefined);
  assert.deepEqual(sanitizePayload({ games: { tekenen: { drawings: [1, 2] } } }).games.tekenen.drawings, {});
});

test('transfer: at most DRAWINGS_BUDGET characters of drawings come in, the newest first', () => {
  const big = encode([{ k: 's', c: 1, z: 1, a: 0, pts: Array.from({ length: 5000, }, (_, i) => [i % 4000, (i * 7) % 4000]) }]);
  assert.ok(big.length > 19000 && big.length <= store.DRAWING_MAX);
  const drawings = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`d${i}`, { s: big, t: 1000 + i }]));
  const out = sanitizePayload({ games: { tekenen: { drawings } } }).games.tekenen.drawings;
  const kept = Object.keys(out);
  assert.equal(kept.length, Math.floor(DRAWINGS_BUDGET / big.length));
  assert.ok(kept.includes('d39') && !kept.includes('d0'), 'the newest are kept');
});

test('transfer: drawings travel, merge, count in the summary, and have their own "without drawings"', async () => {
  const text = encode(sample());
  const sender = {
    version: 1,
    games: { tekenen: { drawings: { d1: { s: text, t: 100 }, d2: { t: 50, gone: true } } }, kleuren: { art: { 'p:zon': { f: { face: 2 }, t: 1, done: false } } } },
    settings: {},
    purchase: { owned: true },
  };
  assert.equal(hasArt(sender), true);
  assert.equal(countDrawings(sender), 1);
  assert.equal(hasArt({ games: { kleuren: { art: { 'p:zon': { t: 1, gone: true } } } } }), false, 'only delete markers: nothing to leave out');
  assert.equal(countDrawings({ games: { tekenen: { drawings: { x: { t: 1, gone: true } } } } }), 0);
  const back = await decodeText(await encodeSave(sender));
  assert.deepEqual(back.games.tekenen.drawings, sender.games.tekenen.drawings);
  assert.deepEqual(summarize(back), [{ id: 'tekenen', n: 1 }, { id: 'kleuren', n: 1 }]);
  const mine = { version: 1, games: { tekenen: { drawings: { d0: { s: 'sAAAAAAA', t: 1 }, d2: { s: 'sBAAAAAA', t: 10 } } }, kleuren: { art: { 'p:huis': { f: { roof: 1 }, t: 2 } } } }, settings: {}, purchase: { owned: false } };
  const merged = mergeTransfer(mine, back).games.tekenen.drawings;
  assert.deepEqual(Object.keys(merged).sort(), ['d0', 'd1', 'd2']);
  assert.deepEqual(merged.d2, { t: 50, gone: true }, 'the newer delete wins');
  // without drawings: the colouring pages still go, and replace keeps the receiver's drawings
  const p = payloadOf(sender, { withDrawings: false });
  assert.equal(p.games.tekenen.drawings, undefined);
  assert.ok(p.games.kleuren.art['p:zon']);
  const noDraw = await decodeText(await encodeSave(sender, { withDrawings: false }));
  assert.equal(noDraw.noDrawings, true);
  assert.equal(noDraw.noArt, false);
  const out = replaceTransfer(mine, noDraw);
  assert.deepEqual(out.games.tekenen.drawings, mine.games.tekenen.drawings);
  assert.deepEqual(out.games.kleuren.art, sender.games.kleuren.art);
  // without colouring pages: the drawings still go
  const noArt = await decodeText(await encodeSave(sender, { withArt: false }));
  assert.deepEqual(noArt.games.tekenen.drawings, sender.games.tekenen.drawings);
  assert.deepEqual(replaceTransfer(mine, noArt).games.kleuren.art, mine.games.kleuren.art);
  assert.deepEqual(replaceTransfer(mine, back).games.tekenen.drawings, sender.games.tekenen.drawings);
});

test('transfer: when the drawings do not fit the codes, the oldest stay behind and that is said', async () => {
  // drawings of random-looking strokes hardly compress
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const drawing = () => encode([{ k: 's', c: 1, z: 1, a: 0, pts: Array.from({ length: 600 }, () => [Math.floor(rnd() * 4096), Math.floor(rnd() * 4096)]) }]);
  const drawings = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`d${i}`, { s: drawing(), t: 1000 + i }]));
  const save = { version: 1, games: { tekenen: { drawings }, bubbels: { stars: { 1: 3 } } }, settings: {}, purchase: {} };
  await assert.rejects(saveToParts(save), /too-big/);
  const { parts, leftOut } = await fitParts(save);
  assert.ok(leftOut > 0 && leftOut < 12, `${leftOut} left out`);
  const got = await decodeText(parts.map((p) => p.slice(p.indexOf(':') + 1)).join(''));
  const ids = Object.keys(got.games.tekenen.drawings);
  assert.equal(ids.length, 12 - leftOut);
  assert.ok(ids.includes('d11') && !ids.includes('d0'), 'the newest go along');
  assert.deepEqual(got.games.bubbels.stars, { 1: 3 });
  // small enough: nothing is left out
  assert.equal((await fitParts({ ...save, games: { tekenen: { drawings: { d0: drawings.d0 } } } })).leftOut, 0);
});

// ---------- the paint bucket (fill.js) and "Gladde lijnen" (Mark, 5 Dec 2026) ----------

/**
 * A white page of n x n pixels with a closed square outline of ink from a to b (inclusive), `t`
 * pixels thick, with a one-pixel soft (anti-aliased) edge on both sides, as a canvas draws it. A
 * gap leaves `gap` pixels of the top side out (a line that is not closed).
 */
function pageWithSquare(n, { a = 16, b = 47, t = 3, ink = [58, 111, 232], gap = 0 } = {}) {
  const rgba = new Uint8ClampedArray(n * n * 4).fill(255);
  const set = (x, y, cover) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    const p = (y * n + x) * 4;
    for (let i = 0; i < 3; i++) rgba[p + i] = Math.min(rgba[p + i], Math.round(255 + (ink[i] - 255) * cover));
  };
  const ring = (x, y, lo, hi, th) => x >= lo && x <= hi && y >= lo && y <= hi && (x < lo + th || x > hi - th || y < lo + th || y > hi - th);
  const mid = Math.floor((a + b) / 2);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (gap && y < a + t + 1 && Math.abs(x - mid) <= gap / 2) continue;
      if (ring(x, y, a, b, t)) set(x, y, 1);
      else if (ring(x, y, a - 1, b + 1, 1) || ring(x, y, a + t, b - t, 1)) set(x, y, 0.55); // the soft edge
    }
  }
  return rgba;
}

test('fill: a tap inside a closed square fills the inside, reaches under the soft edge, never outside', () => {
  const n = 64;
  const rgba = pageWithSquare(n);
  const { mask, count, targets } = floodMask(rgba, n, n, [[32, 32]]);
  assert.deepEqual(targets, [[255, 255, 255]]);
  // the inside is 16+3 .. 47-3 = 19..44 (26 x 26), less its soft edge ring of one pixel: 20..43
  assert.equal(count, 24 * 24);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) assert.equal(mask[y * n + x], x >= 20 && x <= 43 && y >= 20 && y <= 43 ? 1 : 0, `pixel ${x},${y}`);
  const grown = grow(mask, n, n, FILL_GROW);
  for (const [x, y] of [[19, 19], [19, 30], [44, 44], [30, 44]]) assert.equal(grown[y * n + x], 1, `the soft edge at ${x},${y} is filled (no white halo)`);
  for (const [x, y] of [[18, 30], [45, 30], [30, 15], [0, 0], [63, 63], [10, 30]]) assert.equal(grown[y * n + x], 0, `nothing past the line at ${x},${y}`);
  const { area, noop } = fillArea(rgba, n, n, [[2048, 2048]], 4096, [255, 210, 63]);
  assert.equal(noop, false);
  assert.deepEqual([area.x0, area.y0, area.w, area.h], [19, 19, 26, 26], 'cropped to the filled box');
  assert.equal(area.bits.length, 26 * 26);
  assert.equal(area.bits.filter((v) => v === CORE).length, 24 * 24, 'the area itself');
  assert.equal(area.bits.filter((v) => v === 1).length, 26 * 26 - 24 * 24, 'and the ring it grew under the soft edge');
});

test('fill: a square that is not closed fills up to the edge of the page, inside and out', () => {
  const n = 64;
  const rgba = pageWithSquare(n, { gap: 4 });
  const { mask } = floodMask(rgba, n, n, [[32, 32]]);
  for (const [x, y] of [[32, 32], [0, 0], [63, 0], [0, 63], [63, 63], [5, 30]]) assert.equal(mask[y * n + x], 1, `${x},${y} is filled`);
  for (const [x, y] of [[16, 30], [47, 30], [30, 47]]) assert.equal(mask[y * n + x], 0, `the line at ${x},${y} keeps its colour`);
  // outside the square of a closed one is filled to the edge too, and the inside stays white
  const closed = floodMask(pageWithSquare(n), n, n, [[2, 2]]).mask;
  assert.equal(closed[32 * n + 32], 0);
  assert.equal(closed[63 * n + 63], 1);
});

test('fill: tolerance, a fill on its own colour changes nothing, a light line still stops it', () => {
  const n = 64;
  const white = [255, 255, 255];
  assert.equal(changesNothing([white], white), true);
  assert.equal(changesNothing([[250, 252, 251]], white), true, 'within FILL_TOLERANCE');
  assert.equal(changesNothing([white], [255, 210, 63]), false);
  assert.equal(changesNothing([white, [58, 111, 232]], white), false, 'one mirrored copy is on another colour');
  assert.equal(fillArea(pageWithSquare(n), n, n, [[2048, 2048]], 4096, white).area, null, 'white on white: nothing to add');
  // the lightest colour of the palette (light skin) is still a wall for a fill on white
  for (const hex of PALETTE.slice(0, WHITE)) {
    const ink = rgbOf(hex);
    const { mask } = floodMask(pageWithSquare(n, { ink }), n, n, [[32, 32]]);
    assert.equal(mask[2 * n + 2], 0, `a line in ${hex} lets the fill through`);
  }
  assert.ok(FILL_TOLERANCE > 0 && FILL_TOLERANCE < 40);
});

test('fill: mirrored seeds fill every copy, each with its own colour as the target', () => {
  const n = 64;
  const rgba = pageWithSquare(n);
  // a seed inside and one outside: both areas, and two targets
  const { mask, targets } = floodMask(rgba, n, n, [[32, 32], [2, 2]]);
  assert.equal(targets.length, 2);
  assert.equal(mask[32 * n + 32], 1);
  assert.equal(mask[2 * n + 2], 1);
  assert.equal(mask[16 * n + 30], 0, 'the line itself stays');
  // a second seed in an area already filled adds nothing
  assert.equal(floodMask(rgba, n, n, [[32, 32], [33, 33]]).count, floodMask(rgba, n, n, [[32, 32]]).count);
});

test('fill: the work is capped at FILL_PX, and a full page fills in one scanline pass', () => {
  assert.equal(FILL_PX, 1024);
  const n = FILL_PX;
  const rgba = new Uint8ClampedArray(n * n * 4).fill(255);
  const t0 = Date.now();
  const { count } = floodMask(rgba, n, n, [[10, 10]]);
  const area = crop(grow(floodMask(rgba, n, n, [[10, 10]]).mask, n, n), n, n);
  assert.equal(count, n * n);
  assert.deepEqual([area.x0, area.y0, area.w, area.h], [0, 0, n, n]);
  assert.ok(Date.now() - t0 < 4000, `a whole page took ${Date.now() - t0} ms`);
});

test('fill: stored as an item (a point and a colour), mirrored with its lines, undone like a stroke', () => {
  const items = [line(14), { k: 'f', c: 2, a: 0, x: 500, y: 500 }, { k: 'f', c: 9, a: 6, x: 3000, y: 1200 }];
  const text = encode(items);
  assert.equal(text.split('.')[1], 'fCAH0H0', 'a fill: f, colour, mirror lines, x, y');
  assert.equal(text.split('.')[1].length, 7);
  assert.deepEqual(decode(text), items);
  assert.equal(isDrawingText(encode([items[1]])), true, 'a page with only a fill is a drawing');
  // damaged fills are skipped
  assert.deepEqual(decode('fCAAH0.fzAAH0AH0.fCDAH0AH0.fCA'), []);
  // undo takes the fill away again; the text no longer has it
  const st = fakeStore();
  const s = createSession({ store: st, gameId: 'tekenen', owned: () => true, now: () => 100 });
  s.open(null);
  s.add(line(14));
  s.add(items[1]);
  assert.equal(s.write(), 'saved');
  assert.equal(decode(st.d[s.id].s).length, 2);
  assert.equal(s.undo(), true);
  assert.equal(s.write(), 'saved');
  assert.deepEqual(decode(st.d[s.id].s), [line(14)]);
});

/**
 * A finger on a 360 px page at 120 points a second: a curve with a little wobble, in half CSS pixels
 * (a phone with two device pixels to one), turned into grid units, as toGrid in tekenen.js does.
 */
function wobbly(n, seed = 7) {
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) - 0.5;
  const g = (v) => Math.round(((Math.round(v * 2) / 2) / 360) * GRID);
  return Array.from({ length: n }, (_, i) => [g(40 + i * 0.9 + rnd() * 0.8), g(180 + 60 * Math.sin(i / 30) + rnd() * 0.8)]);
}

test('smooth lines: on, a stroke is smoothed as before; off, it keeps the points as the finger moved', () => {
  const pts = wobbly(300);
  const it = { k: 's', c: 7, z: 1, a: 0, pts };
  const smooth = finishStroke(it, true);
  const raw = finishStroke(it, false);
  assert.equal(smooth.r, undefined, 'a smoothed stroke has no flag, as every stroke before');
  assert.deepEqual(smooth.pts, simplify(pts, STROKE_TOLERANCE));
  assert.equal(raw.r, 1);
  assert.ok(raw.pts.length > smooth.pts.length, `raw ${raw.pts.length} points, smoothed ${smooth.pts.length}`);
  assert.ok(raw.pts.length < pts.length, 'still thinned');
  assert.equal(RAW_TOLERANCE, 1);
  // every point the finger made lies within RAW_TOLERANCE of the raw stroke as kept
  const seg = ([px, py], [ax, ay], [bx, by]) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy;
    const u = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
    return Math.hypot(px - ax - u * dx, py - ay - u * dy);
  };
  let k = 0;
  for (const p of pts) {
    while (k < raw.pts.length - 2 && seg(p, raw.pts[k], raw.pts[k + 1]) > RAW_TOLERANCE && seg(p, raw.pts[k + 1], raw.pts[k + 2]) <= seg(p, raw.pts[k], raw.pts[k + 1])) k++;
    assert.ok(seg(p, raw.pts[k], raw.pts[k + 1]) <= RAW_TOLERANCE + 1e-9, `a point moved: ${p}`);
  }
  // the flag travels with the stroke: 'r' in the text, r: 1 back
  const text = encode([raw, smooth]);
  assert.deepEqual(text.split('.').map((x) => x[0]), ['s', 'R', 's'], "an ordinary stroke and an 'R' after it");
  assert.deepEqual(decode(text), [raw, smooth]);
  assert.deepEqual(decode('R.' + encode([smooth])), [smooth], "an 'R' with no stroke before it marks nothing");
  assert.deepEqual(decode(encode([smooth]) + '.pAICAH0H0.R').map((x) => x.r), [undefined, undefined], "an 'R' after a stamp marks nothing");
  // a flag that came in on a smoothed stroke is dropped again when smoothing is on
  assert.equal(finishStroke({ ...it, r: 1 }, true).r, undefined);
});

test('back-compat: a drawing saved before the bucket and the toggle reads and writes the same', async () => {
  // made by the encoder of main before this change (#205's drawing.js): two strokes and a stamp
  const old = 'sHBAAAAAPoPo.pAICAH0H0.sOCGIAIAQAQAQGUUJYfQ';
  const items = decode(old);
  assert.equal(items.length, 3);
  assert.ok(items.every((it) => it.r === undefined && it.k !== 'f'), 'old strokes are smoothed strokes');
  assert.equal(encode(items), old, 'and saved again unchanged');
  assert.equal(pack(items), old);
  // an older app knows only 's' and 'p': it skips the fill and the 'R', and still draws the
  // unsmoothed stroke (as a smoothed one), so nothing but the fill goes missing there
  const mixed = encode([line(1), { k: 'f', c: 2, a: 0, x: 9, y: 9 }, { ...line(3), r: 1 }]);
  const oldKinds = mixed.split('.').filter((p) => p[0] === 's' || p[0] === 'p');
  assert.deepEqual(decode(oldKinds.join('.')), [line(1), line(3)]);
  // the decoder of main before this change, on the same text
  const oldDecode = (await import('./fixtures/tekenen-decode-v1.js')).decode;
  assert.deepEqual(oldDecode(mixed), [line(1), line(3)]);
  assert.deepEqual(oldDecode(encode([{ ...line(5), r: 1 }])), [line(5)], 'a page of unsmoothed strokes is still a drawing there');
});

test('transfer: fills and unsmoothed strokes travel in a drawing; their text stays small', () => {
  const fills = Array.from({ length: 40 }, (_, i) => ({ k: 'f', c: i % 15, a: 0, x: 100 * i, y: 50 * i }));
  const raw = finishStroke({ k: 's', c: 7, z: 1, a: 0, pts: wobbly(300) }, false);
  const smooth = finishStroke({ k: 's', c: 7, z: 1, a: 0, pts: wobbly(300) }, true);
  const text = encode([...fills, raw]);
  assert.equal(encode(fills).length, 40 * 8 - 1, 'a fill is 7 characters and a dot');
  assert.ok(encode([raw]).length < 4 * 300, `a raw stroke of 300 finger points is ${encode([raw]).length} characters`);
  assert.ok(encode([raw]).length < 2 * encode([smooth]).length, `raw ${encode([raw]).length} against smoothed ${encode([smooth]).length}`);
  assert.equal(isDrawingText(text), true);
  const out = sanitizePayload({ games: { tekenen: { drawings: { d1: { s: text, t: 5 } }, smooth: false } } }).games.tekenen;
  assert.equal(out.drawings.d1.s, text, 'the drawing comes through whole');
  assert.equal(out.smooth, false, 'the remembered toggle is a plain option');
  assert.deepEqual(decode(out.drawings.d1.s), [...fills, raw]);
  // a page full of raw strokes still fits: pack coarsens raw strokes like smoothed ones
  const many = Array.from({ length: 60 }, (_, i) => finishStroke({ k: 's', c: 7, z: 1, a: 0, pts: wobbly(300, i + 1) }, false));
  const packed = pack(many);
  assert.ok(packed && packed.length <= store.DRAWING_MAX);
});

test('Aankleden print: a fill counts where it was tapped, a white fill (like the eraser) adds nothing', async () => {
  const { contentBox, MIN_CONTENT } = await import('../web/games/aankleden/print.js');
  const only = contentBox([{ k: 'f', c: 2, a: 0, x: 2000, y: 1000 }]);
  assert.deepEqual(only, { x0: 2000 - MIN_CONTENT / 2, y0: 1000 - MIN_CONTENT / 2, x1: 2000 + MIN_CONTENT / 2, y1: 1000 + MIN_CONTENT / 2 }, 'a page with only a fill still prints');
  assert.equal(contentBox([{ k: 'f', c: WHITE, a: 0, x: 2000, y: 1000 }]), null);
  const withLine = contentBox([line(14), { k: 'f', c: 2, a: 0, x: 500, y: 500 }]);
  assert.deepEqual(withLine, contentBox([line(14)]), 'a fill inside the lines changes nothing in the box');
});

test('fill: filling the same area again and again never eats into the line round it', () => {
  // as render.js does: the raster gets only each fill's core, the page shows core and ring
  const n = 64;
  const rgba = pageWithSquare(n, { t: 2 });
  const lineAt = (x, y) => rgba[(y * n + x) * 4] < 200;
  const before = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (lineAt(x, y)) before.push(y * n + x);
  const colours = PALETTE.slice(0, 6).map(rgbOf);
  let last = null;
  for (let round = 0; round < 12; round++) {
    const rgb = colours[round % colours.length];
    const { area } = fillArea(rgba, n, n, [[2048, 2048]], 4096, rgb);
    assert.ok(area, `round ${round} fills`);
    for (let y = 0; y < area.h; y++) {
      for (let x = 0; x < area.w; x++) {
        if (area.bits[y * area.w + x] !== CORE) continue;
        const p = ((area.y0 + y) * n + area.x0 + x) * 4;
        rgba[p] = rgb[0];
        rgba[p + 1] = rgb[1];
        rgba[p + 2] = rgb[2];
      }
    }
    if (last) assert.deepEqual([area.x0, area.y0, area.w, area.h], last, `round ${round}: the area grew`);
    last = [area.x0, area.y0, area.w, area.h];
  }
  assert.ok(before.every((i) => rgba[i * 4] < 200 && rgba[i * 4 + 2] > 200), 'every line pixel is still the line');
  assert.equal(rgba[(2 * n + 2) * 4], 255, 'and outside is still white');
});

test('fill: a tap on an area of its own colour is looked up under the seeds, without a flood', () => {
  const n = 64;
  const rgba = pageWithSquare(n);
  const t0 = process.hrtime.bigint();
  const out = fillArea(rgba, n, n, [[2048, 2048]], 4096, [255, 255, 255]);
  assert.deepEqual(out, { area: null, noop: true });
  assert.ok(process.hrtime.bigint() - t0 < 50_000_000n);
});

test('fill: at most MAX_FILLS fills are read from a text, so a drawing never takes long to draw', () => {
  assert.equal(MAX_FILLS, 200);
  const many = Array.from({ length: MAX_FILLS + 50 }, (_, i) => ({ k: 'f', c: i % 15, a: 0, x: i, y: i }));
  const got = decode(encode([line(1), ...many, line(2)]));
  assert.equal(got.filter((it) => it.k === 'f').length, MAX_FILLS);
  assert.deepEqual(got[0], line(1));
  assert.deepEqual(got[got.length - 1], line(2), 'the strokes after them are kept');
});

// ---------- the circle and square stamps, and "Meer kleuren" (Mark's mails of 7 Dec 2026) ----------

const colours = await import('../web/games/tekenen/colours.js');
const { SHEET, HUES, SHADES, RECENT_MAX, isHex, nearestPalette, sheetSwatch, colourName, cleanRecent, addRecent, wallOnWhite } = colours;
const drawingMod = await import('../web/games/tekenen/drawing.js');
const { NEW_STAMPS, colOf, hexToText, textToHex } = drawingMod;
const { SAME_TOLERANCE } = await import('../web/games/tekenen/fill.js');

test('stamps: the circle and the square come after the five old ones, whose numbers stay', () => {
  assert.deepEqual(STAMPS.slice(0, 5), ['star', 'heart', 'sun', 'flower', 'puppy'], 'never reordered: a saved stamp keeps its picture');
  assert.deepEqual(NEW_STAMPS, ['circle', 'square']);
  assert.deepEqual(NEW_STAMPS.map((s) => STAMPS.indexOf(s)), [5, 6]);
  const items = [{ k: 'p', s: 5, c: 2, z: 1, a: 0, x: 1000, y: 1000 }, { k: 'p', s: 6, c: 7, z: 2, a: 4, x: 3000, y: 900 }];
  const text = encode(items);
  assert.deepEqual(text.split('.').map((p) => p.slice(0, 2)), ['pF', 'pG']);
  assert.deepEqual(decode(text), items);
  assert.equal(decode('pHAAAH0H0').length, 0, 'a stamp number past the last is skipped');
});

test('Meer kleuren: a sheet of 11 rows from light to dark, every swatch a real, different colour', () => {
  assert.equal(SHEET.length, HUES.length * SHADES);
  assert.equal(SHADES, 4);
  assert.ok(SHEET.every((s) => isHex(s.hex)));
  assert.equal(new Set(SHEET.map((s) => s.hex)).size, SHEET.length, 'no colour twice');
  const lum = (hex) => rgbOf(hex).reduce((a, v, i) => a + v * [0.299, 0.587, 0.114][i], 0);
  for (const hue of HUES) {
    const row = SHEET.filter((s) => s.hue === hue);
    assert.deepEqual(row.map((s) => s.shade), [0, 1, 2, 3]);
    for (let i = 1; i < row.length; i++) assert.ok(lum(row[i].hex) < lum(row[i - 1].hex), `${hue}: shade ${i} darker than ${i - 1}`);
  }
  // the bucket: a line in any colour of the sheet is a wall on white, and a colour of the sheet
  // poured on any other colour (of the sheet or the palette) changes it, never a soft tick
  const n = 64;
  for (const { hex } of SHEET) {
    assert.ok(wallOnWhite(hex), hex);
    const { mask } = floodMask(pageWithSquare(n, { ink: rgbOf(hex) }), n, n, [[32, 32]]);
    assert.equal(mask[2 * n + 2], 0, `a line in ${hex} lets the fill through`);
    for (const other of [...SHEET.map((s) => s.hex), ...PALETTE]) {
      if (other !== hex) assert.equal(changesNothing([rgbOf(other)], rgbOf(hex)), false, `${hex} on ${other}`);
    }
    assert.equal(changesNothing([rgbOf(hex)], rgbOf(hex)), true, `${hex} on itself`);
  }
  assert.ok(SAME_TOLERANCE > 0 && SAME_TOLERANCE < FILL_TOLERANCE);
});

test('Meer kleuren: every swatch has its own name for a screen reader, in Dutch and English', async () => {
  const i18n = await import('../web/js/i18n.js');
  await import('../web/games/tekenen/strings.js');
  const before = i18n.getLang();
  try {
    for (const lang of ['nl', 'en', 'de']) {
      i18n.setLang(lang);
      assert.equal(i18n.getLang(), lang);
      const names = SHEET.map((s) => colourName(i18n.t, s.hex));
      assert.equal(new Set(names).size, SHEET.length, `${lang}: ${names.join(', ')}`);
      assert.ok(names.every((x) => x && !x.includes('{') && !x.includes('teken.')), lang);
    }
    i18n.setLang('nl');
    assert.equal(colourName(i18n.t, '#8fb8ff'), 'lichtblauw');
    assert.equal(colourName(i18n.t, '#8c1010'), 'donkerrood');
    assert.equal(colourName(i18n.t, '#fff3b0'), 'heel lichtgeel');
    assert.equal(colourName(i18n.t, '#8fb8fe'), 'lichtblauw', 'a colour not on the sheet takes the nearest name');
    i18n.setLang('en');
    assert.equal(colourName(i18n.t, '#8fb8ff'), 'light blue');
    assert.equal(colourName(i18n.t, '#e2d2ff'), 'pale purple');
  } finally {
    i18n.setLang(before);
  }
  assert.equal(sheetSwatch('nope'), SHEET[0]);
});

test('Meer kleuren: the palette colour that goes with a colour is the nearest, never white (the eraser)', () => {
  for (const { hex } of SHEET) assert.notEqual(nearestPalette(hex), WHITE, hex);
  assert.equal(nearestPalette('#ffffff'), 11, 'even white itself: the lightest palette colour, light skin');
  assert.equal(nearestPalette(PALETTE[7]), 7);
  assert.equal(nearestPalette('#d81e1e'), 0, 'a red is red');
});

test('Meer kleuren: the remembered colours, newest first, checked as they come in', () => {
  assert.equal(RECENT_MAX, 6);
  assert.deepEqual(cleanRecent(['#AABBCC', '#aabbcc', 'red', 5, null, '#12345', '#1234567', '#00ff00']), ['#aabbcc', '#00ff00']);
  assert.deepEqual(cleanRecent('#aabbcc'), []);
  assert.deepEqual(cleanRecent({ 0: '#aabbcc' }), []);
  let list = [];
  for (const { hex } of SHEET.slice(0, 8)) list = addRecent(list, hex);
  assert.deepEqual(list, SHEET.slice(2, 8).map((s) => s.hex).reverse(), 'the last six, newest first');
  assert.deepEqual(addRecent(list, list[3])[0], list[3], 'a colour picked again moves to the front, once');
  assert.equal(addRecent(list, list[3]).length, RECENT_MAX);
});

test('drawing: a colour from the sheet travels as a K item after its item, 6 characters', () => {
  assert.equal(hexToText('#000000'), 'AAAA');
  assert.equal(hexToText('#ffffff'), '____');
  for (const { hex } of SHEET) assert.equal(textToHex(hexToText(hex)), hex);
  assert.equal(textToHex('AA!A'), null);
  const blue = '#8fb8ff';
  const items = [
    { k: 's', c: nearestPalette(blue), z: 1, a: 0, pts: [[10, 20], [400, 380]], h: blue },
    { k: 's', c: 0, z: 1, a: 0, pts: [[10, 20], [400, 380]], r: 1, h: '#8c1010' },
    { k: 'p', s: 5, c: 2, z: 1, a: 4, x: 900, y: 900, h: '#fff3b0' },
    { k: 'f', c: 4, a: 0, x: 2000, y: 2000, h: '#0d5c2a' },
    { k: 's', c: 7, z: 0, a: 0, pts: [[5, 5]] },
  ];
  const text = encode(items);
  assert.deepEqual(text.split('.').map((p) => p[0]), ['s', 'K', 's', 'R', 'K', 'p', 'K', 'f', 'K', 's'], "the K right after its item, after the stroke's R");
  assert.deepEqual(decode(text), items);
  assert.equal(encode(items).length - encode(items.map(({ h, ...rest }) => rest)).length, 4 * 6); // eslint-disable-line no-unused-vars
  assert.equal(colOf(items[0]), blue);
  assert.equal(colOf(items[4]), PALETTE[7]);
  assert.equal(colOf({ k: 's', c: 3, h: 'blue' }), PALETTE[3], 'a colour that is not #rrggbb is not used');
  // the eraser stays the eraser: a K on it is neither written nor read
  const eraser = { k: 's', c: WHITE, z: 1, a: 0, pts: [[1, 1], [2, 2]], h: '#ff0000' };
  assert.equal(encode([eraser]).includes('.K'), false);
  assert.equal(decode(`${encode([{ ...eraser, h: undefined }])}.KABCD`)[0].h, undefined);
  // a K with nothing before it, after a damaged item, a second K, a damaged K: no harm
  assert.deepEqual(decode('KABCD'), []);
  assert.deepEqual(decode('sHBdAAAA.KABCD.' + encode([items[4]])), [items[4]]);
  assert.equal(decode(encode([items[4]]) + '.KAAAA.K____')[0].h, '#ffffff', 'the last K wins');
  assert.equal(decode(encode([items[4]]) + '.KAA!A')[0].h, undefined);
  assert.equal(decode(encode([items[4]]) + '.KAAAAA')[0].h, undefined, 'a K of the wrong length');
  // an R after a stamp or a fill still marks nothing, also with a K between
  assert.equal(decode(encode([items[2]]) + '.R')[0].r, undefined);
  assert.equal(decode('sHBAAAAAPoPo.KAAAA.R')[0].r, 1, 'an R after the K still marks its stroke');
});

test('back-compat: the apps in players\' hands read a drawing with sheet colours and the new stamps', async () => {
  const v2 = await import('./fixtures/tekenen-decode-v2.js');
  const v1 = (await import('./fixtures/tekenen-decode-v1.js')).decode;
  const hex = '#bb9af2';
  const c = nearestPalette(hex);
  const items = [
    { ...line(1), h: hex, c },
    { ...line(3), r: 1, h: '#8c1010', c: nearestPalette('#8c1010') },
    { k: 'p', s: 5, c: 2, z: 1, a: 0, x: 500, y: 500 },
    { k: 'p', s: 1, c, z: 1, a: 0, x: 600, y: 600, h: hex },
    { k: 'f', c, a: 0, x: 9, y: 9, h: hex },
    { k: 'p', s: 6, c: 4, z: 1, a: 0, x: 700, y: 700, h: '#0d5c2a' },
  ];
  const text = encode(items);
  const strip = ({ h, ...rest }) => rest; // eslint-disable-line no-unused-vars
  // main's decoder (bucket and Gladde lijnen): every item in its palette colour, the raw stroke
  // still raw, only the circle and the square skipped
  assert.deepEqual(v2.decode(text), [strip(items[0]), strip(items[1]), strip(items[3]), strip(items[4])]);
  // the app before the bucket: strokes and the heart in their palette colour
  assert.deepEqual(v1(text), [strip(items[0]), { ...strip(items[1]), r: undefined }].map(({ r, ...x }) => x).concat([strip(items[3])])); // eslint-disable-line no-unused-vars
  assert.equal(v2.isDrawingText(encode([items[0]])), true, 'a page of sheet colours is a drawing there');
  assert.equal(v2.isDrawingText(encode([items[2], items[5]])), false, 'a page of only circles and squares is not (like a page of only fills)');
  // old saves read and write exactly as before: no h, no K
  const old = 'sHBAAAAAPoPo.pAICAH0H0.sOCGIAIAQAQAQGUUJYfQ.R.fCAH0H0';
  assert.ok(decode(old).every((it) => it.h === undefined));
  assert.equal(encode(decode(old)), old);
  assert.deepEqual(decode(old), v2.decode(old));
});

test('storage size: sheet colours cost 6 characters an item; a full page still packs under the cap', () => {
  const hexes = SHEET.map((s) => s.hex);
  const strokes = Array.from({ length: 60 }, (_, i) => {
    const h = hexes[i % hexes.length];
    return { ...finishStroke({ k: 's', c: 7, z: 1, a: 0, pts: wobbly(300, i + 1) }, false), c: nearestPalette(h), h };
  });
  const fills = Array.from({ length: MAX_FILLS }, (_, i) => ({ k: 'f', c: nearestPalette(hexes[i % hexes.length]), a: 0, x: 10 * i, y: 10 * i, h: hexes[i % hexes.length] }));
  const packed = pack([...strokes, ...fills]);
  assert.ok(packed && packed.length <= store.DRAWING_MAX, 'pack makes the strokes coarser, the colours stay');
  const back = decode(packed);
  assert.equal(back.filter((it) => it.h).length, 60 + MAX_FILLS, 'every item keeps its colour');
  assert.equal(encode(fills).length, MAX_FILLS * 14 - 1, 'a fill in a sheet colour: 7 + 1 + 6 characters');
});

test('transfer: sheet colours and the remembered colours come through Voortgang overzetten', () => {
  const items = [{ ...line(2), h: '#8fb8ff', c: nearestPalette('#8fb8ff') }, { k: 'p', s: 6, c: 4, z: 1, a: 0, x: 700, y: 700, h: '#0d5c2a' }];
  const text = encode(items);
  assert.equal(isDrawingText(text), true);
  const out = sanitizePayload({ games: { tekenen: { drawings: { d1: { s: text, t: 5 } }, colours: ['#8fb8ff', '#0d5c2a'] } } }).games.tekenen;
  assert.equal(out.drawings.d1.s, text, 'the drawing comes through whole');
  assert.deepEqual(decode(out.drawings.d1.s), items);
  assert.deepEqual(out.colours, ['#8fb8ff', '#0d5c2a'], 'the remembered colours are a plain option');
  // anything odd in that option is left to cleanRecent when the game reads it
  const odd = sanitizePayload({ games: { tekenen: { colours: ['<b>', '#zzzzzz', '#8fb8ff'] } } }).games.tekenen.colours;
  assert.deepEqual(cleanRecent(odd), ['#8fb8ff']);
  assert.equal(sanitizePayload({ games: { tekenen: { colours: Array(40).fill('#8fb8ff') } } }).games.tekenen.colours, undefined, 'a long list does not come in');
});

test('Aankleden print: an item in a light sheet colour counts and is paint, never the eraser', async () => {
  const { contentBox } = await import('../web/games/aankleden/print.js');
  const grey = '#d6d6de';
  assert.notEqual(nearestPalette(grey), WHITE);
  assert.ok(contentBox(decode(encode([{ k: 'f', c: nearestPalette(grey), a: 0, x: 2000, y: 1000, h: grey }]))));
});

test('stamps: a flower in a yellow (palette or sheet) gets an orange heart, other colours a yellow one', async () => {
  const { yellowish } = await import('../web/games/tekenen/render.js');
  for (const hex of [PALETTE[2], '#f5c400', '#ffe866']) assert.equal(yellowish(hex), true, hex);
  for (const hex of [PALETTE[1], PALETTE[11], PALETTE[3], '#a88400', '#ff8a8a', '#ffffff', PALETTE[7]]) assert.equal(yellowish(hex), false, hex);
});
