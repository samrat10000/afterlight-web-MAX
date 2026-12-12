# afterlight-web-MAX · STATE

Updated: 2026-12-12 (Claude, Duet)
Working now: (nobody)

## Status
- Phase 1 analysis + build plan: done (`docs/BUILD-PLAN.md`).
- Phase 2 UI kit + model lab: built (`lab/`), published (see `docs/ARTIFACTS.md`).
  124 models + 19 in-show screens (P-13 to P-15: Kagari and Mina's home whole, roofs off, ground floor). Version 4 added four crowd kinds (K-06 office commuter, K-07 rail crew,
  K-08 hill neighbour with a cane, K-09 corner store clerk). Version 3 added 12 named places (station, Lantern Crossing up and down, tunnel mouth,
  shrine, long stair, school, corner store, laundromat, Halcyon garage, bathhouse, pagoda), built from town.js's own
  PLACE / buildStation / buildShrine / buildStair / crossing / portal / layTrack. Version 2 added 33 town buildings, 17 street pieces and 4 town cars, built by
  city/js/town.js itself so lab and town always match). Version 1 (12-11): screens restyled as hand-made pinned prints with handwritten
  captions, no dot-separated labels anywhere on screen, Maps button and "Walk the town" link to the town set.
- Phase 3 town set: Version 5 (`city/`), published as "AFTERLIGHT town set". 1.2 km wide (town.js HALF = 600):
  the old core plus the west houses and the yards, four level crossings. lab/js/town.js is a copy of city/js/town.js. Pick a character, walk (WASD,
  Shift runs), E gets in the hatch and drives, M opens the paper map (click to go there), 1-5 cameras, T time of day.
  Two trains on a timetable, four level crossings with barriers, 20 town cars, 44 walkers in nine outfits plus five of the cast (Kagari, Mina, Kade, Nia, Sugi, never the one you play) who walk the town and show on the paper map, about 1,300 small things at wall feet, doorsteps and kerbs (weeds, pots, crates, buckets, umbrellas, menu boards, bags), rain and rift weather.
  The station hall is dressed (Version 5): departure board over the gates, three ticket machines and the fare chart, a row of seats, clock, posters, bins,
  the guide line; a clerk at the ticket window, an attendant by the gates and twelve people waiting on the platforms (town.js T.staff, play.js STAFF).
  "Inside the station" is on the map; you can walk in, through the gates and up the ramp to the platforms.
  The corner shop is walk-in (Version 4): open door, fridge wall, three aisles, till with a clerk who turns to talk when you stand close; "Inside the corner shop" is on the map.
  Headless play test passes (boot, walk, drive, 60 s of rain at night, map jump, rift, low detail: 0 errors).
  NOT yet seen in a real browser (no WebGL here).
- Version 6 (12-12, realism pass, research in `docs/RESEARCH-REALISM.md`): new shared `js/post.js` (lab and town) gives height fog with
  sun haze patched into three's fog chunks, MSAA 4x on WebGL2 or FXAA, halation, chromatic aberration, light shafts from the sun,
  wet-street streaks under lamps, lens rain drops, a rain sheet, a graded film look (S-curve, split tone, letterbox in the cinematic
  cameras), and lamp light cones. The town's sky now feeds a PMREM environment at high detail. Safety: failed post passes switch off
  and the fog patch is undone if scene shaders fail; under 24 fps for 6 s the town drops to Lighter once and says so.
  Walk-in Halcyon garage (lift bay, racking, compressor, benches, pegboards, engine hoist, office with the manager, a mechanic) and
  bathhouse (shoe lockers, attendant's counter, men's changing room, tiled bath hall, wash stations, two tubs, mountain mural);
  "Inside the garage" and "Inside the bathhouse" are on the map. Platform waiters walk to the doors and board a standing train, and new
  ones arrive after it leaves. Street life: about 37 parked scooters, 10 utility cabinets, 40 netted rubbish points (own random stream).
  `tools/headless.js city|lab <three pkg>` runs the pages in Node with real three geometry (no GPU): 0 errors, paths through both rooms open,
  11 of 12 waiters board. Shaders are NOT compiled here and nothing is seen yet: first job is a real browser look.
