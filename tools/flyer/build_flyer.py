"""The Bazibo flyer (A5) and poster (A4) as print-ready PDFs, with a PNG preview of each.

    timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=1500M -p MemorySwapMax=0 \
      uv run -q --with playwright==1.65.2 --with segno --with fonttools --with brotli --with pypdf \
        --with zxing-cpp --with pillow python tools/flyer/build_flyer.py --out <folder> \
        [--icc <ISOcoated_v2_300_eci.icc>] [--gs <gs>] [--shot <png>]

What it does (docs/how-to/flyer.md):
  1. Shoots the home screen of https://bazibo.nl/ on a 600x915 tablet at 3x, the shape of the frame on
     the flyer (one browser, a capped JavaScript heap), the date set outside Kerstsfeer's window so
     no snow is on it. `--shot` uses a saved one instead.
  2. Fills tools/flyer/flyer.html: the logo from design/brand/logo/, Blokje, Bol and Punt from
     web/games/disco/art.js, the QR code (segno, the plain https://bazibo.nl, nothing added), and
     static instances of Fredoka 600 and Nunito 700/900 cut from the brand's variable fonts.
  3. Prints it with Chromium: per format the page with 3 mm bleed (A4 216x303 mm, A5 154x216 mm)
     and the same with a 10 mm slug and crop marks.
  4. With `--icc` (ISO Coated v2 300% / FOGRA39 for coated paper): converts to CMYK with Ghostscript,
     fonts stay embedded. Without it the RGB (sRGB) PDFs are the result, and it says so.
  5. Sets TrimBox and BleedBox, writes a 150 dpi PNG preview of the page with bleed, and checks:
     the page size, every font embedded, every image at 300 dpi or more where it is placed (poppler's
     pdfimages), the QR code read back from a 600 dpi and a 75 dpi render as exactly
     https://bazibo.nl, and that no block runs into the band or off the page.

Nothing it makes goes into web/; the output folder is outside the repo.
"""
import argparse
import datetime
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
HERE = Path(__file__).resolve().parent
URL = "https://bazibo.nl"
BLEED = 3.0   # mm, every side
SLUG = 10.0   # mm around the bleed in the crop-mark version
FORMATS = {"a4": (210.0, 297.0), "a5": (148.0, 210.0)}
TRIM_REM = 52.5  # the layout is 52.5 rem wide at the trim
MM = 72 / 25.4


def shoot(out_png: Path) -> None:
    """The home screen of bazibo.nl on a tablet, scrolled to the first row of games."""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--js-flags=--max-old-space-size=256"])
        ctx = browser.new_context(viewport={"width": 600, "height": 915}, device_scale_factor=3,
                                  locale="nl-NL", reduced_motion="reduce")
        page = ctx.new_page()
        # Kerstsfeer shows 13 Dec - 6 Jan only (web/js/kerst.js): a date outside it, no snow
        page.clock.set_system_time(datetime.datetime(2027, 2, 1, 10, 0))
        page.goto(URL + "/", wait_until="networkidle")
        page.wait_for_timeout(2000)
        # the first section of tiles at the top of the screen, a little paper above it
        page.evaluate("""() => {
          const g = [...document.querySelectorAll('#tile-groups .tile-group')].find((x) => !x.hidden && x.getBoundingClientRect().height > 0);
          if (!g) return;
          g.scrollIntoView({ block: 'start' });
          let el = g.parentElement;
          while (el && !(el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
          (el || document.scrollingElement).scrollBy(0, -10);
        }""")
        page.wait_for_timeout(800)
        page.screenshot(path=str(out_png))
        ctx.close()
        browser.close()


