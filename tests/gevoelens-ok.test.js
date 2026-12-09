// Gevoelens: oké, "gewoon oké" (release flag gevoelens-ok; Mark's mail of 9 Dec 2026: "Kind vroeg ook om
// een ok-emotie als keuze. denk wel een goede in het gevoelens-spelletje voor age 4-5", and his reply of
// 13:01: "Ik bedoelde een vierde optie bij de spelletjes zelf"): a seventh face where the child picks one
// (Hoe voel jij je vandaag?, Teken een gevoel), after the nice ones and before the difficult ones; and in
// the 3-5 rounds a fourth face in every picture story, the face that fits one ordinary-moment story a round
// (never the first or the last, never beside blij or trots), and always accepted in every other story too
// (Mark's mail of 9 Dec 2026, 18:17: "de okay optie moet altijd geaccepteerd worden. het is een safe-space
// voor die kleine"): never resting, never "Kijk nog eens", no glow after, the round going on as answered.
// 6-7 and 8-10 stay as they are. Drawn like the other faces; words in NL, EN and DE; on the nice side of
// 2:1. The tests pass the flag to pickOrder and makeRound themselves, so they hold whatever the flag says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  OK, FEELINGS, POSITIVE, HARD, isPositive, PICK_ORDER, PICK_ORDER_OK, pickOrder, TIER_IDS, makeRound, fixedRound,
  ROUNDS_PER_TIER, balance, moments, MIN_RATIO, MIXED, METERS, STORIES, FRIENDS, OK_STORIES, OK_STORY_IDS, OK_AWAY,
  TIERS, ROUND_LEN, STORY_IDS, close, startQuestion, choose, expected, accepted, okAlways, starsFor,
} from '../web/games/gevoelens/rules.js';
import { PICS } from '../web/games/gevoelens/pics.js';
import { FACES, friendSvg, headSvg, feelingFace } from '../web/games/gevoelens/art.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/gevoelens/strings.js';
import { RELEASE } from '../web/js/release.js';

const DIR = new URL('../web/games/gevoelens/', import.meta.url);

test('the flag is a kill-switch line (true, false or test)', () => {
  assert.ok([true, false, 'test'].includes(RELEASE['gevoelens-ok']));
});

test('the faces to pick: six without the flag, seven with oké after the nice ones and before the difficult ones', () => {
  assert.equal(OK, 'oke');
  assert.deepEqual(pickOrder(false), PICK_ORDER);
  assert.equal(PICK_ORDER.length, 6);
  assert.ok(!PICK_ORDER.includes(OK));
  assert.deepEqual(pickOrder(true), PICK_ORDER_OK);
  assert.deepEqual([...PICK_ORDER_OK], ['blij', 'trots', 'verrast', 'oke', 'verdrietig', 'boos', 'bang']);
  // every feeling stays there, so a child who feels sad can say so
  assert.deepEqual(PICK_ORDER_OK.filter((f) => f !== OK), [...PICK_ORDER]);
  const k = PICK_ORDER_OK.indexOf(OK);
  assert.ok(PICK_ORDER_OK.slice(0, k).every((f) => isPositive(f) && f !== OK), 'the nice ones before oké');
  assert.ok(PICK_ORDER_OK.slice(k + 1).every((f) => HARD.includes(f)), 'the difficult ones after it');
});

/** The menu rounds and 200 seeded rounds of a tier, with the flag as given. */
function roundsOf(tier, ok) {
  const out = [];
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) out.push([`${tier}-${r}`, fixedRound(`${tier}-${r}`, ok)]);
  for (let seed = 1; seed <= 200; seed++) out.push([`${tier} seed ${seed}`, makeRound({ tier, seed: seed * 7907, ok })]);
  return out;
}

