// Cross-posting (Mark, 11 Dec 2026): every approved Bazibo post also on X at the same moment and as
// a Collab with @markwesterweel (or else a story there), the X catch-up one a day newest first, and
// one approval mail that shows all three. tools/social/crosspost.mjs, x.mjs, instagram.mjs, insta.mjs;
// docs/how-to/social.md. A fake Graph API and a fake X API: no network, no keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ACCOUNTS, IMG_DIR, approvalHash, approvalMail, approvalScope, contentHash, duePost, imgDirFor, loadQueue, queueFileFor, transition, validateQueue, xHash,
} from '../tools/social/queue.mjs';
import { X_MAX, collaboratorsFor, deriveXCaption, xCaptionFor, xLength, xMediaFor, xSkipReason } from '../tools/social/crosspost.mjs';
import { PUBLISH_TRIES, acceptCollab, createContainer, graph, publish, sameCaption } from '../tools/social/instagram.mjs';
import {
  authorizeUrl, exchangeCode, loadXCredentials, oauthHeader, pkce, publishX, redactX, saveTokens, waitForCallback, xClient, xComparable,
} from '../tools/social/x.mjs';
import { createHash } from 'node:crypto';
import { main } from '../tools/social/insta.mjs';

const Q = loadQueue();
const clone = (x) => JSON.parse(JSON.stringify(x));
const F = clone(Q);
for (const p of F.posts) Object.assign(p, { status: 'draft', ig_media_id: null, posted_at: null });
// the logic tests use the first carousel as a post that goes to X; the live queue keeps it off X (below)
delete F.posts.find((p) => p.id === '00-dertig-spellen').x_skip;
const FIXTURE = JSON.stringify(F, null, 2) + '\n';
const at = (iso) => new Date(iso);
const noSleep = async () => {};
const BAZIBO = ACCOUNTS.bazibo_app;
const MARK = ACCOUNTS.markwesterweel;
const MAIL = '1a264a35892f825b';

test('the Bazibo queue cross-posts (Mark, 11 Dec 2026): X with a link to bazibo.nl, Collab with @markwesterweel, story as the fallback', () => {
  assert.deepEqual({ ...Q.crosspost, $comment: undefined }, { $comment: undefined, x: { link: 'bazibo.nl' }, collaborators: ['markwesterweel'], story_fallback: 'markwesterweel' });
  assert.deepEqual(validateQueue(Q, { imgDir: IMG_DIR }), []);
  // Mark's own queue does not cross-post: its approval is the Instagram post only, as before
  const MW = loadQueue(queueFileFor('markwesterweel'));
  assert.equal(MW.crosspost, undefined);
  for (const p of MW.posts) assert.equal(approvalHash(MW, p, imgDirFor('markwesterweel')), contentHash(p, imgDirFor('markwesterweel')));
});

test('00-dertig-spellen stays off X (Mark, 11 Dec 2026: "een beeld met 30 spelletjes is nu al outdated. we zitten boven de 40"); the catch-up takes the other two', async () => {
  const p = Q.posts.find((x) => x.id === '00-dertig-spellen');
  assert.match(xSkipReason(Q, p), /meer dan 40 spelletjes/);
  // Instagram's approval of 3 Dec still matches: the post on Instagram stays as it is
  assert.equal(approvalScope(Q, p, contentHash(p)), 'instagram');
  const c = cli({ queue: JSON.stringify({ ...clone(Q), posts: Q.posts.map((x) => ({ ...clone(x), status: 'draft', ig_media_id: null, posted_at: null })) }, null, 2) + '\n' });
  try {
    const q = loadQueue(c.queueFile);
    writeFileSync(c.stateFile, JSON.stringify(postedState(q)));
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-11T12:00:00Z');
    assert.match(c.log.join(''), /order on X \(one a day, newest first\): dec-8-update, dec-7-appstore\n/);
    await c.run(['x-status'], '2026-12-11T12:30:00Z');
    assert.match(c.log.join(''), /00-dertig-spellen\s+not for X: Verouderd/);
  } finally { c.done(); }
});

test('the X text of every queued post: at most 280, the link, only sentences of the Instagram caption, no hashtags, no Instagram-only lines', () => {
  for (const p of Q.posts) {
    const t = xCaptionFor(Q, p);
    assert.ok(xLength(t) <= X_MAX - 5, `${p.id}: ${xLength(t)}`);
    assert.match(t, /bazibo\.nl/, p.id);
    assert.doesNotMatch(t, /#\p{L}/u, p.id);
    assert.doesNotMatch(t, /instagram|privébericht|\bDM\b|swipe/i, p.id);
    // nothing on X that the caption does not say: each piece is in the caption, apart from a cut-off ellipsis
    for (const piece of t.split('\n\n')) {
      for (const s of piece.replace(/…$/, '').split(/(?<=[.!?])\s+/)) {
        const bare = s.charAt(0).toLowerCase() + s.slice(1);
        assert.ok(p.caption.includes(s) || p.caption.includes(bare), `${p.id}: "${s}" is not in the caption`);
      }
    }
  }
  const dertig = xCaptionFor(Q, Q.posts.find((p) => p.id === '00-dertig-spellen'));
  assert.ok(dertig.startsWith('Ruim dertig spelletjes in één app, voor kinderen van 3 tot 10 jaar.'));
  assert.ok(dertig.endsWith('\n\nSpeel gratis op bazibo.nl.'), 'the swipe part of "Swipe voor …, en speel gratis op bazibo.nl." goes');
});

test('deriveXCaption and xLength: links count 23, emoji 2; a long first paragraph is cut to sentences or words; no link means the bare link at the end', () => {
  assert.equal(xLength('bazibo.nl'), 23);
  assert.equal(xLength('https://www.example.com/a/very/long/path?with=query'), 23);
  assert.equal(xLength('abc é'), 5);
  assert.equal(xLength('😀'), 2);
  const long = `${'Een zin van ongeveer veertig tekens lang. '.repeat(10)}`.trim();
  const t = deriveXCaption(`${long}\n\n#bazibo #kleuters`);
  assert.ok(xLength(t) <= X_MAX);
  assert.ok(t.endsWith('\n\nbazibo.nl'));
  assert.match(t.split('\n\n')[0], /lang\.$/);
  const oneWord = deriveXCaption(`${'woord '.repeat(80)}\n\nSpeel op bazibo.nl.`);
  assert.match(oneWord, /…\n\nSpeel op bazibo\.nl\.$/);
  assert.ok(xLength(oneWord) <= X_MAX);
  // GoFundMe only on Instagram (Mark, 7 Dec 2026): the line never reaches X, and a post with it does not go at all
  assert.doesNotMatch(deriveXCaption('Nieuw spel.\n\nSteun ons via GoFundMe.\n\nSpeel op bazibo.nl.'), /gofundme/i);
  assert.match(xSkipReason(Q, { ...F.posts[0], caption: `${F.posts[0].caption}\n\nSteun ons op GoFundMe.` }), /GoFundMe only on Instagram/);
});

test('validation: x_caption over 280 or without the link, x_media out of range or on a reel, too many collaborators, a story fallback that is no collaborator', () => {
  const q = clone(F);
  const img = q.posts.find((p) => p.id === 'dec-8-update');
  const reel = q.posts.find((p) => p.kind === 'reel');
  const errsFor = (mut) => { const c = clone(q); mut(c); return validateQueue(c).join('\n'); };
  assert.match(errsFor((c) => { c.posts.find((p) => p.id === img.id).x_caption = `${'a'.repeat(270)} bazibo.nl`; }), /X text is 294 characters/);
  assert.match(errsFor((c) => { c.posts.find((p) => p.id === img.id).x_caption = 'Geen link.'; }), /no link to bazibo\.nl/);
  assert.match(errsFor((c) => { c.posts.find((p) => p.id === img.id).x_media = [1, 2, 3, 4, 5]; }), /x_media is 1 to 4 different image numbers from 1 to 8/);
  assert.match(errsFor((c) => { c.posts.find((p) => p.id === img.id).x_media = [9]; }), /x_media/);
  assert.match(errsFor((c) => { c.posts.find((p) => p.id === reel.id).x_media = [1]; }), /x_media is for images/);
  assert.match(errsFor((c) => { c.crosspost.collaborators = ['a', 'b', 'c', 'd']; }), /up to 3/);
  assert.match(errsFor((c) => { c.crosspost.collaborators = ['bazibo_app']; }), /own account/);
  assert.match(errsFor((c) => { c.crosspost.story_fallback = 'someone'; }), /story_fallback must be one of/);
  assert.match(errsFor((c) => { delete c.crosspost; c.posts[0].x_caption = 'x bazibo.nl'; }), /x_caption needs crosspost/);
  assert.deepEqual(xMediaFor(q, { ...img, x_media: [8, 1] }).map((m) => m.index), [8, 1]);
  assert.deepEqual(xMediaFor(q, img).map((m) => m.index), [1, 2, 3, 4]);
  assert.deepEqual(xMediaFor(q, reel).map((m) => m.type), ['video/mp4']);
});

test('the approval hash covers Instagram, the X text, the X media and the Collab; an akkoord from before 11 Dec stays good for Instagram only', () => {
  const q = clone(F);
  const p = q.posts.find((x) => x.id === 'dec-8-update');
  const h = approvalHash(q, p);
  assert.notEqual(h, contentHash(p));
  assert.notEqual(approvalHash(q, { ...p, x_caption: 'Anders. bazibo.nl' }), h, 'another X text');
  assert.notEqual(approvalHash(q, { ...p, x_media: [5, 6, 7, 8] }), h, 'other X images');
  assert.notEqual(approvalHash(q, { ...p, collab_skip: 'niet deze' }), h, 'no Collab');
  assert.notEqual(approvalHash(q, { ...p, x_skip: 'niet op X' }), h, 'not on X');
  assert.notEqual(approvalHash({ ...q, crosspost: { ...q.crosspost, story_fallback: null } }, p), h, 'no story fallback');
  assert.notEqual(approvalHash(q, { ...p, caption: `${p.caption} ` }), h, 'the Instagram caption');
  assert.equal(approvalScope(q, p, h), 'all');
  assert.equal(approvalScope(q, p, contentHash(p)), 'instagram');
  assert.equal(approvalScope(q, p, 'f'.repeat(64)), null);
  assert.notEqual(xHash(q, p), xHash(q, { ...p, x_media: [1, 2, 3, 5] }));
  // duePost: a full akkoord is 'all', an old one 'instagram', a change after either blocks
  const first = q.posts[0];
  const due = (hash, post = first) => {
    const s = { posts: {} };
    transition(q, s, first.id, 'awaiting-approval', {});
    transition(q, s, first.id, 'approved', { by: 'mark', hash });
    const q2 = { ...q, posts: [post, ...q.posts.slice(1)] };
    return duePost(q2, s, at('2026-12-02T18:30:00Z'));
  };
  assert.equal(due(approvalHash(q, first)).scope, 'all');
  assert.equal(due(contentHash(first)).scope, 'instagram');
  assert.equal(due(approvalHash(q, first), { ...first, x_caption: 'Anders. bazibo.nl' }).post, null);
});

test('the approval mail shows three blocks: Instagram, X (the text, which media) and Mark\'s own account (Collab, else a story)', () => {
  const carousel = approvalMail(Q, Q.posts.find((p) => p.id === 'dec-8-update'));
  assert.equal(carousel.subject, 'Instagram-post ter akkoord: Nieuw: Duits, provincies, woorden, gevoelens, planeten en Aankleden', 'the subject the round looks for');
  const t = carousel.text;
  const [i1, i2, i3] = ['== 1. Instagram (@bazibo_app) ==', '== 2. X (het Bazibo-account op X) ==', '== 3. Jouw account (@markwesterweel) =='].map((h) => t.indexOf(h));
  assert.ok(i1 > 0 && i2 > i1 && i3 > i2, 'the three blocks in order');
  assert.ok(t.includes('```\n' + xCaptionFor(Q, Q.posts.find((p) => p.id === 'dec-8-update')) + '\n```'));
  assert.match(t, /Beeld op X: beelden 1, 2, 3, 4 van de 8/);
  assert.match(t, /X neemt maximaal 4 beelden per post, dus de andere 4 gaan niet mee/);
  assert.match(t, /Collab: de post komt ook op het profiel van @markwesterweel/);
  assert.match(t, /Lukt de Collab niet, dan komt er een story op @markwesterweel/);
  assert.match(t, /Eén akkoord is voor alle drie/);
  assert.equal((carousel.html.match(/<h3>/g) || []).length, 3);
  const reel = approvalMail(Q, Q.posts.find((p) => p.id === 'reel-kaart-nl')).text;
  assert.match(reel, /Beeld op X: hetzelfde filmpje/);
  assert.match(reel, /story op @markwesterweel met hetzelfde filmpje/);
  // a post that does not go to X says so; one without a Collab too
  const q = clone(F);
  assert.match(approvalMail(q, { ...q.posts[0], x_skip: 'alleen voor Instagram' }).text, /Deze post gaat niet naar X: alleen voor Instagram/);
  assert.match(approvalMail(q, { ...q.posts[0], collab_skip: 'niet persoonlijk' }).text, /Geen Collab bij deze post: niet persoonlijk/);
  // neither: the mail of an Instagram post, as before
  assert.doesNotMatch(approvalMail(q, { ...q.posts[0], x_skip: 'a', collab_skip: 'b' }).text, /== 2\. X/);
  // Mark's own queue: the mail as before
  const MW = loadQueue(queueFileFor('markwesterweel'));
  assert.doesNotMatch(approvalMail(MW, MW.posts[0], { imgDir: imgDirFor('markwesterweel') }).text, /== 2\. X/);
});

// a fake Graph API: records calls, answers per path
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
  return { calls, g: graph({ token: 'EABtok', host: 'https://graph.facebook.com', version: 'v27.0', fetch }) };
}

