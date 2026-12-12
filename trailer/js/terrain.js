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
  { const gt = TK.canvas(256, 256, (x, w, hh) => { const img = x.createImageData(w, hh); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++){ const k = (j*w + i)*4, n = .72 + .45*vnoise(i*.09, j*.09)*vnoise(i*.31 + 5, j*.31) + (hash(i, j) - .5)*.35;
      img.data[k] = 255*Math.min(1, n*.92); img.data[k + 1] = 255*Math.min(1, n); img.data[k + 2] = 255*Math.min(1, n*.8); img.data[k + 3] = 255; } x.putImageData(img, 0, 0); });
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(90, 90); ground.material.map = gt; ground.material.needsUpdate = true; }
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
/* ---------- road dressing for the hill road: everything a real Japanese mountain road has at the verge ---------- */
const texCache = {};
function asphaltTex(){ return texCache.asp || (texCache.asp = (() => { const t = TK.canvas(256, 1024, (x, w, h) => { const img = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){ const k = (j*w + i)*4, u = i/w, v = j/h;
    let n = .78 + (hash(i*1.7, j*1.3) - .5)*.32 + (vnoise(i*.08, j*.08) - .5)*.18;                     // grain + blotches
    const track = Math.exp(-((u - .3)**2)/.003) + Math.exp(-((u - .7)**2)/.003); n -= track*.1;           // wheel tracks, polished darker
    if (vnoise(u*6 + 3, v*24) > .78) n *= .82;                                                           // patches of newer asphalt
    const cr = Math.abs(vnoise(u*30, v*40 + 7) - .5); if (cr < .012 && vnoise(u*3, v*5) > .55) n *= .55;  // thin cracks
    const c = Math.max(0, Math.min(255, n*255)); img.data[k] = c; img.data[k + 1] = c; img.data[k + 2] = c*1.02; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })()); }
function plumeTex(){ return texCache.plume || (texCache.plume = TK.canvas(128, 256, (x, w, h) => { x.clearRect(0, 0, w, h);
  for (let b = 0; b < 26; b++){ const bx = w/2 + (hash(b, 1) - .5)*w*.7, lean = (hash(b, 2) - .5)*40; x.strokeStyle = `rgba(${90 + hash(b, 3)*40},${100 + hash(b, 4)*40},60,1)`; x.lineWidth = 1.5 + hash(b, 5)*2;
    x.beginPath(); x.moveTo(w/2 + (bx - w/2)*.2, h); x.quadraticCurveTo(bx, h*.6, bx + lean, h*(.15 + hash(b, 6)*.5)); x.stroke(); }
  for (let p = 0; p < 7; p++){ const px = w/2 + (hash(p, 7) - .5)*w*.6, py = h*(.08 + hash(p, 8)*.2); const gr = x.createLinearGradient(px, py, px + 8, py + 70);
    gr.addColorStop(0, "rgba(245,232,205,.95)"); gr.addColorStop(1, "rgba(200,170,130,0)"); x.fillStyle = gr; x.beginPath(); x.ellipse(px, py + 30, 7, 38, (hash(p, 9) - .5)*.6, 0, 6.28); x.fill(); } })); }
function grassTex(){ return texCache.grass || (texCache.grass = TK.canvas(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h);
  for (let b = 0; b < 60; b++){ const bx = hash(b, 1)*w, lean = (hash(b, 2) - .5)*30, g = 70 + hash(b, 3)*60; x.strokeStyle = `rgba(${g*.75},${g},${g*.45},1)`; x.lineWidth = 1 + hash(b, 4)*1.5;
    x.beginPath(); x.moveTo(bx, h); x.quadraticCurveTo(bx + lean*.3, h*.5, bx + lean, h*(.1 + hash(b, 5)*.5)); x.stroke(); } })); }
function lattice(){ return texCache.lat || (texCache.lat = (() => { const t = TK.canvas(256, 256, (x, w, h) => { x.fillStyle = "#4f5a38"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++){ x.fillStyle = `rgba(${60 + hash(i, 1)*50},${80 + hash(i, 2)*50},40,.6)`; x.fillRect(hash(i, 3)*w, hash(i, 4)*h, 3 + hash(i, 5)*6, 2 + hash(i, 6)*5); }
  x.fillStyle = "#a9a59a"; for (const o of [0, w/2]){ x.fillRect(o, 0, 18, h); x.fillRect(0, o, w, 18); }
  x.fillStyle = "rgba(0,0,0,.18)"; for (const o of [0, w/2]){ x.fillRect(o + 14, 0, 4, h); x.fillRect(0, o + 14, w, 4); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })()); }
function signTex(kind){ return texCache[kind] || (texCache[kind] = TK.canvas(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h);
  if (kind === "curve"){ x.save(); x.translate(64, 64); x.rotate(Math.PI/4); x.fillStyle = "#1a1a1a"; x.fillRect(-44, -44, 88, 88); x.fillStyle = "#f2c12e"; x.fillRect(-40, -40, 80, 80); x.restore();
    x.strokeStyle = "#1a1a1a"; x.lineWidth = 9; x.beginPath(); x.moveTo(52, 98); x.lineTo(52, 66); x.quadraticCurveTo(52, 44, 76, 40); x.stroke(); x.beginPath(); x.moveTo(70, 28); x.lineTo(88, 40); x.lineTo(70, 52); x.fill(); }
  else if (kind === "speed"){ x.fillStyle = "#fff"; x.beginPath(); x.arc(64, 64, 60, 0, 6.28); x.fill(); x.strokeStyle = "#d12a2a"; x.lineWidth = 14; x.beginPath(); x.arc(64, 64, 52, 0, 6.28); x.stroke();
    x.fillStyle = "#1f3a8a"; x.font = "bold 50px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("40", 64, 68); }
  else if (kind === "chevron"){ x.fillStyle = "#f4f4f0"; x.fillRect(0, 0, w, h); x.fillStyle = "#d22"; for (let i = -1; i < 3; i++){ x.beginPath(); x.moveTo(i*44 + 10, 0); x.lineTo(i*44 + 50, 64); x.lineTo(i*44 + 10, 128); x.lineTo(i*44 + 32, 128); x.lineTo(i*44 + 72, 64); x.lineTo(i*44 + 32, 0); x.fill(); } }
  else if (kind === "vend"){ x.fillStyle = "#f4f6f8"; x.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++){ x.fillStyle = ["#d33", "#2a6ad8", "#f2b632", "#3a3", "#eee", "#7a3"][(r*6 + c)*7 % 6]; x.fillRect(8 + c*19, 10 + r*26, 12, 20); x.fillStyle = "#333"; x.fillRect(8 + c*19, 31 + r*26, 12, 3); }
    x.fillStyle = "#c8102e"; x.fillRect(0, 92, w, 36); x.fillStyle = "#222"; x.fillRect(84, 98, 30, 22); } })); }
