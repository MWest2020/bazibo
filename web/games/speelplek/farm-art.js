// The farm's animals and things, all ours, in code (no ids, url(#), styles or text; tested), in Mijn tuintje's style
// (garden-art.js): seen from the side, facing right, flat fills with the #28245c outline at 2 units. Each drawing stands on
// its foot point (0, 0): the middle of its bottom edge, its feet on y = -1 so their outline reaches 0; FARM_FRAMES is its
// box [x0, y0, x1, y1] round that point, measured from the drawing with its outline. Speelplek's farm (release flag
// 'speelplek-boerderij') and the farm games draw them.
//
// The grown-ups and their young (Wie hoort bij wie? pairs them): koe and kalf, kip and kuiken, schaap and lam, varken and
// big, paard and veulen, eend (Mijn tuintje's, garden-art.js) and eendje. One house style for every animal (the art
// consistency passes after Mark's mail of 26 Dec 2026, "Niet helemaal zeker of ik de art consistent vind"; the second,
// round 3, gave the mothers and the farm's dog and cat one shape language as well):
// - one outline: 2 units, the same on every animal (whiskers 1.6); a tail is a `tube()`, a line of colour inside the same
//   2-unit ink outline, never a bare ink line;
// - one body for every four-legged animal (`quad()`; the sheep and the lamb: `sheepLegs()` under the fleece, the same
//   legs and caps): the body and its legs one soft silhouette with no seam (`bodyShape()`, a slightly rounded back and
//   belly, the horse's and the foal's neck in it too); two legs, one at the back and one at the front, with the belly
//   between, as a picture book draws them: no far legs behind them (a darker far leg beside each near one read as a
//   double outline at card size, the art reviews of 27 Dec 2026); a round head over the front, joined to the body by
//   `mend()` (only a short tuck under the chin, no closed head loop; no capsule body, wedge neck or wedge head);
// - one leg and foot (`legRun()`): full at the top, tapering in one soft curve to an ankle and a round foot on y = -1,
//   at a very slight angle (the hind foot a little back, the front foot a little forward), never a straight tube, peg or
//   stilt (agy's art review of 27 Dec 2026); the hoofed animals (cow, horse, pig, sheep and their young) wear a cap below
//   the ankle on every foot (`hoofShape()`, the leg's own foot), the horse and the foal on a slimmer cannon; the dog and
//   the cat stand on a small round paw, its toe a little forward; a bird's leg and foot are one orange shape in the ink outline (`birdFoot()`, as Mijn
//   tuintje's duck's feet);
// - one face: the eye (ink with a white light up front) sized by `eyeR()`: 0.13 of the smaller side of the head's box, a
//   young one's 0.155 (a baby's bigger eye); the four-legged animals add the cheek below and behind it at 0.8 of its size
//   (`face()`), solid `CHEEK` pink (on the pink pigs `CHEEK_ON_PINK`, a step deeper, or it would not show); the birds
//   (hen, chick, duck, duckling) have the eye only, as every bird of Mijn tuintje; no other kind of eye, no mouths;
// - no shine or highlight on any animal (flat, as Mijn tuintje's duck); shine only on fruit and vegetables;
// - mother and young share their colours exactly (the sheep's face, legs and cream fleece, the calf's black spots, the
//   foal's brown and dark mane, the piglet's pink, the hooves, the beaks and feet); only the chick and the duckling are
//   yellow, as every child knows them; the sheep's faces light enough for the ink eye to show;
// - each young one has a baby's proportions: a bigger head and eye for its body, a short round body, and shorter, thicker
//   legs than its mother (the foal too: no stilts), on the same body, legs and feet as its mother; no horns, comb or long
//   mane (the chick's comb a soft yellow tuft); two thirds to three quarters of its mother's height at one scale.

const INK = '#28245c';
const n = (v) => +v.toFixed(2);
const G = (inner, w = 2) => `<g stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
/** An eye: ink with a small light in it (r: its size). */
const eye = (x, y, r = 1.6) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${INK}" stroke="none"/><circle cx="${n(x + r * 0.35)}" cy="${n(y - r * 0.4)}" r="${n(r * 0.38)}" fill="#ffffff" stroke="none"/>`;
const CHEEK = '#ff9fbe'; // one cheek: a solid pink
const CHEEK_ON_PINK = '#f27399'; // the same cheek a step deeper on the pink pigs, or it does not show
/** The eye's size from the smaller side of the head's box: 0.13 of it for a grown-up, 0.155 for a young one (a baby's bigger eye). */
const eyeR = (head, young = false) => n(head * (young ? 0.155 : 0.13));
/** A face: the eye, and the cheek below and behind it at 0.8 of its size (the four-legged animals; the birds have the eye only, as Mijn tuintje's). */
const face = (x, y, r, cheekFill = CHEEK) => `${eye(x, y, r)}<circle cx="${n(x - 0.6 * r)}" cy="${n(y + 2.1 * r)}" r="${n(0.8 * r)}" fill="${cheekFill}" stroke="none"/>`;
/** A shine on a fruit or a vegetable (never on an animal). */
const shine = (d) => `<path d="${d}" fill="none" stroke="#ffffff" opacity="0.55"/>`;
/** A tube: a line of colour `fill`, w wide, in the 2-unit ink outline (tails, a bird's legs and toes). */
const tube = (d, w, fill) => `<path d="${d}" fill="none" stroke-width="${n(w + 4)}"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${n(w)}"/>`;

