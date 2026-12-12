#!/bin/sh
# Builds a self-contained copy of the showcase page (for publishing as an artifact): showcase/index.html with the town
# scripts copied next to it. Usage: sh tools/pack-showcase.sh [outdir]   (default /tmp/showcase-dist)
set -e
here=$(cd "$(dirname "$0")/.." && pwd); out=${1:-/tmp/showcase-dist}
rm -rf -- "$out"; mkdir -p "$out/js"
sed 's#\.\./city/js/#js/#g' "$here/showcase/index.html" > "$out/index.html"
cp "$here/showcase/js/film.js" "$out/js/"
for f in kit look post anim props cast vehicles town play; do cp "$here/city/js/$f.js" "$out/js/"; done
grep -q '\.\./' "$out/index.html" && { echo "a ../ path is left in index.html" >&2; exit 1; }
ls -la "$out" "$out/js"
