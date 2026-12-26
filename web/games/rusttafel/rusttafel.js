// Rusttafel (Calm Table): calm play where every touch answers (docs/plans/designs-2026-12.md part 3,
// docs/games/rusttafel.md). One tile in Creatief that opens five activities: the Zandtafel's Strooien (falling sand
// with eight colours, the toverlepel, the bottles and Schudden) and Graven en bouwen (a tray from above: furrows, sand
// shapes, water in the moat), the Vijver, Lichtjes and Kleurenwind. No score, no timer, nothing to win, nothing wrong,
// no end: Rustig stoppen's zandlopertje stops it when a play time is set, and "Weer rustig" slowly brings a scene back
// to its start.
//
// This file is the menu, the play screen, the fingers (Pointer Events, any number at once), the loop and the carer's
// card. The models are pure (sand.js, tray.js, scenes.js) and drawn by sand-draw.js and scenes.js.
//
// - The back button is every game's back button: one tap leaves (Mark, 25 Dec 2026: "Rusttafel mag gewoon de terug toets
//   hebben en niet indrukken"; v3 had to be held). It answers on its pointerup too, so a tap while another finger is
//   still in the sand leaves as well, and the click that follows is eaten (it must not press the menu's back there).
// - "Voor begeleiders" (on the menu, a padlock, behind askParent): sound on or off and Zachter licht (a dim layer over
//   the play screen). Those two are all that is saved (`sound`, `soft`).
// - The loop runs only while the play screen shows with no card over it and the page is visible; a still scene sleeps.
import { meta, ACTIVITIES } from './meta.js';
import * as S from './sand.js';
import * as T from './tray.js';
import * as SC from './scenes.js';
import { smoothLook, drawSand, drawTray } from './sand-draw.js';
import { activitySvg, swatchSvg, toolSvg, bottleSvg, windSwatchSvg, modeSvg, WIND_COLOURS, AUTUMN, BLOSSOM, PADLOCK } from './art.js';
import { sandSprite, drawShape, scaleOf, footOf, FLAGS, BOX, KINDS } from './shapes.js';
import { nameOf } from '../verf/mix.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
/** Canvas pixels per CSS pixel for the Vijver and Lichtjes: one, and fewer on a big screen (at most SCENE_PIXELS). */
const SCENE_PIXELS = 440000;
const WIND_PIXELS = 220000; // Kleurenwind: fewer still (each ribbon is two strokes)
/** The sharp top canvas (sand shapes, fish and pads, leaves): device pixels up to 2, at most TOP_PIXELS. */
const TOP_PIXELS = 1600000;
const topScale = (w, h, dpr) => Math.max(1, Math.min(Math.min(2, dpr), Math.sqrt(TOP_PIXELS / Math.max(1, w * h))));
const SHAPE_CSS = 30; // a shape's heap's radius at least, CSS px (a little more on a big screen); its picture covers it
const sceneScale = (w, h) => Math.min(1, Math.sqrt(SCENE_PIXELS / Math.max(1, w * h)));
const SHH_GAP = 420; // ms between two "shhh"s of one finger
const PLANK = 14; // CSS px: the wooden plank the sand stands on (rusttafel.css)
const TRAY_CELLS = 24000; // the Zandbak's grid: finer than v2's 16,000, so contours follow a groove, not the cells
const BOTTLE_CYCLE = [null, ...S.BOTTLES];
/** A little twinkling star (a friend laughs): sunny yellow, ink round it. */
const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.6 6.4L19 10l-6.4 2.6L10 19l-2.6-6.4L1 10l6.4-2.6z" fill="#ffc93c" stroke="#28245c" stroke-width="1.4" stroke-linejoin="round"/><path d="M8.2 6.8L10 4" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/></svg>';
const WIG_MS = 1000; // a sand shape's little wiggle: one and a half swings, three changes a second at most

