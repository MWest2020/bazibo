// Gevoelens (Feelings): Blokje, Bol and Punt, Disco's three friends, show a feeling. For 3-5 a tiny
// picture story and three faces (with the flag gevoelens-ok four: oké too): which one fits? For 6-7 the word for a face and what helps when you
// feel like that. For 8-10 two feelings at once and the feelings thermometer (rules.js).
//
// Calm and never wrong: a face that does not fit only asks to look again (greyed, nothing counted);
// after two tries the face most children pick glows. Oké is always good (Mark, 9 Dec 2026: "het is een
// safe-space voor die kleine"): picked in any story it ends the question with a warm line, no hint. With
// gevoelens-meer a face that fits the story for some children too (rules.js `also`, Mark's mail of 10
// Dec 2026) is accepted the same way: "Ja, dat kan ook!" and the friend shows that face. Every finished
// round gets its three stars. The
// child sets the pace: the next story comes with Verder, never by a clock. No voice; the shell's
// sounds only.
//
// Privacy (the proposal Mark said yes to, 7 Dec 2026): nothing about how the child feels, or which
// face or helper the child picked, is ever stored or sent. The answers live in `game` (memory) only
// and are gone when the round ends. Saved (games.gevoelens): stars per round and the how-to cards
// seen. Nothing else (tests/gevoelens.test.js reads this file to check it).
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, LEVELS, HELPER_PIC, STEP_PIC, starsFor, fixedRound, startQuestion, choose, expected, isPositive, alsoFits, OK } from './rules.js';
import { friendSvg, headSvg, picSvg, meterSvg, tierArt, howSvg, partySvg, smileySvg } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { isOn, markShownBy } from '../../js/release.js';
import { menuLine, levelCell, optionCard } from '../../js/menu.js';
import { tagAges, levelShown } from '../../js/ages.js';
import { createExtras } from './extras.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';