def static_fonts(work: Path) -> dict:
    """Static instances of the brand's variable fonts, so the PDF embeds plain TrueType subsets."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    out = {}
    for key, src, axes in [
        ("FONT_FREDOKA", ROOT / "tools/social/fonts/Fredoka.ttf", {"wght": 600, "wdth": 100}),
        ("FONT_NUNITO_700", ROOT / "web/fonts/bazibo-sans.woff2", {"wght": 700}),
        ("FONT_NUNITO_900", ROOT / "web/fonts/bazibo-sans.woff2", {"wght": 900}),
    ]:
        try:  # names like "Fredoka SemiBold" in the PDF, where the font's STAT table allows it
            font = instantiateVariableFont(TTFont(src), axes, updateFontNames=True)
        except Exception:
            font = instantiateVariableFont(TTFont(src), axes)
        font.flavor = None
        path = work / f"{key.lower()}.ttf"
        font.save(path)
        out[key] = path.as_uri()
    return out


def inline_svg(path: Path) -> str:
    """A brand SVG inline: without its XML title and description (the flyer is not a web page)."""
    import re
    s = path.read_text()
    s = re.sub(r"<\?xml[^>]*>", "", s)
    s = re.sub(r"<title[^>]*>.*?</title>|<desc>.*?</desc>", "", s, flags=re.S)
    s = re.sub(r'\s(width|height)="[^"]*"', "", s, count=2)
    s = s.replace(' role="img"', ' aria-hidden="true"')
    return re.sub(r'\saria-labelledby="[^"]*"', "", s)


def dancers() -> str:
    code = ("import { dancerSvg } from './web/games/disco/art.js';"
            "process.stdout.write(['blokje', 'bol', 'punt'].map(dancerSvg).join(''));")
    return subprocess.run(["node", "--input-type=module", "-e", code], cwd=ROOT, check=True,
                          capture_output=True, text=True).stdout


def qr_svg() -> str:
    """The QR code as one path, no quiet zone of its own: the white card's padding (1.9 rem round 11.2 rem,
    a 25-module code) is the quiet zone, over 4 modules as ISO/IEC 18004 asks."""
    import segno
    qr = segno.make(URL, error="q", micro=False)
    return qr.svg_inline(scale=1, border=0, dark="#1d1a47", light=None, omitsize=True)


def tick(color: str) -> str:
    return (f'<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="{color}"/>'
            '<path d="M11.5 20.5l6 6L29 14" fill="none" stroke="#fff" stroke-width="4.6" '
            'stroke-linecap="round" stroke-linejoin="round"/></svg>')


def crop_marks(trim_w: float, trim_h: float) -> str:
    """Corner marks in the slug, on the trim lines, starting 3 mm outside the trim (clear of the bleed)."""
    t0x, t0y = SLUG + BLEED, SLUG + BLEED
    t1x, t1y = t0x + trim_w, t0y + trim_h
    gap, length = BLEED, 5.0
    m = []
    for x in (t0x, t1x):
        for y, top in ((t0y, True), (t1y, False)):
            vy = y - gap - length if top else y + gap
            m.append(f'<div class="mark v" style="left:{x:.3f}mm;top:{vy:.3f}mm"></div>')
    for y in (t0y, t1y):
        for x, left in ((t0x, True), (t1x, False)):
            hx = x - gap - length if left else x + gap
            m.append(f'<div class="mark h" style="left:{hx:.3f}mm;top:{y:.3f}mm"></div>')
    return "\n  ".join(m)


def fill(template: str, values: dict) -> str:
    for k, v in values.items():
        template = template.replace("{{" + k + "}}", str(v))
    if "{{" in template:
        raise SystemExit("flyer.html: a placeholder was left: " + template[template.index("{{"):][:40])
    return template


def print_pdfs(work: Path, shot: Path) -> dict:
    """Chromium prints each format, with and without crop marks: {name: rgb pdf path}."""
    from playwright.sync_api import sync_playwright
    template = (HERE / "flyer.html").read_text()
    common = {
        **static_fonts(work),
        "MARK_SVG": inline_svg(ROOT / "design/brand/logo/mark.svg"),
        "WORDMARK_SVG": inline_svg(ROOT / "design/brand/logo/wordmark.svg"),
        "DANCERS": dancers(),
        "QR_SVG": qr_svg(),
        "SHOT": shot.resolve().as_uri(),
        "TICK_BOARD": tick("#d9663f"), "TICK_PUZZLES": tick("#2a8f88"), "TICK_ACTION": tick("#3f86d0"),
    }
    out = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--js-flags=--max-old-space-size=256"])
        page = browser.new_page()
        for fmt, (tw, th) in FORMATS.items():
            for marks in (False, True):
                slug = SLUG if marks else 0.0
                pw, ph = tw + 2 * BLEED + 2 * slug, th + 2 * BLEED + 2 * slug
                html = fill(template, {**common, "PAGE_W": f"{pw:g}", "PAGE_H": f"{ph:g}",
                                       "TRIM_W": f"{tw:g}", "TRIM_H": f"{th:g}", "SLUG": f"{slug:g}",
                                       "REM": f"{tw / TRIM_REM:.5f}",
                                       "CROP_MARKS": crop_marks(tw, th) if marks else ""})
                name = f"bazibo-{'poster' if fmt == 'a4' else 'flyer'}-{fmt}" + ("-snijtekens" if marks else "")
                src = work / f"{name}.html"
                src.write_text(html)
                page.goto(src.as_uri(), wait_until="networkidle")
                page.evaluate("document.fonts.ready")
                # nothing may run into the band or out of the trim (a longer line would)
                clash = page.evaluate("""() => {
                  const r = (s) => document.querySelector(s).getBoundingClientRect();
                  const band = r('.band'), trim = r('.trim'), out = [];
                  for (const s of ['.col', '.tablet', '.lead', 'h1', '.friends', '.hdr']) {
                    const b = r(s);
                    if (b.bottom > band.top + 0.5) out.push(s + ' runs into the band');
                  }
                  for (const s of ['.col', '.lead', 'h1', '.go', '.qr', '.hdr', '.friends']) {
                    const el = document.querySelector(s), b = el.getBoundingClientRect();
                    if (b.left < trim.left || b.right > trim.right + 0.5 || el.scrollWidth > el.clientWidth + 1) out.push(s + ' leaves the trim or overflows');
                  }
                  const col = r('.col'), tab = r('.tablet');
                  if (col.right > tab.left) out.push('.col runs into the tablet');
                  const go = r('.go'), qr = r('.qr');
                  if (go.right > qr.left) out.push('.go runs into the QR code');
                  return out;
                }""")
                if clash:
                    raise SystemExit(f"{fmt}: layout: " + "; ".join(clash))
                pdf = work / f"{name}-rgb.pdf"
                page.pdf(path=str(pdf), width=f"{pw}mm", height=f"{ph}mm", print_background=True,
                         prefer_css_page_size=True, margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
                out[name] = (pdf, fmt, slug)
        browser.close()
    return out


def to_cmyk(gs: str, icc: Path, src: Path, dst: Path) -> None:
    subprocess.run([gs, "-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", "-sDEVICE=pdfwrite",
                    "-dCompatibilityLevel=1.6", "-sColorConversionStrategy=CMYK",
                    "-sProcessColorModel=DeviceCMYK", f"-sOutputICCProfile={icc}",
                    "-dRenderIntent=1",  # relative colorimetric: the brand colours as close as the press allows
                    "-dEmbedAllFonts=true", "-dSubsetFonts=true", "-dAutoRotatePages=/None",
                    "-dDownsampleColorImages=false", "-dDownsampleGrayImages=false",
                    "-dAutoFilterColorImages=false", "-sColorImageFilter=FlateEncode",
                    f"-sOutputFile={dst}", str(src)], check=True)


def set_boxes(pdf: Path, fmt: str, slug: float) -> None:
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import RectangleObject
    tw, th = FORMATS[fmt]
    r = PdfReader(pdf)
    w = PdfWriter()
    for page in r.pages:
        # Chromium rounds the page to whole points (216 mm comes out 215.9): set the exact size
        pw = (tw + 2 * BLEED + 2 * slug) * MM
        ph = (th + 2 * BLEED + 2 * slug) * MM
        page.mediabox = RectangleObject([0, 0, pw, ph])
        b = slug * MM
        t = (slug + BLEED) * MM
        page.bleedbox = RectangleObject([b, b, pw - b, ph - b])
        page.trimbox = RectangleObject([t, t, pw - t, ph - t])
        page.cropbox = RectangleObject([0, 0, pw, ph])
        w.add_page(page)
    w.add_metadata({"/Title": f"Bazibo {'poster A4' if fmt == 'a4' else 'flyer A5'}", "/Author": "Bazibo"})
    with open(pdf, "wb") as f:
        w.write(f)


def render_png(gs: str, pdf: Path, png: Path, dpi: int) -> None:
    subprocess.run([gs, "-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", "-sDEVICE=png16m", f"-r{dpi}",
                    "-dTextAlphaBits=4", "-dGraphicsAlphaBits=4", f"-sOutputFile={png}", str(pdf)], check=True)


def check(pdf: Path, fmt: str, slug: float, gs: str, work: Path) -> dict:
    """Page size, fonts, image resolution and the QR code, from the PDF itself."""
    import zxingcpp
    from PIL import Image
    from pypdf import PdfReader
    tw, th = FORMATS[fmt]
    r = PdfReader(pdf)
    page = r.pages[0]
    size = (round(float(page.mediabox.width) / MM, 1), round(float(page.mediabox.height) / MM, 1))
    want = (tw + 2 * BLEED + 2 * slug, th + 2 * BLEED + 2 * slug)
    trim = [round(float(v) / MM, 1) for v in page.trimbox]
    fonts, unembedded = set(), set()

    def walk(res, seen):
        if res is None:
            return
        res = res.get_object()
        for f in (res.get("/Font") or {}).values():
            f = f.get_object()
            name = str(f.get("/BaseFont", "?"))
            desc = f.get("/FontDescriptor")
            if desc is None and "/DescendantFonts" in f:
                desc = f["/DescendantFonts"][0].get_object().get("/FontDescriptor")
            desc = desc.get_object() if desc is not None else {}
            fonts.add(name)
            if f.get("/Subtype") != "/Type3" and not any(k in desc for k in ("/FontFile", "/FontFile2", "/FontFile3")):
                unembedded.add(name)
        for x in (res.get("/XObject") or {}).values():
            x = x.get_object()
            if id(x) in seen:
                continue
            seen.add(id(x))
            if x.get("/Subtype") == "/Form":
                walk(x.get("/Resources"), seen)
    walk(page.get("/Resources"), set())

    # images: their effective resolution where placed, from poppler's pdfimages -list
    images = []
    pdfimages = shutil.which("pdfimages")
    if not pdfimages:
        raise SystemExit("pdfimages (poppler-utils) is needed to check the image resolution")
    lines = subprocess.run([pdfimages, "-list", str(pdf)], capture_output=True, text=True, check=True).stdout.splitlines()[2:]
    for ln in lines:
        c = ln.split()
        if c[2] == "smask":
            continue
        images.append({"px": f"{c[3]}x{c[4]}", "color": c[5], "dpi": min(int(c[12]), int(c[13]))})

    png = work / f"{pdf.stem}-600.png"
    render_png(gs, pdf, png, 600)
    img = Image.open(png)
    found = [b.text for b in zxingcpp.read_barcodes(img) if b.format == zxingcpp.BarcodeFormat.QRCode]
    # also a small render, as a phone held at a distance would see it
    small = img.resize((img.width // 8, img.height // 8), Image.LANCZOS)
    found_small = [b.text for b in zxingcpp.read_barcodes(small) if b.format == zxingcpp.BarcodeFormat.QRCode]
    png.unlink()
    return {"file": pdf.name, "page_mm": size, "want_mm": want, "trim_mm": trim,
            "size_ok": abs(size[0] - want[0]) < 0.3 and abs(size[1] - want[1]) < 0.3,
            # the three faces (Fredoka 600, Nunito 700 and 900) must be there: a Ghostscript without
            # its CMaps drops all text and would otherwise pass with no fonts at all
            "fonts": sorted(fonts), "fonts_unembedded": sorted(unembedded), "fonts_ok": len(fonts) == 3 and not unembedded,
            # the screenshot must be in it (a missing --shot would leave the tablet blank)
            "images": images, "images_ok": bool(images) and all(i["dpi"] >= 300 for i in images),
            "qr": found, "qr_75dpi": found_small, "qr_ok": found == [URL] and found_small == [URL]}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--shot", type=Path, help="a saved tablet screenshot instead of shooting bazibo.nl")
    ap.add_argument("--gs", default=shutil.which("gs") or "", help="Ghostscript (for CMYK, previews and the QR check)")
    ap.add_argument("--icc", type=Path, help="the CMYK output profile (ISO Coated v2 300%% ECI / FOGRA39)")
    args = ap.parse_args()
    out = args.out.expanduser()
    out.mkdir(parents=True, exist_ok=True)
    if not args.gs:
        raise SystemExit("Ghostscript is needed for the previews and the QR check (--gs)")
    if args.shot and not args.shot.expanduser().is_file():
        raise SystemExit(f"--shot: no such file: {args.shot}")
    if args.icc and not args.icc.expanduser().is_file():
        raise SystemExit(f"--icc: no such file: {args.icc}")
    with tempfile.TemporaryDirectory(prefix="flyer-") as tmp:
        work = Path(tmp)
        shot = args.shot.expanduser() if args.shot else out / "bazibo-nl-tablet-home.png"
        if not args.shot:
            shoot(shot)
        pdfs = print_pdfs(work, shot)
        cmyk = bool(args.icc)
        if not cmyk:
            print("No CMYK profile (--icc): the PDFs stay sRGB; the printer converts them.", file=sys.stderr)
        report = []
        for name, (rgb, fmt, slug) in pdfs.items():
            final_rgb = out / f"{name}-rgb.pdf"
            shutil.copy(rgb, final_rgb)
            set_boxes(final_rgb, fmt, slug)
            finals = [final_rgb]
            if cmyk:
                final_cmyk = out / f"{name}-cmyk.pdf"
                to_cmyk(args.gs, args.icc.expanduser(), rgb, final_cmyk)
                set_boxes(final_cmyk, fmt, slug)
                finals.append(final_cmyk)
            if not slug:
                render_png(args.gs, finals[-1], out / f"{name}-preview.png", 150)
            for f in finals:
                report.append(check(f, fmt, slug, args.gs, work))
        (out / "checks.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
        bad = [r["file"] for r in report if not (r["size_ok"] and r["fonts_ok"] and r["images_ok"] and r["qr_ok"])]
        for r in report:
            print(f"{r['file']}: {r['page_mm'][0]}x{r['page_mm'][1]} mm, fonts {len(r['fonts'])} "
                  f"(not embedded: {r['fonts_unembedded'] or 'none'}), images {[i['dpi'] for i in r['images']]} dpi, qr {r['qr']}")
        if bad:
            raise SystemExit("checks failed: " + ", ".join(bad))


if __name__ == "__main__":
    main()
