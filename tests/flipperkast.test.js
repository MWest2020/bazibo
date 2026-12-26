import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  W, H, STEP, AGES, AGE_IDS, TABLES, XL, XR, LANE_X, XC, ARCH, WALL_T, PIVOTS, FLIP_REST, FLIP_UP, LANE_GUIDE, GATE,
  PLUNGER_TOP, LANE_CX, DRAIN_Y, BAND, BAND_TOP, cleanAge, tableOf, goalCount, starsFor, buildTable, flipperLine, newGame,
  step, substeps, litCount, allLit, outside, launchSpeed, botInput, rng, fitTable, toScreen, toTable, sideOfTouch, KEYS,
  pickLayout, pickSetup, setupCode, layoutStars, starsOf, swimAt, saverOn, HOLD_TIME, KICKBACK_Y, HELD_DROP, lowerSide, SLING,
  SLING_OPEN, rampPath, rampAt, rampExit, goalsOf, ballsOf, SKILL_RANGE, archAt, TAP_POWER, PULL_FULL, GIFT_TIME, jackpotFor,
  helpOn, HELP_WAIT, OUT_GUIDE_X, RAMP_ARROW, SKILL_SHOWN, MODES, BALLS, cleanMode, HOLE_REARM, SKILL_ALWAYS, SKILL_BAND, skillBand, leaveAngle, CHARGE_NEED,
  CHARGE_SPIN, CHARGE_FLY, darkGoals, SPINNERS, SPINNER_Y,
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

/** A ball shot up into the sea's slide (its mouth, fast). */
function rampShot(st) {
  const rp = TABLES.zee.ramp;
  st.phase = 'play';
  st.gate = true;
  st.hole.cool = st.time + 5;
  const x = (rp.x0 + rp.x1) / 2;
  st.ball = { x: st.mirror ? 2 * XC - x : x, y: rp.y + 30, vx: 0, vy: -rp.v * 2 };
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
  // the garden: 4 stars and the butterfly's visit; the sea: 3 stars, the fish's star, a loop and the slide; space: 3
  // stars, 3 lanes and a loop
  assert.deepEqual(AGE_IDS.map((a) => goalCount(a)), [5, 6, 7]);
  // once a table was finished: the sea asks two rides on the slide, space the jackpot (then two loops, in turn)
  assert.deepEqual(AGE_IDS.map((a) => goalCount(a, 1)), [5, 7, 8]);
  assert.deepEqual(AGE_IDS.map((a) => goalCount(a, 2)), [5, 7, 8]);
  assert.equal(newGame('a6', 1, -1, 1).lit.ramps.length, 2);
  assert.equal(newGame('a8', 1, -1, 1).lit.jackpot.length, 1);
  assert.equal(newGame('a8', 1, -1, 1).lit.loops.length, 1);
  assert.equal(newGame('a8', 1, -1, 2).lit.loops.length, 2);
  assert.equal(newGame('a8', 1, -1, 2).lit.jackpot.length, 0);
  for (const age of AGE_IDS) for (const won of [0, 1, 2, 3]) assert.equal(goalsOf(newGame(age, 5, -1, won)), goalCount(age, won), `${age} won ${won}`);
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

/** Is the point inside the triangle (a slingshot)? */
function inTriangle([px, py], [a, b, c]) {
  const sgn = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const d1 = sgn([px, py], a, b);
  const d2 = sgn([px, py], b, c);
  const d3 = sgn([px, py], c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
const slingsOf = (age) => {
  const t = lowerSide(AGES[age].outlanes).sling;
  return [t, t.map(([x, y]) => [2 * XC - x, y])];
};

test('the tables: every layout (and its mirror) inside the field, nothing overlapping, no pocket a ball could stick in, the hole clear', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    const tb = TABLES[cfg.table];
    assert.ok(tb.layouts.length >= 3, `${age}: three layouts of stars or more`);
    assert.ok(tb.layouts.every((l) => l.length === tb.layouts[0].length), `${age}: as many stars in every layout`);
    for (let L = 0; L < tb.layouts.length; L++) {
      for (const mirrored of [false, true]) {
        const geo = buildTable(age, L, mirrored);
        const sw = tb.swim;
        // the swimming star at both ends of its way and in the middle
        const swim = sw ? [-1, -0.5, 0, 0.5, 1].map((k) => ['fish', XC + k * sw.reach, sw.y, sw.r]) : [];
        const round = [...tb.bumpers.map((x) => ['bumper', ...x]), ...layoutStars(cfg.table, L, mirrored).map((x) => ['star', ...x]), ...swim];
        for (const [kind, x, y, r] of round) {
          const label = `${age} layout ${L}${mirrored ? ' mirrored' : ''} ${kind} at ${x},${y}`;
          assert.ok(x - r > XL + WALL_T && x + r < LANE_X - WALL_T, `${label}: inside the side walls`);
          assert.ok(Math.hypot(x - ARCH.cx, y - ARCH.cy) + r < ARCH.r - WALL_T || y > ARCH.cy, `${label}: under the arch`);
          assert.ok(y + r < PIVOTS.left.y - 60, `${label}: well above the flippers`);
          // against every wall (the slingshots' sides and the inlanes' walls too): far enough for the ball to pass between
          for (const s2 of geo.segs) {
            const dx = s2.b[0] - s2.a[0];
            const dy = s2.b[1] - s2.a[1];
            const t = Math.max(0, Math.min(1, ((x - s2.a[0]) * dx + (y - s2.a[1]) * dy) / (dx * dx + dy * dy)));
            const gap = Math.hypot(x - (s2.a[0] + dx * t), y - (s2.a[1] + dy * t)) - r - s2.t;
            assert.ok(gap > 2 * cfg.R + 4, `${label}: a gap of ${gap.toFixed(0)} to ${s2.id} (a ball of ${cfg.R} could stick)`);
          }
          for (const tri of slingsOf(age)) assert.ok(!inTriangle([x, y], tri), `${label}: inside a slingshot`);
          for (const p of geo.circles.filter((c) => c.kind === 'post')) {
            assert.ok(Math.hypot(x - p.x, y - p.y) - r - p.r > 2 * cfg.R + 4, `${label}: too close to a post`);
          }
          // the hole: never under or next to anything round (it must stay reachable, and look like its own thing)
          const [hx, hy, hr] = tb.hole;
          assert.ok(Math.hypot(x - hx, y - hy) - r - hr > cfg.R + 8, `${label}: too close to the hole`);
          // the sea's slide is drawn over the table: no star (and no bumper) under it, nor under its mouth
          if (tb.ramp && kind === 'star') {
            const near = Math.min(...rampPath(mirrored).map(([px, py]) => Math.hypot(px - x, py - y)));
            assert.ok(near > r + 24, `${label}: under the slide (${near.toFixed(0)})`);
          }
          // the fish (drawn with its tail and body about 1.7 times its star) swims nowhere near the slide or its mouth's arrow
          if (tb.ramp && kind === 'fish') {
            const pts = rampPath(mirrored);
            const near = Math.min(...pts.map(([px, py]) => Math.hypot(px - x, py - y)));
            assert.ok(near > r * 1.7 + 24, `${label}: the fish under the slide (${near.toFixed(0)})`);
            // (the arrow: 18 each way, 9 up and 12 down from its point; the fish's body 1.03 r high)
            assert.ok(y - r * 1.03 > pts[0][1] + RAMP_ARROW + 12 || Math.abs(x - pts[0][0]) > r * 1.7 + 18, `${label}: the fish at the slide's arrow`);
          }
          if (tb.ramp && kind === 'bumper') assert.ok(Math.min(...rampPath(mirrored).map(([px, py]) => Math.hypot(px - x, py - y))) > r + 20, `${label}: under the slide`);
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

test('the inlanes and slingshots: an inlane wider than the ball all the way down, a slingshot clear of the flipper up or down, the drain walls straight down', () => {
  const near = (p, a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
  };
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    const low = lowerSide(cfg.outlanes);
    const [a, b, c] = low.sling;
    assert.deepEqual(low.sling, cfg.outlanes ? [SLING_OPEN.a, SLING_OPEN.b, SLING_OPEN.c] : [SLING.a, SLING.b, SLING.c]);
    // the inlane: between its outer wall and the slingshot's outer side, wider than the ball with room to spare
    for (let k = 0; k <= 40; k++) {
      const p = [a[0] + ((b[0] - a[0]) * k) / 40, a[1] + ((b[1] - a[1]) * k) / 40];
      let d = Infinity;
      for (let i = 0; i + 1 < low.outer.length; i++) d = Math.min(d, near(p, low.outer[i], low.outer[i + 1]));
      assert.ok(d - 2 * WALL_T > 2 * cfg.R + 6, `${age}: the inlane at ${p.map(Math.round)} is ${(d - 2 * WALL_T).toFixed(0)} wide`);
    }
    // its outer wall ends at the flipper's pivot (the ball rolls on onto the flipper, never between them)
    const end = low.outer[low.outer.length - 1];
    assert.ok(Math.hypot(end[0] - PIVOTS.left.x, end[1] - PIVOTS.left.y) < cfg.flipR[0] + WALL_T, `${age}: the inlane ends at the pivot`);
    // the slingshot: clear of the flipper, down or up, by more than a ball (a flip never squeezes a ball against it)
    for (const ang of [FLIP_REST, FLIP_UP, (FLIP_REST + FLIP_UP) / 2]) {
      const L = flipperLine(age, 'left', ang);
      let m = Infinity;
      for (let k = 0; k <= 60; k++) {
        const t = k / 60;
        const p = [L.p.x + (L.q.x - L.p.x) * t, L.p.y + (L.q.y - L.p.y) * t];
        const r = L.r0 + (L.r1 - L.r0) * t;
        for (const [u, v] of [[a, b], [b, c], [c, a]]) m = Math.min(m, near(p, u, v) - r - WALL_T);
      }
      assert.ok(m > 2 * cfg.R + 4, `${age}: the slingshot is ${m.toFixed(0)} from the flipper at ${ang}`);
    }
    // both slingshots stand apart by far more than a ball (the ball falls between them to the flippers)
    assert.ok(2 * XC - 2 * c[0] - 2 * WALL_T > 4 * cfg.R, `${age}: room between the slingshots`);
    // the drain walls under the pivots, straight down
    const geo = buildTable(age);
    for (const side of ['left', 'right']) {
      const piv = PIVOTS[side];
      assert.ok(geo.segs.some((s2) => s2.a[0] === piv.x && s2.b[0] === piv.x && s2.b[1] > H), `${age} ${side}: a drain wall under the pivot`);
    }
    // open outlanes (8-10): between the outer wall and the guide, wider than the ball
    if (cfg.outlanes) assert.ok(OUT_GUIDE_X - XL - 2 * WALL_T > 2 * cfg.R + 2, `${age}: the outlane is wide enough`);
  }
});

test('layouts: a new game takes another layout than the last (mirrored or not), the seed picks it', () => {
  for (const table of ['tuin', 'zee', 'ruimte']) {
    const n = TABLES[table].layouts.length;
    for (let seed = 0; seed < 60; seed++) {
      for (let avoid = -1; avoid < 2 * n; avoid++) {
        const { layout, mirror } = pickSetup(table, seed, avoid);
        assert.ok(layout >= 0 && layout < n && typeof mirror === 'boolean');
        if (avoid >= 0) assert.notEqual(layout, avoid % n, `${table} seed ${seed}: the same layout as the last`);
        assert.equal(pickLayout(table, seed, avoid), layout);
      }
    }
    // every layout, each both ways
    const seen = new Set(Array.from({ length: 4 * n }, (_, i) => pickSetup(table, i)).map((x) => setupCode(table, x.layout, x.mirror)));
    assert.equal(seen.size, 2 * n, `${table}: every layout both ways`);
  }
  const first = newGame('a6', 4);
  const g = newGame('a6', 4, first.setup);
  assert.notEqual(g.layout, first.layout);
  // a mirrored game: its stars where the mirror puts them (and the table's colliders with them)
  for (let seed = 0; seed < 12; seed++) {
    const st = newGame('a8', seed);
    const want = layoutStars('ruimte', st.layout, st.mirror);
    assert.deepEqual(starsOf(st), want);
    assert.deepEqual(st.geo.circles.filter((c) => c.kind === 'star').map((c) => [c.x, c.y, c.r]), want);
  }
  assert.ok(Array.from({ length: 10 }, (_, s) => newGame('a8', s).mirror).some(Boolean));
});

test('replay variety: space has five layouts or more and starts with one lane lit, a different one from game to game', () => {
  assert.ok(TABLES.ruimte.layouts.length >= 5);
  const lit = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const st = newGame('a8', seed);
    assert.equal(st.lit.lanes.filter(Boolean).length, 1, `seed ${seed}: one lane lit`);
    lit.add(st.lit.lanes.indexOf(true));
  }
  assert.equal(lit.size, 3, 'each lane is the lit one in some game');
  // the space replays take turns: the jackpot, then two loops
  assert.deepEqual([1, 2, 3, 4].map((won) => jackpotFor(TABLES.ruimte, won)), [true, false, true, false]);
  assert.equal(jackpotFor(TABLES.zee, 1), false);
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
    assert.ok(shots > 300, `${age}: ${shots} shots`);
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
            // (just under it: through it; far under it, the ball went round the tip and down the drain)
            if (t > 0.05 && t < 0.95 && d > -(cfg.R + L.r0 + 20)) assert.ok(d > 0, `${age} ${side} k${k} v${v}: under the flipper (${d.toFixed(1)})`);
          }
        }
      }
    }
  }
});

