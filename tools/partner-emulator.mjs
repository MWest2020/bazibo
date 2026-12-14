#!/usr/bin/env node
// The partner APK on an Android emulator WITHOUT Google APIs (an AOSP "default" system image: no Google
// Play, no Google Play services, as on the partner's devices; docs/how-to/partner-apk.md).
//
//   node tools/partner-emulator.mjs --apk <apk> [--drive | --ui [--expect <regex>]...] [--night] [--partner-name <name>]
//
// Needs `adb` with one emulator (or device) attached. Always: install, start, and after a while the app
// still runs, with no crash and no complaint about Google Play, billing or Google services in its log;
// what the screen shows (uiautomator) is printed. With --ui (any build, the signed APK too) it then reads
// the screen by taps and swipes: every --expect on the home screen (a new game's tile, for example),
// nothing of the full version on sale in Settings, and the partner line under Over Bazibo. With --drive (only for the debuggable twin,
// tools/build-partner-apk.sh --debug: the same code, the debug key) it also drives the WebView over the
// Chrome DevTools protocol (on GitHub's emulator the emulator itself went away under that, so CI does
// not use it; the Chromium smoke part `partner` checks the same in a browser): the app gets ready, everything is open
// (the class partner-full; in every game's first screen no locked choice and no "Volledige versie"
// fold), Settings offers nothing to buy and no code, Over Bazibo names the partner, no buying words and
// no page error. With --night (the debuggable twin: its WebView console reaches the log) it then puts the
// emulator in night mode, starts the app again and reads the page's own line (web/js/theme.js): the native
// DayNight theme must reach the page as prefers-color-scheme: dark, and the page, with nothing chosen, must
// stay light (Licht is the default; only Automatisch follows the device; docs/reference/dark-mode.md).
// Node 22 (its own fetch and WebSocket); no other dependency.
import { execFileSync } from 'node:child_process';
import { isBenignConsole, isConsoleError, parseUi, findNode, centre, UI } from './partner-log.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback = '') => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const APK = opt('--apk');
const DRIVE = args.includes('--drive');
const NIGHT = args.includes('--night');
const NAME = opt('--partner-name');
const SCREEN = args.includes('--ui');
// --expect <regex>, more than once: each must be somewhere on the home screen (for example a new game's tile)
const EXPECT = args.flatMap((a, i) => (a === '--expect' && args[i + 1] ? [new RegExp(args[i + 1])] : []));
const PKG = 'work.westerweel.bazibo.partner';
const ACTIVITY = `${PKG}/work.westerweel.bazibo.MainActivity`;
if (!APK) {
  console.error('usage: node tools/partner-emulator.mjs --apk <apk> [--drive | --ui [--expect <regex>]...] [--night] [--partner-name <name>]');
  process.exit(2);
}

