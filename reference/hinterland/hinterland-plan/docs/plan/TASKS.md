# TASKS v2 — the queue (Phases 8–18)
_When the user says "next": take the first `## [ ]` task below, do only that, tick it `## [x]`, update docs/STATUS.md (< 80 lines), report in the CLAUDE.md DONE shape. If a task is too big for one run, split it into .a/.b here first and say so. READ lists are complete: open nothing else. `docs/plan/X.md §Y` = grep the heading, read that section only. Builders: port from `reference/src/kit/<file>.js` by banner, keep numbers. Never read `reference/demos/`._
_Every task: `npm run build` passes · one headless screenshot per feature into docs/screens/ (tools/play.mjs) · never touch git._

---------------------------------------------------------------- PHASE 8 · THE SOFT LOOK
## [ ] 8.0 Install the plan
GOAL: the repo knows about plan v2 and Act III.
READ: docs/plan/PLAN.md · CLAUDE.md §0 and §4 "Journeys"
DO: 1. In CLAUDE.md §0 add one line under the table: "Plan v2 lives in docs/plan/ (start at PLAN.md); its queue is docs/plan/TASKS.md." 2. In CLAUDE.md §4 Journeys add: "UNLOCKED 2026-10 (plan v2): Act III J16–J24 + finale J25, see docs/plan/JOURNEYS2.md. Same rules." 3. In CLAUDE.md §5 ROADMAP add "8–15: plan v2, see docs/plan/TASKS.md". 4. Append to docs/MAP.md a "Plan v2" pointer to docs/plan/MAP.md. 5. STATUS.md: replace "Left to do" with "Plan v2 queue: docs/plan/TASKS.md (old list folded into it)".
KEEP: everything else in CLAUDE.md.
DONE WHEN: a fresh session reading CLAUDE.md → docs/plan/TASKS.md finds 8.1 as next.
OUT OF SCOPE: code.

## [ ] 8.1 Soft kit
GOAL: the art kit can make soft, rounded, smoothly shaded models.
READ: docs/plan/SOFT.md §S.0 §S.1 · reference/src/kit/soft.js · src/game/art/kit.ts (VC, paintFaces only)
DO: 1. Port soft.js → src/game/art/soft.ts (r169 colour: C() is already linear; keep the API). 2. `VC()` default flatShading:false; add `VCflat()`. 3. Wire SOFT.rim (= horizon × 1.1) and SOFT.time into environment/Sky.tsx's time-of-day update. 4. Dev panel (F3): "Soft lab" toggle that spawns N6-style test blobs + an rbox next to the vehicle.
KEEP: material caching/merging (matKey, bakeStatic) working with softMat.
DONE WHEN: the test blob shows a warm lit side, coloured (not black) shadow side and a faint sky rim at golden hour; draw calls unchanged ± 5.
OUT OF SCOPE: replacing models (8.2–8.4).

## [ ] 8.2 Soft trees and rocks
GOAL: no faceted trees or rocks anywhere.
READ: docs/plan/SOFT.md §S.2 §S.3 · docs/plan/MODELS.md "N1" "N4" "N6" "Part 1" · reference/src/kit/nature2.js → N1, N4, N6 banners · src/game/world/flora/{pine,blossom}.ts · src/game/world/props/rocks.ts
DO: 1. Port N1 (cloud pine) + N4 (sugi) into flora/; swap: open slopes/ridges/lone trees → N1, forests (Kettle pine shoulder, forest, pass) → N4. 2. Blossom/apple canopy → cloudCrown (MODELS Part 1). 3. Rocks → N6 (3 sizes × 4 seeds). 4. Foliage materials use sway(). 5. Keep instancing (one InstancedMesh per part per seed).
KEEP: tree/rock positions, colliders, ART §4 budgets.
DONE WHEN: screenshots (valley ridge golden, Kettle pine shoulder, forest night) show no visible triangles at chase distance; fps on High within 5% of before.
OUT OF SCOPE: new species (12.2), impostors (9.3).

## [ ] 8.3 Soft props
GOAL: crates, walls, posts, houses, huts and bridges read as soft and cozy, no line stacks.
READ: docs/plan/SOFT.md §S.2 §S.4 · reference/src/kit/japan.js → S12 MINKA (roof shell + painted tiles only) · src/game/art/kit.ts (buildCrate) · src/game/world/kettle/{wall,posts}.ts · src/game/world/props/{house,huts}.ts · the bridge builders found with `grep -rln "bridge" src/game/world`
DO: apply S.4 recipe to each: rbox bodies, painted seams (max 3 per surface), one welded roof shell with painted tile ripples, plank decks = one rbox with painted planks, gorge bridge steps → soft ramp with painted treads.
KEEP: collider boxes and positions; cargo physics unchanged.
DONE WHEN: docs/screens 09 and 84 retaken from the same spots show no line stacks; the Mule's crates still fall/reload the same.
OUT OF SCOPE: vehicles (8.4).