test('createContainer and publish: collaborators on the image, carousel or reel container (never on items); a refused Collab is made again without it', async () => {
  const one = fakeGraph(() => ({ id: 'c1' }));
  await createContainer(one.g, '42', { images: [{ url: 'u', alt: 'a' }], caption: 'c', collaborators: ['markwesterweel'] });
  assert.equal(one.calls[0].params.collaborators, '["markwesterweel"]');
  let n = 0;
  const car = fakeGraph(() => ({ id: `c${++n}` }));
  await createContainer(car.g, '42', { images: [{ url: 'u1', alt: 'a' }, { url: 'u2', alt: 'b' }], caption: 'c', collaborators: ['markwesterweel'] });
  assert.deepEqual(car.calls.map((c) => c.params.collaborators), [undefined, undefined, '["markwesterweel"]']);
  const reel = fakeGraph(() => ({ id: 'r1' }));
  await createContainer(reel.g, '42', { reel: { video_url: 'v' }, caption: 'c', collaborators: ['markwesterweel'] });
  assert.equal(reel.calls[0].params.collaborators, '["markwesterweel"]');
  const none = fakeGraph(() => ({ id: 'c1' }));
  await createContainer(none.g, '42', { images: [{ url: 'u', alt: 'a' }], caption: 'c' });
  assert.equal(none.calls[0].params.collaborators, undefined);
  // Instagram refuses the Collab: the same post without it, and the reason for the story fallback
  const seen = [];
  const refused = fakeGraph((m, path, p) => {
    if (m === 'GET' && path === '42/media') return { data: [] };
    if (m === 'POST' && path === '42/media') return p.collaborators ? { error: { message: 'Invalid collaborator', code: 100 } } : { id: 'c9' };
    if (path === 'c9') return { status_code: 'FINISHED' };
    if (path === '42/content_publishing_limit') return { data: [{ quota_usage: 1, config: { quota_total: 100 } }] };
    if (path === '42/media_publish') return { id: '1790' };
    return { permalink: 'https://www.instagram.com/p/x/' };
  });
  const r = await publish(refused.g, '42', { images: [{ url: 'u', alt: 'a' }], caption: 'c', collaborators: ['markwesterweel'] }, { sleep: noSleep, onContainer: (id, info) => seen.push([id, info]) });
  assert.deepEqual(r.collaborators, []);
  assert.match(r.collab_error, /Invalid collaborator/);
  assert.deepEqual(seen[0][1].collaborators, []);
  assert.equal(refused.calls.filter((c) => c.path === '42/media_publish').length, 1);
});

// 12 Dec 2026: media_publish said "HTTP 400 OAuthException -1/2207085: Fatal" to a FINISHED reel
// container with collaborators=["markwesterweel"]; the approved fallback is the post without the Collab
function publishRefusingCollab({ containers = {}, recentAfterFail = [], statusOf = {}, refusal = { message: 'Fatal', type: 'OAuthException', code: -1, error_subcode: 2207085 } } = {}) {
  let n = 0;
  let failed = false;
  return fakeGraph((m, path, p) => {
    if (m === 'GET' && path === '42/media') return { data: failed ? recentAfterFail : [] };
    if (m === 'POST' && path === '42/media') { const id = `c${++n}`; containers[id] = p; return { id }; }
    if (m === 'GET' && /^(c\d+|saved\d*)$/.test(path)) return { status_code: (failed && statusOf[path]) || 'FINISHED' };
    if (path === '42/content_publishing_limit') return { data: [{ quota_usage: 1, config: { quota_total: 100 } }] };
    if (path === '42/media_publish') {
      const c = containers[p.creation_id];
      if (!c || c.collaborators) { failed = true; return { error: refusal }; }
      return { id: '1790' };
    }
    return { permalink: 'https://www.instagram.com/p/x/' };
  });
}
const REEL = { reel: { video_url: 'v', cover_url: 'cv' }, caption: 'c', collaborators: ['markwesterweel'] };

test('publish: media_publish refuses the Collab container (2207085) -> a new container without it, published once, collab_error recorded', async () => {
  const containers = {};
  const f = publishRefusingCollab({ containers });
  const seen = [];
  const r = await publish(f.g, '42', REEL, { sleep: noSleep, onContainer: (id, info) => seen.push([id, info]) });
  assert.equal(r.ig_media_id, '1790');
  assert.equal(r.container_id, 'c2');
  assert.deepEqual(r.collaborators, []);
  assert.match(r.collab_error, /media_publish refused the container with the Collab \(c1\).*2207085/);
  assert.deepEqual(seen.map(([id, i]) => [id, i.collaborators]), [['c1', ['markwesterweel']], ['c2', []]]);
  assert.match(seen[1][1].collab_error, /2207085/);
  assert.equal(containers.c2.collaborators, undefined);
  assert.equal(containers.c2.media_type, 'REELS');
  assert.equal(f.calls.filter((c) => c.path === '42/media_publish').length, PUBLISH_TRIES + 1, 'refused on every try, then one published without the Collab');
  // a twin check first, after each refused try, and before the second container
  assert.equal(f.calls.filter((c) => c.method === 'GET' && c.path === '42/media').length, PUBLISH_TRIES + 1);
});

test('publish: a saved FINISHED container with the Collab (the failed 19:05 run) takes the same fallback on the next run', async () => {
  const containers = { saved1: { collaborators: '["markwesterweel"]' } };
  const f = publishRefusingCollab({ containers });
  const seen = [];
  const r = await publish(f.g, '42', REEL, { sleep: noSleep, containerId: 'saved1', containerCollaborators: ['markwesterweel'], onContainer: (id, info) => seen.push([id, info]) });
  assert.equal(r.ig_media_id, '1790');
  assert.equal(r.container_id, 'c1');
  assert.deepEqual(seen.map(([id, i]) => [id, i.collaborators]), [['c1', []]]);
  assert.match(r.collab_error, /\(saved1\)/);
});

