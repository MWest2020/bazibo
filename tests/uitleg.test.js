// Zo zit dat / That's How (docs/games/uitleg.md): the sets and their sources, the texts in every language per age
// band, kind and neutral words, the pictures, the free part (the first set of each theme), the release flag, and that
// the game keeps nothing about the child but its age band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SETS, SET_IDS, setById, cardIds, FREE_SETS } from '../web/games/uitleg/cards.js';
import { pictureSvg, stepSvg, coverSvg, ageSvg, tileSvg, endSvg } from '../web/games/uitleg/art.js';
import { meta } from '../web/games/uitleg/meta.js';
import '../web/games/uitleg/strings.js';
import { t, setLang, LANGS } from '../web/js/i18n.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { backAction } from '../web/js/back.js';
import { PLAY_LINES } from '../web/js/voorlezen.js';
const PAID = () => false; // 'boekenplank-gratis' off (isLocked's `on`): the free parts of before

const DIR = new URL('../web/games/uitleg/', import.meta.url);
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const ALL = SETS.flatMap((s) => s.cards.map((c) => [s.id, c]));

test('three sets of four or five steps: a house, your body, from grain to bread', () => {
  assert.deepEqual(SET_IDS, ['huis', 'lijf', 'brood']);
  assert.deepEqual(SETS.map((s) => s.cards.length), [5, 4, 5]);
  assert.deepEqual(cardIds('huis'), ['tekening', 'fundering', 'stenen', 'muren', 'dak']);
  assert.deepEqual(cardIds('lijf'), ['hart', 'longen', 'botten', 'tanden']);
  assert.deepEqual(cardIds('brood'), ['graan', 'malen', 'deeg', 'rijzen', 'oven']);
  for (const s of SETS) assert.equal(new Set(s.cards.map((c) => c.id)).size, s.cards.length, `${s.id}: a step once`);
  assert.equal(setById('draak'), null);
  assert.deepEqual(cardIds('draak'), []);
});

