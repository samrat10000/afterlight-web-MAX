# MODELS — sheets for every new or refined model
_Sheet format: **dims** W × H × D in metres (front faces −Z) · **tris** at LOD0 · **palette** (shade / mid / light) · **views** front / back / side / top · **LOD / collider / count**. "Builder" = working code in `reference/src/kit/` (view: `reference/demos/softlab.html`). "Spec" = no code yet: build it from the sheet with soft.js helpers, then add it to the lab list in the same task. All models obey SOFT §S.2._

## Part 1 — soft refits of existing models (task 8.2–8.4)
| Old | Change | Sheet |
|---|---|---|
| pine (`flora/pine.ts`) | replaced by N1 (open ground) and N4 (forests) | below |
| blossom / apple (`flora/blossom.ts`) | trunk kept; canopy → `cloudCrown({puffs 18, bend .85})`; flowers stay instanced on the crown | palette unchanged |
| rocks (`props/rocks.ts`) | replaced by N6 | below |
| crate, walls, posts, house, huts, bell pole, bridges | SOFT §S.4 recipes | dims unchanged |
| all vehicles | SOFT §S.5: V0 soft wheel, softMat, bevels ≥ .09 | dims unchanged |

## Part 2 — built (port the builder)

### V0 Soft wheel · builder `buildSoftWheel(r, w, rim)` (vehicles2.js)
Rounded tyre (lathe, edge radius 42% of width), tread = dark colour ripple ×22 around the circumference, soft rim disc + hub. Replaces `buildWheel` on every vehicle; same r/w per vehicle. ~1.4k tris.

### V1 Hako (kei mini-truck, NEW vehicle) · builder `buildHako(paint)` · 1.74 × 1.84 × 3.38 · 12.7k tris
- **Palette:** "Hako white" `#ECE7DA` (alt "Pale mint" `#A9C9B5`, "Persimmon" `#D9824A`), trim `#3B3C3C`, glass `#3E5862`→`#A4C2CB`, chrome bumper `#C3C5C2`.
- **Front:** tall flat cab-over face, big wraparound windscreen band, two round warm headlights low, orange indicators outside them, soft chrome bumper.
- **Back:** flat bed with three drop sides, tailgate, guard frame behind the cab; cargo visible (persimmon basket, folded green tarp).
- **Side:** short nose-less profile, cab is 40% of length, small wheels (r .30) at the extreme corners, mirrors on stalks.
- **Top:** a rounded cab roof square, open bed rectangle.
- **Feel row (FEEL §7):** max 16 m/s, accel 9, steer 1.9 rad/s, grip in at 4 m/s, light (bounces on cobbles), bed holds 4 crates / 6 flower buckets / 12 baskets. Collider: box 1.5 × 1.2 × 3.3 + 4 wheels.

### V2 Local train car (NEW) · builder `buildTrainCar(band)` · 2.7 × 3.9 × 16 · 2.5k tris
- **Palette:** cream `#E7E0CE`, one band (`#5E8F86` sea green; alt `#C9584A` brick, `#4E6C9C` blue), windows `#3B5560`→`#A8C3CA`, bogies `#2E2D2B`.
- **Front/back:** identical rounded cab ends, two round headlamps, big windscreen. **Side:** 8 window bays, band below the windows, two bogies. **Top:** rounded roof, pantograph at the centre.
- Runs on a rail spline at 12 m/s (slows to 4 at stations), never collides (it stops if you park on the rails; the driver waits, then toots). Collider: kinematic box.

### N1 Cloud pine · `buildCloudPine(seed, H 7.5)` · 7.6 × 9.0 × 5.4 · 10.9k tris
- **Palette:** foliage `#24402F` / `#3D6145` / `#7A9A5C`, bark `#4A3A31` / `#7A6152`.
- **Front/back/side:** a leaning, gently S-bent trunk with 4–6 short branches, each ending in a flat horizontal cloud pad (bonsai silhouette). **Top:** pads spiral around the trunk, no two overlapping fully.
- LOD1 = merge pads, blob detail 1; LOD2 = impostor. Collider: trunk capsule r .4. 4 seeds.

