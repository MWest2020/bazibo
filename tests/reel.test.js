// Reels on Instagram (docs/how-to/social.md, "Reels"): the MP4 checks (tools/social/mp4.mjs), a
// reel in the queue (validation, the approval hash, the mail), the REELS container against a fake
// Graph API (instagram.mjs), the CLI's live run of a reel (insta.mjs: posted state only on the host,
// never in the queue file), record-posted, and the recorder's pure parts (reel.mjs, the scenes in
// tools/social/reels/). No network, no browser, no ffmpeg.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REEL, mp4Info, videoProblems } from '../tools/social/mp4.mjs';
import {
  IMG_DIR, QUEUE_FILE, ROOT, approvalHash, approvalMail, contentHash, coverProblems, duePost, jpegInfo, lintPost, loadQueue, mediaFiles, nowPost, sha256, transition, validateQueue,
} from '../tools/social/queue.mjs';
import { PUBLISH_TRIES, graph, publish } from '../tools/social/instagram.mjs';
import { main, recordPosted } from '../tools/social/insta.mjs';
import { AUDIO_TAP, CALM, FINGER_DOT, LENGTH, OUT, READ, STEADY, cardSeconds, concatList, encodeArgs, introCard, maxSeconds, outroCard, paceOf, readSeconds, sayHold, sayScript, sceneProblems, wav } from '../tools/social/reel.mjs';

const Q = loadQueue();
const REELS = Q.posts.filter((p) => p.kind === 'reel');
const SCENE_DIR = join(ROOT, 'tools', 'social', 'reels');
const scenes = await Promise.all(readdirSync(SCENE_DIR).filter((f) => f.endsWith('.mjs')).map(async (f) => (await import(pathToFileURL(join(SCENE_DIR, f)).href)).default));
const clone = (x) => JSON.parse(JSON.stringify(x));
const at = (iso) => new Date(iso);
const noSleep = async () => {};

/* ---------- a small MP4 builder for the checks ---------- */
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(8 + body.length), Buffer.from(type, 'latin1'), body]); };
const full = (type, ...parts) => box(type, u32(0), ...parts); // version 0, flags 0
function track({ handler, codec, width = 0, height = 0, timescale = 15360, seconds = 20, frames = 600, channels = 2, rate = 48000, elst = false }) {
  const tkhd = full('tkhd', Buffer.alloc(72), u32(width * 65536), u32(height * 65536));
  const mdhd = full('mdhd', u32(0), u32(0), u32(timescale), u32(seconds * timescale), u32(0));
  const hdlr = full('hdlr', u32(0), Buffer.from(handler, 'latin1'), Buffer.alloc(12), Buffer.from('x\0'));
  const entry = handler === 'vide'
    ? box(codec, Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(width), u16(height), Buffer.alloc(50))
    : box(codec, Buffer.alloc(6), u16(1), Buffer.alloc(8), u16(channels), u16(16), Buffer.alloc(4), u32(rate * 65536));
  const stbl = box('stbl', full('stsd', u32(1), entry), full('stsz', u32(0), u32(frames)));
  return box('trak', tkhd, ...(elst ? [box('edts', full('elst', u32(0)))] : []), box('mdia', mdhd, hdlr, box('minf', stbl)));
}
function mp4({ order = 'moov-first', seconds = 20, width = 1080, height = 1920, fps = 30, codec = 'avc1', audio = { codec: 'mp4a', rate: 48000, channels: 2 }, elst = false, pad = 0, mdat: withMdat = true } = {}) {
  const mvhd = full('mvhd', u32(0), u32(0), u32(1000), u32(seconds * 1000), Buffer.alloc(80));
  const moov = box('moov', mvhd, track({ handler: 'vide', codec, width, height, seconds, frames: Math.round(fps * seconds), elst }),
    ...(audio ? [track({ handler: 'soun', codec: audio.codec, timescale: audio.timescale ?? audio.rate, seconds, frames: 100, channels: audio.channels, rate: audio.rate })] : []));
  const ftyp = box('ftyp', Buffer.from('isom', 'latin1'), u32(512));
  const mdat = box('mdat', Buffer.alloc(16 + pad));
  if (!withMdat) return Buffer.concat([ftyp, moov]);
  return Buffer.concat(order === 'moov-first' ? [ftyp, moov, mdat] : [ftyp, mdat, moov]);
}

test('mp4Info reads size, codec, length, frame rate, audio, box order and edit lists', () => {
  const i = mp4Info(mp4());
  assert.deepEqual([i.faststart, i.editList, i.duration, i.video.codec, i.video.width, i.video.height, Math.round(i.video.fps)], [true, false, 20, 'avc1', 1080, 1920, 30]);
  assert.deepEqual([i.audio.codec, i.audio.sampleRate, i.audio.channels], ['mp4a', 48000, 2]);
  assert.equal(mp4Info(mp4({ order: 'mdat-first' })).faststart, false);
  assert.equal(mp4Info(mp4({ elst: true })).editList, true);
  assert.equal(mp4Info(Buffer.from('not a video at all')), null);
  assert.equal(mp4Info(Buffer.concat([mp4().subarray(0, 40)])), null, 'a cut-off file is not read');
  assert.equal(mp4Info(mp4({ mdat: false })), null, 'no media data: not a video');
  // a truncated box inside moov is not read past its end
  const cut = mp4();
  const at = cut.indexOf(Buffer.from('stsz'));
  cut.writeUInt32BE(12, at - 4); // stsz claims 12 bytes: too short for its fields
  assert.equal(mp4Info(cut), null);
  // the sample rate comes from the track's timescale (the entry's 16.16 field stops at 65535 Hz)
  assert.equal(mp4Info(mp4({ audio: { codec: 'mp4a', rate: 30464, timescale: 96000, channels: 2 } })).audio.sampleRate, 96000);
});

test('videoProblems: Instagram\'s reel rules and Bazibo\'s own (1080x1920, 3-60 s, 20 MB)', () => {
  assert.deepEqual(videoProblems(mp4(), 'v'), []);
  assert.deepEqual(videoProblems(mp4({ audio: null }), 'v'), [], 'a reel without sound is allowed');
  const one = (opts, re) => assert.ok(videoProblems(mp4(opts), 'v').some((e) => re.test(e)), `${JSON.stringify(opts)}: ${re}`);
  one({ order: 'mdat-first' }, /moov atom is not at the front/);
  one({ elst: true }, /edit list/);
  one({ codec: 'vp09' }, /not H\.264 or HEVC/);
  one({ width: 1080, height: 1350 }, /not 1080x1920/);
  one({ fps: 20 }, /20\.0 fps/);
  one({ seconds: 2 }, /2\.0 s duration/);
  one({ seconds: 61 }, /61\.0 s duration/);
  one({ audio: { codec: 'Opus', rate: 48000, channels: 2 } }, /not AAC/);
  one({ audio: { codec: 'mp4a', rate: 30464, timescale: 96000, channels: 2 } }, /96000 Hz/);
  one({ audio: { codec: 'mp4a', rate: 0, timescale: 0, channels: 2 } }, /audio without a sample rate/);
  one({ fps: 0 }, /no frames, or no frame rate/);
  one({ audio: { codec: 'mp4a', rate: 48000, channels: 6 } }, /6 audio channels/);
  one({ pad: REEL.maxBytes }, /more than 20 MB/);
  assert.deepEqual(videoProblems(Buffer.from('<html>'), 'v'), ['v: not an MP4']);
});

