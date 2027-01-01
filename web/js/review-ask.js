// The review card after the full version was opened (release flag 'review-vraag'; Mark, chat of 1 Jan 2027: "can we do
// a popup in bazibo after full version unlock asking to review?"). Once per device, right after a parent bought the
// full version or entered a code that opened it, still in the parent's flow behind the gate; never after a restore,
// never for a code that was already there, never anywhere a child plays. Nothing is sent: only "shown" is kept on this
// device (storage.js reviewAsked), never the answer. No question about how they like it first, no reward.
//
// What each store allows (the rules and their sources: docs/reference/full-version.md#the-review-card):
//   - website: the card with the Google Play and App Store pages, each opened in a new tab (a parent who came by the
//     mail's link, which has no gate, passes the gate first);
//   - Android app: the card, and "Review schrijven" opens Bazibo's Play Store page. Google's In-App Review API may not be
//     started from a button or after a question of our own; for a button Google says to open the Play Store instead.
//   - iOS app: no card of ours. App Store Review Guideline 5.6.1 disallows custom review prompts; only Apple's own
//     request (StoreKit requestReview), a few seconds after the happy card shows, and only once the app carries a
//     plugin for it (`InAppReview`, not in the apps yet: that needs Mark's word and a store version). Without it, nothing.

import { PLAY_URL, APP_STORE_URL } from './store-links.js';

export const REVIEW_FLAG = 'review-vraag';
/** How long the happy card shows before the iOS app asks Apple (Apple: not as the result of a tap, not mid-task). */
export const IOS_WAIT_MS = 2000;
/** The Capacitor plugin that wraps Apple's request (@capacitor-community/in-app-review registers this name). */
export const IOS_PLUGIN = 'InAppReview';

/** 'web', 'android' or 'ios': where the page runs (the Capacitor bridge says which app). */
export function reviewPlatform(win) {
  const cap = win?.Capacitor;
  if (!cap?.isNativePlatform?.()) return 'web';
  return cap.getPlatform?.() === 'ios' ? 'ios' : 'android';
}

/** The card's buttons that leave for a store, as [string key, address]: none on iOS (Apple allows no card of ours). */
export function reviewLinks(platform) {
  if (platform === 'web') return [['review.play', PLAY_URL], ['review.apple', APP_STORE_URL]];
  if (platform === 'android') return [['review.yes', PLAY_URL]];
  return [];
}

/** Apple's own request through the plugin, or null when the app has none (then the iOS app asks nothing). */
export function iosSystemReview(win) {
  const cap = win?.Capacitor;
  if (!cap?.isPluginAvailable?.(IOS_PLUGIN)) return null;
  const plugin = cap.Plugins?.[IOS_PLUGIN];
  return typeof plugin?.requestReview === 'function' ? () => plugin.requestReview() : null;
}

/**
 * The review card's logic, with everything it touches passed in (main.js; tests/review-ask.test.js):
 * `on()` the flag; `asked()` / `markAsked()` the device's one yes (storage.js); `platform` from reviewPlatform;
 * `show(card)` / `hide()` the overlay; `t` the strings; `open(url)` leaves the app (main.js openOutside: the system
 * browser or Play Store app in the app, a new tab on the website); `askParent(fn)` the gate; `systemReview` Apple's
 * request or null; `wait(fn, ms)` a timer.
 */
export function createReviewAsk({ on, asked, markAsked, platform, show, hide, t, open, askParent, systemReview = null, wait = setTimeout }) {
  const due = () => !!on() && !asked();

  /**
   * The parent pressed Verder on the happy card after a purchase or a code: the card once (website, Android app),
   * then `next` (what Verder did before). `passed`: the parent came through the gate in this flow (buying, or a code
   * typed in behind it); the mail's link came without one, so its store buttons ask first.
   */
  function afterUnlock(next, { passed = false } = {}) {
    const links = reviewLinks(platform);
    if (!due() || !links.length) return next();
    markAsked(); // shown once, whatever is pressed (or if the app is closed now)
    const leave = (url) => {
      const go = () => {
        hide();
        next();
        open(url);
      };
      return passed ? go : () => askParent(go);
    };
    show({
      title: t('review.title'),
      text: t('review.text'),
      marks: { text: REVIEW_FLAG },
      buttons: [...links.map(([key, url], i) => [t(key), i ? 'big secondary' : 'big primary', leave(url)]), [t('common.later'), 'big secondary', next]],
    });
  }

  /** The happy card after a purchase or a code is showing: the iOS app asks Apple a moment later (once), if it can. */
  function whileUnlocked() {
    if (platform !== 'ios' || !systemReview || !due()) return;
    wait(() => {
      if (!due()) return;
      markAsked();
      try {
        Promise.resolve(systemReview()).catch(() => {}); // Apple decides whether anything shows; nothing is ours to handle
      } catch {
        // the plugin failed: the parent simply sees nothing
      }
    }, IOS_WAIT_MS);
  }

  return { afterUnlock, whileUnlocked };
}
