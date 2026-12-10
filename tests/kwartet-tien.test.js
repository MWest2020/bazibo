// Kwartet with ten sets (release flag kwartet-tien; Mark's chat of 10 Dec 2026: "kwartet mag 10 set
// hebben voor alle leeftijden"): farm and sea as the 9th and 10th set, a game of 10 sets in the full
// version next to 4, 6 and 8, picked from all ten, two players 8 cards each with 10 sets, no age on the
// set choices. Off: exactly the eight sets and the 4, 6 and 8 of before; a saved 10 opens as 8. The free
// part is 4 sets and up to 3 players either way. The tests pass the flag themselves, so they hold
// whatever release.js says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PER_SET, newGame, ask, draw, canDraw, handSize, usesPile, cardsOf, setOf, shuffle, mulberry32 } from '../web/games/kwartet/rules.js';
import { emptyMemory, observe, drew, laidDown, choose } from '../web/games/kwartet/ai.js';
import { SETS, SET_IDS, BASE_SET_IDS, setIds, setById, pictureSvg } from '../web/games/kwartet/art.js';
import { pickSets, setCounts, savedSets, SET_COUNTS, SET_COUNTS_TIEN, TIEN, winKey } from '../web/games/kwartet/kwartet.js';
import { meta } from '../web/games/kwartet/meta.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import '../web/games/kwartet/strings.js';
import { RELEASE, released } from '../web/js/release.js';

test('the flag is a kill-switch line (true, false or test), off for players while it is test', () => {
  assert.equal(TIEN, 'kwartet-tien');
  assert.ok([true, false, 'test'].includes(RELEASE[TIEN]));
  if (RELEASE[TIEN] !== true) assert.equal(released(TIEN), false);
});