test('2:1: oké counts on the nice side; it is not one of the feelings of before', () => {
  assert.ok(POSITIVE.includes(OK) && isPositive(OK) && !HARD.includes(OK));
  assert.ok(!FEELINGS.includes(OK), 'the words, helpers, mixed stories and thermometers stay as they were');
  assert.ok(!STORIES.some((s) => s.feeling === OK), 'its stories are its own');
  assert.ok(!MIXED.some((m) => m.ok.includes(OK) || m.away.includes(OK)));
  assert.ok(!METERS.some((m) => m.feeling === OK));
  assert.deepEqual(balance([{ kind: 'face', right: OK }]), { pos: 1, hard: 0 }, 'an oké story is a nice moment');
});

test('the flag off: no oké in any round, the rounds of before', () => {
  for (const tier of TIER_IDS) {
    for (const [where, qs] of roundsOf(tier, false)) {
      for (const q of qs) {
        assert.ok(!moments(q).includes(OK), `${where}: oké is never a story's feeling`);
        assert.ok(!(q.options || []).includes(OK), `${where}: oké is never an option`);
      }
      const b = balance(qs);
      assert.ok(b.pos >= MIN_RATIO * b.hard, `${where}: ${b.pos} nice, ${b.hard} difficult`);
    }
  }
  // the same rounds as before the flag reached the rounds: a hash of every menu round and 200 seeds per
  // tier, taken from rules.js on main before this change (9 Dec 2026)
  const all = [];
  for (const tier of TIER_IDS) {
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) all.push(fixedRound(`${tier}-${r}`, false));
    for (let seed = 1; seed <= 200; seed++) all.push(makeRound({ tier, seed: seed * 7907, ok: false }));
  }
  assert.equal(createHash('sha256').update(JSON.stringify(all)).digest('hex'), 'f4b722ff17630eae5a5145956121f70d8337dc7cc55e8df21c256a5c4e33f2a0');
});

test('the ordinary-moment stories: everyday, a picture, the words in NL, EN and DE, Bol\'s line after', () => {
  const s = allStrings();
  assert.ok(OK_STORIES.length >= 4, 'a handful');
  assert.equal(new Set([...STORY_IDS, ...OK_STORY_IDS]).size, STORY_IDS.length + OK_STORY_IDS.length, 'ids of their own');
  for (const st of OK_STORIES) {
    assert.equal(st.feeling, OK);
    assert.ok(FRIENDS.includes(st.friend), st.id);
    assert.ok(PICS[st.pic], `${st.id}: picture ${st.pic}`);
    assert.ok(!STORIES.some((x) => x.pic === st.pic), `${st.id}: a picture of its own, not one of a story with another feeling`);
    for (const l of ['nl', 'en', 'de']) {
      const v = s[l][`gevoelens.story.${st.id}`];
      assert.ok(v, `story.${st.id} in ${l}`);
      assert.ok(v.startsWith(s[l][`gevoelens.friend.${st.friend}`]), `${l} ${st.id}: names the friend first`);
      // nothing special happens: said in the story itself
      assert.match(v, l === 'nl' ? /zoals (elke|altijd)/ : l === 'en' ? /like (every|always)/ : /wie (jeden|immer)/, `${l} ${st.id}: an everyday moment`);
    }
  }
  assert.equal(new Set(OK_STORIES.map((x) => x.friend)).size, FRIENDS.length, 'every friend has one');
  assert.equal(s.nl['gevoelens.why.oke'], 'Er gebeurt niks bijzonders, dan voel je je gewoon oké.');
  assert.ok(s.en['gevoelens.why.oke'] && s.de['gevoelens.why.oke']);
  assert.doesNotMatch(s.de['gevoelens.why.oke'], /\b(Sie|Ihnen)\b/);
  for (const l of ['nl', 'en', 'de']) for (const k of ['{name}', '{feeling}', '{why}']) assert.ok(s[l]['gevoelens.yesOk'].includes(k), `${l} yesOk ${k}`);
  assert.equal(
    s.nl['gevoelens.yesOk'].replace('{name}', 'Bol').replace('{feeling}', s.nl['gevoelens.feeling.oke']).replace('{why}', s.nl['gevoelens.why.oke']),
    'Ja, Bol voelt zich oké. Er gebeurt niks bijzonders, dan voel je je gewoon oké.',
  );
});

