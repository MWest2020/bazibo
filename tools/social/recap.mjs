// The Sunday recap (Mark, 11 Dec 2026: "We kunnen elke zondag een terugblik doen op de week"): a
// carousel "Terugblik op de week" of what went live on bazibo.nl that week, made from production
// screenshots in the kit's style, with a Dutch caption and (derived from it) the X text. It drafts a
// queue post only: like every post it goes out after Mark's akkoord on the approval mail, and only on
// its Sunday (`expires`). How: docs/how-to/social.md, "The Sunday recap".
//
// The words come from a spec, social/recaps/<sunday>.json, when there is one (written by hand during
// the week, or by the coding session); else from production itself: the release flags that turned on
// that week and the games that came, with the Dutch names from the games' own strings. The pure parts
// are here (tests/recap.test.js); renderRecap() needs a browser.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ASSETS, C, H, OVERFLOW_CHECK, W, esc, ftr, hdr, page, slides } from './layout.mjs';
import { addDays, localParts, ROOT } from './queue.mjs';

export const RECAP_TITLE = 'Terugblik op de week';
export const RECAP_TAG = 'Terugblik';
export const MAX_TOPICS = 8; // cover + 8 + the end slide = 10, the carousel's most here
export const TIPS = 'hallo@bazibo.nl';
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const weekday = (ymd) => ((new Date(`${ymd}T12:00:00Z`).getUTCDay() + 6) % 7) + 1; // 1 = Monday

/** The week (Monday to Sunday) a date is in, by its Sunday: { monday, sunday }. */
export function weekOf(ymd) {
  if (!isDate(ymd)) throw new Error(`not a date: ${ymd} (YYYY-MM-DD)`);
  const sunday = addDays(ymd, 7 - weekday(ymd));
  return { monday: addDays(sunday, -6), sunday };
}

export const recapId = (sunday) => `recap-${sunday}`;
export const specPath = (sunday, root = ROOT) => join(root, 'social', 'recaps', `${sunday}.json`);

/** "7 tot en met 13 december" (or "28 december tot en met 3 januari"). */
export function weekWords({ monday, sunday }) {
  const d = (s) => +s.slice(8, 10);
  const m = (s) => MONTHS[+s.slice(5, 7) - 1];
  return m(monday) === m(sunday) ? `${d(monday)} tot en met ${d(sunday)} ${m(sunday)}` : `${d(monday)} ${m(monday)} tot en met ${d(sunday)} ${m(sunday)}`;
}

/** The flags of a release.js source: { name: true | false | 'test' } (one flag per line, as the kill switch wants). */
export function parseFlags(src) {
  const out = {};
  for (const m of String(src).matchAll(/^\s*'?([a-z0-9-]+)'?\s*:\s*(true|false|'test')\s*,/gm)) out[m[1]] = m[2] === 'true' ? true : m[2] === 'false' ? false : 'test';
  return out;
}