test('ten sets: the eight of before first and unchanged, then farm and sea, each picture drawn once', () => {
  assert.deepEqual(BASE_SET_IDS, ['fruit', 'pets', 'vehicles', 'garden', 'puppies', 'zoo', 'weather', 'toys']);
  assert.deepEqual(SET_IDS, [...BASE_SET_IDS, 'farm', 'sea']);
  assert.deepEqual(setIds(false), BASE_SET_IDS);
  assert.deepEqual(setIds(true), SET_IDS);
  assert.deepEqual(setById('farm').cards, ['cow', 'sheep', 'pig', 'chick']);
  assert.deepEqual(setById('sea').cards, ['crab', 'starfish', 'shell', 'octopus']);
  assert.deepEqual(SETS.filter((s) => s.tien).map((s) => s.id), ['farm', 'sea']);
  assert.ok(SETS.filter((s) => s.tien).every((s) => !s.free), 'the new sets are not in the free game');
  const pics = new Set();
  for (const s of SETS) {
    for (const c of s.cards) {
      assert.ok(!pics.has(c), `${c} twice`);
      pics.add(c);
      const svg = pictureSvg(c);
      assert.match(svg, /^<svg class="[^"]*\bkpic\b[^"]*" viewBox="[^"]+" aria-hidden="true">[\s\S]*<\/svg>$/, `${c}: ${svg.slice(0, 80)}`);
      // the CSP: no style attributes, ids or url(#) in a card
      assert.doesNotMatch(svg, /style=|\bid=|url\(#/, c);
    }
  }
  assert.equal(pics.size, 40);
});

/** A colour as seen with a colour-blindness (Machado 2009, severity 1), in CIE Lab. */
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const CVD = {
  none: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
function lab(hex, m) {
  const l = rgb(hex).map(lin);
  const [R, G, B] = m.map((r) => Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2])));
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const contrast = (hex) => {
  const [r, g, b] = rgb(hex).map(lin);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

test('farm and sea have their own colour: 3:1 on white, and with any colour-blindness further from every other set than the closest two of the eight (or a ΔE of 25)', () => {
  const base = SETS.filter((s) => !s.tien);
  const fresh = SETS.filter((s) => s.tien);
  assert.equal(new Set(SETS.map((s) => s.color)).size, SETS.length);
  for (const [kind, m] of Object.entries(CVD)) {
    const d = (a, b) => Math.hypot(...lab(a, m).map((v, i) => v - lab(b, m)[i]));
    let baseMin = Infinity;
    for (const a of base) for (const b of base) if (a !== b) baseMin = Math.min(baseMin, d(a.color, b.color));
    for (const a of fresh) {
      for (const b of SETS) if (a !== b) assert.ok(d(a.color, b.color) > Math.min(baseMin, 25), `${kind}: ${a.id} ${a.color} next to ${b.id} ${b.color}: ${d(a.color, b.color).toFixed(1)} <= ${baseMin.toFixed(1)}`);
    }
  }
  for (const s of fresh) assert.ok(contrast(s.color) >= 3, `${s.id} ${contrast(s.color).toFixed(2)}:1 on white`);
});

test('every new set and card has its name and its "the" form in Dutch, English and German', () => {
  const tables = allStrings();
  for (const lang of LANGS) {
    for (const s of SETS.filter((x) => x.tien)) {
      assert.ok(tables[lang][`kwartet.set.${s.id}`], `${lang} kwartet.set.${s.id}`);
      for (const c of s.cards) {
        assert.ok(tables[lang][`kwartet.card.${c}`], `${lang} kwartet.card.${c}`);
        assert.ok(tables[lang][`kwartet.the.${c}`], `${lang} kwartet.the.${c}`);
      }
    }
    for (const k of ['kwartet.setsCards', 'kwartet.lockedSetsTien']) assert.ok(tables[lang][k], `${lang} ${k}`);
    assert.match(tables[lang]['kwartet.lockedSetsTien'], /10/);
    assert.doesNotMatch(tables[lang]['kwartet.setsCards'], /age|jaar|Jahr/, 'no age on the set choices with the flag on');
  }
  assert.equal(tables.de['kwartet.the.starfish'], 'den Seestern');
  assert.equal(tables.nl['kwartet.the.sheep'], 'het schaap');
});

test('the menu: 4, 6 and 8 with the flag off, and 10 too with it on; a saved 10 with the flag off opens as 8', () => {
  assert.deepEqual(SET_COUNTS, [4, 6, 8]);
  assert.deepEqual(setCounts(false), [4, 6, 8]);
  assert.deepEqual(setCounts(true), [4, 6, 8, 10]);
  assert.deepEqual(SET_COUNTS_TIEN, [4, 6, 8, 10]);
  for (const n of [4, 6, 8]) {
    assert.equal(savedSets(n, false), n);
    assert.equal(savedSets(n, true), n);
  }
  assert.equal(savedSets(10, true), 10);
  assert.equal(savedSets(10, false), 8, 'a saved 10 (the flag killed, or a save from the acceptance site) opens as 8');
  // anything else opens as the default, as before
  for (const odd of [undefined, null, 0, 5, 7, 12, '10', 'x']) {
    assert.equal(savedSets(odd, false), 4, String(odd));
    assert.equal(savedSets(odd, true), 4, String(odd));
  }
  assert.equal(winKey(10), 'won-10', 'wins with 10 sets have their own counter beside won-4, won-6 and won-8');
});

test('the free/full boundary is unchanged: 10 sets is the full version, the free game the same four', () => {
  assert.equal(meta.freeSets, 4);
  assert.equal(meta.freePlayers, 3);
  assert.equal(meta.isLocked({ sets: 10, players: ['kid', 'cpu'] }, false), true);
  assert.equal(meta.isLocked({ sets: 10, players: ['kid', 'cpu', 'cpu', 'cpu'] }, true), false);
  assert.equal(meta.isLocked({ sets: 4, players: ['kid', 'cpu', 'cpu'] }, false), false);
  for (const tien of [false, true]) assert.deepEqual(pickSets(4, false, mulberry32(3), tien), ['fruit', 'pets', 'vehicles', 'garden']);
});

/** pickSets as it was before kwartet-tien, to check that the flag off changes nothing. */
function pickSetsBefore(n, owned, rand) {
  const eight = ['fruit', 'pets', 'vehicles', 'garden', 'puppies', 'zoo', 'weather', 'toys'];
  if (!owned) return ['fruit', 'pets', 'vehicles', 'garden'].slice(0, n);
  const picked = new Set(shuffle(eight, rand).slice(0, n));
  return eight.filter((id) => picked.has(id));
}

test('flag off: the sets of a game are exactly those of before, for every seed', () => {
  for (const n of [4, 6, 8]) {
    for (let seed = 1; seed <= 200; seed++) {
      for (const owned of [false, true]) assert.deepEqual(pickSets(n, owned, mulberry32(seed)), pickSetsBefore(n, owned, mulberry32(seed)), `${n} sets, seed ${seed}`);
      assert.deepEqual(pickSets(n, true, mulberry32(seed), false), pickSetsBefore(n, true, mulberry32(seed)));
    }
  }
  // and the two-player hands of before
  assert.deepEqual([4, 6, 8].map(handSize), [5, 6, 7]);
});

test('flag on: 6 and 8 sets are picked from all ten, 10 sets are all ten', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    for (const n of [6, 8]) {
      const s = pickSets(n, true, mulberry32(seed), true);
      assert.equal(new Set(s).size, n);
      assert.deepEqual(s, SET_IDS.filter((id) => s.includes(id)), 'in the menu order');
      s.forEach((id) => seen.add(id));
    }
    assert.deepEqual(pickSets(10, true, mulberry32(seed), true), SET_IDS);
  }
  assert.ok(seen.has('farm') && seen.has('sea'));
  assert.equal(seen.size, 10);
});

