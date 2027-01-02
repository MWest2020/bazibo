// The shell: home screen with a tile per game, settings, the overlay card, the parental gate and
// the one purchase that opens every game. Each game lives in web/games/<id>/.
import { BRAND } from './brand.js';
import { settingsTiles } from './settings-tiles.js';
import { markSvg, wordmarkSvg } from './logo.js';
import { GAMES, OTHER_GROUP, hiddenForLang, shownHere } from './games.js';
import { RELEASE, released, useFlags, isOn, resolveFlags, markShownBy, markTest } from './release.js';
import { useLargeScreens, largeSheets, uiScale, tileScale } from './groot.js';
import { watchTheme } from './theme.js';
import { kerstOn, kerstOffered, flakeCount, cleanKerst, REST_MS } from './kerst.js';
import { homeLayout } from './home-grid.js';
import { setupSections } from './sections-ui.js';
import { setupSpeeltijd } from './speeltijd-ui.js';
import { setupVoorlezen } from './voorlezen-ui.js';
import { setupGroei } from './groeibeloning-ui.js';
import { GAMES as GROW_GAMES } from './groeibeloning.js';
import { shownSections, orderedSections, noteSwitches, applySwitches, readGamesOff, setGame } from './sections.js';
import { sectionsFor, groupOf, orderGames, flagOfSection, migrateSections, foldTargets, effectiveHidden, storeHidden, oldSections, offInLayoutOff, ALL_SECTION_IDS } from './section-map.js';
import { V2_MARKS, V2_MARKS_DARK } from './section-marks.js';
import { gameShown, useAges, agesNow } from './ages.js';
import { setupFavorites } from './home-favorites.js';
import { t, getLang, setLang, pickLang, onLangChange, translateDom, addStrings, availableLangs, LANG_FLAGS, setDeviceLangs, usRegion, EN_US_FLAG } from './i18n.js';
import { COLORS, drawBubble } from './bubble-art.js';
import * as store from './storage.js';
import * as sfx from './audio.js';
import { createUnlock, noBilling, withCodeEntry, partnerFullOn, partnerName, fullBuiltIn } from './unlock.js';
import { isNativeApp, isIosApp, storePurchaseAllowed, createNativeBilling, appCodeAllowed } from './billing-native.js';
import { enterFreeOnly, isFreeOnly, setFreeChoice } from './free-only.js';
import { createGate } from './parental-gate.js';
import { backAction } from './back.js';
import { createTransfer } from './transfer-ui.js';
import { PLAY_URL, APP_STORE_URL, INSTAGRAM_URL, inApp } from './store-links.js'; // shows the store links on the website, never in the app
import { createReviewAsk, reviewPlatform, iosSystemReview } from './review-ask.js'; // the review card after the full version opened ('review-vraag')
import { webCodeAllowed, createCodeBilling, verifyCode, takeUnlockParam, activate, deviceId, extractCode, PAY_URL, WEB_PRICE, UNLOCK_PUBLIC_KEY, MAX_INPUT } from './unlock-code.js';
import { narrowConnect, APP_ID } from './code-devices.js';
import { setupCodeDevices } from './code-devices-ui.js';
import { REVOKED } from './revoked.js';
import { TEST_BUILD } from './test-build.js'; // null in every build that ships; the acceptance copy only (tools/stage-accept.sh)
import { acceptLook, testBuildOn, withTestUnlock } from './test-unlock.js';
import { TILE_ART } from './tile-art.js'; // the tiles' pictures, made from each game's art by tools/gen-tile-art.mjs
import { LOADERS, loadCode } from './game-loaders.js'; // each game's code, loaded on demand (loadGame)
import { urlLang, setCanonical } from './seo.js';
import '../games/bubbels/strings.js';
import '../games/dogudoku/strings.js';
import '../games/picturedoku/strings.js';
import '../games/memory/strings.js';
import '../games/legpuzzel/strings.js';
import '../games/schuif/strings.js';
import '../games/stapeltjes/strings.js';
import '../games/verschillen/strings.js';
import '../games/vier/strings.js';
import '../games/dammen/strings.js';
import '../games/baghchal/strings.js';
import '../games/kamertje/strings.js';
import '../games/schaak/strings.js';
import '../games/ganzen/strings.js';
import '../games/pachisi/strings.js';
import '../games/kwartet/strings.js';
import '../games/slang/strings.js';
import '../games/kleuren/strings.js';
import '../games/tekenen/strings.js';
import '../games/tekenles/strings.js';
import { tileCanvas as tekenenTileCanvas } from '../games/tekenen/tile.js';
import '../games/klok/strings.js';
import '../games/letters/strings.js';
import '../games/verstop/strings.js';
import '../games/treintje/strings.js';
import '../games/codeer/strings.js';
import '../games/puntjes/strings.js';
import '../games/elastiek/strings.js';
import '../games/blokken/strings.js';
import '../games/glijhockey/strings.js';
import '../games/flipperkast/strings.js';
import '../games/mollen/strings.js';
import '../games/groei/strings.js';
import '../games/sps/strings.js';
import '../games/verf/strings.js';
import '../games/kralen/strings.js';
import '../games/planeten/strings.js';
import '../games/verhalen/strings.js';
import '../games/weetjes/strings.js';
import '../games/uitleg/strings.js';
import '../games/woordzoeker/strings.js';
import '../games/aankleden/strings.js';
import '../games/tuintje/strings.js';
import '../games/speelplek/strings.js';
import '../games/rusttafel/strings.js';
import '../games/zweeds/strings.js';
import '../games/kermis/strings.js';
import '../games/keuken/strings.js';
import '../games/kangoeroe/strings.js';
import '../games/tafels/strings.js';
import '../games/winkel/strings.js';
import '../games/kaart/strings.js';
import '../games/doolhof/strings.js';
import '../games/piano/strings.js';
import '../games/xylofoon/strings.js';
import '../games/drums/strings.js';
import '../games/papegaai/strings.js';
import '../games/lachspiegel/strings.js';
import '../games/disco/strings.js';
import '../games/dj/strings.js';
import '../games/afval/strings.js';
import '../games/voeren/strings.js';
import '../games/eieren/strings.js';
import '../games/moestuin/strings.js';
import '../games/trekker/strings.js';
import '../games/reis/strings.js';
import '../games/wiebijwie/strings.js';
import '../games/geluiden/strings.js';
import '../games/gevoelens/strings.js';
import '../games/schenken/strings.js';
import '../games/beweeg/strings.js';
import '../games/kleurvanger/strings.js';

const $ = (sel) => document.querySelector(sel);

// main.js runs, so every static import came: js/herstart.js's backstop (no start after 20 s) stands down
document.documentElement.dataset.boot = '1';

// The app's stylesheets (css/style.css and every game's, `data-app-styles` in index.html) are linked
// as print media, so the splash (css/splash.css) paints before them; here they become the page's
// styles, and boot waits for them (stylesIn) before the tiles are measured and shown. The splash
// covers the page until then.
const APP_STYLES = [...document.querySelectorAll('link[data-app-styles]')];
for (const link of APP_STYLES) link.media = 'all';

/** Resolves when the app's stylesheets are in, or failed (at most 15 s: never a splash for ever). The
 *  home needs them all: the games' sheets also draw their tiles' pictures (.mini-board, ...). */
function stylesIn(links = [...APP_STYLES, ...largeSheets()]) {
  // a sheet whose fetch already ended (also one that failed, whose error event has passed) is not waited for
  const ended = new Set(performance.getEntriesByType?.('resource').map((e) => e.name) || []);
  const waits = links.map((link) => {
    let ready = ended.has(link.href);
    try {
      ready = ready || !!link.sheet?.cssRules;
    } catch {
      /* not readable yet */
    }
    if (ready) return null;
    return new Promise((done) => {
      link.addEventListener('load', done, { once: true });
      link.addEventListener('error', done, { once: true });
    });
  });
  return Promise.race([Promise.all(waits), new Promise((done) => setTimeout(done, 15000))]);
}
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';

// Filled in boot(), after the save data has loaded (storage.js: Preferences in the apps).
let settings = { muted: false, lang: null };
let unlock = null; // the full version: bought in the Android/iOS app; on the website with a signed code
// A new version is ready (sw.js told us) and waits for a calm moment; codes being checked, or taken
// from the address and still to be checked, hold it back (see reloadIfUpdated at the end).
let updateReady = false;
let redeeming = 0;

// The website's code (unlock-code.js), never in the app: `#unlock=<code>` (or `?unlock=`) from the parent's mail is
// taken out of the address at once (before anything else reads it) and redeemed once the games are
// ready. In the app takeUnlockParam does nothing.
const WEB_CODE = webCodeAllowed(window);
const deepCode = takeUnlockParam(window);
// Test hook (only with ?test): the smoke test signs codes with a key of its own, never the real one,
// and puts its public key (and test revocations) here with an init script. A link cannot set these.
const TESTING = new URLSearchParams(location.search).has('test');
const unlockKey = () => (TESTING && typeof window.__baziboUnlockTestKey === 'string' ? window.__baziboUnlockTestKey : UNLOCK_PUBLIC_KEY);
// The payment link, or (only with ?test, from the smoke test's init script) a stand-in.
const payUrl = () => (TESTING && typeof window.__baziboPayUrl === 'string' ? window.__baziboPayUrl : PAY_URL);
const unlockRevoked = () => (TESTING && Array.isArray(window.__baziboUnlockTestRevoked) ? [...REVOKED, ...window.__baziboUnlockTestRevoked] : REVOKED);
// TEST_BUILD is null in every build that ships (test-build.js); tools/stage-accept.sh puts the test
// build in for the acceptance copy only, and testBuildOn also wants the acceptance host and the web.
// Worked out first: it also turns on the release flags set to 'test' (release.js).
const TEST_ON = testBuildOn(TEST_BUILD, { host: location.hostname, native: isNativeApp() });
// The partner build (partner-build.js; docs/how-to/partner-apk.md): only the partner flavour of the
// Android app carries the flag, and unlock.js honours it only inside the Android app. There the full
// version is built in and Over Bazibo names the partner it was built for (a copy that turns up
// elsewhere can be traced); nowhere else does any of this exist.
const PARTNER_FULL = partnerFullOn();
if (PARTNER_FULL) document.documentElement.classList.add('partner-full');
// The games players see (release.js): a game whose flag is off gets no tile and cannot be opened; a
// flag set to 'test' is on in the test build only (TEST_ON), off everywhere players are.
// Only with ?test the smoke test may turn a flag on with an init script (a link cannot set it).
const RELEASE_FLAGS = resolveFlags(TESTING && window.__baziboRelease && typeof window.__baziboRelease === 'object' ? { ...RELEASE, ...window.__baziboRelease } : RELEASE, TEST_ON);
useFlags(RELEASE_FLAGS, TEST_ON); // for the parts of games that check isOn() (Aankleden's prints, the friend in other games)
// The acceptance site only (TEST_ON, as the 'test' flags above): what a 'test' flag shows gets a red border and its name
// (release.js markShownBy; Mark, 18 Dec 2026: "een rode border met css ... voor geteste features, zodat we niets vergeten"),
// the page a thin red bar; the stylesheet exists in the acceptance copy only (tools/stage-accept.sh)
if (TEST_ON) acceptLook(document);
// 'kunst-polish' (Mark's mail of 11 Dec 2026: "Iets meer refined images"): the art redrawn in code checks isOn(); the
// few fixes that are CSS (art that vanished on a dark card) hang on this attribute, so with the flag off nothing changes
if (isOn('kunst-polish')) document.documentElement.dataset.kunst = 'polish';
// The app's network (#174). app-csp.js lets the app reach the one activation address, as the website
// can; while 'app-code-tellen' is off the app checks a code offline only, so here a third policy takes
// even that away again (two policies are both enforced: a later one can only narrow).
// One code for all our apps (Mark, 16 Dec 2026; code-devices.js): index.html and app-csp.js also allow the
// forget address ('apparaten-vergeten') and the store claim ('app-code-ophalen', the apps only); with a flag off
// its address is taken away here too, so nothing new is reachable (code-devices.js narrowConnect).
const APP_COUNTS = isOn('app-code-tellen');
const FORGET_ON = isOn('apparaten-vergeten');
const CLAIM_ON = isOn('app-code-ophalen');
// "Deze code werkt in meerdere apps van ons." wherever a code is shown and under Over Bazibo, and on the website a button
// "Zie welke apps" to westerweel.work's page about the code (Mark, 23 and 24 Dec 2026: "Niet 1 app noemen"; code-devices-ui.js
// otherLine, docs/reference/one-code-all-apps.md)
const OTHER_APPS_ON = isOn('code-andere-apps');
// (the partner build has its full version built in: no code, no claim, so none of the new addresses)
const NARROW = narrowConnect({ app: inApp(window), counts: APP_COUNTS, forget: FORGET_ON && !PARTNER_FULL, claim: CLAIM_ON && !PARTNER_FULL });
if (NARROW) {
  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = NARROW;
  // 'data-app-csp-offline': the app reaches nothing outside (#174, the smoke test reads it); 'data-csp-narrow': only a
  // new address of a flag that is off taken away
  meta.setAttribute(NARROW === "connect-src 'self'" ? 'data-app-csp-offline' : 'data-csp-narrow', '');
  document.head.appendChild(meta);
}
// Classroom displays (flag 'groot-scherm'; js/groot.js, css/groot.css): the whole app larger on a large screen.
// 'groot-breed' (#310): on such a display the home tiles fill the width, and in landscape everything is a bit larger and the menus wider.
useLargeScreens(isOn('groot-scherm'), document, window, isOn('groot-breed'));
// Licht of donker (flag 'donker-instelling'; js/theme.js): Licht (the default) from the first moment, the saved
// choice once the save has loaded (boot); only Automatisch follows the device. With the flag off the page stays exactly as it was. In the apps one
// console line per change says what the device and the page are (the emulator check reads it).
const theme = watchTheme({
  win: window,
  doc: document,
  on: isOn('donker-instelling'),
  save: (v) => store.saveTheme(v),
  log: inApp(window) ? (line) => console.info(line) : null,
});
// a game for the website only (Lachspiegel, meta.js webOnly) never shows in the apps, whatever its flag (games.js shownHere)
// in the order of their tiles: GAMES order, or the order of a layout of section-map.js that has one ('secties-v2')
const SHOWN = orderGames(GAMES.filter((g) => released(g.id, RELEASE_FLAGS) && shownHere(g, inApp(window))), isOn);
// The sections of the home screen and each game's section (section-map.js): GROUPS and meta.js `group`, with the layouts
// whose flags are on ('sectie-tekenen': Tekenen after Creatief; 'secties-v2': the eleven sections of the sections plan).
// Everything keyed on a game's section asks sectionOf().
const SECTIONS = sectionsFor(isOn);
const sectionOf = (game) => groupOf(game, isOn);
const NO_CACHE = { get: () => false, set() {} }; // the website trusts only a code that checks out, never a cached flag
// The link opened in a tab that already shows Bazibo only changes the #fragment (no reload). Listened
// to from the first moment, so a link that arrives while the games are still loading is not lost:
// the code is taken out of the address at once and redeemed once the home screen is up.
if (WEB_CODE) {
  window.addEventListener('hashchange', () => {
    const code = takeUnlockParam(window);
    if (code === null) return;
    redeeming += 1; // gone from the address: no update reload until it is being checked
    whenReady(() => {
      try {
        if (unlock?.kind === 'code') redeemCode(code);
      } finally {
        redeeming -= 1;
      }
    });
  });
}

// ---------- screens ----------

const showHooks = [];
let shownScreen = 'home'; // the screen in view (Kerstsfeer's snow shows on the home screen and the menus only)
const kerst = { choice: true, layer: null, loading: null }; // Kerstsfeer (flag 'kerst'): a parent's choice and the layer, once loaded

function show(name) {
  clearOpening(); // a new screen: a game still loading for the old one does not open
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === `screen-${name}`));
  $('#overlay').hidden = true; // hideOverlay's reload check waits for the hooks below (Rustig stoppen's card first)
  shownScreen = name;
  if (name === 'settings') renderSettings();
  if (name === 'about') codeDevices?.render(); // Over Bazibo's block about one code for several apps
  kerst.layer?.setScreen(name);
  for (const fn of showHooks) fn(name);
  reloadIfUpdated();
}

