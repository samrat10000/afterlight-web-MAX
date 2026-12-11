# VEHICLES — the garage (V3–V14 built, V15–V22 spec)
_Format as MODELS.md: dims W × H × D m (front faces −Z) · tris LOD0 · palette · front / back / side / top · feel row. Builders live in `reference/src/kit/vehicles3.js` (one `/* ============ Vn` banner each). The user's viewer: `reference/demos/softlab.html` (lab, every view) and `reference/demos/garage.html` (drive them). Never read the demos._

## G.0 The look: realistic, but cozy
Real proportions and real parts, finished soft. Every vehicle passes all ten:
1. **Real dimensions** from the class it is based on (listed per sheet). Wheels at real wheelbase and track.
2. **Side-profile body** (`sideBody(outline, width, bevel)`): one extruded outline with **real wheel arches** cut in (`arch()`), bevel 6–14 cm, creased normals (smooth flow, crisp folds), never flat-shaded.
3. **See-through glass** (`cabin()`): tinted glass volume + roof + A/B/C pillars, and an **interior behind it** (seats, dash, steering wheel). This one thing is most of the realism.
4. **Panel seams** as thin dark lines (doors, hood), door handles, mirrors, wipers.
5. **Lamps with bezels** (`headlamp`, `rectLamp`): glow material, scaled by the light preset; tail lamps red.
6. **Number plates** (`plate()`): canvas texture, yellow for kei class, white otherwise. Text is a short fun ID.
7. **Lived-in cargo**: one or two props that tell a story (kite, curtains, thermos, oranges, canoe).
8. **Paint**: soft, ≤ 55% saturation, one accent; two-tone via a second body piece or a band, not a texture.
9. **Animated**: wheels spin and steer, two-wheelers lean, idle life (`userData.anim`: exhaust puffs, bobbing, lamps sway).
10. **Draw calls**: on port, merge static parts by material (`bakeStatic`) → ≤ 8 draw calls per vehicle; wheels stay separate (they spin).

## G.1 The runtime contract (all vehicles, old and new)
`model.userData` = `{ wheels: [{pivot, spin, r, steer}], lean, anim(dt, t, v), feel: {max, accel, steerRate, wb, tr}, water? }`.
Per frame: `spin.rotation.x -= speed*dt/r` · steering wheels `pivot.rotation.y = steer*0.45` · `lean`: body roll = steer × lean × min(1, speed/8) × 0.32, eased 5/s · `anim` always runs (parked too). Feel row → `tuning.ts`. Camera distance = 2.8 + 1.25 × length, height = 1.2 + 0.75 × height (smooth, never springy).

## G.2 Built sheets (port the builder)

### V3 Mame · kei van · `buildMame(col, roof)` · 1.80 × 2.34 (with rack) × 3.57 · 20k tris
Class: Suzuki Every / Honda Acty van. wb 2.43, tr 1.30, tyre r .28.
- **Palette:** "Rain blue" `#9DBCC6` (alts "Hako white" `#ECE7DA`, "Moss" `#8FA58A`), roof cream `#EFE9DC`, trim `#3A3B3B`.
- **Front:** flat cab-over face, square lamps + orange corner indicators, slim grille, yellow kei plate "88-12", dark bumper.
- **Back:** tall square tailgate, vertical red lamps, plate.
- **Side:** all-glass greenhouse with 3 B-pillars, sliding-door seams + handle, mirror on the door, curtains in the back windows.
- **Top:** 3-bar roof rack, a crate and a folded red kite.
- **Feel:** max 15 · accel 8 · steer 1.9 · light, boxy, sways a touch in wind. Seats 2 + 2.

### V4 Pebble · round city car · `buildPebble(col, roof)` · 1.51 × 1.39 × 3.16 · 19k tris
Class: Subaru 360 / Fiat 500. wb 1.84, tyre r .26.
- **Palette:** "Butter" `#E7C873` (alts "Sakura" `#E9B7B7`, "Sea glass" `#A9CFC6`), roof cream `#F2ECDD`, chrome bumpers.
- **Front:** egg nose, two big round eyes with chrome rings, round badge, yellow plate. **Back:** same egg, small round red lamps. **Side:** one smooth curve, suicide-door seams, tiny mirrors. **Top:** canvas sunroof strip.
- **Feel:** max 17 · accel 9 · steer 2.1 · the nimblest car; bounces on cobbles.

