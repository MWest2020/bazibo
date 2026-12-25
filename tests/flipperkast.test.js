import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  W, H, STEP, AGES, AGE_IDS, TABLES, XL, XR, LANE_X, XC, ARCH, WALL_T, PIVOTS, FLIP_REST, FLIP_UP, LANE_GUIDE, GATE,
  PLUNGER_TOP, LANE_CX, DRAIN_Y, BAND, BAND_TOP, cleanAge, tableOf, goalCount, starsFor, buildTable, flipperLine, newGame,
  step, substeps, litCount, allLit, outside, launchSpeed, botInput, rng, fitTable, toScreen, toTable, sideOfTouch, KEYS,
  pickLayout, swimAt, saverOn, HOLD_TIME, KICKBACK_Y, HELD_DROP,
} from '../web/games/flipperkast/rules.js';
import { meta } from '../web/games/flipperkast/meta.js';
import { tileSvg, ageArt, howSvg, PALETTES, INK } from '../web/games/flipperkast/art.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/flipperkast/strings.js';

// Flipperkast / Pinball (Mark's chat of 24 Dec 2026: "en een flipperkast als actiespelletje in bazibo";
// docs/games/flipperkast.md): the ages and the free part, the tables, the physics (never through a flipper or a wall at
// the top speeds, at 60 and at 30 frames a second), the spring, the ball saver, the goal and the stars, the screen.

// a seeded random for every step the tests take (the nudge, the slingshots' turn, the hole's pop): the same every run
const TR = rng(2026);

/** Play `seconds` of a game with a frame driver of `fps` (the screen's loop: input sampled once a frame). */
function playFrames(st, fps, seconds, inputAt, rand, check) {
  let acc = 0;
  const frames = Math.round(seconds * fps);
  for (let f = 0; f < frames && st.phase !== 'done'; f++) {
    acc += 1 / fps;
    const inp = inputAt(st);
    let n = 0;
    while (acc >= STEP - 1e-9 && n < 12 && st.phase !== 'done') {
      const ev = step(st, inp, rand);
      if (check) check(st, ev);
      acc -= STEP;
      n++;
    }
  }
}

/** The signed distance of a point from the flipper's axis (positive: the side the ball plays on, above it). */
function aboveAxis(L, x, y) {
  const dx = L.q.x - L.p.x;
  const dy = L.q.y - L.p.y;
  const len = Math.hypot(dx, dy);
  const t = ((x - L.p.x) * dx + (y - L.p.y) * dy) / (len * len);
  // the normal that points up the screen
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  return { t, d: (x - L.p.x) * nx + (y - L.p.y) * ny };
}

/** The shortest distance between two segments (no crossing assumed: then it is 0). */
function segDist(ax, ay, bx, by, cx, cy, dx, dy) {
  const cross = (ux, uy, vx, vy) => ux * vy - uy * vx;
  const d1 = cross(bx - ax, by - ay, cx - ax, cy - ay);
  const d2 = cross(bx - ax, by - ay, dx - ax, dy - ay);
  const d3 = cross(dx - cx, dy - cy, ax - cx, ay - cy);
  const d4 = cross(dx - cx, dy - cy, bx - cx, by - cy);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  const pt = (px, py, qx, qy, rx, ry) => {
    const ex = rx - qx;
    const ey = ry - qy;
    const t = Math.max(0, Math.min(1, ((px - qx) * ex + (py - qy) * ey) / (ex * ex + ey * ey || 1)));
    return Math.hypot(px - qx - ex * t, py - qy - ey * t);
  };
  return Math.min(pt(ax, ay, cx, cy, dx, dy), pt(bx, by, cx, cy, dx, dy), pt(cx, cy, ax, ay, bx, by), pt(dx, dy, ax, ay, bx, by));
}

/**
 * Did the ball go through flipper `side` in the last step? Its centre may never be inside the flipper's body, and its
 * way from (px, py) may never cross the flipper's axis (a tunnel); going round the tip is no tunnel.
 */
function throughFlipper(st, side, px, py, label) {
  const L = flipperLine(st.age, side, st.flippers[side].a);
  const ex = L.q.x - L.p.x;
  const ey = L.q.y - L.p.y;
  const t = Math.max(0, Math.min(1, ((st.ball.x - L.p.x) * ex + (st.ball.y - L.p.y) * ey) / (ex * ex + ey * ey)));
  const inside = Math.hypot(st.ball.x - L.p.x - ex * t, st.ball.y - L.p.y - ey * t) < L.r0 + (L.r1 - L.r0) * t;
  assert.ok(!inside, `${label}: the ball's centre is inside the flipper`);
  assert.ok(segDist(px, py, st.ball.x, st.ball.y, L.p.x, L.p.y, L.q.x, L.q.y) > 0, `${label}: the ball crossed the flipper`);
}

/** A ball shot hard up one side along the round top (a loop). */
function loopShot(st, side) {
  const R = AGES[st.age].R;
  st.phase = 'play';
  st.gate = true;
  st.orbit = null;
  st.hole.cool = st.time + 5;
  const x = side === 'left' ? XL + WALL_T + R + 10 : LANE_X - WALL_T - R - 10;
  st.ball = { x, y: ARCH.cy + 40, vx: 0, vy: -AGES[st.age].vmax };
}

