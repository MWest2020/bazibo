// Save data: everything is remembered only on this device, in one versioned document.
//
//   { version: 1,
//     games:    { bubbels: { stars: {1: 3, ...} },
//                 dogudoku: { stars: {puzzle id: 1-3}, autoCross: false, howSeen: {tiny: true} },
//                 memory: { stars: {'3x4-fruit': 1-3 stars alone, 'cpu-3x4': wins}, setup: {size, theme, mode} },
//                 legpuzzel: { stars: {'garden-p9': 1 (laid once)}, size: 'p9', ghost: true, zoom: false },
//                 vier: { stars: {'cpu-big-1': wins, 'duo-small-2': wins}, setup, tokens },
//                 dammen: { stars: {'cpu-small-1': wins}, setup: {variant, mode, level}, look },
//                 baghchal: { stars: {'cpu-goats-1': wins}, setup: {mode, level, side} },
//                 schaak: { stars: {'cpu-1': wins}, setup: {mode, level} },
//                 ganzen: { stars: {'won-classic': wins}, setup: {board, players: ['kid', 'cpu'], count} },
//                 pachisi: { stars: {'ludo-cpu-1' (Ludo) / 'cpu-1' (Pachisi): wins against the computer}, setup: {mode: 'ludo'|'pachisi', players: ['kid', 'cpu'], level, pawns: 2|4, count} },  // shown as Ludo; no mode = Ludo
//                 kwartet: { stars: {'won-4': wins against the computer}, setup: {sets: 4|6|8|10, players: ['kid', 'cpu', ...]} },
//                 <any game>: { random: {tier: solved count} }   // random play, full version
//                 kleuren: { art: {'p:zon': {f: {region: colour}, t, done, c?}, 'm:m1:1101': ...} },
//                                    (a cleared page stays as {t, gone: true} so a merge carries the delete over)
//                 tekenen: { drawings: {'d<id>': {s: 'strokes as text', t}} }   (a deleted one: {t, gone: true})
//                 <later games add their own section> },
//     settings: { muted: false, lang: 'nl' | 'en' | null,
//                 favorites: ['treintje', 'piano'],   // "Mijn spelletjes" (favorites.js, flag 'home-mijn-spelletjes'),
//                                         // in the order they were starred; travels in a transfer
//                 micGate: true,          // a grown-up passed the gate for Papegaai's microphone on this
//                                         // device (never anything recorded; does not travel in a transfer)
//                 theme: 'light' | 'auto' | 'dark',   // Licht of donker (theme.js; none = Licht); this device only, never transferred
//                 kerst: false,           // Kerstsfeer switched off by a parent (kerst.js; none = on); this device only, never transferred
//                 hiddenSections: ['action'],  // sections of the home screen a parent switched off (sections.js,
//                                         // flag 'ouders-secties'); this device only, never transferred
//                 gamesOff: ['papegaai'],  // single games a parent hid from the home screen (Onderdelen, flag
//                                         // 'ouders-spellen'); this device only, never transferred; nothing of the game erased
//                 sectionOrder: ['creative', 'learning'],  // the order a parent put the sections in (sections.js,
//                                         // flag 'ouders-volgorde'; none/[] = the default); this device only, never transferred
//                 sectionsMet: ['tekenen'],  // the new sections of section-map.js's layouts this device has started with
//                                         // (migrateSections: once each); this device only, never transferred
//                 ages: ['3-5', '6-7'],   // Leeftijden: the age bands a parent chose (ages.js, flag 'ouders-leeftijd';
//                                         // none/[] = every age); this device only, never transferred
//                 onlyFree: true,         // Alleen gratis spellen: a parent hid the full version's choices (free-only.js
//                                         // setFreeChoice, flag 'ouders-gratis'; none = off); this device only, never transferred
//                 playTime: 20,           // Rustig stoppen: minutes a parent chose (speeltijd.js, flag 'ouders-speeltijd'; 0/none = off)
//                 playEnded: 1797…,       // when the closing card came (ms; 0 = a grown-up opened the app again); both this device only
//                 playGlass: false,       // Rustig stoppen's hourglass switched off by a parent (none/true = it shows); this device only
//                 growOn: false,          // Groeiend plantje of diertje switched off by a parent (groeibeloning.js, flag
//                                         // 'ouders-groeien'; none/true = on); this device only, never transferred
//                 growSkin: 'tulp',       // what grows (groeibeloning.js SKINS; none = zonnebloem); this device only
//                 growPlants: { tafels: { s: 3, n: 5 } },   // per game how many finished sets the plant has grown (never
//                                         // smaller; 0 again once grown); this device only, never transferred
//                 growDone: ['tulp'],     // the skins grown at least once here (Aankleden; never a count); this device only
//                 readAloud: 'aan' | 'auto',  // Voorlezen: a parent's choice (voorlezen.js, flag 'voorlezen'; none/'uit' = off); this device only, never transferred
//                 reviewAsked: true,      // the review card after the full version opened was shown (review-ask.js, flag
//                                         // 'review-vraag'; never the answer or a date); this device only, never transferred
//                 readAloudVoice: { nl: 'nathalie' } }, // Voorlezen's voice per language (voorlezen-clips.js CLIP_VOICES; none = the default, Pim); this device only, never transferred
//     purchase: { owned: false,            // last store answer, only a cache (see unlock.js)
//                 apple: true },           // the iOS app: the App Store confirmed it here (appleCache, #501)
//     webUnlock: { code: 'BZB1.…', activated: true, retried: false },
//                                          // the website's code (unlock-code.js), checked again at
//                                          // every start; travels in a transfer (the store purchase never)
//     migrated: { from, at } }             // set once, when older save data was copied in
//
// Where it lives:
//   - in the Android and iOS apps: Capacitor Preferences (SharedPreferences / UserDefaults). The
//     WebView's localStorage can be cleared by iOS when space runs low; Preferences is not, and
//     it is part of the phone's own backup (Android Auto Backup, iOS device backup).
//   - on the web: localStorage.
// Both under the key SAVE_KEY. call `await init()` once at startup; after that every read is
// synchronous from memory and every write is queued to the backend.
//
// Older save data (the single-game version and the first shell) used these localStorage keys:
//   bubbels.v1 {stars, muted}, bubbels.settings.v1 {muted, lang}, bubbels.full.v1 '1'.
// On the first start without a save document they are copied in once and left in place.

import { DRAWING_MAX, DRAWING_RE, isDrawingText } from '../games/tekenen/drawing.js';
import { readFavorites, mergeFavorites } from './favorites.js';
import { cleanPlants, cleanDone, furthest, SKINS, MAX_SET } from './groeibeloning.js';

