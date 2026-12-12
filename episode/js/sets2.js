/* ============================================================
   EPISODE 1 SETS, PART 2: the Halcyon garage (from PLAN_garage and the 02-garage continuity sheet) and the four world-cut
   inserts (schoolyard, Bureau kiosk, live raid chart, pay slip). Units are metres. The garage sits at the world origin
   with its floor from x 0 to 11 and z 0 to -8 (plan x = world x, the plan's top edge = z -8). The inserts are small sets of
   their own that the part places far away and shows one at a time.
============================================================ */
/* a canvas texture that can be redrawn: draw(k) repaints it for a progress k */
EP.dynTex = (w, h, paint) => { const tex = TK.canvas(w, h, () => {}), c = tex.userData.canvas || tex.image, x = c.getContext("2d"); let last = null;
  return { tex, draw(k){ const key = Math.round(k*240); if (key === last) return; last = key; x.clearRect(0, 0, w, h); paint(x, w, h, k); tex.needsUpdate = true; } }; };

/* the Halcyon winged sun, gold on a clear ground (painted on the north wall and on the crates' stencil) */
EP.emblemTex = () => TK.canvas(1024, 512, (x, w, h) => { x.clearRect(0, 0, w, h); const cx = w/2, cy = h*.5, gold = "#d8b14e", dk = "#9b7428";
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++){ const y = cy - 70 + i*44, len = 330 - i*62; x.fillStyle = i % 2 ? dk : gold;
    x.beginPath(); x.moveTo(cx + s*120, y); x.lineTo(cx + s*(120 + len), y - 10); x.lineTo(cx + s*(110 + len*.92), y + 26); x.lineTo(cx + s*112, y + 30); x.closePath(); x.fill(); }
  x.fillStyle = gold; x.beginPath(); x.moveTo(cx - 118, cy - 120); x.lineTo(cx + 118, cy - 120); x.lineTo(cx + 104, cy + 40); x.quadraticCurveTo(cx, cy + 190, cx - 104, cy + 40); x.closePath(); x.fill();
  x.fillStyle = "#3a2c14"; x.beginPath(); x.moveTo(cx - 92, cy - 98); x.lineTo(cx + 92, cy - 98); x.lineTo(cx + 81, cy + 34); x.quadraticCurveTo(cx, cy + 156, cx - 81, cy + 34); x.closePath(); x.fill();
  x.save(); x.beginPath(); x.rect(cx - 95, cy - 100, 190, 96); x.clip(); x.fillStyle = gold; for (let i = 0; i < 9; i++){ const a = Math.PI*(.08 + i*.105); x.beginPath(); x.moveTo(cx, cy - 4); x.lineTo(cx + Math.cos(a)*140, cy - 4 - Math.sin(a)*140); x.lineTo(cx + Math.cos(a + .05)*140, cy - 4 - Math.sin(a + .05)*140); x.closePath(); x.fill(); }
  x.beginPath(); x.arc(cx, cy - 4, 42, Math.PI, 0); x.fill(); x.restore(); x.fillStyle = gold; x.fillRect(cx - 92, cy - 6, 184, 10); });