/** Can a ball fly straight from (x0, y0) to (x1, y1) without touching a wall or a round thing? */
function clearPath(st, x0, y0, x1, y1) {
  const R = AGES[st.age].R;
  for (const s of st.geo.segs) if (segDist(x0, y0, x1, y1, s.a[0], s.a[1], s.b[0], s.b[1]) < R + s.t + 1) return false;
  for (const c of st.geo.circles) if (segDist(x0, y0, x1, y1, c.x, c.y, c.x, c.y) < R + c.r + 1) return false;
  return !outside({ ball: { x: x0, y: y0 } });
}

test('ages and the free part: the garden (3-5) free, the sea (6-7) and space (8-10) with the full version', () => {
  assert.deepEqual(AGE_IDS, ['a3', 'a6', 'a8']);
  assert.deepEqual(AGE_IDS.map(tableOf), ['tuin', 'zee', 'ruimte']);
  assert.equal(meta.id, 'flipperkast');
  assert.equal(meta.group, 'action');
  assert.equal(meta.isLocked({ age: 'a3' }, false), false);
  assert.equal(meta.isLocked({ age: 'a6' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, false), true);
  for (const age of AGE_IDS) assert.equal(meta.isLocked({ age }, true), false);
  assert.equal(cleanAge('x'), 'a3');
  assert.deepEqual(AGE_IDS.map((a) => goalCount(a)), [3, 6, 7]);
  // once a table was finished, the sea and space ask a second loop (something new on a replay)
  assert.deepEqual(AGE_IDS.map((a) => goalCount(a, 1)), [3, 7, 8]);
  assert.equal(newGame('a8', 1, -1, 2).lit.loops.length, 2);
});

test('the ages: 3-5 the most forgiving (biggest flippers, slowest ball, the saver always on, no outlanes), 8-10 the quickest', () => {
  const [a3, a6, a8] = AGE_IDS.map((a) => AGES[a]);
  assert.ok(a3.flipLen > a6.flipLen && a6.flipLen > a8.flipLen);
  assert.ok(a3.g < a6.g && a6.g < a8.g);
  assert.ok(a3.vmax < a6.vmax && a6.vmax < a8.vmax);
  assert.ok(a3.R > a6.R && a6.R >= a8.R);
  assert.equal(a3.saver, Infinity);
  assert.ok(a6.saver > a8.saver && a8.saver > 0);
  assert.equal(a3.outlanes, false);
  assert.equal(a6.outlanes, false);
  assert.equal(a8.outlanes, true);
  // 3-5: the flippers' tips at rest are too close for the ball to fall between them (it waits in the V)
  const L = flipperLine('a3', 'left', FLIP_REST);
  const R = flipperLine('a3', 'right', FLIP_REST);
  assert.ok(R.q.x - L.q.x - 2 * L.r1 < 2 * a3.R, 'the garden: the ball waits between the flippers at rest');
  // older ages: it can run out between them
  for (const age of ['a6', 'a8']) {
    const l = flipperLine(age, 'left', FLIP_REST);
    const r = flipperLine(age, 'right', FLIP_REST);
    assert.ok(r.q.x - l.q.x - 2 * l.r1 > 2 * AGES[age].R, `${age}: a gap between the flippers`);
  }
});

test('one pace per age: gravity and the top speed never change as a game goes on, the ball never goes faster', () => {
  for (const age of AGE_IDS) {
    const st = newGame(age, 3);
    const rand = rng(11);
    const me = {};
    const cfg = { ...AGES[age] };
    let top = 0;
    playFrames(st, 60, 120, (s) => botInput(s, me, rand), rand, (s) => {
      top = Math.max(top, Math.hypot(s.ball.vx, s.ball.vy));
    });
    assert.deepEqual({ ...AGES[age] }, cfg);
    assert.ok(top <= AGES[age].vmax + 1e-6, `${age}: ${top.toFixed(0)} over ${AGES[age].vmax}`);
  }
  assert.ok(Object.isFrozen(AGES) && AGE_IDS.every((a) => Object.isFrozen(AGES[a])));
});

test('the tables: every layout inside the field, nothing overlapping, no pocket a ball could stick in, the hole clear', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    const tb = TABLES[cfg.table];
    assert.equal(tb.layouts.length, 3, `${age}: three layouts of stars`);
    assert.ok(tb.layouts.every((l) => l.length === tb.layouts[0].length), `${age}: as many stars in every layout`);
    for (let L = 0; L < tb.layouts.length; L++) {
      const geo = buildTable(age, L);
      const sw = tb.swim;
      // the swimming star at both ends of its way and in the middle
      const swim = sw ? [-1, 0, 1].map((k) => ['fish', XC + k * sw.reach, sw.y, sw.r]) : [];
      const round = [...tb.bumpers.map((x) => ['bumper', ...x]), ...tb.layouts[L].map((x) => ['star', ...x]), ...swim];
      for (const [kind, x, y, r] of round) {
        const label = `${age} layout ${L} ${kind} at ${x},${y}`;
        assert.ok(x - r > XL + WALL_T && x + r < LANE_X - WALL_T, `${label}: inside the side walls`);
        assert.ok(Math.hypot(x - ARCH.cx, y - ARCH.cy) + r < ARCH.r - WALL_T || y > ARCH.cy, `${label}: under the arch`);
        assert.ok(y + r < PIVOTS.left.y - 60, `${label}: well above the flippers`);
        // against every wall: far enough for the ball to pass between
        for (const s2 of geo.segs) {
          const dx = s2.b[0] - s2.a[0];
          const dy = s2.b[1] - s2.a[1];
          const t = Math.max(0, Math.min(1, ((x - s2.a[0]) * dx + (y - s2.a[1]) * dy) / (dx * dx + dy * dy)));
          const gap = Math.hypot(x - (s2.a[0] + dx * t), y - (s2.a[1] + dy * t)) - r - s2.t;
          assert.ok(gap > 2 * cfg.R + 4, `${label}: a gap of ${gap.toFixed(0)} to ${s2.id} (a ball of ${cfg.R} could stick)`);
        }
        for (const p of geo.circles.filter((c) => c.kind === 'post')) {
          assert.ok(Math.hypot(x - p.x, y - p.y) - r - p.r > 2 * cfg.R + 4, `${label}: too close to a post`);
        }
        // the hole: never under or next to anything round (it must stay reachable, and look like its own thing)
        const [hx, hy, hr] = tb.hole;
        assert.ok(Math.hypot(x - hx, y - hy) - r - hr > cfg.R + 8, `${label}: too close to the hole`);
      }
      // round things apart from each other by more than a ball, so no ball can rest between two of them
      for (let i = 0; i < round.length; i++) {
        for (let j = i + 1; j < round.length; j++) {
          const [k1, x1, y1, r1] = round[i];
          const [k2, x2, y2, r2] = round[j];
          if (k1 === 'fish' && k2 === 'fish') continue; // the same fish at two moments
          assert.ok(Math.hypot(x1 - x2, y1 - y2) - r1 - r2 > 2 * cfg.R + 4, `${age} layout ${L}: ${round[i]} and ${round[j]} too close`);
        }
      }
    }
    // the lanes (space): wider than the ball, under the arch with room to roll over the guides
    for (const [x0, x1] of tb.lanes) {
      assert.ok(x1 - x0 - 2 * LANE_GUIDE.t > 2 * cfg.R + 8, `${age}: a lane wide enough`);
      for (const x of [x0, x1]) {
        const archY = ARCH.cy - Math.sqrt(ARCH.r ** 2 - (x - ARCH.cx) ** 2);
        assert.ok(LANE_GUIDE.y0 - LANE_GUIDE.t - (archY + WALL_T) > 2 * cfg.R + 4, `${age}: room over the guide at ${x}`);
      }
    }
  }
});

