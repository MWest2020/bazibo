// Verhalen (Stories): the scene lint. Nothing in a picture floats, and each story keeps its characters in their
// colours. Mark, 11 Dec 2026, on a sturgeon hanging in the air in front of the fishers of Kampen: "Dit kan natuurlijk
// niet. de vis zweeft voor de mensen... niets houdt hem vast. dit wordt gezien als instant ai-slop."
//
// Every thing of every scene stands on the ground of its background, lies in its water, or says in its options what
// holds it (scenes.js: `on` and `by`); a thing may only be in the air in a flying, jumping or falling pose. This does
// not see whether a hand really reaches a handle: that is for the eye (docs/games/verhalen.md, "Pictures that hold
// together"). It makes a picture that floats something in the air a failing test, not a matter of luck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORIES, scenesOf } from '../web/games/verhalen/stories.js';
import { SCENES as BASE_SCENES, KUNST_SCENES, KUNST2_SCENES, FLOORS, MARKS, AFLOAT, AIR_POSES, FAR_SCALE, WALLED } from '../web/games/verhalen/scenes.js';

// every rule holds for the pages as players see them and for the pages redrawn behind 'verhalen-kunst' (Mark's visual check
// of 22 Dec 2026), which replace theirs while the flag is on
const VARIANTS = [
  ['', BASE_SCENES],
  [" ('verhalen-kunst')", Object.freeze({ ...BASE_SCENES, ...KUNST_SCENES })],
  // and those drawn again behind 'verhalen-kunst-2' (the second look, 23 Dec 2026), on top of 'verhalen-kunst' as the app draws them
  [" ('verhalen-kunst-2')", Object.freeze({ ...BASE_SCENES, ...KUNST_SCENES, ...KUNST2_SCENES })],
];
import { BACKGROUND_IDS, THINGS } from '../web/games/verhalen/art.js';

/** A closed path of the backgrounds (M L H V Q T, absolute or relative, Z) as a polygon of points. */
function polygon(d) {
  const pts = [];
  let x = 0;
  let y = 0;
  let cx = 0; // the last control point, for T
  let cy = 0;
  let prevQ = false;
  const quad = (x1, y1, x2, y2) => {
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      pts.push([(1 - t) ** 2 * x + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) ** 2 * y + 2 * t * (1 - t) * y1 + t * t * y2]);
    }
    [cx, cy, x, y, prevQ] = [x1, y1, x2, y2, true];
  };
  const toks = d.match(/[MLHVQTZmlhvqtz]|-?\d*\.?\d+/g);
  let cmd = '';
  for (let i = 0; i < toks.length; ) {
    if (/[A-Za-z]/.test(toks[i])) cmd = toks[i++];
    const n = () => Number(toks[i++]);
    const rel = cmd === cmd.toLowerCase();
    const bx = rel ? x : 0;
    const by = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
      case 'L': {
        x = bx + n();
        y = by + n();
        pts.push([x, y]);
        prevQ = false;
        break;
      }
      case 'H':
        x = bx + n();
        pts.push([x, y]);
        prevQ = false;
        break;
      case 'V':
        y = (rel ? y : 0) + n();
        pts.push([x, y]);
        prevQ = false;
        break;
      case 'Q': {
        const x1 = bx + n();
        const y1 = by + n();
        quad(x1, y1, bx + n(), by + n());
        break;
      }
      case 'T': {
        const x1 = prevQ ? 2 * x - cx : x;
        const y1 = prevQ ? 2 * y - cy : y;
        quad(x1, y1, bx + n(), by + n());
        break;
      }
      case 'Z':
        break;
      default:
        throw new Error(`path command ${cmd}`);
    }
  }
  return pts;
}

