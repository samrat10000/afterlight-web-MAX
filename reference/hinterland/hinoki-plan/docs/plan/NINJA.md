# NINJA — Hinoki Village (a ninja village in the leaves, explored on foot)
_Spec for Phase 16. Read only the section your task names (`grep -n "## NV.4" docs/plan/NINJA.md`). Working code: `reference/src/kit/hinoki.js` (layout, height, every builder, people) and `reference/src/kit/hinoki-runtime.js` (controller, camera, talk, map, time of day). Port by banner id (HV0…HV11), keep the numbers. The playable reference is `reference/demos/hinoki-village.html`; open it in a browser, never read it._

## NV.0 What it is, and the name rule
A 720 × 720 m Wander region you explore **on foot**: a hidden ninja village under giant cedars. Five founders carved into a sandstone cliff, a round red Warden's Tower, Lantern Street, a ramen stand that never closes, flat rooftops made for running, a river you can walk on, an academy with a swing tree, an old training field, and a nine-tailed fox spirit asleep on a shrine hill. Ten villagers to meet, five mosslings to find. No timers, no fails, no combat (CLAUDE.md rules hold).

**Name rule (public launch).** Everything is original. Never ship: Naruto, Konoha / Hidden Leaf, Hokage, Ichiraku, Kurama / Kyūbi as a name, the leaf-swirl symbol, any real character's name, face, outfit combo or catchphrase. Allowed (public-domain or generic): ninjas, kunai, headbands with our own **pine crest**, a nine-tailed fox from Japanese folklore (kitsune), carved faces on a cliff, ramen, academies, walking on water, running up walls.

| Thing | Name in game |
|---|---|
| Village | **Hinoki Village** (檜里, "cypress village") |
| Leader | **the Warden** (Lady Fuyu) |
| Cliff | **Founders' Cliff** (five faces) |
| Ramen stand | **Tsukimi Ramen** (月見, "moon-viewing") |
| Fox spirit | **Kohaku** (amber), nine tails, amber + cream, red kitsune-mask markings |
| Forest | **the Cedar Deep** |
| River | **Moonlight River** |

## NV.1 Layout (x east, z south, metres; village floor y = 0)
```
                    z -230  ── plateau + cedars ──
   Founders' Cliff  z -132…-146 (46 m wall, faces at x -54,-27,0,27,54, y 27)
   Warden's Tower   (0,-100) r 14, h 16 (+ upper drum r 7, roof walkable)
   Academy (58,-58) + swing tree (36,-44)      Fox Shrine Hill (152,-112) peak 17 m
   Academy Lane z -40 (x -80…62)               torii avenue (138,-80)→(147,-103)
   Market Cross z 40 (x -112…98)  Tsukimi Ramen (-15,47) facing north
   Lantern Street x 0 (z 172 → -84)            Moonlight River x = 104 + 12 sin(.016z + .4), bridge at z 40
   Training field (-126,66) + pond (-146,96) r 13     South lane z 100
   Great Gate (0,160)  ── road south to the region edge ──
   Cedar Deep: ring r 150–350, densest west (x < -60)
```
Place list (captions, map, travel): `PLACES` in hinoki.js (12 places, radius each).

## NV.2 Height, ground, water (HV0)
Port `H()`, `waterAt()`, `PATHS`, `pathAt()` and `groundColor()` as `world/hinoki/height.ts` (pure, no three). Terrain: one 720 m mesh, 2.4 m grid (300²) is enough; normals are analytic (SOFT §S.6). Ground colours blend (never thresholds): grass three-tone, trodden ochre inside r 135, paved stone `#BFB298` / dirt `#A88A62` paths with a 2.2 m soft edge, sandstone on slopes (> .32), mossy shrine hill. Water: river ribbon at y −1.1 (26 m wide), pond at −0.7; both are **walkable** (NV.3 water-walk). Region size 720 m fits the non-streamed path (WORLD §W.1: `size` 720), so Phase 9 is not needed for this region.