// ---------- the one body for every four-legged animal ----------
// A leg: from its top (yt, hidden in the body) wt wide down to its foot on y = -1, wb wide. Never a straight tube: full
// at the top, it tapers in one soft curve to an ankle (`ank` of the foot's width) a foot's height above the ground, and
// the foot stands a little back (the hind leg) or forward (the front leg) of its top (`dx`), a very slight angle, so the
// animal stands planted. Hoofed animals wear a dark cap on every foot below the ankle (hoofShape: the same curve, so the
// cap fits the leg), the horse and the foal on a slimmer cannon (`ank` lower); the dog and the cat stand on a small round
// paw, its toe a little forward (`paw`). The two legs are part of the body's one silhouette (bodyShape; the sheep's,
// under the fleece: legShape); no far legs behind them.
const ANK = 0.84;
/** A leg's foot: its centre (xa), the ankle's half-width (c) and height (yA), and the round of its corners (r). */
function legFoot(x, yt, wb, o = {}) {
  const paw = !!o.paw;
  const hh = paw ? wb * 0.6 : Math.min(4.2, (-1 - yt) * 0.3);
  return { paw, xa: x + (o.dx || 0), c: (wb / 2) * (o.ank || (paw ? 0.8 : ANK)), yA: -1 - hh, hh, r: Math.min(wb * 0.45, hh * 0.8) };
}
/** The foot below the ankle, from (xa + c, yA) round to (xa - c, yA): a hoof's flat bottom with round corners, or a paw. */
function footPath(wb, f) {
  const { xa, c, yA, hh, r } = f;
  if (f.paw) {
    const tx = xa + wb / 2 + wb * 0.16; // the toe, a little forward
    const pr = hh * 0.85;
    const hx = xa - wb / 2 + 0.2; // the heel
    const hr = hh * 0.55;
    return `C${n(xa + c)},${n(yA + hh * 0.4)} ${n(tx)},${n(-1 - pr * 1.3)} ${n(tx)},${n(-1 - pr * 0.6)} Q${n(tx)},-1 ${n(tx - pr)},-1 L${n(hx + hr)},-1 Q${n(hx)},-1 ${n(hx)},${n(-1 - hr)} C${n(hx)},${n(yA + hh * 0.3)} ${n(xa - c)},${n(yA + hh * 0.3)} ${n(xa - c)},${n(yA)}`;
  }
  return `L${n(xa + wb / 2)},${n(-1 - r)} Q${n(xa + wb / 2)},-1 ${n(xa + wb / 2 - r)},-1 L${n(xa - wb / 2 + r)},-1 Q${n(xa - wb / 2)},-1 ${n(xa - wb / 2)},${n(-1 - r)} L${n(xa - c)},${n(yA)}`;
}
/**
 * One leg as a run of the outline: from its front top (x + wt/2, yf) down its front in a gentle taper, round its foot,
 * and up its back to (x - wt/2, yb).
 */
function legRun(x, yf, yb, yt, wt, wb, o) {
  const f = legFoot(x, yt, wb, o);
  const { xa, c, yA } = f;
  return `C${n(x + wt / 2)},${n(yf + (yA - yf) * 0.45)} ${n(xa + c)},${n(yA - (yA - yf) * 0.3)} ${n(xa + c)},${n(yA)} ${footPath(wb, f)} C${n(xa - c)},${n(yA - (yA - yb) * 0.3)} ${n(x - wt / 2)},${n(yb + (yA - yb) * 0.45)} ${n(x - wt / 2)},${n(yb)}`;
}
const legShape = (x, yt, wt, wb, o) => `M${n(x + wt / 2)},${n(yt)} ${legRun(x, yt, yt, yt, wt, wb, o)} Z`;
/** A hoof's cap: the leg's own foot below the ankle, its top a soft curve. */
function hoofShape(x, yt, wb, o) {
  const f = legFoot(x, yt, wb, o);
  return `M${n(f.xa + f.c)},${n(f.yA)} ${footPath(wb, f)} Q${n(f.xa)},${n(f.yA - 1.2)} ${n(f.xa + f.c)},${n(f.yA)} Z`;
}
/** The legs' slight angle: the hind foot a little back, the front foot a little forward, by the leg's length. */
const stance = (yt, o = {}) => ({ ...o, rear: { ...o, dx: o.dxr ?? -0.035 * (-1 - yt) }, front: { ...o, dx: o.dxf ?? 0.02 * (-1 - yt) } });

/**
 * The body and its two legs as one soft silhouette: the rump at x0, the chest at x1, the back at `top`, the belly at
 * `belly`, the rear leg at xr and the front leg at xf. `neck` ([[bx, by], [fx, fy]]): the neck goes up to its top's back
 * and front points, under the head (the horse and the foal). `leg`: the legs' options (legFoot: `ank`, `paw`; `dxr`, `dxf`
 * to set the stance's angle).
 */
function bodyShape({ x0, x1, top, belly, xr, xf, wt, wb, neck = null, leg = {} }) {
  const h = belly - top;
  const st = stance(belly, leg);
  // the back's slope at xr and xf (it rises a little towards the middle); the rump and the shoulder meet it on that
  // slope, so the back line has no corner
  const slope = (h * 0.06) / ((xf - xr) / 3);
  let d = `M${n(xr)},${n(top)} C${n(xr + (xf - xr) / 3)},${n(top - h * 0.06)} ${n(xf - (xf - xr) / 3)},${n(top - h * 0.06)} ${n(xf)},${n(top)}`;
  if (neck) {
    const [[bx, by], [fx, fy]] = neck;
    d += ` C${n(xf + (bx - xf) * 0.5)},${n(top + (bx - xf) * 0.5 * slope)} ${n(bx - 1)},${n(by + (top - by) * 0.45)} ${n(bx)},${n(by)} L${n(fx)},${n(fy)} C${n(fx + 0.5)},${n(fy + (top + h * 0.5 - fy) * 0.55)} ${n(x1)},${n(top + h * 0.15)} ${n(x1)},${n(top + h * 0.5)}`;
  } else {
    d += ` C${n(xf + (x1 - xf) * 0.75)},${n(top + (x1 - xf) * 0.75 * slope)} ${n(x1)},${n(top + h * 0.2)} ${n(x1)},${n(top + h * 0.5)}`;
  }
  d += ` C${n(x1)},${n(top + h * 0.85)} ${n(xf + wt / 2)},${n(belly - h * 0.3)} ${n(xf + wt / 2)},${n(belly)}`;
  d += ` ${legRun(xf, belly, belly + 1.4, belly, wt, wb, st.front)} Q${n(xf - wt / 2)},${n(belly)} ${n(xf - wt / 2 - 1.4)},${n(belly)}`;
  d += ` C${n(xf - wt / 2 - (xf - xr - wt) * 0.3)},${n(belly + h * 0.1)} ${n(xr + wt / 2 + (xf - xr - wt) * 0.3)},${n(belly + h * 0.1)} ${n(xr + wt / 2 + 1.4)},${n(belly)}`;
  d += ` Q${n(xr + wt / 2)},${n(belly)} ${n(xr + wt / 2)},${n(belly + 1.4)} ${legRun(xr, belly + 1.4, belly, belly, wt, wb, st.rear)}`;
  d += ` C${n(xr - wt / 2)},${n(belly - h * 0.3)} ${n(x0)},${n(top + h * 0.85)} ${n(x0)},${n(top + h * 0.5)} C${n(x0)},${n(top + h * 0.15)} ${n(xr - (xr - x0) * 0.6)},${n(top + (xr - x0) * 0.6 * slope)} ${n(xr)},${n(top)} Z`;
  return d;
}
/** A point and the sub-curve [t0, t1] of a cubic from p0 to p3 (de Casteljau), for `mend()`. */
function subCubic(p, t0, t1) {
  const at = (q, t) => q.slice(1).map((b, i) => [q[i][0] + (b[0] - q[i][0]) * t, q[i][1] + (b[1] - q[i][1]) * t]);
  const split = (q, t) => {
    const a = at(q, t);
    const b = at(a, t);
    const c = at(b, t);
    return [[q[0], a[0], b[0], c[0]], [c[0], b[1], a[2], q[3]]];
  };
  const right = split(p, t0)[1];
  const seg = split(right, (t1 - t0) / (1 - t0))[0];
  return `M${seg.map((q) => `${n(q[0])},${n(q[1])}`).join(' ').replace(' ', ' C')}`;
}
/**
 * The head joined to the body: the part [t0, t1] of the head's outline that lies over the body (a cubic p) painted over
 * in the animal's colour, so the head flows into the neck with only a short tuck under the chin (no closed head loop).
 */
