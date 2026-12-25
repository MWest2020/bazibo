// Flipperkast (Pinball): the tables, the ball, the flippers and the goal, pure (tested in tests/flipperkast.test.js).
// Mark's chat of 24 Dec 2026: "en een flipperkast als actiespelletje in bazibo". Our own tables and look (a garden, the
// sea, space), no real machine's theme, name, art or layout; the game itself is old and belongs to everyone.
//
// The table has its own units: W wide and H long, upright, y down (gravity pulls to the bottom, the flippers' end). The
// shooter lane is the strip at the right (x > LANE_X); the field is left of it. The screen only scales (fitTable).
//
// The goal of a table: make every star shine (hit each star target; on the space table also roll through the three
// lanes at the top). A ball that runs out between the flippers is never "lost" in words: a gentle "Nog een bal" and the
// next ball waits on the spring. For ages 3-5 nothing is ever lost (the ball saver is always on and the outlanes are
// closed); the stars at the end count the balls that ran out (an extra try), never time.
//
// Calm within an action game (the hard rule on moving things): each age has one gravity and one top speed for the ball;
// nothing ever speeds up as a game goes on; no clock and no time limit (the ball saver's few seconds are a kindness the
// child never sees).
//
// The physics runs in fixed steps (STEP, 120 a second) whatever the screen's frame rate, so a slow phone plays the same
// game. A fast ball never passes through a flipper or a wall: each step is cut into substeps so short that the ball and
// the flipper's tip close in by less than SUB_SHARE of the ball's radius in one (`substeps`), and every collider has
// a thickness, so a ball can never cross a wall's centre line between two looks (tested at the top speeds).
export const W = 560;
export const H = 1000;
export const STEP = 1 / 120;
export const SUB_SHARE = 0.35; // the most the ball may move towards anything per substep, as a share of its radius
export const WALL_T = 6; // half the thickness of a wall
export const XL = 24; // the left wall
export const XR = 540; // the right wall (the shooter lane's outer side)
export const LANE_X = 480; // the shooter lane's inner wall: the field's right side
export const XC = (XL + LANE_X) / 2; // the field's middle (252)
export const ARCH = Object.freeze({ cx: (XL + XR) / 2, cy: 280, r: (XR - XL) / 2 }); // the round top
export const PIVOT_Y = 862;
export const PIVOTS = Object.freeze({ left: Object.freeze({ x: 130, y: PIVOT_Y }), right: Object.freeze({ x: 2 * XC - 130, y: PIVOT_Y }) });
export const FLIP_REST = 0.5; // the left flipper's angle at rest (radians, pointing down to the middle); the right one mirrored
export const FLIP_UP = -0.42; // the left flipper's angle when up
export const PLUNGER_TOP = 950; // the spring's top at rest
export const PLUNGER_PULL = 38; // how far the spring is pulled at most (never past the table's bottom)
export const LANE_CX = (LANE_X + XR) / 2; // the ball's x on the spring
export const DRAIN_Y = 992; // below this (in the field) a ball has run out
export const GATE = Object.freeze({ a: Object.freeze([XR, 296]), b: Object.freeze([LANE_X, 330]) }); // closes the lane once the ball is out
export const SERVE_WAIT = 0.9; // seconds between a ball running out and the next one on the spring (it rolls back to it)
export const SAVED_WAIT = 0.5; // the same for a ball the saver caught
export const PULL_FULL = 0.8; // seconds of holding to pull the spring all the way
export const TAP_POWER = 0.55; // a quick tap launches with this much (enough: every launch reaches the field)
export const HOLD_TIME = 0.75; // seconds the hole keeps the ball before it pops it out again
export const HOLE_COOL = 0.9; // seconds after a pop before the hole can take the ball again
export const FLIP_E = 0.5; // how lively the ball leaves a flipper
export const SPINNER_Y = 300; // a spinner hangs across each side at the foot of the round top, where a loop starts
export const SPINNERS = Object.freeze({ left: Object.freeze([XL + WALL_T, XL + WALL_T + 76]), right: Object.freeze([LANE_X - WALL_T - 76, LANE_X - WALL_T]) });
export const KICKBACK_Y = 900; // an open outlane's kickback catches the ball here
export const HELD_DROP = 2; // 3-5: seconds a ball may lie on a held-up flipper before that flipper drops softly
export const HELP_AFTER_8 = 20; // 8-10
export const HELP_AFTER = 25; // 3-5 (its games are short anyway)
export const HELP_WAIT = Object.freeze({ a3: HELP_AFTER, a6: 15, a8: HELP_AFTER_8 }); // seconds without a new goal before the help // seconds without a new goal: the help begins (the hole draws the ball in and aims it)
export const HOLE_PULL = 230; // in the last shot, how near the glowing hole starts to draw the ball in
const STILL_SPEED = 26;
const STILL_TIME = 2.2; // a ball lying still this long somewhere (never on a flipper) gets a soft nudge

export const AGE_IDS = Object.freeze(['a3', 'a6', 'a8']);

// Per age: the table, gravity, the ball's radius and top speed, the flippers' length, thickness (pivot, tip) and swing
// speed (radians a second), how hard bumpers and slingshots kick, whether the outlanes are open, and the ball saver
// (seconds after a launch in which a ball that runs out comes back as if nothing happened; Infinity: always).
export const AGES = Object.freeze({
  a3: Object.freeze({ table: 'tuin', g: 640, R: 20, vmax: 1350, flipLen: 112, flipR: Object.freeze([16, 9]), omega: 16, bumperKick: 430, slingKick: 400, outlanes: false, saver: Infinity }),
  a6: Object.freeze({ table: 'zee', g: 900, R: 17, vmax: 1750, flipLen: 100, flipR: Object.freeze([14, 8]), omega: 20, bumperKick: 560, slingKick: 520, outlanes: false, saver: 8 }),
  a8: Object.freeze({ table: 'ruimte', g: 1150, R: 16, vmax: 2150, flipLen: 94, flipR: Object.freeze([13, 8]), omega: 24, bumperKick: 680, slingKick: 640, outlanes: true, saver: 5 }),
});