// merge many small geometries that share one material into one mesh
function merged(list, mat){ const P = [], N = [], C = [], I = []; let base = 0; const col = new THREE.Color();
  for (const [geo0, m4, hex] of list){ const geo = geo0.index ? geo0.toNonIndexed() : geo0.clone(); geo.applyMatrix4(m4); const p = geo.attributes.position, n = geo.attributes.normal; col.copy(lin(hex || "#ffffff"));
    for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col.r, col.g, col.b); I.push(base + i); } base += p.count; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
  mat.vertexColors = true; const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }
const M4 = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz));
function crossed(tex, count, place, size, mat0){ const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0); const g2 = geo.clone(); g2.rotateY(Math.PI/2); const both = merged([[geo, new THREE.Matrix4()], [g2, new THREE.Matrix4()]], new THREE.MeshBasicMaterial()).geometry; both.deleteAttribute("color");
  const mat = mat0 || new THREE.MeshStandardMaterial({ map: tex, alphaTest: .45, side: THREE.DoubleSide, roughness: .9 }); const im = new THREE.InstancedMesh(both, mat, count), M = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
  for (let i = 0; i < count*4 && n < count; i++){ const r = place(i); if (!r) continue; q.setFromAxisAngle(V(0, 1, 0), hash(i, 3)*6.28); M.compose(V(r.x, r.y - .05, r.z), q, V(size[0]*r.s, size[1]*r.s, size[0]*r.s)); im.setMatrixAt(n++, M); }
  im.count = n; im.receiveShadow = true; return im; }