const mend = (p, t0, t1, fill) => `<path d="${subCubic(p, t0, t1)}" fill="none" stroke="${fill}" stroke-width="2.8" stroke-linecap="butt"/>`;
/**
 * A four-legged animal's body: the body with its two legs in `fill`, and a cap on each foot in `hoof` (or none). `over`
 * is drawn on the body before the caps (spots, a patch).
 */
function quad(b, fill, hoof = null, over = '') {
  const { belly, xr, xf, wb, leg = {} } = b;
  const st = stance(belly, leg);
  const caps = hoof ? [[xr, st.rear], [xf, st.front]].map(([x, o]) => `<path d="${hoofShape(x, belly, wb, o)}" fill="${hoof}"/>`).join('') : '';
  return `<path d="${bodyShape(b)}" fill="${fill}"/>${over}${caps}`;
}

export const FARM_FRAMES = Object.freeze({
  koe: [-37.4, -59.5, 38.5, 0],
  kalf: [-20.9, -40.6, 28.5, 0],
  schaap: [-27.4, -47.6, 31.4, 0],
  lam: [-15.6, -35.1, 23.9, 0],
  varken: [-33.9, -45.4, 37.4, 0],
  big: [-17.8, -31, 23.2, 0],
  kip: [-15.9, -36.6, 19, 0],
  kuiken: [-10.3, -23.4, 13, 0],
  paard: [-37.3, -72, 42.9, 0],
  veulen: [-21.1, -46.8, 28.5, 0],
  eendje: [-11.6, -21.1, 13.8, 0],
  ei: [-7, -17, 7, 0],
  hooi: [-23, -27, 23, 0],
  wortel: [-9, -36, 9, 0],
  kool: [-14, -26, 14, 0],
  pompoen: [-15, -24, 15, 0],
  graan: [-12, -34, 12, 0],
  appel: [-9, -21, 9, 0],
  gras: [-14, -22, 14, 0],
  hond: [-29.2, -43.7, 32.1, 0],
  kat: [-25.3, -41, 26.8, 0],
  koekje: [-11, -10, 11, 0],
  vis: [-12, -12, 12, 0],
  korrel: [-5, -9, 5, 0],
  bak: [-30, -22, 30, 0],
});

// ---------- the animals ----------

const SPOT = '#3d354b';
const HOOF = '#3d354b';

// the cow: a white body with black spots, a pink udder, a round head with a pink muzzle and two little horns
// The udder (Mark's mail of 28 Dec 2026: "the cow udder is off position"; it hung mid-belly, a bowl with a flat top
// over the belly line) sits where a cow's is: at the back of the belly, just in front of the hind leg, between the hind
// legs. It is drawn behind the body, so the belly line is where it is attached and the hind leg stands over its back;
// two teats under it, wide enough that their pink shows inside the outline at card size (agy's review). The calf has none.
const UDDER = '<path d="M-7.2,-15.4 V-13.4 Q-7.2,-11.6 -5.5,-11.6 Q-3.8,-11.6 -3.8,-13.4 V-15.4 Z M-12.8,-15.4 V-13.2 Q-12.8,-11.4 -11.1,-11.4 Q-9.4,-11.4 -9.4,-13.2 V-15.4 Z" fill="#ffb3c6"/><path d="M-17,-24 H-1 C-0.6,-19.6 -0.8,-16.6 -3,-15.4 C-6,-14 -11,-14 -16,-15.6 Z" fill="#ffb3c6"/>';
const koe = () =>
  G(`${tube('M-29,-38 C-35,-33 -35,-25 -32.5,-19', 2.6, '#ffffff')}<path d="M-34.6,-21.6 C-37,-18.4 -35,-14.6 -31.6,-15.6 C-29.6,-17 -30,-20.6 -32.4,-21.8 Z" fill="${SPOT}"/>
${UDDER}${quad({ x0: -31, x1: 24, top: -46, belly: -21, xr: -19, xf: 13, wt: 9.4, wb: 8 }, '#ffffff', HOOF,
    `<path d="M-23,-44 C-16,-46.5 -7,-44.5 -7,-37.5 C-7,-31 -16,-29 -20.5,-33 C-24.5,-36.5 -27,-42 -23,-44 Z" fill="${SPOT}" stroke="none"/><path d="M2,-33 C6.5,-36.5 13.5,-34.5 13.5,-29 C13.5,-23.5 6.5,-22.5 3.5,-24.5 C0.5,-26.5 -0.5,-31 2,-33 Z" fill="${SPOT}" stroke="none"/>`)}
<path d="M21.5,-52 C20.5,-55 21.5,-58 23.5,-58.5 C24.5,-56.5 25,-54.5 25,-52 Z M31,-52.5 C31.5,-55.5 33.5,-57.5 35.5,-57 C35.5,-54.5 34.5,-52.5 33.5,-51 Z" fill="#f1dca6"/>
<path d="M20,-47 C14.5,-50.5 10.5,-46.5 13.5,-43.5 C15.5,-42 18.5,-43 20,-44.5 Z" fill="#ffffff"/>
<path d="M19,-45 C19,-52 23.5,-55 28.5,-54.5 C34,-54 37.5,-49.5 37.5,-43 C37.5,-36 34.5,-30 28,-30 C22,-30 19,-36 19,-45 Z" fill="#ffffff"/>${mend([[28, -30], [22, -30], [19, -36], [19, -45]], 0.41, 0.9, '#ffffff')}
<ellipse cx="30.4" cy="-32.6" rx="7" ry="4.6" fill="#ffb3c6"/><circle cx="28.2" cy="-32.6" r="1" fill="${INK}" stroke="none"/><circle cx="32.8" cy="-32.6" r="1" fill="${INK}" stroke="none"/>
${face(28.4, -44.8, eyeR(18.5))}`);

