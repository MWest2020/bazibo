// Release flags (web/js/release.js): a merged game waits for Mark's "live" without losing its code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE, released, showReleased, useFlags, isOn, resolveFlags, testFlags, TEST } from '../web/js/release.js';
import { TEST_BUILD } from '../web/js/test-build.js';
import { TEST_BUILD as TEST_BUILD_ON } from '../tools/test-build.on.js';
import { testBuildOn } from '../web/js/test-unlock.js';
import { GAMES } from '../web/js/games.js';
import { LANGS } from '../web/js/i18n.js';

const WEB = new URL('../web/', import.meta.url);

// Flags for one change shared by several games, each named here with the games it touches.
const SHARED = Object.freeze({
  eindbord: ['schaak', 'dammen', 'baghchal', 'vier', 'kamertje'], // the final board stays in sight (web/js/endboard.js)
  tafelstand: ['memory', 'vier', 'kamertje', 'dammen'], // the turn panel faces whose turn it is, two children on one tablet (web/js/tafelstand.js; #366)
  // the word games in German (#261; games.js DE_WORDS_READY: Woordzoeker first, the others as their German words come)
  'woorden-de': ['woordzoeker', 'letters', 'zweeds', 'slang', 'doolhof'],
  'woorden-de-2': ['letters', 'zweeds', 'slang', 'doolhof'],
  'woorden-fr': ['letters', 'woordzoeker', 'zweeds', 'slang', 'doolhof'],
  peuterregel: ['kralen', 'keuken'], // the toddler rule: at most one choice that does not fit in a 3-5 question (web/js/peuter.js; #366)
  'doku-meer': ['dogudoku', 'picturedoku'], // fresh puzzles after the free ones of a size (#269, web/js/random.js freeSizeDone)
  'boekenplank-gratis': ['verhalen', 'weetjes', 'uitleg', 'reis'], // the whole Boekenplank free (each meta.js isLocked; Mark, 22 Dec 2026)
  'egeltje-stekels': ['doolhof', 'codeer'], // Egeltje's spikes grow out of its back (web/games/doolhof/art.js; Code draws the same hedgehog)
  // the art polish (docs/design/art-audit.md): the games whose pictures it redraws, also through art they share
  'kunst-polish': ['kleuren', 'letters', 'memory', 'kwartet', 'legpuzzel', 'picturedoku', 'slang', 'vier', 'keuken', 'verstop', 'klok', 'winkel',
    'kermis', 'afval', 'ganzen', 'blokken', 'beweeg', 'dogudoku', 'pachisi', 'verf', 'schenken', 'tuintje'],
});
// Flags of the whole app, no game of its own, each named here with what it switches.
const APP = Object.freeze({
  'herstart-vangnet': 'the safety net when code does not come (js/herstart.js, main.js loadGame; #221)',
  'groot-scherm': 'classroom displays: the whole app larger (js/groot.js, docs/reference/large-screens.md)',
  'groot-breed': 'classroom displays without paper on both sides: tiles filling the width, larger in landscape, wider menus (js/groot.js; #310)',
  'instellingen-tegels': 'Settings as tiles, Variant A (js/settings-tiles.js; issue #326)',
  'donker-instelling': 'Licht of donker: the dark colours and the choice in Settings (js/theme.js, docs/reference/dark-mode.md)',
  kerst: 'Kerstsfeer: snow over the home screen and the menus in its weeks, Settings › Kerstsfeer (js/kerst.js, js/kerst-layer.js)',
  'kerst-rustig': 'Rustige sneeuw: on every platform the snow rests after a minute without a touch (js/kerst.js restAfterIdle; docs/reference/android-vitals.md)',
  'apparaten-vergeten': 'forget devices of a code, on the website and in the apps (js/code-devices.js, js/code-devices-ui.js; docs/reference/one-code-all-apps.md)',
  'code-andere-apps': 'where a code is and under Over Bazibo, the line that it works in several of our apps (no single app named), and on the website a button to westerweel.work/code/ (js/code-devices-ui.js; docs/reference/one-code-all-apps.md)',
  'sectie-tekenen': 'the home screen: Tekenen as a section of its own after Creatief, the sections as data (js/section-map.js LAYOUTS; Mark, 24 Dec 2026)',
  'secties-v2': 'the home screen: the eleven sections of the sections plan (js/section-map.js LAYOUTS; Mark\'s mail of 24 Dec 2026, 17:03: "Akkoord. Top!")',
  'sectie-buitenspelen': 'the home screen: Buitenspelen as a section of its own after Actie for outdoor games (js/section-map.js LAYOUTS)',
  'en-us': 'American English on an en-US device: US spelling and words, a.m. and p.m. in Klok kijken, dollars first in Winkeltje (js/en-us.js, docs/reference/en-us.md)',
  'review-vraag': 'the review card once per device after a purchase or a new code opened the full version (js/review-ask.js; docs/reference/full-version.md#the-review-card)',
  voorlezen: 'Voorlezen: a speaker button on how-to cards, play screens and menus, set behind the gate in Settings (js/voorlezen.js, js/voorlezen-ui.js)',
});

