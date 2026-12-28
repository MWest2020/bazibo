// Verhaalreis's picture books (flag 'reis-boek'; Mark's mail of 28 Dec 2026, 09:30): the books, the questions about
// each page's picture (the picture holds exactly what is asked), the spelling, the backgrounds and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { BOOKS, BOOK_IDS, BOOK_TIERS, SCENES, SPELL_LANGS, makeBook, pageQuestion, wordQuestion, spellTap, layout, gridLayout, rng } from '../web/games/reis/boek.js';
import { sameFace } from '../web/games/klok/time.js';
import { RELEASE } from '../web/js/release.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/reis/strings.js';

const SEEDS = 300;
const LANGS = ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'];
const inBox = ([x, y], [bx, by, bw, bh]) => x >= bx && x <= bx + bw && y >= by && y <= by + bh;

test('two books of 11 and 12 pages, the goats first; every page has a background that exists, small enough', () => {
  assert.deepEqual(BOOK_IDS, ['geitjes', 'bonen']);
  assert.equal(BOOKS.geitjes.length, 11);
  assert.equal(BOOKS.bonen.length, 12);
  const imgs = new Set(['g-cover', 'b-cover', 'g-home', 'b-home']);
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
      if (book === 'geitjes' && (q.thing === 'geitje' || q.things?.[0] === 'geitje')) assert.ok((q.kind === 'som' ? q.vars.a : q.answer) <= 7, where);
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
      for (const l of LANGS) assert.ok(T[l][`reis.boek.${book}.p${i + 1}.${tier}`], `${l} ${book} p${i + 1} ${tier}`);
      if (pg.q[tier].alt) for (const l of LANGS) assert.ok(T[l][`reis.boek.${book}.p${i + 1}.alt`], `${l} ${book} p${i + 1} alt`);
      if (pg.q[tier].word) for (const l of SPELL_LANGS) assert.match(T[l][`reis.boek.word.${pg.q[tier].word}`], /^[a-z]+$/, `${l} word ${pg.q[tier].word}: a-z only`);
    }
    for (const l of LANGS) assert.ok(T[l][`reis.boek.${book}.p${i + 1}`], `${l} ${book} p${i + 1}`);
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