export function createRusttafel(shell) {
  const { t } = shell;
  // the shell's click, only while the carer's sound is on (the audio is unlocked either way)
  const tap = () => (store.loadGameOption(meta.id, 'sound', true) !== false ? shell.tap() : sfx.unlock());
  const owned = () => shell.unlock.owned;
  const locked = (choice) => meta.isLocked(choice, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const hiddenPage = () => document.visibilityState === 'hidden';
  const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const soundOn = () => store.loadGameOption(meta.id, 'sound', true) !== false;
  const softOn = () => store.loadGameOption(meta.id, 'soft', false) === true;

  let act = null; // the activity on screen
  const tools = { colour: 0, tool: 'pour', bottle: null, dig: 'graven', wcolour: -1, wmode: 'linten' };
  const fingers = new Map(); // pointerId -> { x, y, px, py, shh, note, moved, last }
  let size = { w: 0, h: 0, dpr: 1 };
  let raf = 0;
  let lastT = 0;
  // the models
  let sand = null;
  let sandImg = null;
  let sandPix = null;
  let look = null; // sand-draw.js smoothLook: what stays the same between frames
  let sandLookArgs = null; // its pixels per cell, pattern period and outline threshold for this size
  let tray = null;
  let trayImg = null;
  let trayPix = null;
  let pond = null;
  let lights = null;
  let wind = null;
  let glow = null;
  let traySc = 1; // tray pixels per cell, each way
  // the play area's place on the page, measured when a finger goes down (not on every move: a move also moves the
  // spade, and measuring after that would make the browser work out the page again each time)
  let areaRect = null;
  // the tray's contour lines: about 2 CSS px wide, in tray pixels
  const trayLine = () => (tray ? Math.max(2, Math.round((2 * traySc * tray.cols) / Math.max(1, size.w))) : 2);
  let tileImg = null; // one tile's pixels on their way to the canvas
  let tilePix = null;
  let topRes = 1; // top canvas pixels per CSS px
  const shapeSprites = new Map();
  const shownShapes = new Map(); // id -> { c, born, gone, box, wig }
  const bitCache = new Map();
  let lastMix = 0;
  let lastPondTap = { t: -1e9, x: 0, y: 0 };
  let bubbleTimer = 0;
  // the speed numbers (testHook().stats(); tools/rusttafel-fps.py)
  const frames = [];
  const costs = [];

  shell.unlock.onChange(() => {
    if (onScreen('rusttafel-menu')) renderMenu();
    if (act && onScreen('rusttafel')) renderTools();
  });
  shell.onShow((name) => {
    if (name === 'rusttafel-menu') renderMenu();
    if (name === 'rusttafel') {
      applySoft();
      requestAnimationFrame(() => {
        layout();
        schedule();
      });
    } else {
      letGo();
      stopLoop();
    }
  });
  shell.onLangChange(() => {
    if (onScreen('rusttafel-menu')) renderMenu();
    if (act) renderTexts();
  });
  globalThis.addEventListener?.('resize', () => {
    if (act && onScreen('rusttafel')) layout();
  });
  document.addEventListener('visibilitychange', () => {
    if (hiddenPage()) {
      letGo();
      stopLoop();
    } else if (act && onScreen('rusttafel')) schedule();
  });

  // ---------- the menu ----------

  function renderMenu() {
    const box = $('#rusttafel-menu');
    box.textContent = '';
    box.appendChild(menuLine(t('rusttafel.lead'), { cls: 'rt-lead' }));
    const row = document.createElement('div');
    row.className = 'option-row rt-acts';
    box.appendChild(row);
    for (const id of ACTIVITIES) {
      const isLocked = locked({ activity: id });
      const card = optionCard({
        art: activitySvg(id),
        title: t(`rusttafel.act.${id}`),
        sub: t(`rusttafel.sub.${id}`),
        locked: isLocked,
        cls: 'wide rt-act',
      });
      if (isLocked) {
        // its name stays its words (the title and the line), then "volledige versie" for a screen reader
        const more = document.createElement('span');
        more.className = 'sr-only';
        more.textContent = t('rusttafel.lockedAria', { name: '' }).replace(/^[\s,]+/, ', ');
        card.querySelector('.option-text').appendChild(more);
      }
      card.dataset.act = id;
      card.addEventListener('click', () => {
        tap();
        if (locked({ activity: id })) shell.offerUnlock(t('rusttafel.lockedLead'));
        else begin(id);
      });
      row.appendChild(card);
    }
    foldLocked(box);
  }

  $('#rusttafel-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- the carer's card: behind the gate, two switches ----------

  $('#rt-carer').insertAdjacentHTML('afterbegin', `<span class="rt-carer-lock" aria-hidden="true">${PADLOCK}</span>`);
  $('#rt-carer').addEventListener('click', () => {
    tap();
    shell.askParent(() => showCarer());
  });

  function showCarer(focus = -1) {
    shell.showOverlay({
      art: `<span class="rt-ov-lock">${PADLOCK}</span>`,
      title: t('rusttafel.carer'),
      text: t('rusttafel.carerText'),
      buttons: [
        [t(soundOn() ? 'rusttafel.sound.on' : 'rusttafel.sound.off'), 'big secondary rt-sw-sound', () => {
          store.saveGameOption(meta.id, 'sound', !soundOn());
          showCarer(0);
        }],
        [t(softOn() ? 'rusttafel.soft.on' : 'rusttafel.soft.off'), 'big secondary rt-sw-soft', () => {
          store.saveGameOption(meta.id, 'soft', !softOn());
          applySoft();
          showCarer(1);
        }],
        [t('rusttafel.done'), 'big primary', () => shell.hideOverlay()],
      ],
    });
    // their words say aan / uit (no aria-pressed besides: "uit, not pressed" would be said twice)
    const bs = [...document.querySelectorAll('#ov-buttons button')];
    if (focus >= 0) bs[focus]?.focus();
  }

  function applySoft() {
    $('#rt-dim').hidden = !softOn();
  }

  // ---------- an activity ----------

  function begin(id) {
    if (!ACTIVITIES.includes(id)) return false;
    if (locked({ activity: id })) {
      shell.offerUnlock(t('rusttafel.lockedLead'));
      return false;
    }
    stopLoop();
    letGo();
    removeFriend();
    clearTimeout(warmTimer);
    if (grain) {
      grain.c.remove();
      grain = null;
    }
    act = id;
    // a fresh scene each time: nothing of a scene is kept
    sand = null;
    tray = null;
    pond = null;
    lights = null;
    wind = null;
    size = { w: 0, h: 0, dpr: 1 };
    tools.tool = 'pour';
    tools.bottle = null;
    if (locked({ colour: tools.colour })) tools.colour = 0;
    $('#screen-rusttafel').dataset.act = id;
    // a fresh canvas: a canvas keeps the kind of its first context (the sand's is opaque, the pond's clear)
    const fresh = fx.cloneNode(false);
    fresh.classList.remove('rt-shaking');
    fx.replaceWith(fresh);
    fx = fresh;
    lastMix = 0;
    clearTimeout(bubbleTimer);
    $('#rt-bubble').hidden = true;
    shell.hideOverlay();
    shell.show('rusttafel');
    renderTexts();
    renderTools();
    applySoft();
    layout();
    say('');
    schedule();
    return true;
  }

  function leave() {
    stopLoop();
    letGo();
    removeFriend();
    clearTimeout(warmTimer);
    shell.hideOverlay();
    shell.show('rusttafel-menu');
  }

  function renderTexts() {
    if (!act) return;
    $('#rt-area').setAttribute('aria-label', t(`rusttafel.area.${act}`));
    $('#rt-title').textContent = t(`rusttafel.act.${act}`);
    $('#rt-calm').setAttribute('aria-label', t('rusttafel.calm'));
    $('#rt-calm .rt-calm-word').textContent = t('rusttafel.calm');
    $('#rt-tools').setAttribute('aria-label', t('rusttafel.tools'));
    renderTools();
  }

  /** The tool buttons of the activity on screen (Strooien: colours, spoon, shake, bottle; Graven: three tools, four shapes). */
  function renderTools() {
    const box = $('#rt-tools');
    box.textContent = '';
    box.hidden = act !== 'strooien' && act !== 'graven' && act !== 'kleurenwind';
    if (box.hidden) return;
    const button = (cls, svg, label, pressed, isLocked, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn icon rt-tool ${cls}${isLocked ? ' rt-locked' : ''}`;
      b.innerHTML = svg + (isLocked ? `<span class="rt-tool-lock" aria-hidden="true">${PADLOCK}</span>` : '');
      b.setAttribute('aria-label', isLocked ? t('rusttafel.lockedAria', { name: label }) : label);
      if (pressed !== undefined) b.setAttribute('aria-pressed', String(!!pressed));
      onPress(b, () => {
        tap();
        if (isLocked) {
          letGo();
          shell.offerUnlock(t('rusttafel.lockedLead'));
        } else onClick();
      });
      box.appendChild(b);
      return b;
    };
    if (act === 'strooien') {
      S.SAND_COLOURS.forEach((pot, k) => {
        const isLocked = locked({ colour: k });
        const b = button('rt-swatch', swatchSvg(pot), t('rusttafel.colourAria', { c: t(`verf.c.${pot}`) }), isLocked ? undefined : tools.tool === 'pour' && tools.colour === k, isLocked, () => {
          tools.colour = k;
          tools.tool = 'pour';
          renderTools();
          refocus(`[data-colour='${k}']`);
        });
        b.dataset.colour = String(k);
        if (k === 3) {
          const half = document.createElement('span');
          half.className = 'rt-break-phone';
          half.setAttribute('aria-hidden', 'true');
          box.appendChild(half);
        }
      });
      // the tools on a row of their own, under the colours (a colour is a disc, a tool a white button)
      const brk = document.createElement('span');
      brk.className = 'rt-break';
      brk.setAttribute('aria-hidden', 'true');
      box.appendChild(brk);
      const lepel = button('rt-lepel', toolSvg('lepel'), t('rusttafel.tool.lepel'), locked({ tool: 'lepel' }) ? undefined : tools.tool === 'lepel', locked({ tool: 'lepel' }), () => {
        tools.tool = tools.tool === 'lepel' ? 'pour' : 'lepel';
        renderTools();
        refocus('.rt-lepel');
      });
      lepel.dataset.tool = 'lepel';
      const shake = button('rt-schud', toolSvg('schud'), t('rusttafel.tool.schud'), undefined, false, () => {
        if (!sand) return;
        S.shake(sand);
        if (!reduced()) {
          const c = $('#rt-fx');
          c.classList.remove('rt-shaking');
          void c.offsetWidth; // the wiggle again on a second press
          c.classList.add('rt-shaking');
        }
        if (soundOn()) sfx.shh(0.9);
        schedule();
      });
      shake.dataset.tool = 'schud';
      // pressed while a bottle stands in the tray (its name says which one)
      const fles = button('rt-fles', bottleSvg(tools.bottle), t(`rusttafel.bottle.${tools.bottle || 'none'}`), locked({ tool: 'fles' }) ? undefined : !!tools.bottle, locked({ tool: 'fles' }), () => {
        const next = BOTTLE_CYCLE[(BOTTLE_CYCLE.indexOf(tools.bottle) + 1) % BOTTLE_CYCLE.length];
        tools.bottle = next;
        if (sand) {
          S.setBottle(sand, next);
          look = smoothLook(sand, ...sandLookArgs); // the glass changed
          drawSandAll();
        }
        renderTools();
        refocus('.rt-fles');
        schedule();
      });
      fles.dataset.tool = 'fles';
    } else if (act === 'kleurenwind') {
      // what rides the wind, then the colours ("alles" first: each swipe the next colour)
      for (const id of SC.WIND_MODES) {
        const b = button(`rt-mode rt-mode-${id}`, modeSvg(id), t(`rusttafel.mode.${id}`), tools.wmode === id, false, () => {
          tools.wmode = id;
          if (wind) wind.mode = id;
          renderTools();
          refocus(`.rt-mode-${id}`);
        });
        b.dataset.mode = id;
      }
      const brk = document.createElement('span');
      brk.className = 'rt-break';
      brk.setAttribute('aria-hidden', 'true');
      box.appendChild(brk);
      for (let k = -1; k < WIND_COLOURS.length; k++) {
        const label = k < 0 ? t('rusttafel.windRainbow') : t('rusttafel.windColourAria', { c: t(`verf.c.${WIND_COLOURS[k].id}`) });
        const b = button('rt-swatch rt-wind-swatch', windSwatchSvg(k), label, tools.wcolour === k, false, () => {
          tools.wcolour = k;
          if (wind) wind.colour = k;
          renderTools();
          refocus(`[data-wcolour='${k}']`);
        });
        b.dataset.wcolour = String(k);
      }
    } else {
      // the spade, the rake and the bucket; under them the sand shapes a tap presses (one row each on a phone)
      T.TOOLS.forEach((id) => digButton(id, t(`rusttafel.tool.${id}`)));
      const brk = document.createElement('span');
      brk.className = 'rt-break';
      brk.setAttribute('aria-hidden', 'true');
      box.appendChild(brk);
      T.SHAPES.forEach((id) => digButton(id, t(`rusttafel.shape.${id}`)).classList.add('rt-shape'));
    }
    function digButton(id, label) {
      const b = button(`rt-dig rt-dig-${id}`, toolSvg(id), label, tools.dig === id, false, () => {
        tools.dig = id;
        renderTools();
        refocus(`.rt-dig-${id}`);
      });
      b.dataset.tool = id;
      return b;
    }
  }

  /**
   * A tool button answers on pointerup of any finger (a second finger while the first is still in the sand: the
   * browser makes no click for it), and on a click without a pointer (the keyboard, a screen reader).
   */
  function onPress(b, fn) {
    const downs = new Map();
    b.addEventListener('pointerdown', (e) => downs.set(e.pointerId, [e.clientX, e.clientY]));
    b.addEventListener('pointerup', (e) => {
      const at = downs.get(e.pointerId);
      downs.delete(e.pointerId);
      if (!at || Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 24) return;
      e.preventDefault();
      byKeys = false;
      fn();
    });
    for (const k of ['pointercancel', 'pointerleave']) b.addEventListener(k, (e) => downs.delete(e.pointerId));
    // a click with no pointer press just before it: the keyboard, a screen reader (whatever its detail says)
    b.addEventListener('click', () => {
      if (performance.now() - lastPress > 1000) {
        byKeys = true;
        fn();
      }
    });
  }
  // the focus follows the button that is drawn again; after a finger's press without its ring (focusVisible: false;
  // an engine without that option may show it)
  let byKeys = false;
  const refocus = (sel) => $('#rt-tools').querySelector(sel)?.focus(byKeys ? undefined : { focusVisible: false });
  // when a pointer last went down anywhere (a click right after it belongs to that press, already handled on its
  // pointerup, even when the button it pressed was drawn again under it)
  let lastPress = -1e9;
  document.addEventListener('pointerdown', () => (lastPress = performance.now()), true);

  // ---------- Weer rustig and the back button ----------

  $('#rt-calm').innerHTML = `${toolSvg('rustig')}<span class="rt-calm-word" aria-hidden="true"></span>`;
  onPress($('#rt-calm'), () => {
    tap();
    calm();
  });

  function calm() {
    if (act === 'strooien' && sand) S.calm(sand);
    else if (act === 'graven' && tray) T.calm(tray);
    else if (act === 'vijver' && pond) {
      for (const r of pond.rings) r.age = Math.max(r.age, SC.RING_LIFE - 1);
      for (const f of pond.fish) f.shy = 0;
    } else if (act === 'lichtjes' && lights) {
      for (const p of lights.lights) p.glow = Math.min(p.glow, 0.5);
    } else if (act === 'kleurenwind' && wind) {
      for (const r of wind.ribbons) {
        r.down = false;
        r.fast = true;
      }
    }
    say(t('rusttafel.calmed'));
    schedule();
  }

  // the back button: one tap leaves, as in every game. A finger's tap leaves on its pointerup (onPress), so the click
  // that follows lands on the menu now under that finger: it is eaten there (it would press the menu's back), unless
  // a new touch comes first
  let backUp = null; // where the finger lifted from the back button
  $('#rt-back').addEventListener('pointerup', (e) => (backUp = [e.clientX, e.clientY]));
  onPress($('#rt-back'), () => {
    tap();
    if (!byKeys && backUp) eatNextClick(backUp[0], backUp[1]);
    leave();
  });
  function eatNextClick(x, y) {
    const block = (e) => {
      if (!e.isTrusted || !e.detail || Math.hypot(e.clientX - x, e.clientY - y) > 30) return;
      e.stopPropagation();
      e.preventDefault();
      stop();
    };
    const stop = () => {
      document.removeEventListener('click', block, true);
      document.removeEventListener('pointerdown', later, true);
      clearTimeout(timer);
    };
    const later = () => setTimeout(stop, 0); // a new touch: its own click is its own
    const timer = setTimeout(stop, 1000);
    document.addEventListener('click', block, true);
    document.addEventListener('pointerdown', later, true);
  }

  // ---------- the size of things ----------

  const area = $('#rt-area');
  let fx = $('#rt-fx');
  const base = $('#rt-base');
  const top = $('#rt-top');

  /** The still picture's canvas, drawn once per size: device pixels (up to TOP_PIXELS), so its ink lines are crisp. */
  function sizeBase(r, dpr, k = 1) {
    const kb = Math.max(k, topScale(r.width, r.height, dpr));
    base.width = Math.round(r.width * kb);
    base.height = Math.round(r.height * kb);
    const bctx = base.getContext('2d');
    bctx.setTransform(kb, 0, 0, kb, 0, 0);
    return bctx;
  }

  function layout() {
    if (!act) return;
    const r = area.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const same = Math.abs(r.width - size.w) < 1 && Math.abs(r.height - size.h) < 1 && dpr === size.dpr;
    size = { w: r.width, h: r.height, dpr };
    areaRect = null;
    if (!same) letGo(); // a new scene for the new size: no finger holds a ribbon or a light of the old one
    for (const c of [fx, base, top]) {
      c.style.width = `${r.width}px`;
      c.style.height = `${r.height}px`;
      c.style.top = '0px';
    }
    base.hidden = !(act === 'vijver' || act === 'lichtjes' || act === 'strooien');
    top.hidden = !(act === 'graven' || act === 'vijver' || act === 'kleurenwind' || act === 'strooien');
    if (!top.hidden) {
      // the sand shapes are drawn only when they change: device pixels; the pond and the leaves move every frame: one canvas
      // pixel per CSS pixel at most, fewer on a big screen (sceneScale), as the scenes were measured
      // the leaves and petals a little sharper than one pixel per CSS px (their ink outlines), within the budget
      topRes = act === 'graven' || act === 'strooien' ? topScale(r.width, r.height, dpr) : act === 'kleurenwind' ? Math.min(Math.min(dpr, 1.5), Math.sqrt((SCENE_PIXELS * 1.3) / Math.max(1, r.width * r.height))) : sceneScale(r.width, r.height);
      const tw = Math.round(r.width * topRes);
      const th = Math.round(r.height * topRes);
      if (top.width !== tw || top.height !== th) {
        top.width = tw;
        top.height = th;
      }
      const tctx = top.getContext('2d');
      tctx.setTransform(topRes, 0, 0, topRes, 0, 0);
      tctx.res = topRes;
      tctx.clearRect(0, 0, r.width, r.height);
    }
    if (act === 'strooien') {
      if (!same || !sand) {
        // the sand stands on the wooden plank along the card's foot (CSS): the grid is the card above it
        const h = Math.max(40, r.height - PLANK);
        const g = S.gridFor(r.width, h);
        // a new size (the screen turned): the same sand pictures, scaled (the tray's and every bottle's), never wiped
        if (sand && same === false) sand = S.resize(sand, g.cols, g.rows, 0x2f6b9e1d);
        else {
          sand = S.createSand(g.cols, g.rows, 0x2f6b9e1d);
          if (tools.bottle) S.setBottle(sand, tools.bottle);
        }
        const cell = r.width / g.cols; // CSS px
        // three pixels per cell (more cost more frames than they show), the patterns' period about 12 CSS px, and
        // the outline's threshold for a line of about 2.5 CSS px (sand-draw.js)
        const sc = 3;
        sandLookArgs = [sc, Math.round((12 / cell) * sc), Math.max(0.5, Math.min(0.95, 1.5 - 2.5 / cell))];
        fx.width = g.cols * sc;
        fx.height = g.rows * sc;
        const ctx = fx.getContext('2d');
        sandImg = ctx.createImageData(fx.width, fx.height);
        sandPix = new Uint32Array(sandImg.data.buffer);
        look = smoothLook(sand, ...sandLookArgs);
        drawSandAll();
        S.takeDirty(sand);
      }
      size.sandH = (sand.rows * r.width) / sand.cols;
      size.sandTop = r.height - PLANK - size.sandH; // its foot on the plank
      fx.style.height = `${size.sandH}px`;
      fx.style.top = `${size.sandTop}px`;
      drawGlass();
      // the back wall of the sand box (a window, Bol looking in) behind the clear air of the sand
      SC.drawSandBackdrop(sizeBase(r, dpr), r.width, r.height);
    } else if (act === 'graven') {
      if (!same || !tray) {
        const g = T.gridFor(r.width, r.height, TRAY_CELLS);
        // a new size (the screen turned): the same holes, heaps, water and shapes, scaled, never wiped
        tray = tray ? T.resizeTray(tray, g.cols, g.rows) : T.createTray(g.cols, g.rows);
        // a few pixels per cell (each about 1.6 device pixels), so the bands' edges and contours are smooth lines (drawTray)
        traySc = Math.max(3, Math.min(4, Math.round(((r.width / g.cols) * dpr) / 1.6)));
        fx.width = g.cols * traySc;
        fx.height = g.rows * traySc;
        const ctx = fx.getContext('2d', { alpha: false });
        trayImg = ctx.createImageData(fx.width, fx.height);
        trayPix = new Uint32Array(trayImg.data.buffer);
        drawTray(tray, trayPix, undefined, traySc, null, trayLine());
        T.takeTiles(tray);
        shownShapes.clear();
        shapeSprites.clear();
        ctx.putImageData(trayImg, 0, 0);
      }
      tray.shapesChanged = true; // layout cleared the top canvas: the shapes are drawn again
      warmShapes();
    } else if (act === 'vijver' || act === 'lichtjes') {
      // at most one canvas pixel per CSS pixel (sceneScale): soft round shapes need no more, and a cheap tablet keeps its
      // frames (measured: device pixels halved the frame rate of the pond and the lights at 4x CPU slowing)
      const k = sceneScale(r.width, r.height);
      size.k = k;
      fx.width = Math.round(r.width * k);
      fx.height = Math.round(r.height * k);
      const bctx = sizeBase(r, dpr, k);
      if (act === 'vijver') {
        fx.width = 1; // everything that moves is on the top canvas
        fx.height = 1;
        if (!same || !pond) pond = SC.createPond(r.width, r.height);
        SC.drawPondBase(bctx, r.width, r.height);
      } else {
        // the lights a little sharper than one pixel per CSS px (their rims read crisp on a phone), within the budget
        size.k = Math.min(k * Math.min(dpr, 1.5), Math.sqrt((SCENE_PIXELS * 1.3) / Math.max(1, r.width * r.height)));
        fx.width = Math.round(r.width * size.k);
        fx.height = Math.round(r.height * size.k);
        if (!same || !lights) lights = SC.createLights(r.width, r.height);
        if (!glow) glow = SC.lightSprites(document);
        SC.drawLightsBase(bctx, r.width, r.height);
      }
    } else if (act === 'kleurenwind') {
      // a soft scene: half the CSS pixels is enough, the GPU smooths it up
      const k = Math.min(0.5 * Math.min(2, dpr), Math.sqrt(WIND_PIXELS / Math.max(1, r.width * r.height)));
      fx.width = Math.round(r.width * k);
      fx.height = Math.round(r.height * k);
      if (!same || !wind) wind = SC.createWind(r.width, r.height);
      wind.mode = tools.wmode;
      wind.colour = tools.wcolour;
      wind.hadRibbons = undefined; // the canvas was just cleared: draw the backdrop once
    }
    placeFriend(r, dpr);
    placeGrain(r);
    draw();
  }

  /**
   * The Zandbak's fine grain: a still layer of sparse darker and lighter specks over the flat tray (drawn once per
   * size, one pixel a CSS px), so the moulded shapes and the spade's holes stand in sand of the same kind, not on a flat
   * colour (the reviews of 26 Dec 2026). Under the shapes and Blokje; none in the other activities.
   */
  let grain = null;
  function placeGrain(r) {
    const want = act === 'graven';
    const key = `${Math.round(r.width)}|${Math.round(r.height)}`;
    if (grain && (!want || grain.key !== key)) {
      grain.c.remove();
      grain = null;
    }
    if (!want || grain) return;
    const c = document.createElement('canvas');
    c.className = 'rt-grain';
    c.setAttribute('aria-hidden', 'true');
    c.width = Math.max(1, Math.round(r.width));
    c.height = Math.max(1, Math.round(r.height));
    Object.assign(c.style, { width: `${r.width}px`, height: `${r.height}px` });
    const g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    const px = new Uint32Array(img.data.buffer);
    let v = 0x5eed1234;
    for (let i = 0; i < px.length; i++) {
      v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
      const n = v >>> 22; // 0-1023
      if (n < 34) px[i] = 0x1f2b5a8a; // a darker speck: #8a5a2b at 12%
      else if (n > 1000) px[i] = 0x38ffffff; // a lighter one: white at 22%
    }
    g.putImageData(img, 0, 0);
    fx.after(c);
    grain = { key, c };
  }

  // ---------- fingers ----------

  function pointOf(e) {
    const r = (areaRect = area.getBoundingClientRect());
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const toCell = (p, cols, rows) => ({ x: (p.x / size.w) * cols, y: (p.y / size.h) * rows });
  // the side view is the card above the plank
  const toSandCell = (p) => ({ x: (p.x / size.w) * sand.cols, y: ((p.y - size.sandTop) / size.sandH) * sand.rows });

  function letGo() {
    for (const id of fingers.keys()) {
      try {
        area.releasePointerCapture(id);
      } catch {
        // already let go
      }
      if (act === 'kleurenwind' && wind) SC.windEnd(wind, id);
    }
    fingers.clear();
    spadeOff();
  }

  area.addEventListener('pointerdown', (e) => {
    if (!act || !onScreen('rusttafel') || overlayUp()) return;
    e.preventDefault();
    sfx.unlock();
    try {
      area.setPointerCapture(e.pointerId);
    } catch {
      // not every engine captures a touch
    }
    const p = pointOf(e);
    const f = { x: p.x, y: p.y, px: p.x, py: p.y, shh: 0, note: 0, moved: 0, id: e.pointerId, ts: e.timeStamp || performance.now(), speed: 0 };
    fingers.set(e.pointerId, f);
    touchDown(f);
    hover(f.x, f.y);
    schedule();
  });
  area.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f && e.pointerType === 'mouse' && act && !overlayUp()) {
      // a mouse passing over the scene, no button down: the friend and the shapes answer it too
      const p = pointOf(e);
      hover(p.x, p.y);
      return;
    }
    if (!f || overlayUp()) return;
    const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    const r = areaRect || area.getBoundingClientRect();
    for (const ev of list.length ? list : [e]) {
      const p = { x: ev.clientX - r.left, y: ev.clientY - r.top };
      f.px = f.x;
      f.py = f.y;
      f.x = p.x;
      f.y = p.y;
      const step = Math.hypot(f.x - f.px, f.y - f.py);
      f.moved += step;
      // the finger's speed (px a second), smoothed, by the events' own times
      const gap = Math.max(4, (ev.timeStamp || performance.now()) - (f.ts || 0));
      f.ts = ev.timeStamp || performance.now();
      f.speed = f.speed * 0.6 + Math.min(4000, (step / gap) * 1000) * 0.4;
      touchMove(f);
    }
    hover(f.x, f.y);
  });
  const up = (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (e.type === 'pointercancel') f.pend = null; // the system took the touch (a gesture, a palm): no scoop
    touchUp(f);
  };
  area.addEventListener('pointerup', up);
  area.addEventListener('pointercancel', up);
  area.addEventListener('lostpointercapture', up);
  area.addEventListener('contextmenu', (e) => e.preventDefault());

  // a card closed over the play screen (an offer, the gate): the scene goes on
  new MutationObserver(() => {
    if (!overlayUp() && act && onScreen('rusttafel')) schedule();
  }).observe($('#overlay'), { attributes: true, attributeFilter: ['hidden'] });

  const SHAPE_NOTE = { toren: 2, taart: 0, schelp: 4, zeester: 5 }; // each shape its own soft note
  const play = (fn) => {
    if (soundOn()) fn();
  };

  function touchDown(f) {
    const now = performance.now();
    if (act === 'strooien') {
      f.shh = now;
      if (!onFriend(f)) play(() => sfx.shh(0.6));
    } else if (act === 'graven' && tray) {
      const c = toCell(f, tray.cols, tray.rows);
      f.greet = onFriend(f); // a finger on Blokje greets it: no tool until it leaves Blokje
      if (f.greet) return;
      if (T.SHAPES.includes(tools.dig)) {
        T.shape(tray, c.x, c.y, tools.dig, Math.max(4, Math.max(SHAPE_CSS, Math.min(size.w, size.h) * 0.055) / (size.w / tray.cols)));
        play(() => sfx.calmNote(SHAPE_NOTE[tools.dig], 0.8));
      } else if (tools.dig === 'water') {
        T.pourWater(tray, c.x, c.y);
        play(() => sfx.calmNote(7, 0.5));
      } else if (tools.dig === 'graven') {
        // the first scoop waits for the way the finger goes (its heap then never lands in its own trench): on the first
        // move, on a short hold, or when the finger lifts (a tap)
        f.pend = { c, t: now };
        spadeFollow(f);
      }
      f.shh = now;
      if (tools.dig === 'harken') play(() => sfx.shh(0.5));
    } else if (act === 'vijver' && pond) {
      // a second tap right after the first, close by, is a splash: the fish scatter; one tap calls them
      const fast = now - lastPondTap.t < 450 && Math.hypot(f.x - lastPondTap.x, f.y - lastPondTap.y) < 140;
      lastPondTap = { t: now, x: f.x, y: f.y };
      const n = SC.pondTouch(pond, f.x, f.y, fast);
      f.note = now;
      play(() => sfx.calmNote(n, 0.9));
    } else if (act === 'lichtjes') {
      f.note = now;
      play(() => sfx.calmNote(5 + Math.round((1 - f.y / Math.max(1, size.h)) * 3), 0.6, 1.2));
    } else if (act === 'kleurenwind' && wind) {
      const r = SC.windStart(wind, f.id, f.x, f.y);
      f.note = now;
      play(() => sfx.calmNote([0, 2, 4, 5, 7, 9][r.c], 0.8));
    }
  }

  function touchMove(f) {
    const now = performance.now();
    if (act === 'graven' && tray) {
      if (!f.greet && onFriend(f)) {
        f.greet = true; // slid onto Blokje: it greets, the tool rests there
        return;
      }
      if (f.greet) {
        if (onFriend(f)) return;
        // off Blokje: the tool starts here
        f.greet = false;
        f.dir = null;
        f.rx = undefined;
        f.ry = undefined;
        f.sd = 0;
        if (tools.dig === 'graven') spadeScoop(f, toCell(f, tray.cols, tray.rows), f.x - f.px, f.y - f.py);
        return;
      }
      const a = toCell({ x: f.px, y: f.py }, tray.cols, tray.rows);
      const b = toCell(f, tray.cols, tray.rows);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist < 1e-3) return;
      if (tools.dig === 'harken') rakeTo(f, a, b);
      else if (tools.dig === 'graven') {
        if (f.pend) {
          const p = f.pend;
          // a tap's small wobble is no way yet: the way counts once the finger is half a blade from where it went down
          if (Math.hypot(b.x - p.c.x, b.y - p.c.y) < scoopR() * 0.5) return;
          f.pend = null;
          f.sd = 0;
          f.sdx = b.x - p.c.x;
          f.sdy = b.y - p.c.y;
          spadeScoop(f, p.c, f.sdx, f.sdy);
          return;
        }
        // the spade: a new scoop each blade's width the finger goes (they run into a trench), the blade along the way
        spadeFollow(f);
        f.sd = (f.sd || 0) + dist;
        f.sdx = (f.sdx || 0) * 0.5 + (b.x - a.x);
        f.sdy = (f.sdy || 0) * 0.5 + (b.y - a.y);
        // a fast finger: every blade's width along the way, so the trench has no gaps
        // a blade's width, give or take a quarter (by the count of scoops), so a trench is no row of stamps
        const stepC = scoopR() * (0.9 + (((tray.scoops || 0) * 5) % 4) * 0.12);
        let left = f.sd - stepC;
        while (left >= 0) {
          const u = Math.max(0, Math.min(1, 1 - left / dist));
          spadeScoop(f, { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, f.sdx, f.sdy);
          left -= stepC;
        }
        if (f.sd >= stepC) f.sd = left + stepC;
      } else {
        const n = Math.max(1, Math.ceil(dist / 0.9));
        for (let k = 1; k <= n; k++) T.pourWater(tray, a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, 0.04);
      }
      if (tools.dig === 'harken' && now - f.shh > SHH_GAP) {
        f.shh = now;
        play(() => sfx.shh(0.45));
      }
    } else if (act === 'vijver' && pond) {
      // a quick swipe scatters the fish; a slow finger only makes rings (and the fish follow it, pondStep)
      if (f.moved > 90 && now - f.note > SC.NOTE_GAP * 1000) {
        f.moved = 0;
        f.note = now;
        const n = SC.pondTouch(pond, f.x, f.y, f.speed > 700);
        play(() => sfx.calmNote(n, 0.6));
      }
    } else if (act === 'kleurenwind' && wind) {
      const r = SC.windMove(wind, f.id, f.x, f.y);
      if (r && r.walked > 160 && now - f.note > SC.NOTE_GAP * 1000) {
        r.walked = 0;
        f.note = now;
        play(() => sfx.calmNote([0, 2, 4, 5, 7, 9][r.c] + 5, 0.4, 1.2));
      }
    }
  }

  /**
   * The rake along a finger's move from a to b (cells). Its tines lie across the finger's direction, smoothed over the
   * last moves (a finger's small wobble does not turn the rake), and the direction turns gradually inside a move, so a
   * curve leaves curved grooves without gaps on its outside. The first moves wait until the direction is known (about
   * one cell), then rake from where the finger went down. The tines are about 18 CSS px apart (more on a big screen),
   * never closer than 4.6 cells, so the grooves never run into each other (tray.js rake).
   */
  function rakeTo(f, a, b) {
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    if (!f.dir) {
      f.rx = f.rx ?? a.x;
      f.ry = f.ry ?? a.y;
      const ox = b.x - f.rx;
      const oy = b.y - f.ry;
      if (Math.hypot(ox, oy) < 1) return;
      f.dir = [ox, oy];
      a = { x: f.rx, y: f.ry };
    }
    const cell = size.w / tray.cols;
    const gap = Math.max(4.6, Math.min(30, Math.max(18, Math.min(size.w, size.h) * 0.036)) / cell);
    const [px, py] = f.dir;
    const pl = Math.hypot(px, py) || 1;
    // the new direction: the old one, with this move added by its length (a long move turns it more)
    const nx = (px / pl) * 1.6 + sx;
    const ny = (py / pl) * 1.6 + sy;
    f.dir = [nx, ny];
    const nl = Math.hypot(nx, ny) || 1;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(dist / 0.5));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      // turn the rake gradually from the old direction to the new one inside this move
      const dx = (px / pl) * (1 - u) + (nx / nl) * u;
      const dy = (py / pl) * (1 - u) + (ny / nl) * u;
      T.rake(tray, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, dx, dy, gap);
    }
  }

  // ---------- the spade (Mark, 25 Dec 2026: "Zandkasteel een schepje moet echt een schepje zijn. Nu is het meer een
  // vinger.") ----------
  // A tap is one scoop: a hole the blade's shape and its sand thrown beside it (tray.js scoop); a finger that goes on
  // scoops again every blade's width (a trench). Over the finger a toy spade (a picture, no button) goes in, levers and throws
  // the sand to its side, each scoop; it fades when the finger lifts. With reduced motion it only stands there.

  const SPADE_CSS = 20; // half the blade's hole, CSS px (a little more on a big screen)
  const scoopR = () => Math.max(2.5, Math.max(SPADE_CSS, Math.min(size.w, size.h) * 0.038) / (size.w / tray.cols));
  const spades = new Map(); // pointerId -> the spade over that finger

  function spadeScoop(f, c, dx, dy) {
    const res = T.scoop(tray, c.x, c.y, dx, dy, scoopR(), f.side || 1);
    f.side = res.side;
    const el = spadeFollow(f);
    // which way the sand flies on the screen: towards the heap
    const way = res.hx - c.x < -0.5 ? -1 : 1;
    // a new swing only once the last one is done (a fast drag scoops more often than the spade swings)
    if (!reduced() && el.firstChild.animate && !(el.swing && el.swing.playState === 'running')) {
      el.swing = el.firstChild.animate(
        [
          { transform: `translateY(-14px) rotate(${-8 * way}deg)` },
          { transform: 'translateY(3px) rotate(0deg) scale(0.96)', offset: 0.3 },
          { transform: `translateY(-2px) rotate(${-20 * way}deg)`, offset: 0.55 },
          { transform: `translate(${8 * way}px, -16px) rotate(${14 * way}deg)`, offset: 0.8 },
          { transform: `translateY(-8px) rotate(${-6 * way}deg)` },
        ],
        { duration: 460, easing: 'ease-out', fill: 'forwards' },
      );
    }
    const now = performance.now();
    if (res.taken > 0 && now - f.shh > SHH_GAP * 0.6) {
      f.shh = now;
      play(() => sfx.shh(0.55));
    }
  }

  /** The spade over finger `f` (made when it is first needed), moved to where the finger is. */
  function spadeFollow(f) {
    let el = spades.get(f.id);
    if (!el) {
      el = document.createElement('span');
      el.className = 'rt-spade';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<span class="rt-spade-in">${toolSvg('graven')}</span>`;
      area.appendChild(el);
      spades.set(f.id, el);
    }
    el.style.transform = `translate(${Math.round(f.x)}px, ${Math.round(f.y)}px)`;
    return el;
  }

  /** The finger lifted: its spade fades (all of them with no id). */
  function spadeOff(id) {
    for (const [k, el] of spades) {
      if (id !== undefined && k !== id) continue;
      spades.delete(k);
      el.classList.add('rt-spade-off');
      setTimeout(() => el.remove(), 720);
    }
  }

  // ---------- a friend answers a finger (Mark, 25 Dec 2026: "Sterren tof als Bol lacht of zo als je over haar heen
  // beweegt. In elk geval iets van visuele feedback.") ----------
  // Each scene's friend (Bol at Strooien's window, Blokje in the Zandbak, Punt on the pond's bank, Bol asleep under the
  // stars) is a picture of its own over the scene (scenes.js friendPlace). A finger (or a mouse) passing over it: it
  // laughs for a moment (Blokje waves, Bol asleep wakes and giggles), bobs gently and three little stars twinkle up
  // round it, with one soft note. Then it rests, and laughs again only after a pause. With reduced motion only its face
  // changes and the stars fade where they are. The sand shapes wiggle a little when a finger passes over them.

  const LAUGH_MS = 1500;
  const LAUGH_REST = 600; // ms before it laughs again
  let pal = null; // { key, place, box, cv, still, blij, hit, until, timer }

  function placeFriend(r, dpr) {
    const key = `${act}|${Math.round(r.width)}|${Math.round(r.height)}|${dpr}`;
    if (pal && pal.key === key) return;
    removeFriend();
    const place = SC.friendPlace(act, r.width, r.height);
    if (!place) return;
    const res = Math.min(2, Math.max(1, dpr));
    const box = document.createElement('div');
    box.className = 'rt-pal';
    box.setAttribute('aria-hidden', 'true');
    const clip = place.clip || { x: 0, y: 0, w: r.width, h: r.height, r: 0 };
    Object.assign(box.style, { left: `${clip.x}px`, top: `${clip.y}px`, width: `${clip.w}px`, height: `${clip.h}px`, borderRadius: `${clip.r}px` });
    const cv = document.createElement('canvas');
    cv.className = 'rt-pal-c';
    cv.width = Math.max(1, Math.round(place.w * res));
    cv.height = Math.max(1, Math.round(place.h * res));
    Object.assign(cv.style, { left: `${place.x - clip.x}px`, top: `${place.y - clip.y}px`, width: `${place.w}px`, height: `${place.h}px` });
    box.appendChild(cv);
    base.after(box);
    const still = SC.friendSprite(document, place.kind, cv.width);
    const blij = SC.friendSprite(document, place.kind, cv.width, 'blij');
    // where a finger makes it laugh: its picture, inside the glass at the window, a little inset
    const x0 = Math.max(place.x, clip.x);
    const y0 = Math.max(place.y, clip.y);
    const x1 = Math.min(place.x + place.w, clip.x + clip.w);
    const y1 = Math.min(place.y + place.h, clip.y + clip.h);
    const ix = (x1 - x0) * 0.08;
    const iy = (y1 - y0) * 0.06;
    pal = { key, place, box, cv, still, blij, hit: [x0 + ix, y0 + iy, x1 - ix, y1 - iy], until: -1e9, timer: 0 };
    paintFriend(still);
  }

  function paintFriend(sprite) {
    if (!pal) return;
    const ctx = pal.cv.getContext('2d');
    ctx.clearRect(0, 0, pal.cv.width, pal.cv.height);
    ctx.drawImage(sprite, 0, 0, pal.cv.width, pal.cv.height);
  }

  function removeFriend() {
    if (!pal) return;
    clearTimeout(pal.timer);
    pal.box.remove();
    pal = null;
    for (const el of area.querySelectorAll('.rt-twinkle')) el.remove();
  }

  function laugh(now) {
    if (!pal || now < pal.until + LAUGH_REST) return;
    pal.until = now + LAUGH_MS;
    pal.laughs = (pal.laughs || 0) + 1;
    paintFriend(pal.blij);
    const still = reduced();
    if (!still && pal.cv.animate) {
      pal.cv.animate(
        [
          // two slow bobs (three changes a second at most), round its foot
          { transform: 'none' },
          { transform: 'translateY(-5%) rotate(-3deg)', offset: 0.25 },
          { transform: 'translateY(0) rotate(1.5deg)', offset: 0.5 },
          { transform: 'translateY(-3.5%) rotate(-2deg)', offset: 0.75 },
          { transform: 'none' },
        ],
        { duration: LAUGH_MS, easing: 'ease-in-out' },
      );
    }
    twinkle(still);
    play(() => sfx.calmNote(9, 0.45, 1));
    clearTimeout(pal.timer);
    const me = pal;
    pal.timer = setTimeout(() => {
      if (pal === me) paintFriend(me.still);
    }, LAUGH_MS);
  }

  /** Three little stars twinkle up round the friend's head and fade. */
  function twinkle(still) {
    const { place } = pal;
    const top = Math.max(pal.hit[1], place.y) + 4;
    [[0.1, 0.18, 24], [0.5, -0.08, 30], [0.9, 0.18, 22]].forEach(([fx, fy, px], k) => {
      const el = document.createElement('span');
      el.className = 'rt-twinkle';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = STAR;
      Object.assign(el.style, { left: `${place.x + place.w * fx - px / 2}px`, top: `${top + place.h * fy - px}px`, width: `${px}px`, height: `${px}px` });
      area.appendChild(el);
      const frames = still
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }]
        : [
            { opacity: 0, transform: 'translateY(4px) scale(0.5) rotate(0deg)' },
            { opacity: 1, transform: 'translateY(-6px) scale(1) rotate(20deg)', offset: 0.35 },
            { opacity: 0, transform: 'translateY(-18px) scale(0.8) rotate(40deg)' },
          ];
      if (el.animate) el.animate(frames, { duration: 1300, delay: k * 140, easing: 'ease-out', fill: 'both' });
      setTimeout(() => el.remove(), 1300 + k * 140 + 50);
    });
  }

  /** Whether a finger is on the scene's friend. */
  const onFriend = (f) => !!pal && f.x >= pal.hit[0] && f.x <= pal.hit[2] && f.y >= pal.hit[1] && f.y <= pal.hit[3];

  /** A finger (or a mouse) at (x, y) CSS px: the friend laughs, a sand shape under it wiggles. */
  function hover(x, y) {
    const now = performance.now();
    if (pal && x >= pal.hit[0] && x <= pal.hit[2] && y >= pal.hit[1] && y <= pal.hit[3]) laugh(now);
    if (act === 'graven' && tray && !reduced()) {
      for (const sh of shownShapes.values()) {
        const b = sh.box;
        if (sh.gone || !b || x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        if (sh.wig && now - sh.wig < WIG_MS + 200) continue;
        sh.wig = now;
        tray.shapesChanged = true;
        schedule();
      }
    }
  }

  function touchUp(f) {
    if (f.pend && act === 'graven' && tray && tools.dig === 'graven') {
      spadeScoop(f, f.pend.c, 0, -1); // a tap: one scoop, the blade straight up
      f.pend = null;
    }
    spadeOff(f.id);
    if (act === 'lichtjes') play(() => sfx.calmChord(Math.round((f.x / Math.max(1, size.w)) * 4), 0.8));
    else if (act === 'kleurenwind' && wind) SC.windEnd(wind, f.id);
  }

  // ---------- the loop ----------

  const running = () => !!act && onScreen('rusttafel') && !overlayUp() && !hiddenPage();

  function stopLoop() {
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    raf = 0;
  }

  function schedule() {
    if (raf || !running()) return;
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    if (!running()) return;
    const t0 = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    const more = tick(dt, now);
    draw();
    costs.push([now, performance.now() - t0]);
    while (costs.length && now - costs[0][0] > 2000) costs.shift();
    frames.push(now);
    while (frames.length && now - frames[0] > 2000) frames.shift();
    // the side view draws a few frames more after the last move, so the loose grains settle into the heap (LOOSE)
    const settling = act === 'strooien' && look && look.ranges.length > 0;
    if (more || settling || fingers.size) raf = requestAnimationFrame(frame);
  }

  /** One step of the scene on screen. Returns whether it still moves (else the loop sleeps until a touch). */
  function tick(dt, now) {
    const list = [...fingers.values()];
    if (act === 'strooien' && sand) {
      for (const f of list) {
        if (onFriend(f)) continue; // a finger on Bol at the window greets it: no sand over its face
        const c = toSandCell(f);
        if (tools.tool === 'lepel') {
          if (sand.frame % 2 === 0) {
            const res = S.stir(sand, c.x, c.y);
            if (res.entry && res.entry !== lastMix && res.entry > S.SAND_COLOURS.length) {
              lastMix = res.entry;
              mixed(res.entry, f);
            }
          }
        } else if (S.pour(sand, c.x, c.y, tools.colour + 1) && now - f.shh > SHH_GAP) {
          f.shh = now;
          play(() => sfx.shh(0.5));
        }
      }
      if (sand.moving || sand.shake || sand.drain || list.length) S.step(sand);
      if (sand.shake === 0) fx.classList.remove('rt-shaking');
      return sand.moving > 0 || sand.shake > 0 || sand.drain;
    }
    if (act === 'graven' && tray) {
      for (const f of list) {
        if (f.pend && tools.dig !== 'graven') f.pend = null; // the spade put down before it dug
        if (f.pend && now - f.pend.t > 250) {
          spadeScoop(f, f.pend.c, 0, -1); // held still: one scoop, the blade straight up
          f.pend = null;
        }
        if (tools.dig === 'water' && !f.greet) {
          const c = toCell(f, tray.cols, tray.rows);
          T.pourWater(tray, c.x, c.y, 0.05);
        }
      }
      if (tray.active || list.length) T.step(tray);
      return tray.active > 0 || shapesMoving(now);
    }
    if (act === 'vijver' && pond) {
      SC.pondStep(pond, dt, list, reduced());
      return !reduced() || pond.rings.length > 0;
    }
    if (act === 'lichtjes' && lights) {
      // a finger on Bol: the lights gather round Bol's head as a halo, its laughing face kept clear
      const head = pal && pal.place.kind === 'bol-slaap' ? pal.place : null;
      const at = head ? list.map((f) => (onFriend(f) ? { id: f.id, x: head.x + head.w * 0.5, y: head.y + head.h * 0.39, hole: head.w * 0.4 } : f)) : list;
      SC.lightsStep(lights, dt, at, reduced());
      return !reduced() || lights.lights.some((p) => p.glow > 0);
    }
    if (act === 'kleurenwind' && wind) {
      SC.windStep(wind, dt, reduced());
      return wind.ribbons.length > 0 || wind.bits.length > 0;
    }
    return false;
  }

  /** The whole side view at once (a new tray or bottle). */
  function drawSandAll() {
    if (!sand || !sandImg) return;
    drawSand(sand, look, sandPix, null, true);
    fx.getContext('2d').putImageData(sandImg, 0, 0);
    drawGlass();
  }

  /** A bottle's glass: one smooth ink line round its inside, on the top canvas over the sand (none without a bottle). */
  function drawGlass() {
    const ctx = top.getContext('2d');
    ctx.setTransform(topRes, 0, 0, topRes, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    top.hidden = !sand?.bottle; // an empty layer still costs every frame
    if (!sand?.bottle) return;
    const { cols, rows } = sand;
    const cell = size.w / cols;
    const cx = ((cols - 1) / 2 + 0.5) * cell;
    const y0 = size.sandTop;
    const left = [];
    const right = [];
    for (let y = sand.bottle.top; y < rows; y++) {
      const half = S.bottleHalf(sand.bottle.id, cols, rows, y);
      if (half < 0) break;
      const w = (half + 0.5) * cell;
      left.push([cx - w, y0 + y * cell]);
      right.push([cx + w, y0 + y * cell]);
    }
    if (!left.length) return;
    const yEnd = y0 + (sand.bottle.top + left.length) * cell;
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (const [x, y] of left) ctx.lineTo(x, y);
    ctx.lineTo(left[left.length - 1][0], yEnd);
    ctx.lineTo(right[right.length - 1][0], yEnd);
    for (let k = right.length - 1; k >= 0; k--) ctx.lineTo(right[k][0], right[k][1]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#28245c';
    ctx.lineWidth = 3;
    ctx.stroke();
    // the mouth: a rounded glass collar a little wider than the neck
    const lip = Math.max(5, cell * 2);
    const cw = right[0][0] - left[0][0] + lip * 2;
    const chh = Math.max(7, cell * 2.6);
    ctx.beginPath();
    ctx.roundRect(left[0][0] - lip, left[0][1] - chh, cw, chh, chh / 2);
    ctx.fillStyle = '#e4f3f8';
    ctx.fill();
    ctx.stroke();
    // one shine down the upper left of the inside
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    const k0 = Math.floor(left.length * 0.35);
    const k1 = Math.floor(left.length * 0.8);
    ctx.beginPath();
    for (let k = k0; k <= k1; k++) ctx[k === k0 ? 'moveTo' : 'lineTo'](left[k][0] + 7, left[k][1]);
    ctx.stroke();
  }

  function draw() {
    if (!act) return;
    if (act === 'strooien' && sand && sandImg) {
      const box = drawSand(sand, look, sandPix, S.takeDirty(sand));
      if (box) fx.getContext('2d').putImageData(sandImg, 0, 0, box[0], box[1], box[2] - box[0] + 1, box[3] - box[1] + 1);
    } else if (act === 'graven' && tray && trayImg) {
      if (tray.dirty) {
        const k = traySc;
        const ctx = fx.getContext('2d', { alpha: false });
        // the changed tiles column by column, each column through one image of its own (one putImageData a column of
        // tiles, not one a tile: Weer rustig's wave changes a whole column at once); putImageData of the whole tray's
        // image with a dirty rectangle still converts the whole image in some engines, once per call
        const side = T.TILE * k;
        const tall = tray.rows * k;
        if (!tileImg || tileImg.width !== side || tileImg.height !== tall) {
          tileImg = ctx.createImageData(side, tall);
          tilePix = new Uint32Array(tileImg.data.buffer);
        }
        // the changed tiles of a column, joined into runs (a gap of one tile is drawn along; a bigger gap starts a new run:
        // two fingers far apart in one column must not redraw all the sand between them)
        const columns = new Map();
        for (const b of T.takeTiles(tray)) {
          const c = columns.get(b[0]);
          if (c) c.push(b);
          else columns.set(b[0], [b]);
        }
        const runs = [];
        for (const list of columns.values()) {
          list.sort((p, q) => p[1] - q[1]);
          let run = null;
          for (const b of list) {
            if (run && b[1] <= run[3] + 1 + T.TILE) run[3] = Math.max(run[3], b[3]);
            else runs.push((run = b.slice()));
          }
        }
        const out = { x: 0, y: 0, stride: side };
        for (const b of runs) {
          out.x = b[0] * k;
          out.y = b[1] * k;
          drawTray(tray, tilePix, b, k, out, trayLine());
          ctx.putImageData(tileImg, out.x, out.y, 0, 0, (b[2] - b[0] + 1) * k, (b[3] - b[1] + 1) * k);
        }
      }
      drawShapes(performance.now());
    } else if (act === 'vijver' && pond) {
      // the rings, the pads and the fish on the one top canvas (the water is the still canvas under it)
      const tctx = top.getContext('2d');
      SC.drawRings(tctx, pond, reduced());
      SC.drawPondTop(tctx, pond, topRes, false);
    } else if (act === 'lichtjes' && lights && glow) {
      const ctx = fx.getContext('2d');
      ctx.setTransform(size.k, 0, 0, size.k, 0, 0);
      // no finger ring over Bol's laughing face
      SC.drawLights(ctx, lights, glow, [...fingers.values()].filter((f) => !onFriend(f)));
    } else if (act === 'kleurenwind' && wind) {
      const ctx = fx.getContext('2d');
      // the ribbons' paper only while there are ribbons, and once more after the last one went
      const ribbons = wind.ribbons.some((r) => !r.bits);
      if (ribbons || wind.hadRibbons !== false) SC.drawWind(ctx, wind, Math.max(48, Math.min(size.w, size.h) * 0.16), fx.width / Math.max(1, size.w));
      wind.hadRibbons = ribbons;
      if (wind.bits.length || wind.hadBits) {
        SC.drawBits(top.getContext('2d'), wind, bitLook);
        wind.hadBits = wind.bits.length > 0;
      }
    }
  }

  /** A leaf's or a petal's sprite: its chosen colour, or with "alles" autumn's or blossom's colours. */
  function bitLook(b) {
    const set = b.shape === 'blad' ? AUTUMN : BLOSSOM;
    const colour = wind.colour >= 0 ? WIND_COLOURS[b.c].solid : set[(b.c + b.kind * 2) % set.length];
    return SC.bitSprite(bitCache, document, b.shape, b.kind, colour, topRes * 1.3);
  }

  // ---------- the sand shapes: moulded sand over the tray ----------

  const SHAPE_IN = 400; // ms: it grows in
  const SHAPE_OUT = 800; // ms: knocked down, it fades

  /** Whether a shape is still growing in or fading out (the loop keeps going). */
  function shapesMoving(now) {
    if (!tray) return false;
    if (tray.shapes.some((c) => !shownShapes.has(c.id) || now - shownShapes.get(c.id).born < SHAPE_IN)) return true;
    for (const s of shownShapes.values()) if ((s.gone && now - s.gone < SHAPE_OUT) || (s.wig && now - s.wig < WIG_MS)) return true;
    return false;
  }

  /** A shape's size on the sand (CSS px): larger on a tablet. */
  const shapeD = (kind) => Math.round(Math.max(90, Math.min(160, Math.min(size.w, size.h) * 0.28)) * scaleOf(kind));
  const shapeKey = (kind, flag, d) => `${kind}|${kind === 'toren' ? flag : ''}|${d}|${topRes}`;
  /** A shape's moulded sand, made once per kind, pennant colour and size. */
  function shapeSprite(kind, flag) {
    const d = shapeD(kind);
    const key = shapeKey(kind, flag, d);
    // the pennant's ink line about 2.4 CSS px, as the things in Speelplek and Mijn tuintje
    if (!shapeSprites.has(key)) shapeSprites.set(key, sandSprite(document, kind, flag, d * topRes, (2.4 * BOX) / d));
    return shapeSprites.get(key);
  }
  /**
   * Make the four shapes' sand ahead, one at a time while nothing else happens (a first tap then shows it at once, not
   * after the moment its sand takes to make).
   */
  let warmTimer = 0;
  function warmShapes() {
    clearTimeout(warmTimer);
    const todo = KINDS.map((k) => [k, FLAGS[0]]);
    const next = () => {
      if (act !== 'graven' || !onScreen('rusttafel') || !todo.length) return;
      if (fingers.size) {
        warmTimer = setTimeout(next, 300);
        return;
      }
      const [k, flag] = todo.shift();
      shapeSprite(k, flag);
      warmTimer = setTimeout(next, 60);
    };
    warmTimer = setTimeout(next, 120);
  }

  function drawShapes(now) {
    if (!tray) return;
    const ids = new Set(tray.shapes.map((c) => c.id));
    for (const c of tray.shapes) if (!shownShapes.has(c.id)) shownShapes.set(c.id, { c, born: now, gone: 0 });
    for (const [id, s] of shownShapes) {
      if (!ids.has(id) && !s.gone) s.gone = now;
      if (s.gone && now - s.gone >= SHAPE_OUT) shownShapes.delete(id);
    }
    const moving = shapesMoving(now);
    if (!tray.shapesChanged && !moving && !tray.shapesDrawn) return;
    tray.shapesDrawn = moving; // one more drawing after the last move
    tray.shapesChanged = false;
    const ctx = top.getContext('2d');
    ctx.setTransform(topRes, 0, 0, topRes, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const cw = size.w / tray.cols;
    const ch = size.h / tray.rows;
    const still = reduced();
    // upright shapes of moulded sand standing on their heaps, the lower one in front (Fable's direction v3: never turned,
    // apart from a little wiggle when a finger passes over one)
    const list = [...shownShapes.values()].sort((p, q) => p.c.y - q.c.y);
    for (const s of list) {
      const { c } = s;
      const d = shapeD(c.kind);
      const flag = FLAGS[(c.id - 1) % FLAGS.length]; // only the tower has a pennant
      const sprite = shapeSprite(c.kind, flag);
      const inT = Math.min(1, (now - s.born) / SHAPE_IN);
      const ease = 1 - (1 - inT) ** 3;
      const out = s.gone ? Math.max(0, 1 - (now - s.gone) / SHAPE_OUT) : 1;
      // its foot at the heap's front edge (tray.js: a heap at most 0.5 r round), so the shape stands on it and covers it
      // never cut off at the card's top edge (a tower's pennant near the top): its picture stays 6 px inside
      const tall = (d * footOf(c.kind)) / BOX;
      const footY = Math.max((c.y + 0.5 + c.r * 0.6) * ch, 6 + tall);
      const x = (c.x + 0.5) * cw;
      // a finger over it: a little wiggle round its foot, three swings that die away
      const wt = s.wig ? (now - s.wig) / WIG_MS : 1;
      const turn = wt < 1 && !still ? Math.sin(wt * Math.PI * 3) * 0.08 * (1 - wt) : 0;
      const bx = s.box || (s.box = [0, 0, 0, 0]);
      bx[0] = x - d * 0.32;
      bx[1] = footY - tall * 0.9;
      bx[2] = x + d * 0.32;
      bx[3] = footY;
      drawShape(ctx, sprite, c.kind, x, footY, d, Math.min(ease, out), still ? 1 : 0.85 + 0.15 * ease, turn);
    }
  }

  // ---------- what a mix is called (Verf mengen's names) ----------

  function colourName(drops) {
    const n = nameOf(drops);
    if (!n.id) return '';
    if (n.id === 'roze') return t('verf.c.roze');
    if (!n.tone) return t(`verf.c.${n.hue}`);
    return t(`verf.tone.${n.tone}`, { c: t(`verf.c.${n.hue}`) });
  }

  function mixed(entry, f) {
    const name = colourName(sand.palette[entry].drops);
    if (!name) return;
    const text = t('rusttafel.mixed', { c: name });
    say(text);
    const b = $('#rt-bubble');
    b.textContent = name;
    b.hidden = false;
    b.style.left = `${Math.round(Math.max(40, Math.min(size.w - 40, f.x)))}px`;
    b.style.top = `${Math.round(Math.max(30, f.y - 60))}px`;
    b.classList.remove('rt-fade');
    void b.offsetWidth;
    b.classList.add('rt-fade');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => (b.hidden = true), 2200);
  }

  function say(text) {
    $('#rt-say').textContent = text;
  }

  function stats() {
    const span = frames.length > 1 ? frames[frames.length - 1] - frames[0] : 0;
    const gaps = frames.slice(1).map((x, k) => x - frames[k]).sort((a, b) => a - b);
    const sorted = costs.map((c) => c[1]).sort((a, b) => a - b);
    const q = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0);
    return {
      fps: span ? ((frames.length - 1) * 1000) / span : 0,
      frames: frames.length,
      gapP95: q(gaps, 0.95),
      gapMax: gaps.length ? gaps[gaps.length - 1] : 0,
      costAvg: sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0,
      costP95: q(sorted, 0.95),
      costMax: sorted.length ? sorted[sorted.length - 1] : 0,
    };
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('rusttafel-menu');
    },
    leave,
    testHook() {
      return {
        state: () => ({
          act,
          tool: tools.tool,
          colour: tools.colour,
          bottle: tools.bottle,
          dig: tools.dig,
          fingers: fingers.size,
          running: !!raf,
          sound: soundOn(),
          soft: softOn(),
          dim: !$('#rt-dim').hidden,
          grains: sand ? sand.grains : 0,
          moving: sand ? sand.moving : 0,
          drain: sand ? sand.drain : false,
          palette: sand ? sand.palette.length : 0,
          lastMix,
          cols: sand ? sand.cols : tray ? tray.cols : 0,
          rows: sand ? sand.rows : tray ? tray.rows : 0,
          sand: tray ? T.totals(tray) : null,
          trayActive: tray ? tray.active : 0,
          rings: pond ? pond.rings.length : 0,
          fish: pond ? pond.fish.map((q) => [Math.round(q.x), Math.round(q.y)]) : [],
          gathered: lights ? lights.lights.filter((p) => p.owner !== -1).length : 0,
          glowing: lights ? lights.lights.filter((p) => p.glow > 0.2).length : 0,
          ribbons: wind ? wind.ribbons.length : 0,
          ribbonColours: wind ? wind.ribbons.map((r) => r.c) : [],
          bits: wind ? wind.bits.length : 0,
          windMode: tools.wmode,
          windColour: tools.wcolour,
          shapes: tray ? tray.shapes.map((c) => c.kind) : [],
          friend: pal ? pal.place.kind : null,
          laughs: pal ? pal.laughs || 0 : 0,
          laughing: !!pal && performance.now() < pal.until,
          wiggling: [...shownShapes.values()].filter((sh) => sh.wig && performance.now() - sh.wig < WIG_MS).length,
          scoops: tray ? tray.scoops || 0 : 0,
          spades: spades.size,
          w: size.w,
          h: size.h,
        }),
        start: (id) => begin(id),
        stats,
        resetStats: () => {
          frames.length = 0;
          costs.length = 0;
        },
        /** A point of the play area (shares 0-1 of its width and height) on the page, CSS px. */
        at: (fx0, fy0) => {
          const r = area.getBoundingClientRect();
          return [r.left + fx0 * r.width, r.top + fy0 * r.height];
        },
        /** Sand for the speed measurement: a share of the tray, at the bottom or (top) all falling at once. */
        fill: (part = 0.5, top = false) => {
          if (!sand) return false;
          S.fill(sand, part, top);
          schedule();
          return true;
        },
        /** How many grooves (furrows below the band) a line down the tray crosses at `fx0`, between `fy0` and `fy1`. */
        grooves: (fx0, fy0 = 0, fy1 = 1) => {
          if (!tray) return 0;
          const x = Math.min(tray.cols - 1, Math.max(0, Math.round(fx0 * (tray.cols - 1))));
          let n = 0;
          for (let y = Math.max(1, Math.round(fy0 * tray.rows)); y < Math.min(tray.rows, Math.round(fy1 * tray.rows)); y++) {
            const low = (v) => v < T.BASE - T.BAND_STEP;
            if (low(tray.h[y * tray.cols + x]) && !low(tray.h[(y - 1) * tray.cols + x])) n++;
          }
          return n;
        },
        /** Keep the loop running (the speed measurement of a still scene). */
        kick: () => schedule(),
      };
    },
  };
}
