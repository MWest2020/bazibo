// Licht of donker (release flag 'donker-instelling'; a parent's mail Mark forwarded on 11 Dec 2026, "Deze
// inbouwen aub": "Zou je voor de android app een optie kunnen maken om donkere modus in te stellen? In de
// browser gaat dit automatisch met de instellingen van de telefoon maar de app niet.").
//
// Before this the page had no dark look of its own: it declared `color-scheme: light`, and what the parent
// saw in the browser was the browser darkening the page by itself (Chrome's and Samsung Internet's dark
// mode for websites). The app's WebView never does that, so the app stayed light.
//
// Now the page has its own dark colours (the `--bz-*` tokens under `:root[data-theme="dark"]` in
// css/style.css). The choice is Automatisch (what the device says: `prefers-color-scheme`), Licht or
// Donker, kept in the save (storage.js `settings.theme`, on this device only, never transferred). Applied
// as `data-theme` on <html>, never a media query in CSS, so that:
//  - with the flag off nothing changes at all: no attribute, the page exactly as before (and the browser's
//    own darkening as before);
//  - the choice overrides the device both ways: Licht declares `color-scheme: only light`, which also
//    stops a browser darkening the page by itself; dark declares `color-scheme: dark` (a browser does
//    not darken a page that has its own dark colours).
// In the apps the system bars follow the page (Capacitor's own SystemBars: dark icons on the light page,
// light icons on the dark one); capacitor.config.json starts them as LIGHT, matching the light page.
// Pure apart from applyTheme/watchTheme, which take the window and document they act on (tests).

export const THEMES = Object.freeze(['auto', 'light', 'dark']);

/** A stored choice back to one of THEMES: anything else (nothing stored, an older or newer value) is auto. */
export const cleanTheme = (v) => (THEMES.includes(v) ? v : 'auto');

/** What the page shows: Licht and Donker as chosen, Automatisch as the device says. */
export const resolveTheme = (choice, systemDark) => {
  const c = cleanTheme(choice);
  if (c === 'auto') return systemDark === true ? 'dark' : 'light';
  return c;
};

/** The page colour of each look, for `<meta name="theme-color">` (the browser's bar): --bz-base of style.css. */
export const THEME_COLOR = Object.freeze({ light: '#fbf7f0', dark: '#16142b' });

/** `<meta name="color-scheme">` for a resolved look: Licht chosen by hand also when the device is dark
 *  opts out of a browser's own darkening (`only light`); otherwise light or dark. */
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

/** The app's system bars (Capacitor's own SystemBars plugin, in every Capacitor 8 app): LIGHT = dark icons
 *  for the light page, DARK = light icons for the dark one. Nothing outside the app; never throws. */
export function systemBarsFor(win, resolved) {
  const bars = win?.Capacitor?.Plugins?.SystemBars;
  if (!bars?.setStyle) return;
  try {
    Promise.resolve(bars.setStyle({ style: resolved === 'dark' ? 'DARK' : 'LIGHT' })).catch(() => {});
  } catch {
    /* an app without the plugin: its bars as they were */
  }
}

/**
 * The live look: `get()` the choice, `set(choice)` a new one (saved through `save`), and the device
 * watched so Automatisch follows a change while the app is open. `log` (the apps only) says once per change
 * what the device and the page are, which the emulator check reads (tools/partner-emulator.mjs --night).
 */
export function watchTheme({ win, doc, on, choice = 'auto', save = () => {}, log = null }) {
  let current = cleanTheme(choice);
  let shown = null;
  const render = () => {
    const dark = systemDark(win);
    shown = applyTheme(doc, { on, choice: current, dark });
    systemBarsFor(win, shown || 'light');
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
