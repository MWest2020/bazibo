// Flipperkast (Pinball): a pinball table on one canvas, upright, for one child (docs/games/flipperkast.md). The rules and
// the physics are pure (rules.js); this file is the menu, the canvas, the fingers, the keys, the pause and the win card.
//
// Fingers (Pointer Events): a finger on the left half of the screen holds the left flipper up, on the right half the
// right one, for as long as it stays down (two fingers, both flippers). While the ball waits on the spring, the right
// half also pulls the spring: let go and the ball shoots (a quick tap is enough: every launch reaches the field). The
// whole screen is the touch zone, not just the table. A touch the system breaks off (`pointercancel`) only lets go.
//
// The loop runs only while the table is in view with no card over it (never on a card, the menu, in the background);
// the physics steps at a fixed rate (rules.js STEP) whatever the frame rate. The table's still parts are drawn once per
// size into a second canvas; a frame draws that picture, then only what moves or lights.
//
// Saved under games.flipperkast: the stars per age (recordStars: the balls that ran out count as extra tries, never
// time), the last age (`lastAge`) and the how-to cards seen (`howSeen`). A game in hand is kept while the app stays open
// (Verder spelen in the menu); nothing about it is stored or sent.
import { meta } from './meta.js';
import {
  W, H, STEP, AGES, AGE_IDS, TABLES, XL, XR, LANE_X, XC, ARCH, WALL_T, PIVOTS, PLUNGER_TOP, PLUNGER_PULL, LANE_CX, GATE,
  LANE_GUIDE, LANE_Y, BAND, BAND_TOP, FLIP_REST, KICKBACK_Y, cleanAge, litCount, newGame, step, flipperLine,
  archPoints, lowerSide, swimAt, saverOn, helpOn, SPINNERS, SPINNER_Y, fitTable, toScreen, sideOfTouch, KEYS, rng, botInput,
  OUT_GUIDE_X, goalsOf, starsOf as layoutNow, rampPath, GIFT_TIME, archAt, RAMP_ARROW, SKILL_SHOWN, PLUNGER_TOP as SPRING_TOP, bloomFull,
  skillBand, CHARGE_FLY, chargeOpen, BALLS, cleanMode,
} from './rules.js';
import { INK, PALETTES, ageArt, howSvg, keepSvg } from './art.js';
import { roundRect, disc, starShape, wallLine, decorate, bumperArt, flipperArt, starTarget, fishStar, holeArt, ballArt, laneArrow, rowIcon, kickbackLight, saverBridge, spinnerArt, orbitChevron, butterflyArt, satelliteArt, slingArt, slingFace, slideArt, petalArt, skillArt, skillStar, rocketTrail, lowerDetail, chargeRing, chargeGiftArt, skillGauge, GAUGE, chargeRadius, chargeAngles } from './draw.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard, starsHtml } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>';
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const SOUND_GAP = { bumper: 60, wall: 120, flip: 50, sling: 80 }; // ms: a ball rattling between bumpers never turns into a buzz
const AGE_TAG = Object.freeze({ a3: '3-5', a6: '6-7', a8: '8-10' });
const ROW_LEFT = 132;
// the garden's butterfly and space's satellite drift at this height, this far either way of the middle: above the top
// bumper (and its petals), under the round top and the skill shot's zone, clear of every star, lane and the hole
// (its box stays clear of the top flower's, so its wings never draw that flower again)
const FRIEND_Y = 112;
const FRIEND_REACH = 95;
const FRIEND_LAND = 196; // the garden: where the butterfly comes down to on her visit (onto the top flower's upper petals)
/**
 * The box the butterfly or the satellite fits in (wings or panels and all, the satellite turned any way, as it spins
 * when it flies off): its redraws stay small.
 */
const friendBox = (x, y, table) => (table === 'ruimte' ? [x - 42, y - 42, x + 42, y + 42] : [x - 40, y - 28, x + 40, y + 28]);
// the twelve places of the keepsakes (table units): the lower field between the slingshots and over them, clear of the
// slingshots, the inlanes and the flippers' gap
const KEEP_SLOTS = Object.freeze([[205, 700], [299, 700], [228, 756], [276, 756], [190, 642], [314, 642], [252, 808], [178, 774], [326, 774], [222, 814], [282, 814], [252, 712]]);
const ROCKET_BALL = Object.freeze({ ball: '#ffd08f', ballShade: '#f0875a' }); // space's rocket ball: a warm marble of its own
const SIDE_MAP = Object.freeze({ left: (p) => p, right: ([x, y]) => [2 * XC - x, y] });
const TAP_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="#2e2a5a" stroke-width="2.5" stroke-dasharray="4 5"/><circle cx="24" cy="24" r="12" fill="#f5c542" stroke="#2e2a5a" stroke-width="3"/></svg>';
const FADE_STEP = 0.05; // seconds: glows and rings fade in steps (see tick)
const TAP_HOLD = 90; // ms a touch lifts its flipper at least (a quick tap between two frames is never lost)
const FLY = 0.6; // seconds a star that just lit takes to fly up to its place in the row
const HITSTOP = 0.045; // seconds the table holds its breath when a star lights (not with reduced motion)
const CELEBRATE = 2.2; // seconds of shining before the win card, the ball resting in the hole
const GLOW = 0.32; // seconds a bumper or slingshot glows softly after a hit (a fade, never a blink)
const SKILL_ARC = 0.13; // 6-10: half the skill shot's light on the round top (radians): where the gauge's band sends the ball
const TROUGH_X = LANE_CX; // a game of balls: where the first ball still to come waits on the frame's bottom band (the next ones left of it)
const SPARK = 0.3; // seconds a little spark takes from a bumper or spinner to the ring round the hole
const GHOST = 1.1; // seconds the gauge stays, faded, after the spring was let go (where it stopped against the band)
// (as wide as the band's glow for the widest band, 6-7's)
const GAUGE_PAD = (AGES.a6.skill * (GAUGE.y1 - GAUGE.y0)) / 2 + 20;
const GAUGE_BOX = Object.freeze([GAUGE.x - GAUGE_PAD, GAUGE.y0 - 60, GAUGE.x + GAUGE_PAD, GAUGE.y1 + 24]);