const problems = [];
const T0 = Date.now();
const say = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1)} s]`, ...a);
// never longer than 20 minutes in all: then say what was found so far
setTimeout(() => {
  console.error('The partner APK on the emulator is not OK: the test took more than 20 minutes');
  for (const x of [...new Set(problems)]) console.error(` - ${x}`);
  process.exit(1);
}, 20 * 60 * 1000).unref();
// every adb call ends within 90 s (a hung one would block the deadline above)
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 90000 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pid = () => adb('shell', 'pidof', PKG).trim();

// no Google Play here: the test only means something on an image without it
const packages = adb('shell', 'pm', 'list', 'packages');
for (const p of ['com.android.vending', 'com.google.android.gms']) {
  if (packages.includes(`package:${p}\n`) || packages.trim().endsWith(`package:${p}`)) problems.push(`this emulator has ${p}: use an image without Google APIs`);
}
console.log(`device: Android ${adb('shell', 'getprop', 'ro.build.version.release').trim()} (API ${adb('shell', 'getprop', 'ro.build.version.sdk').trim()}), WebView ${(adb('shell', 'dumpsys', 'package', 'com.android.webview').match(/versionName=(\S+)/) || [])[1] || '?'}`);

try {
  adb('uninstall', PKG);
} catch {
  /* not installed yet */
}
adb('install', '-r', APK);
// --ui: the WebView builds its accessibility tree (what uiautomator reads) only when asked; on a debuggable
// system image (the emulator's) it reads Chromium switches from this file, for any app, the signed one too
if (SCREEN) {
  if (adb('shell', 'getprop', 'ro.debuggable').trim() === '1') {
    adb('shell', 'echo "_ --force-renderer-accessibility" > /data/local/tmp/webview-command-line && chmod 644 /data/local/tmp/webview-command-line');
    say('WebView: --force-renderer-accessibility (/data/local/tmp/webview-command-line)');
  } else say('not a debuggable system image: the WebView builds its accessibility tree only when asked');
}
adb('logcat', '-c');
adb('shell', 'am', 'start', '-W', '-n', ACTIVITY);

let p = '';
for (let i = 0; i < 30 && !p; i++) {
  await sleep(1000);
  try {
    p = pid();
  } catch {
    p = '';
  }
}
if (!p) problems.push('the app did not start');

if (p && DRIVE) await drive(p).catch((e) => problems.push(`the WebView test stopped: ${e.message || e}`));
else if (p) {
  await sleep(20000);
  // what the screen shows, through the accessibility tree (the WebView's text included)
  try {
    adb('shell', 'uiautomator', 'dump', '/sdcard/bz-ui.xml');
    const ui = adb('shell', 'cat', '/sdcard/bz-ui.xml');
    const texts = [...ui.matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]).filter(Boolean);
    say(`on screen: ${texts.slice(0, 25).join(' | ')}`);
    for (const w of ['via Google Play', 'Aankoop herstellen', 'Restore purchase', 'Google Play is', 'Al een code', 'Already have a code']) if (texts.some((t) => t.includes(w))) problems.push(`${JSON.stringify(w)} is on the screen`);
  } catch (e) {
    say(`no screen dump: ${String(e.message || e).split('\n')[0]}`);
  }
  if (SCREEN) await screenCheck().catch((e) => problems.push(`the screen check stopped: ${String(e.message || e).split('\n')[0]}`));
}

// still running, no crash, nothing about Google Play in its log
let alive = '';
try {
  alive = pid();
} catch {
  alive = '';
}
if (p && alive !== p) problems.push(`the app stopped (pid ${p}, now ${alive || 'none'})`);
let log = '';
try {
  log = adb('logcat', '-d', '-v', 'brief');
} catch (e) {
  problems.push(`the emulator went away (${String(e.message || e).split('\n')[0]})`);
}
const ours = log.split('\n').filter((l) => p && l.includes(`(${p.padStart(5)})`));
// a crash of our app (the line after FATAL EXCEPTION names the process), not of another one on the emulator
const lines = log.split('\n');
lines.forEach((l, i) => {
  if (/FATAL EXCEPTION/.test(l) && lines.slice(i, i + 3).some((n) => n.includes(`Process: ${PKG}`))) problems.push(`crash: ${lines.slice(i, i + 4).join(' | ').trim()}`);
});
// (the shell's own modules are served by name, billing-native.js among them: those lines are not Google's)
let benign = 0;
for (const l of ours) {
  if (/Handling local request/.test(l)) continue;
  if (/billing|vending|GooglePlay|com\.google\.android\.gms|GoogleApiAvailability|Firebase/i.test(l)) problems.push(`the app's log names Google Play: ${l.trim()}`);
  // a page error, as Capacitor logs the WebView's console (one known line of Capacitor's own excepted, exactly)
  if (isConsoleError(l)) {
    if (isBenignConsole(l)) benign++;
    else problems.push(`page error: ${l.trim().slice(0, 200)}`);
  }
}
// the page says once a start what the device asks for (web/js/theme.js); the emulator starts in day mode
const themeLines = (lines) => lines.map((l) => (/bazibo theme: (system \w+, page [^\n]*)/.exec(l) || [])[1]).filter(Boolean);
if (NIGHT) say(`the page in day mode: ${themeLines(ours).join(' | ') || 'no theme line'}`);
if (benign) say(`${benign} known Capacitor console line(s) not counted (its safe-area script ran before the page existed, ionic-team/capacitor#8530; tools/partner-log.mjs)`);
console.log(`${ours.length} log lines of the app`);

