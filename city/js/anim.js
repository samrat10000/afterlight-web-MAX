/* ============================================================
   AFTERLIGHT ACTIONS (AA0) — forked from the Konoha action set.
   Same bone axes: arm +x swings back, -x forward; armL +z out, armR -z out;
   forearm -x bends the elbow; thigh -x lifts forward; shin +x bends the knee; spine +x leans forward.
   An action is fn(t, rig) -> { bones, hipY, face, props, fx } and the rig eases toward it.
============================================================ */
const ACT = {}, ACT_INFO = {};
const base = (t, o = {}) => { const b = sn(t*1.6)*.02; return {
  spine: [b*.5, 0, 0], chest: [-b, 0, 0], neck: [0, 0, 0], head: [sn(t*.7)*.03, sn(t*.43)*.06, 0],
  upperArmL: [.04, 0, .1 + b], foreArmL: [-.22, 0, 0], handL: [0, 0, -.05], upperArmR: [.04, 0, -.1 - b], foreArmR: [-.22, 0, 0], handR: [0, 0, .05],
  thighL: [0, 0, .02], shinL: [.02, 0, 0], footL: [-.02, 0, 0], thighR: [0, 0, -.02], shinR: [.02, 0, 0], footR: [-.02, 0, 0], hips: [0, 0, 0] }; };
const pose = (t, over) => Object.assign(base(t), over);
ACT.idle = t => ({ bones: base(t), face: "neutral" });
ACT.walk = (t, r) => { const p = t*5.6, s = sn(p), c = cs(p); return { bones: pose(t, {
  thighL: [-s*.42, 0, .02], shinL: [Math.max(0, c)*.7 + .05, 0, 0], footL: [s*.15, 0, 0],
  thighR: [s*.42, 0, -.02], shinR: [Math.max(0, -c)*.7 + .05, 0, 0], footR: [-s*.15, 0, 0],
  upperArmL: [s*.38, 0, .1], foreArmL: [-.3 - Math.max(0, -s)*.3, 0, 0], upperArmR: [-s*.38, 0, -.1], foreArmR: [-.3 - Math.max(0, s)*.3, 0, 0],
  spine: [.04, -s*.06, 0], chest: [0, s*.1, 0], hips: [0, s*.08, 0], head: [0, -s*.05, 0] }), hipY: Math.abs(c)*.025 - .012, face: "neutral" }; };
const A = (id, label, fn, tags = "all") => { ACT[id] = fn; ACT_INFO[id] = { label, tags }; };
A("idle", "Idle", ACT.idle);
A("walk", "Walk", ACT.walk);
A("run", "Run (for the car)", (t, r) => { const p = t*9.5, s = sn(p), c = cs(p); return { bones: pose(t, { // a scared civilian run: arms pumping, not a ninja run
  thighL: [-s*.8 - .15, 0, .03], shinL: [Math.max(0, c)*1.3 + .15, 0, 0], footL: [s*.25, 0, 0],
  thighR: [s*.8 - .15, 0, -.03], shinR: [Math.max(0, -c)*1.3 + .15, 0, 0], footR: [-s*.25, 0, 0],
  upperArmL: [s*.75, 0, .2], foreArmL: [-1.3, 0, 0], upperArmR: [-s*.75, 0, -.2], foreArmR: [-1.3, 0, 0],
  spine: [.22, s*.05, 0], chest: [.05, -s*.1, 0], head: [-.08, 0, 0] }), hipY: Math.abs(c)*.05 - .05, face: "fear" }; });
