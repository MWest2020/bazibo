// Gevoelens (web/games/gevoelens/): the stories, helpers, mixed feelings and thermometers are valid
// (a picture, words in both languages, never "zijn" or "haar" for a friend, never he or she), the
// rounds (200 seeds per tier: the tier's plan, one story once a round, the face that fits always
// among the options and never next to a feeling close to it), a tap (never counted, the glow after
// one try), the stars (every finished round three), the drawings (clean: no ids, url(#), styles or
// text), the free part, a transfer, and privacy: nothing about the child's feelings is ever saved or sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  FEELINGS, FRIENDS, CLOSE, close, STORIES, STORY_IDS, HELPERS, HELPER_IDS, HELPER_PIC, HELP_FEELINGS, MIXED, MIXED_OPTIONS,
  METERS, STEP_PIC, STEP_IDS, LEVELS, TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, MAX_TRIES, starsFor, makeRound, fixedRound,
  hashSeed, startQuestion, choose, expected, helpersFor, HELPER_ONLY, POSITIVE, HARD, isPositive, PICK_ORDER, moments, balance, mixedMood, MIN_RATIO,
  OK_STORIES,
} from '../web/games/gevoelens/rules.js';
import { FACES, friendSvg, headSvg, picSvg, meterSvg, tierArt, howSvg, tileSvg, partySvg, feelingFace } from '../web/games/gevoelens/art.js';
import { PICS } from '../web/games/gevoelens/pics.js';
import { meta } from '../web/games/gevoelens/meta.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/gevoelens/strings.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { smileyItems, CRAYONS, PEN } from '../web/games/gevoelens/extras.js';
import { pack, decode, GRID } from '../web/games/tekenen/drawing.js';
import { PALETTE, WHITE } from '../web/games/kleuren/art.js';

const DIR = new URL('../web/games/gevoelens/', import.meta.url);
const clean = (s, where) => {
  assert.ok(!/\sid=|url\(|style=|class="(?!gv-|dn-)|<text|<use|<defs|<image|NaN|undefined|javascript:|on[a-z]+=/i.test(s), `${where}: no id, url(), style, foreign class, text or script`);
};

test('six feelings, three friends; the close pairs are feelings', () => {
  assert.deepEqual([...FEELINGS], ['blij', 'verdrietig', 'boos', 'bang', 'verrast', 'trots']);
  assert.deepEqual([...FRIENDS], ['blokje', 'bol', 'punt']);
  for (const [a, b] of CLOSE) assert.ok(FEELINGS.includes(a) && FEELINGS.includes(b) && a !== b);
  // every feeling has at least three others not close to it (t2 asks four faces)
  for (const f of FEELINGS) assert.ok(FEELINGS.filter((g) => g !== f && !close(f, g)).length >= 3, f);
});

test('every story, helper, mixed story and thermometer step: a picture and words in both languages', () => {
  const s = allStrings();
  assert.equal(new Set(STORY_IDS).size, STORY_IDS.length);
  for (const st of STORIES) {
    assert.ok(FRIENDS.includes(st.friend) && FEELINGS.includes(st.feeling), st.id);
    assert.ok(PICS[st.pic], `${st.id}: picture ${st.pic}`);
    for (const l of ['nl', 'en', 'de']) for (const k of [`story.${st.id}`, `why.${st.id}`]) assert.ok(s[l][`gevoelens.${k}`], `${k} in ${l}`);
  }
  for (const f of FEELINGS) assert.ok(STORIES.filter((st) => st.feeling === f).length >= 3, `three stories for ${f}`);
  for (const f of HELP_FEELINGS) {
    assert.ok(['verdrietig', 'boos', 'bang'].includes(f), 'help is for the feelings that are hard');
    assert.ok(HELPERS[f].length >= 3, `${f}: three helpers to choose from`);
    assert.ok(STORIES.some((st) => st.feeling === f));
  }
  for (const h of HELPER_IDS) {
    assert.ok(PICS[HELPER_PIC[h]], `${h}: picture`);
    for (const l of ['nl', 'en', 'de']) for (const k of [`helper.${h}`, `helps.${h}`]) assert.ok(s[l][`gevoelens.${k}`], `${k} in ${l}`);
  }
  for (const m of MIXED) {
    assert.ok(PICS[m.pic] && FRIENDS.includes(m.friend), m.id);
    assert.equal(m.ok.length, 2, `${m.id}: two feelings at once`);
    for (const f of [...m.ok, ...m.away]) assert.ok(FEELINGS.includes(f), `${m.id}: ${f}`);
    assert.ok(!m.ok.some((f) => m.away.includes(f)), `${m.id}: ok and away apart`);
    assert.ok(FEELINGS.length - m.ok.length - m.away.length >= MIXED_OPTIONS - m.ok.length, `${m.id}: enough faces to fill the options`);
    for (const l of ['nl', 'en', 'de']) for (const k of [`mixed.${m.id}`, `mixedHint.${m.id}`, `mixedWhy.${m.id}`]) assert.ok(s[l][`gevoelens.${k}`], `${k} in ${l}`);
  }
  for (const m of METERS) {
    assert.equal(m.steps.length, LEVELS.length, `${m.id}: a story per mark`);
    assert.ok(FEELINGS.includes(m.feeling) && FRIENDS.includes(m.friend));
    for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`gevoelens.meterLead.${m.feeling}`], `meterLead.${m.feeling} in ${l}`);
    for (const st of m.steps) assert.ok(STEP_IDS.includes(st), `${m.id}: ${st}`);
  }
  for (const st of STEP_IDS) {
    assert.ok(PICS[STEP_PIC[st]], `${st}: picture`);
    for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`gevoelens.m.${st}`], `m.${st} in ${l}`);
  }
  for (const f of [...FEELINGS, 'rustig']) for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`gevoelens.feeling.${f}`]);
  for (const f of FEELINGS) for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`gevoelens.cue.${f}`] && s[l][`gevoelens.look.${f}`]);
  for (const id of FRIENDS) for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`gevoelens.friend.${id}`]);
  for (const k of LEVELS) for (const l of ['nl', 'en', 'de']) assert.ok(s[l][`gevoelens.level.${k}`]);
  // every picture in pics.js is used
  const used = new Set([...STORIES.map((x) => x.pic), ...OK_STORIES.map((x) => x.pic), ...Object.values(HELPER_PIC), ...MIXED.map((x) => x.pic), ...Object.values(STEP_PIC)]);
  for (const id of Object.keys(PICS)) assert.ok(used.has(id), `pics.js: ${id} is used`);
});