test('publish: no fallback without a Collab on the container, on a transient error, or when the refused post is online after all', async () => {
  // no Collab on the saved container (the fake refuses the unknown saved1): thrown, no new container
  let f = publishRefusingCollab({ containers: {} });
  await assert.rejects(publish(f.g, '42', REEL, { sleep: noSleep, containerId: 'saved1', containerCollaborators: [] }), /2207085/);
  assert.equal(f.calls.filter((c) => c.method === 'POST' && c.path === '42/media').length, 0);
  // a temporary Instagram error (2207001, "server error, try again"): the next run tries the Collab again,
  // with the same container (not recorded as refused)
  f = publishRefusingCollab({ refusal: { message: 'error', code: -1, error_subcode: 2207001 } });
  await assert.rejects(publish(f.g, '42', REEL, { sleep: noSleep }), (e) => /2207001/.test(e.message) && e.container_id === undefined);
  assert.equal(f.calls.filter((c) => c.method === 'POST' && c.path === '42/media').length, 1);
  // the refused container turns out PUBLISHED: never a second post
  f = publishRefusingCollab({ statusOf: { c1: 'PUBLISHED' } });
  await assert.rejects(publish(f.g, '42', REEL, { sleep: noSleep }), /already PUBLISHED/);
  assert.equal(f.calls.filter((c) => c.method === 'POST' && c.path === '42/media').length, 1);
  // the caption showed up on the account after the error: never a second post
  f = publishRefusingCollab({ recentAfterFail: [{ id: '555', caption: 'c', timestamp: '2026-12-12T18:06:00+0000' }] });
  await assert.rejects(publish(f.g, '42', REEL, { sleep: noSleep }), /already on Instagram as media 555/);
  assert.equal(f.calls.filter((c) => c.method === 'POST' && c.path === '42/media').length, 1);
  // the second container is refused too: thrown, not a third try
  let k = 0;
  const all = fakeGraph((m, path) => (path === '42/media_publish' ? { error: { message: 'Fatal', code: -1, error_subcode: 2207085 } }
    : m === 'GET' && path === '42/media' ? { data: [] } : m === 'POST' ? { id: `c${++k}` } : path.endsWith('limit') ? { data: [] } : { status_code: 'FINISHED' }));
  await assert.rejects(publish(all.g, '42', REEL, { sleep: noSleep }), (e) => /2207085/.test(e.message) && e.container_id === 'c2');
  assert.equal(all.calls.filter((c) => c.path === '42/media_publish').length, 2 * PUBLISH_TRIES, 'each container tried PUBLISH_TRIES times, no third container');
  assert.equal(all.calls.filter((c) => c.method === 'POST' && c.path === '42/media').length, 2);
});

test('acceptCollab: pending until the invite is listed, then POST accept=true on the invited account', async () => {
  const waiting = fakeGraph(() => ({ data: [] }));
  assert.deepEqual(await acceptCollab(waiting.g, MARK, '1790'), { status: 'pending', note: 'the invite is not listed yet' });
  assert.equal(waiting.calls.length, 1);
  const listed = fakeGraph((m) => (m === 'GET' ? { data: [{ media_id: '1790', media_owner_username: 'bazibo_app' }] } : { success: true }));
  assert.deepEqual(await acceptCollab(listed.g, MARK, '1790'), { status: 'accepted', note: null });
  assert.deepEqual(listed.calls.map((c) => [c.method, c.path, c.params.media_id, c.params.accept]), [['GET', `${MARK}/collaboration_invites`, undefined, undefined], ['POST', `${MARK}/collaboration_invites`, '1790', 'true']]);
});

const CREDS = { apiKey: 'ckeyAAAA', apiSecret: 'csecretBBBB/+=', token: '99-tokCCCC', tokenSecret: 'tsecretDDDD', username: 'bazibo_nl' };

test('oauthHeader: the HMAC-SHA1 signature of X\'s documented example', () => {
  const h = oauthHeader({
    method: 'POST', url: 'https://api.twitter.com/1.1/statuses/update.json?include_entities=true', params: { status: 'Hello Ladies + Gentlemen, a signed OAuth request!' },
    creds: { apiKey: 'xvz1evFS4wEEPTGEFPHBog', apiSecret: 'kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw', token: '370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb', tokenSecret: 'LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE' },
    nonce: 'kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg', timestamp: 1318622958,
  });
  assert.match(h, /oauth_signature="hCtSmYh%2BiHYCEqBWrE7C7hYmtUk%3D"/);
  assert.ok(!h.includes('kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw') && !h.includes('LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE'), 'the secrets sign, they are not sent');
});

// a fake X API: records calls (path, query, JSON body or form fields), answers per path
function fakeX(answers) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    let body = null;
    if (typeof init.body === 'string') body = JSON.parse(init.body);
    else if (init.body instanceof FormData) {
      body = {};
      for (const [k, v] of init.body.entries()) body[k] = typeof v === 'string' ? v : Buffer.from(await v.arrayBuffer());
    }
    calls.push({ method: init.method, path: u.pathname, query: Object.fromEntries(u.searchParams), body, auth: init.headers?.authorization });
    const a = answers(init.method, u.pathname, body, Object.fromEntries(u.searchParams), calls);
    const status = a.status || (a.errors ? 400 : 200);
    return { ok: status < 300, status, text: async () => JSON.stringify(a.body || a) };
  };
  return { calls, x: xClient({ creds: CREDS, fetch }) };
}
const xMe = (m, path) => (path === '/2/users/me' ? { data: { id: '99', username: 'bazibo_nl' } } : path === '/2/users/99/tweets' ? { data: [] } : null);

test('publishX: images by simple upload, then the post with their ids; the keys signed with OAuth 1.0a and never sent or shown', async () => {
  let n = 0;
  const { calls, x } = fakeX((m, path, body) => xMe(m, path) || (path === '/2/media/upload' ? { data: { id: `m${++n}` } } : path === '/2/tweets' ? { data: { id: '555', text: body.text } } : { errors: [{ message: 'unexpected' }] }));
  const media = [1, 2].map((i) => ({ type: 'image/jpeg', bytes: Buffer.from(`jpeg${i}`) }));
  const r = await publishX(x, { text: 'Hallo. bazibo.nl', media }, { username: 'bazibo_nl', sleep: noSleep });
  assert.deepEqual(r, { tweet_id: '555', url: 'https://x.com/bazibo_nl/status/555', existing: false });
  assert.deepEqual(calls.map((c) => [c.method, c.path]), [['GET', '/2/users/me'], ['GET', '/2/users/99/tweets'], ['POST', '/2/media/upload'], ['POST', '/2/media/upload'], ['POST', '/2/tweets']]);
  assert.equal(calls[2].body.media_category, 'tweet_image');
  assert.equal(calls[2].body.media.toString(), 'jpeg1');
  assert.deepEqual(calls[4].body, { text: 'Hallo. bazibo.nl', media: { media_ids: ['m1', 'm2'] } });
  for (const c of calls) {
    assert.match(c.auth, /^OAuth oauth_consumer_key="ckeyAAAA", .*oauth_signature_method="HMAC-SHA1".*oauth_token="99-tokCCCC"/);
    assert.ok(!c.auth.includes('csecret') && !c.auth.includes('tsecret'));
  }
});

test('publishX: a video in 4 MB chunks (initialize, append with segment_index, finalize, status until succeeded)', async () => {
  let checks = 0;
  const { calls, x } = fakeX((m, path, body, query) => xMe(m, path)
    || (path === '/2/media/upload/initialize' ? { data: { id: 'v1' } }
      : path === '/2/media/upload/v1/append' ? {}
        : path === '/2/media/upload/v1/finalize' ? { data: { id: 'v1', processing_info: { state: 'pending', check_after_secs: 1 } } }
          : path === '/2/media/upload' && query.command === 'STATUS' ? { data: { processing_info: { state: ++checks < 2 ? 'in_progress' : 'succeeded' } } }
            : path === '/2/tweets' ? { data: { id: '556' } } : { errors: [{ message: 'unexpected' }] }));
  const bytes = Buffer.alloc(9 * 1024 * 1024, 7);
  await publishX(x, { text: 'Film. bazibo.nl', media: [{ type: 'video/mp4', bytes }] }, { username: 'bazibo_nl', sleep: noSleep });
  assert.deepEqual(calls.find((c) => c.path.endsWith('/initialize')).body, { media_type: 'video/mp4', total_bytes: bytes.length, media_category: 'tweet_video' });
  const appends = calls.filter((c) => c.path.endsWith('/append'));
  assert.deepEqual(appends.map((c) => [c.body.segment_index, c.body.media.length]), [['0', 4194304], ['1', 4194304], ['2', 1048576]]);
  assert.equal(calls.filter((c) => c.query.command === 'STATUS').length, 2);
  assert.deepEqual(calls.at(-1).body.media, { media_ids: ['v1'] });
  // X could not process it: stop, no post
  const failed = fakeX((m, path) => xMe(m, path) || (path.endsWith('/initialize') ? { data: { id: 'v2' } } : path.endsWith('/finalize') ? { data: { processing_info: { state: 'failed', error: { message: 'bad codec' } } } } : path === '/2/tweets' ? (() => { throw new Error('must not post'); })() : {}));
  await assert.rejects(publishX(failed.x, { text: 't', media: [{ type: 'video/mp4', bytes: Buffer.alloc(10) }] }, { username: 'bazibo_nl', sleep: noSleep }), /could not process the video: bad codec/);
});

