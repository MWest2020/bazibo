"""Large screens: Bazibo on classroom touch displays (24", 36" and up; 1080p and 4K, landscape and
portrait), seen from 2 to 3 metres. Audits the home screen, Settings, the parental gate and every
game's menu and play screen at the sizes below, and writes screenshots and a JSON report:

  * overflow: an element past the screen's edge, or sideways scroll;
  * text: the smallest visible text (CSS px) and how much is under the large-screen minimum;
  * targets: buttons and tiles under ~64 CSS px;
  * canvases: a canvas whose backing store is smaller than its CSS size x devicePixelRatio (blurry);
  * pictures: a raster <img> or background shown larger than its own pixels (blurry);
  * use of the screen: the box the content fills, as a share of the screen.

Run (one browser at a time, memory-capped: 4K pages are heavy):

  flock ~/.cache/bazibo-browser.lock systemd-run --user --scope -p MemoryMax=3000M -p MemorySwapMax=0 \\
    uv run --with playwright python tools/large_screens.py [--from DIR] [--out DIR] [--sizes 1080p,4k-2x,4k,portrait] [--games a,b] [--flags groot-scherm]

--from DIR: audit the web/ of another checkout (e.g. origin/main before a change). --flags: release
flags to turn on (the tier itself is behind 'groot-scherm' until Mark's "live"). Output (default
shots/large/<label>/) is gitignored; docs/reference/large-screens.md shows a chosen few.
"""
import functools
import http.server
import json
import os
import socket
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
CHROME = os.environ.get(
    "CHROME",
    "/home/agent/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
)
# label: (CSS width, CSS height, devicePixelRatio). A 4K panel under Android usually runs at density 2
# (1920x1080 CSS at 2x); a PC browser on a 4K panel without scaling gives 3840x2160 CSS at 1x.
SIZES = {
    "1080p": (1920, 1080, 1),
    "4k-2x": (1920, 1080, 2),
    "4k": (3840, 2160, 1),
    "portrait": (1080, 1920, 1),
    "1080p-2x": (960, 540, 2),
}
# the large-screen minimums (docs/reference/large-screens.md)
MIN_TARGET = 64
MIN_TEXT = 18

