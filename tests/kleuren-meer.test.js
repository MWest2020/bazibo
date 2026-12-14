// Kleurplaten behind two release flags (a parent's mail Mark forwarded on 11 Dec 2026, "Kunnen we die
// achtergronden ook inkleuren?", and "En misschien al wat meer kleurplaten nu doen?"):
//   'kleuren-achtergrond'  a background part `bg` under every page, coloured like any other part;
//   'kleuren-meer'         ten more pictures after the thirteen.
// With both off everything is exactly as before; old saves without a background colour stay white.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { PICTURES, FREE_PICTURES } from '../web/games/kleuren/pictures.js';
import { MORE_PICTURES, FREE_MORE } from '../web/games/kleuren/pictures-meer.js';
import { pageFor, parseKey, pictureKey, mandalaKey, targets, LIST_KEYS, FREE_MANDALA_KEYS, BG, BG_FLAG, MORE_FLAG, pictureList, freePictureCount, listKeys, bgRegion } from '../web/games/kleuren/pages.js';
import { FREE_MANDALAS, MANDALA_TIERS } from '../web/games/kleuren/mandala.js';
import { pageSvg, PALETTE } from '../web/games/kleuren/art.js';
import { rasterize, visibleAreas } from '../web/games/kleuren/raster.js';
import { tileMandalaSvg } from '../web/games/kleuren/tile.js';
import { meta } from '../web/games/kleuren/meta.js';
import { RELEASE, TEST, useFlags, resolveFlags } from '../web/js/release.js';
import { sanitizePayload } from '../web/js/transfer.js';
import * as store from '../web/js/storage.js';
import '../web/games/kleuren/strings.js';
import { allStrings } from '../web/js/i18n.js';

const K = allStrings();

// one closed path: absolute commands only (raster.js reads them so), one M, ending in Z
const closed = (d) => /^M/.test(d) && /Z$/.test(d) && !/[^MLHVQCATZ0-9 .,\-e]/.test(d) && d.split('M').length === 2;
// both off, as after a kill (promote.yml writes false over true): exactly as before. Live since 11 Dec 2026,
// so every test starts from here and turns on only what it names.
// 'kunst-polish' off too: it redraws the fish's and the bird's tails (tests/kunst-attached.test.js covers it on)
const OFF = resolveFlags({ ...RELEASE, [BG_FLAG]: false, [MORE_FLAG]: false, 'kunst-polish': false }, false);
const on = (flags) => useFlags(resolveFlags({ ...OFF, ...flags }, false));
const BOTH = { [BG_FLAG]: true, [MORE_FLAG]: true };
useFlags(OFF);
afterEach(() => useFlags(OFF));

// the generated mandalas a child can get (the same spread as kleuren.test.js)
const SEEDS = Array.from({ length: 60 }, (_, s) => ((s + 1) * 2654435761) % 1e9);
const allKeys = () => [...listKeys(), ...Object.keys(MANDALA_TIERS).flatMap((tier) => SEEDS.map((seed) => mandalaKey(tier, seed)))];

function fakePreferences(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }), set: async ({ key, value }) => void m.set(key, value), dump: () => Object.fromEntries(m) };
}

// live on Mark's "ja, meenemen - mooi om te tonen: we listen." (mail of 11 Dec 2026), 4 of the 10 new ones free (#345)
test('both flags are live for players: true, or false after a kill (never back to test)', () => {
  for (const f of [BG_FLAG, MORE_FLAG]) assert.ok(RELEASE[f] === true || RELEASE[f] === false, `${f}: true, or false after a kill`);
  assert.notEqual(RELEASE[BG_FLAG], TEST);
  useFlags(resolveFlags(RELEASE, false));
  assert.equal(pictureList().length, RELEASE[MORE_FLAG] === true ? PICTURES.length + MORE_PICTURES.length : PICTURES.length);
  assert.equal(pageFor('p:zon').regions.some((r) => r.id === BG), RELEASE[BG_FLAG] === true);
});

