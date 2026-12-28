// Dieren voeren (Feeding the Animals; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", "Bouw alle spellen,
// achter preview per spel."; release flag 'voeren'). Three kinds of question, by age:
//   3-4  Wat eet de koe graag? Three foods: the child drags one into the animal's trough (or taps it).
//   4-5  Wie eet graag hooi? One food and three animals: the child drags the food to an animal (or taps the animal).
//   5-7  Geef de kip 3 korrels. A pile of the animal's food with another food in it: the child puts the asked number
//        into the trough (a tap or a drag; a tap on the trough takes the last one out again), then Klaar.
// Right: the food goes into the trough, the animal hops and a short line says what it likes; at 4-5 the animal eats it,
// glad (the food to its mouth in three bites, its eye closed in a smile; Mark's accept test of 27 Dec 2026). Not right:
// it goes back with a kind line (at 4-5 the animal pulls a mild "nee, dank je" face); that choice is quiet for this
// question and after two the right one glows. Never "wrong", no timers for the child, nothing spoken (Voorlezen reads
// the line when a grown-up turned it on). Nobody is ever hungry. The dog and the cat eat from their own bowl.
//
// The animals and their food are data (data.js), the rounds and a choice pure (rules.js), the drawings in art.js.
// Saved (games.voeren): stars per round (only ever raised), the how-to cards seen and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS } from './data.js';
import { ROUNDS_PER_TIER, ROUND_LEN, fixedRound, startQuestion, tryChoice, judgeCount, foodOf, starsFor, isRight, heapSpots, nextDelay, dishOf, perRowIn, meetPoint, heapLayout, heapBottoms } from './rules.js';
import { animalSvg, foodSvg, troughSvg, troughBackSvg, troughFrontSvg, bowlSvg, bowlBackSvg, bowlFrontSvg, faceSvg, animalBox, FACE, FARM_SET, footWide, footBox, farmBackdropSvg, countSignSvg, howSvg } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';
import { uiScale } from '../../js/groot.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const MOVE_START = 6; // px before a press becomes a drag
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The dog's or the cat's bowl ('dog', 'cat'), or null for the trough. */
const bowlOf = (animal) => (dishOf(animal) === 'trough' ? null : dishOf(animal).slice(5));
/** An animal's dish, whole (4-5's buttons), or its back and front (the pen). */
const dishArt = (animal) => (bowlOf(animal) ? bowlSvg(bowlOf(animal)) : troughSvg());

