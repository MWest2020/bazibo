// Lachspiegel (Funny Mirror; release flag 'lachspiegel', website only: meta.js `webOnly`): the child sees itself
// in the front camera, bent by a funny effect (Pudding, Ballonhoofd, Golven; in the full version also Deukje,
// Elastiek, Tweeling, Draaikolk). A tap on the mirror goes to the next effect. Mark's mail of 12 Dec 2026: "Een
// speleltjes in Bazibo met een lachspeigel. Dus gebruik van camrea, geen foto's opslaan nog." (#371).
//
// Privacy (hard rules, AGENTS.md "Lachspiegel"; tests/lachspiegel.test.js):
// - the camera is asked only after a grown-up passed the parental gate (askParent), once per visit to the game;
// - a live stream, video only (never the microphone), about 640 x 480 at 30 frames a second;
// - each frame goes from the <video> straight into a WebGL texture (or, without WebGL, is drawn row by row on a
//   2D canvas) and onto the screen; nothing ever reads a pixel back, makes a file, a photo or a recording, and
//   nothing in this folder uses storage.js, browser storage, the network, a log or a worker;
// - the camera stops (every track ended, the video emptied, the mirror cleared) on Klaar, the back arrow and the
//   Android back button, on leaving the game, when the page goes to the background, and on pagehide;
// - no photo button, no sharing, no gallery.
import { meta } from './meta.js';
import { EFFECTS, VERTEX_SHADER, fragmentShader, cover, rowSource, twinHalves, nextEffect, STILL_T } from './effects.js';
import { effectSvg, GATE_ART } from './art.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, menuLine, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ROWS = 72; // the 2D way: the mirror in this many strips
const MAX_SIDE = 1280; // the mirror's canvas, at most this many pixels on its long side
export const CAMERA = Object.freeze({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } }, audio: false });

