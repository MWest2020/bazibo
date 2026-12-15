# Release the website: accept first, production on Mark's word

Since 1 Dec 2026 (Mark, after Treintje's walls in #137 went live with puzzles that could not be
solved: "we moeten dan toch beter gaan testen of op een bazibo.accept deployen") a merge to `main`
no longer goes live. It goes to the acceptance site. Production changes only when Mark says so. Nothing
technical stops another workflow run: the rule is that promote runs only after his "live".
The store apps are released separately ([release.md](../release.md)).

| Site | Address | Changes when |
| --- | --- | --- |
| PR preview | `https://<branch>.bazibo-accept.pages.dev` (the branch name lowercased, `/` and other signs as `-`; the comment on the PR has the exact link) | every push to a PR |
| Acceptance | https://bazibo-accept.pages.dev | every merge to `main`, after the tests pass |
| Production | https://bazibo.nl/ (Plesk, the branch `production`) and its mirror https://bazibo-prod.pages.dev (Cloudflare Pages, noindex) | only through the workflow **promote** |
| Old address | https://mwest2020.github.io/bazibo/ only redirects to bazibo.nl ([below](#github-pages-only-a-redirect)) | only through the workflow **pages-redirect** |

## What happens on its own

- **A PR**: the `preview` job in `.github/workflows/ci.yml` puts the PR's `web/` on Cloudflare
  Pages (project `bazibo-accept`) under the PR's branch name, and writes the link in one comment
  on the PR, updated on every push. It does not wait for the tests.
- **A merge to `main`**: after `test`, `smoke` and `fastlane` pass, the `accept` job deploys `web/`
  to https://bazibo-accept.pages.dev and moves the branch `accept` to that commit. The branch
  `accept` is the record of what is on acceptance; never push to it by hand.
