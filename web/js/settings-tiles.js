// Settings as tiles (release flag 'instellingen-tegels'; Mark's mail of 10 Dec 2026: "ik denk wel dat in
// settings we kunnen gaan werken met tiles o.i.d. nu alles onder elkaar is onoverzichtelijk. Doe een
// voorstel", and his answer to the proposal, issue #326: "Variant A").
//
// Variant A: one screen. Taal and Geluid stay buttons at the top (a child changes them, one tap), and Licht of
// donker under them while its flag 'donker-instelling' is on, and Kerstsfeer in its weeks (flag 'kerst'). Under them
// two groups of tiles in the style of the home screen: the brand's group (Volledige versie, Overzetten,
// Over Bazibo, Vragen en klachten, and the code beside the purchase) and Voor ouders (Onderdelen op het beginscherm,
// Instagram, Privacy, Voorwaarden, Plannen).
//
// A tile does nothing of its own: it presses the button or link that Settings already has (hidden while the
// tiles show), so the parental gate, the offer, the code card and every check stay exactly as they are. A
// tile whose action asks a grown-up first (the gate) carries a small "ouder" label, part of its name for a
// screen reader. A tile shows only while the thing it presses is there (the code only where a code can be
// entered, Instagram only with 'ouders-instagram', Volledige versie not in the partner build, Plannen not
// where `[data-sales]` is hidden).
//
// The drawings: line icons in currentColor, aria-hidden, no ids, url(#), <use>, styles or text.
//
// On the acceptance site a tile takes the red mark of what it presses (release.js copyMark): Voorlezen, Mijn code,
// Apparaten and Plantje of diertje while their flags are 'test'.

import { copyMark } from './release.js';

