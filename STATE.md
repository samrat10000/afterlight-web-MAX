# afterlight-web-MAX · STATE

Updated: 2026-12-11 (Claude, Duet)
Working now: nobody

## Status
- Phase 1 analysis + build plan: done (`docs/BUILD-PLAN.md`).
- Phase 2 UI kit + model lab: built (`lab/`), published (see `docs/ARTIFACTS.md`).
  117 models + 19 in-show screens. Version 3 added 12 named places (station, Lantern Crossing up and down, tunnel mouth,
  shrine, long stair, school, corner store, laundromat, Halcyon garage, bathhouse, pagoda), built from town.js's own
  PLACE / buildStation / buildShrine / buildStair / crossing / portal / layTrack. Version 2 added 33 town buildings, 17 street pieces and 4 town cars, built by
  city/js/town.js itself so lab and town always match). Version 1 (12-11): screens restyled as hand-made pinned prints with handwritten
  captions, no dot-separated labels anywhere on screen, Maps button and "Walk the town" link to the town set.
- Phase 3 town set: Version 3 (`city/`), published as "AFTERLIGHT town set". 1.2 km wide (town.js HALF = 600):
  the old core plus the west houses and the yards, four level crossings. lab/js/town.js is a copy of city/js/town.js. Pick a character, walk (WASD,
  Shift runs), E gets in the hatch and drives, M opens the paper map (click to go there), 1-5 cameras, T time of day.
  Two trains on a timetable, four level crossings with barriers, 20 town cars, 44 walkers plus five of the cast (Kagari, Mina, Kade, Nia, Sugi, never the one you play) who walk the town and show on the paper map, about 1,300 small things at wall feet, doorsteps and kerbs (weeds, pots, crates, buckets, umbrellas, menu boards, bags), rain and rift weather.
  Headless play test passes (boot, walk, drive, 60 s of rain at night, map jump, rift, low detail: 0 errors).
  NOT yet seen in a real browser (no WebGL here).
- Hinterland + Konoha work copied in as `reference/hinterland/` (reference only).
- assets/ holds Sam's images (pushed 12-11), see assets/README.md.

## Next
Version 4 (unless Sam says otherwise): the screens pass again, interiors you can walk into (station hall, corner store),
more crowd variety, and a look at anything Sam flags once the pages are seen in a real browser.

## Open
- The studio umbrella pointer was not moved for this push (the umbrella repo isn't reachable from Claude Duet).
- Missing art: approved sheets 19-36 (Collector, ledger, Mina/Nia/Sugi turnarounds, cockpit...), 77 keyframes,
  P5-P7 mood strips, CP03-CP09. Models from those are built from text and mood frames until the art arrives.
- Old images say SAM / 200 DEAD; the bible says KAGARI / 204 DEAD. Bible wins.
