"""Screenshots of mock-web's home: python shoot.py <prefix> [seedfavs]"""
import json, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE = Path(__file__).resolve().parent
prefix = sys.argv[1] if len(sys.argv) > 1 else 'rec'
favs = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else []
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8791', '--bind', '127.0.0.1', '--directory', str(HERE / 'mock-web')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h, mobile in ((390, 844, True), (1280, 800, False)):
            ctx = b.new_context(locale='nl-NL', viewport={'width': w, 'height': h}, device_scale_factor=2 if mobile else 1,
                                is_mobile=mobile, has_touch=mobile, service_workers='block')
            if favs:
                doc = json.dumps({"version": 1, "games": {}, "settings": {"muted": False, "lang": None, "favorites": favs}, "purchase": {"owned": False}})
                ctx.add_init_script(f"if (!localStorage.getItem('bubbels.save')) localStorage.setItem('bubbels.save', {json.dumps(doc)});")
            page = ctx.new_page()
            errs = []
            page.on('pageerror', lambda e: errs.append(str(e)))
            page.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
            page.goto('http://127.0.0.1:8791/index.html?test')
            page.wait_for_selector("html[data-ready='1']", timeout=30000)
            page.wait_for_timeout(1200)
            page.screenshot(path=str(HERE / f'{prefix}-{w}x{h}-top.png'))
            info = page.evaluate("""() => [...document.querySelectorAll('#tile-groups .tile-group:not([hidden])')].map(s => s.dataset.group + ':' + s.querySelectorAll('.tile:not([hidden])').length + ':' + getComputedStyle(s.querySelector('.tiles')).getPropertyValue('--cols'))""")
            total = page.evaluate("document.getElementById('screen-home').scrollHeight")
            page.set_viewport_size({'width': w, 'height': total})
            page.wait_for_timeout(600)
            page.screenshot(path=str(HERE / f'{prefix}-{w}x{h}-full.png'))
            print(w, h, info, 'errors:', errs[:3])
            ctx.close()
        b.close()
finally:
    srv.terminate()