A("talk", "Talk", t => ({ bones: pose(t, { upperArmR: [-.35 - sn(t*2.2)*.15, 0, -.2], foreArmR: [-1.1 + sn(t*3.1)*.25, 0, 0], handR: [0, 0, .4], head: [sn(t*1.8)*.05, sn(t*.9)*.12, 0] }), face: (t*3.3 % 1) < .5 ? "talk" : "neutral" }));
A("wave", "Wave", t => ({ bones: pose(t, { upperArmR: [-.25, 0, -2.4], foreArmR: [-.6 + sn(t*7)*.35, 0, 0], handR: [0, 0, sn(t*7)*.2], head: [-.05, -.1, .06] }), face: "happy" }));
A("point", "Point", t => ({ bones: pose(t, { upperArmR: [-1.45, 0, -.15], foreArmR: [-.05, 0, 0], handR: [0, 0, 0], spine: [.04, -.15, 0], head: [0, -.15, 0] }), face: "determined" }));
A("phone", "Phone (filming)", t => ({ bones: pose(t, { upperArmR: [-1.1, 0, .2], foreArmR: [-1.2, 0, 0], handR: [.2, 0, 0], upperArmL: [-1.05, 0, -.2], foreArmL: [-1.25, 0, 0], head: [.18, 0, 0] }), face: "neutral", props: { phone: 1 } }));
A("call", "Phone (call)", t => ({ bones: pose(t, { upperArmR: [-.6, 0, -.35], foreArmR: [-2.35, 0, 0], handR: [0, 0, .3], head: [.05, -.1, .12] }), face: (t*2.4 % 1) < .5 ? "talk" : "worried", props: { phone: 1 } }));
A("read", "Read the book", t => ({ bones: pose(t, { upperArmR: [-.5, 0, .12], foreArmR: [-1.6, 0, 0], handR: [.2, 0, 0], upperArmL: [-.5, 0, -.12], foreArmL: [-1.6, 0, 0], handL: [.2, 0, 0], head: [.3, 0, 0], neck: [.12, 0, 0] }), face: "neutral", props: { book: 1 } }));
A("bookglow", "Book wakes (amber)", t => ({ bones: pose(t, { upperArmR: [-.9, 0, .1], foreArmR: [-1.0, 0, 0], handR: [.2, 0, 0], upperArmL: [-.9, 0, -.1], foreArmL: [-1.0, 0, 0], head: [.15, 0, 0], spine: [-.06, 0, 0] }), face: "fear", props: { book: 1 }, fx: "amber" }));
A("carry", "Carry a crate", t => ({ bones: pose(t, { upperArmL: [-.75, 0, -.12], foreArmL: [-.75, 0, 0], upperArmR: [-.75, 0, .12], foreArmR: [-.75, 0, 0], spine: [-.05, 0, 0], thighL: [-sn(t*5)*.3, 0, .02], thighR: [sn(t*5)*.3, 0, -.02], shinL: [Math.max(0, cs(t*5))*.5, 0, 0], shinR: [Math.max(0, -cs(t*5))*.5, 0, 0] }), hipY: Math.abs(cs(t*5))*.015 - .01, face: "tired", props: { crate: 1 } }));
A("crouch", "Crouch (hide)", t => ({ bones: pose(t, { thighL: [-1.7, 0, .25], shinL: [2.2, 0, 0], footL: [-.4, 0, 0], thighR: [-1.2, 0, -.2], shinR: [2.4, 0, 0], footR: [-.6, 0, 0], spine: [.45, 0, 0], upperArmR: [-1.1, 0, .2], foreArmR: [-1.4, 0, 0], upperArmL: [-1.1, 0, -.2], foreArmL: [-1.4, 0, 0], head: [-.05, sn(t*1.3)*.3, 0] }), hipY: -.26, face: "fear" }));
A("brace", "Brace", t => ({ bones: pose(t, { upperArmL: [-1.3, 0, .1], foreArmL: [-1.4, 0, 0], upperArmR: [-1.3, 0, -.1], foreArmR: [-1.4, 0, 0], spine: [.25, 0, 0], head: [.25, 0, 0], thighL: [-.3, 0, .2], shinL: [.5, 0, 0], thighR: [.2, 0, -.2], shinR: [.4, 0, 0] }), hipY: -.06, face: "pain" }));
// drive: sat low in a bucket seat, legs out under the dash, both hands on the wheel (VEH.hatch measures its seat and wheel to this pose).
// Long legs straighten at the knee so the feet stay on the footwell floor (Haru, Kade)
const driveKnee = rig => Math.max(.22, Math.min(.6, .6 - (((rig && rig.P && rig.P.leg) || .54) - .54)*1.7));
A("drive", "Drive", (t, rig) => ({ bones: pose(t, { thighL: [-1.6, 0, .1], shinL: [driveKnee(rig), 0, 0], footL: [.45, 0, 0], thighR: [-1.6, 0, -.1], shinR: [driveKnee(rig), 0, 0], footR: [.45, 0, 0], upperArmL: [-.95, 0, -.14], foreArmL: [-.6, 0, 0], upperArmR: [-.95 + sn(t*1.4)*.03, 0, .14], foreArmR: [-.6, 0, 0], spine: [-.26, 0, 0], neck: [.1, 0, 0], head: [.14, 0, 0] }), sit: true, face: "determined" }));
A("reach", "Reach (glovebox)", t => ({ bones: pose(t, { upperArmR: [-1.25, 0, .15 + sn(t*2)*.05], foreArmR: [-.25, 0, 0], handR: [0, 0, .2], spine: [.35, .35, 0], thighL: [-.4, 0, .1], shinL: [.4, 0, 0], head: [.25, .3, 0] }), hipY: -.04, face: "worried" }));
A("sit", "Sit", ACT.sit = t => ({ bones: pose(t, { thighL: [-1.5, 0, .08], shinL: [1.45, 0, 0], footL: [.1, 0, 0], thighR: [-1.5, 0, -.08], shinR: [1.45, 0, 0], footR: [.1, 0, 0], upperArmL: [-.35, 0, .05], foreArmL: [-.9, 0, 0], upperArmR: [-.35, 0, -.05], foreArmR: [-.9, 0, 0], spine: [.05, 0, 0] }), sit: true, face: "neutral" }));
A("look", "Look back", t => ({ bones: pose(t, { spine: [0, .45, 0], chest: [0, .3, 0], neck: [0, .25, 0], head: [-.05, .45, 0], upperArmR: [.1, 0, -.15], upperArmL: [-.2, 0, .15] }), face: "worried" }));
A("scared", "Scared (back away)", t => ({ bones: pose(t, { upperArmL: [-.9, 0, .5], foreArmL: [-.6, 0, 0], handL: [0, 0, .6], upperArmR: [-.9, 0, -.5], foreArmR: [-.6, 0, 0], handR: [0, 0, -.6], spine: [-.2, 0, 0], head: [-.15, 0, 0], thighL: [.25 + sn(t*4)*.1, 0, .1], thighR: [-.2, 0, -.05], shinL: [.3, 0, 0] }), hipY: -.02, face: "fear" }));
A("myturn", "“My turn.”", t => ({ bones: pose(t, { upperArmR: [-.15, 0, -.35], foreArmR: [-.4, 0, 0], handR: [0, 0, .2], upperArmL: [-.2, 0, .32], foreArmL: [-.35, 0, 0], spine: [.08, 0, 0], neck: [.06, 0, 0], head: [.16, 0, 0], thighL: [-.12, 0, .1], thighR: [.08, 0, -.1] }), face: "amber", fx: "amber" }));
A("keys", "Keys (dangle)", t => ({ bones: pose(t, { upperArmR: [-1.15, 0, -.1], foreArmR: [-.85, 0, 0], handR: [0, 0, sn(t*3)*.1], head: [-.05, 0, 0] }), face: "smirk", props: { keys: 1 } }));
A("horn", "Lights and horn", t => ({ bones: pose(t, { thighL: [-1.4, 0, .1], shinL: [1.25, 0, 0], thighR: [-1.4, 0, -.1], shinR: [1.25, 0, 0], upperArmR: [-1.1, 0, .12], foreArmR: [-.9 - Math.max(0, sn(t*5))*.2, 0, 0], handR: [.4, 0, 0], upperArmL: [-.95, 0, -.15], foreArmL: [-.7, 0, 0], head: [0, -.2, 0] }), sit: true, face: "smirk" }));
A("flashlight", "Flashlight", t => ({ bones: pose(t, { upperArmR: [-1.35, sn(t*.9)*.2, -.1], foreArmR: [-.2, 0, 0], upperArmL: [-.2, 0, .1], spine: [.05, sn(t*.9)*.15, 0], head: [0, sn(t*.9)*.2, 0] }), face: "neutral", props: { flashlight: 1 }, fx: "beam" }));
A("clipboard", "Clipboard", t => ({ bones: pose(t, { upperArmL: [-.75, 0, -.1], foreArmL: [-1.4, 0, 0], handL: [.3, 0, 0], upperArmR: [-.6, 0, .1], foreArmR: [-1.3 + sn(t*4)*.08, 0, 0], head: [.2, .05, 0] }), face: "flat", props: { clipboard: 1 } }));
A("telescope", "Pocket telescope", t => ({ bones: pose(t, { upperArmR: [-1.05, 0, .35], foreArmR: [-1.6, 0, 0], handR: [-.3, 0, 0], upperArmL: [-.8, 0, -.25], foreArmL: [-1.5, 0, 0], head: [-.45, 0, 0], spine: [-.12, 0, 0] }), face: "neutral", props: { telescope: 1 } }));
A("starlight", "STARLIGHT throw", t => { const k = (t*.8) % 1, w = k < .55 ? k/.55 : 1; const fw = k > .55 && k < .66; return { bones: pose(t, {
  upperArmR: [TK.lerp(-.3, -2.6, k < .55 ? TK.sm(0, 1, w) : 0) + (k >= .55 ? TK.lerp(-2.6, -1.2, TK.sm(.55, .7, k)) + 2.6 - 2.6 : 0), 0, -.25], foreArmR: [k < .55 ? -.6 : -.1, 0, 0],
  upperArmL: [-1.2, 0, .3], foreArmL: [-.3, 0, 0], spine: [k < .55 ? -.15 : .2, k < .55 ? .3 : -.2, 0], thighL: [-.5, 0, .12], shinL: [.5, 0, 0], thighR: [.35, 0, -.1], shinR: [.3, 0, 0], head: [-.1, 0, 0] }), hipY: -.05, face: "determined", fx: k < .62 ? "starlight" : "starburst" }; });