test('3-5 with the flag: four faces in every story, one oké story a round, 2:1 kept, every menu round and 200 seeds', () => {
  const T = TIERS.t1;
  assert.ok(T.okFace && T.faces === 3);
  const seenStories = new Set();
  const okAt = new Set();
  for (const [where, qs] of roundsOf('t1', true)) {
    assert.equal(qs.length, ROUND_LEN);
    assert.deepEqual(qs.map((q) => q.kind), [...T.plan], where);
    const okQs = qs.map((q, i) => (q.right === OK ? i : -1)).filter((i) => i >= 0);
    assert.equal(okQs.length, 1, `${where}: one oké story a round`);
    const [k] = okQs;
    assert.ok(k > 0 && k < ROUND_LEN - 1, `${where}: never the first or the last story`);
    assert.equal(T.moods[0][k], 'pos', `${where}: in a nice slot`);
    const stories = qs.map((q) => q.story);
    assert.equal(new Set(stories).size, stories.length, `${where}: no story twice`);
    qs.forEach((q, i) => {
      const at = `${where} q${i}`;
      assert.equal(q.options.length, T.faces + 1, `${at}: four faces`);
      assert.equal(new Set(q.options).size, 4, `${at}: all different`);
      assert.equal(q.options.filter((f) => f === OK).length, 1, `${at}: oké there once`);
      assert.equal(q.options.filter((f) => f === q.right).length, 1, `${at}: the face that fits there once`);
      if (q.right === OK) {
        const st = OK_STORIES.find((x) => x.id === q.story);
        assert.ok(st && st.friend === q.friend && st.pic === q.pic, at);
        for (const f of OK_AWAY) assert.ok(!q.options.includes(f), `${at}: ${f} (close to oké) never beside it`);
        for (const f of q.options) assert.ok(f === OK || FEELINGS.includes(f), at);
      } else {
        const st = STORIES.find((x) => x.id === q.story);
        assert.ok(st && st.feeling === q.right && st.friend === q.friend, at);
        // the three of before: never a feeling close to the one that fits
        for (const f of q.options) if (f !== q.right && f !== OK) assert.ok(!close(f, q.right), `${at}: ${f} is not close to ${q.right}`);
      }
      seenStories.add(q.story);
      okAt.add(q.options.indexOf(OK));
    });
    for (let i = 1; i < qs.length; i++) assert.notEqual(qs[i].right, qs[i - 1].right, `${where}: the same feeling twice in a row`);
    const b = balance(qs);
    assert.ok(b.pos >= MIN_RATIO * b.hard, `${where}: ${b.pos} nice, ${b.hard} difficult`);
    const hardQ = qs.map((q) => moments(q).some((f) => !isPositive(f)));
    for (let i = 1; i < hardQ.length; i++) assert.ok(!(hardQ[i] && hardQ[i - 1]), `${where}: two difficult moments in a row`);
    assert.ok(!hardQ[0] && !hardQ[hardQ.length - 1], `${where}: starts and ends with something nice`);
    assert.ok(qs[0].right !== OK && qs[ROUND_LEN - 1].right !== OK, `${where}: starts and ends with a real nice moment`);
  }
  for (const id of OK_STORY_IDS) assert.ok(seenStories.has(id), `${id} comes up`);
  // the six menu rounds take the oké stories in turn: all four come up there
  const menuOk = [1, 2, 3, 4, 5, 6].map((r) => fixedRound(`t1-${r}`, true).find((q) => q.right === OK).story);
  assert.deepEqual(new Set(menuOk), new Set(OK_STORY_IDS), `menu rounds: ${menuOk}`);
  assert.deepEqual([...okAt].sort(), [0, 1, 2, 3], 'oké stands at every place, so the place says nothing');
});

test('6-7 and 8-10 stay as they are with the flag (they already show four faces)', () => {
  for (const tier of ['t2', 't3']) {
    assert.ok(!TIERS[tier].okFace, tier);
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) assert.deepEqual(fixedRound(`${tier}-${r}`, true), fixedRound(`${tier}-${r}`, false), `${tier}-${r}`);
    for (let seed = 1; seed <= 200; seed++) assert.deepEqual(makeRound({ tier, seed, ok: true }), makeRound({ tier, seed }), `${tier} ${seed}`);
  }
});

