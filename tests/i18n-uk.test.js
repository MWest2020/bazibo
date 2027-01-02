// Ukrainian (docs/reference/i18n-uk.md): every string, always the familiar "ти", Ukrainian and never Russian, the word
// games hidden, numbers and names never glued into grammar that breaks, and only where its release flag 'taal-uk' is
// on: false in web/ (Mark, chat of 2 Jan 2027: "kun je cortibo en bazibo oekraiens als taal toevoegen?"), shown only by
// the separate preview (tools/preview-flags.txt, tools/stage-accept.sh --preview).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { LANGS, LANG_FLAGS, allStrings, availableLangs, pickLang, setLang, getLang, t } from '../web/js/i18n.js';
import { RELEASE, resolveFlags, useFlags } from '../web/js/release.js';
import { BRAND } from '../web/js/brand.js';
import { makeQuestion, makeNumberQuestion, numberWords, createGate } from '../web/js/parental-gate.js';
import { urlLang, canonicalHome } from '../web/js/seo.js';
import { GAMES, WORD_GAMES, hiddenForLang } from '../web/js/games.js';
import { speechLang } from '../web/js/voorlezen.js';
import { TEST_BUILD as TEST_BUILD_ON } from '../tools/test-build.on.js';
import { UK_NAMES } from '../web/games/kaart/names-uk.js';
import * as CLOCK from '../web/games/klok/time.js';
import '../web/js/random.js';

const GAMES_DIR = new URL('../web/games/', import.meta.url);
for (const id of readdirSync(GAMES_DIR)) await import(new URL(`${id}/strings.js`, GAMES_DIR));

const T = allStrings();
const UK = T.uk;
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const placeholders = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

const withFlags = (flags, fn) => {
  useFlags(resolveFlags({ ...RELEASE, ...flags }, false));
  try {
    return fn();
  } finally {
    useFlags(RELEASE);
  }
};

