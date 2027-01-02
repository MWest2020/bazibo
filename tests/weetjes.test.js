// Weetjeskaarten / Dierenweetjes (#370): the cards and their sources, the texts in three languages per age band,
// the pictures, the daily stack (finite, from the date alone, never yesterday's cards, every card once a round), this
// week's cards, the free part, the release flag, and that the game keeps nothing about the child but its age band.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CARDS, CARD_IDS, cardById, DO_TASKS } from '../web/games/weetjes/cards.js';
import { AGES, AGE_IDS, WEEK_DAYS, dayNumber, dailyStack, roundOrder, weekCards, doTask, mulberry32 } from '../web/games/weetjes/rules.js';
import { pictureSvg, tileSvg, ageSvg, weekSvg } from '../web/games/weetjes/art.js';
import { meta } from '../web/games/weetjes/meta.js';
import '../web/games/weetjes/strings.js';
import { t, setLang, LANGS } from '../web/js/i18n.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { GAMES, GROUPS } from '../web/js/games.js';
import { backAction } from '../web/js/back.js';
const PAID = () => false; // 'boekenplank-gratis' off (isLocked's `on`): the free parts of before

const DIR = new URL('../web/games/weetjes/', import.meta.url);
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const DAYS = 3000; // about eight years of days, from 2026 on
const DAY0 = dayNumber(new Date(2026, 11, 14));

test('30 cards, each a different animal with its own picture', () => {
  assert.equal(CARDS.length, 30);
  assert.equal(new Set(CARD_IDS).size, 30);
  assert.equal(new Set(CARDS.map((c) => c.pic.join(':'))).size, 30, 'no picture twice');
  for (const id of CARD_IDS) assert.equal(cardById(id).id, id);
  assert.equal(cardById('draak'), null);
});

