# Hill country beyond the mountains: plan (NOT BUILT YET)

Sam (12-12): join the TREX_HILL map (github.com/samrat10000/TREX_HILL, src/game/terrain.ts, worldData.ts, presets.ts, world.tsx)
onto the AFTERLIGHT town beyond the west mountains, so driving past the mountains brings you there. It keeps its own seasons,
buildings and weather. Build it only as the player nears it, so the town's opening time and far view stay the same. Never lower
resolution. Shadows update only when the light changes. Keep the black-screen check (PROBE in city/js/play.js) working.

Status when handed off: design done and checked against the code; no hill-country code written. The cars (V-05 to V-16) are done.

## Measured
- Town terrain along the road row z = -70 (x: height): -600:0, -640:4, -680:16, -700:24, -760:35, -800:52, -880:107, -960:173, -1060:210, -1200:197.
- TREX terrain (local coords) is about 0 m near its east edge (lx 900 to 1100), range -6 to 73 m. Water plane at WATER_Y = -1.4.

## Design
- Region rect in town coords x -3264..-960, z -1152..1152 (2304 m = 18 chunks of 128 m = 48 far-mesh cells). Centre (-2112, 0); TREX local lx = x + 2112, lz = z.
- New `city/js/hills.js` (HILLS, set as TOWN.hills), plus copies of lab/js/hillkit.js and lab/js/overland.js in city/js; script tags after town.js, before play.js.
  It ports TREX rawHeight, rivers, flat places, fords, trails (CatmullRom) and nearestRoad/terrainHeight flattening, REGIONS, POIS, BIOMES palettes.
- town.js hooks (then copy to lab/js/town.js): terrain() ends with `if (T.hills) h = T.hills.terrain(x, z, h)` (bounding-box early out;
  blend w = smoothstep(0, 192, distance inside the rect)); groundAt skips a SURF plate that has `top` when y > plate + top;
  buildForest ok() skips the rect; the far mesh skips quads inside the rect (HILLS draws its own 48 m base mesh there instead).
- Road through the mountain along z = -70: town road at y 0 from x -600, cut with slope walls to an east portal near x -655
  (first x where terrain is 11 m over the road across the width), a flat tunnel (about 9 m wide, 7 m arch, sodium glow strips) to a west
  portal near x -1115 inside the rim, then a connector trail in TREX space from about (1000, -70) via (820, -60), (680, -40) to the
  Pinecrest trail at (550, 0); its heights clamped to at least 0.3. The cut runs 8 m into each portal; concrete portal blocks 8 m deep
  cover it. Tunnel road = a SURF plate with `top`, COL boxes on both walls. No lid needed: the mountain stays 10 m+ over the tube.
- Streaming (HILLS.step(focus) from the play.js frame loop): starts within about 700 m of the rect. A 16 m coarse mesh first (hides the
  48 m base), then TREX's 7x7 chunk plan, near n = 64 (2 m), far n = 16, built by a generator with about 4 ms a frame. Chunks get 4 m skirts;
  coarse sits 1.5 m low. Each chunk: terrain in biome colours; scatter (pine, broadleaf, palm, cactus, bush, rock from KIT) baked into
  one merged look-format mesh (color + aMat like town.js treeGeo); POIs baked (camps with tent, fire, chair, lantern, table, OVL caravan;
  towers, lighthouse, ferry and pier, outposts, A-frame, log cabin, bridge; the 10 "forgotten vehicles" as OVL cars); point lights dropped.
  Chunk groups go under the town root and set SHADOW.dirty when they change within about 150 m. KIT.lamps / glowSprites follow TOWN.U.uNight.
  Water: one WATER.build rect at WATER_Y, kind "lake".
- Seasons and weather: G.hillSeason (regional | summer | autumn | winter; regional = pass winter, ember autumn, rest summer) and
  G.hillWeather (clear | rain | storm | mist | snow), saved in localStorage, two new notebook rows. hw = smoothstep(-250, 150, signed
  distance into the rect) blends town weather into hill weather: rain/storm drive wetK, mist adds fog, snow recolours chunks and adds a
  snow particle module, storm flashes the hemi light.
- Grass tufts take biome colours there, skip roads and water. Map button "West, through the tunnel: the hill country"; placeAt names the region and POIs.
- Test: extend tools/headless.js city to drive through the tunnel, run frames until chunks build, check ground continuity, 0 errors, PROBE and SHADOW.
