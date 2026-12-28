// Dieren voeren (flag 'voeren'; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes."): the food data, the rounds,
// a choice, a count, the stars, the shell, the art, the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMALS, ANIMAL_IDS, FOODS, UNITS, UNIT_FOOD, TIERS, TIER_IDS, BOWLS } from '../web/games/voeren/data.js';
import { ROUND_LEN, ROUNDS_PER_TIER, fixedRound, makeRound, isRight, tryChoice, startQuestion, judgeCount, starsFor, askableFoods, MAX_TRIES, heapSpots, PILE_EXTRA, PILE_OTHER, NEXT_MS, nextDelay, EAT_MS, dishOf, perRowIn, BOWL_FIT, meetPoint, heapLayout, heapBottoms, HEAP_ROWS, PITCH_MIN } from '../web/games/voeren/rules.js';
import { meta } from '../web/games/voeren/meta.js';
import { allArt, animalSvg, FACE, faceSvg, animalBox, ANIMAL_SIZE, FARM_SET, farmBackdropSvg, bowlFrontSvg, bowlBackSvg, bowlSvg, footWide, footTall, footBox } from '../web/games/voeren/art.js';
import { FARM_FRAMES } from '../web/games/speelplek/farm-art.js';
import { GARDEN_FRAMES } from '../web/games/tuintje/garden-art.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { LOADERS } from '../web/js/game-loaders.js';
import { backAction } from '../web/js/back.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/voeren/strings.js';

const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];

test('the food data: own and never never overlap, every food and unit is known, and a unit is food the animal eats', () => {
  for (const [id, a] of Object.entries(ANIMALS)) {
    assert.ok(a.own.length >= 1 && a.never.length >= 2, id);
    for (const f of [...a.own, ...a.never]) assert.ok(FOODS.includes(f), `${id}: ${f}`);
    assert.ok(!a.own.some((f) => a.never.includes(f)), `${id}: own and never apart`);
    assert.ok(UNITS.includes(a.unit) && a.own.includes(UNIT_FOOD[a.unit]), `${id}: counts its own food`);
  }
  // nothing a child gives is called good or bad food, and nobody is hungry: no such words in the strings
  const T = allStrings();
  for (const l of ['nl', 'en', 'de']) {
    const all = Object.entries(T[l]).filter(([k]) => k.startsWith('voeren.')).map(([, v]) => v).join(' ');
    assert.ok(!/honger|hungry|hungrig|gezond|healthy|gesund|ongezond|fout|wrong|falsch/i.test(all), l);
  }
});

test('every round: ROUND_LEN questions, the same for the same id, one right answer among the options', () => {
  for (const tier of TIER_IDS) {
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
      const round = fixedRound(`${tier}-${r}`);
      assert.equal(round.questions.length, ROUND_LEN);
      assert.deepEqual(fixedRound(`${tier}-${r}`), round);
      round.questions.forEach((q, k) => {
        if (k) {
          const p = round.questions[k - 1];
          assert.notEqual(q.kind === 'animal' ? q.food : q.animal, p.kind === 'animal' ? p.food : p.animal, `${tier}-${r}: not the same twice in a row`);
        }
        assert.ok(TIERS[tier].animals.includes(q.animal), `${tier}: ${q.animal}`);
        if (q.kind === 'count') {
          assert.ok(q.n >= TIERS[tier].min && q.n <= TIERS[tier].max);
          assert.ok(q.pile.filter((u) => u === q.unit).length >= q.n, 'enough in the pile');
          assert.ok(q.pile.some((u) => u !== q.unit), 'another food in the pile');
          assert.ok(ANIMALS[q.animal].never.includes(q.other));
        } else {
          assert.equal(q.options.length, TIERS[tier].options);
          assert.equal(new Set(q.options).size, q.options.length);
          assert.equal(q.options.filter((o) => isRight(q, o)).length, 1, `${tier}-${r}: exactly one right`);
        }
      });
    }
  }
});