### V5 Cub · postal scooter · `buildCub(col, shield)` · 0.81 × 1.13 × 1.98 · 8k tris
Class: Honda Super Cub (postal). wb 1.2, spoked wheels r .30. **Leans.**
- **Palette:** "Post red" `#C85A4A`, leg shield cream `#EFE9DC`, seat brown.
- **Front:** leg shield, round lamp in a red nacelle, front basket. **Back:** red mail box on the rack, tail lamp, "50cc" plate. **Side:** step-through tube frame, red fenders. **Top:** bars, seat, box.
- **Feel:** max 13 · accel 7 · steer 2.4 · delivers letters (A-activity hook: mail round).

### V6 Ridge · short 4x4 · `buildRidge(col, roof)` · 1.96 × 2.48 × 4.32 · 26k tris
Class: Land Cruiser FJ40. wb 2.29, tr 1.42, tyre r .40.
- **Palette:** "Moss" `#6E8466` (alts "Sky" `#8FB3C4`, "Sand" `#CDB58C`), hard top cream `#ECE5D4`.
- **Front:** vertical chrome grille bars, round lamps wide apart, chrome bumper. **Back:** spare wheel on the door, square lamps. **Side:** flared arches, flat windscreen, snorkel, door seams. **Top:** roof rack, red jerry can, 4-lamp light bar.
- **Feel:** max 16 · accel 8.5 · steer 1.6 · climbs steeper than any other ground vehicle (slope grip 1.3).

### V7 Nest · camper bus · `buildNest(col, cream, popped)` · 2.06 × 2.72 (pop top) × 4.82 · 21k tris
Class: VW T2 split. wb 2.40, tyre r .34.
- **Palette:** "Clay" `#CF8B67` (alts "Teal" `#7FA9A1`, "Mustard" `#D9B45A`) under cream `#F1EBDD`, canvas `#D8BE96`.
- **Front:** split windscreen, round badge, V-face, round lamps + indicators, chrome bumper. **Back:** engine lid, tall lamps. **Side:** belt band, many windows, curtains, rolled awning. **Top:** pop-top tent up (toggle `popped`).
- **Feel:** max 14 · accel 6.5 · steer 1.5 · leans in corners, camp anywhere (A-activity: camp + cook).

### V8 Mamachari · town bicycle · `buildMamachari(col)` · 0.65 × 1.16 × 1.92 · 8k tris
Class: Japanese city bike. wb 1.1, spoked r .33. **Leans.**
- **Palette:** "Mint" `#9CC3B0`, chrome, brown saddle. Basket of greens + a leek, bell, dynamo lamp, chain guard, rear rack.
- **Feel:** max 7 · accel 3.5 · steer 2.6 · the only vehicle that fits shrine paths and alleys.

### V9 Tilly · tractor + hay trailer · `buildTilly(col, withTrailer)` · 1.78 × 2.42 × 4.95 · 23k tris
Class: compact Kubota. wb 1.55, front r .32, rear r .58.
- **Palette:** "Persimmon" `#E07B39`, wheels cream `#E9D9B4`, hay `#C9A85E`→`#E6CF8E`.
- **Front:** narrow hood, grille, small lamps. **Back:** hitch + wooden trailer with 3 round bales. **Side:** huge rear fenders, roll bar, exhaust stack that puffs (`anim`). **Top:** open seat, steering wheel.
- **Feel:** max 8 · accel 4 · steer 1.5 · trailer follows (hinge, not physics) — carries bales for the farm journeys.

### V10 Kissa · coffee van · `buildKissa(col, open)` · 3.12 (hatch open) × 2.61 × 4.58 · 23k tris
Class: Citroën H van. wb 2.50, tyre r .36.
- **Palette:** "Matcha milk" `#A8C8B4` (alt "Latte" `#E6D6BE`), counter wood, cream sign.
- **Front:** rounded snout, wide low grille, small round lamps. **Back:** flat doors. **Side:** ribbed panels, serving hatch lifted as an awning with a string of warm bulbs, wooden counter with cups, chalk menu board. **Top:** roof sign.
- **Feel:** max 13 · accel 5.5 · steer 1.4 · parks and opens: a mobile café the travellers gather round (activity: brew + serve).

