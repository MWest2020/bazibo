// Verhaalreis's picture books (release flag 'reis-boek'; boek.js has the books and the questions, pure). A book is a
// cover, its pages and an end card. A page is a painted background (boek/<img>.webp) with, drawn over it in code,
// what the page's question is about: the things to count (in rows where they multiply), the clock, the coins, the
// ruler, the characters and the one who hides. The story's lines (#rb-text) and the question (#rb-q) are live and
// Voorlezen's play lines. A right answer turns the page (a calm slide, nothing with reduced motion); a wrong one greys
// that choice and the line gives a gentle hint: the book never goes back. Stars count mistakes only.
import { BOOKS, makeBook, wordQuestion, spellTap, SCENES, BOOK_IDS } from './boek.js';
import { starsFor, rng } from './rules.js';
import { goatSvg, wolfSvg, friend, countThingSvg, giantAsleepSvg, giantAwakeSvg } from './art.js';
import { FARM_ART } from '../speelplek/farm-art.js';
import { phrase, sameFace } from '../klok/time.js';
import { clockSvg } from '../klok/art.js';
import { getLang } from '../../js/i18n.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const TURN_MS = 450;

/** An svg string drawn centred on (x, y) at `size` units wide (its own viewBox kept). */
const place = (svg, x, y, size) => svg.replace('<svg', `<svg x="${Math.round(x - size / 2)}" y="${Math.round(y - size / 2)}" width="${size}" height="${size}"`);
/** One thing to count (or a coin with its value) at (x, y), `size` scene units big. */
function thingArt(thing, x, y, size) {
  if (thing.startsWith('munt')) {
    const v = thing.slice(4);
    const r = size * 0.44;
    return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#ffd166" stroke="#28245c" stroke-width="${Math.max(3, r / 8)}"/><circle r="${r * 0.72}" fill="none" stroke="#e0a100" stroke-width="${Math.max(2, r / 12)}"/>${v ? `<text x="0" y="${r * 0.38}" text-anchor="middle" font-size="${r * 1.1}" font-weight="800" fill="#28245c">${v}</text>` : ''}</g>`;
  }
  if (thing === 'kip') return `<g transform="translate(${x} ${y + size * 0.4}) scale(${size / 52})">${FARM_ART.kip}</g>`;
  return place(countThingSvg(thing), x, y, size);
}
/** A character of the story drawn at (x, y): 'moeder', 'wolf', 'wolfslaap', 'wolfweg', 'poot', 'punt', 'koe', 'kip', 'reus', 'reusslaap'. */
function castArt(who, x, y) {
  if (who === 'moeder') return `<g transform="translate(${x} ${y}) scale(4.4)">${goatSvg({ basket: true })}</g>`;
  if (who === 'wolf') return `<g transform="translate(${x} ${y}) scale(4)">${wolfSvg({ white: true })}</g>`;
  if (who === 'wolfslaap') return `<g transform="translate(${x} ${y}) scale(4.2)">${wolfSvg({ asleep: true })}</g>`;
  if (who === 'wolfweg') return `<g transform="translate(${x} ${y}) scale(-2 2)">${wolfSvg()}</g>`;
  if (who === 'poot') return `<g transform="translate(${x} ${y}) scale(5)"><path d="M-8 0Q-9 -9 0 -9Q9 -9 8 0Z" fill="#9aa0b5" stroke="#28245c" stroke-width="1.4"/><path d="M-4 -7v-3M0 -8v-3M4 -7v-3" stroke="#28245c" stroke-width="1.2" stroke-linecap="round"/></g>`;
  if (who === 'punt') return friend('punt', x, y, 190);
  if (who === 'koe') return `<g transform="translate(${x} ${y}) scale(2.6)">${FARM_ART.koe}</g>`;
  if (who === 'kip') return `<g transform="translate(${x} ${y}) scale(4)">${FARM_ART.kip}</g>`;
  if (who === 'reus') return `<g transform="translate(${x} ${y}) scale(2.2)">${giantAwakeSvg()}</g>`;
  if (who === 'reusslaap') return `<g transform="translate(${x} ${y}) scale(2.4)">${giantAsleepSvg()}</g>`;
  return '';
}
/** Who hides at a seek page's spot: only a part shows (an ear, an eye, a tail), the rest behind the thing. */
function hiderArt(who, box) {
  const [x, y, w, h] = box;
  const cx = x + w * 0.5;
  const cy = y + h * 0.45;
  if (who === 'wolf') return `<g transform="translate(${cx} ${cy}) scale(3)"><circle cx="0" cy="0" r="13" fill="#9aa0b5" stroke="#28245c" stroke-width="2.4"/><path d="M-10 -8q-3 -10 4 -11q4 4 2 9M4 -11q2 -10 8 -8q0 6 -4 9" fill="#9aa0b5" stroke="#28245c" stroke-width="2"/><circle cx="-4" cy="-2" r="1.8" fill="#28245c"/><circle cx="5" cy="-2" r="1.8" fill="#28245c"/><ellipse cx="0" cy="5" rx="5" ry="3.6" fill="#cfd2de" stroke="#28245c" stroke-width="1.6"/></g>`;
  if (who === 'kip') return `<g transform="translate(${cx} ${cy + 40}) scale(2)">${FARM_ART.kip}</g>`;
  return `<g transform="translate(${cx} ${cy + 40}) scale(3)">${goatSvg({ kid: true })}</g>`;
}