export { DRAWING_MAX, DRAWING_RE };
export const SAVE_KEY = 'bubbels.save';
export const VERSION = 1;
const LEGACY = { progress: 'bubbels.v1', settings: 'bubbels.settings.v1', full: 'bubbels.full.v1' };

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

export function emptySave() {
  return { version: VERSION, games: {}, settings: { muted: false, lang: null }, purchase: { owned: false } };
}

/** Read the old localStorage keys; null when there were none. Never throws. */
export function readLegacy(ls) {
  const get = (k) => {
    try {
      return ls?.getItem(k) ?? null;
    } catch {
      return null;
    }
  };
  const json = (k) => {
    try {
      const v = JSON.parse(get(k));
      return isObj(v) ? v : null;
    } catch {
      return null;
    }
  };
  const progress = json(LEGACY.progress);
  const settings = json(LEGACY.settings);
  const full = get(LEGACY.full) === '1';
  if (!progress && !settings && !full) return null;
  return {
    stars: isObj(progress?.stars) ? progress.stars : {},
    muted: typeof settings?.muted === 'boolean' ? settings.muted : !!progress?.muted,
    lang: typeof settings?.lang === 'string' ? settings.lang : null,
    full,
  };
}

/**
 * Turn whatever is stored into a usable save document. Pure, never throws.
 * raw: the stored text (or null); legacy: readLegacy() of the old keys (or null).
 * Returns { save, write, note }: `write` says the result should be stored, `note` says why.
 * A document from a newer version is kept as it is (only the parts this version knows are read
 * and later updated), so opening an older copy of the app never wipes a newer save.
 */
export function migrate(raw, legacy = null, now = '') {
  let doc = null;
  let corrupt = false;
  if (raw != null) {
    try {
      doc = JSON.parse(raw);
    } catch {
      corrupt = true;
    }
    if (!corrupt && (!isObj(doc) || !Number.isInteger(doc.version) || doc.version < 1)) corrupt = true;
  }
  if (doc && !corrupt) {
    const save = clone(doc);
    if (!isObj(save.games)) save.games = {};
    if (!isObj(save.settings)) save.settings = {};
    if (!isObj(save.purchase)) save.purchase = {};
    save.settings.muted = !!save.settings.muted;
    if (typeof save.settings.lang !== 'string') save.settings.lang = null;
    save.purchase.owned = save.purchase.owned === true;
    for (const [id, g] of Object.entries(save.games)) {
      if (!isObj(g)) save.games[id] = {};
      else if ('stars' in g && !isObj(g.stars)) g.stars = {};
    }
    return { save, write: false, note: doc.version > VERSION ? 'newer' : 'ok' };
  }
  const save = emptySave();
  if (legacy) {
    save.games.bubbels = { stars: clone(legacy.stars) };
    save.settings = { muted: !!legacy.muted, lang: legacy.lang || null };
    save.purchase = { owned: !!legacy.full };
    save.migrated = { from: 'localStorage', at: now };
    return { save, write: true, note: corrupt ? 'corrupt-legacy' : 'migrated' };
  }
  return { save, write: corrupt, note: corrupt ? 'corrupt' : 'new' };
}

// ---------- backends: { name, get(key) -> Promise<string|null>, set(key, text) -> Promise } ----------

export function localStorageBackend(ls = globalThis.window?.localStorage) {
  return {
    name: 'localStorage',
    async get(key) {
      try {
        return ls.getItem(key);
      } catch {
        return null;
      }
    },
    async set(key, text) {
      // a full or blocked localStorage throws (QuotaExceededError): persist() marks the write as
      // failed (writeFailing), keeps the save in memory and tries again on the next chance
      ls.setItem(key, text);
    },
  };
}

/** Capacitor Preferences (the plugin object: get({key}) -> {value}, set({key, value})). */
export function preferencesBackend(prefs) {
  return {
    name: 'preferences',
    async get(key) {
      return (await prefs.get({ key }))?.value ?? null;
    },
    async set(key, text) {
      await prefs.set({ key, value: text });
    },
  };
}

function defaultBackend() {
  const cap = globalThis.window?.Capacitor;
  const native = !!cap?.isNativePlatform?.();
  const prefs = native && cap.Plugins?.Preferences;
  if (native && !prefs) console.warn('storage: Preferences plugin missing, falling back to localStorage');
  return prefs ? preferencesBackend(prefs) : localStorageBackend();
}

// ---------- the live save ----------

let save = emptySave();
let backend = null; // set only once a read has succeeded: until then nothing is ever written
let pending = null; // a backend whose read failed; tried again later (adopt), never written blindly
let legacySource = null;
let queue = Promise.resolve();
let writeFailed = false;
let settingsTouched = false; // the child changed a setting this session
// a parent changed these on Onderdelen op het beginscherm this session (never set by section-map.js's migration): only
// then does a session that could not read the save carry them over into the stored save (mergeSaves)
let sectionsTouched = { sections: false, order: false, games: false };
let adopting = null;
const adoptHooks = [];

function persist() {
  if (!backend) {
    if (pending) adopt(); // the read failed at startup: try again, write only after a good read
    return;
  }
  const text = JSON.stringify(save); // always the whole, latest save
  const b = backend;
  queue = queue
    .then(() => b.set(SAVE_KEY, text))
    .then(() => {
      writeFailed = false;
    })
    .catch((e) => {
      // kept in memory; the next persist() or a visibilitychange writes the latest save again
      writeFailed = true;
      console.warn('storage: saving failed, will retry', e?.message || e);
    });
}

/** True while the last write did not reach the backend (a full or blocked storage). */
export function writeFailing() {
  return writeFailed;
}

/** Write the latest save again after a failed write; retry a failed read (also on visibilitychange). */
export function retryFailedWrite() {
  if (writeFailed) persist();
  else if (!backend && pending) adopt();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => (timer = setTimeout(() => reject(new Error('timeout')), ms))),
  ]).finally(() => clearTimeout(timer));
}

/** get() with retries and a timeout. {ok:false} means the read failed, which is not "nothing stored". */
async function readSave(b, tries, delayMs, timeoutMs) {
  for (let i = 0; i < tries; i++) {
    try {
      return { ok: true, raw: await withTimeout(Promise.resolve().then(() => b.get(SAVE_KEY)), timeoutMs) };
    } catch {
      if (i < tries - 1) await sleep(delayMs);
    }
  }
  return { ok: false, raw: null };
}

/**
 * What was stored, combined with what happened in a session that could not read it: the best
 * stars per level, the full version if either says so, and the session's settings only if the
 * child changed them. Everything else (unknown fields, a newer version's data) comes from storage.
 */
