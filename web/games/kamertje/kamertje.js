// Kamertje verhuren (Dots and Boxes, Käsekästchen): draw lines between dots; whoever closes a box gets it and
// draws again; the most boxes wins (a draw can happen). Two ways to play, as in Vier op een rij: together on
// one screen, taking turns, or against the computer (ai.js) at three levels; the hard computer and the big
// boards are in the full version (meta.js). The rules live in rules.js, the pictures in art.js; the shell
// (web/js/main.js) owns the overlay card, the sound settings and the purchase, and passes them in as `shell`.
//
// A line is drawn from dot to dot (Mark's mail of 12 Dec 2026: "vaak pakt hij de verkeerde lijn. Iets groter en
// oplichten welke dot?"): the finger goes down and the nearest dot lights up, with a ring on each dot it can
// go to; sliding toward one lights that line and that dot; letting go draws it. Only the direction of the
// slide counts (rules.js dragTarget), so a shaky finger draws the line it meant. A tap clearly on one line,
// away from the dots, draws that line too; a tap on a dot only says how (slide to the dot next to it). A
// finger that slides off the board, or too far, draws nothing.
// Every line also has its own (invisible) button for the keyboard and screen readers: a roving focus over
// the lines, moved with the arrow keys, read as "Lijn tussen A1 en B1", drawn with Enter or Space.
//
// Saved (games.kamertje): the child's wins against the computer per board and level, as non-decreasing
// counters in `stars` ('cpu-<size>-<level>'; the storage merge keeps the highest of each); the last menu
// choice ('setup'), the two friends ('friends') and who starts the next game played together, per board
// ('duoStarter'). Games played together are not counted. All read from the save when used.
//
// Who starts: against the computer the child starts the first game and then it alternates; together, the
// starter alternates per board, also across visits to the menu.
//
// Taking back (as Schaken's Zet terugnemen, also after the end): against the computer the child's last line
// and everything the computer drew after it; together the last line. A game counts one win at most.
//
// The end (release flag eindbord, js/endboard.js): the final board stays in sight; the side panel says who
// won with "Bekijk hoe het afliep." and Verder opens the end card, which has "Bekijk het bord" to come back.
import { meta } from './meta.js';
import { SIZES, SIZE_IDS, sizeFits, newGame, play, isOver, result, scores, lineCount, boxCount, lineEnds, lineName, lineMid, stepLine, isH, other, nearestDot, dragLine, dragTarget, tapLine, dotZone, freeNeighbours, dotName } from './rules.js';
import { chooseMove, mulberry32 } from './ai.js';
import { TINT, INK, PAPER, GUIDE, GLOW, friendOk, nextFriend, friendSvg, markSvg, sizeSvg } from './art.js';
import { robotSvg, duoSvg, TROPHY } from '../vier/art.js';
import { LOOK } from '../disco/art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { optionCard, optionBox } from '../../js/menu.js';
import { endBoardOn, endButton, boardButton, endLine } from '../../js/endboard.js';
import { uiScale } from '../../js/groot.js';
import { tafelstand } from '../../js/tafelstand.js';

const $ = (sel) => document.querySelector(sel);
const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/>';
const UNDO = '<path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';

export const DEFAULT_SETUP = Object.freeze({ size: '3x3', mode: 'cpu', level: 1 });
export const DEFAULT_FRIENDS = Object.freeze(['blokje', 'bol']);
const CPU_DELAY = 620; // ms before the computer draws its first line of a turn, so it feels like a turn
const CPU_AGAIN = 480; // ms before each further line when it closed a box and draws again
/** The paper around the dots, in cells: room for a finger on the outer dots. */
export const PAD = 0.38;
/** How far off the paper (in cells) a finger may go and still draw: further is "slid off", nothing drawn. */
export const OFF = 0.3;
/** The smallest cell (px, before uiScale) of the boards up to 6×6 on a phone held upright from 320 px wide:
 *  each dot's own area is a cell square (docs/games/kamertje.md). 8×8 gets 34 px or more there, 10×10 is
 *  offered only from a tablet (rules.js sizeFits), where it gets 44 px or more. */
export const MIN_CELL = 44;
/** The dots' radius (in cells): at least DOT_MIN_PX, so they stay clear on the biggest board. */
export const DOT_R = 0.12;
export const DOT_MIN_PX = 5.5;
/** A finger has slid (not tapped) once it moved this far from where it went down: the larger of these. */
const SLIDE_PX = 10;
const SLIDE_CELLS = 0.25;
const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The counter key for a result. */
export const winKey = (setup) => `cpu-${setup.size}-${setup.level}`;