// night mode: the app started again with the emulator dark; the page must hear dark from the WebView
if (NIGHT && p && alive === p) {
  try {
    adb('logcat', '-c');
    adb('shell', 'cmd', 'uimode', 'night', 'yes');
    await sleep(4000);
    // the app still open: whether Automatisch follows at once (the activity handles uiMode itself and is not
    // recreated); reported, not required (a restart below is)
    const live = themeLines(adb('logcat', '-d', '-v', 'brief').split('\n').filter((l) => l.includes(`(${p.padStart(5)})`)));
    say(`night mode switched on with the app open: ${live.join(' | ') || 'no new theme line (follows on the next start)'}`);
    adb('logcat', '-c');
    adb('shell', 'am', 'force-stop', PKG);
    adb('shell', 'am', 'start', '-W', '-n', ACTIVITY);
    let np = '';
    for (let i = 0; i < 30 && !np; i++) {
      await sleep(1000);
      try {
        np = pid();
      } catch {
        np = '';
      }
    }
    if (!np) problems.push('night: the app did not start in night mode');
    else {
      await sleep(15000);
      const nlog = adb('logcat', '-d', '-v', 'brief').split('\n');
      const mine = nlog.filter((l) => l.includes(`(${np.padStart(5)})`));
      nlog.forEach((l, i) => {
        if (/FATAL EXCEPTION/.test(l) && nlog.slice(i, i + 3).some((n) => n.includes(`Process: ${PKG}`))) problems.push(`night: crash: ${nlog.slice(i, i + 4).join(' | ').trim()}`);
      });
      const said = themeLines(mine);
      say(`the page in night mode: ${said.join(' | ') || 'no theme line'}`);
      if (!said.length) problems.push('night: the page said nothing about the theme (not the debuggable twin, or main.js did not run)');
      else if (!said.some((t) => t.startsWith('system dark'))) problems.push(`night: the emulator is dark but the page hears ${said.join(' | ')}`);
      // a fresh install has no choice stored: Licht is the default (Mark, 11 Dec 2026), also on a dark phone
      else if (said.some((t) => / page dark/.test(t))) problems.push(`night: nothing chosen, so the page must stay light (Licht is the default), but it says ${said.join(' | ')}`);
      for (const l of mine) if (isConsoleError(l) && !isBenignConsole(l)) problems.push(`night: page error: ${l.trim().slice(0, 200)}`);
    }
  } catch (e) {
    problems.push(`night: ${String(e.message || e).split('\n')[0]}`);
  } finally {
    try {
      adb('shell', 'cmd', 'uimode', 'night', 'no');
    } catch {
      /* the emulator went away: reported above */
    }
  }
}

if (SCREEN) {
  try {
    adb('shell', 'rm', '-f', '/data/local/tmp/webview-command-line');
  } catch {
    /* the emulator went away: reported above */
  }
}
if (problems.length) {
  console.error('The partner APK on the emulator is not OK (docs/how-to/partner-apk.md):');
  for (const x of [...new Set(problems)]) console.error(` - ${x}`);
  process.exit(1);
}
console.log(`partner APK OK on the emulator${DRIVE ? ' (every game opened, everything open)' : SCREEN ? ' (started, kept running; nothing for sale in Settings, the partner line under Over Bazibo' + (EXPECT.length ? `, ${EXPECT.map(String).join(' and ')} on the home screen` : '') + ')' : ' (started, kept running)'}${NIGHT ? '; in night mode the page hears dark and stays light (Licht, the default)' : ''}`);

// ---------- the screen, by taps (any build, the signed APK too: no DevTools needed) ----------

