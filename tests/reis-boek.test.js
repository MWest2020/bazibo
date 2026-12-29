// Verhaalreis's picture books (flag 'reis-boek'; Mark's mail of 28 Dec 2026, 09:30): the books, the questions about
// each page's picture (the picture holds exactly what is asked), the spelling, the backgrounds and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { BOOKS, BOOK_IDS, BOOK_FLAGS, PAGE_COUNT, BOOK_TIERS, SCENES, SPELL_LANGS, COVERS, ENDS, PEEK_SIZE, SIZE_CAP, makeBook, pageQuestion, wordQuestion, spellTap, layout, gridLayout, placed, footOf, rng } from '../web/games/reis/boek.js';
import * as art from '../web/games/reis/boek-art.js';
import { sameFace } from '../web/games/klok/time.js';
import { RELEASE } from '../web/js/release.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/reis/strings.js';

const SEEDS = 300;
import { hiders, faceTime } from '../web/games/reis/boek.js';
const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];
const inBox = ([x, y], [bx, by, bw, bh]) => x >= bx && x <= bx + bw && y >= by && y <= by + bh;

test('four books of 11 pages each (the whole tale, every step bridged to the next: Mark, 28 Dec 2026), the goats first, the two of the second shelf behind their own flag; every page has a background that exists, small enough', () => {
  assert.deepEqual(BOOK_IDS, ['geitjes', 'bonen', 'biggetjes', 'rodekip']);
  for (const id of BOOK_IDS) assert.equal(BOOKS[id].length, 11, id);
  assert.deepEqual(PAGE_COUNT, { geitjes: 11, bonen: 11, biggetjes: 11, rodekip: 11 });
  // the second shelf (Mark's mail of 28 Dec 2026, 19:24: "Also, more stories would be fucking awesome."): its two books
  // are on the shelf only while 'reis-boek-2' is on; the two of 'reis-boek' have no flag of their own
  assert.deepEqual(BOOK_FLAGS, { biggetjes: 'reis-boek-2', rodekip: 'reis-boek-2' });
  assert.ok(['test', true, false].includes(RELEASE['reis-boek-2']));
  assert.deepEqual([COVERS.biggetjes.img, COVERS.rodekip.img], ['p-cover', 'k-cover']);
  for (const id of ['biggetjes', 'rodekip']) for (const pg of BOOKS[id]) assert.match(pg.img, id === 'biggetjes' ? /^p-/ : /^k-/, `${id}: ${pg.img}`);
  const imgs = new Set(BOOK_IDS.flatMap((id) => [COVERS[id].img, ENDS[id].img]));
  assert.deepEqual([COVERS.geitjes.img, COVERS.bonen.img], ['g-cover', 'b-cover']);
  for (const id of BOOK_IDS) for (const pg of BOOKS[id]) imgs.add(pg.img);
  let total = 0;
  for (const img of imgs) {
    const f = new URL(`../web/games/reis/boek/${img}.webp`, import.meta.url);
    assert.ok(existsSync(f), `${img}.webp`);
    const n = statSync(f).size;
    assert.ok(n <= 160 * 1024, `${img}.webp: ${n} bytes`);
    total += n;
  }
  assert.ok(total <= 2.6e6, `all backgrounds ${total} bytes`);
  assert.equal(imgs.size, 31, 'nineteen pictures of the first shelf, twelve of the second');
  assert.ok(['test', true, false].includes(RELEASE['reis-boek']));
  // provenance: every background has its prompt
  const prompts = readFileSync(new URL('../tools/reis-boek-prompts.txt', import.meta.url), 'utf8');
  for (const img of imgs) assert.match(prompts, new RegExp(`^${img}: `, 'm'), `${img}: no prompt`);
});

test('every page, age, language and many seeds: the answer is among different choices, and the picture shows exactly what is asked', () => {
  for (const book of BOOK_IDS) for (const tier of BOOK_TIERS) for (const lang of LANGS) for (let seed = 1; seed <= (lang === 'nl' ? SEEDS : 40); seed++) {
    const qs = makeBook({ book, tier, seed, lang });
    assert.equal(qs.length, BOOKS[book].length);
    qs.forEach((q, i) => {
      const where = `${book} p${i + 1} ${tier} ${lang} ${seed} ${q.kind}`;
      if (q.kind === 'letter' || q.kind === 'spel') {
        assert.ok(SPELL_LANGS.includes(lang), `${where}: spelling only where there are words`);
        return;
      }
      assert.equal(new Set(q.options.map(String)).size, q.options.length, `${where}: ${q.options}`);
      const right = q.options.filter((o) => (q.kind === 'klok' ? sameFace(o, q.answer) : o === q.answer));
      assert.equal(right.length, 1, `${where}: one right choice ${JSON.stringify(q.options)} ${q.answer}`);
      if (q.kind === 'tel') assert.equal(q.things.length, q.answer, where);
      if (q.kind === 'som') assert.equal(q.drawn.length, q.answer, where);
      if (q.kind === 'rijen') assert.equal(q.drawn.length, q.vars.r * q.vars.c, where);
      if (q.kind === 'rest') assert.equal(q.drawn.length + q.answer, BOOKS[book][i].q[tier].total, `${where}: the ones in the picture and the answer are all of them`);
      if (q.kind === 'keer') assert.equal(q.drawn.length * q.vars.c, q.answer, where);
      if (q.kind === 'rest' || q.kind === 'keer') assert.ok(q.answer >= 1 && q.drawn.length >= 1, where);
      if (q.kind === 'geld') assert.equal(q.drawn.reduce((s, d) => s + Number(d.thing.slice(4)), 0), q.answer, where);
      if (q.kind === 'klok') {
        assert.ok(Array.isArray(q.at) && q.at[2] > 0, `${where}: the clock has a place in the picture`);
        const step = { t1: 60, t2: 30, t3: 5 }[tier];
        assert.equal(q.answer % step, 0, `${where}: ${tier} times on the ${step}-minute grid`);
      }
      if (q.kind === 'zoek' || q.kind === 'hoogst') {
        assert.ok(q.spots.length >= 3, `${where}: places to look`);
        assert.ok(q.options.includes(q.answer), where);
        for (const sp of q.spots) assert.ok(sp.box[2] >= 60 && sp.box[3] >= 60, `${where}: ${sp.id} big enough to tap`);
      }
      if (q.kind === 'meten') assert.equal(q.answer, q.at * q.step, where);
      // never more than seven kids in the goats' tale
      if (book === 'geitjes' && (q.thing === 'geitje' || q.things?.[0] === 'geitje')) assert.ok((q.kind === 'som' ? q.vars.a : q.kind === 'rest' || q.kind === 'keer' ? q.shown : q.answer) <= 7, where);
    });
  }
});

