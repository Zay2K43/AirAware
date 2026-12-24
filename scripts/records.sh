#!/bin/sh
# Saves one file on the "records" branch (main is protected). Usage: sh scripts/records.sh <file> <path on branch> <message>
set -e
folder=$(mktemp -d)
if git fetch --depth 1 origin records 2>/dev/null; then
  git worktree add -q --detach "$folder" FETCH_HEAD
else
  git worktree add -q --detach "$folder"
  git -C "$folder" checkout -q --orphan records
  git -C "$folder" rm -rqf .
fi
mkdir -p "$(dirname "$folder/$2")"
cp "$1" "$folder/$2"
git -C "$folder" add "$2"
git -C "$folder" -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit -qm "$3" || { echo "nothing changed"; exit 0; }
git -C "$folder" push -q origin HEAD:records