function dressRoad(g, R){ const { curve, N, samp, h, nearRoad, W } = R, up = V(0, 1, 0);
  const frame = i => { const p = samp[i], tg = curve.getTangentAt(i/N), sd = V().crossVectors(up, tg).normalize(); return { p, tg, sd }; };
  // which side is downhill at each sample: the rail goes there, the retaining wall on the other side
  const side = []; for (let i = 0; i <= N; i++){ const { p, sd } = frame(i); side.push(h(p.x + sd.x*12, p.z + sd.z*12) < h(p.x - sd.x*12, p.z - sd.z*12) ? 1 : -1); }
  // 1. W-beam guard rail on the downhill side, continuous, galvanised, with posts every 4 m and delineators every 12 m
  { const prof = [[0, .46], [.07, .52], [.02, .6], [.07, .68], [0, .76]], P = [], I = [], NN = []; let rows = 0;
    const steel = new THREE.MeshStandardMaterial({ color: lin("#b8bcbf"), roughness: .38, metalness: .75, side: THREE.DoubleSide });
    for (let i = 0; i <= N; i += 2){ const { p, sd } = frame(i), s = side[i]; for (const [o, y] of prof){ const q = p.clone().addScaledVector(sd, s*(W/2 + .9 + o)); P.push(q.x, q.y + y, q.z); } rows++; }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < prof.length - 1; k++){ const a = r*prof.length + k, b = a + prof.length; if (side[r*2] !== side[Math.min(N, r*2 + 2)]) continue; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); const rail = new THREE.Mesh(geo, steel); rail.castShadow = true; rail.receiveShadow = true; g.add(rail);
    const parts = [], post = new THREE.BoxGeometry(.1, .9, .1), cap = new THREE.CylinderGeometry(.05, .05, .1, 8), del = new THREE.CylinderGeometry(.04, .04, 1.1, 6);
    for (let i = 0; i <= N; i += 5){ const { p, sd, tg } = frame(i), s = side[i], q = p.clone().addScaledVector(sd, s*(W/2 + 1.02)); const yaw = Math.atan2(tg.x, tg.z); parts.push([post, M4(q.x, q.y + .42, q.z, yaw), "#9ea2a5"]);
      if (i % 15 === 0){ const d = p.clone().addScaledVector(sd, s*(W/2 + .55)); parts.push([del, M4(d.x, d.y + .55, d.z), "#f0eee8"], [cap, M4(d.x, d.y + 1.12, d.z), "#ff8a1a"]); } }
    g.add(merged(parts, new THREE.MeshStandardMaterial({ roughness: .5, metalness: .5 }))); }
  // 2. concrete lattice slope frames (nori-men) on the cut side where the hill rises over the road
  { const P = [], UV = [], I = []; let rows = 0, dist = 0, prev = null;
    for (let i = 0; i <= N; i += 2){ const { p, sd } = frame(i), s = -side[i]; if (prev) dist += p.distanceTo(prev); prev = p; const a = p.clone().addScaledVector(sd, s*(W/2 + 1.1)), b = p.clone().addScaledVector(sd, s*(W/2 + 4.2));
      const top = Math.max(p.y + .4, Math.min(p.y + 6.5, h(b.x, b.z))); P.push(a.x, p.y + .05, a.z, b.x, top, b.z); UV.push(0, dist/4, (top - p.y)/4, dist/4); rows++; }
    for (let r = 0; r < rows - 1; r++){ const a = r*2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: lattice(), roughness: .9, side: THREE.DoubleSide })); m.receiveShadow = true; m.castShadow = true; g.add(m);
    // a drain gutter at its foot
    const P2 = [], I2 = []; for (let i = 0; i <= N; i += 2){ const { p, sd } = frame(i), s = -side[i]; for (const o of [.0, .25, .45]){ const q = p.clone().addScaledVector(sd, s*(W/2 + .55 + o)); P2.push(q.x, q.y + (o === .25 ? -.12 : .06), q.z); } }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < 2; k++){ const a = r*3 + k; I2.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3)); g2.setIndex(I2); g2.computeVertexNormals(); g.add(new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ color: lin("#8d8a82"), roughness: .85, side: THREE.DoubleSide }))); }
  // 3. concrete utility poles on the cut side every ~30 m: crossarms, insulators, a transformer now and then, three sagging wires between each pair
  { const parts = [], tops = [], pole = new THREE.CylinderGeometry(.12, .16, 10, 10), arm = new THREE.BoxGeometry(1.8, .1, .1), ins = new THREE.CylinderGeometry(.04, .05, .14, 8), tr = new THREE.CylinderGeometry(.24, .24, .7, 12), step = new THREE.BoxGeometry(.24, .03, .03);
    for (let i = 4; i <= N; i += 22){ const { p, sd, tg } = frame(i), s = -side[i], q = p.clone().addScaledVector(sd, s*(W/2 + .7)), yaw = Math.atan2(sd.x, sd.z) + Math.PI/2;
      parts.push([pole, M4(q.x, q.y + 5, q.z), "#a29f97"], [arm, M4(q.x, q.y + 9.3, q.z, yaw), "#5c5a55"], [arm, M4(q.x, q.y + 8.6, q.z, yaw, 0, 0, .7, 1, 1), "#5c5a55"]);
      for (let k = 0; k < 8; k++) parts.push([step, M4(q.x, q.y + 2.5 + k*.6, q.z, yaw + (k % 2) * Math.PI/2), "#6a675f"]);
      const ax = V(Math.cos(-yaw), 0, Math.sin(-yaw)), tp = []; for (const o of [-.8, 0, .8]){ const ip = q.clone().addScaledVector(ax, o); ip.y = q.y + 9.42; parts.push([ins, M4(ip.x, ip.y, ip.z), "#e9e4d8"]); tp.push(ip); }
      if (hash(i, 7) > .6) parts.push([tr, M4(q.x + ax.x*.3, q.y + 7.6, q.z + ax.z*.3), "#8f949a"]); tops.push(tp); }
    g.add(merged(parts, new THREE.MeshStandardMaterial({ roughness: .8 })));
    const wires = []; for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 3; k++){ const a = tops[i][k], b = tops[i + 1][k], pts = []; for (let u = 0; u <= 16; u++){ const t = u/16, w = a.clone().lerp(b, t); w.y -= Math.sin(t*Math.PI)*(.5 + a.distanceTo(b)*.012); pts.push(w); }
      wires.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .014, 4, false), new THREE.Matrix4(), "#1a1a1c"]); }
    if (wires.length) g.add(merged(wires, new THREE.MeshStandardMaterial({ roughness: .5, metalness: .3 }))); }
  // 4. curve mirrors and signs at the bends; red-white chevrons on the outside of the sharpest ones
  { const parts = [], bendAt = []; for (let i = 20; i < N - 20; i += 2){ const a = curve.getTangentAt((i - 10)/N), b = curve.getTangentAt((i + 10)/N), turn = a.x*b.z - a.z*b.x; if (Math.abs(turn) > .28 && (!bendAt.length || i - bendAt[bendAt.length - 1].i > 50)) bendAt.push({ i, turn }); }
    const signMat = k => new THREE.MeshStandardMaterial({ map: signTex(k), transparent: true, alphaTest: .3, roughness: .4, side: THREE.DoubleSide });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: lin("#dfe6ee"), roughness: .05, metalness: 1 }), pole = new THREE.CylinderGeometry(.04, .04, 3, 8), ring = new THREE.TorusGeometry(.42, .05, 8, 24);
    bendAt.forEach(({ i, turn }, n) => { const { p, sd, tg } = frame(i), out = -Math.sign(turn), q = p.clone().addScaledVector(sd, out*(W/2 + 1.4)); const face = Math.atan2(-sd.x*out, -sd.z*out);
      parts.push([pole, M4(q.x, q.y + 1.5, q.z), "#f07a1a"], [ring, M4(q.x, q.y + 3.2, q.z, face), "#f07a1a"]); const mir = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), mirrorMat); mir.position.set(q.x, q.y + 3.2, q.z); mir.rotation.y = face; mir.translateZ(.01); g.add(mir);
      for (let c = -2; c <= 2; c++){ const j = Math.max(0, Math.min(N, i + c*5)), f = frame(j), cq = f.p.clone().addScaledVector(f.sd, out*(W/2 + 1.2)); const cm = new THREE.Mesh(new THREE.PlaneGeometry(.45, .6), signMat("chevron")); cm.position.set(cq.x, cq.y + 1.2, cq.z); cm.rotation.y = Math.atan2(-f.sd.x*out, -f.sd.z*out); if (turn > 0) cm.scale.x = -1; g.add(cm);
        parts.push([new THREE.CylinderGeometry(.03, .03, 1, 6), M4(cq.x, cq.y + .5, cq.z), "#9a9a9a"]); }
      const back = Math.max(0, i - 30), f = frame(back), sq = f.p.clone().addScaledVector(f.sd, -out*(W/2 + 1.1)); parts.push([new THREE.CylinderGeometry(.035, .035, 2.4, 8), M4(sq.x, sq.y + 1.2, sq.z), "#9a9a9a"]);
      const s1 = new THREE.Mesh(new THREE.PlaneGeometry(.7, .7), signMat(n % 2 ? "speed" : "curve")); s1.position.set(sq.x, sq.y + 2.2, sq.z); s1.rotation.y = Math.atan2(-f.tg.x, -f.tg.z); g.add(s1); });
    if (parts.length) g.add(merged(parts, new THREE.MeshStandardMaterial({ roughness: .5, metalness: .3 }))); }
  // 5. verge: pampas grass catching the low sun, grass clumps, ferns; on both sides, thinner on the rail side
  const verge = (lo, hi) => i => { const k = Math.floor(hash(i, 1)*N), { p, sd } = frame(k), s = hash(i, 2) < .5 ? 1 : -1, o = W/2 + lo + hash(i, 4)*(hi - lo), q = p.clone().addScaledVector(sd, s*o);
    if (s === side[k] && o < W/2 + 1.3) return null; return { x: q.x, y: h(q.x, q.z), z: q.z, s: .7 + hash(i, 5)*.7 }; };
  g.add(crossed(grassTex(), 5000, verge(1.0, 14), [1.1, .8]));
  g.add(crossed(plumeTex(), 1500, verge(1.2, 18), [1.0, 2.0]));
  // 6. cedar walls on the slopes above and below: dense, darker, they give the road its depth
  { const fw = forest(3200, (u, v) => { const x = (u - .5)*500, z = (v - .5)*500, r = nearRoad(x, z).d; if (r < 34) return null; return { x, z, y: h(x, z), s: 8 + hash(u*91, v*13)*6, tint: [.5, .72, .5] }; }, 5); fw.castShadow = false; g.add(fw); }
  // 7. far ridges, layered, bluer and paler with distance (aerial perspective)
  [[700, 140, "#5d5a78"], [1100, 220, "#7a6f8c"], [1600, 320, "#9c8496"]].forEach(([r, H, col], li) => { const P = [], I = [], n = 90;
    for (let k = 0; k <= n; k++){ const a = -2.6 + k/n*3.8, x = Math.cos(a)*r, z = -Math.sin(a)*r - 80, top = H*(.45 + .55*ridged(k*.09 + li*7, li*3, 4)); P.push(x, -40, z, x, top, z); }
    for (let k = 0; k < n; k++){ const a = k*2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: lin(col), fog: false, side: THREE.DoubleSide })); m.renderOrder = -1; g.add(m); });
  // 8. a vending machine glowing at a small pull-off, the way every Japanese back road has one
  { const k = Math.floor(N*.5), { p, sd, tg } = frame(k), s = -side[k], q = p.clone().addScaledVector(sd, s*(W/2 + 1.6)), yaw = Math.atan2(-sd.x*s, -sd.z*s);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.85, .75), new THREE.MeshStandardMaterial({ color: lin("#e9ecef"), roughness: .4 })); body.position.set(q.x, q.y + .93, q.z); body.rotation.y = yaw; body.castShadow = true; g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.86, 1.2), new THREE.MeshBasicMaterial({ map: signTex("vend"), toneMapped: false })); face.position.set(0, .2, .38); body.add(face);
    const vl = new THREE.PointLight(lin("#e8f2ff"), 2.2, 9, 2); vl.position.set(0, .3, .9); body.add(vl); }
}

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
  { const gt = TK.canvas(256, 256, (x, w, hh) => { const img = x.createImageData(w, hh); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++){ const k = (j*w + i)*4, n = .72 + .45*vnoise(i*.09, j*.09)*vnoise(i*.31 + 5, j*.31) + (hash(i, j) - .5)*.35;
      img.data[k] = 255*Math.min(1, n*.92); img.data[k + 1] = 255*Math.min(1, n); img.data[k + 2] = 255*Math.min(1, n*.8); img.data[k + 3] = 255; } x.putImageData(img, 0, 0); });
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(90, 90); ground.material.map = gt; ground.material.needsUpdate = true; }
  g.add(ground);
  // the road ribbon: 6.5 m asphalt with a dashed centre line and white edges, lifted 3 cm
  { const W = 6.5, P = [], C = [], I = [], up = V(0, 1, 0); for (let i = 0; i <= N; i++){ const p = samp[i], tg = curve.getTangentAt(i/N), sd = V().crossVectors(up, tg).normalize();
      for (const [o, col] of [[-W/2 - .12, "#d9d6cc"], [-W/2 + .05, "#d9d6cc"], [-W/2 + .06, "#3b3c40"], [-.07, "#3b3c40"], [-.06, (i % 10) < 5 ? "#e8c45a" : "#3b3c40"], [.06, (i % 10) < 5 ? "#e8c45a" : "#3b3c40"], [.07, "#3b3c40"], [W/2 - .06, "#3b3c40"], [W/2 - .05, "#d9d6cc"], [W/2 + .12, "#d9d6cc"]]){
        const q = p.clone().addScaledVector(sd, o); P.push(q.x, q.y + .04, q.z); const cc = lin(col); C.push(cc.r, cc.g, cc.b); } }
    const L = 10; for (let i = 0; i < N; i++) for (let j = 0; j < L - 1; j++){ const a = i*L + j, b = a + L; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
    { const UV = [], offs = [-W/2 - .12, -W/2 + .05, -W/2 + .06, -.07, -.06, .06, .07, W/2 - .06, W/2 - .05, W/2 + .12]; let dist = 0;
      for (let i = 0; i <= N; i++){ if (i) dist += samp[i].distanceTo(samp[i - 1]); for (const o of offs) UV.push((o + W/2 + .12)/(W + .24), dist/14); } geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); }
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: asphaltTex(), roughness: .62, metalness: .02 })); m.receiveShadow = true; g.add(m);
  }
  try { dressRoad(g, { curve, N, samp, h, nearRoad, W: 6.5 }); } catch (e) { console.warn("road dressing", e); }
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
  g.add(new THREE.HemisphereLight(lin("#9aa8d0"), lin("#4a3e30"), 1.7));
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
  // the real railway town (town.js: streets, shop houses, station, crossing, poles and wires, lit windows) far below, its rift over it
  let town;
  try { TOWN.reseed(1977); for (const st of TOWN.steps()){ st[1](); } const root = TOWN.meshes(); root.position.set(0, -70, -300); g.add(root); TOWN.U.uNight.value = 1;
    const rift = FXM.rift(); rift.setState("open"); rift.group.scale.setScalar(38); rift.group.position.set(-40, 75, -560); g.add(rift.group);
    const reye = EP.riftEye(rift); town = { group: root, rift, reye, update(t){ TOWN.U.uTime.value = t; rift.update(t); reye.update(t); } };
  } catch (e) { console.warn("town", e); town = SET.skyline(); town.group.scale.setScalar(9); town.group.position.set(0, -95, -330); g.add(town.group); }
  // stars
  { const n = 1400, P = new Float32Array(n*3); for (let i = 0; i < n; i++){ const a = hash(i, 1)*6.28, e = .08 + hash(i, 2)*.9, r = 2200; P[i*3] = Math.cos(a)*Math.cos(e)*r; P[i*3 + 1] = Math.sin(e)*r; P[i*3 + 2] = Math.sin(a)*Math.cos(e)*r; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); const st = new THREE.Points(geo, new THREE.PointsMaterial({ color: lin("#cfd8ff"), size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })); st.userData.fxOnly = true; g.add(st); g.userData.stars = st; }
  const S = sky(g, "#05070f", "#0f1428", "#2a1f3a", V(0, .35, -1), "#7a4fb0");
  const drift = mist(g, [[0, -55, -160, 420, .5], [-120, -70, -260, 500, .45], [140, -60, -220, 500, .45]], "#6c6488");
  const moon = new THREE.DirectionalLight(lin("#8fa6d8"), .9); moon.position.set(-60, 120, 80); g.add(moon); g.add(moon.target);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 400 });
  g.add(new THREE.HemisphereLight(lin("#3a4466"), lin("#0c0c10"), .55));
  const riftL = new THREE.PointLight(lin("#b05aff"), 3, 700, 1.1); riftL.position.set(0, 80, -300); g.add(riftL);
  const fog = new THREE.FogExp2(lin("#2a2240"), .0011);
  return { group: g, h, town, fog, sky: S, riftL, stars: g.userData.stars, update(t){ drift(t); if (town.update) town.update(t); riftL.intensity = 3 + Math.sin(t*1.3)*.6; } };
};