// The tables: bumpers (round, they kick), a hole (it keeps the ball a moment and pops it out; once every star shines it
// glows, and the ball in it is the last shot), three layouts of stars (round targets that light up and stay lit: the
// goal; a new game takes another layout than the last) and, on the space table, three lanes at the top between short
// guides (roll through a dark one and it lights; a flip moves the lit ones round, so a child can line a dark one up).
// A loop: the ball shot up one side so hard that it runs along the round top and down the other side; on the sea one is
// a goal (sea and space), in the garden it is a toy (`loops`).
// On the sea table one star swims: a fish carrying it drifts slowly to and fro (`swim`: [reach, seconds a round]).
export const TABLES = Object.freeze({
  tuin: Object.freeze({
    bumpers: Object.freeze([[150, 330, 36], [354, 330, 36], [252, 230, 32]]),
    hole: Object.freeze([252, 430, 30]),
    layouts: Object.freeze([
      Object.freeze([[252, 560, 30], [108, 480, 30], [396, 480, 30]]),
      Object.freeze([[252, 600, 30], [116, 520, 28], [388, 520, 28]]),
      Object.freeze([[172, 470, 30], [332, 470, 30], [252, 600, 28]]),
    ]),
    lanes: Object.freeze([]),
    loops: Object.freeze([]), // the garden: a loop over the top is a toy (a rainbow), not a goal
  }),
  zee: Object.freeze({
    bumpers: Object.freeze([[160, 330, 33], [344, 330, 33], [252, 240, 30]]),
    hole: Object.freeze([252, 430, 28]),
    swim: Object.freeze({ y: 545, r: 24, reach: 70, period: 7 }),
    layouts: Object.freeze([
      Object.freeze([[100, 240, 24], [96, 450, 24], [408, 450, 24], [252, 645, 24]]),
      Object.freeze([[140, 215, 24], [364, 215, 24], [96, 520, 24], [408, 520, 24]]),
      Object.freeze([[364, 200, 24], [100, 410, 24], [404, 410, 24], [252, 655, 24]]),
    ]),
    lanes: Object.freeze([]),
    loops: Object.freeze(['any']), // one loop over the top, either way
    loopsAgain: Object.freeze(['any', 'any']), // once the sea was finished: two loops
  }),
  ruimte: Object.freeze({
    bumpers: Object.freeze([[160, 370, 30], [344, 370, 30], [252, 460, 28]]),
    hole: Object.freeze([252, 318, 26]), // under the middle lane: it pops the ball up through it
    layouts: Object.freeze([
      Object.freeze([[100, 520, 24], [404, 520, 24], [252, 650, 24]]),
      Object.freeze([[100, 440, 24], [404, 440, 24], [252, 600, 24]]),
      Object.freeze([[252, 560, 24], [140, 580, 24], [364, 580, 24]]),
    ]),
    lanes: Object.freeze([[160, 228], [228, 296], [296, 364]]), // between guides at these x; the sensor at LANE_Y
    loops: Object.freeze(['any']), // one loop over the top, either way
    loopsAgain: Object.freeze(['any', 'any']), // once space was finished: two loops
  }),
});
export const LANE_GUIDE = Object.freeze({ y0: 206, y1: 262, t: 5 });
export const LANE_Y = 234;

/** A small seeded random (the nudge, the tests' players), the same in every browser. */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const cleanAge = (age) => (AGE_IDS.includes(age) ? age : 'a3');
export const tableOf = (age) => AGES[cleanAge(age)].table;

/** How many goals a table has (its stars and lanes). */
export const goalCount = (age, won = 0) => {
  const tb = TABLES[tableOf(age)];
  return tb.layouts[0].length + (tb.swim ? 1 : 0) + tb.lanes.length + loopsFor(tb, won).length;
};

/** The loops a game asks for: after a first win the sea and space ask two (something new to do). */
export const loopsFor = (tb, won = 0) => (won > 0 && tb.loopsAgain ? tb.loopsAgain : tb.loops);

/** The layout of stars a new game takes: from the seed, never `avoid` (the last one) when there is another. */
export function pickLayout(table, seed, avoid = -1) {
  const n = TABLES[table].layouts.length;
  let k = (seed >>> 0) % n;
  if (k === avoid && n > 1) k = (k + 1) % n;
  return k;
}

/** The swimming star's place at time `t` (the sea): x and its speed. */
export function swimAt(table, t) {
  const sw = TABLES[table].swim;
  if (!sw) return null;
  const w = (2 * Math.PI) / sw.period;
  return { x: XC + sw.reach * Math.sin(w * t), y: sw.y, r: sw.r, vx: sw.reach * w * Math.cos(w * t) };
}

/** Stars for a finished table: the balls that ran out count as extra tries (3-5 never loses one). */
export const starsFor = (lost) => (lost <= 4 ? 3 : lost <= 8 ? 2 : 1);

/** The arch's points from the left wall over the top to the right wall (its segments are walls). */
export function archPoints(n = 28) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (Math.PI * i) / n;
    pts.push([ARCH.cx + ARCH.r * Math.cos(a), ARCH.cy + ARCH.r * Math.sin(a)]);
  }
  return pts;
}

