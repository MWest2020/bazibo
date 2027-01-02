// Klok kijken in Czech, Swedish and Turkish: the time said as their schools teach it (docs/reference/i18n-cs-sv-tr.md),
// and nl, en, de, fr and es byte for byte as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as T from '../web/games/klok/time.js';

const at = (h, m) => h * 60 + m;
const NEW = ['cs', 'sv', 'tr'];

// Every 5-minute step of one hour (3:00 to 3:55).
const FIVE = {
  cs: ['tři hodiny', 'tři hodiny a pět minut', 'tři hodiny a deset minut', 'čtvrt na čtyři', 'tři hodiny a dvacet minut', 'tři hodiny a dvacet pět minut', 'půl čtvrté', 'tři hodiny a třicet pět minut', 'tři hodiny a čtyřicet minut', 'tři čtvrtě na čtyři', 'tři hodiny a padesát minut', 'tři hodiny a padesát pět minut'],
  sv: ['tre', 'fem över tre', 'tio över tre', 'kvart över tre', 'tjugo över tre', 'fem i halv fyra', 'halv fyra', 'fem över halv fyra', 'tjugo i fyra', 'kvart i fyra', 'tio i fyra', 'fem i fyra'],
  tr: ['saat üç', 'saat üçü beş geçiyor', 'saat üçü on geçiyor', 'saat üçü çeyrek geçiyor', 'saat üçü yirmi geçiyor', 'saat üçü yirmi beş geçiyor', 'saat üç buçuk', 'saat dörde yirmi beş var', 'saat dörde yirmi var', 'saat dörde çeyrek var', 'saat dörde on var', 'saat dörde beş var'],
};

test('phrase: every 5-minute step of an hour in Czech, Swedish and Turkish', () => {
  for (const l of NEW) FIVE[l].forEach((want, k) => assert.equal(T.phrase(at(3, k * 5), l), want, `${l} 3:${k * 5}`));
});

test('phrase: Czech hours with their own noun and case, minutes with theirs', () => {
  const cs = [
    [at(1, 0), 'jedna hodina'],
    [at(2, 0), 'dvě hodiny'],
    [at(4, 0), 'čtyři hodiny'],
    [at(5, 0), 'pět hodin'],
    [at(12, 0), 'dvanáct hodin'],
    [at(0, 0), 'dvanáct hodin'],
    [at(12, 15), 'čtvrt na jednu'],
    [at(1, 15), 'čtvrt na dvě'],
    [at(12, 30), 'půl jedné'],
    [at(1, 30), 'půl druhé'],
    [at(2, 30), 'půl třetí'],
    [at(10, 30), 'půl jedenácté'],
    [at(11, 30), 'půl dvanácté'],
    [at(11, 45), 'tři čtvrtě na dvanáct'],
    [at(12, 45), 'tři čtvrtě na jednu'],
    [at(3, 1), 'tři hodiny a jedna minuta'],
    [at(3, 2), 'tři hodiny a dvě minuty'],
    [at(3, 4), 'tři hodiny a čtyři minuty'],
    [at(3, 7), 'tři hodiny a sedm minut'],
    [at(3, 11), 'tři hodiny a jedenáct minut'],
    [at(3, 17), 'tři hodiny a sedmnáct minut'],
    [at(3, 21), 'tři hodiny a dvacet jedna minut'],
    [at(3, 41), 'tři hodiny a čtyřicet jedna minut'],
    [at(3, 22), 'tři hodiny a dvacet dvě minuty'],
    [at(3, 37), 'tři hodiny a třicet sedm minut'],
    [at(3, 59), 'tři hodiny a padesát devět minut'],
    [at(1, 5), 'jedna hodina a pět minut'],
  ];
  for (const [t, want] of cs) assert.equal(T.phrase(t, 'cs'), want, `cs ${t}`);
});

test('phrase: Swedish around the half hour, single minutes with "minut(er)"', () => {
  const sv = [
    [at(1, 0), 'ett'],
    [at(12, 0), 'tolv'],
    [at(12, 30), 'halv ett'],
    [at(12, 45), 'kvart i ett'],
    [at(3, 1), 'en minut över tre'],
    [at(3, 17), 'sjutton minuter över tre'],
    [at(3, 22), 'åtta minuter i halv fyra'],
    [at(3, 29), 'en minut i halv fyra'],
    [at(3, 33), 'tre minuter över halv fyra'],
    [at(3, 41), 'nitton minuter i fyra'],
    [at(3, 57), 'tre minuter i fyra'],
    [at(11, 55), 'fem i tolv'],
  ];
  for (const [t, want] of sv) assert.equal(T.phrase(t, 'sv'), want, `sv ${t}`);
});