test('the words: calm, never "fout", never "zijn" or "haar" for a friend, never he or she', () => {
  const s = allStrings();
  for (const l of ['nl', 'en', 'de']) {
    for (const [k, v] of Object.entries(s[l])) {
      if (!k.startsWith('gevoelens.') && k !== 'games.gevoelens') continue;
      assert.ok(!/\b(fout|wrong|verkeerd|incorrect|stout|naughty|falsch|böse|ungezogen)(?![\p{L}])/iu.test(v), `${l} ${k}: ${v}`);
      assert.ok(!/\b(jongens|meisjes|boys|girls)\b/i.test(v), `${l} ${k}`);
      if (l === 'nl') assert.ok(!/\b(zijn|haar|hij|zij)\b/i.test(v.replace(/(mogen er allemaal|mag er|kan heel spannend|Jarig) zijn|in de zij/g, '')), `nl ${k}: ${v}`);
      if (l === 'en') assert.ok(!/\b(he|she|his|her|him)\b/i.test(v), `en ${k}: ${v}`);
      if (l === 'de') assert.ok(!/(^|[^\p{L}])(er|ihm|ihn|seine|seinen|seinem|seiner|ihre|ihren|ihrem|ihrer)(?![\p{L}])/iu.test(v), `de ${k}: ${v}`);
    }
  }
  // Czech, Swedish and Turkish (docs/reference/i18n-cs-sv-tr.md): Swedish "hen" or the name, Turkish "o" is neutral; Czech
  // never on/ona/jeho/její for a friend
  for (const l of ['cs', 'sv', 'tr', 'uk']) {
    for (const [k, v] of Object.entries(s[l])) {
      if (!k.startsWith('gevoelens.') && k !== 'games.gevoelens') continue;
      assert.ok(!/(^|[^\p{L}])(špatně|chyba|fel|yanlış|hata)(?![\p{L}])/iu.test(v), `${l} ${k}: ${v}`);
      assert.ok(!/(^|[^\p{L}])(kluci|holky|chlapci|dívky|pojkar|flickor|oğlanlar|kızlar)(?![\p{L}])/iu.test(v), `${l} ${k}`);
      if (l === 'sv') assert.ok(!/(^|[^\p{L}])(han|hon|honom|henne|hans|hennes)(?![\p{L}])/iu.test(v), `sv ${k}: ${v}`);
      if (l === 'cs') assert.ok(!/(^|[^\p{L}])(on|ona|jeho|její|jemu|jí|ho)(?![\p{L}])/iu.test(v), `cs ${k}: ${v}`);
      // Ukrainian (docs/reference/i18n-uk.md): never він/вона for a friend, never неправильно or помилка, no boys or girls
      if (l === 'uk') {
        assert.ok(!/(?<![\p{L}’])(він|вона|неправильно|помилк\p{L}*|хлопці|дівчата|хлопчики|дівчатка)(?![\p{L}’])/iu.test(v), `uk ${k}: ${v}`);
      }
    }
    // nothing asks how the child feels: the questions are about a friend
    for (const k of ['lead.face', 'lead.word', 'lead.help', 'lead.mixed']) assert.ok(s[l][`gevoelens.${k}`].includes('{name}'), `${l} ${k}`);
  }
});

