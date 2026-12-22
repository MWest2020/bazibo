# Test Bazibo on the acceptance site and the PR previews

Since 5 Dec 2026 (Mark: "kunnen we de testbranches van bazibo unlocked leveren? ... maakt het
makkelijker voor testers") the test links come with everything unlocked. Testers need no code
and no purchase. Production (bazibo.nl, bazibo-prod.pages.dev) and the store apps stay locked as before.

## The links

| Link | What it shows |
| --- | --- |
| https://bazibo-accept.pages.dev | what is merged to `main`, after the tests pass: the next release |
| `https://<branch>.bazibo-accept.pages.dev` | one PR, updated on every push; the exact link is in the PR's comment "Preview of this PR" |
| https://preview.bazibo-accept.pages.dev | the separate preview: what is on accept, plus the flags in `tools/preview-flags.txt` (now Czech, Swedish and Turkish), for proofreaders; updated with every merge to `main` |

The separate preview (Mark, 21 Dec 2026: "Kun je die op aparte preview-url maken?") is for parts Mark wants to show
to someone before they go on accept: each flag listed in `tools/preview-flags.txt` is `false` in `web/js/release.js`
and becomes `'test'` only in the copy `tools/stage-accept.sh <dir> --preview` stages (and in the website pages it
writes into it), with its red mark. ci.yml's `accept` job deploys that copy to the Pages branch `preview` right after
accept; `preview-cleanup` never deletes it and no PR branch may take the alias. To try it locally:
`tools/stage-accept.sh /tmp/preview --preview && python3 -m http.server 8080 --directory /tmp/preview`
(on 127.0.0.1 the test build is on).

The acceptance copy and the PR previews also carry the **lab pages** from `tools/lab/`, technical try-outs for a design
that are never in `web/`, production or an app (`tools/check-no-test-build.mjs` fails a build that ships with `lab/`).
Now two: the Aanraaktest, https://bazibo-accept.pages.dev/lab/aanraken.html, which shows how many fingers the screen
follows at once ([designs of December 2026](../plans/designs-2026-12.md#the-aanraaktest-on-acceptance)), and the
Zandtest, https://bazibo-accept.pages.dev/lab/zand.html, falling sand poured with the fingers, with its frames per second
on screen ([the Zandtafel's speed](../plans/designs-2026-12.md#the-zandtest-falling-sand-speed)).

Open the link on a phone or tablet and play. Under the home screen and at the top of Settings a
dashed badge says **Testversie: alles ontgrendeld** (in English: **Test build: everything
unlocked**). Without that badge you are not on a test link.

## Testing the offer and the purchase

At the top of Settings, under **Testversie**, tap **Op slot** (Locked). Now the app behaves as
it does for a player without the full version: the locked levels sit in the "Volledige versie"
fold, a locked choice shows the offer, and Settings has "Meer over de volledige versie". The badge
then says "Testversie: op slot, om de aankoop te testen". Tap **Ontgrendeld** (Unlocked) to open
everything again. Reloading the page opens everything again too.

With the lock on, a code works as it does on bazibo.nl, except that the activation server does
not count devices from the acceptance site ([web-release.md](web-release.md)). The payment link is
the live Stripe link, so a test purchase costs a real euro.

## Keep the links to yourself

Anyone with the acceptance link can play the full version for free. That is the trade-off for
easy testing. It is kept small:

- the test copies are never indexed: `X-Robots-Tag: noindex, nofollow` on every response and a
  `robots.txt` that forbids crawling (`tools/stage-accept.sh`);
- the links are not on bazibo.nl, in the app, in the store listings or on social media. Do not post
  them anywhere public; send them to a tester directly.

## How production stays locked

- The flag is `web/js/test-build.js`, which says `export const TEST_BUILD = null;` in the
  repository. Only `tools/stage-accept.sh` replaces it, with `tools/test-build.on.js`, and only
  ci.yml's `preview` and `accept` jobs run that script. promote.yml uploads `web/` as it is, and
  Capacitor builds the apps from `web/` too. No address, setting or `?test` turns it on.
- The badge's words live only in `tools/test-build.on.js`, outside `web/`, so a build that ships
  does not even carry them.
- `tools/check-no-test-build.mjs` fails a build that carries the flag, its marker
  (`bazibo-test-build-unlocked`) or the badge. It runs in `npm test` (`tests/test-build.test.js`),
  as its own step in ci.yml (so on every commit that can reach acceptance and then promote), in the
  fastlane `android build` and `ios beta` lanes right after `cap sync`, and in ios.yml after
  `cap sync ios`. The same test stages the acceptance copy and checks that the guard catches it.
- As a second lock, `web/js/test-unlock.js` opens everything only on `bazibo-accept.pages.dev`,
  its previews and the smoke test's `127.0.0.1`, and never in the app: a test build that reached
  bazibo.nl by mistake would still be locked there.
- The smoke part `test-build` checks both sides in a real browser: `web/` has no badge and locked
  levels; the staged copy has the badge, open levels, and the toggle locks and unlocks.
- Release flags set to `'test'` (parts waiting for Mark's "live") are on in the test build only and
  off in production ([web release](web-release.md#on-acceptance-not-in-production-test)). The same
  guard fails a build that ships where one of them could be on.

## After a merge

- GitHub deletes the PR's branch ("Automatically delete head branches" is on, and
  `gh pr merge --delete-branch` does it too).
- The workflow `preview-cleanup` deletes the branch's preview deployments on Cloudflare Pages, and
  with them its `<branch>.bazibo-accept.pages.dev` alias, when a PR is merged or closed. It never
  touches the acceptance site itself (branch `main`), the separate preview (branch `preview`) or the Instagram image hosts (`ig-*`). Run it
  by hand (Actions > preview-cleanup > Run workflow) with an empty branch to sweep the previews of
  every branch that has no open PR, for example after a preview that was still deploying when its
  PR closed.
