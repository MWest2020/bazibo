#!/usr/bin/env node
// Instagram posting with Mark's approval per post, for each account in ACCOUNTS (bazibo_app by
// default, --account markwesterweel for Mark's own): the queue, the approval mail, pacing, and
// publishing through the Instagram Graph API (an image, a carousel or a reel). Nothing is published
// unless it is approved; post-due is a dry run unless --live. A post that went out is recorded in
// the host's state file only, never in the checkout (record-posted brings it to git by a PR from a
// worktree). How: docs/how-to/instagram.md.
//
//   npm run insta -- [--account <name>] status | check [--online] | ask [--dry-run] | mail <id>
//                  | approve <id> | reject <id> [--reason "…"] | reopen <id>
//                  | post-due [--live] [--offline] [--id <id>] [--now <iso>] | verify-token | refresh-token | stage <dir>
//                  | record-posted [--pr]
import { execFileSync } from 'node:child_process';
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import {
  ACCOUNTS, DEFAULT_ACCOUNT, ROOT, STATE_FILE, approvalMail, imgDirFor, queueFileFor, stateFileFor, autoApproves, contentHash, duePost, findPost, imageUrl,
  isReel, loadQueue, loadState, localParts, mediaFiles, mediaUrl, nextToAsk, plan, reelSeconds, saveState, sha256, transition, validateQueue, view, views,
} from './queue.mjs';
import { HOSTS, graph, loadCredentials, publish, redact, refreshToken, verifyAccount } from './instagram.mjs';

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
  verify-token           check the token is for @<account> (system-user token: GET /<IG_USER_ID>,
                         Instagram Login token: GET /me)
  refresh-token          renew the 60-day Instagram Login token in its file (at least weekly);
                         nothing to do for a system-user token, which does not expire
  stage <dir>            the folder that CI deploys as the image host (images, reel videos, covers)
  record-posted          which posted ids the host's state has and the queue in git not yet
    --pr                 put them in the queue on a branch in a fresh worktree of origin/main and
                         open a PR (never touches the checkout it runs from)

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