export function mergeSaves(stored, session, sessionSettingsChanged, touched = { sections: true, order: true, games: true }) {
  const out = clone(stored);
  for (const [id, g] of Object.entries(session.games || {})) {
    const mine = isObj(out.games[id]) ? out.games[id] : (out.games[id] = {});
    const sessionStars = isObj(g?.stars) ? g.stars : {};
    if (Object.keys(sessionStars).length || isObj(mine.stars)) {
      const stars = isObj(mine.stars) ? mine.stars : (mine.stars = {});
      for (const [level, n] of Object.entries(sessionStars)) stars[level] = Math.max(stars[level] || 0, n || 0);
    }
    if (isObj(g?.art)) {
      // colouring pages: the newer of the two wins per region, the other regions are kept; a page
      // cleared later (gone) stays cleared; counted once stays counted
      const art = isObj(mine.art) ? mine.art : (mine.art = {});
      for (const [pic, entry] of Object.entries(g.art)) art[pic] = mergeArtPage(art[pic], entry);
      boundArt(art);
    }
    if (isObj(g?.drawings)) {
      const drawings = isObj(mine.drawings) ? mine.drawings : (mine.drawings = {});
      mergeDrawings(drawings, g.drawings);
    }
    if (isObj(g?.howSeen)) {
      // how-to cards seen in either: a card the child already closed is not shown again
      mine.howSeen = { ...(isObj(mine.howSeen) ? mine.howSeen : {}), ...g.howSeen };
    }
    if (isObj(g?.random)) {
      const random = isObj(mine.random) ? mine.random : (mine.random = {});
      // the session could not read the save, so its counts started at 0: they are added, not compared
      for (const [tier, n] of Object.entries(g.random)) random[tier] = (Number(random[tier]) || 0) + (Number(n) || 0);
    }
  }
  out.purchase = { ...out.purchase, owned: out.purchase?.owned === true || session.purchase?.owned === true };
  if (session.purchase?.apple === true) out.purchase.apple = true; // the App Store confirmed it meanwhile (#501)
  if (!isWebUnlock(out.webUnlock) && isWebUnlock(session.webUnlock)) out.webUnlock = clone(session.webUnlock); // a code entered meanwhile
  if (sessionSettingsChanged) out.settings = { ...out.settings, muted: !!session.settings.muted, lang: session.settings.lang || null };
  if (session.settings?.micGate === true) out.settings = { ...out.settings, micGate: true }; // a gate passed in either stays passed
  if (session.settings?.reviewAsked === true) out.settings = { ...out.settings, reviewAsked: true }; // the review card shown in either: never again ('review-vraag')
  // Licht of donker chosen meanwhile (a session that could not read the save has a theme only if one was chosen)
  if (typeof session.settings?.theme === 'string') out.settings = { ...out.settings, theme: session.settings.theme };
  // Kerstsfeer switched on or off meanwhile (only a choice a parent made is in the session)
  if (typeof session.settings?.kerst === 'boolean') out.settings = { ...out.settings, kerst: session.settings.kerst };
  // Alleen gratis spellen switched on or off meanwhile (only a parent's choice is in the session)
  if (typeof session.settings?.onlyFree === 'boolean') out.settings = { ...out.settings, onlyFree: session.settings.onlyFree };
  // Leeftijden chosen meanwhile (only a parent's choice is in the session)
  if (Array.isArray(session.settings?.ages)) out.settings = { ...out.settings, ages: session.settings.ages.filter((v) => typeof v === 'string' && v.length <= 8).slice(0, 8) };
  // Rustig stoppen chosen or ended meanwhile (only a parent's choice and the card's time are in the session)
  if (typeof session.settings?.playTime === 'number') out.settings = { ...out.settings, playTime: session.settings.playTime };
  if (typeof session.settings?.playEnded === 'number') out.settings = { ...out.settings, playEnded: session.settings.playEnded };
  if (typeof session.settings?.playGlass === 'boolean') out.settings = { ...out.settings, playGlass: session.settings.playGlass };
  // Groeiend plantje of diertje: a parent's choice made meanwhile wins; a plant grown meanwhile keeps the furthest step
  // (a plant never gets smaller); a skin grown in either stays grown
  if (typeof session.settings?.growOn === 'boolean') out.settings = { ...out.settings, growOn: session.settings.growOn };
  if (SKINS.includes(session.settings?.growSkin)) out.settings = { ...out.settings, growSkin: session.settings.growSkin };
  if (session.settings?.growPlants && typeof session.settings.growPlants === 'object') {
    // the stored object as it is (entries this version does not understand stay), the session's games on top
    const stored = out.settings?.growPlants;
    const mine = stored && typeof stored === 'object' && !Array.isArray(stored) ? { ...stored } : {};
    const known = cleanPlants(mine);
    for (const [k, e] of Object.entries(cleanPlants(session.settings.growPlants))) mine[k] = furthest(known[k], e);
    out.settings = { ...out.settings, growPlants: mine };
  }
  if (Array.isArray(session.settings?.growDone)) {
    out.settings = { ...out.settings, growDone: cleanDone([...cleanDone(out.settings?.growDone), ...cleanDone(session.settings.growDone)]) };
  }
  // Voorlezen chosen meanwhile (only a parent's choice is in the session)
  if (typeof session.settings?.readAloud === 'string') out.settings = { ...out.settings, readAloud: session.settings.readAloud };
  // Voorlezen's voice chosen meanwhile (only a parent's choice is in the session)
  if (session.settings?.readAloudVoice && typeof session.settings.readAloudVoice === 'object') {
    out.settings = { ...out.settings, readAloudVoice: cleanVoices(session.settings.readAloudVoice) };
  }
  // sections switched on or off meanwhile, only when a parent did it in this session (`touched.sections`; never what the
  // migration of section-map.js wrote into a session that did not know the stored list: that would wipe it)
  // (the stored list's ids of sections this version does not know stay, as in saveHiddenSections)
  if (touched?.sections && Array.isArray(session.settings?.hiddenSections)) {
    const theirs = Array.isArray(out.settings?.hiddenSections) ? out.settings.hiddenSections : [];
    const unknown = sectionIds ? theirs.filter((v) => typeof v === 'string' && v.length <= 32 && !sectionIds.has(v)) : [];
    out.settings = { ...out.settings, hiddenSections: [...new Set([...session.settings.hiddenSections, ...unknown])] };
  }
  // the order of the sections chosen meanwhile (only a parent's choice is in the session; sectionsMet is not carried over:
  // a session that could not read the save never knew what the parent had switched off, so the step runs again)
  if (touched?.order && Array.isArray(session.settings?.sectionOrder)) out.settings = { ...out.settings, sectionOrder: cleanIds(session.settings.sectionOrder) };
  // games shown again by a parent meanwhile (the migration's list itself is never carried over: it runs again)
  if (touched?.games && Array.isArray(session.settings?.hiddenGames)) out.settings = { ...out.settings, hiddenGames: cleanGameIds(session.settings.hiddenGames) };
  // (single games switched by a parent meanwhile, flag 'ouders-spellen', are not carried over as a list: main.js notes
  // each switch and applies it to the list as read, so a game hidden before stays hidden; the review of #603)
  // "Mijn spelletjes" starred in a session that could not read the save (it started without the list): on its
  // own like micGate, so a star never brings the session's default sound and language along; the stored list
  // first, then the session's new stars, so a failed read never loses a star
  if (Array.isArray(session.settings?.favorites)) out.settings = { ...out.settings, favorites: mergeFavorites(out.settings?.favorites, session.settings.favorites) };
  return out;
}

