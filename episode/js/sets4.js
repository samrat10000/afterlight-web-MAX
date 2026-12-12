/* ============================================================
   EPISODE 1 · sets for Part 4 onward (Claude, 12-12): the crossing at 11:58 pm with the last train stopped on it, and the
   impossible carriage inside the rift. Original designs built from the lab kit (SET.crossing, VEH.train, CRE.collector).
   EP.trackNight(): the crossing in the rain, a long track, overhead wires, four cars (cab first, nose to the crossing),
     a violet doorway on the platform side and the tear in the air in front of the cab (EP.riftMat).
   EP.riftCarriage(): a carriage that goes on forever, upside down: its ceiling panels and light strips are the floor you
     walk on, its seats hang from above, its straps stand up, and the rain comes in through the broken windows and falls UP.
     Three gangway partitions far down the car (for Part 7). Both sets are built at the origin; the part shows one at a time.
============================================================ */
(() => {
const V = (x, y, z) => new THREE.Vector3(x, y, z), sn = Math.sin, cs = Math.cos, PI = Math.PI;

/* the tear: a vertical eye of violet light, opaque inside (whatever goes through is gone), a hot rim, slow swirling. uOpen 0..1 */
EP.riftMat = () => { const U = { uT: { value: 0 }, uOpen: { value: 0 }, uCol: { value: TK.lin("#b05aff") }, uHot: { value: TK.lin("#f2e2ff") }, uDeep: { value: TK.lin("#1a0830") } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: true, side: THREE.DoubleSide, fog: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
    fragmentShader: `uniform float uT, uOpen; uniform vec3 uCol, uHot, uDeep; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*n(p); p = p*2.03 + vec2(3.1, 7.7); a *= .5; } return s; }
      void main(){ vec2 p = vUv*2. - 1.; float r = length(p*vec2(1.7, 1.)), a = atan(p.y, p.x);
        float sw = fb(vec2(a*1.6 + uT*.35 + r*2.5, r*3.5 - uT*.9)), sw2 = fb(p*3. + vec2(0., -uT*.6) + sw);
        float w = uOpen*sqrt(max(0., 1. - p.y*p.y))*.95, edge = abs(p.x) - w + (sw - .5)*.18*uOpen;
        float inside = smoothstep(.03, -.04, edge)*step(.001, uOpen), rim = exp(-abs(edge)*22.)*uOpen*smoothstep(1., .6, abs(p.y));
        vec3 c = mix(uDeep, uCol, smoothstep(.25, .9, sw)*(.55 + .45*sw2)) + uHot*pow(sw2, 4.)*1.4*(1. - r*.4);
        c = c*inside*1.6 + uHot*rim*2.6 + uCol*rim*1.4;
        float al = clamp(max(inside, rim*1.3), 0., 1.); if (al < .03) discard; gl_FragColor = vec4(c, al); }` });
  m.toneMapped = false; return { mat: m, U }; };

/* a soft violet cloud texture that tiles (the void outside the carriage windows) */
EP.voidTex = () => EP._void || (EP._void = (() => { const t = TK.canvas(256, 256, (x, w, h) => { x.fillStyle = "#12071f"; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 220; k++){ const cx = TK.hash(k, 1, 31)*w, cy = TK.hash(k, 2, 31)*h, r = 10 + TK.hash(k, 3, 31)*46, a = .05 + TK.hash(k, 4, 31)*.12;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]){ const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r); const c = TK.hash(k, 5, 31) > .8 ? "232,200,255" : TK.hash(k, 5, 31) > .35 ? "176,90,255" : "70,30,120";
        g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx + ox - r, cy + oy - r, r*2, r*2); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());

/* a doorway full of violet light, brightest in the middle (the train's open door on the platform side) */
EP.doorGlowTex = () => EP._dglow || (EP._dglow = TK.canvas(64, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "rgba(120,50,200,.6)"); g.addColorStop(.5, "rgba(235,205,255,1)"); g.addColorStop(1, "rgba(120,50,200,.6)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "rgba(20,8,36,.55)"); v.addColorStop(.3, "rgba(20,8,36,0)"); v.addColorStop(1, "rgba(20,8,36,.25)"); x.fillStyle = v; x.fillRect(0, 0, w, h); }));

/* ======================= the crossing at night ======================= */
EP.trackNight = () => {
  const g = new THREE.Group(); g.name = "the crossing at 11:58 pm";
  const X = SET.crossing(); g.add(X.group); X.setState("ringing");
  // the ground: wet asphalt and cinder round the crossing, a grass verge, puddles that hold the lights
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 260), new THREE.MeshStandardMaterial({ color: TK.lin("#16161b"), roughness: .42, metalness: .05 }));
  ground.rotation.x = -PI/2; ground.position.y = -.07; ground.receiveShadow = true; g.add(ground);
  const P = [];
  for (const [x0, x1] of [[-150, -8], [8, 60]]){ const L = x1 - x0, xc = (x0 + x1)/2;
    P.push([TK.at(TK.blk(L, .16, 3.2, .05, { taper: .82, taperZ: .8 }), [xc, .02, 0]), q => ["#5a554f", "#4d4944", "#625d56", "#47433f"][Math.floor(TK.hash(Math.round(q.x*9), 1, Math.round(q.z*9))*4)], "", "concrete"]);
    for (const z of [-.72, .72]) P.push([TK.at(TK.blk(L, .03, .14, .02), [xc, .175, z]), "#3e3a37", "m"], [TK.at(TK.blk(L, .1, .03, .02), [xc, .23, z]), "#4a4542", "m"], [TK.at(TK.blk(L, .04, .07, .02), [xc, .29, z]), (q, n) => (n.y > .7 ? "#bdb9b2" : "#5e5752"), "m"]); }
  for (const s of [-1, 1]) P.push([TK.at(TK.blk(210, .06, 2.6, .02), [-45, -.04, s*3.2]), q => (TK.hash(Math.round(q.x*3), 2, 7) > .5 ? "#1e2a1f" : "#243225"), "", "grass"]);
  // overhead wires: masts on the south side every 22 m, cantilever arms, the contact wire and the catenary above it
  for (let x = -133; x < 30; x += 22){ if (Math.abs(x - 3.5) < 3) continue;
    P.push([TK.at(TK.blk(.24, 7.2, .24, .1), [x, 3.6, 3.4]), "#4c4f53", "m", "metal"], [TK.at(TK.blk(.08, .08, 3.9, .3), [x, 6.55, 1.5]), "#5a5d61", "m"], [TK.at(TK.blk(.06, .06, 3.4, .3), [x, 5.95, 1.7], [-.16, 0, 0]), "#5a5d61", "m"],
      [TK.at(new THREE.CylinderGeometry(.06, .06, .3, 8), [x, 6.4, 3.25], [PI/2, 0, 0]), "#b9a98e", "s", "enamel"], [TK.at(TK.blk(.4, .5, .3, .2), [x, 1.6, 3.2]), "#3a3c3f", "m"]); }
  P.push([TK.at(TK.blk(200, .02, .02, .5), [-45, 5.78, 0]), "#1c1c1d", "m"], [TK.at(TK.blk(200, .025, .025, .5), [-45, 6.6, .05]), "#1c1c1d", "m"]);
  for (let x = -142; x < 52; x += 4.5) P.push([TK.at(TK.blk(.01, .8, .01, .5), [x, 6.19, .02]), "#232324", "m"]);
  // a relay cabinet and a signal at the platform end, a fence along the north side
  P.push([TK.at(TK.blk(.9, 1.5, .6, .1), [-9.6, .75, -4.4]), "#5c6258", "m", "metal"], [TK.at(TK.blk(.95, .06, .65, .2), [-9.6, 1.53, -4.4]), "#4a4f47", "m"],
    [TK.at(TK.blk(.14, 4.2, .14, .2), [12, 2.1, -2.2]), "#2c2d2f", "m"], [TK.at(TK.blk(.42, .9, .3, .2), [12, 4.1, -2.2]), "#141416", "s"]);
  for (let x = -60; x < 30; x += 2.4) P.push([TK.at(TK.blk(.06, 1.6, .06, .3), [x, .8, -6.2]), "#3b3d40", "m"], [TK.at(TK.blk(2.4, .03, .03, .3), [x + 1.2, 1.5, -6.2]), "#3b3d40", "m"], [TK.at(TK.blk(2.4, .03, .03, .3), [x + 1.2, .9, -6.2]), "#3b3d40", "m"]);
  g.add(TK.model(P, { wear: .06 }));
  // sleepers: one instanced box for the long runs
  { const geo = new THREE.BoxGeometry(.24, .12, 2.4), mat = new THREE.MeshStandardMaterial({ color: TK.lin("#6f6b64"), roughness: .9 }), xs = [];
    for (let x = -149.7; x < -8; x += .6) xs.push(x); for (let x = 8.3; x < 60; x += .6) xs.push(x);
    const im = new THREE.InstancedMesh(geo, mat, xs.length), m4 = new THREE.Matrix4(); xs.forEach((x, i) => { m4.makeTranslation(x, .1, 0); im.setMatrixAt(i, m4); }); im.receiveShadow = true; g.add(im); }
  // puddles: dark mirrors that catch the red lamps and the violet windows
  const pm = new THREE.MeshStandardMaterial({ color: TK.lin("#07070a"), roughness: .04, metalness: .6 });
  for (let i = 0; i < 14; i++){ const r = .4 + TK.hash(i, 1, 9)*1.2, m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), pm); m.scale.set(1, .6 + TK.hash(i, 2, 9)*.6, 1); m.rotation.set(-PI/2, 0, TK.hash(i, 3, 9)*3);
    m.position.set(-12 + TK.hash(i, 4, 9)*26, -.055, (TK.hash(i, 5, 9) > .5 ? 1 : -1)*(2.2 + TK.hash(i, 6, 9)*3.6)); if (Math.abs(m.position.x - 3.5) < 1.4) m.position.x += 3; g.add(m); }

  // the train: the cab car first, nose to the crossing (+x), then three cars behind it
  const C0 = -8.8, cars = [];
  for (let k = 0; k < 4; k++){ const c = VEH.train({ cab: k === 0 }); c.group.position.set(C0 - 20.35*k, .3, 0); c.group.rotation.y = PI/2; g.add(c.group); c.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); cars.push(c); }
  // the open door on the platform side (cab car, world x -4.8): violet light where the leaves were
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 2.1), new THREE.MeshBasicMaterial({ map: EP.doorGlowTex(), color: TK.lin("#ffffff"), transparent: true, opacity: 0, depthWrite: false }));
  dg.material.toneMapped = false; dg.position.set(-4.8, 1.12 + 1.05 - .02, -1.49); dg.rotation.y = PI; g.add(dg);
  const dHalo = TK.halo(g, [-4.8, 1.9, -1.7], "#b05aff", 3.4, 0);
  // the tear in front of the cab
  const RF = EP.riftMat(), rift = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), RF.mat); rift.position.set(1.75, 2.15, 0); rift.rotation.y = PI/2; rift.renderOrder = 2; g.add(rift);
  const rHalo = TK.halo(g, [1.9, 2.1, 0], "#b05aff", 9, 0), rHalo2 = TK.halo(g, [1.95, 2.1, 0], "#f2e2ff", 3.6, 0);
  const motes = new THREE.Group(); g.add(motes); for (let i = 0; i < 40; i++){ const s = FX.sprite(FX.glowTex(), i % 3 ? "#d7b0ff" : "#ffffff", .05); s.userData.halo = true; motes.add(s); }

  // the platform clock: 11:58
  { const tex = TK.canvas(256, 256, (x, w, h) => { x.fillStyle = "#f1ece0"; x.beginPath(); x.arc(w/2, h/2, w*.47, 0, PI*2); x.fill(); x.strokeStyle = "#1b1b1d"; x.lineWidth = 10; x.stroke();
      for (let i = 0; i < 60; i++){ const a = i/60*PI*2, r0 = i % 5 ? w*.42 : w*.36; x.lineWidth = i % 5 ? 3 : 9; x.beginPath(); x.moveTo(w/2 + sn(a)*r0, h/2 - cs(a)*r0); x.lineTo(w/2 + sn(a)*w*.44, h/2 - cs(a)*w*.44); x.stroke(); }
      const hand = (a, L, wd) => { x.lineWidth = wd; x.lineCap = "round"; x.beginPath(); x.moveTo(w/2 - sn(a)*L*.15, h/2 + cs(a)*L*.15); x.lineTo(w/2 + sn(a)*L, h/2 - cs(a)*L); x.stroke(); };
      hand((11 + 58/60)/12*PI*2, w*.24, 12); hand(58/60*PI*2, w*.36, 7); x.strokeStyle = "#c62f35"; hand(40/60*PI*2, w*.38, 3); x.fillStyle = "#1b1b1d"; x.beginPath(); x.arc(w/2, h/2, 8, 0, PI*2); x.fill(); });
    const ck = new THREE.Group(); ck.position.set(-1.25, 3.25, -3.05); g.add(ck);
    ck.add(TK.model([[TK.at(new THREE.CylinderGeometry(.36, .36, .16, 32), [0, 0, 0], [PI/2, 0, 0]), "#1d1d1f", "s"], [TK.at(TK.blk(.06, 1.0, .06, .3), [0, .66, 0]), "#2a2b2d", "m"]]));
    for (const sd of [-1, 1]){ const f = new THREE.Mesh(new THREE.CircleGeometry(.32, 40), new THREE.MeshBasicMaterial({ map: tex, color: TK.lin("#e8e2d2") })); f.material.toneMapped = false; f.position.z = sd*.082; if (sd < 0) f.rotation.y = PI; ck.add(f); }
    TK.halo(ck, [0, 0, .12], "#fff1d6", 1.3, .25); g.userData.clock = ck; }
  const city = EP.cityRing({ night: true, seed: 11, r0: 55, r1: 210, base: -2, n: 170, gap: [PI/2, .25] }); g.add(city.group);
  const rain = SET.rainKit(g, [44, 12, 22], false, 1100, "#9fb0d0"); rain.grp.position.set(-6, 0, 0);
  const rainNear = SET.rainKit(g, [3.2, 3, 3.2], false, 200, "#c3cfe6");

  // light: a moonless rain sky, the crossing lamps, the lit cars, the platform lanterns, the doorway, the tear
  const L = {};
  L.fill = new THREE.HemisphereLight(0x2e3a5c, 0x0a0a10, .3); g.add(L.fill);
  L.moon = new THREE.DirectionalLight(TK.lin("#8ea2c6"), .32); L.moon.position.set(-14, 26, 18); L.moon.target.position.set(-6, 0, 0); g.add(L.moon, L.moon.target);
  L.moon.castShadow = true; L.moon.shadow.mapSize.set(2048, 2048); { const sc = L.moon.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 80; } L.moon.shadow.bias = -.0008;
  L.red = [1.9, -1.9].map(z => { const l = new THREE.PointLight(TK.lin("#ff3b2e"), 0, 9, 1.6); l.position.set(z > 0 ? 4.9 : 2.1, 2.2, z*1.15); g.add(l); return l; });
  L.cars = cars.map((c, k) => { const l = new THREE.PointLight(TK.lin("#ffe2b8"), 2.0, 15, 1.5); l.position.set(C0 - 20.35*k, 2.3, -2.8); g.add(l); return l; });
  L.carsS = cars.slice(0, 2).map((c, k) => { const l = new THREE.PointLight(TK.lin("#ffe2b8"), 1.4, 12, 1.6); l.position.set(C0 - 20.35*k, 2.3, 2.8); g.add(l); return l; });
  L.lant = [-4.9, -1.7].map(x => { const l = new THREE.PointLight(TK.lin("#ffb46a"), 1.3, 6, 1.8); l.position.set(x, 3.3, -3.1); g.add(l); return l; });
  L.door = new THREE.PointLight(TK.lin("#b05aff"), 0, 7, 1.6); L.door.position.set(-4.8, 2.0, -2.4); g.add(L.door);
  L.rift = new THREE.PointLight(TK.lin("#b05aff"), 0, 20, 1.4); L.rift.position.set(3.2, 2.2, 0); g.add(L.rift);
  L.cabLamp = new THREE.SpotLight(TK.lin("#fff4dc"), 3, 30, .45, .6, 1.3); L.cabLamp.position.set(1.6, 1.6, 0); L.cabLamp.target.position.set(14, 0, 0); g.add(L.cabLamp, L.cabLamp.target);

  /* the clock is the part's: violet(k) 0..1 per car, door 0..1, open 0..1 (the tear), bell true while it rings */
  const S = { violet: [0, 0, 0, 0], door: 0, open: 0, bell: true };
  return { group: g, X, cars, rift, RF, dg, L, S, city, rain, rainNear, C0, DOOR: V(-4.8, .9, -1.6), NOSE: 1.75,
    update(t, dt){ X.setState(S.bell ? "ringing" : "quiet"); X.update(S.bell ? t : 0);
      // when the bell stops both lamps stay dark: the crossing has given up
      const on = Math.floor(t*2.2) % 2; L.red[0].intensity = S.bell ? (on ? 2.6 : .15) : .05; L.red[1].intensity = S.bell ? (on ? .15 : 2.6) : .05;
      cars.forEach((c, k) => { c.setState(S.violet[k] > .5 ? "rift" : "normal"); c.update(t); const v = S.violet[k];
        L.cars[k].color.copy(TK.lin("#ffe2b8")).lerp(TK.lin("#b05aff"), v); L.cars[k].intensity = 2.0 + 1.2*v + (v > .02 && v < .98 ? 2.5*sn(t*40) : 0); if (L.carsS[k]){ L.carsS[k].color.copy(L.cars[k].color); L.carsS[k].intensity = 1.4 + .8*v; } });
      dg.material.opacity = S.door; dHalo.material.opacity = .5*S.door; L.door.intensity = 3.2*S.door;
      RF.U.uT.value = t; RF.U.uOpen.value = S.open; rift.visible = S.open > .005; rHalo.material.opacity = .55*S.open; rHalo2.material.opacity = .5*S.open; L.rift.intensity = 7*S.open + (S.open > .01 ? .8*sn(t*7) : 0);
      motes.visible = S.open > .05; motes.children.forEach((m, i) => { const ph = (t*.25 + TK.hash(i, 1, 3)) % 1; m.position.set(1.9 + ph*2.6 + sn(i)*.3, .4 + TK.hash(i, 2, 3)*3.4 + sn(t + i)*.2, (TK.hash(i, 4, 3) - .5)*3.2); m.material.opacity = sn(ph*PI)*.9*S.open; });
      rain.tick(t); rainNear.tick(t*1.1); city.update(t); } };
};

