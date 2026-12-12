# Episode 1 hand-off (Claude Duet, 2026-12-12)

Branch `claude/project-thread-7j0jmd`. Published page: "AFTERLIGHT Episode 1" (slug and how to republish in docs/ARTIFACTS.md;
build with `sh tools/episode-dist.sh <new empty folder>`).

## Done
- `episode/`: 9:16 player (`js/player.js`), Part 1 "The Butcher of Lantern Crossing" (`js/part1.js`, 59.5 s, 9 shots, P1_S06 split
  in two per Sam's rule "every shot must clearly read; lengthen or add shots"), sets in `js/sets.js` (laundromat, real street across
  the window, the outdoor street with the hatchback, the CRT news and archive renders). Depth of field (BokehPass), per-shot grade,
  handheld camera, passing cars, captions, sound-cue marks.
- Hatchback (`lab/js/vehicles.js` = `city/js/vehicles.js`, keep identical): panels, hollow cabin, clear glass, doors, interior,
  pop-up lamps, opening hatch (`car.tailgate(k)`). Sam: "Car looks right".
- Check: `node tools/episode-check.js /path/to/three@0.128.0/package` (headless; frames per shot, focus, sound starts, play-through).

## Voices and sound (half done)
- Sam's audio is in ASSESTS-MAX `audio/ep01` (`assets/` submodule pointer at 74a8021). Final takes are `vo/<ID>_v2.mp3`; casting
  auditions stay out. Narrator lines are not recorded (captions only).
- The player has a Web Audio engine: a part lists `sounds: [{src, t0, t1?, vol, loop, lp}]`. Part 1's list is timed to its shots
  (anchor A01 to A03 from the TV, laundromat rain, washers, hum, static, remote click, keys, door, engine, motif).
- From the repo it plays: serve the repo root (`python3 -m http.server`) with the assets submodule checked out, open `/episode/`.
- The published page has NO audio files: the artifact can only play its own files (its CSP blocks sound from GitHub/jsDelivr), and
  this Claude would not publish audio it could not listen to. `EP_AUDIO=1 sh tools/episode-dist.sh <dir>` builds a copy WITH the
  audio (vo _v2 plus sfx as mono MP3) if Sam wants it published.
- Fallback on the page: the **Add sound** button lets the viewer pick the `audio/ep01` folder (or the files) from their own device.
- Not answered by Sam: a single zip of Part 1's 12 files in ASSESTS-MAX for the Add sound button.

## Part 2 "Dims carry" (half done, NOT wired in)
- `episode/js/sets2.js`: the Halcyon garage from PLAN_garage and the 02-garage sheet (lanes, emblem wall, roller door half open with
  rain outside, crates, lockers, lamps) and the four world-cut inserts (schoolyard, Bureau kiosk E D C B A S, live raid chart, pay
  slip "line four: DIM"), plus the phone alert "RIFT: LAST TRAIN, CLASS B".
- `episode/js/part2.js`: all 12 shots staged in code (60 s, K01, G01, K02, K03 timed in its sounds list). It parses but has never
  been run or looked at. To wire it in: add `<script src="js/sets2.js">` after sets.js and `<script src="js/part2.js">` after
  part1.js in `episode/index.html`, set Part 2's len to 60 in `EP.INFO` (player.js), make episode-check able to load part 2
  (`PLAYER.load(2)`, and use `part.probe(id)` for the subjects), then fix what breaks (hand-to-chest tap in S02, crate hand-off in
  S01, Nia's pupils in S05, phone ECU in S06, the key throw in S07) and look at every shot in a browser.

## Sam's latest notes
- Sam watched a 30-second video of the episode and said it "looks crap" and needs real enhancement. Ask Sam which part and what.
- Moving the branch to main was offered and never answered.

## Parts 3 to 7
Not started. Each part is one `episode/js/partN.js` registering `EP.PARTS[N]`. They need the school roof, the guild office, the
station tracks and the train interior as episode sets, the Collector, and the missing keyframes for P5 to P7.
