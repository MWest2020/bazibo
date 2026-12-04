// Aankleden (Dress Up): the catalog, the rules of putting on and taking off, the tailoring (every
// body-fitted piece cut to each friend's own outline, accessories at the friend's anchors), the art
// (no ids, url(#), styles or text), the free part, the names in both languages, the shared
// colouring helper and the save through a transfer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, ITEM_IDS, TABS, SLOTS, FREE_ITEMS, OWN_ITEMS, itemById, tabItems, tabOf, wear, takeOff, toggle, cleanOutfit, wouldReplace, inDrawingOrder } from '../web/games/aankleden/catalog.js';
import { FRIENDS, ANCHORS, SHIRT, BUILD, halfWidth, shirtPath, sleevePath, legPath, seatPath, skirtShape, patternSpots, stripePaths, ankles, bodyBox, VIEWBOX } from '../web/games/aankleden/fit.js';
import { friendSvg, pieceSvg, garmentLayers, accessoryOn, fittedOwn, OWN_PAGES, ownRegions, tileSvg, howSvg, ART_OF, COLOURS } from '../web/games/aankleden/art.js';
import { ACCESSORY_ART, ACCESSORY_FRAMES } from '../web/games/aankleden/items-art.js';
import { meta } from '../web/games/aankleden/meta.js';
import { paintPart, undoPart, cleanFills, WHITE } from '../web/games/kleuren/colour-in.js';
import { dancerSvg } from '../web/games/disco/art.js';
import { sanitizePayload } from '../web/js/transfer.js';
import '../web/games/aankleden/strings.js';
import '../web/games/disco/strings.js';
import { allStrings } from '../web/js/i18n.js';

const NUM = /-?\d*\.?\d+/g;
const pointsOf = (d) => {
  const n = (d.match(NUM) || []).map(Number);
  const out = [];
  for (let k = 0; k + 1 < n.length; k += 2) out.push([n[k], n[k + 1]]);
  return out;
};

test('aankleden: the catalog: unique ids, known slots, every tab has pieces, free ones first', () => {
  assert.equal(new Set(ITEM_IDS).size, ITEM_IDS.length);
  for (const it of ITEMS) assert.ok(SLOTS.includes(it.slot), it.id);
  const shown = new Set();
  for (const tb of TABS) {
    const list = tabItems(tb.id);
    assert.ok(list.length >= 3, `tab ${tb.id} has pieces`);
    const firstLocked = list.findIndex((id) => !itemById(id).free);
    if (firstLocked >= 0) assert.ok(list.slice(firstLocked).every((id) => !itemById(id).free), `${tb.id}: free pieces first`);
    for (const id of list) {
      assert.equal(tabOf(id), tb.id);
      shown.add(id);
    }
  }
  assert.equal(shown.size, ITEMS.length, 'every piece is in a tab');
  // Mark's list: trousers, shirts, dresses, and accessories such as a tie, bows, hair clips, wings, tails
  for (const id of ['broek', 'tshirt', 'jurk', 'stropdas', 'strik', 'haarstrik', 'clips', 'vlinder', 'poes']) assert.ok(itemById(id), id);
  // a free piece in every tab, and something left for the full version in every ready-made tab
  for (const tb of TABS) assert.ok(tabItems(tb.id).some((id) => itemById(id).free), `${tb.id}: something free`);
  for (const tb of TABS.filter((x) => !x.own)) assert.ok(tabItems(tb.id).some((id) => !itemById(id).free), `${tb.id}: more in the full version`);
});

test('aankleden: the free part: own clothes and the free pieces open, the rest locked, all open when owned', () => {
  for (const id of ITEM_IDS) {
    assert.equal(meta.isLocked(id, true), false, `${id} open in the full version`);
    assert.equal(meta.isLocked(id, false), !FREE_ITEMS.includes(id), id);
  }
  for (const id of OWN_ITEMS) assert.equal(meta.isLocked(id, false), false, `colouring your own ${id} is free`);
  assert.equal(meta.group, 'creative');
  assert.ok(FREE_ITEMS.length >= 12 && FREE_ITEMS.length < ITEM_IDS.length);
});