test('flags off: exactly as before (the same regions, the same SVG, no new pictures, the same counts)', () => {
  for (const flags of [OFF, resolveFlags(OFF, true)]) {
    useFlags(flags);
    assert.equal(pictureList(), PICTURES);
    assert.deepEqual(listKeys(), LIST_KEYS);
    assert.equal(freePictureCount(), FREE_PICTURES);
    PICTURES.forEach((p, i) => {
      const page = pageFor(pictureKey(p.id));
      assert.equal(page.regions, p.regions, `${p.id}: the picture's own regions, nothing added`);
      assert.equal(page.free, i < FREE_PICTURES);
      const before = `<svg class="x" viewBox="0 0 200 200" aria-hidden="true"><g stroke="#3a2f6b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${p.regions.map((r) => `<path data-r="${r.id}" d="${r.d}" fill="#ffffff"/>`).join('')}</g>`;
      assert.ok(pageSvg(page, {}, { live: true, cls: 'x' }).startsWith(before), `${p.id}: the SVG of before`);
      assert.ok(!pageSvg(page, {}).includes('stroke="none"'));
    });
    for (const key of allKeys()) {
      const page = pageFor(key);
      if (page.kind === 'mandala') assert.equal(page.regions, page.mandala.regions, key);
      assert.ok(!page.regions.some((r) => r.id === BG), key);
      assert.deepEqual(targets(page, BG, true), [], `${key}: a tap on a background that is not there does nothing`);
    }
    for (const p of MORE_PICTURES) assert.equal(parseKey(pictureKey(p.id)), null, `${p.id}: no way in with the flag off`);
    // the save can hold a background colour from the acceptance site: it is ignored when drawing
    assert.equal(pageSvg(pageFor('p:zon'), { bg: 6 }), pageSvg(pageFor('p:zon'), {}));
  }
});

test("meta.free counts the free pages with 'kleuren-meer' live: 6 + 4 pictures and 3 mandalas, 13 of 26", () => {
  assert.equal(meta.free, FREE_PICTURES + FREE_MORE + FREE_MANDALAS.length);
  assert.equal(meta.free, 13);
  on({ [MORE_FLAG]: true });
  assert.equal(freePictureCount() + FREE_MANDALAS.length, meta.free);
  assert.equal(pictureList().length + FREE_MANDALAS.length, 26);
});

test('background: every page has one closed part `bg` first (under everything), the whole page, no outline', () => {
  on({ [BG_FLAG]: true });
  for (const key of allKeys()) {
    const page = pageFor(key);
    const [first, ...rest] = page.regions;
    assert.equal(first.id, BG, `${key}: the background is the first (lowest) part`);
    assert.equal(first.line, false);
    assert.ok(closed(first.d), `${key}: background not closed`);
    assert.deepEqual(first, bgRegion(page.viewBox));
    assert.ok(!rest.some((r) => r.id === BG), `${key}: a second part called ${BG}`);
    assert.equal(new Set(page.regions.map((r) => r.id)).size, page.regions.length, `${key}: duplicate ids`);
    // the page's own parts are untouched, in their order
    if (page.kind === 'mandala') assert.deepEqual(rest, page.mandala.regions);
    else assert.deepEqual(rest, pictureList()[page.index].regions);
    // a tap on the background colours the background, never a group, also when mirroring
    assert.deepEqual(targets(page, BG, true), [BG]);
    assert.deepEqual(targets(page, BG, false), [BG]);
    const live = pageSvg(page, { [BG]: 7 }, { live: true });
    assert.ok(live.includes(`<path data-r="bg" d="${first.d}" fill="${PALETTE[7]}" stroke="none"/>`), key);
    assert.equal((live.match(/stroke="none"/g) || []).length, 1, `${key}: only the background has no outline`);
    assert.equal((live.match(/data-r=/g) || []).length, page.regions.length);
  }
  assert.equal(bgRegion('0 0 200 200').d, 'M0 0H200V200H0Z');
  assert.equal(bgRegion('-100 -100 200 200').d, 'M-100 -100H100V100H-100Z');
});

