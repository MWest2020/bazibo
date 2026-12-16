// Kunst (art): the golden copies of every picture redrawn behind 'kunst-polish'. Mark's mail of 11 Dec 2026: "Iets meer
// refined images … visje met zwevende staart … alles langs mij laten passeren". Every game's art but Verhalen's was
// rendered (tools/kunst_shots.py, from the list in tools/kunst-catalog.js) and looked at by eye and by a second
// reviewer; what was really wrong was redrawn behind the flag. Each redrawn picture is kept as a PNG in
// tests/golden/kunst/ (made with the flag on), and this test fails when one of them changes and its golden copy was not
// made again (kunst.json holds the hash of the SVG each PNG was made from). After changing one of them:
//   timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \
//     uv run -q --with playwright==1.65.2 python tools/kunst_shots.py --golden tests/golden/kunst
// then look at the changed PNGs (git diff shows which) before committing them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { RELEASE, useFlags } from '../web/js/release.js';
import { catalog } from '../tools/kunst-catalog.js';

// 'klok-kunst' (Klok kijken redrawn) pinned off: klok/act.bath here is the kunst-polish bath, whatever that flag says
const DIR = new URL('./golden/kunst/', import.meta.url);
const book = JSON.parse(readFileSync(new URL('kunst.json', DIR), 'utf8'));
const hash = (svg) => createHash('sha256').update(svg).digest('hex').slice(0, 16);
const file = (key) => `${key.replace('/', '.')}.png`;

useFlags({ ...RELEASE, 'kunst-polish': true, 'klok-kunst': false });
const list = await catalog(new URL('../web', import.meta.url).href);
const byKey = new Map(list.map((e) => [`${e.game}/${e.id}`, e]));

test('every redrawn picture has a golden PNG, made from the picture as it is now (flag on)', () => {
  const stale = [];
  for (const key of book.pictures) {
    const e = byKey.get(key);
    assert.ok(e && typeof e.fn === 'function', `${key}: not in tools/kunst-catalog.js`);
    assert.ok(existsSync(new URL(file(key), DIR)), `${key}: no golden PNG (run tools/kunst_shots.py --golden tests/golden/kunst)`);
    if (book.hashes[key] !== hash(e.fn())) stale.push(key);
  }
  assert.deepEqual(stale, [], 'these pictures changed: make their golden PNGs again and look at them (tools/kunst_shots.py --golden)');
});

test('the list holds exactly the pictures the flag changes (a picture redrawn behind it and not listed fails here)', () => {
  const draw = (on) => {
    useFlags({ ...RELEASE, 'kunst-polish': on, 'klok-kunst': false });
    return new Map(list.filter((e) => typeof e.fn === 'function').map((e) => [`${e.game}/${e.id}`, e.fn()]));
  };
  const off = draw(false);
  const on = draw(true);
  const changed = [...on.keys()].filter((k) => on.get(k) !== off.get(k));
  assert.deepEqual(changed.sort(), [...book.pictures].sort(), 'run tools/kunst_shots.py --golden with these in kunst.json');
});

test('every redrawn picture differs from what players see with the flag off, and nothing else is kept', () => {
  useFlags({ ...RELEASE, 'kunst-polish': false, 'klok-kunst': false });
  const same = book.pictures.filter((key) => hash(byKey.get(key).fn()) === book.hashes[key]);
  useFlags({ ...RELEASE, 'kunst-polish': true, 'klok-kunst': false });
  assert.deepEqual(same, [], 'a golden picture that the flag does not change belongs in no list');
  const pngs = readdirSync(DIR).filter((f) => f.endsWith('.png'));
  assert.deepEqual(pngs.filter((f) => !book.pictures.some((k) => file(k) === f)), []);
  assert.deepEqual(Object.keys(book.hashes).filter((k) => !book.pictures.includes(k)), []);
});
