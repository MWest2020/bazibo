"""Images for a Google Play promotional-content event (Play Console › Grow users › Promotional content),
rendered from the real app in headless Chromium. Writes store/events/<event>/*.png: the primary image
(1920x1080) and the square image (1080x1080 and 512x512), a few candidates of each. Two sets: 1.19.0 (a Major
update: Kamertje verhuren and the Boekenplank) and kerst-2026 (a time-limited event: Kerstsfeer, the release
flag 'kerst', on a day in its window).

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
    uv run --with playwright==1.65.2 --with pillow python tools/event_shots.py [--ref <git ref>] [--event 1.19.0|kerst-2026]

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

from store_shots import CHROME, SEEDED_RANDOM, Quiet, free_port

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
    x, y = max(box["x"] - pad, 0), max(box["y"] - pad, 0)  # never above or left of the page
    clip = {"x": x, "y": y, "width": box["x"] + box["width"] + pad - x, "height": box["y"] + box["height"] + pad - y}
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


# ---------- Kerstsfeer (the Christmas event, store/events/kerst-2026/) ----------
# Kerstsfeer (release flag 'kerst', js/kerst.js) shows only in its window (13 Dec - 6 Jan, the device's own
# calendar), so the capture sets the page's clock to a day in it (Playwright's clock: the app is not changed).
KERST_DAY = "2026-12-20 10:00 Europe/Amsterdam"
WINTER_TINT = "#e4eefa"  # the action group's tint (web/css/style.css), a cold blue for the home-screen image
# Mijn tuintje with free things only (garden.js FREE_ITEMS: plant() refuses a locked one, and there is no
# owned stand-in in this capture), the ones that belong in a winter garden: (id, x %, y %) on the lawn
GARDEN = [("appelboom", 17, 60), ("struik", 82, 50), ("struik", 64, 56), ("madelief", 36, 76), ("konijn", 50, 86),
          ("egel", 25, 91), ("merel", 87, 74), ("vijver", 73, 92)]
# the garden at two shapes: wide for the 16:9 image, about 4:3 for the square (CSS px; the drawing follows)
GARDEN_SIZES = {"wide": (1100, 600), "square": (800, 620)}
# Everything is captured without its page around it: the backgrounds off, except a flake's own round fill.
KERST_CLEAR = """
*:not(.kf-dot):not(.tile-group):not(.tile):not(.tj-art) { background: transparent !important; }
.tile { box-shadow: none !important; }
#kerst-snow .kf, #kerst-snow .kf-in, .tj-plant, .tj-plant * { animation: none !important; }
#kerst-snow .kf { top: 200px !important; }
#kerst-snow { z-index: 60 !important; }
"""


def capture_kerst(web, raw):
    """Serve `web` on 127.0.0.1 on a day in Kerstsfeer's window and take its drawings into `raw`: the winter
    garden (Mijn tuintje's snowy hills, fence and lawn) at two shapes, the garland, a few flakes and the
    snow-capped section of tiles on the home screen (its words hidden)."""
    port = free_port()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(web)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    foreign = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None)
            try:
                info = kerst_shots(browser, base, raw, foreign)
            finally:
                browser.close()
    finally:
        srv.shutdown()
        srv.server_close()
    if foreign:
        sys.exit(f"the page asked for something outside 127.0.0.1: {foreign[:3]}")
    return info


def kerst_shots(browser, base, raw, foreign):
    import datetime
    from zoneinfo import ZoneInfo

    day, _, tz = KERST_DAY.rpartition(" ")
    when = datetime.datetime.strptime(day, "%Y-%m-%d %H:%M").replace(tzinfo=ZoneInfo(tz))
    # a 10" tablet on its side at 3x; motion allowed, so the falling flakes are on the page (they are held still
    # for the capture by KERST_CLEAR); light theme; a fresh save (no parent switched Kerstsfeer off)
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=3, locale="nl-NL",
                              timezone_id=tz, has_touch=True, color_scheme="light", reduced_motion="no-preference",
                              bypass_csp=True)
    ctx.clock.install(time=when)
    ctx.add_init_script(SEEDED_RANDOM)  # the same blackbird (male or female, tuintje.js lookOf) every run
    own = lambda u: u == base or u.startswith(base + "/") or u.startswith("data:")
    ctx.route(lambda u: not own(u), lambda r: (foreign.append(r.request.url), r.abort()))
    page = ctx.new_page()
    page.goto(f"{base}/index.html?test=1")
    page.wait_for_selector("html[data-ready='1']")
    page.wait_for_function("document.documentElement.classList.contains('kerst') && !!document.querySelector('#kerst-snow .kf')")
    page.wait_for_timeout(600)
    page.add_style_tag(content=KERST_CLEAR)
    page.wait_for_timeout(200)

    # the garland: one drawing across the screen, lower toward the sides with a tail down each (kerst-layer.js
    # garlandSvg). It leaves a gap under the settings button; with the header's buttons out of the layout for a
    # moment and the page told it was resized, the app draws it again without that gap
    before = page.evaluate("document.querySelector('.kerst-garland').innerHTML")
    page.evaluate("""() => {
      const s = document.createElement('style'); s.id = 'event-no-top'; s.textContent = '.home-top button { display: none !important; }';
      document.head.append(s); window.dispatchEvent(new Event('resize'));
    }""")
    page.wait_for_timeout(400)
    drape = page.evaluate("!!document.querySelector('.kerst-garland .kg-drape')")  # #399's one drawing; before it, even swags
    if drape and page.evaluate("document.querySelector('.kerst-garland').innerHTML") == before:
        sys.exit("the garland was not drawn again without the settings button's gap")
    shot(page, ".kerst-garland", 2, raw / "garland.png")
    page.evaluate("document.querySelector('#event-no-top')?.remove(); window.dispatchEvent(new Event('resize'))")
    page.wait_for_timeout(300)

    # the Christmas tree of the home screen's background (from #399), beside the tiles on this wide screen, as
    # faint as the app draws it; an older commit has none, and image B is made without it
    tree = page.evaluate("document.querySelector('#kerst-tree')?.dataset.place ?? null")
    if tree is not None and tree != "side":
        sys.exit(f"the Christmas tree is not beside the tiles ({tree})")
    if tree:
        shot(page, "#kerst-tree", 2, raw / "tree.png")

    # flakes: every fourth is a crystal (kerst.js flakes), the others round
    n = page.locator("#kerst-snow .kf").count()
    crystals = [k for k in range(n) if k % 4 == 3][:4]
    dots = [k for k in range(n) if k % 4 != 3][:6]
    if not crystals or not dots:
        sys.exit(f"only {n} flakes on the page")
    for k in crystals + dots:
        shot(page, f"#kerst-snow .kf:nth-child({k + 1})", 3, raw / f"flake-{'c' if k % 4 == 3 else 'd'}{k:02d}.png")

    # a section of tiles with its snow ridge: the tiles' drawings, no word. Creatief, because none of its tile
    # drawings has a letter or a digit in it (Leren's have: the clock's numbers, a b c); the section's head (its
    # name and its mark, the logo's b) taken out of the layout, the tiles' names hidden
    group = "#tile-groups .tile-group[data-group='creative']"
    if page.locator(f"{group} text").count():
        sys.exit(f"a drawing in {group} has text in it")
    page.locator(group).scroll_into_view_if_needed()
    page.wait_for_timeout(200)
    page.evaluate("""(sel) => {
      const s = document.createElement('style'); s.id = 'event-words-off';
      s.textContent = `${sel} .group-head { display: none !important; } ${sel} .tile > :not(.tile-art), ${sel} .tile > :not(.tile-art) * { visibility: hidden !important; }`;
      document.head.append(s);
    }""", group)
    # with shot()'s own rule on as well, no letter of the section may still show
    shown = page.evaluate("""(sel) => {
      const s = document.createElement('style'); s.id = 'event-try';
      s.textContent = `${sel}, ${sel} * { visibility: visible !important; }`;
      document.head.append(s);
      const out = [];
      const walk = document.createTreeWalker(document.querySelector(sel), NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement;
        const cs = getComputedStyle(el);
        if (n.textContent.trim() && cs.visibility === 'visible' && cs.display !== 'none' && el.getClientRects().length) out.push(n.textContent.trim());
      }
      s.remove();
      return out;
    }""", group)
    if shown:
        sys.exit(f"words would show in {group}: {shown[:5]}")
    # (this rule is more specific than shot()'s "everything inside the element visible", so the words stay
    # hidden; it names their children too, which would otherwise be visible again by that rule)
    shot(page, group, 14, raw / "tiles.png")
    # the same section on a narrower screen (a 7" tablet upright), for the square image: still five tiles a row,
    # but the section is less wide than on the tablet on its side
    page.set_viewport_size({"width": 600, "height": 960})
    page.wait_for_timeout(500)
    page.locator(group).scroll_into_view_if_needed()
    page.wait_for_timeout(200)
    shot(page, group, 14, raw / "tiles-narrow.png")
    page.evaluate("document.querySelector('#event-words-off')?.remove()")
    page.set_viewport_size({"width": 1280, "height": 800})
    page.wait_for_timeout(300)

    # Mijn tuintje, the winter garden, through the game itself
    page.evaluate("window.__bubbels.tuintje.open()")
    page.wait_for_timeout(500)
    page.locator("#overlay button, .overlay button").first.click()  # its first-time card ("Naar de tuin!")
    page.wait_for_timeout(300)
    sizes = {}
    for name, (w, h) in GARDEN_SIZES.items():
        page.evaluate("document.querySelector('#event-garden')?.remove()")
        page.evaluate("""([w, h]) => {
          const s = document.createElement('style'); s.id = 'event-garden';
          s.textContent = `#tj-garden { position: fixed !important; left: 20px !important; top: 20px !important; width: ${w}px !important;
            height: ${h}px !important; max-width: none !important; max-height: none !important; aspect-ratio: auto !important; z-index: 50; }
            #tj-garden #tj-night, #tj-garden #tj-night * { visibility: hidden !important; }`;
          document.head.append(s);
        }""", [w, h])
        page.wait_for_timeout(300)
        for i in reversed(range(len(page.evaluate("window.__bubbels.tuintje.state().garden")))):
            page.evaluate(f"window.__bubbels.tuintje.remove({i})")
        for id_, x, y in GARDEN:
            if not page.evaluate(f"window.__bubbels.tuintje.plant('{id_}', {x}, {y})"):
                sys.exit(f"Mijn tuintje refused {id_} (locked, or the garden is full)")
        page.evaluate("window.__bubbels.tuintje.select(-1)")
        page.wait_for_timeout(500)
        st = page.evaluate("window.__bubbels.tuintje.state()")
        birds = [g["id"] for g in st["garden"] if g["id"].startswith("merel")]
        sizes.setdefault("bird", birds)
        if birds != sizes["bird"]:  # the same blackbird in both shapes: plant again until it is
            for _ in range(20):
                i = next(k for k, g in enumerate(st["garden"]) if g["id"].startswith("merel"))
                page.evaluate(f"window.__bubbels.tuintje.remove({i})")
                page.evaluate("([x, y]) => window.__bubbels.tuintje.plant('merel', x, y)", [g for g in GARDEN if g[0] == "merel"][0][1:])
                st = page.evaluate("window.__bubbels.tuintje.state()")
                if [g["id"] for g in st["garden"] if g["id"].startswith("merel")] == sizes["bird"]:
                    break
            else:
                sys.exit("the blackbird differs between the two gardens")
        if st["night"]:
            sys.exit("the garden is at night")
        # the scene on the page is the game's own drawing with snow (art.js sceneSvg(night, snow)), not without
        snow = page.evaluate("""async () => {
          const { sceneSvg } = await import('./games/tuintje/art.js');
          const as = (svg) => { const d = document.createElement('div'); d.innerHTML = svg; return d.innerHTML; };
          const now = document.querySelector('#tj-scene').innerHTML;
          return { kerst: document.documentElement.classList.contains('kerst'), snowy: now === as(sceneSvg(false, true)), plain: now === as(sceneSvg(false, false)) };
        }""")
        if not (snow["kerst"] and snow["snowy"] and not snow["plain"]):
            sys.exit(f"the garden is not drawn with Kerstsfeer's snow: {snow}")
        shot(page, "#tj-garden", 0, raw / f"garden-{name}.png")
        sizes[name] = f"{w}x{h}"
    sizes["bird"] = sizes["bird"][0] if sizes["bird"] else None
    ctx.close()
    return {"garden": sizes, "flakes": len(crystals) + len(dots)}


def kerst_layouts(raw):
    """The Christmas candidates, as layouts() (image px; each drawing's padding counted by the test)."""
    from PIL import Image

    def place(name, cx, cy, w):
        iw, ih = Image.open(raw / name).size
        h = w * ih / iw
        return (raw / name, round(cx - w / 2), round(cy - h / 2), round(w))

    def top_left(name, x, y, w):
        return (raw / name, round(x), round(y), round(w))

    def height(name, w):
        iw, ih = Image.open(raw / name).size
        return w * ih / iw

    # 4 crystals and 6 round flakes; fewer when the page made fewer (kerst.js flakeCount on a small host): reused
    c_ = sorted(p.name for p in raw.glob("flake-c*.png"))
    d_ = sorted(p.name for p in raw.glob("flake-d*.png"))
    crystals = [c_[k % len(c_)] for k in range(4)]
    dots = [d_[k % len(d_)] for k in range(6)]
    out = {}

    # A: the winter garden with the garland over its top edge, flakes on the blue beside it (never on the garden:
    # the app lets no snow fall over a play screen)
    gw = 1120
    gh = height("garden-wide.png", gw)
    gx, gy = 960 - gw / 2, 1080 * 0.475 - gh / 2 + 22
    flakes_a = [(crystals[0], 275, 300, 60), (dots[0], 325, 430, 28), (crystals[1], 255, 570, 54), (dots[1], 330, 700, 24),
                (dots[2], 265, 790, 30), (crystals[2], 1650, 340, 58), (dots[3], 1595, 480, 26), (crystals[3], 1665, 630, 52),
                (dots[4], 1605, 770, 28), (dots[5], 1645, 215, 24)]
    out["primary-a-wintertuin-1920x1080"] = ((1920, 1080), BRAND_TINT, [
        top_left("garden-wide.png", gx, gy, gw),
        top_left("garland.png", 960 - gw * 0.53, gy - 14, gw * 1.06),  # its tails just outside the garden's sides
    ] + [place(f, x, y, w) for f, x, y, w in flakes_a])

    # B: the home screen on a wide screen: a section of tiles with its snow ridge, the garland draped above it
    # (its tails down the sides), the Christmas tree beside it, flakes around
    tw = 1040
    th = height("tiles.png", tw)
    tcx, ty = 1010, 1080 * 0.475 - th / 2 + 60
    gw = 1300
    trw = 190
    trh = height("tree.png", trw) if (raw / "tree.png").exists() else 0
    flakes_b = [(crystals[0], 250, 230, 54), (dots[0], 330, 330, 24), (crystals[1], 1690, 470, 50), (dots[1], 1700, 600, 24),
                (crystals[2], 1690, 760, 46), (dots[2], 300, 420, 22), (dots[3], 1640, 820, 20)]
    out["primary-b-startscherm-1920x1080"] = ((1920, 1080), WINTER_TINT, [
        *([place("tree.png", 300, ty + th - trh / 2, trw)] if trh else []),
        place("tiles.png", tcx, ty + th / 2, tw),
        top_left("garland.png", tcx - gw / 2, ty - 48, gw),
    ] + [place(f, x, y, w) for f, x, y, w in flakes_b])

    # square B: the same section from the narrower screen, the garland above it
    qw = 760
    qh = height("tiles-narrow.png", qw)
    qy = 1080 * 0.475 - qh / 2 + 34
    out["square-b-startscherm-1080x1080"] = ((1080, 1080), WINTER_TINT, [
        top_left("garland.png", 540 - 420, qy - 52, 840),
        place("tiles-narrow.png", 540, qy + qh / 2, qw),
        place(crystals[0], 150, 260, 40), place(dots[0], 935, 250, 20), place(crystals[1], 940, 760, 38), place(dots[1], 140, 790, 20),
    ])
    # square A: the garden about 4:3, the garland over its top edge, a few flakes in the margin
    sw = 760
    sh = height("garden-square.png", sw)
    sx, sy = 540 - sw / 2, 1080 * 0.475 - sh / 2 + 20
    out["square-a-wintertuin-1080x1080"] = ((1080, 1080), BRAND_TINT, [
        top_left("garden-square.png", sx, sy, sw),
        top_left("garland.png", 540 - sw * 0.53, sy - 12, sw * 1.06),
        place(crystals[0], 134, 300, 34), place(dots[0], 946, 360, 18), place(crystals[1], 944, 700, 32), place(dots[1], 134, 760, 18),
    ])
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--ref", default="origin/production")
    ap.add_argument("--event", "--version", dest="event", default="1.19.0",
                    help="the folder under store/events/: 1.19.0 (Kamertje and the Boekenplank) or kerst-2026 (Kerstsfeer)")
    args = ap.parse_args()
    if args.event not in ("1.19.0", "kerst-2026"):
        sys.exit(f"unknown event {args.event}: 1.19.0 or kerst-2026")
    kerst = args.event == "kerst-2026"
    out_dir = ROOT / "store" / "events" / args.event
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="event-shots-") as tmp:
        web, sha = export_web(args.ref, tmp)
        raw = Path(tmp) / "raw"
        raw.mkdir()
        info = (capture_kerst if kerst else capture)(web, raw)
        compose_all(raw, out_dir, kerst_layouts if kerst else layouts)
    if kerst:
        print(f"shot from {sha[:7]}: Kerstsfeer on ({KERST_DAY}), garden {info['garden']}, {info['flakes']} flakes")
    else:
        print(f"shot from {sha[:7]}: board seed {info['seed']}, {info['lines']} lines, score {info['scores']}, books {info['books']}")


def compose_all(raw, out_dir, layouts_of=layouts):
    from PIL import Image

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME if Path(CHROME).exists() else None)
        page = browser.new_page(device_scale_factor=1)
        for name, (size, bg, items) in layouts_of(raw).items():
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
