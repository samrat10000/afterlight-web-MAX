# Hand-off: the trailer (trailer/, 36 s)

Sam's ask (12-12): the showcase film looked like plain 3D (toy mountain, bad fireworks, black jitters, fake thunder, no Kagari,
no narration). This trailer replaces it as the first thing Sam posts. Published: "AFTERLIGHT · trailer" (docs/ARTIFACTS.md).

## Files
- `trailer/index.html`: same loader as `episode/index.html` (lab/js kit + hillkit + town, episode engine), then `js/terrain.js`, `js/trailer.js`.
- `trailer/js/terrain.js`: three new sets, all procedural:
  `EP.mountain()` (misty shrine stair: heightfield, 3,200 instanced cedars, stone treads, lanterns, two torii and the town.js shrine, backlit sun, mist sheets),
  `EP.hillroad()` (S-shaped climbing road at dusk, cut terrain, guard posts, Hill Kit pines; `road.at(k)` gives position + yaw),
  `EP.lookout()` (gravel pull-off and rail over a cliff; `SET.skyline()` x9 far below with its rift; stars, moon, mist).
- `trailer/js/trailer.js`: the part (`EP.PARTS[1]`): sets far apart in one scene (laundromat at origin, mountain z -20000, hill road x -6000,
  lookout x -12000, crossing x 2000), 10 shots, captions, sounds, title card, lightning.
- `tools/trailer-dist.sh <dir>`: builds the publish folder (paths rewritten, sfx WAV to MP3, `audio/tr/*.mp3`).

## Round 9 fixes (12-12, after docs/TRAILER-AUDIT.md): sound and Save as video
- **Drone:** the file fades out by itself at 28-29.7 s, so a second copy (`o: 4.5`, i.e. starting 4.5 s into the file, in step with its pulse) takes over from 26.5 s and fades under the title boom. Both copies are in real seconds (`real: true`).
- **Sounds made in the page:** a sound whose src is `gen/<name>` is built by `EP.GEN[name](audioContext)` in `episode/js/player.js`, no file needed. `gen/xbell` is the Lantern Crossing bell (struck bell twice a second, loops without a seam), used over the hook and drive and faintly behind the reindeer, about 11 dB under the narration. `gen/buzz` is the phone vibrating (two pulses), replacing the headlamp motor sound in T6a. Player sounds also take `o` (seconds into the file to start from).
- **Save as video** (button under the stage, or E): poses every frame at exactly t = i/fps, renders at 1080×1920 (Extra sharp = 2160×3840 scaled down), draws the caption, title card and fade on top, mixes the whole sound list offline, and writes an H.264 + AAC MP4 with WebCodecs and mp4-muxer (jsdelivr, pinned 5.2.2). Captions follow the Captions button. Inside claude.ai the file is saved through the page's `downloads` capability (declare `{downloads: true}` after publishing a new page); elsewhere it is a plain download. Needs desktop Chrome or Edge; slower than real time.
- **Checks:** `EXPORT=1 ROOT=trailer node tools/episode-check.js <three> 1` adds a dry run of the export with stand-in encoders (all frames, sound mixed, size and time put back). `tools/trailer-dist.sh` now stops if any `tr/` file the trailer names is missing.
- **Still open (audit order):** score files onto ASSESTS-MAX main, barriers and lamps at the crossing, lens pass, town life, the 204 beat, ending, retime, close-ups, set polish. Not yet seen in a real browser.
- hillkit's dangling-charm sway now follows the film clock instead of the wall clock, so it matches in the export.

