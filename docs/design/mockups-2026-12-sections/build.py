#!/usr/bin/env python3
"""Builds mock-web/: a copy of ~/bazibo/web with the home split into the proposed sections (mockup only).
usage: build.py <variant> [design.json]"""
import json, re, shutil, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
SRC = Path.home() / 'bazibo/web'
OUT = HERE / 'mock-web'
variant = sys.argv[1] if len(sys.argv) > 1 else 'recommended'
design = json.loads((HERE / (sys.argv[2] if len(sys.argv) > 2 else 'design.json')).read_text())
tax = json.loads((HERE / 'taxonomy.json').read_text())[variant]
D = {s['id']: s for s in design['sections']}

if OUT.exists():
    shutil.rmtree(OUT)
shutil.copytree(SRC, OUT)
js = OUT / 'js'

def sub(path, old, new, count=1):
    s = path.read_text()
    assert old in s, (path, old[:60])
    path.write_text(s.replace(old, new, count))

# no Christmas layer in the mockup
sub(js / 'release.js', "  kerst: true,", "  kerst: false,")

sections = [{'id': sid, 'titleKey': f'home.group.{sid}'} for sid, fam, games in tax]
section_of = {g: sid for sid, fam, games in tax for g in games}
order = [g for sid, fam, games in tax for g in games]
marks = {sid: D[sid]['mark'] for sid, fam, games in tax if sid in D and D[sid].get('mark')}
(js / 'mock-sections.js').write_text(
    '// mockup only\n'
    f'export const SECTIONS = {json.dumps(sections)};\n'
    f'export const SECTION_OF = {json.dumps(section_of)};\n'
    f'export const ORDER = {json.dumps(order)};\n'
    f'export const MARKS = {json.dumps(marks)};\n')

g = (js / 'games.js').read_text()
g = g.replace("import { isOn } from './release.js';", "import { isOn } from './release.js';\nimport { SECTIONS, SECTION_OF, ORDER } from './mock-sections.js';", 1)
g = re.sub(r"export const GROUPS = \[.*?\n\];", "export const GROUPS = SECTIONS;", g, count=1, flags=re.S)
g = g.replace("export const GAMES = [", "const GAMES_ORIG = [", 1)
g += "\nexport const GAMES = GAMES_ORIG.map((x) => ({ ...x, group: SECTION_OF[x.id] ?? x.group })).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));\n"
(js / 'games.js').write_text(g)

m = (js / 'main.js').read_text()
m = m.replace("import { markSvg, wordmarkSvg } from './logo.js';", "import { markSvg as markSvg0, wordmarkSvg } from './logo.js';\nimport { MARKS } from './mock-sections.js';\nconst markSvg = (id) => MARKS[id] ?? markSvg0(['learning','puzzles','board','creative','action'].includes(id) ? id : 'board');", 1)
m = m.replace("group.id === 'books' ? SHELF_MARK : markSvg(group.id)", "MARKS[group.id] ?? (group.id === 'books' ? SHELF_MARK : markSvg(group.id))", 1)
(js / 'main.js').write_text(m)

# names: nl table first, en second, then de; the rest get en
i18n = (js / 'i18n.js').read_text()
parts = i18n.split("    'home.group.other':")
langs = ['nl', 'en', 'de', 'en', 'en', 'en', 'en', 'en']
out = parts[0]
for i, rest in enumerate(parts[1:]):
    lang = langs[i] if i < len(langs) else 'en'
    add = ''.join(f"    'home.group.{sid}': {json.dumps(D.get(sid, {}).get(lang) or sid)},\n" for sid, fam, games in tax if sid not in ('books',) or D.get(sid, {}).get(lang))
    out += add + "    'home.group.other':" + rest
(js / 'i18n.js').write_text(out)

css = ['\n/* mockup: the proposed sections */']
dark = []
for sid, fam, games in tax:
    s = D.get(sid)
    if not s:
        continue
    l, d = s['light'], s['dark']
    css.append(f'[data-group="{sid}"] {{ --bz-group-acc: {l["acc"]}; --bz-group-tint: {l["tint"]}; --bz-group-ink: {l["ink"]}; }}')
    dark.append(f':root[data-theme="dark"] [data-group="{sid}"] {{ --bz-group-acc: {d["acc"]}; --bz-group-tint: {d["tint"]}; --bz-group-ink: {d["ink"]}; }}')
with (OUT / 'css/style.css').open('a') as f:
    f.write('\n'.join(css + dark) + '\n')
print('built', variant, len(sections), 'sections')