test('layouts: a new game takes another layout than the last, the seed picks it', () => {
  for (const table of ['tuin', 'zee', 'ruimte']) {
    for (let seed = 0; seed < 30; seed++) {
      for (let avoid = -1; avoid < 3; avoid++) {
        const k = pickLayout(table, seed, avoid);
        assert.ok(k >= 0 && k < 3);
        if (avoid >= 0) assert.notEqual(k, avoid);
      }
    }
    assert.equal(new Set(Array.from({ length: 9 }, (_, i) => pickLayout(table, i))).size, 3);
  }
  const g = newGame('a6', 4, pickLayout('zee', 4));
  assert.notEqual(g.layout, pickLayout('zee', 4));
});

test('the sea: one star swims slowly to and fro, at one pace, and a ball that meets it lights it', () => {
  const sw = TABLES.zee.swim;
  const xs = Array.from({ length: 200 }, (_, i) => swimAt('zee', (i * sw.period) / 200).x);
  assert.ok(Math.abs(Math.min(...xs) - (XC - sw.reach)) < 1 && Math.abs(Math.max(...xs) - (XC + sw.reach)) < 1);
  for (let t = 0; t < 60; t += 0.5) assert.ok(Math.abs(swimAt('zee', t).vx) <= ((2 * Math.PI) / sw.period) * sw.reach + 1e-9);
  assert.equal(swimAt('tuin', 1), null);
  const st = newGame('a6', 1);
  const i = st.lit.stars.length - 1;
  st.phase = 'play';
  st.gate = true;
  const f = swimAt('zee', st.time + STEP);
  st.ball = { x: f.x, y: sw.y - sw.r - AGES.a6.R - 6, vx: 0, vy: 300 };
  for (let k = 0; k < 20 && !st.lit.stars[i]; k++) step(st, {}, TR);
  assert.ok(st.lit.stars[i], "the fish's star lit");
});

