#!/usr/bin/env python3
"""The kill switch's browser check (promote.yml `kill`, docs/how-to/web-release.md#kill-a-flag): the
home screen of a checkout's web/ starts in a phone-sized Chromium under its own CSP, with no page
error and no CSP violation, and a killed game has no tile. Much shorter than tests/smoke.py: a kill
must reach production within minutes, but never as a page that does not start.

    python3 tools/kill-check.py <web dir> <flag>

Needs Playwright (pip install playwright; python -m playwright install --only-shell chromium)."""
import functools
import http.server
import socket
import sys
import threading
import time

from playwright.sync_api import sync_playwright

CSP_WATCH = "document.addEventListener('securitypolicyviolation', (e) => (window.__csp = window.__csp || []).push(`${e.violatedDirective} ${e.blockedURI}`))"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # a start opens hundreds of module requests at once (tests/smoke.py)
    daemon_threads = True


def main(web, flag):
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()
    httpd = Server(("127.0.0.1", port), functools.partial(Quiet, directory=web))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for lang in ("nl-NL", "en-GB"):
            ctx = browser.new_context(locale=lang, viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            ctx.add_init_script(CSP_WATCH)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: m.type == "error" and errors.append(m.text))
            started = time.time()
            for attempt in (1, 2):
                page.goto(base + "/index.html", wait_until="commit")
                try:
                    page.wait_for_selector("html[data-ready='1']", timeout=30000)
                    break
                except Exception:
                    # a start where main.js never ran (its module imports cancelled, rare: tests/smoke.py
                    # start_page) gets one more; one where it ran but never got ready is a real failure
                    ran = page.evaluate("!!document.querySelector('#tile-groups .tile')")
                    print(f"[kill-check {lang}] not ready (attempt {attempt}, main.js ran: {ran})")
                    if ran or attempt == 2:
                        problems.append(f"{lang}: the home screen never got ready")
                        break
            tiles = page.eval_on_selector_all("#tile-groups .tile[data-game]", "els => els.map(e => e.dataset.game)")
            if len(tiles) < 10:
                problems.append(f"{lang}: only {len(tiles)} tiles on the home screen")
            if "-" not in flag and flag in tiles:
                problems.append(f"{lang}: {flag} still has a tile")
            csp = page.evaluate("window.__csp || []")
            if csp:
                problems.append(f"{lang}: CSP violations {csp}")
            if errors:
                problems.append(f"{lang}: page errors {errors}")
            print(f"[kill-check {lang}] ready in {time.time() - started:.1f} s, {len(tiles)} tiles, {flag} {'gone' if flag not in tiles else 'shown'}")
            ctx.close()
        browser.close()
    httpd.shutdown()
    for msg in problems:
        print(f"::error::{msg}")
    return 1 if problems else 0


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