- Version 6 speed pass (12-12): the far view, resolution and look are unchanged. Town page (city/js/play.js): the sun's shadow map
  keeps the town drawn in it and redraws the town only when the light moves (more than about 0.09 degree), the shadow box
  re-centres (12 m), or hour/weather/detail change; people, cars and trains are redrawn over it each frame (SHADOW module).
  People whose body and shadow can't reach the screen are not drawn, shadowed or posed (VIEW module, decided after the camera moves).
  Both pages (look.js): the surface noise is read from a 1024 noise texture made once at load (about 40 ms) instead of being
  worked out per pixel; post.js switches that off first if a scene shader fails on a device. Headless numbers, walking a street:
  shadow work 1,431k -> 188k triangles a frame, 112 -> 15 meshes; people posed 58 -> 14; town shadow redraws 0 standing still,
  31 in 10 s with the clock running, every frame while a new hour eases in. Pre-built town file: not done, the geometry is
  722 MB in memory (13.3M vertices), about 300 MB even packed, over the 32 MB a page file can be. Frame rate, GPU time and
  shader compile are NOT measured (no GPU here).
- Black town fix (12-12): Version 6 made every lit surface render black in the town at Full detail. Cause: the env's copy of the
  sky shader wrote plain linear colour into PMREM's RGBE target, read back about 2^127 times too bright. ENV now uses its own sky
  material that writes linearToOutputTexel. New PROBE in play.js renders a white test ball into a 4 x 4 target after load and after
  env rebuilds; if it reads black it switches off the sky env, then baked surfaces, then height fog. Sam checked the fix: looks right.
- Kagari and Mina's home (12-12, town.js PLACE.home, about 90 m west of Lantern Crossing): a two-storey Japanese house you walk into.
  Ground floor: genkan (shoe stone, step up, shoe shelf, Mina's yellow rain boots, Kagari's work boots, Halcyon lanyard on a hook),
  hall (house phone, school calendar, bath and toilet doors), living room (kotatsu with mandarins and two mugs, TV, old chest of drawers,
  folded washing), kitchen behind a navy noren (rice cooker on keep-warm with Kagari's note, kettle, hood, drying rack with two of
  everything), Kagari's tatami room (Sam asked 12-12 for it cosy, with a big window onto the full sky): open up to the sloped wood
  ceiling with a 2.8 x 3.3 m roof window over his futon, the shoji slid back so room and engawa are one, a wall of four tall glass
  doors onto the garden; futon with quilt, knit blanket, two pillows, andon lamp, books, tea tray, ledger and run sheet on the desk,
  car parts on newspaper, linen curtain, a plant. Headless sky rays from his pillow reach open sky up, toward the garden and street. A steep 12-step stair goes up to Mina's room (skylight over the bed, telescope on the sill, a balcony open to the sky).
  Tatami, shoji, painted fusuma, sliding-door tracks, warm lights,
  plot with gate (Ishida nameplate), carport with one empty spot, small garden. "Kagari's home" and "Inside Kagari's home" are on the map.
  Story proposals awaiting Sam: the location, the Ishida nameplate, Haru's framed photo with the wine-red glasses on the tansu
  (easy to remove), the empty glasses case, the calendar's run days, the empty carport spot, Kagari downstairs and Mina upstairs.
  No mother, no butsudan, no handwriting of Haru's. Headless: 0 errors, a 26-point walk through every room, up the stair, onto the
  balcony. Not seen in a browser. Test page "AFTERLIGHT town set · home test" (docs/ARTIFACTS.md) starts at the gate; the main town and lab pages are not republished yet.
- Hinterland + Konoha work copied in as `reference/hinterland/` (reference only).
- Sam's images (673 PNG/JPG, 1.4 GB) moved 12-12 to their own repo github.com/samrat10000/ASSESTS-MAX and come back
  as the assets/ submodule (tracks main, same paths as before). Plain clone = code only; `--recursive` or
  `git submodule update --init assets` = with the art.