EP.garage = () => { const g = new THREE.Group(); g.name = "halcyon garage"; const W = 11, D = 8, H = 4.4, p = [], sn = Math.sin;
  const R = (a, b, c) => TK.hash(a, b, c);
  /* floor: poured concrete in 1.2 m bays with dark seams, oil stains, a yellow lane line round the car bay and a hazard band at the door */
  p.push([TK.at(TK.blk(W, .08, D, .02), [W/2, -.04, -D/2]), q => { const sx = Math.abs(((q.x % 1.2) + 1.2) % 1.2 - .6) > .585, sz = Math.abs(((-q.z % 1.2) + 1.2) % 1.2 - .6) > .585; if (sx || sz) return "#3a3936";
    const r = R(Math.floor(q.x*1.7), 3, Math.floor(q.z*1.7)); return r > .9 ? "#4b4945" : r < .06 ? "#373532" : "#56544f"; }, "s", "concrete"]);
  for (const [w, d, x, z] of [[5.6, .09, 7.5, -2.6], [5.6, .09, 7.5, -5.6], [.09, 3.0, 4.75, -4.1]]) p.push([TK.at(TK.blk(w, .012, d, .1), [x, .006, z]), "#e3b82f", "s", "enamel"]);
  for (let i = 0; i < 9; i++) p.push([TK.at(TK.blk(.34, .012, .09, .1), [10.55, .007, -2.62 - i*.36], [0, .7, 0]), i % 2 ? "#e3b82f" : "#1a1a1c", "s", "enamel"]);
  p.push([TK.at(TK.blk(.9, .02, .45, .05), [9.6, .01, -1.25]), "#26272a", "m", "metal"]); for (let i = 0; i < 8; i++) p.push([TK.at(TK.blk(.02, .024, .4, .1), [9.2 + i*.11, .014, -1.25]), "#151517", "m", "metal"]); // drain grate
  /* walls: cream block below with the Halcyon yellow band, raw grey concrete above; pilasters every 2.2 m */
  const wall = q => { if (q.y > 1.02 && q.y < 1.26) return q.y > 1.22 || q.y < 1.06 ? "#b98f22" : "#e3b82f"; if (q.y < 1.02) return Math.floor(q.y*4.2) % 2 ? "#d8cfbd" : "#cfc6b2";
    const r = R(Math.floor((q.x - q.z)*1.4), Math.floor(q.y*1.4), 7); return r > .8 ? "#77746e" : r < .15 ? "#625f5a" : "#6d6a64"; };
  p.push([TK.at(TK.blk(W, H, .2, .02), [W/2, H/2, -D - .1]), wall, "", "concrete"], [TK.at(TK.blk(.2, H, D, .02), [-.1, H/2, -D/2]), wall, "", "concrete"], [TK.at(TK.blk(W, H, .2, .02), [W/2, H/2, .1]), wall, "", "concrete"]);
  // east wall with the roller door opening (z -2.5 to -5.7, 3.3 m high)
  p.push([TK.at(TK.blk(.2, H, 2.5, .02), [W + .1, H/2, -1.25]), wall, "", "concrete"], [TK.at(TK.blk(.2, H, 2.3, .02), [W + .1, H/2, -6.85]), wall, "", "concrete"], [TK.at(TK.blk(.2, H - 3.3, 3.2, .02), [W + .1, 3.3 + (H - 3.3)/2, -4.1]), "#6d6a64", "", "concrete"]);
  p.push([TK.at(TK.blk(W + .4, .14, D + .4, .02), [W/2, H + .07, -D/2]), "#3c3b39", "", "concrete"]);
  const pil = (x, z, rx) => { p.push([TK.at(TK.blk(rx ? .34 : .5, H, rx ? .5 : .34, .06), [x, H/2, z]), "#56534e", "", "concrete"]); for (const y of [1.14, H - .35]) p.push([TK.at(TK.blk(rx ? .37 : .53, .2, rx ? .53 : .37, .1), [x, y, z]), "#e3b82f", "s", "enamel"]); };
  for (const x of [0.25, 4.6, 6.8, 9.0]) pil(x, -D + .07, false); for (const x of [2.4, 6.8, 9.0]) pil(x, -.07, false); for (const z of [-2.2, -5.0]) pil(.07, z, true);
  for (const z of [-2.35, -5.85]) p.push([TK.at(TK.blk(.4, 3.3, .3, .06), [W - .05, 1.65, z]), "#56534e", "", "concrete"]); // door jambs
  for (const z of [-2.62, -5.58]) for (let i = 0; i < 8; i++) p.push([TK.at(TK.blk(.14, .41, .14, .1), [W - .3, .2 + i*.41, z]), i % 2 ? "#1a1a1c" : "#e3b82f", "s", "enamel"]); // hazard posts beside the door
  /* the roller door: rolled half down, slats from 1.75 m to the housing, a striped bottom rail */
  for (let i = 0; i < 7; i++) p.push([TK.at(TK.blk(.06, .21, 3.2, .1), [W - .02, 1.86 + i*.215, -4.1]), i % 2 ? "#8e9092" : "#9da0a2", "m", "metal"]);
  p.push([TK.at(TK.blk(.09, .1, 3.22, .1), [W - .02, 1.74, -4.1]), "#2a2a2c", "m", "metal"]); for (let i = 0; i < 10; i++) p.push([TK.at(TK.blk(.1, .09, .3, .1), [W - .07, 1.74, -2.65 - i*.32]), i % 2 ? "#1a1a1c" : "#e3b82f", "s", "enamel"]);
  p.push([TK.at(TK.blk(.5, .45, 3.6, .1), [W - .28, 3.55, -4.1]), "#3a3a3d", "m", "metal"]);
  /* ceiling steel: I-beams across, a cable tray, conduits on the walls */
  for (let x = 1.2; x < W; x += 2.2) p.push([TK.at(TK.blk(.16, .3, D, .02), [x, H - .16, -D/2]), "#3e3f43", "m", "metal"], [TK.at(TK.blk(.3, .04, D, .02), [x, H - .32, -D/2]), "#3e3f43", "m", "metal"]);
  p.push([TK.at(TK.blk(W - .4, .06, .4, .1), [W/2, H - .55, -6.6]), "#5b5d60", "m", "metal"]);
  for (const x of [1.6, 5.4, 8.1]) p.push([TK.at(new THREE.CylinderGeometry(.03, .03, H, 8), [x, H/2, -D + .02]), "#4a4b4f", "m", "metal"]);
  for (const z of [-1.0, -6.4]) p.push([TK.at(new THREE.CylinderGeometry(.03, .03, H, 8), [.02, H/2, z]), "#4a4b4f", "m", "metal"]);
  // electrical panels, a vent, a fire point, the clipboard board, lockers on the north wall east of the emblem
  p.push([TK.at(TK.blk(.55, .75, .16, .05), [5.8, 1.75, -D + .09]), "#7c7f84", "m", "metal"], [TK.at(TK.blk(.08, .08, .02, .3), [5.68, 1.95, -D + .18]), "#e04a2a", "e#e04a2a:1.4"], [TK.at(TK.blk(.08, .08, .02, .3), [5.82, 1.95, -D + .18]), "#4fdc6c", "e#4fdc6c:1.4"]);
  p.push([TK.at(TK.blk(.7, .45, .06, .05), [3.4, 3.4, -D + .04]), "#3b3c40", "m", "metal"]); for (let i = 0; i < 5; i++) p.push([TK.at(TK.blk(.62, .03, .04, .1), [3.4, 3.24 + i*.08, -D + .08]), "#1f2023", "m", "metal"]);
  p.push([TK.at(TK.blk(.32, .5, .2, .1), [.12, 1.4, -6.9]), "#c8332a", "s", "plastic"], [TK.at(TK.blk(.9, 1.2, .04, .05), [.12, 1.75, -3.4], [0, PI/2, 0]), "#8b6a45", "", "wood"]);
  for (let i = 0; i < 6; i++){ const x = 7.15 + i*.5; p.push([TK.at(TK.blk(.48, 1.95, .5, .04), [x, .975, -D + .3]), i % 2 ? "#5f6e7c" : "#677686", "m", "metal"]); for (let k = 0; k < 3; k++) p.push([TK.at(TK.blk(.3, .015, .02, .2), [x, 1.62 + k*.05, -D + .56]), "#2a2f35", "m", "metal"]); p.push([TK.at(TK.blk(.03, .14, .03, .3), [x + .17, 1.05, -D + .56]), "#c9a54a", "m", "metal"]); }
  p.push([TK.at(TK.blk(2.6, .45, .5, .06), [8.1, .225, -6.95]), "#6b5440", "", "wood"]); // bench in front of the lockers
  for (const [x, z] of [[1.2, -1.0], [1.55, -.9], [10.2, -6.9]]) p.push([TK.at(new THREE.ConeGeometry(.16, .5, 12), [x, .25, z]), "#e8742a", "s", "plastic"], [TK.at(new THREE.CylinderGeometry(.1, .12, .06, 12), [x, .34, z]), "#efeee8", "s", "plastic"]);
  g.add(TK.model(p, { wear: .08 }));
  /* the emblem on the north wall: the winged sun over two long gold bands */
  const emb = TK.decal(EP.emblemTex(), 3.0, 1.5, { dim: 1 }); emb.position.set(2.35, 2.55, -D + .005); g.add(emb);
  g.add(TK.model([[TK.at(TK.blk(1.3, .09, .02, .2), [.75, 2.25, -D + .01]), "#c9a54a", "m"], [TK.at(TK.blk(1.3, .09, .02, .2), [3.95, 2.25, -D + .01]), "#c9a54a", "m"]]));
  /* lamps: three fluorescent tubes hung under the beams, sodium bulkheads on the walls */
  const tubes = []; for (const [x, z] of [[3.3, -2.8], [3.3, -5.6], [7.7, -4.1]]){ const t = new THREE.Mesh(TK.at(TK.blk(1.5, .05, .12, .3), [x, H - .78, z]), TK.glowMat("#f2f6ff", 1.6).clone()); g.add(t); tubes.push(t);
    g.add(TK.model([[TK.at(TK.blk(1.62, .07, .24, .2), [x, H - .73, z]), "#c9ccce", "s", "metal"], [TK.at(new THREE.CylinderGeometry(.006, .006, .4, 4), [x - .6, H - .52, z]), "#202022", "m"], [TK.at(new THREE.CylinderGeometry(.006, .006, .4, 4), [x + .6, H - .52, z]), "#202022", "m"]])); }
  const bulk = []; for (const [x, z, ry] of [[1.5, -D + .08, 0], [6.0, -D + .08, 0], [.08, -4.0, PI/2], [4.5, -.08, PI]]){ const b = TK.model([[TK.blk(.3, .16, .12, .4), "#2c2c2e", "s"], [TK.at(TK.blk(.22, .1, .04, .4), [0, 0, .06]), "#ffb04a", "e#ffb04a:2.2"]]); b.position.set(x, 3.15, z); b.rotation.y = ry; g.add(b); bulk.push(b); TK.halo(g, [x + sn(ry)*.2, 3.15, z + Math.cos(ry)*.2], "#ffb04a", 1.4, .32); }
  /* crates: the load beside the car (the plan's crate mark, x 4.3 to 5.2), a stack by the emblem, one by the door */
  const crates = []; const crate = (x, y, z, ry = 0, s = 1) => { const c = PROP.crate(); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(s); g.add(c); crates.push(c); return c; };
  const ch = .385; // crate height (PROP.crate is .55 x .385 x .41)
  for (const [x, z] of [[4.47, -3.66], [5.03, -3.66], [4.47, -4.14], [5.03, -4.14]]) crate(x, 0, z, PI/2*0 + (R(x, z, 1) - .5)*.06);
  const load = [crate(4.48, ch, -3.68, .03), crate(5.02, ch, -4.12, -.04), crate(4.47, ch, -4.13, .02)]; // the top layer; the fourth top crate is the one Kagari carries
  for (const [x, z, n] of [[.6, -6.9, 3], [1.18, -6.9, 2], [.6, -6.35, 1], [10.3, -.9, 2]]) for (let k = 0; k < n; k++) crate(x + (k % 2)*.02, k*ch, z, (k % 2)*.05);
  // a pallet under the emblem stack
  g.add(TK.model([[TK.at(TK.blk(1.3, .12, 1.1, .05), [.9, -.0, -6.65]), "#8b6a45", "", "wood"]])); for (const c of crates) if (c.position.x < 2) c.position.y += .12;
  /* outside the door: wet apron, a far wall with lit windows, street lamps, rain */
  const out = new THREE.Group(); out.name = "outside"; g.add(out);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: TK.lin("#0e1117"), roughness: .1, metalness: .3, envMapIntensity: 1.5 })); ground.rotation.x = -PI/2; ground.position.set(W + 15, -.01, -4); out.add(ground);
  const far = TK.model([[TK.at(TK.blk(.4, 7, 30, .02), [W + 14, 3.5, -4]), q => (Math.floor(q.y*1.1) % 3 === 1 && (Math.floor(-q.z*.9) % 4) === 1 ? "#efb766" : "#1b1f28"), "", "concrete"]]); out.add(far);
  for (const z of [-1.0, -7.4]) { out.add(TK.model([[TK.at(new THREE.CylinderGeometry(.05, .06, 4.2, 8), [W + 5, 2.1, z]), "#2b2d31", "m"], [TK.at(TK.blk(.5, .1, .2, .3), [W + 4.8, 4.15, z]), "#2b2d31", "m"], [TK.at(TK.blk(.36, .04, .14, .3), [W + 4.7, 4.09, z]), "#cfe0ff", "e#cfe0ff:3"]])); TK.halo(out, [W + 4.7, 4.0, z], "#a8c4ff", 2.6, .35); }
  const rain = SET.rainKit(out, [9, 5.5, 9], false, 520, "#a9bbdb"); rain.grp.position.set(W + 4.6, 0, -4.1);
  // puddle where the rain blows in under the door
  const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: TK.lin("#141820"), roughness: .03, metalness: .6, envMapIntensity: 2 })); pud.rotation.x = -PI/2; pud.scale.set(1.3, .8, 1); pud.position.set(10.1, .004, -4.0); g.add(pud);
  /* lights */
  const L = {};
  L.tubes = [[3.3, -2.8], [3.3, -5.6], [7.7, -4.1]].map(([x, z], i) => { const l = new THREE.PointLight(TK.lin("#e8eeff"), i === 2 ? 2.1 : 1.8, 7.5, 1.6); l.position.set(x, H - 1.0, z); g.add(l); return l; });
  L.door = new THREE.SpotLight(TK.lin("#7f9ed6"), 9, 18, .6, .7, 1.2); L.door.position.set(W + 3.5, 3.2, -3.6); L.door.target.position.set(5.5, 0, -4.4); g.add(L.door, L.door.target);
  L.door.castShadow = true; L.door.shadow.mapSize.set(1024, 1024); L.door.shadow.bias = -.0008;
  L.key = new THREE.SpotLight(TK.lin("#fff1dc"), 6, 12, .75, .8, 1.3); L.key.position.set(3.0, H - .9, -1.6); L.key.target.position.set(4.6, .8, -4.2); g.add(L.key, L.key.target);
  L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.bias = -.0008;
  L.sodium = new THREE.PointLight(TK.lin("#ffad55"), 1.1, 6, 1.8); L.sodium.position.set(3.5, 3.0, -7.2); g.add(L.sodium);
  L.fill = new THREE.HemisphereLight(0x5a6a8a, 0x1a1712, .34); g.add(L.fill);
  const marks = { crateLoad: load, carAt: new THREE.Vector3(7.4, 0, -4.1), kagari: new THREE.Vector3(3.4, 0, -3.7), team: new THREE.Vector3(5.1, 0, -6.0), door: new THREE.Vector3(W, 0, -4.1), crateH: ch };
  return { group: g, L, marks, tubes, crates, out, emblem: emb, update(t){ rain.tick(t); tubes.forEach((m, i) => { const f = 1 + (i === 1 && sn(t*31) > .985 ? -.4 : 0); m.material.color.setScalar(1.6*f); }); } };
};

