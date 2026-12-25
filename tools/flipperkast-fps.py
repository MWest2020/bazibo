#!/usr/bin/env python3
"""Flipperkast's speed (web/games/flipperkast/, docs/games/flipperkast.md): frames per second of every table in headless
Chromium with the CPU slowed 4 times (CDP Emulation.setCPUThrottlingRate), as a stand-in for a cheap phone or tablet, on
a phone (390x844, dpr 3) and a tablet (1180x820, dpr 2), both touch. The app itself (web/ served here, ?test, the flag
flipperkast forced on, the full version as in the app), the ball in play with the demo player holding the flippers
(testHook().demo()), each table measured over SECONDS by the game's own frame clock (testHook().stats():
requestAnimationFrame timestamps and the script's time in each frame).

    uv run --with playwright python tools/flipperkast-fps.py [--rate 4] [--seconds 4]

Prints one line per screen and table, and a Markdown table. Not part of npm test or the smoke run.
"""
import argparse
import functools
import http.server
import os
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
CHROME = os.environ.get("CHROME")
SHOTS = Path(os.environ.get("SHOTS", "/tmp"))
SCREENS = (("phone 390x844", 390, 844, 3), ("tablet 1180x820", 1180, 820, 2))
OWNED_APP = re.search(r'^OWNED_APP = """(.*?)"""', (ROOT / "tests" / "smoke.py").read_text(), re.S | re.M).group(1)
HOOK = "window.__bubbels.flipperkast"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def run(rate, seconds):
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(WEB)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/index.html?test"
    rows = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        for name, w, h, dpr in SCREENS:
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=w < 1000, has_touch=True, locale="nl-NL")
            ctx.add_init_script(OWNED_APP)
            ctx.add_init_script("window.__baziboRelease = Object.assign({}, window.__baziboRelease, {flipperkast: true});")
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_selector("html[data-ready='1']")
            page.locator("#tile-flipperkast").scroll_into_view_if_needed()
            page.locator("#tile-flipperkast").tap()
            page.wait_for_timeout(300)
            cdp = ctx.new_cdp_session(page)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": rate})
            for age in ("a3", "a6", "a8"):
                page.evaluate(f"{HOOK}.start('{age}', 7)")
                page.wait_for_timeout(300)
                if page.locator("#overlay:not([hidden]) #ov-buttons button").count():
                    page.locator("#ov-buttons button").first.tap()
                page.evaluate(f"{HOOK}.demo(true)")
                page.wait_for_timeout(1500)  # launched, in play
                page.evaluate(f"{HOOK}.resetStats()")
                page.wait_for_timeout(int(seconds * 1000))
                s = page.evaluate(f"{HOOK}.stats()")
                st = page.evaluate(f"{HOOK}.state()")
                page.screenshot(path=str(SHOTS / f"flipperkast-fps-{age}-{w}x{h}.png"))
                page.evaluate(f"{HOOK}.demo(false)")
                print(f"{name:16} {age} {s['fps']:5.1f} fps  frame gap p95 {s['gapP95']:5.1f} max {s['gapMax']:5.1f} ms  work {s['costAvg']:4.1f} ms (p95 {s['costP95']:4.1f}, max {s['costMax']:4.1f})  frames {s['frames']}  drawn whole {s['fullDraws']}  phase {st['phase']}")
                rows.append((name, age, s))
            if errors:
                print(f"{name}: page errors {errors[:3]}")
            ctx.close()
        browser.close()
    httpd.shutdown()
    print("\n| Screen | Table | fps | frame gap p95 / max | work per frame avg / p95 / max |\n| --- | --- | --- | --- | --- |")
    for name, age, s in rows:
        print(f"| {name} | {age} | {s['fps']:.0f} | {s['gapP95']:.0f} / {s['gapMax']:.0f} ms | {s['costAvg']:.1f} / {s['costP95']:.1f} / {s['costMax']:.1f} ms |")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--rate", type=float, default=4)
    a.add_argument("--seconds", type=float, default=4)
    args = a.parse_args()
    run(args.rate, args.seconds)