test('Ukrainian has a table behind its own flag: false in web/ and listed for the separate preview only', () => {
  const preview = read('tools/preview-flags.txt').split('\n').map((x) => x.replace(/#.*/, '').trim()).filter(Boolean);
  assert.ok(LANGS.includes('uk'));
  assert.equal(LANG_FLAGS.uk, 'taal-uk');
  assert.ok(RELEASE['taal-uk'] === false || RELEASE['taal-uk'] === true, "'taal-uk': false (preview) or true on Mark's word");
  assert.ok(!preview.includes('taal-uk') || RELEASE['taal-uk'] === false, 'taal-uk on tools/preview-flags.txt only while false');
  // off for players and on the acceptance site (whose TEST_ON turns only 'test' flags on)
  for (const testOn of [false, true]) {
    useFlags(resolveFlags({ ...RELEASE, 'taal-uk': false }, testOn));
    try {
      assert.ok(!availableLangs().includes('uk'), `TEST_ON ${testOn}`);
    } finally {
      useFlags(RELEASE);
    }
  }
  // the preview's copy: the flag as 'test' with the test build
  useFlags(resolveFlags({ ...RELEASE, 'taal-uk': 'test' }, true));
  try {
    assert.ok(availableLangs().includes('uk'));
  } finally {
    useFlags(RELEASE);
  }
  // 'test' does nothing without the test build (players)
  withFlags({ 'taal-uk': 'test' }, () => assert.ok(!availableLangs().includes('uk')));
});

test('uk: every key exists, not empty, with exactly the Dutch placeholders', () => {
  const keys = Object.keys(T.nl);
  assert.ok(keys.length > 3000, `only ${keys.length} keys`);
  const missing = keys.filter((k) => typeof UK[k] !== 'string' || !UK[k].trim());
  assert.deepEqual(missing, [], `missing in uk: ${missing.slice(0, 20).join(', ')}`);
  for (const k of Object.keys(UK)) assert.ok(k in T.nl, `${k} is only in uk`);
  for (const k of keys) assert.deepEqual(placeholders(UK[k]), placeholders(T.nl[k]), `${k}: uk placeholders`);
});

test('uk: no soft hyphens copied, no Dutch or English left in a long sentence, no straight quotes', () => {
  assert.deepEqual(Object.keys(UK).filter((k) => UK[k].includes('\u00ad') && !/^(games|verhalen\.shelf)\./.test(k)), []);
  const long = (k) => T.nl[k].split(/\s+/).length >= 6;
  assert.deepEqual(Object.keys(T.nl).filter((k) => long(k) && (UK[k] === T.nl[k] || UK[k] === T.en[k])), []);
  assert.deepEqual(Object.keys(UK).filter((k) => /["']/.test(UK[k])), [], 'Ukrainian quotes «…» and the apostrophe ’');
  // a sentence in Ukrainian has Cyrillic in it (a name on its own, Bazibo, DJ or an emoji may stay as it is)
  const latin = Object.keys(T.nl).filter((k) => long(k) && !/[а-яіїєґ]/iu.test(UK[k]));
  assert.deepEqual(latin, []);
});

// Ukrainian, not Russian: none of the letters only Russian has, none of the commonest Russian words (or surzhyk)
const RUSSIAN_LETTERS = /[ыэёъЫЭЁЪ]/u;
const RUSSIAN_WORDS = /(?<![\p{L}’])(пожалуйста|что|это|этот|здесь|сейчас|тоже|только|хорошо|спасибо|игра|игры|игру|играть|выбери|нажми|давай|сделай|ещё|если|потом|всегда|можно|нужно|когда|очень|или|где-то|слідуючий|слідуюча|слідуюче|приймати участь|на протязі|являється|співпадає|получи|получилось)(?!\p{L})/iu;
const everyUk = () => [
  ...Object.entries(UK),
  ...Object.entries(TEST_BUILD_ON.strings.uk).map(([k, v]) => [`testBuild ${k}`, v]),
  ['brand.tagline', BRAND.tagline.uk],
  ['brand.lore', BRAND.lore.uk],
  ...Object.entries(UK_NAMES).map(([k, v]) => [`kaart ${k}`, v]),
];
test('uk: Ukrainian, never Russian (no ы э ё ъ, no Russian words) in every string, the clock, the gate and the map', () => {
  const bad = everyUk().filter(([, v]) => RUSSIAN_LETTERS.test(v) || RUSSIAN_WORDS.test(v));
  assert.deepEqual(bad.map(([k, v]) => `${k}: ${v}`), []);
  for (let x = 0; x < 1440; x += 1) assert.doesNotMatch(CLOCK.phrase24(x, 'uk'), RUSSIAN_LETTERS);
  for (const n of [1000, 2345, 5678, 9999]) assert.doesNotMatch(numberWords(n, 'uk'), RUSSIAN_LETTERS);
  // most sentences carry a letter only Ukrainian has (і ї є ґ or the apostrophe): a whole table in Russian would not
  const sentences = Object.values(UK).filter((v) => v.split(/\s+/).length >= 6);
  const ukrainian = sentences.filter((v) => /[іїєґІЇЄҐ’]/u.test(v));
  assert.ok(ukrainian.length / sentences.length > 0.9, `${ukrainian.length} of ${sentences.length}`);
});

// the familiar "ти" also to parents, as German du and French tu; never "wrong" or "lost"
const POLITE = /(?<!\p{L})(Ви|Вас|Вам|Вами|Ваш|Ваша|Ваше|Ваші|Вашого|Вашої|Вашим|Вашій|Вашу|Ваших)(?!\p{L})/u;
// the polite or plural imperative (Натисніть, Спробуйте, Торкніться): only where several people are spoken to
const PLURAL_IMPERATIVE = /(?<![\p{L}’])(?!навіть)\p{L}+(іть|іться|йте|йтеся|ьте|ьтеся)(?![\p{L}’])/u;
const PLURAL_OK = /^(verhalen\.|reis\.)/; // a story's characters talking to several others
const HARSH = /(?<!\p{L})(неправильн\p{L}*|помилк\p{L}*|помилив\p{L}*|помилил\p{L}*|програв\p{L}*|програл\p{L}*|програш\p{L}*|поразк\p{L}*|невдах\p{L}*)(?!\p{L})/iu;
test('uk: always the familiar form, never the polite one', () => {
  // a story's characters talking to several others (the elephants to the mice) is plural, not polite
  const PLURAL = ['verhalen.olifanten.5', 'verhalen.olifanten.9'];
  const polite = everyUk().filter(([k, v]) => POLITE.test(v) && !PLURAL.includes(k));
  assert.deepEqual(polite.map(([k, v]) => `${k}: ${v}`), []);
  const plural = Object.entries(UK).filter(([k, v]) => PLURAL_IMPERATIVE.test(v) && !PLURAL_OK.test(k) && !/(?<!\p{L})(ви|вас|вам|удвох|разом|обоє|обидва|гравці|кожен|кожна)(?!\p{L})/iu.test(v));
  assert.deepEqual(plural.map(([k, v]) => `${k}: ${v}`), []);
});
test('uk: never says the child is wrong or lost', () => {
  const harsh = Object.entries(UK).filter(([k, v]) => HARSH.test(v) && !k.endsWith('Aria'));
  assert.deepEqual(harsh.map(([k, v]) => `${k}: ${v}`), []);
});
test('the word checks catch what they should', () => {
  for (const bad of ['Дякуємо Вам', 'Ваш код', 'для Вашої дитини']) assert.match(bad, POLITE, bad);
  for (const ok of ['Твій код', 'ваша гра (ви удвох)', 'Вазон']) assert.doesNotMatch(ok, POLITE, ok);
  for (const bad of ['Натисніть тут', 'Спробуйте ще', 'Торкніться зірки']) assert.match(bad, PLURAL_IMPERATIVE, bad);
  for (const ok of ['Натисни тут', 'Спробуй ще раз', 'Торкнися зірки']) assert.doesNotMatch(ok, PLURAL_IMPERATIVE, ok);
  for (const bad of ['Это игра', 'Выбери', 'пожалуйста', 'ещё раз', 'слідуючий рівень']) assert.ok(RUSSIAN_LETTERS.test(bad) || RUSSIAN_WORDS.test(bad), bad);
  for (const ok of ['Це гра', 'Вибери', 'будь ласка', 'ще раз', 'наступний рівень', 'Грай']) assert.ok(!RUSSIAN_LETTERS.test(ok) && !RUSSIAN_WORDS.test(ok), ok);
  for (const bad of ['Неправильно!', 'Це помилка', 'Ти програв']) assert.match(bad, HARSH, bad);
  for (const ok of ['Подивись ще раз', 'Майже!', 'Спробуй ще раз']) assert.doesNotMatch(ok, HARSH, ok);
});

// The grammar holds for every value: a noun after a number changes with it (1 зірка, 2-4 зірки, 5+ зірок), so a count
// stands after a label ("Зірки: {n} з 3"); a name or thing stands in the nominative, never after a preposition that
// would ask for another case ("для {name}", "з {item}").
const NUMBERS = new Set(['n', 'count', 'stars', 'total', 'from', 'to', 'a', 'b', 'left', 'done', 'max', 'level', 'num', 'score', 'round', 'rounds', 'min', 'h', 'm', 'next', 'pos', 'age', 'k', 'x', 'y', 'got', 'of', 'need', 'step', 'steps', 'moves', 'pairs', 'found', 'sum', 'seconds', 'minutes', 'days', 'price', 'pct', 'cents', 'euros', 'nr', 'number', 'col', 'row', 'mine', 'theirs', 'you', 'them', 'me', 'cpu', 'p1', 'p2', 'free', 'all', 'lives', 'points', 'hits', 'want', 'have', 'size', 'rows', 'cols', 'tries', 'c', 'd', 'goal']);
// a time, a price and the brand name never change their form (the phrase, "2,50 €", Bazibo)
const FIXED = new Set(['time', 'say', 'lateSay', 'earlySay', 'late', 'early', 'dig', 'brand', 'price', 'a', 'b', 'c', 'h', 'm', 'pos', 'next']);
test('uk: no noun glued after a count, no name after a preposition that asks for another case', () => {
  const glued = [];
  const cased = [];
  // read one by one: a sum or a jump (the number on its own), Klok's marks (only 2-4 of them), a price in євро (it never
  // changes), colours as the subject, and the item strings that carry the case their frame needs: Aankleden's
  // accusative (aankleden.the.*), Keukentje's genitive after для (keuken.the.*), Verstoppertje's after без (verstop.bare.*)
  const READ = new Set(['keuken.belongs.sg', 'keuken.belongs.n', 'keuken.belongs.pl', 'keuken.lacks', 'verstop.other','aankleden.printSet', 'kangoeroe.lead.add', 'kangoeroe.lead.skipOn', 'kangoeroe.lead.skipBack', 'kangoeroe.hopOn', 'kangoeroe.hopBack',
    'klok.whyMarks', 'reis.say.gat', 'reis.say.tien', 'tafels.sumAria', 'tafels.sumDone', 'tafels.bord.sumAria', 'tafels.bord.taken',
    'verf.wheel.right', 'verf.wheel.try', 'verf.wheel.help', 'winkel.pips']);
  for (const [k, v] of Object.entries(UK)) {
    if (READ.has(k)) continue;
    const en = T.en[k] || '';
    for (const m of v.matchAll(/\{(\w+)\}\s(\p{Ll}+)/gu)) {
      // a count before a noun only where the English puts a plural noun after it too ("{n} stars": the form that would break)
      if (NUMBERS.has(m[1]) && new RegExp(`\\{${m[1]}\\}\\s\\p{Ll}+s\\b`, 'u').test(en) && !/^(з|із|зі|і|й|та|або|на|до|проти|хв|год|с|см|м|км|кг|г|л|мл|млн|млрд|тис)$/u.test(m[2])) glued.push(`${k}: ${v}`);
    }
    for (const m of v.matchAll(/(?<!\p{L})(для|з|із|зі|від|до|у|в|про|без|біля|після|серед|над|під|перед|за|між|через|до)\s\{(\w+)\}/giu)) {
      if (!NUMBERS.has(m[2]) && !FIXED.has(m[2])) cased.push(`${k}: ${v}`);
    }
  }
  assert.deepEqual(glued, []);
  assert.deepEqual(cased, []);
});

test('the test build, the brand and the Settings button speak Ukrainian', () => {
  for (const k of Object.keys(TEST_BUILD_ON.strings.nl)) assert.ok(TEST_BUILD_ON.strings.uk?.[k]?.trim(), `testBuild uk ${k}`);
  assert.ok(BRAND.tagline.uk && BRAND.lore.uk);
  assert.match(read('web/index.html'), /<button type="button" class="seg-btn" data-lang="uk" lang="uk" hidden>Українська<\/button>/);
  // long Ukrainian words break by the browser's dictionary instead of sticking out
  assert.match(read('web/css/style.css'), /html:lang\(uk\) \{ -webkit-hyphens: auto; hyphens: auto;/);
});

test('Cyrillic in the app\'s own font: a Nunito subset by unicode-range, precached for offline play', () => {
  const css = read('web/css/style.css');
  assert.match(css, /src: url\("\.\.\/fonts\/bazibo-sans-cyrillic\.woff2"\) format\("woff2"\);[\s\S]{0,120}unicode-range: U\+0400-045F, U\+0490-0491, U\+2116;/);
  assert.match(read('web/sw.js'), /'fonts\/bazibo-sans-cyrillic\.woff2',/);
  const woff = readFileSync(new URL('../web/fonts/bazibo-sans-cyrillic.woff2', import.meta.url));
  assert.equal(woff.subarray(0, 4).toString('latin1'), 'wOF2');
  assert.match(read('CREDITS.md'), /bazibo-sans-cyrillic\.woff2/);
});

test('a Ukrainian device gets its language only while the flag is on; a saved choice likewise', () => {
  withFlags({ 'taal-uk': false }, () => {
    assert.equal(pickLang(null, ['uk-UA', 'uk']), 'nl', 'the old fallback');
    assert.equal(pickLang(null, ['uk-UA', 'en-GB']), 'en');
    assert.equal(pickLang('uk', ['uk-UA']), 'nl', 'a saved or transferred uk is ignored');
    assert.equal(urlLang('?lang=uk'), null);
  });
  withFlags({ 'taal-uk': true }, () => {
    assert.equal(pickLang(null, ['uk-UA']), 'uk');
    assert.equal(pickLang(null, ['uk', 'nl']), 'uk');
    assert.equal(pickLang('nl', ['uk-UA']), 'nl', 'a saved choice wins');
    assert.equal(urlLang('?lang=uk'), 'uk');
    assert.equal(canonicalHome('?lang=uk'), 'https://bazibo.nl/', 'no search-engine address of its own');
    setLang('uk');
    assert.equal(getLang(), 'uk');
    assert.equal(t('settings.title'), UK['settings.title']);
    setLang('nl');
  });
});

test('a missing Ukrainian key falls back to English, then Dutch', () => {
  const key = 'settings.title';
  const mine = UK[key];
  const en = T.en[key];
  setLang('uk');
  try {
    assert.equal(t(key), mine);
    delete UK[key];
    assert.equal(t(key), en);
    delete T.en[key];
    assert.equal(t(key), T.nl[key]);
  } finally {
    UK[key] = mine;
    T.en[key] = en;
    setLang('nl');
  }
});

test('the parental gate asks in Ukrainian words', () => {
  for (let k = 0; k < 7; k += 1) {
    const r = () => k / 7 + 0.01;
    assert.match(makeQuestion(r, 'uk').text, /^Скільки буде (шість|сім|вісім|дев’ять|десять|одинадцять|дванадцять) помножити на (три|чотири|п’ять|шість|сім|вісім|дев’ять)\?$/);
  }
  const g = createGate({ rand: () => 0, lang: 'uk' });
  assert.equal(g.question, 'Скільки буде шість помножити на три?');
  assert.equal(g.check('18'), 'pass');
});

test('numbers in words in Ukrainian (the gate in Tafels): тисяча, дві тисячі, п’ять тисяч', () => {
  const want = {
    1000: 'тисяча',
    2000: 'дві тисячі',
    2111: 'дві тисячі сто одинадцять',
    3021: 'три тисячі двадцять один',
    4362: 'чотири тисячі триста шістдесят два',
    5200: 'п’ять тисяч двісті',
    8457: 'вісім тисяч чотириста п’ятдесят сім',
    9999: 'дев’ять тисяч дев’ятсот дев’яносто дев’ять',
    7640: 'сім тисяч шістсот сорок',
    6815: 'шість тисяч вісімсот п’ятнадцять',
  };
  for (const [n, w] of Object.entries(want)) assert.equal(numberWords(Number(n), 'uk'), w, n);
  const gen = (seed) => {
    let x = seed;
    return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  };
  for (let k = 1; k <= 300; k += 1) {
    const c = makeNumberQuestion(gen(k), 'uk');
    assert.match(c.text, /^Яке це число: [абвгґдеєжзиіїйклмнопрстуфхцчшщьюя’ ]+\?$/u);
    assert.equal(c.answer, makeNumberQuestion(gen(k), 'nl').answer);
  }
});

test('the word games wait for Ukrainian words: no tile, no word rounds', () => {
  for (const id of WORD_GAMES) assert.equal(hiddenForLang(id, 'uk', () => true), true, id);
  for (const part of ['slang-letters', 'doolhof-word']) assert.equal(hiddenForLang(part, 'uk', () => true), true, part);
  for (const g of GAMES.filter((x) => !WORD_GAMES.includes(x.id))) assert.equal(hiddenForLang(g.id, 'uk'), false, g.id);
});

test('the website price, Voorlezen and a transferred choice in Ukrainian', () => {
  assert.match(read('web/js/main.js'), /\['de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk'\]\.includes\(getLang\(\)\) \? WEB_PRICE\.replace/);
  assert.equal(speechLang('uk'), 'uk-UA');
  assert.match(read('web/js/transfer.js'), /\['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk'\]\.includes\(s\.lang\)/);
});
