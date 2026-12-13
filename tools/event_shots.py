"""Images for a Google Play promotional-content event (Play Console › Grow users › Promotional content),
rendered from the real app in headless Chromium. Writes store/events/<version>/*.png: the primary image
(1920x1080) and the square image (1080x1080 and 512x512), a few candidates of each.

Play's rules for these images (support.google.com/googleplay/android-developer/answer/12929944): no text,
no logo, no app name; the key content inside the safe zone (15% from the top, 20% from the bottom, 10% from
each side); no badges, button shapes or borders; a 24-bit PNG or JPG. So only the game's own drawings are
taken from the page, never a screen with words on it: the Kamertje verhuren board in the middle of a game,
the two players' tokens, and the three books of the Boekenplank (their tile drawings: a cover picture and
two white bars, no words). Every page background is made transparent for the capture, so each drawing comes
out alone (with its own shadow), and it is set on a flat brand tint at a size where it stays sharp. The
check of the result is tests/store-events.test.js (size, no alpha, the drawing inside the safe zone, 1 MB).

Run (one memory-capped browser, docs/how-to/social-post.md "On this machine"):
  timeout -s KILL 600 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \\
    uv run --with playwright==1.65.2 --with pillow python tools/event_shots.py [--ref <git ref>] [--version 1.19.0]

--ref: the commit whose web/ is shot (default the branch production on origin, what bazibo.nl serves); it is
copied with git archive and served on 127.0.0.1, so nothing is loaded from the internet and every flag is
production's. The page gets the store's stand-in that says the full version is owned (tools/social/shoot.mjs
OWNED_APP), as for the store screenshots; the 6x6 board and the books are free anyway.
"""
import argparse
import base64
import functools
import http.server
import io
import random
import subprocess
import sys
import tarfile
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

from store_shots import CHROME, Quiet, free_port

ROOT = Path(__file__).resolve().parent.parent
OWNED_APP = (ROOT / "tools" / "social" / "shoot.mjs").read_text().split("export const OWNED_APP = `")[1].split("`;")[0]

# brand tints (web/css/style.css): Bordspellen's tint for Kamertje, the brand's own for the Boekenplank
BOARD_TINT = "#fbe8de"
BRAND_TINT = "#edeafb"
SAFE = {"top": 0.15, "bottom": 0.20, "side": 0.10}

# Every page background off, so a drawing is captured alone; the board keeps its own edge and shadow.
CLEAR_CSS = """
*:not(.kv-board) { background: transparent !important; }
.tile, .kv-chip, .vier-chip { box-shadow: none !important; border-color: transparent !important; }
.kv-board { animation: none !important; }
.kv-box.fresh { animation: none !important; }
/* both players' tokens as they look on their own turn (the one waiting is shown dimmer in the game) */
.kv-chip, .kv-chip .token { opacity: 1 !important; filter: none !important; animation: none !important; }
"""

# ---------- a mid-game board of Kamertje verhuren ----------
N = 6  # the 6x6 board (free, ages 6-7): big enough to look like a game, small enough to read at 512 px


def geom(n):
    """Lines and boxes as web/games/kamertje/rules.js numbers them (horizontal lines first)."""
    h = (n + 1) * n
    total = h + n * (n + 1)
    box_lines = [[r * n + c, (r + 1) * n + c, h + r * (n + 1) + c, h + r * (n + 1) + c + 1] for r in range(n) for c in range(n)]
    line_boxes = [[] for _ in range(total)]
    for b, ls in enumerate(box_lines):
        for i in ls:
            line_boxes[i].append(b)
    return total, box_lines, line_boxes


