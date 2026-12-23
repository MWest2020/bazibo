"""Store screenshots and the Play feature graphic, rendered from the real game in headless
Chromium. Writes store/screenshots/<lang>/<device>/*.png (Dutch and English; German with --lang de),
store/feature-graphic{,-en,-de}-1024x500.png and store/review-iap-en.png (not a store shot: the App
Store review's picture of the in-app purchase, the offer card in Bubble Shooter on an iPhone 6.9"
with the App Store's price, "For parents: buy" and "Restore purchase"; store/forms.md).

Every screenshot sits in the brand's screenshot frame (design/brand/store/screenshot-frame-<lang>.svg:
the mark and the caption on top, the real screen in the middle, the trust row at the bottom, on
paper). The frame is made for Play's 1080x1920; for the App Store sizes the top and the trust row
are scaled as one (never stretched) and the screen area takes the rest. The game is shot on a real
device's screen shape (360x640, 430x932, 768x1024) at the pixel ratio that makes it as large as
fits in that area, so nothing is squeezed or stretched.

Run: uv run --with playwright --with pillow python tools/store_shots.py [--feature | --share | --review | --shots] [--from DIR] [--lang nl|en|de|fr|es] [--sets play|appstore]
(--feature: only the two feature graphics, from design/brand/store/ through tools/feature.html,
and then the share image; --share: only web/img/share.png, from the Dutch feature graphic as it is;
--review: only store/review-iap-en.png; --shots: only the store screenshots.
--from DIR: shoot the web/ of another checkout, e.g. a worktree at origin/production, so the
screenshots show what the store build has and no part that is on 'test' on main; the frames,
captions and output stay in this checkout.
--lang: only that language (default Dutch and English). German, French and Spanish (de, fr, es): the Play and App
Store sets and the feature graphic, in design/brand/store/screenshot-frame-<lang>.svg, made by
tools/store_captions.py --frames; no review picture and no share image, which are English and Dutch.
--sets play|appstore: only the device sets whose folder starts so.)

The eight scenes: the home screen, Planeten, Gevoelens, Kaartpuzzel (the Dutch provinces),
Kleurenkermis, Tekenen, Woordzoeker and Aankleden, each in its free part, as a child plays it. In German, French
and Spanish the word games are hidden (web/js/games.js hiddenForLang), so scene 7 is Mijn tuintje, and Kaartpuzzel
shows Europe with the app's names in that language (such a device has no country pack of its own).

The share image (web/img/share.png, the Open Graph picture of bazibo.nl) is the Dutch feature
graphic centred on 1200x630 on its own paper colour, so a link preview never drifts from the store.

The screenshots are flattened to RGB (the App Store refuses images with an alpha channel).
"""
import functools
import http.server
import json
import math
import os
import re
import base64
import socket
import sys
import tempfile
import threading
import xml.etree.ElementTree as ET
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "store"
CHROME = os.environ.get(
    "CHROME",
    "/home/agent/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
)

# the store's pixel size and the CSS viewport of the device that is shown in the frame (a real
# phone or tablet shape: the screen is scaled to fit the frame's screen area, never stretched)
DEVICES = {
    "play-phone-1080x1920": ((1080, 1920), {"width": 360, "height": 640}),
    # Play's tablet sets (9:16 like the phone; a 10" one at least 1080 px on each side): a 7" and a
    # 10" Android tablet in portrait
    "play-tablet-7-1080x1920": ((1080, 1920), {"width": 600, "height": 960}),
    "play-tablet-10-1440x2560": ((1440, 2560), {"width": 800, "height": 1280}),
    "appstore-iphone-6.9-1290x2796": ((1290, 2796), {"width": 430, "height": 932}),
    # an iPad's 3:4 at 768x1024 CSS (the 13" one's own 1032x1376 makes every word tiny in the store)
    "appstore-ipad-13-2064x2752": ((2064, 2752), {"width": 768, "height": 1024}),
}
# the languages on Google Play only (no App Store localization yet): only the Play sets
PLAY_ONLY = set()  # German had only Play until the App Store's five languages (Mark's mail of 17 Dec 2026)
LOCALE = {"nl": "nl-NL", "en": "en-GB", "de": "de-DE", "fr": "fr-FR", "es": "es-ES"}
# the languages whose word games still wait for their words in production's store build: scene 7 is Mijn tuintje
NO_WORD_SCENE = {"de", "fr", "es"}
SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)
# a few stars on the first levels so the level screen looks played
PROGRESS = {"stars": {"1": 3, "2": 3, "3": 2, "4": 3, "5": 2, "6": 1}, "muted": True}


