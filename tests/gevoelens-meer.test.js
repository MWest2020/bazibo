// Gevoelens: more than one face fits a story (release flag gevoelens-meer; Mark's mail of 10 Dec 2026, 08:44:
// the tower knocked over, the child picked verrast, "wat ook een legitieme reactie is"). Each story lists the
// other feelings that fit it for some children too (`also`, added conservatively); with the flag on a face
// question carries them and a tap on one that is on screen is accepted like the face that fits, with "Ja,
// dat kan ook!" and the friend showing that face. What glows after two tries stays the face most children
// name, the 2:1 rule counts that face, the rounds themselves do not change, and oké stays always accepted.
// The same mail (a): the lines after a story speak about someone, never about the child ("je", "you", "du").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FEELINGS, STORIES, OK, TIER_IDS, ROUNDS_PER_TIER, close, alsoFor, alsoFits, makeRound, fixedRound, startQuestion, choose,
  expected, accepted, okAlways, balance, MIN_RATIO,
} from '../web/games/gevoelens/rules.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/gevoelens/strings.js';
import { RELEASE } from '../web/js/release.js';

const DIR = new URL('../web/games/gevoelens/', import.meta.url);

/** Every menu round and 200 seeds of a tier, with the flags given. */
function* rounds(tier, ok, meer) {
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) yield [`${tier}-${r}`, fixedRound(`${tier}-${r}`, ok, meer)];
  for (let seed = 1; seed <= 200; seed++) yield [`${tier} seed ${seed}`, makeRound({ tier, seed, ok, meer })];
}
const strip = (qs) => qs.map(({ also, ...q }) => q);

test('the flag: test (on the acceptance site), true or false after Mark\'s word', () => {
  assert.ok([true, false, 'test'].includes(RELEASE['gevoelens-meer']));
});

test('every story\'s other faces: feelings, never its own, never oké; the tower as in Mark\'s mail', () => {
  for (const s of STORIES) {
    for (const f of s.also || []) {
      assert.ok(FEELINGS.includes(f), `${s.id}: ${f}`);
      assert.notEqual(f, s.feeling, `${s.id}: not its own feeling`);
    }
    assert.equal(new Set(s.also || []).size, (s.also || []).length, `${s.id}: once each`);
    assert.ok((s.also || []).length <= 2, `${s.id}: conservative, two at most`);
  }
  assert.deepEqual(new Set(alsoFor('toren')), new Set(['verdrietig', 'verrast']), 'blocks knocked over: boos, verdrietig, verrast');
  assert.deepEqual(alsoFor('nope'), []);
  assert.deepEqual(alsoFor('bus'), [], 'an oké story: oké fits, nothing else');
});

test('the rounds stay the same: without the flag no `also`, with it only `also` added (every tier, oké off and on)', () => {
  for (const tier of TIER_IDS) {
    for (const ok of [false, true]) {
      for (const [where, qs] of rounds(tier, ok, false)) for (const q of qs) assert.ok(!('also' in q), `${where}: no also without the flag`);
      const before = [...rounds(tier, ok, false)];
      const after = [...rounds(tier, ok, true)];
      after.forEach(([where, qs], k) => {
        assert.deepEqual(strip(qs), before[k][1], `${where}: the same round`);
        assert.deepEqual(balance(qs), balance(before[k][1]), `${where}: the same 2:1 balance`);
        const { pos, hard } = balance(qs);
        assert.ok(pos >= MIN_RATIO * hard, `${where}: 2:1`);
        for (const q of qs) {
          if (q.kind === 'face' && q.right !== OK) assert.deepEqual(q.also || [], alsoFor(q.story), `${where}: ${q.story} carries its also`);
          else assert.ok(!('also' in q), `${where}: only face questions of a story carry also`);
        }
      });
    }
  }
});