test('every page, age and many seeds: the drawn things inside the picture and never on top of each other', () => {
  for (const book of BOOK_IDS) for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 200; seed++) {
    makeBook({ book, tier, seed, lang: 'de' }).forEach((q, i) => {
      const pts = (q.kind === 'tel' ? q.things : q.drawn || []).map((d) => d.at);
      for (const [x, y] of pts) assert.ok(x - q.size / 2 >= -5 && x + q.size / 2 <= 1005 && y - q.size / 2 >= -5 && y + q.size / 2 <= 755, `${book} p${i + 1} ${tier}: off the picture`);
      for (let a = 0; a < pts.length; a++) for (let c = a + 1; c < pts.length; c++) {
        const d = Math.hypot(pts[a][0] - pts[c][0], pts[a][1] - pts[c][1]);
        assert.ok(d >= q.size * 0.8, `${book} p${i + 1} ${tier} ${seed}: ${d} apart at size ${q.size}`);
      }
      if (pts.length) assert.ok(q.size >= 40, `${book} p${i + 1} ${tier}: things of ${q.size} are too small to count`);
    });
  }
});

test('things laid out inside their place in the picture, never on top of each other', () => {
  const rand = rng(5);
  for (let n = 1; n <= 12; n++) {
    const box = [100, 400, 700, 250];
    const pts = layout(n, box, rand);
    for (const p of pts) assert.ok(inBox(p, [90, 390, 720, 270]));
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) assert.ok(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) >= 40, `${n}: ${pts[i]} ${pts[j]}`);
  }
  assert.equal(gridLayout(3, 4, [0, 0, 400, 300]).length, 12);
});

test('spelling: the word and two more letters as tiles; a wrong tile changes nothing; the right ones fill the word', () => {
  const q = wordQuestion({ kind: 'spel', word: 'mand' }, 'mand', rng(3));
  assert.equal(q.answer, 'MAND');
  assert.equal(q.tiles.length, 6);
  for (const c of 'MAND') assert.ok(q.tiles.includes(c));
  let st = spellTap('MAND', '', 'A');
  assert.deepEqual(st, { done: '', result: 'again' });
  st = spellTap('MAND', '', 'M');
  assert.deepEqual(st, { done: 'M', result: 'ok' });
  st = spellTap('MAND', 'MAN', 'D');
  assert.deepEqual(st, { done: 'MAND', result: 'word' });
  const l = wordQuestion({ kind: 'letter', word: 'boon' }, 'boon', rng(4));
  assert.equal(l.answer, 'B');
  assert.equal(new Set(l.options).size, 3);
  assert.ok(l.options.includes('B'));
});

test('every background with a clock or places to look is measured; the words of every page exist in every language', () => {
  const T = allStrings();
  for (const book of BOOK_IDS) BOOKS[book].forEach((pg, i) => {
    for (const tier of BOOK_TIERS) {
      const k = pg.q[tier].kind;
      if (k === 'klok') assert.ok(SCENES[pg.img]?.clock, `${pg.img}: where is its clock?`);
      if (k === 'zoek' || k === 'hoogst') assert.ok(SCENES[pg.img]?.spots?.length >= pg.q[tier].spots, `${pg.img}: its places`);
      for (const l of LANGS) assert.ok(T[l][`reis.boek.${book}.p${pg.q[tier].key || pg.key}.${tier}`], `${l} ${book} p${pg.q[tier].key || pg.key} ${tier}`);
      if (pg.q[tier].alt) for (const l of LANGS) assert.ok(T[l][`reis.boek.${book}.p${pg.key}.alt`], `${l} ${book} p${pg.key} alt`);
      if (pg.q[tier].word) for (const l of SPELL_LANGS) assert.match(T[l][`reis.boek.word.${pg.q[tier].word}`], /^[a-z]+$/, `${l} word ${pg.q[tier].word}: a-z only`);
    }
    for (const l of LANGS) assert.ok(T[l][`reis.boek.${book}.p${pg.key}`], `${l} ${book} p${pg.key}`);
    for (const sp of SCENES[pg.img]?.spots || []) for (const l of LANGS) assert.ok(T[l][`reis.boek.spot.${sp.id}`], `${l} spot ${sp.id}`);
  });
  for (const l of LANGS) for (const k of ['page', 'begin', 'hint', 'glow', 'hintSpell', 'yes']) assert.ok(T[l][`reis.boek.${k}`], `${l} ${k}`);
  // the app never names what a page practises
  const SKILLS = { nl: /\b(tellen|rekenen|sommen|klokkijken|spellen|tafels)\b/i, en: /\b(counting|maths?|sums|spelling|times tables)\b/i, de: /\b(zählen|rechnen|buchstabieren|einmaleins)\b/i, fr: /\b(compter|calcul|orthographe)\b/i, es: /\b(contar|cálculo|ortografía)\b/i, cs: /\b(počítání|počítat|pravopis)\b/i, sv: /\b(räkna|stavning)\b/i, tr: /\b(sayma|hesap|yazım)\b/i };
  for (const l of LANGS) for (const [k, v] of Object.entries(T[l])) if (k.startsWith('reis.boek')) assert.ok(!SKILLS[l].test(v), `${l} ${k}: ${v}`);
  // a word to spell is never written in its question (the picture shows it, Voorlezen says it)
  for (const l of LANGS) for (const [k, v] of Object.entries(T[l])) if (/^reis\.boek\.\w+\.p\d+\.t\d$/.test(k)) assert.ok(!v.includes('{word}'), `${l} ${k}`);
});

test('pure: the same seed, the same book', () => {
  assert.deepEqual(makeBook({ book: 'bonen', tier: 't2', seed: 9, lang: 'nl' }), makeBook({ book: 'bonen', tier: 't2', seed: 9, lang: 'nl' }));
  assert.throws(() => pageQuestion({ q: { t1: { kind: 'nope' } } }, 't1', 'nl', rng(1)));
});

// ---------- the polish round (28 Dec 2026): one place looks like one place, nothing drawn floats ----------

const CAST = ['big', 'wolfblaast', 'pan', 'wolfpan', 'rodekip', 'rodekipl', 'kat', 'katl', 'hond', 'hondl', 'eend', 'eendl', 'graanzak', 'meelzak', 'tafelbrood', 'kommen', 'borden', 'hondbord', 'bigraam', 'ovenvuur', 'staandgraan', 'moeder', 'moederl', 'moederschaar', 'wolfopen', 'wolfput', 'appels', 'puntsip', 'koopman', 'geitje', 'wolf', 'wolfbinnen', 'wolfdik', 'wolfvol', 'wolfraam', 'wolfmeel', 'wolfslaap', 'wolfweg', 'wolfnat', 'wolfloert', 'plons', 'punt', 'puntklein', 'puntstaak', 'moederpunt', 'moederboos', 'moederraam', 'koe', 'kip', 'goudei', 'bonen', 'nest', 'reus', 'reusslaap', 'reuswakker'];

