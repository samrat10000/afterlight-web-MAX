#!/bin/sh
# Builds the folder published as "AFTERLIGHT · trailer": trailer/ with the shared kit (lab/js) and the episode engine copied in, plus audio.
# Usage: sh tools/trailer-dist.sh <out dir>  (NOAUDIO=1 for a copy without sound files). Audio comes from assets/audio/ep01 (sfx WAV -> mono MP3, tr/ = trailer narration and score).
set -e
here=$(cd "$(dirname "$0")/.." && pwd); out=${1:?give an output folder}
mkdir -p "$out/lab/js" "$out/ep/js" "$out/ep/data" "$out/js" "$out/audio/sfx" "$out/audio/tr"
sed -e 's|src="\.\./lab/js/|src="lab/js/|g' -e 's|src="\.\./episode/|src="ep/|g' -e 's|window.AUDIO_BASE = "../assets/audio/ep01/"; window.AUDIO_SFX = ".wav"|window.AUDIO_BASE = "audio/"; window.AUDIO_SFX = ".mp3"|' "$here/trailer/index.html" > "$out/index.html"
sed -e 's|src="\.\./lab/js/|src="lab/js/|g' -e 's|src="\.\./episode/|src="ep/|g' "$here/trailer/deer.html" > "$out/deer.html"
for f in kit look post anim props cast vehicles creatures world hillkit town; do cp "$here/lab/js/$f.js" "$out/lab/js/"; done
cp "$here/episode/js/sets.js" "$here/episode/js/sets2.js" "$here/episode/js/player.js" "$out/ep/js/"; cp "$here/episode/data/shots.js" "$out/ep/data/"; cp "$here"/trailer/js/*.js "$out/js/"
# NOAUDIO=1: a copy with no sound files (the page shows "Add sound", which takes the ep01 audio folder from the viewer's own device)
if [ "${NOAUDIO:-0}" = 1 ]; then sed -i 's|window.AUDIO_BASE = "audio/"; window.AUDIO_SFX = ".mp3"|window.AUDIO_BASE = null|' "$out/index.html"; rmdir "$out/audio/sfx" "$out/audio/tr" "$out/audio" 2>/dev/null || true; echo "built $out (no audio)"; exit 0; fi
au="$here/assets/audio/ep01"
# every trailer sound file must be there, or the published copy would play without its score (see docs/TRAILER-AUDIT.md, A2)
miss=""; for f in $(grep -o '"tr/[A-Za-z0-9_]*\.mp3"' "$here/trailer/js/trailer.js" | tr -d '"' | sort -u) $(n=$(grep -o '\[[0-9.]*, [0-9.]*, "' "$here/trailer/js/trailer.js" | wc -l); i=1; while [ $i -le $n ]; do echo tr/TN$i.mp3; i=$((i+1)); done); do [ -f "$au/$f" ] || miss="$miss $f"; done
[ -z "$miss" ] || { echo "missing trailer sound files in $au:$miss" >&2; echo "(the score files are on ASSESTS-MAX branch claude/project-thread-yynlj1 until they reach main)" >&2; exit 1; }
for w in rain engine popup static motif; do ffmpeg -v error -y -i "$au/sfx/$w.wav" -ac 1 -b:a 96k "$out/audio/sfx/$w.mp3"; done
cp "$au"/tr/*.mp3 "$out/audio/tr/"
echo "built $out"