## NV.3 On foot (the new controller)
New mode `foot` next to the vehicles. State is one flat object `{id:'foot', x,y,z, qx..qw, vx,vy,vz, mods:{run, wall, water}}` (PLAN §4), driven by the same intent `{throttle, steer, brake, action}` mapped as forward, strafe, run, jump.
| Value | Number |
|---|---|
| capsule | radius .38, height 1.7 |
| walk / run | 5.2 / 12.5 m/s, accel k 10 on ground, 2.6 in air |
| jump | 9.2 m/s, second jump in air 8.4 m/s, gravity 24 |
| step up / snap down | .55 m / .55 m |
| wall-run | while running into any wall: vy = max(vy, 9.5) → you run straight up walls, onto every roof |
| water-walk | ground = max(terrain, water level); a white ring ripples at the feet |
| region edge | soft clamp at r 352 |
In game: Rapier `KinematicCharacterController` (autostep .55, snap .55, max slope 60°, offset .02) on a capsule; wall contact = any horizontal collision this step; water = a fixed cuboid collider at water height in its own collision group that only the foot capsule hits.
**Camera (foot rig):** orbit target = player + 1.55 m; yaw/pitch/dist lerp with k 6 (`1-exp(-6dt)`), target lerp k 9 (y k 5); pitch −.25…1.2; dist 3.5…22 (wheel), default 7.5; auto-follow behind the walking direction after 2.2 s without drag (k .9); pull in before walls (8 samples), never below terrain + .6. Same smoothing family as the chase camera, never springy.
**Animation:** walk swing, ninja run above 6 m/s (arms swept back −1.25, body lean .5), air pose, scarf tail flutters with speed. Numbers in `animPerson`.

## NV.4 Arriving and leaving
You drive in. The road from the region's south edge ends at the **gate lot** (0, 190). Stop there and press the action key: the vehicle parks, you step out (calm 0.6 s fade), the camera swaps to the foot rig. At the lot, action again → back in the vehicle. The Hako (V1) may also drive Lantern Street and Market Cross at ≤ 6 m/s (bells on the noren ring as you pass). Atlas: Hinoki appears on sheet 2 "The road east" as a Wander place (unlocked from the start of Act III, or by the side journey NV.9).

## NV.5 Models (port the builder; sheets below are for review)
| Id | Builder | Dims (W × H × D m) | Notes · collider |
|---|---|---|---|
| HV1 Townhouse | `buildTownhouse(seed,w,d,h,kind)` | 8–12.5 × 5–14 × 8–12.5 | stucco box or round "drum", flat walkable roof deck, roof band (terracotta / teal / moss), windows per floor (40% lit), striped awning + door on the street side, water tank on legs (70%), stair hut (45%), laundry line, potted plants. Box collider w+.6 × d+.6, tank cylinder, hut box. ~6–10k tris. Palettes: plaster `#E2D4B8`, ochre `#D9AE73`, peach `#E0B096`, sand `#CDBB9C`. |
| HV2 Warden's Tower | `buildTower()` | Ø 28 × 22 | red drum `#B44E34` with two cream bands, 54 windows, roof rim + balcony rail, upper drum + roof, crest disc with 檜 (canvas texture), stone steps. Cylinders r 15.2 (top 17.9) and r 7.6 (top 22.3). |
| HV3 Founder face | `buildFace(style,seed)` ×1.75 | 19 × 23 × 13 each | sandstone `#8A7358 / #B59B78 / #DCC6A2`, vertical weathering streaks, moss on upward faces. Five styles: spiky crown, wide travel hat, long hair + headband, topknot elder with beard, swept fringe. Placed at x −54,−27,0,27,54, y 27, z −142. Cylinder r 8.6 (top y 38) so you can stand on each head. |
| HV4 Great Gate | `buildGate()` | 23 × 16 × 3.4 | two 14 m red posts, curved tiled roof beam, two open door leaves, plaque 檜 里 both sides. |
| HV5 Tsukimi Ramen | `buildRamen()` | 10 × 5 × 6 | kitchen, counter, 5 stools, bowls, two stock pots with steam, four noren panels らーめん that sway, 月見 sign, two big red chōchin with glow. Colliders: kitchen, counter (top 1.22), roof (walkable). |
| HV6 Training field | `buildTraining()` | 30 × 3 × 20 | three posts with rope rings, three straw dummies, two targets with kunai, dark memorial stone with carved lines, flowers at its foot. |
| HV7 Academy + swing tree | `buildAcademy()`, `buildSwingTree()` | 29 × 10.6 × 14 | two-storey plaster school, tiled roof, 学 crest; big broadleaf with a rope swing that sways. |
| HV8 Arch bridge | `buildBridge(32, 4.6, 2.2)` | 32 × 3.5 × 4.6 | wood deck, red rails + posts, stone piers; 16 stepped box colliders follow the arch. |
| HV9 Giant cedar / broadleaf | `buildGiantTree(seed,H)`, `buildBroadleaf(seed,H)` | 18 × 28–38 × 18 / 7 × 7–10 × 7 | low-poly for instancing (~9k / 4k tris), flared roots, 4 crown tiers. 3 + 2 seeds, instanced, impostors far (task 9.3 if done). Trunk cylinder r 1.5. |
| HV10 Villager | `buildPerson(look)` / `animPerson()` | .5 × 1.5–1.8 × .3 | merged body + 4 jointed limbs (one material, vertex colour); hair styles spiky, bun, long, bob, cap, hat; headband with pine crest plate, scarf with tail, vest, sword, book. ~4k tris. |
| HV11 Kohaku | `buildFox()` ×1.8 | 13 × 15 × 18 | sitting kitsune, amber `#B8652A / #E08E45 / #F6C383`, cream ruff + tail tips, red mask marks, glowing eyes that open when you're within 34 m, head follows you (±.7 rad), nine tails of 7 puff segments fanned like a halo behind her, each curling outward and swaying; nine blue foxfire wisps circle the hill at r 16 (brighter at night). Cylinder r 7. |
Kit reuse from plan v2: S1 torii, S2 tōrō (Lantern Street pairs every 18 m), S3 hokora, S4 vending, S7 jizō, S8 chōchin strings (across streets), S9 yatai (market), S10 post box, S11 bus shelter, S12 minka (shrine hall), N2 sakura, N4 sugi (shrine avenue), N5 bamboo, N6 mochi rocks, N8 mossling.

