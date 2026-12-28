# Lachspiegel (Funny Mirror)

Mark's mail of 12 Dec 2026: "Een speleltjes in Bazibo met een lachspeigel. Dus gebruik van camrea, geen foto's
opslaan nog." His answer to #371 (14 Dec 2026): "ja, laat maar een preview zien", ages 3-10 (the default).
The research: `~/.local/state/experiments/analyses-2026-12/7-lachspiegel.md` (12 Dec 2026).

In `web/games/lachspiegel/` the child sees itself in the front camera, bent by a funny effect, as in a
fairground mirror. The menu shows the effects as cards; a tap on one opens the mirror (the first time in a
visit after a card for the grown-up and the parental gate). In the mirror a tap on the picture goes to the next
effect, the row of effect buttons picks one, and **Klaar** goes back to the menu. Nothing to win, no timer, no
score: free play in Creatief, like Papegaai and Tekenen. Ages 3-10 (#371).

Release flag `lachspiegel`: `true` since Mark's mail of 15 Dec 2026, 10:06: "Super, mag allemaal live" (`'test'`, the acceptance site and the PR previews only,
before). Website only, see below: the apps still show no tile.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Play and self-image: seeing yourself bent by funny effects.
- **Secondary:** Cause and effect: a move makes the mirror move.
- **EF:** not trained (free play): a funny mirror without a goal; nothing to hold or hold back.

## The effects

`effects.js` (pure, tested) maps each point of the mirror to the point of the camera picture shown there, once
in JS and once as GLSL:

| id | Dutch | English | German | What it does | Free |
|---|---|---|---|---|---|
| `wiebel` | Pudding | Jelly | Wackelpudding | everything wobbles, both ways | yes |
| `bol` | Ballonhoofd | Balloon head | Ballonkopf | the middle blown up (a bulge in a circle round the middle) | yes |
| `golf` | Golven | Waves | Wellen | rows slide left and right as in rippling water | yes |
| `knijp` | Deukje | Dent | Delle | the middle pressed small (a pinch in the same circle) | full |
| `rek` | Elastiek | Stretchy | Gummiband | the middle band pulled out tall, springing a little | full |
| `tweeling` | Tweeling | Twin | Zwilling | the left half and its mirror image | full |
| `draaikolk` | Draaikolk | Whirlpool | Strudel | everything turned round the middle, most in the middle | full |

The picture is shown as a mirror shows it (left and right swapped) and covers the mirror without being
stretched (`cover`, like CSS `object-fit: cover`). The effects move slowly with time; with reduced motion the
time stands still (`STILL_T`): the picture is still bent, but nothing moves by itself.

### Only funny

Only absurd, cartoon distortions: each effect is strong and uneven over the picture (tests: it moves the
picture by at least 3% somewhere, and never as a plain scale or shift would). Never a map that makes a face or
a body thinner, fatter, smoother or "prettier" as a whole, no face detection, no slider for a body or a face, and
no such word in the names (tested in all three languages). The research behind it: photo editing of one's own
face goes with body dissatisfaction in young people (McLean 2015, PubMed 26311205); with TikTok filters only the
beautifying ones went with body worries, the "goofy" ones did not (Caravelli 2025, PubMed 40233665).

## The mirror: WebGL, or the 2D way

- **WebGL 1**: one fragment shader for every effect (`fragmentShader()`, `u_effect` picks it), the `<video>` as a
  texture, a full-screen quad. The context has `preserveDrawingBuffer: false`. Losing the context
  (`webglcontextlost`) switches to the 2D way.
- **The 2D way** (no WebGL): the mirror in 72 strips, each strip a slice of a camera row drawn with
  `drawImage` (`rowSource`); the twin as two halves (`twinHalves`). It never reads a pixel.
- The canvas is as big as it shows, at most 1280 px on its long side; the camera asks for about 640 x 480 at
  30 frames a second.

## Privacy

Hard rule (AGENTS.md "Lachspiegel"); `tests/lachspiegel.test.js` and the smoke part check it.

