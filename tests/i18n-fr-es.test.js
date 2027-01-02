// French and Spanish (docs/reference/i18n-fr-es.md): every string in both, always "tu" / "tú", the word games
// hidden, and each language only for players while its release flag ('taal-fr', 'taal-es') is on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { LANGS, LANG_FLAGS, allStrings, availableLangs, pickLang, setLang, getLang, t } from '../web/js/i18n.js';
import { RELEASE, resolveFlags, useFlags } from '../web/js/release.js';
import { BRAND } from '../web/js/brand.js';
import { makeQuestion, makeNumberQuestion, numberWords, createGate } from '../web/js/parental-gate.js';
import { urlLang, canonicalHome } from '../web/js/seo.js';
import { GAMES, WORD_GAMES, hiddenForLang } from '../web/js/games.js';
import { phrase, phrase24, partWord } from '../web/games/klok/time.js';
import { money } from '../web/games/winkel/rules.js';
import { nameIn } from '../web/games/kaart/names-de.js';
import { speechLang } from '../web/js/voorlezen.js';
import { TEST_BUILD as TEST_BUILD_ON } from '../tools/test-build.on.js';
import '../web/js/random.js';

const GAMES_DIR = new URL('../web/games/', import.meta.url);
for (const id of readdirSync(GAMES_DIR)) await import(new URL(`${id}/strings.js`, GAMES_DIR));

const T = allStrings();
const NEW = ['fr', 'es'];
const placeholders = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
// A placeholder a language leaves out where its grammar needs it (never one added): key -> the ones left out.
const DROPPED = { fr: { 'winkel.say.thanks': ['item'], 'winkel.say.thanksFood': ['item'] }, es: {} }; // French "ton/ta" would have to agree with the thing's gender (German drops it in the same place)

const withFlags = (flags, fn) => {
  useFlags(resolveFlags({ ...RELEASE, ...flags }, false));
  try {
    return fn();
  } finally {
    useFlags(RELEASE);
  }
};

test('French and Spanish are languages with a table, each behind its own flag, a preview (test) for now', () => {
  for (const l of NEW) assert.ok(LANGS.includes(l), l);
  assert.equal(LANG_FLAGS.fr, 'taal-fr');
  assert.equal(LANG_FLAGS.es, 'taal-es');
  for (const f of ['taal-fr', 'taal-es']) assert.ok(RELEASE[f] === 'test' || RELEASE[f] === true || RELEASE[f] === false, f);
  // off where players are while 'test': released() says false without the test build
  withFlags({}, () => {
    if (RELEASE['taal-fr'] === 'test') assert.ok(!availableLangs().includes('fr'));
    if (RELEASE['taal-es'] === 'test') assert.ok(!availableLangs().includes('es'));
  });
  withFlags({ 'taal-fr': false, 'taal-es': false }, () => assert.deepEqual(availableLangs().filter((l) => NEW.includes(l)), []));
  withFlags({ 'taal-fr': true, 'taal-es': false }, () => assert.deepEqual(availableLangs().filter((l) => NEW.includes(l)), ['fr']));
  withFlags({ 'taal-fr': false, 'taal-es': true }, () => assert.deepEqual(availableLangs().filter((l) => NEW.includes(l)), ['es']));
  // each flag alone: German keeps its own flag
  withFlags({ 'taal-de': false, 'taal-fr': true, 'taal-es': true, 'taal-cs': false, 'taal-sv': false, 'taal-tr': false }, () => assert.deepEqual(availableLangs(), ['nl', 'en', 'fr', 'es'])); // Czech, Swedish, Turkish: i18n-cs-sv-tr.test.js
  // the test build turns 'test' on
  useFlags(resolveFlags({ ...RELEASE, 'taal-fr': 'test', 'taal-es': 'test' }, true));
  try {
    assert.ok(availableLangs().includes('fr') && availableLangs().includes('es'));
  } finally {
    useFlags(RELEASE);
  }
});