## [ ] 8.4 Soft vehicles
GOAL: every vehicle keeps its design but loses hard facets.
READ: docs/plan/SOFT.md §S.5 · reference/src/kit/vehicles2.js → "soft wheel" banner · src/game/vehicle/*/*Model.ts (one at a time)
DO: 1. Port buildSoftWheel; use it on all 8 vehicles (same r/w). 2. VC parts → softMat; extrude bevels ≥ .09 with 5 segments; racks/rails → pill; boxes → rbox r .03+. 3. Regenerate Garage pictures (ui/vehiclePreview.ts).
KEEP: dimensions, colliders, tuning, paints.
DONE WHEN: a Garage screenshot of all 8 shows rounded tyres and no faceted panels.
OUT OF SCOPE: new vehicles.

## [ ] 8.5 Soft terrain, shadows and grade
GOAL: terrain and light feel painted: no cliff streaks, no colour steps, no sky rings, warm coloured shadows.
READ: docs/plan/SOFT.md §S.6 §S.7 · src/game/world/Terrain.tsx · src/game/shaders (patchGround) · src/game/environment/Sky.tsx (shadow lines) · the post-processing setup (`grep -rn "EffectComposer" src`)
DO: 1. Analytic normals from height() (central differences 0.5 m). 2. groundAt thresholds → smoothstep blends in every region (grep `groundAt` in world/*/). 3. Triplanar soft noise + normal wobble on cliffs in patchGround. 4. Shadow bias/normalBias/radius per S.6. 5. dithering on materials + blue-noise dither pass. 6. Cozy grade values + horizon haze band + warm/lilac cloud tints.
KEEP: ART §3 structure (just new numbers); fps budget.
DONE WHEN: the five S.7 acceptance shots pass the cozy test (SOFT §S.2.6).
OUT OF SCOPE: new TOD states (8.6).

## [ ] 8.6 Eight light states
GOAL: the day has dawn, morning, noon, afternoon, golden, sunset, blue hour, night.
READ: docs/plan/SEASONS.md §2 · src/game/environment/{Sky.tsx,timeOfDay.ts} (keyframes only) · docs/TIME.md §1
DO: 1. Insert the new keyframes (tod 1, 2.5, 3.6, 4.2) with the §2 values; keep 0/2/3/5. 2. Lamp levels per §2 rules. 3. Settings → Time of day: add Sunset and Blue hour (TIME_LOCK 3.6, 4.2). 4. Rim colour per state into SOFT.rim.
KEEP: smooth blending k = 1.1/s; journeys' tod arcs.
DONE WHEN: 8 screenshots of the valley ridge (dev tod 0…5) read as 8 distinct, calm moods.
OUT OF SCOPE: seasons.

## [ ] 8.7 No rows: natural scatter everywhere
GOAL: no natural thing stands in a line; drifts, clumps, mixed kinds, random size/yaw/tilt (sam: "random things at random spots").
READ: docs/plan/FEEL.md §FL.0 §FL.4 · reference/src/kit/feel.js → SCATTER banner · the files found by `grep -rnE "for \(let [a-z] = [^;]+; [a-z] [<>]=? [^;]+; [a-z] \+= [0-9.]+\)" src/game/world`
DO: 1. src/game/world/scatter.ts: port scatter() (clumped Poisson, min distance, r² size curve, kinds). 2. Replace every fixed-step loop that places bushes, flowers, trees or rocks with scatter() (same zone, same count ±10 %, road margins per species). 3. Mixed kinds: flowers ×3 colours, rocks ×3 shapes, trees ×2 seeds. 4. Fences, poles, lanterns stay regular but get spacing jitter ±25 %.
KEEP: colliders follow the new positions; deterministic per region seed.
DONE WHEN: screenshots of the valley verge, Kettle meadow and the coast road show no visible rows; grep finds no fixed-step loops for natural props.
OUT OF SCOPE: new species.

## [ ] 8.8 Suspension and wheel life
GOAL: every vehicle rides over what's under it: wheels move up and down, roll and steer; the body squats, dives and leans on soft springs; rocks and rails are felt.
READ: docs/plan/FEEL.md §FL.1 §FL.2 · reference/src/kit/feel.js → BUMPS, VEHICLE banners (suspension part) · src/game/vehicle/useVehicle.ts (body + wheel update only) · each *Model.ts only to find its wheel meshes
DO: 1. src/game/vehicle/bumps.ts: addBump/bumpAt with a 4 m hash + road grain noise. 2. useVehicle: per-wheel contact heights → body targets (height, pitch, roll) + load transfer; critically damped springs with the §FL.1 numbers. 3. Wheel pivots: visible travel ±travel per class, spin by distance, front steer. 4. Register bumps for rocks within 4 m of roads, level-crossing rails, bridge joints. 5. Idle shiver when stopped.
KEEP: physics colliders and handling numbers; camera stays smooth (it follows the vehicle root, not the shaking body).
DONE WHEN: a 4-frame strip of the Hako crossing a rail and a rock shows one wheel rising alone and the body settling without bounce; screenshots under throttle and braking show squat and dive.
OUT OF SCOPE: dust/splash (later polish).

