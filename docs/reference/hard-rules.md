# Hard rules in full

AGENTS.md lists every hard rule as a short imperative. This page keeps each one as it was written, with its reason, its date and the files and tests behind it.

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

## The rules in full

**Hard rules**
- No ads, no trackers, no analytics, no accounts, no third-party SDKs. Ever. Zero network
  requests outside the game's own origin; the CSP in `web/index.html` stays strict. One documented
  exception: when a parent enters a code, one POST to api.westerweel.work/bazibo/activate
  with the code and a random device id (Mark, 27 Nov 2026, for the website); if that could not reach the server, it
  is tried once more on a later start, and a code that came in through Voortgang overzetten is
  activated once at the next start of the receiving device (one more device). The apps (Android;
  iOS with `'app-code-ios'`, #163) do the same, and nothing else, behind the release flag `'app-code-tellen'`
  (`true` from the store version 1.19.2, after Mark's "ingevuld" for the store forms; issue #174; Mark's
  mail of 10 Dec 2026: "Mag, we tracken geen user-gebruik. codes voor unlock is een ander
  verhaal"): `web/js/app-csp.js` allows the app that one address, and while the flag is off main.js
  narrows the app to `connect-src 'self'` again (the app then checks a code offline only). No
  device information, no advertising id, never at any other moment. The CSP names that one address, not the whole host.
  One code for all our apps (Mark, 16 Dec 2026: "Ja bouwen. Straks moet een aankoop overal onze apps kunnen vrijgeven,
  zolang het niet in strijd is met de T&C van de stores. En we moeten een mechanisme hebben dat een code niet x keer
  gebruikt wordt, en daar moeten we duidelijk over zijn."): two more single addresses, both behind release flags that
  are `'test'` (not live). Behind `'apparaten-vergeten'` (web and apps): a parent's "Andere apparaten vergeten" or
  "Dit apparaat vergeten" (behind the gate) sends the code, the random device id, `"app": "bazibo"` and the scope to
  api.westerweel.work/bazibo/devices/forget; the activation body then also carries `"app": "bazibo"`. Behind
  `'app-code-ophalen'` (the apps only): a parent's tap on "Mijn code voor de website en andere apparaten" (Settings ›
  Voor ouders, behind the gate) sends only the store's purchase proof (Google Play purchase token, or the App Store
  `originalTransactionId`/`transactionId`, with the package and the product) to api.westerweel.work/bazibo/store-claim.
  `index.html` and `app-csp.js` name the three addresses; main.js takes each away again while its flag is off, and the
  store claim always on the website (`web/js/code-devices.js` `narrowConnect`). Neither flag turns `true` in an app before
  Play Data safety and App Store App Privacy say it (`store/forms.md`); details in
  [one code, all apps](one-code-all-apps.md). The only
  native additions are Capacitor, `@capacitor/preferences`, `@capacitor/app` (back button) and
  `cordova-plugin-purchase` (all MIT), with the store's own billing library. Never add a receipt server, RevenueCat or anything like it.
- No CDN and no build step. Any library is vendored with its licence and listed in `CREDITS.md`.
  Only CC0, MIT, BSD, Apache-2.0, or CC BY 4.0 with attribution shown in the app and on bazibo.nl
  (on the privacy pages; issue #22). Fonts may also be SIL OFL 1.1 (Mark, 21 Nov 2026): vendored
  in `web/fonts/` with `OFL.txt`, loaded by `@font-face` from that local file, listed in `CREDITS.md`.
  The one font now is Nunito as "Bazibo Sans" (`web/fonts/bazibo-sans.woff2`, made by
  `tools/subset_font.py`; budget 150 KB for all fonts). A tool's own font, never served or bundled, may live beside the
  tool with its `OFL.txt` and a CREDITS row, outside that budget: Fredoka in `tools/social/fonts/`
  for the social posts.
- Relative URLs only. Every visible string goes through `t()` (`web/js/i18n.js`, a game's own in
  `web/games/<id>/strings.js`) in Dutch, English and German (the `de` table at the end of each
  strings file; German is shown only while the flag `'taal-de'` is on (live since 8 Dec 2026), always "du", never "Sie";
  glossary and steps in [Deutsch](i18n-de.md), `tests/i18n-de.test.js`); French and Spanish likewise (the `fr`/`es` block at the
  end of each strings file, shown only while `'taal-fr'` / `'taal-es'` is on, always "tu" / "tú", [Français and Español](i18n-fr-es.md),
  `tests/i18n-fr-es.test.js`); Czech, Swedish and Turkish likewise (the `cs`/`sv`/`tr` block, shown only while `'taal-cs'` /
  `'taal-sv'` / `'taal-tr'` is on, live since 24 Dec 2026, always "ty" / "du" / "sen",
  [Čeština, Svenska, Türkçe](i18n-cs-sv-tr.md), `tests/i18n-cs-sv-tr.test.js`); Ukrainian likewise (the `uk` block, shown only
  while `'taal-uk'` is on, false and on the separate preview only since 2 Jan 2027, always "ти", never Russian,
  [Українська](i18n-uk.md), `tests/i18n-uk.test.js`); `npm test` fails on a missing key.
  The word games (Letters, Woordzoeker, Zweedse puzzel, Slangetje's letter levels, Egeltje's word
  rounds) have no German words yet and are hidden while the app speaks German (`hiddenForLang` in
  `web/js/games.js`). Short and
  friendly. Big touch targets. Brand name and tagline only in `web/js/brand.js`.
- One purchase opens every game; each game declares its free part in its `meta.js` (Bubbels:
  levels 1-10) and offers the full version at the end of it through the shell's `offerUnlock`.
  Never fake a purchase. (The one exception: the partner APK, the Android `partner` flavour for a
  hardware partner's devices without Google Play, has the full version built in by the build-time
  constant in its own `js/partner-build.js`, `fullBuiltIn` in `web/js/unlock.js`, Mark 9 Dec 2026:
  "die partner versie heeft alles"; null everywhere else, [partner APK](../how-to/partner-apk.md).)
  The full version is owned through a store purchase in the app
  (`unlock_all`, `web/js/billing-native.js`); on the web also a signed code bought through a
  Stripe Payment Link (Mark, 27 Nov 2026; `PAY_URL`, the live link; empty = "binnenkort"; never a test-mode link;
  price in `WEB_PRICE`; `web/js/unlock-code.js`, checked offline with WebCrypto Ed25519,
  activated once, revocable in `web/js/revoked.js`); never an external payment link, a price for
  the code or any way to buy it inside the app (Google Play's Payments policy, section 4). Both go
  through `createUnlock` (`web/js/unlock.js`), one `owned` flag; main.js builds the website's code
  adapter only when `webCodeAllowed(window)`, and all of its UI hangs on `unlock.kind === 'code'`
  (`tests/unlock-code.test.js`, smoke part `unlock`). One exception (Mark, 3 Dec 2026: a parent
  with a web code whose child uses an Android restricted profile, where Google Play cannot buy):
  the **Android app only** also takes a code a parent already has ("Al een code? Vul hem hier in",
  behind the gate, under the offer and in Settings), next to its Play purchase (`appCodeAllowed`,
  `withCodeEntry`; its UI hangs on `unlock.codeEntry`), checked offline and, with `'app-code-tellen'`,
  counted by the same one activation call as the website (#174); when Google Play cannot be reached the offer shows the code and a calm line instead of a
  buy button. The iOS app takes one too only with the release flag `'app-code-ios'` (issue #163; Mark's mail of
  10 Dec 2026: "Ja, dit willen we"; App Store guideline 3.1.3(b)): in Settings only, next to Apple's own
  purchase, never a word, link or button about buying outside the app; its offer, buy and restore stay
  Apple's own (`playCode()` in main.js keeps the Play fallbacks Android-only). Details and how to revoke a code:
  `docs/reference/full-version.md`; for parents and support: `docs/how-to/app-code.md`.
- Buying, restoring and any link that leaves the app go through the parental gate
  (`askParent` in `main.js`, logic in `web/js/parental-gate.js`). Store rules for kids' apps
  require it. On the website that includes the payment link and entering a code (the
  child's offer card keeps only OK; the parents' way in is the small button under it, and
  "Voor ouders: ik heb een code" in Settings, built by `main.js` for the code adapter only); only the
  mail's `#unlock=` link needs no gate. The card before the payment page says how it works in four
  numbered steps (`code.step1`-`4`, Mark: "als de flow maar duidelijk is") and one line where
  the code works and where not (`code.where`; Mark, 3 Dec 2026: "dat de code enkel werkt voor het
  type device"; the terms pages have the table "Waar werkt mijn aankoop?"). The privacy page shows the email address as plain text, not as a link.
- The store links on bazibo.nl ("Download in Google Play", "Download in de App Store"; on the home
  screen under the tiles, on Plannen / Roadmap and on the language pages /nl/, /en/, /de/) are for parents on the website only: they ship
  `hidden` inside a `data-store-links` block and `web/js/store-links.js` shows them only when it is
  not the app (`inApp`: the Capacitor bridge, https://localhost or capacitor://localhost). The same
  goes for `data-web-only` blocks (the web code on the privacy and terms pages). The
  home screen's links go through the parental gate too. `tests/store-links.test.js` checks that
  every Play and App Store link in `web/` ships hidden. The App Store link (`APP_STORE_URL`,
  https://apps.apple.com/app/id6842174422, since 17 Dec 2026) has no country (Apple sends a visitor to
  their own store) and, like the Play link, no tracking parameters.
  The one exception in an app, Mark's request of 1 Jan 2027 ("can we do a popup in bazibo after full version unlock
  asking to review?"), only behind `'review-vraag'`: the review card right after a purchase or a new code (both behind
  the gate) may open Bazibo's Play Store page from the Android app ("Review schrijven"); the iOS app shows no card of ours
  (App Store guideline 5.6.1), and nothing in either app links the other store
  ([the review card](full-version.md#the-review-card)).
- Screen readers work (Mark, 3 Dec 2026: "dit is uniek dit moeten we ook houden"): real buttons
  with names, pictures `aria-hidden`, `aria-live` for what changes in play, visible focus, reduced
  motion, inactive text in `--bz-ink-quiet` (never faded text). The smoke part `a11y` (axe-core)
  checks every game's first screen and more; a new game or screen passes it without an entry in
  `tests/a11y-baseline.json`, which only shrinks (`docs/explanation/accessibility.md`).
- Seasonal or animated themes (Mark's mail of 28 Dec 2026, 09:45, after the Play vitals of Kerstsfeer: "Sneeuw is
  leuk, thema zeker zo nu en dan, maar dit moeten we altijd in het achterhoofd hebben. Op elk platform."): a theme or
  decoration that moves idles while nobody touches the screen (no continuous full-screen redraw; `restAfterIdle`,
  `'kerst-rustig'`), stands still with reduced motion, and its GPU and redraw cost is measured on the website, Android
  and iOS before it goes live. Why: the falling snow made the Android WebView draw every frame while a menu was open,
  and the Adreno GPU crashes and ANRs rose about fourfold with it ([Android vitals](android-vitals.md)).
- Calm: no timers, nothing harder by speed, never "wrong" (every game; stars count mistakes or
  extra tries, never time). The one documented exception is Kleurenkermis's Race mode (Mark, 26 Nov
  2026: race as an option in this game only, "we kunnen de race een speloptie maken"): picked in its
  menu (Rustig stays the default), in the full version, the first right tap wins a question's point;
  even there a wrong tap only pauses that child (`PAUSE_MS`), never costs points, with no harsh sound
  and no red flash, and the end places everyone cheerfully. No other game gets a race or a clock
  without Mark. The one clock a child sees is Rustig stoppen's zandlopertje (Mark, mail of 15 Dec 2026, 15:47: "ik
  vroeg een zandloper als klok. Bijna op: je vriendjes gaan slapen. zandloper leeg. spelletje afmaken en daarna:
  iedereen slaapt."): only while a parent set a play time (flag `'ouders-speeltijd'`), sand only, never a number, a
  ticking or a flash; it changes nothing in any game.
- Save data only through `web/js/storage.js`: one versioned document (Preferences in the apps,
  localStorage on the web). A new game adds a section under `games`; a format change raises
  `version` and adds a step to `migrate()`. Never drop fields you do not know (a newer app
  version may have written them), never delete the old keys.
- Voortgang overzetten (`web/js/transfer.js`): anything that comes in through a QR code or pasted
  text is untrusted. It is checked (size, checksum, the shape of every value; `sanitizePayload`)
  before it reaches the save, and the store purchase never travels (the website's unlock code
  does, as `unlockCode`, checked for its exact shape and verified again on the other device; the
  iOS app keeps it only with `'app-code-ios'`, the Android app keeps it unactivated and sends its own on). A new game section with new kinds
  of values needs a rule in `sanitizePayload`, or that part is dropped on transfer.
- Papegaai's recording never leaves the device and is never saved (Mark, 20 Nov 2026). It lives in
  memory only (`web/games/papegaai/sound.js`) and is dropped when the child leaves the game or the
  app goes to the background. Nothing in `web/games/papegaai/` may use `storage.js`, browser
  storage, the network, the transfer code, files or analytics (`tests/papegaai.test.js` fails on
  it). The microphone is asked for only when the child presses record, the first time on a device
  behind a one-line card and `askParent`; only that yes is kept (`settings.micGate`, never
  transferred). The microphone is on only while recording. A refused or missing microphone gives a
  calm card and nothing else changes. No speech synthesis and no recorded voices of others: every
  voice is the child's own recording, changed on the device.
- **No spoken voice in any game** (Mark, 13 Nov 2026: the children did not like the robot voice; Letters' Piper
  voice was removed, #28): no speech synthesis, no recorded voices; speech comes back, recorded or generated, only
  with Mark. The one exception is **Voorlezen** (Mark, 15 Dec 2026, on a request of Ipse de Bruggen's day care,
  "cliënten willen graag zelfstandig de instructie horen, als ze minder goed kunnen lezen": "Kunnen we dit maken,
  en afschermen in het ouder / setting portaal?"): `web/js/voorlezen.js` and `voorlezen-ui.js`, release flag
  `'voorlezen'`. Off by default; only a grown-up turns it on, in Settings › Voor ouders › Voorlezen behind
  `askParent`. It reads only what a child is told to do: a game's how-to card (`showOverlay`'s `speak`), the
  play screen's instruction line (`PLAY_LINES`) and a menu's explanation (`speakerFor`), on a tap of the speaker
  button, or a how-to card as it opens with "Aan, en meteen voorlezen", and one line by itself: Tafels › Blikjes
  spuiten's kind answer after a can that is not the answer (Mark, 15 Dec 2026: "Verkeerd blikje is uitkomst vertellen
  en nee... dat is niet het juiste antwoord"; `say`, given to Tafels only). Never the parental gate, an offer, a
  price or Settings, and never in Papegaai (a voice from the device would be recorded). The voice is Bazibo's own
  (Mark, 15 Dec 2026, after trying it: "Ik hoor de stem niet voor de uitleg. mind you: is dit mogelijk in
  nederlands?"): the games' sentences spoken in advance, offline, with Piper and voices trained on CC0 or
  public-domain recordings, or a CC BY one credited on the Voorlezen screen and the privacy pages (Nathalie, whose base
  model was trained on CC BY 4.0 Hi-Fi TTS: Mark's "top" on #536, 23 Dec 2026; `CREDITS.md`), shipped as files in `web/voorlezen/` and fetched only from the app's own
  files when needed (`web/js/voorlezen-clips.js`); where it has no line, the device's own voice through
  `speechSynthesis`, only a voice with `localService` (never one that sends the text to a server). Nothing made or
  sent at run time, nothing stored but the choice (this device, never transferred), nothing counted. It stops when the card
  closes, the screen changes and in the background (`tests/voorlezen.test.js`, smoke part `voorlezen`).
- Kleurplaten › **Van een foto**'s photo never leaves the device and is never saved (Mark, 4 Dec
  2026; `docs/games/kleuren.md#van-een-foto`): a camera stream only after `askParent` (every visit),
  one frame into a canvas that is never in the page, the camera stopped, the canvas emptied to 0 x 0,
  the pixels and every grid overwritten with zeros once the three drawings are made
  (`captureFrame` in `web/games/kleuren/foto.js`); no file input, no EXIF, no ImageBitmap of the
  photo. Nothing in `foto*.js` may use `storage.js`, browser storage, the network, a log, a worker or
  run-time imports (`tests/foto.test.js` fails on it), and the drawing is not saved either. The
  drawing has no colour of the photo, and the detail levels (`DETAIL` in `foto-lijnen.js`) are a
  frozen table whose highest step stays abstract (eyes, nose, mouth and hair texture never come back;
  the tests draw faces and check). Only the drawing is printed, copied or downloaded.
- **Over Bazibo** (Settings › Over Bazibo, `#screen-about`, `about.*` strings; Mark, 2 Dec 2026):
  Mark's own words from his answers to a journalist, first person, his first name only, his son
  only as "mijn zoon", nothing he did not say (`docs/explanation/about.md`). The mail address is
  plain text, never a `mailto:` link; the privacy link is a page of the app itself. Not behind the
  gate (the settings are not either). Smoke part `about`.
- **Vragen en klachten / Questions and complaints** (`web/nl/vragen/`, `web/en/help/`; Mark, 4 Dec
  2026: "bij privacy etc mag een klachtenprocedure, een eventuele FAQ"): a parents' page with a short
  FAQ and the complaints procedure (mail hallo@bazibo.nl as plain text, an answer within 5 working
  days, refunds through the store or through us), linked from Settings ("Vragen en klachten",
  `#help-link`), the privacy and terms pages. What it says about buying is `data-sales`, about the
  website's code `data-web-only` (the answer "Mijn code werkt niet op een ander apparaat", fixed from
  Android 1.17.0, is website only: no word about the website in the app, as after #184). The foot of
  the home screen and of Settings says "© 2026 westerweel.work" (`footer.madeBy`), a button (no bare
  link out of the app, kids' store rules) that opens westerweel.work only through `askParent`; in the app it leaves as a top-level navigation, which Capacitor
  hands to the system browser (never `window.open`). Smoke part `maker`.
- **Voor ouders: Volg Bazibo op Instagram** (Settings, `#setting-parents`; Mark, 9 Dec 2026: "misschien in de
  settings pagina doorverwijzen naar onze instagram? eventueel achter ouder lock?"; flag `'ouders-instagram'`): a button,
  not a link, that opens `INSTAGRAM_URL` (`web/js/store-links.js`, exactly https://www.instagram.com/bazibo_app/, no
  tracking parameters) only through `askParent`, then `openOutside` like the maker's line (in the app the system browser
  or the Instagram app). Nothing of Instagram is embedded or loaded (no script, picture, logo or SDK; the CSP does not
  name it) and nothing counts the tap. The account it opens must never link a GoFundMe (Bazibo never asks for
  donations; 9 Dec 2026 the bio's website was a gofund.me link, so the flag stayed `'test'` until that was gone; gone and
  the flag `true` on 17 Dec 2026, Mark's "go live"; if a GoFundMe link comes back, kill the flag).
  `tests/ouders-instagram.test.js`, smoke part `ouders_instagram`.
- **Every level can be finished** (Mark, 1 Dec 2026, after Treintje's walls in #137 shipped
  puzzles that could not be solved). Every game with levels, puzzles or rounds has a completability
  test, `tests/<id>.solvable.test.js`, that proves **every** level it ships or generates can be
  finished under the game's own rules: a solver, or a scripted playthrough using the game's own
  rules module (all of `levels.json`/`puzzles.json`, and the generator over enough seeds per tier
  and age to cover every option it has, not a sample of a few). `tests/completability.json` lists
  every game as having levels or not (with the reason), and `tools/check-completability.mjs` fails
  CI for a game in neither list or a level game without its file; `pending` there is the list of
  1 Dec 2026 (issue #146), and a game only ever leaves it.
- **Every new game is played start to finish in a browser** by `tests/smoke.py` on a 390x844
  phone, by real taps and drags: from the home tile through its menu to the win card (or the end
  of a round for a game without one), before its PR merges.
- **A PR that adds or changes level content shows its solver passing**: the PR adds or updates
  the game's `tests/<id>.solvable.test.js`, and CI's completability step (`--changed-from`) runs it
  again and puts the result in the job summary. A reviewer does not approve level content without
  that line. Changing a generator or rules module counts as changing level content.
