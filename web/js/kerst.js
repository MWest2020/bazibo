// Kerstsfeer: a temporary Christmas layer over the app (release flag 'kerst'; Mark's mail of 13 Dec 2026:
// "Misschien ook een kerstlayer over alles maken? Is dat doable? Dus tijdelijk sneeuw etc").
//
// What it is: light snow falling over the home screen, Settings and the games' menus (never over a play
// screen, where it would distract a young child or hide the board), a garland along the home screen's top,
// a snow cap on the logo and on the sections of tiles, and snow on Mijn tuintje's hills and fence. Static
// art only with reduced motion: no falling snow then. Parents switch it off in Settings (Kerstsfeer
// Aan / Uit, kept in the save on this device only, never transferred). No network, no tracking: the art is
// drawn in code (js/kerst-layer.js) and the CSS is in css/style.css behind `html.kerst`.
//
// Only in a window of dates (KERST_WINDOW below: change the two dates there and nothing else) and only
// while the flag is on. Outside the window, with the flag off or switched off by a parent, nothing loads:
// main.js imports js/kerst-layer.js (the art and the DOM) only when kerstOn() says yes.
//
// Pure: everything here takes what it needs as arguments (tests/kerst.test.js).

/** The dates it shows, both days included, on the device's own calendar: month and day, 'MM-DD'. A window
 *  that ends before it starts runs over New Year (13 December to 6 January). */
export const KERST_WINDOW = Object.freeze({ from: '12-13', to: '01-06' });

const md = (s) => {
  const m = /^(\d\d)-(\d\d)$/.exec(String(s));
  return m ? Number(m[1]) * 100 + Number(m[2]) : NaN;
};

/** Whether `date` (a Date, on the device's local calendar) falls in the window. */
export function inKerstWindow(date, win = KERST_WINDOW) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
  const from = md(win?.from);
  const to = md(win?.to);
  if (Number.isNaN(from) || Number.isNaN(to)) return false;
  const d = (date.getMonth() + 1) * 100 + date.getDate();
  return from <= to ? d >= from && d <= to : d >= from || d <= to;
}

/** A stored choice: only an explicit `false` (a parent switched it off) is off; nothing stored is on. */
export const cleanKerst = (v) => v !== false;

/** Whether Settings offers the switch: the flag on and the date in the window. */
export const kerstOffered = ({ flag, date, win = KERST_WINDOW }) => flag === true && inKerstWindow(date, win);

/** Whether the layer shows: offered, and not switched off by a parent. */
export const kerstOn = ({ flag, date, choice, win = KERST_WINDOW }) => kerstOffered({ flag, date, win }) && cleanKerst(choice);

/** The screens with snow: the home screen (the games), Settings and Over Bazibo, and every game's menu
 *  (`<id>-menu`, Bubbels' `levels`, Dogudoku's and Picturedoku's `-levels`, Kleurplaten's, Tekenen's and
 *  Drumstel's `-list`, Piano's `-songs`). Never a play screen, and not Kleurplaten's Van een foto (the camera). */
export const SNOW_SCREENS = Object.freeze(['home', 'settings', 'about', 'levels']);
export const snowScreen = (name) => typeof name === 'string' && (SNOW_SCREENS.includes(name) || /-(menu|list|levels|songs)$/.test(name));

/** How many flakes fall: none with reduced motion; fewer on a small device (2 GB of memory or less, or
 *  2 cores or fewer: what the browser says, nothing stored or sent); a few more on a wide screen. */
export const FLAKES = Object.freeze({ low: 10, normal: 18, wide: 26 });
export function flakeCount({ reduced = false, memory, cores, width = 390 } = {}) {
  if (reduced) return 0;
  const low = (typeof memory === 'number' && memory <= 2) || (typeof cores === 'number' && cores <= 2);
  if (low) return FLAKES.low;
  return width >= 900 ? FLAKES.wide : FLAKES.normal;
}

/** A small, seeded random (the same snow every start, so screenshots and tests repeat). */
export function seeded(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Each flake: where it starts across (percent), its size (px), how long a fall takes (s), its delay (a
 *  negative one: the snow is already falling at the start), its sway (px) and whether it is a crystal
 *  (one in four) or a round flake. Slow and calm: 11 to 19 s a fall. Sizes: round 6 to 11 px, crystals 15 to
 *  22 px (Mark, 13 Dec 2026: "Sneeuw mag iets duidelijker"; it was 4 to 9 and 12 to 18). */
export function flakes(n, rand = seeded(1213)) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const dur = 11 + rand() * 8;
    const crystal = k % 4 === 3;
    out.push({
      x: Math.round(((k + rand()) / n) * 1000) / 10,
      size: crystal ? Math.round(15 + rand() * 7) : Math.round(6 + rand() * 5),
      dur: Math.round(dur * 10) / 10,
      delay: -Math.round(rand() * dur * 10) / 10,
      sway: Math.round(8 + rand() * 16),
      swayDur: Math.round((3 + rand() * 3) * 10) / 10,
      crystal,
    });
  }
  return out;
}

/** Rustige sneeuw on every platform (release flag 'kerst-rustig'; docs/reference/android-vitals.md): after
 *  REST_MS without a touch, a key or a scroll the falling snow rests (off the page, so the WebView draws no
 *  frames for it) and the settling snow along the bottom stands still; the next touch brings it back. Why:
 *  falling snow makes the WebView draw every frame for as long as a menu is open, and on Qualcomm Adreno
 *  tablets the GPU driver crashes in that drawing now and then (Play vitals, 1.19.2 to 1.22.0). Mark, 28 Dec 2026: "Op elk platform." */
export const REST_MS = 60000;

/**
 * The idle timer. `onRest()` once REST_MS (or `ms`) passed since the start or the last poke(); `onWake()` on the
 * first poke() after that. `later(fn, ms)` / `cancel(id)` are setTimeout / clearTimeout (tests pass their own).
 * Returns { poke(), stop(), resting() }.
 */
export function restAfterIdle({ ms = REST_MS, onRest, onWake, later = (fn, t) => setTimeout(fn, t), cancel = (id) => clearTimeout(id) } = {}) {
  let timer = null;
  let resting = false;
  let stopped = false;
  const arm = () => {
    if (timer !== null) cancel(timer);
    timer = later(() => {
      timer = null;
      if (stopped || resting) return;
      resting = true;
      onRest?.();
    }, ms);
  };
  arm();
  return {
    poke() {
      if (stopped) return;
      if (resting) {
        resting = false;
        onWake?.();
      }
      arm();
    },
    stop() {
      stopped = true;
      if (timer !== null) cancel(timer);
      timer = null;
    },
    resting: () => resting,
  };
}