/** Turn a successful read into the live save; false if the broken copy could not be kept. */
async function take(b, raw, now) {
  const result = migrate(raw, raw == null || isCorrupt(raw) ? readLegacy(legacySource) : null, now);
  if (result.note === 'corrupt' || result.note === 'corrupt-legacy') {
    try {
      await b.set(`${SAVE_KEY}.corrupt`, String(raw)); // keep the broken copy for a look later
    } catch {
      return { ok: false, result }; // could not keep it: do not overwrite it either
    }
  }
  return { ok: true, result };
}

/** A later attempt after a failed read: on success, merge this session in and start writing. */
function adopt({ timeoutMs = 3000 } = {}) {
  if (adopting || !pending) return adopting;
  const b = pending;
  adopting = (async () => {
    const read = await readSave(b, 1, 0, timeoutMs);
    if (!read.ok || pending !== b) return false;
    const { ok, result } = await take(b, read.raw, new Date().toISOString());
    if (!ok) return false;
    save = mergeSaves(result.save, save, settingsTouched, sectionsTouched);
    pending = null;
    backend = b;
    persist();
    // what waited for the real save (section-map.js's migration in main.js): now, on the save as it is
    for (const fn of adoptHooks.splice(0)) {
      try {
        fn();
      } catch (e) {
        console.error('storage: after the save was read', e);
      }
    }
    return true;
  })().finally(() => {
    if (adopting === attempt) adopting = null; // a later init() may have started its own
  });
  const attempt = adopting;
  return adopting;
}

/** Whether this session could not read the save yet (it plays in memory and writes nothing until it can). */
export function readFailed() {
  return !backend && !!pending;
}

/** Run `fn` once, right after a read that failed at the start succeeds later (adopt); at once if the save was read. */
export function whenSaveRead(fn) {
  if (!readFailed()) return fn();
  adoptHooks.push(fn);
}

/** Resolves when a running read-again attempt has finished (for tests). */
export function adopted() {
  return adopting || Promise.resolve(false);
}

/**
 * Load (and if needed migrate) the save. Resolves to the migrate() note, or 'read-failed'; never rejects.
 * A failed (or hanging) read never counts as an empty save: the session then runs in memory and
 * writes nothing until a later read succeeds (on visibilitychange or the next save), and then
 * merges what happened in between (mergeSaves).
 */
export async function init({
  backend: b = defaultBackend(),
  legacyStorage = globalThis.window?.localStorage,
  now = new Date().toISOString(),
  tries = 3,
  retryDelayMs = 150,
  timeoutMs = 3000,
} = {}) {
  backend = null;
  pending = null;
  adopting = null; // an attempt left over from an earlier init() belongs to its own backend
  writeFailed = false;
  settingsTouched = false;
  sectionsTouched = { sections: false, order: false, games: false };
  adoptHooks.length = 0;
  legacySource = legacyStorage;
  watchVisibility();
  const read = await readSave(b, tries, retryDelayMs, timeoutMs);
  if (!read.ok) {
    console.warn('storage: could not read the save; playing without saving until a read works');
    save = migrate(null, readLegacy(legacyStorage), now).save; // shown, never written as it is
    pending = b;
    return 'read-failed';
  }
  const { ok, result } = await take(b, read.raw, now);
  save = result.save;
  if (!ok) {
    console.warn('storage: could not keep a copy of a broken save; playing without saving');
    pending = b;
    return 'read-failed';
  }
  backend = b;
  if (result.write) persist();
  await queue;
  return result.note;
}

let watching = false;
function watchVisibility() {
  const doc = globalThis.document;
  if (watching || !doc?.addEventListener) return;
  watching = true;
  doc.addEventListener('visibilitychange', retryFailedWrite);
}

function isCorrupt(raw) {
  return migrate(raw).note === 'corrupt';
}

/** The whole document, for tests and debugging. */
export function snapshot() {
  return clone(save);
}

/**
 * Use a whole new save (Voortgang overzetten: merged or replaced, transfer.js). Only once a read
 * has worked: false when this session runs without saving (a failed read), so nothing is lost.
 * Resolves true only when the new save reached the backend; on a failed write the old save is
 * back in memory. The purchase is never taken from the new save: it stays this device's.
 */
export async function applyTransfer(next) {
  if (!backend || !isObj(next) || !isObj(next.games)) return false;
  const before = save;
  const doc = { ...clone(next), version: Math.max(VERSION, Number(next.version) || VERSION), purchase: clone(save.purchase) };
  const { save: clean } = migrate(JSON.stringify(doc));
  save = clean;
  persist();
  await queue;
  if (writeFailed) {
    save = before;
    persist(); // the old save again, so the device stays as it was
    await queue;
    return false;
  }
  return true;
}

/** Resolves when every queued write has reached the backend. */
export function flushed() {
  return queue;
}

export function loadSettings() {
  return { muted: !!save.settings.muted, lang: save.settings.lang || null };
}

export function saveSettings(settings) {
  save.settings = { ...save.settings, muted: !!settings.muted, lang: settings.lang || null };
  settingsTouched = true;
  persist();
}

/** Licht of donker (theme.js): the choice on this device, 'light' (the default, Mark 11 Dec 2026) when none
 *  (or one this version does not know) is stored; a stored 'auto' stays Automatisch. Not part of a transfer:
 *  a phone and a tablet may each look their own way. */
export function loadTheme() {
  const v = save.settings.theme;
  return v === 'auto' || v === 'dark' ? v : 'light';
}

export function saveTheme(theme) {
  if (!['auto', 'light', 'dark'].includes(theme)) return;
  save.settings = { ...save.settings, theme };
  persist(); // not settingsTouched: after a failed read only the theme is merged in, never the sound or the language
}

