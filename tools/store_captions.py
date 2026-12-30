"""The captions of the store screenshots, set in Fredoka SemiBold and converted to outlines, so the
screenshot tool loads no font (design/brand/LICENSES.md). Writes design/brand/store/captions.json:
per language and scene, the caption's text, its advance width in font units and its path (y down,
the baseline at 0), the same shape as the caption in the brand's screenshot frames
(`design-kit text2path`: no kerning, 1000 units to the em). Shot 1 keeps the frame's own caption.

Run by hand when a caption changes, then tools/store_shots.py:

  curl -L -o /tmp/Fredoka.ttf "https://github.com/google/fonts/raw/main/ofl/fredoka/Fredoka%5Bwdth,wght%5D.ttf"
  uv run --with fonttools==4.68.0 python tools/store_captions.py --check /tmp/Fredoka.ttf

`--check` (always use it) also sets the Dutch frame's caption and fails unless it comes out exactly as in
design/brand/store/screenshot-frame-nl.svg (the same font, weight and setting as the brand).

`--frames NUNITO.ttf` also writes the German, French and Spanish frames and feature graphics (design/brand/store/
screenshot-frame-de.svg, feature-graphic-de.svg) from the English ones, with the German line in
Fredoka and the German trust row in Nunito Bold (wght 700), both as outlines; it fails unless the
English trust row comes out exactly the same from that Nunito first. Nunito (SIL OFL 1.1):

  curl -L -o /tmp/Nunito.ttf "https://github.com/google/fonts/raw/main/ofl/nunito/Nunito%5Bwght%5D.ttf"
  uv run --with fonttools==4.68.0 python tools/store_captions.py --check /tmp/Fredoka.ttf --frames /tmp/Nunito.ttf
"""
import json
import re
import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "design" / "brand" / "store" / "captions.json"

# Short, like the frame's own line; the games by the names they have in the app (web/games/*/strings.js)
CAPTIONS = {
    "nl": {
        "planeten": "Planeten: zet ze op hun plek",
        "gevoelens": "Gevoelens: hoe voelt Bol zich?",
        "kaart": "Kaartpuzzel: de provincies",
        "kermis": "Kleurenkermis: klopt de kleur?",
        "tekenen": "Tekenen: je eigen tekening",
        "woordzoeker": "Woordzoeker: zoek de woorden",
        "aankleden": "Aankleden: kies de kleren",
        "voeren": "Dieren voeren: wie eet wat?",
        "reis": "Prentenboeken: lees en tel mee",
    },
    "en": {
        "planeten": "Planets: put them in place",
        "gevoelens": "Feelings: how does Ball feel?",
        "kaart": "Map Puzzle: the provinces",
        "kermis": "Colour Fair: is it that colour?",
        "tekenen": "Drawing: your own picture",
        "woordzoeker": "Word Search: find the words",
        "aankleden": "Dress Up: pick the clothes",
        "voeren": "Feed the Animals: who eats what?",
        "reis": "Picture books: read and count",
    },
    # German (Play only): Wortsuche is hidden while the app speaks German, so scene 7 is Mein Garten;
    # Kartenpuzzle shows Europe with its German names (a German device has no country pack of its own)
    "de": {
        "planeten": "Planeten: alle an ihren Platz",
        "gevoelens": "Gefühle: wie fühlt sich Kugel?",
        "kaart": "Kartenpuzzle: Europa",
        "kermis": "Farbenkirmes: stimmt die Farbe?",
        "tekenen": "Malen: dein eigenes Bild",
        "tuintje": "Mein Garten: ganz wie du willst",
        "aankleden": "Anziehen: wähl die Sachen aus",
        "voeren": "Tiere füttern: wer frisst was?",
        "reis": "Bilderbücher: lesen und zählen",
    },
    # French and Spanish (Mark's mail of 17 Dec 2026): as German, the word games wait for their words (scene 7 is Mon
    # jardin / Mi jardín) and Kaartpuzzel shows Europe with the app's French or Spanish names. French: a non-breaking
    # space before : and ?, as the app writes it.
    "fr": {
        "planeten": "Planètes\u00a0: chacune à sa place",
        "gevoelens": "Émotions\u00a0: comment va Boule\u00a0?",
        "kaart": "Carte en puzzle\u00a0: l’Europe",
        "kermis": "Fête des couleurs\u00a0: c’est juste\u00a0?",
        "tekenen": "Dessin\u00a0: ton dessin à toi",
        "tuintje": "Mon jardin\u00a0: comme tu veux",
        "aankleden": "Habillage\u00a0: choisis les habits",
        "voeren": "La ferme\u00a0: qui mange quoi\u00a0?",
        "reis": "Albums\u00a0: lis et compte",
    },
    "es": {
        "planeten": "Planetas: cada uno en su sitio",
        "gevoelens": "Emociones: ¿cómo se siente Bola?",
        "kaart": "Puzle de mapas: Europa",
        "kermis": "Feria de colores: ¿es ese color?",
        "tekenen": "Dibujar: tu propio dibujo",
        "tuintje": "Mi jardín: como tú quieras",
        "aankleden": "Vestir: elige la ropa",
        "voeren": "La granja: ¿quién come qué?",
        "reis": "Libros ilustrados: lee y cuenta",
    },
}