export function createVoeren(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { tier, roundId, qs, i, st, mistakes, results, line, tone ('yes', 'again'), waiting, done, trough: [index into pile], counted }
  let game = null;
  // the focus ring only for keyboard play: an option the focus moves to after a tap (the tapped one went quiet) carries
  // data-quiet, which hides its ring until a key is pressed (the re-score reviews of 27 Dec 2026: a ring on another
  // animal read as that one chosen); screen readers keep the focus where it was
  let viaKeys = false;
  document.addEventListener('pointerdown', () => (viaKeys = false), true);
  // a screen reader's activation (a click with no pointer behind it) counts as keys: its ring shows
  document.addEventListener('click', (e) => {
    if (e.detail === 0) viaKeys = true;
  }, true);
  document.addEventListener('keydown', (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    viaKeys = true;
    for (const el of document.querySelectorAll('#screen-voeren [data-quiet]')) el.removeAttribute('data-quiet');
  }, true);
  const focusOn = (el) => {
    if (!el) return;
    el.toggleAttribute('data-quiet', !viaKeys);
    el.focus({ preventScroll: true });
  };
  let plays = 0;
  let timer = null;
  let drag = null;

  shell.unlock.onChange(() => {
    if (onScreen('voeren-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'voeren-menu') renderMenu();
    if (name !== 'voeren') {
      clearTimer();
      endDrag(false);
      dropBites();
    }
  });
  shell.onLangChange(() => {
    if (onScreen('voeren-menu')) renderMenu();
    if (game && onScreen('voeren')) render();
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  function later(ms, fn) {
    clearTimer();
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token === plays && game && onScreen('voeren')) fn();
    }, ms);
  }

  // ---------- menu ----------

  const tierLine = (tier) => t('voeren.tierLine', { age: TIERS[tier].age, what: t(`voeren.tier.${tier}`) });

  function renderMenu() {
    const box = $('#voeren-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'voeren-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('voeren.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'vo-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(tierLine(tier)));
      const grid = document.createElement('div');
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      grid.className = 'level-grid vo-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = tierLine(tier);
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('voeren.roundLocked', { n: r }) : n ? t('voeren.roundStars', { n: r, stars: n }) : t('voeren.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#voeren-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('voeren.lockedLead'));
  }

  // ---------- a round ----------

  function startRound(id) {
    const round = fixedRound(id);
    if (!round) return;
    if (locked(round.tier)) {
      offer();
      return;
    }
    plays++;
    clearTimer();
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== round.tier) store.saveGameOption(meta.id, 'lastTier', round.tier);
    game = { tier: round.tier, roundId: id, qs: round.questions, i: 0, st: startQuestion(), mistakes: 0, results: [], line: null, waiting: false, done: false, trough: [], counted: false };
    shell.show('voeren');
    build();
    if (!seenHow()[round.tier]) {
      shell.showOverlay({
        art: `<span class="vo-ov">${howSvg()}</span>`,
        title: t('voeren.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`voeren.how.${round.tier}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [round.tier]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('voeren');
    build();
    if (game.waiting) next();
  }

  function leave() {
    clearTimer();
    endDrag(false);
    dropBites();
    shell.hideOverlay();
    shell.show('voeren-menu');
  }
  $('#voeren-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const q = () => game.qs[game.i];
  // the pen's animal at its size among the whole farm (ANIMAL_SIZE) at 3-4; at 5-7 as big as its pen lets it, so the heap
  // in the long trough never covers its eye (#627; the review of #647: a rabbit or hen at its size hid behind a full heap)
  const penSet = (x) => (x?.kind === 'count' ? null : FARM_SET);
  const animalName = (a) => t(`voeren.n.${a}`);
  const foodName = (f) => t(`voeren.f.${f}`);

  /** The question line: what to do now (or the line after a choice). */
  function ask() {
    const x = q();
    if (!x) return '';
    if (x.kind === 'food') return t(`voeren.q.food.${x.animal}`);
    if (x.kind === 'animal') return t(`voeren.q.animal.${x.food}`);
    return t(`voeren.q.count.${x.animal}`, { n: x.n });
  }

  /** Everything of the question now, drawn again (a new question, a resume, the language). */
  function build() {
    const x = q();
    const scene = $('#vo-scene');
    const opts = $('#vo-options');
    scene.textContent = '';
    opts.textContent = '';
    scene.className = `vo-scene vo-k-${x?.kind || 'none'}`;
    $('#vo-stage').dataset.kind = x?.kind || 'none'; // (the low sideways farm is wider for counting: voeren.css)
    opts.className = `vo-options vo-k-${x?.kind || 'none'}`;
    $('#vo-done').hidden = !x || x.kind !== 'count';
    if (!x || game.done) return render();
    if (x.kind === 'animal') {
      // the food in the middle of the farm (it can be dragged); the animals below, each a button with its trough
      scene.insertAdjacentHTML('beforeend', `<span class="vo-bg">${farmBackdropSvg()}</span>`);
      const food = document.createElement('div');
      food.className = 'vo-card vo-drag';
      food.dataset.food = x.food;
      food.setAttribute('role', 'img');
      food.innerHTML = `<span class="vo-card-art">${foodSvg(x.food)}</span><span class="vo-card-name"></span>`;
      scene.appendChild(food);
      for (const a of x.options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vo-animal-btn';
        b.dataset.zone = a;
        b.dataset.dish = dishOf(a);
        // the face over the animal (faceSvg: glad as it eats, "nee, dank je"), empty until it is chosen
        b.innerHTML = `<span class="vo-animal-art">${animalSvg(a, '', { among: x.options })}<span class="vo-face"></span></span><span class="vo-trough-art">${dishArt(a)}</span><span class="vo-name"></span>`;
        b.addEventListener('click', () => {
          if (wasDrag(b)) return;
          choose(a);
        });
        opts.appendChild(b);
      }
    } else {
      // the animal and its trough (where the food goes)
      const pen = document.createElement('div');
      pen.className = 'vo-pen';
      pen.dataset.zone = 'trough';
      pen.setAttribute('role', 'group');
      // the farm behind them; what lies in the trough lies inside it, behind its front wall
      // (counting: the long trough, the animal standing behind it; the big animal's line is set by the stylesheet)
      // (the dog and the cat: their own bowl, in the trough's box, so what lies in it lies the same way)
      const long = x.kind === 'count';
      const bowl = bowlOf(x.animal);
      pen.dataset.dish = dishOf(x.animal);
      pen.innerHTML = `<span class="vo-bg">${farmBackdropSvg()}</span><span class="vo-animal-art big">${animalSvg(x.animal, '', { lines: false, among: penSet(x) }).replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ')}<span class="vo-face"></span></span><span class="vo-trough${bowl ? ` vo-bowl vo-bowl-${bowl}` : ''}"><span class="vo-trough-art">${bowl ? bowlBackSvg(bowl, long) : troughBackSvg(long)}</span><span class="vo-in" aria-hidden="true"></span><span class="vo-trough-front">${bowl ? bowlFrontSvg(bowl, long) : troughFrontSvg(long)}</span>${long ? `<span class="vo-sign" role="img"></span><button type="button" class="vo-take"></button>` : ''}</span>`;
      // counting: the trough (or bowl) is one button that takes the last one put in out again (as Eieren rapen's basket;
      // the review of #627: what lies in it is a heap to look at, too close together for a button each)
      pen.querySelector('.vo-take')?.addEventListener('click', takeOut);
      scene.appendChild(pen);
      if (x.kind === 'food') {
        for (const f of x.options) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'vo-food vo-drag';
          b.dataset.food = f;
          b.innerHTML = `<span class="vo-card-art">${foodSvg(f)}</span><span class="vo-name"></span>`;
          b.addEventListener('click', () => {
            if (wasDrag(b)) return;
            choose(f);
          });
          opts.appendChild(b);
        }
      } else {
        pen.querySelector('.vo-sign').innerHTML = countSignSvg(x.n);
        x.pile.forEach((u, k) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'vo-unit vo-drag';
          b.dataset.k = String(k);
          b.dataset.food = u;
          b.innerHTML = `<span class="vo-unit-art">${foodSvg(u)}</span>`;
          b.addEventListener('click', () => {
            if (wasDrag(b)) return;
            toggleUnit(k);
          });
          opts.appendChild(b);
        });
      }
    }
    render();
    keepFocus();
  }

  /** Keyboard and screen readers: when the focus was in the game (or nowhere), it goes to the first option that can be
   *  pressed now, never to the page's start (a disabled or replaced button loses it). */
  function keepFocus(sel = '#vo-options button:not(:disabled), #vo-done:not([hidden]):not(:disabled)') {
    const a = document.activeElement;
    if (!onScreen('voeren') || (a && a !== document.body && (!a.closest('#screen-voeren') || !a.disabled && a.isConnected))) return;
    focusOn($(sel));
  }

  /** A line about the trough, or its bowl version for the dog's and the cat's bowl. */
  const bin = (key) => (q() && bowlOf(q().animal) ? `${key}Bowl` : key);

  /** The words, states and dots of the question now. */
  function render() {
    if (!game) return;
    const x = q();
    $('#vo-sub').textContent = t('voeren.age', { age: TIERS[game.tier].age });
    $('#vo-title').textContent = t('voeren.title', { n: Number(game.roundId.split('-')[1]) });
    $('#vo-say').textContent = (game.line ? game.line() : ask());
    $('#vo-say').classList.toggle('why', !!game.line);
    // a right answer in the farm's own tint, a "try again" in the quiet brand tint (never red)
    $('#vo-say').classList.toggle('again', !!game.line && game.tone === 'again');
    renderDots();
    if (!x || game.done) return;
    const pen = $('#vo-scene .vo-pen');
    if (pen) pen.setAttribute('aria-label', t(bin('voeren.pen'), { animal: animalName(x.animal) }));
    if (x.kind === 'food' || x.kind === 'animal') {
      const right = x.kind === 'food' ? x.food : x.animal;
      for (const b of document.querySelectorAll('#vo-options button')) {
        const id = b.dataset.food || b.dataset.zone;
        const name = x.kind === 'food' ? foodName(id) : animalName(id);
        b.querySelector('.vo-name').textContent = name;
        b.setAttribute('aria-label', x.kind === 'food' ? t('voeren.giveAria', { food: name }) : t('voeren.toAria', { animal: name }));
        const tried = game.st.tried.includes(id);
        b.classList.toggle('tried', tried && !game.waiting);
        b.disabled = (tried && !game.waiting) || game.waiting;
        b.classList.toggle('help', game.st.help && !game.waiting && id === right);
      }
      const card = $('#vo-scene .vo-card');
      if (card) {
        card.querySelector('.vo-card-name').textContent = foodName(x.food);
        card.setAttribute('aria-label', foodName(x.food));
      }
      if (game.waiting && x.kind === 'food') {
        const inBox = $('#vo-scene .vo-in');
        if (inBox && !inBox.childElementCount) inBox.innerHTML = `<span class="vo-unit-art">${foodSvg(x.food, '', true)}</span>`;
      }
    } else {
      // the pile and the trough
      const inBox = $('#vo-scene .vo-in');
      const pile = $('#vo-options');
      for (const b of document.querySelectorAll('#vo-options .vo-unit, #vo-scene .vo-in .vo-unit')) {
        const k = Number(b.dataset.k);
        const inside = game.trough.includes(k);
        // in the trough it stands on the trough's floor; in the pile it sits in the middle of its round button
        if (inside && b.parentElement !== inBox) (inBox.appendChild(b), (b.querySelector('.vo-unit-art').innerHTML = foodSvg(b.dataset.food, '', true)));
        if (!inside && b.parentElement !== pile) (pile.appendChild(b), (b.querySelector('.vo-unit-art').innerHTML = foodSvg(b.dataset.food)));
        if (!inside) for (const prop of ['left', 'bottom', 'z-index']) b.style.removeProperty(prop);
        // in the trough only a drawing (the trough's own button takes one out); in the pile a button to put it in
        b.setAttribute('aria-label', t(bin('voeren.inAria'), { food: t(`voeren.u.${b.dataset.food}`) }));
        if (inside) b.setAttribute('aria-hidden', 'true');
        else b.removeAttribute('aria-hidden');
        b.disabled = game.waiting || inside;
      }
      layHeap(inBox);
      // the pile keeps its order (a thing taken out goes back to its own place)
      [...pile.children].sort((a, b) => Number(a.dataset.k) - Number(b.dataset.k)).forEach((el) => pile.appendChild(el));
      const take = $('#vo-scene .vo-take');
      const n = game.trough.length;
      take.setAttribute('aria-label', t(bin(n ? 'voeren.troughAriaOut' : 'voeren.troughAria'), { n }));
      take.disabled = game.waiting || !n;
      const sign = $('#vo-scene .vo-sign');
      if (sign) sign.setAttribute('aria-label', t('voeren.signAria', { n: x.n }));
      $('#vo-done').textContent = t('voeren.done');
      $('#vo-done').disabled = game.waiting;
    }
  }

  /** The trough at 5-7: what lies in it as a heap (heapSpots: first in, lowest and in front; a row on top resting on two
   *  below it). heapLayout spaces them (flat things at their full width, fewer rows first, at most HEAP_ROWS) on the
   *  trough's width or the bowl's floor (perRowIn). Each thing above the front row lies on the highest drawing under it
   *  (heapBottoms, art.js footBox), so it rests there, never in the air (the review of #627), and its button (a whole
   *  48 px square, on top) never lies over a drawing below it: what shows of each drawing is its own to tap. */
  function layHeap(inBox) {
    const items = game.trough.map((k) => inBox.querySelector(`.vo-unit[data-k="${k}"]`)).filter(Boolean);
    if (!items.length) return void $('#vo-scene .vo-take')?.style.removeProperty('top');
    const u = items[0].offsetWidth || 48;
    const dish = dishOf(q().animal);
    const { pitch, scale } = heapLayout(dish, inBox.clientWidth, u, items.length, Math.max(1, ...items.map((b) => footWide(b.dataset.food))));
    const spots = heapSpots(items.length, perRowIn(dish, inBox.clientWidth, pitch));
    const bottoms = heapBottoms(spots, pitch, u, items.map((b) => footBox(b.dataset.food)), scale);
    items.forEach((b, i) => {
      const [x, row] = spots[i];
      b.style.left = `calc(50% + ${x * pitch - u / 2}px)`;
      b.style.bottom = `${bottoms[i]}px`;
      b.style.zIndex = String(10 + row);
      b.style.setProperty('--vo-k', String(scale));
    });
    // the trough's button reaches up over the heap, so a tap on what lies in it takes one out too
    const take = $('#vo-scene .vo-take');
    if (take) {
      const top = Math.min(...items.map((b) => b.getBoundingClientRect().top));
      take.style.top = `${Math.min(0, Math.round(top - take.parentElement.getBoundingClientRect().top))}px`;
    }
  }
  // a turned phone: the trough is wider or narrower, so the heap is laid again
  window.addEventListener('resize', () => {
    if (game && !game.done && onScreen('voeren') && q()?.kind === 'count') layHeap($('#vo-scene .vo-in'));
  });

  function renderDots() {
    const box = $('#vo-dots');
    box.textContent = '';
    for (let k = 0; k < ROUND_LEN; k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('voeren.dots', { done: Math.min(game.i, ROUND_LEN), total: ROUND_LEN }));
  }

  /** The animal glad (a hop; still with reduced motion, the line says it). */
  function hop(el) {
    if (!el) return;
    el.classList.remove('hop');
    void el.offsetWidth;
    el.classList.add('hop');
  }

  /** 4-5, the right animal: it eats the food, glad. Its face (faceSvg 'happy': the eye closed in a smile, a chewing
   *  mouth) over it, and the food from the card (or where the finger let it go) to its mouth, gone in three bites
   *  (voeren.css vo-eat, EAT_MS). Reduced motion: the end at once, the food gone and the glad face. */
  function eat(animal, from = null) {
    const btn = $(`#vo-options [data-zone="${CSS.escape(animal)}"]`);
    if (!btn) return;
    btn.classList.add('eat');
    const face = btn.querySelector('.vo-face');
    if (face) face.innerHTML = faceSvg(animal, 'happy', '', { among: q()?.options });
    const card = $('#vo-scene .vo-card');
    const svgEl = bigAnimal(animal, 'happy');
    const ab = animalBox(animal, FARM_SET);
    if (still() || !card || !svgEl || !ab) return;
    const src = from || card.querySelector('.vo-card-art').getBoundingClientRect();
    if (!src.width) return;
    const [mx, my, sc] = meetPoint(ab.vb, svgEl.getBoundingClientRect(), FACE[animal].mouth, true);
    const size = Math.max(28 * uiScale(), 9 * FACE[animal].r * sc); // about as big as the animal's head
    const bite = document.createElement('span');
    bite.className = 'vo-bite';
    bite.setAttribute('aria-hidden', 'true');
    bite.innerHTML = foodSvg(card.dataset.food);
    bite.style.left = `${src.left}px`;
    bite.style.top = `${src.top}px`;
    bite.style.width = `${src.width}px`;
    bite.style.height = `${src.height}px`;
    // the food's middle a little in front of the mouth, so the bites go into it
    bite.style.setProperty('--vo-dx', `${(mx + size * 0.16 - (src.left + src.width / 2)).toFixed(1)}px`);
    bite.style.setProperty('--vo-dy', `${(my - size * 0.1 - (src.top + src.height / 2)).toFixed(1)}px`);
    bite.style.setProperty('--vo-s', (size / src.width).toFixed(3));
    bite.addEventListener('animationend', () => bite.remove());
    $('#vo-scene').appendChild(bite);
  }

  /** 4-5, an animal that does not eat this: a mild "nee, dank je" face over it (faceSvg 'bah': its eye squeezed shut,
   *  its tongue out, a small shake of the head), the food staying where it is; never sad or cross. */
  function bah(animal) {
    const btn = $(`#vo-options [data-zone="${CSS.escape(animal)}"]`);
    if (!btn) return;
    const face = btn.querySelector('.vo-face');
    if (face) face.innerHTML = faceSvg(animal, 'bah', '', { among: q()?.options });
    btn.classList.remove('bah');
    void btn.offsetWidth;
    btn.classList.add('bah');
    bigAnimal(animal, 'bah');
  }

  /** 4-5: the chosen animal big in the farm above the buttons, glad as it eats ('happy') or "nee, dank je" ('bah'), its
   *  face over it (the re-score reviews of 27 Dec 2026: on its button alone the reaction was too small to see). The food
   *  card stands on the right of the meadow, the animal comes on the left, facing it; it stays until the next choice or
   *  question. Gives its drawing's svg (for where its mouth is). */
  function bigAnimal(animal, mood) {
    const scene = $('#vo-scene');
    scene.querySelector('.vo-react')?.remove();
    const el = document.createElement('span');
    el.className = `vo-react ${mood === 'happy' ? 'eat' : 'bah'}`;
    el.dataset.animal = animal;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="vo-react-art">${animalSvg(animal, '', { lines: false, among: FARM_SET }).replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ')}<span class="vo-face">${faceSvg(animal, mood, '', { px: true, bottom: true, among: FARM_SET })}</span></span>`;
    scene.appendChild(el);
    return el.querySelector('.vo-react-art > svg');
  }

  /** 3-4 and 5-7, a right answer: the pen's animal glad (its eye closed in a smile, a smile), as long as the line stays. */
  function glad() {
    const box = $('#vo-scene .vo-pen .vo-face');
    if (box && q()) box.innerHTML = faceSvg(q().animal, 'happy', '', { px: true, bottom: true, among: penSet(q()) });
  }

  function dropBites() {
    for (const el of document.querySelectorAll('#screen-voeren .vo-bite')) el.remove();
  }

  // ---------- a choice ----------

  function choose(choice, fromDrag = false, from = null) {
    if (!game || game.done || game.waiting) return false;
    const x = q();
    if (x.kind === 'count') return false;
    const r = tryChoice(game.st, x, choice);
    if (r.again) return false;
    if (!fromDrag) tap();
    sfx.unlock();
    if (r.right) {
      game.results[game.i] = game.st.tried.length === 0;
      game.waiting = true;
      const animal = x.kind === 'food' ? x.animal : choice;
      game.line = () => (x.kind === 'animal' ? t(`voeren.eat.${animal}`) : t(`voeren.yes.${animal}`));
      game.tone = 'yes';
      sfx.plink();
      if (x.kind === 'food') (glad(), hop($('#vo-scene .vo-animal-art')));
      else {
        $(`#vo-options [data-zone="${CSS.escape(choice)}"]`)?.classList.add('fed');
        eat(choice, from);
        $('#vo-scene .vo-card')?.classList.add('given');
      }
      render();
      later(nextDelay(game.tier), next);
    } else {
      if (r.counted) game.mistakes++;
      game.st = r.st;
      game.line = () => x.kind === 'food' ? t('voeren.noFood', { food: foodName(choice) }) : t(`voeren.bah.${choice}`);
      game.tone = 'again';
      if (x.kind === 'animal') bah(choice);
      sfx.boop();
      render();
      keepFocus();
    }
    return true;
  }

  /** At 5-7: a thing from the pile into the trough, or out of it again. */
  /** At 5-7, a tap on the trough (or bowl): the last one put in goes back to the pile. The focus stays on the trough
   *  while something is in it (Enter again takes the next one out). */
  function takeOut() {
    if (!game || game.waiting || !game.trough.length) return;
    toggleUnit(game.trough[game.trough.length - 1], false, true);
  }

  function toggleUnit(k, into = null, fromTrough = false) {
    if (!game || game.done || game.waiting || q().kind !== 'count') return;
    const inside = game.trough.includes(k);
    if (into === true && inside) return;
    if (into === false && !inside) return;
    tap();
    sfx.unlock();
    game.trough = inside ? game.trough.filter((x) => x !== k) : [...game.trough, k];
    game.line = null;
    if (!inside) sfx.plink(2);
    render();
    // put in: the focus on the next one in the pile (or Klaar); taken out by the trough: on the trough while something is
    // in it, else on the one taken out, back in the pile
    const take = $('#vo-scene .vo-take:not(:disabled)');
    const el = inside ? (fromTrough && take) || document.querySelector(`.vo-unit[data-k="${k}"]`) : $('#vo-options .vo-unit:not(:disabled)') || $('#vo-done');
    focusOn(el);
  }

  function done() {
    if (!game || game.done || game.waiting || q().kind !== 'count') return;
    tap();
    sfx.unlock();
    const x = q();
    const r = judgeCount(x, game.trough.map((k) => x.pile[k]));
    if (r.right) {
      game.results[game.i] = !game.counted;
      game.waiting = true;
      game.line = () => t(`voeren.countYes.${x.animal}`, { n: x.n });
      game.tone = 'yes';
      sfx.plink();
      glad();
      hop($('#vo-scene .vo-animal-art'));
      render();
      later(nextDelay(game.tier), next);
      return;
    }
    if (!game.counted) game.mistakes++;
    game.counted = true;
    game.tone = 'again';
    game.line = () => r.other ? t(bin('voeren.countOther'), { food: t(`voeren.u.${x.other}`) }) : t(bin(r.have < r.want ? 'voeren.countLess' : 'voeren.countMore'), { have: r.have, want: r.want });
    sfx.boop();
    render();
  }
  $('#vo-done').addEventListener('click', done);

  function next() {
    clearTimer();
    game.waiting = false;
    game.i++;
    game.st = startQuestion();
    game.line = null;
    game.trough = [];
    game.counted = false;
    if (game.i >= ROUND_LEN) {
      finish();
      return;
    }
    build();
  }

  function finish() {
    game.done = true;
    const n = starsFor(game.mistakes);
    store.recordStars(meta.id, game.roundId, n);
    build();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('voeren.winText');
    const nx = nextRoundId(g.roundId);
    if (nx && !locked(nx.split('-')[0])) buttons.push([t('voeren.next'), 'big primary', () => (shell.hideOverlay(), startRound(nx))]);
    else if (nx) {
      text = `${text} ${t('voeren.lastFree')}`;
      buttons.push([t('voeren.more'), 'big primary', () => (shell.show('voeren-menu'), offer())]);
    }
    buttons.push([t('voeren.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('voeren.rounds'), 'big secondary', () => shell.show('voeren-menu')]);
    shell.showOverlay({
      art: `<span class="vo-ov-end"><span class="vo-ov-animal">${animalSvg(g.qs[ROUND_LEN - 1].animal)}</span><span class="vo-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`voeren.win${n}`),
      text,
      buttons,
    });
  }

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  // ---------- dragging ----------
  // A finger (or a mouse) takes a food (or, at 4-5, the food card) and lets it go over a drop place: the trough, or an
  // animal. A tap without moving is the button's own click. Pointer Events; the click a drag may bring is ignored.

  let dragEnded = 0;
  let dragged = null; // the element a drag just let go: its own click that may follow is not a tap
  const wasDrag = (el = null) => performance.now() - dragEnded < 400 && (!el || el === dragged);

  function zoneUnder(x, y) {
    for (const z of document.querySelectorAll('#screen-voeren [data-zone]')) {
      const r = z.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return z;
    }
    return null;
  }

  function endDrag(drop, e = null) {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    for (const z of document.querySelectorAll('#screen-voeren [data-zone].over')) z.classList.remove('over');
    d.el.classList.remove('held');
    d.el.style.removeProperty('z-index');
    if (!d.moved) return;
    dragEnded = performance.now();
    dragged = d.el;
    const at = d.el.querySelector('.vo-card-art')?.getBoundingClientRect() || null; // where the 4-5 food was let go
    d.el.style.removeProperty('transform');
    if (!drop || !e || !game) return;
    const z = zoneUnder(e.clientX, e.clientY);
    const x = q();
    if (!z || !x) return;
    if (x.kind === 'food' && z.dataset.zone === 'trough') choose(d.el.dataset.food, true);
    else if (x.kind === 'animal' && z.dataset.zone !== 'trough') choose(z.dataset.zone, true, at);
    else if (x.kind === 'count' && z.dataset.zone === 'trough') toggleUnit(Number(d.el.dataset.k), true);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < MOVE_START) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.el.classList.add('held');
      drag.el.style.zIndex = '30'; // over everything on its way (the heap in the trough too)
    }
    e.preventDefault();
    drag.el.style.transform = `translate(${dx}px, ${dy}px)`;
    const over = zoneUnder(e.clientX, e.clientY);
    for (const z of document.querySelectorAll('#screen-voeren [data-zone]')) z.classList.toggle('over', z === over && !z.disabled);
  }
  const onUp = (e) => e.pointerId === drag?.id && endDrag(true, e);
  const onCancel = (e) => e.pointerId === drag?.id && endDrag(false);
  $('#screen-voeren').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.vo-drag');
    if (!el || drag || !game || game.waiting || game.done || el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (el.classList.contains('vo-unit') && game.trough.includes(Number(el.dataset.k))) return; // one in the trough: a tap takes it out
    drag = { id: e.pointerId, el, x0: e.clientX, y0: e.clientY, moved: false };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  });
  $('#vo-scene').addEventListener('animationend', (e) => e.target.classList?.remove('hop'));
  $('#vo-options').addEventListener('animationend', (e) => e.target.classList?.remove('hop'));

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('voeren-menu');
    },
    leave,
    testHook() {
      return {
        state: () => {
          if (!game) return null;
          const x = q();
          return {
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            q: x ? JSON.parse(JSON.stringify(x)) : null,
            right: x && x.kind !== 'count' ? (x.kind === 'food' ? x.food : x.animal) : null,
            trough: game.trough.slice(),
            tried: game.st.tried.slice(),
            help: game.st.help,
            mistakes: game.mistakes,
            waiting: game.waiting,
            done: game.done,
            line: game.line ? game.line() : null,
          };
        },
        start: (id) => startRound(id),
        // where the pen animal's eye is on the screen (y), for the heap's height in the smoke test
        eyeY: () => {
          const svgEl = $('#vo-scene .vo-pen .vo-animal-art.big > svg');
          const ab = q() && animalBox(q().animal, penSet(q()));
          return svgEl && ab ? meetPoint(ab.vb, svgEl.getBoundingClientRect(), FACE[q().animal].eye, true)[1] : null;
        },
        // 4-5: every animal big in the farm in turn: its mouth (x) and the food card's left edge, then gone again
        reactMouths: () => {
          const card = $('#vo-scene .vo-card');
          if (!card) return null;
          const out = {};
          for (const a of Object.keys(FACE)) {
            const svgEl = bigAnimal(a, 'happy');
            out[a] = [meetPoint(animalBox(a, FARM_SET).vb, svgEl.getBoundingClientRect(), FACE[a].mouth, true)[0], card.getBoundingClientRect().left];
          }
          $('#vo-scene .vo-react')?.remove();
          return out;
        },
        choose: (c) => choose(c),
        isRight: (c) => !!q() && isRight(q(), c),
        unit: (k) => toggleUnit(k),
        done: () => done(),
        next: () => game?.waiting && next(),
        food: (u) => foodOf(u),
        stars: () => stars(),
      };
    },
  };
}
