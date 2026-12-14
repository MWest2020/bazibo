"""Kunst (art): every picture of every game except Verhalen as PNGs, to look at by eye and to keep as golden copies.

Mark, 11 Dec 2026: "Iets meer refined images … visje met zwevende staart". The pictures are drawn in code; only an eye
sees a tail that floats. tools/kunst-catalog.js lists them all (the home tiles, characters, animals, cards, pages,
items); this renders that list from a copy of web/ (production, acceptance or this branch), never the website.

  --sheets DIR    contact sheets, one or more per game (`<game>.<n>.png`, 6 across, the id under each picture), on the
                  page's light paper, or the dark base with --theme dark
  --golden DIR    one PNG per picture in tests/golden/kunst/kunst.json's list (200 x 200, 1x) with the flag
                  'kunst-polish' on, and the hash of every picture's SVG into that file (tests/kunst-golden.test.js)
  --big DIR       one PNG per picture at 360 x 360, for a close look (use with --only)
  --flag NAME     render with this release flag on (repeatable; --golden always has 'kunst-polish')
  --web DIR       the web/ folder to render (default: this checkout's web/)
  --only IDS      only these games (`letters`) or pictures (`letters/pic.fish`), comma separated

Run it memory-capped (one browser):
  timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \
    uv run -q --with playwright==1.65.2 python tools/kunst_shots.py --golden tests/golden/kunst
"""

import argparse
import functools
import hashlib
import http.server
import json
import pathlib
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG = (ROOT / 'tools' / 'kunst-catalog.js').read_text()

PAGE = """<!doctype html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/style.css">
<style>
  body { margin: 0; background: var(--bz-base, #fffaf0); color: var(--bz-ink, #3a2f6b); font-family: system-ui, sans-serif; overflow: visible; }
  #sheet { display: grid; grid-template-columns: repeat(6, 160px); gap: 6px; padding: 8px; width: max-content; }
  .cell { width: 160px; display: flex; flex-direction: column; align-items: center; }
  .kpicbox { width: 150px; height: 150px; display: flex; align-items: center; justify-content: center; outline: 1px dashed rgba(127,127,127,.35); }
  .kpicbox > svg, .kpicbox > canvas { width: 100%; height: 100%; display: block; }
  .kpicbox > span { transform: scale(1.6); }
  .lab { font: 600 11px/1.2 system-ui, sans-serif; text-align: center; margin-top: 3px; word-break: break-all; }
  #one { width: 200px; height: 200px; display: flex; align-items: center; justify-content: center; background: #fff; }
  #one > svg, #one > canvas { width: 100%; height: 100%; display: block; }
</style></head><body><div id="sheet"></div><div id="one"></div></body></html>"""

SETUP = """async ([flags, theme]) => {
  if (theme === 'dark') document.documentElement.dataset.theme = 'dark';
  const rel = await import('/js/release.js');
  rel.useFlags({ ...rel.RELEASE, ...Object.fromEntries(flags.map((f) => [f, true])) });
  const { catalog } = await import('/__kunst/catalog.js');
  const list = await catalog('');
  window.__k = Object.fromEntries(list.map((e) => [`${e.game}/${e.id}`, e]));
  return list.map((e) => `${e.game}/${e.id}`);
}"""

SHEET = """([keys]) => {
  const sheet = document.querySelector('#sheet'); sheet.innerHTML = '';
  document.querySelector('#one').hidden = true; sheet.hidden = false;
  for (const key of keys) {
    const e = window.__k[key];
    const cell = document.createElement('div'); cell.className = 'cell';
    const pic = document.createElement('div'); pic.className = 'kpicbox';
    if (e.fn && e.fn.canvas) {
      const c = document.createElement('canvas'); c.width = 300; c.height = 300;
      const ctx = c.getContext('2d'); ctx.scale(2.5, 2.5); try { e.fn.canvas(ctx, 120, 120); } catch (x) { console.log(key, x.message); }
      pic.append(c);
    } else {
      let svg = '';
      try { svg = e.fn(); } catch (x) { svg = `<svg viewBox="0 0 100 40"><text x="2" y="20" font-size="8" fill="red">${String(x.message).slice(0, 40)}</text></svg>`; }
      pic.innerHTML = svg || '<svg viewBox="0 0 100 40"><text x="2" y="20" font-size="10" fill="red">empty</text></svg>';
    }
    const lab = document.createElement('div'); lab.className = 'lab'; lab.textContent = key.split('/')[1];
    cell.append(pic, lab); sheet.append(cell);
  }
}"""