def plan_game(seed, n=N):
    """Two children playing as children do (mostly take a box when there is one, now and then miss it; else a
    line that gives none away, else the line that gives away least), stopped in the middle: some boxes of
    each, lines still to draw.
    Returns the lines in order, or None when this seed does not give such a moment."""
    total, box_lines, line_boxes = geom(n)
    rnd = random.Random(seed)
    lines, boxes, turn, order, movers = [0] * total, [0] * (n * n), 1, [], []
    sides = lambda b: sum(1 for i in box_lines[b] if lines[i])

    def play(i):
        nonlocal turn
        lines[i] = turn
        order.append(i)
        movers.append(turn)
        closed = False
        for b in line_boxes[i]:
            if not boxes[b] and sides(b) == 4:
                boxes[b] = turn
                closed = True
        if not closed:
            turn = 3 - turn

    plain = False  # the last line closed no box
    while 0 in lines:
        free = [i for i in range(total) if not lines[i]]
        caps = [i for i in free if any(not boxes[b] and sides(b) == 3 for b in line_boxes[i])]
        # a moment to stop: a fair score, about a third of the board taken, just after a plain line that was
        # the first line of its child's turn (kamertje.js glows every line of a turn until the other child
        # moves, so only then is the glow on that one line)
        a, b = boxes.count(1), boxes.count(2)
        first_of_turn = len(movers) >= 2 and movers[-2] != movers[-1]
        if plain and first_of_turn and 10 <= a + b <= 14 and abs(a - b) <= 1:
            return order
        others = [i for i in free if i not in caps]
        if caps and (not others or rnd.random() < 0.8):  # a child sees the box four times in five
            play(caps[0])
            plain = False
            continue
        free = others
        gives = lambda i: sum(1 for b in line_boxes[i] if not boxes[b] and sides(b) == 2)
        least = min(gives(i) for i in free)
        pool = [i for i in free if gives(i) == least]
        before = sum(1 for v in boxes if v)
        play(pool[int(rnd.random() * len(pool))])
        plain = sum(1 for v in boxes if v) == before
    return None


def mid_game():
    for seed in range(1, 500):
        order = plan_game(seed)
        if order:
            return seed, order
    sys.exit("no seed gave a mid-game board")


# ---------- capture ----------
def export_web(ref, into):
    """web/ of `ref` (git archive) into the folder `into`; returns (its web/, full sha)."""
    def rev(r):
        p = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "--verify", "-q", f"{r}^{{commit}}"], capture_output=True, text=True)
        return p.stdout.strip() if p.returncode == 0 else ""

    sha = rev(ref)
    if not sha and ref == "origin/production":
        subprocess.run(["git", "-C", str(ROOT), "fetch", "-q", "origin", "production"], check=True)
        sha = rev("FETCH_HEAD")
    if not sha:
        sys.exit(f"unknown ref {ref}")
    tmp = Path(into)
    data = subprocess.run(["git", "-C", str(ROOT), "archive", sha, "web"], capture_output=True, check=True).stdout
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        t.extractall(tmp, filter="data")
    return tmp / "web", sha


def shot(page, sel, pad, path):
    """The element `sel` alone (everything else on the page hidden, so no word or button of the screen
    around it comes along), with `pad` CSS px around it for its shadow, on a transparent background."""
    page.evaluate(
        """(sel) => {
          document.querySelector('#event-only')?.remove();
          const s = document.createElement('style');
          s.id = 'event-only';
          s.textContent = `body * { visibility: hidden !important; } ${sel}, ${sel} * { visibility: visible !important; }`;
          document.head.append(s);
        }""",
        sel,
    )
    box = page.locator(sel).first.bounding_box()
    clip = {"x": box["x"] - pad, "y": box["y"] - pad, "width": box["width"] + 2 * pad, "height": box["height"] + 2 * pad}
    page.screenshot(path=str(path), clip=clip, omit_background=True)
    page.evaluate("document.querySelector('#event-only')?.remove()")
    return path


