# iOS: build and TestFlight

There is no Mac. The iOS app is built, signed and uploaded by the GitHub Actions workflow
[`ios`](../../.github/workflows/ios.yml) on a `macos-latest` runner. It only runs when started by
hand: Actions › ios › Run workflow. It never runs on a push or a PR, because macOS minutes are
expensive.

Nothing reaches App Review or external testers from this workflow. A store submission waits for
Mark's word, the same rule as for Google Play.

## What is set up (2 Dec 2026)

| What | Value |
| --- | --- |
| Team ID | `3FWK4VPKK8` (Mark Westerweel, individual) |
| Bundle ID | `work.westerweel.bazibo`, registered as "Bazibo" (id `9MTJ772CD8`, In-App Purchase on) |
| Certificate | Apple Distribution: Mark Westerweel (id `KP395V3XTH`, until 2 Dec 2027) |
| Profile | "Bazibo App Store", App Store distribution (id `QSR6HBT6CA`, until 2 Dec 2027) |
| App Store Connect app | Mark creates it once by hand (below); the API cannot |

The certificate's private key, the `.p12`, its password and the profile live on the agent host in
`~/.config/apple/` (0600), and as secrets of the GitHub environment `ios`, which only the branch
`main` may use. They are never committed and never printed.

| Secret | Holds |
| --- | --- |
| `IOS_DIST_P12` | base64 of `~/.config/apple/dist.p12` (certificate and private key) |
| `IOS_DIST_P12_PASSWORD` | the content of `~/.config/apple/dist.p12.pass` |
| `IOS_PROFILE` | base64 of `~/.config/apple/bazibo_appstore.mobileprovision` |
| `ASC_KEY_ID`, `ASC_ISSUER_ID` | the App Store Connect API key (`~/.config/apple/asc.env`) |
| `ASC_KEY_P8` | the `.p8` of that key, as text |

## What the workflow does

1. `npm ci` and `npm test`. There is no web build step, because `web/` ships as it is.
2. `npx cap sync ios` copies `web/` and the plugins into the Xcode project.
3. Sets the version and the build number:
   - the version comes from `package.json`, or from the `version` input;
   - the build number is the run number and the attempt (`12.1`, a re-run `12.2`).
4. Makes a keychain of its own, imports the `.p12`, and installs the profile.
5. Runs `xcodebuild archive`. The Release configuration of the App target signs manually with
   "Apple Distribution" and the profile "Bazibo App Store" (`project.pbxproj`). Debug keeps
   automatic signing for a Mac.
6. Exports the IPA (`app-store-connect`). It checks the signature, the embedded profile and
   `PrivacyInfo.xcprivacy` in the app.
7. Runs `fastlane ios upload`, which uploads to TestFlight with the API key.
   - While no App Store Connect app has this bundle ID, it skips the upload. It writes a line in
     the job summary, and the run stays green.
   - It never submits for review and never distributes to external testers (`skip_submission`).
8. Deletes the keychain and the profile again, even when a step failed.

## Mark, once: create the app in App Store Connect

1. Open https://appstoreconnect.apple.com and go to **Apps**.
2. Click **+**, then **New App**.
3. Fill in:
   - Platforms: **iOS**
   - Name: `Bazibo` (if that is taken: `Bazibo – leerspelletjes`)
   - Primary Language: **Dutch**
   - Bundle ID: `work.westerweel.bazibo`
   - SKU: `bazibo-ios`
   - User Access: **Full Access**
4. Click **Create**.

After that, the next run of the workflow uploads the build to TestFlight. Mark is added to an
internal testing group and installs the app with the TestFlight app on his iPhone, signed in
with his own Apple ID.

## The full version on iOS

The plan (Mark, 2 Dec 2026) is the same as on Google Play. Bazibo is a free app with one
non-consumable in-app purchase, "Volledige versie" (product ID `unlock_all`, the same as on Play),
at Apple's price point closest to € 1.

