// Verhalen (Stories): short picture stories from around the world, read page by page (Mark's mail
// of 10 Dec 2026: "Kunnen we een proef doen met ... stories? ... korte verhaaltjes van over de
// wereld. Slide right voor een page turn of zo.").
//
// The Boekenplank on the home screen has a book per collection (Van over de wereld, Uit de Lage Landen, Esopet; Mark's
// mail of 11 Dec 2026: "er moeten dus meerdere boeken komen"); a book opens its own story list with covers; a story that turns its page by a swipe (from right to left the next
// page, as in a book; the other way back) or by the big arrow buttons (keyboard and screen readers
// too, and the arrow keys); the last page shows where the story comes from on a world map, with
// "Nog een verhaal" and "Terug". Nothing to win or lose, no timer, no voice: the child reads, or a
// grown-up reads aloud. The page slides calmly; with reduced motion it simply changes.
//
// Saved: nothing. The page the child is on lives in memory (`book`) until the app closes.
import { meta } from './meta.js';
import { shelvesShown, storyById, pageLines, turn, swipeDir, nextStory, SONGS } from './stories.js';
import { sceneSvg, coverSvg, worldSvg, kunstPage, kunst2Page } from './art.js';
import { optionCard, menuLine } from '../../js/menu.js';
import { foldLocked } from '../../js/fold.js';
import { isOn, markShownBy } from '../../js/release.js';

const $ = (sel) => document.querySelector(sel);
const TURN_MS = 260; // one calm slide out and in
// two small notes around the mice's sung line (Rijstbal); drawn, not a ♪ character (the app's fonts are subset)
const NOTE = '<svg class="vh-note" viewBox="0 0 20 24" aria-hidden="true" focusable="false"><ellipse cx="7" cy="18" rx="5.5" ry="4.2" transform="rotate(-20 7 18)" fill="currentColor"/><path d="M11.6 16.5V2q6 1.6 7.4 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

