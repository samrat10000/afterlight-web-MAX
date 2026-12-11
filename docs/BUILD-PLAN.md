# AFTERLIGHT: analysis and build plan

Prepared 11 Dec 2026 for Sam. Nothing is built yet; this is for your go-ahead.
Sources read: the story bible (AFTERLIGHT-Story-Handoff-for-Claude.md), every file in `afterlight/` of the Hinterland- repo (pulled today), the Konoha source kit and page, the Hinterland reel sources and the Hinterland UI plan and kit.

Story choices I make below that the bible doesn't settle are marked **PROPOSAL**.

---

## 1. The brief, restated

- Original animated web series. Episode 1 "The Last Train", seven 9:16 parts of 40 to 60 s (script v2.1 adds up to about 375 s). Later Episode 2 "The Boss".
- Lead: **Kagari Ishida**, 19, unranked ("dim"), runner for the Halcyon guild, drives his missing father Haru's rust-red hatchback with one cream-primer fender and pop-up headlights.
- Look: chunky stylized 3D, soft edges, sculpted hair clumps, thick fabric, painted wear, night rain. Fixed colours: Kagari's book amber `#f3b665`, rifts violet `#b05aff`, Mina cold blue-white, boss yellow slit eyes.
- Your ask: build the whole railway town, cast and assets first (like the Konoha village and Model Lab), reusing the Hinterland/Konoha code, with a UI kit as good or better. Then play Episode 1 part by part.
- Keep in view: Kagari and Mina's relationship, REDLINE's limits (engine must run, fuel gauge is his energy, empty means dead car), and the Haru mystery stays unsolved.

## 2. What's in the afterlight folder

The repo holds **108 of the 673 files** its own index lists (README calls it a partial import). What is there is very good.

| Folder | Files | What it gives us |
|---|---|---|
| 01 Keyframes P1–P4 | 21 keyframes + SHOTS.md + shots.json | P1 (laundromat, CRT news, glasses match), part of P3 (roof, phone, voicemail), start of P4 (tracks). **shots.json has all 51 primary shots for P1–P7** with lens, camera height, plan position, timing, assets, light and sound cues. This is the shot list we drive the camera from. |
| 03 Continuity | 18 approved design sheets | Kade, Haru, crowd kit, train, rift carriage modules, Halcyon garage, school roof, laundromat, city sky with the eye, guild props (crates, E–S badges, logo, contract), hand props (phones, flashlight, keys), rain/upward rain/rift FX, starlight + amber + headlight beams, car crushed→repair→REDLINE, hatchback components, system UI pop-ups, news/phone/title cards, station and Lantern Crossing. |
| 04 Mood | P1–P4 mood strips | Light and colour per part. |
| 05 Kagari design | 11 sheets | Proportions (160 cm), head, face parts, 12 expressions, hair clump atlas, glasses, hoodie, cargo pants. Full model spec. |
| 06 Hatchback | 14 renders | Wheels and paint palette, glovebox cavity with the book fit. |
| 13 Studio art | 35 images | Kagari hero render, wardrobe pieces, older concepts (shop front, mountain road, conductor, BMX kid, Polaroid girl, car radio). |

**Missing, and needed** (listed in the index, not in the repo):
- Approved sheets 19–36: **Collector turnaround, assembly and placement, boss eyelids, ledger prop, Mina, Nia and Sugi turnarounds**, city day/night, REDLINE shot continuity, cockpit, railway practicals, roof kids, carriage blackout.
- 77 keyframes (rest of P1–P2, P3 start, P4–P7), P5–P7 mood strips, all lighting keys and the 9 overhead camera plans.
- Checkpoints CP03–CP09 (laundromat set, TV, counter person, crossing, Haru, rain/rift, garage).

The P2–P4 mood strips do show Mina, Nia, Sugi and the Halcyon crew, so I can start them, but the turnarounds are what lock their models.