export function createBoek(shell, { onLeave, locked, offer }) {
  const { t, tap } = shell;
  // { book, tier, seed, qs, page (0 = the cover), tried, mistakes, spell, done, turning }
  let b = null;
  let turnTimer = 0;
  const onScreen = () => $('#screen-reis-boek').classList.contains('active');
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pages = () => BOOKS[b.book];
  const pageOf = (n) => pages()[n - 1];

  shell.onShow((name) => {
    if (name !== 'reis-boek') clearTimeout(turnTimer);
  });
  shell.onLangChange(() => {
    if (b && onScreen()) open(b.book, b.tier, b.seed, b.page); // the words (and a spelling's word) in the new language
  });

  function open(book, tier, seed = null, at = 0) {
    if (!BOOKS[book]) return;
    if (locked(book)) return offer();
    clearTimeout(turnTimer);
    const s = seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
    const lang = getLang();
    const qs = makeBook({ book, tier, seed: s, lang });
    // the words to spell, in the reader's language (a-z only), with their tiles
    const rand = rng(s ^ 0x9e3779b9);
    qs.forEach((q, i) => {
      if (q.kind === 'letter' || q.kind === 'spel') qs[i] = wordQuestion(q, t(`reis.boek.word.${q.word}`), rand);
    });
    b = { book, tier, seed: s, qs, page: at, tried: [], mistakes: b && b.book === book && b.seed === s ? b.mistakes : 0, spell: '', done: false, turning: false };
    shell.show('reis-boek');
    render();
  }

  function leave() {
    clearTimeout(turnTimer);
    shell.hideOverlay();
    onLeave();
  }
  $('#reis-boek-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  function sceneSvg(n) {
    const pg = pageOf(n);
    const q = b.qs[n - 1];
    let s = '';
    for (const c of pg.cast || []) {
      const [who, at] = c.split('@');
      const [x, y] = at.split(',').map(Number);
      s += castArt(who, x, y);
    }
    const drawn = q.things && q.kind === 'tel' ? q.things : q.drawn || [];
    for (const d of drawn) s += thingArt(d.thing, d.at[0], d.at[1], q.size || 90);
    if (q.kind === 'klok' && q.at) {
      const [x, y, r] = q.at;
      s += `<svg x="${x - r}" y="${y - r * 1.15}" width="${r * 2}" height="${r * 2.3}">${clockSvg(q.time, { small: true })}</svg>`; // the clock on the painted wall, its hands the question
      if (q.zoom) {
        // the same clock, big, beside it: a white round with a line to the small one
        const [zx, zy, zr] = q.zoom;
        s += `<path d="M${zx} ${zy}L${x} ${y}" stroke="#28245c" stroke-width="4" stroke-dasharray="10 8"/><circle cx="${zx}" cy="${zy}" r="${zr * 1.12}" fill="#ffffff" stroke="#28245c" stroke-width="5"/><svg x="${zx - zr}" y="${zy - zr * 1.15}" width="${zr * 2}" height="${zr * 2.3}">${clockSvg(q.time, { small: true })}</svg>`;
      }
    }
    if (q.kind === 'zoek') {
      const sp = q.spots.find((p) => p.id === q.answer);
      if (sp) s = hiderArt(q.who, sp.box) + s;
    }
    if (q.kind === 'meten') {
      const [x, y, w, h] = q.box;
      const step = h / q.ticks;
      // a yellow ruler with a mark per step, Punt standing at one of them with a little arrow
      s += `<rect x="${x - 10}" y="${y - 10}" width="${w + 30}" height="${h + 20}" rx="10" fill="#ffd166" stroke="#28245c" stroke-width="5"/>`;
      for (let k = 1; k <= q.ticks; k++) s += `<path d="M${x - 10} ${y + h - k * step}h${w}" stroke="#28245c" stroke-width="6" stroke-linecap="round"/>`;
      const at = y + h - q.at * step;
      s += `<path d="M${x - 30} ${at}l-26 -16v32z" fill="#ff8a3d" stroke="#28245c" stroke-width="4" stroke-linejoin="round"/>`;
      s += friend('punt', x - 130, at + 4, 150);
    }
    if (pg.peek && b.qs[n - 1]) s += ''; // the youngest's eyes in the clock are part of the clock's drawing
    return s;
  }

  function render() {
    const tier = b.tier;
    $('#rb-title').textContent = t(`reis.boek.${b.book}.title`);
    const total = pages().length;
    $('#rb-num').textContent = b.page === 0 ? '' : t('reis.boek.page', { n: b.page, total });
    const pic = $('#rb-pic');
    const opts = $('#rb-options');
    if (b.page === 0) {
      // the cover: the picture, the title, the age and a button to begin
      pic.innerHTML = `<img src="games/reis/boek/${b.book === 'geitjes' ? 'g' : 'b'}-cover.webp" alt="" draggable="false">`;
      $('#rb-text').textContent = t(`reis.boek.${b.book}.title`);
      $('#rb-q').textContent = t('reis.age', { age: { t1: '3-5', t2: '6-7', t3: '8-10' }[tier] });
      opts.textContent = '';
      opts.dataset.kind = 'cover';
      $('#rb-page').classList.add('cover');
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'btn big primary rb-start';
      go.textContent = t('reis.boek.begin');
      go.addEventListener('click', () => turn());
      opts.appendChild(go);
      return;
    }
    $('#rb-page').classList.remove('cover');
    const n = b.page;
    const pg = pageOf(n);
    const q = b.qs[n - 1];
    const key = `${b.seed}:${n}:${getLang()}`;
    if (pic.dataset.key !== key) {
      pic.dataset.key = key;
      pic.innerHTML = `<img src="games/reis/boek/${pg.img}.webp" alt="" draggable="false"><svg viewBox="0 0 1000 750" aria-hidden="true">${sceneSvg(n)}</svg>`;
      // seek and find, or which is highest: the places are real buttons over the picture, named for screen readers
      if (q.kind === 'zoek' || q.kind === 'hoogst') {
        for (const sp of q.spots) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'rb-spot';
          btn.dataset.value = sp.id;
          const [x, y, w, h] = sp.box;
          btn.style.left = `${x / 10}%`;
          btn.style.top = `${y / 7.5}%`;
          btn.style.width = `${w / 10}%`;
          btn.style.height = `${h / 7.5}%`;
          btn.setAttribute('aria-label', t(`reis.boek.spot.${sp.id}`));
          btn.addEventListener('click', () => choose(sp.id));
          pic.appendChild(btn);
        }
      }
      $('#rb-text').textContent = t(`reis.boek.${b.book}.p${n}`);
      buildOptions(q);
    }
    const qKey = q.alt ? `reis.boek.${b.book}.p${n}.alt` : `reis.boek.${b.book}.p${n}.${tier}`;
    const words = t(qKey, { word: q.text || '', ...(q.vars || {}) });
    if ($('#rb-q').textContent !== words && !b.hint) $('#rb-q').textContent = words;
    for (const btn of document.querySelectorAll('#rb-options .rs-opt, #rb-pic .rb-spot, #rb-options .rb-tile')) {
      const v = btn.dataset.value;
      const tried = b.tried.includes(v);
      btn.classList.toggle('tried', tried);
      btn.setAttribute('aria-disabled', String(tried || b.turning));
      btn.classList.toggle('help', b.tried.length >= 2 && String(q.answer) === v && !b.turning && q.kind !== 'spel');
    }
    if (q.kind === 'spel') {
      const slots = $('#rb-slots');
      if (slots) slots.textContent = q.text.split('').map((c, i) => (i < b.spell.length ? c : '_')).join(' ');
      for (const btn of document.querySelectorAll('#rb-options .rb-tile')) btn.classList.toggle('help', b.tried.length >= 2 && btn.dataset.value === q.text[b.spell.length] && !btn.disabled);
    }
  }

  function buildOptions(q) {
    const opts = $('#rb-options');
    opts.textContent = '';
    opts.dataset.kind = q.kind;
    b.tried = [];
    b.spell = '';
    b.hint = false;
    if (q.kind === 'zoek' || q.kind === 'hoogst') return; // the picture is the answer
    if (q.kind === 'spel') {
      const slots = document.createElement('p');
      slots.id = 'rb-slots';
      slots.className = 'rb-slots';
      slots.setAttribute('aria-live', 'polite');
      opts.appendChild(slots);
      const row = document.createElement('div');
      row.className = 'rb-tiles';
      q.tiles.forEach((c, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn secondary rb-tile';
        btn.dataset.value = c;
        btn.dataset.i = String(i);
        btn.textContent = c;
        btn.addEventListener('click', () => spellTile(btn));
        row.appendChild(btn);
      });
      opts.appendChild(row);
      return;
    }
    for (const v of q.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn secondary rs-opt';
      btn.dataset.value = String(v);
      const label = q.kind === 'klok' ? capital(phrase(v, getLang())) : q.kind === 'geld' ? t('reis.unit.euro', { n: v }) : q.kind === 'meten' ? t('reis.unit.meter', { n: v }) : String(v);
      btn.innerHTML = q.kind === 'klok' ? '<span class="rs-time"></span>' : '<span class="rs-num"></span>';
      btn.firstChild.textContent = label;
      btn.setAttribute('aria-label', label);
      btn.addEventListener('click', () => choose(v));
      opts.appendChild(btn);
    }
  }

  // ---------- answers ----------

  const isRight = (q, v) => (q.kind === 'klok' ? sameFace(Number(v), q.answer) : String(v) === String(q.answer));

  function choose(v) {
    if (!b || b.turning || b.page === 0) return;
    const q = b.qs[b.page - 1];
    if (b.tried.includes(String(v))) return;
    tap();
    if (isRight(q, v)) return right();
    wrong(String(v));
  }
  function wrong(v) {
    b.tried.push(v);
    b.mistakes++;
    sfx.boop();
    b.hint = true;
    $('#rb-q').textContent = t(b.tried.length >= 2 ? 'reis.boek.glow' : 'reis.boek.hint');
    render();
  }
  function spellTile(btn) {
    if (!b || b.turning || btn.disabled) return;
    const q = b.qs[b.page - 1];
    const r = spellTap(q.text, b.spell, btn.dataset.value);
    tap();
    if (r.result === 'again') {
      b.mistakes++;
      if (!b.tried.includes(btn.dataset.value)) b.tried.push(btn.dataset.value);
      btn.classList.add('shake');
      setTimeout(() => btn.classList.remove('shake'), 400);
      sfx.boop();
      b.hint = true;
      $('#rb-q').textContent = t('reis.boek.hintSpell', { word: q.text });
      render();
      return;
    }
    b.spell = r.done;
    btn.disabled = true;
    btn.classList.add('used');
    b.tried = [];
    sfx.plink(2);
    if (r.result === 'word') return right();
    render();
  }

  function right() {
    sfx.chime();
    b.turning = true;
    b.hint = false;
    $('#rb-q').textContent = t('reis.boek.yes');
    render();
    clearTimeout(turnTimer);
    turnTimer = setTimeout(() => turn(), reduced() ? 300 : 900);
  }

  function turn() {
    const pageEl = $('#rb-page');
    const next = () => {
      b.turning = false;
      if (b.page >= pages().length) return finish();
      b.page++;
      render();
      pageEl.classList.remove('turn-out');
      if (!reduced()) {
        pageEl.classList.add('turn-in');
        setTimeout(() => pageEl.classList.remove('turn-in'), TURN_MS);
      }
    };
    if (reduced()) return next();
    pageEl.classList.add('turn-out');
    turnTimer = setTimeout(next, TURN_MS);
  }

  function finish() {
    b.done = true;
    const n = starsFor(b.mistakes);
    store.recordStars('reis', `boek-${b.book}-${b.tier}`, n);
    const g = b;
    shell.showOverlay({
      art: `<span class="rs-end"><img src="games/reis/boek/${g.book === 'geitjes' ? 'g-home' : 'b-home'}.webp" alt=""></span><span class="rs-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span>`,
      title: t(`reis.win${n}`),
      text: t(`reis.boek.${g.book}.end`),
      buttons: [
        [t('reis.again2'), 'big primary', () => (shell.hideOverlay(), open(g.book, g.tier))],
        [t('reis.stories'), 'big secondary', () => (shell.hideOverlay(), leave())],
      ],
    });
  }

  return {
    open,
    leave,
    books: BOOK_IDS,
    testHook: () => ({
      state: () => b && { book: b.book, tier: b.tier, page: b.page, mistakes: b.mistakes, turning: b.turning, done: b.done, spell: b.spell, tried: b.tried.slice(), question: b.page ? JSON.parse(JSON.stringify(b.qs[b.page - 1])) : null },
      open: (book, tier, seed) => open(book, tier, seed ?? 1),
      choose: (v) => choose(v),
      turn: () => turn(),
      go: (n) => {
        // straight to page n (the layout checks), as if read up to there
        clearTimeout(turnTimer);
        b.page = n;
        b.turning = false;
        render();
      },
    }),
  };
}

export { SCENES };