function checkQuestion(tier, q, where) {
  const T = TIERS[tier];
  assert.equal(new Set(q.options).size, q.options.length, `${where}: options all different`);
  if (q.kind === 'face' || q.kind === 'word') {
    assert.equal(q.options.length, T.faces, `${where}: ${T.faces} faces`);
    assert.equal(q.options.filter((f) => f === q.right).length, 1, `${where}: the face that fits is there once`);
    for (const f of q.options) if (f !== q.right) assert.ok(!close(f, q.right), `${where}: ${f} is not close to ${q.right}`);
    if (q.kind === 'face') {
      const st = STORIES.find((x) => x.id === q.story);
      assert.equal(st.feeling, q.right, where);
      assert.equal(st.friend, q.friend, where);
    }
  } else if (q.kind === 'help') {
    assert.ok(HELP_FEELINGS.includes(q.feeling), where);
    assert.equal(q.options.length, 3, where);
    for (const h of q.options) assert.ok(helpersFor(q.story, q.feeling).includes(h), `${where}: ${h} helps with ${q.feeling} in ${q.story}`);
    if (q.story !== 'donker') assert.ok(!q.options.includes('lamp'), `${where}: the light only in the dark`);
  } else if (q.kind === 'mixed') {
    const m = MIXED.find((x) => x.id === q.story);
    assert.equal(q.options.length, MIXED_OPTIONS, where);
    for (const f of m.ok) assert.ok(q.options.includes(f), `${where}: ${f} offered`);
    for (const f of m.away) assert.ok(!q.options.includes(f), `${where}: ${f} (fits for some children) never offered`);
  } else if (q.kind === 'meter') {
    const m = METERS.find((x) => x.id === q.meter);
    assert.deepEqual(q.order, m.steps, where);
    assert.deepEqual([...q.options].sort(), [...m.steps].sort(), where);
  } else assert.fail(`${where}: kind ${q.kind}`);
}

test('200 rounds per tier: the plan, each story once a round, the face that fits always there and clear', () => {
  for (const tier of TIER_IDS) {
    const seen = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const qs = makeRound({ tier, seed: seed * 7919 });
      assert.equal(qs.length, ROUND_LEN);
      assert.deepEqual(qs.map((q) => q.kind), [...TIERS[tier].plan]);
      const stories = qs.filter((q) => q.story).map((q) => q.story);
      assert.equal(new Set(stories).size, stories.length, `${tier} seed ${seed}: no story twice`);
      const meters = qs.filter((q) => q.meter).map((q) => q.meter);
      assert.equal(new Set(meters).size, meters.length, `${tier} seed ${seed}: no thermometer twice`);
      const feel = qs.map((q) => q.right || q.feeling).filter(Boolean);
      for (let i = 1; i < feel.length; i++) if (tier !== 't3') assert.notEqual(feel[i], feel[i - 1], `${tier} seed ${seed}: the same feeling twice in a row`);
      qs.forEach((q, i) => {
        checkQuestion(tier, q, `${tier} seed ${seed} q${i} ${q.kind}`);
        seen.add(q.story || q.meter || `${q.kind}:${q.right}`);
      });
    }
    // over 200 rounds every story of the tier comes up
    if (tier === 't1') for (const id of STORY_IDS) assert.ok(seen.has(id), `t1: ${id} comes up`);
    if (tier === 't3') for (const m of [...MIXED, ...METERS]) assert.ok(seen.has(m.id), `t3: ${m.id} comes up`);
  }
});

