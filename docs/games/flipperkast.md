# Flipperkast (Pinball)

A pinball table for one child, upright on the screen, in `web/games/flipperkast/` (id `flipperkast`, in Actie right after
Glijhockey; the tables, the physics and the goal in `rules.js`, pure and tested; the pictures in `art.js`; the menu, the
canvas, the fingers, the keys and the cards in `flipperkast.js`). Built on Mark's chat of 24 Dec 2026: "en een flipperkast
als actiespelletje in bazibo". Live since 26 Dec 2026 (Mark's mail of 26 Dec 2026, 01:09 CET: "Ja, dit is echt heel leuk. ... Mag zeker live, met de rest."; release flag `flipperkast` `true`); before that `'test'` (acceptance only) since 24 Dec 2026,
waiting for Mark's look and live. Our own tables and look: a garden, the sea and space in Bazibo's paper colours, no
real machine's theme, name, art, layout or sounds; no score numbers, no arcade lights; the game itself is old and belongs
to everyone (concepts only).

- **The tables, one per age** (the menu asks "Hoe oud ben je?"):
  - **3-5, de tuin** (the garden): big flippers, a slow ball, four stars (one high up in a corner) and the butterfly's
    visit (round 13, 25 Dec 2026: the garden took about 9 s and felt automatic). The ball saver is always on and the outlanes
    are closed: nothing is ever lost. The flowers bloom: a bumper hit makes its flower burst into bloom (a ring of big petals
    behind it, a pop and a bright little sound; a hit on a flower already in bloom goes to one still in bud), so three
    hits bring every flower into bloom. A launch blooms nothing (the flowers are the ball's to hit). All three in bloom
    (`giftAt`) call the butterfly: their petals turn gold and she flies down over the top flower; her first visit is a goal
    of its own (`friendGoal`, a butterfly in the row), and after that each visit brings the dark star nearest the flowers
    (`GIFT_TIME`; she perches there a moment, wings going, before she flutters off); the flowers start again (with nothing dark left, they just stay in bloom). One goal left dark and none
    lit for `friendGift` seconds (18, before the quiet help's 25, which aims only at stars): she brings it, so a game never turns into a hunt. The
    last shot starts with a shorter reach (`finaleReach`, growing to `HOLE_PULL` over `FINALE_GROW` seconds). With the
    simple player (skill 0.5, 40 seeds) a garden game takes about 26 s (the slowest 55 s), with a child tapping at random
    about 31 s (the slowest 45 s); it was 8 s and 14 s. The flowers call the butterfly in nearly every game. At rest the flippers' tips are too close for the ball to fall between them, so a
    ball that comes down waits in the V until the child taps. A ball lying on a flipper that is held up (palms resting on
  the screen) for `HELD_DROP` seconds is let go: that flipper drops softly until the finger lifts and taps again, and the
  tap marks come back.
  - **6-7, de zee** (the sea): shells for bumpers, a loop over the top, four stars of which one swims (a little fish carrying it drifts
    slowly to and fro at one pace, low between the slingshots, never under the slide; with reduced motion it stays at its
    middle, `st.calm`), a water slide, a quicker ball. A ball going up across the slide's mouth fast enough
    (`TABLES.zee.ramp`; with the help any ball going up, the mouth a little wider) rides it: drawn over the table, not
    simulated, round its bend and down the side, out of its spout at the inlane's top so it rolls onto the flipper. Once
    its rides are done it takes only a fast ball (the other goals get their shots too). The ball
    saver holds for the first 6 seconds after a launch (8 before Mark's playtest of 25 Dec 2026); the outlanes stay closed.
  - **8-10, de ruimte** (space): planets for bumpers, three stars, three lanes (one lit at the start, a different one from
    game to game) and a loop over the top, the quickest ball, open outlanes with a kickback in each (it sends one ball
    back up, its little arrow lit while it still can; a new ball or a loop lights both again) and a ball saver of 4 (5 before Mark's playtest)
    seconds. All three lanes lit launch the rocket ball from the spring by itself (once a game; a warm marble of its own
    with a little flame, stars bursting from the spring as it goes): two balls in play, they
    bounce off each other, both light goals; one that runs out while two are in play only goes (never lost, never the
    saver, never "Nog een bal"), the other plays on as the main ball (`st.extra`, the same physics by swapping its
    state in, `PER_BALL`; the rocket ball playing on alone keeps its own look, `st.mainRocket`). Late in a game: one goal left dark and none lit for `friendGift` seconds (40 since Mark's playtest of 25 Dec 2026, 32 since round 15, 26 before; the quiet
    help came first, at 26) while the ball is in play, the satellite flies down to it (a star, a lane, the loop or the
    jackpot) and lights it (`GIFT_TIME`; a ball that runs out while it flies turns it back, and it comes again once a
    ball plays), so a game never drags on over its last goal.
- **The ring round the hole** (the sea and space, round 13): every bumper hit lights one of the small lights under the
  hole and every fast pass through a spinner (`CHARGE_SPIN_V`) two (`CHARGE_SPIN`); full (`charge.need`: `CHARGE_NEED`, 8 on both; the sea had 6
  before Mark's playtest) the hole sends its gift (`CHARGE_FLY`): on the sea a bubble to the dark star nearest the
  hole, in space a shooting star to a dark lane first (so bumper hits can light the last lane, and with it the rocket
  ball), else to a star. Then the ring starts again. With nothing of those kinds left dark the ring goes out (it neither
  fills nor sounds: it never promises what it cannot bring); never in the last shot, and a gift lands only while a ball
  plays (never a rocket ball beside one waiting on the spring). Space's moon pops the ball up through the middle lane at a
  slant (`POP_SLANT`), and every table's hole takes a popped ball again only once it has come down below it
  (`HOLE_REARM`; Mark's playtest: space's ball used to go straight up and fall back in, 57% of pops within 3 s; now about
  8%; the garden and the sea measured the same as before). Space re-arms only below its middle planet (`rearm` 190: a
  ball that dropped onto that planet was kicked straight back in, 6.6% of pops within 2 s in the review of 26 Dec 2026; none
  after). Each light comes with a little spark flying from the bumper or spinner towards it (none with reduced motion), its note just after the bumper's. So the bumpers and spinners feed the goal instead of being only toys. With the simple player about one gift in
  two sea games and one or two in a space game. The line "Elke botsing vult een lichtje bij het gat" once a
  table while the app is open, at the first light.
- **Ball modes** (Mark's playtest of 25 Dec 2026: "een oneindig ballen mode en een 3 ballen modus (of 5)"): 6-7 and 8-10
  start from a card with two ways to play, `Oneindig` (every ball comes back, as before) and `3 ballen` (`BALLS`; the way
  last chosen comes first, kept per table in the save's game option `mode`; the first time the card also holds the how-to).
  In a game of balls there is no quiet help and no satellite (the child's own shots count; the last shot's pull and the
  ring round the hole stay), the balls still to come wait small on the frame's bottom band under the spring, and a won
  game says "Gehaald met 3 ballen!"; one that runs out unsaved says "Nog 2
  ballen!" / "Nog 1 bal!"; the ball saver holds as always. After the last one the game ends calmly (`st.ballsMax`, event
  `over`; a ball that runs out in the last shot, every goal shining, comes back: a game of balls never ends one shot from
  its win): a short pause, then the card "Alle ballen gespeeld!" with how many goals shine ("Nog een keer? Dan gaan de
  sterren stralen!" when none), Nog een keer in the same way, or the menu; nothing is taken away, no stars are saved for
  it. Measured with the simple player: space is finished in about three of four games of 3 balls, the sea nearly always.
  The garden (3-5) has no ball mode: the youngest tier is never losable (AGENTS.md).
- **The lower part of every table**: left and right mirrored, an inlane (a channel wider than the ball for each age)
  along the outer side feeding the flipper at its pivot, and a tall narrow triangular slingshot inside it (`SLING`,
  `SLING_OPEN` for 8-10, whose inlane starts lower, inside the outlane's guide). Each inlane ends in a short gentler piece on 3-5 and 6-7 (the
  ball rolls on along the flipper instead of bouncing off its base). Only the slingshot's face turned to the
  field kicks (`slingKick`, about 60 degrees up the field, turned a little each time); its other sides are passive
  rubber, clear of the flipper up or down by more than a ball and of the flippers' shots across the field (a shot never
  dies against a passive side). Closed outlanes on 3-5 and 6-7 (the inlane's outer wall is the slope from the outer wall
  to the pivot); on 8-10 the open outlane runs outside the inlane's guide, with its post and kickback. The drain walls
  run straight down under each pivot.
- **The skill shot** (6-10, a gauge since round 13; the launch line says "Tik om te schieten, of houd vast tot de ster"
  and the 6-7 and 8-10 how-to cards tell to let go at the star on the meter): while the ball waits on the spring a tall gauge stands in the
  shooter lane above it (`GAUGE`) with a gold band and a star beside it (`st.skill.band`, a share of a full pull; 0.2
  wide for 6-7, 0.17 for 8-10 since Mark's playtest (were 0.24 and 0.2), somewhere in `SKILL_BAND`, the same place for a whole game (a timing to learn; a new game,
  another place); a quick tap never reaches it; a soft note as the fill enters it; outside it the fill is a quiet ink tint). Holding
  fills the gauge (`PULL_FULL` 1.1 s for a full pull; the ratchet ticks); inside the band the fill turns gold and the
  band glows. Let go there and the launch is a skill shot: where the ball first leaves the round top a sparkle, a happy
  sound, and the dark star nearest that point lights (with every star already lit: only the sparkle and the sound). The
  band is in the gauge's own terms, so the same hold always does the same: a child can learn it. (Where a pull makes the
  ball leave the round top hardly changes over most of the spring's range, so a light on the round top alone could not be
  learnt.) The light on the round top still shows, small, where a pull in the middle of the band sends the ball
  (`leaveAngle`: that launch played once with the game's own physics). After the launch the gauge stays a second,
  faded, showing where it stopped against the band; a miss after a real hold (at most three times a game) gets a calm line, "Bijna! Houd iets langer vast." or "Bijna!
  Laat iets eerder los.", never anything sad. For 3-5 every launch is a skill shot (`SKILL_ALWAYS`, no timing, no
  band, no light on the round top), only a sparkle and a sound. The line "Houd vast tot de meter bij de ster is, en laat los!" (6-10 only) once a
  table while the app is open: on the first ball of a second game, or after a ball ran out.
- **The goal**: make every star shine (and the sea's slide, space's lanes), then shoot the ball into the hole. On the sea and space a loop is one of the
  goals: the ball shot up one side so hard that it runs along the round top and down the other side (a launch from the
  spring never counts); in the garden a loop is a toy, a rainbow along the top. A star is a round target; hit by the ball it
  turns gold, stays gold and flies up to its place in the row of goals in the frame's top band (the table holds its
  breath a moment as it lights). On the space table each lane lights when the ball rolls through it while it is dark; a
  flip moves the lit lanes round (left to the left, right to the right), so an older child can line a dark one up, and
  the moon pops the ball up through the middle lane after turning it dark if a dark one is left. Once everything shines
  the hole glows (the garden's big flower, the sea's shell, space's moon) and draws a ball that comes near gently in: the
  last shot, then a moment of shining and the win card. Before that the hole is a toy: it keeps the ball a moment and
  pops it out again. No score, no clock, no time limit.
- **The row of goals** in the top band (smaller icons when there are many): a star per star, a round lamp per lane (as on the table) (filled from the left by how many shine, so a
  flip that moves the lights on the table never seems to undo anything), a round arrow per loop, a little slide per ride
  on the slide, two balls in a ring for the jackpot, and last the hole's own little picture (flower, shell, moon), gold
  once it glows. On a phone 400 CSS px wide or less the row is compact: the lanes, the loops and the slides each take
  one icon with a little dot per goal under it (gold once lit), with a little more room after the pause button.
- **The quiet help**: no new goal for a while (`HELP_WAIT`: 25 s in the garden, 24 s on the sea, 26 s in space since Mark's
  playtest of 25 Dec 2026, "iets aan de makkelijke kant" (18 and 20 before; the sea 12 before round 15); on the
  sea it also takes any ball going up into the slide, and up a side to the top of the round top counts as the loop), and the stars still dark glow, the hole glows softly,
  draws a ball that comes near gently in and throws it, popping out, so it comes down on a dark star (one with a clear way, no bumper in between); with the loop still
  dark, a ball going up through a spinner gets a push over the top (a ball going up fast gets a little push always). Never a timer the child sees; it ends at the next
  goal. Its clock (and the satellite's, and the last shot's growing pull) counts only play: it stands still while a
  ball waits on the spring or a new one comes (`idle`). In the last shot the hole's pull grows the longer it takes, and so does how far it reaches (up to half as far
  again after 15 s).
- **What a table keeps**: every time a table is finished it keeps a little thing in its lower field (a flower in the
  garden, a fish in the sea, a star in space, in a soft gold ring; up to twelve, each in a place of its own), shown at
  once during the celebration and named on the win
  card ("Er groeit een nieuw bloemetje in de tuin."), and its menu card says how many times it was finished
  (`recordRandomSolved`). Something new on a replay: once the sea was finished it asks two rides on the slide
  (`rampsAgain`); space takes turns (`jackpotFor`): the first replay asks one loop and the jackpot (a ball into the moon
  while two balls are in play, a gold ring breathing round the moon then; missed, a dashed ring says the moon sends the
  rocket ball again when it takes the one ball, and a line says so), the next two loops (`loopsAgain`), and so on.
- **Layouts of stars**: three per table, five in space, each also mirrored left for right (the sea's slide with it).
  A new game (Nog een keer) takes another layout than the last (`pickSetup`, the last one kept per age as
  `lastLayout`: the layout, plus the number of layouts if mirrored).
- **The screen's little extras stay inside the cabinet**: the bits and sparkles are clipped to its frame, a goal flying
  up to the row never goes above the top band, the friend's gift flight stays under the round top, and a ball that ran
  out rolls back small and soft, as if under the table.
- **A ball that runs out** between the flippers (or down an outlane) is never "lost" in words: "Nog een bal!" (or,
  saved, "Hup, daar is de bal weer!") and after a short pause the next ball waits on the spring. Lit stars stay lit.
- **The stars at the end** (the win card, the menu) count the balls that ran out without the saver, as extra tries,
  never time: 0-4 three stars, 5-8 two, more one (`starsFor`). 3-5 always gets three, so its win card shows the
  garden's picture instead of a rating. While the ball saver holds, a soft bridge of light shows between the flippers;
  in its last second and a half it breathes quicker. It counts from the moment the ball is out on the field, and on the
  sea and space every goal that lights holds it three seconds more (`SAVER_BONUS`). A ball that runs out rolls visibly back along the bottom to the
  spring (a saved one quicker, with a bright little sound).
- **Touch**: the whole screen is the touch zone, not just the table. A finger on the left half holds the left flipper
  up, on the right half the right one, for as long as it stays down; two fingers, both. While the ball waits on the
  spring any touch pulls the spring instead (no flipper, no sound of one): let go and the ball shoots; a little bar
  beside the spring fills as it is pulled (6-10: the skill shot's gauge). A quick tap is
  enough (every launch reaches the field); holding longer pulls harder; a soft arrow by the spring shows the way. A touch
  the system breaks off only lets go. A tap so quick that it starts and ends between two frames still lifts its flipper
  (`TAP_HOLD`), and while the ball waits it still shoots the ball (a tap from before the ball arrived does not). Flippers go up quickly and come down a little softer. Where the device can, a very short buzz on a
  flipper hitting the ball and a star lighting, only while the sound is on.
- **For children who do not read yet**: soft tap rings at the bottom of each half of the screen (under the table, off
  the field) before the first launch and when the hint says to tap left or right. \"Tik links of rechts\" comes only until the child has flipped five times in a game.
- **Toys that count for nothing**: a spinner across each side at the foot of the round top (a ball rolling through spins
  it, with soft ticks), the hole before the last shot, the loop's rainbow in the garden, the garden's butterfly and
  space's satellite, which drift to and fro high over the field (above the top bumper, under the round top: never over
  a star, a lane or the hole; drawn under them) and fly off to the other side when the ball comes near (no collision);
  they come down only with a gift.
- **The lower part of each table** has calm detail of its own, painted once with the still table and never a collider:
  the garden tufts of grass, pebbles, daisies, a ladybird on a leaf and a snail on its closed corners; the sea sand with
  seaweed, pebbles and bubbles on its corners and bubbles and sprigs in the lower field; space far-away little planets
  (small, soft, no ink edge: never a bumper) and a sweep of dust. Nothing is drawn where a keepsake stands.
- **Keys**: ArrowLeft, Z, A or the left Shift for the left flipper; ArrowRight, M, L, / or the right Shift for the right
  one; Space, ArrowDown or Enter for the spring (held and let go). Escape or P pauses.
- **The pause**: a round button in the frame's top left corner. Its card: Verder spelen, Opnieuw beginnen, Naar het
  menu. The game pauses by itself in the background and on the Android back button (a second back: the menu, where
  Verder spelen keeps the game).
- **Hints**: one short line, never a card and never on the field or over the flippers: under the table where a tall
  phone has room, on a wide screen as a tab of the table's frame sticking out of its right side (the frame's paper and
  ink, over the right tap ring), else in the frame's top band. How to launch while the ball waits, "Tik links of rechts" after the
  first launch and when a ball lies on a flipper a while, and where the last shot goes.
- **Accessible**: real buttons with names; the table is one picture whose name says how many stars shine; a live line
  says each star, lane and ball; big touch zones (half the screen each). With reduced motion the ball still moves (the
  game is motion) but its faint trail, the rings round a star that lights, the star flying to the row, the breathing
  outlines, the bumpers' swell, fading glow and little bits, the rainbow, the stars' fountain at the win and the celebration's
  dancing row do not show; the hands do not pulse; no buzz (a hit bumper only changes
  colour). No flashing: a bumper glows softly and fades in a third of a second.
- **Sounds**: our own, synthesised in `web/js/audio.js` (`flipTok`, `bumperBoing`, `slingBoing`, `starShine`,
  `springGo`, `ballHome`, `holeGulp`, `holePop`, `wallTap`, `petalGrow`, `skillShine`, `slideWhoosh`, `rocketGo`,
  `flipHit` (a flipper meeting the ball: one crisp tap), `helpAim` (the help sending the ball on: a soft swoosh),
  `chargePip` and `chargeGo` (the ring round the hole)), soft and rate-limited, following the app's sound setting; the
  shell's win tune at the end. Each table sounds like itself (`fkTable`, set at the start of a game; round 13): the garden
  soft wood with a little chime ringing on after a bumper, the sea water and bubbles (a bumper's "blop" sweeping up, a
  splash at the slingshot, a drip on a wall), space a soft synth (a pluck of two notes a hair apart). A flipper's own
  click is softer than the ball meeting it (at most three quarters as loud, and under a bumper's note;
  `tests/flipperkast-sound.test.js`). No
  voice. Voorlezen reads the how-to cards (the table has no header, so Flipperkast is in `NO_PLAY_LINE`).
- **Free**: the garden (3-5), as often as wanted. The full version adds the sea (6-7) and space (8-10), in the menu's
  fold; a locked card offers the full version.
- Saved under `games.flipperkast`: the stars per age (`recordStars`), the last age (`lastAge`), the last layout per age
  (`lastLayout`, so the next game takes another) and the how-to cards seen (`howSeen`). A game in hand is kept while the app stays open (Verder spelen); nothing about it is stored or sent.

- **Later** (Mark, mail of 25 Dec 2026: "Mooi werk. Voor later, maar kasten per leeftijdcategorie."): a cabinet of its
  own per age table (the garden, the sea, space: frame, top band and its art), not only its own playfield. Not started
  (roadmap).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Hand-eye coordination: flip the ball at the right moment.
- **Secondary:** Cause and effect: make every star shine, then aim for the hole.
- **EF:** not trained (motor): a real-time action game; counting EF here would mean reaction speed, which Bazibo never trains or measures.

## Rules and internals

- **Fixed steps**: the physics runs at `STEP` (120 a second) whatever the screen's frame rate, at most 12 steps a frame
  (a long stall never rushes to catch up), only while the table is in view with no card over it and the page visible.
  Input (fingers, keys) is read once a frame.
- **The table's units**: `W` x `H` (560 x 1000), upright, y down; the shooter lane right of `LANE_X`, the round top an
  arch (`ARCH`). The screen only scales (`fitTable`), with a frame (`BAND`, `BAND_TOP` for the row of stars).
- **Never through anything**: every wall has a thickness (`WALL_T`) and each step is cut into substeps so the ball and a
  swinging flipper's tip close in by less than `SUB_SHARE` of the ball's radius in one (`substeps`). Tested by firing
  the ball at each age's top speed at both flippers (down, up and swinging) from every direction and at every wall, and
  by long games at 60 and at 30 frames a second in which the ball never leaves the table. The same tests fail when the
  substeps are taken out.
- **Flippers** are tapered capsules turning about their pivots at one speed per age (`omega`); a contact gets the
  flipper's own speed at that point, so a flip sends the ball up. A still flipper (held up or at rest) is soft
  (`FLIP_E_STILL`, a swinging one `FLIP_E`): a ball settles on it, so a child can catch it and aim. Bumpers and slingshots kick the ball out at one speed
  per age (`bumperKick`, `slingKick`), each kick turned a little either way (a ball never bounces for ever between a
  bumper and the round top, or between the slingshots); the ball never goes faster than its age's `vmax`.
- **One pace per age**: gravity, the top speed and the kicks never change as a game goes on (the hard rule on moving
  things); nothing speeds up.
- **The spring and the gate**: the ball rests on the spring; a launch at any pull reaches the field (`launchSpeed`); a
  gate closes the lane's top once the ball is out, and opens again for the next ball.
- **Never stuck**: round things stand apart from each other and from the walls by more than a ball, and clear of the
  hole, in every layout (mirrored too) and wherever the fish swims (tested), and a ball that lies still somewhere other than on a
  flipper gets a soft nudge after `STILL_TIME`. Tested by play too: a ball dropped anywhere on the field (a grid, a few
  speeds), no flipper touched, never stays in one place more than 5 seconds, is never kicked to and fro between the
  slingshots, and comes down to the flippers (`trapSweep` in the tests; a denser sweep, every 20 units with five
  speeds, found nothing either). A ball lying on a flipper waits for the child (a hint after a while). A
  slingshot's kick turns a little either way each time, so two slingshots never play the ball back and forth for ever.
- **The hole** (`TABLES[table].hole`): a ball rolling over its middle drops in; before the last shot it is kept
  `HOLD_TIME` and popped out up and away (space: up through the middle lane), and cannot take the ball again for
  `HOLE_COOL`; in the last shot it draws a ball within `HOLE_PULL` gently in.
- **Every table can be finished** (`tests/flipperkast.solvable.test.js`): a simple player that flips when the ball comes
  near (`botInput`; it lets a ball fed by the inlane roll down the flipper before it flips) finishes every table (every
  layout, the last shot included) on 24 seeds, the replays on 12, the median game within two minutes, and a child
  tapping at random finishes the garden without losing a ball. Measured with that player at skill 0.5 (30 seeds, 25 Dec
  2026, after Mark's playtest: a quicker ball, a shorter saver and later helpers for 6-10): the garden about 23 s (the
  slowest 59 s; a child tapping at random about 29 s), the sea about 39 s (the slowest about 96 s; a replay about 40 s; it
  was 26 s), space about 41 s (the slowest about 113 s; its jackpot replay about 58 s, the two-loop one about 65 s); no
  game put back on the spring.
- **On the acceptance site** the test hook has `demo()`: the same simple player holds the flippers, for screenshots,
  the GIF and the speed measurement (`tools/flipperkast-fps.py`), never in the app.

## Tests

- `tests/flipperkast.test.js`: the ages and the free part; one pace per age; the tables (every layout and its mirror
  inside the field, nothing overlapping, no pocket a ball could stick in, no star under the slide); the inlanes and
  slingshots; no traps (the sweep above); the slingshots' kick; the skill shot's band and gauge; the slide; the rocket
  ball, two balls meeting, the jackpot; the garden's bloom, the butterfly's visit and her help (the median garden game
  20-40 s, the slowest under 75 s); the ring round the hole; replay variety; never through a flipper (down, up, swinging) or a wall
  (the inlanes and slingshots too, from whichever side is open field) at the top speeds; the substeps; long games at 60 and 30 fps never leaving the table or lying still; the spring; the ball saver;
  the goal and the stars; the lanes; the nudge and the ball waiting in the V; the screen and the keys; the pictures; the
  strings in eight languages; nothing sent.
- `tests/flipperkast.solvable.test.js`: every table finished by play (above).
- Smoke (`tests/smoke.py flipperkast`, the flag forced on): `flipperkast_hidden` (no tile, no way in while the flag is
  off); `flipperkast_flow` at 390x844 by real touches (the menu and its fold, the how-to card, the spring by a press on
  the right half, two fingers, a tap sending the ball up, the keys, the pause, the background and the back button, the
  last star and the win card, the save; axe); `flipperkast_layouts` at 390x844, 768x1024 and 1180x820 (every table on
  screen, the pause button, the screen's far edges working the flippers, no sideways scroll; screenshots);
  `flipperkast_rounds` (also alone as `flipperkast-rounds`) at 390x844 in the full version: the skill shot's gauge and
  its band, a real hold and let go (a skill shot or its calm line), the ring round the hole filled by bumper hits until
  its gift lights a goal on the sea and in space, the garden's three flowers calling the butterfly; no redraw ghosts
  while the gift flies or the gauge fades (`shots/flipperkast-r13-*`); `flipperkast_modes` (also alone as
  `flipperkast-modes`): the ball modes by real taps (the start card, a game of 3 balls to its end card, the choice kept per
  table, the garden endless only; axe; `shots/flipperkast-modes-*`).
- Speed: `uv run --with playwright python tools/flipperkast-fps.py` (each table with the demo player, a phone and a
  tablet, the CPU slowed 4 times).

## Speed (4x CPU slowing)

Measured 25 Dec 2026 after rounds 13-15 (the ring round the hole with its sparks and gift, the gauge, the butterfly's
perch): 59-60 frames a second in the garden and on the sea, 55-56 in space (it ends that window in its moon with two
balls), phone and tablet (host load 3.2-3.5); main measured the same at that load (space 55-56), so the new pieces cost
nothing measurable (each in its own tight box: `GAUGE_BOX`, the sparks', the gift's).

Measured 25 Dec 2026 after round 11 (the butterfly's gift in most garden games, the satellite, the lower parts' detail,
the compact row): 57-60 frames a second on every table, phone and tablet (host load 2.2-2.9 on 4 CPUs). The quicker
garden now reaches its last shot inside the measuring window, where the ball rolling round the glowing hole redrew its
petals, glow and arrows every frame (55 then): the hole is now drawn once per look (quiet, each of its three breathing
steps, holding the ball) into a little canvas per size and copied on whole pixels (`holeCopy`), and it breathes in three
steps where the dark stars keep five; the butterfly and the satellite have a tight box of their own (`friendBox`) that
stays clear of the top flower's.

Measured 25 Dec 2026 after the slingshots, the slide and the rocket ball: 57-59 frames a second on every table, phone
and tablet (each new moving part in its own tight box). Before that, 24 Dec 2026 with `tools/flipperkast-fps.py` (headless Chromium, `Emulation.setCPUThrottlingRate` 4, touch, phone
390x844 at dpr 3 and tablet 1180x820 at dpr 2, the demo player in play; the script's own work per frame 1-3 ms): 51-56
frames a second on every table, on a test host that was heavily loaded at the time (an earlier build measured 45-60 in
the same window, 56-60 on a quieter host). The still table is drawn once into its own canvas; the moving canvas, at most
2 device pixels per CSS pixel and about 1.2 million pixels, redraws only the boxes that changed.

## Art

Our own, drawn in code (`art.js` for the tile, the menu pictures and the how-to pictures; the table on the canvas in
`flipperkast.js` in the same colours, its still parts drawn once per size into a second canvas). The garden's flowers,
the sea's shells and space's planets are bumpers; the stars are round targets.