export function createGevoelens(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { tier, roundId, qs, i, st (startQuestion), said: [key, vars] | null, done } — memory only
  let game = null;
  const extras = createExtras(shell);

  shell.unlock.onChange(() => {
    if (onScreen('gevoelens-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'gevoelens-menu') renderMenu();
  });
  shell.onLangChange(() => {
    if (onScreen('gevoelens-menu')) renderMenu();
    if (game) render();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#gevoelens-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'gevoelens-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('gevoelens.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('gevoelens');
        if (game.st.done) nextQuestion();
        else {
          render();
          $('#gv-opts .gv-opt:not(:disabled)')?.focus();
        }
      });
      box.appendChild(cont);
    }
    // the two free corners: how do you feel today (never kept) and drawing a feeling
    const corners = document.createElement('div');
    corners.className = 'gv-corners';
    const today = optionCard({ art: headSvg('bol', 'blij'), title: t('gevoelens.todayCard'), sub: t('gevoelens.todayCardSub'), cls: 'wide lead gv-today-card' });
    today.id = 'gevoelens-today';
    today.addEventListener('click', () => (tap(), extras.openToday()));
    const draw = optionCard({ art: smileySvg(), title: t('gevoelens.drawCard'), sub: t('gevoelens.drawCardSub'), cls: 'wide gv-draw-card' });
    draw.id = 'gevoelens-draw';
    draw.addEventListener('click', () => (tap(), extras.openDraw()));
    corners.append(today, draw);
    box.appendChild(corners);
    const got = stars();
    let nextMarked = false;
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('gevoelens.tierLine', { age: TIERS[tier].age, what: t(`gevoelens.tier.${tier}`) })));
      const art = document.createElement('div');
      art.className = 'gv-tier-art';
      art.innerHTML = tierArt(tier);
      const grid = document.createElement('div');
      tagAges(TIERS[tier].age, line, art, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = tier;
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const k = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !k && !nextMarked && levelShown(TIERS[tier].age);
        if (next) nextMarked = true;
        const b = levelCell({ num: r, stars: k, locked: isLocked, next });
        b.dataset.round = id;
        const age = TIERS[tier].age;
        b.setAttribute('aria-label', isLocked ? t('gevoelens.roundLocked', { n: r, age }) : k ? t('gevoelens.roundStars', { n: r, age }) : t('gevoelens.roundOpen', { n: r, age }));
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

  $('#gevoelens-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('gevoelens.lockedLead'));
  }

  // ---------- rounds ----------

  function startRound(id) {
    const [tier, r] = String(id).split('-');
    if (!TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(tier)) return offer();
    game = { tier, roundId: id, qs: fixedRound(id, isOn('gevoelens-ok'), isOn('gevoelens-meer')), i: 0, st: startQuestion(), said: null, done: false };
    shell.show('gevoelens');
    render();
    if (!seenHow()[tier]) {
      shell.showOverlay({
        art: howSvg(),
        title: t('gevoelens.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`gevoelens.how.${tier}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [tier]: true });
              shell.hideOverlay();
              $('#gv-opts .gv-opt:not(:disabled)')?.focus();
            },
          ],
        ],
      });
    } else $('#gv-opts .gv-opt:not(:disabled)')?.focus();
  }

  function leave() {
    shell.hideOverlay();
    shell.show('gevoelens-menu');
  }
  $('#gevoelens-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const q = () => game.qs[game.i];
  const name = (id) => t(`gevoelens.friend.${id}`);
  const word = (f) => t(`gevoelens.feeling.${f}`);
  const level = (k) => t(`gevoelens.level.${LEVELS[k]}`);

  /** The line under the HUD for the question in hand (before anything is picked). */
  function lead() {
    const qq = q();
    if (qq.kind === 'face') return t('gevoelens.lead.face', { name: name(qq.friend) });
    if (qq.kind === 'word') return t('gevoelens.lead.word', { name: name(qq.friend) });
    if (qq.kind === 'help') return t('gevoelens.lead.help', { name: name(qq.friend), feeling: word(qq.feeling) });
    if (qq.kind === 'mixed') return t('gevoelens.lead.mixed', { name: name(qq.friend) });
    return t(`gevoelens.meterLead.${qq.feeling}`);
  }

  function render() {
    if (!game) return;
    const qq = q();
    const st = game.st;
    const screen = $('#screen-gevoelens');
    screen.dataset.tier = game.tier;
    screen.dataset.kind = qq.kind;
    $('#gv-sub').textContent = t('gevoelens.age', { age: TIERS[game.tier].age });
    $('#gv-title').textContent = t('gevoelens.title', { n: game.roundId.split('-')[1] });
    $('#gv-status').textContent = game.said ? t(game.said[0], said(game.said[1])) : lead();
    $('#gv-status').classList.toggle('said', !!game.said);
    renderDots();
    renderScene();
    renderOpts();
    const nx = $('#gv-next');
    nx.hidden = !st.done;
    nx.textContent = t('gevoelens.nextStory');
  }

  /** The values of a said line, translated now (so a language switch says it again in the new language). */
  function said(vars = {}) {
    const out = {};
    for (const [k, v] of Object.entries(vars)) {
      if (k === 'friend') out.name = name(v);
      else if (k === 'feeling' || k === 'a' || k === 'b') out[k] = word(v);
      else if (k === 'why' || k === 'cue' || k === 'helps') out[k] = t(v);
      else if (k === 'level') out.level = level(v);
      else if (k === 'step') out.step = t(`gevoelens.m.${v}`);
      else out[k] = v;
    }
    return out;
  }

  function renderDots() {
    let s = '';
    for (let k = 0; k < ROUND_LEN; k++) s += `<i class="${k < game.i || (k === game.i && game.st.done) ? 'on' : ''}${k === game.i ? ' now' : ''}"></i>`;
    $('#gv-dots').innerHTML = s;
    $('#gv-dots').setAttribute('aria-label', t('gevoelens.progress', { n: Math.min(game.i + 1, ROUND_LEN), total: ROUND_LEN }));
  }

  function renderScene() {
    const qq = q();
    const st = game.st;
    const friend = $('#gv-friend');
    const pic = $('#gv-pic');
    const meter = $('#gv-meter');
    const story = $('#gv-story');
    let friendHtml = '';
    // the friend shows the face that was picked (oké, always good, shows oké: no hint of another feeling)
    if (qq.kind === 'face') friendHtml = st.done ? friendSvg(qq.friend, st.picked[0] || qq.right) : '';
    else if (qq.kind === 'word') friendHtml = friendSvg(qq.friend, qq.right);
    else if (qq.kind === 'help') friendHtml = friendSvg(qq.friend, st.done ? 'rustig' : qq.feeling);
    else if (qq.kind === 'mixed') friendHtml = st.picked.length ? st.picked.map((f) => headSvg(qq.friend, f)).join('') : '';
    else if (qq.kind === 'meter') friendHtml = friendSvg(qq.friend, qq.feeling);
    const key = `${game.roundId}:${game.i}:${qq.friend}:${qq.right || qq.feeling || ''}:${st.picked.join()}:${st.done}`;
    if (friend.dataset.key !== key) {
      friend.innerHTML = friendHtml;
      friend.dataset.key = key;
    }
    friend.hidden = !friendHtml;
    // the word question asks about the face itself: a screen reader hears what it shows, not its name
    if (qq.kind === 'word') {
      friend.removeAttribute('aria-hidden');
      friend.setAttribute('role', 'img');
      friend.setAttribute('aria-label', t('gevoelens.lookAria', { name: name(qq.friend), look: t(`gevoelens.look.${qq.right}`) }));
    } else {
      friend.setAttribute('aria-hidden', 'true');
      friend.removeAttribute('role');
      friend.removeAttribute('aria-label');
    }
    friend.classList.toggle('pair', qq.kind === 'mixed');
    const p = qq.pic && qq.kind !== 'word' ? qq.pic : null;
    pic.innerHTML = p ? picSvg(p) : '';
    // acceptance only: the red mark on the butterfly on Blokje's hand while 'verhalen-kunst-2' is 'test' (release.js)
    markShownBy(pic, (on) => p !== 'vlinder' || on('verhalen-kunst-2'));
    pic.hidden = !p;
    if (qq.kind === 'meter') {
      meter.innerHTML = meterSvg(st.picked.length);
      meter.setAttribute('aria-label', st.picked.length ? t('gevoelens.meterAria', { level: level(st.picked.length - 1) }) : t('gevoelens.meterEmpty'));
    } else meter.textContent = '';
    meter.hidden = qq.kind !== 'meter';
    const text = qq.kind === 'face' || qq.kind === 'help' ? t(`gevoelens.story.${qq.story}`) : qq.kind === 'mixed' ? t(`gevoelens.mixed.${qq.story}`) : '';
    story.textContent = text;
    story.hidden = !text;
  }

  function renderOpts() {
    const qq = q();
    const st = game.st;
    const box = $('#gv-opts');
    box.textContent = '';
    box.dataset.kind = qq.kind;
    box.dataset.count = String(qq.options.length);
    box.setAttribute('aria-label', t(qq.kind === 'word' ? 'gevoelens.optsWord' : qq.kind === 'help' ? 'gevoelens.optsHelp' : qq.kind === 'meter' ? 'gevoelens.optsMeter' : 'gevoelens.opts'));
    const glow = st.help ? expected(qq, st) : [];
    for (const opt of qq.options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-opt';
      b.dataset.opt = opt;
      const picked = st.picked.includes(opt);
      const tried = st.tried.includes(opt);
      if (qq.kind === 'face' || qq.kind === 'mixed') {
        b.classList.add('gv-face');
        b.innerHTML = `${headSvg(qq.friend, opt)}<span class="gv-word">${word(opt)}</span>`;
      } else if (qq.kind === 'word') {
        b.classList.add('gv-wordbtn');
        b.textContent = word(opt);
      } else if (qq.kind === 'help') {
        b.classList.add('gv-helper');
        b.innerHTML = `${picSvg(HELPER_PIC[opt], 'gv-opt-pic')}<span class="gv-word">${t(`gevoelens.helper.${opt}`)}</span>`;
      } else {
        b.classList.add('gv-step');
        const at = st.picked.indexOf(opt);
        b.innerHTML = `${picSvg(STEP_PIC[opt], 'gv-opt-pic')}<span class="gv-word">${t(`gevoelens.m.${opt}`)}</span>${at >= 0 ? `<span class="gv-level l${at}">${level(at)}</span>` : ''}`;
        if (at >= 0) {
          b.dataset.level = String(at);
          b.setAttribute('aria-label', t('gevoelens.stepPlaced', { step: t(`gevoelens.m.${opt}`), level: level(at) }));
        }
      }
      if (qq.kind === 'mixed') b.setAttribute('aria-pressed', String(picked));
      b.classList.toggle('on', picked);
      b.classList.toggle('tried', tried);
      b.classList.toggle('glow', glow.includes(opt) && !st.done);
      // a face that fits stays lit; the rest stays readable but rests once the question is done (every
      // helper helps, so the helpers not picked never rest: they were good too)
      b.disabled = tried || picked || st.done;
      b.classList.toggle('rest', st.done && !picked && qq.kind !== 'help');
      box.appendChild(b);
    }
  }

  // ---------- answering ----------

  const playing = () => game && !game.done && !game.st.done && onScreen('gevoelens') && !overlayUp();

  function answer(opt) {
    if (!playing()) return;
    const qq = q();
    const res = choose(qq, game.st, opt);
    if (res.st === game.st) return;
    game.st = res.st;
    if (res.fits) {
      sfx.chime();
      if (qq.kind === 'face' && qq.right === OK) game.said = ['gevoelens.yesOk', { friend: qq.friend, feeling: qq.right, why: 'gevoelens.why.oke' }];
      else if (qq.kind === 'face' && opt === OK) game.said = ['gevoelens.okAlways', {}]; // oké is always good, a warm line
      else if (alsoFits(qq, opt)) game.said = ['gevoelens.yesAlso', { friend: qq.friend, feeling: opt }]; // gevoelens-meer: another face that fits, as warm
      else if (qq.kind === 'face') game.said = ['gevoelens.yes', { friend: qq.friend, feeling: qq.right, why: `gevoelens.why.${qq.story}` }];
      else if (qq.kind === 'word') game.said = ['gevoelens.yesWord', { friend: qq.friend, feeling: qq.right, cue: `gevoelens.cue.${qq.right}` }];
      else if (qq.kind === 'help') game.said = ['gevoelens.calmer', { friend: qq.friend, helps: `gevoelens.helps.${opt}` }];
      else if (qq.kind === 'mixed') {
        const [a, b] = game.st.picked;
        game.said = res.done ? ['gevoelens.mixedDone', { friend: qq.friend, a, b, why: `gevoelens.mixedWhy.${qq.story}` }] : ['gevoelens.mixedOne', { feeling: a }];
      } else if (qq.kind === 'meter') {
        const k = game.st.picked.length - 1;
        game.said = res.done ? [isPositive(qq.feeling) ? 'gevoelens.meterDone' : 'gevoelens.meterCalm', {}] : ['gevoelens.meterNext', { level: k, step: opt }];
      }
    } else {
      sfx.plink(0.5);
      const g = game.st.help;
      if (qq.kind === 'face') game.said = g ? ['gevoelens.glow', {}] : ['gevoelens.try', { friend: qq.friend }];
      else if (qq.kind === 'word') game.said = g ? ['gevoelens.glowWord', {}] : ['gevoelens.tryWord', { friend: qq.friend }];
      else if (qq.kind === 'mixed') game.said = g ? [expected(qq, game.st).length === 1 ? 'gevoelens.mixedGlowOne' : 'gevoelens.mixedGlow', {}] : [`gevoelens.mixedHint.${qq.story}`, {}];
      else if (qq.kind === 'meter') game.said = g ? ['gevoelens.meterGlow', {}] : ['gevoelens.meterTry', {}];
    }
    render();
    // the buttons are drawn again: keep the focus in the game (Verder once done, else an open option)
    if (game.st.done) $('#gv-next').focus();
    else $('#gv-opts .gv-opt:not(:disabled)')?.focus();
  }

  $('#gv-opts').addEventListener('click', (e) => {
    const b = e.target.closest('.gv-opt');
    if (!b || b.disabled) return;
    tap();
    answer(b.dataset.opt);
  });

  function nextQuestion() {
    if (!game || game.done) return;
    if (game.i + 1 >= ROUND_LEN) {
      finish();
      return;
    }
    game.i += 1;
    game.st = startQuestion();
    game.said = null;
    render();
    $('#gv-opts .gv-opt')?.focus();
  }
  $('#gv-next').addEventListener('click', () => {
    tap();
    if (game?.st.done) nextQuestion();
  });

  // ---------- the end of a round ----------

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  function finish() {
    game.done = true;
    const n = starsFor();
    store.recordStars(meta.id, game.roundId, n);
    const g = game;
    const buttons = [];
    let text = t('gevoelens.winText', { total: ROUND_LEN });
    const next = nextRoundId(g.roundId);
    if (next && !locked(next.split('-')[0])) buttons.push([t('gevoelens.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
    else if (next) {
      text = `${text} ${t('gevoelens.lastFree')}`;
      buttons.push([t('gevoelens.more'), 'big primary', () => (shell.show('gevoelens-menu'), offer())]);
    }
    buttons.push([t('gevoelens.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('gevoelens.rounds'), 'big secondary', () => shell.show('gevoelens-menu')]);
    sfx.win();
    shell.showOverlay({
      art: `<div class="gv-ov-end"><div class="gv-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><div class="gv-ov-party">${partySvg()}</div></div>`,
      title: t('gevoelens.win3'),
      text,
      buttons,
    });
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('gevoelens-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            q: JSON.parse(JSON.stringify(q())),
            st: JSON.parse(JSON.stringify(game.st)),
            expected: expected(q(), game.st),
            done: game.done,
          },
        start: (id) => startRound(id),
        optAt: (opt) => {
          const r = $(`#gv-opts .gv-opt[data-opt="${opt}"]`).getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        saved: () => ({ stars: stars(), howSeen: seenHow() }),
        ...extras.testHook(),
      };
    },
  };
}