test('aankleden: one piece per slot; a dress instead of a top and trousers; on and off again', () => {
  let o = [];
  o = wear(o, 'tshirt');
  o = wear(o, 'broek');
  assert.deepEqual(o, ['tshirt', 'broek']);
  assert.deepEqual(wouldReplace(o, 'streep'), ['tshirt']);
  o = wear(o, 'streep');
  assert.deepEqual(o.sort(), ['broek', 'streep']);
  assert.deepEqual(wouldReplace(o, 'jurk').sort(), ['broek', 'streep']);
  o = wear(o, 'jurk');
  assert.deepEqual(o, ['jurk']);
  o = wear(o, 'rok');
  assert.deepEqual(o, ['rok'], 'a skirt takes the dress off');
  o = wear(o, 'stropdas');
  o = wear(o, 'sjaal');
  assert.deepEqual(o.sort(), ['rok', 'sjaal']);
  o = toggle(o, 'sjaal');
  assert.deepEqual(o, ['rok']);
  o = toggle(o, 'kroon');
  o = toggle(o, 'clips'); // a clip and a crown together
  assert.deepEqual(o.sort(), ['clips', 'kroon', 'rok']);
  assert.deepEqual(takeOff(o, 'kroon').sort(), ['clips', 'rok']);
  assert.deepEqual(wear(['tshirt'], 'nope'), ['tshirt'], 'an unknown piece changes nothing');
});

test('aankleden: cleanOutfit keeps known pieces only, one per slot, never more than the slots', () => {
  assert.deepEqual(cleanOutfit(null), []);
  assert.deepEqual(cleanOutfit(['tshirt', 'tshirt', 'x', 3, 'broek', 'jurk']), ['jurk']);
  assert.deepEqual(cleanOutfit(['jurk', 'tshirt']), ['tshirt']);
  const all = cleanOutfit(ITEM_IDS);
  assert.ok(all.length <= SLOTS.length);
  assert.equal(new Set(all.map((id) => itemById(id).slot)).size, all.length);
  assert.deepEqual(inDrawingOrder(['kroon', 'vlinder', 'broek']), ['vlinder', 'broek', 'kroon']);
});

test('aankleden: the tailoring follows each friend: shirts inside the body, under the face, sleeves from the body edge', () => {
  for (const f of FRIENDS) {
    const b = BUILD[f];
    const box = bodyBox(f);
    const s = SHIRT[f];
    for (const [x, y] of pointsOf(shirtPath(f))) {
      assert.ok(y >= s.top - 0.01 && y <= b.bottom + 0.01, `${f}: shirt y ${y}`);
      assert.ok(Math.abs(x - 50) <= halfWidth(f, y) + 0.2 || Math.abs(x - 50) <= (s.nw || 0) + 0.01, `${f}: shirt x ${x} at ${y} inside the body`);
    }
    // the face stays free: the eyes, cheeks and smile are above the shirt or inside the neckline
    const [fx, fy, fs] = b.face;
    const cheek = 19 * fs + 4.5 * fs;
    if (s.nw) assert.ok(s.nw >= cheek, `${f}: the neckline clears the cheeks`);
    assert.ok(s.neck >= fy + 13.5 * fs, `${f}: the neckline is under the smile`);
    assert.ok(fx === 50);
    // sleeves start at the body's edge on the arm line, on both sides
    for (const side of [-1, 1]) {
      const pts = pointsOf(sleevePath(f, side));
      const x0 = (pts[0][0] + pts[3][0]) / 2;
      const y0 = Math.max(b.shoulderY, s.top + 3); // Punt's shirt starts under its face: the sleeve joins the shirt there
      assert.ok(Math.abs(Math.abs(x0 - 50) - (halfWidth(f, y0) - 3)) < 0.2, `${f}: sleeve at the body edge`);
      assert.ok(pts.every(([x]) => side < 0 ? x <= 50 : x >= 50), `${f}: sleeve on its side`);
    }
    // trousers on the legs, from under the body to the ankles
    for (const side of [-1, 1]) {
      const pts = pointsOf(legPath(f, side));
      const [ax] = ankles(f)[side < 0 ? 0 : 1];
      assert.ok(pts.some(([x, y]) => y <= b.hipY && Math.abs(x - (50 + side * b.hipX)) <= 8), `${f}: the leg starts at the hip`);
      assert.ok(pts.some(([x, y]) => y >= 124 && Math.abs(x - ax) <= 9), `${f}: the leg reaches the ankle`);
    }
    assert.ok(pointsOf(seatPath(f)).every(([, y]) => y >= b.hipY - 8 && y <= b.hipY + 5), `${f}: the seat under the body`);
    const sk = skirtShape(f);
    assert.ok(sk.top <= halfWidth(f, b.bottom - 4) + 0.01 || sk.top === b.hipX + 6, `${f}: the skirt starts inside the body`);
    assert.ok(sk.y0 < b.bottom && sk.y1 > b.bottom, `${f}: the skirt hangs from the body`);
    for (const [x, y] of patternSpots(f)) assert.ok(Math.abs(x - 50) < halfWidth(f, y) && y > s.neck, `${f}: a pattern spot inside the shirt`);
    assert.ok(stripePaths(f).length >= 1, `${f}: stripes`);
    assert.ok(box.x0 >= VIEWBOX.x && box.x1 <= VIEWBOX.x + VIEWBOX.w);
  }
});