test('background: blank, a page draws the same pixels as before; nothing white is left that cannot be coloured', () => {
  for (const key of [...listKeys(), ...MORE_PICTURES.map((p) => pictureKey(p.id)), mandalaKey('m1', SEEDS[0]), mandalaKey('m2', SEEDS[1])]) {
    on({ [MORE_FLAG]: true });
    const plain = pageFor(key);
    on(BOTH);
    const page = pageFor(key);
    const box = page.kind === 'mandala' ? { x0: -100, y0: -100 } : { x0: 0, y0: 0 };
    const opts = { ...box, size: 200, res: 1 };
    // every cell of the page is some part: the background fills every gap
    const { top } = rasterize(page.regions, opts);
    assert.ok(top.every((i) => i >= 0), `${key}: a cell no part covers`);
    const noBg = rasterize(plain.regions, opts).top;
    const gaps = noBg.filter((i) => i < 0).length;
    assert.ok(gaps > 0, `${key}: no white around or behind the drawing before?`);
    assert.equal(top.filter((i) => i === 0).length, gaps, `${key}: the background shows exactly where the page was white`);
    // under everything: each part of the page shows exactly as much as before
    assert.deepEqual(visibleAreas(page.regions, opts).slice(1), visibleAreas(plain.regions, opts), key);
  }
});

test('background: the home tile does not change; a blank background is left out of thumbnails', () => {
  const before = tileMandalaSvg();
  on(BOTH);
  assert.equal(tileMandalaSvg(), before);
  assert.ok(!before.includes('stroke="none"'));
  // a thumbnail (list, done card) of a page with a blank background is the SVG of before (no white square)
  for (const key of ['p:zon', 'p:koe', FREE_MANDALA_KEYS[0]]) {
    const page = pageFor(key);
    const own = { ...page, regions: page.regions.slice(1) };
    assert.equal(pageSvg(page, { x: 1 }), pageSvg(own, { x: 1 }), key);
    assert.equal(pageSvg(page, { bg: 15 }), pageSvg(own, {}), `${key}: white is blank`);
    assert.ok(pageSvg(page, { bg: 3 }).includes(`fill="${PALETTE[3]}" stroke="none"`), `${key}: a coloured background shows`);
  }
});