/** Kerstsfeer (kerst.js, flag 'kerst'): false only when a parent switched it off on this device; nothing
 *  stored (or anything else) is on. Not part of a transfer, like the theme. */
export function loadKerst() {
  return save.settings.kerst !== false;
}

export function saveKerst(on) {
  if (typeof on !== 'boolean') return;
  save.settings = { ...save.settings, kerst: on };
  persist(); // not settingsTouched, like the theme
}

/** Alleen gratis spellen (flag 'ouders-gratis', #407): true only when a parent chose it on this device. Not part of
 *  a transfer, like the theme. */
export function loadOnlyFree() {
  return save.settings.onlyFree === true;
}

export function saveOnlyFree(on) {
  if (typeof on !== 'boolean') return;
  save.settings = { ...save.settings, onlyFree: on };
  persist(); // not settingsTouched, like the theme
}

/** Leeftijden (ages.js, flag 'ouders-leeftijd'): the age bands a parent chose on this device ([]: every age; ages.js
 *  readAges cleans it). Not part of a transfer, like the theme. */
export function loadAges() {
  return Array.isArray(save.settings.ages) ? save.settings.ages.filter((v) => typeof v === 'string') : [];
}

export function saveAges(list) {
  if (!Array.isArray(list)) return;
  save.settings = { ...save.settings, ages: list.filter((v) => typeof v === 'string' && v.length <= 8).slice(0, 8) };
  persist(); // not settingsTouched, like the theme
}

/** Rustig stoppen (speeltijd.js, flag 'ouders-speeltijd', #417): the minutes a parent chose (speeltijd.js readChoice
 *  cleans it) and when the closing card came. This device only, never in a transfer, like the theme. */
export function loadPlayTime() {
  return save.settings.playTime;
}

export function savePlayTime(minutes) {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 600) return;
  save.settings = { ...save.settings, playTime: minutes };
  persist(); // not settingsTouched, like the theme
}

/** Rustig stoppen's zandlopertje: false only when a parent switched it off (speeltijd.js readGlass). This device only. */
export function loadPlayGlass() {
  return save.settings.playGlass;
}

export function savePlayGlass(on) {
  if (typeof on !== 'boolean') return;
  save.settings = { ...save.settings, playGlass: on };
  persist();
}

export function loadPlayEnded() {
  return Number.isFinite(save.settings.playEnded) ? save.settings.playEnded : 0;
}

export function savePlayEnded(ms) {
  if (!Number.isFinite(ms) || ms < 0) return;
  save.settings = { ...save.settings, playEnded: ms };
  persist();
}

/** Groeiend plantje of diertje (groeibeloning.js, flag 'ouders-groeien'): false only when a parent switched it off
 *  (groeibeloning.js readOn), the skin a parent chose (readSkin), the step each game's plant stands at and the skins
 *  grown here once. This device only, never in a transfer, like the theme. */
export function loadGrowOn() {
  return save.settings.growOn;
}

export function saveGrowOn(on) {
  if (typeof on !== 'boolean') return;
  save.settings = { ...save.settings, growOn: on };
  persist();
}

export function loadGrowSkin() {
  return save.settings.growSkin;
}

export function saveGrowSkin(skin) {
  if (!SKINS.includes(skin)) return;
  save.settings = { ...save.settings, growSkin: skin };
  persist();
}

export function loadGrowPlants() {
  return cleanPlants(save.settings.growPlants);
}

/** The step of game `key`'s plant: { s, n } (0 <= s < n <= MAX_SET); anything else is not stored. Other games' entries,
 *  and any this version does not understand, stay as they are. */
export function saveGrowPlant(key, entry) {
  if (typeof key !== 'string' || !/^[a-z][a-z0-9-]{0,23}$/.test(key)) return;
  const e = entry && { s: entry.s, n: entry.n };
  if (!e || !Number.isInteger(e.n) || e.n < 1 || e.n > MAX_SET || !Number.isInteger(e.s) || e.s < 0 || e.s >= e.n) return;
  const plants = save.settings.growPlants && typeof save.settings.growPlants === 'object' && !Array.isArray(save.settings.growPlants) ? save.settings.growPlants : {};
  if (!(key in plants) && Object.keys(cleanPlants(plants)).length >= 32) return;
  save.settings = { ...save.settings, growPlants: { ...plants, [key]: e } };
  persist();
}

export function loadGrowDone() {
  return cleanDone(save.settings.growDone);
}

export function saveGrowDone(skin) {
  if (!SKINS.includes(skin)) return;
  const list = Array.isArray(save.settings.growDone) ? save.settings.growDone : [];
  if (list.includes(skin)) return;
  save.settings = { ...save.settings, growDone: [...list, skin] };
  persist();
}

/** Voorlezen (voorlezen.js, flag 'voorlezen'): a parent's choice, 'uit', 'aan' or 'auto' (voorlezen.js readChoice
 *  cleans it). This device only, never in a transfer, like the theme. */
export function loadReadAloud() {
  return save.settings.readAloud;
}

export function saveReadAloud(choice) {
  if (!['uit', 'aan', 'auto'].includes(choice)) return;
  save.settings = { ...save.settings, readAloud: choice };
  persist(); // not settingsTouched, like the theme
}

/** Voorlezen's voice per language, as stored: { nl: 'nathalie' } (voorlezen-clips.js voiceId cleans a value). */
const cleanVoices = (v) =>
  Object.fromEntries(
    Object.entries(v && typeof v === 'object' ? v : {})
      .filter(([k, id]) => /^[a-z]{2}$/.test(k) && typeof id === 'string' && /^[a-z]{1,16}$/.test(id))
      .slice(0, 8),
  );

/** The voice a parent chose for `lang` (Settings › Voorlezen › Stem), or undefined (the default). This device only,
 *  never in a transfer, like the theme. */
export function loadReadAloudVoice(lang) {
  return cleanVoices(save.settings.readAloudVoice)[lang];
}

export function saveReadAloudVoice(lang, id) {
  if (!/^[a-z]{2}$/.test(lang) || typeof id !== 'string' || !/^[a-z]{1,16}$/.test(id)) return;
  save.settings = { ...save.settings, readAloudVoice: { ...cleanVoices(save.settings.readAloudVoice), [lang]: id } };
  persist(); // not settingsTouched, like the theme
}

/** Onderdelen op het beginscherm (sections.js, flag 'ouders-secties'): the sections a parent switched off on this
 *  device, as stored (sections.js readHidden cleans it). Not part of a transfer, like the theme. */
export function loadHiddenSections() {
  return Array.isArray(save.settings.hiddenSections) ? [...save.settings.hiddenSections] : [];
}

