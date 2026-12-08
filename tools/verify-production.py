#!/usr/bin/env python3
"""After a promote: is production really there and working? (Mark, 7 Dec 2026: "Ik wil altijd de
zekerheid hebben dat als we iets deployen, het goed komt ... liefst geautomatiseerd".) Used by
.github/workflows/verify-production.yml, which rolls back on a failure.

    python3 tools/verify-production.py --version <cache name> --tiles <n> [--sw <url>] <url> [<url> ...]

For every address, in a fresh browser profile (like an incognito window), phone-sized:
  1. its sw.js has the expected cache name (`--tries` requests at most, `--delay` s apart: Plesk
     pulls the branch production a little after the promote; a query of its own passes any cache);
  2. the home screen gets ready, with exactly <n> tiles, no page error and no CSP violation (a
     script Cloudflare injects, such as its Web Analytics beacon, is named as such: switch it off in
     Cloudflare, never allow it in the CSP);
  3. three games open from their tile (each in a fresh load).
With `--sw <url>` (an address that is the same as one listed) that site's service worker is let in
and must be active (its install, the whole precache, finished) with a cache under the expected name. Without it the worker is blocked: bazibo.nl's
host bans an address that sends many requests (docs/how-to/web-release.md), so the check there
loads the page and its modules only.

Exit 0 when every address passes, 3 with `::error::` lines when a check failed; anything else (1 for
a crash, as Python exits on any exception; 2 on wrong arguments) is the tool itself breaking, which
never rolls production back.
Needs Playwright (pip install playwright; python -m playwright install --only-shell chromium)."""
import argparse
import sys
import time

from playwright.sync_api import sync_playwright

CSP_WATCH = "document.addEventListener('securitypolicyviolation', (e) => (window.__csp = window.__csp || []).push(`${e.violatedDirective} ${e.blockedURI}`))"
OPEN_JS = "document.querySelector('.screen.active:not(#screen-home)') || document.querySelector('#overlay:not([hidden])')"
PREFER = ["treintje", "memory", "bubbels", "kleuren", "vier"]


FAILED = 3  # a check failed (never 1: that is how Python exits on a crash)

# Scripts Cloudflare's proxy puts into the HTML by itself (8 Dec 2026: the zone bazibo.nl got Web
# Analytics switched on by Cloudflare when it was activated, for visitors outside the EU only, so a
# check from the Netherlands never saw it and the one on a US runner did). Bazibo promises no tracking
# and no network calls: the CSP blocks them and the check fails; this only says where to look.
INJECTED = {
    "static.cloudflareinsights.com": "Cloudflare injected a third-party script (Web Analytics beacon, "
    "static.cloudflareinsights.com); switch Web Analytics off for the zone in Cloudflare "
    "(docs/how-to/web-release.md#cloudflare-injects-a-script); never allow it in the CSP",
}


def injected(seen):
    """The named causes of scripts Cloudflare injected, for the CSP violations and page errors seen."""
    return [why for host, why in INJECTED.items() if any(host in str(s) for s in seen)]


def first_line(e):
    return (str(e).splitlines() or [type(e).__name__])[0][:120]


def sw_version(request, url, tries, delay):
    """The cache name in <url>sw.js, asked through the browser context (its user agent), past any
    cache (a query of its own and no-cache); one answer per try, `tries` at most, `delay` s apart."""
    for attempt in range(tries):
        if attempt:
            time.sleep(delay)
        try:
            r = request.get(f"{url}sw.js?verify={int(time.time())}", headers={"Cache-Control": "no-cache"}, timeout=20000)
            text = r.text() if r.ok else ""
            seen = next((line.split("'")[1] for line in text.splitlines() if line.startswith("const VERSION = '")), f"HTTP {r.status}" if not r.ok else "no VERSION line")
        except Exception as e:  # noqa: BLE001 - any failure is reported, never raised
            seen = f"error {first_line(e)}"
        yield attempt + 1, seen


def load(page, url, errors):
    """The home screen of a fresh load; True when ready. Errors of a start that is retried are dropped."""
    for attempt in (1, 2):
        errors.clear()
        committed = False
        try:
            page.goto(url, wait_until="commit", timeout=45000)
            committed = True
            page.wait_for_selector("html[data-ready='1']", timeout=45000)
            return True
        except Exception:  # noqa: BLE001
            # a start where main.js never ran (module imports cancelled, rare: tests/smoke.py) gets one
            # more; asked of the new document only (an old one may still be there if goto failed)
            ran = False
            if committed:
                try:
                    ran = page.evaluate("!!document.querySelector('#tile-groups .tile')")
                except Exception:  # noqa: BLE001
                    ran = False
            if ran or attempt == 2:
                return False
    return False


