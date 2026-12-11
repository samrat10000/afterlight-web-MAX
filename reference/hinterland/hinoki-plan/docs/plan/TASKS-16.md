---------------------------------------------------------------- PHASE 16 · HINOKI VILLAGE (on foot)
_Same rules as the rest of TASKS.md: one task per run, READ lists are complete, `docs/plan/NINJA.md §NV.x` = grep the heading and read that section only. Port from `reference/src/kit/hinoki.js` (builders, by HV banner) and `reference/src/kit/hinoki-runtime.js` (numbers and behaviour only). Never read `reference/demos/`. Every task: `npm run build` passes · one headless screenshot per feature into docs/screens/hinoki-*.png (tools/play.mjs) · never touch git._
_NEEDS: 8.1 (soft kit). If a Japan-kit builder (S1–S12, N2–N8) isn't ported yet when a task needs it, port just that one from `reference/src/kit/japan.js` / `nature2.js` in the same task._

## [ ] 16.0 Install Hinoki + UNLOCK on-foot mode
GOAL: the repo knows about Phase 16 and allows a walking mode.
READ: docs/plan/NINJA.md §NV.0 · CLAUDE.md §1 (rules) and §4 (Journeys, vehicles)
DO: 1. Append this file's task blocks to the end of docs/plan/TASKS.md (keep their order), then delete docs/plan/TASKS-16.md. 2. CLAUDE.md §4: add "UNLOCKED 2026-10 (Phase 16): on-foot mode for Hinoki Village and future towns, see docs/plan/NINJA.md §NV.3. Vehicles stay the main way to travel; no combat, timers or fails." 3. CLAUDE.md §4 Journeys: add "Side journey: The Village in the Leaves (NINJA §NV.9)". 4. Add the NV.0 name rule to CLAUDE.md §1 as one line: "Original names only; nothing from existing anime (see NINJA §NV.0)."
KEEP: everything else in CLAUDE.md.
DONE WHEN: a fresh session reading CLAUDE.md → TASKS.md finds 16.1 after the earlier unchecked tasks.
OUT OF SCOPE: code.

## [ ] 16.1 The Hinoki region: height, ground, water
GOAL: an empty Hinoki region you can free-cam and drive the Hako across.
READ: docs/plan/NINJA.md §NV.1 §NV.2 · reference/src/kit/hinoki.js → HV0 banner + `groundColor` in hinoki-runtime.js · an existing region's folder for the pattern (`ls src/game/world/valley`; read its height + ground files only)
DO: 1. `src/game/world/hinoki/{height.ts,ground.ts,paths.ts}` from HV0 (pure, no three). 2. Register region `hinoki` (size 720, start at the gate lot (0,190) facing north). 3. Terrain mesh 300² with analytic normals and the smooth ground blend; Rapier heightfield. 4. River ribbon + pond water (existing water material). 5. Wander entry in the dev region list.
KEEP: other regions untouched.
DONE WHEN: screenshot from the gate lot shows the flat village floor, Lantern Street path, the 46 m sandstone cliff, the shrine hill and the river.
OUT OF SCOPE: buildings, foot mode.

## [ ] 16.2 On-foot controller + foot camera
GOAL: step out of a vehicle and walk, run, double jump, run up walls and walk on water.
READ: docs/plan/NINJA.md §NV.3 §NV.4 · reference/src/kit/hinoki-runtime.js → `stepPlayer`, `collide`, `stepCamera` (numbers only) · the chase camera file (`grep -rln "chase\|followCam" src/game`) · src/state/store.ts (vehicle state shape only)
DO: 1. `src/game/foot/useFoot.ts`: Rapier KinematicCharacterController capsule, intent → move, run, jump ×2, wall-run, water-walk (own collision group), region-edge clamp; state object per PLAN §4. 2. `src/game/foot/FootCamera.tsx`: orbit rig per §NV.3 (k 6, auto-follow after 2.2 s, wall pull-in, min height). 3. Park/step-out/step-in at the gate lot (§NV.4) with a 0.6 s calm fade. 4. Temporary capsule mesh for the walker (model comes in 16.3).
KEEP: vehicle physics and the chase camera unchanged.
DONE WHEN: a test run steps out at the gate, runs up a test wall onto its top, crosses the river on foot, and steps back into the Hako; screenshots of each.
OUT OF SCOPE: villager models, NPCs.

