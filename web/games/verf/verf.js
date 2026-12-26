// Verf mengen (Mixing Paint): paint mixes like real paint (mix.js), and a child learns how. Pots
// stand below a wooden palette; a tap on a pot (or a drag onto the palette) puts its paint on, and
// the colour swirls into a new one with its name under it. 3-5: two pots make a third colour, and a
// goal card ("Maak groen" with a frog) asks for one; 6-7: drop by drop to a target colour, white for
// lighter, black for darker, with a calm meter ("Bijna!"); 8-10: the colour wheel, its in-between
// colours and "which two colours made this brown?". The studio (full version) mixes freely.
//
// Never "wrong": a pair that makes another colour is only named, counted once per question; after
// MAX_TRIES the right pots glow. Drop by drop, the line says what to add (or to take a drop back)
// and after TIP_AFTER drops the recipe shows. Every colour is named on screen and in the live line
// (screen readers), every target is described in words, and with Patronen on every paint carries
// the marks of its pigments, so the game can be played without telling colours apart. No timers,
// no voice; the sounds are the shell's.
//
// Saved (games.verf): stars per round (only ever raised), random rounds per tier, the how-to cards
// seen, the last tier (`lastTier`) and Patronen (`patterns`). The round in hand is kept while the
// app stays open.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, MAX_TRIES, TIP_AFTER, STUDIO_POTS, PAIRS, starsFor, makeRound, hashSeed, judgePair, addDrop, undoDrop, matched, dropKind, pickKind, pairDrops, stepFor } from './rules.js';
import { mix, nameOf, meterLevel, potFits, wheelPos, cleanDrops, totalDrops, WHEEL, hueOf } from './mix.js';
import { potSvg, paletteSvg, swatchSvg, dropSvg, wheelSvg, thingSvg, tierArt, howSvg, studioArt, patternsArt, blobSvg } from './art.js';
import * as store from '../../js/storage.js';
import { growHandle } from '../../js/groeibeloning.js';
import { newSeed, randomCard } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { getLang } from '../../js/i18n.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell, optionCard } from '../../js/menu.js';
import { tagAges, shownOr, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 2000;
const WIPE_MS = 1700;
const DRAG_PX = 8;
// a capital in the language's own way (Turkish i -> İ); nl/en/de/fr/es as before
const UPPER_LOCALE = { cs: 'cs-CZ', sv: 'sv-SE', tr: 'tr-TR' };
const upper = (ch) => (UPPER_LOCALE[getLang()] ? ch.toLocaleUpperCase(UPPER_LOCALE[getLang()]) : ch.toUpperCase());
const cap = (s) => (s ? upper(s[0]) + s.slice(1) : s);

export function createVerf(shell) {
  // Groeiend plantje of diertje (flag 'ouders-groeien'): does nothing unless the shell gives it (groeibeloning.js)
  const grow = growHandle(shell, 'verf');
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const randomDone = () => store.loadRandomSolved(meta.id);
  const patterns = () => store.loadGameOption(meta.id, 'patterns', false) === true;
  const lastTier = () => {
    const v = store.loadGameOption(meta.id, 'lastTier', 't1');
    return TIER_IDS.includes(v) ? v : 't1';
  };
  const locked = (tier) => meta.isLocked({ tier }, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { tier, roundId, seed, qs, i, mistakes, studio, ...the question in hand (newQuestion) }
  let game = null;
  let plays = 0;
  let timer = null;
  let drag = null;
  let swirlNow = null; // the two colours of the swirl on the next palette drawing, once
  let tipNow = false; // the tip has just come: the line says it once

  shell.unlock.onChange(() => {
    if (onScreen('verf-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'verf-menu') renderMenu();
    if (name !== 'verf') endDrag();
  });
  shell.onLangChange(() => {
    if (onScreen('verf-menu')) renderMenu();
    if (game) {
      // a line holds names in the old language: say the mix again, or the question's lead
      game.said = dropKind(game.q) && totalDrops(game.drops) && !game.filled ? mixLine() : null;
      render();
    }
  });

  // ---------- names ----------

  /** The name of a mix as shown ('lichtblauw', 'roze'); '' for an empty palette. */
  function colourName(drops) {
    const n = nameOf(drops);
    if (!n.id) return '';
    if (n.id === 'roze') return t('verf.c.roze');
    if (!n.tone) return t(`verf.c.${n.hue}`);
    return t(`verf.tone.${n.tone}`, { c: t(`verf.c.${n.hue}`) });
  }
  const potName = (pot) => t(`verf.c.${pot}`);
  const andList = (parts) => (parts.length <= 1 ? parts[0] || '' : parts.length === 2 ? t('verf.and', { a: parts[0], b: parts[1] }) : t('verf.and', { a: parts.slice(0, -1).join(', '), b: parts[parts.length - 1] }));
  /** "2 druppels geel en 1 druppel rood", the bigger amounts first. */
  function dropsText(drops) {
    const d = Object.entries(cleanDrops(drops)).sort((a, b) => b[1] - a[1]);
    return andList(d.map(([pot, n]) => t(n === 1 ? 'verf.drop1' : 'verf.dropN', { n, c: potName(pot) })));
  }
  /** The neighbours on the wheel of a step. */
  const around = (step) => [WHEEL[(step + 11) % 12], WHEEL[(step + 1) % 12]].map((h) => t(`verf.c.${h}`));
  /** A target in words: where it sits, or what it is lighter or darker than. */
  function describe(recipe) {
    const n = nameOf(recipe);
    if (n.hue === 'grijs') return t('verf.desc.grey');
    const base = t(`verf.c.${n.hue}`);
    if (n.tone === 'licht') return t('verf.desc.lighter', { c: cap(base) });
    if (n.tone === 'donker') return t('verf.desc.darker', { c: cap(base) });
    const step = WHEEL.indexOf(n.hue);
    const [a, b] = around(step);
    return game?.q?.kind === 'tertiary' ? t('verf.desc.wheel', { a, b }) : t('verf.desc.between', { a, b });
  }

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#verf-menu');
    box.textContent = '';
    if (game && !game.done && !game.studio) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'verf-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('verf.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('verf');
        if (game.filled) nextQuestion();
        else render();
      });
      box.appendChild(cont);
    }
    const pat = optionCard({ art: patternsArt(), title: t('verf.patterns'), sub: t('verf.patternsSub'), pressed: patterns(), cls: 'wide vm-patterns-opt' });
    pat.id = 'verf-patterns';
    pat.addEventListener('click', () => {
      tap();
      store.saveGameOption(meta.id, 'patterns', !patterns());
      renderMenu();
      $('#verf-patterns')?.focus();
    });
    box.appendChild(pat);
    const studio = optionCard({ art: studioArt(), title: t('verf.studio'), sub: t('verf.studioSub'), locked: !owned(), cls: 'wide vm-studio-opt' });
    studio.id = 'verf-studio';
    studio.addEventListener('click', () => {
      tap();
      openStudio();
    });
    box.appendChild(studio);
    const rtier = shownOr(lastTier(), TIER_IDS, (k) => TIERS[k].age); // Leeftijden: never a level outside a parent's ages
    const rgrid = document.createElement('div');
    rgrid.className = 'level-grid klok-grid';
    rgrid.appendChild(
      randomCard({
        t,
        tap,
        title: `${t('verf.random')} · ${t(`verf.short.${rtier}`)}`,
        locked: !owned(),
        solved: randomDone()[rtier] || 0,
        done: true,
        onPlay: () => playRandom(rtier),
        onLocked: () => shell.offerUnlock(t('verf.randomLead')),
      }),
    );
    box.appendChild(rgrid);
    const got = stars();
    let nextMarked = false;
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('verf.tierLine', { age: TIERS[tier].age, what: t(`verf.tier.${tier}`) })));
      const art = document.createElement('div');
      art.className = 'vm-tier-art';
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
        b.setAttribute('aria-label', isLocked ? t('verf.roundLocked', { n: r }) : k ? t('verf.roundStars', { n: r, stars: k }) : t('verf.roundOpen', { n: r }));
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

  $('#verf-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  const offer = () => shell.offerUnlock(t('verf.lockedLead'));

  // ---------- rounds ----------

  function startRound(id) {
    const [tier, r] = String(id).split('-');
    if (!TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(tier)) return offer();
    begin({ tier, roundId: id, seed: hashSeed(`verf:${id}`) });
  }

  function playRandom(tier, seed = null) {
    if (!owned()) return shell.offerUnlock(t('verf.randomLead'));
    if (!TIER_IDS.includes(tier)) return;
    begin({ tier, roundId: null, seed: seed ?? newSeed() });
  }

  function openStudio() {
    if (meta.isLocked({ studio: true }, owned())) return shell.offerUnlock(t('verf.studioLead'));
    plays++;
    clearTimeout(timer);
    endDrag();
    grow.off(); // the studio is free mixing, no set: no plant
    game = { studio: true, tier: null, roundId: null, qs: [{ kind: 'studio', pots: STUDIO_POTS.slice() }], i: 0, mistakes: 0, done: false };
    newQuestion();
    shell.show('verf');
    render();
    howCard('studio');
  }

  function begin({ tier, roundId, seed }) {
    plays++;
    clearTimeout(timer);
    endDrag();
    if (lastTier() !== tier) store.saveGameOption(meta.id, 'lastTier', tier);
    game = { tier, roundId, seed, qs: makeRound({ tier, seed }), i: 0, mistakes: 0, done: false, studio: false };
    newQuestion();
    shell.show('verf');
    render();
    grow.start(ROUND_LEN, $('#vm-dots')); // Groeiend plantje of diertje: a step per colour made
    howCard(tier);
  }

  function howCard(key) {
    if (seenHow()[key]) return;
    shell.showOverlay({
      art: howSvg(key === 'studio' ? 't3' : key),
      title: key === 'studio' ? t('verf.studio') : t('verf.howTitle'),
      speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
      text: t(`verf.how.${key}`),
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
    Object.assign(game, {
      q: game.qs[game.i],
      dollops: [], // 3-5: the pots on the palette (at most two)
      drops: {}, // 6-10 and the studio: drops per pot
      order: [], // the pots in the order their drops went on (for Eentje terug)
      spent: 0, // drops put on in this question, taken back or not
      tried: new Set(), // 3-5 goals: pairs tried ("geel+rood"); brown and wheel: option indexes
      tries: 0,
      help: false,
      tip: false,
      filled: false,
      counted: false,
      busy: false, // a pair that is not it yet is shown for a moment before the palette is wiped
      said: null, // [key, params] of the line, or null for the question's lead
      pick: null, // brown and wheel: the option shown on the palette
    });
  }

  function leave() {
    clearTimeout(timer);
    endDrag();
    if (game?.busy) wipe();
    shell.hideOverlay();
    shell.show('verf-menu');
  }
  $('#verf-back').addEventListener('click', () => {
    tap();
    leave();
  });

  /** A mistake counts once per question. */
  function countOnce() {
    if (game.counted || game.studio) return;
    game.counted = true;
    game.mistakes += 1;
  }

  // ---------- drawing ----------

  const q = () => game.q;

  function render() {
    if (!game) return;
    const qq = q();
    const scr = $('#screen-verf');
    scr.dataset.kind = qq.kind;
    scr.dataset.tier = game.tier || 'studio';
    scr.classList.toggle('vm-patterns', patterns());
    $('#vm-sub').textContent = game.studio ? '' : t('verf.age', { age: TIERS[game.tier].age });
    $('#vm-title').textContent = game.studio ? t('verf.studio') : game.roundId ? t('verf.title', { n: game.roundId.split('-')[1] }) : t('verf.random');
    renderCard();
    renderPalette();
    renderPots();
    renderTools();
    renderDots();
    const line = game.said ? t(game.said[0], game.said[1]) : leadLine();
    // the drops on the palette, for screen readers: a second drop of the same pot changes the line too
    const sr = (dropKind(qq) || qq.kind === 'studio') && totalDrops(game.drops) ? ` ${t('verf.paletteHas', { drops: dropsText(game.drops), c: colourName(game.drops) })}` : '';
    $('#vm-status').innerHTML = `${esc(line)}${sr ? `<span class="vm-sr">${esc(sr)}</span>` : ''}`;
    $('#vm-status').classList.toggle('said', !!game.said);
  }

  function leadLine() {
    const qq = q();
    if (qq.kind === 'studio') return t('verf.studio.lead');
    if (qq.kind === 'see') return cap(t('verf.see.lead', { a: potName(qq.pots[0]), b: potName(qq.pots[1]) }));
    if (qq.kind === 'goal') return t('verf.goal.lead', { c: t(`verf.c.${qq.answer}`) });
    if (dropKind(qq)) return t('verf.target.lead', { c: colourName(qq.recipe), desc: describe(qq.recipe) });
    if (qq.kind === 'brown') return t('verf.brown.lead');
    const [a, b] = around(qq.gap);
    return t('verf.wheel.lead', { a, b });
  }

  /** What is on the palette now, as drops. */
  function paletteDrops() {
    const qq = q();
    if (qq.kind === 'see' || qq.kind === 'goal') return game.dollops.length === 2 ? pairDrops(game.dollops) : {};
    if (pickKind(qq)) return game.pick !== null && qq.kind === 'brown' ? pairDrops(qq.options[game.pick]) : qq.kind === 'brown' ? { rood: 1, groen: 1 } : {};
    return game.drops;
  }

  function renderCard() {
    const qq = q();
    const card = $('#vm-card');
    const pat = patterns();
    let html = '';
    let label = '';
    let inkLater = null;
    if (qq.kind === 'see') {
      html = `<div class="vm-card-pair">${swatchSvg({ [qq.pots[0]]: 1 }, { patterns: pat })}<span class="vm-sign" aria-hidden="true">+</span>${swatchSvg({ [qq.pots[1]]: 1 }, { patterns: pat })}<span class="vm-sign" aria-hidden="true">=</span><span class="vm-q" aria-hidden="true">?</span></div>`;
      html += `<p class="vm-card-name">${esc(t('verf.plus', { a: cap(potName(qq.pots[0])), b: potName(qq.pots[1]) }))}</p>`;
      label = cap(t('verf.see.lead', { a: potName(qq.pots[0]), b: potName(qq.pots[1]) }));
    } else if (qq.kind === 'goal') {
      const c = mix(PAIRS[qq.answer].pots.reduce((d, p) => ({ ...d, [p]: 1 }), {})).colour;
      html = `<div class="vm-thing-box">${thingSvg(qq.thing)}</div>`;
      inkLater = game.filled ? c : null;
      html += `<p class="vm-card-name">${swatchSvg(pairDrops(PAIRS[qq.answer].pots), { patterns: pat, cls: 'vm-swatch vm-swatch-s' })}<span>${esc(t('verf.goal.card', { c: t(`verf.c.${qq.answer}`) }))}</span></p>`;
      label = t('verf.goal.for', { c: t(`verf.c.${qq.answer}`), the: t(`verf.the.${qq.thing}`) });
    } else if (dropKind(qq)) {
      html = `<div class="vm-target">${swatchSvg(qq.recipe, { patterns: pat, cls: 'vm-swatch vm-swatch-l' })}${qq.kind === 'tertiary' ? wheelSvg({ mark: WHEEL.indexOf(nameOf(qq.recipe).hue), patterns: pat, cls: 'vm-wheel-svg vm-wheel-s' }) : ''}</div>`;
      html += `<p class="vm-card-name">${esc(t('verf.target.card', { c: colourName(qq.recipe) }))}</p><p class="vm-card-desc">${esc(cap(describe(qq.recipe)))}</p>`;
      if (game.tip) html += `<p class="vm-tip" id="vm-tip">${esc(t('verf.tip', { drops: dropsText(qq.recipe) }))}</p>`;
      const lvl = meterLevel(game.drops, qq.recipe);
      html += `<div class="vm-meter" id="vm-meter" data-level="${lvl}"><span class="vm-meter-bar" aria-hidden="true">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= lvl ? 'on' : ''}"></i>`).join('')}</span><span class="vm-meter-text">${lvl ? esc(t(`verf.meter.${lvl}`)) : ''}</span></div>`;
      label = `${t('verf.target.lead', { c: colourName(qq.recipe), desc: describe(qq.recipe) })}${lvl ? ` ${t('verf.meter', { level: t(`verf.meter.${lvl}`) })}` : ''}${game.tip ? ` ${t('verf.tip', { drops: dropsText(qq.recipe) })}` : ''}`;
    } else if (qq.kind === 'brown') {
      html = `<div class="vm-target">${swatchSvg({ rood: 1, groen: 1 }, { patterns: pat, cls: 'vm-swatch vm-swatch-l' })}${wheelSvg({ patterns: pat, cls: 'vm-wheel-svg vm-wheel-s' })}</div><p class="vm-card-name">${esc(t('verf.brown.card'))}</p>`;
      label = `${t('verf.brown.lead')} ${t('verf.wheel.label', { list: WHEEL.map((h) => t(`verf.c.${h}`)).join(', ') })}`;
    } else if (qq.kind === 'wheel') {
      const shown = game.filled ? null : qq.gap;
      html = `<div class="vm-target">${wheelSvg({ gap: shown, mark: game.filled ? qq.gap : null, patterns: pat, cls: 'vm-wheel-svg vm-wheel-l' })}</div>`;
      const [a, b] = around(qq.gap);
      const list = WHEEL.map((h, i) => (i === qq.gap && !game.filled ? '…' : t(`verf.c.${h}`))).join(', ');
      label = t('verf.wheel.labelGap', { list, a, b });
    } else {
      // the studio: where the mix sits on the wheel
      const m = mix(game.drops);
      const n = nameOf(game.drops);
      const step = m.ryb && n.hue !== 'bruin' ? Math.round(wheelPos(m.ryb)) % 12 : null;
      html = `<div class="vm-target">${wheelSvg({ mark: step, patterns: pat, cls: 'vm-wheel-svg vm-wheel-l' })}</div>`;
      let where = '';
      if (step !== null) where = t('verf.studio.wheel', { c: t(`verf.c.${WHEEL[step]}`) });
      else if (n.hue === 'bruin') where = t('verf.studio.brown');
      else if (n.id) where = t('verf.studio.none');
      html += `<p class="vm-card-desc">${esc(where)}</p>`;
      label = step !== null ? t('verf.wheel.mark', { c: t(`verf.c.${WHEEL[step]}`), a: around(step)[0], b: around(step)[1] }) : `${t('verf.wheel.label', { list: WHEEL.map((h) => t(`verf.c.${h}`)).join(', ') })} ${where}`;
    }
    card.innerHTML = html;
    card.setAttribute('aria-label', label);
    // the goal's picture: paper until it is made, then it colours in (a CSS transition; the CSP
    // allows no style attributes, so the colour is set here)
    const box = card.querySelector('.vm-thing-box');
    if (box) {
      box.style.setProperty('--kk-ink', '#fbf7ef');
      if (inkLater) {
        const ink = inkLater;
        requestAnimationFrame(() => requestAnimationFrame(() => box.style.setProperty('--kk-ink', ink)));
      }
    }
  }

  function renderPalette() {
    const qq = q();
    const pat = patterns();
    const el = $('#vm-palette');
    const drops = paletteDrops();
    let svg;
    let label;
    if (qq.kind === 'see' || qq.kind === 'goal') {
      const mixed = game.dollops.length === 2;
      svg = paletteSvg({ dollops: game.dollops, mixed, drops, patterns: pat, swirl: swirlNow });
      if (!game.dollops.length) label = t('verf.paletteEmpty');
      else if (!mixed) label = cap(t('verf.paletteOne', { a: potName(game.dollops[0]) }));
      else label = t('verf.paletteTwo', { a: potName(game.dollops[0]), b: potName(game.dollops[1]), c: colourName(drops) });
    } else if (qq.kind === 'wheel') {
      svg = paletteSvg({ drops: game.pick !== null ? wheelDrops(qq.options[game.pick]) : {}, patterns: pat, empty: game.pick === null, swirl: swirlNow });
      label = game.pick !== null ? t('verf.mix.now', { c: t(`verf.c.${qq.options[game.pick]}`) }) : t('verf.paletteEmpty');
    } else if (qq.kind === 'brown' && game.pick === null) {
      svg = paletteSvg({ drops, patterns: pat });
      label = t('verf.brown.lead');
    } else {
      svg = paletteSvg({ drops, patterns: pat, swirl: swirlNow });
      label = totalDrops(drops) ? t('verf.paletteHas', { drops: dropsText(drops), c: colourName(drops) }) : t('verf.paletteEmpty');
    }
    el.innerHTML = svg;
    el.setAttribute('aria-label', label);
    el.classList.toggle('swirling', !!swirlNow);
    swirlNow = null;
    // the name under the palette, big: what is on it
    const name = $('#vm-name');
    let text = '';
    if (qq.kind === 'see' || qq.kind === 'goal') {
      const [a, b] = game.dollops.map(potName);
      text = !a ? '' : !b ? cap(a) : t('verf.equals', { a: cap(a), b, c: colourName(drops) });
    } else if (qq.kind === 'wheel') text = game.pick !== null ? cap(t(`verf.c.${qq.options[game.pick]}`)) : '';
    else if (qq.kind === 'brown') text = game.pick !== null ? t('verf.equals', { a: cap(potName(qq.options[game.pick][0])), b: potName(qq.options[game.pick][1]), c: colourName(drops) }) : cap(t('verf.c.bruin'));
    else text = cap(colourName(drops));
    name.textContent = text;
    const counts = $('#vm-counts');
    if (dropKind(qq) || qq.kind === 'studio') {
      const d = Object.entries(cleanDrops(game.drops));
      counts.innerHTML = d.map(([pot, n]) => `<span class="vm-count">${dropSvg(pot, { patterns: pat, cls: 'vm-count-drop' })}<span>${n}</span></span>`).join('');
      counts.hidden = !d.length;
    } else {
      counts.textContent = '';
      counts.hidden = true;
    }
  }

  /** A colour of the wheel as something to show on the palette. */
  function wheelDrops(hue) {
    const step = WHEEL.indexOf(hue);
    const prim = { 0: 'rood', 4: 'geel', 8: 'blauw' };
    if (step % 4 === 0) return { [prim[step]]: 1 };
    const lo = step - (step % 4);
    const hi = (lo + 4) % 12;
    if (step % 4 === 2) return { [prim[lo]]: 1, [prim[hi]]: 1 };
    return step % 4 === 1 ? { [prim[lo]]: 2, [prim[hi]]: 1 } : { [prim[lo]]: 1, [prim[hi]]: 2 };
  }

  function renderPots() {
    const qq = q();
    const box = $('#vm-pots');
    // the buttons are made again: keep the keyboard's place (the same pot or option, else the first that works)
    const had = box.contains(document.activeElement) ? document.activeElement.dataset.pot || `k${document.activeElement.dataset.k}` : null;
    queueMicrotask(() => {
      if (!had) return;
      const same = had.startsWith('k') ? box.querySelector(`.vm-opt[data-k="${had.slice(1)}"]`) : box.querySelector(`.vm-pot[data-pot="${had}"]`);
      const to = same && !same.disabled ? same : box.querySelector('button:not(:disabled)');
      to?.focus();
    });
    box.textContent = '';
    const pat = patterns();
    if (pickKind(qq)) {
      box.setAttribute('aria-label', qq.kind === 'brown' ? t('verf.brown.lead') : t('verf.wheel.lead', { a: around(qq.gap)[0], b: around(qq.gap)[1] }));
      box.dataset.pick = '1';
      qq.options.forEach((opt, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vm-opt';
        b.dataset.k = String(k);
        if (qq.kind === 'brown') {
          b.innerHTML = `<span class="vm-opt-art" aria-hidden="true">${swatchSvg({ [opt[0]]: 1 }, { patterns: pat })}<span class="vm-sign">+</span>${swatchSvg({ [opt[1]]: 1 }, { patterns: pat })}</span><span class="vm-opt-name"></span>`;
          b.querySelector('.vm-opt-name').textContent = cap(t('verf.and', { a: potName(opt[0]), b: potName(opt[1]) }));
        } else {
          b.innerHTML = `<span class="vm-opt-art" aria-hidden="true">${swatchSvg(wheelDrops(opt), { patterns: pat })}</span><span class="vm-opt-name"></span>`;
          b.querySelector('.vm-opt-name').textContent = cap(t(`verf.c.${opt}`));
        }
        const tried = game.tried.has(k);
        b.disabled = tried || game.filled;
        b.classList.toggle('tried', tried);
        b.classList.toggle('glow', game.help && k === qq.answer && !game.filled);
        b.classList.toggle('chosen', game.filled && k === qq.answer);
        box.appendChild(b);
      });
      return;
    }
    delete box.dataset.pick;
    box.setAttribute('aria-label', t('verf.pots'));
    const right = qq.kind === 'goal' ? PAIRS[qq.answer].pots : [];
    for (const pot of qq.pots) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vm-pot';
      b.dataset.pot = pot;
      b.innerHTML = `${potSvg(pot, { patterns: pat })}<span class="vm-pot-name"></span>`;
      b.querySelector('.vm-pot-name').textContent = cap(potName(pot));
      const onPalette = game.dollops.includes(pot);
      b.disabled = game.filled || game.busy || (qq.kind === 'see' || qq.kind === 'goal' ? onPalette || game.dollops.length >= 2 : false);
      b.classList.toggle('on-palette', onPalette);
      b.classList.toggle('glow', game.help && right.includes(pot) && !game.filled && !onPalette);
      box.appendChild(b);
    }
  }

  function renderTools() {
    const qq = q();
    const show = dropKind(qq) || qq.kind === 'studio';
    $('#vm-tools').hidden = !show;
    $('#vm-undo').disabled = !show || game.filled || !game.order.length;
    $('#vm-clean').disabled = !show || game.filled || !game.order.length;
  }

  function renderDots() {
    const el = $('#vm-dots');
    if (game.studio) {
      el.innerHTML = '';
      el.hidden = true;
      return;
    }
    el.hidden = false;
    let s = '';
    for (let k = 0; k < ROUND_LEN; k++) s += `<i class="${k < game.i || (k === game.i && game.filled) ? 'on' : ''}${k === game.i ? ' now' : ''}"></i>`;
    el.innerHTML = s;
    el.setAttribute('aria-label', t('verf.progress', { n: Math.min(game.i + 1, ROUND_LEN), total: ROUND_LEN }));
  }

  // ---------- playing ----------

  const playing = () => game && !game.done && !game.filled && !game.busy && onScreen('verf') && !overlayUp();

  /** A pot tapped or dropped on the palette. */
  function potOn(pot) {
    if (!playing()) return;
    const qq = q();
    if (!qq.pots?.includes(pot)) return;
    sfx.unlock();
    if (qq.kind === 'see' || qq.kind === 'goal') return dollopOn(pot);
    const before = mix(game.drops).colour;
    const next = addDrop(qq, game.drops, pot);
    if (!next) {
      game.said = ['verf.mix.full', {}];
      sfx.boop();
      render();
      return;
    }
    game.drops = next;
    game.order.push(pot);
    game.spent += 1;
    swirlNow = [before, mix({ [pot]: 1 }).colour];
    sfx.plink();
    if (qq.kind === 'studio') {
      game.said = ['verf.mix.now', { c: colourName(game.drops) }];
      render();
      return;
    }
    if (matched(qq, game.drops)) {
      game.filled = true;
      game.said = ['verf.mix.right', { c: colourName(game.drops) }];
      sfx.chime();
      render();
      afterRight();
      return;
    }
    if (game.spent >= TIP_AFTER && !game.tip) {
      game.tip = true;
      tipNow = true;
      countOnce();
    }
    game.said = mixLine();
    render();
  }

  /** The line after a drop that is not it yet: the name, how close, and the next step. */
  function mixLine() {
    const qq = q();
    const lvl = meterLevel(game.drops, qq.recipe);
    const step = stepFor(qq, game.drops);
    const parts = [t('verf.mix.now', { c: colourName(game.drops) }), t(`verf.meter.${lvl}`)];
    if (step.clean && potFits(step.clean, qq.recipe)) parts.push(t('verf.mix.otherWay'));
    else if (step.clean) parts.push(t('verf.mix.notIn', { c: potName(step.clean) }));
    else if (step.clean === null) parts.push(t('verf.mix.tooFull'));
    else if (step.add && (lvl >= 3 || game.tip)) parts.push(t('verf.mix.add', { c: potName(step.add) }));
    if (tipNow) parts.push(t('verf.tip', { drops: dropsText(qq.recipe) }));
    tipNow = false;
    return ['verf.line', { text: parts.map((x) => (/[.!?]$/.test(x) ? x : `${x}.`)).join(' ') }];
  }

  function dollopOn(pot) {
    const qq = q();
    if (game.dollops.includes(pot) || game.dollops.length >= 2) return;
    game.dollops.push(pot);
    sfx.plink();
    if (game.dollops.length === 1) {
      game.said = qq.kind === 'see' ? ['verf.see.one', { a: cap(potName(pot)), b: potName(qq.pots.find((p) => p !== pot)) }] : ['verf.goal.one', { a: cap(potName(pot)) }];
      render();
      return;
    }
    const [a, b] = game.dollops;
    swirlNow = [mix({ [a]: 1 }).colour, mix({ [b]: 1 }).colour];
    const res = judgePair(qq, a, b);
    const params = { a: cap(potName(a)), b: potName(b), c: t(`verf.c.${res.id}`) };
    if (qq.kind === 'see' || res.right) {
      game.filled = true;
      game.said = qq.kind === 'see' ? ['verf.see.done', params] : ['verf.goal.right', { ...params, the: t(`verf.the.${qq.thing}`) }];
      sfx.chime();
      render();
      afterRight();
      return;
    }
    game.tried.add([a, b].sort().join('+'));
    game.tries += 1;
    countOnce();
    if (game.tries >= MAX_TRIES) game.help = true;
    const [r0, r1] = PAIRS[qq.answer].pots.map((p) => potName(p));
    game.said = [game.help ? 'verf.goal.help' : 'verf.goal.try', { ...params, x: r0, y: r1 }];
    game.busy = true;
    sfx.boop();
    render();
    const token = plays;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (token === plays && game?.busy) {
        wipe();
        if (onScreen('verf')) render();
      }
    }, WIPE_MS);
  }

  /** 3-5: the pair that was not it goes off the palette. */
  function wipe() {
    game.busy = false;
    game.dollops = [];
  }

  function pickOption(k) {
    if (!playing()) return;
    const qq = q();
    if (game.tried.has(k) || !qq.options[k]) return;
    sfx.unlock();
    game.pick = k;
    const opt = qq.options[k];
    if (qq.kind === 'brown') {
      const d = pairDrops(opt);
      swirlNow = [mix({ [opt[0]]: 1 }).colour, mix({ [opt[1]]: 1 }).colour];
      const params = { a: cap(potName(opt[0])), b: potName(opt[1]), c: colourName(d) };
      if (k === qq.answer) {
        game.filled = true;
        game.said = ['verf.brown.right', params];
      } else {
        game.tried.add(k);
        game.tries += 1;
        countOnce();
        if (game.tries >= MAX_TRIES || game.tried.size >= qq.options.length - 1) game.help = true;
        const [x, y] = qq.options[qq.answer].map((p) => potName(p));
        game.said = [game.help ? 'verf.brown.help' : 'verf.brown.try', { ...params, x, y }];
      }
    } else {
      const [a, b] = around(qq.gap);
      const params = { a, b, c: cap(t(`verf.c.${opt}`)) };
      swirlNow = null;
      if (k === qq.answer) {
        game.filled = true;
        game.said = ['verf.wheel.right', params];
      } else {
        game.tried.add(k);
        game.tries += 1;
        countOnce();
        if (game.tries >= MAX_TRIES || game.tried.size >= qq.options.length - 1) game.help = true;
        game.said = [game.help ? 'verf.wheel.help' : 'verf.wheel.try', { ...params, x: t(`verf.c.${qq.options[qq.answer]}`) }];
      }
    }
    if (game.filled) {
      sfx.chime();
      render();
      afterRight();
    } else {
      sfx.boop();
      render();
    }
  }

  function afterRight() {
    grow.step(); // the question is done (every right answer comes here once): the plant grows
    const token = plays;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (token === plays && onScreen('verf') && !overlayUp()) nextQuestion();
    }, NEXT_MS);
  }

  function nextQuestion() {
    clearTimeout(timer);
    if (!game || game.done || game.studio) return;
    if (game.i + 1 >= ROUND_LEN) return finish();
    game.i += 1;
    newQuestion();
    render();
  }

  $('#vm-undo').addEventListener('click', () => {
    if (!playing() || !game.order.length) return;
    tap();
    const u = undoDrop(game.drops, game.order);
    game.drops = u.drops;
    game.order = u.order;
    countOnce();
    game.said = totalDrops(game.drops) ? (game.studio ? ['verf.mix.now', { c: colourName(game.drops) }] : mixLine()) : ['verf.mix.cleaned', {}];
    render();
  });
  $('#vm-clean').addEventListener('click', () => {
    if (!playing() || !game.order.length) return;
    tap();
    game.drops = {};
    game.order = [];
    countOnce();
    const first = !game.studio && !game.tip;
    if (first) game.tip = true; // starting again: the recipe helps
    game.said = first ? ['verf.line', { text: `${t('verf.mix.cleaned')} ${t('verf.tip', { drops: dropsText(game.q.recipe) })}` }] : ['verf.mix.cleaned', {}];
    render();
  });

  // the finger on a pot: a tap puts its paint on; a drag carries a drop, let go over the palette it
  // goes on, anywhere else nothing happens. Taps are handled on pointerup, the click that follows is
  // eaten; a click without a pointer (the keyboard) puts the paint on.
  let eatUntil = 0; // the click right after a handled pointerup is eaten (a click from a key has detail 0 and always acts)
  const pots = $('#vm-pots');
  pots.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.vm-pot');
    if (!btn || btn.disabled || !playing() || drag || (e.button ?? 0) > 0) return;
    e.preventDefault();
    sfx.unlock();
    pots.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, pot: btn.dataset.pot, x0: e.clientX, y0: e.clientY, moving: false, btn };
  });
  pots.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault();
    const ghost = $('#vm-drag');
    if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > DRAG_PX) {
      drag.moving = true;
      ghost.innerHTML = dropSvg(drag.pot, { patterns: patterns() });
      ghost.hidden = false;
      drag.btn.classList.add('lifted');
    }
    if (drag.moving) ghost.style.transform = `translate(${e.clientX - ghost.offsetWidth / 2}px, ${e.clientY - ghost.offsetHeight * 0.9}px)`;
  });
  pots.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    const ghost = $('#vm-drag');
    const gr = ghost.getBoundingClientRect();
    endDrag();
    eatUntil = performance.now() + 450;
    if (!d.moving) {
      tap();
      potOn(d.pot);
      return;
    }
    const pr = $('#vm-palette').getBoundingClientRect();
    const x = gr.left + gr.width / 2;
    const y = gr.top + gr.height * 0.75;
    if (x >= pr.left && x <= pr.right && y >= pr.top && y <= pr.bottom) potOn(d.pot);
    else sfx.click();
  });
  pots.addEventListener('pointercancel', endDrag);
  pots.addEventListener('click', (e) => {
    const pot = e.target.closest('.vm-pot');
    const opt = e.target.closest('.vm-opt');
    if (pot && e.detail > 0 && performance.now() < eatUntil) return;
    if (pot && !pot.disabled) {
      tap();
      potOn(pot.dataset.pot);
    } else if (opt && !opt.disabled) {
      tap();
      pickOption(Number(opt.dataset.k));
    }
  });
  for (const type of ['touchstart', 'touchmove']) pots.addEventListener(type, (e) => e.cancelable && e.target.closest?.('.vm-pot') && e.preventDefault(), { passive: false });

  function endDrag() {
    if (drag?.btn) drag.btn.classList.remove('lifted');
    drag = null;
    const ghost = $('#vm-drag');
    ghost.hidden = true;
    ghost.textContent = '';
  }

  // ---------- the end of a round ----------

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  function finish() {
    game.done = true;
    const n = starsFor(game.mistakes);
    if (game.roundId) store.recordStars(meta.id, game.roundId, n);
    else store.recordRandomSolved(meta.id, game.tier);
    const g = game;
    const buttons = [];
    let text = t('verf.winText', { total: ROUND_LEN });
    if (!g.roundId) {
      text = `${text} ${t('random.done', { n: randomDone()[g.tier] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.tier))]);
    } else {
      const next = nextRoundId(g.roundId);
      if (next && !locked(next.split('-')[0])) buttons.push([t('verf.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
      else if (next) {
        text = `${text} ${t('verf.lastFree')}`;
        buttons.push([t('verf.more'), 'big primary', () => (shell.show('verf-menu'), offer())]);
      }
      buttons.push([t('verf.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    }
    buttons.push([t('verf.rounds'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('verf-menu')]);
    sfx.win();
    const blobs = [{ rood: 1, geel: 1 }, { geel: 1, blauw: 1 }, { rood: 1, blauw: 1 }].map((d, k) => blobSvg(30 + k * 50, 28, 20, d, { patterns: patterns() })).join('');
    shell.showOverlay(grow.endCard({
      art: `<div class="vm-ov-end"><div class="vm-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><svg class="vm-ov-blobs" viewBox="0 0 160 56" aria-hidden="true">${blobs}</svg></div>`,
      title: t(`verf.win${n}`),
      text,
      buttons,
    }));
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('verf-menu');
    },
    leave,
    testHook() {
      const potAt = (sel) => {
        const el = $(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      };
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            studio: game.studio,
            i: game.i,
            q: JSON.parse(JSON.stringify(q())),
            dollops: game.dollops.slice(),
            drops: { ...game.drops },
            name: nameOf(paletteDrops()).id,
            colour: mix(paletteDrops()).colour,
            level: dropKind(q()) ? meterLevel(game.drops, q().recipe) : null,
            next: dropKind(q()) ? stepFor(q(), game.drops) : null,
            right: q().kind === 'goal' ? PAIRS[q().answer].pots.slice() : q().kind === 'see' ? q().pots.slice() : null,
            tried: [...game.tried],
            tries: game.tries,
            help: game.help,
            tip: game.tip,
            busy: game.busy,
            filled: game.filled,
            mistakes: game.mistakes,
            done: game.done,
            hue: mix(paletteDrops()).ryb ? hueOf(mix(paletteDrops()).ryb) : null,
          },
        start: (id) => startRound(id),
        random: (tier, seed) => playRandom(tier, seed),
        studio: () => openStudio(),
        potAt: (pot) => potAt(`#vm-pots .vm-pot[data-pot="${pot}"]`),
        optAt: (k) => potAt(`#vm-pots .vm-opt[data-k="${k}"]`),
        paletteAt: () => potAt('#vm-palette'),
        saved: () => ({ stars: stars(), random: randomDone(), howSeen: seenHow(), lastTier: lastTier(), patterns: patterns() }),
      };
    },
  };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