// --ui: what a person sees, read from uiautomator's dump and reached by taps and swipes. The home screen
// has every --expect; Settings shows nothing of the full version on sale (no tile, no free part, no button);
// Over Bazibo has the partner line (with --partner-name's name). The app stays open, so the log checks
// below still read the same process.
async function screenCheck() {
  const size = /(\d+)x(\d+)\s*$/m.exec(adb('shell', 'wm', 'size'));
  const [W, H] = size ? [Number(size[1]), Number(size[2])] : [1080, 2400];
  const dump = async () => {
    for (let i = 1; ; i++) {
      try {
        adb('shell', 'uiautomator', 'dump', '/sdcard/bz-ui.xml');
        return parseUi(adb('shell', 'cat', '/sdcard/bz-ui.xml'));
      } catch (e) {
        if (i === 3) throw e;
        await sleep(2000);
      }
    }
  };
  // the WebView fills its accessibility tree after the first ask: wait for words (at most ~30 s)
  let warm = false;
  const screen = async () => {
    let nodes = await dump();
    for (let i = 0; !warm && i < 15 && !nodes.some((n) => n.text || n.desc); i++) {
      await sleep(2000);
      nodes = await dump();
    }
    if (!warm && !nodes.some((n) => n.text || n.desc)) {
      throw new Error(`the screen has no words for uiautomator (${nodes.length} nodes: ${[...new Set(nodes.map((n) => n.cls))].join(', ')}): the WebView gives no accessibility tree`);
    }
    warm = true;
    return nodes;
  };
  const swipe = (down) => {
    const [a, b] = down ? [0.75, 0.3] : [0.3, 0.75];
    adb('shell', 'input', 'swipe', String(W >> 1), String(Math.round(H * a)), String(W >> 1), String(Math.round(H * b)), '400');
  };
  // look for `re`, swiping down (or up) the page at most `swipes` times; every text seen on the way is kept
  const seen = [];
  const view = { W, H };
  const seek = async (re, swipes = 12, down = true) => {
    for (let i = 0; ; i++) {
      const nodes = await screen();
    { const vis = nodes.filter((n) => n.bounds && (n.text || n.desc)).filter((n) => { const y = (n.bounds[1] + n.bounds[3]) / 2; return y > H * 0.05 && y < H * 0.95; }).map((n) => `${(n.text || n.desc).slice(0, 18)}@${n.bounds[1]}`); say(`DIAG ${vis.length} in view: ${vis.slice(0, 4).join(' | ')} ... ${vis.slice(-3).join(' | ')}`); }
      { const vis = nodes.filter((n) => n.bounds && (n.text || n.desc)).filter((n) => { const y = (n.bounds[1] + n.bounds[3]) / 2; return y > H * 0.05 && y < H * 0.95; }).map((n) => `${(n.text || n.desc).slice(0, 18)}@${n.bounds[1]}`); say(`DIAG ${vis.length} in view: ${vis.slice(0, 4).join(' | ')} ... ${vis.slice(-3).join(' | ')}`); }
      for (const n of nodes) seen.push(n.text, n.desc);
      const n = findNode(nodes, re, view);
      if (n || i === swipes) return n;
      swipe(down);
      await sleep(1200);
    }
  };
  const tap = async (n) => {
    adb('shell', 'input', 'tap', ...centre(n).map(String));
    await sleep(2500);
  };

  // every --expect in one pass down the home screen
  const missing = new Set(EXPECT);
  for (let i = 0; missing.size && i <= 12; i++) {
    if (i) {
      swipe(true);
      await sleep(1200);
    }
    const nodes = await screen();
    for (const re of [...missing]) {
      const n = findNode(nodes, re, view);
      if (n) {
        say(`home screen: ${JSON.stringify(n.text || n.desc)} (${re})`);
        missing.delete(re);
      }
    }
  }
  for (const re of missing) problems.push(`${re} is not on the home screen`);
  const gear = await seek(UI.settings, 12, false);
  if (!gear) return problems.push('no Settings button on the home screen');
  await tap(gear);
  seen.length = 0;
  const about = await seek(UI.about, 8);
  const sale = seen.filter((t) => t && UI.forSale.test(t));
  if (sale.length) problems.push(`Settings offers the full version: ${[...new Set(sale)].join(' | ')}`);
  else say('Settings: nothing of the full version on sale');
  if (!about) return problems.push('no Over Bazibo in Settings');
  await tap(about);
  const line = await seek(UI.partnerLine, 8);
  if (!line) return problems.push('Over Bazibo has no partner line (is the full version built in?)');
  const words = line.text || line.desc;
  say(`Over Bazibo: ${JSON.stringify(words)}`);
  if (NAME && !words.includes(NAME)) problems.push(`the partner line does not name ${NAME}: ${words}`);
}

