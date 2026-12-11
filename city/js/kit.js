/* ============================================================
   AFTERLIGHT KIT (AK0) — forked from the Hinterland / Konoha toon kit.
   Kept: the model registry (TK.def / MODELS), the vertex-colour accumulator, loft, tube,
   rounded box, transforms, the 18-bone rig layout and the lab. New for AFTERLIGHT:
   soft-block sculpt materials (no ink outlines), painted wear in the vertex colours,
   a block character builder with a sculpted face rig, glow parts, and the finish modes
   (colour, 3D print with layer lines, clay, topology).
============================================================ */
const TK = {};
const MODELS = [];
TK.def = (kind, id, meta, build) => MODELS.push(Object.assign({ kind, id, build }, meta));
TK.lin = h => new THREE.Color(h).convertSRGBToLinear();
TK.sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
TK.lerp = (a, b, t) => a + (b - a)*t;
TK.hash = (x, y, z) => { const h = Math.sin(x*127.1 + y*311.7 + z*74.7)*43758.5453; return h - Math.floor(h); };
TK.wear = .07; // painted wear: a little colour drift per vertex, like hand-painted resin
const PI = Math.PI, sn = Math.sin, cs = Math.cos;
class Acc {
  constructor(){ this.P = []; this.N = []; this.C = []; this.SI = []; this.SW = []; this.I = []; this.n = 0; }
  // geo: indexed BufferGeometry in bind (world) space. col: hex | fn(p,n)->hex. wt: boneIdx | fn(p)->[[b,w],[b,w]]
  add(geo, col, wt){
    if (!geo.index) geo = indexify(geo);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (typeof col === "function" && !geo.attributes.color){ // crisp clothing seams: one colour per triangle (by centroid)
      const g2 = geo.toNonIndexed(), p2 = g2.attributes.position, n2 = g2.attributes.normal, cc = new Float32Array(p2.count*3), cv = new THREE.Vector3(), cn = new THREE.Vector3(), c3 = new THREE.Color();
      for (let f = 0; f < p2.count; f += 3){ cv.set(0, 0, 0); cn.set(0, 0, 0); for (let q = 0; q < 3; q++){ cv.x += p2.getX(f + q)/3; cv.y += p2.getY(f + q)/3; cv.z += p2.getZ(f + q)/3; cn.x += n2.getX(f + q); cn.y += n2.getY(f + q); cn.z += n2.getZ(f + q); }
        c3.copy(TK.lin(col(cv, cn.normalize(), f))); for (let q = 0; q < 3; q++){ cc[(f + q)*3] = c3.r; cc[(f + q)*3 + 1] = c3.g; cc[(f + q)*3 + 2] = c3.b; } }
      g2.setAttribute("color", new THREE.BufferAttribute(cc, 3)); geo = indexify(g2);
    }
    const p = geo.attributes.position, nr = geo.attributes.normal, o = this.n, c = new THREE.Color(), v = new THREE.Vector3(), vn = new THREE.Vector3();
    const fixed = typeof col === "string" ? TK.lin(col) : null, gc = geo.attributes.color;
    for (let i = 0; i < p.count; i++){
      v.set(p.getX(i), p.getY(i), p.getZ(i)); vn.set(nr.getX(i), nr.getY(i), nr.getZ(i));
      this.P.push(v.x, v.y, v.z); this.N.push(vn.x, vn.y, vn.z);
      if (gc) c.setRGB(gc.getX(i), gc.getY(i), gc.getZ(i)); else if (fixed) c.copy(fixed); else c.copy(TK.lin(col(v, vn, i)));
      if (TK.wear){ const w = 1 + (TK.hash(v.x, v.y, v.z) - .5)*TK.wear; c.r *= w; c.g *= w; c.b *= w; }
      this.C.push(c.r, c.g, c.b);
      let w = typeof wt === "number" ? [[wt, 1]] : wt(v);
      const s = w.reduce((a, x) => a + x[1], 0) || 1;
      this.SI.push(w[0][0], w[1] ? w[1][0] : 0, w[2] ? w[2][0] : 0, 0);
      this.SW.push(w[0][1]/s, w[1] ? w[1][1]/s : 0, w[2] ? w[2][1]/s : 0, 0);
    }
    const ix = geo.index; for (let i = 0; i < ix.count; i++) this.I.push(ix.getX(i) + o);
    this.n += p.count; return this;
  }
  geometry(skinned){
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3));
    if (skinned){ g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.SI, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.SW, 4)); }
    g.setIndex(this.n > 65000 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    g.computeBoundingSphere(); return g;
  }
}
TK.Acc = Acc;
function indexify(g){ const n = g.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); return g; }
function smoothNormalsAttr(g){ // averaged normals by position: the ink hull never splits at hard edges
  const p = g.attributes.position, n = g.attributes.normal, map = new Map(), out = new Float32Array(p.count*3);
  const key = i => Math.round(p.getX(i)*2000) + "," + Math.round(p.getY(i)*2000) + "," + Math.round(p.getZ(i)*2000);
  for (let i = 0; i < p.count; i++){ const k = key(i); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
  for (let i = 0; i < p.count; i++){ const a = map.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; out[i*3] = a[0]/l; out[i*3 + 1] = a[1]/l; out[i*3 + 2] = a[2]/l; }
  g.setAttribute("onormal", new THREE.BufferAttribute(out, 3));
}
TK.smoothNormalsAttr = smoothNormalsAttr;

/* loft: rings of superellipses. axis "y": ring in XZ (c=[x,y,z], rx, rz); axis "z": ring in XY (rx, ry=rz).
   ring = {c:[x,y,z], rx, rz, n(exp, 2=ellipse), a0 (twist)}; caps: {top:h, bot:h} dome heights (0 = flat, undefined = open) */
TK.loft = function(rings, radial = 16, opts = {}){
  const ax = opts.axis || "y", pos = [], idx = [], ai = ax === "y" ? 1 : 2;
  if (rings[rings.length - 1].c[ai] < rings[0].c[ai]){ rings = rings.slice().reverse(); opts = Object.assign({}, opts, { top: opts.bot, bot: opts.top }); }
  let R = rings.slice();
  if (opts.dense){ const out = [R[0]]; for (let i = 1; i < R.length; i++){ const a = R[i - 1], b = R[i], d = Math.abs(b.c[ai] - a.c[ai]), n = Math.max(1, Math.ceil(d/opts.dense));
      for (let k = 1; k <= n; k++){ const t = k/n, sm = t; out.push({ c: a.c.map((v, j) => v + (b.c[j] - v)*sm), rx: a.rx + (b.rx - a.rx)*sm, rz: a.rz + (b.rz - a.rz)*sm, n: (a.n || 2) + ((b.n || 2) - (a.n || 2))*sm }); } } R = out; }
  const dome = (ring, h, dir) => { const out = []; for (let k = 1; k <= 3; k++){ const a = k/4*Math.PI/2, s = Math.cos(a); const c = ring.c.slice(); if (ax === "y") c[1] += dir*h*Math.sin(a); else c[2] += dir*h*Math.sin(a); out.push(Object.assign({}, ring, { c, rx: ring.rx*s, rz: ring.rz*s })); } return out; };
  if (opts.bot !== undefined && opts.bot > 0) R.unshift(...dome(R[0], opts.bot, -1).reverse());
  if (opts.top !== undefined && opts.top > 0) R.push(...dome(R[R.length - 1], opts.top, 1));
  for (const r of R){
    const n = r.n || 2, e = 2/n;
    for (let j = 0; j < radial; j++){
      const a = j/radial*Math.PI*2 + (r.a0 || 0), s = Math.sin(a), c = Math.cos(a);
      const u = Math.sign(s)*Math.pow(Math.abs(s), e)*r.rx, w = Math.sign(c)*Math.pow(Math.abs(c), e)*r.rz;
      if (ax === "y") pos.push(r.c[0] + u, r.c[1], r.c[2] + w); else pos.push(r.c[0] + u, r.c[1] + w, r.c[2]);
    }
  }
  const rows = R.length;
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < radial; j++){
    const a = i*radial + j, b = i*radial + (j + 1)%radial, c = (i + 1)*radial + j, d = (i + 1)*radial + (j + 1)%radial;
    if (ax === "y") idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const cap = (ring, rowStart, flip, dy) => {
    const pi = pos.length/3, c = ring.c.slice();
    if (ax === "y") c[1] += dy; else c[2] += dy;
    pos.push(c[0], c[1], c[2]);
    for (let j = 0; j < radial; j++){ const a = rowStart + j, b = rowStart + (j + 1)%radial; if (flip ^ (ax !== "y")) idx.push(pi, a, b); else idx.push(pi, b, a); }
  };
  if (opts.bot !== undefined) cap(R[0], 0, false, opts.bot > 0 ? -opts.bot*.02 : 0);
  if (opts.top !== undefined) cap(R[rows - 1], (rows - 1)*radial, true, opts.top > 0 ? opts.top*.02 : 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};

/* tube along points with frames; r(t) -> [rw, rt] width/thickness radii; side: preferred width direction */
TK.tube = function(pts, rfn, radial = 8, opts = {}){
  const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), false, "centripetal")
    : new THREE.LineCurve3(...pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)));
  const seg = opts.seg || 10, pos = [], idx = [];
  const T = [], Nn = [], B = [];
  for (let i = 0; i <= seg; i++) T.push(curve.getTangentAt(i/seg).normalize());
  let side = opts.side ? new THREE.Vector3(...opts.side).normalize() : null;
  let n0 = side ? side.clone().sub(T[0].clone().multiplyScalar(side.dot(T[0]))) : null;
  if (!n0 || n0.lengthSq() < 1e-6){ const up = Math.abs(T[0].y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); n0 = new THREE.Vector3().crossVectors(T[0], up); }
  n0.normalize(); Nn.push(n0);
  for (let i = 1; i <= seg; i++){ const prev = Nn[i - 1].clone(); const n = prev.sub(T[i].clone().multiplyScalar(prev.dot(T[i]))).normalize(); Nn.push(n); }
  for (let i = 0; i <= seg; i++) B.push(new THREE.Vector3().crossVectors(T[i], Nn[i]).normalize());
  const n = opts.n || 2, e = 2/n;
  for (let i = 0; i <= seg; i++){
    const t = i/seg, p = curve.getPointAt(t), [rw, rt] = rfn(t);
    for (let j = 0; j < radial; j++){
      const a = j/radial*Math.PI*2, s = Math.sin(a), c = Math.cos(a);
      const u = Math.sign(c)*Math.pow(Math.abs(c), e)*rw, w = Math.sign(s)*Math.pow(Math.abs(s), e)*rt;
      pos.push(p.x + Nn[i].x*u + B[i].x*w, p.y + Nn[i].y*u + B[i].y*w, p.z + Nn[i].z*u + B[i].z*w);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++){
    const a = i*radial + j, b = i*radial + (j + 1)%radial, c = (i + 1)*radial + j, d = (i + 1)*radial + (j + 1)%radial;
    idx.push(a, b, c, b, d, c);
  }
  const cap = (i, flip) => { const p = curve.getPointAt(i/seg), pi = pos.length/3; pos.push(p.x, p.y, p.z); for (let j = 0; j < radial; j++){ const a = i*radial + j, b = i*radial + (j + 1)%radial; flip ? idx.push(pi, a, b) : idx.push(pi, b, a); } };
  if (opts.capStart !== false) cap(0, true);
  if (opts.capEnd !== false && rfn(1)[0] > 1e-4) cap(seg, false);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
TK.ellip = (c, rx, ry, rz, ws = 16, hs = 12) => { const g = new THREE.SphereGeometry(1, ws, hs); g.scale(rx, ry, rz); g.translate(c[0], c[1], c[2]); return g; };
TK.rbox = function(w, h, d, r, seg = 3){ // rounded box, centred
  const g = new THREE.BoxGeometry(w, h, d, seg*2, seg*2, seg*2), p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
  const ix = w/2 - r, iy = h/2 - r, iz = d/2 - r;
  for (let i = 0; i < p.count; i++){
    v.set(p.getX(i), p.getY(i), p.getZ(i));
    q.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
    const dd = v.clone().sub(q); if (dd.lengthSq() > 1e-12) dd.normalize().multiplyScalar(r); q.add(dd);
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.deleteAttribute("uv"); return weld(g);
};
function weld(g){ // merge coincident vertices (BoxGeometry faces) so normals smooth
  const p = g.attributes.position, map = new Map(), np = [], remap = [];
  for (let i = 0; i < p.count; i++){ const k = Math.round(p.getX(i)*1e4) + "," + Math.round(p.getY(i)*1e4) + "," + Math.round(p.getZ(i)*1e4); let j = map.get(k); if (j === undefined){ j = np.length/3; map.set(k, j); np.push(p.getX(i), p.getY(i), p.getZ(i)); } remap.push(j); }
  const ix = []; const src = g.index; for (let i = 0; i < src.count; i += 3){ const a = remap[src.getX(i)], b = remap[src.getX(i + 1)], c = remap[src.getX(i + 2)]; if (a !== b && b !== c && a !== c) ix.push(a, b, c); }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(np, 3)); out.setIndex(ix); out.computeVertexNormals(); return out;
}
TK.weld = weld;
TK.xf = (g, p, r, s) => { // transform helper: scale, rotate (euler), then translate
  if (s) typeof s === "number" ? g.scale(s, s, s) : g.scale(s[0], s[1], s[2]);
  if (r){ const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0], r[1], r[2], r[3] || "XYZ")); g.applyMatrix4(m); }
  if (p) g.translate(p[0], p[1], p[2]);
  return g;
};
TK.bendZ = (g, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i); p.setZ(i, p.getZ(i) - x*x*k); } g.computeVertexNormals(); return g; };