A("shield", "STARLIGHT shield", t => ({ bones: pose(t, { upperArmL: [-1.45, 0, .1], foreArmL: [-.1, 0, 0], handL: [-.4, 0, 0], upperArmR: [-1.45, 0, -.1], foreArmR: [-.1, 0, 0], handR: [-.4, 0, 0], spine: [.1, 0, 0], thighL: [-.35, 0, .2], shinL: [.4, 0, 0], thighR: [.25, 0, -.18] }), hipY: -.05, face: "determined", fx: "shield" }));
A("starrain", "STARLIGHT star rain", t => ({ bones: pose(t, { upperArmR: [-.2, 0, -2.75], foreArmR: [-.1, 0, 0], upperArmL: [-.2, 0, 2.75], foreArmL: [-.1, 0, 0], head: [-.4, 0, 0], spine: [-.1, 0, 0] }), face: "determined", fx: "starrain" }));
A("cower", "Cower (rift)", t => ({ bones: pose(t, { thighL: [-1.5, 0, .3], shinL: [2.3, 0, 0], thighR: [-1.5, 0, -.3], shinR: [2.3, 0, 0], upperArmL: [-2.2, 0, -.5], foreArmL: [-1.6, 0, 0], upperArmR: [-2.2, 0, .5], foreArmR: [-1.6, 0, 0], spine: [.5, 0, 0], head: [.4, 0, 0] }), hipY: -.33, face: "fear", fx: "rift" }));
A("remote", "TV remote", t => ({ bones: pose(t, { upperArmR: [-.95, 0, .05], foreArmR: [-.7, 0, 0], handR: [0, 0, 0], head: [0, 0, 0] }), face: "flat", props: { remote: 1 } }));
A("smirk", "Smirk (Kade)", t => ({ bones: pose(t, { upperArmR: [.1, 0, -.12], foreArmR: [-.5, 0, 0], upperArmL: [.2, 0, .3], foreArmL: [-1.9, 0, 0], handL: [0, 0, -.5], spine: [-.05, 0, 0], head: [-.08, .15, .08], thighR: [-.1, 0, -.1] }), face: "smirk" }));
A("whisper", "Whisper", t => ({ bones: pose(t, { upperArmR: [-.7, 0, -.1], foreArmR: [-2.1, 0, 0], handR: [0, 0, .5], spine: [.1, 0, .12], head: [.05, .3, .15] }), face: "mouthO" }));
A("hurt", "Hurt (holding side)", t => ({ bones: pose(t, { upperArmR: [-.2, 0, .2], foreArmR: [-1.8, 0, 0], handR: [.4, 0, 0], spine: [.25, 0, .15], head: [.15, 0, .1], thighL: [-.2, 0, .1], shinL: [.3, 0, 0] }), hipY: -.03, face: "pain" }));

