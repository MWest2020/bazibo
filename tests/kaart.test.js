import { nameIn, DE_NAMES } from '../web/games/kaart/names-de.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { PACKS, PACK_IDS, COUNTRY_IDS, FREE_PACK, defaultCountry, menuPacks, loadPack, packOn, countryIds } from '../web/games/kaart/packs.js';
import { parsePath, shapeOf, insideRings, edgeDistance, hitRegion, hitPoint, snaps, snapDistance, fiddly, fitMap, zoomFor, FIDDLY_PX } from '../web/games/kaart/map.js';
import { TIER_IDS, TIERS, CHUNK, KINDS, PIC_CHUNK, PICTURE_PACKS, roundsOf, makeRound, roundId, parseRoundId, nextRound, starsFor, chunkSizes, sameNameAsRegion } from '../web/games/kaart/rounds.js';
import { PROVINCE_ICONS, iconSvg, iconInner, hasIcon } from '../web/games/kaart/icons.js';
import { RELEASE } from '../web/js/release.js';
import { meta } from '../web/games/kaart/meta.js';
import { tileSvg, howSvg } from '../web/games/kaart/art.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/kaart/strings.js';

const packs = Object.fromEntries(await Promise.all(PACK_IDS.map(async (id) => [id, await loadPack(id)])));
const FINGER = 22;
/** The scale a phone of 320 x 568 draws a pack at (the map's box is about 300 x 330 upright). */
const phone = (pack) => fitMap(pack, 300, 330).s;
const desktop = (pack) => fitMap(pack, 900, 560).s;

test('kaart: every pack has its data file, a small one, and the registry matches it', () => {
  let total = 0;
  for (const id of PACK_IDS) {
    const pack = packs[id];
    assert.equal(pack.id, id);
    assert.ok(pack.w > 0 && pack.h > 0, `${id} has no size`);
    const bytes = statSync(new URL(`../web/games/kaart/packs/${id}.js`, import.meta.url)).size;
    assert.ok(bytes < 80_000, `${id} is ${bytes} bytes`);
    total += bytes;
  }
  assert.ok(total < 200_000, `the packs are ${total} bytes together`);
  assert.ok(PACK_IDS.includes(FREE_PACK));
  assert.deepEqual(COUNTRY_IDS, ['nl', 'us', 'uk', 'de']);
  for (const p of PACKS) if (p.kind === 'country') assert.ok(p.locales.length, `${p.id} has no locales`);
});

test('kaart: every region has a path, a centre inside it, Dutch and English names, no duplicates', () => {
  for (const pack of Object.values(packs)) {
    const ids = new Set();
    const names = { nl: new Set(), en: new Set(), de: new Set() };
    for (const g of pack.regions) {
      assert.match(g.id, /^[A-Za-z]{2,3}$/, `${pack.id}: id ${g.id}`);
      assert.ok(!ids.has(g.id), `${pack.id}: ${g.id} twice`);
      ids.add(g.id);
      for (const l of ['nl', 'en', 'de']) {
        const name = nameIn(g, l); // German from names-de.js
        assert.equal(typeof name, 'string', `${pack.id} ${g.id}: no ${l} name`);
        assert.ok(name.trim().length > 1, `${pack.id} ${g.id}: empty ${l} name`);
        assert.ok(!names[l].has(name), `${pack.id}: ${l} name ${name} twice`);
        names[l].add(name);
      }
      const rings = parsePath(g.d);
      assert.ok(rings.length >= 1 && rings.every((r) => r.length >= 3), `${pack.id} ${g.id}: bad path`);
      for (const r of rings) for (const [x, y] of r) assert.ok(x >= -1 && y >= -1 && x <= pack.w + 1 && y <= pack.h + 1, `${pack.id} ${g.id}: (${x}, ${y}) off the map`);
      assert.ok(insideRings(rings, g.c[0], g.c[1]), `${pack.id} ${g.id}: centre ${g.c} not inside`);
      assert.ok(g.a > 0, `${pack.id} ${g.id}: no area`);
    }
  }
});