const icon = (d) => `<svg class="stile-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONS = Object.freeze({
  full: icon('<path d="M24 7l5 10 11 1.6-8 7.8 1.9 11L24 32l-9.9 5.4L16 26.4 8 18.6 19 17z"/>'),
  transfer: icon('<rect x="6" y="9" width="14" height="26" rx="3"/><rect x="28" y="13" width="14" height="26" rx="3"/><path d="M20 20h7l-3-3M28 28h-7l3 3"/>'),
  about: icon('<path d="M24 39s-14-8.5-14-18a8 8 0 0 1 14-5.3A8 8 0 0 1 38 21c0 9.5-14 18-14 18z"/>'),
  help: icon('<path d="M9 11h30v20H22l-8 7v-7H9z"/><path d="M21 17.5a3.5 3.5 0 1 1 4.5 3.4c-1 .3-1.5 1-1.5 2v.6M24 27v.5"/>'),
  code: icon('<circle cx="16" cy="24" r="7"/><path d="M23 24h18M35 24v6M40 24v4"/>'),
  insta: icon('<rect x="8" y="10" width="32" height="28" rx="5"/><circle cx="24" cy="24" r="7"/><path d="M33 15h.5"/>'),
  privacy: icon('<path d="M24 6l14 5v10c0 9-6 16-14 20-8-4-14-11-14-20V11z"/><path d="M18 24l4 4 8-8"/>'),
  terms: icon('<path d="M13 6h16l7 7v29H13z"/><path d="M29 6v7h7M18 21h13M18 27h13M18 33h9"/>'),
  sections: icon('<rect x="7" y="8" width="14" height="14" rx="3"/><rect x="27" y="8" width="14" height="14" rx="3"/><rect x="7" y="28" width="14" height="14" rx="3"/><path d="M28 35h12"/>'),
  speeltijd: icon('<path d="M33 9a15 15 0 1 0 6 24a12 12 0 1 1 -6 -24z"/>'),
  voorlezen: icon('<path d="M7 19h7l10-8v26l-10-8H7z"/><path d="M31 17a10 10 0 0 1 0 14M36 12a17 17 0 0 1 0 24"/>'),
  // a sprout in a pot (Groeiend plantje of diertje)
  groeien: icon('<path d="M14 30h20l-3 12H17z"/><path d="M24 30V18"/><path d="M24 22c-1-6-6-9-12-8c0 6 5 9 12 8z"/><path d="M24 18c1-6 6-9 12-8c0 6-5 9-12 8z"/>'),
  mycode: icon('<rect x="7" y="12" width="34" height="24" rx="4"/><path d="M14 21h8M14 27h20M30 21h4"/>'),
  devices: icon('<rect x="6" y="10" width="20" height="28" rx="3"/><rect x="30" y="16" width="12" height="22" rx="3"/><path d="M14 33h4M34 33h4"/>'),
  codeapps: icon('<rect x="6" y="8" width="15" height="15" rx="3"/><rect x="27" y="8" width="15" height="15" rx="3"/><rect x="6" y="27" width="15" height="15" rx="3"/><circle cx="34.5" cy="34.5" r="5"/><path d="M38 38l4 4"/>'),
  plans: icon('<path d="M8 38V10M8 38h32"/><path d="M14 30l7-8 6 5 10-12"/>'),
});
const PERSON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="currentColor"><circle cx="8" cy="4" r="3"/><path d="M2.5 15c0-3.6 2.4-6 5.5-6s5.5 2.4 5.5 6z"/></svg>';

/**
 * The tiles, in order, per group. `name` and `sub` are string keys; `press` the selector of the element
 * Settings already has (a function of `$` for the code, whose button exists only where a code can be
 * entered); `gate`: its action asks a grown-up first. `sales`: hidden where the shell hides `[data-sales]`.
 */
export const GROUPS = Object.freeze([
  Object.freeze({ id: 'app', tiles: Object.freeze([
    { id: 'full', name: 'settings.full', press: '#btn-full' },
    // beside the purchase, as in Settings before (the iOS app takes a code only next to Apple's purchase, #163)
    { id: 'code', name: 'settings.tile.code', sub: 'settings.tile.codeSub', press: ($) => $('#btn-code') || $('#btn-app-code'), gate: true },
    { id: 'transfer', name: 'settings.transfer', sub: 'settings.tile.transferSub', press: '#btn-transfer', gate: true },
    { id: 'about', name: 'settings.about', sub: 'settings.tile.aboutSub', press: '#btn-about' },
    { id: 'help', name: 'settings.help', sub: 'settings.tile.helpSub', press: '#help-link' },
  ]) }),
  Object.freeze({ id: 'parents', tiles: Object.freeze([
    // Onderdelen op het beginscherm (flag 'ouders-secties'; its button exists only with the flag on, sections-ui.js)
    { id: 'sections', name: 'settings.tile.sections', sub: 'settings.tile.sectionsSub', press: '#btn-sections', gate: true },
    // Rustig stoppen (flag 'ouders-speeltijd'; its button exists only with the flag on, speeltijd-ui.js)
    { id: 'speeltijd', name: 'settings.tile.speeltijd', sub: 'settings.tile.speeltijdSub', press: '#btn-speeltijd', gate: true },
    // Voorlezen (flag 'voorlezen'; its button exists only with the flag on, voorlezen-ui.js)
    { id: 'voorlezen', name: 'settings.tile.voorlezen', sub: 'settings.tile.voorlezenSub', press: '#btn-voorlezen', gate: true },
    // Groeiend plantje of diertje (flag 'ouders-groeien'; its button exists only with the flag on, groeibeloning-ui.js)
    { id: 'groeien', name: 'settings.tile.groeien', sub: 'settings.tile.groeienSub', press: '#btn-groeien', gate: true },
    // One code for all our apps (code-devices-ui.js): the store purchase's code ('app-code-ophalen', the apps) and the
    // devices of a code ('apparaten-vergeten'); their buttons exist only with a flag on
    { id: 'mycode', name: 'myCode.tile', sub: 'myCode.tileSub', press: '#btn-my-code', gate: true },
    { id: 'devices', name: 'devices.tile', sub: 'devices.tileSub', press: '#btn-code-devices', gate: true },
    // which other apps take the code ('code-andere-apps', only while a code is kept here; code-devices-ui.js)
    { id: 'codeapps', name: 'code.otherAppsTile', sub: 'code.otherAppsTileSub', press: '#btn-code-apps', gate: true },
    { id: 'insta', name: 'settings.tile.insta', sub: 'settings.tile.instaSub', press: '#btn-instagram', gate: true },
    { id: 'privacy', name: 'settings.privacy', sub: 'settings.tile.privacySub', press: '#privacy-link' },
    { id: 'terms', name: 'settings.terms', press: '#terms-link' },
    { id: 'plans', name: 'settings.roadmap', sub: 'settings.tile.plansSub', press: '#roadmap-link', sales: true },
  ]) }),
]);

const target = ($, tile) => (typeof tile.press === 'function' ? tile.press($) : $(tile.press));

/** Whether the element a tile presses is there now: in the page, and neither it nor a block around it
 *  hidden (the full version's block in the partner build, Voor ouders without its flag, the code button
 *  once owned, Plannen's `[data-sales]` in an app that sells nothing). */
function available($, tile) {
  const el = target($, tile);
  // the full version's tile stays once owned (its button goes): then it shows the status
  return !!el && !(tile.id === 'full' ? el.closest('.setting') : el).closest('[hidden]');
}

/**
 * Turn Settings into tiles. `scroll`: the screen's `.settings-scroll`. Returns `render()`, to be called
 * whenever Settings is shown or the language or the full version changes.
 */
export function settingsTiles(scroll, { $, t, brandName, owned, showStatus }) {
  scroll.classList.add('tiles-on');
  // Taal and Geluid side by side on a wide screen: their blocks, moved (never copied, so their ids and
  // handlers stay) into one row
  const quick = document.createElement('div');
  quick.className = 'set-quick';
  const lang = $('[data-lang]').closest('.setting');
  const sound = $('[data-sound]').closest('.setting');
  lang.before(quick);
  quick.append(lang, sound);
  // Licht of donker (flag 'donker-instelling'): with Taal and Geluid, a child's one-tap setting, across the row
  const theme = $('#setting-theme');
  if (theme) quick.append(theme);
  // Kerstsfeer (flag 'kerst', in its weeks only; main.js shows it): a parent's switch, across the row as well
  const kerst = $('#setting-kerst');
  if (kerst) quick.append(kerst);

  const sections = GROUPS.map((group) => {
    const section = document.createElement('section');
    section.className = `stile-group stile-${group.id}`;
    const head = document.createElement('h3');
    head.id = `stile-head-${group.id}`;
    section.setAttribute('aria-labelledby', head.id);
    section.append(head);
    if (group.id === 'parents') {
      const hint = document.createElement('p');
      hint.className = 'stile-hint';
      section.append(hint);
    }
    const grid = document.createElement('div');
    grid.className = 'stiles';
    for (const tile of group.tiles) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = tile.gate ? 'stile gated' : 'stile';
      b.dataset.tile = tile.id;
      if (tile.sales) b.dataset.sales = '';
      // the label after the words, so a screen reader starts with the tile's name (it is drawn top right)
      b.innerHTML = `${ICONS[tile.id]}<span class="stile-name"></span><span class="stile-sub"></span>${tile.gate ? `<span class="stile-gate">${PERSON}<span class="stile-gate-text"></span></span>` : ''}`;
      b.addEventListener('click', () => {
        // the full version once owned: nothing to buy, so its status (the button it would press is gone)
        if (tile.id === 'full' && owned()) return showStatus();
        target($, tile)?.click();
      });
      grid.append(b);
    }
    section.append(grid);
    return section;
  });
  quick.after(...sections);

  return function render() {
    sections[0].querySelector('h3').textContent = brandName;
    sections[1].querySelector('h3').textContent = t('settings.parents');
    sections[1].querySelector('.stile-hint').textContent = t('settings.tile.gateHint', { brand: brandName });
    for (const group of GROUPS) {
      for (const tile of group.tiles) {
        const b = scroll.querySelector(`.stile[data-tile="${tile.id}"]`);
        b.hidden = !available($, tile);
        copyMark(target($, tile), b); // acceptance only: the red mark of what it presses (a 'test' flag's block)
        b.querySelector('.stile-name').textContent = t(tile.name, { brand: brandName });
        const sub = tile.id === 'full' ? t(owned() ? 'settings.tile.fullOwned' : 'settings.tile.fullFree') : tile.sub ? t(tile.sub) : '';
        b.querySelector('.stile-sub').textContent = sub;
        b.querySelector('.stile-sub').hidden = !sub;
        const gate = b.querySelector('.stile-gate-text');
        if (gate) gate.textContent = t('settings.tile.gate');
      }
    }
    for (const s of sections) {
      const shown = [...s.querySelectorAll('.stile:not([hidden])')];
      s.hidden = !shown.length;
      s.querySelector('.stiles').dataset.count = String(shown.length); // a wide screen puts 3 or 5 in one row (style.css)
      // two to a row on a phone: a last tile alone takes the whole row (style.css)
      for (const b of shown) b.classList.toggle('wide', b === shown.at(-1) && shown.length % 2 === 1);
    }
  };
}
