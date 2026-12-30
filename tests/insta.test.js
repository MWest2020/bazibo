// Instagram posting (tools/social/queue.mjs, instagram.mjs, insta.mjs; docs/how-to/social.md):
// the queue and its images, the approval state machine, pacing, the approval mail, and the Graph
// API calls against a fake fetch. No network, no token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  ACCOUNTS, IMG_DIR, QUEUE_FILE, STATE_FILE, approvalMail, isReel, mediaFiles, hashtagCount, imgDirFor, queueFileFor, stateFileFor, autoApproves, contentHash, duePost, imageProblems, jpegInfo, lastPostedDate,
  loadQueue, localParts, nextToAsk, plan, slotOpen, transition, validateQueue, view,
} from '../tools/social/queue.mjs';
import { HOSTS, graph, loadCredentials, loadFbToken, loadToken, publish, redact, refreshToken, verifyAccount } from '../tools/social/instagram.mjs';
import { main } from '../tools/social/insta.mjs';

// Q is the live queue: the tests that check what we will publish (images, captions, order, pacing) read it.
// It changes as posted ids reach git (record-posted --pr writes ig_media_id and posted_at into it), so the tests of the
// logic (approval, pacing, plan, ask, the CLI) run on F: the same content with a controlled state,
// nothing posted yet. Approval state lives on the host, so a fresh state is { posts: {} }.
const Q = loadQueue();
const fresh = () => ({ posts: {} });
const clone = (x) => JSON.parse(JSON.stringify(x));
const unposted = (q) => {
  const c = clone(q);
  for (const p of c.posts) Object.assign(p, { status: 'draft', ig_media_id: null, posted_at: null });
  return c;
};
const F = unposted(Q);
const FIXTURE = JSON.stringify(F, null, 2) + '\n'; // the queue file the CLI tests start from
// Wed 2 Dec 2026 in Amsterdam (UTC+1): 19:30 local is 18:30Z
const at = (iso) => new Date(iso);

test('the queue: the 30-games carousel first, then the kit (with the 7 Dec App Store post and the update carousel of 10 Dec before 03-ouders), the updates reel and the first Sunday recap (12 and 13 Dec), the Kerstsfeer carousel (15 Dec), the App Store and languages carousels (16 and 17 Dec) and the game reels between it (Kaartpuzzel\'s before Aankleden\'s since 10 Dec); every image JPEG 1080x1350 under 8 MB', () => {
  assert.deepEqual(validateQueue(Q, { imgDir: IMG_DIR }), []);
  assert.deepEqual(Q.posts.map((p) => p.id), ['00-dertig-spellen', '01-welkom', 'dec-7-appstore', 'dec-8-update', 'recap-2026-12-13', 'reel-updates-open', 'dec-14-kerstsfeer', 'dec-16-appstore', 'dec-17-talen', 'recap-2026-12-20', 'dec-23-cortibo-beta', 'recap-2026-12-27', 'dec-24-vier-spellen', 'dec-25-schuif-willekeurig', 'dec-26-boekenplank-gratis', 'dec-27-glijhockey-willekeurig', 'dec-28-voorlezen-verschillen', 'dec-30-xylofoon', 'reel-kaart-nl', 'reel-aankleden-disco', '03-ouders', '04-denkspellen', 'reel-tekenen-spiegel', '05-muziek', '06-afval', 'dec-15-batch1', 'dec-15-batch2']);
  assert.deepEqual(Q.posts.map((p) => (isReel(p) ? 'reel' : p.images.length)), [5, 1, 1, 8, 9, 'reel', 6, 2, 6, 6, 4, 10, 4, 3, 2, 3, 3, 1, 'reel', 'reel', 1, 1, 'reel', 3, 2, 2, 3]);
  // Instagram takes up to 20 items in a carousel; Bazibo keeps a carousel at 10 at most
  assert.ok(Q.posts.every((p) => isReel(p) || p.images.length <= 10));
  assert.equal(Q.auto_approve_releases, false);
  // approval lives on the host, never in git: every post stays draft in the file
  assert.ok(Q.posts.every((p) => p.status === 'draft'), 'status in git is draft');
  // what git records of a post that went out: its media id and when, both or neither
  for (const p of Q.posts) {
    if (p.ig_media_id === null) assert.equal(p.posted_at, null, `${p.id}: posted_at without ig_media_id`);
    else {
      assert.match(p.ig_media_id, /^\d+$/, p.id);
      assert.ok(!Number.isNaN(Date.parse(p.posted_at)), `${p.id}: ig_media_id without a posted_at`);
    }
  }
  // posts go out in queue order (rejected ones skipped), at most one per Amsterdam day, except a
  // second post Mark allowed on his explicit word (post-now --allow-second-today, docs/how-to/social.md)
  const SECOND_TODAY = {
    // 13 Dec 2026: reel-updates-open by hand at 00:20, then the recap on Mark's word
    'recap-2026-12-13': '2026-12-13',
  };
  const posted = Q.posts.filter((p) => p.ig_media_id !== null).map((p) => ({ id: p.id, day: localParts(new Date(p.posted_at), Q.pacing.timezone).date }));
  const days = posted.map((p) => p.day);
  const allowed = (a, b) => [a, b].some((p) => SECOND_TODAY[p.id] === p.day);
  assert.ok(posted.every((p, i) => i === 0 || p.day > days[i - 1] || (p.day === days[i - 1] && allowed(p, posted[i - 1]))), `posted days in queue order, one a day: ${days.join(', ')}`);
  for (const [id, day] of Object.entries(SECOND_TODAY)) assert.equal(posted.filter((p) => p.day === day).length, 2, `${id}: one second post on ${day}, no more`);
  for (const p of Q.posts) for (const im of p.images || []) {
    const info = jpegInfo(readFileSync(join(IMG_DIR, im.file)));
    assert.deepEqual([info.width, info.height], [1080, 1350], im.file);
  }
});

test('dec-8-update: German first, then the Netherlands, the word puzzles, the rest (Mark, 9 Dec 2026)', () => {
  const p = Q.posts.find((x) => x.id === 'dec-8-update');
  const heads = p.images.map((im) => im.alt.match(/met de kop ([^,.]+)/)[1]);
  assert.deepEqual(heads, ['Nu ook in het Duits', 'Nieuw in Bazibo', 'Kaartpuzzel', 'Woordzoeker', 'Zweedse puzzel', 'Gevoelens', 'Aankleden', 'Disco']);
  assert.deepEqual(p.images.map((im) => im.file), Array.from({ length: 8 }, (_, i) => `dec-8-update/${i + 1}.jpg`));
  // the caption names the updates in the same order as the slides
  const at = (s) => p.caption.indexOf(s);
  const order = ['Nu ook in het Duits:', 'Kaartpuzzel:', 'Woordzoeker en Zweedse puzzel:', 'Gevoelens:', 'Planeten:', 'Aankleden:'].map(at);
  assert.ok(order.every((i, k) => i >= 0 && (k === 0 || i > order[k - 1])), `caption order: ${order}`);
});

test('the updates are written for parents, not as instructions to the child', () => {
  for (const id of ['dec-8-update']) {
    const cap = Q.posts.find((p) => p.id === id).caption;
    assert.match(cap, /je kind/);
    assert.doesNotMatch(cap, /^(Sleep|Tik) /m, id);
  }
});

test('validateQueue catches limits and content rules', () => {
  const q = clone(Q);
  q.posts[0].caption = 'x'.repeat(2201);
  q.posts[1].caption = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' ');
  q.posts.find((p) => p.id === '03-ouders').lint_allow = [];
  q.posts[3].images[0].alt = 'a'.repeat(1001);
  q.posts[4].id = q.posts[5].id;
  q.pacing.time = '7pm';
  q.pacing.min_days_between = 0;
  q.graph.host = 'https://graph.example.com';
  const errs = validateQueue(q).join('\n');
  for (const want of ['2201 characters', '31 hashtags', 'price or buying', '1001 characters', 'id used twice', 'pacing.time', 'at most one post a day', 'host follows the token']) assert.match(errs, new RegExp(want));
});

test('pacing settings (Mark, 2 Dec 2026: "max 1 post (carrousel) per dag"): one a day, every day, from 19:00', () => {
  assert.deepEqual(Q.pacing, { min_days_between: 1, weekdays: [1, 2, 3, 4, 5, 6, 7], time: '19:00', window_minutes: 180, timezone: 'Europe/Amsterdam' });
  assert.deepEqual(Q.graph, { version: 'v27.0' });
});