test('more on the positive side: at least 2 nice moments for every difficult one in every round, the pool too', () => {
  // Mark, 8 Dec 2026: "Gevoelens overal mogen iets meer op het positieve, ratio 2:1"
  assert.equal(MIN_RATIO, 2);
  // rustig (calm again after help) and oké (gevoelens-ok, a face to pick only) count as nice, not in the stories
  assert.deepEqual([...POSITIVE, ...HARD].filter((f) => f !== 'rustig' && f !== 'oke').sort(), [...FEELINGS].sort());
  const pos = STORIES.filter((x) => isPositive(x.feeling)).length;
  const hard = STORIES.length - pos;
  assert.ok(pos >= MIN_RATIO * hard, `stories: ${pos} nice, ${hard} difficult`);
  assert.ok(MIXED.every((m) => mixedMood(m) !== 'hh'), 'no mixed story of two difficult feelings');
  assert.ok(MIXED.filter((m) => mixedMood(m) === 'pp').length >= 2, 'two nice mixed stories, so a round with a difficult thermometer has them');
  for (const tier of TIER_IDS) {
    for (const moods of TIERS[tier].moods) assert.equal(moods.length, TIERS[tier].plan.length, tier);
    const rounds = [];
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) rounds.push([`${tier}-${r}`, fixedRound(`${tier}-${r}`)]);
    for (let seed = 1; seed <= 200; seed++) rounds.push([`${tier} seed ${seed}`, makeRound({ tier, seed: seed * 104729 })]);
    for (const [where, qs] of rounds) {
      const b = balance(qs);
      assert.ok(b.pos >= MIN_RATIO * b.hard, `${where}: ${b.pos} nice, ${b.hard} difficult`);
      const hardQ = qs.map((q) => moments(q).some((f) => !isPositive(f)));
      for (let i = 1; i < hardQ.length; i++) assert.ok(!(hardQ[i] && hardQ[i - 1]), `${where}: two difficult moments in a row`);
      assert.ok(!hardQ[0] && !hardQ[hardQ.length - 1], `${where}: starts and ends with something nice`);
    }
  }
  assert.deepEqual(balance([{ kind: 'meter', feeling: 'boos', order: ['a', 'b', 'c'] }]), { pos: 0, hard: 3 }, 'a thermometer is three moments');
  // where the child picks a face, the nice ones come first and every feeling is there
  assert.deepEqual([...PICK_ORDER].sort(), [...FEELINGS].sort());
  assert.ok(PICK_ORDER.slice(0, 3).every(isPositive));
});