test('oké is always good (Mark, 9 Dec 2026: a safe choice, we never force a feeling): accepted in every 3-5 story, menu rounds and 200 seeds', () => {
  let hardSeen = 0;
  for (const [where, qs] of roundsOf('t1', true)) {
    qs.forEach((q, i) => {
      const at = `${where} q${i} (${q.right})`;
      assert.ok(okAlways(q, OK), at);
      // straight away
      const r = choose(q, startQuestion(), OK);
      assert.ok(r.fits && r.done, `${at}: oké ends the question`);
      assert.deepEqual(r.st.picked, [OK], at);
      assert.deepEqual(r.st.tried, [], `${at}: oké never rests`);
      assert.ok(!r.st.help, `${at}: no glow, no hint`);
      if (HARD.includes(q.right)) hardSeen++;
      // after a face that did not fit (and after the glow): still accepted, the glow gone
      const other = q.options.find((f) => f !== OK && f !== q.right);
      let st = choose(q, startQuestion(), other).st;
      assert.ok(st.tried.includes(other) && !st.done, `${at}: ${other} still asks to look again`);
      const third = q.options.find((f) => f !== OK && f !== q.right && f !== other);
      st = choose(q, st, third).st;
      assert.ok(st.help, `${at}: after two tries what fits glows`);
      const r2 = choose(q, st, OK);
      assert.ok(r2.fits && r2.done && !r2.st.help, `${at}: oké after the glow ends it too, the glow gone`);
      // the face that fits still fits; oké is accepted next to it, not instead of it
      assert.ok(choose(q, startQuestion(), q.right).done, `${at}: ${q.right} fits`);
      assert.deepEqual(expected(q, startQuestion()), [q.right], `${at}: what glows is still the face most children name`);
      assert.deepEqual(new Set(accepted(q, startQuestion())), new Set([q.right, OK]), at);
    });
  }
  assert.ok(hardSeen > 100, 'also in the sad, angry and scary stories');
});

test('the other faces keep their behaviour with oké on screen: what fits ends it, what does not fit rests', () => {
  for (const [where, qs] of roundsOf('t1', true)) {
    qs.forEach((q, i) => {
      for (const f of q.options) {
        if (f === OK || f === q.right) continue;
        const r = choose(q, startQuestion(), f);
        assert.ok(!r.fits && !r.done && !r.st.help, `${where} q${i}: ${f} does not fit ${q.right}`);
        assert.deepEqual(r.st.tried, [f]);
        assert.ok(!okAlways(q, f));
      }
    });
  }
});

test('a child who always picks oké finishes every 3-5 round, with its three stars', () => {
  for (const [where, qs] of roundsOf('t1', true)) {
    let finished = 0;
    for (const q of qs) {
      const r = choose(q, startQuestion(), OK);
      assert.ok(r.fits && r.done, `${where}: ${q.story}`);
      finished++;
    }
    assert.equal(finished, ROUND_LEN, where);
    assert.equal(starsFor(), 3, 'every finished round: three stars, nothing counted');
  }
});

test('oké only where it is on screen: never in the rounds without the flag, nor in 6-7 and 8-10', () => {
  for (const tier of TIER_IDS) {
    for (const [where, qs] of roundsOf(tier, tier !== 't1')) {
      for (const q of qs) {
        assert.ok(!q.options.includes(OK) && !okAlways(q, OK), `${where}: no oké`);
        assert.deepEqual(accepted(q, startQuestion()), expected(q, startQuestion()), `${where}: nothing else accepted`);
      }
    }
  }
  for (const [where, qs] of roundsOf('t1', false)) for (const q of qs) assert.ok(!choose(q, startQuestion(), OK).fits, `${where}: not an option`);
});

