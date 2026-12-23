// Zoek de verschillen: every puzzle the game can open can be finished. The game opens a fresh puzzle (a few seeds on the
// chosen story's pages, or on every page the child has for Willekeurig) and falls back to the seed bank (bank.js), so:
// every story has banked pages at every age (a picture card never opens nothing), every banked puzzle is still made by
// the generator (the bank is not stale), and every puzzle is finished by a tap on each difference in turn and by the
// keyboard and screen-reader buttons alone. The generator's own rules over many fresh seeds: tests/verschillen.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGE_IDS, BANDS, makePuzzle, hitAt, measurer, buttonsOf } from '../web/games/verschillen/rules.js';
import { BOXES } from '../web/games/verschillen/boxes.js';
import { BANK } from '../web/games/verschillen/bank.js';
import { meta } from '../web/games/verschillen/meta.js';
import { sceneData } from '../web/games/verhalen/art.js';
import { STORIES, scenesOf } from '../web/games/verhalen/stories.js';

const measure = measurer((k) => {
  const b = BOXES[k];
  assert.ok(b, `no box for ${k}`);
  return { x: b[0], y: b[1], w: b[2], h: b[3] };
});

/** Finish a puzzle by taps: the middle of a difference not found yet, until all are found. */
function byTaps(p) {
  const found = new Set();
  for (let n = 0; n < p.diffs.length * 2 && found.size < p.diffs.length; n++) {
    const i = p.diffs.findIndex((_, k) => !found.has(k));
    const b = p.diffs[i].boxes[p.diffs[i].boxes.length - 1];
    const hit = hitAt(p, b.x + b.w / 2, b.y + b.h / 2, found);
    if (hit < 0) return false;
    found.add(hit);
  }
  return found.size === p.diffs.length;
}

/** Finish a puzzle by the buttons only (a press finds its own difference). */
function byButtons(p) {
  const found = new Set();
  for (const side of ['a', 'b']) for (const b of buttonsOf(p, side, measure)) if (b.diff >= 0) found.add(b.diff);
  return found.size === p.diffs.length;
}

test('every story has banked pages at every age, the free ones too', () => {
  for (const age of AGE_IDS) {
    for (const s of STORIES) {
      const pages = scenesOf(s).filter((id) => BANK[age][id]?.length);
      assert.ok(pages.length >= 1, `${s.id} ${age}: no banked page (run node tools/gen-verschillen-bank.mjs)`);
    }
    for (const id of meta.freeStories) assert.ok(scenesOf(STORIES.find((s) => s.id === id)).some((p) => BANK[age][p]), `free ${id} ${age}`);
  }
});

test('every banked puzzle is made, of its age, and can be finished by taps and by the buttons', () => {
  let n = 0;
  for (const age of AGE_IDS) {
    for (const [id, seeds] of Object.entries(BANK[age])) {
      assert.ok(sceneData(id), `${id}: no such page`);
      for (const seed of seeds) {
        const p = makePuzzle(sceneData(id), measure, age, seed);
        assert.ok(p, `${id} ${age} seed ${seed}: the bank is stale (run node tools/gen-verschillen-bank.mjs)`);
        assert.equal(p.diffs.length, BANDS[age].count);
        assert.ok(byTaps(p), `${id} ${age} seed ${seed}: not finished by taps`);
        assert.ok(byButtons(p), `${id} ${age} seed ${seed}: not finished by the buttons`);
        n++;
      }
    }
  }
  assert.ok(n > 1000, `only ${n} banked puzzles`);
});

test('fresh puzzles (as the game makes them) can be finished too, at every age', () => {
  for (const age of AGE_IDS) {
    let made = 0;
    for (const s of STORIES) {
      for (const id of scenesOf(s)) {
        for (let seed = 900; seed < 904; seed++) {
          const p = makePuzzle(sceneData(id), measure, age, seed);
          if (!p) continue;
          made++;
          assert.ok(byTaps(p) && byButtons(p), `${id} ${age} ${seed}`);
        }
      }
    }
    assert.ok(made > 50, `${age}: ${made}`);
  }
});
