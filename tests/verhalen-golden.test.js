// Verhalen (Stories): the golden copies of every page's picture. Mark, 13 Dec 2026, found by eye what the scene lint had
// passed (the brothers of Beiaard sitting inside the horse, Lotte's window hanging in the night sky). So every picture is
// kept as a PNG in tests/golden/verhalen/, made by tools/verhalen_shots.py, and a change to a picture is seen in the PR:
// this test fails when a scene's SVG changed and its golden copy was not made again (scenes.json holds the hash of the
// SVG each PNG was made from). After changing art.js, art-ll.js, art-esopet.js, draw.js or scenes.js:
//   timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=2000M -p MemorySwapMax=0 \
//     uv run -q --with playwright==1.65.2 python tools/verhalen_shots.py --golden tests/golden/verhalen
// then look at the changed PNGs (git diff shows which) before committing them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { STORIES, scenesOf } from '../web/games/verhalen/stories.js';
import { sceneSvg } from '../web/games/verhalen/art.js';

const DIR = new URL('./golden/verhalen/', import.meta.url);
const book = JSON.parse(readFileSync(new URL('scenes.json', DIR), 'utf8'));
const ids = STORIES.flatMap((s) => scenesOf(s));
const hash = (svg) => createHash('sha256').update(svg).digest('hex').slice(0, 16);

test('every page has a golden PNG, made from the picture as it is now', () => {
  const stale = [];
  for (const id of ids) {
    assert.ok(existsSync(new URL(`${id}.png`, DIR)), `${id}: no golden PNG (run tools/verhalen_shots.py --golden tests/golden/verhalen)`);
    if (book[id] !== hash(sceneSvg(id))) stale.push(id);
  }
  assert.deepEqual(stale, [], 'these pictures changed: make their golden PNGs again and look at them (tools/verhalen_shots.py --golden)');
});

test('no golden PNG of a page that is gone', () => {
  const pngs = readdirSync(DIR).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));
  assert.deepEqual(pngs.filter((id) => !ids.includes(id)), []);
  assert.deepEqual(Object.keys(book).filter((id) => !ids.includes(id)), []);
});