/* ---------------- the world cuts (P2_S04): small sets that each fill one short insert ---------------- */
/* a schoolyard in the rain: wet court, a fence, the school's wall of windows; kids in a ring, one makes a small flame in his palm */
EP.schoolyard = () => { const g = new THREE.Group(); g.name = "schoolyard"; const p = [];
  p.push([TK.at(TK.blk(18, .06, 14, .02), [0, -.03, -4]), q => (Math.abs(q.x - 1.5) < .04 || Math.abs(Math.hypot(q.x - 1.5, q.z + 4) - 2.2) < .04 ? "#d9d4c6" : "#3d4148"), "s", "concrete"]);
  p.push([TK.at(TK.blk(18, 7, .3, .02), [0, 3.5, -11]), q => { const wx = ((q.x % 1.6) + 1.6) % 1.6, wy = q.y % 2.3; return wx > .25 && wx < 1.35 && wy > .8 && wy < 2.0 ? (Math.floor(q.x/1.6 + q.y) % 3 ? "#9fb0bf" : "#e4d39a") : (q.y < .7 ? "#6b6258" : "#a49a88"); }, "", "plaster"]);
  for (let x = -8; x <= 8; x += 1.6) p.push([TK.at(new THREE.CylinderGeometry(.03, .03, 2.2, 6), [x, 1.1, -7.4]), "#5c6168", "m"]);
  p.push([TK.at(TK.blk(16, .04, .04, .3), [0, 2.18, -7.4]), "#5c6168", "m"]);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.1), new THREE.MeshStandardMaterial({ color: TK.lin("#7a8088"), metalness: .6, roughness: .5, transparent: true, opacity: .28, depthWrite: false })); mesh.position.set(0, 1.08, -7.4); g.add(mesh); // the chain-link, as a thin veil
  p.push([TK.at(TK.blk(1.6, .45, .4, .05), [-3.2, .225, -2.5]), "#6e5640", "", "wood"]); // a bench
  g.add(TK.model(p, { wear: .05 }));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshBasicMaterial({ color: TK.lin("#8592a3") })); sky.position.set(0, 9, -11.5); g.add(sky);
  const kids = [["varsity", -.7, -3.3, .9], ["striped", .2, -2.6, 3.4], ["varsity", 1.1, -3.6, -1.9], ["striped", -1.3, -4.4, .2]].map(([k, x, z, yaw]) => { const r = CAST.crowd(k); r.group.position.set(x, 0, z); r.group.rotation.y = yaw; g.add(r.group); r.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); return r; });
  const flame = new THREE.Group(); const fl = FX.sprite(FX.glowTex(), "#ffb347", .42); fl.material.opacity = .9; const core = FX.sprite(FX.glowTex(), "#fff2c4", .16); flame.add(fl, core); flame.userData.fx = true; g.add(flame);
  const fLight = new THREE.PointLight(TK.lin("#ff9a3a"), 0, 3.2, 1.7); g.add(fLight);
  const rain = SET.rainKit(g, [12, 7, 10], false, 520, "#c3cdd9"); rain.grp.position.set(0, 0, -4);
  const sun = new THREE.DirectionalLight(TK.lin("#c6d0dc"), 1.1); sun.position.set(-4, 8, 3); sun.target.position.set(0, 0, -4); g.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  const fill = new THREE.HemisphereLight(0x9aa8ba, 0x2a2c30, .65); g.add(fill);
  return { group: g, kids, flame, update(t, k, cam){ rain.tick(t); const hand = new THREE.Vector3(); const a = kids[0]; a.bones.handR.getWorldPosition(hand); flame.position.copy(hand).add(new THREE.Vector3(0, .09, 0));
      const on = TK.sm(.15, .4, k), fk = on*(1 + Math.sin(t*37)*.12 + Math.sin(t*13)*.08); flame.scale.setScalar(Math.max(.001, fk)); flame.visible = on > .01; fLight.position.copy(flame.position); fLight.intensity = 2.2*fk; } };
};