test('kaart: the shipped packs have the regions and the hand-checked names', () => {
  assert.equal(packs.continents.regions.length, 7);
  assert.deepEqual(packs.continents.regions.map((g) => g.nl).sort(), ['Afrika', 'Antarctica', 'Azië', 'Europa', 'Noord-Amerika', 'Oceanië', 'Zuid-Amerika']);
  assert.equal(packs.continents.points.kind, 'sea');
  assert.deepEqual(packs.continents.points.list.map((p) => p.en).sort(), ['Arctic Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Southern Ocean']);
  assert.deepEqual(packs.nl.regions.map((g) => g.nl).sort(), ['Drenthe', 'Flevoland', 'Friesland', 'Gelderland', 'Groningen', 'Limburg', 'Noord-Brabant', 'Noord-Holland', 'Overijssel', 'Utrecht', 'Zeeland', 'Zuid-Holland']);
  const en = Object.fromEntries(packs.nl.regions.map((g) => [g.nl, g.en]));
  assert.equal(en['Noord-Holland'], 'North Holland');
  assert.equal(en['Zuid-Holland'], 'South Holland');
  assert.equal(en['Noord-Brabant'], 'North Brabant');
  assert.equal(packs.nl.points.list.length, 12);
  assert.ok(packs.nl.points.list.some((p) => p.nl === 'Den Haag' && p.en === 'The Hague' && p.region === 'ZH'));
  assert.ok(packs.nl.points.list.some((p) => p.nl === 'Lelystad' && p.region === 'FL'));
  assert.equal(packs.us.regions.length, 50);
  assert.ok(!packs.us.regions.some((g) => g.id === 'DC'));
  assert.equal(packs.us.regions.find((g) => g.id === 'CA').nl, 'Californië');
  assert.equal(packs.us.points.list.length, 50);
  assert.ok(packs.us.points.list.some((p) => p.en === 'Saint Paul'));
  assert.equal(packs.uk.regions.length, 4);
  assert.deepEqual(packs.uk.regions.map((g) => g.nl).sort(), ['Engeland', 'Noord-Ierland', 'Schotland', 'Wales']);
  const eu = Object.fromEntries(packs.europe.regions.map((g) => [g.id, g]));
  assert.equal(eu.DEU.nl, 'Duitsland');
  assert.equal(eu.BEL.nl, 'België');
  assert.equal(eu.BLR.nl, 'Belarus');
  assert.equal(eu.CZE.en, 'Czechia');
  assert.ok(eu.CYP && eu.UKR && eu.KOS && eu.MLT && eu.LUX, 'Cyprus, Ukraine, Kosovo, Malta and Luxembourg are in Europe');
  for (const tiny of ['VAT', 'SMR', 'MCO', 'LIE', 'AND']) assert.ok(!eu[tiny], `${tiny} is too small to be a piece`);
  assert.equal(packs.europe.points.list.length, packs.europe.regions.length, 'a capital per country');
  assert.ok(packs.europe.points.list.some((p) => p.nl === 'Brussel' && p.en === 'Brussels'));
});

test('kaart: every point is on the map, named, unique and (a capital) in or by its region', () => {
  for (const pack of Object.values(packs)) {
    const ids = new Set();
    for (const p of pack.points.list) {
      assert.ok(!ids.has(p.id), `${pack.id}: point ${p.id} twice`);
      ids.add(p.id);
      assert.ok(p.nl && p.en, `${pack.id} ${p.id}: names`);
      assert.ok(p.at.length >= 1);
      for (const [x, y] of p.at) assert.ok(x >= 0 && y >= 0 && x <= pack.w && y <= pack.h, `${pack.id} ${p.id} off the map`);
      if (pack.points.kind === 'city') {
        const g = pack.regions.find((r) => r.id === p.region);
        assert.ok(g, `${pack.id} ${p.id}: no region ${p.region}`);
        const { box } = shapeOf(g);
        const m = pack.w * 0.01;
        const [x, y] = p.at[0];
        assert.ok(x >= box[0] - m && x <= box[2] + m && y >= box[1] - m && y <= box[3] + m, `${pack.id} ${p.id} is far from ${g.id}`);
      }
    }
  }
});

test('kaart: a tap on a region centre picks that region, on a 320 px phone, zoomed and on desktop', () => {
  for (const pack of Object.values(packs)) {
    const s = phone(pack);
    for (const scale of [s, s * zoomFor(pack, s), desktop(pack)]) {
      const r = FINGER / scale;
      for (const g of pack.regions) assert.equal(hitRegion(pack, g.c[0], g.c[1], r)?.id, g.id, `${pack.id}: the centre of ${g.id} at ${scale.toFixed(2)} px a unit`);
    }
  }
});