const mirror = ([x, y]) => [2 * XC - x, y];

/**
 * The lower part of the table, one side (left; the right is its mirror): the slope down to the flipper's pivot, its
 * middle part a slingshot (`kicker`): a ball that comes at it kicks back out over the field, a ball that rolls down it
 * rolls on onto the flipper. Closed outlanes (3-5, 6-7): the slope starts at the outer wall, so nothing runs down the
 * outside. Open (8-10): a guide stands inside the outer wall on a post and the outlane between them runs out at the
 * bottom.
 */
export function lowerSide(outlanes) {
  if (!outlanes) {
    return {
      walls: [
        [[XL, 612], [52, 684]],
        [[104, 820], [124, 852]],
      ],
      kicker: [[52, 684], [104, 820]],
      posts: [],
    };
  }
  return {
    walls: [
      [[72, 630], [72, 700]],
      [[106, 812], [124, 852]],
    ],
    kicker: [[72, 700], [106, 812]],
    posts: [[72, 630, 9]],
  };
}

/**
 * Everything the ball can touch on a table, built once per game: segments { a, b, t, e, kind, id } and circles
 * { x, y, r, e, kind, id }. Kinds: wall, arch, kicker (a slingshot's face), guide; bumper, star, post.
 */
export function buildTable(age, layout = 0) {
  const cfg = AGES[cleanAge(age)];
  const tb = TABLES[cfg.table];
  const stars = tb.layouts[layout] || tb.layouts[0];
  const segs = [];
  const circles = [];
  const seg = (a, b, kind = 'wall', extra = {}) => segs.push({ a, b, t: WALL_T, e: 0.45, kind, id: `${kind}${segs.length}`, ...extra });
  // the outer walls and the arch over the top
  const low = lowerSide(cfg.outlanes);
  const leftBottom = cfg.outlanes ? H + 40 : low.walls[0][0][1];
  seg([XL, leftBottom], [XL, ARCH.cy]);
  const arch = archPoints();
  for (let i = 0; i + 1 < arch.length; i++) seg(arch[i], arch[i + 1], 'arch', { e: 0.25 });
  seg([XR, ARCH.cy], [XR, H + 40]);
  // the shooter lane's inner wall, which is also the field's right side
  seg([LANE_X, H + 40], [LANE_X, GATE.b[1]]);
  // the lower parts, left and right
  for (const side of ['left', 'right']) {
    const m = side === 'left' ? (p) => p : mirror;
    for (const [a, b] of low.walls) seg(m(a), m(b), 'wall');
    seg(m(low.kicker[0]), m(low.kicker[1]), 'kicker', { side, e: 0.5 });
    for (const [x, y, r] of low.posts) circles.push({ x: m([x, y])[0], y, r, e: 0.55, kind: 'post', id: `post-${side}` });
    // under the flipper's pivot, straight down: a ball below the flippers stays in the drain, never under the apron
    const piv = PIVOTS[side];
    seg([piv.x, piv.y + cfg.flipR[0]], [piv.x, H + 40], 'wall');
  }
  // an open outlane on the right runs between the guide and the lane wall: the lane wall reaches the bottom already
  tb.bumpers.forEach(([x, y, r], i) => circles.push({ x, y, r, e: 0.6, kind: 'bumper', i, id: `bumper${i}` }));
  stars.forEach(([x, y, r], i) => circles.push({ x, y, r, e: 0.55, kind: 'star', i, id: `star${i}` }));
  // the swimming star (the sea): its place follows the clock (collide moves it)
  if (tb.swim) circles.push({ x: XC, y: tb.swim.y, r: tb.swim.r, e: 0.55, kind: 'star', i: stars.length, id: `star${stars.length}`, swim: true, vx: 0 });
  // the lanes' guides: short upright walls with round ends
  const guides = [...new Set(tb.lanes.flat())];
  for (const x of guides) segs.push({ a: [x, LANE_GUIDE.y0], b: [x, LANE_GUIDE.y1], t: LANE_GUIDE.t, e: 0.45, kind: 'guide', id: `guide${x}` });
  return { segs, circles, gate: { a: GATE.a, b: GATE.b, t: WALL_T, e: 0.35, kind: 'gate', id: 'gate' } };
}

/** The flipper `side` at angle `a` (its own convention: the left's angle, mirrored for the right): pivot and tip. */
export function flipperLine(age, side, a) {
  const cfg = AGES[cleanAge(age)];
  const p = PIVOTS[side];
  const dir = side === 'left' ? 1 : -1;
  return { p, q: { x: p.x + dir * Math.cos(a) * cfg.flipLen, y: p.y + Math.sin(a) * cfg.flipLen }, r0: cfg.flipR[0], r1: cfg.flipR[1] };
}