/* ---------- AK1 materials ---------- */
TK.std = (o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .8, metalness: 0 }, o)); return m; };
TK.M = {
  matte: TK.std(), matteSk: TK.std({ skinning: true }),
  satin: TK.std({ roughness: .5, metalness: .05 }), satinSk: TK.std({ roughness: .5, metalness: .05, skinning: true }),
  metal: TK.std({ roughness: .38, metalness: .65 }), metalSk: TK.std({ roughness: .38, metalness: .65, skinning: true }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe2ee, roughness: .08, metalness: 0, transparent: true, opacity: .22, depthWrite: false }),
};
TK.M.glass.userData.glass = true;
TK.glowMats = {};
TK.glowMat = (hex, k = 1) => { const key = hex + k; if (TK.glowMats[key]) return TK.glowMats[key];
  const c = TK.lin(hex).multiplyScalar(k), m = new THREE.MeshBasicMaterial({ color: c }); m.toneMapped = false; m.userData.glow = hex; m.userData.k = k; return TK.glowMats[key] = m; };
/* parts: [geo, colour(hex|fn), finish?] finish: "s" satin, "m" metal, "g" glass, "e#hex" or "e#hex:k" glow */
TK.model = function(parts, o = {}){
  const by = {}; for (const p of parts){ const f = p[2] || "matte"; (by[f] = by[f] || []).push(p); }
  const g = new THREE.Group();
  for (const f in by){
    let mesh;
    if (f === "g"){ const acc = new Acc(); for (const p of by[f]) acc.add(p[0], "#ffffff", 0); mesh = new THREE.Mesh(acc.geometry(false), TK.M.glass); mesh.renderOrder = 3; }
    else if (f[0] === "e"){ const [hex, k] = f.slice(1).split(":"); const acc = new Acc(); for (const p of by[f]) acc.add(p[0], "#ffffff", 0); mesh = new THREE.Mesh(acc.geometry(false), TK.glowMat(hex, +(k || 1.6))); mesh.userData.glowPart = true; }
    else { const w = TK.wear; if (o.wear !== undefined) TK.wear = o.wear; const acc = new Acc(); for (const p of by[f]) acc.add(p[0], p[1], 0); TK.wear = w;
      mesh = new THREE.Mesh(acc.geometry(false), TK.M[f === "s" ? "satin" : f === "m" ? "metal" : "matte"]); mesh.castShadow = mesh.receiveShadow = true; }
    g.add(mesh);
  }
  if (o.name) g.name = o.name;
  return g;
};
/* a part group that the lab can pull apart: name, explode direction (or null = from the centre) */
TK.part = (parent, name, parts, o = {}) => { const g = TK.model(parts, o); g.name = name; g.userData.part = name; if (o.ex) g.userData.ex = new THREE.Vector3(...o.ex); if (o.at) g.position.set(...o.at); parent.add(g); return g; };
TK.halo = (parent, pos, hex, size, op = .55) => { const s = FX.sprite(FX.glowTex(), hex, size); s.material.opacity = op; s.position.set(...pos); s.userData.halo = true; parent.add(s); return s; };

