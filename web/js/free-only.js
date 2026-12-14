// The app that sells nothing: the iOS app while its App Store purchase is off (IOS_STORE_PURCHASE in
// billing-native.js, until Mark signs Apple's Paid Apps agreement; docs/how-to/ios.md). There the
// free part is the whole app, shown as complete: no "Volledige versie" fold, no padlocks, no line
// about the last free round and no "more" button that leads to an offer. Apple reviews an app that
// shows content it cannot sell as incomplete (guidelines 2.1 and 3.1.1), so the iOS app shows only
// what a child can play. Android and the website never enter this mode.
//
// How: one class on <html> (`free-only`), which style.css uses to hide every locked choice (the
// fold, `.locked`, `[data-sales]`), and a few strings made neutral (freeOnlyStrings). The shell's
// offerUnlock does nothing in this mode, so a "more" button just lands on the game's menu.
import { allStrings, addStrings } from './i18n.js';

// "That was the last free round." / "You finished all the free levels!": nothing left to say
const LAST_FREE = /^[a-z]+\.(lastFree|allFree)$/;
// the end-of-free-part button ("Meer levels", "Meer rondes", ...) that leads to the offer
const MORE = /^[a-z]+\.more(Rounds)?$/;
const NOT_AN_OFFER = new Set(['settings.more']); // the settings' full-version block, hidden anyway

/** The strings the free-only app says differently, per language (pure: pass the tables). */
export function freeOnlyStrings(tables = allStrings()) {
  const out = {};
  for (const [lang, table] of Object.entries(tables)) {
    out[lang] = {};
    for (const key of Object.keys(table)) {
      if (LAST_FREE.test(key)) out[lang][key] = '';
      else if (MORE.test(key) && !NOT_AN_OFFER.has(key)) out[lang][key] = table['freeOnly.pickAnother'];
    }
  }
  return out;
}

/** Is the free-only mode on? (A game asks when its own words would offer the full version.) Also while a parent
 *  chose Alleen gratis spellen (setFreeChoice). */
export function isFreeOnly(doc = globalThis.document) {
  const list = doc?.documentElement?.classList;
  return !!list && (list.contains('free-only') || list.contains('free-choice'));
}

// Alleen gratis spellen (#407, release flag 'ouders-gratis'): a parent who does not want to buy hides everything of
// the full version on this device, so the child stops tapping on padlocks. The same look as the app that sells
// nothing, with one difference: the class is `free-choice`, which leaves `[data-sales]` (Plannen, Over Bazibo's
// word about the price) and Settings' own full-version block alone, so a parent can still buy or enter a code there.
// Switching it off puts the words back as they were.
let before = null; // the strings the choice renamed, as they were
// words the choice keeps: Tekenen's "Meer kleuren" is a free tool's name, not an offer
const KEEP = new Set(['teken.more']);

/** Is a parent's Alleen gratis spellen on? (Not the app that sells nothing.) */
export function isFreeChoice(doc = globalThis.document) {
  return !!doc?.documentElement?.classList.contains('free-choice');
}

/** A parent's choice on (`on`) or off; `doc` and `strings` ({ allStrings, addStrings }) for the tests. */
export function setFreeChoice(on, doc = document, strings = { allStrings, addStrings }) {
  const list = doc.documentElement.classList;
  if (!!on === list.contains('free-choice')) return;
  if (on) {
    const tables = strings.allStrings();
    const over = freeOnlyStrings(tables);
    for (const keys of Object.values(over)) for (const k of KEEP) delete keys[k];
    before = {};
    for (const [lang, keys] of Object.entries(over)) {
      before[lang] = {};
      for (const key of Object.keys(keys)) before[lang][key] = tables[lang][key];
    }
    list.add('free-choice');
    strings.addStrings(over);
  } else {
    list.remove('free-choice');
    if (before) strings.addStrings(before);
    before = null;
  }
}

/** Turn the free-only mode on (once, at start, before a game draws its menu). */
export function enterFreeOnly(doc = document) {
  doc.documentElement.classList.add('free-only');
  addStrings(freeOnlyStrings());
}
