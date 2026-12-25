// Flipperkast's table on the canvas: the pieces both canvases draw (the still table underneath, what moves and lights
// on top), in table units (rules.js W x H). Our own art in Bazibo's paper colours (PALETTES in art.js): the garden's
// flowers, the sea's shells, space's planets, the stars, the flippers, the ball. No text, no images, nothing loaded.
import { INK } from './art.js';
import { XL, XR, LANE_X, WALL_T, rng } from './rules.js';

const TAU = Math.PI * 2;
const SHADE = 'rgba(46,42,90,0.18)';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function disc(ctx, x, y, r, fill, stroke, lw) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function starShape(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** A wall: a thick rounded line with an ink edge. */
export function wallLine(ctx, pts, colour, t2 = WALL_T) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = INK;
  ctx.lineWidth = t2 * 2 + 5;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = t2 * 2;
  ctx.stroke();
}

/** The table's own quiet pattern, painted once into the still layer: low contrast, nothing that looks like a goal. */
export function decorate(ctx, table, P) {
  const r = rng(table.length * 977);
  const blob = (x, y, rx, ry, rot = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fill();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // big soft patches a shade lighter than the field (mown grass, light on the water, far-away haze)
  ctx.fillStyle = P.patch || P.field;
  for (const [x, y, rx, ry, rot] of [[150, 190, 96, 46, -0.3], [372, 404, 104, 52, 0.25], [176, 650, 120, 52, 0.2], [388, 748, 78, 40, -0.3], [96, 486, 60, 40, 0.5], [318, 104, 92, 36, 0.1]]) blob(x, y, rx, ry, rot);
  ctx.fillStyle = P.deco;
  ctx.strokeStyle = P.deco;
  if (table === 'tuin') {
    // tufts of grass
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 34; i++) {
      const x = XL + 24 + r() * (LANE_X - XL - 48);
      const y = 70 + r() * 860;
      ctx.moveTo(x - 6, y + 6);
      ctx.lineTo(x - 3, y - 4);
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x + 1, y - 8);
      ctx.moveTo(x + 6, y + 6);
      ctx.lineTo(x + 7, y - 3);
    }
    ctx.stroke();
    // a few tiny flowers: five soft petals round a pale middle
    for (let i = 0; i < 11; i++) {
      const x = XL + 34 + r() * (LANE_X - XL - 68);
      const y = 90 + r() * 800;
      ctx.fillStyle = i % 3 ? P.deco2 : '#ffffff';
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5 + i;
        ctx.moveTo(x + Math.cos(a) * 5 + 4, y + Math.sin(a) * 5);
        ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, TAU);
      }
      ctx.fill();
      disc(ctx, x, y, 3, P.deco3 || P.deco);
    }
  } else if (table === 'zee') {
    // seaweed at the sides, swaying up from the corners above the slopes
    ctx.strokeStyle = P.weed || P.deco;
    for (const [x0, way] of [[XL + 4, 1], [LANE_X - 4, -1]]) {
      [[0, 600, 150, 11], [16, 626, 104, 9], [4, 380, 96, 9], [10, 300, 60, 8]].forEach(([dx, y, h, w], i) => {
        const x = x0 + way * dx;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + way * 34, y - h * 0.3, x - way * 6, y - h * 0.62, x + way * (22 + i * 4), y - h);
        ctx.stroke();
      });
    }
    // little waves: short soft marks, row by row
    ctx.strokeStyle = P.deco;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let row = 0; row < 11; row++) {
      for (let col = 0; col < 3; col++) {
        const x = XL + 60 + col * 150 + (row % 2) * 70 + (r() - 0.5) * 40;
        const y = 96 + row * 78 + (r() - 0.5) * 20;
        ctx.moveTo(x - 26, y);
        ctx.quadraticCurveTo(x - 13, y - 11, x, y);
        ctx.quadraticCurveTo(x + 13, y + 11, x + 26, y);
      }
    }
    ctx.stroke();
    // bubbles, in twos and threes
    for (let i = 0; i < 9; i++) {
      const x = XL + 40 + r() * (LANE_X - XL - 80);
      const y = 110 + r() * 760;
      disc(ctx, x, y, 7, null, P.deco2, 3);
      disc(ctx, x + 12, y - 12, 4, null, P.deco2, 2.5);
      if (i % 2) disc(ctx, x - 4, y - 22, 3, null, P.deco2, 2.5);
    }
  } else {
    // far-away dots, a few a little brighter
    for (let i = 0; i < 64; i++) disc(ctx, XL + 10 + r() * (XR - XL - 20), 30 + r() * 930, 1.5 + r() * 2.2, i % 6 ? P.deco : P.deco2);
    // two tiny comets on their way
    for (const [x, y, k] of [[118, 150, 1], [392, 612, 0.8], [330, 842, 0.7]]) {
      ctx.strokeStyle = P.deco;
      ctx.lineWidth = 4 * k;
      ctx.beginPath();
      ctx.moveTo(x + 10 * k, y - 7 * k);
      ctx.lineTo(x + 44 * k, y - 26 * k);
      ctx.moveTo(x + 12 * k, y + 2 * k);
      ctx.lineTo(x + 34 * k, y - 9 * k);
      ctx.moveTo(x + 4 * k, y - 11 * k);
      ctx.lineTo(x + 24 * k, y - 25 * k);
      ctx.stroke();
      disc(ctx, x, y, 7 * k, P.deco2);
    }
  }
}

/**
 * The lower part of the table, painted once into the still layer (after the aprons, before the walls): calm detail that
 * belongs to the table, never anything that looks like a goal and never anything the ball meets (no collider). The
 * garden: tufts of grass, pebbles, a ladybird and a snail on the closed corners; the sea: sand with seaweed and bubbles;
 * space: far-away little planets and a sweep of dust. `skip`: places taken by keepsakes (nothing is drawn within 30).
 */