- **A PR merged or closed**: GitHub deletes its branch, and `.github/workflows/preview-cleanup.yml`
  deletes its preview deployments on Cloudflare Pages ([test links](test-links.md#after-a-merge)).
- **Nothing else.** bazibo.nl and bazibo-prod.pages.dev stay where the last promote put them.

The acceptance site and the previews are **test builds**: everything is unlocked for testers, with
a badge, and a Settings toggle locks it again ([test links](test-links.md)). `tools/stage-accept.sh`
replaces `js/test-build.js` with `tools/test-build.on.js`, writes the worker's per-file hashes for it (`tools/stamp-sw.mjs --hashes`) and marks the service worker's cache name
`-test`; production and the apps never get it (`tools/check-no-test-build.mjs`). Otherwise they
serve the same files with the same CSP. The script also adds three files for Cloudflare: a `robots.txt` that forbids crawling, an
`X-Robots-Tag: noindex` header, and `_redirects` rules that serve each `.html` page at its own
address (Cloudflare would otherwise redirect `/x/index.html` to `/x/`, and the service worker
cannot use a cached redirect). Each site is its own origin, so its saves, its offline cache and its
service worker never touch bazibo.nl's. There is no analytics on any of them. A code entered on
acceptance unlocks the copy, but only as if offline: the activation server at api.westerweel.work
accepts bazibo.nl (and, from before, mwest2020.github.io) only, so on acceptance (and on the
bazibo-prod.pages.dev mirror) the code is neither counted as a
device nor checked against the server's revocations. Testing activation itself needs
`https://bazibo-accept.pages.dev` in the issuer's `NETNL_BAZIBO_ALLOWED_ORIGINS` (homelab).

## Promote to production (Mark approves)

Mark looks at https://bazibo-accept.pages.dev on his phone and says "live" by mail or ping. Then
the coordinator (or Mark himself) runs:

1. Open https://github.com/MWest2020/bazibo/actions/workflows/promote.yml
2. Click **Run workflow** (top right of the list of runs).
3. Leave **Use workflow from** on `main` and leave the field **sha** empty.
4. Click the green **Run workflow** button.
5. Wait for the run to turn green (about two minutes). Its summary shows the commit and the list of
   changes since the previous promote.

From a terminal, steps 1 to 4 are one command:

```sh
gh workflow run promote.yml -R MWest2020/bazibo --ref main
```

The run promotes the commit the branch `accept` points at, which is exactly what is on
https://bazibo-accept.pages.dev, even if `main` has moved on since. (Right after a merge, wait
until the `accept` job of that merge is green: until then acceptance and `accept` still show the
commit before it.) The `accept` job never moves acceptance back to an older commit, and promote
refuses a commit that has not been on acceptance (not `accept` or older). It moves the branch
`production` to that commit, which Plesk deploys to bazibo.nl (see below), and then publishes its
`web/` to the Cloudflare Pages project `bazibo-prod` and checks that https://bazibo-prod.pages.dev
serves that build (its service worker's `VERSION`) with `X-Robots-Tag: noindex`
([below](#cloudflare-pages-bazibo-prod)). It never deploys to GitHub Pages.

The same happens when a tag `web-v*` is pushed, then with the tagged commit (it must be on `main`):

```sh
git tag web-v2026.12.01 <commit> && git push origin web-v2026.12.01
```

## After a promote: the automatic check

Mark, 7 Dec 2026: "Ik wil altijd de zekerheid hebben dat als we iets deployen, het goed komt. Als
ik de human in de loop moet zijn met incognito-browsers, goed, maar liefst geautomatiseerd." Mark
stays the gate (his "live" before a promote); `.github/workflows/verify-production.yml` is the net
under it. It starts by itself when a promote run is green (a kill and a rollback are promote runs too):

1. `tools/prod-facts.mjs` reads what production should be from the commit on the branch
   `production`: the service worker's cache name and the games a player sees (flags off and `'test'`
   left out). A kill rehearsal (dry run) deploys nothing and is not checked.
2. After a minute (Plesk pulls a little later), `tools/verify-production.py` checks bazibo.nl, and
   the Cloudflare Pages mirror `bazibo-prod.pages.dev` when the promote that ran deploys it (a failure
   there is reported, never a reason to roll bazibo.nl back): `sw.js` has that cache name (at most
   four requests, a minute apart: never a loop on bazibo.nl), and in a
   fresh browser profile, like an incognito window, the home screen gets ready with exactly that
   many tiles, three games open from their tile, no page error, no CSP violation. On the mirror the
   service worker is let in and must be active with its cache under that name; on bazibo.nl it is
   blocked (its host bans an address that sends many requests). A crash of the check itself (not a
   failed check) is reported, never rolled back.
3. When that fails it first opens an issue labelled `waiting-on-mark` and `auto-rollback` (it
   reaches Mark's daily digest), then **promotes the previous production back** (the newest `prod/*`
   tag that is not the current commit, through promote.yml with `sha=`) when the check failed (exit 3;
   a crash exits 1 and is only reported), unless production moved on
   to a newer promote meanwhile. The decision is `decide()` in `tools/prod-facts.mjs`;
   `tests/verify-production.test.js` runs that step in bash with a stand-in `gh`. While that issue is
   open there is no second automatic rollback (the rollback's own check only reports). After a kill
   it only reports: rolling a kill back would turn the flag on again.

By hand (Actions › verify-production › Run workflow) it checks production now; it rolls back only
with **rollback** ticked. The browser part is rehearsed by the smoke part `verify-prod` on
127.0.0.1 with a deliberately broken copy, never on production. promote.yml itself is unchanged.

### Cloudflare injects a script

Bazibo promises no tracking, no ads and no network calls, so its CSP (`script-src 'self'`) blocks
any script from elsewhere, and the check fails on the violation. When the violation is on
`static.cloudflareinsights.com` the check says so by name: **Cloudflare injected its Web Analytics
beacon** into the page. Switch it off in Cloudflare; never allow it in the CSP.

What happened on 8 Dec 2026: when the zone `bazibo.nl` was activated (4 Dec), Cloudflare created a
Web Analytics site for it by itself, with automatic setup for every host and path, for visitors
outside the EU only ("lite"). The zone's RUM setting still read `off` and the site was not in the
site list, so nothing showed it; a check from the Netherlands never saw the beacon. Once the apex
was proxied to Pages (7 Dec), the first check on a US runner after a promote saw it and rolled back.
It was switched off through the API:

```sh
# zone: Web Analytics off (this also shows the site_tag of a site that was hidden)
curl -s -X PATCH -H "$H" -H 'Content-Type: application/json' "$API/zones/$ZONE/settings/rum" -d '{"value":"off"}'
# the site itself: no automatic setup
curl -s -X PUT -H "$H" -H 'Content-Type: application/json' "$API/accounts/$ACCOUNT/rum/site_info/$SITE_TAG" \
  -d '{"auto_install":false,"enabled":false,"zone_tag":"'$ZONE'"}'
```

In the dashboard: the zone › Analytics & Logs › Web Analytics › Manage site › *Disable*. Prove it
from outside the EU (a GitHub runner: `curl` the page with a browser user agent and look for
`cloudflareinsights`); a check from the Netherlands proves nothing here.

## A game that waits for its "live"

Promote takes everything on `main` up to that commit. When Mark says "live" for some merged games
but not for one in between, that one is hidden with its release flag instead of reverted:
`RELEASE` in `web/js/release.js` (`verf: false` hid Verf mengen, #195, until Mark's "live" of 5 Dec
2026). With the flag off the
game has no tile, cannot be opened (no route) and its line on
Plannen / Roadmap (`<li data-release="verf" hidden>`) stays hidden; its code stays and its smoke
parts still play it (they turn the flag on with `?test`). A new part of a live game gets a flag
`<game>-<part>` that its code checks with `isOn()`, such as `'aankleden-print'` (Aankleden's Uit mijn
tekeningen, #206) and `'aankleden-friend'` (the dressed-up friend in other games, #207), both turned
on after Mark's "live" of 5 Dec 2026. On his "live", set the flag to `true` (one
line), `npm run stamp`, merge, and promote. (The Plannen / Roadmap line then shows by script; take its
`hidden` off later for readers without scripts.)

### On acceptance, not in production: `'test'`

Mark, 6 Dec 2026: "ik zeg niets live voor ik niets ervan zie op de accept pages". A flag set to
`'test'` instead of `false` is **on** on https://bazibo-accept.pages.dev and every PR preview, and
**off** everywhere players are (bazibo.nl, GitHub Pages, the apps), so Mark can check a part on
acceptance before he says "live". It hangs on the test build (#209): main.js works out `TEST_ON`
(the test build's file, put in by `tools/stage-accept.sh` for the acceptance copy only, on the
acceptance host, never in the app) and resolves the flags with `resolveFlags(RELEASE, TEST_ON)`
before anything reads them. Without that, `released()` and `isOn()` read `'test'` as off.

Now `'test'`: Kleurplaten's Van een foto (`kleuren-foto`, parked, #248), Settings › Voor ouders › Instagram
(`ouders-instagram`, until the account's GoFundMe link is gone, #289), Mijn spelletjes (`home-mijn-spelletjes`, Mark's mail of 14 Dec 2026), Settings › Voor ouders › Onderdelen op het beginscherm (`ouders-secties`, the same mail), with Alleen gratis spellen (`ouders-gratis`, #407), Settings › Voor ouders › Speeltijd (`ouders-speeltijd`, #417), Settings › Voor ouders › Voorlezen (`voorlezen`, Ipse de Bruggen's request, 15 Dec 2026), and the website's line that the iOS app
takes a code (`app-code-ios-site`, waiting for Apple's approval of 1.19.2; `app-code-tellen` and `app-code-ios`
are `true` since the store forms were filled in).
The full list with every flag's state: [release flags](../reference/release-flags.md). On his "live": `true`, as above. (A whole game set to
`'test'` would have its tile on acceptance, but its line on Plannen / Roadmap stays hidden there too:
those pages read `RELEASE` without the test build.)

Guards: `tests/release.test.js` (`released()` is false for every `'test'` flag without `TEST_ON`,
in every form; the shipped `test-build.js` is null), `tools/check-no-test-build.mjs` (`checkFlags`:
it imports a build's own `release.js`, `test-build.js` and `test-unlock.js` and fails when any
`'test'` flag could be on, on any host). ci.yml runs it on `web/` exactly as git has it, which is
the tree promote publishes (step "the promote artifact has no TEST_ON"). The kill job checks
production's `web/` the same way. The smoke part `test-build` checks Tekenen's tools in a real browser:
off in `web/`, on in the staged acceptance copy. The kill switch writes `false` over `'test'` like
over `true`. A `kill/<flag>` tag does not stop a promote of a commit where that flag is `'test'`,
because `'test'` is off in production.

## Kill a flag

Something live is broken and has a release flag (`RELEASE` in `web/js/release.js`: a game id, or a
part such as `tekenen-tools` or `aankleden-friend`)? Switch it off in production in about five
minutes, without waiting for the smoke test (Mark, 6 Dec 2026: "voortaan een rollback kunnen
uitvoeren is essentieel"):

```sh
gh workflow run promote.yml -R MWest2020/bazibo --ref main -f kill=<flag>
gh run watch -R MWest2020/bazibo "$(gh run list -R MWest2020/bazibo -w promote -L 1 --json databaseId --jq '.[0].databaseId')"
```

Or in the browser: Actions › promote › Run workflow, fill in **kill** with the flag, and leave the
rest empty.

What it does (the `kill` job in `.github/workflows/promote.yml`):

1. It takes the commit production runs now (the branch `production`), not `main` or acceptance.
2. `tools/kill-flag.mjs` sets that one flag to `false` (an existing line changed, or a line added),
   and puts `hidden` on a game's line on Plannen / Roadmap. Kill only: it never writes `true`, refuses
   a name that is no flag or game of that commit, and checks afterwards with the module itself that
   only this flag changed. Then `npm run stamp`, and the job fails if anything else changed than
   `release.js`, `sw.js`, Plannen / Roadmap and the pages the stamp writes from the flags
   (`tools/gen-site.mjs`): the website's game and teachers' pages and `llms.txt` / `llms-full.txt`
   (website only, `tools/site-only.mjs`), and `sitemap.xml` (the one of them players also precache).
   A killed game's own pages are removed and the others lose their links to it; a killed part such as
   `kwartet-tien` changes its game's page back. A new, untracked file is refused. Allowed since
   10 Dec 2026: before, a kill of a game, or of a part whose text the website pages carry, stopped
   here (review of #325).
3. That commit's own unit tests (`npm test`), `check-no-test-build`, and `tools/kill-check.py`: the
   home screen starts in a phone-sized Chromium under the real CSP in Dutch and English, with no page
   error, and a killed game has no tile. Every tile is drawn through `tileArt()` in `main.js`, so
   any game can go.
4. The commit `kill: <flag> off in production (promote run <id>)` goes on top of production: first
   the branch `production` (a fast-forward, so Plesk follows it as usual) with its tags `prod/<time>`
   and `kill/<flag>` in one atomic push, then Cloudflare Pages (`bazibo-prod`). If a job after the kill job fails, use
   **Re-run failed jobs** on that run: the commit waits on the branch `kill-run/<run id>`, which goes
   once production has it.

A name that is no flag in `RELEASE`, no game, and no flag the code checks with `isOn('<flag>')` is
refused, so a typo (`tekenen-tool`) never deploys a change that does nothing.

Switching off a whole game needs a production with this kill switch (from 6 Dec 2026: before it,
most tiles could not be missing, and the unit tests or the browser start stop the kill). It refuses when production is a commit from before the release flags (before 4 Dec 2026, such as
`08fd60e`): roll back instead. A flag that is already off deploys nothing. A rehearsal that deploys
nothing: add `-f dry_run=true` (its web/ is kept as the artifact `kill-rehearsal-web`; when
production has no flags it rehearses on acceptance).

### After a kill

The flag is off only in production. Land the same on `main` (set it to `false` in
`web/js/release.js`, `npm run stamp`, a PR), so acceptance and the next promote have it off too.
Each kill leaves a tag `kill/<flag>`. While it is there, every promote (a rollback too) **refuses**
a commit that turns that flag on again, or may (a part flag the commit does not hold: the part may
be there without a flag). When Mark says it may come back (fixed, tested, "live"), promote with
that flag in **reenable**. The tag goes only with a commit whose `RELEASE` has the flag `true` (a
rollback to a commit without the flag keeps it, so the next promote is still checked):

```sh
gh workflow run promote.yml -R MWest2020/bazibo --ref main -f reenable=<flag>
```

## Roll back

A rollback is promote with the commit production had before:

```sh
gh workflow run promote.yml -R MWest2020/bazibo --ref main -f sha=<full sha>
```

**Which commit:** every deploy (promote, kill, rollback) tags the commit `prod/<UTC time>`, and the
summary of each promote run lists the last ones. From a terminal:

```sh
git fetch -q origin 'refs/tags/prod/*:refs/tags/prod/*'
git for-each-ref --sort=-refname --count=5 refs/tags/prod/ --format='%(refname:short) %(objectname) %(subject)'
```

The second line is the production before the current one. Promote accepts a commit on `main`
that has been on acceptance, or any commit with a `prod/*` tag (a kill commit is not on `main`).
A kill that is still in effect (a `kill/<flag>` tag) is checked as above: a rollback to a commit
that turns a killed flag on again needs `reenable`. (Before 6 Dec 2026 there were no tags: the summary of an earlier
promote run, Actions › promote, shows the commit it deployed.)

**Progress is safe:** older code keeps what it does not know in the save (games, settings,
fields, garden things, outfits; [save data](../reference/save-data.md#going-back-to-an-older-version-rollback)),
so a rollback wipes nothing, and going forward again brings it all back.

Then fix the problem on `main` as usual; it goes to acceptance first again. A rollback goes
through this field, not through a tag: a `web-v*` tag runs the workflow file of the tagged commit,
and commits from before 1 Dec 2026 have none.

## bazibo.nl and Plesk

bazibo.nl is served from Yourhosting's Plesk, which pulls this repository when GitHub's push
webhook calls it (homelab runbook `docusaurus/docs/runbooks/bazibo-nl.md`). Plesk deploys **one
branch**. Until 1 Dec 2026 that was `main`, so every merge went live. The new setup needs it to be
`production`. That switch is a setting in the Plesk panel, issue #147:

- **Until the switch**, the webhook (hook id 709372838) is off (turned off just before this setup
  was merged), so bazibo.nl stays on the commit it had then. A promote then updates `production`
  and bazibo-prod.pages.dev only.
- **The switch** needs the branch `production` to exist, so the first promote comes first. Plesk
  then deploys `production` right away (or after its pull button).
- **After the switch**, turn the webhook on again. When `production` already points at the commit
  on acceptance, a promote pushes nothing and GitHub calls no webhook, so make Plesk pull once by
  redelivering the latest push delivery (or with the pull button in Plesk):

  ```sh
  gh api -X PATCH repos/MWest2020/bazibo/hooks/709372838 -F active=true
  id=$(gh api repos/MWest2020/bazibo/hooks/709372838/deliveries --jq '[.[] | select(.event=="push")][0].id')
  gh api -X POST repos/MWest2020/bazibo/hooks/709372838/deliveries/$id/attempts
  ```

  From then on a push to any other branch makes Plesk pull, but it deploys only `production`. A
  rollback force-moves `production` backwards; check once, the first time, that Plesk follows it.

### The service worker and the server

Mark, 6 Dec 2026: bazibo.nl answered his own address with 403. Static files there come back
`cf-cache-status: DYNAMIC` (Cloudflare passes every request to the Plesk origin), and the service
worker then fetched all of its ~390 files at once, past every cache, on every install and update:
a burst that the host's firewall or rate limit (fail2ban, ModSecurity) can take for an attack, for
real visitors too. Since 7 Dec 2026 `web/sw.js` fills its cache gently (`precache`):

- at most 6 requests at a time (`BATCH`);
- `npm run stamp` writes a hash of every file into `web/sw.js` (`HASHES`, beside `VERSION`); a file
  with the same bytes in the old version's cache is copied, not fetched, so an update fetches only
  what changed, and an install that stopped half way goes on where it was;
- the browser's HTTP cache may answer first, but only bytes that match `HASHES` count: a stale copy
  is fetched again past that cache (`cache: 'reload'`), so one cache never mixes two versions. Only
  a page (`.html`, `./`) the server sends changed twice (a CDN that rewrites a page) is kept as it
  comes; a script, style or picture with other bytes (an old deploy, a Wi-Fi login page) is a failure;
- a failure (403, 429, 5xx, no network, a broken-off body, other bytes) pauses every request (1.5 s,
  then 3 and 6 s for that file; a request waits until no pause holds); after four failures of one
  file, or twelve in all, the install stops without starting more requests. The old version keeps
  running and the browser tries again on a later visit.

`tests/sw.test.js` measures it with a fake network: at most 6 requests at once, one per file on a
first install, only the changed files on an update, no request inside a pause (a virtual clock),
and no more than 18 requests to a server that refuses. Caching the static files at Cloudflare's edge, which would keep these requests off Plesk
entirely, is a separate decision for Mark (a `waiting-on-mark` issue).

Never check bazibo.nl in a loop (its firewall bans our address); one request to see it changed is
enough, and https://bazibo-prod.pages.dev shows the same commit (its `sw.js` has the same `VERSION`).

## Cloudflare Pages: bazibo-prod

Mark, 6 Dec 2026: "dus enkel cloudflare". Production is built for Cloudflare Pages as well as
Plesk, so bazibo.nl can move there without GitHub Pages and without Plesk:

- The Pages project `bazibo-prod` (production branch `production`, made on 7 Dec 2026 with
  `npx --yes -p node@22 -p wrangler@4.162.0 wrangler pages project create bazibo-prod --production-branch production --force`)
  gets every promote, kill and rollback from the `cloudflare` job of `promote.yml`, after the branch
  `production` has moved. The job checks out the promoted commit beside the workflow's own and stages
  it with this workflow's `tools/stage-prod.sh` (so a rollback to a commit from before the script
  works too): `web/` unchanged, never the test build (`check-no-test-build`), plus `_redirects` (every
  `.html` page at its own address, as on acceptance, `tools/cf-redirects.sh`) and `_headers` with
  `X-Robots-Tag: noindex` for the `*.pages.dev` addresses only. A custom domain added later
  (bazibo.nl) gets no noindex; `robots.txt` is production's own. `_headers` also carries, on every
  address, the security headers Plesk sends for bazibo.nl (read 7 Dec 2026): HSTS, `nosniff`,
  `X-Frame-Options: DENY`, the Referrer-Policy, the Permissions-Policy (camera and microphone for
  the page itself) and a `Content-Security-Policy` header that is `index.html`'s meta CSP plus
  `frame-ancestors 'none'`, so moving bazibo.nl here changes none of them.
- If the job fails after `production` moved, bazibo.nl (Plesk) already has the new commit: use
  **Re-run failed jobs** on the run.
- **Not yet:** bazibo.nl itself still points at Plesk. Moving it is a DNS change done at night, with
  a rollback ready, on Mark's "ja": the steps are in the issue "bazibo.nl web van Plesk naar
  Cloudflare Pages?" (label `waiting-on-mark`). Mail stays on Plesk / yourfilter.

## GitHub Pages: only a redirect

GitHub's terms do not allow Pages as free hosting for a site that is mainly about selling something,
and Bazibo sells its full version (Mark, 6 Dec 2026: "niet dat we terms en conditions schenden").
Since 7 Dec 2026 https://mwest2020.github.io/bazibo/ serves only `tools/gh-pages-redirect/`:

- `index.html` and `404.html` (the same page; GitHub Pages answers every unknown path with
  `404.html`) load `go.js`, which sends the visitor to the same path, query and fragment on
  https://bazibo.nl, so old links, bookmarks and a mail's `#unlock=` link keep working. A web code
  that was bought on the old copy is kept in that browser's save, which bazibo.nl cannot read (another
  origin), so `go.js` carries it along as `#unlock=<code>`, exactly like the mail's link (one more
  device of the code's ten). Progress (stars, drawings) stays behind in that browser.
  Without JavaScript a `<meta refresh>` goes to https://bazibo.nl/. Both pages are noindex with
  bazibo.nl as canonical.
- `sw.js` replaces the game's service worker for a browser that installed the old copy: it deletes
  Bazibo's caches (names starting with `bubbels`; the origin is shared with other projects), unregisters
  itself and reloads the open pages, which then get the redirect.

Only `.github/workflows/pages-redirect.yml` deploys to GitHub Pages, by hand (Actions ›
pages-redirect › Run workflow) after a change to that folder. `tests/no-gh-pages.test.js` fails when
any workflow uploads anything else to Pages, pushes a `gh-pages` branch, when `promote.yml` loses
its Cloudflare deploy, or when anything for players (web/, store/, fastlane/, the apps) names
`github.io`. Switching GitHub Pages off entirely would break every old link (no redirect is possible
without it), so it stays on with only this page.

## Secrets and the token

The `preview` and `accept` jobs (and promote's `cloudflare` job) need the repository secrets `CLOUDFLARE_API_TOKEN` (Cloudflare
Pages: Edit on Mark's account) and `CLOUDFLARE_ACCOUNT_ID`. Without them both jobs skip (`preview`
with a notice, `accept` with a warning), `accept` does not move, and promote keeps deploying the last accepted commit (or one given
by hand); promote's `cloudflare` job fails without them (after `production` moved). The token set on 1 Dec 2026 expires on 5 Dec 2026 unless Mark removes its TTL; a
replacement goes in with `gh secret set CLOUDFLARE_API_TOKEN -R MWest2020/bazibo`.

The Pages project `bazibo-accept` was made once with
`npx --yes -p node@22 -p wrangler@4.162.0 wrangler pages project create bazibo-accept --production-branch main --force`
(`--force` keeps it a Pages project; wrangler 4.16x otherwise tries to make a Worker).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**Release and CI:** `.github/workflows/ci.yml` runs `npm test`, the completability check
(`node tools/check-completability.mjs`), the Playwright smoke test and a fastlane check on every push
and PR, puts a preview of every PR on `<branch>.bazibo-accept.pages.dev` (a comment on the PR links
it), and after the tests on `main` deploys `web/` to the acceptance site https://bazibo-accept.pages.dev.
Both are **test builds** (Mark, 5 Dec 2026: everything unlocked for testers, with a badge
"Testversie: alles ontgrendeld" under the home screen and in Settings, and a Settings toggle that
locks it again to test the offer): `tools/stage-accept.sh` swaps `web/js/test-build.js` (`TEST_BUILD
= null`, what every build that ships carries) for `tools/test-build.on.js`, and `web/js/test-unlock.js`
opens it only on the acceptance hosts and never in the app. Production and the store apps never get
it: `tools/check-no-test-build.mjs` runs in `npm test`, in ci.yml, in the fastlane build lanes and in
ios.yml after `cap sync`. Never stage it anywhere else, never make it settable by an address or a
setting ([test links](test-links.md)). After a merge the branch is deleted (repo setting)
and `preview-cleanup.yml` deletes its Cloudflare preview deployments.
Production (bazibo.nl through the branch `production` and Plesk, and the Cloudflare Pages project
`bazibo-prod`) only through `.github/workflows/promote.yml` on Mark's word
([web release](web-release.md)). Store releases go through the lanes in
`fastlane/Fastfile` (table in `docs/release.md`, section 6); store texts and images stay in
`store/`, `tools/store-to-fastlane.mjs` converts them and `npm test` checks the store limits.
Push over SSH (`git@github.com:MWest2020/bazibo.git`): the gh token cannot push workflow files.