test('every card names its sources: https links, each with what it says (site facts rule, #361)', () => {
  for (const c of CARDS) {
    assert.ok(c.src.length >= 1, `${c.id}: a fact needs a source`);
    for (const s of c.src) {
      assert.match(s.url, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//, `${c.id}: ${s.url}`);
      assert.ok(typeof s.says === 'string' && s.says.length >= 20, `${c.id}: what ${s.url} says`);
      assert.doesNotMatch(s.url, /wikipedia\.org/, `${c.id}: write from sources, never from Wikipedia's text`);
    }
    assert.equal(new Set(c.src.map((s) => s.url)).size, c.src.length, `${c.id}: a source once`);
  }
  // most cards have two sources or more
  assert.ok(CARDS.filter((c) => c.src.length >= 2).length >= 25, 'two sources where we could find them');
});

test('every card has a name and its three texts in every language; the 3-5 line is short, 8-10 reads 35-70 words', () => {
  for (const lang of LANGS) {
    setLang(lang);
    for (const id of CARD_IDS) {
      for (const part of ['name', 'kort', 'tekst', 'meer']) {
        const key = `weetjes.c.${id}.${part}`;
        assert.notEqual(t(key), key, `${lang}: ${key}`);
      }
      assert.ok(words(t(`weetjes.c.${id}.kort`)) <= 8, `${lang} ${id}: 3-5 gets one short line`);
      assert.ok(words(t(`weetjes.c.${id}.tekst`)) <= 30, `${lang} ${id}: 6-7 gets a few short sentences`);
      const older = words(t(`weetjes.c.${id}.tekst`)) + words(t(`weetjes.c.${id}.meer`));
      assert.ok(older >= 35 && older <= 70, `${lang} ${id}: 8-10 reads ${older} words`);
    }
    for (let k = 0; k < DO_TASKS; k++) assert.notEqual(t(`weetjes.do.${k}`), `weetjes.do.${k}`, `${lang}: do.${k}`);
  }
  setLang('nl');
});

test('kind words only: nothing hunted, eaten, hurt or dying, no "fout", no pressure', () => {
  const BAD = {
    nl: /\b(prooi|jaag\w*|jagen|dood|doodt|sterft|sterven|bloedt|pijn|fout|gevangen|eet (?:andere )?(?:dieren|muizen|insecten))\b/i,
    en: /\b(prey|hunt\w*|kill\w*|dies?|dead|death|hurts?|pain|wrong|eats? (?:other|animals|mice|insects))\b/i,
    de: /\b(Beute|jag\w*|tötet|stirbt|tot|Schmerz\w*|falsch|frisst (?:andere|Tiere|Mäuse|Insekten))\b/i,
    fr: /(?<!\p{L})(proies?|chass\p{L}*|tue|meurt|mort|morte|douleur|faux|mange (?:d’autres|les animaux|des souris|des insectes))(?!\p{L})/iu,
    es: /(?<!\p{L})(presas?|caza\p{L}*|mata|muere|muerto|dolor|incorrecto|come (?:otros|animales|ratones|insectos))(?!\p{L})/iu,
    cs: /(?<!\p{L})(kořist\p{L}*|loví|lovit|zabíj\p{L}*|zabi\p{L}*|umír\p{L}*|umře|mrtv\p{L}*|smrt\p{L}*|bolest\p{L}*|špatně|žere (?:jiná|zvířata|myši|hmyz))(?!\p{L})/iu,
    sv: /(?<!\p{L})(byte|jagar|jaga|dödar|dör|död|döda|smärta|fel|äter (?:andra|djur|möss|insekter))(?!\p{L})/iu,
    tr: /(?<!\p{L})(av|avlar|avlanır|avcı\p{L}*|öldür\p{L}*|ölür|ölü|ölüm\p{L}*|acı|acıtır|yanlış|(?:başka hayvanları|fareleri|böcekleri) yer)(?!\p{L})/iu,
    uk: /(?<![\p{L}’])(здобич\p{L}*|полює|полюють|полювання|полювати|вбива\p{L}*|убива\p{L}*|помира\p{L}*|помер\p{L}*|мертв\p{L}*|смерт\p{L}*|біль|болить|неправильно|їсть (?:інших|тварин|мишей|комах))(?![\p{L}’])/iu,
  };
  for (const lang of LANGS) {
    setLang(lang);
    for (const id of CARD_IDS) for (const part of ['kort', 'tekst', 'meer']) assert.doesNotMatch(t(`weetjes.c.${id}.${part}`), BAD[lang], `${lang} ${id}.${part}`);
    for (let k = 0; k < DO_TASKS; k++) assert.doesNotMatch(t(`weetjes.do.${k}`), BAD[lang], `${lang} do.${k}`);
  }
  setLang('nl');
});

test('the pictures are the app\'s own drawings, re-wrapped, with nothing a drawing in code may not have', () => {
  for (const id of CARD_IDS) {
    const svg = pictureSvg(id);
    assert.match(svg, /^<svg class="wj-pic" viewBox="[\d.\s-]+" aria-hidden="true">/, id);
    assert.ok(svg.length > 300, `${id}: a real drawing`);
  }
  assert.equal(pictureSvg('draak'), '');
  for (const svg of [...CARD_IDS.map((id) => pictureSvg(id)), tileSvg(), ...AGE_IDS.map(ageSvg), weekSvg()]) {
    assert.doesNotMatch(svg, /\sid="|url\(#|<use\b|\sstyle="|<text\b|<image\b|href=/, 'no ids, url(#), <use>, style, text or images');
  }
});

test('the age bands: 3 cards a day for 3-5, 5 for 6-7 and 8-10', () => {
  assert.deepEqual(AGE_IDS, ['t1', 't2', 't3']);
  assert.deepEqual(AGE_IDS.map((a) => AGES[a].perDay), [3, 5, 5]);
  assert.deepEqual(AGE_IDS.map((a) => AGES[a].age), ['3-5', '6-7', '8-10']);
});

test('dayNumber: the device\'s own calendar day; a new stack at its midnight, not Greenwich\'s', () => {
  assert.equal(dayNumber(new Date(2026, 11, 14, 0, 1)), dayNumber(new Date(2026, 11, 14, 23, 59)));
  assert.equal(dayNumber(new Date(2026, 11, 15, 0, 0)) - dayNumber(new Date(2026, 11, 14, 23, 59)), 1);
  assert.equal(dayNumber(new Date(2027, 0, 1)) - dayNumber(new Date(2026, 11, 31)), 1);
});

test('the daily stack: the right number of different cards, the same on every device, and finite', () => {
  for (const age of AGE_IDS) {
    for (let d = DAY0; d < DAY0 + 200; d++) {
      const s = dailyStack(CARD_IDS, d, age);
      assert.equal(s.length, AGES[age].perDay, `${age} day ${d}`);
      assert.equal(new Set(s).size, s.length);
      for (const id of s) assert.ok(CARD_IDS.includes(id));
      assert.deepEqual(dailyStack(CARD_IDS, d, age), s, 'the date alone decides');
    }
  }
  // the bands get different stacks on the same day (their own order), most days
  let same = 0;
  for (let d = DAY0; d < DAY0 + 100; d++) if (dailyStack(CARD_IDS, d, 't2').join() === dailyStack(CARD_IDS, d, 't3').join()) same++;
  assert.ok(same < 10, `6-7 and 8-10 share a stack on ${same} of 100 days`);
});

test('never a card of yesterday today, over eight years, at every age', () => {
  for (const age of AGE_IDS) {
    for (let d = DAY0; d < DAY0 + DAYS; d++) {
      const y = new Set(dailyStack(CARD_IDS, d - 1, age));
      for (const id of dailyStack(CARD_IDS, d, age)) assert.ok(!y.has(id), `${age} day ${d}: ${id} again`);
    }
  }
});

test('within a round every card comes exactly once (10 days for 3-5, 6 for 6-7 and 8-10)', () => {
  for (const age of AGE_IDS) {
    const n = AGES[age].perDay;
    const per = CARD_IDS.length / n;
    for (let round = Math.floor(DAY0 / per); round < Math.floor(DAY0 / per) + 300; round++) {
      const seen = [];
      for (let k = 0; k < per; k++) seen.push(...dailyStack(CARD_IDS, round * per + k, age));
      assert.equal(seen.length, 30);
      assert.equal(new Set(seen).size, 30, `${age} round ${round}`);
      assert.deepEqual([...roundOrder(CARD_IDS, round, age, n)].sort(), [...CARD_IDS].sort());
    }
  }
});

test('this week\'s cards: today\'s first, each once, from the last seven days only', () => {
  assert.equal(WEEK_DAYS, 7);
  for (const age of AGE_IDS) {
    for (let d = DAY0; d < DAY0 + 60; d++) {
      const w = weekCards(CARD_IDS, d, age);
      assert.equal(new Set(w).size, w.length);
      assert.deepEqual(w.slice(0, AGES[age].perDay), dailyStack(CARD_IDS, d, age));
      const all = new Set();
      for (let k = 0; k < WEEK_DAYS; k++) for (const id of dailyStack(CARD_IDS, d - k, age)) all.add(id);
      assert.deepEqual(new Set(w), all);
      assert.ok(w.length <= WEEK_DAYS * AGES[age].perDay && w.length <= 30);
    }
  }
});

test('the thing to do changes by the day and is one of the list', () => {
  const seen = new Set();
  for (let d = DAY0; d < DAY0 + 40; d++) {
    const k = doTask(d, DO_TASKS);
    assert.ok(Number.isInteger(k) && k >= 0 && k < DO_TASKS);
    seen.add(k);
  }
  assert.equal(seen.size, DO_TASKS);
  assert.equal(doTask(-3, DO_TASKS), 5, 'never negative');
});

test('mulberry32 is seeded: the same numbers for the same seed', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 10; i++) assert.equal(a(), b());
});

