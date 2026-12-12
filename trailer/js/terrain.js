/* ============================================================
   AFTERLIGHT trailer · terrain sets (Claude, 12-12)
   EP.mountain(): the shrine on the summit at dawn. Real heightfield (ridged noise, a flat summit for the shrine, a stone stair cut
     up the south face), slope-coloured ground, about 3,000 instanced cedars, far ranges in layers for aerial depth, mist sheets,
     the town's own shrine, torii and stone lanterns (TOWN.piece, so it is the same shrine as the town set).
   EP.hillroad(): the hill country road at dusk. Rolling hills, a switchback road ribbon carved into them, pines and rocks from the
     Hill Kit, guard posts, and a spline the hatchback drives along (road.at(k) -> {p, yaw}).
   Both are plain THREE.Groups placed far from the other sets; the trailer shows one set at a time.
============================================================ */
(() => {
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const hash = (x, y) => { const s = Math.sin(x*127.1 + y*311.7)*43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx*fx*(3 - 2*fx), v = fy*fy*(3 - 2*fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a)*u + (c - a)*v + (a - b - c + d)*u*v; };
const fbm = (x, y, o = 5) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++){ s += a*vnoise(x*f, y*f); f *= 2.03; a *= .5; } return s; };
const ridged = (x, y, o = 5) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++){ s += a*(1 - Math.abs(vnoise(x*f, y*f)*2 - 1)); f *= 2.1; a *= .5; } return s; };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
const lin = h => TK.lin(h);

/* a heightfield mesh from h(x, z), coloured per vertex by col(x, y, z, slope) */
function field(size, seg, h, col, cx = 0, cz = 0){
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-PI/2); const p = g.attributes.position, n = p.count;
  for (let i = 0; i < n; i++){ const x = p.getX(i) + cx, z = p.getZ(i) + cz; p.setXYZ(i, x, h(x, z), z); }
  g.computeVertexNormals(); const nr = g.attributes.normal, c = new Float32Array(n*3), tmp = new THREE.Color();
  for (let i = 0; i < n; i++){ col(tmp, p.getX(i), p.getY(i), p.getZ(i), 1 - nr.getY(i)); c[i*3] = tmp.r; c[i*3 + 1] = tmp.g; c[i*3 + 2] = tmp.b; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0 })); m.receiveShadow = true; m.castShadow = true; return m; }

/* one cedar (Japanese sugi): a straight trunk and 6 to 7 drooping tiers, narrow and tall; vertex-coloured so one instanced mesh holds a forest */
function cedarGeo(){ const parts = [], add = (geo, m, c) => { geo.applyMatrix4(m); const k = geo.attributes.position.count, a = new Float32Array(k*3), cc = lin(c);
    for (let i = 0; i < k; i++){ const y = geo.attributes.position.getY(i), sh = .78 + .22*Math.min(1, y/9); a[i*3] = cc.r*sh; a[i*3 + 1] = cc.g*sh; a[i*3 + 2] = cc.b*sh; }
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); parts.push(geo.index ? geo.toNonIndexed() : geo); };
  add(new THREE.CylinderGeometry(.12, .26, 9, 6), new THREE.Matrix4().makeTranslation(0, 4.5, 0), "#3a2a20");
  for (let k = 0; k < 7; k++){ const r = 1.9 - k*.24, y = 2.6 + k*1.15, cone = new THREE.ConeGeometry(r, 2.0, 9, 1, true);
    const pp = cone.attributes.position; for (let i = 0; i < pp.count; i++){ const yy = pp.getY(i); if (yy < 0){ const a = Math.atan2(pp.getZ(i), pp.getX(i)); const j = 1 + .16*Math.sin(a*5 + k*1.7); pp.setX(i, pp.getX(i)*j); pp.setZ(i, pp.getZ(i)*j); pp.setY(i, yy - .25*Math.abs(Math.sin(a*3 + k))); } }
    cone.computeVertexNormals(); add(cone, new THREE.Matrix4().makeRotationY(k*.9).setPosition(0, y, 0), k % 2 ? "#18241a" : "#1d2b1c"); }
  let n = 0; parts.forEach(q => { n += q.attributes.position.count; });
  const P = new Float32Array(n*3), N = new Float32Array(n*3), C = new Float32Array(n*3); let o = 0;
  parts.forEach(q => { const k = q.attributes.position.count; if (!q.attributes.normal) q.computeVertexNormals(); P.set(q.attributes.position.array, o*3); N.set(q.attributes.normal.array, o*3); C.set(q.attributes.color.array, o*3); o += k; });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); return g; }

