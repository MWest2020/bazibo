// What a Bazibo Instagram post also becomes elsewhere (Mark, 11 Dec 2026, mail "Bazibo: elke
// Instagram-post ook op X en op mijn eigen Instagram"):
//   1. X: the same post on Bazibo's X account, at the same moment, with the same image(s) or video,
//      a text of at most 280 characters with a link to bazibo.nl, and no other content than on
//      Instagram;
//   2. his own Instagram: the post as a Collab with @markwesterweel, or else a story there;
//   3. the X catch-up: the recent Instagram posts onto X, one a day, newest first;
//   4. one approval mail per post that shows all three.
// A queue opts in with `crosspost` (social/queue.json does); a post can narrow it with `x_caption`,
// `x_media`, `x_skip` and `collab_skip`. Pure: no network, no files apart from the hashes' reads.
// How: docs/how-to/social.md.

/**
 * When cross-posting began: an approval mail asked before this showed Instagram only, so its akkoord
 * is for Instagram only (19:00 on 11 Dec 2026 in Amsterdam, just before the code was merged; a mail
 * asked later by the old code fails closed: approve refuses it and it is asked again).
 */
export const CROSSPOST_SINCE = '2026-12-11T18:00:00.000Z';

/** GoFundMe is only for Instagram (Mark, 7 Dec 2026): a post that mentions it never goes to X. */
export const GOFUNDME = /go\s*fund\s*me/i;
export const X_MAX = 280; // X's limit, in its weighted characters
// a derived text stays a few characters under the limit, in case X counts a character higher than xLength
export const X_MARGIN = 5;
export const X_URL_WEIGHT = 23; // every link counts as 23, whatever its length (t.co)
export const X_MAX_MEDIA = 4; // images per X post; a video goes alone
export const X_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // tweet_image (docs.x.com, checked 11 Dec 2026)
export const X_VIDEO_MAX_BYTES = 512 * 1024 * 1024; // tweet_video
export const X_VIDEO_MAX_SECONDS = 140;
export const COLLAB_MAX = 3; // Graph API v27.0: "up to 3 instagram usernames"

// what X may see as a link: a scheme, or labels with dots ending in a top-level domain of letters
// (bazibo.nl, speel.games). X knows the real list; xLength counts each as the larger of 23 and its
// own length, so it is never low whichever way X decides
// sure to be a link for X: a scheme, or a top-level domain X certainly knows
const SURE_LINK = /^(?:https?:\/\/|(?:[a-z0-9-]+\.)+(?:nl|com|be|de|eu|org|net|app|dev|io)(?:\/|$))/i;
const URL_RE = /\b(?:https?:\/\/[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?)/gi;
// the code points X counts as 1 (twitter-text v3 config); everything else counts 2
const LIGHT = [[0, 4351], [8192, 8205], [8208, 8223], [8242, 8247]];

/**
 * The length of a text as X counts it: links 23 each, Latin and common punctuation 1, the rest 2
 * (emoji, CJK). It may count an emoji sequence a little high, never low.
 */
export function xLength(text) {
  let n = 0;
  const s = String(text).replace(URL_RE, (u) => { n += SURE_LINK.test(u) ? X_URL_WEIGHT : Math.max(X_URL_WEIGHT, [...u].length); return ''; });
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    n += LIGHT.some(([a, b]) => cp >= a && cp <= b) ? 1 : 2;
  }
  return n;
}

