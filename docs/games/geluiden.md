# Boerderijgeluiden (Farm Sounds)

A farm game in `web/games/geluiden/` (id `geluiden`, in Wereld with the sections plan, `learning` without it, ages 3 to
5): the rounds and a choice pure in `rules.js` (tested), the calls in `sounds.js`, the drawings in `art.js` (Dieren
voeren's `animalSvg`: Speelplek's farm art and Mijn tuintje's duck), the screens in `geluiden.js`. Mark's mail of 26
Dec 2026: "Verder boerderij spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." Never
wrong, no timers.

Behind the release flag `geluiden`: `'test'` (acceptance only) since 26 Dec 2026, its home tile with the red mark
([release flags](../reference/release-flags.md)). Off: no tile, no way in.

## Playing

- A farm animal calls; the child taps the animal it belongs to: three to choose from at 3, four at 4, six at 5. The
  big speaker button plays the call again. Right: the animal hops, its call sounds once more and the line says what it
  says ("Ja! De koe zegt boe."). Not right: that animal goes quiet with a kind line; after two tries the right one
  glows.
- **The calls** are made on the device with the Web Audio API (`sounds.js`): a few oscillators and a little noise
  through filters for each animal (moo, baa, oink, cluck, quack, a whinny). No sound files, no recordings, no voice,
  no microphone. Soft, never loud or sudden (a limiter keeps the peaks down); they stop on leaving, in the background
  and when the sound is turned off.
- **With the sound off** (the app's setting, `shell.isMuted`) the question becomes a picture: the speaker gives way to
  the animal's shadow ("Het geluid staat uit. Wie is deze schaduw?"), nothing plays, and once found the shadow shows its
  colours. Turning the sound on or off during a round switches at once.
- Six rounds of six per age, never the same animal twice in a row; the dots count them. Stars count mistakes only
  (once per question). The end card offers the next round, again and the rounds.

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

Every round for age 3. Ages 4 and 5 with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.geluiden`: stars per round (`recordStars`, only up), `howSeen` per age, `lastTier`.

## Completability

`tests/geluiden.solvable.test.js`: every menu round and 400 generated rounds per age; the asked animal is always among
the options, heard or seen.

## Smoke parts

`geluiden` (`tests/smoke.py geluiden`): off no tile; the tile in Wereld, the locked ages offering only OK, t1-1 after its
how-to card (the call at the start and again from the speaker, a wrong animal by a real tap, the rest to the end card,
2 stars); with the sound off in Settings t2-1 shows the shadow, plays nothing and is played to its end card; axe on
both; 320x568.