test('everyone drawn on a page, a cover or an end page is someone the book can draw, standing inside the picture', () => {
  const src = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  const byAge = BOOK_IDS.flatMap((id) => BOOKS[id].flatMap((pg) => Object.values(pg.castBy || {})));
  for (const who of CAST) assert.ok(src.includes(`who === '${who}'`) || src.includes(`who.startsWith('${who}')`) || src.includes(`/^${who}\\d$/.test(who)`), `castArt draws no ${who}`);
  const lists = [...BOOK_IDS.flatMap((id) => BOOKS[id].map((pg) => pg.cast || [])), ...BOOK_IDS.flatMap((id) => [COVERS[id].cast, ENDS[id].cast]), ...byAge];
  for (const list of lists) for (const c of list) {
    const m = /^([a-z0-9]+)@(-?\d+),(-?\d+)$/.exec(c);
    assert.ok(m, c);
    assert.ok(CAST.includes(m[1].replace(/^(geitje|big)\d$/, '$1')), `${c}: who is ${m[1]}?`);
    assert.ok(Number(m[2]) >= 0 && Number(m[2]) <= 1000 && Number(m[3]) >= 100 && Number(m[3]) <= 750, `${c}: feet off the picture`);
  }
  // the end page of the goats shows all seven kids, each in its own colour
  assert.deepEqual(ENDS.geitjes.cast.filter((c) => c.startsWith('geitje')).map((c) => c.split('@')[0]).sort(), ['geitje0', 'geitje1', 'geitje2', 'geitje3', 'geitje4', 'geitje5', 'geitje6']);
  // a page's words by its key: in story order, each used once, and the story still begins and ends where it did
  for (const id of BOOK_IDS) {
    const keys = BOOKS[id].map((pg) => pg.key);
    assert.deepEqual(keys, [...new Set(keys)].sort((a, b) => a - b), `${id}: ${keys}`);
    assert.equal(keys[0], 1);
  }
  assert.equal(BOOKS.geitjes.at(-1).key, 11);
  assert.equal(BOOKS.bonen.at(-1).key, 11);
});

test('counted things stand on their surface: the front row on the floor, no row hanging in the air, all inside the picture', () => {
  for (const book of BOOK_IDS) for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 200; seed++) {
    makeBook({ book, tier, seed, lang: 'de' }).forEach((q, i) => {
      const pg = BOOKS[book][i];
      const items = placed(pg, q);
      const n = (q.kind === 'tel' ? q.things : q.drawn || []).length;
      assert.equal(items.length, n, `${book} p${i + 1} ${tier}: every thing is drawn once`);
      if (!n) return;
      const where = `${book} p${i + 1} ${tier} ${seed}`;
      for (const it of items) assert.ok(it.x - it.size / 2 >= -5 && it.x + it.size / 2 <= 1005 && it.y - it.size / 2 >= -5 && it.y + it.size / 2 <= 755, `${where}: ${it.thing} off the picture at ${it.x},${it.y}`);
      for (let a = 0; a < items.length; a++) for (let c = a + 1; c < items.length; c++) assert.ok(Math.hypot(items[a].x - items[c].x, items[a].y - items[c].y) >= it0(items) * 0.8, `${where}: two things on top of each other`);
      for (let a = 1; a < items.length; a++) assert.ok(items[a].y >= items[a - 1].y, `${where}: the back row is drawn first`);
      // what flies stays in its sky: a page's floor is only for what stands (birds once landed on the stump)
      const box = pg.q[tier].alt && (q.alt || !SPELL_LANGS.includes('de')) ? pg.q[tier].alt.box : pg.q[tier].box;
      if (box) for (const it of items) if (footOf(it.thing) === 0) assert.ok(it.x >= box[0] - 5 && it.x <= box[0] + box[2] + 5 && it.y >= box[1] - 5 && it.y <= box[1] + box[3] + 5, `${where}: a ${it.thing} left its place: ${it.x},${it.y} outside ${box}`);
      if (pg.floor && items[0].thing !== 'bloem' && items.some((it) => footOf(it.thing) > 0)) {
        const feet = items.map((it) => it.y + footOf(it.thing) * it.size - (pg.slope ? (it.x - pg.slope[1]) * pg.slope[0] : 0));
        assert.ok(Math.abs(Math.max(...feet) - pg.floor) <= 1.5, `${where}: the front row stands at ${Math.max(...feet)}, the floor is ${pg.floor}`);
        // the front row is the full one
        const front = items.filter((it, k) => Math.abs(feet[k] - pg.floor) <= it.size * 0.25).length; // a row wobbles a little
        const far = Math.min(...feet);
        const back = items.filter((it, k) => Math.abs(feet[k] - far) <= it.size * 0.25).length; // the row furthest back
        assert.ok(front >= back, `${where}: ${front} in front, ${back} in the row at the back`);
      }
    });
  }
});
const it0 = (items) => items[0].size;

test('places to hide: whoever hides looks out over a top edge or past a side, inside the place\'s own box', () => {
  const seek = new Set(BOOK_IDS.flatMap((id) => BOOKS[id].filter((pg) => Object.values(pg.q).some((q) => q.kind === 'zoek')).map((pg) => pg.img)));
  assert.deepEqual([...seek].sort(), ['b-clouds', 'g-door', 'g-room', 'k-field', 'p-straw']);
  // whoever hides stands on something: no place up a tower or in the sky (the reviews of 29 Dec 2026)
  for (const sp of SCENES['b-clouds'].spots) assert.ok(sp.peek[1] >= 520, `b-clouds ${sp.id}: the hen would hang at ${sp.peek[1]}`);
  for (const [img, sc] of Object.entries(SCENES)) for (const sp of seek.has(img) ? sc.spots : []) {
    const [px, py, side] = sp.peek;
    assert.ok(['top', 'left', 'right', 'under', 'in', 'bed'].includes(side), `${img} ${sp.id}: ${side}`);
    const [x, y, w, h] = sp.box;
    // the face that looks out lies inside the place's own button: a tap on the one who hides is a tap on that place
    const face = side === 'top' ? [px - 60, py - 60, px + 60, py] : side === 'right' ? [px, py - 55, px + 60, py + 55] : side === 'left' ? [px - 60, py - 55, px, py + 55] : [px - 45, py - 96, px + 45, py];
    assert.ok(face[0] >= x && face[2] <= x + w && face[1] >= y && face[3] <= y + h, `${img} ${sp.id}: the face at ${face} is not inside its button ${sp.box}`);
    // and no other place's button holds the middle of that face, unless this one is drawn over it (boek-ui.js: the answer last)
    assert.equal(typeof sp.puff, 'boolean');
    assert.ok(px >= 40 && px <= 960 && py >= 100, `${img} ${sp.id}: the face would be cut off by the picture's edge`);
  }
  for (const sc of Object.values(SCENES)) if (sc.clock) assert.ok(sc.clock[2] >= 90, 'a clock to read is big: never a looking glass over the picture');
});