/** A new game on the table of `age`: the first ball on the spring, nothing lit; a layout of stars other than `avoid`. */
export function newGame(age, seed = 1, avoid = -1, won = 0) {
  const a = cleanAge(age);
  const cfg = AGES[a];
  const tb = TABLES[cfg.table];
  const layout = pickLayout(cfg.table, seed, avoid);
  const stars = tb.layouts[layout].length + (tb.swim ? 1 : 0);
  const st = {
    age: a,
    table: cfg.table,
    layout,
    seed: seed >>> 0,
    geo: buildTable(a, layout),
    ball: { x: LANE_CX, y: PLUNGER_TOP - cfg.R, vx: 0, vy: 0 },
    flippers: { left: { a: FLIP_REST, w: 0, up: false }, right: { a: FLIP_REST, w: 0, up: false } },
    phase: 'ready', // 'ready' (on the spring), 'play', 'out' (ran out, the next one comes), 'done'
    pull: 0, // the spring: 0..1
    pulling: false,
    gate: false, // the lane's gate, closed once the ball is out on the field
    loops: loopsFor(tb, won),
    lit: { stars: Array.from({ length: stars }, () => false), lanes: tb.lanes.map(() => false), loops: loopsFor(tb, won).map(() => false) },
    orbit: null, // a loop under way: { side, t }
    riding: false,
    saverBonus: -Infinity,
    lastGoalAt: 0, // when a goal last lit (the quiet help counts from it)
    finaleAt: 0,
    finale: false, // every star shines: the hole glows, the ball in it is the last shot
    kickback: { left: true, right: true }, // open outlanes (8-10): each sends one ball per ball back up, then waits for the next ball
    hole: { cool: 0, wait: 0 },
    lost: 0, // balls that ran out without the saver (an extra try each)
    saved: 0,
    balls: 1,
    launchedAt: -Infinity,
    wait: 0,
    time: 0,
    still: 0,
    onFlipper: false,
    cool: {}, // collider id -> time its kick (and sound) may come again
    hits: 0,
    resets: 0, // a ball put back because it was somewhere it can never be (the tests want 0)
    maxSub: 0,
  };
  return st;
}

export const litCount = (st) => st.lit.stars.filter(Boolean).length + st.lit.lanes.filter(Boolean).length + st.lit.loops.filter(Boolean).length;
export const allLit = (st) => st.lit.stars.every(Boolean) && st.lit.lanes.every(Boolean) && st.lit.loops.every(Boolean);

/** Is the ball saver on now (a ball that runs out comes back as if nothing happened)? */
export const saverOn = (st) => st.time - st.launchedAt <= AGES[st.age].saver || st.time <= st.saverBonus;
export const SAVER_BONUS = 3; // 6-10: each goal that lights holds the ball saver this many seconds more

/** How many substeps a step needs now so nothing passes through anything (the ball and a moving flipper's tip). */
export function substeps(st) {
  const cfg = AGES[st.age];
  const v = Math.hypot(st.ball.vx, st.ball.vy);
  const moving = st.flippers.left.w || st.flippers.right.w ? cfg.omega * (cfg.flipLen + cfg.flipR[1]) : 0;
  return Math.max(2, Math.ceil(((Math.min(v, cfg.vmax * 1.05) + moving) * STEP) / (cfg.R * SUB_SHARE)));
}

function closestOnSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return { x: ax + dx * t, y: ay + dy * t, t };
}

/**
 * One contact: the ball pushed out along n (from the thing to the ball) by `pen`, its velocity relative to the thing's
 * own (vcx, vcy) bounced with restitution e, a touch of friction along the surface. Returns the speed it came in with.
 */
function resolve(b, nx, ny, pen, e, vcx = 0, vcy = 0) {
  b.x += nx * pen;
  b.y += ny * pen;
  const rvx = b.vx - vcx;
  const rvy = b.vy - vcy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx;
  b.vy -= (1 + e) * vn * ny;
  // a little friction along the surface
  const tx = rvx - vn * nx;
  const ty = rvy - vn * ny;
  b.vx -= tx * 0.015;
  b.vy -= ty * 0.015;
  return -vn;
}

/** Give the ball at least `kick` away from the thing along n (a bumper, a slingshot). */
function kickOut(b, nx, ny, kick) {
  const vn = b.vx * nx + b.vy * ny;
  if (vn < kick) {
    b.vx += nx * (kick - vn);
    b.vy += ny * (kick - vn);
  }
}

