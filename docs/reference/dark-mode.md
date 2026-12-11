# Licht of donker (dark mode)

Behind the release flag `'donker-instelling'`: `true` since Mark's "Rest mag vannacht live" (mail of 11 Dec 2026,
13:07), on bazibo.nl with the promote after that merge; `'test'` before (the acceptance site and PR previews
only). The kill switch (promote `kill=donker-instelling`) brings back the light page exactly as before. A parent
wrote to hallo@bazibo.nl on 11 Dec 2026 and Mark forwarded it with "Deze inbouwen aub": "Zou je voor de
android app een optie kunnen maken om donkere modus in te stellen? In de browser gaat dit automatisch met
de instellingen van de telefoon maar de app niet."

**Licht is the default.** Mark's answer of 11 Dec 2026, 15:15: "Ja, live. Default light. Als users automatisch
hebben, dan die setting". With nothing chosen the page is light (`data-theme="light"`, `color-scheme: only
light`, so no browser or WebView darkens it either), also on a phone in dark mode. The page follows the phone
only for a player who picks Automatisch in Settings › Licht of donker; Donker is a choice of its own. A
stored Automatisch is never migrated (only players who chose it have it); everyone else, including every
player from before this change, gets Licht.

## Why the app stayed light

Before this change Bazibo had no dark look of its own: `index.html` and both stylesheets declared
`color-scheme: light`, and no stylesheet had a `prefers-color-scheme` rule. What the parent saw in the
browser was the browser darkening the page by itself (Chrome's "dark theme for sites" and Samsung
Internet's dark mode invert a light page on their own).

The Android app's WebView never does that. Its activity theme (`AppTheme.NoActionBar`, Capacitor's
template) was already `Theme.AppCompat.DayNight.NoActionBar`, and for an app that targets API 33 or later
(we target 36) the WebView reports `prefers-color-scheme` from that theme's `isLightTheme`; but
algorithmic darkening (the WebView's version of the browser's trick) is off by default from API 33, so
the light page stayed light. The application theme (`AppTheme`) was still `Light`.

The iOS app follows the system appearance: `Info.plist` has no `UIUserInterfaceStyle`, so WKWebView
reports the system's `prefers-color-scheme` as it is.

## What was built

- **The page's own dark colours.** `web/css/style.css` has the dark values of the `--bz-*` tokens under
  `:root[data-theme="dark"]` (deep indigo page and cards, light text, the brand a soft lavender with dark
  text on it), never under a media query: with the flag off nothing applies, and the page is exactly as
  before. Two tokens were added for roles the light look shared with others, both equal to what was
  there before in the light look: `--bz-on-brand` (text on a brand fill, `#fff`) and `--bz-brand-press`
  (the pressed edge under a brand fill, `--bz-brand-dark`). White backgrounds of shell and game controls
  that carry token text became `var(--bz-surface)` (white in the light look). Translucent white veils
  (`.setting`, locked cells, the tagline) get a night veil in the dark block. `tests/theme.test.js` checks
  the dark tokens against the same contrast rules as `tests/brand.test.js`.
