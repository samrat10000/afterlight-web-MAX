# AFTERLIGHT trailer audit (round 9 build, 36 s)

Written 2026-12-12 by Claude for Sam. Analysis only: no trailer code was changed and nothing was republished.
Source audited: `trailer/js/trailer.js`, `trailer/js/terrain.js`, the episode player, `lab/js` town/crossing code, and the trailer audio in ASSESTS-MAX.

## What was actually checked, and what was not

| Check | Result |
|---|---|
| Headless run (`ROOT=trailer node tools/episode-check.js <three r128> 1`) | 0 errors, 0 warnings, plays to 36.0 s and ends. Every shot's subject is inside the 9:16 frame at the start, middle and end of each shot. 35 of 35 sounds start. Scene holds 3,005 meshes, 8.24 M triangles. |
| Audio files (ffprobe, EBU R128 loudness) | Measured. Findings A1, A2, A4, B1 below. |
| Real pixels (colour, exposure, artefacts) | **Not seen.** This workspace has no browser, and fetching a portable Chromium was blocked by the session's safety checks. The published page (slug cac66b78-…) is not visible from this account either. Every "likely" item below is read from the code and the numbers, not from a frame. |

To confirm the "likely" items, Sam can send a screen recording or a screenshot per shot, or say yes to Claude opening the page in his own Chrome to grab frames.

Times below are **real seconds** in the 36 s cut. Shot map (real): T1 hook 0-3 · T2 car into rift 3-8.4 · T3 shrine 8.4-12.4 · T3b Mina 12.4-20.3 · T4a card 20.3-21.8 · T4b face 21.8-23.6 · T5a road drone 23.6-26.0 · T5b lamps 26.0-27.4 · T6a phone 27.4-28.7 · T6b reindeer 28.7-30.6 · T7 lookout + title 30.6-36.

---

## A. Real errors (verified in code or files)

**A1. The music bed is gone for the last 4 s before the title.** `tr/drone.mp3` is 30.8 s long and is scheduled until 33.4 s, but the file itself fades out between 28 and 29.7 s (measured every half second; this line first said it ended abruptly, which was wrong). So under "Tonight, the light came back" and the reindeer there is no bed at all, until the title boom.
Fix: a second copy of the drone, started 4.5 s into the file in step with its pulse, carries the bed from 26.5 s to the title. **Fixed 12-12.**

**A2. The trailer's sound is split across two branches of ASSESTS-MAX.** `main` has Sarah's narration TN1-TN8 but **not** `drone`, `thunder`, `rumble`, `boom` and `riser`. Those five exist only on `claude/project-thread-yynlj1`, where TN1-TN6 are the old Bill takes. This repo's `assets` pointer (74a8021) has neither set. Anyone rebuilding with `tools/trailer-dist.sh` from main gets the narration with no thunder or score, and nothing warns them.
Fix: commit the five score files to ASSESTS-MAX `main`, move the `assets` pointer here, and make `trailer-dist.sh` fail when a file listed in `sounds` is missing.

**A3. The level crossing has no barriers, no blinking lamps and no bell.** (Fixed 12-12: bell, then barrier arms and lamps made in trailer.js, see docs/HANDOFF-TRAILER.md round 10.) T1, T2 and T6b play at the real Lantern Crossing inside the town. The town's barrier arms and lamp blinking are made by `city/js/play.js`, which the trailer doesn't load. `TOWN.meshes()` gives only the posts and barrier boxes. The trailer's own `SET.crossing` (which has the arm and lamps) is hidden because `CR.inTown` is true. The result is a "ringing" crossing where nothing rings. One red point light (`CR.sig`) flashes with no lamp you can see, and the sound list has no crossing bell, though the T1 comment says "the bells".
Fix: build the barrier arms (down) and the alternating red lamps for this crossing in the trailer (copy play.js's `xing` code), and add a crossing bell, fast at first and then slowing. The bell is the town's signature sound.

**A4. The phone alert uses the headlight motor sound.** (Fixed 12-12: a made-in-page vibration.) T6a, 27.5 s and 27.8 s: `sfx/popup` (the pop-up headlamp motor) is used as the phone buzz.
Fix: a short phone vibration (two 0.35 s buzzes) and a notification tone.

**A5. Mina's throw plays in slow motion by accident.** The shots were designed on a 30 s clock and stretched to 36 s with the `KN` knots. Everything inside a shot slows down with it: her rig, the bolt, sparks, rain, mist and the handheld shake. Slow-down per shot: T3b Mina ×1.46 (designed for 5.4 s, plays for 7.9 s), T4 ×1.27, T5 ×1.19, T6 ×1.07. Her throw floats, and rain falls slower than real rain.
Fix: re-author the shot times in real seconds and drop the time warp. Hold a shot longer by adding frames, not by slowing them down.

**A6. Something of the crossing blocks the car in T2.** (12-12: false alarm. A ray check shows the hit is the car's own unnamed rear parts, which sit in the crossing group, because the probe aims at the car's centre from behind. Nothing to fix.) At 5.7 s the occlusion check reports `crossing@4.37/6.52`: a piece of the crossing (post or barrier machine) sits between the lens and Haru's car. (At 3.1 s the hit is the car's own shell, which is fine.)
Fix: check by eye, and move the camera line about 0.5 m.