/* a screen on a stand or a wall: a bezel round a glowing canvas, for the kiosk, the raid chart and the phones */
EP.screenBox = (tex, w, h, o = {}) => { const g = new THREE.Group(); g.add(TK.model([[TK.blk(w + .08, h + .08, .06, .15), o.body || "#1d1f24", "s"]]));
  const s = TK.decal(tex, w, h, { glow: true, transparent: false }); s.position.z = .032; s.material.color = new THREE.Color(o.k || 1.25, o.k || 1.25, o.k || 1.25); g.add(s); g.userData.screen = s; return g; };

/* the Bureau kiosk: ASSESSMENT, six rank boxes E D C B A S; a light runs along them and stops on one */
EP.kioskTex = () => EP.dynTex(720, 1280, (x, w, h, k) => { const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0d2238"); bg.addColorStop(1, "#06111d"); x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = "#7fb6e8"; x.font = `600 34px ${TK.FONT}`; x.textAlign = "center"; x.fillText("BUREAU OF RIFT AFFAIRS", w/2, 110); x.fillStyle = "#e9f2fb"; x.font = `700 64px ${TK.FONT}`; x.fillText("ASSESSMENT", w/2, 200);
  x.strokeStyle = "#2d5a86"; x.lineWidth = 3; x.beginPath(); x.moveTo(80, 240); x.lineTo(w - 80, 240); x.stroke();
  const R = ["E", "D", "C", "B", "A", "S"], stop = 2, run = Math.min(1, k/.62), pos = run < 1 ? Math.floor((run*run)*14) % 6 : stop, settled = run >= 1;
  R.forEach((r, i) => { const bx = 70 + (i % 3)*200, by = 330 + Math.floor(i/3)*260, on = i === pos; x.fillStyle = on ? (settled ? "#f3b665" : "#cfe6ff") : "#12324f"; x.fillRect(bx, by, 180, 220);
    x.fillStyle = on ? "#1a1206" : "#5f8fbb"; x.font = `800 150px ${TK.FONT}`; x.fillText(r, bx + 90, by + 168); });
  x.fillStyle = "#9fc4e6"; x.font = `500 34px ${TK.FONT}`; x.fillText(settled ? "RESULT: CLASS C" : "READING…", w/2, 920);
  x.fillStyle = "#5f8fbb"; x.font = `400 28px ${TK.FONT}`; x.fillText("Keep your palm on the plate", w/2, 1010);
  x.strokeStyle = "#3d6c99"; x.lineWidth = 6; x.strokeRect(w/2 - 150, 1060, 300, 160); for (let i = 0; i < 5; i++){ x.beginPath(); x.arc(w/2, 1140, 22 + i*14, 0, Math.PI*2); x.globalAlpha = .4; x.stroke(); x.globalAlpha = 1; } });
