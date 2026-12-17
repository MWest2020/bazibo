// Kralenketting (Bead Patterns): the pattern generator over 200 seeds per tier. Every question has
// exactly one option that continues its rule, the rule can be seen before the gap, numbers stay
// between 0 and 100 and follow their step, and the menu's rounds are fixed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, TIER_IDS, TIERS, ROUND_LEN, COLOURS, SHAPES, makeRound, makeQuestion, hashSeed, rng, sameBead, beadKey, judge, starsFor } from '../web/games/kralen/rules.js';
import { meta } from '../web/games/kralen/meta.js';
import { birdSvg, BIRD_BEADS, BIRD_MOODS } from '../web/games/kralen/art.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { readFileSync } from 'node:fs';
import { RELEASE } from '../web/js/release.js';

function checkQuestion(tier, q, where) {
  assert.ok(q.gap >= 0 && q.gap < q.seq.length, `${where}: gap in the string`);
  assert.ok(sameBead(q.seq[q.gap], q.answer), `${where}: the answer is the bead in the gap`);
  assert.equal(q.options.length, TIERS[tier].options, `${where}: options`);
  assert.equal(new Set(q.options.map(beadKey)).size, q.options.length, `${where}: options all different`);
  assert.equal(q.options.filter((b) => sameBead(b, q.answer)).length, 1, `${where}: exactly one right option`);
  assert.equal(judge(q, q.answer), 'right');
  for (const b of q.seq.concat(q.options)) {
    assert.ok(b.c in COLOURS, `${where}: colour ${b.c}`);
    assert.ok(SHAPES.includes(b.s), `${where}: shape ${b.s}`);
  }
  if (q.repeat) {
    // the pattern repeats exactly, and at least two whole units are seen before the gap
    for (let i = q.repeat; i < q.seq.length; i++) assert.ok(sameBead(q.seq[i], q.seq[i - q.repeat]), `${where}: repeats at ${i}`);
    assert.ok(q.gap >= 2 * q.repeat, `${where}: two units before the gap (unit ${q.unit}, gap ${q.gap})`);
    for (const b of q.options) if (!sameBead(b, q.answer)) assert.equal(judge(q, b), 'try');
  }
  if (['count', 'back', 'double'].includes(q.kind)) {
    const ns = q.seq.map((b) => b.n);
    for (const n of ns.concat(q.options.map((b) => b.n))) assert.ok(Number.isInteger(n) && n >= 0 && n <= 100, `${where}: number ${n}`);
    for (let i = 2; i < ns.length; i++) {
      if (q.kind === 'double') assert.equal(ns[i], ns[i - 1] * 2, `${where}: doubling`);
      else assert.equal(ns[i] - ns[i - 1], ns[1] - ns[0], `${where}: one step`);
    }
    assert.ok(q.kind === 'back' ? ns[1] < ns[0] : ns[1] > ns[0], `${where}: the direction`);
    assert.ok(q.seq.filter((_, i) => i !== q.gap).length >= 4, `${where}: enough numbers to see the step`);
  }
  if (q.kind === 'grow') {
    // A B, A B B, A B B B, A B B B B
    const A = q.seq[0];
    const groups = [];
    for (const b of q.seq) if (sameBead(b, A)) groups.push(0); else groups[groups.length - 1]++;
    assert.deepEqual(groups, [1, 2, 3, 4], `${where}: growing groups`);
  }
  if (q.kind === 'two') {
    for (let i = 2; i < q.seq.length; i++) assert.equal(q.seq[i].c, q.seq[i - 2].c, `${where}: colour every 2`);
    for (let i = 3; i < q.seq.length; i++) assert.equal(q.seq[i].s, q.seq[i - 3].s, `${where}: shape every 3`);
    assert.ok(q.options.some((b) => b.c === q.answer.c && b.s !== q.answer.s), `${where}: a bead with only the colour right`);
    assert.ok(q.options.some((b) => b.s === q.answer.s && b.c !== q.answer.c), `${where}: a bead with only the shape right`);
  }
}

