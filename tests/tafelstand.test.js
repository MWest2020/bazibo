// Tafelstand / Table mode (#366, release flag 'tafelstand'): in Paartjes, Vier op een rij, Kamertje verhuren and
// Dammen with two children together, a header button turns the turn panel 180 degrees to face the child whose
// turn it is (the child across the table); the board never turns. js/tafelstand.js, the four games' wiring, the
// CSS and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE, useFlags } from '../web/js/release.js';
import { TAFELSTAND, TAFEL_KEY, TAFEL_GAMES, facesAcross, tafelstand } from '../web/js/tafelstand.js';
import { allStrings, LANGS } from '../web/js/i18n.js';
import * as store from '../web/js/storage.js';

const WEB = new URL('../web/', import.meta.url);
const read = (path) => readFileSync(new URL(path, WEB), 'utf8');

test("the flag: 'test' (on the acceptance site), true or false after Mark's word", () => {
  assert.equal(TAFELSTAND, 'tafelstand');
  assert.ok([true, false, 'test'].includes(RELEASE.tafelstand));
});

test('facesAcross: only with table mode on, two children together, the other child at the turn, not over', () => {
  assert.equal(facesAcross({ on: true, duo: true, across: true, over: false }), true);
  for (const k of ['on', 'duo', 'across']) assert.equal(facesAcross({ on: true, duo: true, across: true, over: false, [k]: false }), false, k);
  assert.equal(facesAcross({ on: true, duo: true, across: true, over: true }), false, 'at the end it faces player 1 again');
});

// a tiny DOM: what tafelstand() touches
function fakeEl(tag = 'div') {
  const classes = new Set();
  const el = {
    tag, hidden: false, dataset: {}, attrs: {}, children: [], handlers: {}, innerHTML: '', type: '',
    classList: {
      add: (c) => classes.add(c),
      contains: (c) => classes.has(c),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c), !!on),
    },
    set className(v) { classes.clear(); for (const c of v.split(/\s+/).filter(Boolean)) classes.add(c); },
    get className() { return [...classes].join(' '); },
    setAttribute: (k, v) => { el.attrs[k] = String(v); },
    addEventListener: (type, fn) => { el.handlers[type] = fn; },
    insertBefore: (node, ref) => { const i = el.children.indexOf(ref); el.children.splice(i < 0 ? el.children.length : i, 0, node); node.parent = el; },
    get lastElementChild() { return el.children[el.children.length - 1] || null; },
    get nextElementSibling() { const sib = el.parent?.children || []; return sib[sib.indexOf(el) + 1] || null; },
  };
  return el;
}

function setup(lastCls) {
  globalThis.document = { createElement: (tag) => fakeEl(tag) };
  const header = fakeEl('header');
  const last = fakeEl('button');
  last.className = lastCls;
  header.children.push(fakeEl('button'), fakeEl('div'), last);
  for (const c of header.children) c.parent = header;
  const side = fakeEl('div');
  return { header, last, side };
}

test('tafelstand(): no button with the flag off or against the computer; with it on a pressed button turns the panel on the other turn', () => {
  try {
    for (const id of TAFEL_GAMES) store.saveGameOption(id, TAFEL_KEY, false);
    const { header, side } = setup('btn icon');
    useFlags({ ...RELEASE, tafelstand: false });
    const update = tafelstand({ gameId: 'vier', header, side });
    const btn = header.children[2];
    assert.ok(btn.classList.contains('tafel-btn'), 'the button sits before the last button (undo)');
    update({ duo: true, across: true, over: false });
    assert.equal(btn.hidden, true, 'flag off: no button');
    assert.equal(side.classList.contains('tafel-om'), false);

    useFlags({ ...RELEASE, tafelstand: true });
    update({ duo: false, across: true, over: false });
    assert.equal(btn.hidden, true, 'against the computer: no button');
    update({ duo: true });
    assert.equal(btn.hidden, false);
    assert.equal(btn.attrs['aria-pressed'], 'false');
    assert.ok(btn.attrs['aria-label']);
    assert.equal(side.classList.contains('tafel-om'), false, 'off until pressed');
    btn.handlers.click();
    assert.equal(btn.attrs['aria-pressed'], 'true');
    assert.equal(store.loadGameOption('vier', TAFEL_KEY), true, 'remembered per game');
    assert.equal(side.classList.contains('tafel-om'), true, 'player 2 at the turn: the panel faces across');
    update({ across: false });
    assert.equal(side.classList.contains('tafel-om'), false, 'player 1 at the turn');
    update({ across: true, over: true });
    assert.equal(side.classList.contains('tafel-om'), false, 'the end faces player 1');
    update({ over: false });
    btn.handlers.click();
    assert.equal(side.classList.contains('tafel-om'), false, 'pressed again: off');
    assert.equal(store.loadGameOption('vier', TAFEL_KEY), false);
    update({ duo: false });
    assert.equal(side.classList.contains('tafel-om'), false);
  } finally {
    useFlags(RELEASE);
    delete globalThis.document;
  }
});