export function lowerDetail(ctx, table, P, skip = []) {
  const free = (x, y) => !skip.some(([kx, ky]) => Math.hypot(kx - x, ky - y) < 30);
  const mx = (x) => 2 * 252 - x; // (the field's middle, XC: the right side mirrors the left)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pebble = (x, y, rx, ry, fill, edge) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.2, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = edge;
    ctx.stroke();
  };
  if (table === 'tuin') {
    // tall tufts of grass, a shade darker than the field
    const tuft = (x, y, h, colour) => {
      if (!free(x, y)) return;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (const [dx, k, lean] of [[-9, 0.7, -6], [-3, 1, -2], [3, 0.9, 3], [9, 0.65, 7]]) {
        ctx.moveTo(x + dx, y);
        ctx.quadraticCurveTo(x + dx + lean * 0.3, y - h * k * 0.6, x + dx + lean, y - h * k);
      }
      ctx.stroke();
    };
    for (const [x, y, h] of [[194, 800, 24], [318, 792, 22], [252, 856, 18], [212, 742, 16], [298, 746, 16]]) tuft(x, y, h, '#a9d896');
    // the corners (closed below the slopes): taller grass, pebbles, a daisy, a ladybird on a leaf, a snail
    for (const [x, y, h] of [[44, 892, 30], [104, 990, 26], [mx(44), 900, 28], [mx(110), 992, 24], [40, 760, 20], [mx(40), 770, 20]]) tuft(x, y, h, '#9fd28b');
    for (const [x, y, rx, ry] of [[66, 968, 9, 6], [84, 978, 6, 4.5], [52, 984, 5, 4], [mx(62), 958, 8, 5.5], [mx(46), 972, 5.5, 4]]) pebble(x, y, rx, ry, '#ece6da', 'rgba(46,42,90,0.45)');
    // a daisy on each side
    for (const [x, y] of [[92, 918], [mx(98), 930]]) {
      for (let k = 0; k < 7; k++) disc(ctx, x + Math.cos((k * TAU) / 7) * 6, y + Math.sin((k * TAU) / 7) * 6, 4.2, '#ffffff', 'rgba(46,42,90,0.35)', 1.5);
      disc(ctx, x, y, 3.6, '#f6c94b');
    }
    // the ladybird on a leaf (left corner)
    ctx.beginPath();
    ctx.ellipse(62, 930, 16, 8, -0.5, 0, TAU);
    ctx.fillStyle = '#8fcf7a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(46,42,90,0.5)';
    ctx.stroke();
    disc(ctx, 66, 926, 7, '#ef7d7d', INK, 2);
    ctx.beginPath();
    ctx.moveTo(66, 919);
    ctx.lineTo(66, 933);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    disc(ctx, 63, 924, 1.6, INK);
    disc(ctx, 69, 929, 1.6, INK);
    disc(ctx, 61, 920, 2.6, INK);
    // the snail (right corner): a round shell with a curl, a soft body
    const sx = mx(78);
    const sy = 966;
    roundRect(ctx, sx - 16, sy + 2, 30, 8, 4);
    ctx.fillStyle = '#f3d9a6';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy + 3);
    ctx.lineTo(sx - 19, sy - 7);
    ctx.stroke();
    disc(ctx, sx - 19, sy - 8, 1.8, INK);
    disc(ctx, sx + 2, sy - 3, 10, '#e9a8c4', INK, 2);
    ctx.beginPath();
    ctx.arc(sx + 2, sy - 3, 5.5, 0.4, TAU - 0.6);
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (table === 'zee') {
    // sand on the closed corners, a soft wave along its top, seaweed growing from it and bubbles going up
    for (const way of [1, -1]) {
      const x = (v) => (way > 0 ? v : mx(v));
      ctx.beginPath();
      ctx.moveTo(x(XL), 936);
      ctx.quadraticCurveTo(x(56), 918, x(84), 930);
      ctx.quadraticCurveTo(x(108), 940, x(132), 926);
      ctx.lineTo(x(132), 1010);
      ctx.lineTo(x(XL), 1010);
      ctx.closePath();
      ctx.fillStyle = '#efe4c6';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(46,42,90,0.3)';
      ctx.stroke();
      for (const [dx, h, w2] of [[38, 74, 7], [52, 52, 6], [100, 60, 6]]) {
        ctx.strokeStyle = P.weed;
        ctx.lineWidth = w2;
        ctx.beginPath();
        ctx.moveTo(x(dx), 934);
        ctx.bezierCurveTo(x(dx + 14), 934 - h * 0.35, x(dx - 10), 934 - h * 0.65, x(dx + 6), 934 - h);
        ctx.stroke();
      }
      pebble(x(70), 962, 8, 5, '#d8cdb0', 'rgba(46,42,90,0.35)');
      pebble(x(88), 976, 5, 3.5, '#e8b8a6', 'rgba(46,42,90,0.35)');
      for (const [bx, by, r] of [[64, 860, 5], [70, 838, 3.5], [60, 818, 2.6]]) disc(ctx, x(bx), by, r, null, P.deco2, 2.5);
    }
    // little bubbles rising in the lower field, and a few sand ripples by the gutter
    for (const [x, y] of [[198, 806], [312, 770], [246, 742]]) {
      if (!free(x, y)) continue;
      disc(ctx, x, y, 6, null, P.deco2, 2.5);
      disc(ctx, x + 8, y - 15, 4, null, P.deco2, 2.2);
      disc(ctx, x + 2, y - 28, 2.8, null, P.deco2, 2);
    }
    ctx.strokeStyle = P.weed;
    ctx.lineWidth = 6;
    for (const [x, y, h, way] of [[184, 860, 34, 1], [322, 862, 30, -1]]) {
      if (!free(x, y)) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + way * 12, y - h * 0.5, x - way * 2, y - h);
      ctx.stroke();
    }
  } else {
    // far-away little planets (small, soft, without an ink edge: never a bumper), a sweep of dust between them
    const planet = (x, y, r, fill, ring) => {
      if (!free(x, y)) return;
      disc(ctx, x, y, r, fill);
      disc(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, 'rgba(255,255,255,0.35)');
      if (ring) {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.7, r * 0.45, -0.3, 0, TAU);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(236,192,97,0.55)';
        ctx.stroke();
      }
    };
    // (each with its ring, in colours no ball has: never mistaken for a ball near the flippers)
    planet(198, 800, 13, 'rgba(232,120,159,0.6)', true);
    planet(298, 812, 9, 'rgba(203,194,255,0.5)', true);
    // dust: a soft curve of little dots across the lower field
    const r = rng(77);
    // (fine dust only, and above the flippers' reach, where the ball is read fast)
    for (let k = 0; k < 30; k++) {
      const q = k / 29;
      const x = 176 + q * 160;
      const y = 850 - Math.sin(q * Math.PI) * 110 + (r() - 0.5) * 20;
      if (free(x, y)) disc(ctx, x, y, 1.2 + r() * 1.4, k % 4 ? 'rgba(214,206,255,0.4)' : 'rgba(255,232,160,0.6)');
    }
  }
  ctx.restore();
}