test('never through a flipper: a ball at the top speed from every direction, onto a flipper down, up and swinging', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    let shots = 0;
    for (const side of ['left', 'right']) {
      for (const mode of ['rest', 'up', 'swing']) {
        for (let k = 0; k <= 10; k++) {
          for (let a = -60; a <= 60; a += 15) {
            const st = newGame(age, 1);
            st.phase = 'play';
            st.gate = true;
            const f = st.flippers[side];
            f.a = mode === 'up' ? FLIP_UP : FLIP_REST;
            const L0 = flipperLine(age, side, f.a);
            const tt = 0.05 + (0.9 * k) / 10;
            const cx = L0.p.x + (L0.q.x - L0.p.x) * tt;
            const cy = L0.p.y + (L0.q.y - L0.p.y) * tt;
            // the ball starts above the flipper and flies at it at the top speed
            const ang = ((90 + a) * Math.PI) / 180;
            st.ball = { x: cx - Math.cos(ang) * 60, y: cy - Math.sin(ang) * 60 - cfg.R - 20, vx: Math.cos(ang) * cfg.vmax, vy: Math.sin(ang) * cfg.vmax };
            // only a shot from the field: its way to the flipper crosses no wall (a start behind the slope is no shot)
            if (!clearPath(st, st.ball.x, st.ball.y, cx, cy - cfg.R)) continue;
            const input = { [side]: mode !== 'rest' };
            for (let i = 0; i < 40 && st.phase === 'play'; i++) {
              const px = st.ball.x;
              const py = st.ball.y;
              step(st, input, TR);
              throughFlipper(st, side, px, py, `${age} ${side} ${mode} k${k} a${a}`);
            }
            shots++;
          }
        }
      }
    }
    assert.ok(shots > 400);
  }
});

test('a swinging flipper never passes through a ball lying on it or rolling down it fast', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    for (const side of ['left', 'right']) {
      for (let k = 0; k <= 12; k++) {
        for (const v of [0, cfg.vmax / 2, cfg.vmax]) {
          const st = newGame(age, 1);
          st.phase = 'play';
          st.gate = true;
          const L0 = flipperLine(age, side, FLIP_REST);
          const tt = 0.1 + (0.85 * k) / 12;
          const up = aboveAxis(L0, L0.p.x, L0.p.y - 100);
          void up;
          // just above the flipper, moving down along it towards the tip
          const dx = (L0.q.x - L0.p.x) / Math.hypot(L0.q.x - L0.p.x, L0.q.y - L0.p.y);
          const dy = (L0.q.y - L0.p.y) / Math.hypot(L0.q.x - L0.p.x, L0.q.y - L0.p.y);
          const nx = dy * (side === 'left' ? 1 : -1);
          const ny = -Math.abs(dx);
          const r = L0.r0 + (L0.r1 - L0.r0) * tt;
          st.ball = { x: L0.p.x + (L0.q.x - L0.p.x) * tt + nx * (cfg.R + r + 1), y: L0.p.y + (L0.q.y - L0.p.y) * tt + ny * (cfg.R + r + 1), vx: dx * v, vy: dy * v };
          for (let i = 0; i < 30 && st.phase === 'play'; i++) {
            const px = st.ball.x;
            const py = st.ball.y;
            step(st, { [side]: true }, TR);
            throughFlipper(st, side, px, py, `${age} ${side} k${k} v${v}`);
            const L = flipperLine(age, side, st.flippers[side].a);
            const { t, d } = aboveAxis(L, st.ball.x, st.ball.y);
            if (t > 0.05 && t < 0.95) assert.ok(d > 0, `${age} ${side} k${k} v${v}: under the flipper (${d.toFixed(1)})`);
          }
        }
      }
    }
  }
});

test('never through a wall: the top speed into the side walls, the arch, the lane wall and the slingshots', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    const geo = buildTable(age);
    const walls = geo.segs.filter((s) => s.kind !== 'guide');
    for (const s of walls) {
      const mx = (s.a[0] + s.b[0]) / 2;
      const my = (s.a[1] + s.b[1]) / 2;
      if (my > H) continue;
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      let nx = -(s.b[1] - s.a[1]) / len;
      let ny = (s.b[0] - s.a[0]) / len;
      // the side towards the field's middle
      if ((XC - mx) * nx + (500 - my) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      for (const a of [-50, -25, 0, 25, 50]) {
        const st = newGame(age, 2);
        st.phase = 'play';
        st.gate = true;
        const c = Math.cos((a * Math.PI) / 180);
        const sn = Math.sin((a * Math.PI) / 180);
        const vx = -(nx * c - ny * sn);
        const vy = -(nx * sn + ny * c);
        st.ball = { x: mx + nx * (cfg.R + 40), y: my + ny * (cfg.R + 40), vx: vx * cfg.vmax, vy: vy * cfg.vmax };
        if (outside(st)) continue; // (a point of the lane side of the inner wall)
        for (let i = 0; i < 20 && st.phase === 'play'; i++) {
          step(st, {}, TR);
          const d = (st.ball.x - mx) * nx + (st.ball.y - my) * ny;
          const along = Math.abs((st.ball.x - mx) * ny - (st.ball.y - my) * nx);
          if (along < len / 2) assert.ok(d > 0, `${age} ${s.id} a${a}: through the wall (${d.toFixed(1)})`);
          assert.equal(st.resets, 0, `${age} ${s.id}: the ball left the table`);
        }
      }
    }
  }
});

