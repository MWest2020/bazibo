// Czech, Swedish and Turkish (docs/reference/i18n-cs-sv-tr.md): every string in all three, always the familiar "you"
// (ty, du, sen), the word games hidden, numbers and names never glued into grammar that breaks, and each language only
// where its release flag ('taal-cs', 'taal-sv', 'taal-tr') is on: true in web/ since Mark's word of 24 Dec 2026 (before:
// false, shown only by the separate preview, tools/preview-flags.txt, tools/stage-accept.sh --preview).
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
import '../web/js/random.js';

const GAMES_DIR = new URL('../web/games/', import.meta.url);
for (const id of readdirSync(GAMES_DIR)) await import(new URL(`${id}/strings.js`, GAMES_DIR));

const T = allStrings();
const NEW = ['cs', 'sv', 'tr'];
const FLAG = { cs: 'taal-cs', sv: 'taal-sv', tr: 'taal-tr' };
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

test('Czech, Swedish and Turkish have tables, each behind its own flag, live (true) since Mark\'s word of 24 Dec 2026', () => {
  const preview = read('tools/preview-flags.txt').split('\n').map((x) => x.replace(/#.*/, '').trim()).filter(Boolean);
  for (const l of NEW) {
    assert.ok(LANGS.includes(l), l);
    assert.equal(LANG_FLAGS[l], FLAG[l]);
    // live on Mark's "turks, zweeds en fins mogen door" / "czech bedoelde ik" (chat, 24 Dec 2026); false only after a kill
    assert.ok(RELEASE[FLAG[l]] === true || RELEASE[FLAG[l]] === false, `${FLAG[l]}: true (live) or false (killed)`);
    assert.ok(!preview.includes(FLAG[l]) || RELEASE[FLAG[l]] === false, `${FLAG[l]} on tools/preview-flags.txt only while false`);
  }
  // with the flags false (a kill): off for players and on the acceptance site (whose TEST_ON turns only 'test' flags on)
  for (const testOn of [false, true]) {
    useFlags(resolveFlags({ ...RELEASE, 'taal-cs': false, 'taal-sv': false, 'taal-tr': false }, testOn));
    try {
      for (const l of NEW) assert.ok(!availableLangs().includes(l), `${l} with TEST_ON ${testOn}`);
    } finally {
      useFlags(RELEASE);
    }
  }
  // as they are in web/: on for players and on the acceptance site
  for (const testOn of [false, true]) {
    useFlags(resolveFlags(RELEASE, testOn));
    try {
      for (const l of NEW) assert.equal(availableLangs().includes(l), RELEASE[FLAG[l]] === true, `${l} with TEST_ON ${testOn}`);
    } finally {
      useFlags(RELEASE);
    }
  }
  // the preview's copy: the flag as 'test' with the test build
  useFlags(resolveFlags({ ...RELEASE, 'taal-cs': 'test', 'taal-sv': 'test', 'taal-tr': 'test' }, true));
  try {
    for (const l of NEW) assert.ok(availableLangs().includes(l), l);
  } finally {
    useFlags(RELEASE);
  }
  // each flag alone
  withFlags({ 'taal-cs': true, 'taal-sv': false, 'taal-tr': false }, () => assert.deepEqual(availableLangs().filter((l) => NEW.includes(l)), ['cs']));
  withFlags({ 'taal-cs': false, 'taal-sv': true, 'taal-tr': false }, () => assert.deepEqual(availableLangs().filter((l) => NEW.includes(l)), ['sv']));
  withFlags({ 'taal-cs': false, 'taal-sv': false, 'taal-tr': true }, () => assert.deepEqual(availableLangs().filter((l) => NEW.includes(l)), ['tr']));
});

for (const l of NEW) {
  test(`${l}: every key exists, not empty, with exactly the Dutch placeholders`, () => {
    const keys = Object.keys(T.nl);
    assert.ok(keys.length > 3000, `only ${keys.length} keys`);
    const missing = keys.filter((k) => typeof T[l][k] !== 'string' || !T[l][k].trim());
    assert.deepEqual(missing, [], `missing in ${l}: ${missing.slice(0, 20).join(', ')}`);
    for (const k of Object.keys(T[l])) assert.ok(k in T.nl, `${k} is only in ${l}`);
    for (const k of keys) assert.deepEqual(placeholders(T[l][k]), placeholders(T.nl[k]), `${k}: ${l} placeholders`);
  });

  test(`${l}: no soft hyphens copied, no Dutch or English left in a long sentence, no straight double quote`, () => {
    // a soft hyphen only where we put one on purpose: a long game or shelf name on a home tile (as German does)
    assert.deepEqual(Object.keys(T[l]).filter((k) => T[l][k].includes('\u00ad') && !/^(games|verhalen\.shelf)\./.test(k)), []);
    const long = (k) => T.nl[k].split(/\s+/).length >= 6;
    assert.deepEqual(Object.keys(T.nl).filter((k) => long(k) && T[l][k] === T.nl[k] && T.nl[k] !== T.en[k]), []);
    assert.deepEqual(Object.keys(T.nl).filter((k) => long(k) && T[l][k] === T.en[k] && T.nl[k] !== T.en[k]), []);
    assert.deepEqual(Object.keys(T[l]).filter((k) => T[l][k].includes('"')), []);
  });
}

test('Turkish never glues a suffix onto a placeholder (its vowel harmony would depend on the value)', () => {
  const glued = Object.entries(T.tr).filter(([, v]) => /\}['’]?\p{Ll}/u.test(v));
  assert.deepEqual(glued.map(([k, v]) => `${k}: ${v}`), []);
  for (const bad of ['{name}’in sırası', '{n}de', "{item}'ı"]) assert.match(bad, /\}['’]?\p{Ll}/u);
  for (const ok of ['Sıra: {name}', '{n} yıldız', '{name} kazandı!']) assert.doesNotMatch(ok, /\}['’]?\p{Ll}/u);
});

// the familiar "you" (ty, du, sen) also to parents, as German du and French tu; never "wrong" or "lost"
const POLITE = {
  cs: /(^|[^\p{L}])(Vás|Vám|Váš|Vaše|Vašeho|Vaši|Vámi|Vašich|Vašim)(?![\p{L}])/u,
  sv: /(^|[^\p{L}])(Ni|Er|Era|Ert|Eder)(?![\p{L}])(?! \p{Lu})/u,
  tr: /(^|[^\p{L}])(siz|sizin|size|sizi|sizinle|lütfen)(?![\p{L}])/iu,
};
const HARSH = {
  cs: /(^|[^\p{L}])(špatně|špatná|špatný|špatné|chyba|chybně|prohrál|prohrála|prohrálo|prohráli|prohra)(?![\p{L}])/iu,
  sv: /(^|[^\p{L}])(fel|felaktig|felaktigt|förlorade|förlorat|förlust)(?![\p{L}])/iu,
  tr: /(^|[^\p{L}])(yanlış|yanlışsın|kaybettin|kaybettiniz|kaybettik|hata|hatalı)(?![\p{L}])/iu,
};
for (const l of NEW) {
  test(`${l}: always the familiar form, never the polite one`, () => {
    // a story's characters talking to several others (the elephants to the mice, the heron to the frogs) is plural, not polite
    const PLURAL = ['verhalen.olifanten.5', 'verhalen.olifanten.9', 'verhalen.kikkers.4'];
    const polite = Object.entries(T[l]).filter(([k, v]) => POLITE[l].test(v) && !PLURAL.includes(k));
    assert.deepEqual(polite.map(([k, v]) => `${k}: ${v}`), []);
    for (const v of [...Object.values(TEST_BUILD_ON.strings[l]), BRAND.tagline[l], BRAND.lore[l]]) assert.doesNotMatch(v, POLITE[l]);
  });
  test(`${l}: never says the child is wrong or lost`, () => {
    const harsh = Object.entries(T[l]).filter(([k, v]) => HARSH[l].test(v) && !k.endsWith('Aria'));
    assert.deepEqual(harsh.map(([k, v]) => `${k}: ${v}`), []);
  });
}
test('the word checks catch what they should', () => {
  for (const bad of ['Děkujeme Vám', 'Váš kód', 'pro Vaše dítě']) assert.match(bad, POLITE.cs, bad);
  for (const ok of ['Tvůj kód', 'vaše hra (vy dva)', 'Vysvětlení']) assert.doesNotMatch(ok, POLITE.cs, ok);
  for (const bad of ['Vill Ni spela?', 'Er kod']) assert.match(bad, POLITE.sv, bad);
  for (const ok of ['Vill ni två spela?', 'Din kod', 'Nils']) assert.doesNotMatch(ok, POLITE.sv, ok);
  for (const bad of ['Lütfen dokunun', 'Sizin kodunuz']) assert.match(bad, POLITE.tr, bad);
  for (const ok of ['Senin kodun', 'Dokun', 'sizler']) assert.doesNotMatch(ok, POLITE.tr, ok);
  for (const bad of ['Det är fel', 'To je špatně', 'Yanlış!']) assert.ok(NEW.some((l) => HARSH[l].test(bad)), bad);
  for (const ok of ['Titta igen', 'Podívej se znovu', 'Bir daha bak', 'felfri']) assert.ok(NEW.every((l) => !HARSH[l].test(ok)), ok);
});

test('the test build, the brand and the Settings buttons speak Czech, Swedish and Turkish', () => {
  for (const l of NEW) {
    for (const k of Object.keys(TEST_BUILD_ON.strings.nl)) assert.ok(TEST_BUILD_ON.strings[l]?.[k]?.trim(), `testBuild ${l} ${k}`);
    assert.ok(BRAND.tagline[l] && BRAND.lore[l], l);
  }
  const html = read('web/index.html');
  assert.match(html, /<button type="button" class="seg-btn" data-lang="cs" lang="cs" hidden>Čeština<\/button>/);
  assert.match(html, /<button type="button" class="seg-btn" data-lang="sv" lang="sv" hidden>Svenska<\/button>/);
  assert.match(html, /<button type="button" class="seg-btn" data-lang="tr" lang="tr" hidden>Türkçe<\/button>/);
  // long Czech and Turkish words break by the browser's dictionary instead of sticking out
  assert.match(read('web/css/style.css'), /html:lang\(cs\), html:lang\(sv\), html:lang\(tr\) \{ -webkit-hyphens: auto; hyphens: auto;/);
});

test('a Czech, Swedish or Turkish device gets its language only while its flag is on; a saved choice likewise', () => {
  withFlags({ 'taal-cs': false, 'taal-sv': false, 'taal-tr': false }, () => {
    assert.equal(pickLang(null, ['cs-CZ', 'cs']), 'nl', 'the old fallback');
    assert.equal(pickLang(null, ['sv-SE', 'en-GB']), 'en');
    assert.equal(pickLang('tr', ['tr-TR']), 'nl', 'a saved or transferred tr is ignored');
    for (const l of NEW) assert.equal(urlLang(`?lang=${l}`), null);
  });
  withFlags({ 'taal-cs': true, 'taal-sv': true, 'taal-tr': true }, () => {
    assert.equal(pickLang(null, ['cs-CZ']), 'cs');
    assert.equal(pickLang(null, ['sv-FI', 'nl']), 'sv');
    assert.equal(pickLang(null, ['tr-TR']), 'tr');
    assert.equal(pickLang('nl', ['tr-TR']), 'nl', 'a saved choice wins');
    for (const l of NEW) {
      assert.equal(urlLang(`?lang=${l}`), l);
      assert.equal(canonicalHome(`?lang=${l}`), 'https://bazibo.nl/', 'no search-engine address of its own');
      setLang(l);
      assert.equal(getLang(), l);
      assert.equal(t('settings.title'), T[l]['settings.title']);
    }
    setLang('nl');
  });
});

test('a missing Czech, Swedish or Turkish key falls back to English, then Dutch', () => {
  const key = 'settings.title';
  for (const l of NEW) {
    const mine = T[l][key];
    const en = T.en[key];
    setLang(l);
    try {
      assert.equal(t(key), mine);
      delete T[l][key];
      assert.equal(t(key), en);
      delete T.en[key];
      assert.equal(t(key), T.nl[key]);
    } finally {
      T[l][key] = mine;
      T.en[key] = en;
      setLang('nl');
    }
  }
});

test('the parental gate asks in Czech, Swedish and Turkish words', () => {
  const six = '(šest|sedm|osm|devět|deset|jedenáct|dvanáct)';
  const three = '(tři|čtyři|pět|šest|sedm|osm|devět)';
  for (let k = 0; k < 7; k += 1) {
    const r = () => k / 7 + 0.01;
    assert.match(makeQuestion(r, 'cs').text, new RegExp(`^Kolik je ${six} krát ${three}\\?$`));
    assert.match(makeQuestion(r, 'sv').text, /^Vad är (sex|sju|åtta|nio|tio|elva|tolv) gånger (tre|fyra|fem|sex|sju|åtta|nio)\?$/);
    assert.match(makeQuestion(r, 'tr').text, /^(Altı|Yedi|Sekiz|Dokuz|On|On bir|On iki) kere (üç|dört|beş|altı|yedi|sekiz|dokuz) kaç eder\?$/);
  }
  const cases = { cs: 'Kolik je šest krát tři?', sv: 'Vad är sex gånger tre?', tr: 'Altı kere üç kaç eder?' };
  for (const l of NEW) {
    const g = createGate({ rand: () => 0, lang: l });
    assert.equal(g.question, cases[l]);
    assert.equal(g.check('18'), 'pass');
  }
});

test('numbers in words, Czech, Swedish and Turkish (the gate in Tafels)', () => {
  const want = {
    cs: {
      2000: 'dva tisíce',
      2111: 'dva tisíce sto jedenáct',
      4362: 'čtyři tisíce tři sta šedesát dva',
      5200: 'pět tisíc dvě stě',
      8457: 'osm tisíc čtyři sta padesát sedm',
      9999: 'devět tisíc devět set devadesát devět',
      3021: 'tři tisíce dvacet jedna',
    },
    sv: {
      2000: 'tvåtusen',
      2111: 'tvåtusen etthundraelva',
      4362: 'fyratusen trehundrasextiotvå',
      8457: 'åttatusen fyrahundrafemtiosju',
      9999: 'niotusen niohundranittionio',
      1000: 'ettusen',
    },
    tr: {
      1000: 'bin',
      2000: 'iki bin',
      2111: 'iki bin yüz on bir',
      4362: 'dört bin üç yüz altmış iki',
      8457: 'sekiz bin dört yüz elli yedi',
      9999: 'dokuz bin dokuz yüz doksan dokuz',
    },
  };
  for (const l of NEW) for (const [n, w] of Object.entries(want[l])) assert.equal(numberWords(Number(n), l), w, `${l} ${n}`);
  const gen = (seed) => {
    let x = seed;
    return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  };
  for (let k = 1; k <= 300; k += 1) {
    const c = makeNumberQuestion(gen(k), 'cs');
    assert.match(c.text, /^Které číslo to je: [a-zěščřžýáíéůú ]+\?$/);
    assert.match(makeNumberQuestion(gen(k), 'sv').text, /^Vilket tal är det här: [a-zåäö ]+\?$/);
    assert.match(makeNumberQuestion(gen(k), 'tr').text, /^Bu hangi sayı: [a-zçğıöşü ]+\?$/);
    assert.equal(makeNumberQuestion(gen(k), 'tr').answer, c.answer);
  }
});

test('the word games wait for Czech, Swedish and Turkish words: no tile, no word rounds', () => {
  for (const l of NEW) {
    for (const id of WORD_GAMES) assert.equal(hiddenForLang(id, l, () => true), true, `${l} ${id}`);
    for (const part of ['slang-letters', 'doolhof-word']) assert.equal(hiddenForLang(part, l, () => true), true, `${l} ${part}`);
    for (const g of GAMES.filter((x) => !WORD_GAMES.includes(x.id))) assert.equal(hiddenForLang(g.id, l), false, `${l} ${g.id}`);
  }
});

test('the website price and Voorlezen in Czech, Swedish and Turkish', () => {
  assert.match(read('web/js/main.js'), /\['de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk'\]\.includes\(getLang\(\)\) \? WEB_PRICE\.replace\(\/\^€\\s\?\(\[\\d\.,\]\+\)\$\/, '\$1\\u00a0€'\)/);
  assert.equal(speechLang('cs'), 'cs-CZ');
  assert.equal(speechLang('sv'), 'sv-SE');
  assert.equal(speechLang('tr'), 'tr-TR');
  // a transferred choice of language is kept as it is (pickLang decides whether it counts)
  assert.match(read('web/js/transfer.js'), /\['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk'\]\.includes\(s\.lang\)/);
});