// the calf: the cow's colours and spots, a round body, short thick legs and a big head (no horns)
const kalf = () =>
  G(`${tube('M-14,-21.5 C-18,-18.5 -18.5,-14.5 -17,-11.5', 2.2, '#ffffff')}<path d="M-18.6,-13.1 C-20.2,-10.9 -18.8,-8.3 -16.4,-9.1 C-15,-10.3 -15.4,-12.5 -17.2,-13.3 Z" fill="${SPOT}"/>
${quad({ x0: -15.5, x1: 11, top: -26.5, belly: -10, xr: -9.6, xf: 6, wt: 8.4, wb: 7.4 }, '#ffffff', HOOF,
    `<path d="M-10.5,-25 C-6,-26.9 -1,-25.5 -1,-21.1 C-1,-17.3 -6,-16.3 -8.8,-18.7 C-11,-20.7 -12.6,-23.7 -10.5,-25 Z" fill="${SPOT}" stroke="none"/>`)}
<path d="M9.5,-33 C3.5,-36.5 -0.5,-32.5 2.5,-29.5 C4.5,-28 7.8,-29.2 9.5,-30.8 Z" fill="#ffffff"/>
<path d="M7.5,-29 C7.5,-36.5 12.5,-40 18,-39.5 C24,-39 27.5,-34.5 27.5,-28 C27.5,-21.5 24,-16.5 17.5,-16.5 C11,-16.5 7.5,-21.5 7.5,-29 Z" fill="#ffffff"/>${mend([[17.5, -16.5], [11, -16.5], [7.5, -21.5], [7.5, -29]], 0.46, 0.84, '#ffffff')}
<path d="M11,-38 C13,-40 17,-40.4 19.5,-39.4 C17.6,-37.6 14,-36.6 11,-38 Z" fill="${SPOT}" stroke="none"/>
<ellipse cx="21.6" cy="-20.6" rx="5.8" ry="4.2" fill="#ffb3c6"/><circle cx="19.8" cy="-20.6" r="0.9" fill="${INK}" stroke="none"/><circle cx="23.4" cy="-20.6" r="0.9" fill="${INK}" stroke="none"/>
${face(17.4, -31.4, eyeR(20, true))}`);

const fleece = (cx, cy, rx, ry, k, r, fill) => {
  let d = '';
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2;
    d += `<circle cx="${(cx + Math.cos(a) * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="${r}" fill="${fill}"/>`;
  }
  return `${d}<ellipse cx="${cx}" cy="${cy}" rx="${rx + 0.5}" ry="${ry + 0.5}" fill="${fill}" stroke="none"/>`;
};
const WOOL = '#fff6e0';
const SHEEP_FACE = '#a499b8';
const SHEEP_LEG = '#8c81a2';
/** The sheep's and the lamb's legs: the one leg (legShape) with its dark cap, two of them as on every animal. */
const sheepLegs = (xr, xf, top, wt, wb) => {
  const st = stance(top);
  const one = (x, o) => `<path d="${legShape(x, top, wt, wb, o)}" fill="${SHEEP_LEG}"/><path d="${hoofShape(x, top, wb, o)}" fill="${HOOF}"/>`;
  return `${one(xr, st.rear)}${one(xf, st.front)}`;
};

const schaap = () =>
  G(`${sheepLegs(-14, 13, -18, 7.6, 6.6)}
${fleece(-1, -28, 19, 10, 14, 6.4, WOOL)}
<path d="M18,-35 C13,-35 10.5,-31 12.5,-28.6 C14,-27.4 16.8,-29 18,-30.5 Z" fill="${SHEEP_FACE}"/>
<path d="M16,-35 C16,-41 20.5,-43.5 24.8,-42.5 C29,-41.5 30.8,-37.4 30.2,-32.6 C29.6,-27.4 26,-24.4 21.8,-24.8 C17.6,-25.2 16,-29.8 16,-35 Z" fill="${SHEEP_FACE}"/>
<circle cx="18.2" cy="-41.6" r="3.8" fill="${WOOL}"/><circle cx="22.4" cy="-43.2" r="3.4" fill="${WOOL}"/>
${face(24.4, -35, eyeR(14.2))}<ellipse cx="28.6" cy="-29.8" rx="1.5" ry="1.1" fill="#6b4f6a" stroke="none"/>`);

// the lamb: the sheep's colours, a small round fleece, short thick legs and a big head
const lam = () =>
  G(`${sheepLegs(-7.2, 6.6, -12, 7.2, 6.4)}
${fleece(0, -18.5, 10, 6.5, 10, 4.6, WOOL)}
<path d="M10.6,-23.5 C7,-23.5 5,-20.5 6.4,-17.9 C8,-16.9 10,-18.9 10.8,-21.1 Z" fill="${SHEEP_FACE}"/>
<path d="M8.6,-22.5 C8.6,-28.5 12.8,-31.3 17,-30.5 C21.2,-29.7 23.2,-25.9 22.8,-21.5 C22.4,-16.9 19.2,-14.1 15.6,-14.5 C11.6,-14.9 8.6,-18.1 8.6,-22.5 Z" fill="${SHEEP_FACE}"/>
<circle cx="11.6" cy="-29.9" r="3.2" fill="${WOOL}"/><circle cx="15.4" cy="-31.3" r="2.8" fill="${WOOL}"/>
${face(16.6, -22.9, eyeR(14.2, true))}<ellipse cx="21.6" cy="-18.5" rx="1.2" ry="0.9" fill="#6b4f6a" stroke="none"/>`);

const PIG = '#ffb3c6';
const PIG_DARK = '#f39bb4';
const PIG_HOOF = '#d9809b';
const varken = () =>
  G(`${tube('M-27.6,-28 C-31,-28.6 -32.4,-32.4 -30,-33.8 C-27.6,-34.8 -26.6,-31.6 -29,-31', 1.4, PIG)}
${quad({ x0: -29, x1: 21, top: -36, belly: -16, xr: -17, xf: 11, wt: 9.4, wb: 8 }, PIG, PIG_HOOF)}
<path d="M15,-30 C15,-37 20,-40 25.5,-39.5 C31,-39 34,-34.5 34,-28.5 C34,-22.5 30.5,-18.5 25,-18.5 C19,-18.5 15,-22.5 15,-30 Z" fill="${PIG}"/>${mend([[25, -18.5], [19, -18.5], [15, -22.5], [15, -30]], 0.56, 1, PIG)}${mend([[15, -30], [15, -37], [20, -40], [25.5, -39.5]], 0, 0.17, PIG)}
<path d="M17.4,-37 C16.6,-41 18.4,-44 20.4,-44.4 C22.6,-42.6 23.8,-40.6 23.8,-38.4 Z" fill="${PIG_DARK}"/>
<path d="M32,-30.4 C34.6,-30.4 36.4,-28.6 36.4,-26.2 C36.4,-23.8 34.6,-22 32,-22 C30.4,-22 29.8,-24 29.8,-26.2 C29.8,-28.4 30.4,-30.4 32,-30.4 Z" fill="${PIG_DARK}"/><circle cx="33.3" cy="-27.8" r="0.9" fill="${INK}" stroke="none"/><circle cx="33.3" cy="-24.6" r="0.9" fill="${INK}" stroke="none"/>
${face(25.6, -31, eyeR(19), CHEEK_ON_PINK)}`);

