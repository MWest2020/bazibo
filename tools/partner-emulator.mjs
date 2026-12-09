#!/usr/bin/env node
// The partner APK on an Android emulator WITHOUT Google APIs (an AOSP "default" system image: no Google
// Play, no Google Play services, as on the partner's devices; docs/how-to/partner-apk.md).
//
//   node tools/partner-emulator.mjs --apk <apk> [--debug] [--partner-name <name>]
//
// Needs `adb` with one emulator (or device) attached. Always: install, start, and after a while the app
// still runs, with no crash and no complaint about Google Play, billing or Google services in its log.
// With --debug (the debuggable twin, tools/build-partner-apk.sh --debug: the same code, the debug key)
// it also drives the WebView over the Chrome DevTools protocol: the app gets ready, everything is open
// (the class partner-full; in every game's first screen no locked choice and no "Volledige versie"
// fold), Settings offers nothing to buy and no code, Over Bazibo names the partner, no buying words and
// no page error. Node 22 (its own fetch and WebSocket); no other dependency.
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (name, fallback = '') => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const APK = opt('--apk');
const DEBUG = args.includes('--debug');
const NAME = opt('--partner-name');
const PKG = 'work.westerweel.bazibo.partner';
const ACTIVITY = `${PKG}/work.westerweel.bazibo.MainActivity`;
if (!APK) {
  console.error('usage: node tools/partner-emulator.mjs --apk <apk> [--debug] [--partner-name <name>]');
  process.exit(2);
}

const problems = [];
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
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

if (p && DEBUG) await drive(p);
else await sleep(20000);

// still running, no crash, nothing about Google Play in its log
let alive = '';
try {
  alive = pid();
} catch {
  alive = '';
}
if (p && alive !== p) problems.push(`the app stopped (pid ${p}, now ${alive || 'none'})`);
const log = adb('logcat', '-d', '-v', 'brief');
const ours = log.split('\n').filter((l) => p && l.includes(`(${p.padStart(5)})`));
// a crash of our app (the line after FATAL EXCEPTION names the process), not of another one on the emulator
const lines = log.split('\n');
lines.forEach((l, i) => {
  if (/FATAL EXCEPTION/.test(l) && lines.slice(i, i + 3).some((n) => n.includes(`Process: ${PKG}`))) problems.push(`crash: ${lines.slice(i, i + 4).join(' | ').trim()}`);
});
for (const l of ours) if (/billing|vending|GooglePlay|com\.google\.android\.gms|GoogleApiAvailability|Firebase/i.test(l)) problems.push(`the app's log names Google Play: ${l.trim()}`);
console.log(`${ours.length} log lines of the app`);

if (problems.length) {
  console.error('The partner APK on the emulator is not OK (docs/how-to/partner-apk.md):');
  for (const x of [...new Set(problems)]) console.error(` - ${x}`);
  process.exit(1);
}
console.log(`partner APK OK on the emulator${DEBUG ? ' (every game opened, everything open)' : ' (started, kept running)'}`);

// ---------- the WebView, over the DevTools protocol (the debuggable twin only) ----------

async function drive(appPid) {
  let socket = '';
  for (let i = 0; i < 30 && !socket; i++) {
    socket = (adb('shell', 'cat', '/proc/net/unix').match(new RegExp(`@(webview_devtools_remote_${appPid})\\b`)) || [])[1] || '';
    if (!socket) await sleep(1000);
  }
  if (!socket) return problems.push('no WebView DevTools socket (is this the debuggable twin?)');
  adb('forward', 'tcp:9333', `localabstract:${socket}`);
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
  if (!target) return problems.push('no page in the WebView');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, bad) => {
    ws.onopen = ok;
    ws.onerror = bad;
  });
  let id = 0;
  const waiting = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) {
      waiting.get(m.id)(m);
      waiting.delete(m.id);
    } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) =>
    new Promise((ok) => {
      const n = ++id;
      waiting.set(n, ok);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const js = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`${expr}: ${r.result.exceptionDetails.text}`);
    return r.result?.result?.value;
  };
  const ready = async (what) => {
    for (let i = 0; i < 60; i++) {
      if (await js("document.documentElement.dataset.ready === '1'").catch(() => false)) return true;
      await sleep(500);
    }
    problems.push(`not ready: ${what}`);
    return false;
  };
  const reload = async (what) => {
    await js('location.reload()').catch(() => {});
    await sleep(800);
    return ready(what);
  };
  await send('Runtime.enable');
  if (!(await ready('the first start'))) return;
  if (!(await js("document.documentElement.classList.contains('partner-full')"))) problems.push('not the partner build (no class partner-full)');

  const ids = await js("[...document.querySelectorAll('#tile-groups .tile[data-game]')].filter((t) => t.offsetParent).map((t) => t.dataset.game)");
  if (!ids?.length) problems.push('no game tiles');
  let opened = 0;
  for (const gid of ids || []) {
    if (!(await reload(`before ${gid}`))) continue;
    await js(`document.getElementById('tile-${gid}').click()`);
    await sleep(900);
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
  ws.close();
  adb('forward', '--remove', 'tcp:9333');
}
