# AGENTS.md

**Bazibo** (repo and package still called bubbels): play-and-learn games from age 3, for kids of
all ages (each game keeps its own age levels), one €1 purchase for everything. A static web app in
`web/` (shell in `web/js/`, each game in `web/games/<id>/`), wrapped with Capacitor for Android and iOS.

The rules every change must keep; a rule here wins over a doc. Detail and history are in `docs/`
(index at the end): read the page for what you touch. Each hard rule in full, with its date and
Mark's words: [hard rules in full](docs/reference/hard-rules.md).

## Hard rules

### Privacy, network, CSP

- No ads, trackers, analytics, accounts or third-party SDKs. Ever. Zero network requests outside the
  app's own origin; the CSP in `web/index.html` stays strict and names single addresses, never a whole host.
- The one exception: when a parent enters a code, one POST to `api.westerweel.work/bazibo/activate`
  with the code and a random device id. If it cannot reach the server, it is tried once more on a later
  start; a code that came in through Voortgang overzetten is activated once at the next start of the
  receiving device. The apps (Android; iOS with `'app-code-ios'`) do the same and nothing else, only
  behind the flag `'app-code-tellen'` (`web/js/app-csp.js` allows that one address; with the flag off
  main.js narrows the app to `connect-src 'self'`). Both flags are `true` from the store version 1.19.2,
  declared in Play's Data safety, App Store App Privacy and `PrivacyInfo.xcprivacy` (`store/forms.md`). No device information, no advertising id, never at any other moment.
- One code for all our apps (Mark, 16 Dec 2026; [one code, all apps](docs/reference/one-code-all-apps.md)), two more
  single addresses, each only behind its flag (both `'test'`; with a flag off main.js narrows the CSP so its address is
  unreachable, `code-devices.js narrowConnect`): behind `'apparaten-vergeten'` a parent's tap (behind the gate) sends the
  code, the random device id, `"app": "bazibo"` and a scope to `api.westerweel.work/bazibo/devices/forget`; behind
  `'app-code-ophalen'` the apps send, on a parent's tap in Settings › Voor ouders behind the gate, only the store's
  purchase proof (Play purchase token or App Store transaction id, package, product) to
  `api.westerweel.work/bazibo/store-claim`. Never anything about the child or the device. Before either flag is `true` in
  an app: Play Data safety and App Store App Privacy updated (`store/forms.md`). In the apps that card names no price, link or
  buying elsewhere; the website is plain text.
- Native additions are only Capacitor, `@capacitor/preferences`, `@capacitor/app` and
  `cordova-plugin-purchase` (with the store's own billing library). Never a receipt server,
  RevenueCat or anything like it.
- Inline `style` attributes are blocked by the CSP: set styles through `el.style`, never in an HTML
  string. Drawings that go into a canvas use a `data:` URL; `blob:` is not allowed.
- Papegaai: the recording never leaves the device and is never saved: memory only (`sound.js`),
  dropped when the child leaves the game or the app goes to the background. Nothing in
  `web/games/papegaai/` uses `storage.js`, browser storage, the network, the transfer code, files or
  analytics (`tests/papegaai.test.js`). The microphone: asked only when the child presses record, the
  first time behind a one-line card and `askParent` (only that yes is kept, `settings.micGate`, never
  transferred), and again through card and gate whenever the permission is back to 'prompt'
  (`askFirst`); on only while recording; while it is (being) opened the voice and sound buttons do
  nothing (no offer card over a live microphone); a failed start closes the stream (`startCapture`);
  refused or missing gives a calm card, nothing else changes.
  Every voice is the child's own recording changed on the device. Never `shell.tap()` or
  `sfx.unlock()` while recording.
- Kleurplaten › Van een foto: the photo never leaves the device and is never saved. Camera only after
  `askParent`, every visit; one frame into a canvas never in the page, then the camera stopped, the
  canvas emptied to 0 x 0 and every pixel and grid zeroed (`captureFrame`); no file input, EXIF or
  ImageBitmap. Nothing in `foto*.js` uses `storage.js`, browser storage, the network, a log, a worker
  or run-time imports (`tests/foto.test.js`). The drawing is not saved, has no colour of the photo, and
  `DETAIL`'s highest step stays abstract (no eyes, nose, mouth or hair texture). Only the drawing is
  printed, copied or downloaded.
- Lachspiegel: the camera never leaves the device and nothing of it is kept. Camera only after the card
  "De camera blijft op dit toestel. Er wordt niets bewaard of verstuurd." and `askParent`, once per visit to
  the game; the front camera, video only (`audio: false`); frames go from the video into a WebGL texture or
  2D strips and onto the screen, never read back (no `toDataURL`, `toBlob`, `getImageData`, `readPixels`,
  `captureStream`, `MediaRecorder`, `ImageCapture`), and nothing in `web/games/lachspiegel/` uses `storage.js`,
  browser storage, the network, a log, a worker or run-time imports (`tests/lachspiegel.test.js`). The camera
  stops on Klaar, back, any other screen, the background and `pagehide`. No photo button, sharing or gallery;
  no face detection; only funny distortions, never thinner, fatter, smoother or prettier. Website only
  (`meta.webOnly`, `shownHere`): never in the apps before a store release with a new iOS camera text.
- Gevoelens: nothing about how the child feels, or what the child picked, is stored or sent (saved:
  only `stars` and `howSeen`; no browser storage, network or analytics in the folder). "Hoe voel jij je
  vandaag?" is never stored, sent or kept after its card; "Teken een gevoel" is kept only if the child
  saves it in Tekenen's album, never with the feeling, and is never judged or recognised (nothing
  reads its pixels).
