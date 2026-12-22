"""Verhalen (Stories): every page's picture as a PNG, to look at by eye and to keep as the golden copy.

Mark, 13 Dec 2026, after the scene lint (#349) had passed them: the brothers of Beiaard sat *in* the horse, and Lotte
looked out of a window that hung in the air. The lint reads the scenes as data; only an eye sees a picture. So every
page of every book is rendered here, from a copy of web/ (production, acceptance or this branch), and looked at.

  --out DIR       one PNG per page, `<story>.<n>.png`: a phone held upright (390 px wide, 2x), the picture in its
                  4:3 frame as the reader shows it, with the page's Dutch text under it (to check text against picture)
  --golden DIR    one PNG per page at the picture's own size (400 x 300, 1x), nothing else: the golden copies in
                  tests/golden/verhalen/, with `scenes.json`, the hash of every scene's SVG
                  (tests/verhalen-golden.test.js fails when a picture changes and its golden copy does not)
  --web DIR       the web/ folder to render (default: this checkout's web/)
  --only IDS      only these scenes (comma separated: `beiaard.6,aardmannetjes.4`) or stories (`beiaard`)
  --flags FLAGS   turn these release flags on (comma separated: `verhalen-kunst,verhalen-kunst-2`), to look at the pages
                  a 'test' flag draws again (with --out only: the golden copies are always the pages as players see them)

Run it memory-capped (one browser):
  timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \
    uv run -q --with playwright==1.65.2 python tools/verhalen_shots.py --golden tests/golden/verhalen
The website itself is never asked: a local server serves the folder.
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

PAGE = """<!doctype html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/style.css"><link rel="stylesheet" href="/games/verhalen/verhalen.css">
<style>
  body { margin: 0; background: #fffaf0; font-family: system-ui, sans-serif; }
  #card { width: 390px; padding: 12px 16px 16px; box-sizing: border-box; }
  #tag { font: 600 13px/1.2 system-ui, sans-serif; color: #3a2f6b; margin: 0 0 8px; }
  #pic { width: 352px; height: 264px; border: 3px solid #3a2f6b; border-radius: 16px; overflow: hidden; box-sizing: content-box; }
  #pic > svg { display: block; width: 100%; height: 100%; }
  #words { margin: 12px 0 0; font: 700 20px/1.35 system-ui, sans-serif; text-align: center; color: #3a2f6b; }
  #gold { width: 400px; height: 300px; }
  #gold > svg { display: block; width: 400px; height: 300px; }
</style></head><body><div id="card"><p id="tag"></p><div id="pic"></div><p id="words"></p></div><div id="gold"></div></body></html>"""

SETUP = """async (flags) => {
  const rel = await import('/js/release.js');
  rel.useFlags({ ...rel.RELEASE, ...Object.fromEntries(flags.map((f) => [f, true])) });
  const art = await import('/games/verhalen/art.js');
  const st = await import('/games/verhalen/stories.js');
  await import('/games/verhalen/strings.js');
  const i18n = await import('/js/i18n.js');
  i18n.setLang('nl');
  window.__vh = { art, st, t: i18n.t };
  return st.STORIES.flatMap((s) => st.scenesOf(s));
}"""

SHOW = """([id, mode]) => {
  const { art, st, t } = window.__vh;
  const [sid, n] = id.split('.');
  const s = st.storyById(sid);
  const svg = art.sceneSvg(id);
  document.querySelector('#card').hidden = mode !== 'page';
  document.querySelector('#gold').hidden = mode !== 'golden';
  if (mode === 'golden') document.querySelector('#gold').innerHTML = svg;
  else {
    document.querySelector('#tag').textContent = `${t('verhalen.' + sid + '.title')} · ${n}/${s.pages} · ${id}`;
    document.querySelector('#pic').innerHTML = svg;
    document.querySelector('#words').textContent = t(st.pageKey(sid, Number(n)));
  }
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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--web', default=str(ROOT / 'web'))
    ap.add_argument('--out')
    ap.add_argument('--golden')
    ap.add_argument('--only', default='')
    ap.add_argument('--flags', default='')
    a = ap.parse_args()
    if not a.out and not a.golden:
        ap.error('--out or --golden')
    flags = [f.strip() for f in a.flags.split(',') if f.strip()]
    if flags and a.golden:
        ap.error('--flags: with --out only (the golden copies are the pages as players see them)')
    httpd, base = serve(pathlib.Path(a.web).resolve())
    want = [w.strip() for w in a.only.split(',') if w.strip()]
    hashes = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--js-flags=--max-old-space-size=512'])
        for mode, out, scale in (('page', a.out, 2), ('golden', a.golden, 1)):
            if not out:
                continue
            outdir = pathlib.Path(out)
            outdir.mkdir(parents=True, exist_ok=True)
            # a phone held upright for the pages; for the golden copies wider than the picture (400 px), or the page's
            # overflow: hidden (style.css) cuts off its right edge
            ctx = browser.new_context(viewport={'width': 390 if mode == 'page' else 480, 'height': 844}, device_scale_factor=scale)
            page = ctx.new_page()
            page.route('**/__verhalen_shots.html', lambda r: r.fulfill(status=200, content_type='text/html', body=PAGE))
            page.goto(f'{base}/__verhalen_shots.html')
            ids = page.evaluate(SETUP, flags)
            if want:
                ids = [i for i in ids if i in want or i.split('.')[0] in want]
                if not ids:
                    sys.exit(f'--only {a.only}: no such scene or story')
            for sid in ids:
                svg = page.evaluate(SHOW, [sid, mode])
                if not svg:
                    sys.exit(f'{sid}: no picture')
                page.wait_for_timeout(10)
                el = page.locator('#card' if mode == 'page' else '#gold')
                el.screenshot(path=str(outdir / f'{sid}.png'))
                hashes[sid] = hashlib.sha256(svg.encode()).hexdigest()[:16]
            if mode == 'golden':
                # with --only, the other scenes keep their hashes; a full run writes them all (and drops retired ones)
                book = outdir / 'scenes.json'
                old = json.loads(book.read_text()) if want and book.exists() else {}
                book.write_text(json.dumps({**old, **hashes}, indent=1, sort_keys=True) + '\n')
            ctx.close()
            print(f'{mode}: {len(ids)} pictures in {outdir}')
        browser.close()
    httpd.shutdown()


if __name__ == '__main__':
    main()