EP.kiosk = () => { const g = new THREE.Group(); g.name = "kiosk"; const T = EP.kioskTex(); T.draw(0);
  g.add(TK.model([[TK.at(TK.blk(12, .06, 8, .02), [0, -.03, -2]), "#2c3138", "s", "enamel"], [TK.at(TK.blk(12, 5, .2, .02), [0, 2.5, -4]), q => (q.y > 2.4 && q.y < 2.6 ? "#2d5a86" : "#bfc6cc"), "", "plaster"],
    [TK.at(TK.blk(.8, 1.9, .5, .08), [0, .95, -1.0]), "#d6dbe0", "s", "plastic"], [TK.at(TK.blk(.84, .12, .54, .08), [0, 1.95, -1.0]), "#2d5a86", "s", "plastic"], [TK.at(TK.blk(.4, .04, .3, .2), [0, 1.08, -.7], [-.35, 0, 0]), "#9aa3ab", "m", "metal"]]));
  const scr = EP.screenBox(T.tex, .5, .89, { k: 1.15 }); scr.position.set(0, 1.5, -.74); g.add(scr);
  const l = new THREE.PointLight(TK.lin("#8fc0ff"), 1.6, 3, 1.8); l.position.set(0, 1.5, -.3); g.add(l);
  const ceil = new THREE.PointLight(TK.lin("#f2f6ff"), 1.4, 9, 1.6); ceil.position.set(.8, 3.6, 1); g.add(ceil); g.add(new THREE.HemisphereLight(0x8090a8, 0x202226, .5));
  return { group: g, screen: scr, update(t, k){ T.draw(k); } };
};