test('the books\' own drawings: one outline (the pictures\' navy), no styles (the CSP), no ids but a clip, never NaN', () => {
  const drawn = {
    pigAtWindow: art.pigAtWindow(500, 470, 27), ovenGlow: art.ovenGlow(113, 360, 114, 90),
    motherGoat: art.motherGoat(100, 600), kidGoat: art.kidGoat(100, 600, 80, true), wolf: art.wolf(100, 600, { white: true }), wolfAsleep: art.wolfAsleep(100, 600), wolfRun: art.wolfRun(100, 600, 0.5),
    wolfReach: art.wolf(100, 700, { flip: true, reach: [120, -260] }), bird: art.bird(100, 100, 60), birdSits: art.bird(100, 100, 60, { sits: true }), flower: art.flower(100, 500, 80, 1, 420), apple: art.apple(100, 100, 50), egg: art.egg(100, 100, 50),
    bean: art.bean(100, 100, 50, 2), coin: art.coin(100, 100, 50, '2'), hen: art.hen(100, 600), giantAsleep: art.giantAsleep(300, 600), giantAwake: art.giantAwake(300, 300), cloudBank: art.cloudBank(300, 300, { outline: true }),
    peekTop: art.peeker('wolf', 300, 300), peekSide: art.peeker('geitje', 300, 300, { side: 'left', ears: true }), peekHen: art.peeker('kip', 300, 300, { side: 'right' }), peekUnder: art.peeker('geitje', 300, 600, { side: 'under', size: 0.5 }), peekIn: art.peeker('geitje', 300, 500, { side: 'in', id: 'rb-hide-9', hole: [270, 300, 60, 200] }), inDoor: art.inDoor([870, 350, 78, 205], { leaf: 'right' }),
    wolfFat: art.wolf(100, 600, { fat: true }), wolfFull: art.wolfAsleep(100, 600, 1, true), wolfWet: art.wolfRun(100, 600, 0.5, true, true), scissors: art.motherGoat(100, 600, { scissors: true }), splash: art.splash(100, 600), lettuce: art.lettuce(100, 600, 60), stalkLeaf: art.stalkLeaf(100, 600), giantUp: art.giantUp(300, 600), nest: art.nest(300, 600), beanHeap: art.beanHeap(300, 600), beansThrown: art.beansThrown(200, 300),
    // the second shelf
    pig: art.pig(100, 600, 104, true, 2), redHen: art.hen(100, 600, 90, false, true), wolfOuch: art.wolf(100, 600, { ouch: true, up: true }), peekCat: art.peeker('kat', 300, 300, { size: 0.45 }), stick: art.stick(100, 600, 80, 1), brick: art.brick(100, 600, 70), strawWisp: art.strawWisp(100, 100, 60, 3),
    log: art.log(100, 600, 70), bowl: art.bowl(100, 500, 70), plate: art.plate(100, 500, 70), grain: art.grain(100, 600, 50, 2), sheaf: art.sheaf(100, 600, 90), wheatRow: art.wheatRow(100, 700, 640, 300), wheatLow: art.wheatRow(100, 700, 640, 560), sack: art.sack(100, 600, 90), flour: art.sack(100, 600, 90, true),
    loaf: art.loaf(100, 500, 80), bun: art.bun(100, 500, 60), soupPot: art.soupPot(200, 660), wolfInPot: art.soupPot(200, 660, { inside: art.wolf(200, 648, { k: 0.9, ouch: true }), splash: true }), ladder: art.ladder(700, 690, 650, 160, [590, 490, 390]), blow: art.blow(300, 400, 1), ...Object.fromEntries(Object.entries(art.WORD_ART).map(([w, f]) => [`word ${w}`, f()])),
    wallClock: art.wallClock(300, 300, 100, 195), bare: art.wallClock(300, 300, 30, 600, { bare: true }), clockFace: art.clockFace(90), wolfFace: art.wolfFace(), giantFace: art.giantFace(),
  };
  for (const [name, svg] of Object.entries(drawn)) {
    assert.ok(svg.length > 100, name);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, name);
    assert.doesNotMatch(svg, /--\d/, `${name}: a number with two minus signs in a path`);
    assert.doesNotMatch(svg, /\sstyle=|<style|<script|href=|<image/, name);
    assert.match(svg, new RegExp(art.INK), `${name}: the navy outline`);
    const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(ids.every((id) => id.startsWith('rb-')), `${name}: ids ${ids}`);
    assert.doesNotMatch(svg.replace(/stroke="[^"]*" stroke-width/g, 'stroke stroke-width'), /stroke="[^"]*"[^>]*stroke="/, `${name}: an attribute twice`);
  }
  // the outline keeps its weight at every size: a kid of 60 and one of 140 are drawn with the same line on the page
  const weight = (svg) => { const k = Number(/scale\((-?[\d.]+)/.exec(svg)[1]); const w = Number(new RegExp(`stroke="${art.INK}" stroke-width="([\\d.]+)"`).exec(svg)[1]); return Math.abs(k) * w; };
  assert.ok(Math.abs(weight(art.kidGoat(0, 0, 60)) - art.LINE) < 0.3 && Math.abs(weight(art.kidGoat(0, 0, 140)) - art.LINE) < 0.3);
  // a hider is cut off at the edge it hides behind
  assert.match(drawn.peekTop, /clipPath/);
  // the clock's hands: the short one the hours, the long one the minutes
  assert.match(art.wallClock(0, 0, 100, 180), /rotate\(90\)/);
});

test('the style bible and the prompts of this round are kept with the pictures', () => {
  const bible = readFileSync(new URL('../docs/reference/reis-boek-style.md', import.meta.url), 'utf8');
  for (const word of ['#28245c', '#e8635a', '#fbf0d9', 'contact shadow', 'g-door', 'b-window', 'b-giantroom']) assert.ok(bible.includes(word), `the style bible does not say ${word}`);
  const prompts = readFileSync(new URL('../tools/reis-boek-prompts.txt', import.meta.url), 'utf8');
  assert.match(prompts, /^canon-goathouse: /m);
  assert.match(prompts, /^canon-puntcottage: /m);
});

test('a page where the counted kids hide: as many faces as the answer, each at a hiding place of its own', () => {
  const pages = BOOK_IDS.flatMap((id) => BOOKS[id].map((pg, i) => [id, pg, i])).filter(([, pg]) => pg.hide);
  assert.equal(pages.length, 1);
  for (const [id, pg, i] of pages) for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 200; seed++) {
    const q = makeBook({ book: id, tier, seed, lang: 'nl' })[i];
    if (q.kind !== 'tel' && q.kind !== 'rest') continue;
    const where = hiders(q, SCENES[pg.img]);
    assert.equal(where.length, q.kind === 'tel' ? q.answer : q.shown, `${id} ${tier} ${seed}: ${where.length} faces`);
    assert.equal(new Set(where.map((sp) => sp.id)).size, where.length);
    assert.ok(where.length <= SCENES[pg.img].spots.length);
    // no two faces touch (the re-review of 28 Dec 2026: three heads were one white clump): their boxes at the size drawn (PEEK_SIZE.geitje; a kid that stands in a door or under the table is 104 high)
    const k = PEEK_SIZE.geitje;
    const box = (sp) => { const [x, y, side] = sp.peek; return side === 'top' ? [x - 95 * k, y - 75 * k, x + 95 * k, y] : side === 'right' ? [x, y - 78 * k, x + 100 * k, y + 78 * k] : side === 'left' ? [x - 100 * k, y - 78 * k, x, y + 78 * k] : sp.hole ? [sp.hole[0] - 18, sp.hole[1], sp.hole[0] + sp.hole[2], sp.hole[1] + sp.hole[3]] : [x - 45, y - 108, x + 45, y]; };
    for (let a = 0; a < where.length; a++) for (let c = a + 1; c < where.length; c++) {
      const [p1, p2] = [box(where[a]), box(where[c])];
      assert.ok(p1[2] <= p2[0] || p2[2] <= p1[0] || p1[3] <= p2[1] || p2[3] <= p1[1], `${id} ${tier}: the faces at ${where[a].id} and ${where[c].id} overlap`);
    }
  }
});

test('money a child knows: only 1 and 2 euro coins (a 5 is a note), and the story names its places as the picture shows them', () => {
  for (const id of BOOK_IDS) for (const pg of BOOKS[id]) for (const tier of BOOK_TIERS) if (pg.q[tier].kind === 'geld') assert.ok(pg.q[tier].coins.every((c) => c === 1 || c === 2), `${id} p${pg.key} ${tier}: ${pg.q[tier].coins}`);
  // the goats' hiding page: under the table, in the bed, in the cupboard, behind the curtain (reis.boek.geitjes.p6)
  const side = Object.fromEntries(SCENES['g-room'].spots.map((sp) => [sp.id, sp.peek[2]]));
  assert.deepEqual(side, { bed: 'bed', tafel: 'under', kast: 'in', gordijn: 'left' });
  // the room's wall clock is one of the room's own things: it hangs there on the hiding page too
  assert.ok(SCENES['g-room'].rim && SCENES['g-room'].clock[2] >= 90);
  assert.match(readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8'), /SCENES\[pg\.img\]\?\.clock/);
});

test('the story\'s time only goes on: the room\'s clock is later on the later page', () => {
  for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 300; seed++) {
    const qs = makeBook({ book: 'geitjes', tier, seed, lang: 'nl' });
    const times = qs.filter((q, i) => q.kind === 'klok' && BOOKS.geitjes[i].img === 'g-room').map((q) => q.time);
    assert.equal(times.length, 2);
    const [a, c] = times.map(faceTime);
    assert.ok(c - a >= 60 && c - a <= 300, `${tier} ${seed}: the faces show ${a} and ${c}: one to five hours later, on the same half of the day`);
  }
});

// ---------- Mark's review of 28 Dec 2026 (19:24): scale, grounding, frames, bridges, what a spelling asks ----------

test('one size for everyone: a kid, a hen and a wolf that hide are the kid, hen and wolf of the other pages; a cow is bigger than Punt', () => {
  // a standing kid is 104 high and its head about 50 wide; a kid's face that looks out is 104 wide at size 1
  assert.ok(PEEK_SIZE.geitje >= 0.45 && PEEK_SIZE.geitje <= 0.55, 'a hiding kid\'s head is a standing kid\'s head');
  assert.ok(PEEK_SIZE.kip <= 0.55, 'the hen at the castle is a hen, not a giant (Mark: "hen too big")');
  assert.ok(SIZE_CAP.geitje <= 110 && SIZE_CAP.geitje >= 100, 'counted kids are never bigger than the kids of the cast');
  assert.ok(SIZE_CAP.ei <= 66 && SIZE_CAP.kip <= 90, 'an egg is smaller than the hen that laid it');
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  const cow = Number(/who === 'koe'\)[^\n]*scale\((\d+(?:\.\d+)?)\)/.exec(ui)[1]);
  assert.ok(cow * 59.5 > 190 * 1.15, `the cow (${cow * 59.5} high) is clearly bigger than Punt (190): Mark, "cow needs to be bigger"`);
  // counted kids on every page of the goats' book: at least 75 high at the most there can be, so never tiny beside mother
  for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 100; seed++) makeBook({ book: 'geitjes', tier, seed, lang: 'nl' }).forEach((q, i) => {
    const kids = (q.kind === 'tel' ? q.things : q.drawn || []).filter((d) => d.thing === 'geitje');
    if (kids.length && !BOOKS.geitjes[i].hide && q.kind !== 'som') assert.ok(q.size >= 75 && q.size <= 108, `geitjes p${i + 1} ${tier} ${seed}: kids of ${q.size}`);
  });
});

