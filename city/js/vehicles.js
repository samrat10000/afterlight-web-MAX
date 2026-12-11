/* ============================================================
   AFTERLIGHT VEHICLES (AV0) — the hatchback in all its states, its cockpit, the train, the rift carriage.
   States change the same model in place: a deform pass for the crush, amber fissures for REDLINE,
   hinged parts (pop-up lights, glovebox, doors) and exploded offsets for the lab.
============================================================ */
const VEH = {};
const RUST = "#9d2f22", RUSTD = "#7e2519", PRIMER = "#e3d6bf";
/* ---- the hatchback: rust-red, cream primer fender, pop-up headlights (sheet 09 + hatchback checkpoints) ---- */
VEH.hatch = (o = {}) => {
  const g = new THREE.Group(), L = 3.85, W = 1.64, deformables = [];
  const part = (name, parts, ex, opt = {}) => { const m = TK.part(g, name, parts, Object.assign({ ex }, opt)); deformables.push(m); return m; };
  // side profiles (z, y) extruded across the car: a boxy 80s hatch, short nose, near-vertical hatch
  const prof = (pts, depth, bev = .03) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); const q = TK.extrude(s, depth, bev, 3); q.rotateY(-PI/2); return q; };
  const hoodY = z => .7 + (1.9 - z)/(1.9 - .62)*.2;
  const bodyP = [[-1.92, .3], [1.86, .3], [1.94, .42], [1.92, .66], [1.9, .7], [.62, .9], [-1.84, .94], [-1.93, .78], [-1.93, .3]];
  const cabP = [[.74, .89], [-.1, 1.34], [-1.45, 1.36], [-1.86, .96], [-1.86, .89]];
  const body = part("body shell", [[prof(bodyP, W - .06, .03), (p, n) => (n.y > .75 ? "#a8362a" : RUST), "p"],
    [TK.at(TK.blk(W - .02, .08, L - .1, .2), [0, .32, 0]), "#3a2a26"]], [0, 0, 0]);
  const cabin = part("cabin", [[prof(cabP, W*.84, .05), (p, n) => (n.y > .8 ? "#a3342a" : RUST), "p"]], [0, 1.1, 0]);
  // the cream primer fender, front left (car's left is +x)
  const fs = new THREE.Shape(); fs.moveTo(1.0, .5); fs.lineTo(1.0, .84); fs.lineTo(1.9, .71); fs.lineTo(1.93, .44); fs.lineTo(1.78, .44); fs.absarc(1.33, .32, .44, 0, PI, false); fs.lineTo(1.0, .5);
  const fen = TK.extrude(fs, .02, .006); fen.rotateY(-PI/2); fen.translate(W/2 + .012, 0, 0);
  const fenTop = TK.at(TK.blk(.34, .012, .85, .3), [W/2 - .2, 0, 1.45]); fenTop.rotateX(.17); fenTop.translate(0, hoodY(1.45) + .045, 0);
  part("primer fender", [[fen, PRIMER], [fenTop, PRIMER]], [1.1, 0, .4]);
  // wheel arches: dark half rings on both sides
  const arch = (sx, z) => { const s = new THREE.Shape(); s.absarc(0, 0, .46, 0, PI, false); s.lineTo(-.39, 0); s.holes.push((() => { const h = new THREE.Path(); h.absarc(0, 0, .39, PI, 0, true); return h; })()); s.lineTo(.46, 0);
    const q = TK.extrude(s, .04, .008); q.rotateY(-PI/2); q.translate(sx*(W/2 + .0), .32, z); return q; };
  part("wheel arches", [arch(1, 1.33), arch(-1, 1.33), arch(1, -1.2), arch(-1, -1.2)].map(q => [q, "#2a1c19", "s"]), [0, 0, 0]);
  // glass: windscreen and hatch along the slopes, side windows inset in the cabin profile
  const glassC = "#1b232c";
  const pane = (p0, p1, w) => { const dz = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dz, dy); const q = TK.blk(w, l*.86, .02, .25);
    q.rotateX(Math.atan2(dz, dy)); const nz = dy/l, ny = -dz/l; q.translate(0, (p0[1] + p1[1])/2 + ny*.07*Math.sign(ny || 1), (p0[0] + p1[0])/2 + nz*.07*Math.sign(ny || 1)); return q; };
  const side = (sx) => { const s = new THREE.Shape(); const pts = [[.6, .97], [-.08, 1.29], [-.5, 1.3], [-.5, .97]], pts2 = [[-.58, .97], [-.58, 1.3], [-1.4, 1.31], [-1.74, 1.0]];
    const mk = (pp) => { const sh = new THREE.Shape(); sh.moveTo(pp[0][0], pp[0][1]); pp.slice(1).forEach(p => sh.lineTo(p[0], p[1])); const q = TK.extrude(sh, .012, .004); q.rotateY(-PI/2); q.translate(sx*(W*.42 + .058), 0, 0); return q; };
    return [mk(pts), mk(pts2)]; };
  const windows = part("windows", [[pane([.74, .89], [-.1, 1.34], W*.76), glassC, "g"], [pane([-1.86, .96], [-1.45, 1.36], W*.72), glassC, "g"], ...side(1).map(q => [q, glassC, "g"]), ...side(-1).map(q => [q, glassC, "g"])], [0, 1.6, 0]);
  VEH.hatchDetails(part, { L, W, hoodY, pane, side, sn, cs });
  const shards = TK.part(g, "broken glass", [...Array(16)].map((_, i) => [TK.at(TK.blk(.08 + (i % 3)*.04, .006, .06 + (i % 4)*.03, .1), [sn(i*7.1)*1.3, .02, cs(i*3.7)*2.1], [0, i, 0]), "#9fb6c4", "s"]), { ex: [0, 0, 0] }); shards.visible = false;
  for (const s of [-1, 1]){ const x = s*(W/2 - .01); // door seams, handles, mirrors, rubbing strip
    part(s > 0 ? "door L" : "door R", [[TK.at(TK.blk(.012, .54, .012, .3), [x + s*.02, .62, .6]), "#3d1611"], [TK.at(TK.blk(.012, .54, .012, .3), [x + s*.02, .62, -.5]), "#3d1611"],
      [TK.at(TK.blk(.02, .035, .15, .4), [x + s*.03, .8, -.32]), "#2a2626", "s"], [TK.at(TK.blk(.02, .05, 3.2, .4), [x + s*.025, .55, .05]), "#2b2a2a", "s"],
      [TK.at(TK.blk(.15, .09, .06, .35), [s*(W/2 + .05), .98, .5]), "#2a2626", "s"]], [s*.5, 0, 0]); }
  const bumpers = part("bumpers", [[TK.at(TK.blk(W*1.02, .17, .16, .35), [0, .37, L/2 + .04]), "#2b2a2a", "s"], [TK.at(TK.blk(W*1.02, .17, .16, .35), [0, .37, -L/2 - .04]), "#2b2a2a", "s"],
    [TK.at(TK.blk(W*.6, .1, .02, .2), [0, .55, L/2 + .02]), "#1c1a1a", "s"], ...[-1, 1].map(s => [TK.at(TK.blk(.16, .06, .03, .3), [s*.62, .4, L/2 + .12]), "#e8a33a", "e#ffb347:1.1"])], [0, 0, 1.2]);
  const plate = TK.decal(TK.label("AL 2104", { w: 256, h: 64, size: 40, col: "#1a1a1a", bg: "#e9e2cf", font: TK.MONO }), .4, .1, { transparent: false }); plate.position.set(0, .56, -L/2 - .045); plate.rotation.y = PI; body.add(plate);
  const tails = part("tail lights", [-1, 1].map(s => [TK.at(TK.blk(.38, .13, .04, .3), [s*.56, .66, -L/2 - .045]), "#c3241c", "e#ff4a3a:1.3"]), [0, 0, -1]);
  // pop-up headlights: pods hinged at their back edge, flush with the hood; the lamp is on the underside and faces forward when up
  const pods = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s*.5, hoodY(1.22) + .035, 1.22); h.rotation.order = "XYZ"; g.add(h); h.name = "headlight hinge"; h.userData.part = s > 0 ? "headlight L" : "headlight R"; h.userData.ex = new THREE.Vector3(s*.4, .6, .4);
    const tilt = new THREE.Group(); tilt.rotation.x = .16; h.add(tilt);
    const pod = TK.model([[TK.at(TK.blk(.44, .11, .34, .25), [0, -.055, .17]), RUST, "p"], [TK.at(TK.blk(.4, .012, .3, .3), [0, .004, .17]), RUSTD, "p"]]); tilt.add(pod);
    tilt.add(TK.model([[TK.at(TK.blk(.38, .012, .26, .25), [0, -.112, .17]), "#1c1a1a", "s"]]));
    const lit = new THREE.Mesh(TK.at(TK.blk(.3, .01, .2, .35), [0, -.12, .17]), TK.glowMat("#fff4dc", 2.4).clone()); tilt.add(lit); h.userData.lit = lit; deformables.push(pod); return h; });
  const beamMat = new THREE.MeshBasicMaterial({ color: TK.lin("#fff2d6"), transparent: true, opacity: .08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); beamMat.toneMapped = false; beamMat.userData.fxOnly = true;
  const beams = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.ConeGeometry(1.1, 9, 24, 1, true), beamMat); b.rotation.x = -PI/2 - .05; b.position.set(s*.5, .95, 1.55 + 4.5); b.visible = false; g.add(b); return b; });
  const wheels = [];
  for (const [sx, sz] of [[1, 1.33], [-1, 1.33], [1, -1.2], [-1, -1.2]]){ const w = new THREE.Group(); w.position.set(sx*(W/2 - .12), .3, sz); g.add(w); w.name = "wheel"; w.userData.part = "wheel"; w.userData.ex = new THREE.Vector3(sx*1.2, 0, 0);
    const parts = VEH.wheelParts(sx);
    w.add(TK.model(parts)); wheels.push(w); deformables.push(w.children[0]); }
  // interior: seats, dash, steering wheel, the fuel gauge (Kagari's energy), glovebox with the ledger
  const inside = TK.part(g, "interior", [[TK.at(TK.blk(.5, .5, .48, .25), [.36, .66, -.35]), "#3a3230"], [TK.at(TK.blk(.5, .5, .48, .25), [-.36, .66, -.35]), "#3a3230"],
    [TK.at(TK.blk(.48, .6, .14, .3), [.36, 1.0, -.6], [.18, 0, 0]), "#433a37"], [TK.at(TK.blk(.48, .6, .14, .3), [-.36, 1.0, -.6], [.18, 0, 0]), "#433a37"], [TK.at(TK.blk(1.3, .45, .52, .25), [0, .66, -1.15]), "#3a3230"],
    [TK.at(TK.blk(W*.9, .24, .4, .2), [0, .92, .5]), "#2b2726"], [TK.at(TK.blk(.4, .12, .05, .3), [-.36, .98, .3]), "#1c1a1a", "s"]], { ex: [0, 2.2, 0] });
  const wheelG = new THREE.Group(); wheelG.position.set(-.36, .98, .18); wheelG.rotation.x = -.5; inside.add(wheelG);
  wheelG.add(TK.model([[new THREE.TorusGeometry(.17, .022, 10, 28), "#1e1c1c", "s"], [TK.at(TK.blk(.3, .03, .03, .4), [0, 0, 0]), "#1e1c1c", "s"], [TK.at(new THREE.CylinderGeometry(.04, .04, .06, 12), [0, 0, -.02], [PI/2, 0, 0]), "#c9a54a", "m"]]));
  const gaugeTex = TK.canvas(256, 256, (x, w, h) => VEH.drawGauge(x, w, h, .62));
  const gauge = TK.decal(gaugeTex, .1, .1, { glow: true }); gauge.position.set(-.36, 1.0, .276); gauge.rotation.x = -.1; inside.add(gauge); g.userData.gauge = gaugeTex;
  const gbH = new THREE.Group(); gbH.position.set(.38, .82, .3); inside.add(gbH);
  gbH.add(TK.model([[TK.at(TK.blk(.4, .16, .03, .3), [0, .08, 0]), "#2b2726"], [TK.at(TK.blk(.08, .02, .02, .4), [0, .13, .02]), "#8d8a84", "m"]]));
  const book = PROP.book({ tag: true }); book.scale.setScalar(.7); book.rotation.set(0, PI/2, 0); book.position.set(.38, .8, .2); inside.add(book); book.visible = false;
  const bookGlow = TK.halo(inside, [.38, .86, .22], C.amber, .7, .0); bookGlow.visible = false;
  // REDLINE fissures: amber cracks over the panels, hidden until the rebuild
  const fis = new THREE.Group(); fis.name = "amber fissures"; g.add(fis); const fMat = TK.glowMat("#f3b665", 2.6).clone(); fMat.userData.fxOnly = true;
  const crack = (pts) => { const m = new THREE.Mesh(TK.strip(pts, .03, .02, { seg: 18, n: 2, taper: .2 }), fMat); fis.add(m); };
  for (const s of [-1, 1]){ let x = s*(W/2 + .012); crack([[x, .5, 1.85], [x, .72, 1.1], [x, .5, .6], [x, .66, .0], [x, .45, -.6], [x, .62, -1.3], [x, .52, -1.75]]);
    crack([[x, .72, .4], [x, .82, .1], [x, .7, -.3]]); crack([[s*(W*.42 + .05), 1.0, .3], [s*(W*.42 + .05), 1.12, -.45], [s*(W*.42 + .05), 1.0, -1.1]]); }
  crack([[-.6, hoodY(1.7) + .03, 1.7], [-.2, hoodY(1.2) + .03, 1.2], [.1, hoodY(.9) + .03, .9], [.5, hoodY(1.3) + .03, 1.3], [.7, hoodY(1.8) + .03, 1.8]]); crack([[-.5, 1.4, -.1], [0, 1.4, -.5], [.45, 1.4, -.9]]); crack([[-.6, .6, -L/2 - .01], [0, .68, -L/2 - .01], [.6, .58, -L/2 - .01]]);
  fis.visible = false; g.userData.fis = fis;
  const sparks = new THREE.Group(); g.add(sparks); sparks.visible = false; const sp = [];
  for (let i = 0; i < 40; i++){ const s = FX.sprite(FX.glowTex(), i % 2 ? "#f3b665" : "#ffe2a8", .08); s.userData.halo = true; sparks.add(s); sp.push(s); }
  const auraR = TK.halo(g, [0, .9, 0], "#f3b665", 6, 0); auraR.visible = false;
  // store the rest pose of every deformable vertex so the crush can be undone
  for (const d of deformables) d.traverse(m => { if (m.isMesh) m.userData.p0 = Float32Array.from(m.geometry.attributes.position.array); });
  const crushV = (v, k) => { // roof caved, driver side punched, nose crumpled, everything a little lumpy
    const dent = Math.exp(-((v.x + .2)**2)/.3 - ((v.z + .1)**2)/1.2)*.42*TK.sm(.8, 1.35, v.y);
    const side = Math.exp(-((v.z - .2)**2)/.5)*.22*TK.sm(.3, .82, Math.abs(v.x))*(v.x < 0 ? 1 : .25)*Math.sign(-v.x);
    const nose = TK.sm(1.3, 1.95, v.z)*.32; const n = (TK.hash(Math.round(v.x*6), Math.round(v.y*6), Math.round(v.z*6)) - .5)*.07;
    return [v.x*(1 - nose*.3) - side*k*0 + (v.x < 0 ? side : side)*k + n*k, v.y - dent*k - nose*.15*k*TK.sm(.5, 1, v.y) + n*k*.6, v.z - nose*k*(v.z - 1.3)*.6 + n*k]; };
  const V = new THREE.Vector3();
  const applyCrush = k => { for (const d of deformables) d.traverse(m => { if (!m.isMesh || !m.userData.p0) return; const p = m.geometry.attributes.position, p0 = m.userData.p0;
    m.updateMatrixWorld(true); const M = m.matrixWorld, Mi = new THREE.Matrix4().copy(M).invert();
    for (let i = 0; i < p.count; i++){ V.set(p0[i*3], p0[i*3 + 1], p0[i*3 + 2]).applyMatrix4(M); const r = k > 0 ? crushV(V, k) : [V.x, V.y, V.z]; V.set(r[0], r[1], r[2]).applyMatrix4(Mi); p.setXYZ(i, V.x, V.y, V.z); }
    p.needsUpdate = true; m.geometry.computeVertexNormals(); }); };
  const S = { state: "normal", lights: false, glove: false, cur: 0, rebuild: 0 };
  const api = { group: g, states: ["normal", "crushed", "repairing", "redline", "lights", "glovebox"],
    stateLabels: { normal: "Rust-red (as found)", crushed: "Crushed wreck", repairing: "Repairing", redline: "REDLINE", lights: "Headlights up (bait)", glovebox: "Glovebox open" },
    setState(s){ if (s === "lights"){ S.lights = !S.lights; return; } if (s === "glovebox"){ S.glove = !S.glove; return; } S.state = s; S.t0 = null;
      if (s === "normal"){ applyCrush(0); S.cur = 0; } if (s === "crushed"){ applyCrush(1); S.cur = 1; } if (s === "redline"){ applyCrush(0); S.cur = 0; S.lights = true; } },
    update(t, dt){ if (S.t0 === null || S.t0 === undefined) S.t0 = t; const k = 1 - Math.exp(-dt*6);
      if (S.state === "repairing"){ const ph = ((t - S.t0)*.25) % 1.3, c = Math.max(0, 1 - ph); applyCrush(c); S.cur = c; }
      const red = S.state === "redline", rep = S.state === "repairing";
      fis.visible = red || (rep && S.cur < .6); fMat.color.copy(TK.lin("#f3b665")).multiplyScalar(red ? 2.2 + sn(t*4)*.6 : 1.6*(1 - S.cur));
      sparks.visible = rep; if (rep) sp.forEach((s, i) => { const ph = (t*1.3 + i/40) % 1, a = i*2.4; s.position.set(cs(a)*(1.2 - ph*.6), .4 + ph*1.4 + sn(i)*.3, sn(a)*2.1*(1 - ph*.3)); s.material.opacity = 1 - ph; });
      auraR.visible = red; auraR.userData.vis0 = red; auraR.material.opacity = red ? .12 + sn(t*2)*.04 : 0;
      shards.visible = S.state === "crushed" || (rep && S.cur > .5); windows.visible = !(S.state === "crushed");
      const up = S.lights && S.state !== "crushed";
      pods.forEach(h => { h.rotation.x += ((up ? -1.05 : 0) - h.rotation.x)*k; h.userData.lit.visible = up; h.userData.lit.material.color.copy(TK.lin(red ? "#f3b665" : "#fff4dc")).multiplyScalar(2.4); });
      beamMat.color.copy(TK.lin(red ? "#f3b665" : "#fff2d6")); beamMat.opacity = red ? .12 : .08; beams.forEach(b => { b.visible = up && h0(pods[0]) < -.9; });
      gbH.rotation.x += ((S.glove ? 1.3 : 0) - gbH.rotation.x)*k; book.visible = S.glove; bookGlow.visible = S.glove; bookGlow.material.opacity = S.glove ? .3 + sn(t*3)*.1 : 0; if (book.userData.tick) book.userData.tick(t, dt);
      const fuel = red ? 1 : S.state === "crushed" ? .05 : rep ? .1 + (1 - S.cur)*.8 : .62; if (Math.abs((S.fuel ?? -1) - fuel) > .01){ S.fuel = fuel; VEH.drawGauge(gaugeTex.userData.canvas.getContext("2d"), 256, 256, fuel); gaugeTex.needsUpdate = true; }
      if (red || S.state === "normal") wheels.forEach(w => w.children[0].rotation.x = 0);
    } };
  const h0 = h => h.rotation.x;
  return api;
};
VEH.drawGauge = (x, w, h, f) => { x.clearRect(0, 0, w, h); x.fillStyle = "#151315"; x.beginPath(); x.arc(w/2, h/2, w*.48, 0, PI*2); x.fill();
  x.strokeStyle = "#3a3432"; x.lineWidth = 6; x.stroke(); const a0 = PI*.8, a1 = PI*2.2;
  for (let i = 0; i <= 8; i++){ const a = a0 + (a1 - a0)*i/8; x.strokeStyle = i < 2 ? "#e0533a" : "#e8dcc6"; x.lineWidth = i % 4 ? 3 : 6; x.beginPath(); x.moveTo(w/2 + cs(a)*w*.36, h/2 + sn(a)*w*.36); x.lineTo(w/2 + cs(a)*w*.43, h/2 + sn(a)*w*.43); x.stroke(); }
  x.fillStyle = "#e8dcc6"; x.font = `700 28px ${TK.FONT}`; x.textAlign = "center"; x.fillText("E", w/2 + cs(a0)*w*.26, h/2 + sn(a0)*w*.26 + 10); x.fillText("F", w/2 + cs(a1)*w*.26, h/2 + sn(a1)*w*.26 + 10);
  const a = a0 + (a1 - a0)*f; x.strokeStyle = f > .95 ? "#f3b665" : "#ff7a3a"; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); x.moveTo(w/2, h/2); x.lineTo(w/2 + cs(a)*w*.38, h/2 + sn(a)*w*.38); x.stroke();
  x.fillStyle = "#c9a54a"; x.beginPath(); x.arc(w/2, h/2, 12, 0, PI*2); x.fill(); x.fillStyle = "#8d877a"; x.font = `600 16px ${TK.FONT}`; x.fillText("FUEL", w/2, h*.72); };