/** Store the sections that are off. An id this version does not know (a section a newer version added) stays in
 *  the list as it was, so a rollback never switches a parent's choice back on. */
let sectionIds = null; // the sections this version knows (the last saveHiddenSections); mergeSaves keeps the others
export function saveHiddenSections(list, known, { parent = false } = {}) {
  if (parent) sectionsTouched.sections = true;
  const keep = new Set(known);
  sectionIds = keep;
  const before = Array.isArray(save.settings.hiddenSections) ? save.settings.hiddenSections : [];
  const unknown = before.filter((v) => typeof v === 'string' && v.length <= 32 && !keep.has(v));
  const mine = (Array.isArray(list) ? list : []).filter((v) => typeof v === 'string' && keep.has(v));
  save.settings = { ...save.settings, hiddenSections: [...new Set([...mine, ...unknown])] };
  persist(); // not settingsTouched, like the theme
}

/** A list of section ids as stored: strings of a section's shape, each once, at most 16. */
const cleanIds = (list) => [...new Set((Array.isArray(list) ? list : []).filter((v) => typeof v === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(v)))].slice(0, 16);

/** The order of the sections (sections.js, flag 'ouders-volgorde'): the ids in a parent's order, as stored ([]: the
 *  default; sections.js orderedSections reads it). This device only, never in a transfer, like the theme. */
export function loadSectionOrder() {
  return cleanIds(save.settings.sectionOrder);
}

export function saveSectionOrder(list, { parent = false } = {}) {
  if (!Array.isArray(list)) return;
  if (parent) sectionsTouched.order = true;
  save.settings = { ...save.settings, sectionOrder: cleanIds(list) };
  persist(); // not settingsTouched, like the theme
}

/** The new sections (section-map.js migrateSections) this device has already started with. This device only. */
export function loadSectionsMet() {
  return cleanIds(save.settings.sectionsMet);
}

export function saveSectionsMet(list) {
  if (!Array.isArray(list)) return;
  save.settings = { ...save.settings, sectionsMet: cleanIds(list) };
  persist();
}

/** The old sections that were off when section-map.js's mapping last ran (migrateSections `base`); null: never stored
 *  (a device that met the new sections before it was kept). This device only. */
export function loadSectionsBase() {
  return Array.isArray(save.settings.sectionsBase) ? cleanIds(save.settings.sectionsBase) : null;
}

export function saveSectionsBase(list) {
  if (!Array.isArray(list)) return;
  save.settings = { ...save.settings, sectionsBase: cleanIds(list) };
  persist();
}

/** Game ids as stored: a game's id shape, each once, at most 80. */
const cleanGameIds = (list) => [...new Set((Array.isArray(list) ? list : []).filter((v) => typeof v === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(v)))].slice(0, 80);

/** The games kept hidden because their old section was off when they moved to a section that is on (section-map.js
 *  migrateSections `hiddenGames`). This device only, never in a transfer. */
export function loadHiddenGames() {
  return cleanGameIds(save.settings.hiddenGames);
}

/** `parent`: a parent showed games again on Onderdelen op het beginscherm (carried over by mergeSaves); else the
 *  migration's list (never carried over: it runs again on the save as read). */
export function saveHiddenGames(list, { parent = false } = {}) {
  if (!Array.isArray(list)) return;
  if (parent) sectionsTouched.games = true;
  save.settings = { ...save.settings, hiddenGames: cleanGameIds(list) };
  persist();
}

/** The single games a parent hid from the home screen (Onderdelen op het beginscherm, flag 'ouders-spellen'): their
 *  ids. This device only, never in a transfer; a game hidden keeps everything it saved. */
export function loadGamesOff() {
  return cleanGameIds(save.settings.gamesOff);
}

/** Always a parent's choice; after a failed read main.js applies the switches of meanwhile to the list as read. */
export function saveGamesOff(list) {
  if (!Array.isArray(list)) return;
  save.settings = { ...save.settings, gamesOff: cleanGameIds(list) };
  persist();
}

/**
 * Papegaai: has a grown-up passed the parental gate for the microphone on this device? Only this
 * yes is kept; the game itself never saves anything (a recording stays in memory). It is not part
 * of a transfer (transfer.js moves only `muted`, `lang` and the `favorites` list), so a new device asks again.
 */
export function micGatePassed() {
  return save.settings.micGate === true;
}

export function saveMicGatePassed() {
  if (save.settings.micGate === true) return;
  save.settings = { ...save.settings, micGate: true };
  settingsTouched = true;
  persist();
}

/**
 * The review card after the full version was opened (review-ask.js, flag 'review-vraag'): has it been shown on this
 * device? Only this yes is kept (never the answer, never when); not part of a transfer, so each device asks once.
 */
export function reviewAsked() {
  return save.settings.reviewAsked === true;
}

export function saveReviewAsked() {
  if (save.settings.reviewAsked === true) return;
  save.settings = { ...save.settings, reviewAsked: true };
  persist(); // not settingsTouched, like the theme
}

/** "Mijn spelletjes" (favorites.js): the starred tile keys in the order they were starred. Unknown keys are
 *  kept (a newer version may have written them); home-favorites.js shows only the tiles it has. */
export function loadFavorites() {
  return readFavorites(save.settings.favorites);
}

export function saveFavorites(list) {
  save.settings = { ...save.settings, favorites: readFavorites(list) };
  persist(); // not settingsTouched: after a failed read only the list is merged in, never the sound or the language
}

export function loadProgress(gameId) {
  const g = save.games[gameId];
  return { stars: isObj(g?.stars) ? clone(g.stars) : {} };
}

/**
 * Store a game's stars. Never lowers a level's stars: the game's own copy can be older than the
 * save (after a failed read that a later read merged in, review of PR #5), so per level the best
 * of both is kept.
 */
export function saveProgress(gameId, progress) {
  const g = isObj(save.games[gameId]) ? save.games[gameId] : {};
  const stars = isObj(g.stars) ? clone(g.stars) : {};
  for (const [id, n] of Object.entries(isObj(progress?.stars) ? progress.stars : {})) stars[id] = Math.max(stars[id] || 0, n || 0);
  save.games[gameId] = { ...g, stars };
  persist();
}

/** One result: level or puzzle `id` got `n` stars (kept only if better). */
export function recordStars(gameId, id, n) {
  saveProgress(gameId, { stars: { [id]: n } });
}

/**
 * Random play (full version): how many random boards were solved, per tier key, e.g.
 * { s4: 12, s8: 3 }. The count only ever goes up.
 */
export function loadRandomSolved(gameId) {
  const g = save.games[gameId];
  return isObj(g?.random) ? clone(g.random) : {};
}

