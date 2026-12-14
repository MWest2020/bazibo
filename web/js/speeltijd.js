// Rustig stoppen (#417, release flag 'ouders-speeltijd'; the default "stoppen ja" to the question in mail
// 1a27545f3edad678, 14 Dec 2026): a parent picks a play time in Settings › Voor ouders, behind the parental gate.
// When it is up, Bazibo waits for a calm moment (a menu or the home screen, never in the middle of a game, so nothing
// in progress is lost) and then shows one calm closing card: the shapes go to sleep. Only a grown-up opens the app
// again before the rest is over. No timer is ever shown to the child, nothing counts down on screen, and everything
// stays on this device (settings.playTime, settings.playEnded; never in a transfer, never sent).
//
// Pure, so tests/speeltijd.test.js can check it with a fake clock.

/** The choices in minutes; 0 is off (the default). */
export const CHOICES = Object.freeze([0, 10, 20, 30]);
/** Hidden this long (the app closed or in the background), a new play session starts at zero. */
export const NEW_SESSION_MS = 10 * 60 * 1000;
/** After the closing card the app opens on it again for this long, unless a grown-up opened it. */
export const REST_MS = 30 * 60 * 1000;

/** A stored choice, as one of CHOICES (anything else: off). */
export function readChoice(v) {
  return CHOICES.includes(v) ? v : 0;
}

/** Whether the closing card still stands at `now` (ended at `endedAt`, a time in ms; a clock set back: no). */
export function resting(endedAt, now) {
  return Number.isFinite(endedAt) && endedAt > 0 && now >= endedAt && now - endedAt < REST_MS;
}

/** A screen where stopping loses nothing: the home screen, Settings, a game's menu, level list or picker (Kleurplaten's
 *  and Tekenen's lists, Piano's songs, Drumstel's rhythms). */
export function calmScreen(name) {
  return typeof name === 'string' && (name === 'home' || name === 'settings' || name === 'levels' || /-(menu|levels|list|songs)$/.test(name));
}

/**
 * The play clock: counts only while the app is visible; hidden for NEW_SESSION_MS or longer, it starts again.
 * `now`: a function giving ms. Returns { visible(on), used(), due(minutes), reset() }.
 */
export function createClock({ now = Date.now, visible = true } = {}) {
  let used = 0;
  let since = visible ? now() : null; // when it last became visible (null while hidden)
  let hiddenAt = visible ? null : now();
  return {
    visible(on) {
      const t = now();
      if (on && since === null) {
        if (hiddenAt !== null && t - hiddenAt >= NEW_SESSION_MS) used = 0;
        since = t;
        hiddenAt = null;
      } else if (!on && since !== null) {
        used += Math.max(0, t - since);
        since = null;
        hiddenAt = t;
      }
    },
    used() {
      return used + (since === null ? 0 : Math.max(0, now() - since));
    },
    due(minutes) {
      const m = readChoice(minutes);
      return m > 0 && this.used() >= m * 60 * 1000;
    },
    reset() {
      used = 0;
      since = since === null ? null : now();
    },
  };
}
