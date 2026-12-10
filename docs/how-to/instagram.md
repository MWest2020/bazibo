# Post to Instagram with Mark's approval

Posts for `bazibo_app`, and since 4 Dec 2026 for Mark's own `markwesterweel` ([Accounts](#accounts)),
go out through the Instagram API, one at a time, each only after Mark
answers "akkoord" to a mail about it (Mark, 2 Dec 2026: "niet te veel posten, liefst een mail per
post waarop ik in het begin zeg akkoord of niet. later moet je het zelfstandig kunnen bij een
release."). [Social post](social-post.md) makes the images and the draft caption of an update;
[Reels](#reels) below records a short video of a game being played. This page is what happens
after: the queue, the approval mail, pacing and publishing. A post is one image, a carousel or a reel.

Nothing is published unless it is `approved`. `post-due` is a dry run unless `--live`.

## What still needs Mark

His answer to each approval mail: `akkoord` or `niet`. The token is there since 2 Dec 2026 (below).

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
| `posts[]` | in posting order: `id`, `title` (the mail subject), `kind` (`kit`, `release` or `reel`; a reel has `video`, `cover` or `thumb_offset` instead of `images`, see [Reels](#reels)), `not_before` (date or null), `hold` (optional: why the post waits for something that is not a date; while it is set, `ask` sends no mail and `post-due` posts nothing, and the posts after it wait too; a PR takes it out), `status` (`draft` in git), `note` (shown in the mail), `caption` (NL, for parents), `images[]` (`file` under `social/img/`, `alt` per image), `lint_allow` (content rules this post may break: the price is only in `03-ouders`), `ig_media_id` and `posted_at` (null until posted) |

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
npm run insta -- verify-token          # also: --verify-token
npm run insta -- refresh-token         # only for the 60-day Instagram Login token
npm run insta -- record-posted         # posted ids in the state that git lacks; --pr: a PR from a worktree
npm run insta -- --account markwesterweel status   # any command, for Mark's own account
```

`ask` and `mail` print the mail: `To`, `Subject` (`Instagram-post ter akkoord: <titel>`), the
attachments (absolute paths, in order) and the body, with the caption and each alt text in a code
box and "Antwoord akkoord of niet." With `--json` they print `to`, `subject`, `attachments[]`
(`path`, `name`, `content_type`), `text` and `html` (the code boxes as `<pre>`). The coding session
sends it with its mail connector; the script never sends mail.

### The daily round (coding session)

For each account (`--account bazibo_app`, `--account markwesterweel`):

1. Read Mark's answers to `Instagram-post ter akkoord: …` (and `… (@markwesterweel): …`) and run
   `approve` or `reject` for each.
2. `npm run insta -- ask`; if it printed a mail, send it.
3. Between 19:00 and 22:00, any day: `npm run insta -- post-due --live` (the timer does this, below).
   It posts at most one post, and only one that is due, and records it in the host's state only.
4. Now and then: `npm run insta -- record-posted --pr`, so git has the media ids too.

Run 1 and 2 from a worktree of an up-to-date main (not the shared `~/bazibo` checkout), so the
images match what is hosted.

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
   `share_to_feed=true` and `caption`. The container id is saved to the state at once.
3. `GET /<container>?fields=status_code` once a minute until `FINISHED` (at most 6 times); `ERROR` or
   `EXPIRED` stops.
4. `GET /<IG_ID>/content_publishing_limit`: stops when the 24-hour quota is used.
5. `POST /<IG_ID>/media_publish` with `creation_id`, then `GET /<media>?fields=permalink`.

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
  1080x1920 (9:16), 3-60 s (the recorder makes 15-30 s), at most 20 MB (Cloudflare Pages serves 25 MiB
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
5. ffmpeg puts a title card before (2.2 s: the kit's header, the game's tile, the title, the
   footer "bazibo.nl · 3–10 jaar · zonder reclame"; also the cover) and a card after (2.6 s, on ink:
   "Speel gratis op bazibo.nl"), and encodes H.264 High (yuv420p, BT.709, 30 fps, closed GOPs of 2 s,
   CRF 22, at most 6 Mbit/s), AAC 128 kbps 48 kHz stereo, `+faststart`, no edit list. The whole reel
   must be 15-30 s, or the tool stops and names the length.

ffmpeg needs libx264: `FFMPEG=<path>`, an `ffmpeg` on the PATH, or else the static build of the
`imageio-ffmpeg` wheel through `uv` (what the agent host uses).

### A new scene

A scene is a small module in `tools/social/reels/`:

```js
export default {
  id: 'reel-kaart-nl',                 // the queue post id and its folder under social/img/
  games: ['kaart'],                     // home tiles that must be on the site (live)
  intro: { tag: 'Leren', group: 'learning', title: 'De provincies op hun plek', lead: 'Kaartpuzzel: Nederland' },
  outro: { title: 'Speel gratis op bazibo.nl', lead: 'Leerspelletjes voor 3 tot 10 jaar' },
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

`dy` lets go that many pixels below the target, for a game that lifts a dragged piece above the
finger (Kaartpuzzel: 44). Pick a fixed round, so the pieces come in the same order every time. Play it
with `--no-cards` first, then look at a few frames; trim the waits until it fits 15-30 s with some
room (the steps take a little longer on a busy machine). `tests/reel.test.js` checks every scene
(`sceneProblems`) and that each one has its reel in the queue. Then add the queue entry (a Dutch
caption for parents, by the [content rules](social-post.md#content-rules); no GoFundMe in Bazibo's
posts) as a draft, in a PR; the merge puts the video on the image host.

The first three (10 Dec 2026): `reel-aankleden-disco` (Bol dressed in Aankleden, then dancing in
Disco in that outfit), `reel-kaart-nl` (six provinces into place, each with its fact) and
`reel-tekenen-spiegel` (the mirror with 8 lines, a flower and stamps). In the queue they alternate
with the kit's posts. Since 10 Dec Kaartpuzzel's goes first (not before 11 Dec) and Aankleden's
right after it (not before 14 Dec, Mark: "ergens volgende week").

## Code and tests

`tools/social/queue.mjs` (queue, state, pacing, mail), `tools/social/instagram.mjs` (the API),
`tools/social/insta.mjs` (the commands), `tools/social/mp4.mjs` (the reel checks),
`tools/social/reel.mjs` and `tools/social/record-reel.mjs` (the recorder) with its scenes in
`tools/social/reels/`. `tests/insta.test.js` (part of `npm test`) checks the queue
and its images, the status moves, pacing (one a day, also across daylight saving), the mail, both
token files and the API calls of both routes against a fake server, without a network.
`tests/reel.test.js` checks the reels: the MP4 rules on built files, the reels in the queue, the
hash, the mail with the video link, the REELS container and a video still processing against a fake
server, the live run writing only the state, `record-posted`, the scenes, the frame timeline and the
ffmpeg arguments.