test('every flag names a game in GAMES (or <game>-<part>, home-<part> for the home screen, ouders-<part> for Settings › Voor ouders, app-<part> for the full version in the apps (#174), site-<part> for a text of the website, taal-<lang> for a language, a shared flag of several games, or a flag of the whole app), and every game without a flag is released', () => {
  const ids = new Set(GAMES.map((g) => g.id));
  const lang = (id) => /^taal-[a-z]{2}$/.test(id) && LANGS.includes(id.slice(5));
  const shared = (id) => Object.hasOwn(SHARED, id) && SHARED[id].length > 1 && SHARED[id].every((g) => ids.has(g)) && !ids.has(id);
  for (const id of Object.keys(RELEASE)) assert.ok(ids.has(id) || ids.has(id.split('-')[0]) || id.startsWith('home-') || id.startsWith('ouders-') || id.startsWith('app-') || id.startsWith('site-') || lang(id) || shared(id) || Object.hasOwn(APP, id), `RELEASE.${id} is not a game, a part of one, a part of the home screen, of Voor ouders, of the apps' full version, of the website, a language, a shared flag or one of the whole app`);
  for (const g of GAMES) if (!(g.id in RELEASE)) assert.equal(released(g.id), true, g.id);
});

test('a flag set to false hides its game; on (or no flag) shows it', () => {
  assert.equal(released('verf', { verf: false }), false);
  assert.equal(released('verf', { verf: true }), true, 'the smoke test can turn it on');
  assert.equal(released('verf', {}), true);
  assert.ok(Object.isFrozen(RELEASE));
});

test('isOn follows the page flags main.js sets (useFlags), else RELEASE', () => {
  useFlags({ ...RELEASE, 'aankleden-friend': true });
  assert.equal(isOn('aankleden-friend'), true);
  useFlags(null);
  assert.equal(isOn('aankleden-friend'), released('aankleden-friend'));
  assert.equal(isOn('treintje'), released('treintje'), 'a game without a flag is on (a kill may have switched it off)');
});

test('showReleased shows a parents-page line only for a released game', () => {
  const els = [{ dataset: { release: 'verf' }, hidden: true }, { dataset: { release: 'treintje' }, hidden: true }];
  const doc = { querySelectorAll: (sel) => (sel === '[data-release]' ? els : []) };
  assert.equal(showReleased(doc, { verf: false }), 1);
  assert.deepEqual(els.map((e) => e.hidden), [true, false]);
  assert.equal(showReleased(doc, { verf: true }), 2);
  assert.equal(showReleased(null), 0);
});