def capture(web, raw):
    """Serve `web` on 127.0.0.1, play the planned board and take the drawings into `raw`."""
    port = free_port()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(web)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    seed, order = mid_game()
    foreign = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None)
            try:
                st, ids = play_and_shoot(browser, base, order, raw, foreign)
            finally:
                browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
    if foreign:
        sys.exit(f"the page asked for something outside 127.0.0.1: {foreign[:3]}")
    return {"seed": seed, "lines": len(order), "scores": st["scores"], "books": ids}


def play_and_shoot(browser, base, order, raw, foreign):
    # a 10" tablet on its side, at 5x so the drawings stay sharp at their size in the image. bypass_csp only
    # in this capture context: the page's CSP (style-src 'self') would refuse the capture's own <style> tags
    # (CLEAR_CSS and shot's #event-only); the app itself is not changed
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=5, locale="nl-NL",
                              has_touch=True, color_scheme="light", reduced_motion="reduce", bypass_csp=True)
    ctx.add_init_script(OWNED_APP)
    own = lambda u: u == base or u.startswith(base + "/") or u.startswith("data:")
    ctx.route(lambda u: not own(u), lambda r: (foreign.append(r.request.url), r.abort()))
    page = ctx.new_page()
    page.goto(f"{base}/index.html?test=1")  # one load for everything below
    page.wait_for_selector("html[data-ready='1']")
    page.wait_for_timeout(600)
    page.add_style_tag(content=CLEAR_CSS)

    # the three books of the Boekenplank, each its tile drawing only (its name is left out)
    books = page.locator("#tile-groups .tile.book")
    ids = [books.nth(k).get_attribute("data-book") for k in range(books.count())]
    if len(ids) != 3:
        sys.exit(f"expected three books on the Boekenplank, got {ids}")
    for b in ids:
        page.locator(f"#tile-verhalen-{b}").scroll_into_view_if_needed()
        page.wait_for_timeout(150)
        shot(page, f"#tile-verhalen-{b} .tile-art", 4, raw / f"book-{b}.png")

    # Kamertje verhuren, 6x6, two children together (Samen spelen): the planned lines, through the game itself
    page.locator("#tile-kamertje").scroll_into_view_if_needed()
    page.locator("#tile-kamertje").tap()
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.kamertje.choose({ size: '6x6', mode: 'duo' })")
    page.evaluate("window.__bubbels.kamertje.start(1)")
    page.wait_for_timeout(400)
    for i in order:
        page.evaluate(f"window.__bubbels.kamertje.tap({i})")
    page.wait_for_timeout(600)
    st = page.evaluate("window.__bubbels.kamertje.state()")
    if st["over"] or st["history"] != len(order) or sum(1 for v in st["lines"] if v) != len(order):
        sys.exit(f"the board did not play out as planned: {st['history']} of {len(order)} lines")
    glow = page.evaluate("(document.querySelector('#kamertje-board .kv-glow')?.getAttribute('d') || '').split('M').length - 1")
    if glow != 1:
        sys.exit(f"the game's glow marks {glow} lines, not the last one alone")
    page.evaluate("document.activeElement && document.activeElement.blur()")
    page.wait_for_timeout(200)
    shot(page, "#kamertje-board", 56, raw / "board.png")
    for p_ in (1, 2):
        shot(page, f"#kamertje-turn .kv-chip[data-player='{p_}'] .token", 1, raw / f"token-{p_}.png")
    ctx.close()
    return st, ids


# ---------- composition ----------
def data_url(path):
    return "data:image/png;base64," + base64.b64encode(Path(path).read_bytes()).decode()


def compose(page, size, bg, items, out):
    """`items`: (png, x, y, w) in image px, the png's top-left and width (its height follows)."""
    w, h = size
    imgs = "".join(
        f'<img src="{data_url(src)}" style="position:absolute;left:{x}px;top:{y}px;width:{iw}px;height:auto">' for src, x, y, iw in items
    )
    page.set_viewport_size({"width": w, "height": h})
    page.set_content(f'<!doctype html><html><body style="margin:0;width:{w}px;height:{h}px;background:{bg};position:relative;overflow:hidden">{imgs}</body></html>')
    page.wait_for_function("[...document.images].every((i) => i.complete && i.naturalWidth)")
    page.screenshot(path=str(out))
    from PIL import Image

    Image.open(out).convert("RGB").save(out, optimize=True)  # 24-bit, no alpha (Play)