test('aankleden: accessories sit on each friend: glasses on the eyes, hats on the head, shoes on the ankles, all in the window', () => {
  for (const f of FRIENDS) {
    const b = BUILD[f];
    const a = ANCHORS[f];
    assert.deepEqual(a.eyes.slice(0, 2), b.face.slice(0, 2), `${f}: glasses centred between the eyes`);
    assert.equal(a.eyes[2], b.face[2], `${f}: glasses at the face's scale`);
    assert.ok(Math.abs(a.head[1] - (b.top + 2)) <= 4 || (f === 'punt' && a.head[1] - b.top <= 7), `${f}: a hat on top of the head (over Punt's bobble)`);
    // a tail grows out of the body (it is drawn behind it); a cape's top stays inside the body
    assert.ok(a.tail[0] < 50 + halfWidth(f, a.tail[1]) - 2, `${f}: the tail starts inside the body`);
    const capeTop = a.cape[1] - 28 * a.cape[3];
    assert.ok(30 * a.cape[2] <= halfWidth(f, capeTop) + 0.5, `${f}: the cape's top inside the body at y ${capeTop}`);
    for (const k of ['neck', 'tie']) assert.ok(a[k][1] > b.face[1] + 13 * b.face[2] && a[k][1] < b.bottom, `${f}: ${k} under the smile`);
    for (const [x, y] of a.clips.slice(0, 2)) assert.ok(Math.abs(x - 50) <= halfWidth(f, y) + 1, `${f}: a clip on the head`);
    // every accessory, placed, stays inside the dressing room's window
    for (const [id, art] of Object.entries(ART_OF)) {
      const svg = accessoryOn(f, id);
      assert.ok(svg.includes(ACCESSORY_ART[art].slice(0, 30)), `${f}: ${id} drawn`);
      const fr = ACCESSORY_FRAMES[art];
      for (const m of svg.matchAll(/translate\(([-\d.]+) ([-\d.]+)\)(?: rotate\([-\d.]+\))? scale\(([-\d.]+) ([-\d.]+)\)/g)) {
        const [x, y, sx, sy] = m.slice(1).map(Number);
        const xs = [x + fr[0] * sx, x + fr[2] * sx];
        const ys = [y + fr[1] * sy, y + fr[3] * sy];
        const pad = 18; // a turned clip may reach a little past its frame
        assert.ok(Math.min(...xs) >= VIEWBOX.x - pad && Math.max(...xs) <= VIEWBOX.x + VIEWBOX.w + pad, `${f}: ${id} across`);
        assert.ok(Math.min(...ys) >= VIEWBOX.y - pad && Math.max(...ys) <= VIEWBOX.y + VIEWBOX.h + pad, `${f}: ${id} up and down`);
      }
    }
    // shoes stand on the two ankles
    const shoes = accessoryOn(f, 'gympen');
    for (const [x, y] of ankles(f)) assert.ok(shoes.includes(`translate(${x} ${y})`), `${f}: a shoe at ${x}`);
  }
});

