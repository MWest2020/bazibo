// The X API (v2, api.x.com) for posting one Bazibo post: images (simple upload) or a video
// (chunked upload), then the post with its media. Two ways to sign in, as the Bazibo account:
//   oauth2  (new apps; OAuth 1.0a is "disabled for newly created apps and is scheduled to be retired
//           on March 31, 2027", docs.x.com 11 Dec 2026): the app's X_CLIENT_ID (a Native App, so no
//           secret; X_CLIENT_SECRET only for a Web App or bot), and the account's tokens from one
//           authorization in a browser (x-authorize, Authorization Code with PKCE, scopes below), kept
//           in X_TOKEN_FILE. The access token lasts two hours; it is refreshed with the refresh token
//           (offline.access), and the new pair is written back at once.
//   oauth1  (an existing app with OAuth 1.0a, until 31 Mar 2027): X_API_KEY, X_API_SECRET,
//           X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET, which do not expire.
// `fetch` and `sleep` are passed in, so the tests run without a network. No key or token ever
// appears in a message: every error passes through redactX(). Endpoints (docs.x.com, checked 11 Dec 2026):
//   GET  https://x.com/i/oauth2/authorize            response_type=code, client_id, redirect_uri, scope,
//                                                     state, code_challenge (S256)
//   POST /2/oauth2/token                              grant_type=authorization_code (the code lives 30 s)
//                                                     or refresh_token; form body
//   GET  /2/users/me                                  who the keys post as (must be X_USERNAME)
//   GET  /2/users/<id>/tweets?max_results=10&tweet.fields=created_at   the twin check
//   POST /2/media/upload                              multipart: media, media_category=tweet_image
//   POST /2/media/upload/initialize                   JSON: media_type, total_bytes, media_category=tweet_video
//   POST /2/media/upload/<id>/append                  multipart: segment_index, media (chunks of 4 MB)
//   POST /2/media/upload/<id>/finalize                -> processing_info { state, check_after_secs }
//   GET  /2/media/upload?command=STATUS&media_id=<id> until succeeded
//   POST /2/tweets                                    JSON: text, media.media_ids
// Price (pay-per-use since Feb 2026): $0.015 per post, $0.20 per post with a link; the link to
// bazibo.nl makes every Bazibo post the second kind.
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { closeSync, existsSync, openSync, renameSync, rmSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const X_HOST = 'https://api.x.com';
export const X_AUTHORIZE = 'https://x.com/i/oauth2/authorize';
// "media" replaces the deprecated alias media.write (docs.x.com scope table, 11 Dec 2026)
export const X_SCOPES = ['tweet.read', 'tweet.write', 'users.read', 'media', 'offline.access'];
const KEYS = ['X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_TOKEN_SECRET'];
const CHUNK = 4 * 1024 * 1024;

/** The keys file: X_ENV_FILE, else ~/.config/bazibo-social/x.env (read at call time). */
export const xEnvFile = () => process.env.X_ENV_FILE || join(homedir(), '.config', 'bazibo-social', 'x.env');
/** The OAuth 2.0 tokens: X_TOKEN_FILE in the keys file, else x-oauth2.json next to it. */
const defaultTokenFile = (envFile) => join(dirname(envFile), 'x-oauth2.json');

export class XError extends Error {
  constructor(message, { status, code } = {}) { super(message); Object.assign(this, { status, code }); }
}

function privateFile(file) {
  const mode = statSync(file).mode & 0o777;
  if (mode & 0o077) throw new XError(`${file} is readable by others (mode ${mode.toString(8)}): chmod 600 it`);
}

/**
 * The settings from the keys file (mode 0600): X_USERNAME (the account it must post as) and either
 * X_CLIENT_ID (oauth2; the tokens in X_TOKEN_FILE) or the four OAuth 1.0a keys. Throws an XError
 * with code NO_KEYS when the file or the OAuth 2.0 tokens are not there yet, so a run can say
 * "waiting" and go on; `{ authorizing: true }` (x-authorize) needs no tokens yet. Messages name the
 * file and what is missing, never a value.
 */
export function loadXCredentials(file = xEnvFile(), { authorizing = false } = {}) {
  if (!existsSync(file)) throw new XError(`no X keys yet: ${file} does not exist (docs/how-to/social.md, "X: the keys")`, { code: 'NO_KEYS' });
  privateFile(file);
  const vars = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) vars[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  const username = (vars.X_USERNAME || '').replace(/^@/, '');
  if (!username) throw new XError(`${file} has no X_USERNAME yet (the account's @-name)`);
  if (!/^\w{1,15}$/.test(username)) throw new XError(`${file}: X_USERNAME is the account's @-name (letters, digits, _; at most 15)`);
  if (vars.X_CLIENT_ID) {
    const tokenFile = vars.X_TOKEN_FILE || defaultTokenFile(file);
    const creds = { kind: 'oauth2', clientId: vars.X_CLIENT_ID, clientSecret: vars.X_CLIENT_SECRET || null, redirectUri: vars.X_REDIRECT_URI || null, tokenFile, username, file };
    if (authorizing) return creds;
    if (!existsSync(tokenFile)) throw new XError(`the X account is not authorized yet: no ${tokenFile} (npm run insta -- x-authorize)`, { code: 'NO_KEYS' });
    privateFile(tokenFile);
    let t;
    // never JSON.parse's own message: it quotes a piece of the file, which holds the tokens
    try { t = JSON.parse(readFileSync(tokenFile, 'utf8')); } catch { throw new XError(`${tokenFile} is not valid JSON: authorize again (x-authorize)`); }
    if (!t.access_token || !t.refresh_token) throw new XError(`${tokenFile} has no access_token and refresh_token: authorize again (x-authorize)`);
    return { ...creds, accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: t.expires_at || 0 };
  }
  const missing = KEYS.filter((k) => !vars[k]);
  if (missing.length) throw new XError(`${file} has neither X_CLIENT_ID (OAuth 2.0) nor ${missing.join(', ')} (OAuth 1.0a)`);
  return { kind: 'oauth1', apiKey: vars.X_API_KEY, apiSecret: vars.X_API_SECRET, token: vars.X_ACCESS_TOKEN, tokenSecret: vars.X_ACCESS_TOKEN_SECRET, username, file };
}

/** Replaces every key, secret and token, raw and URL-encoded, with <secret>. */
export function redactX(s, creds) {
  let out = String(s);
  if (!creds) return out;
  for (const v of [creds.apiKey, creds.apiSecret, creds.token, creds.tokenSecret, creds.clientSecret, creds.accessToken, creds.refreshToken].filter(Boolean)) {
    for (const form of new Set([v, encodeURIComponent(v), pct(v)])) out = out.split(form).join('<secret>');
  }
  return out;
}

/* ---------- OAuth 2.0: authorize once, then refresh ---------- */

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** A PKCE pair and a state for one authorization: { verifier, challenge, state }. */
export function pkce() {
  const verifier = b64url(randomBytes(48));
  return { verifier, challenge: b64url(createHash('sha256').update(verifier).digest()), state: b64url(randomBytes(24)) };
}

/** The address Mark opens (logged in as the Bazibo X account) to authorize the app. */
export function authorizeUrl({ clientId, redirectUri, challenge, state }) {
  const q = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirectUri, scope: X_SCOPES.join(' '), state, code_challenge: challenge, code_challenge_method: 'S256' });
  return `${X_AUTHORIZE}?${q.toString().replace(/\+/g, '%20')}`;
}

