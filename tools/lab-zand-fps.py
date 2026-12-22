#!/usr/bin/env python3
"""The Zandtest's speed (tools/lab/zand.html, the Zandtafel of docs/plans/designs-2026-12.md): frames per second in headless
Chromium with the CPU slowed 4 times (CDP Emulation.setCPUThrottlingRate), as a stand-in for a cheap tablet, on a phone
(390x844, dpr 3) and a tablet (1180x820, dpr 2), both touch. Four moments, each measured over MEASURE_S seconds by the
page's own frame clock (requestAnimationFrame timestamps):
  idle      the tray settled, nothing moving
  pour      two fingers pouring and moving (real touch events, CDP Input.dispatchTouchEvent)
  shake     the lower half full of sand, then Schudden by a real tap: the second after it
  avalanche the upper 60% full of sand, all of it falling at once: its first two seconds (the worst case)

    uv run --with playwright python tools/lab-zand-fps.py [--rate 4] [--seconds 4]

Prints one line per screen and moment, and a Markdown table for the plan doc. Not part of npm test or the smoke run.
"""
import argparse
import functools
import http.server
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

LAB = Path(__file__).resolve().parent / "lab"
CHROME = os.environ.get("CHROME")
CALIB = "(() => { const t = performance.now(); let x = 0; for (let i = 0; i < 2e7; i++) x = (x + i * 7) % 1000003; return performance.now() - t + (x < 0 ? 1 : 0); })()"
SCREENS = (("phone 390x844", 390, 844, 3), ("tablet 1180x820", 1180, 820, 2))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def touch(cdp, kind, pts):
    cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": k} for k, (x, y) in enumerate(pts)]})


def measure(page, seconds):
    page.evaluate("window.__zand.reset()")
    page.wait_for_timeout(int(seconds * 1000))
    return page.evaluate("window.__zand.stats()")


def run(rate, seconds):
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(LAB)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{httpd.server_address[1]}/zand.html"
    rows = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        for name, w, h, dpr in SCREENS:
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=w < 1000, has_touch=True)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_function("!!window.__zand")
            cdp = ctx.new_cdp_session(page)
            calib = page.evaluate(CALIB)
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": rate})
            page.wait_for_timeout(500)
            print(f"{name}: a fixed JS loop takes {calib:.0f} ms unthrottled, {page.evaluate(CALIB):.0f} ms at {rate:g}x")
            out = {"idle": measure(page, seconds)}
            # two fingers pouring, moving slowly across the tray
            box = page.locator("#sand").bounding_box()
            cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] * 0.3
            pts = [(cx - box["width"] * 0.25, cy), (cx + box["width"] * 0.25, cy)]
            touch(cdp, "touchStart", pts)
            page.evaluate("window.__zand.reset()")
            steps = int(seconds * 20)
            for k in range(steps):
                dx = box["width"] * 0.15 * ((k % 40) / 20 - 1)
                touch(cdp, "touchMove", [(x + dx, y) for x, y in pts])
                page.wait_for_timeout(50)
            out["pour"] = page.evaluate("window.__zand.stats()")
            touch(cdp, "touchEnd", [])
            page.click("#clear")
            page.evaluate("window.__zand.fill(0.5)")
            page.wait_for_timeout(1500)
            page.evaluate("window.__zand.reset()")
            page.locator("#shake").tap()
            page.wait_for_timeout(1000)  # the jolt (18 frames) and the slump after it
            out["shake"] = page.evaluate("window.__zand.stats()")
            page.click("#clear")
            page.evaluate("window.__zand.reset(); window.__zand.fill(0.6, true)")
            page.wait_for_timeout(2000)  # the first two seconds: the whole upper 60% falling
            out["avalanche"] = page.evaluate("window.__zand.stats()")
            page.screenshot(path=str(Path(os.environ.get("SHOTS", "/tmp")) / f"zand-{w}x{h}.png"))
            for moment, s in out.items():
                print(f"{name:16} {moment:9} {s['fps']:5.1f} fps  frame gap p95 {s['gapP95']:5.1f} max {s['gapMax']:5.1f} ms  work {s['costAvg']:4.1f} ms (p95 {s['costP95']:4.1f}, max {s['costMax']:4.1f})  grains {s['grains']}  moving {s['moving']}")
                rows.append((name, moment, s))
            if errors:
                print(f"{name}: page errors {errors[:3]}")
            ctx.close()
        browser.close()
    httpd.shutdown()
    print(f"\n| Screen | Moment | fps | frame gap p95 / max | work per frame avg / p95 / max |\n| --- | --- | --- | --- | --- |")
    for name, moment, s in rows:
        print(f"| {name} | {moment} | {s['fps']:.0f} | {s['gapP95']:.0f} / {s['gapMax']:.0f} ms | {s['costAvg']:.1f} / {s['costP95']:.1f} / {s['costMax']:.1f} ms |")


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--rate", type=float, default=4)
    a.add_argument("--seconds", type=float, default=4)
    args = a.parse_args()
    run(args.rate, args.seconds)