# The German, French and Spanish frames' own line (shot 1 and the feature graphic: the brand's tagline, web/js/brand.js)
# and their trust row
FRAME_LINES = {
    "de": {
        "caption": "Spielen und lernen, ohne Werbung",
        "trust": "PEGI 3 · keine Daten gesammelt · keine Werbung · Open Source",
    },
    "fr": {
        "caption": "Jouer et apprendre, sans pub",
        "trust": "PEGI 3 · aucune donnée collectée · sans pub · open source",
    },
    "es": {
        "caption": "Jugar y aprender, sin anuncios",
        "trust": "PEGI 3 · no se recogen datos · sin anuncios · código abierto",
    },
}
EN_TRUST = "PEGI 3 · no data collected · no ads · open source"
FRAME_DESC = {
    lang: f"{name} feature graphic on paper: the cut-paper b, the drawn name, the {name} line and trust row (outlines made by tools/store_captions.py --frames from the English one)."
    for lang, name in (("de", "German"), ("fr", "French"), ("es", "Spanish"))
}


def setter(src, axes=None):
    font = instantiateVariableFont(TTFont(src), axes or {"wght": 600, "wdth": 100})
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()

    def outline(text):
        pen, x = SVGPathPen(glyphs, ntos=lambda v: f"{round(v, 1):g}"), 0
        for ch in text:
            g = glyphs[cmap[ord(ch)]]
            g.draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
            x += g.width
        return {"text": text, "advance": x, "d": pen.getCommands()}

    return outline