def layouts(raw):
    """The candidates: name -> (size, background, items). Sizes in image px; each drawing PNG has its padding
    (the shadow) around it, which is counted in the safe-zone check of the test, not here."""
    from PIL import Image

    def wh(name):
        return Image.open(raw / name).size

    def place(name, cx, cy, w):
        """`name` centred on (cx, cy), `w` px wide (padding included)."""
        iw, ih = wh(name)
        h = w * ih / iw
        return (raw / name, round(cx - w / 2), round(cy - h / 2), round(w))

    books = sorted(p.name for p in raw.glob("book-*.png"))
    order = [f"book-{b}.png" for b in ("wereld", "laag", "esopet")]
    books = [b for b in order if b in books] + [b for b in books if b not in order]
    out = {}
    # the safe zone's middle: y = (0.15 + 0.80) / 2 of the height
    cy = 1080 * 0.475
    # A: the board alone, the two friends beside it
    out["primary-a-kamertje-1920x1080"] = ((1920, 1080), BOARD_TINT, [
        place("board.png", 860, cy - 15, 730),
        place("token-1.png", 1330, cy - 95, 150),
        place("token-2.png", 1330, cy + 95, 150),
    ])
    # B: the three books in a row
    out["primary-b-boekenplank-1920x1080"] = ((1920, 1080), BRAND_TINT, [place(b, 960 + (k - 1) * 520, cy, 470) for k, b in enumerate(books)])
    # C: the board on the left, the three books on the right
    out["primary-c-samen-1920x1080"] = ((1920, 1080), BRAND_TINT, [place("board.png", 580, cy - 15, 730)] + [
        place(b, 1060 + k * 265, cy, 250) for k, b in enumerate(books)])
    sq = 1080 * 0.475
    out["square-a-kamertje-1080x1080"] = ((1080, 1080), BOARD_TINT, [
        place("board.png", 470, sq, 690),
        place("token-1.png", 880, sq - 75, 120),
        place("token-2.png", 880, sq + 75, 120),
    ])
    out["square-b-boekenplank-1080x1080"] = ((1080, 1080), BRAND_TINT, [place(b, 540 + (k - 1) * 285, sq, 280) for k, b in enumerate(books)])
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--ref", default="origin/production")
    ap.add_argument("--version", default="1.19.0")
    args = ap.parse_args()
    out_dir = ROOT / "store" / "events" / args.version
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="event-shots-") as tmp:
        web, sha = export_web(args.ref, tmp)
        raw = Path(tmp) / "raw"
        raw.mkdir()
        info = capture(web, raw)
        compose_all(raw, out_dir)
    print(f"shot from {sha[:7]}: board seed {info['seed']}, {info['lines']} lines, score {info['scores']}, books {info['books']}")


def compose_all(raw, out_dir):
    from PIL import Image

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None)
        page = browser.new_page(device_scale_factor=1)
        for name, (size, bg, items) in layouts(raw).items():
            path = out_dir / f"{name}.png"
            compose(page, size, bg, items, path)
            print(f"{path.relative_to(ROOT)}  {path.stat().st_size // 1024} KB")
            if name.startswith("square-"):
                small = out_dir / f"{name.rsplit('-', 1)[0]}-512x512.png"
                Image.open(path).resize((512, 512), Image.LANCZOS).save(small, optimize=True)
                print(f"{small.relative_to(ROOT)}  {small.stat().st_size // 1024} KB")
        browser.close()


if __name__ == "__main__":
    main()
