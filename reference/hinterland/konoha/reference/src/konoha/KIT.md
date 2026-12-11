# Konoha toon kit — how to add models (read this fully before writing code)

Folder: /tmp/claude-0/konoha  (plain browser JS, three.js r128 UMD globals, no modules, no imports)
Core files (READ-ONLY for you): toon.js (kit), anim.js (actions + jutsu FX), cast1.js (reference characters:
Naruto, Sasuke, Sakura, Kakashi — copy their style), lab.js (screenshot lineup).

## Registry
`TK.def(kind, id, meta, build)` — kind: "character" | "beast" | "animal" | "building" | "prop".
meta: { name, group, role (one friendly line), h (height m, characters), palette: [6 hex], actions: [ACT names],
        jutsu: [names], does: "what they do in the village (one line)", size: "w×d×h m" for buildings }
build() returns either
  * a character rig: `const k = new TK.Char({...}); ...; return k.finish();`
  * or `{ group: THREE.Group, update(t, dt, action) {...}, actions: ["idle", ...], tris }` for beasts/animals/buildings/props.

## Look rules (Sam's brief: "not blocks, not AI renders — the anime look, realistic detail")
* Anime cel shading only: every mesh goes through TK (vertex colours + toon + ink outline). Never MeshStandardMaterial.
* Real silhouettes: tapered, rounded forms (TK.loft, TK.tube, TK.ellip, TK.rbox with real radius). No raw BoxGeometry slabs.
* Colours: flat, saturated anime palettes like the references (orange/teal/terracotta roofs, cream walls, green vests).
* Detail where the eye goes (faces, hair, hands, roofs, signs), scatter irregularly, never in perfect repeated lines.

## Geometry kit (all sizes in metres, world/bind space; the character stands at origin facing +z, feet y=0)
* `TK.loft(rings, radial, {top, bot, dense, axis})` — stacked superellipse rings. ring = {c:[x,y,z], rx, rz, n(2 = ellipse, 3+ boxier)}.
  top/bot = dome height for the first/last ring (0 = flat cap, undefined = open). axis "z" stacks along z (rings in XY, rx/rz = x/y radii).
* `TK.tube(points, t => [halfWidth, halfThickness], radial, {seg, side:[x,y,z], capStart, capEnd})` — swept tube along a Catmull-Rom curve
  (hair locks, tails, horns, ropes, pipes, ribbons). `side` orients the width.
* `TK.ellip([x,y,z], rx, ry, rz, ws, hs)`, `TK.rbox(w,h,d,radius,seg)` (centred), `TK.xf(geo, pos, rot[x,y,z], scale)`, `TK.bendZ(geo,k)`.
* Any THREE geometry is fine (Cylinder, Cone, Lathe, Torus, Shape+Extrude) as long as it goes through the accumulator below.
* Static meshes: `TK.mesh([[geo, "#hex" | (centroidVec, normal) => "#hex"], ...], {ink:true})` → one merged THREE.Mesh with its ink outline child.
  Merge as much as you can per model (draw calls!). A colour function paints per-triangle (crisp seams).
* Glow (lanterns, eyes of beasts): `FX.sprite(FX.glowTex(), "#hex", size)` (additive sprite).
* Text/kanji on signs: draw on a canvas → `new THREE.CanvasTexture(c)` (set `.encoding = THREE.sRGBEncoding`) on a
  `new THREE.MeshToonMaterial({ map, gradientMap: TK.grad })` with `toneMapped = false`. Keep these few per model.