// Until boot() has loaded the save data, settings taps would change a default save (review of PR #3).
const starting = () => !document.documentElement.dataset.home;

const tap = () => {
  sfx.unlock();
  sfx.click();
};

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go && !starting()) {
    tap();
    show(go.dataset.go);
  }
});

// ---------- language ----------

function renderLanguage() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t('meta.title'); // the tab and search results; the static copy in index.html is the Dutch one
  $('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  $('#brand-text').textContent = BRAND.name; // the words; the drawn wordmark beside them is aria-hidden
  $('#brand-tagline').textContent = BRAND.tagline[lang];
  $('#brand-lore').textContent = BRAND.lore[lang];
  translateDom(document);
  // "€1 voor alles" under the home tiles, on the website only (#368, flag 'site-een-euro'; never in the apps: no price there)
  if (isOn('site-een-euro') && !inApp(window)) {
    let line = $('#home-one-euro');
    if (!line) {
      line = document.createElement('p');
      line.id = 'home-one-euro';
      line.className = 'site-links one-euro';
      $('#games-link').closest('.site-links').before(line);
    }
    line.textContent = t('home.oneEuro');
  }
  // the parents' pages are Dutch and English; German, French and Spanish get the English ones until they have their own
  const nl = lang === 'nl';
  const privacy = nl ? 'nl/privacy/index.html' : 'en/privacy/index.html';
  $('#privacy-link').href = privacy;
  $('#about-privacy').href = privacy; // Over Bazibo links the same page
  renderPartnerLine();
  $('#terms-link').href = nl ? 'nl/voorwaarden/index.html' : 'en/terms/index.html';
  $('#roadmap-link').href = nl ? 'nl/plannen/index.html' : 'en/roadmap/index.html';
  $('#help-link').href = nl ? 'nl/vragen/index.html' : 'en/help/index.html';
  $('#games-link').href = nl ? 'nl/spellen/' : 'en/games/'; // the website's own pages (website only, data-web-only)
  $('#teachers-link').href = nl ? 'nl/leerkrachten/' : 'en/teachers/';
  for (const b of document.querySelectorAll('[data-lang]')) {
    b.hidden = !availableLangs().includes(b.dataset.lang); // Deutsch, Français, Español, Čeština, Svenska, Türkçe, Українська only while their flag is on (release.js 'taal-de', 'taal-fr', 'taal-es', 'taal-cs', 'taal-sv', 'taal-tr', 'taal-uk')
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    // the red mark where a language is shown by a 'test' flag (acceptance, the separate preview); English on an en-US
    // device is American English while 'en-us' is 'test' (web/js/en-us.js)
    markTest(b, b.dataset.lang === 'en' && usRegion() ? EN_US_FLAG : LANG_FLAGS[b.dataset.lang]);
  }
  showTilesForLang();
}
onLangChange(renderLanguage);
setCanonical(document, location.search); // bazibo.nl, with ?lang= when the address has it (js/seo.js)
// the logo, drawn once: the cut-paper b and the drawn name (web/js/logo.js, from design/brand/logo/)
$('#brand-mark').innerHTML = markSvg();
$('#brand-word').innerHTML = wordmarkSvg();

document.querySelectorAll('[data-lang]').forEach((b) =>
  b.addEventListener('click', () => {
    if (starting()) return;
    tap();
    if (!availableLangs().includes(b.dataset.lang)) return; // Deutsch only while German is on
    settings.lang = b.dataset.lang;
    store.saveSettings(settings);
    setLang(settings.lang);
    renderSettings();
  }),
);

// ---------- sound ----------

const soundListeners = new Set();

function setMuted(muted) {
  settings.muted = !!muted;
  sfx.setMuted(settings.muted);
  store.saveSettings(settings);
  for (const fn of soundListeners) fn(settings.muted);
}

document.querySelectorAll('[data-sound]').forEach((b) =>
  b.addEventListener('click', () => {
    if (starting()) return;
    sfx.unlock();
    setMuted(b.dataset.sound === 'off');
    renderSettings();
    sfx.click();
  }),
);

// ---------- licht of donker (flag 'donker-instelling', js/theme.js) ----------

$('#setting-theme').hidden = !isOn('donker-instelling');
document.querySelectorAll('[data-theme-choice]').forEach((b) =>
  b.addEventListener('click', () => {
    if (starting()) return;
    tap();
    theme.set(b.dataset.themeChoice);
    renderSettings();
  }),
);

// ---------- Kerstsfeer (flag 'kerst', js/kerst.js) ----------

// The layer (js/kerst-layer.js) is imported only while kerstOn() says yes: the flag on, today in the
// window (the device's own date; with ?test the smoke test may set one, a link cannot) and not switched
// off by a parent in Settings (kept in the save on this device only). Looked at again at boot, on a choice
// in Settings and when the page comes back into view (a day may have passed).
const kerstDate = () => (TESTING && typeof window.__baziboKerstDate === 'string' ? new Date(window.__baziboKerstDate) : new Date());
const reducedMotion = () => {
  try {
    return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};
const kerstFlakes = () =>
  flakeCount({ reduced: reducedMotion(), memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency, width: Math.max(window.innerWidth || 0, 1) });
// 'kerst-rustig' (docs/reference/android-vitals.md): on every platform (Mark, mail of 28 Dec 2026: "Op elk platform.")
// the snow rests after REST_MS without a touch, so nothing redraws the screen for it while nobody plays (on Android
// the Adreno GPU driver crashed in that drawing); the smoke test sets a short rest with ?test (__baziboKerstRestMs)
const kerstRestMs = () => {
  if (!isOn('kerst-rustig')) return 0;
  if (TESTING && typeof window.__baziboKerstRestMs === 'number') return window.__baziboKerstRestMs;
  return REST_MS;
};
function renderKerst() {
  const date = kerstDate();
  $('#setting-kerst').hidden = !kerstOffered({ flag: isOn('kerst'), date });
  markTest($('#setting-kerst'), 'kerst-rustig'); // the acceptance site's red mark: Kerstsfeer rests in the Android app
  const on = kerstOn({ flag: isOn('kerst'), date, choice: kerst.choice });
  if (!on) {
    kerst.layer?.unmount();
    kerst.layer = null;
    return;
  }
  if (kerst.layer || kerst.loading) return;
  kerst.loading = import('./kerst-layer.js')
    .then((m) => {
      // switched off (or out of the window) while it loaded: nothing to put up
      if (!kerstOn({ flag: isOn('kerst'), date: kerstDate(), choice: kerst.choice }) || kerst.layer) return;
      kerst.layer = m.mountKerst({ doc: document, win: window, count: kerstFlakes(), screen: shownScreen, restMs: kerstRestMs() });
    })
    .catch(() => {}) // a missing layer never stops the app
    .finally(() => {
      kerst.loading = null;
    });
}
document.querySelectorAll('[data-kerst]').forEach((b) =>
  b.addEventListener('click', () => {
    if (starting()) return;
    tap();
    kerst.choice = b.dataset.kerst === 'on';
    store.saveKerst(kerst.choice);
    renderKerst();
    renderSettings();
  }),
);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !starting()) renderKerst();
});
try {
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => kerst.layer?.setCount(kerstFlakes()));
} catch {
  /* an older WebView: the count of the start stays (CSS still stops the snow with reduced motion) */
}

/** The website's price as the language writes it: "€1", in German, French and Spanish "1 €". */
const webPrice = () => (['de', 'fr', 'es', 'cs', 'sv', 'tr', 'uk'].includes(getLang()) ? WEB_PRICE.replace(/^€\s?([\d.,]+)$/, '$1\u00a0€') : WEB_PRICE);

// ---------- the partner build (partner-build.js; docs/how-to/partner-apk.md) ----------

// PARTNER_FULL is worked out above, next to TEST_ON.

/** The line at the foot of Over Bazibo in the partner build, made here, never in index.html. */
function renderPartnerLine() {
  if (!PARTNER_FULL) return;
  let p = $('#about-partner');
  if (!p) {
    p = document.createElement('p');
    p.id = 'about-partner';
    p.className = 'about-partner';
    $('#screen-about .about-links').after(p);
  }
  const name = partnerName();
  p.textContent = name ? t('about.partnerFor', { name }) : t('about.partner');
}

// ---------- settings ----------

let renderTiles = null; // Settings as tiles, when 'instellingen-tegels' is on (below)

// The whole Boekenplank free (flag 'boekenplank-gratis'; Mark's mail of 22 Dec 2026, 19:53: "de boekenplank mag gratis"):
// Settings' full-version status and the offer opened from Settings add one line, until the full version is open.
const booksFreeLine = () => (isOn('boekenplank-gratis') && !unlock.owned ? ` ${t('offer.booksFree')}` : '');

function renderSettings() {
  if (!unlock) return; // still loading the save data
  for (const b of document.querySelectorAll('[data-sound]')) b.setAttribute('aria-pressed', String((b.dataset.sound === 'off') === settings.muted));
  for (const b of document.querySelectorAll('[data-theme-choice]')) b.setAttribute('aria-pressed', String(b.dataset.themeChoice === theme.get()));
  for (const b of document.querySelectorAll('[data-kerst]')) b.setAttribute('aria-pressed', String((b.dataset.kerst === 'on') === kerst.choice));
  $('#full-status').textContent = (unlock.testUnlocked ? t('testBuild.badge') : unlock.owned ? t('settings.fullOwned') : unlock.available ? t('settings.fullApp') : t('settings.fullWeb')) + booksFreeLine(); // the website's code is "available" too
  $('#btn-full').hidden = unlock.owned;
  // an app that sells nothing (the iOS app with its App Store purchase off) has no full-version setting at all
  $('#btn-full').closest('.setting').hidden = (isNativeApp() && !unlock.available && !unlock.owned) || unlock.builtIn; // the partner build: nothing to buy
  if (unlock.kind === 'code') codeButton().hidden = unlock.owned;
  if (unlock.codeEntry) appCodeButton().hidden = unlock.owned;
  codeDevices?.render();
  renderTiles?.();
}

// ---------- the test build (bazibo-accept.pages.dev and the PR previews only) ----------

// TEST_ON is worked out above, before the release flags.
if (TEST_ON) addStrings(TEST_BUILD.strings); // its words come with it: a build that ships has none

// A badge under the home screen and in Settings, so nobody takes this for bazibo.nl, and in Settings
// a toggle that locks the full version again to test the offer and the purchase (until a reload).
// Built here, never in index.html.
function showTestBuild() {
  const badge = (id) => {
    const p = document.createElement('p');
    p.id = id;
    p.className = 'test-badge';
    return p;
  };
  $('#made-by-home').closest('.made-by').before(badge('test-badge-home'));
  const box = document.createElement('div');
  box.id = 'test-setting';
  box.className = 'setting test-setting';
  box.innerHTML = `<h3 id="test-title"></h3><p id="test-text" class="setting-text"></p>
    <div class="seg" role="group" aria-labelledby="test-title">
      <button type="button" class="seg-btn" data-test-unlock="on"></button>
      <button type="button" class="seg-btn" data-test-unlock="off"></button>
    </div>`;
  box.prepend(badge('test-badge-settings'));
  $('#screen-settings .settings-scroll').prepend(box);
  for (const b of box.querySelectorAll('[data-test-unlock]')) {
    b.addEventListener('click', () => {
      unlock.setTestUnlocked(b.dataset.testUnlock === 'on');
      renderTestBuild();
      renderSettings();
      sfx.unlock();
      sfx.click();
    });
  }
  onLangChange(renderTestBuild);
  renderTestBuild();
}

function renderTestBuild() {
  const on = unlock.testUnlocked;
  for (const id of ['#test-badge-home', '#test-badge-settings']) $(id).textContent = t(on ? 'testBuild.badge' : 'testBuild.badgeLocked');
  $('#test-title').textContent = t('testBuild.title');
  $('#test-text').textContent = t('testBuild.text');
  for (const b of document.querySelectorAll('[data-test-unlock]')) {
    b.textContent = t(b.dataset.testUnlock === 'on' ? 'testBuild.on' : 'testBuild.off');
    b.setAttribute('aria-pressed', String((b.dataset.testUnlock === 'on') === on));
  }
}

// The apps with code entry (unlock.codeEntry: Android; iOS with 'app-code-ios', #163): a parent who
// already has a Bazibo code enters it here, behind the gate, under the full-version card. Built here,
// never in index.html, so the website carries none of it. No price and no way to buy it: that would
// steer away from the store's own purchase (Play's Payments policy, Apple's 3.1.1).
function appCodeButton() {
  let b = $('#btn-app-code');
  if (!b) {
    b = document.createElement('button');
    b.id = 'btn-app-code';
    b.type = 'button';
    b.className = 'btn secondary wide';
    b.addEventListener('click', () => {
      if (starting()) return;
      tap();
      askParent(() => askAppCode());
    });
    $('#btn-full').after(b);
  }
  b.textContent = t('appCode.link');
  return b;
}

// The website only: a parent with a code from the mail (on another device, or before any lock was
// tapped) finds the way in here too, behind the gate. Built here, never in index.html, so the app
// carries none of it.
function codeButton() {
  let b = $('#btn-code');
  if (!b) {
    b = document.createElement('button');
    b.id = 'btn-code';
    b.type = 'button';
    b.className = 'btn secondary wide';
    b.addEventListener('click', () => {
      if (starting()) return;
      tap();
      askParent(() => askCode());
    });
    $('#btn-full').after(b);
  }
  b.textContent = t('settings.haveCode');
  return b;
}
$('#btn-full').addEventListener('click', () => {
  tap();
  offerUnlock('', { fromSettings: true }); // a parent in Settings may buy also with Alleen gratis spellen on
});
// Voortgang overzetten changes the save, so a parent opens it (the same gate as buying)
$('#btn-transfer').addEventListener('click', () => {
  if (starting()) return;
  tap();
  askParent(() => show('transfer'));
});

// The Google Play and App Store links under the home tiles (website only, see store-links.js) leave
// the game, so a parent opens them: the same gate as buying. They stay real links for keyboards and
// screen readers.
for (const [sel, url] of [['#store-play', PLAY_URL], ['#store-apple', APP_STORE_URL]]) {
  $(sel).addEventListener('click', (e) => {
    e.preventDefault();
    if (starting()) return;
    tap();
    askParent(() => {
      hideOverlay();
      const w = window.open(url, '_blank');
      if (w) w.opener = null;
      else location.href = url; // a blocked new tab: go there in this one
    });
  });
  // A middle click or a long press ("open in new tab", Android Chrome) would pass the gate: no menu.
  for (const ev of ['auxclick', 'contextmenu']) {
    $(sel).addEventListener(ev, (e) => e.preventDefault());
  }
}

// "© 2026 westerweel.work" at the foot of the home screen and of Settings (Mark, 4 Dec 2026) leaves
// the game, so a parent opens it: the same gate as the store link. A button, not a link: the apps
// show no bare link out of the app (kids' store rules; smoke part ios_store). In the app the address is opened
// as a top-level navigation, which Capacitor hands to the system browser (Android: an ACTION_VIEW
// intent; iOS: Safari); on the website in a new tab without an opener.
const MAKER_URL = 'https://westerweel.work';
// the page about the one code for all our apps ('code-andere-apps'): Dutch for Dutch, English for every other language
const CODE_PAGE_URL = () => (getLang() === 'nl' ? 'https://westerweel.work/code/' : 'https://westerweel.work/en/code/');
function openOutside(url) {
  if (inApp(window)) {
    location.href = url;
    return;
  }
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else location.href = url; // a blocked new tab: go there in this one
}
for (const id of ['#made-by-home', '#made-by-settings']) {
  $(id).addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => {
      hideOverlay();
      openOutside(MAKER_URL);
    });
  });
}

// Settings › Voor ouders: "Volg Bazibo op Instagram" (Mark, 9 Dec 2026; flag 'ouders-instagram'). The same way
// out as the maker's line: a button, the parental gate, then the system browser or the Instagram app
// (in the app a top-level navigation, which Capacitor hands to the system: Android an ACTION_VIEW
// intent, iOS UIApplication open; on the website a new tab without an opener, the page's
// no-referrer policy sends no referrer). Nothing of Instagram is loaded before that, nothing counts the tap.
$('#setting-parents').hidden = !isOn('ouders-instagram');