/** The ball against everything on the table, once (a substep). */
function collide(st, ev, rand) {
  const cfg = AGES[st.age];
  const b = st.ball;
  const R = cfg.R;
  const t = st.time;
  const ready = (id, gap) => {
    if ((st.cool[id] || 0) > t) return false;
    st.cool[id] = t + gap;
    return true;
  };
  const list = st.gate ? [...st.geo.segs, st.geo.gate] : st.geo.segs;
  for (const s of list) {
    const c = closestOnSeg(b.x, b.y, s.a[0], s.a[1], s.b[0], s.b[1]);
    let dx = b.x - c.x;
    let dy = b.y - c.y;
    const d = Math.hypot(dx, dy);
    const reach = R + s.t;
    if (d >= reach) continue;
    if (d < 1e-6) {
      // on the line itself (never from a substep this short; a safe way out all the same): up
      dx = 0;
      dy = -1;
    } else {
      dx /= d;
      dy /= d;
    }
    const vin = resolve(b, dx, dy, reach - d, s.e);
    if (s.kind === 'kicker') {
      if (vin > 60 && ready(s.id, 0.15)) {
        // a slingshot kicks the ball back out over the field (away from its face), never twice the same way: a little
        // turn either way, so two slingshots never play the ball back and forth between them for ever
        const turn = (rand() * 2 - 1) * 0.3;
        const kx = dx * Math.cos(turn) - dy * Math.sin(turn);
        const ky = dx * Math.sin(turn) + dy * Math.cos(turn);
        kickOut(b, kx, ky, cfg.slingKick * (0.85 + rand() * 0.25));
        ev.push({ kind: 'sling', side: s.side });
        st.hits++;
      }
    } else if (vin > 420 && ready('wall', 0.12)) ev.push({ kind: 'wall', v: vin });
  }
  for (const o of st.geo.circles) {
    if (o.swim) {
      const f = swimAt(st.table, st.time);
      o.x = f.x;
      o.vx = f.vx;
    }
    let dx = b.x - o.x;
    let dy = b.y - o.y;
    const d = Math.hypot(dx, dy);
    const reach = R + o.r;
    if (d >= reach) continue;
    if (d < 1e-6) {
      dx = 0;
      dy = -1;
    } else {
      dx /= d;
      dy /= d;
    }
    const vin = resolve(b, dx, dy, reach - d, o.e, o.swim ? o.vx : 0, 0);
    if (o.kind === 'bumper') {
      if (ready(o.id, 0.12)) {
        kickOut(b, dx, dy, cfg.bumperKick);
        ev.push({ kind: 'bumper', i: o.i });
        st.hits++;
      }
    } else if (o.kind === 'star') {
      if (vin > 25 && ready(o.id, 0.2)) {
        const first = !st.lit.stars[o.i];
        st.lit.stars[o.i] = true;
        if (first) goalLit(st);
        ev.push({ kind: 'star', i: o.i, first });
        st.hits++;
      }
    }
  }
  // the flippers: tapered capsules turning about their pivots; a contact gets the flipper's own speed at that point
  st.onFlipper = false;
  for (const side of ['left', 'right']) {
    const f = st.flippers[side];
    const L = flipperLine(st.age, side, f.a);
    const c = closestOnSeg(b.x, b.y, L.p.x, L.p.y, L.q.x, L.q.y);
    const rr = L.r0 + (L.r1 - L.r0) * c.t;
    let dx = b.x - c.x;
    let dy = b.y - c.y;
    const d = Math.hypot(dx, dy);
    const reach = R + rr;
    if (d >= reach + 1.5) continue;
    st.onFlipper = true;
    if (d >= reach) continue;
    if (d < 1e-6) {
      dx = 0;
      dy = -1;
    } else {
      dx /= d;
      dy /= d;
    }
    // the angular speed in screen terms: the right flipper's angle is mirrored
    const om = side === 'left' ? f.w : -f.w;
    const rx = c.x - L.p.x;
    const ry = c.y - L.p.y;
    const hit = resolve(b, dx, dy, reach - d, FLIP_E, -om * ry, om * rx);
    if (om && hit > 150 && ready(`flip-${side}`, 0.15)) ev.push({ kind: 'flipHit', side });
  }
  const v = Math.hypot(b.vx, b.vy);
  if (v > cfg.vmax) {
    b.vx *= cfg.vmax / v;
    b.vy *= cfg.vmax / v;
  }
}

/**
 * A loop over the top: the ball comes up one side into the band along the round top (going up, out on the field), and
 * runs along it over the middle to the other side. A launch from the spring never counts (it starts in the lane).
 */
export const ORBIT_BAND = 80; // how near the round top the ball must run (beyond touching it)
function loopCheck(st, ev) {
  const cfg = AGES[st.age];
  const b = st.ball;
  const d = Math.hypot(b.x - ARCH.cx, b.y - ARCH.cy);
  const band = b.y < ARCH.cy && d > ARCH.r - WALL_T - cfg.R - ORBIT_BAND;
  if (st.riding && b.y > ARCH.cy + 40 && b.x < LANE_X) st.riding = false;
  // the help, with a loop still dark: the ride from the spring over the top counts as the loop
  if (st.riding && helpOn(st) && band && b.x < ARCH.cx - 120 && st.lit.loops.some((x) => !x) && !st.rideCounted) {
    st.rideCounted = true;
    const k = st.lit.loops.findIndex((x) => !x);
    st.lit.loops[k] = true;
    goalLit(st);
    ev.push({ kind: 'loop', side: 'right', i: k, first: true });
  }
  if (!band || st.phase !== 'play') {
    st.orbit = null;
    return;
  }
  if (!st.orbit) {
    if (st.riding && b.y > ARCH.cy + 40 && b.x < LANE_X) st.riding = false; // the launch's ride over the top is over
    if (!st.riding && st.gate && b.vy < 0 && b.y > ARCH.cy - 170) st.orbit = { side: b.x < ARCH.cx ? 'left' : 'right', t: st.time };
    return;
  }
  const side = st.orbit.side;
  if ((side === 'left' && b.x > ARCH.cx + 120) || (side === 'right' && b.x < ARCH.cx - 120)) {
    st.orbit = null;
    const loops = st.loops;
    const k = loops.findIndex((w, i) => !st.lit.loops[i] && (w === 'any' || w === side));
    if (k >= 0) {
      st.lit.loops[k] = true;
      goalLit(st);
    }
    ev.push({ kind: 'loop', side, i: k, first: k >= 0 });
    // space: a loop lights the outlanes' kickbacks again
    if (AGES[st.age].outlanes && !(st.kickback.left && st.kickback.right)) {
      st.kickback = { left: true, right: true };
      ev.push({ kind: 'kickbackLit' });
    }
  }
}

/** The quiet help: no new goal for HELP_AFTER seconds (never in the last shot, which has its own pull). */
export const helpOn = (st) => !st.finale && st.time - st.lastGoalAt > HELP_WAIT[st.age];