/** Round shapes in a ring as one soft shape with one ink edge (a flower's petals): n of radius pr, d from the middle. */
function petals(ctx, x, y, n, d, pr, fill, lw, a0 = 0.3) {
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = a0 + (k * TAU) / n;
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d;
    ctx.moveTo(px + pr, py);
    ctx.arc(px, py, pr, 0, TAU);
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 2;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * A scallop shell seen from above, inside radius r: a fan with a scalloped rim, its ribs running to the hinge at the
 * bottom with its two little ears.
 */
function fanShell(ctx, x, y, r, fill, rib, lw = 3.5) {
  const hy = y + r * 0.88;
  const a0 = Math.PI * 0.86;
  const span = Math.PI * 1.28;
  const n = 5;
  roundRect(ctx, x - r * 0.44, y + r * 0.6, r * 0.88, r * 0.36, r * 0.1);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.2, hy);
  for (let i = 0; i < n; i++) {
    const s = a0 + (span * i) / n;
    const e = a0 + (span * (i + 1)) / n;
    const m = (s + e) / 2;
    if (!i) ctx.lineTo(x + Math.cos(s) * r * 0.9, y + Math.sin(s) * r * 0.9);
    ctx.quadraticCurveTo(x + Math.cos(m) * r * 1.16, y + Math.sin(m) * r * 1.16, x + Math.cos(e) * r * 0.9, y + Math.sin(e) * r * 0.9);
  }
  ctx.lineTo(x + r * 0.2, hy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the ribs, from the hinge to each dip in the rim
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    const a = a0 + (span * i) / n;
    ctx.moveTo(x + (i - n / 2) * r * 0.07, y + r * 0.62);
    ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
  }
  ctx.strokeStyle = rib;
  ctx.lineWidth = lw * 0.9;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function bumperArt(ctx, table, P, x, y, r, glow) {
  if (glow > 0) disc(ctx, x, y, r + 8 + glow * 18, P.glow); // the soft glow round a bumper just hit
  disc(ctx, x + 3, y + 5, r * 0.96, SHADE);
  const fill = glow > 0 ? P.bumperLit : P.bumper;
  if (table === 'tuin') {
    // a flower: six round petals as one soft shape, a pale middle
    petals(ctx, x, y, 6, r * 0.56, r * 0.46, fill, 3.5);
    disc(ctx, x, y, r * 0.4, P.bumperMid, INK, 3);
    disc(ctx, x - r * 0.12, y - r * 0.12, r * 0.1, 'rgba(255,255,255,0.8)');
  } else if (table === 'zee') {
    // a scallop: a fan shell with its ribs
    fanShell(ctx, x, y, r, fill, P.bumperMid);
  } else {
    // a planet with a ring
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.35);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.42, 0, Math.PI, TAU);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = P.bumperMid;
    ctx.lineWidth = 5;
    ctx.stroke();
    disc(ctx, 0, 0, r, fill, INK, 3.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.42, 0, 0, Math.PI);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = P.bumperMid;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
    disc(ctx, x - r * 0.36, y - r * 0.42, r * 0.13, 'rgba(255,255,255,0.6)');
  }
}

export function flipperArt(ctx, P, L, up) {
  const { p, q, r0, r1 } = L;
  const ang = Math.atan2(q.y - p.y, q.x - p.x);
  const len = Math.hypot(q.x - p.x, q.y - p.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);
  const shape = () => {
    const s = Math.asin(Math.max(-1, Math.min(1, (r0 - r1) / len)));
    ctx.beginPath();
    ctx.arc(0, 0, r0, Math.PI / 2 + s, Math.PI * 1.5 - s);
    ctx.arc(len, 0, r1, -Math.PI / 2 - s, Math.PI / 2 + s);
    ctx.closePath();
  };
  ctx.translate(2, 5);
  shape();
  ctx.fillStyle = 'rgba(46,42,90,0.2)';
  ctx.fill();
  ctx.translate(-2, -5);
  shape();
  ctx.fillStyle = up ? P.flipperUp : P.flipper;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r0 * 0.9, -r0 * 0.42);
  ctx.lineTo(len - r1, -r1 * 0.42);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  disc(ctx, 0, 0, r0 * 0.36, '#ffffff', INK, 2.5);
  ctx.restore();
}

