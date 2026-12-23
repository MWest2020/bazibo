// The Instagram Graph API for publishing one image, a carousel or a reel, with either of two tokens:
//   facebook   a Meta system-user token (FB_TOKEN, EAA.../EAB...) plus IG_USER_ID, in
//              ~/.config/instagram/bazibo-fb.env, on graph.facebook.com. It does not expire. Preferred.
//   instagram  an Instagram Login token (IG_ACCESS_TOKEN, IG...) in ~/.config/instagram/bazibo.env, on
//              graph.instagram.com. It lasts 60 days and is refreshed. Used only when there is no fb file.
// `fetch` and `sleep` are passed in, so the tests run without a network. The token is never printed:
// every error message is passed through redact().
// Endpoints (developers.facebook.com/docs/instagram-platform, checked 2 Dec 2026; Graph API v27.0):
//   GET  /<IG_ID>?fields=id,username             facebook: the account behind IG_USER_ID
//   GET  /me?fields=user_id,username            instagram: user_id is the <IG_ID> for publishing
//   GET  /<IG_ID>/media?fields=id,caption,timestamp   the duplicate and one-a-day check
//   POST /<IG_ID>/media                          image_url, alt_text, caption | is_carousel_item=true
//   POST /<IG_ID>/media                          media_type=CAROUSEL, children=<id,id,...>, caption
//   POST /<IG_ID>/media                          media_type=REELS, video_url, caption, share_to_feed=true,
//                                                cover_url | thumb_offset (checked 10 Dec 2026; no alt_text
//                                                for reels: "for image posts only")
//   POST /<IG_ID>/media                          media_type=REELS, upload_type=resumable, caption, ... (no
//                                                video_url): a resumable upload, Facebook Login only
//   POST rupload.facebook.com/ig-api-upload/<version>/<container>   the video's bytes, headers
//                                                Authorization: OAuth <token>, offset: 0, file_size: <bytes>
//                                                (checked 12 Dec 2026; used for reels since then, #364)
//   GET  /<container>?fields=status_code         EXPIRED, ERROR, FINISHED, IN_PROGRESS, PUBLISHED
//   GET  /<IG_ID>/content_publishing_limit       quota_usage, config
//   POST /<IG_ID>/media_publish                  creation_id=<container> -> { id: <IG media id> }
// Collab and story (checked 11 Dec 2026, v27.0):
//   collaborators=["<username>"]                 on the image, carousel or reel container: "For Feed
//                                                image, Reels and Carousels only. A list of up to 3
//                                                instagram usernames"; not on carousel items, not for stories
//   GET  /<COLLAB_IG_ID>/collaboration_invites   the invites of the invited account (Facebook Login only)
//   POST /<COLLAB_IG_ID>/collaboration_invites   media_id, accept=true -> { success }; 50 calls a day
//   POST /<IG_ID>/media                          media_type=STORIES, image_url | video_url,
//                                                user_tags=[{"username":...}] (a mention; x/y optional for
//                                                stories). No link sticker: "Publishing stickers (i.e., link,
//                                                poll, location) is not supported"
import { existsSync, lstatSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** The API host per token kind. */
export const HOSTS = { facebook: 'https://graph.facebook.com', instagram: 'https://graph.instagram.com' };

/** The Instagram Login token file: IG_ENV_FILE, else ~/.config/instagram/bazibo.env (read at call time). */
export const tokenFile = () => process.env.IG_ENV_FILE || join(homedir(), '.config', 'instagram', 'bazibo.env');
/** The system-user token file: FB_ENV_FILE, else ~/.config/instagram/bazibo-fb.env (read at call time). */
export const fbTokenFile = () => process.env.FB_ENV_FILE || join(homedir(), '.config', 'instagram', 'bazibo-fb.env');

/** The KEY=VALUE pairs of a private file (mode 0600 or stricter). Errors never contain a value. */
function readEnvFile(file) {
  if (!existsSync(file)) throw new Error(`no token file at ${file} (docs/how-to/social.md, "The token")`);
  const mode = statSync(file).mode & 0o777;
  if (mode & 0o077) throw new Error(`${file} is readable by others (mode ${mode.toString(8)}): chmod 600 it`);
  const vars = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) vars[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return vars;
}

/** Reads IG_ACCESS_TOKEN (Instagram Login) from a KEY=VALUE file. Throws with a clear message (never the token). */
export function loadToken(file = tokenFile()) {
  const token = readEnvFile(file).IG_ACCESS_TOKEN;
  if (!token) throw new Error(`${file} has no IG_ACCESS_TOKEN= line yet`);
  if (/^EA/.test(token)) throw new Error(`${file} holds a Facebook token (EA...) as IG_ACCESS_TOKEN; a system-user token goes in ${fbTokenFile()} as FB_TOKEN, with IG_USER_ID`);
  if (!/^IG/.test(token)) throw new Error(`${file}: the token does not start with IG, so it is not an Instagram User access token`);
  return token;
}

/** Reads FB_TOKEN (a system-user token, EAA.../EAB...) and IG_USER_ID from the fb file. Never prints the token. */
export function loadFbToken(file = fbTokenFile()) {
  const vars = readEnvFile(file);
  const token = vars.FB_TOKEN;
  if (!token) throw new Error(`${file} has no FB_TOKEN= line`);
  if (/^IG/.test(token)) throw new Error(`${file}: FB_TOKEN is an Instagram Login token (IG...); that one goes in ${tokenFile()} as IG_ACCESS_TOKEN`);
  if (!/^EA[A-Za-z0-9]/.test(token)) throw new Error(`${file}: FB_TOKEN does not start with EA, so it is not a Meta (system-user) access token`);
  const igUserId = vars.IG_USER_ID;
  if (!/^\d+$/.test(igUserId || '')) throw new Error(`${file} needs IG_USER_ID=<digits>, the Instagram account id the token publishes to`);
  return { kind: 'facebook', token, igUserId, file, host: HOSTS.facebook };
}

/**
 * The token to use: the system-user token in the fb file when that file exists (a broken fb file is
 * an error, never a silent fallback), else the Instagram Login token. Returns
 * { kind: 'facebook'|'instagram', token, igUserId (facebook only, else null), file, host }.
 */
export function loadCredentials() {
  const fb = fbTokenFile();
  // only "no such file" counts as absent: a dangling symlink or an unreadable folder is an error
  let present = true;
  try { lstatSync(fb); } catch (e) { if (e.code === 'ENOENT') present = false; else throw new Error(`cannot read ${fb}: ${e.code}`); }
  if (present) return loadFbToken(fb);
  const file = tokenFile();
  if (!existsSync(file)) throw new Error(`no token file: neither ${fb} (FB_TOKEN + IG_USER_ID) nor ${file} (IG_ACCESS_TOKEN); see docs/how-to/social.md, "The token"`);
  return { kind: 'instagram', token: loadToken(file), igUserId: null, file, host: HOSTS.instagram };
}

/**
 * Refreshes the long-lived token (60 days; it must be at least 24 hours old and not expired) and
 * writes the new one into the same file, keeping its other lines. Returns the days it is valid.
 * GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token (no version).
 */
export async function refreshToken({ host, file = tokenFile(), fetch = globalThis.fetch }) {
  const token = loadToken(file);
  let res;
  try {
    res = await fetch(`${host}/refresh_access_token?${new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: token })}`);
  } catch (e) { throw new GraphError(redact(`refresh_access_token: ${e.message}`, token)); }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error || !json.access_token) {
    throw new GraphError(redact(`refresh_access_token: HTTP ${res.status}: ${json.error?.message || 'no new token'}`, token));
  }
  const lines = readFileSync(file, 'utf8').split('\n').map((l) => (/^\s*(?:export\s+)?IG_ACCESS_TOKEN\s*=/.test(l) ? `IG_ACCESS_TOKEN=${json.access_token}` : l));
  writeFileSync(`${file}.tmp`, lines.join('\n'), { mode: 0o600 });
  renameSync(`${file}.tmp`, file);
  return Math.round((json.expires_in || 0) / 86400);
}

