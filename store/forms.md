# Store forms: what to answer

These answers match what the app does: no ads, no accounts, no network requests by the game, one
non-consumable purchase behind a parental gate. One exception: counting a code a parent enters in the
app (#174, #163). The release flags `'app-code-tellen'` and `'app-code-ios'` are `true` on `main`, so
**every store version from 1.19.2 on counts a code**, on Android and on iOS: Data safety and App Privacy
take the answers under [When the app counts a code](#when-the-app-counts-a-code-174) and
[When the iOS app takes and counts a code](#when-the-ios-app-takes-and-counts-a-code-163-174), filled in
before 1.19.2 goes to review (Mark's "ingevuld"). If the app changes, check these again. The store forms change wording now and then; the answers below are the facts
to map onto them.

## Google Play Console

### Target audience and content (Families)

- Target age groups: **5 and under** and **6-8**. Optionally 9-12. Choosing ages under 13
  puts the app under the Families policy, which it meets: no ads, no third-party SDKs, no data
  collected, purchase behind a parental gate.
- Could the app unintentionally appeal to children? Not applicable (it is meant for children).
- Ads: **No, my app does not contain ads.**
- Teacher Approved: optional, may be left off.
- The review card (`'review-vraag'`, not in an app yet): no SDK, no data, nothing to change in Data safety. Its "Ja,
  review" opens the Play Store page after a purchase or a code behind the gate; the In-App Review API is not used
  ([the review card](../docs/reference/full-version.md#the-review-card)).

### Content rating (IARC questionnaire)

- Category: **Game**.
- Violence, fear, sexuality, nudity, language, controlled substances, crude humour: **No** to all.
- Gambling or simulated gambling: **No**. Real-money gambling: **No**.
- Users can interact or exchange content: **No**. Shares the user's location: **No**.
- In-app purchases or digital goods: **Yes**.
- Expected result: PEGI 3 / ESRB Everyone / USK 0, with the "In-app purchases" notice.

### Data safety

Two versions. Up to 1.19.1 (built with the release flag `'app-code-tellen'` off) the answers in the
first list held. **From 1.19.2**, the first Play release built with that flag `true` (issue #174), the
form has the answers under [When the app counts a code](#when-the-app-counts-a-code-174), filled in
**before** that release is sent for review. The first list stays as the record of before, and for a
version built after a kill of the flag (over-declaring is allowed, under-declaring is not).

- Does your app collect or share any of the required user data types? **No.**
- That ends the form. The app has no account, so no account-deletion URL is needed.
- About Google Play Billing: the app only learns on the device whether `unlock_all` is owned.
  The payment itself is Google's. Check Play's current help text on billing data when filling
  this in; as of writing it does not ask developers to declare data that only Google Play's
  own billing system collects.
- About save data: progress, settings and the purchase cache stay on the device, in Capacitor
  Preferences (SharedPreferences). Android Auto Backup copies them to the user's own Google
  account backup; the developer never receives them. Play's Data safety help treats data that
  only leaves the device through the user's own Android backup as not collected; check the
  current wording when filling the form in.

- About the camera (permission `android.permission.CAMERA`, not required): used only by
  Settings › Move progress, to read a progress QR code shown by another device. No image is kept
  or sent, nothing leaves the device. Play's Data safety form asks about data the app *collects
  or shares*; reading a QR code on the device is neither. Photos and videos: **not collected**.
  If Play asks why the app needs the camera (sensitive-permission declaration or the Families
  checklist): "To scan a QR code with the child's game progress from another device, moving it
  without an account or internet. Optional; pasting the code works too."

- About the microphone (permissions `android.permission.RECORD_AUDIO` and
  `MODIFY_AUDIO_SETTINGS`, feature `android.hardware.microphone` not required): used only by the
  game Papegaai (Parrot), only while the child records (at most 10 s), after the parental gate the
  first time on a device. The sound stays in memory on the device, is never stored and never
  leaves the device (no network code in the game; `tests/papegaai.test.js` checks it). Play's
  Data safety form asks about data the app *collects or shares*, and data processed only on the
  device is not "collected". Audio (voice or sound recordings, music files, other audio):
  **not collected, not shared**. If Play asks why the app needs the microphone: "The game Parrot
  repeats what the child says, in funny voices. The recording is made only while the child holds
  the button, stays in memory on the device, is never stored or sent, and is gone when the game is
  closed. A parent allows it once behind a parental gate."

#### When the app counts a code (#174)

What leaves the device: when a parent enters a Bazibo code in the app (behind the parental gate), one
HTTPS request to our own server (`api.westerweel.work/bazibo/activate`, internetnl-cli) with the
code and a random 128-bit install id made by the app (not derived from the device, not the
advertising id). Nothing else, nothing at any other moment, nothing shared with anyone. The
server keeps per code id an HMAC of the install id and two dates, to allow at most 10 devices per
code (fraud prevention); the code id is the one the website's purchase made. In Google's taxonomy:

- Data collection and security:
  - Does your app collect or share any of the required user data types? **Yes.**
  - Is all of the user data collected by your app encrypted in transit? **Yes.**
  - Which of the following methods of account creation does your app support? **My app does not
    allow users to create an account.**
  - Do you provide a way for users to request that their data is deleted? **Yes**: by mail to
    hallo@bazibo.nl; we then remove that code's device rows on the server (code id, hash, dates).
    There is no account, so no account-deletion URL.
- Data types to tick:
  - **Device or other IDs** › Device or other IDs (the random install id).
  - **Financial info** › Purchase history (the code: it stands for a purchase made on the website).
- For each of the two, the same answers:
  - Is this data collected, shared, or both? **Collected** (not shared).
  - Is this data processed ephemerally? **No.**
  - Is this data required for your app, or can users choose whether it's collected? **Users can
    choose whether this data is collected** (only when a parent enters a code; buying through
    Google Play sends nothing).
  - Why is this user data collected? **App functionality** and **Fraud prevention, security, and
    compliance.** Nothing else (no Analytics, no Advertising or marketing, no Personalization).
- Families: a random install id is none of the identifiers the Families policy forbids sending from
  children (AAID, SIM serial, build serial, BSSID, MAC, SSID, IMEI, IMSI), and it is sent only after
  the parental gate.

### App access, ads, government apps, financial features, health

- App access: **All functionality is available without special access.**
- Ads: **No.** Government app: **No.** Financial features: **None.** Health: **None.**

### Privacy policy URL

https://bazibo.nl/nl/privacy/ (Dutch listing) and https://bazibo.nl/en/privacy/ (English). Play
holds one URL for the app: use https://bazibo.nl/en/privacy/, or the language-neutral
https://bazibo.nl/privacy/, which sends a reader to their own language.

### Terms of service URL

https://bazibo.nl/en/terms/ (Dutch: https://bazibo.nl/nl/voorwaarden/)

### Trader status (EU Digital Services Act)

- Bazibo is sold by a business (Westerweel Work, KvK), so the answer is **"Ja, ik ben een
  handelaar" / "I am a trader"**.
- The trader details Play shows in the EU (name, address, phone number, email) come from the
  developer account and payments profile. Use **hallo@bazibo.nl** as the contact email.

## Apple App Store Connect

### App Privacy (the "nutrition label")

- Do you or your third-party partners collect data from this app? **No, we do not collect data
  from this app.**
- The label then reads **Data Not Collected**. Purchases are handled by Apple and do not count
  as collection by the developer. Save data sits in UserDefaults on the device and is part of the
  user's own iCloud or computer backup, which the developer never sees.
- The camera (`NSCameraUsageDescription` in `ios/App/App/Info.plist`) only reads a progress QR
  code on the device; nothing is kept or sent, so it adds nothing to the label.
- The microphone (`NSMicrophoneUsageDescription` in `ios/App/App/Info.plist`) is used only by
  Papegaai while the child records; the sound stays in memory on the device and is never stored
  or sent, so it adds nothing to the label (Audio Data: not collected).
- Privacy policy URL: https://bazibo.nl/en/privacy/
- Terms of service: Apple's standard EULA applies unless a custom one is set; our terms page is
  https://bazibo.nl/en/terms/ (can go in the app description or as a custom EULA).
- Trader status (EU DSA): **trader**, with the same business details and hallo@bazibo.nl.

#### Before 'app-code-ophalen' or 'apparaten-vergeten' goes live (one code for all our apps, 16 Dec 2026)

Both flags are `'test'` (behind `'app-code-ophalen'` ('test') and `'apparaten-vergeten'` ('test')): no store build sends
any of this yet. Before either is `true` in a version that goes to a store, update Data safety here and App Privacy
below ([one code, all apps](../docs/reference/one-code-all-apps.md)):

- `'app-code-ophalen'`: on a parent's tap (Settings › Voor ouders, behind the gate), one HTTPS request to
  `api.westerweel.work/bazibo/store-claim` with only the purchase token (Google Play) and the package and product id.
  Purpose: issuing the Bazibo code for that purchase. Not linked to the child; no device information, no account.
  Data safety: **Financial info › Purchase history** (already ticked for the code) now also covers the purchase token;
  collected, not shared, users choose (only on that tap), purposes **App functionality** and **Fraud prevention**.
- `'apparaten-vergeten'`: on a parent's tap, the code, the random install id and the app's name to
  `api.westerweel.work/bazibo/devices/forget`, so the server forgets device rows. The same two data types as the count
  above (Device or other IDs, Purchase history), the same answers; nothing new to tick, but say in the privacy policy
  (done, behind the flag) that a parent can remove devices.

#### When the iOS app takes and counts a code (#163, #174)

With `'app-code-ios'` and `'app-code-tellen'` both `true` in the version that goes to review (so from
1.19.2; up to 1.19.1 the label above, **Data Not Collected**, held), the iOS app sends, once per code a
parent enters, the code and a random install id to our server (`api.westerweel.work`), for at most 10
devices per code. Then, before that version is submitted:

- App Store Connect › App Privacy › Get Started / Edit:
  - Do you or your third-party partners collect data from this app? **Yes, we collect data from
    this app.**
  - Data types: **Identifiers › Device ID** (the random install id) and **Purchases › Purchase
    History** (the code, which stands for a purchase on the website).
  - For each: purpose **App Functionality** only (Apple counts fraud prevention under it); linked to
    the user's identity: **Yes** (conservative: the code id leads back to the Stripe payment, which
    has the buyer's email); used for tracking: **No**.
  - The label then reads "Data Linked to You: Identifiers, Purchases" and no "Data Used to Track You".
- `ios/App/App/PrivacyInfo.xcprivacy`, `NSPrivacyCollectedDataTypes`: one `dict` per type,
  `NSPrivacyCollectedDataTypeDeviceID` and `NSPrivacyCollectedDataTypePurchaseHistory`, each with
  `NSPrivacyCollectedDataTypeLinked` true, `NSPrivacyCollectedDataTypeTracking` false and
  `NSPrivacyCollectedDataTypePurposes` = `NSPrivacyCollectedDataTypePurposeAppFunctionality`
  (`tests/native.test.js` fails when the flags are both on without them). Done in the same change that
  turned the flags on.
- With `'app-code-ios'` on but `'app-code-tellen'` off the code is checked on the device only and
  the label stays **Data Not Collected**.
- Behind `'app-code-ophalen'` ('test'): before it is `true` in a version for review, App Privacy's **Purchases ›
  Purchase History** must also cover the App Store transaction id the app sends to `api.westerweel.work/bazibo/store-claim`
  (purpose App Functionality, issuing the code; not used for tracking; not about the child), and `PrivacyInfo.xcprivacy`
  keeps `NSPrivacyCollectedDataTypePurchaseHistory`. Behind `'apparaten-vergeten'` ('test'): the forget call sends the same
  types as the count (Device ID, Purchase History); nothing new to declare.

### Age rating

- Answer **None / No** to every content question: violence, horror, mature themes, medical,
  alcohol and drugs, gambling, contests, sexual content, profanity.
- Unrestricted web access: **No**. User-generated content, messaging or chat: **No**.
- In-app purchases: declared through the product, not the questionnaire.
- Expected result: **4+**.

### Kids category

- **Not for 1.16.0**, the first App Store version (2 Dec 2026). Once an app has been Made for Kids,
  Apple keeps the Kids rules on it for good. So the first version goes without it, and Mark decides
  ([#166](https://github.com/MWest2020/bazibo/issues/166)). Mark decided on 25 Dec 2026 (mail, 00:03): "kids ja", for the
  next iOS version (1.21.2 or later); the change in App Store Connect is the age rating declaration's `kidsAgeBand`
  (App Information › Age Rating › Made for Kids), not a primary category. Mark's permission for an agent to set it through
  the API on the new version: mail of 25 Dec 2026, 11:30, "Ja, mag toestemming." (iOS 1.22.0; see
  `store/release-notes.md` for what happened). The facts:
- Made for Kids: **Yes**, age band **6-8** (every game with an age range covers 6-8, one does not reach 5 and under; the
  learning content maps to US grades 1-2, Common Core 1.MD.B.3, 1.OA.C.6, 2.MD.C.8).
- The guidelines for Kids apps are met:
  - no third-party analytics or ads;
  - purchases and any link out of the app sit behind a parental gate (`web/js/parental-gate.js`); from 1.22.0
    (`'app-vraag-ouder'`) a child at a padlock sees only "Vraag een ouder" (no price, no buy button) and the gate asks a
    number written out in words to type in digits, which a child of 6-8 cannot read yet;
  - nothing is collected about the child, and nothing goes to third parties; the one thing sent is to our own server,
    when a parent enters a code (behind the gate): the code and a random install id, declared above as Device ID and
    Purchase History.
- The microphone (Papegaai) is asked for only after the parental gate, the first time on a device.
- The links that leave the app are buttons behind the parental gate, then Safari: the maker's line (westerweel.work),
  Instagram (Settings › Voor ouders) and, from 1.22.0 (`'app-code-link'`, #540), "Zie welke apps" to
  westerweel.work/code/ where a code is already entered. The privacy page inside the app is a local page, and its email
  address is plain text, not a link.
- The review card (`'review-vraag'`) shows no card of ours in the iOS app (guideline 5.6.1) and changes nothing in App
  Privacy. Only if the plugin for Apple's own request (`InAppReview`) is ever added: Apple's prompt is Apple's, nothing
  reaches us; check App Privacy and `PrivacyInfo.xcprivacy` again in that PR.

### Export compliance

- The app uses no encryption of its own. `ITSAppUsesNonExemptEncryption` is `false` in
  `ios/App/App/Info.plist`, so App Store Connect does not ask on every build.

### In-app purchase

- Type: **Non-Consumable**. Product ID: `unlock_all`. App Store Connect id `6842342153`
  (made 3 Dec 2026). Reference name "Volledige versie". Family Sharing: on.
- Price: € 0,99, Apple's price point nearest to € 1 (base country the Netherlands, price point
  `10010`; Apple equalises the other countries). Google Play sells it at € 1,00. Since 25 Dec 2026 (Mark: "Ja, voor vs
  mag dat. Eu 1 euro."): $0.99 in the US (base territory USA, manual) and € 1,00 (manual) in the 25 territories the App
  Store charges in euros; every other territory equalised from the US price, exactly as before. Google Play: $0.99 in the
  US (was $1.09), € 1,00 in its euro regions (already so). Tools: `tools/play_price.py`, and for the App Store the
  agent's `asc_price.py` (dry run, `--commit`, `--rollback` to base NLD € 0,99).
- Available in the same 174 countries as the app (all but China), and in new countries.
- Display name and description (Apple's limits: 30 and 55 characters):
  - nl-NL: "Volledige versie", "Alle spellen en levels, één keer betalen"
  - en-US: "Full version", "All games and levels, pay just once"
- One purchase opens every game in the app. Each game has a free part (Bubbels: levels 1-10; Dogudoku: 10 of its 48 puzzles; Picturedoku: 10 of its 60 puzzles; Vier op een rij: playing together and the easy and medium computer, the hard computer is in the full version; Slangetje: 10 of its 30 levels; Kleurplaten (Colouring): 10 of its 23 pictures and 3 mandalas; Klok kijken (Telling Time): every round of whole hours, half hours and the daily rhythm, the quarter, minute and 24-hour rounds are in the full version; Letters: every round of the first tier in all four kinds, the other tiers in the full version). The full version also adds random play: a "Random" card per difficulty in each game's level list (Bubbels, Dogudoku, Picturedoku, Slangetje, Klok kijken, Letters) makes a new board, puzzle or round on the device each time, and Kleurplaten makes endless new mandalas ("New (7+)" and "New (9+)"); locked without the purchase.
- App Store review notes for the version (App Review Information): "Bazibo is a free app for
  children from age 3: no ads, no account, no data collected, and it works offline. Each game has a
  free part; one non-consumable in-app purchase, 'Full version' (unlock_all), opens everything in
  every game. Buying and restoring sit behind a parental gate. There is no link out of the app and no
  other way to pay. The app follows the device language (Dutch or English); Settings switches it.
  The microphone is used only by the game Parrot (Papegaai) while the child holds the button, and the
  camera only by Settings > Move progress to read a QR code; both sit behind the parental gate (a
  multiplication written in words, for example 'seven times eight' = 56) and nothing leaves the
  device."
- With `'app-code-ios'` on (#163), add this to the version's review notes (App Review Information ›
  Notes), and give a working code in the same box (Mark mints one for review:
  `netnl-admin bazibo mint --mail mark@westerweel.work --ref app-review-<version>`, homelab runbook
  `bazibo-nl`):
  "Bazibo is a multiplatform service: the same full version is also sold on our own website,
  bazibo.nl, where a parent who buys it receives a receipt code. Under guideline 3.1.3(b)
  (Multiplatform Services) the app lets that parent use the content they already bought; the code is
  not a separate license key or a way to unlock features that are not for sale in the app (3.1.1): it
  only proves the purchase of exactly the item the app sells as its in-app purchase. Settings >
  'Already have a code? Enter it here' (Dutch: 'Al een code? Vul hem hier in'), behind the parental
  gate. The same full version remains available in the app as the in-app purchase 'Full version'
  (unlock_all, Non-Consumable, EUR 0.99), with Buy and Restore exactly as before. The app does not
  mention the website, a price for the code or any other way to buy, and has no link or button to a
  purchase outside the app; the code field is only for a code the parent already has (typed or
  pasted; there is no QR scanner for it). To check a
  code, the app sends the code and a random install number to our own server once, to allow at most
  10 devices per code; nothing about the child, no tracking. Test code: <the code>."
- The purchase's own review note (on the in-app purchase in App Store Connect): "Open Bubble
  Shooter, tap a locked level (11+), then 'For parents: buy'. The parental gate asks a
  multiplication written in words, for example 'seven times eight' = 56 (in Dutch: 'zeven keer
  acht'). The same offer is in Settings, 'More about the full version', which also has 'Restore
  purchase'. The app follows the device language (Dutch or English); Settings switches it."
- The purchase's review screenshot: `store/review-iap-en.png`, the offer card in Bubble Shooter on
  an iPhone 6.9" (1290x2796) with "For parents: buy" and "Restore purchase", made by
  `tools/store_shots.py --review`.
- Switched off (`IOS_STORE_PURCHASE = false`, docs/how-to/ios.md), the iOS app sells nothing and
  the review notes say so instead: "Everything shown in this version can be played; there is nothing
  to buy and no link out of the app."

## Screenshots and graphics

`uv run --with playwright --with pillow python tools/store_shots.py` regenerates:

| File | Use |
| --- | --- |
| `store/screenshots/<nl\|en>/play-phone-1080x1920/*.png` | Play phone screenshots (2-8 needed), per language |
| `store/screenshots/<nl\|en>/appstore-iphone-6.9-1290x2796/*.png` | App Store iPhone 6.9" (required), per language |
| `store/screenshots/<nl\|en>/appstore-ipad-13-2064x2752/*.png` | App Store iPad 13" (required while the app runs on iPad), per language |
| `store/feature-graphic-1024x500.png`, `store/feature-graphic-en-1024x500.png` | Play feature graphic (required), Dutch and English |
| `store/play-icon-512.png` | Play app icon (512x512, no alpha) |
