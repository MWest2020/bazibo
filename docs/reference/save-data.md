# Save data

One versioned document (`web/js/storage.js`): in the apps in Capacitor Preferences, so it is
part of the phone's own backup and survives a new phone (Android: Auto Backup and, from Android 12,
the phone-to-phone transfer, through explicit rules that include `shared_prefs`); on the web in
localStorage. Older save
data is migrated once and kept. Details in `docs/release.md`, section 5.

`settings.theme` is Licht of donker (`'light'`, `'auto'` or `'dark'`; `loadTheme`/`saveTheme`, [dark mode](dark-mode.md)):
this device only, never in a transfer; nothing stored, or a value this version does not know, reads as `'light'`
(the default) and an unknown value is kept; a stored `'auto'` stays Automatisch (only a player who chose it has it).

`settings.favorites` is the list of Mijn spelletjes (starred tiles; `web/js/favorites.js`, shown only with the
release flag `'home-mijn-spelletjes'`): tile keys (a game's id, or `<game>-<book>` for a book of the Boekenplank)
in the order they were starred, read through `readFavorites` (the right shape, each once, at most 96). A key this
version does not know is kept, never shown. With the flag off nothing changes it: a save that has the list keeps it
as it is. It travels in Voortgang overzetten (`keptList` in `web/js/transfer.js`, the same shape); after a failed
read a star of the session is merged after the stored ones (`mergeSaves`), never with the session's sound or
language.

`settings.onlyFree` is `true` only while a parent chose Alleen gratis spellen (flag `'ouders-gratis'`, `free-only.js`
`setFreeChoice`): on this device only, never in a transfer, like the theme; a choice made after a failed read wins in
the merge.
`settings.ages` holds the age bands a parent chose under Leeftijden (flag `'ouders-leeftijd'`, `ages.js`: `'3-5'`, `'6-7'`,
`'8-10'`; none, [] or all three = every age): on this device only, never in a transfer; a choice made after a failed read
wins in the merge.
`settings.playTime` (minutes, 0 or none = off) and `settings.playEnded` (when the closing card came, ms; 0 = a grown-up
opened the app again) are Rustig stoppen's (flag `'ouders-speeltijd'`, `speeltijd.js`), and so is `settings.playGlass`
(false when a parent switched the zandlopertje off; none = on): this device only, never in a transfer, like the theme; a
choice made after a failed read wins in the merge.
`settings.growOn` (false when a parent switched it off; none = on), `settings.growSkin` (`'zonnebloem'`, `'tulp'`,
`'cactus'`, `'kuiken'` or `'draak'`; none = zonnebloem), `settings.growPlants` (per game how many sets the plant has
grown, `{ tafels: { s: 3, n: 5 } }`, `0 <= s < n`; `n` is 5 since 27 Dec 2026, up to 64 in older entries where a step was
one exercise of a set, read as the same share of the way; it never gets smaller, and is 0 again once grown) and
`settings.growDone` (the skins grown at least once, never a count) are Groeiend plantje of diertje's (flag
`'ouders-groeien'`, `groeibeloning.js`): this device only, never in a transfer; a choice made after a failed read wins in
the merge, a plant keeps its furthest step and a skin grown in either stays grown.
`settings.readAloud` (`'uit'`, `'aan'` or `'auto'`; none = off) is Voorlezen's (flag `'voorlezen'`, `voorlezen.js`):
this device only, never in a transfer, like the theme; a choice made after a failed read wins in the merge.

`settings.readAloudVoice` (`{ nl: 'nathalie' }`; none, or an id the app does not know, is the language's default
voice, Pim) is Voorlezen's Stem (`voorlezen-clips.js` `CLIP_VOICES`): this device only, never in a transfer; a choice
made after a failed read wins in the merge.

