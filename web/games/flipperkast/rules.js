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
export const PULL_FULL = 1.1; // seconds of holding to pull the spring all the way (time to watch the gauge reach its star)
export const TAP_POWER = 0.55; // a quick tap launches with this much (enough: every launch reaches the field)
export const HOLD_TIME = 0.75; // seconds the hole keeps the ball before it pops it out again
export const HOLE_COOL = 0.9; // seconds after a pop before the hole can take the ball again
export const HOLE_REARM = 90; // and the popped ball must first have come down this far below the hole (into the lower field): never straight back in from above
export const POP_SLANT = Object.freeze([170, 260]); // space: the pop's sideways speed (either way), up through the middle lane
export const FLIP_E = 0.5; // how lively the ball leaves a swinging flipper
export const FLIP_E_STILL = 0.3; // and a still one (held up or at rest): the ball settles, so a child can catch it and aim
export const SPINNER_Y = 300; // a spinner hangs across each side at the foot of the round top, where a loop starts
export const SPINNERS = Object.freeze({ left: Object.freeze([XL + WALL_T, XL + WALL_T + 76]), right: Object.freeze([LANE_X - WALL_T - 76, LANE_X - WALL_T]) });
export const KICKBACK_Y = 900; // an open outlane's kickback catches the ball here
export const HELD_DROP = 2; // 3-5: seconds a ball may lie on a held-up flipper before that flipper drops softly
export const HELP_AFTER_8 = 26; // 8-10 (20 before Mark's playtest of 25 Dec 2026)
export const HELP_AFTER = 25; // 3-5 (its games are short anyway)
export const HELP_WAIT = Object.freeze({ a3: HELP_AFTER, a6: 24, a8: HELP_AFTER_8 }); // (6-7: 24 s, 8-10: 26 s since Mark's playtest of 25 Dec 2026 ('iets aan de makkelijke kant'); were 18 and 20) // seconds of play without a new goal: the help begins (the hole draws the ball in and aims it)
export const HOLE_PULL = 230; // in the last shot, how near the glowing hole starts to draw the ball in
export const FINALE_GROW = 15; // the garden: seconds its last shot's shorter reach takes to grow to HOLE_PULL
const STILL_SPEED = 26;
const STILL_TIME = 2.2; // a ball lying still this long somewhere (never on a flipper) gets a soft nudge

export const AGE_IDS = Object.freeze(['a3', 'a6', 'a8']);
// Ball modes (Mark's playtest of 25 Dec 2026: "een oneindig ballen mode en een 3 ballen modus (of 5)"): 'endless' (every
// ball comes back, as always) or 'balls' (a classic game of 3 balls on the sea and in space). The garden (3-5) is
// endless only: the youngest tier is never losable (AGENTS.md). A game of balls that runs out of balls ends calmly: what
// shines stays shining on the card, "Nog een keer?"; never "lost" in words. The ball saver still holds as always.
export const MODES = Object.freeze(['endless', 'balls']);
export const BALLS = Object.freeze({ a3: 0, a6: 3, a8: 3 }); // 0: no game of balls at this age
export const cleanMode = (age, mode) => (mode === 'balls' && BALLS[cleanAge(age)] > 0 ? 'balls' : 'endless');
export const SKILL_ALWAYS = 7; // 3-5: the skill shot's zone takes every launch (no timing asked of a 3-year-old)
export const SKILL_SHOWN = 0.45; // the most of its zone drawn on the round top (radians each way)

// Per age: the table, gravity, the ball's radius and top speed, the flippers' length, thickness (pivot, tip) and swing
// speed (radians a second), how hard bumpers and slingshots kick, whether the outlanes are open, the ball saver
// (seconds after a launch in which a ball that runs out comes back as if nothing happened; Infinity: always) and how wide
// the skill shot's band on the gauge beside the spring is (a share of a full pull; 3-5: every launch counts).
export const AGES = Object.freeze({
  a3: Object.freeze({ table: 'tuin', g: 640, R: 20, vmax: 1350, flipLen: 112, flipR: Object.freeze([16, 9]), omega: 16, bumperKick: 430, slingKick: 560, outlanes: false, saver: Infinity, skill: SKILL_ALWAYS }),
  a6: Object.freeze({ table: 'zee', g: 960, R: 17, vmax: 1850, flipLen: 100, flipR: Object.freeze([14, 8]), omega: 20, bumperKick: 560, slingKick: 950, outlanes: false, saver: 6, skill: 0.2 }),
  a8: Object.freeze({ table: 'ruimte', g: 1220, R: 16, vmax: 2250, flipLen: 94, flipR: Object.freeze([13, 8]), omega: 24, bumperKick: 680, slingKick: 1100, outlanes: true, saver: 4, skill: 0.17 }),
});

// The tables: bumpers (round, they kick), a hole (it keeps the ball a moment and pops it out; once every star shines it
// glows, and the ball in it is the last shot), layouts of stars (round targets that light up and stay lit: the goal; a
// new game takes another layout than the last, sometimes mirrored) and, on the space table, three lanes at the top
// between short guides (roll through a dark one and it lights; a flip moves the lit ones round, so a child can line a
// dark one up). A loop: the ball shot up one side so hard that it runs along the round top and down the other side; on
// the sea and in space one is a goal, in the garden it is a toy (`loops`).
// On the sea table one star swims: a fish carrying it drifts slowly to and fro (`swim`: [reach, seconds a round]), and a
// water slide (`ramp`) is a goal of its own: a ball going up across its mouth fast enough rides it round and is let out
// into the inlane onto the flipper. The garden's flowers bloom (`bloom`: petals per bumper; all in bloom, the butterfly
// lights a dark star). Space's three lanes all lit launch a second ball, the rocket ball (multiball).
// The sea and space: every bumper hit (one light) and every fast pass through a spinner (two) fills a ring of lights
// round the hole; full, the hole sends a gift (CHARGE_FLY later) to a dark goal of the table's `charge.goals`, in order
// (space: a lane first, so the bumpers can light the last lane). Then the ring starts again. Never in the last shot.
export const CHARGE_NEED = 8;
export const CHARGE_SPIN = 2; // lights a fast pass through a spinner gives
export const CHARGE_SPIN_V = 250; // how fast a pass must be
export const CHARGE_FLY = 0.9; // seconds the gift takes from the hole to its goal