test('kaart: a tap 8 px inside any border picks the region it is in (no small neighbour steals it)', () => {
  for (const pack of Object.values(packs)) {
    const s = phone(pack);
    for (const scale of [s, s * zoomFor(pack, s), desktop(pack)]) {
      const r = FINGER / scale;
      const inset = 8 / scale;
      let checked = 0;
      for (const g of pack.regions) {
        const { rings } = shapeOf(g);
        for (const ring of rings) {
          const step = Math.max(1, Math.floor(ring.length / 40));
          for (let i = 0; i < ring.length; i += step) {
            const [ax, ay] = ring[i];
            const [bx, by] = ring[(i + 1) % ring.length];
            const len = Math.hypot(bx - ax, by - ay);
            if (!len) continue;
            const mx = (ax + bx) / 2;
            const my = (ay + by) / 2;
            for (const k of [1, -1]) {
              const x = mx + (k * -(by - ay) / len) * inset;
              const y = my + (k * (bx - ax) / len) * inset;
              if (!insideRings(rings, x, y) || edgeDistance(rings, x, y) < inset * 0.94) continue;
              checked++;
              assert.equal(hitRegion(pack, x, y, r)?.id, g.id, `${pack.id}: 8 px inside ${g.id} at (${x.toFixed(1)}, ${y.toFixed(1)}), ${scale.toFixed(2)} px a unit`);
            }
          }
        }
      }
      assert.ok(checked >= 10, `${pack.id}: only ${checked} points checked`);
    }
  }
});

test('kaart: a small region is picked by a tap on or right by it; open sea far from land picks nothing', () => {
  const us = packs.us;
  const s = phone(us);
  const r = FINGER / s;
  const ri = us.regions.find((g) => g.id === 'RI');
  assert.ok(shapeOf(ri).size < 2 * r, 'Rhode Island is smaller than a finger on a phone');
  assert.equal(hitRegion(us, ri.c[0], ri.c[1], r)?.id, 'RI');
  // just outside its outline (in the sea or a neighbour), a few px away
  // in the sea a few px off its coast (nearer to it than to any other state)
  let sea = null;
  for (let a = 0; a < 360 && !sea; a += 5) {
    for (let k = 0; k < 160 && !sea; k++) {
      const x = ri.c[0] + Math.cos((a * Math.PI) / 180) * k * 0.25;
      const y = ri.c[1] + Math.sin((a * Math.PI) / 180) * k * 0.25;
      const d = edgeDistance(shapeOf(ri).rings, x, y);
      if (d * s > 2 && d * s < 4 && !us.regions.some((g) => insideRings(shapeOf(g).rings, x, y)) && us.regions.every((g) => g === ri || edgeDistance(shapeOf(g).rings, x, y) > d)) sea = [x, y];
    }
  }
  assert.ok(sea, 'a sea point by Rhode Island');
  assert.equal(hitRegion(us, sea[0], sea[1], r)?.id, 'RI');
  assert.equal(hitRegion(us, 2, 2, FINGER / desktop(us)), null);
  // `among`: only the round's empty places count
  const tx = us.regions.find((g) => g.id === 'TX');
  assert.equal(hitRegion(us, tx.c[0], tx.c[1], r, ['CA', 'NY']), null);
});

test('kaart: a capital tap picks the nearest dot; an ocean tap picks by the water, never on land', () => {
  for (const id of ['nl', 'europe', 'us', 'uk', 'de']) {
    const pack = packs[id];
    const r = (FINGER * 1.4) / (phone(pack) * zoomFor(pack, phone(pack)));
    for (const p of pack.points.list) assert.equal(hitPoint(pack, p.at[0][0], p.at[0][1], r)?.id, p.id, `${id}: the dot of ${p.id}`);
  }
  const w = packs.continents;
  for (const p of w.points.list) for (const [x, y] of p.at) assert.equal(hitPoint(w, x, y, 5)?.id, p.id, `continents: ${p.id} at (${x}, ${y})`);
  for (const g of w.regions) assert.equal(hitPoint(w, g.c[0], g.c[1], 5), null, `continents: ${g.id} is land`);
});

