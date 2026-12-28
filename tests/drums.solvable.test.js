// Drumstel: every rhythm can be played to the end on the pads of its level, and every Na-doen round (flag
// 'drums-nadoen') can be finished, also by a child who misses (AGENTS.md: completability; tests/completability.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../web/games/drums/kit.js';

test('every rhythm: in your own pace by its pads in order, on the beat by its pads on their beats, to the end', () => {
  for (const level of D.LEVELS) for (const r of level.rhythms) {
    const run = D.createRun(r, { timed: level.timed });
    run.start(0);
    const beat = D.beatMs(r);
    for (let i = 0; i < r.steps.length; i++) {
      const at = level.timed ? run.due(i) : (D.COUNT_IN + r.steps[i].at) * beat + 1;
      for (const pad of r.steps[i].pads) assert.ok(D.PADS.some((p) => p.id === pad), `${r.id}: ${pad}`), run.press(pad, at);
    }
    assert.equal(run.done, true, r.id);
    assert.equal(level.timed ? D.timedStars(run.good, run.total) : D.starsFor(run.misses), 3, r.id);
  }
});

test('Na-doen: 300 rounds per level end, right away or with two misses on every row (then the glow shows the way)', () => {
  for (const cfg of Object.values(D.NADOEN)) for (let seed = 1; seed <= 300; seed++) {
    let a = seed;
    const rand = () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (const missing of [false, true]) {
      const c = D.createCopy(cfg, rand);
      for (let r = 0; r < D.NADOEN_ROWS && !c.done; r++) {
        c.listen();
        c.heardAll();
      c.heardAll();
        if (missing) for (const w of D.PAD_IDS.filter((p) => p !== c.pads[0]).slice(0, D.NADOEN_HELP_AFTER)) c.press(w);
        for (const p of c.pads) {
          if (missing) assert.deepEqual(c.glow(), [p]);
          c.press(p);
        }
      }
      assert.equal(c.done, true, `${cfg.id} seed ${seed}`);
      assert.ok(c.lengths.every((n) => n >= cfg.min && n <= cfg.max));
    }
  }
});
