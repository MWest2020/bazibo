"""Van een foto, second attempt (7 Dec 2026): before/after contact sheets of the test images.

Runs the shipped pipeline (web/games/kleuren/foto-lijnen.js, "voor") and the experiment
(tools/foto-proef/foto-lijnen-proef.js, with its skin-colour face zones, "na", and without them but
with the small-shape rule everywhere, "zonder") on every generated test image in tests/fixtures/foto/
(never a photo of a child; see its PROVENANCE.md), at all three detail levels, and writes into shots/:
  foto-proef-voorwerpen.jpg, foto-proef-mensen.jpg   photo | voor x3 | na x3
  foto-proef-zonder.jpg                              photo | zonder x3
  foto-proef/<variant>/<image>-<level>.svg           every page, for a blind review
  foto-proef/timing.json                             ms per image and level (node, unthrottled)

Run: uv run --with pillow --with cairosvg python tools/foto-proef/contact-sheet.py
"""
import io
import json
import subprocess
import tempfile
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent.parent
FIX = ROOT / "tests" / "fixtures" / "foto"
OUT = ROOT / "shots" / "foto-proef"
VARIANTS = {
    "voor": ("web/games/kleuren/foto-lijnen.js", {}),
    "na": ("tools/foto-proef/foto-lijnen-proef.js", {"faces": True}),
    "zonder": ("tools/foto-proef/foto-lijnen-proef.js", {"faces": False, "guard": 0.2}),
}
OBJECTS = ["teddy", "house", "car", "cat", "fruit"]
PEOPLE = ["person-woman-closeup", "person-selfie", "person-man-glasses", "person-elderly", "person-two-adults", "person-fullbody"]

NODE = r"""
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [mod, opts, raw, out] = process.argv.slice(1);
const L = await import(mod);
mkdirSync(out, { recursive: true });
const timing = {};
for (const name of JSON.parse(readFileSync(raw + '/names.json', 'utf8'))) {
  const [w, h] = readFileSync(`${raw}/${name}.size`, 'utf8').split(' ').map(Number);
  const px = new Uint8ClampedArray(readFileSync(`${raw}/${name}.rgba`));
  timing[name] = [];
  for (let level = 0; level <= L.MAX_DETAIL; level++) {
    const t0 = performance.now();
    const p = L.photoToPage(px, w, h, level, JSON.parse(opts));
    timing[name].push(Math.round(performance.now() - t0));
    const [x, y, vw, vh] = p.viewBox.split(' ');
    const lines = p.lines ? `<path d="${p.lines}" fill="none" stroke="#111" stroke-width="${p.lineStroke}" stroke-linecap="round" stroke-linejoin="round"/>` : '';
    writeFileSync(`${out}/${name}-${level}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${p.viewBox}" width="${vw}" height="${vh}"><rect x="${x}" y="${y}" width="${vw}" height="${vh}" fill="#fff"/><g stroke="#111" stroke-width="${p.stroke}" stroke-linejoin="round" stroke-linecap="round" fill="#fff">${p.regions.map((r) => `<path d="${r.d}"/>`).join('')}</g>${lines}</svg>`);
  }
}
console.log(JSON.stringify(timing));
"""


def sheet(path, names, cols, H=180, G=6, HEAD=26):
    rows = []
    for n in names:
        cells = [Image.open(FIX / f"{n}.jpg").convert("RGB")]
        for v in cols:
            for lv in range(3):
                png = cairosvg.svg2png(url=str(OUT / v / f"{n}-{lv}.svg"), output_height=H)
                cells.append(Image.open(io.BytesIO(png)).convert("RGB"))
        rows.append([c.resize((round(c.width * H / c.height), H)) for c in cells])
    W = max(sum(c.width + G for c in r) for r in rows) + G
    img = Image.new("RGB", (W, HEAD + len(rows) * (H + G) + G), (225, 225, 225))
    d = ImageDraw.Draw(img)
    x = G + rows[0][0].width + G
    for i, v in enumerate(cols):
        d.text((x, 7), f"{v}: Weinig / Meer / Meest", fill=(20, 20, 20))
        x += sum(c.width + G for c in rows[0][1 + 3 * i : 4 + 3 * i])
    y = HEAD
    for r in rows:
        x = G
        for c in r:
            img.paste(c, (x, y))
            x += c.width + G
        y += H + G
    img.save(path, quality=78, optimize=True)
    print(path, img.size)


def main():
    names = sorted(p.stem for p in FIX.glob("*.jpg"))
    timing = {}
    with tempfile.TemporaryDirectory() as tmp:  # the decoded pixels never stay on disk, also on an error
        raw = Path(tmp)
        for n in names:  # the same scale as foto.js: at most 800 px on the long side
            im = Image.open(FIX / f"{n}.jpg").convert("RGBA")
            s = min(1, 800 / max(im.size))
            if s < 1:
                im = im.resize((round(im.width * s), round(im.height * s)), Image.BILINEAR)
            (raw / f"{n}.rgba").write_bytes(im.tobytes())
            (raw / f"{n}.size").write_text(f"{im.width} {im.height}")
        (raw / "names.json").write_text(json.dumps(names))
        for v, (mod, opts) in VARIANTS.items():
            res = subprocess.run(["node", "--input-type=module", "-e", NODE, str(ROOT / mod), json.dumps(opts), str(raw), str(OUT / v)],
                                 check=True, capture_output=True, text=True)
            timing[v] = json.loads(res.stdout)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "timing.json").write_text(json.dumps(timing, indent=1))
    sheet(ROOT / "shots" / "foto-proef-voorwerpen.jpg", OBJECTS, ["voor", "na"])
    sheet(ROOT / "shots" / "foto-proef-mensen.jpg", PEOPLE, ["voor", "na"])
    sheet(ROOT / "shots" / "foto-proef-zonder.jpg", PEOPLE[:3] + ["teddy", "car", "cat", "house"], ["zonder"])


if __name__ == "__main__":
    main()
