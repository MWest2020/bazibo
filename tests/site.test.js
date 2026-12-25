// The website's own pages (tools/gen-site.mjs): a page per game in Dutch and English, All games, For
// teachers, the privacy summary for schools and llms.txt. They follow the games in the menu, load
// nothing from elsewhere, run no script (the language pages only js/store-links.js, which shows their store
// links), and stay out of the service worker and the apps
// (tools/site-only.mjs). The heads (titles, descriptions, canonical, hreflang, Open Graph) are checked
// in seo.test.js with the other pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../web/js/games.js';
import { released } from '../web/js/release.js';
import { siteFiles, siteGames, siteLangs, slugOf, groepen, readmeAges, rel, LANG_DIRS, LANG_SELF, STORE_LANGS } from '../tools/gen-site.mjs';
import { PLAY_URL, APP_STORE_URL } from '../web/js/store-links.js';
import { t, setLang } from '../web/js/i18n.js';
import { SITE_ONLY, isSiteOnly } from '../tools/site-only.mjs';
import { assets, webFiles, siteFiles as swSiteFiles } from '../tools/sw-version.mjs';
import { strip } from '../tools/strip-site-only.mjs';
import { LEARN, AREAS } from '../tools/site/learn.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WEB = join(ROOT, 'web');
const files = siteFiles();
const pages = Object.keys(files).filter((p) => p.endsWith('.html'));
const games = siteGames();

test('the files under web/ are what tools/gen-site.mjs writes (npm run site, or npm run stamp)', () => {
  for (const [p, content] of Object.entries(files)) {
    assert.ok(existsSync(join(WEB, p)), `web/${p} is missing: run npm run site`);
    assert.equal(readFileSync(join(WEB, p), 'utf8'), content, `web/${p} is out of date: run npm run site`);
  }
});

