#!/bin/bash
# The Saturday recap round (Mark, 11 Dec 2026: "We kunnen elke zondag een terugblik doen op de week"),
# run by the user timer bazibo-recap.timer on Saturday at 21:35, after the 19:05 and 21:05 Instagram rounds.
#
#  1. Draft: unless origin/main already has recap-<next Sunday>, run `insta weekly-recap --write` in a
#     fresh worktree of origin/main (slides from a copy of production, the draft into the queue), check
#     that only social/queue.json and social/img/recap-<sunday>/ changed, open a PR, wait for every CI
#     check to pass, merge it (--match-head-commit) and wait until the image host has the slides.
#  2. Ask: in a fresh worktree of the new main, put back to draft any post behind the recap that waits
#     for Mark's answer (the recap goes first: one mail at a time), then `insta ask`; only when the post
#     it asks is the recap, send the mail (tools/social/send-ask.py, SMTP) to Mark.
#
# It never approves and never posts: the recap goes out on Sunday only after Mark's akkoord, by the
# 19:05 round like any post, and expires after that Sunday. It never touches the checkout ~/bazibo.
# Each outcome goes to the digest notes, and a Ratatoskr ping. docs/how-to/social.md, "The Sunday recap".
set -uo pipefail
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin"
export TZ=Europe/Amsterdam
REPO="${BAZIBO_REPO:-$HOME/bazibo}"
WT_ROOT="${BAZIBO_WORKTREES:-$HOME/.worktrees}"
NOTES="${DIGEST_NOTES:-$HOME/.local/state/experiments/digest-notes.md}"
SEND="${BAZIBO_SEND_ASK:-}"
MEDIA_BASE="https://ig-media.bazibo-accept.pages.dev"
stamp=$(date +%Y%m%d-%H%M%S)

log() { echo "$(date -Is) $*"; }
note() { echo "- $(date '+%F %H:%M') Bazibo Sunday recap: $*" >> "$NOTES"; log "$*"; }
ping() { IDENT=odin CHAN=general "$HOME/ratatoskr/orchestrator/ping.sh" "$1" >/dev/null 2>&1 || true; }
fail() { note "FAILED: $*"; ping "Bazibo-terugblik: mislukt ($*). Zie digest-notes."; exit 1; }

# the coming Sunday (on a Saturday: tomorrow); --week <date> for a run by hand
sunday=$(date -d 'next sunday' +%F)
if [ "${1:-}" = "--week" ] && [ -n "${2:-}" ]; then
  sunday=$(date -d "$2" +%F)
elif [ "$(date +%u)" != 6 ]; then
  # only on a Saturday (a run caught up on another day would draft the wrong week from half its changes)
  log "not a Saturday: nothing to do (by hand: --week <sunday>)"; exit 0
fi
id="recap-$sunday"
log "recap round for $id"

git -C "$REPO" fetch -q origin main production || fail "git fetch"

worktree() { # <name>: a fresh worktree of origin/main on a new branch; prints its path
  local wt="$WT_ROOT/bazibo-$1-$stamp"
  git -C "$REPO" worktree add -q -b "social/$1-$stamp" "$wt" origin/main >/dev/null || return 1
  echo "$wt"
}
drop() { # <path>: remove a worktree and its local branch
  local b; b=$(git -C "$1" rev-parse --abbrev-ref HEAD 2>/dev/null)
  git -C "$REPO" worktree remove --force "$1" 2>/dev/null
  [ -n "$b" ] && git -C "$REPO" branch -D "$b" >/dev/null 2>&1
  return 0
}

# ---------- 1. draft ----------
if git -C "$REPO" show origin/main:social/queue.json | grep -q "\"id\": \"$id\""; then
  log "$id is already on main: no new draft"
else
  wt=$(worktree "recap-$sunday") || fail "no worktree"
  trap 'drop "$wt"' EXIT
  cd "$wt" || fail "cd $wt"
  # one browser at a time on this host (docs/how-to/social-post.md): wait up to 30 minutes for a free one
  free=""
  for _ in $(seq 60); do [ "$(pgrep -c -f 'chrome-headless|chromium')" = 0 ] && { free=1; break; }; sleep 30; done
  [ -n "$free" ] || fail "another browser ran for 30 minutes (one at a time on this host); run it by hand: --week $sunday"
  out=$(timeout -s KILL 1500 systemd-run --user --scope -q -p MemoryMax=1500M -p MemorySwapMax=0 \
    node tools/social/insta.mjs weekly-recap --week "$sunday" --write 2>&1); rc=$?
  echo "$out" | tail -40
  if echo "$out" | grep -q "nothing went live"; then note "$id: nothing went live this week, so no recap"; exit 0; fi
  [ $rc -eq 0 ] || fail "weekly-recap --write rc=$rc: $(echo "$out" | tail -1)"
  # only the recap's own files: the queue and its slides
  other=$(git status --porcelain --untracked-files=all | awk '{print $2}' | grep -v -e '^social/queue\.json$' -e "^social/img/$id/[0-9]*\.jpg$")
  [ -z "$other" ] || fail "weekly-recap changed other files: $other"
  git add social/queue.json "social/img/$id"
  git -c user.useConfigOnly=true commit -q -m "Instagram: the Sunday recap $id (weekly-recap, draft)

