// The static website pages of bazibo.nl for search engines, AI assistants and teachers, generated
// from the games' own metadata so they stay in step with the app (docs/reference/seo.md#game-pages):
//   web/nl/spellen/ and web/en/games/                 every game, by group, with age and groep
//   web/nl/spellen/<slug>/ and web/en/games/<slug>/   one page per game
//   web/nl/leerkrachten/ and web/en/teachers/         for teachers, with the games per groep
//   web/nl/leerkrachten/avg/ and web/en/teachers/gdpr/  the privacy summary for schools, one printable A4
//   web/nl/, web/en/, web/de/, web/fr/ and web/es/    a page per language of the app: what Bazibo is, in that language
//   web/llms.txt and web/llms-full.txt                for AI assistants (llmstxt.org)
//   web/sitemap.xml                                   every indexable page with its hreflang twin
// Sources: the games and their groups (web/js/games.js, the release flags in web/js/release.js),
// their names (each game's strings.js), their ages (the README's games table, which names the ages
// of each game's page in docs/games/), what a child does and what is free (the parents' pages
// Plannen / Roadmap), and what a child practises (tools/site/learn.mjs). The screenshots are
// web/img/site/<id>-<lang>.webp (tools/site_shots.py).
// These pages are for the website only: no script, nothing loaded from elsewhere, not in the
// service worker's cache and not in the apps (tools/site-only.mjs).
//   node tools/gen-site.mjs           write the files
//   node tools/gen-site.mjs --check   exit 1 when a file differs from what it would write (npm test runs it too)
//   node tools/gen-site.mjs --accept <dir>   the acceptance copy: the same pages with the texts of 'test' website flags
//                                     in, into <dir> (a staged copy; never web/ or anything in it; tools/stage-accept.sh)
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES, GROUPS, WORD_GAMES, hiddenForLang } from '../web/js/games.js';
import { sectionsFor, groupOf, orderGames, LAYOUTS } from '../web/js/section-map.js';
import { released, RELEASE, TEST } from '../web/js/release.js';
import { t, setLang } from '../web/js/i18n.js';
import { BRAND } from '../web/js/brand.js';
import { PLAY_URL, APP_STORE_URL } from '../web/js/store-links.js';
import { SITE } from '../web/js/seo.js';
import { LEARN, AREAS } from './site/learn.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WEB = join(ROOT, 'web');
for (const g of GAMES) await import(`../web/games/${g.id}/strings.js`);

// A text on these pages can wait for a release flag (a part of the website, `site-…` in web/js/release.js). Its pages
// run no script, so the flag works here: off, the text is left out; 'test', it is in the acceptance copy only, which
// tools/stage-accept.sh writes again with `--accept <dir>` (never web/ itself, never production).
let ACCEPT = false;
let FLAGS = RELEASE;
/** Whether a website text behind flag `f` is on: for players (true), or in the acceptance copy ('test'). `flags`,
 *  `accept`: for the tests (a killed flag is false: off everywhere). */
export const textOn = (f, flags = FLAGS, accept = ACCEPT) => {
  if (released(f, flags)) return true;
  const on = accept && flags[f] === TEST;
  if (on) USED?.add(f);
  return on;
};

// The red marks of the acceptance site (Mark, 18 Dec 2026; docs/reference/release-flags.md#red-marks-on-acceptance): in
// the acceptance copy every page links css/test-marks.css (copied there by tools/stage-accept.sh, never in web/), and
// what a page shows because of a 'test' flag carries data-test-flag="<flag>". Without --accept none of it is written.
let USED = null; // the 'test' flags textOn turned on while testUsed() listens
/** The 'test' flags that `fn` needed textOn to turn on (only in the acceptance copy; else none). */
export function testUsed(fn) {
  const was = USED;
  USED = new Set();
  try {
    fn();
    return [...USED];
  } finally {
    USED = was;
  }
}
/** ` data-test-flag="…"` for an element that shows because of those flags, or ''. */
const testAttr = (flags) => (flags.length ? ` data-test-flag="${flags.join(' ')}"` : '');
/** `html` in a span with the red mark when `fn` needed a 'test' flag. */
const testSpan = (fn, html) => {
  const used = testUsed(fn);
  return used.length ? `<span${testAttr(used)}>${html}</span>` : html;
};
/** The red marks' stylesheet, in the acceptance copy only. */
const marksLink = (dir) => (ACCEPT ? [`  <link rel="stylesheet" href="${rel(dir, 'css/test-marks.css')}">`] : []);

// bump when the text of the pages changes (not for a new game: its page says what Plannen says)
export const UPDATED = { nl: '16 december 2026', en: '16 December 2026' };
const LANGS = ['nl', 'en'];
const OTHER = { nl: 'en', en: 'nl' };
const DIRS = {
  games: { nl: 'nl/spellen/', en: 'en/games/' },
  teachers: { nl: 'nl/leerkrachten/', en: 'en/teachers/' },
  privacy: { nl: 'nl/leerkrachten/avg/', en: 'en/teachers/gdpr/' },
};
const CSP = "default-src 'self'; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

// ---------- the facts per game ----------

const clean = (s) => s.replace(/­/g, '').replace(/‑/g, '-');
const titleOf = (g, lang) => {
  setLang(lang);
  return clean(t(g.titleKey));
};
// the rows of the home screen as the app has them (web/js/section-map.js): GROUPS with the layouts whose flags are on
// here (textOn: for players, or 'test' in the acceptance copy), and each game in the row the app puts it in
const SECTION_KEYS = new Map([...GROUPS, ...LAYOUTS.flatMap((l) => l.sections || [])].map((g) => [g.id, g.titleKey]));
const siteSections = () => sectionsFor((f) => textOn(f));
const groupTitle = (id, lang) => {
  setLang(lang);
  return t(SECTION_KEYS.get(id));
};
export const slugOf = (title) =>
  title.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** { id: [min, max] | null } from the README's games table ("-": no age band of its own; "3+": 3-10). */
export function readmeAges(readme = readFileSync(join(ROOT, 'README.md'), 'utf8')) {
  const out = {};
  for (const m of readme.matchAll(/^\| \[[^\]]+\]\(docs\/games\/([a-z]+)\.md\) \| [^|]+ \| ([^|]+) \|/gm)) {
    const a = m[2].trim();
    const r = a.match(/^(\d+)-(\d+)$/) || a.match(/^(\d+)\+$/);
    out[m[1]] = a === '-' ? null : r ? [Number(r[1]), Number(r[2] ?? 10)] : undefined;
  }
  return out;
}

/** { nl: { title: html }, en: { ... } }: what a child does and what is free, from Plannen / Roadmap. */
export function plannenLines() {
  const out = {};
  for (const [lang, page] of [['nl', 'nl/plannen/index.html'], ['en', 'en/roadmap/index.html']]) {
    out[lang] = {};
    const html = readFileSync(join(WEB, page), 'utf8');
    // a line can depend on a release flag: data-release="f" is what players see once f is on,
    // data-release-off="f" what they see while it is off; the page carries both (AGENTS.md)
    for (const m of html.matchAll(/<li((?: [a-z-]+(?:="[^"]*")?)*)><strong>([^<]+)<\/strong>(?: \([^)]*\))?: (.*)<\/li>/g)) {
      const on = m[1].match(/data-release="([^"]*)"/)?.[1];
      const off = m[1].match(/data-release-off="([^"]*)"/)?.[1];
      if ((on && !released(on)) || (off && released(off))) continue;
      out[lang][clean(m[2])] = m[3].trim(); // its flag spans resolved when a page is written (flagSpans)
    }
  }
  return out;
}

/** A part of a Plannen / Roadmap line can depend on a flag too (the Boekenplank's free sentences, 'boekenplank-gratis'):
 *  a span with data-release="f" stays while f is on (textOn: the flags of this run), one with data-release-off="f"
 *  while it is off; the span itself goes (these pages run no script). */
export const flagSpans = (html) =>
  html.replace(/<span data-release(-off)?="([^"]*)"(?: hidden)?>([^<]*)<\/span>/g, (_, isOff, f, t) => (textOn(f) !== !!isOff ? t : '')).replace(/ {2,}/g, ' ').trim();

/** The Dutch school groep for an age band: a child of 4 starts in groep 1, of 6 in groep 3. */
export function groepen([min, max]) {
  const from = Math.max(1, min - 3);
  const to = Math.min(8, max - 3);
  return { peuters: min < 4, from, to };
}

/** The ages of game `g` and its groep: where Dutch schools teach what it practises (`school` in
 *  tools/site/learn.mjs, sourced), otherwise the groep derived from the ages. */
function ageLine(g, lang) {
  const ages = agesOf(g, lang);
  const school = g.learn.school;
  if (ages && school) {
    const s = school[0] === school[1] ? `${school[0]}` : `${school[0]}–${school[1]}`;
    if (lang === 'nl') return `${ages[0]}–${ages[1]} jaar · op school in groep ${s}`;
    return `ages ${ages[0]}–${ages[1]} · taught in Dutch school groep ${s}`;
  }
  if (!ages) return lang === 'nl' ? 'geen eigen leeftijdsniveaus, voor heel Bazibo (vanaf 3 jaar)' : 'no age levels of its own, for all of Bazibo (from age 3)';
  const { peuters, from, to } = groepen(ages);
  const gr = from === to ? `${from}` : `${from}–${to}`;
  if (lang === 'nl') return `${ages[0]}–${ages[1]} jaar · ${peuters ? 'peuters en ' : ''}groep ${gr}`;
  return `ages ${ages[0]}–${ages[1]} · Dutch school ${peuters ? 'pre-school and ' : ''}groep ${gr}`;
}

const AGES = readmeAges();
/** The ages of game `g` for a reader of `lang`. */
export const agesOf = (g, lang) => (lang === 'en' && g.agesEn) || g.ages;
const LINES = plannenLines();

/** A game with books (Verhalen: a tile per book on the Boekenplank, no tile of its own): the books a player sees now,
 *  only those whose release flag is on (a book still 'test' is not named), with their names; null for any other game. */
function booksOf(g) {
  if (!g.shelves) return null;
  return g.booksShown((flag) => released(flag)).map((sh) => {
    const key = `${g.id}.shelf.${sh.id}`;
    const title = {};
    for (const lang of LANGS) {
      setLang(lang);
      title[lang] = clean(t(key));
    }
    return { id: sh.id, title };
  });
}

/** The app's languages a player can choose now: Dutch and English, and German, French, Spanish, Czech, Swedish and
 *  Turkish, and Ukrainian while their release flag is on (textOn: a killed 'taal-fr' leaves French out of every page again; Czech,
 *  Swedish and Turkish are false, on only in the separate preview's copy, tools/stage-accept.sh --preview). */
export const siteLangs = () => ['nl', 'en', ...['de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk'].filter((l) => textOn(`taal-${l}`))];
/** Whether game `id` is played in language `lang` on these pages: a word game only once its words in that language are
 *  on (games.js hiddenForLang with textOn: 'woorden-de', 'woorden-de-2', 'woorden-fr'; a kill takes it off again). */
