// The test build's unlock (test-build.js; only on bazibo-accept.pages.dev and the PR previews): the
// full version is open for testers without a code or a purchase, and a tester can lock it again in
// Settings to test the offer and the purchase. In every build that ships TEST_BUILD is null and
// none of this does anything.

// bazibo-accept.pages.dev, its previews (<branch>.bazibo-accept.pages.dev) and the smoke test's own server
const TEST_HOSTS = /^(?:[a-z0-9-]+\.)?bazibo-accept\.pages\.dev$|^127\.0\.0\.1$/;

/**
 * Is this page a test build that opens everything? Only when the build itself says so (the file
 * tools/stage-accept.sh puts in), never in the app, and, as a second lock, only on the acceptance
 * host: even a test build that reached bazibo.nl or bazibo-prod.pages.dev by mistake would stay locked there.
 */
export function testBuildOn(flag, { host = '', native = false } = {}) {
  return !!flag && flag.unlocked === true && !native && TEST_HOSTS.test(String(host).toLowerCase());
}

/**
 * The shell's unlock (unlock.js createUnlock), seen through the test build: owned while the test
 * unlock is on, else whatever the real purchase or code says. Buying, restoring and codes still go
 * to the real adapter, so the purchase flow can be tested with the unlock off. Nothing is saved:
 * the real state (and its cache) is never touched.
 */
export function withTestUnlock(unlock) {
  let on = true;
  const listeners = new Set();
  const effective = () => on || unlock.owned;
  let last = effective();
  const emit = () => {
    const now = effective();
    if (now === last) return;
    last = now;
    for (const fn of listeners) fn(now);
  };
  unlock.onChange(emit);
  return Object.create(unlock, {
    owned: { get: effective },
    testBuild: { value: true },
    testUnlocked: { get: () => on },
    setTestUnlocked: {
      value(value) {
        on = !!value;
        emit();
      },
    },
    onChange: {
      value(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    },
  });
}

// The look of the red marks (release.js markShownBy; Mark, 18 Dec 2026: "een rode border met css ... voor geteste
// features, zodat we niets vergeten"): css/test-marks.css exists only in the acceptance copy (tools/stage-accept.sh
// copies tools/test-marks.css there; tools/check-no-test-build.mjs fails a build that ships with it), and only a page
// with TEST_ON links it: a thin red bar "Acceptatie — rood = nog niet live" and the red border with its label.
export const MARKS_CSS = 'css/test-marks.css';

/** Links the red marks' stylesheet into `doc` (once). Only for a page whose TEST_ON is true. Returns the link. */
export function acceptLook(doc, base = new URL('..', import.meta.url).href) {
  if (!doc?.head) return null;
  const href = new URL(MARKS_CSS, base).href;
  const had = [...doc.head.querySelectorAll('link[rel="stylesheet"]')].find((l) => l.href === href);
  if (had) return had;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  doc.head.append(link);
  return link;
}
