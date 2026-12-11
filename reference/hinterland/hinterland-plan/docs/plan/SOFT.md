# SOFT — the cozy look (fixes the faceted, line-banded models)
_Read the section your task names. The working helpers are in `reference/src/kit/soft.js` (port to `src/game/art/soft.ts`)._

## S.0 What causes the "layers of lines" (found in the code)
| Symptom on screen | Cause | Where |
|---|---|---|
| Every tree, rock and roof shows hard triangles | `VC()` creates materials with `flatShading: true` (43 call sites) | `src/game/art/kit.ts` → `VC` |
| Colour jumps triangle to triangle | `paintFaces()` paints one colour per face | kit.ts → `paintFaces`, used everywhere |
| Pines look like stacked lampshades (horizontal bands) | pine = 7 open cones, each its own ring of facets | `world/flora/pine.ts` |
| Crates, bridge decks, steps, slats = rows of hard lines | each plank is a separate box with a gap | `buildCrate`, gorge bridge, plank bridge, huts |
| Cliffs show vertical streaks | 2–4 m terrain grid stretched over steep slopes + per-vertex colour thresholds | `Terrain.tsx`, region `groundAt()` |
| Sky and fog show faint rings | 8-bit gradient banding, no dither | Sky shader, fog, post |
| Thin dark lines on surfaces in sun | shadow acne at grazing light; `normalBias 0.5` too large on small props gives light leaks | `environment/Sky.tsx` shadow settings |

## S.1 The soft kit (task 8.1)
Port `soft.js` to `src/game/art/soft.ts` as-is (r169: `mergeVertices` from BufferGeometryUtils may replace `weld`; keep `weld` if it's simpler).
- `VC()` default becomes `flatShading: false`. Add `VCflat()` for the rare thing that should stay faceted (none planned).
- New: `weld`, `rbox`, `rcyl`, `pill`, `blob`, `cloudCrown`, `bendNormals`, `paintSmooth`, `tone3`, `softMat`, `softSolid`, `sway`.
- `paintFaces` stays for back-compat but every soft task replaces its calls with `paintSmooth` (colour per vertex: gradients, no facets).
- `softMat` = MeshStandardMaterial + two shader patches: **wrap light** (uWrap .45: the shadow side keeps a warm fill) and **sky rim** (fresnel, uRim colour set per time of day, strength .22). Hook `SOFT.rim` and `SOFT.time` into Sky.tsx's time-of-day update (rim = horizon colour × 1.1).
- Foliage uses `sway(amp)` (vertex wind, shared `SOFT.time`). Grass keeps its own shader.
- Merge rule still holds (ART §4): build once per seed, `bakeStatic` / `instanced`. softMat is cached by options, so materials merge.

## S.2 The cozy test (every soft task must pass it)
1. No edge sharper than a 2 cm bevel at 1 m scale (`rbox` r ≥ 4% of the smallest side).
2. Planks, slats, steps, tiles: **max 3 visible seams per surface**; seams are colour dips painted by `paintSmooth`, never gaps between boxes.
3. Foliage = `cloudCrown` volumes: lumpy silhouette, one big soft shading form inside. Never stacked cones.
4. Rocks = `blob(detail 3, amp .15–.25)`, scaled y .6–.7, half buried, moss painted on `n.y > .55`.
5. Three tones per material (shade/mid/light) via `tone3`; saturation ≤ 55% (ART §2.7).
6. At 20 m, squint: you should see shapes and light, not triangles or lines.

## S.3 Trees and plants (task 8.2)
| Old | New | Notes |
|---|---|---|
| `buildPine` (cone tiers) | **N1 cloud pine** for open slopes + **N4 sugi** for dense forest | pine forests in Kettle/Forest/Pass use N4 (tall soft columns); ridge and lone trees use N1 |
| `buildBlossom` / apple | keep the branching trunk, swap canopy to `cloudCrown` (puffs 18, bend .85) | flowers stay as instanced discs on the crown surface |
| rocks.ts | **N6 mochi rocks** | 3 sizes × 4 seeds, instanced; keep the 1 big + 2 medium + pebbles rule |
| bushes | `cloudCrown` small (rx .9) | ajisai (N7) along wet roads in Act III |
Impostors (ART §4 LOD) are rendered from the soft trees, so far forests stay soft too (task 9.3).

## S.4 Props (task 8.3)
- **Crate:** `rbox` body + 2 painted seams per side + soft corner battens (rbox r .015). Keep the collider box.
- **Dry-stone wall:** one welded strip mesh per segment, stones = colour cells painted on it with a soft dark mortar line (`paintSmooth`, smoothstep edges), top course = row of `blob` stones. No individual boxes.
- **Posts + rope:** `rcyl` posts, rope tube radius 2.5 cm with 8 radial segments.
- **Plank bridge / bridge decks / hut decks:** one `rbox` deck, planks painted (3 seams max per metre), edge beams rbox. The gorge bridge steps become a smooth ramp with painted treads.
- **Houses + huts:** walls `rbox` (r .06), roofs = one welded shell with lifted eaves (see `buildMinka` roof), tile rows painted as a soft ripple (`sin(y·14)`), windows inset 3 cm with warm glow.
- **Bell poles, prayer flags, campfire stones, lanterns:** `rcyl`, `blob`, softMat.

## S.5 Vehicles (task 8.4)
Keep every vehicle's design and dimensions (they're good). Only:
- Replace `buildWheel`'s 22 tread boxes with `buildSoftWheel` (vehicles2.js): rounded tyre, tread as a colour ripple.
- Any `VC()` part on a vehicle → `softMat()`; extrude bevels: `bevelSize/Thickness ≥ .09`, `bevelSegments 5`.
- Racks/rails → `pill`; boxes → `rbox`. Glass stays a transparent material, but frames get r .03.
- Mule crates: crate soft pass (S.4) applies.

## S.6 Terrain + light (task 8.5)
- **Normals:** compute terrain normals from `height()` with central differences at 0.5 m (not from the mesh), so the coarse grid doesn't facet the light.
- **Colour:** `groundAt()` thresholds (grass/rock/dirt/snow) become `smoothstep` blends over 0.15 of slope or 6 m of height. No hard colour boundaries anywhere.
- **Cliffs:** in `patchGround`, where `normal.y < .6` add triplanar soft noise (2 octaves, scale 0.08 and 0.3) to colour (±8%) and a gentle normal wobble. This kills vertical streaks on stretched triangles.
- **Shadows:** `bias -0.0002`, `normalBias 0.02` per 1 m texel (scale with shadow-camera size), `radius 4` (PCFSoft). Add contact darkening under props via the existing AO, intensity 1.2.
- **Dither:** set `dithering: true` on softMat, terrain, water and the sky material; post: add a 1/255 blue-noise dither as the last effect. Kills sky/fog rings.
- **Grade (cozy):** shadows lift toward `#34405A` (blue-violet, not grey), highlights toward `#FFE6C4`, saturation .95, bloom intensity .45 threshold .8, vignette .24. Golden hour exposure 1.1.
- **Sky:** the painted look: add a soft "anime haze" band at the horizon (horizon colour + 15% white, 8° tall) and give cumulus a warm sunlit top / lilac underside (`clouds.ts` colours per TOD in SEASONS §2).

## S.7 Acceptance shots (screenshot these after 8.5)
Valley ridge at golden hour · Kettle orchard morning · Gorge bridge at noon (was the worst) · Forest at night · Mule with a full rack in the cloud band. Compare with docs/screens 02b, 09, 84, 96. No visible triangles or line stacks at normal camera distance.
