// Release flags (web/js/release.js): a merged game waits for Mark's "live" without losing its code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE, released, showReleased, useFlags, isOn } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';

const WEB = new URL('../web/', import.meta.url);

test('every flag names a game in GAMES (or <game>-<part>, or home-<part> for the home screen), and every game without a flag is released', () => {
  const ids = new Set(GAMES.map((g) => g.id));
  for (const id of Object.keys(RELEASE)) assert.ok(ids.has(id) || ids.has(id.split('-')[0]) || id.startsWith('home-'), `RELEASE.${id} is not a game, a part of one or a part of the home screen`);
  for (const g of GAMES) if (!(g.id in RELEASE)) assert.equal(released(g.id), true, g.id);
});

test('Mijn spelletjes is off for players (Mark, 6 Dec 2026: "buggy, we testen het later")', () => {
  assert.equal(released('home-favorieten'), false);
  assert.equal(released('home-favorieten', { ...RELEASE, 'home-favorieten': true }), true, 'the smoke test can turn it on');
});

test('a flag set to false hides its game; on (or no flag) shows it', () => {
  assert.equal(released('verf', { verf: false }), false);
  assert.equal(released('verf', { verf: true }), true, 'the smoke test can turn it on');
  assert.equal(released('verf', {}), true);
  assert.ok(Object.isFrozen(RELEASE));
});

test('isOn follows the page flags main.js sets (useFlags), else RELEASE', () => {
  useFlags({ ...RELEASE, 'aankleden-friend': true });
  assert.equal(isOn('aankleden-friend'), true);
  useFlags(null);
  assert.equal(isOn('aankleden-friend'), RELEASE['aankleden-friend'] !== false);
  assert.equal(isOn('treintje'), RELEASE.treintje !== false, 'a game without a flag is on (a kill may have switched it off)');
});

test('showReleased shows a parents-page line only for a released game', () => {
  const els = [{ dataset: { release: 'verf' }, hidden: true }, { dataset: { release: 'treintje' }, hidden: true }];
  const doc = { querySelectorAll: (sel) => (sel === '[data-release]' ? els : []) };
  assert.equal(showReleased(doc, { verf: false }), 1);
  assert.deepEqual(els.map((e) => e.hidden), [true, false]);
  assert.equal(showReleased(doc, { verf: true }), 2);
  assert.equal(showReleased(null), 0);
});

test('a game hidden by its flag ships hidden on Plannen and Roadmap (no script: still hidden)', () => {
  for (const page of ['nl/plannen/index.html', 'en/roadmap/index.html']) {
    const html = readFileSync(new URL(page, WEB), 'utf8');
    for (const [id, on] of Object.entries(RELEASE).filter(([k]) => !k.includes('-'))) {
      const lines = html.match(new RegExp(`<li[^>]*data-release="${id}"[^>]*>`, 'g')) || [];
      // a game waiting for its "live" has its line; a live game switched off by a kill (promote.yml)
      // may have none
      assert.ok(lines.length <= 1, `${page}: at most one line marked data-release="${id}"`);
      if (!on && lines.length) assert.match(lines[0], /\shidden[\s>]/, `${page}: ${id} must ship hidden`);
    }
    assert.match(html, /store-links\.js/, `${page}: nothing runs showReleased`);
  }
});