const inside = (region, px, py) => {
  if (Array.isArray(region) && typeof region[0] === 'number') {
    const [ex, ey, rx, ry] = region;
    return ((px - ex) / rx) ** 2 + ((py - ey) / ry) ** 2 <= 1;
  }
  const poly = polygon(region);
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

/** What the background has at (x, y): the last region painted there ('ground', 'far', 'water', 'perch', 'wall'), or 'sky'. */
const surface = (bg, x, y) => {
  let what = 'sky';
  for (const [kind, region] of FLOORS[bg]) if (inside(region, x, y)) what = kind;
  return what;
};

// a thing's feet may sit a few pixels above the edge they stand on (the outlines are round)
const SINK = 6;
const NEAR = 160; // a holder or a thing to stand on is this close (in x), or it is not the one

test('the polygon of a background edge follows its curve', () => {
  assert.equal(surface('meadow', 200, 280), 'ground');
  assert.equal(surface('meadow', 200, 150), 'sky');
  assert.equal(surface('pond', 200, 250), 'water');
  assert.equal(surface('pond', 30, 210), 'ground');
  assert.equal(surface('dyke', 40, 250), 'ground', 'the dyke is painted over the water');
  assert.equal(surface('dyke', 300, 250), 'water');
  assert.equal(surface('river', 200, 220), 'water');
  assert.equal(surface('river', 200, 280), 'ground');
  assert.equal(surface('oak', 180, 114), 'perch');
  assert.equal(surface('meadow', 60, 200), 'far', 'the far meadow, behind the near one');
});

for (const [variant, SCENES] of VARIANTS) {
  test(`every background of a scene says where things can stand${variant}`, () => {
    for (const id of BACKGROUND_IDS) if (Object.values(SCENES).some((sc) => sc.bg === id)) assert.ok(Object.hasOwn(FLOORS, id), `FLOORS.${id}`);
    for (const id of Object.keys(FLOORS)) assert.ok(BACKGROUND_IDS.includes(id), `FLOORS.${id}: no such background`);
  });
}

for (const [variant, SCENES] of VARIANTS) {
  test(`nothing floats: every thing stands on the ground, lies in the water, or says what holds it${variant}`, () => {
    const ON = ['ground', 'water', 'air', 'on', 'held', 'perch', 'wall'];
    const wrong = [];
    for (const s of STORIES) {
      for (const id of scenesOf(s)) {
        const sc = SCENES[id];
        sc.items.forEach(([kind, x, y, sc2 = 1, o = {}], i) => {
          const tag = `${id} #${i} ${kind}`;
          if (MARKS.includes(kind) && !o.on) return;
          // a held pose is never on its own: the scene says who holds it
          const on = o.on || (o.pose === 'held' ? 'held' : AFLOAT.includes(kind) || o.float ? 'water' : 'ground');
          if (!ON.includes(on)) return wrong.push(`${tag}: on '${on}'?`);
          if (on === 'air') {
            if (!AIR_POSES.includes(o.pose)) wrong.push(`${tag}: in the air without a flying, jumping or falling pose`);
            return;
          }
          if (on === 'on' || on === 'held') {
            const others = sc.items.filter(([k], j) => j !== i && k === o.by);
            if (!o.by || !others.length) return wrong.push(`${tag}: ${on} by '${o.by}', which is not in the scene`);
            if (!others.some(([, bx]) => Math.abs(bx - x) <= NEAR)) wrong.push(`${tag}: ${on} by a ${o.by} too far away`);
            if (on === 'on' && !others.some(([, , byy]) => byy >= y - SINK)) wrong.push(`${tag}: stands on a ${o.by} that is above it`);
            return;
          }
          const here = surface(sc.bg, x, Math.min(y + SINK, 299));
          if (on === 'ground' && here === 'far') {
            if (sc2 > FAR_SCALE) wrong.push(`${tag} at ${x},${y}: on the far ground, but drawn as big as near (x${sc2})`);
          } else if (here !== on) wrong.push(`${tag} at ${x},${y}: wants ${on}, the background has ${here} there`);
        });
      }
    }
    assert.deepEqual(wrong, []);
  });
}

// ---- the characters keep their colours within a story ----

const COLOURED = { bird: 'colour', mouse: 'fur', earthling: 'coat' };
for (const [variant, SCENES] of VARIANTS) {
  test(`a story's characters keep their colours: one bird is one colour, the people are their cast${variant}`, () => {
    for (const s of STORIES) {
      const items = scenesOf(s).flatMap((id) => SCENES[id].items);
      // a bird that comes back is the same bird: one colour per story
      const birds = new Set(items.filter(([k]) => k === 'bird').map(([, , , , o = {}]) => o.colour || '#4f8fe0'));
      assert.ok(birds.size <= 1, `${s.id}: birds in ${[...birds].join(', ')}`);
      // the people are drawn from their cast (who), never coloured in a scene
      for (const [k, , , , o = {}] of items) {
        if (k === 'folk' || k === 'person') {
          assert.ok(o.who, `${s.id}: a ${k} without a who`);
          for (const c of ['coat', 'hair', 'trousers', 'colour', 'fur']) assert.ok(!(c in o), `${s.id}: ${k} ${o.who} coloured in the scene (${c})`);
        } else if (!(k in COLOURED)) {
          for (const c of ['coat', 'hair', 'colour', 'fur']) assert.ok(!(c in o), `${s.id}: ${k} coloured in the scene (${c})`);
        }
      }
      // mice come in two furs, the earth folk in their three coats: no stray colours
      const furs = new Set(items.filter(([k]) => k === 'mouse').map(([, , , , o = {}]) => o.fur || '#b8b3cc'));
      for (const f of furs) assert.ok(['#b8b3cc', '#cdb8a4'].includes(f), `${s.id}: a mouse in ${f}`);
      const coats = new Set(items.filter(([k]) => k === 'earthling').map(([, , , , o = {}]) => o.coat || '#8a6a4a'));
      for (const c of coats) assert.ok(['#8a6a4a', '#6a7a4a', '#9a5a3a'].includes(c), `${s.id}: an earthling in ${c}`);
    }
  });
}

for (const [variant, SCENES] of VARIANTS) {
  test(`the support words in the scenes are the ones the lint knows${variant}`, () => {
    for (const [id, sc] of Object.entries(SCENES)) {
      for (const [kind, , , , o = {}] of sc.items) {
        if ('by' in o) assert.ok(['on', 'held'].includes(o.on), `${id}: ${kind} has a by but is not on or held`);
        if ('in' in o) assert.ok(o.on === 'on' && o.in === true, `${id}: ${kind} is in something only as on: 'on', in: true`);
        if ('behind' in o) assert.ok(['on', 'held'].includes(o.on) && o.behind === true, `${id}: ${kind} is behind its holder only as on or held, behind: true`);
        if (o.on === 'air') assert.ok(AIR_POSES.includes(o.pose), `${id}: ${kind} in the air`);
      }
    }
  });
}

// ---- what the eye saw and this lint did not (Mark, 13 Dec 2026, after #349 had passed every scene) ----
// "Beiaard the horse, de broers zitten erin ipv erop gezadeld" and, of Lotte at the window, "er is een zwevend raam".
// tools/verhalen_shots.py renders every page to look at; these rules catch the kinds of mistake that were found.

for (const [variant, SCENES] of VARIANTS) {
  test(`a thing on or held by another is drawn after it, in front; only a thing that sits in it or rests behind it comes first${variant}`, () => {
    const wrong = [];
    for (const [id, sc] of Object.entries(SCENES)) {
      sc.items.forEach(([kind, x, , , o = {}], i) => {
        if (!['on', 'held'].includes(o.on)) return;
        // its holder: the nearest other thing of that kind (several lilies, elephants or fishers in one scene)
        const near = sc.items.map(([k, hx], j) => ({ k, j, d: Math.abs(hx - x) })).filter(({ k, j, d }) => k === o.by && j !== i && d <= NEAR);
        if (!near.length) return; // the floating test names it
        const { j } = near.sort((a, b) => a.d - b.d || a.j - b.j)[0];
        const first = o.in || o.behind;
        if (first ? j < i : j > i) wrong.push(`${id} #${i} ${kind}: ${o.in ? 'in' : o.behind ? 'behind' : o.on} its ${o.by} (#${j}), but drawn ${first ? 'after' : 'before'} it`);
      });
    }
    assert.deepEqual(wrong, []);
  });
}

/** The rects of an SVG string, as numbers: [{ x, y, w, h }]. */
const rects = (svg) => [...svg.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }));