function forest(count, place, seed = 1){ const geo = cedarGeo(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(geo, mat, count), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), c = new THREE.Color(); let n = 0, tries = 0;
  while (n < count && tries < count*8){ tries++; const r = place(hash(seed + tries, 3.1), hash(seed + tries, 7.7), tries); if (!r) continue;
    const sc = r.s; q.setFromAxisAngle(V(0, 1, 0), hash(tries, 9.3)*6.28); s.set(sc*(.85 + hash(tries, 1.9)*.3), sc, sc*(.85 + hash(tries, 2.9)*.3));
    M.compose(V(r.x, r.y - .3, r.z), q, s); im.setMatrixAt(n, M); const v = .62 + hash(tries, 4.4)*.38; c.setRGB(v*(r.tint ? r.tint[0] : 1), v*(r.tint ? r.tint[1] : 1), v*(r.tint ? r.tint[2] : 1)); im.setColorAt(n, c); n++; }
  im.count = n; im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; return im; }

/* soft mist: big flat sheets with a noise alpha, drifting; plus the sky dome with a dawn or dusk gradient and a sun glow */
let mistTex = null;
function mistTexture(){ if (mistTex) return mistTex; mistTex = TK.canvas(512, 512, (x, w, h) => { const img = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){ const u = i/w, v = j/h, e = Math.min(u, v, 1 - u, 1 - v), f = fbm(u*6, v*6, 5), a = Math.max(0, f - .38)*2.2*sm(0, .25, e);
      const k = (j*w + i)*4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.min(255, a*255); }
    x.putImageData(img, 0, 0); }); mistTex.wrapS = mistTex.wrapT = THREE.ClampToEdgeWrapping; return mistTex; }
function mist(g, list, col){ const sheets = list.map(([x, y, z, s, op], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: mistTexture(), color: lin(col), transparent: true, opacity: op, depthWrite: false, fog: true }));
    m.rotation.x = -PI/2; m.rotation.z = i*1.3; m.position.set(x, y, z); m.renderOrder = 2; m.userData.fxOnly = true; g.add(m); return { m, x, z, i }; });
  return t => sheets.forEach(s => { s.m.position.x = s.x + Math.sin(t*.05 + s.i)*6 + t*.6; s.m.position.z = s.z + Math.cos(t*.04 + s.i*2)*4; }); }
function sky(g, top, mid, hor, sunDir, sunCol, r = 2600){ const geo = new THREE.SphereGeometry(r, 32, 16), p = geo.attributes.position, c = new Float32Array(p.count*3), T = lin(top), M = lin(mid), H = lin(hor), S = lin(sunCol), tmp = new THREE.Color(), d = sunDir.clone().normalize();
  for (let i = 0; i < p.count; i++){ const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(), y = Math.max(0, v.y); tmp.copy(H).lerp(M, sm(0, .18, y)).lerp(T, sm(.18, .7, y));
    const sd = Math.max(0, v.dot(d)); tmp.lerp(S, Math.pow(sd, 6)*.75 + Math.pow(sd, 60)*.25); c[i*3] = tmp.r; c[i*3 + 1] = tmp.g; c[i*3 + 2] = tmp.b; }
  geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.userData.fxOnly = true; g.add(m);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.glowTex(), color: lin(sunCol).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sun.position.copy(d).multiplyScalar(r*.9); sun.scale.setScalar(r*.22); sun.material.toneMapped = false; g.add(sun); return { dome: m, sun }; }