# Screenshots only: a seeded Math.random, so every run shows the same puzzles and stories. The game
# itself is not changed.
SEEDED_RANDOM = """
(() => {
  let s = 1;
  const next = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = next;
  window.__seed = (n) => { s = n; };
})();
"""


# The full version, as after the €1 purchase or a parent's code, so no shot shows a padlock (a locked
# stamp in Tekenen, locked clothes in Aankleden): a code signed with a key of the screenshot run's
# own (the smoke test's way, tests/smoke.py UNLOCK_KEYGEN_JS), which the page takes only with ?test,
# redeemed through the mail's #unlock= link. The activation call is answered here; nothing leaves
# the host. No 'test' flag is turned on by it (that is the acceptance build only, test-unlock.js).
UNLOCK_KEYGEN_JS = """async () => {
  const s = crypto.subtle, ED = { name: 'Ed25519' };
  const enc = (b) => btoa(String.fromCharCode(...b)).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  const k = await s.generateKey(ED, true, ['sign', 'verify']);
  const ctx = new TextEncoder().encode('bazibo-unlock-v1');
  const p = new Uint8Array(16); p[0] = 1; p[1] = 1; p[5] = 7; p.fill(1, 6);
  const d = new Uint8Array(ctx.length + 16); d.set(ctx); d.set(p, ctx.length);
  return { pub: enc(new Uint8Array(await s.exportKey('raw', k.publicKey))),
    code: 'BZB1.' + enc(p) + '.' + enc(new Uint8Array(await s.sign(ED, k.privateKey, d))) };
}"""
ACTIVATE_URL = "https://api.westerweel.work/bazibo/activate"


def unlock_code(browser, base):
    """A test key and a code signed with it (WebCrypto wants a secure context: our own server)."""
    ctx = browser.new_context()
    page = ctx.new_page()
    page.goto(base + "/robots.txt")
    codes = page.evaluate(UNLOCK_KEYGEN_JS)
    ctx.close()
    return codes


def full_version(ctx, page, base, codes, name):
    """Open the full version in `ctx` with the run's own code; it is kept for every later start."""
    def activation(route):
        cors = {"access-control-allow-origin": base.rsplit("/web", 1)[0], "access-control-allow-methods": "POST",
                "access-control-allow-headers": "content-type"}
        if route.request.method == "OPTIONS":
            route.fulfill(status=204, headers=cors)
        else:
            route.fulfill(status=200, headers={**cors, "content-type": "application/json"}, body='{"status": "ok"}')

    ctx.route(ACTIVATE_URL, activation)
    page.goto(f"{base}/index.html?test=1#unlock={codes['code']}")
    page.wait_for_selector("html[data-ready='1']")
    page.wait_for_function("window.__bubbels && window.__bubbels.full()", timeout=10000)
    page.wait_for_timeout(300)
    if page.is_visible("#overlay"):  # "Alles is open"
        page.click("#ov-buttons button")
        page.wait_for_timeout(200)
    if not page.evaluate("window.__bubbels.full()"):
        sys.exit(f"[{name}] the full version did not open")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def flatten(path):
    from PIL import Image

    img = Image.open(path)
    if img.mode != "RGB":
        img.convert("RGB").save(path, optimize=True)