## Characters (TK.Char) — see cast1.js
`new TK.Char({ h, heads (5 kid, 6–6.3 teen, 7 adult), sex: "m"|"f", build (0 slim .. 1 heavy), skin, shoulders, hips, legs, arms, headScale })`
Fields: k.P = {H, R (head radius), headC, chin, shY, leg, shW, hipW, arm, elbow, wrist, thighY, knee, ankle}, k.armX, k.legX, k.skin.
Head space helper: `k.hp(x,y,z)` (units of R, origin head centre, z forward).
Body: `k.torso(col|fn, {puff, belly, bust})`, `k.neck(col)`, `k.limb(kind, side, t0, t1, col, puff, {cuff, flare})`, `k.arms([[t0,t1,col,puff,opts],...])`,
`k.legs([...])`, `k.hands(skin, {glove})`, `k.feet("sandal"|"boot"|"geta"|"slipper", col)`.
Head: `k.head({ jaw, chin, wide, mask, maskY, face: FACE })` → painted face decal. FACE = { eye: { iris, irisLight, irisDark, w, h, x, y, fem (lashes), style:
"pale"|"sharingan"|"rinnegan"|"rings"|"flat"|"closed", hide: 1|-1 (cover one eye), rings (dark eye rings), veins }, brow: { col, t, tilt, thick, none },
mouth: "flat"|"smile"|"small"|"smirk", smile: "grin"|"smile", mouthY, blush, ink, marks: [TK.MARK.whiskers|fangs|swirls|diamond|tears|scarNose|ai|
lineUnderEyes|scarEye|wrinkles|stubble|beard(col)|glasses(col)|paint(col,"kankuro")] } (you may write your own mark fn(ctx, U, fx, fy)).
Hair: `k.hairCap(col, {s, front, side, back, puff, backPuff})`, `k.spike(base[x,y,z], tip[x,y,z], width, thickness, {bend, mid2, taper, endW, col})`
(head units), `k.spikeRing(...)`, `k.ponytail(from, pts, r, col)`. Long hair = many long tapered spikes with taper .5–.7 hanging down.
Gear: `k.headband({y, tilt, pitch, cloth, plate, tails, slash, r})`, `k.vest({col, under})` (Konoha flak vest), `k.collar(col,{h,r,flare})`,
`k.belt(col)`, `k.pouch(col,[x,y,z])`, `k.holster(side,col)`, `k.wraps(kind,side,t0,t1,col)` (bandages), `k.robe(col, y0, y1, {w0,w1,d0,d1})`
(skirts, robes, cloaks; follows the legs), `k.swirlDecal(c, r, col, bone, back)`.
Low-level: `k.add(geo, col|fn, boneIndex | weightFn)` with TK.BI.head / chest / spine / hips / handL ... or k.wTorso(), k.wArm(side), k.wLeg(side), k.wRobe().
Props in hands: `k.prop(name, boneName, g => { g.add(TK.mesh([...])); g.position...; })` — actions show props by name (book, chopsticks, bowl,
ladle, broom, flowers, brush, pipe, cup). Set `g.userData.always = true` for always-visible gear (gourd, sword, scroll).
Budget: 12–25k triangles per character. Check `node shoot.mjs` output.

## Actions (anim.js) available for meta.actions
idle walk run wave cheer talk handsign rasengan chidori fireball clones read heal punch kick sit eat meditate lie cook sweep bow throw crouch
stretch pushups shadow byakugan fang expand summon sand fan flowers dance sleep sharingan gentle mind bugs paint pipe drink headpat pose shout
(you cannot edit anim.js; if a character needs something else, pick the closest and say so in your report).

## Testing (mandatory — look at your screenshots and iterate until it looks good)
    OUT=lab_<you> EXTRA="<yourfile>.js" bash build-lab.sh           # builds lab_<you>.html + syntax check
    node shoot.mjs lab_<you>.html id1,id2,id3 "<you>/front=__lab.fit()" "<you>/back=__lab.fit(3.14)" "<you>/act=__lab.act('wave,run,eat');__lab.fit(.5)"
`__lab.fit(yaw, pitch, zoom)` frames everything; `__lab.set(yaw, dist, camY, targetX, targetY)` for close-ups (targetX = model x after layout,
find via `__lab.items`). Screenshots land in /tmp/claude-0/konoha/shots/<you>/; open them with the Read tool and judge them honestly
against the reference look. Iterate several times. The renderer is software (swiftshader) so each run takes ~20–60 s.
Never use pkill; never delete files you did not create.
