# episode/ · the Episode 1 player

Plays Episode 1, "The Last Train", part by part in a 9:16 frame. Parts 1 to 7 are built, so all of Episode 1 plays. `#part7` in the address opens on Part 7.
Open `episode/index.html` in Chrome (it loads three r128 and the fonts from the CDN, then the shared kit from `../lab/js/`).

## Files
| Path | What |
|---|---|
| `index.html` | page shell: part shelf, 9:16 stage, captions, sound cue marks, shot chips, transport, clean frame |
| `js/player.js` | AE1 engine: one renderer and camera, time, seek, overlays, keys. Parts register `EP.PARTS[n] = ctx => part` |
| `js/sets.js` | episode sets built from the shared kit: laundromat (inside), the street outside it, the CRT screen shader, the news overlay, the archive crossing, Haru's archive photo |
| `js/part1.js` | Part 1, "The Butcher of Lantern Crossing", 59.5 s, shots P1_S01 to P1_S08 (S06 in two) |
| `js/kit3.js` | shared by Parts 3-7: `EP.K3` (camera, handheld, gate weave, focus, film-look grade, lens with rain and light shafts, poses, walks), `EP.hud` (Haru's amber handwriting drawn in 3D so it reaches the MP4), `EP.skyDome` (clouds that can open, a night glow, the violet eye), `EP.cityRing` (the city in the haze, day or night) |
| `js/sound.js` | the music and effects of Parts 3-7, made in the page with the trailer's toolkit (`../trailer/js/score.js`, `EP.SND`): Part 3's score, roof wind, starfall, decline tone, voicemail chime; Part 4's score, the winding-down crossing bell, the train's hum dying, door, footsteps, the tear, the car going through, rain falling backwards, the scrape, breathing, flashlight clicks; Part 5's score, car door, keys, pocket, horn, running, the lantern hum, hooks on metal, the crash, the ringing, the glovebox |
| `js/sets3.js` | `EP.roofDay` (the school roof on a grey afternoon: SET.roof, the school below, the city, the sky's light, the spear, shaft and crystals, the stair door, rain), Mina's phone screens |
| `js/part3.js` | Part 3, "Starlight", 54 s, shots P3_S01 to P3_S06 plus added S02b, S03b, S04a, S04b, S06b (every shot reads on its own) |
| `js/sets4.js` | `EP.trackNight` (the crossing at 11:58 pm in the rain: track, wires, four cars going violet, the open door, the tear in the air, the city), `EP.riftCarriage` (the carriage that goes on forever, upside down: seats on the ceiling, broken windows onto violet nothing, rain falling up, three gangway doors) |
| `js/part4.js` | Part 4, "The last train", 55 s, 13 shots (the script's beats P4_S01 to S07 plus S02b, S03b, S05b, S06b, S06c, S07b) |
| `js/part5.js` | Part 5, "Bait", 55 s, shots P5_S01 to P5_S07 as in the shot pack (uses `EP.riftCarriage` from sets4.js) |
| `js/part6.js` | Part 6, "Chosen", 50 s, shots P6_S01 to P6_S10 (v2 12-12): the system screen in the air beside his head (`EP.sysPanel`, kit3.js), then the Collector strikes the car four times while the clock skips from 2:59 to 0:11 |
| `js/part7.js` | Part 7, "My turn", 60 s, shots P7_S01 to P7_S10 (v2 12-12 adds P7_S04b orbit and P7_S04c hero shot): the strike, the memory, the rebuild into REDLINE, "My turn." (G03_v2), the ram, the boss's eyes, the sky, the end card |
| `data/shots.json`, `data/SHOTS.md` | Sam's shot pack (from the Hinterland- repo, `afterlight/01-EP1-Keyframes-P1-P4/.../`), copied as is. Keyframe images stay out of this repo |
| `data/shots.js` | `window.SHOTS`, made from shots.json by `tools/shots2js.py` (keyframe paths dropped) |

Check without a browser: `node tools/episode-check.js /path/to/three@0.128.0/package`. It seeks every shot, checks that each
shot's subject lands inside the frame and the camera stays inside the set, then plays the part through at 30 fps.

## Controls
Space play or pause, Left and Right one second, `,` and `.` one frame, `[` and `]` previous or next shot, C captions,
S sound cue marks, H clean frame (only the 9:16 picture, for screen recording; H or Esc to leave), L lighter look, Home start.
URL: `?clean=1`, `?caps=0`, `?cues=0`, `?lite=1`.

## Part 1 against the shot pack and the bible
The bible wins on text and names (DECISIONS).
- Sam in shots.json is Kagari Ishida here, everywhere.
- The CRT reads "204 DEAD AT LANTERN CROSSING", not "200 DEAD · LANTERN CROSSING": the bible's number, and no dot-separated label.
- Sound: Sam's voices and effects play from the assets/ submodule (audio/ep01; the published copy has its own audio/ folder). M or the Sound button switches it. The narrator is not recorded yet, so those lines are captions only. The shot pack's cue marks still show (S).
- Lens: the mm values from shots.json are read against a 45 mm tall film back, so each frame is a little wider than a strict
  full-frame conversion. That matches the width of the keyframes.
- Cameras that the plan arrows can't give literally: P1_S05 sits in front of Kagari on the TV side (the plan arrow sees the back of his
  head, and the news has to show in his lenses); P1_S06 is two shots since Sam's 12-12 note (every shot must read on its own): a wide
  from the east wall with the whole worker walking out, pointing the remote and the channel changing (static, CH 03), then P1_S06b, a
  medium on Kagari at the counter taking the keys and heading for the door;
  P1_S07 is pulled back to the corner of the forecourt (the plan position is too close for 35 mm); P1_S08 is mirrored to the car's
  front left so the cream fender side is in shot.
- The hatchback parks nose west, so the right-hand-drive door is on the shop side. The driver's door opens, Kagari sits in and it closes behind him.
- The counter worker is the crowd kit's laundromat regular (K-05).
- P1_S05's match cut: the glasses fill the same share of the frame and sit on the same point, first in Haru's archive photo on the CRT,
  then on Kagari.

## Part 3 against the script and the shot pack (Claude, 12-12)
- Added shots, so each one reads alone: S02b (the students' phones recording the light), S03b (Mina listening to the end of Sugi's offer), S04a (the phone ringing, KAGARI), S04b (her thumb on Decline), S06b (a wide of Mina alone in the rain under the narrator).
- Mina walks toward the stair door after the hit (12.9-14.9 s), so Sugi steps out to meet her; the students film her from then on, which is what she sees before she declines.
- The light: the cloud opens over the roof (5-8.6 s), the spear falls in 0.7 s and hits at 10.3 s, crystals grow round the target's foot; the cloud closes and the rain starts at 33 s; the light left in her hand flickers out by 39 s.
- Voices: Sugi S01_v2 at 15.6 s, Kagari's voicemail G02_v2 at 40.6 s through a phone-speaker filter (hp 420, lp 3600). The narrator's line (N04, "She kept that message. Eleven seconds. Most of it rain.") has no take yet: caption on screen, slot `vo/N04_v2.mp3` wired at 49.8 s.
- Everything else you hear is made in the page (js/sound.js), so the published copy plays it with no sound files.

## Part 4 against the script (Claude, 12-12)
- Outside (0-12.2 s): the train's windows go violet one car at a time, the bell slows and stops, the power dies; the team walks the platform into the open door; the air in front of the cab tears like an eye and Kagari drives the car off the road, along the rails, into it.
- Inside (12.2-55 s): the carriage is upside down (you walk on the ceiling panels, the seats hang overhead), its windows open onto violet nothing and the rain falls up. Kade's briefing (K04_v2) at 13.6 s; Nia at the window; four flashlights; Nia's beam finds the Collector far down the car at 30.2 s, its lanterns wake and it crawls toward the light; the lights go off one by one (35.2-36.2 s); everyone crouches behind the car; it stops and waits; Kade whispers (K05_v2) at 45.4 s and looks at Kagari's car.
- Added shots so each reads alone: S02b (the car into the tear), S03b (Kade's briefing), S05b (the beam finds it), S06c (Nia in the dark), S06b (all of them behind the car, it waits), S07b (Kade looks at the car, focus racks to Kagari).
- The narrator's line (N05, "Nobody counts how many runners go in. Somebody should.") is a caption; its file slot is `vo/N05_v2.mp3`, not recorded yet.
- Everything else you hear is made in the page.

## Part 5 against the script (Claude, 12-12)
- Picks up where Part 4 ends. Kade opens the driver's door, takes the keys, puts the pop-up lights up (real light down the car) and leans on the horn; the keys go into his pocket; K06_v2 at 10.6 s.
- The team runs for the gangway door in the end wall, which swings open on darkness; Nia stops halfway and looks back (15.2-17.1 s).
- The Collector turns into the headlights, its lanterns wake, its head lowers, it comes, rears and hits the car at 32.2 s: the car goes to its crushed state, the lights die, glass, ringing.
- From 38 s everything runs slow; the glovebox drops open (38.95-40.5 s) on the amber book with the "For Kagari." tag. His left hand (the glovebox is on his left) comes off his lap toward it and doesn't touch it.
- P5_S07 is shot at 65 mm, not the pack's 75 mm, so the book and the hand both fit the 9:16 frame.
- The narrator's line (N06) is a caption; its file slot is `vo/N06_v2.mp3`, not recorded yet.

## The system screen and the fight (v2, Claude, 12-12, from Sam's notes)
- Sam asked for the pop-ups to be a real screen in front of Kagari, seen from beside him or his eyes, with a new font, not a hologram of handwriting. `EP.sysPanel` (kit3.js) is a glass slab with a dark bezel, amber edge bars, corner blocks and side fins, hanging in the car beside his head; `EP.sysDraw` paints its face in Oxanium (headings, numbers) and Share Tech Mono (readouts). The same painter draws the small screen at the top of his vision (EP.hud) for the clock and HP, so both are in the MP4. Our own design, not a copy of any show's screen.
- Part 6: NOTICE ("AFTERLIGHT has chosen you. Welcome, Player.") at 16.75 s, seen from the passenger seat beside him; QUEST ("Survive.", TIME LIMIT 3:00, HP bar) at 22.2 s seen from his eyes. From 29 s the Collector attacks: four strikes on the bonnet, the roof over him, the roof on the passenger side and the windscreen (35.2, 39.0, 40.5, 43.6 s). The car jolts, glass flies, his head snaps and his arm comes up; HP 100, 71, 48, 23, 9. Between hits the clock skips (2:59, 2:21, 1:38, 0:52, 0:11) with a ">> TIME SKIP >>" streak, so time passes but we see him survive. The Collector ends reared up, as Part 7 begins.
- Part 7: "QUEST COMPLETE." / REWARD / REDLINE is the screen in the air again (13.05-18 s), HP refills to 100. The rebuild is now lines of light tracing the car (about 7,000 edges drawn in), runners of light, the glass and panels spiralling back, a flash on lock, then an orbit (P7_S04b) and a low hero shot with the headlights flaring (P7_S04c). STATUS / REBUILDING screen during it. LEVEL UP 1 → 2 with an EXP bar, "Kill the boss." with a hesitant "???", end card EPISODE 2 in the readout face over "The Boss".
- v4: each time skip shows how much time went by (+0:33, +0:39, +0:42, +0:37) under the streak, with a dark roll bar running down the picture.
- The city under the boss's eyes was too black: the sky is brighter, the city ring has lit walls, more windows, haze and about 900 warm street lights (`cityRing` options lit and haze; Part 4 keeps the old look). v3 adds streets of moving head and tail lights and an elevated train crossing the frame in P7_S09.

## Part 6 against the script (Claude, 12-12, v1; v2 above changes the pop-ups and 29-50 s)
- Picks up where Part 5 ends. His hand can't reach the glovebox from the driver's seat, so the book comes to him: it lifts off the dropped lid and drifts to his fingertip in total silence (0-2.4 s). That is a staging choice of mine; say if the book should stay put.
- 6-15 s: the book goes to amber light and runs into his fingertip as drops of light; three amber vein lines climb his arm to his eyes; his eyes open amber behind the red glasses at 13.9 s.
- The pop-ups are drawn into the picture in Haru's hand (EP.hud), so they are in the MP4: "AFTERLIGHT has chosen you." (15.8 s), "QUEST: Survive." over "3:00" in a quest frame (23 s), "Kagari?" for a quarter of a second (28.38 s), then the timer from 2:59 counting down once a second with a pen tap. The captions track carries the same words.
- The Collector rears back over the wreck on a pivot under its middle (29.4-35.2 s), lanterns flaring, then its head comes down to look at him. P6_S06 is from just in front of his face, looking up through the broken windscreen.
- P6_S07 is shot from in front of the bonnet, under his eyeline and a little to the passenger side, so the steering wheel doesn't cover his face.
- No dialogue or narration in Part 6. All sound is made in the page.

## Part 7 against the script (Claude, 12-12)
- Picks up where Part 6 ends. The timer reads 0:03 at the start, as the script has it, so there is a jump in time from Part 6's 2:39; ticks at 0:02 and 0:01 come slower, and the music goes out on 0:01.
- 6.2-7.5 s: the Collector's head comes down over the bonnet at the cabin and stops dead; the cut to the memory is 0.4 s of black and silence.
- P7_S02, the memory: a second hatchback in rainy daylight, only Haru's hand on the wheel (his face is never shown). The camera angle matches P7_S05, Kagari's hands on the same wheel.
- 12.2 s: 0:00, then "QUEST COMPLETE." and "REWARD: REDLINE" written in Haru's hand into the picture.
- 18.6 s: a blast of amber throws the Collector off the car. 18.75-25.6 s the car rebuilds itself (the hatch's own repairing state, run on the part's clock), with glass and ten panels flying back onto it; REDLINE at 26.3 s (amber cracks, headlights flip up), the engine roars at 27.4 s with a big cat under it; the motif plays in full from 18.4 s.
- 31.4 s: "My turn." is Sam's take G03_v2, captioned.
- 34.2-42.8 s: the drive. The car pushes the Collector 93 m down the carriage; the three gangway doors (now shut) break away when its tail hits them (39.8, 40.9, 41.9 s), and it is pinned to a new end wall at 42.8 s. Violet spray and amber sparks at each hit, no wounds shown. The score cuts to silence for 5 frames on the pin.
- 44.4 s "LEVEL 1 → 2". 48.7 s two yellow eyes open in the dark (85 mm, no face or body); 51.4 s insert on the fuel needle as it falls and stops above empty; "QUEST: Kill the boss." then "REWARD: ???", written slower and slower.
- 54-58 s: the city at night, the crack in the sky, the eye open for one frame (56.0 s). 58 s: black, "EPISODE 2" over "The Boss" in amber handwriting.
- No narration in Part 7. All sound but the voice line is made in the page.