/**
 * A star target at (x, y), radius r. Dark: a light round base with a pale star in a warm outline, and a honey ring
 * round it that breathes softly (`breathe` 0..1, a slow wave; 0.5 and still with reduced motion), so the goals stand out
 * more than the bumpers. Lit: gold with an ink edge on a golden base, a soft halo round it. `pop` 0..1 swells it a
 * little just after a hit. (A dark star stays within r + 12 of its middle: flipperkast.js redraws only that box.)
 */
export function starTarget(ctx, P, x, y, r, on, breathe = 0.5, pop = 0) {
  const R = r * (1 + 0.12 * pop);
  // dark: asleep (a muted star, a quiet breathing ring); lit: full gold, a warm halo and two little twinkles that stay
  if (on) disc(ctx, x, y, R + 10, P.glow);
  else disc(ctx, x, y, R + 4 + breathe * 2.5, null, P.starRing, 2.5 + breathe * 1.5);
  disc(ctx, x + 2, y + 4, R, SHADE);
  disc(ctx, x, y, R, on ? P.starBaseLit : P.starBase, INK, 4);
  starShape(ctx, x, y + R * 0.03, R * (on ? 0.8 : 0.7));
  ctx.fillStyle = on ? P.starLit : P.starOff;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = on ? 3.5 : 3;
  ctx.strokeStyle = on ? INK : P.starOffEdge;
  ctx.stroke();
  if (on) {
    twinkle(ctx, x + R * 0.95, y - R * 0.85, R * 0.32);
    twinkle(ctx, x - R * 1.0, y + R * 0.55, R * 0.22);
  }
}

/** A small four-pointed twinkle (white with an ink edge). */
export function twinkle(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** The sea's swimming star: a round little fish (facing the way it swims) carrying a star target on its side. */
export function fishStar(ctx, P, x, y, r, on, dir = 1, breathe = 0.5, pop = 0) {
  const d = dir < 0 ? -1 : 1;
  // the tail behind, the round body a little longer than the star it carries
  ctx.beginPath();
  ctx.moveTo(x - d * r * 1.0, y);
  ctx.lineTo(x - d * r * 1.62, y - r * 0.62);
  ctx.quadraticCurveTo(x - d * r * 1.42, y, x - d * r * 1.62, y + r * 0.62);
  ctx.closePath();
  ctx.fillStyle = P.fish;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + d * r * 0.14, y, r * 1.16, r * 1.03, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  starTarget(ctx, P, x - d * r * 0.08, y, r * 0.86, on, breathe, pop);
  // the eye, in front of the star
  disc(ctx, x + d * r * 1.03, y - r * 0.3, r * 0.16, '#ffffff', INK, 2.5);
  disc(ctx, x + d * r * 1.06, y - r * 0.3, r * 0.07, INK);
}

/**
 * The hole: the garden's big flower (its middle is the mouth), the sea's open clam, space's little moon with a crater
 * for a mouth. Quiet while there are stars to light; once every star shines it turns gold in a soft halo and
 * little arrows nod towards its mouth (`glow` 0..1, a slow wave): the last shot. `busy`: the ball inside it. (What
 * breathes stays within r + 30 of its middle: flipperkast.js redraws only that box.)
 */
export function holeArt(ctx, table, P, x, y, r, finale = false, glow = 0.5, busy = false) {
  if (table === 'tuin') r *= 1.3; // the big flower: bigger than the bumper flowers (drawn; its catch stays the same)
  if (!finale) disc(ctx, x, y, r * 1.3, 'rgba(255,255,255,0.35)');
  if (finale) {
    disc(ctx, x, y, r + 20 + glow * 6, P.glow);
    disc(ctx, x, y, r + 13 + glow * 3, P.glow);
  }
  const rim = finale ? P.starLit : P.holeRim;
  if (table === 'tuin') {
    // the big flower: eight petals round its middle
    disc(ctx, x + 3, y + 6, r * 1.4, SHADE);
    petals(ctx, x, y, 8, r * 1.0, r * 0.5, rim, 3.5, 0);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * (TAU / 8);
      ctx.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
      ctx.lineTo(x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    disc(ctx, x, y, r * 0.92, finale ? P.starBaseLit : P.holeDot, INK, 3);
  } else if (table === 'zee') {
    // the open clam: its lid tipped back behind, the lower shell with the mouth in it
    disc(ctx, x + 3, y + 6, r * 1.2, SHADE);
    fanShell(ctx, x, y - r * 0.62, r * 1.16, finale ? P.starBaseLit : P.holeDot, finale ? P.starLit : P.holeRim, 3.5);
    fanShell(ctx, x, y + r * 0.12, r * 1.3, rim, finale ? '#d99a1e' : P.holeDot, 3.5);
  } else {
    // the little moon: a few small craters round the big one
    disc(ctx, x + 3, y + 6, r * 1.5, SHADE);
    disc(ctx, x, y, r * 1.5, rim, INK, 4);
    const dot = finale ? P.starBaseLit : P.holeDot;
    disc(ctx, x - r * 1.0, y - r * 0.6, r * 0.2, dot);
    disc(ctx, x + r * 1.12, y - r * 0.24, r * 0.15, dot);
    disc(ctx, x + r * 0.6, y + r * 1.04, r * 0.21, dot);
    disc(ctx, x - r * 0.84, y + r * 0.9, r * 0.13, dot);
    disc(ctx, x + r * 0.3, y - r * 1.16, r * 0.11, dot);
    disc(ctx, x, y, r * 0.9, dot);
  }
  // the mouth: dark, a soft lighter lip at its lower edge
  disc(ctx, x, y, r * 0.68, P.holeMouth, INK, 3.5);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.46, 0.25, 1.9);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (busy) disc(ctx, x, y, r * 0.42, 'rgba(255,255,255,0.75)');
  if (finale) {
    // little arrows nodding towards the mouth: "in here"
    const d = r + 15 - glow * 4;
    ctx.beginPath();
    for (let k = table === 'zee' ? 1 : 0; k < 4; k++) {
      const a = (-Math.PI / 2) + (k * Math.PI) / 2; // from above (not over the clam's lid), the right, below, the left
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.moveTo(x + c * (d + 9) - s * 8, y + s * (d + 9) + c * 8);
      ctx.lineTo(x + c * d, y + s * d);
      ctx.lineTo(x + c * (d + 9) + s * 8, y + s * (d + 9) - c * 8);
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = P.starLit;
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
}

/** The ball: a soft marble in the table's own tint (never the white of the walls and the stars), an ink edge, a shine. */
export function ballArt(ctx, P, x, y, R) {
  disc(ctx, x + 3, y + 5, R, 'rgba(46,42,90,0.22)');
  disc(ctx, x, y, R, P.ballShade, INK, 4);
  disc(ctx, x - R * 0.12, y - R * 0.14, R * 0.7, P.ball);
  disc(ctx, x - R * 0.34, y - R * 0.36, R * 0.2, '#ffffff');
}

/** A lane's arrow (space): pale in a warm outline while dark, gold in a soft halo once lit. */
export function laneArrow(ctx, P, cx, y, on) {
  // a lane's lamp (the same as in the row of goals): dim rays while dark, gold with a halo once lit
  if (on) disc(ctx, cx, y, 22, P.glow);
  ctx.strokeStyle = on ? P.laneRay || INK : P.laneOff; // (lit rays bright on space's dark field)
  ctx.lineWidth = on ? 3 : 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 14, y + Math.sin(a) * 14);
    ctx.lineTo(cx + Math.cos(a) * (on ? 20 : 17), y + Math.sin(a) * (on ? 20 : 17));
    ctx.stroke();
  }
  disc(ctx, cx, y, 10, on ? P.starLit : 'rgba(255,255,255,0.08)', on ? INK : P.laneOff, 3);
}

/** Space's satellite: a little body with two panels, drifting; no collision, a friend like the garden's butterfly. */
export function satelliteArt(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  for (const s2 of [-1, 1]) {
    roundRect(ctx, s2 > 0 ? 12 : -34, -8, 22, 16, 3);
    ctx.fillStyle = '#6aa8e8';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s2 > 0 ? 23 : -23, -8);
    ctx.lineTo(s2 > 0 ? 23 : -23, 8);
    ctx.stroke();
  }
  roundRect(ctx, -12, -11, 24, 22, 6);
  ctx.fillStyle = '#ecebff';
  ctx.fill();
  ctx.stroke();
  disc(ctx, 0, 0, 5, '#f2b84b', INK, 2);
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, -19);
  ctx.stroke();
  disc(ctx, 0, -20, 3, '#f6b9cd', INK, 1.5);
  ctx.restore();
}