test('Teken een gevoel never judges the drawing: no recognition, the card names the feeling the child chose', () => {
  // Mark, 8 Dec 2026: "De self-draw herkent niets ... dan de controle niet doen"
  const src = readFileSync(new URL('extras.js', DIR), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(src, /getImageData|readPixels|toDataURL|recogni|classif|detect/i, 'nothing reads or classifies the drawing');
  const s = allStrings();
  for (const lang of ['nl', 'en', 'de']) {
    assert.doesNotMatch(s[lang]['gevoelens.drawDone'], /\{feeling\}/, `${lang}: the title never says what the drawing shows`);
    assert.match(s[lang]['gevoelens.drawDoneText'], /\{feeling\}/, `${lang}: the text names the feeling the child chose`);
  }
  assert.match(s.nl['gevoelens.drawDoneText'], /^Je koos/);
  assert.match(s.en['gevoelens.drawDoneText'], /^You chose/);
});

test('the menu rounds are fixed by their id; every finished round three stars', () => {
  assert.deepEqual(fixedRound('t2-3'), makeRound({ tier: 't2', seed: hashSeed('gevoelens:t2-3') }));
  assert.deepEqual(fixedRound('t1-2'), fixedRound('t1-2'));
  assert.notDeepEqual(fixedRound('t1-1'), fixedRound('t1-2'));
  assert.equal(starsFor(), 3);
  assert.equal(ROUNDS_PER_TIER, 6);
});

test('a tap that does not fit asks to look again: never counted, the glow after two tries or when only what fits is left', () => {
  assert.equal(MAX_TRIES, 2);
  const q = makeRound({ tier: 't2', seed: 3 }).find((x) => x.kind === 'face'); // four faces
  let st = startQuestion();
  const others = q.options.filter((f) => f !== q.right);
  let r = choose(q, st, others[0]);
  assert.equal(r.fits, false);
  assert.deepEqual(r.st.tried, [others[0]]);
  assert.equal(r.st.help, false, 'the first tap only asks to look again');
  assert.equal(choose(q, r.st, others[0]).st.help, true, 'a second tap (on the same face) makes what fits glow');
  assert.deepEqual(expected(q, r.st), [q.right]);
  // three faces: after one try only the face that fits and one other are left, after two only it
  const q3 = fixedRound('t1-1')[0];
  const o3 = q3.options.filter((f) => f !== q3.right);
  const a = choose(q3, startQuestion(), o3[0]).st;
  assert.equal(a.help, false);
  assert.equal(choose(q3, a, o3[1]).st.help, true);
  assert.equal(choose(q, r.st, 'nonsense').st, r.st, 'an option that is not there changes nothing');
  r = choose(q, r.st, q.right);
  assert.ok(r.fits && r.done && r.st.done);
  assert.deepEqual(r.st.picked, [q.right]);
  assert.equal(choose(q, r.st, others[1]).st, r.st, 'nothing changes once done');
  // help: every option helps
  const h = makeRound({ tier: 't2', seed: 5 }).find((x) => x.kind === 'help');
  for (const opt of h.options) assert.ok(choose(h, startQuestion(), opt).done, `help ${opt}`);
  // mixed: two of the feelings that fit, in any order
  const m = makeRound({ tier: 't3', seed: 9 }).find((x) => x.kind === 'mixed');
  st = startQuestion();
  r = choose(m, st, m.ok[1]);
  assert.ok(r.fits && !r.done);
  r = choose(m, r.st, m.ok[1]);
  assert.equal(r.fits, false, 'a face already picked');
  const away = m.options.find((f) => !m.ok.includes(f));
  r = choose(m, r.st, away);
  assert.ok(!r.fits && !r.st.help);
  const away2 = m.options.find((f) => !m.ok.includes(f) && f !== away);
  r = choose(m, r.st, away2);
  assert.ok(!r.fits && r.st.help, 'only what fits is left');
  assert.deepEqual(expected(m, r.st), [m.ok[0]]);
  r = choose(m, r.st, m.ok[0]);
  assert.ok(r.done);
  assert.deepEqual(r.st.tried, [away, away2], 'a face that did not fit keeps resting');
  // meter: from a little to a lot
  const t = makeRound({ tier: 't3', seed: 9 }).find((x) => x.kind === 'meter');
  st = startQuestion();
  r = choose(t, st, t.order[2]);
  assert.ok(!r.fits && !r.st.help);
  r = choose(t, r.st, t.order[1]);
  assert.ok(!r.fits && r.st.help);
  r = choose(t, r.st, t.order[0]);
  assert.deepEqual(r.st.tried, [], 'the stories tried too early can go on the thermometer next');
  for (const s2 of t.order.slice(1)) r = choose(t, r.st, s2);
  assert.ok(r.done);
  assert.deepEqual(r.st.picked, t.order);
});

test('the drawings: every friend with every face, the pictures, the thermometer, the tile; clean and different', () => {
  for (const id of FRIENDS) {
    const faces = new Set();
    for (const f of FACES) {
      const s = friendSvg(id, f);
      clean(s, `${id} ${f}`);
      faces.add(s);
      clean(headSvg(id, f), `${id} head ${f}`);
      assert.ok(s.includes('aria-hidden="true"'));
    }
    assert.equal(faces.size, FACES.length, `${id}: every feeling looks different`);
    assert.equal(friendSvg(id, 'nonsense'), friendSvg(id, 'blij'), 'an unknown feeling is drawn happy');
  }
  // the faces differ by feeling, also on their own
  assert.equal(new Set(FACES.map((f) => feelingFace(f, 50, 60, '#f00'))).size, FACES.length);
  assert.ok(feelingFace('verdrietig', 50, 60, '#f00').includes('#7bdff2'), 'sad has a tear');
  for (const [id, s] of Object.entries(PICS)) {
    clean(s, `pic ${id}`);
    assert.ok(/^<g[\s>]/.test(s.trim()) && s.trim().endsWith('</g>'), `${id}: one group`);
    clean(picSvg(id), id);
  }
  for (let k = 0; k <= 3; k++) clean(meterSvg(k), `meter ${k}`);
  assert.equal(new Set([0, 1, 2, 3].map(meterSvg)).size, 4);
  for (const tier of TIER_IDS) clean(tierArt(tier), tier);
  for (const s of [howSvg(), tileSvg(), partySvg()]) clean(s, 'art');
});

test('the free part is 3-5; a transfer keeps stars and the how-to cards', () => {
  assert.equal(meta.id, 'gevoelens');
  assert.equal(meta.group, 'learning');
  assert.equal(meta.isLocked({ tier: 't1' }, false), false);
  assert.equal(meta.isLocked({ tier: 't2' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, false), true);
  assert.equal(meta.isLocked({ tier: 't3' }, true), false);
  const out = sanitizePayload({ games: { gevoelens: { stars: { 't1-1': 3, 't2-4': 3 }, howSeen: { t1: true } } } });
  assert.deepEqual(out.games.gevoelens.stars, { 't1-1': 3, 't2-4': 3 });
  assert.deepEqual(out.games.gevoelens.howSeen, { t1: true });
});

test('privacy: nothing about how the child feels is saved or sent', () => {
  // the only saves are the stars of a round and the how-to cards seen, and a drawing the child
  // chooses to keep in Tekenen's album (without the feeling it was meant to be)
  const files = readdirSync(DIR).filter((f) => f.endsWith('.js'));
  const calls = files.flatMap((f) => [...readFileSync(new URL(f, DIR), 'utf8').matchAll(/store\.(\w+)\(([^)]*)\)/g)].map((m) => [f, m[1], m[2]]));
  const allowed = { 'gevoelens.js': ['loadProgress', 'loadGameOption', 'saveGameOption', 'recordStars'], 'extras.js': ['countDrawings', 'saveDrawing'] };
  for (const [f, fn, args] of calls) {
    assert.ok((allowed[f] || []).includes(fn), `store.${fn} is not allowed in ${f}`);
    if (fn === 'saveGameOption') assert.match(args, /^meta\.id, 'howSeen'/, `saveGameOption(${args})`);
    if (fn === 'recordStars') assert.match(args, /^meta\.id, game\.roundId, n$/, `recordStars(${args})`);
    if (fn === 'countDrawings') assert.equal(args, 'TEKENEN');
    if (fn === 'saveDrawing') assert.equal(args, 'TEKENEN, id, text', 'only the drawing itself, never the feeling');
  }
  assert.ok(calls.some(([, fn]) => fn === 'recordStars'), 'the stars are kept');
  // "Hoe voel jij je vandaag?": the pick is never stored or sent; its click handler touches no store, no game state
  const extras = readFileSync(new URL('extras.js', DIR), 'utf8');
  const todayHandler = extras.slice(extras.indexOf("$('#gv-today-faces').addEventListener"), extras.indexOf("$('#gv-today-skip')"));
  assert.ok(todayHandler.length > 100, 'the today handler is found');
  assert.ok(!/store\.|game\b|page\b|localStorage|sessionStorage|fetch|console\./.test(todayHandler), 'the today pick goes nowhere');
  assert.ok(!/saveDrawing\([^)]*feeling/.test(extras));
  // no other way out: no browser storage, network, transfer, files or analytics in the game's folder
  for (const f of readdirSync(DIR)) {
    const s = readFileSync(new URL(f, DIR), 'utf8');
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|navigator\.share|transfer\.js|analytics|gtag|Preferences/.test(s), `${f}: no storage, network or analytics`);
  }
  // the stars never say which faces were picked: the same three for every finished round
  assert.equal(starsFor({ tries: 9 }), starsFor());
});

test('Teken een gevoel: the empty smiley is a Tekenen drawing (a dark outline, a yellow fill), crayons from the palette', () => {
  const items = smileyItems();
  assert.equal(items.length, 2);
  assert.equal(items[0].k, 's');
  assert.equal(items[1].k, 'f');
  assert.equal(PALETTE[items[1].c], '#ffd23f', 'a yellow face');
  for (const [x, y] of items[0].pts) assert.ok(x >= 0 && x < GRID && y >= 0 && y < GRID);
  const text = pack(items);
  assert.ok(text && text.length < 400, 'small enough to keep');
  assert.equal(decode(text).length, 2, 'it comes back as it was');
  const withFace = [...items, { k: 's', c: CRAYONS[0], z: PEN, a: 0, pts: [[1500, 1600], [1520, 1620]] }];
  assert.equal(decode(pack(withFace)).length, 3);
  for (const c of CRAYONS) assert.ok(c >= 0 && c < WHITE, `crayon ${c} is a palette colour, never white`);
  assert.equal(new Set(CRAYONS).size, CRAYONS.length);
});
