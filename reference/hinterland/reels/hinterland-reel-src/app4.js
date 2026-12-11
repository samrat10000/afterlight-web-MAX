
/* ---------- people: a simple jointed body, posed by blending a few procedural poses ---------- */
const JOINTS = ["hips", "torso", "head", "shL", "elL", "shR", "elR", "hipL", "knL", "hipR", "knR"];
function person(sp){
  const root = grp(scene), J = {};
  J.hips = grp(root, [0, sp.hipY, 0]); J.torso = grp(J.hips); J.head = grp(J.torso, [0, sp.neckY, 0]);
  for (const [s, L] of [[1, "L"], [-1, "R"]]){
    J["sh" + L] = grp(J.torso, [s*sp.shX, sp.shY, 0]); J["el" + L] = grp(J["sh" + L], [0, -sp.upper, 0]);
    J["hip" + L] = grp(J.hips, [s*sp.hipX, 0, 0]); J["kn" + L] = grp(J["hip" + L], [0, -sp.thigh, 0]); }
  const ch = { root, J, sp, W: { talk: 0, cheer: 0, stance: 0, charge: 0, listen: 0 }, phase: 0, speed: 0, mouth: 0, scarf: [] };
  sp.dress(ch);
  root.traverse(o => { if (o.isMesh && !o.userData.ink) o.userData.who = sp.name; });
  return ch;
}
const sin = Math.sin, cos = Math.cos, mx = Math.max;
const POSE = {
  idle: (t) => ({ y: 0, torso: [.02*sin(t*1.6), 0, 0], head: [.03*sin(t*.7), .08*sin(t*.4), 0], shL: [.03, 0, .1], shR: [.03, 0, -.1], elL: [-.18, 0, 0], elR: [-.18, 0, 0], hipL: [0, 0, .03], hipR: [0, 0, -.03] }),
  walk: (f) => ({ y: .03*(Math.abs(cos(f)) - .5), hips: [0, .08*sin(f), 0], torso: [.05, -.12*sin(f), 0], head: [-.04, .04*sin(f), 0],
    hipL: [-.45*sin(f), 0, 0], hipR: [.45*sin(f), 0, 0], knL: [.08 + .7*mx(0, cos(f)), 0, 0], knR: [.08 + .7*mx(0, -cos(f)), 0, 0],
    shL: [.34*sin(f), 0, .07], shR: [-.34*sin(f), 0, -.07], elL: [-.3 - .2*mx(0, -sin(f)), 0, 0], elR: [-.3 - .2*mx(0, sin(f)), 0, 0] }),
  run: (f) => ({ y: .07*(Math.abs(cos(f)) - .6) - .05, hips: [0, .14*sin(f), 0], torso: [.3, -.2*sin(f), 0], head: [-.22, .08*sin(f), 0],
    hipL: [-.95*sin(f) - .12, 0, 0], hipR: [.95*sin(f) - .12, 0, 0], knL: [.3 + 1.35*mx(0, cos(f)), 0, 0], knR: [.3 + 1.35*mx(0, -cos(f)), 0, 0],
    shL: [.85*sin(f), 0, .12], shR: [-.85*sin(f), 0, -.12], elL: [-1.35, 0, 0], elR: [-1.35, 0, 0] }),
  talk: (t) => ({ torso: [0, .06*sin(t*1.3), 0], head: [.05*sin(t*2.3) - .04, .1*sin(t*1.1), 0], shR: [-.55 - .18*sin(t*3.1), .2, -.25], elR: [-1.25 - .3*sin(t*2.7), 0, 0], shL: [.05, 0, .12], elL: [-.3, 0, 0] }),
  listen: (t) => ({ torso: [.04, 0, 0], head: [.06 + .05*sin(t*1.7), 0, .06], shL: [.12, 0, .14], shR: [.12, 0, -.14], elL: [-.5, 0, 0], elR: [-.5, 0, 0] }),
  cheer: (t) => ({ y: .03*sin(t*9), torso: [-.1, 0, 0], head: [-.18, 0, 0], shR: [-2.75, 0, -.18], elR: [-.55 - .12*sin(t*9), 0, 0], shL: [.15, 0, .28], elL: [-1.0, 0, 0], hipL: [0, 0, .08], hipR: [0, 0, -.08] }),
  stance: (t) => ({ y: -.04, torso: [.07, .12*sin(t*.45), 0], head: [-.05 + .05*sin(t*.6), .38*sin(t*.42), 0], hipL: [0, 0, .17], hipR: [0, 0, -.17], knL: [.16, 0, 0], knR: [.16, 0, 0], shL: [.12, 0, .22], shR: [.12, 0, -.22], elL: [-.4, 0, 0], elR: [-.4, 0, 0] }),
  charge: (t) => ({ y: -.12, torso: [.16, -.28, 0], head: [-.06, .24, 0], hipL: [-.3, 0, .2], knL: [.5, 0, 0], hipR: [.4, 0, -.2], knR: [.22, 0, 0],
    shR: [-1.5 + .03*sin(t*7), 0, -.06], elR: [-.08, 0, 0], shL: [-1.2, -.2, .55], elL: [-.6, 0, 0] }),
};
const ACC = {}; JOINTS.forEach(j => ACC[j] = [0, 0, 0]);
function addPose(p, w){ if (w <= 0) return; ACC.y += (p.y || 0)*w; for (const j of JOINTS){ const b = p[j]; if (b){ const a = ACC[j]; a[0] += b[0]*w; a[1] += b[1]*w; a[2] += b[2]*w; } } }
// drive a person: pos/yaw from the director, speed from the path, actions by weight
function drive(ch, t, dt, x, z, yaw, speed, acts){
  const k = 1 - Math.exp(-dt*7);
  for (const a in ch.W) ch.W[a] += ((acts[a] || 0) - ch.W[a])*k;
  ch.speed = speed; const wr = sm(5, 9, speed), ww = sm(.25, 1.3, speed)*(1 - wr), loco = ww + wr;
  ch.phase += speed*dt/lerp(1.5, 3.9, wr)*TAU;
  let wa = 0; for (const a in ch.W) wa += ch.W[a]; const sc = wa > 1 ? 1/wa : 1;
  ACC.y = 0; JOINTS.forEach(j => { ACC[j][0] = ACC[j][1] = ACC[j][2] = 0; });
  const still = 1 - loco;
  addPose(POSE.idle(t), still*(1 - Math.min(1, wa)));
  for (const a in ch.W) addPose(POSE[a](t), still*ch.W[a]*sc);
  addPose(POSE.walk(ch.phase), ww); addPose(POSE.run(ch.phase), wr);
  const J = ch.J; J.hips.position.y = ch.sp.hipY + ACC.y;
  for (const j of JOINTS){ const a = ACC[j]; J[j].rotation.set(a[0], a[1], a[2]); }
  ch.root.position.set(x, groundH(x, z) + (ch.sp.floor || 0), z); ch.root.rotation.y = yaw;
  // face: blinking, talking mouth
  const blink = ((t + ch.sp.blink) % 3.4) < .12 ? .12 : 1; for (const e of ch.eyes || []) e.scale.y = e.userData.sy*blink;
  if (ch.mouthMesh){ ch.mouthMesh.scale.y = ch.mouthMesh.userData.sy*(1 + ch.mouth*3.2); }
  // scarf: hangs at rest, streams back with speed, ripples in the wind
  if (ch.scarf.length){ ch.trail = (ch.trail || 0) + (clamp(speed/10, 0, 1) - (ch.trail || 0))*(1 - Math.exp(-dt*3));
    ch.scarf.forEach((g, i) => { g.rotation.x = (i ? 0 : lerp(-1.15, -.12, ch.trail)) + sin(t*(4 + ch.trail*5) - i*.9)*(.1 + i*.03 + ch.trail*.08) + (i ? lerp(-.06, .03, ch.trail) : 0);
      g.rotation.y = sin(t*2.3 - i*.7)*.12; }); }
}
// shared body builder
function body(ch, c){
  const { J, sp } = ch;
  part(J.hips, GEO.cyl, c.pants, [0, -.02, 0], null, [.155, .22, .13]);
  for (const L of ["L", "R"]){ part(J["hip" + L], GH.limb, c.pants, [0, 0, 0], null, [.075, sp.thigh, .075]);
    part(J["kn" + L], GH.limb, c.shin, [0, 0, 0], null, [.064, sp.shin, .064]); part(J["kn" + L], GEO.box, c.shoe, [0, -sp.shin - .02, .05], null, [.11, .08, .25]);
    part(J["sh" + L], GH.limb, c.sleeve, [0, 0, 0], null, [.058, sp.upper, .058]); part(J["el" + L], GH.limb, c.fore, [0, 0, 0], null, [.05, sp.fore, .05]);
    part(J["el" + L], GEO.sph, c.skin, [0, -sp.fore - .04, 0], null, [.058, .066, .058]); }
}
function face(ch, head, c, o){
  part(head, GEO.sph, c.skin, [0, .17, 0], null, [.2, .21, .195]);
  for (const s of [1, -1]){ part(head, GEO.sph, c.skin, [s*.195, .15, -.01], null, [.035, .055, .03]);
    const e = part(head, GEO.sph, "#1b1720", [s*.07, .165, .178], [0, s*.18, 0], [.03, o.eyeH || .043, .02], { ink: false, cast: false }); e.userData.sy = o.eyeH || .043; (ch.eyes = ch.eyes || []).push(e);
    part(e, GEO.sph, "#ffffff", [-.25*s + .1, .35, .7], null, [.32, .22, .3], { glow: true });
    part(head, GEO.box, c.brow, [s*.072, .232, .178], [0, 0, s*(o.browTilt || .12)], [.08, .016, .02], { ink: false, cast: false }); }
  part(head, GEO.sph, c.skin, [0, .135, .2], null, [.022, .022, .02], { ink: false });
  const m = part(head, GEO.box, "#6b2a2a", [0, .075, .186], null, [.06, .012, .015], { ink: false, cast: false }); m.userData.sy = .012; ch.mouthMesh = m;
}