/* finish modes for the lab: colour (as built), 3D print, clay, topology */
TK.U = { layer: { value: .002 }, cut: { value: 1e6 }, resin: { value: new THREE.Color() } };
TK.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
TK.finishMats = {};
TK.finishMat = (kind, sk) => {
  const key = kind + (sk ? "S" : ""); if (TK.finishMats[key]) return TK.finishMats[key];
  let m;
  if (kind === "wire"){ m = new THREE.MeshBasicMaterial({ color: TK.lin("#f3b665"), wireframe: true, skinning: sk, transparent: true, opacity: .55 }); m.toneMapped = false; }
  else {
    m = new THREE.MeshStandardMaterial({ color: kind === "clay" ? TK.lin("#b9aea2") : 0xffffff, roughness: kind === "clay" ? .95 : .4, metalness: 0, skinning: sk, clippingPlanes: kind === "print" ? [TK.clip] : null, clipShadows: true });
    if (kind === "print"){
      m.onBeforeCompile = s => {
        s.uniforms.uLayer = TK.U.layer; s.uniforms.uCut = TK.U.cut; s.uniforms.uResin = TK.U.resin;
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <project_vertex>", "#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; uniform float uLayer; uniform float uCut; uniform vec3 uResin;")
          .replace("vec4 diffuseColor = vec4( diffuse, opacity );", "vec4 diffuseColor = vec4( uResin, opacity );")
          .replace("#include <dithering_fragment>", `#include <dithering_fragment>
            float ly = fract(vWp.y/uLayer); float ln = smoothstep(0.0, .22, ly)*smoothstep(1.0, .78, ly);
            gl_FragColor.rgb *= mix(.8, 1.0, ln);
            float d = uCut - vWp.y; if (d < uLayer*4.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .7, .32)*1.8, smoothstep(uLayer*4.0, 0.0, d)*.9);`);
      };
    }
  }
  m.userData.finish = kind; return TK.finishMats[key] = m;
};
TK.applyFinish = (root, kind) => {
  root.traverse(o => {
    if (o.isSprite || o.userData.halo){ o.visible = kind === "colour" ? (o.userData.vis0 ?? true) : false; return; }
    if (!(o.isMesh || o.isSkinnedMesh || o.isLineSegments) || !o.material) return;
    if (o.userData.m0 === undefined) o.userData.m0 = o.material;
    if (o.userData.screen && kind !== "colour"){ o.material = TK.finishMat(kind, false); return; }
    if (kind === "colour"){ o.material = o.userData.m0; o.visible = o.userData.vis0 ?? o.visible; return; }
    const m0 = o.userData.m0; if (m0.userData && m0.userData.fxOnly){ o.visible = false; return; }
    o.material = TK.finishMat(kind, !!o.isSkinnedMesh);
  });
};