export function recordRandomSolved(gameId, tier) {
  const g = isObj(save.games[gameId]) ? save.games[gameId] : {};
  const random = isObj(g.random) ? clone(g.random) : {};
  random[tier] = (Number(random[tier]) || 0) + 1;
  save.games[gameId] = { ...g, random };
  persist();
  return random[tier];
}

const RESERVED = new Set(['stars', 'random', 'art', 'drawings']);

/** A game's own option (e.g. Dogudoku's auto-cross), kept in its section next to `stars`. */
export function loadGameOption(gameId, key, fallback) {
  const g = save.games[gameId];
  return isObj(g) && key in g && !RESERVED.has(key) ? clone(g[key]) : fallback;
}

export function saveGameOption(gameId, key, value) {
  if (key === 'stars') throw new Error('stars go through saveProgress');
  if (key === 'random') throw new Error('random counts go through recordRandomSolved');
  if (key === 'art') throw new Error('colouring pages go through saveArt');
  if (key === 'drawings') throw new Error('drawings go through saveDrawing');
  save.games[gameId] = { ...(isObj(save.games[gameId]) ? save.games[gameId] : {}), [key]: clone(value) };
  persist();
}

/** How many generated mandalas are kept (the oldest go first); pictures are always kept. */
export const ART_KEEP = 30;

function boundArt(art) {
  // the newest ART_KEEP generated mandalas, and as many cleared ones (their "gone" markers)
  for (const gone of [false, true]) {
    const ids = Object.keys(art).filter((id) => id.startsWith('m:') && !!art[id]?.gone === gone);
    if (ids.length <= ART_KEEP) continue;
    ids.sort((a, b) => (Number(art[b]?.t) || 0) - (Number(art[a]?.t) || 0));
    for (const id of ids.slice(ART_KEEP)) delete art[id];
  }
}

/** Two versions of one colouring page: the newer one per region, the other regions kept. */
function mergeArtPage(a, b) {
  if (!isObj(a)) return clone(b);
  if (!isObj(b)) return clone(a);
  const [older, newer] = (Number(a.t) || 0) > (Number(b.t) || 0) ? [b, a] : [a, b];
  const counted = older.c || newer.c ? { c: 1 } : {};
  // fields this version does not know: from both, the newer one's winning (a rollback keeps them)
  const extra = { ...unknownFields(older, ART_FIELDS), ...unknownFields(newer, ART_FIELDS) };
  if (newer.gone) return { ...extra, t: newer.t, gone: true, ...counted };
  if (older.gone) return { ...extra, ...clone(newer), ...counted };
  return { ...extra, f: { ...(isObj(older.f) ? older.f : {}), ...(isObj(newer.f) ? newer.f : {}) }, t: newer.t, done: !!newer.done, ...counted };
}

const ART_FIELDS = ['f', 't', 'done', 'gone', 'c'];
const DRAWING_FIELDS = ['s', 't', 'gone'];
/** The fields of an entry that this version does not know (a newer one wrote them), copied. */
function unknownFields(entry, known) {
  const out = {};
  if (isObj(entry)) for (const [k, v] of Object.entries(entry)) if (!known.includes(k) && k !== '__proto__') out[k] = clone(v);
  return out;
}

const live = (entry) => isObj(entry) && !entry.gone && isObj(entry.f);

/**
 * Colouring pages: { id: { f: { regionId: colourIndex }, t: last change (ms), done: bool } }.
 * Read fresh from the save each time (a kept copy could be older than the save). Cleared pages
 * are left out.
 */
export function loadArt(gameId) {
  const g = save.games[gameId];
  const out = {};
  for (const [id, entry] of Object.entries(isObj(g?.art) ? g.art : {})) if (live(entry)) out[id] = clone({ f: entry.f, t: entry.t, done: !!entry.done });
  return out;
}

/** One page, or null. */
export function loadArtPage(gameId, id) {
  const entry = save.games[gameId]?.art?.[id];
  return live(entry) ? clone({ f: entry.f, t: entry.t, done: !!entry.done }) : null;
}

/** Whether a page was already counted as solved (random mandalas count once per page). */
export function artCounted(gameId, id) {
  return !!save.games[gameId]?.art?.[id]?.c;
}

/**
 * Store one colouring page. A page with no colour is never stored: if there was one, it is
 * cleared (kept as `{t, gone}` so a later merge carries that over). `counted` marks it counted
 * (it stays marked). Keeps at most ART_KEEP generated mandalas.
 */
export function saveArt(gameId, id, { f = {}, done = false, t = Date.now(), counted = false } = {}) {
  const g = isObj(save.games[gameId]) ? save.games[gameId] : {};
  const art = isObj(g.art) ? { ...g.art } : {};
  const fills = {};
  for (const [r, c] of Object.entries(isObj(f) ? f : {})) if (Number.isInteger(c) && c >= 0) fills[r] = c;
  const was = art[id];
  const c = counted || (isObj(was) && was.c) ? { c: 1 } : {};
  const time = Number(t) || Date.now();
  // fields a newer version wrote on this page are kept (a rollback must not wipe them)
  const rest = unknownFields(was, ART_FIELDS);
  if (!Object.keys(fills).length) {
    if (!isObj(was)) return;
    art[id] = { ...rest, t: time, gone: true, ...c };
  } else art[id] = { ...rest, f: fills, t: time, done: !!done, ...c };
  boundArt(art);
  save.games[gameId] = { ...g, art };
  persist();
}

/**
 * Throw a colouring page away ("my pictures"): it becomes a `{t, gone}` marker, so a later merge or
 * transfer carries the delete over and an older copy of the page never comes back. The marker's
 * time is always newer than the page's own. Fields this version does not know are kept (the
 * colours and `done` are not). False when there was no coloured page to throw away.
 */
export function deleteArt(gameId, id, t = Date.now()) {
  const g = save.games[gameId];
  const was = g?.art?.[id];
  if (!live(was)) return false;
  const { f, done, gone, ...rest } = was;
  const art = { ...g.art, [id]: { ...rest, t: Math.max(Number(t) || Date.now(), (Number(was.t) || 0) + 1), gone: true } };
  boundArt(art);
  save.games[gameId] = { ...g, art };
  persist();
  return true;
}

// ---------- drawings (Tekenen) ----------
// The text format is web/games/tekenen/drawing.js's (DRAWING_MAX, DRAWING_RE, isDrawingText).

/** At most this many drawings (a new one beyond it is refused), and as many "deleted" markers. */
export const DRAWINGS_KEEP = 100;

const liveDrawing = (e) => isObj(e) && !e.gone && typeof e.s === 'string' && e.s.length > 0;

