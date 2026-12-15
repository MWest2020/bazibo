// Rustig stoppen (#417, release flag 'ouders-speeltijd'; the default "stoppen ja" to the question in mail
// 1a27545f3edad678, 14 Dec 2026): a parent picks a play time in Settings › Voor ouders, behind the parental gate.
// When it is up, Bazibo waits for a calm moment (a menu or the home screen, never in the middle of a game, so nothing
// in progress is lost) and then shows one calm closing card: the shapes go to sleep. Only a grown-up opens the app
// again before the rest is over. The one clock the child sees is the zandlopertje (Mark, 15 Dec 2026: "ik vroeg een
// zandloper als klok. Bijna op: je vriendjes gaan slapen. zandloper leeg. spelletje afmaken en daarna: iedereen
// slaapt."): sand that runs down, never a number, a ticking or a flash; almost out, the friends yawn once ("Je vriendjes
// gaan bijna slapen."); empty, the game in progress is finished first, then "Iedereen slaapt". Everything stays on this
// device (settings.playTime, settings.playEnded, settings.playGlass; never in a transfer, never sent).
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

// ---------- het zandlopertje (Mark, 15 Dec 2026: "In de vorm van een zandlopertje dat op de voorgrond?") ----------
// While a play time is set (and a parent left the hourglass on), a small hourglass stands in a corner of every screen.
// Its sand runs down slowly with the play clock: no numbers, no ticking, no flashing. Only a parent, through the gate,
// sees the minutes that are left.

/** How often the sand is drawn again (it moves by a slow CSS transition in between; never a counter). */
export const GLASS_STEP_MS = 15 * 1000;

/** The share of sand still on top: 1 at the start, 0 when the time is up (`used` ms of `minutes`; off: 1). */
export function sandLeft(used, minutes) {
  const m = readChoice(minutes);
  if (!m || !Number.isFinite(used)) return 1;
  return Math.max(0, Math.min(1, 1 - used / (m * 60 * 1000)));
}

/** Whole minutes left for the parent's card, rounded up (0 when the time is up; off: 0). */
export function minutesLeft(used, minutes) {
  const m = readChoice(minutes);
  if (!m || !Number.isFinite(used)) return 0;
  return Math.min(m, Math.max(0, Math.ceil((m * 60 * 1000 - used) / 60000)));
}

/** The sand almost out (Mark, 15 Dec 2026: "Bijna op: je vriendjes gaan slapen"): this long before the end, once. */
export const ALMOST_MS = 2 * 60 * 1000;

/** Is the sand almost out: some left, ALMOST_MS or less (off: never). */
export function almostOut(used, minutes) {
  const m = readChoice(minutes);
  if (!m || !Number.isFinite(used)) return false;
  const left = m * 60 * 1000 - used;
  return left > 0 && left <= ALMOST_MS;
}

/** The friends yawning (Blokje a square, Bol a circle, Punt a triangle; eyes half shut, a round open mouth), for the
 *  "bijna slapen" moment. No ids, url(#), <use>, styles or text. `colours`: [square, circle, triangle]. */
export function yawnSvg(colours) {
  const [a, b, c] = colours;
  const ink = '#28245c';
  const sleepy = (x, y) => `<path d="M${x - 8} ${y}q3.5 -2.5 7 0M${x + 1} ${y}q3.5 -2.5 7 0" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
  const yawn = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="4.4" fill="${ink}"/>`;
  return `<svg class="speeltijd-yawn" viewBox="0 0 132 48" aria-hidden="true" focusable="false">
<rect x="6" y="8" width="34" height="34" rx="6" fill="${a}"/>${sleepy(23, 21)}${yawn(23, 32)}
<circle cx="66" cy="25" r="18" fill="${b}"/>${sleepy(66, 20)}${yawn(66, 31)}
<path d="M108 6L128 42H88Z" fill="${c}" stroke-linejoin="round"/>${sleepy(108, 27)}${yawn(108, 36)}
</svg>`;
}

/** The stored choice whether the hourglass shows: on unless a parent switched it off. */
export const readGlass = (v) => v !== false;

/**
 * The hourglass as SVG (no ids, url(#), <use>, styles or text): wooden caps, two glass bulbs, the sand on top and the
 * heap below for `left` (0..1), and while sand is on top a thin stream through the neck. The bulbs are triangles
 * meeting at the neck, so the sand's level follows the square root of what is left (the same amount, not the same
 * height, runs through each minute).
 */
export function glassSvg(left) {
  const f = Math.max(0, Math.min(1, Number(left) || 0));
  const H = 19;
  const W = 10;
  const r = (n) => Math.round(n * 10) / 10;
  // top: the sand under its level, down to the neck at (20, 27)
  const kt = Math.sqrt(f);
  const yt = 27 - H * kt;
  const top = f > 0.002 ? `<path d="M${r(20 - W * kt)} ${r(yt)}H${r(20 + W * kt)}L20 27Z" fill="#f2b33d"/>` : '';
  // below: the heap from the floor (48) up to its level; the bulb narrows to the neck at (20, 29)
  const yb = 48 - H * (1 - kt);
  const wb = (W * (yb - 29)) / H;
  const heap = f < 0.998 ? `<path d="M${r(20 - wb)} ${r(yb)}H${r(20 + wb)}L30 48H10Z" fill="#f2b33d"/>` : '';
  const stream = f > 0.002 && f < 0.998 ? `<path d="M20 27V${r(yb)}" stroke="#e0a02e" stroke-width="1.2"/>` : '';
  return `<svg class="speeltijd-glass-svg" viewBox="0 0 40 56" aria-hidden="true" focusable="false">
<path d="M8.5 7H31.5L21.6 28L31.5 49H8.5L18.4 28Z" fill="#eef7ff" stroke="#7d8fb3" stroke-width="1.8" stroke-linejoin="round"/>
${top}${stream}${heap}
<rect x="5" y="2" width="30" height="6" rx="3" fill="#c99556" stroke="#a0713a" stroke-width="1.4"/>
<rect x="5" y="48" width="30" height="6" rx="3" fill="#c99556" stroke="#a0713a" stroke-width="1.4"/>
<path d="M12.5 11L16 19" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
</svg>`;
}
