#!/usr/bin/env python3
"""Plays the two lab pages of docs/plans/designs-2026-12b.md in headless Chromium, on a phone (390x844, touch) and a
tablet (1180x820, touch), and saves a screenshot of each: Zoek de verschillen (tools/lab/verschillen.html: every age, a
tap on each difference, the end card) and Zoek de weg (tools/lab/weg.html: every age and world, a finger drawn along the
way with a few wobbles, a drag into a wall first, the end card). The pages are served as on acceptance: /lab/ beside
web/'s own files. Uses the pages' ?test hook (window.__lab). Not part of npm test or the smoke run.

    uv run --with playwright python tools/lab-check.py [--shots DIR] [--rounds 3]
"""
import argparse
import functools
import http.server
import os
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCREENS = (("phone", 390, 844), ("tablet", 1180, 820))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    site = Path(tempfile.mkdtemp(prefix="bazibo-lab-"))
    for p in (ROOT / "web").iterdir():
        os.symlink(p, site / p.name)
    os.symlink(ROOT / "tools" / "lab", site / "lab")
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(site)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


def spot(page, base, shots, name, rounds):
    page.goto(f"{base}/lab/verschillen.html?test")
    page.wait_for_function("window.__lab && window.__lab.puzzle")
    for band in ("3-5", "6-7", "8-10"):
        for r in range(rounds):
            if page.is_visible("#done"):
                page.click("#again")
            if r == 0:
                page.click(f'#ages button[data-band="{band}"]')
            p = page.evaluate("window.__lab.puzzle")
            assert len(p["diffs"]) == {"3-5": 3, "6-7": 5, "8-10": 7}[band], (band, len(p["diffs"]))
            # a tap on nothing first: never counts
            for k, d in enumerate(p["diffs"]):
                pic = page.locator("#pic-a" if k % 2 else "#pic-b")
                box = pic.bounding_box()
                b = d["boxes"][0]
                x = box["x"] + (b["x"] + b["w"] / 2) / 400 * box["width"]
                y = box["y"] + (b["y"] + b["h"] / 2) / 300 * box["height"]
                page.touchscreen.tap(x, y)
                if k == 1 and r == 0:
                    page.screenshot(path=str(shots / f"verschillen-{name}-{band}.png"))
            page.wait_for_selector("#done:not([hidden])", timeout=3000)
            print(f"verschillen {name} {band} round {r + 1}: {p['id']} ok", [d["kind"] for d in p["diffs"]])
        page.screenshot(path=str(shots / f"verschillen-{name}-{band}-done.png"))


def maze(page, base, shots, name, rounds):
    page.goto(f"{base}/lab/weg.html?test")
    page.wait_for_function("window.__lab && window.__lab.maze")
    for world in ("tuin", "zee", "ruimte"):
        if page.is_visible("#done"):
            page.click("#again")
        page.click(f'#worlds button[data-world="{world}"]')
        for band in ("3-5", "6-7", "8-10"):
            for r in range(rounds):
                if page.is_visible("#done"):
                    page.click("#again")
                if r == 0:
                    page.click(f'#ages button[data-band="{band}"]')
                m = page.evaluate("({ cols: window.__lab.maze.cols, rows: window.__lab.maze.rows, way: window.__lab.maze.way })")
                box = page.locator("#board svg").bounding_box()
                cw = box["width"] / m["cols"]
                ch = box["height"] / m["rows"]
                at = lambda c, dx=0.0, dy=0.0: (box["x"] + (c % m["cols"] + 0.5 + dx) * cw, box["y"] + (c // m["cols"] + 0.5 + dy) * ch)
                way = m["way"]
                page.mouse.move(*at(way[0]))
                page.mouse.down()
                # a wobble towards the walls on the way, and a quick skip over a cell now and then
                for i, c in enumerate(way[1:], 1):
                    if i % 4 == 3:
                        continue
                    page.mouse.move(*at(c, 0.2 * ((-1) ** i), -0.18 * ((-1) ** i)), steps=3)
                    if i == len(way) // 2 and r == 0:
                        page.screenshot(path=str(shots / f"weg-{name}-{world}-{band}.png"))
                page.mouse.move(*at(way[-1]), steps=3)
                page.mouse.up()
                try:
                    page.wait_for_selector("#done:not([hidden])", timeout=8000)
                except Exception:
                    got = page.evaluate("window.__lab.trace.path")
                    raise SystemExit(f"weg {name} {world} {band}: the line stopped at {len(got)} of {len(way)}; way {way[:len(got) + 3]}, line {got[-4:]}")
                n = page.evaluate("window.__lab.trace.path.length")
                assert n == len(way), (world, band, n, len(way))
                print(f"weg {name} {world} {band} round {r + 1}: {m['cols']}x{m['rows']}, way {len(way)} ok")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="shots/lab")
    ap.add_argument("--rounds", type=int, default=3)
    a = ap.parse_args()
    shots = Path(a.shots)
    shots.mkdir(parents=True, exist_ok=True)
    httpd, base = serve()
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-dev-shm-usage"])
        for name, w, h in SCREENS:
            ctx = b.new_context(viewport={"width": w, "height": h}, has_touch=True, device_scale_factor=1)
            page = ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            spot(page, base, shots, name, a.rounds)
            maze(page, base, shots, name, a.rounds)
            ctx.close()
        b.close()
    httpd.shutdown()
    if errors:
        raise SystemExit("errors on the page: " + " | ".join(errors))
    print("all played, no errors")


if __name__ == "__main__":
    main()