/* ---- the commuter train (sheet 11): blue and silver, lit windows; violet inside the rift; the cab shows LAST TRAIN ---- */
VEH.train = (o = {}) => { const g = new THREE.Group(), L = 20, W = 2.9, H = 3.65, cab = !!o.cab;
  /* a commuter car: ribbed stainless sides with the line's blue band, lit interior seen through real glass, sliding doors,
     roof air-con, a scissor pantograph, bolster bogies with springs and axle boxes, underfloor equipment, gangway bellows or a driving cab */
  const zA = cab ? -L/2 : -L/2, zB = cab ? L/2 - 1.7 : L/2, doorsX = cab ? [-6, -1, 4] : [-7, -2.4, 2.4, 7];
  const yF = .72, yR = 3.38, winY0 = 1.95, winY1 = 2.82, doorY0 = .74, doorY1 = 2.86;
  const winZ = []; for (let z = zA + 1.7; z < zB - 1.2; z += 1.6){ if (doorsX.some(d => Math.abs(d - z) < 1.15)) continue; winZ.push(z); }
  const steel = (p, n) => { if (p.y > 1.56 && p.y < 1.74) return "#2f5fa8"; if (p.y > 2.9 && p.y < 2.98) return "#2f5fa8"; return n.y > .7 ? "#b9bec5" : "#c4c8ce"; };
  const B = [], MET = [], DARK = [], RUB = [];
  // side walls built as panels between the openings, so the windows are real holes
  for (const s of [-1, 1]){ const x = s*(W/2 - .03);
    const zs = [...winZ.map(z => [z - .62, z + .62, "w"]), ...doorsX.map(z => [z - .68, z + .68, "d"])].sort((a, b) => a[0] - b[0]);
    let z0 = zA + .05;
    const wall = (za, zb, y0, y1) => { if (zb - za < .01 || y1 - y0 < .01) return; B.push([TK.at(TK.blk(.06, y1 - y0, zb - za, .05), [x, (y0 + y1)/2, (za + zb)/2]), steel, "m", "metal"]); };
    for (const [a, b, k] of zs){ wall(z0, a, yF, yR); if (k === "w"){ wall(a, b, yF, winY0); wall(a, b, winY1, yR); } else wall(a, b, doorY1, yR); z0 = b; }
    wall(z0, zB - .05, yF, yR);
    // stainless beads along the lower body and the skirt line
    for (let i = 0; i < 5; i++) MET.push([TK.at(TK.blk(.012, .02, zB - zA - .3, .5), [s*(W/2 + .002), .95 + i*.12, (zA + zB)/2]), "#d6d9de", "m", "metal"]);
    MET.push([TK.at(TK.blk(.03, .05, zB - zA - .1, .4), [s*(W/2 + .005), 3.36, (zA + zB)/2]), "#9aa0a7", "m", "metal"]); // rain gutter
    for (const z of winZ){ // rubber surrounds, glass, a lowered top-light
      for (const yy of [winY0, winY1]) RUB.push([TK.at(TK.blk(.05, .04, 1.26, .4), [x + s*.01, yy, z]), "#1b1b1c", "", "rubber"]);
      for (const zz of [z - .62, z + .62]) RUB.push([TK.at(TK.blk(.05, winY1 - winY0, .04, .4), [x + s*.01, (winY0 + winY1)/2, zz]), "#1b1b1c", "", "rubber"]);
      RUB.push([TK.at(TK.blk(.04, .035, 1.2, .4), [x, winY0 + (winY1 - winY0)*.32, z]), "#2a2b2d", "m"]); }
    for (const z of doorsX){ // sliding door leaves with their windows, the door pocket edge, the step
      for (const h of [-1, 1]){ const zc = z + h*.33;
        B.push([TK.at(TK.blk(.05, doorY1 - doorY0 - .3, .62, .1), [x + s*.012, doorY0 + (doorY1 - doorY0 - .3)/2 + .02, zc]), "#c9cdd3", "m", "metal"]);
        B.push([TK.at(TK.blk(.05, doorY1 - 2.15, .62, .1), [x + s*.012, (2.15 + doorY1)/2 + .07, zc]), "#c9cdd3", "m", "metal"]);
        RUB.push([TK.at(TK.blk(.06, .62, .4, .3), [x + s*.014, 1.83, zc]), "#151516", "", "rubber"]); }
      RUB.push([TK.at(TK.blk(.07, doorY1 - doorY0, .05, .5), [x + s*.02, (doorY0 + doorY1)/2, z]), "#141414", "", "rubber"]);
      MET.push([TK.at(TK.blk(.12, .04, 1.4, .3), [x + s*.04, doorY0 - .02, z]), "#8d9298", "m", "metal"]);
      DARK.push([TK.at(TK.blk(.02, .1, .16, .3), [x + s*.04, 3.05, z + .5]), "#2a2b2d", "s"]); } // door lamp housing
  }
  // roof: a gently curved shell, air-con units with grilles, a walkway, cables
  const roof = TK.loft([...Array(9)].map((_, i) => { const z = TK.lerp(zA + .05, zB - .05, i/8); return { c: [0, yR - .02, z], rx: W/2 - .02, rz: .001, n: 2 }; }), 4, {});
  B.push([TK.at(TK.blk(W - .04, .34, zB - zA - .1, .4, {}), [0, yR + .12, (zA + zB)/2]), "#a3a8ae", "m", "metal"]);
  for (let i = 0; i < 3; i++){ const z = TK.lerp(zA + 3.5, zB - 3.5, i/2);
    DARK.push([TK.at(TK.blk(1.9, .34, 2.2, .25), [0, yR + .46, z]), "#b5b9be", "m", "metal"]);
    for (let k = 0; k < 9; k++) DARK.push([TK.at(TK.blk(1.5, .02, .05, .3), [0, yR + .64, z - .9 + k*.22]), "#3a3c40", "m"]);
    for (const s of [-1, 1]) DARK.push([TK.at(new THREE.CylinderGeometry(.22, .22, .03, 20), [s*.5, yR + .64, z], [0, 0, 0]), "#2b2c2f", "m"]); }
  MET.push([TK.at(TK.blk(.3, .03, zB - zA - 2, .4), [.9, yR + .3, (zA + zB)/2]), "#77797e", "m"]);
  DARK.push([TK.tube([[-.9, yR + .32, zA + 2], [-.9, yR + .34, 0], [-.6, yR + .4, 3], [0, yR + .6, 3.2]], () => [.02, .02], 6, { seg: 24 }), "#1c1c1e", "s", "rubber"]);
  // end: gangway bellows and door, or the cab front
  if (!cab){ for (let i = 0; i < 6; i++) RUB.push([TK.at(TK.blk(1.3 - (i % 2)*.06, 2.2 - (i % 2)*.06, .06, .3), [0, 1.85, zB + .03 + i*.055]), "#1a1a1b", "", "rubber"]);
    MET.push([TK.at(TK.blk(1.0, 1.9, .05, .1), [0, 1.75, zA - .03]), "#b9bec5", "m", "metal"]); RUB.push([TK.at(TK.blk(.6, .8, .04, .2), [0, 2.2, zA - .06]), "#2b1d3a", "g"]); }
  else { const zc = zB, nose = [];
    nose.push([TK.at(TK.blk(W, yR - yF, 1.7, .25, { taper: .93, shear: [0, -.08] }), [0, (yF + yR)/2, zc + .85]), "#d9dce0", "m", "metal"]);
    nose.push([TK.at(TK.blk(W*.98, .55, .1, .2), [0, 1.0, zc + 1.66]), "#c62f35", "p"]);
    nose.push([TK.at(TK.blk(W*.94, .4, .3, .2, { taper: .8 }), [0, .55, zc + 1.55]), "#2a2b2d", "s"]); // skirt
    for (let i = 0; i < 4; i++) nose.push([TK.at(TK.blk(W*.8, .03, .05, .3), [0, .45 + i*.08, zc + 1.72]), "#1c1c1e", "s"]);
    nose.push([TK.at(TK.blk(.3, .22, .3, .2), [0, .55, zc + 1.9]), "#3a3b3e", "m"]); // coupler head
    B.push(...nose);
    RUB.push([TK.at(TK.blk(W*.84, 1.0, .03, .2), [0, 2.4, zc + 1.69], [-.1, 0, 0]), "#0f1418", "g"]);
    RUB.push([TK.at(TK.blk(.06, 1.05, .06, .4), [-.28, 2.4, zc + 1.71], [-.1, 0, 0]), "#1b1b1c", "", "rubber"]);
    for (const s of [-1, 1]) RUB.push([TK.at(TK.blk(.8, .012, .02, .3), [s*.65, 1.95, zc + 1.75], [0, 0, s*.5]), "#111", "s", "rubber"]);
    for (const s of [-1, 1]) DARK.push([TK.at(TK.blk(.36, .14, .06, .3), [s*.98, 1.35, zc + 1.69]), "#1d1d1f", "s"]);
  }
  // floor slab and frame
  B.push([TK.at(TK.blk(W - .06, .14, zB - zA, .2), [0, yF + .02, (zA + zB)/2]), "#5b5e63", "m"]);
  g.add(TK.part(g, "car body", [...B, ...MET, ...DARK], { ex: [0, 0, 0] }));
  TK.part(g, "windows", RUB, { ex: [0, .8, 0] });
  // glass panes (real, see-through) in the openings
  const G = []; for (const s of [-1, 1]){ const x = s*(W/2 - .03); for (const z of winZ) G.push([TK.at(TK.blk(.012, winY1 - winY0 - .04, 1.2, .1), [x, (winY0 + winY1)/2, z]), "#fff", "g"]);
    for (const z of doorsX) for (const h of [-1, 1]) G.push([TK.at(TK.blk(.012, .6, .38, .2), [x + s*.012, 1.83, z + h*.33]), "#fff", "g"]); }
  TK.part(g, "glass", G, { ex: [0, 1, 0] });
  // the interior: long bench seats in moquette, stanchions, grab rails with straps, the lit ceiling
  const I = [], zIn0 = zA + .4, zIn1 = zB - .4;
  for (const s of [-1, 1]){ for (const z of winZ){ I.push([TK.at(TK.blk(.5, .14, 1.4, .4), [s*(W/2 - .32), 1.17, z]), "#2c5a8a", "", "knit"], [TK.at(TK.blk(.1, .5, 1.4, .4), [s*(W/2 - .1), 1.5, z], [0, 0, -s*.12]), "#2c5a8a", "", "knit"], [TK.at(TK.blk(.46, .3, 1.36, .2), [s*(W/2 - .32), .97, z]), "#4a4d52", "m"]); }
    I.push([TK.tube([[s*(W/2 - .55), 3.02, zIn0], [s*(W/2 - .55), 3.02, zIn1]], () => [.016, .016], 6, { seg: 2 }), "#c9ccd1", "m"]);
    for (let z = zIn0 + .3; z < zIn1; z += .45) I.push([TK.at(TK.blk(.012, .24, .02, .3), [s*(W/2 - .55), 2.88, z]), "#e9e4d8", "s"], [TK.at(new THREE.TorusGeometry(.055, .012, 6, 14), [s*(W/2 - .55), 2.72, z], [0, PI/2, 0]), "#e9e4d8", "s"]); }
  for (const z of doorsX) for (const s of [-1, 1]) I.push([TK.at(new THREE.CylinderGeometry(.02, .02, 2.2, 8), [s*.45, 1.95, z + .9]), "#c9ccd1", "m"]);
  I.push([TK.at(TK.blk(W - .2, .02, zB - zA - .4, .3), [0, .86, (zA + zB)/2]), "#7d7466", "", "plastic"]);
  for (const s of [-1, 1]) I.push([TK.at(TK.blk(.16, .3, zB - zA - .4, .3), [s*(W/2 - .2), 2.95, (zA + zB)/2]), "#d9d6cf", "", "plastic"]);
  TK.part(g, "interior", I, { ex: [0, 3, 0] });
  const winMats = { lit: TK.glowMat("#ffe9c4", 1.3).clone(), rift: TK.glowMat("#b05aff", 2.0).clone() };
  const lightAcc = new TK.Acc(); for (const s of [-1, 1]) lightAcc.add(TK.at(TK.blk(.14, .03, zB - zA - .8, .3), [s*.55, 3.2, (zA + zB)/2]), "#ffffff", 0);
  for (const s of [-1, 1]) for (const z of winZ) lightAcc.add(TK.at(TK.blk(.02, .55, 1.1, .2), [-s*(W/2 - .2), 2.45, z]), "#ffffff", 0); // the far wall catches the light
  const winMesh = new THREE.Mesh(lightAcc.geometry(false), winMats.lit); const winG = g.getObjectByName("interior"); winG.add(winMesh); winMesh.userData.glowPart = true;
  // bogies: side frames, wheels on axles, axle boxes with springs, bolster, brake units
  const U = [];
  for (const zb of [zA + 2.6, zB - 2.6]){
    U.push([TK.at(TK.blk(2.1, .2, .5, .2), [0, .62, zb]), "#2e2c2b", "m"]);
    for (const s of [-1, 1]){ U.push([TK.at(TK.blk(.14, .3, 2.5, .2, { bend: 0 }), [s*.92, .5, zb]), "#2a2827", "m"]);
      for (const dz of [-.9, .9]){ U.push([TK.at(TK.blk(.22, .26, .3, .25), [s*.92, .43, zb + dz]), "#3a3735", "m"]);
        U.push([TK.tube([...Array(16)].map((_, k) => [s*.92 + Math.cos(k*.9)*.07, .58 + k*.01, zb + dz + Math.sin(k*.9)*.07]), () => [.014, .014], 6, { seg: 60 }), "#5c4a3a", "m"]); } }
    for (const dz of [-.9, .9]){ U.push([TK.at(new THREE.CylinderGeometry(.06, .06, 1.75, 12), [0, .43, zb + dz], [0, 0, PI/2]), "#4a4644", "m"]);
      for (const s of [-1, 1]) U.push([TK.at(new THREE.LatheGeometry([[0, -.06], [.36, -.06], [.43, -.04], [.43, .02], [.46, .04], [.46, .06], [.1, .06], [0, .06]].map(q => new THREE.Vector2(q[0], q[1])), 28), [s*.72, .43, zb + dz], [0, 0, PI/2]), "#6a6560", "m"]); }
    U.push([TK.at(TK.blk(.3, .2, .25, .3), [.55, .72, zb + .2]), "#2a2827", "m"]); }
  for (let i = 0; i < 5; i++){ const z = TK.lerp(zA + 4.6, zB - 4.6, i/4); U.push([TK.at(TK.blk(1.9, .45 + (i % 2)*.12, 1.4 + (i % 3)*.3, .15), [(i % 2 ? .1 : -.1), .44, z]), i % 2 ? "#2a2b2d" : "#3a3b3e", "m"]);
    for (let k = 0; k < 6; k++) U.push([TK.at(TK.blk(1.92, .02, .04, .3), [(i % 2 ? .1 : -.1), .5, z - .5 + k*.2]), "#1c1c1e", "m"]); }
  U.push([TK.at(TK.blk(.35, .3, .6, .3), [0, .9, zA - .1]), "#2a2828", "m"], [TK.at(TK.blk(.35, .3, .6, .3), [0, .9, zB + .2]), "#2a2828", "m"]);
  TK.part(g, "bogies", U, { ex: [0, -1.5, 0] });
  // scissor pantograph: frame on insulators, two arms, a pan head with carbon strips
  const zp = cab ? 1.5 : 3, P = [];
  for (const s of [-1, 1]) for (const z of [-.5, .5]) P.push([TK.at(new THREE.CylinderGeometry(.06, .08, .22, 10), [s*.55, yR + .43, zp + z]), "#c9b9a6", "s", "enamel"]);
  P.push([TK.at(TK.blk(1.3, .06, 1.1, .3), [0, yR + .56, zp]), "#3a3838", "m"]);
  for (const s of [-1, 1]){ P.push([TK.at(TK.blk(.05, .95, .05, .4), [s*.35, yR + .98, zp - .22], [.55, 0, 0]), "#2f2f31", "m"], [TK.at(TK.blk(.05, .95, .05, .4), [s*.35, yR + 1.62, zp - .22], [-.55, 0, 0]), "#2f2f31", "m"]); }
  P.push([TK.at(TK.blk(1.7, .05, .12, .3), [0, yR + 2.05, zp - .2]), "#2f2f31", "m"], [TK.at(TK.blk(1.3, .03, .05, .3), [0, yR + 2.09, zp - .24]), "#141414", "", "rubber"], [TK.at(TK.blk(1.3, .03, .05, .3), [0, yR + 2.09, zp - .16]), "#141414", "", "rubber"]);
  TK.part(g, "pantograph", P, { ex: [0, 1.5, 0] });
  if (cab){ TK.part(g, "cab lights", [-1, 1].map(s => [TK.at(TK.blk(.3, .11, .05, .3), [s*.98, 1.35, zB + 1.73]), "#fff4dc", "e#fff4dc:2.2"]), { ex: [0, 0, 1] });
    const sign = TK.decal(TK.label("LAST TRAIN", { w: 512, h: 96, size: 62, col: "#ffcc6a", bg: "#120c06", font: TK.MONO, spacing: 4 }), 1.5, .28, { glow: true, transparent: false }); sign.position.set(0, 3.12, zB + 1.62); sign.rotation.x = -.1; g.add(sign); g.userData.sign = sign; }
  const S = { state: "normal" };
  return { group: g, states: ["normal", "rift"], stateLabels: { normal: "Lit windows", rift: "Inside the rift (violet)" }, setState(s){ S.state = s; winMesh.material = s === "rift" ? winMats.rift : winMats.lit; },
    update(t){ winMats.lit.color.copy(TK.lin("#ffe9c4")).multiplyScalar(1.2 + (sn(t*13) > .96 ? -.4 : 0)); winMats.rift.color.copy(TK.lin("#b05aff")).multiplyScalar(1.8 + sn(t*2)*.4); } };
};
/* ---- rift carriage module set (sheet 12): 4 x 3 x 2.6 m, inverted seats, broken violet windows, gangway door, light rig, hazard paint, upward rain ---- */
VEH.riftModule = (o = {}) => { const g = new THREE.Group(), L = 4, W = 3, H = 2.6, p = [];
  p.push([TK.at(TK.blk(W, .1, L, .1), [0, .05, 0]), (q) => (Math.sin(q.x*12)*Math.sin(q.z*12) > 0 ? "#3b3a40" : "#34333a")]);
  p.push([TK.at(TK.blk(W, .12, L, .1), [0, H, 0]), "#5a5866"]);
  for (const s of [-1, 1]){ p.push([TK.at(TK.blk(.1, .75, L, .1), [s*W/2, .45, 0]), "#9fa4ab"], [TK.at(TK.blk(.1, .5, L, .1), [s*W/2, 2.35, 0]), "#9fa4ab"]); for (const z of [-1.95, -.2, 1.55]) p.push([TK.at(TK.blk(.1, 1.3, .25, .1), [s*W/2, 1.45, z]), "#8d9298"]); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.push([TK.at(TK.blk(.5, .12, .5, .2), [s*1.15, H - .16, -1.6 + i*.62]), "#3c4f7a"], [TK.at(TK.blk(.5, .45, .1, .2), [s*1.15, H - .4, -1.85 + i*.62]), "#3c4f7a"]); // seats on the ceiling, upside down
  for (const s of [-1, 1]) p.push([TK.at(TK.blk(.06, .06, L, .4), [s*.9, H - .7, 0]), "#c9ccd2", "m"]);
  for (let i = 0; i < 4; i++) p.push([TK.at(TK.blk(.04, .5, .04, .4), [-.9 + (i % 2)*1.8, H - .45, -1.2 + i*.8]), "#c9ccd2", "m"]);
  p.push([TK.at(TK.blk(1.2, 2.1, .12, .1), [0, 1.1, -L/2]), "#8d9298"], [TK.at(TK.blk(.7, .9, .04, .1), [0, 1.5, -L/2 + .07]), "#2b1d3a", "s"]); // gangway door
  for (let i = 0; i < 10; i++) p.push([TK.at(TK.blk(.3, .1, .02, .1), [-1.35 + i*.3, .25, -L/2 + .08], [0, 0, .7]), i % 2 ? "#e8c23a" : "#1d1d1f"]); // hazard paint
  g.add(TK.model(p));
  const wins = []; for (const s of [-1, 1]) for (const z of [-1.07, .67]){ const w = new THREE.Mesh(TK.at(TK.blk(.04, 1.1, 1.4, .1), [s*W/2, 1.45, z]), TK.glowMat("#b05aff", 1.8).clone()); g.add(w); wins.push(w);
    for (let k = 0; k < 5; k++) g.add(TK.model([[TK.at(TK.blk(.02, .3 + (k % 2)*.2, .03, .1), [s*(W/2 - .03), 1.25 + sn(k*2)*.3, z + cs(k*3)*.5], [k, 0, .5 + k]), "#e0c8ff", "g"]])); }
  const rig = TK.model([[TK.at(TK.blk(.12, .06, L*.9, .3), [0, H - .08, 0]), "#2a2a2e", "s"], [TK.at(TK.blk(.08, .02, L*.86, .3), [0, H - .12, 0]), "#e9e2ff", "e#e9e2ff:1.6"]]); g.add(rig);
  const rain = new THREE.Group(); g.add(rain); const drops = []; for (let i = 0; i < 80; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.dropTex(), color: TK.lin("#d9c4ff"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.material.toneMapped = false; s.scale.set(.03, .35, 1); s.userData.halo = true; rain.add(s); drops.push(s); }
  TK.halo(g, [0, 1.4, 0], "#b05aff", 5, .14);
  return { group: g, update(t){ drops.forEach((d, i) => { const ph = (t*.6 + i*.137) % 1; d.position.set(sn(i*12.9)*1.3, .1 + ph*2.4, cs(i*7.3)*1.8); d.material.opacity = sn(ph*PI)*.8; }); wins.forEach((w, i) => w.material.color.copy(TK.lin("#b05aff")).multiplyScalar(1.6 + sn(t*3 + i)*.4)); } };
};

/* ---- real-car detail for the hatch (AR0): tyres with tread and sidewall, steel wheels, brakes, glass surrounds, wipers, aerial, exhaust,
   grille, mirrors, fuel flap, front plate, seams. Called from VEH.hatch with its part() so the pieces explode and crush with the body. ---- */
VEH.wheelParts = (sx) => {
  const R = .3, Wd = .19, prof = [];
  // tyre cross-section (radius, x): bead, sidewall bulge, rounded shoulder, flat tread
  const sec = [[.19, -.085], [.215, -.095], [.25, -.1], [.28, -.097], [.293, -.088], [.3, -.07], [.3, .07], [.293, .088], [.28, .097], [.25, .1], [.215, .095], [.19, .085]];
  for (const q of sec) prof.push(new THREE.Vector2(q[0], q[1]));
  const tyre = new THREE.LatheGeometry(prof, 56); tyre.rotateZ(PI/2); // lathe around y -> around x
  const tread = (p, n) => { const r = Math.hypot(p.y, p.z), a = Math.atan2(p.y, p.z);
    if (r > .292){ const g1 = Math.abs(p.x) < .012 || Math.abs(Math.abs(p.x) - .045) < .007; const blk = Math.sin(a*36 + (p.x > 0 ? 0 : 1.5)) > .55; return g1 || blk ? "#121111" : "#1f1d1c"; }
    if (r > .24 && Math.abs(p.x) > .09) return Math.sin(a*3) > .97 && r < .27 ? "#3a3734" : "#242221"; // sidewall, a moulded mark
    return "#1c1b1a"; };
  const parts = [[tyre, tread, undefined, "rubber"]];
  // steel wheel: dished disc, rim lip, eight cooling slots, hub cap, five lug nuts
  const disc = new THREE.LatheGeometry([[0, .07], [.06, .07], [.1, .05], [.15, .05], [.185, .07], [.19, .09], [.19, .095]].map(q => new THREE.Vector2(q[0], q[1])), 40); disc.rotateZ(-PI/2*sx);
  const lip = new THREE.TorusGeometry(.19, .008, 6, 40); lip.rotateY(PI/2); lip.translate(sx*.09, 0, 0);
  parts.push([disc, (p) => { const a = Math.atan2(p.y, p.z), r = Math.hypot(p.y, p.z); return r > .11 && r < .15 && Math.cos(a*8) > .6 ? "#1a1918" : "#8f8a82"; }, "m"], [lip, "#a39e95", "m"]);
  parts.push([TK.at(new THREE.CylinderGeometry(.055, .06, .03, 20), [sx*.085, 0, 0], [0, 0, PI/2]), "#b8b3aa", "m"]);
  for (let i = 0; i < 5; i++){ const a = i/5*PI*2; parts.push([TK.at(new THREE.CylinderGeometry(.011, .011, .02, 6), [sx*.078, sn(a)*.075, cs(a)*.075], [0, 0, PI/2]), "#6f6a62", "m"]); }
  // brake disc and caliper behind the wheel
  parts.push([TK.at(new THREE.CylinderGeometry(.15, .15, .018, 32), [-sx*.03, 0, 0], [0, 0, PI/2]), "#6c6660", "m"], [TK.at(TK.blk(.05, .09, .07, .3), [-sx*.03, .1, -.08], [.6, 0, 0]), "#3b3632", "m"]);
  return parts;
};
VEH.hatchDetails = (part, o) => {
  const { L, W, hoodY, sn, cs } = o, P = [];
  const blk = (w, h, d, pos, rot, col, fin, surf) => P.push([TK.at(TK.blk(w, h, d, .3), pos, rot), col, fin, surf]);
  // black rubber window surrounds on the windscreen and hatch glass
  const frame = (p0, p1, w) => { const dz = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dz, dy), ang = Math.atan2(dz, dy), nz = dy/l, ny = -dz/l, cy = (p0[1] + p1[1])/2 + ny*.075*Math.sign(ny || 1), cz = (p0[0] + p1[0])/2 + nz*.075*Math.sign(ny || 1);
    for (const s of [-1, 1]) blk(.035, l*.9, .03, [s*w/2, cy, cz], [ang, 0, 0], "#141313", "", "rubber");
    for (const e of [-1, 1]) blk(w + .03, .035, .03, [0, cy + Math.cos(ang)*e*l*.44, cz + Math.sin(ang)*e*l*.44], [ang, 0, 0], "#141313", "", "rubber"); };
  frame([.74, .89], [-.1, 1.34], W*.76); frame([-1.86, .96], [-1.45, 1.36], W*.72);
  // wipers: parked along the bottom of the windscreen, one on the hatch
  for (const x of [-.32, .28]){ blk(.62, .014, .02, [x, .93, .66], [-.55, 0, -.06], "#151414", "s", "rubber"); blk(.02, .03, .05, [x - .28, .925, .69], [0, 0, 0], "#1d1c1c", "s"); }
  blk(.5, .014, .02, [0, 1.0, -1.83], [.3, 0, .08], "#151414", "s", "rubber");
  // roof aerial, drip rails along the roof edge
  P.push([TK.at(new THREE.CylinderGeometry(.003, .005, .75, 5), [.55, 1.62, -.9], [-.5, 0, 0]), "#2a2828", "m"]);
  blk(.05, .03, .08, [.55, 1.36, -.75], [0, 0, 0], "#1c1a1a", "s");
  for (const s of [-1, 1]) P.push([TK.strip([[s*W*.42, 1.33, .02], [s*W*.42, 1.37, -.5], [s*W*.42, 1.37, -1.3], [s*W*.42, 1.33, -1.5]], .02, .015, { seg: 10 }), "#a3342a", "p"]);
  // exhaust tip under the rear bumper, a little soot
  P.push([TK.at(new THREE.CylinderGeometry(.032, .028, .22, 14, 1, true), [-.48, .24, -L/2 - .02], [PI/2, 0, 0]), (p) => (p.z < -L/2 - .1 ? "#1a1716" : "#7b746c"), "m"]);
  // grille slats between the bumper and the hood edge, the badge, the front plate
  for (let i = 0; i < 4; i++) blk(W*.5, .018, .02, [0, .6 + i*.03, L/2 + .015], [0, 0, 0], "#161515", "s");
  blk(.09, .05, .012, [0, .66, L/2 + .03], [0, 0, 0], "#bdb7ad", "m");
  // door mirror glass, fuel flap on the right rear quarter, panel seams on the hood and hatch
  for (const s of [-1, 1]) P.push([TK.at(TK.blk(.012, .07, .045, .3), [s*(W/2 + .085), .98, .53]), "#8fa3b3", "m"]);
  P.push([TK.at(new THREE.CylinderGeometry(.06, .06, .01, 18), [-(W/2 + .006), .74, -1.25], [0, 0, PI/2]), "#8f2c22", "p"]);
  blk(W*.86, .006, .008, [0, hoodY(1.86) + .012, 1.86], [0, 0, 0], "#2b1210", "", "paint");
  for (const s of [-1, 1]) blk(.006, .006, 1.05, [s*W*.43, hoodY(1.35) + .02, 1.33], [-.155, 0, 0], "#2b1210", "", "paint");
  blk(W*.8, .006, .008, [0, .58, -L/2 - .06], [0, 0, 0], "#2b1210", "", "paint");
  // a front plate and a lamp over the rear plate
  const fp = TK.decal(TK.label("AL 2104", { w: 256, h: 64, size: 40, col: "#1a1a1a", bg: "#e9e2cf", font: TK.MONO }), .36, .09, { transparent: false });
  const det = part("trim and details", P, [0, .4, 0]); fp.position.set(0, .4, L/2 + .125); det.add(fp);
  return det;
};