/* ===================================================== the Collector's eyes, close-up quality =====================================================
   A real eyeball: shader iris (amber, radial fibres, crypts, dark limbal ring, glows in the dark), a vertical slit pupil that
   dilates, a wet blood-dark sclera with veins, a sharp wet highlight; chitin lids that blink; a ridged socket; a small light
   per eye that lights the plates around it. Faces +z, radius 1 (scale it). */
EP.eyeball = () => {
  const mat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPupil: { value: .2 }, uGlow: { value: .9 }, uLook: { value: new THREE.Vector2() } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uPupil, uGlow; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = .5; for (int i = 0; i < 5; i++){ s += a*n2(p); p *= 2.03; a *= .5; } return s; }
      void main(){ vec3 n = normalize(vP); float th = acos(clamp(n.z, -1.0, 1.0)), ph = atan(n.y, n.x); float r = th/.5;
        // sclera: near-black blood red, veins running in from the back, a little brighter round the iris
        float vein = smoothstep(.06, .0, abs(fbm(vec2(ph*3.0, th*6.0)) - .5)) * smoothstep(.55, 1.6, th);
        vec3 col = mix(vec3(.05, .008, .006), vec3(.16, .02, .012), smoothstep(1.3, .7, th)) + vec3(.35, .03, .02)*vein;
        float glow = 0.0;
        if (r < 1.0){ // iris
          float fib = fbm(vec2(ph*14.0, r*2.5)), fib2 = n2(vec2(ph*60.0, r*8.0)), crypt = smoothstep(.62, .75, fbm(vec2(ph*6.0 + 3.0, r*5.0)));
          vec3 ir = mix(vec3(.95, .62, .1), vec3(.45, .16, .01), smoothstep(.2, .95, r)); ir *= .65 + .5*fib + .2*fib2; ir *= 1.0 - .55*crypt;
          ir = mix(ir, vec3(1.0, .82, .35), smoothstep(.42, .18, r)*.5);           // hot collarette round the pupil
          ir *= mix(1.0, .06, smoothstep(.72, .99, r));                            // dark limbal ring
          float edge = smoothstep(1.0, .96, r); col = mix(col, ir, edge); glow = edge*(1.0 - smoothstep(.85, 1.0, r));
          // vertical slit pupil, dilates with uPupil
          vec2 q = n.xy; float w = mix(.045, .2, uPupil), d = (q.x*q.x)/(w*w) + (q.y*q.y)/(.4*.4);
          float pup = smoothstep(1.1, .9, d); col = mix(col, vec3(.004, .002, .001), pup); glow *= 1.0 - pup; }
        // wet highlight + rim: a soft key from above left and a hard window glint
        vec3 N = normalize(vN), L = normalize(vec3(-.5, .7, .6)); vec3 R = reflect(-L, N); float sp = pow(max(dot(R, vV), 0.0), 90.0)*2.5 + pow(max(dot(R, vV), 0.0), 12.0)*.12;
        float fr = pow(1.0 - max(dot(N, vV), 0.0), 3.0)*.25;
        vec3 c = col*(.35 + .65*max(dot(N, L), 0.0)) + col*glow*uGlow + vec3(sp) + vec3(.25, .12, .1)*fr;
        gl_FragColor = vec4(c, 1.0); }` });
  mat.toneMapped = false;
  const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); g.add(ball);
  const chit = new THREE.MeshStandardMaterial({ color: lin("#1b1620"), roughness: .38, metalness: .25 });
  // lids: two shells that close over the ball (rotate round x)
  const lidGeo = new THREE.SphereGeometry(1.07, 40, 16, 0, Math.PI*2, 0, Math.PI/2); const up = new THREE.Group(), lo = new THREE.Group(); g.add(up, lo);
  const ul = new THREE.Mesh(lidGeo, chit); up.add(ul); const ll = new THREE.Mesh(lidGeo, chit); ll.rotation.x = Math.PI; lo.add(ll); // caps over the top and bottom halves
  // socket: a ridged ring of plates and short spines round the eye
  const parts = []; for (let k = 0; k < 18; k++){ const a = k/18*Math.PI*2, rr = 1.18 + (k % 2)*.08;
    parts.push([new THREE.SphereGeometry(.24, 10, 8), M4(Math.cos(a)*rr, Math.sin(a)*rr*.82, -.05, 0, 0, a, 1.3, .55, .8), k % 2 ? "#17121b" : "#201922"]);
    if (k % 6 === 0) parts.push([new THREE.ConeGeometry(.05, .35, 6), M4(Math.cos(a)*(rr + .3), Math.sin(a)*(rr + .3)*.82, .05, 0, 0, a - Math.PI/2), "#2d2533"]); }
  const sock = merged(parts, new THREE.MeshStandardMaterial({ roughness: .45, metalness: .2 })); g.add(sock);
  const light = new THREE.PointLight(lin("#ffb83a"), 0, 4, 2); light.position.set(0, 0, 1.6); g.add(light);
  const S = { open: 1 };
  return { group: g, mat, light, setOpen(k){ S.open = k; },
    update(t, open = S.open, pupil = .2){ mat.uniforms.uTime.value = t; mat.uniforms.uPupil.value = pupil; const o = Math.max(0, Math.min(1, open));
      up.rotation.x = -o*1.05; lo.rotation.x = o*.85;                                           // lids: closed at 0, open at 1
      ball.rotation.set(Math.sin(t*.7)*.05 + (Math.sin(t*2.3) > .97 ? .08 : 0), Math.sin(t*.5 + 1)*.08, 0); // slow drift + small saccades
      mat.uniforms.uGlow.value = .9 + Math.sin(t*1.7)*.15; light.intensity = o*1.6; } };
};

/* ===================================================== the lava eye: the rift's eyeball, and the reindeer's eyes =====================================================
   A ball of molten stripes (black crust, red, orange, white-hot cores) that flow round a vertical slit pupil. The ball does not turn;
   the look direction rotates the texture (uDir: yaw, pitch), so the eye can also be clipped to the rift's almond (uClip, uOpen). */
EP.saccade = (t, seed = 0, hold = .42, snap = .06) => { const i = Math.floor(t/hold), u = Math.min(1, (t - i*hold)/snap), e = u*u*(3 - 2*u);
  const at = k => [(hash(k + seed, 1.7) - .5)*1.3*(hash(k + seed, 9.1) > .25 ? 1 : .2), (hash(k + seed, 3.3) - .5)*.5];
  const a = at(i - 1), b = at(i); return { yaw: a[0] + (b[0] - a[0])*e, pitch: a[1] + (b[1] - a[1])*e }; };
EP.lavaEyeMat = (clip = false) => { const m = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uDir: { value: new THREE.Vector2() }, uOpen: { value: 1 }, uClip: { value: clip ? 1 : 0 }, uHeat: { value: 1 }, uPupil: { value: .08 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uOpen, uClip, uHeat, uPupil; uniform vec2 uDir; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = .5; for (int i = 0; i < 5; i++){ s += a*n2(p); p *= 2.07; a *= .5; } return s; }
      void main(){ vec3 n = normalize(vP);
        if (uClip > .5){ float hw = 1.2, top = .35*uOpen*(1.0 - (vP.x*.62/hw)*(vP.x*.62/hw)); if (abs(vP.y) > top/.62 || vP.z < 0.0) discard; }
        // look direction: rotate the lookup, not the ball
        float cy = cos(uDir.x), sy = sin(uDir.x), cp = cos(uDir.y), sp = sin(uDir.y);
        vec3 q = vec3(cy*n.x - sy*n.z, n.y, sy*n.x + cy*n.z); q = vec3(q.x, cp*q.y - sp*q.z, sp*q.y + cp*q.z);
        float th = acos(clamp(q.z, -1.0, 1.0)), ph = atan(q.y, q.x);
        // molten stripes: bands that wind round the pupil and crawl outward, broken by a slow crust
        float warp = fbm(vec2(ph*2.0, th*3.0 - uTime*.35))*5.0;
        float band = sin(ph*9.0 + warp + th*14.0 - uTime*2.2)*.5 + .5;
        float crust = fbm(vec2(ph*4.0 + 7.0, th*6.0 + uTime*.15));
        float heat = smoothstep(.35, 1.0, band)*(.55 + .6*crust) + smoothstep(.75, .0, th)*.35;                // hotter toward the pupil
        heat *= uHeat;
        vec3 c = mix(vec3(.025, .01, .008), vec3(.55, .05, .01), smoothstep(.1, .4, heat));
        c = mix(c, vec3(1.6, .45, .04), smoothstep(.4, .75, heat)); c = mix(c, vec3(3.0, 2.1, .8), smoothstep(.78, 1.05, heat));
        // slit pupil with a white-hot rim
        float w = uPupil, d = (q.x*q.x)/(w*w) + (q.y*q.y)/(.55*.55); float pup = smoothstep(1.05, .9, d) * step(0.0, q.z);
        float rim = smoothstep(1.6, 1.05, d)*(1.0 - pup)*step(0.0, q.z);
        c += vec3(2.2, 1.0, .25)*rim*.6; c = mix(c, vec3(.0), pup);
        vec3 N = normalize(vN); float spc = pow(max(dot(reflect(-normalize(vec3(-.4, .8, .5)), N), vV), 0.0), 120.0);
        gl_FragColor = vec4(c + vec3(spc)*.8, 1.0); }` }); m.toneMapped = false; return m; };