test('10 sets, two players: 8 cards each and a pile of 24; three or four players share all 40 cards', () => {
  assert.equal(handSize(10), 8);
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame({ sets: SET_IDS, players: 2, starter: seed % 2, rand: mulberry32(seed) });
    const held = g.hands.map((h, p) => h.length + g.quartets[p].length * PER_SET);
    assert.deepEqual(held, [8, 8]);
    assert.equal(g.pile.length, 24);
    assert.ok(g.pile.length >= handSize(10), 'the pile is at least as big as a hand');
    const all = [...g.hands.flat(), ...g.quartets.flat().flatMap(cardsOf), ...g.pile];
    assert.equal(new Set(all).size, 40);
    assert.equal(all.length, 40);
  }
  for (const players of [3, 4]) {
    for (let seed = 1; seed <= 20; seed++) {
      const g = newGame({ sets: SET_IDS, players, starter: 0, rand: mulberry32(seed) });
      assert.equal(usesPile(players), false);
      assert.deepEqual(g.pile, []);
      const sizes = g.hands.map((h, p) => h.length + g.quartets[p].length * PER_SET);
      assert.equal(sizes.reduce((a, b) => a + b, 0), 40);
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `${sizes}`);
    }
  }
});

test('10 sets, two players: a "no" draws the top card of the pile, the pile runs out, every set is laid down', () => {
  let g = newGame({ sets: SET_IDS, players: 2, starter: 0, rand: mulberry32(11) });
  const rand = mulberry32(12);
  let draws = 0;
  for (let n = 0; !g.over && n < 3000; n++) {
    const c = choose(g, g.turn, emptyMemory(), rand);
    const before = g.pile.length;
    const r = ask(g, c.target, c.card);
    g = r.game;
    if (r.draw) {
      assert.ok(canDraw(g));
      const top = g.pile[0];
      const d = draw(g);
      assert.equal(d.card, top, 'the top card');
      assert.equal(d.game.pile.length, before - 1 - r.refills.length);
      draws++;
      g = d.game;
    } else if (!r.got) {
      assert.equal(g.pile.length, 0, 'a "no" without drawing only with an empty pile');
    }
  }
  assert.ok(g.over, 'the game ended');
  assert.deepEqual(g.pile, []);
  assert.equal(g.quartets.flat().length, 10);
  assert.ok(draws >= 10, `${draws} draws`);
});

/** A whole game with 10 sets: player 0 a child who remembers everything it saw, the others the computers. */
function playOut(seed, players, childSmart) {
  const rand = mulberry32(seed);
  let g = newGame({ sets: SET_IDS, players, starter: seed % players, rand });
  let mem = Array.from({ length: players }, () => emptyMemory());
  const keep = (p) => (p === 0 && childSmart ? 1 : undefined);
  for (let asks = 0; !g.over && asks < 5000; asks++) {
    const me = g.turn;
    const c = me === 0 ? (childSmart ? choose(g, 0, mem[0], rand, 1) : choose(g, 0, emptyMemory(), rand)) : choose(g, me, mem[me], rand);
    const r = ask(g, c.target, c.card);
    assert.ok(r, `player ${me} made an illegal ask`);
    mem = mem.map((m, p) => observe(m, { asker: me, ...c, got: r.got }, rand, keep(p)));
    if (r.laid) mem = mem.map((m) => laidDown(m, r.laid));
    g = r.game;
    if (r.draw) {
      const d = draw(g);
      mem = mem.map((m, p) => drew(m, { player: me, card: c.card, lucky: d.lucky }, rand, keep(p)));
      if (d.laid) mem = mem.map((m) => laidDown(m, d.laid));
      g = d.game;
    }
  }
  assert.ok(g.over, 'the game never ended');
  assert.ok(g.quartets.flat().every((s) => SET_IDS.includes(s)));
  assert.ok(g.hands.flat().every((c) => SET_IDS.includes(setOf(c))));
  return g.over.winners;
}

test('10 sets: a child who pays attention wins or shares at least half the games against two computers, and more than half against one', () => {
  let three = 0;
  let two = 0;
  for (let seed = 1; seed <= 200; seed++) {
    if (playOut(seed, 3, true).includes(0)) three++;
    if (playOut(seed + 500, 2, true).includes(0)) two++;
  }
  // three players: a fair share is a third; the computers stay gentle (about 3 in 4 at 10 sets)
  assert.ok(three >= 100, `against two computers an attentive child won (or shared) only ${three} of 200`);
  assert.ok(two >= 115, `against one computer an attentive child won (or shared) only ${two} of 200`);
  // a guessing child still wins or shares sometimes against one computer with the pile
  let guess = 0;
  for (let seed = 1; seed <= 200; seed++) if (playOut(seed + 1000, 2, false).includes(0)) guess++;
  assert.ok(guess >= 80, `a guessing child won (or shared) only ${guess} of 200 against one computer`);
  // every game with four ends too
  for (let seed = 1; seed <= 30; seed++) playOut(seed + 2000, 4, seed % 2 === 0);
});