/* the hero: Riku, a young guardian-in-training (original design) */
const RIKU = person({ name: "riku", hipY: .86, thigh: .42, shin: .41, neckY: .5, shX: .21, shY: .44, upper: .28, fore: .27, hipX: .1, blink: .4,
  dress(ch){
    const C = { pants: "#2b2f3a", shin: "#ddd0b4", shoe: "#3a2c24", sleeve: "#1d5c63", fore: "#ddd0b4", skin: "#f2c7a2", brow: "#23232c" };
    body(ch, C); const { J } = ch;
    part(J.torso, taper(.2, .155, 14), "#1d5c63", [0, .23, 0], null, [1, .4, .78]);
    part(J.torso, GEO.box, "#ece3cf", [0, .33, .1], [-.12, 0, 0], [.12, .2, .04]);
    part(J.torso, GEO.cyl, "#c58d2e", [0, .05, 0], null, [.168, .07, .135]);
    part(J.torso, GEO.box, "#c58d2e", [-.12, .02, .1], [0, 0, .4], [.08, .12, .03]);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(.17, .25, .36, 14, 1, true), toon("#1d5c63", { side: THREE.DoubleSide })); tail.position.y = -.14; tail.scale.z = .8; tail.castShadow = true; J.torso.add(tail);
    for (const s of [1, -1]) part(J.torso, GEO.sph, "#1d5c63", [s*.2, .43, 0], null, [.085, .075, .085]);
    part(J.head, GEO.cyl, "#f2c7a2", [0, 0, 0], null, [.055, .1, .055]);
    const H = grp(J.head, [0, .03, 0]); face(ch, H, C, { eyeH: .046, browTilt: .16 });
    // hair: a cap swept back, spikes, one pale forelock, a short tail tied with red cord
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.215, 22, 12, 0, TAU, 0, 1.3), toon("#24242d")); cap.position.set(0, .2, -.02); cap.rotation.x = -.42; cap.castShadow = true; ink(cap); H.add(cap);
    part(H, GEO.sph, "#24242d", [0, .16, -.06], null, [.2, .19, .17]);
    [[0, .37, -.02, -.9, 0, 0, .28], [.1, .35, -.06, -1.2, 0, -.5, .26], [-.1, .35, -.06, -1.2, 0, .5, .26], [.15, .28, -.13, -1.7, 0, -.7, .24], [-.15, .28, -.13, -1.7, 0, .7, .24], [0, .3, -.15, -1.85, 0, 0, .27], [.17, .17, -.12, -2.2, 0, -1.1, .2], [-.17, .17, -.12, -2.2, 0, 1.1, .2], [.06, .38, .06, -.4, 0, -.3, .22], [-.07, .37, .07, -.35, 0, .35, .2]]
      .forEach(([x, y, z, rx, ry, rz, h]) => part(H, GEO.cone, "#24242d", [x, y, z], [rx, ry, rz], [.075, h, .075]));
    part(H, GEO.cone, "#e8edf2", [-.075, .29, .17], [2.5, 0, .25], [.045, .16, .04]);
    part(H, GEO.cone, "#24242d", [0, .1, -.24], [-2.4, 0, 0], [.06, .2, .06]); part(H, GEO.cyl, "#c8322b", [0, .15, -.205], [-.8, 0, 0], [.04, .03, .04]);
    // scarf: wrap at the neck and two tails that hang and stream
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(.1, .045, 10, 22), toon("#c8322b")); wrap.rotation.x = Math.PI/2; wrap.position.y = .02; wrap.castShadow = true; ink(wrap); J.head.add(wrap);
    let p = grp(J.torso, [-.04, .5, -.13]);
    for (let i = 0; i < 7; i++){ const g = grp(p, i ? [0, 0, -.17] : [0, 0, 0]); part(g, GEO.box, i % 2 ? "#c8322b" : "#d23a30", [0, 0, -.085], null, [.13 - i*.006, .018, .175]); ch.scarf.push(g); p = g; }
    // palm glow used in the finale
    ch.orb = grp(J.elR, [0, -.36, .04]); const core = part(ch.orb, GEO.sph, "#e9fdff", null, null, .12, { glow: true }); ch.orb.add(glowSprite("#6fe8ff", 1.3, .95)); ch.orb.add(glowSprite("#1fb7ff", 2.6, .45)); ch.orb.visible = false; ch.orbCore = core;
  } });