EP.lavaEye = (clip = false) => { const mat = EP.lavaEyeMat(clip), ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  return { mesh: ball, mat, update(t, seed = 0, hold = .42){ const d = EP.saccade(t, seed, hold); mat.uniforms.uTime.value = t; mat.uniforms.uDir.value.set(d.yaw, d.pitch); } }; };
// put a lava eye into an FXM.rift: the almond fill becomes a glowing rim, the eyeball sits in the opening and darts round
EP.riftEye = (rift) => { const g = rift.group; let open = null; g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === "ShapeGeometry") open = o; });
  const eye = EP.lavaEye(true); eye.mesh.scale.setScalar(.62); eye.mesh.position.set(0, 1.6, -.05); g.add(eye.mesh);
  const outer = new THREE.Shape(); outer.moveTo(-1.3, 0); outer.quadraticCurveTo(0, .82, 1.3, 0); outer.quadraticCurveTo(0, -.82, -1.3, 0);
  const hole = new THREE.Path(); hole.moveTo(-1.2, 0); hole.quadraticCurveTo(0, -.7, 1.2, 0); hole.quadraticCurveTo(0, .7, -1.2, 0); outer.holes.push(hole);
  const rim = new THREE.Mesh(new THREE.ShapeGeometry(outer, 24), TK.glowMat("#ff8a3a", 2.6)); rim.position.set(0, 1.6, .03); g.add(rim);
  return { eye, update(t){ if (open){ open.visible = false; eye.mat.uniforms.uOpen.value = open.scale.y; rim.scale.y = open.scale.y; } eye.update(t, 11, .38); } }; };