test('another face that fits is accepted like the face that fits: straight away, after a miss and after the glow', () => {
  let seen = 0;
  for (const tier of TIER_IDS) {
    for (const ok of [false, true]) {
      for (const [where, qs] of rounds(tier, ok, true)) {
        qs.forEach((q, i) => {
          if (q.kind !== 'face') return;
          const at = `${where} q${i} ${q.story}`;
          const fits = (q.also || []).filter((f) => q.options.includes(f));
          // what glows after two tries is still the face most children name
          assert.deepEqual(expected(q, startQuestion()), [q.right], at);
          assert.deepEqual(new Set(accepted(q, startQuestion())), new Set([q.right, ...fits, ...(q.options.includes(OK) && q.right !== OK ? [OK] : [])]), at);
          for (const f of fits) {
            seen++;
            assert.ok(alsoFits(q, f), `${at}: ${f}`);
            const r = choose(q, startQuestion(), f);
            assert.ok(r.fits && r.done, `${at}: ${f} ends it`);
            assert.deepEqual(r.st.picked, [f], at);
            assert.deepEqual(r.st.tried, [], `${at}: ${f} never rests`);
            assert.ok(!r.st.help, `${at}: no glow`);
            const miss = q.options.find((o) => !accepted(q, startQuestion()).includes(o));
            if (miss) {
              const st = choose(q, startQuestion(), miss).st;
              assert.ok(st.tried.includes(miss) && !st.done, `${at}: ${miss} still rests`);
              if (st.help) assert.deepEqual(expected(q, st), [q.right], `${at}: the glow points at ${q.right}`);
              const late = choose(q, st, f);
              assert.ok(late.fits && late.done && !late.st.help, `${at}: ${f} after ${miss} ends it, the glow gone`);
            }
          }
          // the faces that do not fit keep resting; oké stays always good
          for (const o of q.options) {
            if (o === q.right || fits.includes(o) || okAlways(q, o)) continue;
            assert.ok(!alsoFits(q, o), `${at}: ${o}`);
            const r = choose(q, startQuestion(), o);
            assert.ok(!r.fits && !r.done && r.st.tried.includes(o), `${at}: ${o} rests`);
          }
          if (q.options.includes(OK)) assert.ok(choose(q, startQuestion(), OK).done, `${at}: oké`);
        });
      }
    }
  }
  assert.ok(seen > 50, `another face that fits is on screen often enough (${seen})`);
});

test('what a child can pick now, pinned: verrast in the ice cream, balloon, tower and grabbed-toy stories (widening it is a choice)', () => {
  const onScreen = new Set();
  for (const tier of TIER_IDS) {
    for (const ok of [false, true]) {
      for (const [, qs] of rounds(tier, ok, true)) for (const q of qs) for (const f of q.options) if (alsoFits(q, f)) onScreen.add(`${q.story}:${f}`);
    }
  }
  assert.deepEqual([...onScreen].sort(), ['afpakken:verrast', 'ballon:verrast', 'ijsje:verrast', 'toren:verrast']);
});