export function createKamertje(shell) {
  const { t, tap } = shell;
  const wins = () => store.loadProgress(meta.id).stars;
  const savedSetup = () => {
    const s = store.loadGameOption(meta.id, 'setup', null) || {};
    return {
      size: typeof s.size === 'string' && Object.hasOwn(SIZES, s.size) ? s.size : DEFAULT_SETUP.size, // never 'constructor' and the like
      mode: s.mode === 'duo' ? 'duo' : 'cpu',
      level: [1, 2, 3].includes(s.level) ? s.level : DEFAULT_SETUP.level,
    };
  };
  const savedFriends = () => {
    const s = store.loadGameOption(meta.id, 'friends', null);
    const ok = Array.isArray(s) && s.length === 2 && s.every(friendOk) && s[0] !== s[1];
    return ok ? s.slice() : DEFAULT_FRIENDS.slice();
  };

  let choice = null; // the menu's choice: { size, mode, level, friends: [p1, p2] }
  // { setup, cfg, friends, state: { lines, boxes, turn }, starter, history: [{ line, player, prev }], over, counted, glow, glowBy, said }
  let game = null;
  let cpuTimer = null; // the computer is thinking: the timer of its next line (one at a time)
  let cardTimer = null; // the end card, shown a moment after the last line (only with eindbord off)
  let cursor = 0; // the line with the keyboard focus (the roving focus)
  let preview = -1; // the line lit under the finger (or the keyboard focus)
  // the finger (or mouse) on the board: { id, from: the dot it went down nearest to, down: where (cells),
  // slid: it moved (not a tap), line: the line it points at now (-1: none), to: that line's other dot }
  let pointer = null;
  let lit = { dots: [], hints: [] }; // the dots lit under the finger, and the rings on the dots it can go to
  let lineButtons = [];

  const locked = (setup) => meta.isLocked(setup, shell.unlock.owned);
  /** The screen's shorter side: which boards fit (10×10 only from a tablet; rules.js sizeFits). */
  const shortSide = () => Math.min(window.innerWidth, window.innerHeight);
  const fits = (id) => sizeFits(id, shortSide());
  /** Board `id`, or the biggest smaller board that fits this screen. */
  const fitSize = (id) => (fits(id) ? id : SIZE_IDS.slice(0, Math.max(1, SIZE_IDS.indexOf(id))).filter(fits).pop() || DEFAULT_SETUP.size);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const friendName = (id) => t(`kamertje.f.${id}`);
  const isCpu = () => game?.setup.mode === 'cpu';
  const humanTurn = () => !!game && !game.over && (!isCpu() || game.state.turn === 1);
  const busy = () => !!cpuTimer;
  const duoStarters = () => store.loadGameOption(meta.id, 'duoStarter', {}) || {};
  const nameOf = (p) => (isCpu() ? [t('kamertje.you'), t('kamertje.computer')][p - 1] : friendName(game.friends[p - 1]));

  function cancelCpu() {
    if (cpuTimer) clearTimeout(cpuTimer);
    cpuTimer = null;
  }
  function cancelCard() {
    if (cardTimer) clearTimeout(cardTimer);
    cardTimer = null;
  }

  shell.unlock.onChange(() => {
    if (onScreen('kamertje-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'kamertje-menu') renderMenu();
    if (name === 'kamertje') requestAnimationFrame(fitBoard);
  });
  shell.onLangChange(() => {
    if (onScreen('kamertje-menu')) renderMenu();
    if (game) {
      game.said = '';
      renderHud();
      renderTurn();
      updateBoard();
    }
  });
  window.addEventListener('resize', () => {
    if (onScreen('kamertje')) fitBoard();
    else if (onScreen('kamertje-menu') && choice && (choice.size !== fitSize(choice.size) || SIZE_IDS.some((id) => !!$(`#kamertje-menu .size-${id}`) !== fits(id)))) renderMenu();
  });

  // ---------- menu ----------

  function renderMenu() {
    if (!choice) choice = { ...savedSetup(), friends: savedFriends() };
    choice.size = fitSize(choice.size); // 10×10 chosen on a tablet, now on a phone
    if (locked({ ...choice, mode: 'duo' })) choice.size = DEFAULT_SETUP.size; // refunded, or the website
    if (locked(choice)) choice.level = 2;
    const box = $('#kamertje-menu');
    box.textContent = '';
    const head = (key) => {
      const h = document.createElement('h3');
      h.className = 'menu-head';
      h.textContent = t(key);
      box.appendChild(h);
    };
    const option = ({ art, title, sub, pressed, onPick, cls = '', label = '', isLocked = false }) => {
      const b = optionCard({ art, title, sub, pressed: !!pressed, locked: isLocked, cls });
      if (label) b.setAttribute('aria-label', label);
      b.addEventListener('click', () => {
        tap();
        onPick();
      });
      return b;
    };

    // the board
    head('kamertje.sizeHead');
    const sizes = document.createElement('div');
    sizes.className = 'option-row kv-sizes';
    for (const id of SIZE_IDS.filter(fits)) {
      const cfg = SIZES[id];
      const isLocked = locked({ size: id, mode: 'duo', level: 1 });
      sizes.appendChild(
        option({
          art: sizeSvg(cfg.cols),
          title: t('kamertje.size', { n: cfg.cols }),
          sub: `${t('kamertje.sizeSub', { boxes: cfg.rows * cfg.cols })} · ${t('kamertje.age', { age: cfg.age })}`,
          pressed: choice.size === id,
          cls: `size-${id}`,
          isLocked,
          onPick: () => {
            if (isLocked) {
              shell.offerUnlock(t('kamertje.lockedLead'));
              return;
            }
            choice.size = id;
            renderMenu();
          },
        }),
      );
    }
    box.appendChild(sizes);

    // the opponent: together, or the computer at a level
    head('kamertje.opponentHead');
    const opp = document.createElement('div');
    opp.className = 'option-row';
    opp.appendChild(
      option({
        art: duoSvg(),
        title: t('kamertje.duo'),
        sub: t('kamertje.duoSub'),
        pressed: choice.mode === 'duo',
        cls: 'mode-duo',
        onPick: () => {
          choice.mode = 'duo';
          renderMenu();
        },
      }),
    );
    // its locked level waits in the fold under its name
    const cpu = optionBox({ art: robotSvg(), title: t('kamertje.cpu'), on: choice.mode === 'cpu', foldHead: t('kamertje.cpu') });
    const counts = wins();
    for (const level of [1, 2, 3]) {
      const setup = { size: choice.size, mode: 'cpu', level };
      const isLocked = locked(setup);
      const n = counts[winKey(setup)] || 0;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `seg-card kv-level${isLocked ? ' locked' : ''}`;
      b.dataset.level = String(level);
      b.setAttribute('aria-pressed', String(choice.mode === 'cpu' && choice.level === level));
      const dots = [1, 2, 3].map((k) => `<i class="${k <= level ? 'on' : ''}"></i>`).join('');
      b.innerHTML =
        `<span class="dots" aria-hidden="true">${dots}</span><span class="lv-name"></span>` +
        (isLocked ? `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true">${LOCK}</svg>` : n ? `<span class="lv-wins"><svg viewBox="0 0 24 24" aria-hidden="true">${TROPHY}</svg>${n}</span>` : '');
      b.querySelector('.lv-name').textContent = t(`kamertje.level${level}`);
      const label = isLocked ? t('kamertje.levelLocked') : n ? `${t(`kamertje.level${level}`)}, ${t('kamertje.wins', { n })}` : t(`kamertje.level${level}`);
      b.setAttribute('aria-label', `${t('kamertje.cpu')}: ${label}`);
      b.addEventListener('click', () => {
        tap();
        if (isLocked) {
          shell.offerUnlock(t('kamertje.lockedLead'));
          return;
        }
        choice.mode = 'cpu';
        choice.level = level;
        renderMenu();
      });
      cpu.querySelector('.seg-cards').appendChild(b);
    }
    opp.appendChild(cpu);
    box.appendChild(opp);

    // the friends: who plays as who (tap to change)
    head('kamertje.friendsHead');
    const picks = document.createElement('div');
    picks.className = 'vier-tokens kv-friends';
    const who = choice.mode === 'cpu' ? [t('kamertje.you'), t('kamertje.computer')] : [t('kamertje.player1'), t('kamertje.player2')];
    for (const k of [0, 1]) {
      const id = choice.friends[k];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vier-token-pick kv-friend-pick';
      b.dataset.slot = String(k);
      b.innerHTML = `${friendSvg(id)}<span class="who"></span><span class="swap" aria-hidden="true">⟳</span>`;
      b.querySelector('.who').textContent = who[k];
      if (k === 1 && choice.mode === 'cpu') b.querySelector('.who').insertAdjacentHTML('afterbegin', robotSvg({ cls: 'tiny' }));
      b.setAttribute('aria-label', t('kamertje.swapFriend', { who: who[k], name: friendName(id) }));
      b.addEventListener('click', () => {
        tap();
        choice.friends[k] = nextFriend(choice.friends[k], choice.friends[1 - k]);
        renderMenu();
      });
      picks.appendChild(b);
    }
    box.appendChild(picks);

    // play, and keep playing an unfinished game
    const actions = document.createElement('div');
    actions.className = 'menu-actions';
    if (game && !game.over) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'kamertje-continue';
      cont.className = 'btn big secondary';
      cont.textContent = t('kamertje.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      actions.appendChild(cont);
    }
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.id = 'kamertje-play';
    playBtn.className = 'btn big primary';
    playBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg><span></span>';
    playBtn.querySelector('span').textContent = t('kamertje.play');
    playBtn.addEventListener('click', () => {
      tap();
      start(choice.mode === 'duo' ? duoStarters()[choice.size] || 1 : 1);
    });
    actions.appendChild(playBtn);
    box.appendChild(actions);
    foldLocked(box);
  }

  // ---------- a game ----------

  /** Start a new game with the menu's choice. `starter`: who draws first (1 = the child or player 1). */
  function start(starter = 1) {
    if (!choice) choice = { ...savedSetup(), friends: savedFriends() };
    const setup = { size: fitSize(choice.size), mode: choice.mode, level: choice.level };
    if (locked(setup)) {
      shell.offerUnlock(t('kamertje.lockedLead'));
      return;
    }
    store.saveGameOption(meta.id, 'setup', setup);
    store.saveGameOption(meta.id, 'friends', choice.friends.slice());
    starter = starter === 2 ? 2 : 1;
    if (setup.mode === 'duo') store.saveGameOption(meta.id, 'duoStarter', { ...duoStarters(), [setup.size]: other(starter) });
    const cfg = SIZES[setup.size];
    cancelCpu();
    cancelCard();
    clearPointer();
    game = { setup, cfg, friends: choice.friends.slice(), state: newGame(cfg, starter), starter, history: [], over: null, counted: false, glow: [], glowBy: 0, fresh: [], said: '' };
    cursor = Math.floor(cfg.cols / 2); // a line near the middle of the top row
    preview = -1;
    buildBoard();
    renderHud();
    renderTurn();
    updateBoard();
    shell.show('kamertje');
    if (isCpu() && game.state.turn === 2) cpuTurn();
  }

  function resume() {
    if (!game) return;
    clearPointer();
    buildBoard();
    renderHud();
    renderTurn();
    updateBoard();
    shell.show('kamertje');
    if (isCpu() && game.state.turn === 2 && !game.over) cpuTurn();
  }

  function again() {
    shell.hideOverlay();
    if (!game) return;
    choice = { ...game.setup, friends: game.friends.slice() };
    start(other(game.starter)); // take turns at starting
  }

  /** The board: the paper with its dots and lines (one SVG) and a button per line on top of it. */
  function buildBoard() {
    const { cfg } = game;
    const el = $('#kamertje-board');
    el.textContent = '';
    const W = cfg.cols + PAD * 2;
    const Hh = cfg.rows + PAD * 2;
    el.style.setProperty('--w', String(W));
    el.style.setProperty('--h', String(Hh));
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'kv-svg');
    svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${W} ${Hh}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML =
      `<rect class="kv-paper" x="${-PAD}" y="${-PAD}" width="${W}" height="${Hh}" rx="${PAD * 0.9}" fill="${PAPER}"/>` +
      '<g class="kv-art"></g><path class="kv-preview" d="" fill="none" stroke-width="0.22" stroke-linecap="round"/><g class="kv-hints"></g><g class="kv-dots"></g><g class="kv-lit"></g>';
    let dots = '';
    for (let r = 0; r <= cfg.rows; r++) for (let c = 0; c <= cfg.cols; c++) dots += `<circle cx="${c}" cy="${r}" r="${DOT_R}" fill="${INK}"/>`;
    svg.querySelector('.kv-dots').innerHTML = dots;
    el.appendChild(svg);
    const layer = document.createElement('div');
    layer.className = 'kv-lines';
    lineButtons = [];
    for (let i = 0; i < lineCount(cfg); i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `kv-line ${isH(cfg, i) ? 'h' : 'v'}`;
      b.dataset.line = String(i);
      const { x, y } = lineMid(cfg, i);
      b.style.left = `${((x + PAD) / W) * 100}%`;
      b.style.top = `${((y + PAD) / Hh) * 100}%`;
      b.style.width = `${((isH(cfg, i) ? 0.72 : 0.4) / W) * 100}%`;
      b.style.height = `${((isH(cfg, i) ? 0.4 : 0.72) / Hh) * 100}%`;
      b.addEventListener('click', () => {
        cursor = i;
        playLine(i);
      });
      b.addEventListener('focus', () => {
        cursor = i;
        if (!pointer) setPreview(humanTurn() && !game.state.lines[i] ? i : -1);
      });
      b.addEventListener('blur', () => {
        if (!pointer) setPreview(-1);
      });
      layer.appendChild(b);
      lineButtons.push(b);
    }
    el.appendChild(layer);
    el.setAttribute('aria-label', t('kamertje.boardLabel'));
  }

  function renderHud() {
    const { setup, cfg } = game;
    $('#kamertje-sub').textContent = t('kamertje.size', { n: cfg.cols });
    $('#kamertje-title').textContent = setup.mode === 'cpu' ? t(`kamertje.level${setup.level}`) : t('kamertje.duo');
  }

  function renderTurn() {
    const box = $('#kamertje-turn');
    box.textContent = '';
    for (const p of [1, 2]) {
      const chip = document.createElement('span');
      chip.className = 'vier-chip kv-chip';
      chip.dataset.player = String(p);
      chip.innerHTML = `${friendSvg(game.friends[p - 1], { cls: 'token' })}<span class="name"></span><span class="kv-score"></span><span class="arrow" aria-hidden="true"></span>`;
      chip.querySelector('.name').textContent = nameOf(p);
      if (isCpu() && p === 2) chip.querySelector('.name').insertAdjacentHTML('afterbegin', robotSvg({ cls: 'tiny' }));
      box.appendChild(chip);
    }
    updateTurn();
  }

  /** What the status line says now: what just happened (said) and whose turn it is. */
  function turnText() {
    const s = isCpu() ? (game.state.turn === 1 ? t('kamertje.yourTurn') : t('kamertje.thinking')) : t('kamertje.turn', { name: nameOf(game.state.turn) });
    return /[.!?…]$/.test(s) ? s : `${s}.`; // a sentence after what just happened
  }

  function updateTurn() {
    if (!game) return;
    const sc = scores(game.state);
    for (const chip of document.querySelectorAll('#kamertje-turn .kv-chip')) {
      const p = Number(chip.dataset.player);
      chip.classList.toggle('on', !game.over && game.state.turn === p);
      chip.classList.toggle('winner', !!game.over?.winner && game.over.winner === p);
      chip.classList.toggle('thinking', !game.over && isCpu() && game.state.turn === 2 && p === 2);
      const s = chip.querySelector('.kv-score');
      s.textContent = String(sc[p - 1]);
      s.setAttribute('aria-label', t('kamertje.score', { n: sc[p - 1] }));
      s.setAttribute('role', 'img');
    }
    let text = '';
    if (!game.over) text = game.said ? `${game.said} ${turnText()}` : game.history.length ? turnText() : `${t('kamertje.start')} ${turnText()}`;
    const atEnd = !!game.over && endBoardOn();
    if (atEnd) text = endLine(t, endTitle()); // eindbord: the end line, the board in sight
    const was = $('#kamertje-status').textContent;
    $('#kamertje-status').textContent = text;
    if (syncEnd(game.over) || (atEnd && text !== was)) fitBoard(); // Verder came or went, or the end line changed (a language)
    // a take-back also after the end, and while the computer is still thinking (it cancels that line)
    $('#kamertje-undo').disabled = !canUndo();
    tafel({ duo: game.setup.mode === 'duo', across: game.state.turn === 2, over: !!game.over });
  }

  const canUndo = () => !!game && (isCpu() ? game.history.some((h) => h.player === 1) : game.history.length > 0);

  /** The board as it is now: the boxes with their owners' colours and signs, the lines, the glow. */
  function updateBoard() {
    if (!game) return;
    const { cfg, state } = game;
    let s = '';
    for (let b = 0; b < boxCount(cfg); b++) {
      const who = state.boxes[b];
      if (!who) continue;
      const f = game.friends[who - 1];
      const r = Math.floor(b / cfg.cols);
      const c = b % cfg.cols;
      const fresh = game.fresh.includes(b) && !reducedMotion() ? ' fresh' : '';
      s += `<g class="kv-box${fresh}" data-box="${b}" data-owner="${who}"><rect x="${c}" y="${r}" width="1" height="1" fill="${TINT[f]}"/>${markSvg(f, c + 0.5, r + 0.5, 0.36)}</g>`;
    }
    let guides = '';
    let ink = '';
    let glow = '';
    for (let i = 0; i < state.lines.length; i++) {
      const [[r1, c1], [r2, c2]] = lineEnds(cfg, i);
      const d = `M${c1} ${r1}L${c2} ${r2}`;
      if (!state.lines[i]) guides += d;
      else {
        ink += d;
        if (game.glow.includes(i)) glow += d;
      }
    }
    // stroke widths in the board's own units (a cell is 1)
    if (guides) s += `<path class="kv-guide" d="${guides}" fill="none" stroke="${GUIDE}" stroke-width="0.05" stroke-dasharray="0.08 0.12" stroke-linecap="round"/>`;
    if (glow) s += `<path class="kv-glow" d="${glow}" fill="none" stroke="${GLOW}" stroke-width="0.26" stroke-linecap="round"/>`;
    if (ink) s += `<path class="kv-ink" d="${ink}" fill="none" stroke="${INK}" stroke-width="0.1" stroke-linecap="round"/>`;
    $('#kamertje-board .kv-art').innerHTML = s;
    for (let i = 0; i < lineButtons.length; i++) {
      const b = lineButtons[i];
      const [a, z] = lineName(cfg, i);
      const drawn = !!state.lines[i];
      b.setAttribute('aria-label', t(drawn ? 'kamertje.lineDrawn' : 'kamertje.line', { a, b: z }));
      if (drawn) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
      b.tabIndex = i === cursor ? 0 : -1;
    }
    $('#kamertje-board').classList.toggle('endboard', !!game.over && endBoardOn());
    $('#kamertje-board').classList.toggle('waiting', !humanTurn());
    if (preview >= 0 && (state.lines[preview] || !humanTurn())) setPreview(-1);
    if (!pointer && (lit.dots.length || lit.hints.length)) setLit([], []);
    updateTurn();
  }

  /** Light line `i` (-1: none) in the colour of the player whose turn it is. */
  function setPreview(i) {
    preview = i;
    const p = $('#kamertje-board .kv-preview');
    if (!p) return;
    if (i < 0 || !game) {
      p.setAttribute('d', '');
      return;
    }
    const [[r1, c1], [r2, c2]] = lineEnds(game.cfg, i);
    p.setAttribute('d', `M${c1} ${r1}L${c2} ${r2}`);
    p.setAttribute('stroke', turnColour());
  }

  const turnColour = () => LOOK[game.friends[game.state.turn - 1]]?.body || INK;
  /** The dot radius in cells for the board's cell size now (fitBoard). */
  let dotR = DOT_R;

  /** No finger on the board any more: nothing lit (a game starts or ends, a take-back, leaving). */
  function clearPointer() {
    pointer = null;
    setPreview(-1);
    setLit([], []);
  }

  /** Light `dots` (the dot under the finger and the one it points at: bigger, with a glow in the colour of the
   *  player whose turn it is) and put a ring on `hints` (the dots it can go to). */
  function setLit(dots, hints) {
    lit = { dots, hints };
    const g = $('#kamertje-board .kv-lit');
    const h = $('#kamertje-board .kv-hints');
    if (!g || !h || !game) return;
    const col = turnColour();
    const n = (v) => +v.toFixed(3);
    h.innerHTML = hints.map(([r, c]) => `<circle cx="${c}" cy="${r}" r="${n(dotR * 2.1)}" fill="none" stroke="${col}" stroke-width="${n(dotR * 0.55)}" opacity="0.75"/>`).join('');
    g.innerHTML = dots
      .map(([r, c]) => `<circle cx="${c}" cy="${r}" r="${n(Math.max(0.3, dotR * 3))}" fill="${col}" opacity="0.32"/><circle cx="${c}" cy="${r}" r="${n(dotR * 1.75)}" fill="${INK}" stroke="${col}" stroke-width="${n(dotR * 0.7)}"/>`)
      .join('');
  }

  /** A child draws line `i` (a tap let go near it, or Enter on its button). */
  function playLine(i) {
    if (!game || game.over) return;
    if (busy() || !humanTurn()) {
      wiggle();
      return;
    }
    if (game.state.lines[i]) {
      sfx.tick();
      game.said = t('kamertje.lineThere');
      updateTurn();
      return;
    }
    sfx.unlock();
    apply(i);
  }

  function wiggle() {
    const el = $('#kamertje-board');
    el.classList.add('wiggle');
    setTimeout(() => el.classList.remove('wiggle'), 400);
  }

  /** Draw line `i` for the player to move; then the next turn, or the end. */
  function apply(i) {
    const player = game.state.turn;
    const prev = game.state;
    const next = play(game.cfg, prev, i);
    if (!next) return;
    game.history.push({ line: i, player, prev });
    game.state = { lines: next.lines, boxes: next.boxes, turn: next.turn };
    if (game.glowBy !== player) {
      game.glow = [];
      game.glowBy = player;
    }
    game.glow.push(i);
    game.fresh = next.closed;
    const [a, b] = lineName(game.cfg, i);
    const drew = isCpu() && player === 2 ? t('kamertje.cpuDrew', { a, b }) : t('kamertje.drew', { a, b });
    let box = '';
    if (next.closed.length) box = isCpu() ? (player === 1 ? t('kamertje.boxYou') : t('kamertje.boxCpu')) : t('kamertje.boxName', { name: nameOf(player) });
    game.said = box ? `${drew} ${box}` : drew;
    if (next.closed.length) sfx.plink(next.closed.length > 1 ? 1.2 : 1);
    else sfx.click();
    if (isOver(game.state)) {
      finish(result(game.state));
      return;
    }
    updateBoard();
    if (isCpu() && game.state.turn === 2 && onScreen('kamertje')) cpuTurn(player === 2 ? CPU_AGAIN : CPU_DELAY); // off the board: resume() asks again
  }

  /** The computer's dice: Math.random for players; the smoke test seeds it (testHook().seed) so its games
   *  against easy always play out the same way. The balance itself is measured in tests/kamertje.test.js. */
  let cpuRand = Math.random;

  /** The computer's next line, after a short think. Only one can be pending; leaving the board cancels it. */
  function cpuTurn(delay = CPU_DELAY) {
    if (cpuTimer || !game || game.over || game.state.turn !== 2) return;
    const g = game;
    cpuTimer = setTimeout(() => {
      cpuTimer = null;
      if (game !== g || g.over || g.state.turn !== 2) return;
      if (!onScreen('kamertje')) {
        updateTurn();
        return; // resume() asks again
      }
      const line = chooseMove(g.cfg, g.state, g.setup.level, cpuRand);
      if (line >= 0) apply(line);
      else updateBoard();
    }, delay + Math.floor(Math.random() * 220));
    updateBoard();
  }

  function finish(over) {
    game.over = over;
    cancelCpu();
    clearPointer();
    const { setup } = game;
    if (over.winner === 1 && setup.mode === 'cpu' && !game.counted) {
      game.counted = true; // one win a game: taking the last line back and closing it again does not count twice
      const key = winKey(setup);
      store.recordStars(meta.id, key, (wins()[key] || 0) + 1);
    }
    updateBoard();
    if (over.winner && (setup.mode === 'duo' || over.winner === 1)) sfx.win();
    else if (over.winner) sfx.lose();
    else sfx.lid();
    const done = game;
    cancelCard();
    if (endBoardOn()) {
      // the board stays in sight: the end card only on Verder
      $('#kamertje-end').focus({ preventScroll: true });
      return;
    }
    cardTimer = setTimeout(() => {
      cardTimer = null;
      if (game !== done || !done.over || !onScreen('kamertje')) return;
      showEndCard();
    }, 1100);
  }

  /** How the game in hand ended: the end card's title (also the end line with eindbord). */
  function endTitle() {
    const { over, setup } = game;
    const sc = over.scores;
    const score = t('kamertje.scoreLine', { a: Math.max(...sc), b: Math.min(...sc) });
    if (over.draw) return `${t('kamertje.draw')} ${score}`;
    if (setup.mode === 'cpu') return `${over.winner === 2 ? t('kamertje.cpuWins') : t('kamertje.youWin')} ${score}`;
    return `${t('kamertje.nameWins', { name: nameOf(over.winner) })} ${score}`;
  }

  function showEndCard() {
    const { over, setup } = game;
    const sc = over.scores;
    const title = over.draw ? t('kamertje.draw') : setup.mode === 'cpu' ? (over.winner === 2 ? t('kamertje.cpuWins') : t('kamertje.youWin')) : t('kamertje.nameWins', { name: nameOf(over.winner) });
    const score = t('kamertje.scoreLine', { a: Math.max(...sc), b: Math.min(...sc) });
    let text;
    let art;
    if (over.draw) {
      text = `${score} ${t('kamertje.drawText')}`;
      art = `<span class="kv-ov">${friendSvg(game.friends[0])}${friendSvg(game.friends[1])}</span>`;
    } else if (setup.mode === 'cpu' && over.winner === 2) {
      text = `${score} ${t('kamertje.cpuWinsText')}`;
      art = `<span class="kv-ov">${robotSvg()}</span>`;
    } else {
      text = `${score} ${t('kamertje.winText')}`;
      art = `<span class="kv-ov won">${friendSvg(game.friends[over.winner - 1])}</span>`;
    }
    const buttons = [[t('kamertje.again'), 'big primary', again]];
    if (setup.mode === 'cpu' && over.winner === 2) buttons.push([t('kamertje.undo'), 'big secondary', () => (shell.hideOverlay(), undoMove())]);
    if (endBoardOn()) buttons.push(boardButton(t, () => (shell.hideOverlay(), $('#kamertje-end').focus({ preventScroll: true }))));
    buttons.push([t('kamertje.menuBtn'), 'big secondary', () => shell.show('kamertje-menu')]);
    shell.showOverlay({ art, title, text, buttons });
  }

  /** Take back: against the computer the child's last line and the computer's lines after it; together the
   *  last line. Also after the end (the end line and Verder go). */
  function undoMove() {
    if (!canUndo()) return;
    cancelCpu(); // the computer was still thinking: its line is dropped
    cancelCard();
    shell.hideOverlay();
    clearPointer(); // a finger still on the board (the other hand tapped Zet terugnemen) draws nothing on the board taken back
    for (;;) {
      const h = game.history.pop();
      game.state = h.prev;
      if (!isCpu() || h.player === 1) break;
    }
    game.over = null;
    game.glow = [];
    game.glowBy = 0;
    game.fresh = [];
    game.said = '';
    updateBoard();
  }

  // ---------- touch, mouse and keys ----------

  /** The point under the finger in cells (0..cols across, 0..rows down). */
  function cellPoint(e) {
    const svg = $('#kamertje-board .kv-svg');
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: ((e.clientX - r.left) / r.width) * (game.cfg.cols + PAD * 2) - PAD, y: ((e.clientY - r.top) / r.height) * (game.cfg.rows + PAD * 2) - PAD };
  }
  /** Whether a point (cells) is off the board's paper, by more than OFF: a finger there has slid off. */
  const offBoard = (p) => !p || p.x < -PAD - OFF || p.y < -PAD - OFF || p.x > game.cfg.cols + PAD + OFF || p.y > game.cfg.rows + PAD + OFF;
  const cellPx = () => $('#kamertje-board .kv-svg').getBoundingClientRect().width / (game.cfg.cols + PAD * 2);

  /** What the finger on the board points at now: a tap's line before it slid, the slide's line after. */
  function aim(p) {
    const { cfg } = game;
    if (offBoard(p)) return { line: -1, to: null, off: true };
    const cell = cellPx();
    if (!pointer.slid && Math.hypot(p.x - pointer.down.x, p.y - pointer.down.y) >= Math.max(SLIDE_CELLS, SLIDE_PX / cell)) pointer.slid = true;
    if (!pointer.slid) return { line: tapLine(cfg, p.x, p.y, dotZone(cell)), to: null, off: false };
    return { line: dragLine(cfg, pointer.from, p.x, p.y), to: dragTarget(cfg, pointer.from, p.x, p.y), off: false };
  }

  /** Show what the finger points at: the dot it went down at, the line and the dot it goes to (a free one). */
  function showAim() {
    const { lines } = game.state;
    if (pointer.off) {
      // off the board: letting go draws nothing, so nothing is lit
      setPreview(-1);
      setLit([], []);
      return;
    }
    const free = pointer.line >= 0 && !lines[pointer.line];
    setPreview(free ? pointer.line : -1);
    const dots = [pointer.from];
    if (free && pointer.to) dots.push(pointer.to);
    if (free && !pointer.to) dots.length = 0; // a tap on a line: the line lights, not a dot
    setLit(dots, free ? [] : freeNeighbours(game.cfg, lines, pointer.from));
  }

  const boardEl = $('#kamertje-board');
  boardEl.addEventListener('pointerdown', (e) => {
    if (!game || game.over || pointer || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (busy() || !humanTurn()) {
      wiggle();
      return;
    }
    const p = cellPoint(e);
    if (!p) return;
    pointer = { id: e.pointerId, from: nearestDot(game.cfg, p.x, p.y).dot, down: p, slid: false, line: -1, to: null, off: false };
    try {
      boardEl.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic pointer: no capture, the events still come here */
    }
    Object.assign(pointer, aim(p));
    showAim();
  });
  boardEl.addEventListener('pointermove', (e) => {
    if (!pointer || e.pointerId !== pointer.id || !game) return;
    if (game.over || !humanTurn()) {
      clearPointer(); // the game moved on under the finger (a key, the end)
      return;
    }
    Object.assign(pointer, aim(cellPoint(e)));
    showAim();
  });
  boardEl.addEventListener('pointerup', (e) => {
    if (!pointer || e.pointerId !== pointer.id || !game) return;
    const p = cellPoint(e);
    const { line } = aim(p); // let go: the line the finger points at now (none when it slid off)
    const tapped = !pointer.slid;
    clearPointer();
    if (line >= 0) playLine(line);
    else if (tapped && !offBoard(p) && humanTurn()) {
      // a tap on a dot: how to draw a line
      game.said = t('kamertje.dragHint');
      updateTurn();
    }
  });
  const dropPointer = (e) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    clearPointer();
  };
  boardEl.addEventListener('pointercancel', dropPointer);
  boardEl.addEventListener('lostpointercapture', dropPointer);

  // the roving focus over the lines
  boardEl.addEventListener('keydown', (e) => {
    if (!game || !e.target.classList?.contains('kv-line')) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = Number(e.target.dataset.line);
    const n = stepLine(game.cfg, i, e.key);
    if (n === i) return;
    cursor = n;
    lineButtons[i].tabIndex = -1;
    lineButtons[n].tabIndex = 0;
    lineButtons[n].focus({ preventScroll: true });
  });

  $('#kamertje-undo').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${UNDO}</svg>`);
  $('#kamertje-undo').addEventListener('click', () => {
    tap();
    undoMove();
  });
  // Tafelstand (#366): the turn panel faces whose turn it is, two children together only
  const tafel = tafelstand({ gameId: meta.id, header: $('#screen-kamertje header'), side: $('#screen-kamertje .vier-side'), tap });
  const syncEnd = endButton($('#kamertje-end'), { tap, open: () => game?.over && (cancelCard(), showEndCard()) });
  $('#kamertje-back').addEventListener('click', () => {
    tap();
    leave();
  });

  /** The board -> the menu (the game is kept for this session: "keep playing"). */
  function leave() {
    shell.hideOverlay();
    cancelCpu(); // the computer draws again when the child comes back ("keep playing")
    cancelCard(); // a pending end card must not pop up over the menu
    clearPointer();
    shell.show('kamertje-menu');
  }

  function fitBoard() {
    if (!game) return;
    const stage = $('#kamertje-stage');
    const side = window.innerWidth > window.innerHeight * 1.2; // sideways phone: the turn panel beside the board
    stage.classList.toggle('side', side);
    const panel = $('#kamertje-stage .vier-side');
    const { cols, rows } = game.cfg;
    const w = stage.clientWidth - 16 - (side ? panel.offsetWidth + 14 : 0);
    const h = stage.clientHeight - 12 - (side ? 0 : panel.offsetHeight + 10);
    const k = uiScale(); // larger on a classroom display (js/groot.js)
    // as big as fits (MIN_CELL or more on every phone upright from 320 px; tests/smoke.py kamertje_layouts)
    const cell = Math.max(28 * k, Math.floor(Math.min(w / (cols + PAD * 2), h / (rows + PAD * 2), 120 * k)));
    $('#kamertje-board').style.setProperty('--cell', `${cell}px`);
    // the dots: a bit bigger on the big boards, so a small cell still has a clear dot
    dotR = +Math.min(0.17, Math.max(DOT_R, DOT_MIN_PX / cell)).toFixed(3);
    for (const d of document.querySelectorAll('#kamertje-board .kv-dots circle')) d.setAttribute('r', String(dotR));
    if (lit.dots.length || lit.hints.length) setLit(lit.dots, lit.hints);
  }

  const kvCell = () => parseFloat(getComputedStyle($('#kamertje-board')).getPropertyValue('--cell')) || 0;

  return {
    open() {
      shell.show('kamertje-menu');
    },
    leave,
    async init() {
      return true;
    },
    testHook() {
      return {
        choose: (setup) => {
          choice = { ...(choice || { ...savedSetup(), friends: savedFriends() }), ...setup };
          if (onScreen('kamertje-menu')) renderMenu();
        },
        start: (starter) => start(starter),
        tap: (i) => playLine(i),
        state: () =>
          game
            ? {
                lines: game.state.lines.slice(),
                boxes: game.state.boxes.slice(),
                turn: game.state.turn,
                busy: busy(),
                over: game.over,
                history: game.history.length,
                starter: game.starter,
                setup: { ...game.setup },
                friends: game.friends.slice(),
                scores: scores(game.state),
                canUndo: canUndo(),
                preview,
                cursor,
                lit: lit.dots.map(dotName),
                hints: lit.hints.map(dotName),
                cell: kvCell(),
                sizes: SIZE_IDS.filter(fits),
              }
            : null,
        undo: () => undoMove(),
        wins: () => wins(),
        seed: (n) => {
          cpuRand = mulberry32(n);
        },
      };
    },
  };
}
