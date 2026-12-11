// The Sunday recap (tools/social/recap.mjs, `npm run insta -- weekly-recap`; docs/how-to/social.md):
// the week, the topics from production's flags or a spec, the caption and its X text, the alt texts,
// the slides' HTML, where it goes in the queue, and that it expires after its Sunday. No browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  FLAG_TOPICS, MAX_TOPICS, QUIET_FLAGS, amsterdamMidnight, autoTopics, coverHtml, endHtml, flagsTurnedOn, hasSlide, insertIndex, parseFlags, recapAlts, recapCaption, recapId,
  recapPost, specProblems, topicHtml, weekOf, weekWords,
} from '../tools/social/recap.mjs';
import { ROOT, autoApproves, duePost, expired, lintPost, loadQueue, nextInLine, nextToAsk, plan, transition, validateQueue, views } from '../tools/social/queue.mjs';
import { X_MAX, xCaptionFor, xLength } from '../tools/social/crosspost.mjs';

const at = (iso) => new Date(iso);
const GAMES = readdirSync(join(ROOT, 'web', 'games')).filter((g) => existsSync(join(ROOT, 'web', 'games', g, 'meta.js')));
const Q = loadQueue();

test('weekOf: Monday to Sunday, by its Sunday; the Dutch words of a week', () => {
  assert.deepEqual(weekOf('2026-12-11'), { monday: '2026-12-07', sunday: '2026-12-13' });
  assert.deepEqual(weekOf('2026-12-13'), { monday: '2026-12-07', sunday: '2026-12-13' });
  assert.deepEqual(weekOf('2026-12-14'), { monday: '2026-12-14', sunday: '2026-12-20' });
  assert.deepEqual(weekOf('2026-12-31'), { monday: '2026-12-28', sunday: '2027-01-03' });
  assert.throws(() => weekOf('13-12-2026'), /not a date/);
  assert.equal(weekWords(weekOf('2026-12-12')), '7 tot en met 13 december');
  assert.equal(weekWords(weekOf('2026-12-30')), '28 december tot en met 3 januari');
  assert.equal(recapId('2026-12-13'), 'recap-2026-12-13');
});

test('parseFlags reads release.js one flag per line; flagsTurnedOn lists what became true', () => {
  const src = readFileSync(join(ROOT, 'web', 'js', 'release.js'), 'utf8');
  const flags = parseFlags(src);
  assert.equal(flags.verf, true);
  assert.equal(flags['kleuren-foto'], 'test');
  assert.deepEqual(parseFlags("  a: true, // x\n  'b-c': 'test',\n  d: false,\n"), { a: true, 'b-c': 'test', d: false });
  assert.deepEqual(flagsTurnedOn({ a: 'test', b: true, c: false }, { a: true, b: true, c: 'test', d: true }), ['a', 'd']);
});

test('every flag topic names a real game, and the quiet flags show nothing', () => {
  for (const [f, t] of Object.entries(FLAG_TOPICS)) {
    if (t.game) assert.ok(GAMES.includes(t.game), `${f}: ${t.game}`);
    else assert.ok(t.title && t.text, f);
    assert.deepEqual(lintPost({ caption: `${t.title || ''} ${t.text}` }), [], f);
  }
  assert.ok(QUIET_FLAGS.has('herstart-vangnet'));
});

const names = Object.fromEntries(GAMES.map((g) => [g, { name: g[0].toUpperCase() + g.slice(1), group: 'learning', text: 'Een spel.' }]));