## Round 10 (12-12): Lantern Crossing barrier arms and lamps (audit A3)
- `trailer.js`, right after the crossing is moved into the town: when `CR.inTown`, it builds the two barrier arms of the crossing at x -150 (`TOWN.xings`, same stripe arm and red tip as `city/js/play.js`) and red lamps on both faces of each post (the town gives the front housings; the back housings are added here). All of it is parented to the town root, in town coordinates.
- `CR.xs.step(t)` runs at the top of `apply` on the design clock: lamps of a pair alternate twice a second (the bell's rate), `CR.sig` follows the same beat, arms stand up in the hook and come down on `sm(5.0, 8.0, t)`, so in T2 the far arm visibly lowers on the left while the car runs at the rift, and the near arm only starts once the car and the lens are past it (lens passes the near arm at about 4.9 design s). Down for the rest of the film.
- Probe numbers (real s): far arm tip in frame through T1 and T2 (NDC x -0.5 to -0.76), lamps in frame in T1 and T2, 4 of 8 lamps lit at any time; nothing in T6b's telephoto view. Audit A6 was a false alarm (the probe's ray hits the car's own back).

## Round 7-8 (12-12): what changed, read first
- Length 36 s real. Shots are designed on a 30 s clock and stretched by piecewise-linear knots `KN` at the end of trailer.js
  (`W(t)` real -> design) so each shot holds under its narration line. Edit shot times in design seconds; VO times are real seconds.
- Narrator is now **Sarah** (the Part 1 anchor; Eleven v4, stability 50, similarity 75, `[warm, slow]` + "..."), Sam's pick. Bill stays the episode narrator.
  8 lines naming Haru, Mina and Kagari (array `VO` in trailer.js), files TN1-TN8 in ASSESTS-MAX `audio/ep01/tr/`.
- New T3b (design 10.6-16.0): Mina (S) at the top of the shrine stair throws ONE starlight bolt from her hand into a small rift
  (the rig's own hand spear during the wind-up, then the trailer bolt + light trail from her hand; the rig's starburst copy is hidden). Burst, rift collapses, close on her.
- T6b: the Collector is gone (bible: eyeless). A gaunt **reindeer** (`EP.reindeer()`, terrain.js) stands on the rails far down the
  crossing, lava eyes + glare sprites, filmed on 85-100 mm. Round 9 (Sam: "made of circles, not creepy"; "jaw like a platypus"):
  rebuilt from lofted surfaces (`loftGeo`): starved ribcage, spine ridge, knobbed long legs, ragged hide, a bare deer/bull-style skull
  (closed snout, orbit rims, two-bar mandible, molars), shredded velvet on the antlers. Look at it up close: `trailer/deer.html`
  (`?yaw=&dist=&y=&z=&pitch=`; head close-up `?yaw=0.5&dist=2.4&y=2.55&z=1.8`). No dark dots on the skull (Sam removed them). Note: the 3rd arg of `look()` is focal length in mm, not fov.
- T7: the lookout rift has a **lava eyeball** (`EP.lavaEye`/`EP.riftEye`) that darts left/right (`EP.saccade`); rift scale 38.
- Lesson: earshot (AudioSet "speech synthesizer" score) is for catching defects only, never for choosing a delivery. Its "most human"
  picks were flat Multilingual v2 reads and Sam rejected them ("it is just reading the line").

## Shots (s, the original 30 s plan; see round 7-8 above)
T1 crossing, rift tears 0-3 · T2 car into the rift 3-7.6 · T3 shrine stair 7.6-11.6 · T4a blank card 11.6-13.9 · T4b face 13.9-16.2 ·
T5a hill road drone 16.2-18.6 · T5b lamps flip up 18.6-20.6 · T6a phone alert 20.6-22.4 · T6b the Collector's eyes 22.4-24.6 ·
T7 Kagari at the lookout, lights on, title 24.6-30.

## Audio
Narrator Bill (voice id pqHfZKP75CvOlQylNhV4, Eleven v4, stability 40, similarity 75, `[warm, slow]`), one take cut into TN1-TN6 with ffmpeg
silencedetect. Thunder, rumble, drone, boom, riser made with ffmpeg lavfi (free ElevenLabs plan blocks SFX/Music downloads).
All in ASSESTS-MAX `audio/ep01/tr/` (assets submodule). Method for voices: docs/HANDOFF-VOICES.md.

## Check and publish
1. `ROOT=trailer node tools/episode-check.js <three r128 package dir> 1`: 0 errors, plays to 30, every probe subject in frame;
   `occ` names what blocks a subject (`name@dist/total at x,y,z`). The Collector's own body and the car's own shell are fine.
2. `sh tools/trailer-dist.sh <dir>`, then publish `<dir>` to slug cac66b78-74b3-4af2-937a-a069fbf63c46 (patch; trailer files go at `js/`).
3. Look in Chrome: click a shot button under the stage, Right steps. Add `?diag` to the page URL for the error/state panel (off by default).

## Lessons
- `TK.setFog` needs all its arguments; `TK.setFog(false)` alone gives a black canvas (uniform4fv iterator error) only in a real browser.
- The Collector is ~14 m long; its head is 7 m in front of its origin. Aim at `getObjectByName("head")`.
- `CRE.eyes()` has a 2.4 m black void disk: hide `children[0]` when the eyes go on a body.
- Very bright glow under the lens streak pass makes striped columns: `lens({ streak: 0 })` on shots with big glows.
- A phone held in a hand: fingers cover the screen in an ECU. Copy the hand's world transform to the phone and hide the rig.
- Lightning reads real when thin (core ~.2 x width), faint glow (opacity .1 plus a .035 wide halo), far behind the subject.

- The halation pass gives bright additive tubes a yellow fringe and a dark rim: halation and streak go to 0 while a bolt is visible (`BOLT`).
- episode-check now skips meshes inside hidden groups (it used to report the hidden Collector as a blocker).
- In Chrome: Right = +1 s, `.` = +1 frame, `]` = next shot (click the stage first so keys reach it); slider clicks snap badly.

## Round 5-6 (Sam: voice sounds AI, buildings are blocks, eyes and road lack detail)
- Narration: 4 new Bill takes (Multilingual v2 s50 / s35, v3 x2 with tags), `python tools/pickvo.py OUT takes...` cuts each take into the 6 lines
  (cut points fitted to line lengths), puts each through a small-room + mic + room-noise chain, scores with earshot
  (AudioSet `Speech synthesizer` vs `Male speech`) and keeps the most human take per line. Synth score went from 0.08-0.51 to 0.00-0.21.
  The room chain alone halves the score: dry TTS is what reads as AI. Lines re-timed to 2.9 / 7.9 / 11.3 / 17.6 / 22.7 / 25.4 s.
- The box skyline is gone: the lookout builds the whole real town (`TOWN.steps()`, about 17 s) below the ridge, lit at night,
  with a big rift; the crossing shots (T1, T2, T6b) play at the real Lantern Crossing (lane x -150, line z 21) in that same town (`CR.inTown`).
- `EP.eyeball()` (terrain.js): shader eye (amber fibrous iris, slit pupil that dilates, veined sclera, wet glint), blinking lids, socket; two on the Collector's head.
- `dressRoad()` (terrain.js): W-beam rail, lattice slope walls + gutter, poles with crossarms/insulators/transformers and sagging wires,
  curve mirrors, signs, chevrons, asphalt texture, pampas and grass, cedar walls (no shadows: they blacked out the road), far ridges, a vending machine.
- Load is slow now (town build). If it matters: build the town in chunks after the first frame.

## Open
- Sam has not watched it yet. Town in T7 is still the box skyline (fog hides most of it). Hill road could use more light and detail.
- The old `showcase/` stays as it is; the trailer is the one to post.
