// Glijhockey (Glide Hockey): air hockey for two children on one screen, or against Bol, the gentle computer
// (docs/plans/designs-2026-12.md part 2; docs/games/glijhockey.md). The rules and the physics are pure (rules.js);
// this file is the menu, the table on one canvas, the fingers, the keys, the pause and the end card.
//
// Fingers (Pointer Events, as the Aanraaktest measured): every finger is its own pointerId and belongs to the half it
// went down in, for as long as it stays down, even when it slides over the line (its pusher stops at the line).
// One finger per half moves that half's pusher; a second finger in the same half is ignored until the first lets go.
// Against Bol every finger moves the child's pusher. When the system breaks off a touch (`pointercancel`: an
// app-switch gesture, a palm), the game pauses with a calm card and nothing is lost: no goal, the count stays.
//
// The loop runs only while the table is in view with no card over it (never on a card, the menu, in the background);
// the physics steps at a fixed rate (rules.js STEP) whatever the frame rate. Nothing is saved but the menu's choice
// (`lastMode`, `lastSpeed`, `lastTo`) and the how-to cards seen (`howSeen`): no stars, it is a game against someone.
import { meta } from './meta.js';
import { W, H, MIDLINE, PUSHER_R, CORNER_R, BAND, STEP, MODES, SPEED_IDS, SNEL_SPEED_IDS, SPEED_AGES, TARGETS, speedParams, puckR, KEYS, KEY_SPEED, cleanChoice, newMatch, step, setTarget, halfOf, homeOf, fitTable, toTable, toScreen, screenDir, rng } from './rules.js';
import { COLOURS, INK, modeArt, speedArt, toArt, dotsRowSvg, howSvg } from './art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';
import { isOn, markTest } from '../../js/release.js';
import { tagAges, shownOr } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const SOUND_GAP = { hit: 70, wall: 110 }; // ms: a puck rattling along a wall never turns into a buzz
// The speeds by age (Mark's chat of 24 Dec 2026: "hockey op bazibo moet ook een snellere versie hebben. nu on de leeftijd
// 6-8+ is het te langzaam. misschien mogelijkheid iets kleinere pucks?"): Rustig 3-5, Wat sneller 6-7, Snel 8-10 (a
// small puck); off: the two speeds of before, exactly as they were (rules.js SNEL_SPEEDS)
const SNEL = 'glijhockey-snel';