test('publishX: refuses keys of another account; the same text on X already is recorded, not posted again; errors never show a key', async () => {
  const other = fakeX(() => ({ data: { id: '1', username: 'someone' } }));
  await assert.rejects(publishX(other.x, { text: 't', media: [] }, { username: 'bazibo_nl', sleep: noSleep }), /keys are for @someone, not @bazibo_nl/);
  const twin = fakeX((m, path) => (path === '/2/users/me' ? { data: { id: '99', username: 'bazibo_nl' } } : path === '/2/users/99/tweets' ? { data: [{ id: '42', text: 'Hallo.\n\nhttps://t.co/abc https://t.co/media' }] } : (() => { throw new Error('must not upload or post'); })()));
  assert.deepEqual(await publishX(twin.x, { text: 'Hallo.\n\nbazibo.nl', media: [{ type: 'image/jpeg', bytes: Buffer.from('x') }] }, { username: 'bazibo_nl', sleep: noSleep }), { tweet_id: '42', url: 'https://x.com/bazibo_nl/status/42', existing: true });
  assert.equal(xComparable('Hallo.\n\nbazibo.nl'), 'Hallo.');
  const leaky = fakeX(() => ({ status: 401, body: { title: `Unauthorized for ${CREDS.token} and ${encodeURIComponent(CREDS.apiSecret)}` } }));
  await assert.rejects(publishX(leaky.x, { text: 't', media: [] }, { username: 'bazibo_nl', sleep: noSleep }), (e) => !e.message.includes('tokCCCC') && !e.message.includes('csecret') && /HTTP 401/.test(e.message));
  assert.equal(redactX(`a ${CREDS.tokenSecret} b`, CREDS), 'a <secret> b');
});

test('loadXCredentials: no file means "waiting for the keys"; the file must be private and complete; values never in a message', () => {
  const dir = mkdtempSync(join(tmpdir(), 'x-keys-'));
  try {
    const f = join(dir, 'x.env');
    assert.throws(() => loadXCredentials(f), (e) => e.code === 'NO_KEYS');
    writeFileSync(f, 'X_API_KEY=k1secret\nX_API_SECRET=s1secret\n', { mode: 0o600 });
    assert.throws(() => loadXCredentials(f), /no X_USERNAME/);
    writeFileSync(f, 'X_USERNAME=bazibo_nl\nX_API_KEY=k1secret\nX_API_SECRET=s1secret\n');
    assert.throws(() => loadXCredentials(f), (e) => /neither X_CLIENT_ID \(OAuth 2\.0\) nor X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET \(OAuth 1\.0a\)/.test(e.message) && !e.message.includes('k1secret'));
    // OAuth 2.0: the client id first; until x-authorize has run, "waiting"
    writeFileSync(f, 'X_USERNAME=bazibo_nl\nX_CLIENT_ID=cid123\nX_REDIRECT_URI=https://h.example/x/callback\n');
    assert.throws(() => loadXCredentials(f), (e) => e.code === 'NO_KEYS' && /not authorized yet/.test(e.message));
    assert.deepEqual([loadXCredentials(f, { authorizing: true }).kind, loadXCredentials(f, { authorizing: true }).tokenFile], ['oauth2', join(dir, 'x-oauth2.json')]);
    saveTokens(join(dir, 'x-oauth2.json'), { access_token: 'AT1', refresh_token: 'RT1', expires_in: 7200 }, 1000);
    assert.equal(statSync(join(dir, 'x-oauth2.json')).mode & 0o777, 0o600);
    assert.deepEqual((({ kind, accessToken, refreshToken, expiresAt }) => ({ kind, accessToken, refreshToken, expiresAt }))(loadXCredentials(f)), { kind: 'oauth2', accessToken: 'AT1', refreshToken: 'RT1', expiresAt: 7201000 });
    writeFileSync(f, 'X_API_KEY=k\nX_API_SECRET=s\nX_ACCESS_TOKEN=t\nX_ACCESS_TOKEN_SECRET=ts\nX_USERNAME=@bazibo_nl\n');
    chmodSync(f, 0o644);
    assert.throws(() => loadXCredentials(f), /readable by others/);
    chmodSync(f, 0o600);
    assert.equal(loadXCredentials(f).username, 'bazibo_nl');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/**
 * The CLI against one fake internet: the image host (the files in git), the Graph API (system-user
 * token, both accounts) and the X API. Returns { run, calls, state(), log, done }.
 */
function cli({ keys = true, refuseCollab = false, refusePublishCollab = false, queue = FIXTURE, invites = true, oauth2 = false, media = [], markHandle = 'markwesterweel' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'crosspost-cli-'));
  const stateFile = join(dir, 'state.json');
  const queueFile = join(dir, 'queue.json');
  writeFileSync(queueFile, queue);
  const fb = join(dir, 'bazibo-fb.env');
  writeFileSync(fb, `FB_TOKEN=EABsecretfbtoken\nIG_USER_ID=${BAZIBO}\n`, { mode: 0o600 });
  const xenv = join(dir, 'x.env');
  if (keys && !oauth2) writeFileSync(xenv, 'X_API_KEY=xkeySECRET1\nX_API_SECRET=xsecretSECRET2\nX_ACCESS_TOKEN=99-xtokSECRET3\nX_ACCESS_TOKEN_SECRET=xtsSECRET4\nX_USERNAME=bazibo_nl\n', { mode: 0o600 });
  if (oauth2) {
    writeFileSync(xenv, 'X_USERNAME=bazibo_nl\nX_CLIENT_ID=cid\nX_REDIRECT_URI=https://h.example/x/callback\n', { mode: 0o600 });
    writeFileSync(join(dir, 'x-oauth2.json'), JSON.stringify({ access_token: 'ATold', refresh_token: 'RTold', expires_at: 0 }), { mode: 0o600 });
  }
  const prev = { FB_ENV_FILE: process.env.FB_ENV_FILE, IG_ENV_FILE: process.env.IG_ENV_FILE, X_ENV_FILE: process.env.X_ENV_FILE };
  Object.assign(process.env, { FB_ENV_FILE: fb, IG_ENV_FILE: join(dir, 'none.env'), X_ENV_FILE: xenv });
  const files = {};
  for (const p of F.posts) for (const f of [...(p.images || []).map((i) => i.file), p.video, p.cover].filter(Boolean)) files[`${F.media_base}/${f}`] = { bytes: readFileSync(join(IMG_DIR, f)), type: f.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg' };
  const calls = [];
  let n = 0;
  let mediaId = 1790;
  const tweets = [];
  const containers = {};
  const graphAnswer = (m, path, p) => {
    if (m === 'GET' && path === BAZIBO) return { id: BAZIBO, username: 'bazibo_app' };
    if (m === 'GET' && path === `${BAZIBO}/media`) return { data: media };
    if (m === 'POST' && (path === `${BAZIBO}/media` || path === `${MARK}/media`)) {
      if (refuseCollab && p.collaborators) return { error: { message: 'Collaborator not allowed', code: 100 } };
      const id = `c${++n}`; containers[id] = p; return { id };
    }
    if (m === 'GET' && /^c\d+$/.test(path)) return { status_code: 'FINISHED' };
    if (path.endsWith('/content_publishing_limit')) return { data: [{ quota_usage: 0, config: { quota_total: 100 } }] };
    if (m === 'POST' && path.endsWith('/media_publish')) {
      if (refusePublishCollab && containers[p.creation_id]?.collaborators) return { error: { message: 'Fatal', type: 'OAuthException', code: -1, error_subcode: 2207085 } };
      return { id: String(mediaId++) };
    }
    if (m === 'GET' && path === MARK) return { id: MARK, username: markHandle };
    if (m === 'GET' && path === `${MARK}/collaboration_invites`) return { data: invites ? [{ media_id: String(mediaId - 1), media_owner_username: 'bazibo_app' }] : [] };
    if (m === 'POST' && path === `${MARK}/collaboration_invites`) return { success: true };
    if (m === 'GET' && /^\d+$/.test(path)) return { permalink: `https://www.instagram.com/p/${path}/` };
    return { error: { message: `unexpected ${m} ${path}` } };
  };
  const fetchImpl = async (url, init = {}) => {
    if (files[url]) return { status: 200, ok: true, headers: new Map([['content-type', files[url].type]]), arrayBuffer: async () => files[url].bytes };
    const u = new URL(url);
    if (u.origin === 'https://rupload.facebook.com') {
      calls.push({ api: 'rupload', method: init.method, path: u.pathname, headers: init.headers, size: init.body.length });
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    }
    if (u.origin === 'https://api.x.com') {
      let body = null;
      if (typeof init.body === 'string') { try { body = JSON.parse(init.body); } catch { body = Object.fromEntries(new URLSearchParams(init.body)); } }
      else if (init.body instanceof FormData) { body = {}; for (const [k, v] of init.body.entries()) body[k] = typeof v === 'string' ? v : `<${v.size} bytes>`; }
      calls.push({ api: 'x', method: init.method, path: u.pathname, body, auth: init.headers?.authorization });
      const a = u.pathname === '/2/oauth2/token' ? { access_token: 'ATnew', refresh_token: 'RTnew', expires_in: 7200 }
        : u.pathname === '/2/users/me' ? { data: { id: '99', username: 'bazibo_nl' } }
        : u.pathname === '/2/users/99/tweets' ? { data: tweets.slice(-10) }
          : u.pathname === '/2/media/upload' && init.method === 'POST' ? { data: { id: `xm${++n}` } }
            : u.pathname === '/2/media/upload/initialize' ? { data: { id: 'xv1' } }
              : u.pathname === '/2/media/upload/xv1/append' ? {}
                : u.pathname === '/2/media/upload/xv1/finalize' ? { data: { id: 'xv1', processing_info: { state: 'pending', check_after_secs: 1 } } }
                  : u.pathname === '/2/media/upload' ? { data: { processing_info: { state: 'succeeded' } } }
            : u.pathname === '/2/tweets' ? (tweets.push({ id: String(800 + tweets.length), text: body.text }), { data: { id: String(799 + tweets.length) } })
              : { errors: [{ message: 'unexpected' }] };
      return { ok: true, status: 200, text: async () => JSON.stringify(a) };
    }
    const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
    const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
    calls.push({ api: 'graph', method: init.method, path, params });
    const a = graphAnswer(init.method, path, params);
    return { ok: !a.error, status: a.error ? 400 : 200, json: async () => a };
  };
  const log = [];
  const write = process.stdout.write;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  const run = (args, now) => main([...args, '--state', stateFile, '--queue', queueFile], { now: at(now), clock: () => at(now), fetchImpl, sleep: noSleep });
  const done = () => {
    process.stdout.write = write;
    for (const [k, v] of Object.entries(prev)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    rmSync(dir, { recursive: true, force: true });
  };
  return { run, calls, log, done, containers, tweets, queueFile, stateFile, state: () => JSON.parse(readFileSync(stateFile, 'utf8')) };
}

test('the CLI: one akkoord, then the round posts on Instagram as a Collab, accepts the invite on @markwesterweel and posts the same on X at once; only the state is written', async () => {
  const c = cli();
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    const mail = c.log.join('');
    assert.match(mail, /== 2\. X \(het Bazibo-account op X\) ==/);
    assert.match(mail, /== 3\. Jouw account \(@markwesterweel\) ==/);
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    // the dry run says what the live run does, without a call to X
    await c.run(['post-due', '--now', '2026-12-02T18:30:00Z'], '2026-12-02T18:00:00Z');
    assert.match(c.log.join(''), /collaborators=\["markwesterweel"\]/);
    assert.match(c.log.join(''), /then X: the same post at once, 4 media/);
    assert.equal(c.calls.filter((x) => x.api === 'x').length, 0);
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    const carousel = Object.values(c.containers).find((p) => p.media_type === 'CAROUSEL');
    assert.equal(carousel.collaborators, '["markwesterweel"]');
    assert.ok(Object.values(c.containers).filter((p) => p.is_carousel_item).every((p) => p.collaborators === undefined));
    const accept = c.calls.find((x) => x.method === 'POST' && x.path === `${MARK}/collaboration_invites`);
    assert.deepEqual([accept.params.media_id, accept.params.accept], ['1790', 'true']);
    const tweet = c.calls.find((x) => x.api === 'x' && x.path === '/2/tweets');
    const post = F.posts[0];
    assert.equal(tweet.body.text, xCaptionFor(F, post));
    assert.equal(tweet.body.media.media_ids.length, 4, 'the first 4 of the 5 images');
    assert.equal(c.calls.filter((x) => x.api === 'x' && x.path === '/2/media/upload').length, 4);
    const s = c.state().posts['00-dertig-spellen'];
    assert.deepEqual([s.status, s.ig_media_id, s.approved_scope, s.collab.markwesterweel.status, s.x.status, s.x.kind, s.x.url], ['posted', '1790', 'all', 'accepted', 'posted', 'approved', 'https://x.com/bazibo_nl/status/800']);
    assert.equal(readFileSync(c.queueFile, 'utf8'), FIXTURE, 'the queue file (the checkout) is never written');
    assert.match(c.log.join(''), /collab: accepted 00-dertig-spellen on @markwesterweel/);
    // the collaborator's username was looked up by its id before the container, and kept in the state
    const lookup = c.calls.findIndex((x) => x.method === 'GET' && x.path === MARK && x.params.fields === 'id,username');
    assert.ok(lookup >= 0 && lookup < c.calls.findIndex((x) => x.method === 'POST' && x.params.media_type === 'CAROUSEL'));
    assert.deepEqual([s.collab_invited, s.collab_handles], [['markwesterweel'], { markwesterweel: 'markwesterweel' }]);
    assert.match(c.log.join(''), /x: posted 00-dertig-spellen: https:\/\/x\.com\/bazibo_nl\/status\/800/);
    // the 21:05 run: nothing again, not on Instagram, not on X, no second accept
    const before = c.calls.length;
    await c.run(['post-due', '--live'], '2026-12-02T20:05:00Z');
    assert.equal(c.calls.slice(before).filter((x) => x.api === 'x' || x.method === 'POST').length, 0);
    for (const secret of ['EABsecretfbtoken', 'SECRET1', 'SECRET2', 'SECRET3', 'SECRET4']) assert.ok(!c.log.join('').includes(secret), secret);
    for (const secret of ['SECRET2', 'SECRET4']) assert.ok(!JSON.stringify(c.calls).includes(secret), `${secret} is never sent`);
  } finally { c.done(); }
});

test('the CLI: nothing goes to X or as a Collab without an akkoord that covered it; an old akkoord posts Instagram only', async () => {
  const c = cli();
  try {
    // an akkoord from before 11 Dec 2026: asked and approved with the Instagram-only hash
    const s = { posts: {} };
    const q = loadQueue(c.queueFile);
    transition(q, s, '00-dertig-spellen', 'awaiting-approval', { at: at('2026-12-10T20:06:00Z'), extra: { asked_hash: contentHash(q.posts[0]) } });
    writeFileSync(c.stateFile, JSON.stringify(s));
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    assert.match(c.log.join(''), /approved for Instagram only/);
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    assert.ok(Object.values(c.containers).every((p) => p.collaborators === undefined), 'no Collab');
    assert.equal(c.calls.filter((x) => x.api === 'x').length, 0, 'no X');
    assert.equal(c.calls.filter((x) => x.path.includes('collaboration_invites')).length, 0);
    assert.equal(c.state().posts['00-dertig-spellen'].approved_scope, 'instagram');
    // a draft or a post asked but not approved never goes anywhere
    await c.run(['post-due', '--live'], '2026-12-03T18:30:00Z');
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.api === 'graph' && x.path.endsWith('/media_publish')).length, 1);
    assert.equal(c.calls.filter((x) => x.api === 'x').length, 0);
  } finally { c.done(); }
});

test('the CLI: a refused Collab means the post without it and a story on @markwesterweel that mentions @bazibo_app', async () => {
  const c = cli({ refuseCollab: true });
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    const s = c.state().posts['00-dertig-spellen'];
    assert.equal(s.status, 'posted');
    assert.match(s.collab_error, /Collaborator not allowed/);
    assert.deepEqual(s.collab_invited, []);
    const story = c.calls.find((x) => x.method === 'POST' && x.path === `${MARK}/media`);
    assert.deepEqual([story.params.media_type, story.params.image_url, story.params.user_tags], ['STORIES', `${F.media_base}/${F.posts[0].images[0].file}`, '[{"username":"bazibo_app"}]']);
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.path === `${MARK}/media_publish`).length, 1);
    assert.equal(s.story.status, 'posted');
    // never a second story
    await c.run(['post-due', '--live'], '2026-12-02T20:05:00Z');
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.path === `${MARK}/media_publish`).length, 1);
  } finally { c.done(); }
});