test('the reels in the queue: drafts after the update carousel, MP4 9:16 of 15-30 s (longer for a scene with maxSeconds) with sound, a 1080x1920 cover, no alt text, captions by the content rules', () => {
  assert.deepEqual(REELS.map((p) => p.id), ['reel-updates-open', 'reel-kaart-nl', 'reel-aankleden-disco', 'reel-tekenen-spiegel']);
  const ids = Q.posts.map((p) => p.id);
  // Mark, 11 Dec 2026: the updates reel next after the update carousel; 12 Dec: its publish failed
  // (#364), so the Sunday recap (13 Dec only) goes in between
  assert.equal(ids.indexOf('recap-2026-12-13'), ids.indexOf('dec-8-update') + 1, 'the Sunday recap is next after the update carousel');
  assert.equal(ids.indexOf('reel-updates-open'), ids.indexOf('recap-2026-12-13') + 1, 'the updates reel right after the recap');
  // 14 Dec 2026: the Kerstsfeer carousel (live 14 Dec, until 6 Jan) in front of the reels, which go to Mark by mail
  assert.equal(ids.indexOf('dec-14-kerstsfeer'), ids.indexOf('reel-updates-open') + 1, 'the Kerstsfeer carousel before the game reels');
  // 16 Dec 2026: the App Store carousel (Mark's word, posted at once) right behind the Kerstsfeer carousel
  assert.equal(ids.indexOf('dec-16-appstore'), ids.indexOf('dec-14-kerstsfeer') + 1, 'the App Store carousel after Kerstsfeer');
  // 17 Dec 2026: the languages carousel (Mark's mail, instead of the reel reel-klok-talen) right behind it, in front of the reels
  assert.equal(ids.indexOf('dec-17-talen'), ids.indexOf('dec-16-appstore') + 1, 'the languages carousel after the App Store carousel');
  assert.ok(!ids.includes('reel-klok-talen'), 'the five-language reel is withdrawn (Mark, 17 Dec 2026: a carousel instead)');
  // 18 Dec 2026: the Sunday recap of 20 Dec (Mark's mail of 18 Dec) right behind it, in front of the reels too
  assert.equal(ids.indexOf('recap-2026-12-20'), ids.indexOf('dec-17-talen') + 1, 'the Sunday recap after the languages carousel');
  // 21 Dec 2026: Cortibo is er (beta) (Mark's mail of 21 Dec, 23-24 Dec) right behind it, in front of the reels too
  assert.equal(ids.indexOf('dec-23-cortibo-beta'), ids.indexOf('recap-2026-12-20') + 1, 'the Cortibo carousel after the Sunday recap');
  // 22 Dec 2026: the four new games (live 21 Dec, from 24 Dec) right behind it, in front of the reels too
  // 26 Dec 2026: the Sunday recap of 27 Dec (Mark's mail of 26 Dec, 09:53) right behind Cortibo, in front of the four games
  assert.equal(ids.indexOf('recap-2026-12-27'), ids.indexOf('dec-23-cortibo-beta') + 1, 'the Sunday recap of 27 Dec after the Cortibo carousel');
  assert.equal(ids.indexOf('dec-24-vier-spellen'), ids.indexOf('recap-2026-12-27') + 1, 'the four-games carousel after the recap');
  // 22 Dec 2026: Schuifpuzzel and the random word puzzles (live 22 Dec, from 25 Dec) right behind it, in front of the reels too
  assert.equal(ids.indexOf('dec-25-schuif-willekeurig'), ids.indexOf('dec-24-vier-spellen') + 1, 'the Schuifpuzzel carousel after the four-games carousel');
  assert.equal(ids.indexOf('dec-26-boekenplank-gratis'), ids.indexOf('dec-25-schuif-willekeurig') + 1, 'the Boekenplank carousel after the Schuifpuzzel carousel (23 Dec 2026)');
  assert.equal(ids.indexOf('dec-27-glijhockey-willekeurig'), ids.indexOf('dec-26-boekenplank-gratis') + 1, 'the Glijhockey carousel after the Boekenplank carousel (23 Dec 2026)');
  assert.equal(ids.indexOf('dec-28-voorlezen-verschillen'), ids.indexOf('dec-27-glijhockey-willekeurig') + 1, 'the Voorlezen carousel after the Glijhockey carousel (24 Dec 2026)');
  // 26 Dec 2026: the recap of 27 Dec has Glijhockey Snel, the sections and the Rusttafel and Flipperkast: their own posts left the queue
  for (const id of ['dec-29-glijhockey-snel', 'dec-30-secties', 'dec-31-rusttafel-flipperkast']) assert.ok(!ids.includes(id), `${id} is in the recap of 27 Dec`);
  assert.equal(ids.indexOf('dec-30-xylofoon'), ids.indexOf('dec-28-voorlezen-verschillen') + 1, 'the Xylofoon post after the Voorlezen carousel (30 Dec 2026)');
  assert.equal(ids.indexOf('reel-kaart-nl'), ids.indexOf('dec-30-xylofoon') + 1, 'Kaartpuzzel\'s reel moved behind them');
  assert.equal(ids.indexOf('reel-aankleden-disco'), ids.indexOf('reel-kaart-nl') + 1, 'then Aankleden\'s');
  assert.equal(REELS.find((p) => p.id === 'reel-updates-open').not_before, '2026-12-12', 'Saturday evening (Mark: "voor morgenavond")');
  assert.equal(REELS.find((p) => p.id === 'reel-kaart-nl').not_before, '2026-12-14', 'Kaartpuzzel schuift door');
  assert.equal(REELS.find((p) => p.id === 'reel-aankleden-disco').not_before, '2026-12-14', 'Aankleden\'s reel next week (Mark, 10 Dec 2026)');
  const longest = Object.fromEntries(scenes.map((s) => [s.id, maxSeconds(s)]));
  for (const p of REELS) {
    assert.equal(p.status, 'draft');
    assert.deepEqual([p.video, p.cover], [`${p.id}/reel.mp4`, `${p.id}/cover.jpg`]);
    assert.equal(p.images, undefined);
    assert.equal(p.alt, undefined, 'the Graph API takes no alt text for a reel');
    const buf = readFileSync(join(IMG_DIR, p.video));
    assert.deepEqual(videoProblems(buf, p.video), []);
    const i = mp4Info(buf);
    assert.ok(i.duration >= LENGTH.min && i.duration <= longest[p.id] + 0.1, `${p.id}: ${i.duration} s`);
    assert.ok(i.audio, `${p.id}: has a sound track`);
    assert.deepEqual(coverProblems(readFileSync(join(IMG_DIR, p.cover)), p.cover), []);
    assert.deepEqual(lintPost(p), []);
    assert.doesNotMatch(p.caption, /gofund|gofundme|doneer|donatie/i, 'no GoFundMe in Bazibo posts (only on Instagram posts of new apps, not here)');
    assert.match(p.caption, /Speel gratis op bazibo\.nl\./);
    assert.match(p.caption, /je kind/);
    assert.match(p.note, /kopie van productie/);
  }
  // the reels that show a paid part say so in one calm line
  for (const id of ['reel-aankleden-disco', 'reel-tekenen-spiegel']) assert.match(Q.posts.find((p) => p.id === id).caption, /volledige versie; elk spel heeft ook een gratis deel/);
});