- DJ-set's recorded set stays on the device, never sent. Beweegdisco uses no camera or microphone.
- The co-op spike (`?test&coop` only): no server, no STUN or TURN (`iceServers: []`), nothing saved;
  the QR code is untrusted (only local host candidates, every field checked); only moves travel,
  judged by both phones; everything closes on leaving and in the background.

### Dependencies, licences, fonts

- No CDN and no build step: `web/` ships as it is. Libraries are vendored with their licence and
  listed in `CREDITS.md`: only CC0, MIT, BSD, Apache-2.0, or CC BY 4.0 with attribution shown in the
  app and on bazibo.nl's privacy pages. Fonts may also be SIL OFL 1.1, vendored in `web/fonts/` with
  `OFL.txt`, loaded locally by `@font-face`, in `CREDITS.md`; 150 KB for all fonts (`tools/subset_font.py`).
  A tool's own font (never served) lives beside the tool with `OFL.txt` and a CREDITS row.
- Art, music, rhythms, songs, maps and facts are our own or public domain, with the source named
  (the game's page says where). Recorded sounds only CC0 or public domain, each file in
  [sound credits](docs/reference/sound-credits.md) with its source page, author, licence and changes. New 7-10 piano songs are public domain and checked note for note
  against a real score (say which in a comment); new drum rhythms are public domain.

### Text, languages, URLs

- Relative URLs only. The one exception: the search-engine heads, `robots.txt`, `sitemap.xml`, `llms.txt` and the
  `ld+json` block name `https://bazibo.nl/` absolutely; the page never loads them.
- The website's own pages (game pages, teachers' pages, `llms.txt`) are generated by `tools/gen-site.mjs`,
  never edited by hand, say only what the repo and the privacy pages say (no competitor named), run no
  script, and stay website only: out of the worker's ASSETS and the apps (`tools/site-only.mjs`), linked from
  the app's pages only in `data-web-only` ([seo](docs/reference/seo.md#game-pages)). Every claim there about
  what a child learns, when schools teach it or how children develop needs a source, and an unsourced
  claim is left out; each line, area and groep range in `tools/site/learn.mjs` names it (`src`; `npm test`
  fails when one is missing, review checks what the source says)
  ([site facts](docs/reference/site-facts.md)).
