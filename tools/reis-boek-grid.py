#!/usr/bin/env python3
"""A picture-book background with the scene's own grid over it, for measuring (docs/how-to/prentenboek.md).

    uv run --with pillow python tools/reis-boek-grid.py OUT.png web/games/reis/boek/<img>.webp [more ...]

Each picture is shown at 1000 by 750, the space boek.js works in (SCENES, a page's floor, cast and boxes), with a line
every 50 units and a number every 100: read off where a table top ends, where a trunk's edge is at the height of a
face, how big a painted door is.
"""
import sys
from PIL import Image, ImageDraw

out, files = sys.argv[1], sys.argv[2:]
tiles = []
for f in files:
    im = Image.open(f).convert('RGB').resize((1000, 750), Image.LANCZOS)
    d = ImageDraw.Draw(im, 'RGBA')
    for x in range(0, 1000, 50):
        d.line([(x, 0), (x, 750)], fill=(255, 0, 0, 150 if x % 100 == 0 else 60), width=1)
        if x % 100 == 0:
            d.text((x + 2, 2), str(x), fill=(200, 0, 0, 255))
    for y in range(0, 750, 50):
        d.line([(0, y), (1000, y)], fill=(255, 0, 0, 150 if y % 100 == 0 else 60), width=1)
        if y % 100 == 0:
            d.text((2, y + 2), str(y), fill=(200, 0, 0, 255))
    tiles.append(im)
cols = min(2, len(tiles))
sheet = Image.new('RGB', (1010 * cols, 760 * ((len(tiles) + cols - 1) // cols)), 'white')
for i, im in enumerate(tiles):
    sheet.paste(im, ((i % cols) * 1010, (i // cols) * 760))
sheet.save(out)
print(out)