test('validateQueue: a reel has a video and maybe a cover, no images, no alt text; cover or thumb_offset', () => {
  const base = clone(Q);
  const reel = () => base.posts.find((p) => p.id === 'reel-kaart-nl');
  const errsOf = (mut) => { const q = clone(base); mut(q.posts.find((p) => p.id === 'reel-kaart-nl'), q); return validateQueue(q).join('\n'); };
  assert.equal(validateQueue(base).length, 0);
  assert.match(errsOf((p) => { p.images = [{ file: 'x/1.jpg', alt: 'a' }]; }), /a reel has a video \(and a cover\), no images/);
  assert.match(errsOf((p) => { delete p.video; }), /video is <dir>\/<name>\.mp4/);
  assert.match(errsOf((p) => { p.video = 'reel-kaart-nl/reel.mov'; }), /video is <dir>\/<name>\.mp4/);
  assert.match(errsOf((p) => { p.cover = 'reel-kaart-nl/cover.png'; }), /cover is <dir>\/<name>\.jpg/);
  assert.match(errsOf((p) => { p.thumb_offset = 1500; }), /a cover or a thumb_offset, not both/);
  assert.match(errsOf((p) => { delete p.cover; p.thumb_offset = -1; }), /thumb_offset is milliseconds/);
  assert.equal(errsOf((p) => { delete p.cover; p.thumb_offset = 1500; }), '');
  assert.match(errsOf((p) => { p.alt = 'a'; }), /a reel has no alt text/);
  assert.match(errsOf((p) => { p.kind = 'video'; }), /kind is kit, release or reel/);
  assert.match(errsOf((p, q) => { p.video = q.posts.find((x) => x.id === 'reel-aankleden-disco').video; }), /is used twice/);
  assert.match(errsOf((p) => { p.caption += ' Super!'; }), /content rule/);
  // an image post may not carry reel fields
  assert.match(errsOf((p, q) => { q.posts.find((x) => x.id === '03-ouders').video = 'x/y.mp4'; }), /for a reel \(kind reel\) only/);
  assert.equal(reel().kind, 'reel');
  // with the files: a missing video, a cover of the wrong size
  const dir = mkdtempSync(join(tmpdir(), 'reel-img-'));
  try {
    const q = clone(base);
    const p = q.posts.find((x) => x.id === 'reel-kaart-nl');
    q.posts = [p];
    mkdirSync(join(dir, 'reel-kaart-nl'));
    cpSync(join(IMG_DIR, '03-ouders/1.jpg'), join(dir, p.cover));
    const errs = validateQueue(q, { imgDir: dir }).join('\n');
    assert.match(errs, /video: .*reel\.mp4 does not exist/);
    assert.match(errs, /1080x1350, not 1080x1920/);
    writeFileSync(join(dir, p.video), mp4({ order: 'mdat-first' }));
    assert.match(validateQueue(q, { imgDir: dir }).join('\n'), /moov atom is not at the front/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mediaFiles and the approval hash of a reel: the video and cover bytes, caption and thumb_offset; an image post hashes as before', () => {
  const p = clone(REELS[0]);
  assert.deepEqual(mediaFiles(p), [{ file: p.video, type: 'video/mp4' }, { file: p.cover, type: 'image/jpeg' }]);
  const dir = mkdtempSync(join(tmpdir(), 'reel-hash-'));
  try {
    for (const f of [p.video, p.cover]) { mkdirSync(join(dir, dirname(f)), { recursive: true }); cpSync(join(IMG_DIR, f), join(dir, f)); }
    const h = contentHash(p, dir);
    assert.equal(contentHash(p, dir), h);
    writeFileSync(join(dir, p.video), Buffer.concat([readFileSync(join(dir, p.video)), Buffer.from([0])]));
    const h2 = contentHash(p, dir);
    assert.notEqual(h2, h, 'other video bytes: another hash');
    cpSync(join(IMG_DIR, '03-ouders/1.jpg'), join(dir, p.cover));
    assert.notEqual(contentHash(p, dir), h2, 'another cover: another hash');
    assert.notEqual(contentHash({ ...p, caption: `${p.caption} ` }, dir), contentHash(p, dir));
    assert.notEqual(contentHash({ ...p, cover: undefined, thumb_offset: 1 }, dir), contentHash({ ...p, cover: undefined, thumb_offset: 2 }, dir));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  // an image post keeps the hash it had before reels (an approval already given stays valid)
  const img = Q.posts.find((x) => x.id === 'dec-8-update');
  const before = sha256(JSON.stringify({ caption: img.caption, images: img.images.map((im) => ({ file: im.file, alt: im.alt, sha: sha256(readFileSync(join(IMG_DIR, im.file))) })) }));
  assert.equal(contentHash(img), before);
});

test('the approval mail of a reel: the link to the video on the image host, its length, the cover attached, the caption; no alt text block', () => {
  const p = REELS[0];
  const m = approvalMail(Q, p, { date: '2026-12-11' });
  assert.equal(m.to, 'mark@westerweel.work');
  assert.equal(m.subject, `Instagram-post ter akkoord: ${p.title} (reel)`, 'the subject start the daily round looks for');
  const url = `https://ig-media.bazibo-accept.pages.dev/${p.video}`;
  assert.equal(m.video_url, url);
  assert.ok(m.text.includes(`Bekijk het filmpje: ${url}`));
  assert.ok(m.html.includes(`<a href="${url}">`));
  assert.match(m.text, /een reel \(een filmpje van \d\d seconden, staand\), die ook in de feed komt/);
  assert.match(m.text, /vrijdag 11 december 2026 rond 19:00/);
  assert.deepEqual(m.attachments, [{ path: join(IMG_DIR, p.cover), name: `${p.id}-omslag.jpg`, content_type: 'image/jpeg' }]);
  assert.ok(m.text.includes('```\n' + p.caption + '\n```'));
  assert.match(m.text, /Instagram neemt bij een reel geen alt-tekst aan/);
  assert.doesNotMatch(m.text, /Alt-tekst beeld/);
  assert.match(m.text, /Antwoord akkoord of niet\./);
  const thumb = approvalMail(Q, { ...p, cover: undefined, thumb_offset: 2500 });
  assert.deepEqual(thumb.attachments, []);
  assert.match(thumb.text, /Omslag: het beeld na 2\.5 seconden/);
});

// a fake Graph API host (as in insta.test.js): records calls, answers per path
function fakeGraph(answers, { token = 'EABtok', host = 'https://graph.facebook.com' } = {}) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
    const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
    calls.push({ method: init.method, path, params });
    const a = answers(init.method, path, params, calls);
    return { ok: !a.error, status: a.error ? 400 : 200, json: async () => a };
  };
  return { calls, g: graph({ token, host, version: 'v27.0', fetch }) };
}

test('publish a reel: one REELS container with video_url, cover_url, share_to_feed and the caption; wait for FINISHED; then publish', async () => {
  let checks = 0;
  const { calls, g } = fakeGraph((m, path) => {
    if (m === 'GET' && path === '42/media') return { data: [] };
    if (m === 'POST' && path === '42/media') return { id: 'r1' };
    if (path === 'r1') return { status_code: ++checks < 3 ? 'IN_PROGRESS' : 'FINISHED' };
    if (path === '42/content_publishing_limit') return { data: [{ quota_usage: 1, config: { quota_total: 100 } }] };
    if (path === '42/media_publish') return { id: '1791' };
    if (path === '1791') return { permalink: 'https://www.instagram.com/reel/x/' };
    return { error: { message: `unexpected ${m} ${path}` } };
  });
  const saved = [];
  const reel = { video_url: 'https://h/reel-a/reel.mp4', cover_url: 'https://h/reel-a/cover.jpg' };
  const r = await publish(g, '42', { reel, caption: 'Cap' }, { sleep: noSleep, onContainer: (id) => saved.push(id) });
  assert.deepEqual(r, { container_id: 'r1', ig_media_id: '1791', permalink: 'https://www.instagram.com/reel/x/', collaborators: [], collab_error: null });
  assert.deepEqual(saved, ['r1']);
  const posts = calls.filter((c) => c.method === 'POST');
  assert.equal(posts.length, 2, 'one container (no items), then media_publish');
  const { access_token: tok, ...params } = posts[0].params;
  assert.equal(tok, 'EABtok');
  assert.deepEqual(params, { media_type: 'REELS', video_url: reel.video_url, caption: 'Cap', share_to_feed: 'true', cover_url: reel.cover_url });
  assert.equal(posts[1].path, '42/media_publish');
  assert.equal(posts[1].params.creation_id, 'r1');
  // without a cover: the frame at thumb_offset
  const t = fakeGraph((m, path) => (m === 'POST' && path === '42/media' ? { id: 'r2' } : path === 'r2' ? { status_code: 'FINISHED' } : path === '42/media_publish' ? { id: '9' } : { data: [] }));
  await publish(t.g, '42', { reel: { video_url: 'https://h/v.mp4', thumb_offset: 1500 }, caption: 'C' }, { sleep: noSleep });
  const p0 = t.calls.find((c) => c.method === 'POST').params;
  assert.deepEqual([p0.thumb_offset, p0.cover_url, p0.alt_text, p0.image_url], ['1500', undefined, undefined, undefined]);
});

test('a reel still processing: NOT_FINISHED with the container saved, never published unfinished; the next run goes on with it', async () => {
  let status = 'IN_PROGRESS';
  let published = 0;
  let made = 0;
  const { g } = fakeGraph((m, path) => {
    if (m === 'GET' && path === '42/media') return { data: [] };
    if (m === 'POST' && path === '42/media') return { id: `r${++made}` };
    if (path === 'r1') return { status_code: status };
    if (path === '42/media_publish') { published++; return { id: '77' }; }
    return { data: [] };
  });
  const saved = [];
  const post = { reel: { video_url: 'https://h/v.mp4', cover_url: 'https://h/c.jpg' }, caption: 'C' };
  await assert.rejects(publish(g, '42', post, { sleep: noSleep, tries: 3, onContainer: (id) => saved.push(id) }), (e) => e.code === 'NOT_FINISHED' && /r1 is not FINISHED after 3/.test(e.message));
  assert.deepEqual([saved, published], [['r1'], 0]);
  status = 'FINISHED';
  const r = await publish(g, '42', post, { sleep: noSleep, containerId: 'r1' });
  assert.deepEqual([r.ig_media_id, made, published], ['77', 1, 1], 'the saved container is published, no second one made');
});

test('a saved container is published only after the same checks as a new one: no post from today, no twin caption; never one that turned PUBLISHED meanwhile', async () => {
  const run = async (recent, statuses) => {
    let n = 0;
    const f = fakeGraph((m, path) => {
      if (m === 'GET' && path === '42/media') return { data: recent };
      if (path === 'r1') return { status_code: statuses[Math.min(n++, statuses.length - 1)] };
      if (path === '42/media_publish') return { id: '5' };
      if (m === 'POST') return { error: { message: 'no new container expected' } };
      return { data: [] };
    });
    const isToday = (ts) => ts.startsWith('2026-12-11');
    const out = await publish(f.g, '42', { reel: { video_url: 'https://h/v.mp4' }, caption: 'C' }, { sleep: noSleep, containerId: 'r1', isToday }).catch((e) => e);
    return { out, published: f.calls.some((c) => c.path === '42/media_publish') };
  };
  const byHand = await run([{ id: '9', caption: 'by hand', timestamp: '2026-12-11T19:30:00+0000' }], ['IN_PROGRESS', 'FINISHED']);
  assert.equal(byHand.out.code, 'POSTED_TODAY');
  assert.equal(byHand.published, false);
  const twin = await run([{ id: '8', caption: 'C', timestamp: '2026-12-10T19:30:00+0000' }], ['FINISHED']);
  assert.match(twin.out.message, /already on Instagram as media 8/);
  assert.equal(twin.published, false);
  const raced = await run([], ['IN_PROGRESS', 'PUBLISHED']);
  assert.match(raced.out.message, /already PUBLISHED/);
  assert.equal(raced.published, false);
});

/** A CLI run of a queue that has only `post` (from the live queue, so its files are in social/img). */
function cliSetup(post, { hosted = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'reel-cli-'));
  const state = join(dir, 'state.json');
  const queue = join(dir, 'queue.json');
  const q = clone(Q);
  // the logic runs on the post as not yet posted: record-posted writes the media ids of posted reels into Q
  q.posts = [{ ...clone(post), ig_media_id: null, posted_at: null }];
  const fixture = JSON.stringify(q, null, 2) + '\n';
  writeFileSync(queue, fixture);
  const fb = join(dir, 'bazibo-fb.env');
  writeFileSync(fb, 'FB_TOKEN=EABsecrettoken\nIG_USER_ID=17841466631602586\n', { mode: 0o600 });
  const files = Object.fromEntries(mediaFiles(post).map((m) => [`${Q.media_base}/${m.file}`, { bytes: readFileSync(join(IMG_DIR, m.file)), type: m.type }]));
  const calls = [];
  const env = { status: 'FINISHED', published: 0, refuse: 0, made: 0, recent: [] }; // recent: what the account shows (GET /media)
  const fetchImpl = async (url, init = {}) => {
    const f = files[url];
    if (f) { const h = hosted[url] || {}; return { status: 200, ok: true, headers: new Map([['content-type', h.type || f.type]]), arrayBuffer: async () => h.bytes || f.bytes }; }
    const u = new URL(url);
    if (u.origin === 'https://rupload.facebook.com') {
      calls.push({ method: init.method, rupload: u.pathname, headers: init.headers, bytes: init.body });
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    }
    const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
    const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
    calls.push({ method: init.method, path, params });
    const ID = '17841466631602586';
    const body = path === ID ? { id: ID, username: 'bazibo_app' }
      : path === `${ID}/media` && init.method === 'GET' ? { data: env.recent }
        : path === `${ID}/media` ? { id: `r${++env.made}` }
          : /^r\d+$/.test(path) ? { status_code: env.status }
            : path === `${ID}/content_publishing_limit` ? { data: [{ quota_usage: 0, config: { quota_total: 100 } }] }
              : path === `${ID}/media_publish` && env.refuse > 0 ? (env.refuse--, { error: { message: 'Fatal', type: 'OAuthException', code: -1, error_subcode: 2207085 } })
                : path === `${ID}/media_publish` ? (env.published++, { id: '1792' }) : { permalink: 'https://www.instagram.com/reel/y/' };
    return { ok: !body.error, status: body.error ? 400 : 200, json: async () => body };
  };
  const log = [];
  const run = (args, now) => main([...args, '--state', state, '--queue', queue], { now: at(now), clock: () => at(now), fetchImpl, sleep: noSleep });
  return { dir, state, queue, fixture, fb, calls, env, log, run };
}
async function withCli(post, opts, fn) {
  const c = cliSetup(post, opts);
  const prev = process.env.FB_ENV_FILE;
  const write = process.stdout.write;
  process.env.FB_ENV_FILE = c.fb;
  process.stdout.write = (s) => { c.log.push(String(s)); return true; };
  try { await fn(c); } finally {
    process.stdout.write = write;
    if (prev === undefined) delete process.env.FB_ENV_FILE; else process.env.FB_ENV_FILE = prev;
    rmSync(c.dir, { recursive: true, force: true });
  }
}