def load_frame(lang):
    """The brand's screenshot frame for `lang`, in parts: its size, the paper colour, the defs,
    the mark, the caption (and where it sits), the trust row and the screen area (x, y, w, h, rx)."""
    root = ET.parse(ROOT / "design" / "brand" / "store" / f"screenshot-frame-{lang}.svg").getroot()
    q = lambda tag: f"{{{SVG_NS}}}{tag}"
    kids = list(root)
    rects = [k for k in kids if k.tag == q("rect")]
    groups = [k for k in kids if k.tag == q("g")]
    paper = rects[0].get("fill")
    area = next(r for r in rects if r.get("x"))
    text = lambda el: ET.tostring(el, encoding="unicode")
    # the caption: translate(x baseline) scale(s), centred on the frame
    cx, cy, cs = map(float, re.match(r"translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)", groups[0].get("transform")).groups())
    return {
        "size": (float(root.get("width")), float(root.get("height"))),
        "paper": paper,
        "defs": "".join(text(k) for k in kids if k.tag == q("defs")),
        "mark": "".join(text(k) for k in kids if k.tag == q("use")),
        "caption": text(groups[0]),
        "caption_at": (cx, cy, cs, groups[0].get("fill")),
        "trust": text(groups[1]),
        "area": tuple(float(area.get(a)) for a in ("x", "y", "width", "height", "rx")),
        "edge": area.get("stroke"),
    }


def captions(frame, lang):
    """The caption of every scene in `lang` (design/brand/store/captions.json, made by
    tools/store_captions.py), as SVG on the frame: one size for the whole set, at most the frame's
    own and no wider than its line; shot 1 keeps the frame's own caption."""
    sets = json.loads((ROOT / "design" / "brand" / "store" / "captions.json").read_text())[lang]
    fw = frame["size"][0]
    _, cy, cs, fill = frame["caption_at"]
    widest = 858  # the Dutch frame's line (111 to each side of 1080)
    s = min([cs] + [widest / c["advance"] for c in sets.values()])
    out = {}
    for scene, c in sets.items():
        x = (fw - c["advance"] * s) / 2
        out[scene] = f'<g transform="translate({x:.1f} {cy}) scale({s:.5f})" fill="{fill}"><path d="{c["d"]}"/></g>'
    return out


def frame_layout(frame, size, viewport):
    """Where the screen goes in a frame of `size` pixels: the frame's top and trust row scaled by
    one factor (the narrower of width and height), the screen area in between, and the device's
    screen as large as fits in that area, centred. Returns the frame's scale, the device pixel
    ratio and the screen's box in store pixels."""
    fw, fh = frame["size"]
    ax, ay, aw, ah, _ = frame["area"]
    w, h = size
    k = min(w / fw, h / fh)
    side, top, bottom = ax * k, ay * k, (fh - ay - ah) * k
    aw, ah = w - 2 * side, h - top - bottom
    dpr = min(aw / viewport["width"], ah / viewport["height"])
    sw, sh = round(viewport["width"] * dpr), round(viewport["height"] * dpr)
    box = ((w - sw) / 2, top + (ah - sh) / 2, sw, sh)
    return k, dpr, box


def frame_shot(page, frame, size, k, box, raw, out, caption=None):
    """Put the raw screenshot `raw` into the frame, with `caption` (SVG on the frame) in place of
    the frame's own, and write the store image `out`."""
    fw, fh = frame["size"]
    w, h = size
    x, y, sw, sh = box
    rx = frame["area"][4] * k
    data = base64.b64encode(Path(raw).read_bytes()).decode()
    ox = (w - fw * k) / 2
    svg = f"""<svg xmlns="{SVG_NS}" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{frame['defs']}
  <rect width="{w}" height="{h}" fill="{frame['paper']}"/>
  <g transform="translate({ox} 0) scale({k})">{frame['mark']}{caption or frame['caption']}</g>
  <g transform="translate({ox} {h - fh * k}) scale({k})">{frame['trust']}</g>
  <clipPath id="screen"><rect x="{x}" y="{y}" width="{sw}" height="{sh}" rx="{rx}"/></clipPath>
  <image href="data:image/png;base64,{data}" x="{x}" y="{y}" width="{sw}" height="{sh}" clip-path="url(#screen)" preserveAspectRatio="none"/>
  <rect x="{x}" y="{y}" width="{sw}" height="{sh}" rx="{rx}" fill="none" stroke="{frame['edge']}" stroke-opacity="0.35" stroke-width="{3 * k}"/>
</svg>"""
    page.set_viewport_size({"width": int(w), "height": int(h)})
    page.set_content(f"<!doctype html><html><body style='margin:0'>{svg}</body></html>")
    page.wait_for_timeout(100)
    page.screenshot(path=str(out))
    flatten(out)


