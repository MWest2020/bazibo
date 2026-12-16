// Leren tekenen: the lines of a lesson as SVG path data, and the pure geometry around them. Pure, tested in
// tests/tekenles.test.js (no DOM: the paths are read here, not by the browser).
//
// A lesson's step is one `d` string in a page of 100 x 100 units (the drawing page is square). Only absolute
// commands are used and read: M, L, H, V, C, Q and Z. A step may hold several pieces (two ears: two M's). The
// helpers below write such strings (a circle, an ellipse, an arc, a line, a closed shape, a rounded box, what shows
// of a part behind another); the drawings are made with them in tools/tekenles-drawings.mjs and kept as plain data
// (drawings.js), a list of `d` strings.
//
// Every circle starts at its top and goes round to the left first (counter-clockwise on the screen), the way
// most children start one; the animated example and the hint dot (tekenles.js) follow that start.

/** The page: 0..SIZE in both directions. */
export const SIZE = 100;

const r1 = (v) => Math.round(v * 10) / 10;
const pt = (x, y) => `${r1(x)} ${r1(y)}`;

/**
 * An ellipse round (cx, cy) with radii rx, ry: four cubic quarters, from the top to the left and round. `rot`
 * (degrees, clockwise on the screen) tilts it round its middle (a panda's eye patch); its start tilts with it.
 */
export function ellipse(cx, cy, rx, ry, rot = 0) {
  const k = 0.5523;
  const a = (rot * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const p = (dx, dy) => pt(cx + dx * c - dy * s, cy + dx * s + dy * c);
  return (
    `M${p(0, -ry)}` +
    `C${p(-k * rx, -ry)} ${p(-rx, -k * ry)} ${p(-rx, 0)}` +
    `C${p(-rx, k * ry)} ${p(-k * rx, ry)} ${p(0, ry)}` +
    `C${p(k * rx, ry)} ${p(rx, k * ry)} ${p(rx, 0)}` +
    `C${p(rx, -k * ry)} ${p(k * rx, -ry)} ${p(0, -ry)}Z`
  );
}

/** The point at angle `deg` on an ellipse (0 to the right, 90 straight down, as on the screen): where lines join it. */
export function onEllipse(cx, cy, rx, ry, deg) {
  const a = (deg * Math.PI) / 180;
  return [r1(cx + rx * Math.cos(a)), r1(cy + ry * Math.sin(a))];
}

/** A circle: an ellipse with equal radii. */
export const circle = (cx, cy, r) => ellipse(cx, cy, r, r);

/**
 * A piece of an ellipse from angle a0 to a1 (degrees; 0 is to the right, 90 straight down, as on the screen),
 * in cubic pieces of at most 90 degrees. a1 < a0 goes the other way round.
 */
export function arc(cx, cy, rx, ry, a0, a1) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90));
  const step = ((a1 - a0) / n) * (Math.PI / 180);
  const at = (a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  const dir = (a) => [-rx * Math.sin(a), ry * Math.cos(a)];
  const k = (4 / 3) * Math.tan(step / 4);
  let a = a0 * (Math.PI / 180);
  let out = `M${pt(...at(a))}`;
  for (let i = 0; i < n; i++) {
    const b = a + step;
    const [x0, y0] = at(a);
    const [x3, y3] = at(b);
    const [dx0, dy0] = dir(a);
    const [dx3, dy3] = dir(b);
    out += `C${pt(x0 + k * dx0, y0 + k * dy0)} ${pt(x3 - k * dx3, y3 - k * dy3)} ${pt(x3, y3)}`;
    a = b;
  }
  return out;
}

/** A line through the points, open. */
export const line = (...pts) => `M${pts.map(([x, y]) => pt(x, y)).join('L')}`;

/** A closed shape through the points (back to the first). */
export const shape = (...pts) => `${line(...pts)}Z`;

/** A box with rounded corners, from its top left going right. */
export function rbox(x, y, w, h, r) {
  return (
    `M${pt(x + r, y)}L${pt(x + w - r, y)}Q${pt(x + w, y)} ${pt(x + w, y + r)}L${pt(x + w, y + h - r)}` +
    `Q${pt(x + w, y + h)} ${pt(x + w - r, y + h)}L${pt(x + r, y + h)}Q${pt(x, y + h)} ${pt(x, y + h - r)}` +
    `L${pt(x, y + r)}Q${pt(x, y)} ${pt(x + r, y)}Z`
  );
}

