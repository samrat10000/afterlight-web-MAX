/* ============================================================
   EPISODE 1, PART 7 · "My turn" (60 s), staged from SCRIPT.md v2.1 (Part 7), the shot pack (P7_S01-S10) and SOUND_CUES.md (Claude, 12-12).
   0:03, 0:02, 0:01. The Collector strikes; its head comes down at the cabin and everything stops. A memory: rainy daylight,
   his father's hand on this same wheel. 0:00. "QUEST COMPLETE." "REWARD: REDLINE". A blast of amber throws the Collector off the
   car; the wreck rebuilds itself, metal straightening and glass flying back into the frames; amber cracks catch along the body,
   the pop-up headlights flip up and blaze, the engine roars, the motif plays in full. Hands on the wheel: "My turn."
   He drives the Collector down the carriage, through three gangway doors, and pins it to the end wall. "LEVEL 1 → 2".
   In the dark, two yellow eyes open. The fuel needle falls. "QUEST: Kill the boss." "REWARD: ???". Over the city, the crack in
   the sky, and for one frame an eye. End card: EPISODE 2, The Boss.
   Picks up where Part 6 ends: the crushed car in the carriage, glovebox open, the book gone, Kagari's eyes amber, the Collector
   reared above the wreck with its head down at him.
   The system screens are drawn into the picture (EP.sysPanel in the air in front of him, EP.sysDraw on EP.hud), so they are in
   the MP4 too; the captions track carries the same words. The one spoken line is Sam's take G03_v2 ("My turn.").
   v2 (Sam's notes, 12-12): the screens are a solid panel in a new face (Oxanium) instead of handwriting; the rebuild is three
   shots now (the blast, a low orbit while glass and panels spiral home and lines of amber light trace the body, a hero angle at
   the bumper for the headlights and the roar); the city under the eye is lit.
============================================================ */
EP.PARTS[7] = (ctx) => {
  const { scene, cam } = ctx, K = EP.K3(ctx), { V, sn, PI, clamp, sm, lerp } = K, cs = Math.cos;
  const shot = (id, t0, t1, mm, size, label) => ({ id, t0, t1, mm, size, label });
  const SH = [
    shot("P7_S01", 0, 8, 28, "WS", "P7 S01  WS 28 mm, up from his seat. 0:03, 0:02, 0:01. The Collector strikes; its head comes down at the cabin."),
    shot("P7_S02", 8, 12, 85, "ECU", "P7 S02  ECU 85 mm, a memory. Rainy daylight: his father's hand on this same wheel."),
    shot("P7_S03", 12, 18, 24, "MS", "P7 S03  MS 24 mm, beside him. 0:00. The screen: \"QUEST COMPLETE.\" \"REWARD: REDLINE\", his HP back to full."),
    shot("P7_S04", 18, 21.4, 35, "WS", "P7 S04  WS 35 mm, front three-quarter. A blast of amber throws the Collector off the car."),
    shot("P7_S04b", 21.4, 25.9, 21, "WS", "P7 S04b  WS 21 mm, circling the car close and low. Glass and panels spiral home; lines of amber light trace the body as it rebuilds."),
    shot("P7_S04c", 25.9, 30, 20, "LOW", "P7 S04c  low hero angle, 20 mm, at the bumper. Amber cracks catch, the pop-up headlights flip up and blaze, the engine roars."),
    shot("P7_S05", 30, 34, 85, "CU", "P7 S05  CU 85 mm, the wheel line. His hands settle on the wheel. \"My turn.\""),
    shot("P7_S06", 34, 44, 24, "WS", "P7 S06  WS 24 mm, low and trailing. He drives the Collector down the carriage, through three doors, and pins it to the end wall."),
    shot("P7_S07", 44, 48, 65, "CU", "P7 S07  CU 65 mm, his profile in the cabin. \"LEVEL 1 → 2\""),
    shot("P7_S08", 48, 54, 85, "CU", "P7 S08  CU 85 mm into the dark: two yellow eyes open. Insert at 51.4 s, ECU on the fuel needle as it falls. \"QUEST: Kill the boss.\" \"REWARD: ???\""),
    shot("P7_S09", 54, 58, 40, "WS", "P7 S09  WS 40 mm, the skyline at night. The crack in the sky; for one frame, an eye."),
    shot("P7_S10", 58, 60, 50, "BLACK", "P7 S10  Black. End card: EPISODE 2, The Boss.")];
  const TICK2 = 1.4, TICK1 = 3.0, WIND = 4.4, STR0 = 6.2, STR1 = 7.5, ZERO = 12.2, WAVE = 18.6, REP0 = 18.75, REP1 = 25.6, RED = 26.3, ROAR = 27.4,
    LINE = 31.4, GO = 34.2, PIN = 42.8, EYES0 = 48.7, NEED = 51.4, EYEF = 56.0;

  /* ---------- build: the carriage and everything in it (hidden in the memory, the dark and the sky) ---------- */
  const root = new THREE.Group(); root.name = "part 7"; scene.add(root);
  const mainG = new THREE.Group(); mainG.name = "carriage scene"; root.add(mainG);
  const IN = EP.riftCarriage(); mainG.add(IN.group);
  const kag = CAST.kagari(); kag.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); kag.noFx = true; kag.amberEyes = true;
  const car = VEH.hatch(); mainG.add(car.group); car.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  car.group.position.set(0, 0, 0); car.group.rotation.set(0, PI, 0); car.group.updateMatrixWorld(true);
  const CF = car.dims.L/2 + .06;   // the front bumper, ahead of the car's middle (the car faces -z)
  const wheels = car.group.children.filter(o => o.name === "wheel");
  const book = car.group.getObjectByName("ledger");
  let bookHalo = null; car.group.traverse(o => { if (!bookHalo && o.isSprite && o.parent && o.parent !== book && Math.abs(o.position.x - .4) < .01 && Math.abs(o.position.y - .88) < .01) bookHalo = o; });
  let gaugeM = null; const gaugeTex = car.group.userData.gauge; car.group.traverse(o => { if (!gaugeM && o.isMesh && o.material && o.material.map === gaugeTex) gaugeM = o; });
  const L2W = (x, y, z) => car.group.localToWorld(V(x, y, z));

  // the Collector, on the same pivot as Part 6 (under its middle, so it can rear and strike)
  const col = CRE.collector(), CS = .75; col.group.scale.setScalar(CS); col.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const rearG = new THREE.Group(); mainG.add(rearG); rearG.add(col.group); col.group.position.set(0, 0, .56);
  const cHead = col.group.getObjectByName("head");
  // its length along z, measured from the meshes: the head end (front) and the tail (back), relative to the pivot
  col.update(52.7); rearG.updateMatrixWorld(true);
  const cb = new THREE.Box3(), tb = new THREE.Box3(); col.group.traverse(o => { if (o.isMesh && o.geometry && !o.userData.halo){ o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); cb.union(tb); } });
  const COLF = cb.max.z, COLB = cb.min.z;
  // where the strike ends: the head just above the cabin. Solved once from the model with the body almost level
  rearG.rotation.set(-.12, 0, 0); rearG.position.set(0, 0, 0); rearG.updateMatrixWorld(true);
  const h0 = cHead ? cHead.getWorldPosition(V()) : V(0, 1.6, 3.5);
  const STRIKE = { z: -1.45 - h0.z, y: 2.1 - h0.y, rx: -.12 };
  const REAR = { z: -6.11, y: .35, rx: -.64 }, WINDUP = { z: -6.5, y: .5, rx: -.8 }, REST = { z: -12.5, y: 0, rx: 0 };

  // the drive: the car goes 93 m down the carriage in 8.6 s and stops dead on the end wall
  const carZ = t => { if (t < GO) return 0; const p = clamp((t - GO)/(PIN - GO)); let z = -93*Math.pow(p, 1.6);
    if (t > PIN) z += .3*sm(PIN, PIN + .16, t) - .18*sm(PIN + .16, PIN + .9, t); return z; };
  const contactZ = t => carZ(t) - CF - COLF - .04;                              // the pivot when the head is against the bumper
  const colZ = t => Math.min(REST.z, contactZ(t));
  const tailZ = t => colZ(t) + COLB;
  const WALLZ = contactZ(PIN + 2) + COLB - .06;                                 // the end wall: where the tail stops
  // when the tail reaches each gangway door, and when the bumper first meets the head
  const solve = f => { for (let t = GO; t < PIN + .01; t += .005) if (f(t)) return t; return PIN; };
  const HITS = [solve(t => contactZ(t) < REST.z), ...IN.gang.map(g => solve(t => tailZ(t) < g.z + .1)), PIN];

  // the end wall: a steel bulkhead with a hazard band and a round porthole of violet
  const wall = TK.model([[TK.at(TK.blk(IN.W, IN.H, .3, .05), [0, IN.H/2, WALLZ - .15]), "#767c83", "m", "metal"],
    [TK.at(TK.blk(IN.W, .5, .04, .05), [0, IN.H - .9, WALLZ + .02]), "#5f646a", "m", "metal"],
    ...Array.from({ length: 26 }, (_, i) => [TK.at(TK.blk(.32, .12, .03, .1), [-IN.W/2 + .2 + i*.28, .35, WALLZ + .02], [0, 0, .7]), i % 2 ? "#e8c23a" : "#1d1d1f"]),
    ...[-1, 1].map(s => [TK.at(TK.blk(.12, IN.H, .14, .3), [s*(IN.W/2 - .4), IN.H/2, WALLZ + .05]), "#a3a9b0", "m", "metal"])]);
  mainG.add(wall);
  const port = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), TK.glowMat("#b05aff", 1.6)); port.position.set(1.9, 2.6, WALLZ + .04); mainG.add(port);
  const wallL = new THREE.PointLight(TK.lin("#b05aff"), 1.2, 9, 1.6); wallL.position.set(0, 3, WALLZ + 2); mainG.add(wallL);

  // lights of the moment
  const colL = new THREE.PointLight(TK.lin("#ffb35a"), 1, 18, 1.5); mainG.add(colL);
  const rimL = new THREE.PointLight(TK.lin("#b05aff"), 0, 4.5, 1.6); mainG.add(rimL);
  const waveL = new THREE.PointLight(TK.lin("#ffc070"), 0, 30, 1.4); waveL.position.set(0, 1.2, 0); mainG.add(waveL);
  const redL = new THREE.PointLight(TK.lin("#f3b665"), 0, 7, 1.6); mainG.add(redL);
  const cabL = new THREE.PointLight(TK.lin("#f3b665"), 0, 1.6, 2); mainG.add(cabL);
  const fog = new THREE.FogExp2(TK.lin("#120a1f"), .026);

  const glow = FX.glowTex(), mkS = (c, s, g = mainG) => { const p = FX.sprite(glow, c, s, true); p.material.opacity = 0; p.material.depthWrite = false; p.userData.halo = true; g.add(p); return p; };
  const flare = mkS("#ffb35a", 5);
  // the blast: a ring of amber that runs out across the floor, and a white-gold core
  const ringM = new THREE.MeshBasicMaterial({ color: TK.lin("#ffc070").multiplyScalar(2.2), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  ringM.toneMapped = false; const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 96), ringM); ring.rotation.x = -PI/2; ring.position.y = .06; mainG.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 96), ringM.clone()); ring2.position.y = 1.1; mainG.add(ring2);
  const core = mkS("#fff0d0", 1), camFlash = mkS("#ffe6b8", 1, root);
  // the rebuild: glass flying back into the frames, panels flying back onto the body, sparks drawn in
  const rnd = (i, k) => TK.hash(i, k, 77);
  const NG = 170, glass = [...Array(NG)].map((_, i) => { const s = mkS(i % 4 ? "#cfe6ff" : "#f3b665", .03 + rnd(i, 1)*.03);
    const a = rnd(i, 2)*PI*2, r = 2.6 + rnd(i, 3)*4.5, from = V(cs(a)*r, .2 + rnd(i, 4)*3.4, sn(a)*r*1.3);
    const to = V((rnd(i, 5) - .5)*1.5, .75 + rnd(i, 6)*.7, (rnd(i, 7) - .5)*3.2), t0 = REP0 + .5 + rnd(i, 8)*(REP1 - REP0 - 2.2);
    return { s, from, to, t0, t1: t0 + .9 + rnd(i, 9)*.8, mid: V(0, .6 + rnd(i, 10)*1.4, 0) }; });
  const PANC = ["#8d3b2a", "#7f3324", "#9a4532", "#8d3b2a", "#e9dfc8", "#8d3b2a", "#6f2c21", "#8d3b2a", "#9a4532", "#7f3324"];
  const panels = PANC.map((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.5 + rnd(i, 11)*.5, .03, .32 + rnd(i, 12)*.3), new THREE.MeshStandardMaterial({ color: TK.lin(c), roughness: .55, metalness: .35 }));
    m.castShadow = true; mainG.add(m); const a = rnd(i, 13)*PI*2, r = 3 + rnd(i, 14)*2.6;
    return { m, from: V(cs(a)*r, .1 + rnd(i, 15)*.4, sn(a)*r), to: V((rnd(i, 16) - .5)*1.4, .7 + rnd(i, 17)*.6, (rnd(i, 18) - .5)*2.8), t0: REP0 + .3 + i*.42, spin: V(rnd(i, 19)*9, rnd(i, 20)*7, rnd(i, 21)*9) }; });
  const NE = 90, embers = [...Array(NE)].map((_, i) => ({ s: mkS(i % 3 ? "#f3b665" : "#ffd9a0", .02 + rnd(i, 22)*.025), p: V((rnd(i, 23) - .5)*1.7, .3 + rnd(i, 24)*.9, (rnd(i, 25) - .5)*3.6), sp: .3 + rnd(i, 26)*.7, ph: rnd(i, 27) }));
  // the ram: violet blood and amber sparks at each hit (no wounds shown: spray and light only)
  const bursts = HITS.map((th, h) => ({ th, n: [...Array(44)].map((_, i) => { const vi = i % 3 !== 0;
    return { s: mkS(vi ? "#b05aff" : "#ffc27a", vi ? .07 + rnd(i + h*50, 30)*.09 : .025), v: V((rnd(i + h*50, 31) - .5)*6, 1 + rnd(i + h*50, 32)*4.5, 2 + rnd(i + h*50, 33)*5), vi }; }) }));
  const dust = [...Array(40)].map((_, i) => ({ s: mkS("#8f86a8", .25 + rnd(i, 40)*.3), x: (rnd(i, 41) - .5)*3, ph: rnd(i, 42) }));
  dust.forEach(d => { d.s.material.blending = THREE.NormalBlending; });
  // the rebuild traced in light: every hard edge of the whole car (taken from a second, unbroken car), drawn on in a wave
  // from the wheels up and the nose back while the metal straightens, then left glowing in the cracks
  const ghost = VEH.hatch(); ghost.setState("normal"); ghost.update(0, 1); ghost.group.updateMatrixWorld(true); const segs = [];
  ghost.group.traverse(o => { if (!o.isMesh || !o.geometry || o.userData.halo) return; for (let q = o; q && q !== ghost.group; q = q.parent) if (!q.visible || q.name === "ledger") return;
    if (o.material && o.material.transparent && o.material.opacity < .35) return;
    const eg = new THREE.EdgesGeometry(o.geometry, 30), pa = eg.attributes.position;
    for (let i = 0; i < pa.count; i += 2){ const a = V().fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld), b = V().fromBufferAttribute(pa, i + 1).applyMatrix4(o.matrixWorld); if (a.distanceTo(b) > .012) segs.push([a, b]); } eg.dispose(); });
  const SEGK = s2 => (s2[0].y + s2[1].y)*.5*1.4 - (s2[0].z + s2[1].z)*.5*.5;
  segs.sort((p2, q2) => SEGK(p2) - SEGK(q2)); const stride = Math.max(1, Math.ceil(segs.length/7000)), useS = segs.filter((_, i) => i % stride === 0), NSEG = useS.length;
  const lpos = new Float32Array(NSEG*6); useS.forEach(([a, b], i) => { lpos.set([a.x, a.y, a.z, b.x, b.y, b.z], i*6); });
  const lgeo = new THREE.BufferGeometry(); lgeo.setAttribute("position", new THREE.BufferAttribute(lpos, 3));
  const lmat = new THREE.LineBasicMaterial({ color: TK.lin("#ffc27a").multiplyScalar(3.2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); lmat.toneMapped = false;
  const lines = new THREE.LineSegments(lgeo, lmat); lines.name = "rebuild lines"; lines.frustumCulled = false; car.group.add(lines);
  const runners = [...Array(60)].map((_, i) => mkS(i % 3 ? "#ffd9a0" : "#fff4dc", .05 + rnd(i, 50)*.05));
  // the headlights' flare: a hot core and a long flat streak across the lens
  const flares = [-1, 1].map(sd => ({ sd, core: mkS("#fff3d6", .9), streak: mkS("#ffd9a8", 1) }));

  /* ---------- the memory: another day, the same car, his father's hand on the wheel (far from the carriage) ---------- */
  const memG = new THREE.Group(); memG.name = "memory"; memG.position.set(400, 0, 0); root.add(memG);
  const mcar = VEH.hatch(); mcar.setState("normal"); memG.add(mcar.group); mcar.update(0, 1);
  const haru = CAST.haru(); mcar.seatRig(haru, "drive", 0);
  memG.add(new THREE.HemisphereLight(TK.lin("#c6cdd4"), TK.lin("#3e3b37"), 1.0));
  const sunM = new THREE.DirectionalLight(TK.lin("#e6ebf0"), 1.2); sunM.position.set(-3, 7, 9); memG.add(sunM); memG.add(sunM.target); sunM.target.position.set(0, .8, 0);
  const winL = new THREE.PointLight(TK.lin("#dfe6ee"), .9, 3, 2); winL.position.set(-.3, 1.2, .9); memG.add(winL);
  const skyTex = TK.canvas(512, 512, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#8f99a3"); gr.addColorStop(.46, "#b9c0c6"); gr.addColorStop(.52, "#9da2a4"); gr.addColorStop(1, "#45474a"); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.filter = "blur(7px)"; for (let i = 0; i < 26; i++){ const bx = TK.hash(i, 1, 9)*w, bw = 20 + TK.hash(i, 2, 9)*60, bh = 30 + TK.hash(i, 3, 9)*90; x.fillStyle = `rgba(70,76,82,${.25 + TK.hash(i, 4, 9)*.3})`; x.fillRect(bx, h*.52 - bh, bw, bh); }
    x.filter = "none"; });
  const back = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })); back.material.toneMapped = false; memG.add(back);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: TK.lin("#2f3134"), roughness: .25, metalness: .1 })); road.rotation.x = -PI/2; road.receiveShadow = true; memG.add(road);
  const rainM = SET.rainKit(memG, [9, 6, 6], false, 360, "#d6dde4"); rainM.grp.position.set(0, 0, 4.2);

  /* ---------- the dark: two yellow eyes (far from everything) ---------- */
  const eyesG = new THREE.Group(); eyesG.name = "the boss"; eyesG.position.set(-400, 0, 0); root.add(eyesG);
  const boss = CRE.eyes(), BS = .27; boss.group.scale.setScalar(BS); eyesG.add(boss.group);
  const EYEP = () => eyesG.localToWorld(V(0, 1.6*BS, 0));

  /* ---------- the city at night under the cloud, with the crack in the sky ---------- */
  const skyG = new THREE.Group(); skyG.name = "the city"; root.add(skyG);
  const sky = EP.skyDome({ night: true, cover: .96, lo: "#2a2536", hi: "#433b58", hor: "#5a4560", deep: "#0a0912", glow: "#9a6a86" }); root.add(sky.mesh);
  sky.U.uEyeDir.value.set(0, .34, -1).normalize();
  const city = EP.cityRing({ night: true, lit: true, haze: .55, seed: 23, r0: 70, r1: 240, base: -8, n: 230 }); skyG.add(city.group);
  const SKYC = V(0, 4, 0);
  // v3: the city is awake under the eye. Streets of moving head and tail lights, and an elevated train crossing the frame.
  const TRF = (() => { const roads = [], ptsW = [], ptsR = [];
    for (let i = 0; i < 10; i++) roads.push({ z: -78 - i*15.5 - 4*rnd(i, 71), x0: -140, x1: 140, along: "x" });
    [-34, -14, 9, 27, 46].forEach((x, i) => roads.push({ x, z0: -72, z1: -235, along: "z" }));
    const cars = []; roads.forEach((r, ri) => { const n = r.along === "x" ? 26 : 18; for (let k = 0; k < n; k++) cars.push({ r, dir: k % 2 ? 1 : -1, ph: rnd(ri*40 + k, 73), sp: (r.along === "x" ? 9 : 7)*(.75 + .5*rnd(ri*40 + k, 74)), lane: k % 2 ? .9 : -.9 }); });
    const mk = (n, col, size) => { const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n*3), 3));
      const m = new THREE.PointsMaterial({ map: FX.glowTex(), color: col, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.toneMapped = false; const p = new THREE.Points(gg, m); p.frustumCulled = false; skyG.add(p); return p; };
    const W = mk(cars.length*2, new THREE.Color(2.2, 2.0, 1.6), 1.5), R = mk(cars.length*2, new THREE.Color(2.4, .35, .25), 1.2);
    // the train: a lit box on a dark viaduct, left to right across the skyline
    const tt = TK.canvas(512, 32, (x, w, h) => { x.fillStyle = "#1a1922"; x.fillRect(0, 0, w, h); for (let c = 0; c < 64; c++){ const k = rnd(c, 75); x.fillStyle = k > .15 ? (k > .8 ? "#fff1d0" : "#e8d6b0") : "#3a3644"; x.fillRect(c*8 + 1, 9, 6, 13); } });
    const tm = new THREE.MeshBasicMaterial({ map: tt, color: new THREE.Color(1.6, 1.5, 1.4) }); tm.toneMapped = false;
    const train = new THREE.Mesh(new THREE.BoxGeometry(64, 2.6, 2.8), tm); skyG.add(train);
    const via = new THREE.Mesh(new THREE.BoxGeometry(420, .9, 3.4), new THREE.MeshBasicMaterial({ color: TK.lin("#0d0c12") })); via.position.set(0, -3.4, -58); skyG.add(via);
    const glow = FX.sprite(FX.glowTex(), "#ffd8a0", 34, true); glow.material.opacity = .22; glow.material.depthWrite = false; skyG.add(glow);
    return { train, update(t){ const wp = W.geometry.attributes.position, rp = R.geometry.attributes.position;
      cars.forEach((c, i) => { const r = c.r, L = r.along === "x" ? r.x1 - r.x0 : r.z0 - r.z1, u = ((c.ph*L + c.dir*c.sp*t) % L + L) % L;
        let x, z, dx = 0, dz = 0; if (r.along === "x"){ x = r.x0 + u; z = r.z + c.lane; dx = c.dir; } else { x = r.x + c.lane; z = r.z0 - u; dz = -c.dir; }
        const y = -7.6; // two lamps a car, head lamps facing the way it drives, tail lamps on the far side
        const ox = dz !== 0 ? .45 : 0, oz = dx !== 0 ? .45 : 0;
        wp.setXYZ(2*i, x + ox + dx*.9, y, z + oz + dz*.9); wp.setXYZ(2*i + 1, x - ox + dx*.9, y, z - oz + dz*.9);
        rp.setXYZ(2*i, x + ox - dx*.9, y, z + oz - dz*.9); rp.setXYZ(2*i + 1, x - ox - dx*.9, y, z - oz - dz*.9); });
      wp.needsUpdate = rp.needsUpdate = true;
      const tx = -70 + 26*(t - 54); train.position.set(tx, -1.6, -58); glow.position.set(tx, -1.6, -57); } }; })();

  /* ---------- who is shown when ---------- */
  function show(t){ const mem = t >= 8 && t < 12, dark = t >= 48 && t < NEED, sk = t >= 54 && t < 58, end = t >= 58;
    mainG.visible = !mem && !dark && !sk && !end; memG.visible = mem; eyesG.visible = dark; skyG.visible = sk; sky.mesh.visible = sk; }

  /* ---------- the car: crushed; rebuilt 18.75-25.6; REDLINE at 26.3; driven 34.2-42.8 ---------- */
  let cst = null, glove = false, lastG = null;
  const setCar = s => { if (cst === s) return; if (cst === "redline") car.setState("lights"); cst = s; car.setState(s); if (s === "repairing") car.update(0, 0); };
  const setGlove = w => { if (glove !== w){ car.setState("glovebox"); glove = w; } };
  function carAt(t, dt, snap){ const d = snap ? 1 : dt;
    if (t < REP0){ setCar("crushed"); setGlove(true); car.update(t, d); }
    else if (t < RED){ setCar("repairing"); setGlove(t < REP0 + 2.5); const c = 1 - sm(REP0, REP1, t); car.update(Math.min(3.999, (1 - c)*4), d); }
    else { setCar("redline"); setGlove(false); car.update(t, d); }
    car.group.position.z = carZ(t);
    if (book) book.visible = false; if (bookHalo) bookHalo.visible = false;
    // the wheels turn with the distance driven, the body sits down under the acceleration and rocks on the hits
    const z = -car.group.position.z; wheels.forEach(w => { if (w.children[0]) w.children[0].rotation.x = z/.3; });
    let pitch = 0; if (t > GO && t < PIN) pitch = -.012*sm(GO, GO + .5, t); HITS.forEach(h => { const u = t - h; if (u > 0 && u < .6) pitch += .03*Math.exp(-u*7)*sn(u*30); });
    car.group.rotation.set(pitch, PI, 0);
    // the gauge: full on REDLINE, then the needle falls (51.4-54), and stops above empty
    let want = null; if (t >= NEED) want = 1 - .78*sm(NEED + .25, NEED + 2.3, t) + .015*sn(t*23)*sm(NEED, NEED + .3, t)*(1 - sm(NEED + 2, NEED + 2.4, t));
    else if (lastG !== null) want = cst === "redline" ? 1 : cst === "crushed" ? .05 : .62;
    if (want !== null && (lastG === null || Math.abs(want - lastG) > .002) && gaugeTex){ VEH.drawGauge(gaugeTex.userData.canvas.getContext("2d"), 256, 256, want); gaugeTex.needsUpdate = true; lastG = t >= NEED ? want : null; }
    car.group.updateMatrixWorld(true); }

  /* ---------- Kagari: looking up at it (0-18), then into the drive (19.6-23.2); his line (31.6); the drive and the hits ---------- */
  const BN = ["hips", "spine", "chest", "neck", "head", "upperArmL", "upperArmR", "foreArmL", "foreArmR", "handL", "handR", "thighL", "thighR", "shinL", "shinR", "footL", "footR"], DRV = {};
  function kagAt(t){ const w = sm(19.6, 23.2, t);
    if (w > 0){ car.seatRig(kag, "drive", t); BN.forEach(n => { const b = kag.bones[n]; if (b){ (DRV[n] = DRV[n] || new THREE.Euler()).copy(b.rotation); } }); }
    car.seatRig(kag, "reach", t); const B = kag.bones, breath = .012*sn(t*1.6);
    const flinch = sm(STR0 + .6, STR1, t)*(1 - sm(ZERO, ZERO + 2, t)), down = sm(ZERO + .5, ZERO + 3, t);
    B.spine.rotation.set(.06 + breath - .05*flinch, 0, -.02); B.neck.rotation.set(-.1 + .06*down, 0, 0);
    B.head.rotation.set(-.42 + .06*flinch + .24*down + .01*sn(t*.7), .04 - .04*down, -.05);
    B.upperArmR.rotation.set(-.35, 0, .1); B.foreArmR.rotation.set(-1.0, 0, 0); B.handR.rotation.set(.3, 0, 0);
    B.upperArmL.rotation.set(-.1, 0, .08); B.foreArmL.rotation.set(-.75, 0, 0); B.handL.rotation.set(0, 0, 0);
    if (w > 0) BN.forEach(n => { const b = kag.bones[n], e = DRV[n]; if (b && e) b.rotation.set(lerp(b.rotation.x, e.x, w), lerp(b.rotation.y, e.y, w), lerp(b.rotation.z, e.z, w)); });
    if (w >= 1){ // fingers settle on the rim, a breath, the line; then the drive shakes him and the hits throw him forward
      const settle = sm(30.2, 31.0, t)*(1 - sm(31.0, 31.5, t)); B.handL.rotation.z += .08*settle*sn(t*14); B.handR.rotation.z -= .08*settle*sn(t*13 + 1);
      B.head.rotation.x += .05*sm(31.5, 31.75, t)*(1 - sm(32.2, 32.8, t));
      if (t > GO && t < PIN + .5){ const j = .012*sm(GO, GO + 1, t); B.head.rotation.x += j*sn(t*37) + .03*sm(GO, GO + .6, t)*(1 - sm(GO + .6, GO + 2, t)); B.spine.rotation.x -= .03*sm(GO, GO + .8, t)*(1 - sm(PIN - .3, PIN, t)); }
      HITS.forEach((h, i) => { const u = t - h; if (u > 0 && u < .8){ const k = Math.exp(-u*6)*sn(u*18)*(i === HITS.length - 1 ? 1.8 : 1); B.spine.rotation.x += .06*k; B.head.rotation.x += .1*k; } }); }
    kag.amberEyes = true;
    kag.exprLock = K.talk(t, [[31.62, 32.2]]) || (t > 42.8 && t < 44.6 ? "worried" : "determined");
    K.eyes(kag, 0, t < 19 ? .4*(1 - down*.7) : 0); }

  /* ---------- the Collector: strike (4.4-7.5), frozen over the roof (7.5-18.6), thrown off (18.6-19.9), driven and pinned ---------- */
  const cclock = t => 52.7 + .22*Math.min(t, STR1) + (t > WAVE ? (t - WAVE) : 0);
  const mixP = (a, b, k) => ({ z: lerp(a.z, b.z, k), y: lerp(a.y, b.y, k), rx: lerp(a.rx, b.rx, k) });
  function collectorAt(t){ let P, hp = .56;
    if (t < WAVE){ const wu = sm(WIND - .6, STR0, t), k = Math.pow(clamp((t - STR0)/(STR1 - STR0)), 2.2);
      P = k > 0 ? mixP(mixP(REAR, WINDUP, 1), STRIKE, k) : mixP(REAR, WINDUP, wu);
      if (t > STR1) P.rx += .012*sn(t*31)*(1 - sm(STR1, STR1 + .2, t)) + .004*sn(t*5);   // stopped dead, trembling
      hp = lerp(.56, .44, wu) - .3*k; }
    else { const k = sm(WAVE, WAVE + 1.3, t), arc = sn(clamp((t - WAVE)/1.3)*PI);
      P = mixP(STRIKE, REST, k); P.y += 1.7*arc; P.rx += -.5*arc + .03*sn(t*2.1)*sm(WAVE + 1.3, WAVE + 2, t);
      // driven: the head end shoved up over the bonnet, hooks clawing, thrashing on each hit
      if (t >= GO - .5){ P.z = colZ(t); P.y = 0; const on = sm(HITS[0] - .1, HITS[0] + .35, t); P.rx = -.22*on + .025*sn(t*9)*on*(1 - sm(PIN, PIN + .4, t)); }
      if (t > PIN){ P.rx += -.08*sm(PIN, PIN + .2, t)*(1 - .5*sm(PIN + .2, PIN + 2.5, t)); P.y = .1*sm(PIN, PIN + .25, t); }
      hp = .1 + .2*sm(WAVE + 1.5, WAVE + 3, t) + (t > HITS[0] - .1 ? .15*sm(HITS[0] - .1, HITS[0] + .4, t) : 0); }
    rearG.position.set(0, P.y, P.z); rearG.rotation.set(P.rx, 0, 0);
    col.setState(t < WIND - .6 ? "idle" : t < STR1 ? "attack" : t < WAVE ? "idle" : t < WAVE + 2 ? "attack" : t < GO ? "pulse" : t < PIN + 1 ? "attack" : "pulse");
    col.update(t > STR1 && t < WAVE ? cclock(STR1) + .03*sn(t*2) : cclock(t));
    if (cHead) cHead.rotation.x = hp + .02*sn(t*1.3);
    const h = wpH(), hot = t < WAVE ? .3 + .7*sm(WIND, STR1, t) : t < GO ? .5 : .9;
    colL.position.copy(h).add(V(0, -.6, 1.2)); colL.intensity = (1.4 + 3*hot)*(t > PIN ? 1 - .6*sm(PIN + .5, PIN + 3, t) : 1);
    flare.position.copy(h).add(V(0, -1.0, -1.6)); flare.material.opacity = .3*hot*(.8 + .2*sn(t*3.1))*(t > PIN + 1 ? .5 : 1);
    rimL.position.copy(h).add(V(-1.6, .4, -1.2)); rimL.intensity = .5 + 1.2*hot; }
  const wpH = () => cHead ? K.wp(cHead) : rearG.position.clone().add(V(0, 1.6, 3));

  /* ---------- the gangway doors: shut; each one breaks away when the tail hits it ---------- */
  function doorsAt(t){ IN.gang.forEach((g, gi) => { const th = HITS[gi + 1], u = t - th;
    g.leaves.forEach((h, li) => { const s = li ? 1 : -1;
      if (u <= 0){ h.position.set(s*1.25, 0, 0); h.rotation.set(0, 0, 0); return; }
      const k = Math.min(1, u*1.6), push = Math.min(0, tailZ(Math.min(t, PIN)) - g.z - .2);
      h.position.set(s*(1.25 + .9*k), .25*sn(k*PI), push*.85 - 1.2*k); h.rotation.set(-PI/2*Math.pow(k, 1.4) + .02, s*(.9*k + .15*sn(u*9)*(1 - k)), s*.3*k); }); }); }

  /* ---------- the effects ---------- */
  const YAX = V(0, 1, 0);
  function fxAt(t){ const cp = cam.position, cz = carZ(t), u = t - WAVE;
    // the lines of light: drawn on with the rebuild, a flash as the body locks whole, then they sink into the cracks
    { const k = sm(REP0 + .5, REP1 - .1, t), lock = t > REP1 ? Math.exp(-(t - REP1)*3.5) : 0, n = Math.floor(NSEG*k);
      lines.visible = t > REP0 + .5 && t < GO + 1.5; lgeo.setDrawRange(0, n*2);
      lmat.opacity = t < REP1 ? .9 : t < RED ? .55 + .9*lock : (.35 + .9*Math.exp(-(t - RED)*2.2))*(1 - sm(GO, GO + 1.2, t));
      car.group.updateMatrixWorld(true);
      runners.forEach((r, i) => { if (k <= 0 || k >= 1 || n < 2){ r.material.opacity = 0; return; } const j = Math.max(0, n - 1 - Math.floor(rnd(i, 51)*Math.min(n, NSEG*.04))), sgm = useS[j];
        r.position.copy(car.group.localToWorld(sgm[1].clone())); r.material.opacity = .9*(.5 + .5*sn(t*30 + i)); }); }
    // the headlights: a hot core and a long flat streak once they are up
    { const on = cst === "redline" ? sm(RED + .35, RED + .75, t) : 0;
      flares.forEach(f => { const lp = car.lampWorld ? car.lampWorld(f.sd) : V(f.sd*.5, .75, cz - 1.9); f.core.position.copy(lp); f.streak.position.copy(lp);
        const hero = SH[shotAt(t)].id === "P7_S04c" ? 1 : .55; f.core.material.opacity = on*(.75 + .1*sn(t*7 + f.sd))*hero; f.core.scale.setScalar(.7 + .5*on);
        f.streak.material.opacity = on*.5*hero; f.streak.scale.set(5*on + .01, .09, 1); }); }
    // the blast
    const wk = clamp(u/.9), wOn = u > 0 && u < 1.2;
    ring.visible = wOn; ring2.visible = wOn; if (wOn){ ring.scale.setScalar(.3 + 11*Math.pow(wk, .6)); ringM.opacity = .9*(1 - wk); ring2.scale.setScalar(.3 + 8*Math.pow(wk, .55)); ring2.material.opacity = .5*(1 - wk); ring2.lookAt(cp); }
    core.position.set(0, 1.05, 0); core.material.opacity = u > 0 ? .95*Math.exp(-u*3.2) : .2*sm(WAVE - .5, WAVE, t); core.scale.setScalar(1.2 + 7*clamp(u*2));
    waveL.intensity = u > -.3 ? 26*Math.exp(-Math.max(0, u)*2.6)*sm(-.3, 0, u) : 0;
    const cd = V(); cam.getWorldDirection(cd); camFlash.position.copy(cp).addScaledVector(cd, .5); camFlash.scale.setScalar(3);
    camFlash.material.opacity = u > -.05 && u < .9 ? .85*Math.exp(-Math.max(0, u)*5)*sm(-.05, 0, u) : (t > RED - .05 && t < RED + .5 ? .3*Math.exp(-(t - RED)*7) : t > REP1 && t < REP1 + .5 ? .22*Math.exp(-(t - REP1)*8) : 0);
    if (t > REP1 && t < REP1 + 1){ waveL.intensity += 7*Math.exp(-(t - REP1)*5); }
    // glass and panels flying home
    glass.forEach((g, i) => { const k = clamp((t - g.t0)/(g.t1 - g.t0)); if (k <= 0 || k >= 1){ g.s.material.opacity = 0; return; }
      const e = 1 - Math.pow(1 - k, 3), m = g.from.clone().lerp(g.to, .5).add(g.mid); g.s.position.copy(g.from.clone().lerp(m, e).lerp(m.clone().lerp(g.to, e), e)).applyAxisAngle(YAX, (1 - e)*2.6*(i % 2 ? 1 : -.7)).add(V(0, 0, cz));
      g.s.material.opacity = .85*sn(k*PI)*(i % 4 ? .8 : 1); });
    panels.forEach((p, i) => { const k = clamp((t - p.t0)/1.6); p.m.visible = k > 0 && k < 1 && t < REP1 + .5; if (!p.m.visible) return;
      const e = sm(0, 1, k), lift = 1.6*sn(k*PI); p.m.position.copy(p.from.clone().lerp(p.to, e)).applyAxisAngle(YAX, (1 - e)*2.2).add(V(0, lift, cz)); p.m.rotation.set(p.spin.x*(1 - e), p.spin.y*(1 - e), p.spin.z*(1 - e)); });
    // the cracks catch: embers lift off the body
    const ign = sm(RED - .2, RED + .6, t), ef = t > PIN + 4 ? .4 : 1; car.group.updateMatrixWorld(true);
    embers.forEach((e, i) => { if (t < RED - .2){ e.s.material.opacity = 0; return; } const ph = (t*e.sp + e.ph) % 1;
      e.s.position.copy(car.group.localToWorld(e.p.clone())).add(V(.08*sn(t*2 + i), ph*1.3, t > GO && t < PIN ? ph*2.5 : 0)); e.s.material.opacity = .8*ign*ef*sn(ph*PI); });
    redL.position.set(0, 1.4, cz - .2); redL.intensity = t < RED ? 2.2*sm(REP0, REP1, t)*(.7 + .3*sn(t*9)) : 3.2*ign*(1 + .12*sn(t*4)) + 4*Math.exp(-Math.max(0, t - RED)*3)*sm(RED - .1, RED, t);
    cabL.position.copy(K.wp(kag.bones.head)).add(V(0, -.25, -.35)); cabL.intensity = t > RED ? .7 + .1*sn(t*3) : 0;
    // the hits: violet spray and amber sparks off the bumper
    bursts.forEach(b => { const u = t - b.th, p0 = V(0, 1.15, carZ(b.th) - CF - .1);
      b.n.forEach(n => { if (u <= 0 || u > 1.4){ n.s.material.opacity = 0; return; } const g = n.vi ? 9.8 : 6;
        n.s.position.set(p0.x + n.v.x*u, Math.max(.02, p0.y + n.v.y*u - .5*g*u*u), p0.z + n.v.z*u*(n.vi ? .6 : 1) + (carZ(t) - carZ(b.th))*.9);
        n.s.material.opacity = (n.vi ? .75 : 1)*(1 - u/1.4); }); });
    // dust from the floor behind the wheels
    dust.forEach((d, i) => { const ph = (t*1.1 + d.ph) % 1; if (t < GO || t > PIN + 1.5){ d.s.material.opacity = 0; return; }
      d.s.position.set(d.x, .1 + ph*.6, cz + 1.9 + ph*3); d.s.material.opacity = .18*sn(ph*PI)*sm(GO, GO + .6, t)*(t > PIN ? 1 - sm(PIN, PIN + 1.5, t) : 1); }); }

  /* ---------- the memory, the dark, the sky ---------- */
  function memAt(t){ mcar.seatRig(haru, "drive", t); const B = haru.bones, g = sm(9.0, 10.2, t)*(1 - .5*sm(11, 12, t));
    B.handL.rotation.x += .1*g; B.handL.rotation.z += .05*g; B.foreArmL.rotation.x += .03*g; haru.exprLock = "neutral";
    mcar.update(t, 1); rainM.tick(t); }
  function bossAt(t, snap){ boss.setState(t < EYES0 ? "closed" : t < 50.6 ? "open" : t < 50.9 ? "narrow" : "open"); for (let i = 0, n = snap ? 30 : 1; i < n; i++) boss.update(t); }

  /* ---------- the system screen: the panel in the air (QUEST COMPLETE), and on the HUD: the last seconds, the rebuild, the level,
     the new quest, the end card ---------- */
  const PAN = EP.sysPanel({ w: .3, h: .36 }); car.group.add(PAN.group); const PCH = Math.round(1024*.36/.3);
  let headL = null, sg = 1; const fixHead = () => { if (headL) return; car.group.updateMatrixWorld(true); headL = car.group.worldToLocal(head()); sg = Math.sign(headL.x) || 1; };
  const LW = (dx, dy, dz) => car.group.localToWorld(V(headL.x + dx, headL.y + dy, headL.z + dz)), PANW = () => PAN.group.getWorldPosition(V());
  function panelAt(t){ const W = (a, b) => clamp((t - a)/(b - a));
    if (t < 13.05 || t >= 18 || !mainG.visible){ PAN.set(null); return; } fixHead();
    PAN.group.position.set(headL.x - .05*sg, headL.y + .03, headL.z + .4); PAN.group.rotation.set(-.05, PI, 0);
    const T = Math.floor(t*24)/24, op = sm(13.1, 13.5, t)*(1 - sm(17.5, 17.95, t)), k1 = W(13.6, 14.4), k2 = W(14.9, 15.15), k3 = W(15.2, 15.7), un = W(16.0, 16.4), hp = t < 16.6 ? .09 : lerp(.09, 1, sm(16.6, 17.3, t));
    PAN.set({ open: op, head: "QUEST", tag: "CLEAR", foot: "TIME 0:00", t: T, lines: [
      { s: "QUEST COMPLETE.", size: 76, y: PCH*.31, k: k1, col: "w", w: 800 }, { s: "REWARD", size: 44, y: PCH*.44, k: k2, col: "d", w: 400, mono: true, sp: .22 },
      { s: "REDLINE", size: 186, y: PCH*.64, k: k3, col: "a", w: 800, sp: .03, under: un }],
      bars: [{ y: PCH*.83, label: "HP", v: hp, col: hp < .25 ? "r" : "a", txt: `${Math.round(100*hp)} / 100` }] }, `R${k1.toFixed(2)}${k2.toFixed(2)}${k3.toFixed(2)}${un.toFixed(2)}${hp.toFixed(2)}${T}`); }
  const hud = EP.hud(ctx), F = EP.SYS.FONT, M = EP.SYS.MONO;
  // the small screen at the top of his vision: the clock and his HP, as Part 6 left them
  const mini = (x, t, n, o = {}) => { x.save(); x.translate(110, 84); EP.sysDraw(x, 500, 270, { open: o.open ?? 1, a: o.a ?? 1, head: "QUEST", tag: o.tag || "SURVIVE", t: Math.floor(t*30)/30, glitch: o.glitch || 0, hit: o.hit || 0,
      lines: [{ s: `0:0${n}`, size: 98, y: 188, k: 1, col: "r", w: 800, sp: .05 }], bars: [{ y: 228, label: "HP", v: .09, col: "r", txt: "9 / 100" }] });
    if (o.flash > .02){ x.globalCompositeOperation = "lighter"; const g = x.createRadialGradient(250, 150, 0, 250, 150, 160); g.addColorStop(0, `rgba(255,214,150,${.3*o.flash})`); g.addColorStop(1, "rgba(243,182,101,0)"); x.fillStyle = g; x.fillRect(90, 20, 320, 260); }
    x.restore(); };
  function hudAt(t){ const W = (a, b) => clamp((t - a)/(b - a)), Fd = (a, b, c, d) => sm(a, b, t)*(1 - sm(c, d, t)), T = Math.floor(t*30)/30;
    if (t < 8){ const n = t < TICK2 ? 3 : t < TICK1 ? 2 : 1, last = n === 3 ? 0 : n === 2 ? TICK2 : TICK1, flash = t < .2 ? 0 : 1 - sm(0, .35, t - last), a = Fd(0, .25, 7.85, 8.0), str = sm(STR0, STR1, t);
      hud.draw(`T${n}${T}${a.toFixed(2)}`, (x, Wd, H) => { if (str > 0){ const g = x.createRadialGradient(Wd/2, H/2, H*.25, Wd/2, H/2, H*.75); g.addColorStop(0, "rgba(255,40,30,0)"); g.addColorStop(1, `rgba(255,40,30,${.45*str})`); x.fillStyle = g; x.fillRect(0, 0, Wd, H); }
        mini(x, t, n, { a, flash, glitch: .5*str, hit: .6*str }); }); return; }
    if (t >= ZERO - .1 && t < 13.25){ const a = Fd(ZERO - .1, ZERO, 12.95, 13.25), flash = 1 - sm(0, .4, t - ZERO);
      hud.draw(`Z${T}${a.toFixed(2)}`, x => { x.save(); x.translate(110, 84); EP.sysDraw(x, 500, 270, { a, head: "QUEST", tag: "CLEAR", t: T, glitch: .3*flash,
          lines: [{ s: "0:00", size: 98, y: 188, k: 1, col: "a", w: 800, sp: .05 }], bars: [{ y: 228, label: "HP", v: .09, col: "r", txt: "9 / 100" }] }); x.restore(); }); return; }
    // the rebuild: a small status screen while the car puts itself back together
    if (t >= 22.0 && t < 26.4){ const op = sm(22.0, 22.35, t), a = 1 - sm(26.0, 26.4, t), hull = sm(REP0 + .3, REP1, t), k1 = W(22.4, 23.1);
      hud.draw(`S${T}${hull.toFixed(2)}`, x => { x.save(); x.translate(150, 96); EP.sysDraw(x, 420, 210, { open: op, a, head: "STATUS", tag: "REDLINE", t: T, solid: false,
          lines: [{ s: t < REP1 ? "REBUILDING" : "READY", size: 50, y: 118, k: t < REP1 ? k1 : 1, col: t < REP1 ? "w" : "a", w: 700, sp: .12 }],
          bars: [{ y: 172, label: "HULL", v: hull, txt: `${Math.round(100*hull)}%` }] }); x.restore(); }); return; }
    if (t >= 44.2 && t < 48){ const op = sm(44.2, 44.55, t), a = 1 - sm(47.5, 48, t), exp = t < 45.45 ? lerp(.35, 1, sm(44.6, 45.4, t)) : .06 + .1*sm(45.6, 47, t), up = W(45.5, 45.85), fl = t > 45.45 ? Math.exp(-(t - 45.45)*4) : 0;
      hud.draw(`L${T}`, x => { x.save(); x.translate(100, 150); EP.sysDraw(x, 520, 310, { open: op, a, head: "LEVEL UP", tag: "PLAYER", t: T, glitch: .25*fl,
          lines: [{ s: "LEVEL", size: 40, y: 112, k: 1, col: "d", w: 400, mono: true, sp: .3 }, { s: up > 0 ? "1  →  2" : "1", size: 124, y: 228, k: up > 0 ? .5 + .5*up : 1, col: "a", w: 800 }],
          bars: [{ y: 276, label: "EXP", v: exp, txt: t < 45.45 ? "MAX" : "0" }] });
        if (fl > .02){ x.globalCompositeOperation = "lighter"; const g = x.createRadialGradient(260, 170, 0, 260, 170, 260); g.addColorStop(0, `rgba(255,226,168,${.45*fl})`); g.addColorStop(1, "rgba(243,182,101,0)"); x.fillStyle = g; x.fillRect(0, 0, 520, 340); }
        x.restore(); }); return; }
    if (t >= 51.9 && t < 54){ const op = sm(51.9, 52.15, t), a = 1 - sm(53.8, 54, t), k1 = W(52.2, 52.95);
      // the reward types slower and slower, as if the screen isn't sure, and glitches while it hesitates
      const k2 = t < 53.1 ? 0 : t < 53.42 ? .34*W(53.1, 53.42) : t < 53.55 ? .34 : t < 53.62 ? .34 + .33*W(53.55, 53.62) : t < 53.72 ? .67 : t < 53.78 ? .67 + .33*W(53.72, 53.78) : 1;
      const hes = t > 53.42 && t < 53.78 && (k2 === .34 || k2 === .67) ? .7 : 0;
      hud.draw(`B${T}${k2.toFixed(2)}`, x => { x.save(); x.translate(110, 130); EP.sysDraw(x, 500, 340, { open: op, a, head: "QUEST", tag: "NEW", t: T, glitch: hes,
          lines: [{ s: "Kill the boss.", size: 76, y: 150, k: k1, col: "w", w: 800 }, { s: "REWARD", size: 36, y: 212, k: t > 53.0 ? 1 : 0, col: "d", w: 400, mono: true, sp: .3 }, { s: "???", size: 112, y: 310, k: k2, col: "a", w: 800, sp: .1 }] }); x.restore(); }); return; }
    if (t >= 58.1){ const a = Fd(58.1, 58.3, 59.6, 60), k1 = W(58.2, 58.7), rl = sm(58.6, 59.0, t), k2 = W(58.85, 59.35);
      hud.draw(`E${T}`, (x, Wd, H) => { x.save(); x.globalAlpha = a; x.textAlign = "center"; x.textBaseline = "alphabetic";
        // the mark, the episode number in the readout face, a rule that runs out from the middle, the title in the screen's face
        x.save(); x.translate(Wd/2, 520); x.rotate(PI/4); x.strokeStyle = "rgba(255,226,168,1)"; x.lineWidth = 3; x.shadowColor = "rgba(243,182,101,.9)"; x.shadowBlur = 14; x.strokeRect(-11, -11, 22, 22); x.fillStyle = "rgba(255,226,168,1)"; x.fillRect(-4, -4, 8, 8); x.restore();
        x.font = `400 46px ${M}`; if ("letterSpacing" in x) x.letterSpacing = "20px"; x.fillStyle = "rgba(243,182,101,.95)"; x.shadowColor = "rgba(243,182,101,.8)"; x.shadowBlur = 16; const s1 = "EPISODE 2"; x.fillText(s1.slice(0, Math.ceil(s1.length*k1)), Wd/2 + 10, 610);
        x.shadowBlur = 10; x.fillStyle = "rgba(243,182,101,.9)"; x.fillRect(Wd/2 - 230*rl, 650, 460*rl, 2);
        x.font = `800 150px ${F}`; if ("letterSpacing" in x) x.letterSpacing = "4px"; x.fillStyle = "rgba(255,244,228,1)"; x.shadowColor = "rgba(243,182,101,.9)"; x.shadowBlur = 34; const s2 = "The Boss"; x.fillText(s2.slice(0, Math.ceil(s2.length*k2)), Wd/2, 800);
        x.restore(); }); return; }
    hud.off(); }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 7</b><span>My turn</span></div>` }];
  const captions = [
    { t0: 13.3, t1: 17.6, who: "THE BOOK", line: "QUEST COMPLETE. REWARD: REDLINE" },
    { t0: 31.6, t1: 32.7, who: "KAGARI", line: "My turn." },
    { t0: 44.4, t1: 47.6, who: "THE BOOK", line: "LEVEL 1 → 2" },
    { t0: 52.0, t1: 54.0, who: "THE BOOK", line: "QUEST: Kill the boss. REWARD: ???" }];
  const fade = K.fade;
  const sounds = [
    { src: "gen/p7score", t0: 0, t1: 60, vol: .9 },
    { src: "gen/tick", t0: TICK2, vol: .7 }, { src: "gen/tick", t0: TICK1, vol: .75 },
    { src: "gen/lanternhum", t0: 0, t1: 8, loop: true, vol: t => .5*fade(0, .3, 7.6, 8)(t) },
    { src: "gen/hooks", t0: WIND - .4, t1: 8, vol: .6 }, { src: "gen/strike", t0: STR0 - .1, t1: 8, vol: .9 },
    { src: "gen/wheelcreak", t0: 8.4, t1: 12, vol: .8 }, { src: "gen/rain", t0: 8.4, t1: 12, vol: t => .3*fade(8.4, 9, 11.4, 12)(t) },
    { src: "gen/tick", t0: ZERO, vol: .8 }, { src: "gen/uiopen", t0: 13.05, vol: .8 }, { src: "gen/uitype", t0: 13.6, vol: .55 }, { src: "gen/uitype", t0: 15.15, vol: .5 }, { src: "gen/tick", t0: 15.7, vol: .6 },
    { src: "gen/tick", t0: 16.4, vol: .45 }, { src: "gen/uitype", t0: 16.6, vol: .4 },
    { src: "gen/uiopen", t0: 22.0, vol: .45 }, { src: "gen/uitype", t0: 22.4, vol: .35 }, { src: "gen/hpdown", t0: STR1 - .05, vol: .4 }, { src: "gen/glitch", t0: STR0 + .2, vol: .35 },
    { src: "gen/lanternhum", t0: 12, t1: 18.6, loop: true, vol: t => .22*fade(12, 12.6, 18.3, 18.6)(t) },
    { src: "gen/boom", t0: WAVE - .05, vol: .95 }, { src: "gen/pain", t0: WAVE + .1, vol: .7 }, { src: "gen/crash", t0: WAVE + 1.45 - .35, vol: .45 },
    { src: "gen/rebuild", t0: REP0 - .2, vol: .9 }, { src: "gen/popup", t0: RED + .25, vol: .8 }, { src: "gen/roar", t0: ROAR, vol: .95 },
    { src: "gen/engine", t0: ROAR + 2, t1: GO, loop: true, vol: t => .35*fade(ROAR + 2, ROAR + 3, 30.2, 30.8)(t) + .14*sm(30.8, 31, t) },
    { src: "vo/G03_v2.mp3", t0: LINE, vol: 1 },
    { src: "gen/drive", t0: GO, t1: PIN - .02, vol: .95 },
    ...HITS.map((h, i) => ({ src: "gen/crash", t0: h - .35, vol: i === HITS.length - 1 ? 1 : .7 })),
    ...HITS.slice(0, 4).map((h, i) => ({ src: "gen/splat", t0: h + .05, vol: .6 })),
    { src: "gen/pain", t0: HITS[0] + .1, vol: .8 }, { src: "gen/pain", t0: HITS[2] + .1, vol: .6 },
    { src: "gen/boom", t0: PIN + .18, vol: .7 },
    { src: "gen/groan", t0: PIN + .3, vol: .7 }, { src: "gen/ringing", t0: PIN + .2, t1: 48, vol: .35 },
    { src: "gen/breath", t0: 44, t1: 48, loop: true, vol: t => .3*fade(44, 44.6, 47.4, 48)(t) },
    { src: "gen/uiopen", t0: 44.2, vol: .55 }, { src: "gen/levelup", t0: 45.4, vol: .75 },
    { src: "gen/bossbreath", t0: 48.0, t1: 51.4, vol: .9 },
    { src: "gen/needle", t0: NEED, vol: .8 }, { src: "gen/uiopen", t0: 51.9, vol: .55 }, { src: "gen/uitype", t0: 52.2, vol: .5 }, { src: "gen/uitype", t0: 53.1, t1: 53.42, vol: .4 },
    { src: "gen/glitch", t0: 53.45, vol: .3 }, { src: "gen/tick", t0: 53.62, vol: .35 }, { src: "gen/tick", t0: 53.78, vol: .4 }, { src: "gen/uiopen", t0: 58.1, vol: .35 }];
  const cues = [
    { t: 0, id: "7.1", label: "ticks: 0:03, 0:02, 0:01", hold: 3 }, { t: STR0, id: "7.2", label: "the Collector strikes", hold: 2 },
    { t: 8.0, id: "7.3", label: "memory: his father's hand (0.4 s silence)", hold: 3 }, { t: 13.3, id: "7.4", label: "SCREEN: QUEST COMPLETE. REWARD: REDLINE", hold: 3 },
    { t: REP0, id: "7.5", label: "rebuild: metal un-crushes", hold: 2 }, { t: REP0 + 2, id: "7.6", label: "rebuild: glass flies back", hold: 2 },
    { t: RED - .2, id: "7.7", label: "amber cracks catch", hold: 2 }, { t: RED + .25, id: "7.8", label: "pop-up headlights flip up, blaze", hold: 2 },
    { t: ROAR, id: "7.9", label: "engine roar", hold: 2 }, { t: 18.4, id: "7.10", label: "the motif in full", hold: 3 },
    { t: LINE, id: "7.11", label: "KAGARI: My turn.", hold: 2 }, { t: GO, id: "7.12", label: "drive and rail clack", hold: 2 },
    { t: HITS[1], id: "7.13", label: "ram, door 1", hold: 1 }, { t: HITS[2], id: "7.14", label: "ram, door 2", hold: 1 }, { t: HITS[3], id: "7.15", label: "ram, door 3", hold: 1 },
    { t: PIN, id: "7.16", label: "pinned to the end wall", hold: 2 }, { t: 44.4, id: "7.19", label: "SCREEN: LEVEL 1 → 2", hold: 3 },
    { t: EYES0, id: "7.20", label: "two yellow eyes", hold: 2 }, { t: NEED, id: "7.21", label: "the fuel needle falls", hold: 2 },
    { t: 52.0, id: "7.22", label: "SCREEN: QUEST: Kill the boss. REWARD: ???", hold: 2 }, { t: EYEF, id: "7.23", label: "the sky eye, one frame", hold: 1 },
    { t: 58, id: "7.24", label: "end card", hold: 2 }];

  /* ---------- the shots ---------- */
  const wp = K.wp, head = () => wp(kag.bones.head), carC = () => V(0, .75, carZ(K.T));
  const GRADE = { con: .1, warm: .02, sat: .9, vig: .3, lift: -.004 };
  const gaugeAt = () => { if (!gaugeM) return { p: L2W(-.38, .99, .296), n: V(0, 0, 1) }; gaugeM.updateMatrixWorld(true); const n = V(); gaugeM.getWorldDirection(n); return { p: gaugeM.getWorldPosition(V()), n }; };
  const CAMS = [
    t => { const h = head(), pos = h.clone().add(V(-.22, -.04, -.14)), aim = wpH().clone().lerp(V(0, 1.6, -4), .25 - .2*sm(STR0, STR1, t));
      K.look(pos, aim, 28, 0, .001); K.shake(.006*sm(STR0 + .4, STR1, t)*(1 - sm(STR1, STR1 + .25, t)), 13); K.focus(wpH(), .0008, .004);
      K.grade({ ...GRADE, warm: -.04 + .06*sm(STR1, 8, t), con: .1 + .06*sm(STR0, STR1, t) }); },
    t => { const hd = wp(haru.bones.handL), pos = hd.clone().add(V(.2, .075, -.2)).add(V(.006*sm(8, 12, t), 0, .02*sm(8, 12, t))); K.look(pos, hd.clone().add(V(-.01, .01, 0)), 85, 0, .0005);
      K.focus(hd, .007, .014); K.grade({ con: -.04, warm: .14, sat: .55, vig: .34, lift: .03 }); },
    // beside him, from the passenger seat: 0:00 at the top of his vision, then the screen opens in front of him and lights his face
    t => { fixHead(); const u = sm(12, 18, t), pos = LW(-sg*(.46 - .03*u), .03, -.2 + .04*u), pw = PANW(), aim = t < 13.1 ? head().add(V(0, .02, -.1)) : pw.clone().lerp(head(), .55);
      K.look(pos, aim, 24, 0, .0005); K.focus(t < 13.1 ? head() : pw, .003, .01); K.grade({ ...GRADE, warm: .08, lift: -.006 }); },
    t => { const pos = V(-2.5, .72, -2.7).lerp(V(-2.2, .7, -2.45), sm(18, 30, t)), aim = V(.05, .85, .2);
      K.look(pos, aim, 35, 0, .0007); K.shake(.012*Math.exp(-Math.max(0, t - WAVE)*3)*sm(WAVE - .05, WAVE, t) + .005*Math.exp(-Math.max(0, t - ROAR)*1.5)*sm(ROAR - .05, ROAR, t), 17);
      K.focus(carC(), .002, .008); K.grade({ ...GRADE, warm: .05 + .08*sm(RED, RED + 1, t), sat: .9 + .08*sm(RED, RED + 1, t), lift: .01*Math.exp(-Math.max(0, t - WAVE)*2) }); },
    // close and low, circling the nose while it rebuilds: the debris spirals past the lens, the light lines run along the body
    t => { const u = sm(21.4, 25.9, t)*.85 + .15*clamp((t - 21.4)/4.5), a = lerp(-2.75, -.45, u), R = lerp(3.5, 2.75, u), c = carC();
      const pos = c.clone().add(V(Math.cos(a)*R, lerp(-.25, .1, u), Math.sin(a)*R*1.1)); K.look(pos, c.clone().add(V(0, .12, -.3)), 21, .04*sn(u*PI), .0008);
      K.shake(.006*Math.exp(-Math.max(0, t - REP1)*4)*sm(REP1 - .05, REP1, t), 17); K.focus(c, .0015, .006);
      K.grade({ ...GRADE, warm: .1, sat: .95, con: .14, lift: .004 + .02*Math.exp(-Math.max(0, t - REP1)*5)*sm(REP1 - .05, REP1, t) }); },
    // the hero angle: at the bumper, almost on the floor; the lights come up into the lens and it roars
    t => { const u = sm(25.9, 30, t), pos = V(1.25, .3, -3.05).lerp(V(.85, .26, -2.55), u), aim = V(-.05, .72, -.5).lerp(V(0, .8, -.2), u);
      K.look(pos, aim, 20, -.03 + .02*u, .0008); K.shake(.004*Math.exp(-Math.max(0, t - RED - .3)*3)*sm(RED + .2, RED + .35, t) + .014*Math.exp(-Math.max(0, t - ROAR)*1.8)*sm(ROAR - .05, ROAR, t), 21);
      K.focus(V(0, .75, -1.6), .0015, .006); K.grade({ ...GRADE, con: .16, warm: .08 + .06*sm(RED, RED + 1, t), sat: .96, vig: .34, lift: -.004 }); },
    t => { const h = head(), pos = h.clone().add(V(-.34, -.04, -.62)).add(V(.01*sm(30, 34, t), 0, .03*sm(30, 34, t))); K.look(pos, h.clone().add(V(0, -.08, 0)), 85, 0, .0004);
      K.focus(h, .004, .011); K.grade({ ...GRADE, warm: .12, sat: .94 }); },
    t => { const cz = carZ(t), hit = HITS.reduce((s, h) => { const u = t - h; return s + (u > 0 && u < 1 ? Math.exp(-u*5) : 0); }, 0);
      const lag = .9*sm(GO, GO + 2.5, t)*(1 - sm(PIN - .2, PIN + .6, t)), pos = V(1.15, .63, cz + 4.6 + lag + (t > PIN ? -.9*sm(PIN, PIN + .7, t) : 0)), aim = V(.15, 1.05, cz - 6);
      K.look(pos, aim, 24, 0, .0012); K.shake(.004*sm(GO, GO + 1, t)*(1 - sm(PIN, PIN + .5, t)) + .016*hit + .02*Math.exp(-Math.max(0, t - PIN)*4)*sm(PIN - .02, PIN, t), 19);
      K.focus(V(0, 1.1, cz - CF - 2), .0008, .004); K.grade({ ...GRADE, con: .12, warm: .06, sat: .95, vig: .26 }); },
    t => { const h = head(), pos = h.clone().add(V(-.72, .01, -.08)).add(V(0, .006*sn(t*.8), .02*sm(44, 48, t))); K.look(pos, h.clone().add(V(0, -.02, -.05)), 65, 0, .0004);
      K.focus(h, .004, .011); K.grade({ ...GRADE, warm: .06, vig: .38, lift: -.008 }); },
    t => { if (t < NEED){ const e = EYEP(), pos = e.clone().add(V(0, 0, 2.2 - .2*sm(48, NEED, t))); K.look(pos, e, 85, 0, .0003); K.focus(e, .003, .008);
        K.grade({ con: .16, warm: -.02, sat: .9, vig: .5, lift: -.02 }); return; }
      const g = gaugeAt(), pos = g.p.clone().addScaledVector(g.n, .17).add(V(0, .03, 0)); K.look(pos, g.p, 90, 0, .0003); K.focus(g.p, .005, .012);
      K.grade({ con: .12, warm: .1, sat: .9, vig: .42, lift: -.012 }); },
    t => { const pos = SKYC.clone().add(V(0, 0, -.15*sm(54, 58, t))); K.look(pos, pos.clone().add(V(0, .13, -1)), 40, 0, .0002);
      K.focus(null); K.grade({ con: .1, warm: -.08, sat: .9, vig: .34, lift: 0 }); },
    t => { K.look(V(0, 1.6, 0), V(0, 1.6, -1), 50, 0, 0); K.focus(null); K.grade({ con: 0, warm: 0, sat: 1, vig: .3, lift: 0 }); }];
  const shotAt = t => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].t0) return i; return 0; };

  const apply = (t, dt, snap) => { K.T = t; show(t); const i = shotAt(t), inCar = mainG.visible;
    scene.fog = inCar ? fog : null; if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    if (inCar){ IN.update(cclock(t), dt); TK.LOOK.wet.value = .35; carAt(t, dt, snap); kagAt(t); collectorAt(t); doorsAt(t); }
    if (memG.visible) memAt(t);
    if (eyesG.visible) bossAt(t, snap);
    if (sky.mesh.visible){ sky.U.uEye.value = t >= EYEF && t < EYEF + 1/24 ? 1 : .07 + .015*sn(t*1.7); city.update(t); TRF.update(t); }
    panelAt(t); CAMS[i](t); if (sky.mesh.visible){ sky.follow(cam); sky.update(t); } if (inCar) fxAt(t); hudAt(t);
    const close = SH[i].mm >= 70;
    if (i === 1) K.lens({ wet: .35, sheet: .05, drops: .5, streak: .1, hal: .5, sun: null, shaft: 0 });
    else K.lens({ wet: inCar ? .06 : 0, sheet: 0, drops: 0, streak: inCar ? .25 : 0, hal: close ? .8 : .6, sun: null, shaft: 0 }); };

  const probe = id => { const T = K.T;
    return ({ P7_S01: { collectorHead: wpH() }, P7_S02: { haruHand: wp(haru.bones.handL) }, P7_S03: T < 13.1 ? { kagariHead: head() } : { screen: PANW(), kagariHead: head() }, P7_S04: { car: carC() }, P7_S04b: { car: carC() }, P7_S04c: { car: carC(), lampR: car.lampWorld(1), lampL: car.lampWorld(-1) },
      P7_S05: { kagariHead: head() }, P7_S06: { car: carC(), collectorHead: wpH() }, P7_S07: { kagariHead: head() },
      P7_S08: T < NEED ? { bossEyes: EYEP() } : { fuelGauge: gaugeAt().p }, P7_S09: { skyEye: cam.position.clone().addScaledVector(sky.U.uEyeDir.value, 60), train: TRF.train.position.clone() }, P7_S10: {} })[id] || {}; };

  // black: in from black at the top; 0.4 s of nothing at the memory cut (the score is silent there too); out at the end
  const black = t => (t < .5 ? 1 - sm(0, .5, t) : 0) + (t >= 8 && t < 8.4 ? 1 : 0) + (t > 59.7 ? sm(59.7, 60, t) : 0);
  return { title: "My turn", dur: 60, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, kag, car, col, IN,
    dispose(){ hud.dispose(); PAN.dispose(); scene.remove(root); scene.fog = null; TK.LOOK.wet.value = 0; } };
};
