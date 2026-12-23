#!/usr/bin/env node
// Instagram posting with Mark's approval per post, for each account in ACCOUNTS (bazibo_app by
// default, --account markwesterweel for Mark's own): the queue, the approval mail, pacing, and
// publishing through the Instagram Graph API (an image, a carousel or a reel). Nothing is published
// unless it is approved; post-due is a dry run unless --live. A post that went out is recorded in
// the host's state file only, never in the checkout (record-posted brings it to git by a PR from a
// worktree). How: docs/how-to/social.md.
//
//   npm run insta -- [--account <name>] status | check [--online] | ask [--dry-run] | mail <id>
//                  | approve <id> | reject <id> [--reason "…"] | reopen <id>
//                  | post-due [--live] [--offline] [--id <id>] [--now <iso>] | post-now <id> [--live] [--offline] [--allow-second-today]
//                  | verify-token | refresh-token | stage <dir>
//                  | record-posted [--pr] | mark-posted <id> --media <ig_media_id>
import { execFileSync } from 'node:child_process';
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import {
  ACCOUNTS, DEFAULT_ACCOUNT, ROOT, STATE_FILE, approvalHash, approvalMail, approvalScope, imgDirFor, queueFileFor, stateFileFor, autoApproves, contentHash, duePost, findPost, imageUrl, nowPost,
  expired, isReel, loadQueue, loadState, localParts, mediaFiles, mediaUrl, nextToAsk, plan, reelSeconds, saveState, sha256, slotOpen, transition, validateQueue, view, views, xHash,
} from './queue.mjs';
import { HOSTS, PUBLISH_TRIES, RUPLOAD, acceptCollab, captionKey, graph, loadCredentials, publish, publishStory, redact, refreshToken, sameCaption, usernameOf, verifyAccount } from './instagram.mjs';
import { CROSSPOST_SINCE, X_MAX, collaboratorsFor, crosspostOf, storyFallbackFor, xCaptionFor, xLength, xMediaFor, xSkipReason } from './crosspost.mjs';
import { authorizeUrl, exchangeCode, loadXCredentials, pkce, publishX, redactX, verifyX, waitForCallback, xClient } from './x.mjs';

const USAGE = `npm run insta -- <command>

  status                 every post with its status and earliest date
  check [--online]       validate the queue and every image (--online: also the hosted copies)
  ask [--dry-run]        the next draft becomes awaiting-approval; prints the approval mail
                         (--dry-run: print it without changing anything)
  mail <id>              print the approval mail of a post again
  approve <id>           record Mark's "akkoord" (the post must be awaiting-approval)
  reject <id> [--reason "…"]   record Mark's "niet"
  reopen <id>            back to draft after the content changed (rejected or approved)
  post-due               dry run (default): what would be posted now, with every check except the API
    --live               really publish the post that is due (needs the token)
    --offline            dry run only: skip the check of the hosted copies
    --id <id>            dry run only: check this post as if it were due
    --now <iso>          dry run only: pretend it is this time
  post-now <id>          dry run (default): would this post go out now, on command (Mark answered
                         "nu" after the round failed)? It must be approved, unchanged since the akkoord,
                         not posted, not on the account, and nothing posted today; queue order,
                         not_before and the posting window do not apply. Always a new container.
    --live               really publish it, as post-due --live does (Collab, story fallback, X)
    --offline            dry run only: skip the check of the hosted copies
    --allow-second-today only on Mark's explicit word: this one post may go out although there is
                         a post from today already; the caption twin check stays
  verify-token           check the token is for @<account> (system-user token: GET /<IG_USER_ID>,
                         Instagram Login token: GET /me)
  refresh-token          renew the 60-day Instagram Login token in its file (at least weekly);
                         nothing to do for a system-user token, which does not expire
  stage <dir>            the folder that CI deploys as the image host (images, reel videos, covers)
  record-posted          which posted ids the host's state has and the queue in git not yet
    --pr                 put them in the queue on a branch in a fresh worktree of origin/main and
                         open a PR (never touches the checkout it runs from)
  mark-posted <id> --media <ig_media_id>   Mark posted this approved post himself in the Instagram
                         app: check that media is on the account with this caption (line breaks,
                         spaces and '#' aside), then record it as posted in the state (no story, X as
                         for any post); post-due and post-now never try it again

  X and Collab (queues with crosspost, social/queue.json; docs/how-to/social.md):
  x-status               per posted post: on X or not, why, and what the next round puts on X
  x-verify               check the X keys (~/.config/bazibo-social/x.env) are for X_USERNAME
  x-authorize [--listen <host:port>] [--minutes <n>]   OAuth 2.0: print the address Mark opens to
                         authorize the app as the Bazibo X account, wait for X's redirect (default
                         127.0.0.1:8765, 1440 minutes) and save the tokens
  x-catchup-approve --mail <gmail id>   record Mark's mail as the approval to put the posts that
                         are on Instagram and not on X onto X, one a day, newest first
  x-retry <id>           try X again for a post that failed three times

  The Sunday recap (docs/how-to/social.md, "The Sunday recap"):
  weekly-recap [--week <date>]   what the recap of that week (Monday-Sunday; default the coming
                         Sunday) shows: its topics, caption, X text and place in the queue (a dry run)
    --spec <file>        the words (default social/recaps/<sunday>.json when it exists; else the
                         flags that turned on in production that week)
    --ref <ref>          production (default origin/production)
    --write              render the slides from a copy of production into the account's img/ and
                         put the draft into the queue file (run it in a worktree; the timer does)

  --account <name>       which account: ${Object.keys(ACCOUNTS).join(' | ')} (default ${DEFAULT_ACCOUNT});
                         picks the queue (social/queue.json, social/<account>/queue.json), its
                         images and its state file
  --json                 machine-readable output (status, ask, mail)
  --queue <file>         default: the account's queue
  --state <file>         default: the account's state (${STATE_FILE} for ${DEFAULT_ACCOUNT})`;

const out = (s) => process.stdout.write(s + '\n');
const fail = (m) => { const e = new Error(m); e.user = true; throw e; };

async function hostedProblems(q, post, fetchImpl, imgDir) {
  const errs = [];
  for (const m of mediaFiles(post)) {
    const url = mediaUrl(q, m.file);
    try {
      const res = await fetchImpl(url, { redirect: 'manual' });
      if (res.status !== 200) { errs.push(`${url}: HTTP ${res.status}`); continue; }
      const type = res.headers.get('content-type') || '';
      if (!type.startsWith(m.type)) errs.push(`${url}: content-type ${type}, not ${m.type}`);
      const got = sha256(Buffer.from(await res.arrayBuffer()));
      if (got !== sha256(readFileSync(join(imgDir, m.file)))) errs.push(`${url}: differs from ${join(imgDir, m.file)} (not deployed yet?)`);
    } catch (e) { errs.push(`${url}: ${e.message}`); }
  }
  return errs;
}

// the settings only (account, hosts, pacing), so a problem in some draft never blocks the token refresh
const settingsProblems = (q) => validateQueue({ ...q, posts: [] });

function postProblems(q, post, imgDir) {
  return validateQueue({ ...q, posts: [post] }, { imgDir });
}

/** The credentials for this queue's account: a system-user token publishes to that account's id. */
function credsFor(q) {
  const creds = loadCredentials();
  return creds.kind === 'facebook' ? { ...creds, igUserId: ACCOUNTS[q.account] } : creds;
}

const execRun = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...opts });

