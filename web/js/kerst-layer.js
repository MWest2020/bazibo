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
//  - a garland along the top of the home screen, behind the settings button;
//  - a snow cap on the logo's b.
// Sizes set from here multiply by uiScale() (classroom displays, js/groot.js).

import { flakes, snowScreen, FLAKES } from './kerst.js';
import { uiScale } from './groot.js';

const svg = (viewBox, body, cls) => `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

/** A six-armed crystal: a pale blue line under a white one, so it reads on the light paper and the night page. */
const CRYSTAL_ARMS = 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.2 2.4M12 2l2.2 2.4M12 22l-2.2-2.4M12 22l2.2-2.4';
export const CRYSTAL = svg(
  '0 0 24 24',
  `<path d="${CRYSTAL_ARMS}" fill="none" stroke="#9fb7d9" stroke-width="3.6" stroke-linecap="round"/><path d="${CRYSTAL_ARMS}" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/>`,
  'kf-crystal',
);

/** The garland's lights, in the brand's scrap colours. */
const LIGHTS = ['#f08a5e', '#ffc531', '#3f86d0', '#c8508a', '#2a8f88'];

/** One swag of the garland (100 x 40): a full green rope of overlapping tufts along a curve, three lights
 *  hanging from it. */
export function garlandSwag(k) {
  const at = (t) => {
    const u = 1 - t;
    return [u * u * -2 + 2 * u * t * 50 + t * t * 102, u * u * 6 + 2 * u * t * 30 + t * t * 6];
  };
  let rope = '';
  for (let i = 0; i <= 26; i++) {
    const [x, y] = at(i / 26);
    const dy = i % 2 ? 1.2 : -1.2;
    rope += `<circle cx="${x.toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="4.6" fill="${i % 3 ? '#2f7d4f' : '#3f9a63'}"/>`;
  }
  for (let i = 1; i < 26; i += 2) {
    const [x, y] = at(i / 26);
    rope += `<path d="M${(x - 2).toFixed(1)} ${(y - 1.6).toFixed(1)}l2 1.4 2-1.4" fill="none" stroke="#6cc08a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const lights = [0.25, 0.5, 0.75]
    .map((t, i) => {
      const [x, y0] = at(t);
      const y = y0 + 3.5;
      const c = LIGHTS[(k * 3 + i) % LIGHTS.length];
      return `<rect x="${(x - 2.6).toFixed(1)}" y="${y.toFixed(1)}" width="5.2" height="4" rx="1.2" fill="#6b6790"/>` +
        `<path d="M${x.toFixed(1)} ${(y + 3.6).toFixed(1)}c-4.4 0-5.4 5-4.2 8 1 2.2 2.7 3.2 4.2 3.2s3.2-1 4.2-3.2c1.2-3 0.2-8-4.2-8z" fill="${c}"/>` +
        `<path d="M${(x - 2).toFixed(1)} ${(y + 7).toFixed(1)}q0.5-1.5 1.7-2" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>`;
    })
    .join('');
  return svg('0 0 100 40', rope + lights, 'kg-swag');
}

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
 * Returns { setScreen(name), setCount(n), unmount() }. Unmount takes away everything it added.
 */
export function mountKerst({ doc = globalThis.document, win = globalThis.window, count = 0, screen = 'home' } = {}) {
  const root = doc.documentElement;
  root.classList.add('kerst');
  const scale = uiScale(win);

  const snow = doc.createElement('div');
  snow.id = 'kerst-snow';
  snow.setAttribute('aria-hidden', 'true');
  // a small device (the low count) lets its flakes fall straight: one moving layer each instead of two
  const sway = (n) => n > FLAKES.low;
  function fill(n) {
    snow.textContent = '';
    for (const f of flakes(n)) {
      const outer = doc.createElement('i');
      outer.className = 'kf';
      outer.style.left = `${f.x}%`;
      outer.style.width = outer.style.height = `${Math.round(f.size * scale)}px`;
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

  // the garland: as many swags as the screen is wide (100 px each, centred, the ends cut off), more after a resize
  const home = doc.getElementById('screen-home');
  const garland = doc.createElement('div');
  garland.className = 'kerst-garland';
  garland.setAttribute('aria-hidden', 'true');
  const swags = () => {
    const want = Math.ceil(Math.max(win.innerWidth || 0, 360) / (100 * scale)) + 2;
    for (let k = garland.childElementCount; k < want; k++) garland.insertAdjacentHTML('beforeend', garlandSwag(k));
  };
  swags();
  win.addEventListener('resize', swags);
  home?.prepend(garland);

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

  const setScreen = (name) => {
    snow.hidden = !snowScreen(name);
  };
  setScreen(screen);
  changed();

  return {
    setScreen,
    setCount: fill,
    unmount() {
      doc.removeEventListener('visibilitychange', onVisible);
      win.removeEventListener('resize', swags);
      snow.remove();
      garland.remove();
      cap.remove();
      root.classList.remove('kerst', 'kerst-paused');
      changed();
    },
  };
}
