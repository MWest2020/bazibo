// Kerstsfeer, the layer itself (release flag 'kerst'; js/kerst.js says when, and has the rules). main.js
// imports this file only while kerstOn() says yes: outside the date window, with the flag off or switched
// off by a parent, it is never fetched.
//
// What it puts on the page, all aria-hidden and `pointer-events: none` (a tap always reaches what is
// under it), all our own drawings in the house colours (no ids, url(#), <use>, styles or text):
//  - `html.kerst`, which turns on the static touches in css/style.css (the snow ridge on the home screen's
//    sections) and Mijn tuintje's snowy hills (games/tuintje/art.js);
//  - #kerst-snow: falling flakes over the home screen, Settings and the games' menus only, never over a
//    play screen (setScreen). CSS animations of `transform` only (the compositor moves them; nothing asks
//    for animation frames), paused while the page is hidden, none with reduced motion;
//  - a garland along the top of the home screen, lower toward the sides with a tail down each, never over
//    or under the settings button (garlandSvg);
//  - #kerst-floor: the snow that settles along the bottom edge while the home screen is open (a CSS
//    animation of transform, to a cap; the home screen is clipped above it), still with reduced motion;
//  - #kerst-tree: a Christmas tree on the home screen's background, behind everything on it;
//  - a snow cap on the logo's b.
// Mark's wishes of 13 Dec 2026 20:22: "Sneeuw mag iets duidelijker en kan het blijven liggen zolang het scherm
// open is? Slinger mogen iets lager aan de zijkanten. En een kerstboom op de achtergrond."
// Sizes set from here multiply by uiScale() (classroom displays, js/groot.js).

import { flakes, snowScreen, FLAKES, restAfterIdle } from './kerst.js';
import { uiScale } from './groot.js';

const svg = (viewBox, body, cls) => `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

/** A six-armed crystal: a pale blue line under a white one, so it reads on the light paper and the night page. */
const CRYSTAL_ARMS = 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.2 2.4M12 2l2.2 2.4M12 22l-2.2-2.4M12 22l2.2-2.4';
export const CRYSTAL = svg(
  '0 0 24 24',
  `<path d="${CRYSTAL_ARMS}" fill="none" stroke="#87a3cc" stroke-width="4.2" stroke-linecap="round"/><path d="${CRYSTAL_ARMS}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`,
  'kf-crystal',
);

/** The garland's lights, in the brand's scrap colours. */
const LIGHTS = ['#f08a5e', '#ffc531', '#3f86d0', '#c8508a', '#2a8f88'];

