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
