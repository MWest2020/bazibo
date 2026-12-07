#!/usr/bin/env python3
"""After a promote: is production really there and working? (Mark, 7 Dec 2026: "Ik wil altijd de
zekerheid hebben dat als we iets deployen, het goed komt ... liefst geautomatiseerd".) Used by
.github/workflows/verify-production.yml, which rolls back on a failure.

    python3 tools/verify-production.py --version <cache name> --tiles <n> [--sw <url>] <url> [<url> ...]

For every address, in a fresh browser profile (like an incognito window), phone-sized:
  1. its sw.js has the expected cache name (`--tries` requests at most, `--delay` s apart: Plesk
     pulls the branch production a little after the promote);
  2. the home screen gets ready, with exactly <n> tiles, no page error and no CSP violation;
  3. three games open from their tile (each in a fresh load).
With `--sw <url>` (an address that is the same as one listed) that site's service worker is let in
and must finish its cache under the expected name. Without it the worker is blocked: bazibo.nl's
host bans an address that sends many requests (docs/how-to/web-release.md), so the check there
loads the page and its modules only.

Exit 0 when every address passes, 1 with `::error::` lines otherwise, 2 on wrong arguments.
Needs Playwright (pip install playwright; python -m playwright install --only-shell chromium)."""
import argparse
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

CSP_WATCH = "document.addEventListener('securitypolicyviolation', (e) => (window.__csp = window.__csp || []).push(`${e.violatedDirective} ${e.blockedURI}`))"
OPEN_JS = "document.querySelector('.screen.active:not(#screen-home)') || document.querySelector('#overlay:not([hidden])')"
PREFER = ["treintje", "memory", "bubbels", "kleuren", "vier"]


def sw_version(url, tries, delay):
    """The cache name in <url>sw.js; the last answer (or error) when it never matches is returned too."""
    seen = None
    for attempt in range(tries):
        if attempt:
            time.sleep(delay)
        try:
            req = urllib.request.Request(url + "sw.js", headers={"Cache-Control": "no-cache", "User-Agent": "bazibo-verify-production"})
            with urllib.request.urlopen(req, timeout=20) as r:
                text = r.read().decode("utf-8", "replace")
            seen = next((line.split("'")[1] for line in text.splitlines() if line.startswith("const VERSION = '")), "no VERSION line")
        except Exception as e:  # noqa: BLE001 - any failure is reported, never raised
            seen = f"error {e}"
        yield attempt + 1, seen


def ready(page, url, problems, label):
    for attempt in (1, 2):
        page.goto(url, wait_until="commit")
        try:
            page.wait_for_selector("html[data-ready='1']", timeout=45000)
            return True
        except Exception:  # noqa: BLE001
            # a start where main.js never ran (module imports cancelled, rare: tests/smoke.py) gets one more
            ran = page.evaluate("!!document.querySelector('#tile-groups .tile')")
            if ran or attempt == 2:
                problems.append(f"{label}: the home screen never got ready")
                return False
    return False


def check(p, url, version, tiles, allow_sw, problems):
    label = url
    browser = p.chromium.launch()
    try:
        ctx = browser.new_context(locale="nl-NL", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                                  service_workers="allow" if allow_sw else "block")
        ctx.add_init_script(CSP_WATCH)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        started = time.time()
        if not ready(page, url, problems, label):
            return
        shown = page.eval_on_selector_all("#tile-groups .tile[data-game]", "els => els.map(e => e.dataset.game)")
        print(f"[verify {url}] ready in {time.time() - started:.1f} s, {len(shown)} tiles")
        if len(shown) != tiles:
            problems.append(f"{label}: {len(shown)} tiles, expected {tiles}")
        if allow_sw:
            try:
                names = page.evaluate("""async () => {
                  await navigator.serviceWorker.ready;
                  return await caches.keys();
                }""")
            except Exception as e:  # noqa: BLE001
                names = [f"error {e}"]
            deadline = time.time() + 90
            while version not in names and time.time() < deadline:
                page.wait_for_timeout(2000)
                names = page.evaluate("caches.keys()")
            if version not in names:
                problems.append(f"{label}: the service worker's cache is {names}, not {version}")
            else:
                print(f"[verify {url}] service worker cache {version}")
        games = [g for g in PREFER if g in shown][:3] or shown[:3]
        for gid in games:
            if not ready(page, url, problems, f"{label} ({gid})"):
                return
            page.click(f"#tile-{gid}")
            try:
                page.wait_for_function(OPEN_JS, timeout=10000)
                print(f"[verify {url}] {gid} opens")
            except Exception:  # noqa: BLE001
                problems.append(f"{label}: {gid} did not open from its tile")
        csp = page.evaluate("window.__csp || []")
        if csp:
            problems.append(f"{label}: CSP violations {csp[:3]}")
        if errors:
            problems.append(f"{label}: page errors {errors[:3]}")
        ctx.close()
    finally:
        browser.close()


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--version", required=True)
    ap.add_argument("--tiles", type=int, required=True)
    ap.add_argument("--sw", action="append", default=[], help="an address whose service worker is let in and checked")
    ap.add_argument("--tries", type=int, default=3)
    ap.add_argument("--delay", type=float, default=60)
    ap.add_argument("urls", nargs="+")
    a = ap.parse_args(argv)
    urls = [u if u.endswith("/") else u + "/" for u in a.urls]
    sw = {u if u.endswith("/") else u + "/" for u in a.sw}
    problems = []
    with sync_playwright() as p:
        for url in urls:
            got = None
            for attempt, got in sw_version(url, a.tries, a.delay):
                print(f"[verify {url}] sw.js {got} (request {attempt})")
                if got == a.version:
                    break
            if got != a.version:
                problems.append(f"{url}: sw.js says {got}, expected {a.version}")
                continue
            check(p, url, a.version, a.tiles, url in sw, problems)
    for msg in problems:
        print(f"::error::{msg}")
    print("production verified" if not problems else f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