## [ ] 8.9 Detail pass on the fleet
GOAL: no vehicle reads as "a block moving": every one carries the FL.3 detail list.
READ: docs/plan/FEEL.md §FL.3 · reference/src/kit/vehicles2.js → buildHako "detail pass" lines · docs/plan/VEHICLES.md §G.0 · src/game/vehicle/*/*Model.ts (one at a time)
DO: per vehicle: chassis + axles underneath, arches, mud flaps, grille, plates, tail lights, seams, handles, gutters, step, mirrors on stalks, wipers, exhaust, fuel cap, aerial, hooks, one personal object. Merge static detail per material (bakeStatic) so draw calls stay flat.
KEEP: dimensions, paints, colliders.
DONE WHEN: Garage close-ups (front, back, 3/4) of all 8 show the list; draw calls per vehicle ≤ +6.
OUT OF SCOPE: interiors (16.7 does them).

---------------------------------------------------------------- PHASE 9 · BIG WORLDS
## [ ] 9.0 UNLOCK map radius
GOAL: regions may be 2–4 km.
READ: CLAUDE.md §4 World constants · docs/plan/WORLD.md §W.1
DO: in CLAUDE.md §4 replace "Map radius ~252 drivable, rim mountains beyond 230" with "UNLOCKED 2026-10: each region declares its own playable size (docs/plan/WORLD.md §W.1). Valley landmarks keep their coordinates; the valley grows outward." Add `size` per region to the RegionGround type (no behaviour change yet).
DONE WHEN: build passes, nothing changes on screen.

## [ ] 9.1 Chunked terrain (valley first)
GOAL: the valley's terrain streams in 128 m chunks with LOD rings out to the horizon.
READ: docs/plan/WORLD.md §W.2 · src/game/world/{Terrain.tsx,height.ts} · src/game/world/ground.ts
DO: 1. world/stream/chunks.ts (ChunkManager: ring table, priority queue, ≤ 2 builds/frame, hysteresis). 2. world/stream/chunkWorker.ts (imports the region's pure height/groundAt; returns positions, analytic normals, colours, skirt). 3. LOD morph attribute. 4. Valley height(): extend beyond r 252 with new terrain (rolling hills, a few ridges) to a 2.4 km square, keeping everything inside r 230 identical. 5. Swap Terrain.tsx for the streamed terrain when region.size > 640 (other regions keep the old path for now).
KEEP: height() as the single source of truth; existing valley look inside 230 m.
DONE WHEN: free-cam flight across 2.4 km at 60 fps on High with no cracks, pops or hitches > 8 ms.
OUT OF SCOPE: physics (9.2), props (9.3).

## [ ] 9.2 Streamed physics
GOAL: you can drive anywhere on the streamed terrain.
READ: docs/plan/WORLD.md §W.2 "Physics" · src/game/world/colliders.ts · the heightfield part of src/game/world/Terrain.tsx
DO: 3×3 chunk heightfield colliders around the vehicle (64², 2 m), created/removed on chunk change with 1 chunk hysteresis; never remove a chunk under a dynamic body; water fords/decks as before.
DONE WHEN: drive 2 km straight out and back at full speed: no falls, bumps at chunk lines < 2 cm, cargo crates survive.

## [ ] 9.3 Scatter rules, instancing pools, impostors
GOAL: the big valley is full of trees, rocks and flowers, placed per chunk, cheaply.
READ: docs/plan/WORLD.md §W.2 "Props" "Impostors" §W.4 step 4 · src/game/world/{Vegetation.tsx,props.ts} · ART.md §2 §4 §5
DO: 1. Scatter rule type + per-chunk deterministic placement (rng(hash(region,cx,cz,rule))). 2. Shared InstancedMesh pools per model per LOD. 3. Tree impostor atlas (8 views, render-to-texture of soft trees, 4 seeds). 4. Move the valley's existing scatter to rules (same positions inside r 230 by seeding from the old lists).
DONE WHEN: 2.4 km valley at ≤ 350 draw calls, ≤ 2.5 M tris on High; impostor swap invisible at chase distance.

## [ ] 9.4 Far mesh, air and soft edges
GOAL: the horizon is real and the world has no invisible walls.
READ: docs/plan/WORLD.md §W.2 "Far mesh + air" §W.3 "Edges"
DO: far mesh (32 m, whole region + 2 km beyond) with the ground shader; aerial perspective with height falloff; region edge: rough ground + fog thickening + a soft steer back after 120 m outside the playable area (no text).
DONE WHEN: a screenshot from the Overlook shows layered blue-lilac ridges to the horizon; driving outward turns you back gently.

## [ ] 9.5 Signposts, region sheet, bus-stop travel
GOAL: big regions are easy to explore without a minimap.
READ: docs/plan/WORLD.md §W.3 "Getting around" "The region sheet" · docs/plan/MODELS.md "P7" "S11" · src/ui/Atlas.tsx
DO: 1. P7 signposts at junctions (data per region). 2. Atlas region sheet: ink map that reveals where you've driven (low-res mask saved in world.v2) + names of found places. 3. Bus stops (S11) in Wander: E → list of found stops → calm black cut.
KEEP: no HUD map, no markers (CLAUDE.md §1.10).
DONE WHEN: after a 10-minute drive the region sheet shows your route inked in.

## [ ] 9.6 Streaming performance + presets
GOAL: big worlds hold frame rate on every preset.
READ: docs/plan/WORLD.md §W.2 table + budgets · src/state/store.ts QUALITY
DO: ring radii × preset factor; fog follows outer ring; dev panel shows chunks resident/builds/draw calls/tris; tune.
DONE WHEN: Low 30+ fps (phone emulation), Medium 45+, High 60 on the valley drive; no hitches > 8 ms in the worker log.

---------------------------------------------------------------- PHASE 10 · GROW THE REGIONS (one region per task)
_Each: READ docs/plan/REGIONS.md §R.<id> · docs/plan/WORLD.md §W.3 §W.4 · that region's folder src/game/world/<id>/ (height + places files). DO: move the region onto streaming (size per WORLD §W.1), build its new zones, wonder, places, 5 postcards, 3 benches/shrines, hidden place, 3 mossling spots (data only until 13.9), stamp stand spot (data until 13.2), 2 errand travelers (data until 13.5). KEEP: the journey's route, beats and ending exactly. DONE WHEN: the journey still plays start → end, the three-sights check (W.4 step 6) passes at 10 random points, budgets hold._
## [ ] 10.1 Valley (J1, J14) — §R.valley
## [ ] 10.2 Kettle Peak (J2) — §R.kettle
## [ ] 10.3 Boulder Garden (J3) — §R.gorge
## [ ] 10.4 Lantern River (J4) — §R.river
## [ ] 10.5 Firefly forest (J6) — §R.forest
## [ ] 10.6 Lake of Islands (J7) — §R.lake
## [ ] 10.7 First Snow pass (J8) — §R.pass
## [ ] 10.8 Sky Road (J9) — §R.sky
## [ ] 10.9 Salt Mirror (J11) — §R.salt
## [ ] 10.10 Slow Coast (J12) — §R.coast
## [ ] 10.11 Lighthouse (J13) — §R.light
## [ ] 10.12 Valley of Flowers (J15) — §R.flowers
## [ ] 10.13 Meadow Ridge: J5 Hut Rounds gets its own region — §R.ridge (also READ src/game/world/HutRounds.tsx, src/game/rounds/rounds.ts)
## [ ] 10.14 Seven Villages: J10 Market Day gets its own region — §R.villages (also READ src/game/world/BusRoute.tsx; uses V2 + S6 if 12.4 is done, else a stand-in labelled in STATUS)

---------------------------------------------------------------- PHASE 11 · SEASONS + SKY
## [ ] 11.1 Seasons core
GOAL: any region can be spring, summer, autumn or winter.
READ: docs/plan/SEASONS.md §1 · reference/src/kit/nature2.js → N2 (season palettes only) · src/game/world/Grass.tsx (tint uniforms) · src/game/shaders (snow)
DO: environment/season.ts (seasonState); 4 variants per foliage model; grass/ground tints; snow cover via the existing snow uniform; Atlas: season picker per finished region (Wander); 6 s fade on change; save in world.v2.
DONE WHEN: 4 screenshots of the valley ridge, one per season, each instantly readable.

## [ ] 11.2 Season particles
READ: docs/plan/SEASONS.md §1 "Particles" · src/game/environment/{Fireflies,Weather}.tsx (pool usage) · reference/src/kit/particles.js (pool section)
DO: shared particle pool (STATUS item 5) + petals, falling leaves, snowflakes, pollen motes, dragonflies, breath/exhaust steam (cold), settle-on-vehicle tint.
DONE WHEN: each season's particles visible in one shot; ≤ 3 draw calls for all particles.

## [ ] 11.3 Weather moments
READ: docs/plan/SEASONS.md §3 · docs/WEATHER.md §1 · src/game/environment/Weather.tsx
DO: sun shower (+ anti-solar rainbow), cloud-sea morning (unkai), petal storm, summer downpour + steam after, hoarfrost, first snow, heat shimmer, double rainbow, moonbow. Dev panel picker for each.
DONE WHEN: one screenshot per moment.

## [ ] 11.4 Sky calendar, whales, aurora
READ: docs/plan/SEASONS.md §4 · docs/plan/MODELS.md "S13" "S14" · reference/src/kit/japan.js → S13, S14 · reference/src/kit/skyextras.js (aurora)
DO: world/calendar.ts (pure: day → events); meteor shower, aurora (north/winter), whale migration lane in high regions, firefly nights, red dragonflies, lantern festival nights. Port S13 lantern jelly + S14 cloud whale (with LODs).
DONE WHEN: dev "day" slider shows each event; a whale crosses the Kettle cloud sea on a full-moon night.

## [ ] 11.5 Season sound
READ: docs/plan/SEASONS.md §1 "Sounds" · src/game/audio/audio.ts (ambience bus) · docs/SKY_SOUND.md §4
DO: synthesized warbler, skylark, cicadas, frogs, crickets (exists), snow-crunch tyre layer, distant temple bell; blended by season + tod + region.
DONE WHEN: a 20 s audio capture per season is distinct (log levels; tune by ear later = "Not real yet").

---------------------------------------------------------------- PHASE 12 · JAPAN KIT, NEW VEHICLES, SPIRITS
## [ ] 12.1 Shrine, street and village props
READ: docs/plan/MODELS.md S1–S12 · reference/src/kit/japan.js (one banner at a time)
DO: port S1–S12 to src/game/world/props/japan/*.ts (bake + instance); dev panel "Prop lab" row to spawn each in front of the vehicle.
DONE WHEN: a lab screenshot of all twelve at golden hour and blue hour.

## [ ] 12.2 New trees and plants
READ: docs/plan/MODELS.md N2 N3 N5 N7 · reference/src/kit/nature2.js → N2, N3, N5, N7
DO: port; 4 seeds each; season variants; add to scatter-rule models.
DONE WHEN: a sakura grove + a bamboo grove + an ajisai road in one region for testing.

## [ ] 12.3 The Hako (kei truck)
READ: docs/plan/MODELS.md V1 · reference/src/kit/vehicles2.js → V1 HAKO · src/game/vehicle/tuning.ts · src/game/vehicle/roster.ts · docs/FEEL.md §7
DO: model + Rapier vehicle with the V1 feel row; bed cargo (crates, buckets, baskets via cargo.ts); Garage entry + 3 paints; Atlas "Drive with".
DONE WHEN: Hako drives the valley loop with 6 buckets and feels nimble, light, never tippy.

## [ ] 12.4 Railway: train, rails, crossings, stations
READ: docs/plan/MODELS.md V2 S6 B1 · reference/src/kit/vehicles2.js → V2 · reference/src/kit/japan.js → S6
DO: world/rail.ts (rail spline per region, sleepers + rails soft mesh along it, kinematic train with timetable), crossings at road/rail intersections (arm + lamps + ding), B1 station; train stops for a parked vehicle on the rails.
DONE WHEN: a test loop in the valley with one crossing and one station; train obeys timetable; arm lowers 6 s before the train.

## [ ] 12.5 Spirits: mosslings, jellies, whales
READ: docs/plan/MODELS.md N8 S13 S14 · reference/src/kit/nature2.js → N8 · docs/plan/ACTIVITIES.md A17
DO: port N8 with hop animation (smooth squash, no overshoot) and idle behaviours (blink by squash, leaves droop in rain); jelly drift; whale swim spline (if 11.4 not done, do the models only).
DONE WHEN: a mossling follows the vehicle 10 m and sits on the rack when you stop.

## [ ] 12.6 Rural road dressing
GOAL: any road can look like a Japanese country road in one call.
READ: docs/plan/MODELS.md S4 S5 S7 S11 P7
DO: world/roadDressing.ts: given a road spline → utility poles every 30–40 m with catenary wires, a vending machine near houses, jizō rows at junctions, a bus shelter per 800 m, signposts; deterministic.
DONE WHEN: a 1 km test road looks hand-dressed from the chase cam at blue hour.

---------------------------------------------------------------- PHASE 13 · ACTIVITIES
## [ ] 13.1 Journal scrapbook + world.v2 + prompt system
READ: docs/plan/ACTIVITIES.md "Shared UI rules" · docs/plan/PLAN.md §4 · src/state/save.ts · the Journal component (`grep -rln "Journal" src/ui`)
DO: world.v2 save; one prompt system (nearest thing, stopped, 6 m); Journal tabs per ACTIVITIES.
DONE WHEN: a dummy entry in each tab survives reload.
## [ ] 13.2 Stamps, benches, fortunes — A2, A19, A6 (+ MODELS P8, S3)
## [ ] 13.3 Onsen, vending drinks, waterfall wash — A3, A4, A18
## [ ] 13.4 Fishing — A5 (+ MODELS P9)
## [ ] 13.5 Hitchhikers, errands, photo requests — A14, A20, A1 (READ also src/game/life/travelers.ts)
## [ ] 13.6 Sketch mode — A8 (READ also src/ui/PhotoMode.tsx)
## [ ] 13.7 Cooking, kites, wind chimes — A9, A10, A7 (+ MODELS P2)
## [ ] 13.8 Stargazing + lantern release — A11, A12 (READ also src/game/environment/SkyLanterns.tsx)
## [ ] 13.9 Mosslings collection — A17 (needs 12.5; places from Phase 10 data)
## [ ] 13.10 Radio + train spotting — A16, A15 (needs 12.4)
_For 13.2–13.10: READ docs/plan/ACTIVITIES.md (those rows only) + the files named. DONE WHEN: each activity works once start → Journal entry, with one screenshot._

---------------------------------------------------------------- PHASE 14 · ACT III JOURNEYS
_Each: READ docs/plan/JOURNEYS2.md §J<n> + "Act III on the Atlas" (14.0 only) + docs/plan/WORLD.md §W.4 + the MODELS ids it names. Build the region (streamed, WORLD §W.1 size), route, beats, campfires (or their equivalent), 5 postcards, ending, reward, Atlas unlock, journey registry entry (journeys.ts). DONE WHEN: playable start → ending, ending screenshot taken, three-sights check passes. Split into .a (region) / .b (beats + ending) if needed._
## [ ] 14.0 Atlas sheet 2 "The road east" (READ also reference/ui/atlas.html, src/ui/Atlas.tsx)
## [ ] 14.1 J16 Tea Terraces (MODELS T1 B7, V2 blue variant)
## [ ] 14.2 J17 Sakura Line (V1 V2 S1 S6 B1 B6 N2; SEASONS §3 petal storm)
## [ ] 14.3 J18 Thousand Gates (S1 tunnel instancing, S2, B3, F4, F6; SEASONS §3 sun shower; FEEL §FL.5 calm pace: gates 3.4 m apart, a 9 m window every 64 m, 5.5 m/s tunnel cap, tea stop + ema rack + shrine stops)
## [ ] 14.4 J19 Rice Mirror (T2, F1, P4, S12; paddy reflections)
## [ ] 14.5 J20 Matsuri Night (S8 S9 F7 P5; Loaf; fireworks show; crowd that parts)
## [ ] 14.6 J21 The Floating Gate (S1 ×2.8, F2; tide = f(progress); boat mode)
## [ ] 14.7 J22 Onsen Snow Town (B2 F3 P6 T3; Snowcat + sled; A3 onsen)
## [ ] 14.8 J23 The Walking Island (W1; shell sub-region; moving platform physics: vehicle parented to the shell's kinematic body)
## [ ] 14.9 J24 Whale Sky (S13 S14; Sky Mule; whale updrafts; aurora)

---------------------------------------------------------------- PHASE 15 · THE FINALE + LAUNCH
## [ ] 15.1 The Hinterland continent
GOAL: one 7 × 7 km streamed world stitched from every region.
READ: docs/plan/JOURNEYS2.md §J25 "Map" · docs/plan/WORLD.md §W.2 §W.4 · docs/plan/SEASONS.md §1 (J25 rule)
DO: region `hinterland`: height = blend of 8 province height functions by angular sector + smooth 300 m seams + central Lantern Ridge (valley core); province scatter rules reused; season by direction; roads/rivers/passes joining provinces; wonders on the far mesh.
DONE WHEN: free-cam circle at 1.5 km radius passes all 8 provinces with no seams or pops; driving N→E goes from snow to blossom.
## [ ] 15.2 Garage huts + homecoming
READ: docs/plan/JOURNEYS2.md §J25 "Goal" "Garage huts" "Time of day" · src/game/vehicle/roster.ts · src/game/life/travelers.ts
DO: 8 garage huts (vehicle swap, calm cut); 12 travelers at home places, seats per vehicle, portraits on the region sheet; tod = travelers home.
## [ ] 15.3 The Lantern Festival + credits
READ: docs/plan/JOURNEYS2.md §J25 "Ending" "After" · src/ui/Credits.tsx · src/game/environment/{SkyLanterns,Fireworks}.tsx
DO: the festival scene, continent-wide lanterns, whales + dragons, pull-back to Atlas drawing, credits as place names, everything unlocked after.
## [ ] 15.4 Launch polish
READ: docs/plan/PLAN.md §5 · src/ui/Title (`grep -rln "Title" src/ui`) · tools/trailer.mjs (shot list only)
DO: season-aware title scene; first 60 s flow check; trailer shot list updated with Act III + J25 shots; README player guide updated (controls for new activities).
## [ ] 15.5 Final performance + phone pass
READ: docs/plan/WORLD.md §W.2 budgets · src/state/store.ts QUALITY
DO: profile every region on every preset; fix the worst three; TOUCH=1 run of J17 and J25.
DONE WHEN: budgets hold everywhere; STATUS "Not real yet" is honest.

---------------------------------------------------------------- PHASE 16 · THE GARAGE (12 new vehicles, realistic + cozy)
_Can run any time after 8.4 (soft vehicles). Each task: port the banner(s) from reference/src/kit/vehicles3.js, merge static parts by material (≤ 8 draw calls + wheels), add to roster.ts + Atlas Garage, add to the F3 lab list, one screenshot per vehicle (front ¾, back ¾) into docs/screens/._
## [ ] 16.0 Vehicle body kit + runtime contract
GOAL: any vehicle can have a real side-profile body, see-through glass with an interior, seams, lamps, plates, and animated wheels/lean.
READ: docs/plan/VEHICLES.md §G.0 §G.1 · reference/src/kit/vehicles3.js → top section up to "V3 MAME" · src/game/vehicle/useVehicle.ts (wheel + body update only) · src/game/vehicle/roster.ts
DO: 1. src/game/art/vehicleKit.ts: creased, sideBody, arch, fender, strip, cabin, interior, headlamp, rectLamp, plate (CanvasTexture, cached), seam, mirror, wiper, buildSpokeWheel, wheels, puffs, V3M materials. 2. useVehicle: read `userData.wheels/lean/anim` (G.1 numbers). 3. roster.ts: entries take `feel` from the builder.
KEEP: existing vehicles working unchanged (no userData = old path).
DONE WHEN: a test box car built with sideBody + cabin shows smooth bevels, visible seats through glass, spinning wheels.
OUT OF SCOPE: the 12 vehicles themselves.
## [ ] 16.1 Mame + Pebble (V3, V4)
READ: docs/plan/VEHICLES.md "V3" "V4" · vehicles3.js → V3, V4 banners
DO: port both; paint alts in paints.ts; Mame roof cargo is a mod slot (mods.ts).
DONE WHEN: both drive in the valley with spinning wheels; plates read "88-12" / "36-03".
## [ ] 16.2 Cub + Mamachari (V5, V8) — two-wheelers
READ: docs/plan/VEHICLES.md "V5" "V8" "G.1" · vehicles3.js → V5, V8 banners · src/game/vehicle/useVehicle.ts (stability only)
DO: port both; two-wheel physics = the car collider with a narrow track + visual lean only (G.1); never falls over; Mamachari may use foot paths (path flag in world colliders).
DONE WHEN: both lean smoothly into turns at speed and stand upright when stopped.
## [ ] 16.3 Ridge + Woody (V6, V13)
READ: docs/plan/VEHICLES.md "V6" "V13" · vehicles3.js → V6, V13 banners
DO: port both; Ridge slope grip 1.3; Woody canoe is a mod (detach at water → canoe activity hook, not built yet).
## [ ] 16.4 Nest + Kissa (V7, V10) — vehicles that open up
READ: docs/plan/VEHICLES.md "V7" "V10" · vehicles3.js → V7, V10 banners · src/ui/CampMenu.tsx (entry point only)
DO: port both; when parked + E: Nest pops its top (ease 1.2 s) and opens CampMenu; Kissa lifts its hatch, bulbs glow, travellers nearby walk over (life/travelers.ts gather point).
DONE WHEN: both open and close smoothly, no snapping.
## [ ] 16.5 Tilly + Midget (V9, V12)
READ: docs/plan/VEHICLES.md "V9" "V12" · vehicles3.js → V9, V12 banners · src/game/vehicle/cargo.ts
DO: port both; Tilly's trailer follows on a hinge (yaw lags, 1.6 m arm), bales count as cargo; exhaust puffs via anim; Midget body roll ×1.6, never tips; one front wheel steers.
## [ ] 16.6 Kai + Tandem (V11, V14)
READ: docs/plan/VEHICLES.md "V11" "V14" · vehicles3.js → V11, V14 banners · src/game/vehicle/Boat.tsx
DO: Kai uses the Boat water model (bob + roll from anim); its bulbs light the water at night (one point light + emissive). Tandem: two seats (seat 2 = camera-only passenger for now, multiplayer later), slight right pull.
## [ ] 16.7 Refit the old fleet to the new standard
READ: docs/plan/VEHICLES.md §G.0 (points 3–6) · the Model file of each: Mule, Rover, SkyMule, Tortoise, Bus, Snowcat, Boat
DO: add glass + interior, seams, lamp bezels, plates, userData.wheels/anim to each; keep their silhouettes and paints.
DONE WHEN: side-by-side screenshots (before/after) for all 7.
## [ ] 16.8 Spec vehicles V15–V22
READ: docs/plan/VEHICLES.md §G.3 · src/game/art/vehicleKit.ts
DO: build each from its row with the kit (one per run is fine: split into 16.8a…h first); add to lab + roster; on-rails ones (V15, V16) use a CatmullRom path follower.

---------------------------------------------------------------- PHASE 17 · THE UI KIT
## [ ] 17.0 UNLOCK glass chips for HUD widgets
READ: docs/plan/UI.md §U.0 §U.1 · CLAUDE.md "UI language"
DO: CLAUDE.md UI language add: "UNLOCKED 2026-10 (plan v2): HUD widgets over the moving world may use glass chips (docs/plan/UI.md U1). Menus stay plain text." Add U.1 tokens to src/ui/ui.css.
OUT OF SCOPE: code beyond tokens.
## [ ] 17.1 Compass ribbon + speed ring (U2, U3)
READ: docs/plan/UI.md U2 U3 U.3 · src/ui/Hud.tsx
DO: two components in src/ui/hud/; data from the store (yaw, speed); markers from discoveries. Settings units (U15 part).
DONE WHEN: phone (375 px) and desktop screenshots; both fade per spec.
## [ ] 17.2 Garage strip (U4)
READ: docs/plan/UI.md U4 · src/ui/AtlasGarage.tsx · src/game/vehicle/roster.ts
DO: strip in Atlas Garage and as an overlay at garage huts; Q/E/Enter; camera eases to the chosen vehicle.
## [ ] 17.3 Radio (U5)
READ: docs/plan/UI.md U5 · src/game/audio/ (`ls`, open only the music/ambience mixer file)
DO: radio chip + 3 stations as WebAudio synth patterns (soft pad + music box, pentatonic, 150 bpm/2) until real tracks exist; per-region default station; ducks under cinematic moments.
## [ ] 17.4 Stamps, toast, sky dial (U6, U7, U10)
READ: docs/plan/UI.md U6 U7 U10 · src/ui/Hud.tsx · src/ui/Forecast.tsx (entry only)
DO: stamp row in the journey card, one-at-a-time toast service (`toast(text)`), sky dial opening Forecast.
## [ ] 17.5 Photo mode v2 (U8)
READ: docs/plan/UI.md U8 · src/ui/PhotoMode.tsx · src/ui/Letterbox.tsx
DO: caption writer, 4 filters (postprocessing LUT/ink edge/paper grain), 3 frames, PNG save, Journal postcard entry.
## [ ] 17.6 Pocket map + arrival title + loading postcard (U9, U13, U14)
READ: docs/plan/UI.md U9 U13 U14 · src/ui/Atlas.tsx (drawing helpers only) · src/ui/DiscoveryCard.tsx
DO: hold-M map reusing Atlas drawing; region arrival title; loading postcard between regions.
## [ ] 17.7 Prompts, bubbles, cargo chips, touch, settings (U11, U12, U15, U16, U17)
READ: docs/plan/UI.md U11 U12 U15 U16 U17 · src/ui/{Settings,TouchStick,CargoHud}.tsx
DO: hold-ring prompt, traveller bubble (world-anchored, projected each frame), settings additions, pedals + chips on touch, cargo chips.
DONE WHEN: a TOUCH=1 screenshot shows nothing overlapping; reduced-motion respected.

---------------------------------------------------------------- PHASE 18 · J26 LANTERN MATSURI (walk, cycle or drive a festival)
_Needs 8.x (soft look), 16.2 (Mamachari), 17.x (UI kit). Builders in reference/src/kit/festival.js by banner._
## [ ] 18.0 On foot
GOAL: you can get out and walk anywhere a person could.
READ: docs/plan/FESTIVAL.md §F.2 · reference/src/kit/festival.js → "P0 PERSON" banner · src/game/vehicle/useVehicle.ts (enter/exit hooks only) · src/game/camera/ (`ls`, the chase camera file only)
DO: 1. src/game/walker/: capsule controller (Rapier character controller), walk 1.4 / jog 3.2 m/s, steps up to .35 m, slopes ≤ 35°. 2. Person rig from P0 with walk cycle (legs/arms swing, head bob .03 m), idle look-around. 3. F within 3 m enters/leaves a vehicle with a .6 s fade of the camera, not a cut. 4. Camera: 4.2 back, 1.7 up, same smoothing as vehicles.
KEEP: vehicle feel unchanged. DONE WHEN: walk from the car to a stall and back; climb steps; phone stick works.
## [ ] 18.1 Festival region + layout
READ: docs/plan/FESTIVAL.md §F.1 · docs/plan/WORLD.md §W.4 (region recipe only)
DO: region `matsuri` 900 × 700: river, ring road, car park, stall street, plaza, shrine hill (46 m), park trail loop, riverbank; "festival zone" flag = vehicles walking pace. Atlas sheet entry J26 after J20.
## [ ] 18.2 Crowds
READ: docs/plan/FESTIVAL.md §F.0 · festival.js → "P0 PERSON" "P1 CROWD" banners
DO: 400 instanced walkers on lane splines (8 yukata palettes, kids at .62 scale, some carrying goldfish bags / fans / candy apples); they part round you (steer away within 2.5 m, never collide); 30 sitters on mats and benches; LOD: far ones = billboards.
DONE WHEN: 400 people at 60 fps on High; nobody walks through you.
## [ ] 18.3 Stalls
READ: docs/plan/FESTIVAL.md §F.3 · festival.js → "S20 STALL" banner
DO: 12 stall types × 5, vendors, steam/sparkle, warm bulbs (emissive only, 6 real point lights max nearby).
## [ ] 18.4 Fairy lights + lanterns at scale
READ: festival.js → "L1 FAIRY LIGHTS" banner · docs/plan/SEASONS.md §2 (blue hour, night rows)
DO: instanced bulbs on catenaries (≥ 4,000 bulbs, one draw call per colour), chōchin strings every 6 m, gentle flicker, bloom only on bulbs; they switch on in a wave at blue hour.
## [ ] 18.5 Temple hill + the walk-around stage
READ: docs/plan/FESTIVAL.md §F.1 "Shrine hill" · festival.js → "T1 TEMPLE" banner
DO: torii, 120 steps with 3 landings, the hall, a wooden stage that rings the top on timber legs (walkable, railing collider), bell, omikuji stand, Grandpa Gen's stool.
DONE WHEN: you can walk a full lap of the stage and see the whole festival.
## [ ] 18.6 Park trail + pond
READ: docs/plan/FESTIVAL.md §F.1 "Park trail" · nature2.js → N5 bamboo banner
DO: 900 m lantern trail through bamboo and maples, arched red bridge, floating lanterns, fireflies, benches (sit = camera moment), kitsune that vanish when looked at.
## [ ] 18.7 Stall games
READ: docs/plan/FESTIVAL.md §F.4 · docs/plan/UI.md U11 · this file FU2 FU5
DO: goldfish scooping, cork-gun gallery, ring toss, yo-yo fishing; prizes go to the Journal; no score, no fail.
## [ ] 18.8 Bon-odori + yagura + taiko
READ: docs/plan/FESTIVAL.md §F.4 · festival.js → "Y1 YAGURA" banner · FU11
DO: the drum tower, taiko player, dancer ring (instanced, shared dance cycle), join the circle with E.
## [ ] 18.9 The cast (original characters)
READ: docs/plan/FESTIVAL.md §F.5 · festival.js → "C1 PON" "C2 KENTA" "C3 HOSHINO" "C4 KAZE" banners
DO: 1. CLAUDE.md: add the §F.5 rule (original characters only; never names, faces, outfits, catchphrases or gadgets from existing franchises). 2. Port the cast; each has 3 short scenes (F.5 "What they do"); Find-Kenta and Find-the-ninja loops; the 20:30 parade.
## [ ] 18.10 Festival UI
READ: docs/plan/FESTIVAL.md §F.6 · docs/plan/UI.md §U.1 tokens
DO: FU1–FU12 in src/ui/festival/.
## [ ] 18.11 Fireworks finale + lantern release
READ: docs/plan/FESTIVAL.md §F.4 · src/game/environment/Fireworks.tsx
DO: 21:00 show from the barge (the Kaze Troupe lights it), best camera from the temple stage, then lanterns released on the river; "Watch" camera (FU7).
## [ ] 18.12 Wheels at the festival
READ: docs/plan/FESTIVAL.md §F.2 · src/game/vehicle/roster.ts
DO: bike rental stand, bike racks, walking-pace zone for vehicles, the Kissa van can park in the plaza and serve; travellers you brought on the J20 bus appear here.
