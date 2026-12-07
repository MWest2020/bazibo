// Kleurplaten › Van een foto (release flag 'kleuren-foto'; Mark, 4 Dec 2026): a grown-up passes the
// parental gate, the child takes a photo of a cuddly toy, a house, a car or a person, and Bazibo turns
// it into a very simple colouring page with thick lines and big parts. The child colours it on the
// screen, prints it on A4 (also as a puzzle of 6, 12 or 24 pieces to cut out with a grown-up), or
// copies or downloads the drawing.
//
// Privacy (hard rules, README "Foto → kleurplaat", tests/foto.test.js):
// - everything happens on this device; nothing in this folder uses the network, storage.js or any
//   browser storage, and nothing is logged;
// - the camera is a live stream (getUserMedia), never a file: no file on disk, no gallery, no EXIF;
// - one frame is drawn into a canvas of at most MAX_SIDE px that is never in the page, the camera is
//   turned off, the pixels are read once, the canvas is emptied and shrunk to 0 x 0, and once the
//   three detail levels are made (foto-lijnen.js) the pixels are overwritten with zeros and dropped;
// - what is kept (in memory, while this screen is open) is only the drawings: white parts and
//   lines, never a colour of the photo. Leaving the screen drops them; nothing is saved.
// - only a drawing can be printed, copied or downloaded.
import { photoToPage, MAX_SIDE, MAX_DETAIL } from './foto-lijnen.js';
import { puzzleLayer, PUZZLE_SIZES } from './foto-puzzel.js';
import { PALETTE, WHITE, pageSvg, ICONS } from './art.js';
import { renderPalette, markPalette, paintPart, undoPart } from './colour-in.js';
import { segCard } from '../../js/menu.js';
import { inApp } from '../../js/store-links.js';
import * as sfx from '../../js/audio.js';

export const FOTO_FLAG = 'kleuren-foto';
export const START_LEVEL = 1; // the middle one; the highest (MAX_DETAIL) is still abstract
const EXPORT_LONG = 2000; // px on the long side of a PNG (sharp on A4)
const REVOKE_MS = 1000; // a download's object URL is revoked this long after its click
const LINE = '#111111'; // the lines of a print or a file: black on white (on the screen Kleurplaten's ink)

const $ = (sel) => document.querySelector(sel);

/** What the screen keeps of a page: the drawing only (no test data, no grid). */
function slim(p) {
  return { kind: 'photo', level: p.level, regions: p.regions, deco: '', viewBox: p.viewBox, width: p.width, height: p.height, stroke: p.stroke };
}

/**
 * One frame from the camera to the drawings, wiping the photo on the way. `video`: anything with
 * videoWidth/videoHeight that a canvas can draw; `doc` makes the canvas (a stand-in in the tests);
 * `stop` turns the camera off (called as soon as the frame is drawn, and again at the end).
 * Returns one page per detail level (0..MAX_DETAIL), or null.
 */
export function captureFrame(video, { doc = globalThis.document, stop = () => {}, make = photoToPage } = {}) {
  const vw = video?.videoWidth || video?.naturalWidth || 0; // a camera frame (or, in the tests, a picture element)
  const vh = video?.videoHeight || video?.naturalHeight || 0;
  if (!vw || !vh) {
    stop();
    return null;
  }
  const s = Math.min(1, MAX_SIDE / Math.max(vw, vh));
  const w = Math.max(1, Math.round(vw * s));
  const h = Math.max(1, Math.round(vh * s));
  let canvas = doc.createElement('canvas');
  let ctx = null;
  let img = null;
  try {
    canvas.width = w;
    canvas.height = h;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, w, h);
    stop(); // the camera is off before anything is made of the frame
    img = ctx.getImageData(0, 0, w, h);
    try {
      ctx.clearRect(0, 0, w, h);
    } finally {
      canvas.width = 0; // a canvas of 0 x 0 lets go of its pixels
      canvas.height = 0;
    }
    const pages = [];
    for (let level = 0; level <= MAX_DETAIL; level++) pages.push(slim(make(img.data, w, h, level)));
    return pages;
  } finally {
    img?.data?.fill(0); // whatever happened above: the pixels are overwritten
    canvas.width = 0;
    canvas.height = 0;
    img = null;
    ctx = null;
    canvas = null;
    stop();
  }
}

/** The numbers of a page's viewBox. */
const box = (page) => page.viewBox.split(/\s+/).map(Number);

