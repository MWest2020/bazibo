# Post to Instagram with Mark's approval

Posts for `bazibo_app` go out through the Instagram API, one at a time, each only after Mark
answers "akkoord" to a mail about it (Mark, 2 Dec 2026: "niet te veel posten, liefst een mail per
post waarop ik in het begin zeg akkoord of niet. later moet je het zelfstandig kunnen bij een
release."). [Social post](social-post.md) makes the images and the draft caption of an update;
this page is what happens after: the queue, the approval mail, pacing and publishing.

Nothing is published unless it is `approved`. `post-due` is a dry run unless `--live`.

## What still needs Mark

1. The one-time Meta steps below, ending with a token in `~/.config/instagram/bazibo.env`.
2. His answer to each approval mail: `akkoord` or `niet`.

Until the token is there, everything but `--live` and `verify-token` works.

## The one-time Meta steps (Mark)

`bazibo_app` is already a professional Instagram account. Do this on a computer, logged in to
Facebook as yourself.

1. Open `https://business.facebook.com/`, choose **Create a business portfolio**, name it:

   ```
   Bazibo
   ```

2. Open `https://developers.facebook.com/apps/`, click **Create app**. As the use case pick
   **Manage messaging & content on Instagram**. App type, if asked: **Business**. App name:

   ```
   Bazibo posts
   ```

   Link it to the business portfolio `Bazibo` from step 1.
3. In the app, open **Instagram** → **API setup with Instagram business login**.
4. Under **Generate access tokens** click **Add account**, log in to Instagram as `bazibo_app` and
   allow what it asks (at least `instagram_business_basic` and `instagram_business_content_publish`).
   If Instagram asks you to accept a tester invite: in the Instagram app go to **Settings** →
   **Website permissions** → **Apps and websites** → **Tester invites** → **Accept**, then repeat this step.
5. Click **Generate token** next to `bazibo_app` and copy the token. It starts with `IG` and is
   valid for 60 days. (A token that starts with `EAA` is a Facebook token and does not work here.)
6. Send the token to the coding session, or put it on the agent host yourself:

   ```sh
   install -m 600 /dev/null ~/.config/instagram/bazibo.env
   printf 'IG_ACCESS_TOKEN=%s\n' 'PASTE-THE-IG-TOKEN-HERE' > ~/.config/instagram/bazibo.env
   ```

The app can stay in development mode: it only posts to `bazibo_app`, which you own.

## The token

- `~/.config/instagram/bazibo.env`, mode 0600, one line `IG_ACCESS_TOKEN=IG...`; another file with
  `IG_ENV_FILE=<path>`. The tools refuse a file others can read, a Facebook token (`EAA...`) and
  anything not starting with `IG`, and never print the token.
- `npm run insta -- verify-token` calls `GET /me?fields=user_id,username` and checks it is `@bazibo_app`.
- It lasts 60 days. `npm run insta -- refresh-token` renews it in place
  (`GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token`; the token
  must be at least 24 hours old and not expired). Run it weekly; a token that expires cannot be
  refreshed, and then Mark repeats step 5.

## The queue

`social/queue.json` holds the content and the settings; changes go by PR like any other file.

| Field | What |
| --- | --- |
| `account` | `bazibo_app`; `--live` refuses a token for another account |
| `approval_to` | where the approval mail goes |
| `media_base` | the public image host (below) |
| `graph` | `https://graph.instagram.com` and the API version (`v27.0`, as in the docs on 2 Dec 2026) |
| `pacing` | `min_days_between` (3), `weekdays` (ISO, 1 = Monday; 1-5), `time` (`19:00`), `window_minutes` (180), `timezone` (`Europe/Amsterdam`) |
| `auto_approve_releases` | `false`. See "Later" |
| `posts[]` | in posting order: `id`, `title` (the mail subject), `kind` (`kit` or `release`), `not_before` (date or null), `status` (`draft` in git), `note` (shown in the mail), `caption` (NL, for parents), `images[]` (`file` under `social/img/`, `alt` per image), `lint_allow` (content rules this post may break: the price is only in `03-ouders`), `ig_media_id` and `posted_at` (null until posted) |

The images are in `social/img/<id>/<n>.jpg`: JPEG, 1080x1350 (4:5), under 8 MB. `npm test` checks
that, the caption limits (2200 characters, 30 hashtags, 20 @-tags), alt text (1000 characters) and
the content rules of [Social post](social-post.md#content-rules).

Seeded on 2 Dec 2026 with the six posts of the style kit, in the kit's order, then `dec-2-update`
(carousel of 3) and `dec-2-limonade`, whose captions were rewritten for parents.

### Status

`draft` → `awaiting-approval` (the mail went out) → `approved` (Mark said akkoord) → `posted`.
`awaiting-approval` → `rejected` (Mark said niet) → `draft` again with `reopen` after the content
changed. A rejected post is skipped and never blocks the ones after it.

The status in git stays `draft`: the moves happen on the posting host, in
`~/.local/state/bazibo-social/state.json` (or `BAZIBO_SOCIAL_STATE`), so an approval does not need a
PR. When a post goes live, `post-due --live` also writes its `ig_media_id` and `posted_at` into the
queue file it ran with; commit that in a PR. A media id in the queue always counts as posted. And
before it makes a container, `--live` looks at the account's last 25 posts and stops if one has the
same caption, so neither a lost state file nor a second run posts it twice. Only one `--live` runs
at a time (a lock file next to the state), so run `--live` on one host only: the agent host, where
the token is.

Approval is bound to the content Mark saw: `ask` keeps a hash of the caption, the alt texts and the
image bytes; `approve` refuses when that changed since the mail, and `post-due` when it changed
since the akkoord. Then `reopen` and ask again.

## Pacing

At most one post per `min_days_between` days (counted in calendar days in Amsterdam), only on the
`weekdays`, from `time` for `window_minutes`, never before a post's `not_before`, and always in
queue order: the first post that is not posted or rejected must go first. `npm run insta -- status`
shows the earliest date for each post if Mark answers in time. One mail at a time: the next is
asked only once nothing awaits an answer and nothing approved is still unposted.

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
npm run insta -- refresh-token
```

`ask` and `mail` print the mail: `To`, `Subject` (`Instagram-post ter akkoord: <titel>`), the
attachments (absolute paths, in order) and the body, with the caption and each alt text in a code
box and "Antwoord akkoord of niet." With `--json` they print `to`, `subject`, `attachments[]`
(`path`, `name`, `content_type`), `text` and `html` (the code boxes as `<pre>`). The coding session
sends it with its mail connector; the script never sends mail.

### The daily round (coding session)

1. Read Mark's answers to `Instagram-post ter akkoord: …` and run `approve` or `reject` for each.
2. `npm run insta -- ask`; if it printed a mail, send it.
3. Between 19:00 and 22:00 on a weekday: `npm run insta -- post-due --live`. It posts at most one
   post, and only one that is due, and writes its `ig_media_id` and `posted_at` into
   `social/queue.json`: commit that on a branch and open a PR.

Run them from a worktree of an up-to-date main (not the shared `~/bazibo` checkout), so the
images match what is hosted and the queue change can go into a PR.

## The image host

The API takes an `image_url` that Instagram's servers fetch, so each image must be at a public
HTTPS URL when the container is made. They are served from a branch alias of the acceptance Pages
project:

```
https://ig-media.bazibo-accept.pages.dev/<post-id>/<n>.jpg
```

The workflow `.github/workflows/social-media.yml` deploys `social/img/` there (`insta stage`, then
`wrangler pages deploy --branch ig-media`) on every merge to main that changes `social/`, or by hand.
Why there: it is a project we already run, and the alias is a separate deployment, so the
acceptance site, bazibo.nl, the app and its service worker cache never contain these files. The
files are `noindex`, without a robots.txt (Instagram must be able to fetch them). The workflow
only deploys from main, and the PR previews in `ci.yml` skip a branch whose alias would be
`ig-media`. Before publishing,
`post-due` checks each hosted copy answers 200 as `image/jpeg` and is byte for byte the file in git.

## How a post is published

`post-due --live` for the post that is due:

1. `GET /me?fields=user_id,username`: must be `bazibo_app`; `user_id` is the account id.
2. `GET /<IG_ID>/media?fields=id,caption`: stops when the caption is already there. One image: `POST /<IG_ID>/media` with `image_url`, `alt_text`, `caption`. A carousel: one
   `POST /<IG_ID>/media` per image with `image_url`, `alt_text`, `is_carousel_item=true`, then
   `POST /<IG_ID>/media` with `media_type=CAROUSEL`, `children=<id,id,...>`, `caption`. The container
   id is saved to the state at once.
3. `GET /<container>?fields=status_code` once a minute until `FINISHED` (at most 6 times); `ERROR` or
   `EXPIRED` stops.
4. `GET /<IG_ID>/content_publishing_limit`: stops when the 24-hour quota is used.
5. `POST /<IG_ID>/media_publish` with `creation_id`, then `GET /<media>?fields=permalink`.

If it stops after step 2, the next run checks the saved container: `FINISHED` is published,
`EXPIRED`/`ERROR` is made again, and `PUBLISHED` is never published again (look the post up and
record its media id).

Limits from the docs (2 Dec 2026): JPEG only, 4:5 to 1.91:1, 320-1440 px wide, 8 MB; caption 2200
characters, 30 hashtags, 20 @-tags; alt text 1000 characters; up to 20 items in a carousel, which
takes the first image's ratio; 100 API posts per 24 hours.

## Later

- **Releases without a mail**: with `auto_approve_releases: true`, `ask` approves a post of `kind`
  `release` straight away instead of mailing; `kit` posts always go by Mark. It stays `false` until
  Mark says so; the pacing and the content checks still apply.
- **Comments** (not built): reading and answering comments, and collecting what is feedback, needs
  the `instagram_business_manage_comments` permission on the token (step 4), then
  `GET /<media>/comments` and `POST /<comment>/replies`, and ideally the comments webhook. That is a
  separate step after Mark has seen the first posts go out.
- **A timer**: the daily round could become a systemd user timer on the agent host; for now the
  coding session runs it.

## Code and tests

`tools/social/queue.mjs` (queue, state, pacing, mail), `tools/social/instagram.mjs` (the API),
`tools/social/insta.mjs` (the commands). `tests/insta.test.js` (part of `npm test`) checks the queue
and its images, the status moves, pacing (also across daylight saving), the mail, the token file and
the API calls against a fake server, without a network.
