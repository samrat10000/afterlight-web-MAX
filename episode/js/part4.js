/* ============================================================
   EPISODE 1, PART 4 · "The last train" (55 s), staged from SCRIPT.md v2.1 (Part 4) and SOUND_CUES.md (Claude, 12-12).
   11:58 pm. The last train stands at the crossing in the rain; its windows go violet one car at a time, the crossing bell slows
   and stops, and the power dies. The team walks in through the open door; the air in front of the cab tears and Kagari drives
   the car along the rails into it. Inside: a carriage that goes on forever, upside down, the rain falling UP through broken
   windows. Kade: "Boss dies, door opens. Till then nobody leaves. Stay behind the car." Flashlights; one beam lands on
   something huge and it comes toward the light. Every light goes off. Breathing. Kade whispers, then looks at Kagari's car.
   Sam's rule (12-12): every shot reads on its own, so the script's six beats are told in twelve shots.
   The narrator's line (N05) isn't recorded yet: it's on screen as a caption, and the file slot vo/N05_v2.mp3 is wired.
   Kade's lines are Sam's takes K04_v2 and K05_v2. The world is a pure function of t; each shot only places the camera.
============================================================ */
EP.PARTS[4] = (ctx) => {
  const { scene, cam } = ctx, K = EP.K3(ctx), { V, sn, PI, clamp, sm, lerp } = K, cs = Math.cos;
  const shot = (id, t0, t1, mm, size, label) => ({ id, t0, t1, mm, size, label });
  const SH = [
    shot("P4_S01", 0, 6.2, 28, "WS", "P4 S01  WS 28 mm. 11:58 pm, rain. The last train stands at the crossing. Its windows go violet one car at a time; the bell slows, stops; the power dies."),
    shot("P4_S02", 6.2, 9.4, 40, "MS", "P4 S02  MS 40 mm. The team walks up the platform into the open door, violet light on their faces. Narrator."),
    shot("P4_S02b", 9.4, 12.2, 35, "WS", "P4 S02b  WS 35 mm. The air in front of the cab tears open. Kagari drives the car off the road, along the rails, into it."),
    shot("P4_S03", 12.2, 15, 24, "WS", "P4 S03  WS 24 mm. Inside: a carriage that goes on forever, upside down. Seats on the ceiling, rain falling up."),
    shot("P4_S03b", 15, 19.8, 50, "MS", "P4 S03b  MS 50 mm. Kade to the team: \"Boss dies, door opens. Till then nobody leaves. Stay behind the car.\""),
    shot("P4_S04", 19.8, 25, 85, "CU", "P4 S04  CU 85 mm. Nia at a broken window, the rain rising past her face."),
    shot("P4_S05", 25, 30, 35, "MS", "P4 S05  MS 35 mm. Flashlights on, one after another. The beams sweep the dark down the car."),
    shot("P4_S05b", 30, 35, 85, "WS", "P4 S05b  WS 85 mm. One beam lands on something huge. Six warm lights wake in it, and it comes toward the light."),
    shot("P4_S06", 35, 37.2, 35, "MS", "P4 S06  MS 35 mm. Over their shoulders: the lights go out one by one. Far down the car, six warm lights stay."),
    shot("P4_S06c", 37.2, 40, 70, "CU", "P4 S06c  CU 70 mm. Nia in the dark behind the car, breathing."),
    shot("P4_S06b", 40, 45, 24, "WS", "P4 S06b  WS 24 mm, low. All of them crouched behind the car. It has stopped, down the car, and waits."),
    shot("P4_S07", 45, 50.2, 70, "CU", "P4 S07  CU 70 mm. Kade, a whisper: \"Lights off. Everybody. ...They go for light. And noise.\""),
    shot("P4_S07b", 50.2, 55, 50, "MS", "P4 S07b  MS 50 mm. Kade looks at Kagari's car.")];
  const CUT = 12.2; // the cut inside

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "part 4"; scene.add(root);
  const EX = EP.trackNight(), IN = EP.riftCarriage(); root.add(EX.group, IN.group);
  const sky = EP.skyDome({ night: true, cover: .96, lo: "#0d0f17", hi: "#191c28", hor: "#1c1f2e", deep: "#05060a", glow: "#2b1d3a" }); EX.group.add(sky.mesh);
  const kag = CAST.kagari(), kade = CAST.kade(), nia = CAST.nia(), run = ["halcyonA", "halcyonB", "halcyonB"].map(k => CAST.crowd(k)), team = [kade, nia, ...run];
  for (const r of [kag, ...team]){ root.add(r.group); r.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.noFx = true; }
  run.slice(0, 2).forEach(r => { if (r.props.flashlight) return; const w = new THREE.Group(), f = PROP.flashlight(); f.rotation.x = -PI/2; f.position.set(0, -.08, .02); w.add(f); r.bones.handR.add(w); w.visible = false; r.props.flashlight = w; });
  const car = VEH.hatch(); car.setState("normal"); car.lightsOn(false); root.add(car.group); car.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const dome = new THREE.PointLight(TK.lin("#ffd7a3"), 0, 1.9, 2); car.cabin.add(dome);
  const wheels = []; car.group.children.forEach(c => { if (c.name === "wheel") wheels.push(c); });
  const col = CRE.collector(), CS = .75; col.group.scale.setScalar(CS); root.add(col.group); col.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const colL = new THREE.PointLight(TK.lin("#ffb35a"), 0, 16, 1.5); root.add(colL);
  // the flashlights: a spot that lights what it finds, a fake volume beam, a hot lens
  const torch = (r, tOn, tOff) => { const sp = new THREE.SpotLight(TK.lin("#fff3dc"), 0, 60, .2, .55, 1.1); root.add(sp, sp.target);
    const beam = EP.beam(1.2, .03, "#fff3dc"); root.add(beam.group); const lens = FX.sprite(FX.glowTex(), "#fff6e0", .2); lens.userData.halo = true; root.add(lens); return { r, sp, beam, lens, tOn, tOff }; };
  const TOR = [torch(nia, 25.4, 35.2), torch(run[0], 25.8, 36.2), torch(kade, 26.1, 35.85), torch(run[1], 26.5, 35.55)];
  const fogEx = new THREE.FogExp2(TK.lin("#0b0f1c"), .019), fogIn = new THREE.FogExp2(TK.lin("#120a1f"), .026);

  /* ---------- the outside: the clock of the train, the bell, the door, the tear ---------- */
  const VIO = [3.7, 2.8, 1.9, 1.0]; // when each car goes violet (cab first in the list, the far car first in time)
  function outsideAt(t){ const S = EX.S; VIO.forEach((v, k) => { S.violet[k] = clamp((t - v)/.35); });
    S.bell = t < 5.45; S.door = sm(5.95, 6.5, t); S.open = sm(9.0, 10.2, t); EX.L.cabLamp.intensity = t < 5.45 ? 3 : 0; }

  /* ---------- the car: the road, a turn onto the rails, into the tear (9.4-11.9); parked in the carriage after the cut ---------- */
  const road = new THREE.CatmullRomCurve3([V(3.55, 0, 9.4), V(3.55, 0, 5.6), V(3.5, .02, 3.0), V(3.05, .18, 1.15), V(2.2, .3, .2), V(.8, .3, 0), V(-1.2, .3, 0)]);
  const roadLen = road.getLength();
  function carAt(t, dt){ if (t < CUT){ const k = clamp((t - 9.4)/2.5), u = k*k*(3 - 2*k)*.35 + k*.65, p = road.getPointAt(u), tg = road.getTangentAt(u);
      car.group.position.copy(p); car.group.rotation.set(0, Math.atan2(tg.x, tg.z), 0); car.update(t, dt); const dist = u*roadLen; wheels.forEach(w => { w.children[0].rotation.x = dist/.3; });
      car.group.visible = t > 9.3 && p.x > EX.NOSE - 2.2; dome.intensity = .45; }
    else { car.group.position.set(0, 0, 0); car.group.rotation.set(0, PI, 0); car.update(t, dt); car.group.visible = true; dome.intensity = t < 35.4 ? .4 : .22; }
    kag.exprLock = t < CUT ? "determined" : t < 30.4 ? "worried" : "fear"; car.seatRig(kag, "drive", t); kag.group.visible = car.group.visible;
    const B = kag.bones; if (t > CUT){ B.head.rotation.y = t < 30.4 ? .25*sn(t*.6) : t < 45 ? 0 : -.35*sm(50.6, 51.6, t); B.head.rotation.x = t > 35.4 && t < 45 ? .1 : 0; }
    K.eyes(kag, t > 50.6 ? -.8 : 0, 0); }

  /* ---------- the Collector: asleep far down the car; the beam wakes it (30.4); it crawls toward the light; the lights go; it stops ---------- */
  const colZ = t => -46 + 16*sm(31.0, 36.4, t) + 3.2*sm(36.4, 39.6, t);
  const colHead = t => V(0, 1.68, colZ(t) + 2.75);
  function collectorAt(t){ const on = t >= CUT; col.group.visible = on; colL.visible = on; if (!on) return;
    col.setState(t < 30.4 ? "idle" : t < 31.0 ? "pulse" : t < 37.8 ? "crawl" : "idle"); col.group.position.set(0, 0, colZ(t)); col.group.rotation.set(0, sn(t*.21)*.05 + (t > 40 ? .1*sn(t*.4) : 0), 0); col.update(t);
    colL.position.set(0, 1.9, colZ(t) + 1.2); colL.intensity = t < 30.4 ? 1.1 : 2.6 + .8*sn(t*3); }

  /* ---------- the people ---------- */
  const NIA0 = V(.75, 0, 4.4), KD0 = V(-1.15, 0, 3.0), R0 = [V(-1.9, 0, 4.45), V(1.85, 0, 4.9), V(-.35, 0, 4.7)];
  const NIW = V(2.75, 0, 2.2), NIT = V(1.75, 0, .2), KDT = V(-1.7, 0, .4), RT = [V(-2.8, 0, 1.6), V(2.95, 0, 1.8), V(.4, 0, 3.0)];
  const HIDE = { kade: V(-1.05, 0, 2.2), nia: V(.85, 0, 2.45), r: [V(-2.0, 0, 2.85), V(1.95, 0, 2.9), V(-.25, 0, 3.6)] };
  // where each flashlight points
  const L3 = (a, b, c, t0, t1, t2, t) => t < t1 ? a.clone().lerp(b, sm(t0, t1, t)) : b.clone().lerp(c, sm(t1, t2, t));
  const aims = [
    t => t < 30.2 ? L3(V(3.0, 1.0, -8), V(2.6, 3.9, -16), V(-.6, 1.1, -33), 25.4, 27.6, 30.1, t) : V(.6, 1.3, colZ(t) + 2.0).lerp(colHead(t), sm(30.2, 30.5, t)),
    t => t < 31.2 ? L3(V(-1, 4.3, -9), V(1.6, 4.4, -21), V(0, 3.0, -31), 25.8, 28.4, 30.8, t) : V(0, 3.0, -31).lerp(V(-.8, 1.4, colZ(t) + 2.2), sm(31.2, 31.9, t)),
    t => t < 30.6 ? L3(V(-2.8, .6, -6), V(-3.0, 3.6, -14), V(-1.6, 1.2, -25), 26.1, 28.2, 30.5, t) : V(-1.6, 1.2, -25).lerp(V(.5, 1.6, colZ(t) + 2.4), sm(30.6, 31.5, t)),
    t => t < 31.0 ? L3(V(3.4, 2.4, -6), V(3.3, 2.0, -18), V(1.0, .5, -28), 26.5, 28.8, 30.9, t) : V(1.0, .5, -28).lerp(V(.9, 1.0, colZ(t) + 2.6), sm(31.0, 31.6, t))];
  const holder = r => TOR.findIndex(o => o.r === r);
  const headAt = (r, p, yaw, aim) => { const d = aim.clone().sub(V(p.x, 1.5, p.z)), x = V(cs(yaw), 0, -sn(yaw)), z = V(sn(yaw), 0, cs(yaw)); return { y: clamp(Math.atan2(d.dot(x), d.dot(z)), -.9, .9), x: clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.5, .4) }; };

  function teamOutside(t, dt, snap){ // 6.2-9.6: along the platform (y .9) and in at the door
    const DOORP = V(-4.8, 0, -1.55), IN0 = V(-4.8, 0, -1.0);
    const plan = [[kade, [V(-2.2, 0, -2.3), V(-4.55, 0, -2.2), DOORP, IN0], 6.0, 8.3], [nia, [V(-1.5, 0, -2.75), V(-4.35, 0, -2.5), DOORP, IN0], 6.1, 8.9],
      [run[0], [V(-1.0, 0, -2.2), V(-4.25, 0, -2.05), DOORP, IN0], 6.3, 9.3], [run[1], [V(-.95, 0, -3.0), V(-4.2, 0, -2.6), DOORP, IN0], 6.5, 9.7], [run[2], [V(-.9, 0, -2.55), V(-4.0, 0, -2.35), DOORP, IN0], 6.8, 10.1]];
    plan.forEach(([r, pts, t0, t1]) => { const w = K.path(pts, t0, t1, t), inside = w.p.z > -1.42; r.group.visible = t > 6.0 && !inside;
      if (!r.group.visible) return; const y = w.p.z > -1.6 ? 1.02 : .9; K.place(r, w.p.x, w.p.z, w.moving ? w.yaw : -PI/2, y);
      K.pose(r, w.moving ? "walk" : "idle", t + pts[0].x, r === kade ? { head: [.05, .15*sn(t*.7), 0] } : null, r === kade ? "determined" : "worried", snap, dt); }); }

  function teamInside(t, dt, snap){
    const all = [[kade, KD0, KDT, HIDE.kade, 24.2, 25.6, 35.9, 37.2], [nia, NIA0, NIT, HIDE.nia, 23.8, 24.9, 35.4, 36.9],
      [run[0], R0[0], RT[0], HIDE.r[0], 24.4, 25.7, 36.3, 37.6], [run[1], R0[1], RT[1], HIDE.r[1], 24.3, 25.8, 35.7, 37.1], [run[2], R0[2], RT[2], HIDE.r[2], 24.6, 25.9, 36.0, 37.0]];
    all.forEach(([r, P0, PT, PH, a0, a1, b0, b1], i) => { r.group.visible = true; let p, yaw, act = "idle", face = "worried", B = {};
      const ti = holder(r), T = ti >= 0 ? TOR[ti] : null, lit = T && t >= T.tOn && t < T.tOff;
      if (t < a0){ // the briefing, and the look round
        let P = P0; if (r === nia && t > 19.8){ const w = K.path([NIA0, V(2.2, 0, 3.4), NIW], 19.8, 21.3, t); P = w.p; if (w.moving){ K.place(r, P.x, P.z, w.yaw); K.pose(r, "walk", t, null, "worried", snap, dt); return; } }
        if (r === nia && t > 21.3) P = NIW;
        p = P.clone(); yaw = r === kade ? (t < 13.3 ? PI : K.angLerp(PI, 0, sm(13.3, 13.9, t))) : K.yawTo(P, KD0);
        if (r === kade && t > 19.9){ yaw = K.angLerp(0, PI, sm(19.9, 20.7, t)); }
        if (r === nia && t > 21.0){ yaw = PI/2 - .25; B = { head: [-.42*sm(21.0, 22.2, t), -.2, 0], neck: [-.12, 0, 0], upperArmR: [-.2*sm(22.4, 23.4, t), 0, -.1], foreArmR: [-.6*sm(22.4, 23.4, t), 0, 0] }; face = "worried"; }
        if (r === run[0] && t > 16) B = { head: [-.45*sm(16, 17, t), .2*sn(t*.4), 0] };
        if (r === kade){ face = t < 13.3 ? "determined" : K.talk(t, [[13.6, 15.92], [16.4, 17.95], [18.31, 19.4]]) || "determined"; act = t > 13.6 && t < 19.5 ? "talk" : "idle"; }
        if (r === run[2] && t > 15.5) face = "fear"; }
      else if (t < b0){ // out to the front of the car, lights on, the sweep
        const w = K.path([P0, PT], a0, a1, t); p = w.p; if (w.moving){ K.place(r, p.x, p.z, w.yaw); K.pose(r, "walk", t + i, null, "worried", snap, dt); return; }
        const aim = T ? aims[ti](t) : (t > 30.4 ? colHead(t) : V(p.x*.5, 1.4, -20)); yaw = K.angLerp(PI, K.yawTo(p, aim), .55); const h = headAt(r, p, yaw, aim);
        act = lit ? "flashlight" : "idle"; B = { head: [h.x, h.y*.7, 0], neck: [0, h.y*.3, 0], upperArmR: lit ? [-1.35 + h.x*1.2, h.y*.35, -.1] : undefined };
        if (!lit) delete B.upperArmR; face = t > 30.5 ? "fear" : "worried"; }
      else { // back behind the car, down, still
        const w = K.path([PT, PH], b0, b1, t); p = w.p; if (w.moving){ K.place(r, p.x, p.z, w.yaw); K.pose(r, "walk", t + i, null, "fear", snap, dt); return; }
        yaw = PI; act = "crouch"; face = "fear"; B = { head: [-.08, .25*sn(t*.5 + i)*sm(40, 42, t)*(r === kade ? 0 : 1), 0] };
        if (r === kade){ const toTeam = K.yawTo(PH, V(.3, 0, 3.2)), toCar = K.yawTo(PH, V(.38, 0, .35));
          yaw = t < 44.2 ? PI : t < 50.4 ? K.angLerp(PI, toTeam, sm(44.2, 44.8, t)) : K.angLerp(toTeam, toCar, sm(50.4, 51.4, t));
          act = "crouch"; face = K.talk(t, [[45.4, 46.17], [46.55, 46.98], [47.66, 48.5], [48.99, 49.69]]) || (t > 50.4 ? "determined" : "fear"); B = { head: [t > 50.4 ? .05 : -.05, 0, 0] }; }
        if (r === nia) B.head = [-.12, -.15, 0]; }
      K.place(r, p.x, p.z, yaw); K.pose(r, act, t + i*.7, B, face, snap, dt); });
    // eyes: Nia up at the rain; Kade to the car at the end
    K.eyes(nia, 0, t > 21 && t < 24 ? .8 : 0); K.eyes(kade, t > 50.4 && t < 51.2 ? -.6 : 0, 0); }

  function torchesAt(t){ TOR.forEach((T, i) => { const on = t >= CUT && t >= T.tOn && t < T.tOff, fl = T.r.props.flashlight;
      if (!on){ T.sp.intensity = 0; T.beam.set(V(), V(0, 1, 0), 0); T.lens.visible = false; return; }
      const aim = aims[i](t); if (fl){ fl.updateMatrixWorld(true); fl.lookAt(aim); fl.updateMatrixWorld(true); }
      const lens = fl ? fl.localToWorld(V(0, -.08, .21)) : K.wp(T.r.bones.handR); const flick = (t - T.tOn < .12 ? .4 + .6*((t*60) % 1 > .5) : 1);
      T.sp.position.copy(lens); T.sp.target.position.copy(aim); T.sp.target.updateMatrixWorld(); T.sp.intensity = 7*flick;
      const far = lens.clone().lerp(aim, .92); T.beam.set(lens, far, (i === 0 ? 1.15 : .9)*flick); T.lens.visible = true; T.lens.position.copy(lens); T.lens.material.opacity = .9*flick; }); }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 4</b><span>The last train</span></div>` }];
  const captions = [
    { t0: 6.8, t1: 9.0, who: "NARRATOR", line: "Nobody counts how many runners go in." }, { t0: 9.25, t1: 10.7, who: "NARRATOR", line: "Somebody should." },
    { t0: 13.6, t1: 16.0, who: "KADE", line: "Boss dies, door opens." }, { t0: 16.4, t1: 18.05, who: "KADE", line: "Till then nobody leaves." }, { t0: 18.3, t1: 19.6, who: "KADE", line: "Stay behind the car." },
    { t0: 45.4, t1: 46.3, who: "KADE", line: "Lights off." }, { t0: 46.5, t1: 47.3, who: "KADE", line: "Everybody." }, { t0: 47.6, t1: 48.7, who: "KADE", line: "…They go for light." }, { t0: 48.95, t1: 50.0, who: "KADE", line: "And noise." }];
  const fade = K.fade;
  /* all made in the page except the voices: the score, the winding-down bell, the train's hum dying, the door, footsteps, the tear,
     the car going through, rain falling backwards, the scrape, five people breathing, the flashlight switches */
  const clicks = TOR.flatMap(T => [T.tOn, T.tOff]);
  const sounds = [
    { src: "gen/p4score", t0: 0, t1: 55, vol: .85 },
    { src: "gen/rain", t0: 0, t1: CUT + .1, loop: true, vol: t => .6*fade(0, .6, CUT - .3, CUT + .05)(t) },
    { src: "gen/p4bell", t0: 0, vol: .7 }, { src: "gen/p4hum", t0: 0, vol: .55 },
    { src: "gen/doorhiss", t0: 5.9, vol: .5 }, { src: "gen/steps", t0: 6.2, vol: .42 },
    { src: "gen/rifttear", t0: 8.9, vol: .75 }, { src: "gen/engine", t0: 9.35, t1: 11.45, vol: t => .45*fade(9.35, 9.8, 11.2, 11.45)(t) }, { src: "gen/riftin", t0: 10.3, vol: .85 },
    { src: "gen/revrain", t0: CUT, t1: 55, loop: true, vol: t => (.34 - .12*sm(35.3, 36.5, t))*fade(CUT, CUT + .8, 53.8, 55)(t) },
    ...clicks.map(t0 => ({ src: "gen/click", t0, vol: .45 })),
    { src: "gen/scrape", t0: 30.8, vol: .8 },
    { src: "gen/breath", t0: 35.9, t1: 55, loop: true, vol: t => .5*fade(35.9, 37, 53.8, 55)(t)*(1 - .4*sm(45.2, 45.5, t)*(1 - sm(49.8, 50.4, t))) },
    { src: "vo/N05_v2.mp3", t0: 6.8, vol: 1.25 }, { src: "vo/K04_v2.mp3", t0: 13.6, vol: 1 }, { src: "vo/K05_v2.mp3", t0: 45.4, vol: 1.15 }];
  const cues = [
    { t: 0, id: "4.1", label: "rain, the crossing bell", hold: 2.5 }, { t: 1.0, id: "4.2", label: "the windows go violet", hold: 2.5 }, { t: 5.45, id: "4.3", label: "the bell stops, the power dies", hold: 1.8 },
    { t: 5.9, id: "4.4", label: "the door opens", hold: 1.5 }, { t: 8.9, id: "4.5", label: "the air tears", hold: 1.6 }, { t: 11.4, id: "4.6", label: "the car goes through", hold: 1.2 },
    { t: CUT, id: "4.7", label: "drone, rain falling up", hold: 2.5 }, { t: 25.4, id: "4.8", label: "flashlights on", hold: 1.6 }, { t: 30.4, id: "4.9", label: "the beam finds it", hold: 1.6 },
    { t: 30.8, id: "4.10", label: "the scrape", hold: 2 }, { t: 35.2, id: "4.11", label: "lights off", hold: 1.6 }, { t: 36.4, id: "4.12", label: "breathing", hold: 2 }, { t: 45.4, id: "4.13", label: "Kade whispers", hold: 2 }];

  /* ---------- the shots: only the camera ---------- */
  const wp = K.wp, head = r => wp(r.bones.head);
  let sun = null, shaft = 0, wet = 0, drops = 0;
  const CAMS = [
    t => { const k = sm(0, 6.2, t); K.look(V(lerp(9.9, 9.2, k), lerp(1.2, 1.1, k), lerp(7.3, 6.6, k)), V(lerp(-8.1, -7.4, k), lerp(2.45, 2.3, k), lerp(-1.3, -1.1, k)), 28, 0, .0012);
      K.focus(V(-6, 2, 0), .0008, .005); K.grade({ con: .06, warm: -.6, sat: .86, vig: .14 }); wet = .5; drops = .4; },
    t => { const k = sm(6.2, 9.4, t); const dr = V(-4.8, 1.75, -1.55), kv = kade.group.visible ? head(kade).lerp(dr, .3 + .5*sm(7.0, 8.6, t)) : dr; K.look(V(lerp(-7.3, -7.2, k), 1.84, lerp(-2.95, -3.0, k)), kv, 40, 0, .0018);
      K.focus(kade.group.visible ? head(kade) : V(-4.8, 1.8, -1.6), .0018, .008); K.grade({ con: .06, warm: -.5, sat: .9, vig: .14 }); wet = .5; drops = .35; },
    t => { const k = sm(9.4, 12.2, t), cp = car.group.position, kin = sm(11.2, 12.2, t);
      const pos = V(lerp(7.8, 4.2, k), lerp(2.6, 2.15, k), lerp(8.2, 2.4, k)).lerp(V(2.9, 2.1, .25), kin), at = cp.clone().add(V(0, .7, 0)).lerp(V(1.75, 2.0, 0), sm(10.3, 11.3, t));
      K.look(pos, at, 35, 0, .0016); K.shake(.006*sm(10.6, 11.4, t)*(1 - sm(11.6, 12.2, t))); K.focus(car.group.visible ? cp.clone().add(V(0, .8, 0)) : V(1.75, 2, 0), .0014, .007);
      K.grade({ con: .06, warm: -.45, sat: .92, vig: .14, lift: .02*kin }); wet = .5; drops = .35; },
    t => { const k = sm(12.2, 15, t); K.look(V(lerp(2.75, 2.45, k), lerp(.55, .62, k), lerp(7.7, 7.2, k)), V(-.25, 1.2, -40).lerp(V(0, 3.3, -24), sm(12.4, 14.8, t)), 24, 0, .0012);
      K.focus(V(0, 1, 0), .0008, .005); K.grade({ con: .08, warm: -.15, sat: .92, vig: .18 }); wet = .1; drops = 0; },
    t => { const h = head(kade), pos = V(1.2, 1.72, 6.0).lerp(V(1.05, 1.7, 5.7), sm(15, 19.8, t)); K.look(pos, h.clone().add(V(.08, -.05, 0)), 50, 0, .0012);
      K.focus(h, .0022, .009); K.grade({ con: .08, warm: -.15, sat: .92, vig: .18 }); wet = .1; drops = 0; },
    t => { const h = head(nia), pos = V(3.32, 1.74, .95).lerp(h.clone().add(V(.45, .08, -1.05)), .25*sm(19.8, 25, t)); K.look(pos, h.clone().add(V(0, -.02, 0)), 85, 0, .0008);
      K.focus(h, .006, .012); K.grade({ con: .08, warm: -.1, sat: .95, vig: .2 }); wet = .12; drops = 0; },
    t => { K.look(V(2.08, 1.78, 1.15).lerp(V(2.0, 1.76, 1.0), sm(25, 30, t)), V(-.4, 1.3, -22), 35, 0, .0016); K.focus(head(nia), .0016, .007);
      K.grade({ con: .1, warm: -.1, sat: .9, vig: .2 }); wet = .1; drops = 0; },
    t => { const hd = colHead(t); K.look(V(1.15, 1.55, -1.7), hd.clone().add(V(0, .1, 0)), 85, 0, .0007); K.shake(.003*sm(31, 32, t)*(1 - sm(36, 37, t)), 9);
      K.focus(hd, .0012, .006); K.grade({ con: .1, warm: -.05, sat: .9, vig: .22 }); wet = .1; drops = 0; },
    t => { K.look(V(-.2, 1.8, 5.6), V(.2, 1.15, -20), 35, 0, .0014); K.focus(V(0, 1.4, -6), .001, .006); K.grade({ con: .1, warm: -.1, sat: .88, vig: .24 }); wet = .1; drops = 0; },
    t => { const h = head(nia), pos = h.clone().add(V(.95, .03, -.5)); K.look(pos, h.clone().add(V(0, -.02, 0)), 70, 0, .0009); K.focus(h, .006, .012);
      K.grade({ con: .1, warm: -.05, sat: .88, vig: .26, lift: -.004 }); wet = .1; drops = 0; },
    t => { K.look(V(1.0, 1.78, 8.5).lerp(V(.9, 1.76, 8.2), sm(40, 45, t)), V(-1.5, 1.2, -12), 24, 0, .001); K.focus(V(0, .8, 2.4), .0012, .006);
      K.grade({ con: .1, warm: -.08, sat: .86, vig: .26, lift: -.004 }); wet = .1; drops = 0; },
    t => { const h = head(kade), yaw = kade.group.rotation.y, f = V(sn(yaw), 0, cs(yaw)), pos = h.clone().addScaledVector(f, 1.05).add(V(0, .04, 0)).add(V(-f.z, 0, f.x).multiplyScalar(.28));
      K.look(pos, h.clone().add(V(0, -.02, 0)), 70, 0, .0008); K.focus(h, .006, .012); K.grade({ con: .1, warm: -.08, sat: .86, vig: .26, lift: -.004 }); wet = .1; drops = 0; },
    t => { const h = head(kade), kg = head(kag), pos = V(-1.26, 1.3, 3.05).lerp(V(-1.2, 1.28, 2.9), sm(50.2, 55, t));
      const mid = h.clone().sub(pos).normalize().add(kg.clone().sub(pos).normalize().multiplyScalar(1.1)).normalize(); K.look(pos, pos.clone().add(mid), 50, 0, .0009); K.focus(t < 52.4 ? h : kg.clone().lerp(h, 1 - sm(52.4, 53.2, t)), .004, .01); K.grade({ con: .1, warm: -.08, sat: .86, vig: .26, lift: -.004 }); wet = .1; drops = 0; }];
  const shotAt = t => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].t0) return i; return 0; };

  const apply = (t, dt, snap) => { K.T = t; const out = t < CUT;
    EX.group.visible = out; IN.group.visible = !out; scene.fog = out ? fogEx : fogIn;
    if (TK.setFog) TK.setFog(out, .03, .25, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    if (out){ outsideAt(t); EX.update(t, dt); sky.update(t); } else IN.update(t, dt);
    TK.LOOK.wet.value = out ? .9 : .35;
    carAt(t, dt); collectorAt(t);
    if (out){ kag.group.visible = car.group.visible; teamOutside(t, dt, snap); } else teamInside(t, dt, snap);
    torchesAt(t);
    sun = null; shaft = 0; const i = shotAt(t); CAMS[i](t);
    if (out){ sky.follow(cam); EX.rainNear.grp.position.copy(cam.position).add(cam.getWorldDirection(V()).multiplyScalar(1.6)).add(V(-1.6, -1.5, -1.6)); }
    const close = SH[i].mm >= 70; K.lens({ wet, sheet: 0, drops: drops*(close ? 1.3 : 1), streak: out ? .35 : .2, hal: out ? .5 : .6, sun, shaft }); };

  /* the points each shot is about, for the frame check (tools/episode-check.js) */
  const probe = id => { const h = r => r.group.visible ? head(r) : null, T = K.T;
    return ({ P4_S01: { cabNose: V(EX.NOSE - .4, 2.2, 0), farCar: V(EX.C0 - 61, 2.4, 0) }, P4_S02: { kadeHead: h(kade), door: V(-4.8, 2.0, -1.5) },
      P4_S02b: { car: car.group.visible ? wp(car.group).add(V(0, .6, 0)) : null, rift: V(1.75, 2.1, 0) }, P4_S03: { car: wp(car.group).add(V(0, .7, 0)), run1Head: h(run[1]), ceilingSeats: V(2.9, 4.2, -14) },
      P4_S03b: { kadeHead: h(kade) }, P4_S04: { niaHead: h(nia) }, P4_S05: { niaHead: h(nia), beamEnd: aims[0](T) }, P4_S05b: { collectorHead: colHead(T), collectorBody: V(0, 1.5, colZ(T)) },
      P4_S06: { collector: V(0, 1.6, colZ(T) + 1), kadeHead: h(kade) }, P4_S06c: { niaHead: h(nia) }, P4_S06b: { kadeHead: h(kade), car: wp(car.group).add(V(0, .7, 0)), collector: V(0, 1.6, colZ(T) + 1) },
      P4_S07: { kadeHead: h(kade) }, P4_S07b: { kadeHead: h(kade), kagariHead: h(kag) } })[id] || {}; };

  const black = t => (t < .15 ? 1 : 0) + (t > 54.3 ? sm(54.3, 55, t) : 0);
  return { title: "The last train", dur: 55, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, kade, nia, kag, car, col, EX, IN,
    dispose(){ scene.remove(root); scene.fog = null; TK.LOOK.wet.value = 0; if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0)); } };
};