test('jpegInfo and imageProblems: PNG refused, size and ratio checked', () => {
  const sof = (w, h, marker = 0xc0) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, marker, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 0, 0, 0, 0, 0]);
  assert.deepEqual(jpegInfo(sof(1080, 1350)), { width: 1080, height: 1350, progressive: false });
  assert.equal(jpegInfo(sof(1080, 1350, 0xc2)).progressive, true);
  assert.equal(jpegInfo(Buffer.from('\x89PNG\r\n')), null);
  assert.deepEqual(imageProblems(sof(1080, 1350), 'a'), []);
  assert.match(imageProblems(Buffer.from('\x89PNG\r\n'), 'a')[0], /not a JPEG/);
  assert.match(imageProblems(sof(1080, 1440), 'a').join(), /aspect ratio/);
});

test('pacing: every day from 19:00 for the window, in Amsterdam time across DST', () => {
  const p = Q.pacing;
  assert.equal(slotOpen(at('2026-12-02T18:30:00Z'), p), true); // Wed 19:30 CET
  assert.equal(slotOpen(at('2026-12-02T17:59:00Z'), p), false); // Wed 18:59
  assert.equal(slotOpen(at('2026-12-02T21:00:00Z'), p), false); // Wed 22:00, window over
  assert.equal(slotOpen(at('2026-12-05T18:30:00Z'), p), true); // Saturday 19:30
  assert.equal(slotOpen(at('2026-12-06T17:59:00Z'), p), false); // Sunday 18:59
  assert.equal(slotOpen(at('2026-06-03T17:30:00Z'), p), true); // Wed 19:30 CEST
  assert.deepEqual(localParts(at('2026-12-31T23:30:00Z'), p.timezone), { date: '2027-01-01', minutes: 30, weekday: 5 });
  const q = clone(Q);
  q.pacing.weekdays = [6, 7];
  q.pacing.time = '10:00';
  assert.equal(slotOpen(at('2026-12-05T09:30:00Z'), q.pacing), true);
});

// approve a post through the real path: ask (awaiting-approval), then Mark's yes
const approve = (q, s, id, when = at('2026-12-01T10:00:00Z')) => {
  transition(q, s, id, 'awaiting-approval', { at: when });
  return transition(q, s, id, 'approved', { at: when, by: 'mark', hash: contentHash(q.posts.find((p) => p.id === id)) });
};

test('never post what is not approved; only the first in line; content changes undo the approval', () => {
  const q = clone(F);
  const s = fresh();
  const slot = at('2026-12-02T18:30:00Z');
  assert.match(duePost(q, s, slot).reason, /00-dertig-spellen is next and is draft/);
  transition(q, s, '00-dertig-spellen', 'awaiting-approval');
  assert.equal(duePost(q, s, slot).post, null);
  approve(clone(q), s, '01-welkom'); // a later post approved does not jump the line
  assert.equal(duePost(q, s, slot).post, null);
  transition(q, s, '00-dertig-spellen', 'approved', { by: 'mark', hash: contentHash(q.posts[0]) });
  assert.equal(duePost(q, s, slot).post.id, '00-dertig-spellen');
  assert.equal(duePost(q, s, at('2026-12-02T12:00:00Z')).post, null); // not in the window
  q.posts[0].caption += ' Extra.';
  assert.match(duePost(q, s, slot).reason, /changed after it was approved/);
});

test('a post on hold: no mail, no post, and the posts after it wait; the hold is not part of what Mark approves', () => {
  const q = clone(F);
  const s = fresh();
  const slot = at('2026-12-02T18:30:00Z');
  const before = contentHash(q.posts[0]);
  q.posts[0].hold = 'wacht op iets';
  assert.equal(contentHash(q.posts[0]), before);
  assert.deepEqual(validateQueue(q), []);
  assert.deepEqual(nextToAsk(q, s), { post: null, reason: '00-dertig-spellen is on hold: wacht op iets' });
  approve(q, s, '00-dertig-spellen'); // even approved (an older akkoord), it does not go out
  assert.deepEqual(duePost(q, s, slot), { post: null, reason: '00-dertig-spellen is on hold: wacht op iets' });
  delete q.posts[0].hold;
  assert.equal(duePost(q, s, slot).post.id, '00-dertig-spellen');
  for (const bad of ['', '  ', 3]) assert.match(validateQueue({ ...q, posts: [{ ...q.posts[0], hold: bad }] }).join('\n'), /hold is a non-empty text/);
  // a later post approved does not jump a held one
  q.posts[0].hold = 'wacht op iets';
  const s2 = fresh();
  approve(q, s2, '01-welkom');
  assert.equal(duePost(q, s2, slot).post, null);
  // a held post and the ones after it get no date
  assert.deepEqual(plan(q, s2, slot), []);
  q.posts[1].hold = 'ook';
  delete q.posts[0].hold;
  assert.deepEqual(plan(q, s2, slot).map((p) => p.id), ['00-dertig-spellen']);
  // the @markwesterweel Nines post waited for the €1 wall in Play production; lifted on 7 Dec 2026
  assert.equal(MW.posts.find((p) => p.id === 'nines-intro').hold, undefined);
});

