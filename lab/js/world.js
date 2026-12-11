/* ============================================================
   AFTERLIGHT SETS + EFFECTS (AW0) — diorama sets cut away like a stage (floor + two walls), and the effects kit.
   Sets: laundromat, Halcyon south garage, school roof, Lantern Crossing, city skyline with the eye-shaped rift.
============================================================ */
const SET = {};
const CHECK = (a, b, s = .5) => (p) => ((Math.floor(p.x/s) + Math.floor(p.z/s)) % 2 ? a : b);
SET.rainKit = (g, box, up = false, n = 220, col = "#aebdd6") => { const drops = [], grp = new THREE.Group(); grp.name = up ? "upward rain" : "rain"; grp.userData.fx = true; g.add(grp);
  for (let i = 0; i < n; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.dropTex(), color: TK.lin(col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.material.toneMapped = false; s.scale.set(.025, .4, 1); s.userData.halo = true; grp.add(s); drops.push(s); }
  return { grp, tick(t){ drops.forEach((d, i) => { const ph = (t*(up ? .45 : 1.6) + i*.0731) % 1, h = box[1]; d.position.set((TK.hash(i, 1, 2) - .5)*box[0], up ? ph*h : h*(1 - ph), (TK.hash(i, 3, 4) - .5)*box[2]); d.material.opacity = sn(ph*PI)*.7; }); } }; };
/* ---- laundromat (Part 6-7): checker floor, washers, CRT on a bracket showing the news, benches, plants ---- */
SET.laundromat = () => { const g = new THREE.Group(), W = 8, D = 6, H = 3.2, p = [];
  p.push([TK.at(TK.blk(W, .08, D, .02), [0, -.04, 0]), CHECK("#e6e1d6", "#2b2b30", .5)]);
  p.push([TK.at(TK.blk(W, H, .14, .02), [0, H/2, -D/2]), (q) => (q.y < 1.1 ? "#7d9a8f" : "#d9d2c2")], [TK.at(TK.blk(.14, H, D, .02), [-W/2, H/2, 0]), (q) => (q.y < 1.1 ? "#7d9a8f" : "#d9d2c2")]);
  p.push([TK.at(TK.blk(W, .05, .16, .1), [0, 1.1, -D/2 + .1]), "#55706a"], [TK.at(TK.blk(.16, .05, D, .1), [-W/2 + .1, 1.1, 0]), "#55706a"]);
  for (let i = 0; i < 4; i++) p.push([TK.at(TK.blk(1.4, .05, .18, .3), [-2.6 + i*1.8, H - .1, -.5]), "#f4f7ff", "e#f4f7ff:1.6"]); // fluorescent tubes
  p.push([TK.at(TK.blk(2.6, .45, .5, .15), [1.5, .45, 1.6]), "#4a6b8a"], [TK.at(TK.blk(2.6, .1, .55, .15), [1.5, .22, 1.6]), "#2b2b30"]); // bench
  p.push([TK.at(TK.blk(1.8, .9, .6, .1), [-3.0, .45, 1.8]), "#cfc8b9"], [TK.at(TK.blk(1.8, .05, .62, .1), [-3.0, .92, 1.8]), "#8a6a48"]); // folding counter
  g.add(TK.model(p, { wear: .04 }));
  for (let i = 0; i < 6; i++){ const w = PROP.washer(i); w.position.set(-3.1 + i*1.0, 0, -D/2 + .55); g.add(w); w.userData.part = "washer"; w.userData.ex = new THREE.Vector3(0, 0, 1); }
  for (let i = 0; i < 4; i++){ const w = PROP.washer(i + 6); w.position.set(-W/2 + .55, 0, -1.6 + i*1.0); w.rotation.y = PI/2; g.add(w); }
  const tv = PROP.crt(); tv.position.set(2.6, 2.15, -D/2 + .5); tv.rotation.x = .12; g.add(tv); tv.userData.part = "CRT news TV"; tv.userData.ex = new THREE.Vector3(0, .5, 1);
  g.add(TK.model([[TK.at(TK.blk(.06, .55, .06, .3), [2.6, 2.6, -D/2 + .25]), "#3a3a3e", "m"], [TK.at(TK.blk(.7, .05, .55, .3), [2.6, 1.9, -D/2 + .4]), "#3a3a3e", "m"]]));
  for (const [x, z] of [[3.6, -2.4], [-3.5, 2.6]]){ const pl = []; pl.push([TK.at(new THREE.CylinderGeometry(.22, .17, .42, 14), [x, .21, z]), "#b5643f"]);
    for (let k = 0; k < 9; k++) pl.push([TK.ellip([x + sn(k*2.4)*.22, .55 + (k % 3)*.15, z + cs(k*2.4)*.22], .16, .28, .1, 8, 6), k % 2 ? "#3f6e46" : "#4f8452"]); g.add(TK.model(pl)); }
  const rain = SET.rainKit(g, [W, H, 1]); rain.grp.position.set(0, 0, D/2 + .6);
  TK.halo(g, [0, H - .3, -.5], "#f4f7ff", 6, .12);
  return { group: g, update(t){ rain.tick(t); } };
};
/* ---- Halcyon south garage (Part 6): roller door, guild plaque, hazard markings, crate stacks, sodium light ---- */
SET.garage = () => { const g = new THREE.Group(), W = 9, D = 7, H = 4.2, p = [];
  p.push([TK.at(TK.blk(W, .08, D, .02), [0, -.04, 0]), (q) => (TK.hash(Math.floor(q.x*2), 0, Math.floor(q.z*2)) > .85 ? "#4a4846" : "#5b5955")]);
  p.push([TK.at(TK.blk(W, H, .2, .02), [0, H/2, -D/2]), (q) => (q.y < .4 ? "#3d3b39" : "#6d6a64")], [TK.at(TK.blk(.2, H, D, .02), [-W/2, H/2, 0]), "#6d6a64"]);
  for (let i = 0; i < 16; i++) p.push([TK.at(TK.blk(4.6, .2, .06, .1), [1.6, .18 + i*.24, -D/2 + .13]), i % 2 ? "#8a8c8e" : "#9a9c9f", "m"]); // roller door slats
  p.push([TK.at(TK.blk(5.0, .3, .3, .1), [1.6, 4.05, -D/2 + .2]), "#3a3a3c", "m"], ...[-1, 1].map(s => [TK.at(TK.blk(.14, 4.0, .2, .1), [1.6 + s*2.45, 2.0, -D/2 + .18]), "#e8c23a"]));
  for (let i = 0; i < 12; i++) p.push([TK.at(TK.blk(.4, .012, .9, .1), [-2.6 + i*.5, .005, 1.0], [0, .6, 0]), i % 2 ? "#e8c23a" : "#1d1d1f"]); // hazard stripes on the floor
  p.push([TK.at(TK.blk(5, .012, .1, .1), [1.6, .006, -1.4]), "#e8c23a"], [TK.at(TK.blk(.1, .012, 4, .1), [-.9, .006, .5]), "#e8c23a"]);
  for (const x of [-2.5, 1, 3.6]) p.push([TK.at(TK.blk(.5, .1, .3, .2), [x, H - .2, 0]), "#2a2a2c", "s"], [TK.at(TK.blk(.3, .06, .2, .3), [x, H - .27, 0]), "#ffb04a", "e#ffb04a:2"]);
  g.add(TK.model(p, { wear: .06 }));
  const pl = PROP.plaque(); pl.position.set(-2.4, 2.4, -D/2 + .14); pl.scale.setScalar(1.6); g.add(pl); pl.userData.part = "guild plaque"; pl.userData.ex = new THREE.Vector3(0, 0, 1);
  const stacks = [[-3.8, -2.6, 3], [-3.8, -1.7, 2], [-2.9, -2.6, 2], [3.7, 2.4, 2], [3.7, 1.5, 1]];
  for (const [x, z, n] of stacks) for (let k = 0; k < n; k++){ const c = PROP.crate(); c.position.set(x + (k % 2)*.04, k*.62, z); c.rotation.y = (k % 2)*.08; c.scale.setScalar(1.25); g.add(c); }
  for (const x of [-2.5, 1, 3.6]) TK.halo(g, [x, H - .4, 0], "#ffb04a", 5, .18);
  return { group: g };
};
/* ---- school roof (Part 2 training): parapet with railing, stair hut, ladder, AC unit, water tank, training target ---- */
SET.roof = () => { const g = new THREE.Group(), W = 12, D = 9, p = [];
  p.push([TK.at(TK.blk(W, .2, D, .02), [0, -.1, 0]), (q) => (Math.abs(q.x % 2) < .03 || Math.abs(q.z % 2) < .03 ? "#7d7b76" : "#a6a39c")]);
  for (const [w, d, x, z] of [[W, .3, 0, -D/2], [W, .3, 0, D/2], [.3, D, -W/2, 0], [.3, D, W/2, 0]]){ p.push([TK.at(TK.blk(w, .5, d, .05), [x, .25, z]), "#b9b5ac"]); p.push([TK.at(TK.blk(w || .05, .05, d || .05, .3), [x, 1.2, z]), "#4f6e62", "m"]); }
  for (let x = -W/2; x <= W/2 + .01; x += 1) for (const z of [-D/2, D/2]) p.push([TK.at(TK.blk(.05, .7, .05, .3), [x, .85, z]), "#4f6e62", "m"]);
  for (let z = -D/2; z <= D/2 + .01; z += 1) for (const x of [-W/2, W/2]) p.push([TK.at(TK.blk(.05, .7, .05, .3), [x, .85, z]), "#4f6e62", "m"]);
  p.push([TK.at(TK.blk(2.6, 2.6, 2.4, .05), [-4.2, 1.3, -2.9]), "#c9c4b8"], [TK.at(TK.blk(2.8, .15, 2.6, .05), [-4.2, 2.65, -2.9]), "#8f8a80"], [TK.at(TK.blk(.95, 2.0, .06, .1), [-4.2, 1.0, -1.67]), "#5b7d8f"], [TK.at(TK.blk(.06, .06, .1, .3), [-3.85, 1.0, -1.62]), "#c9a54a", "m"]); // stair hut
  for (let i = 0; i < 9; i++) p.push([TK.at(TK.blk(.5, .04, .04, .3), [-2.85, .3 + i*.3, -3.0]), "#5a5a5e", "m"]); p.push(...[-1, 1].map(s => [TK.at(TK.blk(.05, 2.8, .05, .3), [-2.85 + s*.25, 1.4, -3.0]), "#5a5a5e", "m"])); // ladder
  p.push([TK.at(TK.blk(1.6, 1.0, 1.0, .1), [4, .5, -3]), "#d7d3cb"], [TK.at(new THREE.CylinderGeometry(.38, .38, .05, 24), [4.35, .5, -2.48], [PI/2, 0, 0]), "#3a3a3c", "m"]); // AC unit
  p.push([TK.at(new THREE.CylinderGeometry(1.0, 1.0, 1.6, 24), [-4.2, 3.6, -2.9]), "#4f7fa6"], [TK.at(new THREE.CylinderGeometry(1.05, 1.05, .1, 24), [-4.2, 4.4, -2.9]), "#3e6788"]); // water tank
  g.add(TK.model(p, { wear: .05 }));
  const fan = TK.model([[TK.at(TK.blk(.65, .02, .1, .5), [0, 0, 0]), "#8a8a8e", "m"], [TK.at(TK.blk(.1, .02, .65, .5), [0, 0, 0]), "#8a8a8e", "m"]]); fan.position.set(4.35, .5, -2.46); fan.rotation.x = PI/2; g.add(fan);
  const tg = PROP.target(); tg.position.set(2.8, 0, 1.4); tg.rotation.y = -.5; g.add(tg); tg.userData.part = "training target"; tg.userData.ex = new THREE.Vector3(1, 0, 1);
  return { group: g, update(t){ fan.rotation.y = t*6; } };
};
/* ---- Lantern Crossing (Part 1 / news): tracks, crossing signals, barrier arm, platform, lanterns, hydrangeas ---- */
SET.crossing = () => { const g = new THREE.Group(), p = [], LEN = 16;
  p.push([TK.at(TK.blk(LEN, .1, 7, .02), [0, -.05, 0]), (q) => (Math.abs(q.z) < 1.4 ? "#5a524b" : "#3d3a3c"), "", "asphalt"]);
  p.push([TK.at(TK.blk(LEN, .16, 3.2, .05, { taper: .82, taperZ: .8 }), [0, .02, 0]), (q) => ["#6d6862", "#5d5852", "#7a756e", "#55514c"][Math.floor(TK.hash(Math.round(q.x*14), 1, Math.round(q.z*14))*4)], "", "concrete"]); // ballast
  for (let x = -LEN/2 + .3; x < LEN/2; x += .6) p.push([TK.at(TK.blk(.24, .12, 2.4, .08), [x, .1, 0]), "#8a857c", "", "concrete"], [TK.at(TK.blk(.1, .03, .1, .3), [x, .17, .72]), "#3b3735", "m"], [TK.at(TK.blk(.1, .03, .1, .3), [x, .17, -.72]), "#3b3735", "m"]); // sleepers and rail clips
  for (const z of [-.72, .72]) p.push([TK.at(TK.blk(LEN, .03, .14, .2), [0, .175, z]), "#4a4542", "m"], [TK.at(TK.blk(LEN, .1, .03, .2), [0, .23, z]), "#5a5450", "m"], [TK.at(TK.blk(LEN, .04, .07, .3), [0, .29, z]), (q, n) => (n.y > .7 ? "#c9c6c0" : "#6a625c"), "m"]); // rails: foot, web, polished head
  p.push([TK.at(TK.blk(2.2, .04, 7, .02), [3.5, .01, 0]), (q) => (Math.floor((q.z + 10)*1.2) % 2 ? "#e9e2cf" : "#3d3a3c")]); // road crossing paint
  p.push([TK.at(TK.blk(7, .9, 1.9, .03), [-4.2, .45, -2.55]), "#8f8a80", "", "concrete"], [TK.at(TK.blk(7, .02, .18, .1), [-4.2, .91, -1.72]), "#e8c23a"]); // platform with yellow edge
  for (const z of [1.9, -1.9]) { const x = 3.5 + (z > 0 ? 1.4 : -1.4);
    p.push([TK.at(TK.blk(.14, 3.0, .14, .2), [x, 1.5, z]), (q) => (Math.floor(q.y*3) % 2 ? "#1d1d1f" : "#e9e2cf")]);
    p.push([TK.at(TK.blk(1.3, .16, .04, .2), [x, 2.75, z + (z > 0 ? .1 : -.1)], [0, 0, .7]), "#e9e2cf"], [TK.at(TK.blk(1.3, .16, .04, .2), [x, 2.75, z + (z > 0 ? .1 : -.1)], [0, 0, -.7]), "#e9e2cf"]); // crossbuck
    p.push([TK.at(TK.blk(.9, .22, .14, .2), [x, 2.1, z]), "#1d1d1f"]); }
  g.add(TK.model(p, { wear: .05 }));
  const lamps = []; for (const z of [1.9, -1.9]) { const x = 3.5 + (z > 0 ? 1.4 : -1.4); for (const s of [-1, 1]){ const m = new THREE.Mesh(TK.ellip([x + s*.3, 2.1, z + (z > 0 ? .12 : -.12)], .12, .12, .05, 12, 8), TK.glowMat("#ff3b2e", 2.4).clone()); g.add(m); lamps.push({ m, h: TK.halo(g, [x + s*.3, 2.1, z + (z > 0 ? .2 : -.2)], "#ff3b2e", 1.2, .5), s }); } }
  const arm = new THREE.Group(); arm.position.set(5.0, 1.0, 1.9); g.add(arm); arm.userData.part = "barrier arm"; arm.userData.ex = new THREE.Vector3(0, 1, 0);
  arm.add(TK.model([[TK.at(TK.blk(.3, .4, .3, .2), [0, 0, 0]), "#2b2a2a", "s"], [TK.at(TK.blk(.08, .08, 3.6, .3), [0, 0, -1.9]), (q) => (Math.floor(-q.z*2.5) % 2 ? "#d8382a" : "#f2ede0")]]));
  for (let i = 0; i < 5; i++){ const pole = TK.model([[TK.at(TK.blk(.07, 2.4, .07, .3), [0, 1.2, 0]), "#3a2f28"], [TK.at(TK.blk(.5, .05, .05, .3), [.25, 2.35, 0]), "#3a2f28"]]); pole.position.set(-7 + i*1.6, .9, -3.3); g.add(pole);
    const ln = PROP.lantern(true); ln.position.set(-6.5 + i*1.6, 2.6, -3.3); ln.scale.setScalar(1.2); g.add(ln); TK.halo(g, [-6.5 + i*1.6, 3.5, -3.3], "#ffb46a", 1.6, .4); }
  for (let k = 0; k < 7; k++){ const hx = -6 + k*2.1, hz = 3.0, hp = [];
    for (let j = 0; j < 10; j++) hp.push([TK.ellip([hx + sn(j*1.9)*.35, .35 + (j % 3)*.12, hz + cs(j*1.9)*.3], .12, .26, .12, 7, 5), j % 2 ? "#2f5a3a" : "#3a6b45"]);
    for (let j = 0; j < 4; j++) hp.push([TK.ellip([hx + sn(j*2.7)*.25, .62 + (j % 2)*.1, hz + cs(j*2.7)*.22], .2, .17, .2, 10, 7), ["#6f86d6", "#9a7fd8", "#7fa3e0", "#b38ad8"][(j + k) % 4]]);
    g.add(TK.model(hp)); }
  const S = { state: "ringing" };
  return { group: g, states: ["ringing", "quiet"], stateLabels: { ringing: "Signals ringing, barrier down", quiet: "Quiet, barrier up" }, setState(s){ S.state = s; },
    update(t){ const ring = S.state === "ringing", on = Math.floor(t*2.2) % 2;
      lamps.forEach(l => { const lit = ring && (l.s > 0 ? on : 1 - on); l.m.material.color.copy(TK.lin(lit ? "#ff3b2e" : "#3a1512")).multiplyScalar(lit ? 2.4 : 1); l.h.visible = !!lit; });
      arm.rotation.x += ((ring ? 0 : -1.35) - arm.rotation.x)*.08; } };
};
/* ---- city skyline at night with the violet eye-shaped rift (Part 3-4) ---- */
SET.skyline = () => { const g = new THREE.Group();
  const winTex = TK.canvas(128, 256, (x, w, h) => { x.fillStyle = "#16141c"; x.fillRect(0, 0, w, h); for (let r = 0; r < 24; r++) for (let c = 0; c < 8; c++){ const k = TK.hash(r, c, 7); x.fillStyle = k > .62 ? (k > .9 ? "#ffd98a" : "#f3b665") : "#1f1c26"; x.fillRect(4 + c*15.5, 4 + r*10.5, 10, 6); } });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const bm = new THREE.MeshBasicMaterial({ map: winTex, color: 0xb8b0c8 }); bm.userData.screen = true;
  for (let i = 0; i < 26; i++){ const w = 1.6 + TK.hash(i, 1, 1)*2.4, h = 4 + TK.hash(i, 2, 1)*14, d = 1.6 + TK.hash(i, 3, 1)*2, x = -26 + i*2.1 + TK.hash(i, 4, 1), z = -6 - TK.hash(i, 5, 1)*8;
    const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k)*w/3, uv.getY(k)*h/8);
    const m = new THREE.Mesh(geo, bm); m.position.set(x, h/2, z); g.add(m);
    if (i % 5 === 2) g.add(TK.model([[TK.at(TK.blk(.08, 1.4, .08, .3), [x, h + .7, z]), "#2a2730"], [TK.at(TK.blk(.12, .12, .12, .3), [x, h + 1.4, z]), "#ff3b2e", "e#ff3b2e:2"]])); }
  // pagoda: five tiers
  const pg = []; for (let k = 0; k < 5; k++){ const y = k*2.1, s = 4 - k*.55; pg.push([TK.at(TK.blk(s*.7, 1.6, s*.7, .1), [0, y + .8, 0]), "#3b2a2a"], [TK.at(TK.blk(s*1.2, .28, s*1.2, .15, { taper: .55, taperZ: .55 }), [0, y + 1.75, 0]), "#1f1a22"]); }
  pg.push([TK.at(TK.blk(.12, 2.2, .12, .3), [0, 11.6, 0]), "#c9a54a", "m"]); const pag = TK.model(pg); pag.position.set(8, 0, -3); g.add(pag); pag.userData.part = "pagoda"; pag.userData.ex = new THREE.Vector3(0, 0, 3);
  for (let k = 0; k < 5; k++) TK.halo(g, [8, k*2.1 + 1.0, -3 + 1.3], "#ffb46a", 1.4, .35);
  // a string of lanterns across the street
  for (let i = 0; i < 14; i++){ const ln = PROP.lantern(true); const t = i/13; ln.position.set(-12 + t*24, 6 - sn(t*PI)*1.2, 2); ln.scale.setScalar(1.4); g.add(ln); }
  // the rift: an eye-shaped tear of violet light in the sky
  const rift = new THREE.Group(); rift.position.set(-2, 19, -14); g.add(rift); rift.userData.part = "eye-shaped rift"; rift.userData.ex = new THREE.Vector3(0, 3, 0);
  const eye = new THREE.Shape(); eye.moveTo(-6, 0); eye.quadraticCurveTo(0, 3.4, 6, 0); eye.quadraticCurveTo(0, -3.4, -6, 0);
  const outer = new THREE.Mesh(new THREE.ShapeGeometry(eye, 24), TK.glowMat("#b05aff", 1.8).clone()); rift.add(outer);
  const inner = new THREE.Shape(); inner.moveTo(-4.4, 0); inner.quadraticCurveTo(0, 2.2, 4.4, 0); inner.quadraticCurveTo(0, -2.2, -4.4, 0);
  const core = new THREE.Mesh(new THREE.ShapeGeometry(inner, 24), new THREE.MeshBasicMaterial({ color: 0x0b0612 })); core.position.z = .02; rift.add(core);
  const slit = new THREE.Mesh(TK.at(TK.blk(.35, 3.4, .01, .5), [0, 0, .04]), TK.glowMat("#e9c7ff", 2.4)); rift.add(slit);
  const cracks = new THREE.Group(); rift.add(cracks); for (let k = 0; k < 10; k++){ const a = k/10*PI*2, r0 = 5.5 + (k % 3); const pts = [[cs(a)*r0*.9, sn(a)*r0*.45, .01], [cs(a + .1)*(r0 + 1.4), sn(a + .1)*(r0*.45 + 1.0), .01], [cs(a - .05)*(r0 + 2.8), sn(a - .05)*(r0*.45 + 1.8), .01]];
    cracks.add(new THREE.Mesh(TK.strip(pts, .18, .02, { seg: 8, n: 2, taper: .1 }), TK.glowMat("#b05aff", 2.2))); }
  const halo = TK.halo(rift, [0, 0, -.1], "#b05aff", 22, .35);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: TK.lin("#1a1820"), roughness: .9 })); ground.rotation.x = -PI/2; ground.position.z = -5; g.add(ground);
  return { group: g, update(t){ outer.material.color.copy(TK.lin("#b05aff")).multiplyScalar(1.5 + sn(t*1.3)*.4); halo.material.opacity = .3 + sn(t*1.3)*.08; slit.scale.x = 1 + sn(t*.9)*.3; } };
};
/* ---- effects kit ---- */
const FXM = {};
FXM.rift = () => { const g = new THREE.Group(), stages = [];
  const mk = (n, r) => { const s = new THREE.Group(); for (let k = 0; k < n; k++){ const a = k/n*PI*2 + .3; let x = 0, y = 0; const pts = [[0, 0, 0]]; for (let j = 1; j < 5; j++){ x += cs(a + sn(j*k)*.4)*r/4; y += sn(a + sn(j*k)*.4)*r/4; pts.push([x, y, 0]); }
    s.add(new THREE.Mesh(TK.strip(pts, .12*r/2, .02, { seg: 10, n: 2, taper: .05 }), TK.glowMat("#b05aff", 2.2))); } return s; };
  [[3, .8], [6, 1.5], [9, 2.4]].forEach(([n, r]) => { const s = mk(n, r); s.position.y = 1.6; g.add(s); stages.push(s); });
  const eye = new THREE.Shape(); eye.moveTo(-1.2, 0); eye.quadraticCurveTo(0, .7, 1.2, 0); eye.quadraticCurveTo(0, -.7, -1.2, 0);
  const open = new THREE.Mesh(new THREE.ShapeGeometry(eye, 20), TK.glowMat("#d9a8ff", 2.4)); open.position.set(0, 1.6, .02); g.add(open); stages.push(open);
  const halo = TK.halo(g, [0, 1.6, -.05], "#b05aff", 5, .4);
  const S = { state: "hairline" }; const order = ["hairline", "spreading", "web", "open"];
  return { group: g, states: order, stateLabels: { hairline: "1 Hairline crack", spreading: "2 Spreading", web: "3 Web", open: "4 Open eye" }, setState(s){ S.state = s; },
    update(t){ const i = order.indexOf(S.state); stages.forEach((s, k) => s.visible = k <= Math.min(i, 2) || (k === 3 && i === 3)); halo.material.opacity = .2 + i*.1 + sn(t*3)*.05; open.scale.y = i === 3 ? .8 + sn(t*1.5)*.2 : 1; } };
};
FXM.starlight = () => { const g = new THREE.Group(); const spear = FX.spear(2.2, "#cfe6ff"); spear.position.set(0, 1.4, 0); spear.rotation.z = -.35; g.add(spear); spear.userData.part = "STARLIGHT spear"; spear.userData.ex = new THREE.Vector3(0, 1, 0);
  const crystals = new THREE.Group(); g.add(crystals); crystals.userData.part = "impact crystals"; crystals.userData.ex = new THREE.Vector3(0, -.5, 0);
  for (let k = 0; k < 14; k++){ const a = k/14*PI*2, r = .5 + TK.hash(k, 1, 1)*.9, h = .35 + TK.hash(k, 2, 2)*.9;
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(.18, 0), TK.glowMat("#cfe6ff", 1.8)); c.scale.set(.6, h*2.4, .6); c.position.set(cs(a)*r, h*.4, sn(a)*r); c.rotation.set(sn(a)*.5, a, cs(a)*.5); crystals.add(c); }
  const burst = TK.halo(g, [0, .2, 0], "#cfe6ff", 3.5, .5); const star = FX.sprite(FX.starTex(), "#ffffff", 1.6); star.position.set(.7, 2.6, 0); star.userData.halo = true; g.add(star);
  const S = { state: "throw" };
  return { group: g, states: ["throw", "impact", "crystals"], stateLabels: { throw: "Spear in the air", impact: "Impact flash", crystals: "Crystals left behind" }, setState(s){ S.state = s; },
    update(t){ const st = S.state; spear.visible = st !== "crystals"; spear.position.y = st === "throw" ? 1.4 + sn(t*2)*.1 : .6; crystals.visible = st !== "throw"; burst.material.opacity = st === "impact" ? .5 + sn(t*12)*.2 : .15; star.material.rotation = t*.8; star.visible = st === "throw"; } };
};
FXM.debris = () => { const g = new THREE.Group(), bits = [];
  for (let i = 0; i < 40; i++){ const kind = i % 4, mesh = kind === 0 ? new THREE.Mesh(TK.blk(.08, .01, .06, .1), TK.M.glass)
      : kind === 1 ? new THREE.Mesh(TK.ellip([0, 0, 0], .04, .06, .04, 8, 6), TK.glowMat("#8a3cff", 1.6)) : kind === 2 ? FX.sprite(FX.glowTex(), "#ffcf7a", .12) : new THREE.Mesh(TK.blk(.1, .06, .08, .2), new THREE.MeshStandardMaterial({ color: TK.lin("#5b5955"), roughness: .9 }));
    if (kind === 2) mesh.userData.halo = true; g.add(mesh); bits.push({ m: mesh, a: i*2.39, v: 1 + TK.hash(i, 1, 1)*2, k: kind }); }
  g.userData.legend = "glass, violet blood, sparks, rubble";
  return { group: g, update(t){ bits.forEach((b, i) => { const ph = (t*.5 + i*.025) % 1, r = ph*b.v*1.4; b.m.position.set(cs(b.a)*r, .1 + ph*b.v*2.2 - ph*ph*b.v*2.6 + (b.k === 2 ? .3 : 0), sn(b.a)*r); if (b.m.rotation) b.m.rotation.set(t*3 + i, t*2, 0); }); } };
};
FXM.weather = () => { const g = new THREE.Group(); const down = SET.rainKit(g, [6, 5, 6], false, 260), up = SET.rainKit(g, [6, 5, 6], true, 200, "#d9c4ff");
  const ln = PROP.lantern(true); ln.position.set(1.6, 1.4, 0); g.add(ln); const lh = TK.halo(g, [1.6, 1.65, 0], "#ffb46a", 1.6, .4);
  const S = { state: "rain" };
  return { group: g, states: ["rain", "upward", "both"], stateLabels: { rain: "Night rain", upward: "Upward rain (rift)", both: "Both" }, setState(s){ S.state = s; },
    update(t){ down.grp.visible = S.state !== "upward"; up.grp.visible = S.state !== "rain"; down.tick(t); up.tick(t); lh.material.opacity = .3 + (sn(t*17)*sn(t*7.3) > .6 ? -.2 : sn(t*3)*.05); } };
};
