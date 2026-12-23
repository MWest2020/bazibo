// The Instagram post queues and their approval state: validation, the state machine, pacing and
// the approval mail. One queue per account (ACCOUNTS): social/queue.json for bazibo_app,
// social/<account>/queue.json for the others, each with its own images and state file.
// Pure apart from reading files; no network. How it is used: docs/how-to/social.md.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lint } from './caption.mjs';
import {
  X_IMAGE_MAX_BYTES, X_MAX, X_VIDEO_MAX_BYTES, X_VIDEO_MAX_SECONDS, collaboratorsFor, crosspostOf, crosspostProblems, crossposts, storyFallbackFor, xCaptionFor, xLength, xMediaFor, xSkipReason,
} from './crosspost.mjs';
import { mp4Info, videoProblems } from './mp4.mjs';

export const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const QUEUE_FILE = join(ROOT, 'social', 'queue.json');
export const IMG_DIR = join(ROOT, 'social', 'img');
export const STATE_FILE = process.env.BAZIBO_SOCIAL_STATE
  || join(process.env.XDG_STATE_HOME || join(homedir(), '.local', 'state'), 'bazibo-social', 'state.json');

/**
 * The Instagram accounts the tools may post to, with their IG user ids (the system-user token in
 * bazibo-fb.env is assigned to both). A queue names one of these in `account`; the tools publish to
 * that id and refuse a token that answers with another username.
 */
export const ACCOUNTS = {
  bazibo_app: '17841466631602586',
  markwesterweel: '17841434802381784', // Mark's own account (Mark, 3 Dec 2026)
};
export const DEFAULT_ACCOUNT = 'bazibo_app';
const knownAccount = (a) => Object.hasOwn(ACCOUNTS, a) || (() => { throw new Error(`unknown account ${a}: one of ${Object.keys(ACCOUNTS).join(', ')}`); })();
/** social/queue.json for bazibo_app, social/<account>/queue.json for another account. */
export const queueFileFor = (account) => (knownAccount(account) && account === DEFAULT_ACCOUNT ? QUEUE_FILE : join(ROOT, 'social', account, 'queue.json'));
/** social/img for bazibo_app, social/<account>/img for another account. */
export const imgDirFor = (account) => (knownAccount(account) && account === DEFAULT_ACCOUNT ? IMG_DIR : join(ROOT, 'social', account, 'img'));
/** The image folder of a queue's account (bazibo_app's when the account is unknown; validateQueue refuses those). */
const accountImgDir = (q) => (Object.hasOwn(ACCOUNTS, q.account || '') ? imgDirFor(q.account) : IMG_DIR);
/** The state file for bazibo_app (STATE_FILE), and <its folder>/<account>/state.json for another: one state, one lock, per account. */
export const stateFileFor = (account) => (knownAccount(account) && account === DEFAULT_ACCOUNT ? STATE_FILE : join(dirname(STATE_FILE), account, 'state.json'));

export const STATUSES = ['draft', 'awaiting-approval', 'approved', 'posted', 'rejected'];
/** Which status may follow which. `posted` is final; only post-due (or mark-posted, for a post Mark put online himself) sets it. */
export const NEXT = {
  draft: ['awaiting-approval', 'approved'], // approved straight from draft only for auto_approve_releases
  'awaiting-approval': ['approved', 'rejected', 'draft'],
  approved: ['posted', 'draft'],
  rejected: ['draft'],
  posted: [],
};

// Instagram's limits for a feed post (Graph API reference for POST /<IG_ID>/media, checked 2 Dec 2026)
export const LIMITS = {
  captionChars: 2200, hashtags: 30, mentions: 20, altChars: 1000, carouselMax: 20,
  maxBytes: 8 * 1024 * 1024, minWidth: 320, maxWidth: 1440, minRatio: 4 / 5, maxRatio: 1.91,
};
export const WANT = { width: 1080, height: 1350 }; // the kit's size (4:5), what every queued image is
// a reel's cover (cover_url): JPEG, 8 MB, 9:16 recommended (Graph API reference, checked 10 Dec 2026)
export const COVER = { width: 1080, height: 1920 };
export const KINDS = ['kit', 'release', 'reel'];

/** A reel: one video (`video`, an MP4 under the account's img/ folder) and an optional `cover` JPEG, no `images`. */
export const isReel = (post) => post.kind === 'reel';
/** Every file a post publishes, in order: its images, or a reel's video and cover. [{ file, type }] */
export const mediaFiles = (post) => (isReel(post)
  ? [{ file: post.video, type: 'video/mp4' }, ...(post.cover ? [{ file: post.cover, type: 'image/jpeg' }] : [])]
  : (post.images || []).map((im) => ({ file: im.file, type: 'image/jpeg' })));

/* ---------- images ---------- */