/** One goal in the row at the top: a star, a lane's arrow, or the hole (last); filled once it shines. `pop` swells it. */
export function rowIcon(ctx, P, kind, x, y, on, pop = 0, table = 'tuin', size = 1) {
  const k = (1 + 0.25 * pop) * size;
  const fill = on ? P.starLit : P.rowOff;
  const edge = on ? INK : P.rowOffEdge;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'lane') {
    // a lane: a little lamp with rays (dim while dark, gold once lit), as on the table
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a2 = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a2) * 14 * k, y + Math.sin(a2) * 14 * k);
      ctx.lineTo(x + Math.cos(a2) * (on ? 20 : 17) * k, y + Math.sin(a2) * (on ? 20 : 17) * k);
      ctx.stroke();
    }
    disc(ctx, x, y, 10 * k, fill, edge, 3);
    return;
  }
  if (kind === 'loop') {
    // a loop: the round top as an arch on two little feet, the ball on top of it
    ctx.beginPath();
    ctx.moveTo(x - 15 * k, y + 14 * k);
    ctx.lineTo(x - 15 * k, y + 4 * k);
    ctx.arc(x, y + 4 * k, 15 * k, Math.PI, 0);
    ctx.lineTo(x + 15 * k, y + 14 * k);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 9 * k;
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 4 * k;
    ctx.stroke();
    disc(ctx, x, y - 11 * k, 5.5 * k, on ? '#ffffff' : P.rowOff, edge, 2.5);
    return;
  }
  if (kind === 'ramp') {
    // the sea's slide as it stands on the table: a tube up, over a bend and down, its funnel mouth at one foot
    ctx.beginPath();
    ctx.moveTo(x - 12 * k, y + 15 * k);
    ctx.lineTo(x - 12 * k, y - 2 * k);
    ctx.arc(x, y - 2 * k, 12 * k, Math.PI, 0);
    ctx.lineTo(x + 12 * k, y + 11 * k);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 11 * k;
    ctx.stroke();
    ctx.strokeStyle = on ? P.starLit : P.water || P.rowOff; // (water blue while dark: never mistaken for the loop's arch)
    ctx.lineWidth = 5.5 * k;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 5 * k, y + 17 * k);
    ctx.lineTo(x + 19 * k, y + 17 * k);
    ctx.lineTo(x + 15 * k, y + 10 * k);
    ctx.lineTo(x + 9 * k, y + 10 * k);
    ctx.closePath();
    ctx.fillStyle = edge;
    ctx.fill();
    disc(ctx, x - 12 * k, y - 4 * k, 5 * k, on ? '#ffffff' : P.rowOff, edge, 2.5);
    return;
  }
  if (kind === 'friend') {
    // the garden's butterfly (her visit): wings drawn as wings (a big upper, a small lower each side), a body and two
    // antennae; gold and rose once she came, the row's white while she has not
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = edge;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + sx * 2 * k, y - 2 * k);
      ctx.bezierCurveTo(x + sx * 8 * k, y - 20 * k, x + sx * 22 * k, y - 16 * k, x + sx * 18 * k, y - 3 * k);
      ctx.quadraticCurveTo(x + sx * 12 * k, y + 2 * k, x + sx * 2 * k, y + 1 * k);
      ctx.closePath();
      ctx.fillStyle = on ? '#f2b84b' : P.rowOff;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + sx * 2 * k, y + 2 * k);
      ctx.quadraticCurveTo(x + sx * 15 * k, y + 4 * k, x + sx * 11 * k, y + 14 * k);
      ctx.quadraticCurveTo(x + sx * 5 * k, y + 15 * k, x + sx * 1.5 * k, y + 6 * k);
      ctx.closePath();
      ctx.fillStyle = on ? '#e8789f' : P.rowOff;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + sx * 1 * k, y - 8 * k);
      ctx.quadraticCurveTo(x + sx * 3 * k, y - 16 * k, x + sx * 7 * k, y - 18 * k);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineWidth = 2.5;
    }
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * k, 2.6 * k, 9 * k, 0, 0, Math.PI * 2);
    ctx.fillStyle = edge;
    ctx.fill();
    return;
  }
  if (kind === 'jackpot') {
    // space's jackpot: two balls (the rocket ball beside the other) in a ring
    disc(ctx, x, y, 19 * k, on ? P.starLit : P.rowOff, edge, 3);
    disc(ctx, x - 6 * k, y + 2 * k, 7 * k, on ? '#ffffff' : P.rowOff, edge, 2.5);
    disc(ctx, x + 7 * k, y - 3 * k, 7 * k, on ? '#ffffff' : P.rowOff, edge, 2.5);
    return;
  }
  if (kind === 'hole') {
    // the hole's own little picture: the garden's flower, the sea's shell, space's moon
    if (table === 'tuin') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        disc(ctx, x + Math.cos(a) * 11 * k, y + Math.sin(a) * 11 * k, 8 * k, fill, edge, 2.5);
      }
      disc(ctx, x, y, 8 * k, on ? INK : P.rowOff, edge, 2.5);
    } else if (table === 'zee') {
      ctx.beginPath();
      ctx.moveTo(x, y + 14 * k);
      ctx.arc(x, y + 2 * k, 18 * k, Math.PI * 1.08, Math.PI * 1.92);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.stroke();
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(x, y + 12 * k);
        ctx.lineTo(x + dx * 1.6 * k, y - 12 * k);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else {
      // a crescent moon
      ctx.beginPath();
      ctx.arc(x, y, 17 * k, Math.PI * 0.35, Math.PI * 1.65);
      ctx.arc(x + 8 * k, y - 2 * k, 13 * k, Math.PI * 1.45, Math.PI * 0.6, true);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
    return;
  }
  starShape(ctx, x, y, 22 * k);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.stroke();
}

