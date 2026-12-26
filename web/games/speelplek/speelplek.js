// Speelplek (Play Spot; #369, from the competitor analysis of 12 Dec 2026, Mark's "ja, laat maar een preview
// zien" of 14 Dec 2026): a calm open place to play in, without a goal. Blokje, Bol and Punt live in a house
// (free), a garden and a street (the full version). A child drags them and the things around with one finger,
// or taps a thing and then the spot where it should go; opens the fridge, the wardrobe and the door; turns the
// lamp and the tap on; puts food on a plate, a flower in a pot, a hat on a friend; turns day into night. No
// score, no timer, nothing to win or lose, no text needed. Everything stays where the child left it, on the
// device (games.speelplek). Soft sounds only (the sound setting), none by themselves.
//
// The rules are pure in rules.js, the drawings in art.js. Saved (games.speelplek): per place its things
// (`huis`, `tuin`, `straat`: { id: 'x:y' or 'x:y:holder:slot' }), what is open or on (`open-huis`, ...:
// { id: true }), `scene` (the place last played), `night`, `howSeen`. What a newer version saved that this one
// does not know is written back as it was.
import { meta } from './meta.js';
import { SCENES, W, H, sceneById, thingOf, fixedOf, holderOf, startState, resolve, dropAt, putInto, step, toggle, drawOrder, targetAt, encode, decode, encodeOpen, unknownEntries, unknownOpen, boxOf } from './rules.js';
import { sceneSvg, fixedArt, lightArt, frontArt, thingSvg, hatOnSvg, drawnSize, placeIcon, howSvg, SUN_ICON, MOON_ICON, RESET_ICON, HAT_VB, FRIEND_VB, SUN_AT, SUN_R } from './art.js';
import { isOn, markTest } from '../../js/release.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { uiScale } from '../../js/groot.js';

const SUN_FLAG = 'speelplek-zon'; // the sun (or moon) in the sky turns day into night (Mark's mail of 17 Dec 2026)
// Mark's mail of 17 Dec 2026, 19:49: a bigger day-and-night button; by night what opens is as dark as the room around
// it while the open fridge, a lamp and a street lamp keep their light; the car's doors swing open on their hinges
const FIJN_FLAG = 'speelplek-fijn';
const fijn = () => isOn(FIJN_FLAG);
// Mark's mail of 26 Dec 2026: "Vrije speelplek: boerderij.": a fourth place, the farm, shown only with its flag
const FARM_FLAG = 'speelplek-boerderij';
/** The places shown now: every place without a flag, and the farm only with 'speelplek-boerderij'. */
const shownScenes = () => SCENES.filter((s) => !s.flag || isOn(s.flag)).map((s) => s.id);
const DRIVE_MS = 1400; // the tractor's drive to the other side of the meadow (still with reduced motion)
const ANIMALS = ['friend', 'animal', 'beast', 'bird']; // a picked one hops (the rest wiggles)

const $ = (sel) => document.querySelector(sel);
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const MOVE_START = 6; // px before a press on a thing becomes a drag
const MIN_TARGET = 44; // px: every thing and every fixed thing is at least this big to tap
const HOP_MS = 650;
const HOLDER_STRIP = 26; // px of a holder's own button under its foot, clear of what it holds (axe target-size)
const FIX_PAD = 16; // units round a fixed thing's box that its button takes too (a strip clear of the things in front of it)
const FRONT_Z = 500; // the car's body: what sits in the car is under it, everything else over it

