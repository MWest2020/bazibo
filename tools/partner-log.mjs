// What tools/partner-emulator.mjs reads in the partner app's log (docs/how-to/partner-apk.md), pure so
// tests/partner-build.test.js can check it.
//
// Console errors that are Capacitor's, not ours, matched EXACTLY (the whole message after the pid);
// every other E/Capacitor/Console line stays a page error.
//  - Capacitor's SystemBars plugin (@capacitor/android 8, SystemBars.injectSafeAreaCSS) evaluates
//    document.documentElement.style.setProperty('--safe-area-inset-...') from the window-insets listener,
//    which can fire before the WebView has a document; its own try/catch then logs this line ("Line 6" is
//    that catch). A later insets pass sets the variables, and our CSS reads only env(safe-area-inset-*),
//    never them. Upstream: https://github.com/ionic-team/capacitor/issues/8530 (open; 8.x and 9.0). A race
//    on the emulator's first layout: about half the CI runs (Dec 2026).
export const CAPACITOR_BENIGN = new Set([
  "File:  - Line 6 - Msg: Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')",
]);

// a line of `adb logcat -v brief` that is the WebView's console.error (or an uncaught error), as Capacitor logs it
export const isConsoleError = (line) => /^E\/Capacitor\/Console/.test(line);

// a console error from the list above, word for word
export const isBenignConsole = (line) => isConsoleError(line) && CAPACITOR_BENIGN.has(line.replace(/^E\/Capacitor\/Console\(\s*\d+\):\s*/, '').trimEnd());

// ---------- the screen, as `uiautomator dump` gives it (the WebView's accessibility tree included) ----------

const XML = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
const unxml = (s) => s.replace(/&(amp|quot|apos|lt|gt|#(\d+));/g, (_, n, d) => (d ? String.fromCodePoint(Number(d)) : XML[n]));

/** Every node of a uiautomator dump: its text, its content-desc, its class, whether it is clickable, and its bounds [x1, y1, x2, y2]. */
export function parseUi(xml) {
  const nodes = [];
  for (const m of String(xml).matchAll(/<node\b([^>]*?)\/?>/g)) {
    const attr = (name) => unxml((new RegExp(`\\s${name}="([^"]*)"`).exec(m[1]) || [])[1] || '');
    const b = /^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$/.exec(attr('bounds'));
    nodes.push({ text: attr('text'), desc: attr('content-desc'), cls: attr('class'), clickable: attr('clickable') === 'true', bounds: b ? b.slice(1).map(Number) : null });
  }
  return nodes;
}

/**
 * The first node whose text or content-desc matches `re` and that has an area; with `view` ({ W, H }) only
 * one whose middle is in sight (the WebView also lists nodes scrolled off the screen, above or below,
 * and the top and bottom 5 % are the status and navigation bars). A clickable match comes first (a
 * button before a heading with the same words).
 */
export function findNode(nodes, re, view = null) {
  const ok = nodes.filter((n) => {
    if (!n.bounds || n.bounds[2] <= n.bounds[0] || n.bounds[3] <= n.bounds[1] || !(re.test(n.text) || re.test(n.desc))) return false;
    if (!view) return true;
    const [x, y] = centre(n);
    return x > 0 && x < view.W && y > view.H * 0.05 && y < view.H * 0.95;
  });
  return ok.find((n) => n.clickable) || ok[0] || null;
}

/** Where to tap a node: the middle of its bounds. */
export const centre = (n) => [Math.round((n.bounds[0] + n.bounds[2]) / 2), Math.round((n.bounds[1] + n.bounds[3]) / 2)];

// What the screen check of the partner APK looks for (Dutch, English, German: the app follows the device):
// the Settings button on the home screen, the Over Bazibo tile (or the older button), the line the partner
// build adds under Over Bazibo, and anything of the full version on sale (its tile, its free part, its
// button), which the partner build never shows.
export const UI = Object.freeze({
  settings: /^(Instellingen|Settings|Einstellungen)$/,
  about: /^(Over Bazibo|About Bazibo|Über Bazibo)(?=\s|$)|^(Lees het verhaal|Read the story|Geschichte lesen)$/,
  partnerLine: /^(Partnerversie|Partner edition|Partnerversion)\b/,
  forSale: /^(Volledige versie|Full version|Vollversion)\b|Gratis deel|Free part|Gratis-Teil|Meer over de volledige versie|More about the full version|Mehr über die Vollversion/,
});