MEASURE_JS = """(minTarget, minText) => {
  const vw = innerWidth, vh = innerHeight, dpr = devicePixelRatio;
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    return !el.closest('[hidden], [aria-hidden="true"] .sr-only, .sr-only, .visually-hidden');
  };
  const inView = (r) => r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
  const name = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : ''));
  const all = [...document.querySelectorAll('body *')].filter((el) => !['SCRIPT', 'STYLE', 'TEMPLATE', 'svg', 'path', 'g'].includes(el.tagName) && !(el instanceof SVGElement && !(el instanceof SVGSVGElement)));
  const vis = all.filter(shown);
  // overflow past the screen's edges (an element inside a scroll box that clips it is fine)
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflow)) return true; } return false; };
  const over = vis.filter((el) => { const r = el.getBoundingClientRect(); return (r.right > vw + 1 || r.left < -1) && !clipped(el); }).slice(0, 12).map((el) => { const r = el.getBoundingClientRect(); return `${name(el)} ${Math.round(r.left)}..${Math.round(r.right)}`; });
  const sideways = document.scrollingElement.scrollWidth > vw + 1;
  // text: every visible element with its own text in view
  const texts = [];
  for (const el of vis) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect(); if (!inView(r)) continue;
    texts.push([parseFloat(getComputedStyle(el).fontSize), name(el), el.textContent.trim().slice(0, 24)]);
  }
  texts.sort((a, b) => a[0] - b[0]);
  // targets: buttons, links, tiles and cells in view
  const tsel = 'button, a[href], [role="button"], input:not([type=hidden]), select, .tile, .level-cell';
  const targets = [...document.querySelectorAll(tsel)].filter(shown).filter((el) => inView(el.getBoundingClientRect())).map((el) => { const r = el.getBoundingClientRect(); return [Math.round(Math.min(r.width, r.height)), name(el), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)]; });
  targets.sort((a, b) => a[0] - b[0]);
  // canvases: backing store vs CSS size x dpr
  const canvases = [...document.querySelectorAll('canvas')].filter(shown).map((c) => { const r = c.getBoundingClientRect(); return { name: name(c), css: [Math.round(r.width), Math.round(r.height)], store: [c.width, c.height], soft: c.hasAttribute('data-soft'), ratio: +Math.min(c.width / (r.width * dpr), c.height / (r.height * dpr)).toFixed(2) }; });
  // raster pictures shown bigger than their pixels
  const raster = (u) => u && !/\\.svg(\\?|#|$)/i.test(u) && !u.startsWith('data:image/svg');
  const blurry = [];
  for (const im of document.querySelectorAll('img')) { if (!shown(im) || !raster(im.currentSrc || im.src)) continue; const r = im.getBoundingClientRect(); const k = Math.min(im.naturalWidth / (r.width * dpr), im.naturalHeight / (r.height * dpr)); if (k < 0.95) blurry.push(`${name(im)} ${(im.currentSrc || im.src).split('/').pop()} ${im.naturalWidth}px shown ${Math.round(r.width * dpr)}px`); }
  for (const el of vis) { const bg = getComputedStyle(el).backgroundImage; const m = bg && bg.match(/url\\(["']?([^"')]+)/); if (m && raster(m[1])) blurry.push(`${name(el)} background ${m[1].split('/').pop()}`); }
  // the box the content fills (leaf elements in view)
  let x0 = vw, y0 = vh, x1 = 0, y1 = 0;
  for (const el of vis) { if (el.children.length && el.tagName !== 'CANVAS' && el.tagName !== 'BUTTON') continue; const r = el.getBoundingClientRect(); if (!inView(r)) continue; x0 = Math.min(x0, Math.max(0, r.left)); y0 = Math.min(y0, Math.max(0, r.top)); x1 = Math.max(x1, Math.min(vw, r.right)); y1 = Math.max(y1, Math.min(vh, r.bottom)); }
  const fill = x1 > x0 ? +(((x1 - x0) * (y1 - y0)) / (vw * vh)).toFixed(2) : 0;
  return { vw, vh, dpr, sideways, over, minText: texts.length ? texts[0][0] : null, smallText: texts.filter((t) => t[0] < minText).length, texts: texts.slice(0, 6), textCount: texts.length,
    minTarget: targets.length ? targets[0][0] : null, smallTargets: targets.filter((t) => t[0] < minTarget).slice(0, 8), targetCount: targets.length,
    canvases, blurry: blurry.slice(0, 8), fill, contentBox: [Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1)] };
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def measure(page):
    return page.evaluate(f"(a) => ({MEASURE_JS})(a[0], a[1])", [MIN_TARGET, MIN_TEXT])


def close_card(page):
    for _ in range(3):
        page.wait_for_timeout(250)
        if page.is_visible("#overlay"):
            page.click("#ov-buttons button >> nth=0")
            page.wait_for_timeout(250)
        else:
            return


ENTER_PLAY_JS = """() => {
  // the shortest way from a game's menu into play, as a child would tap: the Play bar, else the
  // first open level cell, else the first open option card, else the first picture card
  const screen = document.querySelector('.screen.active');
  if (!screen) return 'no screen';
  const vis = (el) => el && el.getBoundingClientRect().height > 0 && !el.closest('[hidden], .fold-body');
  const pick = [
    ...screen.querySelectorAll('.menu-actions .btn, .menu-actions button'),
    ...screen.querySelectorAll('.level-cell:not(.locked)'),
    ...screen.querySelectorAll('.option-card.wide:not(.locked), .kleur-card:not(.locked)'),
    ...screen.querySelectorAll('.option-card:not(.locked)'),
  ].find(vis);
  if (!pick) return 'nothing to tap';
  pick.click();
  return pick.className || pick.id;
}"""


def enter_play(page):
    """From a game's menu into play: the first open choice, again while the screen is still a menu
    (a kind of round, then its level), at most three taps. Returns what was tapped."""
    taps = []
    for _ in range(3):
        taps.append(page.evaluate(ENTER_PLAY_JS))
        page.wait_for_timeout(500)
        close_card(page)
        page.wait_for_timeout(300)
        still = page.evaluate("""() => { const m = document.querySelector('.screen.active .menu');
          return !!m && m.getBoundingClientRect().height > 0 && !!m.querySelector('.level-cell:not(.locked), .menu-actions .btn'); }""")
        if not still or taps[-1] == 'nothing to tap':
            break
    return " > ".join(t[:24] for t in taps)


def audit(browser, base, label, size, out, games=None, flags=None):
    w, h, dpr = size
    ctx = browser.new_context(bypass_csp=True, viewport={"width": w, "height": h}, device_scale_factor=dpr,
                              is_mobile=False, has_touch=True, locale="nl-NL", reduced_motion="reduce")
    ctx.add_init_script("localStorage.setItem('bubbels.settings.v1', JSON.stringify({muted: true, lang: 'nl'}))")
    if flags:  # release flags on (main.js reads them only with ?test), e.g. groot-scherm before it is live
        ctx.add_init_script(f"window.__baziboRelease = Object.assign({{}}, window.__baziboRelease, {json.dumps(flags)});")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    report = {"size": size, "screens": {}}
    out.mkdir(parents=True, exist_ok=True)

    def home():
        page.goto(base + "/index.html?test")
        page.wait_for_selector("html[data-ready='1']", timeout=30000)
        page.wait_for_timeout(400)

    def snap(key):
        page.screenshot(path=str(out / f"{key}.png"))
        report["screens"][key] = measure(page)

    home()
    snap("home")
    page.evaluate("document.querySelector('#screen-home').scrollTop = 1e6")
    page.wait_for_timeout(200)
    snap("home-end")
    page.click("#btn-settings")
    page.wait_for_selector("#screen-settings.active")
    page.wait_for_timeout(300)
    snap("settings")
    home()
    page.click("#btn-settings")
    page.click("#btn-transfer")
    page.wait_for_selector(".gate-input")
    page.wait_for_timeout(300)
    snap("gate")
    home()
    ids = page.eval_on_selector_all("#tile-groups .tile[data-game]:not([hidden])", "els => els.map((e) => e.dataset.game)")
    for gid in ids:
        if games and gid not in games:
            continue
        try:
            home()
            page.locator(f"#tile-{gid}").scroll_into_view_if_needed()
            page.locator(f"#tile-{gid}").click()
            page.wait_for_selector("#overlay:not([hidden]), .screen.active:not(#screen-home)", timeout=10000)
            close_card(page)
            page.wait_for_timeout(300)
            snap(f"{gid}-menu")
            how = enter_play(page)
            page.wait_for_timeout(300)
            snap(f"{gid}-play")
            report["screens"][f"{gid}-play"]["entered"] = how
        except Exception as e:  # keep the rest of the audit
            report["screens"][f"{gid}-error"] = {"error": str(e)[:300]}
    report["errors"] = errors[:20]
    ctx.close()
    return report


def summary(report):
    lines = []
    for key, m in report["screens"].items():
        if "error" in m:
            lines.append(f"  {key}: ERROR {m['error'][:120]}")
            continue
        bad = []
        if m["sideways"] or m["over"]:
            bad.append(f"overflow {m['over'][:3]}")
        if m["minText"] is not None and m["minText"] < MIN_TEXT:
            bad.append(f"text {m['minText']}px ({m['smallText']}/{m['textCount']} under {MIN_TEXT})")
        if m["smallTargets"]:
            bad.append(f"targets {m['minTarget']}px ({len(m['smallTargets'])}+ under {MIN_TARGET})")
        soft = [c for c in m["canvases"] if c["ratio"] < 0.95 and not c.get("soft")]
        if soft:
            bad.append(f"canvas {[(c['name'], c['ratio']) for c in soft][:3]}")
        if m["blurry"]:
            bad.append(f"raster {m['blurry'][:2]}")
        bad.append(f"fill {m['fill']}")
        lines.append(f"  {key}: " + "; ".join(bad))
    return "\n".join(lines)


def main():
    args = sys.argv[1:]
    src = ROOT
    if "--from" in args:
        src = Path(args[args.index("--from") + 1]).resolve()
    out_root = Path(args[args.index("--out") + 1]) if "--out" in args else ROOT / "shots" / "large"
    sizes = args[args.index("--sizes") + 1].split(",") if "--sizes" in args else ["1080p", "4k-2x", "4k", "portrait"]
    games = set(args[args.index("--games") + 1].split(",")) if "--games" in args else None
    flags = {f: True for f in args[args.index("--flags") + 1].split(",")} if "--flags" in args else None
    port = free_port()
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(src)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}/web"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME)
            for label in sizes:
                rep = audit(browser, base, label, SIZES[label], out_root / label, games, flags)
                (out_root / label / "report.json").write_text(json.dumps(rep, indent=1))
                print(f"{label} {SIZES[label]}")
                print(summary(rep))
                if rep["errors"]:
                    print("  page errors:", rep["errors"][:5])
            browser.close()
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