**A7. Every caption is labelled "NARRATOR".** The player prints the speaker tag in amber above each line. In a trailer it reads like a game script.
Fix: set `who: ""` for trailer captions, or turn captions off and let Instagram's own captions do it.

## B. What makes it look cheap, unreal or empty (ranked, biggest first)

**B1. There is no music, and the effects are thin. (Whole trailer.)** The only bed is a synthetic ffmpeg drone at about -34 LUFS (about -30 after its ×1.6 gain), under narration at about -16 LUFS. On a phone it is effectively silence between lines. Thunder is one noise burst with a smooth seven-second fade: no crack, no rolling, no rumble from far away. Every file is mono. Sound is half of what makes a trailer feel expensive.
Fix: a real music track (Instagram's music library when you post the reel, or a licensed track you pick, added in the editor), real recorded thunder, rain and a bell (CC0 libraries), stereo, and the music ducked under the voice. The page then only has to carry voice and spot effects.

**B2. The recording itself is likely to stutter and look soft. (Whole trailer.)** (Save as video added 12-12; see HANDOFF-TRAILER.) The player advances by real elapsed time, so any dropped frame during a screen recording becomes a jump in the video. The scene keeps all six sets built at once (8.2 M triangles, about 50 s to load), which is heavy on a laptop and very heavy on a phone. A window recorded on screen is also smaller than 1080×1920 and gets upscaled.
Fix: an export mode. `apply(t)` is already a pure function of t, so the page can step t by exactly 1/30 or 1/60 s, render each frame at 1080×1920 (or twice that, then scale down for clean edges), and save the frames. ffmpeg then joins them with the mixed audio. That gives perfectly smooth, sharp video, and it allows heavier settings than real time allows. This is the biggest quality jump for the work involved.

**B3. The lenses are too wide for a 9:16 frame, so frames look empty.** `EP.fov` measures mm against a 45 mm tall film back, so "24 mm" is 86° tall, "28 mm" 78°, "32 mm" 70° and "40 mm" 59°. T1 (86°), T2 (70°), T5a (78°) and T7 (59-73°) likely spend the top third on black sky and the bottom third on wet ground, with a small subject in between.
Fix: about 50-60° tall for wides and 25-35° for character shots, subjects in the middle third, and something in the foreground (a rain-streaked fence, a signal post, a lamp) to fill the frame.

**B4. The town is dead. (T1, T2, T6b, T7.)** People, cars, trains, barriers and lamp blinking all live in `play.js`, which the trailer doesn't load. The crossing at night and the town from the lookout have nobody in them, no traffic and no train. In a story about a town, that reads as a model.
Fix: in the crossing shots, a waiting train with lit windows, two or three umbrellas, one car's tail lights at the barrier, and the station clock. At the lookout, moving car lights and a train crossing the town.

**B5. "Two hundred and four people didn't come home" plays over a pretty, empty shrine. (T3, 8.4-12.4 s.)** The shrine is a dawn landscape 20 km from the town with nobody in it. The trailer's heaviest line lands on its emptiest and least related picture.
Fix: the crossing the next morning. Flowers along the fence, a row of paper lanterns or prayer plaques, missing-person posters, tape, and two or three people standing there (the crowd kit has them). Mina's throw can stay at the shrine.

**B6. The show's signature never appears.** There is no amber book, no handwriting, no "AFTERLIGHT has chosen you" and no REDLINE. The title says AFTERLIGHT, but nothing amber reaches the screen. Meanwhile the rift's eye at the lookout is lava/amber, which the bible keeps for the book (rifts are violet #b05aff, the boss has yellow slit eyes).
Fix: one beat of amber handwriting writing itself in Haru's hand over Kagari's glasses, with the pen sound, under the last line (the bible's one-frame "Kagari?" fits here). Make the rift eye violet with a yellow slit.

**B7. The hero never gets his moment. (T7, 30.6-36 s.)** Kagari stands small, side-on to the camera, at the left edge of the frame (x -0.5 by 33 s) in an idle pose. Then the whole frame is darkened 55% under the title.
Fix: end on his face, lit by the pop-ups and the rift light, then pull back to the town. Put the title on a dark part of the frame instead of dimming everything.

**B8. Close-ups show the block-built faces. (T3b Mina close-up 18-20.3 s, T4b Kagari 21.8-23.6 s, T4a hand.)** The cast rigs use block-clump hair and simple faces (`BChar`). In wide shots they read as stylised. Held 2-3 s in close-up at 55-65 mm, they read as toys next to the rendered sets.
Fix (cheapest first): light the faces from the side or behind, mostly in shadow with a rim light, with shallow focus; keep close-ups under 1.5 s. Later, a face pass: eye highlights, soft skin shading, a few more hair shapes.

**B9. Likely artefacts in the procedural sets (not seen).**
- *Mountain, T3:* the ground is a 760 m heightfield at 220 segments, so one vertex every 3.5 m, coloured per vertex. Near the stair it likely shows flat facets and blotches. The ground texture repeats 90 times.
- *Forest:* 3,200 cedars are one shape, only scaled, so likely a cloned look.
- *Mist:* flat horizontal sheets without soft edges where they meet geometry. Likely hard lines where they cut trees and slopes, and thin lines when seen edge-on.
- *Sky:* a 32×16 vertex-coloured sphere with a sharp sun glow (power 60). The glow likely looks faceted, and it is in frame in T3, where the camera faces the sun.

Fix: a per-pixel sky shader, mist sprites that face the camera and fade softly where they meet geometry, three or four tree shapes with colour and lean changes, and finer ground near the camera.

**B10. The trailer's monster isn't in Episode 1. (T6b.)** The reindeer on the rails is strong. But Episode 1's creature is the Collector, so the trailer shows a creature that Part 1-7 never delivers. That's your call: either the reindeer becomes part of the show (a later rift), or the shot says "this town" rather than "this episode".

**B11. Mina's shot is long for a reel. (12.4-20.3 s, 22% of the runtime for one throw.)** Even without the slow motion from A5, this is the longest single beat.
Fix: about 5 s. Wind-up, throw, burst, a 1 s look from her. Give the time back to the ending.

## C. Narration against the bible's rules (Sarah's takes, locked voice and settings)

Lines 1-5 work: they are concrete and name people, and lines 4-5 make a good pair. The problems:
- **Lines 7-8, "Tonight, the light came back." / "And it remembers his name."** These are trailer-voice lines, which the bible rules out ("avoid … generic trailer narration"). "His" could be Haru or Kagari.
- **Line 3, "every kid gets a power at thirteen".** Kagari disproves it two lines later. The bible says kids *generally* spark.
- **Line 6, "So Kagari drives."** It says what the picture already shows. The bible's narrator notices what the picture can't.

Proposed lines (only if you want them: new takes cost ElevenLabs credits, and Sarah's settings stay as locked):
- L3: "Since the sky cracked, most kids spark at thirteen."
- L6: "Nights, he drives for the guild. Crates, mostly. Sometimes people."
- L7: "Tonight his phone says Last Train."
- L8: drop it. Let the amber handwriting beat (B6) and the pen sound end it.

## D. Improvement order (best gain for the work first)

1. **Fix the sound errors** (A1, A2, A3 bell, A4) and plan the music bed (B1). Cheap, and the biggest change in how it feels.
2. **Export mode** (B2): frame-exact 1080×1920 frames plus mixed audio into an MP4. This removes stutter and softness for every later round.
3. **Get real frames:** your screenshots or a recording, or Claude in your Chrome. This confirms or clears the "likely" items before changing them.
4. **Lens and framing pass** (B3), plus the caption tag (A7).
5. **Bring the town to life** (A3 barriers and lamps, B4 people, cars and train).
6. **Re-stage the 204 beat** at the crossing memorial (B5).
7. **The signature beat and the ending:** amber handwriting, a violet rift eye with a yellow slit, Kagari's face, a cleaner title (B6, B7).
8. **Retime without slow motion** and tighten Mina's shot to about 5 s (A5, B11).
9. **Close-up treatment** (B8).
10. **Set polish:** sky shader, soft mist, tree variety, finer ground (B9).
11. **Narration rewrite** (C), only with your yes.