test('the CLI with a reel: ask prints the video link, approve, a dry run shows the REELS call, --live posts once on 14 Dec and writes only the host state', async () => {
  const post = REELS.find((p) => p.id === 'reel-kaart-nl'); // in line since 10 Dec 2026; since 11 Dec not before the 14th
  await withCli(post, {}, async (c) => {
    await c.run(['ask'], '2026-12-13T20:00:00Z');
    assert.match(c.log.join(''), /Subject: Instagram-post ter akkoord: De provincies op hun plek \(reel\)/);
    assert.match(c.log.join(''), /Bekijk het filmpje: https:\/\/ig-media\.bazibo-accept\.pages\.dev\/reel-kaart-nl\/reel\.mp4/);
    await c.run(['approve', post.id], '2026-12-13T21:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-13T21:30:00Z'); // 22:30 in Amsterdam: no window, and not_before is the 14th
    await c.run(['post-due', '--live'], '2026-12-14T09:00:00Z');
    assert.equal(c.env.published, 0);
    await c.run(['post-due', '--id', post.id], '2026-12-14T09:00:00Z');
    assert.match(c.log.join(''), /would post reel-kaart-nl .*\(reel, \d+\.\d s video, also in the feed\)/);
    assert.match(c.log.join(''), /POST \/17841466631602586\/media {2}media_type=REELS, upload_type=resumable, cover_url, share_to_feed=true, caption/);
    assert.match(c.log.join(''), /POST https:\/\/rupload\.facebook\.com\/ig-api-upload\/v27\.0\/<container> {2}the bytes of .*reel-kaart-nl\/reel\.mp4/);
    assert.equal(c.calls.length, 0, 'a dry run calls no API');
    // --live always checks the hosted copies: --offline is for a dry run only
    await assert.rejects(c.run(['post-due', '--live', '--offline'], '2026-12-14T18:10:00Z'), /--offline is for a post-due or post-now dry run only/);
    assert.equal(c.env.published, 0);
    await c.run(['post-due', '--live'], '2026-12-14T18:10:00Z'); // 19:10 in Amsterdam
    assert.equal(c.env.published, 1);
    // since #364 (12 Dec 2026) the approved file's bytes go up (resumable upload), not a video_url
    const create = c.calls.find((x) => x.method === 'POST' && x.path?.endsWith('/media'));
    assert.deepEqual([create.params.media_type, create.params.upload_type, create.params.video_url, create.params.cover_url, create.params.share_to_feed],
      ['REELS', 'resumable', undefined, `${Q.media_base}/${post.cover}`, 'true']);
    const up = c.calls.find((x) => x.rupload);
    assert.equal(up.rupload, '/ig-api-upload/v27.0/r1');
    assert.deepEqual([up.headers.authorization, up.headers.offset, up.headers.file_size], ['OAuth EABsecrettoken', '0', String(readFileSync(join(IMG_DIR, post.video)).length)]);
    assert.ok(Buffer.compare(up.bytes, readFileSync(join(IMG_DIR, post.video))) === 0, 'the approved file, byte for byte');
    const st = JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id];
    assert.deepEqual([st.status, st.ig_media_id, st.container_id], ['posted', '1792', 'r1']);
    assert.equal(readFileSync(c.queue, 'utf8'), c.fixture, 'the queue file is never written by the live run');
    await c.run(['post-due', '--live'], '2026-12-14T18:20:00Z');
    assert.equal(c.env.published, 1, 'once');
    assert.ok(!c.log.join('').includes('EABsecrettoken'));
  });
});

test('the CLI never posts a reel that is not approved, or whose video changed since the akkoord, or whose hosted copy differs', async () => {
  const post = REELS.find((p) => p.id === 'reel-aankleden-disco'); // not before 14 Dec
  await withCli(post, {}, async (c) => {
    await c.run(['ask'], '2026-12-14T10:00:00Z');
    await c.run(['post-due', '--live'], '2026-12-14T18:10:00Z');
    assert.equal(c.env.published, 0);
    assert.match(c.log.join(''), /is next and is awaiting-approval, not approved/);
    // a forged approval with another hash (as if the video changed after the akkoord)
    const s = JSON.parse(readFileSync(c.state, 'utf8'));
    Object.assign(s.posts[post.id], { status: 'approved', approved_hash: 'f'.repeat(64) });
    writeFileSync(c.state, JSON.stringify(s));
    await c.run(['post-due', '--live'], '2026-12-14T18:10:00Z');
    assert.match(c.log.join(''), /changed after it was approved/);
    assert.equal(c.env.published, 0);
    assert.equal(c.calls.length, 0, 'no API call at all');
  });
  const url = `${Q.media_base}/${post.video}`;
  for (const [hosted, re] of [[{ [url]: { bytes: Buffer.from('old') } }, /differs from .*reel\.mp4/], [{ [url]: { type: 'application/octet-stream' } }, /content-type application\/octet-stream, not video\/mp4/]]) {
    await withCli(post, { hosted }, async (c) => {
      await c.run(['ask'], '2026-12-14T10:00:00Z');
      await c.run(['approve', post.id], '2026-12-14T10:05:00Z');
      await assert.rejects(c.run(['post-due', '--live'], '2026-12-14T18:10:00Z'), re);
      assert.equal(c.env.published, 0);
    });
  }
});

test('the CLI with a reel Instagram is still processing: "not online yet", exit 0, the container kept; the next run publishes that one', async () => {
  const post = REELS.find((p) => p.id === 'reel-tekenen-spiegel');
  await withCli(post, {}, async (c) => {
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    await c.run(['approve', post.id], '2026-12-12T10:05:00Z');
    c.env.status = 'IN_PROGRESS';
    assert.equal(await c.run(['post-due', '--live'], '2026-12-12T18:10:00Z'), 0);
    assert.match(c.log.join(''), /not online yet: container r1 is not FINISHED after 6 checks; the container is saved/);
    assert.doesNotMatch(c.log.join(''), /^posted|published/im, 'the round script would take that as posted');
    assert.equal(JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id].container_id, 'r1');
    c.env.status = 'FINISHED';
    await c.run(['post-due', '--live'], '2026-12-12T20:10:00Z');
    assert.equal(c.env.published, 1);
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.path?.endsWith('/media')).length, 1, 'one container');
  });
});

// #364 (12 Dec 2026): media_publish answered -1/2207085 "Fatal" to FINISHED reel containers made from
// a video_url. Since then a reel goes up as the approved file's bytes, a 2207085 is tried again on the
// same container, and post-now publishes one approved post on Mark's command.
test('publish a reel by resumable upload: the container without video_url, the bytes to rupload with the token in the header only; a transient rupload 400 is sent again', async () => {
  const calls = [];
  let uploads = 0;
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    if (u.origin === 'https://rupload.facebook.com') {
      calls.push({ rupload: u.pathname, headers: init.headers, bytes: init.body });
      return ++uploads === 1 ? { ok: false, status: 400, json: async () => ({ debug_info: { message: 'try again' } }) } : { ok: true, status: 200, json: async () => ({ success: true }) };
    }
    const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
    const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
    calls.push({ method: init.method, path, params });
    const a = path === '42/media' && init.method === 'GET' ? { data: [] } : path === '42/media' ? { id: 'r1' } : path === 'r1' ? { status_code: 'FINISHED' }
      : path === '42/media_publish' ? { id: '1793' } : path === '42/content_publishing_limit' ? { data: [] } : { permalink: 'https://www.instagram.com/reel/z/' };
    return { ok: true, status: 200, json: async () => a };
  };
  const g = graph({ token: 'EABtok', host: 'https://graph.facebook.com', version: 'v27.0', fetch });
  const bytes = Buffer.from('the approved mp4');
  const r = await publish(g, '42', { reel: { video_url: 'https://h/v.mp4', cover_url: 'https://h/c.jpg', bytes }, caption: 'C' }, { sleep: noSleep });
  assert.equal(r.ig_media_id, '1793');
  const { access_token: tok, ...params } = calls.find((c) => c.method === 'POST' && c.path === '42/media').params;
  assert.equal(tok, 'EABtok');
  assert.deepEqual(params, { media_type: 'REELS', upload_type: 'resumable', caption: 'C', share_to_feed: 'true', cover_url: 'https://h/c.jpg' });
  const ups = calls.filter((c) => c.rupload);
  assert.equal(ups.length, 2, 'the 400 once, then the same bytes again');
  for (const up of ups) {
    assert.equal(up.rupload, '/ig-api-upload/v27.0/r1');
    assert.deepEqual([up.headers.authorization, up.headers.offset, up.headers.file_size], ['OAuth EABtok', '0', String(bytes.length)]);
    assert.equal(up.bytes, bytes);
  }
  // the order: container, upload, then the status checks and media_publish
  assert.ok(calls.indexOf(ups[1]) < calls.findIndex((c) => c.path === '42/media_publish'));
  // an upload that keeps failing: the error names rupload, never the token, and nothing is published
  const bad = graph({ token: 'EABtok', host: 'https://graph.facebook.com', version: 'v27.0', fetch: async (url) => (url.includes('rupload') ? { ok: false, status: 400, json: async () => ({ error: { message: 'bad EABtok' } }) } : { ok: true, status: 200, json: async () => (url.includes('/media?') ? { data: [] } : { id: 'r2' }) }) });
  await assert.rejects(publish(bad, '42', { reel: { video_url: 'v', bytes }, caption: 'C' }, { sleep: noSleep }), (e) => /POST rupload r2: HTTP 400/.test(e.message) && !e.message.includes('EABtok'));
  // a failed upload of a Collab container is no refused Collab: thrown, no second container without it
  const made = [];
  const collabBad = graph({ token: 'EABtok', host: 'https://graph.facebook.com', version: 'v27.0', fetch: async (url, init = {}) => {
    if (url.includes('rupload')) return { ok: false, status: 400, json: async () => ({}) };
    if (init.method === 'POST') { made.push(Object.fromEntries(new URLSearchParams(init.body))); return { ok: true, status: 200, json: async () => ({ id: `r${made.length}` }) }; }
    return { ok: true, status: 200, json: async () => ({ data: [] }) };
  } });
  await assert.rejects(publish(collabBad, '42', { reel: { video_url: 'v', bytes }, caption: 'C', collaborators: ['markwesterweel'] }, { sleep: noSleep }), /POST rupload r1: HTTP 400/);
  assert.equal(made.length, 1);
  assert.equal(made[0].collaborators, '["markwesterweel"]');
  // the Instagram Login host has no upload: video_url as before
  const ig = graph({ token: 'IGtok', host: 'https://graph.instagram.com', version: 'v27.0', fetch: async () => ({ ok: true, json: async () => ({}) }) });
  assert.equal(ig.upload, undefined);
});

