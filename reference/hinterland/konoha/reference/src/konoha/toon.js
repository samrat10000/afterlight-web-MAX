/* ============================================================
   KONOHA TOON KIT (KT0) — anime cel shading for Hinterland
   One skinned mesh per character (vertex colours, shared material),
   an inverted-hull ink outline sharing the same skeleton, and a painted
   face decal (canvas texture) so eyes blink, smile and talk.
   Port as src/game/art/toon/*.ts (see docs/plan/KONOHA.md KT0–KT6).
============================================================ */
const TK = {};
/* the model registry: everything the browser and the village can show.
   kind: character | beast | animal | building | prop. build() returns a rig (TK.Char.finish) or
   { group, update(t, dt, action), actions: [...] } for non-humanoids and static models. */
const MODELS = [];
TK.def = (kind, id, meta, build) => MODELS.push(Object.assign({ kind, id, build }, meta));
TK.lin = h => new THREE.Color(h).convertSRGBToLinear();
TK.sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
TK.lerp = (a, b, t) => a + (b - a)*t;

/* ---------- KT0 materials ---------- */
TK.grad = (() => { // dotNL*0.5+0.5 lookup: shadow, a thin warm terminator band, lit
  const v = [62, 62, 62, 62, 62, 128, 230, 255, 255, 255, 255, 255], d = new Uint8Array(v.length*4);
  v.forEach((x, i) => { d[i*4] = x; d[i*4 + 1] = Math.round(x*.97); d[i*4 + 2] = Math.min(255, Math.round(x*1.02)); d[i*4 + 3] = 255; });
  const t = new THREE.DataTexture(d, v.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})();
TK.rimPatch = (m, k = .22) => { // soft anime rim on the lit side, cheap
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace("#include <dithering_fragment>",
      `#include <dithering_fragment>
      { vec3 vn = normalize(vNormal); float rim = 1.0 - max(dot(vn, normalize(vViewPosition)), 0.0);
        gl_FragColor.rgb += smoothstep(.62, .82, rim) * ${k.toFixed(2)} * gl_FragColor.rgb; }`);
  };
  return m;
};
TK.body = TK.rimPatch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TK.grad, skinning: true }));
TK.flat = TK.rimPatch(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TK.grad }));
TK.body.toneMapped = TK.flat.toneMapped = false;
TK.outlines = {};
TK.outline = (skinned, w = .0016) => {
  const key = (skinned ? "s" : "f") + w;
  if (TK.outlines[key]) return TK.outlines[key];
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uW: { value: w }, uInk: { value: TK.lin("#1F1418") } }, THREE.UniformsLib.fog),
    vertexColors: true, skinning: skinned, fog: true, side: THREE.BackSide,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      #include <fog_pars_vertex>
      attribute vec3 onormal;
      uniform float uW;
      varying vec3 vC;
      void main(){
        vec3 objectNormal = onormal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #ifdef USE_INSTANCING
          transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz; objectNormal = mat3(instanceMatrix) * objectNormal;
        #endif
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        vec3 n = normalize(normalMatrix * objectNormal);
        float d = clamp(-mvPosition.z, .6, 14.0);
        mvPosition.xyz += n * uW * d;
        gl_Position = projectionMatrix * mvPosition;
        vC = color;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uInk; varying vec3 vC;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(mix(uInk, vC*.22, .35), 1.0);
        #include <fog_fragment>
      }`
  });
  m.toneMapped = false;
  return TK.outlines[key] = m;
};

/* ---------- KT1 geometry: an accumulator of parts with colours + bone weights ---------- */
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
    smoothNormalsAttr(g); g.computeBoundingSphere(); return g;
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

/* ---------- KT2 faces: painted canvas decal ---------- */
TK.FACE = { yMin: -1.32, yMax: 1.12, S: 512 }; // head-space y range mapped to the canvas
TK.fy = y => (1 - (y - TK.FACE.yMin)/(TK.FACE.yMax - TK.FACE.yMin))*TK.FACE.S; // head units -> canvas px
TK.fx = x => (x + 1)/2*TK.FACE.S;
TK.faceTex = function(def, state){
  const S = TK.FACE.S, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d"), fx = TK.fx, fy = TK.fy, U = S/2; // U = one head radius in px
  x.lineCap = x.lineJoin = "round";
  const ink = def.ink || "#2A1A16", E = def.eye || {}, ey = E.y ?? -.08, ex = E.x ?? .36, ew = (E.w ?? .3)*U, eh = (E.h ?? .3)*U;
  const closed = state === "blink" || state === "happy" || E.style === "closed";
  // blush / marks under everything
  if (def.blush){ x.fillStyle = def.blush; for (const s of [-1, 1]){ x.beginPath(); x.ellipse(fx(s*.5), fy(-.36), U*.13, U*.05, 0, 0, Math.PI*2); x.globalAlpha = .45; x.fill(); x.globalAlpha = 1; } }
  for (const s of [-1, 1]){ // s = -1 viewer-left (character's right)
    if (E.hide === s) continue;
    const cx = fx(s*ex), cy = fy(ey);
    const outer = s; // outer corner direction in x
    if (closed){
      x.strokeStyle = ink; x.lineWidth = U*.035; x.beginPath();
      if (state === "happy"){ x.moveTo(cx - ew*.5, cy + eh*.05); x.quadraticCurveTo(cx, cy - eh*.42, cx + ew*.5, cy + eh*.05); }
      else { x.moveTo(cx - ew*.5, cy); x.quadraticCurveTo(cx, cy + eh*.18, cx + ew*.5, cy); }
      x.stroke();
    } else {
      // eye shape: upper lid arcs higher toward the outer corner
      const L = cx - ew*.5, R = cx + ew*.5, top = cy - eh*.5, bot = cy + eh*.42;
      const shape = () => { x.beginPath(); x.moveTo(L, cy + eh*.05); x.bezierCurveTo(L + ew*.12, top, R - ew*.2, top - eh*.02, R, cy - eh*.12 + (outer > 0 ? 0 : 0)); x.bezierCurveTo(R - ew*.04, cy + eh*.25, R - ew*.25, bot, cx, bot); x.bezierCurveTo(L + ew*.2, bot, L + ew*.02, cy + eh*.3, L, cy + eh*.05); x.closePath(); };
      x.save(); if (outer < 0) { x.translate(cx*2, 0); x.scale(-1, 1); }
      shape(); x.fillStyle = E.sclera || "#FFFDF8"; x.fill(); x.clip();
      // iris
      const ix = cx + (E.look || 0)*ew*.12*outer, iy = cy + eh*.04, irw = ew*(E.iw ?? .3), irh = eh*(E.ih ?? .5);
      if (E.style === "pale"){ // byakugan family: pale lavender, no pupil
        const g = x.createRadialGradient(ix, iy, 1, ix, iy, irw*1.1); g.addColorStop(0, "#F4F0FA"); g.addColorStop(1, E.iris || "#C9C2DE");
        x.fillStyle = g; x.beginPath(); x.ellipse(ix, iy, irw, irh, 0, 0, Math.PI*2); x.fill();
        x.strokeStyle = "rgba(120,110,160,.5)"; x.lineWidth = U*.012; x.stroke();
      } else {
        const g = x.createLinearGradient(0, iy - irh, 0, iy + irh); g.addColorStop(0, E.irisDark || "#141018"); g.addColorStop(.45, E.iris || "#3A6FD0"); g.addColorStop(1, E.irisLight || E.iris || "#7FB4F0");
        x.fillStyle = g; x.beginPath(); x.ellipse(ix, iy, irw, irh, 0, 0, Math.PI*2); x.fill();
        x.strokeStyle = "rgba(10,8,12,.85)"; x.lineWidth = U*.014; x.stroke();
        if (E.style === "sharingan"){
          x.strokeStyle = "rgba(20,0,0,.8)"; x.lineWidth = U*.01; x.beginPath(); x.ellipse(ix, iy, irw*.6, irh*.6, 0, 0, Math.PI*2); x.stroke();
          x.fillStyle = "#120808"; x.beginPath(); x.ellipse(ix, iy, irw*.22, irh*.22, 0, 0, Math.PI*2); x.fill();
          for (let k = 0; k < 3; k++){ const a = k/3*Math.PI*2 - Math.PI/2; const tx = ix + Math.cos(a)*irw*.6, ty = iy + Math.sin(a)*irh*.6;
            x.beginPath(); x.arc(tx, ty, irw*.13, 0, Math.PI*2); x.fill(); x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx + Math.cos(a + 1.4)*irw*.35, ty + Math.sin(a + 1.4)*irh*.35, tx + Math.cos(a + 2)*irw*.2, ty + Math.sin(a + 2)*irh*.25); x.lineWidth = U*.02; x.strokeStyle = "#120808"; x.stroke(); }
        } else if (E.style === "rinnegan"){
          x.strokeStyle = "#3B2E58"; x.lineWidth = U*.01; for (let k = 1; k <= 4; k++){ x.beginPath(); x.ellipse(ix, iy, irw*k/4.4, irh*k/4.4, 0, 0, Math.PI*2); x.stroke(); }
        } else if (E.style === "rings"){ // Gaara: small pupil, pale green
          x.fillStyle = "#1A2A1C"; x.beginPath(); x.ellipse(ix, iy, irw*.2, irh*.2, 0, 0, Math.PI*2); x.fill();
        } else {
          x.fillStyle = "rgba(8,6,12,.95)"; x.beginPath(); x.ellipse(ix, iy - irh*.05, irw*.46, irh*.5, 0, 0, Math.PI*2); x.fill();
        }
        if (E.style !== "flat"){ x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.ellipse(ix - irw*.32*outer, iy - irh*.38, irw*.3, irh*.2, -.3*outer, 0, Math.PI*2); x.fill();
          x.beginPath(); x.arc(ix + irw*.38*outer, iy + irh*.42, irw*.12, 0, Math.PI*2); x.fill(); }
      }
      // upper lid shadow
      x.fillStyle = "rgba(60,30,40,.18)"; x.fillRect(L, top - eh, ew, eh*1.22);
      x.restore();
      // lash line
      x.save(); if (outer < 0) { x.translate(cx*2, 0); x.scale(-1, 1); }
      x.strokeStyle = ink; x.lineWidth = U*(E.lash ?? .045); x.beginPath(); x.moveTo(L - ew*.02, cy + eh*.08); x.bezierCurveTo(L + ew*.12, top - eh*.02, R - ew*.2, top - eh*.04, R + ew*.04, cy - eh*.14); x.stroke();
      if (E.fem){ x.lineWidth = U*.03; x.beginPath(); x.moveTo(R - ew*.02, cy - eh*.12); x.lineTo(R + ew*.18, cy - eh*.3); x.stroke(); x.beginPath(); x.moveTo(R - ew*.08, cy - eh*.28); x.lineTo(R + ew*.08, cy - eh*.48); x.lineWidth = U*.022; x.stroke(); }
      x.lineWidth = U*.012; x.strokeStyle = "rgba(42,26,22,.7)"; x.beginPath(); x.moveTo(cx - ew*.15, bot + eh*.02); x.quadraticCurveTo(cx + ew*.15, bot + eh*.04, R - ew*.12, cy + eh*.28); x.stroke();
      if (E.lowerLash !== false && !E.fem){ x.lineWidth = U*.015; x.beginPath(); x.moveTo(R - ew*.06, cy + eh*.1); x.lineTo(R - ew*.1, cy + eh*.3); x.stroke(); }
      x.restore();
      if (E.rings){ x.strokeStyle = "rgba(25,15,20,.85)"; x.lineWidth = U*.05; x.beginPath(); x.ellipse(cx, cy, ew*.62, eh*.66, 0, 0, Math.PI*2); x.stroke(); }
      if (E.lines){ x.strokeStyle = "rgba(60,35,30,.5)"; x.lineWidth = U*.012; x.beginPath(); x.moveTo(cx - ew*.2*s, cy + eh*.6); x.lineTo(cx + ew*.25*s, cy + eh*.55); x.stroke(); }
      if (E.veins && state === "jutsu"){ x.strokeStyle = "rgba(90,70,120,.6)"; x.lineWidth = U*.012; for (let k = 0; k < 4; k++){ x.beginPath(); x.moveTo(cx + s*ew*.55, cy - eh*.2 + k*eh*.15); x.quadraticCurveTo(cx + s*ew*.8, cy - eh*.5 + k*eh*.2, cx + s*ew*.95, cy - eh*.9 + k*eh*.25); x.stroke(); } }
    }
    // brows
    const B = def.brow || {}; if (B.none) continue;
    const by = fy(B.y ?? .2), bt = U*(B.t ?? .035), tilt = (state === "fierce" ? .06 : 0) + (B.tilt ?? 0), bw = ew*(B.w ?? .55);
    x.strokeStyle = B.col || ink; x.lineWidth = bt; x.beginPath();
    const bx0 = cx - s*ew*.05, bx1 = cx + s*bw*1.0;
    x.moveTo(fx(s*.12) + s*ew*.05, by + U*tilt); x.quadraticCurveTo(cx + s*bw*.3, by - U*.04, bx1, by + U*.02 - U*tilt*.3); x.stroke();
    if (B.thick){ x.lineWidth = bt*2.2; x.beginPath(); x.moveTo(fx(s*.13), by + U*.01); x.quadraticCurveTo(cx, by - U*.06, cx + s*bw*.95, by); x.stroke(); }
  }
  // nose (a soft shadow tick)
  if (!def.mask){ x.strokeStyle = "rgba(150,80,60,.55)"; x.lineWidth = U*.018; x.beginPath(); x.moveTo(fx(.03), fy(-.36)); x.lineTo(fx(-.01), fy(-.42)); x.stroke(); }
  // mouth
  if (!def.mask){
    const my = fy(def.mouthY ?? -.66), mw = U*(def.mouthW ?? .16);
    const m = state === "talk" ? "open" : state === "happy" ? (def.smile || "grin") : state === "fierce" ? "shout" : (def.mouth || "flat");
    x.strokeStyle = ink; x.lineWidth = U*.022;
    if (m === "flat"){ x.beginPath(); x.moveTo(fx(0) - mw*.55, my); x.quadraticCurveTo(fx(0), my + U*.012, fx(0) + mw*.55, my - U*.005); x.stroke(); }
    else if (m === "smile"){ x.beginPath(); x.moveTo(fx(0) - mw*.6, my - U*.02); x.quadraticCurveTo(fx(0), my + U*.06, fx(0) + mw*.6, my - U*.02); x.stroke(); }
    else if (m === "small"){ x.beginPath(); x.moveTo(fx(0) - mw*.3, my); x.lineTo(fx(0) + mw*.3, my); x.stroke(); }
    else if (m === "smirk"){ x.beginPath(); x.moveTo(fx(0) - mw*.5, my + U*.01); x.quadraticCurveTo(fx(.04), my + U*.02, fx(0) + mw*.6, my - U*.04); x.stroke(); }
    else { // open: grin / talk / shout
      const big = m === "grin" ? 1.25 : m === "shout" ? 1 : .55, h = U*(m === "grin" ? .17 : m === "shout" ? .2 : .1);
      x.beginPath(); x.moveTo(fx(0) - mw*.7*big, my - U*.03);
      x.quadraticCurveTo(fx(0), my - U*.05, fx(0) + mw*.7*big, my - U*.03);
      x.quadraticCurveTo(fx(0) + mw*.4*big, my + h, fx(0), my + h); x.quadraticCurveTo(fx(0) - mw*.4*big, my + h, fx(0) - mw*.7*big, my - U*.03);
      x.closePath(); x.fillStyle = "#5A1A1E"; x.fill(); x.stroke();
      x.save(); x.clip(); x.fillStyle = "#D85A5A"; x.beginPath(); x.ellipse(fx(0), my + h, mw*.45*big, h*.45, 0, 0, Math.PI*2); x.fill();
      x.fillStyle = "#FFFFFF"; x.fillRect(fx(0) - mw*big, my - U*.06, mw*2*big, U*.045); x.restore();
    }
  }
  // character marks
  for (const mk of def.marks || []) mk(x, U, fx, fy, state);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
};
// reusable marks
TK.MARK = {
  whiskers: (x, U, fx, fy) => { x.strokeStyle = "rgba(70,40,30,.85)"; x.lineWidth = U*.018; for (const s of [-1, 1]) for (let k = 0; k < 3; k++){ x.beginPath(); x.moveTo(fx(s*.4), fy(-.34 - k*.085)); x.lineTo(fx(s*.68), fy(-.32 - k*.09 + (k - 1)*.025)); x.stroke(); } },
  fangs: (x, U, fx, fy) => { x.fillStyle = "#B8282A"; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.42), fy(-.26)); x.lineTo(fx(s*.62), fy(-.3)); x.lineTo(fx(s*.5), fy(-.56)); x.closePath(); x.fill(); } },
  swirls: (x, U, fx, fy) => { x.strokeStyle = "#B8302E"; x.lineWidth = U*.025; for (const s of [-1, 1]){ const cx = fx(s*.58), cy = fy(-.42); x.beginPath(); for (let a = 0; a < 9; a += .2){ const r = U*.012*a; x.lineTo(cx + Math.cos(a*s)*r, cy + Math.sin(a*s)*r); } x.stroke(); } },
  diamond: (x, U, fx, fy) => { x.fillStyle = "#8A3FB0"; x.beginPath(); x.moveTo(fx(0), fy(.5)); x.lineTo(fx(.05), fy(.42)); x.lineTo(fx(0), fy(.34)); x.lineTo(fx(-.05), fy(.42)); x.closePath(); x.fill(); },
  tears: (x, U, fx, fy) => { x.strokeStyle = "#B8282A"; x.lineWidth = U*.024; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.36), fy(-.24)); x.lineTo(fx(s*.4), fy(-.56)); x.stroke(); } },
  scarNose: (x, U, fx, fy) => { x.strokeStyle = "rgba(120,60,50,.8)"; x.lineWidth = U*.02; x.beginPath(); x.moveTo(fx(-.42), fy(-.3)); x.lineTo(fx(.42), fy(-.33)); x.stroke(); },
  ai: (x, U, fx, fy) => { x.save(); x.fillStyle = "#B8282A"; x.font = `bold ${U*.26}px serif`; x.textAlign = "center"; x.translate(fx(.28), fy(.38)); x.rotate(-.2); x.fillText("愛", 0, 0); x.restore(); },
  lineUnderEyes: (x, U, fx, fy) => { x.strokeStyle = "rgba(70,40,40,.55)"; x.lineWidth = U*.014; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.24), fy(-.24)); x.lineTo(fx(s*.18), fy(-.36)); x.stroke(); } },
  sasori: () => {},
  scarEye: (x, U, fx, fy) => { x.strokeStyle = "rgba(110,50,45,.85)"; x.lineWidth = U*.022; x.beginPath(); x.moveTo(fx(.36), fy(.24)); x.lineTo(fx(.38), fy(-.4)); x.stroke(); },
  beard: (col) => (x, U, fx, fy) => { x.fillStyle = col; x.beginPath(); x.moveTo(fx(-.5), fy(-.5)); x.quadraticCurveTo(fx(-.3), fy(-1.1), fx(0), fy(-1.18)); x.quadraticCurveTo(fx(.3), fy(-1.1), fx(.5), fy(-.5)); x.lineTo(fx(.3), fy(-.62)); x.quadraticCurveTo(fx(0), fy(-.56), fx(-.3), fy(-.62)); x.closePath(); x.fill(); },
  stubble: (x, U, fx, fy) => { x.fillStyle = "rgba(70,60,50,.18)"; x.beginPath(); x.ellipse(fx(0), fy(-.82), U*.4, U*.26, 0, 0, Math.PI*2); x.fill(); },
  wrinkles: (x, U, fx, fy) => { x.strokeStyle = "rgba(110,70,55,.5)"; x.lineWidth = U*.012; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.2), fy(-.5)); x.quadraticCurveTo(fx(s*.3), fy(-.62), fx(s*.28), fy(-.75)); x.stroke(); x.beginPath(); x.moveTo(fx(s*.55), fy(-.02)); x.lineTo(fx(s*.66), fy(.02)); x.stroke(); } x.beginPath(); x.moveTo(fx(-.2), fy(.42)); x.lineTo(fx(.2), fy(.42)); x.stroke(); },
  glasses: (col) => (x, U, fx, fy) => { x.strokeStyle = col || "#40362E"; x.lineWidth = U*.02; for (const s of [-1, 1]){ x.beginPath(); x.ellipse(fx(s*.36), fy(-.08), U*.18, U*.14, 0, 0, Math.PI*2); x.stroke(); } x.beginPath(); x.moveTo(fx(-.18), fy(-.06)); x.lineTo(fx(.18), fy(-.06)); x.stroke(); },
  paint: (col, kind) => (x, U, fx, fy) => { x.fillStyle = col; if (kind === "kankuro"){ x.beginPath(); x.moveTo(fx(-.1), fy(.4)); x.lineTo(fx(0), fy(.05)); x.lineTo(fx(.1), fy(.4)); x.fill(); for (const s of [-1, 1]){ x.fillRect(fx(s*.5) - U*.04, fy(-.2), U*.08, U*.4); } } },
};

/* ---------- KT3 the character builder ---------- */
const BONES = ["root", "hips", "spine", "chest", "neck", "head", "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"];
TK.BONES = BONES;
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
TK.BI = BI;
class Char {
  // o: {h height m, heads (5 kid, 6 teen, 7 adult, 7.5 tall), sex "m"|"f", build 0..1 (bulk), skin}
  constructor(o){
    this.o = o; const H = this.H = o.h || 1.65, heads = o.heads || 6.2, f = o.sex === "f";
    const bulk = this.bulk = o.build ?? .3, R = this.R = H/heads/2.15*(o.headScale || 1);
    const chin = H - R*(1.08 + 1.18) - (o.hairTop || 0);
    const headC = chin + R*1.18, neckLen = H*.032*(o.neck || 1);
    const shY = chin - neckLen - H*.012, leg = H*(o.legs || (heads < 5.5 ? .42 : .47));
    const shW = H*(f ? .079 : .089)*(1 + bulk*.22)*(o.shoulders || 1), hipW = H*(f ? .084 : .074)*(1 + bulk*.12)*(o.hips || 1);
    const arm = shY - H*.012, elbow = arm - H*.18*(o.arms || 1), wrist = elbow - H*.155*(o.arms || 1);
    const thighY = leg + H*.012, knee = H*.055 + (leg - H*.055)*.5, ankle = H*.052;
    this.P = { H, R, headC, chin, shY, leg, shW, hipW, arm, elbow, wrist, thighY, knee, ankle, neckLen, sex: o.sex, f };
    this.armX = shW + H*.004; this.legX = hipW*.55;
    const P = this.P;
    this.pos = { root: [0, 0, 0], hips: [0, leg + H*.03, 0], spine: [0, leg + H*.1, 0], chest: [0, leg + H*.19, 0], neck: [0, shY + H*.01, 0], head: [0, chin + R*.25, -R*.05],
      upperArmL: [this.armX, arm, 0], foreArmL: [this.armX + H*.006, elbow, 0], handL: [this.armX + H*.01, wrist, 0],
      upperArmR: [-this.armX, arm, 0], foreArmR: [-this.armX - H*.006, elbow, 0], handR: [-this.armX - H*.01, wrist, 0],
      thighL: [this.legX, thighY, 0], shinL: [this.legX, knee, 0], footL: [this.legX, ankle, 0],
      thighR: [-this.legX, thighY, 0], shinR: [-this.legX, knee, 0], footR: [-this.legX, ankle, 0] };
    this.acc = new Acc(); this.props = []; this.face = null; this.skin = o.skin || "#F3CDA6";
  }
  hp(x, y, z){ const R = this.P.R; return [x*R, this.P.headC + y*R, z*R]; } // head space -> bind space
  add(geo, col, wt){ this.acc.add(geo, col, wt); return this; }
  /* --- weights --- */
  wTorso(){ const p = this.pos; return v => {
    const y = v[1] ?? v.y, a = TK.sm(p.hips[1] + this.H*.005, p.spine[1] + this.H*.03, y), b = TK.sm(p.spine[1] + this.H*.03, p.chest[1] + this.H*.02, y);
    if (b > 0) { const n = TK.sm(this.P.shY + this.H*.005, this.P.shY + this.H*.03, y); if (n > 0) return [[BI.chest, 1 - n], [BI.neck, n]]; return [[BI.spine, 1 - b], [BI.chest, b]]; }
    return [[BI.hips, 1 - a], [BI.spine, a]]; }; }
  wArm(side){ const L = side > 0 ? "L" : "R", P = this.P; return v => {
    const y = v.y, t = (P.arm - y)/(P.arm - P.wrist);
    if (t < .06){ const k = TK.sm(-.06, .06, t); return [[BI.chest, 1 - k], [BI["upperArm" + L], k]]; }
    const k = TK.sm(.44, .56, t); return [[BI["upperArm" + L], 1 - k], [BI["foreArm" + L], k]]; }; }
  wLeg(side){ const L = side > 0 ? "L" : "R", P = this.P; return v => {
    const y = v.y, t = (P.thighY - y)/(P.thighY - P.ankle);
    if (t < .08){ const k = TK.sm(-.12, .08, t); return [[BI.hips, 1 - k], [BI["thigh" + L], k]]; }
    if (t > .97) return [[BI["shin" + L], 1]];
    const k = TK.sm(.44, .56, t); return [[BI["thigh" + L], 1 - k], [BI["shin" + L], k]]; }; }
  wRobe(){ const p = this.pos, P = this.P; return v => { // skirts follow the legs a little
    const y = v.y; if (y > P.leg) return this.wTorso()(v);
    const s = v.x >= 0 ? "L" : "R", k = Math.min(1, Math.abs(v.x)/(P.hipW*1.3))*.55*TK.sm(P.leg, P.knee, y);
    return [[BI.hips, 1 - k], [BI["thigh" + s], k]]; }; }
  /* --- body pieces --- */
  torso(col, o = {}){ // the clothed or bare torso shell, pelvis to neck base
    const P = this.P, H = P.H, b = this.bulk, f = P.f, pf = o.puff || 1, belly = o.belly || 0;
    const sw = P.shW, hw = P.hipW;
    const ring = (y, rx, rz, z = 0, n = 2.4) => ({ c: [0, y, z], rx: rx*pf, rz: rz*pf, n });
    const rs = [
      ring(P.leg - H*.012, hw*.62, H*.05),
      ring(P.leg + H*.025, hw*1.0, H*(.06 + belly*.02), 0, 2.2),
      ring(P.leg + H*.075, hw*(f ? .92 : .95)*(1 + belly*.3), H*(.056 + belly*.05), belly*H*.02, 2.2),
      ring(P.leg + H*.12, H*(f ? .074 : .082)*(1 + b*.2)*(1 + belly*.4), H*(.054 + belly*.06), H*(.004 + belly*.025)),
      ring(P.leg + H*.17, H*(f ? .08 : .092)*(1 + b*.2)*(1 + belly*.3), H*(.058 + belly*.05), H*(.006 + belly*.02)),
      ring(P.shY - H*.075, sw*(f ? .86 : .92), H*(f ? .066 : .068)*(1 + b*.2), H*.008, 2.3),
      ring(P.shY - H*.035, sw*.98, H*.062*(1 + b*.15), H*.002, 2.4),
      ring(P.shY - H*.008, sw*.86, H*.052*(1 + b*.1), -H*.004, 2.4),
      ring(P.shY + H*.01, sw*.52, H*.042, -H*.006, 2.2),
      ring(P.shY + H*.02, H*.034, H*.032, -H*.006, 2)];
    this.add(TK.loft(rs, 28, { bot: H*.02, top: 0, dense: H*.012 }), col, this.wTorso());
    if (f && o.bust !== false){ const bs = o.bust || 1; for (const s of [-1, 1]) this.add(TK.ellip([s*H*.04, P.shY - H*.085, H*.05], H*.042*bs, H*.04*bs, H*.036*bs, 14, 10), typeof col === "function" ? col : (o.bustCol || col), this.wTorso()); }
    return this;
  }
  neck(col){ const P = this.P, H = P.H, R = P.R;
    this.add(TK.loft([{ c: [0, P.shY - H*.005, -R*.08], rx: R*.36, rz: R*.36 }, { c: [0, P.chin + R*.4, -R*.15], rx: R*.32, rz: R*.33 }], 14), col || this.skin,
      v => { const k = TK.sm(P.shY, P.chin + R*.2, v.y); return [[BI.neck, 1 - k*.6], [BI.head, k*.6]]; });
    return this; }
  // limb bands: kind "arm"|"leg", side ±1, t0..t1 along limb, colour, puff (cloth > 1), o: {cuff, n}
  limb(kind, side, t0, t1, col, puff = 1, o = {}){
    const P = this.P, H = P.H, b = this.bulk, f = P.f, rings = [], N = Math.max(3, Math.round((t1 - t0)*16));
    const x0 = kind === "arm" ? side*this.armX : side*this.legX, x1 = kind === "arm" ? side*(this.armX + H*.012) : side*(this.legX + H*.004);
    const y0 = kind === "arm" ? P.arm : P.thighY, y1 = kind === "arm" ? P.wrist : P.ankle;
    const prof = kind === "arm"
      ? (t => { const r = t < .5 ? TK.lerp(.034, .025, t/.5) + Math.sin(t/.5*Math.PI)*.002 : TK.lerp(.027, .018, (t - .5)/.5) + Math.sin((t - .5)/.5*Math.PI)*.004; return H*r*(1 + b*.35)*(f ? .88 : 1); })
      : (t => { const r = t < .5 ? TK.lerp(f ? .06 : .054, .034, Math.pow(t/.5, .8)) : TK.lerp(.034, .023, (t - .5)/.5) + Math.sin(Math.min(1, (t - .5)/.35)*Math.PI)*.008; return H*r*(1 + b*.25); });
    for (let i = 0; i <= N; i++){
      const t = TK.lerp(t0, t1, i/N), r = prof(t)*puff*(o.flare ? 1 + o.flare*Math.pow((t - t0)/(t1 - t0), 2) : 1);
      const zOff = kind === "leg" ? (t > .5 ? -Math.sin((t - .5)/.5*Math.PI)*H*.008 : H*.004) : 0;
      rings.push({ c: [TK.lerp(x0, x1, t), TK.lerp(y0, y1, t), zOff], rx: r*(kind === "arm" ? .92 : 1), rz: r, n: o.n || 2 });
    }
    if (kind === "arm" && t0 === 0) rings[0].rx *= 1.05;
    const top = t0 === 0 ? (kind === "arm" ? H*.03*(1 + b*.2) : undefined) : (o.open ? undefined : 0);
    const bot = o.open ? undefined : (t1 >= .999 ? H*.01 : 0);
    const g = TK.loft(rings, o.radial || 14, { bot: top, top: bot });
    this.add(g, col, kind === "arm" ? this.wArm(side) : this.wLeg(side));
    if (o.cuff){ const r = prof(t1)*puff*1.12, yy = TK.lerp(y0, y1, t1); this.add(TK.loft([{ c: [TK.lerp(x0, x1, t1), yy + H*.012, 0], rx: r, rz: r }, { c: [TK.lerp(x0, x1, t1), yy - H*.004, 0], rx: r, rz: r }], 14, { top: 0, bot: 0 }), o.cuff, kind === "arm" ? this.wArm(side) : this.wLeg(side)); }
    return this;
  }
  arms(bands){ for (const s of [-1, 1]) for (const b of bands) this.limb("arm", s, b[0], b[1], b[2], b[3] || 1, b[4] || {}); return this; }
  legs(bands){ for (const s of [-1, 1]) for (const b of bands) this.limb("leg", s, b[0], b[1], b[2], b[3] || 1, b[4] || {}); return this; }
  hands(col, o = {}){ const P = this.P, H = P.H, sc = (o.scale || 1)*H/1.65;
    for (const s of [-1, 1]){
      const bn = BI[s > 0 ? "handL" : "handR"], w = this.pos[s > 0 ? "handL" : "handR"], X = w[0], Y = w[1];
      const pc = o.glove || col;
      this.add(TK.xf(TK.rbox(.024*sc, .07*sc, .062*sc, .011*sc, 2), [X + s*.002*sc, Y - .038*sc, .002*sc]), pc, bn);
      for (let i = 0; i < 4; i++){ const z = (.022 - i*.014)*sc, L = (.05 - Math.abs(i - 1.2)*.006)*sc;
        this.add(TK.tube([[X, Y - .068*sc, z], [X - s*.002*sc, Y - .068*sc - L*.6, z + .002*sc], [X - s*.012*sc, Y - .068*sc - L, z + .004*sc]], t => [.0072*sc*(1 - t*.25), .0072*sc*(1 - t*.25)], 6, { seg: 4 }), o.fingerCol || col, bn); }
      this.add(TK.tube([[X - s*.004*sc, Y - .025*sc, .03*sc], [X - s*.012*sc, Y - .048*sc, .043*sc], [X - s*.018*sc, Y - .066*sc, .045*sc]], t => [.0085*sc*(1 - t*.2), .0085*sc*(1 - t*.2)], 6, { seg: 4 }), o.fingerCol || col, bn);
    }
    return this; }
  // shoes: "sandal" (open toes, ninja), "geta", "boot", "slipper"
  feet(kind, col, o = {}){ const P = this.P, H = P.H, sc = H/1.65*(o.scale || 1);
    for (const s of [-1, 1]){
      const bn = BI[s > 0 ? "footL" : "footR"], w = this.pos[s > 0 ? "footL" : "footR"], X = w[0] + s*.004, Y = w[1];
      const rings = [];
      const prof = [[-.045, .03, .032, .03], [-.02, .04, .036, .048], [.03, .036, .03, .05], [.08, .03, .022, .046], [.12, .02, .015, .04], [.135, .013, .012, .034]]; // z, height, half-w, ...
      for (const p of prof) rings.push({ c: [X, Y - .03*sc + p[1]*sc*.5 - .008*sc, p[0]*sc], rx: p[2]*sc*1.05, rz: p[1]*sc*.62, n: 2.6 });
      const footGeo = TK.loft(rings, 14, { axis: "z", top: .006*sc, bot: .012*sc });
      const toeZ = .06*sc, skin = this.skin;
      if (kind === "sandal"){
        this.add(footGeo, v => v.z > toeZ && v.y > Y - .052*sc ? skin : (v.y < Y - .052*sc ? (o.sole || "#3A3330") : col), bn);
        for (let k = 0; k < 4; k++) this.add(TK.ellip([X + s*(.012 - k*.009)*sc, Y - .048*sc, (.135 - k*.006 - Math.abs(k - 1)*.004)*sc], .0055*sc, .0055*sc, .007*sc, 6, 5), skin, bn);
      } else this.add(footGeo, v => v.y < Y - .052*sc ? (o.sole || "#2E2826") : col, bn);
      if (kind === "geta"){ for (const z of [-.02, .08]) this.add(TK.xf(TK.rbox(.05*sc, .035*sc, .02*sc, .004*sc, 1), [X, Y - .085*sc, z*sc]), "#6B4A30", bn); this.add(TK.xf(TK.rbox(.07*sc, .014*sc, .2*sc, .004*sc, 1), [X, Y - .065*sc, .045*sc]), "#8A6440", bn); }
      if (kind === "sandal") this.add(TK.xf(TK.rbox(.07*sc, .01*sc, .2*sc, .004*sc, 1), [X, Y - .062*sc, .042*sc]), o.sole || "#3A3330", bn);
    }
    return this; }
  head(o = {}){ // skull + jaw with the anime chin; o.mask colour paints the lower face (Kakashi)
    const P = this.P, R = P.R, g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position, v = new THREE.Vector3();
    const jaw = o.jaw ?? .4, chin = o.chin ?? 1, wide = o.wide ?? 1;
    for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, jaw, chin, wide); p.setXYZ(i, v.x*R, v.y*R + P.headC, v.z*R); }
    g.deleteAttribute("uv"); g.computeVertexNormals(); TK.faceNormals(g, P.headC, R);
    const mask = o.mask, my = o.maskY ?? -.38, skin = this.skin;
    this.add(g, mask ? (q => ((q.y - P.headC)/R < my - Math.max(0, -q.z/R)*.5 ? mask : skin)) : skin, BI.head);
    if (o.ears !== false) for (const s of [-1, 1]) this.add(TK.xf(TK.ellip([0, 0, 0], .1*R, .2*R, .1*R, 10, 8), [s*.9*R*wide, P.headC - .14*R, -.08*R], [0, 0, s*.2]), skin, BI.head);
    this.faceDef = o.face || {}; this.faceDef.mask = !!mask;
    // face decal geometry: the front of the same deformed sphere, nudged out
    const fg = new THREE.SphereGeometry(1.004, 40, 30, Math.PI*.12, Math.PI*.76, Math.PI*.18, Math.PI*.7), fp = fg.attributes.position, uv = fg.attributes.uv;
    for (let i = 0; i < fp.count; i++){ v.set(fp.getX(i), fp.getY(i), fp.getZ(i)); TK.headDeform(v, jaw, chin, wide); uv.setXY(i, (v.x + 1)/2, (v.y - TK.FACE.yMin)/(TK.FACE.yMax - TK.FACE.yMin)); fp.setXYZ(i, v.x*R*1.004, v.y*R*1.004 + P.headC, v.z*R*1.004 + R*.004); }
    fg.computeVertexNormals(); TK.faceNormals(fg, P.headC, R);
    const n = fp.count, si = new Uint16Array(n*4), sw = new Float32Array(n*4); for (let i = 0; i < n; i++){ si[i*4] = BI.head; sw[i*4] = 1; }
    fg.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); fg.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    this.faceGeo = fg; return this; }
  /* --- hair --- */
  hairCap(col, o = {}){ // a shell over the skull, trimmed below a hairline
    const P = this.P, R = P.R, s = o.s || 1.07, g = new THREE.SphereGeometry(1, 36, 26), p = g.attributes.position, v = new THREE.Vector3();
    const front = o.front ?? .42, side = o.side ?? -.1, back = o.back ?? -.7;
    for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, 0, 0, o.wide ?? 1); v.multiplyScalar(s); if (o.puff) v.y += Math.max(0, v.y)*o.puff; if (o.backPuff) v.z -= Math.max(0, -v.z)*o.backPuff; p.setXYZ(i, v.x, v.y, v.z); }
    const keep = i => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z) /* 0 front */, fz = Math.cos(a);
      const hl = fz > 0 ? TK.lerp(side, front, Math.pow(fz, 1.5)) : TK.lerp(side, back, Math.pow(-fz, .8)); return y > hl; };
    const ix = g.index, out = []; for (let i = 0; i < ix.count; i += 3){ const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (keep(a) || keep(b) || keep(c)) out.push(a, b, c); }
    g.setIndex(out); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i)*R, p.getY(i)*R + P.headC, p.getZ(i)*R);
    g.deleteAttribute("uv"); g.computeVertexNormals();
    this.add(g, col, BI.head); this.hairCol = col; return this; }
  // a spike/lock from head-space base point toward a tip with a bend; w width, t thickness (head units)
  spike(base, tip, w, t = .1, o = {}){
    const R = this.P.R, a = new THREE.Vector3(...base), b = new THREE.Vector3(...tip), m = a.clone().lerp(b, .5);
    if (o.bend) m.add(new THREE.Vector3(...o.bend));
    const pts = [a, m, b].map(q => new THREE.Vector3(...this.hp(q.x, q.y, q.z)));
    if (o.mid2){ const m2 = new THREE.Vector3(...o.mid2); pts.splice(2, 0, new THREE.Vector3(...this.hp(m2.x, m2.y, m2.z))); }
    const side = o.side || (() => { const d = b.clone().sub(a).normalize(), out = a.clone().normalize(); return [out.y*d.z - out.z*d.y, out.z*d.x - out.x*d.z, out.x*d.y - out.y*d.x]; })();
    const taper = o.taper ?? 1, flat = o.flat ?? 1;
    const g = TK.tube(pts, q => { const k = Math.pow(1 - q, taper*.9) * (o.belly ? 1 + Math.sin(q*Math.PI)*o.belly : 1); return [Math.max(w*R*k*(o.endW ?? 0) , w*R*k), Math.max(t*R*(o.endW ?? 0), t*R*k*flat)]; }, o.radial || 6, { seg: o.seg || 7, side, capEnd: (o.endW ?? 0) > 0 });
    this.add(g, o.col || this.hairCol, o.bone !== undefined ? o.bone : BI.head); return this; }
  // ring of spikes around the skull: n, height band, length, spread
  spikeRing(n, y, len, w, o = {}){ for (let i = 0; i < n; i++){ const a = (o.a0 || 0) + i/n*(o.arc || Math.PI*2) + (o.jit ? Math.sin(i*12.9898)*o.jit : 0); const L = len*(1 + (o.lj ? Math.sin(i*78.233)*o.lj : 0));
      const bx = Math.sin(a)*(o.r || .9), bz = Math.cos(a)*(o.r || .9), dir = [Math.sin(a)*(o.out ?? 1), o.up ?? .3, Math.cos(a)*(o.out ?? 1)];
      this.spike([bx, y, bz], [bx + dir[0]*L, y + dir[1]*L + (o.lift || 0), bz + dir[2]*L], w, o.t || .12, { bend: [0, (o.droop || 0)*L, 0], taper: o.taper }); }
    return this; }
  ponytail(from, pts, r, col, o = {}){ this.add(TK.tube([from, ...pts].map(q => this.hp(...q)), t => { const k = o.prof ? o.prof(t) : (1 - t*.85); return [r*this.P.R*k*(o.wide || 1.2), r*this.P.R*k]; }, 10, { seg: 14 }), col || this.hairCol, BI.head); return this; }
  /* --- gear --- */
  headband(o = {}){ // forehead protector: cloth band, curved steel plate, leaf mark, tails
    const P = this.P, R = P.R, y = o.y ?? .42, tilt = o.tilt || 0, cloth = o.cloth || "#27324A", rr = o.r || 1.06;
    const g = new THREE.Group();
    const band = TK.loft([{ c: [0, -.11*R, 0], rx: rr*R*(o.wide || 1)*.98, rz: rr*R*1.04 }, { c: [0, .11*R, 0], rx: rr*R*(o.wide || 1)*.98, rz: rr*R*1.04 }], 28, {});
    const pl = TK.bendZ(TK.xf(TK.rbox(R*.92, R*.36, R*.06, R*.025, 3), null), 1/(R*2.2)); TK.xf(pl, [0, 0, rr*R*1.08]);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.pitch ?? -.18, 0, tilt));
    const place = geo => { geo.applyMatrix4(m); geo.translate(0, P.headC + y*R, (o.z || 0)*R); return geo; };
    this.add(place(band), cloth, BI.head);
    if (o.plate !== false){ this.add(place(pl), o.steel || "#B9C2CC", BI.head);
      // leaf mark: spiral + point, engraved line
      const pts = []; for (let a = 0; a < 5.4; a += .3){ const r = .02 + a*.022; pts.push([Math.cos(a + 1.6)*r*R, Math.sin(a + 1.6)*r*R, 0]); }
      pts.push([.15*R, .1*R, 0], [.27*R, -.04*R, 0]);
      const leaf = TK.tube(pts, () => [R*.016, R*.016], 5, { seg: 22 }); TK.xf(leaf, [0, -.01*R, rr*R*1.08 + R*.035]); if (o.slash) TK.xf(leaf, null, [0, 0, 0]);
      this.add(place(leaf), o.mark || "#5E6A78", BI.head);
      if (o.slash){ const sl = TK.xf(TK.rbox(R*.9, R*.02, R*.02, R*.008, 1), [0, 0, rr*R*1.08 + R*.04], [0, 0, -.2]); this.add(place(sl), "#3A3F48", BI.head); }
    }
    if (o.tails !== false){ const tl = o.tailLen || 1, kn = new THREE.Vector3(0, 0, -rr*R*1.1).applyMatrix4(m); kn.y += P.headC + y*R; kn.z += (o.z || 0)*R;
      this.add(TK.ellip([kn.x, kn.y, kn.z], R*.1, R*.09, R*.06, 10, 8), cloth, BI.head);
      for (const s of [-1, 1]){ const b = [kn.x + s*.04*R, kn.y - .02*R, kn.z - .02*R];
        const g2 = TK.tube([b, [b[0] + s*.18*R, b[1] - .25*R*tl, b[2] - .3*R*tl], [b[0] + s*.34*R, b[1] - .7*R*tl, b[2] - .55*R*tl]], t => [R*.075*(1 - t*.15), R*.012], 6, { seg: 8, side: [0, 1, 0] });
        this.add(g2, cloth, BI.head); } }
    return this; }
  // flak vest (Konoha chūnin/jōnin): shell, high collar, scroll pockets, back swirl
  vest(o = {}){ const P = this.P, H = P.H, col = o.col || "#5F6B3A", d = o.dark || "#4C5730";
    this.torso(v => (v.y < P.leg + H*.07 ? (o.under || "#2B3550") : col), { puff: 1.13, bust: P.f ? 1.05 : false, bustCol: col });
    this.add(TK.loft([{ c: [0, P.shY + H*.005, -H*.004], rx: H*.06, rz: H*.052 }, { c: [0, P.shY + H*.045, -H*.008], rx: H*.052, rz: H*.047 }], 18, { top: undefined, bot: undefined }), col, BI.chest);
    for (const s of [-1, 1]) for (let k = 0; k < (o.pockets ?? 2); k++) this.add(TK.xf(TK.rbox(H*.032, H*.06, H*.024, H*.008, 2), [s*(H*.022 + k*H*.034), P.leg + H*.17, H*.075 + (P.f ? H*.006 : 0)]), d, this.wTorso());
    for (const s of [-1, 1]) this.add(TK.xf(TK.rbox(H*.008, H*.13, H*.01, H*.003, 1), [s*H*.004, P.shY - H*.08, H*.071]), d, BI.chest);
    if (o.swirl !== false) this.swirlDecal([0, P.shY - H*.09, -H*.071], H*.05, o.swirlCol || "#A8322C", BI.chest, true);
    return this; }
  // a spiral on a surface (Uzumaki crest, vest back): pos, radius, facing back?
  swirlDecal(c, r, col, bone, back, o = {}){
    const pts = [], turns = o.turns || 2.1; for (let a = 0; a <= turns*Math.PI*2; a += .25){ const rr = r*(.12 + .88*a/(turns*Math.PI*2)); pts.push([c[0] + Math.cos(a)*rr*(back ? -1 : 1), c[1] + Math.sin(a)*rr, c[2]]); }
    this.add(TK.tube(pts, () => [r*.13, r*.07], 5, { seg: Math.max(16, pts.length*2), side: [0, 0, 1] }), col, bone);
    if (o.ring) this.add(TK.tube(Array.from({ length: 25 }, (_, i) => { const a = i/24*Math.PI*2; return [c[0] + Math.cos(a)*r*1.12, c[1] + Math.sin(a)*r*1.12, c[2]]; }), () => [r*.12, r*.07], 5, { seg: 40 }), col, bone);
    return this; }
  belt(col, o = {}){ const P = this.P, H = P.H, y = o.y ?? P.leg + H*.07; this.add(TK.loft([{ c: [0, y - H*.014, 0], rx: P.hipW*1.12*(o.puff || 1), rz: H*.066*(o.puff || 1), n: 2.3 }, { c: [0, y + H*.014, 0], rx: P.hipW*1.08*(o.puff || 1), rz: H*.064*(o.puff || 1), n: 2.3 }], 24, { top: 0, bot: 0 }), col, this.wTorso()); return this; }
  pouch(col, at, o = {}){ const H = this.P.H; this.add(TK.xf(TK.rbox(H*(o.w || .06), H*(o.h || .045), H*(o.d || .03), H*.009, 2), at, [0, o.ry || 0, 0]), col, o.bone ?? this.wTorso()); return this; }
  holster(side, col, o = {}){ const P = this.P, H = P.H, X = side*this.legX, y = TK.lerp(P.thighY, P.knee, .45);
    const r = H*.06*(o.puff || 1.12); this.add(TK.loft([{ c: [X, y - H*.022, 0], rx: r, rz: r }, { c: [X, y + H*.022, 0], rx: r*1.02, rz: r*1.02 }], 16, { top: 0, bot: 0 }), o.band || "#E8E2D4", this.wLeg(side));
    this.add(TK.xf(TK.rbox(H*.03, H*.07, H*.05, H*.01, 2), [X + side*r*1.02, y - H*.01, H*.004]), col, this.wLeg(side)); return this; }
  wraps(kind, side, t0, t1, col, o = {}){ // bandage wraps with stripes (vertex-coloured bands)
    const P = this.P, H = P.H, line = o.line || "#B8B0A0", step = H*(o.step || .018);
    this.limb(kind, side, t0, t1, v => (Math.floor((v.y + v.x*.25)/step) % 2 === 0 ? col : line), o.puff || 1.08, { n: 2 }); return this; }
  // skirt/robe/cloak from y0 down to y1; flare; open front gap angle; colour fn allowed
  robe(col, y0, y1, o = {}){ const P = this.P, H = P.H, rings = [], N = 10;
    for (let i = 0; i <= N; i++){ const t = i/N, y = TK.lerp(y0, y1, t), w = TK.lerp(o.w0 || P.hipW*1.12, o.w1 || P.hipW*1.6, Math.pow(t, o.curve || 1)), d = TK.lerp(o.d0 || H*.072, o.d1 || H*.1, Math.pow(t, o.curve || 1));
      rings.push({ c: [0, y, (o.z || 0)], rx: w, rz: d, n: 2.2 }); }
    this.add(TK.loft(rings, 28, {}), col, this.wRobe());
    return this; }
  cloakTop(col, o = {}){ const P = this.P, H = P.H; // shoulder cape / high-collared cloak top over the chest
    this.torso(col, { puff: o.puff || 1.18, bust: false }); return this; }
  collar(col, o = {}){ const P = this.P, H = P.H, h = H*(o.h || .045), r = o.r || 1;
    this.add(TK.loft([{ c: [0, P.shY + H*.0, -H*.004], rx: H*.058*r, rz: H*.052*r }, { c: [0, P.shY + h, -H*.01], rx: H*.05*r*(o.flare || 1), rz: H*.047*r*(o.flare || 1) }], 20, {}), col, v => { const k = TK.sm(P.shY, P.shY + h, v.y); return [[BI.chest, 1 - k*.7], [BI.neck, k*.7]]; }); return this; }
  // prop attached to a bone (separate mesh so it can be shown/hidden by actions)
  prop(name, bone, build){ const g = new THREE.Group(); build(g); this.props.push({ name, bone, g }); return g; }
  /* --- finish: skinned mesh + ink + face --- */
  finish(meta = {}){
    const group = new THREE.Group(), bones = [], P = this.pos;
    const parent = { hips: "root", spine: "hips", chest: "spine", neck: "chest", head: "neck", upperArmL: "chest", foreArmL: "upperArmL", handL: "foreArmL", upperArmR: "chest", foreArmR: "upperArmR", handR: "foreArmR", thighL: "hips", shinL: "thighL", footL: "shinL", thighR: "hips", shinR: "thighR", footR: "shinR" };
    for (const n of BONES){ const b = new THREE.Bone(); b.name = n; bones.push(b); }
    const by = Object.fromEntries(bones.map(b => [b.name, b]));
    for (const n of BONES){ const b = by[n], w = P[n]; if (n === "root"){ b.position.set(0, 0, 0); group.add(b); continue; } const pw = P[parent[n]]; b.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); by[parent[n]].add(b); }
    group.updateMatrixWorld(true);
    const skel = new THREE.Skeleton(bones);
    const geo = this.acc.geometry(true);
    const mesh = new THREE.SkinnedMesh(geo, TK.body); mesh.castShadow = true; mesh.receiveShadow = true;
    const ink = new THREE.SkinnedMesh(geo, TK.outline(true, this.o.ink || .0016)); ink.castShadow = false;
    group.add(mesh, ink); mesh.bind(skel); ink.bind(skel);
    let face = null;
    if (this.faceGeo){
      const def = this.faceDef, cache = {};
      const mat = new THREE.MeshToonMaterial({ map: null, gradientMap: TK.grad, skinning: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      mat.toneMapped = false;
      face = new THREE.SkinnedMesh(this.faceGeo, mat); face.renderOrder = 2; group.add(face); face.bind(skel);
      face.setState = st => { if (face.state === st) return; face.state = st; mat.map = cache[st] || (cache[st] = TK.faceTex(def, st)); mat.needsUpdate = true; };
      face.setState("neutral");
    }
    const propMeshes = {};
    for (const pr of this.props){ by[pr.bone].add(pr.g); propMeshes[pr.name] = pr.g;
      pr.g.traverse(m => { if (m.isMesh && !m.userData.noInk && m.material === TK.flat){ const o = new THREE.Mesh(m.geometry, TK.outline(false, .0016)); m.add(o); } }); }
    for (const m of [mesh, ink]) m.frustumCulled = false;
    if (face) face.frustumCulled = false;
    const rest = {}; for (const b of bones) rest[b.name] = b.position.clone();
    const rig = { group, bones: by, skel, mesh, ink, face, props: propMeshes, rest, P: this.P, H: this.H, meta, tris: geo.index.count/3, rot: {} };
    group.userData.rig = rig;
    return rig;
  }
}
TK.Char = Char;
TK.faceNormals = function(g, cy, R){ // anime faces read flat: bend front normals toward the view axis
  const n = g.attributes.normal, p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++){ const k = TK.sm(-.1, .6, p.getZ(i)/R)*TK.sm(.4, -.2, (p.getY(i) - cy)/R)*.75; v.set(n.getX(i), n.getY(i), n.getZ(i)).lerp(new THREE.Vector3(0, .15, 1).normalize(), k).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
};
TK.headDeform = function(v, jaw = .4, chin = 1, wide = 1){
  // v on the unit sphere; z forward. Big round cranium, narrowing cheeks, a pointed anime chin.
  const y = v.y, t = TK.sm(.05, -.95, y), front = TK.sm(-.2, .7, v.z);
  v.x *= (1 - jaw*t*(.75 + .25*front))*.94*wide;
  v.z *= 1 - .18*t;
  v.y = y*1.08 - .1*t*TK.sm(-.5, .8, v.z)*chin;
  if (v.z > .55) v.z = .55 + (v.z - .55)*.6; // flatter face plane
  v.z -= .04; // skull sits a touch back
  if (y > 0) v.z -= .05*y*y; // cranium round, slightly long at the back
  if (v.z < 0) v.z *= 1.06;
  return v;
};
/* static prop helper: merge part list into one toon mesh + ink */
TK.mesh = function(parts, o = {}){ const acc = new Acc(); for (const p of parts) acc.add(p[0], p[1], 0); const g = acc.geometry(false);
  const m = new THREE.Mesh(g, TK.flat); m.castShadow = m.receiveShadow = true;
  if (o.ink !== false){ const k = new THREE.Mesh(g, TK.outline(false, o.w || .0016)); m.add(k); m.userData.ink = k; }
  m.userData.noInk = true; return m; };
