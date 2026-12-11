
/* ---------- the ramen stall, Hoshi Ramen ---------- */
{
  const cx = (STALL.x0 + STALL.x1)/2, cz = (STALL.z0 + STALL.z1)/2, len = STALL.z1 - STALL.z0;
  SOLID.box(cx, .1, cz, STALL.x1 - STALL.x0, .2, len, "#8a6a4c");
  SOLID.box(STALL.x1 - .15, 1.75, cz, .3, 3.3, len, "#a27b55");
  for (const z of [STALL.z0 + .12, STALL.z1 - .12]) SOLID.box(cx + .5, 1.75, z, STALL.x1 - STALL.x0 - 1, 3.3, .24, "#a27b55");
  for (const z of [STALL.z0 + .15, STALL.z1 - .15]) SOLID.box(STALL.x0 - .4, 1.8, z, .28, 3.6, .28, WOOD);
  SOLID.box(9.82, .55, cz, .72, 1.1, len - .6, "#b8875a"); SOLID.box(9.7, 1.12, cz, 1.0, .09, len - .3, "#d9ab78");
  SOLID.box(13.1, 1.0, cz, .9, 1.0, len - 1, "#8a6a4c");
  for (const z of [98.2, 102.6]){ SOLID.add(GEO.cyl, M(13.1, 1.75, z, 0, 0, 0, .42, .55, .42), "#5c6168"); }
  SOLID.add(GEO.cyl, M(13.1, 1.68, 100.4, 0, 0, 0, .5, .4, .5), "#3d4249");
  for (const z of [97.6, 103.2]){ SOLID.add(GEO.cyl, M(8.6, .38, z, 0, 0, 0, .32, .76, .32), "#7a4b2e"); SOLID.add(GEO.cyl, M(8.6, .79, z, 0, 0, 0, .4, .08, .4), "#c08a56"); }
  SOLID.box(11.3, 3.75, cz, 6.4, .3, len + 1.6, "#2d3f7a", 0, 0, -.2); SOLID.box(8.2, 3.18, cz, .25, .5, len + 1.6, WOOD);
  const nt = signTex("ラーメン", "#263a74", "#f5efe0", 512, 160, 92);
  const nm = new THREE.MeshBasicMaterial({ map: nt, side: THREE.DoubleSide }); nm.toneMapped = false;
  const noren = new THREE.Mesh(new THREE.PlaneGeometry(7, .95), nm); noren.position.set(8.3, 2.55, cz); noren.rotation.y = -Math.PI/2; scene.add(noren);
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.25), new THREE.MeshBasicMaterial({ map: signTex("星ラーメン", "#f4ead3", "#9c2f26", 640, 182, 120) })); sb.material.toneMapped = false;
  sb.position.set(8.05, 4.55, cz); sb.rotation.y = -Math.PI/2; scene.add(sb); SOLID.box(8.2, 4.55, cz, .15, 1.45, 4.7, WOOD);
  for (const z of [STALL.z0 - .2, STALL.z1 + .2]) LIT.add(GEO.sphLo, M(8.2, 2.35, z, 0, 0, 0, .42, .58, .42), "#ff5a36");
  scene.userData.steam = []; for (let i = 0; i < 3; i++){ const s = glowSprite("#ffffff", .9, .18); s.position.set(13.1, 2.2, 98.2 + i*2.2); scene.add(s); scene.userData.steam.push(s); }
}
/* valley shrine stones around the hero's spot */
{
  for (let i = 0; i < 7; i++){ const a = i/7*TAU + .3, x = VAL.x + Math.cos(a)*9.5, z = VAL.z + Math.sin(a)*9.5;
    SOLID.add(GEO.box, M(x, 1.15, z, 0, -a, 0, .7, 2.3, 1.0), "#8b867c"); SOLID.add(GEO.box, M(x, 2.42, z, 0, -a, 0, .95, .25, 1.25), "#6f6a61");
    LIT.add(GEO.box, M(x - Math.cos(a)*.36, 1.45, z - Math.sin(a)*.36, 0, -a, 0, .05, .9, .32), "#7ff3ff"); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.4, 6.0, 64).rotateX(-Math.PI/2), glow("#8fe9ff", { transparent: true, opacity: .55 })); ring.position.set(VAL.x, .07, VAL.z); scene.add(ring);
}
const VILLAGE = SOLID.mesh(VCOL, INK_MID); VILLAGE.userData.solid = true;
const LANTERNS = LIT.mesh(VGLOW, null);

/* ---------- trees (instanced) ---------- */
const BEAST_SPOTS = [ // angle (deg, from +x toward +z) and distance from the valley spot
  { id: "gorai", a: 0, r: 92 }, { id: "bear", a: 50, r: 66 }, { id: "ram", a: 104, r: 72 }, { id: "jelly", a: 152, r: 70 },
  { id: "owl", a: 208, r: 72 }, { id: "sala", a: 258, r: 66 }, { id: "stag", a: 308, r: 74 } ];
