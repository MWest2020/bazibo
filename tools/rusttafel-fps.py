#!/usr/bin/env python3
"""The Rusttafel's speed (web/games/rusttafel/, docs/games/rusttafel.md): frames per second of every activity in headless
Chromium with the CPU slowed 4 times (CDP Emulation.setCPUThrottlingRate), as a stand-in for a cheap tablet, on a phone
(390x844, dpr 3) and a tablet (1180x820, dpr 2), both touch, as the Zandtest measured (tools/lab-zand-fps.py). The app
itself (web/ served here, ?test, the flag rusttafel forced on, the full version as in the app), each moment measured
over SECONDS by the game's own frame clock (testHook().stats(): requestAnimationFrame timestamps and the script's
time in each frame), always with fingers or sand moving (a still scene sleeps and draws nothing):

  strooien  pour (two fingers pouring and moving), lepel (the toverlepel stirring two colours with two fingers),
            shake (half full, then Schudden), avalanche (the upper 60% falling at once), fles (a bottle filling)
  graven    dig (two fingers digging furrows), rake (two fingers raking grooves), water (two fingers pouring water into them), rustig (Weer rustig's wave)
  vijver    rings (three fingers tapping and moving: rings, fish called and scattered, lily pads)
  lichtjes  gather (two fingers held and moving, the lights round them), apart (just let go)
  kleurenwind ribbons (three fingers swiping at once), leaves (the same with Blaadjes: leaves dropped all along),
            drift (just let go: the leaves riding the wind)

    uv run --with playwright python tools/rusttafel-fps.py [--rate 4] [--seconds 3] [--target 340]

On a busy host the unslowed loop is already slower than the reference machine's 76-85 ms; --target 340 slows it to the
same 340 ms the reference measured at 4x, so the numbers stay comparable.

Prints one line per screen, activity and moment, and a Markdown table. Not part of npm test or the smoke run.
"""
import argparse
import functools
import http.server
import math
import os
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
CHROME = os.environ.get("CHROME")
SHOTS = Path(os.environ.get("SHOTS", "/tmp"))
CALIB = "(() => { const t = performance.now(); let x = 0; for (let i = 0; i < 2e7; i++) x = (x + i * 7) % 1000003; return performance.now() - t + (x < 0 ? 1 : 0); })()"
SCREENS = (("phone 390x844", 390, 844, 3), ("tablet 1180x820", 1180, 820, 2))
# the smoke test's stand-in for the app with the purchase owned (everything open, as in the app with the full version)
OWNED_APP = re.search(r'^OWNED_APP = """(.*?)"""', (ROOT / "tests" / "smoke.py").read_text(), re.S | re.M).group(1)
HOOK = "window.__bubbels.rusttafel"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def touch(cdp, kind, pts):
    cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": k + 1} for k, (x, y) in enumerate(pts)]})


def at(page, fx, fy):
    return tuple(page.evaluate(f"{HOOK}.at({fx}, {fy})"))


def moving(page, cdp, starts, seconds, path):
    """Fingers down at `starts` (shares of the area), moving along `path(k, i) -> (dx, dy)` in px, for `seconds`."""
    pts = [at(page, fx, fy) for fx, fy in starts]
    touch(cdp, "touchStart", pts)
    page.wait_for_timeout(100)
    page.evaluate(f"{HOOK}.resetStats()")
    steps = int(seconds * 20)
    for k in range(steps):
        touch(cdp, "touchMove", [(x + path(k, i)[0], y + path(k, i)[1]) for i, (x, y) in enumerate(pts)])
        page.wait_for_timeout(50)
    out = page.evaluate(f"{HOOK}.stats()")
    touch(cdp, "touchEnd", [])
    page.wait_for_timeout(150)
    return out


def after(page, seconds):
    page.evaluate(f"{HOOK}.resetStats()")
    page.wait_for_timeout(int(seconds * 1000))
    return page.evaluate(f"{HOOK}.stats()")


def tap_tool(page, sel):
    page.locator(f"#rt-tools {sel}").tap()
    page.wait_for_timeout(250)


def start(page, act):
    page.evaluate(f"{HOOK}.start('{act}')")
    page.wait_for_timeout(500)