for (const l of NEW) {
  test(`${l}: every key exists, not empty, with no placeholder the Dutch does not have`, () => {
    const keys = Object.keys(T.nl);
    assert.ok(keys.length > 3000, `only ${keys.length} keys`);
    const missing = keys.filter((k) => typeof T[l][k] !== 'string' || !T[l][k].trim());
    assert.deepEqual(missing, [], `missing in ${l}: ${missing.slice(0, 20).join(', ')}`);
    for (const k of Object.keys(T[l])) assert.ok(k in T.nl, `${k} is only in ${l}`);
    for (const k of keys) {
      const nl = placeholders(T.nl[k]);
      const mine = placeholders(T[l][k]);
      assert.deepEqual(mine.filter((p) => !nl.includes(p)), [], `${k}: ${l} has a placeholder Dutch has not`);
      assert.deepEqual(nl.filter((p) => !mine.includes(p)), DROPPED[l][k] || [], `${k}: ${l} leaves out a placeholder`);
    }
  });

  test(`${l}: no soft hyphens copied, no Dutch left untranslated in a long sentence`, () => {
    const soft = Object.entries(T[l]).filter(([, v]) => v.includes('­'));
    assert.deepEqual(soft.map(([k]) => k), []);
    // a sentence of 6 words or more that is word for word the Dutch one was not translated
    const same = Object.keys(T.nl).filter((k) => T[l][k] === T.nl[k] && T.nl[k].split(/\s+/).length >= 6 && T.nl[k] !== T.en[k]);
    assert.deepEqual(same, [], `${l} the same as Dutch: ${same.slice(0, 10).join(', ')}`);
  });
}

test('the test build, the brand and the Settings buttons speak French and Spanish', () => {
  for (const l of NEW) {
    for (const k of Object.keys(TEST_BUILD_ON.strings.nl)) assert.ok(TEST_BUILD_ON.strings[l]?.[k]?.trim(), `testBuild ${l} ${k}`);
    assert.ok(BRAND.tagline[l] && BRAND.lore[l], l);
  }
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /<button type="button" class="seg-btn" data-lang="fr" lang="fr" hidden>Français<\/button>/);
  assert.match(html, /<button type="button" class="seg-btn" data-lang="es" lang="es" hidden>Español<\/button>/);
});

// "tu" and "tú", never "vous" or "usted" (as German says du everywhere); never "wrong" or "lost"
const POLITE = {
  fr: /(^|[^\p{L}])(vous|votre|vos)(?![\p{L}])/iu,
  es: /(^|[^\p{L}])(usted|ustedes|vosotros|vosotras)(?![\p{L}])/iu,
};
const HARSH = {
  fr: /(^|[^\p{L}])(faux|fausse|perdu|perdue|raté|ratée)(?![\p{L}])/iu,
  es: /(^|[^\p{L}])(incorrecto|incorrecta|perdiste|fallaste|equivocado|equivocada)(?![\p{L}])/iu,
};
for (const l of NEW) {
  test(`${l}: always the familiar form, never the polite one`, () => {
    const polite = Object.entries(T[l]).filter(([, v]) => POLITE[l].test(v));
    assert.deepEqual(polite.map(([k, v]) => `${k}: ${v}`), []);
    for (const v of [...Object.values(TEST_BUILD_ON.strings[l]), BRAND.tagline[l], BRAND.lore[l]]) assert.doesNotMatch(v, POLITE[l]);
  });
  test(`${l}: never says the child is wrong or lost`, () => {
    const harsh = Object.entries(T[l]).filter(([k, v]) => HARSH[l].test(v) && !k.endsWith('Aria'));
    assert.deepEqual(harsh.map(([k, v]) => `${k}: ${v}`), []);
  });
}
test('the word checks catch what they should', () => {
  for (const bad of ['Voulez-vous jouer ?', 'Votre enfant', 'vos jeux']) assert.match(bad, POLITE.fr, bad);
  for (const ok of ['Trouve-les', 'Vousse', 'avoue']) assert.doesNotMatch(ok, POLITE.fr, ok);
  for (const bad of ['¿Quiere usted jugar?', 'Ustedes ganan', 'vosotros']) assert.match(bad, POLITE.es, bad);
  for (const ok of ['Tú juegas', 'nosotros']) assert.doesNotMatch(ok, POLITE.es, ok);
});

