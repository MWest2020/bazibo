# One code, all apps

Mark, 16 Dec 2026: "Ja bouwen. Straks moet een aankoop overal onze apps kunnen vrijgeven, zolang het niet in strijd
is met de T&C van de stores. En we moeten een mechanisme hebben dat een code niet x keer gebruikt wordt, en daar moeten
we duidelijk over zijn."

One Bazibo code (the existing `BZB1.` code, the same format whether it came from the website, Google Play or the App
Store) opens all our apps (Bazibo, Zirabo, Nines, later more). This page is Bazibo's side. The issuer (`api.westerweel.work`,
MWest2020/internetnl-cli) keeps the counts and decides; why this fits the stores' rules is in
the [store compliance note](store-compliance.md). Its rule here: inside the apps the other apps and the website are named only once a code is there
(the code card, the limit message, the claimed code), never on the paywall or the empty "Al een code?" card, which say
only "Je kunt oude apparaten zelf weghalen."; the device limits are for codes only, never for the store purchase or
"Aankoop herstellen".

Both parts are behind release flags that are `'test'`: on the acceptance site and the PR previews only, never in a
store build (an app feature ships only once its flag is `true`). Nothing here is live.

| Flag | Where | What |
| --- | --- | --- |
| `'app-code-ophalen'` | Android and iOS app | Settings › Voor ouders › "Mijn code voor de website en andere apparaten": the code of the store purchase |
| `'apparaten-vergeten'` | website and apps | Settings › "Apparaten van je code" and the "used on 10 devices" message: forget other devices, or this one; the wording line; `"app": "bazibo"` in the activation |

## How many devices

A code has one home app: where it was bought. Every code from bazibo.nl, from Google Play or from the App Store of
Bazibo has home `bazibo`. The code's format does not change (the product byte stays 1); the server keeps the home.

- In its home app a code works on 10 devices; in each of our other apps on 3.
- At 50 activations in total the server revokes the code (server side only).
- A parent removes old devices himself (below).

The wording, everywhere a code is shown while `'apparaten-vergeten'` is on (the devices card, the limit message, the card
with the store purchase's code, the website's code entry card, and on the website's terms, Vragen en klachten and privacy
pages in Dutch and English, the Bazibo-code version). The apps' empty code entry card says only the neutral half, "Je
kunt oude apparaten zelf weghalen." (`code.devicesNeutral`):

| | Bazibo code (or the server did not say) | A code from another app (`home` e.g. `zirabo`) |
| --- | --- | --- |
| NL | Werkt op 10 apparaten in Bazibo. In onze andere apps op 3 apparaten per app. Je kunt oude apparaten zelf weghalen. | Deze Zirabo-code werkt op 3 apparaten in Bazibo. Je kunt oude apparaten zelf weghalen. |
| EN | Works on 10 devices in Bazibo. In our other apps, on 3 devices per app. You can remove old devices yourself. | This Zirabo code works on 3 devices in Bazibo. You can remove old devices yourself. |
| DE | Funktioniert auf 10 Geräten in Bazibo. In unseren anderen Apps auf 3 Geräten pro App. Alte Geräte kannst du selbst entfernen. | Dieser Zirabo-Code funktioniert auf 3 Geräten in Bazibo. … |

French and Spanish follow the app's "tu" / "tú" (`code.devicesLine`, `code.devicesLineOther` in `web/js/i18n.js`).
"Dit apparaat is 1 van N (max L)" shows in the devices card when the server sent a count (`devices`, and `limit` for
this app).

## The calls

All JSON POSTs with `Content-Type: application/json`, `credentials: 'omit'`, no referrer, a 5 s timeout, in
`web/js/unlock-code.js` (activation) and `web/js/code-devices.js` (the other two). Anything that is not a clear answer
(no network, a timeout, 429 `rate`, 503 `off`, 502 `store`, 403 `origin`, 5xx) is "try later"; never a raw error label on
screen, and our server being away never closes anything.