/** Writes the token pair privately and atomically (a crash never leaves half a file). */
export function saveTokens(file, t, now = Date.now()) {
  const data = { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: now + (Number(t.expires_in) || 7200) * 1000, scope: t.scope || null, saved_at: new Date(now).toISOString() };
  writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  renameSync(`${file}.tmp`, file);
  return data;
}

/** POST /2/oauth2/token with a form body: Basic auth for a confidential app, client_id in the body for a public one. */
async function tokenCall(creds, params, fetch, host = X_HOST) {
  const headers = { 'content-type': 'application/x-www-form-urlencoded' };
  const body = new URLSearchParams(params);
  if (creds.clientSecret) headers.authorization = `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64')}`;
  else body.set('client_id', creds.clientId);
  // what must never show: the client secret, the old and new tokens, the code and its verifier
  const hide = { ...creds, apiSecret: params.code, tokenSecret: params.code_verifier, token: params.refresh_token };
  let res;
  try { res = await fetch(`${host}/2/oauth2/token`, { method: 'POST', headers, body: body.toString() }); } catch (e) { throw new XError(redactX(`POST /2/oauth2/token: ${e.message}`, hide)); }
  const text = typeof res.text === 'function' ? await res.text().catch(() => '') : '';
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
  Object.assign(hide, { accessToken: data.access_token, refreshToken: data.refresh_token });
  if (!res.ok || !data.access_token) throw new XError(redactX(`POST /2/oauth2/token (${params.grant_type}): HTTP ${res.status}: ${data.error_description || data.error || 'no token'}`, hide), { status: res.status, code: data.error });
  if (!data.refresh_token) {
    // keep the old refresh token rather than none (X rotates them, but a reply without one must not lose it)
    if (params.refresh_token) return { ...data, refresh_token: params.refresh_token };
    throw new XError('POST /2/oauth2/token returned no refresh token: was offline.access granted?');
  }
  return data;
}