test('free: today\'s stack at every age; the full version adds this week\'s cards', () => {
  assert.equal(meta.isLocked({ part: 'today' }, false, PAID), false);
  assert.equal(meta.isLocked({ part: 'week' }, false, PAID), true);
  assert.equal(meta.isLocked({ part: 'week' }, true, PAID), false);
});

test('a game on the Boekenplank, live on Mark\'s word (release flag true, or false after a kill)', () => {
  const g = GAMES.find((x) => x.id === 'weetjes');
  assert.ok(g, 'in GAMES');
  assert.equal(g.group, 'books');
  assert.ok(GROUPS.some((x) => x.id === 'books'));
  // live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06); never back to 'test'
  assert.ok(RELEASE.weetjes === true || RELEASE.weetjes === false, 'true, or false after a kill');
  assert.equal(released('weetjes'), RELEASE.weetjes, 'what the flag says, for players too');
  assert.equal(resolveFlags(RELEASE, false).weetjes, RELEASE.weetjes, 'bazibo.nl and the apps as the flag says');
  assert.equal(resolveFlags(RELEASE, true).weetjes, RELEASE.weetjes, 'the acceptance site the same');
});

test('back: a card goes to the menu (a card of the week to the week, weetjes.js leave), the menu home', () => {
  assert.equal(backAction({ screen: 'weetjes' }), 'weetjes-menu');
  assert.equal(backAction({ screen: 'weetjes-menu' }), 'home');
  assert.equal(backAction({ screen: 'weetjes', overlay: 'card' }), 'weetjes-menu');
  assert.equal(backAction({ screen: 'weetjes-menu', overlay: 'card' }), 'close');
});