`settings.hiddenSections` is the list of sections of the home screen a parent switched off (Onderdelen op het
beginscherm, `web/js/sections.js`, flag `'ouders-secties'`): group ids of `GROUPS`, on this device only, never in a
transfer, like the theme. A section id this version does not know stays in the list when it is written again
(`saveHiddenSections`), so a rollback never switches a parent's choice back on; after a failed read a choice a parent
made in the session on Onderdelen is kept (`mergeSaves`, only with `{ parent: true }`: the migration's list never is, so
a session that could not read the save never writes an empty list over the parent's; the review of #560).

`settings.sectionOrder` is the order a parent put the sections in (Volgorde, flag `'ouders-volgorde'`; `[]` or none: the
default), and `settings.sectionsMet` the new sections of `web/js/section-map.js` this device has started with
(`migrateSections`, so a section a parent had switched off by its old section starts off only once). Both on this device
only, never in a transfer; an id this version does not know keeps its place in the order. After a failed read the
session's order wins in the merge; `sectionsMet` is not carried over (the step runs again with the real list).
The migration itself waits for the real save (`readFailed`, `whenSaveRead` in main.js `meetNewSections`).

`settings.gamesOff` (flag `'ouders-spellen'`): the single games a parent switched off on Onderdelen; a list of its own,
never touched by the sections' switches or the migration; this device only, never in a transfer; after a failed read each
switch of meanwhile is applied to the list as read (main.js `pendingGameSwitches`), so a game hidden before stays hidden.

`settings.hiddenGames` (the review of #560): games kept hidden because they moved out of a section a parent had switched
off into one that is on (Creatief off: Papegaai and Lachspiegel in Dit ben ik stay hidden); written by `migrateSections`,
emptied per old section by Ook tonen on Onderdelen or for a section switched off and on again. `settings.sectionsBase`:
the old sections that were off when the mapping last ran, so one switched off or on later while a layout's flag was off
is mapped again (`migrateSections` `base`). Both on this device only, never in a transfer; after a failed read only a
parent's Ook tonen is carried over.

## Going back to an older version (rollback)

A rollback ([web release](../how-to/web-release.md#roll-back)) runs older code on a save that newer
code wrote. Older code keeps everything it does not know (Mark, 6 Dec 2026: "voortaan een rollback
kunnen uitvoeren is essentieel"):

- `migrate()` reads a save of any newer `version` as it is: games this version does not have,
  settings, top-level fields and fields inside a game all stay, and the version number stays.
- Every write in `storage.js` changes only what it writes: a colouring page coloured or thrown away
  keeps the fields of that page it does not know, a drawing likewise, the same web code its other
  fields, a game option the rest of its game section.
- A game that writes back a whole value it cleaned on reading keeps what it did not understand:
  Mijn tuintje writes the garden things and own flowers it does not know back after its own
  (`unknownPlants`, `unknownOwnKinds`), Aankleden the friends, pieces and prints it does not know
  (`unknownPieces`; unknown pieces before the known ones, so a piece put on here still wins its
  slot in the newer version).
- `tests/forward-compat.test.js` loads a save from a "newer" version through every write and checks
  that nothing it did not know is gone. A new game that cleans a stored value on reading and writes
  it back whole does the same and adds itself to that test.

## Voortgang overzetten (move progress)

Settings › Voortgang overzetten, behind the parental gate. One device shows its progress (the
games' sections, the settings and the website's unlock code, never the store purchase) as QR
codes; the other scans them with the camera or takes the code as pasted text. No server and no
internet. The unlock code (`unlockCode`, only its exact shape passes `sanitizePayload`) is kept on
the receiver as not yet activated and checked again there at the next start
([Full version](full-version.md#the-web-code-on-the-website)); on the website and in the Android
app the receive tab also takes an unlock code's QR or text directly. The iOS app keeps no code.

- `web/js/transfer.js` (pure, tested in `tests/transfer.test.js`): the save as JSON, deflated
  (`CompressionStream` where there is one; unpacked with `DecompressionStream` or, on iOS before
  16.4, the vendored fflate), with a format byte and a CRC-32, in base45 (so the QR
  codes use alphanumeric mode), split into parts of 600 characters `BZ1<set><i><n>:…` (QR version 13, level L), at most
  30. The receiver collects the parts of one set in any order, checks size (at most 512 kB
  unpacked), checksum and the shape of every value before anything touches the save. Merge keeps
  the best of both (stars and counts the higher value, colouring pages per region, how-to cards
  seen stay seen, Mijn spelletjes' `settings.favorites` list this device's keys first and then the new ones); replace takes the code's progress and settings (that list too, when the code has it). The purchase stays the
  device's own either way. When a code would need more than 30 QR codes, the sender offers one
  without colouring pages.
- `web/js/transfer-ui.js`: the screen. QR codes are drawn with qrcode-generator, read with the
  browser's `BarcodeDetector` or, without it, jsQR (both vendored in `web/vendor/`). The camera
  runs only while the Receive tab is open. Android declares `CAMERA` (not required), iOS
  `NSCameraUsageDescription`.
- `storage.applyTransfer()` stores the result, only when the save could be read at startup.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

The transfer keeps up to `MAX_GAMES` (96) game sections (`web/js/transfer.js`; 32 dropped the last games
once the app had 32; 36 since batches 1 and 2; `tests/transfer.test.js` checks every game in `GAMES` travels).

The music of both lives in `web/js/music.js` (its own audio context as in Drumstel's `sound.js`; a
lookahead player on `beat.js`'s clock; instruments synthesised in code, no samples; `VOLUME` 0.5,
lower than Drumstel's, a limiter `LIMIT` and the shell's soft clipper; follows the sound setting;
`stopAll` and `suspend` for the background). `sanitizePayload` takes up to `MAX_GAMES` (96) game
sections since batches 1 and 2 made 36 (it was 32: a 33rd game would have been dropped on transfer).
