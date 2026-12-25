import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion, createGate, MAX_TRIES } from '../web/js/parental-gate.js';

const seq = (...xs) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

test('questions are written in words and have two-digit or three-digit answers', () => {
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion();
    assert.match(q.text, /^Hoeveel is [a-z]+ keer [a-z]+\?$/);
    assert.doesNotMatch(q.text, /\d/);
    assert.equal(q.answer, q.a * q.b);
    assert.ok(q.answer >= 18 && q.answer <= 108, `answer ${q.answer}`);
  }
});

test('the questions vary', () => {
  const seen = new Set(Array.from({ length: 100 }, () => makeQuestion().text));
  assert.ok(seen.size > 15, `only ${seen.size} different questions`);
});

test('the right answer passes, also with spaces around it', () => {
  const gate = createGate({ rand: seq(0.15, 0.6) }); // 7 keer 7
  assert.equal(gate.question, 'Hoeveel is zeven keer zeven?');
  assert.equal(gate.check(' 49 '), 'pass');
});

test('wrong, empty or non-numeric answers fail and bring a new question', () => {
  const gate = createGate({ rand: seq(0, 0, 0.99, 0.99) }); // 6x3, then 12x9
  assert.equal(gate.check('17'), 'retry');
  assert.equal(gate.question, 'Hoeveel is twaalf keer negen?');
  assert.equal(gate.check(''), 'retry');
  assert.equal(gate.triesLeft, MAX_TRIES - 2);
});

test('answers that only look like the number do not pass', () => {
  for (const input of ['18.0', '018x', '1 8', '+18', '18e0', 'achttien']) {
    const gate = createGate({ rand: seq(0, 0) }); // 6x3 = 18
    assert.equal(gate.check(input), 'retry', input);
  }
});

test('after three wrong answers the gate stays closed, even for the right answer', () => {
  const gate = createGate({ rand: seq(0, 0) }); // always 6x3 = 18
  assert.equal(gate.check('1'), 'retry');
  assert.equal(gate.check('2'), 'retry');
  assert.equal(gate.check('3'), 'closed');
  assert.equal(gate.check('18'), 'closed');
});

test('tapping digits at random almost never gets through', () => {
  let passed = 0;
  for (let i = 0; i < 2000; i++) {
    const gate = createGate();
    let r = 'retry';
    while (r === 'retry') r = gate.check(String(Math.floor(Math.random() * 10)));
    if (r === 'pass') passed++;
  }
  assert.equal(passed, 0); // single digits can never be an answer
});

test('the English gate asks the same kind of sum in English words', () => {
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion(undefined, 'en');
    assert.match(q.text, /^What is [a-z]+ times [a-z]+\?$/);
    assert.doesNotMatch(q.text, /\d/);
    assert.equal(q.answer, q.a * q.b);
  }
  const gate = createGate({ rand: seq(0.15, 0.6), lang: 'en' }); // 7 times 7
  assert.equal(gate.question, 'What is seven times seven?');
  assert.equal(gate.check('48'), 'retry');
  assert.match(gate.question, /^What is /);
});

test('an unknown language falls back to Dutch; German asks in German', () => {
  assert.match(makeQuestion(undefined, 'xx').text, /^Hoeveel is /);
  assert.match(makeQuestion(undefined, 'de').text, /^Wie viel ist [a-zäöüß]+ mal [a-zäöüß]+\?$/);
});

// Tafels' gate (release flag 'tafels-vraag'): a written-out number to type in digits, never a sum
import { makeNumberQuestion, numberWords } from '../web/js/parental-gate.js';
import { RELEASE } from '../web/js/release.js';
import { readFileSync } from 'node:fs';

test('a written-out number: four digits, no zero, no digit or sum in the question, in every language', () => {
  for (const lang of ['nl', 'en', 'de']) {
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const q = makeNumberQuestion(undefined, lang);
      assert.ok(q.answer >= 2111 && q.answer <= 9999, `${lang} ${q.answer}`);
      assert.doesNotMatch(String(q.answer), /0/);
      assert.doesNotMatch(q.text, /\d|keer|times|mal|plus|\+|×/, q.text);
      seen.add(q.answer);
    }
    assert.ok(seen.size > 150, `${lang}: only ${seen.size} different numbers`);
  }
});

test('numbers in words, the way each language writes them', () => {
  const cases = [
    [8457, 'achtduizend vierhonderdzevenenvijftig', 'eight thousand four hundred and fifty-seven', 'achttausendvierhundertsiebenundfünfzig'],
    [2222, 'tweeduizend tweehonderdtweeëntwintig', 'two thousand two hundred and twenty-two', 'zweitausendzweihundertzweiundzwanzig'],
    [3123, 'drieduizend honderddrieëntwintig', 'three thousand one hundred and twenty-three', 'dreitausendeinhundertdreiundzwanzig'],
    [9911, 'negenduizend negenhonderdelf', 'nine thousand nine hundred and eleven', 'neuntausendneunhundertelf'],
    [5131, 'vijfduizend honderdeenendertig', 'five thousand one hundred and thirty-one', 'fünftausendeinhunderteinunddreißig'],
    [7161, 'zevenduizend honderdeenenzestig', 'seven thousand one hundred and sixty-one', 'siebentausendeinhunderteinundsechzig'],
  ];
  for (const [n, nl, en, de] of cases) {
    assert.equal(numberWords(n, 'nl'), nl);
    assert.equal(numberWords(n, 'en'), en);
    assert.equal(numberWords(n, 'de'), de);
  }
});