const big = () =>
  G(`${tube('M-12.4,-16.6 C-15,-17 -16,-19.6 -14.2,-20.6 C-12.4,-21.4 -11.6,-19.2 -13.4,-18.6', 1.2, PIG)}
${quad({ x0: -13, x1: 9, top: -21, belly: -10, xr: -7.4, xf: 4.4, wt: 7.4, wb: 6.6 }, PIG, PIG_HOOF)}
<path d="M3.5,-17.5 C3.5,-24 8,-27 12.5,-26.6 C17,-26.2 20,-22.6 20,-17.5 C20,-12.6 16.8,-9.4 12,-9.4 C7,-9.4 3.5,-12.6 3.5,-17.5 Z" fill="${PIG}"/>${mend([[12, -9.4], [7, -9.4], [3.5, -12.6], [3.5, -17.5]], 0.46, 1, PIG)}${mend([[3.5, -17.5], [3.5, -24], [8, -27], [12.5, -26.6]], 0, 0.08, PIG)}
<path d="M5.6,-24 C5,-27.4 6.6,-29.8 8.4,-30 C10.2,-28.6 11,-26.8 10.8,-25 Z" fill="${PIG_DARK}"/>
<path d="M18.6,-19.4 C20.8,-19.4 22.2,-17.8 22.2,-15.8 C22.2,-13.8 20.8,-12.4 18.6,-12.4 C17.4,-12.4 17,-14 17,-15.8 C17,-17.6 17.4,-19.4 18.6,-19.4 Z" fill="${PIG_DARK}"/><circle cx="19.6" cy="-17.2" r="0.75" fill="${INK}" stroke="none"/><circle cx="19.6" cy="-14.6" r="0.75" fill="${INK}" stroke="none"/>
${face(13, -18.6, eyeR(16.5, true), CHEEK_ON_PINK)}`);

// the hen: one soft silhouette (body, head and tail); a bird's leg and foot one orange shape in the ink outline, as the
// ducks' (garden-art.js): a short leg on a foot pointing forward, its toes a scallop (s: its size)
const BIRD_LEG = '#f6b23a';
const birdFoot = (x, y0, s, hw) => `M${n(x - hw)},${n(y0)} L${n(x - hw)},${n(-1 - 2.2 * s)} L${n(x - 3 * s)},-1 L${n(x + 1.4 * s)},-1 Q${n(x + 2.5 * s)},${n(-1 - 1.3 * s)} ${n(x + 3.8 * s)},-1 L${n(x + 4.6 * s)},-1 L${n(x + hw)},${n(-1 - 2.8 * s)} L${n(x + hw)},${n(y0)} Z`;
const kip = () =>
  G(`<path d="${birdFoot(-3.4, -10, 1, 1.7)} ${birdFoot(3.2, -10, 1, 1.7)}" fill="${BIRD_LEG}"/>
<path d="M-11,-22 C-16,-26 -16,-32 -12,-32.5 C-10,-29 -8,-27 -6,-26" fill="#f1e2c4"/>
<path d="M-13,-19 C-13,-26 -6,-27.5 1,-25.5 C3,-30 7,-32 10,-31 C13.5,-30 15,-26.5 14,-22.5 C16,-17 12,-9 2,-9 C-7,-9 -13,-12.5 -13,-19 Z" fill="#ffffff"/>
<path d="M-8.5,-18.5 C-4,-20.5 2,-19 4,-15 C0,-12.5 -6,-13 -8.5,-18.5 Z" fill="#f1e2c4"/>
<path d="M6.5,-31.5 C6,-34 8,-35.5 9.5,-34 C10.5,-36.5 13.5,-35.8 13,-33.4 C14.8,-33.6 15.4,-31.2 13.6,-30.2 Z" fill="#e8412f"/>
<path d="M14.5,-27 L18,-25.4 L14.4,-24 Z" fill="${BIRD_LEG}"/><path d="M13,-22.5 C13.8,-20.5 13,-18.6 11.6,-18.8 C10.6,-19.4 11,-21.6 12.2,-22.6 Z" fill="#e8412f"/>
${eye(10.4, -26.6, eyeR(12))}`);

// the chick: the hen's shape made young (a round body, a big head, a stub of a tail and a soft tuft for the comb), yellow
const kuiken = () =>
  G(`<path d="${birdFoot(-3.2, -6, 0.66, 1.4)} ${birdFoot(2.8, -6, 0.66, 1.4)}" fill="${BIRD_LEG}"/>
<path d="M-6.6,-11.4 C-9.4,-12.6 -10,-15 -8.4,-15.8 C-7.4,-14.4 -6.2,-13.6 -5,-13.4" fill="#f2b23a"/>
<path d="M-7.5,-10 C-7.5,-13.6 -4.6,-14.8 -1.6,-14.4 C-1.4,-17.8 1.4,-20 4.4,-19.6 C7.6,-19.2 9.4,-16.6 9,-13.6 C10,-10.4 8,-5 1,-5 C-4.4,-5 -7.5,-6.8 -7.5,-10 Z" fill="#ffc94d"/>
<path d="M1.6,-19.4 C1.2,-21.6 2.8,-22.6 3.8,-21.4 C4.6,-23 6.6,-22.4 6.2,-20.6 C7.2,-20.6 7.6,-19.4 6.8,-18.8 Z" fill="#ffc94d"/>
<path d="M-5,-10.2 C-2.6,-11.6 0.4,-11 1.4,-8.8 C-0.8,-7.6 -3.6,-8 -5,-10.2 Z" fill="#f2b23a"/>
<path d="M9,-15.6 L12,-14.2 L8.9,-12.8 Z" fill="${BIRD_LEG}"/>
${eye(5, -15.4, eyeR(11, true))}`);