test('showReleased: a data-release-off block is what a page says while its flag is off (#174)', () => {
  const on = { dataset: { release: 'app-code-tellen' }, hidden: true };
  const off = { dataset: { releaseOff: 'app-code-tellen' }, hidden: false };
  const doc = { querySelectorAll: (sel) => (sel === '[data-release]' ? [on] : sel === '[data-release-off]' ? [off] : []) };
  showReleased(doc, { 'app-code-tellen': 'test' }); // 'test' is off where showReleased runs (no resolveFlags)
  assert.deepEqual([on.hidden, off.hidden], [true, false]);
  showReleased(doc, { 'app-code-tellen': true });
  assert.deepEqual([on.hidden, off.hidden], [false, true]);
  showReleased(doc, { 'app-code-tellen': false }); // a kill
  assert.deepEqual([on.hidden, off.hidden], [true, false]);
  // the privacy pages: each says both; the text of the flag's state ships visible, the other hidden (live since the store
  // version 1.19.2: the "on" text, so a page read without its script never says the app sends nothing)
  for (const page of ['nl/privacy/index.html', 'en/privacy/index.html']) {
    const html = readFileSync(new URL(page, WEB), 'utf8');
    const ons = html.match(/<li[^>]*data-release="app-code-tellen"[^>]*>/g) || [];
    const offs = html.match(/<li[^>]*data-release-off="app-code-tellen"[^>]*>/g) || [];
    assert.equal(ons.length, 2, page);
    assert.equal(offs.length, 1, page);
    const live = RELEASE['app-code-tellen'] === true;
    if (RELEASE['app-code-tellen'] !== false) { // false: a kill, left to store-links.js (see below)
      for (const l of live ? offs : ons) assert.match(l, /\shidden[\s>]/, `${page}: ${l}`);
      for (const l of live ? ons : offs) assert.doesNotMatch(l, /\shidden[\s>]/, `${page}: ${l}`);
    }
    for (const m of html.matchAll(/data-release(?:-off)?="([^"]+)"/g)) assert.ok(m[1] in RELEASE, `${page}: ${m[1]} is no release flag`);
    // every block: the text of its flag's state ships visible, the other hidden (read without the script, the page says
    // what players get)
    // A flag set to false (a kill: promote changes only release.js, and its unit tests must pass) is left to
    // store-links.js, which hides the text at run time.
    for (const m of html.matchAll(/<[a-z]+\b[^>]*\sdata-release(-off)?="([^"]+)"[^>]*>/g)) {
      if (RELEASE[m[2]] === false) continue;
      const shown = (RELEASE[m[2]] === true) !== !!m[1];
      assert.equal(!/\shidden[\s>]/.test(m[0]), shown, `${page}: ${m[0]}`);
    }
  }
});

test('a game hidden by its flag ships hidden on Plannen and Roadmap (no script: still hidden)', () => {
  for (const page of ['nl/plannen/index.html', 'en/roadmap/index.html']) {
    const html = readFileSync(new URL(page, WEB), 'utf8');
    for (const id of Object.keys(RELEASE)) {
      const lines = html.match(new RegExp(`<li[^>]*data-release="${id}"[^>]*>`, 'g')) || [];
      // a game waiting for its "live" has its line; a live game switched off by a kill (promote.yml)
      // may have none
      assert.ok(lines.length <= 1, `${page}: at most one line marked data-release="${id}"`);
      if (!released(id) && lines.length) assert.match(lines[0], /\shidden[\s>]/, `${page}: ${id} must ship hidden`);
    }
    assert.match(html, /store-links\.js/, `${page}: nothing runs showReleased`);
  }
});