test('kaart: a piece snaps near its own place only, never on another region\'s centre, at any scale', () => {
  for (const pack of Object.values(packs)) {
    const p = phone(pack);
    for (const s of [p, p * zoomFor(pack, p), desktop(pack), desktop(pack) * 3]) {
      for (const g of pack.regions) {
        assert.ok(snaps(pack, g, g.c[0], g.c[1], s));
        const d = snapDistance(pack, g, s);
        const [fx, fy] = [g.c[0] + d * 1.01, g.c[1]];
        if (!insideRings(shapeOf(g).rings, fx, fy)) assert.ok(!snaps(pack, g, fx, fy, s), `${pack.id} ${g.id}: snaps too far away`);
        for (const o of pack.regions) if (o !== g) assert.ok(!snaps(pack, g, o.c[0], o.c[1], s), `${pack.id}: ${g.id} snaps on ${o.id}'s centre at ${s.toFixed(2)}`);
      }
    }
  }
});

test('kaart: puzzles with pieces too fiddly for a phone start with the magnifier (Europe, the US), never the Dutch map', () => {
  for (const id of ['nl', 'continents', 'uk']) {
    const pack = packs[id];
    assert.ok(!fiddly(pack, pack.regions.map((g) => g.id), phone(pack)), `${id} is fiddly on a phone`);
  }
  for (const id of ['europe', 'us']) {
    const pack = packs[id];
    const s = phone(pack);
    assert.ok(fiddly(pack, pack.regions.map((g) => g.id), s), `${id} is not fiddly on a phone`);
    // with the magnifier on, every piece has room for a finger
    // with the magnifier on, every piece snaps from at least 5 px around its centre (and anywhere inside its outline)
    for (const g of pack.regions) assert.ok(snapDistance(pack, g, s * zoomFor(pack, s)) * s * zoomFor(pack, s) >= 5, `${id} ${g.id} still fiddly with the magnifier`);
  }
  assert.ok(!fiddly(packs.europe, roundsOf(packs.europe, 't1')[0].items, desktop(packs.europe)), 'Europe round 1 on desktop');
});

test('kaart: the magnifier only where regions are smaller than a finger on a phone', () => {
  assert.equal(zoomFor(packs.continents, phone(packs.continents)), 1);
  assert.equal(zoomFor(packs.nl, phone(packs.nl)), 1);
  assert.ok(zoomFor(packs.us, phone(packs.us)) > 1);
  assert.ok(zoomFor(packs.europe, phone(packs.europe)) > 1);
  for (const pack of Object.values(packs)) assert.equal(zoomFor(pack, desktop(pack) * 4), 1);
});

test('kaart: parsePath reads absolute starts and relative steps', () => {
  assert.deepEqual(parsePath('M10 20l5 0 0 5-5 0zM1 1l2 0 0 2z'), [
    [[10, 20], [15, 20], [15, 25], [10, 25]],
    [[1, 1], [3, 1], [3, 3]],
  ]);
  assert.deepEqual(parsePath('M.5-1l-.5 1.5 1 0z'), [[[0.5, -1], [0, 0.5], [1, 0.5]]]);
});

test('kaart: rounds per tier cover every region (t1 biggest first, t2), then the whole puzzle without lines and every point (t3)', () => {
  assert.deepEqual(chunkSizes(12), [6, 6]);
  assert.deepEqual(chunkSizes(7), [7]);
  assert.deepEqual(chunkSizes(41), [7, 7, 7, 7, 7, 6]);
  assert.deepEqual(chunkSizes(50), [8, 7, 7, 7, 7, 7, 7]);
  for (const pack of Object.values(packs)) {
    const all = pack.regions.map((g) => g.id).sort();
    const t1 = roundsOf(pack, 't1');
    assert.ok(t1.every((r) => r.kind === 'puzzle' && r.lines && r.items.length <= CHUNK));
    assert.deepEqual(t1.flatMap((r) => r.items).sort(), all);
    const area = (id) => pack.regions.find((g) => g.id === id).a;
    for (let k = 1; k < t1.length; k++) assert.ok(area(t1[k - 1].items[0]) >= area(t1[k].items[0]), `${pack.id}: t1 biggest first`);
    const t2 = roundsOf(pack, 't2');
    assert.ok(t2.every((r) => r.kind === 'where' && r.items.length <= CHUNK));
    assert.deepEqual(t2.flatMap((r) => r.items).sort(), all);
    const t3 = roundsOf(pack, 't3');
    assert.equal(t3[0].kind, 'puzzle');
    assert.equal(t3[0].lines, false);
    assert.deepEqual([...t3[0].items].sort(), all);
    assert.ok(t3.slice(1).every((r) => r.kind === 'point' && r.items.length <= CHUNK));
    assert.deepEqual(t3.slice(1).flatMap((r) => r.items).sort(), pack.points.list.map((p) => p.id).sort());
    for (const r of [...t1, ...t2, ...t3]) assert.ok(KINDS.includes(r.kind));
  }
});