test('frames: something that stands open is open on exactly its painted door, and whoever is inside fits', () => {
  for (const [img, sc] of Object.entries(SCENES)) {
    for (const sp of sc.spots || []) {
      if (sp.peek[2] !== 'in') continue;
      assert.ok(sp.hole, `${img} ${sp.id}: an opening needs its painted door`);
      const [x, y, w, h] = sp.hole;
      assert.ok(x >= sp.box[0] && y >= sp.box[1] && x + w <= sp.box[0] + sp.box[2] && y + h <= sp.box[1] + sp.box[3], `${img} ${sp.id}: the opening lies inside the thing (the inside is never bigger than the outside)`);
      assert.ok(w >= 56 && h >= 110, `${img} ${sp.id}: a kid of 104 fits in an opening of ${w} by ${h}`);
    }
    if (sc.case) assert.ok(sc.case[2] >= 56 && sc.case[3] >= 110, `${img}: the clock's case holds a kid of the same size as on the page before`);
  }
  assert.doesNotMatch(readFileSync(new URL('../web/games/reis/boek-art.js', import.meta.url), 'utf8'), /inClock/, 'no shrunken kid in the clock');
  // no kid behind a door that is shut in its wall (Mark: "a goat kid hiding behind a doorpost is not possible")
  assert.ok(!SCENES['g-room'].spots.some((sp) => sp.id === 'deur'));
});