const HORSE = '#a87650';
const MANE = '#5a3d28';
/** Move and scale a path's absolute coordinates (the horse's head and mane, made the foal's). */
const place = (d, s, dx, dy) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, x, y) => `${n(+x * s + dx)},${n(+y * s + dy)}`);
// the horse's head, mane and ear round its poll at (0, 0): a long soft head bowed forward with a round cheek
const H_EAR = 'M0.6,1 L1.2,-5 L5.2,0 Z';
const H_HEAD = 'M-2.5,6 C-2.5,0 2,-3.5 7,-1.5 C10.5,0 13,5 15.5,10 C17.5,14 17.5,18.5 13.5,20.4 C10.4,21.8 7.6,20 6,17.6 C4,14.8 0.4,14.8 -1.4,11.8 C-2.2,10.2 -2.5,8.2 -2.5,6 Z';
const H_NOSE = 'M9.2,16.4 C10.6,13.6 15.4,13.2 16.6,16.4 C17.4,19 15.6,20.8 13,20.6 C10.6,20.4 8.6,18.6 9.2,16.4 Z';
const H_MANE = 'M0,-1.5 C-5,-1 -8.5,3 -9.4,8 C-10,11.5 -11.4,15 -14,17.4 C-11.4,17.8 -8.6,16.2 -7.4,13.4 C-6.4,11 -5.6,8 -3.4,5.6 Z M0,-1 C2,-3 4.6,-2.6 5.6,-0.6 C3.6,-0.4 2,0.6 1,2.2 Z';
/** A horse's head on its poll (px, py) at scale s: the ear, the head, the light nose with its nostril, the mane. */
const horseHead = (px, py, s, eyeAt, r) => `<path d="${place(H_EAR, s, px, py)}" fill="${HORSE}"/><path d="${place(H_HEAD, s, px, py)}" fill="${HORSE}"/>
<path d="${place(H_NOSE, s, px, py)}" fill="#c99a74"/><circle cx="${n(px + 14.4 * s)}" cy="${n(py + 16.6 * s)}" r="${n(0.9 * s)}" fill="${INK}" stroke="none"/>
<path d="${place(H_MANE, s, px, py)}" fill="${MANE}"/>${face(px + eyeAt[0] * s, py + eyeAt[1] * s, r)}`;
// the horse: one soft body with its neck, the long head, the mane and the tail in dark brown
const paard = () =>
  G(`<path d="M-29,-46 C-37,-42 -38,-30 -34,-20 C-31,-24 -29.5,-32 -27,-37 Z" fill="${MANE}"/>
${quad({ x0: -31, x1: 23, top: -48, belly: -24.5, xr: -19, xf: 12, wt: 9.8, wb: 7.6, neck: [[19, -62], [28, -55]], leg: { ank: 0.68 } }, HORSE, HOOF)}
${horseHead(25, -66, 1, [5.4, 6.2], eyeR(20))}`);

// the foal: the horse's colours and head made young (a bigger head for its body, a big eye), a short round body, a
// short neck, short thick legs and a tuft of a tail
const veulen = () =>
  G(`<path d="M-13.6,-30 C-19,-29.4 -21,-24 -19.6,-18.6 C-18.4,-15.6 -16.2,-17.4 -16,-20 C-15.6,-23 -14.6,-26 -12.6,-27.4 Z" fill="${MANE}"/>
${quad({ x0: -15, x1: 11, top: -30, belly: -15.5, xr: -9, xf: 6, wt: 8.6, wb: 7.6, neck: [[9.5, -37], [16.5, -33]], leg: { ank: 0.7 } }, HORSE, HOOF)}
${horseHead(13, -41.5, 0.86, [5.8, 5.6], eyeR(17.2, true))}`);

// the duckling: Mijn tuintje's duck's beak, feet and belly band (its mother, garden-art.js) on a baby's shape: a round
// body, a big round head and a stub of a tail; the eye only, like her
const eendje = () =>
  G(`<path d="M-2.4,-5.5 L-2.4,-1.4 L-5.6,-1 L0.4,-1 Z M2.8,-5.5 L2.8,-1.4 L1.2,-1 L7.2,-1 Z" fill="#ff8a5b"/>
<path d="M8,-16.4 C10.8,-16.6 12.8,-15.8 12.8,-14.6 C12.8,-13.4 10.4,-13 8,-13.4 Z" fill="#ff8a5b"/>
<path d="M-10.6,-12.4 C-7.4,-11.8 -4.6,-11.8 -2.8,-12.8 C-3.2,-17.8 0.4,-20.4 4,-20 C7.6,-19.6 9.4,-16.6 8.6,-13.4 C9.6,-10.2 7.6,-5 0.6,-5 C-5.4,-5 -8.6,-7.2 -9.2,-9.6 C-9.6,-10.6 -10.2,-11.4 -10.6,-12.4 Z" fill="#fff0a6"/>
<path d="M-7.6,-9.2 C-3.6,-7 3.2,-6.8 7.2,-9.4 C5.4,-6.8 2,-6 -0.6,-6 C-4,-6 -6.6,-7.2 -7.6,-9.2 Z" fill="#f3d978" stroke="none"/>
<path d="M-5.8,-10.4 C-3.2,-11.8 0.4,-11.2 1.4,-8.8 C-0.8,-7.6 -4.2,-7.8 -5.8,-10.4 Z" fill="#f0d870"/>
${eye(4.6, -16, eyeR(11, true))}`);

// ---------- things ----------

/** An egg: `fill` its shell, `mark` (optional) a pattern in `markFill` (stripes, dots, a zigzag) so eggs differ by more than colour. */
export function eggArt(fill = '#fff3dc', mark = null, markFill = '#28245c') {
  const shell = 'M0,-16 C4.6,-16 6.6,-9.5 6.6,-6 C6.6,-2.2 3.8,0 0,0 C-3.8,0 -6.6,-2.2 -6.6,-6 C-6.6,-9.5 -4.6,-16 0,-16 Z';
  const marks = {
    stripes: `<path d="M-6.2,-7.6 C-2,-6.2 2,-6.2 6.2,-7.6 M-5.4,-3.4 C-2,-2.2 2,-2.2 5.4,-3.4" fill="none" stroke="${markFill}" stroke-width="2.2"/>`,
    dots: `<circle cx="-2.4" cy="-9.4" r="1.5" fill="${markFill}" stroke="none"/><circle cx="2.6" cy="-6.6" r="1.5" fill="${markFill}" stroke="none"/><circle cx="-2" cy="-3.6" r="1.5" fill="${markFill}" stroke="none"/><circle cx="2.8" cy="-11.6" r="1.1" fill="${markFill}" stroke="none"/>`,
    zigzag: `<path d="M-6,-8 L-3.6,-10.2 L-1.2,-8 L1.2,-10.2 L3.6,-8 L6,-10.2" fill="none" stroke="${markFill}" stroke-width="2"/>`,
    hearts: `<path d="M0,-4.4 C-3.2,-6.8 -3.2,-9.6 -1.4,-9.8 C-0.6,-9.9 0,-9.2 0,-8.6 C0,-9.2 0.6,-9.9 1.4,-9.8 C3.2,-9.6 3.2,-6.8 0,-4.4 Z" fill="${markFill}" stroke="none"/>`,
  };
  return G(`<path d="${shell}" fill="${fill}"/>${mark ? marks[mark] || '' : ''}<path d="${shell}" fill="none"/><path d="M-3.4,-11.4 C-2.6,-13.2 -1.4,-14 0,-14.2" fill="none" stroke="#ffffff" opacity="0.7"/>`, 1.8);
}

