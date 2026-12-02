// The Instagram Graph API with Instagram Login (graph.instagram.com): the token file, /me, and
// publishing one image or a carousel. `fetch` and `sleep` are passed in, so the tests run without a
// network. The token is never printed: every error message is passed through redact().
// Endpoints (developers.facebook.com/docs/instagram-platform, checked 2 Dec 2026):
//   GET  /me?fields=user_id,username            user_id is the <IG_ID> for publishing
//   POST /<IG_ID>/media                          image_url, alt_text, caption | is_carousel_item=true
//   POST /<IG_ID>/media                          media_type=CAROUSEL, children=<id,id,...>, caption
//   GET  /<container>?fields=status_code         EXPIRED, ERROR, FINISHED, IN_PROGRESS, PUBLISHED
//   GET  /<IG_ID>/content_publishing_limit       quota_usage, config
//   POST /<IG_ID>/media_publish                  creation_id=<container> -> { id: <IG media id> }
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** The token file: IG_ENV_FILE, else ~/.config/instagram/bazibo.env (read at call time). */
export const tokenFile = () => process.env.IG_ENV_FILE || join(homedir(), '.config', 'instagram', 'bazibo.env');

/** Reads IG_ACCESS_TOKEN from a KEY=VALUE file. Throws with a clear message (never the token). */
export function loadToken(file = tokenFile()) {
  if (!existsSync(file)) throw new Error(`no token file at ${file} (docs/how-to/instagram.md, "The token")`);
  const mode = statSync(file).mode & 0o777;
  if (mode & 0o077) throw new Error(`${file} is readable by others (mode ${mode.toString(8)}): chmod 600 it`);
  let token = null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*(?:export\s+)?IG_ACCESS_TOKEN\s*=\s*(.*?)\s*$/.exec(line);
    if (m) token = m[1].replace(/^(['"])(.*)\1$/, '$2');
  }
  if (!token) throw new Error(`${file} has no IG_ACCESS_TOKEN= line yet`);
  if (/^EAA/.test(token)) throw new Error(`${file} holds a Facebook token (EAA...), not an Instagram Login token; generate one under Instagram > API setup with Instagram business login`);
  if (!/^IG/.test(token)) throw new Error(`${file}: the token does not start with IG, so it is not an Instagram User access token`);
  return token;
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

export const redact = (s, token) => (token ? String(s).split(token).join('<token>') : String(s));

export class GraphError extends Error {
  constructor(message, { status, code, subcode } = {}) { super(message); Object.assign(this, { status, code, subcode }); }
}

/** A small client: get(path, params) and post(path, params), with the token as access_token. */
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
  return { get: (p, q) => call('GET', p, q), post: (p, q) => call('POST', p, q) };
}

/** GET /me: { user_id, username }. The docs show the fields at the top level or in data[0]. */
export async function whoAmI(g) {
  const r = await g.get('me', { fields: 'user_id,username' });
  const me = Array.isArray(r.data) ? r.data[0] || {} : r;
  if (!me.user_id || !me.username) throw new GraphError('/me returned no user_id or username');
  return { user_id: String(me.user_id), username: me.username };
}

/** Checks the token belongs to the expected account; returns { user_id, username }. */
export async function verifyAccount(g, account) {
  const me = await whoAmI(g);
  if (me.username !== account) throw new GraphError(`the token is for @${me.username}, not @${account}: refusing`);
  return me;
}

/** Polls a container until FINISHED (or PUBLISHED). Docs: once a minute, at most 5 minutes. */
export async function waitFinished(g, id, { tries = 6, interval = 60_000, sleep }) {
  for (let i = 0; i < tries; i++) {
    const { status_code: s } = await g.get(id, { fields: 'status_code' });
    if (s === 'FINISHED' || s === 'PUBLISHED') return s;
    if (s === 'ERROR' || s === 'EXPIRED') throw new GraphError(`container ${id} is ${s}`);
    if (i < tries - 1) await sleep(interval);
  }
  throw new GraphError(`container ${id} not FINISHED after ${tries} checks`);
}

/**
 * Makes the container for a post: one image, or a carousel of item containers. Returns its id.
 * `images` is [{ url, alt }] in order; the caption goes on the post (the carousel, not its items).
 */
export async function createContainer(g, igId, { images, caption }) {
  if (images.length === 1) {
    const r = await g.post(`${igId}/media`, { image_url: images[0].url, alt_text: images[0].alt, caption });
    return r.id;
  }
  const children = [];
  for (const im of images) {
    const r = await g.post(`${igId}/media`, { image_url: im.url, alt_text: im.alt, is_carousel_item: 'true' });
    children.push(r.id);
  }
  const r = await g.post(`${igId}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption });
  return r.id;
}

/**
 * Publishes a post. `onContainer(id)` is called as soon as the container exists, so the caller can
 * record it before media_publish: after a crash, a container that is PUBLISHED is never published
 * again (see resume in insta.mjs). Returns { container_id, ig_media_id, permalink }.
 */
export async function publish(g, igId, post, { onContainer = () => {}, sleep, interval, tries, containerId } = {}) {
  let id = containerId;
  if (id) {
    const { status_code: s } = await g.get(id, { fields: 'status_code' });
    if (s === 'PUBLISHED') throw new GraphError(`container ${id} is already PUBLISHED: look the post up on Instagram and record its media id; not publishing again`);
    if (s !== 'FINISHED' && s !== 'IN_PROGRESS') id = null; // EXPIRED or ERROR: make a new one
  }
  if (!id) {
    // a lost state file or a second run must not post it again: is this caption already on the account?
    const recent = await g.get(`${igId}/media`, { fields: 'id,caption', limit: '25' });
    const twin = (recent.data || []).find((m) => (m.caption || '').trim() === post.caption.trim());
    if (twin) throw new GraphError(`this caption is already on Instagram as media ${twin.id}: not posting it again; record that id`);
    id = await createContainer(g, igId, post);
    await onContainer(id);
  }
  await waitFinished(g, id, { sleep, interval, tries });
  const quota = await g.get(`${igId}/content_publishing_limit`, { fields: 'quota_usage,config' });
  const q = Array.isArray(quota.data) ? quota.data[0] || {} : quota;
  const total = q.config?.quota_total;
  if (total && q.quota_usage >= total) throw new GraphError(`publishing limit reached (${q.quota_usage}/${total} in 24 hours)`);
  const { id: mediaId } = await g.post(`${igId}/media_publish`, { creation_id: id });
  let permalink = null;
  try { permalink = (await g.get(mediaId, { fields: 'permalink' })).permalink || null; } catch { /* the post is live; the link is a nicety */ }
  return { container_id: id, ig_media_id: String(mediaId), permalink };
}
