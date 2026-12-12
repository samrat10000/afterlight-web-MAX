/* ============================================================
   EPISODE 1 · the sets for Parts 3-7 (Claude, 12-12)
   EP.roofDay(): Part 3's school roof on a grey afternoon: SET.roof (parapet, railing, stair hut, tank, AC, the training target),
     the school's walls below it, the city all round in the haze, a sky that can open, the starlight's spear, shaft and crystals,
     rain for later, three students and Director Sugi, and Mina.
============================================================ */
EP.screenTex = (w, h, paint) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; let key = null;
  return { tex, draw(k, ...a){ if (k === key) return; key = k; x.clearRect(0, 0, w, h); paint(x, w, h, k, ...a); tex.needsUpdate = true; } }; };

/* Mina's phone screen: the incoming call (KAGARI), the call declined, the voicemail waiting. state: "lock" | "call" | "declined" | "voicemail" | "off" */
EP.minaPhoneTex = () => EP.screenTex(360, 760, (x, w, h, s) => {
  const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, s === "call" ? "#1c2a3a" : "#151a24"); bg.addColorStop(1, s === "call" ? "#0b1220" : "#090b10"); x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (s === "off"){ x.fillStyle = "#050608"; x.fillRect(0, 0, w, h); return; }
  x.textAlign = "center"; x.fillStyle = "#e9e1d2";
  if (s === "call"){ x.font = `500 22px ${TK.FONT}`; x.fillStyle = "#9fb2c6"; x.fillText("incoming call", w/2, 150);
    x.fillStyle = "#f2ead8"; x.font = `600 58px ${TK.FONT}`; x.fillText("KAGARI", w/2, 220);
    x.fillStyle = "#34465a"; x.beginPath(); x.arc(w/2, 340, 70, 0, Math.PI*2); x.fill(); x.fillStyle = "#d9cbb4"; x.font = `600 64px ${TK.FONT}`; x.fillText("K", w/2, 362);
    for (const [cx, col, lab] of [[w*.27, "#e0393e", "Decline"], [w*.73, "#2fb36a", "Accept"]]){ x.fillStyle = col; x.beginPath(); x.arc(cx, h - 150, 42, 0, Math.PI*2); x.fill(); x.fillStyle = "#cfd6de"; x.font = `400 20px ${TK.FONT}`; x.fillText(lab, cx, h - 84); }
    return; }
  x.font = `300 76px ${TK.FONT}`; x.fillText("4:12", w/2, 150); x.font = `500 18px ${TK.FONT}`; x.fillStyle = "#9aa6b4"; x.fillText("Thursday", w/2, 180);
  if (s === "declined"){ x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(22, 250, w - 44, 92); x.fillStyle = "#e0393e"; x.font = `600 22px ${TK.FONT}`; x.textAlign = "left"; x.fillText("Call declined", 44, 288); x.fillStyle = "#cfd6de"; x.font = `400 20px ${TK.FONT}`; x.fillText("KAGARI", 44, 320); return; }
  if (s === "voicemail"){ x.fillStyle = "rgba(255,255,255,.1)"; x.fillRect(22, 250, w - 44, 118); x.textAlign = "left"; x.fillStyle = "#f2ead8"; x.font = `600 22px ${TK.FONT}`; x.fillText("Voicemail", 44, 288);
    x.fillStyle = "#cfd6de"; x.font = `400 20px ${TK.FONT}`; x.fillText("KAGARI", 44, 320); x.fillStyle = "#8fa0b2"; x.fillText("0:11", 44, 350); x.textAlign = "right"; x.fillText("now", w - 44, 288); } });

/* what the students' phones show: a recording of the roof, the light blown out where the spear hit */
EP.recTex = (seed = 1) => TK.canvas(144, 300, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#8d96a1"); g.addColorStop(.55, "#b9c2cc"); g.addColorStop(.56, "#6e7176"); g.addColorStop(1, "#55585c"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const cx = w*(.5 + (seed % 3 - 1)*.08), cy = h*.52, r = x.createRadialGradient(cx, cy, 0, cx, cy, w*.6); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.2, "rgba(220,236,255,.9)"); r.addColorStop(1, "rgba(160,200,255,0)"); x.fillStyle = r; x.fillRect(0, 0, w, h);
  x.fillStyle = "#ffffff"; x.fillRect(cx - 1.5, 0, 3, cy); x.fillStyle = "#1d1f24"; x.fillRect(w*.28, h*.5, 6, 22); // the beam, and Mina, tiny
  x.fillStyle = "#e0393e"; x.beginPath(); x.arc(18, 20, 6, 0, Math.PI*2); x.fill(); x.fillStyle = "#fff"; x.font = `600 13px ${TK.FONT}`; x.fillText("0:0" + (3 + seed), 30, 25); });