- Skills are never named in the app (Mark, 28 Dec 2026: "Niet direct noemen in de app. Kan bij de info over games op
  bazibo.nl, maar Bazibo zelf is voor de kinderen."): no "working memory", "executive function" or other skill label on
  any screen or card of the app, nor in the store texts; only bazibo.nl's parent pages about the games may say what a game asks of a
  child, plainly and through site facts ([executive function](docs/reference/executive-function.md#not-in-the-app);
  `tests/skills.test.js` checks `i18n.js`, every `strings.js`, `index.html` and the store listings).
- Every visible string goes through `t()` (`web/js/i18n.js`, a game's own `strings.js`) in Dutch,
  English and German (`de` table at the end of each strings file); `npm test` fails on a missing key.
  German shows only while `'taal-de'` is on, always "du", never "Sie" ([Deutsch](docs/reference/i18n-de.md)).
  French and Spanish (an `fr`/`es` block in every strings file) show only while `'taal-fr'` / `'taal-es'` is on, always
  "tu" / "tú", the word games hidden ([Français and Español](docs/reference/i18n-fr-es.md)). Czech, Swedish and Turkish (a `cs`/`sv`/`tr`
  block in every strings file) show only while `'taal-cs'` / `'taal-sv'` / `'taal-tr'` is on (live since Mark's
  "turks, zweeds en fins mogen door" / "czech bedoelde ik", chat of 24 Dec 2026), always "ty" / "du" / "sen", the word games
  hidden, never a Turkish suffix or a Czech case ending on a `{placeholder}` ([Čeština, Svenska, Türkçe](docs/reference/i18n-cs-sv-tr.md)).
  Ukrainian (a `uk` block in every strings file) shows only while `'taal-uk'` is on (false, on the separate preview only
  since Mark's "kun je cortibo en bazibo oekraiens als taal toevoegen?", chat of 2 Jan 2027), always "ти", Ukrainian and
  never Russian, a count after a label and a name in the nominative ([Українська](docs/reference/i18n-uk.md));
  a new string needs all nine.
  The word games stay hidden in German (`hiddenForLang`) until they have German words (Woordzoeker has them
  behind `'woorden-de'`, `DE_WORDS_READY`; Letters, Zweedse puzzel, Slangetje's letters and Egeltje's words behind
  `'woorden-de-2'`, `DE_WORDS_READY_2`, from our own CC0 lexicon `lexicon-de.js` ([German words](docs/reference/words-de.md));
  shown in capitals, with ä, ö, ü and ß (ß stays ß: FUß) only with `'woorden-de-2'`). French words (all five word
  games) only behind `'woorden-fr'` (`FR_WORDS_READY`, our own CC0 lexicon `lexicon-fr.js`, [French words](docs/reference/words-fr.md)),
  in small letters with their accents; Spanish still hidden. The one
  exception to `t()`: the three lines of the "Opnieuw proberen" card of `herstart.js`.
- Short, friendly words. Brand name and tagline only in `web/js/brand.js`.
- Search engines ([seo](docs/reference/seo.md)): the home's title and description go through `t()`
  and the Dutch copy in `index.html` equals them; brand names in static copies equal `brand.js`;
  redirect pages are `noindex` and stay out of the sitemap; a new parents' page gets the same head
  and a sitemap entry. Search Console is verified by a DNS record, never a script.
- Every id in `index.html` is used once (`tests/i18n.test.js`).
- Never "boys" or "girls" ("jongens", "meisjes") and never "zijn"/"haar"/he/she for a friend character
  (Aankleden, Gevoelens; tested). Gevoelens asks about a friend, never about the child: no "je",
  "you" or "du" in a question or the lines around a story.
- No spoken voice in any game: no speech synthesis, no recorded voices (children did not like the
  robot voice); do not add speech back, recorded or generated, without Mark. (Papegaai plays back the
  child's own recording; DJ-set's synthesised pads and on-device scratch sample are sounds, not speech.)
  The one exception, Mark's of 15 Dec 2026 for a day care's clients who read less well: Voorlezen
  (`web/js/voorlezen.js`, flag `'voorlezen'`), off by default, turned on only by a grown-up in Settings
  behind `askParent`; it reads only a how-to card, a play screen's instruction line and a menu's
  explanation, when tapped (or a how-to card as it opens, if chosen), and by itself only Blikjes spuiten's kind
  answer after a wrong can (Mark, 15 Dec 2026, `shell.say`, Tafels only); never the gate, an offer or a
  price, never in Papegaai; Bazibo's own voice (sentences spoken in advance with Piper from CC0 or public-domain
  voices, or a CC BY one credited on the Voorlezen screen and the privacy pages: Nathalie, Mark's "top" on #536,
  23 Dec 2026; files in `web/voorlezen/` fetched only from the app's own files; Mark, 15 Dec 2026: "is dit mogelijk in
  nederlands?"), else the device's own on-device voice (`localService`); nothing sent or kept
  ([hard rules in full](docs/reference/hard-rules.md)).
  Sounds follow the sound setting, and music and sound stop on leaving and in the background.

### Purchase, codes, partner APK

- One purchase opens every game. Each game declares its free part in its `meta.js` and offers the
  full version at the end of it through the shell's `offerUnlock`. Never fake a purchase.
- The full version is owned through the store purchase (`unlock_all`) or, on the web, a signed code
  from the Stripe Payment Link (`PAY_URL`: the live link, empty = "binnenkort", never a test-mode link;
  checked offline with Ed25519, activated once, revocable in `web/js/revoked.js`). Both go through
  `createUnlock` (one `owned` flag); the web code adapter only when `webCodeAllowed(window)`.
- Never an external payment link, a price for the code, or any way to buy the code inside the app
  (Google Play Payments policy, section 4). The one exception, on Mark's word (#540, mail of 25 Dec 2026: "Link. Zeker.
  Zit toch achter ouderslot."): with `'app-code-link'` the apps open westerweel.work/code/ where a code is, behind the
  gate ([store compliance](docs/reference/store-compliance.md) rule 4, with the review risk). Only the Android app also takes a code a parent already
  has (`appCodeAllowed`, `withCodeEntry`), behind the gate, checked offline, counted only with
  `'app-code-tellen'`. The iOS app takes a code only with `'app-code-ios'` (#163; App Store guideline
  3.1.3(b)): in Settings only, next to Apple's own purchase, never a word, link or button about buying
  outside the app; its offer, buy and restore stay Apple's own (the Play fallbacks stay Android-only).
  The one exception is `'app-code-link'` (#540, above), Mark's word for both apps.
  The website says the code works on iPhone and iPad only through `'app-code-ios-site'`, turned on only
  once Apple has approved that version ([iOS](docs/how-to/ios.md)).
- The partner APK (flavour `partner`) is the one build with the full version built in;
  `web/js/partner-build.js` is null in everything else we ship (`tools/check-no-test-build.mjs`). Build
  it only through `tools/build-partner-apk.sh` / `partner-apk.yml`, one per store release (Mark, 13 Dec
  2026: "Partner apk moet altijd gelijk lopen met de store"): the store build's commit (tag
  `store/<version>`) and version name, a draft in the private release repo at the store submission,
  published when Google Play has published that version ([docs/release.md](docs/release.md) step 3).
  Never one from a promote between store releases. Who gets access to the repo is Mark's. The Play
  build stays byte for byte as it was.

### Parental gate and leaving the app

- Buying, restoring and every link that leaves the app go through the parental gate (`askParent` in
  `main.js`, `web/js/parental-gate.js`). On the website that includes the payment link and entering a
  code: the child's offer card keeps only OK. Only the mail's `#unlock=` link needs no gate. In the store apps with
  `'app-vraag-ouder'` (Apple's Kids category) the child's card at a lock says only "Vraag een ouder" (OK and the small
  Voor ouders button): no price before the gate, and the gate asks the written-out number, never the times sum.
- The card before the payment page explains the four steps (`code.step1`-`4`) and where the code works
  (`code.where`).
- Leaving the app is a button through `askParent`, then a top-level navigation (the system browser in
  the app), never `window.open` or a bare link: the westerweel.work footer, and Instagram
  (`INSTAGRAM_URL`, exactly `https://www.instagram.com/bazibo_app/`, no tracking parameters; nothing of
  Instagram embedded or loaded, the tap not counted; the account must never link a GoFundMe: `'ouders-instagram'` is `true` since the
  bio's link was gone (17 Dec 2026) and is killed if one comes back).
- Store links are for the website only: they ship `hidden` in `data-store-links`, shown by
  `store-links.js` only outside the app (`inApp`); the same for `data-web-only` blocks. The home
  screen's store links go through the gate. Both stores are linked (Google Play, and the App Store since
  17 Dec 2026: `APP_STORE_URL`, no country, no tracking parameters): home screen, Plannen / Roadmap and the
  language pages in the languages the apps speak (`STORE_LANGS`; those pages run only `store-links.js`).
  The one exception in an app: behind `'review-vraag'` the review card after a purchase or a new code (both behind the
  gate) may open the Play Store page from the Android app; the iOS app shows no card of ours (App Store guideline
  5.6.1) ([the review card](docs/reference/full-version.md#the-review-card)).
- Email addresses (privacy page, Over Bazibo, Vragen en klachten) are plain text, never a `mailto:` link.
- Over Bazibo: only Mark's own words, first person, his first name only, his son only as "mijn zoon",
  nothing he did not say; its privacy link is a page of the app itself. Not behind the gate. Vragen en klachten: answer within 5 working days,
  refunds through the store or us; in the app no word about the website's code (`data-web-only`).
- Settings and throwing away a child's own picture are not behind the gate.

### Children first: calm, finishable, accessible

- Calm: no timers, nothing harder by speed, never "wrong" (no red flash, no harsh sound, no "fout"). The one clock a
  child sees is Rustig stoppen's zandlopertje (Mark, 15 Dec 2026: "ik vroeg een zandloper als klok"): sand only, never
  a number, a ticking or a flash, only while a parent set a play time (flag `'ouders-speeltijd'`).
  Stars count mistakes, extra tries or help, never time. The one exception is Kleurenkermis's Race:
  opt-in in its menu (Rustig stays the default), full version only, a wrong tap only pauses that child
  (`PAUSE_MS`) and never costs points, the end places everyone cheerfully. No other game gets a race or
  a clock without Mark. A falling or moving thing keeps one pace (Blokkenregen's `FALL_MS`, Slangetje)
  and never speeds up with progress.
- Every level can be finished. Every game with levels, puzzles or rounds has
  `tests/<id>.solvable.test.js` proving **every** level it ships or generates can be finished under its
  own rules (all of `levels.json`/`puzzles.json`, and the generator over enough seeds per tier and age
  to cover every option). `tests/completability.json` lists every game as with levels or not;
  `tools/check-completability.mjs` fails CI otherwise; its `pending` list only shrinks. When a child
  can get stuck, the game shows the way back (an orange ring, a glowing undo), never a dead end.
  Youngest tiers are never losable.
- Never lose a game in progress: no reload from a game; keep any new `location.reload()` out of play.
  `herstart.js` reloads only before `data-home`, once per session. An update reloads only on the home
  screen with no card open, never while a code is checked or waits to be; only a visible page too old
  to answer within 3 s is reloaded by the worker, its `#unlock=` carried as `?unlock=`.
- Screen readers work: real buttons with names, pictures inside buttons `aria-hidden="true"` (a
  button's name is its words only), `aria-live` for what changes in play, visible focus, reduced
  motion (moving things stand still), inactive text in `--bz-ink-quiet` (never faded). A new game or screen passes the smoke part `a11y` (axe-core)
  without an entry in `tests/a11y-baseline.json`, which only shrinks.
- Touch targets 48 px or more (44 where a game's page says so). Where squares are smaller, a tap goes
  to the nearest target that can be tapped now (Ludo/Pachisi also have invisible `MIN_HIT` 44 px
  buttons for keyboard and screen readers); but in Schaken, with a piece picked up, a tap inside a square is that square (never
  a snap to a neighbour; only picking up or a tap on the frame snaps). Never sideways scroll from 320 px up.
- Pictures in a set differ by shape and colour; colour games pass their colour-blind tests
  (Kleurenkermis, Verf mengen).
- Computer opponents stay gentle and keep their tested thresholds (Paartjes: a child who remembers
  wins 85%+, one who remembers a third 30%+; Ludo/Pachisi easy: a sensible child wins 3 in 4; Kwartet:
  an attentive child 95+/200 against two, 115+/200 against one with the pile), while Vier's medium and
  hard never miss a win or a block. They use only what a child could see (Kwartet never peeks at
  hidden cards or the pile). One child's hidden cards are never shown to the next (the pass card; a
  drawn card is not named in the status). A thinking computer never freezes the screen (a worker, or
  `PAGE_NODES` on the page).
- No care mechanics: no needs, hunger, moods, reminders or streaks. Nothing alive is ever eaten, hurt or
  "dies" (Bagh-Chal's goats hop off and sleep, Ganzenbord's 58 is "lost in the woods"). The one food eaten on screen:
  Dieren voeren's 4-5, where the right animal eats its own food, glad (Mark's accept test of 27 Dec 2026).
- Beweegdisco: only safe moves (no headstands, rolls, chairs, equipment or partners); no score, stars,
  timer on screen or competition.
- Food and facts: Keukentje has no amounts, brands, allergies or diets and never calls food good,
  bad, healthy or unhealthy; facts are real and sourced (Planeten from NASA; no Pluto; never a question
  that hangs on a few percent); Afval sorteren follows Milieu Centraal (in German with `'afval-de'`: the Umweltbundesamt) and
  leaves out things whose bin depends on the town. Mark checks Keukentje's lists, Kleurenkermis's `THINGS` and Afval's list.

### Save data and transfer

- Save data only through `web/js/storage.js`: one versioned document. A new game adds a section
  under `games`; a format change raises `version` and adds a step to `migrate()`. Never drop fields
  you do not know, never delete old keys. Deleting a picture or drawing is a `{t, gone}` marker
  (`deleteArt`, `deleteDrawing`), never a removal.
- Pictures through `saveArt`/`loadArt`, drawings through `saveDrawing`/`loadDrawings`, never
  `saveGameOption`. Win counters through `recordStars` (they only go up), random rounds through
  `recordRandomSolved`.
- Voortgang overzetten (`web/js/transfer.js`): everything that comes in is untrusted and checked
  (size, checksum, the shape of every value; `sanitizePayload`) before it reaches the save. The store
  purchase never travels; the website's code travels as `unlockCode` (exact shape, verified again; the
  iOS app keeps it only with `'app-code-ios'`, the Android app keeps it unactivated). A new game section with new kinds
  of values needs a rule in `sanitizePayload`, or it is dropped. Every game in `GAMES` must travel
  (`MAX_GAMES`, `tests/transfer.test.js`). A transfer never pushes the receiver's own drawings out.
- Ids that saves are keyed by never change meaning: a round id keeps its number and content (stars
  stay with it), new songs and rhythms go at the end of their level with a new unique id, retired
  options (Legpuzzel's sizes) keep their ticks in the save.
- A child's drawing is never lost or changed: undo never goes back past the drawing as it was opened,
  an empty page deletes a drawing only when the child leaves (never from the autosave), old strokes
  draw exactly as before (new options are flags per stroke), and a drawing is `isDrawingText`, only
  in the `tekenen` section, at most `DRAWINGS_BUDGET` characters per code.
- Throwing away a picture: Nee first and focused, Ja dead for `THROW_AWAY_WAIT` ms so a double tap
  never deletes; a locked page (after a refund) has no bin.
- Android backup rules (`backup_rules.xml`, `data_extraction_rules.xml`) keep the `sharedpref` domain.

### Release: acceptance, flags, production

- Nothing goes live on a merge. A merge to `main` goes to https://bazibo-accept.pages.dev; bazibo.nl
  (and bazibo-prod.pages.dev) change only through the workflow `promote`, after Mark says "live".
  Never push to the branches `accept` or `production`; never turn the Plesk webhook back on by hand
  except as [web release](docs/how-to/web-release.md) says.
- A game or part on `main` that Mark has not said "live" for is hidden by its release flag (`RELEASE`
  in `web/js/release.js`, `tests/release.test.js`): no tile, no way in, its Plannen / Roadmap line
  (`data-release`) hidden; code, docs and smoke parts stay. A new part of a live game gets a flag
  `<game>-<part>` checked with `isOn('<game>-<part>')`; a change shared by several games has one flag in
  `SHARED`, an app-wide flag goes in `APP`. Turning one on is one line.
- `'test'` = on on the acceptance site and PR previews, off for players and never on in an app (an
  app feature ships only once its flag is `true`). Nothing goes live before Mark has seen it on
  acceptance. Pages that differ by a flag carry both versions (`data-release` / `data-release-off`).
  On acceptance only, what a `'test'` flag shows carries a red mark (Mark, 18 Dec 2026): written only through
  `release.js` `markShownBy` / `markTest` where the flag is checked, on only with `useFlags(…, TEST_ON)`, the look in
  `tools/test-marks.css` (never in `web/`); a new `'test'` flag gets its mark ([red marks](docs/reference/release-flags.md#red-marks-on-acceptance)).
- Something live broken: switch its flag off with promote `kill=<flag>` (production's own commit with
  that one flag false, unit tests and a browser start, no smoke run; then land the flag off on `main`),
  or roll back with promote `sha=<an earlier prod/* tag>`
  ([kill and roll back](docs/how-to/web-release.md#kill-a-flag)). Keep every flag killable that way.
- Update [release flags](docs/reference/release-flags.md) in the PR that adds or flips a flag.
- The test build (everything unlocked, the "Testversie" badge) exists only on the acceptance site and
  PR previews (`tools/stage-accept.sh`, `test-unlock.js` on the acceptance hosts only, never in the
  app). Production and the store apps never carry it (`tools/check-no-test-build.mjs` in `npm test`,
  ci.yml, the fastlane lanes and ios.yml). Never stage it anywhere else, never make it settable by an
  address or a setting.
- `'herstart-vangnet'` (the #221 safety net) stays `true`; it exists only as a kill switch.
- The test hooks (`window.__bubbels`, `window.__baziboRelease`) exist only with `?test`; the web code's test key only from the
  smoke test's init script, never by a link.

### Stores, apps, signing

- Ask Mark before submitting a store version, and never replace a version that is in review without
  asking him (Mark's standing rule). Store releases go through the lanes in `fastlane/Fastfile`; store
  texts and images stay in `store/` (`npm test` checks the limits).
- Never create, print or commit a signing key. Keys live in `~/.config/bubbels/` (backup in OpenBao);
  `*.jks` and `keystore.properties` stay gitignored.
- After every change in `web/`, `npx cap sync` before an app build (the copies are gitignored).
- Store screenshots: the real app, full version, from `origin/production`; never a locked choice in
  a shot; feature graphics carry no game count; never edit `web/img/share.png` by hand
  ([brand assets](docs/reference/brand-assets.md)).
- After each promote with changes parents can see, make the post with `npm run social`: talk to
  parents, no hype, no pressure to buy, only our own art and screenshots, never real children. Mark
  posts it by hand; the only other way is `npm run insta` for a post he answered `akkoord` to, which
  also puts it on X and makes it a Collab with his own account, as the mail showed (no GoFundMe on X)
  ([social post](docs/how-to/social-post.md), [Social: Instagram and X](docs/how-to/social.md)).

### Names, trademarks, look

Never use these names or looks anywhere (code, strings, store texts, art); never copy a publisher's
board or artwork:

- Paartjes: never "Memory" on screen (Ravensburger). Vier op een rij: never "Connect Four", never its
  blue frame with red and yellow discs.
- Ludo: the id stays `pachisi` (never rename it: saves, transfer codes, older apps); never "Mens erger
  je niet", "Mensch ärgere Dich nicht" or "Parcheesi"; no yellow board with round holes, no
  red/yellow/green/blue corners.
- Verstoppertje: never "Waar is Wally", "Where's Waldo/Wally", "Kiekeboe" or any franchise; never a
  striped red-and-white figure with glasses and a bobble hat.
- Treintje: never "Zip", "Zip Unlimited", "LinkedIn" or any LinkedIn game name or look.
- Kleurenkermis: never "Red is Blue" or its look. Egeltje: never Pac-Man (no Pac-like name, yellow
  chomping figure, ghosts, waka or arcade sounds, classic maze layout).
- Blokkenregen: never "Tetris", "Tetromino" or its trademarks, seven-colour set, 10x20 well, music or
  the classic T, S, Z, L, J shapes. Mollentuin: never "Minesweeper" or its look (mines, bombs,
  explosions, flags, smiley button, grey raised tiles, coloured digits). Steen, papier, schaar: no
  "Lizard Spock" or other franchise variants. Disco: never a copy-the-moves game, nothing from a dance
  game; lights change at most once a beat (never a strobe).
- Characters: nothing from a franchise (no famous chef rat or bear in a hat, Winkeltje's mouse never
  black round ears, shorts or gloves); dogs never look like cats (floppy or rounded ears; kittens
  pointy ones); tigers are friendly cartoons (round ears, a smile, no teeth or claws); the games'
  guide characters (Pip, Bloempje, the Sun, the cook, the shopkeeper) are never sad or cross, at most curious
  or puzzled; Papegaai's Beer is cuddly, never a monster. Chess pieces keep the classic shapes.
- Money: never a real coin, note or bill design (no national side, map, stars, banknote architecture,
  ECB marks, portrait, seal or words of a real bill).
- No brand names in Keukentje (code, strings, art); the word bank's `BLOCKLIST` (rude, scary,
  violent words, brand names) never reaches a screen.

### Game musts (Mark's decisions; details on each game's page)

- Letters: keep `first` as it is. Treintje: only random puzzles per age, one way through, fences
  never across the way. Woordzoeker: never the same pictures twice in a row. Kaartpuzzel: the own
  country only from exact language tags (nobody is pushed another country's provinces); check Dutch
  names by hand for a new pack. Kleurenkermis: two players at most in a menu (`cleanPlayers`).
- Gevoelens: oké, where it is a face, is always accepted; `starsFor` is always 3; at least two nice
  moments for every difficult one, never two difficult in a row, start and end nice; one tile.
- Planeten: every number in `facts.js` with its source (a new fact needs one); the giants' moons
  only as "more than N", never asked as a number.
- Kleurplaten: every region one closed path with a unique id. Mollentuin: a tap on a mole only
  makes it peek; signs are never needed to finish.
- Egeltje: there is always a way for the hedgehog no crow stands on; crows never cost stars.
- Aankleden: keep `dancerSvg`'s output the same when touching Disco's parts; `wardrobe.js` is read
  only (no writes, clock, words or buttons). Papegaai: new voices are processing of the child's own
  recording only.
- Winkeltje: money in whole cents, never floats; when the amount is exact every way of making it is
  right; 3-5 never asks for the fewest pieces.
- Gevoelens: `HELPERS` only for verdrietig, boos and bang, and every helper offered helps; a `MIXED`
  story's `away` feelings are never offered; `CLOSE` pairs never side by side; `choose` counts nothing.
- Keukentje: `maybe` ingredients are never offered or a distractor (in doubt, add to `maybe`); no
  distractor is in the dish; `key` never yeast; "Fijn", never "Lekker", for flour, salt or yeast;
  yeast is "piepkleine schimmeltjes", never "cells".
- Kaartpuzzel: maps from Natural Earth, Europe in its Dutch point of view (the NLD edition).
- Beweegdisco: warm-up and cool-down always calm, never the same move twice in a row, never two
  bouncy ones in a row (or one next to warm-up or cool-down), no jumping in the calm mode.
- Picturedoku: a picture tap never changes a filled square the child did not just choose; every
  puzzle unique and solvable with singles only. Dogudoku: never a puzzle with more than one solution.
- Steen, papier, schaar: the count runs only after the child has chosen. Planeten: the solar system
  never turns by itself. Egeltje: only a step the child chooses can bump or touch, and a crow never
  steps next to the hedgehog. Ganzenbord: never more than `WAIT_TURNS` (2) missed turns. Kleurenkermis:
  a race saves no stars; Ja is a tick in a circle and Nee a cross in a square, ink on white (never
  green and red), and nothing but the question has a colour that could hint at an answer; tiers 1-2
  have as many Ja as Nee, never four of one in a row; tier 3 congruent words never more than a third.
- Kangoeroe: a tap on the line never answers by itself. Mollentuin: the first tap is safe (no mole on
  or around it) and never finishes the garden on its own. Woordzoeker: a drag that finds nothing is
  never counted. Verf mengen: paint mixes subtractively, never by RGB averaging. Blokkenregen: the fall
  stops on any card, the menu and in the background; only emptying the well costs a star.
- Afval's bins carry a sign as well as their colour; each Limonade flavour has its own sign on every
  layer. The home screen stays calm: no `#home-bg` canvas, no animation frames while it shows.
- Verstoppertje: with the peek slid away a spot with a hint draws 0 pixels different from one without
  (a new animal, spot or feature must pass `verstop_hint_pixels`); an animal never hides behind the kind of spot or in the
  place of an animal of the round before, and no kind or cell more than `MAX_SAME_SPOT` (2) times in a
  tier's 6 rounds.
- Letters: a tier is harder by what must be told apart, never by the number of tiles. The word bank is
  a-z only with no lange ij to build; Slangetje's words: capitals, at most 7 letters, no lange ij. Zweedse puzzel: a written clue never holds its answer.
- The word games' letters are the round's language's own (`letters/alphabet.js`): Dutch and English exactly a-z,
  byte for byte as before (`tests/words-golden.test.js`); an accented letter is never offered against its plain one
  (é/e, ä/a) for a sound in a word or in a game's easiest tier, and a screen reader hears it by its name (`letterName`).
- Klok kijken: options never show the same clock twice; analogue and digital always agree.
- Ludo/Pachisi: the smoke test taps where a pawn is drawn, never a hit centre.

### Code conventions

- Shell UI: new CSS uses the `--bz-*` tokens at the top of `web/css/style.css`. Text never sits white
  on the warm accent and never on a group's accent; a group accent is 3:1 or more on white and on the
  paper page, its ink 4.5:1 or more on its tint (`tests/brand.test.js`). Locked text is
  `--bz-ink-quiet`; an empty star is an outline; Bubbels shows no points.
- Licht of donker (flag `'donker-instelling'`, [dark mode](docs/reference/dark-mode.md)): the dark look is the
  same tokens under `:root[data-theme="dark"]`, never a `prefers-color-scheme` rule. Text on a brand fill is
  `--bz-on-brand`, its pressed edge `--bz-brand-press`; a game element with a light background of its own goes
  in style.css's "light paper" list. With the flag off the page stays exactly as it was. Licht is the default
  (Mark, 11 Dec 2026): nothing chosen is light with `only light`, also on a dark phone; only Automatisch follows it.
- Every game menu is built from `web/js/menu.js` and its `style.css` classes; a game adds hook classes
  and art, never its own button look. Every option has a picture from the game's own art; a level
  cell shows its stars only once played. Every game screen gets its group from `meta.group`, or from a flagged layout
  of `web/js/section-map.js` (`groupOf`; the sections are data there, never a special case in code).
- Locked choices never sit between free ones: every game menu ends its render with `foldLocked(box)`;
  a new locked choice gets the class `locked` and nothing else. The exceptions are tools on a play
  screen (Tekenen, Papegaai, Disco, DJ-set, Aankleden); their game pages say how a locked item shows.
- A win card that offers the full version shows the offer over the game's list (`shell.show(<list>)`,
  then the offer), never over the finished board.
- `main.js` imports no game's code. A new game adds a line to `web/js/game-loaders.js`, its tile
  picture to `tools/gen-tile-art.mjs`, its extras to `shellFor` in main.js, a tile in `GAMES` with a
  `group` from `GROUPS`; after a tile's art or main.js's imports change, `npm run tiles`. Only
  `css/splash.css` blocks the first paint.
- After any change under `web/`, run `npm run stamp` (`npm test` fails if you forget or a new file is
  missing from the service worker's `ASSETS`). Run `tools/git-setup.sh` once per clone. In `sw.js`
  never await a reload inside `activate`, and keep the update handshake
  ([everyday changes](docs/how-to/everyday-changes.md)).
- Seasonal or animated themes (Kerstsfeer and the like; Mark, 28 Dec 2026: "dit moeten we altijd in het achterhoofd
  hebben. Op elk platform."): they idle when nobody touches the screen (no continuous full-screen redraw:
  `restAfterIdle` in `web/js/kerst.js`), stand still with reduced motion, and their GPU and redraw cost is measured on
  the website, Android and iOS before they go live ([Android vitals](docs/reference/android-vitals.md#seasonal-and-animated-themes-the-rule)).
- Rules live in pure, tested modules. Levels, puzzles, maps and word pairs come
  only from their generators (`npm run puzzles`, `tools/gen-levels.mjs`, `tools/gen-schenken.mjs`,
  `tools/gen-kaart.mjs`, `tools/gen-word-pairs.mjs`, `tools/gen-word-pairs-de.mjs`, `tools/gen-word-pairs-fr.mjs`), never hand-edited; keep a tool's output byte for
  byte the same when you change it, and `tests/random.test.js` green. Never commit raw GeoJSON; a map
  pack stays under 80 KB, all under 200 KB.
- Large screens (`'groot-scherm'`): `web/css/groot.css` is generated from every stylesheet by
  `tools/gen-groot-css.mjs` (`npm run stamp` runs it), never edited by hand; a px size or cap a game sets
  from JavaScript multiplies by `uiScale()`; px inside an SVG are its own units (`USER_UNITS`)
  ([large screens](docs/reference/large-screens.md)).
- Drawings in code: no ids, `url(#)`, `<use>`, style attributes or text (the logo: presentation
  attributes only). Change brand art in `design/brand/` first, then `web/js/logo.js`.
- A game that lets a child colour reuses `web/games/kleuren/colour-in.js` and `pageSvg`, never a
  palette of its own. Pointer-driven boards keep `touch-action: none`; taps after drags are handled
  on pointerup.
- Keep each game's guards green (chess perft, Klok's `phrase()`, Verf's key mixes, Kleurenkermis's
  colour tests; Bubbels' flying bubble follows `planShot`). A new picture, word, voice, song or item
  needs its strings in every language and passes the game's tests (its page lists what it needs).

### Docs

- `README.md` stays short (`npm test` fails above 120 lines). A new game adds `docs/games/<id>.md` (with its
  `## Skills`: primary and secondary skill, or why executive function does not apply; [executive function](docs/reference/executive-function.md#the-rule),
  `tests/skills.test.js`), a row in the README games table and a line in `docs/README.md`; a change to a game updates its page,
  not the README. Every relative link and #heading in README, AGENTS, CREDITS, `store/` and `docs/`
  resolves (`tests/docs.test.js`). `docs/` is never served or bundled.
- Roadmap: `docs/reference/roadmap.yml`; mark an item done only with evidence, in the same PR.
- Mijn spelletjes (`'home-mijn-spelletjes'`, back on acceptance on Mark's mail of 14 Dec 2026): nothing of it
  in `index.html`; `home-favorites.js` builds the bar, the section and the stars only with the flag on (the first
  version flashed before its flag hid it, 6 Dec 2026). Keep `settings.favorites` in a save as it is (it travels).

### Tests, PRs, review

- `npm test` and the Playwright smoke test (`tests/smoke.py`, CI shards plus the partner emulator)
  must be green before a merge. Merge on green CI only.
- Every new game is played start to finish in a browser by `tests/smoke.py` on 390x844, by real taps
  and drags, from the home tile through its menu to the win card (or a round's end), before its PR
  merges. A new smoke part goes into `FULL_RUN`.
- A PR that adds or changes level content (a generator or rules module counts) adds or updates
  `tests/<id>.solvable.test.js`, and CI's completability step (`--changed-from`) puts the result in
  the job summary. A reviewer does not approve level content without that line.
- Look at the screenshots before claiming something looks right.
- Work in your own worktree and branch; merge `main` in when behind, never rebase or force-push a
  shared branch. Push over SSH (`git@github.com:MWest2020/bazibo.git`): the gh token cannot push
  workflow files.

## Commands

```sh
python3 -m http.server 8080 --directory web             # then http://127.0.0.1:8080/
npm test
uv run --with playwright python tests/smoke.py [part]   # parts: docs/how-to/run-and-test.md
node tools/check-completability.mjs
npm run stamp                                           # after any change under web/
. ~/.local/opt/android-env.sh && npx cap sync           # before an app build
```

## Where to find what

- A game's rules, internals, free part and saves: `docs/games/<id>.md` ("Rules and internals").
- Flags and their state: [release-flags](docs/reference/release-flags.md). Accept, promote, kill,
  roll back, CI, test builds: [web-release](docs/how-to/web-release.md), [test-links](docs/how-to/test-links.md).
- Run, test, smoke parts: [run-and-test](docs/how-to/run-and-test.md), [smoke-coverage](docs/reference/smoke-coverage.md).
  Generators, stamp, `sw.js`: [everyday-changes](docs/how-to/everyday-changes.md).
- Shell: [shell-ui](docs/reference/shell-ui.md) (tokens, menus, fold, home grid, bins),
  [first-load](docs/reference/first-load.md), [save-data](docs/reference/save-data.md),
  [accessibility](docs/explanation/accessibility.md).
- Purchase and codes: [full-version](docs/reference/full-version.md), [app-code](docs/how-to/app-code.md),
  [store compliance](docs/reference/store-compliance.md) (one code for all apps vs. Play and App Store rules),
  [partner-apk](docs/how-to/partner-apk.md). Apps and stores: [apps](docs/reference/apps.md),
  [ios](docs/how-to/ios.md), [release](docs/release.md), [brand-assets](docs/reference/brand-assets.md).
- Social: [social-post](docs/how-to/social-post.md), [social](docs/how-to/social.md).
  Repo layout: [layout](docs/reference/layout.md). Everything else: [docs/README.md](docs/README.md).