### V11 Kai · squid-lamp fishing boat · `buildKai(col, band)` · 2.20 × 4.60 × 7.22 · 9k tris
Class: small Japanese ika-tsuri boat. **Water vehicle** (`userData.water`), bobs and rolls (`anim`).
- **Palette:** hull "Harbour blue" `#3F6F86`, red band `#C7533F`, white gunwale, wooden deck.
- **Front:** raised bow. **Back:** flat transom. **Side:** fenders, fish boxes, white wheelhouse with dark windows. **Top:** mast + a line of 9 big bulbs: at night the sea round it glows (light preset glow × 1.3).
- **Feel:** max 9 · accel 2.5 · steer .7 · slow, heavy turns.

### V12 Midget · three-wheel truck · `buildMidget(col)` · 1.43 × 1.52 × 2.94 · 17k tris
Class: Daihatsu Midget. One front wheel (steers), two rear.
- **Palette:** "Tide teal" `#5E9C95`. Round cab with a big dark windscreen, one round lamp, open bed with 4 wooden crates of oranges.
- **Feel:** max 12 · accel 6 · steer 1.9 · tippy: body roll × 1.6 in turns (never flips).

### V13 Woody · estate · `buildWoody(col)` · 1.94 × 1.86 (canoe) × 5.55 · 20k tris
Class: Volvo 245 / Country Squire. wb 2.64, tyre r .32.
- **Palette:** cream `#EFE4CC`, wood panels `#9A6B45` with light trim, chrome. Canoe `#C8643E` on roof bars.
- **Front:** wide chrome grille, square lamps. **Back:** tall tailgate, long red lamps. **Side:** long glasshouse with 2 B-pillars, wood side panels. **Top:** roof bars + canoe.
- **Feel:** max 19 · accel 8 · steer 1.5 · smooth cruiser, the fastest new car; seats 5.

### V14 Tandem · motorbike + sidecar · `buildTandem(col, tub)` · 1.78 × 1.18 × 2.26 · 12k tris
Class: Ural. Bike wheels spoked, sidecar wheel on the right.
- **Palette:** "Olive" `#7C7A4E`, tub cream `#ECE3CC`, tartan blanket, picnic basket.
- **Feel:** max 15 · accel 7 · steer 1.8 · pulls a little to the right; **two seats: the multiplayer-ready co-op ride** (passenger in the tub).

## G.3 Spec only (build from the sheet; add to the lab list in the same task)
| ID | Name | Class / dims | Look | Feel / use |
|---|---|---|---|---|
| V15 | Rail Handcar | pump trolley 1.6 × 1.2 × 2.2 | wooden deck, see-saw pump bar animating up/down | runs on any rail line (J17), max 8 |
| V16 | Ropeway Gondola | cabin 2 × 2.4 × 2.4 on a cable | cream + red, round windows, swings on the cable | on-rails ride over valleys (J16, J22) |
| V17 | Balloon "Hotaru" | envelope r 7, basket 1.2 m | patchwork pastel envelope, wicker basket, burner glow | flight mode: rise/sink only, wind carries you (night festival) |
| V18 | Snow Kei | V3 Mame + chains, roof box, ski rack | snow on the roof (paintSmooth by n.y) | winter variant, grip on snow |
| V19 | Old Bus "Tanuki" | 2.3 × 3.0 × 9 rounded rural bus | two-tone cream/green, round front, roof luggage | J20 shuttle, AI route with stops |
| V20 | Delivery Trike | cargo tricycle 1.1 × 1.2 × 2.4 | wooden box with bread loaves | town journeys, alleys |
| V21 | Kei Fire Truck | V1 Hako + red, ladder, hose reel, bell | red `#C8463C`, chrome | festival parade, puts out lantern fires (gentle) |
| V22 | Paddle Steamer | river boat 4 × 6 × 16 | white decks, red paddle wheel turning, funnel steam | slow river journeys, carries cars |

Existing game vehicles (Mule, Rover, Sky Mule, Tortoise, The Loaf, Snowcat, Boat) get the SOFT §S.5 refit **plus G.0 points 3–6** (glass + interior, seams, lamps, plates) in task 16.7.
