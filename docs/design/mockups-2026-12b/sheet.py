# Contact sheet of the December 2026 (b) mockups (docs/plans/designs-2026-12b.md): png/*.png on one page, with captions.
# Usage: uv run --with playwright==1.65.2 python sheet.py   (writes contact-sheet.png next to this file)
import pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROWS = [
    ('1 · Zoek de verschillen (spot the differences)', ['v1-menu', 'v2-play-35', 'v4-play-810', 'v3-play-67-tab', 'v5-end-tab', 'v6-grey-tab']),
    ('2 · Zoek de weg (find the way)', ['w1-menu', 'w2-tuin-35', 'w3-zee-67', 'w5-end', 'w6-tracing', 'w4-ruimte-810-tab']),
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
</style><h1>Bazibo · designs December 2026 (b): Zoek de verschillen, Zoek de weg</h1><p class="sub">Mockups with the generators' real content; try-outs on acceptance: /lab/verschillen.html, /lab/weg.html (docs/plans/designs-2026-12b.md)</p>{''.join(rows)}'''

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
