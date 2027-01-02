// Klok kijken in Ukrainian: the time said as Ukrainian schools teach it (docs/reference/i18n-uk.md): the hour as an
// ordinal, counted toward the next hour ("п’ять хвилин на четверту", "за чверть четверта"), from tables.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../web/games/klok/time.js';

const at = (h, m) => h * 60 + m;

// Every 5-minute step of one hour (3:00 to 3:55).
const FIVE = [
  'третя година',
  'п’ять хвилин на четверту',
  'десять хвилин на четверту',
  'чверть на четверту',
  'двадцять хвилин на четверту',
  'двадцять п’ять хвилин на четверту',
  'пів на четверту',
  'за двадцять п’ять хвилин четверта',
  'за двадцять хвилин четверта',
  'за чверть четверта',
  'за десять хвилин четверта',
  'за п’ять хвилин четверта',
];

test('phrase: every 5-minute step of an hour in Ukrainian', () => {
  FIVE.forEach((want, k) => assert.equal(T.phrase(at(3, k * 5), 'uk'), want, `3:${k * 5}`));
});

test('phrase: every 5-minute step of every hour, the ordinal in the nominative and after "на" in the accusative', () => {
  const NOM = ['дванадцята', 'перша', 'друга', 'третя', 'четверта', 'п’ята', 'шоста', 'сьома', 'восьма', 'дев’ята', 'десята', 'одинадцята', 'дванадцята'];
  const ACC = ['дванадцяту', 'першу', 'другу', 'третю', 'четверту', 'п’яту', 'шосту', 'сьому', 'восьму', 'дев’яту', 'десяту', 'одинадцяту', 'дванадцяту'];
  const MIN = { 5: 'п’ять хвилин', 10: 'десять хвилин', 20: 'двадцять хвилин', 25: 'двадцять п’ять хвилин' };
  for (let h = 0; h < 24; h++) {
    const here = NOM[h % 12];
    const nextNom = NOM[(h % 12) + 1];
    const nextAcc = ACC[(h % 12) + 1];
    const want = {
      0: `${here} година`,
      5: `${MIN[5]} на ${nextAcc}`,
      10: `${MIN[10]} на ${nextAcc}`,
      15: `чверть на ${nextAcc}`,
      20: `${MIN[20]} на ${nextAcc}`,
      25: `${MIN[25]} на ${nextAcc}`,
      30: `пів на ${nextAcc}`,
      35: `за ${MIN[25]} ${nextNom}`,
      40: `за ${MIN[20]} ${nextNom}`,
      45: `за чверть ${nextNom}`,
      50: `за ${MIN[10]} ${nextNom}`,
      55: `за ${MIN[5]} ${nextNom}`,
    };
    for (let m = 0; m < 60; m += 5) assert.equal(T.phrase(at(h, m), 'uk'), want[m], `${h}:${m}`);
  }
});

test('phrase: single minutes with the noun form the number asks for (одна хвилина, дві хвилини, п’ять хвилин; за одну)', () => {
  const uk = [
    [at(3, 1), 'одна хвилина на четверту'],
    [at(3, 2), 'дві хвилини на четверту'],
    [at(3, 4), 'чотири хвилини на четверту'],
    [at(3, 7), 'сім хвилин на четверту'],
    [at(3, 11), 'одинадцять хвилин на четверту'],
    [at(3, 12), 'дванадцять хвилин на четверту'],
    [at(3, 14), 'чотирнадцять хвилин на четверту'],
    [at(3, 21), 'двадцять одна хвилина на четверту'],
    [at(3, 22), 'двадцять дві хвилини на четверту'],
    [at(3, 29), 'двадцять дев’ять хвилин на четверту'],
    [at(3, 31), 'за двадцять дев’ять хвилин четверта'],
    [at(3, 38), 'за двадцять дві хвилини четверта'],
    [at(3, 39), 'за двадцять одну хвилину четверта'],
    [at(3, 41), 'за дев’ятнадцять хвилин четверта'],
    [at(3, 48), 'за дванадцять хвилин четверта'],
    [at(3, 57), 'за три хвилини четверта'],
    [at(3, 59), 'за одну хвилину четверта'],
    [at(12, 30), 'пів на першу'],
    [at(11, 45), 'за чверть дванадцята'],
    [at(0, 0), 'дванадцята година'],
    [at(1, 0), 'перша година'],
  ];
  for (const [t, want] of uk) assert.equal(T.phrase(t, 'uk'), want, `${t}`);
});