BEAST_SPOTS.forEach(b => { b.x = VAL.x + Math.cos(b.a*Math.PI/180)*b.r; b.z = VAL.z + Math.sin(b.a*Math.PI/180)*b.r; });
function treeOK(x, z){
  if (z < -188 || z > 520) return false;
  if (Math.abs(x) < 23 && z > -70 && z < 200) return false;              // street and houses
  if (Math.abs(x) < 44 && z > -70 && z < 175 && Math.abs(x) > 23) { if (hash2(x*.3, z*.3) > .25) return false; } // sparse behind the houses
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 40 || Math.hypot(x - TOWER.x, z - TOWER.z) < 26) return false;
  if (Math.abs(x) < 20 && z > 175 && z < 420) return false;              // road south of the gate
  if (Math.abs(z - GATE_Z) < 4) return false;
  if (Math.hypot(x + 36, z + 183) < 14) return false;                    // waterfall pool
  const dv = Math.hypot(x - VAL.x, z - VAL.z); if (dv < 112) return false;
  for (const b of BEAST_SPOTS) if (Math.hypot(x - b.x, z - b.z) < 34) return false;
  return true;
}
const TREES = [];
{
  srand(4242); let tries = 0;
  while (TREES.length < 1500 && tries++ < 20000){ const x = rr(-480, 560), z = rr(-188, 520); if (!treeOK(x, z)) continue;
    const far = Math.hypot(x - 60, z - 40) > 340; if (far && rnd() < .55) continue;
    TREES.push({ x, z, y: groundH(x, z), s: rr(.8, 1.35)*(far ? 1.25 : 1), kind: rnd() < .42 ? 1 : 0, c: rnd(), ry: rr(0, TAU) }); }
  const N = TREES.length, trunkG = GEO.cylLo.clone().translate(0, .5, 0);
  const trunk = new THREE.InstancedMesh(trunkG, toon("#6b4a33"), N), roundF = new THREE.InstancedMesh(GEO.ico, toon("#ffffff"), N*2), pine = new THREE.InstancedMesh(GEO.cone6.clone().translate(0, .5, 0), toon("#ffffff"), N*2);
  let nr = 0, np = 0; const col = new THREE.Color(), G1 = [lin("#5e8f3e"), lin("#4f7f3a"), lin("#76a045"), lin("#c9853f")], G2 = [lin("#3f6b45"), lin("#365f40"), lin("#4c7a4a")];
  TREES.forEach((t, i) => { const s = t.s;
    trunk.setMatrixAt(i, M(t.x, t.y - .2, t.z, 0, t.ry, 0, .42*s, (t.kind ? 3.2 : 3.6)*s, .42*s));
    if (t.kind){ for (let k = 0; k < 2; k++){ pine.setMatrixAt(np, M(t.x, t.y + (2.4 + k*3.4)*s, t.z, 0, t.ry, 0, (3.6 - k*1.1)*s, (6 - k*1.2)*s, (3.6 - k*1.1)*s)); pine.setColorAt(np++, col.copy(G2[Math.floor(t.c*3)])); } }
    else { roundF.setMatrixAt(nr, M(t.x, t.y + 5.6*s, t.z, t.c, t.ry, 0, 3.6*s, 3.1*s, 3.6*s)); roundF.setColorAt(nr++, col.copy(G1[t.c < .08 ? 3 : Math.floor(t.c*3)]));
      roundF.setMatrixAt(nr, M(t.x + .9*s, t.y + 7.6*s, t.z - .4*s, t.c*2, t.ry, 0, 2.4*s, 2.2*s, 2.4*s)); roundF.setColorAt(nr++, col.copy(G1[t.c < .08 ? 3 : Math.floor(t.c*3)]).multiplyScalar(1.12)); } });
  roundF.count = nr; pine.count = np;
  for (const im of [trunk, roundF, pine]){ im.castShadow = im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im);
    const o = new THREE.InstancedMesh(smoothGeo(im.geometry), INK_MID, im.count); o.instanceMatrix = im.instanceMatrix; o.count = im.count; o.raycast = () => {}; o.userData.ink = true; scene.add(o); im.userData.tree = true; }
  // a few boulders around the valley
  srand(99); const bm = new THREE.InstancedMesh(GEO.dode, toon("#8e877b"), 60); let nb = 0;
  for (let i = 0; i < 400 && nb < 60; i++){ const a = rr(0, TAU), r = rr(24, 140), x = VAL.x + Math.cos(a)*r, z = VAL.z + Math.sin(a)*r; if (BEAST_SPOTS.some(b => Math.hypot(x - b.x, z - b.z) < 26)) continue; if (r < 60 && Math.abs(Math.sin(a)*r + 4) < 16 && Math.cos(a) < 0) continue;
    const s = rr(.8, 2.4); bm.setMatrixAt(nb++, M(x, s*.35, z, rr(0, 3), rr(0, 3), 0, s*1.3, s, s*1.1)); }
  bm.count = nb; bm.castShadow = bm.receiveShadow = true; scene.add(bm);
  const bo = new THREE.InstancedMesh(smoothGeo(GEO.dode), INK_MID, nb); bo.instanceMatrix = bm.instanceMatrix; bo.count = nb; bo.raycast = () => {}; bo.userData.ink = true; scene.add(bo);
}
/* drifting petals over the street */
const PETALS = (() => { const n = 260, g = new THREE.BufferGeometry(), p = new Float32Array(n*3), base = []; srand(5);
  for (let i = 0; i < n; i++) base.push([rr(-22, 22), rr(.5, 16), rr(-70, 200), rr(0, TAU)]);
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ size: .2, map: DOTTEX, color: lin("#ffc4d2"), transparent: true, depthWrite: false }); m.toneMapped = false;
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.raycast = () => {}; scene.add(pts);
  return { update(t){ for (let i = 0; i < n; i++){ const b = base[i], k = (t*.9 + b[3]*10) % 40; p[i*3] = b[0] + Math.sin(t*.7 + b[3])*1.4 - k*.35 + 7; p[i*3 + 1] = ((b[1] - t*.45 - k*.1) % 16 + 16) % 16 + .3; p[i*3 + 2] = b[2] + Math.cos(t*.5 + b[3])*1.2; } g.attributes.position.needsUpdate = true; } }; })();