### N2 Sakura · `buildSakura(seed, H 6, season)` · 6.8 × 6.7 × 6.8 · 14k tris
- **Palette (spring):** `#D98AA2` / `#F2B8C8` / `#FFE7EE`; bark `#4B3536` / `#7C5D5A`. Summer/autumn/winter palettes in the builder.
- **All sides:** thick short trunk, 5 limbs arching out, a wide umbrella crown plus 5 lower drooping lobes; reads as one soft pink cloud. **Top:** near-circular. Petals fall (particles) in spring; fallen-petal decal ring under it.
- Collider: trunk capsule r .45. 4 seeds × 4 seasons.

### N3 Momiji maple · `buildMomiji(seed, H 4.5, season)` · 4.0 × 4.9 × 3.8 · 5.2k tris
- **Palette (autumn):** `#A8352A` / `#D9573B` / `#F2A65A`. Three flat stacked tiers, offset. Best placed by water and shrine steps; leaves fall in autumn.

### N4 Sugi cedar · `buildSugi(seed, H 16)` · 5.9 × 16.8 × 5.4 · 8k tris
- **Palette:** `#22392B` / `#35553C` / `#5F7F4E`, bark `#6A3F2C` / `#9A6748` (red-brown).
- Tall straight trunk, 6 rounded tiers narrowing upward (a soft green column). Shrine avenues (pairs 6 m apart), dense forests. Impostor beyond 140 m.

### N5 Bamboo clump · `buildBamboo(seed, n 9, H 9)` · 3.7 × 9.9 × 4.3 · 18.5k tris
- Culms `#6F8F4A` / `#9DB866` / `#C8D98F` with paler painted nodes; long leaf fans `#4E6E35` / `#7A9A4C` / `#B2C978`. Sways strongly (amp .18). Merge per clump; bamboo groves = 30+ clumps with a path through. Sound: hollow knocks in wind.

### N6 Mochi rocks · `buildMochiRocks(seed, size)` · 4.5 × 2.2 × 3.6 · 1.6k tris
- Stone `#6F6B63` / `#9C978C` / `#C7C1B3`, moss `#53693A` / `#7C9450` on tops. 1 big + 2 medium + 2 pebbles, half buried. Replaces every rock group. Collider: convex hull of the big one.

### N7 Ajisai (hydrangea) · `buildAjisai(seed, hue)` · 2.1 × 1.2 × 1.8 · 7.4k tris
- Bush `#355434` / `#55794A` / `#8CA866`; flower heads blue `#4E6BC2` / `#7F9BE6` / `#C4D2F8` (also pink, violet). Rows along wet roads and temple steps in early summer.

### N8 Mossling (original creature) · `buildMossling(seed)` · 0.66 × 0.60 × 0.66 · 1k tris
- Moss ball `#3F5A2F` / `#6E8D45` / `#A9C26E`, two sprout leaves `#9CC46A`, two dark oval eyes (no mouth). **Front:** eyes. **Back:** plain moss. **Top:** two leaves in a V. Hops (squash 0.85/stretch 1.1, smooth, no overshoot), leaves droop in rain. ACTIVITIES §A17.

### S1 Torii · `buildTorii(W 4.2, H 4.6)` · 6.2 × 5.4 × 0.6 · 4.5k tris
- Vermilion `#A8402C` / `#D2553A` / `#E98663`, black cap + feet `#262321` / `#3A3532`.
- **Front/back:** two slightly inward-leaning posts on black feet, the lower beam (nuki) through them, the curved top lintel (kasagi) lifting at the ends with a black cap, centre strut. **Side:** thin. **Top:** a long bar.
- Variants: ×0.6 path gate; ×2.8 sea gate (J21); a tunnel = rows every 4 m (J18; instanced, 2k gates). Collider: two post cylinders.

### S2 Tōrō stone lantern · `buildToro(H 1.9)` · 1.0 × 2.0 × 1.2 · 1.7k tris
- Stone `#7E786D` / `#A7A194` / `#CFC8B8` with a moss collar; warm firebox glow `#FFC879` (lamp registry: lights at blue hour). Hexagonal base, post, platform, firebox with two open windows, roof, jewel.

### S3 Hokora roadside shrine · `buildHokora()` · 1.4 × 1.6 × 1.1 · 2.5k tris
- Stone plinth, wooden body `#8A6446`, blue-grey tiled roof `#56606E` with lifted ends, rope with three white paper streamers, two offering cups. Sits at junctions; ACTIVITIES §A6.

### S4 Vending machine · `buildVending(hue)` · 1.0 × 1.85 × 0.84 · 5.5k tris
- Off-white body `#E9E6DE`, coloured header (blue `#5C86B8`, red `#C9584A`, green `#5B9E6E`), lit display with 18 cans, pickup slot. At night it is one of the brightest things on a road (emissive 0.9 → bloom); moths circle it in summer.

