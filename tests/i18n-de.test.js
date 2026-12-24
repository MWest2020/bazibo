// German, step 1 (docs/reference/i18n-de.md): every string in German, always "du", and German only
// for players while its release flag 'taal-de' is on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { LANGS, allStrings, availableLangs, pickLang, setLang, getLang, t } from '../web/js/i18n.js';
import { RELEASE, resolveFlags, useFlags } from '../web/js/release.js';
import { BRAND } from '../web/js/brand.js';
import { makeQuestion, createGate } from '../web/js/parental-gate.js';
import { urlLang, canonicalHome } from '../web/js/seo.js';
import { GAMES, WORD_GAMES, hiddenForLang } from '../web/js/games.js';
import { TEST_BUILD as TEST_BUILD_ON } from '../tools/test-build.on.js';
import '../web/js/random.js';

const GAMES_DIR = new URL('../web/games/', import.meta.url);
for (const id of readdirSync(GAMES_DIR)) await import(new URL(`${id}/strings.js`, GAMES_DIR));

const T = allStrings();
const placeholders = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
// German may leave a placeholder out where its grammar needs it (a gendered "deinem/deiner" before
// a thing's name), never add one. Each key that does is listed here, with the one it leaves out.
const DROPPED = {
  'winkel.say.thanks': ['item'],
  'winkel.say.thanksFood': ['item'],
};

const withFlag = (on, fn) => {
  useFlags(resolveFlags({ ...RELEASE, 'taal-de': on, 'taal-fr': false, 'taal-es': false, 'taal-cs': false, 'taal-sv': false, 'taal-tr': false }, false)); // German alone (French and Spanish: i18n-fr-es.test.js; Czech, Swedish, Turkish: i18n-cs-sv-tr.test.js)
  try {
    return fn();
  } finally {
    useFlags(RELEASE);
  }
};

test('German is a language with a table, behind the flag taal-de', () => {
  assert.ok(LANGS.includes('de'));
  assert.ok(RELEASE['taal-de'] === true || RELEASE['taal-de'] === false, 'live since Mark\'s "Top, mag door (live)!" (8 Dec 2026); false only after a kill');
  withFlag(false, () => assert.deepEqual(availableLangs(), ['nl', 'en']));
  withFlag(true, () => assert.deepEqual(availableLangs(), ['nl', 'en', 'de']));
});

test('every key exists in German, not empty, with no placeholder the Dutch does not have', () => {
  const keys = Object.keys(T.nl);
  assert.ok(keys.length > 3000, `only ${keys.length} keys`);
  const missing = keys.filter((k) => typeof T.de[k] !== 'string' || !T.de[k].trim());
  assert.deepEqual(missing, [], `missing in de: ${missing.slice(0, 20).join(', ')}`);
  for (const k of Object.keys(T.de)) assert.ok(k in T.nl, `${k} is only in German`);
  for (const k of keys) {
    const nl = placeholders(T.nl[k]);
    const de = placeholders(T.de[k]);
    const extra = de.filter((p) => !nl.includes(p));
    assert.deepEqual(extra, [], `${k}: German has {${extra}} that Dutch has not`);
    const left = nl.filter((p) => !de.includes(p));
    assert.deepEqual(left, DROPPED[k] || [], `${k}: German leaves out {${left}}`);
  }
  for (const k of Object.keys(DROPPED)) assert.ok(k in T.nl, `DROPPED names ${k}, which is not a key`);
});

test('the test build and the brand speak German too', () => {
  for (const k of Object.keys(TEST_BUILD_ON.strings.nl)) assert.ok(TEST_BUILD_ON.strings.de?.[k]?.trim(), `testBuild ${k}`);
  assert.ok(BRAND.tagline.de && BRAND.lore.de);
});

// "du", never "Sie" (Mark's plan, 7 Dec 2026: children of 3 to 10)
const POLITE = /(^|[^\p{L}])(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres)(?![\p{L}])/u;
test('German always says du: no Sie, Ihnen or Ihr in any string', () => {
  const polite = Object.entries(T.de).filter(([, v]) => POLITE.test(v));
  assert.deepEqual(polite.map(([k, v]) => `${k}: ${v}`), []);
  for (const v of [...Object.values(TEST_BUILD_ON.strings.de), BRAND.tagline.de, BRAND.lore.de]) assert.doesNotMatch(v, POLITE);
  assert.match('Hast du Lust?', /du/);
  for (const bad of ['Möchten Sie spielen?', 'Ihr Kind', 'Wir danken Ihnen.', 'Sie.']) assert.match(bad, POLITE, bad);
  for (const ok of ['Siehst du?', 'Sieben', 'die Ziege frisst sie', 'Ihrig']) assert.doesNotMatch(ok, POLITE, ok);
});

test('German never says the child is wrong or lost', () => {
  const harsh = Object.entries(T.de).filter(([k, v]) => /\b(falsch|verloren)\b/i.test(v) && !k.endsWith('Aria'));
  assert.deepEqual(harsh.map(([k, v]) => `${k}: ${v}`), []);
});