// what a flag that turned on means for parents, in Dutch, when it is not simply a game: the parts
// players can see. A flag missing here gets its game's name and a plain line (a spec can say more).
export const FLAG_TOPICS = {
  'donker-instelling': { title: 'Licht of donker', text: 'Bij Instellingen kies je nu Licht, Automatisch of Donker. Donker is rustig voor de ogen, bijvoorbeeld in de avond.', shot: 'dark', group: 'books' },
  'taal-de': { title: 'Nu ook in het Duits', text: 'Bazibo spreekt nu ook Duits: kies Deutsch bij Instellingen, onder Taal.', shot: 'german', group: 'books' },
  'instellingen-tegels': { title: 'Instellingen in tegels', text: 'Instellingen staan nu in overzichtelijke tegels, net als de spelletjes.', shot: 'settings', group: 'books' },
  // Mark, 16 Dec 2026: no post of its own for the German word games, the Sunday recap tells it (woorden-de, Woordzoeker, came the day before)
  'woorden-de-2': { title: 'Woordspelletjes in het Duits', text: 'In het Duits zijn nu ook Woordzoeker, Letters en Zweedse puzzel er, en de letters van Slangetje en de woordjes van Egeltje, met Duitse woorden en ä, ö, ü en ß.', shot: 'german', group: 'learning' },
  'ouders-leeftijd': { title: 'Leeftijden voor ouders', text: 'Bij Instellingen, Voor ouders, kies je nu leeftijden: dan zie je alleen de spellen en niveaus voor die leeftijden, bijvoorbeeld voor een groep op de bso.', shot: 'settings', group: 'books' },
  'groot-scherm': { title: 'Grote schermen', text: 'Op een groot scherm in de klas is alles nu groter en goed te zien.', shot: null, group: 'books' },
  eindbord: { game: 'schaak', title: 'Het bord blijft staan', text: 'Bij Schaken, Dammen, Vier op een rij en Tijgers en geitjes blijft het bord na de laatste zet in beeld, zodat je kind rustig kan nakijken hoe het ging.' },
  'schaak-terug': { game: 'schaak', text: 'Een zet terugnemen kan nu ook na het einde.' },
  'kwartet-tien': { game: 'kwartet', text: 'Nu met tien sets, met een boerderij en de zee erbij.' },
  'tekenen-tools': { game: 'tekenen', text: 'Met een verfemmer en gladde lijnen.' },
  'tekenen-stempels2': { game: 'tekenen', text: 'Nieuwe stempels: een rondje en een vierkantje.' },
  'tekenen-kleurwiel': { game: 'tekenen', text: 'Meer kleuren om uit te kiezen.' },
  'tuintje-nacht': { game: 'tuintje', text: 'De tuin bij nacht.' },
  'tuintje-zwemmen': { game: 'tuintje', text: 'De eend zwemt in de vijver.' },
  'afval-meer': { game: 'afval', text: 'Meer dingen om te sorteren voor de jongsten.' },
  'winkel-briefjes': { game: 'winkel', text: 'Betalen met briefjes van 5 en 20, en wisselgeld.' },
  'winkel-dollar': { game: 'winkel', text: 'Betalen kan ook in dollars.' },
  'gevoelens-ok': { game: 'gevoelens', text: 'Oké is nu ook een gevoel om te kiezen.' },
  'gevoelens-meer': { game: 'gevoelens', text: 'Soms passen meer gezichtjes bij een verhaaltje.' },
  'letters-45': { game: 'letters', text: 'Voor 4 en 5 jaar eerst de beginletter, en hoofdletters bij kleine letters.' },
  'woordzoeker-groter': { game: 'woordzoeker', text: 'Grotere woorden in de lijst, en elke keer andere woorden.' },
  verhalen: { game: 'verhalen', text: 'Korte verhaaltjes van over de hele wereld, bladzijde voor bladzijde, op een eigen Boekenplank.' },
};
// on for players but nothing to show: the safety net of a start, the app-only parts, a page for parents
export const QUIET_FLAGS = new Set(['herstart-vangnet', 'app-code-tellen', 'app-code-ios', 'app-code-ios-site', 'ouders-instagram', 'tuintje-merel']);

/** The flags that turned on (to true) between two flag sets: [name], in the order of `after`. */
export const flagsTurnedOn = (before, after) => Object.keys(after).filter((k) => after[k] === true && before[k] !== true);

/**
 * The topics of a week from production: games that came (and are on), then the flags that turned on,
 * grouped per game, the special ones by FLAG_TOPICS. `names`: id -> { name, group } of the games.
 * Returns [{ game?, title, text, shot?, group? , flags }] (at most MAX_TOPICS).
 */