- Showcase film (12-12, `showcase/`, research in `docs/RESEARCH-SHOWCASE.md`): a 30-second film of the town that plays itself on
  load, for Sam's first post. 8 shots: a bolt hits the pagoda in a storm (hook at 0.14 s), dawn mist on the river, the train at
  golden hour, the lamps come on (camera rises up the main street), rain on a low car shot with Kagari driving, a warehouse fire
  in the yards, lightning overhead from the plaza, Kagari on the north hill as the rift opens, then the title. New effects in
  `showcase/js/film.js`: branching lightning with return strokes and a flash that lights sky, fog, water and town; sheet lightning;
  fire (flame cards, embers, smoke, firelight); thunder shake. 9:16 reel and 16:9 switch, replay, pause, hide controls. No sound
  (voice comes later, from Sam). play.js gets a film mode (G.mode "film") and a sky flash uniform; town page unchanged in use.
  `tools/pack-showcase.sh` builds the publish copy. Headless: all 8 shots play, 0 errors, cameras clear of buildings; town page
  test still 0 errors. NOT seen in a browser yet.

## Hand-off: the showcase film (12-12, from Claude in Duet)
Sam watched the 30-second film and says it looks bad and needs a real enhancement. Nothing in it was ever seen on a GPU
here (no browser in that session), so every look number is a guess. What exists: `showcase/js/film.js` (8 shots in
`defineShots()`, timed bolts and flashes in the events list, BOLTS lightning ribbons, FIRE flame cards + embers + smoke,
`late()` lights the town on a flash), the film mode hook in `city/js/play.js` (G.mode "film", SKY uFlash), notes in
`docs/RESEARCH-SHOWCASE.md`, `tools/pack-showcase.sh` (publish copy), `node tools/headless.js showcase <three pkg>`
(plays all shots, checks cameras are clear). Voice (ElevenLabs, soothing) and music are NOT done: DECISIONS says no sound
in pages, so add them in a video editor over a screen recording. Next pass: look at real frames first, then exposure and
colour per shot, much better fire (flipbook or raymarched volume), lightning like three's LightningStrike, depth of field
and motion blur, slower held shots cut to the voice, and maybe an offline Blender render for the post.

## Next
awaiting Sam: watch the 30-second town film (link in docs/ARTIFACTS.md) in Chrome, phone and desktop, and say which shots to change before the voice goes on. Also walk the home test page (rooms, stair, look, the story proposals above) and say what to change; then the home goes onto the main town and lab pages. Also open the V6 speed pages in Chrome (desktop and phone) and say what looks wrong, too dark, too foggy or too slow (and whether shadows ever jump when the hour changes). The Episode 1 thread is fixing the car (seat, see-through windshield, a real car shape) in vehicles.js and cast.js. Version 7, after that look:
tune the post chain from real screenshots; scanned CC0 textures (Poly Haven, ambientCG) into ASSESTS-MAX under textures/ and bundled
into the pages, which needs those hosts allowed for downloads here; screen-space AO (SAOPass) and depth of field (BokehPass) for the
cinematic cameras; better walk and idle animation for the crowd; the screens pass.

## Open
- The images are still in this repo's git history (about 1.4 GB). Rewriting history to drop them is Sam's call.
- ASSESTS-MAX's default branch on GitHub is still claude/project-thread-yynlj1 (same commit as main); Sam can set it to main in the repo's settings.
- The studio umbrella pointer was not moved for this push (the umbrella repo isn't reachable from Claude Duet).
- Missing art: approved sheets 19-36 (Collector, ledger, Mina/Nia/Sugi turnarounds, cockpit...), 77 keyframes,
  P5-P7 mood strips, CP03-CP09. Models from those are built from text and mood frames until the art arrives.
- Old images say SAM / 200 DEAD; the bible says KAGARI / 204 DEAD. Bible wins.