const hooi = () =>
  G(`<rect x="-21" y="-25" width="42" height="24" rx="5" fill="#f2cf6b"/><path d="M-21,-17 H21 M-21,-9 H21" fill="none" stroke="#d9a93c" stroke-width="1.6"/>
<path d="M-12,-25 V-1 M12,-25 V-1" fill="none" stroke="#c98a5a" stroke-width="2.4"/>
<path d="M-17,-21 l3,-2 M-6,-22 l2,-1.6 M3,-14 l3,-1.6 M15,-21 l2.6,-1.8 M-16,-6 l3,-1.6 M6,-5 l3,-1.6" fill="none" stroke="#fff3c4" stroke-width="1.4"/>
<path d="M-21,-24 l-2,-2 M21,-24 l2,-2 M-18,-25 l-1,-2 M18,-25 l1,-2" fill="none" stroke="#d9a93c" stroke-width="1.4"/>
<rect x="-21" y="-25" width="42" height="24" rx="5" fill="none"/>`);

const wortel = () =>
  G(`<path d="M-1,-25 C-6,-30 -8,-34 -6,-35.5 C-3,-33 -1.5,-30 -0.5,-27 M0.5,-26 C1,-31 3.5,-35 6,-35 C6.5,-31 4,-28 1.5,-25.5 M0,-26 C0,-31 0,-34 0,-35" fill="#7cc47a"/>
<path d="M-6,-25 C-6,-27 6,-27 6,-25 C6,-15 2,-5 0,-1 C-2,-5 -6,-15 -6,-25 Z" fill="#ff8a3d"/>
<path d="M-4.4,-18 h3 M1.4,-13 h3 M-2.6,-8 h2.4" fill="none" stroke="#d9652a" stroke-width="1.6"/>${shine('M-3.6,-23 C-3.4,-20 -3,-17 -2.4,-14')}`);

const kool = () =>
  G(`<path d="M-13,-9 C-14,-16 -10,-22 -4,-23 C-1,-26 4,-26 7,-23 C12,-21.5 14.5,-16 13,-9 C11.5,-3 6,-1 0,-1 C-6,-1 -11.5,-3 -13,-9 Z" fill="#8fd18a"/>
<path d="M-7,-12 C-7,-17.5 -3,-20.5 1,-20.5 C5,-20.5 8,-17 7.5,-12 C7,-7.5 4,-5.5 0,-5.5 C-4,-5.5 -7,-7.5 -7,-12 Z" fill="#c6ecb4"/>
<path d="M0,-20 V-6 M-4,-15 L0,-11 L4,-15" fill="none" stroke="#5fa84c" stroke-width="1.6"/>
<path d="M-13,-9 C-9,-6 -9,-14 -11,-19 M13,-9 C9,-6 9,-14 11,-19" fill="none" stroke="#5fa84c" stroke-width="1.6"/>`);

const pompoen = () =>
  G(`<path d="M0,-20 C-1,-23 0,-25 2.5,-25.5" fill="none" stroke="#5fa84c" stroke-width="3"/><path d="M0,-20 C-1,-23 0,-25 2.5,-25.5" fill="none"/>
<path d="M2,-21 C5,-24 9,-24 10.5,-22 C8,-20 5,-20 2,-21 Z" fill="#7cc47a"/>
<ellipse cx="-6.5" cy="-10" rx="7.5" ry="9.5" fill="#ff9d3d"/><ellipse cx="6.5" cy="-10" rx="7.5" ry="9.5" fill="#ff9d3d"/><ellipse cx="0" cy="-10.5" rx="6.5" ry="10" fill="#ffad4d"/>
${shine('M-3.4,-17 C-4.4,-14 -4.4,-10 -3.4,-7')}`);

const graan = () =>
  G(`<path d="M-9,-1 C-11,-4 -11,-6 -8,-6 H8 C11,-6 11,-4 9,-1 Z" fill="#c98a5a"/>
<path d="M-7,-6 C-7,-14 -9,-22 -8,-28 M0,-6 C0,-15 0,-24 0,-33 M7,-6 C7,-14 9,-22 8,-28" fill="none" stroke="#b8862b"/>
${[[-8, -27], [0, -31], [8, -27]].map(([x, y]) => [0, 5, 10].map((d) => `<ellipse cx="${x - 2.2}" cy="${y + d}" rx="1.9" ry="3" transform="rotate(-25 ${x - 2.2} ${y + d})" fill="#e8b84a" stroke="#b8862b" stroke-width="1.1"/><ellipse cx="${x + 2.2}" cy="${y + d}" rx="1.9" ry="3" transform="rotate(25 ${x + 2.2} ${y + d})" fill="#e8b84a" stroke="#b8862b" stroke-width="1.1"/>`).join('')).join('')}`);

const appel = () =>
  G(`<path d="M0,-16 C0,-19 1,-21 3,-22" fill="none" stroke="#8c5d3c" stroke-width="2.2"/><path d="M1,-18 C3,-21.5 7,-21.5 8,-19.5 C6,-17.5 3,-17.5 1,-18 Z" fill="#7cc47a"/>
<path d="M0,-15 C-4,-18 -8.5,-16 -8.5,-10 C-8.5,-4 -4.5,-1 -2,-1 C-1,-1 -0.6,-1.6 0,-1.6 C0.6,-1.6 1,-1 2,-1 C4.5,-1 8.5,-4 8.5,-10 C8.5,-16 4,-18 0,-15 Z" fill="#e8412f"/>
${shine('M-5,-12.5 C-5,-10.5 -4.4,-8.5 -3.4,-7')}`);

const gras = () =>
  G(`<path d="M-12,-1 C-12,-4 -10,-6 -6,-6 H6 C10,-6 12,-4 12,-1 Z" fill="#5fa84c"/>
<path d="M-10,-4 C-12,-10 -11,-16 -8,-20 C-7,-14 -6,-9 -5,-5 M-5,-5 C-6,-12 -4,-18 0,-21.5 C0,-15 0,-10 0,-5 M0,-5 C1,-12 4,-17 8,-20 C6.5,-14 5.5,-9 5,-5 M5,-5 C6,-10 9,-14 12,-15.5 C11,-11 10,-7 9.5,-4" fill="#7cc47a"/>`);