for (const [variant, SCENES] of VARIANTS) {
  test(`a window seen from outside sits in a wall that stands on the ground and runs out of the picture on both sides${variant}`, () => {
    for (const [id, sc] of Object.entries(SCENES)) {
      for (const [kind, x, y, s = 1, o = {}] of sc.items) {
        if (!WALLED.includes(kind) || o.sill) continue;
        const [wall, ...rest] = rects(THINGS[kind](o));
        assert.ok(wall, `${id}: ${kind} draws no wall`);
        assert.ok(wall.y + wall.h >= 0, `${id}: ${kind}'s wall does not reach the ground`);
        assert.ok(x + wall.x * s <= 0 && x + (wall.x + wall.w) * s >= 400, `${id}: ${kind}'s wall ends inside the picture: it would hang in the air`);
        assert.ok(y + (wall.y + wall.h) * s >= 300 - 6, `${id}: ${kind}'s wall stops above the bottom of the picture`);
        // and every other rect of it (the window, the shutters) lies inside that wall
        for (const r of rest) assert.ok(r.x >= wall.x && r.x + r.w <= wall.x + wall.w && r.y >= wall.y && r.y + r.h <= wall.y + wall.h, `${id}: a part of ${kind} sticks out of its wall`);
      }
    }
  });
}

test('a rider sits on the horse: the body first, then the blanket, then each brother with a leg over the side', () => {
  for (const riders of [0, 1, 2, 3, 4]) {
    for (const pose of ['stand', 'run', 'jump']) {
      const svg = THINGS.horse({ riders, pose });
      const body = svg.indexOf('height="52"'); // the horse's body
      const legs = [...svg.matchAll(/stroke="#4a3f6b"/g)].map((m) => m.index); // a brother's leg (his trousers)
      const seats = [...svg.matchAll(/<g transform="translate\(-?[\d.]+ -112\)">/g)].map((m) => m.index); // a brother, seated on the back
      assert.ok(body >= 0, 'the body');
      assert.equal(seats.length, riders, `${riders} riders, ${pose}`);
      assert.equal(legs.length, riders, `${riders} riders, ${pose}: one leg over the side each`);
      for (const at of [...legs, ...seats]) assert.ok(at > body, `${riders} riders, ${pose}: a rider drawn before (inside) the horse's body`);
      if (riders) assert.ok(svg.indexOf('fill="#e85d75" stroke') > body && svg.indexOf('fill="#e85d75" stroke') < Math.min(...seats), 'the blanket lies on the body, under the riders');
    }
  }
});