/** A spiral round (cx, cy) from radius r0 down to r1 in `turns` turns, starting at angle a0 (degrees). */
export function spiral(cx, cy, r0, r1, turns, a0 = 90) {
  const n = Math.max(8, Math.round(turns * 28));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const a = (a0 + f * turns * 360) * (Math.PI / 180);
    const r = r0 + (r1 - r0) * f;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return line(...pts);
}

/** Several pieces as one step. */
export const join = (...ds) => ds.join('');

/** A star with `n` points round (cx, cy), the points at radius r, the dips at r * dip, the first point straight up. */
export function star(cx, cy, r, n = 5, dip = 0.45) {
  return shape(
    ...Array.from({ length: n * 2 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const rr = i % 2 ? r * dip : r;
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    }),
  );
}

/** Path `d` mirrored left to right round x = `axis` (the page's middle): the other ear, the other wing. */
export function mirror(d, axis = SIZE / 2) {
  const pieces = parsePath(d);
  if (!pieces) return '';
  const f = ([x, y]) => pt(2 * axis - x, y);
  return pieces
    .map(({ start, segs, closed }) => {
      let out = `M${f(start)}`;
      segs.forEach(({ c, p }, i) => {
        if (closed && i === segs.length - 1 && c === 'L' && p[0][0] === start[0] && p[0][1] === start[1]) return;
        out += `${c}${p.map(f).join(' ')}`;
      });
      return closed ? `${out}Z` : out;
    })
    .join('');
}

/**
 * Pieces that meet end to end (what shows of a cloud of round bumps, cut by clip()) as one line: from the first
 * piece on, the piece that starts or ends where the line is goes next (turned round if need be), so the child
 * draws the outline round in one go, with one start dot. Closed (Z) when it comes back to its start.
 */
export function chain(d, near = 0.3) {
  const left = flatten(d);
  if (!left.length) return '';
  const close = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= near;
  let run = left.shift();
  const out = [];
  while (left.length) {
    const end = run[run.length - 1];
    const i = left.findIndex((p) => close(p[0], end) || close(p[p.length - 1], end));
    if (i < 0) {
      out.push(run);
      run = left.shift();
      continue;
    }
    const next = left.splice(i, 1)[0];
    run = run.concat((close(next[0], end) ? next : next.slice().reverse()).slice(1));
  }
  out.push(run);
  return out
    .map((r) => {
      const shut = r.length > 2 && close(r[0], r[r.length - 1]);
      const pts = shut ? r.slice(0, -1) : r;
      return `M${pts.map(([x, y]) => pt(x, y)).join('L')}${shut ? 'Z' : ''}`;
    })
    .join('');
}

/** A sausage from a to b, r thick on each side, round at both ends (an arm, a leg): closed, to clip(). */
export function capsule([ax, ay], [bx, by], r) {
  const t = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const side = (x, y, deg) => [x + r * Math.cos((deg * Math.PI) / 180), y + r * Math.sin((deg * Math.PI) / 180)];
  const tail = (d) => d.replace(/^M[^C]*/, '');
  return `${line(side(ax, ay, t + 90), side(bx, by, t + 90))}${tail(arc(bx, by, r, r, t + 90, t - 90))}L${pt(...side(ax, ay, t - 90))}${tail(arc(ax, ay, r, r, t - 90, t - 270))}Z`;
}

/**
 * A band along the curve p0 -> p3 (a cubic, p1 and p2 its pulls), w0 wide at its start and w1 at its end, round at
 * the end: a trunk, a tail. Closed, its start meant to go behind something (clip()). Bend it gently: where the curve
 * turns tighter than half its width, its inner side folds.
 */
export function ribbon(p0, p1, p2, p3, w0, w1, n = 24) {
  const at = (t) => {
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  };
  const left = [];
  const right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [x, y] = at(t);
    const u = 1 - t;
    // the curve's direction here: its derivative
    const [dx, dy] = [0, 1].map((k) => 3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k]));
    const len = Math.hypot(dx, dy) || 1;
    const half = (w0 + (w1 - w0) * t) / 2;
    const nx = -dy / len;
    const ny = dx / len;
    left.push([x + nx * half, y + ny * half]);
    right.push([x - nx * half, y - ny * half]);
  }
  const [ex, ey] = p3;
  const [lx, ly] = left[n];
  const a0 = (Math.atan2(ly - ey, lx - ex) * 180) / Math.PI;
  const cap = arc(ex, ey, w1 / 2, w1 / 2, a0, a0 - 180).replace(/^M[^C]*/, '');
  return `${line(...left)}${cap}L${right.reverse().map(([x, y]) => pt(x, y)).join('L')}Z`;
}