## NV.6 People and talking
Ten villagers (`PEOPLE` in hinoki.js; positions, looks, three lines each). Roof people stand on whatever is under them (groundAt).
| Who | Role | Where | Idle |
|---|---|---|---|
| Genzo | ramen master | behind the counter | stirs the pot |
| Mei | his daughter | end of the counter | — |
| Ren | loudest Academy student | training posts | punches the post |
| Sora | quiet swordsman | roof of the tall house (26,-14), h 14 | still |
| Hana | herbalist + medic | herb stall, Market Cross | — |
| Kaito | sensei, always late | riverbank by the bridge | reads |
| Lady Fuyu | the Warden | Warden's Tower roof | — |
| Teacher Nao | academy teacher | academy door | — |
| Old Kazu | keeper of the memorial stone | training field | — |
| Kohaku | fox spirit | Fox Shrine Hill | wakes, watches |
**Talk:** within 3.4 m (fox 16 m, 14 m vertical) a prompt chip appears; action opens the dialog card; lines type at 42 chars/s; action skips typing, then advances; walking away > 6 m closes it. First talk marks the person met (save `hinoki.met` in `hinoki.world.v2` → `world.v2.hinoki.met`). People within 6 m turn to face you (k 3). **Wanderers:** 18 villagers walk between points on the paths at 1.5 m/s, pause 2–8 s. Deterministic: seeded rng, ids `hinoki.walker.N`.

## NV.7 UI components (new, reusable across the game)
All in the game's language: Marcellus for names, Jost for text, paper `#F1E9D6` at 86% with blur, ink `#2C2823`, vermilion `#B8402E` for small caps labels, round chips, no HUD map, no markers (CLAUDE.md §1.10).
1. **Place chip** (top-left): small caps region name + current place.
2. **Place caption**: big Marcellus name + one line, fades in/out over 5.2 s when you enter a place's radius. Reuse for every region.
3. **Time chip**: shows the light state; tap cycles Golden hour → Lantern night → Morning → Midday (blend k 1.6/s).
4. **Talk prompt chip** + **dialog card** (name, small-caps role, typed text, "continue" hint).
5. **Villagers page** in the Journal: met people show name + role; unmet show "Someone · Somewhere near <place>"; mosslings x of 5.
6. **Map sheet** (region sheet, WORLD §W.3): painted hillshade, paths, roofs, place names, red arrow for you; tap a place → calm black cut travel. If task 9.5 is done, use its ink-reveal instead.
7. **Toasts** for met / found.
8. **Touch:** left joystick (r 46 px), right buttons Talk / Run (toggle) / Jump; drag on the right half to look.

