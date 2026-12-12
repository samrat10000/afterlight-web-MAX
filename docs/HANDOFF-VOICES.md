# Voices and sound for the Episode 1 player: how it is done (Claude, 2026-12-12)

Read this before adding a voice line or sound to any part. Parts 1 and 2 are done this way; do Parts 3 to 7 the same.

## Where things are
- Audio source of truth: github.com/samrat10000/ASSESTS-MAX `audio/ep01/` (`vo/` voices, `sfx/` effects, `LINES.md`, `vo/VO_LOG.md`).
  This repo reaches it as the `assets/` submodule; the episode reads `assets/audio/ep01/` when served from the repo root.
- Cast (locked by Sam, never re-cast): Anchor = Sarah, Kagari = Will, Kade = Eric, Sugi = Roger, **Narrator = Bill**
  (voice_id `pqHfZKP75CvOlQylNhV4`, Sam's pick "test C"). Final take for every line = the `_v2.mp3` file.
- Script with every line and its time: `../afterlight/episodes/ep01-the-last-train/story/SCRIPT.md` (tables per part).

## Lines made so far
| File | Part, start (s) | Who | Text |
|---|---|---|---|
| A01_v2, A02_v2, A03_v2 | P1 3.5, 10.5, 55.5 | Anchor | TV news (A03 faint from inside, low-pass) |
| N01_v2 | P1 18.0 | Narrator | "He got tested at thirteen. Same as everybody... Stood in line behind a girl who set her own sleeve on fire." (= casting NARRATOR_Bill_testC) |
| N02a_v2, N02b_v2 | P1 28.2, 31.6 | Narrator | "The machine gave him a card... with nothing on it." / "He still keeps it in his wallet." |
| K01, G01, K02 | P2 9.4, 10.9, 15.0 | Kade, Kagari, Kade | "Rank?" "None." "Then you're carrying..." |
| N03a, N03b, N03c | P2 21.9, 25.4, 31.2 | Narrator | "Dim isn't an official word." / "It's on his pay slip anyway." / "Line four." |
| K03_v2 | P2 53.6 | Kade | "Bring the car. And keep your lights off in there." |
| G02, S01, K04, K05, K06, G03 | Parts 3 to 7 | | already recorded, not wired yet (times in ASSESTS-MAX audio/README.md) |
`N02_full.mp3`, `N03_full.mp3` are the uncut takes; the a/b/c files are cut per line so each lands on its caption and shot.

## Making a new line (ElevenLabs in Chrome, Sam's logged-in account; never type a password)
1. elevenlabs.io/app/speech-synthesis/text-to-speech. Voice: My voices, search the name, Use.
2. Model **Eleven v4**. Stability **40%** for Bill (drag the slider; 50% for the others, as their takes were made), similarity 75%.
3. Text with tags like the takes: narrator `[warm, slow] ... ` with `...` pauses, no whisper tags. Lines must sound human
   (rules in `../afterlight/BIBLE.md`).
4. Generate speech, download **Generation 1** (lands in `C:\Users\cross\Downloads\ElevenLabs_<time>_<voice>_pre_s40_sim75_v4.mp3`).
   Each generation costs credits (8,259 left on 12-12). The free plan blocks Sound Effects downloads: no SFX from there.
5. Measure with ffmpeg: `ffmpeg -i f.mp3 -af silencedetect=n=-38dB:d=0.3 -f null -` (pauses = where to cut),
   `-af volumedetect` (mean about -22 dB matches the others; set `vol` above 1 if quieter, e.g. 1.25 for -23.8 dB).
6. Cut per caption: `ffmpeg -i in.mp3 -ss A -to B -af "afade=t=in:d=0.03,areverse,afade=t=in:d=0.08,areverse" -b:a 128k NxxA_v2.mp3`.
7. Upload to ASSESTS-MAX `audio/ep01/vo/` (`gh api -X PUT repos/samrat10000/ASSESTS-MAX/contents/audio/ep01/vo/<file>` with base64
   content, branch main), name ending `_v2.mp3` so `tools/episode-dist.sh` copies it.

## Wiring a line into a part
- `episode/js/partN.js`: add `{ src: "vo/<file>.mp3", t0: <s>, vol: 1 }` to `sounds`, and make the matching `captions` entry start
  at the same t0 and end when the speech ends. Effects: `{ src: "sfx/rain", t0, t1, loop: true, lp: <Hz>, vol: t => ... }`.
- Beds (rain, washer, hum) stay low under voices: Part 1 rain .2, washer .09, hum .06; Part 2 rain .22 in the garage. Sam (12-12):
  the constant rain was "too annoying"; voices must sit on top.
- Check: `node tools/episode-check.js <three@0.128.0 package> <part>` with the audio present in `assets/audio/ep01/` (sfx as .wav):
  0 errors, played to the end, `sounds started/listed` equal. It also reports each shot subject OUT of frame or BLK (blocked: the
  first thing the camera ray hits, with distance) so a camera inside a character shows up without a browser.
- Build and publish: put the audio in `assets/audio/ep01/` (or `git submodule update --init assets`), then
  `EP_AUDIO=1 sh tools/episode-dist.sh <empty dir>` and publish the changed files to the Episode 1 slug (docs/ARTIFACTS.md), patch mode.

## Still open
- The team's laughs in Part 2 (S02, S05a) have no sound: there's no laugh effect (Sound Effects downloads need a paid plan).
- Nobody has listened to any of this. Sam has to listen once.
