// Afval sorteren (web/games/afval/): the sorting data is valid (every thing in a known bin, a tier,
// a picture, a name and a why in both languages; the Dutch facts pinned to Milieu Centraal's
// guidance), the rounds (200 seeds per tier: the tier's bins and things only, every bin there, no
// thing twice, the older tiers mostly new things), a choice (right, not right counted once per
// thing, the help after two), the stars, the free part and what is saved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BINS, BINS_DE, BIN_IDS, DE_BIN, DE_TEXT, ITEMS, ITEM_IDS, itemById, binOf, tierOf, TIERS, TIER_IDS } from '../web/games/afval/items.js';
import { ROUNDS_PER_TIER, ROUND_LEN, MAX_TRIES, isFresh, itemsFor, makeRound, fixedRound, judge, starsFor, startThing, tryBin } from '../web/games/afval/rules.js';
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
    for (const l of ['nl', 'en', 'de']) {
      assert.ok(s[l][`afval.item.${it.id}`], `${it.id}: a name in ${l}`);
      assert.ok(s[l][`afval.why.${it.id}`], `${it.id}: a why in ${l}`);
    }
  }
  for (const bin of BIN_IDS) {
    assert.ok(/^#[0-9a-f]{6}$/.test(BINS[bin].colour));
    for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`afval.bin.${bin}`] && s[l][`afval.not.${bin}`], `${bin} in ${l}`);
    assert.ok(!/\sid=|url\(#|style=|<text/.test(binSvg(bin)));
  }
  assert.ok(!/\sid=|url\(#|style=|<text/.test(howSvg() + tileSvg()));
});

test('the Dutch sorting facts (Milieu Centraal, national guidance, 1 Dec 2026)', () => {
  const bin = (id) => itemById(id).bin;
  // gft: peels, food scraps, garden waste, tea bags, egg shells, bread
  for (const id of ['banaan', 'klokhuis', 'bladeren', 'bloemen', 'eierschalen', 'schillen', 'theezakje', 'korst', 'sinaasappel', 'meloen', 'wortel', 'gras']) assert.equal(bin(id), 'gft', id);
  // paper and cardboard, a CLEAN pizza box, an envelope with a window
  for (const id of ['krant', 'doos', 'tekening', 'eierdoos', 'wcrol', 'pizzadoos', 'envelop', 'cornflakes', 'papierzak', 'tijdschrift']) assert.equal(bin(id), 'papier', id);
  // pmd: plastic and metal packaging, drink cartons (never with the paper), crisp bags
  for (const id of ['shampoo', 'yoghurt', 'melkpak', 'blik', 'chips', 'bakje']) assert.equal(bin(id), 'pmd', id);
  // the bottle bank: jars and bottles only
  for (const id of ['jampot', 'fles', 'potje', 'appelmoes', 'augurken', 'olie']) assert.equal(bin(id), 'glas', id);
  // the rest: nappies, gum, a drinking glass (not for the bottle bank), styrofoam, citrus nets
  for (const id of ['luier', 'kauwgom', 'drinkglas', 'piepschuim', 'stofzak', 'netje']) assert.equal(bin(id), 'rest', id);
  // batteries and anything with a plug or a battery: back to the shop
  for (const id of ['batterij', 'zaklamp', 'telefoon']) assert.equal(bin(id), 'winkel', id);
  // things whose bin depends on the town or on how dirty they are stay out
  for (const id of ['plastictas', 'tissue', 'vettepizzadoos', 'statiegeldfles', 'blikje', 'kleding']) assert.equal(itemById(id), null, `${id} stays out`);
  assert.equal(ITEMS.length, 43);
});

// The German rule set (#262, flag afval-de while the app speaks German): the Umweltbundesamt's poster "Wir trennen
// unseren Abfall" (version of 23 Mar 2026) and "Mülltrennung wirkt" (the dual systems' table for children, 31 Oct 2025).
test('the German sorting facts (Umweltbundesamt, 23 Mar 2026): every empty packaging but glass and paper in the Gelbe Tonne', () => {
  const de = (id) => binOf(itemById(id), true);
  // Biotonne: kitchen waste (fruit, vegetables, food scraps, tea bags, egg shells) and garden waste
  for (const id of ['banaan', 'klokhuis', 'bladeren', 'bloemen', 'eierschalen', 'schillen', 'theezakje', 'korst', 'sinaasappel', 'meloen', 'wortel', 'gras']) assert.equal(de(id), 'gft', id);
  // Altpapier: paper, cardboard, empty paper packaging; never drink cartons
  for (const id of ['krant', 'doos', 'tekening', 'eierdoos', 'wcrol', 'pizzadoos', 'envelop', 'cornflakes', 'papierzak', 'tijdschrift']) assert.equal(de(id), 'papier', id);
  // Gelbe Tonne: packaging of plastic, metal and composites, drink cartons; styrofoam packaging and a plastic fruit net too
  for (const id of ['shampoo', 'yoghurt', 'melkpak', 'blik', 'chips', 'bakje', 'piepschuim', 'netje']) assert.equal(de(id), 'pmd', id);
  // Altglas: empty glass packaging without a deposit; never a drinking glass
  for (const id of ['jampot', 'fles', 'potje', 'appelmoes', 'augurken', 'olie']) assert.equal(de(id), 'glas', id);
  for (const id of ['luier', 'kauwgom', 'drinkglas', 'stofzak']) assert.equal(de(id), 'rest', id);
  for (const id of ['batterij', 'zaklamp', 'telefoon']) assert.equal(de(id), 'winkel', id);
  assert.deepEqual(Object.keys(DE_BIN).sort(), ['netje', 'piepschuim'], 'only these differ from the Dutch way');
  // without the German rule set every thing keeps its Dutch bin
  for (const it of ITEMS) assert.equal(binOf(it), it.bin, it.id);
  // the German texts: every one in all three languages; the bins in Germany's colours with their signs
  const s = allStrings();
  for (const k of DE_TEXT) for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`afval.de.${k}`], `afval.de.${k} in ${l}`);
  for (const k of Object.keys(s.de).filter((x) => x.startsWith('afval.de.'))) assert.ok(DE_TEXT.includes(k.slice(9)), `${k} is in DE_TEXT`);
  assert.match(s.de['afval.de.why.piepschuim'], /Gelbe Tonne/);
  assert.match(s.de['afval.de.why.netje'], /Gelbe Tonne/);
  assert.deepEqual(Object.keys(BINS_DE), BIN_IDS);
  assert.notEqual(BINS_DE.pmd.colour, BINS.pmd.colour);
  for (const bin of BIN_IDS) {
    assert.ok(!/\sid=|url\(#|style=|<text/.test(binSvg(bin, true)));
    assert.ok(binSvg(bin, true).includes(BINS_DE[bin].colour), `${bin}: Germany's colour`);
  }
  assert.ok(!binSvg('pmd', true).includes('fill="#fff"'), 'no white sign on the yellow bin');
  // a German round: every bin of the tier, no thing twice; and with the rule set off the Dutch rounds as before
  for (const tier of TIER_IDS) {
    for (let seed = 1; seed <= 200; seed++) {
      const r = makeRound({ tier, seed, more: true, de: true });
      assert.equal(new Set(r.items).size, ROUND_LEN);
      assert.deepEqual([...new Set(r.items.map((id) => de(id)))].sort(), [...TIERS[tier].bins].sort(), `${tier} seed ${seed}`);
    }
  }
  // the menu's rounds together show every thing new at the tier, the German way too
  for (const tier of TIER_IDS) for (const more of [false, true]) {
    const seen = new Set();
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) for (const id of fixedRound(`${tier}-${n}`, more, true).items) seen.add(id);
    for (const it of itemsFor(tier, more, true).filter((x) => isFresh(x, tier, more))) assert.ok(seen.has(it.id), `${tier}${more ? ' meer' : ''}: the German menu rounds never show ${it.id}`);
  }
  assert.equal(judge('piepschuim', 'pmd', true).right, true);
  assert.equal(judge('piepschuim', 'rest', true).right, false);
  assert.equal(judge('piepschuim', 'rest').right, true);
  for (const [id, words] of Object.entries(BEFORE)) assert.equal(fixedRound(id).items.join(' '), words, `${id} unchanged without the German rules`);
});