/** A star still dark for the help to aim at (where it is now): [x, y, r, i], or null. */
export function helpTarget(st) {
  const tb = TABLES[st.table];
  const list = tb.layouts[st.layout].map((x) => [...x]);
  if (tb.swim) {
    const f = swimAt(st.table, st.time + 0.55);
    list.push([f.x, f.y, f.r]);
  }
  // a dark star with a clear way from the hole (no bumper in between)
  const [hx, hy] = tb.hole;
  const R = AGES[st.age].R;
  const clear = ([x, y]) =>
    tb.bumpers.every(([bx, by, br]) => {
      const dx = x - hx;
      const dy = y - hy;
      const t = Math.max(0, Math.min(1, ((bx - hx) * dx + (by - hy) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(bx - hx - dx * t, by - hy - dy * t) > br + R + 6;
    });
  const i = list.findIndex((p, k) => !st.lit.stars[k] && clear(p));
  return i < 0 ? null : [...list[i], i];
}

/** A goal lit (6-10): the ball saver holds a few seconds more, a reward that keeps the ball in play. */
function goalLit(st) {
  st.lastGoalAt = st.time;
  if (Number.isFinite(AGES[st.age].saver)) st.saverBonus = st.time + SAVER_BONUS;
}

/** Is the ball somewhere it can never be (outside the walls)? Then it is put back on the spring (never in play). */
export function outside(st) {
  const b = st.ball;
  if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) return true;
  if (b.x < XL - 2 || b.x > XR + 2 || b.y < 0) return true;
  if (b.y < ARCH.cy && Math.hypot(b.x - ARCH.cx, b.y - ARCH.cy) > ARCH.r + 2) return true;
  return false;
}

/** The spring: the ball rests on it, pulled down with it. */
function onSpring(st) {
  const cfg = AGES[st.age];
  st.ball.x = LANE_CX;
  st.ball.y = PLUNGER_TOP + st.pull * PLUNGER_PULL - cfg.R;
  st.ball.vx = 0;
  st.ball.vy = 0;
}

/** The launch speed for a spring pulled `p` (0..1): even the softest reaches the field. */
export function launchSpeed(age, p) {
  const cfg = AGES[cleanAge(age)];
  const lo = Math.sqrt(2 * cfg.g * 860);
  const hi = Math.sqrt(2 * cfg.g * 1250);
  const q = Math.max(0, Math.min(1, p));
  return lo + (hi - lo) * q;
}

/**
 * One fixed step. `input`: { left, right, pull } (held or not). Returns what happened, for sounds, the screen and
 * screen readers: flip, launch, bumper, sling, star, lane, wall, saved, out, ball, nudge, all, reset.
 */
export function step(st, input = {}, rand = Math.random) {
  const ev = [];
  if (st.phase === 'done') return ev;
  const cfg = AGES[st.age];
  st.time += STEP;
  // the flippers turn towards up or rest at their own speed
  const from = { left: st.flippers.left.a, right: st.flippers.right.a };
  for (const side of ['left', 'right']) {
    const f = st.flippers[side];
    // 3-5: a ball lying on a flipper held up for a while (palms resting on the screen) is let go: that flipper drops
    // softly until the finger lifts and taps again, so the ball rolls into the V and play goes on
    f.heldStill = input[side] && st.age === 'a3' && st.onFlipper && Math.hypot(st.ball.vx, st.ball.vy) < 30 ? (f.heldStill || 0) + STEP : 0;
    if (!input[side]) f.lifted = false;
    if (f.heldStill > HELD_DROP) f.lifted = true;
    const want = !!input[side] && !f.lifted;
    if (want && !f.up) {
      ev.push({ kind: 'flip', side });
      // space: a flip moves the lit lanes round (left to the left, right to the right), so a dark one can be lined up
      const lanes = st.lit.lanes;
      if (lanes.length && st.phase === 'play' && lanes.some(Boolean) && !lanes.every(Boolean)) {
        st.lit.lanes = side === 'left' ? [...lanes.slice(1), lanes[0]] : [lanes[lanes.length - 1], ...lanes.slice(0, -1)];
        ev.push({ kind: 'laneShift', side });
      }
    }
    f.up = want;
    const target = want ? FLIP_UP : FLIP_REST;
    const da = cfg.omega * STEP * (want ? 1 : 0.7); // up quick, down a little softer
    f.a = target < f.a ? Math.max(target, f.a - da) : Math.min(target, f.a + da);
    f.w = (f.a - from[side]) / STEP;
  }
  if (st.phase === 'hole') {
    // in the hole: kept a moment, then popped out upwards (the last shot: done)
    st.hole.wait -= STEP;
    if (st.hole.wait <= 0) {
      const [hx, hy, hr] = TABLES[st.table].hole;
      st.phase = 'play';
      st.hole.cool = st.time + HOLE_COOL;
      st.ball.x = hx;
      st.ball.y = hy - hr * 0.2;
      if (TABLES[st.table].lanes.length) {
        // space: up through the middle lane, which the hole first turns dark if a dark one is left (it lines one up)
        const lanes = st.lit.lanes;
        for (let k = 0; k < lanes.length && st.lit.lanes[1] && !lanes.every(Boolean); k++) st.lit.lanes = [...st.lit.lanes.slice(1), st.lit.lanes[0]];
        if (st.lit.lanes !== lanes) ev.push({ kind: 'laneShift', side: 'left' });
        st.ball.vx = (rand() < 0.5 ? -1 : 1) * (20 + rand() * 40);
        st.ball.vy = -Math.sqrt(2 * cfg.g * 240);
      } else {
        // up and to one side, past the bumper above the hole
        st.ball.vx = (rand() < 0.5 ? -1 : 1) * (240 + rand() * 120);
        st.ball.vy = -Math.sqrt(2 * cfg.g * 200);
      }
      // the help: popped out towards a star still dark (thrown so it comes down on it)
      const aim = helpOn(st) ? helpTarget(st) : null;
      if (aim) {
        const T = 0.55;
        st.ball.vx = (aim[0] - st.ball.x) / T;
        st.ball.vy = (aim[1] - aim[2] * 0.5 - st.ball.y) / T - (cfg.g * T) / 2;
        ev.push({ kind: 'aim', i: aim[3] });
      }
      st.still = 0;
      ev.push({ kind: 'pop' });
    }
    return ev;
  }
  if (st.phase === 'out') {
    st.wait -= STEP;
    if (st.wait <= 0) {
      st.phase = 'ready';
      st.pull = 0;
      st.pulling = false;
      st.gate = false;
      st.balls++;
      st.kickback = { left: true, right: true };
      onSpring(st);
      ev.push({ kind: 'ball' });
    }
    return ev;
  }
  if (st.phase === 'ready') {
    if (input.pull) {
      st.pulling = true;
      st.pull = Math.min(1, st.pull + STEP / PULL_FULL);
    } else if (st.pulling) {
      const p = Math.max(TAP_POWER, st.pull);
      st.pulling = false;
      st.pull = 0;
      onSpring(st);
      st.ball.vy = -launchSpeed(st.age, p);
      st.phase = 'play';
      st.launchedAt = st.time;
      st.riding = true; // the ride from the spring over the top is no loop
      st.rideCounted = false;
      ev.push({ kind: 'launch', p });
      return ev;
    }
    onSpring(st);
    return ev;
  }
  // play: in substeps
  const n = substeps(st);
  if (n > st.maxSub) st.maxSub = n;
  const dt = STEP / n;
  const b = st.ball;
  const fa = { left: st.flippers.left.a, right: st.flippers.right.a };
  for (let k = 1; k <= n; k++) {
    for (const side of ['left', 'right']) st.flippers[side].a = from[side] + (fa[side] - from[side]) * (k / n);
    const px = b.x;
    const py = b.y;
    b.vy += cfg.g * dt;
    b.vx *= 1 - 0.04 * dt;
    b.vy *= 1 - 0.04 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    collide(st, ev, rand);
    // the hole: the ball rolling over its middle drops in (a moment's rest; once every star shines, the last shot)
    const [hx, hy, hr] = TABLES[st.table].hole;
    const toHole = Math.hypot(b.x - hx, b.y - hy);
    // once every star shines the glowing hole draws a ball that comes near gently in (the last shot finds its way)
    const helping = helpOn(st);
    // the hole only draws the ball in when it has something to throw it at (a dark star in sight, a dark lane above)
    const worth = helping && (helpTarget(st) !== null || st.lit.lanes.some((x) => !x));
    if ((st.finale || (worth && st.time >= st.hole.cool + 0.6)) && toHole < HOLE_PULL && toHole > 1) {
      // the last shot draws harder the longer it takes; the help draws more gently
      const grow = st.finale ? 1 + Math.min(2, (st.time - st.finaleAt) / 12) : 0.6;
      const pull = 2400 * grow * (1 - toHole / HOLE_PULL) * dt;
      b.vx += ((hx - b.x) / toHole) * pull;
      b.vy += ((hy - b.y) / toHole) * pull;
    }
    if (st.time >= st.hole.cool && toHole < hr * 0.8 + (st.finale || worth ? cfg.R * 0.6 : 0)) {
      b.x = hx;
      b.y = hy;
      b.vx = 0;
      b.vy = 0;
      if (st.finale) {
        st.phase = 'done';
        ev.push({ kind: 'all', lost: st.lost, stars: starsFor(st.lost) });
        return ev;
      }
      st.phase = 'hole';
      st.hole.wait = HOLD_TIME;
      ev.push({ kind: 'hole' });
      return ev;
    }
    // the spinners at the foot of the round top, left and right: the ball rolling up or down through one spins it (a toy)
    if ((py - SPINNER_Y) * (b.y - SPINNER_Y) <= 0 && py !== b.y) {
      for (const side of ['left', 'right']) {
        const [x0, x1] = SPINNERS[side];
        if (b.x <= x0 || b.x >= x1) continue;
        ev.push({ kind: 'spin', side, v: Math.abs(b.vy) });
        // the help, with a loop still dark: a ball going up through a spinner gets a push to make it over the top
        // a ball going up fast through a spinner while a loop is still dark gets a push over the top (always a little,
        // more with the help)
        if (b.vy < (helping ? 0 : -380) && st.lit.loops.some((x) => !x)) {
          b.vy = -Math.max(-b.vy, Math.min(cfg.vmax, Math.sqrt(2 * cfg.g * 560)));
          ev.push({ kind: 'boost', side });
        }
      }
    }
    // the lanes at the top light as the ball rolls through them (either way)
    if (st.lit.lanes.length && (py - LANE_Y) * (b.y - LANE_Y) <= 0 && py !== b.y) {
      TABLES[st.table].lanes.forEach(([x0, x1], i) => {
        if (b.x <= x0 + LANE_GUIDE.t || b.x >= x1 - LANE_GUIDE.t || (st.cool[`lane${i}`] || 0) > st.time) return;
        st.cool[`lane${i}`] = st.time + 0.4;
        // a dark lane lights; through one that already shines nothing changes (a flip lines up a dark one)
        if (st.lit.lanes[i]) return;
        st.lit.lanes[i] = true;
        goalLit(st);
        ev.push({ kind: 'lane', i, first: true });
      });
    }
  }
  const b2 = st.ball;
  loopCheck(st, ev);
  // the lane's gate closes once the ball is out on the field; a soft launch that falls back waits on the spring again
  if (!st.gate && b2.x < LANE_X - cfg.R - WALL_T) {
    st.gate = true;
    st.launchedAt = st.time; // the ball saver counts from the moment the ball is out on the field
  }
  if (!st.gate && b2.x > LANE_X && b2.y >= PLUNGER_TOP - cfg.R - 1 && b2.vy >= 0) {
    st.phase = 'ready';
    onSpring(st);
    return ev;
  }
  if (outside(st)) {
    st.resets++;
    st.phase = 'ready';
    st.gate = false;
    onSpring(st);
    ev.push({ kind: 'reset' });
    return ev;
  }
  // every star shines: the hole glows for the last shot
  if (!st.finale && allLit(st)) {
    st.finale = true;
    st.finaleAt = st.time;
    ev.push({ kind: 'finale' });
  }
  // a long last shot: the kickbacks light again (once)
  if (st.finale && cfg.outlanes && st.time - st.finaleAt > 20 && !st.finaleKick) {
    st.finaleKick = true;
    st.kickback = { left: true, right: true };
    ev.push({ kind: 'kickbackLit' });
  }
  // an open outlane's kickback, still lit: the ball goes back up the outlane once (then the light is off for this ball)
  if (cfg.outlanes && b2.y > KICKBACK_Y && b2.vy > 0) {
    const g = lowerSide(true).walls[0][0][0];
    const side = b2.x < g ? 'left' : b2.x > 2 * XC - g ? 'right' : null;
    if (side && st.kickback[side]) {
      st.kickback[side] = false;
      b2.vy = -Math.sqrt(2 * cfg.g * 640);
      b2.vx = side === 'left' ? 30 : -30;
      ev.push({ kind: 'kickback', side });
    }
  }
  // ran out between the flippers (or down an outlane)
  if (b2.y > DRAIN_Y && b2.x < LANE_X) {
    const saved = saverOn(st);
    if (saved) st.saved++;
    else st.lost++;
    st.phase = 'out';
    st.wait = saved ? SAVED_WAIT : SERVE_WAIT; // a saved ball is back quicker
    st.gate = false;
    ev.push({ kind: saved ? 'saved' : 'out', lost: st.lost });
    return ev;
  }
  // lying still somewhere (never on a flipper: there the child plays it): a soft nudge
  if (Math.hypot(b2.vx, b2.vy) < STILL_SPEED && !st.onFlipper && b2.x < LANE_X) {
    st.still += STEP;
    if (st.still > STILL_TIME) {
      st.still = 0;
      b2.vx = (rand() < 0.5 ? -1 : 1) * (90 + rand() * 80);
      b2.vy = -320;
      ev.push({ kind: 'nudge' });
    }
  } else st.still = 0;
  return ev;
}

// ---------- a player for the tests (and the acceptance site's demo hook): flips when the ball comes near ----------

/**
 * A simple player: a flipper goes up when the ball is over it and coming down (or lying on it), held a moment; the
 * spring is pulled for a random while and let go. `skill` 0..1: how often it reacts in time. Pure: its state is `me`.
 */
export function botInput(st, me, rand, skill = 0.85) {
  const cfg = AGES[st.age];
  me.hold = me.hold || { left: 0, right: 0 };
  const out = { left: false, right: false, pull: false };
  if (st.phase === 'ready') {
    if (me.pullFor === undefined) me.pullFor = STEP + rand() * 0.9;
    me.pullFor -= STEP;
    out.pull = me.pullFor > 0;
    return out;
  }
  me.pullFor = undefined;
  const b = st.ball;
  for (const side of ['left', 'right']) {
    if (me.hold[side] > 0) {
      me.hold[side] -= STEP;
      out[side] = true;
      continue;
    }
    const p = PIVOTS[side];
    const dx = (b.x - p.x) * (side === 'left' ? 1 : -1);
    const near = dx > -cfg.R && dx < cfg.flipLen + cfg.R && b.y > p.y - 70 && b.y < p.y + 60;
    if (near && (b.vy > -40 || st.onFlipper) && rand() < skill * 0.5) {
      me.hold[side] = 0.12 + rand() * 0.25;
      out[side] = true;
    }
  }
  return out;
}

// ---------- the screen ----------

export const BAND = 18; // the frame round the table
export const BAND_TOP = 92; // the frame at the top: the row of goals and the pause button

/** The table as big as fits in a box of cw x ch CSS px, upright: { s (px per unit), x, y (the table's corner) }. */
export function fitTable(cw, ch) {
  const tw = W + BAND * 2;
  const th = H + BAND + BAND_TOP;
  const s = Math.max(0, Math.min(cw / tw, ch / th));
  const w = W * s;
  const h = H * s;
  return { s, w, h, x: (cw - w) / 2, y: (ch - (H + BAND + BAND_TOP) * s) / 2 + BAND_TOP * s };
}

/** A point of the table on the screen (px from the box's corner), and back. */
export const toScreen = (fit, x, y) => ({ x: fit.x + x * fit.s, y: fit.y + y * fit.s });
export const toTable = (fit, px, py) => ({ x: (px - fit.x) / fit.s, y: (py - fit.y) / fit.s });

/** Which flipper a touch at screen x works (the left or right half of the whole screen, not just the table). */
export const sideOfTouch = (cw, px) => (px < cw / 2 ? 'left' : 'right');

// The keys: the left flipper on ArrowLeft, Z, A or the left Shift; the right one on ArrowRight, M, L, / or the right
// Shift; the spring also on Space, ArrowDown or Enter (held and let go, like the right half of the screen).
export const KEYS = Object.freeze({
  ArrowLeft: 'left', z: 'left', a: 'left', ShiftLeft: 'left',
  ArrowRight: 'right', m: 'right', l: 'right', '/': 'right', ShiftRight: 'right',
  ' ': 'pull', ArrowDown: 'pull', Enter: 'pull',
});
