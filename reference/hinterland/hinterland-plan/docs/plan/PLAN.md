# PLAN — Hinterland v2: softer, bigger, further east
_Design desk → Claude Code. This folder is the whole plan. Read this page once (≈4 KB), then work from `docs/plan/TASKS.md`. Every task names the exact spec section it needs; read nothing else._

## 0. What changes, in one breath
The game keeps its soul (calm drives, no fail, the world is the main character) and grows in five directions:
1. **Soft.** Every model, tree, rock and the terrain loses its hard facets and line-banding. Smooth shading, rounded edges, cloud-shaped foliage, warm wrap light. Target: each frame reads like a painted anime background. → `SOFT.md`
2. **Vast.** Regions grow from ~0.5 km across to **2–4 km**, streamed in chunks, with something worth driving to every 150–250 m. The journey route uses about a third of a region; the rest is Wander. → `WORLD.md`, `REGIONS.md`
3. **East.** A new act of nine journeys inspired by rural Japan (sakura railway, shrine gates, rice mirrors, summer festival, a gate in the sea, snowy onsen town) plus wonders nobody has seen in a driving game (a walking island, whales made of cloud). → `JOURNEYS2.md`
4. **Alive in time.** Four seasons, eight light states, new weather moments and a sky calendar. → `SEASONS.md`
5. **Things to do that aren't goals.** Stamps, onsen, shrines, fishing, cooking, kites, stars, sketching, hitchhikers, mosslings. → `ACTIVITIES.md`
6. **One last journey across everything.** J25 *Hinterland*: one seamless continent stitched from every region, driven through all four seasons, ending in the lantern festival. → `JOURNEYS2.md` §J25

## 1. The acts (25 journeys)
| Act | Journeys | Feel |
|---|---|---|
| I · The high country | J1–J8 (built) | learn, climb, carry |
| II · Sky and sea | J9–J15 (built) | fly, sail, rest |
| III · The road east | J16–J24 (new) | Japan arc + two wonders |
| Finale | J25 Hinterland (new) | everything, seamless |
Existing journeys stay, but each region is rebuilt bigger in Phase 10 (`REGIONS.md`).

## 2. New models
23 working builders ship in `reference/src/kit/{soft,nature2,japan,vehicles2}.js` (view them in `reference/demos/softlab.html`; never read the demo). 30 more are specified as sheets (front/back/side/top, dims, palette) in `MODELS.md`. Port the builder; don't redesign it.
**The garage (Phase 16):** 12 more vehicles, realistic proportions with a cozy finish (glass you can see through, interiors, seams, lamps, plates, spinning wheels, leaning bikes), built in `vehicles3.js`, sheets in `VEHICLES.md`, 8 more as spec. Drive them all in `reference/demos/garage.html`.
**Feel (8.7–8.9, after sam played the demos):** every vehicle rides on real suspension over rocks and rails, every vehicle and prop carries full detail, nothing natural grows in rows, and places worth looking at slow you down gently (FEEL.md).

**J26 Lantern Matsuri (Phase 18):** a festival you walk, cycle or drive through: 60 stalls, crowds, fairy lights, a temple with a stage round its top, a park trail, fireworks, and an original cast (FESTIVAL.md). Adds the on-foot mode.
**The UI kit (Phase 17):** 18 components (compass, speed ring, garage strip, radio, stamps, photo mode v2, pocket map, bubbles…) in `UI.md`; live in `reference/demos/ui-kit.html`.

## 3. Unlocks this plan needs (each is its own task, done in order)
- **UNLOCK World constants → map radius** (CLAUDE.md §4). Task 9.0. Regions get their own radius (1200–2000 m). The valley's landmarks (falls, Overlook, start) keep their coordinates; the world grows outward around them.
- **UNLOCK Journeys list** (CLAUDE.md §4 Journeys). Task 8.0 adds Act III + J25 to the Atlas design (no change to rules: still no timers, fails, scores).
- **UNLOCK UI language → glass chips for HUD widgets only** (menus stay plain text). Task 17.0.
- Nothing else in CLAUDE.md changes: fonts, camera, vehicle feel targets, save keys (new data goes in new keys).

## 4. Multiplayer later: keep these true now (no network code yet)
- **Deterministic world.** Everything placed in the world comes from `(region, chunk, seed)` hashing. No `Math.random()` in placement or world events; use `rng(seed)`.
- **One state shape.** Vehicle state = `{id, kind, x, y, z, qx, qy, qz, qw, vx, vy, vz, mods}` in one serializable object. Keep live.ts mutable but flat.
- **Input → intent.** Vehicles read an intent object `{throttle, steer, brake, action}`; keyboard/touch fill it. A remote player later fills the same object.
- **World clock is shared.** Time of day, season, weather and sky events are pure functions of `(worldTime, region)`. Journeys may override locally.
- **Entities have ids.** Travelers, mosslings, lanterns, crates: stable string ids, so their state can be synced or saved.
- **Save v2 is additive.** New keys `hinterland.world.v2` (found places, stamps, journal, mosslings, garden). Never break `hinterland.save.v1`.

## 5. Launch bar (what "impressive" means here)
- First 60 seconds: the title scene is a soft, moving painting (season-aware); one key and you're driving.
- Every region has one **wonder** visible from almost everywhere and **three sights** visible from any spot (WORLD §3).
- 60 fps on High on a mid laptop; Medium is the phone target. View distance scales by preset, never by popping.
- A 90-second trailer can be cut from Wander alone (keep tools/trailer.mjs working with new shots, task 15.4).

## 6. How to work this plan (token rules)
- One task per run. READ lists are complete: open only those files/sections. Spec sections are headed `## <ID>` so `grep -n "## J19" docs/plan/JOURNEYS2.md` jumps straight there.
- Port builders from `reference/src/kit/*.js` into TS by banner; keep numbers. Don't read `reference/demos/`.
- If a path in a task moved in your local copy, `grep -rn` the symbol instead of reading folders.
- Each task ends with the CLAUDE.md DONE report and a STATUS.md update (< 80 lines).