test('media_publish answering 2207085: the same container again after a wait, checked for PUBLISHED and a twin each time; never a second container without a Collab', async () => {
  const run = async ({ refusals, recentAfter = [], statusAfter = 'FINISHED' }) => {
    const calls = [];
    const waits = [];
    let left = refusals;
    const f = async (url, init = {}) => {
      const u = new URL(url);
      const params = Object.fromEntries(init.body ? new URLSearchParams(init.body) : u.searchParams);
      const path = u.pathname.replace(/^\/v\d+\.\d+\//, '');
      calls.push({ method: init.method, path, params });
      const refused = calls.some((c) => c.path === '42/media_publish');
      const a = path === '42/media' && init.method === 'GET' ? { data: refused ? recentAfter : [] } : path === '42/media' ? { id: 'r1' }
        : path === 'r1' ? { status_code: refused ? statusAfter : 'FINISHED' } : path === '42/content_publishing_limit' ? { data: [] }
          : path === '42/media_publish' ? (left-- > 0 ? { error: { message: 'Fatal', type: 'OAuthException', code: -1, error_subcode: 2207085 } } : { id: '1794' }) : { permalink: 'p' };
      return { ok: !a.error, status: a.error ? 400 : 200, json: async () => a };
    };
    const g = graph({ token: 'EABtok', host: 'https://graph.facebook.com', version: 'v27.0', fetch: f });
    const out = await publish(g, '42', { reel: { video_url: 'v' }, caption: 'C' }, { sleep: async (ms) => { waits.push(ms); } }).catch((e) => e);
    return { out, calls, waits, publishes: calls.filter((c) => c.path === '42/media_publish'), made: calls.filter((c) => c.method === 'POST' && c.path === '42/media').length };
  };
  const ok = await run({ refusals: PUBLISH_TRIES - 1 });
  assert.equal(ok.out.ig_media_id, '1794');
  assert.equal(ok.made, 1, 'one container');
  assert.ok(ok.publishes.every((c) => c.params.creation_id === 'r1'));
  assert.equal(ok.publishes.length, PUBLISH_TRIES);
  assert.deepEqual(ok.waits, [45_000, 90_000]);
  const gaveUp = await run({ refusals: 99 });
  assert.match(gaveUp.out.message, /2207085/);
  assert.equal(gaveUp.out.container_id, 'r1', 'the refused container travels with the error');
  assert.equal(gaveUp.publishes.length, PUBLISH_TRIES);
  assert.equal(gaveUp.made, 1);
  // online after all: never again
  const twin = await run({ refusals: 99, recentAfter: [{ id: '700', caption: 'C', timestamp: '2026-12-12T21:00:00+0000' }] });
  assert.match(twin.out.message, /already on Instagram as media 700/);
  assert.equal(twin.publishes.length, 1);
  const pub = await run({ refusals: 99, statusAfter: 'PUBLISHED' });
  assert.match(pub.out.message, /already PUBLISHED/);
  assert.equal(pub.publishes.length, 1);
});

test('nowPost: only an approved, unchanged, unposted post, and nothing posted today; queue order, not_before and the window do not count', () => {
  const q = clone(Q);
  for (const p of q.posts) Object.assign(p, { ig_media_id: null, posted_at: null });
  const reel = q.posts.find((p) => p.id === 'reel-updates-open');
  const s = { posts: {} };
  const now = at('2026-12-12T21:40:00Z'); // 22:40 in Amsterdam: after the window
  assert.match(nowPost(q, s, 'nope', now).reason, /no post nope/);
  assert.match(nowPost(q, s, reel.id, now).reason, /is draft, not approved/);
  transition(q, s, reel.id, 'awaiting-approval', { at: now, extra: { asked_hash: approvalHash(q, reel) } });
  assert.match(nowPost(q, s, reel.id, now).reason, /awaiting-approval, not approved/);
  transition(q, s, reel.id, 'approved', { at: now, by: 'mark', hash: approvalHash(q, reel) });
  // behind recap-2026-12-13 in the queue and outside the window: on command it may go
  assert.equal(duePost(q, s, now).post, null);
  const pick = nowPost(q, s, reel.id, now);
  assert.deepEqual([pick.post.id, pick.scope], [reel.id, 'all']);
  // the caption changed after the akkoord
  const changed = clone(q);
  changed.posts.find((p) => p.id === reel.id).caption += ' x';
  assert.match(nowPost(changed, s, reel.id, now).reason, /changed after it was approved/);
  // on hold, or expired
  const held = clone(q);
  held.posts.find((p) => p.id === reel.id).hold = 'wacht op Mark';
  assert.match(nowPost(held, s, reel.id, now).reason, /on hold: wacht op Mark/);
  const old = clone(q);
  old.posts.find((p) => p.id === reel.id).expires = '2026-12-11';
  assert.match(nowPost(old, s, reel.id, now).reason, /expired on 2026-12-11/);
  // a post from today already (Amsterdam): one a day stays
  const dec8 = q.posts.find((p) => p.id === 'dec-8-update');
  Object.assign(dec8, { ig_media_id: '1', posted_at: '2026-12-12T18:06:00Z' });
  assert.match(nowPost(q, s, reel.id, now).reason, /a post from today already \(2026-12-12\)/);
  Object.assign(dec8, { posted_at: '2026-12-10T18:06:00Z' });
  assert.equal(nowPost(q, s, reel.id, now).post.id, reel.id);
  // posted: never again
  transition(q, s, reel.id, 'posted', { extra: { ig_media_id: '9', permalink: 'https://www.instagram.com/reel/q/', posted_at: '2026-12-12T21:41:00Z' } });
  assert.match(nowPost(q, s, reel.id, at('2026-12-13T10:00:00Z')).reason, /posted already \(https:\/\/www\.instagram\.com\/reel\/q\/\)/);
});

test('the CLI post-now: a dry run calls no API; --live posts the approved reel outside the window, with a new container, the bytes, and records it; never twice', async () => {
  const post = REELS.find((p) => p.id === 'reel-updates-open');
  await withCli(post, {}, async (c) => {
    await assert.rejects(c.run(['post-now', post.id, '--live'], '2026-12-12T21:30:00Z'), /not posting reel-updates-open now: reel-updates-open is draft, not approved/);
    assert.equal(c.calls.length, 0, 'a refused post-now calls no API at all (no Collab, story or X either)');
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    await c.run(['approve', post.id], '2026-12-12T11:00:00Z');
    // the round's refused container is saved in the state
    const s = JSON.parse(readFileSync(c.state, 'utf8'));
    Object.assign(s.posts[post.id], { container_id: 'r9', collab_invited: [] });
    writeFileSync(c.state, JSON.stringify(s));
    await c.run(['post-now', post.id], '2026-12-12T21:30:00Z'); // 22:30 in Amsterdam
    const dry = c.log.join('');
    assert.match(dry, /post-now reel-updates-open: approved, unchanged since the akkoord, not posted/);
    assert.match(dry, /would post reel-updates-open .*\(reel, \d+\.\d s video, also in the feed\)/);
    assert.match(dry, /upload_type=resumable/);
    assert.equal(c.calls.length, 0, 'a dry run calls no API');
    await assert.rejects(c.run(['post-now'], '2026-12-12T21:30:00Z'), /no post \(none given\)/);
    await assert.rejects(c.run(['post-now', post.id, '--live', '--offline'], '2026-12-12T21:30:00Z'), /--offline is for a post-due or post-now dry run only/);
    assert.equal(await c.run(['post-now', post.id, '--live'], '2026-12-12T21:30:00Z'), 0);
    assert.equal(c.env.published, 1);
    assert.ok(c.calls.some((x) => x.method === 'GET' && x.path === 'r9'), 'the saved container is checked (not PUBLISHED)');
    const made = c.calls.filter((x) => x.method === 'POST' && x.path?.endsWith('/media'));
    assert.equal(made.length, 1, 'one new container, not the saved r9');
    assert.equal(made[0].params.upload_type, 'resumable');
    assert.equal(made[0].params.collaborators, '["markwesterweel"]', 'the Collab Mark approved');
    assert.equal(c.calls.find((x) => x.path?.endsWith('/media_publish')).params.creation_id, 'r1');
    const st = JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id];
    assert.deepEqual([st.status, st.ig_media_id, st.container_id, st.approved_scope], ['posted', '1792', 'r1', 'all']);
    assert.equal(readFileSync(c.queue, 'utf8'), c.fixture, 'the queue file is never written');
    assert.match(c.log.join(''), /posted reel-updates-open: media 1792/);
    await assert.rejects(c.run(['post-now', post.id, '--live'], '2026-12-12T21:40:00Z'), /reel-updates-open is posted already/);
    assert.equal(c.env.published, 1, 'once');
    assert.ok(!c.log.join('').includes('EABsecrettoken'));
  });
});