export function createGlijhockey(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (choice) => meta.isLocked(choice, owned());
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const hiddenPage = () => document.visibilityState === 'hidden';
  const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const snel = () => isOn(SNEL);
  const lockedLead = () => t(snel() ? 'glijhockey.lockedLeadAge' : 'glijhockey.lockedLead');
  const speedIds = () => (snel() ? SNEL_SPEED_IDS : SPEED_IDS);

  /** The menu's choice as saved, a locked part falling back to the free one (a refund, the website); with the speeds by
   *  age, a speed outside a parent's ages (Leeftijden) falls back to one inside them. */
  function chosen() {
    const c = cleanChoice({ mode: store.loadGameOption(meta.id, 'lastMode', 'samen'), speed: store.loadGameOption(meta.id, 'lastSpeed', 'calm'), to: store.loadGameOption(meta.id, 'lastTo', 5) }, snel());
    if (snel()) {
      const open = SNEL_SPEED_IDS.filter((s) => !locked({ speed: s }));
      c.speed = shownOr(open.includes(c.speed) ? c.speed : 'calm', open, (s) => SPEED_AGES[s]);
    }
    if (locked({ speed: c.speed })) c.speed = 'calm';
    if (locked({ to: c.to })) c.to = 5;
    return c;
  }

  // { st (rules), rand, paused, why ('pause' | 'cancel' | 'bg'), hint, trail }
  let game = null;
  let layers = null; // the speeds by age: the table's layers and pictures, { size, score, base, top, sprites, drawn, full } (draw)
  let layersFailed = false; // the layers could not be made in this match: draw it all (cleared by a new match)
  let fit = fitTable(1, 1);
  let raf = 0;
  let lastT = 0;
  let acc = 0;
  const owners = { a: null, b: null }; // pointerId per half
  const keys = new Set();
  const heard = { hit: 0, wall: 0 };

  shell.unlock.onChange(() => {
    if (onScreen('glijhockey-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'glijhockey-menu') renderMenu();
    if (name === 'glijhockey') {
      layout();
      schedule();
    } else {
      letGo();
      stopLoop();
      freeLayers(); // any other screen: the layers' memory goes (a match picked up again draws them anew)
    }
  });
  shell.onLangChange(() => {
    if (onScreen('glijhockey-menu')) renderMenu();
    if (game) renderTexts();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('glijhockey')) layout();
  });
  document.addEventListener('visibilitychange', () => {
    // the background pauses the match with its card: back in the app, the children choose to go on
    if (hiddenPage() && game && onScreen('glijhockey') && !game.paused && game.st.phase !== 'done') pause('bg');
    if (hiddenPage()) stopLoop();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#glijhockey-menu');
    box.textContent = '';
    if (game && game.st.phase !== 'done') {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'glijhockey-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('glijhockey.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('glijhockey');
        pause('pause');
      });
      box.appendChild(cont);
    }
    const c = chosen();
    const row = (cls) => {
      const r = document.createElement('div');
      r.className = `option-row ${cls}`;
      box.appendChild(r);
      return r;
    };
    const pick = (key, value) => {
      store.saveGameOption(meta.id, key, value);
      renderMenu();
      $(`#glijhockey-menu [data-${key === 'lastTo' ? 'to' : key === 'lastMode' ? 'mode' : 'speed'}='${value}']`)?.focus();
    };
    box.appendChild(menuHead(t('glijhockey.modeHead')));
    const modes = row('gh-modes');
    for (const m of MODES) {
      const card = optionCard({ art: modeArt(m), title: t(`glijhockey.mode.${m}`), sub: t(`glijhockey.modeSub.${m}`), pressed: c.mode === m, cls: 'wide gh-mode' });
      card.dataset.mode = m;
      card.addEventListener('click', () => (tap(), pick('lastMode', m)));
      modes.appendChild(card);
    }
    box.appendChild(menuHead(t('glijhockey.speedHead')));
    const speeds = row('gh-speeds');
    const byAge = snel();
    for (const s of speedIds()) {
      const isLocked = locked({ speed: s });
      const card = optionCard({
        art: speedArt(s),
        title: t(`glijhockey.speed.${s}`),
        sub: t(byAge && s !== 'calm' ? `glijhockey.speedSubAge.${s}` : `glijhockey.speedSub.${s}`),
        age: byAge ? t('glijhockey.age', { age: SPEED_AGES[s] }) : '',
        pressed: isLocked ? undefined : c.speed === s,
        locked: isLocked,
        cls: 'wide gh-speed',
        // the speeds by age: a locked card's name keeps its age ("Snel, 8-10 jaar, volledige versie")
        label: isLocked ? t('glijhockey.lockedAria', { name: byAge ? t('glijhockey.speedAgeAria', { name: t(`glijhockey.speed.${s}`), age: t('glijhockey.age', { age: SPEED_AGES[s] }) }) : t(`glijhockey.speed.${s}`) }) : '',
      });
      card.dataset.speed = s;
      if (byAge) {
        tagAges(SPEED_AGES[s], card); // Leeftijden (ages.js): a speed outside a parent's ages hides
        markTest(card, SNEL); // acceptance only: the red mark while the speeds by age are 'test' (release.js)
      }
      card.addEventListener('click', () => {
        tap();
        if (locked({ speed: s })) shell.offerUnlock(lockedLead());
        else pick('lastSpeed', s);
      });
      speeds.appendChild(card);
    }
    box.appendChild(menuHead(t('glijhockey.toHead')));
    const tos = row('gh-tos');
    for (const n of TARGETS) {
      const isLocked = locked({ to: n });
      const card = optionCard({
        art: toArt(n),
        title: String(n),
        pressed: isLocked ? undefined : c.to === n,
        locked: isLocked,
        cls: 'gh-to',
        label: isLocked ? t('glijhockey.lockedAria', { name: t('glijhockey.toAria', { n }) }) : t('glijhockey.toAria', { n }),
      });
      card.dataset.to = String(n);
      card.addEventListener('click', () => {
        tap();
        if (locked({ to: n })) shell.offerUnlock(lockedLead());
        else pick('lastTo', n);
      });
      tos.appendChild(card);
    }
    const play = document.createElement('button');
    play.type = 'button';
    play.id = 'gh-play';
    play.className = 'btn big primary gh-play';
    play.textContent = t('glijhockey.play');
    play.addEventListener('click', () => {
      tap();
      const now = chosen();
      begin(now.mode, now.speed, now.to, newSeed());
    });
    box.appendChild(play);
    foldLocked(box);
  }

  $('#glijhockey-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a match ----------

  function begin(mode, speed, to, seed) {
    const c = cleanChoice({ mode, speed, to }, snel());
    if (locked({ speed: c.speed }) || locked({ to: c.to })) {
      shell.offerUnlock(lockedLead());
      return;
    }
    stopLoop();
    letGo();
    keys.clear();
    layersFailed = false;
    game = { st: newMatch(c, seed, { snel: snel() }), rand: rng(seed ^ 0x5bd1e995), paused: false, why: '', hint: c.mode === 'bol', trail: [] };
    $('#gh-end').hidden = true;
    shell.hideOverlay();
    shell.show('glijhockey');
    renderTexts();
    layout();
    say('');
    if (!seenHow()[c.mode]) {
      shell.showOverlay({
        art: howSvg(c.mode),
        title: t('glijhockey.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`glijhockey.how.${c.mode}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [c.mode]: true });
              shell.hideOverlay();
              schedule();
            },
          ],
        ],
      });
    } else schedule();
  }

  function leave() {
    stopLoop();
    letGo();
    freeLayers();
    shell.hideOverlay();
    shell.show('glijhockey-menu');
  }

  /** The pause card (the pause button, the back button, a broken-off touch, the background). */
  function pause(why) {
    if (!game) return;
    game.paused = true;
    game.why = why;
    letGo();
    keys.clear();
    stopLoop();
    draw();
    if (!onScreen('glijhockey')) return;
    shell.showOverlay({
      art: `<span class="gh-ov-pause">${PAUSE_SVG}</span>`,
      title: t('glijhockey.pauseTitle'),
      text: t(why === 'cancel' ? 'glijhockey.cancelText' : 'glijhockey.pauseText'),
      buttons: [
        [t('glijhockey.resume'), 'big primary', resume],
        [t('glijhockey.restart'), 'big secondary', () => (shell.hideOverlay(), begin(game.st.mode, game.st.speed, game.st.to, newSeed()))],
        [t('glijhockey.toMenu'), 'big secondary', leave],
      ],
    });
  }

  function resume() {
    shell.hideOverlay();
    if (!game) return;
    game.paused = false;
    game.why = '';
    if (game.st.phase === 'done') showEnd();
    redrawLayers();
    schedule();
  }

  // a canvas whose context the system took and gave back is empty: draw it all again from fresh layers
  $('#gh-table').addEventListener('contextrestored', () => {
    redrawLayers();
    draw();
  });

  $('#gh-pause').innerHTML = PAUSE_SVG;
  $('#gh-pause').addEventListener('click', () => {
    tap();
    pause('pause');
  });

  // ---------- the loop ----------

  const running = () => !!game && !game.paused && game.st.phase !== 'done' && onScreen('glijhockey') && !overlayUp() && !hiddenPage();

  function stopLoop() {
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    raf = 0;
  }

  function schedule() {
    if (raf || !running()) {
      draw();
      return;
    }
    lastT = performance.now();
    acc = 0;
    redrawLayers(); // a new loop starts from the whole table
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    if (!running()) {
      draw();
      return;
    }
    acc += Math.min(0.1, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    let n = 0;
    while (acc >= STEP && n < 12 && game.st.phase !== 'done') {
      keyStep();
      handle(step(game.st, game.rand));
      acc -= STEP;
      n++;
    }
    if (n >= 12) acc = 0; // a long stall (a slow phone, a breakpoint): never a rush to catch up
    const pk = game.st.puck;
    game.trail.push([pk.x, pk.y]);
    if (game.trail.length > 6) game.trail.shift();
    draw();
    if (game.st.phase === 'done') return;
    raf = requestAnimationFrame(frame);
  }

  function handle(events) {
    const now = performance.now();
    for (const e of events) {
      if (e.kind === 'hit') {
        if (e.side === 'a' && game.hint) {
          game.hint = false;
          renderTexts();
        }
        if (now - heard.hit > SOUND_GAP.hit) sfx.thud(0.2 + Math.min(0.6, e.v / 2000));
        heard.hit = now;
      } else if (e.kind === 'wall') {
        if (now - heard.wall > SOUND_GAP.wall) sfx.click();
        heard.wall = now;
      } else if (e.kind === 'goal') {
        sfx.chime();
        game.trail = [];
        const st = game.st;
        const who = st.mode === 'bol' ? (e.side === 'a' ? 'you' : 'bol') : e.side;
        say(`${t(`glijhockey.goal.${who}`)} ${scoreLine()}`);
        renderTexts();
      } else if (e.kind === 'end') {
        letGo();
        sfx.win();
        showEnd();
      }
    }
  }

  // ---------- fingers ----------

  const stage = $('#gh-stage');

  function tablePoint(e) {
    const r = stage.getBoundingClientRect();
    return toTable(fit, e.clientX - r.left, e.clientY - r.top);
  }

  const sideOf = (id) => (owners.a === id ? 'a' : owners.b === id ? 'b' : null);

  function letGo() {
    for (const side of ['a', 'b']) {
      if (owners[side] !== null) {
        try {
          stage.releasePointerCapture(owners[side]);
        } catch {
          // already let go
        }
      }
      owners[side] = null;
    }
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (!game || !onScreen('glijhockey') || overlayUp()) return;
    e.preventDefault();
    if (game.paused) {
      pause(game.why || 'pause'); // the card was closed some other way: it comes back, nothing moves
      return;
    }
    if (game.st.phase === 'done') return;
    const p = tablePoint(e);
    const side = game.st.mode === 'bol' ? 'a' : halfOf(p.y);
    if (owners[side] !== null) return; // that half already has its finger
    owners[side] = e.pointerId;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // not every engine captures a touch
    }
    setTarget(game.st, side, p.x, p.y);
    schedule();
  });
  stage.addEventListener('pointermove', (e) => {
    const side = sideOf(e.pointerId);
    if (!side || !game) return;
    // a fast finger: the last of the moves the screen sampled since the last event
    const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    const last = list.length ? list[list.length - 1] : e;
    const p = tablePoint(last);
    setTarget(game.st, side, p.x, p.y);
  });
  const up = (e) => {
    const side = sideOf(e.pointerId);
    if (side) owners[side] = null;
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('lostpointercapture', up);
  stage.addEventListener('pointercancel', (e) => {
    const side = sideOf(e.pointerId);
    if (!side) return;
    owners[side] = null;
    // the system took the touch (a gesture, a palm): a calm pause, never a goal, nothing lost
    if (game && !game.paused && game.st.phase !== 'done' && onScreen('glijhockey')) pause('cancel');
  });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- keys: W A S D and the arrows ----------

  document.addEventListener('keydown', (e) => {
    if (!game || !onScreen('glijhockey') || overlayUp() || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Escape' || k === 'p') {
      if (!game.paused && game.st.phase !== 'done') pause('pause');
      return;
    }
    if (!KEYS[k] || game.paused || game.st.phase === 'done') return;
    e.preventDefault();
    keys.add(k);
    schedule();
  });
  document.addEventListener('keyup', (e) => {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });

  function keyStep() {
    if (!keys.size) return;
    const move = { a: { x: 0, y: 0 }, b: { x: 0, y: 0 } };
    for (const k of keys) {
      const [s, dx, dy] = KEYS[k];
      const side = game.st.mode === 'bol' ? 'a' : s;
      const d = screenDir(fit, dx, dy);
      move[side].x += d.x;
      move[side].y += d.y;
    }
    for (const side of ['a', 'b']) {
      if (!move[side].x && !move[side].y) continue;
      if (game.st.mode === 'bol' && side === 'b') continue;
      const p = game.st.pushers[side];
      setTarget(game.st, side, p.x + move[side].x * KEY_SPEED * STEP * 3, p.y + move[side].y * KEY_SPEED * STEP * 3);
    }
  }

  // ---------- drawing ----------

  function layout() {
    if (!game) return;
    const r = stage.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    fit = fitTable(r.width, r.height);
    const canvas = $('#gh-table');
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    if (layers) layers.full = true; // a canvas sized again is empty: the next frame draws it all
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    // the pause button on the line between the halves, at its edge: nobody's side
    const pb = $('#gh-pause');
    const at = fit.rot ? toScreen(fit, W / 2, MIDLINE) : toScreen(fit, 0, MIDLINE);
    // on the frame, but wholly on the screen (a phone's frame is narrower than the button)
    const half = (pb.offsetWidth || 52) / 2 + 4;
    if (fit.rot) at.y = Math.max(half, fit.y - BAND * fit.s * 0.5);
    else at.x = Math.max(half, fit.x - BAND * fit.s * 0.5);
    pb.style.left = `${Math.round(at.x)}px`;
    pb.style.top = `${Math.round(at.y)}px`;
    const hint = $('#gh-hint');
    const h = toScreen(fit, W / 2, MIDLINE + 130);
    hint.style.left = `${Math.round(h.x)}px`;
    hint.style.top = `${Math.round(h.y)}px`;
    placeEnd();
    draw();
  }

  function renderTexts() {
    if (!game) return;
    const st = game.st;
    $('#gh-table').setAttribute('aria-label', `${t('glijhockey.table')}. ${scoreLine()}`);
    $('#gh-pause').setAttribute('aria-label', t('glijhockey.pauseBtn'));
    const hint = $('#gh-hint');
    hint.textContent = t('glijhockey.hint');
    hint.hidden = !game.hint || st.phase === 'done';
    $('#screen-glijhockey').dataset.mode = st.mode;
  }

  const scoreLine = () => t(`glijhockey.score.${game.st.mode}`, { a: game.st.score.a, b: game.st.score.b });

  /** What a screen reader hears (a goal, the end); the table itself says the count. */
  function say(text) {
    $('#gh-say').textContent = text;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function disc(ctx, x, y, r, fill, stroke, lw) {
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

  function drawPusher(ctx, kind, x, y) {
    const c = COLOURS[kind];
    const r = PUSHER_R;
    const d = screenDir(fit, 0, 1); // the shadow and the rim fall down the screen, whichever way the table lies
    disc(ctx, x + d.x * 8, y + d.y * 8, r, 'rgba(46,42,90,0.14)');
    disc(ctx, x + d.x * 5, y + d.y * 5, r, c.dark, INK, 4);
    disc(ctx, x, y, r, c.fill, INK, 4);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    if (kind === 'a') disc(ctx, x, y, r * 0.42, c.mark, INK, 3.5);
    else if (kind === 'b') {
      roundRect(ctx, x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8, 6);
      ctx.fillStyle = c.mark;
      ctx.fill();
      ctx.stroke();
    } else {
      // Bol's face turned to the table: its eyes look along the table at the child
      ctx.save();
      ctx.translate(x, y);
      if (fit.rot) ctx.rotate(-Math.PI / 2);
      disc(ctx, -r * 0.3, -r * 0.1, r * 0.11, INK);
      disc(ctx, r * 0.3, -r * 0.1, r * 0.11, INK);
      disc(ctx, -r * 0.55, r * 0.18, r * 0.12, 'rgba(242,161,181,0.8)');
      disc(ctx, r * 0.55, r * 0.18, r * 0.12, 'rgba(242,161,181,0.8)');
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, r * 0.2);
      ctx.quadraticCurveTo(0, r * 0.46, r * 0.28, r * 0.2);
      ctx.lineCap = 'round';
      ctx.lineWidth = r * 0.09;
      ctx.stroke();
      ctx.restore();
    }
  }

  /** The table in table units on `c` (the canvas's pixels per CSS px `dpr`, upright or on its side). */
  function tableSpace(c, dpr) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = fit.s;
    if (fit.rot) {
      c.translate(fit.x + H * s, fit.y);
      c.rotate(Math.PI / 2);
    } else c.translate(fit.x, fit.y);
    c.scale(s, s);
  }

  /** What stands still under the puck: the frame, the two halves, the dots on the ice, the goal areas, the line and the
   *  middle circle. Leaves the table's clip on (`ctx.save()` and the clip, for the puck and the pushers). */
  function drawBase(ctx, goalW, b) {
    // the frame (the band with the goal dots), then the table in two halves
    roundRect(ctx, -BAND, -BAND, W + BAND * 2, H + BAND * 2, CORNER_R + BAND * 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.save();
    roundRect(ctx, 0, 0, W, H, CORNER_R);
    ctx.clip();
    ctx.fillStyle = COLOURS[b].tint;
    ctx.fillRect(0, 0, W, MIDLINE);
    ctx.fillStyle = COLOURS.a.tint;
    ctx.fillRect(0, MIDLINE, W, MIDLINE);
    // a few quiet dots on the ice
    ctx.fillStyle = 'rgba(46,42,90,0.08)';
    for (let y = 40; y < H; y += 60) for (let x = 40; x < W; x += 60) ctx.fillRect(x - 2, y - 2, 4, 4);
    // the goal areas, the line and the middle circle
    ctx.lineWidth = 5;
    for (const [side, y0, a0, a1] of [
      ['a', H, Math.PI, Math.PI * 2],
      [b, 0, 0, Math.PI],
    ]) {
      ctx.beginPath();
      ctx.arc(W / 2, y0, goalW / 2, a0, a1);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill();
      ctx.strokeStyle = COLOURS[side].fill;
      ctx.stroke();
    }
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = COLOURS.line;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, MIDLINE);
    ctx.lineTo(W, MIDLINE);
    ctx.stroke();
    ctx.setLineDash([]);
    disc(ctx, W / 2, MIDLINE, 90, null, COLOURS.line, 4);
  }

  /** What lies over the puck: the table's edge, the goals' dark mouths and the goal dots. */
  function drawTop(ctx, goalW, b, st) {
    roundRect(ctx, 0, 0, W, H, CORNER_R);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // the goals: dark mouths in the short sides
    ctx.fillStyle = COLOURS.goal;
    for (const y of [-7, H - 7]) {
      roundRect(ctx, W / 2 - goalW / 2, y, goalW, 14, 7);
      ctx.fill();
    }
    // the goal dots, in each player's own half along the long side, near their own end
    for (let i = 0; i < st.to; i++) {
      // clear of the rounded corners, so every dot sits wholly in the straight part of the frame
      dotOnCanvas(ctx, 'a', W + BAND / 2, H - CORNER_R - 20 - i * 32, i < st.score.a);
      dotOnCanvas(ctx, b, -BAND / 2, CORNER_R + 20 + i * 32, i < st.score.b);
    }
  }

  /** The puck with its faint trail (no trail with reduced motion), then the pushers. */
  function drawMoving(ctx, st, b, R) {
    const pk = st.puck;
    if (st.phase !== 'goal') {
      if (!reduced()) {
        game.trail.forEach(([x, y], i) => disc(ctx, x, y, R * (0.6 + i * 0.05), `rgba(245,197,66,${0.08 + i * 0.04})`));
      }
      const d = screenDir(fit, 0, 1);
      disc(ctx, pk.x + d.x * 5, pk.y + d.y * 5, R, COLOURS.puck.dark, INK, 4);
      disc(ctx, pk.x, pk.y, R, COLOURS.puck.fill, INK, 4);
      disc(ctx, pk.x, pk.y, R * 0.52, null, COLOURS.puck.dark, 3.5);
    }
    drawPusher(ctx, b, st.pushers.b.x, st.pushers.b.y);
    drawPusher(ctx, 'a', st.pushers.a.x, st.pushers.a.y);
  }

  // With the speeds by age ('glijhockey-snel') a quick puck needs every frame, also on a slow phone or tablet. What
  // stands still is drawn once into two layers of its own (under and over the puck), the puck, its trail and the pushers
  // once into small pictures of their own; each frame only the boxes where they were and are now are drawn again, from
  // those (the same picture as drawing it all). Off: everything drawn every frame, as before.

  const newLayer = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };

  /** A small picture of one moving thing, drawn by `paint(ctx)` round (0, 0) in table units, turned as the table lies. */
  function sprite(reach, k, paint) {
    const n = Math.ceil(reach * 2 * k) + 4;
    const c = newLayer(n, n);
    const cx = c.getContext('2d');
    if (lostCtx(cx)) return null;
    cx.translate(n / 2, n / 2);
    if (fit.rot) cx.rotate(Math.PI / 2);
    cx.scale(k, k);
    paint(cx);
    return c;
  }

  /** The centre of the rounded corner (table units) whose square a point is in, or null. */
  function cornerOf(x, y) {
    const cx = x < CORNER_R ? CORNER_R : x > W - CORNER_R ? W - CORNER_R : null;
    const cy = y < CORNER_R ? CORNER_R : y > H - CORNER_R ? H - CORNER_R : null;
    return cx === null || cy === null ? null : [cx, cy];
  }

  /** Boxes that overlap become one, so nothing is copied twice over. */
  function disjoint(boxes) {
    const out = boxes.map((q) => [...q]);
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const [a, b] = [out[i], out[j]];
        if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) {
          out[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
          out.splice(j, 1);
          i = -1;
          break;
        }
      }
    }
    return out;
  }

  /** Lets the layers' memory go at once (an iPhone allows only so much canvas memory). */
  function freeLayers() {
    if (!layers) return;
    for (const c of [layers.base, layers.top, ...Object.values(layers.sprites || {})]) if (c) (c.width = 0), (c.height = 0);
    layers = null;
  }

  /** The layers drawn again on the next frame, into the same canvases (a resume, a new loop, a context given back). */
  const redrawLayers = () => layers && (layers.size = '');

  const lostCtx = (c) => !c || !!c.isContextLost?.();

  /** Draws a frame from the layers; false when they cannot be made (no canvas memory left): then draw it all. */
  function drawLayered(canvas, ctx, dpr, st, b, goalW, R) {
    const k = fit.s * dpr;
    const size = `${canvas.width}x${canvas.height} ${dpr} ${fit.rot} ${fit.s} ${fit.x} ${fit.y} ${goalW} ${b} ${R}`;
    const score = `${st.to} ${st.score.a} ${st.score.b}`;
    if (!layers || layers.size !== size || lostCtx(layers.bctx) || lostCtx(layers.tctx)) {
      // the same two canvases are drawn again while they can be (only a new size gives them new pixels)
      const old = layers;
      for (const c of Object.values(old?.sprites || {})) if (c) (c.width = 0), (c.height = 0);
      const base = old?.base || newLayer(0, 0);
      const top = old?.top || newLayer(0, 0);
      for (const c of [base, top]) {
        if (c.width !== canvas.width || c.height !== canvas.height) (c.width = canvas.width), (c.height = canvas.height);
      }
      const bctx = base.getContext('2d');
      const tctx = top.getContext('2d');
      const d = screenDir(fit, 0, 1);
      const sprites = !lostCtx(bctx) && !lostCtx(tctx) && {
        a: sprite(PUSHER_R + 12, k, (c) => drawPusher(c, 'a', 0, 0)),
        [b]: sprite(PUSHER_R + 12, k, (c) => drawPusher(c, b, 0, 0)),
        puck: sprite(R + 10, k, (c) => {
          disc(c, d.x * 5, d.y * 5, R, COLOURS.puck.dark, INK, 4);
          disc(c, 0, 0, R, COLOURS.puck.fill, INK, 4);
          disc(c, 0, 0, R * 0.52, null, COLOURS.puck.dark, 3.5);
        }),
        trail: sprite(R, k, (c) => disc(c, 0, 0, R, 'rgb(245,197,66)')),
      };
      layers = { size, score: '', base, top, bctx, tctx, sprites: sprites || {}, drawn: [], full: true };
      if (!sprites || Object.values(sprites).some((c) => !c)) {
        // no canvas memory (or a context still lost): this match draws it all, without trying again every frame
        freeLayers();
        layersFailed = true;
        return false;
      }
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, base.width, base.height);
      tableSpace(bctx, dpr);
      drawBase(bctx, goalW, b);
      bctx.restore();
    }
    if (layers.score !== score) {
      // only the layer over the puck has the goal dots
      const { tctx, top } = layers;
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.clearRect(0, 0, top.width, top.height);
      tableSpace(tctx, dpr);
      drawTop(tctx, goalW, b, st);
      layers.score = score;
      layers.full = true;
    }
    const fresh = layers.full;
    layers.full = false;
    const { sprites } = layers;
    // where each moving thing is drawn now (canvas pixels, whole), and its box
    const at = (x, y) => {
      const p = toScreen(fit, x, y);
      return [Math.round(p.x * dpr), Math.round(p.y * dpr)];
    };
    const items = [];
    for (const side of ['b', 'a']) {
      const p = st.pushers[side];
      items.push([sprites[side === 'a' ? 'a' : b], ...at(p.x, p.y), 1, 1]);
    }
    if (st.phase !== 'goal') {
      if (!reduced()) game.trail.forEach(([x, y], i) => items.push([sprites.trail, ...at(x, y), 0.6 + i * 0.05, 0.08 + i * 0.04]));
      items.push([sprites.puck, ...at(st.puck.x, st.puck.y), 1, 1]);
    }
    // the trail under the puck, the pushers over both, the child's on top (as drawn before)
    items.push(items.shift(), items.shift());
    const now = items.map(([img, x, y, f]) => {
      const h = (img.width * f) / 2;
      return [Math.floor(x - h) - 1, Math.floor(y - h) - 1, Math.ceil(x + h) + 1, Math.ceil(y + h) + 1];
    });
    const rects = disjoint(fresh ? [[0, 0, canvas.width, canvas.height]] : [...layers.drawn, ...now])
      .map(([x0, y0, x1, y1]) => [Math.max(0, x0), Math.max(0, y0), Math.min(canvas.width, x1), Math.min(canvas.height, y1)])
      .filter(([x0, y0, x1, y1]) => x1 > x0 && y1 > y0)
      .map(([x0, y0, x1, y1]) => [x0, y0, x1 - x0, y1 - y0]);
    // a box wholly on the ice (away from the table's edge, the goals and the dots) needs no clear, no edge and nothing
    // over it: the table under it is opaque, and nothing of the layer over the puck lies there
    const ice = (x, y, w, h) =>
      [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].every(([px, py]) => {
        const q = toTable(fit, px / dpr, py / dpr);
        const c = cornerOf(q.x, q.y);
        return q.x >= 8 && q.x <= W - 8 && q.y >= 8 && q.y <= H - 8 && (!c || Math.hypot(q.x - c[0], q.y - c[1]) <= CORNER_R - 8);
      });
    const open = rects.map((r) => ice(...r));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    rects.forEach(([x, y, w, h], i) => {
      if (!open[i]) ctx.clearRect(x, y, w, h);
      ctx.drawImage(layers.base, x, y, w, h, x, y, w, h);
    });
    // the table's own edge holds the puck in a goal's mouth and the pushers' shadows (only needed near it)
    ctx.save();
    if (!open.every(Boolean)) {
      tableSpace(ctx, dpr);
      roundRect(ctx, 0, 0, W, H, CORNER_R);
      ctx.clip();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    for (const [img, x, y, f, alpha] of items) {
      const w = img.width * f;
      ctx.globalAlpha = alpha;
      if (f === 1) ctx.drawImage(img, x - img.width / 2, y - img.height / 2);
      else ctx.drawImage(img, x - w / 2, y - w / 2, w, w);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    rects.forEach(([x, y, w, h], i) => open[i] || ctx.drawImage(layers.top, x, y, w, h, x, y, w, h));
    layers.drawn = now;
    return true;
  }

  function draw() {
    const canvas = $('#gh-table');
    const ctx = canvas.getContext?.('2d');
    if (!ctx || !game || ctx.isContextLost?.()) return;
    const dpr = canvas.width / Math.max(1, canvas.clientWidth || 1);
    const st = game.st;
    const b = st.mode === 'bol' ? 'bol' : 'b';
    const goalW = speedParams(st.speed, st.snel).goalW;
    const R = puckR(st);
    if (st.snel && !layersFailed && drawLayered(canvas, ctx, dpr, st, b, goalW, R)) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    tableSpace(ctx, dpr);
    drawBase(ctx, goalW, b);
    drawMoving(ctx, st, b, R);
    ctx.restore();
    drawTop(ctx, goalW, b, st);
  }

  function dotOnCanvas(ctx, kind, x, y, on) {
    const c = COLOURS[kind];
    const r = 11;
    ctx.lineWidth = 3.5;
    if (kind === 'b') roundRect(ctx, x - r, y - r, r * 2, r * 2, 4);
    else {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    if (on) {
      ctx.fillStyle = c.fill;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      if (kind === 'a') disc(ctx, x, y, r * 0.38, '#ffffff');
      else if (kind === 'b') ctx.fillRect(x - r * 0.32, y - r * 0.32, r * 0.64, r * 0.64);
    } else {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.dark;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // ---------- the end ----------

  function showEnd() {
    const st = game.st;
    say(`${t(st.mode === 'bol' ? 'glijhockey.endTitleBol' : 'glijhockey.endTitle')} ${scoreLine()}`);
    renderTexts();
    draw();
    if (!onScreen('glijhockey')) return; // left during the last goal: no card over the menu
    if (st.mode === 'bol') {
      // one child: the usual card, Nog een keer and the menu
      shell.showOverlay({
        art: `<span class="gh-ov-dots">${dotsRowSvg('a', st.score.a, st.to)}${dotsRowSvg('bol', st.score.b, st.to)}</span>`,
        title: t('glijhockey.endTitleBol'),
        text: scoreLine(),
        buttons: [
          [t('glijhockey.again'), 'big primary', () => (shell.hideOverlay(), begin(st.mode, st.speed, st.to, newSeed()))],
          [t('glijhockey.toMenu'), 'big secondary', leave],
        ],
      });
      return;
    }
    // two children: one card shown to both sides, each half turned to its player; Nog een keer for both, the menu
    // only through the pause card (nobody leaves by accident for the other)
    const end = $('#gh-end');
    end.textContent = '';
    for (const side of ['b', 'a']) {
      const half = document.createElement('div');
      half.className = 'gh-end-half';
      half.dataset.side = side;
      const h = document.createElement('h3');
      h.className = 'gh-end-title';
      h.textContent = t('glijhockey.endTitle');
      const dots = document.createElement('div');
      dots.className = 'gh-end-dots';
      dots.innerHTML = dotsRowSvg(side, st.score[side], st.to) + dotsRowSvg(side === 'a' ? 'b' : 'a', st.score[side === 'a' ? 'b' : 'a'], st.to);
      const line = document.createElement('p');
      line.className = 'sr-only';
      line.textContent = scoreLine();
      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'btn big primary gh-again';
      again.textContent = t('glijhockey.again');
      again.addEventListener('click', () => {
        tap();
        begin(st.mode, st.speed, st.to, newSeed());
      });
      half.append(h, dots, line, again);
      end.appendChild(half);
    }
    end.hidden = false;
    placeEnd();
    end.querySelector(".gh-end-half[data-side='a'] .gh-again")?.focus({ preventScroll: true });
  }

  /** Each half of the end card over its player's half of the table, turned to face them. */
  function placeEnd() {
    const end = $('#gh-end');
    if (end.hidden) return;
    for (const half of end.children) {
      const side = half.dataset.side;
      const c = toScreen(fit, W / 2, side === 'a' ? MIDLINE + MIDLINE / 2 : MIDLINE / 2);
      const long = W * fit.s * 0.92;
      const short = MIDLINE * fit.s * 0.86;
      half.style.width = `${Math.round(long)}px`;
      half.style.height = `${Math.round(short)}px`;
      half.style.left = `${Math.round(c.x - long / 2)}px`;
      half.style.top = `${Math.round(c.y - short / 2)}px`;
      const turn = fit.rot ? (side === 'a' ? 90 : -90) : side === 'a' ? 0 : 180;
      half.style.transform = turn ? `rotate(${turn}deg)` : '';
    }
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('glijhockey-menu');
    },
    leave,
    pause: () => {
      if (game && onScreen('glijhockey') && !game.paused) pause('pause');
    },
    testHook() {
      return {
        state: () =>
          game && {
            mode: game.st.mode,
            speed: game.st.speed,
            snel: game.st.snel,
            puckR: puckR(game.st),
            to: game.st.to,
            score: { ...game.st.score },
            phase: game.st.phase,
            puck: { ...game.st.puck },
            a: { x: game.st.pushers.a.x, y: game.st.pushers.a.y },
            b: { x: game.st.pushers.b.x, y: game.st.pushers.b.y },
            paused: game.paused,
            why: game.why,
            owners: { ...owners },
            hits: game.st.hits,
            time: game.st.time,
            rot: fit.rot,
            scale: fit.s,
            running: !!raf,
            hint: game.hint,
            end: !$('#gh-end').hidden,
          },
        start: (mode, speed, to, seed = 1) => {
          if (locked({ speed }) || locked({ to })) return false;
          begin(mode, speed, to, seed >>> 0);
          return true;
        },
        /** A point of the table on the page (CSS px). */
        at: (x, y) => {
          const r = stage.getBoundingClientRect();
          const p = toScreen(fit, x, y);
          return [r.left + p.x, r.top + p.y];
        },
        /** The puck put somewhere (for the smoke test: a goal, a puck lying still in front of a pusher). */
        setPuck: (x, y, vx = 0, vy = 0) => {
          if (!game) return false;
          game.st.puck = { x, y, vx, vy };
          game.st.phase = game.st.phase === 'done' ? 'done' : 'play';
          return true;
        },
        setScore: (a, b) => {
          if (!game) return false;
          game.st.score = { a, b };
          renderTexts();
          draw();
          return true;
        },
        /** What a frame costs to draw (ms, the canvas flushed each time), the puck gliding across the table `n` times. */
        drawCost: (n = 60) => {
          if (!game) return -1;
          const ctx = $('#gh-table').getContext('2d');
          const pk = game.st.puck;
          const t0 = performance.now();
          for (let i = 0; i < n; i++) {
            pk.x = 100 + ((i * 37) % 400);
            pk.y = 100 + ((i * 53) % 800);
            game.trail.push([pk.x, pk.y]);
            if (game.trail.length > 6) game.trail.shift();
            draw();
            ctx.getImageData(0, 0, 1, 1);
          }
          return (performance.now() - t0) / n;
        },
        /** With the speeds by age: how many colour values of the table differ from drawing it all afresh (0: the boxes
         *  drawn again each frame left nothing behind). */
        ghosts: () => {
          if (!game) return -1;
          const c = $('#gh-table');
          const ctx = c.getContext('2d');
          const before = ctx.getImageData(0, 0, c.width, c.height).data;
          freeLayers();
          draw();
          const after = ctx.getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < before.length; i++) if (Math.abs(before[i] - after[i]) > 8) n++;
          return n;
        },
        /** The pushers parked at home (no finger), so a test starts from a known place. */
        home: () => {
          if (!game) return false;
          for (const side of ['a', 'b']) {
            const h = homeOf(side);
            Object.assign(game.st.pushers[side], { x: h.x, y: h.y, tx: h.x, ty: h.y, vx: 0, vy: 0 });
          }
          return true;
        },
      };
    },
  };
}