/** Width, height and kind of a JPEG from its bytes (the SOF marker), or null when it is not a JPEG. */
export function jpegInfo(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    const len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7), progressive: m === 0xc2 };
    }
    if (m === 0xda) return null; // image data before a frame header
    i += 2 + len;
  }
  return null;
}

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Problems with one image file for Instagram (empty when fine). */
export function imageProblems(buf, name) {
  const info = jpegInfo(buf);
  if (!info) return [`${name}: not a JPEG (Instagram takes JPEG only)`];
  const out = [];
  if (buf.length > LIMITS.maxBytes) out.push(`${name}: ${buf.length} bytes, more than 8 MB`);
  if (info.width !== WANT.width || info.height !== WANT.height) out.push(`${name}: ${info.width}x${info.height}, not ${WANT.width}x${WANT.height}`);
  const ratio = info.width / info.height;
  if (ratio < LIMITS.minRatio - 1e-9 || ratio > LIMITS.maxRatio) out.push(`${name}: aspect ratio ${ratio.toFixed(3)} is outside 4:5 to 1.91:1`);
  return out;
}

/** Problems with a reel's cover image (empty when fine): JPEG, 1080x1920, under 8 MB. */
export function coverProblems(buf, name) {
  const info = jpegInfo(buf);
  if (!info) return [`${name}: not a JPEG (a reel cover is JPEG only)`];
  const out = [];
  if (buf.length > LIMITS.maxBytes) out.push(`${name}: ${buf.length} bytes, more than 8 MB`);
  if (info.width !== COVER.width || info.height !== COVER.height) out.push(`${name}: ${info.width}x${info.height}, not ${COVER.width}x${COVER.height} (9:16)`);
  return out;
}

/* ---------- the queue ---------- */

export function loadQueue(file = QUEUE_FILE) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