test('aankleden: every piece on every friend draws in its own layer, and the drawings are clean', () => {
  const own = { mijnshirt: { romp: 0, zak: 9 }, mijnbroek: { 'been-l': 7 }, mijnjurk: {} };
  for (const f of FRIENDS) {
    const bare = friendSvg(f, []);
    // the friend is Disco's own: the same body, face, arms and legs
    for (const part of ['<rect', '<circle', 'dn-arm-l', 'dn-leg-r']) if (dancerSvg(f).includes(part)) assert.ok(bare.includes(part), `${f}: ${part}`);
    for (const id of ITEM_IDS) {
      const svg = friendSvg(f, [id], own);
      assert.ok(svg.includes(`data-item="${id}"`), `${f}: ${id} drawn`);
      assert.ok(svg.length > bare.length + 40, `${f}: ${id} adds something`);
    }
    const all = friendSvg(f, cleanOutfit(ITEM_IDS), own);
    for (const svg of [bare, all]) assert.doesNotMatch(svg, /\sid=|url\(|style=|<text|class="(?!dn-)/, `${f}: clean`);
  }
  for (const [id, art] of Object.entries(ACCESSORY_ART)) {
    assert.doesNotMatch(art, /\sid=|url\(|style=|class=|<text|<use|<defs|<image/, `${id}: clean`);
    assert.ok(ACCESSORY_FRAMES[id], `${id}: has a frame`);
    assert.ok(art.length < 1600, `${id}: small`);
  }
  for (const id of ITEM_IDS) assert.match(pieceSvg(id, 'bol', own), /^<svg viewBox="[-\d. ]+" aria-hidden="true">/, `${id}: its button picture`);
  for (const id of Object.keys(COLOURS)) assert.ok(itemById(id) && itemById(id).kind === 'garment', id);
  for (const svg of [tileSvg(), howSvg()]) assert.doesNotMatch(svg, /\sid=|url\(|style=|<text/);
});

test('aankleden: the own clothes: the same parts on the page and on every friend, coloured with Kleurplaten\'s palette', () => {
  for (const id of OWN_ITEMS) {
    const page = OWN_PAGES[id];
    const ids = ownRegions(id);
    assert.equal(new Set(ids).size, ids.length, `${id}: part ids unique`);
    for (const r of page.regions) assert.match(r.d, /^M[\d. HVLQZ-]+Z$/, `${id}: ${r.id} is one closed path`);
    for (const f of FRIENDS) assert.deepEqual(fittedOwn(f, id).map((r) => r.id).sort(), ids.slice().sort(), `${f}: ${id} has every part`);
    const fills = Object.fromEntries(ids.map((r, k) => [r, k]));
    const svg = friendSvg('punt', [id], { [id]: fills });
    assert.ok(svg.includes('#e5484d'), `${id}: a chosen colour shows on the friend`);
  }
  // the shared colouring helper: paint, white clears, undo, nothing stored for nothing
  let f = {};
  const a = paintPart(f, 'romp', 3);
  assert.deepEqual(a.fills, { romp: 3 });
  assert.equal(paintPart(a.fills, 'romp', 3), null);
  const b = paintPart(a.fills, 'romp', WHITE);
  assert.deepEqual(b.fills, {});
  assert.deepEqual(undoPart(b.fills, b.change), { romp: 3 });
  f = cleanFills({ romp: 2, zak: 99, x: 1, band: WHITE, 'mouw-l': -1, 'mouw-r': 1.5 }, ownRegions('mijnshirt'));
  assert.deepEqual(f, { romp: 2 });
});

test('aankleden: every piece, tab and part has a name in Dutch and English, and nothing says boys or girls', () => {
  const tables = allStrings();
  const keys = [
    ...ITEM_IDS.flatMap((id) => [`aankleden.item.${id}`, `aankleden.the.${id}`]),
    ...TABS.map((tb) => `aankleden.tab.${tb.id}`),
    ...OWN_ITEMS.flatMap((id) => ownRegions(id).map((r) => `aankleden.part.${r}`)),
    ...FRIENDS.map((f) => `disco.dancer.${f}`),
  ];
  for (const lang of ['nl', 'en']) {
    for (const k of keys) assert.ok(tables[lang][k], `${lang}: ${k}`);
    for (const [k, v] of Object.entries(tables[lang])) {
      if (!k.startsWith('aankleden.')) continue;
      assert.doesNotMatch(v, /\b(jongen|jongens|meisje|meisjes|boy|boys|girl|girls|zijn eigen|haar eigen|his|her)\b/i, `${lang}: ${k} is for everyone`);
    }
  }
});

test('aankleden: outfits and own colours travel through a transfer in the shapes the app writes', () => {
  const outfits = { blokje: ['streep', 'broek', 'kroon', 'vlinder', 'gympen'], bol: ['jurk', 'haarstrik'], punt: cleanOutfit(ITEM_IDS) };
  const doc = {
    games: {
      aankleden: {
        outfits,
        lastFriend: 'bol',
        howSeen: { seen: true },
        art: { mijnshirt: { f: { romp: 3, zak: 9 }, t: 1000, done: false }, mijnbroek: { t: 1200, gone: true } },
      },
    },
  };
  const out = sanitizePayload(JSON.parse(JSON.stringify(doc))).games.aankleden;
  assert.deepEqual(out.outfits, outfits);
  assert.equal(out.lastFriend, 'bol');
  assert.deepEqual(out.howSeen, { seen: true });
  assert.deepEqual(out.art.mijnshirt.f, { romp: 3, zak: 9 });
  assert.equal(out.art.mijnbroek.gone, true);
  for (const f of FRIENDS) assert.ok(outfits[f].length <= 16, 'an outfit fits the option rule (16 values)');
});