ONE = """([key, px]) => {
  const one = document.querySelector('#one'); document.querySelector('#sheet').hidden = true; one.hidden = false;
  one.style.width = one.style.height = `${px}px`;
  const e = window.__k[key];
  if (e.fn && e.fn.canvas) {
    const c = document.createElement('canvas'); c.width = px * 2; c.height = px * 2;
    const ctx = c.getContext('2d'); ctx.scale(2 * px / 120, 2 * px / 120); e.fn.canvas(ctx, 120, 120);
    one.replaceChildren(c); return null;
  }
  const svg = e.fn();
  one.innerHTML = svg;
  return svg;
}"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def serve(web):
    handler = functools.partial(Quiet, directory=str(web))
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}'


def pick(keys, only):
    want = [w.strip() for w in only.split(',') if w.strip()]
    if not want:
        return keys
    got = [k for k in keys if k in want or k.split('/')[0] in want]
    if not got:
        sys.exit(f'--only {only}: nothing')
    return got


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--web', default=str(ROOT / 'web'))
    ap.add_argument('--sheets')
    ap.add_argument('--golden')
    ap.add_argument('--big')
    ap.add_argument('--theme', default='light', choices=['light', 'dark'])
    ap.add_argument('--flag', action='append', default=[])
    ap.add_argument('--only', default='')
    a = ap.parse_args()
    if not (a.sheets or a.golden or a.big):
        ap.error('--sheets, --golden or --big')
    httpd, base = serve(pathlib.Path(a.web).resolve())
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--js-flags=--max-old-space-size=512'])

        def open_page(flags, theme, width=1100):
            ctx = browser.new_context(viewport={'width': width, 'height': 900}, device_scale_factor=1)
            page = ctx.new_page()
            page.route('**/__kunst.html', lambda r: r.fulfill(status=200, content_type='text/html', body=PAGE))
            page.route('**/__kunst/catalog.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=CATALOG))
            page.goto(f'{base}/__kunst.html')
            return ctx, page, page.evaluate(SETUP, [flags, theme])

        if a.sheets:
            ctx, page, keys = open_page(a.flag, a.theme)
            keys = pick(keys, a.only)
            out = pathlib.Path(a.sheets)
            out.mkdir(parents=True, exist_ok=True)
            games = {}
            for k in keys:
                games.setdefault(k.split('/')[0], []).append(k)
            n = 0
            for game, ks in games.items():
                for i in range(0, len(ks), 30):
                    page.evaluate(SHEET, [ks[i:i + 30]])
                    page.wait_for_timeout(60)
                    page.locator('#sheet').screenshot(path=str(out / f'{game}.{i // 30 + 1}.png'))
                    n += 1
            ctx.close()
            print(f'sheets: {n} sheets, {len(keys)} pictures in {out}')
        if a.big:
            ctx, page, keys = open_page(a.flag, a.theme)
            out = pathlib.Path(a.big)
            out.mkdir(parents=True, exist_ok=True)
            for k in pick(keys, a.only):
                page.evaluate(ONE, [k, 360])
                page.wait_for_timeout(20)
                page.locator('#one').screenshot(path=str(out / (k.replace('/', '.') + '.png')))
            ctx.close()
        if a.golden:
            out = pathlib.Path(a.golden)
            book_path = out / 'kunst.json'
            book = json.loads(book_path.read_text())
            ctx, page, keys = open_page(sorted({*a.flag, 'kunst-polish'}), 'light', 480)
            want = pick(book['pictures'], a.only)
            missing = [k for k in want if k not in keys]
            if missing:
                sys.exit(f'not in the catalogue: {missing}')
            hashes = dict(book.get('hashes', {}))
            for k in want:
                svg = page.evaluate(ONE, [k, 200])
                page.wait_for_timeout(15)
                page.locator('#one').screenshot(path=str(out / (k.replace('/', '.') + '.png')))
                hashes[k] = hashlib.sha256((svg or '').encode()).hexdigest()[:16]
            book['hashes'] = {k: hashes[k] for k in book['pictures'] if k in hashes}
            book_path.write_text(json.dumps(book, indent=1) + '\n')
            ctx.close()
            print(f'golden: {len(want)} pictures in {out}')
        browser.close()
    httpd.shutdown()


if __name__ == '__main__':
    main()