test('tafelstand(): an undo that is off gives up its place; one in use stays and the header is compact; the tap sound', () => {
  try {
    useFlags({ ...RELEASE, tafelstand: true });
    // Vier / Dammen: the undo is off in a game together
    let { header, last, side } = setup('btn icon off');
    let taps = 0;
    let update = tafelstand({ gameId: 'dammen', header, side, tap: () => taps++ });
    update({ duo: true, across: false, over: false });
    assert.equal(last.hidden, true, 'the off undo is hidden');
    assert.ok(header.classList.contains('tafel-hud'));
    assert.equal(header.classList.contains('tafel-hud3'), false, 'two buttons');
    header.children[2].handlers.click();
    assert.equal(taps, 1, 'the tap sound');
    last.classList.toggle('off', false); // against the computer the undo is on again
    update({ duo: false });
    assert.equal(last.hidden, false, 'against the computer the undo is back');
    assert.equal(header.classList.contains('tafel-hud'), false);
    // Kamertje: the undo stays in a game together
    ({ header, last, side } = setup('btn icon'));
    update = tafelstand({ gameId: 'kamertje', header, side });
    update({ duo: true, across: false, over: false });
    assert.equal(last.hidden, false);
    assert.ok(header.classList.contains('tafel-hud3'), 'three buttons: compact');
    store.saveGameOption('dammen', TAFEL_KEY, false);
  } finally {
    useFlags(RELEASE);
    delete globalThis.document;
  }
});

test("tafelstand(): in Paartjes the button takes the header's spacer's place", () => {
  try {
    const { header, last, side } = setup('bar-spacer');
    useFlags({ ...RELEASE, tafelstand: true });
    const update = tafelstand({ gameId: 'memory', header, side });
    update({ duo: true, across: false, over: false });
    assert.equal(last.hidden, true);
    update({ duo: false });
    assert.equal(last.hidden, false);
  } finally {
    useFlags(RELEASE);
    delete globalThis.document;
  }
});

test('the four games: one panel each, two children together only, player 2 (Paartjes: index 1) is across', () => {
  const wiring = {
    memory: ['games/memory/memory.js', "#screen-memory .memory-side", "game.setup.mode === 'duo', across: game.turn === 1"],
    vier: ['games/vier/vier.js', "#screen-vier .vier-side", "game.setup.mode === 'duo', across: game.turn === 2"],
    kamertje: ['games/kamertje/kamertje.js', "#screen-kamertje .vier-side", "game.setup.mode === 'duo', across: game.state.turn === 2"],
    dammen: ['games/dammen/dammen.js', "#screen-dammen .vier-side", "game.setup.mode === 'duo', across: g.turn === 2"],
  };
  assert.deepEqual(Object.keys(wiring).sort(), [...TAFEL_GAMES].sort());
  for (const [id, [file, side, call]] of Object.entries(wiring)) {
    const src = read(file);
    assert.ok(src.includes("import { tafelstand } from '../../js/tafelstand.js';"), id);
    assert.ok(src.includes(`side: $('${side}'), tap })`), `${id}: the turn panel and the tap sound`);
    assert.ok(src.includes(`tafel({ duo: ${call}`), `${id}: updated with the turn`);
  }
  // the panels exist and the board is never inside one
  const html = read('index.html');
  for (const [id, [, side]] of Object.entries(wiring)) {
    const cls = side.split(' ')[1].slice(1);
    const screen = html.slice(html.indexOf(`<section id="screen-${id}"`), html.indexOf('</section>', html.indexOf(`<section id="screen-${id}"`)));
    assert.ok(screen.includes(`class="${cls}`) || screen.includes(` ${cls}"`) || screen.includes(`class="vier-side ${id === 'dammen' ? 'dam' : 'kv'}-side"`), `${id}: ${cls}`);
    const panel = screen.slice(screen.indexOf(cls));
    assert.ok(!panel.includes(`id="${id}-board"`), `${id}: the board is not in the turning panel`);
  }
});

test('the CSS turns the panel 180 degrees, without the animation under reduced motion; the words in every language', () => {
  const css = read('css/style.css');
  assert.match(css, /\.tafel-om \{ transform: rotate\(180deg\); \}/);
  assert.match(css, /\.btn\.icon\.tafel-btn\[aria-pressed="true"\] \{ background: var\(--bz-brand\)/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\n  \.vier-side, \.memory-side \{ transition: transform/);
  const tables = allStrings();
  for (const lang of LANGS) assert.ok(tables[lang]['tafel.button'], `${lang}: tafel.button`);
});