**Things in the images that the bible overrides:**
- Phone contact "SAM", pop-up "Sam?", tag "For Sam." → **KAGARI**, **"Kagari?"**, **"For Kagari."**
- CRT headline "200 DEAD" → bible tie-breaker says **204 DEAD**.
- One P2 mood frame draws the car as an SUV; the hatchback sheet wins.
- Studio art motorbike, sports car, forest golem, crow and katana are old concepts, not Episode 1. I'd leave them out.

## 3. Hinterland code we reuse

Both Konoha (`konoha.html`, kit in `konoha-plan/reference/src/konoha/`) and the Hinterland reel run on three.js r128 in a single HTML page. Most of the engine carries straight over.

| Reuse as is (or nearly) | From |
|---|---|
| Model registry `TK.def(kind, id, meta, build)` and the Model Lab (searchable list, blueprint card, front/side/back/top/spin views, palette, actions) | toon.js, app.js, Konoha page |
| Geometry kit: loft, tube, ellip, rbox, merged-mesh accumulator, ink outline, vertex colours | toon.js |
| Character rig `TK.Char` (bones, limbs, hands, painted face decals, hair locks, props in hands) and the action player | toon.js, anim.js |
| Building generator (walls, roofs, windows, signs on canvas textures, lanterns, trees) | town.js, landmarks.js |
| Renderer, sky, time of day, light rig, modes, toasts, touch stick, talk dialog | app.js, dialog.js |
| Reel mode: R panel, T play, 9:16 frame, H clean screen, C captions, countdown, Esc, retake one shot | konoha-reel.html |
| Smooth camera curves through timed keys, one-continuous-move camera | hinterland-reel app6.js |
| Headless numeric checker (builds the scene in Node, checks camera paths, clipping, timings) | hinterland-reel h.js, check.js |
| UI tokens and widgets: glass chip, toast, place arrival card, hold prompt, letterbox photo mode, speech bubble | Hinterland UI plan U1–U18 |

**Not carried over:** every Naruto character, beast, name, outfit, headband, eye style and move (Rasengan, clones, jutsu actions), Konoha landmarks and kanji signs. Generic geometry and rigging only.

**New systems AFTERLIGHT needs** (none exist in Hinterland):
1. **Soft-block look layer.** Konoha's rule was "no blocks"; AFTERLIGHT's sheets are built from bevelled block clumps (hair is 14 flat planks per side). I'd add bevelled-block primitives and a painted-wear shader on top of the same pipeline.
2. **Night rain kit:** falling rain, splashes, wet reflective floors, window runoff, and the rift's **upward** rain.
3. **Glow:** bloom pass for amber, violet, headlights, CRT and lanterns (three r128 post-processing, loaded from the same CDN family).
4. **Car rig with states:** one hatchback that blends normal → crushed → rebuilding → REDLINE, motorised pop-up headlights, opening doors and glovebox, working fuel needle, white bait beams vs amber REDLINE beams.
5. **Handwriting engine:** amber text written stroke by stroke in Haru's hand, synced to a pen-scratch sound, plus the one-frame flash.
6. **Diegetic screens:** CRT news, phones, Bureau kiosk and raid chart drawn live on canvas textures inside the 3D world.
7. **Creatures:** the Collector (6 jointed limbs with hooks, dark plates, 6 warm lantern organs, low profile, 12 m) and the boss's two yellow eyes in darkness.
8. **Episode player:** reads shots.json, places the camera per shot (lens mm converted to a 9:16 field of view, height, plan position), runs each shot's state changes and overlays, and plays Part 1 to Part 7.

## 4. What to build

### The town (formal name is open in the bible)
**PROPOSAL** for one walkable map, built at night in rain by default, with day and dusk too:

