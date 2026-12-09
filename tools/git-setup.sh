#!/bin/sh
# Once per clone (all its worktrees share the setting): the merge driver for web/sw.js that
# .gitattributes names, and the post-merge hook that restamps it (tools/merge-sw.mjs, #245).
# Without it git merges web/sw.js as any other file: every merge of main conflicts on its stamp.
set -e
cd "$(git rev-parse --show-toplevel)"
git config merge.bazibo-sw.name "web/sw.js without its stamp (tools/merge-sw.mjs)"
git config merge.bazibo-sw.driver "node tools/merge-sw.mjs %O %A %B %P"
hooks=$(git config --get core.hooksPath || true)
if [ -z "$hooks" ]; then
  if ls .git/hooks 2> /dev/null | grep -qv '\.sample$'; then
    echo "git-setup: .git/hooks has hooks of its own: copy tools/githooks/post-merge there instead"
  else
    git config core.hooksPath tools/githooks
  fi
elif [ "$hooks" != tools/githooks ]; then
  echo "git-setup: core.hooksPath is $hooks: copy tools/githooks/post-merge there"
fi
echo "git-setup: web/sw.js merges without its stamp; after a merge, npm run stamp (the hook does it)"
