# Everyday changes

Generators, random play, `npm run stamp`, the merge driver for `web/sw.js` and the service worker's update handshake.

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

## Generators, random play and the stamp

Level changes go through
`tools/gen-levels.mjs`, not by hand-editing the JSON. The generators themselves live in
`web/games/<id>/generate.js` and serve both the tools and random play in the full version
(`web/js/random.js`); keep a tool's output byte for byte the same when you change one, and keep
`tests/random.test.js` green (200 seeds per tier). After changing anything under `web/`, run
`npm run stamp`: it writes a content hash into `VERSION` in `web/sw.js` so installed copies update.
`npm test` fails if you forget, or if a new file is missing from the service worker's `ASSETS`.

## The service worker

Once per clone, `tools/git-setup.sh`: a merge driver (`tools/merge-sw.mjs`, named in `.gitattributes`) merges
`web/sw.js` without its stamp, so merging main into a branch no longer conflicts on VERSION and HASHES
(only on real changes to the worker or its `ASSETS`); its post-merge hook restamps, commit that. GitHub and CI
merge it as plain text, and nothing about what ships changes.
A new version reaches returning visitors without a second reload: the worker caches past the HTTP
cache, takes over and, once activated, posts `bazibo-updated`; `main.js` reloads at a calm moment
only (the home screen with no card open; never in a game, Settings or a card, never while a code is
checked or waits to be), and a visible page too old to answer within 3 s is reloaded by the worker,
its `#unlock=` carried as `?unlock=` (`tests/sw.test.js`, smoke `sw_update`). Never await a reload
inside `activate`: the browser holds every fetch until it settles. Keep that handshake when you touch `sw.js`.
