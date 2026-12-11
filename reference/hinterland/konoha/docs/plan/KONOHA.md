# KONOHA — Region II of Hinterland (spec)

Konoha, the Hidden Leaf, is Hinterland's second big region after the driving world. It is a separate map you enter on foot: the whole village, the real cast doing their everyday things, the tailed beasts in their own valley, and a Model Lab that shows every model on a turntable with blueprint views.
It supersedes Phase 16 (Hinoki Village). Keep Hinoki's on-foot controller (16.2) if it is already built; nothing else from Phase 16 is needed.

Reference code lives in `reference/src/konoha/` and is plain three.js r128. Port it **by banner**: every builder and system has an id such as `KT3` or `KV9` in a comment banner. Grep the banner, read that block only, and port it to TypeScript. Never read `reference/demos/`, because those files are huge.

## KN.0 Names and licence
- Real names are used: Konoha, the Hokage, Ichiraku, Naruto and the cast, Kurama and the tailed beasts.
- This is fine for a private fan build. **A public release needs a licence from the rights holders (Shueisha / Studio Pierrot / VIZ).**
- If there is no licence, the fallback is the Hinoki originals from Phase 16 §NV.0. In that case only the names, faces and colour palettes change; every system stays as it is.

## KN.1 The look (rules for every model)
- **Shading.** Anime cel shading. Every mesh uses `MeshToonMaterial` with the shared 12-texel gradient `TK.grad`, vertex colours, and no tone mapping (`toneMapped = false`). Every mesh also gets a soft rim (`TK.rimPatch`).
- **Ink outline.** Every model gets an inverted-hull ink line (`TK.outline`).
  - Width is constant on screen up to 14 m away, then thins with distance.
  - Ink colour is a mix of a dark plum and the surface colour.
  - It uses averaged normals (the `onormal` attribute), so hard edges never split the line.
- **Shapes.** Use soft, real shapes from lofts, tubes, ellipsoids and rounded boxes. No raw boxes.
  - Clothing is layered: sleeves over arms, cuffs, collars, vests, sashes.
  - Colours are crisp per triangle, so seams stay sharp.
- **Faces.** Faces are a painted canvas decal on the front of the skull, with states: neutral, blink, happy, talk, fierce, jutsu.
  - Eyes have a big iris, a pupil, two highlights and a lash line.
  - Eye styles: pale (Byakugan), sharingan, rinnegan, rings, flat.
  - Marks: whiskers, fangs, swirls, diamond, tears, scar, 愛, wrinkles, beard, glasses, face paint.