test('never through a wall: the top speed into the side walls, the arch, the lane wall, the inlanes and the slingshots', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    const geo = buildTable(age);
    const tris = slingsOf(age);
    const walls = geo.segs.filter((s) => s.kind !== 'guide');
    // a start is open field: inside the table, not under a closed apron, in no slingshot, touching nothing
    const [[ox, oy], [ex, ey]] = lowerSide(false).outer;
    const apron = (x0, y) => {
      if (cfg.outlanes || x0 > LANE_X) return false; // (the shooter lane is no apron)
      const x = x0 > XC ? 2 * XC - x0 : x0;
      return (y > oy && (ex - ox) * (y - oy) - (ey - oy) * (x - ox) > 0) || (x < PIVOTS.left.x && y > ey);
    };
    const free = (x, y) =>
      !outside({ ball: { x, y } }) &&
      !apron(x, y) &&
      !tris.some((t) => inTriangle([x, y], t)) &&
      geo.segs.every((s2) => segDist(x, y, x, y, s2.a[0], s2.a[1], s2.b[0], s2.b[1]) > cfg.R + s2.t + 2) &&
      geo.circles.every((c) => c.kind === 'star' || Math.hypot(x - c.x, y - c.y) > cfg.R + c.r + 2);
    let shots = 0;
    for (const s of walls) {
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      let fired = 0;
      // at a few points along it (a long wall passes the outlane and the field), from each side that is open field
      for (const q of len > 120 ? [0.2, 0.5, 0.8] : [0.5]) {
        const mx = s.a[0] + (s.b[0] - s.a[0]) * q;
        const my = s.a[1] + (s.b[1] - s.a[1]) * q;
        if (my > H) continue;
        const half = len > 120 ? len * 0.15 : len / 2;
        for (const way of [1, -1]) {
          const nx = (-(s.b[1] - s.a[1]) / len) * way;
          const ny = ((s.b[0] - s.a[0]) / len) * way;
          // as far off as there is room (the shooter lane and the outlanes are narrow)
          const off = [cfg.R + 40, cfg.R + 20, cfg.R + 10, cfg.R + 4].find((o) => free(mx + nx * o, my + ny * o));
          if (!off) continue;
          for (const a of [-50, -25, 0, 25, 50]) {
            const st = newGame(age, 2);
            st.geo.circles = st.geo.circles.filter((o) => o.kind !== 'star'); // (the walls alone: the stars change with the layout)
            st.phase = 'play';
            st.gate = true;
            const c = Math.cos((a * Math.PI) / 180);
            const sn = Math.sin((a * Math.PI) / 180);
            const vx = -(nx * c - ny * sn);
            const vy = -(nx * sn + ny * c);
            st.ball = { x: mx + nx * off, y: my + ny * off, vx: vx * cfg.vmax, vy: vy * cfg.vmax };
            for (let i = 0; i < 20 && st.phase === 'play'; i++) {
              step(st, {}, TR);
              const d = (st.ball.x - mx) * nx + (st.ball.y - my) * ny;
              const along = Math.abs((st.ball.x - mx) * ny - (st.ball.y - my) * nx);
              if (along < half) assert.ok(d > 0, `${age} ${s.id} at ${q} a${a}: through the wall (${d.toFixed(1)})`);
              assert.equal(st.resets, 0, `${age} ${s.id}: the ball left the table`);
            }
            shots++;
            fired++;
          }
        }
      }
      assert.ok(fired > 0 || len < 40, `${age} ${s.id}: no shot at it from either side`);
    }
    assert.ok(shots > 150, `${age}: ${shots} shots`);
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

test('the goal: every star (and every lane, loop and slide) lit, then the glowing hole; the stars count the balls that ran out, never time', () => {
  assert.deepEqual([0, 2, 4, 5, 8, 9, 14].map(starsFor), [3, 3, 3, 2, 2, 1, 1]);
  for (const age of AGE_IDS) {
    for (let L = 0; L < 3; L++) {
      const st = newGame(age, L);
      assert.equal(st.layout, L);
      const tb = TABLES[st.table];
      assert.equal(litCount(st), tb.lanes.length ? 1 : 0, 'nothing lit (space: one lane)');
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
      // the sea's slide: a ball shot up into its mouth rides it
      st.lit.ramps.forEach((_, i) => {
        rampShot(st);
        for (let j = 0; j < 400 && !(st.lit.ramps[i] && st.phase === 'play'); j++) events.push(...step(st, {}, TR));
        assert.ok(st.lit.ramps[i], `${age}: slide ${i} lit`);
      });
      // the garden: the three flowers in bloom call the butterfly, and her first visit is a goal
      st.lit.friend.forEach(() => {
        tb.bumpers.forEach(([x, y, r]) => {
          put(x, y - r - AGES[age].R - 4, 0, 300);
          st.time += 1; // (the bumper's own pause between kicks)
          for (let k = 0; k < 6; k++) events.push(...step(st, {}, TR));
        });
        put(XC, 600, 0, 0);
        for (let k = 0; k < Math.ceil(GIFT_TIME / STEP) + 4 && !st.lit.friend[0]; k++) events.push(...step(st, {}, TR));
        assert.ok(st.lit.friend[0] && events.some((e) => e.kind === 'friend'), `${age}: the butterfly's visit`);
        put(XC, 600, 0, 0);
        events.push(...step(st, {}, TR));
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
  st.lit.lanes = [false, false, false];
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

// ---------- the new round (Mark's 7/10 reviews): inlanes and slingshots, a mechanic per table, the skill shot ----------

/**
 * Drop the ball anywhere on the field (a grid, a few velocities) with no flipper touched: it must leave every area
 * within a few seconds (never lingering, never kicked to and fro between the slingshots) and come down to the flippers
 * (drained, or waiting in the garden's V) within `limit` seconds. Returns the number of drops and the slowest.
 */
export function trapSweep(age, gridStep, vels, limit = 30, mirrored = false) {
  const cfg = AGES[age];
  const geo = buildTable(age, 0, mirrored);
  const tris = slingsOf(age);
  const [[ox, oy], [ex, ey]] = lowerSide(false).outer;
  const apron = (x0, y) => {
    if (cfg.outlanes || x0 > LANE_X) return false;
    const x = x0 > XC ? 2 * XC - x0 : x0;
    return (y > oy && (ex - ox) * (y - oy) - (ey - oy) * (x - ox) > 0) || (x < PIVOTS.left.x && y > ey);
  };
  let drops = 0;
  let slowest = 0;
  for (let x = XL + cfg.R + 4; x < LANE_X - cfg.R - 4; x += gridStep) {
    for (let y = 60; y < 880; y += gridStep) {
      if (outside({ ball: { x, y } }) || apron(x, y) || tris.some((t) => inTriangle([x, y], t))) continue;
      if (!geo.segs.every((s2) => segDist(x, y, x, y, s2.a[0], s2.a[1], s2.b[0], s2.b[1]) > cfg.R + s2.t + 1)) continue;
      if (!geo.circles.every((c) => Math.hypot(x - c.x, y - c.y) > cfg.R + c.r + 1)) continue;
      // (not on or under a flipper either: there the child plays it)
      if (['left', 'right'].some((side) => {
        const L = flipperLine(age, side, FLIP_REST);
        return segDist(x, y, x, y, L.p.x, L.p.y, L.q.x, L.q.y) < cfg.R + L.r0 + 2 || (y > L.p.y - 10 && Math.abs(x - XC) > Math.abs(L.p.x - XC) - 20);
      })) continue;
      for (const [vx, vy] of vels) {
        const st = newGame(age, 1, -1, 0);
        if (mirrored !== st.mirror) {
          st.mirror = mirrored;
          st.geo = buildTable(age, st.layout, mirrored);
        }
        st.phase = 'play';
        st.gate = true;
        st.rocket = true; // (one ball)
        st.ball = { x: x + 0.37, y, vx, vy }; // (a hair off the grid: never balanced dead on a star's top)
        const rand = rng(x * 1000 + y);
        let anchor = [x, y, 0];
        let kicks = 0;
        let rest = 0;
        let done = false;
        const label = `${age}${mirrored ? ' mirrored' : ''} from ${x},${y} (${vx},${vy})`;
        for (let i = 0; i < limit / STEP && !done; i++) {
          const ev = step(st, {}, rand);
          if (st.phase === 'out' || st.phase === 'ready' || st.phase === 'done') {
            done = true;
            break;
          }
          if (st.phase !== 'play') {
            anchor = [st.ball.x, st.ball.y, st.time]; // (in the hole a moment, or on the slide: drawn, not simulated)
            continue;
          }
          assert.equal(st.resets, 0, `${label}: left the table`);
          const b = st.ball;
          // the garden: waiting in the V (or on a flipper at rest) is where the child plays it
          if (st.onFlipper && Math.hypot(b.vx, b.vy) < 30) rest += STEP;
          else rest = 0;
          if (rest > 0.5) {
            done = true;
            break;
          }
          if (Math.hypot(b.x - anchor[0], b.y - anchor[1]) > 70) anchor = [b.x, b.y, st.time];
          assert.ok(st.onFlipper || st.time - anchor[2] < 5, `${label}: lingers ${(st.time - anchor[2]).toFixed(1)} s round ${anchor[0].toFixed(0)},${anchor[1].toFixed(0)}`);
          if (ev.some((e) => e.kind === 'sling')) kicks++;
          if (st.onFlipper || b.y < 500) kicks = 0;
          assert.ok(kicks < 8, `${label}: kicked to and fro between the slingshots`);
        }
        assert.ok(done, `${label}: still not down to the flippers after ${limit} s (at ${st.ball.x.toFixed(0)},${st.ball.y.toFixed(0)})`);
        slowest = Math.max(slowest, st.time);
        drops++;
      }
    }
  }
  return { drops, slowest };
}

test('no traps: a ball dropped anywhere on the field, untouched, leaves every area within seconds and comes down to the flippers', () => {
  for (const age of AGE_IDS) {
    const vels = [[0, 0], [220, -160], [-220, -160], [0, 420]];
    // (space's moon pops the ball up through its lanes again and again: busy, never lingering; it may take longer)
    const r = trapSweep(age, 28, vels, age === 'a8' ? 60 : 30);
    assert.ok(r.drops > 600, `${age}: ${r.drops} drops`);
  }
  // the sea mirrored (its slide on the other side)
  assert.ok(trapSweep('a6', 40, [[0, 0], [0, -500]], 30, true).drops > 150);
});

test('the slingshots: only the face kicks, up the field (never flat across), and never twice the same way', () => {
  for (const age of AGE_IDS) {
    const cfg = AGES[age];
    for (const side of ['left', 'right']) {
      const geo = buildTable(age);
      const face = geo.segs.find((s2) => s2.kind === 'kicker' && s2.side === side);
      const len = Math.hypot(face.b[0] - face.a[0], face.b[1] - face.a[1]);
      // the face's normal, towards the field
      let nx = (face.b[1] - face.a[1]) / len;
      let ny = -(face.b[0] - face.a[0]) / len;
      if ((XC - face.a[0]) * nx < 0) {
        nx = -nx;
        ny = -ny;
      }
      const ways = new Set();
      for (let k = 0; k < 12; k++) {
        const st = newGame(age, 1);
        st.phase = 'play';
        st.gate = true;
        const mx = (face.a[0] + face.b[0]) / 2;
        const my = (face.a[1] + face.b[1]) / 2;
        st.ball = { x: mx + nx * (cfg.R + 20), y: my + ny * (cfg.R + 20), vx: -nx * 500, vy: -ny * 500 };
        const rand = rng(k + 1);
        let kick = null;
        for (let i = 0; i < 20 && !kick; i++) if (step(st, {}, rand).some((e) => e.kind === 'sling' && e.side === side)) kick = { ...st.ball };
        assert.ok(kick, `${age} ${side}: the face kicked`);
        const v = Math.hypot(kick.vx, kick.vy);
        assert.ok(kick.vy < -0.75 * v, `${age} ${side}: kicked up the field (${kick.vx.toFixed(0)}, ${kick.vy.toFixed(0)})`);
        assert.ok(side === 'left' ? kick.vx > 0 : kick.vx < 0, `${age} ${side}: kicked inwards`);
        assert.ok(v >= cfg.slingKick * 0.85 - 30, `${age} ${side}: kicked hard enough (${v.toFixed(0)})`);
        ways.add(Math.round(Math.atan2(kick.vy, kick.vx) * 100));
      }
      assert.ok(ways.size > 4, `${age} ${side}: the kick turns a little each time`);
      // the passive sides: the inlane's side (from inside the inlane) and the side over the flipper (from below) never kick
      const [a, b, c] = lowerSide(cfg.outlanes).sling.map(side === 'left' ? (p) => p : ([x, y]) => [2 * XC - x, y]);
      for (const [p, q, from] of [[a, b, 'inlane'], [b, c, 'below']]) {
        const st = newGame(age, 1);
        st.phase = 'play';
        st.gate = true;
        const l2 = Math.hypot(q[0] - p[0], q[1] - p[1]);
        let px = (q[1] - p[1]) / l2;
        let py = -(q[0] - p[0]) / l2;
        // away from the triangle's third corner
        const third = from === 'inlane' ? c : a;
        if ((third[0] - p[0]) * px + (third[1] - p[1]) * py > 0) {
          px = -px;
          py = -py;
        }
        const mx = (p[0] + q[0]) / 2;
        const my = (p[1] + q[1]) / 2;
        st.ball = { x: mx + px * (cfg.R + 8), y: my + py * (cfg.R + 8), vx: -px * 400, vy: -py * 400 };
        const ev = [];
        for (let i = 0; i < 12; i++) ev.push(...step(st, {}, TR));
        assert.ok(!ev.some((e) => e.kind === 'sling'), `${age} ${side}: the ${from} side kicked`);
      }
    }
  }
});

/** Launch with the spring held `hold` steps; returns the events up to the skill shot's judgement, and the game. */
function launchSkill(age, seed, hold, zone = null) {
  const st = newGame(age, seed);
  if (zone) st.skill = { ...zone };
  const rand = rng(seed + 99);
  const ev = [];
  for (let i = 0; i < Math.max(1, hold); i++) step(st, { pull: true }, rand);
  for (let i = 0; i < 500 && st.skill; i++) ev.push(...step(st, {}, rand));
  return { st, ev };
}

test('the skill shot (6-10): a gold band on the gauge, in one place for a game; let go inside it and the ball sparkles where it leaves the round top, the nearest dark star lights; the same hold every time; 3-5: every launch sparkles', () => {
  assert.equal(AGES.a3.skill, SKILL_ALWAYS);
  assert.ok(AGES.a6.skill > AGES.a8.skill, '8-10: a narrower band');
  const steps = (q) => Math.max(1, Math.round((q * PULL_FULL) / STEP));
  for (const age of ['a6', 'a8']) {
    for (let seed = 1; seed <= 12; seed++) {
      const st = newGame(age, seed);
      const band = skillBand(st);
      assert.ok(band && band[0] >= SKILL_BAND[0] - 1e-9 && band[1] <= SKILL_BAND[1] + 1e-9, `${age} seed ${seed}: a band on the gauge ${band}`);
      assert.ok(Math.abs(band[1] - band[0] - AGES[age].skill) < 1e-9);
      // its light on the round top: where a pull in the middle of the band sends the ball, over the field
      assert.equal(st.skill.a, leaveAngle(age, (band[0] + band[1]) / 2));
      assert.ok(st.skill.a > Math.PI && archAt(age, st.skill.a).x < LANE_X, `${age}: the light over the field`);
    }
    const band = skillBand(newGame(age, 5));
    const mid = (band[0] + band[1]) / 2;
    // let go inside the band: a skill shot, the same every time (the band is in the gauge's terms: learnable)
    for (let k = 0; k < 2; k++) {
      const hit = launchSkill(age, 5, steps(mid));
      const sk = hit.ev.find((e) => e.kind === 'skill');
      assert.ok(sk && sk.i >= 0 && hit.st.lit.stars[sk.i], `${age}: a skill shot lit a star`);
      assert.ok(hit.ev.some((e) => e.kind === 'star' && e.skill && e.i === sk.i));
      assert.equal(sk.a, hit.st.skillAt, 'it sparkles where the ball left the round top');
    }
    // too short or too long: a quiet miss that says which way (no star, nothing lost)
    for (const [q, way] of [[band[0] - 0.08, 'longer'], [Math.min(1, band[1] + 0.08), 'shorter']]) {
      const miss = launchSkill(age, 5, steps(q));
      const m = miss.ev.find((e) => e.kind === 'skillMiss');
      assert.ok(m && m.way === way, `${age}: ${q.toFixed(2)} is a miss, ${way}`);
      assert.ok(!miss.ev.some((e) => e.kind === 'skill' || (e.kind === 'star' && e.skill)));
      assert.equal(miss.st.lost, 0);
    }
    // a quick tap never reaches the band
    assert.ok(launchSkill(age, 5, 1).ev.some((e) => e.kind === 'skillMiss'), `${age}: a tap is no skill shot`);
  }
  // 3-5: every launch is a skill shot (no timing asked)
  let n = 0;
  for (let seed = 1; seed <= 40; seed++) if (launchSkill('a3', seed, 1).ev.some((e) => e.kind === 'skill')) n++;
  assert.ok(n >= 38, `3-5: a tap sparkled ${n}/40 times`);
  assert.equal(skillBand(newGame('a3', 1)), null, '3-5: no band on the gauge');
  // the band keeps its place for the whole game (a timing to learn), a new game puts it elsewhere
  const games = new Set();
  for (let seed = 1; seed <= 12; seed++) games.add(skillBand(newGame('a6', seed))[0].toFixed(3));
  assert.ok(games.size >= 6, `new games, new places: ${[...games]}`);
  const st = newGame('a6', 2);
  const bands = new Set();
  const rand = rng(4);
  for (let k = 0; k < 6; k++) {
    bands.add(skillBand(st)?.[0].toFixed(3));
    st.phase = 'play';
    st.gate = true;
    st.launchedAt = -100;
    st.saverBonus = -100;
    st.ball = { x: XC, y: DRAIN_Y - 4, vx: 0, vy: 300 };
    for (let i = 0; i < 200 && st.phase !== 'ready'; i++) step(st, {}, rand);
  }
  assert.equal(bands.size, 1, `one band for the whole game: ${[...bands]}`);
});

test('the sea: a ball shot up into the slide rides it round and comes out into the inlane, onto the flipper; it is a goal', () => {
  for (const mirrored of [false, true]) {
    const st = newGame('a6', mirrored ? 3 : 0);
    assert.equal(st.mirror, mirrored);
    assert.deepEqual(st.lit.ramps, [false]);
    rampShot(st);
    const ev = [];
    let rode = 0;
    for (let i = 0; i < 400; i++) {
      ev.push(...step(st, {}, TR));
      if (st.phase === 'ramp') {
        rode++;
        assert.ok(!outside(st), 'on the slide inside the table');
      }
      if (rode && st.phase === 'play') break;
    }
    assert.ok(ev.some((e) => e.kind === 'ramp' && e.first) && st.lit.ramps[0], 'the slide lit');
    assert.ok(Math.abs(rode * STEP - TABLES.zee.ramp.time) < 0.05, `the ride took ${(rode * STEP).toFixed(2)} s`);
    // out at the slide's end, moving down the inlane: a valid ball
    const ex = rampExit(mirrored);
    assert.ok(Math.hypot(st.ball.x - ex.x, st.ball.y - ex.y) < 30 && st.ball.vy > 0, `out into the inlane at ${st.ball.x.toFixed(0)},${st.ball.y.toFixed(0)}`);
    assert.ok(mirrored ? st.ball.x > XC : st.ball.x < XC);
    // it rolls down the inlane onto the flipper on that side
    let on = false;
    for (let i = 0; i < 240 && !on; i++) {
      step(st, {}, TR);
      on = st.onFlipper && Math.abs(st.ball.x - PIVOTS[mirrored ? 'right' : 'left'].x) < 120;
    }
    assert.ok(on, 'onto the flipper');
    assert.equal(st.resets, 0);
  }
  // the slide's path stays inside the table, its ride is smooth (no jumps)
  for (const mirrored of [false, true]) {
    const pts = rampPath(mirrored);
    for (let i = 0; i < pts.length; i++) {
      assert.ok(!outside({ ball: { x: pts[i][0], y: pts[i][1] } }));
      if (i) assert.ok(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 12);
    }
    const a = rampAt(mirrored, 0);
    const b = rampAt(mirrored, 1);
    assert.ok(a.dy < 0 && b.dy > 0, 'up at the mouth, down at the end');
  }
  // too slow, or going down: no ride; with the quiet help any ball going up rides
  const st = newGame('a6', 0);
  rampShot(st);
  st.ball.vy = -120;
  st.lastGoalAt = st.time;
  for (let i = 0; i < 10; i++) step(st, {}, TR);
  assert.equal(st.phase === 'ramp' || st.lit.ramps[0], false, 'a slow ball does not ride');
  const h = newGame('a6', 0);
  h.time = HELP_WAIT.a6 + 5;
  h.geo.circles = h.geo.circles.filter((c) => !c.swim); // (the fish may swim across the shot)
  rampShot(h);
  h.ball.vy = -300;
  assert.ok(helpOn(h));
  for (let i = 0; i < 40 && h.phase === 'play'; i++) step(h, {}, TR);
  assert.equal(h.phase, 'ramp', 'with the help it rides');
  // a replay asks two rides (a second ride lights the second)
  const g = newGame('a6', 0, -1, 1);
  for (let k = 0; k < 2; k++) {
    rampShot(g);
    for (let i = 0; i < 300 && !(g.lit.ramps[k] && g.phase === 'play'); i++) step(g, {}, TR);
  }
  assert.deepEqual(g.lit.ramps, [true, true]);
});

/** Space with every lane lit but one, and the ball rolling through that one: the rocket ball comes. */
function rocketGame(won = 0) {
  const st = newGame('a8', 1, -1, won);
  st.phase = 'play';
  st.gate = true;
  st.hole.cool = st.time + 3;
  st.lit.lanes = [true, false, true];
  const [x0, x1] = TABLES.ruimte.lanes[1];
  st.ball = { x: (x0 + x1) / 2, y: LANE_GUIDE.y0 - 30, vx: 0, vy: 300 };
  const ev = [];
  for (let k = 0; k < 30 && !st.extra.length; k++) ev.push(...step(st, {}, TR));
  return { st, ev };
}

test('space: every lane lit launches the rocket ball; two balls in play, one that runs out only goes, both light goals, they bounce off each other', () => {
  const { st, ev } = rocketGame();
  assert.ok(ev.some((e) => e.kind === 'rocket'), 'the rocket ball');
  assert.equal(st.extra.length, 1);
  assert.equal(ballsOf(st).length, 2);
  // it shoots up the lane by itself and out onto the field
  for (let i = 0; i < 400 && !st.extra[0]?.gate; i++) step(st, {}, TR);
  assert.ok(st.extra[0].gate, 'the rocket ball is out on the field');
  // a goal lit by the rocket ball counts
  st.lit.stars = st.lit.stars.map(() => false);
  const [sx, sy, sr] = starsOf(st)[0];
  st.extra[0].ball = { x: sx, y: sy - sr - AGES.a8.R - 6, vx: 0, vy: 400 };
  st.ball = { x: 300, y: 560, vx: 0, vy: 0 };
  const ev2 = [];
  for (let i = 0; i < 30 && !st.lit.stars[0]; i++) ev2.push(...step(st, {}, TR));
  assert.ok(st.lit.stars[0] && ev2.some((e) => e.kind === 'star' && e.extra), 'the rocket ball lit a star');
  // the rocket ball runs out: it only goes (never lost, never "Nog een bal"), the main ball plays on
  st.launchedAt = -100;
  st.saverBonus = -100;
  st.extra[0].ball = { x: XC, y: DRAIN_Y - 3, vx: 0, vy: 400 };
  const ev3 = [];
  for (let i = 0; i < 10; i++) ev3.push(...step(st, {}, TR));
  assert.ok(ev3.some((e) => e.kind === 'extraGone'));
  assert.ok(!ev3.some((e) => e.kind === 'out' || e.kind === 'saved'));
  assert.equal(st.extra.length, 0);
  assert.equal(st.lost, 0);
  assert.equal(st.phase, 'play');
  // the main ball runs out while the rocket ball plays: the rocket ball becomes the main one, nothing is lost
  const g = rocketGame().st;
  for (let i = 0; i < 400 && !g.extra[0]?.gate; i++) step(g, {}, TR);
  g.launchedAt = -100;
  g.saverBonus = -100;
  const rocketAt = { ...g.extra[0].ball };
  g.ball = { x: XC, y: DRAIN_Y - 3, vx: 0, vy: 400 };
  const ev4 = step(g, {}, TR);
  assert.ok(ev4.some((e) => e.kind === 'extraGone') && !ev4.some((e) => e.kind === 'out'));
  assert.equal(g.extra.length, 0);
  assert.equal(g.lost, 0);
  assert.ok(Math.hypot(g.ball.x - rocketAt.x, g.ball.y - rocketAt.y) < 40, 'the rocket ball plays on as the main ball');
  // the last ball runs out as always
  g.ball = { x: XC, y: DRAIN_Y - 3, vx: 0, vy: 400 };
  for (let i = 0; i < 5; i++) step(g, {}, TR);
  assert.equal(g.phase, 'out');
  assert.equal(g.lost, 1);
  // once a game: lit lanes stay lit, no third ball
  assert.equal(g.rocket, true);
});

test('space: two balls meet and bounce off each other, both stay on the table; a long game with two balls never loses one off the table', () => {
  const R = AGES.a8.R;
  for (const [vx, vy] of [[900, 0], [1600, 400], [2150, 0], [0, 1500]]) {
    const { st } = rocketGame();
    for (let i = 0; i < 400 && !st.extra[0]?.gate; i++) step(st, {}, TR);
    st.ball = { x: 160, y: 560, vx, vy: -vy };
    st.extra[0].ball = { x: 340, y: 560, vx: -vx, vy: vy };
    let met = false;
    for (let i = 0; i < 40; i++) {
      met = step(st, {}, TR).some((e) => e.kind === 'clack') || met;
      const [p, q] = ballsOf(st);
      if (q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 2 * R - 3, `${vx},${vy}: the balls overlap`);
      assert.ok(!outside(st));
    }
    assert.ok(met || vx < 1000, `${vx},${vy}: they met`);
    assert.equal(st.resets, 0);
  }
  // a long game: the player flips at whichever ball comes near; two balls in play much of the time
  for (const fps of [60, 30]) {
    const { st } = rocketGame();
    const rand = rng(fps);
    const me = {};
    let both = 0;
    playFrames(st, fps, 90, (s) => botInput(s, me, rand, 0.85), rand, (s) => {
      for (const b of ballsOf(s)) {
        assert.ok(Number.isFinite(b.x) && b.x > XL - 2 && b.x < XR + 2 && b.y > 0, `${fps} fps: a ball off the table`);
      }
      if (s.extra.length) both += STEP;
    });
    assert.equal(st.resets, 0);
    assert.ok(both > 1, `${fps} fps: two balls in play for ${both.toFixed(1)} s`);
  }
});

test('space replays: the jackpot (a ball into the moon while two are in play); missed, the moon sends the rocket ball again', () => {
  const { st } = rocketGame(1);
  assert.deepEqual(st.lit.jackpot, [false]);
  for (let i = 0; i < 400 && !st.extra[0]?.gate; i++) step(st, {}, TR);
  // the rocket ball runs out before the jackpot
  st.launchedAt = -100;
  st.saverBonus = -100;
  st.extra[0].ball = { x: XC, y: DRAIN_Y - 3, vx: 0, vy: 400 };
  for (let i = 0; i < 5; i++) step(st, {}, TR);
  assert.equal(st.extra.length, 0);
  // the moon takes the one ball: it sends the rocket ball again
  const [hx, hy] = TABLES.ruimte.hole;
  st.hole.cool = 0;
  st.ball = { x: hx, y: hy - 12, vx: 0, vy: 60 };
  const ev = [];
  for (let i = 0; i < 10 && st.phase !== 'hole'; i++) ev.push(...step(st, {}, TR));
  assert.ok(ev.some((e) => e.kind === 'rocket') && st.extra.length === 1, 'the moon sent the rocket ball');
  for (let i = 0; i < 400 && !(st.phase === 'play' && st.extra[0]?.gate); i++) step(st, {}, TR);
  // now a ball into the moon with two in play: the jackpot
  st.hole.cool = 0;
  st.holeArmed = true; // (as if it came back up from the lower field: never straight back in)
  st.ball = { x: hx, y: hy - 12, vx: 0, vy: 60 };
  const ev2 = [];
  for (let i = 0; i < 10 && !st.lit.jackpot[0]; i++) ev2.push(...step(st, {}, TR));
  assert.ok(st.lit.jackpot[0] && ev2.some((e) => e.kind === 'jackpot'), 'the jackpot');
  // the moon with the rocket ball in it: it pops it out again, the other ball plays on
  assert.equal(st.phase, 'hole');
  for (let i = 0; i < 200 && st.phase === 'hole'; i++) step(st, {}, TR);
  assert.equal(st.phase, 'play');
});

test('the garden: three flowers in bloom call the butterfly (a hit on one in bloom goes to another); her first visit is a goal of its own, after that she brings the dark star nearest the flowers; a launch blooms nothing', () => {
  assert.equal(TABLES.tuin.giftAt, 3);
  const st = newGame('a3', 0);
  st.phase = 'play';
  st.gate = true;
  st.hole.cool = Infinity;
  const ev = [];
  const hit = (i) => {
    const [x, y, r] = TABLES.tuin.bumpers[i];
    st.ball = { x, y: y - r - AGES.a3.R - 4, vx: 0, vy: 300 };
    st.time += 1; // (the bumper's own pause between kicks)
    for (let k = 0; k < 6; k++) ev.push(...step(st, {}, TR));
  };
  const land = () => {
    st.ball = { x: XC, y: 600, vx: 0, vy: 0 };
    const out = [];
    for (let k = 0; k < Math.ceil(GIFT_TIME / STEP) + 2; k++) out.push(...step(st, {}, TR));
    return out;
  };
  hit(0);
  hit(0); // (that flower is in bloom: the next one blooms)
  assert.deepEqual(st.bloom, [1, 1, 0]);
  assert.ok(!ev.some((e) => e.kind === 'bloom') && st.gift === null, 'two flowers: no butterfly yet');
  hit(2);
  assert.deepEqual(st.bloom, [1, 1, 1]);
  assert.equal(ev.filter((e) => e.kind === 'petal').length, 3);
  const visit = ev.find((e) => e.kind === 'bloom');
  assert.ok(visit && visit.goal === 'friend' && st.gift && st.gift.goal === 'friend', 'all three in bloom: the butterfly comes');
  hit(1); // (more hits on the way add nothing)
  assert.deepEqual(st.bloom, [1, 1, 1]);
  const ev2 = land();
  assert.ok(st.lit.friend[0] && ev2.some((e) => e.kind === 'friend' && e.first), 'her visit is a goal');
  assert.ok(!ev2.some((e) => e.kind === 'star'), 'no star from the visit');
  assert.ok(ev2.some((e) => e.kind === 'bloomReset'));
  assert.deepEqual(st.bloom, [0, 0, 0]);
  // the next time she brings the dark star nearest the flowers
  ev.length = 0;
  hit(0);
  hit(1);
  hit(2);
  const gift = ev.find((e) => e.kind === 'bloom');
  assert.ok(gift && gift.goal === 'stars' && gift.i >= 0);
  const d = (i) => Math.hypot(starsOf(st)[i][0] - XC, starsOf(st)[i][1] - 330);
  assert.ok(starsOf(st).every((_, i) => d(gift.i) <= d(i)));
  const ev3 = land();
  assert.ok(st.lit.stars[gift.i] && ev3.some((e) => e.kind === 'star' && e.gift && e.i === gift.i), 'the butterfly lit the star');
  // only the garden blooms
  assert.deepEqual(newGame('a6', 1).bloom, []);
  assert.deepEqual(newGame('a6', 1).lit.friend, []);
  // a launch's sparkle in the garden blooms nothing and lights nothing (the flowers are the ball's to hit)
  for (let seed = 1; seed <= 8; seed++) {
    const g = newGame('a3', seed);
    const rr = rng(seed);
    step(g, { pull: true }, rr);
    const e3 = [];
    for (let i = 0; i < 500 && g.skill; i++) e3.push(...step(g, {}, rr));
    assert.ok(e3.some((e) => e.kind === 'skill'), `seed ${seed}: the sparkle`);
    assert.ok(!e3.some((e) => e.kind === 'petal' || e.kind === 'star'), `seed ${seed}: nothing from the launch`);
  }
  // measured with the simple player: the flowers call the butterfly in most garden games (not only her help at the end)
  let visits = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const g = newGame('a3', seed);
    const rand = rng(seed * 7919 + 5);
    const me = {};
    let got = false;
    for (let i = 0; i < 90 / STEP && g.phase !== 'done'; i++) for (const e of step(g, botInput(g, me, rand, 0.5), rand)) if (e.kind === 'bloom') got = true;
    if (got) visits++;
  }
  assert.ok(visits >= 24, `the flowers called the butterfly in ${visits}/30 garden games`);
});

test('the garden: one goal left dark a long while: the butterfly brings it (before the quiet help, which aims at stars only), so a 3-5 game never drags', () => {
  const wait = TABLES.tuin.friendGift;
  assert.ok(wait >= 15 && wait < HELP_WAIT.a3, `the butterfly after ${wait} s, before the quiet help at ${HELP_WAIT.a3} s`);
  for (const last of ['stars', 'friend']) {
    const st = newGame('a3', 3);
    st.lit.stars = st.lit.stars.map((_, i) => last === 'friend' || i > 0);
    st.lit.friend = [last === 'stars'];
    st.phase = 'play';
    st.gate = true;
    st.hole.cool = Infinity;
    st.lastGoalAt = st.time - wait - 0.1;
    st.ball = { x: XC, y: 600, vx: 0, vy: 0 };
    const ev = [];
    for (let k = 0; k < Math.ceil(GIFT_TIME / STEP) + 4; k++) ev.push(...step(st, {}, TR));
    assert.ok(ev.some((e) => e.kind === 'friendGift' && e.goal === last), `${last}: the butterfly flies`);
    assert.ok(darkGoals(st).length === 0, `${last}: and lights it`);
  }
  // measured: the slowest of 40 garden games with the simple player
  let worst = 0;
  const times = [];
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame('a3', seed);
    const rand = rng(seed * 7919 + 5);
    const me = {};
    for (let i = 0; i < 300 / STEP && g.phase !== 'done'; i++) step(g, botInput(g, me, rand, 0.5), rand);
    worst = Math.max(worst, g.time);
    times.push(g.time);
  }
  times.sort((a, b) => a - b);
  // longer than before (the butterfly's visit and a fourth star: about half a minute), never a long hunt
  assert.ok(times[20] >= 20 && times[20] <= 40, `the median garden game takes ${times[20].toFixed(0)} s`);
  assert.ok(worst < 75, `the slowest took ${worst.toFixed(0)} s`);
});

test('the sea and space: bumper hits and fast passes through a spinner fill the ring round the hole; full, the hole sends a gift (the sea: a star; space: a lane first); never in the last shot', () => {
  assert.equal(TABLES.tuin.charge, undefined, 'the garden has its flowers');
  assert.ok(TABLES.zee.charge.need === CHARGE_NEED && TABLES.ruimte.charge.need === CHARGE_NEED);
  for (const age of ['a6', 'a8']) {
    const st = newGame(age, 2);
    const tb = TABLES[st.table];
    st.phase = 'play';
    st.gate = true;
    st.hole.cool = Infinity;
    const ev = [];
    const hit = () => {
      const [x, y, r] = tb.bumpers[0];
      st.ball = { x, y: y - r - AGES[age].R - 4, vx: 0, vy: 300 };
      st.time += 1;
      for (let k = 0; k < 6; k++) ev.push(...step(st, {}, TR));
    };
    for (let k = 0; k < tb.charge.need - CHARGE_SPIN; k++) hit();
    assert.equal(st.charge, tb.charge.need - CHARGE_SPIN, `${age}: a light per bumper hit`);
    assert.equal(st.chargeGift, null);
    // a fast pass up through a spinner: two lights, the ring is full and the hole sends its gift
    const [x0, x1] = SPINNERS.left;
    st.ball = { x: (x0 + x1) / 2, y: SPINNER_Y + 6, vx: 0, vy: -900 };
    for (let k = 0; k < 2; k++) ev.push(...step(st, {}, TR));
    const go = ev.find((e) => e.kind === 'chargeGo');
    assert.ok(go && st.chargeGift, `${age}: full, the gift goes`);
    assert.equal(go.goal, age === 'a8' ? 'lanes' : 'stars');
    const before = st.lit[go.goal].filter(Boolean).length;
    // (more hits on the way add nothing; another bumper, the clock not moved on)
    const [ox, oy, or] = tb.bumpers[1];
    st.ball = { x: ox, y: oy - or - AGES[age].R - 4, vx: 0, vy: 300 };
    for (let k = 0; k < 6; k++) ev.push(...step(st, {}, TR));
    assert.ok(ev.filter((e) => e.kind === 'bumper').length > tb.charge.need - CHARGE_SPIN);
    assert.equal(st.charge, tb.charge.need);
    const ev2 = [];
    for (let k = 0; k < Math.ceil(CHARGE_FLY / STEP) + 2; k++) {
      // (it lands while a ball plays: the ball held up on the field the whole flight)
      Object.assign(st, { phase: 'play', gate: true, ball: { x: 120, y: 420, vx: 0, vy: 0 } });
      ev2.push(...step(st, {}, TR));
    }
    assert.equal(st.lit[go.goal].filter(Boolean).length, before + 1, `${age}: the gift lit a ${go.goal}`);
    assert.ok(ev2.some((e) => e.kind === 'chargeDone') && ev2.some((e) => e.charge && e.first));
    assert.equal(st.charge, 0, 'the ring starts again');
    // a slow pass through a spinner fills nothing
    st.ball = { x: (x0 + x1) / 2, y: SPINNER_Y + 1, vx: 0, vy: -100 };
    st.time += 1;
    step(st, {}, TR);
    assert.equal(st.charge, 0);
    // never in the last shot
    const fin = newGame(age, 2);
    for (const k of Object.keys(fin.lit)) fin.lit[k] = fin.lit[k].map(() => true);
    fin.finale = true;
    fin.phase = 'play';
    fin.gate = true;
    fin.hole.cool = Infinity;
    const [bx, by, br] = tb.bumpers[1];
    fin.ball = { x: bx, y: by - br - AGES[age].R - 4, vx: 0, vy: 300 };
    for (let k = 0; k < 6; k++) step(fin, {}, TR);
    assert.equal(fin.charge, 0, `${age}: no ring in the last shot`);
    // every goal of the ring's kinds lit (others still dark): the ring has nothing to bring, so it neither fills nor sounds
    const done = newGame(age, 2);
    for (const g of tb.charge.goals) done.lit[g] = done.lit[g].map(() => true);
    assert.ok(darkGoals(done).length > 0 && !done.finale);
    done.phase = 'play';
    done.gate = true;
    done.hole.cool = Infinity;
    done.ball = { x: bx, y: by - br - AGES[age].R - 4, vx: 0, vy: 300 };
    const evd = [];
    for (let k = 0; k < 6; k++) evd.push(...step(done, {}, TR));
    assert.ok(evd.some((e) => e.kind === 'bumper') && !evd.some((e) => e.kind === 'charge') && done.charge === 0, `${age}: a closed ring stays still`);
  }
  // the gift lands only while a ball plays: never a rocket ball launched beside one waiting on the spring
  const sp = newGame('a8', 2);
  sp.lit.lanes = [true, true, false];
  sp.rocket = false;
  sp.phase = 'ready';
  sp.chargeGift = { goal: 'lanes', i: 2, at: sp.time + STEP / 2 };
  for (let k = 0; k < 30; k++) step(sp, {}, TR);
  assert.ok(sp.chargeGift && !sp.rocket && sp.extra.length === 0, 'it waits while the ball is on the spring');
  // (and in the step after a launch, the ball still in the shooter lane)
  sp.phase = 'play';
  sp.gate = false;
  sp.ball = { x: LANE_CX, y: 700, vx: 0, vy: -900 };
  step(sp, {}, TR);
  assert.ok(sp.chargeGift && !sp.rocket, 'it waits while the ball is still in the lane');
  sp.phase = 'play';
  sp.gate = true;
  sp.ball = { x: XC, y: 600, vx: 0, vy: 0 };
  const evs = step(sp, {}, TR);
  assert.ok(!sp.chargeGift && sp.lit.lanes.every(Boolean) && evs.some((e) => e.kind === 'rocket'), 'then it lands, and the rocket ball goes');
});

test('space: one goal left dark and none lit for a long while: the satellite flies to it and lights it (a star, a lane, the loop or the jackpot); never with two left or in the last shot', () => {
  const wait = TABLES.ruimte.friendGift;
  assert.ok(wait > HELP_WAIT.a8, 'the quiet help comes first');
  assert.ok(!TABLES.zee.friendGift);
  const left = (goal, won = 0) => {
    const st = newGame('a8', 3, -1, won);
    for (const k of Object.keys(st.lit)) st.lit[k] = st.lit[k].map(() => true);
    st.lit[goal][st.lit[goal].length - 1] = false;
    st.phase = 'play';
    st.gate = true;
    st.ball = { x: 120, y: 700, vx: 0, vy: 0 };
    st.hole.cool = Infinity;
    return st;
  };
  for (const [goal, won] of [['stars', 0], ['lanes', 0], ['loops', 0], ['jackpot', 1]]) {
    const st = left(goal, won);
    st.time = st.lastGoalAt + wait - 0.5;
    const ev = [];
    // the ball held still in the middle of the field (it never meets anything on the way)
    const hold = () => Object.assign(st.ball, { x: 120, y: 700, vx: 0, vy: 0 });
    for (let k = 0; k < 0.4 / STEP; k++) {
      ev.push(...step(st, {}, TR));
      hold();
    }
    assert.ok(!ev.some((e) => e.kind === 'friendGift'), `${goal}: not before the wait`);
    for (let k = 0; k < 0.3 / STEP; k++) {
      ev.push(...step(st, {}, TR));
      hold();
    }
    const g = ev.find((e) => e.kind === 'friendGift');
    assert.ok(g && g.goal === goal, `${goal}: the satellite flies`);
    for (let k = 0; k < Math.ceil(GIFT_TIME / STEP) + 2; k++) {
      ev.push(...step(st, {}, TR));
      if (st.phase === 'play') hold();
    }
    assert.ok(st.lit[goal].every(Boolean), `${goal}: the satellite lit it`);
    assert.ok(ev.some((e) => e.kind === 'friendDone') && st.finale, `${goal}: then the last shot`);
  }
  // two goals still dark: no satellite
  const two = left('stars');
  two.lit.lanes[0] = false;
  two.time = two.lastGoalAt + wait + 5;
  const ev2 = [];
  for (let k = 0; k < 10; k++) ev2.push(...step(two, {}, TR));
  assert.ok(!ev2.some((e) => e.kind === 'friendGift') && two.gift === null);
  // the garden's and the sea's games never get one
  const sea = newGame('a6', 1);
  for (const k of Object.keys(sea.lit)) sea.lit[k] = sea.lit[k].map(() => true);
  sea.lit.stars[0] = false;
  sea.phase = 'play';
  sea.gate = true;
  sea.time = 200;
  assert.ok(!step(sea, {}, TR).some((e) => e.kind === 'friendGift'));
  // measured with the simple player: the wait for space's last goal stays about half a minute at most
  for (const won of [0, 1, 2]) {
    let worst = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = newGame('a8', seed, -1, won);
      const rand = rng(seed * 7919 + 5);
      const me = {};
      let last = 0;
      let before = 0;
      let n = 0;
      for (let i = 0; i < 300 / STEP && g.phase !== 'done' && !g.finale; i++) {
        step(g, botInput(g, me, rand, 0.5), rand);
        const now = litCount(g);
        if (now > n) {
          before = last;
          last = g.time;
          n = now;
        }
      }
      if (g.finale) worst = Math.max(worst, last - before);
    }
    // (the clock stands still while a ball waits on the spring or a new one comes: a few seconds of that on top)
    assert.ok(worst < wait + GIFT_TIME + 6, `space (won ${won}): the last goal took ${worst.toFixed(1)} s at most`);
  }
  // a ball that runs out while the satellite flies: it turns back, and comes again once a ball plays (never a rocket ball on the spring)
  const out = left('lanes');
  out.time = out.lastGoalAt + wait + 0.1;
  out.ball = { x: 120, y: 700, vx: 0, vy: 0 };
  step(out, {}, TR);
  assert.ok(out.gift && out.gift.goal === 'lanes');
  out.ball = { x: XC, y: DRAIN_Y + 5, vx: 0, vy: 300 };
  const evo = [];
  for (let k = 0; k < (GIFT_TIME + 2) / STEP; k++) evo.push(...step(out, {}, TR));
  assert.equal(out.phase, 'ready');
  assert.ok(!out.gift && evo.some((e) => e.kind === 'friendDone'), 'it turns back');
  assert.ok(!out.lit.lanes.every(Boolean) && !evo.some((e) => e.kind === 'rocket') && out.extra.length === 0, 'nothing lit, no rocket ball on the spring');
  // the next ball in play: it comes again and lights the lane
  step(out, { pull: true }, TR);
  const evl = [];
  for (let k = 0; k < (GIFT_TIME + 1) / STEP && !out.lit.lanes.every(Boolean); k++) evl.push(...step(out, {}, TR));
  assert.ok(evl.some((e) => e.kind === 'friendGift') && out.lit.lanes.every(Boolean), 'then it comes again and lights it');
  // the help's and the satellite's clock counts only play: a ball waiting on the spring a minute brings neither
  const wait2 = newGame('a8', 4);
  for (const k of Object.keys(wait2.lit)) wait2.lit[k] = wait2.lit[k].map(() => true);
  wait2.lit.stars[0] = false;
  for (let k = 0; k < 60 / STEP; k++) step(wait2, {}, TR);
  assert.equal(wait2.phase, 'ready');
  assert.ok(!helpOn(wait2) && wait2.time - wait2.lastGoalAt < 1, 'no help, no satellite after a minute on the spring');
});

test('review fixes: no star announced that never comes; 3-5 skill shot is a sparkle only; reduced motion holds the fish still; a lost main ball hands over to the rocket ball', () => {
  // the skill shot with every star already lit (other goals still dark): a sparkle only, no star
  const again = newGame('a6', 3);
  again.lit.stars = again.lit.stars.map(() => true);
  again.skill = { a: again.skill.a, w: 0.3, band: [0, 1] };
  const r2 = rng(103);
  step(again, { pull: true }, r2);
  const ev2 = [];
  for (let i = 0; i < 500 && again.skill; i++) ev2.push(...step(again, {}, r2));
  const sk = ev2.find((e) => e.kind === 'skill');
  assert.ok(sk && sk.i === -1 && !ev2.some((e) => e.kind === 'star' && e.skill), 'a sparkle only');
  // 3-5: every launch is a skill shot, a sparkle and a sound only: no star lights
  for (let seed = 1; seed <= 8; seed++) {
    const g = newGame('a3', seed);
    const rr = rng(seed);
    step(g, { pull: true }, rr);
    const e3 = [];
    for (let i = 0; i < 500 && g.skill; i++) e3.push(...step(g, {}, rr));
    assert.ok(e3.some((e) => e.kind === 'skill' && e.i === -1), `3-5 seed ${seed}: the sparkle`);
    assert.ok(!e3.some((e) => e.kind === 'star' && e.skill), `3-5 seed ${seed}: no star from the skill shot`);
  }
  // the garden with every star lit: the flowers bloom, but no butterfly flies off with a gift that never comes
  const gd = newGame('a3', 0);
  gd.lit.stars = gd.lit.stars.map(() => true);
  gd.lit.friend = [true];
  gd.phase = 'play';
  gd.gate = true;
  gd.hole.cool = Infinity;
  const evg = [];
  for (const i of [0, 1, 2]) {
    const [x, y, r] = TABLES.tuin.bumpers[i];
    gd.ball = { x, y: y - r - AGES.a3.R - 4, vx: 0, vy: 300 };
    gd.time += 1;
    for (let k = 0; k < 6; k++) evg.push(...step(gd, {}, TR));
  }
  assert.deepEqual(gd.bloom, [1, 1, 1]);
  assert.ok(!evg.some((e) => e.kind === 'bloom') && gd.gift === null, 'no gift without a dark star');
  // reduced motion: the sea's fish stays at its middle, and it is still lit by the ball there
  const calm = newGame('a6', 1, -1, 0, true);
  for (let i = 0; i < 400; i++) step(calm, {}, TR);
  assert.equal(swimAt('zee', calm.time, true).x, XC);
  const fish = calm.geo.circles.find((c) => c.swim);
  calm.phase = 'play';
  calm.gate = true;
  calm.ball = { x: XC, y: TABLES.zee.swim.y - TABLES.zee.swim.r - AGES.a6.R - 6, vx: 0, vy: 300 };
  for (let i = 0; i < 20; i++) step(calm, {}, TR);
  assert.equal(fish.x, XC, 'the fish did not move');
  assert.ok(calm.lit.stars[calm.lit.stars.length - 1], "the still fish's star lit");
  // the main ball somewhere it can never be while the rocket ball plays: the rocket ball plays on as the main one
  const { st: g2 } = rocketGame();
  for (let i = 0; i < 400 && !g2.extra[0]?.gate; i++) step(g2, {}, TR);
  g2.ball = { x: XC, y: H + 80, vx: 0, vy: 100 };
  const ev4 = step(g2, {}, TR);
  assert.ok(ev4.some((e) => e.kind === 'extraGone'));
  assert.equal(g2.phase, 'play');
  assert.equal(g2.extra.length, 0);
  assert.ok(g2.ball.y < H, 'the rocket ball is the main ball now');
  assert.ok(outside({ ball: { x: XC, y: H + 50 } }), 'below the table is outside');
});

test("Mark's playtest (25 Dec 2026): space's moon never sends the ball straight up and back into itself", () => {
  // the moon pops the ball up at a slant, and takes it again only once it has come down below it (into the lower field)
  const run = (input) => {
    let pops = 0;
    let back = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const st = newGame('a8', seed);
      const rand = rng(seed * 31 + 7);
      const me = {};
      st.phase = 'hole';
      st.gate = true;
      st.hole.wait = STEP;
      st.ball = { x: 252, y: 318, vx: 0, vy: 0 };
      let t0 = -1;
      let again = false;
      for (let i = 0; i < 4 / STEP && st.phase !== 'done'; i++) {
        for (const e of step(st, input(st, me, rand), rand)) {
          if (e.kind === 'pop' && !e.extra && t0 < 0) t0 = st.time;
          else if (e.kind === 'hole' && !e.extra && t0 >= 0 && st.time - t0 < 3) again = true;
        }
      }
      if (t0 >= 0) pops++;
      if (again) back++;
    }
    return back / pops;
  };
  const untouched = run(() => ({}));
  const played = run((st, me, rand) => botInput(st, me, rand, 0.5));
  // (was 57% before the fix: the ball went up the middle lane and fell back in)
  assert.ok(untouched < 0.15, `untouched: ${Math.round(untouched * 100)}% back in within 3 s`);
  assert.ok(played < 0.15, `played: ${Math.round(played * 100)}% back in within 3 s`);
  // a popped ball is not taken again from above, however near it passes
  const st = newGame('a8', 4);
  st.phase = 'hole';
  st.gate = true;
  st.hole.wait = STEP;
  st.ball = { x: 252, y: 318, vx: 0, vy: 0 };
  step(st, {}, TR);
  assert.equal(st.holeArmed, false);
  const [hx, hy] = TABLES.ruimte.hole;
  st.hole.cool = 0;
  st.ball = { x: hx, y: hy - 12, vx: 0, vy: 60 };
  const ev = [];
  for (let i = 0; i < 10; i++) ev.push(...step(st, {}, TR));
  assert.ok(!ev.some((e) => e.kind === 'hole'), 'not straight back in');
  st.ball = { x: hx, y: hy + HOLE_REARM + 20, vx: 0, vy: 0 };
  step(st, {}, TR);
  assert.equal(st.holeArmed, false, 'not yet on the middle planet: a kick from there would send it straight back in');
  st.ball = { x: hx + 120, y: hy + TABLES.ruimte.rearm + 20, vx: 0, vy: 0 };
  step(st, {}, TR);
  assert.equal(st.holeArmed, true, 'armed again once it came down below the middle planet');
  assert.ok(TABLES.ruimte.rearm > TABLES.ruimte.bumpers[2][1] + TABLES.ruimte.bumpers[2][2] - TABLES.ruimte.hole[1], 'space re-arms below its middle planet');
  assert.equal(TABLES.tuin.rearm, undefined, 'the garden and the sea as before');
});

test("Mark's playtest (25 Dec 2026): a little more to do for 6-7 and 8-10 (the garden as gentle as before)", () => {
  assert.equal(AGES.a3.saver, Infinity);
  assert.equal(HELP_WAIT.a3, 25);
  assert.ok(AGES.a6.saver <= 6 && AGES.a8.saver <= 4, 'a shorter ball saver');
  assert.ok(AGES.a6.vmax >= 1850 && AGES.a8.vmax >= 2250 && AGES.a6.g >= 960 && AGES.a8.g >= 1220, 'a quicker ball');
  assert.ok(HELP_WAIT.a6 >= 24 && HELP_WAIT.a8 >= 26 && TABLES.ruimte.friendGift >= 40, 'the helpers wait longer');
  assert.ok(AGES.a6.skill <= 0.2 && AGES.a8.skill <= 0.17, 'narrower skill bands');
  // measured: the sea takes longer than it did (about 26 s), never a long hunt
  const times = [];
  for (let seed = 1; seed <= 24; seed++) {
    const st = newGame('a6', seed);
    const rand = rng(seed * 7919 + 5);
    const me = {};
    for (let i = 0; i < 600 / STEP && st.phase !== 'done'; i++) step(st, botInput(st, me, rand, 0.5), rand);
    times.push(st.time);
  }
  times.sort((a, b) => a - b);
  assert.ok(times[12] >= 30 && times[12] <= 90, `the sea's median game ${times[12].toFixed(0)} s`);
});

test("Mark's playtest (25 Dec 2026): ball modes, endless or a game of 3 balls (6-10); it ends calmly; the garden stays endless", () => {
  assert.deepEqual(MODES, ['endless', 'balls']);
  assert.equal(BALLS.a3, 0, 'the youngest tier is never losable');
  assert.equal(cleanMode('a3', 'balls'), 'endless');
  assert.equal(cleanMode('a6', 'balls'), 'balls');
  assert.equal(cleanMode('a8', 'nonsense'), 'endless');
  assert.equal(newGame('a3', 1, -1, 0, false, 'balls').ballsMax, Infinity);
  const drain = (st) => {
    st.phase = 'play';
    st.gate = true;
    st.launchedAt = -100;
    st.saverBonus = -100;
    st.ball = { x: XC, y: DRAIN_Y - 4, vx: 0, vy: 300 };
    const ev = [];
    for (let i = 0; i < 200 && st.phase === 'play'; i++) ev.push(...step(st, {}, TR));
    for (let i = 0; i < 200 && st.phase === 'out'; i++) ev.push(...step(st, {}, TR));
    return ev;
  };
  for (const age of ['a6', 'a8']) {
    const st = newGame(age, 2, -1, 0, false, 'balls');
    assert.equal(st.mode, 'balls');
    assert.equal(st.ballsMax, BALLS[age]);
    st.lit.stars[0] = true; // (something shining: it stays shining on the card)
    // a ball the saver catches costs nothing
    st.phase = 'play';
    st.gate = true;
    st.launchedAt = st.time;
    st.ball = { x: XC, y: DRAIN_Y - 4, vx: 0, vy: 300 };
    const evs = [];
    for (let i = 0; i < 100 && st.phase === 'play'; i++) evs.push(...step(st, {}, TR));
    assert.ok(evs.some((e) => e.kind === 'saved') && st.lost === 0);
    for (let i = 0; i < 200 && st.phase === 'out'; i++) step(st, {}, TR);
    for (let k = 1; k < BALLS[age]; k++) {
      const ev = drain(st);
      assert.ok(ev.some((e) => e.kind === 'out') && st.phase === 'ready', `${age}: ball ${k} out, the next one comes`);
    }
    const last = drain(st);
    const over = last.find((e) => e.kind === 'over');
    assert.ok(over && st.phase === 'done', `${age}: the last ball out: the game ends`);
    assert.ok(over.lit === litCount(st) - (TABLES[st.table].lanes.length ? 1 : 0) && st.lit.stars[0], 'what shone still shines (space: not its free lane)');
    assert.ok(!last.some((e) => e.kind === 'all'), 'no win');
    assert.deepEqual(step(st, { left: true, pull: true }, TR), [], 'done: nothing moves');
    // the last shot (every goal shining) with the last ball: a ball that runs out comes back, never the end one shot from the win
    const fin = newGame(age, 4, -1, 0, false, 'balls');
    for (const k of Object.keys(fin.lit)) fin.lit[k] = fin.lit[k].map(() => true);
    fin.finale = true;
    fin.lost = BALLS[age] - 1;
    const evf = drain(fin);
    assert.ok(evf.some((e) => e.kind === 'saved') && !evf.some((e) => e.kind === 'over') && fin.phase === 'ready', `${age}: the last shot never ends the game`);
    // space's lane lit for free at the start is not counted on the card
    if (TABLES[st.table].lanes.length) {
      const none = newGame(age, 5, -1, 0, false, 'balls');
      let ov = null;
      for (let k = 0; k < BALLS[age] && !ov; k++) ov = drain(none).find((e) => e.kind === 'over');
      assert.ok(ov && ov.lit === 0 && ov.goals === goalsOf(none) - 1, `${age}: nothing lit by the child reads as nothing (${ov && ov.lit})`);
    }
    // a game of balls has no quiet help and no satellite (the child's own shots count)
    const quiet = newGame(age, 3, -1, 0, false, 'balls');
    quiet.phase = 'play';
    quiet.gate = true;
    quiet.lastGoalAt = quiet.time - 200;
    assert.equal(helpOn(quiet), false, `${age}: no quiet help in a game of balls`);
    assert.equal(helpOn(Object.assign(newGame(age, 3), { lastGoalAt: -200, time: 0 })), true, `${age}: the quiet help in an endless game`);
    if (TABLES[quiet.table].friendGift) {
      for (const k of Object.keys(quiet.lit)) quiet.lit[k] = quiet.lit[k].map((_, i) => i > 0 || k !== 'stars');
      quiet.ball = { x: XC, y: 600, vx: 0, vy: 0 };
      assert.ok(!step(quiet, {}, TR).some((e) => e.kind === 'friendGift'), `${age}: no satellite in a game of balls`);
    }
    // endless: a ball out is only the next ball, however many
    const end = newGame(age, 2, -1, 0, false, 'endless');
    for (let k = 0; k < 6; k++) drain(end);
    assert.ok(end.lost >= 6 && end.phase === 'ready', `${age}: endless never ends`);
  }
});
