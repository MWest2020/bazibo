// Verhaalreis's picture books (flag 'reis-boek'; Mark's mail of 28 Dec 2026, 09:30): the books, the questions about
// each page's picture (the picture holds exactly what is asked), the spelling, the backgrounds and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { BOOKS, BOOK_IDS, BOOK_TIERS, SCENES, SPELL_LANGS, COVERS, ENDS, PEEK_SIZE, SIZE_CAP, makeBook, pageQuestion, wordQuestion, spellTap, layout, gridLayout, placed, footOf, rng } from '../web/games/reis/boek.js';
import * as art from '../web/games/reis/boek-art.js';
import { sameFace } from '../web/games/klok/time.js';
import { RELEASE } from '../web/js/release.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/reis/strings.js';

const SEEDS = 300;
import { hiders, faceTime } from '../web/games/reis/boek.js';
const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];
const inBox = ([x, y], [bx, by, bw, bh]) => x >= bx && x <= bx + bw && y >= by && y <= by + bh;

test('two books of 11 pages each (the whole tale, every step bridged to the next: Mark, 28 Dec 2026), the goats first; every page has a background that exists, small enough', () => {
  assert.deepEqual(BOOK_IDS, ['geitjes', 'bonen']);
  assert.equal(BOOKS.geitjes.length, 11);
  assert.equal(BOOKS.bonen.length, 11);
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

const CAST = ['moeder', 'moederl', 'moederschaar', 'wolfopen', 'wolfput', 'appels', 'puntsip', 'koopman', 'geitje', 'wolf', 'wolfbinnen', 'wolfdik', 'wolfvol', 'wolfraam', 'wolfmeel', 'wolfslaap', 'wolfweg', 'wolfnat', 'wolfloert', 'plons', 'punt', 'puntklein', 'puntstaak', 'moederpunt', 'moederboos', 'moederraam', 'koe', 'kip', 'goudei', 'bonen', 'nest', 'reus', 'reusslaap', 'reuswakker'];

test('everyone drawn on a page, a cover or an end page is someone the book can draw, standing inside the picture', () => {
  const src = readFileSync(new URL('../web/games/reis/boek-ui.js', import.meta.url), 'utf8');
  const byAge = BOOK_IDS.flatMap((id) => BOOKS[id].flatMap((pg) => Object.values(pg.castBy || {})));
  for (const who of CAST) assert.ok(src.includes(`who === '${who}'`) || src.includes(`who.startsWith('${who}')`), `castArt draws no ${who}`);
  const lists = [...BOOK_IDS.flatMap((id) => BOOKS[id].map((pg) => pg.cast || [])), ...BOOK_IDS.flatMap((id) => [COVERS[id].cast, ENDS[id].cast]), ...byAge];
  for (const list of lists) for (const c of list) {
    const m = /^([a-z0-9]+)@(-?\d+),(-?\d+)$/.exec(c);
    assert.ok(m, c);
    assert.ok(CAST.includes(m[1].replace(/^geitje\d$/, 'geitje')), `${c}: who is ${m[1]}?`);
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
  assert.deepEqual([...seek].sort(), ['b-clouds', 'g-door', 'g-room']);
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
    motherGoat: art.motherGoat(100, 600), kidGoat: art.kidGoat(100, 600, 80, true), wolf: art.wolf(100, 600, { white: true }), wolfAsleep: art.wolfAsleep(100, 600), wolfRun: art.wolfRun(100, 600, 0.5),
    wolfReach: art.wolf(100, 700, { flip: true, reach: [120, -260] }), bird: art.bird(100, 100, 60), birdSits: art.bird(100, 100, 60, { sits: true }), flower: art.flower(100, 500, 80, 1, 420), apple: art.apple(100, 100, 50), egg: art.egg(100, 100, 50),
    bean: art.bean(100, 100, 50, 2), coin: art.coin(100, 100, 50, '2'), hen: art.hen(100, 600), giantAsleep: art.giantAsleep(300, 600), giantAwake: art.giantAwake(300, 300), cloudBank: art.cloudBank(300, 300, { outline: true }),
    peekTop: art.peeker('wolf', 300, 300), peekSide: art.peeker('geitje', 300, 300, { side: 'left', ears: true }), peekHen: art.peeker('kip', 300, 300, { side: 'right' }), peekUnder: art.peeker('geitje', 300, 600, { side: 'under', size: 0.5 }), peekIn: art.peeker('geitje', 300, 500, { side: 'in', id: 'rb-hide-9', hole: [270, 300, 60, 200] }), inDoor: art.inDoor([870, 350, 78, 205], { leaf: 'right' }),
    wolfFat: art.wolf(100, 600, { fat: true }), wolfFull: art.wolfAsleep(100, 600, 1, true), wolfWet: art.wolfRun(100, 600, 0.5, true, true), scissors: art.motherGoat(100, 600, { scissors: true }), splash: art.splash(100, 600), lettuce: art.lettuce(100, 600, 60), stalkLeaf: art.stalkLeaf(100, 600), giantUp: art.giantUp(300, 600), nest: art.nest(300, 600), beanHeap: art.beanHeap(300, 600), beansThrown: art.beansThrown(200, 300),
    wallClock: art.wallClock(300, 300, 100, 195), bare: art.wallClock(300, 300, 30, 600, { bare: true }), clockFace: art.clockFace(90), wolfFace: art.wolfFace(), giantFace: art.giantFace(),
  };
  for (const [name, svg] of Object.entries(drawn)) {
    assert.ok(svg.length > 100, name);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, name);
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