test('the CLI with a post on hold: status says so without a date, ask sends nothing, post-due posts nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-hold-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  // the Nines post as it was until 7 Dec 2026: alone in the queue, on hold for the €1 wall
  const held = unposted(MW);
  held.posts = held.posts.filter((p) => p.id === 'nines-intro');
  Object.assign(held.posts[0], { hold: "wacht op Nines' €1-wall in Play-productie", not_before: null });
  writeFileSync(queue, JSON.stringify(held, null, 2) + '\n');
  const write = process.stdout.write;
  const run = async (...args) => {
    const lines = [];
    process.stdout.write = (s) => { lines.push(String(s)); return true; };
    try {
      const now = at('2026-12-05T18:30:00Z');
      const code = await main([...args, '--queue', queue, '--state', state], { now, clock: () => now, fetchImpl: async () => { throw new Error('no network in this test'); } });
      return { code, text: lines.join('') };
    } finally {
      process.stdout.write = write;
    }
  };
  try {
    const st = await run('status');
    assert.equal(st.code, 0);
    assert.match(st.text, /^nines-intro\s+draft\s+5 img\s+on hold: wacht op Nines' €1-wall/m);
    const js = JSON.parse((await run('status', '--json')).text);
    assert.equal(js[0].earliest, null);
    assert.match(js[0].hold, /€1-wall/);
    const ask = await run('ask');
    assert.equal(ask.code, 0);
    assert.match(ask.text, /^nothing to ask: nines-intro is on hold/);
    assert.match((await run('post-due')).text, /nines-intro is on hold/);
    assert.equal((await run('status', '--json')).text.includes('awaiting-approval'), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('min_days_between after the last post, not_before, and rejected posts are skipped', () => {
  const q = clone(F);
  const s = fresh();
  approve(q, s, '00-dertig-spellen');
  transition(q, s, '00-dertig-spellen', 'posted', { extra: { posted_at: '2026-12-02T18:31:00Z', ig_media_id: '1' } });
  assert.equal(lastPostedDate(q, s), '2026-12-02');
  approve(q, s, '01-welkom');
  assert.match(duePost(q, s, at('2026-12-02T20:00:00Z')).reason, /next one from 2026-12-03/); // same evening: one a day
  assert.equal(duePost(q, s, at('2026-12-03T18:30:00Z')).post.id, '01-welkom'); // Thu, the next day
  transition(q, s, '01-welkom', 'posted', { extra: { posted_at: '2026-12-03T18:30:00Z' } });
  for (const id of ['dec-7-appstore', 'dec-8-update', 'reel-updates-open', 'recap-2026-12-13', 'dec-14-kerstsfeer', 'dec-16-appstore', 'dec-17-talen', 'recap-2026-12-20', 'dec-23-cortibo-beta', 'recap-2026-12-27', 'dec-24-vier-spellen', 'dec-25-schuif-willekeurig', 'dec-26-boekenplank-gratis', 'dec-27-glijhockey-willekeurig', 'dec-28-voorlezen-verschillen', 'dec-30-xylofoon', 'reel-kaart-nl', 'reel-aankleden-disco', '03-ouders']) {
    transition(q, s, id, 'awaiting-approval');
    transition(q, s, id, 'rejected', { note: 'niet' });
  }
  approve(q, s, '04-denkspellen');
  assert.equal(duePost(q, s, at('2026-12-03T19:00:00Z')).post, null); // 20:00 the same day as 01
  assert.equal(duePost(q, s, at('2026-12-05T18:30:00Z')).post.id, '04-denkspellen'); // a Saturday
  q.posts.find((p) => p.id === '04-denkspellen').not_before = '2026-12-20';
  assert.match(duePost(q, s, at('2026-12-10T18:30:00Z')).reason, /waits until 2026-12-20/);
});

test('a media id in git counts as posted, whatever the host state says', () => {
  const q = clone(F);
  q.posts[0].ig_media_id = '17890000000000000';
  q.posts[0].posted_at = '2026-12-02T18:31:00Z';
  assert.equal(view(q, fresh(), q.posts[0]).status, 'posted');
  assert.equal(nextToAsk(q, fresh()).post.id, '01-welkom');
  assert.throws(() => transition(q, fresh(), '00-dertig-spellen', 'draft'), /posted; it cannot become draft/);
});

test('plan: earliest dates follow the pacing (one a day, weekends too) and not_before', () => {
  const dates = plan(F, fresh(), at('2026-12-02T10:00:00Z')).map((p) => p.date);
  // dec-7-appstore waits for its not_before (7 Dec), dec-8-update (the update carousel with the word
  // puzzles, Aankleden and German folded in, Mark 8 Dec) for its own (Thursday 10 Dec); the posts after
  // them follow one a day; Kaartpuzzel's reel waits for 11 Dec, Aankleden's for 14 Dec (Mark, 10 Dec:
  // "ergens volgende week"), and the posts after it wait behind it
  // since 11 Dec: the updates reel (12 Dec) and the Sunday recap (13 Dec, that day only) go first,
  // Kaartpuzzel's reel moved to 14 Dec ("Kaartpuzzel schuift door"), Aankleden's behind it.
  // 12 Dec: the reel could not be published (media_publish 2207085, #364), so the recap (13 Dec, that
  // day only) goes in front of it and the reel follows from 14 Dec
  // Mark, 12 Dec 2026 21:16: "Terugblik maandag": the recap on Monday 14 Dec (and that day only), the rest after it
  // 14 Dec 2026: the Kerstsfeer carousel (not before 15 Dec) behind the updates reel, the reels and the kit one day later each
  // 15 Dec 2026: the batch-1 carousel (Dierenweetjes, Lachspiegel) at the end of the queue, the day after the last kit post;
  // the batch-2 carousel (Bubbels, Kralenketting, Paartjes) the day after it
  // 16 Dec 2026: the App Store carousel (Mark: "doe de insta post. ik zie bazibo in de store") right
  // behind the Kerstsfeer carousel, everything after it one day later
  // 17 Dec 2026: the five-language reel (Mark's mail of 17 Dec) at the end, the day after the batch-2 carousel
  // 18 Dec 2026: the Sunday recap of 20 Dec (that day only) behind the languages carousel, the reels and the kit after it
  // 21 Dec 2026: Cortibo is er (beta) (not before 23 Dec, until 24 Dec) behind the recap, the reels and the kit from the day after
  // 22 Dec 2026: the four new games (live 21 Dec, not before 24 Dec) behind Cortibo, the reels and the kit a day later
  // 22 Dec 2026: Schuifpuzzel and the random word puzzles (live 22 Dec, not before 25 Dec) behind the four games, the reels and the kit a day later
  // 23 Dec 2026: Zo zit dat and the free Boekenplank (live 23 Dec, not before 26 Dec) behind Schuifpuzzel, the reels and the kit a day later
  // 23 Dec 2026: Glijhockey and Willekeurig per age (live 23 Dec, not before 27 Dec) behind the Boekenplank, the reels and the kit a day later
  // 24 Dec 2026: Voorlezen and Zoek de verschillen (live 24 Dec, not before 28 Dec) behind Glijhockey, the reels and the kit a day later
  // 25 Dec 2026: Glijhockey's speeds by age (live 25 Dec, not before 29 Dec) behind Voorlezen, the reels and the kit a day later
  // 25 Dec 2026: the home screen in eleven sections (live 25 Dec, not before 30 Dec) behind Glijhockey, the reels and the kit a day later
  // 26 Dec 2026: the Rusttafel and the Flipperkast (live 26 Dec, not before 31 Dec) behind the sections, the reels and the kit a day later
  // 26 Dec 2026: the Sunday recap of 27 Dec (Mark's mail of 26 Dec: "Insta post mag al een terugblik voor morgen") right behind
  // Cortibo, that day only; it has Glijhockey Snel, the sections and the Rusttafel and Flipperkast, so those three left the queue
  // 30 Dec 2026: the Xylofoon (live 30 Dec) behind Voorlezen, the reels and the kit a day later
  assert.deepEqual(dates, ['2026-12-02', '2026-12-03', '2026-12-07', '2026-12-10', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-20', '2026-12-23', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11']);
  assert.equal(plan(F, fresh(), at('2026-12-02T22:00:00Z'))[0].date, '2026-12-03'); // after the window: tomorrow
});

test('one approval mail at a time; approve only after asking; auto-approve off by default', () => {
  const q = clone(F);
  const s = fresh();
  assert.equal(nextToAsk(q, s).post.id, '00-dertig-spellen');
  transition(q, s, '00-dertig-spellen', 'awaiting-approval');
  assert.match(nextToAsk(q, s).reason, /00-dertig-spellen is still awaiting approval/);
  transition(q, s, '00-dertig-spellen', 'approved', { by: 'mark', hash: contentHash(q.posts[0]) });
  assert.match(nextToAsk(q, s).reason, /approved and not posted yet/);
  assert.throws(() => transition(q, s, '01-welkom', 'approved', { by: 'mark', hash: 'x' }), /ask Mark first/);
  // approved for later in the queue: the draft before it may be asked (10 Dec 2026, the reel swap)
  const later = clone(F);
  const AT = new Date('2026-12-19T12:00:00+01:00'); // the queue as it stood then: the recap of 20 Dec expires after that day
  const ls = fresh();
  for (const id of ['00-dertig-spellen', '01-welkom', 'dec-7-appstore', 'dec-8-update', 'reel-updates-open', 'recap-2026-12-13']) transition(later, ls, id, 'awaiting-approval'), transition(later, ls, id, 'rejected');
  transition(later, ls, 'reel-aankleden-disco', 'awaiting-approval');
  assert.match(nextToAsk(later, ls, AT).reason, /reel-aankleden-disco is still awaiting approval/);
  transition(later, ls, 'reel-aankleden-disco', 'approved', { by: 'mark', hash: 'x' });
  // 14 Dec 2026: the Kerstsfeer carousel goes in front of the reels (they go to Mark by mail)
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-14-kerstsfeer');
  transition(later, ls, 'dec-14-kerstsfeer', 'awaiting-approval'), transition(later, ls, 'dec-14-kerstsfeer', 'rejected');
  // 16 Dec 2026: the App Store carousel right behind it
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-16-appstore');
  transition(later, ls, 'dec-16-appstore', 'awaiting-approval'), transition(later, ls, 'dec-16-appstore', 'rejected');
  // 17 Dec 2026: the languages carousel (instead of the five-language reel) right behind that
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-17-talen');
  transition(later, ls, 'dec-17-talen', 'awaiting-approval'), transition(later, ls, 'dec-17-talen', 'rejected');
  // 18 Dec 2026: the Sunday recap of 20 Dec (Mark's mail of 18 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'recap-2026-12-20');
  transition(later, ls, 'recap-2026-12-20', 'awaiting-approval'), transition(later, ls, 'recap-2026-12-20', 'rejected');
  // 21 Dec 2026: Cortibo is er (beta) (Mark's mail of 21 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-23-cortibo-beta');
  transition(later, ls, 'dec-23-cortibo-beta', 'awaiting-approval'), transition(later, ls, 'dec-23-cortibo-beta', 'rejected');
  // 26 Dec 2026: the Sunday recap of 27 Dec (Mark's mail of 26 Dec, 09:53) right behind that, in front of the four games
  assert.equal(nextToAsk(later, ls, AT).post.id, 'recap-2026-12-27');
  transition(later, ls, 'recap-2026-12-27', 'awaiting-approval'), transition(later, ls, 'recap-2026-12-27', 'rejected');
  // 22 Dec 2026: the four new games (live 21 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-24-vier-spellen');
  transition(later, ls, 'dec-24-vier-spellen', 'awaiting-approval'), transition(later, ls, 'dec-24-vier-spellen', 'rejected');
  // 22 Dec 2026: Schuifpuzzel and the random word puzzles (live 22 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-25-schuif-willekeurig');
  transition(later, ls, 'dec-25-schuif-willekeurig', 'awaiting-approval'), transition(later, ls, 'dec-25-schuif-willekeurig', 'rejected');
  // 23 Dec 2026: Zo zit dat and the free Boekenplank (live 23 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-26-boekenplank-gratis');
  transition(later, ls, 'dec-26-boekenplank-gratis', 'awaiting-approval'), transition(later, ls, 'dec-26-boekenplank-gratis', 'rejected');
  // 23 Dec 2026: Glijhockey and Willekeurig per age (live 23 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-27-glijhockey-willekeurig');
  transition(later, ls, 'dec-27-glijhockey-willekeurig', 'awaiting-approval'), transition(later, ls, 'dec-27-glijhockey-willekeurig', 'rejected');
  // 24 Dec 2026: Voorlezen as an option and Zoek de verschillen (live 24 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-28-voorlezen-verschillen');
  transition(later, ls, 'dec-28-voorlezen-verschillen', 'awaiting-approval'), transition(later, ls, 'dec-28-voorlezen-verschillen', 'rejected');
  // 30 Dec 2026: the Xylofoon (live 30 Dec) right behind that, in front of the reels
  assert.equal(nextToAsk(later, ls, AT).post.id, 'dec-30-xylofoon');
  transition(later, ls, 'dec-30-xylofoon', 'awaiting-approval'), transition(later, ls, 'dec-30-xylofoon', 'rejected');
  // 26 Dec 2026: Glijhockey Snel, the sections and the Rusttafel and Flipperkast left the queue: the recap of 27 Dec has them
  assert.equal(nextToAsk(later, ls, AT).post.id, 'reel-kaart-nl');
  transition(later, ls, 'reel-kaart-nl', 'awaiting-approval');
  assert.match(nextToAsk(later, ls, AT).reason, /reel-kaart-nl is still awaiting approval/);
  transition(later, ls, 'reel-kaart-nl', 'approved', { by: 'mark', hash: 'y' });
  assert.match(nextToAsk(later, ls, AT).reason, /reel-kaart-nl is approved and not posted yet/);
  transition(later, ls, 'reel-kaart-nl', 'posted', { extra: { posted_at: '2026-12-11T18:05:00Z' } });
  assert.match(nextToAsk(later, ls, AT).reason, /reel-aankleden-disco is approved and not posted yet/, 'nothing after it is asked until it is out');
  assert.throws(() => transition(q, s, '01-welkom', 'posted'), /draft; it cannot become posted/);
  const rel = q.posts.find((p) => p.id === 'dec-8-update');
  assert.equal(autoApproves(q, rel), false);
  assert.throws(() => transition(q, s, rel.id, 'approved', { by: 'auto', hash: 'x' }), /ask Mark first/);
  q.auto_approve_releases = true;
  assert.equal(autoApproves(q, rel), true);
  assert.equal(autoApproves(q, q.posts[0]), false); // kit posts always go by Mark
  transition(q, s, rel.id, 'approved', { by: 'auto', hash: 'x' });
});

test('the approval mail: subject, attachments in order, caption and alt texts in code boxes', () => {
  const post = Q.posts.find((p) => p.id === '05-muziek');
  const m = approvalMail(Q, post, { date: '2026-12-17' });
  assert.equal(m.to, 'mark@westerweel.work');
  assert.equal(m.subject, 'Instagram-post ter akkoord: Muziek maken en dansen');
  assert.deepEqual(m.attachments.map((a) => a.name), ['05-muziek-1.jpg', '05-muziek-2.jpg', '05-muziek-3.jpg']);
  assert.ok(m.attachments.every((a) => a.path.startsWith(IMG_DIR) && a.content_type === 'image/jpeg'));
  assert.ok(m.text.includes('```\n' + post.caption + '\n```'));
  for (const im of post.images) assert.ok(m.text.includes('```\n' + im.alt + '\n```'));
  assert.match(m.text, /donderdag 17 december 2026 rond 19:00/);
  assert.match(m.text, /Antwoord akkoord of niet\./);
  // the caption, three alt texts and, since 11 Dec 2026, the X text
  assert.equal((m.html.match(/<pre /g) || []).length, 5);
  assert.doesNotMatch(m.html, /<script/);
});

test('loadToken: a Facebook token in the IG slot is refused, the file must be private, the token never printed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-'));
  try {
    const f = join(dir, 'bazibo.env');
    writeFileSync(f, 'IG_ACCESS_TOKEN=EAAsecret\n', { mode: 0o600 });
    assert.throws(() => loadToken(f), (e) => /Facebook token/.test(e.message) && !e.message.includes('EAAsecret'));
    writeFileSync(f, 'IG_ACCESS_TOKEN=EABsecret\n');
    assert.throws(() => loadToken(f), (e) => /Facebook token/.test(e.message) && !e.message.includes('EABsecret'));
    writeFileSync(f, 'IG_ACCESS_TOKEN="IGsecret"\n');
    chmodSync(f, 0o644);
    assert.throws(() => loadToken(f), /readable by others/);
    chmodSync(f, 0o600);
    assert.equal(loadToken(f), 'IGsecret');
    assert.equal(redact('bad IGsecret here', 'IGsecret'), 'bad <token> here');
    assert.equal(redact('GET /x?access_token=EA%2Bb%2Fc%3D failed', 'EA+b/c='), 'GET /x?access_token=<token> failed'); // URL-encoded too
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('refreshToken: writes the new token into the file, keeps the other lines and the mode', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-'));
  try {
    const f = join(dir, 'bazibo.env');
    writeFileSync(f, '# bazibo\nIG_ACCESS_TOKEN=IGold\nIG_USER_ID=42\n', { mode: 0o600 });
    let asked;
    const fetch = async (url) => { asked = new URL(url); return { ok: true, status: 200, json: async () => ({ access_token: 'IGnew', expires_in: 5184000 }) }; };
    assert.equal(await refreshToken({ host: 'https://graph.instagram.com', file: f, fetch }), 60);
    assert.equal(asked.pathname, '/refresh_access_token');
    assert.deepEqual([asked.searchParams.get('grant_type'), asked.searchParams.get('access_token')], ['ig_refresh_token', 'IGold']);
    assert.equal(readFileSync(f, 'utf8'), '# bazibo\nIG_ACCESS_TOKEN=IGnew\nIG_USER_ID=42\n');
    const bad = async () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'bad IGnew' } }) });
    await assert.rejects(refreshToken({ host: 'https://graph.instagram.com', file: f, fetch: bad }), (e) => !e.message.includes('IGnew'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('loadFbToken: the system-user file takes EAA and EAB tokens with IG_USER_ID, never an IG token', () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-'));
  try {
    const f = join(dir, 'bazibo-fb.env');
    for (const tok of ['EAAsecret', 'EABsecret']) {
      writeFileSync(f, `# system user\nFB_TOKEN=${tok}\nIG_USER_ID=17841466631602586\n`, { mode: 0o600 });
      assert.deepEqual(loadFbToken(f), { kind: 'facebook', token: tok, igUserId: '17841466631602586', file: f, host: 'https://graph.facebook.com' });
    }
    writeFileSync(f, 'FB_TOKEN=IGsecret\nIG_USER_ID=1\n');
    assert.throws(() => loadFbToken(f), (e) => /Instagram Login token/.test(e.message) && !e.message.includes('IGsecret'));
    writeFileSync(f, 'FB_TOKEN=xsecret\nIG_USER_ID=1\n');
    assert.throws(() => loadFbToken(f), (e) => /does not start with EA/.test(e.message) && !e.message.includes('xsecret'));
    writeFileSync(f, 'FB_TOKEN=EABsecret\n');
    assert.throws(() => loadFbToken(f), (e) => /IG_USER_ID/.test(e.message) && !e.message.includes('EABsecret'));
    writeFileSync(f, 'FB_TOKEN=EABsecret\nIG_USER_ID=bazibo_app\n');
    assert.throws(() => loadFbToken(f), /IG_USER_ID=<digits>/);
    writeFileSync(f, 'FB_TOKEN=EABsecret\nIG_USER_ID=1\n');
    chmodSync(f, 0o640);
    assert.throws(() => loadFbToken(f), /readable by others/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('loadCredentials: the system-user file first, else the Instagram Login file; a broken fb file never falls back', () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-'));
  const prev = { fb: process.env.FB_ENV_FILE, ig: process.env.IG_ENV_FILE };
  try {
    const fb = join(dir, 'bazibo-fb.env');
    const ig = join(dir, 'bazibo.env');
    process.env.FB_ENV_FILE = fb;
    process.env.IG_ENV_FILE = ig;
    assert.throws(() => loadCredentials(), /neither .*bazibo-fb.env.* nor .*bazibo.env/);
    writeFileSync(ig, 'IG_ACCESS_TOKEN=IGsecret\n', { mode: 0o600 });
    assert.deepEqual(loadCredentials(), { kind: 'instagram', token: 'IGsecret', igUserId: null, file: ig, host: HOSTS.instagram });
    writeFileSync(fb, 'FB_TOKEN=EABsecret\nIG_USER_ID=42\n', { mode: 0o600 });
    assert.equal(loadCredentials().kind, 'facebook');
    assert.equal(loadCredentials().host, 'https://graph.facebook.com');
    writeFileSync(fb, 'FB_TOKEN=EABsecret\n');
    assert.throws(() => loadCredentials(), /IG_USER_ID/);
    rmSync(fb);
    symlinkSync(join(dir, 'gone.env'), fb); // a dangling symlink is not "absent": no fallback
    assert.throws(() => loadCredentials(), /no token file at .*bazibo-fb\.env/);
  } finally {
    for (const [k, v] of [['FB_ENV_FILE', prev.fb], ['IG_ENV_FILE', prev.ig]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    rmSync(dir, { recursive: true, force: true });
  }
});

// a fake Graph API host: records calls, answers per path
function fakeGraph(answers, { token = 'IGtok', host = 'https://graph.instagram.com' } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
    const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
    calls.push({ method: init.method, host: u.origin, version: u.pathname.split('/')[1], path, params });
    const a = answers(init.method, path, params, calls);
    return { ok: !a.error, status: a.error ? 400 : 200, json: async () => a };
  };
  return { calls, g: graph({ token, host, version: 'v27.0', fetch }) };
}
const noSleep = async () => {};

test('verifyAccount: refuses a token for another account', async () => {
  const { g } = fakeGraph(() => ({ data: [{ user_id: '42', username: 'someone_else' }] }));
  await assert.rejects(verifyAccount(g, 'bazibo_app'), /@someone_else, not @bazibo_app/);
  const ok = fakeGraph(() => ({ user_id: 42, username: 'bazibo_app', id: '7' }));
  assert.deepEqual(await verifyAccount(ok.g, 'bazibo_app'), { user_id: '42', username: 'bazibo_app', renamed: false });
});

test('verifyAccount with a system-user token: GET /<IG_USER_ID>?fields=id,username on graph.facebook.com, no /me', async () => {
  const creds = { kind: 'facebook', igUserId: '17841466631602586' };
  const fb = (body) => fakeGraph(() => body, { token: 'EABtok', host: HOSTS.facebook });
  const ok = fb({ id: '17841466631602586', username: 'bazibo_app' });
  assert.deepEqual(await verifyAccount(ok.g, 'bazibo_app', creds), { user_id: '17841466631602586', username: 'bazibo_app', renamed: false });
  assert.deepEqual(ok.calls.map((c) => [c.method, c.host, c.version, c.path, c.params.fields]), [['GET', 'https://graph.facebook.com', 'v27.0', '17841466631602586', 'id,username']]);
  // the id came back as asked: the account changed its username (Mark's own, 23 Dec 2026), still the same account
  assert.deepEqual(await verifyAccount(fb({ id: '17841466631602586', username: 'westerweelworks' }).g, 'bazibo_app', creds, { others: ['markwesterweel'] }),
    { user_id: '17841466631602586', username: 'westerweelworks', renamed: true });
  // the name of another of our accounts means the id in ACCOUNTS is wrong: refused
  await assert.rejects(verifyAccount(fb({ id: '17841466631602586', username: 'markwesterweel' }).g, 'bazibo_app', creds, { others: ['markwesterweel'] }), /@markwesterweel, not @bazibo_app/);
  // an Instagram Login token (/me) has no id to go by: only its own username
  await assert.rejects(verifyAccount(fakeGraph(() => ({ user_id: 42, username: 'westerweelworks' })).g, 'bazibo_app'), /@westerweelworks, not @bazibo_app/);
  await assert.rejects(verifyAccount(fb({ id: '999', username: 'bazibo_app' }).g, 'bazibo_app', creds), /no username for that id/);
});

test('publish a carousel: items with alt text, the carousel with the caption, wait for FINISHED, then publish', async () => {
  let n = 0;
  let checks = 0;
  const { calls, g } = fakeGraph((m, path, p) => {
    if (m === 'GET' && path === '42/media') return { data: [{ id: '1', caption: 'An older post' }] };
    if (m === 'POST' && path === '42/media') return { id: `c${++n}` };
    if (m === 'GET' && path === 'c4') return { status_code: ++checks < 2 ? 'IN_PROGRESS' : 'FINISHED' };
    if (path === '42/content_publishing_limit') return { data: [{ quota_usage: 1, config: { quota_total: 100 } }] };
    if (path === '42/media_publish') return { id: '1790' };
    if (path === '1790') return { permalink: 'https://www.instagram.com/p/x/' };
    return { error: { message: `unexpected ${m} ${path}` } };
  });
  const seen = [];
  const images = [1, 2, 3].map((i) => ({ url: `https://h/${i}.jpg`, alt: `alt ${i}` }));
  const r = await publish(g, '42', { images, caption: 'Cap' }, { sleep: noSleep, onContainer: (id) => seen.push(id) });
  assert.deepEqual(r, { container_id: 'c4', ig_media_id: '1790', permalink: 'https://www.instagram.com/p/x/', collaborators: [], collab_error: null });
  assert.deepEqual(seen, ['c4']);
  const posts = calls.filter((c) => c.method === 'POST');
  assert.deepEqual(posts.slice(0, 3).map((c) => [c.params.image_url, c.params.alt_text, c.params.is_carousel_item, c.params.caption]),
    images.map((im) => [im.url, im.alt, 'true', undefined]));
  assert.deepEqual([posts[3].params.media_type, posts[3].params.children, posts[3].params.caption], ['CAROUSEL', 'c1,c2,c3', 'Cap']);
  assert.deepEqual(posts[4].params.creation_id, 'c4');
  assert.ok(calls.every((c) => c.params.access_token === 'IGtok'));
});

test('publish: never media_publish an unfinished or already published container', async () => {
  const errOn = (status) => fakeGraph((m, path) => {
    if (m === 'GET' && path === '42/media') return { data: [] };
    if (m === 'POST' && path === '42/media') return { id: 'c1' };
    if (path === 'c1' || path === 'old') return { status_code: status };
    if (path === '42/media_publish') throw new Error('must not publish');
    return {};
  });
  const one = { images: [{ url: 'https://h/1.jpg', alt: 'a' }], caption: 'c' };
  await assert.rejects(publish(errOn('ERROR').g, '42', one, { sleep: noSleep }), /is ERROR/);
  await assert.rejects(publish(errOn('IN_PROGRESS').g, '42', one, { sleep: noSleep, tries: 3 }), /not FINISHED after 3/);
  await assert.rejects(publish(errOn('PUBLISHED').g, '42', one, { sleep: noSleep, containerId: 'old' }), /already PUBLISHED/);
  const twin = fakeGraph((m, path) => (m === 'GET' && path === '42/media' ? { data: [{ id: '99', caption: 'c\n' }] } : { error: { message: 'must not be called' } }));
  await assert.rejects(publish(twin.g, '42', one, { sleep: noSleep }), /already on Instagram as media 99/);
  assert.equal(twin.calls.filter((c) => c.method === 'POST').length, 0);
  // at most one post a day, also when the state file is gone: the account's own timestamps count
  const todays = fakeGraph((m, path) => (m === 'GET' && path === '42/media' ? { data: [{ id: '98', caption: 'other', timestamp: '2026-12-02T18:31:00+0000' }] } : { error: { message: 'must not be called' } }));
  const isToday = (ts) => localParts(new Date(ts), 'Europe/Amsterdam').date === '2026-12-02';
  await assert.rejects(publish(todays.g, '42', one, { sleep: noSleep, isToday }), /already has a post from today \(media 98\)/);
  assert.equal(todays.calls.filter((c) => c.method === 'POST').length, 0);
  assert.equal(todays.calls[0].params.fields, 'id,caption,timestamp');
  // the day is Amsterdam's, across midnight and both DST seasons (Graph gives +0000 timestamps)
  const day = (ts) => localParts(new Date(ts), 'Europe/Amsterdam').date;
  assert.equal(day('2026-12-01T23:30:00+0000'), '2026-12-02'); // 00:30 CET
  assert.equal(day('2026-12-01T22:59:00+0000'), '2026-12-01'); // 23:59 CET
  assert.equal(day('2026-07-01T22:30:00+0000'), '2026-07-02'); // 00:30 CEST
  assert.equal(day('2026-07-01T21:59:00+0000'), '2026-07-01'); // 23:59 CEST
});

test('the CLI: ask, approve, post-due --live publishes once and records it in the state only; errors never show the token', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-cli-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  writeFileSync(queue, FIXTURE);
  const env = join(dir, 'bazibo.env');
  writeFileSync(env, 'IG_ACCESS_TOKEN=IGsecrettoken\n', { mode: 0o600 });
  const prev = process.env.IG_ENV_FILE;
  const prevFb = process.env.FB_ENV_FILE;
  process.env.FB_ENV_FILE = join(dir, 'no-fb.env'); // no system-user file: the Instagram Login route
  const log = [];
  const write = process.stdout.write;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  try {
    const imgs = {};
    for (const p of Q.posts) for (const im of p.images || []) imgs[`${Q.media_base}/${im.file}`] = readFileSync(join(IMG_DIR, im.file));
    let published = 0;
    const fetchImpl = async (url, init = {}) => {
      if (imgs[url]) return { status: 200, ok: true, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => imgs[url] };
      const path = new URL(url).pathname.replace(/^\/v\d+\.\d+\//, '');
      if (path === '42/media' && init.method === 'GET') return { ok: true, status: 200, json: async () => ({ data: [] }) };
      const body = path === 'me' ? { user_id: '42', username: 'bazibo_app' }
        : path === '42/media' ? { id: 'c1' } : path === 'c1' ? { status_code: 'FINISHED' }
          : path === '42/content_publishing_limit' ? { quota_usage: 0, config: { quota_total: 100 } }
            : path === '42/media_publish' ? (published++, { id: '1790' }) : { permalink: 'https://www.instagram.com/p/x/' };
      return { ok: true, status: 200, json: async () => body };
    };
    const run = (args, now) => main([...args, '--state', state, '--queue', queue], { now: at(now), clock: () => at(now), fetchImpl, sleep: noSleep });
    process.env.IG_ENV_FILE = env;

    await run(['ask'], '2026-12-02T10:00:00Z');
    assert.match(log.join(''), /Subject: Instagram-post ter akkoord: 30\+ spelletjes/);
    await assert.rejects(run(['approve', '01-welkom'], '2026-12-02T10:00:00Z'), /draft: only a post awaiting approval/);
    // the akkoord is for what the mail showed: a change after the mail blocks approve
    const changed = JSON.parse(readFileSync(queue, 'utf8'));
    changed.posts[0].caption += ' Extra.';
    writeFileSync(queue, JSON.stringify(changed, null, 2) + '\n');
    await assert.rejects(run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z'), /changed after the approval mail/);
    writeFileSync(queue, FIXTURE);
    await run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    writeFileSync(`${state}.lock`, 'busy');
    await assert.rejects(run(['post-due', '--live'], '2026-12-02T18:30:00Z'), /another post-due --live holds/);
    rmSync(`${state}.lock`);
    await run(['post-due', '--live'], '2026-12-02T12:00:00Z'); // not a posting window
    assert.equal(published, 0);
    assert.match(log.join(''), /nothing to post: not a posting window/);
    await run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    assert.equal(published, 1);
    const st = JSON.parse(readFileSync(state, 'utf8')).posts['00-dertig-spellen'];
    assert.deepEqual([st.status, st.ig_media_id, st.container_id], ['posted', '1790', 'c1']);
    // the queue file (the checkout) is never written by the live run: a changed queue.json blocked
    // the round's git pull (#285, #293); the state has the post, record-posted brings it to git
    assert.equal(readFileSync(queue, 'utf8'), FIXTURE);
    assert.match(log.join(''), /recorded in .*state\.json; the queue file is not changed/);
    await run(['ask', '--dry-run'], '2026-12-02T18:45:00Z');
    assert.match(log.join(''), /Subject: Instagram-post ter akkoord: Welkom/);
    await run(['post-due', '--live'], '2026-12-02T18:40:00Z'); // the next post is a draft: nothing
    assert.equal(published, 1);
    assert.match(log.join(''), /01-welkom is next and is draft/);
    await assert.rejects(run(['post-due', '--live', '--now', '2026-12-02T18:30:00Z'], '2026-12-02T18:30:00Z'), /dry run only/);
    assert.ok(!log.join('').includes('IGsecrettoken'));
  } finally {
    process.stdout.write = write;
    if (prev === undefined) delete process.env.IG_ENV_FILE; else process.env.IG_ENV_FILE = prev;
    if (prevFb === undefined) delete process.env.FB_ENV_FILE; else process.env.FB_ENV_FILE = prevFb;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the CLI with a system-user token: graph.facebook.com, IG_USER_ID, no refresh, one post a day; the token never shown', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-fb-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  writeFileSync(queue, FIXTURE);
  const fbEnv = join(dir, 'bazibo-fb.env');
  writeFileSync(fbEnv, 'FB_TOKEN=EABsecrettoken\nIG_USER_ID=17841466631602586\n', { mode: 0o600 });
  const prev = { fb: process.env.FB_ENV_FILE, ig: process.env.IG_ENV_FILE };
  process.env.FB_ENV_FILE = fbEnv;
  process.env.IG_ENV_FILE = join(dir, 'no-ig.env');
  const log = [];
  const write = process.stdout.write;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  const ID = '17841466631602586';
  try {
    const imgs = {};
    for (const p of Q.posts) for (const im of p.images || []) imgs[`${Q.media_base}/${im.file}`] = readFileSync(join(IMG_DIR, im.file));
    const calls = [];
    let username = 'bazibo_app';
    const media = [];
    const fetchImpl = async (url, init = {}) => {
      if (imgs[url]) return { status: 200, ok: true, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => imgs[url] };
      const u = new URL(url);
      const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
      const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
      calls.push({ method: init.method, origin: u.origin, path, token: params.access_token });
      const body = path === ID ? { id: ID, username }
        : path === `${ID}/media` && init.method === 'GET' ? { data: media }
          : path === `${ID}/media` ? { id: 'c1' } : path === 'c1' ? { status_code: 'FINISHED' }
            : path === `${ID}/content_publishing_limit` ? { data: [{ quota_usage: 0, config: { quota_total: 100, quota_duration: 86400 } }] }
              : path === `${ID}/media_publish` ? (media.push({ id: '1790', caption: 'x', timestamp: '2026-12-05T18:30:05+0000' }), { id: '1790' })
                : path === '1790' ? { permalink: 'https://www.instagram.com/p/x/' } : { error: { message: `unexpected ${path} EABsecrettoken` } };
      return { ok: !body.error, status: body.error ? 400 : 200, json: async () => body };
    };
    const run = (args, now) => main([...args, '--state', state, '--queue', queue], { now: at(now), clock: () => at(now), fetchImpl, sleep: noSleep });

    await run(['verify-token'], '2026-12-02T10:00:00Z');
    assert.match(log.join(''), /token ok: @bazibo_app, IG user id 17841466631602586 \(system-user token on https:\/\/graph\.facebook\.com/);
    assert.deepEqual(calls.map((c) => [c.method, c.origin, c.path]), [['GET', 'https://graph.facebook.com', ID]]);
    assert.ok(calls.every((c) => c.token === 'EABsecrettoken'));
    // the id answered as asked: a new username is the same account, renamed (Mark, 23 Dec 2026)
    username = 'bazibo_renamed';
    await run(['verify-token'], '2026-12-02T10:00:00Z');
    assert.match(log.join(''), /token ok: @bazibo_renamed, .*\(@bazibo_app is now called @bazibo_renamed on Instagram; the same account, id 17841466631602586\)/);
    // the name of another of our accounts: the id in ACCOUNTS is wrong, refused
    username = 'markwesterweel';
    await assert.rejects(run(['verify-token'], '2026-12-02T10:00:00Z'), /@markwesterweel, not @bazibo_app/);
    username = 'bazibo_app';

    calls.length = 0;
    await run(['refresh-token'], '2026-12-02T10:00:00Z');
    assert.match(log.join(''), /nothing to refresh: .* system-user token, which does not expire/);
    assert.equal(calls.length, 0);
    assert.equal(readFileSync(fbEnv, 'utf8'), 'FB_TOKEN=EABsecrettoken\nIG_USER_ID=17841466631602586\n');

    await run(['post-due', '--id', '00-dertig-spellen', '--offline'], '2026-12-02T10:00:00Z');
    assert.match(log.join(''), /token file ok: system-user token in .*bazibo-fb\.env/);
    assert.match(log.join(''), /GET {2}https:\/\/graph\.facebook\.com\/v27\.0\/17841466631602586\?fields=id,username/);
    assert.match(log.join(''), /POST \/17841466631602586\/media_publish/);
    assert.equal(calls.length, 0); // a dry run calls no API

    await run(['ask'], '2026-12-02T10:00:00Z');
    await run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    await run(['post-due', '--live'], '2026-12-05T18:30:00Z'); // a Saturday: weekends count now
    assert.ok(calls.every((c) => c.origin === 'https://graph.facebook.com' && c.path !== 'me'));
    assert.equal(calls.filter((c) => c.path === `${ID}/media_publish`).length, 1);
    assert.equal(JSON.parse(readFileSync(state, 'utf8')).posts['00-dertig-spellen'].ig_media_id, '1790');
    assert.equal(readFileSync(queue, 'utf8'), FIXTURE, 'the live run never writes the queue file');

    // the next one, approved the same evening, waits for tomorrow
    await run(['ask'], '2026-12-05T18:40:00Z');
    await run(['approve', '01-welkom'], '2026-12-05T18:45:00Z');
    await run(['post-due', '--live'], '2026-12-05T19:00:00Z');
    assert.match(log.join(''), /nothing to post: last post on 2026-12-05; the next one from 2026-12-06/);
    assert.equal(calls.filter((c) => c.path === `${ID}/media_publish`).length, 1);
    // and with the state file gone, the account's own post of today still stops a second one
    const st = JSON.parse(readFileSync(state, 'utf8'));
    delete st.posts['00-dertig-spellen'];
    writeFileSync(state, JSON.stringify(st));
    const raw = JSON.parse(readFileSync(queue, 'utf8'));
    Object.assign(raw.posts[0], { ig_media_id: null, posted_at: null, status: 'rejected' });
    writeFileSync(queue, JSON.stringify(raw, null, 2) + '\n');
    assert.equal(await run(['post-due', '--live'], '2026-12-05T19:10:00Z'), 0); // not a failure: nothing to post
    assert.match(log.join(''), /nothing to post: the account already has a post from today \(media 1790\)/);
    assert.equal(calls.filter((c) => c.path === `${ID}/media_publish`).length, 1);
    await assert.rejects(run(['post-due', '--live', '--id', '01-welkom'], '2026-12-05T19:10:00Z'), /dry run only/);
    assert.ok(!log.join('').includes('EABsecrettoken'));
  } finally {
    process.stdout.write = write;
    for (const [k, v] of [['FB_ENV_FILE', prev.fb], ['IG_ENV_FILE', prev.ig]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the token never shows in errors: a fetch failure that echoes the URL, an error body that echoes the token, a broken fb file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-redact-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  writeFileSync(queue, FIXTURE);
  const fbEnv = join(dir, 'bazibo-fb.env');
  writeFileSync(fbEnv, 'FB_TOKEN=EABsecrettoken\nIG_USER_ID=17841466631602586\n', { mode: 0o600 });
  const prev = { fb: process.env.FB_ENV_FILE, ig: process.env.IG_ENV_FILE };
  process.env.FB_ENV_FILE = fbEnv;
  process.env.IG_ENV_FILE = join(dir, 'no-ig.env');
  const log = [];
  const write = process.stdout.write;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  const ID = '17841466631602586';
  const imgs = {};
  for (const p of Q.posts) for (const im of p.images || []) imgs[`${Q.media_base}/${im.file}`] = readFileSync(join(IMG_DIR, im.file));
  const image = (url) => ({ status: 200, ok: true, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => imgs[url] });
  const throwing = async (url, init = {}) => {
    if (imgs[url]) return image(url);
    throw new Error(`fetch failed ${url}${init.body ? ` body ${init.body}` : ''}`);
  };
  const echoing = async (url, init = {}) => {
    if (imgs[url]) return image(url);
    const path = new URL(url).pathname.replace(/^\/v\d+\.\d+\//, '');
    if (path === ID) return { ok: true, status: 200, json: async () => ({ id: ID, username: 'bazibo_app' }) };
    return { ok: false, status: 400, json: async () => ({ error: { type: 'OAuthException', code: 190, message: `Invalid token EABsecrettoken in ${url}` } }) };
  };
  const clean = (e) => !e.message.includes('EABsecrettoken') && /<token>/.test(e.message);
  try {
    const run = (args, now, fetchImpl) => main([...args, '--state', state, '--queue', queue], { now: at(now), clock: () => at(now), fetchImpl, sleep: noSleep });
    await assert.rejects(run(['verify-token'], '2026-12-02T10:00:00Z', throwing), clean);
    await run(['ask'], '2026-12-02T10:00:00Z', echoing);
    await run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z', echoing);
    await assert.rejects(run(['post-due', '--live'], '2026-12-02T18:30:00Z', throwing), clean);
    await assert.rejects(run(['post-due', '--live'], '2026-12-02T18:30:00Z', echoing), clean);
    // a broken fb file: the dry run stops with the reason instead of showing a call plan
    writeFileSync(fbEnv, 'FB_TOKEN=EABsecrettoken\n');
    await assert.rejects(run(['post-due', '--id', '00-dertig-spellen', '--offline'], '2026-12-02T10:00:00Z', echoing),
      (e) => /IG_USER_ID/.test(e.message) && /--live would stop here/.test(e.message) && !e.message.includes('EABsecrettoken'));
    assert.doesNotMatch(log.join(''), /API calls with --live/);
    assert.ok(!log.join('').includes('EABsecrettoken'));
  } finally {
    process.stdout.write = write;
    for (const [k, v] of [['FB_ENV_FILE', prev.fb], ['IG_ENV_FILE', prev.ig]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    rmSync(dir, { recursive: true, force: true });
  }
});

/* ---------- more than one account (Mark, 3 Dec 2026: his own @markwesterweel next to @bazibo_app) ---------- */

const MW = loadQueue(queueFileFor('markwesterweel'));
const MW_IMG = imgDirFor('markwesterweel');

test('accounts: each has its own queue, images, state and image host; an unknown account is refused', () => {
  assert.deepEqual(ACCOUNTS, { bazibo_app: '17841466631602586', markwesterweel: '17841434802381784' });
  assert.equal(queueFileFor('bazibo_app'), QUEUE_FILE);
  assert.equal(imgDirFor('bazibo_app'), IMG_DIR);
  assert.equal(stateFileFor('bazibo_app'), STATE_FILE);
  assert.match(queueFileFor('markwesterweel'), /social\/markwesterweel\/queue\.json$/);
  assert.match(MW_IMG, /social\/markwesterweel\/img$/);
  assert.equal(stateFileFor('markwesterweel'), join(dirname(STATE_FILE), 'markwesterweel', 'state.json'));
  assert.throws(() => queueFileFor('someone_else'), /unknown account someone_else/);
  assert.match(validateQueue({ ...clone(MW), account: 'someone_else' }).join('\n'), /account must be one of bazibo_app, markwesterweel/);
  // Nines is not hosted with bazibo's images: its own branch alias
  assert.notEqual(MW.media_base, Q.media_base);
  assert.equal(MW.media_base, 'https://ig-markwesterweel.bazibo-accept.pages.dev');
});

test('the queue of @markwesterweel: the Nines carousel, JPEG 1080x1350, approval and pacing as for bazibo_app', () => {
  assert.equal(MW.account, 'markwesterweel');
  assert.deepEqual(validateQueue(MW, { imgDir: MW_IMG }), []);
  // 7 Dec: the Bazibo App Store post (Mark 6 Dec: "mag op mijn eigen instagram ook"), 8 Dec Nines, 9 Dec Attago
  // 23 Dec 2026: Cortibo with real screens of cortibo.nl on the account that becomes Westerweel Works (Mark: "Kan daar
  // een Cortibo post? Met screens uit de app, van de site?"), in place of the beta post of 21 Dec that was still asked
  assert.deepEqual(MW.posts.map((p) => p.id), ['dec-7-bazibo-appstore', 'nines-intro', 'dec-9-attago', 'dec-24-cortibo']);
  assert.deepEqual(MW.posts.map((p) => p.not_before), ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-24']);
  const cortibo = MW.posts.find((x) => x.id === 'dec-24-cortibo');
  assert.equal(cortibo.images.length, 7);
  // the unlock said exactly (Mark, 21 Dec 2026: "over de unlock moeten we duidelijk zijn"): what is free, what € 1 opens, Apple's € 0,99
  // Mark, 23 Dec 2026 (21:41): "hier moet dus duidelijk worden dat het 1 euro is, of dat het werkt met een bazibo-code": in the first lines
  assert.match(cortibo.caption.split('\n')[0], /^Cortibo: rustige puzzels voor volwassenen\. Alles openen kost één keer € 1 \(in de App Store € 0,99\), geen abonnement\. Heb je al een Bazibo-code van bazibo\.nl\? Dan opent die code Cortibo ook/);
  assert.match(cortibo.images[0].alt, /Alles open: één keer € 1\. Of gratis met je Bazibo-code/);
  assert.match(cortibo.caption, /Gratis: elk spel zo vaak je wilt op het makkelijkste niveau, en Honeybomb elke dag op elk niveau\./);
  // both apps are in the stores since 22 Dec 2026 (Play 1.1.0, App Store 1.0), without the newest games
  assert.doesNotMatch(cortibo.caption, /binnenkort|\bbeta\b/i);
  assert.match(cortibo.caption, /De apps staan gratis in Google Play en de App Store; de nieuwste spellen komen daar met de volgende update bij\./);
  assert.deepEqual(cortibo.lint_allow, ['price or buying']);
  assert.equal(MW.auto_approve_releases, false); // until Mark says otherwise
  assert.deepEqual(MW.pacing, Q.pacing);
  for (const post of MW.posts) assert.ok(hashtagCount(post.caption) >= 5 && hashtagCount(post.caption) <= 10, post.id);
  // links in a caption are not clickable: the GoFundMe link lives in the bio
  assert.doesNotMatch(MW.posts.find((x) => x.id === 'dec-9-attago').caption, /https?:|gofund\.me/);
  const p = MW.posts.find((x) => x.id === 'nines-intro');
  assert.equal(p.images.length, 5);
  assert.match(p.caption, /worldofnines\.com/);
  // the €1 wall is in Play production since 7 Dec 2026 (0.1.0, versionCode 10): the caption may name it
  assert.match(p.caption, /Juniordorp is gratis, de rest voor €1\./);
  assert.deepEqual(p.lint_allow, ['price or buying']);
  // Mark, 4 Dec 2026: "voor mensen die van terminals houden, of het moeten voor hun werk. Nooit mensen zoals ik"
  for (const text of [p.caption, ...p.images.map((im) => im.alt)]) assert.doesNotMatch(text, /zoals ik|like me/i);
  assert.match(p.caption, /voor mensen die van terminals houden, of ze voor hun werk/);
  assert.equal(p.status, 'draft');
  assert.equal(p.hold, undefined);
  assert.doesNotMatch(p.note, /wacht/i); // the note goes into Mark's mail
  for (const im of MW.posts.flatMap((x) => x.images)) assert.deepEqual(Object.values(jpegInfo(readFileSync(join(MW_IMG, im.file)))).slice(0, 2), [1350, 1080], im.file);
});

test('the approval mail of another account names it in the subject and puts the preface first', () => {
  const mail = approvalMail(MW, MW.posts[0], { date: '2026-12-05', imgDir: MW_IMG });
  assert.equal(mail.subject, 'Instagram-post ter akkoord (@markwesterweel): Bazibo wacht nog op Apple');
  assert.match(mail.text, /^Hoi Mark,\n\nNa deze eerste post plaats ik posts bij een release automatisch, zonder akkoordmail, tenzij je bezwaar maakt\.\n\nDit is de volgende post voor Instagram \(@markwesterweel\)/);
  assert.ok(mail.attachments.every((a) => a.path.startsWith(MW_IMG)));
  // without an explicit imgDir, the queue's account decides where the images are
  assert.deepEqual(approvalMail(MW, MW.posts[0]).attachments, mail.attachments);
  // bazibo_app keeps the subject the daily round looks for
  assert.equal(approvalMail(F, F.posts[0]).subject, 'Instagram-post ter akkoord: 30+ spelletjes');
});

test('the CLI for @markwesterweel: its own id with the shared system-user token, one post a day and the twin check per account', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-mw-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  const mw = unposted(MW);
  mw.posts = mw.posts.filter((p) => p.id === 'nines-intro'); // the Nines carousel on its own, any day
  for (const p of mw.posts) { delete p.hold; p.not_before = null; }
  const fixture = JSON.stringify(mw, null, 2) + '\n';
  writeFileSync(queue, fixture);
  const fbEnv = join(dir, 'bazibo-fb.env');
  // the file names bazibo's id; a markwesterweel queue must publish to Mark's id anyway
  writeFileSync(fbEnv, 'FB_TOKEN=EABsecrettoken\nIG_USER_ID=17841466631602586\n', { mode: 0o600 });
  const prev = { fb: process.env.FB_ENV_FILE, ig: process.env.IG_ENV_FILE };
  process.env.FB_ENV_FILE = fbEnv;
  process.env.IG_ENV_FILE = join(dir, 'no-ig.env');
  const log = [];
  const write = process.stdout.write;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  const MID = '17841434802381784';
  const BID = '17841466631602586';
  try {
    const imgs = {};
    for (const p of MW.posts) for (const im of p.images) imgs[`${MW.media_base}/${im.file}`] = readFileSync(join(MW_IMG, im.file));
    const calls = [];
    const media = { [MID]: [], [BID]: [{ id: '900', caption: 'bazibo post', timestamp: '2026-12-05T18:05:00+0000' }] };
    const names = { [MID]: 'markwesterweel', [BID]: 'bazibo_app' };
    const fetchImpl = async (url, init = {}) => {
      if (imgs[url]) return { status: 200, ok: true, headers: new Map([['content-type', 'image/jpeg']]), arrayBuffer: async () => imgs[url] };
      const u = new URL(url);
      const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
      calls.push({ method: init.method, path });
      const [id, edge] = path.split('/');
      const body = names[id] && !edge ? { id, username: names[id] }
        : edge === 'media' && init.method === 'GET' ? { data: media[id] }
          : edge === 'media' ? { id: `c-${calls.length}` } : path.startsWith('c-') ? { status_code: 'FINISHED' }
            : edge === 'content_publishing_limit' ? { data: [{ quota_usage: 0, config: { quota_total: 100 } }] }
              : edge === 'media_publish' ? (media[id].push({ id: '2001', caption: mw.posts[0].caption, timestamp: '2026-12-05T18:30:05+0000' }), { id: '2001' })
                : path === '2001' ? { permalink: 'https://www.instagram.com/p/y/' } : { error: { message: `unexpected ${path}` } };
      return { ok: !body.error, status: body.error ? 400 : 200, json: async () => body };
    };
    const run = (args, now) => main([...args, '--state', state, '--queue', queue], { now: at(now), clock: () => at(now), fetchImpl, sleep: noSleep });

    await run(['verify-token'], '2026-12-05T10:00:00Z');
    assert.match(log.join(''), /token ok: @markwesterweel, IG user id 17841434802381784/);
    assert.deepEqual(calls.map((c) => c.path), [MID]);
    // --account must match the queue; the bazibo queue never runs as markwesterweel
    await assert.rejects(run(['status', '--account', 'bazibo_app'], '2026-12-05T10:00:00Z'), /queue of markwesterweel, not bazibo_app/);
    await assert.rejects(main(['status', '--account', 'nobody']), /--account is one of/);

    await run(['ask', '--json'], '2026-12-05T10:00:00Z');
    assert.match(log.join(''), /"subject": "Instagram-post ter akkoord \(@markwesterweel\): Nines"/);
    await run(['approve', 'nines-intro'], '2026-12-05T11:00:00Z');
    // bazibo_app posted today: that does not block another account
    calls.length = 0;
    await run(['post-due', '--live'], '2026-12-05T18:30:00Z');
    assert.equal(calls.filter((c) => c.path === `${MID}/media_publish`).length, 1);
    assert.ok(!calls.some((c) => c.path.startsWith(BID)), 'never touches the bazibo account');
    assert.equal(readFileSync(queue, 'utf8'), fixture, 'the live run never writes the queue file');
    assert.equal(Object.values(JSON.parse(readFileSync(state, 'utf8')).posts).find((x) => x.status === 'posted').ig_media_id, '2001');

    // the same caption already on Mark's account (state and git lost): not posted again
    writeFileSync(queue, fixture);
    rmSync(state);
    await run(['ask'], '2026-12-06T10:00:00Z');
    await run(['approve', 'nines-intro'], '2026-12-06T10:00:00Z');
    await assert.rejects(run(['post-due', '--live'], '2026-12-06T18:30:00Z'), /already on Instagram as media 2001/);
    assert.equal(calls.filter((c) => c.path === `${MID}/media_publish`).length, 1);
    assert.ok(!log.join('').includes('EABsecrettoken'));
  } finally {
    process.stdout.write = write;
    for (const [k, v] of [['FB_ENV_FILE', prev.fb], ['IG_ENV_FILE', prev.ig]]) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    rmSync(dir, { recursive: true, force: true });
  }
});