SW_JS = """async (version) => {
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 90000))]);
  if (!reg) return 'no service worker became ready within 90 s';
  for (let i = 0; i < 60 && reg.active && reg.active.state !== 'activated'; i++) await new Promise((r) => setTimeout(r, 500));
  if (!reg.active || reg.active.state !== 'activated') return `the worker is ${reg.active ? reg.active.state : 'missing'}`;
  const names = await caches.keys();
  if (!names.includes(version)) return `its caches are ${JSON.stringify(names)}`;
  return 'ok';
}"""


def check(browser, url, version, tiles, allow_sw, games_n, problems):
    label = url
    ctx = browser.new_context(locale="nl-NL", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                              service_workers="allow" if allow_sw else "block")
    try:
        ctx.add_init_script(CSP_WATCH)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        named = set()

        def gather(where):
            try:
                csp = page.evaluate("window.__csp || []")
            except Exception:  # noqa: BLE001
                csp = []
            for why in injected(csp + errors):
                if why not in named:  # once per address: every load shows it again
                    named.add(why)
                    problems.append(f"{label}: {why}")
            if csp:
                problems.append(f"{label}{where}: CSP violations {csp[:3]}")
            if errors:
                problems.append(f"{label}{where}: page errors {errors[:3]}")

        started = time.time()
        if not load(page, url, errors):
            problems.append(f"{label}: the home screen never got ready")
            gather("")
            return
        shown = page.eval_on_selector_all("#tile-groups .tile[data-game]", "els => els.map(e => e.dataset.game)")
        print(f"[verify {url}] ready in {time.time() - started:.1f} s, {len(shown)} tiles")
        if len(shown) != tiles:
            problems.append(f"{label}: {len(shown)} tiles, expected {tiles}")
        if allow_sw:
            try:
                state = page.evaluate(SW_JS, version)
            except Exception as e:  # noqa: BLE001
                state = f"error {first_line(e)}"
            if state != "ok":
                problems.append(f"{label}: service worker: {state}")
            else:
                print(f"[verify {url}] service worker active, cache {version}")
        gather("")
        games = [g for g in PREFER if g in shown][:games_n] or shown[:games_n]
        for gid in games:
            if not load(page, url, errors):
                problems.append(f"{label} ({gid}): the home screen never got ready")
                gather(f" ({gid})")
                return
            try:
                page.click(f"#tile-{gid}", timeout=10000)
                page.wait_for_function(OPEN_JS, timeout=10000)
                print(f"[verify {url}] {gid} opens")
            except Exception:  # noqa: BLE001
                problems.append(f"{label}: {gid} did not open from its tile")
            page.wait_for_timeout(300)
            gather(f" ({gid})")
    finally:
        ctx.close()


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--version", required=True)
    ap.add_argument("--tiles", type=int, required=True)
    ap.add_argument("--sw", action="append", default=[], help="an address whose service worker is let in and checked")
    ap.add_argument("--tries", type=int, default=3)
    ap.add_argument("--delay", type=float, default=60)
    ap.add_argument("--games", type=int, default=3, help="how many games to open (each a fresh load)")
    ap.add_argument("urls", nargs="+")
    a = ap.parse_args(argv)
    urls = [u if u.endswith("/") else u + "/" for u in a.urls]
    sw = {u if u.endswith("/") else u + "/" for u in a.sw}
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for url in urls:
                req = browser.new_context().request
                got = None
                for attempt, got in sw_version(req, url, a.tries, a.delay):
                    print(f"[verify {url}] sw.js {got} (request {attempt})")
                    if got == a.version:
                        break
                if got != a.version:
                    problems.append(f"{url}: sw.js says {got}, expected {a.version}")
                    continue
                check(browser, url, a.version, a.tiles, url in sw, a.games, problems)
        finally:
            browser.close()
    for msg in problems:
        print(f"::error::{msg}")
    print("production verified" if not problems else f"{len(problems)} problem(s)")
    return FAILED if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
