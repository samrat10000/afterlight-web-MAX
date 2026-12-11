
/* ---------- the seven guardians (original designs), each charging a dark energy orb ---------- */
function makeOrb(size, hue = "#8a4bff"){
  const g = new THREE.Group(); g.visible = false;
  const core = new THREE.Mesh(GEO.sph, glow("#050309")); core.scale.setScalar(size); g.add(core);
  const shell = new THREE.Mesh(GEO.sph, glow(hue, { transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false })); shell.scale.setScalar(size*1.16); g.add(shell);
  g.add(glowSprite(hue, size*4.2, .9)); g.add(glowSprite("#ff5ad1", size*7, .35));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(size*1.55, size*.07, 8, 48), glow("#d7b8ff", { transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(ring);
  const ring2 = ring.clone(); ring2.scale.setScalar(1.25); g.add(ring2);
  const n = 46, pg = new THREE.BufferGeometry(), pp = new Float32Array(n*3); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const pm = new THREE.PointsMaterial({ size: size*.32, map: DOTTEX, color: lin("#c9a6ff"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); pm.toneMapped = false;
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; g.add(pts);
  g.traverse(o => { o.raycast = () => {}; o.userData.fx = true; });
  return { g, update(t, w){ g.visible = w > .01; if (!g.visible) return; const s = w*(1 + .045*sin(t*8.5)); core.scale.setScalar(size*s); shell.scale.setScalar(size*s*1.16);
      ring.rotation.set(1.2 + .3*sin(t*.7), t*1.6, 0); ring.scale.setScalar(s); ring2.rotation.set(-.9, -t*1.2, .4); ring2.scale.setScalar(s*1.25);
      for (let i = 0; i < n; i++){ const f = (t*.55 + i/n) % 1, a = i*2.39996 + t*1.3, r = size*(1.1 + (1 - f)*3.4); pp[i*3] = cos(a)*r; pp[i*3 + 1] = sin(i*1.7 + t)*r*.5; pp[i*3 + 2] = sin(a)*r; }
      pg.attributes.position.needsUpdate = true; pm.opacity = w; } };
}
const BEASTS = [];
function beast(spot, scale, build){
  const root = grp(scene, [spot.x, 0, spot.z]); root.rotation.y = Math.atan2(VAL.x - spot.x, VAL.z - spot.z);
  const b = { id: spot.id, root, scale, W: { roar: 0, charge: 0 }, act: "idle", chargeT: -1 }; const s = grp(root); s.scale.setScalar(scale); b.s = s;
  build(b, s); root.traverse(o => { if (o.isMesh && !o.userData.ink) o.userData.beast = spot.id; });
  b.orb = makeOrb(b.orbSize || 4); b.mouth.add(b.orb.g); b.orb.g.scale.setScalar(1/scale);
  root.updateMatrixWorld(true); b.box = new THREE.Box3(); root.traverse(o => { if (o.isMesh && !o.userData.fx && !o.userData.ink && !o.isSprite) b.box.expandByObject(o); });
  BEASTS.push(b); return b;
}
const spot = id => BEAST_SPOTS.find(b => b.id === id);
// four sturdy legs helper
function legs(s, hex, hoof, y, xs, zs, r, len){ const out = []; for (const x of xs) for (const z of zs){ const g = grp(s, [x, y, z]); part(g, GH.limb, hex, null, null, [r, len, r], { ink: INK_BIG }); part(g, GEO.cyl, hoof, [0, -len + .6, 0], null, [r*1.1, 1.4, r*1.1], { ink: INK_BIG }); out.push(g); } return out; }

/* Gorai, the Thunder Lion: biggest; storm-cloud mane, crystal horns */
beast(spot("gorai"), 1.35, (b, s) => {
  const F = "#c9a46a", D = "#a07d4b";
  part(s, GEO.sph, F, [0, 17, -4], null, [10, 9.5, 17], { ink: INK_BIG }); part(s, GEO.sph, "#e2c99a", [0, 14, 2], null, [8.5, 7, 11], { ink: INK_BIG });
  b.legs = legs(s, F, "#5d4630", 13, [-6.5, 6.5], [8, -14], 3, 13);
  const tail = grp(s, [0, 20, -20], [-.9, 0, 0]); b.tail = tail; part(tail, GH.limb, D, null, null, [1, 14, 1], { ink: INK_BIG }); part(tail, GEO.sph, "#dfe3ee", [0, -14, 0], null, 3.2, { ink: INK_BIG });
  b.head = grp(s, [0, 24, 11]);
  const mane = [[0, 2, -2, 9], [6, 0, -2, 7], [-6, 0, -2, 7], [4, 6, -3, 6.5], [-4, 6, -3, 6.5], [0, 7.5, -4, 6], [7.5, -4, -1, 6], [-7.5, -4, -1, 6], [0, -6, -1, 6.5], [4, -7, 1, 5], [-4, -7, 1, 5]];
  mane.forEach(([x, y, z, r], i) => part(b.head, GEO.sph, i % 3 ? "#d8dce8" : "#b9bfd0", [x, y, z], null, [r, r*.9, r*.85], { ink: INK_BIG }));
  part(b.head, GEO.sph, F, [0, 0, 4.5], null, [5.4, 5.6, 6], { ink: INK_BIG }); part(b.head, GEO.sph, "#e2c99a", [0, -2.2, 9], null, [3.6, 2.6, 3.4], { ink: INK_BIG });
  part(b.head, GEO.sph, "#3a2a2a", [0, -.4, 11.8], null, [1.4, .9, .8]);
  for (const x of [-2.4, 2.4]){ part(b.head, GEO.sph, "#c9fbff", [x, 1.8, 9], null, [1.15, .75, .6], { glow: true }); part(b.head, GEO.box, "#2b2020", [x, 3.1, 8.9], [0, 0, x > 0 ? -.35 : .35], [2.6, .5, .6]); }
  for (const sx of [1, -1]){ let h = grp(b.head, [sx*3.4, 4.6, 3], [-.9, 0, sx*-.45]); for (let i = 0; i < 3; i++){ part(h, GEO.cone, "#9ff0ff", [0, 2.6, 0], null, [1.5 - i*.4, 5.2, 1.5 - i*.4], { m: { emissive: "#2aa8c8" }, ink: INK_BIG }); h = grp(h, [0, 4.4, 0], [-.35, 0, 0]); } }
  b.jaw = grp(b.head, [0, -3.4, 6]); part(b.jaw, GEO.sph, "#e2c99a", [0, -.4, 2.6], null, [3.1, 1.2, 3.2], { ink: INK_BIG }); part(b.jaw, GEO.sph, "#8a2f3a", [0, .6, 2.4], null, [2.3, .5, 2.6], { ink: false });
  b.mouth = grp(b.head, [0, -3.2, 16]); b.orbSize = 6.5;
  b.tick = (t, W) => { b.tail.rotation.z = .25*sin(t*.8); b.tail.rotation.x = -.9 + .12*sin(t*.6); s.children[0].scale.y = 9.5*(1 + .015*sin(t*1.2)); };
});
/* Kuma, the Moss Bear: sits like a hill, flowers on its back */
beast(spot("bear"), 1.0, (b, s) => {
  const F = "#6b5139";
  part(s, GEO.sph, F, [0, 14, -3], null, [12, 14, 11], { ink: INK_BIG }); part(s, GEO.sph, "#6f9a42", [0, 22, -6], null, [10.5, 6, 9], { ink: INK_BIG });
  srand(12); for (let i = 0; i < 9; i++){ const a = rr(0, TAU); part(s, GEO.sph, pick(["#f4d35e", "#f28fad", "#ffffff"]), [cos(a)*rr(2, 8), 26 + rr(0, 1.5), -6 + sin(a)*rr(2, 6)], null, .8, { ink: false }); }
  part(s, GEO.sph, "#8a6b4e", [0, 10, 6], null, [8, 9, 5], { ink: INK_BIG });
  for (const sx of [1, -1]){ part(s, GEO.sph, F, [sx*10, 3.5, 4], null, [4.5, 3.5, 7], { ink: INK_BIG }); const arm = grp(s, [sx*9, 18, 4], [.2, 0, sx*.25]); part(arm, GH.limb, F, null, null, [3.2, 14, 3.2], { ink: INK_BIG }); }
  b.head = grp(s, [0, 27, 5]);
  part(b.head, GEO.sph, F, [0, 0, 1], null, [6.5, 6, 6], { ink: INK_BIG }); part(b.head, GEO.sph, "#a8875f", [0, -1.8, 6], null, [3.2, 2.6, 3], { ink: INK_BIG }); part(b.head, GEO.sph, "#2a2020", [0, -.6, 8.8], null, [1.1, .8, .7]);
  for (const sx of [1, -1]){ part(b.head, GEO.sph, F, [sx*4.6, 5, -.5], null, [2.2, 2.2, 1.4], { ink: INK_BIG }); part(b.head, GEO.sph, "#b8ff7a", [sx*2.4, 1.4, 6], null, [.8, .6, .5], { glow: true }); }
  part(b.head, GEO.cone, "#6f9a42", [1.5, 5.8, -1], [-.3, 0, -.2], [1.2, 3, 1.2], { ink: INK_BIG });
  b.jaw = grp(b.head, [0, -3.2, 4]); part(b.jaw, GEO.sph, "#a8875f", [0, -.3, 2], null, [2.6, 1, 2.4], { ink: INK_BIG });
  b.mouth = grp(b.head, [0, -3, 11]); b.orbSize = 4.2;
  b.tick = (t) => { s.children[0].scale.y = 14*(1 + .02*sin(t*1.1)); };
});
/* Hiba, the Ember Ram: dark wool, glowing curled horns */
beast(spot("ram"), 1.0, (b, s) => {
  srand(21); for (let i = 0; i < 12; i++) part(s, GEO.sph, i % 3 ? "#5a2a24" : "#7a3524", [rr(-5, 5), 18 + rr(-3, 4), rr(-9, 7)], null, rr(5, 7.5), { ink: INK_BIG });
  b.legs = legs(s, "#2a2222", "#d99a3a", 13.5, [-4, 4], [5, -7], 1.7, 13.5);
  b.head = grp(s, [0, 24, 10]);
  part(b.head, GEO.sph, "#3a2a2a", [0, -1, 4], null, [3.6, 4.2, 6.2], { ink: INK_BIG }); part(b.head, GEO.sph, "#2a1c1c", [0, -3, 8.5], null, [2.4, 2, 2.4], { ink: INK_BIG });
  for (const sx of [1, -1]){ const h = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.35, 10, 28, 4.6), toon("#f0a033", { emissive: "#a8400c" })); h.position.set(sx*3.6, 1.6, 1); h.rotation.set(0, sx*Math.PI/2, .4); h.castShadow = true; ink(h, INK_BIG); b.head.add(h);
    part(b.head, GEO.sph, "#ffb347", [sx*2.3, 1, 7.2], null, [.75, .5, .45], { glow: true }); }
  b.jaw = grp(b.head, [0, -4.4, 6]); part(b.jaw, GEO.sph, "#2a1c1c", [0, -.2, 2.2], null, [1.9, .8, 2.2], { ink: INK_BIG });
  b.mouth = grp(b.head, [0, -4, 11.5]); b.orbSize = 3.8;
  b.tick = () => {};
});
/* Akari, the Lantern Jelly: floats, glows from inside */
beast(spot("jelly"), 1.0, (b, s) => {
  const float = grp(s, [0, 24, 0]); b.float = float;
  const bellM = new THREE.MeshToonMaterial({ color: lin("#9fe7ff"), gradientMap: GRAD, transparent: true, opacity: .72, emissive: lin("#2a6f8f") });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, TAU, 0, 1.75), bellM); bell.scale.set(13, 10, 13); bell.castShadow = true; ink(bell, INK_BIG); float.add(bell);
  part(float, GEO.sph, "#ffd98a", [0, 1.5, 0], null, [6, 5, 6], { glow: true, glowO: { transparent: true, opacity: .85 } }); float.add(glowSprite("#ffcf7a", 30, .5));
  for (const x of [-3.5, 3.5]) part(float, GEO.sph, "#1b2440", [x, 3, 11.4], null, [1.2, 1.6, .6], { ink: false });
  b.tent = []; for (let i = 0; i < 10; i++){ const a = i/10*TAU; let p = grp(float, [cos(a)*8, -1.5, sin(a)*8]); const chain = [];
    for (let k = 0; k < 5; k++){ const g = grp(p, k ? [0, -4, 0] : [0, 0, 0]); part(g, GH.limb, i % 2 ? "#ffa6d1" : "#9fe7ff", null, null, [.7 - k*.1, 4, .7 - k*.1], { ink: INK_MID, m: { emissive: "#3a2a5a" } }); chain.push(g); p = g; } b.tent.push(chain); }
  b.head = grp(float, [0, -2, 0]); b.jaw = grp(b.head); b.mouth = grp(float, [0, -6, 9]); b.orbSize = 4;
  b.tick = (t) => { float.position.y = 24 + 1.6*sin(t*.9); bell.scale.y = 10*(1 + .06*sin(t*1.8)); bell.scale.x = bell.scale.z = 13*(1 - .03*sin(t*1.8));
    b.tent.forEach((c, i) => c.forEach((g, k) => { g.rotation.x = .12*sin(t*1.3 + i + k*.8); g.rotation.z = .1*cos(t*1.1 + i*1.7 + k*.6); })); };
});
/* Fuku, the Ash Owl: perched on a rock, amber eyes */
beast(spot("owl"), 1.0, (b, s) => {
  part(s, GEO.dode, "#7d776f", [0, 5, 0], [.3, .5, 0], [10, 7, 9], { ink: INK_BIG });
  const o = grp(s, [0, 10, 0]);
  part(o, GEO.sph, "#a9a397", [0, 10, 0], null, [8, 11, 8], { ink: INK_BIG }); part(o, GEO.sph, "#ddd6c8", [0, 8, 3.8], null, [6.4, 8, 4.4], { ink: INK_BIG });
  for (const sx of [1, -1]) part(o, GEO.sph, "#7f786c", [sx*7.4, 10, -1], [0, 0, sx*.15], [3, 9, 6.5], { ink: INK_BIG });
  for (const sx of [1, -1]) for (let k = 0; k < 3; k++) part(o, GEO.cone, "#d9a441", [sx*2.5 + (k - 1)*1, .4, 5], [Math.PI, 0, 0], [.45, 2, .45], { ink: INK_MID });
  b.head = grp(o, [0, 20, 1]);
  part(b.head, GEO.sph, "#a9a397", [0, 0, 0], null, [7, 6, 6.5], { ink: INK_BIG });
  for (const sx of [1, -1]){ part(b.head, GEO.sph, "#efe9de", [sx*2.9, 0, 5], null, [3.2, 3.2, 1.3], { ink: false }); part(b.head, GEO.sph, "#ffb02e", [sx*2.9, .2, 6], null, [1.6, 1.6, .5], { glow: true });
    part(b.head, GEO.sph, "#120c08", [sx*2.9, .2, 6.4], null, [.75, .75, .3], { ink: false }); part(b.head, GEO.cone, "#7f786c", [sx*4.6, 5, 0], [0, 0, sx*-.5], [1.2, 3.4, 1.2], { ink: INK_BIG }); }
  part(b.head, GEO.cone, "#d9a441", [0, -1.2, 6.4], [Math.PI*.62, 0, 0], [.9, 2.2, .9], { ink: INK_MID });
  b.jaw = grp(b.head, [0, -2.2, 6]); part(b.jaw, GEO.cone, "#c08d33", [0, -.4, .5], [Math.PI*.55, 0, 0], [.6, 1.2, .6], { ink: INK_MID });
  b.mouth = grp(b.head, [0, -2.6, 10.5]); b.orbSize = 3.8;
  b.tick = (t) => { b.head.rotation.y = .25*sin(t*.35); };
});
/* Nami, the Tide Salamander: long and low, glowing gill fronds */
beast(spot("sala"), 1.3, (b, s) => {
  const C = "#3c7fb8";
  [[0, 6, 0, 7, 5.5, 9], [0, 5.5, -10, 6, 5, 7], [0, 4.6, -18, 4.6, 3.8, 6], [0, 3.6, -25, 3.2, 2.6, 5], [0, 2.8, -31, 2, 1.6, 4.5]].forEach(([x, y, z, a, c, d], i) => part(s, GEO.sph, i % 2 ? "#4a8fc6" : C, [x, y, z], null, [a, c, d], { ink: INK_BIG }));
  part(s, GEO.sph, "#a9d6ef", [0, 3.4, 1], null, [6, 2.8, 8], { ink: false });
  srand(55); for (let i = 0; i < 10; i++) part(s, GEO.sph, "#8ff6ff", [rr(-3, 3), 10.5 - i*.35, 4 - i*3.2], null, .6, { glow: true });
  for (const [x, z] of [[-6, 5], [6, 5], [-5, -12], [5, -12]]){ const l = grp(s, [x, 5, z], [0, 0, x > 0 ? -.7 : .7]); part(l, GH.limb, C, null, null, [1.6, 6, 1.6], { ink: INK_BIG }); part(l, GEO.sph, "#2f6a99", [0, -6, 1], null, [2.4, .7, 2.6], { ink: INK_BIG }); }
  b.head = grp(s, [0, 8, 9]);
  part(b.head, GEO.sph, "#4a8fc6", [0, 0, 3], null, [7, 4.2, 6], { ink: INK_BIG });
  for (const sx of [1, -1]){ part(b.head, GEO.sph, "#10182a", [sx*4.2, 1.8, 6.6], null, [.9, .9, .5], { ink: false }); part(b.head, GEO.sph, "#ffffff", [sx*4.1, 2.1, 7], null, .25, { glow: true });
    for (let k = 0; k < 3; k++){ const f = grp(b.head, [sx*6.2, 1.5 + k*1.2, 0], [0, sx*.5, sx*(-.6 - k*.45)]); part(f, GEO.cone, "#ff7fb0", [0, 3, 0], null, [.7, 6, .7], { m: { emissive: "#8a1f52" }, ink: INK_MID }); (b.frills = b.frills || []).push(f); } }
  b.jaw = grp(b.head, [0, -2, 4]); part(b.jaw, GEO.sph, "#a9d6ef", [0, -.3, 2.4], null, [5.4, 1, 3.6], { ink: INK_BIG });
  b.mouth = grp(b.head, [0, -1.4, 11]); b.orbSize = 3.6;
  b.tick = (t) => { b.frills.forEach((f, i) => { f.rotation.x = .2*sin(t*2 + i); }); };
});
/* Shiro, the Crystal Stag: tall and slender, violet crystal antlers */
beast(spot("stag"), 1.0, (b, s) => {
  const F = "#ece8f4";
  part(s, GEO.sph, F, [0, 21, -1], null, [5, 6, 11], { ink: INK_BIG }); part(s, GEO.sph, F, [0, 23, 7], null, [5, 6.6, 5.4], { ink: INK_BIG });
  b.legs = legs(s, F, "#3a3346", 18, [-3, 3], [6, -8], 1.25, 18);
  const neck = grp(s, [0, 26, 9], [-.55, 0, 0]); part(neck, GEO.cyl, F, [0, 4.5, 0], null, [2.4, 10, 2.4], { ink: INK_BIG });
  b.head = grp(s, [0, 33, 14]);
  part(b.head, GEO.sph, "#f5f2fa", [0, 0, 1.5], null, [2.7, 3, 5], { ink: INK_BIG }); part(b.head, GEO.sph, "#4a3f5a", [0, -1, 6.2], null, [1, .8, .8], { ink: false });
  for (const sx of [1, -1]){ part(b.head, GEO.cone, F, [sx*2.6, 2.6, -1], [0, 0, sx*-1], [.8, 2.6, .5], { ink: INK_MID }); part(b.head, GEO.sph, "#c8a6ff", [sx*1.9, .8, 3.6], null, [.6, .45, .4], { glow: true });
    let a = grp(b.head, [sx*1.4, 2.8, 0], [-.3, 0, sx*-.5]);
    for (let i = 0; i < 4; i++){ part(a, GEO.cone, "#b48cff", [0, 2.5, 0], null, [.8 - i*.12, 5, .8 - i*.12], { m: { emissive: "#5a2fd0", transparent: true, opacity: .92 }, ink: INK_MID });
      const tine = grp(a, [0, 3, 0], [.9, 0, sx*.3]); part(tine, GEO.cone, "#c9a8ff", [0, 1.6, 0], null, [.45, 3.2, .45], { m: { emissive: "#5a2fd0" }, ink: INK_MID });
      a = grp(a, [0, 4.6, 0], [-.18, 0, sx*.22]); } }
  b.jaw = grp(b.head, [0, -1.9, 3]); part(b.jaw, GEO.sph, "#e6e1ee", [0, -.2, 1.8], null, [1.5, .6, 2.4], { ink: INK_MID });
  b.mouth = grp(b.head, [0, -2.2, 9]); b.orbSize = 3.4;
  b.tick = (t) => { b.head.rotation.y = .12*sin(t*.5); };
});
function driveBeast(b, t, dt, act){
  const k = 1 - Math.exp(-dt*5);
  for (const a in b.W) b.W[a] += ((a === act ? 1 : 0) - b.W[a])*k;
  if (act === "charge" && b.chargeT < 0) b.chargeT = t; if (act !== "charge") b.chargeT = -1;
  const W = b.W; b.head.rotation.x = .03*sin(t*.6 + b.scale) - W.roar*.38 - W.charge*.14; if (b.jaw) b.jaw.rotation.x = W.roar*.55 + W.charge*.5;
  b.tick(t, W);
  b.orb.update(t, b.chargeT < 0 ? 0 : s5(0, 2.4, t - b.chargeT));
}