/* ===================================================== the reindeer: a gaunt antlered thing that stands on the line and stares =====================================================
   Built from continuous lofted surfaces (no primitive blobs): a starved barrel with ribs, spine ridge, hip and shoulder bones pushing
   through mangy hide; too-long knobbed legs with the hind hocks high and bent back; a long neck; a bare deer skull with deep sockets
   and lava eyes; ragged hide hanging from the belly and throat; antlers with shredded velvet. Faces +z, hooves at y = 0, about 3.9 m tall.
   update(t, look) turns the head toward a point, tilted wrong, with small jerks. */
const loftGeo = (pts, rad, ns = 40, nr = 14) => { const c = new THREE.CatmullRomCurve3(pts), pos = [], uv = [], idx = [], W0 = V(0, 1, 0), W1 = V(0, 0, 1);
  for (let i = 0; i <= ns; i++){ const u = i/ns, p = c.getPointAt(u), T = c.getTangentAt(u), W = Math.abs(T.y) > .9 ? W1 : W0, X = W.clone().cross(T).normalize(), Y = T.clone().cross(X);
    for (let j = 0; j <= nr; j++){ const a = j/nr*Math.PI*2, r = rad(u, a), cx = Math.cos(a)*r, cy = Math.sin(a)*r;
      pos.push(p.x + X.x*cx + Y.x*cy, p.y + X.y*cx + Y.y*cy, p.z + X.z*cx + Y.z*cy); uv.push(j/nr, u); } }
  for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++){ const a = i*(nr + 1) + j, b = a + nr + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; };
const prof = (arr, u) => { const x = u*(arr.length - 1), i = Math.min(arr.length - 2, Math.floor(x)), f = x - i, k = f*f*(3 - 2*f); return arr[i] + (arr[i + 1] - arr[i])*k; };
const ell = (a, w, h) => 1/Math.sqrt((Math.cos(a)/w)**2 + (Math.sin(a)/h)**2);
const gauss = (x, s) => Math.exp(-(x/s)*(x/s));
function mergeUV(list){ const P = [], N = [], U = []; for (const [g0, m4] of list){ const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(m4);
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv; for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); return geo; }
let _hideTex = null, _boneTex = null, _ragTex = null;
const hideTex = () => _hideTex || (_hideTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), im = x.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++){ const m = fbm(i/40, j/40), st = vnoise(i/2.2, j/26), bald = Math.max(0, fbm(i/28 + 9, j/28) - .62)*3;
    const v = 18 + m*26 + st*14, o = (j*256 + i)*4; im.data[o] = v + bald*40; im.data[o + 1] = v*.86 + bald*26; im.data[o + 2] = v*.74 + bald*22; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; })());
const boneTex = () => _boneTex || (_boneTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), im = x.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++){ const m = fbm(i/22, j/22), cr = 1, grime = fbm(i/60 + 3, j/60)*.6 + .4, v = (70 + m*70)*cr*grime + 30, o = (j*256 + i)*4;
    im.data[o] = v; im.data[o + 1] = v*.92; im.data[o + 2] = v*.76; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t; })());
const ragTex = () => _ragTex || (_ragTex = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 256; const x = c.getContext("2d");
  for (let k = 0; k < 26; k++){ const x0 = 4 + hash(k, 1)*56, L = 120 + hash(k, 2)*136, w = 1.5 + hash(k, 3)*3; x.strokeStyle = `rgba(${30 + hash(k, 4)*30},${26 + hash(k, 4)*22},${22 + hash(k, 4)*18},1)`; x.lineWidth = w;
    x.beginPath(); x.moveTo(x0, 0); for (let y = 0; y <= L; y += 16) x.lineTo(x0 + Math.sin(y*.05 + k)*4*(y/L), y); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })());
