// Instagram posting (tools/social/queue.mjs, instagram.mjs, insta.mjs; docs/how-to/instagram.md):
// the queue and its images, the approval state machine, pacing, the approval mail, and the Graph
// API calls against a fake fetch. No network, no token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  IMG_DIR, approvalMail, autoApproves, contentHash, duePost, imageProblems, jpegInfo, lastPostedDate,
  loadQueue, localParts, nextToAsk, plan, slotOpen, transition, validateQueue, view,
} from '../tools/social/queue.mjs';
import { graph, loadToken, publish, redact, refreshToken, verifyAccount } from '../tools/social/instagram.mjs';
import { main } from '../tools/social/insta.mjs';

const Q = loadQueue();
const fresh = () => ({ posts: {} });
const clone = (x) => JSON.parse(JSON.stringify(x));
// Wed 2 Dec 2026 in Amsterdam (UTC+1): 19:30 local is 18:30Z
const at = (iso) => new Date(iso);

test('the queue: 8 posts in the kit order, then the two updates; every image JPEG 1080x1350 under 8 MB', () => {
  assert.deepEqual(validateQueue(Q, { imgDir: IMG_DIR }), []);
  assert.deepEqual(Q.posts.map((p) => p.id), ['01-welkom', '02-spellen', '03-ouders', '04-denkspellen', '05-muziek', '06-afval', 'dec-2-update', 'dec-2-limonade']);
  assert.deepEqual(Q.posts.map((p) => p.images.length), [1, 1, 1, 1, 3, 2, 3, 1]);
  assert.equal(Q.auto_approve_releases, false);
  assert.ok(Q.posts.every((p) => p.status === 'draft' && p.ig_media_id === null));
  for (const p of Q.posts) for (const im of p.images) {
    const info = jpegInfo(readFileSync(join(IMG_DIR, im.file)));
    assert.deepEqual([info.width, info.height], [1080, 1350], im.file);
  }
});

test('the updates are written for parents, not as instructions to the child', () => {
  for (const id of ['dec-2-update', 'dec-2-limonade']) {
    const cap = Q.posts.find((p) => p.id === id).caption;
    assert.match(cap, /je kind/);
    assert.doesNotMatch(cap, /^(Sleep|Tik) /m, id);
  }
});