test('kaart: a round is its items in a seeded order, the same every time; the first t1 piece is the biggest', () => {
  for (const pack of Object.values(packs)) {
    for (const tier of TIER_IDS) {
      roundsOf(pack, tier).forEach((rd, k) => {
        const a = makeRound(pack, tier, k + 1);
        assert.deepEqual(a, makeRound(pack, tier, k + 1));
        assert.equal(a.kind, rd.kind);
        assert.deepEqual([...a.items].sort(), [...rd.items].sort());
        if (tier === 't1' || tier === 't0') assert.equal(a.items[0], rd.items[0]);
        for (let seed = 1; seed <= 20; seed++) assert.deepEqual([...makeRound(pack, tier, k + 1, seed).items].sort(), [...rd.items].sort());
      });
      assert.equal(makeRound(pack, tier, roundsOf(pack, tier).length + 1), null);
    }
  }
});

test('kaart: the next round walks through every round of every tier, and round ids round-trip', () => {
  for (const pack of Object.values(packs)) {
    let at = { tier: TIER_IDS.find((tier) => roundsOf(pack, tier).length), r: 1 };
    let n = 0;
    while (at) {
      n++;
      assert.deepEqual(parseRoundId(roundId(pack.id, at.tier, at.r)), { pack: pack.id, ...at });
      at = nextRound(pack, at.tier, at.r);
    }
    assert.equal(n, TIER_IDS.reduce((s, tier) => s + roundsOf(pack, tier).length, 0));
  }
  assert.equal(parseRoundId('nl-t4-1'), null);
  assert.equal(parseRoundId('../x'), null);
  for (const tier of TIER_IDS) assert.match(TIERS[tier].age, /^\d+-\d+$/);
});

test('kaart: stars count mistakes only', () => {
  assert.equal(starsFor(0), 3);
  assert.equal(starsFor(1), 2);
  assert.equal(starsFor(2), 2);
  assert.equal(starsFor(3), 1);
  assert.equal(starsFor(40), 1);
});

test('kaart: a capital with the name of its region is asked as "(stad)"', () => {
  const utrecht = packs.nl.points.list.find((p) => p.nl === 'Utrecht');
  assert.ok(sameNameAsRegion(packs.nl, utrecht, 'nl'));
  assert.ok(!sameNameAsRegion(packs.nl, packs.nl.points.list.find((p) => p.nl === 'Zwolle'), 'nl'));
  assert.ok(sameNameAsRegion(packs.europe, packs.europe.points.list.find((p) => p.en === 'Luxembourg'), 'en'));
});

test('kaart: free are the whole Continents pack and tier 1 of every pack; the purchase opens the rest', () => {
  for (const pack of PACK_IDS) {
    for (const tier of TIER_IDS) {
      const free = pack === 'continents' || tier === 't1' || tier === 't0';
      assert.equal(meta.isLocked({ pack, tier }, false), !free, `${pack} ${tier}`);
      assert.equal(meta.isLocked({ pack, tier }, true), false);
    }
  }
  assert.equal(meta.group, 'learning');
});