export function autoTopics({ flagsBefore, flagsAfter, gamesBefore, gamesAfter, names }) {
  const on = (id) => flagsAfter[id] === undefined || flagsAfter[id] === true;
  const topics = [];
  const byGame = new Map();
  const forGame = (game) => {
    if (!byGame.has(game)) { const t = { game, title: names[game]?.name || game, texts: [], flags: [] }; byGame.set(game, t); topics.push(t); }
    return byGame.get(game);
  };
  for (const g of gamesAfter) if (!gamesBefore.includes(g) && on(g)) { const t = forGame(g); t.isNew = true; }
  for (const f of flagsTurnedOn(flagsBefore, flagsAfter)) {
    if (QUIET_FLAGS.has(f)) continue;
    const known = FLAG_TOPICS[f];
    const game = known?.game || (gamesAfter.includes(f) ? f : gamesAfter.includes(f.split('-')[0]) ? f.split('-')[0] : null);
    if (known && !known.game) { topics.push({ title: known.title, text: known.text, shot: known.shot, group: known.group, flags: [f] }); continue; }
    if (!game) continue; // a flag of something that is no game and not known: nothing to show
    if (!on(game)) continue; // a part of a game that is not live itself: not in the recap
    const t = forGame(game);
    t.flags.push(f);
    if (known?.title && !t.titleSet) { t.title = known.title; t.titleSet = true; }
    if (known?.text) t.texts.push(known.text);
    else if (gamesAfter.includes(f)) t.isNew = true;
  }
  const done = topics.map(({ texts, titleSet, isNew, ...t }) => ({
    ...(t.game ? { ...t, group: names[t.game]?.group, text: texts.length ? texts.join(' ') : isNew ? `Nieuw: ${names[t.game]?.text || 'een nieuw spel.'}` : 'Vernieuwd deze week.' } : t),
    rank: isNew ? 0 : t.game ? 2 : 1,
  }));
  // new games first, then the app's own new things, then the parts of games; what does not fit on a
  // slide is named in one line of the caption
  const sorted = done.map((t, i) => ({ t, i })).sort((a, b) => a.t.rank - b.t.rank || a.i - b.i).map(({ t: { rank, ...t } }) => t);
  const withSlide = sorted.filter(hasSlide);
  const shown = withSlide.slice(0, MAX_TOPICS - 1);
  const rest = [...withSlide.slice(MAX_TOPICS - 1), ...sorted.filter((t) => !hasSlide(t) && t.title)];
  const out = sorted.filter((t) => shown.includes(t));
  if (rest.length) {
    const names2 = rest.map((t) => t.title);
    out.push({ title: 'Verder', text: `ook vernieuwd: ${names2.length > 1 ? `${names2.slice(0, -1).join(', ')} en ${names2.at(-1)}` : names2[0]}.`, shot: null, flags: rest.flatMap((t) => t.flags || []) });
  }
  return out;
}

/** Problems with a spec (social/recaps/<sunday>.json); [] when fine. */
export function specProblems(spec, { sunday, games = [] } = {}) {
  const errs = [];
  if (!spec || typeof spec !== 'object') return ['a spec is an object'];
  if (spec.week !== sunday) errs.push(`week is ${sunday}, the Sunday of the recap`);
  if (spec.intro !== undefined && (typeof spec.intro !== 'string' || !spec.intro.trim())) errs.push('intro is a line of text');
  if (spec.store !== undefined && (typeof spec.store !== 'string' || !spec.store.trim())) errs.push('store is a line of text');
  if (!Array.isArray(spec.topics) || !spec.topics.length || spec.topics.length > MAX_TOPICS) errs.push(`topics: 1 to ${MAX_TOPICS}`);
  for (const [i, t] of (spec.topics || []).entries()) {
    const at = `topic ${i + 1}`;
    if (t.game !== undefined && !games.includes(t.game)) errs.push(`${at}: ${t.game} is no game in web/games`);
    if (t.tile !== undefined && !(typeof t.tile === 'string' && t.game && t.tile.startsWith(`${t.game}-`))) errs.push(`${at}: tile is <game>-<book>, the home tile of a book of its game`);
    if (!t.title && !t.game) errs.push(`${at}: a title, or a game (its name is the title)`);
    if (!t.text?.trim()) errs.push(`${at}: text is missing`);
    if (t.shot !== undefined && t.shot !== null && !['dark', 'german', 'settings'].includes(t.shot) && !(t.shot && Array.isArray(t.shot.steps) && t.shot.steps.length)) errs.push(`${at}: shot is dark, german, settings, null (no slide) or { steps: [...] } (as in a reel scene)`);
    if (t.shot?.steps && !t.alt?.trim()) errs.push(`${at}: a shot played by steps needs alt (what the phone shows)`);
    if (!t.game && t.shot === undefined) errs.push(`${at}: without a game it needs a shot (or null)`);
  }
  return errs;
}