// 'test' (Mark, 6 Dec 2026: "ik zeg niets live voor ik niets ervan zie op de accept pages"): on in
// the test builds (the acceptance site, the PR previews), never where players are.
// kleuren-foto parked (#248); ouders-instagram until the account's GoFundMe link is gone (#289); the website's
// line that the iOS app takes a code waits for Apple's approval of the version that does (#163); codeer (Code) a
// preview of 15 Dec 2026; puntjes (Verbind de puntjes) a new game of Mark's mails of 17 Dec 2026; elastiek (Elastiekjesbord) a preview of 17 Dec 2026; groei (Groeitegels) a new game of the same mail (all four live
// since 21 Dec 2026, schuif (Schuifpuzzel) since 22 Dec 2026); uitleg (Zo zit dat) the designs of 22 Dec 2026 (#513), live since Mark's "Ja, mooi!" of 22 Dec 2026;
// glijhockey (Glijhockey) the designs of 22 Dec 2026, part 2, after Mark's Aanraaktest (live since 23 Dec 2026);
// verschillen (Zoek de verschillen) Mark's mail of 23 Dec 2026 ("zoek de verschillen bouwen"; live since his "live" of 23 Dec 2026); rusttafel
// (Rusttafel) the designs of 22 Dec 2026, part 3, with the defaults of #513 (live since 26 Dec 2026).
// glijhockey-snel (Glijhockey's speeds by age) Mark's chat of 24 Dec 2026 ("hockey op bazibo moet ook een snellere versie
// hebben"; live since his "hockey live" of 24 Dec 2026); flipperkast (Flipperkast) Mark's chat of 24 Dec 2026 (live since 26 Dec 2026).
// app-code-ophalen and apparaten-vergeten (one code for all our apps, 16 Dec 2026) wait for the issuer and for Play Data
// safety and App Store App Privacy (store/forms.md).
const WAITING = ['kleuren-foto', 'app-code-ios-site', 'app-code-ophalen', 'apparaten-vergeten'];
// Live on Mark's "Alles goed zo. Mag live allemaal. Boekenplank ook leuk." (mail of 11 Dec 2026, 11:04): true,
// or false after a kill (promote.yml), never back to 'test'.
const LIVE_11_DEC = ['verhalen', 'instellingen-tegels', 'groot-scherm', 'gevoelens-ok', 'letters-45', 'woordzoeker-groter', 'tekenen-tools', 'tekenen-stempels2', 'tekenen-kleurwiel', 'tuintje-nacht', 'tuintje-merel', 'tuintje-zwemmen', 'afval-meer', 'winkel-briefjes', 'winkel-dollar'];
const PLAYER_HOSTS = ['bazibo.nl', 'www.bazibo.nl', 'mwest2020.github.io', 'localhost', 'bazibo-prod.pages.dev', ''];
const TEST_HOSTS = ['bazibo-accept.pages.dev', 'flags-x.bazibo-accept.pages.dev', '127.0.0.1'];

// (npm test also runs in the kill job on production's commit with one flag killed to false: a
// waiting part may then be false, never true)
test("the parts waiting for Mark's live are 'test': on the acceptance site and previews, not for players", () => {
  for (const f of WAITING) assert.ok(RELEASE[f] === TEST || RELEASE[f] === false, `${f}: 'test' (or false after a kill), never live yet`);
  assert.deepEqual(testFlags().sort(), Object.keys(RELEASE).filter((k) => RELEASE[k] === 'test').sort());
});

// Live on Mark's "Rest mag vannacht live" (mail of 11 Dec 2026, 13:07): Licht of donker.
const LIVE_11_DEC_NIGHT = ['donker-instelling'];
// Live on Mark's "ja, meenemen - mooi om te tonen: we listen." (mail of 11 Dec 2026, to "Zullen ze vannacht om 23:07
// mee live gaan, met 4 van de 10 nieuwe gratis?"): Kleurplaten's background and ten more pictures (#345).
const LIVE_11_DEC_KLEUREN = ['kleuren-achtergrond', 'kleuren-meer'];
// Live on Mark's "ja lage landen live en esopet live" (mail of 11 Dec 2026, 22:29): two more books on the Boekenplank.
// (verhalen-omusubi2 he did not name then; it went live on 14 Dec, below.)
const LIVE_11_DEC_BOOKS = ['verhalen-lage-landen', 'verhalen-esopet'];
// Live on Mark's "Top zo goed, mag live" (mail of 12 Dec 2026, 12:59, on the boards per age and the dot-to-dot
// lines of #359): Kamertje verhuren.
const LIVE_12_DEC_KAMERTJE = ['kamertje'];