test('phrase24 and the parts of the day: of the hour the phrase names (ночі, ранку, дня, вечора)', () => {
  const uk = [
    [at(0, 0), 'дванадцята година ночі'],
    [at(3, 0), 'третя година ночі'],
    [at(5, 59), 'за одну хвилину шоста ранку'],
    [at(7, 0), 'сьома година ранку'],
    [at(11, 45), 'за чверть дванадцята дня'],
    [at(12, 0), 'дванадцята година дня'],
    [at(12, 30), 'пів на першу дня'],
    [at(14, 25), 'двадцять п’ять хвилин на третю дня'],
    [at(17, 40), 'за двадцять хвилин шоста вечора'],
    [at(19, 0), 'сьома година вечора'],
    [at(23, 55), 'за п’ять хвилин дванадцята ночі'],
  ];
  for (const [t, want] of uk) {
    assert.equal(T.phrase24(t, 'uk'), want, `${t}`);
    assert.equal(T.phraseWithPart(t, 'uk'), want, `${t} with its part`);
  }
  // the parts themselves do not change (the day strip, the questions about the part of the day)
  assert.deepEqual([at(3, 0), at(8, 0), at(14, 0), at(20, 0)].map((t) => T.partWord(t, 'uk')), ['ночі', 'ранку', 'дня', 'вечора']);
  assert.deepEqual([at(3, 0), at(8, 0), at(14, 0), at(20, 0)].map((t) => T.partAlone(t, 'uk')), ['ніч', 'ранок', 'день', 'вечір']);
});

test('every minute: Ukrainian words only, all 720 positions of the face and all 1440 minutes of the day read differently', () => {
  const face = new Set();
  const day = new Set();
  for (let t = 0; t < 1440; t++) {
    const p = T.phrase(t, 'uk');
    const p24 = T.phrase24(t, 'uk');
    for (const s of [p, p24, T.partWord(t, 'uk'), T.partAlone(t, 'uk'), T.alarmPhrase(t, true, 'uk'), T.digLabel('say', t, 'uk')]) {
      assert.match(s, /^[абвгґдеєжзиіїйклмнопрстуфхцчшщьюя’ ]+$/u, `${t}: ${s}`);
      assert.doesNotMatch(s, /[ыэёъ]/u, `${t}: not Russian`);
      assert.ok(!/ {2}|^ | $/.test(s), `${t}: spaces`);
    }
    assert.equal(T.phrase(t + 720, 'uk'), p, `${t}: morning and afternoon read the same on the face`);
    face.add(p);
    day.add(p24);
  }
  assert.equal(face.size, 720);
  assert.equal(day.size, 1440);
});

test('a phrase starts with a capital by the language’s own rules (uk-UA)', () => {
  const src = readFileSync(new URL('../web/games/klok/klok.js', import.meta.url), 'utf8');
  assert.match(src, /const CAPITAL_LOCALE = \{ cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA' \};/);
  assert.equal('п’ять'[0].toLocaleUpperCase('uk-UA'), 'П');
});

test('the strings around a time read right with every phrase (no case the phrase would have to take)', async () => {
  const { allStrings } = await import('../web/js/i18n.js');
  await import('../web/games/klok/strings.js');
  const S = allStrings();
  // a time or a part of the day stands after a colon or a dash, or as the subject: never after a preposition
  for (const [k, v] of Object.entries(S.uk)) {
    if (!k.startsWith('klok.')) continue;
    assert.doesNotMatch(v, /(?<!\p{L})(о|об|в|у|до|після|на|за|від|з|о пів)\s\{(time|say|lateSay|earlySay|part|aPart|bPart)\}/iu, `${k}: ${v}`);
  }
});