test('phrase: Turkish hours in the accusative and the dative, from the tables', () => {
  const ACC = ['on ikiyi', 'biri', 'ikiyi', 'üçü', 'dördü', 'beşi', 'altıyı', 'yediyi', 'sekizi', 'dokuzu', 'onu', 'on biri'];
  const DAT = ['on ikiye', 'bire', 'ikiye', 'üçe', 'dörde', 'beşe', 'altıya', 'yediye', 'sekize', 'dokuza', 'ona', 'on bire'];
  for (let h = 0; h < 12; h++) {
    assert.equal(T.phrase(at(h, 10), 'tr'), `saat ${ACC[h]} on geçiyor`);
    assert.equal(T.phrase(at((h + 11) % 12, 50), 'tr'), `saat ${DAT[h]} on var`);
  }
  const tr = [
    [at(1, 0), 'saat bir'],
    [at(12, 0), 'saat on iki'],
    [at(12, 30), 'saat on iki buçuk'],
    [at(11, 30), 'saat on bir buçuk'],
    [at(3, 1), 'saat üçü bir dakika geçiyor'],
    [at(3, 17), 'saat üçü on yedi dakika geçiyor'],
    [at(3, 29), 'saat üçü yirmi dokuz dakika geçiyor'],
    [at(3, 31), 'saat dörde yirmi dokuz dakika var'],
    [at(3, 37), 'saat dörde yirmi üç dakika var'],
    [at(3, 59), 'saat dörde bir dakika var'],
    [at(5, 45), 'saat altıya çeyrek var'],
    [at(6, 15), 'saat altıyı çeyrek geçiyor'],
  ];
  for (const [t, want] of tr) assert.equal(T.phrase(t, 'tr'), want, `tr ${t}`);
});

test('phrase24 and the parts of the day: night until 6, morning, afternoon from 12, evening from 18', () => {
  const want = {
    cs: {
      [at(0, 0)]: 'dvanáct hodin v noci',
      [at(0, 15)]: 'čtvrt na jednu v noci',
      [at(5, 59)]: 'pět hodin a padesát devět minut v noci',
      [at(6, 0)]: 'šest hodin ráno',
      [at(8, 30)]: 'půl deváté ráno',
      [at(9, 45)]: 'tři čtvrtě na deset dopoledne',
      [at(12, 0)]: 'dvanáct hodin v poledne',
      [at(12, 30)]: 'půl jedné odpoledne',
      [at(13, 0)]: 'jedna hodina odpoledne',
      [at(14, 25)]: 'dvě hodiny a dvacet pět minut odpoledne',
      [at(18, 0)]: 'šest hodin večer',
      [at(23, 59)]: 'jedenáct hodin a padesát devět minut večer',
    },
    sv: {
      [at(0, 0)]: 'tolv på natten',
      [at(0, 15)]: 'kvart över tolv på natten',
      [at(5, 59)]: 'en minut i sex på natten',
      [at(6, 0)]: 'sex på morgonen',
      [at(8, 30)]: 'halv nio på morgonen',
      [at(9, 45)]: 'kvart i tio på förmiddagen',
      [at(12, 0)]: 'tolv mitt på dagen',
      [at(12, 30)]: 'halv ett på eftermiddagen',
      [at(13, 0)]: 'ett på eftermiddagen',
      [at(14, 25)]: 'fem i halv tre på eftermiddagen',
      [at(18, 0)]: 'sex på kvällen',
      [at(23, 59)]: 'en minut i tolv på kvällen',
    },
    tr: {
      [at(0, 0)]: 'gece saat on iki',
      [at(0, 15)]: 'gece saat on ikiyi çeyrek geçiyor',
      [at(5, 59)]: 'sabah saat altıya bir dakika var',
      [at(6, 0)]: 'sabah saat altı',
      [at(8, 30)]: 'sabah saat sekiz buçuk',
      [at(9, 45)]: 'sabah saat ona çeyrek var',
      [at(12, 0)]: 'öğlen saat on iki',
      [at(12, 30)]: 'öğlen saat on iki buçuk',
      [at(11, 45)]: 'öğlen saat on ikiye çeyrek var',
      [at(17, 40)]: 'akşam saat altıya yirmi var',
      [at(17, 30)]: 'öğleden sonra saat beş buçuk',
      [at(23, 55)]: 'gece saat on ikiye beş var',
      [at(13, 0)]: 'öğleden sonra saat bir',
      [at(14, 25)]: 'öğleden sonra saat ikiyi yirmi beş geçiyor',
      [at(18, 0)]: 'akşam saat altı',
      [at(19, 0)]: 'akşam saat yedi',
      [at(23, 59)]: 'gece saat on ikiye bir dakika var',
    },
  };
  for (const l of NEW) for (const [t, w] of Object.entries(want[l])) assert.equal(T.phrase24(Number(t), l), w, `${l} ${t}`);
  // the alarm clock and the daily rhythm say the same
  assert.equal(T.alarmPhrase(at(19, 0), true, 'tr'), 'akşam saat yedi');
  assert.equal(T.alarmPhrase(at(7, 15), false, 'cs'), 'čtvrt na osm');
  assert.equal(T.phraseWithPart(at(12, 0), 'cs'), 'dvanáct hodin v poledne');
  assert.equal(T.phraseWithPart(at(7, 0), 'tr'), 'sabah saat yedi');
  assert.equal(T.phraseWithPart(at(20, 0), 'sv'), 'åtta på kvällen');
  const parts = {
    cs: ['v noci', 'ráno', 'dopoledne', 'odpoledne', 'večer'],
    sv: ['på natten', 'på morgonen', 'på förmiddagen', 'på eftermiddagen', 'på kvällen'],
    tr: ['gece', 'sabah', 'sabah', 'öğleden sonra', 'akşam'],
  };
  const alone = {
    cs: parts.cs,
    sv: ['natt', 'morgon', 'förmiddag', 'eftermiddag', 'kväll'],
    tr: parts.tr,
  };
  const slot = (h) => (h < 6 ? 0 : h < 9 ? 1 : h < 12 ? 2 : h < 18 ? 3 : 4);
  for (const l of NEW) {
    for (let h = 0; h < 24; h++) {
      assert.equal(T.partWord(at(h, 30), l), parts[l][slot(h)], `${l} ${h}`);
      assert.equal(T.partAlone(at(h, 30), l), alone[l][slot(h)], `${l} alone ${h}`);
    }
  }
});