/** Replaces the token, raw and URL-encoded (as in a GET query string), with <token>. */
export function redact(s, token) {
  let out = String(s);
  if (!token) return out;
  for (const form of new Set([token, encodeURIComponent(token), new URLSearchParams({ t: token }).toString().slice(2)])) out = out.split(form).join('<token>');
  return out;
}

export class GraphError extends Error {
  constructor(message, { status, code, subcode } = {}) { super(message); Object.assign(this, { status, code, subcode }); }
}

/** The host that takes a reel's bytes (resumable upload); only for the Facebook Login host. */
export const RUPLOAD = 'https://rupload.facebook.com';

/**
 * A small client: get(path, params) and post(path, params), with the token as access_token; on
 * graph.facebook.com also upload(container, bytes), the resumable upload of a reel's video.
 */
export function graph({ token, host, version, fetch = globalThis.fetch }) {
  const call = async (method, path, params = {}) => {
    const url = new URL(`${host}/${version}/${path.replace(/^\//, '')}`);
    const body = new URLSearchParams({ ...params, access_token: token });
    let res;
    try {
      res = method === 'GET'
        ? await fetch(`${url}?${body}`, { method })
        : await fetch(url.href, { method, body, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    } catch (e) {
      throw new GraphError(redact(`${method} ${path}: ${e.message}`, token));
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const e = json.error || {};
      throw new GraphError(redact(`${method} ${path}: HTTP ${res.status} ${e.type || ''} ${e.code || ''}${e.error_subcode ? `/${e.error_subcode}` : ''}: ${e.message || 'no message'}`, token),
        { status: res.status, code: e.code, subcode: e.error_subcode });
    }
    return json;
  };
  // the video's bytes to the container (resumable upload). rupload answers a transient 400 now and
  // then (reported by others, Aug and Nov 2026): the same bytes again, at most `tries` times
  const upload = async (id, bytes, { tries = 3, sleep = null } = {}) => {
    const url = `${RUPLOAD}/ig-api-upload/${version}/${id}`;
    let last;
    for (let i = 1; i <= tries; i++) {
      try {
        const res = await fetch(url, { method: 'POST', body: bytes, headers: { authorization: `OAuth ${token}`, offset: '0', file_size: String(bytes.length), 'content-type': 'application/octet-stream' } });
        const json = await res.json().catch(() => ({}));
        if (res.ok && !json.error && json.success !== false) return json;
        const e = json.error || {};
        last = new GraphError(redact(`POST rupload ${id}: HTTP ${res.status} ${e.type || ''} ${e.code || ''}${e.error_subcode ? `/${e.error_subcode}` : ''}: ${e.message || json.debug_info?.message || 'no message'}`, token), { status: res.status, code: e.code, subcode: e.error_subcode });
      } catch (e) {
        last = e instanceof GraphError ? e : new GraphError(redact(`POST rupload ${id}: ${e.message}`, token));
      }
      last.upload = true; // never taken for a refused Collab (publish)
      if (i < tries && sleep) await sleep(10_000 * i);
    }
    throw last;
  };
  return { get: (p, q) => call('GET', p, q), post: (p, q) => call('POST', p, q), ...(host === HOSTS.facebook ? { upload } : {}) };
}

/**
 * Who the token publishes as: { user_id, username }. facebook: GET /<IG_USER_ID>?fields=id,username
 * (a system-user token has no /me for Instagram). instagram: GET /me; the docs show the fields at
 * the top level or in data[0].
 */
export async function whoAmI(g, creds = { kind: 'instagram' }) {
  if (creds.kind === 'facebook') {
    const r = await g.get(creds.igUserId, { fields: 'id,username' });
    if (String(r.id) !== creds.igUserId || !r.username) throw new GraphError(`/${creds.igUserId} returned no username for that id`);
    return { user_id: creds.igUserId, username: r.username };
  }
  const r = await g.get('me', { fields: 'user_id,username' });
  const me = Array.isArray(r.data) ? r.data[0] || {} : r;
  if (!me.user_id || !me.username) throw new GraphError('/me returned no user_id or username');
  return { user_id: String(me.user_id), username: me.username };
}

/**
 * Checks the token belongs to the expected account; returns { user_id, username, renamed }.
 * `account` is the queue's account name (a key of ACCOUNTS). With the system-user token the check is
 * by id: whoAmI asked for that account's own id and got that id back, so an account that changed its
 * username since (Mark, 23 Dec 2026: his own becomes "Westerweel Works") is still the same account;
 * the run goes on and says so (`renamed`). A username that is the name of another known account
 * (`others`) is refused all the same: then the id in ACCOUNTS is wrong. With an Instagram Login token
 * (/me) the username must be the account's.
 */
export async function verifyAccount(g, account, creds, { others = [] } = {}) {
  const me = await whoAmI(g, creds);
  if (me.username === account) return { ...me, renamed: false };
  if (creds?.kind === 'facebook' && !others.includes(me.username)) return { ...me, renamed: true };
  throw new GraphError(`the token is for @${me.username}, not @${account}: refusing`);
}

/**
 * The current username of an Instagram account, looked up by its id (GET /<id>?fields=id,username;
 * the system-user token is assigned to every account in ACCOUNTS). For a Collab: the invite goes by
 * username, which an account can change; its id stays.
 */
export async function usernameOf(g, igId) {
  const r = await g.get(String(igId), { fields: 'id,username' });
  if (String(r.id) !== String(igId) || !r.username) throw new GraphError(`/${igId} returned no username for that id`);
  return r.username;
}

/** Polls a container until FINISHED (or PUBLISHED). Docs: once a minute, at most 5 minutes. */
export async function waitFinished(g, id, { tries = 6, interval = 60_000, sleep }) {
  for (let i = 0; i < tries; i++) {
    const { status_code: s } = await g.get(id, { fields: 'status_code' });
    if (s === 'FINISHED' || s === 'PUBLISHED') return s;
    if (s === 'ERROR' || s === 'EXPIRED') throw new GraphError(`container ${id} is ${s}`);
    if (i < tries - 1) await sleep(interval);
  }
  // the container is saved by the caller (onContainer): the next run checks it again, so a slow
  // video is not lost, nor made twice
  throw new GraphError(`container ${id} is not FINISHED after ${tries} checks`, { code: 'NOT_FINISHED' });
}

/**
 * Makes the container for a post: one image, a carousel of item containers, or a reel. Returns its
 * id. `images` is [{ url, alt }] in order; the caption goes on the post (the carousel, not its
 * items). `reel` is { video_url, cover_url?, thumb_offset?, bytes? } instead of images: with
 * `bytes` (the approved file, read from disk) and a client that can upload (graph.facebook.com), the
 * container is made with upload_type=resumable and the bytes go to rupload.facebook.com; else
 * Instagram fetches video_url. The reel is shared to the feed too (share_to_feed), like any other post.
 */
export async function createContainer(g, igId, { images, reel, caption, collaborators = [] }, { sleep = null } = {}) {
  // the Collab goes on the post's own container (the carousel, not its items)
  const collab = collaborators.length ? { collaborators: JSON.stringify(collaborators) } : {};
  if (reel) {
    const resumable = !!(reel.bytes && g.upload);
    const params = resumable
      ? { media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true', ...collab }
      : { media_type: 'REELS', video_url: reel.video_url, caption, share_to_feed: 'true', ...collab };
    if (reel.cover_url) params.cover_url = reel.cover_url;
    else if (reel.thumb_offset != null) params.thumb_offset = String(reel.thumb_offset);
    const r = await g.post(`${igId}/media`, params);
    if (resumable) await g.upload(r.id, reel.bytes, { sleep });
    return r.id;
  }
  if (images.length === 1) {
    const r = await g.post(`${igId}/media`, { image_url: images[0].url, alt_text: images[0].alt, caption, ...collab });
    return r.id;
  }
  const children = [];
  for (const im of images) {
    const r = await g.post(`${igId}/media`, { image_url: im.url, alt_text: im.alt, is_carousel_item: 'true' });
    children.push(r.id);
  }
  const r = await g.post(`${igId}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption, ...collab });
  return r.id;
}

/**
 * Publishes a post. `onContainer(id)` is called as soon as the container exists, so the caller can
 * record it before media_publish: after a crash, a container that is PUBLISHED is never published
 * again (see resume in insta.mjs). `isToday(timestamp)`, when given, makes it refuse when the
 * account already has a post from today (at most one post a day, also without the state file).
 * `post.collaborators` (usernames) makes it a Collab; when Instagram refuses the container with
 * them, it is made once more without, and `collab_error` says why (the caller then posts the story
 * fallback). The same holds when media_publish refuses a finished container that carries the Collab
 * (12 Dec 2026: a reel with collaborators=["markwesterweel"] got "HTTP 400 OAuthException
 * -1/2207085: Fatal" at media_publish, twice, on a FINISHED container): after checking nothing went
 * online, a new container without the Collab is made and published once. `containerCollaborators`
 * says who is on a saved `containerId`. Returns { container_id, ig_media_id, permalink,
 * collaborators, collab_error }, where `collaborators` is who was invited in a new container (null
 * for a saved one: the caller knows). media_publish answering -1/2207085 is tried again on the same
 * container (`publishTries`, waiting `publishWait` x the try), each time after checking it is not
 * PUBLISHED and the caption is not on the account. An error from media_publish carries
 * `container_id`. `freshContainer` makes a new container instead of going on with a saved one
 * (after checking the saved one is not PUBLISHED).
 */
export async function publish(g, igId, post, { onContainer = () => {}, sleep, interval, tries, containerId, containerCollaborators = [], isToday, freshContainer = false, publishTries = PUBLISH_TRIES, publishWait = PUBLISH_WAIT } = {}) {
  const published = (id) => new GraphError(`container ${id} is already PUBLISHED: look the post up on Instagram and record its media id; not publishing again`);
  let id = containerId;
  let onContainerNow = id ? containerCollaborators || [] : [];
  if (id) {
    const { status_code: s } = await g.get(id, { fields: 'status_code' });
    if (s === 'PUBLISHED') throw published(id);
    // EXPIRED or ERROR: make a new one; also when the caller wants a new one (post-now, or a saved
    // container media_publish refused before), once it is sure that one never went online
    if ((s !== 'FINISHED' && s !== 'IN_PROGRESS') || freshContainer) { id = null; onContainerNow = []; }
  }
  // before a new container and before a saved one is published (a reel that was still processing
  // goes on in a later run, maybe after a post by hand): a lost state file or a second run must not
  // post it again, and never two posts on one day
  const guard = async () => {
    const recent = await g.get(`${igId}/media`, { fields: 'id,caption,timestamp', limit: '25' });
    const twin = (recent.data || []).find((m) => sameCaption(m.caption, post.caption));
    if (twin) throw new GraphError(`this caption is already on Instagram as media ${twin.id}: not posting it again; record that id`);
    const today = isToday && (recent.data || []).find((m) => m.timestamp && isToday(m.timestamp));
    if (today) throw new GraphError(`the account already has a post from today (media ${today.id}): at most one post a day, not posting`, { code: 'POSTED_TODAY' });
  };
  await guard();
  let invited = null;
  let collabError = null;
  const withoutCollab = async (reason) => {
    collabError = reason;
    id = await createContainer(g, igId, { ...post, collaborators: [] }, { sleep });
    invited = [];
    onContainerNow = [];
    await onContainer(id, { collaborators: invited, collab_error: collabError });
  };
  if (!id) {
    const wanted = post.collaborators || [];
    try {
      id = await createContainer(g, igId, post, { sleep });
      invited = wanted;
      onContainerNow = wanted;
    } catch (e) {
      // only a refusal falls back to no Collab; a server error, a rate limit, a network failure or a
      // failed upload of the video is tried again by the next run, with the Collab
      if (!wanted.length || !isRefusal(e) || e.upload) throw e;
      await withoutCollab(e.message);
    }
    if (!collabError) await onContainer(id, { collaborators: invited, collab_error: null });
  }
  const publishOnce = async () => {
    // PUBLISHED while waiting (another run, or by hand): never publish it a second time
    if (await waitFinished(g, id, { sleep, interval, tries }) === 'PUBLISHED') throw published(id);
    const quota = await g.get(`${igId}/content_publishing_limit`, { fields: 'quota_usage,config' });
    const q = Array.isArray(quota.data) ? quota.data[0] || {} : quota;
    const total = q.config?.quota_total;
    if (total && q.quota_usage >= total) throw new GraphError(`publishing limit reached (${q.quota_usage}/${total} in 24 hours)`);
    for (let k = 1; ; k++) {
      try {
        return (await g.post(`${igId}/media_publish`, { creation_id: id })).id;
      } catch (e) {
        // -1/2207085 "Fatal" is Meta's generic error; others report it right after FINISHED, gone a
        // little later (#364). The same container again after a wait, never another one here; and
        // never when it turned PUBLISHED meanwhile or the caption is on the account after all
        if (!isGenericFatal(e) || k >= publishTries) {
          // a refusal of this container (not a rate limit, server or network error): the caller
          // records it, and the next run makes a new container
          if (isRefusal(e)) e.container_id = id;
          throw e;
        }
        await sleep(publishWait * k);
        const { status_code: s } = await g.get(id, { fields: 'status_code' });
        if (s === 'PUBLISHED') throw published(id);
        await guard();
      }
    }
  };
  let mediaId;
  try {
    mediaId = await publishOnce();
  } catch (e) {
    // media_publish refused a container with the Collab: once more without it (Mark's fallback,
    // "Lukt dat niet, dan een story op mijn account"), but only after making sure the refused one
    // did not go online after all
    if (!onContainerNow.length || !isRefusal(e) || !/media_publish/.test(e.message)) throw e;
    const old = id;
    const { status_code: s } = await g.get(old, { fields: 'status_code' });
    if (s === 'PUBLISHED') throw published(old);
    await guard();
    await withoutCollab(`media_publish refused the container with the Collab (${old}): ${e.message}`);
    mediaId = await publishOnce();
  }
  let permalink = null;
  try { permalink = (await g.get(mediaId, { fields: 'permalink' })).permalink || null; } catch { /* the post is live; the link is a nicety */ }
  return { container_id: id, ig_media_id: String(mediaId), permalink, collaborators: invited, collab_error: collabError };
}

/**
 * The caption as a fingerprint for "is this the same post": without '#' and with every run of
 * white space as one space. Mark's own post of reel-updates-open from the Instagram app (13 Dec 2026)
 * came out with other line breaks, trailing spaces and four hashtags without their '#'; it is still
 * that caption, and the twin check must see it (mark-posted checks it too).
 */
export const captionKey = (s) => String(s ?? '').replace(/#/g, '').replace(/\s+/g, ' ').trim();
export const sameCaption = (a, b) => captionKey(a) !== '' && captionKey(a) === captionKey(b);

/** How often media_publish is tried on one container when it answers 2207085, and the wait (x try). */
export const PUBLISH_TRIES = 3;
export const PUBLISH_WAIT = 45_000;
/** Meta's generic "Fatal" (-1/2207085), which media_publish gave a FINISHED reel container on 12 Dec 2026. */
export const isGenericFatal = (e) => e instanceof GraphError && Number(e.subcode) === 2207085;

/** Graph codes and subcodes that are worth the same call again later (server errors, rate limits). */
const TRANSIENT_CODES = [1, 2, 4, 17, 32, 341, 613];
const TRANSIENT_SUBCODES = [2207001, 2207003, 2207008, 2207027, 2207053];
/** True for a definite refusal by Instagram (a 4xx that is no rate limit or temporary error). */
export function isRefusal(e) {
  if (!(e instanceof GraphError) || !e.status || e.status >= 500) return false;
  return !TRANSIENT_CODES.includes(Number(e.code)) && !TRANSIENT_SUBCODES.includes(Number(e.subcode));
}

/**
 * Accepts the Collab invite for `mediaId` on the invited account `collabIgId` (its owner asked for
 * the Collab, Mark 11 Dec 2026; the system-user token is assigned to both accounts). Returns
 * { status: 'accepted' | 'pending', note }: pending when the invite is not listed yet (the next run
 * tries again). Errors are thrown for the caller to record.
 */
export async function acceptCollab(g, collabIgId, mediaId) {
  const r = await g.get(`${collabIgId}/collaboration_invites`, { fields: 'media_id,media_owner_username' });
  const invite = (r.data || []).find((i) => String(i.media_id) === String(mediaId));
  if (!invite) return { status: 'pending', note: 'the invite is not listed yet' };
  const a = await g.post(`${collabIgId}/collaboration_invites`, { media_id: String(mediaId), accept: 'true' });
  if (a.success === false) throw new GraphError(`accepting the invite for media ${mediaId} returned success=false`);
  return { status: 'accepted', note: null };
}

/**
 * Posts a story on account `igId`: one image (`image_url`) or video (`video_url`) with a mention of
 * `mention` (no link sticker: the API has none). Returns the story's media id.
 */
export async function publishStory(g, igId, { image_url, video_url, mention }, { sleep, interval, tries } = {}) {
  const params = { media_type: 'STORIES', ...(video_url ? { video_url } : { image_url }) };
  if (mention) params.user_tags = JSON.stringify([{ username: mention }]);
  const { id } = await g.post(`${igId}/media`, params);
  if (await waitFinished(g, id, { sleep, interval, tries }) === 'PUBLISHED') throw new GraphError(`story container ${id} is already PUBLISHED`);
  const { id: mediaId } = await g.post(`${igId}/media_publish`, { creation_id: id });
  return String(mediaId);
}