const f1 = (n) => n.toFixed(1);
const quad = (a, c, b) => (t) => {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
const meets = (box, r) => !!r && box[0] < r.x1 && box[2] > r.x0 && box[1] < r.y1 && box[3] > r.y0;

/**
 * The garland, one drawing as wide as the screen (Mark, 13 Dec 2026: "Slinger mogen iets lager aan de
 * zijkanten"): swags along the top that hang lower toward the left and right edges, and at each edge a tail
 * hanging down the side, a bow where it turns. `w`: the width in the drawing's own units (CSS px / uiScale);
 * `tail`: how far the tails hang (units); `avoid`: the header buttons' boxes in the same units ({x0, y0, x1, y1},
 * one or a list): no tuft, light or bow of the garland is drawn where it would touch one, so the garland never
 * lies over or under a button (it seems to pass behind it); a tail with a button above it starts, with its bow,
 * just under that button and hangs as far. Returns { svg, height, width }.
 */
export function garlandSvg({ w = 390, tail = 110, avoid = null } = {}) {
  const W = Math.max(Math.round(w), 200);
  const rs = (Array.isArray(avoid) ? avoid : avoid ? [avoid] : []).map((a) => ({ x0: a.x0 - 3, y0: a.y0 - 3, x1: a.x1 + 3, y1: a.y1 + 3 }));
  const hit = (box) => rs.some((r) => meets(box, r));
  const n = Math.max(2, Math.round(W / 100));
  const edge = 8; // the tails hang this far in from the edge
  const ay = (x) => 6 + 14 * Math.abs((x - W / 2) / (W / 2 - edge)) ** 2; // 6 in the middle, 20 at the edges
  let rope = '';
  let shine = '';
  let lights = '';
  const tuft = (x, y, i) => {
    if (hit([x - 5.8, y - 5.8, x + 5.8, y + 5.8])) return;
    rope += `<circle cx="${f1(x)}" cy="${f1(y)}" r="4.6" fill="${i % 3 ? '#2f7d4f' : '#3f9a63'}"/>`;
    if (i % 2) shine += `<path d="M${f1(x - 2)} ${f1(y - 1.6)}l2 1.4 2-1.4" fill="none" stroke="#6cc08a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  const light = (x, y, k) => {
    if (hit([x - 4.6, y, x + 4.6, y + 15.4])) return;
    const c = LIGHTS[k % LIGHTS.length];
    lights += `<rect x="${f1(x - 2.6)}" y="${f1(y)}" width="5.2" height="4" rx="1.2" fill="#6b6790"/>` +
      `<path d="M${f1(x)} ${f1(y + 3.6)}c-4.4 0-5.4 5-4.2 8 1 2.2 2.7 3.2 4.2 3.2s3.2-1 4.2-3.2c1.2-3 0.2-8-4.2-8z" fill="${c}"/>` +
      `<path d="M${f1(x - 2)} ${f1(y + 7)}q0.5-1.5 1.7-2" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>`;
  };
  // the swags along the top, from tail to tail
  const xs = Array.from({ length: n + 1 }, (_, k) => edge + ((W - 2 * edge) * k) / n);
  let li = 0;
  let ti = 0;
  for (let k = 0; k < n; k++) {
    const a = [xs[k], ay(xs[k])];
    const b = [xs[k + 1], ay(xs[k + 1])];
    const at = quad(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 24], b);
    const steps = Math.round((b[0] - a[0]) / 3.9);
    for (let i = 0; i <= steps; i++) {
      const [x, y] = at(i / steps);
      tuft(x, y + (i % 2 ? 1.2 : -1.2), ti++);
    }
    for (const t of [0.25, 0.5, 0.75]) {
      const [x, y] = at(t);
      light(x, y + 3.5, li++);
    }
  }
  // the tails down the sides, a light every 26 units, a bow where each turns; under a button the tail starts
  // (with its bow) just below it
  const hang = Math.max(tail, 30);
  let end = 0;
  let bows = '';
  for (const x0 of [edge, W - edge]) {
    const inward = x0 < W / 2 ? 1 : -1;
    const col = [x0 - 9, 0, x0 + 9, Infinity];
    const over = rs.filter((r) => meets(col, r) && r.y0 < ay(x0) + hang);
    const top = over.length ? Math.max(...over.map((r) => r.y1)) + 6 : ay(x0);
    const bottom = top + hang;
    end = Math.max(end, bottom);
    const at = quad([x0, top], [x0 + 5 * inward, (top + bottom) / 2], [x0, bottom]);
    const steps = Math.round((bottom - top) / 3.9);
    for (let i = 0; i <= steps; i++) {
      const [x, y] = at(i / steps);
      tuft(x + (i % 2 ? 1 : -1), y, ti++);
    }
    for (let y = top + 22; y < bottom - 4; y += 26) {
      const [x] = at((y - top) / (bottom - top));
      light(x, y, li++);
    }
    const bx = x0;
    const by = top + 2;
    if (!hit([bx - 9, by - 6, bx + 9, by + 14])) {
      bows += `<path d="M${f1(bx)} ${f1(by)}c-3-5-9-6-8.5-1.5 0.3 3 5 3.5 8.5 1.5zM${f1(bx)} ${f1(by)}c3-5 9-6 8.5-1.5-0.3 3-5 3.5-8.5 1.5z" fill="#d8434e"/>` +
        `<path d="M${f1(bx - 1)} ${f1(by + 1)}l-4 12 3-1.5 1.5 2.5 1-13zM${f1(bx + 1)} ${f1(by + 1)}l4 12-3-1.5-1.5 2.5-1-13z" fill="#b8323f"/>` +
        `<circle cx="${f1(bx)}" cy="${f1(by + 0.2)}" r="2.3" fill="#e8636b"/>`;
    }
  }
  const height = Math.ceil(end + 18);
  return { svg: svg(`0 0 ${W} ${height}`, rope + shine + lights + bows, 'kg-drape'), height, width: W };
}

/** The Christmas tree on the home screen's background (Mark, 13 Dec 2026: "En een kerstboom op de
 *  achtergrond"): flat, three tiers in the garland's greens, a little snow on each tier, five baubles in the
 *  brand's colours and a star, in a 120 x 160 frame. Our own drawing. */
const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? 5.4 : 12;
    pts.push(`${f1(60 + rr * Math.cos(a))} ${f1(17 + rr * Math.sin(a))}`);
  }
  return `M${pts.join('L')}Z`;
})();
export const TREE = svg(
  '0 0 120 160',
  '<path d="M51 132h18v20q0 4-4 4h-10q-4 0-4-4z" fill="#8a5a3c"/>' +
    '<path d="M60 70L106 128q3 6-4 6H18q-7 0-4-6z" fill="#2f7d4f"/>' +
    '<path d="M60 48L94 96q3 6-4 6H30q-7 0-4-6z" fill="#3f9a63"/>' +
    '<path d="M60 26L82 64q3 6-4 6H42q-7 0-4-6z" fill="#4aa86f"/>' +
    '<path d="M16 130q8-5 14 0 8-5 14 0M76 130q8-5 14 0 8-5 14 0M28 98q7-4 12 0M80 98q7-4 12 0M40 66q6-4 10 0M70 66q6-4 10 0" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>' +
    '<circle cx="46" cy="118" r="5.5" fill="#f08a5e"/><circle cx="78" cy="112" r="5.5" fill="#3f86d0"/>' +
    '<circle cx="60" cy="88" r="5" fill="#c8508a"/><circle cx="72" cy="56" r="4.5" fill="#ffc531"/>' +
    '<circle cx="47" cy="78" r="4.5" fill="#2a8f88"/>' +
    `<path d="${STAR}" fill="#ffc531" stroke="#d99a0e" stroke-width="1.6" stroke-linejoin="round"/>`,
  'kerst-tree-art',
);

/** The snow cap on the logo's b, in the mark's own 96 x 96 frame (js/logo.js markSvg): along the top edge
 *  of the big orange scrap, with three small drips. */
export const LOGO_CAP = svg(
  '0 0 96 96',
  '<path d="M11 18C10 12.5 15.5 10 21 11.4C25 8.4 31 8.5 35 10.4C40 7 47 7 51 9.4C56 6.4 63 7 67 9.8C72 7.8 79 8.8 82.4 11.4C87.4 11.4 89.4 14.4 87.6 17.6C85.4 19 83 18.6 81 19C79.4 23.8 75.4 23.8 75 19.4C70 19 64 18.2 58.4 17.6C56.8 23.4 52 23.4 52 17.2C46 16.8 38 17.2 30.4 18.6C28.8 22.2 25 22.2 24.6 19.6C19 20.2 15 21 11 18Z" fill="#ffffff" stroke="#b9cde6" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M18 13.6q6-2.4 12-1M56 10.6q6-1.8 11 0" fill="none" stroke="#e4edf8" stroke-width="1.6" stroke-linecap="round"/>',
  'kerst-cap',
);

const SWAY = ['kf-sway-a', 'kf-sway-b', 'kf-sway-c'];

/**
 * Put the layer on the page. `count`: how many flakes (kerst.js flakeCount; 0 with reduced motion).
 * `restMs`: with a number above 0 (main.js: flag 'kerst-rustig', the Android app only) the snow rests after that
 * long without a touch (`html.kerst-rest`, kerst.js restAfterIdle); 0: it falls as long as the screen is open.
 * Returns { setScreen(name), setCount(n), unmount() }. Unmount takes away everything it added.
 */
export function mountKerst({ doc = globalThis.document, win = globalThis.window, count = 0, screen = 'home', restMs = 0 } = {}) {
  const root = doc.documentElement;
  root.classList.add('kerst');
  const scale = () => uiScale(win); // read each time: a resize or a turn can cross a large-screen tier

  const snow = doc.createElement('div');
  snow.id = 'kerst-snow';
  snow.setAttribute('aria-hidden', 'true');
  // a small device (the low count) lets its flakes fall straight: one moving layer each instead of two
  const sway = (n) => n > FLAKES.low;
  function fill(n) {
    snow.textContent = '';
    const ui = scale();
    for (const f of flakes(n)) {
      const outer = doc.createElement('i');
      outer.className = 'kf';
      outer.style.left = `${f.x}%`;
      outer.style.width = outer.style.height = `${Math.round(f.size * ui)}px`;
      outer.style.animationDuration = `${f.dur}s`;
      outer.style.animationDelay = `${f.delay}s`;
      const inner = doc.createElement('b');
      inner.className = `kf-in ${sway(n) ? `${SWAY[Math.round(f.sway) % 3]} ` : ''}${f.crystal ? 'kf-c' : 'kf-dot'}`;
      if (sway(n)) inner.style.animationDuration = `${f.swayDur}s`;
      if (f.crystal) inner.innerHTML = CRYSTAL;
      outer.append(inner);
      snow.append(outer);
    }
    snow.dataset.flakes = String(n);
  }
  fill(count);
  doc.body.append(snow);

  // the garland: one drawing as wide as the screen, drawn again after a resize and when the home screen
  // shows (the settings button's box is only known while it is on the screen)
  const home = doc.getElementById('screen-home');
  const garland = doc.createElement('div');
  garland.className = 'kerst-garland';
  garland.setAttribute('aria-hidden', 'true');
  home?.prepend(garland);
  let drawn = '';
  const drape = () => {
    const ui = scale();
    const w = Math.max(home?.clientWidth || win.innerWidth || 0, 320); // inside a scrollbar, if the screen has one
    const g = garland.getBoundingClientRect();
    const avoid = [];
    for (const b of home?.querySelectorAll('.home-top button') || []) {
      const r = b.getBoundingClientRect();
      if (r.width) avoid.push({ x0: (r.left - g.left) / ui, y0: (r.top - g.top) / ui, x1: (r.right - g.left) / ui, y1: (r.bottom - g.top) / ui });
    }
    const key = `${w} ${win.innerHeight} ${ui} ${avoid.map((a) => Object.values(a).map(Math.round).join(',')).join(' ')}`;
    if (key === drawn) return;
    drawn = key;
    const tail = Math.min(Math.max(((win.innerHeight || 640) * 0.14) / ui, 50), 150); // in the drawing's own units
    const d = garlandSvg({ w: w / ui, tail, avoid });
    garland.innerHTML = d.svg;
    const art = garland.firstElementChild;
    art.setAttribute('width', String(Math.round(d.width * ui)));
    art.setAttribute('height', String(Math.round(d.height * ui)));
  };
  drape();

  // the snow that settles while the home screen is open (Mark: "kan het blijven liggen zolang het scherm open
  // is?"): a bank along the bottom edge that grows for a few minutes to its cap (css/style.css, a transform
  // only), under the home screen, which is clipped above it (html.kerst #screen-home), so it never lies over
  // a tile or a button; it starts again from nothing when the home screen comes back. Still with reduced
  // motion.
  const floor = doc.createElement('div');
  floor.id = 'kerst-floor';
  floor.setAttribute('aria-hidden', 'true');
  doc.body.append(floor);

  // the Christmas tree on the home screen's background: in the free space beside the tiles on a wide screen
  // (standing on the snow), else at the foot of the home screen, under the last section; none on a very
  // narrow phone
  const inner = home?.querySelector('.home-inner');
  const tree = doc.createElement('span');
  tree.id = 'kerst-tree';
  tree.setAttribute('aria-hidden', 'true');
  tree.innerHTML = TREE;
  inner?.prepend(tree);
  const placeTree = () => {
    const ui = scale();
    const w = win.innerWidth || 0;
    const groups = doc.getElementById('tile-groups')?.getBoundingClientRect();
    const side = groups && groups.width ? Math.min(groups.left, w - groups.right) : 0;
    const where = side >= 110 * ui ? 'side' : w >= 340 * ui ? 'foot' : 'none';
    tree.dataset.place = where;
    if (where === 'side') tree.style.setProperty('--kerst-tree-w', `${Math.round(Math.min(200 * ui, side - 28 * ui))}px`);
    else tree.style.removeProperty('--kerst-tree-w');
  };
  placeTree();
  const onResize = () => {
    drape();
    placeTree();
  };
  win.addEventListener('resize', onResize);
  // again once the page has laid itself out: main.js sizes the sections (layoutTiles) in a ResizeObserver and
  // after its styles are in, which can come after a resize event or after this layer was mounted
  const RO = win.ResizeObserver || globalThis.ResizeObserver;
  const watch = typeof RO === 'function' ? new RO(() => onResize()) : null;
  for (const el of [home, doc.getElementById('tile-groups')]) if (el && watch) watch.observe(el);

  const mark = doc.getElementById('brand-mark');
  const cap = doc.createElement('span');
  cap.className = 'kerst-cap-box';
  cap.setAttribute('aria-hidden', 'true');
  cap.innerHTML = LOGO_CAP;
  mark?.append(cap);

  // paused while the page is hidden (a tab in the background, the app in the background)
  const onVisible = () => root.classList.toggle('kerst-paused', doc.visibilityState === 'hidden');
  const changed = () => doc.dispatchEvent(new Event('kerstchange')); // a game showing art of its own (Mijn tuintje) draws again
  doc.addEventListener('visibilitychange', onVisible);
  onVisible();

  // rustige sneeuw (restMs > 0): off the page after restMs without a touch, a key or a scroll, back on the next one
  const WAKE = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  // (with reduced motion no flake falls and the class changes nothing; the timer stays, so it still rests when
  // reduced motion is turned off later and setCount() brings the flakes)
  const rest = restMs > 0
    ? restAfterIdle({ ms: restMs, onRest: () => root.classList.add('kerst-rest'), onWake: () => root.classList.remove('kerst-rest') })
    : null;
  const poke = () => rest?.poke();
  if (rest) for (const e of WAKE) doc.addEventListener(e, poke, { capture: true, passive: true });

  const setScreen = (name) => {
    snow.hidden = !snowScreen(name);
    floor.hidden = name !== 'home'; // hidden it stops; shown again its animation starts from nothing
    if (name === 'home') onResize();
    if (snowScreen(name)) rest?.poke(); // a new screen (also by Android's back button, which fires no key) wakes it
  };
  setScreen(screen);
  changed();

  return {
    setScreen,
    setCount: fill,
    unmount() {
      doc.removeEventListener('visibilitychange', onVisible);
      if (rest) for (const e of WAKE) doc.removeEventListener(e, poke, { capture: true });
      rest?.stop();
      win.removeEventListener('resize', onResize);
      watch?.disconnect();
      snow.remove();
      garland.remove();
      floor.remove();
      tree.remove();
      cap.remove();
      root.classList.remove('kerst', 'kerst-paused', 'kerst-rest');
      changed();
    },
  };
}
