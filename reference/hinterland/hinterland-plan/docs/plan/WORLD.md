# WORLD — bigger regions that feel like exploration
_Today a region is one terrain mesh of 640–2000 m (seg 320–512) with one Rapier heightfield and every prop built at load. That caps regions at ~0.5 km of real drivable land. This spec streams the world in chunks so a region can be 2–4 km across at the same frame rate._

## W.1 Sizes (UNLOCK in task 9.0)
| Region | Today (drivable radius) | New playable area | Notes |
|---|---|---|---|
| valley (J1, J5, J14) | 252 m | 2.4 × 2.4 km | old valley sits at the centre, unchanged coordinates |
| kettle (J2) | 300 m | 2.0 × 2.0 km | peak stays; foothill farms + a second, lower peak |
| gorge (J3) | 260 m | 3.0 × 1.2 km | a long canyon system, three branches |
| river (J4) | 280 m | 3.5 km of river | river runs through the region; banks are drivable |
| forest (J6) | 250 m | 2.4 × 2.4 km | old-growth, clearings, observatory hill |
| lake (J7) | 270 m | 3.0 × 3.0 km | 18 islands instead of 9 |
| pass (J8) | 240 m | 2.0 × 2.6 km | two valleys joined by the pass |
| sky (J9, J24) | 1100 m | 6 × 6 km of sky, 2 × 2 km ground | flight needs room |
| salt (J11) | 250 m | 4 × 4 km | emptiness is the point |
| coast (J12) | 250 m | 5 km of coast × 1 km | coast road with 7 coves |
| light (J13) | 250 m | 2.5 km of cliffs | |
| flowers (J15) | 620 m | 2.5 × 2.5 km | |
| New Act III regions | — | 2–3 km each | JOURNEYS2 |
| hinterland (J25) | — | 7 × 7 km continent | streamed, provinces |
Float precision: fine up to ~8 km from origin (sub-mm). No floating origin needed.

## W.2 Streaming architecture (tasks 9.1–9.4)
**Height stays the single source of truth.** Each region keeps its pure `height(x,z)`, `water()`, `groundAt()`. They must not touch three/React so a worker can import them.

**Chunks.** 128 m square chunks, keyed `cx,cz`. A `ChunkManager` (one file, `world/stream/chunks.ts`) keeps a ring around the camera:
| Ring (Chebyshev chunks) | Mesh res | Physics | Props | Grass |
|---|---|---|---|---|
| 0–1 (≤ 192 m) | 1 m (128²) | heightfield 64² | full + colliders | yes (existing ring) |
| 2–3 (≤ 448 m) | 2 m | none | full, no colliders | no |
| 4–7 (≤ 960 m) | 4 m | none | big props + tree impostors | no |
| 8–15 | 8 m | none | impostors only | no |
| beyond | **far mesh**: one 32 m mesh of the whole region, built once | none | wonder landmarks only | no |
- Quality presets scale the ring radii (Low ×0.5, Medium ×0.75, High ×1, Ultra ×1.4). Fog distance follows the outermost ring.
- **Skirts:** every chunk has a 3 m skirt down its edges; LOD neighbours never show cracks.
- **Morph:** vertices blend toward the coarser LOD over the last 20% of a ring (`uMorph` attribute) so changes never pop.
- **Worker:** `world/stream/chunkWorker.ts` builds positions, normals (central differences from height, S.6), colours and the physics height array; transfers buffers. Main thread only creates BufferGeometry. Budget: ≤ 2 chunk builds per frame, nearest first.
- **Physics:** the 3×3 chunks around the vehicle have Rapier heightfield colliders (64², 2 m). Created/removed as the vehicle crosses chunk lines, with 1 chunk of hysteresis. Never remove the chunk under any dynamic body (crates, cargo, mosslings).
- **Props:** a region declares *scatter rules* (`{model, density, slope, height, biomeMask, cluster}`); each chunk runs them with `rng(hash(region,cx,cz,rule))`. Results go into shared `InstancedMesh` pools per model (one draw call per model per LOD), allocated by the manager. Hand-placed set pieces (huts, bridges, shrines) live in a region list and load with their chunk.
- **Impostors:** at region load, render each tree model (soft, 4 seeds) from 8 angles into a 2048² atlas (256 px cells). Billboards use the atlas with the sun's current direction for shading (normal atlas, 2 colours). 
- **Far mesh + air:** the far mesh uses the same ground shader; aerial perspective = fog colour × (1 − exp(−d·k)) with height falloff, so mountains 3 km away go lilac-blue.
- **Saves and journeys:** the journey route spline, beats, campfires and postcard spots are region data, independent of chunks.
- **Budgets (High):** ≤ 350 draw calls, ≤ 2.5 M triangles, ≤ 25 chunk meshes resident, chunk build < 4 ms in the worker.

## W.3 Exploration design (every region must pass this)
**The three-sights rule.** From any drivable point you can see at least three things you want to visit: one **near** (< 150 m: a bench, shrine, odd rock, animal), one **mid** (< 600 m: a hamlet, waterfall, grove, bridge), one **far** (> 1 km: the region's wonder or a peak).
**Density.** A small find every 150–250 m · a *place* every ~600 m · 1–2 *wonders* per region visible from most of it.
**Per region:** 5 postcard spots (existing rule) + 3 shrines/benches with a camera moment + 1 hidden place (cave, ruin, secret grove) + 3 mosslings + 1 stamp stand + 2 travelers with errands.
**Paths.** The journey route = the main road. Add 2–4 secondary tracks and footpath-scale trails a vehicle can just fit. Roads lead to places; places are on hills or water so you see them first.
**Edges.** No invisible walls. Region edges are sea, high mountains, a cloud wall or deep forest. Past the playable area the ground gets rougher, fog thickens, and a soft steer turns you back after 120 m (no text). Wonders outside the edge (far peaks) are part of the far mesh.
**Getting around (Wander only).** Signposts at junctions name the places they lead to (Marcellus, ink on wood). Bus stops in each region are a calm cut to any found stop (no fast travel in journeys).
**The region sheet.** The Atlas gets a per-region hand-drawn map that inks in where you've driven (fog-of-war as ink). Found places get their names written in. It lives only in the Atlas/pause, never on the HUD (CLAUDE.md §1.10 still holds: no minimap).

## W.4 Building a big region (recipe for every Phase 10/14 task)
1. Height function: base shape (masks for valleys, ridges, water) + 3 noise octaves + carved route spline + flattened pads for every hand-placed place.
2. Biome mask function `biomeAt(x,z) → {meadow, forest, rock, sand, snow, paddy, …}` used by `groundAt` and scatter rules.
3. Places list: `{id, name, x, z, pad r, builder, beat?}`; wonders flagged `far: true`.
4. Scatter rules per biome (trees as groves with sapling edges, rocks 1+2+pebbles, flowers in drifts: ART §2/§5).
5. Route spline + secondary tracks (painted into groundAt as worn dirt + grass middle strip).
6. Check the three-sights rule with the dev free-cam from 10 random points (screenshot 3).
