"""The cold first load of the home screen, measured the same way before and after a change.

Opens Bazibo in a fresh headless Chromium (empty cache, no service worker yet) with the network
throttled to Chrome DevTools' "Slow 4G" (562.5 ms latency, 1.44 Mbit/s down, 675 kbit/s up) and the
CPU throttled 4x, and reports, as the median of a few runs:
  fcp_ms          the first contentful paint (the splash's mark, or before it the first text or tile)
  first_tile_ms   the first home tile on screen with its name (from the start of the navigation)
  tiles_art_ms    every tile on the home screen with its picture
  ready_ms        `data-ready` on <html> (every game loaded; the smoke test waits for it)
  js_first / kb_first   JavaScript requests and transferred KB until the first tile
  js_total / kb_total   JavaScript requests and transferred KB until ready
  req_total / kb_all    every request of the page until ready
The service worker's own requests (its precache) are not the page's and are not counted here.

Run (one browser at a time on the dev host, memory-capped):
  uv run --with playwright python tools/load-timing.py                      # serves web/ locally
  uv run --with playwright python tools/load-timing.py https://bazibo-accept.pages.dev/
  uv run --with playwright python tools/load-timing.py --runs 5 --no-throttle <url>
  uv run --with playwright --with pillow python tools/load-timing.py --filmstrip shots/strip.png <url>
      (also a filmstrip of the first run: the screen every 250 ms until the tiles; a black frame is
      "nothing painted yet", what a phone in dark mode shows then)
The local server sends files uncompressed (Python's http.server); Cloudflare Pages sends them
compressed, so compare a site with itself before and after, not the two with each other.
"""
import argparse
import functools
import http.server
import json
import socket
import statistics
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent

STEP = [250]  # the filmstrip's step (--strip-step)
SLOW_4G = {"offline": False, "latency": 562.5, "downloadThroughput": 180000, "uploadThroughput": 84375}

