# FEEL — detail, suspension, natural scatter, calm pace
_sam, after playing the demos: "not like a rectangle block is just moving… even a rock comes, the suspension should move, the tyres should be seen moving… the same repetitive things in a line looks odd… it should be a relaxed session." These rules apply to every task from 8.7 on. Reference code: `reference/src/kit/feel.js` (banners BUMPS, ROCKS, SCATTER, VEHICLE; port numbers and order), `reference/src/kit/vehicles2.js` → buildHako "detail pass"._

## FL.0 The three rules
1. **Every vehicle is alive.** Wheels roll, steer, and ride up and down over what is under them; the body follows on soft springs.
2. **Nothing grows in rows.** Props are scattered in drifts and clumps with random spacing, size, yaw and tilt, and mixed species. Only things people build in rows (fences, poles, gates, lantern pairs, paddies) may be regular, and even those get jitter.
3. **Slow is the default.** The player never feels rushed; places that should be looked at cap the speed gently and give something to look at.

## FL.1 Suspension (task 8.8)
Per wheel, every frame:
- Sample ground height at the wheel's world position: terrain + `bumpAt(x, z)` (registered rocks, roots, rails, kerbs) + road grain (noise, amplitude 0.014 m, two octaves at 1.9 and 5.3 /m).
- Body target: height = mean of wheel contacts; pitch = atan2(front − rear, wheelbase); roll = atan2(right − left, track). Two-wheelers and walkers ignore ground roll (they lean instead).
- Add load transfer: pitch += clamp(accel × 0.0045, ±0.035) (squat on throttle, dive on brakes); roll −= clamp(yawRate × speed × 0.011, ±0.055) (lean out of turns).
- Body follows each target on a **critically damped spring** (stiffness: height 120, pitch 80, roll 80; damping 2√k). That is the CLAUDE.md "smooth, not springy" rule: it settles, never bounces.
- Never sink: body height ≥ target − 0.8 × travel.
- Wheel offset (visible travel) = contact height − body height at that wheel, clamped to ±travel (0.10 m cars, 0.06 m bikes, 0.14 m 4x4/tractor). Apply to the wheel pivot's local y.
- Spin = distance / radius; front pivots steer 0.45 × steer input.
- Idle shiver when stopped with the engine on: 0.0012 m at 47 Hz on the body only.
- Optional later: dust puffs from tyres on dirt, splash in puddles, a soft "thunk" sound when a wheel's offset changes faster than 0.6 m/s.

## FL.2 Things to feel
- Rocks: soft blobs (N6) scattered in clumps on verges; every rock within 4 m of a road registers a bump (radius 0.55 × size, height 0.42 × size).
- On the road itself: a few pebbles (size 0.10–0.24 m) per 100 m, never in a line; level-crossing rails (two rows of small bumps, r 0.16, h 0.045); bridge plank joints; tree roots on forest tracks; potholes on farm roads (negative bumps).
- Off road: everything (terrain noise) is felt. That's where the 4x4 and tractor shine.

## FL.3 Detail pass (task 8.9): what "every single thing" means for a vehicle
Chassis rails visible underneath, axles, wheel arches, mud flaps, grille slats, number plates front and back, tail lights + indicators, door seams and handles, rain gutters, side step, mirror stalks, wipers, exhaust pipe, fuel cap, aerial, rope hooks; and one personal object (a charm on the mirror, a basket in the bed). Glass shows the interior (seats, wheel, dash). Lamps glow at blue hour. The Hako in `vehicles2.js` is the worked example; VEHICLES.md G.0 is the full list for new rides.
Props get the same care: a bench has a cushion and a cup; a stall has a menu and a kettle; a shrine has an offering.

## FL.4 Natural scatter (task 8.7; `scatter()` in reference/src/kit/feel.js)
- **Placement:** clumped Poisson. Pick a seed point anywhere in the zone; then 60–70 % of the next points land within a spread radius (2–14 m by species) of the last seed; enforce a minimum distance (0.6–7 m). Reject points on roads and paths with a per-species margin.
- **Size:** s = min + (max − min) × r² × 1.4 (many small, few large). **Yaw:** random. **Tilt:** ±0.2 rad for rocks, 0 for trees.
- **Mix:** at least three kinds per drift where it makes sense (blue, violet and pink hydrangea; three rock shapes; two tree seeds per species).
- **Distance from roads:** random per item (e.g. 4.5 + r² × 16 m), never a constant offset.
- **Never:** `for (x = a; x < b; x += step)` for natural things. Search the codebase for those loops in 8.7 and replace them.

## FL.5 Calm pace
- Default vehicle top speed stays; **zones** ease the cap down (exponential, 1.5 /s): gate tunnels 5.5 m/s, festival and villages 4 m/s, viewpoints 3 m/s.
- Long repeated structures get **windows**: in J18 the gate tunnels open for 9 m every 64 m to show the valley; gate spacing 3.4 m (not 2.4).
- Every 300–500 m of road has one **stop**: a tea parasol, a shrine with an offering, an ema rack, a bench with a view, a vending machine. A one-line message the first time you pass, no prompt to press.
- Lanterns and posts: irregular spacing (34–64 m), never a metronome.
