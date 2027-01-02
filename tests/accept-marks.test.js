// The red marks of the acceptance site (Mark, 18 Dec 2026: "een goed idee om op accept pages een rode border met css
// te maken voor geteste features, zodat we niets vergeten"): what a 'test' flag shows gets data-test-flag="<flag>" and
// a red border, the page a thin red bar, on the acceptance site and the PR previews only. Production (bazibo.nl,
// bazibo-prod.pages.dev) and the store apps have none of it. docs/reference/release-flags.md#red-marks-on-acceptance.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RELEASE, TEST, testFlags, resolveFlags, useFlags, markTest, markShownBy, copyMark, testMarks, showReleased } from '../web/js/release.js';
import { GAMES, hiddenForLang } from '../web/js/games.js';
import { acceptLook, MARKS_CSS } from '../web/js/test-unlock.js';
import { checkDir, needles, MARKS_MARKER } from '../tools/check-no-test-build.mjs';
import { siteFiles } from '../tools/gen-site.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** A stand-in element: a dataset, and closest() for copyMark. */
const el = (mark) => {
  const e = { dataset: mark ? { testFlag: mark } : {} };
  e.closest = (sel) => (sel === '[data-test-flag]' && e.dataset.testFlag ? e : null);
  return e;
};
const acceptOn = () => useFlags(resolveFlags(RELEASE, true), true);
const playersOn = () => useFlags(resolveFlags(RELEASE, false), false);