test('every minute: words only, all 720 positions of the face and all 1440 minutes of the day read differently', () => {
  for (const l of NEW) {
    const face = new Set();
    const day = new Set();
    for (let t = 0; t < 1440; t++) {
      const p = T.phrase(t, l);
      const p24 = T.phrase24(t, l);
      for (const s of [p, p24, T.partWord(t, l), T.partAlone(t, l)]) {
        assert.match(s, /^[a-záčďéěíňóřšťúůýžåäöçğıöşüâ  ]+$/u, `${l} ${t}: ${s}`);
        assert.ok(!/ {2}|^ | $/.test(s), `${l} ${t}: spaces`);
      }
      assert.equal(T.phrase(t + 720, l), p, `${l} ${t}: morning and afternoon read the same on the face`);
      face.add(p);
      day.add(p24);
    }
    assert.equal(face.size, 720, l);
    assert.equal(day.size, 1440, l);
  }
});

test('nl, en, de, fr and es say every minute of the day byte for byte as before', () => {
  const out = [];
  for (const l of ['nl', 'en', 'de', 'fr', 'es']) {
    for (let t = 0; t < 1440; t++) {
      out.push(T.phrase(t, l), T.phrase24(t, l), T.partWord(t, l), T.partAlone(t, l), T.alarmPhrase(t, true, l), T.label(t, 't4', l), T.digLabel('say24', t, l));
      out.push(T.phraseWithPart(t, l));
    }
  }
  // the hash of the same list from time.js before Czech, Swedish and Turkish (commit beebe5a2)
  assert.equal(createHash('sha256').update(out.join('\n')).digest('hex'), 'b745078322e0bb8099b76b165c3aa59149912ba61c597163895aa04199f80fb9');
});

test('a phrase starts with a capital by the language’s own rules (Turkish i is İ), the others as before', () => {
  const src = readFileSync(new URL('../web/games/klok/klok.js', import.meta.url), 'utf8');
  assert.match(src, /const CAPITAL_LOCALE = \{ cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR'(, uk: 'uk-UA')? \};/);
  assert.match(src, /s\[0\]\.toLocaleUpperCase\(locale\) \+ s\.slice\(1\)/);
  assert.match(src, /return s \? s\[0\]\.toUpperCase\(\) \+ s\.slice\(1\) : s;/);
  assert.equal('i'.toLocaleUpperCase('tr-TR'), 'İ');
  // the daily rhythm puts the part of the day where the language does
  assert.match(src, /phraseWithPart\(o\.t, lang\)/);
  assert.match(src, /game\.mode === 'day' \? phraseWithPart\(it\.target, lang\)/);
});

test('the strings around a time read right with every phrase', async () => {
  const { allStrings } = await import('../web/js/i18n.js');
  await import('../web/games/klok/strings.js');
  const S = allStrings();
  // Czech never says "Je {time}" (Jsou tři hodiny / Je jedna hodina): a colon, or "se řekne:"
  for (const k of ['klok.itIs', 'klok.whyDay', 'klok.dig.is', 'klok.dig.whyLater']) assert.doesNotMatch(S.cs[k], /\bJe \{|je \{(time|say|lateSay|earlySay)\}/, k);
  assert.equal(S.cs['klok.itIs'], 'Hodiny ukazují: {time}.');
  // the lead before a target names no case the phrase would have to take
  assert.match(S.cs['klok.setTo'], /:$/);
  assert.match(S.cs['klok.alarm.wants'], /:$/);
  assert.match(S.tr['klok.setTo'], /:$/);
  // no Turkish suffix glued to a placeholder
  for (const [k, v] of Object.entries(S.tr)) if (k.startsWith('klok.')) assert.doesNotMatch(v, /\}['’]?[a-zçğıöşü]/u, k);
});
