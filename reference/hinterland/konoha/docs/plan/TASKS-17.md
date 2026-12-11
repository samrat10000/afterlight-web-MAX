---------------------------------------------------------------- PHASE 17 · KONOHA (Region II, on foot)
_Same rules as the rest of TASKS.md: one task per run, READ lists are complete, `docs/plan/KONOHA.md §KN.x` = grep the heading and read that section only. Port from `reference/src/konoha/*.js` **by banner** (KT/KA/KC/KB/KV ids). Never read `reference/demos/`. Every task: `npm run build` passes · one headless screenshot per feature into docs/screens/konoha-*.png (tools/play.mjs) · never touch git._
_NEEDS: nothing from Phase 16 except, if it exists, the on-foot controller (16.2). If 16.2 is not done, 17.6 builds it._

## [ ] 17.0 Install Konoha
GOAL: the repo knows Phase 17 and that Konoha is Region II.
READ: docs/plan/KONOHA.md §KN.0 · CLAUDE.md §1 and §4
DO: 1. Append this file's blocks to the end of docs/plan/TASKS.md, then delete TASKS-17.md. 2. CLAUDE.md §4: "Region II: Konoha (Phase 17, on foot, see KONOHA.md). Phase 16 Hinoki is superseded: skip its unchecked tasks except 16.2." 3. CLAUDE.md §1: "Konoha uses real Naruto names for a private build; a public release needs a licence (KONOHA §KN.0)."
DONE WHEN: a fresh session finds 17.1 as the next Konoha task.
OUT OF SCOPE: code.

## [ ] 17.1 Toon kit: materials, outline, geometry
GOAL: the cel-shaded look exists as a reusable kit.
READ: KONOHA §KN.1 §KN.2 · reference/src/konoha/toon.js → KT0, KT1 banners
DO: port to `src/game/art/toon/{toon.ts,toonGeo.ts}` (gradient, body/flat/outline materials incl. skinning + instancing, rim patch, Acc, loft, tube, ellip, rbox, xf, bendZ, mesh). A dev page `/dev/toon` showing a loft, a tube, a rounded box and a sphere, each with ink.
DONE WHEN: screenshot shows four inked cel-shaded shapes with crisp two-tone shading.

## [ ] 17.2 Faces + the character builder
GOAL: one character (Naruto) built by the kit, standing on the dev page.
READ: KONOHA §KN.2 · reference/src/konoha/toon.js → KT2, KT3 banners · reference/src/konoha/cast1.js → `defChar("naruto"`
DO: `faceTex.ts` (states + MARK library), `char.ts` (Char class, weights, finish → 3 skinned meshes sharing one skeleton), `cast/naruto.ts`.
KEEP: ≤ 25k tris, 3 draw calls.
DONE WHEN: front, back and face close-up screenshots match reference/screens/sheets/naruto.png and reference/screens/naruto-*.png in silhouette and colours.

## [ ] 17.3 Actions + jutsu FX
GOAL: every action and FX plays smoothly on Naruto.
READ: KONOHA §KN.3 · reference/src/konoha/anim.js (whole file; it is data)
DO: `src/game/life/konoha/{actions.ts,driveRig.ts,fx.ts}`. Dev page buttons for each action.
DONE WHEN: screenshots of walk, run, eat (sitting), rasengan, clones smoke, chidori (on a temp Sasuke stand-in = Naruto recoloured).