/* ===================================================== the mountain shrine ===================================================== */
EP.mountain = () => { const g = new THREE.Group(); g.name = "mountain shrine"; const H0 = 72;
  // the stair: from the foot (z -150) straight up the south face to the summit's south edge (z -32)
  const stairZ0 = -150, stairZ1 = -32, stairW = 3.6;
  const raw = (x, z) => { const r = Math.hypot(x, z*1.15), a = Math.atan2(z, x);
    let h = H0*Math.exp(-Math.pow(r/150, 1.7)) + 26*ridged(x*.006 + 3, z*.006 + 1)*sm(30, 160, r) + 9*fbm(x*.02, z*.02) - 6 + 4*Math.sin(a*3 + r*.02);
    h += 38*Math.exp(-Math.pow(Math.hypot(x + 210, z - 120)/130, 2)) + 30*Math.exp(-Math.pow(Math.hypot(x - 230, z - 60)/120, 2)); return h; };
  const stairH = z => { const k = Math.max(0, Math.min(1, (z - stairZ0)/(stairZ1 - stairZ0))); return raw(0, stairZ0)*(1 - k) + (H0 - .6)*k; };
  const h = (x, z) => { const r = Math.hypot(x, z); let y = raw(x, z);
    const flat = 1 - sm(34, 46, r); y = y*(1 - flat) + H0*flat;                                        // the summit terrace
    if (z > stairZ0 - 10 && z < stairZ1 + 6){ const w = 1 - sm(stairW*.5 + .5, stairW*.5 + 6, Math.abs(x)); y = y*(1 - w) + (stairH(z) - .15)*w; } // the cut for the stair
    return y; };
  const ground = field(760, 220, h, (c, x, y, z, s) => { const n = fbm(x*.05, z*.05, 3), rock = sm(.32, .55, s + n*.15 - .08);
      const n2 = fbm(x*.31, z*.31, 2); c.copy(lin("#232b1b")).lerp(lin("#3b4527"), n).lerp(lin("#4a3f30"), n2*.35).lerp(lin("#56524a"), rock).lerp(lin("#77736a"), sm(.6, .85, s)*.5);
      if (Math.hypot(x, z) < 44) c.lerp(lin("#8d8572"), .5); if (Math.abs(x) < stairW*.5 + 1.2 && z > stairZ0 - 6 && z < stairZ1 + 4) c.lerp(lin("#4e4a42"), .7); }, 0, -60);
  g.add(ground);
  // far ranges: three layers of ridges, lower detail, further and paler (fog does the colour)
  for (const [R, amp, seed] of [[900, 160, 11], [1500, 260, 23], [2200, 380, 37]]){ const geo = new THREE.RingGeometry(R*.62, R, 160, 6, 0, PI*2); geo.rotateX(-PI/2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z), e = sm(R*.62, R*.72, rr)*(1 - sm(R*.93, R, rr));
      p.setY(i, (amp*ridged(Math.cos(a)*3 + seed, Math.sin(a)*3 + seed, 5) - amp*.25)*e - 20); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: lin("#33402c"), roughness: 1 })); m.position.z = -60; g.add(m); }
  // the forest: cedars everywhere the slope allows, never on the terrace, the stair or its margins
  const fx = (u, v) => ({ x: (u - .5)*700, z: (v - .5)*700 - 60 });
  g.add(forest(3200, (u, v, i) => { const { x, z } = fx(u, v), r = Math.hypot(x, z); if (r < 50 || r > 360) return null; if (Math.abs(x) < stairW*.5 + 4 && z > stairZ0 - 14 && z < -20) return null;
    const y = h(x, z), s1 = Math.abs(h(x + 2, z) - h(x - 2, z))/4 + Math.abs(h(x, z + 2) - h(x, z - 2))/4; if (s1 > .9) return null;
    return { x, y, z, s: (1.1 + hash(i, 5.5)*.9)*(r < 90 ? 1.25 : 1), tint: s1 > .55 ? [1, .92, .8] : null }; }, 3));
  // a ring of big old cedars around the shrine (the town's shrine has them too)
  g.add(forest(46, (u, v, i) => { const a = u*6.28, r = 40 + v*9, x = Math.cos(a)*r, z = Math.sin(a)*r; if (z < -20 && Math.abs(x) < 10) return null; return { x, y: h(x, z), z, s: 1.9 + hash(i, 2)*.5 }; }, 9));
  // the stair: stone treads every 0.32 m of rise, side walls; lanterns every 12 m; a torii at the foot and one at the top
  { const treads = [], n = Math.round((stairH(stairZ1) - stairH(stairZ0))/.3); const tread = new THREE.BoxGeometry(stairW, .32, 1, 1, 1, 1);
    const im = new THREE.InstancedMesh(tread, new THREE.MeshStandardMaterial({ color: lin("#6d685f"), roughness: .92 }), n), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++){ const k = i/(n - 1); let z = stairZ0 + (stairZ1 - stairZ0)*k; const y = stairH(z); const run = (stairZ1 - stairZ0)/n; M.makeScale(1, 1, run*1.05/1).setPosition(0, y - .1, z); im.setMatrixAt(i, M); }
    im.castShadow = im.receiveShadow = true; g.add(im);
    const wall = new THREE.MeshStandardMaterial({ color: lin("#4d4a43"), roughness: .95 });
    for (const sx of [-1, 1]) for (let z = stairZ0; z < stairZ1; z += 4){ const y = stairH(z + 2), b = new THREE.Mesh(new THREE.BoxGeometry(.5, .9, 4.05), wall); b.position.set(sx*(stairW/2 + .25), y + .2, z + 2); b.castShadow = b.receiveShadow = true; g.add(b); }
    const piece = (fn) => { try { return TOWN.piece(fn, 17); } catch (e) { console.warn("town piece", e); return new THREE.Group(); } };
    const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    for (let z = stairZ0 + 6; z < stairZ1 - 4; z += 12) for (const sx of [-1, 1]){ const L = piece(T => T.stoneLantern(0, 0, sx > 0 ? -PI/2 : PI/2, .9, 0)); at(L, sx*(stairW/2 + 1.3), stairH(z), z); }
    at(piece(T => T.torii(0, 0, 0, 0, 1.1, "#c0432c")), 0, stairH(stairZ0 + 3), stairZ0 + 3);
    at(piece(T => T.torii(0, 0, 0, 0, 1.0, "#c0432c")), 0, stairH(stairZ1 - 1.5), stairZ1 - 1.5);
    // the shrine itself, the town's: its approach runs north from z 147 at terrace height TER.y; put it on the summit facing the stair
    const sh = piece(T => T.buildShrine()); const ty = (TOWN.TER && TOWN.TER.y) || 6; sh.position.set(0, H0 - ty, -176); g.add(sh); }
  // light: dawn sun low in the east-south-east, warm; cool sky fill
  const sunDir = V(.35, .2, .92).normalize();
  const sun = new THREE.DirectionalLight(lin("#ffcf9e"), 3.4); sun.position.copy(sunDir).multiplyScalar(300); sun.castShadow = true; g.add(sun); g.add(sun.target);
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 10, far: 900 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4;
  g.add(new THREE.HemisphereLight(lin("#a9b8cc"), lin("#2a2618"), .7));
  const S = sky(g, "#55708f", "#d6c2ab", "#efd8bd", sunDir, "#fff0d0");
  const drift = mist(g, [[-60, 30, -150, 300, .75], [60, 40, -110, 300, .7], [0, 50, -70, 360, .6], [-120, 24, -60, 400, .7], [150, 30, -20, 380, .6], [0, 62, 40, 500, .45], [200, 16, -220, 460, .7], [-220, 20, -200, 460, .7]], "#f3e8dc");
  const fog = new THREE.FogExp2(lin("#d9cbb8"), .0062);
  return { group: g, h, H0, stairZ0, stairZ1, stairH, sun, fog, sky: S, update(t){ drift(t); } };
};