/** An open outlane's kickback (space): a little arrow at its bottom, lit while it still sends a ball back up. */
export function kickbackLight(ctx, P, x, y, on) {
  disc(ctx, x, y, 13, on ? P.starLit : 'rgba(255,255,255,0.12)', on ? INK : P.laneOff, 3);
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 3);
  ctx.lineTo(x, y - 5);
  ctx.lineTo(x + 6, y + 3);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = on ? INK : P.laneOff;
  ctx.lineWidth = 3.5;
  ctx.stroke();
}

/** The ball saver: a soft bridge of light between the flippers while a ball that runs out still comes back. */
export function saverBridge(ctx, P, x0, x1, y, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y + 22, x1, y);
  ctx.strokeStyle = P.saver;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.setLineDash([2, 12]);
  ctx.stroke();
  ctx.restore();
}

/** A spinner hanging across a side at the foot of the round top: a flat plate on a rod, turned by `a` (it spins when the
 *  ball rolls through; seen from above, so its width follows the cosine). */
export function spinnerArt(ctx, P, x0, x1, y, a) {
  const cx = (x0 + x1) / 2;
  const half = (x1 - x0) / 2 - 10;
  // the rod, then the plate turning on it (its two faces in two colours, a stripe across), the round hubs at both ends
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 + 4, y);
  ctx.lineTo(x1 - 4, y);
  ctx.stroke();
  const c = Math.cos(a);
  const h = Math.abs(c) * 16 + 3;
  roundRect(ctx, cx - half, y - h / 2, half * 2, h, Math.min(7, h / 2));
  ctx.fillStyle = c > 0 ? P.spinA : P.spinB;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();
  if (h > 8) {
    ctx.beginPath();
    for (const dx of [-0.5, 0, 0.5]) {
      ctx.moveTo(cx + dx * half, y - h / 2 + 2);
      ctx.lineTo(cx + dx * half, y + h / 2 - 2);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = c > 0 ? P.spinB : P.spinA;
    ctx.stroke();
  }
  // the brackets that hold it to the wall above and below the rod
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const ex of [x0 + 5, x1 - 5]) {
    ctx.beginPath();
    ctx.moveTo(ex, y - 10);
    ctx.lineTo(ex, y + 10);
    ctx.stroke();
  }
  disc(ctx, x0 + 5, y, 7, P.spinB, INK, 2.5);
  disc(ctx, x1 - 5, y, 7, P.spinB, INK, 2.5);
}

/** A soft dot on the way along the round top (where a loop goes), breathing while the loop is still dark. */
export function orbitChevron(ctx, P, x, y, ang, alpha) {
  void ang;
  ctx.save();
  ctx.globalAlpha = alpha;
  disc(ctx, x, y, 5, P.orbit);
  ctx.restore();
}

/** The garden's butterfly: two round pairs of wings (open by `flap` 0..1), a little body. No collision: a friend. */
export function butterflyArt(ctx, x, y, flap) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.8, 1.8);
  ctx.translate(-x, -y);
  const w = 0.45 + 0.55 * flap;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * 9 * w, y - 4, 9 * w, 8, s * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#f2b84b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + s * 7 * w, y + 6, 6 * w, 5.5, -s * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#e8789f';
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y, 2.8, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.restore();
}