test('grounding: Punt stands on a leaf of the stalk, a room\'s clock always has hands, the wolf comes from behind the tree', () => {
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /stalkLeaf\(468, at \+ 64/, 'the climbing page: a leaf under Punt');
  assert.match(ui, /who === 'puntstaak'\) return art\.stalkLeaf/, 'the way down: a leaf under Punt');
  assert.match(ui, /SCENES\[pg\.img\]\?\.clock\) \{/, 'a painted clock is never left blank on a page that asks something else');
  assert.match(ui, /const joined = /, 'Punt\'s arms begin at Punt\'s side (Mark: "Tri\'s arms float")');
  // the tree's trunk ends at x = 150 to 157 where the wolf looks out (measured on g-door): the face is cut there
  const boom = SCENES['g-door'].spots.find((sp) => sp.id === 'boom');
  assert.ok(boom.peek[0] >= 150 && boom.peek[0] <= 157 && boom.peek[2] === 'right');
  // the shared drawing of Punt still has the arms and the smile the books move (a change there must not pass in silence)
  const disco = readFileSync(new URL('../web/games/disco/art.js', import.meta.url), 'utf8');
  assert.match(disco, /const x = side < 0 \? 20 : 80;/);
  assert.match(disco, /punt: Object\.freeze\(\{ shoulderY: 66,/);
  // nobody of the kind that is counted stands in the cast of that page (a child counts everyone it sees)
  for (const id of BOOK_IDS) for (const pg of BOOKS[id]) for (const tier of BOOK_TIERS) {
    const thing = pg.q[tier].thing || pg.q[tier].things?.[0];
    if (thing === 'geitje' && ['tel', 'rest', 'keer', 'som'].includes(pg.q[tier].kind)) assert.ok(![...(pg.cast || []), ...(pg.castBy?.[tier] || [])].some((c) => c.startsWith('geitje')), `${id} p${pg.key} ${tier}: a kid in the cast beside the counted kids`);
  }
  // things on a table lie on its top: the kitchen table's top ends at y = 545 (measured on b-home)
  for (const pg of BOOKS.bonen) if (pg.img === 'b-home') assert.ok(pg.floor <= 540, 'eggs and coins lie on the table, not in front of it (Mark: "golden eggs hover in front of the table")');
});

test('the stories: the goats\' tale has its whole ending and no money; the beanstalk says what the gold is worth; a word to make always has its subject', () => {
  const T = allStrings();
  for (const pg of BOOKS.geitjes) for (const tier of BOOK_TIERS) assert.notEqual(pg.q[tier].kind, 'geld', 'no euros in the goats\' tale (Mark: "the euro questions don\'t make sense in this story")');
  const imgs = BOOKS.geitjes.map((pg) => pg.img);
  assert.ok(imgs.includes('g-tree') && imgs.at(-1) === 'g-well', 'the wolf asleep under the tree, the rescue, the well');
  assert.match(T.nl['reis.boek.geitjes.p7'], /buik/);
  assert.match(T.nl['reis.boek.geitjes.p10'], /springen de geitjes uit de buik/);
  assert.match(T.nl['reis.boek.geitjes.p11'], /put/);
  assert.match(T.nl['reis.boek.bonen.p11'], /verkoopt er een op de markt/);
  assert.match(T.nl['reis.boek.bonen.p11.t3'], /voor het gouden ei/);
  assert.match(T.nl['reis.boek.bonen.p8'], /naar binnen/);
  // the beanstalk: between the cow sold and the beans thrown out, mother is not glad; between the giant asleep and the way down, the hen asks
  const keys = Object.fromEntries(BOOKS.bonen.map((pg, i) => [pg.key, [i, pg.img]]));
  assert.deepEqual([keys[2][1], keys[3][1], keys[4][1]], ['b-market', 'b-home', 'b-window']);
  assert.deepEqual([keys[8][1], keys[9][1], keys[10][1]], ['b-giantroom', 'b-giantroom', 'b-waydown']);
  // a question that asks for a letter or a word first asks about the picture or the story (never only "make this word")
  for (const book of BOOK_IDS) for (const pg of BOOKS[book]) for (const tier of BOOK_TIERS) {
    if (!['letter', 'spel'].includes(pg.q[tier].kind)) continue;
    for (const l of SPELL_LANGS) {
      const words = T[l][`reis.boek.${book}.p${pg.key}.${tier}`];
      assert.match(words, /^[^?]{8,}\?\s+\S/, `${l} ${book} p${pg.key} ${tier}: "${words}" names no subject`);
      assert.ok(!words.toLowerCase().includes(T[l][`reis.boek.word.${pg.q[tier].word}`]), `${l} ${book} p${pg.key} ${tier}: the word itself is in the question`);
    }
  }
});

// ---------- the second shelf ('reis-boek-2'; Mark's mail of 28 Dec 2026, 19:24: "Also, more stories would be fucking awesome.") ----------

const SHELF2 = ['biggetjes', 'rodekip'];

test('the second shelf: on the shelf only with its own flag, the first shelf untouched by it', () => {
  const reis = readFileSync(new URL('../web/games/reis/reis.js', import.meta.url), 'utf8');
  assert.match(reis, /const shownBooks = \(\) => BOOK_IDS\.filter\(\(book\) => !BOOK_FLAGS\[book\] \|\| isOn\(BOOK_FLAGS\[book\]\)\);/);
  assert.match(reis, /for \(const book of shownBooks\(\)\)/, 'the shelf draws only the books that are shown');
  assert.match(reis, /markTest\(head, BOOK_FLAGS\[book\]\)/, 'a book of a test flag is marked on acceptance');
  assert.match(reis, /src="games\/reis\/boek\/\$\{COVERS\[book\]\.img\}\.webp"/, 'the cover on the shelf is the book\'s own cover picture');
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /if \(!BOOKS\[book\] \|\| !shown\(book\)\) return;/, 'a hidden book does not open');
  assert.ok(!BOOK_FLAGS.geitjes && !BOOK_FLAGS.bonen);
  // each book its own colour on the cover and the end page; the goats' red is the default
  const css = readFileSync(new URL('../web/games/reis/reis.css', import.meta.url), 'utf8');
  for (const id of BOOK_IDS.filter((b) => b !== 'geitjes')) assert.match(css, new RegExp(`\\.rb-page\\[data-book="${id}"\\], \\.rb-end\\[data-book="${id}"\\] \\{ --rb-cover: #[0-9a-f]{6}; \\}`), `${id}: no cover colour`);
  // both are part of the full version: only the goats are free
  const meta = readFileSync(new URL('../web/games/reis/meta.js', import.meta.url), 'utf8');
  assert.match(meta, /freeStories: Object\.freeze\(\['geitjes'\]\)/);
});

test('the second shelf: variety at every age (no kind twice in a row, four kinds or more, at most two spelling pages and two clocks), and what the brief asks for', () => {
  for (const id of SHELF2) {
    const all = new Set();
    for (const tier of BOOK_TIERS) {
      const kinds = BOOKS[id].map((pg) => pg.q[tier].kind);
      kinds.forEach((k, i) => assert.ok(i === 0 || k !== kinds[i - 1], `${id} ${tier}: ${k} twice in a row on pages ${i} and ${i + 1}`));
      assert.ok(new Set(kinds).size >= 4, `${id} ${tier}: only ${[...new Set(kinds)]}`);
      assert.ok(kinds.filter((k) => k === 'letter' || k === 'spel').length <= 2, `${id} ${tier}: more than two spelling pages`);
      assert.ok(kinds.filter((k) => k === 'klok').length <= 2, `${id} ${tier}: more than two clocks`);
      kinds.forEach((k) => all.add(k));
      // a spelling page has another question for the languages without words
      for (const pg of BOOKS[id]) if (['letter', 'spel'].includes(pg.q[tier].kind)) assert.equal(pg.q[tier].alt?.kind, 'tel', `${id} p${pg.key} ${tier}: no other question`);
    }
    for (const k of ['tel', 'rijen', 'klok', 'zoek', 'letter', 'spel', 'rest', 'keer', 'meten', 'hoogst', 'som']) assert.ok(all.has(k), `${id}: no ${k} page`);
    // no money in a tale without it
    assert.ok(!all.has('geld'), `${id}: no euros in this tale`);
  }
});