test('gevoelens.js: the rounds take the flag, an oké story ends with Bol\'s line', () => {
  const src = readFileSync(new URL('gevoelens.js', DIR), 'utf8');
  assert.match(src, /fixedRound\(id, isOn\('gevoelens-ok'\)\)/);
  assert.match(src, /'gevoelens\.yesOk'.*'gevoelens\.why\.oke'/);
  assert.match(src, /qq\.kind === 'face' && opt === OK\) game\.said = \['gevoelens\.okAlways', \{\}\]/, 'oké in any other story: the warm line');
  assert.match(src, /friendSvg\(qq\.friend, st\.picked\[0\] \|\| qq\.right\)/, 'the friend shows the face picked, never a hint of another');
  assert.match(src, /box\.dataset\.count = /, 'four faces get the four-face grid by their count');
  const css = readFileSync(new URL('gevoelens.css', DIR), 'utf8');
  assert.match(css, /\.gv-opts\[data-kind='face'\]\[data-count='4'\]/);
  assert.doesNotMatch(css, /data-tier='t2'/, 'by count, not by tier');
});

test('the oké face: every friend, clean, its own face (not blij, not rustig), a gentle smile without a tear', () => {
  assert.ok(FACES.includes(OK));
  for (const id of FRIENDS) {
    const s = friendSvg(id, OK);
    assert.ok(!/\sid=|url\(|style=|<text|NaN|undefined/.test(s), `${id}: clean`);
    assert.notEqual(s, friendSvg(id, 'blij'), `${id}: oké is not drawn happy`);
    assert.notEqual(s, friendSvg(id, 'rustig'), `${id}: oké is not rustig`);
    assert.notEqual(headSvg(id, OK), headSvg(id, 'rustig'));
  }
  const face = feelingFace(OK, 50, 60, '#f00');
  assert.ok(!face.includes('#7bdff2'), 'no tear');
  assert.ok(!/<ellipse/.test(face), 'no open mouth');
});

test('the words for oké in NL, EN and DE, always "du", a kind line with the name', () => {
  const s = allStrings();
  assert.equal(s.nl['gevoelens.feeling.oke'], 'oké');
  assert.equal(s.en['gevoelens.feeling.oke'], 'okay');
  assert.equal(s.de['gevoelens.feeling.oke'], 'ganz okay');
  for (const l of ['nl', 'en', 'de']) {
    assert.ok(s[l]['gevoelens.todayTitle.oke'], `${l}: title`);
    assert.match(s[l]['gevoelens.today.oke'], /\{name\}/, `${l}: Bol's line names the friend`);
  }
  assert.match(s.de['gevoelens.todayTitle.oke'], /okay/);
  for (const k of ['gevoelens.todayTitle.oke', 'gevoelens.today.oke']) assert.doesNotMatch(s.de[k], /\b(Sie|Ihnen|Ihr)\b/, `de ${k}: du, never Sie`);
  // the drawing page's lines read well with it
  assert.equal(s.nl['gevoelens.drawLead'].replace('{feeling}', s.nl['gevoelens.feeling.oke']), 'Teken een oké gezicht.');
});

test('extras.js: both pick screens take their faces from pickOrder with the flag, the today pick still goes nowhere', () => {
  const src = readFileSync(new URL('extras.js', DIR), 'utf8');
  assert.match(src, /isOn\('gevoelens-ok'\)/);
  assert.match(src, /pickOrder\(isOn\('gevoelens-ok'\)\)/);
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /PICK_ORDER/, 'no screen keeps the old fixed list');
  assert.equal((src.match(/for \(const f of faces\(\)\)/g) || []).length, 2, 'Hoe voel jij je vandaag? and Teken een gevoel');
  const todayHandler = src.slice(src.indexOf("$('#gv-today-faces').addEventListener"), src.indexOf("$('#gv-today-skip')"));
  assert.ok(todayHandler.length > 100);
  assert.ok(!/store\.|game\b|page\b|localStorage|sessionStorage|fetch|console\./.test(todayHandler), 'the today pick goes nowhere');
  const css = readFileSync(new URL('gevoelens.css', DIR), 'utf8');
  assert.match(css, /\.gv-today-faces\[data-count='7'\]/, 'seven faces have their own grid');
});