test('the CLI: media_publish refuses the Collab container (2207085, 12 Dec 2026) -> one post without it, then the story on @markwesterweel', async () => {
  const c = cli({ refusePublishCollab: true });
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    const s = c.state().posts['00-dertig-spellen'];
    assert.equal(s.status, 'posted');
    assert.equal(s.ig_media_id, '1790');
    assert.match(s.collab_error, /2207085/);
    assert.deepEqual(s.collab_invited, []);
    const pub = c.calls.filter((x) => x.method === 'POST' && x.path === `${BAZIBO}/media_publish`);
    assert.equal(pub.length, PUBLISH_TRIES + 1, 'the refused Collab container (tried again), then the one without it');
    assert.equal(c.containers[pub.at(-1).params.creation_id].collaborators, undefined);
    assert.equal(s.story.status, 'posted');
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.path === `${MARK}/media_publish`).length, 1);
    assert.ok(!c.log.join('').includes('EABsecretfbtoken'));
    const before = c.calls.length;
    await c.run(['post-due', '--live'], '2026-12-02T20:05:00Z');
    assert.equal(c.calls.slice(before).filter((x) => x.api === 'graph' && x.method === 'POST' && x.path.endsWith('media_publish')).length, 0, 'never a second post or story');
  } finally { c.done(); }
});

test('the CLI: an invite that is not listed yet stays pending and is tried again by the next run', async () => {
  const c = cli({ invites: false });
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    assert.equal(c.state().posts['00-dertig-spellen'].collab.markwesterweel.status, 'pending');
    assert.match(c.log.join(''), /invite to @markwesterweel pending/);
    await c.run(['post-due', '--live'], '2026-12-02T20:05:00Z');
    assert.equal(c.calls.filter((x) => x.path === `${MARK}/collaboration_invites`).length, 2);
    assert.equal(c.state().posts['00-dertig-spellen'].collab.markwesterweel.tries, 2);
  } finally { c.done(); }
});

/** A state with the three posts of 3, 7 and 10 Dec 2026 on Instagram (approved before 11 Dec), as on the host. */
function postedState(q) {
  const s = { posts: {} };
  for (const [id, t, mid] of [['00-dertig-spellen', '2026-12-03T18:05:58.301Z', '18102859442390858'], ['dec-7-appstore', '2026-12-07T18:06:06.315Z', '17967931890248872'], ['dec-8-update', '2026-12-10T18:07:40.217Z', '18105305495430787']]) {
    const p = q.posts.find((x) => x.id === id);
    transition(q, s, id, 'awaiting-approval', { at: at('2026-12-02T19:05:00Z') });
    transition(q, s, id, 'approved', { by: 'mark', hash: contentHash(p) });
    transition(q, s, id, 'posted', { extra: { ig_media_id: mid, posted_at: t } });
  }
  transition(q, s, '01-welkom', 'awaiting-approval', {});
  transition(q, s, '01-welkom', 'rejected', {});
  return s;
}