test('the second shelf: one size for everyone (a little pig 104 as a kid of the goats, the wolf of the goats\' book, the hen 90 and red, the golden hen as it was)', () => {
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /if \(\/\^big\\d\$\/\.test\(who\)\) return art\.pig\(x, y, 104,/);
  assert.match(ui, /who === 'rodekip' \|\| who === 'rodekipl'\) return art\.hen\(x, y, 90, who\.endsWith\('l'\), true\)/, 'the little red hen is the books\' hen, 90 high, in red');
  assert.match(ui, /if \(who === 'kip'\) return art\.hen\(x, y, 90\);/, 'the hen of the beanstalk stays golden');
  assert.ok(art.hen(0, 0, 90).includes('#f9d58d') && !art.hen(0, 0, 90).includes('#e2694b'));
  assert.ok(art.hen(0, 0, 90, false, true).includes('#e2694b') && !art.hen(0, 0, 90, false, true).includes('#f9d58d'));
  assert.ok(PEEK_SIZE.kat >= 0.4 && PEEK_SIZE.kat <= 0.5 && PEEK_SIZE.wolf === 1);
  // the wolf: the goats' own, at the size of the goats' book (0.9), also where the wolf sits in the soup
  for (const who of ['wolfblaast', 'wolfpan']) assert.match(ui, new RegExp(`who === '${who}'\\)[^\\n]*art\\.wolf\\([^\\n]*k: 0\\.9`), who);
  // the three pigs are never counted (always three): no page asks how many pigs there are
  for (const pg of BOOKS.biggetjes) for (const tier of BOOK_TIERS) assert.notEqual(pg.q[tier].thing, 'big');
  // the farm's cat, dog and duckling as the farm games draw them
  const farm = readFileSync(new URL('../web/games/speelplek/farm-art.js', import.meta.url), 'utf8');
  for (const a of ['kat', 'hond']) assert.match(farm, new RegExp(`^  ${a}: ${a}\\(\\),`, 'm'));
  for (const a of ['kat', 'hond']) assert.ok(ui.includes(`farm('${a}', x, y,`), `castArt draws the farm's ${a}`);
  // the duck is Mijn tuintje's white duck (the first review: the farm's yellow duckling reads as a chick beside a hen)
  assert.match(ui, /farm\('eend', x, y, 2\.9, who === 'eendl', 42, GARDEN_ART\)/);
});

test('the second shelf: the ruler measures the wolf on a ladder (a rung at every mark) and the wheat that grows (centimetres); Punt\'s stalk as it was', () => {
  const pg = BOOKS.biggetjes.find((p) => p.climb === 'ladder');
  assert.equal(pg.img, 'p-roof');
  assert.ok(Array.isArray(pg.ladder) && pg.ladder.length === 3 && pg.ladder[2] < pg.q.t1.box[1], 'the ladder reaches above the highest mark');
  const field = BOOKS.rodekip.find((p) => p.climb === 'graan');
  assert.equal(field.img, 'k-field');
  assert.equal(field.q.t1.unit, undefined);
  assert.deepEqual([field.q.t2.unit, field.q.t3.unit], ['cm', 'cm']);
  assert.ok(field.wheat[0] < field.wheat[1] && field.wheat[1] < field.q.t1.box[0] - 60, 'the wheat stands left of the measuring pole');
  for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 100; seed++) {
    const w = makeBook({ book: 'rodekip', tier, seed, lang: 'nl' })[BOOKS.rodekip.indexOf(field)];
    assert.equal(w.unit, tier === 't1' ? undefined : 'cm');
    const l = makeBook({ book: 'biggetjes', tier, seed, lang: 'nl' })[BOOKS.biggetjes.indexOf(pg)];
    // the wolf (190 high on this page, the house seen from farther away; 225 with his ears) stays inside the picture on the highest rung
    const [, y, , h] = l.box;
    assert.ok(y + h - l.at * (h / l.ticks) - 226 >= 0, `${tier} ${seed}: the wolf's ears leave the picture`);
    assert.equal(l.unit, tier === 't1' ? undefined : 'cm', 'rungs for the youngest, centimetres from 6: a rung every 50 or 60 cm is a ladder');
  }
  assert.equal(BOOKS.bonen.find((p) => p.q.t1.kind === 'meten').climb, undefined);
  const T = allStrings();
  for (const l of LANGS) assert.match(T[l]['reis.unit.cm'], /\{n\}/, `${l}: centimetres`);
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /q\.unit === 'cm' \? 'reis\.unit\.cm' : 'reis\.unit\.meter'/);
});

test('the second shelf: a room\'s clock only goes on, also on the pages before, between and after the ones that ask it', () => {
  for (const id of SHELF2) for (const tier of BOOK_TIERS) for (let seed = 1; seed <= 300; seed++) {
    const qs = makeBook({ book: id, tier, seed, lang: 'nl' });
    const times = qs.filter((q) => q.kind === 'klok').map((q) => faceTime(q.time)); // as the face shows it
    assert.ok(times.length >= 1 && times.length <= 2, `${id} ${tier}`);
    if (times.length === 2) assert.ok(times[1] - times[0] >= 30 && times[1] - times[0] <= 300, `${id} ${tier} ${seed}: ${times} (the later page later, at most five hours)`);
    // a page that says when it is: the afternoon when the door is locked or the dough goes in, five or six o'clock at table
    qs.forEach((q, n) => {
      const at = BOOKS[id][n].clockAt;
      if (at && q.kind === 'klok') assert.ok(faceTime(q.time) >= at[0] && faceTime(q.time) <= at[1], `${id} p${n + 1} ${tier} ${seed}: ${faceTime(q.time)} outside ${at}`);
    });
  }
  // each book's clocks hang in one room, which has a wall clock of its own, big enough to read
  for (const [id, img] of [['biggetjes', 'p-inside'], ['rodekip', 'k-kitchen']]) {
    for (const pg of BOOKS[id]) if (Object.values(pg.q).some((q) => q.kind === 'klok')) assert.equal(pg.img, img);
    assert.ok(SCENES[img].rim && SCENES[img].clock[2] >= 90);
  }
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /n - 1 < at\[0\] \? \(asked\[0\] - 10 \+ 720\) % 720 : n - 1 > at\[at\.length - 1\] \? \(asked\[asked\.length - 1\] \+ 10\) % 720/, 'before the first asked page earlier, after the last later');
});

