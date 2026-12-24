#!/bin/sh
# Saves one file on the "records" branch (main is protected). Usage: sh scripts/records.sh <file> <path on branch> <message>
# If another job pushed in between, it starts again from the newer branch.
for attempt in 1 2 3; do
  folder=$(mktemp -d)
  if git fetch -q --depth 1 origin records 2>/dev/null; then
    git worktree add -q --detach "$folder" FETCH_HEAD || exit 1
  else
    git worktree add -q --detach "$folder" || exit 1
    git -C "$folder" checkout -q --orphan records || exit 1
    git -C "$folder" rm -rqf . || exit 1
  fi
  mkdir -p "$(dirname "$folder/$2")" && cp "$1" "$folder/$2" && git -C "$folder" add "$2" || exit 1
  if git -C "$folder" diff --cached --quiet; then exit 0; fi
  git -C "$folder" -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit -qm "$3" || exit 1
  git -C "$folder" push -q origin HEAD:records && exit 0
  sleep 5
done
echo "could not save $2 on the records branch"
exit 1
