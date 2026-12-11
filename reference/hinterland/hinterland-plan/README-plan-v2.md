# Hinterland plan v2 — how to use this zip

## 1. Unzip
Unzip into your project folder, the one that has `CLAUDE.md`, `src/` and `docs/` (in the GitHub repo that's `assests-main/hinterland-handoff/`). It only **adds** files:
- `docs/plan/` (14 files: the plan, the task queue, all the specs)
- `reference/src/kit/soft.js, nature2.js, japan.js, vehicles2.js, vehicles3.js, festival.js, feel.js` (working 3D model code)
- `reference/demos/softlab.html` (open it in your browser to turn every new model around)
- `reference/demos/garage.html, sakura.html, whales.html, gates.html, seasons.html, matsuri.html, ui-kit.html` (playable concept demos: double-click to open)

Nothing you already have is overwritten.

## 2. Paste this to your other Claude account (Claude Code), once
```
I unzipped plan v2 into the project. Read docs/plan/PLAN.md, then do TASK 8.0 from docs/plan/TASKS.md. After that, every time I say "next", do the first unchecked task in docs/plan/TASKS.md: read only the files its READ line names, build, screenshot, tick it, update STATUS.md, and report in the CLAUDE.md DONE format. Never touch git.
```
If you use `/loop` there, it will keep taking the next task by itself, one per tick (STATUS.md "How to work").

## 3. What's in the queue (97 tasks)
- **Phase 8 · The soft look** (10 tasks): removes the faceted triangles and line-stacks from every model, tree, rock and cliff. Do this first: it changes how every screenshot looks.
- **New in Phase 8 (your feedback):** 8.7 no rows (props in natural drifts), 8.8 real suspension (wheels ride over rocks and rails, body squats, dives and leans, softly), 8.9 a detail pass on every vehicle.
- **Phase 9 · Big worlds** (7): streaming terrain so regions can be 2–4 km.
- **Phase 10 · Grow the regions** (14): each existing journey's region gets 4–8× bigger, with a wonder, villages, secrets.
- **Phase 11 · Seasons and sky** (5): spring/summer/autumn/winter, sun showers, whale nights, aurora.
- **Phase 12 · Japan kit** (6): torii, lanterns, the Hako kei truck, the little train, mosslings, cloud whales.
- **Phase 13 · Activities** (10): stamps, onsen, fishing, shrines, cooking, kites, stars, sketching, hitchhikers.
- **Phase 14 · Act III** (10): nine new journeys from Tea Terraces to Whale Sky.
- **Phase 15 · Finale** (5): J25 Hinterland, one continent of every region, and the lantern festival.
- **Phase 16 · The garage** (9): 12 new realistic-but-cozy vehicles (kei van, round city car, postal scooter, 4x4, camper bus, bicycle, tractor, coffee van, fishing boat, three-wheeler, woody estate, sidecar bike), the old fleet refit, 8 more as specs.
- **Phase 17 · The UI kit** (8): compass, speed ring, garage strip, radio, stamps, photo mode v2, pocket map, bubbles, touch layout.
- **Phase 18 · Lantern Matsuri** (13): J26, a festival you walk through (new on-foot mode), cycle or drive to. 60 stalls, crowds in yukata, fairy lights, a hill temple with a walk-around stage, a bamboo park trail, bon-odori, fireworks, an original cast (a round helper robot, a cheeky kid and his family, a ninja performer troupe) and the festival UI.

Want the festival sooner? Move the Phase 18 block to just after Phase 9; it needs the soft look and big worlds, nothing else.

Want the new vehicles sooner? Move the Phase 16 block to just after Phase 8 in docs/plan/TASKS.md; it only needs the soft look first.

## 4. If something goes sideways
- If the other account says a task conflicts with a Locked decision, the plan has an UNLOCK task for it (8.0, 9.0); do those first.
- Want to change the order? Move the `## [ ]` blocks around in docs/plan/TASKS.md. The first unchecked one is always next.
