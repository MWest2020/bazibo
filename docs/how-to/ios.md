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
  has (3 Dec 2026, `appCodeAllowed`); the iOS app does not (issue #163, default no).
- The purchase code is already there. `web/js/billing-native.js` uses `cordova-plugin-purchase`
  (MIT), which talks to StoreKit on iOS:
  - the product is `APPLE_APPSTORE`, `unlock_all`, `NON_CONSUMABLE`;
  - the purchase is delivered and finished on the device, with no receipt server
    (`needAppReceipt: false`);
  - ownership comes from the store's own record, and "Aankoop herstellen" is `restorePurchases`.
- Until then the iOS app (TestFlight and the first App Store version, 1.16.0) is the free part only:
  `IOS_STORE_PURCHASE = false` in `billing-native.js`.
  - The iOS app then gets no billing adapter at all (`storePurchaseAllowed`).
  - There is no buy or restore button, and no full-version block in Settings.
  - It shows the free part as the whole app (`web/js/free-only.js`, the class `free-only` on
    `<html>`). Apple reviews visible content that cannot be bought as an incomplete app (guidelines
    2.1 and 3.1.1). So:
    - there is no "Volledige versie" fold, no locked choice and no padlock (`style.css`);
    - Over Bazibo leaves out the line about the €1 (`data-sales`);
    - the parents' pages (privacy, terms) leave out their purchase blocks (`data-sales`, hidden by
      `hideSales` in `store-links.js`), and Settings has no link to Plannen;
    - the end of a free part has no "last free round" line;
    - its "Meer levels" button is called "Kies er nog een" and goes back to the menu, with no offer.
  - There is no code entry and no link to buying outside the app.
  - Android and the website are unchanged.
  - `tests/purchase.test.js`, `tests/free-only.test.js` and the smoke part `ios`
    (`tests/smoke.py ios`) check this.
- The App Store listing names no full version either. `store/listing-*.md` has a separate "App
  Store description" while the purchase is off (`tools/store-to-fastlane.mjs` uses it for iOS).
- When the purchase is turned on, three things go together:
  - `IOS_STORE_PURCHASE = true`;
  - the free-only mode then switches itself off;
  - the App Store description section is removed, so the App Store gets the normal description
    again (`tools/store-to-fastlane.mjs` falls back to it; `tests/store.test.js` asks for the
    section only while the switch is off).
- Before the purchase can work, Mark does three things in App Store Connect:
  1. **Business › Agreements**: sign the Paid Apps agreement.
  2. **Business**: fill in the bank account and the tax forms.
  3. Enrol in the **App Store Small Business Program**, so Apple takes 15% instead of 30%.
- After that, the agent does the rest:
  1. Create the Non-Consumable `unlock_all` in App Store Connect › the app › Monetization ›
     In-App Purchases, with the price point closest to € 1, Dutch and English texts and a review
     screenshot.
  2. Set `IOS_STORE_PURCHASE = true` (one PR), and test buying, restarting and "Aankoop
     herstellen" in TestFlight with a sandbox account.

  The purchase goes to review together with the first App Store version.
- Rule 3.1.3(b) (multiplatform services) would let a code bought on the website also open the
  iOS app, but only if the app offers the in-app purchase too and never links to buying outside
  the app. Today no app accepts a code at all (AGENTS.md hard rule). Changing that is Mark's
  decision and a separate change.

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
