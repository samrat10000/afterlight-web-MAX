# Log (newest first, one line each: date · agent · what)

- 2026-12-12 · Claude · Episode 1 page republished with Part 1's voices and effects built in (EP_AUDIO=1 build, 13 _v2 takes + 10 effects as MP3, all non-silent, levels checked, nobody has listened); Part 2 wired into episode/index.html (sets2.js, part2.js, len 60), tools/episode-check.js takes a part number (`node tools/episode-check.js <three pkg> 2`): 0 errors, 60 s plays through, 12 sounds start; not yet seen in a browser
- 2026-12-12 · Claude (Duet) · three branches (episode, overland and hill plan, showcase) merged into claude/project-thread-7j0jmd with main; all headless checks pass; one-page hand-off in docs/HANDOFF.md
- 2026-12-12 · Claude (Duet) · 30-second town film (showcase/): 8 shots, lightning, fire, storm, rift, title; research notes; film mode in play.js; published
- 2026-12-12 · Claude (Duet) · handed off: hill country stopped at the design stage (docs/HILL-COUNTRY-PLAN.md), no hill code written
- 2026-12-12 · Claude (Duet) · TREX_HILL analysed; its Hill Kit page published as is; all 11 cars + caravan in the lab as V-05 to V-16 (hillkit.js + overland.js), renamed, clear glass, interiors, lamps; headless 0 errors
- 2026-12-12 · Claude (Duet) · Episode sound (Part 1 voices and effects, Add sound button), hatchback opening hatch, Part 2 garage, inserts and shots written but not wired in; hand-off in docs/HANDOFF-EPISODE.md
- 2026-12-12 · Claude (Duet) · P1_S06 restaged as two shots that read (worker changes the channel in full view, Kagari takes the keys); Part 1 59.5 s; page republished
- 2026-12-12 · Claude (Duet) · Episode 1 Part 1 polish: real street across the window, focus blur, per-shot grade, handheld camera, passing cars, CRT detail, acting beats; page republished
- 2026-12-12 · Claude (Duet) · home: windows and glass doors clear from inside (upstairs plaster lining removed, cupboards/towels/shoji off the glass, balcony door framed); 8 play views incl. first person, high, room corner; headless window and view checks; home test page republished
- 2026-12-12 · Claude (Duet) · Kagari's room made cosy as Sam asked: open to the roof, big roof window over the futon, glass wall to the garden, andon, blankets, books; eave slab over the ground floor cut to a ring; home test page updated; headless sky check added
- 2026-12-12 · Claude (Duet) · Kagari and Mina's home: walk-in two-storey Japanese house (genkan, living room, Kagari's room, kitchen, stair, Mina's room with skylight and balcony), on the map, 3 lab models (124); test page published, main pages not yet
- 2026-12-12 · Claude (Duet) · black town fixed: the sky shader fed to PMREM wrote linear into an RGBE target; lit-surface probe added; pages republished
- 2026-12-12 · Claude (Duet) · Hatchback rebuilt (panels, hollow cabin, clear glass, doors, interior, pop-up lenses and beams), driver seated inside with hands on the wheel; lab, town and Episode 1 republished
- 2026-12-12 · Claude (Duet) · Version 6 speed pass: town shadow kept until the light moves, out-of-view people skipped, surface noise baked to a texture (lab and town); pre-built town ruled out on size
- 2026-12-12 · Claude (Duet) · Episode 1 player in episode/ and Part 1 (P1_S01 to P1_S08: laundromat, CRT news, archive crossing, match cut, keys, the hatchback in the rain), shots.json copied in, headless shot check, published as AFTERLIGHT Episode 1
- 2026-12-12 · Claude (Duet) · Version 6 realism pass: research file, shared post.js (height fog, MSAA/FXAA, halation, shafts, wet streaks, lens rain, graded film look, auto drop to Lighter), walk-in garage and bathhouse, waiters board the train, street life, Node headless test harness
- 2026-12-12 · Claude (Duet) · ASSESTS-MAX added back as the assets/ submodule (tracks main), so the art sits at the same paths and studio's --recursive clone still pulls it
- 2026-12-12 · Claude (Duet) · images moved out: assets/ (673 PNG/JPG + README, 1.4 GB) now lives in github.com/samrat10000/ASSESTS-MAX, same layout; removed here with a normal commit, history not rewritten
- 2026-12-11 · Claude (Duet) · Version 5: the station hall dressed (departure board, ticket machines, fare chart, seats, clock, posters) with station staff and people waiting on both platforms; pushed to main, then stopped as Sam asked
- 2026-12-11 · Claude (Duet) · Version 4: four new crowd kinds (lab 121 models, the town crowd now in nine outfits); the corner shop is a walk-in interior with a clerk at the till
- 2026-12-11 · Claude (Duet) · Version 3: lab now 117 models (12 named places from town.js); five of the cast walk the town and show on the map; about 1,300 small things added at wall feet and kerbs (town.js buildSmall); town.js split so places, crossings, portals and track can be built alone.
- 2026-12-11 · Claude (Duet) · Version 2: lab now 105 models (every town building, street piece and town car, made by town.js itself via TOWN.piece / TOWN.car); town widened to 1.2 km with the west houses and the yards, four level crossings, 20 town cars, far tiles culled by distance.
- 2026-12-11 · Claude (Duet) · Version 1: town set built in city/ (walk or drive as any cast member, trains, crossings, traffic, crowd, time of day, rain, rift, paper map); lab screens redone as pinned prints, dot labels removed from all on-screen text, Maps link added.

- 2026-12-11 · Claude (Duet) · Hinterland + Konoha work added as reference/hinterland/ (Sam asked).
- 2026-12-11 · Claude (Duet) · repo created under the studio umbrella; lab, bible, build plan, docs moved in.
- 2026-12-11 · Claude (Duet) · UI kit + model lab built and published (51 models, 19 screens).
- 2026-12-11 · Claude (Duet) · analysis + build plan written from the bible, the art folder and the Hinterland/Konoha code.