/* ===================================================== the hill road at dusk ===================================================== */
EP.hillroad = () => { const g = new THREE.Group(); g.name = "hill road";
  // the road: a climbing S through the hills, as a centripetal spline; the terrain is cut flat to it
  const pts = [V(-120, 0, 140), V(-60, 6, 90), V(-10, 12, 70), V(40, 18, 40), V(30, 24, -10), V(-20, 30, -40), V(-40, 36, -90), V(10, 42, -130), V(70, 46, -150)];
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"); const N = 600, samp = curve.getSpacedPoints(N);
  const nearRoad = (x, z) => { let best = 1e9, bi = 0; for (let i = 0; i <= N; i += 3){ const d = (samp[i].x - x)**2 + (samp[i].z - z)**2; if (d < best){ best = d; bi = i; } } return { d: Math.sqrt(best), y: samp[bi].y }; };
  const raw = (x, z) => 22 + 34*fbm(x*.008 + 5, z*.008 + 2, 5) + 18*ridged(x*.004, z*.004, 4) - 18 + z*-.12 + 40*sm(120, 300, Math.hypot(x, z));
  const cache = new Map(), h = (x, z) => { const key = (Math.round(x*2) << 16) ^ Math.round(z*2); if (cache.has(key)) return cache.get(key);
    const r = nearRoad(x, z), w = 1 - sm(4.5, 16, r.d), y = raw(x, z)*(1 - w) + (r.y - .25)*w; cache.set(key, y); return y; };
  const ground = field(520, 170, h, (c, x, y, z, s) => { const n = fbm(x*.04, z*.04, 3); c.copy(lin("#5b6a38")).lerp(lin("#8a8a4a"), n*.8).lerp(lin("#6d6252"), sm(.35, .6, s));
      const r = nearRoad(x, z).d; if (r < 6) c.lerp(lin("#7b6e58"), 1 - sm(4.5, 6, r)); }, 0, 0);
  g.add(ground);
  // the road ribbon: 6.5 m asphalt with a dashed centre line and white edges, lifted 3 cm
  { const W = 6.5, P = [], C = [], I = [], up = V(0, 1, 0); for (let i = 0; i <= N; i++){ const p = samp[i], tg = curve.getTangentAt(i/N), sd = V().crossVectors(up, tg).normalize();
      for (const [o, col] of [[-W/2 - .12, "#d9d6cc"], [-W/2 + .05, "#d9d6cc"], [-W/2 + .06, "#2b2c2e"], [-.07, "#2b2c2e"], [-.06, (i % 10) < 5 ? "#e8c45a" : "#2b2c2e"], [.06, (i % 10) < 5 ? "#e8c45a" : "#2b2c2e"], [.07, "#2b2c2e"], [W/2 - .06, "#2b2c2e"], [W/2 - .05, "#d9d6cc"], [W/2 + .12, "#d9d6cc"]]){
        const q = p.clone().addScaledVector(sd, o); P.push(q.x, q.y + .04, q.z); const cc = lin(col); C.push(cc.r, cc.g, cc.b); } }
    const L = 10; for (let i = 0; i < N; i++) for (let j = 0; j < L - 1; j++){ const a = i*L + j, b = a + L; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05 })); m.receiveShadow = true; g.add(m);
    // guard posts on the outside of each bend, with reflectors
    const post = new THREE.CylinderGeometry(.06, .06, .9, 6), pm = new THREE.MeshStandardMaterial({ color: lin("#e8e4da"), roughness: .6 }), rm = new THREE.MeshBasicMaterial({ color: lin("#ff7a30") });
    for (let i = 6; i < N; i += 7){ const p = samp[i], tg = curve.getTangentAt(i/N), sd = V().crossVectors(up, tg).normalize(); const t2 = curve.getTangentAt(Math.min(1, i/N + .01)); const turn = Math.sign(tg.x*t2.z - tg.z*t2.x) || 1;
      const q = p.clone().addScaledVector(sd, -turn*(W/2 + .8)); const o = new THREE.Mesh(post, pm); o.position.set(q.x, q.y + .45, q.z); o.castShadow = true; g.add(o);
      const r = new THREE.Mesh(new THREE.BoxGeometry(.07, .12, .02), rm); r.position.set(q.x, q.y + .78, q.z); r.lookAt(p.x, q.y + .78, p.z); r.material.toneMapped = false; g.add(r); } }
  // pines (Hill Kit): merged into instanced copies of four seeds, kept off the road
  try { const seeds = [1, 2, 3, 4].map(s => KIT.pine({ seed: s, h: 7 + s })); const R = (i, k) => hash(i*1.3 + k, k*7.1);
    seeds.forEach((tree, si) => { tree.updateMatrixWorld(true); const meshes = []; tree.traverse(o => { if (o.isMesh) meshes.push(o); });
      meshes.forEach(src => { const im = new THREE.InstancedMesh(src.geometry, src.material, 260), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(); let n = 0;
        for (let i = 0; i < 2600 && n < 260; i++){ const x = (R(i, si) - .5)*480, z = (R(i, si + 9) - .5)*480; const r = nearRoad(x, z).d; if (r < 9 || (r < 22 && R(i, 3) < .7)) continue;
          const sc = .8 + R(i, 5)*.6; q.setFromAxisAngle(V(0, 1, 0), R(i, 6)*6.28); s.setScalar(sc); M.compose(V(x, h(x, z) - .2, z), q, s).multiply(src.matrixWorld); im.setMatrixAt(n++, M); }
        im.count = n; im.castShadow = true; im.receiveShadow = true; g.add(im); }); });
    for (let i = 0; i < 40; i++){ const x = (hash(i, 1) - .5)*300, z = (hash(i, 2) - .5)*300; if (nearRoad(x, z).d < 8) continue; const r = KIT.rock({ seed: i, size: 1 + hash(i, 3)*2.5 }); r.position.set(x, h(x, z) - .3, z); r.rotation.y = hash(i, 4)*6; g.add(r); }
  } catch (e) { console.warn("hill kit", e); }
  // dusk light: sun just under the ridge, deep amber rim; blue hour fill
  const sunDir = V(-.75, .2, -.6).normalize();
  const sun = new THREE.DirectionalLight(lin("#ffa868"), 3.4); sun.position.copy(sunDir).multiplyScalar(260); sun.castShadow = true; g.add(sun); g.add(sun.target);
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 700 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .4;
  g.add(new THREE.HemisphereLight(lin("#9aa8d0"), lin("#4a3e30"), 1.1));
  const S = sky(g, "#1d2a4e", "#7d5a72", "#f0935a", sunDir, "#ffb070");
  const fog = new THREE.FogExp2(lin("#b08a80"), .0042);
  const road = { curve, N, at(k){ const u = Math.max(0, Math.min(1, k)), p = curve.getPointAt(u), tg = curve.getTangentAt(u); return { p: V(p.x, p.y + .03, p.z), yaw: Math.atan2(tg.x, tg.z), tg }; } };
  return { group: g, h, road, sun, fog, sky: S, update(){} };
};