test('substeps: the ball and a swinging tip never close in by more than a share of the ball in one look', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    const st = newGame(age, 1);
    st.ball.vx = cfg.vmax;
    st.flippers.left.w = cfg.omega;
    const n = substeps(st);
    const tip = cfg.omega * (cfg.flipLen + cfg.flipR[1]);
    assert.ok(((cfg.vmax + tip) * STEP) / n <= cfg.R * 0.35 + 1e-9, `${age}: ${n} substeps`);
    assert.ok(n <= 16, `${age}: ${n} substeps stay cheap`);
  }
});

test('long games at 60 and at 30 frames a second: the ball never leaves the table and never gets stuck', () => {
  for (const age of AGE_IDS) {
    for (const fps of [60, 30]) {
      for (let seed = 1; seed <= 6; seed++) {
        const st = newGame(age, seed);
        const rand = rng(seed * 31 + fps);
        // a child who taps at random, and now and then holds a flipper long
        const me = { next: 0, left: 0, right: 0 };
        let still = 0;
        let maxStill = 0;
        playFrames(
          st,
          fps,
          90,
          (s) => {
            if (s.phase === 'ready') return { pull: rand() < 0.97 };
            for (const side of ['left', 'right']) if (me[side] > 0) me[side] -= 1 / fps;
            if (rand() < 2 / fps) me[rand() < 0.5 ? 'left' : 'right'] = rand() < 0.2 ? 1.5 : 0.15;
            return { left: me.left > 0, right: me.right > 0 };
          },
          rand,
          (s) => {
            assert.ok(!outside(s), `${age} ${fps} fps seed ${seed}: the ball is outside at ${s.ball.x.toFixed(0)},${s.ball.y.toFixed(0)}`);
            if (s.phase === 'play' && Math.hypot(s.ball.vx, s.ball.vy) < 5 && !s.onFlipper) still += STEP;
            else still = 0;
            maxStill = Math.max(maxStill, still);
          },
        );
        assert.equal(st.resets, 0, `${age} ${fps} fps seed ${seed}: put back ${st.resets} times`);
        assert.ok(maxStill < 3, `${age} ${fps} fps seed ${seed}: lay still ${maxStill.toFixed(1)} s off a flipper`);
      }
    }
  }
});

test('the spring: a tap and a full pull, and everything between, reach the field; a held right half pulls longer', () => {
  for (const age of AGE_IDS) {
    for (const hold of [0, 1, 5, 20, 40, 60, 96, 200]) {
      const st = newGame(age, 1);
      assert.equal(st.phase, 'ready');
      assert.equal(st.ball.x, LANE_CX);
      for (let i = 0; i < hold; i++) step(st, { pull: true }, TR);
      if (hold) assert.ok(st.pull > 0 && st.ball.y > PLUNGER_TOP - AGES[age].R, 'the ball goes down with the spring');
      const ev = step(st, {}, TR);
      if (!hold) {
        // nothing held: nothing happens
        assert.equal(st.phase, 'ready');
        continue;
      }
      assert.ok(ev.some((e) => e.kind === 'launch'));
      let gate = false;
      for (let i = 0; i < 400 && !gate; i++) {
        step(st, {}, TR);
        gate = st.gate;
      }
      assert.ok(gate, `${age}: held ${hold} steps, the ball reached the field`);
    }
    assert.ok(launchSpeed(age, 1) > launchSpeed(age, 0));
  }
});

test('the ball saver: 3-5 never loses a ball; 6-7 and 8-10 get it back in the first seconds, later it counts as an extra try', () => {
  const drain = (st, at) => {
    st.phase = 'play';
    st.gate = true;
    st.launchedAt = st.time - at;
    st.ball = { x: XC, y: DRAIN_Y - 6, vx: 0, vy: 400 };
    const ev = [];
    for (let i = 0; i < 10; i++) ev.push(...step(st, {}, TR));
    return ev;
  };
  const st3 = newGame('a3', 1);
  for (const at of [1, 30, 600]) assert.ok(drain(st3, at).some((e) => e.kind === 'saved'));
  assert.equal(st3.lost, 0);
  for (const age of ['a6', 'a8']) {
    const st = newGame(age, 1);
    assert.ok(drain(st, 1).some((e) => e.kind === 'saved'));
    assert.equal(st.lost, 0);
    for (let i = 0; i < 200; i++) step(st, {}, TR);
    assert.equal(st.phase, 'ready', 'the next ball waits on the spring');
    assert.ok(drain(st, AGES[age].saver + 1).some((e) => e.kind === 'out'));
    assert.equal(st.lost, 1);
  }
  // after a ball runs out: a short wait, then the next one on the spring (nothing lost from the stars)
  const st = newGame('a6', 1);
  st.lit.stars[0] = true;
  drain(st, 60);
  const ev = [];
  for (let i = 0; i < 120; i++) ev.push(...step(st, {}, TR));
  assert.ok(ev.some((e) => e.kind === 'ball'));
  assert.equal(st.phase, 'ready');
  assert.equal(st.lit.stars[0], true);
  assert.equal(st.balls, 2);
});