const end = (s) => (/[.?…:]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/** The caption: the week, the intro, a line per topic, the store, where to play, tips, hashtags. */
export function recapCaption({ week, intro, topics, store }) {
  const parts = [`${RECAP_TITLE}: ${weekWords(week)}.`];
  parts.push(end(intro || 'Elke zondag laten we zien wat er die week nieuw is in Bazibo. We bouwen in het open, met de tips van ouders en kinderen'));
  for (const t of topics) parts.push(`${end(t.title)} ${end(t.text)}`);
  if (store) parts.push(end(store));
  parts.push('Op de beelden staat de volledige versie; elk spel heeft ook een gratis deel.');
  parts.push('Swipe voor alles, en speel gratis op bazibo.nl. Zonder reclame, zonder tracking.');
  parts.push(`Tips en wensen zijn welkom via ${TIPS}, of stuur ons een privébericht (DM) op Instagram.`);
  parts.push('#bazibo #terugblik #leerspelletjes #spelenderwijsleren #kinderspelletjes #kleuters #inhetopen #zonderreclame');
  return parts.join('\n\n');
}

const BG = 'Donkerblauwe afbeelding';
const FOOT = 'Onderaan: bazibo.nl, vanaf 3 jaar, zonder reclame.';
const SHOT_ALT = {
  dark: 'het beginscherm van de Bazibo-app in donker: speltegels op een donkerblauwe achtergrond',
  german: 'het beginscherm van de Bazibo-app in het Duits',
  settings: 'Instellingen van de Bazibo-app, met Licht of donker bovenaan en daaronder tegels',
};

/** Alt text per slide: the cover, a slide per topic that has a picture, the end slide. */
export function recapAlts({ week, topics, store }) {
  // as the cover shows them: six chips at most, then "en meer"
  const withSlide = topics.filter(hasSlide);
  const names = withSlide.slice(0, 6).map((t) => t.title);
  if (withSlide.length > 6 || withSlide.length < topics.length) names.push('meer');
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} en ${names.at(-1)}` : names[0];
  const out = [`${BG} met de kop ${RECAP_TITLE}. Daaronder: ${weekWords(week)}. Wat er nieuw is: ${list}. Swipe voor alles. ${FOOT}`];
  for (const t of topics.filter(hasSlide)) {
    const phone = t.alt || SHOT_ALT[t.shot] || `een schermafbeelding van ${t.name || t.title} in de Bazibo-app`;
    out.push(`${BG} met de kop ${end(t.title)} Daaronder: ${end(t.text)} Rechts een telefoon met ${end(phone)} ${FOOT}`);
  }
  out.push(`${BG} met het Bazibo-logo en de kop We bouwen in het open. Daaronder: Tips en wensen zijn welkom via ${TIPS}.${store ? ` ${end(store)}` : ''} ${FOOT}`);
  return out;
}

/** Whether a topic gets its own slide (a topic with shot null is in the caption only). */
export const hasSlide = (t) => t.shot !== null;

// the slides' HTML, on ink (the reels' blue): the cover, one per topic (the kit's single-game slide),
// and the end card
// a chip without a game tile: a small drawn sign in the brand's purple (a moon for dark, DE, a gear), else the mark
const ICONS = {
  dark: '<path d="M30 8a22 22 0 1 0 22 30A17 17 0 0 1 30 8z" fill="#4f43c4"/>',
  german: '<text x="30" y="40" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="26" fill="#4f43c4">DE</text>',
  settings: '<circle cx="30" cy="30" r="9" fill="none" stroke="#4f43c4" stroke-width="5"/><path d="M30 8v8M30 44v8M8 30h8M44 30h8M14.4 14.4l5.7 5.7M39.9 39.9l5.7 5.7M14.4 45.6l5.7-5.7M39.9 20.1l5.7-5.7" stroke="#4f43c4" stroke-width="5" stroke-linecap="round"/>',
};
const chipIcon = (t) => (ICONS[t.shot] ? `<svg width="60" height="60" viewBox="0 0 60 60">${ICONS[t.shot]}</svg>` : `<img src="${ASSETS.mark}" style="width:60px;height:60px">`);

export function coverHtml({ week, topics }) {
  // the topics that have a slide, six at most; a caption-only line ("Verder") is no chip
  const shown = topics.filter(hasSlide);
  const chips = shown.slice(0, 6).map((t) => `<div style="display:flex;align-items:center;gap:18px">
      <div style="width:82px;height:82px;border-radius:22px;overflow:hidden;background:#fff;flex:none;display:flex;align-items:center;justify-content:center">${t.tile ? `<img src="${esc(t.tile)}" style="width:82px;height:82px;object-fit:cover;display:block">` : chipIcon(t)}</div>
      <div style="font:600 38px/1.05 Fredoka;color:${C[`${t.group || 'books'}N`] || C.booksN}">${esc(t.title)}</div></div>`).join('\n');
  const more = shown.length > 6 || shown.length < topics.length ? '<p class="lead" style="font-size:30px">en meer</p>' : '';
  return `<div class="post dark">${hdr(true, RECAP_TAG, C.brand)}<div class="main">
    <h1 style="margin-top:44px">${esc(RECAP_TITLE)}</h1>
    <p class="lead" style="margin-top:22px;font-size:36px">${esc(weekWords(week))}</p>
    <div style="display:flex;flex-direction:column;gap:22px;margin-top:50px">${chips}${more}</div>
    <p class="lead" style="margin-top:auto;margin-bottom:40px;font-size:30px">Swipe voor alles</p>
  </div>${ftr()}</div>`;
}

export function endHtml({ store }) {
  return `<div class="post dark">${hdr(true)}<div class="main" style="justify-content:center;align-items:center;text-align:center">
    <img src="${ASSETS.mark}" style="width:220px;height:220px;margin-bottom:56px">
    <h1>We bouwen in het open</h1>
    <p class="lead" style="margin-top:34px;font-size:38px">Tips en wensen zijn welkom via<br><span style="color:#fff">${esc(TIPS)}</span></p>
    ${store ? `<p class="lead" style="margin-top:40px;font-size:32px;max-width:820px">${esc(end(store))}</p>` : ''}
  </div>${ftr()}</div>`;
}

export function topicHtml(t) {
  return slides({ title: t.title, tag: RECAP_TAG, tagColor: C.brand, dark: true, lead: t.text, games: [{ id: t.game || 'x', name: t.title, group: t.group || 'books', text: t.text, phone: t.phone, tile: t.tile || '' }] })[0].html;
}

/**
 * Where the recap goes in the queue: right before the first post still to go (not posted, rejected
 * or expired on the host) that has no date or a date after the Saturday before; a post due by then
 * keeps its place in front. Returns the index.
 */
export function insertIndex(views, sunday, today) {
  const saturday = addDays(sunday, -1);
  const gone = (v) => v.status === 'posted' || v.status === 'rejected' || (v.expires && v.status !== 'posted' && today > v.expires);
  const i = views.findIndex((v) => !gone(v) && (!v.not_before || v.not_before > saturday));
  return i < 0 ? views.length : i;
}

/** The queue post of the recap (a draft; the images under social/img/<id>/). */
export function recapPost({ week, caption, alts, sha, spec, store }) {
  const id = recapId(week.sunday);
  return {
    id,
    title: `${RECAP_TITLE} (${weekWords(week)})`,
    kind: 'release',
    not_before: week.sunday,
    expires: week.sunday,
    status: 'draft',
    note: `Gemaakt door weekly-recap ${spec ? `met social/recaps/${week.sunday}.json` : 'uit productie zelf (de vlaggen die deze week aangingen)'}; schermafbeeldingen van een kopie van productie (${sha}), dus alleen wat live staat op bazibo.nl. Gaat alleen op zondag ${+week.sunday.slice(8, 10)} ${MONTHS[+week.sunday.slice(5, 7) - 1]} om 19:05; komt je akkoord later, dan vervalt hij en blokkeert hij niets.${store ? ` De regel over de winkels ("${store}") is een belofte vooruit: klopt hij niet meer, antwoord dan niet.` : ''}`,
    caption,
    images: alts.map((alt, i) => ({ file: `${id}/${i + 1}.jpg`, alt })),
    ig_media_id: null,
    posted_at: null,
  };
}

/* ---------- production as the source (git) ---------- */

const git = (args) => execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });

/** The commit of `ref` at a moment (the last one before it), or null when there is none. */
function commitAt(ref, iso) {
  const c = git(['rev-list', '-1', `--before=${iso}`, '--first-parent', ref]).trim();
  return c || null;
}
const gamesAt = (commit) => git(['ls-tree', '--name-only', `${commit}:web/games`]).split('\n').filter(Boolean)
  .filter((g) => { try { git(['cat-file', '-e', `${commit}:web/games/${g}/meta.js`]); return true; } catch { return false; } });
const flagsAt = (commit) => parseFlags(git(['show', `${commit}:web/js/release.js`]));

/** What production says about a week: the flags and games at its start and now. */
export function productionWeek(week, ref = 'origin/production') {
  const startIso = amsterdamMidnight(week.monday);
  const before = commitAt(ref, startIso);
  const after = git(['rev-parse', ref]).trim();
  return {
    sha: after.slice(0, 7),
    flagsBefore: before ? flagsAt(before) : {}, gamesBefore: before ? gamesAt(before) : [],
    flagsAfter: flagsAt(after), gamesAfter: gamesAt(after),
  };
}

/* ---------- the slides (needs a browser) ---------- */

// the UI way to the three special pictures, as reel steps (record-reel.mjs play)
const SPECIAL_STEPS = {
  dark: [{ tap: '#btn-settings', wait: 600 }, { tap: "[data-theme-choice='dark']", wait: 700 }, { tap: "#screen-settings [data-go='home']", wait: 900 }],
  german: [{ tap: '#btn-settings', wait: 600 }, { tap: "[data-lang='de']", wait: 700 }, { tap: "#screen-settings [data-go='home']", wait: 900 }],
  settings: [{ tap: '#btn-settings', wait: 900 }],
};

/**
 * Renders the slides of a recap from a copy of `ref`'s web/ (served on 127.0.0.1, so only what is
 * live): screenshots at 390x844 x3 (the kit's phone), then each slide at 1080x1350 as JPEG into
 * `outDir` (1.jpg, 2.jpg, ...). `topics` get `phone` and `tile` (file URLs). Returns { files, warnings }.
 */
export async function renderRecap({ week, topics, store, outDir, ref = 'origin/production', work }) {
  const { launch } = await import('./browser.mjs');
  const { serve, play } = await import('./record-reel.mjs');
  const { shoot, OWNED_APP } = await import('./shoot.mjs');
  const warnings = [];
  const tmpWeb = mkdtempSync(join(tmpdir(), 'bazibo-recap-web-'));
  const shots = join(work, 'shots');
  rmSync(work, { recursive: true, force: true });
  mkdirSync(shots, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  execFileSync('tar', ['-x', '-C', tmpWeb], { input: execFileSync('git', ['-C', ROOT, 'archive', '--format=tar', ref, 'web'], { maxBuffer: 1 << 30 }) });
  const site = await serve(join(tmpWeb, 'web'));
  const browser = await launch(['--allow-file-access-from-files', '--js-flags=--max-old-space-size=512']);
  try {
    // the games: shoot.mjs's own scenes (or the first free level), and the tiles for the cover
    // a topic's home tile: its game's, or `tile` (a book of Verhalen: verhalen-wereld)
    const tileOf = (t) => t.tile || t.game;
    const gameIds = [...new Set(topics.filter((t) => t.game).map(tileOf))];
    const { shots: got, errors } = gameIds.length ? await shoot(browser, site.url, gameIds, shots) : { shots: {}, errors: [] };
    warnings.push(...errors.map((e) => `shoot: ${e}`));
    for (const t of topics) {
      const g = t.game && got[tileOf(t)];
      if (g) { t.phone = pathToFileURL(g.phone).href; if (existsSync(g.tile)) t.tile = pathToFileURL(g.tile).href; }
    }
    // the special pictures and the topics with their own steps: played like a reel, then a screenshot
    for (const [i, t] of topics.entries()) {
      const steps = typeof t.shot === 'string' ? SPECIAL_STEPS[t.shot] : t.shot?.steps;
      if (!steps) continue;
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'nl-NL' });
      await ctx.addInitScript(OWNED_APP);
      const pg = await ctx.newPage();
      const errs = [];
      pg.on('pageerror', (e) => errs.push(String(e).split('\n')[0]));
      await pg.goto(new URL('index.html', site.url).href, { waitUntil: 'load' });
      await pg.waitForSelector("html[data-ready='1']", { timeout: 30000 });
      await pg.waitForTimeout(600);
      const cdp = await ctx.newCDPSession(pg);
      await play(pg, cdp, steps);
      const file = join(shots, `topic-${i + 1}.png`);
      await pg.screenshot({ path: file });
      if (errs.length) warnings.push(`topic ${i + 1}: page errors: ${errs.join('; ')}`);
      t.phone = pathToFileURL(file).href;
      await ctx.close();
    }
    for (const t of topics) if (hasSlide(t) && !t.phone) throw new Error(`${t.title}: no screenshot`);

    const html = [coverHtml({ week, topics }), ...topics.filter(hasSlide).map(topicHtml), endHtml({ store })];
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    const tmp = join(work, 'slide.html');
    const files = [];
    for (const [i, body] of html.entries()) {
      writeFileSync(tmp, page(body));
      await pg.goto(pathToFileURL(tmp).href);
      await pg.evaluate(() => document.fonts.ready);
      await pg.evaluate(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));
      await pg.waitForTimeout(150);
      for (const w of await pg.evaluate(OVERFLOW_CHECK)) warnings.push(`slide ${i + 1}: ${w}`);
      const file = join(outDir, `${i + 1}.jpg`);
      await pg.screenshot({ path: file, type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: W, height: H } });
      files.push(file);
    }
    await ctx.close();
    return { files, warnings };
  } finally {
    await browser.close();
    site.close();
    rmSync(tmpWeb, { recursive: true, force: true });
  }
}

/** Midnight at the start of a day in Amsterdam, as an ISO time with its offset (+01:00, or +02:00 in summer). */
export function amsterdamMidnight(ymd) {
  for (const off of ['+01:00', '+02:00']) {
    const l = localParts(new Date(`${ymd}T00:00:00${off}`), 'Europe/Amsterdam');
    if (l.date === ymd && l.minutes === 0) return `${ymd}T00:00:00${off}`;
  }
  return `${ymd}T00:00:00+01:00`;
}

/** Today in Amsterdam. */
export const amsterdamToday = (now = new Date()) => localParts(now, 'Europe/Amsterdam').date;

/** A spec from social/recaps/<sunday>.json, or null. */
export function loadSpec(sunday, root = ROOT) {
  const f = specPath(sunday, root);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
}