// The apps take and count a code (#163, #174; Mark, 13 Dec 2026: "bouw maar alvast in"): true from the store
// version after his "ingevuld" (Play Data safety and App Store App Privacy filled in, store/forms.md), or false
// after a kill; never back to 'test', so no store build can quietly ship without them once declared.
const LIVE_APP_CODE = ['app-code-tellen', 'app-code-ios'];

test("the apps' code flags are on (or false after a kill); the website's iOS line never ahead of the iOS app", () => {
  for (const f of LIVE_APP_CODE) assert.ok(RELEASE[f] === true || RELEASE[f] === false, `${f}: true, or false after a kill`);
  // the website says the iOS app takes a code only after Apple approved it: never ahead of 'app-code-ios'
  if (RELEASE['app-code-ios-site'] === true) assert.equal(RELEASE['app-code-ios'], true, "app-code-ios-site on without app-code-ios");
});

// Live on Mark's "Verder mag kerst live" (mail of 13 Dec 2026, 22:28): Kerstsfeer, on bazibo.nl and in store version 1.19.2.
const LIVE_13_DEC_KERST = ['kerst'];

// Live on 14 Dec 2026, on bazibo.nl and in the store version after 1.19.2: the art polish on Mark's "top, mag live .
// kunst live" (mail of 14 Dec 2026, 12:04; #405), and De rollende rijstbal's song and part 2 on his "Live zetten"
// (reply to the digest of 14 Dec 2026; #342).
const LIVE_14_DEC = ['kunst-polish', 'verhalen-omusubi2'];

// Live on 15 Dec 2026, on Mark's "Super, mag allemaal live, maar de tafels..." (mail of 15 Dec 2026, 10:06, his reply to
// "Bazibo: 5 previews klaar op de acceptatiesite (batch 1)"): four of the five; Tafels stays 'test' (WAITING) for a game
// of its own. Mijn spelletjes (#406), Onderdelen op het beginscherm (#407), Dierenweetjes (#370), Lachspiegel (#371;
// website only, meta.webOnly, whatever the flag says).
const LIVE_15_DEC = ['home-mijn-spelletjes', 'ouders-secties', 'weetjes', 'lachspiegel'];
// Live on 15 Dec 2026, on Mark's "alles mag live" (mail of 15 Dec 2026, 15:47, his reply to "Bazibo: 13 previews klaar
// op de acceptatiesite (batch 2)"): all thirteen, Rustig stoppen (ouders-speeltijd, #417) once its hourglass (#443) was merged.
// Alleen gratis spellen (#407), Tafels' gate (#424; Tafels itself stays 'test'), fresh doku puzzles (#269), "€1 voor
// alles" (#368), Naast je rekenmethode (#418), Bubbels in the house style (#278), classroom displays wider (#310), German
// map, words and waste (#263, #261, #262), the toddler rule and Tafelstand (#366).
const LIVE_15_DEC_BATCH2 = ['ouders-speeltijd', 'ouders-gratis', 'tafels-vraag', 'doku-meer', 'site-een-euro', 'site-naast-methode', 'bubbels-stijl', 'groot-breed', 'kaart-de', 'woorden-de', 'afval-de', 'peuterregel', 'tafelstand'];

// Live on 15 Dec 2026 in the evening: Tafels with Tafelbord and Blikjes spuiten (#367) on Mark's "Leuk, maar kan het
// blikje vallen? Dan live." (the can falls since #450), French and Spanish (#445) on his "Ja, ik spreek het niet. Mag live."
const LIVE_15_DEC_EVENING = ['tafels', 'taal-fr', 'taal-es'];

// Live on 16 Dec 2026: the rest of the word games in German (#456, #457) on Mark's "woorden-de-2 live" (mail of 16 Dec 2026),
// Leeftijden for parents (#454) on his "ouders-leeftijd live" (mail of 16 Dec 2026, 10:51), Leren tekenen (#452, its
// drawings redrawn in #461) on his "ja, zet live" (16 Dec 2026), Speelplek (#369, #463) on his "Zeker goed voor nu …
// Mag live." (mail of 16 Dec 2026, 18:01).
const LIVE_16_DEC = ['woorden-de-2', 'ouders-leeftijd', 'tekenles', 'speelplek'];