/* ===================================================== the lookout over the town, at night ===================================================== */
EP.lookout = () => { const g = new THREE.Group(); g.name = "lookout";
  // a gravel pull-off on a ridge: flat near the car, a grassy lip, then the drop (z < -14) down to the town far below
  const h = (x, z) => { let y = .25*fbm(x*.2, z*.2, 3); const edge = -14 + 3*Math.sin(x*.07) + 2*fbm(x*.05, 3, 3); if (z < edge) y -= 18*sm(0, 10, edge - z) + 40*sm(8, 60, edge - z) + 6*ridged(x*.05, z*.05);
    y += 7*sm(18, 60, Math.abs(x)) + 4*fbm(x*.03 + 9, z*.03, 4)*sm(10, 40, Math.hypot(x, z)); return y; };
  g.add(field(260, 160, h, (c, x, y, z, s) => { const n = fbm(x*.08, z*.08, 3); c.copy(lin("#2a2f22")).lerp(lin("#3d4430"), n).lerp(lin("#4a463e"), sm(.3, .6, s)); if (Math.hypot(x, z) < 9) c.lerp(lin("#5d584e"), .7); }, 0, -40));
  // guard rail along the lip
  const rm = new THREE.MeshStandardMaterial({ color: lin("#b9b6ae"), roughness: .5, metalness: .4 });
  for (let x = -16; x <= 16; x += 2){ const z = -12.5 + 3*Math.sin(x*.07) + 2*fbm(x*.05, 3, 3) + 1.5, y = h(x, z); const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .8, .12), rm); p.position.set(x, y + .4, z); p.castShadow = true; g.add(p);
    if (x < 16){ const z2 = -12.5 + 3*Math.sin((x + 2)*.07) + 2*fbm((x + 2)*.05, 3, 3) + 1.5, y2 = h(x + 2, z2); const b = new THREE.Mesh(new THREE.BoxGeometry(2.05, .3, .05), rm); b.position.set(x + 1, (y + y2)/2 + .65, (z + z2)/2); b.rotation.y = -Math.atan2(z2 - z, 2); b.rotation.z = Math.atan2(y2 - y, 2); g.add(b); } }
  // pines framing the sides
  try { for (let i = 0; i < 26; i++){ const sx = i % 2 ? 1 : -1, x = sx*(14 + hash(i, 1)*30), z = -6 + hash(i, 2)*30; const t = KIT.pine({ seed: i + 3, h: 8 + hash(i, 3)*6 }); t.position.set(x, h(x, z) - .2, z); g.add(t); } } catch (e) { console.warn("pines", e); }
  // the town far below: the skyline diorama, big, with its eye-shaped rift in the sky over it
  const town = SET.skyline(); town.group.scale.setScalar(9); town.group.position.set(0, -95, -330); g.add(town.group);
  // stars
  { const n = 1400, P = new Float32Array(n*3); for (let i = 0; i < n; i++){ const a = hash(i, 1)*6.28, e = .08 + hash(i, 2)*.9, r = 2200; P[i*3] = Math.cos(a)*Math.cos(e)*r; P[i*3 + 1] = Math.sin(e)*r; P[i*3 + 2] = Math.sin(a)*Math.cos(e)*r; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); const st = new THREE.Points(geo, new THREE.PointsMaterial({ color: lin("#cfd8ff"), size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })); st.userData.fxOnly = true; g.add(st); }
  const S = sky(g, "#05070f", "#0f1428", "#2a1f3a", V(0, .35, -1), "#7a4fb0");
  const drift = mist(g, [[0, -55, -160, 420, .5], [-120, -70, -260, 500, .45], [140, -60, -220, 500, .45]], "#6c6488");
  const moon = new THREE.DirectionalLight(lin("#8fa6d8"), .9); moon.position.set(-60, 120, 80); g.add(moon); g.add(moon.target);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 400 });
  g.add(new THREE.HemisphereLight(lin("#3a4466"), lin("#0c0c10"), .55));
  const riftL = new THREE.PointLight(lin("#b05aff"), 3, 700, 1.1); riftL.position.set(0, 80, -300); g.add(riftL);
  const fog = new THREE.FogExp2(lin("#2a2240"), .0036);
  return { group: g, h, town, fog, sky: S, riftL, update(t){ drift(t); if (town.update) town.update(t); riftL.intensity = 3 + Math.sin(t*1.3)*.6; } };
};
})();
