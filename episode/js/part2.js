/* ============================================================
   EPISODE 1, PART 2 · "Dims carry" (~60 s), staged from shots.json P2_S01-P2_S07, PLAN_garage, the 02-garage continuity
   sheet and the bible (section 4). Bible wins on names: KAGARI (never Sam). On-screen text: "RIFT: LAST TRAIN, CLASS B".
   Sam's rule (12-12): every shot reads on its own, so shots run longer where the action needs it and a few are added:
   P2_S04 is four inserts (schoolyard, Bureau kiosk, raid chart, and the pay slip with line four), P2_S05 opens on the
   team laughing before the close-up on Nia, and P2_S06 opens on every phone in the garage lighting up before the
   close-up on Kagari's. Departures are listed in episode/README.md.
   Sets: EP.garage() at the world origin; the inserts at x 200, 260, 320 and 380. Pure function of t.
============================================================ */
EP.PARTS[2] = (ctx) => {
  const { scene, cam } = ctx, S = window.SHOTS ? SHOTS.shots.filter(s => s.part === 2 && s.variant === "primary") : [];
  const sm = TK.sm, lerp = TK.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sn = Math.sin, PI = Math.PI;
  const meta = id => S.find(s => s.id === id) || {};
  const shot = (id, t0, t1, o = {}) => { const m = meta(id); return Object.assign({ id, t0, t1, mm: m.lens_mm, size: m.shot_size, label: `${id.replace("_", " ")}  ${m.shot_size || ""} ${m.lens_mm || ""} mm. ${(m.script_picture || "").replace(/\bSam\b/g, "Kagari")}` }, o); };
  const SH = [
    shot("P2_S01", 0, 5.5, { label: "P2 S01  WS 32 mm. Halcyon garage, night, rain at the roller door. Kagari lifts a crate off the stack and slides it into the open hatch of the old car." }),
    shot("P2_S02", 5.5, 14.5, { label: "P2 S02  MS 50 mm. Kagari heads back for the next crate. Kade steps into his way and taps his chest where a rank badge should be. \"Rank?\" \"None.\" The team laughs." }),
    shot("P2_S03", 14.5, 21.5, { label: "P2 S03  CU 85 mm. Kade smiles, not kindly, dangling Kagari's keys with the red car charm." }),
    shot("P2_S04", 21.5, 25, { label: "P2 S04  MS 50 mm. World cut: a schoolyard in the rain, a kid makes a flame in his palm while the others watch." }),
    { id: "P2_S04_kiosk", t0: 25, t1: 28, mm: 65, size: "CU", label: "P2 S04 kiosk  CU 65 mm. World cut: a Bureau kiosk runs through the ranks E D C B A S and stops." },
    { id: "P2_S04_chart", t0: 28, t1: 31, mm: 65, size: "CU", label: "P2 S04 chart  CU 65 mm. World cut: the live raid chart, Halcyon's B bar climbing the board." },
    { id: "P2_S04_slip", t0: 31, t1: 34, mm: 60, size: "CU", label: "P2 S04 slip  CU 60 mm. Added: Kagari's pay slip. Line four, classification: DIM." },
    { id: "P2_S05a", t0: 34, t1: 37, mm: 40, size: "MS", label: "P2 S05a  MS 40 mm. Added: the team laughing by the lockers. Nia, in the middle, doesn't." },
    shot("P2_S05", 37, 43.5, { label: "P2 S05  CU 85 mm. Nia doesn't laugh. Her eyes go to the old car, then to Kagari." }),
    { id: "P2_S06a", t0: 43.5, t1: 47.5, mm: 30, size: "WS", label: "P2 S06a  WS 30 mm. Added: every phone in the garage buzzes and lights at once, faces lit from below." },
    shot("P2_S06", 47.5, 53, { label: "P2 S06  ECU 70 mm. Kagari's phone: RIFT: LAST TRAIN, CLASS B." }),
    shot("P2_S07", 53, 60, { mm: 35, label: "P2 S07  MS 35 mm, side. \"Bring the car. And keep your lights off in there.\" Kade throws Kagari his keys; Kagari catches them." })];

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "part 2"; scene.add(root);
  const GA = EP.garage(); root.add(GA.group);
  if (TK.bake && !ctx.G.lite){ try { TK.bake(GA.group, { res: 150 }); } catch (e) { console.warn("bake", e); } }
  const YD = EP.schoolyard(), KI = EP.kiosk(), CH = EP.chartWall(), PS = EP.payslip();
  const inserts = [[YD, 200], [KI, 260], [CH, 320], [PS, 380]]; for (const [s, x] of inserts){ s.group.position.x = x; root.add(s.group); s.group.visible = false; }
  const car = VEH.hatch(); car.setState("normal"); car.group.position.set(7.6, 0, -4.1); car.group.rotation.y = PI/2; GA.group.add(car.group); car.tailgate(1);
  car.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // three crates already in the load space, on the sill (the car's back end is at x 6.05)
  const inLoad = [[6.42, -3.86], [6.42, -4.34], [6.9, -4.1]].map(([x, z], i) => { const c = PROP.crate(); c.position.set(x, .99, z); c.rotation.y = PI/2 + (i - 1)*.04; GA.group.add(c); return c; });
  const kag = CAST.kagari(), kade = CAST.kade(), nia = CAST.nia();
  const team = [["halcyonA", 4.15, -5.85, .25], ["halcyonB", 4.75, -6.25, .1], ["halcyonB", 5.95, -6.2, -.2], ["halcyonA", 6.5, -5.75, -.35]].map(([k, x, z, yaw]) => { const r = CAST.crowd(k); r.home = V(x, 0, z); r.yaw = yaw; GA.group.add(r.group); return r; });
  nia.home = V(5.35, 0, -5.9); nia.yaw = .28; GA.group.add(nia.group);
  for (const r of [kag, kade, nia, ...team]){ r.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); if (r.group.parent !== GA.group) GA.group.add(r.group); }
  const carried = PROP.crate(); GA.group.add(carried);                       // the crate Kagari carries (the fourth one on top of the stack)
  const stackTop = V(5.03, GA.marks.crateH, -3.66);
  // phones: the team's (generic) and Kagari's own; their screens switch to the alert in S06
  const alert = EP.alertTex(), alertBig = EP.alertTex(true), lock = PROP.lockTex();
  const phones = [nia, ...team].map((r, i) => { const p = PROP.phone("generic", alert); p.position.set(-.01, -.09, .03); p.rotation.set(-.2, .2, 0); r.bones.handR.add(p); p.visible = false;
    const l = new THREE.PointLight(TK.lin("#ff8a8a"), 0, 1.4, 2); l.position.set(0, .02, .12); p.add(l); p.userData.light = l; p.userData.delay = [0, .09, .2, .05, .31][i]; return p; });
  const kphone = kag.props.phone && kag.props.phone.children[0], kscr = kphone && kphone.userData.screen; if (kscr) kscr.material.map = alertBig;
  const kLight = new THREE.PointLight(TK.lin("#ff9a9a"), 0, 1.2, 2); if (kphone){ kLight.position.set(0, 0, .12); kphone.add(kLight); }
  const kadeKeys = kade.props.keys, flyKeys = PROP.keys(); flyKeys.scale.setScalar(1.25); GA.group.add(flyKeys); flyKeys.visible = false;
  const kagKeys = PROP.keys(); kagKeys.scale.setScalar(1.25); kagKeys.position.set(.01, -.085, .02); kagKeys.rotation.set(.4, 0, 1.2); kag.bones.handR.add(kagKeys); kagKeys.visible = false;

  /* ---------- helpers (as in Part 1) ---------- */
  let T = 0;
  const look = (pos, at, mm, roll = 0, hh = 0) => { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(at);
    if (hh){ cam.rotateY(hh*(sn(T*.83 + 1.1)*.55 + sn(T*1.91 + .3)*.3 + sn(T*4.7)*.08)); cam.rotateX(hh*(sn(T*1.07 + 2.2)*.5 + sn(T*2.33)*.28 + sn(T*5.9 + 1)*.07)); roll += hh*.6*(sn(T*.61 + .7)*.7 + sn(T*1.7)*.3); }
    if (roll) cam.rotateZ(roll); if (mm){ cam.fov = EP.fov(mm); cam.updateProjectionMatrix(); } };
  const camDir = V(), focus = (p, ap = .003, mb = .01) => { if (!p){ PLAYER.dof(0); return; } cam.updateMatrixWorld(true); cam.getWorldDirection(camDir); PLAYER.dof(Math.max(.2, p.clone().sub(cam.position).dot(camDir)), ap, mb); };
  const grade = o => PLAYER.grade(o);
  const pose = (rig, name, t, bones, face, snap, dt) => { rig.exprLock = face || null; const a = driveRig(rig, name, t, snap ? 1 : Math.max(dt, 1/60));
    if (bones) for (const n in bones){ const b = rig.bones[n]; if (!b) continue; const v = bones[n]; b.rotation.set(v[0], v[1], v[2]); }
    return a; };
  const place = (rig, x, z, yaw, y = 0) => { rig.group.position.set(x, y, z); rig.group.rotation.set(0, yaw, 0); rig.group.visible = true; };
  const wp = o => { o.updateMatrixWorld(true); return o.getWorldPosition(V()); };
  const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  const angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))*k;
  const lens = o => { const P = PLAYER.post; if (!P || !P.lens) return; const L = P.lens.uniforms; L.uWet.value = o.wet || 0; L.uSheet.value = 0; L.uDrops.value = 0; L.uStreak.value = o.streak ?? .3; L.uHal.value = o.hal ?? .5; L.uShaft.value = 0; };
  const talk = (t, segs) => { for (const [a, b] of segs) if (t >= a && t < b) return (t*9.3 % 1) < .45 ? "mouthA" : ((t*4.1 % 1) < .5 ? "mouthO" : "talk"); return null; }; // a simple mouth cycle while the line plays
  // walk along a polyline of points over [t0, t1]; returns { p, yaw, moving }
  const path = (pts, t0, t1, t) => { const lens = []; let L = 0; for (let i = 1; i < pts.length; i++){ const d = pts[i].distanceTo(pts[i - 1]); lens.push(d); L += d; }
    const k = clamp((t - t0)/(t1 - t0)), want = L*sm(0, 1, k)*.15 + L*k*.85; let acc = 0;
    for (let i = 0; i < lens.length; i++){ if (acc + lens[i] >= want || i === lens.length - 1){ const f = clamp((want - acc)/lens[i]); return { p: pts[i].clone().lerp(pts[i + 1], f), yaw: yawTo(pts[i], pts[i + 1]), moving: k > 0 && k < 1 }; } acc += lens[i]; }
    return { p: pts[pts.length - 1].clone(), yaw: 0, moving: false }; };
  const setLoc = (where) => { GA.group.visible = where === "garage"; for (const [s] of inserts) s.group.visible = s === where;
    scene.fog = where === "garage" ? (ctx._fogG || (ctx._fogG = new THREE.FogExp2(TK.lin("#141a26"), .012))) : null;
    if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0)); TK.LOOK.wet.value = where === "garage" ? .5 : where === YD ? 1 : .2; };

  /* ---------- the people at rest (positions are stage marks from PLAN_garage, x across, z into the room) ---------- */
  const KAG_S02 = V(4.12, 0, -2.72), KADE_S02 = V(3.36, 0, -2.86);
  const KAG_S07 = V(4.12, 0, -2.72), KADE_S07 = V(3.32, 0, -4.12);
  function teamAt(t, dt, snap, mood){ // mood: "idle", "laugh", "phones"
    team.forEach((r, i) => { place(r, r.home.x, r.home.z, r.yaw); const ph = t + i*.7, lau = mood === "laugh" ? 1 : 0, ph2 = mood === "phones" ? 1 : 0;
      pose(r, "idle", ph, { spine: [-.05*lau - .04*(sn(ph*9) > 0 ? lau : 0) + .12*ph2, sn(ph*.4)*.03, 0], head: [lau ? -.2 + sn(ph*8)*.06 : .25*ph2 + sn(ph*.5)*.03, sn(ph*.3 + i)*.12*(1 - ph2), 0],
        upperArmR: ph2 ? [-.85, 0, .15] : [-.05, 0, -.08 - .25*lau], foreArmR: ph2 ? [-1.3, 0, 0] : [-.25 - .9*lau, 0, 0], handR: ph2 ? [.25, 0, 0] : [0, 0, 0], upperArmL: [-.05 - .2*lau, 0, .08], foreArmL: [-.2 - .7*lau, 0, 0] },
        lau ? (sn(ph*7) > -.2 ? "smile" : "mouthA") : (ph2 ? "worried" : "neutral"), snap, dt); }); }
  function niaAt(t, dt, snap, mood, eyes = 0){ place(nia, nia.home.x, nia.home.z, nia.yaw); const ph2 = mood === "phones" ? 1 : 0;
    pose(nia, "idle", t*.8, { spine: [.12*ph2, 0, 0], head: [ph2 ? .25 : .02 + sn(t*.6)*.015, ph2 ? 0 : lerp(.12, -.08, eyes), 0], upperArmR: ph2 ? [-.85, 0, .15] : [-.05, 0, -.08], foreArmR: ph2 ? [-1.3, 0, 0] : [-.25, 0, 0], handR: ph2 ? [.25, 0, 0] : [0, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0] }, ph2 ? "worried" : "flat", snap, dt);
    // her eyes: toward the car (her left of frame, +x) at 0, toward Kagari at 1. Pupils slide in the face's own space
    const f = nia.face; if (f && f.pup){ if (!f._p0) f._p0 = f.pup.map(p => p.position.x), f._w = (() => { const b = new THREE.Box3().setFromObject(f.pup[0]); const s = b.getSize(V()); return Math.max(.006, s.x); })();
      const off = mood === "phones" ? 0 : lerp(.55, -.55, eyes)*f._w*.9; f.pup.forEach((p, i) => { p.position.x = f._p0[i] + off; }); } }
  function kadeIdle(t, dt, snap, at, yaw, face = "smirk"){ place(kade, at.x, at.z, yaw); pose(kade, "smirk", t, null, face, snap, dt); kadeKeys.visible = false; }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 2</b><span>Dims carry</span></div>` }];
  const captions = [
    { t0: 9.4, t1: 10.6, who: "KADE", line: "Rank?" }, { t0: 10.9, t1: 12.4, who: "KAGARI", line: "None." },
    { t0: 15.0, t1: 17.6, who: "KADE", line: "Then you're carrying. Try not to drop anything." }, { t0: 18.3, t1: 21.0, who: "KADE", line: "It's worth more than you are." },
    { t0: 21.9, t1: 24.5, who: "NARRATOR", line: "Dim isn't an official word." }, { t0: 25.4, t1: 27.6, who: "NARRATOR", line: "It's on his pay slip anyway." },
    { t0: 31.2, t1: 32.8, who: "NARRATOR", line: "Line four." },
    { t0: 53.6, t1: 55.2, who: "KADE", line: "Bring the car." }, { t0: 55.2, t1: 57.2, who: "KADE", line: "And keep your lights off in there." }];
  const fade = (a, b, c, d) => t => sm(a, b, t)*(1 - sm(c, d, t));
  /* the sound: rain on the metal roof and at the door through the garage shots (heavier at the door in the wides), quieter under the
     inserts; the hum of the tubes; Kade's and Kagari's lines (K01, G01, K02, K03, the _v2 takes); the phones' notification in a ragged
     chorus; the keys at the catch. The narrator is Bill (N03a-c, 12-12) */
  const inG = t => (t < 21.5 || t >= 34) ? 1 : 0;
  const sounds = [
    { src: "sfx/rain", t0: 0, t1: 60, loop: true, lp: 2600, vol: t => (inG(t) ? .22 : .06)*fade(0, .8, 59.2, 60)(t) },
    { src: "sfx/hum", t0: 0, t1: 60, loop: true, vol: t => (inG(t) ? .05 : 0)*fade(0, 1.4, 59.2, 60)(t) },
    { src: "vo/K01_v2.mp3", t0: 9.4, vol: 1 }, { src: "vo/G01_v2.mp3", t0: 10.9, vol: .95 },
    { src: "vo/K02_v2.mp3", t0: 15.0, vol: 1 },
    { src: "vo/N03a_v2.mp3", t0: 21.9, vol: 1.25 }, { src: "vo/N03b_v2.mp3", t0: 25.4, vol: 1.25 }, { src: "vo/N03c_v2.mp3", t0: 31.2, vol: 1.25 }, // narrator (Bill), split per line onto the inserts
    { src: "sfx/popup", t0: 43.85, vol: .55 }, { src: "sfx/popup", t0: 43.97, vol: .4, lp: 3000 }, { src: "sfx/popup", t0: 44.12, vol: .45, lp: 2200 }, { src: "sfx/popup", t0: 44.3, vol: .35, lp: 1800 },
    { src: "sfx/popup", t0: 47.7, vol: .7 },
    { src: "vo/K03_v2.mp3", t0: 53.6, vol: 1 },
    { src: "sfx/keys", t0: 57.55, vol: .9 }];
  const cues = [
    { t: 0, id: "2.1", label: "rain on the metal roof", hold: 3 }, { t: 2.9, id: "2.2", label: "crate slides into the hatch", hold: 2 },
    { t: 7.3, id: "2.4", label: "Kade taps his chest", hold: 1.6 }, { t: 12, id: "2.3", label: "the team laughs", hold: 2 }, { t: 14.5, id: "2.5", label: "the laughter drops", hold: 2 },
    { t: 21.5, id: "2.6", label: "world cuts", hold: 2 }, { t: 25, id: "2.7", label: "kiosk E D C B A S", hold: 2.4 }, { t: 37, id: "2.8", label: "Nia, silent", hold: 2.5 },
    { t: 43.85, id: "2.9", label: "phones buzz together", hold: 2.4 }, { t: 47.7, id: "2.10", label: "notification chime", hold: 2 }, { t: 57.1, id: "2.11", label: "keys thrown, caught", hold: 2 }];

  /* ---------- the shots ---------- */
  const carriedOff = () => { carried.visible = false; };
  function garage(t, dt, snap){ setLoc("garage"); GA.update(t); lens({ wet: .1, streak: .3, hal: .55 }); carried.visible = true; flyKeys.visible = false; kagKeys.visible = false; phones.forEach(p => { p.visible = false; p.userData.light.intensity = 0; }); kLight.intensity = 0; }
  // the crate Kagari has in his hands: between the two palms, square to his body
  const holdCrate = (s = 0) => { kag.group.updateMatrixWorld(true); const a = wp(kag.bones.handL), b = wp(kag.bones.handR), m = a.add(b).multiplyScalar(.5);
    carried.position.set(m.x, m.y - .19 - s, m.z); carried.rotation.set(0, kag.group.rotation.y, 0); };

  const apply = (t, dt, snap) => { T = t;
    /* P2_S01 0-5.5: Kagari lifts the last crate off the top of the stack, carries it round the corner and slides it into the hatch */
    if (t < 5.5){ garage(t, dt, snap); teamAt(t, dt, snap, "idle"); niaAt(t, dt, snap, "idle", .2); kadeIdle(t, dt, snap, V(5.75, 0, -5.7), -2.6);
      const A = V(5.03, 0, -3.02), P1 = V(5.62, 0, -3.18), B = V(5.58, 0, -4.07);
      const lift = sm(.25, 1.25, t), push = sm(3.3, 4.5, t);
      if (t < 1.6){ place(kag, A.x, A.z, PI); const bend = sm(0, .5, t)*(1 - sm(.9, 1.5, t));
        pose(kag, "idle", t, { spine: [.5*bend, 0, 0], neck: [.1*bend, 0, 0], head: [.15*bend, 0, 0], upperArmL: [-.95 - .25*bend, 0, -.12], foreArmL: [-.55 + .2*bend, 0, 0], upperArmR: [-.95 - .25*bend, 0, .12], foreArmR: [-.55 + .2*bend, 0, 0], thighL: [-.35*bend, 0, .04], thighR: [-.35*bend, 0, -.04], shinL: [.6*bend, 0, 0], shinR: [.6*bend, 0, 0] }, "tired", snap, dt);
        if (lift < .02){ carried.position.copy(stackTop); carried.rotation.set(0, 0, 0); } else holdCrate(); }
      else if (t < 3.3){ const w = path([A, P1, B], 1.6, 3.2, t); place(kag, w.p.x, w.p.z, w.moving ? w.yaw : angLerp(w.yaw, PI/2, sm(3.0, 3.3, t)));
        pose(kag, w.moving ? "carry" : "idle", t, w.moving ? null : { upperArmL: [-.95, 0, -.12], foreArmL: [-.55, 0, 0], upperArmR: [-.95, 0, .12], foreArmR: [-.55, 0, 0] }, "tired", snap, dt);
        if (w.moving){ const r = kag.bones; for (const n of ["upperArmL", "upperArmR"]) r[n].rotation.x = -.95; for (const n of ["foreArmL", "foreArmR"]) r[n].rotation.x = -.55; } holdCrate(); }
      else { place(kag, B.x, B.z, PI/2); const lean = push*(1 - sm(4.7, 5.4, t));
        pose(kag, "idle", t, { spine: [.22*lean, 0, 0], upperArmL: [lerp(-.95, -1.45, push), 0, -.12], foreArmL: [lerp(-.55, -.05, push)*(1 - sm(4.7, 5.3, t)) - .05*sm(4.7, 5.3, t), 0, 0], upperArmR: [lerp(-.95, -1.45, push), 0, .12], foreArmR: [lerp(-.55, -.05, push)*(1 - sm(4.7, 5.3, t)) - .05*sm(4.7, 5.3, t), 0, 0], head: [.12, 0, 0] }, "tired", snap, dt);
        if (push < 1) holdCrate(); const goIn = sm(3.6, 4.6, t); const held = carried.position.clone(), seat = V(6.42 + .0, .99, -4.1 + .0); // it lands in the gap at the front of the load
        if (t > 3.6){ carried.position.copy(held.lerp(V(6.38, .99, -4.1), goIn)); if (goIn >= 1) carried.position.set(6.38, .99, -4.1); carried.rotation.set(0, PI/2, 0); } }
      look(V(3.05, 1.55, -1.7), V(6.4, 1.0, -4.15), SH[0].mm, 0, .0016); grade({ con: .05, warm: -.35, sat: .95, vig: .1 }); focus(wp(kag.bones.chest), .0018, .008); return; }
    carried.position.set(6.38, .99, -4.1); carried.rotation.set(0, PI/2, 0);
    /* P2_S02 5.5-14.5: he comes back round the stack for the next crate; Kade steps in from the team and taps his chest where a badge
       should be: "Rank?" "None." Kade takes his hand back; behind them the team laughs */
    if (t < 14.5){ const lt = t - 5.5; garage(t, dt, snap); niaAt(t, dt, snap, lt > 6.4 ? "idle" : "idle", .15); teamAt(t, dt, snap, lt > 6.3 && lt < 8.8 ? "laugh" : "idle");
      const kw = path([V(5.0, 0, -2.45), KAG_S02], 0, 1.7, lt); const facing = -PI/2 + .42;
      place(kag, kw.p.x, kw.p.z, kw.moving ? kw.yaw : angLerp(kw.yaw, facing, sm(1.6, 2.1, lt)));
      const look1 = sm(3.0, 3.4, lt)*(1 - sm(4.1, 4.6, lt)); // he looks down at the finger, then back up at Kade
      pose(kag, kw.moving ? "walk" : "idle", t, kw.moving ? null : { head: [.05 + .42*look1, 0, 0], neck: [.1*look1, 0, 0], upperArmR: [-.05, 0, -.08], foreArmR: [-.3, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0], spine: [sn(t*1.4)*.01, 0, 0] }, talk(lt, [[5.4, 6.1]]) || (lt > 6.3 ? "flat" : "neutral"), snap, dt);
      const dw = path([V(4.05, 0, -5.55), V(3.7, 0, -4.4), KADE_S02], .2, 2.7, lt); const kf = -PI/2 + PI - .42 + PI*0; // Kade faces +x, cheated toward the lens
      place(kade, dw.p.x, dw.p.z, dw.moving ? dw.yaw : angLerp(dw.yaw, PI/2 - .42, sm(2.6, 3.0, lt)));
      const reach = sm(2.9, 3.35, lt)*(1 - sm(6.2, 6.8, lt)), tap = (lt > 3.35 && lt < 3.55 ? sn((lt - 3.35)/.2*PI) : 0) + (lt > 3.6 && lt < 3.8 ? sn((lt - 3.6)/.2*PI) : 0);
      pose(kade, dw.moving ? "walk" : "idle", t, dw.moving ? null : { upperArmR: [lerp(-.05, -1.38, reach) - .1*tap, lerp(0, .32, reach), lerp(-.08, .1, reach)], foreArmR: [lerp(-.3, -.12, reach), 0, 0], handR: [lerp(0, -.25, reach), 0, 0], spine: [.06*reach, lerp(0, .12, reach), 0], head: [.04, .05, 0], upperArmL: [.15, 0, .3], foreArmL: [-1.7, 0, 0], handL: [0, 0, -.4] },
        talk(lt, [[3.9, 4.8]]) || (lt > 6.2 ? "smile" : "smirk"), snap, dt); kadeKeys.visible = false;
      look(V(3.74, 1.48, -.3), V(3.74, 1.34, -2.8), SH[1].mm, 0, .0016); grade({ con: .05, warm: -.25, sat: 1, vig: .1 });
      focus(lt < 1.8 ? wp(kag.bones.head) : wp(kade.bones.chest).lerp(wp(kag.bones.chest), .5), .0016, .008); return; }
    /* P2_S03 14.5-21.5: CU on Kade, small smile; he has Kagari's keys (the red car charm) and lets them dangle while he talks */
    if (t < 21.5){ const lt = t - 14.5; garage(t, dt, snap); teamAt(t, dt, snap, lt < .8 ? "laugh" : "idle"); niaAt(t, dt, snap, "idle", .2);
      place(kag, KAG_S02.x, KAG_S02.z, -PI/2 + .42); pose(kag, "idle", t, { head: [.05, 0, 0] }, "flat", snap, dt);
      place(kade, KADE_S02.x, KADE_S02.z, PI/2 - .42); const up = sm(1.0, 1.8, lt);
      pose(kade, "idle", t, { upperArmR: [lerp(-.05, -1.15, up), 0, lerp(-.08, -.1, up)], foreArmR: [lerp(-.3, -1.05, up), 0, 0], handR: [0, 0, sn(t*3.1)*.12*up], head: [-.04 + sn(t*.7)*.015, -.1, .03], spine: [-.03, 0, 0], upperArmL: [.15, 0, .3], foreArmL: [-1.7, 0, 0], handL: [0, 0, -.4] },
        talk(lt, [[.5, 2.0], [2.3, 3.2], [3.85, 5.6]]) || "smirk", snap, dt); kadeKeys.visible = up > .05;
      const hd = wp(kade.bones.head), fw = V(Math.sin(kade.group.rotation.y), 0, Math.cos(kade.group.rotation.y)), side = V(fw.z, 0, -fw.x);
      const hnd = wp(kade.bones.handR), aim = hd.clone().lerp(hnd, .2).add(V(0, -.02, 0)); // frame the face and the dangling keys together
      look(aim.clone().addScaledVector(V(.42, 0, .91), 2.4).add(V(0, .06, 0)), aim, SH[2].mm, 0, .0011);
      grade({ con: .06, warm: -.2, sat: 1.02, vig: .14 }); focus(hd, .007, .012); return; }
    /* P2_S04 21.5-34: the world cuts. A schoolyard in the rain; the Bureau kiosk; the live raid chart; the pay slip, line four */
    if (t < 25){ const lt = t - 21.5, k = lt/3.5; setLoc(YD); YD.update(t, k);
      YD.kids.forEach((r, i) => { if (i === 0) pose(r, "idle", t, { upperArmR: [-1.05, -.25, .2], foreArmR: [-.55, 0, 0], handR: [-.9, 0, 0], head: [.35, 0, 0], spine: [.1, 0, 0] }, "determined", snap, dt);
        else pose(r, "idle", t + i, { head: [.25 + sn(t + i)*.03, 0, 0], spine: [.08, 0, 0], upperArmL: [-.05, 0, .1], foreArmL: [-.3 - .4*(i % 2), 0, 0] }, i === 2 ? "smile" : "neutral", snap, dt); });
      lens({ wet: .5, streak: .2, hal: .4 });
      const hand = wp(YD.kids[0].bones.handR); look(V(200 + .2, 1.3, -.4), V(hand.x - .05, 1.05, hand.z), SH[3].mm, 0, .002); grade({ con: .02, warm: -.5, sat: .82, vig: .08, lift: .004 }); focus(hand, .0018, .008); return; }
    if (t < 28){ const lt = t - 25, k = lt/3; setLoc(KI); KI.update(t, k); lens({ wet: 0, streak: .2, hal: .5 });
      const sc = wp(KI.screen), d = .95 - .12*sm(0, 1, k); look(sc.clone().add(V(.08, .04, d)), sc.clone().add(V(0, -.03, 0)), 65, 0, .0009); grade({ con: .05, warm: -.4, sat: 1, vig: .14 }); focus(sc, .004, .01); return; }
    if (t < 31){ const lt = t - 28, k = lt/3; setLoc(CH); CH.update(t, k); lens({ wet: 0, streak: .25, hal: .6 });
      const sc = wp(CH.screen); look(sc.clone().add(V(-.35 + .12*k, .05, 1.85)), sc.clone().add(V(0, -.02, 0)), 65, 0, .0012); grade({ con: .06, warm: -.1, sat: 1.04, vig: .12 }); focus(sc, .003, .01); return; }
    if (t < 34){ const lt = t - 31, k = sm(0, 1, lt/3); setLoc(PS); lens({ wet: 0, streak: .2, hal: .5 });
      const l4 = PS.line4(), c = V(380, 0, 0).add(V(.05, 1.1, .3)); look(c.clone().lerp(l4.clone().add(V(.02, .2, .1)), .35 + .3*k), l4, 60, -.08, .0008); grade({ con: .05, warm: .25, sat: .95, vig: .2 }); focus(l4, .006, .012); return; }
    /* P2_S05a 34-37: the team by the lockers, laughing at the joke. Nia, in the middle, isn't */
    if (t < 37){ garage(t, dt, snap); teamAt(t, dt, snap, "laugh"); niaAt(t, dt, snap, "idle", 0);
      place(kag, KAG_S02.x, KAG_S02.z, -PI/2 + .42); pose(kag, "idle", t, null, "flat", snap, dt); kadeIdle(t, dt, snap, KADE_S02, PI/2 - .42, "smile");
      look(V(4.9, 1.5, -1.9), V(5.32, 1.3, -6.0), 40, 0, .0016); grade({ con: .05, warm: -.2, sat: 1, vig: .1 }); focus(wp(nia.bones.head), .0018, .008); return; }
    /* P2_S05 37-43.5: CU on Nia. Only her eyes move: from the old car to Kagari */
    if (t < 43.5){ const lt = t - 37; garage(t, dt, snap); teamAt(t, dt, snap, lt < 1.2 ? "laugh" : "idle"); const e = sm(2.9, 3.7, lt); niaAt(t, dt, snap, "idle", e);
      place(kag, KAG_S02.x, KAG_S02.z, -PI/2 + .42); pose(kag, "idle", t, null, "flat", snap, dt); kadeIdle(t, dt, snap, KADE_S02, PI/2 - .42, "smirk");
      const hd = wp(nia.bones.head), fw = V(Math.sin(nia.yaw), 0, Math.cos(nia.yaw));
      look(hd.clone().addScaledVector(fw, 1.5).add(V(0, .02, 0)), hd.clone().add(V(0, -.07, 0)), SH[8].mm, 0, .0008); grade({ con: .05, warm: -.25, sat: 1, vig: .14 }); focus(hd, .007, .012); return; }
    /* P2_S06a 43.5-47.5: every phone in the garage buzzes and lights at once; the team looks down at them, faces lit from below */
    if (t < 47.5){ const lt = t - 43.5; garage(t, dt, snap); const up = sm(.25, .9, lt); teamAt(t, dt, snap, up > .5 ? "phones" : "idle"); niaAt(t, dt, snap, up > .5 ? "phones" : "idle", 1);
      phones.forEach(p => { const on = lt > .35 + p.userData.delay; p.visible = up > .3; p.userData.light.intensity = on ? 1.2 : 0; const s = p.children[0] && p.children[0].userData ? null : null;
        p.position.x = -.01 + (on && lt < 1.6 ? sn(lt*90 + p.userData.delay*30)*.0025 : 0); });       // the buzz
      place(kag, KAG_S02.x, KAG_S02.z, -PI/2 + .42); pose(kag, "idle", t, null, "neutral", snap, dt); kadeIdle(t, dt, snap, V(3.6, 0, -4.4), .9, "flat");
      look(V(5.15, 1.45, -2.75), V(5.3, 1.22, -6.0), SH[9].mm, 0, .0016); grade({ con: .06, warm: -.3, sat: 1, vig: .14 }); focus(wp(nia.bones.head), .0015, .008); return; }
    /* P2_S06 47.5-53: ECU on Kagari's phone in his hand, oblique: RIFT: LAST TRAIN, CLASS B */
    if (t < 53){ const lt = t - 47.5; garage(t, dt, snap); teamAt(t, dt, snap, "phones"); niaAt(t, dt, snap, "phones", 1); phones.forEach(p => { p.visible = true; p.userData.light.intensity = 1.2; });
      place(kag, KAG_S02.x, KAG_S02.z, -PI/2 + .42); pose(kag, "phone", t, { upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0], head: [.38, 0, 0], neck: [.1, 0, 0] }, "worried", snap, dt);
      if (kag.props.phone) kag.props.phone.visible = true; kLight.intensity = 1.1; kadeIdle(t, dt, snap, V(3.6, 0, -4.4), .9, "flat");
      if (kphone){ kphone.updateMatrixWorld(true); const c = wp(kscr || kphone), q = new THREE.Quaternion(); (kscr || kphone).getWorldQuaternion(q);
        const n = V(0, 0, 1).applyQuaternion(q), up = V(0, 1, 0).applyQuaternion(q), rt = V(1, 0, 0).applyQuaternion(q), d = .34 - .03*sm(0, 1, lt/5.5);
        look(c.clone().addScaledVector(n, d).addScaledVector(rt, .1).addScaledVector(up, -.03), c.clone().addScaledVector(up, .005), SH[10].mm, -.12, .0007); focus(c, .006, .012); }
      grade({ con: .07, warm: -.35, sat: 1.02, vig: .2 }); return; }
    /* P2_S07 53-60: side two-shot. "Bring the car. And keep your lights off in there." Kade throws the keys, Kagari catches them */
    { const lt = t - 53; garage(t, dt, snap); teamAt(t, dt, snap, lt < 1.2 ? "phones" : "idle"); niaAt(t, dt, snap, "idle", 1);
      const toKag = yawTo(KADE_S07, KAG_S07), toKade = yawTo(KAG_S07, KADE_S07);
      place(kade, KADE_S07.x, KADE_S07.z, toKag); const wind = sm(3.4, 3.95, lt), rel = 4.0, fly = .55, after = sm(rel, rel + .35, lt);
      pose(kade, "idle", t, { upperArmR: [lerp(-.3, -.1, wind) - 1.25*after*(1 - sm(rel + .6, rel + 1.4, lt)) + .5*wind*(1 - after), 0, -.1], foreArmR: [lerp(-.9, -1.6, wind)*(1 - after) - .25*after, 0, 0], head: [.02, 0, 0], upperArmL: [.15, 0, .3], foreArmL: [-1.7, 0, 0], handL: [0, 0, -.4] },
        talk(lt, [[.6, 1.6], [2.0, 3.8]]) || "smirk", snap, dt);
      place(kag, KAG_S07.x, KAG_S07.z, toKade); const catchK = sm(rel + .2, rel + .5, lt), lower = sm(rel + 1.0, rel + 1.8, lt);
      pose(kag, "idle", t, { upperArmR: [lerp(-.2, -1.0, catchK) + .7*lower, 0, -.12], foreArmR: [lerp(-.4, -.7, catchK) + .2*lower, 0, 0], handR: [0, 0, 0], head: [-.04, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0] }, lt > rel + .6 ? "determined" : "flat", snap, dt);
      const inKade = lt < rel, inKag = lt >= rel + fly; kadeKeys.visible = inKade; kagKeys.visible = inKag; flyKeys.visible = !inKade && !inKag;
      if (flyKeys.visible){ const k = (lt - rel)/fly, a = wp(kade.bones.handR), b = wp(kag.bones.handR); flyKeys.position.copy(a.lerp(b, k)).add(V(0, sn(k*PI)*.45, 0)); flyKeys.rotation.set(k*9, k*4, 0); }
      const mid = KADE_S07.clone().lerp(KAG_S07, .5), dir = KAG_S07.clone().sub(KADE_S07).normalize(), perp = V(dir.z, 0, -dir.x);
      look(mid.clone().addScaledVector(perp, -2.9).add(V(0, 1.48, 0)), mid.clone().add(V(0, 1.22, 0)), SH[11].mm, 0, .0016); grade({ con: .05, warm: -.3, sat: 1, vig: .12 });
      focus(mid.clone().add(V(0, 1.3, 0)), .0012, .007); }
  };

  /* the points each shot is about, for the frame check (tools/episode-check.js) */
  const probe = id => { const h = r => wp(r.bones.head), fl = r => wp(r.group);
    return ({ P2_S01: { kagariHead: h(kag), crate: carried.position.clone(), hatch: V(6.2, 1.1, -4.1), kagariFeet: fl(kag) },
      P2_S02: { kagariHead: h(kag), kadeHead: h(kade), kadeHand: wp(kade.bones.handR), kagariChest: wp(kag.bones.chest), handToChest: +wp(kade.bones.handR).distanceTo(wp(kag.bones.chest)).toFixed(2), teamHead: h(team[1]) },
      P2_S03: { kadeHead: h(kade), keys: wp(kadeKeys) }, P2_S04: { flame: wp(YD.flame), kidHead: h(YD.kids[0]) }, P2_S04_kiosk: { screen: wp(KI.screen) }, P2_S04_chart: { screen: wp(CH.screen) }, P2_S04_slip: { line4: PS.line4() },
      P2_S05a: { niaHead: h(nia), team0: h(team[0]), team3: h(team[3]) }, P2_S05: { niaHead: h(nia) }, P2_S06a: { niaHead: h(nia), phone0: wp(phones[0]), team3: h(team[3]) },
      P2_S06: { phone: kscr ? wp(kscr) : null }, P2_S07: { kadeHead: h(kade), kagariHead: h(kag), kadeHand: wp(kade.bones.handR), kagariHand: wp(kag.bones.handR), keysFly: flyKeys.visible ? wp(flyKeys) : null, keysInHand: kagKeys.visible } })[id] || {}; };

  const black = t => (t < .15 ? 1 : 0) + (t > 59.2 ? sm(59.2, 60, t) : 0);
  return { title: "Dims carry", dur: 60, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, GA, car, kag, kade, nia, team,
    dispose(){ scene.remove(root); scene.fog = null; } };
};