- A digital unlock in an iOS app must use Apple's In-App Purchase. The Stripe link is web only and
  never in any app (`webCodeAllowed`, `app-csp.js`). The Android app takes a code a parent already
  has (3 Dec 2026, `appCodeAllowed`); the iOS app too, behind the release flag `'app-code-ios'`
  ([the code in the iOS app](#the-code-in-the-ios-app-163)).
- The purchase code is already there. `web/js/billing-native.js` uses `cordova-plugin-purchase`
  (MIT), which talks to StoreKit on iOS:
  - the product is `APPLE_APPSTORE`, `unlock_all`, `NON_CONSUMABLE`;
  - the purchase is delivered and finished on the device, with no receipt server
    (`needAppReceipt: false`);
  - ownership comes from the store's own record, and "Aankoop herstellen" is `restorePurchases`;
  - **but StoreKit 1 does not report a finished purchase again at a later launch** (the plugin's
    Cordova build is StoreKit 1, and without a receipt server `store.owned()` knows only this
    launch). 1.19.x and 1.20.0 took that "not owned" as the answer and locked every buyer again at
    the next start (#501). Since then the iOS app owns the full version when this launch has a real
    App Store transaction of it, approved or finished (never the plugin's `virtual.unlock_all`
    placeholder of an open payment sheet or Ask to Buy, which `store.owned()` also counts), or the app receipt on the device lists `unlock_all` (`apple-receipt.js`, read only,
    never sent), or this device already saw the App Store confirm it (`purchase.apple` in the save,
    `storage.js appleCache`). Only a receipt that lists the purchase as cancelled (a refund) takes
    that mark away; a restore that finds nothing never does. `tests/ios-purchase.test.js` runs the
    plugin's own `store.js` against a StoreKit 1 fake (`tests/fixtures/storekit1.js`) across launches.
- The in-app purchase exists since 3 Dec 2026 (App Store Connect id `6842342153`, state Ready to
  Submit): Non-Consumable `unlock_all`, € 0,99 (Apple has no € 1,00 point in the Netherlands; the
  other countries are equalised by Apple), Family Sharing on, the same countries as the app, NL and
  EN texts, a review note and a review screenshot (`store/forms.md`, In-app purchase). Apple reviews
  a first in-app purchase only together with an app version: it is added to the version that goes
  to review.
- The iOS app sells it: `IOS_STORE_PURCHASE = true` in `billing-native.js`. Then the iOS app works
  like the Android app:
  - the "Volledige versie" fold and the padlocks; the offer card has "Voor ouders: kopen", "Aankoop
    herstellen" and "Later", with the price from the App Store (`unlock.price()`);
  - buying and restoring go through the parental gate; Settings has "Meer over de volledige
    versie", which leads to the same card, so restoring is always within reach (Apple requires it);
  - there is no link to buying outside the app (`webCodeAllowed`, the Play link is
    `data-store-links` and hidden in the app); code entry only with `'app-code-ios'`, in Settings.
  - `tests/purchase.test.js` and the smoke part `ios` (`tests/smoke.py ios`) check this.
  - The App Store listing names the full version again: `store/listing-*.md` has no separate App
    Store description any more, so `tools/store-to-fastlane.mjs` gives iOS the normal description.
    The version in App Store Connect must carry that text before it goes to review (guideline 2.3.2:
    the listing names what the app sells). For 1.16.0 the agent set it through the API on 3 Dec 2026
    (`appStoreVersionLocalizations`, `description`, nl-NL and en-US).
- Switched off (`IOS_STORE_PURCHASE = false`), the iOS app is the free part only:
  - it gets no billing adapter at all (`storePurchaseAllowed`), so no buy or restore button and no
    full-version block in Settings;
  - it shows the free part as the whole app (`web/js/free-only.js`, the class `free-only` on
    `<html>`). Apple reviews visible content that cannot be bought as an incomplete app (guidelines
    2.1 and 3.1.1). So:
    - there is no "Volledige versie" fold, no locked choice and no padlock (`style.css`);
    - Over Bazibo leaves out the line about the €1 (`data-sales`);
    - the parents' pages (privacy, terms) leave out their purchase blocks (`data-sales`, hidden by
      `hideSales` in `store-links.js`), and Settings has no link to Plannen;
    - the end of a free part has no "last free round" line;
    - its "Meer levels" button is called "Kies er nog een" and goes back to the menu, with no offer;
  - the App Store listing must then name no full version either: put a separate "App Store
    description" section back in `store/listing-*.md` (`tools/store-to-fastlane.mjs` uses it for
    iOS; `tests/store.test.js` asks for it while the switch is off);
  - `tests/free-only.test.js` and the smoke part `ios` check it.
- Testing the purchase in TestFlight: a TestFlight build buys in Apple's sandbox, free, with the
  tester's own Apple ID. Buy, close the app fully (swipe it away) and open it again: the full
  version must stay open (it did not before #501, and nobody had done this step). Then delete and
  reinstall it: it should open at the first start from the app receipt; if not, "Aankoop herstellen"
  must open it and it must stay open after closing the app fully again.

### The code in the iOS app (#163)

Mark's mail of 10 Dec 2026 on issue #163: "Ja, dit willen we". Behind the release flag
`'app-code-ios'` (`web/js/release.js`; a `'test'` flag is never on in an app, so it ships with the
first iOS version built after it is `true`: 1.19.2, after Mark's "ingevuld" for App Privacy). What the website says about it (the
card before paying `code.whereIos`, the terms' table, Vragen en klachten, the privacy page) has its
own flag, `'app-code-ios-site'`: the order on Mark's word is `'app-code-ios'` `true`, promote, build
the iOS version from production, submit it (only on his word), and only once Apple has approved it
`'app-code-ios-site'` `true` and promote again. Then the issuer's code mail and claim page
(internetnl-cli `mail.py`, `bazibo_claim.py`: "niet in de iPhone- en iPad-app") change too.

- **The rule.** App Store Review Guideline 3.1.3(b), multiplatform services: an app may let users
  access content they acquired on the developer's website, provided those items are also available
  as in-app purchases within the app. 3.1.1 still forbids buttons, external links or other calls to
  action that direct customers to purchasing mechanisms other than in-app purchase. So:
  - the iOS app keeps Apple's purchase exactly as it was: the offer card (buy, restore, later), the
    price from the App Store, restoring in Settings;
  - code entry is only there while the iOS app sells the full version itself
    (`appCodeAllowed(win, iosOn)` also wants `storePurchaseAllowed`, so never with
    `IOS_STORE_PURCHASE = false`);
  - the only way in is Settings › "Al een code? Vul hem hier in" / "Already have a code? Enter it
    here" (`#btn-app-code`), behind the parental gate. Not under the offer card and not after a
    restore that found nothing (on Android both have it: `playCode()` in main.js is Android only),
    so nothing stands next to Apple's buy button;
  - the code card is the Android one without the QR scanner: a field (typed or pasted, `appCode.textIos`)
    and "Annuleren"; no price, no payment link, no steps, no website (`tests/unlock-code.test.js`
    forbids those words in every `appCode.*` string). 3.1.1 names "license keys … QR codes" among
    the unlock mechanisms Apple does not want; 3.1.3(b) is the exception for the same item bought on
    the website, and the review note says so (`store/forms.md`). No scanner keeps the card from
    looking like a QR unlock;
  - for the same reason Voortgang overzetten never carries a code into the iOS app (`onCode` and
    `withCode` follow `playCode()`, Android only): there a code is only typed or pasted in Settings.
- **The check.** Offline, as on Android: the Ed25519 signature in WKWebView's WebCrypto (iOS 17 or
  newer; the app's deployment target is 15.0, so an older iOS gets `appCode.oldIos`, "Werk je iPhone
  of iPad bij naar iOS 17 of nieuwer"), and the revocation list.
- **Counting.** With `'app-code-tellen'` on as well, the iOS app counts the code like the Android
  app ([the device count in the app](../reference/full-version.md#the-device-count-in-the-app-174)): its
  origin is `capacitor://localhost`, allowed by the issuer since internetnl-cli #25. Check on a
  TestFlight build that the call reaches the server: `limitsNavigationsToAppBoundDomains` is on in
  `capacitor.config.json` and limits navigations, not a `fetch`, but this has not been tried on a
  device yet. If it does not get through, the code still opens (the app treats it as "our server
  away") and nothing is counted.
- **The privacy label and manifest.** With both flags on, the iOS app collects two data types:
  `ios/App/App/PrivacyInfo.xcprivacy` must then declare them (`tests/native.test.js` fails
  otherwise), and the App Privacy answers in App Store Connect change (`store/forms.md`).
- **App Review.** The review notes for that version explain the code (`store/forms.md`, text ready).
- **Checked.** `tests/unlock-code.test.js`, the smoke part `web_unlock_ios_code` (an iOS stand-in:
  no code entry without the flag; with it the Settings button, Apple's offer and restore unchanged,
  nowhere a word or link about buying outside the app, the parents' pages without web-only blocks,
  and one counted POST with `'app-code-tellen'`), and a grep of the files the iOS build ships
  (below).
- **What the iOS build ships** (`npx cap copy ios` copies `web/` into `ios/App/App/public`): the
  files name bazibo.nl and the Stripe link only where the app never shows them: `PAY_URL` in
  `js/unlock-code.js` (used only by the website's adapter, `webCodeAllowed` is false in the app), the
  website's strings in `js/i18n.js` (`code.*`, shown only by that adapter), `data-web-only` and
  `data-store-links` blocks on the parents' pages (hidden in the app by `store-links.js`), and
  metadata (canonical links, `sitemap.xml`, `robots.txt`). The smoke part above checks what the app
  actually shows.

## Privacy and export compliance

- `ios/App/App/Info.plist` has `ITSAppUsesNonExemptEncryption = false`. The app only uses the
  encryption built into iOS.
- It has no tracking keys: no `NSUserTrackingUsageDescription` and no SKAdNetwork.
- `ios/App/App/PrivacyInfo.xcprivacy` declares:
  - no tracking and no tracking domains;
  - no collected data;
  - one required-reason API: UserDefaults, reason `CA92.1`, where Capacitor Preferences keeps
    the save.
- `tests/native.test.js` checks all of this, and that the manifest is in the App target's
  resources.

## Renewing

The certificate and the profile run out on 2 Dec 2027. To renew them:

1. Create a new certificate and profile through the App Store Connect API (JWT ES256 with the
   key in `~/.config/apple/asc.env`):
   - `POST /v1/certificates` with type `DISTRIBUTION` and a CSR from `openssl req`;
   - `POST /v1/profiles` with type `IOS_APP_STORE`, the bundle ID `9MTJ772CD8` and the new
     certificate.
2. Replace the files in `~/.config/apple/`.
3. `gh secret set` the three `IOS_*` secrets again.

If the profile is regenerated with the same name, nothing in the repository changes.
