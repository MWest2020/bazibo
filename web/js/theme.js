// Licht of donker (release flag 'donker-instelling'; a parent's mail Mark forwarded on 11 Dec 2026, "Deze
// inbouwen aub": "Zou je voor de android app een optie kunnen maken om donkere modus in te stellen? In de
// browser gaat dit automatisch met de instellingen van de telefoon maar de app niet.").
//
// Before this the page had no dark look of its own: it declared `color-scheme: light`, and what the parent
// saw in the browser was the browser darkening the page by itself (Chrome's and Samsung Internet's dark
// mode for websites). The app's WebView never does that, so the app stayed light.
//
// Now the page has its own dark colours (the `--bz-*` tokens under `:root[data-theme="dark"]` in
// css/style.css). The choice is Licht (the default), Automatisch (what the device says:
// `prefers-color-scheme`) or Donker, kept in the save (storage.js `settings.theme`, on this device only, never
// transferred). Licht is the default on Mark's word (mail of 11 Dec 2026, 15:15: "Ja, live. Default light. Als
// users automatisch hebben, dan die setting"): nothing stored is Licht, also on a dark phone; the page follows
// the device only for a player who chose Automatisch. Applied as `data-theme` on <html>, never a media query in
// CSS, so that:
//  - with the flag off nothing changes at all: no attribute, the page exactly as before (and the browser's
//    own darkening as before);
//  - the choice overrides the device both ways: Licht (so also nothing chosen) declares `color-scheme: only
//    light`, which also stops a browser or WebView darkening the page by itself; dark declares `color-scheme:
//    dark` (a browser does not darken a page that has its own dark colours).
// The apps' system bars are left to Capacitor (SystemBars DEFAULT: they follow the device's dark mode, as the
// Automatisch page does); forcing a style broke the icons on Android 7-14, where the bars keep the theme's own
// colour (docs/reference/dark-mode.md).
// Pure apart from applyTheme/watchTheme, which take the window and document they act on (tests).

/** The choices in the order Settings shows them: Licht (the default), Automatisch, Donker. */
export const THEMES = Object.freeze(['light', 'auto', 'dark']);

/** The look when nothing is chosen (Mark, 11 Dec 2026: "Default light"). */
export const DEFAULT_THEME = 'light';

/** A stored choice back to one of THEMES: anything else (nothing stored, an older or newer value) is Licht. */
export const cleanTheme = (v) => (THEMES.includes(v) ? v : DEFAULT_THEME);

/** What the page shows: Licht (also nothing chosen) and Donker as chosen, Automatisch as the device says. */
export const resolveTheme = (choice, systemDark) => {
  const c = cleanTheme(choice);
  if (c === 'auto') return systemDark === true ? 'dark' : 'light';
  return c;
};

/** The page colour of each look, for `<meta name="theme-color">` (the browser's bar): --bz-base of style.css. */
export const THEME_COLOR = Object.freeze({ light: '#fbf7f0', dark: '#16142b' });

/** `<meta name="color-scheme">` for a resolved look: Licht (chosen, or nothing chosen) opts out of a browser's
 *  own darkening also when the device is dark (`only light`); Automatisch light or dark as the device says. */
export const colorSchemeFor = (choice, resolved) => (resolved === 'dark' ? 'dark' : cleanTheme(choice) === 'light' ? 'only light' : 'light');

/** Whether the device asks for dark now. */
export const systemDark = (win) => {
  try {
    return !!win?.matchMedia?.('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
};

/**
 * Put the look on the page. With `on` false (the flag off) the page is left exactly as it ships: no
 * attribute, the metas untouched. Returns the look shown ('light' | 'dark'), or null with the flag off.
 */
export function applyTheme(doc, { on, choice, dark }) {
  const root = doc?.documentElement;
  if (!root) return null;
  if (!on) {
    root.removeAttribute('data-theme');
    return null;
  }
  const resolved = resolveTheme(choice, dark);
  const scheme = colorSchemeFor(choice, resolved);
  root.dataset.theme = resolved;
  // the root's own color-scheme too (style.css says light, its dark block dark): `only light` when Licht is chosen
  if (root.style) root.style.colorScheme = scheme === 'only light' ? scheme : '';
  doc.querySelector('meta[name="color-scheme"]')?.setAttribute('content', scheme);
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved]);
  return resolved;
}

/**
 * The live look: `get()` the choice, `set(choice)` a new one (saved through `save`), and the device
 * watched so Automatisch follows a change while the app is open. `log` (the apps only) says once per change
 * what the device and the page are, which the emulator check reads (tools/partner-emulator.mjs --night).
 */
export function watchTheme({ win, doc, on, choice = DEFAULT_THEME, save = () => {}, log = null }) {
  let current = cleanTheme(choice);
  let shown = null;
  const render = () => {
    const dark = systemDark(win);
    shown = applyTheme(doc, { on, choice: current, dark });
    log?.(`bazibo theme: system ${dark ? 'dark' : 'light'}, page ${shown || 'light (flag off)'}`);
  };
  try {
    const mq = win?.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq?.addEventListener) mq.addEventListener('change', render);
    else mq?.addListener?.(render); // older WebViews (Safari before 14)
  } catch {
    /* no matchMedia: Automatisch stays light */
  }
  render();
  return {
    get: () => current,
    shown: () => shown,
    set(next) {
      current = cleanTheme(next);
      save(current);
      render();
    },
    /** The stored choice once the save has loaded (boot), without saving it again. */
    load(stored) {
      current = cleanTheme(stored);
      render();
    },
  };
}