/**
 * Listens on `listen` (host:port; port 0 picks one, given to onListening) for X's redirect to
 * `path` with this `state`, hands the code to onCode at once (it lives 30 seconds) and answers the
 * browser with a short page. Resolves with onCode's result; rejects after `minutes`.
 */
export function waitForCallback({ listen, path, state, minutes = 1440, onCode, onListening = () => {} }) {
  const [host, port] = [listen.slice(0, listen.lastIndexOf(':')), Number(listen.slice(listen.lastIndexOf(':') + 1))];
  return new Promise((resolve, reject) => {
    const page = (res, status, text) => { res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(`<!doctype html><meta charset="utf-8"><title>Bazibo op X</title><p>${text}</p>\n`); };
    let busy = false;
    const server = createServer(async (req, res) => {
      const u = new URL(req.url, 'http://local');
      if (req.method !== 'GET' || u.pathname !== path) { page(res, 404, 'Niet gevonden.'); return; }
      if (u.searchParams.get('state') !== state) { page(res, 400, 'Deze link hoort niet bij deze aanvraag. Gebruik de nieuwste link uit de mail.'); return; }
      if (u.searchParams.get('error')) { page(res, 200, 'X gaf geen toestemming. Probeer het nog eens met dezelfde link.'); return; }
      const code = u.searchParams.get('code');
      if (!code || busy) { page(res, 400, 'Geen code van X ontvangen.'); return; }
      busy = true;
      try {
        const r = await onCode(code);
        page(res, 200, `Gelukt: Bazibo mag nu posten op X als @${String(r?.username || '').replace(/[^\w]/g, '')}. Je kunt dit venster sluiten.`);
        clearTimeout(timer); server.close(); resolve(r);
      } catch (e) {
        busy = false;
        page(res, 500, 'Dat lukte niet. Open de link uit de mail nog een keer.');
        process.stderr.write(`x-authorize: ${e.message}\n`);
      }
    });
    const timer = setTimeout(() => { server.close(); reject(new XError(`no answer from X within ${minutes} minutes`)); }, minutes * 60_000);
    server.on('error', (e) => { clearTimeout(timer); reject(e); });
    server.listen(port, host, () => onListening(server.address().port));
  });
}

/** Exchanges the authorization code (within its 30 seconds) for the token pair and saves it. */
export async function exchangeCode(creds, { code, verifier, fetch = globalThis.fetch, now = Date.now() }) {
  const t = await tokenCall(creds, { grant_type: 'authorization_code', code, redirect_uri: creds.redirectUri, code_verifier: verifier }, fetch);
  return saveTokens(creds.tokenFile, t, now);
}

/**
 * A new access token from the refresh token; the new pair is saved before it is used. Mutates creds.
 * One refresh at a time (`<token file>.lock`): X rotates refresh tokens, so two at once would leave
 * one with a dead token; the one that waits takes the pair the other saved.
 */