/**
 * A slingshot (still layer): a triangle on the field, corners a, b, c, its body in the table's own soft colour inside a
 * white rubber ring (the walls' look), the face a - c a band of the table's slingshot colour (the side that kicks).
 */
export function slingArt(ctx, P, a, b, c) {
  const tri = (dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.moveTo(a[0] + dx, a[1] + dy);
    ctx.lineTo(b[0] + dx, b[1] + dy);
    ctx.lineTo(c[0] + dx, c[1] + dy);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tri(3, 6);
  ctx.strokeStyle = 'rgba(46,42,90,0.12)';
  ctx.lineWidth = WALL_T * 2 + 5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(46,42,90,0.12)';
  ctx.fill();
  tri();
  ctx.fillStyle = P.slingBody;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = WALL_T * 2 + 5;
  ctx.stroke();
  ctx.strokeStyle = P.wall;
  ctx.lineWidth = WALL_T * 2;
  ctx.stroke();
  slingFace(ctx, P, a, c, P.sling, 0, 0);
}

/** The slingshot's face, a band over the line a - c (lit while it kicks; `bulge` pushes it out once, towards `side`). */
export function slingFace(ctx, P, a, c, colour, bulge = 0, way = 1) {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const nx = ((c[1] - a[1]) / len) * way;
  const ny = (-(c[0] - a[0]) / len) * way;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo((a[0] + c[0]) / 2 + nx * bulge, (a[1] + c[1]) / 2 + ny * bulge, c[0], c[1]);
  ctx.strokeStyle = INK;
  ctx.lineWidth = WALL_T * 2 + 9;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = WALL_T * 2 + 4;
  ctx.stroke();
}

/** The polyline through `pts` (a path to stroke). */
function trace(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

/**
 * The sea's water slide, drawn over the table (the ball rolls under it, and rides on it): a white tube with an ink edge
 * and clear water inside (a ball under it still shows through), open at both ends: a funnel at its mouth, a spout with a
 * little splash at its end over the inlane. While a ride is still dark, soft dots run along it (as along the loop's
 * way); once done its rails turn gold. (Within 40 of its path: flipperkast.js redraws that box.)
 */
export function slideArt(ctx, P, pts, lit) {
  const [mx, my] = pts[0];
  const [ex, ey] = pts[pts.length - 1];
  // the mouth's funnel, opening down towards the flippers
  const funnel = () => {
    ctx.beginPath();
    ctx.moveTo(mx - 21, my - 2);
    ctx.lineTo(mx - 33, my + 24);
    ctx.lineTo(mx + 33, my + 24);
    ctx.lineTo(mx + 21, my - 2);
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  funnel();
  ctx.fillStyle = lit ? P.starLit : P.wall;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx - 15, my + 2);
  ctx.lineTo(mx - 24, my + 20);
  ctx.lineTo(mx + 24, my + 20);
  ctx.lineTo(mx + 15, my + 2);
  ctx.closePath();
  ctx.fillStyle = P.slideMouth;
  ctx.fill();
  // the tube (open ends)
  ctx.lineCap = 'butt';
  trace(ctx, pts);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 46;
  ctx.stroke();
  ctx.strokeStyle = lit ? P.starLit : P.wall;
  ctx.lineWidth = 40;
  ctx.stroke();
  ctx.strokeStyle = P.slideEdge;
  ctx.lineWidth = 31;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = P.water;
  ctx.lineWidth = 27;
  ctx.stroke();
  ctx.restore();
  if (lit) {
    ctx.setLineDash([5, 16]);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
  } else for (let i = 3; i < pts.length - 2; i += 5) disc(ctx, pts[i][0], pts[i][1], 4.5, P.orbit);
  // the spout at its end, and a little splash of water falling into the inlane
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ex - 24, ey);
  ctx.lineTo(ex + 24, ey);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = lit ? P.starLit : P.wall;
  ctx.lineWidth = 5;
  ctx.stroke();
  for (const [dx, dy, r] of [[-10, 14, 4], [3, 22, 3.5], [12, 13, 3], [-2, 31, 2.5]]) disc(ctx, ex + dx, ey + dy, r, P.water, INK, 1.5);
}

/**
 * The garden: a flower bumper in bloom grows a ring of big petals of its own behind it (solid, an ink edge), golden
 * while every flower is in bloom; still a bud, three small green leaves peek out. `pop` 0..1 swells the ring once as it
 * blooms. (Drawn before the bumper, within its redraw box: r * 1.5.)
 */
export function petalArt(ctx, P, x, y, r, n, full, pop = 0, gold = false) {
  if (n < full) {
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 3 + Math.PI / 3;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), 9, 5, a, 0, TAU);
      ctx.fillStyle = P.leaf;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    return;
  }
  const k = 1 + 0.18 * pop;
  ctx.beginPath();
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3; // between the flower's own petals
    const px = x + Math.cos(a) * r * 0.98 * k;
    const py = y + Math.sin(a) * r * 0.98 * k;
    ctx.moveTo(px + r * 0.45 * k, py);
    ctx.arc(px, py, r * 0.45 * k, 0, TAU);
  }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = gold ? P.starLit : P.petal;
  ctx.fill();
}

/**
 * The skill shot's zone on the round top: a soft gold band along it from angle a0 to a1 (radius rr round (cx, cy)),
 * and a little star at its middle (`glow` 0..1 breathes it; 0.5 and still with reduced motion).
 */
