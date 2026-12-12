#!/bin/sh
# Builds the folder that is published as "AFTERLIGHT Episode 1": episode/ with the shared kit copied in at lab/js/.
# Usage: sh tools/episode-dist.sh <out dir>   (then publish every file in it, index.html at the root, to the slug in docs/ARTIFACTS.md)
set -e
here=$(cd "$(dirname "$0")/.." && pwd); out=${1:?give an output folder}
mkdir -p "$out/lab/js" "$out/js" "$out/data"
sed 's|src="\.\./lab/js/|src="lab/js/|g' "$here/episode/index.html" > "$out/index.html"
for f in kit look post anim props cast vehicles creatures world; do cp "$here/lab/js/$f.js" "$out/lab/js/"; done
cp "$here"/episode/js/*.js "$out/js/"; cp "$here/episode/data/shots.js" "$out/data/"
echo "built $out"