const paragraphs = (s) => String(s).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
const sentences = (p) => p.split(/(?<=[.!?…])\s+/).filter(Boolean);
const HASHTAGS_ONLY = /^(?:#[\p{L}\p{N}_]+\s*)+$/u;
// the Instagram-only lines: the DM invitation, anything about Instagram itself, swiping
const INSTAGRAM_ONLY = /instagram|privébericht|\bDM\b/i;

/**
 * The X text of an Instagram caption, deterministic: only paragraphs and sentences of the caption
 * itself, in its order, so nothing is said on X that Instagram does not say. It drops the hashtag
 * lines, the lines about Instagram (the DM invitation), any GoFundMe line and inline hashtags,
 * keeps the first paragraph (cut to whole sentences when it is long), then the next paragraphs that
 * fit, and ends with the caption's sentence with the link ("Speel gratis op bazibo.nl.") or, when it
 * has none, the bare link. "Swipe voor …, en speel" (a carousel's) loses its swipe part on X.
 */
export function deriveXCaption(caption, link = 'bazibo.nl') {
  const linkRe = new RegExp(link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const paras = paragraphs(caption)
    .filter((p) => !HASHTAGS_ONLY.test(p) && !INSTAGRAM_ONLY.test(p) && !GOFUNDME.test(p))
    .map((p) => p.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '').replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);
  // the call to action: the last sentence with the link, without a carousel's swipe part
  let cta = null;
  let ctaPara = -1;
  for (const [i, p] of paras.entries()) {
    for (const s of sentences(p)) if (linkRe.test(s)) { cta = s; ctaPara = i; }
  }
  if (cta) {
    const m = /^swipe\b[^,]*,\s*en\s+(.*)$/i.exec(cta);
    if (m) cta = m[1].charAt(0).toUpperCase() + m[1].slice(1);
  }
  // a link sentence too long to leave room for the opening: the bare link instead
  const tail = cta && xLength(cta) <= (X_MAX - X_MARGIN) / 2 ? cta : link;
  const budget = X_MAX - X_MARGIN - xLength(tail) - 2; // two newlines before the tail
  const body = [];
  let used = 0;
  const fits = (t) => used + (body.length ? 2 : 0) + xLength(t) <= budget;
  for (const [i, p] of paras.entries()) {
    if (ctaPara >= 0 && i > ctaPara) break; // what comes after the link sentence stays off X: the order holds
    // the paragraph that holds the call to action keeps only what comes before it
    let text = p;
    if (i === ctaPara) {
      const ss = sentences(p);
      const at = ss.findIndex((s) => linkRe.test(s));
      text = ss.slice(0, Math.max(0, at)).join(' ');
      if (!text) continue;
    }
    if (fits(text)) { used += (body.length ? 2 : 0) + xLength(text); body.push(text); continue; }
    if (body.length) {
      // a later paragraph that does not fit: its first sentences that do, then stop (the text stays in order)
      let part = '';
      for (const s of sentences(text)) {
        const next = part ? `${part} ${s}` : s;
        if (!fits(next)) break;
        part = next;
      }
      if (part) body.push(part);
      break;
    }
    // the first paragraph is too long: whole sentences while they fit, else words with an ellipsis
    let cut = '';
    for (const s of sentences(text)) {
      const next = cut ? `${cut} ${s}` : s;
      if (xLength(next) > budget) break;
      cut = next;
    }
    if (!cut) {
      for (const w of text.split(/\s+/)) {
        const next = cut ? `${cut} ${w}` : w;
        if (xLength(`${next}…`) > budget) break;
        cut = next;
      }
      cut = `${cut.replace(/[,;:]$/, '')}…`;
    }
    body.push(cut);
    used = xLength(cut);
    break;
  }
  return [...body, tail].join('\n\n');
}

/** The queue's cross-post settings, or null when the queue has none (Mark's own queue). */
export const crosspostOf = (q) => (q && q.crosspost) || null;

/** Why this post does not go to X (a text), or null when it does. */
export function xSkipReason(q, post) {
  const c = crosspostOf(q);
  if (!c?.x) return 'this queue does not post to X';
  if (post.x_skip) return post.x_skip;
  if (GOFUNDME.test(post.caption || '') || GOFUNDME.test(post.x_caption || '')) return 'GoFundMe only on Instagram (Mark, 7 Dec 2026)';
  return null;
}

/** The text that goes to X: the post's x_caption, else the one derived from its caption. */
export const xCaptionFor = (q, post) => post.x_caption ?? deriveXCaption(post.caption || '', crosspostOf(q)?.x?.link || 'bazibo.nl');

/**
 * The media that go to X, in order: a reel's video, or up to 4 images (the post's x_media, 1-based
 * numbers of its images, else the first 4). [{ file, type, index }]
 */
export function xMediaFor(q, post) {
  if (post.kind === 'reel') return [{ file: post.video, type: 'video/mp4', index: 1 }];
  const imgs = post.images || [];
  const picks = Array.isArray(post.x_media) ? post.x_media : imgs.slice(0, X_MAX_MEDIA).map((_, i) => i + 1);
  return picks.filter((n) => imgs[n - 1]).map((n) => ({ file: imgs[n - 1].file, type: 'image/jpeg', index: n, alt: imgs[n - 1].alt }));
}

/**
 * Who this post invites as Collab (empty when off): the names in `crosspost.collaborators`. A name of one
 * of our accounts (ACCOUNTS) is invited by its username at post time, looked up by its id (insta.mjs
 * collabHandles), so a renamed account keeps its Collab; the approval hash covers these names.
 */
export function collaboratorsFor(q, post) {
  const c = crosspostOf(q);
  if (!c?.collaborators?.length || post.collab_skip) return [];
  return [...c.collaborators];
}

/** The account that gets a story when the Collab fails, or null. */
export function storyFallbackFor(q, post) {
  const c = crosspostOf(q);
  return collaboratorsFor(q, post).length && c?.story_fallback ? c.story_fallback : null;
}

/** True when this post is cross-posted at all (to X or as a Collab): then the approval covers that too. */
export const crossposts = (q, post) => !xSkipReason(q, post) || collaboratorsFor(q, post).length > 0;

/**
 * Problems with a queue's crosspost settings and a post's X and Collab fields (empty = fine).
 * `accounts` is the map of Instagram accounts the tools may post to.
 */
export function crosspostProblems(q, accounts) {
  const errs = [];
  const c = q.crosspost;
  if (c === undefined) {
    for (const p of q.posts || []) {
      for (const k of ['x_caption', 'x_media', 'x_skip', 'collab_skip']) if (p[k] !== undefined) errs.push(`post ${p.id}: ${k} needs crosspost in the queue`);
    }
    return errs;
  }
  if (!c || typeof c !== 'object') return ['crosspost is an object'];
  const known = ['$comment', 'x', 'collaborators', 'story_fallback'];
  for (const k of Object.keys(c)) if (!known.includes(k)) errs.push(`crosspost.${k} is not a setting (${known.slice(1).join(', ')})`);
  if (c.x !== undefined && c.x !== null) {
    if (typeof c.x !== 'object') errs.push('crosspost.x is { "link": "bazibo.nl" } or null');
    else if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(c.x.link || '')) errs.push('crosspost.x.link is a bare domain, like bazibo.nl');
  }
  if (c.collaborators !== undefined) {
    if (!Array.isArray(c.collaborators) || c.collaborators.length > COLLAB_MAX || c.collaborators.some((u) => !/^[a-z0-9._]{1,30}$/.test(u))) {
      errs.push(`crosspost.collaborators is a list of up to ${COLLAB_MAX} Instagram usernames`);
    } else if (c.collaborators.includes(q.account)) errs.push('crosspost.collaborators cannot hold the queue\'s own account');
  }
  if (c.story_fallback !== undefined && c.story_fallback !== null) {
    if (!Object.hasOwn(accounts, c.story_fallback)) errs.push(`crosspost.story_fallback must be one of ${Object.keys(accounts).join(', ')} (the tools post the story there)`);
    else if (!(c.collaborators || []).includes(c.story_fallback)) errs.push('crosspost.story_fallback is the collaborator whose Collab it replaces');
  }
  for (const p of q.posts || []) {
    const at = `post ${p.id}`;
    if (p.x_skip !== undefined && !(typeof p.x_skip === 'string' && p.x_skip.trim())) errs.push(`${at}: x_skip is why it does not go to X (a text)`);
    if (p.collab_skip !== undefined && !(typeof p.collab_skip === 'string' && p.collab_skip.trim())) errs.push(`${at}: collab_skip is why it is no Collab (a text)`);
    if (p.x_caption !== undefined && !(typeof p.x_caption === 'string' && p.x_caption.trim())) errs.push(`${at}: x_caption is a text when present`);
    if (p.x_media !== undefined) {
      const n = (p.images || []).length;
      if (p.kind === 'reel') errs.push(`${at}: x_media is for images; a reel's video goes to X as it is`);
      else if (!Array.isArray(p.x_media) || !p.x_media.length || p.x_media.length > X_MAX_MEDIA || new Set(p.x_media).size !== p.x_media.length
        || p.x_media.some((i) => !Number.isInteger(i) || i < 1 || i > n)) errs.push(`${at}: x_media is 1 to ${X_MAX_MEDIA} different image numbers from 1 to ${n}`);
    }
    if (xSkipReason(q, p) || !c.x) continue;
    const text = xCaptionFor(q, p);
    const len = xLength(text);
    if (len > X_MAX) errs.push(`${at}: the X text is ${len} characters (X counts a link as ${X_URL_WEIGHT}), X takes ${X_MAX}`);
    if (!text.toLowerCase().includes(c.x.link)) errs.push(`${at}: the X text has no link to ${c.x.link}`);
    if (/(^|\s)#[\p{L}\p{N}_]+/u.test(text) && p.x_caption === undefined) errs.push(`${at}: the derived X text still has a hashtag`);
  }
  return errs;
}