export const hashtagCount = (s) => (s.match(/(^|\s)#[\p{L}\p{N}_]+/gu) || []).length;
export const mentionCount = (s) => (s.match(/(^|\s)@[\w.]+/g) || []).length;

/** Content-rule warnings for a post that its `lint_allow` does not cover. */
export function lintPost(post) {
  const allow = post.lint_allow || [];
  const found = [...new Set([post.caption, ...(post.images || []).map((i) => i.alt)].flatMap(lint))];
  return found.filter((w) => !allow.some((a) => w.startsWith(a)));
}

/**
 * Checks the queue: the settings, and per post its fields, caption and alt text limits and the
 * content rules. With `imgDir`, also every image file. Returns a list of problems (empty = fine).
 */
export function validateQueue(q, { imgDir } = {}) {
  const errs = [];
  const p = q.pacing || {};
  if (!Object.hasOwn(ACCOUNTS, q.account || '')) errs.push(`account must be one of ${Object.keys(ACCOUNTS).join(', ')}`);
  if (!/^https:\/\/[^/]+$/.test(q.media_base || '')) errs.push('media_base must be https://host, without a path or trailing slash');
  // the host follows the token (instagram.mjs HOSTS); the queue only pins the API version
  if (!/^v\d+\.\d+$/.test(q.graph?.version || '') || Object.keys(q.graph || {}).some((k) => k !== 'version')) errs.push('graph is { "version": "vNN.0" } (the host follows the token)');
  // Mark, 2 Dec 2026: "max 1 post (carrousel) per dag"; a carousel is one post
  if (!(Number.isInteger(p.min_days_between) && p.min_days_between >= 1)) errs.push('pacing.min_days_between must be a whole number >= 1 (at most one post a day)');
  if (!Array.isArray(p.weekdays) || !p.weekdays.length || p.weekdays.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) errs.push('pacing.weekdays lists ISO weekdays 1 (Mon) to 7 (Sun)');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time || '')) errs.push('pacing.time is HH:MM');
  if (!(Number.isInteger(p.window_minutes) && p.window_minutes > 0 && p.window_minutes <= 24 * 60)) errs.push('pacing.window_minutes must be 1 to 1440');
  try { new Intl.DateTimeFormat('en', { timeZone: p.timezone }); } catch { errs.push(`pacing.timezone is not a time zone: ${p.timezone}`); }
  if (typeof q.auto_approve_releases !== 'boolean') errs.push('auto_approve_releases must be true or false');
  if (!Array.isArray(q.posts)) return [...errs, 'posts is missing'];
  errs.push(...crosspostProblems(q, ACCOUNTS));
  if (imgDir && crosspostOf(q)?.x) {
    for (const post of q.posts) {
      if (xSkipReason(q, post)) continue;
      for (const m of xMediaFor(q, post)) {
        const path = m.file && join(imgDir, m.file);
        if (m.type === 'image/jpeg' && path && existsSync(path) && readFileSync(path).length > X_IMAGE_MAX_BYTES) errs.push(`post ${post.id}: ${m.file} is over 5 MB, X takes images up to 5 MB`);
        if (m.type === 'video/mp4' && path && existsSync(path)) {
          if (readFileSync(path).length > X_VIDEO_MAX_BYTES) errs.push(`post ${post.id}: ${m.file} is over 512 MB, X takes videos up to 512 MB`);
          const secs = reelSeconds(post, imgDir);
          if (secs && secs > X_VIDEO_MAX_SECONDS) errs.push(`post ${post.id}: ${m.file} is ${Math.round(secs)} s, X takes videos up to ${X_VIDEO_MAX_SECONDS} s`);
        }
      }
    }
  }
  const ids = new Set();
  const files = new Set();
  for (const post of q.posts) {
    const at = `post ${post.id || '?'}`;
    if (!/^[a-z0-9][a-z0-9-]*$/.test(post.id || '')) errs.push(`${at}: id must be a-z, 0-9 and -`);
    if (ids.has(post.id)) errs.push(`${at}: id used twice`);
    ids.add(post.id);
    if (!post.title) errs.push(`${at}: title is missing`);
    if (!KINDS.includes(post.kind)) errs.push(`${at}: kind is kit, release or reel`);
    if (post.not_before !== null && !/^\d{4}-\d{2}-\d{2}$/.test(post.not_before || '')) errs.push(`${at}: not_before is null or YYYY-MM-DD`);
    if (post.status !== undefined && !STATUSES.includes(post.status)) errs.push(`${at}: status is one of ${STATUSES.join(', ')}`);
    if (post.ig_media_id != null && !/^\d+$/.test(String(post.ig_media_id))) errs.push(`${at}: ig_media_id is null or digits`);
    if (post.preface !== undefined && (typeof post.preface !== 'string' || !post.preface.trim())) errs.push(`${at}: preface is a non-empty text when present`);
    if (post.hold !== undefined && (typeof post.hold !== 'string' || !post.hold.trim())) errs.push(`${at}: hold is a non-empty text (why it waits) when present`);
    if (post.expires !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(post.expires || '')) errs.push(`${at}: expires is YYYY-MM-DD (the last day it may go out) when present`);
    else if (post.expires && post.not_before && post.expires < post.not_before) errs.push(`${at}: expires is before not_before`);
    const cap = post.caption || '';
    if (!cap.trim()) errs.push(`${at}: caption is empty`);
    if ([...cap].length > LIMITS.captionChars) errs.push(`${at}: caption is ${[...cap].length} characters, Instagram takes ${LIMITS.captionChars}`);
    if (hashtagCount(cap) > LIMITS.hashtags) errs.push(`${at}: ${hashtagCount(cap)} hashtags, Instagram takes ${LIMITS.hashtags}`);
    if (mentionCount(cap) > LIMITS.mentions) errs.push(`${at}: ${mentionCount(cap)} @-tags, Instagram takes ${LIMITS.mentions}`);
    for (const w of lintPost(post)) errs.push(`${at}: content rule: ${w}`);
    if (isReel(post)) { errs.push(...reelProblems(post, at, files, imgDir)); continue; }
    if (post.video !== undefined || post.cover !== undefined || post.thumb_offset !== undefined) errs.push(`${at}: video, cover and thumb_offset are for a reel (kind reel) only`);
    const imgs = post.images || [];
    if (imgs.length < 1 || imgs.length > LIMITS.carouselMax) errs.push(`${at}: 1 to ${LIMITS.carouselMax} images`);
    for (const [i, im] of imgs.entries()) {
      const name = `${at} image ${i + 1}`;
      if (!/^[a-z0-9-]+\/[a-z0-9-]+\.jpg$/.test(im.file || '')) errs.push(`${name}: file is <dir>/<name>.jpg under the account's img/ folder`);
      if (files.has(im.file)) errs.push(`${name}: ${im.file} is used twice`);
      files.add(im.file);
      if (!im.alt?.trim()) errs.push(`${name}: alt text is missing`);
      else if ([...im.alt].length > LIMITS.altChars) errs.push(`${name}: alt text is ${[...im.alt].length} characters, Instagram takes ${LIMITS.altChars}`);
      if (imgDir && im.file) {
        const path = join(imgDir, im.file);
        if (!existsSync(path)) errs.push(`${name}: ${path} does not exist`);
        else errs.push(...imageProblems(readFileSync(path), `${name} (${im.file})`));
      }
    }
  }
  return errs;
}