test('a choice: right, a first mistake counted once, the same one again nothing, the right one glows after MAX_TRIES', () => {
  const q = { kind: 'food', animal: 'koe', food: 'gras', options: ['gras', 'koekje', 'vis'] };
  let st = startQuestion();
  let r = tryChoice(st, q, 'koekje');
  assert.equal(r.right, false);
  assert.equal(r.counted, true);
  st = r.st;
  assert.equal(tryChoice(st, q, 'koekje').again, true);
  r = tryChoice(st, q, 'vis');
  assert.equal(r.counted, false, 'a mistake counts once per question');
  assert.equal(r.st.help, r.st.tried.length >= MAX_TRIES);
  assert.equal(tryChoice(r.st, q, 'gras').right, true);
  const q2 = { kind: 'animal', food: 'vis', animal: 'kat', options: ['koe', 'kat', 'paard'] };
  assert.equal(isRight(q2, 'kat'), true);
  assert.equal(isRight(q2, 'koe'), false);
});

test('a count: exactly the asked number of its food and nothing else', () => {
  const q = { kind: 'count', animal: 'kip', unit: 'korrel', n: 3, other: 'hooi', pile: [] };
  assert.equal(judgeCount(q, ['korrel', 'korrel', 'korrel']).right, true);
  assert.deepEqual(judgeCount(q, ['korrel', 'korrel']), { right: false, have: 2, other: 0, want: 3 });
  assert.equal(judgeCount(q, ['korrel', 'korrel', 'korrel', 'korrel']).right, false);
  assert.equal(judgeCount(q, ['korrel', 'korrel', 'korrel', 'hooi']).right, false);
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('"who eats this?" only asks a food that one animal eats and at least two never do', () => {
  for (const f of askableFoods(ANIMAL_IDS)) {
    assert.ok(ANIMAL_IDS.some((a) => ANIMALS[a].own.includes(f)), f);
    assert.ok(ANIMAL_IDS.filter((a) => ANIMALS[a].never.includes(f)).length >= 2, f);
  }
  assert.ok(askableFoods(ANIMAL_IDS).length >= 3);
});

test('the shell knows it: in GAMES, a loader, back to its menu, free 3-4, behind its release flag (test)', () => {
  assert.ok(GAMES.some((g) => g.id === 'voeren'));
  assert.equal(typeof LOADERS.voeren, 'function');
  assert.equal(backAction({ screen: 'voeren' }), 'voeren-menu');
  assert.equal(backAction({ screen: 'voeren', overlay: 'card' }), 'voeren-menu');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
  assert.ok(['test', true, false].includes(RELEASE.voeren));
  for (const f of ['voeren.js', 'rules.js', 'data.js', 'art.js', 'meta.js']) {
    const src = readFileSync(new URL(`../web/games/voeren/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'speechSynthesis', 'setInterval', 'Date.now', 'location.reload']) assert.ok(!src.includes(bad), `${f}: ${bad}`);
  }
});

test('the trough at 5-7: every count lies as a heap, nothing floats, every thing keeps its whole square to tap', () => {
  const most = TIERS.t3.max + PILE_EXTRA + PILE_OTHER; // everything from the pile in the trough
  for (let k = 1; k <= 6; k++) {
    for (let n = 0; n <= most; n++) {
      const spots = heapSpots(n, k);
      assert.equal(spots.length, n, `${n} in a trough of ${k}`);
      for (const [i, [x, row]] of spots.entries()) {
        assert.ok(Number.isInteger(row) && row >= 0);
        // no square on another's: the whole square of each stays free to tap
        for (const [x2, row2] of spots.slice(i + 1)) assert.ok(row !== row2 || Math.abs(x - x2) >= 1 - 1e-9, `${n}/${k}: ${x},${row} on ${x2},${row2}`);
        // the front row inside the trough; a thing higher up rests on the row in front of it (at least a quarter on one)
        if (row === 0) assert.ok(Math.abs(x) + 0.5 <= k / 2 + 1e-9, `${n}/${k}: ${x} out of the trough`);
        else assert.ok(spots.some(([x2, r2]) => r2 === row - 1 && 1 - Math.abs(x - x2) >= 0.25), `${n}/${k}: ${x},${row} floats`);
      }
    }
  }
});

test('the art: no ids, url(#), styles, scripts or text', () => {
  const foods = [...FOODS];
  for (const svg of allArt(ANIMAL_IDS, foods, UNITS)) {
    assert.ok(!/\sid=|url\(|\sstyle=|<style|<text|<script|<image|<use/.test(svg), svg.slice(0, 80));
    assert.ok(svg.length > 60);
  }
});

test('the art: no tag with the same attribute twice (a stroke-width set by a line helper and again by hand)', () => {
  const foods = FOODS;
  const art = [...allArt(ANIMAL_IDS, foods, UNITS), ...ANIMAL_IDS.map((a) => animalSvg(a, '', { lines: false }))];
  for (const svg of art) for (const tag of svg.match(/<[a-z]+\s[^>]*>/g) || []) {
    const names = [...tag.matchAll(/\s([a-zA-Z:-]+)=/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length, tag.slice(0, 120));
  }
});

test('every string in the eight languages, the same placeholders', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('voeren.') || k === 'games.voeren');
  assert.ok(keys.length > 80);
  for (const l of LANGS) for (const k of keys) {
    assert.ok(typeof T[l][k] === 'string' && T[l][k].trim(), `${l}: ${k}`);
    assert.deepEqual((T[l][k].match(/\{\w+\}/g) || []).sort(), (T.nl[k].match(/\{\w+\}/g) || []).sort(), `${l}: ${k}`);
  }
});

test('a round is the same for a seed and different for others', () => {
  assert.deepEqual(makeRound({ tier: 't1', seed: 5 }), makeRound({ tier: 't1', seed: 5 }));
  assert.notDeepEqual(makeRound({ tier: 't1', seed: 5 }), makeRound({ tier: 't1', seed: 6 }));
});

test('3-4 a quarter of a second quicker after a right answer (Mark, 27 Dec 2026); 4-5 keeps room for the eating', () => {
  assert.deepEqual(Object.keys(NEXT_MS).sort(), [...TIER_IDS].sort());
  assert.equal(nextDelay('t1'), nextDelay('t2') - 250);
  assert.equal(nextDelay('t1'), 1950);
  assert.ok(nextDelay('t2') >= EAT_MS + 1000, 'the line stays a second after the last bite');
  assert.ok(EAT_MS >= 800 && EAT_MS <= 1200);
  const css = readFileSync(new URL('../web/games/voeren/voeren.css', import.meta.url), 'utf8');
  assert.match(css, new RegExp(`\\.vo-bite \\{ animation: vo-eat ${EAT_MS / 1000}s`), 'the eating takes EAT_MS');
  // reduced motion: the eating and the "nee, dank je" shake only move without it; the flying food is gone with it
  const calm = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
  for (const sel of ['.vo-bite { animation', '.vo-animal-btn.eat .vo-chew { animation', '.vo-animal-btn.bah .vo-animal-art { animation', '.vo-react { animation', 'animation: vo-munch']) {
    assert.ok(calm.includes(sel), sel);
    assert.ok(!css.slice(0, css.indexOf('@media (prefers-reduced-motion: no-preference)')).includes(sel), `${sel} outside the motion block`);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.vo-bite \{ display: none; \}/);
  // the big animal comes in whole: never see-through (no opacity in its hop)
  assert.ok(!/@keyframes vo-come[^\n]*opacity/.test(css));
});

test('the faces at 4-5: an anchor for every animal, eye and mouth on its drawing, both moods in its own box', () => {
  assert.deepEqual(Object.keys(FACE).sort(), [...ANIMAL_IDS].sort(), 'every animal, and only those');
  for (const a of ANIMAL_IDS) {
    const f = FACE[a];
    const fr = FARM_FRAMES[a] || GARDEN_FRAMES[a];
    assert.ok(fr, a);
    for (const [x, y] of [f.eye, f.mouth]) assert.ok(x > fr[0] && x < fr[2] && y > fr[1] && y < fr[3], `${a}: ${x},${y} on the drawing`);
    assert.ok(f.mouth[0] > f.eye[0] && f.mouth[1] > f.eye[1], `${a}: the mouth below the eye and in front of it (facing right)`);
    assert.ok(f.r > 1 && f.r < 3, a);
    assert.match(f.skin, /^#[0-9a-f]{6}$/);
    // the drawing's own eye is where the anchor says (farm-art.js face()/eye(), Mijn tuintje's circles)
    const own = animalSvg(a, '', { lines: false });
    assert.ok(own.includes(`cx="${f.eye[0]}" cy="${f.eye[1]}"`), `${a}: its eye at ${f.eye}`);
    const vb = animalSvg(a).match(/viewBox="([^"]+)"/)[1];
    assert.deepEqual(animalBox(a).vb.map((v) => +v.toFixed(2)).join(' '), vb);
    for (const mood of ['happy', 'bah']) {
      const svg = faceSvg(a, mood);
      assert.equal(svg.match(/viewBox="([^"]+)"/)[1], vb, `${a} ${mood}: the animal's box, so it lies right over it`);
      assert.ok(svg.includes(`fill="${f.skin}"`), `${a} ${mood}: the open eye covered`);
    }
    assert.ok(faceSvg(a, 'happy').includes('class="vo-chew"'), `${a}: a mouth that chews`);
    assert.ok(faceSvg(a, 'bah').includes('#ff8fb1'), `${a}: the tongue out`);
    assert.ok(!faceSvg(a, 'bah').includes('vo-chew'));
  }
});

test('the dog and the cat eat from their own bowl, every other animal from the trough', () => {
  assert.deepEqual(Object.keys(BOWLS).sort(), ['hond', 'kat']);
  for (const a of ANIMAL_IDS) assert.equal(dishOf(a), a === 'hond' ? 'bowl-dog' : a === 'kat' ? 'bowl-cat' : 'trough', a);
  // the bowls differ by colour and by their mark (a bone, a fish)
  assert.notEqual(bowlSvg('dog'), bowlSvg('cat'));
  assert.ok(bowlSvg('dog').includes('#7f9ccf') && bowlSvg('cat').includes('#f49ac1'));
  // in the trough's box (what lies in it lies the same way: TROUGH_RIM, TROUGH_FOOT)
  for (const long of [false, true]) for (const k of ['dog', 'cat']) {
    const box = (s) => s.match(/viewBox="([^"]+)"/)[1];
    assert.equal(box(bowlBackSvg(k, long)), long ? '-61 -25 122 26' : '-31 -25 62 26');
    assert.equal(box(bowlFrontSvg(k, long)), box(bowlBackSvg(k, long)));
  }
  // the big bowl of counting carries no bone or fish (nothing beside the things to count looks like one of them)
  for (const k of ['dog', 'cat']) assert.ok(!bowlFrontSvg(k, true).includes('fill="#ffffff" stroke="none"'), k);
  assert.ok(bowlFrontSvg('cat').includes('fill="#ffffff" stroke="none"'), 'the small bowls keep their mark');
});

test('the bowl at 5-7: the heap fits it, every thing on the floor or on two below, never past the rim, never floating', () => {
  // the long bowl as drawn: its rim (y -20) BOWL_FIT.rim of the box's 122, and at the foot of what lies in it (y -15.5,
  // behind the front wall) at least BOWL_FIT.floor wide
  const d = bowlFrontSvg('dog', true).match(/<path d="(M-[\d.]+,-20 A[^"]+)" fill="#7f9ccf"/)[1];
  const [, rim] = d.match(/^M-([\d.]+),-20/);
  assert.ok(Math.abs((2 * rim) / 122 - BOWL_FIT.rim) < 0.01, `rim ${rim}`);
  const c = d.match(/C([\d.]+),(-?[\d.]+) ([\d.]+),(-?[\d.]+) ([\d.]+),(-?[\d.]+)/).slice(1).map(Number);
  const P = [[+rim, -20], [c[0], c[1]], [c[2], c[3]], [c[4], c[5]]];
  const at = (t, i) => (1 - t) ** 3 * P[0][i] + 3 * (1 - t) ** 2 * t * P[1][i] + 3 * (1 - t) * t * t * P[2][i] + t ** 3 * P[3][i];
  let t = 0;
  while (at(t, 1) < -15.5) t += 0.001;
  assert.ok((2 * at(t, 0)) / 122 >= BOWL_FIT.floor, `the bowl at the foot: ${((2 * at(t, 0)) / 122).toFixed(3)}`);
  const most = TIERS.t3.max + PILE_EXTRA + PILE_OTHER;
  const u = 48;
  // the long bowl's box on phones from 320 px (sideways too): 160 to 380 px wide
  for (let w = 160; w <= 380; w += 4) {
    const k = perRowIn('bowl-dog', w, u);
    assert.equal(k, perRowIn('bowl-cat', w, u));
    assert.ok(k >= 2, `${w}px: at least two side by side`);
    assert.ok(k <= perRowIn('trough', w, u), 'never more than the trough');
    const floor = (w * BOWL_FIT.floor) / u;
    const rimU = (w * BOWL_FIT.rim) / u;
    for (let n = 0; n <= most; n++) {
      const spots = heapSpots(n, k);
      assert.equal(spots.length, n);
      for (const [i, [x, row]] of spots.entries()) {
        for (const [x2, row2] of spots.slice(i + 1)) assert.ok(row !== row2 || Math.abs(x - x2) >= 1 - 1e-9, `${w}/${n}: on another`);
        assert.ok(Math.abs(x) + 0.5 <= rimU / 2 + 1e-9, `${w}/${n}: ${x},${row} past the rim`);
        if (row === 0) assert.ok(Math.abs(x) + 0.5 <= floor / 2 + 1e-9, `${w}/${n}: ${x} off the bowl's floor`);
        else assert.ok(spots.some(([x2, r2]) => r2 === row - 1 && 1 - Math.abs(x - x2) >= 0.25), `${w}/${n}: ${x},${row} floats`);
      }
    }
  }
  assert.equal(perRowIn('trough', 300, 48), 6);
  assert.equal(perRowIn('bowl-dog', 300, 48), 5);
});

test('meetPoint: a point of a viewBox on the screen, as an svg draws it (xMidYMid meet)', () => {
  // a 2:1 box in a square: it fills the width and sits in the middle of the height
  assert.deepEqual(meetPoint([0, 0, 20, 10], { left: 100, top: 50, width: 100, height: 100 }, [10, 5]), [150, 100, 5]);
  assert.deepEqual(meetPoint([-10, -10, 10, 10], { left: 0, top: 0, width: 40, height: 20 }, [-10, -10]), [10, 0, 2]);
  // standing on its bottom (xMidYMax meet, the big animals): a wide box in a tall one sits at its foot
  assert.deepEqual(meetPoint([0, 0, 20, 10], { left: 0, top: 0, width: 100, height: 100 }, [10, 10], true), [50, 100, 5]);
});

test('the faces of the big animals: px lines (non-scaling stroke) and standing on the bottom, as the pen draws them', () => {
  for (const a of ANIMAL_IDS) {
    const big = faceSvg(a, 'happy', '', { px: true, bottom: true });
    assert.ok(big.startsWith('<svg preserveAspectRatio="xMidYMax meet" '), a);
    assert.ok(big.includes('stroke-width="3.06"'), `${a}: the eye's line 3 px, as the outline`);
    assert.equal(big.match(/viewBox="([^"]+)"/)[1], faceSvg(a, 'happy').match(/viewBox="([^"]+)"/)[1]);
  }
  // the voeren.js glue: the big animal and the pen's animal get their face; every success line a glad animal
  const src = readFileSync(new URL('../web/games/voeren/voeren.js', import.meta.url), 'utf8');
  assert.equal((src.match(/game\.tone = 'yes';/g) || []).length, 2);
  assert.equal((src.match(/(?<!function )glad\(\)/g) || []).length, 2, 'the pen animal glad on 3-4 and 5-7 success');
});

test('the heap: fewer rows first, flat things at their full width while that allows, never closer than a square, at most HEAP_ROWS rows', () => {
  assert.ok(footWide('vis') > 1.3 && footWide('koekje') > 1.3 && footWide('wortel') < 1);
  assert.ok(footTall('vis') > 0.5 && footTall('vis') < 0.7 && footTall('wortel') > 0.85);
  const u = 48;
  const rowsOf = (n, dish, w, p) => heapSpots(n, perRowIn(dish, w, p)).at(-1)[1] + 1;
  for (const dish of ['trough', 'bowl-cat']) for (let w = 160; w <= 380; w += 4) for (let n = 1; n <= TIERS.t3.max + PILE_EXTRA + PILE_OTHER; n++) {
    for (const f of ['vis', 'koekje', 'wortel', 'gras', 'hooi', 'korrel']) {
      const wide = Math.max(1, footWide(f));
      const { pitch, scale } = heapLayout(dish, w, u, n, wide);
      assert.ok(pitch >= u, 'every button its whole width');
      const rows = rowsOf(n, dish, w, pitch);
      // more rows only where even a square apart they do not fit in HEAP_ROWS (a narrow trough, everything in it)
      if (rows > HEAP_ROWS) assert.ok(pitch === u && rowsOf(n, dish, w, u) > HEAP_ROWS, `${dish} ${w}px ${n} ${f}: ${rows} rows`);
      if (scale === 1 && rows <= HEAP_ROWS) {
        assert.ok(pitch >= Math.min(Math.round(u * PITCH_MIN), Math.round(u * (wide + 0.06))) || pitch === u, `${dish} ${w} ${n} ${f}: tails over each other ${pitch}`);
        // fewer rows were not possible at any pitch it allows
        if (rows > 1) assert.ok(rowsOf(n, dish, w, Math.max(u, Math.round(u * Math.min(PITCH_MIN, wide + 0.06)))) >= rows, `${dish} ${w} ${n} ${f}: could have had fewer rows`);
      } else if (scale < 1) {
        assert.equal(pitch, u);
        assert.ok(wide * scale <= PITCH_MIN + 1e-9, 'the drawings smaller, so they still only touch');
      }
    }
  }
  // the review of #627: three fish in one row in the cat's bowl on every phone (its floor 165 px and up)
  for (const w of [200, 235, 294]) assert.equal(rowsOf(3, 'bowl-cat', w, heapLayout('bowl-cat', w, u, 3, footWide('vis')).pitch), 1, `${w}`);
  // and the full pile in three rows where the bowl is 229 px or wider
  for (const w of [229, 260, 294]) assert.ok(rowsOf(11, 'bowl-dog', w, heapLayout('bowl-dog', w, u, 11, footWide('koekje')).pitch) <= HEAP_ROWS, `${w}`);
});

test('the heap rests: each thing above the front row on the highest drawing under it, its button never over a drawing below', () => {
  const u = 48;
  const foods = ['vis', 'koekje', 'hooi', 'gras', 'korrel', 'appel', 'wortel'];
  for (let seed = 1; seed <= 300; seed++) {
    let a = seed;
    const pick = () => foods[(a = (a * 48271) % 2147483647) % foods.length];
    const n = 2 + (seed % 10);
    const items = Array.from({ length: n }, pick);
    const boxes = items.map(footBox);
    const w = 160 + (seed * 7) % 220;
    const dish = seed % 2 ? 'trough' : 'bowl-dog';
    const { pitch, scale } = heapLayout(dish, w, u, n, Math.max(1, ...boxes.map((b) => b.wide)));
    const spots = heapSpots(n, perRowIn(dish, w, pitch));
    const bottoms = heapBottoms(spots, pitch, u, boxes, scale);
    const half = (i) => (Math.max(1, boxes[i].wide * scale) * u) / 2;
    const top = (i) => bottoms[i] + (boxes[i].foot + boxes[i].tall) * u * scale;
    spots.forEach(([x, row], i) => {
      if (row === 0) return assert.equal(bottoms[i], 0);
      const under = spots.map((sp, j) => j).filter((j) => spots[j][1] < row && Math.abs(x - spots[j][0]) * pitch < half(i) + half(j) - 0.5);
      assert.ok(under.length, `${seed}: ${items[i]} has something under it`);
      const foot = bottoms[i] + boxes[i].foot * u * scale;
      assert.ok(under.some((j) => Math.abs(top(j) - foot) < 0.2), `${seed}: ${items[i]} rests on a drawing`);
      for (const j of under) assert.ok(top(j) <= foot + 0.2, `${seed}: ${items[i]}'s button over ${items[j]}'s drawing`);
    });
  }
});

// Mark's mail of 28 Dec 2026: "animal sizes bit weird: a sheep is smaller than a rabbit or hen".
test('one size table: sheep over hen and rabbit, cow over sheep; drawn among others, each animal stands at its size', () => {
  const S = ANIMAL_SIZE;
  for (const a of [...ANIMAL_IDS, 'varken']) assert.ok(S[a] > 0, `${a} in the table`);
  assert.ok(S.paard > S.koe && S.koe > S.schaap, 'horse > cow > sheep');
  for (const small of ['kip', 'konijn', 'eend', 'kat']) assert.ok(S.schaap > S[small], `sheep > ${small}`);
  assert.ok(S.hond > S.kat && S.kat >= S.kip, 'dog > cat >= hen');
  for (const [mother, young] of [['koe', 'kalf'], ['schaap', 'lam'], ['varken', 'big'], ['paard', 'veulen'], ['kip', 'kuiken'], ['eend', 'eendje']]) assert.ok(S[mother] > S[young], `${mother} > ${young}`);
  assert.deepEqual([...FARM_SET].sort(), [...ANIMAL_IDS].sort(), 'the pen\'s scale: every animal of the game');
  // in boxes of the same size on screen (xMidYMax meet), how tall each animal is drawn, as a part of its box's height
  const shown = (a, among) => {
    const [, , w, h] = animalBox(a, among).vb;
    const fr = FARM_FRAMES[a] || GARDEN_FRAMES[a];
    const k = Math.min(1 / w, 1 / h); // a square box: the drawing scaled by the tighter side
    return (fr[3] - fr[1]) * k;
  };
  const sets = [['schaap', 'konijn', 'kip'], ['koe', 'schaap', 'eend'], ['paard', 'kat', 'kip'], FARM_SET];
  for (const set of sets) {
    for (const a of set) for (const b of set) {
      if (S[a] > S[b]) assert.ok(shown(a, set) > shown(b, set), `${set}: ${a} drawn taller than ${b}`);
    }
    // same viewBox shape for all of them, so equal boxes on screen draw them at one scale; feet on the bottom
    const shapes = set.map((a) => { const [, , w, h] = animalBox(a, set).vb; return +(w / h).toFixed(4); });
    assert.equal(new Set(shapes).size, 1, `${set}: one shape of box`);
    for (const a of set) {
      const [x, y, w, h] = animalBox(a, set).vb;
      const fr = FARM_FRAMES[a] || GARDEN_FRAMES[a];
      assert.ok(x <= fr[0] && x + w >= fr[2] && y <= fr[1] && +(y + h).toFixed(6) === 2, `${a}: the whole drawing inside, feet near the bottom`);
      assert.equal(animalSvg(a, '', { among: set }).match(/viewBox="([^"]+)"/)[1], animalBox(a, set).vb.map((v) => +v.toFixed(2)).join(' '));
      assert.equal(faceSvg(a, 'happy', '', { among: set }).match(/viewBox="([^"]+)"/)[1], animalBox(a, set).vb.map((v) => +v.toFixed(2)).join(' '), `${a}: the face on the animal drawn at its size`);
    }
  }
  // alone (an end card): its own box, as before
  assert.deepEqual(animalBox('kip', ['kip']).vb, animalBox('kip').vb);
  // the glue: the buttons by the question's animals, the pen's and the big animal by the whole farm
  const src = readFileSync(new URL('../web/games/voeren/voeren.js', import.meta.url), 'utf8');
  assert.ok(src.includes("animalSvg(a, '', { among: x.options })"));
  assert.equal((src.match(/among: FARM_SET/g) || []).length, 2, '4-5\'s big animal and its face');
  assert.equal((src.match(/among: penSet\((x|q\(\))\)/g) || []).length, 2, 'the pen\'s animal and its glad face');
  assert.ok(src.includes("const penSet = (x) => (x?.kind === 'count' ? null : FARM_SET);"), '5-7: as big as the pen lets it (the heap never over its eye)');
  assert.equal((src.match(/animalBox\([^()]*(\(\))?[^()]*, (FARM_SET|penSet\(q\(\)\))\)/g) || []).length, 3, 'where the mouth and eye are: the same boxes');
  const gl = readFileSync(new URL('../web/games/geluiden/geluiden.js', import.meta.url), 'utf8');
  assert.ok(gl.includes("animalSvg(a, '', { among: q().options })"), 'Boerderijgeluiden\'s buttons by the same table');
});

// Mark's mail of 28 Dec 2026: "the inner window of feed the animal ages 5-6 crossed the roof".
test('the barn: the hayloft window wholly inside the gable, clear of the roof\'s inner line', () => {
  const svg = farmBackdropSvg();
  const gable = svg.match(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)Z" fill="#e5604d"/).slice(1).map(Number);
  const [lx, ly, ax, ay, rx] = gable;
  const win = svg.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="none" stroke="#fff6e0" stroke-width="3"\/>/).slice(1).map(Number);
  const [wx, wy, ww, wh] = win;
  const out = 1.5 + 0.9; // half the trim's line and half the gable's
  const top = wy - out;
  const half = ((ax - lx) * (top - ay)) / (ly - ay); // the gable's half width at the window's top
  assert.ok(wx - out > ax - half && wx + ww + out < ax + (rx - ax) * ((top - ay) / (ly - ay)), `the window's top corners inside the gable (${wx}..${wx + ww} at ${top}, gable ${ax - half}..${ax + half})`);
  assert.ok(wy + wh + out < ly, 'its sill above the wall');
});