/** Only the "deleted" markers are trimmed (the newest stay); a drawing itself is never dropped here. */
function boundGone(d) {
  const ids = Object.keys(d).filter((id) => !liveDrawing(d[id]));
  if (ids.length <= DRAWINGS_KEEP) return;
  ids.sort((a, b) => (Number(d[b]?.t) || 0) - (Number(d[a]?.t) || 0));
  for (const id of ids.slice(DRAWINGS_KEEP)) delete d[id];
}

/**
 * Merge drawings into `mine` (changed in place): per drawing the newer one wins (a drawing is one
 * picture, not parts), a drawing deleted later stays deleted. The drawings `mine` already has
 * are never pushed out: if the album would hold more than DRAWINGS_KEEP, the oldest of the
 * drawings that came in are left out. Returns how many were left out.
 */
export function mergeDrawings(mine, incoming) {
  const had = new Set(Object.keys(mine).filter((id) => liveDrawing(mine[id])));
  const before = {};
  for (const [id, entry] of Object.entries(isObj(incoming) ? incoming : {})) {
    if (!isObj(entry)) continue;
    if (!isObj(mine[id]) || (Number(entry.t) || 0) > (Number(mine[id].t) || 0)) {
      before[id] = mine[id];
      // the fields of mine this version does not know stay under the newer drawing's (a rollback)
      mine[id] = { ...unknownFields(mine[id], DRAWING_FIELDS), ...clone(entry) };
    }
  }
  const live = Object.keys(mine).filter((id) => liveDrawing(mine[id]));
  let over = live.length - DRAWINGS_KEEP;
  let dropped = 0;
  if (over > 0) {
    const extra = live.filter((id) => !had.has(id)).sort((a, b) => (Number(mine[a].t) || 0) - (Number(mine[b].t) || 0));
    for (const id of extra) {
      if (over <= 0) break;
      if (isObj(before[id])) mine[id] = before[id]; // its own "deleted" marker comes back
      else delete mine[id];
      over--;
      dropped++;
    }
  }
  boundGone(mine);
  return dropped;
}

/** Every kept drawing: { id: { s, t } } (deleted ones are left out). Read fresh each time. */
export function loadDrawings(gameId) {
  const d = save.games[gameId]?.drawings;
  const out = {};
  for (const [id, e] of Object.entries(isObj(d) ? d : {})) if (liveDrawing(e)) out[id] = { s: e.s, t: Number(e.t) || 0 };
  return out;
}

/** One drawing, or null. */
export function loadDrawing(gameId, id) {
  const e = save.games[gameId]?.drawings?.[id];
  return liveDrawing(e) ? { s: e.s, t: Number(e.t) || 0 } : null;
}

export function countDrawings(gameId) {
  return Object.keys(loadDrawings(gameId)).length;
}

/**
 * Store one drawing as its text (drawing.js pack). An empty text deletes it (kept as `{t, gone}`
 * so a later merge carries that over). Refused (false, nothing changes): a text that is too long,
 * has other characters or holds no stroke, and a new drawing when there are DRAWINGS_KEEP
 * already. Fields this version does not know are kept.
 */
export function saveDrawing(gameId, id, s, t = Date.now()) {
  if (typeof id !== 'string' || !id || (s !== '' && !isDrawingText(s))) return false;
  const g = isObj(save.games[gameId]) ? save.games[gameId] : {};
  const drawings = isObj(g.drawings) ? { ...g.drawings } : {};
  const time = Number(t) || Date.now();
  const was = drawings[id];
  const { gone, s: oldText, ...rest } = isObj(was) ? was : {};
  if (!s) {
    if (!isObj(was)) return true;
    drawings[id] = { ...rest, t: time, gone: true };
  } else {
    if (!liveDrawing(was) && Object.values(drawings).filter(liveDrawing).length >= DRAWINGS_KEEP) return false;
    drawings[id] = { ...rest, s, t: time };
  }
  boundGone(drawings);
  save.games[gameId] = { ...g, drawings };
  persist();
  return true;
}

/**
 * Throw a kept drawing away ("my drawings"): saveDrawing with an empty text, so it becomes a
 * `{t, gone}` marker with the fields this version does not know kept. The marker's time is always
 * newer than the drawing's own, so a merge never brings that copy back. False when there was no
 * kept drawing with this id.
 */
export function deleteDrawing(gameId, id, t = Date.now()) {
  const e = save.games[gameId]?.drawings?.[id];
  if (!liveDrawing(e)) return false;
  return saveDrawing(gameId, id, '', Math.max(Number(t) || Date.now(), (Number(e.t) || 0) + 1));
}

// ---------- the website's code (unlock-code.js; never used in the apps) ----------

const isWebUnlock = (v) => isObj(v) && typeof v.code === 'string' && v.code.length > 0 && v.code.length <= 200;

/** The kept code with its activation state, or null. Only the shape is checked here; unlock-code.js
 *  verifies the signature at every start. */
export function loadWebUnlock() {
  const w = save.webUnlock;
  // `pending` (the apps, #174): a code this version still has to count once; only ever true or absent
  return isWebUnlock(w) ? { code: w.code, activated: w.activated === true, retried: w.retried === true, ...(w.pending === true ? { pending: true } : {}) } : null;
}

/** Keep a code that passed (or clear it with null: tampered, revoked, over the device limit). */
export function saveWebUnlock(entry) {
  // the same code again: fields a newer version kept with it stay (a rollback must not wipe them)
  const rest = isWebUnlock(save.webUnlock) && isWebUnlock(entry) && save.webUnlock.code === entry.code ? save.webUnlock : {};
  if (isWebUnlock(entry)) {
    const { pending: _was, ...keepRest } = rest;
    save.webUnlock = { ...keepRest, code: entry.code, activated: entry.activated === true, retried: entry.retried === true, ...(entry.pending === true ? { pending: true } : {}) };
  }
  else delete save.webUnlock;
  persist();
}

/** The iOS app: the App Store confirmed the full version on this device (billing-native.js `kept`, bazibo #501).
 *  StoreKit 1 never reports a finished purchase again at a later start, so this is what keeps it open. Beside
 *  `owned` in `purchase`, which never travels in a transfer: it is this device's. */
export const appleCache = {
  get() {
    return save.purchase?.apple === true;
  },
  set(on) {
    if ((save.purchase?.apple === true) === !!on) return;
    const { apple: _was, ...rest } = save.purchase || {};
    save.purchase = on ? { ...rest, apple: true } : rest;
    persist();
  },
};

export const fullCache = {
  get() {
    return save.purchase?.owned === true;
  },
  set(owned) {
    if (save.purchase.owned === !!owned) return;
    save.purchase = { ...save.purchase, owned: !!owned };
    persist();
  },
};