/* a soft vertical gradient for light shafts and streaks: bright in the middle of v, gone at both ends */
EP.shaftTex = () => EP._shaft || (EP._shaft = TK.canvas(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.25, "rgba(255,255,255,.65)"); g.addColorStop(.75, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
EP.addMat = (hex, op = 1, tex) => { const m = new THREE.MeshBasicMaterial({ color: TK.lin(hex), map: tex || null, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.toneMapped = false; return m; };
// a beam of light along a line from a to b: three nested open cylinders, soft along their length (fake volume)
EP.beam = (r0, r1, hex) => { const g = new THREE.Group(); [1, .6, .3].forEach((s, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1*s, r0*s, 1, 24, 1, true), EP.addMat(hex, [.05, .08, .14][i], EP.shaftTex())); m.position.y = .5; g.add(m); });
  return { group: g, set(a, b, op){ const d = b.clone().sub(a), L = d.length(); g.position.copy(b); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().multiplyScalar(-1).normalize()); g.scale.set(1, L, 1);
    g.children.forEach((m, i) => { m.material.opacity = op*[.05, .08, .14][i]; }); g.visible = op > .002; } }; };

EP.roofDay = () => {
  const g = new THREE.Group(); g.name = "school roof"; const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, sn = Math.sin, cs = Math.cos;
  const R = SET.roof(); g.add(R.group);
  // the training target, turned to face across the roof toward Mina's mark
  let target = null; R.group.traverse(o => { if (o.userData && o.userData.part === "training target") target = o; }); target.position.set(3.6, 0, -1.2); target.rotation.y = -PI/2;
  const disc = V(3.6 - .07, 1.45, -1.2);
  // the school below the roof: four storeys of wall with windows, to the street
  const wallTex = TK.canvas(256, 256, (x, w, h) => { x.fillStyle = "#c8c1b3"; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++){ x.fillStyle = "#4d5862"; x.fillRect(14 + c*62, 30 + r*60, 40, 30); x.fillStyle = "#8d98a3"; x.fillRect(14 + c*62, 30 + r*60, 40, 4); } x.fillStyle = "rgba(60,55,50,.18)"; for (let i = 0; i < 40; i++) x.fillRect((i*53) % w, 0, 2, h); });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(3, 4);
  const below = new THREE.Mesh(new THREE.BoxGeometry(12.3, 16, 9.3), new THREE.MeshStandardMaterial({ map: wallTex, roughness: .9 })); below.position.set(0, -8.12, 0); g.add(below);
  // wet patches: standing water in the low spots, darker and smoother than the concrete round them
  const pud = new THREE.MeshStandardMaterial({ color: TK.lin("#3e4248"), roughness: .06, metalness: .1, transparent: true, opacity: .55, depthWrite: false });
  [[-.6, .4, 2.2, 1.1, .3], [2.0, 2.6, 1.6, .8, 1.1], [-2.6, -3.4, 1.2, .9, .2], [4.4, 1.7, 1.0, 1.4, .6], [.9, -3.2, 1.8, .7, 2.0]].forEach(([x0, z0, a, b, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), pud); m.scale.set(a, b, 1); m.rotation.set(-PI/2, 0, r); m.position.set(x0, .004, z0); g.add(m); });
  // the stair hut's door: a dark doorway and a leaf on a hinge, so Director Sugi can come out of it
  const dw = new THREE.Mesh(new THREE.PlaneGeometry(.95, 2.0), new THREE.MeshBasicMaterial({ color: TK.lin("#0b0c0e") })); dw.position.set(-4.2, 1.0, -1.632); g.add(dw);
  const door = new THREE.Group(); door.position.set(-4.675, 0, -1.6); g.add(door);
  door.add(TK.model([[TK.at(TK.blk(.95, 2.0, .05, .1), [.475, 1.0, 0]), "#5b7d8f"], [TK.at(TK.blk(.1, .05, .06, .3), [.82, 1.0, .05]), "#c9a54a", "m"], [TK.at(TK.blk(.6, .4, .01, .3), [.475, 1.55, .03]), "#8fa3ad", "g"]]));
  door.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  // the city all round, in the haze
  const city = EP.cityRing({ seed: 7, r0: 24, r1: 160, base: -16, n: 170 }); g.add(city.group);
  // light: a grey afternoon (as the Part 2 schoolyard), and the starlight
  const L = {};
  L.hemi = new THREE.HemisphereLight(0xa9b4c2, 0x2c2f33, .72); g.add(L.hemi);
  L.sun = new THREE.DirectionalLight(TK.lin("#c8d2de"), 1.0); L.sun.position.set(-6, 10, 5); L.sun.target.position.set(0, 0, 0); g.add(L.sun, L.sun.target);
  L.sun.castShadow = true; L.sun.shadow.mapSize.set(2048, 2048); const sc = L.sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 30; L.sun.shadow.bias = -.0006; L.sun.shadow.radius = 4;
  const holeDir = V(-.2, 1, -.5).normalize(), sky = holeDir.clone().multiplyScalar(60).add(disc);
  L.star = new THREE.SpotLight(TK.lin("#d6e8ff"), 0, 60, .2, .65, 1); L.star.position.copy(disc).addScaledVector(holeDir, 26); L.star.target.position.copy(disc).add(V(-1.4, -1.45, .1)); g.add(L.star, L.star.target);
  L.star.castShadow = true; L.star.shadow.mapSize.set(1024, 1024); L.star.shadow.bias = -.0008;
  L.hit = new THREE.PointLight(TK.lin("#cfe6ff"), 0, 9, 1.6); L.hit.position.copy(disc).add(V(-.35, 0, 0)); g.add(L.hit);
  // the shaft from the open sky, dust in it, the spear and its trail, the burst and the crystals
  const shaft = EP.beam(.9, 9, "#dcebff"); g.add(shaft.group);
  const motes = new THREE.Group(); g.add(motes); for (let i = 0; i < 70; i++){ const s = FX.sprite(FX.glowTex(), "#e8f2ff", .03 + TK.hash(i, 2, 9)*.03); s.material.opacity = 0; motes.add(s); }
  const spear = FX.spear(2.4, "#cfe6ff"); g.add(spear); spear.visible = false;
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(.015, .11, 1, 10, 1, true), EP.addMat("#cfe6ff", .7, EP.shaftTex())); trail.visible = false; g.add(trail);
  const star = FX.sprite(FX.starTex(), "#ffffff", 6); star.userData.halo = true; star.visible = false; g.add(star);
  const burst = FX.sprite(FX.glowTex(), "#cfe6ff", 4); burst.userData.halo = true; burst.position.copy(disc).add(V(-.1, 0, 0)); burst.material.opacity = 0; g.add(burst);
  const crystals = new THREE.Group(); crystals.position.set(disc.x - .35, 0, disc.z); g.add(crystals);
  const cMat = new THREE.MeshBasicMaterial({ color: TK.lin("#cfe6ff").multiplyScalar(1.8) }); cMat.toneMapped = false;
  for (let k = 0; k < 16; k++){ const a = k/16*PI*2 + TK.hash(k, 1, 4)*.3, r = .25 + TK.hash(k, 1, 1)*.6, h = .3 + TK.hash(k, 2, 2)*.8;
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(.16, 0), cMat); c.userData.s = V(.5, h*2.2, .5); c.position.set(cs(a)*r, h*.35, sn(a)*r*.8); c.rotation.set(sn(a)*.55, a, cs(a)*.55); crystals.add(c); }
  const cLight = new THREE.PointLight(TK.lin("#bcd8ff"), 0, 5, 1.8); cLight.position.set(0, .5, 0); crystals.add(cLight);
  // rain, for the end (from 33 s): a big box round Mina and a near curtain the camera carries
  const rain = SET.rainKit(g, [14, 9, 12], false, 900, "#c3cdd9"); rain.grp.position.set(-1, 0, -.5);
  const rainNear = SET.rainKit(g, [3, 3, 3], false, 160, "#d3dbe4");
  const api = { group: g, R, door, target, disc, holeDir, sky, L, shaft, spear, trail, star, burst, crystals, cMat, cLight, rain, rainNear, city, motes, below,
    update(t){ R.update(t); city.update(t); rain.tick(t); rainNear.tick(t*1.1); } };
  return api; };