test('French writes a non-breaking space before ? ! : ; and inside « », and the curly apostrophe', () => {
  const loose = Object.entries(T.fr).filter(
    ([k, v]) => k !== 'verhalen.rijstbal.song' && (/ [?!:;»]|« /.test(v) || /[^\s\u00a0\u202f?!=]([?!;»])/u.test(v) || /«[^\u00a0\u202f]/.test(v)),
  );
  assert.deepEqual(loose.map(([k, v]) => `${k}: ${v}`), []);
  const straight = Object.entries(T.fr).filter(([, v]) => v.includes("'"));
  assert.deepEqual(straight.map(([k, v]) => `${k}: ${v}`), []);
});

test('Spanish opens every question and exclamation with ¿ and ¡', () => {
  // a sentence that ends in ? or ! has its opening mark somewhere before it
  // (a sum with an open answer, "{a} × {b} = ?", is no question)
  const open = Object.entries(T.es).filter(([k, v]) => !/= \?$/.test(v) && k !== 'verhalen.rijstbal.song') // the Japanese refrain stays as it is
    .filter(([, v]) => (v.includes('?') && !v.includes('¿')) || (v.includes('!') && !v.includes('¡')));
  assert.deepEqual(open.map(([k, v]) => `${k}: ${v}`), []);
});

test('a French or Spanish device gets its language only while its flag is on; a saved choice likewise', () => {
  withFlags({ 'taal-fr': false, 'taal-es': false }, () => {
    assert.equal(pickLang(null, ['fr-FR', 'fr']), 'nl', 'the old fallback');
    assert.equal(pickLang(null, ['es-ES', 'en-GB']), 'en');
    assert.equal(pickLang('fr', ['fr-FR']), 'nl', 'a saved or transferred fr is ignored');
    assert.equal(pickLang('es', ['es-MX']), 'nl');
    assert.equal(urlLang('?lang=fr'), null);
    assert.equal(urlLang('?lang=es'), null);
  });
  withFlags({ 'taal-fr': true, 'taal-es': true }, () => {
    assert.equal(pickLang(null, ['fr-BE']), 'fr');
    assert.equal(pickLang(null, ['fr-CA', 'nl']), 'fr');
    assert.equal(pickLang(null, ['es-MX']), 'es');
    assert.equal(pickLang(null, ['es-419']), 'es');
    assert.equal(pickLang('nl', ['fr-FR']), 'nl', 'a saved choice wins');
    assert.equal(urlLang('?lang=fr'), 'fr');
    assert.equal(urlLang('?lang=es'), 'es');
    for (const l of NEW) {
      setLang(l);
      assert.equal(getLang(), l);
      assert.equal(t('settings.title'), T[l]['settings.title']);
    }
    setLang('nl');
  });
  // no search-engine address before French and Spanish have their own parents' pages
  withFlags({ 'taal-fr': true, 'taal-es': true }, () => {
    assert.equal(canonicalHome('?lang=fr'), 'https://bazibo.nl/');
    assert.equal(canonicalHome('?lang=es'), 'https://bazibo.nl/');
  });
});