// Settings as tiles (flag 'instellingen-tegels', Mark's "Variant A" of 10 Dec 2026, issue #326): every tile
// presses the button or link Settings already has, so the parental gate stays exactly where it was
if (isOn('instellingen-tegels')) {
  renderTiles = settingsTiles($('#screen-settings .settings-scroll'), {
    $,
    t,
    brandName: BRAND.name,
    owned: () => $('#btn-full').hidden,
    showStatus: () => showOverlay({ title: t('settings.full'), text: $('#full-status').textContent, buttons: [[t('common.ok'), 'big primary', hideOverlay]] }),
  });
  onLangChange(() => renderTiles());
}
$('#btn-instagram').addEventListener('click', () => {
  if (starting()) return;
  tap();
  askParent(() => {
    hideOverlay();
    openOutside(INSTAGRAM_URL);
  });
});

// ---------- home tiles ----------

/** A tile's picture box, or a loose one when the game has no tile: a game whose release flag is off
 *  (release.js) has none, and any game may be switched off in production at once (promote.yml
 *  `kill`), so no drawing may assume its tile is there (tests/release.test.js checks main.js). */
function tileArt(id, tag = 'span') {
  return $(`#tile-${id} .tile-art`) || document.createElement(tag);
}

// Boekenplank's mark: three books on a shelf, in the brand's purple with a scrap's ochre and pink (the
// section is no game group of the logo's ring, so it has no b of its own). Presentation attributes only.
const SHELF_MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
  '<rect x="16" y="22" width="18" height="58" rx="3" fill="#4f43c4"/><rect x="16" y="34" width="18" height="5" fill="#fbf7f0"/>' +
  '<rect x="37" y="32" width="15" height="48" rx="3" fill="#b97f0a"/>' +
  '<path d="M57 79L68 30.5Q69 28 71.5 28.6L80 30.6Q82.4 31.2 81.8 33.8L71 81.5Z" fill="#c8508a"/>' +
  '<rect x="8" y="80" width="80" height="8" rx="3" fill="#382e9c"/></svg>';

// Tekenen's mark (flag 'sectie-tekenen', section-map.js): the sections plan's pencil cut in three pieces, cream on the
// creative family's pink scrap (docs/design/mockups-2026-12-sections/design.json, tests/brand.test.js holds it to that);
// no b of its own, as Boekenplank. Presentation attributes only.
const PENCIL_MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
  '<path d="M7.5 10.5L41 5L90.5 8L89 36L92.5 89L60 92L9 90L5.5 58Z" fill="#c8508a"/>' +
  '<path d="M19.5 79L41 69.5L27 56.5Z" fill="#fbf7f0"/>' +
  '<path d="M19.5 79L29 75L22.5 69Z" fill="#c8508a"/>' +
  '<path d="M43.5 67L29.5 54L54.5 27L68.5 40Z" fill="#fbf7f0"/>' +
  '<path d="M71.5 36.8L57.5 24L66 15L80 28Z" fill="#fbf7f0"/></svg>';
// Buitenspelen's mark (flag 'sectie-buitenspelen', section-map.js): sunlit outdoor meadow scrap with a sun and leaf
// cut out in cream, matching section-marks.js's cut-paper style. Presentation attributes only.
const BUITEN_MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' +
  '<path d="M8 10L51 6L90 10.5L92 52L87.5 90L45 92L9.5 87.5L6 49Z" fill="#2e8540"/>' +
  '<circle cx="34" cy="34" r="13" fill="#fbf7f0"/>' +
  '<path d="M34 12V17M34 51V56M12 34H17M51 34H56M19 19L23 23M45 45L49 49M49 19L45 23M23 45L19 49" fill="none" stroke="#fbf7f0" stroke-width="4.4" stroke-linecap="round"/>' +
  '<path d="M40 78C40 52 56 36 82 36C82 62 66 80 42 80Z" fill="#fbf7f0"/>' +
  '<path d="M40 80L71 49" fill="none" stroke="#2e8540" stroke-width="4.2" stroke-linecap="round"/></svg>';
// the marks of the sections that are no group of the logo's ring; the others have the b on their scrap (logo.js markSvg)
const SECTION_MARKS = { books: SHELF_MARK, tekenen: PENCIL_MARK, buiten: BUITEN_MARK };
// 'secties-v2' (section-map.js): every section its own cut-paper mark (section-marks.js, the sections plan's design.json),
// Boekenplank's with a lighter scrap in the dark look; the b on a scrap stays the brand's mark (header, icon)
const V2_ON = isOn('secties-v2');
const markOfSection = (id) => {
  if (V2_ON && V2_MARKS[id]) return V2_MARKS_DARK[id] ? `<span class="mark-light">${V2_MARKS[id]}</span><span class="mark-dark">${V2_MARKS_DARK[id]}</span>` : V2_MARKS[id];
  return SECTION_MARKS[id] || markSvg(id);
};

/** The tiles of one game: one, or for a game with books (Verhalen's `shelves`, its meta.js) one per book whose
 *  release flag is on and none for the game itself (Mark, 11 Dec 2026: "er moeten dus meerdere boeken komen. From
 *  the world is een boek, from the low lands is een boek. Esopet is een boek"). A book never shows a lock: a
 *  story behind the full version is locked inside its book, as every locked choice is in a menu. */
function tilesOf(game) {
  if (!game.shelves) return [{ game, book: null }];
  return game.booksShown(isOn).map((book) => ({ game, book })); // only a flag that is `true` (meta.js booksShown)
}

// each tile's place in the order it was built (a tile lent to another section by foldTiles goes back to it)
const TILE_POS = new Map();
/** One section per group (SECTIONS: GROUPS in games.js with section-map.js's layouts) with its games' tiles, in GAMES order. The art is
 *  drawn into each `.tile-art` later (drawTileArt and friends); the texts come from translateDom. */
function buildTiles() {
  const box = $('#tile-groups');
  // a game whose group is not in SECTIONS still gets a tile, in an "Overig" section at the end
  const known = new Set(SECTIONS.map((g) => g.id));
  const lost = SHOWN.filter((g) => !known.has(sectionOf(g)));
  for (const g of lost) console.error(`home: game ${g.id} has an unknown group ${JSON.stringify(sectionOf(g))}; shown under ${OTHER_GROUP.id}`);
  for (const group of [...SECTIONS, OTHER_GROUP]) {
    const list = group === OTHER_GROUP ? lost : SHOWN.filter((g) => sectionOf(g) === group.id);
    if (!list.length) continue;
    const section = document.createElement('section');
    section.className = 'tile-group';
    section.dataset.group = group.id;
    // acceptance only: the red mark of a section that is there because of a 'test' flag (section-map.js)
    markTest(section, flagOfSection(group.id));
    const head = document.createElement('h2');
    head.className = 'group-name';
    head.id = `group-${group.id}`;
    head.dataset.i18n = group.titleKey;
    head.textContent = t(group.titleKey);
    // the section's name beside its own mark: the b on this group's scrap (design/brand/logo/mark-<group>.svg);
    // Boekenplank and Tekenen, no groups of the logo's ring, have their own (SECTION_MARKS)
    const top = document.createElement('div');
    top.className = 'group-head';
    if (group !== OTHER_GROUP) {
      const mark = document.createElement('span');
      mark.className = 'group-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = markOfSection(group.id);
      top.append(mark);
    }
    top.append(head);
    const tiles = document.createElement('div');
    tiles.className = 'tiles';
    tiles.setAttribute('role', 'group');
    tiles.setAttribute('aria-labelledby', head.id);
    for (const { game, book } of list.flatMap(tilesOf)) {
      const tile = document.createElement('button');
      TILE_POS.set(tile, TILE_POS.size);
      tile.id = book ? `tile-${game.id}-${book.id}` : `tile-${game.id}`;
      tile.className = game.status !== 'ready' ? 'tile soon' : book ? 'tile book' : 'tile';
      tile.type = 'button';
      tile.dataset.game = game.id;
      if (book) tile.dataset.book = book.id;
      // Bubbels paints its bubbles on a canvas; the other games put their own drawing in a span
      const art = document.createElement(game.id === 'bubbels' ? 'canvas' : 'span');
      // 160 px for its 88 CSS px; on a classroom display (js/groot.js) as many as it is shown at (with
      // 'groot-breed' the tiles grow too: tileScale)
      if (art instanceof HTMLCanvasElement) art.width = art.height = uiScale() > 1 ? Math.ceil(88 * tileScale() * Math.min(window.devicePixelRatio || 1, 2)) : 160;
      art.className = 'tile-art';
      art.setAttribute('aria-hidden', 'true');
      if (book) art.innerHTML = TILE_ART[`${game.id}-${book.id}`] || '';
      const name = document.createElement('span');
      name.className = 'tile-name';
      const nameKey = book ? `${game.id}.shelf.${book.id}` : game.titleKey;
      name.dataset.i18n = nameKey;
      name.textContent = t(nameKey);
      tile.append(art, name);
      if (game.subKey && !book) {
        // a small second line under the name (Pachisi: "the original game from India")
        const sub = document.createElement('span');
        sub.className = 'tile-sub';
        sub.dataset.i18n = game.subKey;
        sub.textContent = t(game.subKey);
        tile.append(sub);
      }
      tiles.append(tile);
    }
    section.append(top, tiles);
    box.append(section);
  }
}
buildTiles();

/** Balanced rows in every section (home-grid.js): 8 tiles where 7 fit are 2 rows of 4, never 7 and
 *  one alone, and every section as wide as the widest. The sizes come from style.css (--tile-min,
 *  --tile-max, --tile-gap, --group-pad, max-width per screen size); this sets --cols and --tracks
 *  per section, --tile and --groups-w on the box. Again on every resize (and when the home screen
 *  shows), because the media queries change those sizes. */