const playedIn = (id, lang) => !hiddenForLang(id, lang, (f) => textOn(f));
/** The site's languages (beyond Dutch and English) in which some word game still waits for its words. */
const wordsWait = () => siteLangs().filter((l) => l !== 'nl' && l !== 'en' && WORD_GAMES.some((id) => !playedIn(id, l)));
const LANG_NAME = {
  nl: { nl: 'Nederlands', en: 'Engels', de: 'Duits', fr: 'Frans', es: 'Spaans', cs: 'Tsjechisch', sv: 'Zweeds', tr: 'Turks', uk: 'Oekraïens' },
  en: { nl: 'Dutch', en: 'English', de: 'German', fr: 'French', es: 'Spanish', cs: 'Czech', sv: 'Swedish', tr: 'Turkish', uk: 'Ukrainian' },
  de: { nl: 'Niederländisch', en: 'Englisch', de: 'Deutsch', fr: 'Französisch', es: 'Spanisch', cs: 'Tschechisch', sv: 'Schwedisch', tr: 'Türkisch', uk: 'Ukrainisch' },
  fr: { nl: 'néerlandais', en: 'anglais', de: 'allemand', fr: 'français', es: 'espagnol', cs: 'tchèque', sv: 'suédois', tr: 'turc', uk: 'ukrainien' },
  es: { nl: 'neerlandés', en: 'inglés', de: 'alemán', fr: 'francés', es: 'español', cs: 'checo', sv: 'sueco', tr: 'turco', uk: 'ucraniano' },
  cs: { nl: 'nizozemština', en: 'angličtina', de: 'němčina', fr: 'francouzština', es: 'španělština', cs: 'čeština', sv: 'švédština', tr: 'turečtina', uk: 'ukrajinština' },
  sv: { nl: 'nederländska', en: 'engelska', de: 'tyska', fr: 'franska', es: 'spanska', cs: 'tjeckiska', sv: 'svenska', tr: 'turkiska', uk: 'ukrainska' },
  tr: { nl: 'Felemenkçe', en: 'İngilizce', de: 'Almanca', fr: 'Fransızca', es: 'İspanyolca', cs: 'Çekçe', sv: 'İsveççe', tr: 'Türkçe', uk: 'Ukraynaca' },
  uk: { nl: 'нідерландська', en: 'англійська', de: 'німецька', fr: 'французька', es: 'іспанська', cs: 'чеська', sv: 'шведська', tr: 'турецька', uk: 'українська' },
};
const COUNT = {
  nl: ['', '', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes', 'Zeven', 'Acht', 'Negen'],
  en: ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'],
  de: ['', '', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun'],
  fr: ['', '', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf'],
  es: ['', '', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve'],
  // Czech: "Jazyky: 8." keeps the noun the same for every count (2-4 jazyky, 5+ jazyků), see LANGS_HEAD
  cs: ['', '', '2', '3', '4', '5', '6', '7', '8', '9'],
  sv: ['', '', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta', 'Nio'],
  tr: ['', '', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz'],
  // Ukrainian: "Мови: 9." keeps the noun the same for every count (2-4 мови, 5+ мов), see LANGS_HEAD
  uk: ['', '', '2', '3', '4', '5', '6', '7', '8', '9'],
};
const LANGS_WORD = { nl: 'talen', en: 'languages', de: 'Sprachen', fr: 'langues', es: 'idiomas', cs: 'jazyky', sv: 'språk', tr: 'dil', uk: 'мови' };
/** The head of the languages line ("Vijf talen."); Czech as "Jazyky: 8." so the noun never has to agree with the count. */
const LANGS_HEAD = (lang, n) => (lang === 'cs' ? `Jazyky: ${n}.` : lang === 'uk' ? `Мови: ${n}.` : `${COUNT[lang][n]} ${LANGS_WORD[lang]}.`);
/** "(in German still without the word games)" in each language; `x`: the names of the languages that wait. */
const WAIT_WORDS = {
  nl: (x) => `in het ${listOf(x, 'nl')} nog zonder de woordspellen`,
  en: (x) => `in ${listOf(x, 'en')} still without the word games`,
  de: (x) => `auf ${listOf(x, 'de')} noch ohne die Wortspiele`,
  fr: (x) => `pour l’instant sans les jeux de mots ${listOf(x.map((n) => `en ${n}`), 'fr')}`,
  es: (x) => `${listOf(x.map((n) => `en ${n}`), 'es')}, todavía sin los juegos de palabras`,
  cs: (x) => `bez slovních her zatím: ${listOf(x, 'cs')}`,
  sv: (x) => `på ${listOf(x, 'sv')} ännu utan ordspelen`,
  tr: (x) => `${listOf(x, 'tr')} dillerinde kelime oyunları henüz yok`,
  uk: (x) => `без ігор зі словами поки що: ${listOf(x, 'uk')}`,
};
const AND = { nl: 'en', en: 'and', de: 'und', fr: 'et', es: 'y', cs: 'a', sv: 'och', tr: 've', uk: 'і' };
/** "A, B or C" in English. */
const orList = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`);
/** The teachers' pages' line on the languages ("Vijf talen. Nederlands, Engels, ... (in het Duits, ... nog zonder de
 *  woordspellen)."): the word games wait for their own words in every language but Dutch and English (NO_WORDS_LANGS). */
function langsLine(lang) {
  const langs = siteLangs();
  const names = langs.map((l) => LANG_NAME[lang][l]);
  names[0] = names[0].replace(/^./, (c) => c.toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en'));
  const waits = wordsWait().map((l) => LANG_NAME[lang][l]);
  const head = `<strong>${LANGS_HEAD(lang, langs.length)}</strong> ${listOf(names, lang)}`;
  if (!waits.length) return `${head}.`;
  return `${head} (${WAIT_WORDS[lang](waits)}).`;
}

/** "A, B and C" in this language. */
const listOf = (items, lang) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${AND[lang]} ${items.at(-1)}`);

/** Every game a player can see now (its release flag on), in the order of the home screen. */
export function siteGames() {
  return orderGames(GAMES.filter((g) => g.status === 'ready' && released(g.id)), (f) => textOn(f)).map((g) => {
    const title = { nl: titleOf(g, 'nl'), en: titleOf(g, 'en') };
    const learn = LEARN[g.id];
    if (!learn) throw new Error(`tools/site/learn.mjs: no line for ${g.id}`);
    if (!(g.id in AGES)) throw new Error(`README.md: no row for docs/games/${g.id}.md`);
    const does = {};
    for (const lang of LANGS) {
      does[lang] = LINES[lang][title[lang]] && flagSpans(LINES[lang][title[lang]]).replace(/^./, (c) => c.toUpperCase());
      if (!does[lang]) throw new Error(`${lang === 'nl' ? 'nl/plannen' : 'en/roadmap'}: no line for ${title[lang]}`);
    }
    return {
      id: g.id,
      group: groupOf(g, (f) => textOn(f)),
      title,
      slug: { nl: slugOf(title.nl), en: slugOf(title.en) },
      ages: AGES[g.id],
      agesEn: learn.agesEn ?? null, // where an English reader's country has no young tier (Kaartpuzzel)
      learn,
      does,
      langs: siteLangs().filter((l) => playedIn(g.id, l)), // a word game waits for its words in the others
      books: booksOf(g),
      webOnly: !!g.webOnly, // on the website only, never in the apps (Lachspiegel: meta.webOnly)
    };
  });
}

// ---------- HTML ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
/** A relative link from page dir `from` to dir `to` (both relative to web/, ending in '/'; '' is the root). */
export function rel(from, to) {
  const up = from.split('/').filter(Boolean).length;
  return '../'.repeat(up) + to || './';
}

function webpSize(file) {
  const b = readFileSync(file);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') {
    const n = b.readUInt32LE(21);
    return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)];
  }
  throw new Error(`${file}: not a WebP`);
}

const UI = {
  nl: {
    back: '← Speel Bazibo',
    menu: 'Menu',
    games: 'Alle spellen',
    teachers: 'Voor leerkrachten',
    privacySchools: 'Privacy voor scholen',
    privacy: 'Privacy',
    terms: 'Voorwaarden',
    help: 'Vragen en klachten',
    roadmap: 'Plannen',
    otherLang: 'English',
    learns: 'Wat je kind oefent',
    does: 'Wat je kind doet',
    free: 'Gratis en volledig',
    area: 'Past bij',
    play: 'Speel nu',
    more: 'Meer in',
    shot: (n) => `Schermafbeelding van ${n} in Bazibo, het gratis deel`,
    freeText: 'Elk spel heeft een gratis deel, zonder account en zonder reclame. Eén aankoop van €1 opent alles in alle spellen: in de Android-app via Google Play, op de website met een Bazibo-code. Geen abonnement.',
    // #368 (flag 'site-een-euro'): the same, said plainer
    freeText2: '€1 voor alles: één keer betalen en alles in alle spellen gaat open. Geen losse pakketten, geen abonnement, geen reclame en geen account. Bazibo verzamelt niets over je kind. Elk spel heeft een gratis deel. Kopen kan in de Android-app via Google Play, of op de website met een Bazibo-code.',
    // the whole Boekenplank free (flag 'boekenplank-gratis', Mark 22 Dec 2026): a game page of the Boekenplank
    freeBooks: 'Alles op de Boekenplank is gratis, ook zonder de volledige versie: zonder account, zonder reclame en zonder iets te kopen. De andere spellen hebben elk een gratis deel; één keer €1 opent alles in alle spellen.',
    oneEuro: '<strong>€1 voor alles.</strong> Eén keer betalen en alles in alle spellen gaat open. Geen losse pakketten, geen abonnement. Bazibo verzamelt niets over je kind.',
    howOpen: (n, gr, books, webOnly) => `Open Bazibo en tik in de rij ${gr} op ${!books ? n : books.length === 1 ? `het boek ${books[0]}` : `een van de boeken: ${listOf(books, 'nl')}`}. ${webOnly ? 'Alleen op de website, nog niet in de apps.' : 'Werkt in de browser, ook zonder internet na het eerste bezoek, en als app voor Android, iPhone en iPad.'}`,
    areaNote: 'Onze eigen indeling op onderwerp, naar de leergebieden van de kerndoelen; niet door SLO beoordeeld.',
    footerLine: 'Bazibo: spelletjes vanaf 3 jaar, voor kinderen van alle leeftijden. Geen reclame, geen tracking, geen account. Open source.',
  },
  en: {
    back: '← Play Bazibo',
    menu: 'Menu',
    games: 'All games',
    teachers: 'For teachers',
    privacySchools: 'Privacy for schools',
    privacy: 'Privacy',
    terms: 'Terms',
    help: 'Questions and complaints',
    roadmap: 'Roadmap',
    otherLang: 'Nederlands',
    learns: 'What your child practises',
    does: 'What your child does',
    free: 'Free and full version',
    area: 'Fits',
    play: 'Play now',
    more: 'More in',
    shot: (n) => `Screenshot of ${n} in Bazibo, the free part`,
    freeText: 'Every game has a free part, with no account and no ads. One purchase of €1 opens everything in every game: in the Android app through Google Play, on the website with a Bazibo code. No subscription.',
    freeText2: '€1 for everything: pay once and everything in every game opens. No separate packs, no subscription, no ads and no account. Bazibo collects nothing about your child. Every game has a free part. You can buy it in the Android app through Google Play, or on the website with a Bazibo code.',
    // the whole Boekenplank free (flag 'boekenplank-gratis', Mark 22 Dec 2026): a game page of the Boekenplank
    freeBooks: 'Everything on the Bookshelf is free, even without the full version: no account, no ads and nothing to buy. The other games each have a free part; paying €1 once opens everything in every game.',
    oneEuro: '<strong>€1 for everything.</strong> Pay once and everything in every game opens. No separate packs, no subscription. Bazibo collects nothing about your child.',
    howOpen: (n, gr, books, webOnly) => `Open Bazibo and tap ${!books ? n : books.length === 1 ? `the book ${books[0]}` : `one of the books (${listOf(books, 'en')})`} in the ${gr} row. ${webOnly ? 'On the website only, not in the apps yet.' : 'It works in the browser, offline too after the first visit, and as an app for Android, iPhone and iPad.'}`,
    areaNote: 'Our own reading by topic, after the learning areas of the Dutch core objectives (kerndoelen); not reviewed by SLO.',
    footerLine: 'Bazibo: games from age 3, for kids of all ages. No ads, no tracking, no account. Open source.',
  },
};

const EXISTING = {
  privacy: { nl: 'nl/privacy/', en: 'en/privacy/' },
  terms: { nl: 'nl/voorwaarden/', en: 'en/terms/' },
  help: { nl: 'nl/vragen/', en: 'en/help/' },
  roadmap: { nl: 'nl/plannen/', en: 'en/roadmap/' },
};

function nav(dir, lang, twin) {
  const u = UI[lang];
  const a = (to, text, extra = '') => `<a href="${rel(dir, to)}"${extra}>${text}</a>`;
  return `<nav aria-label="${u.menu}"><a href="${rel(dir, '')}?lang=${lang}">${u.back}</a>${a(DIRS.games[lang], u.games)}${a(DIRS.teachers[lang], u.teachers)}${a(twin, u.otherLang, ` lang="${OTHER[lang]}"`)}</nav>`;
}

function footer(dir, lang) {
  const u = UI[lang];
  const a = (to, text) => `<a href="${rel(dir, to)}">${text}</a>`;
  return `<footer>
  <p>${u.footerLine}</p>
  <p class="links">${a(DIRS.games[lang], u.games)} · ${a(DIRS.teachers[lang], u.teachers)} · ${a(DIRS.privacy[lang], u.privacySchools)} · ${a(EXISTING.privacy[lang], u.privacy)} · ${a(EXISTING.terms[lang], u.terms)} · ${a(EXISTING.help[lang], u.help)} · ${a(EXISTING.roadmap[lang], u.roadmap)}</p>
  ${langPicker(dir, lang)}
</footer>`;
}

const OG_LOCALE = { nl: 'nl_NL', en: 'en_GB', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', cs: 'cs_CZ', sv: 'sv_SE', tr: 'tr_TR', uk: 'uk_UA' };

/** A page's head and frame. `alts`: { hreflang: dir } of its language versions, x-default the English one (a Dutch and
 *  English twin when not given); `navHtml`: its own navigation (the language pages). */
/** The store links for a language page (setLang first): hidden until js/store-links.js shows them on the website. */
const storeBlock = () => `  <p class="store-links" data-store-links hidden><a class="store-btn" href="${PLAY_URL}" target="_blank" rel="noopener">${esc(t('home.storePlay'))}</a> <a class="store-btn" href="${APP_STORE_URL}" target="_blank" rel="noopener">${esc(t('home.storeApple'))}</a></p>`;

function page({ dir, lang, twin, title, description, body, og = true, ld = null, print = false, alts = null, navHtml = null, footerHtml = null, storeLinks = false }) {
  const url = `${SITE}${dir}`;
  const alt = alts ?? { nl: lang === 'nl' ? dir : twin, en: lang === 'en' ? dir : twin };
  const head = [
    '<!doctype html>',
    `<html lang="${lang}">`,
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <meta http-equiv="Content-Security-Policy" content="${CSP}">`,
    '  <meta name="referrer" content="no-referrer">',
    `  <meta name="description" content="${esc(description)}">`,
    `  <title>${esc(title)}</title>`,
    `  <link rel="canonical" href="${url}">`,
    ...Object.entries(alt).map(([l, d]) => `  <link rel="alternate" hreflang="${l}" href="${SITE}${d}">`),
    `  <link rel="alternate" hreflang="x-default" href="${SITE}${alt.en}">`,
  ];
  if (og) {
    head.push(
      '  <meta property="og:type" content="website">',
      `  <meta property="og:site_name" content="${BRAND.name}">`,
      `  <meta property="og:title" content="${esc(title)}">`,
      `  <meta property="og:description" content="${esc(description)}">`,
      `  <meta property="og:url" content="${url}">`,
      `  <meta property="og:image" content="${SITE}img/share.png">`,
      '  <meta property="og:image:width" content="1200">',
      '  <meta property="og:image:height" content="630">',
      `  <meta property="og:locale" content="${OG_LOCALE[lang]}">`,
      ...Object.keys(alt).filter((l) => l !== lang).map((l) => `  <meta property="og:locale:alternate" content="${OG_LOCALE[l]}">`),
      '  <meta name="twitter:card" content="summary_large_image">',
    );
  }
  if (ld) head.push('  <!-- schema.org data for search engines: a data block, never run -->', `  <script type="application/ld+json">\n${JSON.stringify(ld, null, 2)}\n  </script>`);
  head.push(`  <link rel="stylesheet" href="${rel(dir, 'css/legal.css')}">`, `  <link rel="stylesheet" href="${rel(dir, 'css/site.css')}">`, ...marksLink(dir), '</head>');
  return `${head.join('\n')}
<body${print ? ' class="print-page"' : ''}>
<main>
  ${navHtml ?? nav(dir, lang, twin)}
${body}
${footerHtml ?? footer(dir, lang)}
</main>
${storeLinks ? `<script type="module" src="${rel(dir, 'js/store-links.js')}"></script>\n` : ''}</body>
</html>
`;
}

// ---------- the pages ----------

const gameDir = (g, lang) => `${DIRS.games[lang]}${g.slug[lang]}/`;

function gameTitle(g, lang) {
  const kind = g.group === 'learning' || g.group === 'books' ? (lang === 'nl' ? 'leerspel' : 'learning game') : lang === 'nl' ? 'kinderspel' : "kids' game";
  const a = agesOf(g, lang);
  const ages = a ? (lang === 'nl' ? ` voor ${a[0]}–${a[1]} jaar` : ` for ages ${a[0]}–${a[1]}`) : lang === 'nl' ? ' zonder reclame' : ' with no ads';
  const long = `${g.title[lang]}: ${kind}${ages} – ${BRAND.name}`;
  return long.length <= 65 ? long : `${g.title[lang]}: ${kind} – ${BRAND.name}`;
}

function gameDescription(g, lang) {
  const tail = lang === 'nl' ? ' Gratis te spelen, zonder reclame of tracking.' : ' Free to play, with no ads or tracking.';
  let d = `${g.learn[lang]}${tail}`;
  if (d.length < 70) d = `${g.title[lang]}: ${d}`;
  return d.length <= 160 ? d : `${g.learn[lang].slice(0, 157 - tail.length).replace(/\s+\S*$/, '')}…${tail}`;
}

function gameLd(g, lang, dir, img) {
  const ages = agesOf(g, lang);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: g.title[lang],
    url: `${SITE}${dir}`,
    description: strip(g.does[lang]),
    teaches: g.learn[lang],
    ...(existsSync(join(WEB, img)) ? { image: `${SITE}${img}` } : {}),
    inLanguage: g.langs,
    genre: groupTitle(g.group, lang),
    gamePlatform: g.webOnly ? ['Web browser'] : ['Web browser', 'Android', 'iOS'],
    applicationCategory: 'GameApplication',
    isAccessibleForFree: true,
    offers: [
      { '@type': 'Offer', price: '0', priceCurrency: 'EUR', description: lang === 'nl' ? 'Gratis deel van het spel' : 'Free part of the game' },
      { '@type': 'Offer', price: '1.00', priceCurrency: 'EUR', description: lang === 'nl' ? 'Volledige versie: alles in alle spellen, eenmalig' : 'Full version: everything in every game, once' },
    ],
    // a game without age levels of its own is for all of Bazibo: from age 3, no upper age (Mark, 18 Dec 2026)
    audience: ages ? { '@type': 'PeopleAudience', suggestedMinAge: ages[0], suggestedMaxAge: ages[1] } : { '@type': 'PeopleAudience', suggestedMinAge: 3 },
    contentRating: 'PEGI 3',
    isPartOf: { '@type': 'MobileApplication', name: BRAND.name, url: SITE },
    publisher: { '@type': 'Organization', name: 'Westerweel Work', url: 'https://westerweel.work/' },
  };
  if (ages) ld.typicalAgeRange = `${ages[0]}-${ages[1]}`;
  return ld;
}

function gamePage(g, lang, games) {
  const u = UI[lang];
  const dir = gameDir(g, lang);
  const img = `img/site/${g.id}-${lang}.webp`;
  const file = join(WEB, img);
  const hasShot = existsSync(file); // a game that just went live may wait for its shot (tools/site_shots.py)
  const [w, h] = hasShot ? webpSize(file) : [0, 0];
  const gr = groupTitle(g.group, lang);
  const area = g.learn.area ? `\n  <h2>${u.area}</h2>\n  <p>${AREAS[g.learn.area][lang]}. <span class="note">${u.areaNote}</span></p>` : '';
  // where Dutch schools teach it, sourced in learn.mjs (`school`, `schoolText`)
  const school = g.learn.schoolText ? `\n  <p>${esc(g.learn.schoolText[lang])}</p>` : '';
  const others = games.filter((o) => o.group === g.group && o.id !== g.id);
  const body = `  <h1>${esc(g.title[lang])}</h1>
  <p class="meta">${esc(gr)} · ${ageLine(g, lang)}</p>
  <div class="game">
${hasShot ? `    <figure class="shot"><img src="${rel(dir, img)}" width="${w}" height="${h}" alt="${esc(u.shot(g.title[lang]))}"></figure>\n` : ''}    <div class="game-text">
  <h2>${u.learns}</h2>
  <p>${esc(g.learn[lang])}</p>
  <h2>${u.does}</h2>
  <p>${g.does[lang]}</p>
  <h2>${u.free}</h2>
  <p>${g.group === 'books' && textOn('boekenplank-gratis') ? u.freeBooks : textOn('site-een-euro') ? u.freeText2 : u.freeText}</p>${area}${school}
  <p class="play"><a class="store-btn" href="${rel(dir, '')}?lang=${lang}">${u.play}</a></p>
  <p class="note">${esc(u.howOpen(g.title[lang], gr, g.books?.map((b) => b.title[lang]), g.webOnly))}</p>
    </div>
  </div>${others.length ? `
  <h2>${u.more} ${esc(gr)}</h2>
  <ul class="game-list">
${others.map((o) => `    <li><a href="${rel(dir, gameDir(o, lang))}">${esc(o.title[lang])}</a> <span class="meta">${ageLine(o, lang)}</span></li>`).join('\n')}
  </ul>` : ''}`;
  return page({ dir, lang, twin: gameDir(g, OTHER[lang]), title: gameTitle(g, lang), description: gameDescription(g, lang), body, ld: gameLd(g, lang, dir, img) });
}

// the sections with a game a player can see, as words: "Leren, puzzels, bordspellen, creatief en actie"
// ('secties-v2': Dit ben ik reads as "over jezelf" inside a sentence)
const LIST_WORDS = { nl: { board: 'bordspellen', books: 'verhalen', ik: 'over jezelf', and: 'en' }, en: { board: 'board games', books: 'stories', ik: 'all about me', and: 'and' } };
// `max`: at most that many names, then "en meer" / "and more" (the eleven sections of 'secties-v2' do not fit a
// search result's description)
function groupList(lang, games = siteGames(), max = Infinity) {
  let names = siteSections().filter((g) => games.some((x) => x.group === g.id))
    .map((g) => (LIST_WORDS[lang][g.id] || groupTitle(g.id, lang)).toLowerCase());
  if (names.length > max) names = [...names.slice(0, max), lang === 'nl' ? 'meer' : 'more'];
  const s = names.length > 1 ? `${names.slice(0, -1).join(', ')} ${LIST_WORDS[lang].and} ${names.at(-1)}` : names.join('');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function indexPage(lang, games) {
  const u = UI[lang];
  const dir = DIRS.games[lang];
  const nl = lang === 'nl';
  const groups = siteSections().map((gr) => {
    const list = games.filter((g) => g.group === gr.id);
    if (!list.length) return '';
    return `  <h2>${esc(groupTitle(gr.id, lang))}</h2>
  <ul class="game-list">
${list.map((g) => `    <li><a href="${rel(dir, gameDir(g, lang))}">${esc(g.title[lang])}</a> <span class="meta">${ageLine(g, lang)}</span><br>${esc(g.learn[lang])}</li>`).join('\n')}
  </ul>`;
  }).filter(Boolean).join('\n');
  const body = `  <h1>${nl ? 'Alle spellen in Bazibo' : 'All games in Bazibo'}</h1>
  <p class="meta">${nl ? `${games.length} spellen vanaf 3 jaar, voor kinderen van alle leeftijden · bijgewerkt ${UPDATED.nl}` : `${games.length} games from age 3, for kids of all ages · updated ${UPDATED.en}`}</p>
  <p>${nl
    ? `${groupList('nl')}, in één app. Zonder reclame, zonder account en zonder tracking, en het werkt zonder internet. Elk spel heeft een gratis deel; één keer €1 opent alles.${textOn('boekenplank-gratis') ? ' Alles op de Boekenplank is gratis.' : ''}`
    : `${groupList('en')}, in one app. No ads, no account and no tracking, and it works offline. Every game has a free part; paying €1 once opens everything.${textOn('boekenplank-gratis') ? ' Everything on the Bookshelf is free.' : ''}`}</p>
${textOn('site-een-euro') ? `  <p class="lead">${u.oneEuro}</p>\n` : ''}  <p class="play"><a class="store-btn" href="${rel(dir, '')}?lang=${lang}">${u.play}</a></p>
${groups}`;
  const title = nl ? `Alle spellen: kinderspelletjes vanaf 3 jaar – ${BRAND.name}` : `All games: kids' games from age 3 – ${BRAND.name}`;
  // every group while that fits a search result (160 characters), else the first five and "en meer" ('secties-v2')
  const describe = (max) => nl
    ? `Alle ${games.length} spellen van Bazibo per groep, met leeftijd en schoolgroep: ${groupList('nl', undefined, max).toLowerCase()}. Zonder reclame of tracking.`
    : `All ${games.length} Bazibo games by group, with ages: ${groupList('en', undefined, max).toLowerCase()}. No ads or tracking, works offline.`;
  const description = describe(Infinity).length <= 160 ? describe(Infinity) : describe(5);
  return page({ dir, lang, twin: DIRS.games[OTHER[lang]], title, description, body });
}

// the bands of the teachers' page: which games fit a groep, by the ages of the game, or by the
// groepen in which schools teach it where learn.mjs has a sourced `school` range (Klok kijken)
const BANDS = [
  { ages: [4, 5], groep: [1, 2], nl: 'Groep 1–2 (4–5 jaar)', en: 'Groep 1–2 (ages 4–5)' },
  { ages: [6, 7], groep: [3, 4], nl: 'Groep 3–4 (6–7 jaar)', en: 'Groep 3–4 (ages 6–7)' },
  { ages: [8, 10], groep: [5, 7], nl: 'Groep 5–7 (8–10 jaar)', en: 'Groep 5–7 (ages 8–10)' },
];
export const inBand = (g, band, lang = 'nl') => {
  const s = g.learn?.school;
  if (s) return s[0] <= band.groep[1] && s[1] >= band.groep[0];
  const a = agesOf(g, lang);
  return !!a && a[0] <= band.ages[1] && a[1] >= band.ages[0];
};

// Naast je rekenmethode (#418, flag 'site-naast-methode'; the default "naast methode ja", mail 1a27545f3edad678, 14 Dec
// 2026): a school that already has its maths method's software asked why Bazibo too. No method or publisher named (the
// website names no competitor, AGENTS.md), nothing about being better; only what the repo says Bazibo does.
const METHOD = {
  nl: `
  <h2 id="naast-je-methode">Naast je rekenmethode</h2>
  <p>Bazibo vervangt geen methode. Het toetst niets en houdt per leerling niets bij, dus het past naast de rekenmethode die je school al gebruikt: als extra oefening in de vrije keuzetijd, in een hoek of samen op het digibord. Er is ook meer dan rekenen, zoals klok kijken, geld, letters en de kaart van Nederland.</p>
`,
  en: `
  <h2 id="next-to-your-method">Next to your maths method</h2>
  <p>Bazibo does not replace a method. It tests nothing and keeps nothing per pupil, so it fits next to the maths method your school already uses: as extra practice in free choice time, in a corner or together on the whiteboard. There is more than maths too, such as telling time, money, letters and the map of the Netherlands.</p>
`,
};

function teachersPage(lang, games) {
  const nl = lang === 'nl';
  const dir = DIRS.teachers[lang];
  const link = (g) => `<a href="${rel(dir, gameDir(g, lang))}">${esc(g.title[lang])}</a>`;
  const byGroup = (list) => siteSections().map((gr) => {
    const l = list.filter((g) => g.group === gr.id);
    return l.length ? `<li><strong>${esc(groupTitle(gr.id, lang))}</strong>: ${l.map(link).join(', ')}</li>` : '';
  }).filter(Boolean).join('\n    ');
  const bands = BANDS.map((b) => `  <h3>${b[lang]}</h3>\n  <ul>\n    ${byGroup(games.filter((g) => inBand(g, b, lang)))}\n  </ul>`).join('\n');
  const noBand = games.filter((g) => !g.ages);
  // a game with a sourced `school` range (learn.mjs) is listed by the groepen that teach it; its own page says when
  const taught = games.filter((g) => g.learn.school);
  const schoolNote = taught.length
    ? nl
      ? ` ${listOf(taught.map((g) => g.title.nl), 'nl')} ${taught.length > 1 ? 'staan' : 'staat'} bij de groepen waarin de meeste scholen ${taught.length > 1 ? 'ze' : 'het'} aanleren (naar de tussendoelen van SLO; de spelpagina zegt wat in welke groep).`
      : ` ${listOf(taught.map((g) => g.title.en), 'en')} ${taught.length > 1 ? 'are' : 'is'} listed by the groepen in which most Dutch schools teach ${taught.length > 1 ? 'them' : 'it'} (after SLO's interim goals; the game's page says what comes in which groep).`
    : '';
  const areas = Object.entries(AREAS).map(([k, a]) => {
    const l = games.filter((g) => g.learn.area === k);
    return l.length ? `    <li><strong>${a[lang]}</strong>: ${l.map((g) => `${link(g)} (${esc(g.learn[lang].replace(/[.:].*$/, '').replace(/^./, (c) => c.toLowerCase()))})`).join(', ')}</li>` : '';
  }).filter(Boolean).join('\n');
  const privacyLink = `<a href="${rel(dir, DIRS.privacy[lang])}">${nl ? 'Privacy voor scholen op één A4' : 'Privacy for schools on one page'}</a>`;
  const body = nl
    ? `  <h1>Bazibo in de klas</h1>
  <p class="meta">Voor leerkrachten en ICT-coördinatoren · bijgewerkt ${UPDATED.nl}</p>
  <p>Bazibo is een verzameling van ${games.length} spelletjes voor kinderen vanaf 3 jaar: leren (klok kijken, letters, rekenen met geld en de getallenlijn, topografie, gevoelens), puzzels, bordspellen, creatief en bewegen. Het draait in de browser, ook op een digibord, en als app voor Android, iPhone en iPad.</p>

  <h2 id="waarom">Waarom het past op school</h2>
  <ul>
    <li><strong>Geen account.</strong> Leerlingen loggen nergens in en vullen geen naam in.</li>
    <li><strong>Geen reclame, geen tracking.</strong> Geen analytics, geen trackers, geen cookies en geen software van derden die meekijkt.</li>
    <li><strong>Geen gegevens van leerlingen.</strong> De spellen sturen niets over internet. Sterren, instellingen en tekeningen blijven in de browser van dat apparaat; op een gedeeld digibord zijn ze van de hele klas.</li>
    <li><strong>Werkt zonder internet.</strong> Na het eerste bezoek werkt de website ook als de wifi wegvalt; de app werkt altijd offline.</li>
    <li><strong>Rustig.</strong> Geen timers en nooit "fout". De enige race (in Kleurenkermis) moet je zelf kiezen.</li>
    <li><strong>Toegankelijk.</strong> Echte knoppen met namen voor een schermlezer, minder beweging als het apparaat daarom vraagt, en een vorm of teken naast de kleur waar kleur ertoe doet.</li>
    <li${testAttr(testUsed(wordsWait))}>${langsLine('nl')}</li>
    <li><strong>Open source.</strong> De code is openbaar (MIT), dus iedereen kan nakijken wat de app doet.</li>
  </ul>
  <p>${privacyLink}: wat Bazibo wel en niet doet met gegevens, om te printen voor de school of de privacyfunctionaris.</p>
${textOn('site-naast-methode') ? METHOD.nl : ''}
  <h2 id="digibord">Een spel openen op het digibord</h2>
  <ol>
    <li>Open <strong>bazibo.nl</strong> in de browser van het digibord.</li>
    <li>Het startscherm heeft een rij per soort: ${siteSections().filter((g) => siteGames().some((x) => x.group === g.id)).map((g) => esc(groupTitle(g.id, 'nl'))).join(', ')}. Tik op de tegel van het spel. Elke spelpagina hieronder zegt in welke rij het staat.</li>
    <li>Het geluid zet je uit bij Instellingen › Geluid; daar kies je ook de taal.</li>
    <li>Volledig scherm: F11 in de browser (Windows).</li>
  </ol>
  <p class="note">Een link die meteen één spel opent, is er nog niet: je kiest het spel op het startscherm. Na het eerste bezoek laadt Bazibo ook zonder internet.</p>

  <h2 id="groepen">Spellen per groep</h2>
  <p class="note">De groep is een richtlijn, afgeleid van de leeftijd: een kind van 4 begint in groep 1, een kind van 6 in groep 3. Veel spellen hebben niveaus voor 3–5, 6–7 en 8–10 jaar; een spel staat bij elke groep waar het een niveau voor heeft.${schoolNote}</p>
${bands}
  <h3>Voor elke groep (geen eigen leeftijdsniveaus)</h3>
  <ul>
    ${byGroup(noBand)}
  </ul>

  <h2 id="kerndoelen">Leergebieden</h2>
  <p>Welke spellen bij een leergebied van de kerndoelen passen, op onderwerp. <span class="note">Dit is onze eigen indeling, niet door SLO beoordeeld. We noemen geen kerndoelnummers.</span></p>
  <ul>
${areas}
  </ul>

  <h2 id="kosten">Wat kost het?</h2>
  <p>Elk spel heeft een gratis deel, dat je in de klas kunt gebruiken zonder iets te kopen of in te vullen. De volledige versie (eenmalig €1) is bedoeld voor ouders en staat achter een vraag voor volwassenen. Vragen over Bazibo op school: mail hallo@bazibo.nl.</p>`
    : `  <h1>Bazibo in the classroom</h1>
  <p class="meta">For teachers and school IT staff · updated ${UPDATED.en}</p>
  <p>Bazibo is a collection of ${games.length} games for children from age 3: learning (telling time, letters, money and the number line, geography, feelings), puzzles, board games, creative play and movement. It runs in the browser, on an interactive whiteboard too, and as an app for Android, iPhone and iPad.</p>

  <h2 id="why">Why it suits a school</h2>
  <ul>
    <li><strong>No account.</strong> Pupils sign in nowhere and enter no name.</li>
    <li><strong>No ads, no tracking.</strong> No analytics, no trackers, no cookies and no third-party software watching along.</li>
    <li><strong>No pupil data.</strong> The games send nothing over the internet. Stars, settings and drawings stay in the browser of that device; on a shared whiteboard they belong to the whole class.</li>
    <li><strong>Works offline.</strong> After the first visit the website works when the wifi drops; the app always works offline.</li>
    <li><strong>Calm.</strong> No timers and never "wrong". The one race (in Colour Fair) has to be chosen.</li>
    <li><strong>Accessible.</strong> Real buttons with names for a screen reader, less motion when the device asks for it, and a shape or sign beside the colour where colour matters.</li>
    <li${testAttr(testUsed(wordsWait))}>${langsLine('en')}</li>
    <li><strong>Open source.</strong> The code is public (MIT), so anyone can check what the app does.</li>
  </ul>
  <p>${privacyLink}: what Bazibo does and does not do with data, to print for the school or its data protection officer.</p>
${textOn('site-naast-methode') ? METHOD.en : ''}
  <h2 id="whiteboard">Opening a game on the whiteboard</h2>
  <ol>
    <li>Open <strong>bazibo.nl</strong> in the whiteboard's browser.</li>
    <li>The home screen has a row per kind: ${siteSections().filter((g) => siteGames().some((x) => x.group === g.id)).map((g) => esc(groupTitle(g.id, 'en'))).join(', ')}. Tap the game's tile. Each game page below says which row it is in.</li>
    <li>Turn the sound off in Settings › Sound; the language is chosen there too.</li>
    <li>Full screen: F11 in the browser (Windows).</li>
  </ol>
  <p class="note">There is no link yet that opens one game straight away: choose the game on the home screen. After the first visit Bazibo loads without internet too.</p>

  <h2 id="groups">Games by school year</h2>
  <p class="note">Dutch schools count in groepen: a child of 4 starts in groep 1, a child of 6 in groep 3. This is a guide derived from the ages. Many games have levels for ages 3–5, 6–7 and 8–10; a game is listed under every groep it has a level for.${schoolNote}</p>
${bands}
  <h3>For every groep (no age levels of their own)</h3>
  <ul>
    ${byGroup(noBand)}
  </ul>

  <h2 id="areas">Learning areas</h2>
  <p>Which games fit a learning area of the Dutch core objectives (kerndoelen), by topic. <span class="note">This is our own reading, not reviewed by SLO. We give no objective numbers.</span></p>
  <ul>
${areas}
  </ul>

  <h2 id="cost">What does it cost?</h2>
  <p>Every game has a free part, which you can use in class without buying or entering anything. The full version (€1, once) is meant for parents and sits behind a question for adults. Questions about Bazibo at school: email hallo@bazibo.nl.</p>`;
  const title = nl ? `Voor leerkrachten: Bazibo in de klas – ${BRAND.name}` : `For teachers: Bazibo in the classroom – ${BRAND.name}`;
  const description = nl
    ? 'Bazibo op school: geen account, geen tracking, werkt offline op het digibord. Spellen per groep, leergebieden en een privacy-samenvatting op één A4.'
    : 'Bazibo at school: no account, no tracking, works offline on the whiteboard. Games by school year, learning areas and a one-page privacy summary.';
  return page({ dir, lang, twin: DIRS.teachers[OTHER[lang]], title, description, body });
}

function privacyPage(lang) {
  const nl = lang === 'nl';
  const dir = DIRS.privacy[lang];
  const pp = rel(dir, EXISTING.privacy[lang]);
  const body = nl
    ? `  <h1>Bazibo en de AVG: samenvatting voor scholen</h1>
  <p class="meta">Eén A4 om te printen (Ctrl+P) · bijgewerkt ${UPDATED.nl} · de volledige tekst staat in de <a href="${pp}">privacyverklaring</a></p>
  <p class="lead"><strong>Bazibo verzamelt geen gegevens van leerlingen.</strong> Wat een kind speelt, blijft op het apparaat.</p>
  <h2>Wie</h2>
  <p>Bazibo wordt gemaakt door Westerweel Work (Mark Westerweel). Contact: hallo@bazibo.nl.</p>
  <h2>Wat Bazibo niet doet</h2>
  <ul>
    <li>Geen account, geen inlog, geen naam of e-mailadres van leerlingen nodig.</li>
    <li>Geen reclame, geen analytics, geen trackers, geen cookies, geen software van derden die meekijkt.</li>
    <li>De spellen sturen niets over internet: geen gegevens naar ons en niet naar anderen. Een strenge Content Security Policy laat de pagina alleen met de eigen website praten, plus het ene adres voor een code (zie hieronder).</li>
  </ul>
  <h2>Wat op het apparaat blijft</h2>
  <p>Sterren per level, spelinstellingen, kleurplaten en tekeningen, de taal en of het geluid aan staat. Dat staat in de browser (of de app) van dat apparaat en komt nooit bij ons. In de Android- en iPhone-app gaat het mee in de gewone back-up van de telefoon (Google of iCloud, onder het eigen account; wij kunnen er niet bij). Wissen: de websitegegevens van bazibo.nl in de browser wissen, of de app verwijderen.</p>
  <h2>Camera en microfoon</h2>
  <p>Papegaai gebruikt de microfoon alleen terwijl een kind opneemt (hooguit 10 seconden), na een vraag voor volwassenen; het geluid blijft in het werkgeheugen en wordt nooit bewaard of verstuurd. Voortgang overzetten gebruikt de camera alleen om een QR-code te lezen, achter dezelfde vraag; er worden geen beelden bewaard of verstuurd.${textOn('lachspiegel') ? ' Lachspiegel (alleen op de website) gebruikt de camera aan de voorkant, alleen beeld, na een uitleg en dezelfde vraag; het beeld gaat alleen naar het scherm, er wordt niets bewaard of verstuurd en geen gezicht herkend.' : ''}</p>
  <h2>De website</h2>
  <p>bazibo.nl staat bij Yourhosting (Nederland), met een kopie bij Cloudflare Pages. Zoals elke webserver houden die in logbestanden technische gegevens bij: het IP-adres, het tijdstip en de opgevraagde pagina. Die zijn er voor beveiliging en storingen, worden kort bewaard en worden niet gebruikt om bezoekers te volgen.</p>
  <h2>Eén uitzondering: een code voor de volledige versie</h2>
  <p>Alleen als een volwassene een code voor de volledige versie invult, kan Bazibo die code en een willekeurig apparaatnummer één keer naar onze server sturen, om te tellen op hoeveel apparaten de code werkt (hooguit 10). Bij die code bewaren we geen naam, geen e-mailadres en geen IP-adres; ons verkeer loopt via Cloudflare, dat zoals bij elke website het IP-adres ziet. Niets over een kind.</p>
  <h2>Kopen (voor ouders)</h2>
  <p>Kopen staat achter een vraag voor volwassenen. In de app loopt het via Google Play of de App Store; wij zien geen naam of betaalgegevens. Wie op de website een code koopt, betaalt via Stripe met een e-mailadres; dat adres gebruiken we alleen om de code te sturen en voor vragen over de betaling (zie de privacyverklaring).</p>
  <h2>Zelf nakijken</h2>
  <p>De broncode is openbaar: github.com/MWest2020/bazibo (MIT). Vragen van de school of de privacyfunctionaris: hallo@bazibo.nl.</p>`
    : `  <h1>Bazibo and the GDPR: a summary for schools</h1>
  <p class="meta">One page to print (Ctrl+P) · updated ${UPDATED.en} · the full text is in the <a href="${pp}">privacy policy</a></p>
  <p class="lead"><strong>Bazibo collects no data about pupils.</strong> What a child plays stays on the device.</p>
  <h2>Who</h2>
  <p>Bazibo is made by Westerweel Work (Mark Westerweel). Contact: hallo@bazibo.nl.</p>
  <h2>What Bazibo does not do</h2>
  <ul>
    <li>No account, no sign-in, no pupil's name or email address needed.</li>
    <li>No ads, no analytics, no trackers, no cookies, no third-party software watching along.</li>
    <li>The games send nothing over the internet: no data to us and none to anyone else. A strict Content Security Policy lets the page talk only to its own website, plus the one address for a code (see below).</li>
  </ul>
  <h2>What stays on the device</h2>
  <p>Stars per level, game settings, coloured pictures and drawings, the language and whether the sound is on. That is kept in the browser (or the app) on that device and never reaches us. In the Android and iPhone app it goes along in the phone's ordinary backup (Google or iCloud, under the device owner's account; we cannot reach it). To erase it: clear bazibo.nl's site data in the browser, or remove the app.</p>
  <h2>Camera and microphone</h2>
  <p>Parrot uses the microphone only while a child records (at most 10 seconds), after a question for adults; the sound stays in memory and is never stored or sent. Transfer progress uses the camera only to read a QR code, behind the same question; no images are stored or sent.${textOn('lachspiegel') ? ' Funny Mirror (on the website only) uses the front camera, picture only, after a short note and the same question; the picture goes only to the screen, nothing is stored or sent and no face is recognised.' : ''}</p>
  <h2>The website</h2>
  <p>bazibo.nl is hosted by Yourhosting (the Netherlands), with a copy on Cloudflare Pages. Like any web server, these keep technical data in log files: the IP address, the time and the page requested. Those exist for security and troubleshooting, are kept only briefly and are not used to track visitors.</p>
  <h2>One exception: a code for the full version</h2>
  <p>Only when an adult enters a code for the full version may Bazibo send that code and a random device number to our server once, to count on how many devices the code works (at most 10). We keep no name, no email address and no IP address with the code; our traffic goes through Cloudflare, which sees the IP address as with any website. Nothing about a child.</p>
  <h2>Buying (for parents)</h2>
  <p>Buying sits behind a question for adults. In the app it goes through Google Play or the App Store; we see no name or payment details. Whoever buys a code on the website pays through Stripe with an email address; we use that address only to send the code and for questions about the payment (see the privacy policy).</p>
  <h2>Check it yourself</h2>
  <p>The source code is public: github.com/MWest2020/bazibo (MIT). Questions from the school or its data protection officer: hallo@bazibo.nl.</p>`;
  const title = nl ? `Privacy voor scholen (AVG) op één A4 – ${BRAND.name}` : `Privacy for schools (GDPR) on one page – ${BRAND.name}`;
  const description = nl
    ? 'Bazibo en de AVG voor scholen: geen account, geen tracking, geen gegevens van leerlingen naar ons. Wat op het apparaat blijft en wat de webserver ziet.'
    : 'Bazibo and the GDPR for schools: no account, no tracking, no pupil data sent to us. What stays on the device and what the web server sees.';
  return page({ dir, lang, twin: DIRS.privacy[OTHER[lang]], title, description, body, og: false, print: true });
}

// ---------- the language pages ----------

// Mark, mail of 17 Dec 2026: bazibo.nl/fr/ and /es/ answered with the Dutch home screen (the host hands index.html to an
// address it does not know). A real page per language of the app instead: what Bazibo is, in that language, with its own
// title and description (the home's meta.title and meta.description through t()), hreflang for every language, a link
// that opens the game in that language (?lang=) and a language picker. Only the languages a player can choose now
// (siteLangs: German, French and Spanish by their taal-* flags). Website only, no script, like the other pages here.
export const LANG_DIRS = Object.freeze({ nl: 'nl/', en: 'en/', de: 'de/', fr: 'fr/', es: 'es/', cs: 'cs/', sv: 'sv/', tr: 'tr/', uk: 'uk/' });
/** Each language by its own name, for the picker. */
export const LANG_SELF = Object.freeze({ nl: 'Nederlands', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', cs: 'Čeština', sv: 'Svenska', tr: 'Türkçe', uk: 'Українська' });
/** The languages the apps in the stores speak now (store/1.19.2: Dutch, English and German; French and Spanish came to
 *  the app after it). A language page names the Android app only in these, so nobody is pointed to an app that does not
 *  speak their language yet; add French and Spanish once a store version with them is out. These pages also get the
 *  store links (Google Play, App Store; Mark, 17 Dec 2026: "bazibo.nl needs the link to the apple appstore"): like
 *  everywhere, only inside a data-store-links block that ships hidden and that js/store-links.js shows on the website
 *  (tests/store-links.test.js), the one script these pages run. */
export const STORE_LANGS = Object.freeze(['nl', 'en', 'de']);
const NBSP = '\u00a0';

const LP = {
  nl: {
    back: '← Speel Bazibo',
    picker: 'Taal',
    menu: 'Menu',
    count: (n) => `${n} spellen, vanaf 3 jaar`,
    play: 'Speel nu',
    how: 'Zo werkt Bazibo',
    ads: '<strong>Geen reclame, geen trackers, geen account.</strong> Bazibo verzamelt niets over je kind.',
    calm: (race) => `<strong>Rustig.</strong> Geen timers en nooit “fout”.${race ? ` De enige race (in ${race}) kies je zelf.` : ''}`,
    offline: (app) => `<strong>Werkt zonder internet.</strong> In de browser na het eerste bezoek${app ? ', en altijd in de app voor Android, iPhone en iPad' : ''}.`,
    price: '<strong>€1 voor alles.</strong> Elk spel heeft een gratis deel. Eén keer betalen en alles in alle spellen gaat open. Geen abonnement.',
    open: '<strong>Open source.</strong> De code is openbaar (MIT): iedereen kan nakijken wat de app doet.',
    games: 'De spellen',
    wait: null,
    more: 'Meer over Bazibo',
    links: { games: 'Alle spellen, met wat je kind oefent', teachers: 'Voor leerkrachten', privacy: 'Privacy', help: 'Vragen en klachten' },
    footer: 'Bazibo: spelletjes vanaf 3 jaar, voor kinderen van alle leeftijden. Geen reclame, geen tracking, geen account. Open source.',
  },
  en: {
    back: '← Play Bazibo',
    picker: 'Language',
    menu: 'Menu',
    count: (n) => `${n} games, from age 3`,
    play: 'Play now',
    how: 'How Bazibo works',
    ads: '<strong>No ads, no trackers, no account.</strong> Bazibo collects nothing about your child.',
    calm: (race) => `<strong>Calm.</strong> No timers and never “wrong”.${race ? ` The one race (in ${race}) is one you choose.` : ''}`,
    offline: (app) => `<strong>Works offline.</strong> In the browser after the first visit${app ? ', and always in the app for Android, iPhone and iPad' : ''}.`,
    price: '<strong>€1 for everything.</strong> Every game has a free part. Pay once and everything in every game opens. No subscription.',
    open: '<strong>Open source.</strong> The code is public (MIT): anyone can check what the app does.',
    games: 'The games',
    wait: null,
    more: 'More about Bazibo',
    links: { games: 'All games, with what your child practises', teachers: 'For teachers', privacy: 'Privacy', help: 'Questions and complaints' },
    footer: 'Bazibo: games from age 3, for kids of all ages. No ads, no tracking, no account. Open source.',
  },
  de: {
    back: '← Bazibo spielen',
    picker: 'Sprache',
    menu: 'Menü',
    count: (n) => `${n} Spiele, ab 3 Jahren`,
    play: 'Jetzt spielen',
    how: 'So ist Bazibo',
    ads: '<strong>Keine Werbung, keine Tracker, kein Konto.</strong> Bazibo sammelt nichts über dein Kind.',
    calm: (race) => `<strong>Ruhig.</strong> Keine Timer und nie „falsch“.${race ? ` Das einzige Wettrennen (in ${race}) wählst du selbst.` : ''}`,
    offline: (app) => `<strong>Funktioniert offline.</strong> Im Browser nach dem ersten Besuch${app ? ' und in der App für Android, iPhone und iPad immer' : ''}.`,
    price: '<strong>1 € für alles.</strong> Jedes Spiel hat einen kostenlosen Teil. Einmal bezahlen, und alles in allen Spielen ist freigeschaltet. Kein Abo.',
    open: '<strong>Open Source.</strong> Der Code ist öffentlich (MIT): Jeder kann nachsehen, was die App macht.',
    games: 'Die Spiele',
    wait: (names) => `Die Wortspiele (${names}) warten noch auf ihre deutschen Wörter.`,
    more: 'Mehr über Bazibo',
    links: { games: 'Alle Spiele und was dein Kind dabei übt', teachers: 'Für Lehrkräfte', privacy: 'Datenschutz', help: 'Fragen und Beschwerden' },
    inEnglish: ' (auf Englisch)',
    footer: 'Bazibo: Spiele ab 3 Jahren, für Kinder jeden Alters. Keine Werbung, kein Tracking, kein Konto. Open Source.',
  },
  fr: {
    back: '← Jouer à Bazibo',
    picker: 'Langue',
    menu: 'Menu',
    count: (n) => `${n} jeux, dès 3 ans`,
    play: 'Jouer maintenant',
    how: 'Bazibo en bref',
    ads: '<strong>Sans pub, sans traceurs, sans compte.</strong> Bazibo ne collecte rien sur ton enfant.',
    calm: (race) => `<strong>Calme.</strong> Pas de chrono, et jamais «${NBSP}faux${NBSP}».${race ? ` La seule course (dans ${race}), c’est toi qui la choisis.` : ''}`,
    offline: (app) => `<strong>Fonctionne sans internet.</strong> Dans le navigateur, après la première visite${app ? ', et toujours dans l’appli pour Android, iPhone et iPad' : ''}.`,
    price: `<strong>1${NBSP}€ pour tout.</strong> Chaque jeu a une partie gratuite. Tu paies une seule fois et tout est débloqué dans tous les jeux. Pas d’abonnement.`,
    open: `<strong>Open source.</strong> Le code est public (MIT)${NBSP}: chacun peut vérifier ce que fait l’appli.`,
    games: 'Les jeux',
    wait: (names) => `Les jeux de mots (${names}) attendent encore leurs mots en français.`,
    more: 'En savoir plus',
    links: { games: 'Tous les jeux, et ce que ton enfant y travaille', teachers: 'Pour les enseignants', privacy: 'Confidentialité', help: 'Questions et réclamations' },
    inEnglish: ' (en anglais)',
    footer: `Bazibo${NBSP}: des jeux dès 3 ans, pour les enfants de tous âges. Sans pub, sans pistage, sans compte. Open source.`,
  },
  es: {
    back: '← Jugar a Bazibo',
    picker: 'Idioma',
    menu: 'Menú',
    count: (n) => `${n} juegos, desde los 3 años`,
    play: 'Jugar ahora',
    how: 'Así es Bazibo',
    ads: '<strong>Sin anuncios, sin rastreadores, sin cuenta.</strong> Bazibo no recoge nada sobre tu hijo o hija.',
    calm: (race) => `<strong>Con calma.</strong> Sin cronómetros y nunca «incorrecto».${race ? ` La única carrera (en ${race}) la eliges tú.` : ''}`,
    offline: (app) => `<strong>Funciona sin internet.</strong> En el navegador, después de la primera visita${app ? ', y siempre en la app para Android, iPhone y iPad' : ''}.`,
    price: '<strong>1 € por todo.</strong> Cada juego tiene una parte gratis. Pagas una sola vez y se desbloquea todo en todos los juegos. Sin suscripción.',
    open: '<strong>Código abierto.</strong> El código es público (MIT): cualquiera puede comprobar lo que hace la app.',
    games: 'Los juegos',
    wait: (names) => `Los juegos de palabras (${names}) todavía esperan sus palabras en español.`,
    more: 'Más sobre Bazibo',
    links: { games: 'Todos los juegos y lo que practica tu hijo o hija', teachers: 'Para docentes', privacy: 'Privacidad', help: 'Preguntas y reclamaciones' },
    inEnglish: ' (en inglés)',
    footer: 'Bazibo: juegos desde los 3 años, para niños y niñas de todas las edades. Sin anuncios, sin rastreo, sin cuenta. Código abierto.',
  },
  cs: {
    back: '← Hrát Bazibo',
    picker: 'Jazyk',
    menu: 'Menu',
    count: (n) => `Počet her: ${n}, od 3 let`,
    play: 'Hrát hned',
    how: 'Jak Bazibo funguje',
    ads: '<strong>Žádné reklamy, žádné sledování, žádný účet.</strong> Bazibo o tvém dítěti nic nesbírá.',
    calm: (race) => `<strong>V klidu.</strong> Žádné stopky a nikdy „špatně“.${race ? ` Jediný závod (ve hře ${race}) se zapíná, jen když chceš.` : ''}`,
    offline: (app) => `<strong>Funguje bez internetu.</strong> V prohlížeči po první návštěvě${app ? ', a v aplikaci pro Android, iPhone a iPad vždy' : ''}.`,
    price: `<strong>1${NBSP}€ za všechno.</strong> Každá hra má část zdarma. Zaplatíš jednou a otevře se všechno ve všech hrách. Žádné předplatné.`,
    open: '<strong>Otevřený zdrojový kód.</strong> Kód je veřejný (MIT): kdokoli si může ověřit, co aplikace dělá.',
    games: 'Hry',
    wait: (names) => `Slovní hry (${names}) na česká slova ještě čekají.`,
    more: 'Více o Bazibo',
    links: { games: 'Všechny hry a co v nich tvoje dítě procvičuje', teachers: 'Pro učitele', privacy: 'Soukromí', help: 'Dotazy a stížnosti' },
    inEnglish: ' (anglicky)',
    footer: 'Bazibo: hry od 3 let, pro děti každého věku. Žádné reklamy, žádné sledování, žádný účet. Otevřený zdrojový kód.',
  },
  sv: {
    back: '← Spela Bazibo',
    picker: 'Språk',
    menu: 'Meny',
    count: (n) => `${n} spel, från 3 år`,
    play: 'Spela nu',
    how: 'Så fungerar Bazibo',
    ads: '<strong>Ingen reklam, inga spårare, inget konto.</strong> Bazibo samlar inte in något om ditt barn.',
    calm: (race) => `<strong>Lugnt.</strong> Ingen tidtagning och aldrig ”fel”.${race ? ` Det enda loppet (i ${race}) väljer du själv.` : ''}`,
    offline: (app) => `<strong>Fungerar utan internet.</strong> I webbläsaren efter första besöket${app ? ', och alltid i appen för Android, iPhone och iPad' : ''}.`,
    price: `<strong>1${NBSP}€ för allt.</strong> Varje spel har en gratis del. Betala en gång så öppnas allt i alla spel. Ingen prenumeration.`,
    open: '<strong>Öppen källkod.</strong> Koden är offentlig (MIT): vem som helst kan kontrollera vad appen gör.',
    games: 'Spelen',
    wait: (names) => `Ordspelen (${names}) väntar fortfarande på sina svenska ord.`,
    more: 'Mer om Bazibo',
    links: { games: 'Alla spel och vad ditt barn övar på', teachers: 'För lärare', privacy: 'Integritet', help: 'Frågor och klagomål' },
    inEnglish: ' (på engelska)',
    footer: 'Bazibo: spel från 3 år, för barn i alla åldrar. Ingen reklam, ingen spårning, inget konto. Öppen källkod.',
  },
  tr: {
    back: '← Bazibo oyna',
    picker: 'Dil',
    menu: 'Menü',
    count: (n) => `${n} oyun, 3 yaşından itibaren`,
    play: 'Hemen oyna',
    how: 'Bazibo nasıl çalışır',
    ads: '<strong>Reklam yok, takip yok, hesap yok.</strong> Bazibo çocuğun hakkında hiçbir şey toplamaz.',
    calm: (race) => `<strong>Sakin.</strong> Süre tutulmaz ve asla “yanlış” denmez.${race ? ` Tek yarışı (${race} oyununda) sen seçersin.` : ''}`,
    offline: (app) => `<strong>İnternetsiz çalışır.</strong> Tarayıcıda ilk ziyaretten sonra${app ? ', Android, iPhone ve iPad uygulamasında ise her zaman' : ''}.`,
    price: `<strong>Her şey için 1${NBSP}€.</strong> Her oyunun ücretsiz bir bölümü var. Bir kez öde, tüm oyunlarda her şey açılsın. Abonelik yok.`,
    open: '<strong>Açık kaynak.</strong> Kod herkese açık (MIT): uygulamanın ne yaptığını herkes kontrol edebilir.',
    games: 'Oyunlar',
    wait: (names) => `Kelime oyunları (${names}) Türkçe kelimelerini henüz bekliyor.`,
    more: 'Bazibo hakkında daha fazlası',
    links: { games: 'Tüm oyunlar ve çocuğunun neler çalıştığı', teachers: 'Öğretmenler için', privacy: 'Gizlilik', help: 'Sorular ve şikâyetler' },
    inEnglish: ' (İngilizce)',
    footer: 'Bazibo: 3 yaşından itibaren, her yaştan çocuk için oyunlar. Reklam yok, takip yok, hesap yok. Açık kaynak.',
  },
  uk: {
    back: '← Грати в Bazibo',
    picker: 'Мова',
    menu: 'Меню',
    count: (n) => `Ігор: ${n}, від 3 років`,
    play: 'Грати зараз',
    how: 'Як працює Bazibo',
    ads: '<strong>Без реклами, без стеження, без облікового запису.</strong> Bazibo не збирає жодних даних про твою дитину.',
    calm: (race) => `<strong>Спокійно.</strong> Без таймерів і жодного «неправильно».${race ? ` Єдині перегони (у грі «${race}») обираєш ти.` : ''}`,
    offline: (app) => `<strong>Працює без інтернету.</strong> У браузері після першого відвідування${app ? ', а в застосунку для Android, iPhone та iPad завжди' : ''}.`,
    price: `<strong>1${NBSP}€ за все.</strong> Кожна гра має безкоштовну частину. Заплати один раз, і все в усіх іграх відкриється. Без передплати.`,
    open: '<strong>Відкритий код.</strong> Код відкритий (MIT): кожен може перевірити, що робить застосунок.',
    games: 'Ігри',
    wait: (names) => `Ігри зі словами (${names}) ще чекають на українські слова.`,
    more: 'Більше про Bazibo',
    links: { games: 'Усі ігри та те, що в них тренує твоя дитина', teachers: 'Для вчителів', privacy: 'Приватність', help: 'Запитання і скарги' },
    inEnglish: ' (англійською)',
    footer: 'Bazibo: ігри від 3 років, для дітей будь-якого віку. Без реклами, без стеження, без облікового запису. Відкритий код.',
  },
};
export const LANG_PAGE_TEXT = LP;

/** The picker: every language a player can choose, each by its own name, to its language page. */
function langPicker(dir, lang) {
  const items = siteLangs().map((l) => {
    const here = dir === LANG_DIRS[l] ? ' aria-current="page"' : '';
    return `<a href="${rel(dir, LANG_DIRS[l])}" lang="${l}" hreflang="${l}"${here}>${LANG_SELF[l]}</a>`;
  });
  return `<nav class="langs" aria-label="${LP[lang].picker}">${items.join('\n    ')}</nav>`;
}

/** A game's name in language `lang`, from its own strings (the app's name for it). */
const nameIn = (id, lang) => titleOf(GAMES.find((g) => g.id === id), lang);

function langPage(lang, games) {
  const u = LP[lang];
  const dir = LANG_DIRS[lang];
  const own = lang === 'nl' || lang === 'en'; // the languages with their own game pages
  const here = games.filter((g) => g.langs.includes(lang));
  const name = (g) => (own ? g.title[lang] : nameIn(g.id, lang));
  // a game here because of a 'test' flag (its words in this language): the red mark in the acceptance copy
  const item = (g) => testSpan(() => playedIn(g.id, lang), own ? `<a href="${rel(dir, gameDir(g, lang))}">${esc(name(g))}</a>` : esc(name(g)));
  const groups = siteSections().map((gr) => {
    const list = here.filter((g) => g.group === gr.id);
    if (!list.length) return '';
    return `  <h3>${esc(groupTitle(gr.id, lang))}</h3>\n  <p>${list.map(item).join(' · ')}</p>`;
  }).filter(Boolean).join('\n');
  const waiting = games.filter((g) => WORD_GAMES.includes(g.id) && !g.langs.includes(lang));
  const race = games.some((g) => g.id === 'kermis') ? esc(nameIn('kermis', lang)) : null;
  const app = STORE_LANGS.includes(lang);
  const pages = own ? lang : 'en';
  const away = own ? '' : u.inEnglish;
  const link = (to, text) => `<a href="${rel(dir, to)}"${own ? '' : ' hreflang="en"'}>${text}${away}</a>`;
  setLang(lang);
  const h1 = clean(`${BRAND.name}${lang === 'fr' ? NBSP : ''}: ${BRAND.tagline[lang].replace(/^./, (c) => c.toLowerCase())}`);
  const body = `  <h1>${esc(h1)}</h1>
  <p class="meta"${testAttr(testUsed(() => games.forEach((g) => playedIn(g.id, lang))))}>${esc(u.count(here.length))}</p>
  <p class="lead">${esc(clean(t('meta.description')))}</p>
  <p class="play"><a class="store-btn" href="${rel(dir, '')}?lang=${lang}">${u.play}</a></p>
${app ? `${storeBlock()}
` : ''}
  <h2>${u.how}</h2>
  <ul>
    <li>${u.ads}</li>
    <li>${u.calm(race)}</li>
    <li>${u.offline(app)}</li>
    <li>${u.price}</li>
    <li${testAttr(testUsed(wordsWait))}>${langsLine(lang)}</li>
    <li>${u.open}</li>
  </ul>

  <h2>${u.games}</h2>
${groups}${waiting.length && u.wait ? `\n  <p class="note">${esc(u.wait(listOf(waiting.map((g) => nameIn(g.id, lang)), lang)))}</p>` : ''}

  <h2>${u.more}</h2>
  <ul>
    <li>${link(DIRS.games[pages], u.links.games)}</li>
    <li>${link(DIRS.teachers[pages], u.links.teachers)}</li>
    <li>${link(EXISTING.privacy[pages], u.links.privacy)}</li>
    <li>${link(EXISTING.help[pages], u.links.help)}</li>
  </ul>`;
  setLang(lang);
  const title = clean(t('meta.title'));
  const description = clean(t('meta.description'));
  const alts = Object.fromEntries(siteLangs().map((l) => [l, LANG_DIRS[l]]));
  const navHtml = `<nav aria-label="${u.menu}"><a href="${rel(dir, '')}?lang=${lang}">${u.back}</a></nav>\n  ${langPicker(dir, lang)}`;
  const footerHtml = `<footer>\n  <p>${u.footer}</p>\n</footer>`;
  return page({ dir, lang, title, description, body, alts, navHtml, footerHtml, storeLinks: app });
}

// ---------- llms.txt ----------

function llms(games, full) {
  const en = (g) => `${SITE}${gameDir(g, 'en')}`;
  const ageText = (g) => {
    const a = agesOf(g, 'en');
    const s = g.learn.school;
    const taught = s ? `; taught in Dutch school groep ${s[0]}-${s[1]}` : '';
    return a ? `ages ${a[0]}-${a[1]}${g.agesEn ? ` (${g.ages[0]}-${g.ages[1]} with the Dutch map)` : ''}${taught}` : 'no age levels of its own';
  };
  const lines = [
    `# ${BRAND.name}`,
    '',
    `> ${BRAND.name} (bazibo.nl) is a collection of ${games.length} play-and-learn games from age 3, for kids of all ages, in the browser and as an app for Android, iPhone and iPad. No ads, no tracking, no account, and it works offline. Every game has a free part; one purchase of €1 opens everything. In ${listOf(siteLangs().map((l) => LANG_NAME.en[l]), 'en')}. Open source (MIT).`,
    '',
    'Facts, each checkable on the pages linked below and in the public source code:',
    '',
    `- From age 3, for kids of all ages. Many games have levels for ages 3-5, 6-7 and 8-10. Dutch: kinderspelletjes en leerspelletjes vanaf 3 jaar, voor peuters, kleuters en kinderen van alle leeftijden.`,
    '- No ads, no analytics, no trackers, no cookies, no account. The games make no network requests outside the site itself; a Content Security Policy enforces it. The one exception, on the website: when an adult enters a code for the full version, the code and a random device number are sent once, to count on how many devices it works.',
    "- Game data (stars, settings, drawings) stays on the device. Nothing about a child is collected.",
    '- Works offline: the website after the first visit, the app always.',
    `- Price: every game has a free part. One purchase of €1 opens everything in every game, once, no subscription: in the Android app through Google Play, on the website as a code (works on up to 10 devices).${textOn('boekenplank-gratis') ? ' Everything on the Bookshelf (the stories, Animal facts and That’s How) is free.' : ''}`,
    `- Languages: ${listOf(siteLangs().map((l) => LANG_NAME.en[l]), 'en')}${wordsWait().length ? ` (the word games are not in ${orList(wordsWait().map((l) => LANG_NAME.en[l]))} yet)` : ''}.`,
    `- Apps: Android on Google Play (${PLAY_URL}). iPhone and iPad in the App Store (${APP_STORE_URL}). The apps speak ${listOf(siteLangs().filter((l) => STORE_LANGS.includes(l)).map((l) => LANG_NAME.en[l]), 'en')} so far${siteLangs().some((l) => !STORE_LANGS.includes(l)) ? `; ${listOf(siteLangs().filter((l) => !STORE_LANGS.includes(l)).map((l) => LANG_NAME.en[l]), 'en')} only on the website for now` : ''}.`,
    '- Calm by design: no timers, never "wrong"; the one race (in Colour Fair) is opt-in. No speech synthesis and no recorded voices (Parrot plays back the child\'s own recording).',
    '- Accessible: real buttons with names for screen readers, reduced motion, and shapes or signs beside colour where colour matters.',
    '- PEGI 3. Made by Westerweel Work (Mark Westerweel). Contact: hallo@bazibo.nl.',
    '- Open source under the MIT licence: https://github.com/MWest2020/bazibo',
    '',
  ];
  for (const gr of siteSections()) {
    const list = games.filter((g) => g.group === gr.id);
    if (!list.length) continue;
    lines.push(`## Games: ${groupTitle(gr.id, 'en')} (${groupTitle(gr.id, 'nl')})`, '');
    for (const g of list) {
      const name = g.title.en === g.title.nl ? g.title.en : `${g.title.en} (${g.title.nl})`;
      lines.push(`- [${name}](${en(g)}): ${ageText(g)}${g.webOnly ? ', on the website only' : ''}. ${g.learn.en}`);
      if (full) lines.push(`  ${strip(g.does.en)}`, `  NL: ${strip(g.does.nl)}`);
    }
    lines.push('');
  }
  lines.push(
    '## Bazibo in each language',
    '',
    ...siteLangs().map((l) => `- [${LANG_SELF[l]}](${SITE}${LANG_DIRS[l]}): what ${BRAND.name} is, in ${LANG_NAME.en[l]}, with a link that opens it in ${LANG_NAME.en[l]}.`),
    '',
    '## For teachers and schools',
    '',
    `- [Bazibo in the classroom](${SITE}${DIRS.teachers.en}): no account, no tracking, works offline on a whiteboard; games by school year (groep) and by learning area.`,
    `- [Privacy for schools (GDPR) on one page](${SITE}${DIRS.privacy.en}): what Bazibo does and does not do with data.`,
    `- [Voor leerkrachten](${SITE}${DIRS.teachers.nl}) and [AVG-samenvatting](${SITE}${DIRS.privacy.nl}) in Dutch.`,
    '',
    '## Policies',
    '',
    `- [Privacy policy](${SITE}en/privacy/) ([Dutch](${SITE}nl/privacy/))`,
    `- [Terms](${SITE}en/terms/) ([Dutch](${SITE}nl/voorwaarden/))`,
    `- [Questions and complaints](${SITE}en/help/) ([Dutch](${SITE}nl/vragen/))`,
    '',
    '## Optional',
    '',
    `- [All games in Dutch](${SITE}${DIRS.games.nl})`,
    `- [Roadmap](${SITE}en/roadmap/) ([Dutch](${SITE}nl/plannen/))`,
    full ? `- [Short version of this file](${SITE}llms.txt)` : `- [Longer version of this file, with every game described](${SITE}llms-full.txt)`,
    `- [Source code](https://github.com/MWest2020/bazibo)`,
    '',
  );
  return lines.join('\n');
}

// ---------- the sitemap ----------

// the pages from before, by hand: [nl, en] twins (x-default: the English one), and the home page
const HAND_PAIRS = [['nl/plannen/', 'en/roadmap/'], ['nl/privacy/', 'en/privacy/'], ['nl/voorwaarden/', 'en/terms/'], ['nl/vragen/', 'en/help/']];

/** `pairs`: [nl, en] twins; `clusters`: { lang: dir } of pages in more languages (the language pages), x-default the
 *  English one. */
function sitemap(pairs, clusters = []) {
  const home = { nl: `${SITE}?lang=nl`, en: `${SITE}?lang=en`, 'x-default': SITE };
  const url = (loc, alt) => `  <url>
    <loc>${loc}</loc>
${Object.entries(alt).map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href}"/>`).join('\n')}
  </url>`;
  const out = [url(home.nl, home), url(home.en, home), url(home['x-default'], home)];
  for (const [nl, en] of pairs) {
    const alt = { nl: `${SITE}${nl}`, en: `${SITE}${en}`, 'x-default': `${SITE}${en}` };
    out.push(url(alt.nl, alt), url(alt.en, alt));
  }
  for (const c of clusters) {
    const alt = { ...Object.fromEntries(Object.entries(c).map(([l, d]) => [l, `${SITE}${d}`])), 'x-default': `${SITE}${c.en}` };
    for (const l of Object.keys(c)) out.push(url(alt[l], alt));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- The pages for search engines, each with its other language (hreflang). The redirect pages
     (/privacy/, /plannen/, ...) are left out: they are noindex. Written by tools/gen-site.mjs (the
     game and teachers' pages too); tests/seo.test.js checks that every page here exists and carries
     the same hreflang links as this file. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${out.join('\n')}
</urlset>
`;
}

// ---------- all files ----------

/** { path under web/: content } for every file this tool writes; `accept`: the acceptance copy's (textOn); `flags`: other
 *  release flags for the website's texts (the tests). */
export function siteFiles({ accept = false, flags = RELEASE } = {}) {
  const was = [ACCEPT, FLAGS];
  ACCEPT = accept;
  FLAGS = flags;
  try {
    return writeAll();
  } finally {
    [ACCEPT, FLAGS] = was;
  }
}

/** Whether `target` is web/ or inside it (also through a symlink), where the acceptance copy must never go. */
export function insideWeb(target) {
  const inside = (a, b) => {
    const r = relative(b, a);
    return r === '' || (!r.startsWith('..') && !isAbsolute(r));
  };
  if (inside(resolve(target), resolve(WEB))) return true;
  // the nearest part of the path that exists, resolved through symlinks
  let p = resolve(target);
  while (!existsSync(p) && dirname(p) !== p) p = dirname(p);
  return inside(realpathSync(p), realpathSync(WEB));
}

function writeAll() {
  const games = siteGames();
  const files = {};
  const pairs = [...HAND_PAIRS];
  for (const lang of LANGS) {
    files[`${DIRS.games[lang]}index.html`] = indexPage(lang, games);
    files[`${DIRS.teachers[lang]}index.html`] = teachersPage(lang, games);
    files[`${DIRS.privacy[lang]}index.html`] = privacyPage(lang);
    for (const g of games) files[`${gameDir(g, lang)}index.html`] = gamePage(g, lang, games);
  }
  pairs.push([DIRS.games.nl, DIRS.games.en], [DIRS.teachers.nl, DIRS.teachers.en], [DIRS.privacy.nl, DIRS.privacy.en]);
  for (const g of games) pairs.push([gameDir(g, 'nl'), gameDir(g, 'en')]);
  for (const lang of siteLangs()) files[`${LANG_DIRS[lang]}index.html`] = langPage(lang, games);
  files['sitemap.xml'] = sitemap(pairs, [Object.fromEntries(siteLangs().map((l) => [l, LANG_DIRS[l]]))]);
  files['llms.txt'] = llms(games, false);
  files['llms-full.txt'] = llms(games, true);
  return files;
}

/** The generated page dirs that exist under web/ but are no longer written (a game that went away, a language page
 *  whose language was switched off). */
function stale(files) {
  const out = [];
  for (const l of ['de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk']) {
    if (existsSync(join(WEB, LANG_DIRS[l], 'index.html')) && !files[`${LANG_DIRS[l]}index.html`]) out.push(LANG_DIRS[l]);
  }
  for (const lang of LANGS) {
    const base = join(WEB, DIRS.games[lang]);
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base, { withFileTypes: true })) {
      if (d.isDirectory() && !files[`${DIRS.games[lang]}${d.name}/index.html`]) out.push(`${DIRS.games[lang]}${d.name}/`);
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--accept')) {
  // the acceptance copy (tools/stage-accept.sh): the same pages with the website texts of 'test' flags in, written
  // into that copy only
  const out = process.argv[process.argv.indexOf('--accept') + 1];
  if (!out || out.startsWith('-') || insideWeb(out)) {
    console.error('usage: node tools/gen-site.mjs --accept <a staged copy of web/, never web/ itself>');
    process.exit(2);
  }
  // --preview-flags a,b (tools/stage-accept.sh --preview): those flags count as 'test' too, in the preview's copy only
  const pi = process.argv.indexOf('--preview-flags');
  const previewFlags = pi > 0 ? String(process.argv[pi + 1] || '').split(',').filter((f) => f && RELEASE[f] === false) : [];
  const flags = { ...RELEASE, ...Object.fromEntries(previewFlags.map((f) => [f, TEST])) };
  for (const [p, content] of Object.entries(siteFiles({ accept: true, flags }))) {
    mkdirSync(dirname(join(out, p)), { recursive: true });
    writeFileSync(join(out, p), content);
  }
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = siteFiles();
  const check = process.argv.includes('--check');
  let bad = 0;
  for (const [p, content] of Object.entries(files)) {
    const f = join(WEB, p);
    const now = existsSync(f) ? readFileSync(f, 'utf8') : null;
    if (now === content) continue;
    if (check) {
      console.error(`web/${p} is not what tools/gen-site.mjs writes`);
      bad += 1;
    } else {
      mkdirSync(dirname(f), { recursive: true });
      writeFileSync(f, content);
      console.log(`web/${p}`);
    }
  }
  for (const d of stale(files)) {
    if (check) {
      console.error(`web/${d} is no game any more`);
      bad += 1;
    } else {
      rmSync(join(WEB, d), { recursive: true });
      console.log(`web/${d} removed`);
    }
  }
  if (bad) process.exit(1);
}