/** Is point p inside the closed path(s) `shapeD` (even-odd over its pieces, curves flattened)? */
function insideShape(polys, [x, y]) {
  let inside = false;
  for (const poly of polys) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/**
 * What shows of line(s) `d` with the closed shapes `fronts` (path strings) in front of it: the parts outside every
 * front, each its own piece (`keep: 'inside'` keeps the parts inside one instead: a line across a shape, ending
 * on its edge). How a part behind another is drawn without crossing it: a dog's ear behind its head ends exactly on
 * the head's outline. The pieces come back as short straight bits (every curve flattened), their ends on the
 * fronts' outlines to within a tenth of a unit (the page's rounding). Pieces shorter than `min` units are left out.
 */
export function clip(d, fronts, { keep = 'outside', min = 1 } = {}) {
  const shapes = (Array.isArray(fronts) ? fronts : [fronts]).map((f) => {
    const polys = flatten(f);
    return { polys, box: bounds(polys) };
  });
  const hidden = (p) => {
    const inAny = shapes.some(({ polys, box }) => p[0] >= box.x0 && p[0] <= box.x1 && p[1] >= box.y0 && p[1] <= box.y1 && insideShape(polys, p));
    return keep === 'outside' ? inAny : !inAny;
  };
  const out = [];
  const polys = flatten(d).map((p) => subdivide(p, 0.5));
  for (const poly of polys) {
    let run = [];
    const end = () => {
      if (run.length > 1) out.push(run);
      run = [];
    };
    let prevHidden = hidden(poly[0]);
    if (!prevHidden) run.push(poly[0]);
    for (let i = 1; i < poly.length; i++) {
      const a = poly[i - 1];
      const b = poly[i];
      const h = hidden(b);
      if (h !== prevHidden) {
        // where the edge is: halve the bit until it is a hundredth of a unit
        let lo = 0;
        let hi = 1;
        for (let k = 0; k < 20; k++) {
          const mid = (lo + hi) / 2;
          const m = [a[0] + (b[0] - a[0]) * mid, a[1] + (b[1] - a[1]) * mid];
          if (hidden(m) === prevHidden) lo = mid;
          else hi = mid;
        }
        const f = prevHidden ? hi : lo;
        const e = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        if (prevHidden) run = [e];
        else {
          run.push(e);
          end();
        }
      }
      if (!h) run.push(b);
      prevHidden = h;
    }
    end();
  }
  // a closed line that starts where it shows: its first and last run are one piece
  return join(
    ...mergeRuns(out, polys)
      .filter((r) => polyLength(r) >= min)
      .map((r) => {
      const pts = simplify(r, 0.08);
      return `M${pts.map(([x, y]) => pt(x, y)).join('L')}`;
    }),
  );
}

/** A polyline with points added on every bit longer than `gap`, its own corners kept exactly (a sharp tip stays sharp). */
function subdivide(pts, gap) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / gap));
    for (let k = 1; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
    out.push(pts[i]);
  }
  return out;
}

/** A polyline with the points left out that lie within `tol` of the line past them (Douglas-Peucker). */
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = -1;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const dist = len < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
    if (dist > far) {
      far = dist;
      at = i;
    }
  }
  if (far <= tol) return [a, b];
  return [...simplify(pts.slice(0, at + 1), tol).slice(0, -1), ...simplify(pts.slice(at), tol)];
}

/** Runs cut from a closed piece where its start shows: join the last run to the first (one line, not two). */
function mergeRuns(runs, polys) {
  const out = runs.slice();
  for (const poly of polys) {
    const s = poly[0];
    const e = poly[poly.length - 1];
    if (Math.hypot(s[0] - e[0], s[1] - e[1]) > 1e-6) continue;
    const first = out.findIndex((r) => r[0] === poly[0]);
    const last = out.findIndex((r) => r[r.length - 1] === poly[poly.length - 1]);
    if (first >= 0 && last >= 0 && first !== last) {
      out[last] = [...out[last], ...out[first].slice(1)];
      out.splice(first, 1);
    }
  }
  return out;
}

// ---------- reading a path ----------

const TOKEN = /[MLHVCQZ]|-?(?:\d+\.?\d*|\.\d+)/g;
const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };
/** Only these characters: the absolute commands, numbers, spaces and commas. */
export const PATH_RE = /^[MLHVCQZ0-9 .,-]+$/;

