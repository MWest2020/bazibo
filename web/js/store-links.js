// The store links on bazibo.nl ("Download in Google Play", "Download in de App Store"). They are for
// parents on the website only: inside the Android or iOS app a child must never get a link to a
// store. So every element marked `data-store-links` ships `hidden` and is only shown when this
// script runs on the website. In the app (Capacitor's bridge, or the app's own address
// https://localhost on Android and capacitor://localhost on iOS) it stays hidden, and with
// scripts off it stays hidden too.
// The same goes for `data-web-only` blocks on the parents' pages (privacy, terms): what they say about
// the website's unlock code (unlock-code.js) is never shown inside the app (Google Play's payments
// policy: no pointer to another way to pay for digital goods in the app).
// Used as a module by the home screen (main.js) and by the parents' pages (Plannen, Roadmap,
// privacy, terms).

import { IOS_STORE_PURCHASE } from './billing-native.js';
import { PARTNER_BUILD } from './partner-build.js';
import { partnerFullOn } from './unlock.js';
import { RELEASE, resolveFlags, showReleased, useFlags } from './release.js';
import { TEST_BUILD } from './test-build.js';
import { acceptLook, testBuildOn } from './test-unlock.js';

export const PLAY_URL = 'https://play.google.com/store/apps/details?id=work.westerweel.bazibo';
// Bazibo in the App Store (live since Dec 2026; Mark, 17 Dec 2026: "bazibo.nl needs the link to the apple appstore").
// The address without a country: Apple sends a visitor to the store of their own country. No tracking parameters.
export const APP_STORE_URL = 'https://apps.apple.com/app/id6842174422';

// Settings › Voor ouders: "Volg Bazibo op Instagram" (Mark, 9 Dec 2026: "misschien in de settings
// pagina doorverwijzen naar onze instagram? eventueel achter ouder lock?"; flag 'ouders-instagram').
// The website and the apps both have it, always behind the parental gate (main.js): a plain address,
// nothing loaded from Instagram, no tracking parameters (tests/ouders-instagram.test.js).
export const INSTAGRAM_URL = 'https://www.instagram.com/bazibo_app/';

/** True inside the Android or iOS app (pure: pass a stand-in window in the tests). */
export function inApp(win) {
  if (!win) return false;
  if (win.Capacitor?.isNativePlatform?.()) return true;
  const loc = win.location || {};
  if (loc.protocol === 'capacitor:') return true;
  return loc.protocol === 'https:' && loc.hostname === 'localhost';
}

/** Shows the store links on the website; leaves them hidden in the app. Returns whether shown. */
export function showStoreLinks(doc, win) {
  if (!doc || inApp(win)) return false;
  for (const el of doc.querySelectorAll('[data-store-links], [data-web-only]')) el.hidden = false;
  return true;
}

/** The iOS app: its bridge says so, or its own address (capacitor://localhost) does. */
const iosApp = (win) => win?.Capacitor?.getPlatform?.() === 'ios' || win?.location?.protocol === 'capacitor:';

/**
 * In an app that sells nothing (the iOS app while its App Store purchase is off, js/free-only.js)
 * the parents' pages leave out what they say about buying (`data-sales`): the app has nothing to
 * buy. Returns how many blocks were hidden.
 */
export function hideSales(doc, win, iosOn = IOS_STORE_PURCHASE, partner = PARTNER_BUILD) {
  // the partner build of the Android app (js/partner-build.js) has the full version built in: nothing to buy either
  const sellsNothing = (iosApp(win) && !iosOn) || partnerFullOn(partner, win);
  if (!doc || !inApp(win) || !sellsNothing) return 0;
  const els = [...doc.querySelectorAll('[data-sales]')];
  for (const el of els) el.hidden = true;
  return els.length;
}

if (globalThis.document && globalThis.window) {
  showStoreLinks(document, window);
  hideSales(document, window);
  // Plannen / Roadmap and the other parents' pages: a line only once its release flag is on. A flag set to 'test' is on
  // here exactly as in the app (main.js TEST_ON): in the test build on the acceptance host, never where players are;
  // there its block gets the red mark (release.js markTest) and the page the thin red bar (acceptLook)
  const testOn = testBuildOn(TEST_BUILD, { host: window.location?.hostname, native: inApp(window) });
  const flags = resolveFlags(RELEASE, testOn);
  useFlags(flags, testOn);
  showReleased(document, flags);
  if (testOn) acceptLook(document);
}