test('the number gate takes four digits and passes only the number', () => {
  const gate = createGate({ kind: 'number', rand: seq(0.75, 0.4, 0.5, 0.7) }); // 8, 4, 5, 7
  assert.equal(gate.question, 'Welk getal is dit: achtduizend vierhonderdzevenenvijftig?');
  assert.equal(gate.check('8547'), 'retry');
  const again = createGate({ kind: 'number', rand: seq(0.75, 0.4, 0.5, 0.7) });
  assert.equal(again.check(' 8457 '), 'pass');
  assert.equal(createGate({ kind: 'number', rand: seq(0.75, 0.4, 0.5, 0.7) }).check('08457'), 'retry', 'five characters never pass');
  assert.equal(again.digits, 4, 'the field takes four digits');
  assert.equal(createGate().digits, 3, 'the sum: three, as before');
});

test("only in Tafels and only with its flag (live since 15 Dec 2026); elsewhere the times sum", () => {
  assert.ok(RELEASE['tafels-vraag'] === true || RELEASE['tafels-vraag'] === false, "true since Mark's \"alles mag live\" (15 Dec 2026), or false after a kill");
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /const inTafels = !!document\.querySelector\('\.screen\.active\[id\^="screen-tafels"\]'\);/);
  assert.match(main, /kind: \(inTafels && isOn\('tafels-vraag'\)\) \|\| askFirst\(\) \? 'number' : 'sum'/);
  // the store apps with 'app-vraag-ouder' (Kids category, ages 6-8): always the number; the website keeps the sum
  assert.match(main, /const askFirst = \(\) => isOn\('app-vraag-ouder'\) && isNativeApp\(\);/);
  assert.equal(createGate({ rand: seq(0.15, 0.6) }).question, 'Hoeveel is zeven keer zeven?', 'the default is the sum');
});

test('the number gate: a wrong answer brings another written-out number, three close it, look-alikes fail', () => {
  const gate = createGate({ kind: 'number', rand: seq(0.75, 0.4, 0.5, 0.7, 0, 0, 0, 0) });
  for (const input of ['', '8457.0', '8 457', '+8457', '08457', 'achtduizend']) {
    const g = createGate({ kind: 'number', rand: seq(0.75, 0.4, 0.5, 0.7) });
    assert.equal(g.check(input), 'retry', JSON.stringify(input));
    assert.match(g.question, /^Welk getal is dit: [a-zë ]+\?$/, 'again a written-out number, never a sum');
  }
  assert.equal(gate.check('1'), 'retry');
  assert.equal(gate.question, 'Welk getal is dit: tweeduizend honderdelf?', 'a wrong answer brings another number');
  assert.equal(gate.check('2'), 'retry');
  assert.equal(gate.check('3'), 'closed');
  assert.equal(gate.check('8457'), 'closed', 'closed stays closed, also for the right number');
  assert.equal(createGate({ rand: seq(0.15, 0.6) }).check('0049'), 'retry', 'the sum (7 x 7): never four characters');
});

test('the number question in every language, an unknown one in Dutch, and the hard spellings', () => {
  const r = () => seq(0.75, 0.4, 0.5, 0.7);
  assert.equal(makeNumberQuestion(r(), 'en').text, 'Which number is this: eight thousand four hundred and fifty-seven?');
  assert.equal(makeNumberQuestion(r(), 'de').text, 'Welche Zahl ist das: achttausendvierhundertsiebenundfünfzig?');
  assert.equal(makeNumberQuestion(r(), 'xx').text, 'Welk getal is dit: achtduizend vierhonderdzevenenvijftig?');
  assert.equal(numberWords(2111, 'nl'), 'tweeduizend honderdelf');
  assert.equal(numberWords(2111, 'de'), 'zweitausendeinhundertelf');
  assert.equal(numberWords(9999, 'en'), 'nine thousand nine hundred and ninety-nine');
  assert.equal(numberWords(6716, 'de'), 'sechstausendsiebenhundertsechzehn');
  assert.equal(numberWords(7717, 'de'), 'siebentausendsiebenhundertsiebzehn');
  assert.equal(numberWords(7172, 'de'), 'siebentausendeinhundertzweiundsiebzig');
  assert.equal(numberWords(4112, 'de'), 'viertausendeinhundertzwölf');
  assert.equal(numberWords(4144, 'en'), 'four thousand one hundred and forty-four');
  assert.equal(numberWords(3114, 'nl'), 'drieduizend honderdveertien');
  assert.equal(numberWords(3118, 'nl'), 'drieduizend honderdachttien');
  assert.equal(numberWords(3181, 'nl'), 'drieduizend honderdeenentachtig');
});