/** The fields and files of one reel (see validateQueue); `files` collects the names used so far. */
function reelProblems(post, at, files, imgDir) {
  const errs = [];
  if (post.images !== undefined) errs.push(`${at}: a reel has a video (and a cover), no images`);
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\.mp4$/.test(post.video || '')) errs.push(`${at}: video is <dir>/<name>.mp4 under the account's img/ folder`);
  if (post.cover !== undefined && !/^[a-z0-9-]+\/[a-z0-9-]+\.jpg$/.test(post.cover || '')) errs.push(`${at}: cover is <dir>/<name>.jpg under the account's img/ folder, when present`);
  if (post.thumb_offset !== undefined && !(Number.isInteger(post.thumb_offset) && post.thumb_offset >= 0)) errs.push(`${at}: thumb_offset is milliseconds into the video (a whole number >= 0)`);
  if (post.thumb_offset !== undefined && post.cover !== undefined) errs.push(`${at}: a cover or a thumb_offset, not both (Instagram ignores thumb_offset when there is a cover)`);
  // Instagram takes no alt text for a reel (alt_text is "for image posts only"; checked 10 Dec 2026)
  if (post.alt !== undefined) errs.push(`${at}: a reel has no alt text (the Graph API takes alt_text for images only)`);
  for (const f of [post.video, post.cover].filter(Boolean)) {
    if (files.has(f)) errs.push(`${at}: ${f} is used twice`);
    files.add(f);
  }
  if (imgDir && /\.mp4$/.test(post.video || '')) {
    const path = join(imgDir, post.video);
    if (!existsSync(path)) errs.push(`${at} video: ${path} does not exist`);
    else errs.push(...videoProblems(readFileSync(path), `${at} video (${post.video})`));
  }
  if (imgDir && /\.jpg$/.test(post.cover || '')) {
    const path = join(imgDir, post.cover);
    if (!existsSync(path)) errs.push(`${at} cover: ${path} does not exist`);
    else errs.push(...coverProblems(readFileSync(path), `${at} cover (${post.cover})`));
  }
  return errs;
}

export const findPost = (q, id) => q.posts.find((p) => p.id === id);
export const imageUrl = (q, im) => `${q.media_base}/${im.file}`;
/** The public URL of a file under the account's img/ folder. */
export const mediaUrl = (q, file) => `${q.media_base}/${file}`;
/** A reel's length in seconds, from its MP4 (null when unreadable). */
export function reelSeconds(post, imgDir = IMG_DIR) {
  try { const i = mp4Info(readFileSync(join(imgDir, post.video))); return i?.duration ?? i?.video?.duration ?? null; } catch { return null; }
}

/**
 * A fingerprint of what Mark approves: caption, alt texts and the image bytes; for a reel the
 * caption, the video and cover bytes and the thumb_offset.
 */
export function contentHash(post, imgDir = IMG_DIR) {
  if (isReel(post)) {
    const file = (f) => (f ? { file: f, sha: sha256(readFileSync(join(imgDir, f))) } : null);
    return sha256(JSON.stringify({ kind: 'reel', caption: post.caption, video: file(post.video), cover: file(post.cover), thumb_offset: post.thumb_offset ?? null }));
  }
  return sha256(JSON.stringify({
    caption: post.caption,
    images: post.images.map((im) => ({ file: im.file, alt: im.alt, sha: sha256(readFileSync(join(imgDir, im.file))) })),
  }));
}

/** A fingerprint of what goes to X: its text and the bytes of its media, in order. */
export function xHash(q, post, imgDir = accountImgDir(q)) {
  return sha256(JSON.stringify({ text: xCaptionFor(q, post), media: xMediaFor(q, post).map((m) => ({ file: m.file, sha: sha256(readFileSync(join(imgDir, m.file))) })) }));
}

/**
 * What Mark approves with one akkoord: the Instagram post (contentHash) and, when the queue
 * cross-posts (Mark, 11 Dec 2026), the X text and media and the Collab (with its story fallback).
 * For a post that is not cross-posted it is contentHash itself, so Mark's own queue is unchanged.
 */
export function approvalHash(q, post, imgDir = accountImgDir(q)) {
  const ig = contentHash(post, imgDir);
  if (!crossposts(q, post)) return ig;
  return sha256(JSON.stringify({
    v: 2, ig,
    x: xSkipReason(q, post) ? null : xHash(q, post, imgDir),
    collaborators: collaboratorsFor(q, post),
    story_fallback: storyFallbackFor(q, post),
  }));
}

/**
 * Which approval a post's approved hash is: 'all' (Instagram, X and the Collab, as the mail showed
 * since 11 Dec 2026), 'instagram' (an akkoord from before, for the Instagram post only: it goes out
 * without X and Collab, and X gets it through the catch-up), or null when the content changed.
 */
export function approvalScope(q, post, hash, imgDir = accountImgDir(q)) {
  if (!hash) return null;
  if (hash === approvalHash(q, post, imgDir)) return 'all';
  if (hash === contentHash(post, imgDir)) return 'instagram';
  return null;
}

/* ---------- the approval state (outside git, on the posting host) ---------- */

export function loadState(file = STATE_FILE) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { posts: {} };
}

export function saveState(state, file = STATE_FILE) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
  renameSync(tmp, file);
}

