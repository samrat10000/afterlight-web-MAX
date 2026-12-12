#!/bin/sh
# Builds the folder published as "AFTERLIGHT · trailer": trailer/ with the shared kit (lab/js) and the episode engine copied in, plus audio.
# Usage: sh tools/trailer-dist.sh <out dir>. Audio comes from assets/audio/ep01 (sfx WAV -> mono MP3, tr/ = trailer narration and score).
set -e
here=$(cd "$(dirname "$0")/.." && pwd); out=${1:?give an output folder}
mkdir -p "$out/lab/js" "$out/ep/js" "$out/ep/data" "$out/js" "$out/audio/sfx" "$out/audio/tr"
sed -e 's|src="\.\./lab/js/|src="lab/js/|g' -e 's|src="\.\./episode/|src="ep/|g' -e 's|window.AUDIO_BASE = "../assets/audio/ep01/"; window.AUDIO_SFX = ".wav"|window.AUDIO_BASE = "audio/"; window.AUDIO_SFX = ".mp3"|' "$here/trailer/index.html" > "$out/index.html"
sed -e 's|src="\.\./lab/js/|src="lab/js/|g' -e 's|src="\.\./episode/|src="ep/|g' "$here/trailer/deer.html" > "$out/deer.html"
for f in kit look post anim props cast vehicles creatures world hillkit town; do cp "$here/lab/js/$f.js" "$out/lab/js/"; done
cp "$here/episode/js/sets.js" "$here/episode/js/sets2.js" "$here/episode/js/player.js" "$out/ep/js/"; cp "$here/episode/data/shots.js" "$out/ep/data/"; cp "$here"/trailer/js/*.js "$out/js/"
au="$here/assets/audio/ep01"
for w in rain engine popup static motif; do ffmpeg -v error -y -i "$au/sfx/$w.wav" -ac 1 -b:a 96k "$out/audio/sfx/$w.mp3"; done
cp "$au"/tr/*.mp3 "$out/audio/tr/"
echo "built $out"