/* the cook: Genzo, owner of Hoshi Ramen (original design) */
const GENZO = person({ name: "genzo", hipY: .8, thigh: .39, shin: .39, neckY: .52, shX: .25, shY: .45, upper: .27, fore: .26, hipX: .12, blink: 1.9, floor: .2,
  dress(ch){
    const C = { pants: "#4b4f59", shin: "#4b4f59", shoe: "#2a2422", sleeve: "#f2efe6", fore: "#e7b892", skin: "#e7b892", brow: "#d9d9d9" };
    body(ch, C); const { J } = ch;
    part(J.torso, taper(.22, .245, 16), "#f2efe6", [0, .23, 0], null, [1, .44, .92]);
    part(J.torso, GEO.box, "#b5342c", [0, .12, .2], [-.06, 0, 0], [.34, .62, .03]);
    part(J.torso, GEO.cyl, "#b5342c", [0, .02, 0], null, [.25, .06, .23]);
    part(J.head, GEO.cyl, "#e7b892", [0, 0, 0], null, [.065, .1, .065]);
    const H = grp(J.head, [0, .03, 0]); face(ch, H, C, { eyeH: .012, browTilt: -.1 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(.2, .04, 10, 24), toon("#ffffff")); band.rotation.x = Math.PI/2 - .12; band.position.set(0, .26, 0); band.castShadow = true; ink(band); H.add(band);
    part(H, GEO.box, "#ffffff", [.0, .27, -.21], [.3, 0, 0], [.08, .1, .03]);
    for (const s of [1, -1]) part(H, GEO.sph, "#cfcfcf", [s*.05, .095, .19], [0, 0, s*.35], [.06, .022, .03]);
    const ladle = grp(J.elR, [0, -.32, .05], [-1.3, 0, 0]); part(ladle, GEO.cyl, "#8a6a4c", [0, .2, 0], null, [.015, .5, .015]); part(ladle, new THREE.SphereGeometry(1, 14, 8, 0, TAU, Math.PI/2, Math.PI/2), "#9aa0a8", [0, .46, 0], [Math.PI, 0, 0], .07);
  } });