export async function refreshX(creds, { fetch = globalThis.fetch, now = Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const lock = `${creds.tokenFile}.lock`;
  let fd = null;
  for (let i = 0; i < 30 && fd === null; i++) {
    try { fd = openSync(lock, 'wx'); } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      await wait(500);
      if (existsSync(creds.tokenFile)) {
        try {
          const t = JSON.parse(readFileSync(creds.tokenFile, 'utf8'));
          if (t.refresh_token !== creds.refreshToken && t.expires_at - 120_000 > now) { Object.assign(creds, { accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: t.expires_at }); return creds; }
        } catch { /* half written: wait on */ }
      }
    }
  }
  if (fd === null) throw new XError(`${lock} is held: another refresh is running, or a crashed one left it (remove it)`);
  try {
    // another process may have refreshed between our read and the lock: take its pair, never refresh a dead token
    try {
      const t = JSON.parse(readFileSync(creds.tokenFile, 'utf8'));
      if (t.refresh_token && t.refresh_token !== creds.refreshToken) {
        Object.assign(creds, { accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt: t.expires_at || 0 });
        if (creds.expiresAt - 120_000 > now) return creds;
      }
    } catch { /* no file or half written: refresh with what we have */ }
    const t = await tokenCall(creds, { grant_type: 'refresh_token', refresh_token: creds.refreshToken }, fetch);
    const saved = saveTokens(creds.tokenFile, t, now);
    Object.assign(creds, { accessToken: saved.access_token, refreshToken: saved.refresh_token, expiresAt: saved.expires_at });
    return creds;
  } finally { closeSync(fd); rmSync(lock, { force: true }); }
}

// RFC 3986 percent-encoding, as OAuth 1.0a wants it
const pct = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * The OAuth 1.0a Authorization header (HMAC-SHA1) for a request. Only the query parameters and the
 * oauth_* ones are signed: a JSON or multipart body is not part of the signature.
 */
export function oauthHeader({ method, url, creds, params: formParams = {}, nonce = randomBytes(16).toString('hex'), timestamp = Math.floor(Date.now() / 1000) }) {
  const u = new URL(url);
  const oauth = {
    oauth_consumer_key: creds.apiKey, oauth_nonce: nonce, oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(timestamp), oauth_token: creds.token, oauth_version: '1.0',
  };
  // formParams: the fields of an x-www-form-urlencoded body, which OAuth signs too (not used here; the test vector has one)
  const params = [...u.searchParams.entries(), ...Object.entries(formParams), ...Object.entries(oauth)].map(([k, v]) => [pct(k), pct(v)]);
  params.sort(([a, x], [b, y]) => (a < b ? -1 : a > b ? 1 : x < y ? -1 : x > y ? 1 : 0));
  const base = [method.toUpperCase(), pct(`${u.origin}${u.pathname}`), pct(params.map(([k, v]) => `${k}=${v}`).join('&'))].join('&');
  const signature = createHmac('sha1', `${pct(creds.apiSecret)}&${pct(creds.tokenSecret)}`).update(base).digest('base64');
  return `OAuth ${Object.entries({ ...oauth, oauth_signature: signature }).map(([k, v]) => `${pct(k)}="${pct(v)}"`).join(', ')}`;
}

/**
 * A small client: get(path, query), json(path, body), form(path, fields), signed with OAuth 1.0a
 * or with the OAuth 2.0 access token, which it refreshes first when it has (nearly) run out, and
 * once more on a 401.
 */
export function xClient({ creds, fetch = globalThis.fetch, host = X_HOST, now = () => Date.now() }) {
  const call = async (method, path, { query, json, form } = {}, retried = false) => {
    if (creds.kind === 'oauth2' && (!creds.accessToken || creds.expiresAt - 120_000 < now())) await refreshX(creds, { fetch, now: now() });
    const url = new URL(`${host}${path}`);
    for (const [k, v] of Object.entries(query || {})) url.searchParams.set(k, String(v));
    const headers = { authorization: creds.kind === 'oauth2' ? `Bearer ${creds.accessToken}` : oauthHeader({ method, url: url.href, creds }) };
    let body;
    if (json) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
    if (form) {
      body = new FormData();
      for (const [k, v] of Object.entries(form)) {
        if (v instanceof Uint8Array) body.append(k, new Blob([v]), 'media');
        else body.append(k, String(v));
      }
    }
    let res;
    try { res = await fetch(url.href, { method, headers, body }); } catch (e) { throw new XError(redactX(`${method} ${path}: ${e.message}`, creds)); }
    const text = typeof res.text === 'function' ? await res.text().catch(() => '') : JSON.stringify(await res.json().catch(() => ({})));
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
    if (res.status === 401 && creds.kind === 'oauth2' && !retried) { await refreshX(creds, { fetch, now: now() }); return call(method, path, { query, json, form }, true); }
    if (!res.ok || (data.errors && !data.data)) {
      const e = data.errors?.[0] || {};
      const msg = e.message || data.detail || data.title || (text || '').slice(0, 200) || 'no message';
      throw new XError(redactX(`${method} ${path}: HTTP ${res.status}: ${msg}`, creds), { status: res.status, code: e.code || data.type });
    }
    return data;
  };
  return {
    get: (p, query) => call('GET', p, { query }),
    json: (p, json) => call('POST', p, { json }),
    form: (p, form) => call('POST', p, { form }),
  };
}