// where each 'test' flag's mark is written, besides the parents' pages (`data-release`, store-links.js) and the
// website's own pages (gen-site.mjs --accept). A game's own flag is marked on its home tile (main.js
// showTilesForLang), so it needs no line here; any other new 'test' flag does, or this test fails: nothing forgotten.
const SITES = {
  'reis-boek': ['web/games/reis/reis.js', /markTest\(box, 'reis-boek'\)/], // Verhaalreis: the menu of picture books
  'reis-boek-2': ['web/games/reis/reis.js', /markTest\(head, BOOK_FLAGS\[book\]\)/], // Verhaalreis: the headings of De drie biggetjes and De kleine rode kip on the shelf
  'reis-terug': ['web/games/reis/reis.js', /markTest\(head, STORIES\[story\]\.flag\)/], // Verhaalreis: the heading of the way down
  'kleuren-foto': ['web/games/kleuren/kleuren.js', /markTest\(c, FOTO_FLAG\)/],
  // the executive function proposals (issue #630): Eieren rapen's Wissel row, Drumstel's Na-doen cards
  'eieren-wissel': ['web/games/eieren/eieren.js', /const flag = tier === WISSEL \? WISSEL_FLAG : CIJFERS_FLAG;\s+markTest\(line, flag\)[^\n]*\n\s+markTest\(grid, flag\)/],
  'eieren-cijfers': ['web/games/eieren/eieren.js', /const flag = tier === WISSEL \? WISSEL_FLAG : CIJFERS_FLAG;\s+markTest\(line, flag\)[^\n]*\n\s+markTest\(grid, flag\)/], // the counting row t3c
  'drums-nadoen': ['web/games/drums/drums.js', /markTest\(b, NADOEN_FLAG\)/],
  'app-code-ios-site': ['web/js/main.js', /marks: \{ note: isOn\('app-code-ios-site'\) && 'app-code-ios-site' \}/],
  // Mijn code: the store purchase's code ('app-code-ophalen'), else the kept code or the store card ('code-andere-apps')
  'app-code-ophalen': ['web/js/code-devices-ui.js', /markTest\(mine, claims\(\) \? 'app-code-ophalen' : 'code-andere-apps'\)/],
  'apparaten-vergeten': ['web/js/code-devices-ui.js', /markTest\(devices, 'apparaten-vergeten'\)/],
  'code-andere-apps': ['web/js/code-devices-ui.js', /markTest\(which, 'code-andere-apps'\)/],
  'woorden-fr': ['web/js/main.js', /markShownBy\(tile, \(on\) => on\(tile\.dataset\.game\) && !hiddenForLang\(tile\.dataset\.game, lang, on\)\)/],
  voorlezen: ['web/js/voorlezen-ui.js', /markTest\(block, READ_ALOUD\)/],
  // Elastiekjesbord round 2 (Mark's mail of 26 Dec 2026): the board while it plays by the new rules
  'elastiek-losmaken': ['web/games/elastiek/elastiek.js', /markTest\(\$\('#ek-board'\), LOS_FLAG\)/],
  'ouders-groeien': ['web/js/groeibeloning-ui.js', /markTest\(block, FLAG\)/],
  // American English on an en-US device (Mark's mail of 24 Dec 2026): the English button of Settings
  'en-us': ['web/js/main.js', /markTest\(b, b\.dataset\.lang === 'en' && usRegion\(\) \? EN_US_FLAG : LANG_FLAGS\[b\.dataset\.lang\]\)/],
  // the English privacy page's US section (Mark's mail of 24 Dec 2026): a parents' page block, marked by showReleased
  'site-privacy-us': ['web/en/privacy/index.html', /<div data-release="site-privacy-us" hidden>/],
  // the store apps only (no red marks there): the child's first card at a lock, and the link where a code is (#540)
  'app-vraag-ouder': ['web/js/main.js', /marks: \{ text: 'app-vraag-ouder' \}/],
  'review-vraag': ['web/js/review-ask.js', /marks: \{ text: REVIEW_FLAG \}/], // the review card's text after Verder
  // rustige sneeuw on every platform (Play vitals and Mark's mail of 28 Dec 2026): the Kerstsfeer row of Settings
  'kerst-rustig': ['web/js/main.js', /markTest\(\$\('#setting-kerst'\), 'kerst-rustig'\)/],
  'app-code-link': ['web/js/code-devices-ui.js', /markTest\(which, inApp && linkInApp \? 'app-code-link' : 'code-andere-apps'\)/],
  // the home screen's sections as data (section-map.js) and Volgorde (Mark's chat of 24 Dec 2026)
  'sectie-tekenen': ['web/js/main.js', /markTest\(section, flagOfSection\(group\.id\)\)/],
  'secties-v2': ['web/js/main.js', /markTest\(section, flagOfSection\(group\.id\)\)/],
  'sectie-buitenspelen': ['web/js/main.js', /markTest\(section, flagOfSection\(group\.id\)\)/],
  'ouders-volgorde': ['web/js/sections-ui.js', /markTest\(moves, order\.flag\)/],
  // single games on or off (Mark's mail of 26 Dec 2026): the list's button and the list
  'ouders-spellen': ['web/js/sections-ui.js', /markTest\(btn, games\.flag\)/],
  'speelplek-fijn': ['web/games/speelplek/speelplek.js', /markTest\(\$\('#sp-night'\), FIJN_FLAG\)/],
  // Speelplek's farm (Mark's mail of 26 Dec 2026): its place button
  'speelplek-boerderij': ['web/games/speelplek/speelplek.js', /markTest\(b, sceneById\(id\)\.flag\)/],
  'picturedoku-4plus': ['web/games/picturedoku/picturedoku.js', /if \(p\.starter\) markTest\(b, FOUR_PLUS\)/],
  // Glijhockey's speeds by age (Mark's chat of 24 Dec 2026): each speed card of the menu
  'glijhockey-snel': ['web/games/glijhockey/glijhockey.js', /markTest\(card, SNEL\)/],
  // Willekeurig per age (the design round of 22 Dec 2026): each game's per-age Willekeurig cards
  'woordzoeker-willekeurig': ['web/games/woordzoeker/woordzoeker.js', /grid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  'zweeds-willekeurig': ['web/games/zweeds/zweeds.js', /grid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  'verstop-willekeurig': ['web/games/verstop/verstop.js', /grid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  'doolhof-willekeurig': ['web/games/doolhof/doolhof.js', /grid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  'picturedoku-willekeurig': ['web/games/picturedoku/picturedoku.js', /grid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  'legpuzzel-willekeurig': ['web/games/legpuzzel/legpuzzel.js', /rgrid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  'schenken-willekeurig': ['web/games/schenken/schenken.js', /grid\.appendChild\(markTest\(card, WILLEKEURIG\)\)/],
  // Mark's visual check of 22 Dec 2026: Code's line and garden, Egeltje's board, a redrawn page of Verhalen
  'codeer-hulp': ['web/games/codeer/codeer.js', /markTest\(\$\('#cd-status'\), HULP\)/],
  'egeltje-stekels': ['web/games/doolhof/doolhof.js', /markTest\(canvas, 'egeltje-stekels'\)/],
  'verhalen-kunst-2': ['web/games/verhalen/verhalen.js', /if \(kunst2Page\(key\)\) markShownBy\(scene, \(on\) => \(!kunstPage\(key\) \|\| on\('verhalen-kunst'\)\) && on\('verhalen-kunst-2'\)\)/],
  'verhalen-kunst': ['web/games/verhalen/verhalen.js', /markShownBy\(scene, \(on\) => !kunstPage\(key\) \|\| on\('verhalen-kunst'\)\)/],
};

test("every flag set to 'test' has its red mark: a game on its home tile, any other flag where it shows", () => {
  const games = new Set(GAMES.map((g) => g.id));
  for (const f of testFlags()) {
    if (games.has(f)) continue;
    assert.ok(SITES[f], `'${f}' is 'test' but no red mark is named for it (tests/accept-marks.test.js SITES, docs/reference/release-flags.md)`);
    const [file, re] = SITES[f];
    assert.match(read(file), re, `${file}: the red mark of '${f}'`);
  }
  // the home tiles: every tile, by the same check that shows it
  assert.match(read('web/js/main.js'), /markShownBy\(tile, \(on\) => on\(tile\.dataset\.game\)/);
});

test('where players are (TEST_ON false) nothing is ever marked, for any flag', () => {
  for (const testOn of [false, undefined, 'true', 1, {}]) {
    useFlags(resolveFlags(RELEASE, testOn === true), testOn);
    assert.equal(testMarks(), false, String(testOn));
    for (const f of Object.keys(RELEASE)) {
      const e = el();
      markTest(e, f);
      markShownBy(e, (on) => on(f));
      assert.equal(e.dataset.testFlag, undefined, `${f} marked with TEST_ON ${String(testOn)}`);
    }
    // nor taken over by a Settings tile, nor written by the parents' pages
    const tile = el();
    copyMark(el('voorlezen'), tile);
    assert.equal(tile.dataset.testFlag, undefined);
    const block = { dataset: { release: testFlags()[0] }, hidden: true };
    showReleased({ querySelectorAll: (s) => (s === '[data-release]' ? [block] : []) }, resolveFlags(RELEASE, false));
    assert.equal(block.hidden, true);
    assert.equal(block.dataset.testFlag, undefined);
  }
  // the 'test' flags on (the smoke test's own flags) without TEST_ON: still nothing
  useFlags(Object.fromEntries(Object.keys(RELEASE).map((k) => [k, true])), false);
  const e = el();
  markTest(e, testFlags()[0]);
  assert.equal(e.dataset.testFlag, undefined);
  playersOn();
});

test("on the acceptance site a 'test' flag's element is marked, a live flag's is not, and a mark goes when it no longer applies", () => {
  acceptOn();
  try {
    assert.equal(testMarks(), true);
    for (const f of testFlags()) {
      const e = el();
      markTest(e, f);
      assert.equal(e.dataset.testFlag, f);
    }
    const live = Object.keys(RELEASE).find((k) => RELEASE[k] === true);
    const e = el();
    markTest(e, live);
    assert.equal(e.dataset.testFlag, undefined, `${live} is live: no mark`);
    markTest(e, null);
    assert.equal(e.dataset.testFlag, undefined);
    // a word game's tile in French is there because of 'woorden-fr'; in Dutch it is not, and loses the mark
    if (RELEASE['woorden-fr'] === TEST) {
      const tile = el();
      const shown = (lang) => (on) => on('letters') && !hiddenForLang('letters', lang, on);
      markShownBy(tile, shown('fr'));
      assert.equal(tile.dataset.testFlag, 'woorden-fr');
      markShownBy(tile, shown('nl'));
      assert.equal(tile.dataset.testFlag, undefined);
    }
    // shown by either of two 'test' flags: both named
    const [a, b] = testFlags();
    const either = el();
    markShownBy(either, (on) => on(a) || on(b));
    assert.equal(either.dataset.testFlag, `${a} ${b}`);
    // not shown at all: no mark
    const gone = el('x');
    markShownBy(gone, () => false);
    assert.equal(gone.dataset.testFlag, undefined);
    // Settings' tile takes the mark of what it presses
    const tile = el();
    copyMark(el('voorlezen'), tile);
    assert.equal(tile.dataset.testFlag, 'voorlezen');
    copyMark(el(), tile);
    assert.equal(tile.dataset.testFlag, undefined);
    // the parents' pages: a block shown because of a 'test' flag
    const block = { dataset: { release: a }, hidden: true };
    const liveBlock = { dataset: { release: live }, hidden: true };
    showReleased({ querySelectorAll: (s) => (s === '[data-release]' ? [block, liveBlock] : []) }, resolveFlags(RELEASE, true));
    assert.deepEqual([block.hidden, block.dataset.testFlag, liveBlock.hidden, liveBlock.dataset.testFlag], [false, a, false, undefined]);
  } finally {
    playersOn();
  }
});

test('TEST_ON alone turns the marks on: main.js and the parents\' pages pass the same TEST_ON that resolves the flags', () => {
  const main = read('web/js/main.js');
  assert.match(main, /^useFlags\(RELEASE_FLAGS, TEST_ON\);/m);
  assert.match(main, /^if \(TEST_ON\) acceptLook\(document\);/m);
  assert.equal((main.match(/acceptLook\(/g) || []).length, 1);
  const links = read('web/js/store-links.js');
  assert.match(links, /const testOn = testBuildOn\(TEST_BUILD, \{ host: window\.location\?\.hostname, native: inApp\(window\) \}\);/);
  assert.match(links, /useFlags\(flags, testOn\);/);
  assert.match(links, /if \(testOn\) acceptLook\(document\);/);
  // data-test-flag is written in release.js only (setMark), never by hand in a page or a game
  const hand = [];
  const walk = (dir) => {
    for (const f of execFileSync('git', ['-C', ROOT, 'ls-files', dir], { encoding: 'utf8' }).split('\n').filter(Boolean)) {
      if (!/\.(js|html|css)$/.test(f) || f === 'web/js/release.js') continue;
      if (/testFlag\s*=|data-test-flag/.test(read(f))) hand.push(f);
    }
  };
  walk('web');
  assert.deepEqual(hand, [], 'data-test-flag only through release.js');
});

test('the look lives outside web/ and is staged for the acceptance copy only', () => {
  assert.equal(existsSync(join(ROOT, 'web', MARKS_CSS)), false, 'web/css/test-marks.css must not exist');
  const css = read('tools/test-marks.css');
  assert.ok(css.includes(MARKS_MARKER));
  assert.match(css, /\[data-test-flag\]\s*\{[^}]*outline: 3px dashed/);
  assert.match(css, /content: "test: " attr\(data-test-flag\)/);
  assert.match(css, /Acceptatie \\2014  rood = nog niet live/);
  assert.match(css, /pointer-events: none/);
  assert.ok(needles().includes(MARKS_MARKER));
  // and acceptLook links it once
  const added = [];
  const doc = {
    head: { querySelectorAll: () => added, append: (l) => added.push(l) },
    createElement: () => ({}),
  };
  acceptLook(doc, 'https://bazibo-accept.pages.dev/');
  acceptLook(doc, 'https://bazibo-accept.pages.dev/');
  assert.equal(added.length, 1);
  assert.equal(added[0].href, 'https://bazibo-accept.pages.dev/css/test-marks.css');
  assert.equal(acceptLook(null), null);
});

test('production output has none of it: web/, its pages and the website copy; the acceptance copy has it and the guard catches it', () => {
  // web/ as production and the apps ship it
  assert.deepEqual(checkDir(join(ROOT, 'web')), []);
  for (const f of execFileSync('git', ['-C', ROOT, 'ls-files', 'web'], { encoding: 'utf8' }).split('\n').filter((p) => /\.(html|css|js|txt|xml)$/.test(p))) {
    const src = read(f);
    assert.ok(!src.includes(MARKS_MARKER), `${f}: carries the red marks' marker`);
    if (f.endsWith('.html')) {
      assert.doesNotMatch(src, /data-test-flag/, `${f}: a red mark in a page that ships`);
      assert.doesNotMatch(src, /test-marks\.css/, `${f}: links the red marks`);
    }
  }
  // the website's own pages as production writes them, and as the acceptance copy does
  const prod = siteFiles();
  for (const [p, html] of Object.entries(prod)) {
    assert.doesNotMatch(html, /data-test-flag|test-marks\.css/, `${p}: production`);
  }
  const accept = siteFiles({ accept: true });
  for (const [p, html] of Object.entries(accept)) if (p.endsWith('.html')) assert.match(html, /css\/test-marks\.css/, `${p}: the acceptance copy links the marks`);
  if (RELEASE['woorden-fr'] === TEST) assert.match(accept['fr/index.html'], /<span data-test-flag="woorden-fr">/);
  // the acceptance copy: the stylesheet is in, and the guard refuses it as a build that ships
  const out = mkdtempSync(join(tmpdir(), 'bazibo-marks-'));
  try {
    execFileSync('sh', [join(ROOT, 'tools/stage-accept.sh'), join(out, 'site')]);
    assert.equal(readFileSync(join(out, 'site', MARKS_CSS), 'utf8'), read('tools/test-marks.css'));
    const problems = checkDir(join(out, 'site')).join('\n');
    assert.match(problems, /red marks/);
    assert.match(problems, new RegExp(MARKS_MARKER));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