test('a German device gets German only while the flag is on; a saved choice likewise', () => {
  withFlag(false, () => {
    assert.equal(pickLang(null, ['de-DE', 'de']), 'nl', 'the old fallback');
    assert.equal(pickLang(null, ['de-DE', 'en-GB']), 'en');
    assert.equal(pickLang('de', ['de-DE']), 'nl', 'a saved or transferred de is ignored');
    assert.equal(urlLang('?lang=de'), null);
  });
  withFlag(true, () => {
    assert.equal(pickLang(null, ['de-AT']), 'de');
    assert.equal(pickLang(null, ['de-CH', 'nl']), 'de');
    assert.equal(pickLang('nl', ['de-DE']), 'nl', 'a saved choice wins');
    assert.equal(pickLang('de', ['nl-NL']), 'de');
    assert.equal(urlLang('?lang=de'), 'de');
    setLang('de');
    assert.equal(getLang(), 'de');
    assert.equal(t('settings.title'), T.de['settings.title']);
    assert.equal(t('common.ok'), T.de['common.ok']);
    setLang('nl');
  });
  // search engines get no German address before German has its own parents' pages (step 3)
  withFlag(true, () => assert.equal(canonicalHome('?lang=de'), 'https://bazibo.nl/'));
});

test('a missing German key falls back to English, then Dutch', () => {
  const key = 'settings.title'; // Instellingen, Settings, Einstellungen
  assert.equal(new Set([T.nl[key], T.en[key], T.de[key]]).size, 3);
  const de = T.de[key];
  const en = T.en[key];
  setLang('de');
  try {
    assert.equal(t(key), de);
    delete T.de[key];
    assert.equal(t(key), en);
    delete T.en[key];
    assert.equal(t(key), T.nl[key]);
  } finally {
    T.de[key] = de;
    T.en[key] = en;
    setLang('nl');
  }
});

test('setLang takes any language with a table; which one a player gets is pickLang and Settings, both through the flag', () => {
  setLang('de');
  assert.equal(getLang(), 'de');
  setLang('xx');
  assert.equal(getLang(), 'de', 'no table, no switch');
  setLang('nl');
});

test('the parental gate asks in German words', () => {
  const q = makeQuestion(() => 0.5, 'de');
  assert.match(q.text, /^Wie viel ist (sechs|sieben|acht|neun|zehn|elf|zwölf) mal (drei|vier|fünf|sechs|sieben|acht|neun)\?$/);
  const gate = createGate({ rand: () => 0, lang: 'de' });
  assert.equal(gate.question, 'Wie viel ist sechs mal drei?');
  assert.equal(gate.check('18'), 'pass');
});

test('the word games wait for German words (step 2): no tile, no word rounds, only in German', () => {
  // with woorden-de off (as a kill leaves it; live since Mark's "alles mag live", 15 Dec 2026): every word game waits
  const off = () => false;
  for (const id of WORD_GAMES) {
    assert.ok(GAMES.some((g) => g.id === id), id);
    assert.equal(hiddenForLang(id, 'de', off), true, id);
    assert.equal(hiddenForLang(id, 'nl'), false, id);
    assert.equal(hiddenForLang(id, 'en'), false, id);
  }
  for (const part of ['slang-letters', 'doolhof-word']) assert.equal(hiddenForLang(part, 'de', off), true, part);
  // step 2 (#261): with the release flag woorden-de on, the games that have German words come back in German, the rest wait
  const on = (f) => f === 'woorden-de';
  assert.equal(hiddenForLang('woordzoeker', 'de', on), false);
  for (const id of ['letters', 'zweeds', 'slang-letters', 'doolhof-word']) assert.equal(hiddenForLang(id, 'de', on), true, id);
  assert.equal(hiddenForLang('woordzoeker', 'de', () => false), true);
  for (const g of GAMES.filter((x) => !WORD_GAMES.includes(x.id))) assert.equal(hiddenForLang(g.id, 'de'), false, g.id);
  // main.js hides the tile and refuses to open it; Slangetje and Egeltje hide their word parts
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /hiddenForLang\(tile\.dataset\.game, lang\)/);
  assert.match(main, /openGame: \(id\) => SHOWN\.some\(\(g\) => g\.id === id\) && !hiddenForLang\(id, getLang\(\)\)/);
  for (const [game, part] of [['slang', 'slang-'], ['doolhof', 'doolhof-']]) {
    const src = readFileSync(new URL(`../web/games/${game}/${game}.js`, import.meta.url), 'utf8');
    assert.ok(src.includes(`hiddenForLang(\`${part}`) || src.includes(`hiddenForLang('${part}`), game);
  }
});

test('Settings offers Deutsch, hidden unless German is on', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /<button type="button" class="seg-btn" data-lang="de" lang="de" hidden>Deutsch<\/button>/);
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /b\.hidden = !availableLangs\(\)\.includes\(b\.dataset\.lang\)/);
});