/* ---- AA1 driver: ease the skeleton toward the action, handle sitting, props, the face ---- */
function driveRig(rig, name, t, dt){
  const fn = ACT[name] || ACT.idle, a = fn(t, rig), k = 1 - Math.exp(-dt*(a.snap || 9));
  for (const n in a.bones){ const b = rig.bones[n]; if (!b) continue; const v = a.bones[n];
    b.rotation.x += (v[0] - b.rotation.x)*k; b.rotation.y += (v[1] - b.rotation.y)*k; b.rotation.z += (v[2] - b.rotation.z)*k; }
  const P = rig.P, hips = rig.bones.hips, rest = rig.rest.hips;
  let hy = (a.hipY || 0)*P.H/1.6;
  if (a.sit) hy = -(P.leg - P.leg*.78) + (rig.seatH ?? 0);
  rig.cHy = (rig.cHy ?? 0) + (hy - (rig.cHy ?? 0))*k; hips.position.y = rest.y + rig.cHy;
  if (rig.face){
    let st = rig.exprLock || a.face || "neutral"; const bl = (t + (rig.blinkSeed || 0)) % 3.7;
    if (!rig.exprLock && (st === "neutral" || st === "talk" || st === "flat") && bl < .12) st = "closed";
    rig.face.amber = !!rig.amberEyes; rig.face.setState(st); rig.face.update(dt); }
  for (const p in rig.props) rig.props[p].visible = !!(a.props && a.props[p]) || !!rig.props[p].userData.always;
  FX.drive(rig, a.fx, t, dt);
  return a;
}