// Live on 17 Dec 2026, on Mark's "go live" (his answer to the digest of 17 Dec 2026): Kralenketting's Willekeurig per
// age (#446), and Volg Bazibo op Instagram (#288) once the account's bio no longer linked a donation page ("ja, gedaan").
const LIVE_17_DEC = ['kralen-willekeurig', 'ouders-instagram'];
// Live on 21 Dec 2026, on Mark's "live, met kanttekening zie connect the dots" (mail of 21 Dec 2026, after the accept
// feedback of #500): Groeitegels, Code, Verbind de puntjes and Elastiekjesbord.
const LIVE_21_DEC = ['groei', 'codeer', 'puntjes', 'elastiek'];
// Live on 22 Dec 2026, on Mark's "Woordpuzzels idd leuk! Live . Schuifpuzzels live" (mail of 22 Dec 2026, 13:16, on
// "Bazibo op accept: Willekeurig per leeftijd + Zandtest"): Schuifpuzzel and the word puzzles' Willekeurig cards per age.
const LIVE_22_DEC = ['schuif', 'woordzoeker-willekeurig', 'zweeds-willekeurig'];
// Mark's mails of 22 Dec 2026: 19:53 on "Zo zit dat" ("Ja, mooi! en de boekenplank mag gratis."), 21:32 on the visual-fix mail ("... go live")
// Mark's mail of 23 Dec 2026, 00:59, on the second look (#522): "... De rest goed werk. Mag live." (the kneading hands and the butterfly taken out)
const LIVE_23_DEC = ['verhalen-kunst-2'];
// Mark's mail of 23 Dec 2026, 13:47, his answer to the digest ("Bazibo live: glijhockey live; willekeurig live (voor de vijf
// overige spellen); android ja"): "bazibo alles live." Glijhockey, and the Willekeurig cards per age in the five other games.
const LIVE_23_DEC_ALLES = ['glijhockey', 'verstop-willekeurig', 'doolhof-willekeurig', 'picturedoku-willekeurig', 'legpuzzel-willekeurig', 'schenken-willekeurig'];
// Mark's mail of 23 Dec 2026, ~22:10, on "Zoek de verschillen staat nu op accept": "live".
const LIVE_23_DEC_VERSCHILLEN = ['verschillen'];
// Mark's mail of 23 Dec 2026, ~22:10, on the voices (Pim the default, Nathalie as a choice): "top. dan een post en het
// optioneel maken". Voorlezen as an option: off by default for everyone, a parent turns it on.
const LIVE_23_DEC_VOORLEZEN = ['voorlezen'];
// Mark's mail of 24 Dec 2026: 09:27 "Code live"; 10:32 "... Ik denk bij For Parent (and caretakers) een tile met My code,
// dan live". The line about our other apps, Over Bazibo's block and Mijn code.
const LIVE_24_DEC_CODE = ['code-andere-apps'];
// Mark's mail of 24 Dec 2026, 23:54 CET: "hockey live". Glijhockey's speeds by age (Rustig 3-5, Wat sneller 6-7, Snel 8-10).
const LIVE_24_DEC_HOCKEY = ['glijhockey-snel'];
// Mark's mail of 25 Dec 2026, 10:31 CET, on "secties live": "Top. Mag live". The home screen in eleven sections in his
// default order, and a parent's own order of them (Voor ouders › Onderdelen op het beginscherm).
const LIVE_25_DEC_SECTIES = ['secties-v2', 'ouders-volgorde'];
// Mark's mail of 25 Dec 2026, 23:37 CET, on Rusttafel v4: "... Dat verwerken als het kan en mag live." (v5, #588), and his
// mail of 26 Dec 2026, 01:09 CET, on Flipperkast: "Ja, dit is echt heel leuk. ... Mag zeker live, met de rest."
const LIVE_26_DEC_GAMES = ['rusttafel', 'flipperkast'];
// Mark's mails of 26 Dec 2026, 21:22 and 21:24 CET, on the Groeiend plantje v2 accept mail: "Groeibeloning live. Zijn
// leuke dingen zo" / "Mag dus live." The plant or animal that grows one step per finished set (Voor ouders, on by default).
const LIVE_26_DEC_GROEIEN = ['ouders-groeien'];
// Mark's mail of 27 Dec 2026, 22:32 CET, on the farm feedback mail (Dieren voeren, Eieren rapen, Moestuin, Trekkerroute, Wie
// hoort bij wie?): feedback on Moestuin, Dieren voeren and the sounds, then "De rest is leuk en mag live." Only these three;
// voeren, moestuin and geluiden stay 'test'.
const LIVE_27_DEC_BOERDERIJ = ['eieren', 'trekker', 'wiebijwie'];
// Mark's mail of 27 Dec 2026, 22:46 CET, answering "mogen Speelplek › Boerderij en 'Spelletjes kiezen' voor ouders ook live?": "Ja, die mogen live".
// Speelplek's farm and single games on or off for parents.
const LIVE_27_DEC_BOERDERIJ_2 = ['speelplek-boerderij', 'ouders-spellen'];
// Mark's mail of 28 Dec 2026, 13:14 CET, replying to "De rustigere sneeuw werkt nu op de website, Android en iOS. Het staat
// achter een schakelaar; live op jouw woord.": "Ok live." Rustige sneeuw on every platform, only this flag.
const LIVE_28_DEC_RUSTIG = ['kerst-rustig'];
// Mark's mail of 28 Dec 2026, 19:53 CET, on the farm games: "I love the games now. After fixing feedback, they can go live."
// His feedback fixed in #647; Dieren voeren, Moestuin, Boerderijgeluiden and Eieren rapen's counting with numerals and words.
const LIVE_28_DEC_BOERDERIJ = ['voeren', 'moestuin', 'geluiden', 'eieren-cijfers'];
// Mark's mail of 28 Dec 2026, 19:24 CET, on Verhaalreis's picture books: "All-in all great work. if you fix the feeedback, pleas ego live."
// His review fixed in #650: De wolf en de zeven geitjes and Punt en de bonenstaak, on the Boekenplank ('reis' is the game's tile).
const LIVE_29_DEC_VERHAALREIS = ['reis', 'reis-boek'];
// Mark's mail of 29 Dec 2026, 23:33 CET, on the game (Tegeltjes since #663; was Stapeltjes): "Mag beide live."
const LIVE_30_DEC_TEGELTJES = ['stapeltjes'];
// Mark's mail of 30 Dec 2026, 15:23 UTC, on the game on acceptance: "Xylofoon live"
const LIVE_30_DEC_XYLOFOON = ['xylofoon'];
const LIVE_22_DEC_EVENING = ['uitleg', 'boekenplank-gratis', 'codeer-hulp', 'egeltje-stekels', 'verhalen-kunst'];