/* the live raid chart on a news wall: guild rows by rank, one team's bar climbing up the board */
EP.chartTex = () => EP.dynTex(1080, 1350, (x, w, h, k) => { x.fillStyle = "#0b0d14"; x.fillRect(0, 0, w, h);
  x.fillStyle = "#e0393e"; x.fillRect(0, 0, w, 120); x.fillStyle = "#fff"; x.font = `800 58px ${TK.FONT}`; x.textAlign = "left"; x.fillText("LIVE RAIDS", 48, 82);
  x.font = `600 34px ${TK.FONT}`; x.textAlign = "right"; x.fillText((Math.floor(k*4) % 2 ? "●" : "○") + " ON AIR", w - 48, 78);
  const rows = [["SOLACE", "A", 92], ["IRONVEIL", "A", 84], ["HALCYON", "B", 40 + 46*TK.sm(.1, .85, k)], ["MERIDIAN", "B", 66], ["KESTREL", "C", 51], ["GREYWATER", "C", 38], ["UNASSIGNED", "D", 20]];
  const sorted = rows.slice().sort((a, b) => b[2] - a[2]);
  sorted.forEach(([n, r, v], i) => { const y = 200 + i*150, me = n === "HALCYON"; x.fillStyle = me ? "#2a2410" : "#141826"; x.fillRect(40, y, w - 80, 124);
    x.fillStyle = me ? "#f3b665" : "#cfe6ff"; x.font = `800 66px ${TK.FONT}`; x.textAlign = "left"; x.fillText(r, 70, y + 86);
    x.font = `600 44px ${TK.FONT}`; x.fillStyle = "#e9edf5"; x.fillText(n, 170, y + 62); x.fillStyle = me ? "#f3b665" : "#4a6fa8"; x.fillRect(170, y + 82, (w - 420)*v/100, 18);
    x.fillStyle = "#9aa6bd"; x.font = `500 36px ${TK.FONT}`; x.textAlign = "right"; x.fillText(Math.round(v*13) + " pts", w - 70, y + 62); });
  x.fillStyle = "#e0393e"; x.fillRect(0, h - 90, w, 90); x.fillStyle = "#fff"; x.font = `600 34px ${TK.FONT}`; x.textAlign = "left"; x.fillText("HALCYON CLIMBS AFTER A CLEAN CLASS B CLEAR", 40 - (k*500 % 300), h - 34); });
