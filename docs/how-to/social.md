# Post to Instagram and X with Mark's approval

Posts for `bazibo_app`, and since 4 Dec 2026 for Mark's own `markwesterweel` ([Accounts](#accounts)),
go out through the Instagram API, one at a time, each only after Mark
answers "akkoord" to a mail about it (Mark, 2 Dec 2026: "niet te veel posten, liefst een mail per
post waarop ik in het begin zeg akkoord of niet. later moet je het zelfstandig kunnen bij een
release."). [Social post](social-post.md) makes the images and the draft caption of an update;
[Reels](#reels) below records a short video of a game being played. This page is what happens
after: the queue, the approval mail, pacing and publishing. A post is one image, a carousel or a reel.
Since 11 Dec 2026 every Bazibo post also goes to X and is a Collab with Mark's own account
([X and Collab](#x-and-collab)); since 23 Dec 2026 without exceptions unless Mark says so for that post
([Every Bazibo post is a Collab](#every-bazibo-post-is-a-collab)). Mark's own account becomes "Westerweel
Works", for his other projects ([Accounts](#accounts)).

Nothing is published unless it is `approved`. `post-due` is a dry run unless `--live`.

## What still needs Mark

His answer to each approval mail: `akkoord` or `niet`. The Instagram token is there since 2 Dec 2026
(below). For X: the app and its Client ID, then one authorization ([X: the keys](#x-the-keys)); until
then the X part of each run says it waits and calls nothing.

## The token

Two kinds work. The tools take the first that exists:

1. **System-user token (in use).** `~/.config/instagram/bazibo-fb.env` (or `FB_ENV_FILE=<path>`),
   mode 0600:

   ```
   FB_TOKEN=EAB...
   IG_USER_ID=17841466631602586
   ```

   A Meta system-user token (`EAA...` or `EAB...`) with `instagram_basic` and
   `instagram_content_publish`, for the Instagram account `IG_USER_ID` (= `bazibo_app`). Since 3 Dec
   2026 the same token is also assigned `markwesterweel`: for that queue the tools publish to its id
   from `ACCOUNTS` (below), not to `IG_USER_ID`. It does not
   expire, so there is nothing to refresh. It works on `https://graph.facebook.com` (the Instagram
   API with Facebook Login; Meta's reference lists system-user tokens in its "Unified Login" column,
   same host and endpoints). A token for another
   account is refused: every run first checks `GET /<IG_USER_ID>?fields=id,username` is
   `bazibo_app`. When this file exists but is broken (no `IG_USER_ID`, a token that does not start
   with `EA`, readable by others), the tools stop; they never fall back to the other kind silently.
2. **Instagram Login token (fallback).** `~/.config/instagram/bazibo.env` (or `IG_ENV_FILE=<path>`),
   mode 0600, one line `IG_ACCESS_TOKEN=IG...` (from the app's **Instagram** → **API setup with
   Instagram business login** → **Generate token**), used only when there is no `bazibo-fb.env`. It works
   on `https://graph.instagram.com`, is checked with `GET /me?fields=user_id,username`, and lasts 60
   days: `npm run insta -- refresh-token` renews it in place
   (`GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token`; at least 24
   hours old and not expired). A Facebook token (`EA...`) in this slot is refused. While
   `bazibo-fb.env` exists, `refresh-token` does not touch this file, so a token here runs out after
   60 days; to fall back to it later, make a fresh one.

The tools never print a token: every error passes through a redaction, and a file others can read
is refused. `npm run insta -- verify-token` (also `--verify-token`) prints the account and the kind:

```
token ok: @bazibo_app, IG user id 17841466631602586 (system-user token on https://graph.facebook.com, …/bazibo-fb.env)
```

`npm run insta -- refresh-token` with the system-user token says there is nothing to refresh.

### Replacing the system-user token (Mark)

Only when it is revoked or lost. On a computer, logged in to Facebook as yourself:

1. Open `https://business.facebook.com/settings/system-users` (business portfolio `Bazibo`).
2. Pick the system user, **Assign assets**: the Instagram account `bazibo_app` (full control) and the
   app `Bazibo posts`.
3. **Generate new token**: app `Bazibo posts`, expiry **Never**, permissions `instagram_basic` and
   `instagram_content_publish`. Copy it.
4. On the agent host:

   ```sh
   install -m 600 /dev/null ~/.config/instagram/bazibo-fb.env
   printf 'FB_TOKEN=%s\nIG_USER_ID=17841466631602586\n' 'PASTE-THE-TOKEN-HERE' > ~/.config/instagram/bazibo-fb.env
   npm run insta -- verify-token
   ```

## The queue

`social/queue.json` holds the content and the settings; changes go by PR like any other file.

| Field | What |
| --- | --- |
| `account` | `bazibo_app` (or `markwesterweel` in that queue, [Accounts](#accounts)); `--live` refuses a token that answers for another account |
| `approval_to` | where the approval mail goes |
| `media_base` | the public image host (below) |
| `graph` | `{ "version": "v27.0" }`, the Graph API version (current on 2 Dec 2026, introduced 4 Nov 2026). The host follows the token (above) |
| `pacing` | `min_days_between` (1; at least 1), `weekdays` (ISO, 1 = Monday; 1-7), `time` (`19:00`), `window_minutes` (180), `timezone` (`Europe/Amsterdam`) |
| `auto_approve_releases` | `false`. See "Later" |
| `posts[]` | in posting order: `id`, `title` (the mail subject), `kind` (`kit`, `release` or `reel`; a reel has `video`, `cover` or `thumb_offset` instead of `images`, see [Reels](#reels)), `not_before` (date or null), `hold` (optional: why the post waits for something that is not a date; while it is set, `ask` sends no mail and `post-due` posts nothing, and the posts after it wait too; a PR takes it out), `expires` (optional, a date: the last day the post may go out; after it, in Amsterdam time, a post that did not go out is skipped like a rejected one, so it never blocks the queue, the mail or the plan; the [Sunday recap](#the-sunday-recap) has it), `status` (`draft` in git), `note` (shown in the mail), `caption` (NL, for parents), `images[]` (`file` under `social/img/`, `alt` per image), `lint_allow` (content rules this post may break: the price is only in `03-ouders`), `ig_media_id` and `posted_at` (null until posted) |

The images are in `social/img/<id>/<n>.jpg`: JPEG, 1080x1350 (4:5), under 8 MB. `npm test` checks
that, the caption limits (2200 characters, 30 hashtags, 20 @-tags), alt text (1000 characters) and
the content rules of [Social post](social-post.md#content-rules).

Seeded on 2 Dec 2026 with the six posts of the style kit, in the kit's order, then `dec-2-update`
(carousel of 3) and `dec-2-limonade`, whose captions were rewritten for parents.
The same evening Mark turned down `01-welkom` as the first post and asked for the 30 games as a
carousel instead, after the first version of that image in the kit, with a slide saying the App
Store version is requested. So `00-dertig-spellen` (carousel of 5) now goes first and replaces the
single image `02-spellen`; `01-welkom` stays in the queue, rejected on the posting host. Its slides
come from the style kit on the agent host (`~/bazibo-insta-kit/src/carousel-30.js`, not in git),
not from `npm run social`.

Several updates in one carousel (Mark, 8 Dec 2026: "Ja, updates via carroussel is leuk. doe eht voor
deonderdag. Inclueif duit als taal"): `dec-8-update` (Thursday 10 Dec) shows the 8 Dec release, the
word puzzles, Aankleden and German in 8 slides, so the separate posts `dec-13-woorden` and
`dec-16-aankleden` were taken out of the queue on 9 Dec 2026. A carousel keeps to 10 slides at most
(Instagram allows 20). `npm run social` makes 1 to 3 games; for a longer carousel, render extra slides
with the same `tools/social/layout.mjs` (cover, then one slide per game). The stale `dec-2-update`
and `dec-2-limonade` (seeded 2 Dec, never asked, by now old news) were dropped the same day, on Mark's
default "weghalen" (he did not object). On 9 Dec Mark asked for German first ("Misschien in het duits als eerste, dan
nederland, woordzoekers de rest goed"): the slides are now Duits, the overview (the old cover, the only
slide with Planeten, so it stays near the front), Kaartpuzzel, Woordzoeker, Zweedse puzzel, Gevoelens,
Aankleden, Disco, and the caption follows that order. "de rest goed" was his akkoord for this version.

On 10 Dec Mark answered the mail for the first reel, `reel-aankleden-disco`: "ja denk ergens volgende
week. kun je een andere reel klaarzetten?". His yes stands, for next week: once this queue is on
main it is approved on the host with `not_before` 2026-12-14, and `reel-kaart-nl` (Kaartpuzzel,
`not_before` 2026-12-11), moved in front of it, is asked instead. Queue order still rules: the
Aankleden reel goes out only after Kaartpuzzel's is posted or rejected, and the posts after it wait
until it is out.

On 11 Dec Mark asked for an updates reel for Saturday evening ("een toffe reel maken met alle updates?
first shot de blauwe stijl, misschien beginnen met dark mode en de rest van de verzoekjes: laten we mooi
zien dat we in het open bouwen") and a recap every Sunday. So `reel-updates-open` (not before 12 Dec;
scene `tools/social/reels/updates-open.mjs`: the title card on ink, the app turning dark, the chess end
board and a move taken back, Kleurplaten's background and new pictures, then the Boekenplank and Kwartet
with ten sets, each part behind a say card; recorded again slower on 12 Dec, 55 s instead of 28 s,
then at about 35 s with pace `'steady'` the same morning, see [A new scene](#a-new-scene), "Tempo") and `recap-2026-12-13`, the first
[Sunday recap](#the-sunday-recap), go in front of Kaartpuzzel's reel. Kaartpuzzel's was asked on 11 Dec
in the mail from before X and Collab and not answered: it went back to draft ("Kaartpuzzel schuift
door"), `not_before` 14 Dec, and is asked again, with X and Collab, after the recap.
On 12 Dec the approved updates reel did not go out: `media_publish` answered `-1/2207085: Fatal` on a
finished container, with the Collab and (after #362's fallback) without it too. The recap expires on
13 Dec and the reel does not, so the recap moved in front of the reel: recap Sunday 13 Dec, the reel
from Monday 14 Dec (its akkoord stands: the order is not in the approval hash). Mark, 12 Dec 2026 21:16 ("Reel nu. Terugblik
maandag"): the recap goes on Monday 14 Dec instead (`not_before` and `expires` 14 Dec; neither is in
the approval hash, so his akkoord of 22:00 stands), and nothing goes out on Sunday 13 Dec.

On 14 Dec Kerstsfeer went live (production e6971ab), so `dec-14-kerstsfeer` (a carousel of 6 from a
copy of production served locally, `not_before` 15 Dec, `expires` 6 Jan 2027, the last day of the
layer) goes in front of `reel-kaart-nl` and `reel-aankleden-disco`. Since Mark's division of 13 Dec
the reels go to him by mail and he posts them himself, so behind them the carousel would wait for
the reels and its approval mail would not be asked; in front, the round posts it and the reels
follow when Mark has posted them (`mark-posted`).

On 16 Dec Bazibo 1.19.2 was in the App Store in the Netherlands and Belgium (after Apple's DSA trader
check), and Mark wrote "doe de insta post. ik zie bazibo in de store". So `dec-16-appstore` (a carousel
of 2 on ink, Mark's caption word for word, the price allowed as in `03-ouders`) goes right behind
`dec-14-kerstsfeer` and out at once with `post-now`. Its slides are our own drawn iPhone and iPad
outlines (no Apple photos, logos or badge) around screenshots of a copy of production served locally,
as the free iOS app (a Capacitor `ios` stand-in that owns nothing, so the padlocks show what € 1 opens;
the caption has no "volledige versie" line); the Christmas snow stays, as 1.19.2 has it too.

On 17 Dec Mark answered the five-language reel (`reel-klok-talen`) with "ik denk een post/carrousel met screens met
verschillende talen voldoende? En welke taal wil je zien? Vraag aan user. We werken aan Zweeds en Tsjechisch." So the
reel left the queue (with its video and its scene; the `lang` step stays in the recorder) and `dec-17-talen` (a carousel
of 6 on cream, not before 18 Dec) goes right behind `dec-16-appstore`, in front of the reels for the same reason as the
Kerstsfeer carousel: the same clock of Klok kijken (Hoe laat is het?, round 1 of the half hours, the free part) in Dutch,
English, German, French and Spanish, one slide each, and a last slide asking "Welke taal wil jij in Bazibo?". The caption
asks followers which language they would like next and says Swedish and Czech are being worked on. The screenshots are
of a copy of production served locally as the free web version (nothing locked), rendered with `tools/social/layout.mjs`.

On 18 Dec Mark asked for the Sunday recap by mail ("voor zondag wordt er gewerkt aan een mooie terugblik? timers, talen,
schuifpuzzel, tafels, vrije speelplek dacht ik zo."). So `recap-2026-12-20` (a carousel of 6 on ink, `not_before` and
`expires` 20 Dec) goes right behind `dec-17-talen`, in front of the reels for the same reason as the Kerstsfeer carousel. It
was made by hand rather than by `weekly-recap`, from the recap's own slides (`coverHtml`, `topicHtml` in
`tools/social/recap.mjs`): the cover, Speeltijd (Settings › Voor ouders › Speeltijd with 20 minutes and the zandlopertje),
the five languages (Settings › Taal), Tafels (a sum of the table of 2 with the dots open) and Speelplek, and an end card with
bazibo.nl and both stores instead of "We bouwen in het open". The screenshots are of a copy of production (31607b36) as the
free web version, except Speelplek: its free version shows padlocks on the garden and the street in the bar, so that one
is the full version, and the caption says so. Schuifpuzzel is left out: it is `'test'` on production (#488) and Mark has
not said "live" for it; the approval mail says how to add it.

On 21 Dec Mark asked for a post on both accounts that Cortibo is there and works, in beta, before Christmas ("Laat
een review achter als je blij bent, vertel het ons als het anders kan."). So `dec-23-cortibo-beta` is in both queues
(`not_before` 23 Dec, `expires` 24 Dec): on `bazibo_app` a carousel of 4 on cream in the kit's style with `cortibo.nl`
in the footer, right behind `recap-2026-12-20` and in front of the reels for the same reason as the Kerstsfeer
carousel, with `collab_skip` (Mark has his own post, so no Collab and no story on his account) and an `x_caption`
(the X text must carry bazibo.nl); on `markwesterweel` a carousel of 4 in Cortibo's own face, in his voice, made in
`~/markwesterweel-insta-kit` (`src/cortibo.html`). The screenshots are of production cortibo.nl (light, Dutch); the
stores are "binnenkort", as neither app was approved yet, and there is no price.

On 21 Dec Groeitegels, Code, Verbind de puntjes and Elastiekjesbord went live on bazibo.nl (production 541d8da), and on
22 Dec iOS 1.20.1, built from that commit, was in the App Store. So `dec-24-vier-spellen` (a carousel of 4 on ink, one
slide per game, `not_before` 24 Dec) goes right behind `dec-23-cortibo-beta`, in front of the reels for the same reason as
the Kerstsfeer carousel. The screenshots are of a copy of production 541d8da served locally as the free web version (each
game's free 3-5 part, nothing locked), rendered with `tools/social/layout.mjs`. Google Play has 1.20.0 without the four
and no Android release is planned yet, so the caption says the Android app gets them "met de volgende update", not
"binnenkort". It has an `x_caption`: the derived one kept only the first game.

On 22 Dec Schuifpuzzel and the Willekeurig cards per age in Woordzoeker and Zweedse puzzel went live on bazibo.nl
(production 814199a, promote run 51116427300). So `dec-25-schuif-willekeurig` (a carousel of 3 on cream, made with
`npm run social` from https://bazibo-prod.pages.dev as the free web version, `not_before` 25 Dec) goes right behind
`dec-24-vier-spellen`, in front of the reels. No store release carries them yet, so the caption says the apps get them
"met de volgende update". It has an `x_caption`. Status `draft`: nothing approved, posted or mailed here.

On 23 Dec Zo zit dat went live on bazibo.nl and the whole Boekenplank became free (Mark's "Ja, mooi! en de boekenplank mag
gratis.", production 435ef0f, promote run 51216892878). So `dec-26-boekenplank-gratis` (a carousel of 2 on ink, made with
`npm run social` from https://bazibo-prod.pages.dev as the free web version, `not_before` 26 Dec) goes right behind
`dec-25-schuif-willekeurig`, in front of the reels. The apps get it "met de volgende update". It has an `x_caption`. Status
`draft`: nothing approved, posted or mailed here.

On 23 Dec Glijhockey and the Willekeurig cards per age in Verstoppertje, Egeltje, Picturedoku, Legpuzzel and Limonade went
live on bazibo.nl (Mark's "bazibo alles live.", production 85390fb, promote run 51378083674), and Android 1.21.0 with them
went to Google Play the same evening (published that evening). So `dec-27-glijhockey-willekeurig` (a carousel of 3 on cream, made with
`npm run social` from https://bazibo-prod.pages.dev as the free web version, `not_before` 27 Dec) goes right behind
`dec-26-boekenplank-gratis`, in front of the reels. The caption says the Android app gets it "met versie 1.21" and iPhone
and iPad "met de volgende update". It has an
`x_caption`. Status `draft`: nothing approved, posted or mailed here.

On 24 Dec Zoek de verschillen went live on bazibo.nl (Mark's "live", production e02b86c, promote run 51469532935) and then
Voorlezen as an option, off by default (his "top. dan een post en het optioneel maken", production f532a21, promote run
51482849738). So `dec-28-voorlezen-verschillen` (a carousel of 3 on ink, `not_before` 28 Dec) goes right behind
`dec-27-glijhockey-willekeurig`, in front of the reels: the cover ("Voorlezen: nu als optie, met een Nederlandse en een
Vlaamse stem", the Voorlezen screen with Pim and Nathalie), a slide with Treintje's how-to card and its Lees voor button, and
Zoek de verschillen at 3-5 with two differences found. Rendered with `tools/social/layout.mjs` `slides()` from screenshots of
https://bazibo-prod.pages.dev as the free web version with Voorlezen turned on by a parent (the scripts are on the agent host,
`~/.local/state/experiments/bz-social-1228/`). A Collab like every Bazibo post (no `collab_skip`); an `x_caption` of three
caption sentences. The apps got both "met de volgende update" at first; iOS 1.21.1 was submitted the same night and released
in the App Store on 24 Dec 2026, 06:37 UTC (see below). Status `draft`.

On 25 Dec Glijhockey's speeds by age went live on bazibo.nl (Mark's mail of 24 Dec 2026, 23:54 CET: "hockey live";
`glijhockey-snel` true, #569, production cd7bdd9, promote run 51722644264). So `dec-29-glijhockey-snel` (one image on cream,
`not_before` 29 Dec) goes right behind `dec-28-voorlezen-verschillen`, in front of the reels: the menu with Rustig 3-5, Wat
sneller 6-7 and Snel 8-10 (Snel chosen), rendered with `tools/social/layout.mjs` `slides()` from a screenshot of
https://bazibo-prod.pages.dev as the full version, nothing bought (the scripts are on the agent host,
`~/.local/state/experiments/bz-social-1229/`). No store build has it yet (Android 1.21.0, iOS 1.21.1), so the caption says
the apps get it "met de volgende update". A Collab like every Bazibo post (no `collab_skip`); an `x_caption`. Status `draft`:
nothing approved, posted or mailed here.

On 25 Dec the home screen in eleven sections and a parent's own order went live on bazibo.nl (Mark's mail of 25 Dec 2026,
10:31 CET, on "secties live": "Top. Mag live"; `secties-v2` and `ouders-volgorde` true, #577, production 262fd2c, promote run
51794344130). So `dec-30-secties` (one image on ink, `not_before` 30 Dec) goes right behind `dec-29-glijhockey-snel`, in front
of the reels: the home screen from the top (Tekenen, then Puzzels), rendered with `tools/social/layout.mjs` `slides()` from a
screenshot of https://bazibo-prod.pages.dev as the full version, nothing bought (the scripts are on the agent host,
`~/.local/state/experiments/bz-social-1230/`). No store build has it yet, so the caption says the apps get it "met de
volgende update". A Collab like every Bazibo post (no `collab_skip`); an `x_caption`. Status `draft`: nothing approved,
posted or mailed here.

On 26 Dec the Rusttafel (version 5) and the Flipperkast went live on bazibo.nl in one promote (Mark's mail of 25 Dec 2026,
23:37 CET: "Dat verwerken als het kan en mag live."; his mail of 26 Dec 2026, 01:09 CET: "Mag zeker live, met de rest.";
`rusttafel` and `flipperkast` true, #590, production b42de36, promote run 51899810752). So `dec-31-rusttafel-flipperkast` (a
carousel of 2 on cream, made with `npm run social` from https://bazibo-prod.pages.dev as the free web version, `not_before`
31 Dec) goes right behind `dec-30-secties`, in front of the reels. No store build has them yet, so the caption says the
apps get them "met de volgende update". A Collab like every Bazibo post (no `collab_skip`); an `x_caption`. Status `draft`:
nothing approved, posted or mailed here.

On 26 Dec Mark wrote (mail of 26 Dec 2026, 09:53 CET): "Top. Mag dus live. Insta post mag al een terugblik voor morgen. Collab
met westerweel works." So `recap-2026-12-27` (the Sunday recap of 21-27 Dec, a carousel of 6 on cream, `not_before` and
`expires` 27 Dec) goes right behind `dec-23-cortibo-beta`, in front of `dec-24-vier-spellen` (which waited for Mark's answer;
the recap must be first in line to go out on its Sunday): the cover, the home screen in eleven sections with a parent's order
(Settings › Voor ouders › Onderdelen op het beginscherm), Glijhockey's three speeds, the Rusttafel twice (the Zandbak with the
four sand shapes and Blokje laughing; Strooien with Bol laughing at the window) and the Flipperkast's three tables (3 balls or
endless from 6). Rendered with `tools/social/layout.mjs` `slides()` and the recap's words (`tools/social/recap.mjs`) from
screenshots of https://bazibo-prod.pages.dev (production b42de36) as the full version, nothing bought, played by real taps
(the scripts are on the agent host, `~/.local/state/experiments/insta-1227/`). It has what `dec-29-glijhockey-snel`,
`dec-30-secties` and `dec-31-rusttafel-flipperkast` would have said, so those three left the queue with their images (never
asked, approved or posted), and nothing goes out twice. Store line as on 26 Dec: Android 1.22.0 (production 652bffa3) has the
sections and Glijhockey's speeds; iOS 1.22.0 waits for Apple (the App Store has 1.21.1); no build has the Rusttafel or the
Flipperkast: "De apps krijgen het met de volgende update; in de Android-app staan het beginscherm en Glijhockey er al." A Collab
like every Bazibo post; an `x_caption` of caption sentences. Mark's mail is his akkoord: on the posting host the post was asked
with `ask` (no mail sent; `dec-24-vier-spellen` went back to draft first, as the Saturday timer does, and is asked again after
Sunday) and then approved, so the 19:05 round posts it on 27 Dec. The Saturday timer finds `recap-2026-12-27` on main and drafts
nothing.

On 26 Dec 2026 Mark asked in chat for more of the week in the recap ("en voor de terugblik: talen, secties, voorleesstem ...
zoveel gedaan."), so `recap-2026-12-27` became a carousel of 10 (the most Bazibo keeps): the cover with eight highlights, the
Flipperkast, the Rusttafel twice (the Zandbak, Strooien), Zoek de verschillen, Glijhockey's three speeds, Voorlezen (Pim and
Nathalie, off by default), the home screen in eleven sections with a parent's order, three new languages (Czech, Swedish and
Turkish without the word games; American English on an en-US device) and Voor ouders (Mijn code, and in the apps "Vraag een
ouder" before the offer). Only what was live on bazibo.nl (production b42de36; `ouders-groeien` was not, so the growing plant
stays out); the caption names the rest of the week in one line (the four games of 21 Dec, Schuifpuzzel, Zo zit dat, the free
Boekenplank, which have their own posts). Store line: the Rusttafel and the Flipperkast come with the next update; Android 1.22.0
(production 652bffa3) has the rest; iOS 1.21.1 has Zoek de verschillen and Voorlezen and gets the sections, the speeds, the
languages and Voor ouders with 1.22.0. The scripts are on the agent host (`~/.local/state/experiments/insta-1227b/`, reusing
the shots of `insta-1227`). On the posting host the post was reopened, asked without mail and approved again (Mark's akkoord of
26 Dec 09:53 and this chat stand), as the approval hash covers the caption, the alt texts and the images.
`dec-28-voorlezen-verschillen` now repeats two of the recap's slides; it stays in the queue for Mark to decide.

On 30 Dec the Xylofoon went live on bazibo.nl (Mark's mail of 30 Dec 2026: "Xylofoon live"; production c9db1072, #669).
So `dec-30-xylofoon` (one image on cream, `not_before` 30 Dec) goes right behind `dec-28-voorlezen-verschillen`, in front of
the reels: free play with the eight bars, made with `npm run social -- --free` from https://bazibo-prod.pages.dev. No store
build has it yet, so the caption says the apps get it "met de volgende update". A Collab like every Bazibo post (no
`collab_skip`); an `x_caption`. Status `draft`: nothing approved, posted or mailed here.

On 24 Dec 2026 the availability line of every post not yet out was brought in line with the stores, per platform (Apple's
lookup for app id 6842174422: 1.21.1 in NL, BE and US since 24 Dec 06:37 UTC, built from production f532a21; Google
Play: 1.21.0, tag `store/1.21.0`, production 85390fb, without Zoek de verschillen and Voorlezen; the flags of every
feature named are `true` in both builds). `dec-24-vier-spellen`, `dec-25-schuif-willekeurig`, `dec-26-boekenplank-gratis`
and `dec-27-glijhockey-willekeurig` now say "Nu op bazibo.nl en in de apps." (caption, `x_caption`, note; slide 4 of the
vier-spellen carousel re-rendered with its own render script on `tools/social/layout.mjs`, only that line changed:
"Op bazibo.nl en in de apps."). `dec-28-voorlezen-verschillen` says "Nu op bazibo.nl en in de app voor iPhone en iPad. In
de Android-app komt het met de volgende update." The two `dec-15` batches (in both apps since 1.20.0) say "Nu op bazibo.nl
en in de apps." (batch 1: "; de Lachspiegel alleen op de website."). All were `draft` on the posting host, so no akkoord
was undone and no `reopen` was needed.

On 23 Dec 2026 `dec-23-cortibo-beta` went out on @bazibo_app (https://www.instagram.com/p/DhTO3a9jF-s/), and Mark wrote:
"De instapost had een collab moeten zijn met mijn eigen profiel. Van Bazibo eigenlijk altijd. Ik ga mijn profiel Westerweel
Works noemen. Daar dan de andere projecten delen. Kan daar een Cortibo post? Met screens uit de app, van de site?" So the
beta post on his own account (asked on 21 Dec, never answered, by then out of date: both apps were in the stores) was
rejected on the posting host and taken out of his queue, and `dec-24-cortibo` (a carousel of 7, `not_before` 24 Dec) takes
its place: Cortibo's own face (`~/markwesterweel-insta-kit/src/cortibo-ww.html`), with real screenshots of production
cortibo.nl on 23 Dec as on a Galaxy S23 (360x780 at 3x, light, Dutch, the free web version, nothing unlocked;
`src/shoot-cortibo.mjs` plays each game a little by real taps and keys: every word of a Woordzoeker found so the solution
letters light up, one rung of Groeiwoord, three hints in Trapjes, one move in Dammen 8x8): the home, Woordzoeker with its
solution, Groeiwoord, Trapjes, Dammen, Legpuzzel and Schuifpuzzel, and a last slide with what is free and what € 1 opens.
The caption is Dutch, then a short English paragraph (proofread by a second model). Store facts as checked that evening:
Google Play free with 1.1.0 live (1.2.0 a draft), the App Store free with 1.0 since 22 Dec; neither has Dammen, Trapjes or
Groeiwoord yet, so "de nieuwste spellen komen daar met de volgende update bij". The unlock as Cortibo itself says it: free is
every game at its easiest level as often as you like and Honeybomb every day at every level; every level and the archive are
€ 1 once (€ 0,99 in the App Store). Mark answered the first mail the same evening (21:41): "hier moet dus duidelijk worden
dat het 1 euro is, of dat het werkt met een bazibo-code". So slide 1 has it in a yellow block ("Alles open: één keer € 1. Of
gratis met je Bazibo-code: één code voor Bazibo én Cortibo."), the caption opens with it, and slide 7 has a card for the code.
Checked in Cortibo's code: a Bazibo code (the € 1 code from bazibo.nl) opens Cortibo on cortibo.nl and in both store apps
(Android 1.1.0, iOS 1.0: Instellingen › "Al een code? Vul hem hier in", checked offline); a Bazibo bought in a store has no
code, hence "Bazibo-code van bazibo.nl". Bazibo's posts after it are Collabs with this account again
([X and Collab](#x-and-collab)).

### Status

`draft` → `awaiting-approval` (the mail went out) → `approved` (Mark said akkoord) → `posted`.
`awaiting-approval` → `rejected` (Mark said niet) → `draft` again with `reopen` after the content
changed. A rejected post is skipped and never blocks the ones after it.

The status in git stays `draft`: the moves happen on the posting host, in
`~/.local/state/bazibo-social/state.json` (or `BAZIBO_SOCIAL_STATE`), so an approval does not need a
PR. When a post goes live, `post-due --live` records its `ig_media_id`, `permalink` and
`posted_at` in that state file and nowhere else: it never writes into the checkout it runs from.
(Until 10 Dec 2026 it also wrote them into the queue file; that left `~/bazibo` dirty, which stopped
the round's `git pull`, fixed by hand in #285 and #293.) To get the ids into git as well,
`npm run insta -- record-posted` lists what the state has and the queue lacks, and
`record-posted --pr` puts them in the queue on a branch in a fresh worktree of `origin/main` (under
`~/.worktrees`, or `BAZIBO_WORKTREES`), pushes it, opens a PR and removes the worktree. A media id
in the queue always counts as posted. And before it makes a container, `--live` looks at the
account's last 25 posts and stops if one has the same caption, so neither a lost state file nor a
second run posts it twice. Only one `--live` runs
at a time (a lock file next to the state), so run `--live` on one host only: the agent host, where
the token is.

Approval is bound to the content Mark saw: `ask` keeps a hash of the caption, the alt texts and the
image bytes; `approve` refuses when that changed since the mail, and `post-due` when it changed
since the akkoord. Then `reopen` and ask again.

## Accounts

Mark, 3 Dec 2026: "Mijn eigen instagram is nu ook toegevoegd. ... posten moeten we straks automatisch
doen." Each account has its own queue, images, state and image host, and the same tools and
safeties. `tools/social/queue.mjs` `ACCOUNTS` maps the names to Instagram user ids:

| Account | IG user id | Queue | Images | State on the posting host | Image host |
| --- | --- | --- | --- | --- | --- |
| `bazibo_app` | 17841466631602586 | `social/queue.json` | `social/img/` | `~/.local/state/bazibo-social/state.json` | `https://ig-media.bazibo-accept.pages.dev` |
| `markwesterweel` | 17841434802381784 | `social/markwesterweel/queue.json` | `social/markwesterweel/img/` | `~/.local/state/bazibo-social/markwesterweel/state.json` | `https://ig-markwesterweel.bazibo-accept.pages.dev` |

Every command takes `--account <name>` (default `bazibo_app`): it picks the queue, its images and its
state file. `--queue <file>` still works; then the queue's own `account` decides the images and the
state, and `--account`, when also given, must be the same or the run stops. Per account:

- **Approved only, bound to what Mark saw**: the approval hash covers that account's caption, alt
  texts and image bytes.
- **One post a day per account**: the pacing, the lock and the state are per account, and the API
  check for a post from today reads that account's own media. A post on `bazibo_app` does not stop
  one on `markwesterweel` the same evening, and the other way round.
- **The twin-caption check per account**: before a container is made, the account's last 25 posts
  are read; the same caption there stops it.
- **The right account**: with the system-user token the tools ask
  `GET /<id of that account>?fields=id,username` and stop unless the username is the queue's
  account. A queue whose `account` is not in `ACCOUNTS` is refused.
- **The mail** names the account: `Instagram-post ter akkoord (@markwesterweel): <titel>` (bazibo_app
  keeps `Instagram-post ter akkoord: <titel>`). A post may carry a `preface`, a line shown right
  under "Hoi Mark," and not part of the approval hash.

**Renamed accounts.** Mark, 23 Dec 2026: "Ik ga mijn profiel Westerweel Works noemen. Daar dan de andere
projecten delen." His account is the place for Cortibo, Nines and his other projects; Bazibo's posts reach it
as Collabs. The name `markwesterweel` stays the account's name in the tools (the queue folder, the state file,
`--account`, the mail subject `(@markwesterweel)`), whatever the profile is called on Instagram, because the
tools go by its id: with the system-user token the account check asks `GET /<id>?fields=id,username` and the
id must come back; a username that differs is taken as a rename and printed (`@markwesterweel is now called
@<new> on Instagram; the same account`), unless it is the name of another account in `ACCOUNTS` (then the id
there is wrong, and the run stops). With an Instagram Login token (`/me`, bazibo_app's fallback) the username
must still match.

Why one queue per account and not an `account` per post: the order ("the first in line goes first")
and "one mail at a time" are per account, so Mark's posts never wait behind a rejected Bazibo post
or the other way round, and Nines stays out of `social/queue.json` and `social/img/`. Why a second
branch alias of the acceptance project for the images: it is a separate deployment that nobody
visits but Instagram's fetcher, so bazibo.nl, the acceptance site and Bazibo's own image host never
contain a Nines image, and no new Cloudflare project or secret is needed.

Mark's posts are made outside the repo, with real screenshots of worldofnines.com:
`~/markwesterweel-insta-kit/` on the agent host (`src/shoot.mjs` takes the screenshots, `src/render.mjs`
renders `src/<name>.html` to `out/<name>/<n>.jpg`, both one browser under the memory cap). Copy the
JPEGs to `social/markwesterweel/img/<post-id>/`. Nines content rules apply on top of the ones here:
never name another game as a source or inspiration (Nines AGENTS.md rule 7), and only claim what is
live on worldofnines.com and Google Play.

## Pacing

Mark, 2 Dec 2026: "max 1 post (carrousel) per dag". So at most one post per calendar day in
Amsterdam (`min_days_between: 1`; the queue refuses 0), and a carousel is one post. Any day of the
week (`weekdays` 1-7), from `time` (19:00) for `window_minutes` (180), never before a post's
`not_before`, and always in queue order: the first post that is not posted or rejected must go
first. `post-due --live` publishes at most one post per run, and before it makes a container it
also looks at the account's last 25 posts: one from today (Amsterdam time) stops it, so even a lost
state file cannot make it two in a day (that stop prints "nothing to post" and exits 0, as on a
day Mark posted by hand). `npm run insta -- status` shows the earliest date for each
post if Mark answers in time. One mail at a time: the next is asked only once nothing awaits an
answer and nothing approved is still unposted ahead of it in the queue. A post approved for later
(further down the queue, with a later `not_before`) lets the draft before it be asked. It still goes
out only after the posts in front of it are posted or rejected, and the posts after it wait until it
is out.

## The commands

```sh
npm run insta -- status                # every post, its status and earliest date
npm run insta -- check                 # the queue and every image; --online also the hosted copies
npm run insta -- ask                   # next draft -> awaiting-approval, prints the mail
npm run insta -- ask --dry-run         # the same mail, nothing changed
npm run insta -- mail <id>             # the mail of a post again
npm run insta -- approve <id>          # Mark said akkoord
npm run insta -- reject <id> --reason "…"   # Mark said niet
npm run insta -- reopen <id>           # back to draft after a change
npm run insta -- post-due              # dry run: what would go out now, every check but the API
npm run insta -- post-due --live       # publish the post that is due, if any
npm run insta -- post-due --id <id>    # dry run of one post as if it were due (--now <iso> too)
npm run insta -- post-now <id>         # dry run: may this approved post go out now, on command?
npm run insta -- post-now <id> --live  # publish it now (Mark answered "nu"), the same path as post-due
npm run insta -- verify-token          # also: --verify-token
npm run insta -- refresh-token         # only for the 60-day Instagram Login token
npm run insta -- record-posted         # posted ids in the state that git lacks; --pr: a PR from a worktree
npm run insta -- mark-posted <id> --media <ig_media_id>   # Mark posted it himself in the app: record it
npm run insta -- --account markwesterweel status   # any command, for Mark's own account
```

`ask` and `mail` print the mail: `To`, `Subject` (`Instagram-post ter akkoord: <titel>`), the
attachments (absolute paths, in order) and the body, with the caption and each alt text in a code
box and "Antwoord akkoord of niet." With `--json` they print `to`, `subject`, `attachments[]`
(`path`, `name`, `content_type`), `text` and `html` (the code boxes as `<pre>`). The coding session
sends it with its mail connector; the script never sends mail.

### Post now, on command

Mark, 12 Dec 2026, after the first reel failed in the round: "dat moet ook op commando kunnen indien
het niet automatisch lukt". `npm run insta -- post-now <id> --live` publishes that one post at once,
if and only if:

- it is `approved`, and its content (and X text and Collab) is still what Mark's akkoord covered;
- it is not posted (not in the state, not in git), not on hold and not expired;
- nothing went out today (Amsterdam), and its caption is not on the account (the same checks as
  post-due: one post a day stays);
- the token is for the account.

Queue order, `not_before` and the posting window do not apply: Mark asked for it now. It goes the
same way as `post-due --live` (hosted copies checked, the Collab with its fallback, the story, X at
once in a posting window or else through the catch-up, only the state written), except that it
always makes a new container (after checking a saved one is not `PUBLISHED`). Without `--live` it is
a dry run that calls no API. `--account markwesterweel` for Mark's own.

**Mark's word.** Every approval mail ends with "Lukt het automatisch niet? Antwoord dan "nu" en
hij gaat meteen online." The coordinator session reads Mark's mail every 2 hours. When Mark answers
`nu` to the approval mail of a post (or writes `post <id> nu`, or `reel nu` for the approved reel
that has not gone out), it runs, from a worktree of an up-to-date main:

```sh
npm run insta -- post-now <id>          # the dry run: says why not, if not
npm run insta -- post-now <id> --live
```

and answers Mark in that thread with the permalink, or with the reason it did not go out. Nothing
else: `nu` alone is no akkoord (post-now refuses a post that is not approved), and nothing in the
post changes.

**A second post today, only on Mark's explicit word.** One post a day stays the rule. When Mark
explicitly says that this one post may go out although something went out today already (13 Dec
2026, `recap-2026-12-13`, media 17921801196502652), add `--allow-second-today`:

```sh
npm run insta -- post-now <id> --allow-second-today          # the dry run says it is lifted
npm run insta -- post-now <id> --live --allow-second-today
```

It lifts the one-a-day check for that one run only: `nowPost` no longer refuses because of a post
from today in the state or in git, and `publish()` gets no `isToday`, so a post from today on the
account does not stop it either. Everything else stays: approved and unchanged, not posted, not on
hold or expired, and the caption twin check (a caption already on the account is never posted
again, today or any other day). Only `post-now` takes the flag; any other command with it fails
before calling the API. Never use it on a general "post it" or on `nu` alone: it needs Mark's word
about a second post on that day.

Mark's division of 13 Dec 2026: "reels mogen naar mail. caroussel en posts kun je doen". So:

- **Reels** go to Mark by mail (video, cover and caption). He posts them by hand in the Instagram
  app, and then the coding session runs `mark-posted <id> --media <ig_media_id>`
  ([Posted by hand in the app](#posted-by-hand-in-the-app)).
- **Carousels and single-image posts** go through the tool: `post-due --live` in the round, or
  `post-now` on his word.

### Posted by hand in the app

When the API will not take an approved post and Mark posts it himself in the Instagram app (13 Dec
2026: `reel-updates-open`, after `media_publish` kept answering 2207085, #364; he used the video,
cover and caption from the mail), record it so nothing tries it again:

```sh
npm run insta -- mark-posted <id> --media <ig_media_id>
```

The media id comes from the account's recent media (`GET /<IG_ID>/media?fields=id,caption,timestamp,permalink`
with the tool's token). The command checks, with that token, that the media is among the last 50
posts of the account and has the post's caption, where line breaks, spaces and `#` do not count:
pasted into the app, Mark's caption came out with other line breaks, trailing spaces and four
hashtags without their `#`. Then it moves the post from `approved` to `posted` in the host's state,
with `by: "mark (manual, in app)"`, Instagram's `ig_media_id`, `permalink` and timestamp as
`posted_at`, and keeps the approval hash. Only an approved post whose content is still what Mark
approved can be recorded this way.

After that `post-due` and `post-now` skip it, and the one-a-day rule counts it on the day Instagram
shows. No story is posted for it (`story: not-needed`): the story is the fallback for a Collab of
ours that Instagram refused, and Mark posted this one himself. X takes it like any approved post,
once there are keys: the same day if the round runs then, otherwise through the catch-up.
`record-posted --pr` then brings the id to git. The twin check of `post-due --live` (see
[Status](#status)) treats captions the same way, so it also sees a caption that was pasted into the
app.

### The daily round (coding session)

For each account (`--account bazibo_app`, `--account markwesterweel`):

1. Read Mark's answers to `Instagram-post ter akkoord: …` (and `… (@markwesterweel): …`) and run
   `approve` or `reject` for each.
2. `npm run insta -- ask`; if it printed a mail, send it.
3. Between 19:00 and 22:00, any day: `npm run insta -- post-due --live` (the timer does this, below).
   It posts at most one post, and only one that is due, and records it in the host's state only.
4. Now and then: `npm run insta -- record-posted --pr`, so git has the media ids too.
5. For `bazibo_app`, `post-due --live` then does the Collab, the story fallback and X
   ([X and Collab](#x-and-collab)); `npm run insta -- x-status` shows where each post is.

Run 1 and 2 from a worktree of an up-to-date main (not the shared `~/bazibo` checkout), so the
images match what is hosted.

## X and Collab

Mark, 11 Dec 2026 (mail "Bazibo: elke Instagram-post ook op X en op mijn eigen Instagram"):

> 1. X: dezelfde post op het Bazibo-account op X, op hetzelfde moment, met dezelfde afbeelding of
>    video. De tekst kort genoeg voor X (maximaal 280 tekens), met een link naar bazibo.nl. Geen andere
>    inhoud dan op Instagram.
> 2. Mijn persoonlijke Instagram: maak de post als Collab met mijn eigen account, zodat hij op beide
>    profielen staat. Lukt dat niet, dan een story op mijn account die naar de Bazibo-post verwijst.
> 3. Inhalen: X heeft nu maar 1 oude post. Zet de laatste Instagram-posts er ook op, maar niet
>    allemaal tegelijk: één per dag, de nieuwste eerst.
> 4. In de akkoordmail die ik krijg, laat je voortaan per post zien wat er op Instagram, op X en op
>    mijn eigen account komt. Ik keur het in één keer goed.

`social/queue.json` opts in with `crosspost` (Mark's own queue has none, so it works as before):

```json
"crosspost": { "x": { "link": "bazibo.nl" }, "collaborators": ["markwesterweel"], "story_fallback": "markwesterweel" }
```

A post can narrow it, by PR like any content change: `x_caption` (the X text, instead of the derived
one), `x_media` (1 to 4 image numbers, in order, instead of the first four), `x_skip` and
`collab_skip` (a reason; then no X, or no Collab; `collab_skip` only on Mark's explicit word, below).
`tools/social/crosspost.mjs` holds the rules.

### Every Bazibo post is a Collab

Mark, 23 Dec 2026, after `dec-23-cortibo-beta` went out on @bazibo_app alone
(https://www.instagram.com/p/DhTO3a9jF-s/): "De instapost had een collab moeten zijn met mijn eigen profiel.
Van Bazibo eigenlijk altijd." That post had `collab_skip` (his own account had a Cortibo post of its own). So:

- Every @bazibo_app post is a Collab with Mark's own account (`markwesterweel`, the profile "Westerweel
  Works"): `crosspost.collaborators` in `social/queue.json`, the default for every post. Carousels, single
  images and reels alike; a reel that Mark posts by hand from @bazibo_app: he invites his own account there (Tag people › Invite collaborator).
- `collab_skip` only on Mark's explicit word for that post: the test "every @bazibo_app post still to go is a
  Collab" in `tests/crosspost.test.js` fails on any other, until the post is named there with his words.
- A post that is already online cannot become a Collab through the API: `collaborators` is a field of the
  container, set when the post is made, and the API has no call to add one to a published post. So
  `dec-23-cortibo-beta` stays as it went out; nothing is deleted or posted again.
- The collaborator is named in the queue by its account name (`markwesterweel`), and invited by its username
  of that moment: at post time the run looks it up by id (`GET /<his id>?fields=id,username`), so the Collab
  survives the rename to "Westerweel Works". The state keeps the account name in `collab_invited` and the
  username the container carried in `collab_handles`. If the lookup fails, the run invites the name in the
  queue and says so (`collab: could not look up …`); a stale name is refused by Instagram, and then the story
  follows as below.
- **Accepting.** An invite is not accepted by itself, also not between accounts of one owner: the invited
  account accepts it. The tools do that for Mark through the API (step 2 below), as the system-user token is
  assigned to his account too; on 13, 15, 18 and 20 Dec 2026 each invite was accepted on the first try.
  Only when that does not work within three days (six tries; the round prints `collab: … not accepted
  yet`) Mark accepts it in the Instagram app: Profile › Menu › Tags and mentions (or the notification). Until it is accepted the post shows on @bazibo_app only.

### One akkoord for all three

The approval mail of a cross-posted post has three blocks: `1. Instagram (@bazibo_app)` (the caption
and alt texts, as before), `2. X` (the X text in a code box with its length, which images or the
video) and `3. Jouw account (@markwesterweel)` (Collab, else the story). The subject stays
`Instagram-post ter akkoord: <titel>`. The approval hash (`approvalHash` in `queue.mjs`) covers the
Instagram post and the X text, the bytes of the X media, the collaborators and the story fallback,
so a change to any of them after the mail blocks `approve`, and after the akkoord blocks `post-due`.
A carousel of more than four: X takes four images per post, so the first four go, and the mail says
so and how to pick others ("X: 1, 3, 5, 8" in Mark's answer becomes `x_media` in a PR and a new mail).

An akkoord on a mail asked before cross-posting began (`CROSSPOST_SINCE`, the end of 11 Dec 2026;
its hash is the Instagram-only one) still counts, for Instagram only: that post goes out without Collab and without X (`approve` and `post-due` say so),
and X gets it through the catch-up below.

### The X text

Derived from the caption, the same every time (`deriveXCaption`), so X never says what Instagram does
not: it drops the hashtag lines, the lines about Instagram (the DM invitation), any GoFundMe line and
inline hashtags; keeps the first paragraph (whole sentences if it is long), then the next paragraphs
or their first sentences while they fit; and ends with the caption's sentence with the link ("Speel
gratis op bazibo.nl."; a carousel's "Swipe voor …, en" goes) or the bare link. It stays 5 under 280,
counted as X does (a link is 23, an emoji 2). `npm test` checks every queued post. A post that
mentions GoFundMe never goes to X (GoFundMe only on Instagram, Mark 7 Dec 2026).

### At publishing

`post-due --live` for `bazibo_app`, after the Instagram steps above:

1. **Collab**: the post's own container (the image, the carousel, not its items, or the reel) has
   `collaborators=["<his username>"]`, looked up by his id just before (Graph API v27.0, IG User Media
   reference, checked again 23 Dec 2026: "For Feed image, Reels and Carousels only. A list of up to 3
   instagram usernames as collaborators on an ig media"; "Not supported for Stories"). If Instagram refuses the container with it, the same post
   is made without, and the reason is kept for the story. A server error, a rate limit or a network
   failure is no refusal: the run stops and the next one tries again, with the Collab.
   The same when `media_publish` refuses a finished container that has the Collab (12 Dec 2026:
   the reel `reel-updates-open` got `HTTP 400 OAuthException -1/2207085: Fatal` there; Meta does
   not document 2207085): the run first checks the refused container is not `PUBLISHED` and the
   caption is not on the account, then makes a new container without the Collab and publishes that
   once (`collab_error` says why, so the story follows). A temporary error (subcodes 2207001,
   2207003, 2207008, 2207027, 2207053) is no refusal.
2. **The invite**: the system-user token is assigned to `markwesterweel` too, so the run accepts the
   invite for Mark, as he asked: `GET /<his id>/collaboration_invites`, then
   `POST /<his id>/collaboration_invites` with `media_id` and `accept=true` (Instagram API with
   Facebook Login only, `instagram_basic`, 50 calls a day; feed images, reels and carousels, not stories;
   Meta's "Collaboration Invites" page and changelog of 3 Dec 2025). An invite that is not listed yet stays
   `pending` and the next runs try again (six tries in three days); then it waits for Mark in the app
   (Instagram › Profile › Menu › Tags and mentions, or the notification). Once accepted, the post
   may also be listed among @markwesterweel's own media, so his own queue's "a post from today"
   check can see it and wait for the next day.
3. **The story**, only when the Collab was refused: a story on `markwesterweel` with the post's first
   image (or the reel's video) and a mention of `@bazibo_app` (`media_type=STORIES`, `user_tags`). A
   link sticker is not possible: "Publishing stickers (i.e., link, poll, location) is not supported".
   Tried once (recorded before the call, so never twice).
4. **X**: the same post on X, at once: the X text and the same files from git (images by simple
   upload, the reel's MP4 in 4 MB chunks), then `POST /2/tweets` with the media ids. Before it, the
   keys must answer as `X_USERNAME`, and the account's last 10 posts must not have the same text
   (links aside); if one does, that post is recorded instead (a lost state file never posts twice).

Commands that change the state (`ask`, `approve`, `reject`, `reopen`, `x-retry`,
`x-catchup-approve`) take the same lock as `post-due --live`, so neither overwrites the other; while
a run holds it they wait up to ten minutes, then stop with "try again in a few minutes". The X
token refresh has its own lock, and reads the token file again once it holds it. The catch-up never
takes a post with a hand-written `x_caption` that Mark's akkoord did not show.

Each outcome goes into the state file (`collab_invited`, `collab_handles`, `collab_error`, `collab`, `story`, `x`),
never into the checkout. None of them stops the Instagram part, and an Instagram error is reported
after they ran. Three failed X tries stop that post (`x-retry <id>` clears it). The lines the run
prints start with `collab:`, `story:` or `x:` (`FAILED` when something went wrong); the round script
copies those into the digest notes.

### The X catch-up

The posts that are on Instagram and not on X go to X one a day, the newest first, in the posting
window. Mark approved that in his mail; `npm run insta -- x-catchup-approve --mail <its Gmail id>`
records it in the state (`x_catchup`: the mail, and per post the hash of its X text and media at
that moment) and prints each post's X text, so the mail to Mark can show them. A post whose content
changed since it went on Instagram (its approved hash no longer matches) is skipped. The round then takes, in the window: a post that went on Instagram today first (that
is "the same moment"); otherwise, if nothing went to X today, the newest waiting post. A post whose
X content changed after the mail waits. A post approved before 11 Dec that goes on Instagram later
joins the catch-up by itself, under the same mail. On 11 Dec 2026 Mark wrote that the 30-games carousel is out of date ("een beeld met 30
spelletjes is nu al outdated. we zitten boven de 40"), so `00-dertig-spellen` has an `x_skip`: it stays on
Instagram as it went out (its approval still matches, as `x_skip` is not part of the Instagram
hash), and the catch-up takes only `dec-8-update` and `dec-7-appstore`. Nothing goes to X without either a full akkoord or
that recorded mail.

### X: the keys

X API, pay per use since February 2026 (docs.x.com, 11 Dec 2026): `$0.015` per post, `$0.20` per post
with a link. Every Bazibo post has the link to bazibo.nl, so about `$0.20` a post: one a day is about
`$6` a month. Credits are bought in advance in the console; set a spending limit there. New apps get
OAuth 2.0 only ("OAuth 1.0a is disabled for newly created apps and is scheduled to be retired on March
31, 2027"), so:

1. Mark, logged in on X as the Bazibo account: `console.x.com` › **Create App** (name `Bazibo posts`).
2. In the app: **User authentication settings** › **Set up**: OAuth 2.0 on, type of app **Native App**
   (a public client: no secret to keep), callback URI
   `https://agent-lxc.<tailnet>.ts.net:8443/x/callback` (the agent host on the tailnet), website
   `https://bazibo.nl`. Save.
3. **Keys and tokens**: copy the **Client ID** (not secret). Billing: buy credits, set a limit.
4. Coding session, on the agent host:

   ```sh
   install -d -m 700 ~/.config/bazibo-social
   install -m 600 /dev/null ~/.config/bazibo-social/x.env
   printf 'X_USERNAME=%s\nX_CLIENT_ID=%s\nX_REDIRECT_URI=%s\n' '<handle>' '<client id>' 'https://agent-lxc.<tailnet>.ts.net:8443/x/callback' > ~/.config/bazibo-social/x.env
   sudo tailscale serve --bg --https=8443 http://127.0.0.1:8765   # HTTPS, on the tailnet only
   npm run insta -- x-authorize     # prints the address, waits up to 24 hours
   ```

5. Mark opens that address on a device with Tailscale on (his phone), logged in on X as the Bazibo
   account, and taps **Authorize app**. X sends the browser back to the agent host, which trades the
   code for the tokens within its 30 seconds (it waits for exactly that redirect, with that `state`),
   checks `/2/users/me` is `X_USERNAME`, and writes `~/.config/bazibo-social/x-oauth2.json` (0600).
   The page says "Gelukt". Then `sudo tailscale serve --https=8443 off`.
6. `npm run insta -- x-verify` prints `X keys ok: @<handle>`. Back up `x.env` and the token file in
   OpenBao (`kv/westerweel/bazibo-x`).

The access token lasts two hours; each run refreshes it with the refresh token (`offline.access`)
and writes the new pair at once. Scopes: `tweet.read tweet.write users.read media offline.access`. An
older app that still has OAuth 1.0a can use `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN` and
`X_ACCESS_TOKEN_SECRET` instead (until 31 Mar 2027; generated after setting **Read and write**). The
tools never print a key or token (`redactX`), and refuse a keys file others can read.

### Commands

```sh
npm run insta -- x-status                       # per posted post: on X, waiting, or why not; the next round's pick
npm run insta -- x-catchup-approve --mail <id>  # record Mark's mail as the catch-up approval
npm run insta -- x-authorize                    # OAuth 2.0, once (above)
npm run insta -- x-verify                       # the keys answer as X_USERNAME (one paid read)
npm run insta -- x-retry <id>                   # try X again after three failures
npm run insta -- post-due                       # the dry run also says what X gets this round
```

## The image host

The API takes an `image_url` that Instagram's servers fetch, so each image must be at a public
HTTPS URL when the container is made. They are served from a branch alias of the acceptance Pages
project, one per account:

```
https://ig-media.bazibo-accept.pages.dev/<post-id>/<n>.jpg            (bazibo_app)
https://ig-markwesterweel.bazibo-accept.pages.dev/<post-id>/<n>.jpg   (markwesterweel)
```

The workflow `.github/workflows/social-media.yml` deploys each account's images there
(`insta stage <dir> --account <name>`, then `wrangler pages deploy --branch <alias>`) on every merge to
main that changes `social/`, or by hand.
Why there: it is a project we already run, and the alias is a separate deployment, so the
acceptance site, bazibo.nl, the app and its service worker cache never contain these files. The
files are `noindex`, without a robots.txt (Instagram must be able to fetch them). The workflow
only deploys from main, and the PR previews in `ci.yml` skip a branch whose alias would start with
`ig-`. Before publishing,
`post-due` checks each hosted copy answers 200 as `image/jpeg` and is byte for byte the file in git.

## How a post is published

`post-due --live` for the post that is due, on the host of the token (`graph.facebook.com` for the
system-user token, `graph.instagram.com` for an Instagram Login token), API version `v27.0`:

1. System-user token: `GET /<IG_USER_ID>?fields=id,username`; Instagram Login token:
   `GET /me?fields=user_id,username`. It must be `bazibo_app`; that id is `<IG_ID>` below.
2. `GET /<IG_ID>/media?fields=id,caption,timestamp`: stops when the caption is already there, or
   when the account already has a post from today. One image: `POST /<IG_ID>/media` with `image_url`, `alt_text`, `caption`. A carousel: one
   `POST /<IG_ID>/media` per image with `image_url`, `alt_text`, `is_carousel_item=true`, then
   `POST /<IG_ID>/media` with `media_type=CAROUSEL`, `children=<id,id,...>`, `caption`. A reel: one
   `POST /<IG_ID>/media` with `media_type=REELS`, `video_url`, `cover_url` (or `thumb_offset`),
   `share_to_feed=true` and `caption`; with the system-user token the video goes up as the approved
   file's bytes: `upload_type=resumable` on the container (no `video_url`), then
   `POST https://rupload.facebook.com/ig-api-upload/v27.0/<container>` with the headers
   `Authorization: OAuth <token>`, `offset: 0`, `file_size: <bytes>` and the bytes (a 400 from
   rupload is sent again, at most 3 times). The container id is saved to the state at once.
3. `GET /<container>?fields=status_code` once a minute until `FINISHED` (at most 6 times); `ERROR` or
   `EXPIRED` stops.
4. `GET /<IG_ID>/content_publishing_limit`: stops when the 24-hour quota is used.
5. `POST /<IG_ID>/media_publish` with `creation_id`, then `GET /<media>?fields=permalink`. An answer
   `-1/2207085` ("Fatal", Meta's generic error) is tried again on the same container, at most 3
   times, after 45 and 90 seconds, each time only after checking the container is not `PUBLISHED`
   and the caption is not on the account. Still refused with the Collab: the container without it
   (#362). Still refused: the run fails, and the state keeps that container as `publish_refused`
   (with `publish_error`), so the next run makes a new one instead of trying it again.

Why (#364): on 12 Dec 2026 `media_publish` answered `-1/2207085` to three FINISHED reel containers
made from `video_url`, with and without the Collab, while images and carousels published fine on the
same token (permissions `instagram_basic`, `instagram_content_publish`; quota 0/100). Meta does not
document 2207085. Others report it for reels from `video_url` (gone with the resumable upload), right
after `FINISHED` (gone on a retry a little later), and for a missing asset role in the business
portfolio. The first two change nothing Mark approved (the same file, caption and cover), so those
are what the tools do.

If it stops after step 2, the next run checks the saved container: `FINISHED` is published,
`EXPIRED`/`ERROR` is made again, and `PUBLISHED` is never published again (look the post up and
record its media id). A container still `IN_PROGRESS` after the 6 checks (a video can take a few
minutes) prints `not online yet: …` and exits 0, so the timer's next run (21:05) goes on with that
same container; nothing is published unfinished, and no second container is made. A saved container
goes through the same checks as a new one before it is published (approved with the same hash, the
hosted copies, no post on the account today, no twin caption), and one that turned `PUBLISHED`
meanwhile is never published again. `--offline` (skip the hosted copies) is for a dry run only.

Limits from the docs (2 Dec 2026): JPEG only, 4:5 to 1.91:1, 320-1440 px wide, 8 MB; caption 2200
characters, 30 hashtags, 20 @-tags; alt text 1000 characters; up to 20 items in a carousel, which
takes the first image's ratio; 100 API posts per 24 hours (`content_publishing_limit` reported
`quota_total` 100 for `bazibo_app` on 2 Dec 2026).

## Later

- **Releases without a mail**: with `auto_approve_releases: true`, `ask` approves a post of `kind`
  `release` straight away instead of mailing; `kit` posts always go by Mark. It stays `false` until
  Mark says so; the pacing and the content checks still apply.
- **Comments** (not built): reading and answering comments, and collecting what is feedback, needs
  the `instagram_manage_comments` permission on the system-user token (or
  `instagram_business_manage_comments` on an Instagram Login token), then
  `GET /<media>/comments` and `POST /<comment>/replies`, and ideally the comments webhook. That is a
  separate step after Mark has seen the first posts go out.
- **The timer** (on the agent host, not in git): `bazibo-insta.timer` runs
  `~/.local/bin/bazibo-insta-round.sh` at 19:05 and 21:05. It fast-forwards `~/bazibo` to main when
  that checkout is clean, then runs `post-due --live` once per account (`--account bazibo_app`, then
  `--account markwesterweel`), so each publishes at most one approved, due post. Asking and approving
  stay with the coding session. The run writes only the state files, so the checkout stays clean and
  the next pull goes through.

## Reels

Mark, 10 Dec 2026: "kunnen we ook iets van reels maken? door middel van screenshot en spelletjes
spelen?" A reel is a short video of a game being played, made by a script, and it goes through the
same queue, approval mail, pacing and checks as any post. A reel is that day's one post.

### In the queue

```json
{ "id": "reel-kaart-nl", "title": "De provincies op hun plek", "kind": "reel", "not_before": "2026-12-11",
  "status": "draft", "note": "…", "caption": "…",
  "video": "reel-kaart-nl/reel.mp4", "cover": "reel-kaart-nl/cover.jpg",
  "ig_media_id": null, "posted_at": null }
```

- `video`: an MP4 under the account's `img/` folder. `npm test` and `check` hold it to Instagram's
  reel specs (Graph API reference, checked 10 Dec 2026, v27.0): MP4 with the moov atom first and no
  edit list, H.264 (or HEVC), 23-60 fps, AAC at most 48 kHz mono or stereo. And to Bazibo's own:
  1080x1920 (9:16), 3-60 s (the recorder makes 15-30 s, up to 60 for a scene with `maxSeconds`), at most 20 MB (Cloudflare Pages serves 25 MiB
  per file). `tools/social/mp4.mjs` reads this from the file itself, without ffprobe.
- `cover` (optional): a JPEG of 1080x1920 under 8 MB, sent as `cover_url`. Or `thumb_offset`
  (milliseconds into the video) instead; not both, as Instagram ignores `thumb_offset` next to a cover.
- No `images` and no alt text: the Graph API takes `alt_text` "for image posts only".
- The approval hash covers the caption, the video and cover bytes and `thumb_offset`, so a new
  recording after the akkoord means `reopen` and a new mail.
- `stage` puts the video and the cover on the image host next to the images; `post-due` checks
  the hosted copies are byte for byte the files in git, the video served as `video/mp4`.

The approval mail (`Instagram-post ter akkoord: <titel> (reel)`, the same subject start the round
looks for) links the video on the image host, `https://ig-media.bazibo-accept.pages.dev/<id>/reel.mp4`,
which is exactly the file Instagram will fetch, so Mark watches it before he answers. The cover is
attached; the caption is in a code box; it says there is no alt text for a reel. Mark answers
`akkoord` or `niet` as for any post.

### Recording one

```sh
pgrep -c chrome-headless   # must print 0
timeout -s KILL 900 systemd-run --user --scope -q -p MemoryMax=1500M -p MemorySwapMax=0 \
  npm run reel -- kaart-nl
```

`tools/social/record-reel.mjs` takes a scene from `tools/social/reels/<name>.mjs` and writes
`social/img/<scene id>/reel.mp4` and `cover.jpg` (work files in the gitignored
`tools/social/out/<scene id>/`). What it does:

1. It plays a copy of `origin/production`'s `web/` (`git archive`), served on 127.0.0.1, so the
   release flags are production's: a `'test'` flag is off, and only what is live on bazibo.nl shows.
   It refuses a scene whose games have no home tile there. (`--ref <ref>` plays another ref,
   `--web <dir>` a folder, `--base <url>` a site.)
2. A phone in portrait, 360x640 CSS pixels at 3x, filmed with Chrome's screencast at 1080x1920
   (`--force-device-scale-factor=3`; without it the screencast films CSS pixels). The full version is
   owned (a stand-in store, as in `shoot.mjs`; `--free` leaves it out), so no padlocks; a reel that
   shows a paid part says so in its caption ("In het filmpje speelt de volledige versie; elk spel
   heeft ook een gratis deel.").
3. The scene's steps are real touch events (taps, and drags and lines by the clock), with a soft
   dot where the finger is. Only the game: no camera, no microphone, no people, no data of anyone.
4. The sound is the game's own: every Web Audio context the app makes also feeds a tap that keeps
   its samples and when they played. No other music, ever. A scene with no sound gets a silent track.
5. ffmpeg puts a title card before (2.2 s, or its reading time with `pace: 'calm'`, or 3 s with `pace: 'steady'`: the kit's header,
   the game's tile, the title, the footer "bazibo.nl · vanaf 3 jaar · zonder reclame"; also the cover)
   and a card after (2.6 s, or its reading time, or 3 s, on ink: "Speel gratis op bazibo.nl"), and encodes H.264 High (yuv420p, BT.709, 30 fps, closed GOPs of 2 s,
   CRF 22, at most 6 Mbit/s), AAC 128 kbps 48 kHz stereo, `+faststart`, no edit list. The whole reel
   must be 15-30 s (a scene may set `maxSeconds`, at most 60), or the tool stops and names the length.

ffmpeg needs libx264: `FFMPEG=<path>`, an `ffmpeg` on the PATH, or else the static build of the
`imageio-ffmpeg` wheel through `uv` (what the agent host uses).

### A new scene

A scene is a small module in `tools/social/reels/`:

```js
export default {
  id: 'reel-kaart-nl',                 // the queue post id and its folder under social/img/
  games: ['kaart'],                     // home tiles that must be on the site (live)
  intro: { tag: 'Leren', group: 'learning', title: 'De provincies op hun plek', lead: 'Kaartpuzzel: Nederland' },
  outro: { title: 'Speel gratis op bazibo.nl', lead: 'Spelletjes vanaf 3 jaar, voor alle leeftijden' },
  steps: [
    { open: 'kaart', wait: 800 },                            // from home: scroll to its tile, tap it
    { tap: "#kaart-tiers [data-round='nl-t1-1']", wait: 900 }, // tap the first visible match
    { card: true, wait: 700 },                               // close the how-to card if it is up
    { drag: "#km-tray .km-chip[data-id='NB']", to: "#km-regions .km-reg[data-id='NB']", dy: 44, ms: 750, wait: 1300 },
    { path: '#teken-canvas', points: [[0.5, 0.5], [0.6, 0.3]], ms: 900 },  // a finger line, fractions of the box
    { tap: '#teken-canvas', at: [0.5, 0.1] },                // a tap at a point of the box
    { scroll: '#some-element' }, { wait: 500 },
  ],
};
```

Two more steps for a reel about several things (the updates reel of 12 Dec 2026): `{ say: 'Donker',
kicker: 'Op verzoek van een ouder' }` puts a card over the whole screen in the deep blue of the title
cards (Fredoka, the kicker small above), and the steps after it run under it, so the next game opens
unseen (`{ open: '<game>', fast: true }` skips the smooth scroll there); `{ unsay: true }` fades it away
(a scene may not end with it up). The card is styled through the CSSOM and its font loaded from bytes
(FontFace), as the app's CSP allows no inline style. A scene of several games may
set `maxSeconds` (at most 60, the queue's limit for a reel), and `intro: { dark: true, mark: true }`
makes the title card ink with the Bazibo mark instead of a game's tile.

**Tempo.** Mark, 11 Dec 2026 (23:53), on the first updates reel (28 s): "Opzet filmpje is goed, maar gaat
allemaal iets te snel. het tempo ligt te hoog om het goed te volgen." So a card stays up long enough to
read: about 2.5 words a second plus 1 s, at least 2.5 s (`readSeconds` in `tools/social/reel.mjs`;
a say card's kicker is a short label and does not count). `unsay` waits until the say card has been up
that long, however quickly the steps under it ran (`hold: <ms>` on the say step sets another time).
A scene with `pace: 'calm'` also holds its title card and the card after by that rule, and pauses
400 ms before and 350 ms after every touch the viewer sees (taps, opening a game, drags and lines; not
under a say card), with drags and lines of
1.1 s (`quick: true` on a tap leaves its pauses out: the first half of one move, like picking up a
chess piece); then give each result a wait of 1.5-2 s and cut shots rather than hurry. A calm reel of
several games comes out at 40-55 s (60 is the hard limit, keep some room under it).

Mark, 12 Dec 2026 (09:00), on that 55 s version: "Dit is weer te langzaam als de vorige 28 was, probeer 35
seconden. Dan is het 25% i.p.v. gelijk 100%". So `pace: 'steady'` sits between the two: the title card
and the card after 3 s each, a say card 2 s plus 0.1 s for each word over four, at most 2.5 s
(`sayHold`; `hold` still overrides it), and 200 ms before and 150 ms after each touch the viewer sees,
with drags of 0.85 s and lines of 1 s (`STEADY`). Results get about 1 s. The updates reel is steady now:
about 36 s, with `maxSeconds: 40`.

One more step for a reel about the languages (the five-language reel of 17 Dec 2026, Mark's mail: one game switching
through the five languages): `{ lang: 'fr' }` picks the app's language as Settings › Taal does (a click on that button,
which need not be on screen), only under a say card (`sceneProblems` refuses it elsewhere: the viewer never sees a button
change that no finger touched). An open game stays open and is drawn again in that language, so the reel showed
the same clock of Klok kijken in Dutch, English, German, French and Spanish without leaving the round; the outro said
where a parent picks the language. That reel (`reel-klok-talen`) was withdrawn on 17 Dec 2026 for the carousel
`dec-17-talen` (Mark's mail); its scene is in git history (`tools/social/reels/klok-talen.mjs`).

`dy` lets go that many pixels below the target, for a game that lifts a dragged piece above the
finger (Kaartpuzzel: 44). Pick a fixed round, so the pieces come in the same order every time. Play it
with `--no-cards` first, then look at a few frames; trim the waits until it fits 15-30 s (or its `maxSeconds`) with some
room (the steps take a little longer on a busy machine; `--timing` prints how long each step took). `tests/reel.test.js` checks every scene
(`sceneProblems`) and that each one has its reel in the queue. Then add the queue entry (a Dutch
caption for parents, by the [content rules](social-post.md#content-rules); no GoFundMe in Bazibo's
posts) as a draft, in a PR; the merge puts the video on the image host.

The first three (10 Dec 2026): `reel-aankleden-disco` (Bol dressed in Aankleden, then dancing in
Disco in that outfit), `reel-kaart-nl` (six provinces into place, each with its fact) and
`reel-tekenen-spiegel` (the mirror with 8 lines, a flower and stamps). In the queue they alternate
with the kit's posts. Since 10 Dec Kaartpuzzel's goes first and Aankleden's right after it (not before 14 Dec, Mark:
"ergens volgende week"); since 11 Dec the updates reel and the first Sunday recap go before them, and
Kaartpuzzel's is not before 14 Dec too.

## The Sunday recap

Mark, 11 Dec 2026: "We kunnen elke zondag een terugblik doen op de week (zeker met de zaterdag release
en dat het aankomende week in playstore komt?)". Every Sunday a carousel "Terugblik op de week": what
went live on bazibo.nl that week (Monday to Sunday), from production screenshots in the kit's style, on
ink. It is an ordinary queue post: one approval mail with Instagram, X and Collab, Mark's akkoord, the
19:05 round. Two things are its own: `not_before` and `expires` are its Sunday, so it goes out that
evening or not at all (an akkoord on Monday does nothing and blocks nothing), and it goes into the
queue in front of the posts that have no date or a date after the Saturday.

```sh
npm run insta -- weekly-recap --week 2026-12-13          # dry run: topics, caption, X text, its place
npm run insta -- weekly-recap --week 2026-12-13 --write  # slides into social/img/recap-<sunday>/, the draft into the queue
```

Run `--write` in a worktree of `origin/main` (the timer does), under the memory cap, one browser at a
time. The slides: a cover (the week and what is new, with the games' tiles), one slide per topic (the
kit's single-game slide with a phone), and an end card "We bouwen in het open" with
`hallo@bazibo.nl` (and the store line, if any). Ten at most: seven topics get a slide, the rest is
one caption line ("Verder: ook vernieuwd: …"). The screenshots come from a copy of
`origin/production`'s `web/` served on 127.0.0.1 (as the reel recorder does), so only what is live
shows; a game of the spec that is off or `'test'` there stops the run.

**The words.** From `social/recaps/<sunday>.json` when it exists (by hand or by the coding session,
any time in the week, in a PR); else from production itself: the games that came that week and the
release flags that turned on (`release.js` at the last production commit before Monday against now),
in Dutch from `FLAG_TOPICS` in `tools/social/recap.mjs` and the games' own names; flags that show
nothing (`QUIET_FLAGS`) stay out. A new flag worth a better line gets one in `FLAG_TOPICS`. The spec:

```json
{ "week": "2026-12-13",
  "intro": "One or two sentences under the week (optional).",
  "topics": [
    { "title": "Licht of donker", "text": "…", "shot": "dark" },
    { "game": "kwartet", "title": "Kwartet met tien sets", "text": "…" },
    { "game": "schaak", "title": "…", "text": "…", "alt": "what the phone shows", "shot": { "steps": [ … ] } },
    { "title": "Grote schermen", "text": "…", "shot": null }
  ],
  "store": "One line about the stores (optional)." }
```

A topic with a `game` gets that game's screenshot (shoot.mjs's scene for it, or its first free level);
`shot` is `dark` (the home screen in Donker), `german` (the home screen in German), `settings`, `null`
(no slide, the caption only) or `{ steps }` played like a [reel scene](#a-new-scene) before the
screenshot (then `alt` says what the phone shows). The caption: "Terugblik op de week: 7 tot en met 13
december.", the intro, a line per topic, the store line, "Swipe voor alles, en speel gratis op
bazibo.nl.", the tips line with `hallo@bazibo.nl` and the DM, hashtags. The X text is derived as for
any post.

### The Saturday timer

`bazibo-recap.timer` (user unit on the agent host) runs `tools/social/recap-round.sh` from `~/bazibo`
on Saturday at 21:35, after the 19:05 and 21:05 rounds:

1. **Draft**, unless `origin/main` already has `recap-<next Sunday>`: `weekly-recap --write` in a fresh
   worktree of `origin/main`; only `social/queue.json` and `social/img/recap-<sunday>/*.jpg` may
   change, or it stops. A commit, a PR, then it waits for every CI check to pass (at most 75 minutes; a
   failed check stops it, unmerged), merges with `--match-head-commit`, and waits until the image host
   has the last slide byte for byte.
2. **Ask**, in a fresh worktree of the new main: when the recap is the first post still to go, a post
   behind it that waits for Mark's answer goes back to draft (one mail at a time; it is asked again after Sunday), then `ask --dry-run`; only
   when the post it would ask is the recap, `ask --json` and `tools/social/send-ask.py` send the mail.
   A post before it that is not out yet (Saturday's own post still waiting for an akkoord) means no
   mail: the run says so in the digest notes and a ping, and the coding session's round asks later.

It runs on a Saturday only (no `Persistent`: a run caught up on Monday would draft the wrong week),
stops when another browser is still running after 30 minutes, and merges only when no check is pending
or failed and `test` and `smoke` passed. It never approves and never posts, and never touches the checkout `~/bazibo`. The recap is never approved
without a mail, even with `auto_approve_releases`, and goes to X on its Sunday only, also after a failed X try. Every outcome goes to
`~/.local/state/experiments/digest-notes.md` and a Ratatoskr ping; the run's log is
`~/.local/state/bazibo-social/recap.log`. When nothing went live that week there is no recap.

`send-ask.py` sends the mail exactly as `ask --json` prints it (text, HTML, the attachments) by SMTP,
with the login in `~/.config/bazibo-social/smtp.env` (0600: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
`SMTP_PASS`, `MAIL_FROM`, `MAIL_REPLY_TO`; from the Soverin login in OpenBao `kv/westerweel/soverin`,
"read and send only"). It only sends to `mark@westerweel.work`; `Reply-To` is the mailbox where the
coding session reads Mark's answers, so his "akkoord" reaches the round. `SEND_ASK_DRY_RUN=1` builds
the mail without sending.

The units:

```ini
# ~/.config/systemd/user/bazibo-recap.service
[Unit]
Description=Bazibo Sunday recap: draft it and ask Mark (Saturday after the round)
[Service]
Type=oneshot
ExecStart=/bin/bash %h/bazibo/tools/social/recap-round.sh
StandardOutput=append:%h/.local/state/bazibo-social/recap.log
StandardError=append:%h/.local/state/bazibo-social/recap.log

# ~/.config/systemd/user/bazibo-recap.timer
[Unit]
Description=Bazibo Sunday recap, Saturday 21:35
[Timer]
OnCalendar=Sat *-*-* 21:35 Europe/Amsterdam
[Install]
WantedBy=timers.target
```

`systemctl --user daemon-reload && systemctl --user enable --now bazibo-recap.timer`. By hand:
`bash ~/bazibo/tools/social/recap-round.sh --week <sunday>`.

## Code and tests

`tools/social/recap.mjs` (the Sunday recap), `tools/social/recap-round.sh` and `tools/social/send-ask.py`
(its Saturday timer), `tools/social/crosspost.mjs` (the X text, X media, Collab settings), `tools/social/x.mjs` (the X
API, OAuth 1.0a and 2.0), `tools/social/queue.mjs` (queue, state, pacing, mail), `tools/social/instagram.mjs` (the API),
`tools/social/insta.mjs` (the commands), `tools/social/mp4.mjs` (the reel checks),
`tools/social/reel.mjs` and `tools/social/record-reel.mjs` (the recorder) with its scenes in
`tools/social/reels/`. `tests/insta.test.js` (part of `npm test`) checks the queue
and its images, the status moves, pacing (one a day, also across daylight saving), the mail, both
token files and the API calls of both routes against a fake server, without a network.
`tests/reel.test.js` checks the reels: the MP4 rules on built files, the reels in the queue, the
hash, the mail with the video link, the REELS container and a video still processing against a fake
server, the live run writing only the state, `record-posted`, the scenes, the frame timeline and the
ffmpeg arguments. `tests/recap.test.js` checks the recap: the week, the topics from the flags or a spec, the
caption and its X text, the alt texts, the slides' HTML, its place in the queue and `expires`.
`tests/reel.test.js` also checks the resumable upload, the 2207085 retry on the same container,
`publish_refused`, `nowPost` and `post-now`, and the "nu" line in the mail.
`tests/crosspost.test.js` checks the X text of every queued post, the hash covering
X and the Collab, the three-block mail, `collaborators` on the containers, the invite, the story
fallback, the X uploads and post against a fake X API (OAuth 1.0a signature against X's own example,
OAuth 2.0 exchange and refresh), and the catch-up's order and pacing.
