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
| Production | https://bazibo.nl/ and https://mwest2020.github.io/bazibo/ | only through the workflow **promote** |

## What happens on its own

- **A PR**: the `preview` job in `.github/workflows/ci.yml` puts the PR's `web/` on Cloudflare
  Pages (project `bazibo-accept`) under the PR's branch name, and writes the link in one comment
  on the PR, updated on every push. It does not wait for the tests.
- **A merge to `main`**: after `test`, `smoke` and `fastlane` pass, the `accept` job deploys `web/`
  to https://bazibo-accept.pages.dev and moves the branch `accept` to that commit. The branch
  `accept` is the record of what is on acceptance; never push to it by hand.
- **A PR merged or closed**: GitHub deletes its branch, and `.github/workflows/preview-cleanup.yml`
  deletes its preview deployments on Cloudflare Pages ([test links](test-links.md#after-a-merge)).
- **Nothing else.** GitHub Pages and bazibo.nl stay where the last promote put them.

The acceptance site and the previews are **test builds**: everything is unlocked for testers, with
a badge, and a Settings toggle locks it again ([test links](test-links.md)). `tools/stage-accept.sh`
replaces `js/test-build.js` with `tools/test-build.on.js` and marks the service worker's cache name
`-test`; production and the apps never get it (`tools/check-no-test-build.mjs`). Otherwise they
serve the same files with the same CSP. The script also adds three files for Cloudflare: a `robots.txt` that forbids crawling, an
`X-Robots-Tag: noindex` header, and `_redirects` rules that serve each `.html` page at its own
address (Cloudflare would otherwise redirect `/x/index.html` to `/x/`, and the service worker
cannot use a cached redirect). Each site is its own origin, so its saves, its offline cache and its
service worker never touch bazibo.nl's. There is no analytics on any of them. A code entered on
acceptance unlocks the copy, but only as if offline: the activation server at api.westerweel.work
accepts bazibo.nl and mwest2020.github.io only, so on acceptance the code is neither counted as a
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
refuses a commit that has not been on acceptance (not `accept` or older). It publishes that commit's
`web/` to GitHub Pages and moves the branch `production` to it; Plesk deploys `production` to
bazibo.nl (see below).

The same happens when a tag `web-v*` is pushed, then with the tagged commit (it must be on `main`):

```sh
git tag web-v2026.12.01 <commit> && git push origin web-v2026.12.01
```

## A game that waits for its "live"

Promote takes everything on `main` up to that commit. When Mark says "live" for some merged games
but not for one in between, that one is hidden with its release flag instead of reverted:
`RELEASE` in `web/js/release.js` (`verf: false` hid Verf mengen, #195, until Mark's "live" of 5 Dec
2026; now `'tekenen-tools': false` hides Tekenen's bucket and Gladde lijnen, #210). With the flag off the
game has no tile, cannot be opened (no route, no starred id in Mijn spelletjes) and its line on
Plannen / Roadmap (`<li data-release="verf" hidden>`) stays hidden; its code stays and its smoke
parts still play it (they turn the flag on with `?test`). A new part of a live game gets a flag
`<game>-<part>` that its code checks with `isOn()`, such as `'aankleden-print'` (Aankleden's Uit mijn
tekeningen, #206) and `'aankleden-friend'` (the dressed-up friend in other games, #207), both turned
on after Mark's "live" of 5 Dec 2026. On his "live", set the flag to `true` (one
line), `npm run stamp`, merge, and promote. (The Plannen / Roadmap line then shows by script; take its
`hidden` off later for readers without scripts.)

## Roll back

Run **promote** with an older commit in the field **sha** (the full SHA of a commit on `main`; the
summary of an earlier promote run shows the one it deployed):

```sh
gh workflow run promote.yml -R MWest2020/bazibo --ref main -f sha=<full sha>
```

Then fix the problem on `main` as usual; it goes to acceptance first again. A rollback goes
through this field, not through a tag: a `web-v*` tag runs the workflow file of the tagged commit,
and commits from before 1 Dec 2026 have none.

## bazibo.nl and Plesk

bazibo.nl is served from Yourhosting's Plesk, which pulls this repository when GitHub's push
webhook calls it (homelab runbook `docusaurus/docs/runbooks/bazibo-nl.md`). Plesk deploys **one
branch**. Until 1 Dec 2026 that was `main`, so every merge went live. The new setup needs it to be
`production`. That switch is a setting in the Plesk panel, issue #147:

- **Until the switch**, the webhook (hook id 709372838) is off (turned off just before this setup
  was merged), so bazibo.nl stays on the commit it had then, which the first promote also put on
  GitHub Pages. A promote then updates GitHub Pages only.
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

Never check bazibo.nl in a loop (its firewall bans our address); one request to see it changed is
enough, and GitHub Pages shows the same commit.

## Secrets and the token

The `preview` and `accept` jobs need the repository secrets `CLOUDFLARE_API_TOKEN` (Cloudflare
Pages: Edit on Mark's account) and `CLOUDFLARE_ACCOUNT_ID`. Without them both jobs skip (`preview`
with a notice, `accept` with a warning), `accept` does not move, and promote keeps deploying the last accepted commit (or one given
by hand). The token set on 1 Dec 2026 expires on 5 Dec 2026 unless Mark removes its TTL; a
replacement goes in with `gh secret set CLOUDFLARE_API_TOKEN -R MWest2020/bazibo`.

The Pages project `bazibo-accept` was made once with
`npx --yes -p node@22 -p wrangler@4.162.0 wrangler pages project create bazibo-accept --production-branch main --force`
(`--force` keeps it a Pages project; wrangler 4.16x otherwise tries to make a Worker).