## [ ] 16.3 Villager model + animation (you and everyone else)
GOAL: soft jointed people: the player's walker and every villager.
READ: docs/plan/NINJA.md §NV.5 "HV10" · reference/src/kit/hinoki.js → HV10 banner (`buildPerson`, `animPerson`)
DO: port to `src/game/life/villager.ts` (builder: merged body + 4 limbs + scarf tail, one soft material) and `villagerAnim.ts` (walk, ninja run, air pose, idle breathing). Player look: navy with an amber scarf and pine-crest headband. Replace the 16.2 capsule.
KEEP: draw calls ≤ 6 per person; ~4k tris.
DONE WHEN: screenshots of the walker standing, walking, ninja-running and mid-jump.

## [ ] 16.4 Landmarks: gate, tower, founders' faces
GOAL: the three things you see first.
READ: docs/plan/NINJA.md §NV.5 "HV2" "HV3" "HV4" · reference/src/kit/hinoki.js → HV2, HV3, HV4 banners + `textTex`, `sign`
DO: port the builders to `world/hinoki/props/{gate,tower,faces}.ts`, place them (NV.1), colliders (Rapier cuboids/cylinders as listed), kanji signs as canvas textures (load Noto Serif JP subset for 檜里, fallback serif).
DONE WHEN: acceptance shot 1 (gate looking up Lantern Street at golden hour: faces + tower framed by the gate) and shot 2 (five faces from the tower plaza).

## [ ] 16.5 Townhouses and the rooftop road
GOAL: ~80 houses with walkable roofs, placed by the lot rules.
READ: docs/plan/NINJA.md §NV.5 "HV1" · reference/src/kit/hinoki.js → HV1 banner, `bake`, `place` · reference/src/kit/hinoki-runtime.js → the "townhouses on a jittered grid" block in `buildWorld`
DO: 1. Port `buildTownhouse`. 2. Deterministic lot generator (seeded rng, reserved rects, street clearance, doors face the nearest street). 3. Sora's tall house at (26,-14). 4. Bake per material per 120 m cell (ART §4 merge rule). 5. Colliders: roof boxes, tanks, stair huts.
DONE WHEN: wall-run + rooftop hop across 5 roofs works start to finish; draw calls for the whole village ≤ 120.

## [ ] 16.6 Streets: ramen stand, market, lanterns
GOAL: the life of Lantern Street and Market Cross.
READ: docs/plan/NINJA.md §NV.5 "HV5" · reference/src/kit/hinoki.js → HV5 banner · reference/src/kit/hinoki-runtime.js → "Lantern Street" and "market stalls" blocks · MODELS S2 S4 S8 S9 S10 S11 (ported builders)
DO: Tsukimi Ramen (noren sway, steam), tōrō pairs every 18 m, chōchin strings across both streets, 6 yatai + Hana's herb stall, post boxes, vending machines, bus shelter at the gate.
DONE WHEN: acceptance shot 3 (ramen counter, golden hour) and a lantern-night shot of Lantern Street.

## [ ] 16.7 Academy, training field, bridge
READ: docs/plan/NINJA.md §NV.5 "HV6" "HV7" "HV8" · reference/src/kit/hinoki.js → HV6, HV7, HV8 banners
DO: port, place, colliders (bridge = 16 stepped boxes on the arch), swing sways, bamboo + mochi rocks around the field (N5, N6).
DONE WHEN: shots of the academy with the swing tree, the training field + pond in the morning, and the walker on the bridge's crown.

## [ ] 16.8 The Cedar Deep + village trees
READ: docs/plan/NINJA.md §NV.5 "HV9" · reference/src/kit/hinoki.js → HV9 banner + `lowCrown`, `instance` · reference/src/kit/hinoki-runtime.js → "the forest ring" block
DO: 3 giant-cedar seeds + 2 broadleaf seeds, instanced, scatter rule (ring r 150–350, densest west, off paths/river/steep), trunk colliders near the walker only; ~70 village broadleaf + 6 sakura + shrine sugi. Use impostors if 9.3 is done.
DONE WHEN: the Cedar Deep walk at 60 fps on High; ≤ 3 M tris in the forest view.