/* ---- AA2 effects: AFTERLIGHT amber, STARLIGHT blue-white, rift violet ---- */
const FX = { tex: {} };
FX.canvasTex = (key, draw, S = 128) => FX.tex[key] || (FX.tex[key] = (() => { const c = document.createElement("canvas"); c.width = c.height = S; draw(c.getContext("2d"), S); const t = new THREE.CanvasTexture(c); return t; })());
FX.glowTex = () => FX.canvasTex("glow", (x, S) => { const g = x.createRadialGradient(S/2, S/2, 0, S/2, S/2, S/2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); });
FX.swirlTex = () => FX.canvasTex("swirl", (x, S) => { x.translate(S/2, S/2); for (let i = 0; i < 5; i++){ x.rotate(PI*2/5); x.beginPath(); for (let a = 0; a < 3; a += .05){ const r = a/3*S*.46; x.lineTo(cs(a*2)*r, sn(a*2)*r); } x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = S*.04; x.stroke(); } });
FX.smokeTex = () => FX.canvasTex("smoke", (x, S) => { for (let i = 0; i < 7; i++){ const a = i/7*PI*2, r = S*.18; const g = x.createRadialGradient(S/2 + cs(a)*r, S/2 + sn(a)*r, 0, S/2 + cs(a)*r, S/2 + sn(a)*r, S*.26); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); } });
FX.sprite = (tex, col, size, add = true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(col), transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.scale.setScalar(size); s.material.toneMapped = false; return s; };
FX.starTex = () => FX.canvasTex("star", (x, S) => { x.translate(S/2, S/2); for (let i = 0; i < 4; i++){ x.rotate(PI/4); const g = x.createLinearGradient(-S/2, 0, S/2, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(-S/2, -S*(i % 2 ? .012 : .025), S, S*(i % 2 ? .024 : .05)); } const r = x.createRadialGradient(0, 0, 0, 0, 0, S*.2); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(-S/2, -S/2, S, S); });
FX.dropTex = () => FX.canvasTex("drop", (x, S) => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.9)"); x.fillStyle = g; x.fillRect(S*.47, 0, S*.06, S); });
FX.spear = (len = 1.1, col = "#cfe6ff") => { // STARLIGHT spear: an elongated crystal of cold light
  const g = new THREE.Group(), m = TK.glowMat(col, 2.4), m2 = TK.glowMat("#ffffff", 3);
  const shaft = new THREE.Mesh(TK.xf(new THREE.CylinderGeometry(.014, .02, len*.8, 6), [0, 0, 0], [PI/2, 0, 0]), m); g.add(shaft);
  const tip = new THREE.Mesh(TK.xf(new THREE.ConeGeometry(.045, len*.28, 4), [0, 0, len*.53], [PI/2, 0, 0]), m2); g.add(tip);
  for (let i = 0; i < 3; i++){ const c = new THREE.Mesh(TK.xf(new THREE.OctahedronGeometry(.03 - i*.006), [0, 0, -len*.38 - i*.06]), m); g.add(c); }
  const h = FX.sprite(FX.glowTex(), "#9fd0ff", .5); h.material.opacity = .65; g.add(h); h.userData.halo = true;
  return g; };
FX.make = {
  amber(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 22; i++){ const s = FX.sprite(FX.glowTex(), i % 3 ? "#f3b665" : "#ffd89a", .06); g.add(s); g.userData.parts.push(s); }
    const aura = FX.sprite(FX.glowTex(), "#f3b665", rig.H*.9); aura.material.opacity = .18; g.add(aura); g.userData.aura = aura; rig.group.add(g); return g; },
  rift(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 24; i++){ const s = FX.sprite(FX.glowTex(), i % 2 ? "#b05aff" : "#e0b8ff", .05); g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  starlight(rig){ const g = new THREE.Group(), sp = FX.spear(rig.H*.62); sp.rotation.x = PI/2; sp.position.set(0, -.04, 0); g.add(sp); g.add(FX.sprite(FX.glowTex(), "#cfe6ff", .34)); rig.bones.handR.add(g); g.position.set(0, -.08*rig.H/1.6, 0); return g; },
  starburst(rig){ const g = new THREE.Group(), sp = FX.spear(rig.H*.62); g.add(sp); g.userData.sp = sp; g.userData.parts = [];
    for (let i = 0; i < 12; i++){ const c = new THREE.Mesh(new THREE.OctahedronGeometry(.04 + (i % 3)*.015), TK.glowMat("#cfe6ff", 2)); g.add(c); g.userData.parts.push(c); }
    rig.group.add(g); return g; },
  shield(rig){ const g = new THREE.Group(), N = 7; // a hex lattice of cold light
    for (let i = 0; i < N; i++){ const a = i ? (i - 1)/6*PI*2 : 0, r = i ? .17 : 0, hx = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .01, 6), new THREE.MeshBasicMaterial({ color: TK.lin("#bfe0ff"), transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      hx.material.toneMapped = false; hx.rotation.x = PI/2; hx.position.set(cs(a)*r, sn(a)*r, 0); g.add(hx);
      const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(.1, .1, .01, 6)), new THREE.LineBasicMaterial({ color: TK.lin("#e8f4ff") })); rim.rotation.x = PI/2; rim.position.copy(hx.position); g.add(rim); }
    g.position.set(0, rig.H*.62, .4*rig.H/1.6); g.scale.setScalar(rig.H/1.6*1.6); rig.group.add(g); return g; },
  starrain(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 26; i++){ const sp = FX.spear(.45); sp.rotation.x = PI/2 + .25; g.add(sp); g.userData.parts.push(sp); } rig.group.add(g); return g; },
  beam(rig){ const g = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(.5, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: TK.lin("#fff6e0"), transparent: true, opacity: .09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.material.toneMapped = false; cone.rotation.x = -PI/2; cone.position.z = 1.55; g.add(cone); g.add(FX.sprite(FX.glowTex(), "#fff6e0", .22)); rig.bones.handR.add(g); g.position.set(0, -.12, .06); g.rotation.x = PI/2; return g; },
};
FX.drive = function(rig, name, t, dt){
  rig.fx = rig.fx || {};
  for (const n in rig.fx) if (n !== name){ const f = rig.fx[n]; f.userData.fade = Math.max(0, (f.userData.fade ?? 1) - dt*3); f.visible = f.userData.fade > .02 && !rig.noFx; f.scale.setScalar(Math.max(.001, f.userData.fade)*(f.userData.s0 || 1)); }
  if (!name || !FX.make[name]) return;
  const f = rig.fx[name] || (rig.fx[name] = FX.make[name](rig)); if (f.userData.s0 === undefined) f.userData.s0 = f.scale.x; f.visible = !rig.noFx;
  f.userData.fade = Math.min(1, (f.userData.fade ?? 0) + dt*2.5); f.scale.setScalar(f.userData.fade*f.userData.s0);
  const H = rig.H;
  if (name === "amber"){ f.userData.parts.forEach((s, i) => { const ph = (t*.45 + i/22) % 1, a = i*2.39 + t*.6, r = H*(.22 + (i % 5)*.03); s.position.set(cs(a)*r, ph*H*1.1, sn(a)*r); s.material.opacity = sn(ph*PI)*.9; s.scale.setScalar(.03 + sn(ph*PI)*.05); });
    f.userData.aura.position.y = H*.5; f.userData.aura.material.opacity = .14 + sn(t*3)*.05; }
  if (name === "rift"){ f.userData.parts.forEach((s, i) => { const ph = (t*.3 + i/24) % 1, a = i*1.7; s.position.set(cs(a)*(.5 + (i % 4)*.15), H*(1.3 - ph*1.3), sn(a)*(.5 + (i % 3)*.2)); s.material.opacity = sn(ph*PI); }); }
  if (name === "starburst"){ const ph = (t*.8) % 1, q = Math.max(0, (ph - .62)/.38); f.userData.sp.position.set(0, H*.7, .3 + q*7); f.userData.sp.visible = q < .7;
    f.userData.parts.forEach((c, i) => { const a = i/12*PI*2; c.position.set(cs(a)*q*1.4, H*.7 + sn(a)*q*1.1, .3 + q*7); c.visible = q > .55; c.rotation.set(t*3 + i, t*2, 0); }); }
  if (name === "starrain"){ f.userData.parts.forEach((sp, i) => { const ph = (t*.7 + i/26) % 1; sp.position.set(sn(i*12.9)*2.2, 5.5 - ph*5.6, 2.2 + cs(i*7.7)*1.6); sp.visible = ph < .98; }); }
  if (name === "shield"){ f.rotation.z = sn(t*.8)*.05; f.children.forEach((c, i) => { if (c.material && c.material.opacity !== undefined && c.isMesh) c.material.opacity = .25 + sn(t*4 + i)*.08; }); }
  if (name === "starlight"){ f.children[1].scale.setScalar(.3 + sn(t*20)*.03); }
};