/* ======================= the impossible carriage ======================= */
EP.riftCarriage = () => {
  const g = new THREE.Group(); g.name = "the impossible carriage"; const W = 7.2, H = 4.6, M = 4.2, Z0 = 10, N = 34, P = [], pole = [];
  const win = [-1.05, 1.05]; // two tall windows a side in each module (module-local z)
  // one module, built once and repeated (shared geometry)
  // the walking surface is the carriage's CEILING: cream panels, a light strip set into it, vents. Overhead is its floor: speckled vinyl
  P.push([TK.at(TK.blk(W, .1, M, .02), [0, -.05, 0]), q => (Math.abs(q.x) < .7 ? "#7d7a74" : (Math.floor((q.x + 20)*1.6) % 2 ? "#bdb8ad" : "#c7c2b7")), "", "plastic"]);
  P.push([TK.at(TK.blk(.5, .02, M - .2, .02), [0, .005, 0]), "#28262b", "s"]);
  for (const s of [-1, 1]) P.push([TK.at(TK.blk(.4, .025, .3, .2), [s*2.0, .01, 1.2]), "#35343a", "m"]);
  P.push([TK.at(TK.blk(W, .12, M, .02), [0, H + .06, 0]), q => { const k = TK.hash(Math.round(q.x*30), Math.round(q.z*30), 3); return k > .93 ? "#6a6772" : k > .5 ? "#4b4955" : "#44424d"; }, "", "plastic"]);
  // walls: a lower panel, an upper panel, piers between tall windows; a stainless trim line; the heater grille (now up near the top)
  for (const s of [-1, 1]){ const x = s*W/2;
    P.push([TK.at(TK.blk(.1, 1.2, M, .03), [x, .6, 0]), "#9aa0a8", "m", "metal"], [TK.at(TK.blk(.1, 1.1, M, .03), [x, H - .55, 0]), "#a3a8af", "m", "metal"]);
    for (const zc of [-M/2 + .02, 0, M/2 - .02]) P.push([TK.at(TK.blk(.1, H - 2.3, zc === 0 ? .54 : .1, .02), [x, 1.2 + (H - 2.3)/2, zc]), "#8f959d", "m", "metal"]);
    P.push([TK.at(TK.blk(.04, .05, M, .3), [x - s*.06, 1.2, 0]), "#d4d7dc", "m"], [TK.at(TK.blk(.04, .05, M, .3), [x - s*.06, H - 1.1, 0]), "#d4d7dc", "m"]);
    P.push([TK.at(TK.blk(.06, .32, M - .4, .2), [x - s*.08, H - .45, 0]), q => (Math.floor(q.z*18) % 2 ? "#2a2b2e" : "#4a4c50"), "m"]);
    for (const wz of win){ for (const yy of [1.22, H - 1.12]) P.push([TK.at(TK.blk(.08, .06, 1.62, .4), [x - s*.03, yy, wz]), "#161617", "", "rubber"]);
      for (const zz of [wz - .8, wz + .8]) P.push([TK.at(TK.blk(.08, H - 2.36, .06, .4), [x - s*.03, 1.2 + (H - 2.3)/2, zz]), "#161617", "", "rubber"]); }
    // seats on the ceiling: the base bolted overhead, the cushion facing down, the backrest hanging against the wall
    for (const wz of win){ P.push([TK.at(TK.blk(.62, .34, 1.62, .1), [x - s*.42, H - .17, wz]), "#4a4d52", "m"], [TK.at(TK.blk(.58, .16, 1.58, .4), [x - s*.42, H - .41, wz]), q => (TK.hash(Math.round(q.x*40), Math.round(q.z*40), 1) > .5 ? "#2c4f7a" : "#2a4a73"), "", "knit"],
      [TK.at(TK.blk(.14, .62, 1.58, .4), [x - s*.16, H - .78, wz], [0, 0, s*.12]), "#2c5080", "", "knit"], [TK.at(TK.blk(.05, .05, 1.6, .3), [x - s*.72, H - .5, wz]), "#c9ccd1", "m"]); }
    // the grab rail is down here now, on short posts, with its straps standing up off it
    P.push([TK.at(TK.blk(.035, .035, M, .4), [x - s*1.25, .62, 0]), "#c9ccd1", "m"]);
    for (const pz of [-1.6, 0, 1.6]) P.push([TK.at(TK.blk(.03, .62, .03, .4), [x - s*1.25, .31, pz]), "#b8bbc0", "m"]);
    for (let k = 0; k < 7; k++){ const z = -1.8 + k*.6, lean = sn(k*2.1 + s)*.08; P.push([TK.at(TK.blk(.012, .26, .025, .3), [x - s*1.25, .78, z], [lean, 0, 0]), "#e6e0d2", "s"], [TK.at(new THREE.TorusGeometry(.06, .013, 6, 14), [x - s*1.25, 1.0, z + lean*.25], [0, PI/2, 0]), "#e6e0d2", "s"]); }
    // a sign, upside down, at your knees: NEXT STOP with nothing after it
  }
  // stanchions, floor to ceiling
  for (const s of [-1, 1]) pole.push([TK.at(new THREE.CylinderGeometry(.022, .022, H, 10), [s*1.05, H/2, .9]), "#c9ccd1", "m"]);
  const mod = TK.model([...P, ...pole], { wear: .08 });
  mod.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
  // broken glass: blades left in the frames, catching the violet
  const shards = []; for (const s of [-1, 1]) for (const wz of win) for (let k = 0; k < 6; k++){ const top = k % 2, len = .18 + TK.hash(k, s + 2, Math.round(wz*10))*.5, zz = wz - .62 + TK.hash(k, 3, Math.round(wz*10) + s)*1.24;
    const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -.1, 0, 0, .14, 0, (top ? -1 : 1)*len, .01], 3)); tri.computeVertexNormals(); tri.translate(s*(W/2 - .03), top ? H - 1.14 : 1.24, zz); shards.push(tri); }
  const shardGeo = (() => { const a = []; shards.forEach(tg => a.push(...tg.attributes.position.array)); const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); m.computeVertexNormals(); return m; })();
  const shardMat = new THREE.MeshStandardMaterial({ color: TK.lin("#d8c6ff"), roughness: .05, metalness: .2, transparent: true, opacity: .5, side: THREE.DoubleSide, emissive: TK.lin("#5a2a90"), emissiveIntensity: .6 });
  const lightStrip = TK.glowMat("#e9e2ff", 1.4).clone(), strips = [];
  const modules = [];
  for (let i = 0; i < N; i++){ const m = mod.clone(); m.position.z = Z0 - M/2 - i*M; g.add(m); modules.push(m);
    const sh = new THREE.Mesh(shardGeo, shardMat); sh.position.z = m.position.z; g.add(sh);
    // the light strip set into the floor: most are dead; a few still flicker
    const live = i % 5 === 1 || i === 3; const st = new THREE.Mesh(TK.at(TK.blk(.36, .02, M - .5, .3), [0, .02, m.position.z]), live ? lightStrip : new THREE.MeshStandardMaterial({ color: TK.lin("#3a3842"), roughness: .3 })); g.add(st); if (live) strips.push(st);
    if (i % 3 === 0){ const sg = TK.decal(TK.label("NEXT STOP", { w: 512, h: 96, size: 54, col: "#f3e9d2", bg: "#1b2236", font: TK.MONO, spacing: 6 }), .9, .17, { transparent: false });
      sg.position.set(-W/2 + .07, .9, m.position.z + 1.3); sg.rotation.set(0, PI/2, PI); g.add(sg); }
    if (i % 4 === 2){ const ad = TK.decal(TK.label("MIND THE GAP", { w: 512, h: 96, size: 50, col: "#2a2320", bg: "#e8c23a", font: TK.MONO, spacing: 5 }), .9, .17, { transparent: false });
      ad.position.set(W/2 - .07, 1.45, m.position.z - .1); ad.rotation.set(0, -PI/2, PI); g.add(ad); } }
  // litter stuck to the ceiling-that-was-the-floor: a newspaper, a cup, a glove; and on the walking surface a dropped umbrella, a bag
  const lit = []; for (let i = 0; i < 18; i++){ const z = Z0 - 3 - TK.hash(i, 1, 41)*90, x = (TK.hash(i, 2, 41) - .5)*4.6;
    lit.push([TK.at(TK.blk(.42, .008, .3, .2), [x, H - .005, z], [0, TK.hash(i, 3, 41)*3, 0]), TK.hash(i, 4, 41) > .5 ? "#cfc8b6" : "#b9b2a0"]); }
  lit.push([TK.at(new THREE.CylinderGeometry(.04, .03, .1, 10), [1.2, H - .05, -6], [PI, 0, 0]), "#e8e2d4"], [TK.at(TK.blk(.1, .03, .18, .3), [-1.6, H - .02, -11]), "#2b2b30"]);
  lit.push([TK.at(new THREE.CylinderGeometry(.012, .012, .9, 8), [-2.2, .04, -3.2], [0, 0, PI/2 - .1]), "#1d1d22", "s"], [TK.at(new THREE.ConeGeometry(.28, .7, 8, 1, true), [-1.75, .1, -3.25], [0, 0, PI/2 - .1]), "#24283a", "s"], [TK.at(TK.blk(.34, .26, .14, .3), [2.4, .13, -8.3], [0, .5, 0]), "#5a3b2a", "", "leather"]);
  g.add(TK.model(lit));
  // puddles of the rain that came in (the rain falls up, but the floor is wet anyway): thin black mirrors
  const pm = new THREE.MeshStandardMaterial({ color: TK.lin("#0a0710"), roughness: .03, metalness: .6, polygonOffset: true, polygonOffsetFactor: -1 });
  for (let i = 0; i < 16; i++){ const m = new THREE.Mesh(new THREE.CircleGeometry(.4 + TK.hash(i, 1, 43)*.7, 22), pm); m.rotation.set(-PI/2, 0, TK.hash(i, 2, 43)*3); m.scale.set(1, .5 + TK.hash(i, 3, 43)*.6, 1);
    m.position.set((TK.hash(i, 4, 43) - .5)*5.4, .006, Z0 - 2 - TK.hash(i, 5, 43)*60); g.add(m); }
  // three gangway partitions far down the car, double doors standing open (Part 7 shuts them and drives through)
  const gang = [-58, -74, -90].map(z => { const p = new THREE.Group(); p.position.z = z; g.add(p);
    p.add(TK.model([[TK.at(TK.blk(W/2 - 1.25, H, .16, .05), [-(W/2 + 1.25)/2, H/2, 0]), "#8a9097", "m", "metal"], [TK.at(TK.blk(W/2 - 1.25, H, .16, .05), [(W/2 + 1.25)/2, H/2, 0]), "#8a9097", "m", "metal"],
      [TK.at(TK.blk(2.5, H - 2.7, .16, .05), [0, 2.7 + (H - 2.7)/2, 0]), "#8a9097", "m", "metal"], [TK.at(TK.blk(2.62, .1, .2, .3), [0, 2.72, 0]), "#c9ccd1", "m"],
      ...[-1, 1].map(s => [TK.at(TK.blk(.08, 2.7, .2, .3), [s*1.29, 1.35, 0]), "#c9ccd1", "m"]),
      ...Array.from({ length: 10 }, (_, i) => [TK.at(TK.blk(.3, .1, .02, .1), [-1.1 + i*.25, .3, .09], [0, 0, .7]), i % 2 ? "#e8c23a" : "#1d1d1f"])]));
    const leaves = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s*1.25, 0, 0); p.add(h);
      h.add(TK.model([[TK.at(TK.blk(1.22, 2.62, .06, .05), [-s*.61, 1.31, 0]), "#9aa0a8", "m", "metal"], [TK.at(TK.blk(.6, .8, .02, .2), [-s*.61, 1.75, .035]), "#2b1d3a", "s"], [TK.at(TK.blk(.04, .3, .05, .3), [-s*1.08, 1.2, .06]), "#d9dce0", "m"]]));
      const wv = new THREE.Mesh(new THREE.PlaneGeometry(.56, .76), TK.glowMat("#b05aff", 1.5)); wv.position.set(-s*.61, 1.75, .05); h.add(wv); h.rotation.y = s*1.35; return h; });
    return { z, group: p, leaves }; });
  // the way in: the end wall behind you, a gangway door with violet in its window
  g.add(TK.model([[TK.at(TK.blk(W, H, .16, .05), [0, H/2, Z0 + .08]), "#8a9097", "m", "metal"], [TK.at(TK.blk(1.3, 2.4, .08, .05), [0, 1.2, Z0 - .02]), "#9aa0a8", "m", "metal"],
    [TK.at(TK.blk(.66, .9, .02, .2), [0, 1.6, Z0 - .07]), "#b05aff", "e#b05aff:1.8"], ...Array.from({ length: 12 }, (_, i) => [TK.at(TK.blk(.3, .1, .02, .1), [-1.6 + i*.29, .3, Z0 - .02], [0, 0, .7]), i % 2 ? "#e8c23a" : "#1d1d1f"])]));
  // the void outside: violet cloud walls on both sides, drifting
  const voidMats = [-1, 1].map(s => { const m = new THREE.MeshBasicMaterial({ map: EP.voidTex().clone(), color: TK.lin("#ffffff").multiplyScalar(1.25), side: THREE.DoubleSide, fog: false }); m.map.needsUpdate = true; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(10, 1.6); m.toneMapped = false;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(170, 34), m); pl.position.set(s*(W/2 + 7), H/2, Z0 - 70); pl.rotation.y = -s*PI/2; g.add(pl); return m; });
  // rain coming in through the windows and falling up, and a little in the aisle
  const rainW = [-1, 1].map(s => { const r = SET.rainKit(g, [1.4, H, 120], true, 520, "#dcc8ff"); r.grp.position.set(s*(W/2 - .7), 0, Z0 - 62); return r; });
  const rainA = SET.rainKit(g, [W - 2.4, H, 34], true, 360, "#cdb8ff"); rainA.grp.position.set(0, 0, -6);
  const L = {};
  L.fill = new THREE.HemisphereLight(0x3a2a5c, 0x0b0812, .34); g.add(L.fill);
  L.win = []; for (let i = 0; i < 8; i++){ const s = i % 2 ? 1 : -1, l = new THREE.PointLight(TK.lin("#b05aff"), 1.9, 13, 1.6); l.position.set(s*(W/2 - .4), 2.6, Z0 - 4 - i*12); g.add(l); L.win.push(l); }
  L.strip = [Z0 - M*1.5, Z0 - M*3.5].map(z => { const l = new THREE.PointLight(TK.lin("#e9e2ff"), .8, 6, 1.8); l.position.set(0, .4, z); g.add(l); return l; });
  return { group: g, W, H, M, Z0, gang, modules, L, strips, rainW, rainA, voidMats, shardMat,
    update(t, dt){ voidMats.forEach((m, i) => { m.map.offset.set(t*(.006 + i*.003)*(i ? 1 : -1), t*.01); });
      rainW.forEach((r, i) => r.tick(t + i*.37)); rainA.tick(t*.9);
      strips.forEach((s, i) => { const f = .55 + .45*sn(t*23 + i*3)*sn(t*7.1 + i) + (sn(t*41 + i*5) > .85 ? -.7 : 0); s.material.color.copy(TK.lin("#e9e2ff")).multiplyScalar(Math.max(.15, 1.4*f)); });
      L.strip.forEach((l, i) => { l.intensity = Math.max(0, .8*(.55 + .45*sn(t*23 + i*3)*sn(t*7.1 + i))); });
      L.win.forEach((l, i) => { l.intensity = 1.9 + .35*sn(t*1.3 + i*1.7); }); } };
};
})();
