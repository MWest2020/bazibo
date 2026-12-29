#!/bin/bash
# One picture-book background from agy's image model (Mark's Antigravity login): docs/how-to/prentenboek.md.
#   tools/reis-boek-gen.sh RUN_DIR <outname> <promptfile> [reference picture ...]   ->  RUN_DIR/raw/<outname>.<ext>
# The prompt file is passed word for word (the scene, then the style line of tools/reis-boek-prompts.txt); the
# reference pictures in the order given (an edit: the current picture; a new one: a composition, Mijn tuintje, the
# place that comes back). Make two candidates (<id>-a, <id>-b), keep the better one, then tools/reis-boek-images.py.
W="$(cd "$1" && pwd)"; out="$2"; pf="$3"; shift 3
AGY="${AGY:-$HOME/.local/bin/agy}"
mkdir -p "$W/raw"
refs=""; for r in "$@"; do refs="$refs\"$(realpath "$r")\", "; done
slug="boek_${out//-/_}"
if [ -n "$refs" ]; then refline="Pass these reference images to the tool in its ImagePaths argument, in this order: [${refs%, }]."; else refline="Do not pass any ImagePaths."; fi
prompt="Call your built-in generate_image tool exactly once. $refline Use ImageName \"$slug\". Use the following text verbatim as the Prompt argument, do not rewrite or shorten it:

$(cat "$pf")

Do nothing else: no other tools, no file edits. After the tool returns, end your reply with one line, exactly:
IMAGE_PATH: <absolute filesystem path of the saved image>"
for try in 1 2 3 4; do
  resp="$(cd "$W" && timeout 400 "$AGY" -p "$prompt" 2>&1)"
  src="$(printf '%s' "$resp" | sed -n 's/^[[:space:]]*IMAGE_PATH:[[:space:]]*//p' | tail -n1)"
  [ -f "$src" ] || src="$(printf '%s' "$resp" | grep -oE '/[^[:space:]`"]+\.(png|jpg|jpeg|webp)' | grep brain | tail -n1)"
  if [ -f "$src" ]; then cp "$src" "$W/raw/$out.${src##*.}"; echo "OK $out"; exit 0; fi
  sleep $((20 * try))
done
echo "FAIL $out"; printf '%s\n' "$resp" | tail -4 | cut -c1-200; exit 1
