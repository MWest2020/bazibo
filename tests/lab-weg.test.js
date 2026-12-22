// Zoek de weg's generator and tracing (tools/lab/weg-gen.js, the lab page of docs/plans/designs-2026-12b.md): every
// maze is a real maze (one way between any two cells, every cell reachable), fits its age band, and can be finished by
// a child's finger: along the way, with wobbles into walls, with detours into dead ends and back, and with quick
// swipes that skip a cell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, JUMP, makeMaze, newTrace, follow, cellAt, bfs, neighbours, linked, rng, deadEnds, fingerCell, BACK_NEAR } from '../tools/lab/weg-gen.js';

const SEEDS = 300;

test('every band and screen: a perfect maze whose way fits the band', () => {
  for (const [band, cfg] of Object.entries(BANDS)) {
    for (const wide of [false, true]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const m = makeMaze(band, seed, { wide });
        assert.ok(m, `${band} ${seed}`);
        const n = m.cols * m.rows;
        assert.equal(n, cfg.cols * cfg.rows);
        // perfect: connected with n - 1 passages (a tree), so exactly one way between any two cells
        const { dist } = bfs(m, m.start);
        assert.ok(dist.every((d) => d >= 0), `${band} ${seed}: a cell out of reach`);
        let links = 0;
        for (let c = 0; c < n; c++) links += neighbours(m, c).length;
        assert.equal(links / 2, n - 1, `${band} ${seed}: not one way`);
        assert.ok(m.way.length >= cfg.minLen && m.turns >= cfg.turns[0] && m.turns <= cfg.turns[1], `${band} ${seed}`);
        const dead = deadEnds(m, [m.start, m.goal]);
        assert.ok(dead >= cfg.deadEnds[0] && dead <= cfg.deadEnds[1], `${band} ${seed}: ${dead} dead ends`);
        const forks = m.way.slice(1, -1).filter((c) => neighbours(m, c).length >= 3).length;
        assert.ok(forks >= cfg.forks, `${band} ${seed}: ${forks} choices on the way`);
        assert.equal(m.start, (m.rows - 1) * m.cols, 'the start is bottom left');
        for (let i = 1; i < m.way.length; i++) assert.ok(linked(m, m.way[i - 1], m.way[i]));
        assert.equal(makeMaze(band, seed, { wide }).open.join(), m.open.join(), 'the same seed, the same maze');
      }
    }
  }
});

test('a finger along the way finishes, wobbling, with detours and quick swipes', () => {
  for (const band of Object.keys(BANDS)) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const m = makeMaze(band, seed);
      const rand = rng(seed);
      const t = newTrace(m);
      let skipped = false;
      for (let i = 1; i < m.way.length && !t.done; i++) {
        const c = m.way[i];
        // a wobble: a step towards a closed neighbour (through a wall) changes nothing
        const tip = t.path[t.path.length - 1];
        const blocked = [tip - 1, tip + 1, tip - m.cols, tip + m.cols].filter((x) => x >= 0 && x < m.cols * m.rows && !linked(m, tip, x) && Math.abs((x % m.cols) - (tip % m.cols)) <= 1 && !t.path.includes(x));
        if (blocked.length && rand() < 0.3) {
          const before = t.path.join();
          assert.equal(follow(m, t, blocked[0]), 'wall');
          assert.equal(t.path.join(), before);
        }
        // a detour into a side corridor and back again
        const side = neighbours(m, tip).filter((x) => !m.way.includes(x));
        if (side.length && rand() < 0.3) {
          assert.equal(follow(m, t, side[0]), 'grow');
          assert.equal(follow(m, t, tip), 'back');
        }
        // a quick swipe skips a cell now and then (one at a time: JUMP is 2)
        if (!skipped && rand() < 0.25 && i + 1 < m.way.length) {
          skipped = true;
          continue;
        }
        skipped = false;
        follow(m, t, c);
      }
      if (!t.done) follow(m, t, m.goal);
      assert.ok(t.done, `${band} ${seed}: not finished`);
      assert.deepEqual(t.path, m.way, `${band} ${seed}: the line is the way`);
    }
  }
});

test('a jump through a wall or further than JUMP draws nothing', () => {
  const m = makeMaze('8-10', 5);
  const t = newTrace(m);
  const far = m.way[JUMP + 2];
  assert.equal(follow(m, t, far), 'wall');
  assert.deepEqual(t.path, [m.start]);
  assert.equal(follow(m, t, m.way[JUMP]), 'grow');
  assert.deepEqual(t.path, m.way.slice(0, JUMP + 1));
});

test('a finger near the edge of its cell keeps it (no flicker on a wall)', () => {
  const m = makeMaze('6-7', 3);
  assert.equal(cellAt(m, 0.5, 0.5), 0);
  assert.equal(cellAt(m, 1.1, 0.5, 0), 0, 'just over the line, sticky');
  assert.equal(cellAt(m, 1.5, 0.5, 0), 1, 'well into the next cell');
  assert.equal(cellAt(m, -0.2, 0.5), -1);
});

test('cutting a corner over the line does not rub it out; a finger back in the middle of a cell does', () => {
  const m = makeMaze('6-7', 3);
  const t = newTrace(m);
  for (const c of m.way.slice(1, 4)) follow(m, t, c);
  const prev = t.path[t.path.length - 2];
  const [r, k] = [Math.floor(prev / m.cols), prev % m.cols];
  // near the edge of the cell before: the line stays
  assert.equal(fingerCell(m, t, k + 0.5 + BACK_NEAR + 0.05, r + 0.5), t.path[t.path.length - 1]);
  // in its middle: back to there
  assert.equal(fingerCell(m, t, k + 0.5, r + 0.5), prev);
});