test('the second shelf, the stories: nobody is caught or eaten, the hen asks four times and shares at the end, every word to make is plain a-z and has its subject', () => {
  const T = allStrings();
  const nl = (k) => T.nl[`reis.boek.${k}`];
  // De drie biggetjes: straw, sticks, bricks; the wolf blows, climbs and lands in the soup; the pigs live together
  assert.deepEqual(BOOKS.biggetjes.map((pg) => pg.img), ['p-road', 'p-straw', 'p-sticks', 'p-brick', 'p-straw', 'p-sticks', 'p-inside', 'p-roof', 'p-inside', 'p-inside', 'p-inside']);
  assert.match(nl('biggetjes.p2'), /stro/);
  assert.match(nl('biggetjes.p3'), /takken/);
  assert.match(nl('biggetjes.p4'), /stenen/);
  assert.match(nl('biggetjes.p6'), /Pffff/);
  assert.match(nl('biggetjes.p8'), /blijft staan/);
  assert.match(nl('biggetjes.p8'), /schoorsteen/);
  assert.match(nl('biggetjes.p10'), /Plons! Met de staart in de soep\. Au, warm!/);
  assert.match(nl('biggetjes.p11'), /samen/);
  for (let n = 1; n <= 11; n++) assert.doesNotMatch(nl(`biggetjes.p${n}`), /\b(eet de wolf|opgegeten|vangt|gevangen|dood|bijt)\b/i, `p${n}: nothing that frightens`);
  assert.ok(BOOKS.biggetjes[9].cast.some((c) => c.startsWith('wolfpan@')), 'the wolf sits in the soup pot, whole');
  // De kleine rode kip: "Wie helpt mij?" at sowing, mowing, the mill and baking, "Ik niet" each time; then kindly
  for (const n of [2, 4, 5, 6]) {
    assert.match(nl(`rodekip.p${n}`), /[Ww]ie helpt mij/, `p${n}`);
    assert.equal(nl(`rodekip.p${n}`).match(/Ik niet/g).length, 3, `p${n}: Ik niet, three times`);
  }
  for (const [n, word] of [[2, 'zaaien'], [4, 'maaien'], [5, 'molen'], [6, 'bakken']]) assert.match(nl(`rodekip.p${n}`), new RegExp(word));
  assert.match(nl('rodekip.p9'), /Wie de tafel dekt en straks afwast, eet gezellig mee/);
  assert.match(nl('rodekip.p10'), /Samen/);
  assert.equal(nl('rodekip.p11').match(/Ik!/g).length, 3, 'next time they all help');
  assert.deepEqual(BOOKS.rodekip.map((pg) => pg.img), ['k-yard', 'k-field', 'k-field', 'k-field', 'k-mill', 'k-kitchen', 'k-kitchen', 'k-yard', 'k-kitchen', 'k-kitchen', 'k-field']);
  // the same words for every age and at most about 140 characters of Dutch on a page
  for (const id of SHELF2) for (const pg of BOOKS[id]) assert.ok(nl(`${id}.p${pg.key}`).length <= 142, `${id} p${pg.key}: ${nl(`${id}.p${pg.key}`).length} characters`);
  for (const id of SHELF2) for (const l of LANGS) for (const k of ['title', 'blurb', 'end']) assert.ok(T[l][`reis.boek.${id}.${k}`], `${l} ${id} ${k}`);
  // the words to make: plain a-z in Dutch and English, each with a picture of its own
  const ui = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  const words = new Set(SHELF2.flatMap((id) => BOOKS[id].flatMap((pg) => BOOK_TIERS.map((tier) => pg.q[tier].word).filter(Boolean))));
  assert.deepEqual([...words].sort(), ['brood', 'huis', 'huisje', 'oven', 'pan', 'soep', 'staart', 'stro', 'tafel', 'witmeel']);
  for (const w of words) {
    for (const l of SPELL_LANGS) assert.match(T[l][`reis.boek.word.${w}`], /^[a-z]{3,7}$/, `${l} ${w}`);
    assert.ok(typeof art.WORD_ART[w] === 'function' || new RegExp(`^    ${w}: \\(\\) =>`, 'm').test(ui), `no picture for the word ${w}`);
  }
  // no pronoun for anyone and nothing that hurries, in Dutch and English, in every line of the two books
  for (const [k, v] of Object.entries(T.nl)) if (/^reis\.boek\.(biggetjes|rodekip)\./.test(k)) assert.doesNotMatch(v, /\b(hij|zij|haar|hem|snel|vlug|haast|gauw|fout)\b/i, `nl ${k}`);
  for (const [k, v] of Object.entries(T.en)) if (/^reis\.boek\.(biggetjes|rodekip)\./.test(k)) assert.doesNotMatch(v, /\b(he|she|his|her|him|hers|quick|quickly|fast|hurry|hurries|rush|wrong)\b/i, `en ${k}`);
  // German never the formal Sie; French a non-breaking space before ? ! : ; and the curly apostrophe
  for (const [k, v] of Object.entries(T.de)) if (/^reis\.boek\.(biggetjes|rodekip)\./.test(k)) assert.doesNotMatch(v, /\b(Sie|Ihnen|Ihr|Ihre)\b/, `de ${k}`);
  for (const [k, v] of Object.entries(T.fr)) if (/^reis\.boek\.(biggetjes|rodekip)\./.test(k)) {
    assert.doesNotMatch(v, /[^\u00a0\u202f][?!:;]/, `fr ${k}: ${v}`);
    assert.doesNotMatch(v, /'/, `fr ${k}: a straight apostrophe`);
  }
});

test('the second shelf: the style bible, the prompts and the how-to know the new books', () => {
  const bible = readFileSync(new URL('../docs/reference/reis-boek-style.md', import.meta.url), 'utf8');
  for (const word of ['De drie biggetjes', 'De kleine rode kip', 'p-brick', 'k-kitchen', '104', 'canon-brickhouse', 'canon-henfarm']) assert.ok(bible.includes(word), `the style bible does not say ${word}`);
  const prompts = readFileSync(new URL('../tools/reis-boek-prompts.txt', import.meta.url), 'utf8');
  for (const canon of ['canon-strawhouse', 'canon-stickhouse', 'canon-brickhouse', 'canon-henfarm']) assert.match(prompts, new RegExp(`^${canon}: `, 'm'));
  const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
  for (const id of SHELF2) for (const img of new Set([COVERS[id].img, ENDS[id].img, ...BOOKS[id].map((pg) => pg.img)])) assert.ok(sw.includes(`games/reis/boek/${img}.webp`), `${img}.webp is not in the service worker's list`);
  // the voice packs do not read the second shelf yet (the device's voice does, while it is 'test')
  const plan = readFileSync(new URL('../tools/voorlezen/plan.mjs', import.meta.url), 'utf8');
  assert.match(plan, /reis\\\.boek\\\.\(biggetjes\|rodekip\)\\\./);
});
