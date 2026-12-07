"""Foto -> kleurplaat: before/after pictures and timings for every test image (tests/fixtures/foto/).

Runs the real pipeline (web/games/kleuren/foto-lijnen.js) in headless Chromium on each generated
test image (never a real photo of a child; see tests/fixtures/foto/PROVENANCE.md), and writes:
  shots/foto-<name>.png        the image beside the drawing at every detail level (max on the right)
  shots/foto-<name>-max.png    the image beside the drawing at the highest level only
  shots/foto-evidence.json     per image and level: regions, the smallest region, the time taken
  shots/foto-print-<engine>-<image>-<pieces>.png   the print in print media, A4, in Chromium and WebKit
                                                   (portrait and landscape; 0 = the plain colouring page)
  shots/foto-print-chromium-*.pdf                  Chromium's own PDF of the same print
Timing is measured three times per image: unthrottled, and with Chromium's CPU throttling at 4x and
6x, a rough stand-in for a mid-range Android phone (not a real phone: see the README's notes).

Run: uv run --with playwright python tools/foto-evidence.py
"""
import functools
import http.server
import json
import socket
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
FIXTURES = ROOT / "tests" / "fixtures" / "foto"
SHOTS = ROOT / "shots"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


RUN_JS = """
async ([src, throttled]) => {
  const { photoToPage, MAX_SIDE, MAX_DETAIL } = await import('/web/games/kleuren/foto-lijnen.js');
  const img = new Image();
  img.src = src;
  await img.decode();
  const s = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
  const out = [];
  const pages = [];
  for (let level = 0; level <= MAX_DETAIL; level++) {
    const t0 = performance.now();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    c.width = 0;
    const page = photoToPage(data.data, w, h, level);
    data.data.fill(0);
    const ms = performance.now() - t0;
    out.push({ level, ms: Math.round(ms), regions: page.regions.length, smallest: Math.min(...page.areas), grid: page.grid });
    pages.push(page);
  }
  if (!throttled) {
    const box = document.querySelector('#box');
    box.innerHTML = '';
    const pic = new Image();
    pic.src = src;
    pic.className = 'before';
    box.appendChild(pic);
    const svg = (p) => `<svg class="after" viewBox="${p.viewBox}"><g stroke="#111" stroke-width="${p.stroke}" stroke-linejoin="round" stroke-linecap="round" fill="#fff">${p.regions.map((r) => `<path d="${r.d}"/>`).join('')}</g></svg>`;
    for (const p of pages) box.insertAdjacentHTML('beforeend', svg(p));
    const pair = document.querySelector('#pair');
    pair.innerHTML = '';
    const pic2 = new Image();
    pic2.src = src;
    pic2.className = 'before';
    pair.appendChild(pic2);
    pair.insertAdjacentHTML('beforeend', svg(pages[pages.length - 1]));
    await pic.decode();
    await pic2.decode();
  }
  return { w, h, out };
}
"""

PAGE = """<!doctype html><meta charset=utf-8><style>
body{margin:0;background:#fff;font:14px sans-serif}
#box{display:flex;gap:10px;align-items:center;padding:10px;background:#fff}
#box,#pair{display:flex;gap:10px;align-items:center;padding:10px;background:#fff;width:max-content}
#box .before,#box .after,#pair .before,#pair .after{height:360px;width:auto;border:1px solid #ddd}
</style><div id=box></div><div id=pair></div>"""


PRINT_JS = """async ([src, pieces]) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  const f = window.__bubbels.kleur.foto;
  f.snapFrom(img);  // the same capture as a camera frame (foto.js)
  f.print(pieces);
  return f.state();
}"""


def prints(p, base):
    """The print previews: the app's own print sheet in print media, per engine, on an A4-sized page."""
    out = {}
    for engine in ("chromium", "webkit"):
        try:
            browser = getattr(p, engine).launch()
        except Exception as e:  # WebKit is not installed everywhere
            out[engine] = f"not run: {e}"
            continue
        for name, land in (("person-woman-closeup", False), ("car", True)):
            for pieces in (0, 12):
                size = {"width": 1123, "height": 794} if land else {"width": 794, "height": 1123}
                page = browser.new_page(viewport={"width": 390, "height": 844})
                page.add_init_script("window.print = () => {};")
                page.goto(base + "/web/index.html?test")
                page.wait_for_selector("html[data-ready='1']", timeout=30000)
                st = page.evaluate(PRINT_JS, [f"{base}/tests/fixtures/foto/{name}.jpg", pieces])
                page.set_viewport_size(size)
                page.emulate_media(media="print")
                page.wait_for_timeout(200)
                shot = SHOTS / f"foto-print-{engine}-{name}-{pieces}.png"
                page.screenshot(path=str(shot))
                row = {"printing": st["printing"], "shot": shot.name}
                if engine == "chromium":
                    pdf = SHOTS / f"foto-print-chromium-{name}-{pieces}.pdf"
                    page.pdf(path=str(pdf), prefer_css_page_size=True, print_background=True)
                    import re as _re
                    data = pdf.read_bytes()
                    row["pdf_pages"] = data.count(b"/Type /Page") - data.count(b"/Type /Pages")
                    row["pdf_mediabox"] = [m.decode() for m in _re.findall(rb"/MediaBox\s*\[([^\]]*)\]", data)[:1]]
                out.setdefault(engine, {})[f"{name}-{pieces}"] = row
                print(f"print {engine} {name} {pieces}: {row}")
                page.close()
        browser.close()
    return out


def main():
    SHOTS.mkdir(exist_ok=True)
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    names = sorted(p.name for p in FIXTURES.glob("*.jpg"))
    if len(sys.argv) > 1:
        names = [n for n in names if any(a in n for a in sys.argv[1:])]
    report = {}
    foreign = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1700, "height": 420})
        page.on("request", lambda r: None if r.url.startswith(base) or r.url.startswith("data:") else foreign.append(r.url))
        cdp = page.context.new_cdp_session(page)
        page.goto(base + "/web/robots.txt")
        page.set_content(PAGE)
        for name in names:
            src = f"{base}/tests/fixtures/foto/{name}"
            rows = {}
            for rate in (1, 4, 6):
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": rate})
                res = page.evaluate(RUN_JS, [src, rate != 1])
                rows[f"x{rate}"] = res["out"]
            cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
            page.locator("#box").screenshot(path=str(SHOTS / f"foto-{Path(name).stem}.png"))
            page.locator("#pair").screenshot(path=str(SHOTS / f"foto-{Path(name).stem}-max.png"))
            report[name] = {"size": [res["w"], res["h"]], **rows}
            mx = rows["x1"][-1]
            print(f"{name}: {res['w']}x{res['h']}, max detail {mx['regions']} regions (smallest {mx['smallest']:.3f}),"
                  f" {rows['x1'][-1]['ms']} ms / x4 {rows['x4'][-1]['ms']} ms / x6 {rows['x6'][-1]['ms']} ms")
        browser.close()
        report["_prints"] = prints(p, base)
    httpd.shutdown()
    report["_foreign_requests"] = foreign
    (SHOTS / "foto-evidence.json").write_text(json.dumps(report, indent=1))
    print(f"requests outside the local server: {len(foreign)}")
    return 1 if foreign else 0


if __name__ == "__main__":
    sys.exit(main())
