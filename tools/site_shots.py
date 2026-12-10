"""The screenshots of the game pages on bazibo.nl (web/img/site/<id>-<lang>.webp; tools/gen-site.mjs).

One real screen per game and language, as a child without the full version sees it: the home
screen, a tap on the game's tile, then the first free choice of its menu (the next level, the first
card, Spelen / Play) until the game is on screen; the how-to card is closed. Shot on a 390x844
phone, saved as WebP 480 px wide. These files are for the website only: they are not in the
service worker's ASSETS and not in the apps (tools/site-only.mjs).

Shoot the web/ of production, so a page never shows a part that is still on 'test' on main:

  git worktree add --detach ../bazibo-prod origin/production
  uv run --with playwright --with pillow python tools/site_shots.py --from ../bazibo-prod/web [--lang nl|en] [ids...]

One browser, one page, a memory cap on its JavaScript heap (agent-lxc has little memory to spare).
"""
import argparse
import functools
import http.server
import io
import json
import socket
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "img" / "site"
WIDTH = 480  # the saved width; the page shows it at most 240 CSS px wide
LOCALE = {"nl": "nl-NL", "en": "en-GB"}

# one step into a game: the first visible free choice in the active screen
STEP = """() => {
  const sc = [...document.querySelectorAll('section.screen.active')].pop();
  if (!sc) return 'noscreen';
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const free = (el) => vis(el) && !el.closest('.locked') && !el.closest('[class*=fold]');
  const pick = (sel) => [...sc.querySelectorAll(sel)].find(free);
  const play = [...sc.querySelectorAll('button')].find((el) => free(el)
    && /^(Spelen|Play|Start|Nieuwe tekening|New drawing)$/.test(el.textContent.trim()));
  const el = pick('.level-cell.next') || pick('.puzzel-pictures button') || pick('.level-cell')
    || pick('.option-card:not([aria-pressed])') || pick('.kleur-card:not(.teken-new)') || play;
  if (!el) return 'none';
  el.click();
  return el.className || el.textContent.trim();
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def game_ids():
    js = "import('./web/js/games.js').then((m) => console.log(m.GAMES.map((g) => g.id).join(',')))"
    return subprocess.run(["node", "-e", js], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip().split(",")


def close_card(page):
    if page.is_visible("#overlay"):
        page.click("#ov-buttons button")
        page.wait_for_timeout(400)


def main():
    from PIL import Image

    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="src", required=True, help="the web/ to shoot (production's)")
    ap.add_argument("--lang", choices=sorted(LOCALE), action="append")
    ap.add_argument("ids", nargs="*")
    a = ap.parse_args()
    src = Path(a.src).resolve()
    if not (src / "index.html").is_file():
        sys.exit(f"{src} is no web dir")
    ids = a.ids or game_ids()
    OUT.mkdir(parents=True, exist_ok=True)
    port = free_port()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(src)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--js-flags=--max-old-space-size=512", "--disable-gpu"])
            for lang in a.lang or ["nl", "en"]:
                ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                          is_mobile=True, has_touch=True, locale=LOCALE[lang])
                settings = json.dumps(json.dumps({"muted": True, "lang": lang}))
                ctx.add_init_script(f"localStorage.setItem('bubbels.settings.v1', {settings})")
                page = ctx.new_page()
                for gid in ids:
                    page.goto(f"{base}/index.html")
                    page.wait_for_selector("html[data-home='1']", timeout=20000)
                    page.click(f"#tile-{gid}")
                    page.wait_for_timeout(900)
                    steps = []
                    for _ in range(4):
                        close_card(page)
                        r = page.evaluate(STEP)
                        steps.append(r)
                        if r in ("none", "noscreen"):
                            break
                        page.wait_for_timeout(900)
                    close_card(page)
                    page.wait_for_timeout(600)
                    img = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
                    img = img.resize((WIDTH, round(img.height * WIDTH / img.width)), Image.LANCZOS)
                    out = OUT / f"{gid}-{lang}.webp"
                    img.save(out, "WEBP", quality=72, method=6)
                    print(f"{out.relative_to(ROOT)}  {out.stat().st_size // 1024} KB  {steps}", flush=True)
                ctx.close()
            browser.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