test('the goal: every star (and every lane) lit, then the glowing hole; the stars count the balls that ran out, never time', () => {
  assert.deepEqual([0, 2, 4, 5, 8, 9, 14].map(starsFor), [3, 3, 3, 2, 2, 1, 1]);
  for (const age of AGE_IDS) {
    for (let L = 0; L < 3; L++) {
      const st = newGame(age, L);
      assert.equal(st.layout, L);
      const tb = TABLES[st.table];
      assert.equal(litCount(st), 0);
      assert.equal(allLit(st), false);
      const events = [];
      const put = (x, y, vx, vy) => {
        st.phase = 'play';
        st.gate = true;
        st.hole.cool = st.time + 5; // not into the hole on the way
        st.ball = { x, y, vx, vy };
      };
      // hit every star by dropping the ball onto it (the fish where it will be)
      st.lit.stars.forEach((_, i) => {
        for (let k = 0; k < 40 && !st.lit.stars[i]; k++) {
          if (k % 20 === 0) {
            const s2 = tb.layouts[L][i] || [swimAt(st.table, st.time + 0.05).x, tb.swim.y, tb.swim.r];
            put(s2[0], s2[1] - s2[2] - AGES[age].R - 8, 0, 500);
          }
          events.push(...step(st, {}, TR));
        }
        assert.ok(st.lit.stars[i], `${age} layout ${L}: star ${i} lit`);
      });
      tb.lanes.forEach(([x0, x1], i) => {
        put((x0 + x1) / 2, LANE_GUIDE.y0 - 30, 0, 300);
        for (let k = 0; k < 40 && !st.lit.lanes[i]; k++) events.push(...step(st, {}, TR));
        assert.ok(st.lit.lanes[i], `${age}: lane ${i} lit`);
      });
      st.lit.loops.forEach((_, i) => {
        for (let k = 0; k < 3 && !st.lit.loops[i]; k++) {
          loopShot(st, k % 2 ? 'right' : 'left');
          for (let j = 0; j < 160 && !st.lit.loops[i]; j++) events.push(...step(st, {}, TR));
        }
        assert.ok(st.lit.loops[i], `${age}: loop ${i} lit`);
      });
      assert.equal(st.finale, true, 'every star shines: the hole glows');
      assert.ok(events.some((e) => e.kind === 'finale'));
      assert.notEqual(st.phase, 'done', 'not done before the last shot');
      // the last shot: a ball rolling by the hole is drawn in
      const [hx, hy, hr] = tb.hole;
      st.hole.cool = 0;
      st.ball = { x: hx + hr + 40, y: hy - 10, vx: -120, vy: 0 };
      for (let k = 0; k < 240 && st.phase !== 'done'; k++) events.push(...step(st, {}, TR));
      assert.equal(st.phase, 'done');
      const all = events.find((e) => e.kind === 'all');
      assert.ok(all && all.stars === 3);
      // done: nothing moves any more
      assert.deepEqual(step(st, { left: true }, TR), []);
    }
  }
});

test('the hole: before the last shot it keeps the ball a moment and pops it out again, up and away', () => {
  for (const age of AGE_IDS) {
    const st = newGame(age, 1);
    const [hx, hy] = TABLES[st.table].hole;
    st.phase = 'play';
    st.gate = true;
    st.ball = { x: hx, y: hy - 20, vx: 0, vy: 100 };
    const ev = [];
    for (let k = 0; k < 10 && st.phase === 'play'; k++) ev.push(...step(st, {}, TR));
    assert.equal(st.phase, 'hole');
    assert.ok(ev.some((e) => e.kind === 'hole'));
    for (let k = 0; k < Math.ceil(HOLD_TIME / STEP) + 2; k++) ev.push(...step(st, {}, TR));
    assert.equal(st.phase, 'play');
    assert.ok(ev.some((e) => e.kind === 'pop'));
    assert.ok(st.ball.vy < -300, 'popped up');
    // not straight back in
    for (let k = 0; k < 60; k++) step(st, {}, TR);
    assert.notEqual(st.phase, 'hole');
  }
});

