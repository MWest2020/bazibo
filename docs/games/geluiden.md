# Boerderijgeluiden (Farm Sounds)

A farm game in `web/games/geluiden/` (id `geluiden`, in Wereld with the sections plan, `learning` without it, ages 3 to
5): the rounds and a choice pure in `rules.js` (tested), the calls in `sounds.js`, the drawings in `art.js` (Dieren
voeren's `animalSvg`: Speelplek's farm art and Mijn tuintje's duck), the screens in `geluiden.js`. Mark's mail of 26
Dec 2026: "Verder boerderij spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." Never
wrong, no timers.

Behind the release flag `geluiden`: `true` since 28 Dec 2026 (Mark's mail of 28 Dec 2026, 19:53 CET: "I love the games now. After fixing feedback, they can go live."); `'test'` (acceptance only, its home tile
with the red mark) from 26 Dec 2026 ([release flags](../reference/release-flags.md)). Off (a kill): no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Auditory discrimination: which animal makes this sound (real recordings).
- **Secondary:** World knowledge: the farm animals and their calls.
- **EF:** not trained (knowledge): recognising a sound; nothing to hold, switch or hold back.

## Playing

- A farm animal calls; the child taps the animal it belongs to: three to choose from at 3, four at 4, five and then six
  at 5. The big speaker button plays the call again. Right: the animal hops, its call sounds once more and the line says what it
  says ("Ja! De koe zegt boe."). Not right: that animal goes quiet with a kind line; after two tries the right one
  glows.
- **The calls** are real recordings of real animals (since 27 Dec 2026; Mark after testing the first, synthesised
  calls: "Farm sounds btw echt vreselijk. Wat zijn die geluiden?"): one file per animal in `web/games/geluiden/sounds/`
  (moo, a bleat, two grunts, five clucks, a few quacks, a whinny, two barks, a meow), each a CC0 sound from Freesound
  with its source page, author, licence and every change in [sound credits](../reference/sound-credits.md). Each is one
  call of 0.9 to 2.2 s with a short fade in and out, high-passed, low-passed, lightly denoised and normalised to the same
  loudness (-16 LUFS, true peak under -1.5 dBTP), so no animal is louder than another; mono MP3 at 64 kbps (8 to 19 KB),
  because every WebView decodes MP3 (Ogg Opus, Voorlezen's format, is not safe on older iOS, where Voorlezen falls back
  to the device's voice; a call has no such fallback). `tools/geluiden-sounds.py` makes them from the sources.
- **How they play** (`sounds.js`): the files are the app's own, in the service worker's `ASSETS` (precached, so offline
  too) and fetched by a relative path from the app's own origin (`connect-src 'self'`): nothing goes over the network.
  On the first tap all eight are decoded with the Web Audio API (`decodeAudioData`, the callback form for older Safari)
  and played in the game's own audio context through a soft limiter. A call asked for before its file is decoded plays
  as soon as it is, unless another call was asked, the sound stopped or 1.5 s passed (`LATE_MS`). The speaker shows it
  sounds only once a call really starts (`started`); a file that does not come or does not decode turns the round into
  the shadow variant, as Ik hoor niets does (`failed`), never a speaker that sounds like nothing. The first tap also
  starts one silent frame, which older iOS needs to open a new audio context's sound
  (`tests/geluiden-sounds.test.js`). No recordings of
  people, no voice, no microphone. Soft, never loud or sudden; they stop on leaving, in the background and when the
  sound is turned off. Checked by measurement and spectrograms, not by ear (model reviewers cannot hear).
- **With the sound off** (the app's setting, `shell.isMuted`) the question becomes a picture: the speaker gives way to
  the animal's shadow ("Het geluid staat uit. Wie is deze schaduw?"), nothing plays, and once found the shadow shows its
  colours. The dog's shadow has a floppy ear behind its head, a thick tail held up and a longer snout that only the
  shadow shows (`shadow-art.js`; the review of #640: the dog's and the pig's shadows looked alike). Turning the sound on or off during a round switches at once.
- **One set of four rounds that grows** (since 28 Dec 2026; Mark after testing the real recordings: "The animal sounds
  are better and recognisable, but the hen is off – sounds weird. Beyond that, too repetitive. 1 set with first 3, then
  4, 5 and 6 with different animals is enough. Or we need more animals, but still too much repetition."): round 1 (age
  3, free) koe, eend, hond; round 2 (age 4, free) schaap, varken, kip, kat, none of round 1's; round 3 (age 5) paard, varken, kat,
  koe, schaap; round 4 (age 5) paard, varken, kat, kip, eend, hond. The options of every question are the round's
  animals (shuffled). Six questions a round; over the set each of the eight animals is asked exactly three times, in a
  round every animal of it at least once and at most its share (two of six), never the same animal twice in a row, also
  from a round's last question to the next round's first (`rules.js` `makeSet`, `setCounts`; the fixed set from the
  seed `geluiden:s1`). The new hen (five clucks, no cackle), the dog (Speelplek's farm drawing) and the cat (the same)
  came with it, so the set has eight animals. The menu shows the rounds under their age lines (3 jaar · Drie dieren:
  round 1; 4 jaar · Vier dieren: round 2; 5 jaar · Vijf en zes dieren: rounds 3 and 4); the how-to card comes before
  each round's first play and says how many animals there are now. The dots count the questions. Stars count mistakes
  only (once per question). The end card offers the next round, again and the rounds.
- Before 28 Dec 2026 there were six random rounds of six per age (`t1-1` to `t3-6`, three, four or six animals out of
  six). Those ids are retired: they open nothing, and their stars stay in the save untouched (the set's ids are new,
  `s1-1` to `s1-4`, so a star never moves to another round).

- The animals on the buttons stand at their size among each other (Dieren voeren's `ANIMAL_SIZE`, Mark's mail of 28 Dec
  2026: "a sheep is smaller than a rabbit or hen"): a horse taller than a cat, a sheep taller than a hen.

- **Ik hoor niets** (the review of #604: a phone on silent mutes the calls without the app's setting): a button under
  the stage, with the sound on, turns this round into the shadow variant; the sound setting stays as it is. The how-to card
  says the shadow version when the sound is off. The shadow is one solid navy-grey (the same over sky and grass) on a
  patch of ground, the stage has the farm's sun, clouds and a far hill; a call stops with a 30 ms fade, never a click; the
  game's audio context sleeps on leaving; coming back during the pause waits the pause again (never a call outside a tap);
  after two tries the line names the glowing animal for a screen reader.

## Screen readers and keyboard

The speaker is a real button ("Het geluid nog eens horen"), every animal a button with its name, the shadow an image
named "De schaduw van een dier". The line (`#gl-say`) is a live region; Voorlezen reads the question line when a
grown-up turned that on (never the calls, which are sounds, not speech). Reduced motion: nothing hops or pulses.

## Free part

The first two rounds (3 and 4 animals) are free (`t1` and `t2`, ages 3 and 4: seven of the eight animals; the review of
#640 found one free round of six questions too little). Age 5 (rounds 3 and 4) with the full version (`meta.isLocked`),
folded under the free rounds.

## Saved

Under `games.geluiden`: stars per round (`recordStars`, only up; `s1-1` to `s1-4`, the retired `t1-1` to `t3-6` kept as
they are), `howSeen` per round (`s1-1` to `s1-4`; the old per-age keys `t1` to `t3` kept, unused), `lastTier` (the age line).

## Completability

`tests/geluiden.solvable.test.js`: every menu round and every round of 400 generated sets; the asked animal is always
among the options, heard or seen. `tests/geluiden.test.js` checks the same sets for no repeat in a row (across rounds
too), the even spread and the growing 3, 4, 5, 6.

## Smoke parts

`geluiden` (`tests/smoke.py geluiden`): off no tile; the tile in Wereld, the locked rounds (3 and 4) offering only OK,
s1-1 after its how-to card (the call at the start and again from the speaker, all eight recordings decoded as long as
`LENGTHS`, a wrong animal by a real tap, the rest to the end card, 2 stars); with the sound off in Settings s1-2 shows the
shadow, plays nothing and is played to its end card; axe on both; every round (three, four, five and six animals) at
320x568, 568x320 and 844x390 with every button on screen and 48 px or more.