export function createVerhalen(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (id) => meta.isLocked({ story: id }, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the books shown (Uit de Lage Landen only while 'verhalen-lage-landen' is on, Esopet while 'verhalen-esopet' is) and
  // all their stories in order; the story list shows one book, the one tapped on the home screen (or the book of the
  // story last opened), and Nog een verhaal stays in that book
  const shelves = () => shelvesShown(isOn);
  const shown = () => shelves().flatMap((sh) => sh.stories);
  let bookId = null; // the book open now: an id of SHELVES
  const shelf = () => shelves().find((sh) => sh.id === bookId) || shelves()[0];
  const shelfOf = (id) => shelves().find((sh) => sh.stories.includes(id));

  // { id, page } — page 0..pages-1 a page of the story, `pages` the end page with the map; memory only
  let book = null;
  let turning = null; // the running page turn: { anims, swap }; finished at once by the next one (finishTurn)
  let ready = null; // the next page's picture, built ahead while the child reads (prepareNext): { key, node }
  let fitKey = ''; // what the text box's height was measured for (fitText): story, language, width

  shell.unlock.onChange(() => {
    if (onScreen('verhalen-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'verhalen-menu') renderMenu();
  });
  shell.onLangChange(() => {
    if (onScreen('verhalen-menu')) renderMenu();
    if (book) render();
  });
  // the web font arrived: lines may break elsewhere, so the text box is measured again
  document.fonts?.ready?.then(() => {
    fitKey = '';
    if (book && onScreen('verhalen')) fitText();
  });
  // a new width (a phone turned, a window resized): the text box is measured again for it
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      if (book && onScreen('verhalen')) fitText();
    }).observe($('#vh-stage'));
  }

  // ---------- the story picker ----------

  const title = (s) => t(`verhalen.${s.id}.title`);
  const place = (s) => t(`verhalen.${s.id}.place`);

  function renderMenu(focusId = null) {
    const box = $('#verhalen-menu');
    box.textContent = '';
    const sh = shelf();
    bookId = sh.id;
    // the bar names the book; the list is that book's covers
    $('#verhalen-menu-title').textContent = t(`verhalen.shelf.${sh.id}`);
    $('#screen-verhalen-menu').dataset.book = sh.id;
    const s = book && storyById(book.id);
    if (s && book.page > 0 && book.page < s.pages && !locked(s.id) && sh.stories.includes(s.id)) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'verhalen-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('verhalen.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('verhalen');
        render();
        $('#vh-next').focus({ preventScroll: true });
      });
      box.appendChild(cont);
    }
    const lead = document.createElement('div'); // not a heading of the covers: foldLocked copies no line into the fold
    lead.className = 'vh-lead-box';
    lead.appendChild(menuLine(t('verhalen.lead'), { cls: 'vh-lead' }));
    box.appendChild(lead);
    // the book's covers (its name is in the bar above)
    const grid = document.createElement('div');
    grid.className = 'pic-grid vh-covers';
    grid.dataset.shelf = sh.id;
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-labelledby', 'verhalen-menu-title');
    for (const st of sh.stories.map(storyById)) {
      const isLocked = locked(st.id);
      const card = optionCard({
        art: coverSvg(st),
        title: title(st),
        sub: t('verhalen.from', { place: place(st) }),
        locked: isLocked,
        cls: 'pic vh-cover',
      });
      card.dataset.story = st.id;
      card.addEventListener('click', () => {
        tap();
        if (locked(st.id)) offer();
        else openStory(st.id);
      });
      grid.appendChild(card);
    }
    box.appendChild(grid);
    foldLocked(box);
    if (focusId) box.querySelector(`[data-story="${focusId}"]`)?.focus({ preventScroll: false });
  }

  $('#verhalen-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // two stories of every book are free, so "Twee verhalen zijn gratis" is true in the book in hand
  function offer() {
    shell.offerUnlock(t('verhalen.lockedLead'));
  }

  // ---------- the book ----------

  function openStory(id) {
    const s = storyById(id);
    if (!s || !shown().includes(id)) return; // a story on a shelf whose flag is off does not open
    if (locked(id)) return offer();
    bookId = shelfOf(id).id; // Terug and Nog een verhaal stay in this story's book
    finishTurn();
    book = { id, page: 0 };
    ready = null;
    shell.show('verhalen');
    render();
    $('#vh-next').focus({ preventScroll: true });
  }

  function leave(focusId = null) {
    finishTurn();
    drag = null;
    $('#vh-page').style.transform = '';
    shell.hideOverlay();
    shell.show('verhalen-menu');
    if (focusId) renderMenu(focusId);
  }
  $('#verhalen-back').addEventListener('click', () => {
    tap();
    leave(book?.id);
  });

  /** Draw the page in hand: its picture and text, or the end page with the map and the two buttons. */
  function render() {
    if (!book) return;
    const s = storyById(book.id);
    const end = book.page >= s.pages;
    const screen = $('#screen-verhalen');
    screen.dataset.story = s.id;
    screen.classList.toggle('vh-at-end', end);
    $('#vh-title').textContent = title(s);
    $('#vh-sub').textContent = end ? '' : t('verhalen.page', { n: book.page + 1, total: s.pages }); // the end page says "Het einde" itself
    const scene = $('#vh-scene');
    const text = $('#vh-text');
    if (end) {
      const isBook = s.map === 'book'; // a fable of Esopet: the old booklet open at it, and its moral
      markShownBy(scene, () => true); // the end page: no redrawn picture, no mark
      scene.innerHTML = `<div class="vh-frame vh-map${s.map === 'nl' ? ' vh-map-nl' : isBook ? ' vh-map-book' : ''}">${worldSvg(s)}</div>`;
      scene.setAttribute('role', 'img');
      scene.setAttribute('aria-label', isBook ? t('verhalen.bookArt') : s.map === 'nl' ? t('verhalen.mapNl', { place: place(s) }) : t('verhalen.map', { place: place(s) }));
      text.textContent = '';
      const head = document.createElement('strong');
      head.className = 'vh-end-title';
      head.textContent = t('verhalen.end');
      const from = document.createElement('span');
      from.className = 'vh-from';
      from.textContent = t(`verhalen.${s.id}.from`);
      text.append(head);
      if (isBook) {
        const moral = document.createElement('span');
        moral.className = 'vh-moral';
        moral.textContent = t(`verhalen.${s.id}.moral`);
        text.append(moral);
      }
      text.append(from);
    } else {
      const key = `${s.id}.${book.page + 1}`;
      // the picture built ahead (prepareNext) goes in as it is: nothing to parse in the frame the page slides in
      if (ready && ready.key === key) scene.replaceChildren(ready.node);
      else scene.innerHTML = frameHtml(key);
      ready = null;
      // acceptance only: the red mark on a page drawn again behind 'verhalen-kunst' while that flag is 'test' (release.js)
      markShownBy(scene, (on) => !kunstPage(key) || on('verhalen-kunst'));
      // and on one drawn again behind 'verhalen-kunst-2' (which builds on 'verhalen-kunst')
      if (kunst2Page(key)) markShownBy(scene, (on) => (!kunstPage(key) || on('verhalen-kunst')) && on('verhalen-kunst-2'));
      scene.removeAttribute('role');
      scene.removeAttribute('aria-label');
      fillText(text, s.id, book.page + 1);
    }
    $('#vh-end').hidden = !end;
    $('#vh-prev').disabled = book.page <= 0;
    $('#vh-next').disabled = end;
    renderDots(s);
    fitText();
    later(prepareNext);
  }

  // after the frame in hand (the one the page slides in): when the browser is idle, or else two frames on
  const later = (fn) =>
    typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 200 }) : requestAnimationFrame(() => requestAnimationFrame(fn));

  const frameHtml = (key) => `<div class="vh-frame">${sceneSvg(key)}</div>`;

  /** Page `n`'s text in `el`, and under it the mice's song where they sing (stories.js pageLines; Rijstbal). */
  function fillText(el, id, n) {
    const lines = pageLines(id, n, isOn);
    el.textContent = t(lines.text);
    if (!lines.song) return;
    const song = document.createElement('span');
    song.className = 'vh-song';
    const words = document.createElement('span');
    words.className = 'vh-song-words';
    words.textContent = t(lines.song);
    song.insertAdjacentHTML('afterbegin', NOTE);
    song.appendChild(words);
    song.insertAdjacentHTML('beforeend', NOTE);
    el.append(' ', song); // the space: a screen reader reads the sentence and the song apart
  }

  /** The next page's picture, built now (off the page) so the turn only has to put it in. */
  function prepareNext() {
    const s = book && storyById(book.id);
    if (!s || book.page + 1 >= s.pages) return;
    const key = `${s.id}.${book.page + 2}`;
    if (ready && ready.key === key) return; // built already
    const box = document.createElement('div');
    box.innerHTML = frameHtml(key);
    ready = { key, node: box.firstElementChild };
  }

  /**
   * The text box as high as the story's longest page at this width (in rows of lines), so the picture above
   * it stays in one place from page to page: before, it jumped up or down a line whenever a page had a line
   * more or less (measured: 29 px a line on a phone). Measured once per story, language and width, in a
   * hidden copy of the text box; on a phone on its side (text beside the picture) the CSS ignores it.
   */
  function fitText() {
    const s = book && storyById(book.id);
    const text = $('#vh-text');
    if (!s || !text.isConnected) return;
    const width = Math.round(text.parentElement.getBoundingClientRect().width);
    const song = SONGS[s.id] && (!SONGS[s.id].flag || isOn(SONGS[s.id].flag) === true);
    // the font size is in the key too: it follows the screen's height, the large-screen tier and the web font
    const key = `${s.id}|${document.documentElement.lang}|${width}|${getComputedStyle(text).fontSize}|${song ? 1 : 0}`;
    if (key === fitKey || !width) return;
    fitKey = key;
    const probe = text.cloneNode(false);
    probe.removeAttribute('id');
    probe.removeAttribute('aria-live');
    probe.setAttribute('aria-hidden', 'true');
    probe.classList.add('vh-probe');
    text.parentElement.appendChild(probe);
    let tallest = 0;
    for (let n = 1; n <= s.pages; n++) {
      fillText(probe, s.id, n);
      tallest = Math.max(tallest, probe.getBoundingClientRect().height);
    }
    probe.remove();
    $('#screen-verhalen').style.setProperty('--vh-text-h', `${Math.ceil(tallest)}px`);
  }

  function renderDots(s) {
    const dots = $('#vh-dots');
    const total = s.pages + 1;
    if (dots.childElementCount !== total) {
      dots.textContent = '';
      for (let k = 0; k < total; k++) {
        const i = document.createElement('i');
        if (k === s.pages) i.className = 'vh-dot-end';
        dots.appendChild(i);
      }
    }
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === book.page));
    dots.setAttribute('aria-label', book.page >= s.pages ? t('verhalen.end') : t('verhalen.page', { n: book.page + 1, total: s.pages }));
  }

  /** The page turn in hand, done at once (a new turn, a drag, leaving the book): its page lands. */
  function finishTurn() {
    if (!turning) return;
    const job = turning;
    turning = null;
    if (job.swap) job.swap();
    for (const a of job.anims) a.cancel();
    $('#vh-page').style.transform = '';
  }

  /**
   * Turn the page by `dir` (+1 forward, -1 back). `from`: how far (px) a finger already dragged the
   * page, so the slide goes on from there. Never past the first page or the end page.
   */
  function go(dir, { from = 0 } = {}) {
    if (!book) return false;
    finishTurn();
    const s = storyById(book.id);
    const to = turn(book.page, dir, s.pages);
    const page = $('#vh-page');
    if (to === book.page) {
      settle(page, from);
      return false;
    }
    const job = { anims: [], swap: null };
    job.swap = () => {
      job.swap = null;
      const had = document.activeElement;
      book.page = to;
      render();
      // the focus was on an arrow that is now off, or on a button of the end page that is gone: give it to what comes next
      if (had && had !== document.body && $('#screen-verhalen').contains(had) && (had.disabled || had.closest('[hidden]'))) {
        const next = to >= s.pages ? '#vh-another' : to === 0 ? '#vh-next' : dir < 0 ? '#vh-prev' : '#vh-next';
        $(next).focus({ preventScroll: true });
      }
    };
    page.style.transform = '';
    if (still() || typeof page.animate !== 'function') {
      job.swap();
      return true;
    }
    const w = page.getBoundingClientRect().width || 300;
    const out = page.animate(
      [
        { transform: `translateX(${from}px)`, opacity: 1 },
        { transform: `translateX(${-dir * w * 0.35}px)`, opacity: 0 },
      ],
      { duration: TURN_MS * 0.45, easing: 'ease-in', fill: 'forwards' },
    );
    job.anims = [out];
    turning = job;
    out.finished.then(
      () => {
        if (turning !== job) return;
        job.swap();
        out.cancel();
        const inn = page.animate(
          [
            { transform: `translateX(${dir * w * 0.35}px)`, opacity: 0 },
            { transform: 'translateX(0)', opacity: 1 },
          ],
          { duration: TURN_MS * 0.55, easing: 'ease-out' },
        );
        job.anims = [inn];
        inn.finished.then(
          () => {
            if (turning === job) turning = null;
          },
          () => {},
        );
      },
      () => {},
    );
    return true;
  }

  /** A drag that was not a turn: the page slides back to its place. */
  function settle(page, from) {
    if (!from || still() || typeof page.animate !== 'function') {
      page.style.transform = '';
      return;
    }
    page.style.transform = '';
    const back = page.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(0)' }], { duration: 160, easing: 'ease-out' });
    const job = { anims: [back], swap: null };
    turning = job;
    back.finished.then(
      () => {
        if (turning === job) turning = null;
      },
      () => {},
    );
  }

  $('#vh-prev').addEventListener('click', () => {
    tap();
    go(-1);
  });
  $('#vh-next').addEventListener('click', () => {
    tap();
    go(1);
  });
  $('#vh-another').addEventListener('click', () => {
    tap();
    const next = book && nextStory(book.id, shelf().stories); // the next story of this book, after its last the first
    if (!next) return leave();
    if (locked(next)) {
      // the end of the free part: the offer over the story list (never over the book)
      leave(book.id);
      offer();
      return;
    }
    openStory(next);
  });
  $('#vh-done').addEventListener('click', () => {
    tap();
    leave(book?.id);
  });

  // ---------- the swipe ----------

  // One finger (or the mouse) across the page: the page follows it sideways, and when it went far
  // enough the page turns (stories.js swipeDir). The page has touch-action: none (nothing in it scrolls),
  // so the browser starts no scroll or fling that would swallow the next tap on an arrow.
  // The finger is caught on the stage around the page, which never moves: a second quick swipe while the page
  // slides out (a third of its width away from under the finger) used to land beside the page and was lost
  // (measured 11 Dec 2026: two quick swipes turned one page).
  const pageEl = $('#vh-page');
  const stageEl = $('#vh-stage');
  let drag = null; // { id, x0, y0, dx, dy, on, shift (px the page is moved now) }
  // and a touch that starts on the stage (not on a button) is ours from the start: the browser makes no
  // gesture of it, whose end would swallow the next tap on an arrow as a "stop the fling" tap
  stageEl.addEventListener(
    'touchstart',
    (e) => {
      if (!e.target.closest('button')) e.preventDefault();
    },
    { passive: false },
  );
  stageEl.addEventListener('pointerdown', (e) => {
    // a drag whose finger or mouse let go somewhere else (outside the page, before it was a swipe) never ended
    // here: it no longer holds the page, or every swipe after it was ignored (a stuck book)
    if (drag && e.isPrimary !== false) {
      drag = null;
      pageEl.style.transform = '';
    }
    if (!book || drag || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('button')) return; // one finger turns the page
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, on: false, shift: 0 };
  });
  stageEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x0;
    drag.dy = e.clientY - drag.y0;
    if (!drag.on && Math.abs(drag.dx) > 10 && Math.abs(drag.dx) > Math.abs(drag.dy)) {
      drag.on = true;
      finishTurn();
      try {
        stageEl.setPointerCapture(e.pointerId);
      } catch {
        /* a pointer already gone */
      }
    }
    if (drag.on && !still()) {
      const s = storyById(book.id);
      const edge = (drag.dx > 0 && book.page === 0) || (drag.dx < 0 && book.page >= s.pages);
      drag.shift = Math.round(drag.dx * (edge ? 0.2 : 0.6)); // a page with nothing beyond it hardly moves
      pageEl.style.transform = `translateX(${drag.shift}px)`;
    }
  });
  const endDrag = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    const moved = pageEl.style.transform ? d.shift : 0;
    const dir = cancelled || !d.on ? 0 : swipeDir(d.dx, d.dy, pageEl.getBoundingClientRect().width);
    if (dir) {
      tap();
      go(dir, { from: moved });
    } else settle(pageEl, moved);
  };
  stageEl.addEventListener('pointerup', (e) => endDrag(e, false));
  stageEl.addEventListener('pointercancel', (e) => endDrag(e, true));
  // let go outside the stage before the drag was a swipe (no capture yet): it ends there too, as nothing
  document.addEventListener('pointerup', (e) => drag && e.pointerId === drag.id && endDrag(e, !drag.on));
  document.addEventListener('pointercancel', (e) => endDrag(e, true));

  // the arrow keys turn the page too (a keyboard, a remote, a classroom display with a keyboard)
  document.addEventListener('keydown', (e) => {
    if (!book || !onScreen('verhalen') || !$('#overlay').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  return {
    async init() {
      return true;
    },
    /** From the home screen: the story list of the book tapped (`id` of SHELVES); the first book shown otherwise. */
    open(id) {
      if (shelves().some((sh) => sh.id === id)) bookId = id;
      else if (!bookId) bookId = shelves()[0].id;
      shell.show('verhalen-menu');
    },
    leave: () => leave(book?.id),
    testHook() {
      return {
        state: () => book && { id: book.id, page: book.page, pages: storyById(book.id).pages, end: book.page >= storyById(book.id).pages, turning: !!turning },
        open: (id) => openStory(id),
        go: (dir) => go(dir),
        stories: () => shown().map(storyById).map((s) => ({ id: s.id, pages: s.pages, locked: locked(s.id) })),
        book: () => shelf().id, // the book whose story list shows (the one tapped on the home screen)
        ready: () => ready && ready.key, // the next page's picture built ahead (prepareNext)
      };
    },
  };
}