## [ ] 17.4 The cast (characters)
GOAL: every character in the roster.
READ: docs/plan/KONOHA-ROSTER.md · reference/src/konoha/cast1.js … cast4.js (one `defChar*("<id>"` block at a time)
DO: port in batches of 6 per run (this task repeats: tick it only when the roster's character list is complete). Keep meta (name, group, role, palette, actions, jutsu, does) in `src/game/life/konoha/roster.ts`.
DONE WHEN: a line-up screenshot per group (Team 7, Konoha 11, Teachers, Hokage, Ichiraku, Visitors, Clans, Villagers).

## [ ] 17.5 Tailed beasts, summons, animals
READ: docs/plan/KONOHA-ROSTER.md §Creatures · reference/src/konoha/beasts.js (one `TK.def("beast"|"animal", "<id>"` block at a time)
DO: port each creature with its `update(t, dt, action)`; `src/game/life/konoha/creatures/*.ts`.
DONE WHEN: line-up of the nine beasts and of the summons/animals; Kurama roar and bijuudama screenshots.

## [ ] 17.6 The Model Lab
GOAL: Sam can browse every model like the Harbour Garage.
READ: KONOHA §KN.5 · reference/src/konoha/app.js → KB0 banner (LAB part only)
DO: `src/ui/modelLab/` route reachable from the main menu ("Model Lab"): registry list + search, turntable, views incl. Blueprint (4 ortho viewports + metre grid + height line) and Line-up, card with actions, day/sunset/night.
DONE WHEN: screenshots of the lab on Naruto, a Blueprint sheet of Kurama, the Konoha 11 line-up.

## [ ] 17.7 Konoha region: ground, roads, wall, trees
READ: KONOHA §KN.6 "KV1" "KV5" "KV6" · reference/src/konoha/village.js → KV1, KV2, KV5, KV6 banners
DO: register region `konoha` (start at the gate facing north), `height.ts`, terrain + road ribbons, wall lathe + colliders, instanced forest (ink only near the wall). On-foot controller from 16.2 (or port KV9 now) + KV10 camera.
DONE WHEN: walk from the gate up Main Street to the plaza; screenshot from the gate and from above.

## [ ] 17.8 Landmarks
READ: docs/plan/KONOHA-ROSTER.md §Landmarks · reference/src/konoha/landmarks.js (one id at a time) · village.js → KV7 `SITES`
DO: Hokage Rock, Hokage Building, Great Gate, Ichiraku (seats + chef hooks), Academy, wall piece, 忍 lantern; placed by SITES with colliders (KV2).
DONE WHEN: shot 1 gate → Main Street → Hokage Building + Rock framed; shot 2 Ichiraku counter at sunset; shot 3 standing on the Fourth's head.

## [ ] 17.9 Homes, shops, clan places, street props
READ: docs/plan/KONOHA-ROSTER.md §Town · reference/src/konoha/town.js · village.js → KV3, KV7 banners
DO: seeded house types, shops, Hyuga/Uchiha gates, Naka shrine, training ground, poles/lanterns/clutter; lot generator (streets first, then block fill, never in rows); bake per 64 m cell.
DONE WHEN: aerial screenshot that reads like the reference aerial (round towers with coloured tiered roofs among flat-roof blocks); draw calls for the village ≤ 250.

## [ ] 17.10 People in their places + talking
READ: KONOHA §KN.6 "KV8" "KV11" "KV12" · reference/src/konoha/village.js → KV8, KV11, KV12 · reference/src/konoha/dialog.js
DO: stations + walk loops, companions, culling, talk dialog with lines and "Show me" action buttons, Shinobi journal.
DONE WHEN: screenshots: talking to Teuchi, Kakashi reading at the training ground, Lee running laps, Hinata "Show me Byakugan".

## [ ] 17.11 The Valley of the Tailed Beasts
READ: KONOHA §KN.6 "KV8" (beasts) · village.js → `beasts.forEach` block
DO: valley terrain flattening, east gate road, ring placement, updates within 700 m, beast talk lines (`BEAST_LINES`) when you stand near a paw.
DONE WHEN: wide shot of the nine at sunset; Kurama close-up.

## [ ] 17.12 Jutsu for the player, leaves, lanterns, map, captions
READ: KONOHA §KN.6 "KV9" "KV13"–"KV16" · village.js → those banners
DO: 1–4 jutsu (clones follow 14 s), falling leaves, lantern strings that glow from sunset, map travel, place captions.
DONE WHEN: shadow-clone screenshot, lantern-night Main Street, map overlay.

## [ ] 17.13 Polish + performance pass
DO: measure on the dev laptop at 1080p: ≥ 50 fps on Main Street at sunset; if not, lower character cull (130→90 m) and ink cull (50→35 m), merge more props, halve far forest. Touch controls check. Update STATUS.md with the Konoha summary.
DONE WHEN: perf numbers recorded; a 30 s capture of walking gate → Ichiraku → Hokage Rock top.
