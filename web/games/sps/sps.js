// Steen, papier, schaar (Rock, Paper, Scissors) against a friendly animal: the otter, the owl or the
// frog. The child taps one of three big hands; with the count on, both hands shake three times while
// "Steen... papier... schaar!" is written big, then both show. A picture explains who won and why (the
// stone blunts the scissors, the paper wraps the stone, the scissors cut the paper), so it works for
// children who cannot read. First to 2 wins (3 games) or first to 3 (5 games); a tie is played again.
// Losing a round or a match is never harsh: the friend smiles, the child plays again. No timers on the
// child (the count only runs after the child has chosen), no voice; the sounds are the shell's.
//
// Saved (games.sps): matches won per friend (`stars`, `wins-<friend>`, only ever going up), the last
// friend (`lastFriend`), the length (`best`, 3 or 5) and the count (`count`, true or false). The match
// in hand is kept while the app stays open ("keep playing").
import { meta } from './meta.js';
import { HANDS, FRIENDS, BEST, winsNeeded, newMatch, play, pick, why, rng } from './rules.js';
import { handSvg, friendSvg, whySvg, rulesSvg } from './art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const STEP_MS = 430; // one word of the count
const END_MS = 1500; // the last round in sight before the end card
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createSps(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const wins = (f) => stars()[`wins-${f}`] || 0;
  const lastFriend = () => {
    const v = store.loadGameOption(meta.id, 'lastFriend', 'otter');
    return FRIENDS.includes(v) && !meta.isLocked({ friend: v }, owned()) ? v : 'otter';
  };
  const best = () => {
    const v = store.loadGameOption(meta.id, 'best', 3);
    return BEST.includes(v) && !meta.isLocked({ best: v }, owned()) ? v : 3;
  };
  const counting = () => store.loadGameOption(meta.id, 'count', true) !== false;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { m (rules.newMatch + play), r (the friend's rng), busy, last ({ kid, them, o }) }
  let game = null;
  let plays = 0;
  let timers = [];
  let forced = null; // test hook only: the friend's next hand

  const after = (ms, fn) => {
    const token = plays;
    timers.push(
      setTimeout(() => {
        if (token === plays) fn();
      }, ms),
    );
  };
  const clearTimers = () => {
    for (const x of timers) clearTimeout(x);
    timers = [];
  };

  shell.unlock.onChange(() => {
    if (onScreen('sps-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name !== 'sps' && game?.busy) {
      // leaving during the count: the round is decided at once (before the menu asks whether there
      // is a match to go on with), and shown when the child comes back
      clearTimers();
      reveal(true);
    }
    if (name === 'sps-menu') renderMenu();
  });
  shell.onLangChange(() => {
    if (onScreen('sps-menu')) renderMenu();
    if (game) render();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#sps-menu');
    box.textContent = '';
    if (game && !game.m.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'sps-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('sps.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('sps');
        render();
      });
      box.appendChild(cont);
    }
    box.appendChild(menuHead(t('sps.rulesHead')));
    const rules = document.createElement('div');
    rules.className = 'sps-rules';
    rules.setAttribute('role', 'img');
    rules.setAttribute('aria-label', t('sps.rulesAria'));
    rules.innerHTML = rulesSvg();
    box.appendChild(rules);

    // how long: 3 games (free) or 5
    box.appendChild(menuHead(t('sps.bestHead')));
    const row = document.createElement('div');
    row.className = 'option-row sps-best';
    const b = best();
    for (const n of BEST) {
      const isLocked = meta.isLocked({ best: n }, owned());
      const card = optionCard({ art: pipsArt(winsNeeded(n)), title: t(`sps.best.${n}`), sub: t(`sps.bestSub.${n}`), pressed: isLocked ? undefined : b === n, locked: isLocked, cls: 'sps-best-card', label: isLocked ? t('sps.lockedAria', { name: t(`sps.best.${n}`) }) : '' });
      card.dataset.best = String(n);
      card.addEventListener('click', () => {
        tap();
        if (meta.isLocked({ best: n }, owned())) return offer();
        store.saveGameOption(meta.id, 'best', n);
        renderMenu();
      });
      row.appendChild(card);
    }
    box.appendChild(row);

    // the count
    box.appendChild(menuHead(t('sps.countHead')));
    const crow = document.createElement('div');
    crow.className = 'option-row sps-count';
    for (const on of [true, false]) {
      const k = on ? 'on' : 'off';
      const card = optionCard({ art: on ? handSvg('steen', { badge: false }) : whySvg('papier'), title: t(`sps.count.${k}`), sub: t(`sps.countSub.${k}`), pressed: counting() === on, cls: 'sps-count-card' });
      card.dataset.count = k;
      card.addEventListener('click', () => {
        tap();
        store.saveGameOption(meta.id, 'count', on);
        renderMenu();
      });
      crow.appendChild(card);
    }
    box.appendChild(crow);

    // the friends: a tap starts a match
    box.appendChild(menuHead(t('sps.friendHead')));
    const frow = document.createElement('div');
    frow.className = 'option-row';
    const last = lastFriend();
    for (const f of FRIENDS) {
      const isLocked = meta.isLocked({ friend: f }, owned());
      const n = wins(f);
      const name = t(`sps.friend.${f}`);
      const card = optionCard({
        art: friendSvg(f),
        title: name,
        sub: t(`sps.friendSub.${f}`),
        age: !isLocked && n ? t('sps.wins', { n }) : '',
        locked: isLocked,
        cls: `wide sps-friend${!isLocked && f === last ? ' lead' : ''}`,
        label: isLocked ? t('sps.lockedAria', { name }) : t('sps.friendAria', { friend: name, sub: t(`sps.friendSub.${f}`), n }),
      });
      card.dataset.friend = f;
      card.addEventListener('click', () => {
        tap();
        sfx.unlock();
        if (meta.isLocked({ friend: f }, owned())) offer();
        else begin(f, best());
      });
      frow.appendChild(card);
    }
    box.appendChild(frow);
    foldLocked(box);
  }

  const pipsArt = (n) => `<svg viewBox="0 0 100 100" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<circle cx="${50 + (k - (n - 1) / 2) * 30}" cy="50" r="12" fill="#ffc531" stroke="#c98a00" stroke-width="3"/>`).join('')}</svg>`;

  function offer() {
    shell.offerUnlock(t('sps.lockedLead'));
  }

  $('#sps-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a match ----------

  function begin(friend, n) {
    if (meta.isLocked({ friend, best: n }, owned())) return offer();
    plays++;
    clearTimers();
    if (store.loadGameOption(meta.id, 'lastFriend', null) !== friend) store.saveGameOption(meta.id, 'lastFriend', friend);
    game = { m: newMatch(friend, n), r: rng(newSeed()), busy: false, last: null, shown: null };
    shell.show('sps');
    render();
    if (!store.loadGameOption(meta.id, 'howSeen', {})?.play) {
      shell.showOverlay({
        art: rulesSvg(),
        title: t('sps.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('sps.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { play: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    shell.hideOverlay();
    shell.show('sps-menu');
  }
  $('#sps-back').addEventListener('click', () => {
    tap();
    leave();
  });

  for (const b of document.querySelectorAll('#sps-hands button')) {
    b.querySelector('.sps-hand-art').innerHTML = handSvg(b.dataset.hand);
    b.addEventListener('click', () => choose(b.dataset.hand));
  }

  /** The child picks a hand: the count (if on), then both hands show. */
  function choose(hand) {
    if (!game || game.busy || game.m.done || !onScreen('sps') || overlayUp() || !HANDS.includes(hand)) return;
    sfx.unlock();
    tap();
    const them = forced && HANDS.includes(forced) ? forced : pick(game.m.friend, game.m.history, game.r);
    forced = null;
    game.pending = { kid: hand, them };
    game.busy = true;
    game.shown = null;
    if (!counting()) {
      reveal();
      return;
    }
    const steps = reduced() ? 160 : STEP_MS;
    renderCount(1);
    after(steps, () => renderCount(2));
    after(steps * 2, () => renderCount(3));
    after(steps * 3, () => reveal());
  }

  function reveal(quiet = false) {
    if (!game?.pending) return;
    const { kid, them } = game.pending;
    game.pending = null;
    game.busy = false;
    game.m = play(game.m, kid, them);
    const o = game.m.history[game.m.history.length - 1].o;
    game.shown = { kid, them, o };
    if (!quiet) {
      if (o === 'win') sfx.chime();
      else if (o === 'lose') sfx.boop();
      else sfx.click();
    }
    render();
    if (game.m.done) {
      if (game.m.winner === 'kid') store.recordStars(meta.id, `wins-${game.m.friend}`, wins(game.m.friend) + 1);
      const token = plays;
      after(quiet ? 0 : END_MS, () => token === plays && endCard());
    }
  }

  // ---------- drawing ----------

  function renderCount(k) {
    $('#sps-arena').classList.add('counting');
    $('#sps-arena').classList.remove('won', 'lost', 'tie');
    $('#sps-kid-hand').innerHTML = handSvg('steen', { badge: false });
    $('#sps-friend-hand').innerHTML = handSvg('steen', { friend: game.m.friend, badge: false });
    for (const s of document.querySelectorAll('.sps-slot')) {
      s.classList.remove('shake');
      void s.offsetWidth; // restart the shake
      s.classList.add('shake');
    }
    $('#sps-say').textContent = t(`sps.say${k}`);
    $('#sps-why').innerHTML = '';
    $('#sps-status').textContent = '';
    for (const b of document.querySelectorAll('#sps-hands button')) b.disabled = true;
    sfx.tick();
  }

  function pips(n, need) {
    let s = '';
    for (let k = 0; k < need; k++) s += `<i class="${k < n ? 'on' : ''}"></i>`;
    return s;
  }

  function render() {
    if (!game) return;
    const { m } = game;
    const need = winsNeeded(m.best);
    const fname = t(`sps.friend.${m.friend}`);
    $('#sps-sub').textContent = t(`sps.best.${m.best}`);
    $('#sps-title').textContent = fname;
    $('#screen-sps').dataset.friend = m.friend;
    $('#sps-kid-name').textContent = t('sps.you');
    $('#sps-friend-name').textContent = fname;
    const s = game.shown;
    $('#sps-friend-face').innerHTML = friendSvg(m.friend, s?.o === 'lose' ? 'happy' : s?.o === 'win' ? 'oops' : '');
    $('#sps-kid-pips').innerHTML = pips(m.kid, need);
    $('#sps-friend-pips').innerHTML = pips(m.them, need);
    $('#sps-kid-score').setAttribute('aria-label', t('sps.score', { name: t('sps.you'), n: m.kid, need }));
    $('#sps-friend-score').setAttribute('aria-label', t('sps.score', { name: fname, n: m.them, need }));
    const arena = $('#sps-arena');
    arena.classList.remove('counting', 'won', 'lost', 'tie');
    for (const sl of document.querySelectorAll('.sps-slot')) sl.classList.remove('shake');
    $('#sps-say').textContent = '';
    for (const b of document.querySelectorAll('#sps-hands button')) {
      b.disabled = m.done || game.busy;
      b.setAttribute('aria-label', t(`sps.hand.${b.dataset.hand}`));
      b.querySelector('.sps-hand-name').textContent = t(`sps.hand.${b.dataset.hand}`);
      b.classList.toggle('picked', !!s && s.kid === b.dataset.hand);
    }
    if (!s) {
      $('#sps-kid-hand').innerHTML = '';
      $('#sps-friend-hand').innerHTML = '';
      $('#sps-why').innerHTML = '';
      $('#sps-status').textContent = t('sps.pick');
      arena.setAttribute('aria-label', t('sps.pick'));
      return;
    }
    arena.classList.add(s.o === 'win' ? 'won' : s.o === 'lose' ? 'lost' : 'tie');
    // the winning hand gets a big star, plain to see for a child who cannot read
    const badge = `<span class="sps-won-star" aria-hidden="true"><svg viewBox="0 0 24 24">${STAR}</svg></span>`;
    $('#sps-kid-hand').innerHTML = handSvg(s.kid) + (s.o === 'win' ? badge : '');
    $('#sps-friend-hand').innerHTML = handSvg(s.them, { friend: m.friend }) + (s.o === 'lose' ? badge : '');
    arena.setAttribute('aria-label', t('sps.arenaAria', { kid: t(`sps.hand.${s.kid}`), friend: fname, them: t(`sps.hand.${s.them}`) }));
    const w = why(s.kid, s.them);
    $('#sps-why').innerHTML = w ? whySvg(w.winner) : '';
    const head = s.o === 'win' ? t('sps.win') : s.o === 'lose' ? t('sps.lose', { friend: fname }) : t('sps.tie');
    $('#sps-status').textContent = w ? `${head} ${t(`sps.why.${w.verb}`)}` : head;
  }

  function endCard() {
    if (!game || !onScreen('sps')) return;
    const { m } = game;
    const fname = t(`sps.friend.${m.friend}`);
    const won = m.winner === 'kid';
    const friend = m.friend;
    const n = m.best;
    sfx[won ? 'win' : 'plink']();
    shell.showOverlay({
      art: `<span class="sps-ov">${friendSvg(friend, 'happy')}</span>`,
      title: won ? t('sps.winTitle') : t('sps.loseTitle', { friend: fname }),
      text: won ? t('sps.winText', { kid: m.kid, them: m.them, friend: fname }) : t('sps.loseText', { kid: m.kid, them: m.them }),
      buttons: [
        [t('sps.rematch'), 'big primary', () => (shell.hideOverlay(), begin(friend, n))],
        [t('sps.toMenu'), 'big secondary', () => shell.show('sps-menu')],
      ],
    });
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('sps-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            friend: game.m.friend,
            best: game.m.best,
            kid: game.m.kid,
            them: game.m.them,
            done: game.m.done,
            winner: game.m.winner,
            history: game.m.history.map((h) => ({ ...h })),
            busy: game.busy,
            shown: game.shown && { ...game.shown },
            count: counting(),
          },
        start: (friend, n = 3) => begin(friend, n),
        /** The friend's next hand (the smoke test plays known rounds). */
        force: (hand) => {
          forced = hand;
          return true;
        },
        saved: () => ({ stars: stars(), lastFriend: store.loadGameOption(meta.id, 'lastFriend', null), best: store.loadGameOption(meta.id, 'best', null), count: store.loadGameOption(meta.id, 'count', null) }),
      };
    },
  };
}