export function createFlipperkast(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (age) => meta.isLocked({ age }, owned());
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const hiddenPage = () => document.visibilityState === 'hidden';
  const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const starsOf = () => store.loadProgress(meta.id)?.stars || {};

  // { st (rules), age, rand, paused, glow: { id: seconds }, ring: { star i: seconds }, hint: '', hintFor, bot }
  let game = null;
  let fit = fitTable(1, 1);
  let raf = 0;
  let lastT = 0;
  let acc = 0;
  let bgKey = ''; // the still parts of the table (`still`, a canvas off the screen), drawn once per size and table
  let still = null;
  // the hole drawn once per look (quiet, glowing in each step of its breath, holding the ball) into little canvases off
  // the screen, per size: a ball rolling round the glowing hole in the last shot copies it instead of painting its
  // petals, glow and arrows again every frame
  const holeSprites = new Map();
  let holeSpriteScale = 0;
  let origin = [0, 0]; // where the table's 0, 0 is on the moving canvas (device pixels), for copies on whole pixels
  let box = { x: 0, y: 0, w: 1, h: 1, dpr: 1 }; // where the two canvases sit in the stage (CSS px)
  let under = 0; // CSS px under the table (a tall phone): where the hint line goes
  let narrow = false; // a phone 400 CSS px wide or less: the row of goals is compact (see rowSlots)
  let drawn = null;
  let friendPose = null; // the butterfly's wings or the satellite's tilt when last drawn whole
  let keepMovers = false; // a whole drawing for the tests' comparison keeps the slow movers where they are drawn
  let fullDraws = 0; // frames drawn whole (the speed tool reads it)
  let clipRects = null; // this frame's dirty boxes (table units), or null: everything
  /** Does anything of a thing in this box need drawing this frame? (outside every dirty box: skip it, it is still there) */
  const need = (box) => !clipRects || clipRects.some((r) => box[0] < r[2] && box[2] > r[0] && box[1] < r[3] && box[3] > r[1]);
  const around = (x, y, pad) => [x - pad, y - pad, x + pad, y + pad]; // what the top canvas showed last frame (to redraw only the parts that changed)
  const touches = new Map(); // pointerId -> 'left' | 'right'
  // the keys held: each key's action kept by its code at keydown and let go by its code at keyup (a key whose character
  // changes with Shift, like '/' on some keyboards, never sticks); `keys` answers for the actions held
  const keyCodes = new Map(); // e.code -> 'left' | 'right' | 'pull'
  const keys = {
    has: (k) => [...keyCodes.values()].includes(k),
    get size() {
      return keyCodes.size;
    },
    clear: () => keyCodes.clear(),
  };
  globalThis.addEventListener?.('blur', () => keyCodes.clear());
  const heard = { bumper: 0, wall: 0, flip: 0, sling: 0 };
  const skillTold = new Set(); // the ages whose skill-shot line was shown (once while the app stays open)
  const launchedBefore = new Set(); // the ages a ball was launched on while the app stays open
  const chargeTold = new Set(); // the tables whose ring line was shown (once while the app stays open)
  const frames = [];
  const costs = [];

  shell.unlock.onChange(() => {
    if (onScreen('flipperkast-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'flipperkast-menu') renderMenu();
    if (name === 'flipperkast') {
      layout();
      schedule();
    } else {
      letGo();
      stopLoop();
    }
  });
  shell.onLangChange(() => {
    if (onScreen('flipperkast-menu')) renderMenu();
    if (game) renderTexts();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('flipperkast')) layout();
  });
  document.addEventListener('visibilitychange', () => {
    // the background pauses the game with its card: back in the app, the child chooses to go on
    if (hiddenPage() && game && onScreen('flipperkast') && !game.paused && game.st.phase !== 'done') pause();
    if (hiddenPage()) stopLoop();
    // back in the app with nothing paused (the celebration before the win card): the loop goes on, so the card comes
    else if (game && onScreen('flipperkast') && !game.paused) schedule();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#flipperkast-menu');
    box.textContent = '';
    if (game && game.st.phase !== 'done') {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'flipperkast-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('flipperkast.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('flipperkast');
        pause();
      });
      box.appendChild(cont);
    }
    box.appendChild(menuHead(t('flipperkast.pick')));
    const row = document.createElement('div');
    row.className = 'option-row fk-ages';
    const stars = starsOf();
    const last = store.loadGameOption(meta.id, 'lastAge', null);
    for (const age of AGE_IDS) {
      const isLocked = locked(age);
      const table = t(`flipperkast.table.${AGES[age].table}`);
      const n = stars[age] || 0;
      const card = optionCard({
        art: ageArt(age),
        title: t(`flipperkast.age.${age}`),
        sub: `${table}. ${t(`flipperkast.sub.${age}`)}`,
        locked: isLocked,
        cls: `wide fk-age${!isLocked && age === last ? ' lead' : ''}`,
        label: isLocked ? t('flipperkast.lockedAria', { age: t(`flipperkast.age.${age}`) }) : '',
      });
      // the stars once played: three small shapes, and their count for screen readers; how many times it was finished
      if (!isLocked && n) {
        const text = card.querySelector('.option-text');
        const won = store.loadRandomSolved(meta.id)[age] || 0;
        if (won) {
          const w = document.createElement('span');
          w.className = 'option-age';
          w.textContent = t('flipperkast.wins', { n: won });
          text.appendChild(w);
        }
        card.insertAdjacentHTML('beforeend', starsHtml(n)); // (straight in the card, as in every game: there the shared style makes them small)
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = t('flipperkast.starsAria', { n });
        text.appendChild(sr);
      }
      card.dataset.age = age;
      tagAges(AGE_TAG[age], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        sfx.unlock();
        if (locked(age)) shell.offerUnlock(t('flipperkast.lockedLead'));
        else if (BALLS[age]) startCard(age); // (6-10: how to play, a game of balls or endless)
        else begin(age, newSeed());
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    foldLocked(box);
  }

  $('#flipperkast-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a game ----------

  /** The ball mode last chosen for this age ('endless' unless a game of balls was chosen; kept per table). */
  const modeOf = (age) => cleanMode(age, (store.loadGameOption(meta.id, 'mode', {}) || {})[age]);

  /**
   * 6-10's start card (Mark's playtest of 25 Dec 2026): the table's how-to the first time, then "Hoe wil je spelen?",
   * and the two ways: endless (every ball comes back) or a game of balls. The way last chosen comes first; the choice is
   * kept per table.
   */
  function startCard(age) {
    const a = cleanAge(age);
    const seen = !!seenHow()[a];
    const was = modeOf(a);
    const pick = (mode) => () => {
      const kept = store.loadGameOption(meta.id, 'mode', {});
      // (only a plain object of ages is kept: anything else that came in, a transfer's string say, starts again)
      store.saveGameOption(meta.id, 'mode', { ...(kept && typeof kept === 'object' && !Array.isArray(kept) ? kept : {}), [a]: mode });
      if (!seen) store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [a]: true });
      shell.hideOverlay();
      begin(a, newSeed(), mode);
    };
    const label = (mode) => (mode === 'balls' ? t('flipperkast.mode.balls', { n: BALLS[a] }) : t('flipperkast.mode.endless'));
    const order = was === 'balls' ? ['balls', 'endless'] : ['endless', 'balls'];
    shell.showOverlay({
      art: howSvg(a),
      title: seen ? t('flipperkast.modeAsk') : t('flipperkast.howTitle'),
      speak: true, // (Voorlezen: the speaker button on this card, with its how-to or its question)
      text: seen ? t('flipperkast.mode.text', { n: BALLS[a] }) : `${t(`flipperkast.how.${a}`)} ${t('flipperkast.modeAsk')}`,
      buttons: order.map((mode, i) => [label(mode), i ? 'big secondary' : 'big primary', pick(mode)]),
    });
  }

  function begin(age, seed, mode) {
    const a = cleanAge(age);
    if (locked(a)) {
      shell.offerUnlock(t('flipperkast.lockedLead'));
      return;
    }
    stopLoop();
    letGo();
    keys.clear();
    if (store.loadGameOption(meta.id, 'lastAge', null) !== a) store.saveGameOption(meta.id, 'lastAge', a);
    // the last setup (layout, mirrored or not) per age: the next game takes another layout
    const avoid = game && game.age === a ? game.st.setup : store.loadGameOption(meta.id, 'lastLayout', {})?.[a] ?? -1;
    const won = store.loadRandomSolved(meta.id)[a] || 0;
    const m = cleanMode(a, mode ?? modeOf(a));
    game = { won, st: newGame(a, seed, avoid, won, reduced(), m), mode: m, age: a, rand: rng(seed ^ 0x2c1b3c6d), paused: false, glow: {}, ring: {}, fly: [], parts: [], hint: '', hintFor: 0, idle: 0, bot: null, trail: [], clock: 0, freeze: 0, celebrate: 0, stars: 0, lastBall: { x: 0, y: 0 }, glide: null, back: null, rainbow: null, finaleSoon: false, taps: { left: 0, right: 0 }, launched: false, readySince: 0, cue: '', spin: { left: 0, right: 0 }, spinA: { left: 0, right: 0 }, fly2: { x: XC, y: FRIEND_Y, t: 0, away: 0 }, sling: { left: 0, right: 0 }, gift: null, trail2: [], skillFx: 0, cgift: null, ghost: null, sparks: [], inBand: false };
    sfx.fkTable(game.st.table); // (each table its own sounds)
    store.saveGameOption(meta.id, 'lastLayout', { ...(store.loadGameOption(meta.id, 'lastLayout', {}) || {}), [a]: game.st.setup });
    shell.hideOverlay();
    shell.show('flipperkast');
    renderTexts();
    layout();
    say('');
    // the skill shot's line (6-10, once while the app stays open): on the first ball of a second game, or after a ball ran out
    if (a !== 'a3' && launchedBefore.has(a) && !skillTold.has(a)) {
      skillTold.add(a);
      showHint('flipperkast.hintSkill', 0);
    } else showHint(a === 'a3' ? 'flipperkast.hintLaunch.a3' : 'flipperkast.hintLaunch.more', 0);
    if (!seenHow()[a]) {
      shell.showOverlay({
        art: howSvg(a),
        title: t('flipperkast.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`flipperkast.how.${a}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [a]: true });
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
    shell.hideOverlay();
    shell.show('flipperkast-menu');
  }

  /** The pause card (the pause button, the back button, the background). */
  function pause() {
    if (!game) return;
    game.paused = true;
    // a spring held as the game paused lets go without shooting (going on never launches the ball by itself)
    if (game.st.phase === 'ready') {
      game.st.pulling = false;
      game.st.pull = 0;
    }
    letGo();
    keys.clear();
    stopLoop();
    draw();
    if (!onScreen('flipperkast')) return;
    shell.showOverlay({
      art: `<span class="fk-ov-pause">${PAUSE_SVG}</span>`,
      title: t('flipperkast.pauseTitle'),
      text: t('flipperkast.pauseText'),
      buttons: [
        [t('flipperkast.resume'), 'big primary', resume],
        [t('flipperkast.restart'), 'big secondary', () => (shell.hideOverlay(), begin(game.age, newSeed(), game.mode))],
        [t('flipperkast.toMenu'), 'big secondary', leave],
      ],
    });
  }

  function resume() {
    shell.hideOverlay();
    if (!game) return;
    game.paused = false;
    schedule();
  }

  $('#fk-pause').innerHTML = PAUSE_SVG;
  $('#fk-pause').addEventListener('click', () => {
    tap();
    pause();
  });

  // ---------- the loop ----------

  const running = () => !!game && !game.paused && (game.st.phase !== 'done' || game.celebrate > 0) && onScreen('flipperkast') && !overlayUp() && !hiddenPage();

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
    raf = requestAnimationFrame(frame);
  }

  /** What the child holds now: fingers and keys (or the demo player on the acceptance site). */
  function input() {
    const held = { left: keys.has('left'), right: keys.has('right'), pull: keys.has('pull') };
    for (const side of touches.values()) held[side] = true;
    // a tap so quick that it began and ended between two frames still lifts its flipper for a moment
    const now = performance.now();
    if (game.st.phase !== 'ready') for (const side of ['left', 'right']) if (game.taps[side] > now) held[side] = true; // (not for the spring: it goes at once on letting go)
    if (game.bot) {
      const b = botInput(game.st, game.bot, game.rand, 0.85);
      held.left ||= b.left;
      held.right ||= b.right;
      held.pull ||= b.pull;
    } else if (game.st.phase === 'ready') {
      // while the ball waits on the spring any touch pulls the spring (and only that: no flipper, no tok)
      held.pull ||= held.right || held.left;
      // a tap so quick that it began and ended between two frames still pulls the spring for this one frame, and the
      // ball goes with the tap's power on the next (only a tap that began while the ball waited, so one used up)
      if (!held.pull && !game.st.pulling) {
        for (const side of ['left', 'right']) {
          if (game.taps[side] > now && game.taps[side] - TAP_HOLD >= game.readySince) {
            held.pull = true;
            game.taps[side] = 0;
          }
        }
      }
      held.right = false;
      held.left = false;
    }
    return held;
  }

  function frame(now) {
    raf = 0;
    if (!running()) {
      draw();
      return;
    }
    const t0 = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
    acc += dt;
    lastT = now;
    game.clock += dt;
    let n = 0;
    if (game.freeze > 0) {
      // a star just lit: the table holds its breath a moment
      game.freeze -= dt;
      acc = 0;
    }
    while (acc >= STEP && n < 12 && game.st.phase !== 'done' && game.freeze <= 0) {
      game.lastBall.x = game.st.ball.x;
      game.lastBall.y = game.st.ball.y;
      game.st.calm = reduced(); // (reduced motion, as it is now: the sea's fish stands still)
      handle(step(game.st, input(), game.rand));
      acc -= STEP;
      n++;
    }
    if (n >= 12) acc = 0; // a long stall (a slow phone, a breakpoint): never a rush to catch up
    for (const f of game.fly) f.t += dt;
    stepEffects(dt);
    // the spring's soft ratchet while it is pulled
    // 6-10: a soft note as the gauge's fill enters the band (the cue by ear too)
    const bnd = skillBand(game.st);
    const inBand = !!bnd && game.st.pulling && game.st.pull >= bnd[0] && game.st.pull <= bnd[1];
    if (inBand && !game.inBand) sfx.chargePip(8, 0); // (at once: it is the cue to let go)
    game.inBand = inBand;
    const notch = Math.floor(game.st.pull * 6);
    if (notch > (game.notch || 0)) sfx.fkTick();
    game.notch = notch;
    for (const f of game.fly.filter((x) => x.t >= FLY)) game.ring[`r${f.slot}`] = 0.5; // it lands: its place swells once
    game.fly = game.fly.filter((x) => x.t < FLY);
    if (game.celebrate > 0) {
      game.celebrate -= dt;
      // the bumpers shine one after the other while the stars dance
      const k = Math.floor(game.clock * 6) % TABLES[game.st.table].bumpers.length;
      if (!reduced() && !game.over) game.glow[`b${k}`] = GLOW;
      if (game.celebrate <= 0) {
        game.celebrate = 0;
        draw();
        if (game.over) showOver();
        else showWin();
        return;
      }
    }
    // glows and rings fade in steps of a twentieth of a second (each step redraws their boxes once, not every frame)
    game.fade = (game.fade || 0) + dt;
    if (game.fade >= FADE_STEP) {
      const d = game.fade;
      game.fade = 0;
      for (const k of Object.keys(game.glow)) if ((game.glow[k] -= d) <= 0) delete game.glow[k];
      for (const k of Object.keys(game.ring)) if ((game.ring[k] -= d) <= 0) delete game.ring[k];
    }
    tickHint(dt);
    const b = game.st.ball;
    if (game.st.phase === 'play') {
      game.trail.push([b.x, b.y]);
      if (game.trail.length > 5) game.trail.shift();
    } else game.trail = [];
    // the rocket ball's own short trail (its little flame)
    const x2 = game.st.extra[0];
    if (x2 && !x2.hold) {
      game.trail2.push([x2.ball.x, x2.ball.y]);
      if (game.trail2.length > 4) game.trail2.shift();
    } else game.trail2 = [];
    draw();
    frames.push(now);
    costs.push([now, performance.now() - t0]);
    if (frames.length > 600) frames.splice(0, 300), costs.splice(0, 300);
    if (game.st.phase === 'done' && game.celebrate <= 0) return;
    raf = requestAnimationFrame(frame);
  }

  function handle(events) {
    const now = performance.now();
    const gate = (k) => {
      if (now - heard[k] < SOUND_GAP[k]) return false;
      heard[k] = now;
      return true;
    };
    for (const e of events) {
      if (e.kind === 'flip') {
        game.flips = (game.flips || 0) + 1;
        if (gate('flip')) sfx.flipTok();
      } else if (e.kind === 'launch') {
        game.launched = true;
        game.taps = { left: 0, right: 0 }; // (the tap that launched it lifts no flipper)
        launchedBefore.add(game.age);
        sfx.springGo(e.p);
        // (6-10: the gauge stays a moment, faded, showing where it stopped against the band)
        const band = skillBand(game.st);
        game.ghost = band ? { q: game.st.skillQ, band: [...band], t: 0 } : null;
        if (game.hint.startsWith('flipperkast.hintLaunch') || game.hint === 'flipperkast.hintSkill') showHint('', 0);
        if (game.st.balls === 1 && !game.flipHinted && (game.flips || 0) < 5) {
          game.flipHinted = true;
          showHint('flipperkast.hintFlip', 2.6);
        }
      } else if (e.kind === 'bumper') {
        game.glow[`b${e.i}`] = GLOW;
        const [bx, by, br] = TABLES[game.st.table].bumpers[e.i];
        burst(bx, by, br, 3);
        if (gate('bumper')) sfx.bumperBoing(e.i);
      } else if (e.kind === 'petal') {
        // the garden: a flower bursts into bloom (a ring pops round it once; its box is drawn again)
        sfx.petalGrow(game.st.bloom.filter(Boolean).length);
        game.ring[`o${e.i}`] = 0.45;
      } else if (e.kind === 'bloom') {
        // enough flowers in bloom: the butterfly flies to a dark star with its gift
        game.gift = { x: game.fly2.x, y: game.fly2.y, goal: e.goal || 'stars', i: e.i, t: 0 };
        sfx.chime();
        say(t(e.goal === 'friend' ? 'flipperkast.bloomFriend' : 'flipperkast.bloomGift'));
      } else if (e.kind === 'friendGift') {
        // space: one goal left a long while: the satellite flies to it and lights it
        game.gift = { x: game.fly2.x, y: game.fly2.y, goal: e.goal, i: e.i, t: 0 };
        sfx.chime();
        say(t(game.st.table === 'tuin' ? 'flipperkast.butterflyHelp' : 'flipperkast.satelliteGift'));
      } else if (e.kind === 'friend') {
        // the garden: the butterfly's visit lights its own place in the row
        sfx.starShine(litCount(game.st));
        say(t('flipperkast.friendLit'));
        lit([XC, FRIEND_LAND], slotOf(game.st, 'friend', 0), 'friend');
        sparkle(XC, FRIEND_LAND);
        buzz(14);
      } else if (e.kind === 'charge') {
        // the sea and space: a light more in the ring round the hole (the first time: what fills it, once); a little spark
        // flies from the bumper or spinner to it (none with reduced motion)
        sfx.chargePip(e.n);
        const tbl = TABLES[game.st.table];
        if (!reduced() && game.sparks.length < 8 && (e.x || e.y)) {
          const [hx, hy, hr] = tbl.hole;
          const a = chargeAngles(tbl.charge.need, game.st.table === 'zee')[Math.max(0, e.n - 1)];
          game.sparks.push({ x0: e.x, y0: e.y, x1: hx + Math.cos(a) * chargeRadius(hr), y1: hy + Math.sin(a) * chargeRadius(hr), t: 0, x: e.x, y: e.y });
        }
        if (!chargeTold.has(game.st.table) && !game.hint) {
          chargeTold.add(game.st.table);
          showHint('flipperkast.hintCharge', 3);
        }
      } else if (e.kind === 'chargeGo') {
        // full: the hole sends its gift (a bubble, a shooting star) to a dark goal
        const [hx, hy] = TABLES[game.st.table].hole;
        game.cgift = { x0: hx, y0: hy, x: hx, y: hy, vx: 0, vy: -1, goal: e.goal, i: e.i, t: 0 };
        sfx.chargeGo();
        say(t(`flipperkast.charge.${game.st.table}`));
      } else if (e.kind === 'chargeDone') {
        game.cgift = null;
      } else if (e.kind === 'skillMiss') {
        // 6-10: which way the band was (a line for readers; nothing sad), only after a real hold (a child who just taps
        // is not told every ball)
        // (three times a game at most)
        if (e.way && game.age !== 'a3' && (game.st.skillQ || 0) >= 0.15 && (game.misses = (game.misses || 0) + 1) <= 3) showHint(`flipperkast.skill.${e.way}`, 2);
      } else if (e.kind === 'bloomReset' || e.kind === 'friendDone') {
        game.gift = null;
        // (off it flutters back up to the side away from the ball, the flowers start again; with reduced motion it is
        // back at its place at once, never left on the goal it lit)
        game.fly2.away = 1.2;
        game.fly2.awayX = game.st.ball.x < XC ? XC + FRIEND_REACH : XC - FRIEND_REACH;
        // (the garden: she stays a moment where she landed, wings going, before she flutters off)
        game.fly2.perch = game.st.table === 'tuin' ? 0.7 : 0;
        if (reduced()) Object.assign(game.fly2, { x: XC, y: FRIEND_Y, away: 0 });
      } else if (e.kind === 'skill') {
        // the skill shot: a little sparkle where the zone was, a happy sound, the nearest dark star lights
        const p = archAt(game.age, e.a);
        game.skillAt = p;
        game.ring.q = 0.9;
        sparkle(p.x, p.y);
        sfx.skillShine();
        if (e.i >= 0) say(t('flipperkast.skillLit')); // (3-5, or no star left dark: the sparkle and the sound only)
      } else if (e.kind === 'ramp') {
        sfx.slideWhoosh();
        if (e.first) {
          say(t('flipperkast.rampLit'));
          const [mx, my] = rampPath(game.st.mirror)[0];
          lit([mx, my], slotOf(game.st, 'ramp', e.i), 'ramp');
        }
      } else if (e.kind === 'rampOut') {
        sfx.plink(1);
      } else if (e.kind === 'rocket') {
        // space: the rocket ball shoots up the lane by itself (two balls in play)
        sfx.rocketGo();
        say(t('flipperkast.rocket'));
        // a little flourish at the spring: stars burst up from it (none with reduced motion)
        sparkle(LANE_CX, SPRING_TOP - 30);
        game.ring.u = 0.6;
        showHint(game.st.lit.jackpot.length && !game.st.lit.jackpot[0] ? 'flipperkast.hintJackpot' : 'flipperkast.rocket', 2.8);
      } else if (e.kind === 'extraGone') {
        // one of two balls ran out: it only goes, the other plays on (never "lost")
        sfx.ballHome();
        say(t('flipperkast.oneBall'));
        // the jackpot still dark: the moon sends another rocket ball (it glows to say so)
        if (game.st.lit.jackpot.length && !game.st.lit.jackpot[0]) showHint('flipperkast.hintMoonRocket', 3);
      } else if (e.kind === 'jackpot') {
        sfx.starShine(litCount(game.st));
        say(t('flipperkast.jackpotLit'));
        const [hx, hy] = TABLES[game.st.table].hole;
        lit([hx, hy], slotOf(game.st, 'jackpot', 0), 'jackpot');
      } else if (e.kind === 'clack') {
        if (gate('wall')) sfx.wallTap(0.6);
      } else if (e.kind === 'sling') {
        game.glow[`s${e.side}`] = GLOW;
        game.sling[e.side] = 0.25;
        if (gate('sling')) sfx.slingBoing();
      } else if (e.kind === 'star') {
        if (e.first) {
          game.ring[`t${e.i}`] = 0.9;
          sfx.starShine(litCount(game.st));
          say(t('flipperkast.starLit'));
          lit(starsNow(game.st).list[e.i], e.i);
          buzz(14);
        } else {
          sfx.plink(2 + e.i);
          game.ring[`t${e.i}`] = 0.45; // a lit star hit again: a small shimmer
        }
      } else if (e.kind === 'lane') {
        game.ring[`l${e.i}`] = 0.9;
        sfx.starShine(litCount(game.st));
        say(t('flipperkast.laneLit'));
        const [x0, x1] = TABLES[game.st.table].lanes[e.i];
        lit([(x0 + x1) / 2, LANE_Y], slotOf(game.st, 'lane', e.i), 'lane');
        // the first lane that lights: how the lights move (once a game)
        if (!game.lanesTold && game.st.lit.lanes.some((x) => !x)) {
          game.lanesTold = true;
          showHint('flipperkast.hintLanes', 3);
        }
      } else if (e.kind === 'loop') {
        // a loop over the top: a rainbow along the round top (a goal on the sea and space, a toy in the garden)
        game.rainbow = { t: 0, side: e.side };
        sfx.loopSweep();
        if (e.first) {
          say(t('flipperkast.loopLit'));
          lit([ARCH.cx, ARCH.cy - ARCH.r + 30], slotOf(game.st, 'loop', e.i), 'loop');
        }
      } else if (e.kind === 'spin') {
        game.spin[e.side] = Math.min(40, game.spin[e.side] + e.v / 30);
      } else if (e.kind === 'aim') {
        sfx.helpAim();
      } else if (e.kind === 'boost') {
        sfx.springGo(0.8);
      } else if (e.kind === 'kickbackLit') {
        game.ring.k = 0.6;
      } else if (e.kind === 'flipHit') {
        buzz(6);
        sfx.flipHit();
      } else if (e.kind === 'laneShift') {
        sfx.fkTick();
      } else if (e.kind === 'hole') {
        sfx.holeGulp();
        if (!e.extra) game.glide = { x: game.lastBall.x, y: game.lastBall.y, t: 0 };
      } else if (e.kind === 'pop') {
        sfx.holePop();
      } else if (e.kind === 'kickback') {
        sfx.springGo(0.7);
        game.ring[`k${e.side}`] = 0.5;
      } else if (e.kind === 'finale') {
        game.cgift = null; // (a gift on its way has nothing left to light)
        // the last star lands in the row first, then the hole glows with its line
        game.finaleSoon = true;
        renderTexts();
      } else if (e.kind === 'wall') {
        if (gate('wall')) sfx.wallTap(e.v / 1200);
      } else if (e.kind === 'saved' || e.kind === 'out') {
        if (e.kind === 'saved') sfx.savedBounce();
        else sfx.ballHome();
        game.back = { x: game.lastBall.x, t: 0, saved: e.kind === 'saved' };
        // (a game of balls: how many are left, "Nog 2 ballen!")
        const left = game.st.ballsMax - game.st.lost;
        const key = e.kind === 'saved' ? 'flipperkast.saved' : Number.isFinite(left) ? (left === 1 ? 'flipperkast.ballsLeft1' : 'flipperkast.ballsLeftN') : 'flipperkast.out';
        say(t(key, { n: left }));
        showHint(key, 1.6, { n: left });
      } else if (e.kind === 'ball') {
        game.readySince = performance.now(); // a tap from before the ball arrived does not shoot it
        // the skill shot's line, once (per table, while the app stays open): the child has launched before
        if (game.age !== 'a3' && game.launched && !skillTold.has(game.age)) {
          skillTold.add(game.age);
          showHint('flipperkast.hintSkill', 0);
        } else showHint(game.age === 'a3' ? 'flipperkast.hintLaunch.a3' : 'flipperkast.hintLaunch.more', 0);
      } else if (e.kind === 'over') {
        // a game of balls with none left: a calm moment, then the card (what shines stays shining)
        game.cgift = null;
        game.over = { lit: e.lit, goals: e.goals };
        game.finaleSoon = false;
        showHint('', 0);
        letGo();
        sfx.ballHome();
        say(e.lit ? t('flipperkast.overText', { n: e.lit, all: e.goals }) : t('flipperkast.overNone'));
        game.celebrate = 0.7;
      } else if (e.kind === 'all') {
        game.cgift = null;
        game.finaleSoon = false;
        showHint('', 0);
        letGo();
        sfx.win();
        renderTexts();
        finish(e.stars);
      }
    }
  }

  /** A star or lane just lit: the table holds its breath a moment, the star flies up to its place in the row. */
  function lit(at, slot, kind = 'star') {
    renderTexts();
    if (reduced()) return;
    game.freeze = HITSTOP;
    game.fly.push({ x: at[0], y: at[1], slot, t: 0, kind });
  }

  /** Where the friend's gift flight ends: just over the goal it lights (a lane: whichever is dark now). */
  function giftTo(st, g) {
    if (g.goal === 'friend') return [XC, FRIEND_LAND]; // (the garden: over the top flower)
    if (g.goal === 'stars') {
      const s = starsNow(st).list[g.i >= 0 ? g.i : st.lit.stars.findIndex((x) => !x)];
      return s ? [s[0], s[1] - 34] : [XC, 300];
    }
    if (g.goal === 'lanes') {
      const k = Math.max(0, st.lit.lanes.findIndex((x) => !x));
      const [x0, x1] = TABLES[st.table].lanes[k];
      return [(x0 + x1) / 2, LANE_Y - 34];
    }
    const [hx, hy] = TABLES[st.table].hole;
    if (g.goal === 'jackpot') return [hx, hy - 46];
    return [ARCH.cx, ARCH.cy - ARCH.r + 70]; // a loop: the top of the round top
  }

  /** Where the hole's gift flies to: the goal itself (a star where it is now, a lane that is still dark). */
  function chargeTo(st, g) {
    if (g.goal === 'lanes') {
      const k = st.lit.lanes[g.i] === false ? g.i : Math.max(0, st.lit.lanes.findIndex((x) => !x));
      const [x0, x1] = TABLES[st.table].lanes[k];
      return [(x0 + x1) / 2, LANE_Y];
    }
    const list = starsNow(st).list;
    const s2 = list[g.i >= 0 && !st.lit.stars[g.i] ? g.i : Math.max(0, st.lit.stars.findIndex((x) => !x))];
    return s2 ? [s2[0], s2[1]] : TABLES[st.table].hole;
  }

  /** Where a goal sits in the row: stars, lanes (filled from the left), loops, slides, the jackpot, then the hole. */
  function slotOf(st, kind, i) {
    const l = st.lit;
    let n;
    if (kind === 'star') n = i;
    else if (kind === 'lane') n = l.stars.length + l.lanes.filter(Boolean).length - 1;
    else if (kind === 'loop') n = l.stars.length + l.lanes.length + i;
    else if (kind === 'ramp') n = l.stars.length + l.lanes.length + l.loops.length + i;
    else if (kind === 'friend') n = l.stars.length + l.lanes.length + l.loops.length + l.ramps.length + l.jackpot.length;
    else n = l.stars.length + l.lanes.length + l.loops.length + l.ramps.length; // the jackpot
    return rowKinds(st).findIndex((sl) => sl.from <= n && n < sl.from + sl.count);
  }

  /** The skill shot's sparkle: a few little stars from where the zone was (none with reduced motion). */
  function sparkle(x, y) {
    if (reduced()) return;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + game.rand() * 0.4;
      const v = 160 + game.rand() * 140;
      game.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.8, max: 0.8, kind: 'star' });
    }
  }

  /** A few soft bits flying off a bumper (petals, bubbles, stardust); none with reduced motion. */
  function burst(x, y, r, n) {
    if (reduced() || game.parts.length > 40) return;
    for (let k = 0; k < n; k++) {
      const a = game.rand() * Math.PI * 2;
      const v = 120 + game.rand() * 120;
      game.parts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5, max: 0.5, kind: 'bit' });
    }
  }

  /** The win: a fountain of little stars out of the hole. */
  function fountain() {
    if (reduced()) return;
    const [hx, hy] = TABLES[game.st.table].hole;
    for (let k = 0; k < 18; k++) {
      const a = -Math.PI / 2 + (game.rand() - 0.5) * 1.6;
      const v = 380 + game.rand() * 320;
      game.parts.push({ x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.6, max: 1.6, kind: 'star' });
    }
  }

  /** A very short buzz where the device has one, only while the sound is on (a parent's sound setting). */
  function buzz(ms) {
    if (sfx.isMuted() || reduced()) return;
    try {
      globalThis.navigator?.vibrate?.(ms);
    } catch {
      // no vibration here
    }
  }

  /** Effects that run on the frame clock (not the physics): bits, the rainbow, the ball gliding into the hole or back. */
  function stepEffects(dt) {
    for (const q of game.parts) {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy += 700 * dt;
      q.life -= dt;
    }
    game.parts = game.parts.filter((q) => q.life > 0);
    if (game.rainbow && (game.rainbow.t += dt) > 1.1) game.rainbow = null;
    for (const side of ['left', 'right']) {
      const before = Math.floor(game.spinA[side] / Math.PI);
      game.spinA[side] += game.spin[side] * dt;
      if (Math.floor(game.spinA[side] / Math.PI) !== before && game.spin[side] > 2) sfx.fkTick();
      game.spin[side] = game.spin[side] < 0.3 ? 0 : game.spin[side] * Math.exp(-1.6 * dt);
      game.sling[side] = Math.max(0, game.sling[side] - dt);
    }
    // the friend's gift: the garden's butterfly flies to the dark star it lights, space's satellite to the last goal (in
    // an arc; with reduced motion it is there at once)
    if (game.gift) {
      const g = game.gift;
      g.t += dt;
      const to = giftTo(game.st, g);
      const k = reduced() ? 1 : Math.min(1, g.t / GIFT_TIME);
      const e = k * k * (3 - 2 * k);
      game.fly2.x = g.x + (to[0] - g.x) * e;
      // (the arc of its flight stays under the round top, wings and all: a gift to the loop flies along it, not over it)
      const fx = game.fly2.x - ARCH.cx;
      const inside = ARCH.cy - Math.sqrt(Math.max(0, (ARCH.r - 40) ** 2 - fx * fx));
      game.fly2.y = Math.max(Math.min(inside + 28, g.y), g.y + (to[1] - g.y) * e - Math.sin(k * Math.PI) * 70); // (never a jump down from where it was)
      game.fly2.t += dt;
    } else if ((game.st.table === 'tuin' || game.st.table === 'ruimte') && !reduced()) {
      // the butterfly and the satellite drift slowly to and fro high over the field, above the top bumper and under the
      // round top: never over a star, a lane or the hole (they come down only with a gift). A ball that comes near sends
      // the friend off to the other side a while.
      const f = game.fly2;
      f.t += dt;
      // (the garden: after her landing she perches a moment, wings going, then flutters off)
      if (f.perch > 0) f.perch -= dt;
      const perched = f.perch > 0;
      if (!perched) f.away = Math.max(0, f.away - dt);
      const b = game.st.ball;
      if (perched) {
        // stays where she landed
      } else if (!f.away && game.st.phase === 'play' && Math.hypot(b.x - f.x, b.y - f.y) < 70) {
        f.away = 1.6;
        f.awayX = b.x < f.x ? XC + FRIEND_REACH : XC - FRIEND_REACH;
        sfx.plink(5);
        burst(f.x, f.y, 10, 4);
      }
      const tx = f.away && Number.isFinite(f.awayX) ? f.awayX : XC + FRIEND_REACH * Math.sin(f.t * 0.35);
      const ty = FRIEND_Y + 8 * Math.sin(f.t * (game.st.table === 'ruimte' ? 0.7 : 0.9));
      if (!perched) {
        f.x += (tx - f.x) * Math.min(1, dt * (f.away ? 3 : 1.2));
        f.y += (ty - f.y) * Math.min(1, dt * (f.away ? 3 : 1.2));
      }
    }
    // the little sparks from a bumper or spinner to the ring's new light
    for (const q of game.sparks) {
      q.t += dt;
      const k = Math.min(1, q.t / SPARK);
      q.x = q.x0 + (q.x1 - q.x0) * k;
      q.y = q.y0 + (q.y1 - q.y0) * k - Math.sin(k * Math.PI) * 24;
    }
    game.sparks = game.sparks.filter((q) => q.t < SPARK);
    // the hole's gift on its way (the sea's bubble, space's shooting star): out of the hole and over to its goal
    if (game.cgift) {
      const g = game.cgift;
      g.t += dt;
      const k = Math.min(1, g.t / CHARGE_FLY);
      const e = k * k * (3 - 2 * k);
      const [tx, ty] = chargeTo(game.st, g);
      const x = g.x0 + (tx - g.x0) * e;
      const y = g.y0 + (ty - g.y0) * e - Math.sin(k * Math.PI) * 50;
      g.vx = x - g.x;
      g.vy = y - g.y;
      g.x = x;
      g.y = y;
    }
    if (game.ghost && (game.ghost.t += dt) > GHOST) game.ghost = null;
    if (game.glide && (game.glide.t += dt) > 0.15) game.glide = null;
    if (game.back && ((game.back.t += dt) > (game.back.saved ? 0.5 : 0.9) || game.st.phase !== 'out')) game.back = null;
    // the last shot: its line once the last star has landed in the row
    if (game.finaleSoon && !game.fly.length && game.st.phase !== 'done') {
      game.finaleSoon = false;
      sfx.chime();
      game.ring[`r${rowSlots(game.st).length - 1}`] = 0.5;
      const key = `flipperkast.finale.${game.st.table}`;
      say(t(key));
      showHint(key, 3.2);
    }
    cue();
  }

  /**
   * For children who do not read yet: soft tap rings at the bottom of each half of the screen, where a finger goes (both
   * halves while the first ball waits on the spring, and when the hint says to tap left or right). Off the field.
   */
  function cue() {
    const st = game.st;
    let want = '';
    if (st.phase === 'ready' && !st.pulling && st.balls === 1 && !game.launched) want = 'launch';
    else if (game.hint === 'flipperkast.hintFlip' || game.resting > 3) want = 'flip'; // also, without words, a ball resting a while
    if (want === game.cue) return;
    game.cue = want;
    const box = $('#fk-cue');
    box.textContent = '';
    box.hidden = !want;
    stage.classList.toggle('fk-cueing', !!want);
    if (!want) return;
    const r = stage.getBoundingClientRect();
    // under the table where there is room, else at the bottom of the screen, a quarter in from each side
    const bottom = fit.y + (H + BAND) * fit.s;
    const y = under >= 56 ? bottom + under / 2 : r.height - 40;
    for (const side of ['left', 'right']) {
      const h = document.createElement('span');
      h.className = `fk-tap fk-tap-${side}`;
      h.innerHTML = TAP_SVG;
      // beside the table's lower corners where there is room, else a little in from each screen edge
      const sideRoom = (r.width - (W + 2 * BAND) * fit.s) / 2;
      const fx = sideRoom >= 170 ? (side === 'left' ? fit.x - BAND * fit.s - 70 : fit.x + (W + BAND) * fit.s + 70) : side === 'left' ? r.width * 0.15 : r.width * 0.85;
      const fy = sideRoom >= 170 ? fit.y + 900 * fit.s : y;
      h.style.left = `${Math.round(fx)}px`;
      h.style.top = `${Math.round(fy)}px`;
      box.appendChild(h);
    }
  }

  // ---------- hints: one short line off the table's field ----------

  function showHint(key, seconds, params) {
    if (!game) return;
    game.hint = key;
    game.hintParams = params; // (a number in the line: "Nog 2 ballen!")
    game.hintFor = seconds; // 0: until something makes it go
    const el = $('#fk-hint');
    el.textContent = key ? t(key, params) : '';
    el.hidden = !key;
    placeHint();
  }

  function tickHint(dt) {
    {
      // a ball resting on a flipper (or in the V) a while, whatever the fingers do: the tap marks come back, no words
      const st0 = game.st;
      if (st0.phase === 'play' && st0.onFlipper && Math.hypot(st0.ball.vx, st0.ball.vy) < 30) game.resting = (game.resting || 0) + dt;
      else game.resting = 0;
    }
    if (!game.hint) {
      // a ball lying on a flipper a while: the child may not know what to do
      const st = game.st;
      if (st.phase === 'play' && (game.flips || 0) < 5 && st.onFlipper && Math.hypot(st.ball.vx, st.ball.vy) < 30 && !touches.size && !keys.size) {
        game.idle += dt;
        if (game.idle > 2.5) {
          showHint('flipperkast.hintFlip', 2.4);
          game.idle = 0;
        }
      } else game.idle = 0;
      return;
    }
    if (game.hintFor > 0 && (game.hintFor -= dt) <= 0) showHint('', 0);
  }

  function placeHint() {
    const el = $('#fk-hint');
    if (el.hidden || !game) return;
    // under the table where there is room (a tall phone), else over the row of goals in the frame's top band: never on
    // the field, never over the flippers
    const r = stage.getBoundingClientRect();
    const side = (r.width - (W + 2 * BAND) * fit.s) / 2; // a wide screen: the room beside the table
    let p;
    const tab = under < 56 && side >= 200;
    el.classList.toggle('fk-hint-tab', tab);
    if (under >= 56) p = toScreen(fit, W / 2, H + BAND + under / fit.s / 2);
    else if (tab) {
      // a wide screen: a tab of the table's own frame sticking out of its right side, over the right tap ring (where
      // the cue sits), so the line belongs to the table (it starts on the frame's edge, in the frame's paper and ink)
      p = toScreen(fit, W + BAND, 900);
      p.x -= Math.max(2, 3 * fit.s);
      p.y -= 96;
      const P = PALETTES[game.st.table];
      el.style.maxWidth = `${Math.round(Math.min(side - 24, 260))}px`;
      el.style.background = P.frame;
      el.style.color = INK;
      el.style.borderWidth = `${Math.max(2, 3 * fit.s).toFixed(1)}px`; // (as thick as the frame's own ink line)
    } else p = toScreen(fit, W / 2 + 40, -BAND_TOP / 2);
    if (!tab) for (const k of ['maxWidth', 'background', 'color', 'borderWidth']) el.style[k] = '';
    el.style.left = `${Math.round(p.x)}px`;
    el.style.top = `${Math.round(p.y)}px`;
  }

  // ---------- fingers and keys ----------

  const stage = $('#fk-stage');

  function letGo() {
    for (const id of touches.keys()) {
      try {
        stage.releasePointerCapture(id);
      } catch {
        // already let go
      }
    }
    touches.clear();
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (!game || !onScreen('flipperkast') || overlayUp()) return;
    e.preventDefault();
    if (game.paused) {
      pause(); // the card was closed some other way: it comes back, nothing moves
      return;
    }
    if (game.st.phase === 'done') {
      if (game.celebrate > 0) schedule(); // (the celebration stopped by a card or the background: on to the win card)
      return;
    }
    sfx.unlock();
    const r = stage.getBoundingClientRect();
    const side = sideOfTouch(r.width, e.clientX - r.left);
    touches.set(e.pointerId, side);
    game.taps[side] = performance.now() + TAP_HOLD;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      // not every engine captures a touch
    }
    schedule();
  });
  const up = (e) => {
    touches.delete(e.pointerId);
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('lostpointercapture', up);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  const keyOf = (e) => KEYS[e.code === 'ShiftLeft' || e.code === 'ShiftRight' ? e.code : e.key.length === 1 ? e.key.toLowerCase() : e.key];
  document.addEventListener('keydown', (e) => {
    if (!game || !onScreen('flipperkast') || overlayUp() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (!game.paused && game.st.phase !== 'done') pause();
      return;
    }
    const k = keyOf(e);
    if (game.st.phase === 'done' && game.celebrate > 0) schedule(); // (see pointerdown)
    if (!k || game.paused || game.st.phase === 'done') return;
    if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return; // the pause button keeps its keys
    e.preventDefault();
    sfx.unlock();
    keyCodes.set(e.code || e.key, k);
    schedule();
  });
  document.addEventListener('keyup', (e) => {
    keyCodes.delete(e.code || e.key);
  });

  // ---------- drawing ----------

  function layout() {
    if (!game) return;
    const r = stage.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    // a little margin round the table; and where the screen has no room beside it, a strip under it for the hint line
    const margin = 8;
    if (narrow !== (r.width <= 400)) game.fly = []; // (the row's places change: a goal on its way lands at once)
    narrow = r.width <= 400;
    fit = fitTable(r.width - 2 * margin, r.height - 2 * margin);
    const sideRoom = (r.width - (W + 2 * BAND) * fit.s) / 2;
    if (sideRoom < 200 && r.height - (H + BAND + BAND_TOP) * fit.s - 2 * margin < 76) fit = fitTable(r.width - 2 * margin, r.height - 2 * margin - 76);
    fit.x += margin;
    fit.y += margin;
    // on a tall screen the table sits near the top and the room under it holds the hint line, off the field
    const spare = r.height - 2 * margin - (H + BAND + BAND_TOP) * fit.s;
    if (spare > 0) fit.y = margin + BAND_TOP * fit.s + Math.min(spare, 10);
    under = spare - Math.min(Math.max(spare, 0), 10);
    // two canvases of the same size: the still table underneath (drawn once per size), what moves on top; at most 2
    // device pixels per CSS pixel (a third costs a slow phone more than it shows)
    // device pixels per CSS pixel (a third costs a slow phone more than it shows); both only as big as the table with
    // its frame, not the whole screen (the whole screen stays the touch zone)
    // and at most about 1.2 million pixels each (a slow tablet copies the moving one to the screen every frame)
    const tw = (W + 2 * BAND) * fit.s;
    const th = (H + BAND + BAND_TOP) * fit.s;
    const dpr = Math.max(1, Math.min(2, globalThis.devicePixelRatio || 1, Math.sqrt(1.2e6 / Math.max(1, tw * th))));
    box = { x: Math.floor(fit.x - BAND * fit.s), y: Math.floor(fit.y - BAND_TOP * fit.s) };
    box.w = Math.ceil(fit.x + (W + BAND) * fit.s) - box.x;
    box.h = Math.ceil(fit.y + (H + BAND) * fit.s) - box.y;
    box.dpr = dpr;
    // one canvas on the screen (two stacked ones cost a slow phone a frame now and then: the system copies and blends
    // both every frame); the still table is a canvas off the screen, copied into each box that is drawn again
    still ||= document.createElement('canvas');
    for (const canvas of [still, $('#fk-table')]) {
      canvas.width = Math.round(box.w * dpr);
      canvas.height = Math.round(box.h * dpr);
      canvas.style.left = `${box.x}px`;
      canvas.style.top = `${box.y}px`;
      canvas.style.width = `${box.w}px`;
      canvas.style.height = `${box.h}px`;
    }
    bgKey = '';
    drawn = null;
    // the pause button in the frame's top left corner, wholly on the screen
    // the pause button inside the frame's top band, in its left corner
    const pb = $('#fk-pause');
    const half = (pb.offsetWidth || 48) / 2;
    const at = toScreen(fit, -BAND, -BAND_TOP / 2);
    pb.style.left = `${Math.round(Math.max(half + 2, at.x + 34 + half))}px`;
    pb.style.top = `${Math.round(Math.max(half + 2, at.y + 4))}px`;
    placeHint();
    draw();
  }

  function renderTexts() {
    if (!game) return;
    $('#fk-table').setAttribute('aria-label', t('flipperkast.board', { n: litCount(game.st), all: goalsOf(game.st) }));
    $('#fk-pause').setAttribute('aria-label', t('flipperkast.pauseBtn'));
    $('#screen-flipperkast').dataset.table = game.st.table;
    if (game.hint) $('#fk-hint').textContent = t(game.hint, game.hintParams);
  }

  /** What a screen reader hears (a star that lights, a ball that comes back). */
  function say(text) {
    $('#fk-say').textContent = text;
  }

  /** The table's still parts in table units (into the background canvas). */
  function drawStill(ctx) {
    const st = game.st;
    const P = PALETTES[st.table];
    const cfg = AGES[st.age];
    const low = lowerSide(cfg.outlanes);
    const sides = [['left', (p) => p], ['right', ([x, y]) => [2 * XC - x, y]]];
    const RB = 24; // the field's round bottom corners
    const trace = (pts, dx = 0, dy = 0) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
    };
    // a wall's soft shadow on the field, a little down and to the right
    const shadow = (pts, t2 = WALL_T) => {
      trace(pts, 3, 6);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(46,42,90,0.12)';
      ctx.lineWidth = t2 * 2 + 5;
      ctx.stroke();
    };
    // the cabinet: a rounded frame round everything, the top band for the row of stars
    roundRect(ctx, -BAND, -BAND_TOP, W + BAND * 2, H + BAND + BAND_TOP, 46);
    ctx.fillStyle = P.frame;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // the rail round the field: the arch on top, straight down the sides, round corners at the bottom
    const corner = (cx, cy, a0) => Array.from({ length: 7 }, (_, i) => [cx + RB * Math.cos(a0 + (i * Math.PI) / 12), cy + RB * Math.sin(a0 + (i * Math.PI) / 12)]);
    const loop = [...archPoints(40), ...corner(XR - RB, H - RB, 0), ...corner(XL + RB, H - RB, Math.PI / 2), [XL, ARCH.cy]];
    const laneWall = [[LANE_X, H - WALL_T - 2], [LANE_X, GATE.b[1]]]; // (ends inside the bottom rail, no cap past it)
    const outer = sides.map(([, m]) => low.outer.map(m)); // each inlane's outer wall (the slope, or 8-10's guide)
    const guides = [...new Set(TABLES[st.table].lanes.flat())].map((x) => [[x, LANE_GUIDE.y0], [x, LANE_GUIDE.y1]]);
    ctx.save();
    trace(loop);
    ctx.fillStyle = P.field;
    ctx.fill();
    ctx.clip();
    decorate(ctx, st.table, P);
    // the shooter lane, a little deeper, from the gate down
    trace([GATE.b, GATE.a, [XR, H + 10], [LANE_X, H + 10]]);
    ctx.fillStyle = P.lane;
    ctx.fill();
    // the drain between the flippers (with open outlanes: under them too): a quiet gutter the ball rolls out into
    const gutter = (x0, x1) => {
      ctx.beginPath();
      ctx.moveTo(x0, 950);
      ctx.quadraticCurveTo((x0 + x1) / 2, 950 + (x1 - x0) * 0.14, x1, 950);
      ctx.lineTo(x1, H + 10);
      ctx.lineTo(x0, H + 10);
      ctx.closePath();
      ctx.fillStyle = P.drain;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    };
    gutter(PIVOTS.left.x, PIVOTS.right.x);
    if (cfg.outlanes) {
      gutter(XL, PIVOTS.left.x);
      gutter(PIVOTS.right.x, LANE_X);
    } else {
      // the lower corners (the aprons), closed below the inlanes' slopes down to the bottom
      sides.forEach(([side], k) => {
        const piv = PIVOTS[side];
        trace([...outer[k], [piv.x, piv.y], [piv.x, H + 10], [side === 'left' ? XL : LANE_X, H + 10]]);
        ctx.closePath();
        ctx.fillStyle = P.apron;
        ctx.fill();
      });
    }
    // the lower part's own calm detail (grass and pebbles, sand and seaweed, far-away planets), around the keepsakes
    lowerDetail(ctx, st.table, P, KEEP_SLOTS.slice(0, Math.min(12, game.won)));
    keepsakes(ctx, st.table, P, game.won); // (over the detail: a keepsake is never covered)
    // the walls' soft shadows on the field
    shadow(loop);
    shadow(laneWall);
    outer.forEach((pts) => shadow(pts));
    guides.forEach((pts) => shadow(pts, LANE_GUIDE.t));
    ctx.restore();
    // each side: the drain wall under the pivot, the inlane's outer wall down to the flipper, the slingshot inside it
    sides.forEach(([side, m], k) => {
      const piv = PIVOTS[side];
      wallLine(ctx, [[piv.x, piv.y], [piv.x, H - WALL_T - 2]], P.wall);
      wallLine(ctx, outer[k], P.wall);
      const [a, b, c] = low.sling.map(m);
      slingArt(ctx, P, a, b, c);
      for (const [x, y, r] of low.posts) disc(ctx, m([x, y])[0], y, r + 1, P.wall, INK, 3.5);
    });
    // the rail round the field, the lane's wall with the little posts the gate hangs between
    wallLine(ctx, loop, P.wall);
    wallLine(ctx, laneWall, P.wall);
    disc(ctx, GATE.b[0], GATE.b[1], 9, P.wall, INK, 3.5);
    disc(ctx, GATE.a[0], GATE.a[1], 9, P.wall, INK, 3.5);
    // the lanes' guides (space)
    guides.forEach((pts) => wallLine(ctx, pts, P.wall, LANE_GUIDE.t));
    // the flippers' pivots sit on little round posts
    for (const [side] of sides) disc(ctx, PIVOTS[side].x, PIVOTS[side].y, cfg.flipR[0] + 4, P.wall, INK, 3);
  }

  function draw() {
    const canvas = $('#fk-table');
    const ctx = canvas.getContext?.('2d');
    if (!ctx || !game) return;
    const st = game.st;
    const P = PALETTES[st.table];
    const cfg = AGES[st.age];
    const dpr = box.dpr;
    const k = dpr * fit.s;
    const ox = dpr * (fit.x - box.x);
    const oy = dpr * (fit.y - box.y);
    // the still picture on the canvas underneath, made once per size and table
    const key = `${canvas.width}x${canvas.height}:${st.table}:${st.age}:${fit.s}:${game.won}`;
    if (bgKey !== key) {
      const bg = still;
      const b = bg.getContext('2d');
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.clearRect(0, 0, bg.width, bg.height);
      b.setTransform(k, 0, 0, k, ox, oy);
      drawStill(b);
      bgKey = key;
      drawn = null;
    }
    // only the parts that changed since the last frame are cleared and drawn again (clipped): a slow phone rasters a
    // few small boxes round the ball and the flippers, not the whole table
    const now = snapshot();
    const rects = dirty(drawn, now);
    if (rects[0] === 'all') fullDraws++;
    drawn = now;
    if (!rects.length) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // each box in whole device pixels, inside the canvas; only those pixels are cleared and copied from the still table
    // (one clear of the whole canvas under a clip of many boxes costs a slow phone every pixel, every frame)
    const boxes = rects[0] === 'all'
      ? [[0, 0, canvas.width, canvas.height]]
      : rects.map(([x0, y0, x1, y1]) => {
        const bx = Math.max(0, Math.floor(ox + x0 * k));
        const by = Math.max(0, Math.floor(oy + y0 * k));
        return [bx, by, Math.min(canvas.width, Math.ceil(ox + x1 * k) + 2) - bx, Math.min(canvas.height, Math.ceil(oy + y1 * k) + 2) - by];
      }).filter(([, , w, h]) => w > 0 && h > 0);
    if (rects[0] !== 'all') {
      ctx.beginPath();
      for (const [bx, by, bw, bh] of boxes) ctx.rect(bx, by, bw, bh);
      ctx.clip();
    }
    for (const [bx, by, bw, bh] of boxes) {
      ctx.clearRect(bx, by, bw, bh);
      ctx.drawImage(still, bx, by, bw, bh, bx, by, bw, bh);
    }
    ctx.setTransform(k, 0, 0, k, ox, oy);
    origin = [ox, oy];
    clipRects = rects[0] === 'all' ? null : rects;
    drawMoving(ctx, st, P, cfg);
    clipRects = null;
    ctx.restore();
  }

  /** What the top canvas shows now, in a few numbers (compared with the last frame's by `dirty`). */
  function snapshot() {
    const st = game.st;
    const cfg = AGES[st.age];
    const b = st.ball;
    const ballBox = st.phase === 'out' ? null : boxAround([[b.x, b.y], ...game.trail], cfg.R + 10);
    const flips = {};
    for (const side of ['left', 'right']) {
      const L = flipperLine(st.age, side, st.flippers[side].a);
      flips[side] = { a: st.flippers[side].a, up: st.flippers[side].up, box: boxAround([[L.p.x, L.p.y], [L.q.x, L.q.y]], L.r0 + 8) };
    }
    const glows = Object.entries(game.glow).concat(Object.entries(game.ring)).map(([k, v]) => `${k}:${v}`);
    const now = starsNow(st);
    const fishBox = now.fish >= 0 ? boxAround([now.list[now.fish]], now.list[now.fish][2] * 1.7 + 12) : null;
    // the rocket ball (space), with its little flame
    const extraBoxes = st.extra.map((e, k) => boxAround([[e.ball.x, e.ball.y], ...(k ? [] : game.trail2)], cfg.R * 3 + 8));
    const zone = skillZone(st);
    return {
      ballBox, flips, fishBox, fishDir: now.fish >= 0 ? now.dir : 0, extraBoxes, moon: moonCue(st), bloom: st.bloom.join(), skill: zone ? zone.key : '', skillBox: zone ? zone.box : null, skillStar: zone ? zone.star : null,
      pull: st.pull, gate: gateShut(st), phase: st.phase, lit: litCount(st), lanes: st.lit.lanes.join(), finale: st.finale,
      kick: `${st.kickback.left}${st.kickback.right}`, saver: st.phase === 'play' && saverOn(st), glows, calm: reduced(),
      fly: game.fly.map((f) => flyAt(f, st)),
      spinA: { ...game.spinA },
      sling: { ...game.sling },
      pose: poseNow(st),
      bfly: st.table === 'tuin' || st.table === 'ruimte' ? friendBox(game.fly2.x, game.fly2.y, st.table) : null,
      parts: game.parts.map((q) => around(q.x, q.y, 16)),
      rainbow: game.rainbow ? Math.ceil((game.rainbow.t / 1.1) * 6) : 0, // (it fades in six steps: a big box, drawn six times)
      glide: !!game.glide,
      back: game.back ? around(game.back.x + (LANE_CX - game.back.x) * Math.min(1, game.back.t / (game.back.saved ? 0.5 : 0.9)), H - cfg.R * 0.6, cfg.R + 8) : null,
      saverPulse: st.phase === 'play' && saverOn(st) && st.age !== 'a3' && Math.max(AGES[st.age].saver - (st.time - st.launchedAt), st.saverBonus - st.time) < 1.5,
      help: helpOn(st),
      charge: `${st.charge}:${!!st.chargeGift}`,
      cgift: game.cgift && !reduced() ? around(game.cgift.x, game.cgift.y, 44) : null,
      sparks: game.sparks.map((q) => around(q.x, q.y, 16)),
      ghost: game.ghost ? Math.ceil((game.ghost.t / GHOST) * 5) : 0,
      gold: bloomFull(st) || (st.table === 'tuin' && game.fly2.perch > 0),
      wave: breath(),
      hwave: breath(2),
    };
  }

  /** The butterfly's wings (open 0.5..1) or the satellite's tilt, in steps (each step draws it again). */
  function poseNow(st) {
    const calm = reduced();
    if (st.table === 'tuin') return calm ? 1 : Math.round((0.5 + 0.5 * Math.abs(Math.sin(game.clock * (game.fly2.away ? 14 : 5)))) * 6) / 6;
    if (st.table === 'ruimte') return calm ? 0 : Math.round((Math.sin(game.clock * 0.6) * 0.3 + (game.fly2.away ? game.clock * 4 : 0)) * 12) / 12;
    return 0;
  }

  /** Where a star flying up to its place in the row is now. */
  function flyPos(f, sl) {
    const k = Math.min(1, f.t / FLY);
    const e = 1 - (1 - k) * (1 - k);
    // (its little arc up never takes it above the frame's top band: a loop's icon starts high on the round top)
    return { x: f.x + (sl.x - f.x) * e, y: Math.max(-BAND_TOP + 30, f.y + (sl.y - f.y) * e - Math.sin(k * Math.PI) * 60) };
  }

  function flyAt(f, st) {
    const sl = rowSlots(st)[f.slot];
    if (!sl) return [0, -BAND_TOP, W, 0];
    const { x, y } = flyPos(f, sl);
    return around(x, y, 34);
  }

  function boxAround(pts, pad) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x - pad);
      y0 = Math.min(y0, y - pad);
      x1 = Math.max(x1, x + pad);
      y1 = Math.max(y1, y + pad);
    }
    return [x0, y0, x1, y1];
  }

  /** Space's jackpot replays: 2 while two balls are in play (the moon is the target), 1 while the moon would send the rocket ball again, else 0. */
  const moonCue = (st) => (!st.lit.jackpot.length || st.lit.jackpot[0] ? 0 : st.extra.length ? 2 : st.rocket ? 1 : 0);

  /** Is the lane's gate drawn shut (every ball in play is out on the field; the rocket ball still in the lane: open)? */
  const gateShut = (st) => st.gate && st.extra.every((e) => e.gate);

  /**
   * The skill shot's zone as it shows now (while the ball waits on the spring and rides the round top), or null:
   * { a0, a1, rr, key, box (the whole band), star (its little star's box) }.
   */
  function skillZone(st) {
    // (3-5: no light on the round top; every launch only sparkles where it leaves it)
    if (!st.skill || !st.skill.band || !(st.phase === 'ready' || (st.phase === 'play' && st.riding))) return null;
    const { a } = st.skill;
    // (3-5's zone takes every launch: only its middle is drawn; 6-10: a light where the gauge's band sends the ball)
    const w = st.skill.band ? SKILL_ARC : Math.min(st.skill.w, SKILL_SHOWN);
    const rr = ARCH.r - WALL_T - AGES[st.age].R;
    const pts = Array.from({ length: 9 }, (_, k) => {
      const q = a - w + (2 * w * k) / 8;
      return [ARCH.cx + Math.cos(q) * rr, ARCH.cy + Math.sin(q) * rr];
    });
    const mid = archAt(st.age, a);
    return { a0: a - w, a1: a + w, rr, key: a.toFixed(4), box: boxAround(pts, 26), star: around(mid.x, mid.y, 24), mid };
  }

  /** The sea: where the slide's arrow under its mouth breathes. */
  function mouthBox(st) {
    const [mx, my] = rampPath(st.mirror)[0];
    return around(mx, my + RAMP_ARROW, 34);
  }

  /** The boxes (table units) to draw again between two snapshots; ['all'] for everything. */
  function dirty(a, b) {
    if (!a && !keepMovers) {
      fishAt = null;
      friendAt = null;
      friendPose = null;
    }
    if (!a || a.help !== b.help || game.celebrate > 0 || a.lit !== b.lit || a.lanes !== b.lanes || a.finale !== b.finale || a.gate !== b.gate || a.calm !== b.calm || a.kick !== b.kick || a.phase !== b.phase || a.saver !== b.saver) return ['all'];
    const st = game.st;
    const tb = TABLES[st.table];
    const out = [];
    if (a.ballBox) out.push(a.ballBox);
    if (b.ballBox) out.push(b.ballBox);
    out.push(...a.extraBoxes, ...b.extraBoxes);
    // the garden's petals: the flowers whose petals changed (a hit, or all starting again)
    if (a.bloom !== b.bloom) {
      const pa = a.bloom.split(',');
      b.bloom.split(',').forEach((n, i) => {
        if (n !== pa[i]) out.push(boxAround([tb.bumpers[i]], tb.bumpers[i][2] * 1.5 + 30));
      });
    }
    // the skill shot's zone: where it was and where it is (it shows while the ball waits and rides the round top);
    // breathing, only its little star
    if (a.skill !== b.skill) {
      if (a.skillBox) out.push(a.skillBox);
      if (b.skillBox) out.push(b.skillBox);
    } else if (b.skillBox && !b.calm && a.wave !== b.wave) out.push(b.skillBox); // (its band breathes with its star)
    // a star flying up to the row: the stretch between where it lit and its place, and the row
    out.push(...a.parts, ...b.parts);
    for (const side of ['left', 'right']) {
      const [x0, x1] = SPINNERS[side];
      if (game.spin[side] > 0 || a.spinA[side] !== b.spinA[side]) out.push([x0 - 6, SPINNER_Y - 20, x1 + 6, SPINNER_Y + 20]);
      if (a.sling[side] || b.sling[side]) out.push(boxAround(lowerSide(AGES[st.age].outlanes).kicker.map(SIDE_MAP[side]), WALL_T + 16));
    }
    // (also when its wings or its tilt moved a step: drawn with the pose it had when last drawn whole)
    if (b.bfly && (!friendAt || b.pose !== friendPose || Math.abs(b.bfly[0] - friendAt[0]) + Math.abs(b.bfly[1] - friendAt[1]) > 2)) {
      out.push(b.bfly);
      if (friendAt) out.push(friendAt);
      friendAt = b.bfly;
      friendPose = b.pose;
    }
    // the rainbow along the top, the ball gliding into the hole, a ball rolling back along the bottom: each only its box
    if (a.rainbow !== b.rainbow) out.push([XL - 10, -10, XR + 10, ARCH.cy]);
    if (a.glide || b.glide) out.push(boxAround([tb.hole, [game.lastBall.x, game.lastBall.y]], tb.hole[2] * 1.5 + 30));
    if (a.back) out.push(a.back);
    if (b.back) out.push(b.back);
    if (a.saverPulse || b.saverPulse) out.push([PIVOTS.left.x, PIVOTS.left.y, PIVOTS.right.x, H]);
    // a star flying up to the row: where it was and where it is now (not the whole way, nor the whole row)
    out.push(...a.fly, ...b.fly);
    // the fish swims slowly: drawn again only once it has moved a little (about every other frame)
    // (and when it turns: drawn again facing its new way, never half each way)
    if (b.fishBox && (!fishAt || Math.abs(b.fishBox[0] - fishAt[0]) > 1.5 || b.fishDir !== fishDir)) {
      out.push(b.fishBox);
      if (fishAt) out.push(fishAt);
      fishAt = b.fishBox;
      fishDir = b.fishDir;
    }
    for (const side of ['left', 'right']) {
      if (a.flips[side].a !== b.flips[side].a || a.flips[side].up !== b.flips[side].up) out.push(a.flips[side].box, b.flips[side].box);
    }
    if (a.pull !== b.pull || a.wave !== b.wave) out.push([LANE_X, 780, XR + 10, H + 10]); // (a small box: also in play)
    // 6-10: the skill shot's gauge (while the ball waits) and its faded stop after the launch; the arrow over it
    if ((st.phase === 'ready' && skillBand(st) && (a.pull !== b.pull || a.wave !== b.wave)) || a.ghost !== b.ghost) out.push(GAUGE_BOX);
    // the ring round the hole (a light more, full and glowing while its gift is on its way), and the gift itself
    if (a.charge !== b.charge || (st.chargeGift && !b.calm && a.hwave !== b.hwave)) out.push(boxAround([tb.hole], tb.hole[2] * 1.5 + 30));
    out.push(...a.sparks, ...b.sparks);
    if (a.cgift) out.push(a.cgift);
    if (b.cgift) out.push(b.cgift);
    // what breathes: the dark stars, the glowing hole (not with reduced motion)
    if (!b.calm && a.wave !== b.wave) {
      const now = starsNow(st);
      now.list.forEach(([x, y, r], i) => {
        if (!st.lit.stars[i]) out.push(boxAround([[x, y]], r * (i === now.fish ? 1.7 : 1) + 18));
      });
      // the loop's arrows at its two entrances, the slide's under its mouth
      if (st.lit.loops.length && !st.lit.loops.every(Boolean)) for (const side of ['left', 'right']) out.push(boxAround([[(SPINNERS[side][0] + SPINNERS[side][1]) / 2, SPINNER_Y + 50]], 40));
      if (st.lit.ramps.some((x) => !x)) out.push(mouthBox(st));
    }
    // the glowing hole breathes in fewer, bigger steps (its box takes the bumpers round it along: a slow phone draws it
    // a few times a second, not every step of the stars' breath)
    // the garden's flowers all turn gold (or back) together: every flower's petals drawn again
    if (a.gold !== b.gold) for (const [x, y, r] of tb.bumpers) out.push(boxAround([[x, y]], r * 1.5 + 30));
    if (st.phase === 'hole' || a.moon !== b.moon || (!b.calm && (st.finale || b.help || b.moon) && a.hwave !== b.hwave)) out.push(boxAround([tb.hole], tb.hole[2] * 1.5 + 30));
    // a bumper, slingshot, star or lane glowing now or a moment ago
    const low = lowerSide(AGES[st.age].outlanes);
    const stars = starsNow(st).list;
    // only the glows that came, went or faded a step since the last frame
    const was = new Set(a.glows);
    const is = new Set(b.glows);
    const changed = new Set([...a.glows.filter((x) => !is.has(x)), ...b.glows.filter((x) => !was.has(x))].map((x) => x.split(':')[0]));
    for (const id of changed) {
      const n = Number(id.slice(1));
      if (id[0] === 'b' || id[0] === 'o') out.push(boxAround([tb.bumpers[n]], tb.bumpers[n][2] * 1.5 + 30));
      else if (id === 'u') out.push(around(LANE_CX, SPRING_TOP - 30, 64));
      else if (id[0] === 't') out.push(boxAround([stars[n]], stars[n][2] * 1.15 + 42)); // (its ring grows to r + 35, the fish's star a little bigger)
      else if (id[0] === 'l') out.push(boxAround([[(tb.lanes[n][0] + tb.lanes[n][1]) / 2, LANE_Y]], 50));
      else if (id[0] === 'r') {
        const sl = rowSlots(st)[Number(id.slice(1))];
        if (sl) out.push([sl.x - 40, -BAND_TOP, sl.x + 40, 0]);
      } else if (id[0] === 'k') {
        const gx = (XL + OUT_GUIDE_X) / 2;
        for (const x of [gx, 2 * XC - gx]) out.push(around(x, KICKBACK_Y, 50));
      } else if (id[0] === 's') out.push(boxAround(low.kicker.map(SIDE_MAP[id.slice(1)]), WALL_T + 16));
      else if (id === 'q' && game.skillAt) out.push(around(game.skillAt.x, game.skillAt.y, 70));
    }
    return out;
  }

  /**
   * What the table keeps from each time it was finished (up to 12): a little flower in the garden's grass, a little fish
   * in the sea, a little star in space, in places of their own in the lower field where the ball never needs to be seen
   * better. Drawn into the still layer.
   */
  function keepsakes(ctx, table, P, n) {
    if (table === 'ruimte') {
      // space's lower field: two faint constellations (nothing to hit)
      ctx.strokeStyle = 'rgba(214,206,255,0.14)'; // (faint: behind the slingshots they never compete with anything)
      ctx.lineWidth = 2;
      for (const pts of [[[130, 640], [160, 612], [196, 628], [208, 672], [172, 700]], [[318, 690], [346, 640], [382, 628], [398, 664]]]) {
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        for (const [x, y] of pts) disc(ctx, x, y, 3, 'rgba(236,235,255,0.32)');
      }
    }
    for (let i = 0; i < Math.min(12, n); i++) {
      // twelve places of their own along the lower field's sides, clear of the flippers' gap
      const [x, y] = KEEP_SLOTS[i];
      disc(ctx, x, y, 17, 'rgba(255,240,176,0.32)', 'rgba(246,185,43,0.5)', 2); // (quiet: never as bright as a lit star)
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.6, 1.6);
      ctx.translate(-x, -y);
      if (table === 'tuin') {
        for (let k = 0; k < 5; k++) disc(ctx, x + Math.cos((k * Math.PI * 2) / 5) * 6, y + Math.sin((k * Math.PI * 2) / 5) * 6, 5, ['#f2a2bd', '#f7d98b', '#cbbcf3'][i % 3], INK, 1.5);
        disc(ctx, x, y, 3.5, '#f2b84b');
      } else if (table === 'zee') {
        ctx.beginPath();
        ctx.ellipse(x, y, 10, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = ['#f08a8a', '#f2b84b', '#5fc2a8'][i % 3];
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 9, y);
        ctx.lineTo(x - 16, y - 5);
        ctx.lineTo(x - 16, y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        starShape(ctx, x, y, 7);
        ctx.fillStyle = ['#f6b92b', '#cbc2ff', '#f6b9cd'][i % 3];
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Where the stars of this game are now (the fish's star moves): [x, y, r] each, and the fish's way (+1 / -1). */
  let fishAt = null; // where the fish was last drawn
  let fishDir = 1; // and the way it faced
  let friendAt = null; // where the butterfly or the satellite was last drawn
  let starsCache = null; // the stars of this moment (several pieces ask in one frame)
  function starsNow(st) {
    if (starsCache && starsCache.t === st.time && starsCache.st === st) return starsCache.v;
    const v = starsAt(st);
    starsCache = { t: st.time, st, v };
    return v;
  }

  function starsAt(st) {
    const tb = TABLES[st.table];
    const list = layoutNow(st); // (mirrored or not)
    let dir = 1;
    if (tb.swim) {
      const f = swimAt(st.table, st.time, st.calm);
      list.push([f.x, f.y, f.r]);
      dir = f.vx >= 0 ? 1 : -1;
    }
    return { list, dir, fish: tb.swim ? list.length - 1 : -1 };
  }

  /**
   * The goals of the row in order: { kind, on, from, count, pips }. On a narrow phone (`narrow`) the lanes, the loops
   * and the slides each take one icon with a little dot per goal under it (lit ones gold): fewer, roomier icons.
   */
  function rowKinds(st) {
    // the lanes fill from the left by how many shine (a flip moves the lights on the table, never the count up here)
    const lanes = st.lit.lanes.filter(Boolean).length;
    const kinds = [...st.lit.stars.map((on) => ['star', on]), ...st.lit.lanes.map((_, i) => ['lane', i < lanes]), ...st.lit.loops.map((on) => ['loop', on]), ...st.lit.ramps.map((on) => ['ramp', on]), ...st.lit.jackpot.map((on) => ['jackpot', on]), ...st.lit.friend.map((on) => ['friend', on]), ['hole', st.finale]];
    const out = [];
    kinds.forEach(([kind, on], n) => {
      const last = out[out.length - 1];
      if (narrow && last && last.kind === kind && kind !== 'star' && kind !== 'hole') {
        last.count++;
        last.pips.push(on);
        last.on = last.on && on;
      } else out.push({ kind, on, from: n, count: 1, pips: [on] });
    });
    return out;
  }

  /** The row of goals in the top band: a star per star, a lamp per lane, a loop, the slide, the jackpot, the hole last. */
  function rowSlots(st) {
    const kinds = rowKinds(st);
    // a little room between the groups (stars | lanes | loop | slide | jackpot | hole), smaller icons when there are many
    const groups = kinds.map(({ kind }, i) => (i && kinds[i - 1].kind !== kind ? 1 : 0)).reduce((acc, g, i) => (acc.push((acc[i - 1] || 0) + g), acc), []);
    const extra = narrow ? 8 : 14;
    // the room right of the pause button: the row is centred on the table where it fits, else it starts after the button
    // (a narrow phone: a little more air after the button, and never quite full-size icons)
    const left = ROW_LEFT + (narrow ? 44 : 26);
    const right = W - 34; // never touching the frame's edge
    const n = kinds.length;
    const gaps = extra * groups[groups.length - 1];
    const gap = Math.min(60, (right - left - gaps) / Math.max(1, n - 1));
    const size = Math.min(narrow ? 0.9 : 1, gap / 50);
    const width = gap * (n - 1) + gaps;
    const x0 = Math.min(right - width, Math.max(left, W / 2 - width / 2));
    return kinds.map(({ kind, on, count, pips }, i) => ({ kind, on, size, pips: count > 1 ? pips : null, x: x0 + i * gap + groups[i] * extra, y: -BAND_TOP / 2 + (count > 1 ? -2 : 2) }));
  }

  /** The slow breathing of the dark stars and the glowing hole, in a few steps (each step redraws a few small boxes). */
  function breath(steps = 5) {
    if (reduced()) return 0.5;
    return Math.round((0.5 + 0.5 * Math.sin((game.clock * Math.PI * 2) / 2.2)) * steps) / steps;
  }

  /** The hole as holeArt draws it, copied from its little canvas for this look and size (made the first time it is needed). */
  function holeCopy(ctx, table, P, hx, hy, hr, finale, glow, busy) {
    const k = box.dpr * fit.s;
    if (k !== holeSpriteScale) {
      holeSprites.clear();
      holeSpriteScale = k;
    }
    const half = Math.ceil(hr * 1.5 + 40);
    const key = `${table}:${finale}:${glow}:${busy}`;
    let c = holeSprites.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = Math.ceil(2 * half * k);
      const g = c.getContext('2d');
      if (!g) return holeArt(ctx, table, P, hx, hy, hr, finale, glow, busy);
      g.setTransform(k, 0, 0, k, half * k, half * k);
      holeArt(g, table, P, 0, 0, hr, finale, glow, busy);
      holeSprites.set(key, c);
    }
    // (on whole device pixels: the copy stays as crisp as the drawing)
    const px = (Math.round(origin[0] + (hx - half) * k) - origin[0]) / k;
    const py = (Math.round(origin[1] + (hy - half) * k) - origin[1]) / k;
    ctx.drawImage(c, px, py, c.width / k, c.height / k);
  }

  /** Everything that moves or lights, in table units. */
  function drawMoving(ctx, st, P, cfg) {
    const calm = reduced();
    const tb = TABLES[st.table];
    const wave = breath();
    const hwave = breath(2); // (the hole's own slower steps)
    // the lanes (space): a soft arrow in each, lit once rolled through
    tb.lanes.forEach(([x0, x1], i) => {
      const cx = (x0 + x1) / 2;
      if (!need(around(cx, LANE_Y, 60))) return;
      laneArrow(ctx, P, cx, LANE_Y, st.lit.lanes[i]);
      const ring = game.ring[`l${i}`];
      if (ring && !calm) disc(ctx, cx, LANE_Y, 16 + (0.9 - ring) * 30, null, `rgba(245,197,66,${ring * 0.7})`, 4);
    });
    // the spinners at the foot of the round top (a toy: a ball rolling through spins one)
    for (const side of ['left', 'right']) {
      const [x0, x1] = SPINNERS[side];
      if (need([x0 - 6, SPINNER_Y - 20, x1 + 6, SPINNER_Y + 20])) spinnerArt(ctx, P, x0, x1, SPINNER_Y, game.spinA[side]);
    }
    // the loop's two entrances: a big soft arrow up under each spinner while the loop is still dark (sea, space)
    if (st.lit.loops.length && !st.lit.loops.every(Boolean)) {
      for (const side of ['left', 'right']) {
        const cx = (SPINNERS[side][0] + SPINNERS[side][1]) / 2;
        const y = SPINNER_Y + 50 - (calm ? 0 : wave * 6);
        if (!need(around(cx, SPINNER_Y + 50, 40))) continue;
        ctx.beginPath();
        ctx.moveTo(cx - 22, y + 14);
        ctx.lineTo(cx, y - 11);
        ctx.lineTo(cx + 22, y + 14);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 12;
        ctx.stroke();
        ctx.strokeStyle = P.orbit;
        ctx.lineWidth = 7;
        ctx.stroke();
      }
    }
    // the sea's slide while a ride is still dark: a soft arrow up into its mouth
    if (st.lit.ramps.some((x) => !x) && need(mouthBox(st))) {
      const [mx, my] = rampPath(st.mirror)[0];
      const y = my + RAMP_ARROW - (calm ? 0 : wave * 6);
      ctx.beginPath();
      ctx.moveTo(mx - 18, y + 12);
      ctx.lineTo(mx, y - 9);
      ctx.lineTo(mx + 18, y + 12);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = P.orbit;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    // where a loop goes: soft dots along the round top, breathing while the loop is still dark (sea, space)
    if (st.lit.loops.length && !st.lit.loops.every(Boolean) && need([XL, 0, XR, ARCH.cy])) {
      for (const k of [0.12, 0.22, 0.32, 0.42, 0.5, 0.58, 0.68, 0.78, 0.88]) {
        const a = Math.PI + Math.PI * k;
        const rr = ARCH.r - 34;
        orbitChevron(ctx, P, ARCH.cx + Math.cos(a) * rr, ARCH.cy + Math.sin(a) * rr, a + Math.PI / 2, 0.6); // steady: the arrows at the entrances breathe
      }
    }
    // the garden's butterfly and space's satellite drift high over the field (clear of the stars, the lanes and the
    // hole), drawn over the bumpers and the hole as they pass but under the stars; over the stars only with a gift (the
    // butterfly lands on the star it lights); both where they were last drawn whole, like the fish
    const friend = () => {
      const fx2 = friendAt ? (friendAt[0] + friendAt[2]) / 2 : game.fly2.x;
      const fy2 = friendAt ? (friendAt[1] + friendAt[3]) / 2 : game.fly2.y;
      if (!need(friendBox(fx2, fy2, st.table))) return;
      if (st.table === 'ruimte') satelliteArt(ctx, fx2, fy2, friendAt ? friendPose : poseNow(st));
      if (st.table === 'tuin') butterflyArt(ctx, fx2, fy2, friendAt ? friendPose : poseNow(st));
    };
    // the hole: quiet, then glowing for the last shot
    const [hx, hy, hr] = tb.hole;
    if (need(around(hx, hy, hr * 1.5 + 40))) {
      holeCopy(ctx, st.table, P, hx, hy, hr, st.finale, hwave, st.phase === 'hole');
      // the quiet help: the hole glows softly (it draws the ball in and throws it at a star still dark)
      if (helpOn(st) && !st.finale) disc(ctx, hx, hy, hr + 12 + hwave * 6, null, P.starLit, 3);
      const cue = moonCue(st);
      // the sea and space: the ring of lights the bumpers and spinners fill (not in the last shot)
      if (chargeOpen(st) && cue !== 2) chargeRing(ctx, P, hx, hy, hr, st.charge, tb.charge.need, !!st.chargeGift, calm ? 0.5 : hwave, st.table === 'zee');
      // the jackpot (space's replays): a gold ring breathing round the moon while two balls are in play; a dashed one
      // while the moon would send the rocket ball again
      if (cue === 2) {
        disc(ctx, hx, hy, hr * 1.5 + 10 + hwave * 6, null, P.starLit, 5);
        disc(ctx, hx, hy, hr * 1.5 + 22 + hwave * 6, null, 'rgba(246,185,43,0.45)', 3);
      } else if (cue === 1) {
        ctx.setLineDash([6, 9]);
        disc(ctx, hx, hy, hr * 1.5 + 12, null, P.starLit, 3);
        ctx.setLineDash([]);
      }
    }
    const perched = st.table === 'tuin' && game.fly2.perch > 0;
    // the bumpers (a soft glow and a little swell after a hit; with reduced motion only the colour)
    tb.bumpers.forEach(([x, y, r], i) => {
      if (!need(around(x, y, r * 1.6 + 30))) return;
      const g = game.glow[`b${i}`] || 0;
      // the garden: a flower in bloom grows its ring of big petals behind it (enough in bloom for the butterfly: gold)
      // (while the butterfly perches after her landing the flowers stay in gold bloom; they start again as she leaves)
      if (tb.bloom) petalArt(ctx, P, x, y, r, perched ? tb.bloom : st.bloom[i], tb.bloom, calm ? 0 : (game.ring[`o${i}`] || 0) / 0.45, perched || bloomFull(st));
      bumperArt(ctx, st.table, P, x, y, calm ? r : r * (1 + 0.1 * (g / GLOW)), calm ? (g ? 0.6 : 0) : g / GLOW);
    });
    // (the friend over the bumpers, never cut off by a flower; still under the stars)
    if (!game.gift && !(game.fly2.perch > 0)) friend();
    // the slingshots: the rubber face lights softly and bulges out once as it kicks (straight with reduced motion)
    const low = lowerSide(cfg.outlanes);
    for (const side of ['left', 'right']) {
      if (!game.glow[`s${side}`]) continue;
      const [a, c] = low.kicker.map(SIDE_MAP[side]);
      if (need(boxAround([a, c], WALL_T + 16))) slingFace(ctx, P, a, c, P.slingLit, calm ? 0 : (game.sling[side] / 0.25) * 6, side === 'left' ? 1 : -1);
    }
    // the kickbacks (space): lit while they still send a ball back up
    if (cfg.outlanes) {
      const gx = (XL + OUT_GUIDE_X) / 2;
      kickbackLight(ctx, P, gx, KICKBACK_Y, st.kickback.left);
      kickbackLight(ctx, P, 2 * XC - gx, KICKBACK_Y, st.kickback.right);
      // a kickback firing, or both lit again by a loop: a ring that grows once (not with reduced motion)
      for (const [side, x] of [['left', gx], ['right', 2 * XC - gx]]) {
        const ring = game.ring[`k${side}`] || game.ring.k;
        if (ring && !calm) disc(ctx, x, KICKBACK_Y, 12 + (0.6 - ring) * 50, null, `rgba(245,197,66,${ring})`, 4);
      }
    }
    // the stars (the fish's star swims); a ring grows once round a star that just lit (not with reduced motion)
    const now = starsNow(st);
    now.list.forEach(([sx, y, r], i) => {
      // the swimming star is drawn where it was last drawn whole (it is drawn again only once it moved a little): a box
      // of something else over it must not draw it a little further on
      const x = i === now.fish && fishAt ? (fishAt[0] + fishAt[2]) / 2 : sx;
      if (!need(around(x, y, r * 1.8 + 40))) return;
      const on = st.lit.stars[i];
      const ring = game.ring[`t${i}`];
      const pop = calm || !ring ? 0 : Math.max(0, ring - 0.6) / 0.3;
      if (i === now.fish) fishStar(ctx, P, x, y, r, on, fishAt ? fishDir : now.dir, wave, pop);
      else starTarget(ctx, P, x, y, r, on, wave, pop);
      if (!on && helpOn(st)) disc(ctx, x, y, r + 9 + wave * 4, null, P.helpRing || P.starLit, 3.5); // the help: the stars still dark glow
      if (ring && !calm) disc(ctx, x, y, r + 4 + (0.9 - ring) * 34, null, `rgba(245,197,66,${ring * 0.8})`, 5);
    });
    if (game.gift || game.fly2.perch > 0) friend(); // (with her gift, and perching after it: over the star she sits by)
    // the hole's gift on its way (none drawn with reduced motion: it lands at once)
    // (while no ball is out on the field the gift waits unseen: it flies on and lands once one is)
    const ballOut = (st.phase === 'play' && st.gate) || st.phase === 'hole' || st.phase === 'ramp';
    if (game.cgift && ballOut && !calm && need(around(game.cgift.x, game.cgift.y, 44))) chargeGiftArt(ctx, P, st.table, game.cgift.x, game.cgift.y, game.cgift.vx, game.cgift.vy);
    for (const q of game.sparks) {
      if (!need(around(q.x, q.y, 16))) continue;
      starShape(ctx, q.x, q.y, 7);
      ctx.fillStyle = P.starLit;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    // the gate over the lane, once the ball is out (open while the rocket ball is still in the lane)
    if (gateShut(st)) wallLine(ctx, [GATE.a, GATE.b], P.wall, WALL_T * 0.7);
    // the skill shot's zone on the round top, while the ball waits and rides it (its star breathes; still when calm)
    const zone = skillZone(st);
    if (zone && need(zone.box)) skillArt(ctx, P, ARCH.cx, ARCH.cy, zone.rr, zone.a0, zone.a1, calm ? 0.5 : wave);
    // the rocket ball's flourish at the spring: a gold ring that grows once (not with reduced motion)
    if (game.ring.u && !calm) disc(ctx, LANE_CX, SPRING_TOP - 30, 14 + (0.6 - game.ring.u) * 40, null, `rgba(246,185,43,${game.ring.u * 1.4})`, 5); // (inside the frame)
    // a game of balls: the balls still to come, small, on the frame's bottom band under the spring (out of every ball's
    // way; none in an endless game)
    if (Number.isFinite(st.ballsMax) && st.phase !== 'done') {
      const waiting = Math.max(0, st.ballsMax - st.lost - 1);
      for (let k = 0; k < waiting; k++) if (need(around(TROUGH_X - k * 22, H + BAND / 2, 12))) ballArt(ctx, P, TROUGH_X - k * 22, H + BAND / 2, 7);
    }
    // the spring, and while the ball waits on it a soft arrow beside it showing which way it goes
    const top = PLUNGER_TOP + st.pull * PLUNGER_PULL;
    ctx.strokeStyle = st.table === 'ruimte' ? P.wall : INK; // the coils show on the dark lane too
    ctx.lineWidth = 4;
    ctx.beginPath();
    const coils = 5;
    for (let k = 0; k <= coils * 2; k++) {
      const y = top + 8 + ((H - 4 - top - 8) * k) / (coils * 2);
      ctx.lineTo(LANE_CX + (k % 2 ? 12 : -12), y);
    }
    ctx.stroke();
    roundRect(ctx, LANE_CX - 20, top - 2, 40, 12, 6);
    ctx.fillStyle = P.flipper;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // 6-10: the skill shot's gauge above the waiting ball (the gold band to let go in), and after the launch a moment
    // faded where it stopped
    const band = skillBand(st);
    if (st.phase === 'ready' && band && need(GAUGE_BOX)) skillGauge(ctx, P, st.pull, band, calm ? 0.5 : wave);
    else if (game.ghost && need(GAUGE_BOX)) skillGauge(ctx, P, game.ghost.q, game.ghost.band, 0.5, 0.75 * (1 - Math.ceil((game.ghost.t / GHOST) * 5) / 5) + 0.15);
    if (st.pull > 0 && !band) {
      // 3-5: how hard: a little bar beside the spring fills as it is pulled
      roundRect(ctx, LANE_X + 4, PLUNGER_TOP - 70, 7, 60, 3.5);
      ctx.fillStyle = 'rgba(46,42,90,0.15)';
      ctx.fill();
      roundRect(ctx, LANE_X + 4, PLUNGER_TOP - 10 - 60 * st.pull, 7, 60 * st.pull, 3.5);
      ctx.fillStyle = P.starLit;
      ctx.fill();
    }
    if (st.phase === 'ready' && !st.pulling) {
      const lift = calm ? 0 : wave * 10;
      const ay = band ? GAUGE.y0 - 14 : 820; // (6-10: over the gauge)
      ctx.beginPath();
      ctx.moveTo(LANE_CX - 12, ay - lift);
      ctx.lineTo(LANE_CX, ay - 20 - lift);
      ctx.lineTo(LANE_CX + 12, ay - lift);
      ctx.strokeStyle = P.starLit;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    // the ball saver: a soft bridge between the flippers while it holds
    if (st.phase === 'play' && saverOn(st)) {
      const l = flipperLine(st.age, 'left', FLIP_REST);
      const r2 = flipperLine(st.age, 'right', FLIP_REST);
      // its last moments: it breathes quicker (not with reduced motion), so a child sees it will go
      const left = Math.max(AGES[st.age].saver - (st.time - st.launchedAt), st.saverBonus - st.time);
      const fade = left < 1.5 && !calm ? 0.45 + 0.45 * Math.abs(Math.sin(game.clock * 8)) : 0.9;
      saverBridge(ctx, P, l.q.x - 6, r2.q.x + 6, l.q.y + 26, st.age === 'a3' ? 0.55 : fade);
    }
    // the flippers
    for (const side of ['left', 'right']) {
      const L = flipperLine(st.age, side, st.flippers[side].a);
      if (need([Math.min(L.p.x, L.q.x) - 40, Math.min(L.p.y, L.q.y) - 40, Math.max(L.p.x, L.q.x) + 40, Math.max(L.p.y, L.q.y) + 40])) flipperArt(ctx, P, L, st.flippers[side].up);
    }
    // a loop over the top: a soft rainbow along the round top for a moment (not with reduced motion)
    if (game.rainbow && !calm) {
      const k = Math.ceil((game.rainbow.t / 1.1) * 6) / 6 - 1 / 6;
      ctx.save();
      ctx.globalAlpha = 0.55 * (1 - k);
      ['#e8789f', '#f2b84b', '#5fc2a8', '#6aa8e8'].forEach((c, i) => {
        ctx.beginPath();
        ctx.arc(ARCH.cx, ARCH.cy, ARCH.r - 22 - i * 9, Math.PI * 1.08, Math.PI * 1.92);
        ctx.strokeStyle = c;
        ctx.lineWidth = 8;
        ctx.stroke();
      });
      ctx.restore();
    }
    // the ball (a faint trail behind it, none with reduced motion); into the hole it glides, in it it sits in its mouth;
    // a ball that ran out rolls back along the bottom to the spring
    // space's rocket ball, with its little flame (none with reduced motion); in the moon, small in its mouth
    st.extra.forEach((e, k) => {
      if (!need(boxAround([[e.ball.x, e.ball.y]], cfg.R * 3 + 8))) return;
      if (!calm && !e.hold && !k) rocketTrail(ctx, e.ball.x, e.ball.y, e.ball.vx, e.ball.vy, cfg.R);
      ballArt(ctx, ROCKET_BALL, e.ball.x, e.ball.y, e.hold ? cfg.R * 0.8 : cfg.R);
    });
    const riding = st.phase === 'ramp';
    if (st.phase !== 'out' && !riding) {
      const b = st.ball;
      if (!calm && st.phase === 'play') game.trail.slice(-3).forEach(([x, y], i) => disc(ctx, x, y, cfg.R * (0.5 + i * 0.08), `rgba(255,255,255,${0.1 + i * 0.05})`));
      let bx = b.x;
      let by = b.y;
      if (game.glide && !calm) {
        const k = game.glide.t / 0.15;
        bx = game.glide.x + (b.x - game.glide.x) * k;
        by = game.glide.y + (b.y - game.glide.y) * k;
      }
      ballArt(ctx, st.mainRocket ? ROCKET_BALL : P, bx, by, st.phase === 'hole' ? cfg.R * 0.8 : cfg.R);
    }
    // the sea's slide over the table (a ball rolling under it shows through its water); a ball riding it, on top
    if (tb.ramp && need(game.slideBox || (game.slideBox = boxAround(rampPath(st.mirror), 40)))) slideArt(ctx, P, rampPath(st.mirror), st.lit.ramps.every(Boolean));
    // a ball rolling under the slide shows through its water (half seen), never lost from sight
    if (tb.ramp && st.phase === 'play' && Math.min(...rampPath(st.mirror).map(([px, py]) => Math.hypot(px - st.ball.x, py - st.ball.y))) < 23 + cfg.R) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ballArt(ctx, P, st.ball.x, st.ball.y, cfg.R);
      ctx.restore();
    }
    if (riding) ballArt(ctx, P, st.ball.x, st.ball.y, cfg.R);
    if (st.phase === 'out' && game.back) {
      const k = Math.min(1, game.back.t / (game.back.saved ? 0.5 : 0.9));
      const x = game.back.x + (LANE_CX - game.back.x) * k;
      // (small and soft, as if it rolled back under the table)
      ctx.save();
      ctx.globalAlpha = 0.45;
      ballArt(ctx, P, x, H - cfg.R * 0.6, cfg.R * 0.6);
      ctx.restore();
    }
    // soft bits and the win's little stars (inside the table's walls: none spill onto the frame)
    ctx.save();
    roundRect(ctx, XL, -BAND_TOP + 6, XR - XL, H + BAND_TOP - 6, 40);
    ctx.clip();
    for (const q of game.parts) {
      const a = Math.max(0, q.life / q.max);
      ctx.save();
      // (they shrink as they fade, mostly opaque: a half-faded gold and ink star turns muddy on the dark table)
      ctx.globalAlpha = Math.min(1, a * 1.8);
      if (q.kind === 'star') {
        starShape(ctx, q.x, q.y, 11 * (0.35 + 0.65 * a));
        ctx.fillStyle = P.starLit;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else disc(ctx, q.x, q.y, 6, P.bumperLit, INK, 2);
      ctx.restore();
    }
    ctx.restore();
    // the row of goals in the top band, gold once each shines; a star that just lit flies up to its place
    const slots = rowSlots(st);
    if (need([0, -BAND_TOP, W, 0])) slots.forEach((sl, i) => {
      const flying = game.fly.some((f) => f.slot === i);
      const pop = game.ring[`r${i}`] && !calm ? game.ring[`r${i}`] / 0.5 : 0;
      rowIcon(ctx, P, sl.kind, sl.x, sl.y, sl.on && !flying, game.celebrate > 0 && !calm && !game.over ? 0.5 + 0.5 * Math.sin(game.clock * 9 + i) : pop * 0.6, st.table, sl.size);
      // (a narrow phone: one icon for the lanes, the loops or the slides, a little dot per goal under it)
      // (the ones still flying up light as they land)
      if (sl.pips) {
        const shown = sl.pips.filter(Boolean).length - game.fly.filter((f) => f.slot === i).length;
        sl.pips.forEach((_, j) => disc(ctx, sl.x + (j - (sl.pips.length - 1) / 2) * 14, sl.y + 28, 5.5, j < shown ? P.starLit : P.rowOff, j < shown ? INK : P.rowOffEdge, 2));
      }
    });
    for (const f of game.fly) {
      const k = Math.min(1, f.t / FLY);
      if (!slots[f.slot]) continue; // (the screen changed size on the way)
      const { x, y } = flyPos(f, slots[f.slot]);
      // a lane, a loop, the slide or the jackpot flies up as its own little picture, lit
      if (f.kind && f.kind !== 'star') {
        rowIcon(ctx, P, f.kind, x, y, true, 0, st.table, slots[f.slot].size * (1 + 0.2 * Math.sin(k * Math.PI))); // (landing at its place's own size)
        continue;
      }
      starShape(ctx, x, y, 20 + 8 * Math.sin(k * Math.PI));
      ctx.fillStyle = P.starLit;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  // ---------- the end: every star shines ----------

  function finish(stars) {
    store.recordStars(meta.id, game.age, stars);
    game.won = store.recordRandomSolved(meta.id, game.age); // how many times this table was finished: it keeps a little thing for each
    bgKey = ''; // the new keepsake shows up on the table at once, during the celebration
    game.stars = stars;
    // a moment of shining (the bumpers one after the other, the row of stars dancing), then the card
    game.celebrate = CELEBRATE;
    fountain();
    say(t('flipperkast.winText'));
    // (the frame loop goes on by itself through the celebration)
  }

  function showWin() {
    if (!game || game.st.phase !== 'done' || !onScreen('flipperkast') || overlayUp()) return;
    const { age, stars } = game;
    // 3-5 always gets three, so no rating: its table's picture instead
    const keep = game.won <= 12 ? keepSvg(game.st.table) : '';
    const art = age === 'a3' ? `<span class="fk-ov-table">${ageArt(age)}${keep}</span>` : keep ? `<span class="fk-ov-keep">${keep}</span>` + [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('') : [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('');
    shell.showOverlay({
      art,
      title: t(`flipperkast.win${stars}`),
      // (a game of balls won: it says so)
      text: `${game.mode === 'balls' ? `${t('flipperkast.winBalls', { n: game.st.ballsMax })} ` : ''}${game.won <= 12 ? `${t('flipperkast.winText')} ${t(`flipperkast.keep.${game.st.table}`)}` : t('flipperkast.winText')}`,
      buttons: [
        [t('flipperkast.again'), 'big primary', () => (shell.hideOverlay(), begin(age, newSeed(), game.mode))],
        [t('flipperkast.toMenu'), 'big secondary', leave],
      ],
    });
  }

  /** A game of balls with none left: the table's picture, how many goals shine, Nog een keer (the same way) or the menu. */
  function showOver() {
    if (!game || !game.over || !onScreen('flipperkast') || overlayUp()) return;
    const { age } = game;
    shell.showOverlay({
      art: `<span class="fk-ov-table">${ageArt(age)}</span>`,
      title: t('flipperkast.overTitle'),
      text: game.over.lit ? t('flipperkast.overText', { n: game.over.lit, all: game.over.goals }) : t('flipperkast.overNone'), // (nothing lit: no '0 of 6')
      buttons: [
        [t('flipperkast.again'), 'big primary', () => (shell.hideOverlay(), begin(age, newSeed(), game.mode))],
        [t('flipperkast.toMenu'), 'big secondary', leave],
      ],
    });
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('flipperkast-menu');
    },
    leave,
    pause: () => {
      if (game && onScreen('flipperkast') && !game.paused) pause();
    },
    testHook() {
      const at = (x, y) => {
        const r = stage.getBoundingClientRect();
        const p = toScreen(fit, x, y);
        return [r.left + p.x, r.top + p.y];
      };
      return {
        state: () =>
          game && {
            age: game.age,
            table: game.st.table,
            phase: game.st.phase,
            ball: { ...game.st.ball },
            flippers: { left: game.st.flippers.left.up, right: game.st.flippers.right.up },
            angles: { left: game.st.flippers.left.a, right: game.st.flippers.right.a },
            pull: game.st.pull,
            gate: game.st.gate,
            lit: litCount(game.st),
            goals: goalsOf(game.st),
            ramps: [...game.st.lit.ramps],
            jackpot: [...game.st.lit.jackpot],
            balls2: game.st.extra.length,
            extra: game.st.extra.map((e) => ({ ...e.ball })),
            bloom: [...game.st.bloom],
            skill: game.st.skill && { ...game.st.skill },
            mirror: game.st.mirror,
            stars: [...game.st.lit.stars],
            starsAt: starsNow(game.st).list,
            layout: game.st.layout,
            finale: game.st.finale,
            hole: [...TABLES[game.st.table].hole],
            celebrate: game.celebrate,
            R: AGES[game.age].R,
            lanes: [...game.st.lit.lanes],
            lost: game.st.lost,
            saved: game.st.saved,
            balls: game.st.balls,
            resets: game.st.resets,
            paused: game.paused,
            running: !!raf,
            hint: game.hint,
            touches: [...touches.values()],
            scale: fit.s,
            time: game.st.time,
            gift: game.gift ? game.gift.goal : null,
            charge: game.st.charge,
            chargeGift: game.st.chargeGift ? game.st.chargeGift.goal : null,
            friend: [...game.st.lit.friend],
            band: skillBand(game.st),
            mode: game.st.mode,
            ballsMax: game.st.ballsMax,
            over: !!game.over,
            skillHit: !!game.st.skillHit,
            ringOpen: chargeOpen(game.st),
          },
        start: (age, seed = 1, mode) => {
          if (locked(age)) return false;
          begin(age, seed >>> 0, mode);
          return true;
        },
        at,
        /** The ball put somewhere (for the smoke test: on a flipper, over a star, into the drain). */
        setBall: (x, y, vx = 0, vy = 0) => {
          if (!game || game.st.phase === 'done') return false; // a finished game stays finished
          Object.assign(game.st.ball, { x, y, vx, vy });
          game.st.phase = 'play';
          game.st.gate = true;
          return true;
        },
        /** Light every goal but `left` of them (the smoke test then plays the last one). */
        lightAllBut: (left = 1, last = 'stars') => {
          if (!game) return false;
          const st = game.st;
          // (the stars last, or the kind `last`, so the ones left dark are of that kind)
          let k = goalsOf(st) - left;
          for (const kind of [...['lanes', 'loops', 'ramps', 'jackpot', 'friend', 'stars'].filter((x) => x !== last), last]) st.lit[kind] = st.lit[kind].map(() => k-- > 0);
          renderTexts();
          draw();
          return true;
        },
        /** The ball out between the flippers with the saver gone (the smoke test of a game of balls). */
        drainNow: () => {
          if (!game || game.st.phase === 'done') return false;
          Object.assign(game.st, { phase: 'play', gate: true, launchedAt: -100, saverBonus: -100 });
          Object.assign(game.st.ball, { x: XC, y: 984, vx: 0, vy: 300 });
          schedule();
          return true;
        },
        /** As if no goal had lit for `s` seconds (screenshots of the quiet help and of space's satellite). */
        quiet: (s = 30) => {
          if (!game) return false;
          game.st.lastGoalAt = game.st.time - s;
          return true;
        },
        /** The acceptance site's demo: a simple player (rules.js botInput) holds the flippers (screenshots, the GIF, fps). */
        demo: (on = true) => {
          if (!game) return false;
          game.bot = on ? {} : null;
          schedule();
          return true;
        },
        stats: () => {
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
            fullDraws,
          };
        },
        // how many colour values on the screen differ from the table drawn afresh right now (only boxes are drawn
        // each frame: nothing may be left behind)
        ghosts: () => {
          const c = $('#fk-table');
          const g = c.getContext('2d');
          const a = g.getImageData(0, 0, c.width, c.height).data;
          drawn = null;
          keepMovers = true; // (the fish and its friends where the screen has them)
          draw();
          keepMovers = false;
          const b = g.getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < a.length; i++) {
            if (Math.abs(a[i] - b[i]) > 24) n++;
          }
          return n;
        },
        resetStats: () => {
          fullDraws = 0;
          frames.length = 0;
          costs.length = 0;
        },
      };
    },
  };
}