// 13 Dec 2026: Mark lifts one post a day for one post-now, on his explicit word (--allow-second-today).
// Only post-now takes the flag; the caption twin check stays.
test('nowPost --allow-second-today: a second post today only with the flag; every other refusal stays', () => {
  const q = clone(Q);
  for (const p of q.posts) Object.assign(p, { ig_media_id: null, posted_at: null });
  const reel = q.posts.find((p) => p.id === 'reel-updates-open');
  const s = { posts: {} };
  const now = at('2026-12-12T21:40:00Z');
  // the flag never makes a draft or a changed post go out
  assert.match(nowPost(q, s, reel.id, now, { allowSecondToday: true }).reason, /is draft, not approved/);
  transition(q, s, reel.id, 'awaiting-approval', { at: now, extra: { asked_hash: approvalHash(q, reel) } });
  transition(q, s, reel.id, 'approved', { at: now, by: 'mark', hash: approvalHash(q, reel) });
  const changed = clone(q);
  changed.posts.find((p) => p.id === reel.id).caption += ' x';
  assert.match(nowPost(changed, s, reel.id, now, { allowSecondToday: true }).reason, /changed after it was approved/);
  // nothing posted today: the same answer with or without the flag
  assert.equal(nowPost(q, s, reel.id, now).reason, 'on command');
  assert.equal(nowPost(q, s, reel.id, now, { allowSecondToday: true }).reason, 'on command');
  // a post from today (Amsterdam): refused without the flag, and the refusal names it
  Object.assign(q.posts.find((p) => p.id === 'dec-8-update'), { ig_media_id: '1', posted_at: '2026-12-12T18:06:00Z' });
  const refused = nowPost(q, s, reel.id, now);
  assert.equal(refused.post, null);
  assert.match(refused.reason, /a post from today already \(2026-12-12\); at most one post a day \(Mark can lift it for one post: --allow-second-today\)/);
  assert.equal(nowPost(q, s, reel.id, now, { allowSecondToday: false }).post, null);
  // with the flag: allowed, same scope, and the reason says it is the second one today
  const lifted = nowPost(q, s, reel.id, now, { allowSecondToday: true });
  assert.deepEqual([lifted.post.id, lifted.scope], [reel.id, 'all']);
  assert.match(lifted.reason, /second post today on Mark's word/);
  // posted: never again, flag or not
  transition(q, s, reel.id, 'posted', { extra: { ig_media_id: '9', permalink: 'https://www.instagram.com/reel/q/', posted_at: '2026-12-12T21:41:00Z' } });
  assert.match(nowPost(q, s, reel.id, now, { allowSecondToday: true }).reason, /posted already/);
});

test('the CLI: --allow-second-today is for post-now only; any other command fails before an API call', async () => {
  const post = REELS.find((p) => p.id === 'reel-updates-open');
  await withCli(post, {}, async (c) => {
    const only = /--allow-second-today is for post-now only/;
    for (const args of [['post-due'], ['post-due', '--live'], ['status'], ['check'], ['ask'], ['approve', post.id], ['mail', post.id], ['record-posted'], ['mark-posted', post.id, '--media', '1']]) {
      await assert.rejects(c.run([...args, '--allow-second-today'], '2026-12-12T19:30:00Z'), only, args.join(' '));
    }
    assert.equal(c.calls.length, 0, 'no API call');
    assert.equal(readFileSync(c.queue, 'utf8'), c.fixture);
    assert.ok(!existsSync(c.state), 'no state written');
  });
});

test('the CLI: the account\'s post from today stops post-due and post-now; only post-now --allow-second-today publishes past it', async () => {
  const post = REELS.find((p) => p.id === 'reel-updates-open');
  await withCli(post, {}, async (c) => {
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    await c.run(['approve', post.id], '2026-12-12T11:00:00Z');
    // the state and the queue know of no post today; the account has one (posted by hand, 20:05 in Amsterdam)
    c.env.recent = [{ id: '900', caption: 'Something else, by hand', timestamp: '2026-12-12T19:05:00+0000' }];
    // post-due --live in the window: publish() gets isToday and refuses
    assert.equal(await c.run(['post-due', '--live'], '2026-12-12T19:30:00Z'), 0);
    assert.match(c.log.join(''), /nothing to post: the account already has a post from today \(media 900\)/);
    // post-now --live without the flag: the same
    c.log.length = 0;
    assert.equal(await c.run(['post-now', post.id, '--live'], '2026-12-12T21:30:00Z'), 0);
    assert.match(c.log.join(''), /nothing to post: the account already has a post from today \(media 900\)/);
    assert.equal(c.env.published, 0);
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.path?.endsWith('/media')).length, 0, 'no container');
    assert.equal(JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id].status, 'approved');
    // the dry run with the flag says one a day is lifted for this post
    c.log.length = 0;
    await c.run(['post-now', post.id, '--allow-second-today'], '2026-12-12T21:30:00Z');
    assert.match(c.log.join(''), /one post a day lifted for this post on Mark's word: --allow-second-today/);
    // post-now --live --allow-second-today: publish() runs without isToday, and it goes out once
    c.log.length = 0;
    assert.equal(await c.run(['post-now', post.id, '--live', '--allow-second-today'], '2026-12-12T21:30:00Z'), 0);
    assert.equal(c.env.published, 1);
    assert.match(c.log.join(''), /posted reel-updates-open: media 1792/);
    assert.equal(JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id].status, 'posted');
    await assert.rejects(c.run(['post-now', post.id, '--live', '--allow-second-today'], '2026-12-12T21:40:00Z'), /posted already/);
    assert.equal(c.env.published, 1, 'once');
    assert.equal(readFileSync(c.queue, 'utf8'), c.fixture, 'the queue file is never written');
  });
});

test('the CLI: a post from today in the queue stops post-now; --allow-second-today reaches nowPost (dry run and --live)', async () => {
  const post = REELS.find((p) => p.id === 'reel-updates-open');
  await withCli(post, {}, async (c) => {
    // git already has a post from today (12 Dec, 19:06 in Amsterdam) next to the reel
    const q = JSON.parse(readFileSync(c.queue, 'utf8'));
    q.posts.unshift({ ...clone(Q.posts.find((p) => p.id === 'dec-8-update')), ig_media_id: '1', posted_at: '2026-12-12T18:06:00Z' });
    const fixture = JSON.stringify(q, null, 2) + '\n';
    writeFileSync(c.queue, fixture);
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    await c.run(['approve', post.id], '2026-12-12T11:00:00Z');
    const today = /not posting reel-updates-open now: there is a post from today already \(2026-12-12\)/;
    await assert.rejects(c.run(['post-now', post.id], '2026-12-12T21:30:00Z'), today);
    await assert.rejects(c.run(['post-now', post.id, '--live'], '2026-12-12T21:30:00Z'), today);
    assert.equal(c.calls.length, 0, 'a refused post-now calls no API');
    c.log.length = 0;
    await c.run(['post-now', post.id, '--allow-second-today'], '2026-12-12T21:30:00Z');
    assert.match(c.log.join(''), /post-now reel-updates-open: approved, .*one post a day lifted for this post/);
    assert.equal(c.calls.length, 0, 'a dry run calls no API');
    assert.equal(await c.run(['post-now', post.id, '--live', '--allow-second-today'], '2026-12-12T21:30:00Z'), 0);
    assert.equal(c.env.published, 1);
    assert.equal(JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id].status, 'posted');
    assert.equal(readFileSync(c.queue, 'utf8'), fixture, 'the queue file is never written');
  });
});

test('the CLI: post-now --allow-second-today still refuses a caption that is on the account already', async () => {
  const post = REELS.find((p) => p.id === 'reel-updates-open');
  await withCli(post, {}, async (c) => {
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    await c.run(['approve', post.id], '2026-12-12T11:00:00Z');
    // the same caption (trailing whitespace aside) went out earlier today, e.g. by hand
    c.env.recent = [{ id: '901', caption: `${post.caption}\n`, timestamp: '2026-12-12T19:05:00+0000' }];
    await assert.rejects(c.run(['post-now', post.id, '--live', '--allow-second-today'], '2026-12-12T21:30:00Z'), /already on Instagram as media 901/);
    // and from another day
    c.env.recent = [{ id: '902', caption: post.caption, timestamp: '2026-12-10T19:05:00+0000' }];
    await assert.rejects(c.run(['post-now', post.id, '--live', '--allow-second-today'], '2026-12-12T21:30:00Z'), /already on Instagram as media 902/);
    assert.equal(c.env.published, 0);
    assert.equal(c.calls.filter((x) => x.method === 'POST' && x.path?.endsWith('/media')).length, 0, 'no container');
    assert.equal(JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id].status, 'approved');
  });
});

test('the CLI: a container media_publish refused is recorded, and the next run makes a new one instead of trying it again', async () => {
  const post = REELS.find((p) => p.id === 'reel-tekenen-spiegel');
  await withCli(post, {}, async (c) => {
    await c.run(['ask'], '2026-12-12T10:00:00Z');
    await c.run(['approve', post.id], '2026-12-12T10:05:00Z');
    c.env.refuse = 2 * PUBLISH_TRIES; // the Collab container and the one without it, every try
    await assert.rejects(c.run(['post-due', '--live'], '2026-12-12T18:10:00Z'), /2207085/);
    let st = JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id];
    assert.deepEqual([st.status, st.container_id, st.publish_refused], ['approved', 'r2', 'r2']);
    assert.match(st.publish_error, /media_publish: HTTP 400 OAuthException -1\/2207085: Fatal/);
    assert.equal(c.env.published, 0);
    await c.run(['post-due', '--live'], '2026-12-12T20:10:00Z');
    st = JSON.parse(readFileSync(c.state, 'utf8')).posts[post.id];
    assert.equal(c.env.published, 1);
    assert.deepEqual([st.status, st.container_id], ['posted', 'r3']);
  });
});

test('the approval mail says how to post it at once when the round cannot: answer "nu"', () => {
  for (const p of [Q.posts.find((x) => x.id === 'reel-updates-open'), Q.posts.find((x) => x.id === 'dec-8-update')]) {
    const m = approvalMail(Q, p);
    assert.match(m.text, /Lukt het automatisch niet\? Antwoord dan "nu" en hij gaat meteen online\./);
    assert.match(m.html, /Antwoord dan &quot;nu&quot;|Antwoord dan "nu"/);
  }
});

test('recordPosted: only posted ids from the state that the queue lacks; the queue given is not changed', () => {
  const q = clone(Q);
  for (const p of q.posts) Object.assign(p, { ig_media_id: null, posted_at: null });
  const raw = JSON.stringify(q);
  const state = { posts: {
    'dec-8-update': { status: 'posted', ig_media_id: '1800', posted_at: '2026-12-10T18:05:00Z' },
    'reel-aankleden-disco': { status: 'approved', ig_media_id: '1801' },
    '03-ouders': { status: 'posted' },
  } };
  const { added, queue } = recordPosted(q, state);
  assert.deepEqual(added, [{ id: 'dec-8-update', ig_media_id: '1800', posted_at: '2026-12-10T18:05:00Z' }]);
  assert.equal(queue.posts.find((p) => p.id === 'dec-8-update').ig_media_id, '1800');
  assert.equal(JSON.stringify(q), raw);
  assert.deepEqual(recordPosted(queue, state).added, [], 'nothing twice');
});