function layoutTiles() {
  const box = $('#tile-groups');
  const screen = $('#screen-home');
  if (!screen.clientWidth) return; // hidden: the observer calls again when it shows
  // a length as px; on a large screen (css/groot.css) a custom property is calc(… * var(--bz-ui)), which a probe resolves
  const px = (el, prop) => {
    const v = getComputedStyle(el).getPropertyValue(prop).trim();
    if (!v.startsWith('calc(')) return parseFloat(v) || 0;
    const probe = document.createElement('div');
    probe.style.cssText = `position:absolute;visibility:hidden;width:${v}`;
    el.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  if (!px(box, '--tile-min')) return; // style.css not in yet (boot calls again once it is: stylesIn)
  const inner = box.parentElement;
  // the real width, not clientWidth's rounded one: a phone 392.73 px wide must not get half a pixel too much
  const room = Math.floor(screen.getBoundingClientRect().width - (screen.offsetWidth - screen.clientWidth)) - px(screen, 'padding-left') - px(screen, 'padding-right') - px(inner, 'padding-left') - px(inner, 'padding-right');
  const max = px(box, 'max-width') || Infinity;
  const rawMax = getComputedStyle(box).getPropertyValue('--tile-max').trim();
  const tileMax = rawMax.startsWith('calc(') ? px(box, '--tile-max') : parseFloat(rawMax); // "none" on phones: the tiles fill the row
  const groups = [...box.querySelectorAll('.tile-group:not([hidden]) .tiles')];
  const shown = (g) => [...g.children].filter((tile) => !tile.hidden); // a word game hidden for the language takes no place
  const lay = homeLayout(groups.map((g) => shown(g).length), {
    width: Math.min(room, max),
    tileMin: px(box, '--tile-min'),
    tileMax: Number.isFinite(tileMax) ? tileMax : Infinity,
    gap: px(box, '--tile-gap'),
    pad: px(box, '--group-pad'),
    grow: document.documentElement.classList.contains('groot-breed'),
  });
  box.style.setProperty('--tile', `${lay.tile}px`);
  // 'groot-breed': the drawing and the name grow with the tile (style.css); 1 when the tiles stand at --tile-min
  if (document.documentElement.classList.contains('groot-breed')) box.style.setProperty('--art-k', String(Math.max(1, lay.tile / px(box, '--tile-min')).toFixed(3)));
  else box.style.removeProperty('--art-k');
  box.style.setProperty('--groups-w', `${lay.groupsWidth}px`);
  groups.forEach((g, i) => {
    const { cols, shortStarts } = lay.sections[i];
    g.style.setProperty('--cols', cols);
    g.style.setProperty('--tracks', cols * 2);
    // a row one tile shorter stands centred (half-width tracks, see .tiles.brick in style.css)
    g.classList.toggle('brick', shortStarts.length > 0);
    for (const tile of g.children) if (tile.hidden) tile.classList.remove('row-in');
    shown(g).forEach((tile, k) => tile.classList.toggle('row-in', shortStarts.includes(k)));
  });
}
layoutTiles();
new ResizeObserver(layoutTiles).observe($('#screen-home'));

/** The word games have no tile while the app speaks a language they have no words in yet (German,
 *  step 1: games.js `hiddenForLang`); a section left empty hides too. The tile stays in the page,
 *  hidden, so its picture is kept for when the language changes back. */
function showTilesForLang() {
  const lang = getLang();
  let changed = false;
  gamesOffIgnored = false;
  if (agesOn()) useAges(store.loadAges()); // read from the save every time (a save read late is the truth at once)
  for (const tile of document.querySelectorAll('#tile-groups .tile')) {
    const hide = hiddenForLang(tile.dataset.game, lang) || ageOff(tile.dataset.game) || testOff(tile.dataset.game) || keptOff(tile.dataset.game) || gameOff(tile.dataset.game);
    if (tile.hidden !== hide) changed = true;
    tile.hidden = hide;
    // acceptance only: the red mark of a tile that is there because of a 'test' flag (its game's, or a language's words)
    markShownBy(tile, (on) => on(tile.dataset.game) && !hiddenForLang(tile.dataset.game, lang, on));
  }
  if (foldTiles()) changed = true;
  // Onderdelen op het beginscherm (flag 'ouders-secties'): a section a parent switched off hides too
  const on = sectionsUi ? shownSections(presentSections(), sectionsUi.hidden()) : null;
  for (const section of document.querySelectorAll('#tile-groups .tile-group')) {
    const off = !!on && GROUP_IDS.has(section.dataset.group) && !on.includes(section.dataset.group);
    if (section.hidden !== (off || !section.querySelector('.tile:not([hidden])'))) changed = true;
    section.hidden = off || !section.querySelector('.tile:not([hidden])');
  }
  // never an empty home screen because of single games switched off (the review of #603: the last section's games all
  // off, or the ages or the language leaving only games that are off): then they show for now, like shownSections
  if (!gamesOffIgnored && GAMES_FLAG_ON() && !document.querySelector('#tile-groups .tile-group:not(.fav-group):not([hidden]) .tile:not([hidden])') && readGamesOff(store.loadGamesOff()).length) {
    gamesOffIgnored = true;
    for (const tile of document.querySelectorAll('#tile-groups .tile')) tile.hidden = hiddenForLang(tile.dataset.game, lang) || ageOff(tile.dataset.game) || testOff(tile.dataset.game) || keptOff(tile.dataset.game);
    for (const section of document.querySelectorAll('#tile-groups .tile-group')) {
      const off = !!on && GROUP_IDS.has(section.dataset.group) && !on.includes(section.dataset.group);
      section.hidden = off || !section.querySelector('.tile:not([hidden])');
    }
    changed = true;
  }
  if (orderHome()) changed = true;
  if (favorites) favorites.render(); // Mijn spelletjes again: its copies follow the tiles on the home screen (not those of a section that is off)
  else if (changed) layoutTiles();
}
/** The sections plan's fold rule (section-map.js foldTargets, a section's `fold` in LAYOUTS): a section with fewer than
 *  FOLD_MIN tiles showing now (the language, the ages a parent chose) lends its tiles to its fold section, whose heading
 *  they then stand under; they go back as soon as there are enough again. Whether anything moved. */
function foldTiles() {
  const box = $('#tile-groups');
  const tilesOf = (id) => box.querySelector(`.tile-group:not(.fav-group)[data-group="${id}"] .tiles`);
  const before = [...box.querySelectorAll('.tile[data-fold-home]')].map((tile) => tile.id).join();
  // every lent tile home first, in its own place
  const homes = new Set();
  for (const tile of box.querySelectorAll('.tile[data-fold-home]')) {
    homes.add(tile.dataset.foldHome);
    tilesOf(tile.dataset.foldHome)?.append(tile);
    delete tile.dataset.foldHome;
  }
  for (const id of homes) {
    const tiles = tilesOf(id);
    if (tiles) tiles.append(...[...tiles.children].sort((a, b) => (TILE_POS.get(a) ?? 0) - (TILE_POS.get(b) ?? 0)));
  }
  // the tiles the language and the ages leave (a game kept hidden by a parent's "off" still counts: a parent's choice
  // never makes a section fold away, e.g. Dit ben ik with Creatief off into a Vrij spelen that is off too)
  const counts = {};
  const lang = getLang();
  for (const g of SECTIONS) if (tilesOf(g.id)) counts[g.id] = [...tilesOf(g.id).querySelectorAll('.tile')].filter((tile) => !tileGone(tile.dataset.game, lang)).length;
  // also into a section a parent switched off: the tiles are then off with it (foldTargets)
  const shown = sectionsUi ? shownSections(presentSections(), sectionsUi.hidden()) : null;
  const into = foldTargets(counts, isOn);
  for (const [from, to] of Object.entries(into)) {
    if (shown && !shown.includes(from)) continue; // a section a parent switched off lends nothing: its tiles stay hidden
    for (const tile of [...tilesOf(from).children]) {
      tile.dataset.foldHome = from;
      tilesOf(to).append(tile);
    }
  }
  return [...box.querySelectorAll('.tile[data-fold-home]')].map((tile) => tile.id).join() !== before;
}
/** Volgorde (flag 'ouders-volgorde', shown with 'ouders-secties'): the sections of the home screen in the order a parent
 *  chose (sections.js orderedSections); Mijn spelletjes stays on top, Overig at the end. Whether anything moved. */
function orderHome() {
  if (!sectionsUi?.order) return false;
  const box = $('#tile-groups');
  const all = [...box.children].filter((el) => el.classList.contains('tile-group') && !el.classList.contains('fav-group'));
  const built = SECTIONS.map((g) => g.id).filter((id) => all.some((el) => el.dataset.group === id));
  const want = orderedSections(built, sectionsUi.order());
  if (all.map((el) => el.dataset.group).filter((id) => GROUP_IDS.has(id)).join() === want.join()) return false;
  for (const id of want) box.append(all.find((el) => el.dataset.group === id));
  for (const el of all) if (!GROUP_IDS.has(el.dataset.group)) box.append(el); // Overig stays last
  const fav = $('#fav-group');
  if (fav) box.prepend(fav);
  return true;
}
/** A new section of section-map.js (flag 'sectie-tekenen': Tekenen) starts switched off where a parent had switched off
 *  the sections its games came from (Creatief); once per section on this device (migrateSections). */
function meetNewSections() {
  // a save that could not be read yet: the step waits for the real one (it would write an empty list over the parent's,
  // the review of #560), and runs once it is read (storage.js whenSaveRead)
  if (store.readFailed()) {
    store.whenSaveRead(() => {
      meetNewSections();
      applyPendingSwitches();
      showTilesForLang();
      sectionsUi?.render();
    });
    return;
  }
  const order = store.loadSectionOrder();
  const met = migrateSections({ hidden: store.loadHiddenSections(), met: store.loadSectionsMet(), order, hiddenGames: store.loadHiddenGames(), base: store.loadSectionsBase() }, isOn);
  if (!met.changed) return;
  store.saveHiddenSections(met.hidden, ALL_SECTION_IDS);
  store.saveSectionsMet(met.met);
  store.saveHiddenGames(met.hiddenGames);
  store.saveSectionsBase(met.base);
  if (met.order.join() !== order.join()) store.saveSectionOrder(met.order); // a parent's order: the new section where its old one stands
}
/** What Onderdelen op het beginscherm reads and writes (sections-ui.js): the sections that are off as the home screen
 *  treats them (section-map.js effectiveHidden: an old section is off after a rollback when all its new ones are), and a
 *  parent's choice stored in step (storeHidden), marked as the parent's (storage.js carries it over a failed read). A
 *  section switched on again shows the games kept hidden in it (migrateSections hiddenGames). */
const sectionsStore = {
  loadHiddenSections: () => effectiveHidden(store.loadHiddenSections(), isOn),
  saveHiddenSections(list, known) {
    const before = effectiveHidden(store.loadHiddenSections(), isOn);
    if (store.readFailed()) {
      // the save could not be read yet: this session's list started empty, so only what the parent changed is noted, and
      // applied to the real save once it is read (applyPendingSwitches); the session's list is for this screen only
      noteSwitches(pendingSwitches, before, list);
      pendingKnown = known;
      store.saveHiddenSections(storeHidden(list, isOn, undefined, store.loadHiddenSections()), known);
      return;
    }
    const next = storeHidden(list, isOn, undefined, store.loadHiddenSections());
    store.saveHiddenSections(next, known, { parent: true });
    const onAgain = before.filter((id) => !list.includes(id));
    const kept = store.loadHiddenGames();
    const left = kept.filter((id) => !onAgain.includes(sectionOf(GAMES.find((g) => g.id === id))));
    if (left.length !== kept.length) store.saveHiddenGames(left, { parent: true });
    // the old sections as they are now: the next start maps only what changes after this (migrateSections base)
    const olds = oldSections(isOn);
    if (olds.length) store.saveSectionsBase(olds.filter((x) => next.includes(x)));
  },
};
// a parent's switches on Onderdelen while the save could not be read yet (the review before 'secties-v2' went live, 25 Dec
// 2026: carrying over the session's whole list switched the stored "off"s back on, and the microphone and camera games
// with them): id -> true (off) / false (on), and the `known` of Onderdelen
const pendingSwitches = new Map();
let pendingKnown = null;
/** Once the save is read (after its migration, meetNewSections): the parent's switches of meanwhile, on the save as read,
 *  as if the parent had made them now (sectionsStore: kept in step, games of a section switched on again shown). */
function applyPendingSwitches() {
  applyPendingGameSwitches();
  if (!pendingSwitches.size || store.readFailed()) return;
  const next = applySwitches(effectiveHidden(store.loadHiddenSections(), isOn), pendingSwitches);
  pendingSwitches.clear();
  sectionsStore.saveHiddenSections(next, pendingKnown || ALL_SECTION_IDS);
}
// single games switched on Onderdelen while the save could not be read yet (flag 'ouders-spellen'; the review of #603):
// id -> true (off) / false (on), applied to the list as read, so a game a parent hid before stays hidden
const pendingGameSwitches = new Map();
function applyPendingGameSwitches() {
  if (!pendingGameSwitches.size || store.readFailed()) return;
  const next = applySwitches(readGamesOff(store.loadGamesOff()), pendingGameSwitches);
  pendingGameSwitches.clear();
  store.saveGamesOff(next);
}
/** The games kept hidden (migrateSections hiddenGames), by the section they came from, for Onderdelen's note:
 *  [{ from, title, games: their names }] (only games this page shows). */
function keptGroups() {
  const out = [];
  for (const id of store.loadHiddenGames()) {
    const g = SHOWN.find((x) => x.id === id);
    if (!g) continue;
    const from = firstSectionOf(g);
    let row = out.find((r) => r.from === from);
    if (!row) out.push((row = { from, title: t(`home.group.${from}`), games: [] }));
    row.games.push(t(g.titleKey).replace(/\u00AD/g, ''));
  }
  return out;
}
/** A game's section with no layout of section-map.js on (meta.js `group`): the old section named in Onderdelen's note. */
const firstSectionOf = (game) => groupOf(game, () => false);
/** Whether game `id` is kept hidden: it moved out of a section a parent had switched off (migrateSections hiddenGames),
 *  or a layout that is off now (a rollback) had it in a section a parent switched off (section-map.js offInLayoutOff). */
function keptOff(id) {
  if (!sectionsUi) return false;
  return store.loadHiddenGames().includes(id) || offInLayoutOff(GAMES.find((g) => g.id === id), store.loadHiddenSections(), isOn);
}
// single games on or off in Onderdelen (sections-ui.js games; Mark's mail of 26 Dec 2026)
const GAMES_FLAG = 'ouders-spellen';
// Mijn spelletjes (home-favorites.js), set up in boot() after the tiles' drawings, only with its flag on
let favorites = null;
// Onderdelen op het beginscherm (sections-ui.js), set up in boot() only with its flag on
let sectionsUi = null;
// Rustig stoppen (speeltijd-ui.js), set up in boot() only with its flag on
let speeltijd = null;
// Voorlezen (voorlezen-ui.js), set up in boot() only with its flag on
let voorlezen = null;
// Groeiend plantje of diertje (groeibeloning-ui.js), set up in boot() only with its flag on
let groei = null;
// One code for all our apps (code-devices-ui.js), set up in boot() only with 'apparaten-vergeten' or 'app-code-ophalen' on;
// the app's store adapter and the code adapter it reads
let codeDevices = null;
let nativeBilling = null;
let codeAdapter = null;
let earlyCount = null; // [count, code] the activation answered before codeDevices was set up
const GROUP_IDS = new Set(SECTIONS.map((g) => g.id));
/** The sections the home screen has now, in the default order: a group with a tile that the language does not hide. */
function presentSections() {
  return SECTIONS.map((g) => g.id).filter((id) => tilesOfSection(id).length);
}
function tilesOfSection(id) {
  return [...document.querySelectorAll(`#tile-groups .tile-group[data-group="${id}"] .tile[data-game]`)].filter((tile) => !tileOff(tile.dataset.game, getLang()));
}
/** Leeftijden (ages.js, release flag 'ouders-leeftijd'): only with the flag on and the parents' screen built (ouders-secties) */
function agesOn() {
  return !!sectionsUi && isOn('ouders-leeftijd');
}
/** Whether game `id` is outside the ages a parent chose (then it has no tile and no other game opens it). */
function ageOff(id) {
  return agesOn() && !gameShown(id, agesNow());
}
/** A tile the home screen does not show: a word game in a language without its words, or a game outside the ages. */
function tileOff(id, lang) {
  return tileGone(id, lang) || keptOff(id);
}
/** A tile the language or the ages take away (what the fold rule counts against: foldTiles). */
function tileGone(id, lang) {
  return hiddenForLang(id, lang) || ageOff(id) || testOff(id);
}
/** The smoke test only (?test, an init script; a link cannot set it): tiles taken off as a language would, to check
 *  the fold rule (section-map.js foldTargets) in a browser while no language or age makes a section that short yet. */
const testOff = (id) => TESTING && Array.isArray(window.__baziboTileOff) && window.__baziboTileOff.includes(id);
/** Single games (flag 'ouders-spellen'; Mark's mail of 26 Dec 2026: "een spelletje wel of niet te tonen? Dan maximale grip
 *  ouders."): whether a parent switched game `id` off in Onderdelen (settings.gamesOff, this device only). Its tile is
 *  gone and no other game opens it; it never makes a section fold (a parent's choice, like keptOff). */
function gameOff(id) {
  return GAMES_FLAG_ON() && !gamesOffIgnored && readGamesOff(store.loadGamesOff()).includes(id);
}
const GAMES_FLAG_ON = () => !!sectionsUi && isOn(GAMES_FLAG);
// true while showTilesForLang shows the games switched off because otherwise nothing would be left on the home screen
let gamesOffIgnored = false;
/** The games whose tiles show on the home screen now (not Mijn spelletjes' copies), once each. */
function shownGames() {
  return [...new Set([...document.querySelectorAll('#tile-groups .tile-group:not(.fav-group):not([hidden]) .tile[data-game]:not([hidden])')].map((tile) => tile.dataset.game))];
}
/** Whether game `id` sits in a section a parent switched off (then no other game opens it either). */
function inSectionOff(id) {
  if (!sectionsUi) return false;
  if (ageOff(id) || keptOff(id) || gameOff(id)) return true;
  // where its tile stands now (a tile lent by the fold rule counts in the section it stands in)
  const group = document.querySelector(`#tile-groups .tile-group:not(.fav-group) .tile[data-game="${id}"]`)?.closest('.tile-group')?.dataset.group ?? sectionOf(GAMES.find((g) => g.id === id));
  return GROUP_IDS.has(group) && !shownSections(presentSections(), sectionsUi.hidden()).includes(group);
}
showTilesForLang();

/** Each game's screens take the colour of its group (data-group; the tokens in style.css): the
 *  selected option and the next level in a menu. A game's screens are `screen-<id>...`; Bubbels,
 *  the first game, kept the plain names. */
function markGroups() {
  const plain = { bubbels: ['#screen-levels', '#screen-game'] };
  for (const game of GAMES) {
    for (const s of document.querySelectorAll([`.screen[id^="screen-${game.id}"]`, ...(plain[game.id] || [])].join(','))) s.dataset.group = sectionOf(game);
  }
}
markGroups();

function drawTileArt() {
  const c = tileArt('bubbels', 'canvas');
  const ctx = c.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.setTransform(c.width / 160, 0, 0, c.width / 160, 0, 0); // drawn for 160 px (larger on a classroom display)
  for (const [x, y, r, col] of [
    [54, 58, 32, 0],
    [110, 50, 27, 3],
    [82, 110, 36, 1],
  ]) {
    drawBubble(ctx, x, y, r, COLORS[col % COLORS.length]);
  }
}

function drawDoguTile() {
  // a little 3×3 garden with three puppies, from the game's own pictures (tools/gen-tile-art.mjs)
  tileArt('dogudoku').innerHTML = TILE_ART.dogudoku;
}

function drawPicturedokuTile() {
  // a little 2×2 sudoku with four of the game's pictures
  tileArt('picturedoku').innerHTML = TILE_ART.picturedoku;
}

function drawMemoryTile() {
  tileArt('memory').innerHTML = TILE_ART.memory;
}

function drawPuzzelTile() {
  tileArt('legpuzzel').innerHTML = TILE_ART.legpuzzel;
  tileArt('schuif').innerHTML = TILE_ART.schuif; // Schuifpuzzel (flag schuif)
  tileArt('stapeltjes').innerHTML = TILE_ART.stapeltjes; // Tegeltjes (flag stapeltjes)
  tileArt('verschillen').innerHTML = TILE_ART.verschillen; // Zoek de verschillen (flag verschillen)
}

function drawVierTile() {
  // a little board with three tokens in a slanting row
  tileArt('vier').innerHTML = TILE_ART.vier;
}

function drawDammenTile() {
  tileArt('dammen').innerHTML = TILE_ART.dammen;
}

function drawBaghchalTile() {
  tileArt('baghchal').innerHTML = TILE_ART.baghchal;
}

function drawKamertjeTile() {
  tileArt('kamertje').innerHTML = TILE_ART.kamertje;
}

function drawWeetjesTile() {
  tileArt('weetjes').innerHTML = TILE_ART.weetjes;
  tileArt('uitleg').innerHTML = TILE_ART.uitleg; // Zo zit dat (flag uitleg)
}

function drawSchaakTile() {
  tileArt('schaak').innerHTML = TILE_ART.schaak;
}

function drawGanzenTile() {
  tileArt('ganzen').innerHTML = TILE_ART.ganzen;
}

function drawPachisiTile() {
  tileArt('pachisi').innerHTML = TILE_ART.pachisi;
}

function drawKwartetTile() {
  tileArt('kwartet').innerHTML = TILE_ART.kwartet;
}

function drawSlangTile() {
  tileArt('slang').innerHTML = TILE_ART.slang;
}

function drawKleurenTile() {
  tileArt('kleuren').innerHTML = TILE_ART.kleuren;
}

function drawAankledenTile() {
  tileArt('aankleden').innerHTML = TILE_ART.aankleden;
  tileArt('tuintje').innerHTML = TILE_ART.tuintje;
  tileArt('speelplek').innerHTML = TILE_ART.speelplek;
  tileArt('rusttafel').innerHTML = TILE_ART.rusttafel; // Rusttafel (flag rusttafel)
}

function drawTekenenTile() {
  const box = tileArt('tekenen');
  box.textContent = '';
  box.appendChild(tekenenTileCanvas());
  tileArt('tekenles').innerHTML = TILE_ART.tekenles; // Leren tekenen (flag tekenles)
}

function drawLettersTile() {
  tileArt('letters').innerHTML = TILE_ART.letters;
}

function drawVerstopTile() {
  tileArt('verstop').innerHTML = TILE_ART.verstop;
}

function drawTreintjeTile() {
  tileArt('treintje').innerHTML = TILE_ART.treintje;
  tileArt('codeer').innerHTML = TILE_ART.codeer;
  tileArt('puntjes').innerHTML = TILE_ART.puntjes; // Verbind de puntjes (flag puntjes)
}

function drawBlokkenTile() {
  tileArt('blokken').innerHTML = TILE_ART.blokken;
  tileArt('glijhockey').innerHTML = TILE_ART.glijhockey; // Glijhockey (flag glijhockey)
  tileArt('flipperkast').innerHTML = TILE_ART.flipperkast; // Flipperkast (flag flipperkast)
}

function drawMollenTile() {
  tileArt('mollen').innerHTML = TILE_ART.mollen;
  tileArt('groei').innerHTML = TILE_ART.groei; // Groeitegels (flag groei)
}

function drawSpsTile() {
  tileArt('sps').innerHTML = TILE_ART.sps;
}

function drawVerfTile() {
  tileArt('verf').innerHTML = TILE_ART.verf;
}

function drawKralenTile() {
  tileArt('kralen').innerHTML = TILE_ART.kralen;
  tileArt('elastiek').innerHTML = TILE_ART.elastiek; // Elastiekjesbord (flag elastiek)
  tileArt('planeten').innerHTML = TILE_ART.planeten;
  tileArt('woordzoeker').innerHTML = TILE_ART.woordzoeker;
  tileArt('zweeds').innerHTML = TILE_ART.zweeds;
}

function drawKermisTile() {
  tileArt('kermis').innerHTML = TILE_ART.kermis;
}

function drawKeukenTile() {
  tileArt('keuken').innerHTML = TILE_ART.keuken;
}

function drawKangoeroeTile() {
  tileArt('kangoeroe').innerHTML = TILE_ART.kangoeroe;
  tileArt('tafels').innerHTML = TILE_ART.tafels;
}

function drawWinkelTile() {
  tileArt('winkel').innerHTML = TILE_ART.winkel;
}

function drawKaartTile() {
  tileArt('kaart').innerHTML = TILE_ART.kaart;
}

function drawDoolhofTile() {
  tileArt('doolhof').innerHTML = TILE_ART.doolhof;
}

function drawPianoTile() {
  tileArt('piano').innerHTML = TILE_ART.piano;
  tileArt('xylofoon').innerHTML = TILE_ART.xylofoon; // Xylofoon (flag xylofoon)
}

function drawDrumsTile() {
  tileArt('drums').innerHTML = TILE_ART.drums;
}

function drawPapegaaiTile() {
  tileArt('papegaai').innerHTML = TILE_ART.papegaai;
  tileArt('lachspiegel').innerHTML = TILE_ART.lachspiegel;
}

function drawBatch2Tiles() {
  tileArt('disco').innerHTML = TILE_ART.disco;
  tileArt('dj').innerHTML = TILE_ART.dj;
  tileArt('afval').innerHTML = TILE_ART.afval;
  tileArt('voeren').innerHTML = TILE_ART.voeren; // Dieren voeren (flag voeren)
  tileArt('eieren').innerHTML = TILE_ART.eieren; // Eieren rapen (flag eieren)
  tileArt('moestuin').innerHTML = TILE_ART.moestuin; // Moestuin (flag moestuin)
  tileArt('trekker').innerHTML = TILE_ART.trekker; // Trekkerroute (flag trekker)
  tileArt('reis').innerHTML = TILE_ART.reis; // Verhaalreis (flag reis)
  tileArt('wiebijwie').innerHTML = TILE_ART.wiebijwie; // Wie hoort bij wie? (flag wiebijwie)
  tileArt('geluiden').innerHTML = TILE_ART.geluiden; // Boerderijgeluiden (flag geluiden)
  tileArt('gevoelens').innerHTML = TILE_ART.gevoelens;
  tileArt('schenken').innerHTML = TILE_ART.schenken;
  tileArt('beweeg').innerHTML = TILE_ART.beweeg;
  tileArt('kleurvanger').innerHTML = TILE_ART.kleurvanger; // Kleurvanger (flag kleurvanger)
}

function drawKlokTile() {
  tileArt('klok').innerHTML = TILE_ART.klok;
}

const games = {};

// A tap on a tile opens its game (one listener for every section's tiles); a game whose code is not
// in yet is loaded first (startGame).
$('#tile-groups').addEventListener('click', (e) => {
  const tile = e.target.closest('[data-game]');
  if (!tile || starting()) return;
  tap();
  const game = SHOWN.find((g) => g.id === tile.dataset.game && !hiddenForLang(g.id, getLang())); // never a game whose release flag is off
  if (game?.status === 'ready' && LOADERS[game.id]) startGame(game.id, tile.dataset.book, tile); // a book of the Boekenplank opens its own story list
  else showOverlay({ title: t('soon.title'), text: t('soon.text'), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
});

// ---------- the games' code, on demand ----------

// The home screen needs none of the games' code (Mark, 7 Dec 2026: "de pagina laadt nu wel iets
// langzamer ... we laden veel js files. wachten we daar op?"): main.js loads only the shell, the
// games' names (strings.js) and the tiles' pictures (tile-art.js). A game's code (game-loaders.js)
// comes when its tile is tapped, or at idle once the home screen is up (prefetchGames), and the
// service worker registers after that, so its precache never competes with the first paint.

/** What every game gets from the shell, and the extras a few need (sound, the gate, another game). */
function shellFor(gameId) {
  const shell = { t, show, showOverlay, hideOverlay, offerUnlock: (lead) => offerUnlock(lead), unlock, onShow: (fn) => showHooks.push(fn), onLangChange, tap };
  // Voorlezen (flag 'voorlezen'): the one line a game reads by itself, Tafels › Blikjes spuiten's (voorlezen-ui.js say)
  if (gameId === 'tafels') shell.say = (text, screen) => !!voorlezen?.say(text, screen);
  // the games with sound of their own follow the setting (Bubbels, Piano, Xylofoon, Drumstel, Papegaai, the music games of js/music.js)
  if (['bubbels', 'piano', 'xylofoon', 'drums', 'papegaai', 'disco', 'dj', 'beweeg', 'geluiden', 'kleurvanger'].includes(gameId)) {
    Object.assign(shell, { isMuted: () => settings.muted, setMuted, onMutedChange: (fn) => soundListeners.add(fn) });
  }
  // Groeiend plantje of diertje (flag 'ouders-groeien'): the learning games with a set get a plant that grows a step on
  // the end card of each finished set (groeibeloning.js); with the flag off there is no groei and the handle does nothing
  if (GROW_GAMES.includes(gameId)) shell.grow = (key = gameId) => groei?.grow(key) || null;
  if (gameId === 'kleuren') shell.askParent = askParent; // Van een foto: the gate before the camera (foto.js)
  if (gameId === 'lachspiegel') shell.askParent = askParent; // Lachspiegel: the gate before the camera, every visit (lachspiegel.js)
  if (gameId === 'rusttafel') shell.askParent = askParent; // Rusttafel: the gate before "Voor begeleiders" (sound, softer light)
  // Papegaai asks a grown-up (the parental gate) before the microphone the first time on a device;
  // the shell keeps only that yes (storage.js `micGate`), never anything the game heard
  if (gameId === 'papegaai') {
    Object.assign(shell, { askParent, micGate: { passed: () => store.micGatePassed(), pass: () => store.saveMicGatePassed() } });
  }
  if (gameId === 'aankleden') {
    Object.assign(shell, {
      openGame: (id) => SHOWN.some((g) => g.id === id) && !hiddenForLang(id, getLang()) && !inSectionOff(id) && startGame(id), // "Naar Tekenen" when there are no drawings yet; never a game switched off
    });
  }
  return shell;
}

const loading = {}; // id -> the promise of that game, made and loaded (init) once
const loaded = {}; // id -> true once the game is made and its init has run (it can open)

/** Load a game's code, make it (once) and run its init; a failed load is tried again next time. A load
 *  that did not come is asked once more at once (loadCode, release flag herstart-vangnet, #221). */
function loadGame(id) {
  if (!loading[id]) {
    loading[id] = loadCode(LOADERS[id], isOn('herstart-vangnet'))
      .then(async (make) => {
        const game = games[id] || (games[id] = make(shellFor(id))); // made once, also when its init is tried again
        // a game whose data did not load says so itself when it is opened (Bubbels, Dogudoku, ...);
        // the canvas games draw text in "Bazibo Sans" (fontReady)
        await Promise.all([game.init(), fontReady(), stylesIn()]); // the sheets (index.html): already in after boot
        loaded[id] = true;
        return game;
      })
      .catch((err) => {
        loading[id] = null; // offline on the first visit, a connection that broke: a later tap asks again
        throw err;
      });
  }
  return loading[id];
}

// A tap on a game whose code is not in yet: a calm card only when loading takes longer than
// LOADING_DELAY_MS (no flash for a quick load), with a way back; the game opens when it is in, unless
// the child went elsewhere or another card opened meanwhile (the gate, a code). A newer tap, a new
// screen, Terug or the Android back button cancel it. No update reload in between (reloadIfUpdated).
const LOADING_DELAY_MS = 300;
const LOADING_ART = '<span class="loading-dots" aria-hidden="true"><span></span><span></span><span></span></span>';
let opening = null; // { id, book, tile, screen, timer, card }: the game a tap waits for (tile: the one tapped)

function clearOpening() {
  if (opening) clearTimeout(opening.timer);
  opening = null;
}

/** Is the card on screen the loading card of this tap (and not one that came over it)? */
const loadingCardOf = (want) => want.card && !$('#overlay').hidden && !!$('#ov-art .loading-dots');

function startGame(id, book, tile = null) {
  clearOpening(); // a newer tap wins
  if (loaded[id]) {
    games[id].open(book);
    return true;
  }
  const want = { id, book, tile, screen: currentScreen(), timer: 0, card: false };
  want.timer = setTimeout(() => {
    if (opening !== want || !$('#overlay').hidden) return; // another card is open: none over it
    want.card = true;
    showOverlay({ art: LOADING_ART, title: t('home.loading'), buttons: [[t('common.back'), 'big secondary', cancelOpening]] });
  }, LOADING_DELAY_MS);
  opening = want;
  loadGame(id).then(
    () => {
      if (opening !== want) return; // Terug, another tile or another screen meanwhile
      const ours = loadingCardOf(want);
      clearOpening();
      if ((!ours && !$('#overlay').hidden) || currentScreen() !== want.screen) return;
      if (ours) $('#overlay').hidden = true; // not hideOverlay(): no update reload between the tap and its game
      games[id].open(want.book);
    },
    (err) => {
      console.error(err);
      if (opening !== want) return;
      const ours = loadingCardOf(want);
      clearOpening();
      if ((ours || $('#overlay').hidden) && currentScreen() === want.screen) showLoadFailed(id, want.book);
    },
  );
  return true;
}

/** Terug on the loading card: stay where the tap was, on the tile that was tapped. */
function cancelOpening() {
  const id = opening?.id;
  const book = opening?.book;
  // the tile that was tapped (a copy under Mijn spelletjes, or the game's own tile), else the game's own tile
  const tapped = opening?.tile?.isConnected ? opening.tile : null;
  clearOpening();
  hideOverlay();
  if (id) (tapped || document.querySelector(`#tile-groups .tile-group:not(.fav-group) [data-game="${id}"]${book ? `[data-book="${book}"]` : ''}`))?.focus({ preventScroll: true });
}

/** A game's code did not come (offline on the first visit, a connection that broke): try again, or back.
 *  With the release flag herstart-vangnet (#221; Mark, 10 Dec 2026: "Kind verliest huidig spel dan niet?")
 *  Opnieuw loads it again in this page: the game the child is in (Aankleden's "Naar Tekenen" asks for
 *  Tekenen from inside a game) and everything in memory stay as they are. Today's Chromium and Firefox
 *  fetch a failed module again; for a browser that keeps it, a second Opnieuw for the same game on the
 *  home screen (no game open, the update reload's calm moment) starts anew. Never a reload from a game.
 *  With the flag killed Opnieuw is a new start, as before. */
const failedInPage = new Set(); // games whose Opnieuw in the page failed too (a browser that keeps a failed import)
function showLoadFailed(id, book) {
  const inPage = () => {
    failedInPage.add(id);
    $('#overlay').hidden = true; // not hideOverlay(): no update reload between Opnieuw and its game
    startGame(id, book);
  };
  // the second Opnieuw for the same game, tapped on the home screen (the calm moment of the update reload:
  // no game open), may start anew, for a browser that keeps a failed module for the page; never in a game
  const calmRestart = () => currentScreen() === 'home' && failedInPage.has(id);
  const again = isOn('herstart-vangnet') ? () => (calmRestart() ? location.reload() : inPage()) : () => location.reload();
  showOverlay({
    title: t('error.title'),
    text: t('home.loadFailed'),
    buttons: [
      [t('error.retry'), 'big primary', again],
      [t('common.back'), 'big secondary', hideOverlay],
    ],
  });
}

const whenIdle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));

/**
 * Every game's code once the home screen is up, in the order of the tiles (the games switched off
 * last), two at a time, and a tapped game first (no new one starts while it loads). The smoke test (?test)
 * loads them all at once and waits for `data-ready`. A game that fails to load is tried again when
 * its tile is tapped.
 */
function prefetchGames() {
  const onHome = [...document.querySelectorAll('#tile-groups [data-game]')].map((b) => b.dataset.game);
  const queue = [...new Set([...onHome, ...Object.keys(LOADERS)])].filter((id) => LOADERS[id]);
  const lane = async () => {
    while (queue.length) {
      if (opening && loading[opening.id]) await loading[opening.id].catch(() => {}); // a tapped game goes first
      const id = queue.shift();
      try {
        await loadGame(id);
      } catch (err) {
        console.error(err);
      }
    }
  };
  return Promise.all(Array.from({ length: TESTING ? queue.length : 2 }, lane));
}

// ---------- the full version ----------

/** The offer card: shown at the end of a game's free part, or from the settings. `lead` says why. */
// Alleen gratis spellen (#407, flag 'ouders-gratis'): on when a parent chose it and the full version is not owned
let freeChosen = false;
function applyFreeChoice() {
  freeChosen = store.loadOnlyFree() && !unlock.owned;
  setFreeChoice(freeChosen);
  if ($('#screen-sections')?.classList.contains('active')) sectionsUi?.render(); // owned now: the block goes
}

// Vraag een ouder (flag 'app-vraag-ouder'; Apple's Kids category, guideline 1.3, and Google's Families policy): in the
// store apps a child who taps a lock sees no price and no buy button, only "Vraag een ouder", OK and under it the small
// button Voor ouders (as the website's offer); a grown-up passes the parental gate and only then sees the offer with its price. From Settings (a parent's place) the
// gate comes first, then the offer. Once the gate is passed (`passed`), the offer's buttons do not ask again.
const askFirst = () => isOn('app-vraag-ouder') && isNativeApp();
// Over Bazibo is not behind the gate: in those apps it leaves out "De volledige versie kost eenmalig €1." (about.money)
if (askFirst()) for (const el of document.querySelectorAll('[data-i18n="about.money"]')) el.hidden = true;

function offerUnlock(lead = '', { fromSettings = false, passed = false } = {}) {
  if (speeltijd?.sleeping()) return; // under Rustig stoppen's closing card nothing offers anything
  const art = `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>`;
  const join = (...parts) => parts.filter(Boolean).join(' ');
  const books = fromSettings ? booksFreeLine().trim() : ''; // a parent in Settings reads that the Boekenplank is free
  if (unlock.owned) {
    showOverlay({ art, title: t('offer.title'), text: t('offer.owned'), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
    return;
  }
  if (freeChosen && !fromSettings) {
    // Alleen gratis spellen (#407): a parent chose to see no offer in the games; a "more" button just lands on the
    // menu (Settings' own full-version button still offers it)
    hideOverlay();
    return;
  }
  if (unlock.kind === 'code') {
    // the website: the child's card says OK, as before; under it a small way in for a parent,
    // behind the parental gate (the payment page, or a code)
    showOverlay({
      art,
      title: t('offer.title'),
      text: join(lead, t('offer.webCode', { price: webPrice() }), books),
      buttons: [[t('common.ok'), 'big primary', hideOverlay]],
      parents: [t('offer.parents', { price: webPrice() }), () => askParent(showWebFull)],
    });
    return;
  }
  if (!unlock.available && isNativeApp()) {
    // an app without a store purchase (the iOS app with its App Store purchase off): its free part is the whole app
    // (free-only.js), so there is nothing to offer; a "more" button just lands on the menu
    hideOverlay();
    return;
  }
  if (!unlock.available) {
    showOverlay({ art, title: t('offer.title'), text: join(lead, t('offer.web'), books), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
    return;
  }
  if (askFirst() && !passed) {
    const again = () => offerUnlock(lead, { fromSettings, passed: true });
    if (fromSettings) {
      askParent(again);
      return;
    }
    showOverlay({
      art,
      title: t('offer.title'),
      text: join(lead, t('offer.askParent')),
      marks: { text: 'app-vraag-ouder' }, // acceptance only (the apps have no red marks; release.js)
      buttons: [[t('common.ok'), 'big primary', hideOverlay]],
      parents: [t('settings.parents'), () => askParent(again)], // the website's way: a small button for parents under OK
    });
    return;
  }
  const gated = (fn) => (passed ? fn : () => askParent(fn)); // the gate once: a parent who passed it is not asked again
  // the Android app: a small way in for a parent who already has a code (never a price or a link);
  // the iOS app has its way in only in Settings, never next to Apple's purchase (#163)
  const codeLink = playCode() ? [t('appCode.link'), gated(() => askAppCode())] : null;
  if (playCode() && storeDown) {
    // Google Play did not answer at startup (a restricted profile without Play, or offline): no buy
    // button that can only fail; the code instead, and the store is asked again for next time
    refreshStore();
    showOverlay({
      art,
      title: t('offer.title'),
      text: join(lead, t('appCode.noStore')),
      buttons: [
        [t('appCode.enter'), 'big primary', gated(() => askAppCode())],
        [t('common.later'), 'big secondary', hideOverlay],
      ],
    });
    return;
  }
  const price = unlock.price();
  showOverlay({
    art,
    title: t('offer.title'),
    text: join(lead, t('offer.app', { price: price ? ` (${price})` : '' }), books),
    buttons: [
      [t('offer.buy'), 'big primary', gated(buyFullVersion)],
      [t('offer.restore'), 'big secondary', gated(restoreFullVersion)],
      [t('common.later'), 'big secondary', hideOverlay],
    ],
    parents: codeLink,
  });
}

// ---------- the Android app: a code a parent already has (Mark, 3 Dec 2026) ----------

// Google Play's last answer in the Android app: true when it could not be reached (no Play on this
// profile, no internet, no product), so the offer shows the code instead of a buy button that can
// only fail. An order that did not go through ('failed', 'cancelled') says nothing about that.
// withCodeEntry's start passes the store's own answer as `store`.
// A start that took longer than START_TIMEOUT_MS ('timeout') counts when a parent waited for it
// (buy, restore), not at startup, where a slow first setup would otherwise hide the buy button.
let storeDown = false;
// Code entry around Google Play's offer (the offer's link, "Code invullen" when Play is away or an
// order fails, after a restore that found nothing): the Android app only. The iOS app takes a code in
// Settings only (#163): its offer, buy and restore stay Apple's own, word for word.
const playCode = () => unlock.codeEntry && !isIosApp();
const STORE_DOWN = new Set(['no-plugin', 'error', 'no-product', 'not-available', 'timeout']);
function noteStore(r, { boot = false } = {}) {
  const s = r?.store ?? r;
  if (s?.ok) storeDown = false;
  else if (s && STORE_DOWN.has(s.reason) && !(boot && s.reason === 'timeout')) storeDown = true;
  return r;
}
let refreshing = null;
function refreshStore() {
  if (!refreshing) refreshing = unlock.start().then(noteStore, () => {}).finally(() => (refreshing = null));
}

/** The code card in the Android app (after the gate): type or paste the code, or scan the QR code
 *  from the mail. No price, no payment link, no website: only a code the parent already has. */
function askAppCode(lead = '') {
  let input = null;
  const submit = () => redeemCode(input.value, { again: () => askAppCode() });
  // the iOS app: typed or pasted only, no QR scanner (guideline 3.1.1 names QR codes among the
  // unlock mechanisms it does not want; the code is only the receipt of the same item bought elsewhere)
  const ios = isIosApp();
  input = showOverlay({
    title: t('code.title'),
    text: [lead, t(ios ? 'appCode.textIos' : 'appCode.text'), codeDevices?.entryLine()].filter(Boolean).join(' '),
    field: { label: t('appCode.label'), onEnter: submit, kind: 'code' },
    buttons: [
      [t('code.ok'), 'big primary', submit],
      ...(ios ? [] : [[t('code.scan'), 'big secondary', () => games.transfer.receive()]]),
      [t('common.cancel'), 'big secondary', hideOverlay],
    ],
  });
}

/** Buying or restoring did not work in the Android app: say why calmly and offer the code.
 *  `then`: the line before "Code invullen" (default `appCode.orCode`; a restore that found nothing
 *  passes `appCode.restoreNone`). Never the website, a link or a price (Play's Payments policy). */
function showStoreDown(text, then = t('appCode.orCode')) {
  showOverlay({
    title: t('problem.title'),
    text: `${text} ${then}`,
    buttons: [
      [t('appCode.enter'), 'big primary', () => askAppCode()],
      [t('common.later'), 'big secondary', hideOverlay],
    ],
  });
}

// ---------- the website's code (unlock-code.js; never in the app) ----------

const LOCK_ART = `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>`;

/** For a parent, after the gate: how it works in four steps, then the payment page (a new tab), or
 *  enter the code (Mark, 27 Nov 2026: "als de flow maar duidelijk is"). Without a payment link yet:
 *  "binnenkort", and only the code. */
function showWebFull() {
  const later = [t('common.later'), 'big secondary', hideOverlay];
  if (!payUrl()) {
    showOverlay({ art: LOCK_ART, title: t('offer.title'), text: t('code.soon'), buttons: [[t('code.have'), 'big primary', () => askCode()], later] });
    return;
  }
  const price = { price: webPrice() };
  showOverlay({
    art: LOCK_ART,
    title: t('offer.title'),
    text: t('code.buyText'),
    steps: [t('code.step1'), t('code.step2', price), t('code.step3'), t('code.step4')],
    note: t(isOn('app-code-ios-site') ? 'code.whereIos' : 'code.where'), // where the code works, before paying (Mark, 3 Dec 2026; the iOS app from 1.19.2 once Apple approved it, #163)
    marks: { note: isOn('app-code-ios-site') && 'app-code-ios-site' },
    buttons: [[t('code.buy', price), 'big primary', openPayPage], [t('code.have'), 'big secondary', () => askCode()], later],
  });
}

function openPayPage() {
  const url = payUrl();
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else location.href = url; // a blocked new tab: go there in this one
}

/** The code card: paste the code, or scan its QR code (the transfer screen's scanner). */
function askCode(lead = '') {
  let input = null;
  const submit = () => redeemCode(input.value, { again: () => askCode() });
  input = showOverlay({
    title: t('code.title'),
    text: [lead, t('code.text'), codeDevices?.entryLine()].filter(Boolean).join(' '),
    marks: { text: FORGET_ON && !!codeDevices && 'apparaten-vergeten' }, // the devices line ('apparaten-vergeten')
    field: { label: t('code.label'), onEnter: submit, kind: 'code' },
    buttons: [
      [t('code.ok'), 'big primary', submit],
      [t('code.scan'), 'big secondary', () => games.transfer.receive()],
      [t('common.cancel'), 'big secondary', hideOverlay],
    ],
  });
}

const CODE_PROBLEM = { revoked: 'code.revoked', limit: 'code.limit', unsupported: 'code.old', invalid: 'code.retry' };
// in the apps "too old" is the WebView (Android) or iOS before 17, not a browser to switch
const codeProblem = (reason) => (reason === 'unsupported' && unlock.codeEntry ? (isIosApp() ? 'appCode.oldIos' : 'appCode.old') : CODE_PROBLEM[reason] || 'code.bad');

/**
 * Check a code (offline, then the one activation call) and open everything like a purchase.
 * `again`: what "Try again" does on a problem (none for the mail's link: no gate there);
 * `after`: what happens after the happy card. Never logs the code.
 */
async function redeemCode(text, { again = null, after = null } = {}) {
  showOverlay({ title: t('busy.title'), text: t('code.checking'), buttons: [] });
  redeeming += 1; // a new version never reloads the page while a code is being checked
  let r;
  try {
    r = await unlock.redeem(String(text ?? '').slice(0, MAX_INPUT));
  } finally {
    redeeming -= 1;
  }
  if (r.already) {
    showOverlay({ art: LOCK_ART, title: t('offer.title'), text: t('offer.owned'), buttons: [[t('common.ok'), 'big primary', after || hideOverlay]] });
    return r;
  }
  if (r.ok) {
    showUnlocked(t('unlocked.code'), after, { code: true, review: { passed: !!again } }); // `again` only where the code was typed in behind the gate
    return r;
  }
  const code = r.reason === 'limit' && codeDevices?.canForget() ? extractCode(String(text ?? '').slice(0, MAX_INPUT)) : null;
  if (code) {
    // 'apparaten-vergeten': used on 10 devices in this app; a parent may forget the others, then it is entered again
    // (behind the gate: the mail's link came without one)
    codeDevices.limitCard(code, () => redeemCode(code, { again, after }), { gate: !again });
    return r;
  }
  const buttons = again
    ? [
        [t('code.again'), 'big primary', again],
        [t('common.cancel'), 'big secondary', hideOverlay],
      ]
    : [[t('common.ok'), 'big primary', hideOverlay]];
  showOverlay({ art: LOCK_ART, title: t('code.problem'), text: t(codeProblem(r.reason)), buttons });
  return r;
}

/** The late count of a kept code was refused (over the device limit, or revoked): say so kindly, but
 *  only when that closed the full version (a store purchase keeps it open: nothing to say), and never
 *  over a game or a card: then at the next calm moment on the home screen. */
let refusedReason = null;
let refusedCode = null; // the code the late count refused ('apparaten-vergeten': the limit card offers to forget)
function refusedLater(reason, code = null) {
  if (unlock.owned) return;
  refusedReason = reason;
  refusedCode = code;
  sayRefused();
}
function sayRefused() {
  const calm = $('#screen-home').classList.contains('active') && $('#overlay').hidden && !opening && !speeltijd?.sleeping();
  if (!refusedReason || !calm || unlock.owned) return;
  const reason = refusedReason;
  refusedReason = null;
  showCodeRefused(reason, refusedCode);
  refusedCode = null;
}
showHooks.push((name) => name === 'home' && setTimeout(sayRefused, 0));

/** A kept code that no longer opens anything (revoked, or over the device limit): say so kindly. */
function showCodeRefused(reason, code = null) {
  if (reason === 'limit' && code && codeDevices?.canForget()) return codeDevices.limitCard(code, () => redeemCode(code), { gate: true });
  showOverlay({ art: LOCK_ART, title: t('code.problem'), text: t(codeProblem(reason)), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
}

function showBusy() {
  showOverlay({ title: t('busy.title'), text: t('busy.text'), buttons: [] });
}

// The review card, once per device after a purchase or a code opened everything (review-ask.js, flag 'review-vraag'):
// the website and the Android app after Verder, the iOS app only Apple's own request (and only with its plugin)
const reviewAsk = createReviewAsk({
  on: () => isOn('review-vraag'),
  asked: () => store.reviewAsked(),
  markAsked: () => store.saveReviewAsked(),
  platform: reviewPlatform(window),
  show: (card) => showOverlay(card),
  hide: () => hideOverlay(),
  t,
  open: (url) => openOutside(url),
  askParent: (fn) => askParent(fn),
  systemReview: iosSystemReview(window),
});

/** The happy card. `review`: this opened the full version just now (a purchase, or a new code), so the review card
 *  may follow Verder; `{ passed }` when the parent came through the gate in this flow. */
function showUnlocked(title, after = null, { code = false, review = null } = {}) {
  // a code that just opened everything: it opens our other apps too ('code-andere-apps'; never after a store purchase)
  const other = code && codeDevices ? codeDevices.otherLine() : '';
  const which = other ? codeDevices.otherButton() : null;
  const go = after || hideOverlay;
  showOverlay({
    art: `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`,
    title,
    text: t('unlocked.text'),
    note: other,
    marks: { note: 'code-andere-apps' },
    buttons: [[t('unlocked.go'), 'big primary', review ? () => reviewAsk.afterUnlock(go, review) : go], ...(which ? [which] : [])],
  });
  if (review) reviewAsk.whileUnlocked();
}

function showStoreProblem(text) {
  showOverlay({ title: t('problem.title'), text, buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
}

async function buyFullVersion() {
  showBusy();
  const r = noteStore(await unlock.buy());
  if (r.ok && (r.owned || unlock.owned)) showUnlocked(t('unlocked.bought'), null, { review: { passed: true } }); // buying is always behind the gate
  else if (r.ok && r.pending) showOverlay({ title: t('pending.title'), text: t('pending.text'), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
  else if (r.reason === 'cancelled') hideOverlay();
  else if (playCode()) showStoreDown(t(STORE_DOWN.has(r.reason) ? 'appCode.noBuy' : 'appCode.buyFailed'));
  else showStoreProblem(t('problem.noAnswer'));
}

async function restoreFullVersion() {
  showBusy();
  const r = noteStore(await unlock.restore());
  if (r.ok && r.owned) showUnlocked(t('unlocked.restored'));
  else if (r.ok && playCode()) showStoreDown(t('problem.noPurchase'), t('appCode.restoreNone'));
  else if (r.ok) showStoreProblem(t('problem.noPurchase'));
  else if (playCode()) showStoreDown(t(STORE_DOWN.has(r.reason) ? 'appCode.noBuy' : 'appCode.restoreFailed'));
  else showStoreProblem(t('problem.noAnswer'));
}

// Parental gate (parental-gate.js): an adult question before buying or restoring.
function askParent(onPass) {
  // in Tafels a child practises the very sums the gate asks: there it asks a written-out number instead
  // (release flag 'tafels-vraag', live since Mark's "alles mag live" of 15 Dec 2026; parental-gate.js makeNumberQuestion)
  const inTafels = !!document.querySelector('.screen.active[id^="screen-tafels"]');
  // in the store apps with 'app-vraag-ouder' (Apple's Kids category, ages 6-8) always the written-out number: an
  // eight-year-old who knows the tables could work out "zeven keer acht"
  const gate = createGate({ lang: getLang(), kind: (inTafels && isOn('tafels-vraag')) || askFirst() ? 'number' : 'sum' });
  let input = null;
  const submit = () => {
    const result = gate.check(input.value);
    if (result === 'pass') onPass();
    else if (result === 'closed') hideOverlay();
    else ask(t('gate.wrong'));
  };
  const ask = (lead) => {
    input = showOverlay({
      title: t('gate.title'),
      text: `${lead} ${gate.question}`,
      field: { label: t('gate.label'), onEnter: submit, digits: gate.digits },
      buttons: [
        [t('gate.ok'), 'big primary', submit],
        [t('common.cancel'), 'big secondary', hideOverlay],
      ],
    });
  };
  ask(t('gate.lead'));
}

// ---------- overlay ----------

function showOverlay({ art = '', title = '', text = '', steps = null, note = '', grow = '', buttons = [], field = null, parents = null, marks = {}, speak = false }) {
  // Groeiend plantje of diertje's big plant above the stars on a finished set's end card (groeibeloning.js endCard; the
  // place exists only with the flag 'ouders-groeien' on, groeibeloning-ui.js); every other card empties and hides it
  const growSlot = $('#ov-grow');
  if (growSlot) {
    growSlot.innerHTML = grow;
    growSlot.hidden = !grow;
  }
  $('#overlay .card').classList.toggle('with-grow', !!(growSlot && grow));
  $('#ov-art').innerHTML = art;
  $('#ov-title').textContent = title;
  $('#ov-text').textContent = text;
  $('#ov-note').textContent = note; // a line under the steps (empty: not shown)
  // acceptance only: a line that says what it says because of a 'test' flag (`marks`: { text, note } flag names)
  markTest($('#ov-text'), text && marks.text);
  markTest($('#ov-note'), note && marks.note);
  const list = $('#ov-steps');
  list.textContent = '';
  list.hidden = !steps;
  for (const step of steps || []) {
    const li = document.createElement('li');
    li.textContent = step;
    list.appendChild(li);
  }
  const box = $('#ov-buttons');
  box.textContent = '';
  // a small way in for parents under the child's buttons (the website's offer only)
  const extra = $('#ov-parents');
  extra.textContent = '';
  extra.hidden = !parents;
  if (parents) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn link ov-parents-btn';
    b.textContent = parents[0];
    b.addEventListener('click', () => {
      tap();
      parents[1]();
    });
    extra.appendChild(b);
  }
  let input = null;
  if (field) {
    input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    if (field.kind === 'code') {
      // the website's unlock code: pasted from the mail (a link works too)
      input.inputMode = 'text';
      input.maxLength = MAX_INPUT;
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'off');
      input.setAttribute('autocorrect', 'off');
      input.className = 'code-input';
    } else {
      input.inputMode = 'numeric';
      input.maxLength = field.digits || 3; // Tafels' written-out number has four ('tafels-vraag')
      input.className = 'gate-input';
    }
    input.setAttribute('aria-label', field.label);
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      // the next card focuses its first button; without this the same Enter would press it (after the
      // gate: straight to the payment page, or into the code card)
      e.preventDefault();
      field.onEnter();
    });
    box.appendChild(input);
  }
  for (const [label, cls, fn] of buttons) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${cls}`;
    b.textContent = label;
    b.addEventListener('click', () => {
      tap();
      fn();
    });
    box.appendChild(b);
  }
  // Voorlezen (flag 'voorlezen'): the speaker button only on a card with `speak` (a game's how-to card), never on the
  // gate, an offer or a price; every other card stops what was being read
  voorlezen?.card({ speak, title, text, steps });
  $('#overlay').hidden = false;
  (input || box.querySelector('button'))?.focus({ preventScroll: true });
  return input;
}

function hideOverlay() {
  $('#overlay').hidden = true;
  reloadIfUpdated();
}

// ---------- boot ----------

// The canvas games (Bubbels' hint, Slangetje, Egeltje) draw text with "Bazibo Sans"; a canvas does
// not wait for a web font, so boot waits for it (never longer than a second; offline it is cached).
function fontReady() {
  if (!document.fonts?.load) return Promise.resolve();
  const load = Promise.all([document.fonts.load('900 20px "Bazibo Sans"'), document.fonts.load('800 20px "Bazibo Sans"')]).catch(() => {});
  return Promise.race([load, new Promise((done) => setTimeout(done, 1000))]);
}

async function boot() {
  listenForBack(); // first, so the button works even if loading fails below
  await store.init();
  settings = store.loadSettings();
  theme.load(store.loadTheme());
  kerst.choice = cleanKerst(store.loadKerst());
  renderKerst();
  // a saved choice first, then the address (?lang=, for search engines: js/seo.js), then the device
  setDeviceLangs(navigator.languages || [navigator.language]); // en-US gets American English with 'en-us' (web/js/en-us.js)
  setLang(pickLang(settings.lang, [urlLang(location.search), ...(navigator.languages || [navigator.language])]));
  sfx.setMuted(settings.muted);
  // the app: the store (the iOS app only once its App Store purchase is on, see billing-native.js),
  // and in the Android app also a code a parent already has (Mark, 3 Dec 2026), checked offline and,
  // with 'app-code-tellen' (#174), counted like on the website; the website: the signed code;
  // anything else: nothing to buy
  const codeBilling = (opts) =>
    (codeAdapter = createCodeBilling({
      load: () => store.loadWebUnlock(),
      keep: (entry) => store.saveWebUnlock(entry),
      verify: (code) => verifyCode(code, { publicKey: unlockKey(), revoked: unlockRevoked() }),
      ...opts,
    }));
  const nativeStore = () => (nativeBilling = createNativeBilling({ kept: store.appleCache })); // the iOS app: what the App Store confirmed here (#501)
  // the one activation call (unlock-code.js): the code and a random device id, once; our server away
  // never keeps a child out (it opens, and is tried once more on a later start)
  const counted = {
    // 'apparaten-vergeten': the body says which app ("app": "bazibo"), and the server's count is shown in Settings
    // (a count that comes before the Settings block exists, at a start's late count, is kept for it)
    activate: (code) => activate(code, deviceId(), FORGET_ON ? { app: APP_ID, onCount: (c) => (codeDevices ? codeDevices.setCount(c, code) : (earlyCount = [c, code])) } : {}),
    online: () => navigator.onLine !== false,
    onRefused: (reason, code) => whenReady(() => refusedLater(reason, code)),
  };
  const offlineOnly = { activate: async () => 'offline', online: () => false };
  // the app counts only codes this version marked (`pending`), never one kept before counting (#174)
  const appCounted = { ...counted, onlyPending: true };
  const appStore = () =>
    appCodeAllowed(window, isOn('app-code-ios')) ? withCodeEntry(nativeStore(), codeBilling(APP_COUNTS ? appCounted : offlineOnly)) : nativeStore();
  // the partner build (partner-build.js, the Android app only): the full version built in, no store at all
  const billing = PARTNER_FULL
    ? fullBuiltIn
    : isNativeApp()
    ? storePurchaseAllowed(window) ? appStore() : noBilling
    : WEB_CODE
      ? codeBilling(counted)
      : noBilling;
  // the iOS app with its App Store purchase off: no locks, no fold, no offer; the free part is the app
  if (isNativeApp() && !storePurchaseAllowed(window)) enterFreeOnly();
  unlock = createUnlock({ billing, cache: billing.kind === 'code' || billing.builtIn ? NO_CACHE : store.fullCache });
  // the acceptance site and the PR previews only (test-build.js): everything open for testers, with a
  // badge and a Settings toggle to lock it again; before the games get `unlock`
  if (TEST_ON) {
    unlock = withTestUnlock(unlock);
    showTestBuild();
  }
  unlock.onChange(() => {
    if ($('#screen-settings').classList.contains('active')) renderSettings();
  });
  // the website checks its kept code before the games draw their menus (offline, a few ms)
  const codeStart = unlock.kind === 'code' ? await unlock.start() : null;
  games.transfer = createTransfer({
    t,
    show,
    showOverlay,
    hideOverlay,
    onShow: (fn) => showHooks.push(fn),
    tap,
    // the website and the Android app: a scanned or pasted unlock code (behind the same gate as this screen)
    // (not the iOS app: there a code is only typed or pasted in Settings, so a transfer never carries one in)
    onCode: unlock.kind === 'code' || playCode() ? (text) => redeemCode(text, { again: () => games.transfer.resume(), after: () => show('settings') }) : null,
  });
  // Onderdelen op het beginscherm (release flag 'ouders-secties', live since Mark's mail of 15 Dec 2026): only with the flag on
  // is any of it built (the block in Settings, its screen), and only then are sections switched off
  if (isOn('ouders-secties')) {
    meetNewSections();
    sectionsUi = setupSections({
      $,
      t,
      store: sectionsStore,
      groups: SECTIONS,
      known: ALL_SECTION_IDS,
      // the games kept hidden since a parent's "off" of before, with the way to show them again
      kept: { groups: keptGroups, show: (from) => store.saveHiddenGames(store.loadHiddenGames().filter((id) => firstSectionOf(GAMES.find((g) => g.id === id)) !== from), { parent: true }) },
      present: presentSections,
      namesOf: (id) => tilesOfSection(id).filter((tile) => !gameOff(tile.dataset.game)).map((tile) => tile.querySelector('.tile-name')?.textContent.replace(/\u00AD/g, '') || ''),
      // single games (flag 'ouders-spellen'): each section's games with Aan / Uit, Alles tonen
      games: isOn(GAMES_FLAG) ? {
        flag: GAMES_FLAG,
        // one row per game (Verhalen's three books are one game: their names together)
        list(id) {
          // (each game's tiles, with its name and whether it is off)
          const out = [];
          for (const tile of tilesOfSection(id)) {
            const name = tile.querySelector('.tile-name')?.textContent.replace(/\u00AD/g, '') || '';
            const row = out.find((g) => g.id === tile.dataset.game);
            if (row) row.name = `${row.name}, ${name}`;
            else out.push({ id: tile.dataset.game, name, off: gameOff(tile.dataset.game) });
          }
          return out;
        },
        set(id, on) {
          const shown = shownGames();
          const before = readGamesOff(store.loadGamesOff());
          // a game that does not show now (its section off, its ages) can always be switched off: it cannot empty the
          // home screen, and it stays off when it comes back
          const next = setGame(before, id, on, shown.includes(id) ? shown : null);
          if (next.join() === before.join()) return on ? true : false;
          if (store.readFailed()) pendingGameSwitches.set(id, !on);
          store.saveGamesOff(next);
          return true;
        },
        reset() {
          if (store.readFailed()) for (const id of readGamesOff(store.loadGamesOff())) pendingGameSwitches.set(id, false);
          store.saveGamesOff([]);
        },
        anyOff: () => readGamesOff(store.loadGamesOff()).some((id) => SHOWN.some((g) => g.id === id)),
        // whether section `sid` has a game a parent did not switch off (sections-ui.js hideable: a section whose games
        // are all off does not keep the home screen filled)
        showsIn: (sid) => tilesOfSection(sid).some((tile) => !gameOff(tile.dataset.game)),
        // the one game that still shows on the home screen: its Uit is quiet, with a line why
        last: () => {
          const shown = shownGames();
          return shown.length === 1 ? shown[0] : null;
        },
      } : null,
      markOf: markOfSection,
      // Volgorde (flag 'ouders-volgorde', 'test'; Mark's chat of 24 Dec 2026: "en kan een ouder de sectie al ordenen?")
      order: isOn('ouders-volgorde') ? { get: () => store.loadSectionOrder(), set: (list) => store.saveSectionOrder(list, { parent: true }), flag: 'ouders-volgorde', mine: isOn('home-mijn-spelletjes') } : null,
      askParent,
      hideOverlay,
      show,
      tap,
      starting,
      onShow: (fn) => showHooks.push(fn),
      onChange: () => showTilesForLang(),
      // Alleen gratis spellen (#407, flag 'ouders-gratis', live since Mark's "alles mag live" of 15 Dec 2026); not in an app that sells nothing
      onlyFree: isOn('ouders-gratis') && !isFreeOnly() && !unlock.builtIn ? { get: () => store.loadOnlyFree(), set: (on) => (store.saveOnlyFree(on), applyFreeChoice()), hidden: () => unlock.owned } : null,
      // Leeftijden (flag 'ouders-leeftijd', 'test'; EduMilo's wish, Mark's mail of 15 Dec 2026): the tiles at once, a game's
      // menu at its next render (fold.js applyAges)
      ages: isOn('ouders-leeftijd') ? { get: () => store.loadAges(), set: (list) => (store.saveAges(list), showTilesForLang()) } : null,
    });
    showTilesForLang(); // the ages, and the games kept hidden (keptOff), now that the screen is there
    onLangChange(() => sectionsUi.render());
  }
  // Alleen gratis spellen: a parent's choice, only while the full version is not owned (owned, nothing is locked)
  if (isOn('ouders-secties') && isOn('ouders-gratis') && !isFreeOnly() && !unlock.builtIn) {
    applyFreeChoice();
    unlock.onChange(applyFreeChoice);
  }
  // Rustig stoppen (release flag 'ouders-speeltijd', live since Mark's "alles mag live" of 15 Dec 2026, #417): only with the flag on is any of
  // it built (the block in Settings, its screen, the closing card), and only then does a stored play time count
  if (isOn('ouders-speeltijd')) {
    speeltijd = setupSpeeltijd({
      $,
      t,
      store,
      askParent,
      hideOverlay,
      showOverlay,
      show,
      tap,
      starting,
      onShow: (fn) => showHooks.push(fn),
      screen: () => shownScreen,
      busy: () => !$('#overlay').hidden || !!opening,
    });
    onLangChange(() => speeltijd.render());
  }
  // Voorlezen (release flag 'voorlezen', 'test' until Mark's "live"; Ipse de Bruggen's request Mark forwarded on 15 Dec
  // 2026): only with the flag on is any of it built (the block in Settings, its screen behind the gate, the speaker
  // buttons), and only then does a stored choice count
  if (isOn('voorlezen')) {
    voorlezen = setupVoorlezen({
      $,
      t,
      store,
      askParent,
      hideOverlay,
      show,
      tap,
      starting,
      onShow: (fn) => showHooks.push(fn),
      lang: getLang,
    });
    onLangChange(() => voorlezen.render());
  }
  // Groeiend plantje of diertje (release flag 'ouders-groeien', 'test' until Mark's "live"; his brief and answers of 26 Dec
  // 2026): only with the flag on is any of it built (the block in Settings, its screen behind the gate, the plant on the
  // learning games' end cards), and only then does a stored choice count
  if (isOn('ouders-groeien')) {
    groei = setupGroei({
      $,
      t,
      store,
      askParent,
      hideOverlay,
      show,
      tap,
      starting,
      onShow: (fn) => showHooks.push(fn),
    });
    onLangChange(() => groei.render());
  }
  // One code for all our apps (Mark, 16 Dec 2026; code-devices-ui.js): the store purchase's code (flag 'app-code-ophalen',
  // the apps only) and the devices of a code (flag 'apparaten-vergeten'); only with a flag on is any of it built
  if (!PARTNER_FULL && (FORGET_ON || OTHER_APPS_ON || (CLAIM_ON && inApp(window)))) {
    codeDevices = setupCodeDevices({
      $,
      t,
      askParent,
      showOverlay,
      hideOverlay,
      tap,
      starting,
      claimOn: CLAIM_ON && inApp(window),
      forgetOn: FORGET_ON,
      otherOn: OTHER_APPS_ON,
      openPage: () => openOutside(CODE_PAGE_URL()),
      owned: () => !!unlock?.owned,
      native: () => nativeBilling,
      code: () => codeAdapter,
      kept: () => store.loadWebUnlock(),
      // the apps reach the forget address only while they count codes at all ('app-code-tellen')
      canForget: () => FORGET_ON && (!inApp(window) || APP_COUNTS),
      device: () => deviceId(),
      verify: (code) => verifyCode(code, { publicKey: unlockKey(), revoked: unlockRevoked() }),
      afterChange: () => renderSettings(),
      inApp: inApp(window),
      linkInApp: isOn('app-code-link'), // #540: the apps open westerweel.work/code/ too, behind the gate
    });
    if (earlyCount) codeDevices.setCount(...earlyCount);
    earlyCount = null;
    onLangChange(() => codeDevices.render());
  }
  renderLanguage();
  drawTileArt();
  drawDoguTile();
  drawPicturedokuTile();
  drawMemoryTile();
  drawPuzzelTile();
  drawVierTile();
  drawDammenTile();
  drawBaghchalTile();
  drawKamertjeTile();
  drawWeetjesTile();
  drawSchaakTile();
  drawGanzenTile();
  drawPachisiTile();
  drawKwartetTile();
  drawSlangTile();
  drawKleurenTile();
  drawTekenenTile();
  drawAankledenTile();
  drawKlokTile();
  drawLettersTile();
  drawVerstopTile();
  drawTreintjeTile();
  drawKeukenTile();
  drawBlokkenTile();
  drawMollenTile();
  drawSpsTile();
  drawKralenTile();
  drawVerfTile();
  drawKermisTile();
  drawKangoeroeTile();
  drawWinkelTile();
  drawKaartTile();
  drawDoolhofTile();
  drawPianoTile();
  drawDrumsTile();
  drawPapegaaiTile();
  drawBatch2Tiles();
  // Mijn spelletjes (release flag 'home-mijn-spelletjes', live since Mark's mail of 15 Dec 2026): only with the flag on is
  // any of it built (the bar, the section, the stars); after the drawings, which its section copies
  if (isOn('home-mijn-spelletjes')) {
    favorites = setupFavorites({
      $,
      t,
      store,
      layoutTiles,
      tap,
      starting,
      onShow: (fn) => showHooks.push(fn),
      currentScreen,
      overlayState,
      clearOpening,
      onEnd: () => reloadIfUpdated(), // an update that waited for the choosing to end
    });
  }
  // the home screen works from here: a tap loads its game when it is not in yet (startGame)
  await stylesIn(); // the tiles are measured and shown only with the page's styles in
  layoutTiles();
  document.documentElement.dataset.home = '1';
  hideSplash();
  speeltijd?.start(); // Rustig stoppen: still resting after the closing card? Then it shows (after the splash)
  const holdForCode = unlock.kind === 'code' && deepCode !== null;
  if (holdForCode) redeeming += 1; // the queued update reload must not drop the mail's code
  for (const fn of readyQueue.splice(0)) fn();
  if (holdForCode) redeeming -= 1;
  if (unlock.kind === 'code') {
    // the mail's link first; otherwise say kindly why a kept code no longer opens anything
    if (deepCode !== null) redeemCode(deepCode);
    else if (codeStart?.reason === 'revoked') (speeltijd?.sleeping() ? refusedLater('revoked') : showCodeRefused('revoked')); // never over Rustig stoppen's card
  } else {
    // asks the store in the app (and checks a kept code, Android: a revoked one says so kindly)
    unlock.start().then((r) => {
      noteStore(r, { boot: true });
      // only when it closed something, and never over a game the child has started meanwhile
      const calm = $('#screen-home').classList.contains('active') && $('#overlay').hidden && !opening && !speeltijd?.sleeping();
      if (r?.code === 'revoked' && !unlock.owned && calm) showCodeRefused('revoked');
    });
  }
  // then every game's code at idle (the smoke test: at once), then the service worker
  await new Promise((done) => (TESTING ? done() : whenIdle(done)));
  await prefetchGames();
  registerWorker();
  // test and debug hook (only with ?test in the address)
  if (new URLSearchParams(location.search).has('test')) {
    window.__bubbels = {
      ...games.bubbels.testHook(),
      dogu: games.dogudoku.testHook(),
      pdoku: games.picturedoku.testHook(),
      memory: games.memory.testHook(),
      puzzel: games.legpuzzel.testHook(),
      schuif: games.schuif.testHook(),
      stapeltjes: games.stapeltjes.testHook(),
      verschillen: games.verschillen.testHook(),
      vier: games.vier.testHook(),
      dam: games.dammen.testHook(),
      bagh: games.baghchal.testHook(),
      kamertje: games.kamertje.testHook(),
      schaak: games.schaak.testHook(),
      gans: games.ganzen.testHook(),
      pachisi: games.pachisi.testHook(),
      kwartet: games.kwartet.testHook(),
      slang: games.slang.testHook(),
      kleur: games.kleuren.testHook(),
      teken: games.tekenen.testHook(),
      tekenles: games.tekenles.testHook(),
      klok: games.klok.testHook(),
      letters: games.letters.testHook(),
      verstop: games.verstop.testHook(),
      treintje: games.treintje.testHook(),
      codeer: games.codeer.testHook(),
      puntjes: games.puntjes.testHook(),
      elastiek: games.elastiek.testHook(),
      kangoeroe: games.kangoeroe.testHook(),
      tafels: games.tafels.testHook(),
      keuken: games.keuken.testHook(),
      kermis: games.kermis.testHook(),
      kralen: games.kralen.testHook(),
      planeten: games.planeten.testHook(),
      verhalen: games.verhalen.testHook(),
      weetjes: games.weetjes.testHook(),
      uitleg: games.uitleg.testHook(),
      verf: games.verf.testHook(),
      woordzoeker: games.woordzoeker.testHook(),
      zweeds: games.zweeds.testHook(),
      aankleden: games.aankleden.testHook(),
      tuintje: games.tuintje.testHook(),
      speelplek: games.speelplek.testHook(),
      rusttafel: games.rusttafel.testHook(),
      sps: games.sps.testHook(),
      mollen: games.mollen.testHook(),
      groei: games.groei.testHook(),
      blokken: games.blokken.testHook(),
      glijhockey: games.glijhockey.testHook(),
      flipperkast: games.flipperkast.testHook(),
      winkel: games.winkel.testHook(),
      kaart: games.kaart.testHook(),
      doolhof: games.doolhof.testHook(),
      piano: games.piano.testHook(),
      xylofoon: games.xylofoon.testHook(),
      drums: games.drums.testHook(),
      papegaai: games.papegaai.testHook(),
      lachspiegel: games.lachspiegel.testHook(),
      disco: games.disco.testHook(),
      dj: games.dj.testHook(),
      afval: games.afval.testHook(),
      voeren: games.voeren.testHook(),
      eieren: games.eieren.testHook(),
      moestuin: games.moestuin.testHook(),
      trekker: games.trekker.testHook(),
      reis: games.reis.testHook(),
      wiebijwie: games.wiebijwie.testHook(),
      geluiden: games.geluiden.testHook(),
      gevoelens: games.gevoelens.testHook(),
      schenken: games.schenken.testHook(),
      beweeg: games.beweeg.testHook(),
      kleurvanger: games.kleurvanger.testHook(),
      transfer: games.transfer.testHook(),
      offer: () => offerUnlock(),
      gate: () => askParent(() => (document.documentElement.dataset.gate = 'passed')),
      full: () => unlock.owned,
      unlockKind: () => unlock.kind,
      lang: () => getLang(),
      save: () => store.snapshot(),
      back: () => onBack(),
    };
  }
  document.documentElement.dataset.ready = '1'; // every game is in (the smoke test waits for this)
}

// Cards that must wait until the home screen is up (a refused activation retry at startup).
const readyQueue = [];
function whenReady(fn) {
  if (starting()) readyQueue.push(fn);
  else fn();
}

// ---------- the Android back button (apps only) ----------

function currentScreen() {
  return document.querySelector('.screen.active')?.id.replace('screen-', '') || 'home';
}

function overlayState() {
  if ($('#overlay').hidden) return 'none';
  return $('#ov-buttons').querySelector('button, input') ? 'card' : 'busy';
}

function onBack() {
  const App = window.Capacitor?.Plugins?.App;
  if (speeltijd?.sleeping()) {
    // under the closing card the back button never reaches the screens below: it only closes the gate's card
    if (overlayState() !== 'none') hideOverlay();
    return;
  }
  if (favorites?.editing() && currentScreen() === 'home' && overlayState() === 'none') {
    favorites.end(); // choosing Mijn spelletjes: back is Klaar
    return;
  }
  if (opening && overlayState() === 'none') {
    clearOpening(); // the back button in the 300 ms before the loading card: the tap is undone, nothing closes
    return;
  }
  const action = backAction({ screen: currentScreen(), overlay: overlayState() });
  if (action === 'close') cancelOpening(); // also a card waiting for a game's code: that game does not open
  else if (action === 'levels') show('levels');
  else if (action === 'dogudoku-levels') games.dogudoku.leave();
  else if (action === 'picturedoku-levels') games.picturedoku.leave();
  else if (action === 'memory-menu') games.memory.leave();
  else if (action === 'legpuzzel-menu') games.legpuzzel.leave();
  else if (action === 'schuif-menu') games.schuif.leave();
  else if (action === 'stapeltjes-menu') games.stapeltjes.leave();
  else if (action === 'verschillen-menu') games.verschillen.leave();
  else if (action === 'vier-menu') games.vier.leave();
  else if (action === 'vier-coop-back') games.vier.coopBack();
  else if (action === 'dammen-menu') games.dammen.leave();
  else if (action === 'baghchal-menu') games.baghchal.leave();
  else if (action === 'kamertje-menu') games.kamertje.leave();
  else if (action === 'schaak-menu') games.schaak.leave();
  else if (action === 'ganzen-menu') games.ganzen.leave();
  else if (action === 'pachisi-menu') games.pachisi.leave();
  else if (action === 'kwartet-menu') games.kwartet.leave();
  else if (action === 'slang-menu') games.slang.leave();
  else if (action === 'kleuren-list') games.kleuren.leave();
  else if (action === 'kleuren-foto-back') games.kleuren.fotoBack();
  else if (action === 'tekenen-list') games.tekenen.back();
  else if (action === 'tekenles-menu') games.tekenles.leave();
  else if (action === 'klok-menu') games.klok.leave();
  else if (action === 'klok-menu-back') games.klok.menuBack();
  else if (action === 'letters-menu') games.letters.leave();
  else if (action === 'letters-menu-back') games.letters.menuBack();
  else if (action === 'verstop-menu') games.verstop.leave();
  else if (action === 'treintje-menu') games.treintje.leave();
  else if (action === 'codeer-menu') games.codeer.leave();
  else if (action === 'puntjes-menu') games.puntjes.leave();
  else if (action === 'elastiek-menu') games.elastiek.leave();
  else if (action === 'kangoeroe-menu') games.kangoeroe.leave();
  else if (action === 'tafels-menu') games.tafels.leave();
  else if (action === 'tafels-bord-menu') games.tafels.leaveBord();
  else if (action === 'tafels-blik-menu') games.tafels.leaveBlik();
  else if (action === 'winkel-menu') games.winkel.leave();
  else if (action === 'kaart-menu') games.kaart.leave();
  else if (action === 'keuken-menu') games.keuken.leave();
  else if (action === 'kermis-menu') games.kermis.leave();
  else if (action === 'kralen-menu') games.kralen.leave();
  else if (action === 'planeten-menu') games.planeten.leave();
  else if (action === 'verhalen-menu') games.verhalen.leave();
  else if (action === 'weetjes-menu') games.weetjes.leave();
  else if (action === 'uitleg-menu') games.uitleg.leave();
  else if (action === 'verf-menu') games.verf.leave();
  else if (action === 'woordzoeker-menu') games.woordzoeker.leave();
  else if (action === 'zweeds-menu') games.zweeds.leave();
  else if (action === 'aankleden-menu') games.aankleden.leave();
  else if (action === 'aankleden-room') games.aankleden.leaveColour();
  else if (action === 'tuintje-leave') games.tuintje.leave();
  else if (action === 'tuintje-garden') games.tuintje.leaveColour();
  else if (action === 'speelplek-leave') games.speelplek.leave();
  else if (action === 'rusttafel-menu') games.rusttafel.leave();
  else if (action === 'sps-menu') games.sps.leave();
  else if (action === 'lachspiegel-menu') games.lachspiegel.leave();
  else if (action === 'mollen-menu') games.mollen.leave();
  else if (action === 'groei-menu') games.groei.leave();
  else if (action === 'blokken-menu') games.blokken.leave();
  else if (action === 'glijhockey-menu') games.glijhockey.leave();
  else if (action === 'glijhockey-pause') games.glijhockey.pause();
  else if (action === 'flipperkast-menu') games.flipperkast.leave();
  else if (action === 'flipperkast-pause') games.flipperkast.pause();
  else if (action === 'afval-menu') games.afval.leave();
  else if (action === 'voeren-menu') games.voeren.leave();
  else if (action === 'eieren-menu') games.eieren.leave();
  else if (action === 'moestuin-menu') games.moestuin.leave();
  else if (action === 'trekker-menu') games.trekker.leave();
  else if (action === 'reis-menu') games.reis.leave();
  else if (action === 'reis-boek-menu') games.reis.leaveBoek();
  else if (action === 'wiebijwie-menu') games.wiebijwie.leave();
  else if (action === 'geluiden-menu') games.geluiden.leave();
  else if (action === 'gevoelens-menu') games.gevoelens.leave();
  else if (action === 'schenken-menu') games.schenken.leave();
  else if (action === 'beweeg-menu') games.beweeg.leave();
  else if (action === 'kleurvanger-menu') games.kleurvanger.leave();
  else if (action === 'doolhof-menu') games.doolhof.leave();
  else if (action === 'doolhof-menu-back') games.doolhof.menuBack();
  else if (action === 'piano-back') games.piano.back();
  else if (action === 'piano-songs-back') games.piano.songsBack();
  else if (action === 'piano-songs') games.piano.toSongs();
  else if (action === 'xylofoon-back') games.xylofoon.back();
  else if (action === 'xylofoon-menu-back') games.xylofoon.menuBack();
  else if (action === 'xylofoon-menu') games.xylofoon.toMenu();
  else if (action === 'drums-back') games.drums.back();
  else if (action === 'drums-list-back') games.drums.listBack();
  else if (action === 'drums-list') games.drums.toList();
  else if (action === 'transfer-card') games.transfer.onBackCard();
  else if (action === 'settings') show('settings');
  else if (action === 'home') show('home');
  else if (action === 'pause') $('#btn-pause').click();
  else if (action === 'exit') App?.exitApp?.();
}

function listenForBack() {
  const App = window.Capacitor?.Plugins?.App;
  if (!isNativeApp() || !App?.addListener) return; // the website has the browser's own back
  App.addListener('backButton', onBack); // a listener replaces Capacitor's default (close the app)
}

// The splash of index.html (css/splash.css: the paper page, the mark, a spinner after 300 ms) until
// the home tiles are drawn; then a short fade and it is gone. Also when the start fails, so a card
// that explains it is never hidden behind the splash.
function hideSplash() {
  // js/herstart.js's card (a slow start it gave up on) made the app inert behind the splash: give it back
  const app = document.getElementById('app');
  if (app?.inert || app?.hasAttribute('aria-hidden')) {
    app.inert = false;
    app.removeAttribute('aria-hidden');
  }
  const el = document.getElementById('splash');
  if (!el || el.classList.contains('out')) return;
  el.classList.add('out');
  setTimeout(() => el.remove(), 250);
}

boot().catch((err) => {
  hideSplash();
  throw err;
});

// The apps ship their files inside the package, so only the web version needs the offline cache.
//
// A new version (sw.js): the new worker takes over at once (skipWaiting, clients.claim) and tells every
// open page. This page then reloads itself, but only at a calm moment: on the home screen with no
// card open, never while a code is being checked or waits to be. Without
// this a returning visitor kept playing the old cached build until a second reload (27 Nov 2026: the
// code entry seemed missing on a browser that had visited bazibo.nl before). A page too old to answer
// the worker's message is reloaded by the worker itself.
function reloadIfUpdated() {
  if (!updateReady || redeeming) return;
  if (opening) return; // a tap waits for its game: never between the tap and the game
  // calm: the home screen with no card open. Never a game, Settings or a card (a hidden tab is no
  // excuse: a parent copying the code from the mail app comes back to the card they left).
  const calm = currentScreen() === 'home' && $('#overlay').hidden && !favorites?.editing() && !speeltijd?.sleeping(); // never while choosing Mijn spelletjes or under the closing card
  if (!calm) return;
  updateReady = false;
  location.reload();
}
if (!isNativeApp() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type !== 'bazibo-updated') return;
    e.ports?.[0]?.postMessage('later'); // "I reload myself": the worker does not
    updateReady = true;
    whenReady(reloadIfUpdated);
  });
  navigator.serviceWorker.startMessages?.();
}

// The worker registers once every game's code is in (prefetchGames, at the end of boot), never during
// the first paint: its precache (sw.js: at most BATCH requests at a time, the whole app with every
// game) then finds most files in the browser's HTTP cache and never competes with the home screen or
// with a tapped game. After the first visit everything works offline, as before.
let workerAsked = false;
function registerWorker() {
  if (workerAsked || isNativeApp() || !('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  workerAsked = true;
  const go = () =>
    navigator.serviceWorker.register('sw.js').catch(() => {
      workerAsked = false; // offline now: the next start asks again
    });
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}
