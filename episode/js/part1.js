/* ============================================================
   EPISODE 1, PART 1 · "The Butcher of Lantern Crossing" (~60 s), staged from shots.json P1_S01-P1_S08 (S06 split in two, Sam 12-12) and the bible (section 4).
   Bible wins on names and text: KAGARI (never Sam), 204 DEAD. Departures from the shot pack are listed in episode/README.md.
   Sets: EP.laundromat() at the world origin, EP.street() at x + 40, the archive crossing and Haru's archive photo in
   their own scenes, drawn into the CRT. Everything is a pure function of t, so scrubbing lands on the same frame as playing.
============================================================ */
EP.PARTS[1] = (ctx) => {
  const { scene, cam, renderer } = ctx, S = window.SHOTS ? SHOTS.shots.filter(s => s.part === 1 && s.variant === "primary") : [];
  const sm = TK.sm, lerp = TK.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const meta = id => S.find(s => s.id === id) || {};
  const shot = (id, t0, t1) => { const m = meta(id); return { id, t0, t1, mm: m.lens_mm, size: m.shot_size, label: `${id.replace("_", " ")}  ${m.shot_size || ""} ${m.lens_mm || ""} mm. ${(m.script_picture || "").replace(/\bSam\b/g, "Kagari").replace(/200 DEAD/g, "204 DEAD")}` }; };
  /* Sam's rule (12-12): every shot has to read on its own. P1_S06 is now two shots: a wide where the whole worker walks out, points
     the remote at the TV, the channel visibly changes (static, then CH 03 over the weather), and he goes back to work; then a medium
     on Kagari at the counter taking his keys and heading for the door. The part runs 59.5 s */
  const SH = [shot("P1_S01", 0, 3), shot("P1_S02", 3, 10), shot("P1_S03", 10, 18), shot("P1_S04", 18, 24), shot("P1_S05", 24, 32),
    Object.assign(shot("P1_S06", 32, 38.5), { mm: 28, size: "WS", label: "P1 S06  WS 28 mm. The counter worker walks out, points the remote at the TV and changes the channel without a look at Kagari, then goes back to his folding." }),
    { id: "P1_S06b", t0: 38.5, t1: 44.5, mm: 35, size: "MS", label: "P1 S06b  MS 35 mm. Kagari, unmoved, takes his keys off the counter and heads for the door." },
    shot("P1_S07", 44.5, 54.5), shot("P1_S08", 54.5, 59.5)];

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "part 1"; scene.add(root);
  const LA = EP.laundromat(), ST = EP.street(); root.add(LA.group, ST.group); ST.group.position.x = 40;
  if (TK.bake && !ctx.G.lite){ for (const g of [LA.group, ST.group]){ try { TK.bake(g, { res: 150 }); } catch (e) { console.warn("bake", e); } } }
  const POR = EP.portrait(), ARC = EP.archive();
  const news = EP.newsOverlay(), weather = EP.weatherTex();
  const scr = LA.scrMat.uniforms; scr.tOver.value = news;
  const kag = CAST.kagari(), wkr = CAST.crowd("laundry");
  const remote = PROP.remote(); remote.scale.setScalar(1.35); remote.position.set(0, -.08, .03); remote.rotation.set(-1.3, 0, 0); wkr.bones.handR.add(remote);
  // the on-screen channel number the old set shows for a moment after a change (so the change reads even without sound)
  const osd = TK.canvas(640, 480, (x, w, h) => { x.clearRect(0, 0, w, h); x.font = "bold 74px monospace"; x.textAlign = "right"; x.shadowColor = "rgba(0,0,0,.9)"; x.shadowBlur = 6; x.fillStyle = "#5dff7a"; x.fillText("CH 03", w - 52, 104); });
  const keys = PROP.keys(); keys.scale.setScalar(1.15);
  wkr.group.position.copy(LA.marks.workerAt); wkr.group.rotation.y = Math.atan2(1.0 - LA.marks.workerAt.x, -5.3 - LA.marks.workerAt.z); LA.group.add(wkr.group);
  for (const r of [kag, wkr]) r.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // the TV's reflection in Kagari's lenses (P1_S05): a dim mirrored copy of the picture over the glasses
  const glassesG = kag.group.getObjectByName("glasses"), refl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: POR.rt.texture, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }));
  refl.material.toneMapped = false; refl.visible = false;
  if (glassesG){ const bb = new THREE.Box3().setFromObject(glassesG); kag.group.updateMatrixWorld(true); const hb = kag.bones.head, inv = new THREE.Matrix4().copy(hb.matrixWorld).invert();
    const c = bb.getCenter(V()).applyMatrix4(inv), sz = bb.getSize(V()); refl.scale.set(-sz.x*.92, sz.y*.8, 1); refl.position.set(c.x, c.y, c.z + sz.z*.5 + .004); hb.add(refl); }

  /* ---------- helpers ---------- */
  const toLA = (x, y, z) => V(x, y, z), toST = (x, y, z) => V(x + 40, y, z);
  const tvC = V(), tvN = V(), tvU = V(), q = new THREE.Quaternion();
  const tvFrame = () => { const s = LA.tv.userData.screen; s.updateMatrixWorld(true); s.getWorldPosition(tvC); s.getWorldQuaternion(q); tvN.set(0, 0, 1).applyQuaternion(q); tvU.set(0, 1, 0).applyQuaternion(q); };
  const scrW = .58*.72, scrH = .46*.66; // PROP.crt screen size
  /* look(): the camera from pos toward at on an mm lens. hh is a handheld amount in radians: a few slow sines on pan, tilt and roll,
     never repeating within a shot, so the frame breathes like an operator's shoulder and still lands on the same picture when scrubbed */
  let T = 0; const sn = Math.sin;
  const look = (pos, at, mm, roll = 0, hh = 0) => { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(at);
    if (hh){ cam.rotateY(hh*(sn(T*.83 + 1.1)*.55 + sn(T*1.91 + .3)*.3 + sn(T*4.7)*.08)); cam.rotateX(hh*(sn(T*1.07 + 2.2)*.5 + sn(T*2.33)*.28 + sn(T*5.9 + 1)*.07)); roll += hh*.6*(sn(T*.61 + .7)*.7 + sn(T*1.7)*.3); }
    if (roll) cam.rotateZ(roll); if (mm){ cam.fov = EP.fov(mm); cam.updateProjectionMatrix(); } };
  /* focus: put the depth of field on a world point (its distance along the lens axis), ap = how shallow, mb = the most blur */
  const camDir = V(), focus = (p, ap = .003, mb = .01) => { if (!p){ PLAYER.dof(0); return; } cam.updateMatrixWorld(true); cam.getWorldDirection(camDir); PLAYER.dof(Math.max(.2, p.clone().sub(cam.position).dot(camDir)), ap, mb); };
  const grade = o => PLAYER.grade(o);
  const pose = (rig, name, t, bones, face, snap, dt) => { rig.exprLock = face || null; const a = driveRig(rig, name, t, snap ? 1 : Math.max(dt, 1/60)); if (bones){ const k = 1; // overrides are already smooth functions of t, so they land exactly
      for (const n in bones){ const b = rig.bones[n]; if (!b) continue; const v = bones[n]; b.rotation.x += (v[0] - b.rotation.x)*k; b.rotation.y += (v[1] - b.rotation.y)*k; b.rotation.z += (v[2] - b.rotation.z)*k; } }
    return a; };
  const place = (rig, set, x, y, z, yaw) => { if (rig.group.parent !== set.group) set.group.add(rig.group); rig.group.position.set(x, y, z); rig.group.rotation.set(0, yaw, 0); rig.group.visible = true; };
  const sitOn = (rig, seatY) => { rig.group.updateMatrixWorld(true); const hp = V(); rig.bones.thighL.getWorldPosition(hp); const parentY = rig.group.parent ? rig.group.parent.getWorldPosition(V()).y : 0; rig.group.position.y += (seatY + .07) - (hp.y - parentY); };
  const holdKeys = (inHand) => { if (inHand){ if (keys.parent !== kag.bones.handR){ kag.bones.handR.add(keys); keys.position.set(.01, -.085, .02); keys.rotation.set(.4, 0, 1.2); } }
    else { if (keys.parent !== LA.group) LA.group.add(keys); keys.position.copy(LA.marks.keysAt); keys.rotation.set(-PI/2, 0, .6); } };
  const setLoc = (where) => { LA.group.visible = where === "in"; ST.group.visible = where === "out";
    scene.fog = where === "out" ? (ctx._fogOut || (ctx._fogOut = new THREE.FogExp2(TK.lin("#0c1220"), .02))) : null;
    if (TK.setFog) TK.setFog(where === "out", .03, .25, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    TK.LOOK.wet.value = where === "out" ? 1 : .35; };
  const lens = (o) => { const P = PLAYER.post; if (!P || !P.lens) return; const L = P.lens.uniforms; L.uWet.value = o.wet || 0; L.uSheet.value = o.sheet || 0; L.uDrops.value = o.drops || 0; L.uStreak.value = o.streak ?? .35; L.uHal.value = o.hal ?? .55; L.uSheetCol.value.set(.32, .38, .5); L.uShaft.value = 0; };
  let lastPic = null;
  const tvPic = (which, t) => { // what the CRT shows: the news (Haru's archive photo + banner), the archive footage, the weather, or nothing
    if (which === "news"){ POR.render(renderer, t); scr.tPic.value = POR.rt.texture; scr.tOver.value = news; scr.uOver.value = 1; scr.uArchive.value = 0; }
    else if (which === "archive"){ scr.tPic.value = ARC.rt.texture; scr.uOver.value = 0; scr.uArchive.value = 1; }
    else if (which === "weather"){ scr.tPic.value = weather; scr.uOver.value = 0; scr.uArchive.value = 0; }
    lastPic = which; };

  /* the archive photo's glasses on the TV glass (for the P1_S05 match cut): where they sit on the screen and how wide they look */
  const haruGl = (() => { const g = POR.rig.group.getObjectByName("glasses"); const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(V()), a = V(bb.min.x, c.y, c.z), b = V(bb.max.x, c.y, c.z);
    POR.cam.updateMatrixWorld(true); const p = c.clone().project(POR.cam), pa = a.project(POR.cam), pb = b.project(POR.cam);
    return { u: p.x*.5 + .5, v: p.y*.5 + .5, w: Math.abs(pb.x - pa.x)*.5 }; })();       // w: share of the screen width
  const kagGlW = glassesG ? new THREE.Box3().setFromObject(glassesG).getSize(V()).x : .14; // measured now, while the rig stands unturned at the origin
  const kagGl = () => { kag.group.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(glassesG); return { c: bb.getCenter(V()), w: kagGlW }; };

  /* ---------- the cards: part tag and the quiet title over the first image; the end slate ---------- */
  const cards = [
    { id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 1</b><span>The Butcher of Lantern Crossing</span></div><div class="title"><i>AFTERLIGHT</i><span>Episode 1</span><b>The Last Train</b></div>` },
  ];
  const captions = [
    { t0: 3.5, t1: 9.0, who: "NEWS ANCHOR", line: "Ten years ago tonight, Haru Ishida drove into the Lantern Crossing rift." },
    { t0: 10.5, t1: 13.1, who: "NEWS ANCHOR", line: "Two hundred and four people died." },
    { t0: 13.1, t1: 16.6, who: "NEWS ANCHOR", line: "Police still list Ishida as missing." },
    { t0: 18.0, t1: 21.6, who: "NARRATOR", line: "He got tested at thirteen, same as everybody." },
    { t0: 22.3, t1: 27.6, who: "NARRATOR", line: "Stood in line behind a girl who set her own sleeve on fire." },
    { t0: 28.2, t1: 31.4, who: "NARRATOR", line: "The machine gave him a card with nothing on it." },
    { t0: 31.6, t1: 34.6, who: "NARRATOR", line: "He still keeps it in his wallet." },
    { t0: 55.5, t1: 58.9, who: "NEWS ANCHOR, FROM THE TV INSIDE", line: "…the vehicle was never recovered." }];
  /* the sound (Sam's files, ASSESTS-MAX audio/ep01): the news anchor's three lines from the TV, the laundromat bed (rain on the glass,
     washers, the tube hum), the remote, the static, the keys; outside the rain opens up, the car door, the engine, the motif. The
     the narrator is Bill (Sam's pick, test C settings: Eleven v4, stability 40%, similarity 75%, [warm, slow]). lp = a low-pass, for a TV speaker or a closed window */
  const fade = (a, b, c, d) => t => sm(a, b, t)*(1 - sm(c, d, t));
  const sounds = [
    { src: "sfx/rain", t0: 0, t1: 44.5, loop: true, lp: 1400, vol: t => .2*fade(0, 1.2, 43.9, 44.5)(t) },
    { src: "sfx/washer", t0: 0, t1: 44.5, loop: true, vol: t => .09*fade(.6, 2.5, 43.9, 44.5)(t) },
    { src: "sfx/hum", t0: 0, t1: 44.5, loop: true, vol: t => .06*fade(.3, 1.6, 43.9, 44.5)(t) },
    { src: "sfx/static", t0: .2, vol: .22, lp: 5000 },                                   // the CRT warming up
    { src: "vo/A01_v2.mp3", t0: 3.5, vol: 1, lp: 4200 }, { src: "vo/A02_v2.mp3", t0: 10.5, vol: 1, lp: 4200 },
    { src: "vo/N01_v2.mp3", t0: 18, vol: 1 },                                                  // narrator (Bill, test C take): lines 1 and 2
    { src: "vo/N02a_v2.mp3", t0: 28.2, vol: 1.25 }, { src: "vo/N02b_v2.mp3", t0: 31.6, vol: 1.25 },        // narrator lines 3 and 4 (Bill, s40, 12-12 take, split per line)
    { src: "sfx/click", t0: 35.4, vol: .8 }, { src: "sfx/static", t0: 35.42, vol: .45, lp: 5000 },
    { src: "sfx/keys", t0: 41.45, vol: .85 },
    { src: "sfx/rain", t0: 44.5, t1: 59.5, loop: true, vol: t => .4*fade(44.5, 44.9, 58.7, 59.5)(t) },
    { src: "sfx/door", t0: 47.0, vol: .7 }, { src: "sfx/door", t0: 49.4, vol: .55, lp: 2500 },
    { src: "sfx/engine", t0: 50.0, t1: 59.5, loop: true, vol: t => .5*fade(50, 50.3, 58.7, 59.5)(t) },
    { src: "sfx/motif", t0: 52.1, vol: .55 },
    { src: "vo/A03_v2.mp3", t0: 55.5, vol: .55, lp: 2000 }];                              // faint, from the TV inside
  const cues = [ // sound cues from shots.json (ids as in the shot pack); shown as marks, the page plays no sound (DECISIONS: no sound)
    { t: 0, id: "1.1", label: "rain on the window", hold: 3 }, { t: .4, id: "1.16", label: "title sting", hold: 2 }, { t: 1.2, id: "1.2", label: "laundromat hum", hold: 2.5 },
    { t: 3, id: "1.3", label: "news room tone" }, { t: 10, id: "1.4", label: "archive footage audio" }, { t: 15.2, id: "1.5", label: "pop-up headlights drive into the rift", hold: 2.6 },
    { t: 18, id: "1.6", label: "slow push-in" }, { t: 24, id: "1.7", label: "match cut, the glasses", hold: 1.8 }, { t: 35.4, id: "1.9", label: "remote click", hold: 1.6 },
    { t: 41.4, id: "1.10", label: "keys picked up", hold: 1.8 }, { t: 44.5, id: "1.11", label: "outside, rain and street" }, { t: 50, id: "1.12", label: "engine starts", hold: 2 },
    { t: 51.3, id: "1.13", label: "pop-up headlights flip open", hold: 2 }, { t: 52.1, id: "1.14", label: "motif, three soft notes", hold: 2.6 }, { t: 54.5, id: "1.15", label: "the TV voice, heard from the car", hold: 3 }];

  /* ---------- per shot ---------- */
  const seatYaw = -2.62; // Kagari on the chair, turned toward the TV in the north-west corner
  function inside(t, dt, snap, power){ setLoc("in");
    const pw = power ?? 1, flick = 1 + Math.sin(t*23)*.03 + (Math.sin(t*7.1) > .97 ? -.15 : 0);
    scr.uPower.value = pw; LA.L.crt.intensity = 2.6*sm(.15, .9, pw)*flick*(lastPic === "weather" ? .8 : 1); LA.L.crt.color.copy(TK.lin(lastPic === "weather" ? "#7fc0b0" : "#8fb4ff"));
    LA.L.tube.intensity = 1.3*sm(.3, 1, pw); LA.L.street.intensity = 4.5; LA.update(t); if (LA.across) LA.across.pass(-1);
    lens({ wet: .15, sheet: 0, drops: 0, streak: .25 }); }
  function seatKagari(t, dt, snap){ place(kag, LA, LA.marks.chair.x, 0, LA.marks.chair.z + .05, seatYaw); holdKeys(false);
    pose(kag, "sit", t, { head: [-.26, .05, 0], neck: [-.08, 0, 0], upperArmL: [-.3, 0, .08], foreArmL: [-.95, 0, 0], upperArmR: [-.3, 0, -.08], foreArmR: [-.95, 0, 0], spine: [.08 + sn(t*1.45)*.012, sn(t*.37)*.01, 0] }, (t % 4.3) < .13 ? "closed" : "flat", snap, dt);
    if (snap) sitOn(kag, LA.marks.chair.y); }
  function worker(t, dt, snap, aim, at, yaw, act){ // the counter worker, remote up toward the TV (aim 0..1), never looking at Kagari
    wkr.group.position.copy(at || LA.marks.workerAt); wkr.group.rotation.y = yaw ?? Math.atan2(1.0 - LA.marks.workerAt.x, -5.3 - LA.marks.workerAt.z);
    if (act === "walk"){ pose(wkr, "walk", t, { head: [-.04, 0, 0] }, "flat", snap, dt); return; }
    pose(wkr, "idle", t, { upperArmR: [lerp(-.2, -1.5, aim), 0, lerp(-.08, .04, aim)], foreArmR: [lerp(-.3, -.06, aim), 0, 0], handR: [lerp(0, -.25, aim), 0, 0], head: [-.12 - .1*aim + sn(t*.53)*.02, .05 + sn(t*.29 + 1)*.04, 0], spine: [sn(t*1.3)*.01, 0, sn(t*.41)*.022] }, "flat", snap, dt); } // breath and a slow weight shift

  const apply = (t, dt, snap) => { T = t;
    refl.visible = false; kag.group.visible = false;
    /* P1_S01 0-3: black, one CRT glows in the dark laundromat, rain on the window. Strong silhouette for the first two seconds */
    if (t < 3){ const pw = sm(.15, 1.5, t); tvPic("news", t); inside(t, dt, snap, pw); seatKagari(t, dt, snap); kag.group.visible = false; worker(t, dt, snap, 0);
      tvFrame(); look(toLA(2.1, 1.4, -1.0), V(tvC.x - .1, tvC.y - .85, tvC.z), SH[0].mm, 0, .0012); grade({ con: .05, warm: -.7, vig: .1, sat: .92 }); focus(null); return; }
    /* P1_S02 3-10: CU on the CRT, the news, red BREAKING banner, Haru's archive photo in his red glasses, 204 DEAD */
    if (t < 10){ const k = (t - 3)/7; tvPic("news", t); inside(t, dt, snap, 1); worker(t, dt, snap, 0); tvFrame();
      const d = 1.62 - k*.06; look(tvC.clone().addScaledVector(tvN, d).addScaledVector(tvU, -.02), tvC.clone().addScaledVector(tvU, -.035), SH[1].mm, 0, .0016); grade({ con: .03, warm: -.35, sat: 1.04, vig: .06 }); focus(tvC, .004, .009); return; }
    /* P1_S03 10-18: the archive footage through the CRT glass: rain, the crossing signal, the hatchback's pop-ups drive into violet */
    if (t < 18){ const k = (t - 10)/8; ARC.set(k, t, snap ? .5 : dt); ARC.render(renderer); tvPic("archive", t); inside(t, dt, snap, 1); worker(t, dt, snap, 0); tvFrame();
      const d = 1.02 - k*.04; look(tvC.clone().addScaledVector(tvN, d), tvC.clone().addScaledVector(tvU, .005), SH[2].mm, 0, .0013); grade({ con: .06, warm: -.5, sat: .96, vig: .12, lift: -.004 }); focus(tvC, .005, .009); return; }
    /* P1_S04 18-24: slow push across the laundromat, washers turning, a figure on the plastic chairs with the face hidden */
    if (t < 24){ const k = sm(0, 1, (t - 18)/6); tvPic("news", t); inside(t, dt, snap, 1); seatKagari(t, dt, snap); worker(t, dt, snap, 0);
      const head = V(); kag.bones.head.getWorldPosition(head); const p0 = toLA(5.8, 1.4, -1.6), p1 = p0.clone().lerp(head, .42); p1.y = 1.32;
      if (LA.across) LA.across.pass(t > 19.2 && t < 22.4 ? (t - 19.2)/3.2 : -1);   // a car goes by outside, its lights sweep the room
      look(p0.clone().lerp(p1, k), V(lerp(3.4, head.x, k), lerp(1.2, head.y - .05, k), lerp(-3.4, head.z, k)), SH[3].mm, 0, .0009); grade({ con: .04, warm: -.25, sat: .98, vig: .08 }); focus(head, .0016, .008); return; }
    /* P1_S05 24-32: the match cut. First the glasses in the archive photo on the TV, then the same glasses on Kagari, bridge on the same point */
    if (t < 32){ tvPic("news", t); inside(t, dt, snap, 1); seatKagari(t, dt, snap); worker(t, dt, snap, 0); tvFrame();
      const G1 = kagGl(), vfov = EP.fov(SH[4].mm)*Math.PI/180, hfov = 2*Math.atan(Math.tan(vfov/2)*cam.aspect), share = .78; // the glasses fill about three quarters of the frame width, on the TV and on Kagari alike
      const db = G1.w/share/(2*Math.tan(hfov/2)), up = V(0, 1, 0), lift = Math.tan(vfov/2)*.16;
      if (t < 25.7){ // archive lead: the glasses on the TV glass
        const right = V().crossVectors(tvU, tvN).normalize(), gp = tvC.clone().addScaledVector(right, (haruGl.u - .5)*scrW).addScaledVector(tvU, (haruGl.v - .5)*scrH);
        const da = (haruGl.w*scrW)/share/(2*Math.tan(hfov/2)); look(gp.clone().addScaledVector(tvN, da), gp.clone().addScaledVector(tvU, -lift*da), SH[4].mm, 0, .0006); grade({ con: .05, warm: -.3, vig: .14 }); focus(gp, .005, .01); return; }
      kag.group.visible = true; refl.visible = true;
      const hq = new THREE.Quaternion(); kag.bones.head.getWorldQuaternion(hq); const fwd = V(0, 0, 1).applyQuaternion(hq).normalize();
      const drift = (t - 25.7)*.004; look(G1.c.clone().addScaledVector(fwd, db - drift), G1.c.clone().addScaledVector(up, -lift*db), SH[4].mm, 0, .0006); grade({ con: .05, warm: -.3, vig: .14 }); focus(G1.c, .007, .011); return; }
    /* P1_S06 32-38.5: the whole worker in a wide. He walks out from behind the counter, stops, points the remote at the TV; static,
       CH 03 over the weather; he lowers it and goes off to the folding table. Kagari stays in his chair, back to us, doesn't react */
    if (t < 38.5){ const lt = t - 32, click = 3.4; tvPic(lt < click ? "news" : "weather", t); scr.uStatic.value = lt >= click && lt < click + .32 ? 1 - (lt - click)/.4 : 0;
      inside(t, dt, snap, 1); if (lt >= click + .25 && lt < click + 2.6){ scr.tOver.value = osd; scr.uOver.value = Math.min(1, (click + 2.6 - lt)/.3); }
      seatKagari(t, dt, snap); kag.group.visible = true;
      const A = V(5.55, 0, -1.15), B = V(5.3, 0, -3.55), C = V(6.95, 0, -4.2), toTV = Math.atan2(1.0 - B.x, -5.3 - B.z), ab = Math.atan2(B.x - A.x, B.z - A.z), bc = Math.atan2(C.x - B.x, C.z - B.z);
      const aim = sm(2.45, 3.1, lt)*(1 - sm(4.4, 4.95, lt));
      if (lt < 2.0) worker(t, dt, snap, 0, A.clone().lerp(B, lt/2.0), ab, "walk");
      else if (lt < 5.15) worker(t, dt, snap, aim, B, lerp(ab, toTV, sm(2.0, 2.4, lt)) + lerp(0, Math.atan2(Math.sin(bc - toTV), Math.cos(bc - toTV)), sm(4.85, 5.15, lt)));
      else worker(t, dt, snap, 0, B.clone().lerp(C, clamp((lt - 5.15)/1.35)), bc, "walk");
      remote.rotation.z = lt > click - .05 && lt < click + .12 ? .08 : 0; // the thumb press
      const wh = V(); wkr.bones.head.getWorldPosition(wh);
      look(toLA(7.6, 1.55, -2.3), toLA(3.0, 1.3, -4.2), SH[5].mm, 0, .0018); grade({ con: .04, warm: -.2, sat: 1, vig: .1 }); focus(wh, .0016, .008); return; }
    /* P1_S06b 38.5-44.5: Kagari at the counter, his face seen. He takes the keys, turns and heads for the door; a car goes by outside */
    if (t < 44.5){ const lt = t - 38.5; tvPic("weather", t); scr.uStatic.value = 0; inside(t, dt, snap, 1); worker(t, dt, snap, 0, V(7.15, 0, -3.9), PI/2);
      kag.group.visible = true; const reach = sm(1.3, 2.9, lt), lift = sm(3.1, 4.1, lt), turn = sm(4.1, 4.6, lt); holdKeys(lt > 2.95);
      if (lt < 4.6){ place(kag, LA, 6.2, 0, -1.92, lerp(0, -PI/2, turn));
        pose(kag, "idle", t, { upperArmR: [lerp(-.05, -1.05, reach) + lift*.75, -.15, lerp(-.1, .1, reach)], foreArmR: [lerp(-.25, -.35, reach) - lift*.5, 0, 0], handR: [lerp(0, .5, reach) - lift*.4, 0, 0], spine: [lerp(0, .22, reach) - lift*.22, 0, 0], head: [lerp(.15, .02, lift), 0, 0] }, "flat", snap, dt); }
      else { const w = clamp((lt - 4.6)/1.4); place(kag, LA, lerp(6.2, 5.15, w), 0, lerp(-1.92, -2.3, w), -PI/2 - .25*w); pose(kag, "walk", t, { head: [.05, 0, 0] }, "flat", snap, dt); }
      if (LA.across) LA.across.pass(lt > 2.4 && lt < 5.2 ? (lt - 2.4)/2.8 : -1, true);   // another car, the other way, as he takes the keys
      const hand = V(), hd = V(); kag.bones.handR.getWorldPosition(hand); kag.bones.head.getWorldPosition(hd);
      look(toLA(4.7, 1.45, -.95), toLA(6.1, 1.2, -1.7), SH[6].mm, 0, .002); grade({ con: .04, warm: -.15, sat: 1, vig: .1 }); focus(lt < 3.6 ? hand : hd, .0032, .01); return; }
    /* P1_S07 44.5-54.5: outside in the rain, the same red hatchback, older. Kagari gets in, the engine starts, the pop-up headlights flip open */
    if (t < 54.5){ const lt = t - 44.5; setLoc("out"); scr.uStatic.value = 0; ST.update(t, snap ? 1 : dt);
      lens({ wet: .75, sheet: .55, drops: .0, streak: .55, hal: .7 });
      const walk = clamp(lt/2.6), turn = sm(2.6, 3.2, lt), sit = sm(3.3, 4.6, lt);
      const px = lerp(6.4, 3.45, walk), pz = lerp(-4.12, -3.98, walk), seat = seatST;
      ST.car.door(-1, sm(2.5, 3.2, lt) - sm(4.7, 5.3, lt)); ST.L.dome.intensity = .9*sm(2.6, 3.0, lt)*(1 - .6*sm(5.2, 6.4, lt)); // the dome light comes on with the door
      if (sit < .02){ place(kag, ST, px, 0, pz, walk < 1 ? -PI/2 : lerp(-PI/2, 0, turn)); const up = sm(2.55, 2.95, lt)*(1 - sm(3.02, 3.3, lt)); pose(kag, walk < 1 ? "walk" : "idle", t, { head: [.05 - .42*up, -.1*up, 0], neck: [-.12*up, 0, 0] }, "neutral", snap, dt); } // a beat: he looks up into the rain before he gets in
      else if (sit < .995){ place(kag, ST, lerp(3.45, seat.x, sit), lerp(0, seat.y, sit), lerp(-3.98, seat.z, sit), lerp(0, -PI/2, sit)); pose(kag, "drive", t, null, "flat", snap, dt); }
      else { kag.exprLock = "flat"; ST.car.seatRig(kag, "drive", t); }
      kag.group.visible = true;
      const run = lt > 5.5, lit = lt > 6.8; EP.lights(ST.car, lit);
      ST.car.group.position.y = run ? Math.sin(t*61)*.0035 + (lt < 6.0 ? Math.sin((lt - 5.5)*25)*.012*(6 - lt)*2 : 0) : 0;
      if (snap) ST.car.update(t, 1); headlamps(lit, snap); // a seek lands with the lamps already where they would be
      look(toST(.15, .6, .65), toST(3.5, 1.12, -3.3), SH[7].mm, 0, .0026); grade({ con: .07, warm: -.6, sat: .94, vig: .12, lift: -.003 });
      const hd = V(); kag.bones.head.getWorldPosition(hd); focus(hd, .0022, .009); return; }
    /* P1_S08 50-55: hold on the headlight in the rain. From inside, faint, the TV: the vehicle was never recovered */
    { setLoc("out"); ST.update(t, snap ? 1 : dt); lens({ wet: .85, sheet: .4, drops: .35, streak: .7, hal: .8 });
      kag.group.visible = true; kag.exprLock = "flat"; ST.car.seatRig(kag, "drive", t); ST.car.door(-1, 0); ST.L.dome.intensity = .35;
      EP.lights(ST.car, true); ST.car.group.position.y = Math.sin(t*61)*.003; if (snap) ST.car.update(t, 1); headlamps(true, snap);
      const pod = podPos(1); const lt = t - 54.5; look(toST(.42 - lt*.012, .44, -1.08), V(pod.x, pod.y - .04, pod.z), SH[8].mm, 0, .0018); grade({ con: .08, warm: -.45, sat: .96, vig: .16 }); focus(pod, .006, .011); }
  };
  const podPos = s => { ST.car.group.updateMatrixWorld(true); return ST.car.lampWorld(s, V()); }; // the lit lamp's centre, in world space
  // where Kagari's rig stands once he is in the driver's seat, in the street set's space (the walk-in eases to it, then the car holds him)
  const seatST = (() => { ST.group.updateMatrixWorld(true); ST.car.seatRig(kag, "drive", 0); kag.group.updateMatrixWorld(true);
    const p = ST.group.worldToLocal(kag.group.getWorldPosition(V())); ST.car.group.remove(kag.group); return p; })();
  function headlamps(on, snap){ ST.L.head.forEach((sp, i) => { const s = i ? 1 : -1, p = podPos(s); sp.position.copy(p); const f = V(s*.5, .7, 9).applyMatrix4(ST.car.group.matrixWorld); sp.target.position.copy(f); sp.target.updateMatrixWorld();
    sp.position.sub(ST.group.position); sp.target.position.sub(ST.group.position); sp.intensity = on ? 7 : 0; }); }

  const black = t => (t < .15 ? 1 : 0) + (t > 58.7 ? sm(58.7, 59.5, t) : 0);
  return { title: "The Butcher of Lantern Crossing", dur: 59.5, shots: SH, captions, cues, sounds, cards, black, apply, root, LA, ST, ARC, POR, kag, wkr, keys,
    dispose(){ scene.remove(root); } };
};
