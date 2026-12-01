// Afval sorteren (web/games/afval/): the sorting data is valid (every thing in a known bin, a tier,
// a picture, a name and a why in both languages; the Dutch facts pinned to Milieu Centraal's
// guidance), the rounds (200 seeds per tier: the tier's bins and things only, every bin there, no
// thing twice, the older tiers mostly new things), a choice (right, not right counted once per
// thing, the help after two), the stars, the free part and what is saved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BINS, BIN_IDS, ITEMS, ITEM_IDS, itemById, TIERS, TIER_IDS } from '../web/games/afval/items.js';
import { ROUNDS_PER_TIER, ROUND_LEN, MAX_TRIES, itemsFor, makeRound, fixedRound, judge, starsFor, startThing, tryBin } from '../web/games/afval/rules.js';
import { ITEM_ART, itemSvg, binSvg, howSvg, tileSvg, flowerSvg, FLOWER_STAGES, FLOWER_MOODS } from '../web/games/afval/art.js';
import { meta } from '../web/games/afval/meta.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/afval/strings.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('every thing: a known bin, a tier, a picture, a name and a why in both languages', () => {
  const s = allStrings();
  assert.equal(new Set(ITEM_IDS).size, ITEM_IDS.length, 'no thing twice');
  assert.deepEqual(BIN_IDS, ['gft', 'papier', 'pmd', 'glas', 'rest', 'winkel']);
  for (const it of ITEMS) {
    assert.ok(BIN_IDS.includes(it.bin), `${it.id}: bin ${it.bin}`);
    assert.ok([1, 2, 3].includes(it.tier), `${it.id}: tier ${it.tier}`);
    assert.ok(ITEM_ART[it.id], `${it.id} has a picture`);
    assert.ok(!/\sid=|url\(#|style=|<text/.test(itemSvg(it.id)), `${it.id}: no id, url(#), style or text`);
    for (const l of ['nl', 'en']) {
      assert.ok(s[l][`afval.item.${it.id}`], `${it.id}: a name in ${l}`);
      assert.ok(s[l][`afval.why.${it.id}`], `${it.id}: a why in ${l}`);
    }
  }
  for (const bin of BIN_IDS) {
    assert.ok(/^#[0-9a-f]{6}$/.test(BINS[bin].colour));
    for (const l of ['nl', 'en']) assert.ok(s[l][`afval.bin.${bin}`] && s[l][`afval.not.${bin}`], `${bin} in ${l}`);
    assert.ok(!/\sid=|url\(#|style=|<text/.test(binSvg(bin)));
  }
  assert.ok(!/\sid=|url\(#|style=|<text/.test(howSvg() + tileSvg()));
});

test('the Dutch sorting facts (Milieu Centraal, national guidance, 1 Dec 2026)', () => {
  const bin = (id) => itemById(id).bin;
  // gft: peels, food scraps, garden waste, tea bags, egg shells, bread
  for (const id of ['banaan', 'klokhuis', 'bladeren', 'bloemen', 'eierschalen', 'schillen', 'theezakje', 'korst']) assert.equal(bin(id), 'gft', id);
  // paper and cardboard, a CLEAN pizza box, an envelope with a window
  for (const id of ['krant', 'doos', 'tekening', 'eierdoos', 'wcrol', 'pizzadoos', 'envelop']) assert.equal(bin(id), 'papier', id);
  // pmd: plastic and metal packaging, drink cartons (never with the paper), crisp bags
  for (const id of ['shampoo', 'yoghurt', 'melkpak', 'blik', 'chips', 'bakje']) assert.equal(bin(id), 'pmd', id);
  // the bottle bank: jars and bottles only
  for (const id of ['jampot', 'fles', 'potje']) assert.equal(bin(id), 'glas', id);
  // the rest: nappies, gum, a drinking glass (not for the bottle bank), styrofoam, citrus nets
  for (const id of ['luier', 'kauwgom', 'drinkglas', 'piepschuim', 'stofzak', 'netje']) assert.equal(bin(id), 'rest', id);
  // batteries and anything with a plug or a battery: back to the shop
  for (const id of ['batterij', 'zaklamp', 'telefoon']) assert.equal(bin(id), 'winkel', id);
  // things whose bin depends on the town or on how dirty they are stay out
  for (const id of ['plastictas', 'tissue', 'vettepizzadoos', 'statiegeldfles', 'blikje', 'kleding']) assert.equal(itemById(id), null, `${id} stays out`);
  assert.equal(ITEMS.length, 33);
});

test('the tiers: bins by age, the youngest only plain things into three bins', () => {
  assert.deepEqual([...TIERS.t1.bins], ['gft', 'papier', 'glas']);
  assert.deepEqual([...TIERS.t2.bins], ['gft', 'papier', 'pmd', 'glas', 'rest']);
  assert.deepEqual([...TIERS.t3.bins], [...BIN_IDS]);
  for (const tier of TIER_IDS) {
    const list = itemsFor(tier);
    for (const it of list) assert.ok(TIERS[tier].bins.includes(it.bin) && it.tier <= TIERS[tier].n);
    for (const b of TIERS[tier].bins) assert.ok(list.filter((it) => it.bin === b).length >= 2, `${tier}: at least two things for ${b}`);
  }
  assert.ok(itemsFor('t1').every((it) => it.tier === 1));
  assert.throws(() => makeRound({ tier: 't9', seed: 1 }));
});

for (const tier of TIER_IDS) {
  test(`${tier}: 200 rounds: the tier's bins and things, every bin there, no thing twice, mostly new things for the older ones`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = makeRound({ tier, seed });
      assert.equal(r.items.length, ROUND_LEN);
      assert.equal(new Set(r.items).size, ROUND_LEN, `${tier} seed ${seed}: a thing twice`);
      const its = r.items.map(itemById);
      for (const it of its) assert.ok(TIERS[tier].bins.includes(it.bin) && it.tier <= TIERS[tier].n, `${tier} seed ${seed}: ${it.id}`);
      for (const b of TIERS[tier].bins) assert.ok(its.some((it) => it.bin === b), `${tier} seed ${seed}: no thing for ${b}`);
      if (TIERS[tier].n > 1) assert.ok(its.filter((it) => it.tier === TIERS[tier].n).length >= ROUND_LEN / 2, `${tier} seed ${seed}: too few new things`);
      assert.deepEqual(makeRound({ tier, seed }), r, 'the same seed, the same round');
    }
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) assert.ok(fixedRound(`${tier}-${n}`));
    // the menu's rounds together show every thing new at the tier
    const seen = new Set();
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) for (const id of fixedRound(`${tier}-${n}`).items) seen.add(id);
    const fresh = itemsFor(tier).filter((it) => it.tier === TIERS[tier].n);
    for (const it of fresh) assert.ok(seen.has(it.id), `${tier}: the menu's rounds never show ${it.id}`);
  });
}

test('a choice: right says why; not right says which bin, is counted once per thing, and after two the right bin glows', () => {
  assert.deepEqual(judge('banaan', 'gft'), { right: true, why: 'afval.why.banaan' });
  assert.deepEqual(judge('banaan', 'papier'), { right: false, why: 'afval.not.papier' });
  assert.deepEqual(judge('nope', 'gft'), { right: false, why: null });
  let st = startThing();
  let r = tryBin(st, 'melkpak', 'papier');
  assert.equal(r.right, false);
  assert.equal(r.counted, true, 'the first miss counts');
  st = r.st;
  assert.equal(st.help, false);
  r = tryBin(st, 'melkpak', 'papier');
  assert.equal(r.again, true, 'the same bin again counts nothing');
  assert.equal(r.counted, false);
  r = tryBin(st, 'melkpak', 'rest');
  assert.equal(r.counted, false, 'a second miss on the same thing counts nothing more');
  st = r.st;
  assert.equal(st.help, true);
  assert.equal(st.tried.length, MAX_TRIES);
  r = tryBin(st, 'melkpak', 'pmd');
  assert.equal(r.right, true);
  assert.equal(r.why, 'afval.why.melkpak');
});

test('Bloempje (Mark, 1 Dec 2026: "een blije bloem"): grows a stage per thing sorted, three moods, never sad; a clean drawing', () => {
  assert.ok(FLOWER_STAGES >= ROUND_LEN, 'a stage for every thing of a round');
  const stages = new Set();
  for (let k = 0; k <= FLOWER_STAGES; k++) stages.add(flowerSvg(k, 'happy'));
  assert.equal(stages.size, FLOWER_STAGES + 1, 'every stage looks different');
  assert.equal(flowerSvg(99, 'happy'), flowerSvg(FLOWER_STAGES, 'happy'), 'it stops growing at full bloom');
  assert.deepEqual([...FLOWER_MOODS], ['happy', 'puzzled', 'party']);
  const faces = new Set(FLOWER_MOODS.map((m) => flowerSvg(3, m)));
  assert.equal(faces.size, 3);
  for (const m of FLOWER_MOODS) {
    const s = flowerSvg(4, m);
    assert.ok(!/\sid=|url\(#|style=|<text|NaN/.test(s), m);
    assert.ok(s.includes('af-flower-head'));
  }
  assert.ok(flowerSvg(6, 'party').includes('af-sparkles'));
});

test('stars count mistakes only', () => {
  assert.equal(starsFor(0), 3);
  assert.equal(starsFor(1), 2);
  assert.equal(starsFor(2), 2);
  assert.equal(starsFor(3), 1);
  assert.equal(starsFor(6), 1);
});

test('free: ages 3-5; the rest in the full version; stars, the how-to cards and the last tier travel', () => {
  assert.equal(meta.group, 'learning');
  assert.ok(!meta.isLocked({ tier: 't1' }, false));
  assert.ok(meta.isLocked({ tier: 't2' }, false));
  assert.ok(meta.isLocked({ tier: 't3' }, false));
  for (const tier of TIER_IDS) assert.ok(!meta.isLocked({ tier }, true));
  const out = sanitizePayload({ games: { afval: { stars: { 't1-1': 3, 't2-4': 2 }, howSeen: { t1: true }, lastTier: 't2' } } });
  assert.deepEqual(out.games.afval, { stars: { 't1-1': 3, 't2-4': 2 }, howSeen: { t1: true }, lastTier: 't2' });
});