# Marks taken inside the page, from the start of the navigation (performance.now()).
MARKS = """
(() => {
  const m = (window.__loadMarks = {});
  const look = () => {
    const tiles = [...document.querySelectorAll('#tile-groups .tile')];
    if (!m.first_tile_ms && tiles.some((t) => t.offsetWidth > 0 && t.textContent.trim())) {
      requestAnimationFrame(() => (m.first_tile_ms = performance.now()));
    }
    if (!m.tiles_art_ms && tiles.length && tiles.every((t) => t.querySelector('.tile-art')?.firstElementChild || t.querySelector('canvas.tile-art'))) {
      requestAnimationFrame(() => (m.tiles_art_ms = performance.now()));
    }
    if (!m.ready_ms && document.documentElement.dataset.ready === '1') m.ready_ms = performance.now();
    if (!m.ready_ms) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
})();
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(ROOT / "web")))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{port}/"


def filmstrip(frames, nav_wall, until_ms, path, title, fcp_ms=0, step=250):
    """The screen every `step` ms from the start of the navigation until `until_ms` (+500), in rows."""
    import base64
    import io

    from PIL import Image, ImageDraw

    w, h = 130, 282
    slots = list(range(0, int(until_ms) + 750, step))
    cols = min(10, len(slots))
    rows = (len(slots) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (w + 6) + 6, rows * (h + 26) + 34), "white")
    draw = ImageDraw.Draw(sheet)
    draw.text((6, 8), title, fill="black")
    for i, ms in enumerate(slots):
        shown = [f for f in frames if (f[0] - nav_wall) * 1000 <= ms]
        x = 6 + (i % cols) * (w + 6)
        y = 30 + (i // cols) * (h + 26)
        if shown and ms >= fcp_ms:
            img = Image.open(io.BytesIO(base64.b64decode(shown[-1][1]))).convert("RGB").resize((w, h))
        else:
            img = Image.new("RGB", (w, h), (17, 17, 17))  # nothing painted yet (before the first contentful paint)
        sheet.paste(img, (x, y))
        draw.text((x + 2, y + h + 4), f"{ms / 1000:.2f} s", fill="black")
    sheet.save(path)


def one_run(browser, url, throttle, strip=None):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="allow")
    page = ctx.new_page()
    page.add_init_script(MARKS)
    cdp = ctx.new_cdp_session(page)
    cdp.send("Network.enable")
    if throttle:
        cdp.send("Network.emulateNetworkConditions", SLOW_4G)
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    reqs = {}

    def on_response(e):
        r = reqs.setdefault(e["requestId"], {})
        r["type"] = e.get("type")
        r["url"] = e["response"]["url"]

    def on_finished(e):
        r = reqs.setdefault(e["requestId"], {})
        r["bytes"] = e.get("encodedDataLength", 0)
        r["at"] = e["timestamp"]

    def on_sent(e):
        r = reqs.setdefault(e["requestId"], {})
        r.setdefault("start", e["timestamp"])
        if e.get("type") == "Document" and "nav" not in state:
            state["nav"] = e["timestamp"]
            state["nav_wall"] = e.get("wallTime")

    state = {}
    cdp.on("Network.requestWillBeSent", on_sent)
    cdp.on("Network.responseReceived", on_response)
    cdp.on("Network.loadingFinished", on_finished)
    frames = []
    if strip:
        def on_frame(e):
            frames.append((e["metadata"]["timestamp"], e["data"]))
            cdp.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})

        cdp.on("Page.screencastFrame", on_frame)
        cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 60, "maxWidth": 390, "maxHeight": 844, "everyNthFrame": 1})
    page.goto(url, wait_until="commit", timeout=180000)
    # polled from here: the page's CSP (script-src 'self') refuses wait_for_function's string predicate
    deadline = time.time() + 300
    marks = {}
    while not (marks.get("ready_ms") and marks.get("tiles_art_ms") and marks.get("first_tile_ms")):
        if time.time() > deadline:
            raise TimeoutError(f"not ready after 300 s: {marks}")
        time.sleep(0.25)
        marks = page.evaluate("() => ({ ...(window.__loadMarks || {}) })")
    paint = page.evaluate("() => Object.fromEntries(performance.getEntriesByType('paint').map((p) => [p.name, p.startTime]))")
    if strip:
        cdp.send("Page.stopScreencast")
        filmstrip(frames, state.get("nav_wall") or frames[0][0], marks["first_tile_ms"], strip, f"{url}  (Slow 4G, CPU 4x; every {STEP[0]} ms; black: nothing painted yet)", paint.get("first-contentful-paint", 0), STEP[0])
    nav = state.get("nav") or min(r.get("start", 1e18) for r in reqs.values())
    first_at = nav + marks["first_tile_ms"] / 1000
    ready_at = nav + marks["ready_ms"] / 1000
    done = [r for r in reqs.values() if "at" in r and "url" in r]
    js = [r for r in done if r.get("type") == "Script" or r["url"].split("?")[0].endswith(".js")]
    before = [r for r in js if r["at"] <= first_at]
    until = [r for r in js if r["at"] <= ready_at]
    all_until = [r for r in done if r["at"] <= ready_at]
    out = {
        "fcp_ms": round(paint.get("first-contentful-paint", 0)),
        # when the page and its styles were in (ms from the navigation): what the first paint waits for
        "in_ms": {r["url"].split("?")[0].rsplit("/", 1)[-1] or "index.html": round((r["at"] - nav) * 1000) for r in done
                  if r["url"].split("?")[0].endswith((".css", "/", ".html", "app-csp.js", ".woff2"))},
        "first_tile_ms": round(marks["first_tile_ms"]),
        "tiles_art_ms": round(marks["tiles_art_ms"]),
        "ready_ms": round(marks["ready_ms"]),
        "js_first": len(before),
        "kb_first": round(sum(r.get("bytes", 0) for r in before) / 1024),
        "js_total": len(until),
        "kb_total": round(sum(r.get("bytes", 0) for r in until) / 1024),
        "req_total": len(all_until),
        "kb_all": round(sum(r.get("bytes", 0) for r in all_until) / 1024),
    }
    ctx.close()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url", nargs="?")
    ap.add_argument("--runs", type=int, default=3)
    ap.add_argument("--no-throttle", action="store_true")
    ap.add_argument("--json", help="write the runs and the medians here")
    ap.add_argument("--filmstrip", help="write a filmstrip of the first run here (needs pillow)")
    ap.add_argument("--strip-step", type=int, default=250, help="ms between the filmstrip's frames")
    a = ap.parse_args()
    STEP[0] = a.strip_step
    url = a.url or serve()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        runs = [one_run(browser, url, not a.no_throttle, a.filmstrip if i == 0 else None) for i in range(a.runs)]
        browser.close()
    med = {k: statistics.median(r[k] for r in runs) for k in runs[0] if isinstance(runs[0][k], (int, float))}
    for r in runs:
        print(json.dumps(r))
    print("median", json.dumps(med))
    if a.json:
        Path(a.json).write_text(json.dumps({"url": url, "throttle": not a.no_throttle, "runs": runs, "median": med}, indent=2))


if __name__ == "__main__":
    main()