/** A drawing as a standalone SVG file (white paper, the child's colours, the lines; optional puzzle). */
export function drawingSvg(page, fills = {}, { pieces = 0, cls = '' } = {}) {
  const [x, y, w, h] = box(page);
  const paths = page.regions
    .map((r) => {
      const c = fills[r.id];
      return `<path d="${r.d}" fill="${Number.isInteger(c) && PALETTE[c] ? PALETTE[c] : '#ffffff'}"/>`;
    })
    .join('');
  const puzzle = pieces ? puzzleLayer(pieces, page.width, page.height, page.stroke) : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg"${cls ? ` class="${cls}"` : ''} viewBox="${page.viewBox}" width="${w}" height="${h}">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff"/>` +
    `<g stroke="${LINE}" stroke-width="${page.stroke}" stroke-linejoin="round" stroke-linecap="round">${paths}</g>${puzzle}</svg>`
  );
}

/** A drawing on a canvas (the lines over the colours), EXPORT_LONG px on its long side. */
export function drawingCanvas(page, fills = {}, doc = globalThis.document) {
  const [x, y, w, h] = box(page);
  const k = EXPORT_LONG / Math.max(w, h);
  const c = doc.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
  const shapes = page.regions.map((r) => [r.id, new Path2D(r.d)]);
  for (const [id, p] of shapes) {
    const col = fills[id];
    ctx.fillStyle = Number.isInteger(col) && PALETTE[col] ? PALETTE[col] : '#ffffff';
    ctx.fill(p);
  }
  ctx.strokeStyle = LINE;
  ctx.lineWidth = page.stroke;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [, p] of shapes) ctx.stroke(p);
  return c;
}

export function createFoto(shell, { owned, offer }) {
  const { t, tap } = shell;
  const app = inApp(globalThis.window);
  let stream = null;
  let camGen = 0;
  let gateOk = false; // the gate was passed for this visit to the screen (leaving asks again)
  let mode = 'camera'; // camera | paused | colour | out
  let pages = null; // the three drawings (no photo)
  let level = START_LEVEL;
  let fillsBy = [];
  let undoBy = [];
  let colour = 2; // yellow
  let lastMs = 0; // how long the last photo took (frame to drawings), for the tests
  let snaps = 0;

  const onScreen = () => $('#screen-kleuren-foto')?.classList.contains('active');
  const fills = () => fillsBy[level] || {};

  // ---------- the camera ----------

  function stopCamera() {
    camGen++;
    if (stream) for (const track of stream.getTracks()) track.stop();
    stream = null;
    const v = $('#kf-video');
    if (v) {
      v.pause?.();
      v.srcObject = null;
      v.load?.(); // no last frame left painted in the video
    }
    $('#kf-snap') && ($('#kf-snap').disabled = true);
  }

  async function startCamera() {
    stopCamera();
    const gen = ++camGen;
    if (document.hidden) {
      mode = pages ? 'colour' : 'paused';
      render();
      return;
    }
    mode = 'camera';
    render();
    say('kfoto.opening');
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
      noCamera('none');
      return;
    }
    let got;
    try {
      got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    } catch (e) {
      if (gen === camGen) noCamera(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'none');
      return;
    }
    if (gen !== camGen || !onScreen() || document.hidden) {
      for (const track of got.getTracks()) track.stop(); // too late: the child left or the app went away
      if (gen === camGen && onScreen()) {
        mode = pages ? 'colour' : 'paused'; // in the background meanwhile: Camera aan brings it back
        render();
      }
      return;
    }
    stream = got;
    const v = $('#kf-video');
    v.srcObject = stream;
    try {
      await v.play();
    } catch {
      /* a muted inline video plays without play() in some WebViews */
    }
    if (gen !== camGen) return;
    $('#kf-snap').disabled = false;
    say('kfoto.aim');
  }

  function noCamera(kind) {
    stopCamera();
    shell.showOverlay({
      title: t('kfoto.noCamTitle'),
      text: t(kind === 'denied' ? 'kfoto.noCamDenied' : 'kfoto.noCamNone'),
      buttons: [[t('common.ok'), 'big primary', leave]],
    });
  }

  function snap() {
    if (!stream || mode !== 'camera') return;
    const v = $('#kf-video');
    if (v.readyState < 2 || !v.videoWidth) return;
    tap();
    const t0 = performance.now();
    let made = null;
    try {
      made = captureFrame(v, { stop: stopCamera });
    } catch {
      made = null;
    }
    lastMs = Math.round(performance.now() - t0);
    stopCamera();
    if (!made) {
      mode = 'paused'; // Camera aan tries again
      render();
      say('kfoto.failed');
      return;
    }
    snaps++;
    pages = made;
    level = START_LEVEL;
    fillsBy = pages.map(() => ({}));
    undoBy = pages.map(() => []);
    mode = 'colour';
    render();
  }

  // ---------- in and out ----------

  /** From the card in the list: locked → the offer; otherwise a word for the grown-up and the gate. */
  function open() {
    if (!owned()) {
      offer();
      return;
    }
    shell.showOverlay({
      art: `<svg class="kf-gate-art" viewBox="0 0 48 48" aria-hidden="true">${CAMERA_ART}</svg>`,
      title: t('kfoto.gateTitle'),
      text: t('kfoto.privacy'),
      buttons: [
        [t('kfoto.parent'), 'big primary', () => shell.askParent(gatePassed)],
        [t('common.cancel'), 'big secondary', shell.hideOverlay],
      ],
    });
  }

  function gatePassed() {
    gateOk = true;
    drop();
    shell.show('kleuren-foto');
    // on the next task: the Enter that answered the gate must not press a button of this screen
    setTimeout(() => onScreen() && startCamera(), 0);
  }

  /** Forget everything: the camera off, the drawings and their colours gone. */
  function drop() {
    stopCamera();
    pages = null;
    fillsBy = [];
    undoBy = [];
    const pageBox = $('#kf-page');
    if (pageBox) pageBox.textContent = '';
    const sheet = $('#kf-print');
    if (sheet) sheet.textContent = '';
    document.documentElement.classList.remove('kf-printing');
  }

  function leave() {
    shell.hideOverlay();
    drop();
    gateOk = false;
    shell.show('kleuren-list');
  }

  /** The back arrow and the Android back button: the print panel goes back to colouring; else leave. */
  function back() {
    if (mode === 'out') {
      mode = 'colour';
      render();
      return;
    }
    leave();
  }

  shell.onShow((name) => {
    if (name !== 'kleuren-foto' && (stream || pages || gateOk)) {
      drop();
      gateOk = false;
    }
    if (name === 'kleuren-foto') requestAnimationFrame(fit);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !onScreen()) return;
    if (stream || mode === 'camera') {
      stopCamera();
      mode = pages ? 'colour' : 'paused';
      render();
    }
  });
  window.addEventListener('resize', () => onScreen() && fit());

  // ---------- the screen ----------

  function say(key) {
    const el = $('#kf-say');
    if (el) el.textContent = key ? t(key) : '';
  }

  function render() {
    if (!$('#screen-kleuren-foto')) return;
    $('#kf-camera').hidden = !(mode === 'camera' || mode === 'paused');
    $('#kf-camera').classList.toggle('paused', mode === 'paused');
    $('#kf-paused').hidden = mode !== 'paused';
    $('#kf-snap').hidden = mode !== 'camera';
    $('#kf-stage').hidden = !(mode === 'colour' && pages);
    $('#kf-out').hidden = !(mode === 'out' && pages);
    if (mode === 'paused') say('kfoto.paused'); // (snap() says why after this when it failed)
    if (mode === 'colour' && pages) {
      renderPage();
      renderDetail();
      renderTools();
      requestAnimationFrame(fit);
    }
    if (mode === 'out') renderOut();
  }

  function renderPage() {
    $('#kf-page').innerHTML = pageSvg(pages[level], fills(), { live: true, cls: 'kleur-svg photo' });
  }

  function renderDetail() {
    const boxEl = $('#kf-detail');
    boxEl.textContent = '';
    for (let l = 0; l <= MAX_DETAIL; l++) {
      const b = segCard({ name: t(`kfoto.level.${l}`), dots: l + 1, pressed: l === level, cls: 'kf-level' });
      b.dataset.level = String(l);
      b.addEventListener('click', () => {
        tap();
        if (l === level) return;
        level = l;
        render();
      });
      boxEl.appendChild(b);
    }
  }

  function renderTools() {
    markPalette($('#kf-palette'), colour, t);
    $('#kf-undo').disabled = !(undoBy[level] || []).length;
    $('#kf-restart').disabled = !Object.keys(fills()).length;
  }

  function paint(id) {
    if (!pages) return;
    const r = paintPart(fills(), id, colour);
    if (!r) return;
    fillsBy[level] = r.fills;
    undoBy[level].push(r.change);
    const el = $(`#kf-page path[data-r="${CSS.escape(id)}"]`);
    if (el) el.setAttribute('fill', colour === WHITE ? '#ffffff' : PALETTE[colour]);
    sfx.plink((colour % 9) + 1);
    renderTools();
  }

  function undoLast() {
    const last = (undoBy[level] || []).pop();
    if (!last) return;
    fillsBy[level] = undoPart(fills(), last);
    renderPage();
    renderTools();
  }

  function restart() {
    shell.showOverlay({
      title: t('kleur.restartTitle'),
      text: t('kleur.restartText'),
      buttons: [
        [
          t('kleur.restartYes'),
          'big primary',
          () => {
            shell.hideOverlay();
            fillsBy[level] = {};
            undoBy[level] = [];
            renderPage();
            renderTools();
          },
        ],
        [t('common.cancel'), 'big secondary', shell.hideOverlay],
      ],
    });
  }

  /** The page as large as fits, keeping the photo's shape, beside or above the tools. */
  function fit() {
    if (mode !== 'colour' || !pages) return;
    const stage = $('#kf-stage');
    const side = window.innerWidth > window.innerHeight * 1.2;
    stage.classList.toggle('side', side);
    const panel = $('#kf-stage .kleur-side');
    const w = stage.clientWidth - 24 - (side ? panel.offsetWidth + 16 : 0);
    const h = stage.clientHeight - 16 - (side ? 0 : panel.offsetHeight + 12);
    const [, , bw, bh] = box(pages[level]);
    const k = Math.max(0.1, Math.min(w / bw, h / bh, 720 / Math.max(bw, bh)));
    const el = $('#kf-page');
    el.style.width = `${Math.max(120, Math.floor(bw * k))}px`;
    el.style.height = `${Math.max(120, Math.floor(bh * k))}px`;
  }

  // ---------- print, copy, download ----------

  function renderOut() {
    $('#kf-out-say').textContent = '';
    for (const el of document.querySelectorAll('#kf-out [data-web-print]')) el.hidden = app; // the apps' WebView cannot print or download
  }

  /** Print the drawing (with the child's colours) on A4, optionally with the puzzle's cut lines. */
  function printIt(pieces = 0) {
    if (!pages) return;
    const page = pages[level];
    const land = page.width > page.height;
    const sheet = $('#kf-print');
    sheet.innerHTML = `<div class="kf-sheet${land ? ' land' : ''}">${drawingSvg(page, fills(), { pieces, cls: 'kf-sheet-svg' })}${
      pieces ? `<p class="kf-cut-note"><svg viewBox="0 0 24 24" aria-hidden="true">${SCISSORS}</svg><span></span></p>` : ''
    }</div>`;
    if (pieces) sheet.querySelector('.kf-cut-note span').textContent = t('kfoto.cutNote');
    document.documentElement.classList.add('kf-printing'); // the one afterprint listener (wire) takes it off
    try {
      window.print();
    } catch {
      document.documentElement.classList.remove('kf-printing');
    }
  }

  function fileName(ext) {
    return `${t('kfoto.fileName')}.${ext}`;
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_MS);
  }

  function savePng() {
    if (!pages) return;
    const c = drawingCanvas(pages[level], fills());
    c.toBlob((blob) => {
      c.width = 0;
      c.height = 0;
      if (!blob) return outSay('kfoto.saveFail');
      download(blob, fileName('png'));
      outSay('kfoto.saved');
    }, 'image/png');
  }

  function saveSvg() {
    if (!pages) return;
    download(new Blob([drawingSvg(pages[level], fills())], { type: 'image/svg+xml' }), fileName('svg'));
    outSay('kfoto.saved');
  }

  async function copy() {
    if (!pages) return;
    const c = drawingCanvas(pages[level], fills());
    const png = new Promise((resolve, reject) =>
      c.toBlob((b) => {
        c.width = 0;
        c.height = 0;
        if (b) resolve(b);
        else reject(new Error('png'));
      }, 'image/png'),
    );
    try {
      if (!globalThis.ClipboardItem || !navigator.clipboard?.write) throw new Error('no clipboard');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); // the promise inside: Safari wants it within the tap
      outSay('kfoto.copied');
    } catch {
      png.catch(() => {});
      outSay(app ? 'kfoto.copyFailApp' : 'kfoto.copyFail');
    }
  }

  function outSay(key) {
    $('#kf-out-say').textContent = t(key);
  }

  // ---------- wiring ----------

  function wire() {
    $('#kf-back').addEventListener('click', () => {
      tap();
      back();
    });
    $('#kf-snap').addEventListener('click', snap);
    $('#kf-paused').addEventListener('click', () => {
      tap();
      if (gateOk) startCamera();
    });
    $('#kf-page').addEventListener('click', (e) => {
      const path = e.target.closest?.('path[data-r]');
      if (!path) return;
      sfx.unlock();
      paint(path.dataset.r);
    });
    renderPalette($('#kf-palette'), t, (i) => {
      sfx.unlock();
      colour = i;
      renderTools();
    });
    const tools = [
      ['#kf-undo', ICONS.undo, undoLast],
      ['#kf-restart', ICONS.restart, restart],
      ['#kf-new', CAMERA_ICON, () => gateOk && startCamera()],
      ['#kf-out-open', PRINTER_ICON, () => {
        mode = 'out';
        render();
      }],
    ];
    for (const [id, icon, fn] of tools) {
      $(id).insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`);
      $(id).addEventListener('click', () => {
        tap();
        fn();
      });
    }
    $('#kf-snap').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${CAMERA_ICON}</svg>`);
    $('#kf-print-page').addEventListener('click', () => {
      tap();
      printIt(0);
    });
    for (const n of PUZZLE_SIZES) {
      const b = $(`#kf-puzzle [data-pieces="${n}"]`);
      b.addEventListener('click', () => {
        tap();
        printIt(n);
      });
    }
    $('#kf-copy').addEventListener('click', () => {
      tap();
      copy();
    });
    $('#kf-png').addEventListener('click', () => {
      tap();
      savePng();
    });
    $('#kf-svg').addEventListener('click', () => {
      tap();
      saveSvg();
    });
    $('#kf-out-back').addEventListener('click', () => {
      tap();
      back();
    });
    window.addEventListener('afterprint', () => document.documentElement.classList.remove('kf-printing'));
    shell.onLangChange(() => {
      if (!onScreen()) return;
      if (mode === 'colour' && pages) {
        renderDetail();
        renderTools();
      }
    });
  }
  if ($('#screen-kleuren-foto')) wire();

  return {
    open,
    back,
    leave,
    testHook() {
      return {
        state: () => ({
          mode,
          level,
          camera: !!stream,
          gate: gateOk,
          pages: pages ? pages.length : 0,
          regions: pages ? pages[level].regions.map((r) => r.id) : [],
          fills: { ...fills() },
          ms: lastMs,
          snaps,
          printing: document.documentElement.classList.contains('kf-printing'),
        }),
        // the drawing on the screen, as the file a download gives (the tests check it holds no photo)
        svg: () => (pages ? drawingSvg(pages[level], fills()) : ''),
        print: (pieces) => printIt(pieces),
        // the print previews in WebKit (tools/foto-evidence.py), which has no fake camera: a picture
        // element goes through the same capture as a camera frame (?test only, like all of __bubbels)
        snapFrom: (el) => {
          gateOk = true;
          shell.show('kleuren-foto');
          pages = captureFrame(el);
          level = START_LEVEL;
          fillsBy = pages.map(() => ({}));
          undoBy = pages.map(() => []);
          mode = 'colour';
          render();
        },
        pick: (c) => {
          colour = c;
          renderTools();
        },
      };
    },
  };
}

const CAMERA_ICON =
  '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="12.5" r="3.6" fill="none" stroke="currentColor" stroke-width="2.2"/>';
const PRINTER_ICON =
  '<path d="M7 9V3.5h10V9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><rect x="3.5" y="9" width="17" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7 14.5h10V21H7z" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>';
const SCISSORS =
  '<circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 7.5 20 18M8.5 16.5 20 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
export const CAMERA_ART =
  '<rect x="5" y="13" width="38" height="26" rx="6" fill="#7cc6fe" stroke="#3a2f6b" stroke-width="2.5"/><path d="M16 13l3-5h10l3 5" fill="#ffd23f" stroke="#3a2f6b" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="26" r="8" fill="#fff" stroke="#3a2f6b" stroke-width="2.5"/><circle cx="24" cy="26" r="3.5" fill="#3a2f6b"/>';