test('every game in the menu has a page in Dutch and in English, and nothing else has one', () => {
  const shown = GAMES.filter((g) => g.status === 'ready' && released(g.id)).map((g) => g.id);
  // the same games (in the order of the home screen's sections, section-map.js orderGames: 'secties-v2' has its own)
  assert.deepEqual([...games.map((g) => g.id)].sort(), [...shown].sort());
  assert.ok(shown.length >= 40);
  for (const g of games) {
    for (const lang of ['nl', 'en']) {
      const dir = lang === 'nl' ? 'nl/spellen/' : 'en/games/';
      assert.ok(files[`${dir}${g.slug[lang]}/index.html`], `${g.id}: no ${lang} page`);
      assert.match(g.slug[lang], /^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
    assert.ok(LEARN[g.id]?.nl && LEARN[g.id]?.en, `${g.id}: no line in tools/site/learn.mjs`);
    if (LEARN[g.id].area) assert.ok(AREAS[LEARN[g.id].area], g.id);
  }
  for (const lang of ['nl', 'en']) assert.equal(new Set(games.map((g) => g.slug[lang])).size, games.length, `${lang}: two games share a slug`);
  assert.equal(pages.length, games.length * 2 + 6 + siteLangs().length, 'a page per game and language, six more, and a page per language');
});

// Mark, 12 Dec 2026: "Klokkijken snappen kinderen wel tegen groep 5, niet zeven. Dit soort zaken
// moeten dubbelgecheckt worden." Every learning claim on the pages names where it comes from.
test('every learning claim in tools/site/learn.mjs names its source', () => {
  const url = /https:\/\/[^\s)]+/;
  for (const [k, a] of Object.entries(AREAS)) {
    assert.ok(Array.isArray(a.src) && a.src.length && a.src.every((s) => url.test(s)), `learn.mjs AREAS.${k}: no source for the learning area`);
  }
  for (const [id, l] of Object.entries(LEARN)) {
    assert.ok(l.src, `learn.mjs ${id}: no src`);
    assert.equal(l.src.learn, `docs/games/${id}.md`, `learn.mjs ${id}: src.learn is the game's own page`);
    assert.ok(existsSync(join(ROOT, l.src.learn)), `learn.mjs ${id}: ${l.src.learn} is missing`);
    if (l.area) assert.match(l.src.area ?? '', url, `learn.mjs ${id}: the area ${l.area} has no source (src.area)`);
    else assert.equal(l.src.area, undefined, `learn.mjs ${id}: a source for an area it does not claim`);
    if (l.school || l.schoolText) {
      assert.ok(Array.isArray(l.school) && l.school.length === 2 && l.school[0] <= l.school[1] && l.school[0] >= 1 && l.school[1] <= 8, `learn.mjs ${id}: school is [from, to] groep`);
      assert.ok(Array.isArray(l.src.school) && l.src.school.length >= 2 && l.src.school.every((s) => url.test(s)), `learn.mjs ${id}: a groep range needs two sources (src.school)`);
    }
    if (l.schoolText) for (const lang of ['nl', 'en']) assert.ok(l.schoolText[lang], `learn.mjs ${id}: schoolText.${lang}`);
    for (const k of Object.keys(l.src)) assert.ok(['learn', 'area', 'school'].includes(k), `learn.mjs ${id}: src.${k}`);
  }
});

test('Klok kijken shows the groep where schools teach it (3-5), not one derived from its ages', () => {
  const klok = games.find((g) => g.id === 'klok');
  assert.deepEqual(klok.learn.school, [3, 5]);
  const nl = files[`nl/spellen/${klok.slug.nl}/index.html`];
  assert.match(nl, /5–10 jaar · op school in groep 3–5/);
  assert.doesNotMatch(nl, /groep 2–7/);
  assert.match(files[`en/games/${klok.slug.en}/index.html`], /ages 5–10 · taught in Dutch school groep 3–5/);
  const teachers = files['nl/leerkrachten/index.html'];
  const band12 = teachers.slice(teachers.indexOf('<h3>Groep 1–2'), teachers.indexOf('<h3>Groep 3–4'));
  assert.doesNotMatch(band12, /klok-kijken/);
  assert.match(teachers.slice(teachers.indexOf('<h3>Groep 5–7')), /klok-kijken/);
  assert.match(files['llms.txt'], /Telling Time[^\n]*taught in Dutch school groep 3-5/);
});

test('ages come from the README table, the groep from the age', () => {
  const ages = readmeAges();
  for (const g of GAMES) assert.ok(g.id in ages, `README.md has no row for ${g.id}`);
  assert.deepEqual(readmeAges('| [K / T](docs/games/klok.md) | Learning | 5-10 | x |\n| [M / P](docs/games/memory.md) | Puzzles | 3+ | x |\n| [D / C](docs/games/dammen.md) | Board games | - | x |'), {
    klok: [5, 10],
    memory: [3, 10],
    dammen: null,
  });
  assert.deepEqual(groepen([4, 6]), { peuters: false, from: 1, to: 3 });
  assert.deepEqual(groepen([3, 10]), { peuters: true, from: 1, to: 7 });
  assert.equal(slugOf('Kangoeroe op de getallen­lijn'.replace(/­/g, '')), 'kangoeroe-op-de-getallenlijn');
  assert.equal(slugOf('Steen, papier, schaar'), 'steen-papier-schaar');
  assert.equal(rel('nl/spellen/klok-kijken/', 'css/site.css'), '../../../css/site.css');
});

test('the pages load nothing from elsewhere, run no script (but store-links.js) and keep a strict CSP', () => {
  for (const p of pages) {
    const html = files[p];
    const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
    assert.equal(csp, "default-src 'self'; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'", p);
    // the one script allowed: js/store-links.js on a language page in a language the apps speak (it shows the
    // store links on the website; Mark, 17 Dec 2026: "bazibo.nl needs the link to the apple appstore")
    const own = Object.values(LANG_DIRS).includes(p.replace(/index\.html$/, '')) && STORE_LANGS.includes(p.slice(0, 2));
    const scripts = html.replace(own ? '<script type="module" src="../js/store-links.js"></script>' : '\0', '');
    assert.doesNotMatch(scripts, /<script(?![^>]*type="application\/ld\+json")/, `${p}: a script that runs`);
    assert.doesNotMatch(html, /\sstyle="/, `${p}: an inline style`);
    assert.doesNotMatch(html, /<(?:iframe|object|embed|form|video|audio)\b/, p);
    assert.doesNotMatch(html, /mailto:/, `${p}: email addresses are plain text`);
    for (const m of html.matchAll(/<(?:img|link|script)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/g)) {
      if (/rel="(?:canonical|alternate)"/.test(m[0])) {
        assert.ok(m[1].startsWith('https://bazibo.nl/'), `${p}: ${m[0]}`);
        continue;
      }
      assert.doesNotMatch(m[1], /^[a-z]+:|^\/\//i, `${p}: loads ${m[1]}`);
    }
    // nothing named or looking like analytics, a counter, a pixel or a tracker
    for (const m of html.matchAll(/\s(?:src|href|content)="([^"]*)"/g)) {
      assert.doesNotMatch(m[1], /analytics|gtag|googletagmanager|umami|plausible|matomo|pixel|beacon|utm_/i, `${p}: ${m[1]}`);
    }
  }
});

test('every link on the pages leads somewhere: our own files, or a plain address that leaves', () => {
  const exists = (from, href) => {
    const path = href.split(/[?#]/)[0];
    const target = posix.normalize(posix.join(posix.dirname(`/${from}`), path || '.'));
    const file = target.endsWith('/') ? `${target}index.html` : target;
    return files[file.slice(1)] !== undefined || existsSync(join(WEB, file));
  };
  for (const p of pages) {
    for (const m of files[p].matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      const href = m[1];
      if (/^https:\/\//.test(href)) continue;
      assert.ok(exists(p, href), `${p}: ${href} leads nowhere`);
    }
    for (const m of files[p].matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>/g)) {
      assert.ok(exists(p, m[1]), `${p}: ${m[1]} is missing`);
      assert.match(m[0], /\salt="[^"]+"/, `${p}: an image without alt text`);
      assert.match(m[0], /\swidth="\d+" height="\d+"/, `${p}: an image without its size`);
    }
  }
});

test('schema.org: one VideoGame per game page, free with a €1 full version, its ages and languages', () => {
  for (const g of games) {
    for (const lang of ['nl', 'en']) {
      const p = `${lang === 'nl' ? 'nl/spellen/' : 'en/games/'}${g.slug[lang]}/index.html`;
      const blocks = [...files[p].matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      assert.equal(blocks.length, 1, p);
      const ld = JSON.parse(blocks[0][1]);
      assert.equal(ld['@type'], 'VideoGame');
      assert.equal(ld.name, g.title[lang]);
      assert.equal(ld.url, `https://bazibo.nl/${p.replace(/index\.html$/, '')}`);
      assert.equal(ld.isAccessibleForFree, true);
      assert.deepEqual(ld.offers.map((o) => [o.price, o.priceCurrency]), [['0', 'EUR'], ['1.00', 'EUR']]);
      assert.deepEqual(ld.inLanguage, g.langs);
      assert.equal(ld.audience['@type'], 'PeopleAudience');
      const a = (lang === 'en' && g.agesEn) || g.ages;
      if (a) {
        assert.equal(ld.typicalAgeRange, `${a[0]}-${a[1]}`);
        assert.equal(ld.audience.suggestedMinAge, a[0]);
      }
      assert.deepEqual(ld.gamePlatform, g.webOnly ? ['Web browser'] : ['Web browser', 'Android', 'iOS'], 'the apps on Google Play and the App Store (in the EU since Dec 2026); a website-only game (Lachspiegel) not in the apps');
      if (ld.image) assert.ok(existsSync(join(WEB, ld.image.replace('https://bazibo.nl/', ''))), ld.image);
    }
  }
});

test('the pages say only what is true: the App Store only by its own address, no deep link, no claims the privacy page does not make', () => {
  const all = pages.map((p) => files[p]).join('\n') + files['llms.txt'] + files['llms-full.txt'];
  assert.doesNotMatch(all.split(APP_STORE_URL).join(''), /apps\.apple\.com/, 'an App Store address but Bazibo\'s own');
  assert.doesNotMatch(all, /\bMemory\b/, 'never "Memory" (AGENTS.md: names and looks)');
  // the literal "no personal data" would not be true of the web server's logs (IP addresses)
  assert.doesNotMatch(all, /geen persoonsgegevens|no personal data/i);
  assert.doesNotMatch(all, /kerndoel \d|kerndoelen? \d|core objective \d/i, 'no kerndoel numbers: our reading is by topic only');
  for (const p of ['nl/leerkrachten/index.html', 'en/teachers/index.html']) assert.match(files[p], /SLO/, `${p}: says SLO did not review it`);
  // no link that opens one game: the app has none yet (no app code for it)
  assert.doesNotMatch(all, /[?&](?:spel|game)=/);
});

test('the privacy summary for schools prints on paper without the site around it', () => {
  for (const p of ['nl/leerkrachten/avg/index.html', 'en/teachers/gdpr/index.html']) assert.match(files[p], /<body class="print-page">/, p);
  const css = readFileSync(join(WEB, 'css/site.css'), 'utf8');
  assert.match(css, /@media print \{[\s\S]*@page \{ size: A4;[\s\S]*nav, footer[^{]*\{ display: none !important; \}/);
});

test('llms.txt follows llmstxt.org: a title, a summary, then sections of links on bazibo.nl', () => {
  for (const f of ['llms.txt', 'llms-full.txt']) {
    const txt = files[f];
    const lines = txt.split('\n');
    assert.equal(lines[0], '# Bazibo', f);
    assert.match(lines[2], /^> \S/, `${f}: the summary blockquote`);
    assert.equal((txt.match(/^# /gm) || []).length, 1, `${f}: one H1`);
    for (const m of txt.matchAll(/\]\((https:\/\/bazibo\.nl\/[^)]*)\)/g)) {
      const path = new URL(m[1]).pathname.slice(1);
      const file = path === '' || path.endsWith('/') ? `${path}index.html` : path;
      assert.ok(files[file] !== undefined || existsSync(join(WEB, file)), `${f}: ${m[1]} leads nowhere`);
    }
    for (const g of games) assert.ok(txt.includes(`(https://bazibo.nl/en/games/${g.slug.en}/)`), `${f}: ${g.id}`);
  }
  assert.ok(files['llms-full.txt'].length > files['llms.txt'].length * 2);
});

test('website only: not in the service worker\'s ASSETS, not in the apps, yet in its VERSION', () => {
  for (const p of Object.keys(files)) {
    if (p === 'sitemap.xml') continue; // the sitemap was there before and stays in ASSETS
    assert.ok(isSiteOnly(p), `${p} is not listed in tools/site-only.mjs`);
  }
  assert.ok(isSiteOnly('img/site/klok-nl.webp') && isSiteOnly('css/site.css') && !isSiteOnly('css/style.css') && !isSiteOnly('nl/privacy/index.html'));
  const listed = assets();
  for (const a of listed) assert.ok(!isSiteOnly(a), `${a} is website only, not for the worker's cache`);
  assert.ok(!webFiles().some(isSiteOnly));
  assert.ok(swSiteFiles().length >= pages.length);
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['capacitor:copy:after'], 'node tools/strip-site-only.mjs');
  assert.match(pkg.scripts.stamp, /^node tools\/gen-site\.mjs && /);
  // strip on a small copy of web/: every website-only file goes, the rest stays
  const dir = mkdtempSync(join(tmpdir(), 'bazibo-strip-'));
  try {
    for (const f of ['index.html', 'css/style.css', 'nl/privacy/index.html', 'nl/spellen/index.html', 'nl/spellen/klok-kijken/index.html', 'img/site/klok-nl.webp', 'css/site.css', 'llms.txt', 'llms-full.txt', 'en/teachers/gdpr/index.html']) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), 'x');
    }
    strip(dir);
    for (const f of ['index.html', 'css/style.css', 'nl/privacy/index.html']) assert.ok(existsSync(join(dir, f)), f);
    for (const p of SITE_ONLY) assert.ok(!existsSync(join(dir, p)), p);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the app\'s own pages reach the website\'s pages only on the website (data-web-only)', () => {
  const home = readFileSync(join(WEB, 'index.html'), 'utf8');
  const links = home.match(/<p class="site-links" data-web-only hidden>([\s\S]*?)<\/p>/);
  assert.ok(links, 'the home screen\'s links ship hidden, website only');
  assert.match(links[1], /id="games-link" href="nl\/spellen\/"/);
  assert.match(links[1], /id="teachers-link" href="nl\/leerkrachten\/"/);
  let count = 0;
  for (const page of webFiles().filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(join(WEB, page), 'utf8');
    for (const m of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      const target = posix.normalize(posix.join(posix.dirname(`/${page}`), m[1].split(/[?#]/)[0])).slice(1);
      if (!isSiteOnly(target) && !isSiteOnly(`${target}/`)) continue;
      const before = html.slice(0, m.index);
      const open = before.lastIndexOf('data-web-only');
      assert.ok(open >= 0, `${page}: ${m[1]} outside a data-web-only block`);
      const tagStart = before.lastIndexOf('<', open);
      const tag = html.slice(tagStart, html.indexOf('>', open) + 1);
      assert.match(tag, /\shidden[\s>]/, `${page}: the block does not ship hidden: ${tag}`);
      const name = tag.match(/^<(\w+)/)[1];
      assert.ok(!before.slice(tagStart).includes(`</${name}>`), `${page}: ${m[1]} outside its data-web-only block`);
      count += 1;
    }
  }
  assert.ok(count >= 2 + 8 * 2, 'the home screen and the eight parents\' pages link them');
});

test('Verhalen: the page names the books a player sees on the Boekenplank, and no book still behind its flag', () => {
  const g = games.find((x) => x.id === 'verhalen');
  if (!g) return; // Verhalen switched off: no page at all (the test above)
  const live = GAMES.find((x) => x.id === 'verhalen').shelves.filter((sh) => !sh.flag || released(sh.flag));
  assert.deepEqual(g.books.map((b) => b.id), live.map((sh) => sh.id));
  assert.ok(live.some((sh) => sh.id === 'wereld'), 'the world book has no flag');
  const nl = files[`nl/spellen/${g.slug.nl}/index.html`];
  const en = files[`en/games/${g.slug.en}/index.html`];
  for (const b of g.books) {
    assert.ok(nl.includes(b.title.nl.replace(/&/g, '&amp;')), `nl: ${b.id}`);
    assert.ok(en.includes(b.title.en.replace(/&/g, '&amp;')), `en: ${b.id}`);
  }
  for (const sh of GAMES.find((x) => x.id === 'verhalen').shelves.filter((s) => !live.includes(s))) {
    assert.ok(!nl.includes(sh.id === 'laag' ? 'Lage Landen' : 'Esopet') && !en.includes(sh.id === 'laag' ? 'Low Countries' : 'Esopet'), `${sh.id}: named while its flag is off`);
  }
  // never "tap Verhalen": there is no such tile any more
  assert.ok(!nl.includes('op Verhalen.') && !en.includes('tap Stories'), 'the old Verhalen tile named');
});

// Mark, mail of 17 Dec 2026: bazibo.nl/fr/ and /es/ answered with the Dutch home screen. A page per language of the app.
test('a page per language: its own title and description, hreflang for all of them, a picker and a link to play', () => {
  const langs = siteLangs();
  assert.deepEqual(langs, ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr'], 'the eight languages are on (taal-de, taal-fr, taal-es; taal-cs, taal-sv, taal-tr since 24 Dec 2026)');
  for (const lang of langs) {
    const p = `${LANG_DIRS[lang]}index.html`;
    const html = files[p];
    assert.ok(html, `${p} is not written`);
    assert.match(html, new RegExp(`<html lang="${lang}">`), p);
    setLang(lang);
    const esc = (x) => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    assert.ok(html.includes(`<title>${esc(t('meta.title'))}</title>`), `${p}: the title is the app's meta.title in ${lang}`);
    assert.ok(html.includes(`<meta name="description" content="${esc(t('meta.description'))}">`), `${p}: the description is meta.description`);
    for (const l of langs) assert.ok(html.includes(`<link rel="alternate" hreflang="${l}" href="https://bazibo.nl/${LANG_DIRS[l]}">`), `${p}: hreflang ${l}`);
    assert.ok(html.includes('<link rel="alternate" hreflang="x-default" href="https://bazibo.nl/en/">'), `${p}: x-default`);
    assert.ok(html.includes(`href="../?lang=${lang}"`), `${p}: plays in its language`);
    const picker = html.match(/<nav class="langs"[^>]*>([\s\S]*?)<\/nav>/)[1];
    for (const l of langs) assert.ok(picker.includes(`href="../${LANG_DIRS[l]}" lang="${l}" hreflang="${l}"`) && picker.includes(LANG_SELF[l]), `${p}: picker ${l}`);
    assert.equal((picker.match(/aria-current="page"/g) || []).length, 1, `${p}: the picker marks this page`);
    // the apps in the stores do not speak French or Spanish yet: only the other pages name the apps and link the
    // stores, inside a data-store-links block that ships hidden (tests/store-links.test.js)
    const store = html.match(/<p class="store-links" data-store-links hidden>.*<\/p>/)?.[0] ?? '';
    assert.equal(Boolean(store), STORE_LANGS.includes(lang), `${p}: the store links only where the apps speak ${lang}`);
    if (store) assert.ok(store.includes(`href="${PLAY_URL}"`) && store.includes(`href="${APP_STORE_URL}"`), `${p}: ${store}`);
    assert.equal(html.split(PLAY_URL).length - 1, store ? 1 : 0, `${p}: a store link outside a data-store-links block`);
    assert.equal(/Android/.test(html.slice(html.indexOf('<body>'))), STORE_LANGS.includes(lang), `${p}: the Android app only where it speaks ${lang}`);
    assert.ok(files['sitemap.xml'].includes(`<loc>https://bazibo.nl/${LANG_DIRS[lang]}</loc>`), `${p}: not in the sitemap`);
    assert.ok(files['llms.txt'].includes(`(https://bazibo.nl/${LANG_DIRS[lang]})`), `${p}: not in llms.txt`);
  }
  // the tone: tu / tú / du, never the polite form; French typography; nothing the app hides in that language promised
  const fr = files['fr/index.html'];
  const es = files['es/index.html'];
  const de = files['de/index.html'];
  assert.doesNotMatch(fr.replace(/<head>[\s\S]*<\/head>/, ''), /\b(?:vous|votre|vos)\b/i);
  assert.doesNotMatch(es, /\b(?:usted|ustedes|vosotros)\b/i);
  assert.doesNotMatch(de, /\b(?:Sie|Ihnen|Ihr|Ihre)\b/);
  assert.doesNotMatch(fr.replace(/<[^>]+>/g, ''), /[^\u00a0][:;?!](?:\s|$)/m, 'French: a non-breaking space before : ; ? !');
  for (const [lang, html] of [['fr', fr], ['es', es]]) {
    setLang(lang);
    for (const id of ['letters', 'woordzoeker', 'zweeds']) {
      const g = GAMES.find((x) => x.id === id);
      if (!games.some((x) => x.id === id && !x.langs.includes(lang))) continue;
      const list = html.slice(html.indexOf('<h3>'), html.indexOf('<p class="note">'));
      assert.ok(!list.includes(t(g.titleKey)), `${lang}: ${id} is hidden in ${lang} but listed`);
    }
  }
  // the other pages carry the picker in their footer
  for (const p of ['nl/spellen/index.html', 'en/teachers/gdpr/index.html']) assert.match(files[p], /<footer>[\s\S]*<nav class="langs"/, p);
});