test('record-posted: a dry run lists them; --pr works in a fresh worktree of origin/main and opens a PR, never touching the checkout', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'record-posted-'));
  const state = join(dir, 'state.json');
  const before = readFileSync(QUEUE_FILE, 'utf8');
  // a post the real queue has no media id for yet (the queue in git gains ids as posts go out, #323)
  const pending = JSON.parse(before).posts.find((p) => !p.ig_media_id);
  assert.ok(pending, 'the queue has a post without a media id to record');
  const { id } = pending;
  writeFileSync(state, JSON.stringify({ posts: { [id]: { status: 'posted', ig_media_id: '1800', posted_at: '2026-12-10T18:05:00Z' } } }));
  const log = [];
  const write = process.stdout.write;
  const prev = process.env.BAZIBO_WORKTREES;
  process.env.BAZIBO_WORKTREES = dir;
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  const cmds = [];
  let written = null;
  const run = (cmd, args) => {
    cmds.push([cmd, ...args].join(' '));
    if (cmd === 'git' && args.includes('worktree') && args.includes('add')) {
      const tree = args.at(-2);
      mkdirSync(join(tree, 'social'), { recursive: true });
      cpSync(QUEUE_FILE, join(tree, 'social', 'queue.json'));
    }
    if (cmd === 'git' && args.includes('commit')) written = JSON.parse(readFileSync(join(args[1], 'social', 'queue.json'), 'utf8'));
    return cmd === 'gh' ? 'https://github.com/MWest2020/bazibo/pull/999\n' : '';
  };
  try {
    const go = (args) => main([...args, '--state', state], { now: at('2026-12-10T19:00:00Z'), run });
    await go(['record-posted']);
    assert.match(log.join(''), new RegExp(`${id}: ig_media_id 1800, posted_at 2026-12-10T18:05:00Z\\ndry run`));
    assert.equal(cmds.length, 0);
    await go(['record-posted', '--pr']);
    const tree = join(dir, 'bazibo-record-posted-bazibo_app-20261210190000');
    assert.deepEqual(cmds.map((c) => c.split(' ').slice(0, 4).join(' ')), [
      `git -C ${ROOT} fetch`, `git -C ${ROOT} worktree`, `git -C ${tree} add`,
      `git -C ${tree} commit`, `git -C ${tree} push`, 'gh pr create --repo', `git -C ${ROOT} worktree`, `git -C ${ROOT} branch`,
    ]);
    assert.match(cmds[1], /worktree add -q -b social\/record-posted-bazibo_app-20261210190000 .* origin\/main$/);
    assert.match(cmds.at(-2), /worktree remove --force/);
    assert.match(cmds.at(-1), /branch -D social\/record-posted-bazibo_app-20261210190000$/, 'the local branch goes too');
    assert.equal(written.posts.find((p) => p.id === id).ig_media_id, '1800');
    assert.match(log.join(''), /PR: https:\/\/github\.com\/MWest2020\/bazibo\/pull\/999/);
    assert.equal(readFileSync(QUEUE_FILE, 'utf8'), before, 'the checkout\'s queue is untouched');
    // a queue outside the repo cannot go into a PR
    const outside = join(dir, 'q.json');
    cpSync(QUEUE_FILE, outside);
    await assert.rejects(main(['record-posted', '--pr', '--state', state, '--queue', outside], { now: at('2026-12-10T19:00:00Z'), run }), /a queue inside the repo/);
  } finally {
    process.stdout.write = write;
    if (prev === undefined) delete process.env.BAZIBO_WORKTREES; else process.env.BAZIBO_WORKTREES = prev;
    rmSync(dir, { recursive: true, force: true });
  }
});

/* ---------- the recorder's pure parts ---------- */


test('the scenes: valid, one per reel in the queue, only games with a home tile, cards in the kit\'s words', () => {
  assert.deepEqual(scenes.map((s) => s.id).sort(), REELS.map((p) => p.id).sort());
  for (const s of scenes) {
    assert.deepEqual(sceneProblems(s), [], s.id);
    for (const g of s.games) assert.ok(existsSync(join(ROOT, 'web', 'games', g.split('-')[0], 'meta.js')), `${s.id}: ${g} is a game (or a book of one)`);
    assert.deepEqual([s.intro.title, s.intro.lead || '', s.outro.title, s.outro.lead || ''].flatMap((t) => lintPost({ caption: t })), [], s.id);
    // the card after: where to play; the updates reel's says it is built in the open, with the address for tips
    assert.ok(['Speel gratis op bazibo.nl', 'We bouwen in het open'].includes(s.outro.title), s.id);
  }
});

test('sceneProblems catches a broken scene', () => {
  const ok = { id: 'reel-x', games: ['disco'], intro: { tag: 'Creatief', group: 'creative', title: 'T' }, outro: { title: 'O' }, steps: [{ open: 'disco' }] };
  assert.deepEqual(sceneProblems(ok), []);
  const bad = (mut, re) => { const s = clone(ok); mut(s); assert.ok(sceneProblems(s).some((e) => re.test(e)), `${re}: ${sceneProblems(s)}`); };
  bad((s) => { s.id = 'x'; }, /id is reel-<name>/);
  bad((s) => { s.games = []; }, /games lists/);
  bad((s) => { s.intro.group = 'sport'; }, /intro.group is one of/);
  bad((s) => { s.steps = [{ open: 'kaart' }]; }, /open kaart is not in games/);
  bad((s) => { s.steps = [{ tap: '#a', drag: '#b', to: '#c' }]; }, /one of .* per step/);
  bad((s) => { s.steps = [{ drag: '#b' }]; }, /a drag needs to:/);
  bad((s) => { s.steps = [{ path: '#c', points: [[0.5, 2]] }]; }, /a path needs points/);
  bad((s) => { s.steps = [{ tap: '#a', at: [2, 0] }]; }, /at is \[x, y\]/);
  bad((s) => { s.steps = [{ wait: 60000 }]; }, /wait is 0-10000/);
  bad((s) => { s.steps = [{ click: '#a' }]; }, /unknown key click/);
  bad((s) => { s.steps = [{}]; }, /nothing to do/);
  // the say card (Mark, 11 Dec 2026, the updates reel: "Op verzoek van een ouder"), taken away again
  assert.deepEqual(sceneProblems({ ...clone(ok), steps: [{ say: 'Donker', kicker: 'Op verzoek van een ouder', wait: 900 }, { open: 'disco' }, { unsay: true }] }), []);
  bad((s) => { s.steps = [{ say: 'Donker' }, { open: 'disco' }]; }, /say card is still up at the end/);
  bad((s) => { s.steps = [{ say: 'Donker' }, { say: 'Licht' }, { unsay: true }]; }, /step 2: a say card is already up/);
  bad((s) => { s.steps = [{ tap: '#a', kicker: 'x' }]; }, /kicker is a text on a say step/);
  bad((s) => { s.steps = [{ say: ' ' }, { unsay: true }]; }, /say needs a text/);
  // a reel of several games may be up to 60 s (Mark, 11 Dec 2026, 23:53: the 28 s updates reel was too fast); the title card on ink with the mark
  assert.deepEqual(sceneProblems({ ...clone(ok), maxSeconds: 60, intro: { ...ok.intro, dark: true, mark: true } }), []);
  bad((s) => { s.maxSeconds = 61; }, /maxSeconds is 15-60/);
  // the calm pace and a say card's hold
  assert.deepEqual(sceneProblems({ ...clone(ok), pace: 'calm', steps: [{ say: 'Donker', hold: 3000 }, { unsay: true }] }), []);
  bad((s) => { s.pace = 'slow'; }, /pace is 'calm', 'steady' or left out/);
  assert.deepEqual(sceneProblems({ ...clone(ok), pace: 'steady' }), []);
  assert.deepEqual(sceneProblems({ ...clone(ok), pace: 'calm', steps: [{ tap: '#a', quick: true }] }), []);
  bad((s) => { s.steps = [{ open: 'disco', quick: true }]; }, /quick is true on a tap step/);
  bad((s) => { s.steps = [{ tap: '#a', hold: 3000 }]; }, /hold is 0-10000 ms on a say step/);
  bad((s) => { s.steps = [{ say: 'Donker', hold: 20000 }, { unsay: true }]; }, /hold is 0-10000 ms on a say step/);
  bad((s) => { s.intro.dark = 'ja'; }, /intro.dark is true or false/);
  // the app's language, as Settings › Taal picks it, only under a say card (the five-language reel, Mark's mail of 17 Dec 2026)
  assert.deepEqual(sceneProblems({ ...clone(ok), steps: [{ say: 'Français' }, { lang: 'fr', wait: 200 }, { unsay: true }] }), []);
  bad((s) => { s.steps = [{ lang: 'fr' }]; }, /step 1: a lang step only runs under a say card/);
  bad((s) => { s.steps = [{ say: 'Svenska' }, { lang: 'sv' }, { unsay: true }]; }, /lang is one of nl, en, de, fr, es/);
  bad((s) => { s.steps = [{ say: 'Français' }, { lang: 'fr', tap: '#a' }, { unsay: true }]; }, /one of .* per step/);
  bad((s) => { s.steps = [{ tap: '#a', fast: true }]; }, /fast is true on an open step/);
  assert.deepEqual(sceneProblems({ ...clone(ok), steps: [{ open: 'disco', fast: true }] }), []);
  assert.equal(maxSeconds(ok), LENGTH.max);
  assert.equal(maxSeconds({ ...ok, maxSeconds: 35 }), 35);
});