// the dog and the cat of the farm (Dieren voeren), on the same body and legs as the farm animals (no caps on their
// feet): the dog with floppy ears and a snout, the cat with pointy ones and whiskers (AGENTS.md: dogs never look like cats)
const DOG = '#c98a5a';
const hond = () =>
  G(`${tube('M-20,-26 C-26,-29 -27.5,-36 -24.5,-40', 2.4, DOG)}
${quad({ x0: -22, x1: 16, top: -33, belly: -16, xr: -13, xf: 8, wt: 8, wb: 7.4, leg: { paw: true } }, DOG, null,
    `<path d="M9.6,-29 C12.8,-28.6 15.4,-26.6 15.8,-23.4 C14.8,-20.2 12,-19.2 9.6,-20.6 C8.2,-23 8.2,-26.6 9.6,-29 Z" fill="#f1dcc4" stroke="none"/>`)}
<path d="M10,-32 C10,-39 14.6,-43 20,-42.6 C25.4,-42.2 28.6,-38.4 28.6,-33 C28.6,-28 25.6,-24.4 20.4,-24.4 C14.6,-24.4 10,-27 10,-32 Z" fill="${DOG}"/>${mend([[20.4, -24.4], [14.6, -24.4], [10, -27], [10, -32]], 0.42, 0.93, DOG)}
<path d="M22.4,-31.4 C25.4,-32.6 29.4,-32.4 30.8,-30 C31.8,-27.6 29.4,-25 25.6,-25 C23,-25 21.8,-27 22.4,-31.4 Z" fill="#f1dcc4"/><ellipse cx="29.6" cy="-30.8" rx="1.8" ry="1.5" fill="${INK}" stroke="none"/>
<path d="M13.6,-40 C9.6,-40.6 7.4,-35 8.8,-29.6 C10.2,-27 13.6,-28.4 14.6,-32.4 C15.2,-35 15,-38 13.6,-40 Z" fill="#8c5d3c"/>
${face(20.2, -35.2, eyeR(18.6))}`);

const CAT = '#a7a1b8';
const kat = () =>
  G(`<path d="M-17,-18 C-25,-19 -26.5,-31 -21,-36 C-19.6,-32 -20.6,-26 -15,-23" fill="${CAT}"/>
${quad({ x0: -19, x1: 13, top: -28, belly: -13, xr: -11, xf: 6.5, wt: 7, wb: 6.6, leg: { paw: true } }, CAT, null,
    `<path d="M-12,-27.4 l1.6,3.8 M-6,-28 l1.4,3.8 M0,-28 l1.2,3.8" fill="none" stroke="#7d7792" stroke-width="2"/>`)}
<path d="M6.4,-31 L6.8,-39 L12.2,-34 Z M13.4,-34.4 L17,-40 L19,-32.6 Z" fill="${CAT}"/><path d="M8.2,-33.8 L8.5,-36.6 L10.6,-34.6 Z M14.8,-34.4 L16.4,-37.2 L17.2,-34 Z" fill="#ffc8da" stroke="none"/>
<path d="M5.6,-26 C5.6,-32 9.6,-35 14,-35 C18.4,-35 22.4,-32 22.4,-26.4 C22.4,-21.4 18.6,-18.6 14,-18.6 C9.4,-18.6 5.6,-21.4 5.6,-26 Z" fill="${CAT}"/>${mend([[14, -18.6], [9.4, -18.6], [5.6, -21.4], [5.6, -26]], 0.24, 1, CAT)}
<ellipse cx="21.8" cy="-25.6" rx="1.3" ry="1" fill="#c9607f" stroke="none"/>${face(16.2, -27.8, eyeR(16.8))}
<path d="M20.6,-23.4 l5.4,-0.8 M20.6,-22 l5,1" fill="none" stroke-width="1.6"/>`);

/** A dog biscuit shaped like a bone. */
const koekje = () =>
  G(`<path d="M-7,-6.5 C-8,-9.6 -11.6,-9.6 -11,-6.4 C-12,-5.8 -12,-2.2 -10,-2.4 C-9.4,0.2 -5.6,-0.2 -6.6,-3 H6.6 C5.6,-0.2 9.4,0.2 10,-2.4 C12,-2.2 12,-5.8 11,-6.4 C11.6,-9.6 8,-9.6 7,-6.5 Z" fill="#e2b07a"/><circle cx="-2" cy="-4.8" r="0.7" fill="#a06e48" stroke="none"/><circle cx="2" cy="-4.8" r="0.7" fill="#a06e48" stroke="none"/>`, 1.6);

/** A little fish (for the cat). */
const vis = () =>
  G(`<path d="M-11,-10 L-6,-6 L-11,-2 Z" fill="#7cc6fe"/><path d="M-7,-6 C-4,-11 4,-12 9,-8 C11,-6.6 11,-5.4 9,-4 C4,0 -4,-1 -7,-6 Z" fill="#9fd6ff"/>
<path d="M-1,-9.4 C0,-7.6 0,-4.4 -1,-2.6" fill="none" stroke="#5fb4f0" stroke-width="1.4"/>${eye(5.4, -7, 1.1)}`, 1.6);

/** One grain (the hen's and the duck's, to count): a wheat grain, pointed at the top, with its crease. */
const korrel = () => G(`<path d="M0,-8.8 C2.6,-7.6 4,-4.6 3.6,-2.4 C3.2,-0.6 1.8,0 0,0 C-1.8,0 -3.2,-0.6 -3.6,-2.4 C-4,-4.6 -2.6,-7.6 0,-8.8 Z" fill="#e8b84a"/><path d="M0,-6.8 C-0.6,-4.6 -0.6,-3 0,-1.4" fill="none" stroke="#b8862b" stroke-width="1.2"/>`, 1.6);

/** A wooden feeding trough. */
const bak = () =>
  G(`<path d="M-26,-4 V-1 M26,-4 V-1" fill="none" stroke-width="4"/><path d="M-29,-20 H29 L24,-4 H-24 Z" fill="#c98a5a"/><path d="M-25,-15 H25 M-23,-9 H23" fill="none" stroke="#a06e48" stroke-width="1.8"/><path d="M-29,-20 H29" fill="none" stroke="#e2b07a" stroke-width="2"/><path d="M-29,-20 H29 L24,-4 H-24 Z" fill="none"/>`);

export const FARM_ART = Object.freeze({
  koe: koe(),
  kalf: kalf(),
  schaap: schaap(),
  lam: lam(),
  varken: varken(),
  big: big(),
  kip: kip(),
  kuiken: kuiken(),
  paard: paard(),
  veulen: veulen(),
  eendje: eendje(),
  ei: eggArt(),
  hooi: hooi(),
  wortel: wortel(),
  kool: kool(),
  pompoen: pompoen(),
  graan: graan(),
  appel: appel(),
  gras: gras(),
  hond: hond(),
  kat: kat(),
  koekje: koekje(),
  vis: vis(),
  korrel: korrel(),
  bak: bak(),
});

/** One farm drawing as its own svg, its box round its foot point (a little margin for the outline). */
export function farmSvg(id, cls = '') {
  const fr = FARM_FRAMES[id];
  if (!fr || !FARM_ART[id]) return '<svg viewBox="0 0 10 10" aria-hidden="true"></svg>';
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="${[fr[0] - 1, fr[1] - 1, fr[2] - fr[0] + 2, fr[3] - fr[1] + 2].map((v) => +v.toFixed(2)).join(' ')}" aria-hidden="true">${FARM_ART[id]}</svg>`;
}
