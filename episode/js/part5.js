/* ============================================================
   EPISODE 1, PART 5 · "Bait" (55 s), staged from SCRIPT.md v2.1 (Part 5), the shot pack (P5_S01-S07) and SOUND_CUES.md (Claude, 12-12).
   In the dark behind the car. Kade opens the driver's door, takes the keys out of the ignition, puts the headlights up and leans on
   the horn. Keys into his pocket: "Sorry, kid. Somebody has to be loud." The team runs for the door at the end of the carriage;
   Nia stops, looks back, goes. Down the car the Collector turns into the headlights, its six lanterns wake, its head lowers, it
   comes. It hits the car. Ringing. Slow: the glovebox drops open on an amber book, AFTERLIGHT, a tag in his father's hand,
   "For Kagari." His shaking hand reaches for it. Narrator: "Ten years he drove that car. The glovebox never opened. He'd stopped trying."
   Kade's line is Sam's take K06_v2. The narrator's line (N06) isn't recorded: it's on screen as captions, and vo/N06_v2.mp3 is wired.
   Picks up where Part 4 ends: the car in the carriage, Kagari at the wheel, the team crouched behind it, the Collector stopped down the car.
============================================================ */
EP.PARTS[5] = (ctx) => {
  const { scene, cam } = ctx, K = EP.K3(ctx), { V, sn, PI, clamp, sm, lerp } = K, cs = Math.cos;
  const shot = (id, t0, t1, mm, size, label) => ({ id, t0, t1, mm, size, label });
  const SH = [
    shot("P5_S01", 0, 8, 50, "MS", "P5 S01  MS 50 mm, open driver side. Kade opens the door, takes the keys out, puts the headlights up and leans on the horn. Kagari stays in his seat."),
    shot("P5_S02", 8, 14, 75, "CU", "P5 S02  CU 75 mm. The keys go into Kade's coat pocket. \"Sorry, kid. Somebody has to be loud.\""),
    shot("P5_S03", 14, 20, 45, "MS", "P5 S03  MS 45 mm, reverse. The team runs for the door at the end of the car. Nia stops, looks back, then goes."),
    shot("P5_S04", 20, 30, 40, "WS", "P5 S04  WS 40 mm, low on the headlight beams. Down the car the Collector turns into the light; its six lanterns wake; its head lowers; it comes."),
    shot("P5_S05", 30, 38, 38, "WS", "P5 S05  WS 38 mm, from the side. It rears and hits the car. The lights go out; glass everywhere; high ringing."),
    shot("P5_S06", 38, 48, 85, "ECU", "P5 S06  ECU 85 mm, slow. The glovebox drops open on an amber book, AFTERLIGHT, and a paper tag: \"For Kagari.\""),
    shot("P5_S07", 48, 55, 65, "ECU", "P5 S07  ECU 65 mm. His shaking hand reaches for the book and doesn't touch it yet. Narrator.")];
  const HIT = 32.2;

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "part 5"; scene.add(root);
  const IN = EP.riftCarriage(); root.add(IN.group);
  const kag = CAST.kagari(), kade = CAST.kade(), nia = CAST.nia(), run = ["halcyonA", "halcyonB", "halcyonB"].map(k => CAST.crowd(k)), team = [kade, nia, ...run];
  for (const r of [kag, ...team]){ root.add(r.group); r.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.noFx = true; }
  const car = VEH.hatch(); car.setState("normal"); car.lightsOn(false); root.add(car.group); car.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  car.group.position.set(0, 0, 0); car.group.rotation.set(0, PI, 0);
  const dome = new THREE.PointLight(TK.lin("#ffd7a3"), .3, 1.9, 2); car.cabin.add(dome);
  // the glovebox lid: found by where the car puts it, so its drop can be slowed down here
  let gbH = null; car.group.traverse(o => { if (!gbH && o.isGroup && Math.abs(o.position.x - .4) < .01 && Math.abs(o.position.y - .82) < .01 && Math.abs(o.position.z - .37) < .01) gbH = o; });
  const bookL = new THREE.PointLight(TK.lin("#f3b665"), 0, 1.6, 2); bookL.position.set(.4, .95, .3); car.group.add(bookL);
  // the headlights: real light down the car once the lamps are up
  const HL = [-1, 1].map(s => { const l = new THREE.SpotLight(TK.lin("#fff2d6"), 0, 48, .3, .55, 1.2); l.castShadow = s > 0; if (l.castShadow){ l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .5; l.shadow.camera.far = 50; } root.add(l, l.target); return l; });
  const col = CRE.collector(), CS = .75; col.group.scale.setScalar(CS); root.add(col.group); col.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const cHead = col.group.getObjectByName("head");
  const colL = new THREE.PointLight(TK.lin("#ffb35a"), 1, 16, 1.5); root.add(colL);
  // the way out: the gangway door in the end wall swings open on darkness
  const exitG = new THREE.Group(); exitG.position.set(0, 0, IN.Z0 - .1); root.add(exitG);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 2.34), new THREE.MeshBasicMaterial({ color: TK.lin("#07040c") })); hole.position.set(0, 1.2, -.0); hole.rotation.y = PI; exitG.add(hole);
  const holeGlow = FX.sprite(FX.glowTex(), "#7a3cc2", 2.2, true); holeGlow.position.set(0, 1.3, .3); holeGlow.userData.halo = true; exitG.add(holeGlow);
  const leafH = new THREE.Group(); leafH.position.set(-.63, 0, -.06); exitG.add(leafH);
  leafH.add(TK.model([[TK.at(TK.blk(1.26, 2.36, .06, .03), [.63, 1.18, 0]), "#9aa0a8", "m", "metal"], [TK.at(TK.blk(.6, .85, .02, .1), [.63, 1.6, -.04]), "#b05aff", "e#b05aff:1.6"]]));
  const fog = new THREE.FogExp2(TK.lin("#120a1f"), .026);

  /* ---------- the car: lights up at 4.2, horn 4.9-8.9; the hit crushes it, the lights go; the glovebox drops 38.9-40.5 ---------- */
  const LIGHTS = 4.2;
  function carAt(t, dt){ const crushed = t >= HIT, st = crushed ? "crushed" : "normal"; if (car._st !== st){ car.setState(st); car._st = st; }
    car.lightsOn(t >= LIGHTS && !crushed); car.door(-1, sm(2.25, 2.9, t)*(1 - sm(HIT - .05, HIT + .05, t)*.3));
    // the glovebox: setState("glovebox") toggles, so set it by its own flag once
    const wantGlove = t >= 38.9; if (car._glove !== wantGlove){ car.setState("glovebox"); car._glove = wantGlove; }
    car.update(t, 1);
    if (gbH) gbH.rotation.x = -1.3*sm(38.95, 40.5, t);
    bookL.intensity = t < 38.95 ? 0 : .5*sm(39.2, 41, t)*(1 + .1*sn(t*3)) + .25*sm(48, 54, t);
    dome.intensity = t < LIGHTS ? .32 : crushed ? 0 : .2;
    const up = t >= LIGHTS + .35 && !crushed, flick = t > HIT - .05 && t < HIT + .12 ? (sn(t*90) > 0 ? 1 : 0) : 1;
    HL.forEach((l, i) => { const p = car.lampWorld(i ? 1 : -1); l.position.copy(p); l.target.position.copy(p).add(V(i ? -.6 : .6, -.35, -20)); l.target.updateMatrixWorld(); l.intensity = up ? 10*sm(LIGHTS + .35, LIGHTS + .7, t)*flick : 0; }); }

  /* ---------- Kagari: at the wheel, watching Kade; pinned after the hit; his hand reaches for the book (48.6-54.6) ---------- */
  function kagAt(t){ const crushed = t >= HIT;
    if (!crushed){ car.seatRig(kag, "drive", t); kag.exprLock = t < 3 ? "worried" : t < 9 ? "fear" : "fear";
      const B = kag.bones; const look = t < 2.2 ? -.25*sm(.5, 1.5, t) : t < 13.8 ? -.75*sm(2.2, 3.0, t) : t < 20 ? lerp(-.75, .55, sm(14, 15.2, t)) : lerp(.55, 0, sm(20.5, 22, t));
      B.head.rotation.y = look; B.head.rotation.x = t > 20 ? .06 : 0; B.neck.rotation.y = look*.3;
      if (t > 21 && t < HIT){ B.upperArmR.rotation.x -= .15*sm(28, 30, t); } }
    else { car.seatRig(kag, "reach", t); const B = kag.bones, k = sm(48.6, 54.6, t), sh = .035*sm(48.6, 49.5, t)*(sn(t*31) + .6*sn(t*47 + 1));
      kag.exprLock = t < 44 ? "pain" : "fear";
      // pinned: slumped toward the door, head down; then the arm comes off his lap toward the glovebox
      B.head.rotation.set(.32 - .18*sm(40, 44, t), .35*sm(41, 44, t), -.12);
      B.spine.rotation.set(.14 + .3*k, .36*k, -.06); B.upperArmR.rotation.set(-.35, 0, .1); B.foreArmR.rotation.set(-1.0, 0, 0); B.handR.rotation.set(.3, 0, 0);
      B.upperArmL.rotation.set(lerp(-.1, -1.62, k) + sh, 0, lerp(.08, .2, k)); B.foreArmL.rotation.set(lerp(-.75, -.12, k) + sh*1.4, 0, 0); B.handL.rotation.set(-.15*k, 0, sh*2.2 - .2*k); }
    K.eyes(kag, t < HIT ? (t > 2.6 && t < 13.8 ? -.9 : 0) : (t > 41 ? .9 : 0), t > HIT ? -.4 : 0); }

  /* ---------- Kade: up from behind the car, round to the open door, in for the keys, lights, horn; out, keys away, the line ---------- */
  const KD0 = V(-1.05, 0, 2.2), KDD = V(1.36, 0, .5), KDB = V(1.62, 0, .78);
  const NIA0 = V(.85, 0, 2.45), R0 = [V(-2.0, 0, 2.85), V(1.95, 0, 2.9), V(-.25, 0, 3.6)];
  const EXIT = IN.Z0 - .3;
  function kadeAt(t, dt, snap){ const r = kade; r.group.visible = true; let face = "determined", B = null, act = "idle", p, yaw;
    if (t < .9){ p = KD0; yaw = K.angLerp(PI, K.yawTo(KD0, V(.3, 0, 2.45)), sm(.3, .9, t)); act = t < .5 ? "crouch" : "idle"; }
    else if (t < 2.4){ const w = K.path([KD0, V(.3, 0, 2.45), V(1.45, 0, 1.55), KDD], .9, 2.4, t); p = w.p; yaw = w.yaw; act = "walk"; }
    else if (t < 8.9){ p = KDD; yaw = K.yawTo(KDD, V(.2, 0, -.25)); // leaning in at the door
      const lean = sm(2.6, 3.0, t)*(1 - sm(8.9, 9.4, t)), horn = sm(4.8, 5.0, t)*(1 - sm(8.8, 8.95, t)), key = t > 2.9 && t < 4.4;
      B = { spine: [.55*lean + .15*horn, -.1, 0], chest: [.2*lean, 0, 0], neck: [-.2*lean, 0, 0], head: [-.25*lean, .25, 0],
        upperArmR: [-1.25*lean - .25*horn, 0, .15], foreArmR: [key ? -.55 : -.2, 0, 0], handR: [horn ? .5 : 0, 0, 0],
        upperArmL: [-.35*lean, 0, -.35], foreArmL: [-.3, 0, 0] };
      face = t > 4.9 ? "sneer" : "determined"; }
    else if (t < 13.8){ const w = K.path([KDD, KDB], 8.9, 9.5, t); p = w.p; yaw = K.yawTo(KDB, V(.35, 0, .2)) + .25*sm(10.4, 11.0, t);
      const pk = sm(9.6, 10.0, t)*(1 - sm(10.3, 10.8, t)); B = { upperArmR: [.3*pk, 0, .25*pk], foreArmR: [-.45*pk, 0, 0], head: [.05 - .25*sm(9.4, 9.8, t)*(1 - sm(10.3, 10.6, t)), -.2*sm(10.4, 11, t), 0] };
      face = K.talk(t, [[10.6, 11.79], [12.18, 13.37]]) || (t > 10.4 ? "worried" : "determined"); act = "idle"; }
    else { const w = K.path([KDB, V(1.3, 0, 4.0), V(.45, 0, 8.6), V(.2, 0, EXIT)], 13.8, 16.2, t); p = w.p; yaw = w.yaw; act = "run"; face = "determined";
      if (t > 16.2){ r.group.visible = false; return; } }
    K.place(r, p.x, p.z, yaw); K.pose(r, act, t, B, face, snap, dt);
    if (r.props.keys) r.props.keys.visible = t > 3.25 && t < 10.15; }

  function teamAt(t, dt, snap){ // crouched behind the car until Kade's line; then they run; Nia stops halfway and looks back
    const plan = [[nia, NIA0], [run[0], R0[0]], [run[1], R0[1]], [run[2], R0[2]]];
    plan.forEach(([r, P0], i) => { r.group.visible = true;
      if (t < 13.7 + i*.12){ const look = t > 4.9 && t < 8.9 ? .35 : 0; K.place(r, P0.x, P0.z, PI + (i - 1.5)*.1); K.pose(r, "crouch", t + i, { head: [-.1 - look*.3, (i % 2 ? .2 : -.2)*look, 0] }, "fear", snap, dt); return; }
      if (r === nia){ let p, yaw, act = "run", B = null;
        if (t < 15.0){ const w = K.path([NIA0, V(.65, 0, 5.4)], 13.7, 15.0, t); p = w.p; yaw = w.yaw; }
        else if (t < 17.1){ p = V(.65, 0, 5.4); yaw = K.angLerp(0, PI - .15, sm(15.15, 15.75, t)); act = "idle"; B = { head: [.05, -.1, 0], upperArmR: [-.25*sm(15.8, 16.4, t), 0, -.1] }; }
        else { const w = K.path([V(.65, 0, 5.4), V(.4, 0, 8.6), V(.15, 0, EXIT)], 17.1, 18.9, t); p = w.p; yaw = w.yaw; if (t > 18.9){ r.group.visible = false; return; } }
        K.place(r, p.x, p.z, yaw); K.pose(r, act, t, B, t > 15.2 && t < 17.1 ? "worried" : "fear", snap, dt); return; }
      const T0 = 13.82 + i*.14, T1 = T0 + 2.3 + i*.15, ends = [V(-1.0, 0, 6.5), V(1.1, 0, 6.4), V(-.4, 0, 6.8)][i - 1];
      const w = K.path([P0, ends, V((i - 2)*.25, 0, EXIT)], T0, T1, t); if (t > T1){ r.group.visible = false; return; }
      K.place(r, w.p.x, w.p.z, w.yaw); K.pose(r, "run", t + i*.3, null, "fear", snap, dt); }); }

  /* ---------- the Collector: turned half away, it turns into the light (20.5-24), lanterns up, head lowers (24.5-27.5), comes
     (25-31), rears (30.2), lunges into the car (HIT), stays on it; after the hit, slow ---------- */
  const colZ = t => t < 25 ? -26.8 : t < 31.3 ? -26.8 + 12.6*sm(25, 31.3, t) : t < HIT ? lerp(-14.2, -5.6, sm(31.3, HIT, t)) : -5.6 - .5*sm(HIT, HIT + 1.2, t);
  const colHead = t => V(0, 1.55, colZ(t) + 3.05);
  const slow = t => t < 38 ? t : 38 + (t - 38)*.22;
  function collectorAt(t){ const ts = slow(t);
    col.setState(t < 19.5 ? "idle" : t < 24.5 ? "pulse" : t < 30.2 ? "crawl" : t < HIT + 1.3 ? "attack" : "idle");
    col.group.position.set(0, 0, colZ(t)); col.group.rotation.set(0, lerp(.42, 0, sm(20.5, 24, t)) + .03*sn(ts*.4), 0); col.update(ts);
    if (cHead) cHead.rotation.x = .32*sm(24.5, 27.5, t)*(1 - sm(30.0, 30.8, t)) + .18*sm(HIT, HIT + .4, t);
    colL.position.set(0, 1.9, colZ(t) + 1.2); colL.intensity = t < 19.5 ? 1.1 : 1.1 + 2.2*sm(19.5, 22, t) + .6*sn(ts*3); }

  /* ---------- the exit door ---------- */
  function exitAt(t){ const k = sm(15.4, 16.0, t)*(1 - sm(19.6, 20.2, t)); leafH.rotation.y = -1.45*k; hole.visible = k > .02; holeGlow.material.opacity = .5*k; }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 5</b><span>Bait</span></div>` }];
  const captions = [
    { t0: 10.6, t1: 11.9, who: "KADE", line: "Sorry, kid." }, { t0: 12.15, t1: 13.6, who: "KADE", line: "Somebody has to be loud." },
    { t0: 48.4, t1: 50.6, who: "NARRATOR", line: "Ten years he drove that car." }, { t0: 50.9, t1: 52.5, who: "NARRATOR", line: "The glovebox never opened." }, { t0: 52.8, t1: 54.4, who: "NARRATOR", line: "He'd stopped trying." }];
  const fade = K.fade;
  const sounds = [
    { src: "gen/p5score", t0: 0, t1: 55, vol: .85 },
    { src: "gen/revrain", t0: 0, t1: 55, loop: true, vol: t => (.3 - .14*sm(HIT, HIT + .3, t)*(1 - sm(41, 46, t)))*fade(0, .6, 53.8, 55)(t) },
    { src: "gen/breath", t0: 0, t1: 13.8, loop: true, vol: t => .42*fade(0, .3, 13.2, 13.8)(t) },
    { src: "gen/cardoor", t0: 2.2, vol: .6 }, { src: "gen/keys", t0: 2.95, vol: .65 }, { src: "gen/popup", t0: LIGHTS, vol: .7 },
    { src: "gen/carhorn", t0: 4.85, vol: .75 }, { src: "gen/pocket", t0: 9.95, vol: .7 },
    { src: "vo/K06_v2.mp3", t0: 10.6, vol: 1 },
    { src: "gen/runsteps", t0: 13.75, vol: .7 },
    { src: "gen/lanternhum", t0: 19.5, t1: HIT, loop: true, vol: t => .55*fade(19.5, 22, HIT - .1, HIT)(t) },
    { src: "gen/hooks", t0: 23.2, vol: .75 }, { src: "gen/scrape", t0: 25.2, vol: .55 },
    { src: "gen/crash", t0: HIT - .35, vol: .95 }, { src: "gen/ringing", t0: HIT + .05, vol: .7 },
    { src: "gen/glove", t0: 38.95, vol: .7 },
    { src: "vo/N06_v2.mp3", t0: 48.4, vol: 1.25 }];
  const cues = [
    { t: 2.2, id: "5.1", label: "car door, keys out, headlights on", hold: 2.4 }, { t: 4.85, id: "5.2", label: "horn, long", hold: 3 }, { t: 9.95, id: "5.3", label: "keys into pocket", hold: 1.6 },
    { t: 13.75, id: "5.4", label: "the team runs", hold: 2 }, { t: 15.2, id: "5.5", label: "Nia stops", hold: 1.8 }, { t: 19.5, id: "5.6", label: "lantern hum", hold: 2.5 },
    { t: 23.2, id: "5.7", label: "hooks on metal", hold: 2 }, { t: 24.5, id: "5.8", label: "head lowers", hold: 2 }, { t: 30.2, id: "5.9", label: "it rears", hold: 1.6 },
    { t: HIT, id: "5.10", label: "impact", hold: 1.4 }, { t: HIT + .3, id: "5.11", label: "high ringing", hold: 3 }, { t: 38.95, id: "5.12", label: "the glovebox drops, the book", hold: 3 },
    { t: 48.4, id: "5.14", label: "his hand / narrator", hold: 3 }];

  /* ---------- the shots ---------- */
  const wp = K.wp, head = r => wp(r.bones.head), L2W = (x, y, z) => car.group.localToWorld(V(x, y, z));
  const GRADE = { con: .08, warm: -.12, sat: .9, vig: .2 };
  const CAMS = [
    t => { const k = sm(0, 8, t); K.look(V(lerp(2.95, 2.8, k), 1.16, lerp(-2.65, -2.45, k)), V(.95, 1.1, .5).lerp(V(.75, 1.12, .32), sm(2.5, 4, t)), 50, 0, .0012);
      K.focus(t < 2.6 ? head(kade) : head(kag).lerp(head(kade), .5), .002, .009); K.grade({ ...GRADE, lift: .01*sm(LIGHTS, LIGHTS + .6, t) }); },
    t => { const hand = wp(kade.bones.handR), h = head(kade), k = sm(10.2, 10.9, t), aim = hand.clone().lerp(h, k);
      const pos = V(2.35, lerp(1.0, 1.5, k), .1).lerp(V(2.3, 1.55, .25), sm(11, 14, t)); K.look(pos, aim, 75, 0, .0009); K.focus(aim, .004, .011); K.grade(GRADE); },
    t => { K.look(V(.28, 1.46, 1.62), V(.1, 1.3, 9.4), 45, 0, .0012); K.focus(nia.group.visible ? head(nia) : V(0, 1.3, 7), .0012, .006);
      K.grade({ ...GRADE, warm: -.05, lift: .01 }); },
    t => { const k = sm(20, 30, t); K.look(V(1.02, .72, lerp(-1.25, -1.4, k)), colHead(t).clone().add(V(-.4, .1, 0)).lerp(V(-.2, 1.2, -18), .25), 40, 0, .0008);
      K.focus(colHead(t), .0008, .005); K.grade({ ...GRADE, warm: 0, con: .1 }); },
    t => { const imp = sm(HIT, HIT + .08, t)*(1 - sm(HIT + .5, HIT + 2.2, t)); K.look(V(-3.1, .9, 3.6).lerp(V(-3.0, .92, 3.3), sm(30, 38, t)), V(0, lerp(1.2, 1.05, sm(30, HIT, t)), lerp(-6, -1.0, sm(30.2, HIT, t))), 38, 0, .0012);
      K.shake(.03*imp + .004*sm(31.3, HIT, t), 17); K.focus(V(0, 1, -1.2), .001, .006); K.grade({ ...GRADE, lift: .04*imp, con: .1 }); },
    t => { const gb = L2W(.4, .84, .42), pos = L2W(.66, .98, -.12).lerp(L2W(.62, .96, -.05), sm(38, 48, t)); K.look(pos, gb, 85, 0, .0005);
      K.focus(gb, .006, .013); K.grade({ con: .08, warm: .1, sat: .92, vig: .3, lift: -.004 }); },
    t => { const bk = L2W(.4, .86, .44), hd = wp(kag.bones.handL), aim = bk.clone().lerp(hd, .55*sm(49, 54.2, t)), pos = L2W(-.09, 1.1, -.4).lerp(L2W(-.06, 1.08, -.34), sm(48, 55, t));
      K.look(pos, aim, 65, 0, .0006); K.focus(t < 51.5 ? hd : bk, .005, .012); K.grade({ con: .08, warm: .12, sat: .92, vig: .32, lift: -.004 }); }];
  const shotAt = t => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].t0) return i; return 0; };

  const apply = (t, dt, snap) => { K.T = t; scene.fog = fog; if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    IN.update(slow(t), dt); TK.LOOK.wet.value = .35;
    carAt(t, dt); kagAt(t); kadeAt(t, dt, snap); teamAt(t, dt, snap); collectorAt(t); exitAt(t);
    const i = shotAt(t); CAMS[i](t);
    const close = SH[i].mm >= 70; K.lens({ wet: .1, sheet: 0, drops: 0, streak: t > LIGHTS && t < HIT ? .5 : .2, hal: close ? .75 : .6, sun: null, shaft: 0 }); };

  const probe = id => { const h = r => r.group.visible ? head(r) : null, T = K.T;
    return ({ P5_S01: { kadeHead: h(kade), kagariHead: h(kag) }, P5_S02: { kadeHand: wp(kade.bones.handR), kadeHead: h(kade) }, P5_S03: { niaHead: h(nia), exit: V(0, 1.3, IN.Z0 - .2) },
      P5_S04: { collectorHead: colHead(T) }, P5_S05: { collectorHead: colHead(T), carRoof: wp(car.group).add(V(0, 1.1, 0)) },
      P5_S06: { book: L2W(.4, .86, .44) }, P5_S07: { book: L2W(.4, .86, .44), hand: wp(kag.bones.handL) } })[id] || {}; };

  const black = t => (t < .12 ? 1 : 0) + (t > 54.3 ? sm(54.3, 55, t) : 0);
  return { title: "Bait", dur: 55, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, kade, nia, kag, car, col, IN,
    dispose(){ scene.remove(root); scene.fog = null; TK.LOOK.wet.value = 0; } };
};