test('a missing French or Spanish key falls back to English, then Dutch', () => {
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

test('the parental gate asks in French and Spanish words', () => {
  assert.match(makeQuestion(() => 0.5, 'fr').text, /^Combien font (six|sept|huit|neuf|dix|onze|douze) fois (trois|quatre|cinq|six|sept|huit|neuf) \?$/);
  assert.match(makeQuestion(() => 0.5, 'es').text, /^¿Cuánto es (seis|siete|ocho|nueve|diez|once|doce) por (tres|cuatro|cinco|seis|siete|ocho|nueve)\?$/);
  const fr = createGate({ rand: () => 0, lang: 'fr' });
  assert.equal(fr.question, 'Combien font six fois trois ?');
  assert.equal(fr.check('18'), 'pass');
  const es = createGate({ rand: () => 0, lang: 'es' });
  assert.equal(es.question, '¿Cuánto es seis por tres?');
  assert.equal(es.check('18'), 'pass');
});

test('numbers in words, French and Spanish (the gate in Tafels)', () => {
  const fr = {
    1000: 'mille',
    2000: 'deux mille',
    2200: 'deux mille deux cents',
    2201: 'deux mille deux cent un',
    3121: 'trois mille cent vingt et un',
    3171: 'trois mille cent soixante et onze',
    2280: 'deux mille deux cent quatre-vingts',
    2281: 'deux mille deux cent quatre-vingt-un',
    9999: 'neuf mille neuf cent quatre-vingt-dix-neuf',
    8457: 'huit mille quatre cent cinquante-sept',
    4070: 'quatre mille soixante-dix',
    4017: 'quatre mille dix-sept',
  };
  const es = {
    1000: 'mil',
    2100: 'dos mil cien',
    2101: 'dos mil ciento uno',
    3121: 'tres mil ciento veintiuno',
    7777: 'siete mil setecientos setenta y siete',
    5555: 'cinco mil quinientos cincuenta y cinco',
    9999: 'nueve mil novecientos noventa y nueve',
    4016: 'cuatro mil dieciséis',
    2222: 'dos mil doscientos veintidós',
  };
  for (const [n, w] of Object.entries(fr)) assert.equal(numberWords(Number(n), 'fr'), w, n);
  for (const [n, w] of Object.entries(es)) assert.equal(numberWords(Number(n), 'es'), w, n);
  // every digit drawn on its own (a generator that moves on with every call)
  const gen = (seed) => {
    let x = seed;
    return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
  };
  for (let k = 1; k <= 300; k += 1) {
    const fq = makeNumberQuestion(gen(k), 'fr');
    assert.match(fq.text, /^Quel est ce nombre\u00a0: [a-zé -]+\u00a0\?$/);
    const eq = makeNumberQuestion(gen(k), 'es');
    assert.match(eq.text, /^¿Qué número es este: [a-záéíóú ]+\?$/);
    assert.equal(fq.answer, eq.answer);
  }
});

test('the word games wait for French and Spanish words: no tile, no word rounds', () => {
  // French has its own words behind woorden-fr (docs/reference/words-fr.md): with every other flag on, still hidden
  const allBut = (l) => (l === 'fr' ? (f) => f !== 'woorden-fr' : () => true);
  for (const l of NEW) {
    for (const id of WORD_GAMES) assert.equal(hiddenForLang(id, l, allBut(l)), true, `${l} ${id}`);
    for (const part of ['slang-letters', 'doolhof-word']) assert.equal(hiddenForLang(part, l, allBut(l)), true, `${l} ${part}`);
    for (const g of GAMES.filter((x) => !WORD_GAMES.includes(x.id))) assert.equal(hiddenForLang(g.id, l), false, `${l} ${g.id}`);
  }
  // German's own words (woorden-de) never show a word game in French or Spanish
  assert.equal(hiddenForLang('woordzoeker', 'fr', (f) => f !== 'woorden-fr'), true);
  assert.equal(hiddenForLang('woordzoeker', 'es', () => true), true);
});

test('Klok kijken tells the time the French and the Spanish way', () => {
  const at = (h, m) => h * 60 + m;
  const fr = [
    [at(3, 0), 'trois heures'],
    [at(1, 0), 'une heure'],
    [at(3, 5), 'trois heures cinq'],
    [at(3, 15), 'trois heures et quart'],
    [at(3, 21), 'trois heures vingt et une'],
    [at(3, 30), 'trois heures et demie'],
    [at(3, 35), 'quatre heures moins vingt-cinq'],
    [at(3, 37), 'trois heures trente-sept'],
    [at(3, 45), 'quatre heures moins le quart'],
    [at(12, 50), 'une heure moins dix'],
    [at(3, 55), 'quatre heures moins cinq'],
    [at(12, 0), 'midi'],
    [at(12, 30), 'midi et demi'],
    [at(11, 45), 'midi moins le quart'],
    [at(12, 7), 'midi sept'],
  ];
  const es = [
    [at(3, 0), 'las tres en punto'],
    [at(1, 0), 'la una en punto'],
    [at(3, 5), 'las tres y cinco'],
    [at(3, 15), 'las tres y cuarto'],
    [at(3, 30), 'las tres y media'],
    [at(3, 40), 'las cuatro menos veinte'],
    [at(3, 45), 'las cuatro menos cuarto'],
    [at(3, 37), 'las cuatro menos veintitrés'],
    [at(12, 50), 'la una menos diez'],
    [at(3, 59), 'las cuatro menos un minuto'],
  ];
  for (const [time, w] of fr) assert.equal(phrase(time, 'fr'), w);
  for (const [time, w] of es) assert.equal(phrase(time, 'es'), w);
  assert.equal(phrase24(at(12, 0), 'fr'), 'midi');
  assert.equal(phrase24(at(12, 30), 'fr'), 'midi et demi');
  assert.equal(phrase24(at(11, 45), 'fr'), 'midi moins le quart');
  assert.equal(phrase24(at(0, 0), 'fr'), 'minuit');
  assert.equal(phrase24(at(23, 50), 'fr'), 'minuit moins dix');
  assert.equal(phrase24(at(15, 15), 'fr'), 'trois heures et quart de l’après-midi');
  assert.equal(phrase24(at(12, 0), 'es'), 'las doce del mediodía');
  assert.equal(phrase24(at(0, 0), 'es'), 'las doce de la noche');
  assert.equal(phrase24(at(15, 0), 'es'), 'las tres de la tarde');
  assert.equal(phrase24(at(9, 30), 'es'), 'las nueve y media de la mañana');
  // every minute of the day: words only, no number left as digits, never empty
  for (let time = 0; time < 1440; time += 1) {
    for (const l of NEW) {
      assert.match(phrase(time, l), /^[a-záéíóúèêàçñü’ -]+$/, `${l} ${time}`);
      assert.match(phrase24(time, l), /^[a-záéíóúèêàçñü’ -]+$/, `${l} ${time}`);
      assert.ok(partWord(time, l));
    }
  }
});

test('Winkeltje and the website price write the euro sign after the number in French and Spanish', () => {
  for (const l of NEW) {
    assert.equal(money(250, l), '2,50 €');
    assert.equal(money(300, l), '3 €');
    assert.equal(money(250, l, { currency: 'usd' }), '2,50 $');
  }
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /\['de', 'fr', 'es'(, 'cs', 'sv', 'tr'(, 'uk')?)?\]\.includes\(getLang\(\)\) \? WEB_PRICE\.replace/);
});

test('Kaartpuzzel names places in French and Spanish, the English name where it is the same', () => {
  const x = (en) => ({ nl: 'nl', en });
  assert.equal(nameIn(x('Germany'), 'fr'), 'Allemagne');
  assert.equal(nameIn(x('Germany'), 'es'), 'Alemania');
  assert.equal(nameIn(x('The Hague'), 'fr'), 'La Haye');
  assert.equal(nameIn(x('London'), 'es'), 'Londres');
  assert.equal(nameIn(x('Texas'), 'fr'), 'Texas');
  assert.equal(nameIn(x('Oslo'), 'es'), 'Oslo');
  // kaart.js fills the names for every language with a table
  const kaart = readFileSync(new URL('../web/games/kaart/kaart.js', import.meta.url), 'utf8');
  assert.match(kaart, /Object\.fromEntries\(LANGS\.map\(\(l\) => \[l, \{\}\]\)\)/);
});

test('Voorlezen asks the device for a French or Spanish voice', () => {
  assert.equal(speechLang('fr'), 'fr-FR');
  assert.equal(speechLang('es'), 'es-ES');
});

test('Klok kijken says a part of the day on its own the French and the Spanish way', async () => {
  const { partAlone, partWord } = await import('../web/games/klok/time.js');
  assert.equal(partAlone(14 * 60, 'fr'), 'l’après-midi');
  assert.equal(partAlone(14 * 60, 'es'), 'por la tarde');
  assert.equal(partWord(14 * 60, 'fr'), 'de l’après-midi');
  for (const l of ['nl', 'en', 'de']) for (let h = 0; h < 24; h += 1) assert.equal(partAlone(h * 60, l), partWord(h * 60, l));
});