/**
 * The pieces of a path as control points: [{ start: [x, y], segs: [{ c: 'L'|'C'|'Q', p: [[x, y], ...] }], closed }].
 * Null when the path is not one we read (a lowercase or other command, a number missing, a piece without M).
 */
export function parsePath(d) {
  if (typeof d !== 'string' || !d || !PATH_RE.test(d)) return null;
  if (d.replace(TOKEN, '').replace(/[ ,]/g, '')) return null; // something between the commands and numbers ('--', '..')
  const tokens = d.match(TOKEN) || [];
  const pieces = [];
  let cur = null;
  let x = 0;
  let y = 0;
  let i = 0;
  while (i < tokens.length) {
    const c = tokens[i++];
    if (!(c in ARGS)) return null;
    const need = ARGS[c];
    const nums = tokens.slice(i, i + need).map(Number);
    if (nums.length < need || nums.some((v) => !Number.isFinite(v))) return null;
    i += need;
    if (c === 'M') {
      cur = { start: [nums[0], nums[1]], segs: [], closed: false };
      pieces.push(cur);
      [x, y] = nums;
      continue;
    }
    if (!cur) return null;
    if (c === 'Z') {
      cur.closed = true;
      if (x !== cur.start[0] || y !== cur.start[1]) cur.segs.push({ c: 'L', p: [cur.start.slice()] });
      [x, y] = cur.start;
      continue;
    }
    if (c === 'L') cur.segs.push({ c: 'L', p: [[nums[0], nums[1]]] });
    else if (c === 'H') cur.segs.push({ c: 'L', p: [[nums[0], y]] });
    else if (c === 'V') cur.segs.push({ c: 'L', p: [[x, nums[0]]] });
    else if (c === 'C') cur.segs.push({ c: 'C', p: [[nums[0], nums[1]], [nums[2], nums[3]], [nums[4], nums[5]]] });
    else if (c === 'Q') cur.segs.push({ c: 'Q', p: [[nums[0], nums[1]], [nums[2], nums[3]]] });
    const last = cur.segs[cur.segs.length - 1].p;
    [x, y] = last[last.length - 1];
  }
  return pieces.length ? pieces : null;
}

const CURVE_STEPS = 20;

/** The pieces of a path as polylines ([[x, y], ...] each), the curves cut into short straight bits. */
export function flatten(d) {
  const pieces = parsePath(d);
  if (!pieces) return [];
  return pieces.map(({ start, segs }) => {
    const out = [start.slice()];
    let [x, y] = start;
    for (const { c, p } of segs) {
      if (c === 'L') out.push(p[0].slice());
      else {
        for (let k = 1; k <= CURVE_STEPS; k++) {
          const t = k / CURVE_STEPS;
          const u = 1 - t;
          if (c === 'C') {
            out.push([
              u * u * u * x + 3 * u * u * t * p[0][0] + 3 * u * t * t * p[1][0] + t * t * t * p[2][0],
              u * u * u * y + 3 * u * u * t * p[0][1] + 3 * u * t * t * p[1][1] + t * t * t * p[2][1],
            ]);
          } else {
            out.push([u * u * x + 2 * u * t * p[0][0] + t * t * p[1][0], u * u * y + 2 * u * t * p[0][1] + t * t * p[1][1]]);
          }
        }
      }
      [x, y] = p[p.length - 1];
    }
    return out;
  });
}

/** The length of a polyline. */
export function polyLength(pts) {
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return n;
}

/** Points along a polyline every `gap` units (the first and the last point included). */
export function resample(pts, gap = 1) {
  if (!pts.length) return [];
  const out = [pts[0].slice()];
  let left = gap;
  for (let i = 1; i < pts.length; i++) {
    let [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    let seg = Math.hypot(x1 - x0, y1 - y0);
    while (seg >= left && seg > 0) {
      const f = left / seg;
      x0 += (x1 - x0) * f;
      y0 += (y1 - y0) * f;
      out.push([x0, y0]);
      seg -= left;
      left = gap;
    }
    left -= seg;
  }
  const last = pts[pts.length - 1];
  const end = out[out.length - 1];
  if (end[0] !== last[0] || end[1] !== last[1]) out.push(last.slice());
  return out;
}

/** The box round every point of the polylines: { x0, y0, x1, y1 }. */
export function bounds(polys) {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const p of polys) {
    for (const [x, y] of p) {
      b.x0 = Math.min(b.x0, x);
      b.y0 = Math.min(b.y0, y);
      b.x1 = Math.max(b.x1, x);
      b.y1 = Math.max(b.y1, y);
    }
  }
  return b;
}