// Mark's playtest, 5 Dec 2026: "Weinig variatie in de troep in 'ages 3-5'" (release flag afval-meer)
const OLD_T1 = ['banaan', 'klokhuis', 'bladeren', 'krant', 'doos', 'tekening', 'jampot', 'fles'];
const MORE = ['sinaasappel', 'meloen', 'wortel', 'gras', 'cornflakes', 'papierzak', 'tijdschrift', 'appelmoes', 'augurken', 'olie'];
const YOUNG = ['bloemen', 'schillen', 'wcrol', 'potje'];
const BEFORE = {
  't1-1': 'doos krant tekening banaan jampot fles',
  't1-2': 'bladeren banaan fles jampot tekening klokhuis',
  't1-3': 'doos bladeren tekening krant banaan fles',
  't1-4': 'krant tekening doos jampot klokhuis banaan',
  't1-5': 'bladeren jampot fles doos banaan klokhuis',
  't1-6': 'jampot krant fles bladeren tekening banaan',
  't2-1': 'potje luier yoghurt eierdoos banaan eierschalen',
  't2-2': 'schillen kauwgom melkpak wcrol potje fles',
  't2-3': 'bladeren bloemen potje blik kauwgom eierdoos',
  't2-4': 'potje tekening bloemen eierdoos kauwgom shampoo',
  't2-5': 'klokhuis eierschalen potje eierdoos luier yoghurt',
  't2-6': 'eierdoos bloemen potje shampoo doos kauwgom',
  't3-1': 'drinkglas batterij bakje korst pizzadoos jampot',
  't3-2': 'piepschuim potje zaklamp chips envelop theezakje',
  't3-3': 'telefoon stofzak fles theezakje chips pizzadoos',
  't3-4': 'netje fles chips theezakje pizzadoos batterij',
  't3-5': 'piepschuim telefoon korst pizzadoos bakje potje',
  't3-6': 'envelop potje bakje zaklamp netje korst',
};

