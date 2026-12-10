// The large-screen tier (docs/reference/large-screens.md): classroom touch displays of 24" and up,
// 1080p or 4K, seen from 2 to 3 metres (Mark's mail of 10 Dec 2026: "hebben we al gedacht aan 24 inch
// en 36 inch displaying? we krijgen die vraag"). css/groot.css (made by tools/gen-groot-css.mjs) draws
// the whole app larger by --bz-ui, as if the screen were a 1280x720 laptop. It applies only while
// <html> has the class `groot-scherm`, which this module sets while the release flag 'groot-scherm'
// is on and the screen matches LARGE_QUERY. Phones and tablets never match it.

/** The tiers: --bz-ui so the screen is about 1280x720 "virtual" pixels (portrait 720x1280). The first
 *  is the smallest large screen: 1600x880 landscape (1080p in a browser with its bars) or 1000x1600
 *  portrait, and only with a touch screen (`any-pointer: coarse`), so a laptop or a desktop monitor
 *  with a mouse keeps its layout. tools/gen-groot-css.mjs writes them into css/groot.css. */
const TOUCH = ' and (any-pointer: coarse)';
export const TIERS = Object.freeze([
  { query: `(min-width: 1600px) and (min-height: 880px)${TOUCH}, (min-width: 1000px) and (min-height: 1600px)${TOUCH}`, ui: 1.5 },
  { query: `(min-width: 2400px) and (min-height: 1300px)${TOUCH}, (min-width: 1400px) and (min-height: 2400px)${TOUCH}`, ui: 2 },
  { query: `(min-width: 3200px) and (min-height: 1750px)${TOUCH}, (min-width: 2000px) and (min-height: 3200px)${TOUCH}`, ui: 3 },
]);
export const LARGE_QUERY = TIERS[0].query;

let enabled = false;
let link = null;

/** main.js, once at start: when `on`, the class `groot-scherm` follows the screen (a window made larger
 *  or smaller, a display turned), and css/groot.css is added to the page the first time the screen is
 *  large: after the games' sheets, so it wins at equal specificity. A phone never loads it. */
export function useLargeScreens(on, doc = globalThis.document, win = globalThis.window) {
  enabled = false;
  link = null;
  if (!on || !doc || typeof win?.matchMedia !== 'function') return false;
  enabled = true;
  const mq = win.matchMedia(LARGE_QUERY);
  const set = () => {
    if (mq.matches && !link) {
      link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'css/groot.css';
      link.media = LARGE_QUERY;
      link.id = 'groot-styles';
      const sheets = doc.querySelectorAll('link[data-app-styles]');
      if (sheets.length) sheets[sheets.length - 1].after(link);
      else doc.head.append(link);
    }
    doc.documentElement.classList.toggle('groot-scherm', mq.matches);
  };
  set();
  if (mq.addEventListener) mq.addEventListener('change', set);
  else if (mq.addListener) mq.addListener(set); // older WebViews
  return mq.matches;
}

/** The sheet to wait for before the first layout, when it applies (else none). */
export const largeSheets = () => (link && globalThis.document?.documentElement.classList.contains('groot-scherm') ? [link] : []);

/** How much larger the app is drawn now (1 outside the tier): for the few sizes a game sets from
 *  JavaScript in px (a cap or a minimum), so they grow with the rest. From the screen itself, not from
 *  the class or the sheet, so it is right in a resize handler that runs before the class changes. */
export function uiScale(win = globalThis.window) {
  if (!enabled || typeof win?.matchMedia !== 'function') return 1;
  let ui = 1;
  for (const t of TIERS) if (win.matchMedia(t.query).matches) ui = t.ui;
  return ui;
}