- **The games' art keeps its colours**: boards, cards, the piano, the drum kit, pictures, canvases. A game
  element with a light background of its own (a speech bubble, an answer card, a letter tile, a chip with
  a player's name, a board) is in the "light paper" list in style.css: inside it the light look's text
  tokens come back, so its words stay dark on light exactly as before (before that list, those words
  turned light on white). Papegaai's bubble and voice buttons became cards of the dark look instead
  (a dark-only block at the end of its stylesheet). A new game element with a light background of its
  own goes in that list.
- **The choice.** Settings › Licht of donker: Licht (the default, pressed when nothing is chosen),
  Automatisch (the device), Donker, in that order. Kept in the save as `settings.theme` (`storage.js`
  `loadTheme`/`saveTheme`; [save data](save-data.md)); nothing stored, or a value this version does not know,
  reads as Licht (`theme.js` `DEFAULT_THEME`). On this device only: it does not travel in Voortgang overzetten. With Settings as tiles (`'instellingen-tegels'`) the block
  stands with Taal and Geluid on top (a child's one-tap setting), across the row on a wide screen.
- **How it reaches the page** (`web/js/theme.js`): `data-theme="light|dark"` on `<html>`, set by main.js
  as it starts (Licht, while the splash still shows; `splash.css` has the dark splash) and again once the save
  has loaded (a stored Donker or Automatisch on a dark device turns dark only then: a moment of the light
  splash first). Automatisch follows the device while the page is open (a `matchMedia` listener). The
  `color-scheme` meta and the root's own `color-scheme` say `dark` for the dark look and `only light` for
  Licht (chosen or the default), so a browser never darkens the page on top of its own colours; Automatisch on
  a light device says `light`. `theme-color` follows.
- **Android, native** (reaches users only with the next Play version, on Mark's word):
  `styles.xml` `AppTheme` is DayNight too; `MainActivity` turns WebView algorithmic darkening off
  explicitly (`WebSettingsCompat.setAlgorithmicDarkeningAllowed(false)`, androidx.webkit, already in the
  app through Capacitor). Neither changes what a player sees while the flag is off. The system bars stay
  Capacitor's own (SystemBars `DEFAULT`: they follow the phone's dark mode, as Automatisch does). With Licht the
  default, the page on a dark phone stays light anyway: `color-scheme: only light` and `data-theme="light"` win
  over the `prefers-color-scheme: dark` the DayNight theme hands the WebView (the emulator check below proves it). Forcing
  a style was tried and dropped in review: on Android 7-14 the app is not edge to edge, the bars keep the
  theme's own colour (black in night mode), and forced dark icons vanished there. Known limit: on a dark
  phone the status-bar icons follow the phone, not the page; on Android 15+ (edge to edge, the page under the
  bars) that means light icons over the light page with Licht (the default), accepted for now (a per-API style is a
  possible follow-up). No night splash: the old splash image of Android 7-11 (`drawable*/splash.png`, paper)
  had a dark twin for a few hours (#336, `drawable-night/`, `drawable-{land,port}-night-*/`); with Licht the
  default a dark splash before the light page was jarring, so it was removed again and the splash is paper on
  every phone (`res/values-night` does not exist, nothing else forces night). The system splash of Android 12+
  (`Theme.SplashScreen`, DayNight) was dark on a dark phone before this feature and still is: a known gap, a
  fix needs a new Play version.
- **iOS**: nothing native to change.

## Light is unchanged

With the flag off there is no `data-theme`, no new rule applies, and every edit to an existing rule
replaced a colour by a token with the same value in the light look. The light look was compared pixel for
pixel with `main` before the merge (the home screen, Settings, the gate and every game's first screen).

## Tests

- `tests/theme.test.js`: the choice, Licht as the default (nothing chosen is light with `only light` on a dark
  device, also as the page boots), Automatisch following the device, the flag off leaving the page
  alone, the metas, the save (kept, nothing stored and unknown values read as Licht, unknown values kept, a
  stored Automatisch kept, merged
  after a failed read, never transferred), the shipped block, no `prefers-color-scheme` in any sheet, and
  the dark tokens' contrast.
- Smoke parts `donker_setting` and `donker_a11y` (`tests/smoke.py donker`): on a dark device, by real taps
  under the real CSP: light by default, dark after Donker, the device followed after Automatisch, light again
  after Licht; axe on both looks (on a dark device: Licht as shipped, Donker tapped) at 360x640 and 1920x1080 for the home screen, Settings, the parental gate
  and a sample of games, each menu and one screen in play; any colour-contrast finding fails.
  Screenshots `shots/donker-*`.
- The partner emulator check (`tools/partner-emulator.mjs --night`, CI `partner-apk.yml` on a PR) starts
  the debuggable twin with the emulator in night mode and reads the page's own console line
  (`bazibo theme: system dark, page light`): the native DayNight theme reaches the page, and the page, with
  nothing chosen, stays light (a `page dark` line fails the check).

## Live

`'donker-instelling': true` in `web/js/release.js` (one line) on Mark's "Rest mag vannacht live" (reply of
11 Dec 2026, 13:07, to the Verhalen research mail), after he had seen it on acceptance. The web changes with
the next promote; Licht the default on his "Default light" (15:15 the same day), before that promote. The native
parts (DayNight application theme, darkening off) need a new Play version (ask Mark first). Smoke parts that check the old light-only page force the flag off
(`DONKER_OFF` in `tests/smoke.py`), as a kill would; `donker_setting` also checks the page as shipped (no
`?test`, a dark device: paper with `only light` while the flag is true, Licht being the default; paper without
`data-theme` after a kill).

Known gaps: on a dark phone the system-bar icons follow the phone, not the light page; the Android 12+ system
splash is dark on a dark phone (both above). Rollback: promote `kill=donker-instelling` (minutes, no smoke run), then land the `false` on
`main`.