test('autoTopics: new games first, then the app\'s own things, then the parts per game; quiet flags out; the rest in one caption line', () => {
  const t = autoTopics({
    flagsBefore: { 'kwartet-tien': 'test', 'schaak-terug': 'test', eindbord: 'test', 'herstart-vangnet': 'test', 'taal-de': false },
    flagsAfter: { 'kwartet-tien': true, 'schaak-terug': true, eindbord: true, 'herstart-vangnet': true, 'taal-de': true, 'iets-onbekends': true },
    gamesBefore: GAMES.filter((g) => g !== 'planeten'), gamesAfter: GAMES, names,
  });
  assert.deepEqual(t.map((x) => x.title), ['Planeten', 'Nu ook in het Duits', 'Kwartet', 'Het bord blijft staan']);
  assert.equal(t[0].text, 'Nieuw: Een spel.');
  assert.equal(t[2].text, FLAG_TOPICS['kwartet-tien'].text);
  // two flags of one game make one topic, their lines together
  assert.equal(t[3].game, 'schaak');
  assert.equal(t[3].text, `${FLAG_TOPICS['schaak-terug'].text} ${FLAG_TOPICS.eindbord.text}`);
  assert.deepEqual(t[3].flags, ['schaak-terug', 'eindbord']);
  // more than fits: seven slides, the rest named in one line without a slide
  const many = autoTopics({ flagsBefore: {}, flagsAfter: Object.fromEntries(Object.keys(FLAG_TOPICS).map((f) => [f, true])), gamesBefore: GAMES, gamesAfter: GAMES, names });
  assert.equal(many.filter(hasSlide).length, MAX_TOPICS - 1);
  assert.equal(many.at(-1).title, 'Verder');
  assert.equal(many.at(-1).shot, null);
  assert.match(many.at(-1).text, /^ook vernieuwd: .+ en .+\.$/);
  assert.match(many.at(-1).text, /Grote schermen/, 'a topic without a picture is named there');
  // a part of a game that is not live itself stays out
  const off = autoTopics({ flagsBefore: { 'kwartet-tien': 'test' }, flagsAfter: { kwartet: 'test', 'kwartet-tien': true }, gamesBefore: GAMES, gamesAfter: GAMES, names });
  assert.deepEqual(off, []);
  // nothing turned on: no topics (and so no recap)
  assert.deepEqual(autoTopics({ flagsBefore: { a: true }, flagsAfter: { a: true }, gamesBefore: GAMES, gamesAfter: GAMES, names }), []);
});

test('specProblems: the week, 1-8 topics, a real game, a text, a known shot; steps need alt text', () => {
  const ok = { week: '2026-12-13', topics: [{ game: 'kwartet', text: 'Tien sets.' }, { title: 'Licht of donker', text: 'Donker.', shot: 'dark' }] };
  assert.deepEqual(specProblems(ok, { sunday: '2026-12-13', games: GAMES }), []);
  const bad = (mut, re) => { const s = JSON.parse(JSON.stringify(ok)); mut(s); assert.ok(specProblems(s, { sunday: '2026-12-13', games: GAMES }).some((e) => re.test(e)), `${re}: ${specProblems(s, { sunday: '2026-12-13', games: GAMES })}`); };
  bad((s) => { s.week = '2026-12-12'; }, /week is 2026-12-13/);
  bad((s) => { s.topics = []; }, /topics: 1 to 8/);
  bad((s) => { s.topics[0].game = 'pong'; }, /pong is no game/);
  bad((s) => { s.topics[0].text = ''; }, /text is missing/);
  bad((s) => { s.topics[1].shot = 'vaag'; }, /shot is dark, german, settings/);
  bad((s) => { s.topics[1].shot = { steps: [{ tap: '#a' }] }; }, /needs alt/);
  bad((s) => { delete s.topics[1].shot; }, /without a game it needs a shot/);
});

const WEEK = weekOf('2026-12-13');
const TOPICS = [
  { game: 'kwartet', title: 'Kwartet met tien sets', text: 'Nu met tien sets, met een boerderij en de zee erbij.', group: 'board', name: 'Kwartet' },
  { title: 'Licht of donker', text: 'Bij Instellingen kies je nu Licht, Automatisch of Donker.', shot: 'dark', group: 'books' },
  { title: 'Verder', text: 'ook vernieuwd: Afval sorteren en Winkeltje.', shot: null },
];