/** Who the keys post as: { id, username }; refuses keys of another account than X_USERNAME. */
export async function verifyX(x, username) {
  const r = await x.get('/2/users/me');
  const me = r.data || {};
  if (!me.id || !me.username) throw new XError('/2/users/me returned no id or username');
  if (me.username.toLowerCase() !== username.toLowerCase()) throw new XError(`the X keys are for @${me.username}, not @${username}: refusing`);
  return { id: String(me.id), username: me.username };
}

/** A text without its links (X turns them into t.co links and adds one for the media), for the twin check. */
export const xComparable = (s) => String(s)
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') // X returns text HTML-escaped
  .replace(/https?:\/\/\S+/g, '').replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b\S*/gi, '')
  .replace(/\s+/g, ' ').trim();

/** Uploads one image (JPEG bytes); returns the media id. */
export async function uploadImage(x, bytes) {
  const r = await x.form('/2/media/upload', { media: bytes, media_category: 'tweet_image' });
  if (!r.data?.id) throw new XError('the image upload returned no media id');
  return String(r.data.id);
}

/** Uploads a video in chunks of 4 MB and waits until X has processed it; returns the media id. */
export async function uploadVideo(x, bytes, { sleep, tries = 20 }) {
  const init = await x.json('/2/media/upload/initialize', { media_type: 'video/mp4', total_bytes: bytes.length, media_category: 'tweet_video' });
  const id = String(init.data?.id || '');
  if (!id) throw new XError('the video upload returned no media id');
  for (let i = 0, seg = 0; i < bytes.length; i += CHUNK, seg++) {
    await x.form(`/2/media/upload/${id}/append`, { segment_index: seg, media: bytes.subarray(i, i + CHUNK) });
  }
  let info = (await x.json(`/2/media/upload/${id}/finalize`, {})).data?.processing_info;
  for (let n = 0; info && info.state !== 'succeeded'; n++) {
    if (info.state === 'failed') throw new XError(`X could not process the video: ${info.error?.message || 'failed'}`);
    if (n >= tries) throw new XError(`the video is still processing at X after ${tries} checks`, { code: 'NOT_FINISHED' });
    await sleep(Math.max(1, info.check_after_secs || 5) * 1000);
    // a status without processing_info says nothing: ask again (only finalize's absence means ready)
    info = (await x.get('/2/media/upload', { command: 'STATUS', media_id: id })).data?.processing_info || { state: 'unknown', check_after_secs: 5 };
  }
  return id;
}

/**
 * Posts one Bazibo post on X: `text` and `media` ([{ bytes, type }], images or one video). First
 * checks the keys are the expected account and the account's last 10 posts: the same text there
 * means it is on X already (a lost state file, a second run), and that post is returned instead of
 * posting again. Returns { tweet_id, url, existing }.
 */
export async function publishX(x, { text, media }, { username, sleep, onMedia = () => {} }) {
  const me = await verifyX(x, username);
  const recent = await x.get(`/2/users/${me.id}/tweets`, { max_results: 10, 'tweet.fields': 'created_at' });
  const twin = (recent.data || []).find((t) => xComparable(t.text) === xComparable(text));
  if (twin) return { tweet_id: String(twin.id), url: `https://x.com/${me.username}/status/${twin.id}`, existing: true };
  const ids = [];
  for (const m of media) ids.push(m.type === 'video/mp4' ? await uploadVideo(x, m.bytes, { sleep }) : await uploadImage(x, m.bytes));
  await onMedia(ids);
  const r = await x.json('/2/tweets', { text, ...(ids.length ? { media: { media_ids: ids } } : {}) });
  const id = String(r.data?.id || '');
  if (!id) throw new XError('POST /2/tweets returned no id');
  return { tweet_id: id, url: `https://x.com/${me.username}/status/${id}`, existing: false };
}