export async function main(argv, { now = new Date(), fetchImpl = globalThis.fetch, sleep, clock = () => new Date(), run = execRun, lockWaitMs = 10 * 60_000 } = {}) {
  const { values: o, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: {
      json: { type: 'boolean', default: false }, 'dry-run': { type: 'boolean', default: false }, live: { type: 'boolean', default: false }, 'allow-second-today': { type: 'boolean', default: false },
      offline: { type: 'boolean', default: false }, online: { type: 'boolean', default: false }, id: { type: 'string' }, now: { type: 'string' },
      reason: { type: 'string' }, mail: { type: 'string' }, media: { type: 'string' }, week: { type: 'string' }, spec: { type: 'string' }, ref: { type: 'string' }, write: { type: 'boolean', default: false }, listen: { type: 'string' }, minutes: { type: 'string' }, pr: { type: 'boolean', default: false }, queue: { type: 'string' }, state: { type: 'string' }, account: { type: 'string' }, 'verify-token': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  let [cmd, arg] = positionals;
  if (o['verify-token']) cmd = 'verify-token';
  if (o.help || !cmd) { out(USAGE); return 0; }
  if (o.account !== undefined && !Object.hasOwn(ACCOUNTS, o.account)) fail(`--account is one of ${Object.keys(ACCOUNTS).join(', ')}`);
  const queueFile = o.queue ? resolve(o.queue) : queueFileFor(o.account || DEFAULT_ACCOUNT);
  const q = loadQueue(queueFile);
  if (!Object.hasOwn(ACCOUNTS, q.account || '')) fail(`${queueFile}: account ${q.account} is not one of ${Object.keys(ACCOUNTS).join(', ')}`);
  // a queue posts only to its own account: --account and the queue file must agree
  if (o.account !== undefined && q.account !== o.account) fail(`${queueFile} is the queue of ${q.account}, not ${o.account}`);
  const imgDir = imgDirFor(q.account);
  const stateFile = o.state ? resolve(o.state) : stateFileFor(q.account);
  // a command that changes the state takes the live run's lock, so neither overwrites the other
  // (a reopen lost under a run that saves its own copy would let the post go out)
  if (o['dry-run'] && cmd !== 'ask') fail('--dry-run is for ask only');
  const mutates = MUTATING.has(cmd) && !o['dry-run'];
  const held = mutates ? await takeLockWaiting(stateFile, 'a post-due --live (or another command) is busy with', sleep || ((ms) => new Promise((r) => setTimeout(r, ms))), lockWaitMs) : null;
  try {
  const state = loadState(stateFile);
  const need = (id) => findPost(q, id) || fail(`no post ${id || '(none given)'} in ${queueFile}`);
  if (o.now && (cmd !== 'post-due' || o.live)) fail('--now is for a post-due dry run only');
  if (o.id && (cmd !== 'post-due' || o.live)) fail('--id is for a post-due dry run only');
  // --live always checks the hosted copies are the files Mark approved: Instagram fetches those
  if (o.offline && ((cmd !== 'post-due' && cmd !== 'post-now') || o.live)) fail('--offline is for a post-due or post-now dry run only');
  if (o['allow-second-today'] && cmd !== 'post-now') fail('--allow-second-today is for post-now only (Mark lifts one post a day for one post, on his word)');
  if (o.media !== undefined && cmd !== 'mark-posted') fail('--media is for mark-posted only');
  if (o.now) { now = new Date(o.now); if (Number.isNaN(+now)) fail(`--now is not a time: ${o.now}`); }

  switch (cmd) {
    case 'status': {
      const dates = Object.fromEntries(plan(q, state, now).map((p) => [p.id, p.date]));
      const today = localParts(now, q.pacing.timezone).date;
      const rows = views(q, state).map((v) => ({ id: v.id, title: v.title, status: expired(v, today) ? 'expired' : v.status, hold: (v.status !== 'posted' && v.status !== 'rejected' && v.hold) || null, images: isReel(v) ? 0 : v.images.length, reel: isReel(v), earliest: dates[v.id] || null, ig_media_id: v.ig_media_id, permalink: v.permalink }));
      if (o.json) { out(JSON.stringify(rows, null, 2)); return 0; }
      for (const r of rows) out(`${r.id.padEnd(16)} ${r.status.padEnd(17)} ${r.reel ? '  reel ' : `${String(r.images).padStart(2)} img `} ${r.hold ? `on hold: ${r.hold}` : r.earliest ? `from ${r.earliest}` : r.ig_media_id ? `media ${r.ig_media_id}` : ''}`);
      const every = q.pacing.min_days_between === 1 ? 'one post a day at most (a carousel is one post)' : `one post per ${q.pacing.min_days_between} days at most`;
      out(`\nstate: ${stateFile}; pacing: ${every}, weekdays ${q.pacing.weekdays.join(',')} from ${q.pacing.time} (${q.pacing.timezone})`);
      return 0;
    }
    case 'check': {
      const errs = validateQueue(q, { imgDir });
      if (o.online) for (const p of q.posts) errs.push(...await hostedProblems(q, p, fetchImpl, imgDir));
      for (const e of errs) out(`problem: ${e}`);
      const reels = q.posts.filter(isReel).length;
      out(errs.length ? `${errs.length} problem(s)` : `ok: ${q.posts.length} posts, ${q.posts.reduce((n, p) => n + (p.images || []).length, 0)} images (JPEG, 1080x1350, under 8 MB)${reels ? `, ${reels} reel${reels > 1 ? 's' : ''} (MP4 1080x1920, H.264/AAC)` : ''}${o.online ? ', hosted copies identical' : ''}`);
      return errs.length ? 1 : 0;
    }
    case 'ask': {
      const { post, reason } = nextToAsk(q, state, now);
      if (!post) { out(o.json ? JSON.stringify({ post: null, reason }) : `nothing to ask: ${reason}`); return 0; }
      const errs = postProblems(q, post, imgDir);
      if (errs.length) fail(`${post.id} is not ready:\n${errs.join('\n')}`);
      if (autoApproves(q, post)) {
        if (!o['dry-run']) { transition(q, state, post.id, 'approved', { at: now, by: 'auto', hash: approvalHash(q, post, imgDir) }); saveState(state, stateFile); }
        out(o.json ? JSON.stringify({ post: post.id, auto_approved: true }) : `${post.id} approved automatically (auto_approve_releases); no mail`);
        return 0;
      }
      const date = plan(q, state, now).find((p) => p.id === post.id)?.date;
      const mail = approvalMail(q, post, { date, imgDir });
      // the hash covers all Mark sees in the mail: Instagram, and X and the Collab when the queue cross-posts
      if (!o['dry-run']) { transition(q, state, post.id, 'awaiting-approval', { at: now, extra: { asked_hash: approvalHash(q, post, imgDir) } }); saveState(state, stateFile); }
      printMail(mail, post.id, o.json);
      return 0;
    }
    case 'mail': {
      const post = need(arg);
      const date = plan(q, state, now).find((p) => p.id === post.id)?.date;
      printMail(approvalMail(q, post, { date, imgDir }), post.id, o.json);
      return 0;
    }
    case 'approve': {
      const post = need(arg);
      if (view(q, state, post).status !== 'awaiting-approval') fail(`${arg} is ${view(q, state, post).status}: only a post awaiting approval can be approved (run ask first)`);
      const errs = postProblems(q, post, imgDir);
      if (errs.length) fail(`${arg} has problems, not approving:\n${errs.join('\n')}`);
      // the akkoord is for what the mail showed: refuse when the caption, alt text or images changed since
      const asked = view(q, state, post).asked_hash;
      let hash = approvalHash(q, post, imgDir);
      let note = '';
      // a mail from before 11 Dec 2026 showed Instagram only: that akkoord is for the Instagram post
      // only (no X, no Collab at publishing; X follows through the catch-up)
      if (asked !== hash && asked === contentHash(post, imgDir) && askedBeforeCrosspost(state.posts?.[arg])) { hash = asked; note = ' for Instagram only (its mail was from before X and Collab)'; }
      if (hash !== asked) fail(`${arg} changed after the approval mail went out: not approving. Run reopen ${arg}, then ask again`);
      transition(q, state, arg, 'approved', { at: now, by: 'mark', hash });
      saveState(state, stateFile);
      out(`${arg} approved${note}; post-due publishes it in the next posting window (${plan(q, state, now).find((p) => p.id === arg)?.date || '?'})`);
      return 0;
    }
    case 'reject': {
      need(arg);
      transition(q, state, arg, 'rejected', { at: now, by: 'mark', note: o.reason });
      saveState(state, stateFile);
      out(`${arg} rejected${o.reason ? `: ${o.reason}` : ''}. Change it in ${queueFile} (a PR), then reopen ${arg} and ask again; or leave it rejected and it is skipped`);
      return 0;
    }
    case 'reopen': {
      need(arg);
      transition(q, state, arg, 'draft', { at: now, note: o.reason });
      saveState(state, stateFile);
      out(`${arg} is a draft again`);
      return 0;
    }
    case 'post-now':
      // on command: this one post, now, through the same path as post-due (Mark, 12 Dec 2026: "dat moet
      // ook op commando kunnen indien het niet automatisch lukt")
      need(arg);
      o.postNow = arg;
      // falls through
    case 'post-due': {
      if (!o.live) return postDue(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep, clock);
      // one live run at a time: a second one would make its own container and post twice
      const release = takeLock(stateFile, 'another post-due --live holds');
      try {
        const fresh = loadQueue(queueFile);
        if (fresh.account !== q.account) fail(`${queueFile} changed account during the run: not posting`);
        return await postDue(fresh, loadState(stateFile), stateFile, queueFile, imgDir, o, now, fetchImpl, sleep, clock);
      } finally { release(); }
    }
    case 'verify-token': {
      if (settingsProblems(q).length) fail(`the queue settings have problems:\n${settingsProblems(q).join('\n')}`);
      const creds = credsFor(q);
      try {
        const me = await verifyAccount(client(creds, q, fetchImpl), q.account, creds, { others: otherAccounts(q.account) });
        out(`token ok: @${me.username}, IG user id ${me.user_id} (${KIND[creds.kind]} on ${creds.host}, ${creds.file})${renamedNote(q, me)}`);
      } catch (e) { fail(redact(e.message, creds.token)); }
      return 0;
    }
    case 'refresh-token': {
      const errs = settingsProblems(q);
      if (errs.length) fail(`the queue settings have problems:\n${errs.join('\n')}`);
      const creds = loadCredentials();
      if (creds.kind === 'facebook') {
        out(`nothing to refresh: ${creds.file} holds a system-user token, which does not expire (a new one comes from Business Settings > System users)`);
        return 0;
      }
      const days = await refreshToken({ host: HOSTS.instagram, file: creds.file, fetch: fetchImpl });
      out(`token refreshed in ${creds.file}: valid for ${days} more days`);
      return 0;
    }
    case 'record-posted': return recordPostedCmd(q, state, queueFile, o, now, run);
    case 'mark-posted': return markPostedCmd(q, state, stateFile, imgDir, arg, o, now, fetchImpl);
    case 'weekly-recap': return weeklyRecapCmd(q, state, queueFile, imgDir, o, now);
    case 'x-status': {
      if (!crosspostOf(q)?.x) fail(`${queueFile} does not post to X (no crosspost.x)`);
      for (const v of views(q, state)) {
        if (v.status !== 'posted') continue;
        const x = state.posts?.[v.id]?.x;
        const c = xCandidate(q, state, v, imgDir, now);
        out(`${v.id.padEnd(22)} ${x?.tweet_id ? `on X: ${x.url}` : xSkipReason(q, v) ? `not for X: ${xSkipReason(q, v)}` : c ? `to X (${c.kind}${x?.last_error ? `; last error: ${x.last_error}` : ''})` : 'not approved for X'}`);
      }
      const next = xNext(q, state, now, imgDir);
      out(`\nnext round: ${next.post ? `${next.post.id} (${next.kind})` : next.reason}`);
      try { const c = loadXCredentials(); out(`keys: ${c.file} (@${c.username})`); } catch (e) { out(`keys: ${e.message}`); }
      return 0;
    }
    case 'x-verify': {
      const xc = loadXCredentials();
      try {
        const me = await verifyX(xClient({ creds: xc, fetch: fetchImpl }), xc.username);
        out(`X keys ok: @${me.username}, user id ${me.id} (${xc.file})`);
      } catch (e) { fail(redactX(e.message, xc)); }
      return 0;
    }
    case 'x-authorize': {
      const xc = loadXCredentials(undefined, { authorizing: true });
      if (xc.kind !== 'oauth2') fail(`${xc.file} has OAuth 1.0a keys: those need no authorization (x-verify checks them)`);
      if (!/^https?:\/\/[^/]+\/\S*$/.test(xc.redirectUri || '')) fail(`${xc.file} needs X_REDIRECT_URI=<the Callback URI set in the X app>`);
      const p = pkce();
      const minutes = Number(o.minutes || 1440);
      const listen = o.listen || process.env.X_LISTEN || '127.0.0.1:8765';
      out(`Open this address, logged in on X as @${xc.username}, and choose "Authorize app":\n\n${authorizeUrl({ clientId: xc.clientId, redirectUri: xc.redirectUri, challenge: p.challenge, state: p.state })}\n`);
      out(`waiting up to ${minutes} minutes for X's redirect to ${xc.redirectUri} (listening on ${listen})`);
      const me = await waitForCallback({
        listen, path: new URL(xc.redirectUri).pathname, state: p.state, minutes,
        onListening: (port) => out(`listening on port ${port}`),
        onCode: async (code) => {
          await exchangeCode(xc, { code, verifier: p.verifier, fetch: fetchImpl });
          const full = loadXCredentials(xc.file);
          return verifyX(xClient({ creds: full, fetch: fetchImpl }), full.username);
        },
      });
      out(`X authorized: @${me.username} (user id ${me.id}); the tokens are in ${xc.tokenFile}`);
      return 0;
    }
    case 'x-catchup-approve': {
      if (!crosspostOf(q)?.x) fail(`${queueFile} does not post to X (no crosspost.x)`);
      if (!/^[0-9a-f]{12,}$/i.test(o.mail || '')) fail('x-catchup-approve needs --mail <the Gmail id of Mark\'s mail>');
      const cu = (state.x_catchup ||= { approval: null, items: [] });
      cu.approval = { by: 'mark', mail: o.mail, at: now.toISOString(), note: o.reason || null };
      const added = [];
      for (const v of views(q, state)) {
        if (v.status !== 'posted' || state.posts?.[v.id]?.x?.tweet_id || xSkipReason(q, v)) continue;
        if (cu.items.some((i) => i.id === v.id)) continue;
        // only what went out on Instagram: the content must still be what Mark approved for it
        const scope = approvalScope(q, v, state.posts?.[v.id]?.approved_hash, imgDir);
        if (!scope) { out(`skipped ${v.id}: its content changed after Instagram (or the state has no approval for it); not for the catch-up`); continue; }
        // a hand-written x_caption that Mark's akkoord did not show: not under the mail (only the text derived from the approved caption is)
        if (v.x_caption !== undefined && scope !== 'all') { out(`skipped ${v.id}: it has an x_caption Mark has not seen; ask him for it first`); continue; }
        const text = xCaptionFor(q, v);
        if (xLength(text) > X_MAX) { out(`skipped ${v.id}: its X text is ${xLength(text)} characters`); continue; }
        cu.items.push({ id: v.id, x_hash: xHash(q, v, imgDir), added_at: now.toISOString(), mail: o.mail });
        added.push(v.id);
        out(`${v.id} on X: ${xMediaFor(q, v).length} media, this text:\n${text.split('\n').map((l) => `  | ${l}`).join('\n')}`);
      }
      saveState(state, stateFile);
      out(added.length ? `recorded Mark's mail ${o.mail} as the X approval of: ${added.join(', ')}` : `recorded Mark's mail ${o.mail}; no new posts to add`);
      const order = xOrder(q, state, imgDir, now).map((c) => c.post.id);
      out(`order on X (one a day, newest first): ${order.join(', ') || 'none'}`);
      return 0;
    }
    case 'x-retry': {
      const post = need(arg);
      const x = state.posts?.[post.id]?.x;
      if (!x || x.tweet_id) fail(`${arg} has no failed X attempt`);
      delete state.posts[post.id].x;
      saveState(state, stateFile);
      out(`${arg}: X will be tried again in the next round`);
      return 0;
    }
    case 'stage': {
      if (!arg) fail('stage needs an output folder');
      const errs = validateQueue(q, { imgDir });
      if (errs.length) fail(`the queue has problems, not staging:\n${errs.join('\n')}`);
      const dir = resolve(arg);
      rmSync(dir, { recursive: true, force: true });
      for (const p of q.posts) for (const m of mediaFiles(p)) { mkdirSync(dirname(join(dir, m.file)), { recursive: true }); cpSync(join(imgDir, m.file), join(dir, m.file)); }
      // no robots.txt on purpose: Instagram's servers must be able to fetch the images
      writeFileSync(join(dir, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: public, max-age=300\n');
      const index = q.account === DEFAULT_ACCOUNT
        ? '<title>Bazibo</title><p>Images for Bazibo\'s Instagram posts. The app: <a href="https://bazibo.nl">bazibo.nl</a>.</p>'
        : `<title>Images</title><p>Images for the Instagram posts of @${q.account}.</p>`;
      writeFileSync(join(dir, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">${index}\n`);
      out(`staged ${q.posts.reduce((n, p) => n + mediaFiles(p).length, 0)} files in ${dir} for ${q.media_base}`);
      return 0;
    }
    default: fail(`unknown command ${cmd}\n\n${USAGE}`);
  }
  } finally { if (held) held(); }
}

/**
 * weekly-recap: the Sunday recap of a week as a draft queue post (Mark, 11 Dec 2026). A dry run prints
 * it; --write renders the slides from a copy of production and inserts the post into the queue file.
 * It never asks, approves or posts: that stays with ask, Mark's akkoord and post-due.
 */
async function weeklyRecapCmd(q, state, queueFile, imgDir, o, now) {
  const R = await import('./recap.mjs');
  if (q.account !== DEFAULT_ACCOUNT) fail('the Sunday recap is for bazibo_app');
  const week = R.weekOf(o.week || R.amsterdamToday(now));
  const id = R.recapId(week.sunday);
  const ref = o.ref || 'origin/production';
  const prod = R.productionWeek(week, ref);
  const { loadGames } = await import('./caption.mjs');
  const games = await loadGames(prod.gamesAfter);
  const names = Object.fromEntries(games.map((g) => [g.id, g]));
  const specFile = o.spec ? resolve(o.spec) : R.specPath(week.sunday);
  const spec = existsSync(specFile) ? JSON.parse(readFileSync(specFile, 'utf8')) : null;
  if (o.spec && !spec) fail(`no spec ${specFile}`);
  let topics;
  if (spec) {
    const errs = R.specProblems(spec, { sunday: week.sunday, games: prod.gamesAfter });
    if (errs.length) fail(`${specFile}:\n${errs.join('\n')}`);
    // only what is live: a game of the spec must have its tile on production (not off or 'test')
    for (const t of spec.topics) if (t.game && prod.flagsAfter[t.game] !== undefined && prod.flagsAfter[t.game] !== true) fail(`${specFile}: ${t.game} is not live on ${ref}`);
    topics = spec.topics.map((t) => ({ ...t, title: t.title || names[t.game].name, name: t.game ? names[t.game].name : undefined, group: t.group || names[t.game]?.group }));
  } else {
    topics = R.autoTopics({ ...prod, names }).map((t) => ({ ...t, name: t.game ? names[t.game]?.name : undefined, group: t.group || names[t.game]?.group }));
  }
  const today = localParts(now, q.pacing.timezone).date;
  if (!topics.length) { out(`${id}: nothing went live on ${ref} between ${week.monday} and now, so no recap this week`); return 0; }
  if (today > week.sunday) fail(`${week.sunday} is past: a recap goes out on its Sunday only`);
  const store = spec?.store;
  const caption = R.recapCaption({ week, intro: spec?.intro, topics, store });
  const alts = R.recapAlts({ week, topics, store });
  const post = R.recapPost({ week, caption, alts, sha: prod.sha, spec: !!spec, store });
  const at = R.insertIndex(views(q, state), week.sunday, today);
  const lint = validateQueue({ ...q, posts: [post] }).filter((e) => !/does not exist/.test(e));
  if (o.json && !o.write) { out(JSON.stringify({ post, x: xCaptionFor(q, post), insert_before: q.posts[at]?.id || null, problems: lint }, null, 2)); return lint.length ? 1 : 0; }
  out(`${id}: ${topics.length} topic(s) from ${spec ? specFile : `${ref} ${prod.sha} (the flags that turned on since ${week.monday})`}`);
  for (const t of topics) out(`  - ${t.title}${t.game ? ` (${t.game})` : ''}${R.hasSlide(t) ? '' : ' [caption only]'}: ${t.text}`);
  out(`\ncaption:\n${caption.split('\n').map((l) => `  | ${l}`).join('\n')}`);
  out(`\nX (${xLength(xCaptionFor(q, post))}):\n${xCaptionFor(q, post).split('\n').map((l) => `  | ${l}`).join('\n')}`);
  out(`\nin the queue before: ${q.posts[at]?.id || '(the end)'}; not before and expires: ${week.sunday}`);
  for (const e of lint) out(`problem: ${e}`);
  if (lint.length) return 1;
  if (!o.write) { out('\n(dry run: --write renders the slides and puts it in the queue)'); return 0; }
  if (findPost(q, id)) fail(`${id} is already in ${queueFile}`);
  const work = join(ROOT, 'tools', 'social', 'out', id);
  const { files, warnings } = await R.renderRecap({ week, topics, store, outDir: join(imgDir, id), ref, work });
  for (const w of warnings) out(`check: ${w}`);
  if (files.length !== alts.length) fail(`${files.length} slides but ${alts.length} alt texts`);
  const fresh = loadQueue(queueFile);
  fresh.posts.splice(R.insertIndex(views(fresh, state), week.sunday, today), 0, post);
  const errs = validateQueue(fresh, { imgDir });
  if (errs.length) fail(`the queue with ${id} has problems, not written:\n${errs.join('\n')}`);
  writeFileSync(queueFile, JSON.stringify(fresh, null, 2) + '\n');
  out(`\nwritten: ${files.length} slides in ${join(imgDir, id)}, ${id} in ${queueFile}`);
  return 0;
}

const MUTATING = new Set(['ask', 'approve', 'reject', 'reopen', 'x-retry', 'x-catchup-approve', 'mark-posted']);
/** takeLock, waiting up to `ms` for a live run to finish (a slow reel can hold it for minutes). */
async function takeLockWaiting(stateFile, what, sleep, ms) {
  for (let waited = 0; ; waited += 15_000) {
    if (!existsSync(`${stateFile}.lock`) || waited >= ms) return takeLock(stateFile, what);
    await sleep(15_000);
  }
}

/** Takes `<state>.lock` (fails when it is held); returns the function that releases it. */
function takeLock(stateFile, what) {
  const lock = `${stateFile}.lock`;
  mkdirSync(dirname(lock), { recursive: true });
  let fd;
  try { fd = openSync(lock, 'wx'); } catch (e) {
    if (e.code === 'EEXIST') fail(`${what} ${lock}: try again in a few minutes; if nothing is running (a crash), check Instagram and X, then remove the file`);
    throw e;
  }
  writeFileSync(fd, `${process.pid} ${new Date().toISOString()}\n`);
  return () => { closeSync(fd); rmSync(lock, { force: true }); };
}

const KIND = { facebook: 'system-user token', instagram: 'Instagram Login token' };
/** The API client for these credentials: the host of the token's kind, the version from the queue. */
const client = (creds, q, fetchImpl) => graph({ token: creds.token, host: creds.host, version: q.graph.version, fetch: fetchImpl });

function printMail(mail, id, json) {
  if (json) { out(JSON.stringify({ post: id, ...mail }, null, 2)); return; }
  out(`To: ${mail.to}\nSubject: ${mail.subject}\nAttachments:\n${mail.attachments.map((a) => `  ${a.path} (as ${a.name})`).join('\n')}\n\n${mail.text}`);
}

/**
 * post-due: the Instagram post that is due (postDueIg), then, for a queue that cross-posts, the
 * Collab invites, the story fallback and X (crossSteps). Those never stop the Instagram part and
 * run also when nothing was due on Instagram (the X catch-up); an Instagram error is thrown after.
 */
async function postDue(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), clock = () => new Date()) {
  if (!o.live) {
    const rc = await postDueIg(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep, clock);
    if (crosspostOf(q)?.x && !o.id && !o.postNow) {
      const next = xNext(q, state, now, imgDir);
      out(next.post
        ? `x: this round would put ${next.post.id} on X (${next.kind}): ${xMediaFor(q, next.post).length} media, ${xLength(xCaptionFor(q, next.post))} characters`
        : `x: nothing for X now: ${next.reason}`);
    }
    return rc;
  }
  let rc = 0;
  let err = null;
  try { rc = await postDueIg(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep, clock); } catch (e) { err = e; }
  // a post-now that was refused (not approved, changed, posted already...) does nothing else either
  if (crosspostOf(q) && !(o.postNow && err)) {
    try { await crossSteps(q, stateFile, imgDir, now, fetchImpl, sleep, clock); } catch (e) { out(`crosspost: FAILED: ${scrub(e.message)}`); }
  }
  if (err) throw err;
  return rc;
}

async function postDueIg(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), clock = () => new Date()) {
  const live = o.live;
  let post;
  let scope;
  if (o.postNow) {
    const pick = nowPost(q, state, o.postNow, now, { imgDir, allowSecondToday: o['allow-second-today'] });
    if (!pick.post) fail(`not posting ${o.postNow} now: ${pick.reason}`);
    post = pick.post;
    scope = pick.scope;
    out(`post-now ${post.id}: approved, unchanged since the akkoord, not posted; queue order, not_before and the posting window do not apply (${o['allow-second-today'] ? 'one post a day lifted for this post on Mark\'s word: --allow-second-today' : 'one post a day does'})`);
  } else if (o.id) {
    post = view(q, state, findPost(q, o.id) || fail(`no post ${o.id}`));
    scope = approvalScope(q, post, post.approved_hash, imgDir) || approvalScope(q, post, post.asked_hash, imgDir) || 'all';
    out(`dry run for ${post.id} as if it were due (status ${post.status}, pacing not applied)`);
  } else {
    const due = duePost(q, state, now, { imgDir });
    if (!due.post) { out(`nothing to post: ${due.reason}`); return 0; }
    post = due.post;
    scope = due.scope;
  }
  // the Collab only when Mark's akkoord covered it (a mail since 11 Dec 2026 that showed it)
  const collaborators = scope === 'all' ? collaboratorsFor(q, post) : [];
  const errs = postProblems(q, post, imgDir);
  if (!o.offline) errs.push(...await hostedProblems(q, post, fetchImpl, imgDir));
  if (errs.length) fail(`${post.id} cannot be posted:\n${errs.join('\n')}`);
  const reel = isReel(post);
  const images = reel ? null : post.images.map((im) => ({ url: imageUrl(q, im), alt: im.alt }));
  const reelMedia = reel ? { video_url: mediaUrl(q, post.video), cover_url: post.cover ? mediaUrl(q, post.cover) : null, thumb_offset: post.thumb_offset ?? null } : null;
  if (!live) {
    let tokenNote;
    let creds = null;
    try { creds = credsFor(q); tokenNote = `token file ok: ${KIND[creds.kind]} in ${creds.file} (not used in a dry run)`; } catch (e) { tokenNote = `token: ${e.message}`; }
    if (!creds) fail(`${post.id}: the post checks are ok, but ${tokenNote}; --live would stop here`);
    const host = creds.host;
    const igId = creds.igUserId || '<IG_ID>';
    const n = reel ? 0 : images.length;
    const secs = reel ? reelSeconds(post, imgDir) : null;
    out([
      reel
        ? `would post ${post.id} "${post.title}" (reel, ${secs ? `${secs.toFixed(1)} s ` : ''}video, also in the feed) to @${q.account}`
        : `would post ${post.id} "${post.title}" (${n} image${n > 1 ? 's, carousel' : ''}) to @${q.account}`,
      ...(reel
        ? [`  video: ${reelMedia.video_url}`, reelMedia.cover_url ? `  cover: ${reelMedia.cover_url}` : `  cover: the frame at ${reelMedia.thumb_offset || 0} ms`]
        : images.map((im, i) => `  ${i + 1}. ${im.url}`)),
      `checks: queue, ${reel ? 'video and cover files' : 'image files'}${o.offline ? '' : ', hosted copies'} ok; ${tokenNote}`,
      'API calls with --live:',
      creds.kind === 'facebook'
        ? `  GET  ${host}/${q.graph.version}/${igId}?fields=id,username   (must be @${q.account})`
        : `  GET  ${host}/${q.graph.version}/me?fields=user_id,username   (must be @${q.account})`,
      `  GET  /${igId}/media?fields=id,caption,timestamp   (stops if this caption is already posted, or anything was posted today)`,
      ...(reel
        ? creds.kind === 'facebook'
          ? [`  POST /${igId}/media  media_type=REELS, upload_type=resumable, ${reelMedia.cover_url ? 'cover_url' : 'thumb_offset'}, share_to_feed=true, caption${collabParam(collaborators)}`,
            `  POST ${RUPLOAD}/ig-api-upload/${q.graph.version}/<container>  the bytes of ${join(imgDir, post.video)} (the approved file)`]
          : [`  POST /${igId}/media  media_type=REELS, video_url, ${reelMedia.cover_url ? 'cover_url' : 'thumb_offset'}, share_to_feed=true, caption${collabParam(collaborators)}`]
        : n === 1
          ? [`  POST /${igId}/media  image_url, alt_text, caption${collabParam(collaborators)}`]
          : [`  POST /${igId}/media  image_url, alt_text, is_carousel_item=true   (x${n})`, `  POST /${igId}/media  media_type=CAROUSEL, children, caption${collabParam(collaborators)}`]),
      `  GET  /<container>?fields=status_code   until FINISHED (once a minute, at most 6 times${reel ? '; a video still IN_PROGRESS is picked up by the next run' : ''})`,
      `  GET  /${igId}/content_publishing_limit`,
      `  POST /${igId}/media_publish  creation_id   (on -1/2207085 the same container again, at most ${PUBLISH_TRIES} times)`,
      `then: the media id and permalink go into ${stateFile} (not into the queue file)`,
      ...(collaborators.length ? [
        `  (each collaborator that is one of our accounts is invited by its username of that moment: GET /<its id>?fields=id,username)`,
        `then: accept the Collab invite on ${collaborators.map((u) => `@${u}`).join(', ')} (GET and POST /<their id>/collaboration_invites)`,
        ...(storyFallbackFor(q, post) ? [`  if Instagram refuses the Collab: the container without it, then a story on @${storyFallbackFor(q, post)} mentioning @${q.account}`] : []),
      ] : crosspostOf(q)?.collaborators?.length ? [`no Collab: ${scope === 'instagram' ? 'approved from a mail before 11 Dec 2026 (Instagram only)' : post.collab_skip || 'off for this post'}`] : []),
      ...(crosspostOf(q)?.x ? [xSkipReason(q, post) ? `X: not for this post (${xSkipReason(q, post)})`
        : scope === 'all' ? `then X: the same post at once, ${xMediaFor(q, post).length} media and ${xLength(xCaptionFor(q, post))} characters (keys: ${xKeysNote()})`
          : 'X: later through the catch-up (approved for Instagram only), once x-catchup-approve recorded Mark\'s mail'] : []),
    ].join('\n'));
    return 0;
  }
  if (post.status !== 'approved') fail(`${post.id} is ${post.status}: only approved posts are published`); // duePost checks this too
  const creds = credsFor(q);
  const save = (extra) => { Object.assign(state.posts[post.id], extra); saveState(state, stateFile); };
  try {
    const g = client(creds, q, fetchImpl);
    const me = await verifyAccount(g, q.account, creds, { others: otherAccounts(q.account) });
    if (me.renamed) out(`account:${renamedNote(q, me)}`);
    // the Collab goes by username, which Mark's account may change ("Westerweel Works", 23 Dec 2026):
    // each collaborator that is one of our accounts is looked up by its id now
    const handles = await collabHandles(g, collaborators, creds, (m) => out(`collab: ${redact(m, creds.token)}`));
    // a reel goes up as the approved file's bytes (resumable upload) on graph.facebook.com (#364);
    // the approval hash above covers exactly these bytes
    const reelLive = reel && g.upload ? { ...reelMedia, bytes: readFileSync(join(imgDir, post.video)) } : reelMedia;
    const s = state.posts[post.id] || {};
    const invite = collaborators.map((a) => handles[a]);
    const r = await publish(g, me.user_id, reel ? { reel: reelLive, caption: post.caption, collaborators: invite } : { images, caption: post.caption, collaborators: invite }, {
      sleep, containerId: s.container_id, containerCollaborators: s.collab_invited || [],
      // a new container on command, or when media_publish refused the saved one before
      freshContainer: !!o.postNow || (!!s.container_id && s.publish_refused === s.container_id),
      // a new container replaces what an earlier one said about the Collab (a stale refusal must not post a story)
      // collab_invited keeps the account names of the queue (ACCOUNTS keys: the invite is accepted by
      // id), collab_handles the usernames the container carried
      onContainer: (id, info = {}) => {
        const on = info.collaborators?.length ? collaborators : [];
        save({ container_id: id, collab_invited: on, collab_handles: Object.fromEntries(on.map((a) => [a, handles[a]])), collab_error: info.collab_error ? redact(info.collab_error, creds.token) : null });
      },
      // Mark can lift one post a day for one post on command (--allow-second-today, 13 Dec 2026); the caption twin check stays
      isToday: o.postNow && o['allow-second-today'] ? undefined : (ts) => localParts(new Date(ts), q.pacing.timezone).date === localParts(now, q.pacing.timezone).date,
    });
    const postedAt = clock().toISOString();
    transition(q, state, post.id, 'posted', { at: now, by: 'post-due', extra: { container_id: r.container_id, ig_media_id: r.ig_media_id, permalink: r.permalink, posted_at: postedAt, approved_scope: scope } });
    // an akkoord from before 11 Dec 2026 (Instagram only): X gets the post through the catch-up,
    // under the approval Mark gave for that by mail (x-catchup-approve), once it is recorded
    catchUpOldAkkoord(q, state, post, scope, imgDir, postedAt);
    saveState(state, stateFile);
    // only the host's state: the run never writes into the checkout (a changed queue.json there
    // blocked the round's git pull, #285 and #293). record-posted brings the ids to git by a PR.
    out(`posted ${post.id}: media ${r.ig_media_id} ${r.permalink || ''}\nrecorded in ${stateFile}; the queue file is not changed (record-posted --pr puts the id in git)`);
    return 0;
  } catch (e) {
    // the account already has a post from today (by hand, or a run whose state was lost): not a failure
    if (e.code === 'POSTED_TODAY') { out(`nothing to post: ${redact(e.message, creds.token)}`); return 0; }
    // Instagram is still processing the video: the container is saved, the next run goes on with it
    if (e.code === 'NOT_FINISHED') { out(`not online yet: ${redact(e.message, creds.token)}; the container is saved in ${stateFile} and the next post-due --live goes on with it`); return 0; }
    // media_publish refused this container: the next run (or post-now) makes a new one
    if (e.container_id && state.posts[post.id]) save({ publish_refused: e.container_id, publish_error: redact(e.message, creds.token), publish_error_at: clock().toISOString() });
    fail(redact(e.message, creds.token));
  }
}

/**
 * mark-posted: Mark posted an approved post himself in the Instagram app (13 Dec 2026: the API kept
 * refusing reel-updates-open with 2207085, #364, so he posted the mailed video, cover and caption by
 * hand). Records it as posted in the host's state, as post-due --live would, after checking that
 * the media is on the account and carries this post's caption. Keeps the approval hash: X takes it
 * as any approved post (at once on its day, else the catch-up); no story, since Mark posted it.
 */
async function markPostedCmd(q, state, stateFile, imgDir, id, o, now, fetchImpl) {
  const post = findPost(q, id) || fail(`no post ${id || '(none given)'} in the queue`);
  if (!/^\d+$/.test(o.media || '')) fail('mark-posted needs --media <ig_media_id>: the id of the post on Instagram');
  const v = view(q, state, post);
  if (v.status === 'posted' || v.ig_media_id) fail(`${id} is posted already (media ${v.ig_media_id})`);
  if (v.status !== 'approved') fail(`${id} is ${v.status}: only an approved post can be recorded as posted by hand`);
  const scope = approvalScope(q, v, v.approved_hash, imgDir);
  if (!scope) fail(`${id} changed after it was approved: the queue no longer has what Mark posted; not recording`);
  const other = views(q, state).find((x) => x.id !== id && String(x.ig_media_id || '') === o.media);
  if (other) fail(`media ${o.media} is ${other.id} already`);
  const creds = credsFor(q);
  let m;
  try {
    const g = client(creds, q, fetchImpl);
    const me = await verifyAccount(g, q.account, creds, { others: otherAccounts(q.account) });
    const recent = await g.get(`${me.user_id}/media`, { fields: 'id,caption,timestamp,permalink', limit: '50' });
    m = (recent.data || []).find((x) => String(x.id) === o.media);
  } catch (e) { fail(redact(e.message, creds.token)); }
  if (!m) fail(`media ${o.media} is not among the last 50 posts of @${q.account}: not recording`);
  if (!sameCaption(m.caption, post.caption)) fail(`media ${o.media} does not have the caption of ${id} (it starts "${captionKey(m.caption).slice(0, 60)}"): not recording`);
  // only a real time from Instagram: new Date(null) would be 1970 and miss the one-a-day rule
  const postedAt = typeof m.timestamp === 'string' && m.timestamp.trim() ? new Date(m.timestamp) : new Date(NaN);
  if (Number.isNaN(+postedAt)) fail(`media ${o.media} has no timestamp from Instagram: not recording`);
  const exact = (m.caption || '').trim() === post.caption.trim();
  transition(q, state, id, 'posted', {
    at: now, by: 'mark (manual, in app)', note: `posted by Mark in the Instagram app; recorded with mark-posted --media ${o.media}`,
    extra: {
      ig_media_id: String(m.id), permalink: m.permalink || null, posted_at: postedAt.toISOString(), approved_scope: scope, manual: true,
      // no Collab was asked on this post, and the story fallback is for a refused Collab of ours
      collab_invited: [], story: { status: 'not-needed', note: 'Mark posted it himself in the Instagram app' },
    },
  });
  catchUpOldAkkoord(q, state, v, scope, imgDir, postedAt.toISOString());
  saveState(state, stateFile);
  out(`${id} recorded as posted by Mark (in the app): media ${m.id} ${m.permalink || ''}, at ${postedAt.toISOString()}
caption: ${exact ? 'the same' : "the same apart from line breaks, spaces and '#'"}
recorded in ${stateFile}; post-due and post-now skip it, no story; X as for any approved post (x-status). record-posted --pr puts the id in git`);
  return 0;
}

/** A post approved for Instagram only (a mail from before 11 Dec 2026) goes to X through the catch-up, once Mark's mail for that is recorded. */
function catchUpOldAkkoord(q, state, post, scope, imgDir, postedAt) {
  const cu = state.x_catchup;
  if (scope === 'instagram' && post.x_caption === undefined && askedBeforeCrosspost(state.posts[post.id]) && crosspostOf(q)?.x && cu?.approval && !xSkipReason(q, post) && !cu.items.some((i) => i.id === post.id)) {
    cu.items.push({ id: post.id, x_hash: xHash(q, post, imgDir), added_at: postedAt, mail: cu.approval.mail, note: 'approved for Instagram before 11 Dec 2026' });
  }
}

/** True when the post's last approval mail went out before cross-posting began (it showed Instagram only). */
const askedBeforeCrosspost = (s) => {
  const asked = (s?.history || []).filter((h) => h.to === 'awaiting-approval').at(-1);
  return !!asked && asked.at < CROSSPOST_SINCE;
};
/** A message without any token the run may hold (Instagram, X). */
function scrub(msg) {
  let m = String(msg);
  try { m = redact(m, loadCredentials().token); } catch { /* no token file */ }
  try { m = redactX(m, loadXCredentials()); } catch { /* no X keys */ }
  return m;
}
const collabParam = (c) => (c.length ? `, collaborators=${JSON.stringify(c)}` : '');
/** The other accounts the tools post to: a token answering with one of their names is refused. */
const otherAccounts = (account) => Object.keys(ACCOUNTS).filter((a) => a !== account);
/** A note when the account answers with another username than its name in the queue (renamed). */
const renamedNote = (q, me) => (me.renamed ? ` (@${q.account} is now called @${me.username} on Instagram; the same account, id ${me.user_id})` : '');
/**
 * The username to invite for each collaborator: one of our accounts (ACCOUNTS) by its id at post
 * time, so a renamed account still gets its Collab; another name as it is. When the lookup fails, the
 * name in the queue (a stale name is refused by Instagram, and then the story fallback follows).
 */
async function collabHandles(g, collaborators, creds, note) {
  const handles = {};
  for (const a of collaborators) {
    handles[a] = a;
    if (!Object.hasOwn(ACCOUNTS, a) || creds.kind !== 'facebook') continue;
    try {
      handles[a] = await usernameOf(g, ACCOUNTS[a]);
      if (handles[a] !== a) note(`@${a} is called @${handles[a]} now: the invite goes to @${handles[a]}`);
    } catch (e) { note(`could not look up @${a} by its id (${e.message}); inviting @${a}`); }
  }
  return handles;
}
function xKeysNote() { try { const c = loadXCredentials(); return `@${c.username} in ${c.file}`; } catch (e) { return e.message; } }
const X_TRIES = 3;
const COLLAB_TRIES = 6;
const DAY = 86400000;

/**
 * Whether a posted post may go to X, and why: { post, kind: 'approved' | 'catch-up' } or null.
 * 'approved': Mark's akkoord covered the X text and media (the hash still matches). 'catch-up':
 * his mail of 11 Dec 2026 approved it for X (x-catchup-approve), with the X content it had then.
 * Never when it is on X, not for X (GoFundMe, x_skip), or failed X_TRIES times.
 */
function xCandidate(q, state, v, imgDir, now = new Date()) {
  if (v.status !== 'posted' || !v.ig_media_id || xSkipReason(q, v)) return null;
  // a post about one day (the Sunday recap) goes to X that day or not at all, also after a failed try
  if (v.expires && localParts(now, q.pacing.timezone).date > v.expires) return null;
  const s = state.posts?.[v.id] || {};
  if (s.x?.tweet_id || (s.x?.tries || 0) >= X_TRIES) return null;
  if (approvalScope(q, v, s.approved_hash, imgDir) === 'all') return { post: v, kind: 'approved' };
  const item = state.x_catchup?.items?.find((i) => i.id === v.id);
  if (item && item.x_hash === xHash(q, v, imgDir)) return { post: v, kind: 'catch-up' };
  return null;
}

/** Every post that may go to X, newest Instagram post first. */
function xOrder(q, state, imgDir, now = new Date()) {
  return views(q, state).map((v) => xCandidate(q, state, v, imgDir, now)).filter(Boolean)
    .sort((a, b) => String(b.post.posted_at || '').localeCompare(String(a.post.posted_at || '')));
}

/**
 * What this round puts on X: a post that went on Instagram today, at once (the same moment); else,
 * when nothing went to X today, the newest one waiting (the catch-up, one a day). Only in a
 * posting window. { post, kind, reason } or { post: null, reason }.
 */
function xNext(q, state, now, imgDir) {
  if (!crosspostOf(q)?.x) return { post: null, reason: 'this queue does not post to X' };
  if (!slotOpen(now, q.pacing)) return { post: null, reason: 'not a posting window' };
  const day = (iso) => localParts(new Date(iso), q.pacing.timezone).date;
  const today = day(now);
  const list = xOrder(q, state, imgDir, now);
  const fresh = list.find((c) => c.post.posted_at && day(c.post.posted_at) === today);
  if (fresh) return { ...fresh, reason: 'on Instagram today' };
  if (Object.values(state.posts || {}).some((s) => s.x?.posted_at && day(s.x.posted_at) === today)) {
    return { post: null, reason: 'there is a post on X from today already; the catch-up goes on tomorrow' };
  }
  if (!list.length) return { post: null, reason: 'nothing waits for X' };
  return { ...list[0], reason: 'catch-up' };
}

/**
 * After the Instagram part of a live run (queues with crosspost): accept the Collab invites of the
 * last three days' posts, post the story fallback where the Collab was refused, and put this
 * round's post on X. Every outcome is recorded in the state file, never in the checkout; nothing
 * here throws for a single post.
 */
async function crossSteps(q, stateFile, imgDir, now, fetchImpl, sleep, clock) {
  const state = loadState(stateFile);
  const save = () => saveState(state, stateFile);
  let creds = null;
  try { creds = credsFor(q); } catch { /* no Instagram token: Collab and story wait */ }
  const g = creds && client(creds, q, fetchImpl);
  for (const v of views(q, state)) {
    const s = state.posts?.[v.id];
    if (v.status !== 'posted' || !s || !v.posted_at || now - new Date(v.posted_at) > 3 * DAY) continue;
    for (const user of s.collab_invited || []) {
      const c = ((s.collab ||= {})[user] ||= { status: 'invited', tries: 0 });
      if (c.status === 'accepted' || c.tries >= COLLAB_TRIES) continue;
      if (!Object.hasOwn(ACCOUNTS, user) || creds?.kind !== 'facebook') {
        if (c.status !== 'pending') { Object.assign(c, { status: 'pending', note: `@${user} accepts it in the Instagram app (the tools hold no token for it)` }); save(); out(`collab: ${v.id} invite to @${user} waits in the app`); }
        c.tries = COLLAB_TRIES;
        save();
        continue;
      }
      c.tries += 1;
      try {
        const r = await acceptCollab(g, ACCOUNTS[user], v.ig_media_id);
        Object.assign(c, { status: r.status, note: r.note, at: clock().toISOString() });
        out(r.status === 'accepted' ? `collab: accepted ${v.id} on @${user}` : `collab: ${v.id} invite to @${user} pending (${r.note}); the next run tries again`);
      } catch (e) {
        Object.assign(c, { status: 'pending', note: redact(e.message, creds.token), at: clock().toISOString() });
        out(`collab: ${v.id} invite to @${user} not accepted yet: ${c.note}${c.tries >= COLLAB_TRIES ? ' (stopped trying: accept it in the app)' : ''}`);
      }
      save();
    }
    // the Collab was refused when the container was made: the story Mark asked for instead
    const who = storyFallbackFor(q, v);
    if (s.collab_error && s.approved_scope === 'all' && who && !s.story) {
      if (!Object.hasOwn(ACCOUNTS, who) || creds?.kind !== 'facebook') { s.story = { status: 'failed', note: 'no token for that account' }; save(); continue; }
      s.story = { status: 'trying', account: who, at: clock().toISOString() };
      save(); // recorded before the call: a crash never makes it post a second story
      try {
        const media = isReel(v) ? { video_url: mediaUrl(q, v.video) } : { image_url: imageUrl(q, v.images[0]) };
        const id = await publishStory(g, ACCOUNTS[who], { ...media, mention: q.account }, { sleep });
        s.story = { status: 'posted', account: who, media_id: id, at: clock().toISOString() };
        out(`story: posted ${v.id} on @${who} (media ${id}), as the Collab was refused: ${s.collab_error}`);
      } catch (e) {
        s.story = { status: 'failed', account: who, note: redact(e.message, creds.token), at: clock().toISOString() };
        out(`story: FAILED ${v.id} on @${who}: ${s.story.note}`);
      }
      save();
    }
  }
  const next = xNext(q, state, now, imgDir);
  if (!next.post) return;
  const id = next.post.id;
  let xc;
  try { xc = loadXCredentials(); } catch (e) { out(`x: ${id} waits (${next.kind}): ${e.message}`); return; }
  const s = (state.posts[id] ||= { history: [] });
  s.x = { ...(s.x || {}), kind: next.kind, tries: (s.x?.tries || 0) + 1, last_try: clock().toISOString() };
  save();
  try {
    if (xLength(xCaptionFor(q, next.post)) > X_MAX) throw new Error(`the X text is ${xLength(xCaptionFor(q, next.post))} characters, more than ${X_MAX}`);
    const media = xMediaFor(q, next.post).map((m) => ({ type: m.type, bytes: readFileSync(join(imgDir, m.file)) }));
    const r = await publishX(xClient({ creds: xc, fetch: fetchImpl }), { text: xCaptionFor(q, next.post), media }, { username: xc.username, sleep });
    s.x = { status: 'posted', kind: next.kind, tweet_id: r.tweet_id, url: r.url, posted_at: clock().toISOString(), existing: r.existing, x_hash: xHash(q, next.post, imgDir), tries: s.x.tries };
    out(`x: posted ${id}: ${r.url}${r.existing ? ' (it was on X already: recorded, not posted again)' : ''}`);
  } catch (e) {
    s.x.last_error = redactX(e.message, xc);
    out(`x: FAILED ${id} (try ${s.x.tries} of ${X_TRIES}): ${s.x.last_error}`);
  }
  save();
}

/**
 * The posted ids the host's state has and the queue file not yet: [{ id, ig_media_id, posted_at }],
 * and the queue with them filled in (a copy; `raw` is not changed). Only posts in the state's
 * `posted` status with a media id count.
 */
export function recordPosted(raw, state) {
  const queue = JSON.parse(JSON.stringify(raw));
  const added = [];
  for (const p of queue.posts) {
    const s = state.posts?.[p.id];
    if (p.ig_media_id || s?.status !== 'posted' || !/^\d+$/.test(String(s.ig_media_id || ''))) continue;
    Object.assign(p, { ig_media_id: String(s.ig_media_id), posted_at: s.posted_at || null });
    added.push({ id: p.id, ig_media_id: String(s.ig_media_id), posted_at: s.posted_at || null });
  }
  return { added, queue };
}

/** record-posted: print what is missing, or with --pr, commit it on a branch of a fresh worktree and open a PR. */
async function recordPostedCmd(q, state, queueFile, o, now, run) {
  const { added } = recordPosted(q, state);
  if (!added.length) { out('nothing to record: every posted id in the state is in the queue file'); return 0; }
  for (const a of added) out(`${a.id}: ig_media_id ${a.ig_media_id}, posted_at ${a.posted_at}`);
  if (!o.pr) { out(`dry run: with --pr these go into ${relative(ROOT, queueFile)} on a branch, in a PR`); return 0; }
  const rel = relative(ROOT, queueFile);
  if (rel.startsWith('..')) fail(`record-posted --pr works on a queue inside the repo, not ${queueFile}`);
  const stamp = now.toISOString().slice(0, 19).replace(/[-:T]/g, '');
  const branch = `social/record-posted-${q.account}-${stamp}`;
  const tree = join(process.env.BAZIBO_WORKTREES || join(homedir(), '.worktrees'), `bazibo-record-posted-${q.account}-${stamp}`);
  if (existsSync(tree)) fail(`${tree} exists already`);
  run('git', ['-C', ROOT, 'fetch', '-q', 'origin', 'main']);
  run('git', ['-C', ROOT, 'worktree', 'add', '-q', '-b', branch, tree, 'origin/main']);
  try {
    const file = join(tree, rel);
    const { added: onMain, queue } = recordPosted(loadQueue(file), state);
    if (!onMain.length) { out('nothing to record: origin/main has them already'); return 0; }
    writeFileSync(file, JSON.stringify(queue, null, 2) + '\n');
    const ids = onMain.map((a) => a.id).join(', ');
    run('git', ['-C', tree, 'add', rel]);
    run('git', ['-C', tree, 'commit', '-q', '-m', `Instagram: record the posted ${ids} in the queue\n\nFrom the posting host's state (npm run insta -- record-posted --pr).`]);
    run('git', ['-C', tree, 'push', '-q', '-u', 'origin', branch]);
    const url = run('gh', ['pr', 'create', '--repo', 'MWest2020/bazibo', '--head', branch, '--base', 'main', '--title', `Instagram: record the posted ${ids}`,
      '--body', `The media ids and times of ${ids} as recorded on the posting host (\`~/.local/state/bazibo-social/\`), so git has them too. Made by \`npm run insta -- record-posted --pr\`; the live posting run itself never writes into the checkout.`], { cwd: tree });
    out(`PR: ${String(url).trim()}`);
    return 0;
  } finally {
    // the worktree and its local branch go; a pushed branch lives on in the PR
    run('git', ['-C', ROOT, 'worktree', 'remove', '--force', tree]);
    run('git', ['-C', ROOT, 'branch', '-D', branch]);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main(process.argv.slice(2)).then((code) => process.exit(code), (e) => {
    process.stderr.write(`${e.user ? '' : 'error: '}${e.message}\n`);
    process.exit(1);
  });
}