## [ ] 16.9 Fox Shrine Hill + Kohaku
GOAL: the wonder of the region.
READ: docs/plan/NINJA.md §NV.5 "HV11" §NV.8 · reference/src/kit/hinoki.js → HV11 banner · reference/src/kit/hinoki-runtime.js → "fox:" block in `frame` · MODELS S1 S2 S3 S7 S12
DO: torii avenue (4 gates), sugi, tōrō pair, hokora, jizō row, shrine hall (minka), Kohaku ×1.8 with breathing, swaying tails, eyes that open within 34 m, head follow ±.7 rad, nine foxfire wisps (additive, brighter at night), a low warm hum.
DONE WHEN: acceptance shot 5 (Kohaku awake at lantern night, from the torii avenue) and a golden-hour shot from the village showing her on the hill.

## [ ] 16.10 People, talking, the Villagers page
GOAL: ten villagers to meet and 14 walking around.
READ: docs/plan/NINJA.md §NV.6 §NV.7 items 4–5 and 7 · reference/src/kit/hinoki.js → `PEOPLE` · reference/src/kit/hinoki-runtime.js → `spawnPeople`, `talk`, `nearestNpc`, NPC + walker blocks in `frame` · src/ui/Journal (`grep -rln "Journal" src/ui`)
DO: NPC registry `world/hinoki/people.ts` (stable ids), talk prompt chip + dialog card components (`src/ui/talk/`), met state in `hinoki.world.v2`, Villagers page in the Journal, wanderers on paths, roof people placed by groundAt.
DONE WHEN: talk to all ten in one run; the Journal shows 10/10 with roles; screenshot of the dialog card.

## [ ] 16.11 Captions, map sheet, time chip, mosslings, touch
READ: docs/plan/NINJA.md §NV.7 items 1–3, 6, 8 · reference/src/kit/hinoki.js → `PLACES`, `MOSS` · reference/src/kit/hinoki-runtime.js → `showCaption`, `drawMapBase`, `drawMap`, `travelTo`, `stepTod`, touch block
DO: place caption (reusable for every region), place chip, Hinoki region sheet with tap-to-travel (or 9.5's ink reveal), time chip cycling the 4 light states, 5 mosslings as found-items (data for 13.9), touch joystick + Talk/Run/Jump.
DONE WHEN: TOUCH=1 run walks gate → ramen → tower roof; map travel to the shrine works; a mossling toast shows.

## [ ] 16.12 Side journey "The Village in the Leaves" + polish
READ: docs/plan/NINJA.md §NV.8 §NV.9 §NV.10 · src/game/journeys/journeys.ts (registry entry shape only) · src/ui/Atlas.tsx (sheet 2 only)
DO: the journey beats (kelp delivery, meet 6, Ren's wall-run dare, Fuyu on the roof, night falls on the torii climb, Kohaku lights the village street by street), ending postcard, headband reward, Atlas entry; ambience sounds (§NV.8); falling leaves; budgets; trailer shots (gate, rooftop run, Kohaku) added to tools/trailer.mjs.
DONE WHEN: the journey plays start → ending; all seven §NV.10 acceptance shots taken; budgets hold.

## [ ] 16.13 Detail pass: lived-in village
GOAL: the village reads as real and cozy up close: worn walls, framed windows, doorstep life, grass, stone streets, small animals. No repeated rows anywhere.
READ: docs/plan/NINJA.md §NV.11 · reference/src/kit/hinoki.js → `weatherWall`, HV12–HV17 banners, `buildDetails`, `clearSpot`, `colsNear` · reference/src/kit/hinoki-runtime.js → `stepDetails` calls in `frame`
DO: 1. Wall weathering + window frames/shutters/flower boxes/blinds in the townhouse builder. 2. Doorstep clutter + plaza clumps + cats + nobori + door lanterns (seeded, stable ids for cats). 3. Ground-cover tiles (grass/flowers/pebbles) around the walker, hidden past 95 m. 4. Flagstone + dirt street ribbons. 5. Birds, butterflies, koi, dragonflies. 6. Villager faces. 7. Prop LOD (hide small clutter past 60 m).
KEEP: §NV.11 "never a line" rule; budgets in §NV.10.
DONE WHEN: close-up screenshots of a doorstep, a window with a flower box, the stone street and a cat on a roof; a golden-hour Lantern Street shot where no two neighbouring houses share the same clutter.