test('the reading rule: about 2.5 words a second plus 1 s, at least 2.5 s; the calm pace holds the cards by it', () => {
  assert.deepEqual(READ, { wordsPerSecond: 2.5, plus: 1, min: 2.5 });
  assert.equal(readSeconds('Licht of donker'), 2.5, 'a short card still 2.5 s');
  assert.equal(readSeconds('Het bord blijft staan, en een zet kan terug'), 1 + 9 / 2.5);
  assert.equal(readSeconds('Nieuw deze week', 'Gebouwd met de tips van ouders en kinderen'), 1 + 11 / 2.5);
  assert.equal(readSeconds('Tips welkom via hallo@bazibo.nl'), 2.6, 'an address is one word');
  assert.equal(readSeconds('a – b'), 2.5, 'a dash is no word');
  const scene = { intro: { title: 'Nieuw deze week', lead: 'Gebouwd met de tips van ouders en kinderen' }, outro: { title: 'We bouwen in het open', lead: 'Tips welkom via hallo@bazibo.nl' } };
  assert.deepEqual(cardSeconds(scene), { intro: LENGTH.intro, outro: LENGTH.outro }, 'the old reels keep their cards');
  const calm = cardSeconds({ ...scene, pace: 'calm' });
  assert.ok(Math.abs(calm.intro - 5.4) < 1e-9 && Math.abs(calm.outro - 4.6) < 1e-9, JSON.stringify(calm));
  assert.deepEqual(cardSeconds({ pace: 'calm', intro: { title: 'Ja' }, outro: { title: 'Ok' } }), { intro: 2.5, outro: 2.6 }, 'never shorter than the old cards');
  assert.ok(CALM.before >= 300 && CALM.after >= 300 && CALM.dragMs >= 1000);
});

test('the steady pace: 3 s cards, say cards of 2-2.5 s, pauses between quick and calm (Mark, 12 Dec 2026: "probeer 35 seconden")', () => {
  const scene = { pace: 'steady', intro: { title: 'Nieuw deze week', lead: 'Gebouwd met de tips van ouders en kinderen' }, outro: { title: 'We bouwen in het open', lead: 'Tips welkom via hallo@bazibo.nl' } };
  assert.deepEqual(cardSeconds(scene), { intro: 3, outro: 3 });
  assert.equal(sayHold('Licht of donker', 'steady'), 2000);
  assert.equal(sayHold('De achtergrond inkleuren en tien nieuwe platen', 'steady'), 2300);
  assert.equal(sayHold('Het bord blijft staan, en een zet kan terug', 'steady'), 2500);
  assert.equal(sayHold('Een kaart met heel veel woorden die je nooit langer dan tweeënhalve seconde ziet staan', 'steady'), 2500, 'never longer than 2.5 s');
  assert.equal(sayHold('Licht of donker', 'calm'), 2500, 'calm keeps the reading rule');
  assert.equal(sayHold('Het bord blijft staan, en een zet kan terug'), Math.round(readSeconds('Het bord blijft staan, en een zet kan terug') * 1000));
  assert.ok(STEADY.before < CALM.before && STEADY.after < CALM.after && STEADY.dragMs < CALM.dragMs && STEADY.pathMs < CALM.pathMs);
  assert.ok(STEADY.dragMs > 700 && STEADY.pathMs > 900, 'drags and lines slower than the quick default (700 and 900 ms)');
  assert.equal(paceOf('toString'), null);
  assert.ok(STEADY.before > 0 && STEADY.after > 0, 'still a short pause around a tap');
  assert.equal(paceOf('calm'), CALM);
  assert.equal(paceOf('steady'), STEADY);
  assert.equal(paceOf(undefined), null);
});

test('the updates reel at about 35 s: steady, at most 40 s, say cards 2-2.5 s', async () => {
  const scene = (await import('../tools/social/reels/updates-open.mjs')).default;
  assert.equal(scene.pace, 'steady');
  assert.equal(maxSeconds(scene), 40);
  assert.deepEqual(sceneProblems(scene), []);
  for (const s of scene.steps.filter((x) => 'say' in x)) {
    const h = s.hold ?? sayHold(s.say, scene.pace);
    assert.ok(h >= 2000 && h <= 2500, `${s.say}: ${h} ms`);
  }
});

test('the say card and the title card on ink: deep blue over the whole screen, never in the way of a tap; the dot hides under it', () => {
  const js = sayScript('AAAA');
  assert.doesNotThrow(() => new Function(js));
  assert.match(js, /'pointer-events': 'none'/);
  assert.match(js, /#1d1a47/);
  assert.doesNotMatch(js, /createElement\('style'\)/, 'the app\'s CSP allows no inline style element');
  assert.match(js, /data-reel-say/);
  assert.match(FINGER_DOT, /data-reel-say/);
  const dark = introCard({ tag: 'Nieuw', group: 'creative', title: 'We bouwen in het open', dark: true, mark: true });
  assert.match(dark, /class="post dark reel"/);
  assert.match(dark, /mark\.svg/);
});

test('concatList: the cards, then each frame until the next one, from start to end; a frame from before start opens it', () => {
  const frames = [{ file: 'f2.jpg', t: 102 }, { file: 'f0.jpg', t: 99 }, { file: 'f1.jpg', t: 100.5 }, { file: 'late.jpg', t: 200 }];
  const { text, seconds } = concatList(frames, { start: 100, end: 103, intro: { file: 'in.jpg', seconds: 2 }, outro: { file: 'out.jpg', seconds: 2.5 } });
  assert.equal(seconds, 7.5);
  assert.equal(text, [
    'ffconcat version 1.0',
    "file 'in.jpg'", 'duration 2.0000',
    "file 'f0.jpg'", 'duration 0.5000',
    "file 'f1.jpg'", 'duration 1.5000',
    "file 'f2.jpg'", 'duration 1.0000',
    "file 'out.jpg'", 'duration 2.5000',
    "file 'out.jpg'", '',
  ].join('\n'));
  assert.equal(concatList([{ file: "it's.jpg", t: 101 }], { start: 100, end: 102 }).text.split('\n')[1], "file 'it'\\''s.jpg'");
  assert.throws(() => concatList([], { start: 0, end: 1 }), /no frames/);
});

test('wav: a 16-bit PCM header for the samples', () => {
  const w = wav(new Int16Array([1, -1, 2, -2]), 44100);
  assert.equal(w.toString('latin1', 0, 4), 'RIFF');
  assert.equal(w.toString('latin1', 8, 16), 'WAVEfmt ');
  assert.deepEqual([w.readUInt16LE(22), w.readUInt32LE(24), w.readUInt16LE(34), w.readUInt32LE(40), w.length], [2, 44100, 16, 8, 52]);
});

test('encodeArgs: H.264 High yuv420p 30 fps with closed GOPs, AAC 48 kHz stereo, moov first, no edit list; the game\'s sound placed and faded, or a silent track', () => {
  const a = encodeArgs({ list: 'l.txt', audio: [{ file: 'a0.wav', delay: 2.5 }, { file: 'a1.wav', delay: 2.25 }], seconds: 25, gameEnd: 22.4, out: 'o.mp4' });
  const s = a.join(' ');
  for (const want of ['-f concat -safe 0 -i l.txt', '-i a0.wav', '-i a1.wav', '-c:v libx264', '-profile:v high', '-g 60', 'open-gop=0', '-r 30', '-c:a aac', '-b:a 128k', '-ar 48000', '-ac 2', '-movflags +faststart', '-use_editlist 0', '-t 25.000', '-color_range tv']) assert.ok(s.includes(want), want);
  assert.match(s, /adelay=2500:all=1\[a0\]/);
  assert.match(s, /adelay=2250:all=1\[a1\]/);
  const cut = encodeArgs({ list: 'l.txt', audio: [{ file: 'a0.wav', delay: 2.2, skip: 0.4 }], seconds: 25, gameEnd: 22, out: 'o.mp4' }).join(' ');
  assert.match(cut, /\[1:a\]atrim=start=0\.400,asetpts=PTS-STARTPTS,aresample/, 'sound from before the filming is cut');
  assert.match(s, /amix=inputs=2:normalize=0/);
  assert.match(s, /afade=t=out:st=21\.800:d=0\.6/);
  assert.match(s, /scale=1080:1920/);
  assert.equal(a.at(-1), 'o.mp4');
  const silent = encodeArgs({ list: 'l.txt', audio: [], seconds: 20, gameEnd: 18, out: 'o.mp4' }).join(' ');
  assert.match(silent, /-f lavfi -t 20\.000 -i anullsrc=channel_layout=stereo:sample_rate=48000/);
  assert.match(silent, /-map 1:a/);
  assert.equal(OUT.width / OUT.height, 9 / 16);
});

test('the title cards: 1920 high, the kit\'s header, title and footer; the scripts for the page parse', () => {
  const intro = introCard({ tag: 'Leren', group: 'learning', title: 'De provincies <op> hun plek', lead: 'Kaartpuzzel' }, { tile: 'file:///t.png' });
  assert.match(intro, /\.post\.reel \{ height: 1920px;/);
  assert.match(intro, /De provincies &lt;op&gt; hun plek/);
  assert.match(intro, /<img class="reel-tile" src="file:\/\/\/t\.png">/);
  assert.match(intro, /bazibo\.nl<\/span><span class="promise">vanaf 3 jaar · zonder reclame/);
  const outro = outroCard({ title: 'Speel gratis op bazibo.nl', lead: 'Leerspelletjes' });
  assert.match(outro, /class="post dark reel"/);
  assert.match(outro, /Speel gratis op bazibo\.nl/);
  for (const js of [AUDIO_TAP, FINGER_DOT]) assert.doesNotThrow(() => new Function(js));
  assert.match(AUDIO_TAP, /createScriptProcessor/);
  assert.match(FINGER_DOT, /pointer-events:none/);
  assert.ok(jpegInfo(readFileSync(join(IMG_DIR, REELS[0].cover))).height === 1920);
});

test('a reel in the image host: stage copies the video and cover with the images', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'reel-stage-'));
  const write = process.stdout.write;
  const log = [];
  process.stdout.write = (s) => { log.push(String(s)); return true; };
  try {
    await main(['stage', join(dir, 'out')]);
    for (const p of REELS) for (const f of [p.video, p.cover]) assert.ok(existsSync(join(dir, 'out', f)), f);
    assert.match(log.join(''), /staged \d+ files/);
    // the state is untouched by staging; transition still guards reels like any post
    const s = { posts: {} };
    const q = clone(Q);
    for (const p of q.posts) Object.assign(p, { ig_media_id: null, posted_at: null });
    assert.throws(() => transition(q, s, REELS[0].id, 'approved', { hash: 'x' }), /draft: ask Mark first/);
  } finally {
    process.stdout.write = write;
    rmSync(dir, { recursive: true, force: true });
  }
});