/* ---------- AK2 block shapes ---------- */
// rounded box with optional taper (top scale), shear and bend; centred at origin
TK.blk = (w, h, d, r = .2, o = {}) => {
  r = Math.min(r*Math.min(w, h, d), w/2 - 1e-4, h/2 - 1e-4, d/2 - 1e-4);
  const g = TK.rbox(w, h, d, Math.max(1e-4, r), o.seg || 2), p = g.attributes.position;
  if (o.taper || o.taperZ || o.shear || o.bend || o.top){
    for (let i = 0; i < p.count; i++){ let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (y + h/2)/h;
      if (o.taper) x *= TK.lerp(1, o.taper, t); if (o.taperZ) z *= TK.lerp(1, o.taperZ, t);
      if (o.top) { x *= TK.lerp(o.top, 1, 1 - t); }
      if (o.shear) { x += o.shear[0]*t*h; z += (o.shear[1] || 0)*t*h; }
      if (o.bend) z -= Math.pow(x/(w/2), 2)*o.bend;
      p.setXYZ(i, x, y, z); }
    g.computeVertexNormals();
  }
  return g;
};
TK.at = (g, p, r, s) => TK.xf(g, p, r, s);
// flat rounded strip along points (hair swoops, straps, cords)
TK.strip = (pts, w, t, o = {}) => TK.tube(pts, q => { const k = o.taper === undefined ? 1 : TK.lerp(1, o.taper, q); return [w*k/2, t*k/2]; }, o.radial || 12, { seg: o.seg || 14, side: o.side, n: o.n || 5, capStart: true });
// superellipse loft helper (n 2 = round, 4 = soft block)
TK.ring = (y, rx, rz, n = 4, x = 0, z = 0) => ({ c: [x, y, z], rx, rz, n });