EP.reindeer = () => { const g = new THREE.Group(); g.name = "reindeer";
  const fur = new THREE.MeshStandardMaterial({ map: hideTex(), bumpMap: hideTex(), bumpScale: .02, roughness: .88, metalness: 0 }); fur.map.repeat.set(2, 5);
  const boneM = new THREE.MeshStandardMaterial({ map: boneTex(), bumpMap: boneTex(), bumpScale: .012, roughness: .7, metalness: 0, color: lin("#e2d9c4") });
  const dark = new THREE.MeshStandardMaterial({ color: lin("#050404"), roughness: 1 });
  const rag = new THREE.MeshStandardMaterial({ map: ragTex(), alphaTest: .4, side: THREE.DoubleSide, roughness: .95 });
  const velvet = rag.clone(); velvet.color = lin("#7d7a66");
  const mesh = (geo, m, parent = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  // torso: one lofted surface, rump to withers
  const spine = [V(0, 2.25, -.98), V(0, 2.33, -.55), V(0, 2.37, -.1), V(0, 2.44, .35), V(0, 2.52, .74)];
  const Wd = [.15, .24, .2, .26, .27, .24, .17], Ht = [.18, .27, .23, .32, .33, .3, .2];
  const torso = loftGeo(spine, (u, a) => { const sa = Math.sin(a), ca = Math.cos(a); let r = ell(a, prof(Wd, u), prof(Ht, u));
    if (sa < 0) r *= 1 - .3*(-sa)*gauss(u - .38, .14);                                                             // starved belly tuck
    if (u > .44 && u < .88) r -= .024*(.5 + .5*Math.cos((u - .44)/.44*9*Math.PI*2))*ca*ca*Math.min(1, (u - .44)*12, (.88 - u)*12)*(sa > -.7 ? 1 : 0); // ribs
    r += (.03 + .022*Math.pow(Math.abs(Math.sin(u*Math.PI*24)), 6))*gauss(a - Math.PI/2, .2);                           // spine ridge, vertebrae
    r += .055*gauss(u - .13, .06)*gauss(Math.abs(a - Math.PI/2) - .8, .22) + .045*gauss(u - .83, .07)*gauss(Math.abs(a - Math.PI/2) - .7, .3); // hip and shoulder bones
    return r; }, 70, 22);
  mesh(torso, fur);
  const rump = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), fur); rump.scale.set(.15, .18, .1); rump.position.set(0, 2.25, -.98); g.add(rump);
  mesh(loftGeo([V(0, 2.3, -1.0), V(0, 2.1, -1.08), V(.02, 1.85, -1.1)], u => .04*(1 - u*.8), 8, 6), fur); // thin tail
  // legs: long, thin, knobbed joints; hind hocks high and bent back
  const leg = (pts, r0) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1])); const joints = L.slice(1, -1).map(l => l/L[L.length - 1]);
    mesh(loftGeo(pts, u => { let r = r0*(1 - .72*Math.pow(u, .55)); for (const j of joints) r += .022*gauss(u - j, .025); return r; }, 48, 10), fur);
    const h = pts[pts.length - 1]; for (const s of [-1, 1]){ const c = new THREE.Mesh(new THREE.ConeGeometry(.032, .11, 7), dark); c.position.set(h.x + s*.022, .05, h.z + .02); c.rotation.x = .25; g.add(c); } };
  for (const s of [-1, 1]){ leg([V(s*.16, 2.3, .58), V(s*.17, 1.55, .64), V(s*.16, .8, .58), V(s*.165, .22, .63), V(s*.17, .07, .68)], .11);
    leg([V(s*.15, 2.32, -.72), V(s*.18, 1.72, -.42), V(s*.16, 1.12, -1.0), V(s*.16, .24, -.84), V(s*.16, .07, -.8)], .12); }
  // ragged hide hanging from the belly
  const RG = []; for (let k = 0; k < 90; k++){ if (hash(k, 10) < .4) continue; const u = .22 + hash(k, 11)*.6, c = new THREE.CatmullRomCurve3(spine).getPointAt(u), hh = prof(Ht, u)*(1 - .3*gauss(u - .38, .14)), L = .08 + Math.pow(hash(k, 12), 2)*.75, w = .04 + hash(k, 13)*.09;
    const pg = new THREE.PlaneGeometry(w, L); pg.translate(0, -L/2, 0); RG.push([pg, M4(c.x + (hash(k, 14) - .5)*prof(Wd, u)*1.3, c.y - hh*.86, c.z, hash(k, 15)*3.1, (hash(k, 16) - .5)*.3, (hash(k, 17) - .5)*.25)]); }
  mesh(mergeUV(RG), rag);
  // neck: long, carried forward, throat skin sagging, vertebrae along the top
  const neck = new THREE.Group(); neck.position.set(0, 2.5, .7); g.add(neck); const NPTS = [V(0, -.05, -.12), V(0, .14, .3), V(0, .12, .72), V(0, -.04, 1.08)];
  mesh(loftGeo(NPTS, (u, a) => { const sa = Math.sin(a); let r = ell(a, .15 - u*.07, .18 - u*.08);
    if (sa < 0) r += .035*(-sa)*gauss(u - .45, .3); r += .022*gauss(a - Math.PI/2, .25)*(.5 + .5*Math.pow(Math.abs(Math.sin(u*Math.PI*7)), 4)); return r; }, 40, 16), fur, neck);
  const NR = []; for (let k = 0; k < 30; k++){ if (hash(k, 20) < .35) continue; const u = .1 + hash(k, 21)*.75, c = new THREE.CatmullRomCurve3(NPTS).getPointAt(u), L = .18 + hash(k, 22)*.4, w = .05 + hash(k, 23)*.06;
    const pg = new THREE.PlaneGeometry(w, L); pg.translate(0, -L/2, 0); NR.push([pg, M4(c.x + (hash(k, 24) - .5)*.12, c.y - (.17 - u*.07), c.z, hash(k, 25)*3.1, 0, (hash(k, 26) - .5)*.3)]); }
  mesh(mergeUV(NR), rag, neck);
  // head: a bare deer skull, deep sockets, long snout, jaw hanging a little open, teeth
  const head = new THREE.Group(); head.position.set(0, -.06, 1.04); head.scale.setScalar(1.6); neck.add(head);
  // skull (deer/bull reference): wide cranium, raised orbit rims, long closed snout taller than wide, flat palate, rounded tip
  const skullPts = [V(0, .03, -.08), V(0, .05, .06), V(0, .01, .22), V(0, -.04, .38), V(0, -.07, .5)];
  mesh(loftGeo(skullPts, (u, a) => { const ca = Math.cos(a), sa = Math.sin(a); let r = ell(a, prof([.09, .125, .1, .06, .042, .03, .02], u), prof([.1, .115, .09, .07, .055, .042, .026], u));
    r -= .05*gauss(u - .3, .07)*gauss(Math.abs(ca) - .8, .25)*(sa > -.2 ? 1 : 0);       // eye sockets
    r -= .016*gauss(u - .55, .12)*gauss(Math.abs(ca) - .9, .3);                         // hollow cheeks
    r += .01*gauss(a - Math.PI/2, .3)*gauss(u - .5, .3);                                // nasal ridge
    if (sa < 0) r *= 1 - .18*(-sa)*Math.min(1, u*2);                                    // flat palate
    return Math.max(.008, r); }, 44, 18), boneM, head);
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), boneM); back.scale.set(.09, .1, .07); back.position.set(0, .03, -.08); head.add(back);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), boneM); tip.scale.set(.022, .025, .028); tip.position.set(0, -.07, .5); head.add(tip);
  const TB = []; for (const s of [-1, 1]){ TB.push([new THREE.TorusGeometry(.034, .009, 6, 18), M4(s*.088, .038, .12, s*1.15), "#b8ad96"]);
    for (let k = 0; k < 6; k++) TB.push([new THREE.BoxGeometry(.011, .012 + hash(k, s)*.006, .022), M4(s*(.036 - k*.002), -.078, .03 + k*.026, 0, 0, s*.1), "#3a3128"]); }   // upper molar rows
  head.add(merged(TB, new THREE.MeshStandardMaterial({ roughness: .7 })));
  // lower jaw: two thin mandible bars, the ramus rising behind to the hinge under the ear, meeting at the chin; worn molars, small front teeth
  const jaw = new THREE.Group(); jaw.position.set(0, -.04, -.03); jaw.rotation.x = .12; head.add(jaw);
  for (const s of [-1, 1]) mesh(loftGeo([V(s*.075, 0, 0), V(s*.074, -.05, 0), V(s*.066, -.085, .05), V(s*.042, -.08, .27), V(s*.012, -.06, .44)],
    (u, a) => ell(a, .011, u < .2 ? .032 - u*.05 : .024 - u*.01), 36, 10), boneM, jaw);
  const LT = []; for (const s of [-1, 1]){ for (let k = 0; k < 6; k++) LT.push([new THREE.BoxGeometry(.01, .011 + hash(k, s + 5)*.006, .022), M4(s*(.046 - k*.003), -.06, .07 + k*.026, 0, 0, -s*.1), "#3a3128"]);
    for (let k = 0; k < 2; k++) LT.push([new THREE.BoxGeometry(.006, .024, .004), M4(s*(.005 + k*.008), -.05, .445, 0, -.9), "#cbbf9f"]); }
  jaw.add(merged(LT, new THREE.MeshStandardMaterial({ roughness: .6 })));

  for (const s of [-1, 1]){ const hole = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), dark); hole.position.set(s*.086, .035, .115); head.add(hole);
    const ear = new THREE.Mesh(loftGeo([V(s*.08, .07, -.04), V(s*.15, .03, -.1), V(s*.19, -.08, -.12)], u => .035*(1 - u*.85), 10, 6), fur); head.add(ear); }
  // eyes: lava balls deep in the sockets, with a light
  const eyes = [-1, 1].map(s => { const e = EP.lavaEye(false); e.mesh.scale.setScalar(.022); e.mesh.position.set(s*.084, .036, .12); e.mat.uniforms.uPupil.value = .12; head.add(e.mesh); return e; });
  const eyeL = new THREE.PointLight(lin("#ff6a1a"), 2.4, 3.5, 2); eyeL.position.set(0, .05, .3); head.add(eyeL);
  // the glare: two hot sprites that read from 25 m away (the lava balls alone are a few pixels there)
  const gTex = (typeof FX !== "undefined" && FX.glowTex) ? FX.glowTex() : null;
  const glare = [-1, 1].map(s => { const m = new THREE.SpriteMaterial({ map: gTex, color: new THREE.Color(1.0, .42, .08), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const sp = new THREE.Sprite(m); sp.position.set(s*.086, .036, .15); sp.scale.setScalar(.3); sp.renderOrder = 5; head.add(sp);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: gTex, color: new THREE.Color(1.0, .85, .5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    core.position.copy(sp.position); core.scale.setScalar(.09); core.renderOrder = 6; head.add(core); return [sp, core]; });
  // antlers: tapered branching tines, wide and tall, asymmetric, with velvet hanging in shreds
  const AP = [], VL = []; const branch = (p, dir, len, r, depth, seed) => { const pts = [p.clone()]; let d = dir.clone(), q = p.clone();
      for (let k = 1; k <= 5; k++){ d.add(V((hash(seed, k) - .5)*.4, .1, (hash(seed, k + 9) - .5)*.28)).normalize(); q = q.clone().addScaledVector(d, len/5); pts.push(q); }
      AP.push([loftGeo(pts, u => r*(1 - u*.75) + .006*gauss(u, .08), 12, 7), new THREE.Matrix4(), depth > 1 ? "#4a4236" : "#2f2a23"]);
      if (hash(seed, 77) > .45){ const at = pts[1 + Math.floor(hash(seed, 78)*3)], L = .12 + hash(seed, 79)*.3, pg = new THREE.PlaneGeometry(.05, L); pg.translate(0, -L/2, 0); VL.push([pg, M4(at.x, at.y, at.z, hash(seed, 80)*3.1)]); }
      if (depth > 0){ const kids = depth > 1 ? 3 : 2; for (let c = 0; c < kids; c++){ const at = pts[2 + c % 3], nd = d.clone().add(V((hash(seed, c + 20) - .5)*1.4, .6 + hash(seed, c + 30)*.6, (hash(seed, c + 40) - .2)*.8)).normalize();
        branch(at, nd, len*(.5 + hash(seed, c + 50)*.2), r*.62, depth - 1, seed*3 + c + 1); } } };
  for (const s of [-1, 1]) branch(V(s*.06, .12, -.02), V(s*.75, .7, -.2).normalize(), .8, .02, 3, s > 0 ? 7 : 13);
  head.add(merged(AP, new THREE.MeshStandardMaterial({ roughness: .85 }))); mesh(mergeUV(VL), velvet, head);
  const tmp = new THREE.Vector3(), body = g.children[0];
  return { group: g, head, neck, eyes,
    update(t, look){ // breathing, the head turned toward a point and tilted wrong, a small jerk now and then
      body.scale.y = 1 + Math.sin(t*1.3)*.008;
      let yaw = 0, pitch = 0; if (look){ g.worldToLocal(tmp.copy(look)); const dx = tmp.x - neck.position.x, dz = tmp.z - neck.position.z; yaw = Math.atan2(dx, dz); pitch = -Math.atan2(tmp.y - 3.2, Math.hypot(dx, dz))*.6; }
      const jerk = Math.floor(t*1.7), j = hash(jerk, 4.4) > .6 ? (hash(jerk, 5.5) - .5)*.6 : 0;
      neck.rotation.set(-.1 + pitch*.5, yaw*.55, 0); head.rotation.set(pitch*.5 + .25, yaw*.45, .32 + j);
      jaw.rotation.x = .1 + Math.max(0, Math.sin(t*.9))*.07;
      eyes.forEach(e => e.update(t, 30, .3));
      const fl = .85 + Math.sin(t*7.3)*.08 + Math.sin(t*19.1)*.05; glare.forEach(([sp, core]) => { sp.scale.setScalar(.3*fl); sp.material.opacity = .8*fl; core.scale.setScalar(.09*fl); }); } };
};

})();
