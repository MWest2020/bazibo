"""Render the mockups in src/*.html to png/<name>.png (Playwright, chromium; SCALE=2 for 2x, default 1x).
Usage: render.py [name ...]   (no names = all)"""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
TABLET = {"a2-two-tablet", "a4-end", "r0-section", "r1-sand", "r2-pond", "r3-lights", "r4-colourwind"}

names = sys.argv[1:] or sorted(p.stem for p in (HERE / "src").glob("*.html"))
(HERE / "png").mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--disable-dev-shm-usage"])
    for name in names:
        w, h = (1180, 820) if name in TABLET else (390, 844)
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=float(os.environ.get("SCALE", "1")))
        page = ctx.new_page()
        msgs = []
        page.on("console", lambda m: msgs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: msgs.append(str(e)))
        page.goto((HERE / "src" / f"{name}.html").as_uri())
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(150)
        page.screenshot(path=str(HERE / "png" / f"{name}.png"))
        over = page.evaluate("[document.documentElement.scrollWidth, document.documentElement.scrollHeight]")
        print(name, f"{w}x{h}", "scroll", over, *msgs)
        ctx.close()
    browser.close()