test('kaart: the own country follows the device language exactly (nl-NL or nl, en-US, en-GB), and nobody else gets one', () => {
  assert.equal(defaultCountry('nl-NL'), 'nl');
  assert.equal(defaultCountry('nl'), 'nl');
  assert.equal(defaultCountry('en-US'), 'us');
  assert.equal(defaultCountry('en_US'), 'us');
  assert.equal(defaultCountry('en-GB'), 'uk');
  for (const tag of ['nl-BE', 'nl-SR', 'en', 'en-AU', 'en-IE', 'fr', 'fa-IR', '', undefined, null]) assert.equal(defaultCountry(tag), null, String(tag));
  assert.equal(defaultCountry('de-DE', () => false), null, 'de-DE without kaart-de (a kill)');
  assert.deepEqual(menuPacks('nl'), ['continents', 'europe', 'nl']);
  assert.deepEqual(menuPacks(null), ['continents', 'europe']);
  assert.deepEqual(menuPacks('xx'), ['continents', 'europe']);
  // the Netherlands for every child playing in Dutch (flag kaart-nl), once, after the own country
  assert.deepEqual(menuPacks(null, ['nl']), ['continents', 'europe', 'nl']);
  assert.deepEqual(menuPacks('us', ['nl']), ['continents', 'europe', 'us', 'nl']);
  assert.deepEqual(menuPacks('nl', ['nl']), ['continents', 'europe', 'nl']);
});

test('kaart: Germany (flag kaart-de) only while its flag is on, by an exact tag (de-DE or de), never Austria or Switzerland', () => {
  assert.ok(RELEASE['kaart-de'] === true || RELEASE['kaart-de'] === false, "live since Mark's \"alles mag live\" (15 Dec 2026), or false after a kill");
  const on = () => true;
  const off = () => false;
  // with its flag off (as a kill leaves it) nothing of it: no own country, no menu, not in Ander land…
  for (const tag of ['de-DE', 'de', 'de-de']) assert.equal(defaultCountry(tag, off), null, tag);
  assert.equal(packOn('de', off), false);
  assert.ok(!countryIds(off).includes('de'));
  assert.deepEqual(menuPacks('de', [], off), ['continents', 'europe']);
  // with it on
  assert.equal(defaultCountry('de-DE', on), 'de');
  assert.equal(defaultCountry('de_DE', on), 'de');
  assert.equal(defaultCountry('de', on), 'de');
  for (const tag of ['de-AT', 'de-CH', 'de-LU', 'de-LI', 'de-BE', 'nl-NL']) assert.notEqual(defaultCountry(tag, on), 'de', tag);
  assert.deepEqual(countryIds(on), ['nl', 'us', 'uk', 'de']);
  assert.deepEqual(menuPacks('de', [], on), ['continents', 'europe', 'de']);
  assert.deepEqual(menuPacks('de', ['nl'], on), ['continents', 'europe', 'de', 'nl']);
  // the other packs need no flag
  for (const id of ['continents', 'europe', 'nl', 'us', 'uk']) assert.equal(packOn(id, off), true, id);
  // the map: the sixteen Länder with their names as Germany, the Netherlands and English write them, and their capitals
  const de = packs.de;
  assert.equal(de.regions.length, 16);
  assert.deepEqual(de.regions.map((g) => g.nl).sort(), ['Baden-Württemberg', 'Beieren', 'Berlijn', 'Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Voor-Pommeren',
    'Nedersaksen', 'Noordrijn-Westfalen', 'Rijnland-Palts', 'Saarland', 'Saksen', 'Saksen-Anhalt', 'Sleeswijk-Holstein', 'Thüringen']);
  assert.deepEqual(de.regions.map((g) => nameIn(g, 'de')).sort(), ['Baden-Württemberg', 'Bayern', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern',
    'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Saarland', 'Sachsen', 'Sachsen-Anhalt', 'Schleswig-Holstein', 'Thüringen']);
  assert.equal(de.regions.find((g) => g.id === 'BY').en, 'Bavaria');
  assert.equal(de.points.list.length, 16, 'a capital per Land');
  const cap = Object.fromEntries(de.points.list.map((p) => [p.region, nameIn(p, 'de')]));
  assert.deepEqual(cap, { SH: 'Kiel', HH: 'Hamburg', MV: 'Schwerin', HB: 'Bremen', NI: 'Hannover', BE: 'Berlin', BB: 'Potsdam', ST: 'Magdeburg', NW: 'Düsseldorf',
    HE: 'Wiesbaden', TH: 'Erfurt', SN: 'Dresden', RP: 'Mainz', SL: 'Saarbrücken', BW: 'Stuttgart', BY: 'München' });
  assert.equal(de.points.list.find((p) => p.region === 'BY').nl, 'München');
  // a small fact per Land, in every language, naming it, short enough for a small phone sideways
  const s = allStrings();
  for (const g of de.regions) {
    for (const lang of ['nl', 'en', 'de']) {
      const f = s[lang][`kaart.fact.de.${g.id}`];
      assert.ok(f && f.length > 30 && f.length <= 100, `${lang} ${g.id}: short enough for a small phone sideways`);
      assert.ok(f.includes(nameIn(g, lang)), `${lang} ${g.id} names its Land`);
    }
    for (const lang of ['nl', 'en', 'de']) assert.ok(s[lang]['kaart.pack.de'] && /Duitsland|Germany|Deutschland/.test(s[lang]['kaart.countryTextDe']), lang);
  }
  // the numbers as the sources say them (docs/games/kaart.md)
  assert.match(s.de['kaart.fact.de.ST'], /1141 Metern/);
  assert.match(s.de['kaart.fact.de.NW'], /157 Meter/);
  // no pictures, so no 3-5 tier: t1 to t3 like the other countries
  assert.deepEqual(roundsOf(de, 't0'), []);
});

