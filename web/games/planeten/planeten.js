// Planeten (Planets): a touchable solar system. The menu offers Het zonnestelsel (tap a planet for a
// card of facts, free) and rounds per age (rules.js): 3-5 put the planets in order from the Sun (drag
// a planet to its place, or tap it and then the place; each place shows the faint ghost of its planet),
// 6-7 big or small, warm or cold, how many moons, 8-10 the jump ("on Earth you jump 50 cm: how high on
// Mars?") and a quiz. Every right answer says a real fact (facts.js, NASA Planetary Fact Sheet). Never
// wrong: what does not fit is greyed with a kind line (the fact of what was chosen), counted once,
// and after MAX_TRIES the right one glows. The Sun, beside the line, cheers, looks curious (never sad)
// and has a party at the end. Questions wait for "Volgende vraag" (time to read the fact): no timers,
// no voice; the sounds are the shell's.
//
// Saved (games.planeten): stars per round (only ever raised), the how-to cards seen (`howSeen`), the
// last tier (`lastTier`) and the planets looked at in Het zonnestelsel (`seen`, a list of ids).
// Nothing else; the round in hand is kept while the app stays open.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, MAX_TRIES, starsFor, fixedRound, placeFits, placeOf, judge } from './rules.js';
import { PLANET_IDS, PLANETS, jumpCm, widthRel, diameterRounded, yearLength, hasGround } from './facts.js';
import { planetSvg, ghostSvg, sunSvg, jumpSvg, tierArt, howSvg } from './art.js';
import { SUN_ART } from './planet-art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell, optionCard } from '../../js/menu.js';
import { getLang } from '../../js/i18n.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 1100; // after a planet is placed, before the line asks for the next (t1 only)
const DRAG_PX = 8;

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

  // game: { mode: 'order' | 'quiz' | 'explore', tier, roundId, qs, i, mistakes, done, said, mood,
  //   order: { tray, placed (Set), sel, tried: { [planet]: Set of places }, counted (Set), help (Set) },
  //   quiz: { tried (Set), tries, help, answered, counted } }
  let game = null;
  let plays = 0;
  let timer = null;
  let drag = null;

  shell.unlock.onChange(() => {
    if (onScreen('planeten-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'planeten-menu') renderMenu();
    if (name !== 'planeten') endDrag();
  });
  shell.onLangChange(() => {
    if (onScreen('planeten-menu')) renderMenu();
    if (game) render();
  });

  // ---------- words ----------

  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const pname = (p) => t(`planeten.p.${p}`);
  const the = (p) => t(`planeten.the.${p}`);
  const vars = (p, more = {}) => ({ name: pname(p), the: the(p), The: cap(the(p)), ...more });
  const num = (n) => (getLang() === 'nl' ? String(n).replace('.', ',') : String(n));
  const big = (n) => n.toLocaleString(getLang() === 'nl' ? 'nl-NL' : 'en-GB');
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
    if (prop === 'jump') return t(hasGround(p) ? 'planeten.fact.jump' : 'planeten.fact.jumpGas', vars(p, { h: height(jumpCm(p)) }));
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
      box.appendChild(menuLine(t('planeten.tierLine', { age: TIERS[tier].age, what: t(`planeten.tier.${tier}`) })));
      const art = document.createElement('div');
      art.className = 'pl-tier-art';
      art.innerHTML = tierArt(tier);
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = tier;
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const k = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !k && !nextMarked;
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
    sunStill();
    if (lastTier() !== tier) store.saveGameOption(meta.id, 'lastTier', tier);
    const qs = fixedRound(id);
    game = { mode: tier === 't1' ? 'order' : 'quiz', tier, roundId: id, qs, i: 0, mistakes: 0, done: false, said: null, mood: 'happy' };
    if (game.mode === 'order') game.order = { tray: qs[0].tray.slice(), placed: new Set(qs[0].placed), sel: null, tried: {}, counted: new Set(), help: new Set(), total: qs[0].tray.length };
    else newQuestion();
    shell.show('planeten');
    render();
    howCard(tier);
  }

  function explore() {
    plays++;
    clearTimeout(timer);
    endDrag();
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
    endDrag();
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
    scr.dataset.mode = game.mode;
    $('#pl-sub').textContent = game.mode === 'explore' ? '' : t('planeten.age', { age: TIERS[game.tier].age });
    $('#pl-title').textContent = game.mode === 'explore' ? t('planeten.explore') : t('planeten.title', { n: game.roundId.split('-')[1] });
    $('#pl-work').hidden = game.mode === 'quiz';
    $('#pl-ask').hidden = game.mode !== 'quiz';
    $('#pl-next').hidden = !(game.mode === 'quiz' && game.quiz.answered);
    $('#pl-scale').hidden = game.mode === 'quiz';
    if (game.mode === 'quiz') {
      renderQuiz();
    } else {
      renderSky();
      renderTray();
    }
    renderDots();
    renderSun();
    if (game.mode === 'quiz') $('#pl-q').textContent = question();
    $('#pl-status').textContent = game.said || lead();
    $('#pl-status').classList.toggle('said', !!game.said);
  }

  function lead() {
    if (game.mode === 'explore') return t('planeten.leadExplore');
    if (game.mode === 'order') return game.order.sel ? t('planeten.pick', vars(game.order.sel)) : t('planeten.leadOrder');
    return t('planeten.tapAnswer');
  }

  /** The question in hand (t2, t3), shown above its options the whole time. */
  function question() {
    const qq = q();
    if (qq.kind === 'jump-height') return t(hasGround(qq.subject) ? 'planeten.q.jump-height' : 'planeten.q.jump-heightGas', vars(qq.subject));
    if (qq.subject) return t(`planeten.q.${qq.kind}`, vars(qq.subject));
    return t(`planeten.q.${qq.kind}`);
  }

  function renderSky() {
    const sky = $('#pl-sky');
    sky.setAttribute('aria-label', t('planeten.sky'));
    if (!sky.dataset.built) {
      sky.textContent = '';
      const sun = document.createElement('div');
      sun.className = 'pl-sky-sun';
      sun.setAttribute('aria-hidden', 'true');
      sky.appendChild(sun);
      PLANET_IDS.forEach((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pl-slot';
        b.dataset.i = String(i);
        b.innerHTML = '<span class="pl-slot-pic"></span><span class="pl-slot-name"></span>';
        sky.appendChild(b);
      });
      sky.dataset.built = '1';
    }
    $('#pl-sky .pl-sky-sun').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${SUN_ART}</svg>`;
    const seen = new Set(seenPlanets());
    for (const b of sky.querySelectorAll('.pl-slot')) {
      const i = Number(b.dataset.i);
      const p = PLANET_IDS[i];
      const filled = game.mode === 'explore' || game.order.placed.has(p);
      const glow = game.mode === 'order' && !filled && game.order.sel === p && game.order.help.has(p);
      const tried = game.mode === 'order' && game.order.sel && game.order.tried[game.order.sel]?.has(i);
      b.querySelector('.pl-slot-pic').innerHTML = filled ? planetSvg(p) : ghostSvg(p);
      b.querySelector('.pl-slot-name').textContent = filled ? pname(p) : '';
      b.classList.toggle('filled', filled);
      b.classList.toggle('glow', !!glow);
      b.classList.toggle('tried', !!tried);
      b.classList.toggle('seen', game.mode === 'explore' && seen.has(p));
      b.disabled = game.mode === 'order' && (filled || game.done);
      const n = i + 1;
      if (game.mode === 'explore') b.setAttribute('aria-label', `${pname(p)}, ${t('planeten.number', { n })}`);
      else if (filled) b.setAttribute('aria-label', t('planeten.slotFull', { n, name: pname(p) }));
      else if (glow) b.setAttribute('aria-label', t('planeten.slotGlow', { n, hint: t(`planeten.hint.${p}`), the: the(game.order.sel) }));
      else b.setAttribute('aria-label', t('planeten.slotEmpty', { n, hint: t(`planeten.hint.${p}`) }));
    }
  }

  function renderTray() {
    const tray = $('#pl-tray');
    tray.textContent = '';
    if (game.mode === 'explore') {
      tray.hidden = true;
      return;
    }
    tray.hidden = false;
    tray.setAttribute('aria-label', t('planeten.tray'));
    for (const p of game.order.tray) {
      if (game.order.placed.has(p)) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-opt pl-opt-planet';
      b.dataset.p = p;
      b.innerHTML = `${planetSvg(p, { scale: Math.max(0.75, DRAW(p)) })}<span class="pl-opt-name">${pname(p)}</span>`;
      b.setAttribute('aria-pressed', String(game.order.sel === p));
      b.classList.toggle('sel', game.order.sel === p);
      tray.appendChild(b);
    }
  }
  const DRAW = (p) => (p === 'saturnus' ? 1 : 0.85);

  function renderQuiz() {
    const qq = q();
    const scene = $('#pl-scene');
    if (qq.kind === 'jump-height') {
      const p = qq.subject;
      const jumped = game.quiz.answered;
      scene.innerHTML = jumpSvg(p, { cm: jumpCm(p), jumped, gas: !hasGround(p) });
      // the jump rises from the ground to its height (CSS, only without reduced motion): px are user units in SVG
      scene.querySelector('.pl-jumper')?.style.setProperty('--pl-drop', `${Math.min(150, jumpCm(p))}px`);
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
        b.innerHTML = `${planetSvg(o, { scale: o === 'saturnus' ? 1 : 0.85 })}<span class="pl-opt-name">${pname(o)}</span>`;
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
      const seen = seenPlanets().length;
      dots.innerHTML = PLANET_IDS.map((p) => `<i class="${seenPlanets().includes(p) ? 'on' : ''}"></i>`).join('');
      dots.setAttribute('aria-label', seen >= 8 ? t('planeten.seenAll') : t('planeten.seen', { n: seen }));
      return;
    }
    if (game.mode === 'order') {
      const o = game.order;
      const done = o.tray.filter((p) => o.placed.has(p)).length;
      dots.innerHTML = o.tray.map((_, k) => `<i class="${k < done ? 'on' : ''}${k === done ? ' now' : ''}"></i>`).join('');
      dots.setAttribute('aria-label', t('planeten.progressOrder', { n: done, total: o.total }));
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

  // ---------- t1: placing ----------

  const playing = () => game && !game.done && onScreen('planeten') && !overlayUp();

  function select(p) {
    if (!playing() || game.mode !== 'order' || game.order.placed.has(p)) return;
    game.order.sel = game.order.sel === p ? null : p;
    game.said = null;
    game.mood = 'happy';
    render();
  }

  function place(p, i) {
    if (!playing() || game.mode !== 'order') return;
    const o = game.order;
    if (!p) {
      game.said = t('planeten.pickFirst');
      render();
      return;
    }
    if (o.placed.has(p) || o.placed.has(PLANET_IDS[i])) return;
    if (placeFits(p, i)) {
      o.placed.add(p);
      o.sel = null;
      game.said = t('planeten.placed', vars(p, { n: i + 1 }));
      game.mood = 'cheer';
      sfx.chime();
      render();
      sunMoves('hop');
      const slot = $(`#pl-sky .pl-slot[data-i="${i}"]`);
      slot?.classList.add('pop');
      if (o.tray.every((x) => o.placed.has(x))) {
        const token = plays;
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (token === plays && game && !game.done) finish();
        }, NEXT_MS);
      } else {
        // the next planet in the tray gets the focus, so a keyboard keeps going
        const next = $('#pl-tray .pl-opt');
        if (next && document.activeElement === slot) next.focus();
      }
      return;
    }
    (o.tried[p] = o.tried[p] || new Set()).add(i);
    if (!o.counted.has(p)) {
      game.mistakes += 1;
      o.counted.add(p);
    }
    if (o.tried[p].size >= MAX_TRIES.t1) o.help.add(p);
    o.sel = p;
    const hint = t(`planeten.hint.${PLANET_IDS[i]}`);
    game.said = o.help.has(p) ? t('planeten.notHereHelp', vars(p, { hint })) : t('planeten.notHere', { hint });
    game.mood = 'curious';
    sfx.boop();
    render();
    sunMoves('tilt');
    $(`#pl-tray .pl-opt[data-p="${p}"]`)?.classList.add('bounce');
  }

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

  // the sky: a tap on a place puts the chosen planet there (or, in Het zonnestelsel, opens its card)
  $('#pl-sky').addEventListener('click', (e) => {
    const b = e.target.closest('.pl-slot');
    if (!b || b.disabled || !game) return;
    tap();
    const i = Number(b.dataset.i);
    if (game.mode === 'explore') showFacts(PLANET_IDS[i]);
    else place(game.order.sel, i);
  });

  // the tray (t1): a tap chooses a planet; a drag carries it, dropped on a place it is put there.
  // Taps are handled on pointerup (the click after a drag does not always come), the click that
  // follows is eaten; a click without a pointer (the keyboard) chooses.
  let eat = false;
  const tray = $('#pl-tray');
  tray.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.pl-opt');
    if (!btn || btn.disabled || !playing() || game.mode !== 'order' || drag || (e.button ?? 0) > 0) return;
    e.preventDefault();
    sfx.unlock();
    tray.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, p: btn.dataset.p, x0: e.clientX, y0: e.clientY, moving: false, btn };
  });
  tray.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault();
    if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > DRAG_PX) {
      drag.moving = true;
      const ghost = $('#pl-drag');
      ghost.innerHTML = planetSvg(drag.p, { scale: DRAW(drag.p) });
      const r = drag.btn.getBoundingClientRect();
      const s = Math.min(r.width, r.height);
      ghost.style.width = `${s}px`;
      ghost.style.height = `${s}px`;
      ghost.hidden = false;
      drag.btn.classList.add('lifted');
    }
    if (drag.moving) {
      const ghost = $('#pl-drag');
      ghost.style.transform = `translate(${e.clientX - ghost.offsetWidth / 2}px, ${e.clientY - ghost.offsetHeight / 2}px)`;
    }
  });
  tray.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    endDrag();
    eat = true;
    if (!d.moving) {
      tap();
      select(d.p);
      return;
    }
    const i = slotAtPoint(e.clientX, e.clientY);
    if (i === null) {
      sfx.click();
      return;
    }
    if (game.order.placed.has(PLANET_IDS[i])) {
      sfx.click();
      return;
    }
    place(d.p, i);
  });
  tray.addEventListener('pointercancel', endDrag);
  tray.addEventListener('click', (e) => {
    const btn = e.target.closest('.pl-opt');
    if (eat) {
      eat = false;
      return;
    }
    if (btn && !btn.disabled && game?.mode === 'order') {
      tap();
      select(btn.dataset.p);
    }
  });
  for (const type of ['touchstart', 'touchmove']) tray.addEventListener(type, (e) => e.cancelable && e.target.closest?.('.pl-opt') && e.preventDefault(), { passive: false });

  function endDrag() {
    if (drag?.btn) drag.btn.classList.remove('lifted');
    drag = null;
    const ghost = $('#pl-drag');
    ghost.hidden = true;
    ghost.textContent = '';
  }

  /** The place under a point (CSS px), with a little room around each, or null. */
  function slotAtPoint(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const b of document.querySelectorAll('#pl-sky .pl-slot')) {
      const r = b.getBoundingClientRect();
      const pad = 10;
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) continue;
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < bestD) {
        bestD = d;
        best = Number(b.dataset.i);
      }
    }
    return best;
  }

  $('#pl-tray').addEventListener('animationend', (e) => e.target.closest?.('.pl-opt')?.classList.remove('bounce'));
  $('#pl-sky').addEventListener('animationend', (e) => e.target.closest?.('.pl-slot')?.classList.remove('pop'));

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
    renderSun();
    const n = starsFor(game.mistakes);
    store.recordStars(meta.id, game.roundId, n);
    const g = game;
    const buttons = [];
    let text = g.mode === 'order' ? t('planeten.winOrder') : t('planeten.winQuiz', { total: g.qs.length });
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
            order: game.order && { tray: game.order.tray.slice(), placed: [...game.order.placed], sel: game.order.sel, help: [...game.order.help] },
            quiz: game.quiz && { tried: [...game.quiz.tried], tries: game.quiz.tries, help: game.quiz.help, answered: game.quiz.answered },
            mistakes: game.mistakes,
            done: game.done,
            mood: game.mood,
          },
        start: (id) => startRound(id),
        explore: () => explore(),
        slotAt: (i) => {
          const r = $(`#pl-sky .pl-slot[data-i="${i}"]`).getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        trayAt: (p) => {
          const r = $(`#pl-tray .pl-opt[data-p="${p}"]`).getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        optAt: (k) => {
          const r = $(`#pl-options .pl-opt[data-k="${k}"]`).getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        saved: () => ({ stars: stars(), howSeen: seenHow(), lastTier: lastTier(), seen: seenPlanets() }),
      };
    },
  };
}