test('afval-meer off: exactly the things and the menu rounds of before', () => {
  assert.deepEqual(itemsFor('t1').map((it) => it.id).sort(), [...OLD_T1].sort());
  for (const id of MORE) {
    assert.equal(tierOf(itemById(id), false), Infinity, `${id} never without the flag`);
    for (const tier of TIER_IDS) assert.ok(!itemsFor(tier).some((it) => it.id === id), `${tier}: ${id}`);
  }
  for (const id of YOUNG) assert.equal(tierOf(itemById(id), false), 2, id);
  // the menu's rounds exactly as they shipped before the flag (pinned from main, 5 Dec 2026)
  for (const [id, items] of Object.entries(BEFORE)) assert.equal(fixedRound(id).items.join(' '), items, id);
  assert.equal(itemsFor('t2').length, 20);
  assert.equal(itemsFor('t3').length, 33);
});

test('afval-meer on: 3-5 has nearly three times the things, each plainly for one of its three bins, and every round varies', () => {
  const list = itemsFor('t1', true);
  assert.equal(list.length, OLD_T1.length + MORE.length + YOUNG.length);
  assert.ok(list.length >= 2.5 * OLD_T1.length);
  for (const b of TIERS.t1.bins) assert.ok(list.filter((it) => it.bin === b).length >= 6, `at least six things for ${b}`);
  for (const id of [...MORE, ...YOUNG]) assert.equal(tierOf(itemById(id), true), 1, id);
  // 6-7 keeps its own new things (the young ones stay new there), so its rounds still vary
  assert.deepEqual(itemsFor('t2', true).filter((it) => isFresh(it, 't2', true)).map((it) => it.id), itemsFor('t2').filter((it) => isFresh(it, 't2')).map((it) => it.id));
  for (const id of ['eierschalen', 'eierdoos']) {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) if (makeRound({ tier: 't2', seed, more: true }).items.includes(id)) n++;
    assert.ok(n < 200, `6-7: ${id} in every round`);
  }
  // 200 seeds: a child sees most of the 3-5 things, never the same round over and over
  const seen = new Set();
  const rounds = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const r = makeRound({ tier: 't1', seed, more: true });
    for (const id of r.items) seen.add(id);
    rounds.add([...r.items].sort().join());
    assert.ok(r.items.every((id) => itemById(id).tier <= 2 && TIERS.t1.bins.includes(itemById(id).bin)));
  }
  assert.equal(seen.size, list.length, 'every 3-5 thing comes up');
  assert.ok(rounds.size >= 150, `${rounds.size} different rounds of 200`);
  // the six menu rounds together show 22 things: every one of them
  const menu = new Set();
  for (let n = 1; n <= ROUNDS_PER_TIER; n++) for (const id of fixedRound(`t1-${n}`, true).items) menu.add(id);
  assert.equal(menu.size, list.length);
  assert.notDeepEqual(fixedRound('t1-1', true), fixedRound('t1-1', false));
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

for (const tier of TIER_IDS) for (const more of [false, true]) {
  test(`${tier}${more ? ' (afval-meer)' : ''}: 200 rounds: the tier's bins and things, every bin there, no thing twice, mostly new things for the older ones`, () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = makeRound({ tier, seed, more });
      assert.equal(r.items.length, ROUND_LEN);
      assert.equal(new Set(r.items).size, ROUND_LEN, `${tier} seed ${seed}: a thing twice`);
      const its = r.items.map(itemById);
      for (const it of its) assert.ok(TIERS[tier].bins.includes(it.bin) && tierOf(it, more) <= TIERS[tier].n, `${tier} seed ${seed}: ${it.id}`);
      for (const b of TIERS[tier].bins) assert.ok(its.some((it) => it.bin === b), `${tier} seed ${seed}: no thing for ${b}`);
      if (TIERS[tier].n > 1) assert.ok(its.filter((it) => isFresh(it, tier, more)).length >= ROUND_LEN / 2, `${tier} seed ${seed}: too few new things`);
      assert.deepEqual(makeRound({ tier, seed, more }), r, 'the same seed, the same round');
    }
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) assert.ok(fixedRound(`${tier}-${n}`, more));
    // the menu's rounds together show every thing new at the tier
    const seen = new Set();
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) for (const id of fixedRound(`${tier}-${n}`, more).items) seen.add(id);
    const fresh = itemsFor(tier, more).filter((it) => isFresh(it, tier, more));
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