export function createLachspiegel(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const open = () => EFFECTS.filter((id) => !meta.isLocked(id, owned()));
  let stream = null;
  let camGen = 0;
  let gateOk = false; // the gate was passed for this visit to the game (leaving to another screen asks again)
  let mode = 'off'; // off | opening | live | paused
  let effect = 'wiebel';
  let raf = 0;
  let frames = 0;
  let started = 0;
  let renderer = null; // 'webgl' | '2d', chosen the first time the mirror shows
  let gl = null;
  let ctx2d = null;
  let tex = null;
  let uni = null;
  let stops = 0; // how often the camera was stopped (the tests)
  let forceFlat = false; // test hook only: the 2D way, as on a device without WebGL

  const onScreen = (name) => $(`#screen-${name}`)?.classList.contains('active');
  const video = () => $('#lsp-video');

  // ---------- the mirror: WebGL, or the 2D way ----------

  function setupGl(canvas) {
    const g = canvas.getContext('webgl', { preserveDrawingBuffer: false, antialias: false, alpha: false, premultipliedAlpha: false });
    if (!g) return false;
    const compile = (type, src) => {
      const s = g.createShader(type);
      g.shaderSource(s, src);
      g.compileShader(s);
      return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(g.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(g.FRAGMENT_SHADER, fragmentShader());
    if (!vs || !fs) return false;
    const prog = g.createProgram();
    g.attachShader(prog, vs);
    g.attachShader(prog, fs);
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return false;
    g.useProgram(prog);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const pos = g.getAttribLocation(prog, 'a_pos');
    g.enableVertexAttribArray(pos);
    g.vertexAttribPointer(pos, 2, g.FLOAT, false, 0, 0);
    tex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, tex);
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    blankTexture(g);
    uni = Object.fromEntries(['u_cam', 'u_effect', 'u_time', 'u_flip', 'u_crop'].map((n) => [n, g.getUniformLocation(prog, n)]));
    g.uniform1i(uni.u_cam, 0);
    g.uniform1f(uni.u_flip, 1);
    gl = g;
    return true;
  }

  /** One dark pixel in the texture: the last camera frame is gone from the GPU too. */
  function blankTexture(g = gl) {
    if (!g || !tex) return;
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([40, 36, 64]));
  }

  function setupRenderer() {
    if (renderer) return;
    const glCanvas = $('#lsp-gl');
    const flat = $('#lsp-2d');
    let ok = false;
    try {
      ok = !forceFlat && setupGl(glCanvas);
    } catch {
      ok = false;
    }
    if (ok) {
      renderer = 'webgl';
      glCanvas.hidden = false;
      flat.hidden = true;
      glCanvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        // the GPU took the mirror away (rare): the 2D way from now on
        gl = null;
        tex = null;
        renderer = '2d';
        ctx2d = flat.getContext('2d');
        glCanvas.hidden = true;
        flat.hidden = false;
      });
    } else {
      renderer = '2d';
      ctx2d = flat.getContext('2d');
      glCanvas.hidden = true;
      flat.hidden = false;
    }
  }

  function canvasNow() {
    return renderer === 'webgl' ? $('#lsp-gl') : $('#lsp-2d');
  }

  /** The canvas as big as it is shown (at most MAX_SIDE pixels on its long side). */
  function fitCanvas(c) {
    const box = c.getBoundingClientRect();
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    let w = Math.max(1, Math.round(box.width * dpr));
    let h = Math.max(1, Math.round(box.height * dpr));
    const k = Math.min(1, MAX_SIDE / Math.max(w, h));
    w = Math.max(1, Math.round(w * k));
    h = Math.max(1, Math.round(h * k));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    return [w, h];
  }

  const time = () => (reduced() ? STILL_T : (performance.now() - started) / 1000);

  function drawGl(v) {
    const c = $('#lsp-gl');
    const [w, h] = fitCanvas(c);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    gl.uniform1i(uni.u_effect, EFFECTS.indexOf(effect));
    gl.uniform1f(uni.u_time, time());
    gl.uniform4fv(uni.u_crop, cover(v.videoWidth, v.videoHeight, w, h));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function draw2d(v) {
    const c = $('#lsp-2d');
    const [w, h] = fitCanvas(c);
    const vw = v.videoWidth;
    const vh = v.videoHeight;
    const [sx, sy, ox, oy] = cover(vw, vh, w, h);
    const g = ctx2d;
    g.setTransform(-1, 0, 0, 1, w, 0); // a mirror: left and right swapped
    if (effect === 'tweeling') {
      for (const half of twinHalves()) {
        const x0 = (ox + half.from[0] * sx) * vw;
        const x1 = (ox + half.from[1] * sx) * vw;
        g.save();
        if (half.mirrored) {
          g.translate(w, 0);
          g.scale(-1, 1);
        }
        g.drawImage(v, x0, oy * vh, x1 - x0, sy * vh, 0, 0, w / 2, h);
        g.restore();
      }
      return;
    }
    const band = h / ROWS;
    const tt = time();
    for (let i = 0; i < ROWS; i++) {
      const r = rowSource(effect, (i + 0.5) / ROWS, tt);
      const srcX = (ox + r.u0 * sx) * vw;
      const srcW = Math.max(1, (r.u1 - r.u0) * sx * vw);
      const srcH = Math.max(1, (sy * vh) / ROWS);
      const srcY = Math.min(vh - srcH, Math.max(0, (oy + r.v * sy) * vh - srcH / 2));
      g.drawImage(v, srcX, srcY, srcW, srcH, 0, Math.floor(i * band), w, Math.ceil(band) + 1);
    }
  }

  function loop() {
    raf = 0;
    if (!stream || mode !== 'live') return;
    const v = video();
    if (v && v.readyState >= 2 && v.videoWidth) {
      try {
        if (renderer === 'webgl' && gl) drawGl(v);
        else if (ctx2d) draw2d(v);
        frames++;
      } catch {
        /* a frame that could not be drawn: the next one tries again */
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function clearMirror() {
    if (gl) {
      blankTexture();
      gl.clearColor(0.16, 0.14, 0.25, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (ctx2d) {
      ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      ctx2d.clearRect(0, 0, ctx2d.canvas.width, ctx2d.canvas.height);
    }
  }

  // ---------- the camera ----------

  function stopCamera() {
    camGen++;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stops++;
    }
    stream = null;
    const v = video();
    if (v) {
      v.pause?.();
      v.srcObject = null;
      v.load?.(); // no last frame left in the video
    }
    clearMirror();
  }

  async function startCamera() {
    stopCamera();
    const gen = ++camGen;
    if (document.hidden) {
      mode = 'paused';
      render();
      return;
    }
    setupRenderer();
    mode = 'opening';
    render();
    say(t('lsp.opening'));
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
      noCamera('none');
      return;
    }
    let got;
    try {
      got = await navigator.mediaDevices.getUserMedia(CAMERA);
    } catch (e) {
      if (gen === camGen) noCamera(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'none');
      return;
    }
    if (gen !== camGen || !onScreen('lachspiegel') || document.hidden) {
      for (const track of got.getTracks()) track.stop(); // too late: the child left, or the page went away
      if (gen === camGen && onScreen('lachspiegel')) {
        mode = 'paused';
        render();
      }
      return;
    }
    for (const track of got.getAudioTracks()) track.stop(); // never the microphone (none was asked)
    stream = got;
    const v = video();
    v.srcObject = stream;
    try {
      await v.play();
    } catch {
      /* a muted inline video plays without play() in some WebViews */
    }
    if (gen !== camGen) return;
    mode = 'live';
    started = performance.now();
    render();
    say(t('lsp.look'));
    if (!raf) raf = requestAnimationFrame(loop);
  }

  /** A refused or missing camera: back to the menu, with a calm card over it (OK and the back button both close it). */
  function noCamera(kind) {
    stopCamera();
    mode = 'off';
    shell.show('lachspiegel-menu');
    shell.showOverlay({
      title: t('lsp.noCamTitle'),
      text: t(kind === 'denied' ? 'lsp.noCamDenied' : 'lsp.noCamNone'),
      buttons: [[t('common.ok'), 'big primary', shell.hideOverlay]],
    });
  }

  // ---------- in and out ----------

  function offer() {
    shell.offerUnlock(t('lsp.lockedLead'));
  }

  /** An effect card in the menu: locked → the offer; else the mirror, after the parent's card and the gate the
   *  first time in this visit. */
  function choose(id) {
    if (meta.isLocked(id, owned())) return offer();
    effect = id;
    if (gateOk) {
      enterMirror();
      return;
    }
    shell.showOverlay({
      art: GATE_ART,
      title: t('lsp.gateTitle'),
      text: t('lsp.privacy'),
      buttons: [
        [t('lsp.parent'), 'big primary', () => shell.askParent(gatePassed)],
        [t('common.cancel'), 'big secondary', shell.hideOverlay],
      ],
    });
  }

  function gatePassed() {
    gateOk = true;
    shell.hideOverlay();
    enterMirror();
  }

  function enterMirror() {
    shell.show('lachspiegel');
    // on the next task: the Enter that answered the gate must not press a button of this screen
    setTimeout(() => onScreen('lachspiegel') && startCamera(), 0);
  }

  /** Klaar, the back arrow and the Android back button: the camera off, back to the effects. */
  function leave() {
    shell.hideOverlay();
    stopCamera();
    mode = 'off';
    shell.show('lachspiegel-menu');
  }

  shell.onShow((name) => {
    if (name !== 'lachspiegel' && (stream || mode !== 'off')) {
      stopCamera();
      mode = 'off';
    }
    if (name !== 'lachspiegel' && name !== 'lachspiegel-menu') gateOk = false; // a new visit asks again
    if (name === 'lachspiegel-menu') renderMenu();
  });
  shell.onLangChange(() => {
    if (onScreen('lachspiegel-menu')) renderMenu();
    if (onScreen('lachspiegel')) render();
  });
  shell.unlock.onChange(() => {
    if (onScreen('lachspiegel-menu')) renderMenu();
    if (onScreen('lachspiegel')) render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !onScreen('lachspiegel')) return;
    if (stream || mode === 'opening' || mode === 'live') {
      stopCamera();
      mode = 'paused'; // Camera aan brings it back (no second gate in one visit)
      render();
    }
  });
  window.addEventListener('pagehide', () => {
    if (stream || mode === 'opening' || mode === 'live') {
      stopCamera(); // also a camera still being asked for: camGen drops it when it comes
      mode = 'paused';
      if (onScreen('lachspiegel')) render();
    }
  });

  // ---------- the screens ----------

  function say(text) {
    const el = $('#lsp-say');
    if (el) el.textContent = text;
  }

  function renderMenu() {
    const box = $('#lsp-menu');
    box.textContent = '';
    box.appendChild(menuLine(t('lsp.camLine'), { cls: 'lsp-cam-line' }));
    box.appendChild(menuHead(t('lsp.pickHead')));
    const row = document.createElement('div');
    row.className = 'option-row lsp-effects';
    for (const id of EFFECTS) {
      const isLocked = meta.isLocked(id, owned());
      const name = t(`lsp.fx.${id}`);
      const card = optionCard({ art: effectSvg(id), title: name, sub: t(`lsp.sub.${id}`), locked: isLocked, cls: 'lsp-fx-card' });
      card.dataset.fx = id;
      card.addEventListener('click', () => {
        tap();
        choose(id);
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    foldLocked(box);
  }

  function render() {
    if (!open().includes(effect)) effect = open()[0];
    $('#lsp-title').textContent = t(`lsp.fx.${effect}`);
    const strip = $('#lsp-strip');
    const focused = document.activeElement?.closest?.('#lsp-strip .lsp-pick')?.dataset.fx; // kept on its button after the rebuild
    strip.textContent = '';
    for (const id of open()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lsp-pick';
      b.dataset.fx = id;
      b.setAttribute('aria-pressed', String(id === effect));
      b.innerHTML = `${effectSvg(id)}<span class="lsp-pick-name"></span>`;
      b.querySelector('.lsp-pick-name').textContent = t(`lsp.fx.${id}`);
      b.addEventListener('click', () => {
        tap();
        pick(id);
      });
      strip.appendChild(b);
    }
    if (focused) strip.querySelector(`.lsp-pick[data-fx="${focused}"]`)?.focus({ preventScroll: true });
    const paused = mode === 'paused';
    $('#lsp-cam-on').hidden = !paused;
    $('#screen-lachspiegel').dataset.mode = mode;
    if (paused) say(t('lsp.paused'));
  }

  function pick(id) {
    if (!open().includes(id)) return;
    effect = id;
    started = performance.now();
    render();
    if (mode === 'live') say(t('lsp.now', { name: t(`lsp.fx.${id}`) }));
  }

  $('#lsp-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });
  $('#lsp-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#lsp-done').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#lsp-stage').addEventListener('click', () => {
    if (mode !== 'live') return;
    tap();
    pick(nextEffect(effect, open()));
  });
  $('#lsp-cam-on').addEventListener('click', () => {
    tap();
    if (gateOk) startCamera();
  });

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('lachspiegel-menu');
    },
    leave,
    testHook() {
      return {
        state: () => ({
          mode,
          effect,
          gateOk,
          renderer,
          frames,
          stops,
          live: !!stream && stream.getTracks().some((tr) => tr.readyState === 'live'),
          audio: !!stream && stream.getAudioTracks().length > 0,
          videoHasStream: !!video()?.srcObject,
        }),
        /** The 2D way (as on a device without WebGL), before the mirror shows the first time. */
        flat: () => {
          if (renderer) return false;
          forceFlat = true;
          return true;
        },
      };
    },
  };
}