test('200 rounds per tier: every question has one right bead and a rule you can see', () => {
  for (const tier of TIER_IDS) {
    const kinds = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const qs = makeRound({ tier, seed });
      assert.equal(qs.length, ROUND_LEN);
      qs.forEach((q, i) => {
        checkQuestion(tier, q, `${tier} seed ${seed} q${i} ${q.kind} ${q.unit || ''}`);
        kinds.add(q.kind);
        if (q.kind === 'colour') {
          const cs = new Set(q.seq.concat(q.options).map((b) => b.c));
          assert.ok(!(cs.has('geel') && cs.has('groen')), 'never yellow and green when only the colour differs');
        }
        if (tier === 't1') {
          assert.equal(q.gap, q.seq.length - 1, 't1 asks for the next bead');
          assert.equal(q.kind, 'colour');
          assert.ok(q.seq.every((b) => b.s === 'rond' && b.z === 'big'), 't1: only the colour changes');
        }
      });
    }
    for (const spec of KINDS[tier]) assert.ok(kinds.has(spec.kind), `${tier}: ${spec.kind} asked`);
  }
});

test('every kind on its own, 200 seeds', () => {
  for (const tier of TIER_IDS) {
    KINDS[tier].forEach((spec, k) => {
      for (let seed = 1; seed <= 200; seed++) {
        const q = makeQuestion(tier, k, rng(seed * 31 + k));
        checkQuestion(tier, q, `${tier} ${spec.kind} seed ${seed}`);
        if (spec.gap === 'middle') assert.ok(q.gap < q.seq.length - 1, `${tier} ${spec.kind}: a gap in the middle`);
      }
    });
  }
});

test('the menu rounds are fixed by their id; stars count mistakes only', () => {
  assert.deepEqual(makeRound({ tier: 't2', seed: hashSeed('kralen:t2-3') }), makeRound({ tier: 't2', seed: hashSeed('kralen:t2-3') }));
  assert.notDeepEqual(makeRound({ tier: 't1', seed: hashSeed('kralen:t1-1') }), makeRound({ tier: 't1', seed: hashSeed('kralen:t1-2') }));
  assert.deepEqual([starsFor(0), starsFor(1), starsFor(2), starsFor(3)], [3, 2, 2, 1]);
});

test('the colours of 3-5 differ in lightness, not by hue alone (red dark, green light)', () => {
  const L = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
  };
  assert.ok(L(COLOURS.groen) - L(COLOURS.rood) >= 20, 'green lighter than red');
  const ids = Object.keys(COLOURS);
  for (const a of ids) for (const b of ids) if (a < b) assert.ok(Math.abs(L(COLOURS[a]) - L(COLOURS[b])) >= 8 || ['blauw', 'rood'].includes(a) && ['blauw', 'rood'].includes(b), `${a} and ${b} differ in lightness`);
});

test('the free part is 3-5; a transfer keeps stars, random rounds and the last tier', () => {
  assert.equal(meta.group, 'learning');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
  const out = sanitizePayload(JSON.parse('{"games":{"kralen":{"stars":{"t1-1":3,"t1-2":9},"random":{"t2":2},"howSeen":{"t1":true},"lastTier":"t2"}}}'));
  assert.deepEqual(out.games.kralen.stars, { 't1-1': 3, 't1-2': 9 });
  assert.deepEqual(out.games.kralen.random, { t2: 2 });
  assert.equal(out.games.kralen.lastTier, 't2');
});