### S5 Utility pole · `buildPole(H 8.5)` · 1.7 × 8.5 × 0.4 · 1.7k tris
- Weathered wood `#6D5A49` / `#8E7A63`, crossarm, 3 insulators, a transformer can. Wires: catenary tubes between poles (sag 4% of span, r 1.2 cm, `#2D2B2A`), 30–40 m apart along roads. The single most "anime" prop: frame skies with it.

### S6 Fumikiri level crossing · `buildCrossing()` · 4.8 × 3.2 × 0.2 · 1.8k tris
- Dark pole, yellow-and-black X sign, twin red lamps that alternate at 1.2 Hz with a ding-ding (synth), striped barrier arm (`userData.arm` pivot: down 0°, up 85°, 2.2 s ease).

### S7 Jizō · `buildJizo(seed)` · 0.6 × 1.1 × 0.6 · 2.8k tris
- Stone body + head, calm closed eyes (two soft arcs), red bib `#C2463A`, red knitted cap with a rolled brim, round base stone. Placed in rows of 3–7 by paths, sometimes with pinwheels (spin in wind). Seasonal: snow cap in winter.

### S8 Chōchin string · `buildChochinString(span, n, sag, posts)` · 10 × 3.7 × 0.4 · 8k tris
- Paper lanterns cream `#F2E3C2`, red `#E86B4E`, gold `#F0B24F` on a dark rope between two posts. Lanterns swing slightly (sway). On at sunset+.

### S9 Yatai festival stall · `buildYatai()` · 2.8 × 2.7 × 1.8 · 6k tris
- Wooden cart, striped red/cream roof, 4 navy noren panels that sway, a steaming pot, bowls, a 3-lantern string. Steam particle above the pot. Variants: goldfish, masks, sweets (MODELS P5).

### S10 Post box · `buildPostBox()` · 0.64 × 1.5 × 0.64 · 1.8k tris
- Round red `#C23D30` pillar with a domed cap and a dark slot, dark base. J7, J17, J23 deliveries.

### S11 Bus shelter · `buildBusShelter()` · 3.8 × 2.6 × 1.7 · 3.3k tris
- Wooden frame and back wall, sea-green tin roof (soft ripples painted), bench, round blue stop sign, a lost umbrella. Every region's bus stop (W.3).

### S12 Minka farmhouse · `buildMinka(seed)` · 7.7 × 5.7 × 6.7 · 5k tris
- Plaster `#E6DECB` with timber posts `#8A6446`, blue-grey hip roof `#56606E` with lifted eaves and tile rows painted, engawa porch, three warm shōji windows, potted plants. Goes on `flattenPad`. Variants: thatch roof `#9C8455` (spec: same shell, straw colour, thicker), two-storey (stack).

### S13 Lantern jelly (original) · `buildLanternJelly(seed, hue, y)` · 0.9 × 1.5 × 0.9 · 1.5k tris
- Translucent glowing bell `#FFD9A0` (also `#C9E4FF`, `#FFC2D6`) with 6 ribbon tails; drifts up 0.3 m/s, bobs, gathers over water and cloud seas at night. Fly-through chime (J24).

### S14 Cloud whale (original) · `buildCloudWhale(seed, L 22)` · 11 × 7.3 × 29 (with flukes) · 47k tris LOD0
- Cloud `#B9C5D6` / `#E3EAF1` / `#FFFFFF`, tinted by TOD (sunset warm belly, night silver). Body of 40 rings of puffs along a spine: big round head, long taper; swept flukes, pectoral fins, small calm eyes.
- Swims along slow splines at 6 m/s with a gentle body wave; dives into and surfaces from the cloud sea. LOD1 at 150 m (blob detail 1, ~8k), LOD2 = 3 big blobs. Never collides; its wake is a soft thermal.

