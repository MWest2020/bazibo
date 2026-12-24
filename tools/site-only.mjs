// The files under web/ that are for the website bazibo.nl only (tools/gen-site.mjs): the game pages,
// the teachers' pages, the language pages, their stylesheet and screenshots, and llms.txt. They are
//   - not in the service worker's ASSETS (players never download them for offline play; a visit
//     fetches them like any page), but they do count in its VERSION, so a changed page reaches a
//     visitor whose worker kept an older copy (tools/sw-version.mjs);
//   - not in the Android and iOS apps: after every `npx cap copy` / `cap sync` the npm hook
//     `capacitor:copy:after` (tools/strip-site-only.mjs) removes them from the app's copy of web/,
//     so the apps never carry them (their own files changed only by the hidden
//     data-web-only links and the stamp; nothing a player sees in the app changes).
// No page inside the app links to them, except through `data-web-only` (hidden in the app).
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE_ONLY = Object.freeze([
  'nl/spellen/',
  'en/games/',
  'nl/leerkrachten/',
  'en/teachers/',
  'img/site/',
  'css/site.css',
  'llms.txt',
  'llms-full.txt',
  // the language pages (Mark's mail of 17 Dec 2026): web/nl/ and web/en/ hold the app's own parents' pages too, so only
  // their index.html; de/, fr/, es/, cs/, sv/ and tr/ are the website's alone
  'nl/index.html',
  'en/index.html',
  'de/',
  'fr/',
  'es/',
  'cs/',
  'sv/',
  'tr/',
]);

/** Whether `path` (relative to web/, with forward slashes) is a website-only file. */
export const isSiteOnly = (path) => SITE_ONLY.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p));

// The files fetched only when asked for, never precached, per the release flag that brings them into the apps:
// Voorlezen's own voice (web/voorlezen/: an index per language and packs of sentences, about 32 MB in all;
// docs/reference/shell-ui.md#voorlezen). They are
//   - not in the service worker's ASSETS (a visitor fetches a language's index once Voorlezen is on, and a pack when
//     a speaker button needs it; the worker keeps what was fetched), but the indexes count in its VERSION (a pack's
//     name is its content, and the index names every pack), so a new voice reaches a visitor;
//   - in the apps only once their flag is true (tools/strip-site-only.mjs removes them before; the partner APK check,
//     tools/check-partner-apk.py, asks `appStrip` below through this file's command line).
export const ON_DEMAND = Object.freeze({ voorlezen: Object.freeze(['voorlezen/']) });

/** Whether `path` (relative to web/) is listed in `list`: an entry ending in / is a folder, any other one file. */
export const listed = (path, list) => list.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p));

/** Whether `path` (relative to web/) is fetched only on demand. */
export const isOnDemand = (path) => listed(path, Object.values(ON_DEMAND).flat());

/** What an app's copy of web/ leaves out with the flags `release`: the website-only files, and the files on demand of
 *  every flag that is not true. */
export const appStrip = (release) => [
  ...SITE_ONLY,
  ...Object.entries(ON_DEMAND)
    .filter(([flag]) => release[flag] !== true)
    .flatMap(([, paths]) => paths),
];

//   node tools/site-only.mjs --app-strip <web dir>   prints { siteOnly, appStrip } as JSON for that copy of web/,
//                                                    its flags read from its own js/release.js
if (process.argv[2] === '--app-strip' && process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(resolve(process.argv[1]))) {
  // the copy's release.js as a module whatever folder it lies in (it imports nothing)
  const src = readFileSync(resolve(process.argv[3] || 'web', 'js', 'release.js'), 'utf8');
  const { RELEASE } = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(src)}`);
  process.stdout.write(`${JSON.stringify({ siteOnly: SITE_ONLY, appStrip: appStrip(RELEASE) })}\n`);
}