test('the lanes (space): a dark lane lights when the ball rolls through; a flip moves the lit ones round; the hole lines up a dark one', () => {
  const st = newGame('a8', 1);
  st.phase = 'play';
  st.gate = true;
  const [x0, x1] = TABLES.ruimte.lanes[2];
  const lit = [];
  st.ball = { x: (x0 + x1) / 2, y: LANE_GUIDE.y0 - 30, vx: 0, vy: 300 };
  for (let k = 0; k < 30; k++) for (const e of step(st, {}, TR)) if (e.kind === 'lane') lit.push(e.i);
  assert.deepEqual(lit, [2]);
  // through it again: nothing new
  st.time += 1;
  st.ball = { x: (x0 + x1) / 2, y: LANE_GUIDE.y0 - 30, vx: 0, vy: 300 };
  for (let k = 0; k < 30; k++) for (const e of step(st, {}, TR)) if (e.kind === 'lane') lit.push(e.i);
  assert.deepEqual(lit, [2]);
  // a left flip moves the lit lane one to the left, a right flip one to the right
  st.ball = { x: XC, y: 500, vx: 0, vy: 0 };
  step(st, { left: true }, TR);
  assert.deepEqual(st.lit.lanes, [false, true, false]);
  step(st, {}, TR);
  step(st, { right: true }, TR);
  assert.deepEqual(st.lit.lanes, [false, false, true]);
  // the hole turns the middle lane dark before it pops the ball up through it
  st.lit.lanes = [false, true, false];
  const [hx, hy] = TABLES.ruimte.hole;
  st.ball = { x: hx, y: hy - 10, vx: 0, vy: 50 };
  const rand = rng(5);
  let popped = false;
  for (let k = 0; k < 140 && !(popped && st.lit.lanes[1]); k++) for (const e of step(st, {}, rand)) if (e.kind === 'pop') popped = true;
  assert.ok(popped && st.lit.lanes[1], `the pop went up through the middle lane: ${st.lit.lanes}`);
  assert.ok(st.lit.lanes.filter(Boolean).length >= 2, `the pop lit another lane: ${st.lit.lanes}`);
  // all lit: flips move nothing
  st.lit.lanes = [true, true, true];
  step(st, {}, TR);
  step(st, { left: true }, TR);
  assert.deepEqual(st.lit.lanes, [true, true, true]);
});

test('loops: up one side and over the round top is a loop (a goal on the sea and on space, a toy in the garden); a launch is none', () => {
  for (const age of AGE_IDS) {
    for (const side of ['left', 'right']) {
      const st = newGame(age, 1);
      loopShot(st, side);
      const ev = [];
      for (let k = 0; k < 160; k++) ev.push(...step(st, {}, TR));
      const loop = ev.find((e) => e.kind === 'loop');
      assert.ok(loop && loop.side === side, `${age} ${side}: a loop`);
      assert.equal(loop.first, TABLES[st.table].loops.length > 0, `${age}: counts only where loops are goals`);
    }
    // a launch from the spring runs along the round top too, but it is no loop
    const st = newGame(age, 1);
    for (let k = 0; k < 90; k++) step(st, { pull: true }, TR);
    const ev = [];
    ev.push(...step(st, {}, TR));
    // the ride from the spring over the top and down the far side (about a second)
    let top = false;
    for (let k = 0; k < 360 && !(top && st.ball.y > ARCH.cy + 60); k++) {
      ev.push(...step(st, {}, TR));
      if (st.ball.y < 200) top = true;
    }
    assert.ok(top, `${age}: the launch went over the top`);
    assert.ok(!ev.some((e) => e.kind === 'loop'), `${age}: a launch is no loop`);
  }
  assert.deepEqual(TABLES.tuin.loops, []);
});

test('3-5: a ball lying on a flipper held up (palms on the screen) is let go: the flipper drops, the ball rolls into the V', () => {
  const st = newGame('a3', 1);
  st.phase = 'play';
  st.gate = true;
  st.ball = { x: 175, y: 790, vx: 0, vy: 0 };
  for (let k = 0; k < Math.ceil((HELD_DROP + 1.5) / STEP); k++) step(st, { left: true, right: true }, TR);
  assert.equal(st.flippers.left.a, FLIP_REST, 'the left flipper dropped');
  assert.equal(st.phase, 'play', 'and the ball is still in play (the V holds it)');
  // lifting the finger and tapping again flips it
  step(st, {}, TR);
  step(st, { left: true }, TR);
  assert.ok(st.flippers.left.a < FLIP_REST);
});

test('the kickbacks (space): an outlane sends one ball back up per ball, then the next ball has them again', () => {
  const st = newGame('a8', 1);
  st.phase = 'play';
  st.gate = true;
  st.launchedAt = -100; // no ball saver
  st.ball = { x: 48, y: KICKBACK_Y - 5, vx: 0, vy: 400 };
  const ev = [];
  for (let k = 0; k < 5; k++) ev.push(...step(st, {}, TR));
  assert.ok(ev.some((e) => e.kind === 'kickback' && e.side === 'left'));
  assert.ok(st.ball.vy < 0);
  assert.equal(st.kickback.left, false);
  st.ball = { x: 48, y: KICKBACK_Y - 5, vx: 0, vy: 400 };
  for (let k = 0; k < 30; k++) ev.push(...step(st, {}, TR));
  assert.ok(ev.some((e) => e.kind === 'out'));
  for (let k = 0; k < 200; k++) step(st, {}, TR);
  assert.deepEqual(st.kickback, { left: true, right: true });
  assert.equal(newGame('a3', 1).kickback.left, true);
  assert.equal(saverOn(newGame('a3', 1)), true);
});