## Part 3 — spec only (build from the sheet in the named task)
### B — buildings
- **B1 Rural station** (12.4): 14 m platform (soft concrete `#BDB6A8`), wooden shelter with bench, station-name board (Marcellus), timetable, a vending machine, 2 planters. Front: open platform edge with yellow tactile strip painted. Top: long rectangle.
- **B2 Ryokan inn** (14.7, J22): 3 storeys timber `#6E4C36` with plaster panels, balconies with railings, warm windows (lots), gas lamps outside, snow on every ledge, steam vent. 12 × 11 × 9 m. River-facing.
- **B3 Shrine hall (honden)** (14.3, J18): 9 × 7 × 8 m, vermilion posts, white walls, curved cypress-bark roof `#5A4636` (soft thick shell), bell rope + offering box in front, stone steps with lanterns either side.
- **B4 Five-storey pagoda** (wonder piece, 14.x/J25 west): 6 m base → 32 m tall, 5 roofs shrinking, finial spire; roofs are the minka roof shell scaled; vermilion + white.
- **B5 Taikobashi drum bridge**: 12 m span, high arc, vermilion rails; deck is one soft ramp with painted planks (S.4).
- **B6 School by the sea** (J17): 2-storey 30 × 10 m, white plaster, big windows, a clock, a pool, sakura row.
- **B7 Tea factory + chai stall** (J16): long corrugated shed with chimneys; tin-roof stall with stools, kettle steam.

### F — fauna and spirits
- **F1 Egret / heron**: white soft body, long neck S-curve, lifts off slowly when you come within 25 m.
- **F2 Sika deer**: 1.5 m long, warm brown with white spots, bows its head; beach deer in J21.
- **F3 Snow monkey**: grey-brown fur blob body, pink face, sits in pools with eyes closed, snow on head.
- **F4 Stone fox (kitsune statue)**: 1.2 m on a plinth, a red bib, a key or jewel in its mouth; head turns slowly only when you're not looking.
- **F5 Red dragonfly / firefly / cicada**: particle sprites with soft wings (no models beyond 4 tris).
- **F6 Cat**: loafs on walls; tail flicks; follows you a few metres in towns (J18, J20).
- **F7 Taiko float (dashi)**: 3 × 4 × 5 m wheeled float, lanterns, drummers (simple people models), pulled by a rope crowd.
- **F8 Crane** (winter): tall white bird with black neck and red crown, dances in pairs in snow fields.

### W — wonders
- **W1 The Walking Island** (J23): a giant tortoise, shell 300 m × 220 m, head 40 m. Body = soft blob chain, legs = huge rcyl pillars with blob feet, skin `#6E7F6A` / `#93A38A`, shell plates painted (no gaps) `#7E6E52`. Shell top is its own small streamed sub-region (terraces, village, grove). It walks along a spline at 4 m/s; each step is a 2.5 s slow ease; the shell sways ±0.4°.
- **W2 The Old One** (forest): 60 m tree, trunk 8 m wide, root arches you drive through, crown = 4 cloudCrowns.
- **W3 Lantern Ridge** (valley): 13 lantern posts along the ridge (existing Overlook lantern ×13).
- **W4 Ice Cathedral** (pass): frozen fall wall 50 m, translucent blue soft shell + glow at dusk.
- **W5 Sea Arch** (coast), **W6 Oasis tower** (salt), **W7 Stair of Giants** (gorge), **W8 Water Stair** (river): shapes as described in REGIONS; all soft.

### T — terrain pieces
- **T1 Tea hedges**: rows of `cloudCrown` hedges (rx 0.6 × length) following contours, paths between.
- **T2 Rice paddy**: terraces = flattened steps in height(), each step a water plane (reflective) with soft earth levees (0.4 m wide, rounded) and seedling rows (instanced tufts).
- **T3 Snow corridor walls**: 3 m snow walls along the J22 road (height bump + snow colour + soft noise).
- **T4 Shrine steps**: stone stair = one soft ramp with painted treads and rbox nosing every 0.35 m.

### P — small props
- **P1 Shishi-odoshi** (bamboo water clapper): a tipping bamboo tube, "tok" every 8 s. Gardens, onsen.
- **P2 Fūrin** wind chime: glass bell + paper strip; hangs on the rack (A7).
- **P3 Koinobori** carp streamers on a pole (spring), flap in wind.
- **P4 Scarecrow** (J19 festival): cross frame, straw hat, clothes; 20 variants by colour.
- **P5 Festival stall variants**: goldfish tank, mask wall, cotton candy.
- **P6 Snow lantern (yukidōrō)**: soft white snow lantern, candle glow (J22).
- **P7 Signpost**: wooden post with 2–3 arrow boards, place names in Marcellus (W.3).
- **P8 Stamp stand**: small wooden desk with a box, ink pad and stamp (A2).
- **P9 Fishing jetty kit**: planks (soft), bollards, a rod stand (A5).