| Call | Body | Answers we read |
| --- | --- | --- |
| `/bazibo/activate` | `{code, device}`; with `'apparaten-vergeten'` also `"app": "bazibo"` | 200 / 409 `limit` / 403 `revoked` / 400 `invalid`; optional `devices`, `limit` (this app's), `home` |
| `/bazibo/devices/forget` | `{code, device, app: "bazibo", scope: "others" \| "this"}` | 200 `{forgotten, devices, limit, home?}`; 404 `unknown` (scope `this`, never counted: treated as done); 403 `revoked`; 400 `invalid` |
| `/bazibo/store-claim` | Play `{store: "play", package: "work.westerweel.bazibo", product: "unlock_all", token}`; Apple `{store: "apple", bundle: "work.westerweel.bazibo", product: "unlock_all", transaction}` | 200 `{code, home?}` (asking again gives the same code); 402 `not-paid`; 410 `refunded`; 400 `invalid`/`product` |

`device` is the random 128-bit id of `deviceId()` (never derived from the device). Nothing about the child, no device
information, no account, ever.

### The store's proof (`purchaseProof`)

Read on the device from cordova-plugin-purchase 13.20's `store.localReceipts` (billing-native.js `proof()`), only for a
transaction of `unlock_all` that is not pending or cancelled, and only after the store answered that the purchase is
owned:

- Google Play: the purchase token (`nativePurchase.purchaseToken`, else the receipt's `purchaseToken`).
- App Store (StoreKit 1 in this plugin version): the transaction's `originalTransactionId`, else its `transactionId`;
  never StoreKit's whole-app receipt (`appstore.application`).

To check on a real iPhone before `'app-code-ophalen'` goes live: whether StoreKit 1's local receipts carry the
`unlock_all` transaction after a cold start without "Aankoop herstellen" (independent review, PR #467). If not, the card
says "nog niet bevestigd" and a restore first is the way.

## In the apps: the code of the store purchase

Only for a parent whose full version comes from the store purchase (`ownedByStore()`: Google Play or the App Store
answered "owned"; not a code, not the partner build). The button sits in Settings › Voor ouders (a tile in the tiled
Settings), behind the parental gate. A tap asks the issuer once; the code shows in a read-only field (select it, or
"Kopieer de code"), with the wording line. Answers for parents:

| Answer | Card |
| --- | --- |
| 200 | "Je Bazibo-code": the code, copy button, the line |
| 402 `not-paid`, or no proof on the device | "We konden je aankoop nog niet bevestigen. Probeer het later nog eens." |
| 410 `refunded` | "Deze aankoop is terugbetaald. Daarom is er geen code." |
| anything else | "Dat lukte nu niet. Probeer het later nog eens." |

The code is shown, not kept: the store purchase stays this device's own unlock (keeping the code would count this
device against it and add a second unlock that a refund would not close). Asking again gives the same code.

Store rules (hard): no link, no price, no word about buying elsewhere in the app. The button names "the website and
other devices" for using what was bought; the website is plain text, never an anchor (Google Play Payments policy;
App Store guidelines 3.1.1 and 3.1.3(b), multiplatform services).

## Forgetting devices

Where a code is kept on this device (the website; the apps while `'app-code-tellen'` lets them reach our server):
Settings › "Apparaten van je code", behind the parental gate, with the wording line, "Dit apparaat is 1 van N (max L)"
when known, and:

- **Andere apparaten vergeten** (`scope: "others"`): every other device of this code in this app stops counting; this
  device counts (the kept code is marked counted). What is already open on those devices stays open: a kept, counted
  code is only checked offline at start.
- **Dit apparaat vergeten** (`scope: "this"`, after a "Weet je het zeker?" card): this device's slot is freed and the
  code comes off this device, so what the code opened here closes (honest and simple: a device the server no longer
  counts does not keep what the code opened). A store purchase in the app stays. A 404 `unknown` (never counted) does
  the same.

The "used on 10 devices" message (a 409 at entry, or at the one late count of a kept code) offers **Andere apparaten
vergeten** too, then enters the code again (behind the gate when it came without one: the mail's link, the late count).

## The line about our other apps

Mark, 23 Dec 2026: "Ik denk als mensen hun code opzoeken dan ook vermelden dat het bij andere apps te gebruiken is? En
daar een page voor maken op westerweel.work?" And his mail of 24 Dec 2026, 00:45: "Deze code werkt bij meerdere apps, zie
link. En ook ergens in de over ons pagina in de app. Niet 1 app noemen." Flag `'code-andere-apps'` (`true` since 24 Dec 2026, Mark's mail: "Code live"),
`code.otherApps`, `code.otherAppsMore` and `about.oneCode` in every language. No single app is named in these lines, nor
in the devices line above.

| Where | What |
| --- | --- |
| The card after a code opened everything ("Gelukt!", also from the mail's link) | under "Alles is open": "Deze code werkt in meerdere apps van ons." |
| Settings › Bazibo-code (Voor ouders; only while a code is kept on this device) | the same line, after the devices line when that is on; the tile "Andere apps" (in the apps a card with the line) |
| The store purchase's code card (`'app-code-ophalen'`) and the devices card (`'apparaten-vergeten'`) | the same line |
| Over Bazibo, a small block of its own under Mark's words (`#about-code`) | "Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps." On the website always; in the apps only once the full version is open (rule 6) |
| The website only: the card after a code, Settings › Bazibo-code and the Over Bazibo block | a button "Zie welke apps" behind the parental gate, which opens https://westerweel.work/code/ (Dutch; every other language https://westerweel.work/en/code/) outside Bazibo, as the westerweel.work footer does (`openOutside`) |

Over Bazibo holds only Mark's own words (AGENTS.md), so the line is not part of his text: it is a separate block below
the sheet, made by `code-devices-ui.js`, never in `index.html`.

In the apps the line only, never the button, a link or the address as text: the page names the website versions of our
apps, which sell the code. Google Play's Payments policy (section 4) forbids leading users to another payment method
through "In-app webviews, buttons, links, messaging, advertisements, or other calls to action", and "Understanding the
Payments policy" names a direct link to "a webpage that could lead to an alternate payment method"; Apple 3.1.1(a) and
3.1.3 forbid "buttons, external links, or other calls to action that direct customers to purchasing mechanisms other
than in-app purchase" and to "encourage users to use a purchasing method other than in-app purchase" within the app. A
bare, non-tappable "westerweel.work/code" is still messaging that sends the user to that page, so it is not used (rule 4
of the [store compliance note](store-compliance.md); issue #540). Outside the apps (the website, the code mail, the
claim page) the address is fine: both stores allow communicating about other purchase options outside the app.
Cortibo is the platform's name since 18 Dec 2026; the issuer's id stays `zirabo` (`appName` maps it). Nines
(MWest2020/nines) takes a Bazibo code too since Mark's mail of 29 Dec 2026, 23:56 ("Ja live"; Nines' release flag
`baziboCode`): on worldofnines.com from 30 Dec 2026, in Nines' Android and iOS apps from its store version 1.1.0
(Android on the gate screen and in Settings, iOS in Settings only). Nines checks a `BZB1.` code offline against
Bazibo's public key over `bazibo-unlock-v1` with product 1, keeps it in its save like its own web code and never
sends it anywhere: Nines makes no activation call for a `BZB1.` code, so a Nines device is not counted against the
devices of a code, and the issuer's 403 `revoked` does not reach Nines. Its own `NINES1.` code (its own key and
domain string) stays as it is and does not open Bazibo. Revoking a `BZB1.` code therefore means Nines' copy of the
list too ([full version](full-version.md), "Revoking a code").

## Mijn code

Mark's mail of 24 Dec 2026, 10:32: "eenmaal unlock, zie je bij full version de code niet. dus de code zien is moeilijk.
Misschien een mijn code tonen? ... Ik denk bij For Parent (and caretakers) een tile met My code". Behind
`'code-andere-apps'`, in the website and the apps: the tile **Mijn code** in Settings › Voor ouders (`#btn-my-code`, the
same button as the store purchase's code), behind the parental gate, shown only once the full version is open on this
device by a code (kept here) or a store purchase; never in the partner build or the test build.

| Full version open by | Card |
| --- | --- |
| a code kept on this device (the website's, or one entered in the app) | "Je Bazibo-code": the code read-only, "Kopieer de code", `myCode.keptText`, the devices line (with `'apparaten-vergeten'`) and "Deze code werkt in meerdere apps van ons."; on the website also "Zie welke apps" behind the gate; in the apps no link and no address |
| the store purchase, with `'app-code-ophalen'` | the store purchase's code from the issuer, as above |
| the store purchase, without it | `myCode.store`: "Je hebt de volledige versie via de winkel gekocht. Daar hoort geen code bij. Op een ander apparaat met hetzelfde account kies je Aankoop herstellen. Lukt dat niet? Mail hallo@bazibo.nl." (the address as plain text, as Over Bazibo has it; no website, price or link: rule 4 of the [store compliance note](store-compliance.md)) |

Nothing is sent for the kept code or the store card. Tests: `tests/code-devices.test.js` (Mijn code), smoke part
`mijn_code`.

## Network and CSP

`web/index.html` (also shipped in the apps) and `web/js/app-csp.js` name exactly three addresses: `/bazibo/activate`,
`/bazibo/devices/forget`, `/bazibo/store-claim`. main.js adds a narrowing policy (`narrowConnect`; in the partner build none of the new addresses): with
`'apparaten-vergeten'` off the forget address goes; the store claim always on the website and with `'app-code-ophalen'`
off in the apps; everything with `'app-code-tellen'` off in the apps (as before). The narrowing comes with main.js, so
for the moments before it runs (app-csp.js, herstart.js) the static list holds the three addresses; nothing there calls
them.

## Before a flag goes live

1. The issuer's three calls deployed (internetnl-cli).
2. Google Play Data safety and App Store App Privacy updated ([store forms](../../store/forms.md)): what is sent is the
   purchase token or transaction id, purpose issuing the code, not linked to the child.
3. Mark's "live" after seeing it on acceptance; then one line per flag in `web/js/release.js`.

Tests: `tests/code-devices.test.js`.