test('nothing about the child is kept or sent: only the age band is saved; no network, browser storage or log', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.js'));
  assert.ok(files.includes('weetjes.js'));
  for (const f of files) {
    const src = readFileSync(new URL(f, DIR), 'utf8');
    assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|console\.log|navigator\.(?:userAgent|geolocation))\b/, f);
    assert.doesNotMatch(src, /\bimport\s*\(/, `${f}: no run-time imports`);
  }
  const main = readFileSync(new URL('weetjes.js', DIR), 'utf8');
  const saves = [...main.matchAll(/saveGameOption\(\s*meta\.id,\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(saves)], ['age'], 'the age band and nothing else');
  assert.doesNotMatch(main, /saveProgress|recordStars|recordRandomSolved|saveArt|saveDrawing/, 'no stars, counts or streaks');
});

test('no endless stack: no button for more cards after the last one, and nothing that plays by itself', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  const screen = html.slice(html.indexOf('id="screen-weetjes"'), html.indexOf('</section>', html.indexOf('id="screen-weetjes"')));
  assert.match(screen, /id="wj-done"/);
  assert.doesNotMatch(screen, /meer kaarten|more cards|autoplay/i);
  const main = readFileSync(new URL('weetjes.js', DIR), 'utf8');
  assert.doesNotMatch(main, /setInterval/, 'no timer moves the cards');
  assert.match(main, /view\.mode === 'today' \? view\.list\.length/, 'today stops at the done card');
});

test("'boekenplank-gratis' (Mark, 22 Dec 2026: \"de boekenplank mag gratis\"): this week's cards too without the full version; off, today's only", () => {
  const free = (f) => f === 'boekenplank-gratis';
  for (const part of ['today', 'week']) assert.equal(meta.isLocked({ part }, false, free), false, part);
  assert.equal(meta.isLocked({ part: 'week' }, false, PAID), true);
  assert.equal(meta.isLocked({ part: 'week' }, false, (f) => (f === 'boekenplank-gratis' ? 'test' : true)), true, "'test' is off where it is not resolved");
  assert.equal(meta.isLocked({ part: 'week' }, false), !(RELEASE['boekenplank-gratis'] === true), 'by default what the page flags say');
});