test('Pip (Mark, 1 Dec 2026: "een blij diertje"): a bead for every string of a round, four moods, never sad; a clean drawing', () => {
  assert.equal(BIRD_BEADS, ROUND_LEN, 'a bead on its necklace for every string of a round');
  const beads = new Set();
  for (let k = 0; k <= BIRD_BEADS; k++) beads.add(birdSvg(k, 'happy'));
  assert.equal(beads.size, BIRD_BEADS + 1, 'every bead count looks different');
  assert.equal(birdSvg(99, 'happy'), birdSvg(BIRD_BEADS, 'happy'), 'the necklace is full at the end of a round');
  assert.equal(birdSvg(-3, 'happy'), birdSvg(0, 'happy'));
  assert.equal(birdSvg(2, 'cross'), birdSvg(2, 'happy'), 'an unknown mood is happy, never anything sad');
  assert.deepEqual([...BIRD_MOODS], ['happy', 'cheer', 'puzzled', 'party']);
  assert.equal(new Set(BIRD_MOODS.map((m) => birdSvg(3, m))).size, BIRD_MOODS.length, 'every mood has its own face or pose');
  for (const m of BIRD_MOODS) {
    for (let k = 0; k <= BIRD_BEADS; k++) {
      const s = birdSvg(k, m);
      assert.ok(!/\sid=|url\(#|style=|<text|NaN|undefined/.test(s), `${m} ${k}`);
      assert.equal((s.match(/r="3\.4"/g) || []).length, k, `${m}: ${k} beads on the necklace`);
      assert.equal((s.match(/class="kr-bird-wing"/g) || []).length, 2);
    }
  }
  // wings up for a cheer and a party, down otherwise; sparkles only at the party
  for (const m of BIRD_MOODS) assert.equal((birdSvg(0, m).match(/rotate\(145\)/g) || []).length, m === 'cheer' || m === 'party' ? 2 : 0, m);
  // the right wing is the left one mirrored, so one CSS clap moves the two towards each other
  for (const m of BIRD_MOODS) assert.equal((birdSvg(0, m).match(/scale\(-1 1\)/g) || []).length, 1, m);
  assert.ok(birdSvg(6, 'party').includes('kr-bird-sparkles'));
  assert.ok(!birdSvg(6, 'cheer').includes('kr-bird-sparkles'));
});

// Willekeurig per age (release flag 'kralen-willekeurig'; Mark, 15 Dec 2026: "Randomizer op kralenketting?")
// 'test' from 15 Dec 2026, live on Mark's "go live" (digest answer of 17 Dec 2026): true, or false after a kill
test("Willekeurig per age: live (true, or false after a kill; never 'test' again); a card per age, 3-5 free like its rounds, the rest the full version's", () => {
  assert.ok(RELEASE['kralen-willekeurig'] === true || RELEASE['kralen-willekeurig'] === false, "true since Mark's live (or false after a kill)");
  const src = readFileSync(new URL('../web/games/kralen/kralen.js', import.meta.url), 'utf8');
  assert.match(src, /const WILLEKEURIG = 'kralen-willekeurig';/);
  assert.match(src, /const perAge = \(\) => isOn\(WILLEKEURIG\);/);
  assert.match(src, /if \(perAge\(\) \? locked\(tier\) : !owned\(\)\)/, 'per age as open as the rounds of that age; before, full version only');
  assert.match(src, /if \(!perAge\(\)\) \{\n\s+const rtier = (?:lastTier\(\)|shownOr\(lastTier\(\), TIER_IDS, [^;]+\));/, 'off: the one card of before (with Leeftijden: the last age that shows, ages.js shownOr)');
  assert.match(src, /title: `\$\{t\('kralen\.random'\)\} · \$\{t\(`kralen\.short\.\$\{tier\}`\)\}`,\n\s+locked: locked\(tier\),/);
  assert.equal(meta.isLocked({ tier: 't1' }, false), false, 'Willekeurig 3-5 free, like its rounds');
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
});

test('Willekeurig: every press a new round of new strings for that age; with the toddler rule two beads in 3-5', () => {
  for (const tier of TIER_IDS) {
    const rounds = new Set();
    for (let seed = 1000; seed < 1050; seed++) {
      const qs = makeRound({ tier, seed, peuter: true });
      rounds.add(JSON.stringify(qs.map((q) => [q.seq, q.gap])));
      for (const q of qs) {
        assert.equal(q.options.length, TIERS[tier].age === '3-5' ? 2 : TIERS[tier].options, `${tier} ${seed}`);
        assert.equal(q.options.filter((b) => sameBead(b, q.answer)).length, 1, `${tier} ${seed}: one right bead`);
      }
    }
    assert.ok(rounds.size >= 49, `${tier}: new strings for (almost) every seed, ${rounds.size} of 50`);
  }
});