def nums(s):
    return [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", s)]


def same(a, b, tol=0.06, prefix=False):
    """Whether outlines `a` and `b` have the same numbers (with `prefix`: `a` is the start of `b`)."""
    a, b = nums(a), nums(b)
    if prefix:
        b = b[: len(a)]
    return len(a) == len(b) and max(abs(x - y) for x, y in zip(a, b)) <= tol


def write_frames(fredoka, nunito_src):
    """The German frame and feature graphic: the English SVGs with the German line and trust row."""
    store = ROOT / "design" / "brand" / "store"
    nunito = setter(nunito_src, {"wght": 700})
    # the English trust row, its words joined: our Nunito must set it exactly so
    en = (store / "screenshot-frame-en.svg").read_text()
    row = re.search(r'(<g transform="translate\(([\d.]+) 1810\) scale\(0\.03\)" fill="#5a5585">)(.*?)(</g>)', en, re.S)
    first = re.search(r'<path d="([^"]+)"', row.group(3)).group(1)
    word = nunito(EN_TRUST.split(" · ")[0])  # "PEGI 3", the start of the row's first path
    # the glyphs exactly, the row's width within half a pixel (the design kit spaced it a hair wider)
    if not same(word["d"], first, prefix=True) or abs(float(row.group(2)) - (1080 - nunito(EN_TRUST)["advance"] * 0.03) / 2) > 0.5:
        sys.exit("the English trust row does not come out the same: another Nunito?")
    print("the English trust row comes out the same")
    for lang, lines in FRAME_LINES.items():
        cap, trust = fredoka(lines["caption"]), nunito(lines["trust"])
        path = lambda o: f'<path d="{o["d"]}"/>'
        # the screenshot frame: the line at most the English size and no wider than the Dutch line (858)
        cs = min(0.067, 858 / cap["advance"])
        ts = 0.03
        svg = re.sub(r'<g transform="translate\([\d.]+ 330\) scale\([\d.]+\)" fill="#28245c">.*?</g>',
                     f'<g transform="translate({(1080 - cap["advance"] * cs) / 2:.1f} 330) scale({cs:.4f})" fill="#28245c">\n    {path(cap)}\n  </g>', en, count=1, flags=re.S)
        svg = svg.replace(row.group(0), f'<g transform="translate({(1080 - trust["advance"] * ts) / 2:.1f} 1810) scale({ts})" fill="#5a5585">\n    {path(trust)}\n  </g>')
        svg = svg.replace("fren-", f"fr{lang}-").replace("template EN", f"template {lang.upper()}")
        (store / f"screenshot-frame-{lang}.svg").write_text(svg)
        print("wrote", (store / f"screenshot-frame-{lang}.svg").relative_to(ROOT))
        # the feature graphic (1024x500): the line at 0.03 on y 400, the trust row at 0.024 on y 468
        fg = (store / "feature-graphic-en.svg").read_text()
        fg = re.sub(r'<g transform="translate\([\d.]+ 400\) scale\(0\.03\)" fill="#28245c">.*?</g>',
                    f'<g transform="translate({(1024 - cap["advance"] * 0.03) / 2:.1f} 400) scale(0.03)" fill="#28245c">\n    {path(cap)}\n  </g>', fg, count=1, flags=re.S)
        fg = re.sub(r'<g transform="translate\([\d.]+ 468\) scale\(0\.024\)" fill="#5a5585">.*?</g>',
                    f'<g transform="translate({(1024 - trust["advance"] * 0.024) / 2:.1f} 468) scale(0.024)" fill="#5a5585">\n    {path(trust)}\n  </g>', fg, count=1, flags=re.S)
        fg = re.sub(r"<title([^>]*)>[^<]*</title>", lambda m: f"<title{m.group(1)}>Bazibo — {lines['caption']}</title>", fg, count=1)
        fg = re.sub(r"<desc([^>]*)>[^<]*</desc>", lambda m: f"<desc{m.group(1)}>{FRAME_DESC[lang]}</desc>", fg, count=1)
        fg = fg.replace("the English caption of design/brand/store/screenshot-frame-en.svg", f"the {lang.upper()} caption of design/brand/store/screenshot-frame-{lang}.svg")
        fg = fg.replace("the English one of design/brand/store/screenshot-frame-en.svg", f"the {lang.upper()} one of design/brand/store/screenshot-frame-{lang}.svg")
        (store / f"feature-graphic-{lang}.svg").write_text(fg)
        print("wrote", (store / f"feature-graphic-{lang}.svg").relative_to(ROOT))


def main():
    argv = sys.argv[1:]
    nunito_src = None
    if "--frames" in argv:
        nunito_src = argv[argv.index("--frames") + 1]
        argv = argv[: argv.index("--frames")] + argv[argv.index("--frames") + 2 :]
    args = [a for a in argv if not a.startswith("--")]
    src = args[0] if args else "/opt/habitat/fonts/fredoka/Fredoka[wdth,wght].ttf"
    outline = setter(src)
    if "--check" in sys.argv:
        svg = (ROOT / "design" / "brand" / "store" / "screenshot-frame-nl.svg").read_text()
        brand = re.search(r'scale\(0\.059\)" fill="#28245c">\s*<path d="([^"]+)"', svg).group(1)
        if not same(outline("Spelen en leren, zonder reclame")["d"], brand):
            sys.exit("the frame's caption does not come out the same: another Fredoka?")
        print("the frame's caption comes out the same")
    data = {lang: {scene: outline(text) for scene, text in scenes.items()} for lang, scenes in CAPTIONS.items()}
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    print("wrote", OUT.relative_to(ROOT))
    if nunito_src:
        write_frames(outline, nunito_src)


if __name__ == "__main__":
    main()