EP.chartWall = () => { const g = new THREE.Group(); g.name = "raid chart"; const T = EP.chartTex(); T.draw(0);
  g.add(TK.model([[TK.at(TK.blk(10, 6, .2, .02), [0, 2.5, -1.2]), "#14161c", "", "plaster"], [TK.at(TK.blk(10, .06, 6, .02), [0, -.03, 1]), "#101216", "s"]]));
  const scr = EP.screenBox(T.tex, 1.44, 1.8, { k: 1.2, body: "#0c0d10" }); scr.position.set(0, 1.6, -1.05); g.add(scr);
  const side = EP.screenBox(TK.canvas(256, 320, (x, w, h) => { x.fillStyle = "#101a2c"; x.fillRect(0, 0, w, h); x.fillStyle = "#30507e"; for (let i = 0; i < 8; i++) x.fillRect(20, 30 + i*36, 60 + (i*53 % 150), 18); }), .9, 1.12, { k: .8, body: "#0c0d10" });
  side.position.set(-1.55, 1.75, -1.05); g.add(side); const s2 = side.clone(); s2.position.x = 1.55; g.add(s2);
  const l = new THREE.PointLight(TK.lin("#ffe0c0"), 1.5, 4, 1.6); l.position.set(0, 1.6, .2); g.add(l); g.add(new THREE.HemisphereLight(0x40506a, 0x0a0a0c, .3));
  return { group: g, screen: scr, update(t, k){ T.draw(k); } };
};