SHARE = ROOT / "web" / "img" / "share.png"
REVIEW_IAP = OUT / "review-iap-en.png"


def make_share(src=OUT / "feature-graphic-1024x500.png", dst=SHARE):
    """The link-preview image: the feature graphic centred on 1200x630 (1.91:1, what Open Graph
    previews crop to), padded with the graphic's own background colour."""
    from PIL import Image

    img = Image.open(src).convert("RGB")
    out = Image.new("RGB", (1200, 630), img.getpixel((2, 2)))
    out.paste(img, ((1200 - img.width) // 2, (630 - img.height) // 2))
    out.save(dst, optimize=True)
    print("wrote", dst.relative_to(ROOT), "(run npm run stamp)")


# The iOS app with its App Store purchase on (billing-native.js), for the review screenshot: a store
# stand-in that owns nothing and gives the App Store's price for the Netherlands.
IOS_STORE = """
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} };
window.CdvPurchase = { LogLevel: {WARNING: 1}, Platform: {GOOGLE_PLAY: 'gp', APPLE_APPSTORE: 'as'},
  ProductType: {NON_CONSUMABLE: 'nc'}, ErrorCode: {PAYMENT_CANCELLED: 1},
  store: { verbosity: 0, register() {}, when() { const o = { approved: () => o, finished: () => o, receiptUpdated: () => o }; return o; },
    initialize: async () => [], owned: () => false, get: () => ({ pricing: { price: '€0.99' }, getOffer: () => ({}) }),
    order: async () => ({ code: 1 }), restorePurchases: async () => null } };
"""


def make_review(browser, base, dst=REVIEW_IAP, strict=True):
    """The App Store review's picture of the purchase (1290x2796, an iPhone 6.9" at 3x): Bubble
    Shooter's level 11, in the "Full version" fold, opens the offer card."""
    ctx = browser.new_context(bypass_csp=True, viewport={"width": 430, "height": 932}, device_scale_factor=3,
                              is_mobile=True, has_touch=True, locale="en-US")
    ctx.add_init_script(IOS_STORE)
    ctx.add_init_script(f"localStorage.setItem('bubbels.v1', {json.dumps(json.dumps(PROGRESS))})")
    ctx.add_init_script(f"localStorage.setItem('bubbels.settings.v1', {json.dumps(json.dumps({'muted': True, 'lang': 'en'}))})")
    page = ctx.new_page()
    page.goto(base + "/index.html?test=1")
    page.wait_for_selector("html[data-ready='1']")
    if "free-only" in (page.get_attribute("html", "class") or ""):
        ctx.close()
        if strict:
            sys.exit("review: the iOS app is in free-only mode (IOS_STORE_PURCHASE is off)")
        print("skipped", dst.relative_to(ROOT), "(IOS_STORE_PURCHASE is off: nothing to review)")
        return
    page.click("#tile-bubbels")
    page.wait_for_timeout(400)
    page.click(".screen.active details.full-fold > summary")
    page.wait_for_timeout(200)
    page.locator("#screen-levels .full-fold .level-cell").first.click()
    page.wait_for_selector("#overlay:not([hidden]) #ov-buttons button")
    page.wait_for_timeout(400)
    labels = page.locator("#ov-buttons button").all_inner_texts()
    if labels[:2] != ["For parents: buy", "Restore purchase"]:
        sys.exit(f"review: the offer card shows {labels}")
    page.screenshot(path=str(dst))
    flatten(dst)
    ctx.close()
    print("wrote", dst.relative_to(ROOT))


# Kaartpuzzel's round per language (German: Europe, whose names are German in the app)
KAART_ROUND = {"de": "europe-t1-1", "fr": "europe-t1-1", "es": "europe-t1-1"}
# Mein Garten, the German scene 7: a garden a child made (the free things and a few more)
GARDEN = ["appelboom", "vijver", "zonnebloem", "tulp", "roos", "madelief", "lavendel", "struik", "eend", "merel", "konijn", "egel", "vlinder", "bankje"]


def word_search_scene(page, home, how_to, name):
    """Woordzoeker (4-5): two of the three words found, the third still to find."""
    home()
    page.click("#tile-woordzoeker")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.woordzoeker.start('t1-3')")
    how_to()
    page.wait_for_timeout(300)
    for w in page.evaluate("window.__bubbels.woordzoeker.state()")["words"][:2]:
        (r0, c0), (r1, c1) = w["cells"][0], w["cells"][-1]
        x0, y0 = page.evaluate(f"window.__bubbels.woordzoeker.cellAt({r0}, {c0})")
        x1, y1 = page.evaluate(f"window.__bubbels.woordzoeker.cellAt({r1}, {c1})")
        page.mouse.move(x0, y0)
        page.mouse.down()
        for step in range(1, 7):
            page.mouse.move(x0 + (x1 - x0) * step / 6, y0 + (y1 - y0) * step / 6)
        page.mouse.up()
        page.wait_for_timeout(500)
    st = page.evaluate("window.__bubbels.woordzoeker.state()")
    if st["found"] != [0, 1] or st["done"]:
        sys.exit(f"[{name}] Woordzoeker: found {st['found']} of {len(st['words'])}")


def garden_scene(page, home, how_to, name):
    """Mein Garten: the apple tree, the pond, flowers, a duck, a blackbird, a rabbit, a hedgehog, a
    butterfly and a bench, each on the free spot the game picks (seeded, so every run the same)."""
    home()
    page.click("#tile-tuintje")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.tuintje.open()")
    how_to()
    page.wait_for_timeout(300)
    for item in GARDEN:
        if not page.evaluate(f"window.__bubbels.tuintje.plant('{item}')"):
            sys.exit(f"[{name}] Mein Garten: {item} could not be planted")
        page.wait_for_timeout(120)
    page.evaluate("window.__bubbels.tuintje.select(-1)")
    page.wait_for_timeout(900)
    if page.is_visible("#overlay"):
        sys.exit(f"[{name}] Mein Garten: a card is open")


def shoot(browser, base, name, size, viewport, lang, codes):
    """The eight scenes of `name` in `lang`, in the full version: shot raw on the device's screen,
    then framed."""
    final = OUT / "screenshots" / lang / name
    final.mkdir(parents=True, exist_ok=True)
    frame = load_frame(lang)
    scale, dpr, screen = frame_layout(frame, size, viewport)  # (k and box are the board's, below)
    tmp_dir = tempfile.TemporaryDirectory()
    out = Path(tmp_dir.name)
    ctx = browser.new_context(
        bypass_csp=True, viewport=viewport, device_scale_factor=dpr, is_mobile=True, has_touch=True,
        locale=LOCALE[lang],
    )
    ctx.add_init_script(f"localStorage.setItem('bubbels.v1', {json.dumps(json.dumps(PROGRESS))})")
    settings = {"muted": True, "lang": lang}
    ctx.add_init_script(f"localStorage.setItem('bubbels.settings.v1', {json.dumps(json.dumps(settings))})")
    ctx.add_init_script(SEEDED_RANDOM)
    # no Kerstsfeer in the store's pictures (a seasonal layer, KERST_WINDOW in js/kerst.js; the listing outlives it): a date
    # outside the window through main.js's ?test hook, which only the test hooks read (never a link or a setting)
    ctx.add_init_script("window.__baziboKerstDate = '2026-11-15T10:00:00';")
    ctx.add_init_script(f"window.__baziboUnlockTestKey = {json.dumps(codes['pub'])};")
    page = ctx.new_page()
    full_version(ctx, page, base, codes, name)

    def home():
        """A fresh start on the home screen (every scene starts from there)."""
        page.goto(base + "/index.html?test=1")
        page.wait_for_selector("html[data-ready='1']")
        # as in the app: the store links are for parents on bazibo.nl only (web/js/store-links.js), and
        # a store screenshot must never show a link to a store (the iPad's home screen reaches them)
        page.add_style_tag(content="[data-store-links] { display: none !important; }")

    def how_to():
        """Close the how-to card a game shows on its first round."""
        page.wait_for_timeout(300)
        if page.is_visible("#overlay"):
            page.click("#ov-buttons button")
            page.wait_for_timeout(200)

    shots = []

    def snap(file):
        shots.append(out / file)
        page.screenshot(path=str(shots[-1]))

    # 1. the home screen, scrolled the least that cuts no tile, heading or logo at either edge
    home()
    page.wait_for_timeout(900)
    top = page.evaluate("""(() => {
      const sc = document.querySelector('#screen-home'), view = sc.getBoundingClientRect();
      const atoms = [...sc.querySelectorAll('#btn-settings, .brand, .tagline, .tile, .group-head, .promise, .lore')]
        .filter((el) => el.getBoundingClientRect().height > 0).map((el) => {
          const r = el.getBoundingClientRect(), pad = el.id === 'btn-settings' ? 14 : 0;  // the button's shadow
          return [r.top - view.top + sc.scrollTop - pad, r.bottom - view.top + sc.scrollTop + pad];
        });
      const cut = (y) => atoms.some(([a, b]) => a < y && b > y);
      for (let s = 0; s <= sc.scrollHeight - sc.clientHeight; s++) {
        if (!cut(s) && !cut(s + sc.clientHeight)) { sc.scrollTop = s; return s; }
      }
      return -1;
    })()""")
    if top < 0:
        print(f"[{name}] the home screen cuts something at every scroll; 1-start.png shows the top")
    page.wait_for_timeout(200)
    snap("1-start.png")

    # 2. Planeten (3-5): the solar system, Jupiter put on its own orbit, Mars and Neptune still to go
    home()
    page.click("#tile-planeten")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.planeten.start('t1-3')")
    how_to()
    page.wait_for_timeout(300)
    page.touchscreen.tap(*page.evaluate("window.__bubbels.planeten.trayAt('jupiter')"))
    page.wait_for_timeout(200)
    page.touchscreen.tap(*page.evaluate("window.__bubbels.planeten.spotAt('jupiter')"))
    page.wait_for_timeout(900)
    if page.evaluate("window.__bubbels.planeten.state().orbit.placed") != ["jupiter"]:
        sys.exit(f"[{name}] Planeten: Jupiter is not in its place")
    snap("2-planeten.png")

    # 3. Gevoelens (3-5): "how does Bol (Ball) feel?", a story and three faces to choose from
    home()
    page.click("#tile-gevoelens")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.gevoelens.start('t1-2')")
    how_to()
    page.wait_for_timeout(400)
    if page.evaluate("window.__bubbels.gevoelens.state().q.kind") != "face":
        sys.exit(f"[{name}] Gevoelens: round t1-2 does not start with a face to choose")
    snap("3-gevoelens.png")

    # 4. Kaartpuzzel (3-5): the Netherlands, four provinces laid, the fact about the last one shown
    # (German: Europe with its German names, two countries still to lay)
    home()
    page.click("#tile-kaart")
    page.wait_for_timeout(300)
    page.evaluate(f"window.__bubbels.kaart.start('{KAART_ROUND.get(lang, 'nl-t1-2')}')")
    how_to()
    page.wait_for_timeout(300)
    items = page.evaluate("window.__bubbels.kaart.state()")["items"]
    for rid in items[:-2]:
        page.evaluate(f"window.__bubbels.kaart.place('{rid}')")
        page.wait_for_timeout(300)
    page.wait_for_timeout(900)
    st = page.evaluate("window.__bubbels.kaart.state()")
    if len(st["placed"]) != len(items) - 2 or st["done"] or page.is_visible("#overlay"):
        sys.exit(f"[{name}] Kaartpuzzel: {st['placed']} of {items}, or the round ended")
    snap("4-kaart.png")

    # 5. Kleurenkermis (3-5): one player, calm, "is this the right colour?" (a blue cherry)
    home()
    page.click("#tile-kermis")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.kermis.setup({mode: 'calm', players: 1})")
    page.evaluate("window.__bubbels.kermis.start('t1-3')")
    how_to()
    page.wait_for_timeout(700)
    snap("5-kermis.png")

    # 6. Tekenen: a child's drawing with the pen only (the tools every player has: no stamps, no
    # paint bucket, nothing behind a flag), a house, the sun, a cloud, grass and flowers
    home()
    page.click("#tile-tekenen")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.teken.open()")
    how_to()
    page.evaluate("window.__bubbels.teken.size(2)")

    def stroke(c, pts):
        pts = [[round(x, 3), round(y, 3)] for x, y in pts]
        page.evaluate(f"window.__bubbels.teken.pick({c}); window.__bubbels.teken.stroke({json.dumps(pts)})")

    def ring(cx, cy, r, n=28):
        return [(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n + 1)]

    stroke(2, ring(0.8, 0.2, 0.08))  # the sun, with eight rays
    for k in range(8):
        a = 2 * math.pi * k / 8
        stroke(1, [(0.8 + 0.11 * math.cos(a), 0.2 + 0.11 * math.sin(a)), (0.8 + 0.16 * math.cos(a), 0.2 + 0.16 * math.sin(a))])
    stroke(6, [(0.12 + 0.03 * k + 0.02 * math.sin(k), 0.18 - 0.04 * abs(math.sin(k * 0.9))) for k in range(9)])  # a cloud
    stroke(0, [(0.22, 0.82), (0.22, 0.52), (0.58, 0.52), (0.58, 0.82)])  # the house, its roof, door, windows
    stroke(14, [(0.17, 0.55), (0.4, 0.32), (0.63, 0.55)])
    stroke(10, [(0.34, 0.82), (0.34, 0.66), (0.44, 0.66), (0.44, 0.82)])
    for wx in (0.27, 0.48):
        stroke(7, [(wx, 0.58), (wx + 0.05, 0.58), (wx + 0.05, 0.63), (wx, 0.63), (wx, 0.58)])
    stroke(4, [(0.04 + 0.92 * k / 24, 0.84 + 0.015 * math.sin(k * 1.3)) for k in range(25)])  # grass
    for fx, c in ((0.72, 9), (0.84, 8), (0.94, 0)):  # three flowers
        stroke(4, [(fx, 0.84), (fx, 0.72)])
        stroke(c, ring(fx, 0.69, 0.025, 16))
    page.wait_for_timeout(500)
    st = page.evaluate("window.__bubbels.teken.state()")
    if st["items"] != 22 or st["tool"] != "pen":
        sys.exit(f"[{name}] Tekenen: {st['items']} strokes with the {st['tool']}")
    snap("6-tekenen.png")

    if lang in NO_WORD_SCENE:  # 7. Mijn tuintje: the word games are hidden in German, French and Spanish
        garden_scene(page, home, how_to, name)
        snap("7-tuintje.png")
    else:
        word_search_scene(page, home, how_to, name)
        snap("7-woordzoeker.png")

    # 8. Aankleden: Bol (Ball) in a striped shirt, a skirt, a crown, glasses, trainers and butterfly wings
    home()
    page.click("#tile-aankleden")
    page.wait_for_timeout(300)
    page.evaluate("window.__bubbels.aankleden.open('bol')")
    how_to()
    page.wait_for_timeout(300)
    outfit = ["streep", "rok", "kroon", "vlinder", "gympen", "bril"]
    for item in outfit:
        page.evaluate(f"window.__bubbels.aankleden.toggle('{item}')")
        page.wait_for_timeout(150)
    page.evaluate("window.__bubbels.aankleden.tab('wings')")
    page.wait_for_timeout(500)
    if sorted(page.evaluate("window.__bubbels.aankleden.state().worn")) != sorted(outfit):
        sys.exit(f"[{name}] Aankleden: Bol wears {page.evaluate('window.__bubbels.aankleden.state().worn')}")
    snap("8-aankleden.png")
    ctx.close()
    caps = captions(frame, lang)
    framer = browser.new_page()
    framed = []
    for raw in shots:
        scene = raw.stem.split("-", 1)[1]
        if scene != "start" and scene not in caps:
            sys.exit(f"no caption for {scene} in design/brand/store/captions.json: run tools/store_captions.py")
        framed.append(final / raw.name)
        frame_shot(framer, frame, size, scale, screen, raw, framed[-1], caps.get(scene))
    framer.close()
    for old in set(final.glob("*.png")) - set(framed):  # a scene that made way for another leaves no file behind
        old.unlink()
    tmp_dir.cleanup()
    return framed


def main():
    if "--share" in sys.argv:
        make_share()
        return
    langs = ("nl", "en")
    if "--lang" in sys.argv:
        langs = (sys.argv[sys.argv.index("--lang") + 1],)
        if langs[0] not in LOCALE:
            sys.exit(f"--lang {langs[0]}: one of {', '.join(LOCALE)}")
    src = ROOT
    if "--from" in sys.argv:
        src = Path(sys.argv[sys.argv.index("--from") + 1]).resolve()
        if not (src / "web" / "index.html").is_file():
            sys.exit(f"--from {src}: no web/index.html there")
    port = free_port()
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}/web"
    servers = [httpd]
    if src != ROOT:  # the game from the other checkout; tools/feature.html stays this checkout's
        gport = free_port()
        games = http.server.ThreadingHTTPServer(("127.0.0.1", gport), functools.partial(Quiet, directory=str(src)))
        threading.Thread(target=games.serve_forever, daemon=True).start()
        servers.append(games)
        base = f"http://127.0.0.1:{gport}/web"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME)
            if "--review" in sys.argv:
                make_review(browser, base)
                browser.close()
                return
            if "--feature" not in sys.argv and "--shots" not in sys.argv and "en" in langs:
                make_review(browser, base, strict=False)
            codes = None if "--feature" in sys.argv else unlock_code(browser, base)
            for lang in () if "--feature" in sys.argv else langs:
                for name, (size, viewport) in DEVICES.items():
                    if lang in PLAY_ONLY and not name.startswith("play-"):
                        continue
                    if "--sets" in sys.argv and not name.startswith(sys.argv[sys.argv.index("--sets") + 1]):
                        continue
                    for s in shoot(browser, base, name, size, viewport, lang, codes):
                        print("wrote", s.relative_to(ROOT))
            if "--shots" in sys.argv:
                browser.close()
                return
            page = browser.new_page(viewport={"width": 1024, "height": 500})
            for lang in langs:
                fg = OUT / ("feature-graphic-1024x500.png" if lang == "nl" else f"feature-graphic-{lang}-1024x500.png")
                page.goto(f"http://127.0.0.1:{port}/tools/feature.html?lang={lang}")
                page.wait_for_selector("html[data-ready='1']")
                page.wait_for_timeout(300)
                page.screenshot(path=str(fg))
                flatten(fg)
                print("wrote", fg.relative_to(ROOT))
            browser.close()
        if "nl" in langs:
            make_share()
    finally:
        for server in servers:
            server.shutdown()


if __name__ == "__main__":
    main()
