// Verhaalreis (Story Trip; Mark in chat, 27 Dec 2026: "a game that progresses on each right answer. like a train or
// car. with an actual story. could also do a [Jack] and the giant beanstalk [sort of thing]"; release flag 'reis';
// docs/plans/verhaalreis-2026-12.md). The child (or a grown-up) picks a story and an age; each right answer moves the
// train, the car or Punt one stone on along the map, every second stone the story says what happens, and after the
// tenth answer comes the end scene. A wrong answer greys that one choice and the line says something gentle that
// belongs to the story (the train waits; near the giant the giant snores and turns over): the route never goes back.
// After two wrong tries the right answer glows. No timers; stars count mistakes only.
//
// The questions and an answer are pure (rules.js: Tafels' sums, Klok kijken's quarter hours, Kleurenkermis's colours,
// counting, shapes and sums to 20), the stories' routes in stories.js, the drawings in art.js. Saved (games.reis):
// stars per story and age (only ever raised) and the how-to card seen.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, STEPS, MAX_TRIES, starsFor, startTrip, answer, questionOf, glowing, finished } from './rules.js';
import { STORIES, STORY_IDS, BEATS, lineKey, waitKey, startKey, giantPoint } from './stories.js';
import { mapSvg, heroSvg, facing, endSvg, howSvg, countThingSvg, colouredSvg, shapeSvg, dotsSvg, blobSvg, tenFrameSvg, sizeSvg } from './art.js';
import { isOn, markTest } from '../../js/release.js';
import { createBoek } from './boek-ui.js';
import { BOOK_IDS, BOOK_FLAGS, COVERS } from './boek.js';
import { phrase } from '../klok/time.js';
import { clockSvg } from '../klok/art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';
import { getLang } from '../../js/i18n.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
/** How long the hero takes to the next stone (reis.css has the same), and the pause before the end card. */
const MOVE_MS = 700;
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function createReis(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (story) => meta.isLocked({ story }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // { trip, line (a closure: said again in a new language), moving, done }
  let game = null;
  let moveTimer = 0;
  let chimeTimer = 0;
  let endTimer = 0;
  const stopTimers = () => [moveTimer, chimeTimer, endTimer].forEach(clearTimeout);

  shell.unlock.onChange(() => {
    if (onScreen('reis-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'reis-menu') renderMenu();
    if (name !== 'reis') {
      // nothing plays on after the trip screen (a beat's chime, the end card); a step under way is done at once
      clearTimeout(chimeTimer);
      clearTimeout(endTimer);
      if (game && game.moving) {
        clearTimeout(moveTimer);
        game.moving = false;
      }
    }
  });
  shell.onLangChange(() => {
    if (onScreen('reis-menu')) renderMenu();
    if (game && onScreen('reis')) render();
  });

  const idOf = (story, tier) => `${story}-${tier}`;
  /** The stories shown now: a story with a release flag of its own only while it is on (De bonenstaak: terug naar beneden, 'reis-terug'). */
  const shownStories = () => STORY_IDS.filter((s) => !STORIES[s].flag || isOn(STORIES[s].flag));
  const title = (story) => t(`reis.${story}.title`);

  // ---------- menu ----------

  // the picture books (release flag 'reis-boek', Mark's mail of 28 Dec 2026, 09:30): the shelf replaces the map stories
  /** The books on the shelf now: a book with a release flag of its own only while it is on (De drie biggetjes and De kleine rode kip, 'reis-boek-2'). */
  const shownBooks = () => BOOK_IDS.filter((book) => !BOOK_FLAGS[book] || isOn(BOOK_FLAGS[book]));
  const boek = createBoek(shell, { onLeave: () => shell.show('reis-menu'), locked: (book) => meta.isLocked({ story: book }, shell.unlock.owned), offer: () => offer(), shown: (book) => shownBooks().includes(book) });
  function renderBooks(box) {
    const got = stars();
    for (const book of shownBooks()) {
      const head = menuHead(t(`reis.boek.${book}.title`), { art: `<img class="rb-cover" src="games/reis/boek/${COVERS[book].img}.webp" alt="">`, sub: t(`reis.boek.${book}.blurb`), cls: 'rs-head' });
      head.dataset.book = book;
      if (BOOK_FLAGS[book]) markTest(head, BOOK_FLAGS[book]); // acceptance only: the red mark on a book whose own flag is 'test'; a book without one is drawn exactly as before
      box.appendChild(head);
      const grid = document.createElement('div');
      grid.className = 'level-grid rs-grid';
      grid.dataset.foldHead = t(`reis.boek.${book}.title`);
      for (const tier of TIER_IDS) {
        const isLocked = locked(book);
        const n = isLocked ? 0 : got[`boek-${book}-${tier}`] || 0;
        const b = levelCell({ num: TIERS[tier].age, stars: n, locked: isLocked, cls: 'rs-age' });
        b.dataset.round = `boek-${book}-${tier}`;
        b.insertAdjacentHTML('beforeend', '<span class="sr-only"></span>');
        b.querySelector('.sr-only').textContent = `, ${isLocked ? t('reis.roundLocked', { story: t(`reis.boek.${book}.title`) }) : n ? t('reis.roundStars', { story: t(`reis.boek.${book}.title`), stars: n }) : t('reis.roundOpen', { story: t(`reis.boek.${book}.title`) })}`;
        tagAges(TIERS[tier].age, b);
        b.addEventListener('click', () => {
          tap();
          if (locked(book)) offer();
          else boek.open(book, tier);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  function renderMenu() {
    const box = $('#reis-menu');
    box.textContent = '';
    if (isOn('reis-boek')) {
      markTest(box, 'reis-boek'); // acceptance only: the red mark while the picture books are 'test'
      return renderBooks(box);
    }
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'reis-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('reis.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('reis');
        render(true);
      });
      box.appendChild(cont);
    }
    const got = stars();
    for (const story of shownStories()) {
      const head = menuHead(title(story), { art: mapSvg(story, 0), sub: t(`reis.${story}.blurb`), cls: 'rs-head' });
      head.dataset.story = story;
      markTest(head, STORIES[story].flag); // acceptance only: the red mark while its own flag is 'test' (release.js)
      box.appendChild(head);
      const grid = document.createElement('div');
      grid.className = 'level-grid rs-grid';
      grid.dataset.story = story;
      grid.dataset.foldHead = title(story);
      for (const tier of TIER_IDS) {
        const isLocked = locked(story);
        const id = idOf(story, tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: TIERS[tier].age, stars: n, locked: isLocked, cls: 'rs-age' });
        b.dataset.round = id;
        // the name is the visible words (the age, what it practises), then the story and its stars for a screen reader
        // only the age (Mark's rule of 28 Dec 2026: the app never names what a game practises)
        b.insertAdjacentHTML('beforeend', '<span class="sr-only"></span>');
        b.querySelector('.sr-only').textContent = `, ${isLocked ? t('reis.roundLocked', { story: title(story) }) : n ? t('reis.roundStars', { story: title(story), stars: n }) : t('reis.roundOpen', { story: title(story) })}`;
        tagAges(TIERS[tier].age, b); // Leeftijden (ages.js)
        b.addEventListener('click', () => {
          tap();
          if (locked(story)) offer();
          else start(story, tier);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#reis-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('reis.lockedLead'));
  }

  // ---------- a trip ----------

  function start(story, tier, seed = null) {
    if (!STORIES[story] || !TIERS[tier] || !shownStories().includes(story)) return;
    if (locked(story)) {
      offer();
      return;
    }
    stopTimers();
    const s = seed ?? crypto.getRandomValues(new Uint32Array(1))[0]; // a new trip, new questions
    game = { trip: startTrip({ story, tier, seed: s, steps: STORIES[story].steps || null }), line: () => t(startKey(story)), moving: false, done: false };
    // a new trip: its choices and its map are built afresh (never the last trip's buttons)
    $('#rs-options').dataset.key = '';
    $('#rs-map').dataset.key = '';
    shell.show('reis');
    render(true);
    if (!seenHow().seen) {
      shell.showOverlay({
        art: `<span class="rs-ov">${howSvg()}</span>`,
        title: t('reis.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('reis.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { seen: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    stopTimers();
    if (game) game.moving = false;
    shell.hideOverlay();
    shell.show('reis-menu');
  }
  $('#reis-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  /** The hero on its stone (`pos`), facing the way the route goes on; moved there smoothly unless `jump`. */
  function placeHero(pos, jump, face = facing(game.trip.story, pos)) {
    const hero = $('#rs-map .rs-hero');
    if (!hero) return;
    const [x, y] = STORIES[game.trip.story].points[Math.min(pos, STEPS)];
    hero.removeAttribute('transform');
    hero.classList.toggle('jump', !!jump || reduced());
    hero.style.transform = `translate(${x}px, ${y}px)`;
    const inner = hero.querySelector('.rs-hero-in');
    if (inner) inner.style.transform = face < 0 ? 'scaleX(-1)' : '';
  }

  /** The giant on the way down (terug), GIANT_GAP stones behind Punt: glides along with Punt, never closer. */
  function placeChaser(pos, jump) {
    const g = $('#rs-map .rs-chaser');
    if (!g) return;
    const [x, y] = giantPoint(pos);
    g.removeAttribute('transform');
    g.classList.toggle('jump', !!jump || reduced());
    g.style.transform = `translate(${x}px, ${y}px)`;
  }

  /** The map: drawn again at a new step (`full`) or when the hero arrives; the hero glides from where it stood. */
  function drawMap(full) {
    const { story, pos } = game.trip;
    const box = $('#rs-map');
    const key = `${game.trip.seed}:${story}:${pos}`; // no words in the map: a new language never redraws it
    if (full || box.dataset.key !== key) {
      const from = full ? pos : Number(box.dataset.pos ?? pos);
      box.innerHTML = mapSvg(story, pos);
      box.dataset.key = key;
      // the hero starts where it stood (the stone before) and glides on to its new stone
      if (from !== pos && !full) {
        const hero = box.querySelector('.rs-hero-in');
        if (hero) hero.innerHTML = heroSvg(story, from);
        const pts = STORIES[story].points;
        const travel = pts[Math.min(pos, STEPS)][0] < pts[from][0] - 1 ? -1 : pts[Math.min(pos, STEPS)][0] > pts[from][0] + 1 ? 1 : facing(story, from);
        placeHero(from, true, travel);
        placeChaser(from, true);
        void box.offsetWidth; // the start position is laid out before the glide begins
        placeChaser(pos, false);
        if (hero) hero.innerHTML = heroSvg(story, pos);
        placeHero(pos, false, travel); // it faces the way it travels; turns onward when it arrives (choose)
      } else {
        placeHero(pos, full);
        placeChaser(pos, true);
      }
      box.dataset.pos = String(pos);
    }
    box.setAttribute('aria-label', t('reis.mapAria', { story: title(story), n: Math.min(pos, STEPS), total: STEPS }));
  }

  function optionLabel(q, v) {
    if (q.kind === 'kleur') return t(`reis.colour.${v}`);
    if (q.kind === 'vorm') return t(`reis.shape.${v}`);
    if (q.kind === 'kleinst' || q.kind === 'hoogst') return t(`reis.size.${q.thing}.${v}`);
    if (['klok', 'klokuur', 'zelfde'].includes(q.kind)) return capital(phrase(v, getLang()));
    if (q.kind === 'num' && q.unit) return t(`reis.unit.${q.unit}`, { n: v });
    return String(v);
  }

  /** The question's words and picture and its choices (built again only for a new question or language). */
  function drawQuestion() {
    const trip = game.trip;
    const q = questionOf(trip);
    const opts = $('#rs-options');
    const pic = $('#rs-pic');
    if (!q || game.done) {
      $('#rs-q').textContent = '';
      $('#rs-q').dataset.said = '';
      pic.textContent = '';
      opts.textContent = '';
      opts.dataset.key = '';
      return;
    }
    const s = STORIES[trip.story];
    let words;
    if (q.key) words = t(q.key, q.vars || {}); // a fairy tale asks its own question
    else if (q.kind === 'tel') words = t(`reis.q.tel.${s.count}`);
    else if (q.kind === 'kleur') words = t(`reis.q.kleur.${s.colour}`, { colour: t(`reis.colour.${q.colour}`) });
    else if (q.kind === 'vorm') words = t(`reis.q.vorm.${q.shape}`);
    else if (q.kind === 'klok') words = t('reis.q.klok');
    else if (q.kind === 'gat') words = t('reis.q.gat', { a: q.a, c: q.c });
    else if (q.kind === 'tien') words = t('reis.q.tien', { a: q.a });
    else words = t(`reis.q.${q.kind}`, { a: q.a, b: q.b });
    // a sum with a box (7 + □ = 12) is shown as it is and said in words ("7 plus hoeveel is 12?"): the box itself has no sound
    const said = q.kind === 'gat' ? t('reis.say.gat', { a: q.a, c: q.c }) : q.kind === 'tien' ? t('reis.say.tien', { a: q.a }) : '';
    const qKey = `${words}|${said}`;
    if ($('#rs-q').dataset.said !== qKey) {
      $('#rs-q').dataset.said = qKey;
      if (said) {
        $('#rs-q').innerHTML = '<span aria-hidden="true"></span><span class="sr-only"></span>';
        $('#rs-q').firstChild.textContent = words;
        $('#rs-q').lastChild.textContent = said;
      } else $('#rs-q').textContent = words;
    }
    $('#rs-q').classList.toggle('sum', ['plus', 'min', 'keer', 'gat', 'tien'].includes(q.kind));
    const key = `${trip.seed}:${trip.story}:${trip.tier}:${trip.pos}:${getLang()}`;
    if (opts.dataset.key !== key) {
      opts.dataset.key = key;
      opts.dataset.kind = q.kind;
      pic.dataset.kind = q.kind;
      // the picture: the things to count, or the clock
      if (q.kind === 'tel') pic.innerHTML = Array.from({ length: q.n }, () => `<span class="rs-thing">${countThingSvg(q.thing || s.count)}</span>`).join('');
      else if (q.kind === 'klok' || q.kind === 'zelfde') pic.innerHTML = clockSvg(q.t, { cls: 'rs-clock' });
      else if (q.kind === 'klokuur') pic.innerHTML = clockSvg(q.t, { cls: 'rs-clock' }); // the start on the clock: count the hours on
      else if (q.kind === 'kleur') pic.innerHTML = `<span class="rs-thing">${blobSvg(q.colour)}</span>`; // the asked colour as a blob with its mark: a child who cannot read matches it
      else if (q.kind === 'tien' || q.kind === 'gat') pic.innerHTML = `<span class="rs-frame${q.c > 10 ? ' two' : ''}">${tenFrameSvg(q.a, q.c)}</span>`; // ten-frames: count the empty cells to find what is missing
      else if (q.kind === 'vorm') pic.innerHTML = `<span class="rs-thing">${shapeSvg(q.shape, { outline: true })}</span>`; // the asked shape as an outline
      else pic.textContent = '';
      opts.textContent = '';
      for (const v of q.options) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn secondary rs-opt';
        b.dataset.value = String(v);
        if (q.kind === 'kleur') b.innerHTML = colouredSvg(s.colour, v);
        else if (q.kind === 'vorm') b.innerHTML = shapeSvg(v);
        else if (q.kind === 'tel') b.innerHTML = `<span class="rs-num">${v}</span>${dotsSvg(v)}`;
        else if (q.kind === 'klok' || q.kind === 'klokuur') b.innerHTML = '<span class="rs-time"></span>';
        else if (q.kind === 'zelfde') b.innerHTML = clockSvg(v, { small: true, cls: 'rs-mini' });
        else if (q.kind === 'kleinst' || q.kind === 'hoogst') b.innerHTML = sizeSvg(q.thing, v);
        else if (q.kind === 'num' && q.unit) b.innerHTML = '<span class="rs-num rs-unit"></span>';
        else b.innerHTML = `<span class="rs-num">${v}</span>`;
        if (q.kind === 'klok' || q.kind === 'klokuur') b.querySelector('.rs-time').textContent = optionLabel(q, v);
        if (q.kind === 'num' && q.unit) b.querySelector('.rs-unit').textContent = optionLabel(q, v);
        b.setAttribute('aria-label', optionLabel(q, v));
        b.addEventListener('click', () => choose(v));
        opts.appendChild(b);
      }
    }
    const glow = glowing(trip);
    for (const b of opts.querySelectorAll('.rs-opt')) {
      const v = ['kleur', 'vorm', 'kleinst', 'hoogst'].includes(q.kind) ? b.dataset.value : Number(b.dataset.value);
      const tried = trip.tried.includes(v);
      b.classList.toggle('tried', tried);
      b.setAttribute('aria-disabled', String(tried || game.moving));
      b.classList.toggle('help', glow && v === q.answer && !game.moving);
    }
  }

  function render(full = false) {
    if (!game) return;
    const { story, tier } = game.trip;
    $('#rs-sub').textContent = t('reis.age', { age: TIERS[tier].age });
    $('#rs-title').textContent = title(story);
    drawMap(full);
    const say = game.line ? game.line() : '';
    if ($('#rs-say').textContent !== say) $('#rs-say').textContent = say; // a live region: only a new line is said
    drawQuestion();
  }

  // ---------- an answer ----------

  function choose(value) {
    if (!game || game.done || game.moving) return;
    const before = game.trip;
    const r = answer(before, value);
    if (r.result === 'same') return;
    tap();
    sfx.unlock();
    game.trip = r.trip;
    const story = before.story;
    if (r.result === 'again') {
      // nothing goes back: only this choice greys, and the story waits (near the giant: the giant snores and turns over)
      const k = waitKey(story, before.pos);
      game.line = glowing(game.trip) ? () => `${t(k)} ${t('reis.glow')}` : () => t(k);
      sfx.boop();
      const giant = $('#rs-map .rs-giant');
      if (giant && k.endsWith('.snore')) {
        giant.classList.remove('turn');
        void giant.getBoundingClientRect();
        giant.classList.add('turn');
      }
      render();
      return;
    }
    // right: one stone on, the story's line for that stone
    const pos = game.trip.pos;
    game.line = () => t(lineKey(story, pos));
    game.moving = true;
    sfx.plink(2);
    if (story === 'terug') sfx.thud(0.5); // the giant's big friendly step behind
    if (lineKeyIsBeat(story, pos)) chimeTimer = setTimeout(() => sfx.chime(), reduced() ? 100 : MOVE_MS - 200);
    // the last stone: the stars are saved now, so leaving during the last glide loses nothing
    if (finished(game.trip)) saveEnd();
    render();
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => {
      if (!game) return;
      game.moving = false;
      placeHero(game.trip.pos, true); // arrived: turned the way the route goes on
      // a beat: its landmark moves a little (a hop, a wobble, the sails turning; never with reduced motion, reis.css)
      $(`#rs-map .rs-lm[data-at="${game.trip.pos}"]`)?.classList.add('cheer');
      if (game.done) finish();
      else render();
    }, reduced() ? 250 : MOVE_MS);
  }
  const lineKeyIsBeat = (story, pos) => BEATS.includes(pos) || /\.beat\d+$/.test(lineKey(story, pos));

  /** The end reached: the stars saved (only ever raised), the trip done (no Verder spelen). */
  function saveEnd() {
    game.done = true;
    const { story, tier, mistakes } = game.trip;
    store.recordStars(meta.id, idOf(story, tier), starsFor(mistakes));
  }

  function finish() {
    const g = game;
    const { story, tier, mistakes } = g.trip;
    const nStars = starsFor(mistakes);
    sfx.chime();
    render();
    endTimer = setTimeout(() => {
      if (game !== g || !onScreen('reis')) return;
      const buttons = [];
      let text = t(`reis.${story}.end`);
      const more = shownStories().some((s) => locked(s));
      if (more && !locked(story)) {
        text = `${text} ${t('reis.lastFree')}`;
      }
      buttons.push([t('reis.again2'), 'big primary', () => (shell.hideOverlay(), start(story, tier))]);
      if (more && !locked(story)) buttons.push([t('reis.more'), 'big secondary', () => (shell.show('reis-menu'), offer())]);
      buttons.push([t('reis.stories'), 'big secondary', () => shell.show('reis-menu')]);
      shell.showOverlay({
        art: `<span class="rs-end">${endSvg(story)}</span><span class="rs-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < nStars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span>`,
        title: t(`reis.win${nStars}`),
        text,
        buttons,
      });
    }, reduced() ? 300 : 900);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('reis-menu');
    },
    leave,
    leaveBoek: () => boek.leave(),
    testHook() {
      return {
        boek: boek.testHook(),
        state: () =>
          game && {
            story: game.trip.story,
            tier: game.trip.tier,
            pos: game.trip.pos,
            tried: game.trip.tried.slice(),
            mistakes: game.trip.mistakes,
            question: questionOf(game.trip) && JSON.parse(JSON.stringify(questionOf(game.trip))),
            glow: glowing(game.trip),
            moving: game.moving,
            done: game.done,
            line: game.line && game.line(),
            maxTries: MAX_TRIES,
          },
        start: (story, tier, seed) => start(story, tier, seed ?? 1),
        choose: (v) => choose(v),
        stars: () => stars(),
      };
    },
  };
}
