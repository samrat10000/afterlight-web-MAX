/* ============================================================
   AFTERLIGHT · 30-second trailer (Claude, 12-12). Runs on the Episode 1 player (episode/js/player.js) as its only "part".
   Story in six beats, narrated by Bill (the series narrator, Sam's pick): the crossing in a storm and the rift tearing open;
   Haru's hatchback driving into the light; the shrine at dawn after; Kagari and the blank card; the hill road, the hatchback
   climbing; the storm: the alert and the Collector's eyes; Kagari on the hill over the town, the lights come on, AFTERLIGHT.
   Sets: the crossing (SET.crossing + road + FXM.rift + VEH.hatch + rain) at x 2000, the laundromat (EP.laundromat) at the origin,
   the mountain shrine (EP.mountain) at z -20000, the hill road (EP.hillroad) at x -6000. One set visible at a time.
   Everything is a pure function of t (scrubbing lands on the same frame as playing), except lerped lamp pods (snap on seek).
============================================================ */
/* diagnostics for review rounds: ?diag shows script errors, shader errors and a lost GL context in a corner of the page */
window.TR_DIAG = /[?&]diag/.test(location.search); (() => { if (!window.TR_DIAG) return; const d = document.createElement("pre"); d.id = "trdiag";
  d.style.cssText = "position:fixed;left:4px;top:4px;z-index:99;max-width:46vw;max-height:60vh;overflow:auto;margin:0;font:11px/1.3 monospace;color:#ffd0d0;background:rgba(0,0,0,.75);padding:4px;white-space:pre-wrap";
  const add = m => { if (!document.body.contains(d)) document.body.appendChild(d); d.textContent += String(m).slice(0, 400) + "\n"; };
  const ce = console.error.bind(console), cw = console.warn.bind(console); console.error = (...a) => { add("E " + a.join(" ")); ce(...a); }; console.warn = (...a) => { add("W " + a.join(" ")); cw(...a); };
  addEventListener("error", e => add("X " + e.message + " @" + (e.filename || "").split("/").pop() + ":" + e.lineno));
  setInterval(() => { try { const r = PLAYER && PLAYER.ctx && PLAYER.ctx.renderer; if (r){ const gl = r.getContext(); add("t " + PLAYER.G.t.toFixed(2) + " lost " + gl.isContextLost() + " calls " + r.info.render.calls + " tris " + r.info.render.triangles + " prog " + r.info.programs.length); } } catch (e) { add("diag " + e); } }, 3000); })();