test('validateQueue catches limits and content rules', () => {
  const q = clone(Q);
  q.posts[0].caption = 'x'.repeat(2201);
  q.posts[1].caption = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' ');
  q.posts[2].lint_allow = [];
  q.posts[3].images[0].alt = 'a'.repeat(1001);
  q.posts[4].id = q.posts[5].id;
  q.pacing.time = '7pm';
  const errs = validateQueue(q).join('\n');
  for (const want of ['2201 characters', '31 hashtags', 'price or buying', '1001 characters', 'id used twice', 'pacing.time']) assert.match(errs, new RegExp(want));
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

test('pacing: weekdays from 19:00 for the window, in Amsterdam time across DST', () => {
  const p = Q.pacing;
  assert.equal(slotOpen(at('2026-12-02T18:30:00Z'), p), true); // Wed 19:30 CET
  assert.equal(slotOpen(at('2026-12-02T17:59:00Z'), p), false); // Wed 18:59
  assert.equal(slotOpen(at('2026-12-02T21:00:00Z'), p), false); // Wed 22:00, window over
  assert.equal(slotOpen(at('2026-12-05T18:30:00Z'), p), false); // Saturday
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
  const q = clone(Q);
  const s = fresh();
  const slot = at('2026-12-02T18:30:00Z');
  assert.match(duePost(q, s, slot).reason, /01-welkom is next and is draft/);
  transition(q, s, '01-welkom', 'awaiting-approval');
  assert.equal(duePost(q, s, slot).post, null);
  approve(clone(q), s, '02-spellen'); // a later post approved does not jump the line
  assert.equal(duePost(q, s, slot).post, null);
  transition(q, s, '01-welkom', 'approved', { by: 'mark', hash: contentHash(q.posts[0]) });
  assert.equal(duePost(q, s, slot).post.id, '01-welkom');
  assert.equal(duePost(q, s, at('2026-12-02T12:00:00Z')).post, null); // not in the window
  q.posts[0].caption += ' Extra.';
  assert.match(duePost(q, s, slot).reason, /changed after it was approved/);
});

test('min_days_between after the last post, not_before, and rejected posts are skipped', () => {
  const q = clone(Q);
  const s = fresh();
  approve(q, s, '01-welkom');
  transition(q, s, '01-welkom', 'posted', { extra: { posted_at: '2026-12-02T18:31:00Z', ig_media_id: '1' } });
  assert.equal(lastPostedDate(q, s), '2026-12-02');
  approve(q, s, '02-spellen');
  assert.match(duePost(q, s, at('2026-12-04T18:30:00Z')).reason, /next one from 2026-12-05/); // Fri, 2 days
  assert.equal(duePost(q, s, at('2026-12-07T18:30:00Z')).post.id, '02-spellen'); // Mon
  transition(q, s, '02-spellen', 'posted', { extra: { posted_at: '2026-12-07T18:30:00Z' } });
  transition(q, s, '03-ouders', 'awaiting-approval');
  transition(q, s, '03-ouders', 'rejected', { note: 'niet' });
  approve(q, s, '04-denkspellen');
  assert.equal(duePost(q, s, at('2026-12-10T18:30:00Z')).post.id, '04-denkspellen');
  q.posts[3].not_before = '2026-12-20';
  assert.match(duePost(q, s, at('2026-12-10T18:30:00Z')).reason, /waits until 2026-12-20/);
});

test('a media id in git counts as posted, whatever the host state says', () => {
  const q = clone(Q);
  q.posts[0].ig_media_id = '17890000000000000';
  q.posts[0].posted_at = '2026-12-02T18:31:00Z';
  assert.equal(view(q, fresh(), q.posts[0]).status, 'posted');
  assert.equal(nextToAsk(q, fresh()).post.id, '02-spellen');
  assert.throws(() => transition(q, fresh(), '01-welkom', 'draft'), /posted; it cannot become draft/);
});

test('plan: earliest dates follow the pacing (weekdays, 3 days apart)', () => {
  const dates = plan(Q, fresh(), at('2026-12-02T10:00:00Z')).map((p) => p.date);
  assert.deepEqual(dates, ['2026-12-02', '2026-12-07', '2026-12-10', '2026-12-14', '2026-12-17', '2026-12-21', '2026-12-24', '2026-12-28']);
  assert.equal(plan(Q, fresh(), at('2026-12-02T22:00:00Z'))[0].date, '2026-12-03'); // after the window: tomorrow
});

test('one approval mail at a time; approve only after asking; auto-approve off by default', () => {
  const q = clone(Q);
  const s = fresh();
  assert.equal(nextToAsk(q, s).post.id, '01-welkom');
  transition(q, s, '01-welkom', 'awaiting-approval');
  assert.match(nextToAsk(q, s).reason, /01-welkom is still awaiting approval/);
  transition(q, s, '01-welkom', 'approved', { by: 'mark', hash: contentHash(q.posts[0]) });
  assert.match(nextToAsk(q, s).reason, /approved and not posted yet/);
  assert.throws(() => transition(q, s, '02-spellen', 'approved', { by: 'mark', hash: 'x' }), /ask Mark first/);
  assert.throws(() => transition(q, s, '02-spellen', 'posted'), /draft; it cannot become posted/);
  const rel = q.posts.find((p) => p.id === 'dec-2-limonade');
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
  assert.equal((m.html.match(/<pre /g) || []).length, 4);
  assert.doesNotMatch(m.html, /<script/);
});

test('loadToken: the Facebook token is refused, the file must be private, the token never printed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-'));
  try {
    const f = join(dir, 'bazibo.env');
    writeFileSync(f, 'IG_ACCESS_TOKEN=EAAsecret\n', { mode: 0o600 });
    assert.throws(() => loadToken(f), (e) => /Facebook token/.test(e.message) && !e.message.includes('EAAsecret'));
    writeFileSync(f, 'IG_ACCESS_TOKEN="IGsecret"\n');
    chmodSync(f, 0o644);
    assert.throws(() => loadToken(f), /readable by others/);
    chmodSync(f, 0o600);
    assert.equal(loadToken(f), 'IGsecret');
    assert.equal(redact('bad IGsecret here', 'IGsecret'), 'bad <token> here');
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

// a fake graph.instagram.com: records calls, answers per path
function fakeGraph(answers) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
    const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
    calls.push({ method: init.method, path, params });
    const a = answers(init.method, path, params, calls);
    return { ok: !a.error, status: a.error ? 400 : 200, json: async () => a };
  };
  return { calls, g: graph({ token: 'IGtok', host: 'https://graph.instagram.com', version: 'v27.0', fetch }) };
}
const noSleep = async () => {};