test('one miss never brings the glow while a face that fits for some children is still on screen (Mark: the glow after two)', () => {
  let checked = 0;
  for (const tier of TIER_IDS) {
    for (const ok of [false, true]) {
      for (const [where, qs] of rounds(tier, ok, true)) {
        for (const q of qs) {
          if (!q.options.some((o) => alsoFits(q, o))) continue;
          const miss = q.options.find((o) => !accepted(q, startQuestion()).includes(o));
          if (!miss) continue;
          const st = choose(q, startQuestion(), miss).st;
          assert.ok(!st.help, `${where} ${q.story}: no glow after one miss`);
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 20, `checked ${checked}`);
});

test('a face close to the one that fits never stands beside it, even when it fits too (the rounds do not change)', () => {
  for (const tier of TIER_IDS) {
    for (const [where, qs] of rounds(tier, true, true)) {
      for (const q of qs) if (q.kind === 'face' && q.right !== OK) for (const f of q.options) if (f !== q.right && f !== OK) assert.ok(!close(f, q.right), `${where}: ${f}`);
    }
  }
});

test('only face questions: the word, help, mixed and thermometer questions accept what they did before', () => {
  for (const tier of ['t2', 't3']) {
    for (const [where, qs] of rounds(tier, false, true)) {
      for (const q of qs) {
        if (q.kind === 'face') continue;
        for (const o of q.options) assert.ok(!alsoFits(q, o), `${where}: ${q.kind} ${o}`);
        assert.deepEqual(accepted(q, startQuestion()), expected(q, startQuestion()), `${where}: ${q.kind}`);
      }
    }
  }
});

test('Mark can see it on accept: round t1-3 with oké on (the acceptance site) has the tower story with verrast', () => {
  const q = fixedRound('t1-3', true, true).find((x) => x.story === 'toren');
  assert.ok(q && q.options.includes('verrast'), JSON.stringify(q));
  assert.ok(choose(q, startQuestion(), 'verrast').done);
  assert.ok(!choose(fixedRound('t1-3', true, false).find((x) => x.story === 'toren'), startQuestion(), 'verrast').done, 'flag off: verrast rests');
});

test('gevoelens.js: the rounds take the flag, another face that fits gets "Ja, dat kan ook!" and the friend shows it', () => {
  const src = readFileSync(new URL('gevoelens.js', DIR), 'utf8');
  assert.match(src, /fixedRound\(id, isOn\('gevoelens-ok'\), isOn\('gevoelens-meer'\)\)/);
  assert.match(src, /else if \(alsoFits\(qq, opt\)\) game\.said = \['gevoelens\.yesAlso', \{ friend: qq\.friend, feeling: opt \}\]/);
  assert.match(src, /friendSvg\(qq\.friend, st\.picked\[0\] \|\| qq\.right\)/, 'the friend shows the face picked');
  // nothing new is kept: the pick lives in the round in hand only
  assert.doesNotMatch(src, /store\.\w+\([^)]*also/);
});

test('the words: "Ja, dat kan ook!" in NL, EN and DE, with the friend and the feeling, du never Sie', () => {
  const s = allStrings();
  assert.equal(s.nl['gevoelens.yesAlso'].replace('{name}', 'Blokje').replace('{feeling}', 'verrast'), 'Ja, dat kan ook! Blokje is verrast. Iedereen voelt het een beetje anders.');
  for (const l of ['nl', 'en', 'de']) for (const k of ['{name}', '{feeling}']) assert.ok(s[l]['gevoelens.yesAlso'].includes(k), `${l} ${k}`);
  assert.doesNotMatch(s.de['gevoelens.yesAlso'], /\b(Sie|Ihnen)\b/);
});

test('(a) the tower: "can make someone really angry", NL "iemand", DE "jemanden"', () => {
  const s = allStrings();
  assert.match(s.en['gevoelens.why.toren'], /can make someone really angry/);
  assert.match(s.nl['gevoelens.why.toren'], /kan dat iemand heel boos maken/);
  assert.match(s.de['gevoelens.why.toren'], /kann das jemanden richtig wütend machen/);
});

test('(a) the lines of a story speak about someone, never to the child (#239: the questions are about a friend)', () => {
  const s = allStrings();
  const you = { nl: /(^|[^\p{L}])(je|jij|jou|jouw|jezelf)(?![\p{L}])/iu, en: /\b(you|your|yours|yourself)\b/i, de: /(^|[^\p{L}])(du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?![\p{L}])/iu,
    cs: /(^|[^\p{L}])(ty|tě|tebe|ti|tobě|tebou|tvůj|tvoje|tvá|tvé|tvého|tvému|tvým|tvých)(?![\p{L}])/iu,
    sv: /(^|[^\p{L}])(du|dig|din|ditt|dina|dej)(?![\p{L}])/iu,
    tr: /(^|[^\p{L}])(sen|seni|sana|senin|sende|senden|seninle)(?![\p{L}])/iu,
    uk: /(?<![\p{L}’])(ти|тебе|тобі|тобою|твій|твоя|твоє|твої|твого|твоєї|твоїй|твоїм|твоїх|твою)(?![\p{L}’])/iu };
  // the story parts: what happens, the line after, the hints, the thermometer's stories, what helps, the
  // answers. Not the free corners (Hoe voel jij je vandaag?, Teken een gevoel), which are the child's own
  // moment, nor the how-to cards and cues, which tell the child what to do and look at.
  const story = /^gevoelens\.(story|why|mixed|mixedHint|mixedWhy|m|helps|helper|meterLead|lead|yes|yesOk|yesAlso|yesWord|okAlways|calmer|mixedOne|mixedDone|meterDone|meterCalm)(\.|$)/;
  let n = 0;
  for (const l of ['nl', 'en', 'de', 'cs', 'sv', 'tr', 'uk']) {
    for (const [k, v] of Object.entries(s[l])) {
      if (!story.test(k)) continue;
      n++;
      assert.doesNotMatch(v, you[l], `${l} ${k}: ${v}`);
    }
  }
  assert.ok(n > 300, `checked ${n} lines`);
});