EP.INFO = [{ n: 1, title: "AFTERLIGHT · trailer", len: 36 }];
EP.PARTS[1] = (ctx) => {
  const { scene, cam, renderer } = ctx, PI = Math.PI, sn = Math.sin, cs = Math.cos;
  if (window.TR_DIAG && !renderer._trWrap){ renderer._trWrap = true; const R0 = renderer.render.bind(renderer); let n = 0;
    renderer.render = (sc, c) => { try { return R0(sc, c); } catch (e) { if (n++ < 6) console.error("render: " + e.message + " | " + String(e.stack).split("\n").slice(1, 4).join(" | ")); } }; }
  const sm = TK.sm, lerp = TK.lerp, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const io = k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3)/2, ioS = k => -(Math.cos(PI*clamp(k)) - 1)/2;
  const H = (x, y = 0) => { const s = Math.sin(x*127.1 + y*311.7)*43758.5453; return s - Math.floor(s); };
  const SH = [
    { id: "T1_hook", t0: 0, t1: 3.0, mm: 24, size: "WS", label: "1 Hook. Lantern Crossing at night, storm. Lightning, then the rift tears open over the tracks." },
    { id: "T2_drive", t0: 3.0, t1: 7.6, mm: 32, size: "WS", label: "2 Ten years ago: Haru's red hatchback, lamps up, rolls over the tracks into the light." },
    { id: "T3_shrine", t0: 7.6, t1: 10.6, mm: 35, size: "EWS", label: "3 Dawn after. The shrine on the summit, cedars, mist; the camera rises up the stair." },
    { id: "T3b_mina", t0: 10.6, t1: 16.0, mm: 32, size: "MS", label: "3b Powers: Mina (S) at the top of the stair throws a STARLIGHT spear into a rift; it bursts. Then close on her." },
    { id: "T4a_card", t0: 16.0, t1: 17.2, mm: 85, size: "ECU", label: "4a The blank card in Kagari's hand. Nothing on it." },
    { id: "T4b_face", t0: 17.2, t1: 18.6, mm: 65, size: "CU", label: "4b Kagari, red glasses, the CRT's light on his face." },
    { id: "T5a_road", t0: 18.6, t1: 20.6, mm: 28, size: "EWS", label: "5a The hill road at dusk, the hatchback climbing the switchbacks (drone)." },
    { id: "T5b_lamps", t0: 20.6, t1: 21.8, mm: 30, size: "MS", label: "5b Low beside the car as it passes; the pop-up lamps flip up." },
    { id: "T6a_alert", t0: 21.8, t1: 23.0, mm: 70, size: "ECU", label: "6a His phone lights: RIFT: LAST TRAIN, CLASS B." },
    { id: "T6b_deer", t0: 23.0, t1: 24.8, mm: 85, size: "MS", label: "6b The crossing again. Far down the line, on the rails: a gaunt antlered thing, lava eyes, staring." },
    { id: "T7_hero", t0: 24.8, t1: 30, mm: 40, size: "WS", label: "7 Kagari by the car on the hill over the town; the rift's lava eye darts. Lights on. AFTERLIGHT." }];

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "trailer"; scene.add(root);
  const LA = EP.laundromat(); root.add(LA.group);
  const MT = EP.mountain(); MT.group.position.set(0, 0, -20000); root.add(MT.group);
  const HR = EP.hillroad(); HR.group.position.set(-6000, 0, 0); root.add(HR.group);
  const LK = EP.lookout(); LK.group.position.set(-12000, 0, 0); root.add(LK.group);
  // the crossing: the set's level crossing, a wet road across it, the rift on the far side, the hatchback, rain, the signal lamp light
  const CR = { group: new THREE.Group() }; CR.group.name = "crossing"; CR.group.position.set(2000, 0, 0); root.add(CR.group);
  { const g = CR.group; CR.own = new THREE.Group(); g.add(CR.own); CR.cross = SET.crossing(); CR.own.add(CR.cross.group); CR.cross.setState("ringing");
    const wet = new THREE.MeshStandardMaterial({ color: TK.lin("#15171c"), roughness: .16, metalness: .2 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), wet); ground.rotation.x = -PI/2; ground.position.y = -.06; ground.receiveShadow = true; CR.own.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 90), new THREE.MeshStandardMaterial({ color: TK.lin("#22242a"), roughness: .12, metalness: .2 })); road.rotation.x = -PI/2; road.position.set(3.5, -.04, 0); road.receiveShadow = true; CR.own.add(road);
    // the far side: poles, a low wall, dark houses so the frame has depth behind the rift
    const dark = TK.lin("#1a1c22"); for (let i = 0; i < 14; i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(5 + H(i)*5, 4 + H(i, 2)*6, 5), new THREE.MeshStandardMaterial({ color: dark, roughness: .9 }));
      const side = i % 2 ? 1 : -1; b.position.set(3.5 + side*(9 + H(i, 3)*14), b.geometry.parameters.height/2 - .05, -14 - i*5.5); CR.own.add(b);
      if (H(i, 5) > .4){ const w = new THREE.Mesh(new THREE.PlaneGeometry(.9, .7), EP.glowTexMat(EP.roomTex("warm", i), 1.2)); w.position.set(b.position.x - side*(b.geometry.parameters.width/2 + .01), 2.2 + H(i, 6)*2, b.position.z + 1); w.rotation.y = side*PI/2; CR.own.add(w); } }
    for (let z = 8; z > -70; z -= 11){ const pole = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 8, 8), new THREE.MeshStandardMaterial({ color: TK.lin("#3a3a3c"), roughness: .8 })); pole.position.set(-1.2, 4, z); CR.own.add(pole); }
    CR.rift = FXM.rift(); CR.rift.setState("hairline"); CR.rift.group.position.set(3.5, -.2, -7); CR.rift.group.scale.set(1.5, 2.6, 1); g.add(CR.rift.group);
    CR.tear = new THREE.Mesh(new THREE.PlaneGeometry(.6, 5.4), new THREE.MeshBasicMaterial({ map: FX.glowTex(), color: TK.lin("#d9a8ff").multiplyScalar(2.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    CR.tear.material.toneMapped = false; CR.tear.position.set(3.5, 2.4, -6.9); g.add(CR.tear);
    CR.car = VEH.hatch(); CR.car.group.rotation.y = PI; g.add(CR.car.group); CR.car.setState("normal");
    CR.rl = new THREE.PointLight(TK.lin("#b05aff"), 0, 30, 1.4); CR.rl.position.set(3.5, 2.5, -6); g.add(CR.rl);
    CR.hl = new THREE.SpotLight(TK.lin("#fff2d6"), 0, 26, .5, .6, 1.4); g.add(CR.hl); g.add(CR.hl.target);
    CR.sig = new THREE.PointLight(TK.lin("#ff3a2a"), 0, 10, 2); CR.sig.position.set(4.9, 2.4, 2.3); g.add(CR.sig);
    g.add(new THREE.HemisphereLight(0x4a5a80, 0x08080c, .32));
    CR.rain = SET.rainKit(g, [26, 12, 30], false, 900, "#aebdd6"); CR.rain.grp.position.set(3.5, 0, -2);
    CR.col = CRE.collector(); CR.col.group.position.set(3.5, 0, -4.2); CR.col.group.rotation.y = 0; CR.col.group.scale.setScalar(1.6); g.add(CR.col.group);
    CR.colHead = CR.col.group.getObjectByName("head") || CR.col.group;
    CR.deer = EP.reindeer(); CR.deer.group.position.set(-24, .12, .2); CR.deer.group.rotation.y = PI/2; CR.deer.group.visible = false; g.add(CR.deer.group); }
  // the crossing shots happen at the real Lantern Crossing (town.js, lane x -150 over the line at z 21) inside the lookout's town
  if (LK.town && LK.town.group && LK.town.group.name === "town"){ const tp = LK.town.group.position, gy = TOWN.groundAt ? TOWN.groundAt(-150, 21) : 0;
    CR.group.position.copy(LK.group.position).add(tp).add(V(-150 - 3.5, gy, 21)); CR.own.visible = false; CR.inTown = true; }
  // the Lantern Crossing's barrier arms and red lamps (audit A3), made here because the town's own arms and blinking live in city/js/play.js,
  // which the trailer doesn't load. The lamps flash in turn with the bell, on both faces of each post. The arms stand up in the hook and
  // come down from 5.0 s (design clock) in T2, once the car and the lens are past the near arm, and stay down for the rest of the film.
  CR.xs = null;
  if (CR.inTown && TOWN.xings){ const tg = LK.town.group, glowT = FX.glowTex(), XS = { arms: [], lamps: [] };
    const stripe = TK.canvas(256, 16, (x, w, h) => { for (let i = 0; i < 8; i++){ x.fillStyle = i % 2 ? "#1a1a1a" : "#f2c230"; x.beginPath(); x.moveTo(i*32, 0); x.lineTo(i*32 + 32, 0); x.lineTo(i*32 + 24, h); x.lineTo(i*32 - 8, h); x.fill(); } });
    stripe.encoding = THREE.sRGBEncoding; const armM = new THREE.MeshStandardMaterial({ map: stripe, roughness: .5 }), tipM = new THREE.MeshBasicMaterial({ color: TK.lin("#ff2a1a"), toneMapped: false });
    const houseM = new THREE.MeshStandardMaterial({ color: TK.lin("#1d1d1d"), roughness: .6, metalness: .3 });
    for (const X of TOWN.xings.filter(X => X.x === -150)){
      const piv = new THREE.Group(); piv.name = "xingArm"; piv.position.copy(X.pivot); const arm = new THREE.Mesh(new THREE.BoxGeometry(X.len, .07, .07), armM); arm.position.x = X.len/2*X.dir; arm.castShadow = true; piv.add(arm);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .02), tipM); tip.position.set((X.len - .2)*X.dir, 0, .05); piv.add(tip); tg.add(piv); XS.arms.push({ piv, dir: X.dir });
      X.lamps.forEach((p, i) => { const dz = p.z - X.z; // the town gives the front lamps; the back face gets its own housing and lamp here
        for (const back of [0, 1]){ const q = p.clone(); if (back){ q.z = X.z - dz*(.19/.22); const h = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .1, 16), houseM); h.position.set(q.x, q.y, X.z - dz*(.13/.22)); h.rotation.x = PI/2; tg.add(h); }
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: TK.lin("#ff2a10"), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })); s.position.copy(q); s.scale.setScalar(.9); tg.add(s);
          const d = new THREE.Mesh(new THREE.CircleGeometry(.17, 16), new THREE.MeshBasicMaterial({ color: TK.lin("#3a0a06"), toneMapped: false })); d.position.copy(q); d.rotation.y = X.ry + (back ? PI : 0); d.position.z += Math.sign(q.z - X.z)*.005; tg.add(d);
          XS.lamps.push({ s, d, i }); } }); }
    XS.step = t => { const c = Math.floor(t*2), down = t < 3.0 ? 1 - sm(2.25, 2.95, t) : sm(5.0, 8.0, t);
      for (const L of XS.lamps){ const lit = (c + L.i) % 2 === 0; L.s.visible = lit; L.d.material.color.copy(TK.lin(lit ? "#ff3a1a" : "#3a0a06")).multiplyScalar(lit ? 3 : 1); }
      for (const A of XS.arms) A.piv.rotation.z = A.dir*(1 - down)*1.5; };
    CR.xs = XS; }
  // the hook's train (audit B2: the crossing rang for nothing): three commuter cars on the far track (town z 18.5) running west past the
  // lens, lit windows streaming in the rain; the tail clears just as the rift tears open. Arms down while it passes, up by 3.0 s.
  CR.train = null; CR.folk = [];
  if (CR.inTown && VEH.train){ const tr = new THREE.Group(), cars = [VEH.train({ cab: true }), VEH.train(), VEH.train({ cab: true })]; tr.name = "hookTrain";
    cars.forEach((c, i) => { c.group.position.x = i*20.6; c.group.rotation.y = i === 2 ? PI/2 : -PI/2; c.setState("normal"); tr.add(c.group); });
    const spill = new THREE.PointLight(TK.lin("#ffdcae"), 0, 18, 2); spill.position.set(20.6, 2.0, 3.4); tr.add(spill); // window light on the wet road, carried with the middle car
    const cab = new THREE.SpotLight(TK.lin("#fff4dc"), 0, 60, .35, .5, 1.2); cab.position.set(-11, 1.4, 0); cab.target.position.set(-40, .2, 0); tr.add(cab); tr.add(cab.target);
    tr.position.set(0, .06, TOWN.RAIL.z1 - 21); tr.visible = false; CR.group.add(tr); CR.train = { group: tr, cars, spill, cab, x: t => -19.8 - 15.2*t };
    // people waiting behind the far barrier, under umbrellas, watching; the rift lights them from behind
    const umb = col => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: TK.lin(col), roughness: .35, metalness: 0, side: THREE.DoubleSide });
      const can = new THREE.Mesh(new THREE.ConeGeometry(.52, .26, 10, 1, true), m); can.position.y = .13; g.add(can);
      const rib = new THREE.MeshStandardMaterial({ color: TK.lin("#2a2a2a"), roughness: .5, metalness: .6 }), sh = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1, 6), rib); sh.name = "shaft"; g.add(sh);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .08, 6), rib); tip.position.y = .3; g.add(tip); return g; };
    [["suit", 1.15, -10.7, "#1b1d22", .15], ["laundry", 1.85, -11.3, "#7a2a2a", -.1], ["elder", .45, -11.6, "#2a3a5a", .3], ["varsity", 6.1, -10.8, "#e8e6e0", -.25], ["worker", 6.9, -11.5, "", -.4]].forEach(([kind, x, z, col, yaw], i) => {
      const r = CAST.crowd(kind); r.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); CR.group.add(r.group); r.group.position.set(x, 0, z); r.group.rotation.set(0, yaw, 0); const u = col ? umb(col) : null; if (u) CR.group.add(u);
      CR.folk.push({ r, u, x, z, yaw, i }); r.group.visible = false; if (u) u.visible = false; }); }
  CR.stepFolk = (t, dt, snap, on) => { for (const F of CR.folk){ F.r.group.visible = on; if (F.u) F.u.visible = on; if (!on) continue;
      // umbrella holders: right forearm up, hand at chest height; the umbrella's shaft runs from the hand to the canopy over the head
      pose(F.r, "idle", t + F.i*1.7, F.u ? { upperArmR: [-.35, 0, -.25], foreArmR: [-1.45, 0, .2] } : { head: [.05, .25, 0] }, null, snap, dt);
      if (F.u){ const h = wp(F.r.bones.handR).sub(CR.group.position), top = wp(F.r.bones.head).sub(CR.group.position).add(V(.03 + .02*sn(t*1.3 + F.i), .34 + .015*sn(t*.9 + F.i*2), .08));
        const d = top.clone().sub(h), L = Math.max(.3, d.length()); F.u.position.copy(top); F.u.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
        const sh = F.u.getObjectByName("shaft"); sh.scale.y = L; sh.position.y = -L/2; } } };
  CR.stepTrain = (t, on) => { const T = CR.train; if (!T) return; T.group.visible = on; if (!on){ T.spill.intensity = T.cab.intensity = 0; return; }
    T.group.position.x = T.x(t); T.cars.forEach(c => c.update(t)); T.spill.intensity = 6 + sn(t*23)*.8; T.cab.intensity = 14; };
  // Mina (S, STARLIGHT) and her spear, the small rift it kills, the burst
  const mina = CAST.mina(); mina.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const ST = { spear: FX.spear(2.2, "#cfe6ff"), rift: FXM.rift(), burst: FX.sprite(FX.glowTex(), "#cfe6ff", 1), light: new THREE.PointLight(TK.lin("#bcd8ff"), 0, 40, 1.6), glints: new THREE.Group(), hand: FX.sprite(FX.glowTex(), "#cfe6ff", .5) };
  for (const k of ["spear", "rift", "burst", "light", "glints", "hand"]) MT.group.add(ST[k].group || ST[k]); ST.rift.group.visible = false; ST.spear.visible = false; ST.hand.visible = false;
  ST.trail = new THREE.Group(); for (let i = 0; i < 12; i++) ST.trail.add(FX.sprite(FX.glowTex(), "#d8ecff", .5)); ST.trail.visible = false; MT.group.add(ST.trail);
  for (let i = 0; i < 26; i++){ const c = FX.sprite(FX.starTex(), "#e6f2ff", .25 + H(i, 3)*.35); ST.glints.add(c); }
  // Kagari, his blank card, his phone
  const kag = CAST.kagari(); kag.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const card = new THREE.Mesh(new THREE.BoxGeometry(.086, .054, .0012), new THREE.MeshStandardMaterial({ color: TK.lin("#f1ede4"), roughness: .38, metalness: 0 }));
  const cardEdge = new THREE.Mesh(new THREE.PlaneGeometry(.07, .006), new THREE.MeshBasicMaterial({ color: TK.lin("#b8b2a6") })); cardEdge.position.set(0, .019, .0007); card.add(cardEdge);
  const alert = EP.alertTex(true), phone = PROP.phone("kagari", alert); phone.scale.setScalar(1.25);
  const phoneLight = new THREE.PointLight(TK.lin("#ff6a7a"), 0, 1.4, 2); phone.add(phoneLight); phoneLight.position.set(0, 0, .12);
  // the town far below the hill, at night: the skyline diorama with its eye-shaped rift, scaled up, past the road's end
  const endP = HR.road.at(1).p;
  const heroCar = VEH.hatch(); LK.group.add(heroCar.group); heroCar.setState("normal");
  const driveCar = VEH.hatch(); HR.group.add(driveCar.group); driveCar.setState("normal");
  for (const c of [CR.car, heroCar, driveCar]) c.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (TK.bake && !ctx.G.lite){ try { TK.bake(LA.group, { res: 150 }); } catch (e) { console.warn("bake", e); } }

  /* ---------- lightning: midpoint-displaced channels with branches, drawn as a hard core and a wide glow, 3 to 5 return strokes;
     the flash lights the whole set for a few frames (a cool directional light, the sky, the exposure) ---------- */
  class Poly extends THREE.Curve { constructor(p){ super(); this.p = p; } getPoint(t, o = new THREE.Vector3()){ const n = this.p.length - 1, f = t*n, i = Math.min(n - 1, Math.floor(f)); return o.copy(this.p[i]).lerp(this.p[i + 1], f - i); } }
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.95, .97, 1.0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); coreM.toneMapped = false;
  const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .62, 1.3), transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); glowM.toneMapped = false;
  const glowM2 = glowM.clone(); glowM2.opacity = .035; glowM2.toneMapped = false;
  function channel(a, b, seed, rough = .3, depth = 8){ let pts = [a.clone(), b.clone()]; let amp = a.distanceTo(b)*rough; let s = seed;
    for (let d = 0; d < depth; d++){ const out = [pts[0]]; for (let i = 0; i < pts.length - 1; i++){ const m = pts[i].clone().lerp(pts[i + 1], .5); s++; m.x += (H(s, 1) - .5)*amp; m.z += (H(s, 2) - .5)*amp; m.y += (H(s, 3) - .5)*amp*.3; out.push(m, pts[i + 1]); } pts = out; amp *= .52; } return pts; }
  function boltGroup(a, b, seed, w = 1){ const g = new THREE.Group(), main = channel(a, b, seed);
    const tube = (p, r, m) => { const mesh = new THREE.Mesh(new THREE.TubeGeometry(new Poly(p), p.length*2, r, 5, false), m); mesh.frustumCulled = false; g.add(mesh); };
    tube(main, .22*w, coreM); tube(main, 1.1*w, glowM); tube(main, 3.0*w, glowM2);
    for (let k = 0; k < 7; k++){ const i = 8 + Math.floor(H(seed, k)*(main.length*.7)), st = main[i]; const dir = main[Math.min(main.length - 1, i + 6)].clone().sub(st); dir.x += (H(seed, k + 9) - .5)*dir.length()*1.4; dir.z += (H(seed, k + 19) - .5)*dir.length()*1.4;
      const br = channel(st, st.clone().addScaledVector(dir, 1.6 + H(seed, k + 3)*2.5), seed + 100*k, .3, 5); tube(br, .09*w, coreM); tube(br, .7*w, glowM); }
    g.visible = false; return g; }
  // strikes: [film second, set, from, to, seed, width, strokes]
  const STRIKES = [[.12, CR, V(-40, 140, -120), V(-14, 0, -46), 11, 1.4, 4], [1.25, CR, V(60, 160, -150), V(30, 0, -60), 23, 1.1, 3], [2.2, CR, V(10, 150, -110), V(3.5, 6, -9), 31, 1.6, 5],
    [23.15, CR, V(-90, 150, -60), V(-40, 0, -30), 41, 1.3, 4], [24.1, CR, V(-120, 150, 40), V(-60, 0, 20), 53, 1.0, 3], [25.9, LK, V(260, 320, -900), V(210, -90, -640), 61, 4, 3], [27.6, LK, V(-300, 360, -980), V(-230, -95, -620), 71, 4.5, 5]]
    .map(([t, set, a, b, seed, w, n]) => { const g = boltGroup(a, b, seed, w); set.group.add(g); const st = []; let u = 0; for (let i = 0; i < n; i++){ st.push(t + u); u += .05 + H(seed, i)*.09; } return { t, set, g, st }; });
  const flashAt = t => { let f = 0; for (const s of STRIKES) for (const u of s.st){ const d = t - u; if (d >= 0 && d < .6) f = Math.max(f, Math.exp(-d*14)*(u === s.st[0] ? 1 : .8)); } return f; };
  const boltOn = (s, t) => s.st.some(u => t >= u && t < u + .055);
  const flashL = new THREE.DirectionalLight(TK.lin("#cfdcff"), 0); flashL.position.set(-30, 90, -60); scene.add(flashL);

  /* ---------- helpers (as in the episode parts) ---------- */
  let T = 0;
  const look = (pos, at, mm, roll = 0, hh = 0) => { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(at);
    if (hh){ cam.rotateY(hh*(sn(T*.83 + 1.1)*.55 + sn(T*1.91 + .3)*.3 + sn(T*4.7)*.08)); cam.rotateX(hh*(sn(T*1.07 + 2.2)*.5 + sn(T*2.33)*.28 + sn(T*5.9 + 1)*.07)); roll += hh*.6*(sn(T*.61 + .7)*.7 + sn(T*1.7)*.3); }
    // gate weave: the frame sits a hair differently on each film frame (24 a second), as a print through a projector does
    const fr = Math.floor(T*24), hw = k => (Math.sin(fr*12.9898 + k*78.233)*43758.5453 % 1); cam.rotateX(hw(1)*.00045); cam.rotateY(hw(2)*.00035);
    if (roll) cam.rotateZ(roll); if (mm){ cam.fov = EP.fov(mm); } cam.updateProjectionMatrix();
    // the lens: wider glass bends the frame a little more and softens its corners
    const LP = PLAYER.post && PLAYER.post.lens; if (LP && LP.uniforms.uBarrel){ const f = mm || 35; LP.uniforms.uBarrel.value = .05 + .3*Math.max(0, Math.min(1, (40 - f)/20)); LP.uniforms.uSoft.value = f > 60 ? .35 : .6; } };
  const camDir = V(), focus = (p, ap = .003, mb = .01) => { if (!p){ PLAYER.dof(0); return; } cam.updateMatrixWorld(true); cam.getWorldDirection(camDir); PLAYER.dof(Math.max(.2, p.clone().sub(cam.position).dot(camDir)), ap, mb); };
  // the film look on every shot (audit C4): highlights roll off, fine two-layer grain at 24 a second, a breath of flicker,
  // teal in the shadows and warmth in the highlights on top of each shot's own grade
  const grade = o => { PLAYER.grade(o); const P = PLAYER.post; if (!P || !P.grade) return; const R = P.grade.uniforms; if (!R.uRoll) return;
    R.uRoll.value = .9; R.uGrainS.value = 1.6; R.uGrain.value = .05; R.uFlick.value = .016;
    R.uShadowT.value.add(V(-.006, .004, .012)); R.uHighT.value.add(V(.014, .006, -.008)); };
  const wp = o => { o.updateMatrixWorld(true); return o.getWorldPosition(V()); };
  const pose = (rig, name, t, bones, face, snap, dt) => { rig.exprLock = face || null; driveRig(rig, name, t, snap ? 1 : Math.max(dt, 1/60));
    if (bones) for (const n in bones){ const b = rig.bones[n]; if (!b) continue; const v = bones[n]; b.rotation.set(v[0], v[1], v[2]); } };
  const place = (rig, parent, x, y, z, yaw) => { if (rig.group.parent !== parent) parent.add(rig.group); rig.group.position.set(x, y, z); rig.group.rotation.set(0, yaw, 0); rig.group.visible = true; };
  let BOLT = false; const lens = (o) => { const P = PLAYER.post; if (!P || !P.lens) return; const L = P.lens.uniforms; L.uWet.value = o.wet || 0; L.uSheet.value = o.sheet || 0; L.uDrops.value = o.drops || 0; L.uStreak.value = o.streak ?? .3; if (L.uHal) L.uHal.value = BOLT ? 0 : (o.hal ?? .35); if (BOLT) L.uStreak.value = 0; };
  const fogs = { cr: new THREE.FogExp2(TK.lin("#0b0f1a"), .016), la: null, hrn: new THREE.FogExp2(TK.lin("#0a0c16"), .0035), ey: new THREE.FogExp2(TK.lin("#06070c"), .05) };
  const sets = [LA, MT, HR, CR, LK], FOGUP = V(0, 1, 0), FOGC = new THREE.Color(0, 0, 0);
  const setLoc = (S, fog, bg) => { sets.forEach(s => { s.group.visible = s === S || (S === CR && s === LK && CR.inTown); }); scene.fog = fog || null; scene.background = TK.lin(bg || "#05060a");
    if (TK.setFog) TK.setFog(false, .03, .25, -1, 3, FOGUP, FOGC); TK.LOOK.wet.value = S === CR ? 1 : S === LA ? .35 : 0; };
  const far = f => { if (cam.far !== f){ cam.far = f; cam.updateProjectionMatrix(); } };
  const lights = (car, on) => EP.lights(car, on);
  const seatKag = (car, t) => { car.seatRig(kag, "drive", t); kag.group.visible = true; };

  /* ---------- the shots ---------- */
  const crossNight = (t, dt, snap, k) => { setLoc(CR, fogs.cr, "#070a12"); if (LK.town.rift) LK.town.rift.group.visible = false; if (LK.stars) LK.stars.visible = false; far(400); CR.cross.update(t); CR.rift.update(t); CR.rain.tick(t);
    CR.sig.intensity = CR.xs ? (Math.floor(t*2) % 2 ? .6 : 3) : (sn(t*PI*2*1.1) > 0 ? 3 : .2); CR.col.group.visible = false; lens({ wet: .6, drops: .45, sheet: .2, streak: .4 }); };
  const apply = (t, dt, snap) => { T = t; if (CR.xs) CR.xs.step(t); const fl = flashAt(t); BOLT = false; STRIKES.forEach(s => { s.g.visible = boltOn(s, t); if (s.g.visible) BOLT = true; });
    flashL.intensity = fl*9; renderer.toneMappingExposure = 1.05 + fl*.6; kag.group.visible = false; card.visible = false; phone.visible = false; phoneLight.intensity = 0;
    for (const c of [CR.car, heroCar, driveCar]) c.group.visible = false; CR.stepTrain(t, false); CR.stepFolk(t, dt, snap, false);
    /* 1 · 0-3: the hook. Low on the wet road; three strikes, the bells, the rift tears open on the third */
    if (t < 3.0){ const k = t/3.0; crossNight(t, dt, snap, k); CR.stepTrain(t, t < 2.9); CR.stepFolk(t, dt, snap, true);
      CR.rift.setState(t < 2.25 ? "hairline" : t < 2.6 ? "spreading" : "web"); const open = sm(2.2, 2.8, t); CR.tear.visible = open > .02; CR.tear.scale.set(.25 + open*1.6 + sn(t*11)*.08, open*1.3, 1); CR.tear.material.opacity = open*(.75 + sn(t*13)*.15);
      CR.rl.intensity = open*7 + fl*3; CR.hl.intensity = 0;
      const O = CR.group.position; look(V(1.0 - k*.3, .55 + k*.15, 9.5 - k*1.6).add(O), V(3.3, 2.5 + k*.6, -7).add(O), 24, -.02, .0018); grade({ con: .1, warm: -.6, sat: .9, vig: .2 });
      focus(V(2003.5, 1.5, -2), .0016, .006); return; }
    /* 2 · 3-7.6: ten years ago. The hatchback, lamps up, rolls over the tracks toward the tear and into it; white-violet at the end */
    if (t < 7.6){ const lt = t - 3, k = lt/4.6; crossNight(t, dt, snap, k); CR.stepFolk(t, dt, snap, true); CR.rift.setState("web");
      const c = CR.car, z = lerp(9.5, -6.6, ioS(k)*.88 + k*.12); c.group.visible = sm(.86, .97, k) < .95; c.group.position.set(3.75, 0, z); lights(c, true); c.update(t, snap ? 1 : Math.max(dt, .016));
      CR.tear.visible = true; CR.tear.scale.set(1.3 + sn(t*9)*.08 + k*.9, 1 + k*.3, 1); CR.tear.material.opacity = .8 + sn(t*13)*.15;
      CR.rl.intensity = 7 + sn(t*5)*2 + k*9; CR.hl.intensity = 9; CR.hl.position.set(3.75, .9, z - 1.6); CR.hl.target.position.set(3.6, .3, z - 9);
      const O = CR.group.position; look(V(6.2 - k*.9, .85 + k*.25, z + lerp(4.6, 7.8, k)).add(O), V(3.6, 1.0 + k*.6, z - 3.4).add(O), 32, .01, .0015);
      grade({ con: .1, warm: -.5, sat: .95, vig: .18 }); focus(wp(c.group).add(V(0, .8, 0)), .0012, .006);
      const w = sm(7.0, 7.6, t); renderer.toneMappingExposure += w*3.5; return; }
    /* 3 · 7.6-11.6: dawn after. The shrine on the summit; the camera rises up the stair line toward the torii and the hall */
    if (t < 10.6){ const lt = t - 7.6, k = lt/3; ST.rift.group.visible = ST.spear.visible = ST.hand.visible = ST.trail.visible = ST.glints.visible = false; ST.burst.material.opacity = 0; ST.light.intensity = 0; mina.group.visible = false;
      setLoc(MT, MT.fog, "#d8c3ae"); far(5000); MT.update(t); lens({ hal: .5, streak: 0 });
      const O = MT.group.position, z = lerp(MT.stairZ0 - 6, MT.stairZ0 + 22, ioS(k)), cx = .6 - k*.3, y = Math.max(MT.h(cx, z) + 1.6, MT.stairH(Math.max(MT.stairZ0, z)) + 1.7) + k*1.2;
      look(V(O.x + cx, O.y + y, O.z + z), V(O.x, O.y + MT.stairH(MT.stairZ1) + 3 - k*2, O.z + MT.stairZ1), 35, 0, .0009);
      grade({ con: .02, warm: .25, sat: .92, vig: .12, lift: .01 }); focus(V(O.x, O.y + MT.stairH(MT.stairZ0 + 30), O.z + MT.stairZ0 + 30), .0009, .004); renderer.toneMappingExposure = 1.0 + (1 - sm(7.6, 8.4, t))*2.6; return; }
    /* 3b · 10.6-16.0: powers. Mina (S) at the top of the stair at dawn throws a STARLIGHT spear into a small rift down the stair; it bursts; then close on her */
    if (t < 16.0){ const lt = t - 10.6; setLoc(MT, MT.fog, "#d8c3ae"); far(5000); MT.update(t); lens({ hal: .35, streak: 0 });
      const O = MT.group.position, zt = MT.stairZ1 - 6, my = MT.stairH(zt); place(mina, MT.group, .4, my, zt, PI);
      pose(mina, "starlight", Math.min(Math.max(lt, .32), 1.35) + .9375, {}, "determined", snap, dt);
      const tz = MT.stairZ1 - 26, tgt = V(O.x - 1.5, O.y + MT.stairH(tz) + 5.5, O.z + tz); ST.rift.group.position.copy(tgt).sub(O).add(V(0, -1.6*1.6, 0)); ST.rift.group.visible = true;
      ST.rift.setState(lt < 1.45 ? "open" : lt < 1.8 ? "web" : lt < 2.2 ? "spreading" : "hairline"); ST.rift.group.scale.setScalar(1.6*(lt < 1.45 ? 1 : Math.max(.01, 1 - (lt - 1.45)/1.2))); ST.rift.update(t);
      // ONE bolt: gripped in her hand during the wind-up (the rig's own starlight spear), thrown from that hand at release (lt 1.0).
      // The rig's starburst copy (its own flying spear) is hidden so she never throws a spear while still holding one.
      if (mina.fx){ if (mina.fx.starburst) mina.fx.starburst.visible = false; if (mina.fx.starlight) mina.fx.starlight.visible = lt < 1.0; }
      const hand = wp(mina.bones.handR), fly = sm(1.0, 1.45, lt); ST.spear.visible = lt >= 1.0 && lt < 1.45; ST.spear.scale.setScalar(.55);
      const path = f => hand.clone().lerp(tgt, f).add(V(0, Math.sin(f*PI)*1.2, 0));
      if (ST.spear.visible){ ST.spear.scale.setScalar(.8); ST.spear.position.copy(path(fly)).sub(O);
        const d = tgt.clone().sub(hand).normalize(); d.y += Math.cos(fly*PI)*.25; ST.spear.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
      // light trail behind the bolt so the throw reads against the bright mist
      ST.trail.visible = lt >= 1.0 && lt < 1.6; ST.trail.children.forEach((s, i) => { const f = Math.max(0, fly - i*.03); s.visible = fly - i*.03 > 0 || i === 0; s.position.copy(path(f)).sub(O);
        s.material.opacity = (1 - i/ST.trail.children.length)*.85*(lt < 1.45 ? 1 : Math.max(0, 1 - (lt - 1.45)/.15)); s.scale.setScalar(.55 - i*.03); });
      const boom = lt > 1.45 ? Math.exp(-(lt - 1.45)*2.2) : 0; ST.burst.position.copy(tgt).sub(O); ST.burst.material.opacity = boom*.9; ST.burst.scale.setScalar(4 + (1 - boom)*14); ST.light.position.copy(ST.burst.position); ST.light.intensity = boom*40 + (lt > .3 && lt < 1.45 ? 3 : 0);
      ST.glints.position.copy(ST.burst.position); ST.glints.visible = lt > 1.45; ST.glints.children.forEach((c, i) => { const a = (lt - 1.45)*(.6 + (i % 5)*.15); c.position.set(Math.cos(i*2.4)*a*3, Math.sin(i*1.7)*a*2 - a*a*.6, Math.sin(i*2.4)*a*3); c.material.opacity = Math.max(0, 1 - (lt - 1.45)/2.5); });
      const hd = wp(mina.bones.head);
      if (lt < 2.9){ const k = lt/2.9; ST.hand.visible = false; look(V(O.x + 1.5 - k*.3, O.y + MT.stairH(zt + 2.8) + 1.75, O.z + zt + 2.8 - k*.4), hd.clone().lerp(tgt, .12 + k*.1), 34, 0, .0012); focus(hd, .002, .01); }
      else { const k = (lt - 2.9)/2.5; const fwd = V(0, 0, 1); look(hd.clone().add(V(1.2 - k*.3, -.05, -1.5 + k*.35)), hd.clone().add(V(0, -.04, 0)), 55, 0, .0009); focus(hd, .006, .014);
        ST.hand.position.copy(hand).sub(O); ST.hand.visible = true; ST.hand.scale.setScalar(.16 + Math.sin(t*9)*.02); ST.hand.material.opacity = .45 + Math.sin(t*9)*.1; }
      grade({ con: .05, warm: .15, sat: .95, vig: .14, lift: .01 }); renderer.toneMappingExposure = 1.0 + boom*.5; return; }
    /* 4a · 16.0-17.2: the blank card. 4b · 17.2-18.6: his face, the CRT's light, red glasses */
    if (t < 18.6){ setLoc(LA, null, "#05060a"); far(60); LA.update(t); if (LA.across) LA.across.pass(-1); lens({ wet: .1, streak: .2 });
      LA.scrMat.uniforms.uPower.value = 1; LA.L.crt.intensity = 2.6*(1 + sn(t*23)*.03); LA.L.tube.intensity = 1.1; LA.L.street.intensity = 4.5;
      const m = LA.marks.chair; place(kag, LA.group, m.x, 0, m.z + .05, -2.62); const lift = sm(15.6, 16.3, t);
      pose(kag, "sit", t, { head: [.22 - .1*sm(17.2, 18.2, t), .05, 0], neck: [.06, 0, 0], spine: [.1, 0, 0], upperArmR: [-.75*lift - .3, .1, -.25], foreArmR: [-1.55, 0, 0], handR: [.15, 0, .1], upperArmL: [-.3, 0, .08], foreArmL: [-.95, 0, 0] }, "flat", snap, dt);
      if (card.parent !== kag.bones.handR){ kag.bones.handR.add(card); card.position.set(0, -.07, .045); card.rotation.set(-.3, 0, .1); } card.visible = true;
      const hc = wp(card), hd = wp(kag.bones.head);
      if (t < 17.2){ const k = (t - 16.0)/1.2; const fw = V().subVectors(hd, hc).setY(0).normalize(); const sd = V(fw.z, 0, -fw.x);
        look(hc.clone().addScaledVector(fw, -.42 + k*.06).addScaledVector(sd, .12).add(V(0, .12, 0)), hc.clone().add(V(0, -.005, 0)), 85, .03, .0008);
        grade({ con: .08, warm: -.25, sat: .9, vig: .2 }); focus(hc, .009, .014); }
      else { const k = (t - 17.2)/1.4, tv = wp(LA.tv.userData.screen); const fw = V().subVectors(tv, hd).setY(0).normalize(), sd = V(fw.z, 0, -fw.x);
        const fc = hd.clone().add(V(0, .1, 0)); look(fc.clone().addScaledVector(fw, 1.45 - k*.2).addScaledVector(sd, .22).add(V(0, .03, 0)), fc.clone().add(V(0, -.06, 0)), 65, 0, .0008);
        grade({ con: .1, warm: -.3, sat: .9, vig: .22 }); focus(hd, .007, .012); }
      return; }
    /* 5a · 16.2-18.6: the hill road at dusk, the hatchback climbing (drone). 5b · 18.6-20.6: low beside it, the lamps flip up */
    if (t < 21.8){ setLoc(HR, HR.fog, "#3a3050"); far(5000); lens({ hal: .45, streak: .1 });
      const O = HR.group.position, c = driveCar, kk = lerp(.18, .62, (t - 18.6)/3.2), at = HR.road.at(kk); c.group.visible = true;
      c.group.position.copy(at.p); c.group.rotation.set(0, at.yaw, 0); lights(c, t > 20.9); c.update(t, snap ? 1 : Math.max(dt, .016)); seatKag(c, t);
      const P = wp(c.group);
      if (t < 20.6){ const k = (t - 18.6)/2; look(P.clone().add(V(-17 + k*5, 11 - k*2, 15 - k*3)), P.clone().add(V(0, .8, 0)), 28, 0, .0012); grade({ con: .06, warm: .35, sat: 1, vig: .14 }); focus(P, .0008, .004); renderer.toneMappingExposure = 1.4; }
      else { const k = (t - 20.6)/1.2; const sd = V(cs(at.yaw), 0, -sn(at.yaw)), fw = V(sn(at.yaw), 0, cs(at.yaw));
        look(P.clone().addScaledVector(sd, -2.6).addScaledVector(fw, 6.5 - k*2.5).add(V(0, .75, 0)), P.clone().addScaledVector(fw, 1.2).add(V(0, .7, 0)), 30, 0, .0016);
        grade({ con: .08, warm: .2, sat: 1, vig: .16 }); focus(c.lampWorld(1), .002, .008); }
      return; }
    /* 6a · 20.6-22.4: his phone lights in the dark laundromat: RIFT: LAST TRAIN, CLASS B */
    if (t < 23.0){ setLoc(LA, null, "#05060a"); far(60); LA.update(t); lens({ wet: .1, streak: .2 }); LA.scrMat.uniforms.uPower.value = 0; LA.L.crt.intensity = 0; LA.L.tube.intensity = .25; LA.L.street.intensity = 2.5;
      const m = LA.marks.chair; place(kag, LA.group, m.x, 0, m.z + .05, -2.62);
      pose(kag, "sit", t, { head: [.38, .05, 0], neck: [.1, 0, 0], spine: [.12, 0, 0], upperArmR: [-1.0, .15, -.25], foreArmR: [-1.5, 0, 0], handR: [.3, 0, 0], upperArmL: [-.3, 0, .08], foreArmL: [-.95, 0, 0] }, "worried", snap, dt);
      const on = sm(21.9, 22.0, t), buzz = t > 21.95 && t < 22.7 ? sn(t*95)*.002 : 0; phoneLight.intensity = on*1.8;
      // phone held where his right hand is, but drawn on its own (his fingers wrapped over the screen in the ECU)
      if (phone.parent !== LA.group) LA.group.add(phone); kag.group.updateMatrixWorld(true); LA.group.updateMatrixWorld(true);
      const hm = kag.bones.handR.matrixWorld.clone().multiply(new THREE.Matrix4().compose(V(buzz, -.08, .04), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.9, 0, 0)), V(1.25, 1.25, 1.25)));
      new THREE.Matrix4().copy(LA.group.matrixWorld).invert().multiply(hm).decompose(phone.position, phone.quaternion, phone.scale);
      phone.visible = true; kag.group.visible = false; phone.updateMatrixWorld(true);
      const pp = wp(phone), qn = new THREE.Quaternion(); phone.getWorldQuaternion(qn); const nrm = V(0, 0, 1).applyQuaternion(qn), upv = V(0, 1, 0).applyQuaternion(qn);
      look(pp.clone().addScaledVector(nrm, .34).addScaledVector(upv, -.05), pp, 70, 0, .001); cam.up.copy(upv); cam.lookAt(pp); cam.rotateZ(.06); grade({ con: .12, warm: -.1, sat: 1, vig: .26 }); focus(pp, .01, .016); return; }
    /* 6b · 23.0-24.8: the crossing again. Far down the line, on the rails, the reindeer thing stands and stares; the flashes show it */
    if (t < 24.8){ const k = (t - 23.0)/1.8; crossNight(t, dt, snap, k); CR.rift.setState("open"); CR.tear.visible = true; CR.tear.material.opacity = .35; CR.rl.intensity = 2 + fl*4; CR.hl.intensity = 0;
      CR.deer.group.visible = true; const O = CR.group.position, camP = V(2.3 - k*.9, 1.5, 1.9 - k*.3).add(O); CR.deer.update(t, camP); lens({ wet: .5, drops: .4, sheet: .2, streak: 0, hal: .1 });
      const dh = wp(CR.deer.head); look(camP, dh.clone().add(V(0, -.9, 0)), 85 + k*15, 0, .0014); grade({ con: .16, warm: -.6, sat: .85, vig: .3 }); focus(dh, .002, .008);
      renderer.toneMappingExposure = .9 + fl*1.6; return; }
    /* 7 · 24.6-30: the lookout. Kagari by the car at the guard rail, the town far below, the rift over it; lights on at 26.4; crane up and back; title at 27.6 */
    { const lt = t - 24.8, k = lt/5.2; setLoc(LK, LK.fog, "#05060c"); far(5000); LK.update(t); if (LK.town.rift) LK.town.rift.group.visible = true; if (LK.stars) LK.stars.visible = true; lens({ hal: .5, streak: .3, drops: .08 });
      const O = LK.group.position, c = heroCar; c.group.visible = true; c.group.position.set(-2.2, LK.h(-2.2, -7), -7); c.group.rotation.set(0, PI, 0); lights(c, t > 26.6); c.update(t, snap ? 1 : Math.max(dt, .016));
      place(kag, LK.group, .9, LK.h(.9, -9.4), -9.4, PI + .1); pose(kag, "idle", t, { head: [.04, .1, 0], upperArmR: [-.05, 0, -.1], upperArmL: [-.05, 0, .1] }, "determined", snap, dt);
      const hd = wp(kag.bones.head), town = wp(LK.town.group);
      const camP = V(O.x + lerp(2.4, 4.5, io(k)), O.y + lerp(1.3, 5.5, io(k)), O.z + lerp(-4.2, 3.5, io(k)));
      look(camP, V(O.x + lerp(.4, 0, k), O.y + lerp(1.2, -6, io(k)), O.z - lerp(14, 60, io(k))), lerp(40, 30, k), 0, .0012);
      grade({ con: .12, warm: -.35, sat: .95, vig: .24 }); focus(k < .5 ? hd : town, .0012, .005); renderer.toneMappingExposure = 1.05 + fl*1.2; }
  };

  /* ---------- words, sound, title ---------- */
  // narration (Sarah, the anchor voice, Eleven v4 s50: Sam's pick for the trailer) in REAL time (the film runs 36 s; the shots below are designed on a 30 s clock and stretched by W, see the end)
  const VO = [[2.7, 5.6, "Ten years ago, Haru Ishida drove into the light at Lantern Crossing."], [8.6, 3.57, "Two hundred and four people didn't come home."],
    [12.5, 4.5, "Since the sky cracked, every kid gets a power at thirteen."], [17.1, 2.79, "His daughter, Mina, tested S."], [20.5, 2.89, "His son, Kagari, tested blank."],
    [23.75, 3.29, "So Kagari drives. He keeps his head down."], [27.6, 2.52, "Tonight, the light came back."], [31.0, 1.7, "And it remembers his name."]];
  const captions = VO.map(([t0, d, line]) => ({ t0, t1: t0 + d - .1, who: "NARRATOR", line }));
  const fade = (a, b, c, d) => t => sm(a, b, t)*(1 - sm(c, d, t));
  const sounds = [
    // the drone file fades to nothing at 28-29.7 s (it is 30 s long), so a second copy picks up from 5 s into it, in step with its pulse, and carries the bed to the title boom (real seconds)
    { src: "tr/drone.mp3", t0: 0, t1: 28.1, real: true, vol: t => 1.6*fade(0, 2, 27.0, 28.0)(t) },
    { src: "tr/drone.mp3", t0: 26.5, t1: 33.5, o: 4.5, real: true, vol: t => 1.6*fade(26.5, 28.0, 32.6, 33.4)(t) },
    // the Lantern Crossing bell (made in the page): rings through the hook and the drive into the light, softer under the narration; again, far off, behind the reindeer
    { src: "gen/xbell", t0: 0, t1: 7.6, loop: true, lp: 6500, vol: t => (.3 - .12*sm(2.4, 2.9, t))*fade(0, .12, 6.9, 7.55)(t) },
    { src: "gen/xbell", t0: 22.95, t1: 24.8, loop: true, lp: 3200, vol: t => .17*fade(22.95, 23.2, 24.3, 24.8)(t) },
    { src: "sfx/rain", t0: 0, t1: 7.6, loop: true, lp: 3000, vol: t => .3*fade(0, .2, 7.3, 7.6)(t) },
    { src: "sfx/rain", t0: 23.0, t1: 24.8, loop: true, lp: 3000, vol: .3 },
    { src: "tr/thunder.mp3", t0: .12, vol: .9 }, { src: "tr/thunder.mp3", t0: 1.3, vol: .55, lp: 1200 }, { src: "tr/thunder.mp3", t0: 2.2, vol: 1 },
    { src: "sfx/motif", t0: 2.5, vol: .5 },
    { src: "tr/rumble.mp3", t0: 2.4, vol: .6 },
    { src: "sfx/engine", t0: 3.0, t1: 7.4, loop: true, vol: t => .35*fade(3, 3.4, 6.8, 7.4)(t) },
    { src: "tr/boom.mp3", t0: 7.5, vol: .5, lp: 900 }, { src: "tr/riser.mp3", t0: 11.0, vol: .3 }, { src: "tr/boom.mp3", t0: 12.05, vol: .3, lp: 2600 }, { src: "sfx/motif", t0: 12.3, vol: .4 },
    { src: "sfx/static", t0: 17.2, vol: .12, lp: 4000 },
    { src: "sfx/engine", t0: 18.6, t1: 21.8, loop: true, vol: t => .4*fade(18.6, 19, 21.4, 21.8)(t) },
    { src: "sfx/popup", t0: 20.95, vol: .7 },
    { src: "gen/buzz", t0: 21.92, vol: .3, lp: 5000 }, // the phone vibrating (made in the page; it used to be the headlamp motor sound)
    { src: "tr/thunder.mp3", t0: 23.15, vol: .65 }, { src: "tr/thunder.mp3", t0: 24.1, vol: .7 },
    { src: "tr/riser.mp3", t0: 23.9, vol: .4 },
    { src: "sfx/rain", t0: 24.8, t1: 30, loop: true, lp: 2000, vol: t => .12*fade(24.8, 25.2, 29, 30)(t) },
    { src: "sfx/popup", t0: 26.6, vol: .6 }, { src: "sfx/engine", t0: 26.65, t1: 30, loop: true, vol: t => .22*fade(26.45, 26.8, 29.2, 30)(t) },
    { src: "tr/thunder.mp3", t0: 25.95, vol: .45, lp: 900 },
    { src: "tr/boom.mp3", t0: 27.6, vol: .7 }, { src: "sfx/motif", t0: 27.8, vol: .5 }, // levels set so hits under the narration stay below full scale; the player's limiter catches the rest
  ];
  /* the page-made mix (trailer/js/score.js): every note of music and every effect computed in the page. Used by the copy that carries no sound files,
     and by the repo page with ?made=1 to compare. Same moments and levels as the list above; the score replaces the drone and the train joins the hook */
  const MADE = window.AUDIO_BASE === null || /[?&]made=1/.test(location.search);
  if (MADE){ sounds.length = 0; sounds.push(
    { src: "gen/score", t0: 0, t1: 36.2, real: true, vol: .8 },
    { src: "gen/train", t0: 0, t1: 4.6, vol: .85 },
    { src: "gen/xbell", t0: 0, t1: 7.6, loop: true, lp: 6500, vol: t => (.3 - .12*sm(2.4, 2.9, t))*fade(0, .12, 6.9, 7.55)(t) },
    { src: "gen/xbell", t0: 22.95, t1: 24.8, loop: true, lp: 3200, vol: t => .17*fade(22.95, 23.2, 24.3, 24.8)(t) },
    { src: "gen/rain", t0: 0, t1: 7.6, loop: true, lp: 3000, vol: t => .3*fade(0, .2, 7.3, 7.6)(t) },
    { src: "gen/rain", t0: 23.0, t1: 24.8, loop: true, lp: 3000, vol: .3 },
    { src: "gen/thunder", t0: .12, vol: .6 }, { src: "gen/thunderFar", t0: 1.3, vol: .4, lp: 1200 }, { src: "gen/thunder2", t0: 2.2, vol: .55 },
    { src: "gen/motif", t0: 2.5, vol: .45 },
    { src: "gen/rumble", t0: 2.4, vol: .45 },
    { src: "gen/engine", t0: 3.0, t1: 7.4, loop: true, vol: t => .35*fade(3, 3.4, 6.8, 7.4)(t) },
    { src: "gen/boom", t0: 7.5, vol: .5, lp: 900 }, { src: "gen/riser", t0: 11.0, vol: .3 }, { src: "gen/boom", t0: 12.05, vol: .3, lp: 2600 }, { src: "gen/motif", t0: 12.3, vol: .4 },
    { src: "gen/static", t0: 17.2, vol: .12, lp: 4000 },
    { src: "gen/engine", t0: 18.6, t1: 21.8, loop: true, vol: t => .4*fade(18.6, 19, 21.4, 21.8)(t) },
    { src: "gen/popup", t0: 20.95, vol: .7 },
    { src: "gen/buzz", t0: 21.92, vol: .3, lp: 5000 },
    { src: "gen/thunder", t0: 23.15, vol: .45 }, { src: "gen/thunder2", t0: 24.1, vol: .5 },
    { src: "gen/riser2", t0: 23.9, vol: .4 },
    { src: "gen/rain", t0: 24.8, t1: 30, loop: true, lp: 2000, vol: t => .12*fade(24.8, 25.2, 29, 30)(t) },
    { src: "gen/popup", t0: 26.6, vol: .6 }, { src: "gen/engine", t0: 26.65, t1: 30, loop: true, vol: t => .22*fade(26.45, 26.8, 29.2, 30)(t) },
    { src: "gen/thunderFar", t0: 25.95, vol: .35, lp: 900 },
    { src: "gen/boomTitle", t0: 27.6, vol: .7 }, { src: "gen/motif", t0: 27.8, vol: .5 }); }
  VO.forEach(([t0], i) => sounds.push({ src: "tr/TN" + (i + 1) + ".mp3", t0, vol: 1, real: true }));
  const cues = [];
  const cards = [{ id: "title", t0: 27.6, t1: 30.2, fin: .08, fout: .01, cls: "tagcard trcard", html: `<div class="title"><i>AFTERLIGHT</i><span>Episode 1 · The Last Train</span></div>` }];
  const black = t => (t < .1 ? 1 - t/.1 : 0) + (t > 7.45 && t < 7.62 ? 0 : 0) + (t > 27.55 ? .55*sm(27.55, 27.7, t) : 0) + (t > 29.4 ? sm(29.4, 30, t)*.45 : 0);
  if (!document.getElementById("trstyle")){ const st = document.createElement("style"); st.id = "trstyle";
    st.textContent = ".trcard .title{bottom:auto;top:40%} .trcard .title i{font-size:calc(var(--u)*6);letter-spacing:.3em} .trcard .title span{font:500 calc(var(--u)*1.5)/1 var(--sans);letter-spacing:.34em;text-transform:uppercase;color:var(--amber);margin-top:calc(var(--u)*1.2)}"; document.head.appendChild(st); }

  /* the points each shot is about, for tools/episode-check.js */
  const probe = id => { const h = r => wp(r.bones.head);
    return ({ T1_hook: { tear: wp(CR.tear) }, T2_drive: { car: wp(CR.car.group).add(V(0, .7, 0)) }, T3_shrine: { hall: MT.group.position.clone().add(V(0, MT.H0 + 4, 8)), torii: MT.group.position.clone().add(V(0, MT.stairH(MT.stairZ1 - 1.5) + 4, MT.stairZ1 - 1.5)) },
      T4a_card: { card: wp(card) }, T4b_face: { kagariHead: h(kag) }, T5a_road: { car: wp(driveCar.group) }, T5b_lamps: { lamp: driveCar.lampWorld(1) }, T6a_alert: { phone: wp(phone) },
      T6b_deer: { deer: wp(CR.deer.head) }, T3b_mina: { mina: wp(mina.bones.head) }, T7_hero: { kagariHead: h(kag), town: wp(LK.town.group).add(V(0, 10, -60)) } })[id] || {}; };

  // the time map: real seconds -> design seconds (each shot holds under its narration line)
  const KN = [[0, 0], [3, 3], [8.4, 7.6], [12.4, 10.6], [20.3, 16.0], [23.6, 18.6], [27.4, 21.8], [30.6, 24.8], [33.4, 27.6], [36, 30]];
  const map = (x, a, b) => { for (let i = 1; i < KN.length; i++) if (x <= KN[i][a] || i === KN.length - 1){ const p = KN[i - 1], q = KN[i], u = (x - p[a])/(q[a] - p[a]); return p[b] + (q[b] - p[b])*u; } };
  const W = t => map(t, 0, 1), Winv = d => map(d, 1, 0);
  const shotsR = SH.map(x => Object.assign({}, x, { t0: Winv(x.t0), t1: Winv(x.t1) }));
  const soundsR = sounds.map(x => x.real ? x : Object.assign({}, x, { t0: Winv(x.t0), t1: x.t1 != null ? Winv(x.t1) : undefined, vol: typeof x.vol === "function" ? (f => t => f(W(t)))(x.vol) : x.vol }));
  const cardsR = cards.map(c => Object.assign({}, c, { t0: Winv(c.t0), t1: Winv(Math.min(30, c.t1)) + .2 }));
  return { title: "Trailer", dur: 36, shots: shotsR, captions, cues, sounds: soundsR, cards: cardsR, black: t => black(W(t)), apply: (t, dt, snap) => apply(W(t), dt, snap), probe, root, kag, CR,
    dispose(){ scene.remove(root); scene.remove(flashL); scene.fog = null; } };
};