| District | Episode 1 use | Holds |
|---|---|---|
| Laundromat street | P1 | Laundromat interior (CRT, washer row, teal chairs, counter, wet window) and exterior where the car is parked; shop row |
| Station and Lantern Crossing | P1 archive, P4 | Level crossing with signals and barriers, platform, station lanterns, hydrangeas, siding with the stopped commuter train |
| Halcyon garage | P2 | Guild garage (half-open roller door, white and gold crates, sunrise crest), yard |
| School | P2 insert, P3 | Schoolyard, Bureau rank kiosk, the roof with stair door, rail, target and skyline |
| City skyline and sky crack | P7 post-credit | Distant city, the crack overhead that opens like an eye |
| Rift carriage (separate space) | P4–P7 | Modular carriage interior: seats on the ceiling, broken windows, gangway doors, upward rain. **54% of Episode 1's screen time is here**, so it gets the most care. |

Between-rift places the bible wants (shops, the garage, school, familiar faces) live on the same map. Kagari and Mina's home isn't in Episode 1; I'd leave it until a script needs it.

### Cast (from shots.json, most screen time first)
| Model | Shots | Reference status |
|---|---|---|
| Kagari (normal and amber states, hands, glasses) | 43 | Full spec sheets |
| The Collector | 16 | Sheets missing; text spec in bible |
| Kade (with B badge, white and gold jacket) | 15 | Approved sheet |
| Mina (pocket telescope, yellow boots) | 11 | Mood frames only; turnaround missing |
| Halcyon crew A and B (helmets, white suits) | 8 each | Crowd sheet |
| Students (filming on phones) | 5 | Crowd sheet |
| Nia (olive outfit, braids) | 5 | Mood frames only; turnaround missing |
| Haru (archive photo, hand on the wheel) | 4 | Approved sheet |
| Director Sugi (grey hair, glasses, long coat) | 4 | Mood frame only; turnaround missing |
| Boss (two yellow slit eyes) | 4 | Sheet missing; text spec |
| Laundromat counter worker (hand and remote) | 1 | Crowd sheet |
| News anchor (on the CRT) | voice + screen | Keyframe only |

For the town roster beyond Episode 1: Ren (BMX courier) and Hannah (conductor) have no approved sheets. The studio art has a BMX kid and a conductor that may be early versions; **you tell me if they are.** Dr. Ree, Mrs. Sato, Naomi and Kenji stay on the roster as crowd-kit people until they get a role.