- **Scatter.** Nothing is placed in rows: houses, trees, crates, lanterns and animals all use jitter and irregular gaps (Sam's rule).

## KN.2 Toon kit (KT0–KT3) → `src/game/art/toon/`
- **KT0 materials:** `toon.ts`, holding the gradient, the body (skinned) material, the flat material, the outline shader (skinned plus instanced) and the rim patch.
- **KT1 geometry:** `toonGeo.ts`, holding:
  - the `Acc` accumulator (position, normal, colour, skin index/weight, smoothed `onormal`; crisp colour functions)
  - `loft` (superellipse rings, caps, dense resample)
  - `tube` (parallel-transport frames)
  - `ellip`, `rbox` (welded) and `xf`
- **KT2 faces:** `faceTex.ts`, holding `faceTex(def, state)` and the `MARK` library. Each character caches its textures per state.
- **KT3 Char:** `char.ts`, the character builder.
  - **Skeleton:** 18 bones in an A-pose. Limbs use 2-bone blended weights, so elbows and knees bend smoothly.
  - **Body helpers:** torso, limb bands, hands, feet, head plus face decal, hair cap and spikes, headband, vest, collar, belt, pouch, holster, wraps, robe and props.
  - **Output of `finish()`:** one SkinnedMesh for the body, one for the ink outline and one for the face. That is 3 draw calls per character.
- **Budgets:**
  - character: 12–25k triangles
  - tailed beast: 20–60k (Kurama ≤ 80k)
  - house: 1.5–4k
  - landmark: ≤ 40k (Hokage Rock ≤ 120k)

## KN.3 Actions and jutsu (KA0–KA2) → `src/game/life/konoha/`
- **KA0:** about 45 procedural actions, each a function `(t) → bone targets + hip offset + face + fx + props`. Port `anim.js` as data.
  - Bone conventions are documented in its header (arm +x swings back, forearm −x bends the elbow, and so on).
- **KA1 driver:**
  - Bones ease toward their targets: `1 - exp(-dt·9)`, smooth and never springy.
  - It also handles sitting (seat height), sitting on the floor, lying down, the plank, spinning and growing.
  - Blinking is automatic every 3.7 s. Prop visibility follows the action.
- **KA2 FX:** cheap additive sprites and lines.
  - Effects: rasengan, chidori (regenerated lightning lines), fire, heal, palm, chakra motes, pipe smoke, shadow strip, tornado, sand, bugs, summon smoke, clones, kunai.
  - Each effect fades in and out with a `fade` value.

## KN.4 Cast and creatures (KC1–KC4, beasts)
104 models: 42 characters, 9 tailed beasts, 11 summons and animals, 7 landmarks, 35 homes, shops and props. See `docs/plan/KONOHA-ROSTER.md` for every id, with what they wear, their actions, jutsu and where they stand in the village. Builder files: `cast1.js` … `cast4.js`, `beasts.js`, `landmarks.js`, `town.js`. Each builder is registered with `TK.def(kind, id, meta, build)`.

## KN.5 Model Lab (KB0) → `src/ui/modelLab/`
- **Layout:** a registry list on the left (grouped, searchable, counted), a turntable stage, and a registration card on the right.
  - The card shows group, name, role, size, triangle count, palette swatches, action buttons, jutsu, and what the model does in the village.
- **Views:** ¾, front, side, back, top, **Blueprint** and **Line-up**.
  - **Blueprint** shows 4 orthographic viewports on a blue sheet, with a real-scale grid (25 cm, 1 m or 5 m) and a height dimension line.
  - **Line-up** places a whole group side by side for scale.
- **Time of day:** day, sunset, night.
- **Controls:** drag to orbit, pinch or scroll to zoom, arrow keys for the next file.

## KN.6 The village (KV0–KV18) → `src/game/world/konoha/`
- **KV1 layout:**
  - Gate in the south (z +205).
  - Main Street (12 m wide) runs north to the Hokage plaza (z −96), then the Hokage Building (z −122), then the Hokage Rock (z −205, 45 m high).
  - Four cross streets, four side streets, and a ring road at r 194 for Lee's and Gai's laps.
  - The red wall at r 210 has a south gate and an east gate.
  - The Valley of the Tailed Beasts is outside the east gate (380, 10), r 135.
  - `H(x,z)` gives terrain height: a flat floor, hills beyond r 222, the plateau above the Rock, and the flattened valley meadow.
- **KV2 colliders:** boxes and cylinders, each with a `top` you can stand on. Roofs, the wall and the Rock are walkable; a 24 m grid makes lookups fast.
- **KV3 bake:** merge the toon meshes per 64 m cell into one mesh plus one ink mesh.
- **KV5 ground:** vertex-coloured toon terrain, road ribbons, and the lathe wall with irregular crest discs.
- **KV6 trees:** instanced broadleaf and pine. Ink is drawn only within 60 m of the wall.
- **KV7 town:**
  - Landmark sites come from a fixed table.
  - Homes go along every street (facing it, with irregular gaps, 14 % skipped) and then a poisson-ish fill inside the blocks: about 270 homes, mixed round, block, wood and apartment types.
  - Lanterns, poles and clutter follow the roadsides.
- **KV8 people:**
  - Every character has a station (x, z, yaw, action) or a walk loop.
  - Companions stand beside their partners: Akamaru with Kiba, Pakkun with Kakashi.
  - Gamabunta sits on the training hill.
  - The beasts form a ring in the valley, with Kurama at the head.
  - Deer, cats on the wall, crows on roofs, sparrows.
- **KV9 player (Naruto):**
  - Speeds: walk 5.2, dash 13.
  - Jump 9.6, plus a double jump of 8.6, with gravity 24.
  - **Chakra climbing:** dash into anything taller than a step and you climb it (vy 9). This is how you get onto roofs and up the Rock.
  - Jutsu keys: 1 Rasengan, 2 Shadow Clones (three clones follow you for 14 s, with smoke puffs), 3 hand signs, 4 wave.
- **KV10 camera:** orbit with auto-follow after 2.2 s, smoothed at k 6 and 8.
- **KV11 talk:**
  - E opens a dialogue with 3 lines (`dialog.js`).
  - "Show me" buttons make that character perform up to 4 of their actions for 5 s.
  - A Shinobi journal tracks who you have met.
- **KV12 people update:** characters are culled beyond 130 m, and their ink beyond 50 m. Walkers follow their loops, and characters turn to face you while you talk.
- **KV13:** falling Konoha leaves (140 instanced) around the camera.
- **KV14:** lantern strings over Main Street that glow from sunset.
- **KV15 map:** tap a place to travel there.
- **KV16 captions:** place names in Japanese and English.
- **KV17 input:** WASD/arrows, Shift, Space, E, M, 1–4, drag and wheel. Touch gets a joystick plus Jump and Talk buttons.

## KN.7 Places (caption, Japanese, where)
The Great Gate あ・ん · Main Street 大通り · Ichiraku Ramen 一楽 · Market Street 商店街 · Hokage Building 火影室 · Hokage Rock 火影岩 · Ninja Academy 忍者学校 · Konoha Hospital 木ノ葉病院 · Hyuga Compound 日向 · Uchiha District うちは · Training Ground Three 第三演習場 · Cloud-Watching Hill 雲見の丘 · Valley of the Tailed Beasts 尾獣の谷 · Forest of Konoha 木ノ葉の森.

## KN.8 Tone
Cozy and slow. There is no combat, no timers and no fail states. Jutsu are a joy button, not a weapon. Everyone is kind to Naruto.
