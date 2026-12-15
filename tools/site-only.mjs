// The files under web/ that are for the website bazibo.nl only (tools/gen-site.mjs): the game pages,
// the teachers' pages, their stylesheet and screenshots, and llms.txt. They are
//   - not in the service worker's ASSETS (players never download them for offline play; a visit
//     fetches them like any page), but they do count in its VERSION, so a changed page reaches a
//     visitor whose worker kept an older copy (tools/sw-version.mjs);
//   - not in the Android and iOS apps: after every `npx cap copy` / `cap sync` the npm hook
//     `capacitor:copy:after` (tools/strip-site-only.mjs) removes them from the app's copy of web/,
//     so the apps never carry them (their own files changed only by the hidden
//     data-web-only links and the stamp; nothing a player sees in the app changes).
// No page inside the app links to them, except through `data-web-only` (hidden in the app).
export const SITE_ONLY = Object.freeze([
  'nl/spellen/',
  'en/games/',
  'nl/leerkrachten/',
  'en/teachers/',
  'img/site/',
  'css/site.css',
  'llms.txt',
  'llms-full.txt',
]);

/** Whether `path` (relative to web/, with forward slashes) is a website-only file. */
export const isSiteOnly = (path) => SITE_ONLY.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p));

// The files fetched only when asked for, never precached: Voorlezen's own voice (web/voorlezen/: an index per
// language and packs of sentences, about 35 MB in all; docs/reference/shell-ui.md#voorlezen). They are
//   - not in the service worker's ASSETS (a visitor fetches a language's index once Voorlezen is on, and a pack when
//     a speaker button needs it; the worker keeps what was fetched), but the indexes count in its VERSION (a pack's
//     name is its content, and the index names every pack), so a new voice reaches a visitor;
//   - in the apps only once the flag 'voorlezen' is true (tools/strip-site-only.mjs removes them before).
export const ON_DEMAND = Object.freeze(['voorlezen/']);

/** Whether `path` (relative to web/) is fetched only on demand. */
export const isOnDemand = (path) => ON_DEMAND.some((p) => path.startsWith(p));