test("the parts Mark said live on 11, 12, 13, 14, 15, 16, 17, 21 and 22 Dec 2026 are true (or false after a kill)", () => {
  for (const f of [...LIVE_30_DEC_XYLOFOON, ...LIVE_30_DEC_TEGELTJES, ...LIVE_29_DEC_VERHAALREIS, ...LIVE_28_DEC_BOERDERIJ, ...LIVE_28_DEC_RUSTIG, ...LIVE_27_DEC_BOERDERIJ_2, ...LIVE_27_DEC_BOERDERIJ, ...LIVE_26_DEC_GROEIEN, ...LIVE_26_DEC_GAMES, ...LIVE_25_DEC_SECTIES, ...LIVE_24_DEC_HOCKEY, ...LIVE_24_DEC_CODE, ...LIVE_23_DEC_VOORLEZEN, ...LIVE_23_DEC_VERSCHILLEN, ...LIVE_23_DEC_ALLES, ...LIVE_23_DEC, ...LIVE_22_DEC_EVENING, ...LIVE_22_DEC, ...LIVE_21_DEC, ...LIVE_17_DEC, ...LIVE_16_DEC, ...LIVE_15_DEC_EVENING, ...LIVE_11_DEC, ...LIVE_11_DEC_NIGHT, ...LIVE_11_DEC_KLEUREN, ...LIVE_11_DEC_BOOKS, ...LIVE_12_DEC_KAMERTJE, ...LIVE_13_DEC_KERST, ...LIVE_14_DEC, ...LIVE_15_DEC, ...LIVE_15_DEC_BATCH2]) assert.ok(RELEASE[f] === true || RELEASE[f] === false, `${f}: true, or false after a kill`);
});