def run(rate, seconds, target=0):
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(WEB)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/index.html?test"
    rows = []
    sway = lambda amp: (lambda k, i: (amp * math.sin(k / 6 + i), amp * 0.4 * math.cos(k / 9 + i)))
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        for name, w, h, dpr in SCREENS:
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=w < 1000, has_touch=True, locale="nl-NL")
            ctx.add_init_script(OWNED_APP)
            ctx.add_init_script("window.__baziboRelease = Object.assign({}, window.__baziboRelease, {rusttafel: true});")
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_selector("html[data-ready='1']")
            page.locator("#tile-rusttafel").scroll_into_view_if_needed()
            page.locator("#tile-rusttafel").tap()
            page.wait_for_timeout(300)
            cdp = ctx.new_cdp_session(page)
            calib = page.evaluate(CALIB)
            if target:
                # a busy or slower host: slow the CPU so the fixed loop takes `target` ms, as a cheap tablet would
                rate = max(1.0, target / calib)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": rate})
            page.wait_for_timeout(300)
            print(f"{name}: a fixed JS loop takes {calib:.0f} ms unthrottled, {page.evaluate(CALIB):.0f} ms at {rate:g}x")
            out = []
            # Strooien
            start(page, "strooien")
            out.append(("strooien", "pour", moving(page, cdp, [(0.3, 0.25), (0.7, 0.25)], seconds, sway(30))))
            tap_tool(page, "[data-colour='2']")
            moving(page, cdp, [(0.5, 0.2), (0.8, 0.2)], 1.5, sway(20))
            page.wait_for_timeout(1500)
            tap_tool(page, "[data-tool='lepel']")
            out.append(("strooien", "lepel", moving(page, cdp, [(0.35, 0.93), (0.65, 0.93)], seconds, sway(40))))
            tap_tool(page, "[data-tool='lepel']")
            page.locator("#rt-calm").tap()
            page.wait_for_timeout(200)
            page.evaluate(f"{HOOK}.fill(0.5)")
            page.wait_for_timeout(1500)
            page.evaluate(f"{HOOK}.resetStats()")
            tap_tool(page, "[data-tool='schud']")
            page.wait_for_timeout(900)
            out.append(("strooien", "shake", page.evaluate(f"{HOOK}.stats()")))
            start(page, "strooien")
            page.evaluate(f"{HOOK}.fill(0.6, true)")
            out.append(("strooien", "avalanche", after(page, 2)))
            page.screenshot(path=str(SHOTS / f"rusttafel-fps-avalanche-{w}x{h}.png"))
            start(page, "strooien")
            tap_tool(page, "[data-tool='fles']")
            out.append(("strooien", "fles", moving(page, cdp, [(0.3, 0.3), (0.7, 0.3)], seconds, sway(30))))
            page.screenshot(path=str(SHOTS / f"rusttafel-fps-fles-{w}x{h}.png"))
            tap_tool(page, "[data-tool='fles']")
            tap_tool(page, "[data-tool='fles']")
            tap_tool(page, "[data-tool='fles']")
            # Graven en bouwen
            start(page, "graven")
            out.append(("graven", "dig", moving(page, cdp, [(0.2, 0.3), (0.6, 0.6)], seconds, lambda k, i: (min(w, h) * 0.3 * math.sin(k / 10 + i), min(w, h) * 0.15 * math.sin(k / 7)))))
            tap_tool(page, "[data-tool='harken']")
            out.append(("graven", "rake", moving(page, cdp, [(0.2, 0.25), (0.55, 0.65)], seconds, lambda k, i: (min(w, h) * 0.35 * math.sin(k / 14 + i), min(w, h) * 0.2 * math.sin(k / 9)))))
            tap_tool(page, "[data-tool='kasteel']")
            x, y = at(page, 0.5, 0.5)
            page.touchscreen.tap(x, y)
            tap_tool(page, "[data-tool='water']")
            out.append(("graven", "water", moving(page, cdp, [(0.25, 0.3), (0.62, 0.6)], seconds, sway(25))))
            page.screenshot(path=str(SHOTS / f"rusttafel-fps-graven-{w}x{h}.png"))
            page.locator("#rt-calm").tap()
            out.append(("graven", "rustig", after(page, 1.4)))
            # Vijver: three fingers tapping and moving
            start(page, "vijver")
            out.append(("vijver", "rings", moving(page, cdp, [(0.25, 0.3), (0.7, 0.4), (0.5, 0.75)], seconds, sway(90))))
            page.screenshot(path=str(SHOTS / f"rusttafel-fps-vijver-{w}x{h}.png"))
            # Lichtjes
            start(page, "lichtjes")
            out.append(("lichtjes", "gather", moving(page, cdp, [(0.3, 0.4), (0.7, 0.5)], seconds, sway(40))))
            out.append(("lichtjes", "apart", after(page, 2)))
            # Kleurenwind: three fingers swiping
            start(page, "kleurenwind")
            out.append(("kleurenwind", "ribbons", moving(page, cdp, [(0.2, 0.2), (0.5, 0.5), (0.8, 0.8)], seconds, lambda k, i: (min(w, h) * 0.3 * math.sin(k / 8 + i * 2), min(w, h) * 0.3 * math.cos(k / 8 + i)))))
            page.screenshot(path=str(SHOTS / f"rusttafel-fps-kleurenwind-{w}x{h}.png"))
            tap_tool(page, "[data-mode='blaadjes']")
            out.append(("kleurenwind", "leaves", moving(page, cdp, [(0.2, 0.2), (0.5, 0.5), (0.8, 0.8)], seconds, lambda k, i: (min(w, h) * 0.3 * math.sin(k / 8 + i * 2), min(w, h) * 0.3 * math.cos(k / 8 + i)))))
            out.append(("kleurenwind", "drift", after(page, 2)))
            for act, moment, s in out:
                print(f"{name:16} {act:11} {moment:9} {s['fps']:5.1f} fps  frame gap p95 {s['gapP95']:5.1f} max {s['gapMax']:5.1f} ms  work {s['costAvg']:4.1f} ms (p95 {s['costP95']:4.1f}, max {s['costMax']:4.1f})  frames {s['frames']}")
                rows.append((name, act, moment, s))
            if errors:
                print(f"{name}: page errors {errors[:3]}")
            ctx.close()
        browser.close()
    httpd.shutdown()
    print("\n| Screen | Activity | Moment | fps | frame gap p95 / max | work per frame avg / p95 / max |\n| --- | --- | --- | --- | --- | --- |")
    for name, act, moment, s in rows:
        print(f"| {name} | {act} | {moment} | {s['fps']:.0f} | {s['gapP95']:.0f} / {s['gapMax']:.0f} ms | {s['costAvg']:.1f} / {s['costP95']:.1f} / {s['costMax']:.1f} ms |")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--rate", type=float, default=4)
    a.add_argument("--seconds", type=float, default=3)
    a.add_argument("--target", type=float, default=0, help="slow the CPU until the fixed loop takes this many ms (340 = 4x the reference machine), instead of --rate")
    args = a.parse_args()
    run(args.rate, args.seconds, args.target)