/* ---------- AK3 the block character ---------- */
const BONES = ["root", "hips", "spine", "chest", "neck", "head", "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
TK.BONES = BONES; TK.BI = BI;
/* o: { h, chin, headW, headH, headD, shY, shX, crotch, knee, ankle, hipX, armLen, skin } (metres; Kagari's sheet B01 is the template) */
class BChar {
  constructor(o){
    this.o = o; const cr = o.crotch, sh = o.shY;
    this.H = o.h; this.skin = o.skin; this.acc = new Acc(); this.props = []; this.extras = [];
    this.head = { c: [0, o.chin + o.headH/2, 0], w: o.headW, h: o.headH, d: o.headD };
    const aY = sh - .015*o.h/1.6;
    this.pos = { root: [0, 0, 0], hips: [0, cr + (sh - cr)*.1, 0], spine: [0, cr + (sh - cr)*.42, 0], chest: [0, cr + (sh - cr)*.75, 0], neck: [0, sh + .005, 0], head: [0, o.chin + .01, -o.headD*.04],
      upperArmL: [o.shX, aY, 0], foreArmL: [o.shX + .006, aY - o.armLen*.5, 0], handL: [o.shX + .012, aY - o.armLen, 0],
      upperArmR: [-o.shX, aY, 0], foreArmR: [-o.shX - .006, aY - o.armLen*.5, 0], handR: [-o.shX - .012, aY - o.armLen, 0],
      thighL: [o.hipX, cr, 0], shinL: [o.hipX, o.knee, 0], footL: [o.hipX, o.ankle, 0],
      thighR: [-o.hipX, cr, 0], shinR: [-o.hipX, o.knee, 0], footR: [-o.hipX, o.ankle, 0] };
    this.aY = aY;
    this.P = { H: o.h, leg: cr, R: o.headW/2, shY: sh, f: !!o.f };
  }
  add(geo, col, wt){ this.acc.add(geo, col, wt); return this; }
  /* weights */
  wT(){ const p = this.pos, o = this.o; return v => { const y = v.y;
    if (y > o.shY - .01){ const n = TK.sm(o.shY - .01, o.shY + .04, y); return [[BI.chest, 1 - n], [BI.neck, n]]; }
    const a = TK.sm(p.hips[1], p.spine[1], y), b = TK.sm(p.spine[1], p.chest[1], y);
    return b > 0 ? [[BI.spine, 1 - b], [BI.chest, b]] : [[BI.hips, 1 - a], [BI.spine, a]]; }; }
  wA(side){ const L = side > 0 ? "L" : "R", o = this.o, top = this.aY; return v => { const t = (top - v.y)/o.armLen;
    if (t > 1.02) return [[BI["hand" + L], 1]];
    if (t < .08){ const k = TK.sm(-.05, .08, t); return [[BI.chest, 1 - k], [BI["upperArm" + L], k]]; }
    const k = TK.sm(.42, .58, t); return [[BI["upperArm" + L], 1 - k], [BI["foreArm" + L], k]]; }; }
  wL(side){ const L = side > 0 ? "L" : "R", o = this.o; return v => { const t = (o.crotch - v.y)/(o.crotch - o.ankle);
    if (t > 1.0) return [[BI["foot" + L], 1]];
    if (t < .06){ const k = TK.sm(-.1, .06, t); return [[BI.hips, 1 - k], [BI["thigh" + L], k]]; }
    const k = TK.sm(.42, .58, t); return [[BI["thigh" + L], 1 - k], [BI["shin" + L], k]]; }; }
  wSkirt(){ const o = this.o; return v => { if (v.y > o.crotch) return this.wT()(v); const s = v.x >= 0 ? "L" : "R", k = Math.min(1, Math.abs(v.x)/(o.hipX*2))*.6*TK.sm(o.crotch, o.knee, v.y); return [[BI.hips, 1 - k], [BI["thigh" + s], k]]; }; }
  /* garment & body blocks */
  torso(col, o = {}){ // soft block shell from y0 to y1 with width/depth keys [[t, w, d, z]]
    const y0 = o.y0, y1 = o.y1, keys = o.keys, rings = [];
    for (const k of keys) rings.push(TK.ring(TK.lerp(y0, y1, k[0]), k[1]/2, k[2]/2, o.n || 4, 0, k[3] || 0));
    this.add(TK.loft(rings, o.radial || 28, { bot: o.bot ?? .01, top: o.top ?? .005, dense: o.dense || .03 }), col, o.wt || this.wT());
    return this;
  }
  limb(kind, side, t0, t1, r0, r1, col, o = {}){ // squarish sleeve/trouser along the limb line
    const A = kind === "arm", x0 = A ? side*this.o.shX : side*this.o.hipX, x1 = A ? side*(this.o.shX + .012) : side*this.o.hipX;
    const yA = A ? this.aY : this.o.crotch, yB = A ? this.aY - this.o.armLen : this.o.ankle;
    const rings = [], N = o.N || 6;
    for (let i = 0; i <= N; i++){ const u = i/N, t = TK.lerp(t0, t1, u), r = TK.lerp(r0, r1, o.ease ? TK.sm(0, 1, u) : u)*(o.bulge ? 1 + Math.sin(u*PI)*o.bulge : 1);
      rings.push(TK.ring(TK.lerp(yA, yB, t), r*(o.sx || 1), r*(o.sz || 1), o.n || 3.6, TK.lerp(x0, x1, t) + (o.dx || 0)*side, (o.dz || 0))); }
    this.add(TK.loft(rings, o.radial || 16, { top: t0 < .02 ? (o.cap ?? r0*.6) : 0, bot: o.open ? undefined : 0 }), col, A ? this.wA(side) : this.wL(side));
    return this;
  }
  arms(t0, t1, r0, r1, col, o){ for (const s of [-1, 1]) this.limb("arm", s, t0, t1, r0, r1, col, o); return this; }
  legs(t0, t1, r0, r1, col, o){ for (const s of [-1, 1]) this.limb("leg", s, t0, t1, r0, r1, col, o); return this; }
  armPt(side, t, dx = 0, dz = 0){ return [side*(this.o.shX + .012*t) + dx*side, this.aY - this.o.armLen*t, dz]; }
  legPt(side, t, dx = 0, dz = 0){ return [side*this.o.hipX + dx*side, TK.lerp(this.o.crotch, this.o.ankle, t), dz]; }
  blockAt(side, kind, t, w, h, d, col, o = {}){ // a block pinned to a limb (pockets, cuffs, pads)
    const p = kind === "arm" ? this.armPt(side, t, o.dx || 0, o.dz || 0) : this.legPt(side, t, o.dx || 0, o.dz || 0);
    this.add(TK.at(TK.blk(w, h, d, o.r ?? .25), p, o.rot ? [o.rot[0], o.rot[1]*side, o.rot[2]*side] : null), col, kind === "arm" ? this.wA(side) : this.wL(side)); return this;
  }
  hands(col, o = {}){ const s0 = (o.s || 1.4)*this.o.h/1.6*.95;
    for (const side of [-1, 1]){ const L = side > 0 ? "L" : "R", w = this.pos["hand" + L], X = w[0], Y = w[1], b = BI["hand" + L];
      this.add(TK.at(TK.blk(.034*s0, .06*s0, .05*s0, .3), [X, Y - .028*s0, .002]), col, b); // palm
      for (let i = 0; i < 4; i++){ const z = (.017 - i*.0115)*s0, L2 = (.034 - Math.abs(i - 1.3)*.004)*s0;
        this.add(TK.at(TK.blk(.017*s0, L2, .0105*s0, .45), [X - side*.003*s0, Y - .058*s0 - L2/2 + .006*s0, z], [0, 0, side*.08]), o.fingers || col, b); }
      this.add(TK.at(TK.blk(.014*s0, .032*s0, .013*s0, .45), [X - side*.012*s0, Y - .04*s0, .026*s0], [-.35, 0, -side*.45]), o.fingers || col, b); // thumb
    }
    return this; }
  shoes(col, o = {}){ const s0 = this.o.h/1.6*(o.s || 1), L = (o.len || .3)*s0, H = (o.ht || .1)*s0, W = (o.w || .13)*s0;
    for (const side of [-1, 1]){ const k = side > 0 ? "L" : "R", f = this.pos["foot" + k], b = BI["foot" + k];
      const X = f[0] + side*(o.out || 0), Y = f[1], z0 = L*.22;
      this.add(TK.at(TK.blk(W, H*.62, L*.98, .35, { taper: .92 }), [X, Y - H*.62/2 - H*.12, z0]), col, b); // upper
      this.add(TK.at(TK.blk(W*.98, H*.5, L*.42, .45), [X, Y - H*.5, z0 + L*.27]), o.toe || col, b); // toe box
      this.add(TK.at(TK.blk(W*1.05, H*.3, L*1.02, .3), [X, Y - H*.84, z0 + L*.005]), o.sole || "#ddd2bd", b); // sole
      if (o.tongue !== false) this.add(TK.at(TK.blk(W*.5, H*.42, L*.12, .4), [X, Y - H*.05, z0 + L*.12], [-.35, 0, 0]), o.tongueCol || col, b);
      if (o.laces) for (let i = 0; i < 3; i++) this.add(TK.at(TK.blk(W*.56, H*.06, L*.035, .4), [X, Y - H*.26 - i*H*.02, z0 + L*.2 + i*L*.065], [-.4, 0, 0]), o.laces, b);
      if (o.stripe) this.add(TK.at(TK.blk(W*1.01, H*.12, L*.6, .4), [X, Y - H*.5, z0 - L*.05]), o.stripe, b);
      if (o.boot) this.add(TK.at(TK.blk(W*.92, o.boot*s0, W*1.02, .3), [X, Y + o.boot*s0/2 - H*.15, z0 - L*.22]), col, b);
    }
    return this; }
  /* head: a rounded block skull, the jaw narrowing toward the chin */
  skull(o = {}){
    const h = this.head, g = TK.blk(h.w, h.h, h.d, o.r ?? .16, { seg: 4 }), p = g.attributes.position;
    for (let i = 0; i < p.count; i++){ const y = p.getY(i)/h.h + .5; let x = p.getX(i), z = p.getZ(i);
      const jaw = TK.sm(.45, 0, y)*(o.jaw ?? .12); x *= 1 - jaw; if (z > 0) z *= 1 - TK.sm(.3, 0, y)*(o.chin ?? .08);
      if (o.cheek) x *= 1 + Math.sin(y*PI)*o.cheek;
      p.setXYZ(i, x + h.c[0], p.getY(i) + h.c[1], z + h.c[2]); }
    g.computeVertexNormals(); this.add(g, this.skin, BI.head);
    if (o.ears !== false) for (const s of [-1, 1]) this.add(TK.at(TK.blk(h.w*.09, h.h*.3, h.d*.32, .35), [s*h.w*.5, h.c[1] - h.h*.06, -h.d*.06]), o.earCol || this.skin, BI.head);
    if (o.nose !== false) this.add(TK.at(TK.blk(h.w*.09, h.h*.1, h.d*.07, .4), [0, h.c[1] - h.h*.12, h.d/2 + h.d*.01]), o.noseCol || this.skin, BI.head);
    return this;
  }
  hp(x, y, z){ const h = this.head; return [h.c[0] + x*h.w/2, h.c[1] + y*h.h/2, h.c[2] + z*h.d/2]; } // head space (-1..1 box) -> bind space
  /* hair clump: a bevelled plank in head space, size in head units */
  clump(p, s, rot, col, o = {}){ const h = this.head;
    const g = TK.blk(s[0]*h.w/2, s[1]*h.h/2, s[2]*h.d/2, o.r ?? .3, { taper: o.taper, taperZ: o.taperZ, shear: o.shear, bend: o.bend });
    this.add(TK.at(g, this.hp(...p), rot || null), col || this.hairCol, o.bone ?? BI.head); return this; }
  swoop(pts, w, t, col, o = {}){ this.add(TK.strip(pts.map(q => this.hp(...q)), w*this.head.w/2, t*this.head.w/2, o), col || this.hairCol, o.bone ?? BI.head); return this; }
  // glasses: rims, bridge, temples back over the ears (E01)
  glasses(col, o = {}){ const h = this.head, y = h.c[1] + (o.y ?? .05)*h.h/2, z = h.d/2 + (o.z ?? .022)*h.d, lw = (o.lw ?? .34)*h.w, lh = (o.lh ?? .3)*h.h, gap = (o.gap ?? .11)*h.w, t = (o.t ?? .045)*h.h, d = .02*h.d;
    const parts = [], cx = gap/2 + lw/2;
    for (const s of [-1, 1]){ const X = s*cx;
      parts.push([TK.at(TK.blk(lw, t, d*1.4, .3), [X, y + lh/2 - t/2, z]), col], [TK.at(TK.blk(lw, t, d*1.4, .3), [X, y - lh/2 + t/2, z]), col]);
      parts.push([TK.at(TK.blk(t*1.05, lh, d*1.4, .3), [X - lw/2 + t/2, y, z]), col], [TK.at(TK.blk(t*1.05, lh, d*1.4, .3), [X + lw/2 - t/2, y, z]), col]);
      parts.push([TK.at(TK.blk(t*.9, t*.9, h.d*.62, .3), [s*(gap/2 + lw - t*.2), y + lh/2 - t, z - h.d*.31]), col]); // temple
      parts.push([TK.at(TK.blk(t*1.2, t*1.2, d*2, .3), [s*(gap/2 + lw - t*.2), y + lh/2 - t, z - d]), col]); // hinge block
    }
    parts.push([TK.at(TK.blk(gap + t, t*1.1, d*1.3, .3), [0, y + lh*.12, z]), col]);
    const fr = TK.model(parts, { wear: .04 }); const lens = TK.model([[TK.at(TK.blk(lw - t, lh - t, d*.3, .3), [-cx, y, z]), "#fff", "g"], [TK.at(TK.blk(lw - t, lh - t, d*.3, .3), [cx, y, z]), "#fff", "g"]]);
    const g = new THREE.Group(); g.add(fr, lens); g.name = "glasses";
    this.extras.push({ bone: "head", g }); return this;
  }
  /* sculpted face rig (C02): sclera plate, iris block, catchlight, brow bar, lids, mouth shapes */
  face(def = {}){ this.faceDef = Object.assign({ ex: .45, ey: -.02, ew: .36, eh: .42, iw: .5, ih: .88, by: .48, bw: .38, bt: .1, my: -.62, mw: .42, sclera: "#e9e5d7", iris: "#382419", catch: "#fff4e0", brow: this.hairCol || "#2b211d", lip: "#5a2f25" }, def); return this; }
  prop(name, bone, build, o = {}){ const g = new THREE.Group(); build(g); g.name = name; this.props.push({ name, bone, g, always: o.always }); return g; }
  finish(meta = {}){
    const group = new THREE.Group(), bones = [], P = this.pos;
    const parent = { hips: "root", spine: "hips", chest: "spine", neck: "chest", head: "neck", upperArmL: "chest", foreArmL: "upperArmL", handL: "foreArmL", upperArmR: "chest", foreArmR: "upperArmR", handR: "foreArmR", thighL: "hips", shinL: "thighL", footL: "shinL", thighR: "hips", shinR: "thighR", footR: "shinR" };
    for (const n of BONES){ const b = new THREE.Bone(); b.name = n; bones.push(b); }
    const by = Object.fromEntries(bones.map(b => [b.name, b]));
    for (const n of BONES){ const b = by[n], w = P[n]; if (n === "root"){ group.add(b); continue; } const pw = P[parent[n]]; b.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); by[parent[n]].add(b); }
    group.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(bones), geo = this.acc.geometry(true);
    const mesh = new THREE.SkinnedMesh(geo, TK.M.matteSk); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    group.add(mesh); mesh.bind(skel);
    let tris = geo.index.count/3;
    const local = (bone, g) => { const w = P[bone]; g.position.x -= w[0]; g.position.y -= w[1]; g.position.z -= w[2]; by[bone].add(g); };
    for (const e of this.extras){ local(e.bone, e.g); e.g.traverse(o => { if (o.geometry && o.geometry.index) tris += o.geometry.index.count/3; }); }
    const props = {};
    for (const pr of this.props){ by[pr.bone].add(pr.g); props[pr.name] = pr.g; pr.g.userData.always = pr.always; pr.g.visible = !!pr.always; }
    const face = this.faceDef ? TK.faceRig(this, by) : null;
    const rest = {}; for (const b of bones) rest[b.name] = b.position.clone();
    const rig = { group, bones: by, skel, mesh, face, props, rest, P: this.P, H: this.H, meta, tris, isRig: true };
    group.userData.rig = rig; return rig;
  }
}
TK.BChar = BChar;