test('more pictures: closed parts with unique ids, their own ids, names in nl, en and de, the simplest free', () => {
  assert.ok(MORE_PICTURES.length >= 8 && MORE_PICTURES.length <= 12, `${MORE_PICTURES.length} new pictures`);
  assert.equal(FREE_MORE, 4);
  const ids = new Set(PICTURES.map((p) => p.id));
  const names = new Set(PICTURES.map((p) => p.name));
  for (const p of MORE_PICTURES) {
    assert.ok(/^[a-z]+$/.test(p.id) && !ids.has(p.id), `${p.id}: a new id`);
    ids.add(p.id);
    assert.ok(!names.has(p.name), p.name);
    names.add(p.name);
    const regs = new Set();
    for (const r of p.regions) {
      assert.ok(closed(r.d), `${p.id}/${r.id} not closed: ${r.d}`);
      assert.ok(!/NaN|Infinity|undefined/.test(r.d), `${p.id}/${r.id}`);
      assert.ok(r.id !== BG && !regs.has(r.id), `${p.id}: duplicate or reserved ${r.id}`);
      regs.add(r.id);
    }
    assert.ok(p.regions.length >= 6 && p.regions.length <= 20, `${p.id}: ${p.regions.length} regions`);
    assert.ok(!/data-r|onclick|<script|url\(|<use|style=|<text|id=/i.test(p.deco), `${p.id}: details must not be tappable, scripted or use ids`);
    for (const lang of ['nl', 'en', 'de']) assert.ok(typeof K[lang][`kleur.pic.${p.name}`] === 'string' && K[lang][`kleur.pic.${p.name}`].length > 1, `${lang}: kleur.pic.${p.name}`);
  }
  const freeMax = Math.max(...MORE_PICTURES.slice(0, FREE_MORE).map((p) => p.regions.length));
  const paidMin = Math.min(...MORE_PICTURES.slice(FREE_MORE).map((p) => p.regions.length));
  assert.ok(freeMax <= paidMin, 'the free new pictures are the simplest');
});

// What a child sees: a 390 px phone shows the page about 366 px wide; no part of a new picture may
// show less than 12×12 px there (the mandalas' rule), so every part can be tapped.
test('more pictures: every part shows at least 12×12 px at phone size', () => {
  const pxPerUnit = 366 / 200;
  for (const p of MORE_PICTURES) {
    const vis = visibleAreas(p.regions, { x0: 0, y0: 0, size: 200, res: 0.25 });
    vis.forEach((a, i) => assert.ok(a * pxPerUnit ** 2 >= 144, `${p.id}/${p.regions[i].id} shows ${(a * pxPerUnit ** 2).toFixed(0)} px²`));
  }
});

test('more pictures: after the thirteen, the first four free; the offer counts them; saved keys stay the same', () => {
  on({ [MORE_FLAG]: true });
  assert.equal(pictureList().length, PICTURES.length + MORE_PICTURES.length);
  assert.deepEqual(pictureList().slice(0, PICTURES.length), [...PICTURES], 'the thirteen keep their place (and free or not)');
  assert.equal(freePictureCount(), FREE_PICTURES + FREE_MORE);
  pictureList().forEach((p, i) => {
    const page = pageFor(pictureKey(p.id));
    assert.equal(page.index, i);
    const want = i < FREE_PICTURES || (i >= PICTURES.length && i < PICTURES.length + FREE_MORE);
    assert.equal(page.free, want, `${p.id}: free ${want}`);
  });
  assert.deepEqual(listKeys(), [...pictureList().map((p) => pictureKey(p.id)), ...FREE_MANDALA_KEYS]);
  for (const bad of ['p:ballonx', 'p:Ballon', 'p:bg']) assert.equal(parseKey(bad), null, bad);
});

test('save: a background colour is kept, merged and travels like any part; old saves stay white', async () => {
  on(BOTH);
  // an old save, from before the background: it opens with a white background
  const old = { version: 1, games: { kleuren: { art: { 'p:zon': { f: { face: 2, ray0: 1 }, t: 50, done: true } } } }, settings: {}, purchase: {} };
  const prefs = fakePreferences({ [store.SAVE_KEY]: JSON.stringify(old) });
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: null });
  const saved = store.loadArtPage(meta.id, 'p:zon');
  assert.deepEqual(saved.f, { face: 2, ray0: 1 });
  const svg = pageSvg(pageFor('p:zon'), saved.f, { live: true });
  assert.ok(svg.includes('<path data-r="bg" d="M0 0H200V200H0Z" fill="#ffffff" stroke="none"/>'), 'no colour saved: white');
  assert.ok(svg.includes(`data-r="face" d="${PICTURES[0].regions.at(-1).d}" fill="${PALETTE[2]}"`));
  // coloured: the background is stored like a part, a background alone is a coloured page
  store.saveArt(meta.id, 'p:zon', { f: { ...saved.f, bg: 6 }, done: true, t: 60 });
  assert.deepEqual(store.loadArtPage(meta.id, 'p:zon').f, { face: 2, ray0: 1, bg: 6 });
  store.saveArt(meta.id, 'p:ballon', { f: { bg: 7 }, t: 70 });
  assert.deepEqual(store.loadArtPage(meta.id, 'p:ballon').f, { bg: 7 });
  // undo/clear: the background can be made white again (the page cleared to a marker)
  store.saveArt(meta.id, 'p:ballon', { f: {}, t: 80 });
  assert.equal(store.loadArtPage(meta.id, 'p:ballon'), null);
  // a merge keeps the newer colour per part, the background too
  const merged = store.mergeSaves({ version: 1, games: { kleuren: { art: { 'p:zon': { f: { bg: 3, face: 4 }, t: 40 } } } }, settings: {}, purchase: {} }, store.snapshot(), false);
  assert.deepEqual(merged.games.kleuren.art['p:zon'].f, { face: 2, ray0: 1, bg: 6 });
  // Voortgang overzetten: the background travels
  const clean = sanitizePayload({ games: { kleuren: { art: { 'p:zon': { f: { bg: 6, face: 2 }, t: 60, done: true } } } }, settings: {} });
  assert.deepEqual(clean.games.kleuren.art['p:zon'].f, { bg: 6, face: 2 });
  await store.flushed();
  assert.equal(JSON.parse(prefs.dump()[store.SAVE_KEY]).games.kleuren.art['p:zon'].f.bg, 6);
  // the flag off again (killed): the colour is not drawn but stays in the save
  useFlags(OFF);
  assert.ok(!pageSvg(pageFor('p:zon'), store.loadArtPage(meta.id, 'p:zon').f).includes(PALETTE[6]));
  assert.equal(store.loadArtPage(meta.id, 'p:zon').f.bg, 6);
});