test("released() is false for every 'test' flag without TEST_ON, in every form main.js can get", () => {
  for (const f of testFlags()) {
    assert.equal(released(f), false, `${f} with RELEASE as it is`);
    for (const off of [false, undefined, null, 0, 1, 'true', 'yes', {}, [], () => true]) {
      assert.equal(released(f, resolveFlags(RELEASE, off)), false, `${f} with testOn ${String(off)}`);
    }
    assert.equal(released(f, resolveFlags(RELEASE, true)), true, `${f} in a test build`);
    // the smoke test turning one on (?test) still works, and only for that one
    const one = resolveFlags({ ...RELEASE, [f]: true }, false);
    assert.equal(released(f, one), true, f);
    for (const g of testFlags().filter((x) => x !== f)) assert.equal(released(g, one), false, `${g} stays off while the smoke test turns on ${f}`);
    useFlags(resolveFlags(RELEASE, false));
    assert.equal(isOn(f), false, `isOn('${f}') where players are`);
    useFlags(resolveFlags(RELEASE, true));
    assert.equal(isOn(f), true, `isOn('${f}') in a test build`);
    useFlags(null);
    assert.equal(isOn(f), false, `isOn('${f}') before main.js set the flags`);
  }
  // true and false are untouched by the resolution
  for (const [k, v] of Object.entries(RELEASE)) if (v !== TEST) for (const on of [true, false]) assert.equal(resolveFlags(RELEASE, on)[k], v, k);
  // any value but true (or no flag) is off: a typo in release.js fails closed
  for (const v of ['tset', 'Test', 1, 'true', null]) assert.equal(released('x', { x: v }), false, String(v));
  assert.equal(released('x', {}), true);
  assert.equal(released('constructor', {}), true, 'only own flags count');
});

test('TEST_ON is never true where players are: the shipped test-build.js is null, and the host is checked too', () => {
  assert.equal(TEST_BUILD, null);
  for (const host of [...PLAYER_HOSTS, ...TEST_HOSTS]) assert.equal(testBuildOn(TEST_BUILD, { host }), false, host);
  // the acceptance copy's file turns it on only on the acceptance host, never in the app
  for (const host of PLAYER_HOSTS) assert.equal(testBuildOn(TEST_BUILD_ON, { host }), false, host);
  for (const host of TEST_HOSTS) assert.equal(testBuildOn(TEST_BUILD_ON, { host }), true, host);
  assert.equal(testBuildOn(TEST_BUILD_ON, { host: 'bazibo-accept.pages.dev', native: true }), false);
  // main.js resolves the flags with TEST_ON before anything reads them
  const main = readFileSync(new URL('js/main.js', WEB), 'utf8');
  const on = main.indexOf('const TEST_ON = testBuildOn(TEST_BUILD,');
  const flags = main.indexOf('const RELEASE_FLAGS = resolveFlags(');
  assert.ok(on > 0 && flags > on, 'TEST_ON first, then RELEASE_FLAGS = resolveFlags(..., TEST_ON)');
  assert.match(main.slice(flags, main.indexOf('\n', flags)), /, TEST_ON\);$/);
  assert.ok(main.indexOf('useFlags(RELEASE_FLAGS, TEST_ON)') > flags);
});