export function createSpeelplek(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (id) => meta.isLocked(id, owned());
  const onScreen = () => $('#screen-speelplek')?.classList.contains('active');

  let sceneId = 'huis';
  let scene = sceneById(sceneId);
  let st = startState(scene);
  let night = false;
  let picked = null; // the thing picked by a tap (it goes where the next tap is)
  let press = null; // a finger (or mouse) on a thing
  let k = 1; // px per unit
  let kept = {}; // per place: what a newer version saved there (kept as it was)
  let keptOpen = {};
  let driving = []; // the tractor's drive now (its animations): ended at once by a press or a drawing again

  // ---------- the save ----------

  function loadScene(id) {
    scene = sceneById(id) || SCENES[0];
    sceneId = scene.id;
    const raw = store.loadGameOption(meta.id, sceneId, null);
    const rawOpen = store.loadGameOption(meta.id, `open-${sceneId}`, {});
    kept[sceneId] = unknownEntries(scene, raw);
    keptOpen[sceneId] = unknownOpen(scene, rawOpen);
    st = decode(scene, raw, rawOpen);
  }

  function load() {
    night = store.loadGameOption(meta.id, 'night', false) === true;
    const want = store.loadGameOption(meta.id, 'scene', 'huis');
    loadScene(shownScenes().includes(want) && !locked(want) ? want : 'huis');
  }

  function save() {
    store.saveGameOption(meta.id, sceneId, encode(scene, st, kept[sceneId] || {}));
    store.saveGameOption(meta.id, `open-${sceneId}`, encodeOpen(scene, st, keptOpen[sceneId] || {}));
  }

  // ---------- names ----------

  const nameOf = (id) => t(`speelplek.n.${id}`);
  const atOf = (holder) => t(`speelplek.at.${holder}`);
  function say(text) {
    const el = $('#sp-say');
    el.textContent = el.textContent === text ? `${text} ` : text;
  }
  function thingLabel(id, r) {
    const p = r[id];
    return p.parent ? t('speelplek.thingIn', { item: nameOf(id), at: atOf(p.parent) }) : nameOf(id);
  }

  // ---------- open, show, leave ----------

  shell.unlock.onChange(() => {
    if (!onScreen()) return;
    endPress(false);
    if (locked(sceneId) || !shownScenes().includes(sceneId)) loadScene('huis');
    renderAll();
  });
  shell.onShow((name) => {
    if (name === 'speelplek') requestAnimationFrame(() => {
      layout();
      renderAll();
    });
  });
  shell.onLangChange(() => {
    if (onScreen()) renderAll();
  });
  window.addEventListener('resize', () => {
    if (!onScreen()) return;
    endPress(false);
    layout();
    renderScene();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endPress(false);
  });
  new ResizeObserver(() => {
    if (!onScreen() || press) return;
    const before = k;
    layout();
    if (Math.abs(before - k) > 0.001) renderScene();
  }).observe($('#sp-stage'));

  function open() {
    load();
    picked = null;
    $('#sp-say').textContent = '';
    shell.show('speelplek');
    layout();
    renderAll();
    if (!store.loadGameOption(meta.id, 'howSeen', {})?.seen) {
      shell.showOverlay({
        art: howSvg(),
        title: t('speelplek.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('speelplek.howText'),
        buttons: [
          [
            t('speelplek.howOk'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...(store.loadGameOption(meta.id, 'howSeen', {}) || {}), seen: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    endPress(false);
    picked = null;
    shell.show('home');
  }

  /** The place fits the stage (its own shape, as big as it can be). */
  function layout() {
    const stage = $('#sp-stage');
    const room = $('#sp-room');
    room.classList.toggle('side', window.innerWidth > window.innerHeight * 1.1);
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    k = Math.max(0.3, Math.min(r.width / W, r.height / H));
    const el = $('#sp-scene');
    el.style.width = `${Math.floor(W * k)}px`;
    el.style.height = `${Math.floor(H * k)}px`;
  }

  // ---------- drawing ----------

  function renderAll() {
    $('#sp-title').textContent = t('speelplek.title');
    $('#screen-speelplek').classList.toggle('sp-fijn', fijn()); // the bigger day-and-night button (speelplek.css)
    markTest($('#sp-night'), FIJN_FLAG); // acceptance only: the red mark while 'speelplek-fijn' is 'test' (release.js)
    $('#sp-night').setAttribute('aria-label', t('speelplek.night'));
    $('#sp-night').setAttribute('aria-pressed', String(night));
    $('#sp-night').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${night ? MOON_ICON : SUN_ICON}</svg>`;
    $('#sp-reset').setAttribute('aria-label', t('speelplek.reset'));
    renderPlaces();
    renderScene();
  }

  function renderPlaces() {
    const box = $('#sp-places');
    const focused = document.activeElement?.closest?.('#sp-places .sp-place')?.dataset.place;
    box.textContent = '';
    box.setAttribute('aria-label', t('speelplek.places'));
    for (const id of shownScenes()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sp-place';
      b.dataset.place = id;
      const isLocked = locked(id);
      b.innerHTML = `${placeIcon(id)}<span class="sp-place-name"></span>${isLocked ? `<svg class="sp-lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>` : ''}`;
      b.querySelector('.sp-place-name').textContent = t(`speelplek.place.${id}`);
      b.classList.toggle('locked', isLocked);
      b.setAttribute('aria-pressed', String(id === sceneId));
      if (isLocked) b.setAttribute('aria-label', t('speelplek.placeLocked', { place: t(`speelplek.place.${id}`) }));
      markTest(b, sceneById(id).flag); // acceptance only: the farm's button carries the red mark while its flag is 'test'
      onTap(b, () => {
        tap();
        goTo(id);
      });
      box.appendChild(b);
    }
    if (focused) box.querySelector(`.sp-place[data-place="${CSS.escape(focused)}"]`)?.focus();
  }

  function goTo(id) {
    if (locked(id)) {
      shell.offerUnlock(t(isOn(FARM_FLAG) ? 'speelplek.lockedLeadFarm' : 'speelplek.lockedLead'));
      return;
    }
    if (id === sceneId || !shownScenes().includes(id)) return;
    endPress(false);
    picked = null;
    loadScene(id);
    store.saveGameOption(meta.id, 'scene', sceneId);
    renderPlaces();
    renderScene();
    say(t(`speelplek.place.${id}`));
  }

  const px = (u) => `${(u * k).toFixed(1)}px`;

  /**
   * A button's box round a drawing of w x h units standing on (x, y), at least MIN_TARGET px, never off the place.
   * `below` px more under its foot (a plate, a pot or a basket with something in it: what it holds has a button of
   * its own over the top, so the holder keeps a strip of its own to tap, below; it may reach past the place's edge).
   */
  function boxFor(x, y, w, h, below = 0) {
    const min = MIN_TARGET * uiScale(); // the large-screen tier draws everything bigger (groot.js)
    const bw = Math.max(w * k, min);
    const bh = Math.max(h * k, min) + below;
    const left = Math.min(Math.max(x * k - bw / 2, 0), W * k - bw);
    const top = below ? y * k + below - bh : Math.min(Math.max(y * k - bh, 0), H * k - bh);
    return { left, top, bw, bh, below };
  }

  function place(el, box) {
    el.style.paddingBottom = box.below ? `${box.below}px` : '';
    el.style.left = `${box.left.toFixed(1)}px`;
    el.style.top = `${box.top.toFixed(1)}px`;
    el.style.width = `${box.bw.toFixed(1)}px`;
    el.style.height = `${box.bh.toFixed(1)}px`;
  }

  /** Where a thing's button goes: { box, artW, artH } (a hat on a friend: over the friend's head). */
  function thingBox(id, r) {
    const p = r[id];
    const tk = thingOf(scene, id);
    if (tk.kind === 'hat' && p.parent && thingOf(scene, p.parent)?.kind === 'friend') {
      const fw = drawnSize(sceneId, p.parent).w;
      const w = fw;
      const h = (fw * HAT_VB.h) / HAT_VB.w;
      const top = p.y + ((HAT_VB.y - FRIEND_VB.y) * fw) / FRIEND_VB.w; // p.y is the friend's top
      return { box: boxFor(p.x, top + h, w, h), artW: w * k, artH: h * k, worn: true };
    }
    const s = drawnSize(sceneId, id);
    const holds = !holderOf(scene, id)?.fixed && tk.kind !== 'friend' && scene.things.some((x) => r[x.id]?.parent === id && !r[x.id].hidden);
    return { box: boxFor(p.x, p.y, s.w, s.h, holds ? HOLDER_STRIP * uiScale() : 0), artW: s.w * k, artH: s.h * k, worn: false };
  }

  /** The tractor's drive ends where it is going (a finger on a thing, the place drawn again: nothing comes apart). */
  function endDrive() {
    for (const a of driving) a.finish?.();
    driving = [];
  }

  function renderScene() {
    endDrive();
    const el = $('#sp-scene');
    el.classList.toggle('night', night);
    el.classList.toggle('fijn', fijn()); // by night what opens is darker too, what gives light not (#sp-light)
    el.dataset.place = sceneId;
    el.setAttribute('aria-label', t('speelplek.sceneAria', { place: t(`speelplek.place.${sceneId}`) }));
    $('#sp-bg').innerHTML = sceneSvg(sceneId, night);
    $('#sp-fixed-art').innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${scene.fixed.map((f) => fixedArt(sceneId, f.id, !!st.open[f.id], night, fijn())).join('')}</svg>`;
    const light = fijn() ? scene.fixed.map((f) => lightArt(sceneId, f.id, !!st.open[f.id])).join('') : '';
    $('#sp-light').innerHTML = light ? `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${light}</svg>` : '';
    renderFixed();
    renderThings();
  }

  function renderFixed() {
    const box = $('#sp-fixed');
    box.textContent = '';
    for (const f of scene.fixed) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `sp-fix kind-${f.kind}`;
      b.dataset.id = f.id;
      b.setAttribute('aria-pressed', String(!!st.open[f.id]));
      b.setAttribute('aria-label', nameOf(f.id));
      const [x, y, w, h] = boxOf(f, !!st.open[f.id]); // the tractor stands where it drove to
      place(b, boxFor(x + w / 2, y + h - FIX_PAD / 2, w + FIX_PAD, h + FIX_PAD));
      const act = () => {
        tap();
        tapFixed(f.id);
      };
      b.addEventListener('click', onClick(act)); // the keyboard (a finger's or mouse's tap is done on its pointerup, startPress)
      b.addEventListener('pointerdown', (e) => startPress(e, null, act));
      b.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && picked) {
          e.preventDefault();
          unpick();
        }
      });
      box.appendChild(b);
    }
    renderSun(box);
  }

  /**
   * The sun in the sky (by night the moon) is a button too, with 'speelplek-zon' (Mark's mail of 17 Dec 2026: "click
   * on the sun in the garden for it to turn night"): a tap does what the bar's sun-or-moon button does (setNight, saved,
   * said in the live line). A clear button of at least MIN_TARGET px over the drawing; nothing moves.
   */
  function renderSun(box) {
    const at = SUN_AT[sceneId];
    if (!isOn(SUN_FLAG) || !at) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sp-fix sp-sun';
    b.dataset.sun = night ? 'moon' : 'sun';
    b.setAttribute('aria-label', t(night ? 'speelplek.moonTap' : 'speelplek.sunTap'));
    const d = 2 * SUN_R + 6;
    place(b, boxFor(at[0], at[1] + d / 2, d, d));
    const act = () => {
      tap();
      setNight(!night);
    };
    b.addEventListener('click', onClick(act)); // the keyboard (a finger's or mouse's tap is done on its pointerup, startPress)
    b.addEventListener('pointerdown', (e) => startPress(e, null, act));
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && picked) {
        e.preventDefault();
        unpick();
      }
    });
    box.appendChild(b);
  }

  function renderThings() {
    endDrive();
    const r = resolve(scene, st);
    if (picked && (!r[picked] || r[picked].hidden)) picked = null;
    const box = $('#sp-things');
    const focused = document.activeElement?.closest?.('#sp-things .sp-thing')?.dataset.id;
    box.textContent = '';
    const order = drawOrder(scene, st).filter((id) => !r[id].hidden);
    // what sits in a car is behind the car's body (the front layer, z FRONT_Z); every other thing in front of it
    const front = scene.fixed.map((f) => frontArt(sceneId, f.id, !!st.open[f.id], fijn())).join('');
    if (front) {
      const fr = document.createElement('div');
      fr.className = 'sp-front';
      fr.setAttribute('aria-hidden', 'true');
      fr.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${front}</svg>`;
      box.appendChild(fr);
    }
    const behindFront = (id) => {
      let cur = id;
      for (let n = 0; n < 6 && st.things[cur]?.on; n++) {
        cur = st.things[cur].on;
        const h = fixedOf(scene, cur);
        if (h) return !!frontArt(sceneId, h.id, false);
      }
      return false;
    };
    order.forEach((id, z) => {
      const tk = thingOf(scene, id);
      const b = document.createElement('button');
      b.type = 'button';
      const { box: bx, artW, artH, worn } = thingBox(id, r);
      b.className = `sp-thing kind-${tk.kind}${worn ? ' worn' : ''}`;
      b.dataset.id = id;
      b.style.zIndex = String(z + (behindFront(id) ? 1 : FRONT_Z + 1));
      b.setAttribute('aria-pressed', String(id === picked));
      b.setAttribute('aria-label', thingLabel(id, r));
      b.innerHTML = `<span class="sp-art">${worn ? hatOnSvg(r[id].parent, id) : thingSvg(sceneId, id)}</span>`;
      const art = b.querySelector('.sp-art');
      art.style.width = `${artW.toFixed(1)}px`;
      art.style.height = `${artH.toFixed(1)}px`;
      place(b, bx);
      const act = () => {
        tap();
        tapThing(id);
      };
      b.addEventListener('click', onClick(act));
      b.addEventListener('keydown', (e) => thingKey(e, id));
      b.addEventListener('pointerdown', (e) => startPress(e, id, act));
      box.appendChild(b);
    });
    if (focused) box.querySelector(`.sp-thing[data-id="${CSS.escape(focused)}"]`)?.focus();
    $('#sp-scene').classList.toggle('picking', !!picked);
  }

  // ---------- playing ----------

  const kindOf = (id) => thingOf(scene, id)?.kind;

  function bounce(id) {
    const art = $(`#sp-things .sp-thing[data-id="${CSS.escape(id)}"] .sp-art`);
    if (!art) return;
    art.classList.remove('hop');
    void art.offsetWidth; // start the hop again
    art.classList.add('hop');
    setTimeout(() => art.classList.remove('hop'), HOP_MS);
  }

  function pick(id) {
    picked = id;
    for (const b of document.querySelectorAll('#sp-things .sp-thing')) b.setAttribute('aria-pressed', String(b.dataset.id === picked));
    $('#sp-scene').classList.add('picking');
    say(t('speelplek.picked', { item: nameOf(id) }));
    if (ANIMALS.includes(kindOf(id))) sfx.bounce();
    else sfx.plink(3);
    bounce(id);
  }

  function unpick() {
    picked = null;
    for (const b of document.querySelectorAll('#sp-things .sp-thing')) b.setAttribute('aria-pressed', 'false');
    $('#sp-scene').classList.remove('picking');
    $('#sp-say').textContent = '';
  }

  /** After a thing went somewhere: kept, drawn, a soft sound, the live line. */
  function landed(id, holder, focus = false) {
    picked = null;
    save();
    renderThings();
    if (holder) {
      sfx.plink(6);
      say(t('speelplek.in', { item: nameOf(id), at: atOf(holder) }));
    } else {
      sfx.plink(2);
      say(t('speelplek.moved', { item: nameOf(id) }));
    }
    if (focus) $(`#sp-things .sp-thing[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  function putPickedInto(holder) {
    const id = picked;
    const res = putInto(scene, st, id, holder);
    if (!res) return false;
    st = res.state;
    landed(id, holder, document.activeElement?.closest?.('#sp-scene') != null);
    return true;
  }

  function tapThing(id) {
    if (picked && picked !== id && holderOf(scene, id)?.accepts.includes(kindOf(picked))) {
      if (putPickedInto(id)) return;
      say(t('speelplek.full'));
      sfx.boop();
      return;
    }
    if (picked === id) {
      unpick();
      return;
    }
    pick(id);
  }

  function tapFixed(id) {
    const h = holderOf(scene, id);
    if (picked && h?.accepts.includes(kindOf(picked)) && (st.open[id] || !h.hides)) {
      if (putPickedInto(id)) return;
      say(t('speelplek.full'));
      sfx.boop();
      return;
    }
    st = toggle(scene, st, id);
    save();
    const f = fixedOf(scene, id);
    if (f.kind === 'lamp' || f.kind === 'streetlamp') sfx.click();
    else if (f.kind === 'tractor') sfx.thud(0.6);
    else sfx.lid();
    const focusIt = document.activeElement?.dataset?.id === id;
    renderScene();
    if (f.moves) drive(f, st.open[id]);
    say(t(`speelplek.${st.open[id] ? 'on' : 'off'}.${id}`));
    if (focusIt) $(`#sp-fixed .sp-fix[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  /**
   * The tractor drove to the other side (or back): it is drawn where it is now, and with motion allowed it rolls there
   * from where it stood, with whoever sits in it (a FLIP: drawn at the end, moved back, then let go). One drive, only on
   * a tap; nothing moves by itself. Reduced motion: it is simply there.
   */
  function drive(f, open) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const dx = (open ? -1 : 1) * f.moves[0];
    const dy = (open ? -1 : 1) * f.moves[1];
    const opts = { duration: DRIVE_MS, easing: 'ease-in-out' };
    const svgEls = [...document.querySelectorAll(`#sp-fixed-art g[data-fixed="${f.kind}"], #sp-things .sp-front g[data-front="${f.kind}"]`)];
    for (const el of svgEls) driving.push(el.animate?.([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], opts)); // svg units
    for (const id of [f.id, ...carried(f.id)]) {
      const el = $(`#sp-things .sp-thing[data-id="${CSS.escape(id)}"], #sp-fixed .sp-fix[data-id="${CSS.escape(id)}"]`);
      driving.push(el?.animate?.([{ transform: `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)` }, { transform: 'none' }], opts));
    }
  }

  /** A tap on the place itself (not on a thing or a fixed thing): the picked thing goes there. */
  function tapPlace(e) {
    if (!e.target.closest('.sp-thing, .sp-fix')) tapPlaceAt(e.clientX, e.clientY);
  }
  function tapPlaceAt(cx, cy) {
    if (!picked) return;
    const [x, y] = unitPoint(cx, cy);
    const id = picked;
    const res = dropAt(scene, st, id, x, y);
    st = res.state;
    landed(id, res.holder);
  }

  function thingKey(e, id) {
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (dir) {
      e.preventDefault();
      st = step(scene, st, id, dir);
      picked = null;
      save();
      renderThings();
      $(`#sp-things .sp-thing[data-id="${CSS.escape(id)}"]`)?.focus();
      say(t('speelplek.moved', { item: nameOf(id) }));
    } else if (e.key === 'Escape' && picked) {
      e.preventDefault();
      unpick();
    }
  }

  function reset() {
    shell.showOverlay({
      title: t('speelplek.resetTitle'),
      text: t('speelplek.resetText'),
      buttons: [
        [
          t('speelplek.resetYes'),
          'big secondary',
          () => {
            shell.hideOverlay();
            st = startState(scene);
            picked = null;
            save();
            renderScene();
            say(t('speelplek.resetDone'));
            $('#sp-reset')?.focus();
          },
        ],
        [t('common.cancel'), 'big primary', shell.hideOverlay],
      ],
    });
  }

  function setNight(on) {
    const onSun = !!document.activeElement?.closest?.('#sp-fixed .sp-sun');
    night = !!on;
    store.saveGameOption(meta.id, 'night', night);
    renderAll();
    if (onSun) $('#sp-fixed .sp-sun')?.focus(); // the keyboard stays on the sun (now the moon), drawn again
    say(t(night ? 'speelplek.nightOn' : 'speelplek.dayOn'));
  }

  // ---------- dragging ----------

  function unitPoint(cx, cy) {
    const r = $('#sp-scene').getBoundingClientRect();
    return [(cx - r.left) / k, (cy - r.top) / k];
  }

  /** The things that move with this one (what it holds, and what they hold). */
  function carried(id) {
    return scene.things.map((x) => x.id).filter((x) => {
      let cur = st.things[x]?.on;
      for (let n = 0; cur && n < 6; n++) {
        if (cur === id) return true;
        cur = st.things[cur]?.on;
      }
      return false;
    });
  }

  /** Eat the click that may follow a finger's drop (Chrome sends one for the first touch after a drag). */
  function eatNextClick(x, y) {
    const block = (e) => {
      if (!e.isTrusted || !e.detail || Math.hypot(e.clientX - x, e.clientY - y) > 30) return;
      e.stopPropagation();
      e.preventDefault();
      stop();
    };
    const stop = () => {
      document.removeEventListener('click', block, true);
      clearTimeout(timer);
    };
    const timer = setTimeout(stop, 350);
    document.addEventListener('click', block, true);
  }

  /**
   * A finger (or mouse) goes down on a thing (`id`: it may be dragged), a fixed thing or the place (`id` null). A tap
   * is done on its pointerup (`act`; Chrome sends no click for the first touch after a drag, as in Mijn tuintje) and
   * the click that may follow is eaten; a click with no press before it (the keyboard) does it by itself.
   */
  /** A click while a finger is down elsewhere (a second finger) does nothing: the first finger's drag goes on. */
  const onClick = (act) => (e) => {
    if (!press) act(e);
  };

  /** After a finger slid off a tap (no tap), the click it may still bring is eaten wherever it lands. */
  function eatSlideClick() {
    const block = (e) => {
      if (!e.isTrusted || !e.detail) return;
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
    const timer = setTimeout(stop, 1500);
    document.addEventListener('click', block, true);
    document.addEventListener('pointerdown', later, true);
  }

  function startPress(e, id, act) {
    if (e.button > 0 || press) return;
    endDrive();
    const r = resolve(scene, st);
    const [fx, fy] = unitPoint(e.clientX, e.clientY);
    press = { id, act, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, active: false, grab: id ? [r[id].x - fx, r[id].y - fy] : [0, 0], els: [], target: null };
    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
  }
  function onUp(e) {
    if (press && e.pointerId === press.pointerId) endPress(true, e);
  }
  function onCancel(e) {
    if (press && e.pointerId === press.pointerId) endPress(false);
  }

  function onMove(e) {
    if (!press || e.pointerId !== press.pointerId) return;
    const dx = e.clientX - press.x0;
    const dy = e.clientY - press.y0;
    if (!press.active) {
      if (Math.hypot(dx, dy) < MOVE_START) return;
      if (!press.id) {
        endPress(false); // a finger sliding over a fixed thing or the place: no tap, and no click after it
        eatSlideClick();
        return;
      }
      press.active = true;
      if (picked && picked !== press.id) unpick();
      press.els = [press.id, ...carried(press.id)].map((id) => $(`#sp-things .sp-thing[data-id="${CSS.escape(id)}"]`)).filter(Boolean);
      for (const el of press.els) el.classList.add('moving');
      const el = press.els[0];
      try {
        el?.setPointerCapture(e.pointerId);
      } catch {
        // the pointer may already be gone
      }
    }
    e.preventDefault();
    for (const el of press.els) el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const [fx, fy] = unitPoint(e.clientX, e.clientY);
    const tg = targetAt(scene, st, press.id, fx + press.grab[0], fy + press.grab[1]);
    const want = tg?.holder || null;
    if (want !== press.target) {
      document.querySelector('.sp-target')?.classList.remove('sp-target');
      press.target = want;
      if (want) $(`#sp-things .sp-thing[data-id="${CSS.escape(want)}"], #sp-fixed .sp-fix[data-id="${CSS.escape(want)}"]`)?.classList.add('sp-target');
    }
  }

  function endPress(drop, e = null) {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    if (!press) return;
    const p = press;
    press = null;
    document.querySelector('.sp-target')?.classList.remove('sp-target');
    if (!p.active) {
      if (drop && e && p.act) {
        eatNextClick(e.clientX, e.clientY);
        p.act();
      }
      return;
    }
    for (const el of p.els) {
      el.classList.remove('moving');
      el.style.transform = '';
    }
    if (e) eatNextClick(e.clientX, e.clientY);
    if (drop && e) {
      const [fx, fy] = unitPoint(e.clientX, e.clientY);
      const res = dropAt(scene, st, p.id, fx + p.grab[0], fy + p.grab[1]);
      st = res.state;
      landed(p.id, res.holder);
    } else {
      renderThings();
    }
  }

  // ---------- the buttons ----------

  /** A button outside the place: its tap on pointerup too (the first touch after a drag gets no click in Chrome). */
  function onTap(b, act) {
    b.addEventListener('click', onClick(act));
    b.addEventListener('pointerdown', (e) => startPress(e, null, act));
  }
  onTap($('#sp-back'), () => {
    tap();
    leave();
  });
  onTap($('#sp-night'), () => {
    tap();
    setNight(!night);
  });
  onTap($('#sp-reset'), () => {
    tap();
    reset();
  });
  $('#sp-reset').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${RESET_ICON}</svg>`;
  $('#sp-scene').addEventListener('click', onClick(tapPlace)); // a click with no press before it
  $('#sp-scene').addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.sp-thing, .sp-fix')) startPress(e, null, () => tapPlaceAt(e.clientX, e.clientY));
  });
  $('#sp-scene').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && picked) unpick();
  });

  return {
    open,
    leave,
    async init() {
      return true; // everything is drawn in code: nothing to load
    },
    testHook() {
      return {
        open: () => open(),
        go: (id) => goTo(id),
        pick: (id) => tapThing(id),
        tapFixed: (id) => tapFixed(id),
        drop: (id, x, y) => {
          const res = dropAt(scene, st, id, x, y);
          st = res.state;
          landed(id, res.holder);
          return res.holder;
        },
        night: (on) => setNight(on),
        unitToClient: (x, y) => {
          const r = $('#sp-scene').getBoundingClientRect();
          return [r.left + x * k, r.top + y * k];
        },
        places: () => shownScenes(),
        state: () => {
          const r = resolve(scene, st);
          return { scene: sceneId, night, picked, k, things: JSON.parse(JSON.stringify(st.things)), open: { ...st.open }, at: JSON.parse(JSON.stringify(r)) };
        },
      };
    },
  };
}