test('a ball lying still off the flippers gets a soft nudge; one lying on a flipper waits for the child', () => {
  const st = newGame('a6', 1);
  st.phase = 'play';
  st.gate = true;
  // held still on a ledge that is not there: put it on top of a star and keep it from moving
  const [x, y, r] = TABLES.zee.layouts[st.layout][0];
  st.ball = { x, y: y - r - AGES.a6.R + 0.5, vx: 0, vy: 0 };
  let nudge = false;
  for (let i = 0; i < 400 && !nudge; i++) {
    st.ball.vx = 0;
    st.ball.vy = 0;
    st.ball.x = x;
    st.ball.y = y - r - AGES.a6.R + 0.5;
    nudge = step(st, {}, TR).some((e) => e.kind === 'nudge');
  }
  assert.ok(nudge, 'nudged');
  // 3-5: a ball in the V between the flippers at rest stays there until a flipper moves
  const g = newGame('a3', 1);
  g.phase = 'play';
  g.gate = true;
  g.ball = { x: XC, y: 820, vx: 0, vy: 0 };
  const ev = [];
  for (let i = 0; i < 6 * 120; i++) ev.push(...step(g, {}, TR));
  assert.equal(g.phase, 'play', 'the ball waits in the V');
  assert.ok(g.onFlipper);
  assert.ok(!ev.some((e) => e.kind === 'nudge' || e.kind === 'saved'));
  // a tap: off it goes
  for (let i = 0; i < 20; i++) step(g, { left: true }, TR);
  for (let i = 0; i < 30; i++) step(g, {}, TR);
  assert.ok(g.ball.y < 780, `up it went (${g.ball.y.toFixed(0)})`);
});

test('the screen: the table fits a phone and a tablet both ways; each half of the screen is a flipper; the keys', () => {
  for (const [w, h] of [[390, 844], [360, 640], [768, 1024], [1180, 820], [1920, 1080]]) {
    const f = fitTable(w, h);
    const tl = toScreen(f, -BAND, -BAND_TOP);
    const br = toScreen(f, W + BAND, H + BAND);
    assert.ok(tl.x >= -0.5 && tl.y >= -0.5 && br.x <= w + 0.5 && br.y <= h + 0.5, `${w}x${h}`);
    const back = toTable(f, br.x, br.y);
    assert.ok(Math.abs(back.x - (W + BAND)) < 1e-6 && Math.abs(back.y - (H + BAND)) < 1e-6);
    assert.equal(sideOfTouch(w, 1), 'left');
    assert.equal(sideOfTouch(w, w - 1), 'right');
    // the ball and the flippers stay big enough to see on a phone
    if (w === 390) {
      assert.ok(2 * AGES.a8.R * f.s >= 20, `the ball ${2 * AGES.a8.R * f.s} px`);
      assert.ok(AGES.a8.flipLen * f.s >= 58);
    }
  }
  assert.equal(KEYS.ArrowLeft, 'left');
  assert.equal(KEYS.ArrowRight, 'right');
  assert.equal(KEYS[' '], 'pull');
  assert.equal(PALETTES.tuin.field.length, 7);
  assert.ok(XR > LANE_X && GATE.a[0] === XR && GATE.b[0] === LANE_X);
});

test('the pictures: our own, no ids, url(#), use, style or text; hidden from screen readers', () => {
  const svgs = [tileSvg(), ...AGE_IDS.map(ageArt), ...AGE_IDS.map(howSvg)];
  for (const s of svgs) {
    assert.match(s, /^<svg [^>]*aria-hidden="true"/);
    assert.match(s, /viewBox="/);
    assert.doesNotMatch(s, /\sid=|url\(#|<use|style=|<text|<image|href=/);
  }
  assert.ok(tileSvg().length < 6000);
  assert.equal(typeof INK, 'string');
});

test('the strings: eight languages, every key in each, no placeholder with a suffix or case ending', () => {
  const all = allStrings();
  const keys = Object.keys(all.nl).filter((k) => k.startsWith('flipperkast.') || k === 'games.flipperkast');
  assert.ok(keys.length > 30);
  for (const lang of ['en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) {
    for (const k of keys) {
      assert.ok(all[lang][k], `${lang}: ${k}`);
      const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
      assert.equal(ph(all[lang][k]), ph(all.nl[k]), `${lang}: ${k} has the same placeholders`);
      assert.doesNotMatch(all[lang][k], /\}[\p{L}'’]/u, `${lang}: ${k}: nothing glued after a placeholder`);
    }
  }
  // never "lost" or "fout" in words
  for (const k of keys) assert.doesNotMatch(all.nl[k], /\b(fout|verloren|kwijt|game over)\b/i, k);
  assert.doesNotMatch(all.en['flipperkast.out'], /lost|wrong/i);
});

test('the game page names its own look: no real machine, its own sounds, nothing sent', () => {
  const src = readFileSync(new URL('../web/games/flipperkast/flipperkast.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|navigator\.sendBeacon/);
  assert.doesNotMatch(src, /speechSynthesis/);
  const rules = readFileSync(new URL('../web/games/flipperkast/rules.js', import.meta.url), 'utf8');
  assert.doesNotMatch(rules, /document\.|window\./, 'rules.js is pure');
});