// ---------- the WebView, over the DevTools protocol (the debuggable twin only) ----------

async function drive(appPid) {
  let socket = '';
  for (let i = 0; i < 30 && !socket; i++) {
    socket = (adb('shell', 'cat', '/proc/net/unix').match(new RegExp(`@(webview_devtools_remote_${appPid})\\b`)) || [])[1] || '';
    if (!socket) await sleep(1000);
  }
  if (!socket) return problems.push('no WebView DevTools socket (is this the debuggable twin?)');
  adb('forward', 'tcp:9333', `localabstract:${socket}`);
  // the page's DevTools target, (re)connected when the WebView closes the socket (a reload may)
  let ws = null;
  let id = 0;
  const waiting = new Map();
  const errors = [];
  const connect = async () => {
    let target;
    for (let i = 0; i < 30 && !target; i++) {
      try {
        const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
        target = list.find((t) => t.type === 'page' && /^https?:\/\/localhost\//.test(t.url));
      } catch {
        /* not yet */
      }
      if (!target) await sleep(1000);
    }
    if (!target) throw new Error('no page in the WebView');
    // WebView names no host in its socket address (ws:///devtools/...): the forwarded port is it
    const url = target.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]*\//, 'ws://127.0.0.1:9333/');
    say(`DevTools: ${target.url} via ${url}`);
    const sock = new WebSocket(url);
    await new Promise((ok, bad) => {
      sock.onopen = ok;
      sock.onerror = () => bad(new Error(`cannot open ${url}`));
    });
    sock.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && waiting.has(m.id)) {
        waiting.get(m.id).ok(m);
        waiting.delete(m.id);
      } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
      else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    sock.onclose = () => {
      if (ws === sock) ws = null;
      for (const [n, w] of waiting) {
        w.bad(new Error('the DevTools socket closed'));
        waiting.delete(n);
      }
    };
    ws = sock;
    await send('Runtime.enable');
  };
  // every call has an answer within 8 s, or fails (never a promise left hanging)
  const send = (method, params = {}) =>
    new Promise((ok, bad) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return bad(new Error('no DevTools socket'));
      const n = ++id;
      const timer = setTimeout(() => {
        waiting.delete(n);
        bad(new Error(`${method}: no answer`));
      }, 8000);
      waiting.set(n, { ok: (m) => (clearTimeout(timer), ok(m)), bad: (e) => (clearTimeout(timer), bad(e)) });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const call = async (method, params) => {
    try {
      return await send(method, params);
    } catch {
      await sleep(1000);
      await connect(); // once more, on a fresh socket
      return send(method, params);
    }
  };
  const js = async (expr) => {
    const r = await call('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`${expr}: ${r.result.exceptionDetails.text}`);
    return r.result?.result?.value;
  };
  const ready = async (what) => {
    const until = Date.now() + 60000;
    let last = '';
    while (Date.now() < until) {
      // data-home: the home screen takes taps (data-ready waits for every game's code, slow on an emulator)
      const home = await js("document.documentElement.hasAttribute('data-home')").catch((e) => ((last = String(e.message || e)), false));
      if (home) return true;
      await sleep(500);
    }
    say(`not ready (${what}): ${last}`);
    problems.push(`not ready: ${what}`);
    return false;
  };
  // a fresh start before each game: the protocol's own reload (answered at once; never retried, so
  // never two), then wait for the app; a socket the reload closed is reconnected by the next call
  const reload = async (what) => {
    await send('Page.reload', { ignoreCache: false }).catch(() => {});
    await sleep(1000);
    return ready(what);
  };
  try {
    await connect();
    say('connected:', await js('location.href + " " + document.readyState + " " + [...document.documentElement.attributes].map((a) => a.name).join(",")'));
  } catch (e) {
    return problems.push(String(e.message || e));
  }
  if (!(await ready('the first start'))) return;
  if (!(await js("document.documentElement.classList.contains('partner-full')"))) problems.push('not the partner build (no class partner-full)');

  const ids = await js("[...document.querySelectorAll('#tile-groups .tile[data-game]')].filter((t) => t.offsetParent).map((t) => t.dataset.game)");
  if (!ids?.length) problems.push('no game tiles');
  let opened = 0;
  for (const gid of ids || []) {
    if (!(await reload(`before ${gid}`))) continue;
    await js(`document.getElementById('tile-${gid}').click()`);
    // the game's code comes on the tap (a calm loading card first): wait for its screen
    for (let i = 0; i < 40; i++) {
      if (await js("(document.querySelector('.screen.active')?.id || 'screen-home') !== 'screen-home'").catch(() => false)) break;
      await sleep(250);
    }
    await sleep(300);
    // a how-to card first: its first button
    await js("(() => { const o = document.getElementById('overlay'); if (o && !o.hidden) document.querySelector('#ov-buttons button')?.click(); })()");
    await sleep(300);
    const shown = await js("document.querySelector('.screen.active')?.id || ''");
    if (!shown || shown === 'screen-home') problems.push(`${gid}: its screen did not open`);
    const locked = await js("document.querySelectorAll('.screen.active .locked, .screen.active details.full-fold').length");
    if (locked) problems.push(`${gid}: ${locked} locked choices or a fold`);
    const offer = await js("(() => { const o = document.getElementById('overlay'); return o && !o.hidden ? o.innerText : ''; })()");
    if (/Volledige versie|via Google Play|Al een code/.test(offer)) problems.push(`${gid}: a card offers the full version: ${offer.slice(0, 80)}`);
    opened++;
    console.log(`${gid}: ${shown}, ${locked} locked`);
  }
  console.log(`${opened} of ${ids?.length || 0} games opened`);

  await reload('settings');
  await js("document.getElementById('btn-settings').click()");
  await sleep(500);
  if (await js("!document.getElementById('btn-full').closest('.setting').hidden || !!document.getElementById('btn-app-code')")) problems.push('Settings offers the full version or a code');
  await js("document.getElementById('btn-about').click()");
  await sleep(500);
  const line = await js("document.getElementById('about-partner')?.textContent || ''");
  const lang = await js('document.documentElement.lang');
  const words = {
    nl: NAME ? `Partnerversie voor ${NAME}: alle spellen zijn open.` : 'Partnerversie: alle spellen zijn open.',
    en: NAME ? `Partner edition for ${NAME}: every game is open.` : 'Partner edition: every game is open.',
    de: NAME ? `Partnerversion für ${NAME}: Alle Spiele sind offen.` : 'Partnerversion: Alle Spiele sind offen.',
  };
  if (line !== words[lang]) problems.push(`Over Bazibo (${lang}) says ${JSON.stringify(line)}, not ${JSON.stringify(words[lang])}`);
  const text = await js('document.body.innerText');
  for (const w of ['via Google Play', 'Aankoop herstellen', 'Voor ouders: kopen', 'Al een code', 'Restore purchase', 'Already have a code']) if (text.includes(w)) problems.push(`${JSON.stringify(w)} is on the page`);
  for (const e of errors) problems.push(`page error: ${String(e).slice(0, 160)}`);
  ws?.close();
  adb('forward', '--remove', 'tcp:9333');
}
