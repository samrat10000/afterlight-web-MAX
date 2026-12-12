#!/bin/sh
# Builds the folder that is published as "AFTERLIGHT Episode 1": episode/ with the shared kit copied in at lab/js/.
# Usage: sh tools/episode-dist.sh <out dir>   (then publish every file in it, index.html at the root, to the slug in docs/ARTIFACTS.md)
set -e
here=$(cd "$(dirname "$0")/.." && pwd); out=${1:?give an output folder}
mkdir -p "$out/lab/js" "$out/js" "$out/data"
sed -e 's|src="\.\./lab/js/|src="lab/js/|g' -e 's|src="\.\./trailer/js/score.js"|src="js/score.js"|' "$here/episode/index.html" > "$out/index.html"
for f in kit look post anim props cast vehicles creatures world; do cp "$here/lab/js/$f.js" "$out/lab/js/"; done
cp "$here"/episode/js/*.js "$out/js/"; cp "$here/trailer/js/score.js" "$out/js/score.js"; # the trailer's sound toolkit (EP.SND), shared by Parts 3-7
cp "$here/episode/data/shots.js" "$out/data/"
# sound: the final voice takes (<ID>_v2.mp3, Sam 12-06) and the effects, from the assets/ submodule (ASSESTS-MAX audio/ep01).
# The effects are WAV there; with ffmpeg they go in as mono 96 kbit MP3 (the three 60 s beds drop from 5.8 MB to about 0.7 MB each)
au="$here/assets/audio/ep01"; ext=.wav
# The published page carries no audio unless EP_AUDIO=1: an artifact can only play its own files, and audio that nobody has listened to
# is not published (it plays from the repo instead: serve the repo root, e.g. python3 -m http.server, and open /episode/)
if [ "${EP_AUDIO:-0}" != 1 ]; then sed -i 's|window.AUDIO_BASE = "../assets/audio/ep01/"; window.AUDIO_SFX = ".wav"|window.AUDIO_BASE = null|' "$out/index.html"; echo "built $out (no audio)"; exit 0; fi
if [ -d "$au/vo" ]; then mkdir -p "$out/audio/vo" "$out/audio/sfx"; cp "$au"/vo/*_v2.mp3 "$out/audio/vo/"
  if command -v ffmpeg >/dev/null 2>&1; then ext=.mp3; for w in "$au"/sfx/*.wav; do ffmpeg -v error -y -i "$w" -ac 1 -b:a 96k "$out/audio/sfx/$(basename "$w" .wav).mp3"; done
  else cp "$au"/sfx/*.wav "$out/audio/sfx/"; fi
else echo "no assets/audio/ep01: run git submodule update --init assets (the page plays without sound)"; fi
sed -i "s|window.AUDIO_BASE = \"../assets/audio/ep01/\"; window.AUDIO_SFX = \".wav\"|window.AUDIO_BASE = \"audio/\"; window.AUDIO_SFX = \"$ext\"|" "$out/index.html"
echo "built $out"