test('kaart: the Netherlands for 3-5 (flag kaart-nl): three big provinces a round with a picture each, all twelve over the rounds', () => {
  assert.ok(RELEASE['kaart-nl'] === true || RELEASE['kaart-nl'] === false, 'live since Mark\'s "Kermis en kaart ook live" (8 Dec 2026); false only after a kill');
  assert.deepEqual(PICTURE_PACKS, ['nl']);
  assert.equal(TIERS.t0.age, '3-5');
  const nl = packs.nl;
  const t0 = roundsOf(nl, 't0');
  assert.equal(nl.regions.length, 12, 'twelve provinces');
  assert.ok(t0.length === 4 && t0.every((r) => r.kind === 'puzzle' && r.lines && r.pics && r.items.length === PIC_CHUNK));
  assert.deepEqual(t0.flatMap((r) => r.items).sort(), nl.regions.map((g) => g.id).sort(), 'every province once');
  const area = (id) => nl.regions.find((g) => g.id === id).a;
  assert.ok(t0[0].items.every((id) => t0[3].items.every((jd) => area(id) > area(jd))), 'the biggest first, the smallest last');
  for (const pack of Object.values(packs)) if (pack.id !== 'nl') assert.deepEqual(roundsOf(pack, 't0'), [], `${pack.id}: no pictures, no 3-5`);
  assert.equal(makeRound(nl, 't0', 1).pics, true);
  assert.deepEqual(parseRoundId('nl-t0-2'), { pack: 'nl', tier: 't0', r: 2 });
  assert.deepEqual(nextRound(nl, 't0', 4), { tier: 't1', r: 1 });
  // a picture for every province, clean, and nothing for a region that has none
  assert.deepEqual(Object.keys(PROVINCE_ICONS).sort(), nl.regions.map((g) => g.id).sort());
  for (const id of Object.keys(PROVINCE_ICONS)) {
    assert.ok(hasIcon(id));
    for (const svg of [iconSvg(id), iconInner(id)]) assert.doesNotMatch(svg, /\sid=|url\(|style=|<text|<use|<image|href=|<script|on[a-z]+=/i, id);
  }
  assert.equal(hasIcon('EU'), false);
});

test('kaart: a small fact for every province, in both languages, with a little pride', () => {
  const s = allStrings();
  for (const g of packs.nl.regions) {
    for (const lang of ['nl', 'en', 'de']) {
      const f = s[lang][`kaart.fact.nl.${g.id}`];
      assert.ok(f && f.length > 30 && f.length <= 100, `${lang} ${g.id}: short enough for a small phone sideways`);
      assert.ok(f.includes(nameIn(g, lang)), `${lang} ${g.id} names its province`);
    }
  }
  // the facts that carry a number say it as the sources do (docs/games/kaart.md)
  assert.match(s.nl['kaart.fact.nl.UT'], /112 meter/);
  assert.match(s.nl['kaart.fact.nl.LI'], /322 meter/);
  assert.match(s.nl['kaart.fact.nl.ZH'], /19 oude molens/);
  assert.match(s.nl['kaart.fact.nl.DR'], /5000 jaar/);
  for (const lang of ['nl', 'en', 'de']) for (const k of ['kaart.tier.t0', 'kaart.lead.puzzlePics', 'kaart.how.pics']) assert.ok(s[lang][k], `${lang} ${k}`);
});

test('kaart: the drawings are plain SVG without ids', () => {
  for (const svg of [tileSvg(), howSvg()]) {
    assert.match(svg, /^<svg/);
    assert.doesNotMatch(svg, /\sid=|url\(#|<script|href=/);
  }
});

test('kaart: German names (names-de.js) are keyed by an English name that exists in a pack', () => {
  const all = new Set(Object.values(packs).flatMap((p) => [...p.regions, ...(p.points?.list || [])].map((x) => x.en)));
  for (const en of Object.keys(DE_NAMES)) assert.ok(all.has(en), `${en} is in no pack`);
  assert.equal(nameIn({ nl: 'Oostenrijk', en: 'Austria' }, 'de'), 'Österreich');
  assert.equal(nameIn({ nl: 'Parijs', en: 'Paris' }, 'de'), 'Paris');
});

test('kaart: Czech, Swedish and Turkish names (names-cs/sv/tr.js), by an English name that exists in a pack', async () => {
  const { CS_NAMES, CS_POINT_NAMES } = await import('../web/games/kaart/names-cs.js');
  const { SV_NAMES } = await import('../web/games/kaart/names-sv.js');
  const { TR_NAMES } = await import('../web/games/kaart/names-tr.js');
  const { UK_NAMES } = await import('../web/games/kaart/names-uk.js');
  const all = new Set(Object.values(packs).flatMap((p) => [...p.regions, ...(p.points?.list || [])].map((x) => x.en)));
  for (const table of [CS_NAMES, CS_POINT_NAMES, SV_NAMES, TR_NAMES, UK_NAMES]) for (const en of Object.keys(table)) assert.ok(all.has(en), `${en} is in no pack`);
  const x = (en) => ({ nl: 'nl', en });
  assert.equal(nameIn(x('Netherlands'), 'cs'), 'Nizozemsko');
  assert.equal(nameIn(x('Netherlands'), 'sv'), 'Nederländerna');
  assert.equal(nameIn(x('Netherlands'), 'tr'), 'Hollanda');
  // Ukrainian (docs/reference/i18n-uk.md): every name in Cyrillic, none left in Latin letters
  assert.equal(nameIn(x('Netherlands'), 'uk'), 'Нідерланди');
  assert.equal(nameIn(x('Kyiv'), 'uk'), 'Київ');
  assert.equal(nameIn(x('North Brabant'), 'uk'), 'Північний Брабант');
  for (const pack of Object.values(packs)) for (const g of [...pack.regions, ...(pack.points?.list || [])]) assert.match(nameIn(g, 'uk'), /^[А-ЯІЇЄҐа-яіїєґ’ -]+$/u, `${pack.id} ${g.en}: ${nameIn(g, 'uk')}`);
  assert.equal(nameIn(x('Bavaria'), 'cs'), 'Bavorsko');
  assert.equal(nameIn(x('London'), 'tr'), 'Londra');
  assert.equal(nameIn(x('Groningen'), 'tr'), 'Groningen');
  assert.equal(nameIn(x('Oslo'), 'sv'), 'Oslo');
  // Czech: the country Lucembursko, its capital (a point, it has `at`) Lucemburk; the other languages unchanged
  const lux = packs.europe.points.list.find((p) => p.en === 'Luxembourg');
  assert.equal(nameIn(lux, 'cs'), 'Lucemburk');
  assert.equal(nameIn(packs.europe.regions.find((g) => g.en === 'Luxembourg'), 'cs'), 'Lucembursko');
  for (const [l, name] of [['nl', 'Luxemburg'], ['en', 'Luxembourg'], ['de', 'Luxemburg'], ['sv', 'Luxemburg'], ['tr', 'Lüksemburg']]) assert.equal(nameIn(lux, l), name, l);
  // every region of every pack has its own name in these languages too
  for (const l of ['cs', 'sv', 'tr', 'uk']) {
    for (const pack of Object.values(packs)) {
      const names = pack.regions.map((g) => nameIn(g, l));
      assert.equal(new Set(names).size, names.length, `${pack.id}: a ${l} name twice`);
    }
  }
  // a Czech, Swedish or Turkish device gets no country pushed on it: the menu starts on the world
  for (const tag of ['cs', 'cs-CZ', 'sv', 'sv-SE', 'sv-FI', 'tr', 'tr-TR', 'uk', 'uk-UA']) assert.equal(defaultCountry(tag, () => true), null, tag);
});