export function skillArt(ctx, P, cx, cy, rr, a0, a1, glow = 0.5) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, rr, a0, a1);
  ctx.strokeStyle = INK; // an ink edge, as everything on the table has: it reads on the pale fields too
  ctx.lineWidth = 21;
  ctx.stroke();
  ctx.strokeStyle = P.skillBand; // (one opaque colour, the gold softened by the field: it draws the same in pieces or whole)
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; // a light line along its middle, so it reads on every field
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  const a = (a0 + a1) / 2;
  const x = cx + Math.cos(a) * rr;
  const y = cy + Math.sin(a) * rr;
  skillStar(ctx, P, x, y, glow);
}

/** The skill zone's little star (breathing on its own, so only its small box is drawn again). */
export function skillStar(ctx, P, x, y, glow = 0.5) {
  disc(ctx, x, y, 13 + glow * 4, P.glow);
  starShape(ctx, x, y, 11);
  ctx.fillStyle = P.starLit;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/** Space's rocket ball: a warm flame behind it as it goes (a few soft drops, never a flash), within 3 R of the ball. */
export function rocketTrail(ctx, x, y, vx, vy, R) {
  const v = Math.hypot(vx, vy);
  const ux = v > 1 ? vx / v : 0;
  const uy = v > 1 ? vy / v : 1;
  const k = Math.min(1, v / 500) * 0.6 + 0.4;
  [['rgba(246,185,43,0.85)', 1.05, 0.72], ['rgba(242,138,94,0.7)', 1.75, 0.55], ['rgba(232,120,159,0.45)', 2.35, 0.4]].forEach(([c, d, s]) => disc(ctx, x - ux * R * d * k, y - uy * R * d * k, R * s, c));
}

/** The angles of the charge ring's lights round the hole: an arc under it (clear of the lanes above space's moon). */
export function chargeAngles(n, over = false) {
  // (under the hole, filling from the left; the sea's over it, clear of the star under its shell)
  return Array.from({ length: n }, (_, k) => (over ? Math.PI * (1.08 + (0.84 * k) / Math.max(1, n - 1)) : Math.PI * (0.92 - (0.84 * k) / Math.max(1, n - 1))));
}
export const chargeRadius = (hr) => hr * 1.5 + 13;

/**
 * The sea's and space's ring round the hole: a light per bumper hit (a fast spinner, two), filling from the left; full,
 * the lights glow while the hole's gift is on its way.
 */
export function chargeRing(ctx, P, hx, hy, hr, n, need, full, glow = 0.5, over = false) {
  const rr = chargeRadius(hr);
  chargeAngles(need, over).forEach((a, k) => {
    const x = hx + Math.cos(a) * rr;
    const y = hy + Math.sin(a) * rr;
    const on = k < n;
    if (on && full) disc(ctx, x, y, 8 + glow * 3, P.glow);
    disc(ctx, x, y, on ? 6 : 5, on ? P.starLit : P.starOff, on ? INK : P.starOffEdge, 2);
  });
}

/** The hole's gift on its way to its goal: the sea a bubble, space a little shooting star with its tail. */
export function chargeGiftArt(ctx, P, table, x, y, vx, vy) {
  if (table === 'zee') {
    disc(ctx, x, y, 13, 'rgba(255,255,255,0.55)', INK, 2.5);
    disc(ctx, x - 4, y - 4, 3.5, '#ffffff');
    starShape(ctx, x, y + 1, 6);
    ctx.fillStyle = P.starLit;
    ctx.fill();
    return;
  }
  const v = Math.hypot(vx, vy) || 1;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - (vx / v) * 30, y - (vy / v) * 30);
  ctx.strokeStyle = 'rgba(255,224,138,0.55)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
  starShape(ctx, x, y, 11);
  ctx.fillStyle = P.starLit;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

/**
 * The skill shot's gauge (6-10) in the shooter lane above the waiting ball: a tall track, the gold band to let go in
 * (with its star beside it), the fill rising as the spring is pulled; inside the band the fill is gold and the band
 * glows. `ghost` (just let go): where the fill stopped, faded. Box: x - w/2 - 4 .. x + w/2 + 4, y0 - 4 .. y1 + 4.
 */
export const GAUGE = Object.freeze({ x: 510, y0: 600, y1: 892, w: 26 });
export function skillGauge(ctx, P, pull, band, glow = 0.5, alpha = 1) {
  const { x, y0, y1, w } = GAUGE;
  const at = (q) => y1 - (y1 - y0) * q;
  const inBand = band && pull >= band[0] && pull <= band[1];
  ctx.save();
  ctx.globalAlpha = alpha;
  roundRect(ctx, x - w / 2, y0, w, y1 - y0, w / 2);
  ctx.fillStyle = '#fff6e2'; // (warm paper, like the frame: a toy on every table, the dark one too)
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (band) {
    const top = at(band[1]);
    const bot = at(band[0]);
    if (inBand) disc(ctx, x, (top + bot) / 2, (bot - top) / 2 + 10 + glow * 6, P.glow);
    roundRect(ctx, x - w / 2 + 3, top, w - 6, bot - top, 6);
    ctx.fillStyle = P.skillBand;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // a gold tick out of the track at each edge of the band (where to let go, seen beside the finger too)
    for (const ty of [top, bot]) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 8, ty);
      ctx.lineTo(x - w / 2 + 2, ty);
      ctx.lineCap = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.starLit;
      ctx.stroke();
    }
  }
  if (pull > 0) {
    const top = at(pull);
    roundRect(ctx, x - w / 2 + 7, top, w - 14, y1 - 4 - top, 5);
    ctx.fillStyle = inBand ? P.starLit : P.flipper;
    ctx.fill();
    // the fill's edge: a line across the track
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 3, top);
    ctx.lineTo(x + w / 2 + 3, top);
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  if (band) skillStar(ctx, P, x, (at(band[0]) + at(band[1])) / 2, inBand ? 1 : glow);
  ctx.restore();
}