## NV.8 Life, light and sound
Falling leaves (260 instanced, around you), noren sway, swing sway, ramen steam, foxfire wisps, cloud drift, villagers walking. Lantern night: tōrō, chōchin and windows glow (emissive × glow of the light state), Lantern Street becomes the brightest line in the region. Sound (use the game's audio bus): cicadas + wind in cedars by day, crows at golden hour, wind chimes on rooftops, a far bell at the shrine, ramen sizzle + chatter near the stand, river hush, a low warm hum near Kohaku.

## NV.9 Side journey: "The Village in the Leaves"
Calm, no fails. Drive the Hako with 4 crates of kelp from the gate road. Beats: arrive at the gate at golden hour (caption) → park, step out → deliver the kelp to Genzo (he asks you to find his regulars) → meet any 6 villagers (the Journal ticks) → Ren dares you to run up the Warden's Tower (wall-run tutorial) → Lady Fuyu on the roof sends you to the hill → night falls as you climb the torii avenue → Kohaku wakes, speaks, and her nine tails light the village one street at a time. Ending postcard: the fox's view over the lantern-lit village with the five faces behind. Reward: a pine-crest headband for the photo mode and Hinoki on the Atlas.

## NV.10 Budgets and acceptance shots
High: ≤ 250 draw calls (bake static props per material, instance trees), ≤ 3 M tris, 60 fps. The reference demo reaches about 60 draw calls by baking. Shots (docs/screens/hinoki-*.png): gate looking up Lantern Street (golden) · the five faces from the tower plaza (midday) · Tsukimi Ramen counter (golden) · rooftops mid wall-run · Kohaku awake at lantern night · training field + pond (morning) · from the top of the cliff over the village (golden).

## NV.11 Detail pass (the "lived-in" rules; applies to every region, not just Hinoki)
**Scatter rule: never a line.** Anything placed in numbers uses Poisson-ish spacing + clump noise (`n2(x*.08, z*.08)`), random yaw, scale ±25% and tint ±8%. Lines only where people build lines: street lamps, lantern strings, torii avenues, fences. Trees in towns come in clumps of 1–3, never rows. (Sam's note: identical bushes in a row look unprofessional.)
| Id | Builder (hinoki.js) | What it adds |
|---|---|---|
| HV1+ | `weatherWall`, window block in `buildTownhouse` | damp darker wall base (1.1 m), rain streaks under the roof line, repaired patches; stone plinth; drainpipe (70%); every window gets a timber frame with a cross bar and a sill; street side adds open shutters (28%), flower boxes (27%) or a bamboo blind (10%) |
| HV12 | `buildBarrel`, `buildCrateStack`, `buildPots`, `buildBench`, `buildUmbrellaStand`, `buildWagasa`, `buildBucket`, `buildKanban` | doorstep life: 2–5 things per house at random offsets, door kept clear; loose clumps of benches/barrels around each plaza |
| HV13 | `buildCat` | cats asleep on 35% of roofs and steps (four coats) |
| HV14 | `buildNobori`, door chōchin in `buildDetails` | shop banners with kanji (団子 茶屋 薬 本屋 魚 宿 甘味 団扇) that flutter; warm paper lantern at 45% of doors |
| HV15 | `grassClump`, `flowerGeo`, `pebbleGeo`, `buildGroundTiles` | grass clumps (7 curved blades, up-normals), wildflowers, pebbles in 40 m instanced tiles, shown within 95 m; per-instance tint |
| HV16 | `buildLife`, `stepDetails` | swallows circling, butterflies by day near you, koi in the pond, dragonflies over the river |
| HV17 | `flagstoneTex`, `dirtTex`, `buildStreets` | irregular flagstone streets and rutted dirt lanes as soft-edged ribbons over the terrain (texture tiles every 4 m) |
| HV10+ | `buildPerson` | faces: brows, eye highlights, nose, ears, mouth |
Budget after the pass in the demo: ~650 draw calls / 4 M tris at the gate view (shadow pass included). In game, LOD the clutter (hide < 1 m props beyond 60 m) and use 9.3 impostors for trees.