export async function main(argv, { now = new Date(), fetchImpl = globalThis.fetch, sleep, clock = () => new Date(), run = execRun } = {}) {
  const { values: o, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: {
      json: { type: 'boolean', default: false }, 'dry-run': { type: 'boolean', default: false }, live: { type: 'boolean', default: false },
      offline: { type: 'boolean', default: false }, online: { type: 'boolean', default: false }, id: { type: 'string' }, now: { type: 'string' },
      reason: { type: 'string' }, pr: { type: 'boolean', default: false }, queue: { type: 'string' }, state: { type: 'string' }, account: { type: 'string' }, 'verify-token': { type: 'boolean', default: false },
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
  const state = loadState(stateFile);
  const need = (id) => findPost(q, id) || fail(`no post ${id || '(none given)'} in ${queueFile}`);
  if (o.now && (cmd !== 'post-due' || o.live)) fail('--now is for a post-due dry run only');
  if (o.id && (cmd !== 'post-due' || o.live)) fail('--id is for a post-due dry run only');
  // --live always checks the hosted copies are the files Mark approved: Instagram fetches those
  if (o.offline && (cmd !== 'post-due' || o.live)) fail('--offline is for a post-due dry run only');
  if (o.now) { now = new Date(o.now); if (Number.isNaN(+now)) fail(`--now is not a time: ${o.now}`); }

  switch (cmd) {
    case 'status': {
      const dates = Object.fromEntries(plan(q, state, now).map((p) => [p.id, p.date]));
      const rows = views(q, state).map((v) => ({ id: v.id, title: v.title, status: v.status, hold: (v.status !== 'posted' && v.status !== 'rejected' && v.hold) || null, images: isReel(v) ? 0 : v.images.length, reel: isReel(v), earliest: dates[v.id] || null, ig_media_id: v.ig_media_id, permalink: v.permalink }));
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
      const { post, reason } = nextToAsk(q, state);
      if (!post) { out(o.json ? JSON.stringify({ post: null, reason }) : `nothing to ask: ${reason}`); return 0; }
      const errs = postProblems(q, post, imgDir);
      if (errs.length) fail(`${post.id} is not ready:\n${errs.join('\n')}`);
      if (autoApproves(q, post)) {
        if (!o['dry-run']) { transition(q, state, post.id, 'approved', { at: now, by: 'auto', hash: contentHash(post, imgDir) }); saveState(state, stateFile); }
        out(o.json ? JSON.stringify({ post: post.id, auto_approved: true }) : `${post.id} approved automatically (auto_approve_releases); no mail`);
        return 0;
      }
      const date = plan(q, state, now).find((p) => p.id === post.id)?.date;
      const mail = approvalMail(q, post, { date, imgDir });
      if (!o['dry-run']) { transition(q, state, post.id, 'awaiting-approval', { at: now, extra: { asked_hash: contentHash(post, imgDir) } }); saveState(state, stateFile); }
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
      const hash = contentHash(post, imgDir);
      if (hash !== view(q, state, post).asked_hash) fail(`${arg} changed after the approval mail went out: not approving. Run reopen ${arg}, then ask again`);
      transition(q, state, arg, 'approved', { at: now, by: 'mark', hash });
      saveState(state, stateFile);
      out(`${arg} approved; post-due publishes it in the next posting window (${plan(q, state, now).find((p) => p.id === arg)?.date || '?'})`);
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
    case 'post-due': {
      if (!o.live) return postDue(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep, clock);
      // one live run at a time: a second one would make its own container and post twice
      const lock = `${stateFile}.lock`;
      mkdirSync(dirname(lock), { recursive: true });
      let fd;
      try { fd = openSync(lock, 'wx'); } catch (e) {
        if (e.code === 'EEXIST') fail(`another post-due --live holds ${lock}; if none is running (a crash), check Instagram, then remove the file`);
        throw e;
      }
      try {
        writeFileSync(fd, `${process.pid} ${new Date().toISOString()}\n`);
        const fresh = loadQueue(queueFile);
        if (fresh.account !== q.account) fail(`${queueFile} changed account during the run: not posting`);
        return await postDue(fresh, loadState(stateFile), stateFile, queueFile, imgDir, o, now, fetchImpl, sleep, clock);
      } finally { closeSync(fd); rmSync(lock, { force: true }); }
    }
    case 'verify-token': {
      if (settingsProblems(q).length) fail(`the queue settings have problems:\n${settingsProblems(q).join('\n')}`);
      const creds = credsFor(q);
      try {
        const me = await verifyAccount(client(creds, q, fetchImpl), q.account, creds);
        out(`token ok: @${me.username}, IG user id ${me.user_id} (${KIND[creds.kind]} on ${creds.host}, ${creds.file})`);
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
}

const KIND = { facebook: 'system-user token', instagram: 'Instagram Login token' };
/** The API client for these credentials: the host of the token's kind, the version from the queue. */
const client = (creds, q, fetchImpl) => graph({ token: creds.token, host: creds.host, version: q.graph.version, fetch: fetchImpl });

function printMail(mail, id, json) {
  if (json) { out(JSON.stringify({ post: id, ...mail }, null, 2)); return; }
  out(`To: ${mail.to}\nSubject: ${mail.subject}\nAttachments:\n${mail.attachments.map((a) => `  ${a.path} (as ${a.name})`).join('\n')}\n\n${mail.text}`);
}

async function postDue(q, state, stateFile, queueFile, imgDir, o, now, fetchImpl, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), clock = () => new Date()) {
  const live = o.live;
  let post;
  if (o.id) {
    post = view(q, state, findPost(q, o.id) || fail(`no post ${o.id}`));
    out(`dry run for ${post.id} as if it were due (status ${post.status}, pacing not applied)`);
  } else {
    const due = duePost(q, state, now, { imgDir });
    if (!due.post) { out(`nothing to post: ${due.reason}`); return 0; }
    post = due.post;
  }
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
        ? [`  POST /${igId}/media  media_type=REELS, video_url, ${reelMedia.cover_url ? 'cover_url' : 'thumb_offset'}, share_to_feed=true, caption`]
        : n === 1
          ? [`  POST /${igId}/media  image_url, alt_text, caption`]
          : [`  POST /${igId}/media  image_url, alt_text, is_carousel_item=true   (x${n})`, `  POST /${igId}/media  media_type=CAROUSEL, children, caption`]),
      `  GET  /<container>?fields=status_code   until FINISHED (once a minute, at most 6 times${reel ? '; a video still IN_PROGRESS is picked up by the next run' : ''})`,
      `  GET  /${igId}/content_publishing_limit`,
      `  POST /${igId}/media_publish  creation_id`,
      `then: the media id and permalink go into ${stateFile} (not into the queue file)`,
    ].join('\n'));
    return 0;
  }
  if (post.status !== 'approved') fail(`${post.id} is ${post.status}: only approved posts are published`); // duePost checks this too
  const creds = credsFor(q);
  try {
    const g = client(creds, q, fetchImpl);
    const me = await verifyAccount(g, q.account, creds);
    const save = (extra) => { Object.assign(state.posts[post.id], extra); saveState(state, stateFile); };
    const r = await publish(g, me.user_id, reel ? { reel: reelMedia, caption: post.caption } : { images, caption: post.caption }, {
      sleep, containerId: post.container_id, onContainer: (id) => save({ container_id: id }),
      isToday: (ts) => localParts(new Date(ts), q.pacing.timezone).date === localParts(now, q.pacing.timezone).date,
    });
    const postedAt = clock().toISOString();
    transition(q, state, post.id, 'posted', { at: now, by: 'post-due', extra: { ...r, posted_at: postedAt } });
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
    fail(redact(e.message, creds.token));
  }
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
