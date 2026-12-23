"""Render the mockups in src/*.html to png/<name>.png (Playwright, chromium; SCALE=2 for 2x, default 1x).
The pages load Verhalen's art and the lab generators as modules, so they are served over HTTP from the repo root.
A name ending in -tab is a tablet (1180 x 820), every other a phone (390 x 844).
Usage: uv run --with playwright==1.65.2 python render.py [name ...]   (no names = all)"""
import os
import socket
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
names = sys.argv[1:] or sorted(p.stem for p in (HERE / "src").glob("*.html"))
(HERE / "png").mkdir(exist_ok=True)
with socket.socket() as s:
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", str(ROOT)],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-dev-shm-usage"])
        for name in names:
            w, h = (1180, 820) if name.endswith("-tab") else (390, 844)
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=float(os.environ.get("SCALE", "1")))
            page = ctx.new_page()
            msgs = []
            page.on("console", lambda m: msgs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: msgs.append(str(e)))
            page.goto(f"http://127.0.0.1:{port}/docs/design/mockups-2026-12b/src/{name}.html")
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(400)
            page.screenshot(path=str(HERE / "png" / f"{name}.png"))
            over = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]")
            print(name, f"{w}x{h}", "scroll", over, *msgs)
            ctx.close()
        browser.close()
finally:
    srv.terminate()