/** A post with its effective status: posted when git has its media id, else the host's state, else the queue's. */
export function view(q, state, post) {
  const s = state.posts?.[post.id] || {};
  const posted = post.ig_media_id || s.ig_media_id;
  return {
    ...post,
    status: post.ig_media_id ? 'posted' : s.status || post.status || 'draft',
    ig_media_id: posted || null,
    posted_at: post.posted_at || s.posted_at || null,
    permalink: s.permalink || null,
    asked_hash: s.asked_hash || null,
    approved_hash: s.approved_hash || null,
    container_id: s.container_id || null,
    history: s.history || [],
  };
}
export const views = (q, state) => q.posts.map((p) => view(q, state, p));

/** Moves a post to another status, or throws when that move is not allowed. Mutates and returns state. */
export function transition(q, state, id, to, { at = new Date(), by = 'cli', note, hash, extra = {} } = {}) {
  const post = findPost(q, id);
  if (!post) throw new Error(`no post ${id} in the queue`);
  const from = view(q, state, post).status;
  if (!NEXT[from]?.includes(to)) throw new Error(`${id} is ${from}; it cannot become ${to}`);
  if (to === 'approved' && !hash) throw new Error('approving needs the content hash');
  if (to === 'approved' && from === 'draft' && !(by === 'auto' && autoApproves(q, post))) {
    throw new Error(`${id} is a draft: ask Mark first (only releases with auto_approve_releases skip the mail)`);
  }
  state.posts ||= {};
  const s = (state.posts[id] ||= { history: [] });
  s.status = to;
  s.history = [...(s.history || []), { at: at.toISOString(), from, to, by, ...(note ? { note } : {}) }];
  if (to === 'approved') s.approved_hash = hash;
  if (to === 'draft') { delete s.asked_hash; delete s.approved_hash; delete s.container_id; delete s.collab_invited; delete s.collab_handles; delete s.collab_error; }
  Object.assign(s, extra);
  return state;
}

/* ---------- pacing ---------- */

const WD = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
/** The local date (YYYY-MM-DD), minutes after midnight and ISO weekday of `date` in `tz`. */
export function localParts(date, tz) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute), weekday: WD[p.weekday] };
}
const dayNum = (ymd) => Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10)) / 86400000;
const fromDayNum = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
export const addDays = (ymd, n) => fromDayNum(dayNum(ymd) + n);
const weekdayOf = (ymd) => ((new Date(dayNum(ymd) * 86400000).getUTCDay() + 6) % 7) + 1;
const slotStart = (pacing) => Number(pacing.time.slice(0, 2)) * 60 + Number(pacing.time.slice(3, 5));

/** Is `now` inside a posting window (a chosen weekday, from pacing.time for window_minutes)? */
export function slotOpen(now, pacing) {
  const l = localParts(now, pacing.timezone);
  const start = slotStart(pacing);
  return pacing.weekdays.includes(l.weekday) && l.minutes >= start && l.minutes < start + pacing.window_minutes;
}

/** The local date of the last post (from git or the host's state), or null. */
export function lastPostedDate(q, state) {
  const dates = views(q, state).filter((v) => v.status === 'posted' && v.posted_at)
    .map((v) => localParts(new Date(v.posted_at), q.pacing.timezone).date);
  return dates.sort().at(-1) || null;
}

/**
 * Whether a post's `expires` date has passed (Amsterdam time) without it going out: a post about one
 * day (the Sunday recap, Mark 11 Dec 2026) is then skipped like a rejected one and never blocks.
 */
export const expired = (v, today) => !!v.expires && v.status !== 'posted' && today > v.expires;
const todayIn = (q, now) => localParts(now, q.pacing?.timezone || 'Europe/Amsterdam').date;

/** The first post still to go, in queue order (rejected and expired posts are skipped, they never block). */
export const nextInLine = (q, state, now = new Date()) => {
  const today = todayIn(q, now);
  return views(q, state).find((v) => v.status !== 'posted' && v.status !== 'rejected' && !expired(v, today)) || null;
};

/**
 * Which post may go out now: only the first one in line, only when approved with the content Mark
 * approved, and only in a posting window, on or after its not_before date and min_days_between
 * after the last post. Returns { post, reason }: post is null when nothing is due, with the reason.
 */
export function duePost(q, state, now, { imgDir = accountImgDir(q) } = {}) {
  const v = nextInLine(q, state, now);
  if (!v) return { post: null, reason: 'the queue is empty: everything is posted or rejected' };
  if (v.hold) return { post: null, reason: `${v.id} is on hold: ${v.hold}` };
  if (v.status !== 'approved') return { post: null, reason: `${v.id} is next and is ${v.status}, not approved` };
  const scope = approvalScope(q, v, v.approved_hash, imgDir);
  if (!scope) return { post: null, reason: `${v.id} changed after it was approved: ask again (reopen, then ask)` };
  const pacing = q.pacing;
  const today = localParts(now, pacing.timezone).date;
  if (v.not_before && today < v.not_before) return { post: null, reason: `${v.id} waits until ${v.not_before}` };
  const last = lastPostedDate(q, state);
  if (last && dayNum(today) - dayNum(last) < pacing.min_days_between) {
    return { post: null, reason: `last post on ${last}; the next one from ${addDays(last, pacing.min_days_between)}` };
  }
  if (!slotOpen(now, pacing)) return { post: null, reason: `not a posting window (weekdays ${pacing.weekdays.join(',')}, ${pacing.time} for ${pacing.window_minutes} min, ${pacing.timezone})` };
  return { post: v, reason: 'due', scope };
}

