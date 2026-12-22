# Contact sheet of the December 2026 mockups (docs/plans/designs-2026-12.md): png/*.png on one page, with captions.
# Usage: python sheet.py   (Python Playwright; writes contact-sheet.png next to this file)
import pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROWS = [
    ('1 · Zo zit dat (explainer cards)', ['e1-shelf', 'e2-house-35', 'e3-body-67', 'e4-bread-810', 'e5-end']),
    ('2 · Glijhockey (air hockey for two)', ['a1-menu', 'a3-solo-phone', 'a2-two-tablet', 'a4-end']),
    ('3 · Rusttafel (calm play)', ['r0-section', 'r1-sand', 'r2-pond', 'r3-lights', 'r4-colourwind']),
    ('4 · Puzzles for the youngest', ['p1-random-row', 'p2-doku3', 'p3-sorter', 'p4-shadow']),
]
H = 300  # every image this tall

def page():
    rows = []
    for title, names in ROWS:
        cells = ''.join(
            f'<figure><img src="png/{n}.png"><figcaption>{n}</figcaption></figure>' for n in names if (HERE / 'png' / f'{n}.png').exists())
        rows.append(f'<section><h2>{title}</h2><div class="row">{cells}</div></section>')
    return f'''<!doctype html><meta charset="utf-8"><style>
@font-face {{ font-family: B; src: url("../../../web/fonts/bazibo-sans.woff2"); font-weight: 400 900; }}
body {{ margin: 0; padding: 24px 28px; background: #fbf7f0; color: #28245c; font-family: B, sans-serif; width: 2160px; }}
h1 {{ margin: 0 0 4px; font-size: 34px; }} p.sub {{ margin: 0 0 12px; color: #5a5585; font-size: 18px; }}
h2 {{ font-size: 22px; margin: 16px 0 8px; }}
.row {{ display: flex; gap: 18px; align-items: flex-end; flex-wrap: wrap; }}
figure {{ margin: 0; }} img {{ height: {H}px; border-radius: 12px; border: 2px solid #c8c2f0; display: block; background: #fff; }}
figcaption {{ font-size: 15px; color: #5a5585; margin-top: 4px; }}
</style><h1>Bazibo · designs December 2026</h1><p class="sub">Mockups only, nothing built (docs/plans/designs-2026-12.md)</p>{''.join(rows)}'''

if __name__ == '__main__':
    html = HERE / 'sheet.html'
    html.write_text(page())
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 2216, 'height': 800}, device_scale_factor=1)
        pg.goto(html.as_uri())
        pg.evaluate('document.fonts.ready')
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(HERE / 'contact-sheet.png'), full_page=True)
        b.close()
    html.unlink()