test('every card names its sources: https links, each with what it says (site facts rule), two or more per card', () => {
  for (const [set, c] of ALL) {
    assert.ok(c.src.length >= 2, `${set}.${c.id}: two independent sources, as Dierenweetjes has where it can`);
    for (const s of c.src) {
      assert.match(s.url, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//, `${set}.${c.id}: ${s.url}`);
      assert.ok(typeof s.says === 'string' && s.says.length >= 30, `${set}.${c.id}: what ${s.url} says`);
      assert.doesNotMatch(s.url, /wikipedia\.org/, `${set}.${c.id}: write from sources, never from Wikipedia's text`);
    }
    assert.equal(new Set(c.src.map((s) => s.url)).size, c.src.length, `${set}.${c.id}: a source once`);
    // never a brand's guide as the only source (the plan's first cement source was one; it was replaced)
    assert.ok(c.src.some((s) => !/holcim|heidelberg|cemex/i.test(s.url)), `${set}.${c.id}: not only a brand's guide`);
  }
  // the pulse at the wrist (the 8-10 thing to try) has its own sources
  assert.ok(setById('lijf').doSrc.length >= 2);
  for (const s of setById('lijf').doSrc) assert.match(s.url, /^https:\/\//);
});

test('every card has a name and its three texts in every language; 3-5 one short line, 6-7 a few sentences, 8-10 a paragraph more', () => {
  for (const lang of LANGS) {
    setLang(lang);
    for (const s of SETS) {
      for (const k of [`uitleg.s.${s.id}.name`, `uitleg.s.${s.id}.do`]) assert.notEqual(t(k), k, `${lang}: ${k}`);
      for (const c of s.cards) {
        for (const part of ['name', 'kort', 'tekst', 'meer']) {
          const key = `uitleg.c.${s.id}.${c.id}.${part}`;
          assert.notEqual(t(key), key, `${lang}: ${key}`);
        }
        const k = (p) => t(`uitleg.c.${s.id}.${c.id}.${p}`);
        assert.ok(words(k('kort')) <= 10, `${lang} ${s.id}.${c.id}: 3-5 gets one short line (${words(k('kort'))} words)`);
        assert.ok(words(k('tekst')) <= 40, `${lang} ${s.id}.${c.id}: 6-7 gets a few short sentences (${words(k('tekst'))} words)`);
        const older = words(k('tekst')) + words(k('meer'));
        assert.ok(older >= 25 && older <= 80, `${lang} ${s.id}.${c.id}: 8-10 reads ${older} words`);
      }
    }
    assert.notEqual(t('uitleg.s.lijf.doOud'), 'uitleg.s.lijf.doOud');
  }
  setLang('nl');
  // the Dutch, the language the facts were checked in, keeps Dierenweetjes' own limits
  for (const [set, c] of ALL) {
    const k = (p) => t(`uitleg.c.${set}.${c.id}.${p}`);
    assert.ok(words(k('kort')) <= 8, `nl ${set}.${c.id}: kort`);
    assert.ok(words(k('tekst')) <= 32, `nl ${set}.${c.id}: tekst`);
    const older = words(k('tekst')) + words(k('meer'));
    assert.ok(older >= 35 && older <= 70, `nl ${set}.${c.id}: 8-10 reads ${older} words`);
  }
});

test('kind and neutral words: nothing about illness, hurting or dying; food never good, bad, healthy or tasty; yeast as in Keukentje', () => {
  const BAD = {
    nl: /\b(dood|doodt|sterft|sterven|pijn|ziek\w*|fout|gezond\w*|ongezond\w*|lekker\w*|vies|slecht|cel|cellen)\b/i,
    en: /\b(die|dies|dead|death|pain|hurts?|sick|illness|wrong|healthy|unhealthy|tasty|yummy|cells?)\b/i,
    de: /\b(tot|stirbt|sterben|Schmerz\w*|krank\w*|falsch|gesund\w*|ungesund\w*|lecker\w*|Zellen?)\b/i,
    fr: /(?<!\p{L})(mort|meurt|mourir|douleur|malade\p{L}*|faux|sain|saine|malsain\p{L}*|délicieu\p{L}*|cellules?)(?!\p{L})/iu,
    es: /(?<!\p{L})(muerto|muere|morir|dolor|enferm\p{L}*|incorrecto|sano|sana|saludable|insano|rico|rica|delicios\p{L}*|células?)(?!\p{L})/iu,
    cs: /(?<!\p{L})(mrtv\p{L}*|umír\p{L}*|bolest\p{L}*|nemoc\p{L}*|špatně|zdrav\p{L}*|nezdrav\p{L}*|chutn\p{L}*|buňk\p{L}*)(?!\p{L})/iu,
    sv: /(?<!\p{L})(död|dör|smärta|sjuk\p{L}*|fel|nyttig\p{L}*|onyttig\p{L}*|god|gott|celler?)(?!\p{L})/iu,
    tr: /(?<!\p{L})(ölü|ölür|ölüm\p{L}*|acı|hasta\p{L}*|yanlış|sağlıklı|sağlıksız|lezzetli|hücre\p{L}*)(?!\p{L})/iu,
    uk: /(?<![\p{L}’])(мертв\p{L}*|помира\p{L}*|помер\p{L}*|смерт\p{L}*|біль|болить|хвор\p{L}*|неправильно|корисн\p{L}*|шкідлив\p{L}*|смачн\p{L}*|несмачн\p{L}*|здоров\p{L}*|клітин\p{L}*)(?![\p{L}’])/iu,
  };
  for (const lang of LANGS) {
    setLang(lang);
    for (const [set, c] of ALL) for (const part of ['name', 'kort', 'tekst', 'meer']) assert.doesNotMatch(t(`uitleg.c.${set}.${c.id}.${part}`), BAD[lang], `${lang} ${set}.${c.id}.${part}`);
    for (const s of SET_IDS) assert.doesNotMatch(t(`uitleg.s.${s}.do`), BAD[lang], `${lang} ${s}.do`);
  }
  setLang('nl');
  assert.match(t('uitleg.c.brood.rijzen.tekst'), /piepkleine schimmeltjes/, 'yeast is "piepkleine schimmeltjes" (Keukentje, #513)');
  // never "boys" or "girls", and the builder is a job, not a he or a she
  for (const lang of ['nl', 'en']) {
    setLang(lang);
    for (const [set, c] of ALL) for (const part of ['kort', 'tekst', 'meer']) assert.doesNotMatch(t(`uitleg.c.${set}.${c.id}.${part}`), /\b(jongens?|meisjes?|boys?|girls?)\b/i);
  }
  setLang('nl');
});

test('the pictures: drawn in code with nothing a drawing in code may not have, every card its own', () => {
  const all = [];
  for (const [set, c] of ALL) {
    const svg = pictureSvg(set, c.id);
    assert.match(svg, /^<svg class="ul-pic" viewBox="0 0 300 300" aria-hidden="true">/, `${set}.${c.id}`);
    assert.ok(svg.length > 800, `${set}.${c.id}: a real drawing`);
    assert.match(svg, /class="ul-move"/, `${set}.${c.id}: a part a tap moves`);
    assert.ok(['pulse', 'breathe', 'grow', 'squish', 'sink', 'drop', 'wiggle', 'sway', 'chomp', 'spin'].includes(c.tap), `${set}.${c.id}: tap ${c.tap}`);
    const step = stepSvg(set, c.id);
    assert.match(step, /^<svg class="ul-step-svg" viewBox="0 0 40 36" aria-hidden="true">/);
    all.push(svg, step);
  }
  assert.equal(new Set(all).size, all.length, 'no picture twice');
  assert.equal(pictureSvg('huis', 'draak'), '');
  assert.equal(pictureSvg('draak', 'hart'), '');
  for (const s of SET_IDS) all.push(coverSvg(s), endSvg(s), endSvg(s, true));
  all.push(tileSvg(), ...['t1', 't2', 't3'].map(ageSvg));
  assert.notEqual(endSvg('lijf', true), endSvg('lijf'), '8-10 feels the pulse at the wrist');
  for (const svg of all) assert.doesNotMatch(svg, /\sid="|url\(#|<use\b|\sstyle="|<text\b|<image\b|href=|<script/i, 'no ids, url(#), <use>, style, text or images');
});

test('the free part: the first set of each theme; the rest is the full version', () => {
  assert.deepEqual([...meta.freeParts], [...FREE_SETS], 'meta.js says what cards.js says');
  assert.deepEqual([...FREE_SETS], ['huis', 'lijf']);
  assert.equal(meta.isLocked({ set: 'huis' }, false, PAID), false);
  assert.equal(meta.isLocked({ set: 'lijf' }, false, PAID), false);
  assert.equal(meta.isLocked({ set: 'brood' }, false, PAID), true);
  for (const s of SET_IDS) assert.equal(meta.isLocked({ set: s }, true, PAID), false);
  const themes = new Set(SETS.map((s) => s.theme));
  for (const th of themes) assert.ok(FREE_SETS.includes(SETS.find((s) => s.theme === th).id), `${th}: its first set is free`);
});

test("a tile on the Boekenplank, behind the release flag 'test' until Mark's live", () => {
  const g = GAMES.find((x) => x.id === 'uitleg');
  assert.ok(g, 'in GAMES');
  assert.equal(g.group, 'books');
  assert.ok(RELEASE.uitleg === 'test' || RELEASE.uitleg === false || RELEASE.uitleg === true);
  if (RELEASE.uitleg === 'test') {
    assert.equal(released('uitleg'), false, 'never for players');
    assert.equal(released('uitleg', resolveFlags(RELEASE, true)), true, 'on in a test build');
  }
  assert.deepEqual(PLAY_LINES.uitleg, ['#ul-name', '#ul-text', '#ul-more', '#ul-status'], 'Voorlezen reads the step, its text and the end card');
});

test('the back button: a card or the end card goes back to the sets, the sets to home', () => {
  assert.equal(backAction({ screen: 'uitleg' }), 'uitleg-menu');
  assert.equal(backAction({ screen: 'uitleg', overlay: 'card' }), 'uitleg-menu');
});

test('nothing but the age is saved; nothing is sent; no run-time imports', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.js'));
  for (const f of files) {
    const src = readFileSync(new URL(f, DIR), 'utf8');
    assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|console\.(log|info|debug)|import\(/, `${f}: no network, browser storage, logs or run-time imports`);
  }
  const game = readFileSync(new URL('uitleg.js', DIR), 'utf8');
  const saves = [...game.matchAll(/saveGameOption\(meta\.id, '(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(saves)], ['age'], 'only the age band is kept');
  assert.doesNotMatch(game, /recordStars|saveArt|saveDrawing|recordRandomSolved/);
});

test("'boekenplank-gratis' (Mark, 22 Dec 2026: \"de boekenplank mag gratis\"): every set (Van graan tot brood too) without the full version; off, the first set of each theme", () => {
  const free = (f) => f === 'boekenplank-gratis';
  for (const s of SET_IDS) assert.equal(meta.isLocked({ set: s }, false, free), false, s);
  assert.equal(meta.isLocked({ set: 'brood' }, false, PAID), true);
  assert.equal(meta.isLocked({ set: 'brood' }, false, (f) => (f === 'boekenplank-gratis' ? 'test' : true)), true, "'test' is off where it is not resolved");
  assert.equal(meta.isLocked({ set: 'brood' }, false), !(RELEASE['boekenplank-gratis'] === true), 'by default what the page flags say');
});