/**
 * Whether post `id` may go out now on command (post-now; Mark, 12 Dec 2026: "dat moet ook op
 * commando kunnen indien het niet automatisch lukt"): approved, with the content Mark approved, not
 * posted, not on hold, not expired, and nothing posted today (one post a day stays). Queue order,
 * not_before and the posting window do not apply: Mark asked for it now. Returns { post, scope,
 * reason }; post is null when it may not, with the reason.
 */
export function nowPost(q, state, id, now, { imgDir = accountImgDir(q), allowSecondToday = false } = {}) {
  const p = findPost(q, id);
  if (!p) return { post: null, reason: `no post ${id}` };
  const v = view(q, state, p);
  if (v.status === 'posted' || v.ig_media_id) return { post: null, reason: `${id} is posted already${v.permalink ? ` (${v.permalink})` : v.ig_media_id ? ` (media ${v.ig_media_id})` : ''}` };
  if (v.status !== 'approved') return { post: null, reason: `${id} is ${v.status}, not approved` };
  if (v.hold) return { post: null, reason: `${id} is on hold: ${v.hold}` };
  const today = todayIn(q, now);
  if (expired(v, today)) return { post: null, reason: `${id} expired on ${v.expires}` };
  const scope = approvalScope(q, v, v.approved_hash, imgDir);
  if (!scope) return { post: null, reason: `${id} changed after it was approved: ask again (reopen, then ask)` };
  if (lastPostedDate(q, state) === today && !allowSecondToday) return { post: null, reason: `there is a post from today already (${today}); at most one post a day (Mark can lift it for one post: --allow-second-today)` };
  return { post: v, scope, reason: lastPostedDate(q, state) === today ? 'on command, second post today on Mark\'s word' : 'on command' };
}

/**
 * The earliest date each remaining post could go out, if Mark approves in time: the first posting
 * weekday on or after today (tomorrow once today's window has passed), its not_before and
 * min_days_between after the post before it. Returns [{ id, status, date }] in queue order.
 */
export function plan(q, state, now) {
  const pacing = q.pacing;
  const l = localParts(now, pacing.timezone);
  let from = l.minutes >= slotStart(pacing) + pacing.window_minutes ? addDays(l.date, 1) : l.date;
  let last = lastPostedDate(q, state);
  const out = [];
  for (const v of views(q, state)) {
    if (v.status === 'posted' || v.status === 'rejected' || expired(v, l.date)) continue;
    if (v.hold) break; // a held post has no date, and the posts after it wait behind it
    let d = from;
    if (v.not_before && d < v.not_before) d = v.not_before;
    if (last && dayNum(d) - dayNum(last) < pacing.min_days_between) d = addDays(last, pacing.min_days_between);
    for (let i = 0; i < 14 && !pacing.weekdays.includes(weekdayOf(d)); i++) d = addDays(d, 1);
    // too late for its day: it will be skipped, so the posts after it do not wait for it
    if (v.expires && d > v.expires) continue;
    out.push({ id: v.id, status: v.status, date: d });
    last = d;
    from = d;
  }
  return out;
}

/**
 * Which post to ask Mark about: one mail at a time. Nothing while a post awaits his answer or an
 * approved one has not gone out yet; else the first draft in line. Returns { post, reason }.
 */
export function nextToAsk(q, state, now = new Date()) {
  const today = todayIn(q, now);
  const all = views(q, state).filter((v) => !expired(v, today));
  const waiting = all.find((v) => v.status === 'awaiting-approval');
  if (waiting) return { post: null, reason: `${waiting.id} is still awaiting approval` };
  const v = nextInLine(q, state, now);
  // an approved post blocks the next mail while it is first in line; one approved for later in the
  // queue (Mark, 10 Dec 2026, on reel-aankleden-disco: "ergens volgende week. kun je een andere reel
  // klaarzetten?") lets the draft before it be asked
  const approved = all.find((x) => x.status === 'approved');
  if (approved && approved.id === v?.id) return { post: null, reason: `${approved.id} is approved and not posted yet` };
  if (!v) return { post: null, reason: 'nothing left to ask about' };
  // a post that waits for something other than a date (Mark, 4 Dec 2026: the Nines post waits for
  // the €1 wall in Play production): no mail until the hold is taken out of the queue by a PR
  if (v.hold) return { post: null, reason: `${v.id} is on hold: ${v.hold}` };
  if (v.status !== 'draft') return { post: null, reason: `${v.id} is next and is ${v.status}` };
  return { post: v, reason: 'next draft' };
}