Drafted by tools/social/recap-round.sh: slides from a copy of production, the caption and X text
derived; a draft for Mark's akkoord, for $sunday only (expires).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || fail "commit"
  branch=$(git rev-parse --abbrev-ref HEAD)
  head=$(git rev-parse HEAD)
  git push -q -u origin "$branch" || fail "push"
  body=$(printf '%s\n\n%s\n\n%s\n\n%s' "The Sunday recap for $sunday, drafted by the Saturday timer (tools/social/recap-round.sh)." \
    "\`\`\`
$(echo "$out" | sed -n '/^recap-/,/^in the queue/p')
\`\`\`" \
    "A draft only: it goes out on $sunday at 19:05 after Mark's akkoord on the approval mail, and expires after that day. Merged by the timer once every check is green." \
    "🤖 Generated with [Claude Code](https://claude.com/claude-code)")
  pr=$(gh pr create --repo MWest2020/bazibo --head "$branch" --base main --title "Instagram: the Sunday recap $id" --body "$body" | tail -1) || fail "gh pr create"
  log "PR $pr"
  # every check green: wait until they are there and none is pending (at most 75 minutes)
  ok=""
  for _ in $(seq 150); do
    sleep 30
    s=$(gh pr checks "$pr" --json name,bucket --jq '(map(select(.bucket=="pending"))|length|tostring) + " " + (map(select(.bucket=="fail" or .bucket=="cancel"))|length|tostring) + " " + (map(select(.bucket=="pass" and (.name=="test" or .name=="smoke")))|length|tostring)' 2>/dev/null) || continue
    read -r pending failed needed <<<"$s"
    [ "${failed:-0}" != 0 ] && fail "$pr: a check failed; not merged (the draft waits for the coding session)"
    # none pending, and the two that matter there and green: the unit tests and the smoke summary
    [ "${pending:-1}" = 0 ] && [ "${needed:-0}" = 2 ] && { ok=1; break; }
  done
  [ -n "$ok" ] || fail "$pr: the checks did not finish in 75 minutes; not merged"
  gh pr merge "$pr" --squash --delete-branch --match-head-commit "$head" >/dev/null || fail "$pr: merge refused"
  note "$id drafted and merged: $pr"
  cd "$HOME" && drop "$wt" && trap - EXIT
  git -C "$REPO" fetch -q origin main
  # the image host gets the slides from the social-media workflow on main: wait until the last slide is there
  last=$(git -C "$REPO" show origin/main:social/queue.json | python3 -c "import json,sys; q=json.load(sys.stdin); p=[x for x in q['posts'] if x['id']=='$id'][0]; print(p['images'][-1]['file'])")
  want=$(git -C "$REPO" show "origin/main:social/img/$last" | sha256sum | cut -d' ' -f1)
  for _ in $(seq 60); do
    got=$(curl -fsS "$MEDIA_BASE/$last" 2>/dev/null | sha256sum | cut -d' ' -f1)
    [ "$got" = "$want" ] && break
    sleep 30
  done
  [ "$got" = "$want" ] || fail "$id: the slides are not on the image host after 30 minutes"
fi

# ---------- 2. ask ----------
wt=$(worktree "recap-ask-$sunday") || fail "no worktree for the ask"
trap 'drop "$wt"' EXIT
cd "$wt" || fail "cd $wt"
insta() { node tools/social/insta.mjs "$@"; }
# the recap goes first: a post behind it that waits for Mark's answer goes back to draft (asked again
# after Sunday), but only when the recap is the first post still to go (else no mail is sent anyway)
behind=$(insta status --json | python3 -c "
import json,sys
rows=json.load(sys.stdin); ids=[r['id'] for r in rows]
i=ids.index('$id') if '$id' in ids else -1
gone=('posted','rejected','expired')
first = i >= 0 and rows[i]['status'] == 'draft' and all(r['status'] in gone for r in rows[:i])
print(' '.join(r['id'] for r in rows[i+1:] if first and r['status']=='awaiting-approval'))")
for b in $behind; do
  insta reopen "$b" --reason "de terugblik van $sunday gaat voor (één mail tegelijk); daarna opnieuw gevraagd" >/dev/null && note "$b back to draft: the recap of $sunday goes first"
done
next=$(insta ask --dry-run --json | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('post') or ('none: ' + d.get('reason','')))")
if [ "$next" != "$id" ]; then
  note "no mail for $id: the next to ask is $next"
  ping "Bazibo-terugblik $id: geen akkoordmail gestuurd ($next)."
  exit 0
fi
mail=$(insta ask --json) || fail "ask"
[ "$(echo "$mail" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("post"))')" = "$id" ] || fail "ask asked another post"
if [ -z "$SEND" ]; then SEND="$wt/tools/social/send-ask.py"; fi
msgid=$(echo "$mail" | python3 -I "$SEND") || fail "the mail did not go out ($id is awaiting-approval: send it by hand with 'insta mail $id')"
note "approval mail for $id sent ($msgid); Mark answers akkoord or niet, the coding session's round approves"
ping "Bazibo-terugblik $id: akkoordmail verstuurd naar Mark."
exit 0