export const TABLES = Object.freeze({
  tuin: Object.freeze({
    bumpers: Object.freeze([[170, 345, 36], [334, 345, 36], [252, 230, 32]]),
    hole: Object.freeze([252, 430, 30]),
    bloom: 1, // a flower in bloom per bumper hit
    // two flowers in bloom call the butterfly (and every launch's sparkle makes the flower nearest it bloom), so most
    // short 3-5 games see its gift (three in bloom: about a third did)
    giftAt: 3,
    finaleReach: 110,
    friendGoal: true,
    friendGift: 18, // one goal left dark and none lit for this long: the butterfly brings it (as space's satellite; before the quiet help's 25 s, which aims at stars only)
    layouts: Object.freeze([
      Object.freeze([[252, 560, 30], [108, 480, 30], [396, 480, 30], [112, 244, 28]].map(Object.freeze)),
      Object.freeze([[252, 600, 30], [116, 520, 28], [388, 520, 28], [392, 244, 28]].map(Object.freeze)),
      Object.freeze([[150, 500, 30], [350, 495, 30], [290, 610, 28], [112, 244, 28]].map(Object.freeze)),
    ]),
    lanes: Object.freeze([]),
    loops: Object.freeze([]), // the garden: a loop over the top is a toy (a rainbow), not a goal
  }),
  zee: Object.freeze({
    bumpers: Object.freeze([[160, 330, 33], [344, 330, 33], [252, 240, 30]]),
    hole: Object.freeze([252, 430, 28]),
    swim: Object.freeze({ y: 620, r: 24, reach: 54, period: 6 }), // (low between the slingshots: clear of the slide)
    // the water slide on the left (mirrored with the stars): its mouth across x0..x1 at y, the least upward speed that
    // rides it, how long the ride takes and how fast the ball comes out into the inlane
    ramp: Object.freeze({ x0: 146, x1: 206, y: 540, v: 380, vDone: 1100, time: 1.1, out: 300 }),
    layouts: Object.freeze([
      Object.freeze([[100, 240, 24], [408, 450, 24], [252, 520, 24]].map(Object.freeze)),
      Object.freeze([[140, 215, 24], [410, 470, 24], [252, 520, 24]].map(Object.freeze)),
      Object.freeze([[364, 200, 24], [404, 410, 24], [252, 520, 24]].map(Object.freeze)),
    ]),
    lanes: Object.freeze([]),
    loops: Object.freeze(['any']), // one loop over the top, either way
    loopZone: 100, // a ball going up by either side this far from the wall gets the push over the top (see subMove)
    charge: Object.freeze({ need: CHARGE_NEED, goals: Object.freeze(['stars']) }), // the shells and spinners fill the ring: a bubble brings a star
    ramps: 1,
    rampsAgain: 2, // once the sea was finished: two rides on the slide
  }),
  ruimte: Object.freeze({
    bumpers: Object.freeze([[160, 370, 30], [344, 370, 30], [252, 460, 28]]),
    hole: Object.freeze([252, 318, 26]), // under the middle lane: it pops the ball up through it
    // the popped ball must come down below the middle planet (252, 460) before the moon takes it again: a ball that only
    // dropped onto that planet was kicked straight back in (the review of 26 Dec 2026: 6.6% of pops within 2 s)
    rearm: 190,
    layouts: Object.freeze([
      Object.freeze([[100, 520, 24], [404, 520, 24], [252, 650, 24]].map(Object.freeze)),
      Object.freeze([[100, 440, 24], [404, 440, 24], [252, 600, 24]].map(Object.freeze)),
      Object.freeze([[252, 560, 24], [140, 580, 24], [364, 580, 24]].map(Object.freeze)),
      Object.freeze([[96, 470, 24], [252, 600, 24], [396, 540, 24]].map(Object.freeze)),
      Object.freeze([[150, 560, 24], [404, 470, 24], [252, 650, 24]].map(Object.freeze)),
    ]),
    lanes: Object.freeze([[160, 228], [228, 296], [296, 364]]), // between guides at these x; the sensor at LANE_Y
    loops: Object.freeze(['any']), // one loop over the top, either way
    loopsAgain: Object.freeze(['any', 'any']), // once space was finished: two loops (every other replay: the jackpot)
    multiball: true,
    charge: Object.freeze({ need: CHARGE_NEED, goals: Object.freeze(['lanes', 'stars']) }), // the planets and spinners fill the ring: a lane lights (else a star)
    // one goal left dark and none lit for this many seconds (the quiet help came first): the satellite flies to it and
    // lights it, so a game never drags on over its last goal
    friendGift: 40, // (40 s since Mark's playtest of 25 Dec 2026, was 32: an older child's own shot first)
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

/** How many goals a table has (its stars, lanes, loops, the slide and, on some replays in space, the jackpot). */
export const goalCount = (age, won = 0) => {
  const tb = TABLES[tableOf(age)];
  return tb.layouts[0].length + (tb.swim ? 1 : 0) + tb.lanes.length + loopsFor(tb, won).length + rampsFor(tb, won) + (jackpotFor(tb, won) ? 1 : 0) + (tb.friendGoal ? 1 : 0);
};
/** The rides on the sea's slide a game asks: one, after a first win two. */
export const rampsFor = (tb, won = 0) => (won > 0 && tb.rampsAgain ? tb.rampsAgain : tb.ramps || 0);

/**
 * The loops a game asks for: after a first win the sea and space ask two (something new to do); in space every other
 * replay asks one loop and the jackpot instead (a ball into the moon while two balls are in play).
 */
export const loopsFor = (tb, won = 0) => (won > 0 && tb.loopsAgain ? (jackpotFor(tb, won) ? tb.loops : tb.loopsAgain) : tb.loops);
export const jackpotFor = (tb, won = 0) => !!tb.multiball && won % 2 === 1;

/**
 * The layout of stars a new game takes, and whether it is mirrored (left for right): from the seed, never the layout
 * `avoid` names (the last one, as `setupCode` wrote it) when there is another. Returns { layout, mirror }.
 */
export function pickSetup(table, seed, avoid = -1) {
  const n = TABLES[table].layouts.length;
  const s = seed >>> 0;
  let layout = s % n;
  const mirror = Math.floor(s / n) % 2 === 1;
  if (avoid >= 0 && layout === avoid % n && n > 1) layout = (layout + 1 + (Math.floor(s / (2 * n)) % (n - 1))) % n;
  return { layout, mirror };
}
/** The number a setup is kept under (the last one per age, so the next game takes another): layout, + n if mirrored. */
export const setupCode = (table, layout, mirror) => layout + (mirror ? TABLES[table].layouts.length : 0);
/** The layout a new game takes (see pickSetup). */
export const pickLayout = (table, seed, avoid = -1) => pickSetup(table, seed, avoid).layout;

/** The stars of a layout where they stand (mirrored or not): [x, y, r] each (the sea's swimming star not included). */
export function layoutStars(table, layout, mirror = false) {
  const list = (TABLES[table].layouts[layout] || TABLES[table].layouts[0]).map(([x, y, r]) => [x, y, r]);
  return mirror ? list.map(([x, y, r]) => [2 * XC - x, y, r]) : list;
}
export const starsOf = (st) => layoutStars(st.table, st.layout, st.mirror);

/** The swimming star's place at time `t` (the sea): x and its speed. */
export function swimAt(table, t, calm = false) {
  const sw = TABLES[table].swim;
  if (!sw) return null;
  // with reduced motion the fish stays at its middle (moving things stand still)
  if (calm) return { x: XC, y: sw.y, r: sw.r, vx: 0 };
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
 * The slingshot over each flipper (left; the right one is its mirror): a tall, narrow triangle standing inside the
 * inlane. `a` its top and `b` its lower corner (a - b is the inlane's inner wall), `c` its inner corner, above the
 * flipper (b - c faces the flipper, far enough above it for a ball). Only the face a - c, turned to the field, kicks,
 * and it kicks the ball up the field (steeper than the face itself), so the two never play a ball sideways between
 * them. Narrow, so a flipper's shot across the field passes it (it never meets a passive side and dies).
 */
export const SLING = Object.freeze({ a: Object.freeze([100, 630]), b: Object.freeze([150, 740]), c: Object.freeze([172, 720]) });
// 8-10: the inlane starts lower, inside the outlane's guide (room for the ball between the guide and the slingshot)
export const SLING_OPEN = Object.freeze({ a: Object.freeze([126, 662]), b: Object.freeze([156, 760]), c: Object.freeze([176, 736]) });
export const SLING_UP = 0.5; // radians: the kick, turned this much up from the face's own normal (about 60-65 degrees up)
export const OUT_GUIDE_X = 72; // 8-10: the guide between the outlane and the inlane stands here on a post

/**
 * The lower part of the table, one side (left; the right is its mirror): the inlane, a channel between the outer slope
 * and the slingshot that feeds the ball onto the flipper near its pivot, and the slingshot itself. Closed outlanes
 * (3-5, 6-7): the inlane's outer wall is the slope from the outer wall down to the pivot, so nothing runs down the
 * outside. Open (8-10): the inlane's outer wall is a guide on a post inside the outer wall, and the outlane between them
 * runs out at the bottom (its kickback). `walls`: passive walls; `kicker`: the slingshot's face; `sling`: its corners.
 */
export function lowerSide(outlanes) {
  const S = outlanes ? SLING_OPEN : SLING;
  const sling = [S.a, S.b, S.c];
  const tri = [[S.a, S.b], [S.b, S.c]];
  // (each inlane ends in a short gentler piece, so a ball rolls on along the flipper instead of bouncing off its base)
  if (!outlanes) {
    const outer = [[XL, 610], [98, 826], [120, 848]];
    return { walls: [[outer[0], outer[1]], [outer[1], outer[2]], ...tri], outer, kicker: [S.a, S.c], sling, posts: [], top: 610 };
  }
  const outer = [[OUT_GUIDE_X, 630], [OUT_GUIDE_X, 690], [122, 848]]; // (8-10: its quick ball rolls on as it is)
  return { walls: [[outer[0], outer[1]], [outer[1], outer[2]], ...tri], outer, kicker: [S.a, S.c], sling, posts: [[OUT_GUIDE_X, 630, 9]], top: H + 40 };
}

/**
 * The sea's water slide as a path of points (table units, every few units), from its mouth up, round a bend at the top
 * and down along the side to the top of the inlane; mirrored with the stars. The ride is drawn, not simulated: the ball follows
 * this path and is let out at its end, moving down the inlane (`rampExit`).
 */
const rampCache = new Map();
export function rampPath(mirrored = false) {
  if (rampCache.has(mirrored)) return rampCache.get(mirrored);
  const rp = TABLES.zee.ramp;
  const mx = (rp.x0 + rp.x1) / 2;
  const pts = [];
  const line = (x0, y0, x1, y1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6));
    for (let k = pts.length ? 1 : 0; k <= n; k++) pts.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  };
  const top = 476;
  const rr = (mx - 56) / 2; // the bend at the top, from the up-going side over to the down-going one along the wall
  line(mx, rp.y, mx, top);
  for (let k = 1; k <= 36; k++) {
    const a = -(Math.PI * k) / 36;
    pts.push([mx - rr + rr * Math.cos(a), top + rr * Math.sin(a)]);
  }
  // down along the wall to the inlane's top (it ends there, above the slingshot: the ball drops into the inlane)
  line(56, top, 56, 600);
  // the same way at even steps (RAMP_STEP apart), so the ride goes at one pace
  const even = [pts[0]];
  let left = RAMP_STEP;
  for (let i = 1; i < pts.length; i++) {
    let [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    let d = Math.hypot(x1 - x0, y1 - y0);
    while (d >= left) {
      x0 += ((x1 - x0) * left) / d;
      y0 += ((y1 - y0) * left) / d;
      even.push([x0, y0]);
      d = Math.hypot(x1 - x0, y1 - y0);
      left = RAMP_STEP;
    }
    left -= d;
  }
  even.push(pts[pts.length - 1]);
  const out = Object.freeze((mirrored ? even.map(mirror) : even).map((p) => Object.freeze(p)));
  rampCache.set(mirrored, out);
  return out;
}
const RAMP_STEP = 6;
export const RAMP_WIDE = 0; // a ride still dark: the slide's mouth takes a ball this much further either side (6 in round 14; 0 since Mark's playtest: the slide wants aim)
export const RAMP_ARROW = 36; // the slide's soft arrow sits this far under its mouth (while a ride is still dark)
/** How long the slide is (table units). */
export const rampLength = (mirrored = false) => (rampPath(mirrored).length - 1) * RAMP_STEP;
/** Where the ride on the slide is at share `q` (0..1) of the way: { x, y, dx, dy } (dx, dy: the way it goes). */
export function rampAt(mirrored, q) {
  const pts = rampPath(mirrored);
  const f = Math.max(0, Math.min(1, q)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const k = f - i;
  const [x0, y0] = pts[i];
  const [x1, y1] = pts[i + 1];
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, dx: (x1 - x0) / len, dy: (y1 - y0) / len };
}
/** The ball let out at the slide's end: moving down the inlane (its direction, from the slope). */
export function rampExit(mirrored) {
  const end = rampPath(mirrored)[rampPath(mirrored).length - 1];
  const [[x0, y0], [x1, y1]] = lowerSide(false).outer;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = ((x1 - x0) / len) * (mirrored ? -1 : 1);
  const uy = (y1 - y0) / len;
  return { x: end[0], y: end[1], vx: ux * TABLES.zee.ramp.out, vy: uy * TABLES.zee.ramp.out };
}

/**
 * Everything the ball can touch on a table, built once per game: segments { a, b, t, e, kind, id } and circles
 * { x, y, r, e, kind, id }. Kinds: wall, arch, kicker (a slingshot's face), guide; bumper, star, post.
 */
export function buildTable(age, layout = 0, mirrored = false) {
  const cfg = AGES[cleanAge(age)];
  const tb = TABLES[cfg.table];
  const stars = layoutStars(cfg.table, layout, mirrored);
  const segs = [];
  const circles = [];
  const seg = (a, b, kind = 'wall', extra = {}) => segs.push({ a, b, t: WALL_T, e: 0.45, kind, id: `${kind}${segs.length}`, ...extra });
  // the outer walls and the arch over the top
  const low = lowerSide(cfg.outlanes);
  seg([XL, low.top], [XL, ARCH.cy]);
  const arch = archPoints();
  for (let i = 0; i + 1 < arch.length; i++) seg(arch[i], arch[i + 1], 'arch', { e: 0.25 });
  seg([XR, ARCH.cy], [XR, H + 40]);
  // the shooter lane's inner wall, which is also the field's right side
  seg([LANE_X, H + 40], [LANE_X, GATE.b[1]]);
  // the lower parts, left and right: the inlane's walls, the slingshot's two passive sides and its face
  for (const side of ['left', 'right']) {
    const m = side === 'left' ? (p) => p : mirror;
    for (const [a, b] of low.walls) seg(m(a), m(b), 'wall');
    // the face: its normal (the way it kicks) turned to the field, up and in
    const [fa, fc] = low.kicker.map(m);
    const len = Math.hypot(fc[0] - fa[0], fc[1] - fa[1]);
    const dir = side === 'left' ? 1 : -1;
    const n = [Math.abs(fc[1] - fa[1]) / len, -Math.abs(fc[0] - fa[0]) / len]; // the face's normal (left side)
    const up = Math.atan2(-n[1], n[0]) + SLING_UP;
    const kick = [dir * Math.cos(up), -Math.sin(up)];
    seg(fa, fc, 'kicker', { side, e: 0.5, kick });
    for (const [x, y, r] of low.posts) circles.push({ x: m([x, y])[0], y, r, e: 0.55, kind: 'post', id: `post-${side}` });
    // under the flipper's pivot, straight down: a ball below the flippers stays in the drain, never under the apron
    const piv = PIVOTS[side];
    seg([piv.x, piv.y + cfg.flipR[0]], [piv.x, H + 40], 'wall');
  }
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

/**
 * A new game on the table of `age`: the first ball on the spring, nothing lit (space: one lane); a setup other than
 * `avoid`. `calm` (reduced motion; the screen may change it as it goes): the sea's fish stays at its middle.
 */
export function newGame(age, seed = 1, avoid = -1, won = 0, calm = false, mode = 'endless') {
  const a = cleanAge(age);
  const cfg = AGES[a];
  const tb = TABLES[cfg.table];
  const { layout, mirror: mirrored } = pickSetup(cfg.table, seed, avoid);
  const stars = tb.layouts[layout].length + (tb.swim ? 1 : 0);
  const loops = loopsFor(tb, won);
  const st = {
    age: a,
    table: cfg.table,
    layout,
    mirror: mirrored, // the stars (and the sea's slide) left for right
    setup: setupCode(cfg.table, layout, mirrored),
    seed: seed >>> 0,
    geo: buildTable(a, layout, mirrored),
    ball: { x: LANE_CX, y: PLUNGER_TOP - cfg.R, vx: 0, vy: 0 },
    flippers: { left: { a: FLIP_REST, w: 0, up: false }, right: { a: FLIP_REST, w: 0, up: false } },
    phase: 'ready', // 'ready' (on the spring), 'play', 'hole' (in the hole a moment), 'ramp' (riding the slide), 'out' (ran out, the next one comes), 'done'
    pull: 0, // the spring: 0..1
    pulling: false,
    gate: false, // the lane's gate, closed once the ball is out on the field
    loops,
    lit: {
      stars: Array.from({ length: stars }, () => false),
      lanes: tb.lanes.map(() => false),
      loops: loops.map(() => false),
      ramps: Array.from({ length: rampsFor(tb, won) }, () => false),
      jackpot: jackpotFor(tb, won) ? [false] : [],
      friend: tb.friendGoal ? [false] : [], // the garden: the butterfly's first visit (all three flowers in bloom)
    },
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
    bloom: tb.bloom ? tb.bumpers.map(() => 0) : [], // the garden: petals on each flower bumper
    gift: null, // the garden's butterfly (a star) or space's satellite (the last goal) on its way to light it: { goal, i, at }
    ride: 0, // the sea: seconds into a ride on the slide (phase 'ramp')
    extra: [], // space: a second ball in play besides st.ball (the rocket ball), each with its own per-ball state
    rocket: false, // the rocket ball was launched this game
    charge: 0, // the sea and space: the lights in the ring round the hole (CHARGE_NEED full)
    chargeGift: null, // the hole's gift on its way: { goal, i, at }
    skill: null, // the skill shot's glowing zone on the round top for this ball: { a (angle), w (half its width) }
    skillAt: null, // where the ball last ran along the round top on its launch (an angle)
    calm: !!calm, // reduced motion: the fish stands still
    mode: cleanMode(a, mode), // 'endless' or 'balls' (MODES)
    ballsMax: cleanMode(a, mode) === 'balls' ? BALLS[a] : Infinity, // a game of balls: it ends once this many ran out unsaved
  };
  // space: one lane lit to begin with, a different one each game
  if (tb.lanes.length) st.lit.lanes[Math.floor(rng((seed ^ 0x5bd1e995) >>> 0)() * tb.lanes.length)] = true;
  newSkill(st, rng((seed ^ 0x9e3779b9) >>> 0));
  return st;
}

const SIDES = ['left', 'right'];
export const litCount = (st) => Object.values(st.lit).reduce((n, list) => n + list.filter(Boolean).length, 0);
export const allLit = (st) => Object.values(st.lit).every((list) => list.every(Boolean));
/** How many goals this game asks (the row at the top: stars, lanes, loops, the slide, the jackpot). */
export const goalsOf = (st) => Object.values(st.lit).reduce((n, list) => n + list.length, 0);

// The skill shot (6-10): a gold band sits somewhere on the gauge beside the spring (the same place for the whole game). Let the spring go
// while the gauge is inside the band and the launch is a skill shot: where the ball first leaves the round top (falling
// inward onto the field) it sparkles, and the dark star nearest that point lights. The band is in the gauge's own terms
// (how far the spring is pulled), so the same hold always does the same; a quick tap never reaches it. The glowing light on
// the round top sits where a pull in the middle of the band sends the ball (leaveAngle). 3-5: every launch sparkles,
// no timing asked. Missing it shows only which way the band was (a line for readers), never anything sad.
// Angles: π at the arch's left end, 1.5π at its top, 2π at its right end.
export const SKILL_RANGE = Object.freeze([Math.PI * 1.5, Math.PI * 1.76]);
export const SKILL_BAND = Object.freeze([0.3, 0.92]); // where on the gauge a band may sit (never at a tap, never at the very end)
let sampling = false; // (while leaveSamples plays its launches: no band, no angle asked)
function newSkill(st, rand) {
  const w = AGES[st.age].skill;
  st.skillAt = null;
  st.skillHit = false;
  if (w >= SKILL_ALWAYS) {
    const [, a1] = SKILL_RANGE;
    st.skill = { a: a1 - SKILL_SHOWN, w };
    return;
  }
  const [lo, hi] = SKILL_BAND;
  // (the band keeps its place for the whole game: a timing to learn, not to chase; a new game, another place)
  if (st.skillC == null) st.skillC = lo + w / 2 + rand() * (hi - lo - w);
  const c = st.skillC;
  st.skill = { band: [c - w / 2, c + w / 2], w, a: sampling ? -1 : leaveAngle(st.age, c) };
}
/** The point on the round top (where the ball runs along it) at angle `a`. */
export const archAt = (age, a, inset = 0) => {
  const r = ARCH.r - WALL_T - AGES[cleanAge(age)].R - inset;
  return { x: ARCH.cx + Math.cos(a) * r, y: ARCH.cy + Math.sin(a) * r };
};

/** The dark star nearest to (x, y) (where it is now), or -1. */
function nearestDark(st, x, y) {
  const list = starsOf(st);
  if (TABLES[st.table].swim) {
    const f = swimAt(st.table, st.time, st.calm);
    list.push([f.x, f.y, f.r]);
  }
  let best = -1;
  let bd = Infinity;
  list.forEach(([sx, sy], i) => {
    const d = Math.hypot(sx - x, sy - y);
    if (!st.lit.stars[i] && d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/** A star lit by something other than the ball (the butterfly's gift, a skill shot). */
function lightStar(st, ev, i, how) {
  if (i < 0 || st.lit.stars[i]) return false;
  st.lit.stars[i] = true;
  goalLit(st);
  ev.push({ kind: 'star', i, first: true, [how]: true });
  return true;
}

/**
 * A step with no ball in play (it waits on the spring, or a new one comes): the clocks of the quiet help, the
 * satellite and the last shot's growing pull stand still, so they count only time spent playing.
 */
function idle(st) {
  st.lastGoalAt += STEP;
  if (st.finale) st.finaleAt += STEP;
}

/** The goals still dark: [kind, index] each (stars, lanes, loops, the slide, the jackpot). */
export const darkGoals = (st) => Object.entries(st.lit).flatMap(([kind, list]) => list.flatMap((on, i) => (on ? [] : [[kind, i]])));

/**
 * Space's satellite: one goal left dark and none lit for `friendGift` seconds while the ball plays: it flies to that
 * goal (GIFT_TIME) and lights it. Never in the last shot (the moon's pull grows there).
 */
function friendCheck(st, ev) {
  const wait = TABLES[st.table].friendGift;
  // (the ball out on the field; never in a game of balls: there the child's own shots count)
  if (!wait || st.mode === 'balls' || st.gift || st.finale || st.phase !== 'play' || !st.gate || st.time - st.lastGoalAt < wait) return;
  const dark = darkGoals(st);
  if (dark.length !== 1) return;
  const [goal, i] = dark[0];
  st.gift = { goal, i, at: st.time + GIFT_TIME };
  ev.push({ kind: 'friendGift', goal, i });
}

/** The satellite lights the goal it flew to (whichever of that kind is still dark: a flip may have moved the lanes). */
function friendLights(st, ev, goal) {
  const k = (st.lit[goal] || []).findIndex((x) => !x);
  if (k < 0) return;
  if (goal === 'stars') {
    lightStar(st, ev, k, 'gift');
    return;
  }
  st.lit[goal][k] = true;
  goalLit(st);
  if (goal === 'lanes') {
    ev.push({ kind: 'lane', i: k, first: true, gift: true });
    if (TABLES[st.table].multiball && !st.rocket && st.lit.lanes.every(Boolean)) launchRocket(st, ev);
  } else if (goal === 'loops') ev.push({ kind: 'loop', side: 'left', i: k, first: true, gift: true });
  else if (goal === 'jackpot') ev.push({ kind: 'jackpot', gift: true });
  else ev.push({ kind: 'ramp', i: k, first: true, gift: true });
}

/** The ring round the hole fills by `n` (the sea and space); full, the hole sends its gift to a dark goal. */
/** Is there still something the ring round the hole could bring (a dark goal of its kinds)? Else it shows no more. */
export function chargeOpen(st) {
  const ch = TABLES[st.table].charge;
  return !!ch && !st.finale && ch.goals.some((g) => (st.lit[g] || []).some((x) => !x));
}

function chargeUp(st, ev, n, x = 0, y = 0) {
  const ch = TABLES[st.table].charge;
  // (nothing of its kinds left dark: the ring has nothing to bring, so it neither fills nor sounds)
  if (!ch || st.chargeGift || st.phase === 'done' || !chargeOpen(st)) return;
  // (space's jackpot with two balls in play: the moon's gold ring shows instead of the ring, which neither fills nor sounds)
  if (st.extra.length && st.lit.jackpot.length && !st.lit.jackpot[0]) return;
  st.charge = Math.min(ch.need, st.charge + n);
  ev.push({ kind: 'charge', n: st.charge, x, y }); // (x, y: where it came from, for the little spark to the ring)
  if (st.charge < ch.need) return;
  for (const goal of ch.goals) {
    const list = st.lit[goal] || [];
    const [hx, hy] = TABLES[st.table].hole;
    const i = goal === 'stars' ? nearestDark(st, hx, hy) : list.findIndex((x) => !x);
    if (i < 0) continue;
    st.chargeGift = { goal, i, at: st.time + CHARGE_FLY };
    ev.push({ kind: 'chargeGo', goal, i });
    return;
  }
}

/** The hole's gift arrives: its goal lights (or another dark one of that kind, if the ball lit it first); the ring starts again. */
function chargeLands(st, ev) {
  const g = st.chargeGift;
  st.chargeGift = null;
  st.charge = 0;
  if (g.goal === 'stars') {
    const [hx, hy] = TABLES[st.table].hole;
    lightStar(st, ev, g.i >= 0 && !st.lit.stars[g.i] ? g.i : nearestDark(st, hx, hy), 'charge');
  } else {
    const k = st.lit[g.goal][g.i] === false ? g.i : st.lit[g.goal].findIndex((x) => !x);
    if (k >= 0) {
      st.lit[g.goal][k] = true;
      goalLit(st);
      ev.push({ kind: 'lane', i: k, first: true, charge: true });
      if (TABLES[st.table].multiball && !st.rocket && st.lit.lanes.every(Boolean)) launchRocket(st, ev);
    }
  }
  ev.push({ kind: 'chargeDone' });
}

/** Is the ball saver on now (a ball that runs out comes back as if nothing happened)? */
export const saverOn = (st) => st.time - st.launchedAt <= AGES[st.age].saver || st.time <= st.saverBonus;
export const SAVER_BONUS = 3; // 6-10: each goal that lights holds the ball saver this many seconds more
export const GIFT_TIME = 1.4; // the garden: seconds the butterfly takes to fly to the star it lights
export const ROCKET_POWER = 0.72; // space: how hard the rocket ball is launched from the spring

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

/** Give the ball at least `kick` away from the thing along n (a bumper). */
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
      // a slingshot kicks only from its face (a ball touching it from the field side), up the field along the face's
      // normal, turned a little either way each time (never twice the same way)
      if (vin > 60 && dx * s.kick[0] + dy * s.kick[1] > 0.5 && ready(s.id, 0.15)) {
        const turn = (rand() * 2 - 1) * 0.16;
        const kx = s.kick[0] * Math.cos(turn) - s.kick[1] * Math.sin(turn);
        const ky = s.kick[0] * Math.sin(turn) + s.kick[1] * Math.cos(turn);
        const v = cfg.slingKick * (0.9 + rand() * 0.2);
        b.vx = kx * v;
        b.vy = ky * v;
        ev.push({ kind: 'sling', side: s.side });
        st.hits++;
      }
    } else if (vin > 420 && ready('wall', 0.12)) ev.push({ kind: 'wall', v: vin });
  }
  for (const o of st.geo.circles) {
    if (o.swim) {
      const f = swimAt(st.table, st.time, st.calm);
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
        // out from its middle, turned a little either way each time (a ball never bounces for ever between a bumper and
        // the round top above it)
        const turn = (rand() * 2 - 1) * 0.3;
        kickOut(b, dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn), cfg.bumperKick);
        ev.push({ kind: 'bumper', i: o.i });
        st.hits++;
        bloomHit(st, ev, o.i);
        chargeUp(st, ev, 1, o.x, o.y);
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
  for (const side of SIDES) {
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
    const hit = resolve(b, dx, dy, reach - d, om ? FLIP_E : FLIP_E_STILL, -om * ry, om * rx);
    if (om && hit > 150 && ready(`flip-${side}`, 0.15)) ev.push({ kind: 'flipHit', side });
  }
  const v = Math.hypot(b.vx, b.vy);
  if (v > cfg.vmax) {
    b.vx *= cfg.vmax / v;
    b.vy *= cfg.vmax / v;
  }
}

/** The garden: are enough flowers in bloom to call the butterfly (`giftAt`; drawn gold)? */
export function bloomFull(st) {
  const tb = TABLES[st.table];
  return !!tb.bloom && st.bloom.filter((n) => n >= tb.bloom).length >= (tb.giftAt || st.bloom.length);
}

/**
 * The garden's flowers bloom: each bumper hit makes a flower bloom (up to `bloom` each; a hit on a flower in full bloom
 * goes to the one with the fewest). `giftAt` of them in bloom: the butterfly flies to the dark star nearest the flowers
 * and lights it (GIFT_TIME later), then the flowers start again.
 */
function bloomHit(st, ev, hit) {
  const full = TABLES[st.table].bloom;
  if (!full || st.gift) return;
  const i = st.bloom[hit] < full ? hit : st.bloom.indexOf(Math.min(...st.bloom));
  if (st.bloom[i] >= full) return;
  st.bloom[i]++;
  ev.push({ kind: 'petal', i, n: st.bloom[i] });
  // every flower in bloom: the butterfly's gift, only while a star is still dark (else the flowers just stay in bloom)
  if (!bloomFull(st)) return;
  // (the garden: her first visit is a goal of its own; after that she brings a dark star)
  if (st.lit.friend.length && !st.lit.friend[0]) {
    st.gift = { goal: 'friend', i: -1, at: st.time + GIFT_TIME };
    ev.push({ kind: 'bloom', i: -1, goal: 'friend' });
    return;
  }
  const i2 = nearestDark(st, XC, 330);
  if (i2 >= 0) {
    st.gift = { goal: 'stars', i: i2, at: st.time + GIFT_TIME };
    ev.push({ kind: 'bloom', i: i2, goal: 'stars' });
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
  if (!band) {
    st.orbit = null;
    return;
  }
  if (!st.orbit) {
    if (!st.riding && st.gate && b.vy < 0 && b.y > ARCH.cy - 170) st.orbit = { side: b.x < ARCH.cx ? 'left' : 'right', t: st.time };
    return;
  }
  const side = st.orbit.side;
  // (with the quiet help, up a side to the top of the round top is enough)
  const far = helpOn(st) && st.lit.loops.some((x) => !x) ? 0 : 120;
  if ((side === 'left' && b.x > ARCH.cx + far) || (side === 'right' && b.x < ARCH.cx - far)) {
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

/** The skill shot (the ball just launched, riding along the round top): where it first leaves it, inside the zone or not. */
function skillCheck(st, ev) {
  if (!st.skill || !st.riding) return;
  const b = st.ball;
  const cfg = AGES[st.age];
  const d = Math.hypot(b.x - ARCH.cx, b.y - ARCH.cy);
  const touch = ARCH.r - WALL_T - cfg.R - 3;
  if (b.y < ARCH.cy && d >= touch) {
    st.skillAt = Math.atan2(b.y - ARCH.cy, b.x - ARCH.cx) + 2 * Math.PI;
    return;
  }
  if (st.skillAt === null || (d >= touch - 14 && b.y < ARCH.cy)) return;
  if (b.x > LANE_X) {
    // fell back over the lane (a launch too soft, back on the spring): the zone waits for the next try
    st.skillAt = null;
    return;
  }
  const { w, band } = st.skill;
  const hit = w >= SKILL_ALWAYS || st.skillHit;
  st.skill = null;
  if (!hit) {
    // (which way the band was: a hold a little longer or shorter next time)
    ev.push({ kind: 'skillMiss', way: band && st.skillQ < band[0] ? 'longer' : 'shorter' });
    return;
  }
  // a skill shot: it sparkles where the ball left the round top, and the dark star nearest that lights (3-5, where
  // every launch is one, and with no star left dark: a sparkle and a sound only, i -1)
  const a = st.skillAt;
  const p = archAt(st.age, a);
  const i = w >= SKILL_ALWAYS ? -1 : nearestDark(st, p.x, p.y);
  ev.push({ kind: 'skill', i, a });
  lightStar(st, ev, i, 'skill');
}

/** The quiet help: no new goal for HELP_AFTER seconds (never in the last shot, which has its own pull). */
// (a game of balls has no quiet help: there the child's own shots count; the last shot's pull still comes)
export const helpOn = (st) => !st.finale && st.mode !== 'balls' && st.time - st.lastGoalAt > HELP_WAIT[st.age];

/** A star still dark for the help to aim at (where it is now): [x, y, r, i], or null. */
export function helpTarget(st) {
  const tb = TABLES[st.table];
  const list = starsOf(st);
  if (tb.swim) {
    const f = swimAt(st.table, st.time + 0.55, st.calm);
    list.push([f.x, f.y, f.r]);
  }
  // a dark star with a clear way from the hole: the throw's arc (it rises over a bumper) never near a bumper
  const cfg = AGES[st.age];
  const [hx, hy, hr] = tb.hole;
  const clear = ([x, y, r]) => {
    const v = throwAt(cfg, hx, hy - hr * 0.2, x, y, r);
    for (let k = 1; k <= 12; k++) {
      const t = (THROW_T * k) / 13;
      const px = hx + v.vx * t;
      const py = hy - hr * 0.2 + v.vy * t + (cfg.g * t * t) / 2;
      if (tb.bumpers.some(([bx, by, br]) => Math.hypot(px - bx, py - by) < br + cfg.R + 6)) return false;
    }
    return true;
  };
  const i = list.findIndex((p, k) => !st.lit.stars[k] && clear(p));
  return i < 0 ? null : [...list[i], i];
}

/** The help's throw from the hole: the velocity that brings the ball down on a star at (x, y) THROW_T later. */
const THROW_T = 0.55;
function throwAt(cfg, x0, y0, x, y, r) {
  return { vx: (x - x0) / THROW_T, vy: (y - r * 0.5 - y0) / THROW_T - (cfg.g * THROW_T) / 2 };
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
  if (b.x < XL - 2 || b.x > XR + 2 || b.y < 0 || b.y > H + 40) return true;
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

/**
 * The launch speed for a spring pulled `p` (0..1; a launch is never softer than TAP_POWER): as high as the ball would
 * rise (table units). A tap leaves the round top on its right, past the lane (it always reaches the field); the longer
 * the hold, the further over the top it leaves; a full pull runs all the way round and down the left side. So the
 * hold decides where the ball first falls onto the field (the skill shot).
 */
export const LAUNCH_RISE = Object.freeze([930, 1105]); // at TAP_POWER, and at a full pull
export function launchSpeed(age, p) {
  const cfg = AGES[cleanAge(age)];
  const q = Math.max(0, Math.min(1, p));
  const [lo, hi] = LAUNCH_RISE;
  return Math.sqrt(2 * cfg.g * (lo + ((hi - lo) * (q - TAP_POWER)) / (1 - TAP_POWER)));
}

/**
 * Where a ball launched with the spring pulled `q` (0..1, as st.pull when let go) first leaves the round top: its angle
 * (as st.skillAt), or null. Found by playing that launch with the game's own physics (the ride is walls only, nothing
 * random), once per age and pull (to a hundredth). The skill shot's light on the round top sits where the middle of
 * the gauge's band sends the ball.
 */
const leaveCache = new Map();
export function leaveAngle(age, q) {
  const a = cleanAge(age);
  const qq = Math.round(Math.max(0, Math.min(1, q)) * 50) / 50; // (to a fiftieth: fewer launches to play)
  const key = `${a}:${qq}`;
  if (leaveCache.has(key)) return leaveCache.get(key);
  let st;
  sampling = true;
  try {
    st = newGame(a, 1);
  } finally {
    sampling = false;
  }
  st.skill = { a: -1, w: 0, band: [2, 2] }; // (a band nowhere: only where the ball leaves matters)
  st.pulling = true;
  st.pull = qq;
  const rand = rng(7);
  let at = null;
  for (let i = 0; i < 4 / STEP && at === null; i++) {
    for (const e of step(st, {}, rand)) if (e.kind === 'skillMiss' || e.kind === 'skill') at = st.skillAt;
    if (st.phase === 'ready' && i > 2) break; // (fell back onto the spring)
  }
  leaveCache.set(key, at);
  return at;
}

/** The skill shot's band on the gauge (pulls 0..1) as [from, to], or null (3-5: every launch counts; no ball waiting). */
export const skillBand = (st) => (st.skill && st.skill.band ? st.skill.band : null);

// ---------- more than one ball (space's multiball) ----------
// The main ball is st.ball with its own state on st (PER_BALL); a second ball lives in st.extra with the same fields,
// and the same physics runs for it by swapping its state in and out. While two are in play, one that runs out only
// goes (never "lost", never the saver): the other plays on as the main ball.
const PER_BALL = ['ball', 'gate', 'onFlipper', 'still', 'orbit', 'riding', 'rideCounted', 'holeArmed'];
function swap(st, e) {
  for (const k of PER_BALL) {
    const t = st[k];
    st[k] = e[k];
    e[k] = t;
  }
}
/** The balls in play: the main one, then the rocket ball (where each is, for the screen and the player). */
export const ballsOf = (st) => [st.ball, ...st.extra.map((e) => e.ball)];

/** The main ball is gone (ran out, or somewhere it can never be) while the rocket ball plays: that one becomes the main ball. */
function handOver(st, ev) {
  const e = st.extra.shift();
  swap(st, e);
  st.mainRocket = true; // (the ball playing on is the rocket ball: drawn as it was)
  if (e.hold > 0) {
    st.phase = 'hole';
    st.hole.wait = e.hold;
  }
  ev.push({ kind: 'extraGone' });
}

/** Space: the rocket ball shoots up the lane from the spring by itself (two balls in play). */
function launchRocket(st, ev) {
  const cfg = AGES[st.age];
  st.rocket = true;
  st.extra.push({ ball: { x: LANE_CX, y: PLUNGER_TOP - cfg.R, vx: 0, vy: -launchSpeed(st.age, ROCKET_POWER) }, gate: false, onFlipper: false, still: 0, orbit: null, riding: true, rideCounted: true, holeArmed: true, hold: 0 });
  ev.push({ kind: 'rocket' });
}

/** The jackpot (space, every other replay): a ball into the moon while two balls are in play. */
const jackpotDark = (st) => st.lit.jackpot.length > 0 && !st.lit.jackpot[0];

/** The hole took the ball (before the last shot): the jackpot with two in play; with it still dark, the moon sends another rocket ball. */
function holeTook(st, ev) {
  if (!jackpotDark(st)) return;
  if (st.extra.length) {
    st.lit.jackpot[0] = true;
    goalLit(st);
    ev.push({ kind: 'jackpot' });
  } else if (st.rocket && st.lit.lanes.every(Boolean)) launchRocket(st, ev);
}

/** Pop the ball (st.ball) out of the hole: up and away (space: up through the middle lane), or at a dark star with the help. */
function popOut(st, ev, rand) {
  const cfg = AGES[st.age];
  const [hx, hy, hr] = TABLES[st.table].hole;
  st.hole.cool = st.time + HOLE_COOL;
  st.ball.x = hx;
  st.ball.y = hy - hr * 0.2;
  if (TABLES[st.table].lanes.length) {
    // space: up through the middle lane, which the hole first turns dark if a dark one is left (it lines one up)
    const lanes = st.lit.lanes;
    for (let k = 0; k < lanes.length && st.lit.lanes[1] && !lanes.every(Boolean); k++) st.lit.lanes = [...st.lit.lanes.slice(1), st.lit.lanes[0]];
    if (st.lit.lanes !== lanes) ev.push({ kind: 'laneShift', side: 'left' });
    // (up through that lane and on at a slant to one side, over the planets, so it comes down a side: never straight
    // up and back into the moon, Mark's playtest of 25 Dec 2026)
    st.ball.vx = (rand() < 0.5 ? -1 : 1) * (POP_SLANT[0] + rand() * (POP_SLANT[1] - POP_SLANT[0]));
    st.ball.vy = -Math.sqrt(2 * cfg.g * 300);
  } else {
    // up and to one side, past the bumper above the hole
    st.ball.vx = (rand() < 0.5 ? -1 : 1) * (240 + rand() * 120);
    st.ball.vy = -Math.sqrt(2 * cfg.g * 200);
  }
  // the help: popped out towards a star still dark (thrown so it comes down on it)
  const aim = helpOn(st) ? helpTarget(st) : null;
  if (aim) {
    Object.assign(st.ball, throwAt(cfg, st.ball.x, st.ball.y, aim[0], aim[1], aim[2]));
    ev.push({ kind: 'aim', i: aim[3] });
  }
  st.still = 0;
  st.holeArmed = false; // (the hole takes this ball again only once it has been well away: HOLE_REARM)
  ev.push({ kind: 'pop' });
}

/** Two balls touching: pushed apart and bounced off each other (equal round balls, a little less than elastic). */
function knock(st, p, q, ev) {
  const R = AGES[st.age].R;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d >= 2 * R) return;
  const nx = d > 1e-6 ? dx / d : 1;
  const ny = d > 1e-6 ? dy / d : 0;
  const pen = (2 * R - d) / 2;
  p.x -= nx * pen;
  p.y -= ny * pen;
  q.x += nx * pen;
  q.y += ny * pen;
  const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
  if (vn >= 0) return;
  const j = (-(1 + 0.9) * vn) / 2;
  p.vx -= j * nx;
  p.vy -= j * ny;
  q.vx += j * nx;
  q.vy += j * ny;
  if (-vn > 200 && (st.cool.clack || 0) <= st.time) {
    st.cool.clack = st.time + 0.12;
    ev.push({ kind: 'clack' });
  }
}

/**
 * One substep for the ball now in st.ball (`c`: null for the main ball, else its extra). Returns 'done' (the last
 * shot), 'hole' (it dropped into the hole), 'ramp' (onto the slide) or null.
 */
function subMove(st, ev, rand, dt, c) {
  const cfg = AGES[st.age];
  const tb = TABLES[st.table];
  const b = st.ball;
  const px = b.x;
  const py = b.y;
  b.vy += cfg.g * dt;
  b.vx *= 1 - 0.04 * dt;
  b.vy *= 1 - 0.04 * dt;
  // never faster than the age's top speed, also from gravity alone in a substep (collide caps what a hit adds)
  const v = Math.hypot(b.vx, b.vy);
  if (v > cfg.vmax) {
    b.vx *= cfg.vmax / v;
    b.vy *= cfg.vmax / v;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  collide(st, ev, rand);
  // the hole: the ball rolling over its middle drops in (a moment's rest; once every star shines, the last shot)
  const [hx, hy, hr] = tb.hole;
  const toHole = Math.hypot(b.x - hx, b.y - hy);
  const helping = helpOn(st);
  // the hole only draws the ball in when it has something to throw it at (a dark star in sight, a dark lane above),
  // and while the jackpot waits for a ball with two in play
  const worth = (helping && (helpTarget(st) !== null || st.lit.lanes.some((x) => !x))) || (jackpotDark(st) && st.extra.length > 0);
  const busy = st.phase === 'hole' || st.extra.some((e) => e.hold > 0);
  if (!st.holeArmed && b.y > hy + (tb.rearm ?? HOLE_REARM)) st.holeArmed = true;
  const armed = st.holeArmed !== false; // (a ball never popped is armed)
  // (a long last shot: the glowing hole reaches further too, up to half as far again)
  // (the garden's last shot starts with a shorter reach, growing to the full one: a few flips, never a long hunt)
  const since = st.time - st.finaleAt;
  const base = st.finale && tb.finaleReach ? tb.finaleReach + (HOLE_PULL - tb.finaleReach) * Math.min(1, since / FINALE_GROW) : HOLE_PULL;
  const reach = base * (st.finale ? 1 + Math.min(0.5, since / 30) : 1);
  // (only on the field: never through the shooter lane's wall)
  if (!busy && armed && b.x < LANE_X && (st.finale || (worth && st.time >= st.hole.cool + 0.6)) && toHole < reach && toHole > 1) {
    // the last shot draws harder the longer it takes; the help draws more gently
    const grow = st.finale ? 1 + Math.min(2, (st.time - st.finaleAt) / 12) : 0.6;
    const pull = 2400 * grow * (1 - toHole / reach) * dt;
    b.vx += ((hx - b.x) / toHole) * pull;
    b.vy += ((hy - b.y) / toHole) * pull;
  }
  if (!busy && armed && st.time >= st.hole.cool && toHole < hr * 0.8 + (st.finale || worth ? cfg.R * 0.6 : 0)) {
    b.x = hx;
    b.y = hy;
    b.vx = 0;
    b.vy = 0;
    if (st.finale) {
      st.phase = 'done';
      ev.push({ kind: 'all', lost: st.lost, stars: starsFor(st.lost) });
      return 'done';
    }
    holeTook(st, ev);
    if (c) c.hold = HOLD_TIME;
    else {
      st.phase = 'hole';
      st.hole.wait = HOLD_TIME;
    }
    ev.push({ kind: 'hole' });
    return 'hole';
  }
  // the spinners at the foot of the round top, left and right: the ball rolling up or down through one spins it (a toy)
  if ((py - SPINNER_Y) * (b.y - SPINNER_Y) <= 0 && py !== b.y) {
    for (const side of SIDES) {
      const [x0, x1] = SPINNERS[side];
      // a ball going up fast by the side (through the spinner, or beside it, outside the bumpers) while a loop is
      // still dark gets a push over the top (always a little, more with the help)
      // (the sea: the whole side outside the bumpers; elsewhere the spinner itself, so space's lanes stay reachable)
      // (with the help, the sea's band is wider still)
      const lz = tb.loopZone ? tb.loopZone + (helping ? 60 : 0) : 0;
      const zone = lz ? (side === 'left' ? [XL, XL + lz] : [2 * XC - XL - lz, XR]) : [x0, x1];
      const [z0, z1] = zone;
      if (st.gate && !st.riding && b.x > z0 && b.x < z1 && b.vy < (helping ? 0 : -200) && st.lit.loops.some((x) => !x)) {
        b.vy = -Math.max(-b.vy, Math.min(cfg.vmax, Math.sqrt(2 * cfg.g * 560)));
        ev.push({ kind: 'boost', side });
      }
      if (b.x <= x0 || b.x >= x1) continue;
      ev.push({ kind: 'spin', side, v: Math.abs(b.vy) });
      // (a fast pass fills the ring round the hole by two)
      if (Math.abs(b.vy) > CHARGE_SPIN_V && (st.cool[`charge-${side}`] || 0) <= st.time) {
        st.cool[`charge-${side}`] = st.time + 0.35;
        chargeUp(st, ev, CHARGE_SPIN, (x0 + x1) / 2, SPINNER_Y);
      }
    }
  }
  // the lanes at the top light as the ball rolls through them (either way); all lit: the rocket ball (space)
  if (st.lit.lanes.length && (py - LANE_Y) * (b.y - LANE_Y) <= 0 && py !== b.y) {
    tb.lanes.forEach(([x0, x1], i) => {
      if (b.x <= x0 + LANE_GUIDE.t || b.x >= x1 - LANE_GUIDE.t || (st.cool[`lane${i}`] || 0) > st.time) return;
      st.cool[`lane${i}`] = st.time + 0.4;
      // a dark lane lights; through one that already shines nothing changes (a flip lines up a dark one)
      if (st.lit.lanes[i]) return;
      st.lit.lanes[i] = true;
      goalLit(st);
      ev.push({ kind: 'lane', i, first: true });
      if (tb.multiball && !st.rocket && st.lit.lanes.every(Boolean)) launchRocket(st, ev);
    });
  }
  // the sea's slide: a ball going up across its mouth fast enough rides it (with the help any ball going up)
  const rp = tb.ramp;
  if (rp && !c && b.vy < 0 && py > rp.y && b.y <= rp.y) {
    const [x0, x1] = st.mirror ? [2 * XC - rp.x1, 2 * XC - rp.x0] : [rp.x0, rp.x1];
    const help = helping && st.lit.ramps.some((x) => !x); // the help: a wider mouth, and any ball going up rides
    // (its rides done, it takes only a fast ball: the other goals get their shots too)
    const need = help ? rp.v * 0.3 : st.lit.ramps.every(Boolean) ? rp.vDone : rp.v;
    // (a ride still dark: the mouth a little wider, so an aimed shot pays off; the help wider still)
    const wide = help ? 24 : st.lit.ramps.some((x) => !x) ? RAMP_WIDE : 0;
    if (b.x > x0 - wide && b.x < x1 + wide && -b.vy >= need) {
      st.phase = 'ramp';
      st.ride = 0;
      st.orbit = null;
      const k = st.lit.ramps.findIndex((x) => !x);
      if (k >= 0) {
        st.lit.ramps[k] = true;
        goalLit(st);
      }
      ev.push({ kind: 'ramp', i: k, first: k >= 0 });
      return 'ramp';
    }
  }
  return null;
}

/** After the substeps, for the ball now in st.ball (`c` as in subMove). Returns true when that extra ball is gone. */
function afterMove(st, ev, rand, c) {
  const cfg = AGES[st.age];
  const b = st.ball;
  loopCheck(st, ev);
  if (!c) skillCheck(st, ev);
  // the lane's gate closes once the ball is out on the field; a soft launch that falls back waits on the spring again
  if (!st.gate && b.x < LANE_X - cfg.R - WALL_T) {
    st.gate = true;
    if (!c) st.launchedAt = st.time; // the ball saver counts from the moment the ball is out on the field
  }
  // (a ball down the lane onto the spring, the gate shut or not, always lands there: it never falls on below the table)
  if (b.x > LANE_X && b.y >= PLUNGER_TOP - cfg.R - 1 && b.vy >= 0) {
    if (c) b.vy = -launchSpeed(st.age, ROCKET_POWER); // (the rocket ball never waits: off again)
    else {
      st.phase = 'ready';
      st.gate = false;
      onSpring(st);
    }
    return false;
  }
  if (outside(st)) {
    st.resets++;
    if (c) return true;
    // two in play: the other ball plays on as the main one (as when one runs out)
    if (st.extra.length) {
      handOver(st, ev);
      return false;
    }
    st.phase = 'ready';
    st.gate = false;
    onSpring(st);
    ev.push({ kind: 'reset' });
    return false;
  }
  // an open outlane's kickback, still lit: the ball goes back up the outlane once (then the light is off for this ball)
  if (cfg.outlanes && b.y > KICKBACK_Y && b.vy > 0) {
    const side = b.x < OUT_GUIDE_X ? 'left' : b.x > 2 * XC - OUT_GUIDE_X ? 'right' : null;
    if (side && st.kickback[side]) {
      st.kickback[side] = false;
      b.vy = -Math.sqrt(2 * cfg.g * 640);
      b.vx = side === 'left' ? 30 : -30;
      ev.push({ kind: 'kickback', side });
    }
  }
  // ran out between the flippers (or down an outlane)
  if (b.y > DRAIN_Y && b.x < LANE_X) {
    // two in play: this one only goes; the other plays on as the main ball (never lost, never the saver)
    if (c) {
      ev.push({ kind: 'extraGone' });
      return true;
    }
    if (st.extra.length) {
      handOver(st, ev);
      return false;
    }
    // space's satellite on its way: it turns back (it comes again once a ball plays, the goal still dark)
    if (st.gift && !TABLES[st.table].bloom) {
      st.gift = null;
      ev.push({ kind: 'friendDone' });
    }
    // (a game of balls in its last shot, every goal shining: a ball that runs out never ends it, it comes back)
    const saved = saverOn(st) || (st.mode === 'balls' && st.finale);
    if (saved) st.saved++;
    else st.lost++;
    // a game of balls with none left: it ends calmly (what shines stays shining; the screen asks "Nog een keer?")
    if (!saved && st.lost >= st.ballsMax) {
      st.phase = 'done';
      st.gate = false;
      // (space's lane lit for free at the start is not the child's: never "1 of 7" for a child who lit nothing)
      const free = TABLES[st.table].lanes.length ? 1 : 0;
      ev.push({ kind: 'over', lit: Math.max(0, litCount(st) - free), goals: goalsOf(st) - free });
      return false;
    }
    st.phase = 'out';
    st.wait = saved ? SAVED_WAIT : SERVE_WAIT; // a saved ball is back quicker
    st.gate = false;
    ev.push({ kind: saved ? 'saved' : 'out', lost: st.lost });
    return false;
  }
  // lying still somewhere (never on a flipper: there the child plays it): a soft nudge
  if (Math.hypot(b.vx, b.vy) < STILL_SPEED && !st.onFlipper && b.x < LANE_X) {
    st.still += STEP;
    if (st.still > STILL_TIME) {
      st.still = 0;
      b.vx = (rand() < 0.5 ? -1 : 1) * (90 + rand() * 80);
      b.vy = -320;
      ev.push({ kind: 'nudge' });
    }
  } else st.still = 0;
  return false;
}

/** The balls in play this step, in substeps (all together, so two balls meet): `withMain` false while the main one rests. */
function moveBalls(st, ev, rand, from, withMain) {
  const tag = (n0) => {
    for (let j = n0; j < ev.length; j++) ev[j].extra = true;
  };
  // a rocket ball in the hole: kept a moment, then popped out again
  for (const e of st.extra) {
    if (e.hold > 0 && (e.hold -= STEP) <= 0) {
      e.hold = 0;
      swap(st, e);
      const n0 = ev.length;
      popOut(st, ev, rand);
      tag(n0);
      swap(st, e);
    }
  }
  const list = st.extra.filter((e) => !e.hold);
  if (withMain) list.push(null);
  if (!list.length) return;
  let n = 2;
  for (const c of list) {
    if (c) swap(st, c);
    n = Math.max(n, substeps(st));
    if (c) swap(st, c);
  }
  if (n > st.maxSub) st.maxSub = n;
  const dt = STEP / n;
  const fa = { left: st.flippers.left.a, right: st.flippers.right.a };
  const live = new Set(list);
  for (let k = 1; k <= n; k++) {
    for (const side of SIDES) st.flippers[side].a = from[side] + (fa[side] - from[side]) * (k / n);
    for (const c of list) {
      if (!live.has(c)) continue;
      if (c) swap(st, c);
      const n0 = ev.length;
      const r = subMove(st, ev, rand, dt, c);
      if (c) {
        tag(n0);
        swap(st, c);
      }
      if (r === 'done') {
        for (const side of SIDES) st.flippers[side].a = fa[side];
        return;
      }
      if (r) live.delete(c);
    }
    if (live.size > 1) {
      const bs = [...live].map((c) => (c ? c.ball : st.ball));
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) knock(st, bs[i], bs[j], ev);
    }
  }
  // the extra balls first (one may go), then the main one (which, running out, hands over to the other)
  for (const c of list) {
    if (!c || !live.has(c)) continue;
    swap(st, c);
    const n0 = ev.length;
    const gone = afterMove(st, ev, rand, c);
    tag(n0);
    swap(st, c);
    if (gone) c.gone = true;
  }
  st.extra = st.extra.filter((e) => !e.gone);
  if (withMain && live.has(null) && st.phase === 'play') afterMove(st, ev, rand, null);
}

/**
 * One fixed step. `input`: { left, right, pull } (held or not). Returns what happened, for sounds, the screen and
 * screen readers: flip, launch, bumper, sling, star, lane, loop, ramp, petal, bloom, skill, rocket, jackpot, wall,
 * saved, out, extraGone, ball, nudge, all, reset (an extra ball's events carry `extra: true`).
 */
export function step(st, input = {}, rand = Math.random) {
  const ev = [];
  if (st.phase === 'done') return ev;
  const cfg = AGES[st.age];
  st.time += STEP;
  // the flippers turn towards up or rest at their own speed
  const from = { left: st.flippers.left.a, right: st.flippers.right.a };
  for (const side of SIDES) {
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
  // the garden's butterfly reaches the star it flew to: it lights (if the ball did not light it first), the flowers start
  // again; space's satellite reaches the last goal: it lights
  // (the satellite lands only while a ball plays: a ball that runs out turns it back, see afterMove)
  if (st.gift && st.time >= st.gift.at && (TABLES[st.table].bloom || st.phase === 'play' || st.phase === 'hole')) {
    const g = st.gift;
    st.gift = null;
    if (TABLES[st.table].bloom) {
      st.bloom = st.bloom.map(() => 0);
      if (g.goal === 'friend') {
        if (!st.lit.friend[0]) {
          st.lit.friend[0] = true;
          goalLit(st);
          ev.push({ kind: 'friend', first: true });
        }
      } else lightStar(st, ev, g.i >= 0 && !st.lit.stars[g.i] ? g.i : nearestDark(st, XC, 330), 'gift');
      ev.push({ kind: 'bloomReset' });
    } else {
      friendLights(st, ev, g.goal);
      ev.push({ kind: 'friendDone' });
    }
  }
  friendCheck(st, ev);
  // (it lands only while a ball plays: never a rocket ball launched beside one waiting on the spring)
  // (and out on the field: never in the step after a launch, with the ball still in the shooter lane)
  if (st.chargeGift && st.time >= st.chargeGift.at && ((st.phase === 'play' && st.gate) || st.phase === 'hole')) chargeLands(st, ev);
  if (st.phase === 'hole') {
    // in the hole: kept a moment, then popped out upwards (the last shot: done)
    st.hole.wait -= STEP;
    if (st.hole.wait <= 0) {
      st.phase = 'play';
      popOut(st, ev, rand);
    }
  } else if (st.phase === 'ramp') {
    // on the slide: the ball rides it round (drawn, not simulated) and comes out into the inlane, onto the flipper
    const rp = TABLES[st.table].ramp;
    st.ride += STEP;
    if (st.ride >= rp.time) {
      Object.assign(st.ball, rampExit(st.mirror));
      st.phase = 'play';
      st.still = 0;
      st.riding = false;
      ev.push({ kind: 'rampOut' });
    } else {
      const p = rampAt(st.mirror, st.ride / rp.time);
      const v = rampLength(st.mirror) / rp.time;
      Object.assign(st.ball, { x: p.x, y: p.y, vx: p.dx * v, vy: p.dy * v });
    }
  } else if (st.phase === 'out') {
    idle(st);
    st.wait -= STEP;
    if (st.wait <= 0) {
      st.phase = 'ready';
      st.pull = 0;
      st.pulling = false;
      st.gate = false;
      st.balls++;
      st.mainRocket = false;
      st.kickback = { left: true, right: true };
      onSpring(st);
      newSkill(st, rand);
      ev.push({ kind: 'ball' });
    }
    return ev;
  } else if (st.phase === 'ready') {
    idle(st);
    if (input.pull) {
      st.pulling = true;
      st.pull = Math.min(1, st.pull + STEP / PULL_FULL);
    } else if (st.pulling) {
      // a true quick tap launches at TAP_POWER; any longer hold more, smoothly (the gauge, the ratchet and the launch agree)
      const p = TAP_POWER + (1 - TAP_POWER) * st.pull;
      // (the skill shot: let go with the gauge inside its band)
      st.skillQ = st.pull;
      st.skillHit = !!st.skill?.band && st.pull >= st.skill.band[0] && st.pull <= st.skill.band[1];
      st.pulling = false;
      st.pull = 0;
      onSpring(st);
      st.ball.vy = -launchSpeed(st.age, p);
      st.phase = 'play';
      st.launchedAt = st.time;
      st.riding = true; // the ride from the spring over the top is no loop
      st.rideCounted = false;
      st.skillAt = null;
      ev.push({ kind: 'launch', p });
      return ev;
    }
    onSpring(st);
    return ev;
  }
  // play (the main ball, and the rocket ball beside it); in the hole or on the slide only the rocket ball moves
  moveBalls(st, ev, rand, from, st.phase === 'play' && !ev.some((e) => e.kind === 'pop' && !e.extra));
  if (st.phase === 'done') return ev;
  // every star shines: the hole glows for the last shot
  if (!st.finale && allLit(st)) {
    st.finale = true;
    st.chargeGift = null; // (a gift on its way has nothing left to light)
    st.charge = 0;
    st.finaleAt = st.time;
    ev.push({ kind: 'finale' });
  }
  // a long last shot: the kickbacks light again (once)
  if (st.finale && cfg.outlanes && st.time - st.finaleAt > 20 && !st.finaleKick) {
    st.finaleKick = true;
    st.kickback = { left: true, right: true };
    ev.push({ kind: 'kickbackLit' });
  }
  return ev;
}

// ---------- a player for the tests (and the acceptance site's demo hook): flips when the ball comes near ----------

/**
 * A simple player: a flipper goes up when the ball is over it, out from the pivot, and coming down (or lying on it),
 * held a moment; the spring is pulled for a random while and let go. `skill` 0..1: how often it reacts in time. Pure: its state is `me`.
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
  // every ball in play (two in space's multiball), each with whether it lies on a flipper
  const balls = [[st.ball, st.onFlipper], ...st.extra.filter((e) => !e.hold).map((e) => [e.ball, e.onFlipper])];
  for (const side of ['left', 'right']) {
    if (me.hold[side] > 0) {
      me.hold[side] -= STEP;
      out[side] = true;
      continue;
    }
    const p = PIVOTS[side];
    const near = balls.some(([b, on]) => {
      const dx = (b.x - p.x) * (side === 'left' ? 1 : -1);
      // over the flipper, out from its pivot (a ball resting at the pivot, fed by the inlane, is let roll down it first)
      return dx > cfg.flipLen * 0.22 && dx < cfg.flipLen + cfg.R && b.y > p.y - 70 && b.y < p.y + 60 && (b.vy > -40 || on);
    });
    if (near && rand() < skill * 0.5) {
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