/** True when this post may skip Mark's mail: only releases, and only with auto_approve_releases on. */
// never the Sunday recap (Mark, 11 Dec 2026): it always goes by his akkoord, whatever the setting
export const autoApproves = (q, post) => q.auto_approve_releases === true && post.kind === 'release' && !/^recap-/.test(post.id);

/* ---------- the approval mail ---------- */

const NL_DAYS = ['', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const NL_MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const nlDate = (ymd) => `${NL_DAYS[weekdayOf(ymd)]} ${+ymd.slice(8, 10)} ${NL_MONTHS[+ymd.slice(5, 7) - 1]} ${ymd.slice(0, 4)}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const PRE = 'style="white-space:pre-wrap;font-family:monospace;background:#f4f1ea;padding:12px;border-radius:6px"';

/**
 * What goes to X and to Mark's own account, as mail lines: [{ head }, { line }, { box: [title, text] }].
 * Empty when the post is not cross-posted.
 */
export function crosspostMailParts(q, post) {
  if (!crossposts(q, post)) return [];
  const parts = [{ head: '2. X (het Bazibo-account op X)' }];
  const skip = xSkipReason(q, post);
  if (skip) parts.push({ line: `Deze post gaat niet naar X: ${skip}.` });
  else {
    const t = xCaptionFor(q, post);
    const media = xMediaFor(q, post);
    const n = (post.images || []).length;
    parts.push({ box: [`Tekst op X (${xLength(t)} van ${X_MAX} tekens; X telt een link als 23)`, t] });
    if (isReel(post)) parts.push({ line: 'Beeld op X: hetzelfde filmpje.' });
    else {
      parts.push({ line: `Beeld op X: ${media.length === 1 ? `beeld ${media[0].index}` : `beelden ${media.map((m) => m.index).join(', ')}`}${n > 1 ? ` van de ${n}` : ''}, in die volgorde.` });
      if (n > media.length) parts.push({ line: `X neemt maximaal 4 beelden per post, dus de andere ${n - media.length} gaan niet mee. Liever andere? Zet in je antwoord bijvoorbeeld: X: 1, 3, 5, 8.` });
    }
    parts.push({ line: 'Op hetzelfde moment als op Instagram.' });
  }
  const collab = collaboratorsFor(q, post);
  parts.push({ head: `3. Jouw account (${collab.length ? collab.map((u) => `@${u}`).join(', ') : 'geen'})` });
  if (!collab.length) parts.push({ line: `Geen Collab bij deze post${post.collab_skip ? `: ${post.collab_skip}` : ''}.` });
  else {
    parts.push({ line: `Collab: de post komt ook op het profiel van ${collab.map((u) => `@${u}`).join(', ')}. De uitnodiging accepteer ik meteen namens jou, via de API.` });
    const story = storyFallbackFor(q, post);
    if (story) parts.push({ line: `Lukt de Collab niet, dan komt er een story op @${story} met hetzelfde ${isReel(post) ? 'filmpje' : 'eerste beeld'} en een vermelding van @${q.account}. Een link-sticker kan niet via de API.` });
  }
  return parts;
}

/** The text and HTML body of an approval mail: the intro, the Instagram blocks, then X and Mark's own account. */
function mailBody(q, post, intro, igBlocks, imgDir, htmlLine = (l) => `<p>${esc(l)}</p>`) {
  const more = crosspostMailParts(q, post);
  const parts = [
    ...(more.length ? [{ line: 'Eén akkoord geldt voor alle drie: Instagram, X en jouw eigen account.' }, { head: `1. Instagram (@${q.account})` }] : []),
    ...igBlocks.map((b) => ({ box: b })),
    ...more,
  ];
  const outro = more.length
    ? ['Antwoord akkoord of niet. Eén akkoord is voor alle drie.', 'Bij niet: zet erbij wat er anders moet (ook als het alleen X of jouw account is). Dan pas ik het aan en stuur ik een nieuwe mail.']
    : ['Antwoord akkoord of niet.', 'Bij niet: zet erbij wat er anders moet. Dan pas ik het aan en stuur ik een nieuwe mail.'];
  // Mark, 12 Dec 2026: when the round cannot publish it, one word puts it online (post-now)
  outro.push('Lukt het automatisch niet? Antwoord dan "nu" en hij gaat meteen online.');
  const text = [...intro, '', ...parts.flatMap((p) => (p.head ? [`== ${p.head} ==`, ''] : p.line ? [p.line, ''] : [`${p.box[0]}:`, '', '```', p.box[1], '```', ''])), ...outro, ''].join('\n');
  const html = [
    ...intro.map((l) => (l ? htmlLine(l) : '')),
    ...parts.map((p) => (p.head ? `<h3>${esc(p.head)}</h3>` : p.line ? `<p>${esc(p.line)}</p>` : `<p><b>${esc(p.box[0])}:</b></p>\n<pre ${PRE}>${esc(p.box[1])}</pre>`)),
    `<p><b>${esc(outro[0])}</b><br>${esc(outro[1])}</p>`,
    ...outro.slice(2).map((l) => `<p>${esc(l)}</p>`),
  ].filter(Boolean).join('\n');
  return { text, html };
}

/**
 * The mail that asks Mark to approve one post: to, subject, attachments (absolute paths, in
 * order), and the body as text and as HTML (captions and alt texts in code boxes).
 */
export function approvalMail(q, post, { date, imgDir = accountImgDir(q) } = {}) {
  if (isReel(post)) return reelMail(q, post, { date, imgDir });
  const n = post.images.length;
  const names = post.images.map((im, i) => `${post.id}-${i + 1}.jpg`);
  const intro = [
    'Hoi Mark,',
    '',
    ...(post.preface ? [post.preface, ''] : []),
    crossposts(q, post) ? `Dit is de volgende post van @${q.account}, voor Instagram, X en jouw eigen account, ter akkoord.` : `Dit is de volgende post voor Instagram (@${q.account}), ter akkoord.`,
    '',
    `Titel: ${post.title} (${post.id})`,
    n > 1 ? `Beelden: een carrousel van ${n}, in de bijlage in deze volgorde: ${names.join(', ')}` : `Beeld: 1, in de bijlage: ${names[0]}`,
    date ? `Gaat online: op zijn vroegst ${nlDate(date)} rond ${q.pacing.time}, als je vóór die tijd akkoord geeft.` : null,
    post.note ? `Let op: ${post.note}` : null,
  ].filter((l) => l !== null);
  const igBlocks = [['Bijschrift', post.caption], ...post.images.map((im, i) => [n > 1 ? `Alt-tekst beeld ${i + 1}` : 'Alt-tekst', im.alt])];
  const { text, html } = mailBody(q, post, intro, igBlocks, imgDir);
  return {
    to: q.approval_to,
    // bazibo_app keeps the subject the daily round already looks for; another account is named in it
    subject: q.account === DEFAULT_ACCOUNT ? `Instagram-post ter akkoord: ${post.title}` : `Instagram-post ter akkoord (@${q.account}): ${post.title}`,
    attachments: post.images.map((im, i) => ({ path: join(imgDir, im.file), name: names[i], content_type: 'image/jpeg' })),
    text,
    html,
  };
}

/**
 * The approval mail of a reel: the link to the video on the image host (where Instagram fetches it,
 * so Mark watches exactly what goes out), its length, the cover as the attachment, and the caption.
 */
function reelMail(q, post, { date, imgDir }) {
  const secs = reelSeconds(post, imgDir);
  const url = mediaUrl(q, post.video);
  const coverName = `${post.id}-omslag.jpg`;
  const intro = [
    'Hoi Mark,',
    '',
    ...(post.preface ? [post.preface, ''] : []),
    `Dit is de volgende post ${crossposts(q, post) ? `van @${q.account}, voor Instagram, X en jouw eigen account` : `voor Instagram (@${q.account})`}, ter akkoord: een reel (een filmpje${secs ? ` van ${Math.round(secs)} seconden` : ''}, staand), die ook in de feed komt.`,
    '',
    `Titel: ${post.title} (${post.id})`,
    `Bekijk het filmpje: ${url}`,
    post.cover ? `Omslag: in de bijlage (${coverName}).` : `Omslag: het beeld na ${((post.thumb_offset || 0) / 1000).toFixed(1)} seconden.`,
    date ? `Gaat online: op zijn vroegst ${nlDate(date)} rond ${q.pacing.time}, als je vóór die tijd akkoord geeft.` : null,
    post.note ? `Let op: ${post.note}` : null,
    'Alt-tekst: Instagram neemt bij een reel geen alt-tekst aan (alleen bij foto\'s).',
  ].filter((l) => l !== null);
  const line = (l) => (l.startsWith('Bekijk het filmpje: ') ? `<p>Bekijk het filmpje: <a href="${esc(url)}">${esc(url)}</a></p>` : `<p>${esc(l)}</p>`);
  const { text, html } = mailBody(q, post, intro, [['Bijschrift', post.caption]], imgDir, line);
  return {
    to: q.approval_to,
    // the same subject start as a post, which the daily round looks for; "(reel)" at the end
    subject: q.account === DEFAULT_ACCOUNT ? `Instagram-post ter akkoord: ${post.title} (reel)` : `Instagram-post ter akkoord (@${q.account}): ${post.title} (reel)`,
    attachments: post.cover ? [{ path: join(imgDir, post.cover), name: coverName, content_type: 'image/jpeg' }] : [],
    video_url: url,
    text,
    html,
  };
}