/* the pay slip on a desk under a lamp: four lines, the fourth one reads DIM */
EP.payslipTex = () => TK.canvas(900, 1200, (x, w, h) => { x.fillStyle = "#f3eee2"; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(120,100,70,.06)"; for (let i = 0; i < 400; i++) x.fillRect((i*137) % w, (i*311) % h, 2, 2);
  x.fillStyle = "#c9a54a"; x.fillRect(60, 60, w - 120, 8); x.fillStyle = "#2a2620"; x.font = `700 46px ${TK.FONT}`; x.textAlign = "left"; x.fillText("HALCYON GUILD", 60, 140);
  x.font = `500 30px ${TK.FONT}`; x.fillStyle = "#6a6052"; x.fillText("Contract pay statement", 60, 186); x.fillText("Name: KAGARI ISHIDA", 60, 260); x.fillText("Role: carrier", 60, 302);
  x.strokeStyle = "#b6ab97"; x.lineWidth = 2; const rows = [["1", "Carry fee, garage to site", "1,200"], ["2", "Night work", "300"], ["3", "Equipment deduction", "-150"], ["4", "Classification", "DIM"]];
  rows.forEach(([n, l, v], i) => { const y = 420 + i*110; x.beginPath(); x.moveTo(60, y + 34); x.lineTo(w - 60, y + 34); x.stroke(); x.fillStyle = "#2a2620"; x.font = `600 34px ${TK.FONT}`; x.fillText(n, 70, y); x.font = `500 34px ${TK.FONT}`; x.fillText(l, 130, y);
    x.textAlign = "right"; x.font = i === 3 ? `800 40px ${TK.FONT}` : `500 34px ${TK.FONT}`; x.fillStyle = i === 3 ? "#9c2a22" : "#2a2620"; x.fillText(v, w - 70, y); x.textAlign = "left"; });
  x.font = `600 34px ${TK.FONT}`; x.fillStyle = "#2a2620"; x.fillText("Net", 130, 900); x.textAlign = "right"; x.fillText("1,350", w - 70, 900); });
EP.payslip = () => { const g = new THREE.Group(); g.name = "pay slip";
  g.add(TK.model([[TK.at(TK.blk(2.4, .06, 1.4, .02), [0, .72, 0]), "#6b4b33", "", "wood"], [TK.at(TK.blk(2.4, .7, .05, .02), [0, .35, -.6]), "#3d2a1d", "", "wood"]]));
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.21, .28), new THREE.MeshStandardMaterial({ map: EP.payslipTex(), roughness: .85 })); paper.rotation.set(-PI/2, 0, .12); paper.position.set(0, .753, 0); g.add(paper);
  const env = TK.model([[TK.at(TK.blk(.24, .004, .14, .2), [.19, .752, -.12], [0, .4, 0]), "#d9cba8"]]); g.add(env); const pen = TK.model([[TK.at(new THREE.CylinderGeometry(.005, .005, .14, 8), [-.16, .757, .08], [0, 0, PI/2 - .5]), "#1f2a44", "s"]]); g.add(pen);
  const lamp = new THREE.SpotLight(TK.lin("#ffd9a0"), 5, 3, .7, .8, 1.5); lamp.position.set(-.35, 1.45, .25); lamp.target.position.set(0, .75, 0); g.add(lamp, lamp.target); lamp.castShadow = true;
  g.add(new THREE.HemisphereLight(0x3a4252, 0x0d0b09, .35));
  return { group: g, paper, line4: () => { paper.updateMatrixWorld(true); return paper.localToWorld(new THREE.Vector3(0, -.035, 0)); } }; // line four sits 62% down the sheet
};

/* the phone alert: RIFT: LAST TRAIN, CLASS B (DECISIONS: a comma, never a dot between the parts) */
EP.alertTex = (big) => TK.canvas(360, 760, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1a0a10"); g.addColorStop(1, "#080609"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = "#e9e1d2"; x.font = `300 64px ${TK.FONT}`; x.textAlign = "center"; x.fillText("11:58", w/2, 120);
  x.fillStyle = "#2a1016"; x.fillRect(18, 210, w - 36, 300); x.fillStyle = "#e0393e"; x.fillRect(18, 210, w - 36, 64);
  x.fillStyle = "#fff"; x.font = `800 30px ${TK.FONT}`; x.fillText("RIFT ALERT", w/2, 254);
  x.fillStyle = "#ffe9e2"; x.font = `800 ${big ? 44 : 40}px ${TK.FONT}`; x.fillText("RIFT:", w/2, 330); x.fillText("LAST TRAIN,", w/2, 384); x.fillStyle = "#f3b665"; x.fillText("CLASS B", w/2, 440);
  x.fillStyle = "#c9b8b0"; x.font = `500 22px ${TK.FONT}`; x.fillText("Halcyon: all teams to the garage", w/2, 486);
  x.fillStyle = "#6a5a58"; x.font = `400 20px ${TK.FONT}`; x.fillText("Slide to open", w/2, h - 60); });
