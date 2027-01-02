// Planeten (Planets): a touchable solar system. The menu offers Het zonnestelsel (tap a planet for a
// card of facts, free) and rounds per age (rules.js). Every round starts with a solar system that turns
// a little under a finger (orbit.js; Mark, 7 Dec 2026: "een zonnestelsel ... dat een beetje te draaien is
// en dat de kleuter de planeten sleept"): the Sun in the middle, an orbit per planet, and the child drags
// each planet from the tray to its spot (or taps it and then the spot). 3-5: three or four planets that
// look nothing alike, every spot glowing with the ghost of its planet (free). 6-7: five or six planets
// from the Sun, the spots only rings of their size, then three questions (big or small, warm or cold,
// moons). 8-10: all eight, then four questions (the jump and the quiz). A drop near the right spot snaps
// in; on another spot the planet floats back gently, counted once, and its own spot glows stronger
// (never "wrong"). Every right answer says a real fact (facts.js, NASA Planetary Fact Sheet). The Sun,
// beside the line, cheers, looks curious (never sad) and has a party at the end. No timers, no voice;
// the sounds are the shell's. The turning follows the finger; on letting go it coasts a little (never
// fast) and, with reduced motion, not at all.
//
// Saved (games.planeten): stars per round (only ever raised), the how-to cards seen (`howSeen`), the
// last tier (`lastTier`) and the planets looked at in Het zonnestelsel (`seen`, a list of ids).
// Nothing else; the round in hand is kept while the app stays open.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, MAX_TRIES, ORBIT_TRIES, starsFor, fixedRound, placeFits, spotOf, placeOf, judge } from './rules.js';
import { orbitLayout, spotXY, dropSpot, dropNear, angleAt, turnBy, releaseSpin, coast, START_ROT, showSpeeds, SHOW_MS, SHOW_STILL_MS, SHOW_MAX_MS } from './orbit.js';
import { PLANET_IDS, PLANETS, MOONS, MOONS_AT_LEAST, moonsOf, jumpCm, widthRel, diameterRounded, yearLength, hasGround } from './facts.js';
import { planetSvg, ghostSvg, ringSvg, orbitSvg, orbitSunSvg, sunSvg, jumpSvg, tierArt, howSvg, drawSize, JUMP_UNIT } from './art.js';
import { SUN_ART } from './planet-art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell, optionCard } from '../../js/menu.js';
import { tagAges, levelShown } from '../../js/ages.js';
import { getLang } from '../../js/i18n.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 1100; // after the last planet of a 3-5 round is placed, before the end card
const DRAG_PX = 8;
const KEY_TURN = Math.PI / 12; // the arrow keys turn the solar system 15° a press
const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createPlaneten(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const seenPlanets = () => {
    const v = store.loadGameOption(meta.id, 'seen', []);
    return Array.isArray(v) ? v.filter((p) => PLANET_IDS.includes(p)) : [];
  };
  const lastTier = () => {
    const v = store.loadGameOption(meta.id, 'lastTier', 't1');
    return TIER_IDS.includes(v) ? v : 't1';
  };
  const locked = (tier) => meta.isLocked({ tier }, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // game: { mode: 'orbit' | 'quiz' | 'explore', tier, roundId, qs, i, mistakes, done, said, mood,
  //   orbit: { kind: 'orbit' | 'moons' (6-7), hosts (the moons' planets), planets (the owner of each spot:
  //     a planet, or for 'moons' a moon), tray, help, lay (null for 'moons'), rot, placed (Set), sel,
  //     tries: { [planet]: drops not on its spot }, counted (Set), helped (Set), hint (the planet whose
  //     spot glows stronger), total, full, show (3-5: the planets going round the Sun once full) },
  //   quiz: { tried (Set), tries, help, answered, counted } }
  let game = null;
  let plays = 0;
  let timer = null;
  let drag = null; // a planet carried from the tray
  let spin = null; // a finger turning the solar system
  let coastToken = 0;
  let built = null; // the round the solar system on screen was built for
  let floating = null; // the planet floating back to the tray
  let showToken = 0; // 3-5: the planets going round the Sun after the round is done

  shell.unlock.onChange(() => {
    if (onScreen('planeten-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'planeten-menu') renderMenu();
    if (name !== 'planeten') {
      endDrag();
      endSpin();
    }
  });
  shell.onLangChange(() => {
    if (onScreen('planeten-menu')) renderMenu();
    if (game) render();
  });

  // ---------- words ----------

  const cap = (s) => (s ? s[0].toLocaleUpperCase(getLang() === 'tr' ? 'tr-TR' : undefined) + s.slice(1) : s); // Turkish i → İ
  const pname = (p) => t(`planeten.p.${p}`);
  const the = (p) => t(`planeten.the.${p}`);
  const vars = (p, more = {}) => ({ name: pname(p), the: the(p), The: cap(the(p)), ...more });
  const num = (n) => (getLang() === 'en' ? String(n) : String(n).replace('.', ',')); // a decimal comma in Dutch, German, French, Spanish, Czech, Swedish and Turkish
  const big = (n) => n.toLocaleString({ nl: 'nl-NL', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR', uk: 'uk-UA' }[getLang()] || 'en-GB');
  const height = (cm) => (cm >= 100 ? t('planeten.m', { n: num(Math.round(cm / 10) / 10) }) : t('planeten.cm', { n: cm }));

  /** The fact a question is about, for planet p. */
  function fact(p, prop) {
    const f = PLANETS[p];
    if (prop === 'size') {
      if (p === 'aarde') return t('planeten.fact.sizeEarth', { km: big(diameterRounded(p)) });
      return widthRel(p) >= 2 ? t('planeten.fact.sizeBig', vars(p, { n: widthRel(p) })) : t('planeten.fact.sizeSmall', vars(p, { km: big(diameterRounded(p)) }));
    }
    if (prop === 'temp') {
      const s = f.temp >= 0 ? t('planeten.fact.tempWarm', vars(p, { n: f.temp })) : t('planeten.fact.tempCold', vars(p, { n: -f.temp }));
      return p === 'venus' ? `${s} ${t('planeten.fact.venusHot')}` : s;
    }
    if (prop === 'moons') return t(`planeten.moons.${p}`);
    if (prop === 'jump') {
      const s = t(hasGround(p) ? 'planeten.fact.jump' : 'planeten.fact.jumpGas', vars(p, { h: height(jumpCm(p)) }));
      return MOONS[p] ? `${s} ${t('planeten.moonOf', vars(p, { host: the(MOONS[p].planet) }))}` : s;
    }
    if (prop === 'distance') {
      return f.distance < 1000 ? t('planeten.fact.distanceM', vars(p, { n: Math.round(f.distance) })) : t('planeten.fact.distanceB', vars(p, { n: num(Math.round(f.distance / 100) / 10) }));
    }
    if (prop === 'year') {
      const y = yearLength(p);
      if (p === 'aarde') return t('planeten.fact.yearEarth', { n: y.n });
      return t(y.unit === 'days' ? 'planeten.fact.yearDays' : 'planeten.fact.yearYears', vars(p, { n: y.n }));
    }
    return '';
  }

  /** What a moon is known for, said when it reaches its planet (widths from facts.js). */
  function moonFact(m) {
    const d = MOONS[m].diameter;
    return t(`planeten.moonFact.${m}`, { km: big(d >= 1000 ? Math.round(d / 100) * 100 : d) });
  }

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#planeten-menu');
    box.textContent = '';
    if (game && !game.done && game.mode !== 'explore') {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'planeten-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('planeten.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('planeten');
        render();
      });
      box.appendChild(cont);
    }
    const ex = optionCard({ art: planetSvg('saturnus', { scale: 1, cls: 'pl-card-svg' }), title: t('planeten.explore'), sub: t('planeten.exploreSub'), cls: 'wide pl-explore-opt' });
    ex.id = 'planeten-explore';
    ex.addEventListener('click', () => {
      tap();
      explore();
    });
    box.appendChild(ex);
    const got = stars();
    let nextMarked = false;
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('planeten.tierLine', { age: TIERS[tier].age, what: t(`planeten.tier.${tier}`) })));
      const art = document.createElement('div');
      art.className = 'pl-tier-art';
      art.innerHTML = tierArt(tier);
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = tier;
      tagAges(TIERS[tier].age, line, art, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const k = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !k && !nextMarked && levelShown(TIERS[tier].age);
        if (next) nextMarked = true;
        const b = levelCell({ num: r, stars: k, locked: isLocked, next });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('planeten.roundLocked', { n: r }) : k ? t('planeten.roundStars', { n: r, stars: k }) : t('planeten.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      if (!locked(tier)) box.appendChild(art);
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#planeten-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('planeten.lockedLead'));
  }

  // ---------- rounds ----------

  function startRound(id) {
    const [tier, r] = String(id).split('-');
    if (!TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(tier)) return offer();
    plays++;
    clearTimeout(timer);
    endDrag();
    endSpin();
    sunStill();
    if (lastTier() !== tier) store.saveGameOption(meta.id, 'lastTier', tier);
    const { orbit, qs } = fixedRound(id);
    game = { mode: 'orbit', tier, roundId: id, qs, i: 0, mistakes: 0, done: false, said: null, mood: 'happy', quiz: null };
    game.orbit = {
      kind: orbit.kind,
      hosts: orbit.hosts || null,
      big: !!orbit.big,
      planets: orbit.planets,
      tray: orbit.tray.slice(),
      help: orbit.help,
      lay: orbit.kind === 'moons' ? null : orbitLayout(orbit.planets.length, !!orbit.big),
      rot: START_ROT,
      placed: new Set(),
      sel: null,
      tries: {},
      counted: new Set(),
      helped: new Set(),
      hint: null,
      total: orbit.tray.length,
      full: false,
      show: null,
    };
    shell.show('planeten');
    render();
    howCard(tier);
  }

  function explore() {
    plays++;
    clearTimeout(timer);
    endDrag();
    endSpin();
    sunStill();
    game = { mode: 'explore', tier: null, roundId: null, qs: [], i: 0, mistakes: 0, done: false, said: null, mood: 'happy' };
    shell.show('planeten');
    render();
    howCard('explore');
  }

  function howCard(key) {
    if (seenHow()[key]) return;
    shell.showOverlay({
      art: howSvg(),
      title: t('planeten.howTitle'),
      speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
      text: t(`planeten.how.${key}`),
      buttons: [
        [
          t('common.ok'),
          'big primary',
          () => {
            store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [key]: true });
            shell.hideOverlay();
          },
        ],
      ],
    });
  }

  function newQuestion() {
    game.quiz = { tried: new Set(), tries: 0, help: false, answered: false, counted: false };
    game.said = null;
    game.mood = 'happy';
  }

  function leave() {
    clearTimeout(timer);
    // left while the 3-5 planets were going round the Sun: the round is done, its stars kept (no card)
    if (game && game.mode === 'orbit' && game.orbit.full && !game.qs.length && !game.done) {
      game.done = true;
      store.recordStars(meta.id, game.roundId, starsFor(game.mistakes));
    }
    endDrag();
    endSpin();
    sunStill();
    shell.hideOverlay();
    if (game?.mode === 'explore') game = null;
    shell.show('planeten-menu');
  }
  $('#planeten-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const q = () => game.qs[game.i];

  function render() {
    if (!game) return;
    const scr = $('#screen-planeten');
    const mode = game.mode;
    scr.dataset.mode = mode;
    $('#pl-sub').textContent = mode === 'explore' ? '' : t('planeten.age', { age: TIERS[game.tier].age });
    $('#pl-title').textContent = mode === 'explore' ? t('planeten.explore') : t('planeten.title', { n: game.roundId.split('-')[1] });
    $('#pl-work').hidden = mode === 'quiz';
    $('#pl-sky').hidden = mode !== 'explore';
    $('#pl-orbit').hidden = mode !== 'orbit';
    $('#pl-ask').hidden = mode !== 'quiz';
    $('#pl-next').hidden = !(mode === 'quiz' && game.quiz.answered);
    $('#pl-go').hidden = !(mode === 'orbit' && game.orbit.full && game.qs.length);
    $('#pl-go').textContent = t('planeten.toQuestions');
    $('#pl-scale').hidden = mode === 'quiz';
    if (mode === 'quiz') renderQuiz();
    else if (mode === 'orbit') renderOrbit();
    else renderSky();
    renderTray();
    renderDots();
    renderSun();
    if (mode === 'quiz') $('#pl-q').textContent = question();
    $('#pl-status').textContent = game.said || lead();
    $('#pl-status').classList.toggle('said', !!game.said);
    if (mode === 'orbit') fitOrbit();
  }

  function lead() {
    if (game.mode === 'explore') return t('planeten.leadExplore');
    if (game.mode === 'orbit') {
      if (game.orbit.kind === 'moons') return game.orbit.sel ? t('planeten.pickMoon', vars(game.orbit.sel)) : t('planeten.leadMoons');
      if (game.orbit.sel) return t('planeten.pick', vars(game.orbit.sel));
      return game.orbit.help === 'ghost' ? t('planeten.leadGhost') : t('planeten.leadRing');
    }
    return t('planeten.tapAnswer');
  }

  /** The question in hand (t2, t3), shown above its options the whole time. */
  function question() {
    const qq = q();
    if (qq.kind === 'jump-height') return t(hasGround(qq.subject) ? 'planeten.q.jump-height' : 'planeten.q.jump-heightGas', vars(qq.subject));
    if (qq.subject) return t(`planeten.q.${qq.kind}`, vars(qq.subject));
    return t(`planeten.q.${qq.kind}`);
  }

  // Het zonnestelsel: the eight planets in a row from the Sun, a tap opens a card of facts
  function renderSky() {
    const sky = $('#pl-sky');
    sky.setAttribute('aria-label', t('planeten.sky'));
    if (!sky.dataset.built) {
      sky.textContent = '';
      const sun = document.createElement('div');
      sun.className = 'pl-sky-sun';
      sun.setAttribute('aria-hidden', 'true');
      sun.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${SUN_ART}</svg>`;
      sky.appendChild(sun);
      PLANET_IDS.forEach((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pl-slot filled';
        b.dataset.i = String(i);
        b.innerHTML = `<span class="pl-slot-pic">${planetSvg(p)}</span><span class="pl-slot-name"></span>`;
        sky.appendChild(b);
      });
      sky.dataset.built = '1';
    }
    const seen = new Set(seenPlanets());
    for (const b of sky.querySelectorAll('.pl-slot')) {
      const i = Number(b.dataset.i);
      const p = PLANET_IDS[i];
      b.querySelector('.pl-slot-name').textContent = pname(p);
      b.classList.toggle('seen', seen.has(p));
      b.setAttribute('aria-label', `${pname(p)}, ${t('planeten.number', { n: i + 1 })}`);
    }
  }

  // ---------- the turning solar system ----------

  const orrery = () => $('#pl-orbit .pl-orrery');

  /** Build the solar system of the round in hand (once per round): the orbits, the Sun, a spot per planet. */
  function buildOrbit() {
    const o = game.orbit;
    const key = `${plays}:${game.roundId}`;
    if (built === key && $('#pl-orbit').firstElementChild) return;
    built = key;
    const box = $('#pl-orbit');
    box.textContent = '';
    box.dataset.kind = o.kind;
    if (o.kind === 'moons') return buildMoons(box);
    const sys = document.createElement('div');
    sys.className = `pl-orrery${o.big ? ' big' : ''}`;
    sys.innerHTML = orbitSvg(o.lay) + `<div class="pl-orbit-sun" aria-hidden="true">${orbitSunSvg(o.lay.disc)}</div>`;
    const size = `${(o.lay.spot * 100).toFixed(2)}%`; // a spot is 2 × spot of half the square wide
    o.planets.forEach((p, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-spot';
      b.dataset.k = String(k);
      b.dataset.p = p;
      b.style.width = size;
      b.style.height = size;
      sys.appendChild(b);
    });
    box.appendChild(sys);
    fitOrbit();
  }

  /** 6-7: a row per planet, its picture and name with how many moons, and a spot per moon of the round
   *  beside it (countable: one, two, four). */
  function buildMoons(box) {
    const o = game.orbit;
    const wrap = document.createElement('div');
    wrap.className = 'pl-moons';
    wrap.dataset.n = String(o.hosts.length);
    for (const h of o.hosts) {
      const row = document.createElement('div');
      row.className = 'pl-host';
      row.dataset.host = h;
      row.innerHTML = `<span class="pl-host-pic">${planetSvg(h, { scale: h === 'saturnus' ? 1 : 0.92 })}</span><span class="pl-host-text"><span class="pl-host-name"></span><span class="pl-host-count"></span></span><span class="pl-host-spots"></span>`;
      const spots = row.querySelector('.pl-host-spots');
      o.planets.forEach((m, k) => {
        if (MOONS[m].planet !== h) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pl-spot pl-moon-spot';
        b.dataset.k = String(k);
        b.dataset.p = m;
        spots.appendChild(b);
      });
      wrap.appendChild(row);
    }
    box.appendChild(wrap);
  }

  /** The words beside each planet of the moons: its name and how many moons it has (a giant: "4 of more
   *  than 90"). */
  function renderHosts() {
    for (const row of document.querySelectorAll('#pl-orbit .pl-host')) {
      const h = row.dataset.host;
      const n = moonsOf(h).length;
      row.querySelector('.pl-host-name').textContent = pname(h);
      row.querySelector('.pl-host-count').textContent = MOONS_AT_LEAST[h] ? t('planeten.hostSome', { n, total: MOONS_AT_LEAST[h] }) : t(n === 1 ? 'planeten.hostOne' : 'planeten.hostCount', { n });
    }
  }

  /** The solar system is a square as big as its room allows (set in px; the spots are % of it). */
  function fitOrbit() {
    const box = $('#pl-orbit');
    const sys = orrery();
    if (!sys || box.hidden) return;
    const s = Math.floor(Math.min(box.clientWidth, box.clientHeight));
    if (s > 0) {
      sys.style.width = `${s}px`;
      sys.style.height = `${s}px`;
    }
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitOrbit()).observe($('#pl-orbit'));

  /** Put every spot where the turn puts it, and turn the stars with it. */
  function placeSpots() {
    const o = game?.orbit;
    if (o?.kind === 'moons') return;
    const sys = orrery();
    if (!o || !sys) return;
    for (const b of sys.querySelectorAll('.pl-spot')) {
      const k = Number(b.dataset.k);
      const [x, y] = spotXY(o.lay, k, o.rot + (o.show ? o.show[k] : 0));
      b.style.left = `${(50 + x * 50).toFixed(3)}%`;
      b.style.top = `${(50 + y * 50).toFixed(3)}%`;
    }
    sys.querySelector('.pl-stars')?.setAttribute('transform', `rotate(${((o.rot * 180) / Math.PI).toFixed(2)})`);
  }

  /** The planet whose own spot glows stronger now: the one carried or chosen, if it has had its tries. */
  function hinted() {
    const o = game.orbit;
    const now = drag?.moving ? drag.p : o.sel;
    // carrying or holding a planet: only its own spot may glow stronger, never another planet's
    if (now) return o.helped.has(now) && !o.placed.has(now) ? now : null;
    return o.hint && !o.placed.has(o.hint) ? o.hint : null;
  }

  function renderOrbit() {
    buildOrbit();
    const o = game.orbit;
    const box = $('#pl-orbit');
    box.setAttribute('aria-label', t(o.kind === 'moons' ? 'planeten.moonsBox' : 'planeten.orbit'));
    const strong = hinted();
    for (const b of box.querySelectorAll('.pl-spot')) {
      const k = Number(b.dataset.k);
      const p = o.planets[k];
      const filled = o.placed.has(p);
      const ghost = o.help === 'ghost' || o.helped.has(p);
      const want = filled ? `filled:${p}` : ghost ? `ghost:${p}` : `ring:${p}`;
      if (b.dataset.drawn !== want) {
        b.innerHTML = filled ? planetSvg(p, { scale: spotScale(p) }) : ghost ? ghostSvg(p) : ringSvg(p);
        b.dataset.drawn = want;
      }
      b.classList.toggle('filled', filled);
      b.classList.toggle('open', !filled && o.help === 'ghost');
      b.classList.toggle('strong', !filled && strong === p);
      b.disabled = filled || game.done || o.full;
      if (o.kind === 'moons') {
        const host = { host: the(MOONS[p].planet) };
        if (filled) b.setAttribute('aria-label', t('planeten.moonFull', { name: pname(p), ...host }));
        else if (strong === p) b.setAttribute('aria-label', t('planeten.moonGlow', { hint: t(`planeten.hint.${p}`), the: the(p), ...host }));
        else b.setAttribute('aria-label', t('planeten.moonEmpty', { hint: t(`planeten.hint.${p}`), ...host }));
        continue;
      }
      const n = placeOf(p) + 1;
      if (filled) b.setAttribute('aria-label', t('planeten.slotFull', { n, name: pname(p) }));
      else if (strong === p) b.setAttribute('aria-label', t('planeten.slotGlow', { n, hint: t(`planeten.hint.${p}`), the: the(p) }));
      else if (ghost) b.setAttribute('aria-label', t('planeten.slotEmpty', { n, hint: t(`planeten.hint.${p}`) }));
      else b.setAttribute('aria-label', t('planeten.slotRing', { n }));
    }
    if (o.kind === 'moons') renderHosts();
    placeSpots();
    orrery()?.classList.toggle('solved', !!o.full && !game.qs.length);
  }
  /** How big a planet (or moon) is drawn on its spot and in the tray: its own size, never too small to see. */
  const spotScale = (p) => (MOONS[p] ? Math.max(0.44, drawSize(p) * 1.1) : Math.max(0.72, drawSize(p) * 1.05));

  function renderTray() {
    const tray = $('#pl-tray');
    tray.textContent = '';
    if (game.mode !== 'orbit' || game.orbit.full) {
      tray.hidden = true;
      return;
    }
    const o = game.orbit;
    tray.hidden = false;
    tray.dataset.n = String(o.tray.length);
    tray.setAttribute('aria-label', t(o.kind === 'moons' ? 'planeten.trayMoons' : 'planeten.tray'));
    for (const p of o.tray) {
      if (o.placed.has(p)) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-opt pl-opt-planet';
      b.dataset.p = p;
      b.innerHTML = `${planetSvg(p, { scale: spotScale(p) })}<span class="pl-opt-name">${pname(p)}</span>`;
      b.setAttribute('aria-pressed', String(o.sel === p));
      b.classList.toggle('sel', o.sel === p);
      if (drag?.p === p || floating === p) b.classList.add('lifted');
      tray.appendChild(b);
    }
  }

  function renderQuiz() {
    const qq = q();
    const scene = $('#pl-scene');
    if (qq.kind === 'jump-height') {
      const p = qq.subject;
      const jumped = game.quiz.answered;
      scene.innerHTML = jumpSvg(p, { cm: jumpCm(p), jumped, gas: !hasGround(p) });
      // the jump rises from the ground to its height (CSS, only without reduced motion): px are user units in SVG
      scene.querySelector('.pl-jumper')?.style.setProperty('--pl-drop', `${(Math.min(400, jumpCm(p)) * JUMP_UNIT).toFixed(1)}px`);
      scene.setAttribute('aria-label', jumped ? fact(p, 'jump') : t(hasGround(p) ? 'planeten.q.jump-height' : 'planeten.q.jump-heightGas', vars(p)));
      scene.hidden = false;
      scene.classList.add('jump');
    } else if (qq.subject) {
      scene.innerHTML = planetSvg(qq.subject, { scale: 1 });
      scene.setAttribute('aria-label', pname(qq.subject));
      scene.hidden = false;
      scene.classList.remove('jump');
    } else {
      scene.textContent = '';
      scene.hidden = true;
      scene.classList.remove('jump');
    }
    const box = $('#pl-options');
    box.textContent = '';
    box.setAttribute('aria-label', t('planeten.options'));
    box.dataset.type = qq.type;
    qq.options.forEach((o, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pl-opt ${qq.type === 'planet' ? 'pl-opt-planet' : 'pl-opt-num'}`;
      b.dataset.k = String(k);
      if (qq.type === 'planet') {
        b.innerHTML = `${planetSvg(o, { scale: o === 'saturnus' ? 1 : MOONS[o] ? Math.max(0.6, drawSize(o)) : 0.85 })}<span class="pl-opt-name">${pname(o)}</span>`;
      } else {
        const label = qq.prop === 'jump' ? height(o) : String(o);
        b.innerHTML = `<span class="pl-opt-num-text">${label}</span>`;
      }
      const tried = game.quiz.tried.has(k);
      b.disabled = tried || game.quiz.answered;
      b.classList.toggle('tried', tried);
      b.classList.toggle('glow', game.quiz.help && k === qq.answer && !game.quiz.answered);
      b.classList.toggle('right', game.quiz.answered && k === qq.answer);
      box.appendChild(b);
    });
    $('#pl-next').textContent = game.i + 1 >= game.qs.length ? t('planeten.toEnd') : t('planeten.next');
  }

  function renderDots() {
    const dots = $('#pl-dots');
    if (game.mode === 'explore') {
      const seen = seenPlanets();
      dots.innerHTML = PLANET_IDS.map((p) => `<i class="${seen.includes(p) ? 'on' : ''}"></i>`).join('');
      dots.setAttribute('aria-label', seen.length >= 8 ? t('planeten.seenAll') : t('planeten.seen', { n: seen.length }));
      return;
    }
    if (game.mode === 'orbit') {
      const o = game.orbit;
      const done = o.placed.size;
      dots.innerHTML = o.tray.map((_, k) => `<i class="${k < done ? 'on' : ''}${k === done ? ' now' : ''}"></i>`).join('');
      dots.setAttribute('aria-label', t(o.kind === 'moons' ? 'planeten.progressMoons' : 'planeten.progressOrder', { n: done, total: o.total }));
      return;
    }
    let s = '';
    for (let k = 0; k < game.qs.length; k++) s += `<i class="${k < game.i || (k === game.i && game.quiz.answered) ? 'on' : ''}${k === game.i ? ' now' : ''}"></i>`;
    dots.innerHTML = s;
    dots.setAttribute('aria-label', t('planeten.progress', { n: Math.min(game.i + 1, game.qs.length), total: game.qs.length }));
  }

  // ---------- the Sun beside the line ----------

  function renderSun() {
    const el = $('#pl-sun');
    if (el.dataset.mood !== game.mood) el.innerHTML = sunSvg(game.mood);
    el.dataset.mood = game.mood;
    el.classList.toggle('party', game.mood === 'party');
  }
  function sunMoves(cls) {
    const el = $('#pl-sun');
    el.classList.remove('hop', 'tilt');
    void el.offsetWidth;
    el.classList.add(cls);
    el.dataset.move = cls;
  }
  const sunStill = () => $('#pl-sun').classList.remove('hop', 'tilt');
  for (const type of ['animationend', 'animationcancel']) {
    $('#pl-sun').addEventListener(type, (e) => {
      if (e.animationName === 'pl-hop' || e.animationName === 'pl-tilt') sunStill();
    });
  }

  // ---------- placing a planet ----------

  const playing = () => game && !game.done && onScreen('planeten') && !overlayUp();
  const placing = () => playing() && game.mode === 'orbit' && !game.orbit.full;

  function select(p) {
    if (!placing() || game.orbit.placed.has(p)) return;
    const o = game.orbit;
    const focused = document.activeElement?.closest?.('#pl-tray .pl-opt');
    o.sel = o.sel === p ? null : p;
    if (o.sel && o.helped.has(o.sel)) o.hint = o.sel;
    game.said = null;
    game.mood = 'happy';
    render();
    // the tray is drawn anew: a keyboard keeps its place on the same planet
    if (focused) $(`#pl-tray .pl-opt[data-p="${p}"]`)?.focus();
  }

  /** Planet p put on spot k (by a drop or a tap on the spot). */
  function place(p, k) {
    if (!placing()) return;
    const o = game.orbit;
    if (!p) {
      game.said = t(o.kind === 'moons' ? 'planeten.pickFirstMoon' : 'planeten.pickFirst');
      render();
      return;
    }
    if (o.placed.has(p) || o.placed.has(o.planets[k])) return;
    if (placeFits(o, p, k)) {
      o.placed.add(p);
      o.sel = null;
      if (o.hint === p) o.hint = null;
      game.said = o.kind === 'moons' ? `${t('planeten.right')} ${moonFact(p)}` : t('planeten.placed', vars(p, { n: placeOf(p) + 1 }));
      game.mood = 'cheer';
      sfx.chime();
      const wasOnSpot = document.activeElement?.closest?.('.pl-spot');
      if (o.tray.every((x) => o.placed.has(x))) {
        o.full = true;
        if (game.qs.length) game.said = `${game.said} ${t(o.kind === 'moons' ? 'planeten.moonsDone' : 'planeten.orbitDone')}`;
        else game.said = `${game.said} ${t(o.big && !reduced() ? 'planeten.roundGo' : 'planeten.orbitDone')}`;
      }
      render();
      sunMoves('hop');
      orrery()?.querySelector(`.pl-spot[data-k="${k}"]`)?.classList.add('pop');
      if (o.full && !game.qs.length) {
        const token = plays;
        clearTimeout(timer);
        // 3-5: the planets go slowly round the Sun before the end card (with reduced motion the Sun glows)
        const wait = o.big ? (reduced() ? SHOW_STILL_MS : SHOW_MS) : NEXT_MS;
        if (o.big && !reduced()) startShow();
        timer = setTimeout(() => {
          if (token === plays && game && !game.done) finish();
        }, wait);
      } else if (o.full) {
        $('#pl-go').focus();
      } else if (wasOnSpot) {
        // the next planet in the tray gets the focus, so a keyboard keeps going
        $('#pl-tray .pl-opt')?.focus();
      }
      return;
    }
    o.tries[p] = (o.tries[p] || 0) + 1;
    if (!o.counted.has(p)) {
      game.mistakes += 1;
      o.counted.add(p);
    }
    if (o.tries[p] >= ORBIT_TRIES[game.tier]) {
      o.helped.add(p);
      o.hint = p;
    }
    o.sel = p;
    const hint = t(`planeten.hint.${o.planets[k]}`);
    if (o.kind === 'moons') game.said = o.helped.has(p) ? t('planeten.moonNotHereHelp', vars(p, { hint })) : t('planeten.moonNotHere', { hint });
    else game.said = o.helped.has(p) ? t('planeten.notHereHelp', vars(p, { hint })) : t('planeten.notHere', { hint });
    game.mood = 'curious';
    sfx.boop();
    render();
    sunMoves('tilt');
    $(`#pl-tray .pl-opt[data-p="${p}"]`)?.classList.add('bounce');
  }

  /** After the solar system (6-7, 8-10): on to the questions. */
  function toQuestions() {
    if (!playing() || game.mode !== 'orbit' || !game.orbit.full || !game.qs.length) return;
    endSpin();
    game.mode = 'quiz';
    game.i = 0;
    newQuestion();
    render();
    $('#pl-options .pl-opt')?.focus();
  }
  $('#pl-go').addEventListener('click', () => {
    tap();
    toQuestions();
  });

  function showFacts(p) {
    if (!game || game.mode !== 'explore' || overlayUp()) return;
    const seen = seenPlanets();
    if (!seen.includes(p)) store.saveGameOption(meta.id, 'seen', [...seen, p]);
    sfx.plink();
    const f = PLANETS[p];
    const lines = [t('planeten.number', { n: placeOf(p) + 1 }) + '.', fact(p, 'size'), fact(p, 'temp'), t(`planeten.moons.${p}`), fact(p, 'year'), t(`planeten.${f.kind}`, vars(p))];
    if (p !== 'aarde') lines.push(fact(p, 'jump')); // the jump is compared with 50 cm on the Earth
    shell.showOverlay({
      art: `<div class="pl-ov-planet">${planetSvg(p, { scale: 1 })}</div>`,
      title: pname(p),
      text: lines.join(' '),
      buttons: [[t('planeten.close'), 'big primary', () => (shell.hideOverlay(), render())]],
    });
    render();
  }

  // Het zonnestelsel: a tap on a planet opens its card
  $('#pl-sky').addEventListener('click', (e) => {
    const b = e.target.closest('.pl-slot');
    if (!b || !game || game.mode !== 'explore') return;
    tap();
    showFacts(PLANET_IDS[Number(b.dataset.i)]);
  });

  // ---------- the solar system under a finger: turning it, and taps on its spots ----------

  /** A point on the screen in the solar system's units (the centre 0,0, the edge 1), or null. */
  function toOrbit(cx, cy) {
    const sys = orrery();
    if (!sys) return null;
    const r = sys.getBoundingClientRect();
    if (!r.width) return null;
    const h = r.width / 2;
    return [(cx - (r.left + h)) / h, (cy - (r.top + r.height / 2)) / h];
  }

  const orbitBox = $('#pl-orbit');
  let eatOrbit = false;
  orbitBox.addEventListener('pointerdown', (e) => {
    if (!game || game.mode !== 'orbit' || !playing() || spin || drag || (e.button ?? 0) > 0) return;
    if (game.orbit.full && game.orbit.big) return; // 3-5 done: the planets go round by themselves now
    e.preventDefault();
    sfx.unlock();
    stopCoast();
    orbitBox.setPointerCapture?.(e.pointerId);
    const spot = e.target.closest('.pl-spot');
    const at = game.orbit.kind === 'moons' ? null : toOrbit(e.clientX, e.clientY);
    spin = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      moving: false,
      k: spot && !spot.disabled ? Number(spot.dataset.k) : null,
      a: at ? angleAt(at[0], at[1], game.orbit.lay.sun) : null,
      samples: [{ t: e.timeStamp, rot: game.orbit.rot }],
    };
  });
  orbitBox.addEventListener('pointermove', (e) => {
    if (!spin || spin.id !== e.pointerId || !game?.orbit) return;
    e.preventDefault();
    if (!spin.moving && Math.hypot(e.clientX - spin.x0, e.clientY - spin.y0) > DRAG_PX) spin.moving = true;
    if (!spin.moving || game.orbit.kind === 'moons') return;
    const at = toOrbit(e.clientX, e.clientY);
    const a = at ? angleAt(at[0], at[1], game.orbit.lay.sun) : null;
    if (a !== null && spin.a !== null) game.orbit.rot += turnBy(spin.a, a);
    spin.a = a;
    spin.samples.push({ t: e.timeStamp, rot: game.orbit.rot });
    if (spin.samples.length > 12) spin.samples.shift();
    placeSpots();
  });
  orbitBox.addEventListener('pointerup', (e) => {
    if (!spin || spin.id !== e.pointerId) return;
    const s = spin;
    spin = null;
    eatOrbit = true;
    setTimeout(() => (eatOrbit = false), 0); // the click that follows comes in this task, or not at all
    if (!s.moving) {
      if (s.k !== null && placing()) {
        tap();
        place(game.orbit.sel, s.k);
      }
      return;
    }
    if (game.orbit.kind === 'moons') return;
    s.samples.push({ t: e.timeStamp, rot: game.orbit.rot });
    const v = releaseSpin(s.samples, reduced());
    if (v) startCoast(v);
  });
  orbitBox.addEventListener('pointercancel', (e) => {
    if (spin?.id === e.pointerId) endSpin();
  });
  // a click without a pointer (the keyboard, a screen reader) on a spot puts the chosen planet there
  orbitBox.addEventListener('click', (e) => {
    if (eatOrbit && e.detail !== 0) {
      eatOrbit = false;
      return;
    }
    const b = e.target.closest('.pl-spot');
    if (!b || b.disabled || !placing()) return;
    tap();
    place(game.orbit.sel, Number(b.dataset.k));
  });
  // the arrow keys turn it too (it needs no turning to be finished)
  orbitBox.addEventListener('keydown', (e) => {
    if (!game?.orbit || game.mode !== 'orbit' || game.orbit.kind === 'moons' || game.orbit.full || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    stopCoast();
    game.orbit.rot += e.key === 'ArrowLeft' ? -KEY_TURN : KEY_TURN;
    placeSpots();
  });
  for (const type of ['touchstart', 'touchmove']) orbitBox.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });

  function endSpin() {
    spin = null;
    stopCoast();
    showToken++;
  }

  // on letting go the system coasts a little and slows down (never with reduced motion: releaseSpin is 0)
  let coastV = 0;
  function startCoast(v) {
    const token = ++coastToken;
    coastV = v;
    let last = null;
    const step = (now) => {
      if (token !== coastToken || !game?.orbit || game.mode !== 'orbit') return;
      const dt = last === null ? 16 : Math.min(64, now - last);
      last = now;
      game.orbit.rot += coastV * dt;
      coastV = coast(coastV, dt);
      placeSpots();
      if (coastV) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function stopCoast() {
    coastToken++;
    coastV = 0;
  }

  /** 3-5, the round done: every planet goes slowly round the Sun on its own orbit (never with reduced
   *  motion), until the round is left or another starts. */
  function startShow() {
    const o = game.orbit;
    const token = ++showToken;
    const speeds = showSpeeds(o.lay);
    o.show = speeds.map(() => 0);
    let last = null;
    let first = null;
    const step = (now) => {
      if (token !== showToken || game?.orbit !== o) return;
      if (first === null) first = now;
      // never for ever: it stops after SHOW_MAX_MS, or when the page is in the background
      if (now - first > SHOW_MAX_MS || document.hidden) return;
      const dt = last === null ? 16 : Math.min(64, now - last);
      last = now;
      speeds.forEach((v, k) => (o.show[k] += v * dt));
      placeSpots();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- the tray: a tap chooses a planet; a drag carries it to a spot ----------
  // Taps are handled on pointerup (the click after a drag does not always come), the click that
  // follows is eaten; a click without a pointer (the keyboard) chooses.
  let eat = false;
  const tray = $('#pl-tray');
  tray.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.pl-opt');
    if (!btn || btn.disabled || !placing() || drag || spin || (e.button ?? 0) > 0) return;
    e.preventDefault();
    sfx.unlock();
    if (floating) endDrag(); // a planet still floating back is home at once
    tray.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, p: btn.dataset.p, x0: e.clientX, y0: e.clientY, moving: false, btn };
  });
  tray.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault();
    const ghost = $('#pl-drag');
    if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > DRAG_PX) {
      drag.moving = true;
      ghost.classList.remove('back');
      ghost.innerHTML = planetSvg(drag.p, { scale: spotScale(drag.p) });
      // carried at the size of its spot, so the child sees how it fits
      const sys = orrery();
      const spotEl = $(`#pl-orbit .pl-spot[data-p="${drag.p}"]`);
      const s = sys ? sys.getBoundingClientRect().width * game.orbit.lay.spot : spotEl ? spotEl.getBoundingClientRect().width : drag.btn.getBoundingClientRect().width;
      ghost.style.width = `${s}px`;
      ghost.style.height = `${s}px`;
      ghost.hidden = false;
      drag.btn.classList.add('lifted');
      if (game.orbit.helped.has(drag.p)) game.orbit.hint = drag.p;
      renderOrbit();
    }
    if (drag.moving) ghost.style.transform = `translate(${e.clientX - ghost.offsetWidth / 2}px, ${e.clientY - ghost.offsetHeight / 2}px)`;
  });
  tray.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    eat = true;
    setTimeout(() => (eat = false), 0); // the click that follows comes in this task, or not at all
    if (!d.moving) {
      endDrag();
      tap();
      select(d.p);
      return;
    }
    const o = game?.orbit;
    const own = o ? spotOf(o, d.p) : -1;
    const open = o ? o.planets.map((p) => !o.placed.has(p)) : [];
    let k = null;
    if (o?.kind === 'moons' && own >= 0) {
      // the moons' spots measured on the screen (px)
      const pts = o.planets.map((_, i) => mid($(`#pl-orbit .pl-spot[data-k="${i}"]`)));
      const r = $(`#pl-orbit .pl-spot[data-k="${own}"]`).getBoundingClientRect().width / 2;
      k = dropNear(pts, r, e.clientX, e.clientY, own, open);
    } else if (o && own >= 0) {
      const at = toOrbit(e.clientX, e.clientY);
      k = at ? dropSpot(o.lay, o.rot, at[0], at[1], own, open) : null;
    }
    if (k === own && k !== null) {
      endDrag();
      place(d.p, k);
      return;
    }
    floatBack(d);
    if (k === null) {
      sfx.click();
      renderOrbit();
    } else place(d.p, k);
  });
  tray.addEventListener('pointercancel', (e) => {
    if (drag?.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (d?.moving) floatBack(d);
    else endDrag();
  });
  tray.addEventListener('click', (e) => {
    const btn = e.target.closest('.pl-opt');
    if (eat && e.detail !== 0) {
      eat = false;
      return;
    }
    if (btn && !btn.disabled && game?.mode === 'orbit') {
      tap();
      select(btn.dataset.p);
    }
  });
  for (const type of ['touchstart', 'touchmove']) tray.addEventListener(type, (e) => e.cancelable && e.target.closest?.('.pl-opt') && e.preventDefault(), { passive: false });

  /** The carried planet floats gently back to the tray (at once with reduced motion). */
  let backTimer = null;
  function floatBack(d) {
    const ghost = $('#pl-drag');
    const btn = $(`#pl-tray .pl-opt[data-p="${d.p}"]`) || d.btn;
    if (reduced() || ghost.hidden || !btn?.isConnected) {
      endDrag();
      return;
    }
    const r = btn.getBoundingClientRect();
    floating = d.p;
    ghost.classList.add('back');
    ghost.style.transform = `translate(${r.left + r.width / 2 - ghost.offsetWidth / 2}px, ${r.top + r.height / 2 - ghost.offsetHeight / 2}px)`;
    clearTimeout(backTimer);
    backTimer = setTimeout(() => !drag && endDrag(), 600); // the end of the float (transitionend may not come)
  }
  $('#pl-drag').addEventListener('transitionend', () => {
    if (!drag) endDrag();
  });

  function endDrag() {
    clearTimeout(backTimer);
    drag = null;
    floating = null;
    for (const b of document.querySelectorAll('#pl-tray .pl-opt.lifted')) b.classList.remove('lifted');
    const ghost = $('#pl-drag');
    ghost.hidden = true;
    ghost.classList.remove('back');
    ghost.textContent = '';
  }

  $('#pl-tray').addEventListener('animationend', (e) => e.target.closest?.('.pl-opt')?.classList.remove('bounce'));
  $('#pl-orbit').addEventListener('animationend', (e) => e.target.closest?.('.pl-spot')?.classList.remove('pop'));

  // ---------- t2 and t3: answering ----------

  function answer(k) {
    if (!playing() || game.mode !== 'quiz') return;
    const qq = q();
    const g = game.quiz;
    if (g.answered || g.tried.has(k) || !(k >= 0 && k < qq.options.length)) return;
    const about = qq.subject || qq.options[qq.answer];
    if (judge(qq, k) === 'right') {
      g.answered = true;
      game.said = `${t('planeten.right')} ${fact(about, qq.prop)}`;
      game.mood = 'cheer';
      sfx.chime();
      render();
      sunMoves('hop');
      $('#pl-next').focus();
      return;
    }
    g.tried.add(k);
    g.tries += 1;
    if (!g.counted) {
      game.mistakes += 1;
      g.counted = true;
    }
    if (g.tries >= MAX_TRIES[game.tier] || g.tried.size >= qq.options.length - 1) g.help = true;
    const o = qq.options[k];
    const tail = g.help ? t('planeten.tryHelp') : t('planeten.try');
    let why;
    if (qq.type === 'planet') why = fact(o, qq.prop);
    else if (qq.prop === 'jump') why = t(jumpCm(qq.subject) > o ? 'planeten.tryHigher' : 'planeten.tryLower', vars(qq.subject, { h: height(o) }));
    else why = t('planeten.tryMoons', vars(qq.subject));
    game.said = `${why} ${tail}`;
    game.mood = 'curious';
    sfx.boop();
    render();
    sunMoves('tilt');
    $(`#pl-options .pl-opt[data-k="${k}"]`)?.classList.add('bounce');
  }

  $('#pl-options').addEventListener('click', (e) => {
    const b = e.target.closest('.pl-opt');
    if (!b || b.disabled) return;
    tap();
    answer(Number(b.dataset.k));
  });
  $('#pl-options').addEventListener('animationend', (e) => e.target.closest?.('.pl-opt')?.classList.remove('bounce'));

  function nextQuestion() {
    if (!game || game.done || game.mode !== 'quiz' || !game.quiz.answered) return;
    if (game.i + 1 >= game.qs.length) return finish();
    game.i += 1;
    newQuestion();
    render();
  }
  $('#pl-next').addEventListener('click', () => {
    tap();
    nextQuestion();
  });

  // ---------- the end of a round ----------

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  function finish() {
    clearTimeout(timer);
    if (!game || game.done) return;
    game.done = true;
    game.mood = 'party';
    spin = null;
    stopCoast(); // the 3-5 planets keep going round the Sun behind the end card
    endDrag();
    renderSun();
    const n = starsFor(game.mistakes);
    store.recordStars(meta.id, game.roundId, n);
    const g = game;
    const buttons = [];
    let text = g.qs.length ? t(g.orbit?.kind === 'moons' ? 'planeten.winMoons' : 'planeten.winBoth', { total: g.qs.length }) : t('planeten.winOrder');
    const next = nextRoundId(g.roundId);
    if (next && !locked(next.split('-')[0])) buttons.push([t('planeten.nextRound'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
    else if (next) {
      text = `${text} ${t('planeten.lastFree')}`;
      buttons.push([t('planeten.more'), 'big primary', () => (shell.show('planeten-menu'), offer())]);
    }
    buttons.push([t('planeten.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('planeten.rounds'), 'big secondary', () => shell.show('planeten-menu')]);
    sfx.win();
    shell.showOverlay({
      art: `<div class="pl-ov-end"><div class="pl-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><div class="pl-ov-sun pl-sun party">${sunSvg('party')}</div></div>`,
      title: t(`planeten.win${n}`),
      text,
      buttons,
    });
  }

  /** The centre of an element on screen. */
  const mid = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('planeten-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            mode: game.mode,
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            n: game.qs.length,
            q: game.mode === 'quiz' ? JSON.parse(JSON.stringify(q())) : null,
            orbit: game.orbit && {
              kind: game.orbit.kind,
              hosts: game.orbit.hosts && game.orbit.hosts.slice(),
              big: game.orbit.big,
              show: game.orbit.show && game.orbit.show.slice(),
              planets: game.orbit.planets.slice(),
              tray: game.orbit.tray.slice(),
              help: game.orbit.help,
              placed: [...game.orbit.placed],
              sel: game.orbit.sel,
              helped: [...game.orbit.helped],
              hint: hinted(),
              rot: game.orbit.rot,
              full: game.orbit.full,
              spinning: !!coastV,
            },
            quiz: game.quiz && { tried: [...game.quiz.tried], tries: game.quiz.tries, help: game.quiz.help, answered: game.quiz.answered },
            mistakes: game.mistakes,
            done: game.done,
            mood: game.mood,
          },
        start: (id) => startRound(id),
        explore: () => explore(),
        /** Het zonnestelsel: the centre of planet i's place. */
        slotAt: (i) => mid($(`#pl-sky .pl-slot[data-i="${i}"]`)),
        /** The turning solar system: the centre of planet p's spot as it is turned now. */
        spotAt: (p) => mid($(`#pl-orbit .pl-spot[data-p="${p}"]`)),
        /** The centre of the solar system and its half width (CSS px). */
        orbitAt: () => {
          const r = orrery().getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2];
        },
        trayAt: (p) => mid($(`#pl-tray .pl-opt[data-p="${p}"]`)),
        optAt: (k) => mid($(`#pl-options .pl-opt[data-k="${k}"]`)),
        saved: () => ({ stars: stars(), howSeen: seenHow(), lastTier: lastTier(), seen: seenPlanets() }),
      };
    },
  };
}