test('verifyAccount: refuses a token for another account', async () => {
  const { g } = fakeGraph(() => ({ data: [{ user_id: '42', username: 'someone_else' }] }));
  await assert.rejects(verifyAccount(g, 'bazibo_app'), /@someone_else, not @bazibo_app/);
  const ok = fakeGraph(() => ({ user_id: 42, username: 'bazibo_app', id: '7' }));
  assert.deepEqual(await verifyAccount(ok.g, 'bazibo_app'), { user_id: '42', username: 'bazibo_app' });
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
  assert.deepEqual(r, { container_id: 'c4', ig_media_id: '1790', permalink: 'https://www.instagram.com/p/x/' });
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
});

test('the CLI: ask, approve, post-due --live publishes once and records it; errors never show the token', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'insta-cli-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  writeFileSync(queue, readFileSync(new URL('../social/queue.json', import.meta.url)));
  const env = join(dir, 'bazibo.env');
  writeFileSync(env, 'IG_ACCESS_TOKEN=IGsecrettoken\n', { mode: 0o600 });
  const prev = process.env.IG_ENV_FILE;
  const log = [];
  const write = process.stdout.write;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  try {
    const imgs = {};
    for (const p of Q.posts) for (const im of p.images) imgs[`${Q.media_base}/${im.file}`] = readFileSync(join(IMG_DIR, im.file));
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
    const run = (args, now) => main([...args, '--state', state, '--queue', queue], { now: at(now), fetchImpl, sleep: noSleep });
    process.env.IG_ENV_FILE = env;

    await run(['ask'], '2026-12-02T10:00:00Z');
    assert.match(log.join(''), /Subject: Instagram-post ter akkoord: Welkom/);
    await assert.rejects(run(['approve', '02-spellen'], '2026-12-02T10:00:00Z'), /draft: only a post awaiting approval/);
    // the akkoord is for what the mail showed: a change after the mail blocks approve
    const changed = JSON.parse(readFileSync(queue, 'utf8'));
    changed.posts[0].caption += ' Extra.';
    writeFileSync(queue, JSON.stringify(changed, null, 2) + '\n');
    await assert.rejects(run(['approve', '01-welkom'], '2026-12-02T11:00:00Z'), /changed after the approval mail/);
    writeFileSync(queue, readFileSync(new URL('../social/queue.json', import.meta.url)));
    await run(['approve', '01-welkom'], '2026-12-02T11:00:00Z');
    writeFileSync(`${state}.lock`, 'busy');
    await assert.rejects(run(['post-due', '--live'], '2026-12-02T18:30:00Z'), /another post-due --live holds/);
    rmSync(`${state}.lock`);
    await run(['post-due', '--live'], '2026-12-02T12:00:00Z'); // not a posting window
    assert.equal(published, 0);
    assert.match(log.join(''), /nothing to post: not a posting window/);
    await run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    assert.equal(published, 1);
    const st = JSON.parse(readFileSync(state, 'utf8')).posts['01-welkom'];
    assert.deepEqual([st.status, st.ig_media_id, st.container_id], ['posted', '1790', 'c1']);
    const inGit = JSON.parse(readFileSync(queue, 'utf8')).posts[0];
    assert.equal(inGit.ig_media_id, '1790');
    assert.ok(inGit.posted_at);
    rmSync(state); // even with the state file gone, the post counts as posted
    await run(['ask', '--dry-run'], '2026-12-02T18:45:00Z');
    assert.match(log.join(''), /Subject: Instagram-post ter akkoord: 30\+ spelletjes/);
    await run(['post-due', '--live'], '2026-12-02T18:40:00Z'); // the next post is a draft: nothing
    assert.equal(published, 1);
    assert.match(log.join(''), /02-spellen is next and is draft/);
    await assert.rejects(run(['post-due', '--live', '--now', '2026-12-02T18:30:00Z'], '2026-12-02T18:30:00Z'), /dry run only/);
    assert.ok(!log.join('').includes('IGsecrettoken'));
  } finally {
    process.stdout.write = write;
    if (prev === undefined) delete process.env.IG_ENV_FILE; else process.env.IG_ENV_FILE = prev;
    rmSync(dir, { recursive: true, force: true });
  }
});