- The camera only after a grown-up: the card "Eerst even een ouder" says "De Lachspiegel gebruikt de camera aan
  de voorkant. De camera blijft op dit toestel. Er wordt niets bewaard of verstuurd: geen foto, geen filmpje. De
  camera gaat uit zodra je stopt." with **Voor ouders** (the parental gate, `askParent`) and **Annuleren**. The
  gate holds for this visit to the game (menu and mirror); going to any other screen asks again.
- Then the browser asks for the camera itself (on the website: its own prompt; a refusal or no camera gives a
  calm card "Geen camera", and OK goes back to the menu).
- `getUserMedia` with the front camera and `audio: false`; an audio track that came anyway is stopped.
- Frames go from the `<video>` (1 px, invisible, never shown as it is) into the texture or the strips and onto
  the screen. Nothing in the folder reads a pixel back or makes a file: no `toDataURL`, `toBlob`,
  `getImageData`, `readPixels`, `captureStream`, `MediaRecorder`, `ImageCapture`, downloads, sharing or print; no
  `storage.js`, browser storage, network, log, worker or run-time import; no face detection. Nothing is saved:
  not even the last effect.
- The camera stops (every track ended, `srcObject` emptied, the texture replaced by one dark pixel, the canvas
  cleared) on Klaar, the back arrow, the Android back button, any other screen, the page going to the
  background (`visibilitychange`; **Camera aan** brings it back without a second gate in the same visit) and
  `pagehide`.
- No photo button, no sharing, no gallery. Storing anything is a later decision of Mark's ("nog" in his mail).

## Website only

`meta.js` has `webOnly: true`; `games.js` `shownHere(game, app)` keeps such a game out of `SHOWN` in the apps
(`inApp(window)`), so there is no tile and no way in, whatever the release flag says (Mark's "live" turns it on
for bazibo.nl only). Why: the iOS app's `NSCameraUsageDescription` names only the QR code of Voortgang
overzetten, a purpose string must name each use (App Review 5.1.1(ii)), and a new text needs a store release,
which is Mark's gate. Android already has `CAMERA` (for the QR code), and Play's Data safety stays "no data
collected": the frames never leave the device.

To bring it to the apps (a store release, Mark's word first): the new iOS text, for example "Om een QR-code
met voortgang te scannen, en voor de Lachspiegel: je ziet jezelf gek vervormd. Er wordt niets bewaard of
verstuurd."; the privacy page; `store/forms.md`'s camera line; then drop `webOnly` (and its test).

## Free and full

Free: Pudding, Ballonhoofd and Golven. The full version (the one purchase) adds Deukje, Elastiek, Tweeling and
Draaikolk: in the menu they sit in the "Volledige versie" fold (`foldLocked`) and offer the full version; the
mirror's row shows only the effects the child may use, so a tap on the mirror never lands on a locked one.

## Save

Nothing. The folder does not import `storage.js`; Voortgang overzetten has nothing to carry.

## Tests

- `tests/lachspiegel.test.js`: the effects (inside the picture, strong and uneven, the bulge, dent and twin,
  reduced motion), the shader, `cover`, the 2D strips, the next effect, the privacy scan of the folder and of
  the screens' HTML, the names, the pictures, website only (`shownHere`), the flag and the back button.
- Smoke part `lachspiegel` (Chromium's fake camera; `shots/lachspiegel-*`): hidden while the flag is off and in a
  stand-in app with the flag on; the tile in Creatief; the menu with three open effects and four in the fold
  (a locked one offers only OK on the web); the parent's card and Annuleren ask no camera; the gate, then
  exactly one camera request, video only; frames drawn (WebGL, and the 2D way); a tap on the mirror and the
  effect row change the effect; Klaar, the back arrow, the Android back button, the background and leaving
  each stop every track; Camera aan without a second gate; a new visit asks the gate again; a refused camera
  gives the calm card; no request outside the app, nothing in the save or browser storage; reduced motion;
  320x568, 844x390, 768x1024 and dark; axe on the menu, the card and the mirror.