test('the X catch-up: Mark\'s mail recorded as the approval; one a day at the round time, newest first; never without the mail; a change after it stops that post', async () => {
  const c = cli();
  try {
    const q = loadQueue(c.queueFile);
    writeFileSync(c.stateFile, JSON.stringify(postedState(q)));
    // without the recorded mail: nothing goes to X
    await c.run(['post-due', '--live'], '2026-12-11T18:30:00Z');
    assert.equal(c.calls.filter((x) => x.api === 'x').length, 0);
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-11T12:00:00Z');
    assert.match(c.log.join(''), /order on X \(one a day, newest first\): dec-8-update, dec-7-appstore, 00-dertig-spellen/);
    assert.equal(c.state().x_catchup.approval.mail, MAIL);
    // before the posting window: nothing
    await c.run(['post-due', '--live'], '2026-12-11T12:30:00Z');
    assert.equal(c.tweets.length, 0);
    const day = async (iso) => { await c.run(['post-due', '--live'], iso); return c.tweets.map((t) => t.text); };
    await day('2026-12-11T18:05:00Z');
    assert.equal(c.tweets.length, 1);
    assert.equal(c.tweets[0].text, xCaptionFor(q, q.posts.find((p) => p.id === 'dec-8-update')));
    await day('2026-12-11T20:05:00Z'); // the 21:05 run: not a second one today
    assert.equal(c.tweets.length, 1);
    assert.match(c.log.join(''), /x: posted dec-8-update/);
    // the content changed after the mail: that post waits (the next is the oldest)
    const changed = clone(q);
    changed.posts.find((p) => p.id === 'dec-7-appstore').caption = changed.posts.find((p) => p.id === 'dec-7-appstore').caption.replace('Nog even wachten op Apple.', 'Nog even geduld.');
    writeFileSync(c.queueFile, JSON.stringify(changed, null, 2) + '\n');
    await day('2026-12-12T18:05:00Z');
    assert.equal(c.tweets.at(-1).text, xCaptionFor(q, q.posts.find((p) => p.id === '00-dertig-spellen')));
    writeFileSync(c.queueFile, FIXTURE);
    await day('2026-12-13T18:05:00Z');
    assert.equal(c.tweets.at(-1).text, xCaptionFor(q, q.posts.find((p) => p.id === 'dec-7-appstore')));
    await day('2026-12-14T18:05:00Z');
    assert.equal(c.tweets.length, 3, 'all three are on X; nothing else waits');
    const st = c.state();
    assert.deepEqual(['dec-8-update', 'dec-7-appstore', '00-dertig-spellen'].map((id) => st.posts[id].x.kind), ['catch-up', 'catch-up', 'catch-up']);
    assert.equal(readFileSync(c.queueFile, 'utf8'), FIXTURE);
    await c.run(['x-status'], '2026-12-14T19:00:00Z');
    assert.match(c.log.join(''), /dec-8-update\s+on X: https:\/\/x\.com\/bazibo_nl\/status\/800/);
  } finally { c.done(); }
});

test('the X catch-up skips a post with GoFundMe; a day with a fresh cross-post has no catch-up; without keys it waits and calls nothing', async () => {
  const q = clone(F);
  q.posts.find((p) => p.id === 'dec-7-appstore').caption += '\n\nSteun ons via GoFundMe.';
  // the updates reel as the post of 12 Dec (as it was planned before the recap moved in front of it)
  const ri = q.posts.findIndex((p) => p.id === 'reel-updates-open');
  q.posts.splice(q.posts.findIndex((p) => p.id === 'recap-2026-12-13'), 0, ...q.posts.splice(ri, 1));
  const c = cli({ queue: JSON.stringify(q, null, 2) + '\n' });
  try {
    writeFileSync(c.stateFile, JSON.stringify(postedState(loadQueue(c.queueFile))));
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-12T12:00:00Z');
    assert.match(c.log.join(''), /order on X \(one a day, newest first\): dec-8-update, 00-dertig-spellen\n/);
    // a fresh post approved with X on 12 Dec (the updates reel): it goes to X at once, and no catch-up that day
    await c.run(['ask'], '2026-12-12T12:00:00Z');
    const asked = Object.entries(c.state().posts).find(([, s]) => s.status === 'awaiting-approval')[0];
    await c.run(['approve', asked], '2026-12-12T12:10:00Z');
    await c.run(['post-due', '--live'], '2026-12-12T18:05:00Z');
    assert.equal(c.tweets.length, 1);
    assert.ok(c.calls.some((x) => x.api === 'x' && x.path === '/2/media/upload/initialize'), 'the reel goes to X as a video');
    assert.equal(c.tweets[0].text, xCaptionFor(q, q.posts.find((p) => p.id === asked)));
    await c.run(['post-due', '--live'], '2026-12-12T20:05:00Z');
    assert.equal(c.tweets.length, 1);
    await c.run(['post-due', '--live'], '2026-12-13T18:05:00Z');
    assert.equal(c.tweets.length, 2);
    assert.equal(c.tweets[1].text, xCaptionFor(q, q.posts.find((p) => p.id === 'dec-8-update')));
  } finally { c.done(); }
  const nokeys = cli({ keys: false });
  try {
    writeFileSync(nokeys.stateFile, JSON.stringify(postedState(loadQueue(nokeys.queueFile))));
    await nokeys.run(['x-catchup-approve', '--mail', MAIL], '2026-12-11T12:00:00Z');
    await nokeys.run(['post-due', '--live'], '2026-12-11T18:05:00Z');
    assert.equal(nokeys.calls.filter((x) => x.api === 'x').length, 0);
    assert.match(nokeys.log.join(''), /x: dec-8-update waits \(catch-up\): no X keys yet/);
    assert.equal(nokeys.state().posts['dec-8-update'].x, undefined, 'no try is counted');
  } finally { nokeys.done(); }
});

