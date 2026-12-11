/* ============================================================
   KONOHA VILLAGE (KV0) — the walkable Hidden Leaf.
   World: x east, z south, y up, metres. Great Gate in the south (z +205), Hokage Rock in the north (z -200),
   Main Street runs gate → Hokage Building. The red wall rings the village at r 210; the Valley of the
   Tailed Beasts lies outside the east gate. Naruto is the player; everyone else is somewhere, doing something.
============================================================ */
const VIL = APP.modes.vil = (() => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .1, 4000);
  scene.fog = new THREE.Fog(0xffffff, 160, 950);
  let L = null, built = false;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rng = seed => { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; };
  const hash = (x, z) => { const s = Math.sin(x*127.1 + z*311.7)*43758.5453; return s - Math.floor(s); };
  const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf*xf*(3 - 2*xf), v = zf*zf*(3 - 2*zf);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return (a + (b - a)*u + (c - a)*v + (a - b - c + d)*u*v)*2 - 1; };
  const fbm = (x, z) => vnoise(x, z)*.6 + vnoise(x*2.1 + 5, z*2.1 - 3)*.28 + vnoise(x*4.3 - 9, z*4.3 + 2)*.12;

  /* ---------- KV1 layout ---------- */
  const WALL_R = 210, VAL = { x: 380, z: 10, r: 135 };
  const ROADS = [ // [x1,z1,x2,z2,halfWidth]
    [0, 232, 0, -96, 6.5],                                    // Main Street (gate -> Hokage plaza)
    [-172, 140, 172, 140, 4], [-186, 70, 186, 70, 4.5], [-190, 0, 196, 0, 4], [-172, -60, 172, -60, 4],
    [-100, -112, -100, 150, 3.5], [100, -112, 100, 150, 3.5], [-160, -70, -160, 110, 3], [160, -70, 160, 120, 3],
    [196, 0, 250, 6, 4], [250, 6, VAL.x - 60, 10, 4],          // east gate road to the valley
    [-40, -96, 40, -96, 11],                                   // Hokage plaza
  ];
  const RING = { r: 194, w: 3.2 };
  const segDist = (px, pz, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx*dx + dz*dz, t = clamp(((px - s[0])*dx + (pz - s[1])*dz)/L2, 0, 1); return Math.hypot(px - s[0] - dx*t, pz - s[1] - dz*t); };
  const roadDist = (x, z) => { let d = 1e9; for (const s of ROADS) d = Math.min(d, segDist(x, z, s) - s[4]); d = Math.min(d, Math.abs(Math.hypot(x, z) - RING.r) - RING.w); return d; };
  function H(x, z){
    const r = Math.hypot(x, z);
    let h = ss(222, 330, r)*(14 + fbm(x*.008, z*.008)*12) + ss(330, 700, r)*40*(1 + fbm(x*.004 + 3, z*.004)*.6);
    const back = ss(-196, -232, z)*(1 - ss(90, 170, Math.abs(x)));      // plateau above the Hokage Rock
    h = Math.max(h, back*(44 + fbm(x*.02, z*.02)*3));
    const dv = Math.hypot(x - VAL.x, z - VAL.z); h *= ss(VAL.r - 20, VAL.r + 60, dv);   // the beasts' meadow
    h += ss(VAL.r - 10, VAL.r + 40, dv)*(1 - ss(VAL.r + 40, VAL.r + 140, dv))*10*(r > 240 ? 1 : 0);
    const de = segDist(x, z, [196, 0, VAL.x - 60, 10]); h *= ss(8, 30, de);
    return h;
  }
  const PLACES = [
    { id: "gate", name: "The Great Gate", jp: "あ・ん", sub: "Izumo and Kotetsu keep the sign-in book", x: 0, z: 200, r: 26 },
    { id: "ichiraku", name: "Ichiraku Ramen", jp: "一楽", sub: "Teuchi's broth has simmered since four", x: 12, z: 92, r: 16 },
    { id: "main", name: "Main Street", jp: "大通り", sub: "Shops, lanterns and everyone you know", x: 0, z: 120, r: 30 },
    { id: "market", name: "Market Street", jp: "商店街", sub: "Flowers, barbecue and dango", x: -40, z: 70, r: 30 },
    { id: "hokage", name: "Hokage Building", jp: "火影室", sub: "Lady Tsunade is 'reviewing documents'", x: 0, z: -105, r: 26 },
    { id: "rock", name: "Hokage Rock", jp: "火影岩", sub: "Climb it. The view is the whole village", x: 0, z: -205, r: 60 },
    { id: "academy", name: "Ninja Academy", jp: "忍者学校", sub: "Iruka-sensei and the swing tree", x: -60, z: -80, r: 26 },
    { id: "hospital", name: "Konoha Hospital", jp: "木ノ葉病院", sub: "Sakura's ten-minute break", x: -120, z: -30, r: 22 },
    { id: "hyuga", name: "Hyuga Compound", jp: "日向", sub: "Mind the koi", x: -175, z: 30, r: 26 },
    { id: "uchiha", name: "Uchiha District", jp: "うちは", sub: "Quiet streets under the fan crest", x: 175, z: 40, r: 30 },
    { id: "training", name: "Training Ground Three", jp: "第三演習場", sub: "Three posts and a memorial stone", x: 135, z: -95, r: 26 },
    { id: "cloud", name: "Cloud-Watching Hill", jp: "雲見の丘", sub: "Shikamaru's favourite waste of time", x: -140, z: -120, r: 22 },
    { id: "valley", name: "Valley of the Tailed Beasts", jp: "尾獣の谷", sub: "Nine friends, one meadow", x: VAL.x, z: VAL.z, r: VAL.r },
    { id: "forest", name: "Forest of Konoha", jp: "木ノ葉の森", sub: "The trees that gave the village its name", x: -320, z: -60, r: 90 },
  ];

  /* ---------- KV2 colliders: boxes and cylinders with tops you can stand on ---------- */
  const COL = [], GRID = new Map(), CELL = 24;
  function addCol(c){ COL.push(c); const r = c.r || 0, x0 = c.x0 ?? c.x - r, x1 = c.x1 ?? c.x + r, z0 = c.z0 ?? c.z - r, z1 = c.z1 ?? c.z + r;
    for (let i = Math.floor(x0/CELL); i <= Math.floor(x1/CELL); i++) for (let j = Math.floor(z0/CELL); j <= Math.floor(z1/CELL); j++){ const k = i + "," + j; if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(c); } }
  const colsAt = (x, z) => GRID.get(Math.floor(x/CELL) + "," + Math.floor(z/CELL)) || [];
  function inside(c, x, z, pad = 0){ if (c.r) return Math.hypot(x - c.x, z - c.z) < c.r + pad; return x > c.x0 - pad && x < c.x1 + pad && z > c.z0 - pad && z < c.z1 + pad; }
  function groundAt(x, z, y = 1e9){ let g = H(x, z); for (const c of colsAt(x, z)) if (inside(c, x, z) && c.top <= y + .6 && c.top > g) g = c.top; return g; }
  function colFromBox(bb, o = {}){ const s = o.shrink ?? .9, cx = (bb.min.x + bb.max.x)/2, cz = (bb.min.z + bb.max.z)/2, hx = (bb.max.x - bb.min.x)/2*s, hz = (bb.max.z - bb.min.z)/2*s;
    const top = bb.min.y + (bb.max.y - bb.min.y)*(o.topK ?? .82);
    if (o.round) addCol({ x: cx, z: cz, r: Math.min(hx, hz), top }); else addCol({ x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, top }); }

  /* ---------- KV3 baking: merge toon meshes per 64 m cell (one mesh + one ink per cell) ---------- */
  const staticRoot = new THREE.Group();
  function mergeGeos(items){
    let nv = 0, ni = 0; for (const it of items){ nv += it.g.attributes.position.count; ni += it.g.index ? it.g.index.count : it.g.attributes.position.count; }
    const P = new Float32Array(nv*3), N = new Float32Array(nv*3), Cc = new Float32Array(nv*3), O = new Float32Array(nv*3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let vo = 0, io = 0;
    for (const it of items){ const g = it.g, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, o = g.attributes.onormal; nm.getNormalMatrix(it.m);
      for (let i = 0; i < p.count; i++){ const k = (vo + i)*3; v.fromBufferAttribute(p, i).applyMatrix4(it.m); P[k] = v.x; P[k + 1] = v.y; P[k + 2] = v.z;
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N[k] = v.x; N[k + 1] = v.y; N[k + 2] = v.z;
        if (o) v.fromBufferAttribute(o, i).applyMatrix3(nm).normalize(); O[k] = v.x; O[k + 1] = v.y; O[k + 2] = v.z;
        if (c){ Cc[k] = c.getX(i); Cc[k + 1] = c.getY(i); Cc[k + 2] = c.getZ(i); } else Cc[k] = Cc[k + 1] = Cc[k + 2] = 1; }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < p.count; i++) I[io + i] = vo + i;
      vo += p.count; io += g.index ? g.index.count : p.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.BufferAttribute(P, 3)); out.setAttribute("normal", new THREE.BufferAttribute(N, 3)); out.setAttribute("color", new THREE.BufferAttribute(Cc, 3)); out.setAttribute("onormal", new THREE.BufferAttribute(O, 3)); out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
  }
  function bake(){
    staticRoot.updateMatrixWorld(true);
    const cells = new Map(), keep = [];
    staticRoot.traverse(o => {
      if (o.isSprite){ keep.push(o); return; }
      if (!o.isMesh) return;
      if (o.material && o.material.isShaderMaterial && o.parent && o.parent.material === TK.flat) return; // ink children: rebuilt from merged geometry
      if (o.material === TK.flat && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.color){ const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), k = Math.floor(p.x/64) + "," + Math.floor(p.z/64), ink = !!(o.userData.ink || o.children.some(c => c.material && c.material.isShaderMaterial));
        const key = k + (ink ? "i" : "n"); if (!cells.has(key)) cells.set(key, { ink, items: [] }); cells.get(key).items.push({ g: o.geometry, m: o.matrixWorld.clone() }); }
      else keep.push(o);
    });
    for (const o of keep){ if (o.material === TK.flat) continue; scene.attach(o); }
    let calls = 0;
    for (const { ink, items } of cells.values()){
      for (let i = 0; i < items.length; i += 60){ const g = mergeGeos(items.slice(i, i + 60)); const m = new THREE.Mesh(g, TK.flat); m.castShadow = m.receiveShadow = true; scene.add(m); calls++;
        if (ink){ const k = new THREE.Mesh(g, TK.outline(false, .0016)); m.add(k); calls++; } }
    }
    scene.remove(staticRoot); return calls;
  }

  /* ---------- KV4 model placement ---------- */
  const byId = id => MODELS.find(m => m.id === id);
  const byPrefix = p => MODELS.filter(m => m.id.startsWith(p));
  const live = []; // animated models (update when near)
  function place(id, x, z, yaw = 0, o = {}){
    const m = typeof id === "string" ? byId(id) : id; if (!m) return null;
    let inst; try { inst = m.build(o.seed || 1); } catch (e) { console.warn("build failed", m.id, e); return null; }
    const g = inst.group;
    g.position.set(x, o.y ?? H(x, z), z); g.rotation.y = yaw; if (o.scale) g.scale.setScalar(o.scale);
    (o.live ? scene : staticRoot).add(g);
    if (o.live) live.push(inst);
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g); inst.bb = bb;
    if (o.col !== false) colFromBox(bb, o.colOpt || {});
    inst.meta = m; return inst;
  }

  /* ---------- KV5 the ground, the roads, the wall ---------- */
  function buildTerrain(){
    const S = 1800, N = 300, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI/2); g.translate(80, 0, 0);
    const p = g.attributes.position, col = new Float32Array(p.count*3), c = new THREE.Color();
    const dirt = TK.lin("#D4BB8E"), earth = TK.lin("#C9AE80"), grass = TK.lin("#86B35A"), grass2 = TK.lin("#6E9E4C"), forest = TK.lin("#5C8A45"), rock = TK.lin("#B98E62"), meadow = TK.lin("#9CC566");
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), h = H(x, z); p.setY(i, h);
      const r = Math.hypot(x, z), n = fbm(x*.03, z*.03);
      if (r < WALL_R - 4) c.copy(n > .2 ? grass : n > -.05 ? earth : dirt);
      else c.copy(n > 0 ? forest : grass2);
      if (Math.hypot(x - VAL.x, z - VAL.z) < VAL.r) c.copy(n > .25 ? grass : meadow);
      if (h > 30 && z < -190) c.lerp(rock, .25);
      col[i*3] = c.r; col[i*3 + 1] = c.g; col[i*3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TK.grad })); m.material.toneMapped = false; m.receiveShadow = true; scene.add(m);
  }
  function buildRoads(){
    const parts = [];
    const strip = (s, w, y, colr) => { const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz); const g = new THREE.PlaneGeometry(w*2, len + w*1.2, 1, Math.max(1, Math.round(len/8))); g.rotateX(-Math.PI/2); g.rotateY(Math.atan2(dx, dz)); g.translate((s[0] + s[2])/2, 0, (s[1] + s[3])/2);
      const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, H(pp.getX(i), pp.getZ(i)) + y); parts.push([g, colr]); };
    for (const s of ROADS){ strip(s, s[4] + .7, .03, "#B2946A"); strip(s, s[4], .06, s[4] > 8 ? "#E0CBA0" : "#D9BF93"); }
    const ring = (r, w, y, colr) => { const g = new THREE.RingGeometry(r - w, r + w, 220, 1); g.rotateX(-Math.PI/2); g.translate(0, y, 0); parts.push([g, colr]); };
    ring(RING.r, RING.w + .6, .03, "#B2946A"); ring(RING.r, RING.w, .06, "#D9BF93");
    const disc = (x, z, r, colr, y) => { const g = new THREE.CircleGeometry(r, 40); g.rotateX(-Math.PI/2); g.translate(x, y, z); parts.push([g, colr]); };
    disc(0, -92, 22, "#CDB892", .07); disc(0, 205, 16, "#CDB892", .07);
    const m = TK.mesh(parts, { ink: false }); m.castShadow = false; m.material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TK.grad, polygonOffset: true, polygonOffsetFactor: -2 }); m.material.toneMapped = false; scene.add(m);
  }
  function buildWall(){ // red-terracotta perimeter with a cream band; gaps for the south and east gates
    const prof = [[WALL_R - 1.4, 0], [WALL_R - 1.4, 8.5], [WALL_R - 1.8, 8.5], [WALL_R - 1.8, 9.4], [WALL_R + 1.8, 9.4], [WALL_R + 1.8, 8.5], [WALL_R + 1.4, 8.5], [WALL_R + 1.4, 0]].reverse().map(p => new THREE.Vector2(p[0], p[1]));
    const gap = 15/WALL_R, eg = 9/WALL_R, parts = [];
    const colFn = v => (v.y > 8.4 ? "#7A3A2C" : v.y > 6.6 && v.y < 7.6 ? "#EADFC4" : v.y < .6 ? "#8E4A36" : "#B5533A");
    parts.push([new THREE.LatheGeometry(prof, 60, gap, Math.PI/2 - eg - gap), colFn]);
    parts.push([new THREE.LatheGeometry(prof, 260, Math.PI/2 + eg, Math.PI*2 - (Math.PI/2 + eg) - gap), colFn]);
    const r = rng(9); for (let a = .25; a < Math.PI*2 - .2; a += .16 + r()*.14){ if (Math.abs(a - Math.PI/2) < .08) continue; // white crest discs, irregular
      const x = Math.sin(a)*(WALL_R + 1.43), z = Math.cos(a)*(WALL_R + 1.43);
      const g = new THREE.CircleGeometry(1.4, 20); g.translate(0, 4.6, 0); g.rotateY(a); g.translate(x, 0, z); parts.push([g, "#EADFC4"]);
      const s = new THREE.RingGeometry(.5, .78, 16, 1, 0, 4.6); s.translate(0, 4.6, .02); s.rotateY(a); s.translate(x, 0, z); parts.push([s, "#B5533A"]); }
    scene.add(TK.mesh(parts));
    for (let a = 0; a < Math.PI*2; a += 3/WALL_R){ if (a < gap || a > Math.PI*2 - gap || Math.abs(a - Math.PI/2) < eg) continue; addCol({ x: Math.sin(a)*WALL_R, z: Math.cos(a)*WALL_R, r: 2.2, top: 9.4 }); }
  }

  /* ---------- KV6 trees: instanced cloud broadleaf + layered pines; ink only near the village ---------- */
  function treeGeos(){
    const broad = new TK.Acc(), pine = new TK.Acc();
    broad.add(TK.tube([[0, 0, 0], [.2, 2.6, .1], [-.1, 4.6, 0]], t => [.45*(1 - t*.55), .45*(1 - t*.55)], 7, { seg: 5 }), "#7A5638", 0);
    const r = rng(4); for (let i = 0; i < 7; i++){ const a = i/7*Math.PI*2, rr = i ? 1.9 : 0, y = i ? 5.2 + r()*1.4 : 7.2; broad.add(TK.ellip([Math.cos(a)*rr, y, Math.sin(a)*rr], 2.4, 2.0, 2.4, 10, 7), v => (v.y > y + .6 ? "#8CC25A" : "#6FA548"), 0); }
    pine.add(TK.tube([[0, 0, 0], [0, 9, 0]], t => [.38*(1 - t*.7), .38*(1 - t*.7)], 6, { seg: 3 }), "#6B4A32", 0);
    for (let i = 0; i < 4; i++){ const y = 2.4 + i*2.1, rr = 3.1 - i*.62; pine.add(TK.xf(new THREE.ConeGeometry(rr, 3.4, 9, 1), [0, y + 1.4, 0]), v => (v.y > y + 1.6 ? "#4E8A4E" : "#3C7242"), 0); }
    return [broad.geometry(false), pine.geometry(false)];
  }
  function buildForest(){
    const [gb, gp] = treeGeos(), r = rng(21), near = [[], []], far = [[], []];
    const ok = (x, z) => { const rr = Math.hypot(x, z); if (rr < WALL_R + 8) return false; if (Math.hypot(x - VAL.x, z - VAL.z) < VAL.r - 10) return false; if (segDist(x, z, [196, 0, VAL.x - 60, 10]) < 10) return false; if (segDist(x, z, [0, 200, 0, 420]) < 10) return false; if (Math.abs(x) < 70 && z < -180 && z > -232) return false; return true; };
    for (let i = 0; i < 5200; i++){ const a = r()*Math.PI*2, rr = WALL_R + 10 + Math.pow(r(), .7)*560, x = Math.sin(a)*rr + 80*(r() - .5), z = Math.cos(a)*rr; if (!ok(x, z)) continue; if (fbm(x*.01, z*.01) < -.25 && rr > 300) continue;
      const s = .8 + r()*.7, type = (z < -180 || r() < .45) ? 1 : 0; (rr < WALL_R + 60 ? near : far)[type].push([x, H(x, z) - .2, z, r()*6.3, s]); }
    const parks = [[-140, -120, 22], [-60, 100, 16], [60, -30, 14], [-120, 110, 18], [130, 120, 16], [-30, -150, 18], [150, -40, 12], [-175, 60, 14], [90, 180, 14]];
    for (const [px, pz, pr] of parks) for (let i = 0; i < pr*.9; i++){ const a = r()*6.28, d = Math.sqrt(r())*pr, x = px + Math.cos(a)*d, z = pz + Math.sin(a)*d; if (roadDist(x, z) < 3 || Math.hypot(x - (-140), z - (-120)) < 6) continue; near[r() < .7 ? 0 : 1].push([x, H(x, z), z, r()*6.3, .55 + r()*.5]); reserve(x, z, 2.5); }
    const mk = (geo, list, ink) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, TK.flat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach((t, i) => { e.set(0, t[3], 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(t[0], t[1], t[2]), q, new THREE.Vector3(t[4], t[4]*(.9 + (i % 5)*.05), t[4])); im.setMatrixAt(i, m4); });
      im.castShadow = true; im.receiveShadow = true; scene.add(im);
      if (ink){ const k = new THREE.InstancedMesh(geo, TK.outline(false, .0016), list.length); for (let i = 0; i < list.length; i++){ im.getMatrixAt(i, m4); k.setMatrixAt(i, m4); } scene.add(k); }
      for (const t of list) if (Math.hypot(t[0], t[2]) < WALL_R + 70) addCol({ x: t[0], z: t[2], r: .5*t[4], top: H(t[0], t[2]) + 7*t[4] }); };
    mk(gb, near[0], true); mk(gp, near[1], true); mk(gb, far[0], false); mk(gp, far[1], false);
  }

  /* ---------- KV7 the town: landmarks, then homes along the streets and inside the blocks ---------- */
  const SITES = [ // id, x, z, yaw, opts
    ["hokage_rock", 0, -205, 0, { y: 0, colOpt: { topK: 1, shrink: .95 } }],
    ["hokage_building", 0, -122, 0, { colOpt: { round: true, topK: .75 } }],
    ["great_gate", 0, 207, 0, { col: false }],
    ["ichiraku", 13, 92, -Math.PI/2, { colOpt: { shrink: .6, topK: .95 } }],
    ["academy", -62, -86, 0, {}],
    ["hospital", -122, -30, Math.PI/2, {}],
    ["yamanaka_flowers", -15, 38, Math.PI/2, {}], ["bbq_q", 16, 28, -Math.PI/2, {}], ["tea_shop", -14, 152, Math.PI/2, {}], ["weapon_shop", 16, 162, -Math.PI/2, {}],
    ["nin_lantern", 26, 118, -Math.PI/2, { colOpt: { shrink: .5 } }],
    ["hyuga_gate", -168, 30, Math.PI/2, {}], ["uchiha_gate", 168, 40, -Math.PI/2, {}], ["naka_shrine", 186, -16, -Math.PI/2, {}],
    ["training_ground", 135, -95, -.4, { col: false }],
    ["market_stall", -34, 78, Math.PI, {}], ["market_stall", -52, 62, 0, { seed: 2 }], ["market_stall", -70, 79, Math.PI, { seed: 3 }], ["market_stall", 46, 79, Math.PI, { seed: 4 }],
    ["shop_row", 16, 52, -Math.PI/2, {}], ["shop_row", -16, 120, Math.PI/2, { seed: 2 }], ["shop_row", 16, 186, -Math.PI/2, { seed: 3 }], ["shop_row", -16, 186, Math.PI/2, { seed: 4 }],
    ["notice_board", 10, 194, -Math.PI/2, { col: false }], ["swing_tree", -48, -66, 0, { col: false }],
  ];
  const HOUSE_TYPES = [["house_round", .26], ["house_block", .34], ["house_wood", .3], ["apartment", .1]];
  const reserved = [];
  function reserve(x, z, r){ reserved.push([x, z, r]); }
  function freeAt(x, z, r){ if (roadDist(x, z) < r*.75 + 1) return false; for (const q of reserved) if (Math.hypot(x - q[0], z - q[1]) < r + q[2]) return false; return Math.hypot(x, z) < WALL_R - r - 6; }
  function pickHouse(r){ const t = r(); let acc = 0; for (const [p, w] of HOUSE_TYPES){ acc += w; if (t < acc){ const ms = byPrefix(p); if (ms.length) return ms[Math.floor(r()*ms.length)]; } } const any = byPrefix("house"); return any[Math.floor(r()*any.length)]; }
  function buildTown(){
    reserve(0, -205, 70); reserve(0, -96, 26); reserve(-140, -120, 22); reserve(135, -95, 22); reserve(0, 205, 22); reserve(120, -150, 18);
    for (const [id, x, z, yaw, o] of SITES){ const inst = place(id, x, z, yaw, o); if (inst){ const s = inst.bb.getSize(new THREE.Vector3()); reserve(x, z, Math.max(s.x, s.z)*.55); if (id === "ichiraku") VIL.ichiraku = inst; if (inst.update) live.push(inst); } else reserve(x, z, 8); }
    if (!byPrefix("house").length && !byPrefix("apartment").length) return;
    const r = rng(77), homes = [];
    for (const s of ROADS.slice(0, 9)){ const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz), ux = dx/len, uz = dz/len;
      for (const side of [-1, 1]) for (let t = 6 + r()*6; t < len - 6; t += 10 + r()*9){ if (r() < .14) continue;
        const off = s[4] + 6 + r()*2.5, nx = -uz*side, nz = ux*side, x = s[0] + ux*t + nx*off, z = s[1] + uz*t + nz*off, rad = 5.4;
        if (!freeAt(x, z, rad)) continue; homes.push([x, z, Math.atan2(-nx, -nz)]); reserve(x, z, rad); } }
    for (let i = 0; i < 3000 && homes.length < 270; i++){ const a = r()*6.283, d = Math.sqrt(r())*(WALL_R - 12), x = Math.sin(a)*d, z = Math.cos(a)*d, rad = 5.2 + r()*1.5; if (!freeAt(x, z, rad)) continue; homes.push([x, z, Math.floor(r()*4)*Math.PI/2]); reserve(x, z, rad); }
    for (const [x, z, yaw] of homes){ const m = pickHouse(r); if (!m) continue; place(m, x, z, Math.round(yaw/(Math.PI/2))*Math.PI/2, { seed: 1 + Math.floor(r()*997), colOpt: { round: m.id.startsWith("house_round"), topK: .78 } }); }
    const lantern = byId("street_lantern"), pole = byId("power_pole");
    if (lantern) for (let z = 190; z > -80; z -= 14 + r()*6) for (const s of [-1, 1]){ const x = s*(7.6 + r()*.6); place(lantern, x, z + (r() - .5)*3, s > 0 ? -Math.PI/2 : Math.PI/2, { col: false }); }
    if (pole) for (const s of ROADS.slice(1, 5)){ for (let x = s[0] + 10; x < s[2] - 10; x += 22 + r()*8){ if (Math.abs(x) < 10) continue; place(pole, x, s[1] - s[4] - 1.2, 0, { col: false }); } }
    for (const id of ["crates", "pots", "bench", "vending", "cart", "water_tank"]){ const m = byId(id); if (!m) continue; for (let i = 0, n = 0; i < 400 && n < 20; i++){ const a = r()*6.283, d = 20 + Math.sqrt(r())*170, x = Math.sin(a)*d, z = Math.cos(a)*d; const rd = roadDist(x, z); if (rd < .8 || rd > 3.2) continue; n++; place(m, x, z, r()*6.28, { seed: i + 1, col: false }); } }
  }

  /* ---------- KV8 people: stations, walkers ---------- */
  const STATIONS = { // id: [x, z, yaw, action]
    teuchi: [15.6, 92, -Math.PI/2, "cook"], ayame: [15.4, 89.4, -Math.PI/2, "talk"], choji: [9.2, 90.8, Math.PI/2, "eat"],
    hinata: [22, 108, -2.4, "idle"], sakura: [-106, -30, Math.PI/2, "heal"], kakashi: [131, -88, .4, "read"], sasuke: [141, -103, -.8, "chidori"],
    shikamaru: [-140, -120, 0, "lie"], ino: [-7, 37, Math.PI/2, "flowers"], kiba: [62, 146, Math.PI, "crouch"], shino: [-60, 100, .5, "bugs"],
    neji: [-156, 30, Math.PI/2, "byakugan"], tenten: [127, -101, .9, "throw"], asuma: [24, 22, -Math.PI/2, "pipe"], kurenai: [-8, 146, Math.PI/2, "talk"],
    iruka: [-60, -68, 0, "talk"], yamato: [-80, -70, .6, "handsign"], sai: [8, -84, Math.PI, "paint"], tsunade: [-6, -100, 0, "drink"], shizune: [-10, -98, .3, "bow"],
    jiraiya: [110, -136, -.6, "summon"], hiruzen: [6, -99, -.2, "pipe"], minato: [6, -212, 0, "idle"], kushina: [12, -211, -.2, "talk"],
    itachi: [172, 62, -Math.PI/2, "sharingan"], gaara: [-10, 178, Math.PI, "sand"], temari: [-14, 175, 2.6, "fan"], kankuro: [-5, 175, -2.8, "handsign"],
    hiashi: [-182, 22, Math.PI/2, "gentle"], hanabi: [-178, 34, Math.PI/2, "byakugan"], izumo: [11, 200, -Math.PI/2, "sit"], kotetsu: [11, 197, -Math.PI/2, "talk"],
    villager_merchant: [-34, 74, Math.PI, "talk"], villager_farmer: [-52, 66, 0, "talk"], villager_shopgirl: [11, 52, -Math.PI/2, "talk"], villager_kid2: [-50, -64, -.5, "cheer"],
  };
  const WALKS = {
    lee: { loop: ringLoop(RING.r, 0), speed: 7, act: "run" }, gai: { loop: ringLoop(RING.r, .5), speed: 7.4, act: "run" },
    konohamaru: { loop: [[3, 170], [3, 20], [-90, 4], [-90, 66], [3, 74]], speed: 5, act: "run" },
    villager_grandma: { loop: [[-4, 130], [-4, 60], [-60, 66], [-60, 74], [-4, 74]], speed: .9, act: "walk" },
    villager_kid1: { loop: [[-40, -64], [-70, -64], [-70, -56], [-40, -56]], speed: 3.6, act: "run" },
  };
  function ringLoop(r, a0){ const out = []; for (let i = 0; i < 40; i++){ const a = a0 + i/40*Math.PI*2; out.push([Math.sin(a)*r, Math.cos(a)*r]); } return out; }
  const people = [], beastsLive = [];
  function spawnPeople(){
    const chars = MODELS.filter(m => m.kind === "character" && m.id !== "naruto");
    const r = rng(5); let spare = 0;
    for (const m of chars){
      let rig; try { rig = m.build(); } catch (e) { console.warn("build failed", m.id, e); continue; }
      const p = { rig, meta: m, act: "idle", t: r()*10, lines: LINES[m.id] || [m.does || "Nice day in the Leaf.", "Say hello to Iruka-sensei for me.", "See you around, Naruto."] };
      rig.blinkSeed = r()*4;
      if (WALKS[m.id]){ const w = WALKS[m.id]; p.walk = { loop: w.loop, i: 0, speed: w.speed }; p.act = w.act; [p.x, p.z] = w.loop[0]; p.yaw = 0; }
      else if (STATIONS[m.id]){ const s = STATIONS[m.id]; [p.x, p.z, p.yaw, p.act] = s; }
      else { const x = -150 + ((spare*37) % 300), z = 70 + (spare % 2 ? 8.5 : -8.5); spare++; p.x = x; p.z = z; p.yaw = spare % 2 ? 0 : Math.PI; p.act = (m.actions || ["idle"]).find(a => !["idle", "walk", "run"].includes(a)) || "talk"; }
      const ich = VIL.ichiraku && VIL.ichiraku.group.userData;
      if (m.id === "choji" && ich && ich.seats){ const s = ich.seats[1] || ich.seats[0]; const v = new THREE.Vector3(s[0], s[1], s[2]).applyMatrix4(VIL.ichiraku.group.matrixWorld); p.x = v.x; p.z = v.z; p.yaw = (s[3] || 0) + VIL.ichiraku.group.rotation.y; p.seatY = v.y; }
      if (m.id === "teuchi" && ich && ich.chef){ const s = ich.chef; const v = new THREE.Vector3(s[0], s[1], s[2]).applyMatrix4(VIL.ichiraku.group.matrixWorld); p.x = v.x; p.z = v.z; p.yaw = (s[3] || 0) + VIL.ichiraku.group.rotation.y; p.fixedY = v.y; }
      p.y = p.fixedY ?? H(p.x, p.z); if (["minato", "kushina"].includes(m.id)) p.y = groundAt(p.x, p.z);
      if (p.act === "sit" || p.act === "eat") rig.seatH = p.seatY !== undefined ? (p.seatY - p.y) - rig.H*.27 : 0;
      rig.group.position.set(p.x, p.y, p.z); rig.group.rotation.y = p.yaw; scene.add(rig.group); people.push(p);
    }
    const comp = [["akamaru", "kiba", 1.3, .6], ["pakkun", "kakashi", -.9, .5]];
    for (const [aid, pid, dx, dz] of comp){ const host = people.find(q => q.meta.id === pid), m = byId(aid); if (!host || !m) continue; place(m, host.x + dx, host.z + dz, host.yaw, { live: true, col: false }); }
    const gb = byId("gamabunta"); if (gb) place(gb, 120, -150, .3, { live: true, colOpt: { shrink: .6, topK: .9 } });
    const beasts = MODELS.filter(m => m.kind === "beast"), order = ["kurama", "gyuki", "chomei", "saiken", "kokuo", "songoku", "isobu", "matatabi", "shukaku"];
    beasts.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    beasts.forEach((m, i) => { const a = -Math.PI/2 + (i === 0 ? 0 : (i - .5)/(beasts.length - 1)*Math.PI*2*.86 - Math.PI*.86 + Math.PI), R = i === 0 ? 38 : 84;
      const x = VAL.x + (i === 0 ? 30 : Math.sin(a)*R), z = VAL.z + (i === 0 ? 0 : Math.cos(a)*R);
      const inst = place(m, x, z, Math.atan2(VAL.x - 60 - x, VAL.z - z), { live: true, colOpt: { shrink: .5, topK: .6 } }); if (inst){ inst.beastId = m.id; beastsLive.push(inst); } });
    const gk = byId("gamakichi"); if (gk) place(gk, 134, -141, -.4, { live: true, col: false });
    const ks = byId("katsuyu"); if (ks) place(ks, -107, -18, -Math.PI/2, { live: true, col: false });
    { // Hyuga koi pond
      const px = -186, pz = 18, py = H(px, pz) + .06;
      const pond = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), new THREE.MeshToonMaterial({ color: TK.lin ? TK.lin("#3E7C8C") : 0x3E7C8C, gradientMap: TK.grad, transparent: true, opacity: .9 }));
      pond.material.toneMapped = false; pond.rotation.x = -Math.PI/2; pond.position.set(px, py, pz); pond.receiveShadow = true; scene.add(pond);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(5.4, .35, 6, 40), new THREE.MeshToonMaterial({ color: 0x8E8A80, gradientMap: TK.grad })); rim.material.toneMapped = false; rim.rotation.x = -Math.PI/2; rim.position.set(px, py, pz); scene.add(rim);
      const koi = byId("koi"); if (koi) for (let i = 0; i < 5; i++){ const a = i*1.3 + .4, d = 1.2 + (i*1.7) % 3; place(koi, px + Math.sin(a)*d, pz + Math.cos(a)*d, a + 1.6, { live: true, col: false, y: py - .12 }); }
    }
    const rr = rng(33);
    const scatter = (id, n, f) => { const m = byId(id); if (!m) return; for (let i = 0; i < n; i++){ const [x, z, y] = f(i); place(m, x, z, rr()*6.28, { live: true, col: false, y }); } };
    scatter("deer", 9, () => { const a = -2.2 + rr()*1.2, d = WALL_R + 30 + rr()*90; const x = Math.sin(a)*d, z = Math.cos(a)*d; return [x, z, H(x, z)]; });
    scatter("cat", 6, () => { const a = rr()*6.28; return [Math.sin(a)*WALL_R, Math.cos(a)*WALL_R, 9.4]; });
    scatter("crow", 8, () => { const c = COL[Math.floor(rr()*Math.min(COL.length, 400))]; const x = c.x ?? (c.x0 + c.x1)/2, z = c.z ?? (c.z0 + c.z1)/2; return [x, z, c.top]; });
    scatter("sparrow", 10, () => { const x = -60 + rr()*120, z = 40 + rr()*120; return [x, z, H(x, z)]; });
  }

  /* ---------- KV9 player: Naruto, roof-running, wall-climbing, jutsu ---------- */
  const P = { x: 0, z: 186, y: 0, vy: 0, yaw: Math.PI, vx: 0, vz: 0, onGround: true, jumps: 0, act: "idle", actT: 0, lock: 0, climbing: false };
  const camS = { yaw: 0, pitch: .26, dist: 7.5, tYaw: 0, tPitch: .26, tDist: 7.5, lastDrag: -9, tx: 0, ty: 1, tz: 0 };
  let me = null; const clones = [], keys = {}, stick = { x: 0, y: 0 };
  function setPlayerAct(a, dur){ P.act = a; P.actT = 0; P.lock = dur || 0; }
  function spawnClones(){
    const m = byId("naruto"); if (!m) return;
    for (const c of clones) scene.remove(c.rig.group); clones.length = 0;
    [[-1.7, -.8], [1.7, -.8], [0, -2.4]].forEach(([ox, oz], i) => { const rig = m.build(); scene.add(rig.group); rig.blinkSeed = i; clones.push({ rig, ox, oz, x: P.x + ox, z: P.z + oz, y: P.y, life: 14, t: i*.7 }); puff(P.x + ox, P.y, P.z + oz); });
    APP.toast("Shadow Clone Jutsu!");
  }
  const puffs = [];
  function puff(x, y, z){ for (let i = 0; i < 6; i++){ const s = FX.sprite(FX.smokeTex(), "#F4F1EA", .5, false); s.position.set(x + (Math.random() - .5)*.6, y + .4 + Math.random()*1.2, z + (Math.random() - .5)*.6); s.material.opacity = .95; scene.add(s); puffs.push({ s, t: 0 }); } }
  function stepPlayer(dt){
    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick.y, side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    const run = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > .85;
    let mx = 0, mz = 0; const len = Math.hypot(fwd, side);
    if (len > .05 && P.lock <= 0){ const cy = camS.yaw, f = [-Math.sin(cy), -Math.cos(cy)], s = [Math.cos(cy), -Math.sin(cy)]; mx = (f[0]*fwd + s[0]*side)/Math.max(1, len); mz = (f[1]*fwd + s[1]*side)/Math.max(1, len); }
    const speed = run ? 13 : 5.2, acc = P.onGround ? 10 : 3;
    P.vx += (mx*speed - P.vx)*(1 - Math.exp(-dt*acc)); P.vz += (mz*speed - P.vz)*(1 - Math.exp(-dt*acc));
    if (Math.hypot(mx, mz) > .1){ let d = Math.atan2(mx, mz) - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d*(1 - Math.exp(-dt*12)); }
    let nx = P.x + P.vx*dt, nz = P.z + P.vz*dt; P.climbing = false;
    for (const c of colsAt(nx, nz)){ if (c.top <= P.y + .55 || !inside(c, nx, nz, .38)) continue;
      if (run && Math.hypot(mx, mz) > .3){ P.climbing = true; P.vy = Math.max(P.vy, 9); } // chakra wall-walking
      if (c.r){ const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz) || 1; nx = c.x + dx/d*(c.r + .39); nz = c.z + dz/d*(c.r + .39); }
      else { const pen = [nx - (c.x0 - .38), (c.x1 + .38) - nx, nz - (c.z0 - .38), (c.z1 + .38) - nz], k = pen.indexOf(Math.min(...pen)); if (k === 0) nx = c.x0 - .39; else if (k === 1) nx = c.x1 + .39; else if (k === 2) nz = c.z0 - .39; else nz = c.z1 + .39; } }
    const wr = Math.hypot(nx - 80, nz); if (wr > 760){ nx = 80 + (nx - 80)*760/wr; nz *= 760/wr; }
    P.x = nx; P.z = nz;
    P.vy -= 24*dt; P.y += P.vy*dt;
    const g = groundAt(P.x, P.z, P.y);
    if (P.y <= g){ P.y = g; P.vy = 0; P.onGround = true; P.jumps = 0; } else P.onGround = P.y - g < .05;
    if (P.lock > 0) P.lock -= dt; else { const sp = Math.hypot(P.vx, P.vz); P.act = P.climbing || !P.onGround ? "run" : sp > 7 ? "run" : sp > .6 ? "walk" : "idle"; }
    P.actT += dt;
    me.group.position.set(P.x, P.y, P.z); me.group.rotation.y = P.yaw;
    driveRig(me, P.act, P.actT, dt);
  }
  function jump(){ if (P.onGround || P.jumps < 2){ P.vy = P.onGround ? 9.6 : 8.6; P.jumps++; P.onGround = false; } }
  function stepClones(dt){
    for (let i = clones.length - 1; i >= 0; i--){ const c = clones[i]; c.life -= dt; c.t += dt;
      const ca = Math.cos(P.yaw), sa = Math.sin(P.yaw), tx = P.x + c.ox*ca + c.oz*sa, tz = P.z - c.ox*sa + c.oz*ca;
      const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), sp = Math.min(d*3, 14); if (d > .05){ c.x += dx/d*sp*dt; c.z += dz/d*sp*dt; }
      c.y = groundAt(c.x, c.z, P.y + 1); c.rig.group.position.set(c.x, c.y, c.z); c.rig.group.rotation.y = d > .3 ? Math.atan2(dx, dz) : P.yaw;
      driveRig(c.rig, P.lock > 0 ? P.act : sp > 7 ? "run" : sp > .5 ? "walk" : "idle", c.t, dt);
      if (c.life <= 0){ puff(c.x, c.y, c.z); scene.remove(c.rig.group); clones.splice(i, 1); } }
    for (let i = puffs.length - 1; i >= 0; i--){ const p = puffs[i]; p.t += dt; p.s.scale.setScalar(.5 + p.t*2.2); p.s.material.opacity = Math.max(0, .95 - p.t*1.3); p.s.position.y += dt*.6; if (p.t > .75){ scene.remove(p.s); puffs.splice(i, 1); } }
  }
  function jutsu(name){
    if (name === "clones"){ setPlayerAct("handsign", 1.0); setTimeout(spawnClones, 700); return; }
    if (name === "rasengan"){ setPlayerAct("rasengan", 3); APP.toast("Rasengan!"); return; }
    setPlayerAct(name, 2.4);
  }

  /* ---------- KV10 camera ---------- */
  function stepCamera(dt){
    if (Math.hypot(P.vx, P.vz) > 1 && APP.t - camS.lastDrag > 2.2){ let d = (P.yaw + Math.PI) - camS.tYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camS.tYaw += d*(1 - Math.exp(-dt*1.2)); }
    const k = 1 - Math.exp(-dt*6); camS.yaw += (camS.tYaw - camS.yaw)*k; camS.pitch += (camS.tPitch - camS.pitch)*k; camS.dist += (camS.tDist - camS.dist)*k;
    camS.tx += (P.x - camS.tx)*(1 - Math.exp(-dt*8)); camS.tz += (P.z - camS.tz)*(1 - Math.exp(-dt*8)); camS.ty += (P.y + 1.45 - camS.ty)*(1 - Math.exp(-dt*5));
    const cp = Math.cos(camS.pitch), d = camS.dist;
    const cx = camS.tx + Math.sin(camS.yaw)*cp*d, cz = camS.tz + Math.cos(camS.yaw)*cp*d; let cy = camS.ty + Math.sin(camS.pitch)*d;
    const gmin = H(cx, cz) + .6; if (cy < gmin) cy = gmin;
    cam.position.set(cx, cy, cz); cam.lookAt(camS.tx, camS.ty, camS.tz);
    if (window.__camOverride){ const o = window.__camOverride; cam.position.set(o[0], o[1], o[2]); cam.lookAt(o[3], o[4], o[5]); }
  }

  /* ---------- KV11 talk ---------- */
  let near = null, talk = null; const met = new Set();
  function nearest(){ let best = null, bd = 3.4; for (const p of people){ const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd && Math.abs(p.y - P.y) < 3){ bd = d; best = p; } } return best; }
  const label = a => ({ rasengan: "Show me Rasengan", chidori: "Chidori!", fireball: "Fire Style!", heal: "Heal me", read: "What are you reading?", punch: "Spar with me", kick: "Leaf Hurricane!", eat: "Eat with me", cook: "One miso ramen", serve: "Order up!", byakugan: "Byakugan", gentle: "Gentle Fist", shadow: "Shadow Possession", expand: "Expansion Jutsu", fang: "Fang over Fang", bugs: "Show me the bugs", summon: "Summon something", sand: "Sand, gently", fan: "Wind Scythe", flowers: "Flowers please", paint: "Paint something", pipe: "Tell me a story", drink: "Cheers!", pose: "Nice Guy pose!", pushups: "Push-up contest", throw: "Hit the target", clones: "Shadow clones", handsign: "Hand signs", sharingan: "Sharingan", wave: "Wave", cheer: "Cheer!", mind: "Mind Transfer", crouch: "Pet the dog", headpat: "Pat my head", dance: "Dance!", bow: "Bow", cook2: "Cook" })[a] || a.replace(/-/g, " ");
  function openTalk(p){ talk = { p, i: 0 }; met.add(p.meta.id); updateMet(); p.prevAct = p.walk ? p.act : p.act; p.act = p.act === "eat" || p.act === "sit" || p.act === "cook" ? p.act : "talk"; p.facing = Math.atan2(P.x - p.x, P.z - p.z);
    $("dlg-name").textContent = p.meta.name; $("dlg-role").textContent = p.meta.group || ""; $("dlg-text").textContent = p.lines[0];
    const acts = (p.meta.actions || []).filter(a => !["idle", "walk", "run", "talk", "sit", "lie", "sleep"].includes(a)).slice(0, 4);
    $("dlg-acts").innerHTML = acts.map(a => `<button data-a="${a}">${label(a)}</button>`).join("");
    $("dialog").hidden = false; $("prompt").hidden = true; }
  $("dlg-acts").addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !talk) return; e.stopPropagation(); const p = talk.p; closeTalk(); p.backAct = p.act; p.act = b.dataset.a; p.showT = 5; p.t = 0; });
  function nextLine(){ if (!talk) return; talk.i++; if (talk.i >= talk.p.lines.length){ closeTalk(); return; } $("dlg-text").textContent = talk.p.lines[talk.i]; }
  function closeTalk(){ if (!talk) return; talk.p.act = talk.p.prevAct; talk = null; $("dialog").hidden = true; }
  $("dialog").addEventListener("click", nextLine);
  function updateMet(){ $("met").textContent = `${met.size}/${people.length}`; }
  function renderJournal(){ $("journal-list").innerHTML = people.map(p => `<li class="${met.has(p.meta.id) ? "met" : ""}"><i style="background:${(p.meta.palette || ["#999"])[0]}"></i>${p.meta.name}</li>`).join(""); }

  /* ---------- KV12 people update ---------- */
  function stepPeople(dt){
    for (const p of people){
      const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z), vis = d < 130;
      p.rig.group.visible = vis; p.rig.ink.visible = d < 50;
      const talking = talk && talk.p === p;
      if (p.walk && !talking && p.showT === undefined){ const w = p.walk, tg = w.loop[(w.i + 1) % w.loop.length], dx = tg[0] - p.x, dz = tg[1] - p.z, dd = Math.hypot(dx, dz);
        if (dd < 1) w.i = (w.i + 1) % w.loop.length; else { p.x += dx/dd*w.speed*dt; p.z += dz/dd*w.speed*dt; let a = Math.atan2(dx, dz) - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); p.yaw += a*(1 - Math.exp(-dt*6)); }
        p.y = H(p.x, p.z); }
      if (p.showT !== undefined){ p.showT -= dt; if (p.showT <= 0){ p.act = p.backAct || "idle"; p.showT = undefined; } }
      if (talking && p.act === "talk"){ let a = p.facing - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); p.yaw += a*(1 - Math.exp(-dt*5)); }
      p.t += dt; if (!vis) continue;
      p.rig.group.position.set(p.x, p.y, p.z); p.rig.group.rotation.y = p.yaw;
      driveRig(p.rig, p.act, p.t, dt);
    }
    for (const it of live){ if (!it.update) continue; const g = it.group, d = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z); if (d < 260 || (it.beastId && d < 700)) it.update(APP.t, dt, "idle"); }
  }

  /* ---------- KV13 falling leaves ---------- */
  let leaves = null;
  function buildLeaves(){
    const g = new THREE.PlaneGeometry(.16, .1), m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: TK.grad, side: THREE.DoubleSide }); m.toneMapped = false;
    leaves = new THREE.InstancedMesh(g, m, 140); leaves.userData.p = []; for (let i = 0; i < 140; i++) leaves.userData.p.push([Math.random()*60 - 30, Math.random()*18, Math.random()*60 - 30, Math.random()*6, .5 + Math.random()]); leaves.frustumCulled = false; scene.add(leaves);
    const cols = ["#7DB548", "#9CC657", "#E0A43C", "#5E9A3E"]; for (let i = 0; i < 140; i++) leaves.setColorAt(i, TK.lin(cols[i % 4]));
  }
  const lm4 = new THREE.Matrix4(), lq = new THREE.Quaternion(), le = new THREE.Euler(), lv = new THREE.Vector3(), ls = new THREE.Vector3(1, 1, 1);
  function stepLeaves(dt){ if (!leaves) return; const ps = leaves.userData.p; for (let i = 0; i < ps.length; i++){ const p = ps[i]; p[1] -= dt*(.6 + p[4]*.4); p[0] += Math.sin(APP.t*.7 + p[3])*dt*.9 + dt*.5; p[2] += Math.cos(APP.t*.5 + p[3])*dt*.5;
      if (p[1] < -2){ p[1] = 16 + Math.random()*4; p[0] = Math.random()*60 - 30; p[2] = Math.random()*60 - 30; }
      le.set(APP.t*p[4] + p[3], APP.t*.7*p[4], p[3]); lq.setFromEuler(le); lv.set(camS.tx + p[0], camS.ty + p[1] - 4, camS.tz + p[2]); lm4.compose(lv, lq, ls); leaves.setMatrixAt(i, lm4); }
    leaves.instanceMatrix.needsUpdate = true; }

  /* ---------- KV14 lantern strings over Main Street (glow at dusk and night) ---------- */
  const lampSprites = [];
  function buildLamps(){
    const r = rng(12), parts = [];
    for (let z = 186; z > -70; z -= 11 + r()*7){ if (Math.abs(z - 92) < 6) continue; const a = new THREE.Vector3(-8.2, 6.8 + r()*.6, z), b = new THREE.Vector3(8.2, 6.8 + r()*.6, z + (r() - .5)*3), mid = a.clone().lerp(b, .5); mid.y -= 1.1 + r()*.6;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b); parts.push([new THREE.TubeGeometry(curve, 12, .02, 4, false), "#3A2E26"]);
      const n = 3 + Math.floor(r()*3); for (let i = 1; i <= n; i++){ const p = curve.getPoint(i/(n + 1));
        parts.push([TK.xf(TK.loft([{ c: [0, -.22, 0], rx: .13, rz: .13 }, { c: [0, 0, 0], rx: .2, rz: .2 }, { c: [0, .22, 0], rx: .13, rz: .13 }], 10, { top: 0, bot: 0 }), [p.x, p.y - .35, p.z]), i % 2 ? "#E8503A" : "#F4E2B8"]);
        const s = FX.sprite(FX.glowTex(), i % 2 ? "#FF8A50" : "#FFD9A0", 1.4); s.position.set(p.x, p.y - .35, p.z); scene.add(s); lampSprites.push(s); } }
    scene.add(TK.mesh(parts));
  }

  /* ---------- KV15 map ---------- */
  const MAP = { s: 900, span: 1000, cx: 60, cz: 0 };
  const toMap = (x, z) => [(x - MAP.cx)/MAP.span*MAP.s + MAP.s/2, (z - MAP.cz)/MAP.span*MAP.s + MAP.s/2];
  let mapBase = null;
  function drawMap(){
    const cv = $("map-canvas"), x = cv.getContext("2d"), S = MAP.s;
    if (!mapBase){ mapBase = document.createElement("canvas"); mapBase.width = mapBase.height = S; const b = mapBase.getContext("2d"), n = S/3, img = b.createImageData(n, n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const wx = (i*3 - S/2)/S*MAP.span + MAP.cx, wz = (j*3 - S/2)/S*MAP.span + MAP.cz, h = H(wx, wz), rr = Math.hypot(wx, wz);
        let c = rr < WALL_R ? [226, 210, 172] : [150, 178, 112]; if (Math.hypot(wx - VAL.x, wz - VAL.z) < VAL.r) c = [178, 204, 132]; const sh = Math.max(0, Math.min(1, h/60)); c = c.map((v, k) => v*(1 - sh*.4) + [180, 140, 100][k]*sh*.3);
        const k = (j*n + i)*4; img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255; }
      const t = document.createElement("canvas"); t.width = t.height = n; t.getContext("2d").putImageData(img, 0, 0); b.drawImage(t, 0, 0, S, S);
      b.strokeStyle = "#B99A6C"; b.lineCap = "round"; for (const s of ROADS){ const [a1, a2] = toMap(s[0], s[1]), [b1, b2] = toMap(s[2], s[3]); b.lineWidth = s[4]*2/MAP.span*S + 2; b.beginPath(); b.moveTo(a1, a2); b.lineTo(b1, b2); b.stroke(); }
      const [ox, oz] = toMap(0, 0); b.lineWidth = 2; b.beginPath(); b.arc(ox, oz, RING.r/MAP.span*S, 0, Math.PI*2); b.stroke();
      b.strokeStyle = "#B5533A"; b.lineWidth = 5; b.beginPath(); b.arc(ox, oz, WALL_R/MAP.span*S, 0, Math.PI*2); b.stroke();
      b.font = "500 15px Jost, sans-serif"; b.textAlign = "center";
      for (const p of PLACES){ const [mx, mz] = toMap(p.x, p.z); b.fillStyle = "#C0392B"; b.beginPath(); b.arc(mx, mz, 5, 0, Math.PI*2); b.fill(); b.fillStyle = "#2C2823"; b.fillText(p.name, mx, mz - 10); } }
    x.drawImage(mapBase, 0, 0);
    for (const p of people){ const [mx, mz] = toMap(p.x, p.z); x.fillStyle = met.has(p.meta.id) ? (p.meta.palette || ["#333"])[0] : "rgba(44,40,35,.35)"; x.beginPath(); x.arc(mx, mz, 3.2, 0, Math.PI*2); x.fill(); }
    const [px, pz] = toMap(P.x, P.z); x.save(); x.translate(px, pz); x.rotate(-P.yaw + Math.PI); x.fillStyle = "#F28A1E"; x.strokeStyle = "#2C2823"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(0, 4); x.lineTo(-8, 9); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  $("map-canvas").addEventListener("click", e => { const cv = $("map-canvas"), r = cv.getBoundingClientRect(), mx = (e.clientX - r.left)/r.width*MAP.s, mz = (e.clientY - r.top)/r.height*MAP.s;
    let wx = (mx - MAP.s/2)/MAP.s*MAP.span + MAP.cx, wz = (mz - MAP.s/2)/MAP.s*MAP.span + MAP.cz;
    let best = null, bd = 40; for (const p of PLACES){ const d = Math.hypot(p.x - wx, p.z - wz); if (d < bd){ bd = d; best = p; } }
    if (best){ const spot = { rock: [3, -207], valley: [VAL.x - 70, VAL.z], hokage: [0, -90], gate: [0, 190], ichiraku: [6, 96] }[best.id]; if (spot) [wx, wz] = spot; else { wx = best.x; wz = best.z + 4; } }
    travel(wx, wz); $("map-panel").hidden = true; });
  function travel(x, z){ puff(P.x, P.y, P.z); P.x = x; P.z = z; P.y = groundAt(x, z); P.vx = P.vz = P.vy = 0; camS.tx = x; camS.tz = z; camS.ty = P.y + 1.4; puff(x, P.y, z); lastPlace = null; capT = 0; }
  for (const b of document.querySelectorAll("[data-close]")) b.onclick = () => { b.closest(".panel").hidden = true; };
  $("b-map").onclick = () => { drawMap(); $("map-panel").hidden = false; };
  $("b-friends").onclick = () => { renderJournal(); $("friends-panel").hidden = false; };

  /* ---------- KV16 captions ---------- */
  let lastPlace = null, capT = 0;
  function stepPlace(dt){ capT -= dt; let cur = null; for (const p of PLACES) if (Math.hypot(P.x - p.x, P.z - p.z) < p.r){ cur = p; break; }
    if (cur && cur !== lastPlace && capT <= 0){ $("cap-jp").textContent = cur.jp; $("cap-name").textContent = cur.name; $("cap-sub").textContent = cur.sub; const c = $("caption"); c.classList.remove("on"); void c.offsetWidth; c.classList.add("on"); capT = 6; }
    if (cur){ lastPlace = cur; $("place").textContent = cur.name; } }

  /* ---------- KV17 input ---------- */
  addEventListener("keydown", e => { if (APP.mode !== "vil" || e.target.tagName === "INPUT") return; keys[e.code] = true;
    if (e.code === "Space"){ jump(); e.preventDefault(); }
    if (e.code === "KeyE"){ if (talk) nextLine(); else if (near) openTalk(near); }
    if (e.code === "KeyM"){ const mp = $("map-panel"); if (mp.hidden){ drawMap(); mp.hidden = false; } else mp.hidden = true; }
    if (e.code === "Escape"){ closeTalk(); $("map-panel").hidden = true; $("friends-panel").hidden = true; }
    const j = { Digit1: "rasengan", Digit2: "clones", Digit3: "handsign", Digit4: "wave" }[e.code]; if (j && !talk) jutsu(j); });
  addEventListener("keyup", e => { keys[e.code] = false; });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
  $("jutsu").addEventListener("click", e => { const b = e.target.closest("button"); if (b) jutsu(b.dataset.j); });
  const ptrs = new Map();
  canvas.addEventListener("pointerdown", e => { if (APP.mode !== "vil") return; ptrs.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (APP.mode !== "vil" || !ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); camS.tYaw -= (e.clientX - p[0])*.006; camS.tPitch = clamp(camS.tPitch + (e.clientY - p[1])*.004, -.15, 1.3); camS.lastDrag = APP.t; ptrs.set(e.pointerId, [e.clientX, e.clientY]); });
  const up = e => ptrs.delete(e.pointerId); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", e => { if (APP.mode !== "vil") return; e.preventDefault(); camS.tDist = clamp(camS.tDist*Math.exp(e.deltaY*.001), 3, 60); }, { passive: false });
  if (matchMedia("(pointer: coarse)").matches){ $("touch").hidden = false;
    const st = $("stick"), knob = st.firstElementChild; let sid = null, c0 = null;
    st.addEventListener("pointerdown", e => { sid = e.pointerId; st.setPointerCapture(sid); const r = st.getBoundingClientRect(); c0 = [r.left + r.width/2, r.top + r.height/2]; e.stopPropagation(); });
    st.addEventListener("pointermove", e => { if (e.pointerId !== sid) return; let dx = (e.clientX - c0[0])/50, dy = (e.clientY - c0[1])/50; const l = Math.hypot(dx, dy); if (l > 1){ dx /= l; dy /= l; } stick.x = dx; stick.y = -dy; knob.style.transform = `translate(${dx*40}px,${dy*40}px)`; });
    const end = () => { sid = null; stick.x = stick.y = 0; knob.style.transform = ""; }; st.addEventListener("pointerup", end); st.addEventListener("pointercancel", end);
    $("t-jump").onclick = jump; $("t-talk").onclick = () => { if (talk) nextLine(); else if (near) openTalk(near); }; }

  /* ---------- KV18 build + frame ---------- */
  function build(){
    L = APP.lightRig(scene);
    buildTerrain(); buildRoads(); buildWall(); buildForest(); buildTown(); buildLamps();
    const calls = bake();
    spawnPeople(); buildLeaves();
    me = byId("naruto").build(); scene.add(me.group);
    P.y = groundAt(P.x, P.z); camS.tx = P.x; camS.tz = P.z; camS.ty = P.y + 1.4;
    updateMet(); built = true;
    api.stats = { calls, people: people.length, cols: COL.length };
  }
  const api = {
    scene, cam, P, people, COL, H, groundAt, travel, jutsu, setPlayerAct, camS, PLACES, live,
    enter(){ if (!built) build(); $("vil").hidden = false; },
    leave(){ $("vil").hidden = true; closeTalk(); },
    resize(w, h){ cam.aspect = w/h; cam.updateProjectionMatrix(); },
    setTod(){},
    frame(dt){
      APP.applyTod(scene, L, APP.tod, 1 - Math.exp(-dt*1.5));
      const sh = L.sun.shadow.camera; Object.assign(sh, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 600 }); sh.updateProjectionMatrix();
      L.sun.target.position.set(P.x, P.y, P.z); L.sun.position.set(P.x, P.y, P.z).addScaledVector(L.dir, 260);
      const lamp = L.lamp || 0; for (const s of lampSprites){ s.visible = lamp > .05; s.material.opacity = lamp; }
      for (const f of emissiveDrivers) f(lamp);
      if (!talk) stepPlayer(dt); else driveRig(me, "idle", APP.t, dt);
      stepClones(dt); stepPeople(dt); stepCamera(dt); stepLeaves(dt); stepPlace(dt);
      near = talk ? null : nearest();
      if (near){ $("prompt-name").textContent = near.meta.name; $("prompt").hidden = false; } else $("prompt").hidden = true;
      renderer.render(scene, cam);
    }
  };
  return api;
})();