/* the face rig: built in head-bone space so expressions are just transforms */
TK.MOUTHS = {
  line: [[-1, .02], [0, -.06], [1, .02]], smile: [[-1, .22], [-.5, -.06], [.5, -.06], [1, .22]], flat: [[-.7, 0], [.7, 0]], frown: [[-.8, -.12], [0, .06], [.8, -.12]],
  smirk: [[-.9, -.02], [0, -.05], [.7, .1], [1, .24]], closed: [[-.45, 0], [.45, 0]], sneer: [[-.9, -.08], [0, .02], [.9, .18]]
};
TK.EXPR = { // C03's twelve acting targets plus Kade's smirk and sneer
  neutral: { lid: .1, bt: 0, by: 0, m: "line" }, smile: { lid: .25, bt: .05, by: .02, m: "smile", eyeSq: .15 }, tired: { lid: .55, bt: -.12, by: -.03, m: "flat" },
  flat: { lid: .38, bt: 0, by: -.04, m: "flat" }, determined: { lid: .3, bt: -.32, by: -.05, m: "flat", look: 0 }, worried: { lid: .12, bt: .38, by: .03, m: "frown" },
  fear: { lid: -.05, bt: .5, by: .07, m: "O", ps: .72 }, pain: { lid: .7, bt: -.3, by: -.04, m: "grit" }, closed: { lid: 1, bt: 0, by: -.01, m: "line" },
  mouthA: { lid: .12, bt: .06, by: .01, m: "A" }, mouthO: { lid: .1, bt: .12, by: .02, m: "O" }, mouthClosed: { lid: .15, bt: 0, by: 0, m: "closed" },
  smirk: { lid: .32, bt: -.05, by: 0, m: "smirk", browUp: .05 }, sneer: { lid: .4, bt: -.25, by: -.03, m: "sneer" }, amber: { lid: .2, bt: -.2, by: -.02, m: "flat", glow: 1 }
};
TK.EXPR_ORDER = ["neutral", "smile", "tired", "flat", "determined", "worried", "fear", "pain", "closed", "mouthA", "mouthO", "mouthClosed"];
TK.EXPR_NAMES = { neutral: "Neutral", smile: "Small smile", tired: "Tired", flat: "Flat", determined: "Determined", worried: "Worried", fear: "Fear", pain: "Pain", closed: "Both eyes closed", mouthA: "Mouth A", mouthO: "Mouth O", mouthClosed: "Mouth closed", smirk: "Smirk", sneer: "Sneer", amber: "Amber" };
TK.faceRig = function(c, bones){
  const d = c.faceDef, h = c.head, W = h.w/2, Hh = h.h/2, zf = h.c[2] + h.d/2, hb = c.pos.head, g = new THREE.Group(); g.name = "face";
  g.position.set(-hb[0], -hb[1], -hb[2]); bones.head.add(g);
  const Y = y => h.c[1] + y*Hh, X = x => x*W, sc = Math.min(W, Hh);
  const eyes = [], lids = [], brows = [], pup = [];
  const ew = d.ew*W, eh = d.eh*Hh;
  for (const s of [-1, 1]){
    const e = new THREE.Group(); e.position.set(X(s*d.ex), Y(d.ey), zf); g.add(e);
    const scl = TK.model([[TK.blk(ew, eh, .012*sc*2, .22), d.sclera]], { wear: .02 }); scl.position.z = .004*sc; e.add(scl);
    const ir = new THREE.Group(); ir.position.z = .014*sc; e.add(ir); pup.push(ir);
    ir.add(TK.model([[TK.blk(ew*d.iw, eh*d.ih, .016*sc, .25), d.iris]], { wear: .02 }));
    const ct = TK.model([[TK.at(TK.blk(ew*.13, eh*.22, .008*sc, .3), [-s*ew*.1, eh*.17, .011*sc]), d.catch]], { wear: 0 }); ir.add(ct);
    if (d.glowEye){ const ge = new THREE.Mesh(TK.blk(ew*d.iw*1.02, eh*d.ih*1.02, .006*sc, .25), TK.glowMat(d.glowEye, 2.2)); ge.position.z = .012*sc; ge.visible = false; ge.userData.amber = true; ir.add(ge); }
    const lid = new THREE.Group(); lid.position.set(0, eh/2 + eh*.04, .028*sc); e.add(lid);
    const lg = TK.blk(ew*1.12, eh*1.1, .01*sc, .2); lg.translate(0, -eh*.55, 0); lid.add(TK.model([[lg, d.lidCol || c.skin]], { wear: .02 })); lid.scale.y = .1; lids.push(lid);
    const lash = TK.model([[TK.at(TK.blk(ew*1.14, eh*.13, .012*sc, .3), [0, -eh*1.1 + eh*.06, .003*sc]), d.lash || d.brow]], { wear: .02 }); lid.add(lash); lid.userData.lash = lash;
    const br = new THREE.Group(); br.position.set(X(s*d.ex), Y(d.by), zf + .016*sc); g.add(br);
    br.add(TK.model([[TK.blk(d.bw*W, d.bt*Hh, .024*sc, .3, { taper: d.browTaper || 1 }), d.brow]], { wear: .03 })); brows.push(br);
    eyes.push(e);
  }
  const mouth = new THREE.Group(); mouth.position.set(0, Y(d.my), zf + .004*sc); g.add(mouth);
  const mw = d.mw*W, shapes = {};
  for (const k in TK.MOUTHS){ const pts = TK.MOUTHS[k].map(p => [p[0]*mw/2, p[1]*mw/2, 0]); const geo = pts.length > 2 ? TK.strip(pts, .08*sc, .03*sc, { seg: 10, n: 3, side: [0, 1, 0] }) : TK.at(TK.blk(Math.abs(pts[1][0] - pts[0][0]), .075*sc, .03*sc, .45), [0, 0, 0]);
    const m = TK.model([[geo, d.lip]], { wear: .02 }); m.visible = k === "line"; mouth.add(m); shapes[k] = m; }
  shapes.A = TK.model([[TK.blk(mw*.62, mw*.42, .02*sc, .4), "#3a1714"], [TK.at(TK.blk(mw*.42, mw*.14, .02*sc, .45), [0, -mw*.11, .004*sc]), "#b5524a"], [TK.at(TK.blk(mw*.5, mw*.07, .02*sc, .45), [0, mw*.16, .006*sc]), "#efe6da"]], { wear: .02 });
  shapes.O = TK.model([[TK.blk(mw*.32, mw*.38, .02*sc, .45), "#3a1714"]], { wear: .02 });
  shapes.grit = TK.model([[TK.blk(mw*.78, mw*.26, .02*sc, .35), "#3a1714"], [TK.at(TK.blk(mw*.7, mw*.12, .02*sc, .3), [0, 0, .005*sc]), "#efe6da"]], { wear: .02 });
  for (const k of ["A", "O", "grit"]){ shapes[k].visible = false; mouth.add(shapes[k]); }
  if (d.extra) d.extra(g, { X, Y, zf, W, Hh, sc });
  const cur = { lid: .1, bt: 0, by: 0, ps: 1, look: 0, eyeSq: 0 };
  const face = { group: g, state: "neutral", cur, eyes, lids, brows, pup, mouth: shapes, def: d,
    setState(st){ this.target = TK.EXPR[st] ? st : ({ blink: "closed", happy: "smile", talk: "mouthA", fierce: "determined", jutsu: "determined" }[st] || "neutral"); if (this.state !== this.target){ this.state = this.target; const e = TK.EXPR[this.state]; for (const k in shapes) shapes[k].visible = k === e.m; } },
    update(dt){ const e = TK.EXPR[this.state], k = 1 - Math.exp(-dt*18);
      for (const [key, v] of [["lid", e.lid], ["bt", e.bt], ["by", e.by], ["ps", e.ps ?? 1], ["eyeSq", e.eyeSq || 0], ["bu", e.browUp || 0]]) cur[key] = (cur[key] ?? 0) + (v - (cur[key] ?? 0))*k;
      lids.forEach(l => { l.scale.y = Math.max(.02, Math.min(1, cur.lid)); });
      brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = -s*cur.bt*.9; b.position.y = Y(d.by) + cur.by*Hh + (i ? cur.bu*Hh : 0); });
      eyes.forEach(e2 => { e2.scale.y = 1 - cur.eyeSq; });
      pup.forEach(p => p.scale.setScalar(cur.ps));
      const glow = !!e.glow; g.traverse(o => { if (o.userData.amber) o.visible = glow || !!face.amber; });
    } };
  face.setState("neutral"); face.update(1);
  return face;
};

/* ---------- AK4 painted text and screens (canvas textures; the print finish swaps them for resin) ---------- */
TK.canvas = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.userData = { canvas: c, draw }; return t; };
TK.FONT = "'Spline Sans', 'Inter', system-ui, sans-serif"; TK.HAND = "'Caveat', 'Patrick Hand', cursive"; TK.MONO = "'JetBrains Mono', ui-monospace, monospace";
TK.decal = (tex, w, h, o = {}) => { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: o.transparent !== false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: o.side || THREE.FrontSide });
  if (o.glow) m.toneMapped = false; else m.color = new THREE.Color(o.dim ?? .9, o.dim ?? .9, o.dim ?? .9);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.userData.screen = true; p.userData.decal = !o.glow; p.renderOrder = 2; return p; };
TK.label = (text, o = {}) => TK.canvas(o.w || 512, o.h || 128, (x, W, H) => { if (o.bg){ x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
  x.fillStyle = o.col || "#f3b665"; x.font = `${o.weight || 700} ${o.size || H*.6}px ${o.font || TK.FONT}`; x.textAlign = "center"; x.textBaseline = "middle";
  if (o.spacing) x.letterSpacing = o.spacing + "px"; x.fillText(text, W/2, H/2 + (o.dy || 0)); });