test('the caption: the week, the intro, a line per topic, the store, where to play, tips; by the content rules; its X text fits and says nothing else', () => {
  const caption = recapCaption({ week: WEEK, topics: TOPICS, store: 'De nieuwe versie komt aankomende week in Google Play' });
  assert.ok(caption.startsWith('Terugblik op de week: 7 tot en met 13 december.\n\n'));
  assert.match(caption, /\n\nKwartet met tien sets\. Nu met tien sets/);
  assert.match(caption, /\n\nVerder\. ook vernieuwd: Afval sorteren en Winkeltje\./);
  assert.match(caption, /Op de beelden staat de volledige versie; elk spel heeft ook een gratis deel\./);
  assert.match(caption, /\n\nDe nieuwe versie komt aankomende week in Google Play\.\n\n/);
  assert.match(caption, /Swipe voor alles, en speel gratis op bazibo\.nl\./);
  assert.match(caption, /hallo@bazibo\.nl/);
  assert.doesNotMatch(caption, /gofund|doneer/i);
  const post = recapPost({ week: WEEK, caption, alts: recapAlts({ week: WEEK, topics: TOPICS }), sha: 'abc1234', spec: true });
  assert.deepEqual(lintPost(post), []);
  const x = xCaptionFor(Q, post);
  assert.ok(xLength(x) <= X_MAX - 5);
  assert.ok(x.startsWith('Terugblik op de week: 7 tot en met 13 december.'));
  assert.ok(x.endsWith('Speel gratis op bazibo.nl.'));
  assert.doesNotMatch(x, /instagram|DM|swipe|#/i);
});

test('the alt texts and the slides: a cover, one per topic with a picture, the end card; in the kit\'s blue', () => {
  const alts = recapAlts({ week: WEEK, topics: TOPICS, store: 'Komt aankomende week in Google Play' });
  assert.equal(alts.length, 1 + TOPICS.filter(hasSlide).length + 1);
  assert.match(alts[0], /^Donkerblauwe afbeelding met de kop Terugblik op de week\. Daaronder: 7 tot en met 13 december\. Wat er nieuw is: Kwartet met tien sets, Licht of donker en meer\./);
  assert.match(alts[2], /het beginscherm van de Bazibo-app in donker/);
  assert.match(alts.at(-1), /We bouwen in het open\. Daaronder: Tips en wensen zijn welkom via hallo@bazibo\.nl\. Komt aankomende week in Google Play\./);
  for (const a of alts) assert.ok(a.length <= 1000);
  const cover = coverHtml({ week: WEEK, topics: TOPICS });
  assert.match(cover, /class="post dark"/);
  assert.match(cover, /Terugblik op de week/);
  assert.match(cover, /7 tot en met 13 december/);
  assert.doesNotMatch(cover, />Verder</, 'a caption-only line is no chip on the cover');
  assert.match(cover, /en meer/);
  assert.match(topicHtml({ ...TOPICS[0], phone: 'file:///p.png' }), /Kwartet met tien sets[\s\S]*file:\/\/\/p\.png/);
  assert.match(endHtml({ store: 'x' }), /We bouwen in het open[\s\S]*hallo@bazibo\.nl/);
});

test('the queue post: a draft release for its Sunday only (not_before and expires), images per slide, valid in the queue', () => {
  const alts = recapAlts({ week: WEEK, topics: TOPICS });
  const post = recapPost({ week: WEEK, caption: recapCaption({ week: WEEK, topics: TOPICS }), alts, sha: 'abc1234', spec: false });
  assert.equal(post.id, 'recap-2026-12-13');
  assert.equal(post.kind, 'release');
  assert.equal(post.status, 'draft');
  assert.deepEqual([post.not_before, post.expires], ['2026-12-13', '2026-12-13']);
  assert.deepEqual(post.images.map((i) => i.file), alts.map((_, i) => `recap-2026-12-13/${i + 1}.jpg`));
  assert.match(post.note, /kopie van productie \(abc1234\)/);
  assert.deepEqual(validateQueue({ ...Q, posts: [post] }), []);
  assert.ok(validateQueue({ ...Q, posts: [{ ...post, expires: '2026-12-12' }] }).some((e) => /expires is before not_before/.test(e)));
  assert.ok(validateQueue({ ...Q, posts: [{ ...post, expires: 'zondag' }] }).some((e) => /expires is YYYY-MM-DD/.test(e)));
});

test('insertIndex: before the first post still to go that has no date or one after the Saturday; a post due by Saturday keeps its place', () => {
  const v = (id, status, not_before = null, extra = {}) => ({ id, status, not_before, ...extra });
  const list = [v('a', 'posted'), v('b', 'rejected'), v('reel', 'approved', '2026-12-12'), v('kaart', 'draft', '2026-12-11'), v('aank', 'approved', '2026-12-14'), v('kit', 'draft')];
  assert.equal(list[insertIndex(list, '2026-12-13', '2026-12-12')].id, 'aank');
  assert.equal(insertIndex([v('a', 'posted')], '2026-12-13', '2026-12-12'), 1, 'at the end');
  // an expired post counts as gone
  assert.equal(insertIndex([v('old', 'draft', '2026-12-06', { expires: '2026-12-06' }), v('kit', 'draft')], '2026-12-13', '2026-12-12'), 1, 'before kit, not before the expired one');
});

test('expires: after its day a post that did not go out is skipped like a rejected one: it never blocks the queue, the mail or the plan', () => {
  const recap = { id: 'recap-2026-12-13', title: 'T', kind: 'release', not_before: '2026-12-13', expires: '2026-12-13', status: 'draft', caption: 'x', images: [{ file: 'r/1.jpg', alt: 'a' }] };
  const next = { id: 'kit', title: 'K', kind: 'kit', not_before: null, status: 'draft', caption: 'y', images: [{ file: 'k/1.jpg', alt: 'a' }] };
  const q = { ...Q, posts: [recap, next] };
  const s = { posts: {} };
  assert.equal(expired(views(q, s)[0], '2026-12-13'), false);
  assert.equal(expired(views(q, s)[0], '2026-12-14'), true);
  assert.equal(nextInLine(q, s, at('2026-12-13T12:00:00Z')).id, 'recap-2026-12-13');
  assert.equal(nextInLine(q, s, at('2026-12-14T00:30:00Z')).id, 'kit', 'Monday 01:30 in Amsterdam');
  assert.equal(nextToAsk(q, s, at('2026-12-12T20:00:00Z')).post.id, 'recap-2026-12-13');
  // asked and not answered in time: the mail no longer blocks the next one
  transition(q, s, 'recap-2026-12-13', 'awaiting-approval');
  assert.match(nextToAsk(q, s, at('2026-12-13T12:00:00Z')).reason, /recap-2026-12-13 is still awaiting approval/);
  assert.equal(nextToAsk(q, s, at('2026-12-14T08:00:00Z')).post.id, 'kit');
  // approved but too late: never posted on Monday
  transition(q, s, 'recap-2026-12-13', 'approved', { by: 'mark', hash: 'h' });
  assert.match(duePost(q, s, at('2026-12-14T18:30:00Z')).reason, /kit is next and is draft/);
  // the plan: on Saturday evening it has Sunday; asked on Monday it is gone and the kit post moves up
  assert.deepEqual(plan(q, { posts: {} }, at('2026-12-12T22:30:00Z')).map((p) => [p.id, p.date]), [['recap-2026-12-13', '2026-12-13'], ['kit', '2026-12-14']]);
  assert.deepEqual(plan(q, { posts: {} }, at('2026-12-14T10:00:00Z')).map((p) => [p.id, p.date]), [['kit', '2026-12-14']]);
  // a posted one stays posted
  const p2 = { posts: {} };
  transition(q, p2, 'recap-2026-12-13', 'awaiting-approval'); transition(q, p2, 'recap-2026-12-13', 'approved', { by: 'mark', hash: 'h' });
  transition(q, p2, 'recap-2026-12-13', 'posted', { extra: { posted_at: '2026-12-13T18:05:00Z', ig_media_id: '1' } });
  assert.equal(expired(views(q, p2)[0], '2026-12-20'), false);
});

test('the week starts at midnight in Amsterdam, winter and summer; the recap is never approved without Mark\'s mail', () => {
  assert.equal(amsterdamMidnight('2026-12-07'), '2026-12-07T00:00:00+01:00');
  assert.equal(amsterdamMidnight('2027-06-07'), '2027-06-07T00:00:00+02:00');
  const post = recapPost({ week: WEEK, caption: recapCaption({ week: WEEK, topics: TOPICS }), alts: recapAlts({ week: WEEK, topics: TOPICS }), sha: 'a', spec: false });
  assert.equal(autoApproves({ ...Q, auto_approve_releases: true }, post), false);
  assert.equal(autoApproves({ ...Q, auto_approve_releases: true }, { ...post, id: 'dec-20-update' }), true);
});
