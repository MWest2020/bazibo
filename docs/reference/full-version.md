# Full version

Every game has a free part (Bubbels: levels 1-10, declared in `web/games/bubbels/meta.js`). One
purchase opens everything in every game:

- **in the Android and iOS apps**: the non-consumable in-app product `unlock_all`, through
  Google Play (€ 1,00) or the App Store (€ 0,99, Apple's nearest price point; docs/how-to/ios.md);
- **on the website** (bazibo.nl and its Cloudflare mirror bazibo-prod.pages.dev): a signed code bought through Buy Me a
  Coffee (€1), Mark's decision of 27 Nov 2026 ("ik heb een gebruiker die vraagt of ik in de browser
  kan unlocken. dat via een code doen en buy me a coffee? … ook 1 euro"; "ja, bouw maar"). Never an
  external payment link, a price for the code or a way to buy it inside the app: Google Play's
  Payments policy forbids leading users to another way to pay for digital goods in the app;
- **a code a parent already has, in the Android app** (Mark, 3 Dec 2026; the iOS app too with the
  release flag `'app-code-ios'`, #163, from 1.19.2): entered behind the gate,
  checked offline, next to the Play purchase, and counted like on the website behind the release flag
  `'app-code-tellen'` (#174, Mark 10 Dec 2026). Both flags `true` from the store version 1.19.2 (Mark,
  13 Dec 2026: "bouw maar alvast in"; merged after his "ingevuld" for the store forms). See [the code in the Android app](#the-code-in-the-android-app).
- **built in, in the partner APK** (Mark, 9 Dec 2026: "die partner versie heeft alles"): the
  partner flavour for a hardware partner's devices without Google Play opens everything from the
  first start, with no offer, code or store (`fullBuiltIn` in `web/js/unlock.js`, only with the
  partner flavour's `js/partner-build.js` and only in the Android app). See
  [the partner APK](../how-to/partner-apk.md).

`web/js/unlock.js` keeps the state for both (`createUnlock`, one `owned` flag that every game
listens to). It becomes "owned" only when the store says so (`web/js/billing-native.js`, the
open-source `cordova-plugin-purchase`, no receipt server; the last answer is cached so a bought
game keeps working offline) or when a code's signature checks out (`web/js/unlock-code.js`). The
offer appears at the end of a free part and in Settings. Buying, restoring and entering a code sit
behind the parental gate (`web/js/parental-gate.js`): a multiplication written in words (Dutch or
English), with a typed answer.

## The web code on the website

Which adapter `main.js` builds decides everything: `createNativeBilling()` in the app
(`isNativeApp()`), `createCodeBilling()` only when `webCodeAllowed(window)` (not the app: no
Capacitor bridge, not `https://localhost`, not `capacitor://`, the same test as the store links),
otherwise nothing (`noBilling`). Every piece of the code's UI hangs on `unlock.kind === 'code'`,
so in the app none of it exists. `tests/unlock-code.test.js` and the smoke part `unlock`
(`web_unlock_native`: a stand-in app) check that.

**The flow.** The child's offer card on the website still says only OK; under it a small
"Voor ouders: volledige versie (€1)" opens the parental gate, then a card that first says how it
works in four numbered steps ("Zo werkt het: 1) Tik op 'Naar betalen': je gaat naar Stripe.
2) Betaal €1 via Stripe (bijvoorbeeld iDEAL of kaart) en vul je e-mailadres in. 3) Na het betalen zie je je code
meteen op het scherm. Je krijgt hem ook per mail. 4) Tik daar op 'Ontgrendel
Bazibo' of op de link in de mail, of kies hier 'Ik heb al een code'."; Mark: "als de flow maar duidelijk
is"), with one line under the steps that says where the code works (`code.where`, Mark 3 Dec 2026,
after a buyer could not use it in the Android app: "De code werkt in elke recente browser van je gezin (tot
10 apparaten) en in de Android-app vanaf versie 1.17, niet in de iPhone- en iPad-app."), then "Naar betalen (€1)" (`PAY_URL` in `unlock-code.js`, opened in a new tab with `opener`
cut, never fetched), "Ik heb al een code" (paste the code, or "Scan de QR-code", which opens the
transfer screen's scanner; it hands a code to the unlock instead of reading it as progress) and
"Later". The price shown is `WEB_PRICE` (one constant, passed to every string as `{price}`). Settings has a lasting way in too: "Voor ouders: ik heb een code" (`#btn-code`, built by
`main.js` for the code adapter only, hidden once the full version is open), through the gate to the
same code card, so a parent with a code from the mail needs no locked item first. After buying, the issuer (internetnl-cli, its own repo) mails the code and a link
`https://bazibo.nl/#unlock=<code>`. The link needs no gate (the parent opened it from their mail):
on load (or on `hashchange`, when the tab already showed Bazibo) the code is taken from the address
and the address cleaned with `history.replaceState` before anything else reads it; `?unlock=` works
too, but the fragment is preferred because it never reaches a web server's access log. The code is
never logged.

**Paying: a Stripe Payment Link** (Mark, 27 Nov 2026). The first build linked to a Buy Me a Coffee
Extra, but BMC sent the issuer no webhook for real purchases, and BMC's coffee price can only be 3,
5 or 10, so a €1 donation was no way out either. `PAY_URL` is the live Stripe Payment Link (€1; the
payment methods are whatever Mark's Stripe Dashboard has switched on, iDEAL and cards at least); the issuer's `POST /webhooks/stripe` mints and mails the code for every paid
session of that link. `PAY_URL` is `https://buy.stripe.com/7sY9AT9N0cZ26zn5Rv48000` (live since 27
Nov 2026, after a test-mode run end to end). An empty `PAY_URL` means "binnenkort": the parents'
card then says "Betalen in de browser kan binnenkort" and offers only "Ik heb al een code" (smoke
part `web_unlock_soon`, which forces that state). A test-mode link never goes into `PAY_URL`, not even behind `?test`: the site is
public and a test payment would mint a real code. The smoke test uses a stand-in through the
`?test`-only hook `window.__baziboPayUrl`. Another link is one line: `PAY_URL`, then `npm run stamp`.

**The code on screen right after paying** (Mark, 1 Dec 2026, after a code mail bounced on a full
inbox: "die moet 100% een code krijgen"). The Payment Link's after-completion redirects to the
issuer's claim page, `https://api.westerweel.work/bazibo/claim?session_id={CHECKOUT_SESSION_ID}`
(internetnl-cli `GET /bazibo/claim`). That page checks the session with Stripe and shows the same
code the mail carries: an "Ontgrendel Bazibo / Unlock Bazibo" button to
`https://bazibo.nl/#unlock=<code>`, the QR and the code as text. The app's side is unchanged: the
button lands on the same `#unlock=` link as the mail. A buyer whose mail never arrives can be sent
their claim link again (homelab runbook `bazibo-nl`).

**A new version reaches returning visitors at once** (27 Nov 2026: Mark scanned the mail's QR on
one device, then found no code entry in a browser that had visited bazibo.nl before: it was still
running the cached build from before the code existed; closing and reopening fixed it).
`web/sw.js` fills its new cache with this version's files only (every file checked byte for byte
against `HASHES`; a stale copy from the HTTP cache is fetched again past it with `cache: 'reload'`;
without a burst on the server, see [web release](../how-to/web-release.md#the-service-worker-and-the-server)), takes over at
once (`skipWaiting`, `clients.claim`) and, once activated, posts `bazibo-updated` to every open
page. `main.js` answers and reloads itself at a calm moment only: the home screen with no card
open; never in a game, in Settings or on a card (also not when the tab is hidden: a parent copying
the code from the mail comes back to the card), never while a code is being checked or was just
taken from the address (`reloadIfUpdated`, `redeeming`). A visible page that does not answer
within 3 seconds (a build from before this change) is reloaded by the worker itself
(`client.navigate`), wherever it is, once; a `#unlock=` in its address travels as `?unlock=`,
because a fragment-only navigation would not reload. Hidden pages and browsers without
`WindowClient.navigate` are left for their next start. The first install reloads nothing.
`tests/sw.test.js` and the smoke part `unlock` (`sw_update`) check it.

**The code** (format v1, shared with the issuer):

```
code    = "BZB1." + b64url(payload) + "." + b64url(sig)      base64url, no padding, 114 characters
payload = 16 bytes: [0] version 1, [1] product 1 (full version),
          [2..5] issued day (uint32 big-endian, days since 1970-01-01 UTC), [6..15] code id (random)
sig     = Ed25519 over "bazibo-unlock-v1" || payload        64 bytes
```

`parseCode` is strict, in the style of `sanitizePayload`: at most 400 characters looked at (spaces
and line breaks from a wrapped mail line dropped; a bare code or a link with `#unlock=`/`?unlock=`),
the prefix, exactly 22 + 86 base64url characters, no padding, unused bits zero (one spelling per
code), version 1, product 1. `verifyCode` checks the signature offline with WebCrypto
(`crypto.subtle.importKey('raw', key, {name: 'Ed25519'})`, `verify`) against `UNLOCK_PUBLIC_KEY`,
then the revocation list. The public key is a parameter, so the tests sign with keys of their own;
the private key lives only with the issuer (a Kubernetes secret) and never in this repo.

**No crypto fallback.** Ed25519 in WebCrypto is in Chrome and Edge 137+, Firefox 129+ and Safari
17+. A browser without it gets "Deze browser is te oud voor codes; probeer Chrome, Firefox of
Safari (bijgewerkt)." and keeps a stored code for when it is updated. A vendored pure-JS Ed25519
(e.g. noble-ed25519, MIT, audited) would be allowed by the vendoring rules, but it is not worth
it: the browsers without Ed25519 are a few years old, the free part works there anyway, and a
hand-vendored signature check is more code to audit than a one-line message.

**Activation, once (Mark, 27 Nov 2026: "geen moeite met 10x gedeeld of op 10 devices, maar 100x een
streep").** After a code passes offline, the website sends one `POST
https://api.westerweel.work/bazibo/activate` with `{"code", "device"}` (`activate`): `device` is a
random 128-bit id made once and kept in localStorage under `bubbels.device`, next to the save (never
in it, never transferred, never derived from the device). The server (internetnl-cli, behind a
Cloudflare tunnel) counts devices per code id (payload bytes 6-15), not per code string:

| Answer | Then |
| --- | --- |
| 200 `{"status":"ok"}` | open, the save records `activated: true` |
| 409 `{"error":"limit"}` | not open: "Deze code is al op 10 apparaten gebruikt. Klopt dat niet? Mail mark@westerweel.work." |
| 403 `{"error":"revoked"}` | not open: the revoked message |
| 400 `{"error":"invalid"}` | not open: "De code werd nu niet geaccepteerd. Probeer het later nog eens." (cannot happen for a code that passed offline) |
| 429 `rate`, 403 `origin`, 503 `off`, any 5xx, no network, 5 s without an answer | open anyway (never block a child over our server), `activated: false` |

A code opened with `activated: false` is activated once more, quietly and in the background, on the
first later start while `navigator.onLine`; whatever that answers, it is not tried again
(`retried: true`), unless the answer is 409 or 403 "revoked", which closes it again with the
message (a 400 there counts as our server's problem: a child is never closed out by it later). A
device that already keeps a valid code keeps it: a different code from a link (no gate) never
replaces it and sends nothing ("Je hebt de volledige versie al"). After a successful activation there are no more calls: every start checks the kept code
offline only. The CSP of `web/index.html` allows exactly `connect-src 'self'
https://api.westerweel.work/bazibo/activate` (that one address, not the whole host); in the apps `web/js/app-csp.js`, the first script of the page, adds a
second policy with that same one address (both policies are enforced), and while `'app-code-tellen'` is
off main.js adds a third, `connect-src 'self'`, so the app then reaches nothing outside at all
([the device count in the app](#the-device-count-in-the-app-174)).

**Storage.** The code itself is kept in the save (`webUnlock: {code, activated, retried}`, plus
`pending: true` for a code an app still has to count, #174;
`storage.loadWebUnlock`/`saveWebUnlock`), never a bare "owned" flag: the website's `createUnlock`
gets a cache that always says no, and every start verifies the kept code again before the games
draw their menus. A tampered, forged or revoked kept code is cleared and opens nothing (a revoked
one says so). Voortgang overzetten carries the code (`unlockCode` in the payload, only the exact
shape passes `sanitizePayload`; the activation state stays behind): on the other device it is kept
as not yet activated, checked offline at the next start and activated there once, as one more
device. A device that has its own code keeps it. The iOS app without code entry neither keeps nor sends on a code that
reaches it in a transfer (`mergeTransfer`/`replaceTransfer` with `withCode: false`); with `'app-code-ios'` it
keeps it like the Android app. The Android app
keeps it like a code typed in (checked offline at its next start; with `'app-code-tellen'` counted
once there, as one more device), and sends its own
kept code on in a transfer; a website that receives it activates it there as one more device. The store
purchase never travels.

**Changing the key or the format** clears every kept code at the next start (a kept code that no
longer verifies is treated as tampered). A key rotation therefore needs both keys in the verifier
for a while, or a new mail to every buyer; never just swap `UNLOCK_PUBLIC_KEY`. The puzzle platform checks the same codes with the same key
([one code for everything](#one-code-for-everything-the-puzzles-too)): a rotation or format change
goes into its verifier too.

**Revoking a code.** Add its id (the 10 random bytes of the payload as 20 lowercase hex characters,
as the issuer reports it) to `REVOKED` in `web/js/revoked.js`, with the date and why in a comment;
run `npm run stamp`, open a PR and merge. The merge goes to the acceptance site; a revocation reaches
bazibo.nl with the next promote, so ask Mark for one at once
([web release](../how-to/web-release.md)). From the next visit that code is refused when entered ("Deze code is ingetrokken. Klopt dat
niet? Mail mark@westerweel.work.") and closes at the next start. The issuer's server refuses it too
(403 `revoked`) for devices that have not activated yet. Offline, the list ships with the site;
nothing is fetched. Add the same id to the puzzle platform's copy (MWest2020/honeybomb
`public/js/klassiek/revoked.js`, a PR and a deploy there), since the code opens the puzzles too.
That list is the only revocation the puzzles know: they make no activation call, so the issuer's
403 does not reach them. Add it to Nines' copy as well: `BAZIBO_REVOKED` in MWest2020/nines
`src/core/unlock.ts` (the same 20-hex id, with the date and why in a comment), a PR there; worldofnines.com
deploys on the merge, Nines' Android and iOS apps pick it up with their next store build. Nines makes no
activation call for a Bazibo code either, so that list is the only revocation Nines knows.

**Honest limits.** On the website everything runs in the visitor's own browser, so someone who
edits the page can open it without paying; the code, the device count and the revocation list keep
honest people honest and make a code shared on a large scale useless, not more. The app's store
purchase is unaffected.

### One code for everything: the puzzles too

Mark, 15 Dec 2026: "1 code voor alles. dus bazibo en het puzzelplatform". The same web code opens the full version of Mark's puzzle platform
(Honeybomb with its section Klassiek, MWest2020/honeybomb, `/puzzels/`): the puzzle archive and
endless new puzzles. Every code already sold works there; nothing in Bazibo changed. Store purchases
(`unlock_all` on Google Play and the App Store) stay per app. Nines takes the same code since 29 Dec 2026
([one code, all apps](one-code-all-apps.md)).

- **Product 1 is the contract.** Product 1 ("the full version") now means Bazibo and the puzzles.
  No new product value: every Bazibo build in the field refuses any product but 1, so a new
  "all apps" value would not open Bazibo on those devices. The shared contract is the issued code
  itself: product byte 1, the context `bazibo-unlock-v1` and the key behind `UNLOCK_PUBLIC_KEY`.
  The puzzles' verifier (`public/js/klassiek/unlock-code.js` there, a trimmed copy of
  `web/js/unlock-code.js`) checks the same three; a change to any of them goes into both
  verifiers. Bazibo's own product check stays as it is: a puzzles-only code, if ever sold, would
  get a new product value that only the puzzles accept, and Bazibo would rightly refuse it.
- **Status.** Behind a flag on the puzzles' private preview (honeybomb.pages.dev, Cloudflare Access)
  until the puzzles go public. Nothing on bazibo.nl or in the apps mentions the puzzles yet; the
  issuer's mail and claim page still name Bazibo only. The puzzles check offline only: no
  activation call, so a puzzle device is not counted against the 10 devices (honeybomb open
  question 21).
- **Design and gaps:** honeybomb `docs/design.md`, "One code for everything".

## The code in the Android app

**Why** (Mark, 3 Dec 2026). A parent bought the web code. Her child plays the Android app on a
**restricted profile**: linked to her Google account, but with no Google Play and no browser. The
Play purchase cannot be made or restored there, and the app had no way to enter the code. Mark: "of
kunnen we dan gewoon een code sturen naar Joelle? Mag je doen van mij."

**What the Android app does.** It also takes a Bazibo code the parent already has. The iOS app does
too behind the release flag `'app-code-ios'` (#163, Mark 10 Dec 2026), in Settings only:
[the code in the iOS app](../how-to/ios.md#the-code-in-the-ios-app-163).

- **Where.** "Al een code? Vul hem hier in" / "Already have a code? Enter it here", always behind
  the parental gate:
  - as a small link under the app's offer (`parents` in `showOverlay`);
  - as a button under the full-version card in Settings (`#btn-app-code`, built by `main.js`,
    hidden once the full version is open).
- **The card.** "Code invoeren", one field (typed, pasted, or a link with `#unlock=`), "Scan de
  QR-code" (the transfer screen's scanner, which hands a code to the unlock; a code that travels
  with progress is kept too), and "Annuleren". No price, no steps, no payment link, no website: only
  a code the parent already has.
- **The check.** The same `parseCode` and `verifyCode` as the website: the `BZB1.` shape, the
  Ed25519 signature against `UNLOCK_PUBLIC_KEY`, and the revocation list in `revoked.js`. It runs
  offline, in the WebView's WebCrypto (Android System WebView 137 or newer). An older WebView
  gets "Werk op het hoofdprofiel 'Android System WebView' bij via Google Play" (`appCode.old`)
  instead of the website's "probeer Chrome".
- **The device count in the app**: see [below](#the-device-count-in-the-app-174). Off (the release
  flag `'app-code-tellen'` not `true`), the app never sends the code anywhere: main.js narrows the
  app to `connect-src 'self'`, the code is kept in the save as `webUnlock` with `activated: false`,
  and is never retried (`online: () => false`). On, the app counts like the website.
  A code that is shared widely is revoked in `revoked.js`. It closes at the first start after the
  next app release, also when Google Play cannot be reached. A device with both a Play purchase
  and a revoked code then stays closed until Play answers again.
- **How it is built.**
  - `appCodeAllowed(window)` (`billing-native.js`) is true for the Android app only.
  - `main.js` then wraps the Play adapter and a `createCodeBilling` without activation in
    `withCodeEntry` (`unlock.js`). That adapter is owned when either part says so. `kind` stays
    `'store'`, so the website's payment card never appears, and `unlock.codeEntry` is true.
  - The kept code is checked first at start (a few ms), then the store.
  - The store saying "not owned" (a receipt update, a restore that finds nothing) never relocks a
    valid code. A code that no longer verifies never relocks a store purchase.
  - On the iPhone and iPad the App Store's "not owned" at a start says nothing: StoreKit 1 (the
    plugin's Cordova build, no receipt server) reports only this launch's purchases and restores.
    The iOS adapter is owned when the store says so, the app receipt on the device lists the
    purchase, or the device already saw Apple confirm it (`purchase.apple`); only a receipt that
    lists it as cancelled closes it again (#501, `docs/how-to/ios.md`).
- **When Google Play cannot be reached.** This covers a restricted profile without Play and a
  device that is offline at start. The store's start answers `no-plugin`, `error` or `no-product`
  (`storeDown`; also when a buy or restore waited `START_TIMEOUT_MS`, 15 s, for it; a slow start at
  launch does not count). The offer then
  shows a calm line ("Kopen via Google Play lukt nu niet op dit apparaat (geen internet,
  of een profiel zonder Google Play, zoals een beperkt kinderprofiel). Heb je al een Bazibo-code?
  Die kun je hier invullen.") with "Code invullen" and "Later". There is no buy button that can only
  fail. The store is asked again quietly for next time: the plugin sets up once only, so a later
  try is `store.update()`, and a store without the product is never reported as ready.
  A buy or restore that finds no store ends on a card with the same calm reason and "Code
  invullen" (`showStoreDown`). An order that the store refuses (`failed`: declined, not allowed)
  says "Kopen via Google Play lukte nu niet. Probeer het later nog eens." with the code too, and
  leaves the buy button in place for next time. It never loops back to Play.
  A restore that finds no Play purchase says "Er is geen aankoop gevonden bij dit account.
  Heb je al een Bazibo-code? Vul hem hier in." (`appCode.restoreNone`) with "Code invullen". It
  said "Gekocht op de website? Vul dan je code in." before 1.17.0; Mark agreed on 3 Dec 2026 to
  drop the word "website" in the app, so the Play review has nothing to read as steering.
- **Google Play's Payments policy** (checked 3 Dec 2026,
  [support.google.com/googleplay/android-developer/answer/9858738](https://support.google.com/googleplay/android-developer/answer/9858738)).
  Section 2 requires Play billing for payment *accepted in the app*. Entering a code bought
  elsewhere is not a payment in the app. Section 4 forbids *leading* users to another payment
  method "via … In-app webviews, buttons, links, messaging, advertisements, or other calls to
  action". So the app never shows a price for the code, a link, the website's name as a place to
  buy, or words that encourage buying outside. It does not name the website at all: the restore
  that found nothing asks "Heb je al een Bazibo-code?" and leads to the code field, not to a
  payment (`tests/unlock-code.test.js` forbids "website" in every `appCode.*` string). The
  terms pages' website row and paragraph are `data-web-only` and stay hidden in the app. The Payments policy FAQ
  ([answer/10281818](https://support.google.com/googleplay/android-developer/answer/10281818))
  allows apps where users "access content paid for somewhere else", and says "We do not require
  parity across platforms". The Play purchase stays in the app as before.
- **Tests.** `tests/unlock-code.test.js` (the `app code:` tests) and the smoke parts
  `web_unlock_native`, `web_unlock_android_code` and `web_unlock_app_counted` (`tests/smoke.py unlock`) cover it. The iOS
  stand-in in `ios_free_only` checks that iOS has no code entry.

### The device count in the app (#174)

**Why** (Mark's mail of 10 Dec 2026, on issue #174): "Mag, we tracken geen user-gebruik. codes voor
unlock is een ander verhaal". A code works on at most 10 devices; on the website that was counted,
in the app not, so a widely shared code could open any number of Android apps.

**What the app sends.** When a parent enters a `BZB1.` code in the app (Settings or the offer's
"Al een code?", a scanned QR code, or a code that came with Voortgang overzetten), the app sends
exactly what the website sends: one `POST https://api.westerweel.work/bazibo/activate` with
`{"code", "device"}`. `device` is a random 128-bit id made once on that install and kept in the
WebView's localStorage under `bubbels.device` (`deviceId` in `unlock-code.js`): not derived from the
device, never in the save, never transferred, gone with the app. Nothing else: no device model, no
OS version, no advertising id, no language, no progress. The request carries no cookies or referrer
(`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`); the WebView sends its own `Origin`
(`https://localhost` on Android, `capacitor://localhost` on iOS) and user agent, which the server does not store.

**What the server does with it** (internetnl-cli `netnl.bazibo_activation`, the same for the website
and the app): checks the signature, refuses a revoked code, and keeps per code id an HMAC of the device
id with the first and last day it was seen; no IP, no user agent. Up to 10 devices per code answer
`ok`; the 11th gets 409 `limit`; at 100 devices the code is revoked. The apps' origins are allowed
since internetnl-cli #25 (before that the server answered 403 `origin`, which the app treats as "our
server away": the code opens and the count is tried once more).

**Never a parent locked out by the network.** The answers are the website's (table above): only 409
`limit`, 403 `revoked` and 400 `invalid` refuse a code at entry. No network, a timeout (5 s), 429,
503, 5xx or 403 `origin`: the code opens anyway, kept with `activated: false`, and the next start
that is online tries once more in the background (`retried: true` after that, whatever it answers);
only a 409 or 403 `revoked` on that retry closes the code again, with the message (only when nothing
else keeps the full version open, and only on the home screen with no card, never over a game:
`refusedLater` in main.js), and never a Play purchase: in the app the retry waits for the store's own
answer at that start (`withCodeEntry` passes `after` to the code's start) and runs only when the
store did answer, so a refusal can only close a full version the store said it does not own. A start
without the store (offline from Play, a restricted profile without Play) leaves the count for a later
start that has it; on a profile that never reaches Play the code is therefore never counted. Only codes this version marks `pending` are counted
(`onlyPending`): a code that could not be counted at entry, and a code that came with Voortgang
overzetten (`withCode` in `transfer.js`). A code kept by an app from before counting (1.17, 1.18: no
`pending`) is never sent: it was entered when the app promised to send nothing (review of #307).

**The flag and the order.** `'app-code-tellen'` in `web/js/release.js`, `true` since Mark's "ingevuld"
(13 Dec 2026 "bouw maar alvast in"; the first store version that counts is 1.19.2, Android and iOS). A
`'test'` flag is never on in an app (no test build ships), so the app counts only from the store version
built after the flag is `true`. The order (Mark, 13 Dec 2026): Mark fills in the new answers in Play's Data safety and App Store
Connect's App Privacy (`store/forms.md`) and replies "ingevuld"; then the flags `true` on `main` (the PR
waits for that word), promote (store builds come from production, and bazibo.nl's privacy pages say it
from then on, before any app counts), then build the store version 1.19.2 from production, with the
iOS review notes and a review code from `store/forms.md`, and submit it (on Mark's word). The kill switch (`kill=app-code-tellen`)
reaches the website at once but an app only with its next store version: main.js then adds
`connect-src 'self'` again and passes the code adapter `activate: async () => 'offline'`,
`online: () => false` (what the app did before). The instant stop for apps already out is the
server: the issuer's activation switched off answers 503 `off` (homelab runbook `bazibo-nl`), which
the app treats as "our server away", so every code keeps opening and nothing is counted.

**Privacy and the stores.** The privacy pages (NL, EN) say it in a `data-release="app-code-tellen"`
line in "Wat we niet doen" / "What we don't do" (shown in the app too) and in the web-only device
count list; the line for "off" is `data-release-off` (`showReleased`). The Google Play Data safety
form changes once the app with the flag on is in a release: `store/forms.md` has the answers.

**Tests.** `tests/unlock-code.test.js` (`app code counted (#174)`), `tests/release.test.js`
(`data-release-off`), the smoke part `web_unlock_app_counted` (`tests/smoke.py unlock`: one POST with
exactly the code and a 32-hex id, no other request; offline open and one retry; 409 refused), and
`web_unlock_as_shipped` (both apps with the flags as shipped).

## The review card

Mark, chat of 1 Jan 2027: "can we do a popup in bazibo after full version unlock asking to review?" Behind the release
flag `'review-vraag'` (`'test'`: the acceptance site and the PR previews only; in the apps it follows production).
Code: `web/js/review-ask.js`, called from `showUnlocked` in `main.js`; tests: `tests/review-ask.test.js`, smoke part
`review` (`web_review_card`).

**When.** Once per device, right after the full version was opened by a purchase (`buyFullVersion`) or by a new code
(`redeemCode`), when the parent presses Verder on "Gelukt!". Never after a restore, never for a code that was already
there, never in a game or anywhere a child plays. The device keeps only that it was shown (`settings.reviewAsked`,
`storage.js`; never the answer or a date, never transferred); whatever is pressed, it is never asked again. No question
about how they like Bazibo first, no stars, no reward.

**The words** (Mark's Dutch, in all eight languages): "Fijn dat je Bazibo steunt!" / "Je helpt ons enorm met een review in
de winkel." with "Review schrijven" and "Later" (the website's two store buttons keep their names). It is a plea, not a
question (Mark, 1 Jan 2027: "je helpt ons erg met een review"): nothing about whether they like it.

| Where | What the parent sees |
| --- | --- |
| Website (a code) | the card with **Review in Google Play**, **Review in de App Store** and **Later**; a store page opens in a new tab without an opener. A code typed in behind the gate goes straight there; the mail's `#unlock=` link has no gate, so a store button asks the parental gate first. |
| Android app (Play purchase, or a code) | the card with **Review schrijven** (Bazibo's Play Store page, through the system, as every way out of the app) and **Later**. Buying and typing a code are behind the gate already. |
| iOS app | **no card of ours** (guideline 5.6.1 below). Only Apple's own request (StoreKit `requestReview`), two seconds after "Gelukt!" shows, once per device, and only when the app carries the plugin `InAppReview` ([@capacitor-community/in-app-review](https://github.com/capacitor-community/in-app-review), MIT, no network code of its own). The apps do not carry it: adding it is a native addition, which AGENTS.md allows only on Mark's word, and a store version. Until then the iOS app asks nothing. |

**The store rules this follows** (read 1 Jan 2027):

- Apple, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) 5.6.1: "Use the provided API
  to prompt users to review your app; this functionality allows customers to provide an App Store rating and review
  without the inconvenience of leaving your app, and we will disallow custom review prompts." So no card of ours in the
  iOS app. 1.3 (Kids Category): "These apps must not include links out of the app, purchasing opportunities, or other
  distractions to kids unless reserved for a designated area behind a parental gate." The request comes only in the
  purchase flow a parent opened behind the gate. 3.2.2(x): apps "must not force users to rate the app, review the app
  ... in order to access functionality"; section 3's introduction forbids "paid, incentivized, filtered, or fake
  feedback". Nothing is locked behind it, nothing is given for it.
- Apple, [`requestReview(in:)`](https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview(in:))
  and [Requesting App Store reviews](https://developer.apple.com/documentation/storekit/requesting-app-store-reviews):
  "Because this method may not present an alert, don't call ... in response to a button tap or other user action";
  "Avoid requesting a review as the result of a user action"; at most three prompts in 365 days, decided by the system;
  no effect in TestFlight. Hence the request a moment after the happy card shows, not on Verder.
  [HIG, Ratings and reviews](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews): "Prefer
  the system-provided prompt."
- Google, [In-App Review API](https://developer.android.com/guide/playcore/in-app-review): "Your app shouldn't ask the
  user any questions before or while presenting the rating button or card", and "you should not have a call-to-action
  option (such as a button) to trigger the API ... For this use case, redirect the user to the Play Store instead." Mark's
  card asks and has a button, so "Review schrijven" opens the Play Store page and the API is not used: no native change in the
  Android app.
- Google, [Ratings, Reviews, and Installs](https://support.google.com/googleplay/android-developer/answer/9898684):
  "Don't offer rewards or incentives for ratings or reviews", "Prompt users to leave a rating in a clear, non-deceptive
  way", "Don't use deceptive pop-ups or force users to rate your app."
- Google, [Families policies](https://support.google.com/googleplay/android-developer/answer/9893335): nothing against
  asking for a review; "Apps that solely target children must not contain any APIs or SDKs that are not approved for use
  in primarily child-directed services" (the card adds none) and links out stay behind the gate (as every way out of
  Bazibo).

**Data.** Nothing is sent or collected: the card is ours and the store page is the store's. Play Data safety, App Store
App Privacy and `PrivacyInfo.xcprivacy` need no change. If the iOS plugin is added later, Apple's prompt is Apple's own
(nothing reaches us); check `store/forms.md` again in that PR.

**Try it on acceptance.** https://bazibo-accept.pages.dev › Instellingen › Testversie › **Op slot**, then the tile
**Volledige versie** › **Voor ouders: volledige versie (€1)** › the gate › **Ik heb al een code**, and a code (a fresh one from
`bazibo-mint`; the acceptance site counts no devices). "Gelukt!" › **Verder** shows the card with its red mark. It shows
once per browser: a private window shows it again.

## Random play (full version)

With the full version, every game except Vier op een rij (which is endless already) gets a
"Willekeurig" / "Random" card per difficulty in its level list: Bubbels easy, medium and hard;
Dogudoku 4×4 to 8×8; Picturedoku 4×4, 6×6 and 9×9; Slangetje per kind of round and age. Each tap
makes a new board or puzzle on the device from a fresh seed (`crypto.getRandomValues`), with the
same generators that make the fixed levels (`web/games/<id>/generate.js`, also used by `tools/`),
so a random one passes the same checks: Dogudoku and Picturedoku have exactly one solution
(Picturedoku solvable without guessing), Bubbels boards have no loose bubbles and every colour at
least twice, Slangetje walls come from the tested wall layouts. Big puzzles are made in a worker
(`web/js/gen-worker.js`, falling back to the page) so the screen never freezes, and Dogudoku makes
the next one ahead. Random boards keep no stars; the save counts how many were solved per tier
(`games.<id>.random`, only ever going up). After a loss in Bubbels or Slangetje, "Zelfde nog eens"
replays the same board. `tests/random.test.js` checks 200 seeds per tier and prints the timing.