### Vehicles, props and effects
- **Hatchback:** body, interior (plain wheel, dash, fuel gauge, seats), glovebox, wheels, pop-ups; states normal, crushed, rebuild, REDLINE.
- **Train:** cab car, repeatable carriage, normal and violet windows; rift carriage modules (floor+wall, inverted seat, broken window, gangway door, light rig).
- **Props:** CRT TV, washers, crates, rank badges E–S, Halcyon logo and plaque, contract folder, flashlight, keys with car charm, phones (Mina's sticker case and a plain one), training target, the ledger (maroon, brass corners, two-square sigil, AFTERLIGHT) with its separate "For Kagari." tag, the blank test card.
- **FX:** rain, upward rain, rift glow and cracks, starlight spear, amber arm lines and eye glow, white and amber headlight beams, glass, sparks, metal debris, violet blood, lantern flicker, rebuild cracks, sky eye.

## 5. The UI kit: AFTERLIGHT UI

Hinterland's kit was warm paper and glass. AFTERLIGHT's is **night glass and amber**, so it reads as the same studio but its own show. Tokens: ink `#0c0b10`, glass `rgba(14,14,22,.45)` with 1 px line, amber `#f3b665`, rift `#b05aff`, star `#d6ecff`, Halcyon white `#f1ece2` and gold `#c9a24a`, rain blue `#3a4f7a`.

**Studio shell (the page around the show)**
1. Top bar with the AFTERLIGHT wordmark and mode switch: Lab · Town · Episodes
2. Light switch: Day · Dusk · Night, Rain on/off, Rift on/off
3. Registry list with search and groups (Cast, Crowd, Creatures, Vehicles, Sets, Props, FX, Screens)
4. Blueprint card: name, role, height, palette swatches, triangle count
5. View bar: front, side, back, top, three-quarter, spin, exploded
6. State scrubber: hatch normal→crushed→REDLINE, Kagari normal→amber, windows normal→rift
7. Expression strip (the 12 Kagari expressions, reusable for every face)
8. Episode shelf: Episode 1 card with Part 1–7 tiles (still, length, ready or not)
9. Shot timeline: shot chips (P1_S01…) with playhead, scrub, retake one shot
10. Reel panel: 9:16, countdown, clean screen, captions, recording tips
11. Town HUD: place arrival card, pocket map, people you've met
12. Subtitle bar (who + line) and toasts

**In the show (diegetic graphics, from sheets 16 and 17)**
13. System pop-up plate: translucent, bevelled block corners, soft amber glow
14. Handwriting reveal with pen-scratch sync
15. Variants: AFTERLIGHT has chosen you · QUEST: Survive 3:00 · QUEST COMPLETE · REWARD: REDLINE · LEVEL 1 → 2 · QUEST: Kill the boss · REWARD: ??? · one-frame "Kagari?"
16. Quest timer: 3:00 countdown, the jump to 0:03
17. CRT news package: BREAKING bar, 204 DEAD · LANTERN CROSSING, name strap, scanlines, channel change
18. Phone screens: RIFT: LAST TRAIN · CLASS B alert, incoming call (KAGARI), voicemail 0:11, lock screen
19. Bureau screens: rank kiosk, live raid chart
20. Rank badges E to S and the blank test card
21. Fuel gauge as Kagari's energy readout
22. Part tag (episode opener), title drop, end card "Episode 2 · The Boss"

The shell is built as real HTML/CSS so it stays sharp on a phone; the in-show graphics also exist as canvas textures so they can sit on a 3D phone or TV.

## 6. Order of work

Each step ends as a private page you can open and check.

1. **Look test.** One block of laundromat street at night in rain: laundromat interior with the CRT, the hatchback outside with working pop-ups, and Kagari. You judge the look before anything else is built.
2. **Hero assets.** Kagari (all expressions, amber state), the hatchback (all four states, interior, glovebox), ledger and tag, keys, phones, CRT. Model Lab with the shell UI.
3. **The town.** All six districts on one map, rain, day/dusk/night, walkable like Konoha, with the town HUD.
4. **The cast.** Kade, Nia, Mina, Sugi, Haru, Halcyon crew, students, counter worker, crowd kit; Ren and Hannah once you confirm them.
5. **Rift and creatures.** Tracks and train, the rift carriage kit, upward rain, the Collector, boss eyes, REDLINE rebuild, sparks and violet blood, sky eye.
6. **Episode 1 player.** All in-show graphics, then Parts 1 to 7 from shots.json, each playable in 9:16 with captions, ready to screen-record.
7. **Episode 2** once you have its script.

## 7. Decisions for you

1. **Outlines.** Konoha used black ink outlines; the AFTERLIGHT sheets have none. I suggest no outline for AFTERLIGHT, to match the sheets. Your call.
2. **The missing references.** Push the rest of the archive (sheets 19–36, keyframes P4–P7, CP03–CP09) to the repo. Without them, Mina, Nia, Sugi, the Collector and the ledger are built from text and mood frames.
3. **Ren and Hannah.** Are the BMX kid and the conductor in the studio art early versions of them?
4. **Sound.** Should the page play the voices, music and sound effects (you'd give me the audio files), or do you add sound in your editor over a silent recording?
5. **Town name.** Open in the bible. I'd keep it unnamed on screen until you pick one.

## 8. Honest limits

- The sheets are offline renders with fabric fuzz and soft global light. A browser page renders live on a phone, so it can match the shapes, palette, lighting, rain and mood, but not every fibre. Where it falls short I'll say so rather than call it done.
- This workspace can't run a browser, so I check builds numerically (camera paths, clipping, timings). The first look test needs you to open it and send a screenshot or two.
- Kade's, Nia's and Sugi's powers, the narrator's identity and Haru's motive stay open in the bible; nothing in Episode 1 needs them.