test('OAuth 2.0 with PKCE: the authorize address, the code exchanged with its verifier, the tokens saved privately; refresh before expiry and once on a 401', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'x-oauth2-'));
  try {
    const p = pkce();
    assert.equal(p.challenge, createHash('sha256').update(p.verifier).digest('base64url'));
    const url = new URL(authorizeUrl({ clientId: 'cid', redirectUri: 'https://h.example/x/callback', challenge: p.challenge, state: p.state }));
    assert.equal(url.origin + url.pathname, 'https://x.com/i/oauth2/authorize');
    assert.deepEqual(Object.fromEntries(url.searchParams), { response_type: 'code', client_id: 'cid', redirect_uri: 'https://h.example/x/callback', scope: 'tweet.read tweet.write users.read media offline.access', state: p.state, code_challenge: p.challenge, code_challenge_method: 'S256' });
    const tokenFile = join(dir, 'x-oauth2.json');
    const creds = { kind: 'oauth2', clientId: 'cid', clientSecret: null, redirectUri: 'https://h.example/x/callback', tokenFile, username: 'bazibo_nl' };
    const seen = [];
    let n = 0;
    const fetch = async (u, init = {}) => {
      const path = new URL(u).pathname;
      seen.push({ path, auth: init.headers?.authorization, body: typeof init.body === 'string' ? init.body : null });
      if (path === '/2/oauth2/token') { n++; return { ok: true, status: 200, text: async () => JSON.stringify({ access_token: `AT${n}`, refresh_token: `RT${n}`, expires_in: 7200, scope: 'tweet.write' }) }; }
      if (path === '/2/users/me') {
        if (init.headers.authorization === 'Bearer AT2' && !seen.some((x) => x.retried)) { seen.at(-1).retried = true; return { ok: false, status: 401, text: async () => '{"title":"Unauthorized"}' }; }
        return { ok: true, status: 200, text: async () => JSON.stringify({ data: { id: '99', username: 'bazibo_nl' } }) };
      }
      return { ok: false, status: 404, text: async () => '{}' };
    };
    await exchangeCode(creds, { code: 'CODE1', verifier: p.verifier, fetch, now: 0 });
    const ex = new URLSearchParams(seen[0].body);
    assert.deepEqual(Object.fromEntries(ex), { grant_type: 'authorization_code', code: 'CODE1', redirect_uri: 'https://h.example/x/callback', code_verifier: p.verifier, client_id: 'cid' });
    assert.equal(seen[0].auth, undefined, 'a Native App sends no secret');
    assert.equal(statSync(tokenFile).mode & 0o777, 0o600);
    assert.equal(JSON.parse(readFileSync(tokenFile, 'utf8')).refresh_token, 'RT1');
    // two hours later the access token has run out: refreshed first, the new pair saved before use
    const c = { ...creds, accessToken: 'AT1', refreshToken: 'RT1', expiresAt: 7200 * 1000 };
    const x = xClient({ creds: c, fetch, now: () => 7200 * 1000 });
    await x.get('/2/users/me'); // AT2 gets a 401: refreshed once more (AT3) and tried again
    const refreshes = seen.filter((s) => s.path === '/2/oauth2/token').slice(1).map((s) => Object.fromEntries(new URLSearchParams(s.body)));
    assert.deepEqual(refreshes, [{ grant_type: 'refresh_token', refresh_token: 'RT1', client_id: 'cid' }, { grant_type: 'refresh_token', refresh_token: 'RT2', client_id: 'cid' }]);
    assert.equal(seen.at(-1).auth, 'Bearer AT3');
    assert.equal(JSON.parse(readFileSync(tokenFile, 'utf8')).refresh_token, 'RT3', 'the rotated refresh token is kept');
    // a Web App or bot: Basic auth with the client secret, no client_id in the body
    const conf = { ...creds, clientSecret: 'csec' };
    await exchangeCode(conf, { code: 'C2', verifier: 'v', fetch });
    assert.equal(seen.at(-1).auth, `Basic ${Buffer.from('cid:csec').toString('base64')}`);
    assert.equal(new URLSearchParams(seen.at(-1).body).get('client_id'), null);
    // a refused exchange never shows the code, verifier or secret
    const bad = async () => ({ ok: false, status: 400, text: async () => JSON.stringify({ error: 'invalid_request', error_description: 'code CODE9 for verifier VER9 is invalid' }) });
    await assert.rejects(exchangeCode(conf, { code: 'CODE9', verifier: 'VER9', fetch: bad }), (e) => !/CODE9|VER9|csec/.test(e.message) && /HTTP 400/.test(e.message));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('waitForCallback: only X\'s redirect with this state counts; the code goes to the exchange at once and the browser gets a short Dutch page', async () => {
  let port;
  const codes = [];
  const done = waitForCallback({
    listen: '127.0.0.1:0', path: '/x/callback', state: 'ST8', minutes: 1,
    onListening: (p) => { port = p; }, onCode: async (code) => { codes.push(code); return { username: 'bazibo_nl' }; },
  });
  while (!port) await new Promise((r) => setTimeout(r, 10));
  const get = async (q) => { const r = await fetch(`http://127.0.0.1:${port}${q}`); return [r.status, await r.text()]; };
  assert.equal((await get('/other'))[0], 404);
  assert.equal((await get('/x/callback?state=WRONG&code=c1'))[0], 400);
  assert.match((await get('/x/callback?state=ST8&error=access_denied'))[1], /geen toestemming/);
  const [status, body] = await get('/x/callback?state=ST8&code=c2');
  assert.equal(status, 200);
  assert.match(body, /Gelukt: Bazibo mag nu posten op X als @bazibo_nl/);
  assert.deepEqual(await done, { username: 'bazibo_nl' });
  assert.deepEqual(codes, ['c2']);
});

test('the CLI with OAuth 2.0 keys: an expired access token is refreshed, the post goes out with the new one, no token in the output', async () => {
  const c = cli({ oauth2: true });
  try {
    writeFileSync(c.stateFile, JSON.stringify(postedState(loadQueue(c.queueFile))));
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-11T12:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-11T18:05:00Z');
    assert.equal(c.tweets.length, 1);
    const xs = c.calls.filter((x) => x.api === 'x');
    assert.equal(xs[0].path, '/2/oauth2/token');
    assert.ok(xs.slice(1).every((x) => x.auth === 'Bearer ATnew'));
    assert.ok(!c.log.join('').includes('ATold') && !c.log.join('').includes('RTold') && !c.log.join('').includes('RTnew'));
  } finally { c.done(); }
});

test('review fixes: the X text keeps the caption\'s order and stays under 280 with a long link sentence; xLength counts an unknown domain at its full length; the twin check reads X\'s escaped text', () => {
  assert.equal(deriveXCaption('Intro.\n\nSpeel op bazibo.nl.\n\nNieuw elke week.'), 'Intro.\n\nSpeel op bazibo.nl.');
  const longCta = `Intro.\n\n${'Heel lang verhaal en '.repeat(12)}speel op bazibo.nl.`;
  const t = deriveXCaption(longCta);
  assert.ok(xLength(t) <= X_MAX, `${xLength(t)}`);
  assert.ok(t.startsWith('Intro.') && t.endsWith('bazibo.nl'));
  assert.equal(xLength('Kijk op speel.games'), 'Kijk op '.length + 23);
  assert.equal(xLength('Kijk op een-heel-lange-naam.games'), 'Kijk op '.length + 'een-heel-lange-naam.games'.length);
  assert.equal(xComparable('Bol &amp; Punt &lt;3\n\nhttps://t.co/x'), xComparable('Bol & Punt <3\n\nbazibo.nl'));
  assert.equal(xComparable('Kijk op speel.games nu'), 'Kijk op nu');
});

test('review fixes: a transient Graph error never drops the Collab; moving back to draft forgets the Collab outcome', async () => {
  const flaky = fakeGraph((m, path, p) => {
    if (m === 'GET' && path === '42/media') return { data: [] };
    if (m === 'POST' && path === '42/media') return { error: { message: 'Service temporarily unavailable', code: 2 } };
    return {};
  });
  await assert.rejects(publish(flaky.g, '42', { images: [{ url: 'u', alt: 'a' }], caption: 'c', collaborators: ['markwesterweel'] }, { sleep: noSleep }), /temporarily unavailable/);
  assert.equal(flaky.calls.filter((c) => c.method === 'POST').length, 1, 'not made again without the Collab');
  const q = clone(F);
  const s = { posts: {} };
  transition(q, s, q.posts[0].id, 'awaiting-approval', {});
  transition(q, s, q.posts[0].id, 'approved', { hash: 'h', by: 'mark' });
  Object.assign(s.posts[q.posts[0].id], { collab_invited: [], collab_error: 'refused once' });
  transition(q, s, q.posts[0].id, 'draft', {});
  assert.equal(s.posts[q.posts[0].id].collab_error, undefined);
  assert.equal(s.posts[q.posts[0].id].collab_invited, undefined);
});

test('review fixes: a broken token file never quotes itself; approve waits for a live run\'s lock; the catch-up skips a post changed since Instagram; an Instagram-only akkoord is only for mails from before 11 Dec', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'x-broken-'));
  try {
    writeFileSync(join(dir, 'x.env'), 'X_USERNAME=bazibo_nl\nX_CLIENT_ID=cid\n', { mode: 0o600 });
    writeFileSync(join(dir, 'x-oauth2.json'), '{"access_token": SECRETTOKEN', { mode: 0o600 });
    assert.throws(() => loadXCredentials(join(dir, 'x.env')), (e) => /not valid JSON/.test(e.message) && !e.message.includes('SECRET'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const c = cli();
  try {
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    writeFileSync(`${c.stateFile}.lock`, 'busy');
    await assert.rejects(c.run(['approve', '00-dertig-spellen'], '2026-12-12T10:05:00Z'), /busy with .*\.lock: try again/);
    rmSync(`${c.stateFile}.lock`);
    await c.run(['approve', '00-dertig-spellen'], '2026-12-12T10:05:00Z');
    // the catch-up: a post whose caption changed after it went on Instagram is not taken
    const q = loadQueue(c.queueFile);
    writeFileSync(c.stateFile, JSON.stringify(postedState(q)));
    const changed = clone(q);
    changed.posts.find((p) => p.id === 'dec-7-appstore').caption += ' Extra.';
    writeFileSync(c.queueFile, JSON.stringify(changed, null, 2) + '\n');
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-12T12:00:00Z');
    assert.match(c.log.join(''), /skipped dec-7-appstore: its content changed after Instagram/);
    assert.deepEqual(c.state().x_catchup.items.map((i) => i.id).sort(), ['00-dertig-spellen', 'dec-8-update']);
    // a hand-written x_caption added after an Instagram-only akkoord is not under Mark's mail
    const withX = clone(q);
    withX.posts.find((p) => p.id === '00-dertig-spellen').x_caption = 'Iets anders. bazibo.nl';
    writeFileSync(c.queueFile, JSON.stringify(withX, null, 2) + '\n');
    const st2 = postedState(q);
    writeFileSync(c.stateFile, JSON.stringify(st2));
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-12T12:30:00Z');
    assert.match(c.log.join(''), /skipped 00-dertig-spellen: it has an x_caption Mark has not seen/);
    assert.ok(!c.state().x_catchup.items.some((i) => i.id === '00-dertig-spellen'));
    await assert.rejects(c.run(['approve', 'dec-8-update', '--dry-run'], '2026-12-12T12:30:00Z'), /--dry-run is for ask only/);
    writeFileSync(c.queueFile, FIXTURE);
    // asked on 12 Dec with an Instagram-only hash (it was not cross-posted then), then cross-posted: no akkoord
    const s = { posts: {} };
    const qq = loadQueue(c.queueFile);
    transition(qq, s, '00-dertig-spellen', 'awaiting-approval', { at: at('2026-12-12T09:00:00Z'), extra: { asked_hash: contentHash(qq.posts[0]) } });
    writeFileSync(c.stateFile, JSON.stringify(s));
    await assert.rejects(c.run(['approve', '00-dertig-spellen'], '2026-12-12T11:00:00Z'), /changed after the approval mail/);
  } finally { c.done(); }
});

test('a post with expires goes to X on its day only, also after a failed try (the Sunday recap)', async () => {
  const q = clone(F);
  q.posts.find((p) => p.id === 'dec-8-update').expires = '2026-12-10';
  const c = cli({ queue: JSON.stringify(q, null, 2) + '\n' });
  try {
    writeFileSync(c.stateFile, JSON.stringify(postedState(loadQueue(c.queueFile))));
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-10T12:00:00Z');
    assert.match(c.log.join(''), /order on X \(one a day, newest first\): dec-8-update, dec-7-appstore, 00-dertig-spellen/);
    c.log.length = 0;
    await c.run(['x-catchup-approve', '--mail', MAIL], '2026-12-11T12:00:00Z');
    assert.match(c.log.join(''), /order on X \(one a day, newest first\): dec-7-appstore, 00-dertig-spellen\n/);
    await c.run(['post-due', '--live'], '2026-12-11T18:05:00Z');
    assert.ok(c.tweets.every((t) => t.text !== xCaptionFor(q, q.posts.find((p) => p.id === 'dec-8-update'))));
  } finally { c.done(); }
});

test('mark-posted: Mark posted an approved post himself in the app (13 Dec 2026, reel-updates-open): checked on the account, recorded once, never posted again, no story, X as usual', async () => {
  const cap = F.posts[0].caption;
  // what the Instagram app made of the pasted caption: other line breaks, trailing spaces, hashtags without '#'
  const byHand = cap.replace(/\n\n/g, ' \n').replace(/#(\w)/g, '$1');
  assert.notEqual(byHand, cap);
  assert.ok(sameCaption(byHand, cap));
  assert.ok(!sameCaption('', '') && !sameCaption(`${cap} extra`, cap));
  const media = [
    { id: '555', caption: byHand, timestamp: '2026-12-02T18:20:00+0000', permalink: 'https://www.instagram.com/reel/hand/' },
    { id: '556', caption: 'Iets anders.', timestamp: '2026-12-01T18:20:00+0000', permalink: 'https://www.instagram.com/p/other/' },
    { id: '557', caption: byHand, timestamp: null, permalink: 'https://www.instagram.com/p/notime/' },
  ];
  const c = cli({ media });
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    await assert.rejects(c.run(['mark-posted', '00-dertig-spellen', '--media', '555'], '2026-12-02T10:30:00Z'), /awaiting-approval: only an approved post/);
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    // the API refused it earlier (2207085 on the Collab container): a story would follow a posted post
    const st = c.state();
    // and a stale Collab invite from a container that never went online
    Object.assign(st.posts['00-dertig-spellen'], { collab_error: 'media_publish refused the container with the Collab: -1/2207085', publish_refused: 'c9', collab_invited: ['markwesterweel'] });
    writeFileSync(c.stateFile, JSON.stringify(st));
    const hash = st.posts['00-dertig-spellen'].approved_hash;

    await assert.rejects(c.run(['mark-posted', '00-dertig-spellen'], '2026-12-02T19:00:00Z'), /needs --media/);
    await assert.rejects(c.run(['mark-posted', '00-dertig-spellen', '--media', '999'], '2026-12-02T19:00:00Z'), /not among the last 50 posts of @bazibo_app/);
    await assert.rejects(c.run(['mark-posted', '00-dertig-spellen', '--media', '556'], '2026-12-02T19:00:00Z'), /does not have the caption of 00-dertig-spellen/);
    await assert.rejects(c.run(['mark-posted', '00-dertig-spellen', '--media', '557'], '2026-12-02T19:00:00Z'), /no timestamp from Instagram/);
    // a live run holds the lock: mark-posted waits for it and gives up after lockWaitMs
    writeFileSync(`${c.stateFile}.lock`, '1 x\n');
    await assert.rejects(main(['mark-posted', '00-dertig-spellen', '--media', '555', '--state', c.stateFile, '--queue', c.queueFile], { now: at('2026-12-02T19:00:00Z'), fetchImpl: async () => { throw new Error('must not call'); }, sleep: noSleep, lockWaitMs: 0 }), /busy with .*\.lock/);
    rmSync(`${c.stateFile}.lock`);
    // a Graph error never shows the token
    await assert.rejects(main(['mark-posted', '00-dertig-spellen', '--media', '555', '--state', c.stateFile, '--queue', c.queueFile], { now: at('2026-12-02T19:00:00Z'), fetchImpl: async (url) => ({ ok: false, status: 500, json: async () => ({ error: { message: `boom ${new URL(url).searchParams.get('access_token')}` } }) }), sleep: noSleep }),
      (e) => /boom/.test(e.message) && !e.message.includes('EABsecretfbtoken'));
    await assert.rejects(c.run(['mark-posted', '01-welkom', '--media', '555'], '2026-12-02T19:00:00Z'), /01-welkom is draft/);
    await assert.rejects(c.run(['status', '--media', '555'], '2026-12-02T19:00:00Z'), /--media is for mark-posted only/);
    assert.equal(c.state().posts['00-dertig-spellen'].status, 'approved', 'a refused mark-posted changes nothing');

    await c.run(['mark-posted', '00-dertig-spellen', '--media', '555'], '2026-12-02T19:00:00Z');
    const s = c.state().posts['00-dertig-spellen'];
    assert.equal(s.status, 'posted');
    assert.deepEqual(s.history.at(-1), { at: '2026-12-02T19:00:00.000Z', from: 'approved', to: 'posted', by: 'mark (manual, in app)', note: 'posted by Mark in the Instagram app; recorded with mark-posted --media 555' });
    assert.equal(s.approved_hash, hash, 'the approval hash stays');
    assert.equal(s.ig_media_id, '555');
    assert.equal(s.permalink, 'https://www.instagram.com/reel/hand/');
    assert.equal(s.posted_at, '2026-12-02T18:20:00.000Z', "Instagram's time, not the time of the command");
    assert.equal(s.story.status, 'not-needed');
    assert.deepEqual(s.collab_invited, [], 'no stale invite to accept');
    assert.match(c.log.join(''), /recorded as posted by Mark \(in the app\): media 555 .*caption: the same apart from line breaks, spaces and '#'/s);
    // only GETs: nothing is posted to check it
    assert.ok(c.calls.every((x) => x.method === 'GET'));

    await assert.rejects(c.run(['mark-posted', '00-dertig-spellen', '--media', '555'], '2026-12-02T19:01:00Z'), /posted already/);
    // the same media for another post, and a post whose content changed after the akkoord
    await c.run(['ask'], '2026-12-02T19:01:00Z');
    await c.run(['approve', '01-welkom'], '2026-12-02T19:02:00Z');
    await assert.rejects(c.run(['mark-posted', '01-welkom', '--media', '555'], '2026-12-02T19:03:00Z'), /media 555 is 00-dertig-spellen already/);
    const raw = JSON.parse(readFileSync(c.queueFile, 'utf8'));
    const changed = clone(raw);
    changed.posts.find((p) => p.id === '01-welkom').caption += ' Nieuw.';
    writeFileSync(c.queueFile, JSON.stringify(changed, null, 2) + '\n');
    await assert.rejects(c.run(['mark-posted', '01-welkom', '--media', '556'], '2026-12-02T19:03:00Z'), /changed after it was approved/);
    writeFileSync(c.queueFile, JSON.stringify(raw, null, 2) + '\n');
    await assert.rejects(c.run(['post-now', '00-dertig-spellen'], '2026-12-02T19:01:00Z'), /posted already \(https:\/\/www\.instagram\.com\/reel\/hand\/\)/);
    // the round of the same evening: nothing on Instagram, no story, no Collab; X gets it as any approved post
    await c.run(['post-due', '--live'], '2026-12-02T19:30:00Z');
    assert.equal(c.calls.filter((x) => x.api === 'graph' && x.method === 'POST').length, 0, 'no container, no publish, no story, no Collab (01-welkom, approved, waits for tomorrow)');
    assert.match(c.log.join(''), /nothing to post: last post on 2026-12-02; the next one from 2026-12-03/);
    assert.equal(c.state().posts['00-dertig-spellen'].story.status, 'not-needed');
    assert.equal(c.tweets.length, 1);
    assert.equal(c.state().posts['00-dertig-spellen'].x.status, 'posted');
    await c.run(['post-due', '--live'], '2026-12-03T18:30:00Z');
    const pubs = c.calls.filter((x) => x.api === 'graph' && x.method === 'POST' && x.path === `${BAZIBO}/media_publish`);
    assert.equal(pubs.length, 1, 'the next day: the next post, once');
    assert.equal(c.state().posts['01-welkom'].status, 'posted');
    assert.equal(c.state().posts['00-dertig-spellen'].ig_media_id, '555', 'the hand-posted one is never posted again');
    assert.ok(!c.log.join('').includes('EABsecretfbtoken'));
  } finally { c.done(); }
});

test('the twin check sees a caption Mark pasted in the app (other line breaks, spaces, no #): no second post', async () => {
  const cap = 'Hallo.\n\nNieuw in Bazibo.\n\n#bazibo #kleuters';
  const calls = [];
  const g = graph({ token: 'EABx', host: 'https://graph.facebook.com', version: 'v27.0', fetch: async (url, init = {}) => {
    const path = new URL(url).pathname.replace(/^\/v\d+\.\d+\//, '');
    calls.push([init.method, path]);
    const a = path === '42/media' && init.method === 'GET' ? { data: [{ id: '77', caption: 'Hallo. \nNieuw in Bazibo. \n\n#bazibo kleuters ' }] } : { error: { message: 'must not be called' } };
    return { ok: !a.error, status: a.error ? 400 : 200, json: async () => a };
  } });
  await assert.rejects(publish(g, '42', { images: [{ url: 'https://h/a.jpg', alt: 'a' }], caption: cap }, { sleep: noSleep }), /already on Instagram as media 77/);
  assert.deepEqual(calls, [['GET', '42/media']]);
});

test('Mark renames his account ("Westerweel Works", 23 Dec 2026): the Collab invites his username of that moment, looked up by id; the invite is accepted by id', async () => {
  const c = cli({ markHandle: 'westerweelworks' });
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    const carousel = Object.values(c.containers).find((p) => p.media_type === 'CAROUSEL');
    assert.equal(carousel.collaborators, '["westerweelworks"]');
    assert.match(c.log.join(''), /collab: @markwesterweel is called @westerweelworks now: the invite goes to @westerweelworks/);
    const accept = c.calls.find((x) => x.method === 'POST' && x.path === `${MARK}/collaboration_invites`);
    assert.equal(accept.params.media_id, '1790');
    const s = c.state().posts['00-dertig-spellen'];
    assert.deepEqual([s.collab_invited, s.collab_handles, s.collab.markwesterweel.status], [['markwesterweel'], { markwesterweel: 'westerweelworks' }, 'accepted']);
  } finally { c.done(); }
});

test('the lookup of the collaborator fails: the name in the queue is invited, and the post still goes out', async () => {
  const c = cli({ markHandle: '' });
  try {
    await c.run(['ask'], '2026-12-02T10:00:00Z');
    await c.run(['approve', '00-dertig-spellen'], '2026-12-02T11:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-02T18:30:00Z');
    assert.equal(Object.values(c.containers).find((p) => p.media_type === 'CAROUSEL').collaborators, '["markwesterweel"]');
    assert.match(c.log.join(''), /collab: could not look up @markwesterweel by its id/);
    assert.equal(c.state().posts['00-dertig-spellen'].status, 'posted');
  } finally { c.done(); }
});

// Mark, 23 Dec 2026: "De instapost had een collab moeten zijn met mijn eigen profiel. Van Bazibo eigenlijk altijd."
// collab_skip stays possible, but only on his explicit word: then name the post here with his words.
const COLLAB_SKIP_ON_MARKS_WORD = {};
test('every @bazibo_app post still to go is a Collab with Mark\'s own account (Mark, 23 Dec 2026: "Van Bazibo eigenlijk altijd")', () => {
  const q = JSON.parse(readFileSync(new URL('../social/queue.json', import.meta.url), 'utf8'));
  assert.ok(q.crosspost.collaborators.includes('markwesterweel'));
  const posted = (p) => p.ig_media_id || p.id === 'dec-23-cortibo-beta'; // posted 23 Dec 2026 (media DhTO3a9jF-s), before this rule
  for (const p of q.posts.filter((x) => !posted(x))) {
    if (Object.hasOwn(COLLAB_SKIP_ON_MARKS_WORD, p.id)) continue;
    assert.equal(p.collab_skip, undefined, `${p.id}: collab_skip only on Mark's explicit word`);
    assert.deepEqual(collaboratorsFor(q, p), ['markwesterweel'], p.id);
  }
});
