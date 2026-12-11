/* ============================================================
   SOFT KIT — the cozy look (port as src/game/art/soft.ts, next to kit.ts)
   Why: the old kit draws everything flat-shaded (VC() sets flatShading:true) and paints colour
   per FACE (paintFaces), so every triangle shows as a hard facet, and planks/steps/slats read
   as stacked hard lines. The soft kit keeps the same builder style but:
     1. smooth normals (weld + computeVertexNormals), never flatShading
     2. colour per VERTEX (paintSmooth), so colour flows as a gradient
     3. rounded primitives (rbox, rcyl, pill) instead of raw boxes/cylinders
     4. "cloud" foliage: blob clusters whose normals point out from the crown centre
     5. softMat(): wrap light + sky rim, so shadow sides glow instead of going dead
   API (all return THREE.BufferGeometry unless noted):
     weld(geo, tol)                  merge duplicate verts -> smooth normals
     rbox(w,h,d,r,seg)               rounded box (bevel radius r)
     rcyl(rt,rb,h,r,seg)             cylinder with rounded rims
     pill(r,len,seg)                 capsule along Y
     blob(r,detail,amp,freq,seed)    noise-displaced smooth sphere (bushes, mochi rocks)
     cloudCrown(opts)                merged blobs + spherical normals (tree crowns, hedges)
     paintSmooth(geo, fn)            per-vertex colour fn(pos, normal) -> THREE.Color
     softMat(opts)                   vertex-colour MeshStandardMaterial + wrap/rim patch (Mesh)
     softSolid(hex, opts)            same, single colour
     bendNormals(geo, centre, k)     blend normals toward "away from centre" (k 0..1)
     sway(mat, amp)                  vertex wind for foliage (uses uniform uTime)
   Depends on core.js (rng, h3, n3, C, mixC, add).
============================================================ */

const SOFT = {
  crownDetail: 2,
  rim: new THREE.Color("#FFE9C9"),   // warm sky rim (golden); TOD sets it per preset
  rimStrength: .22,
  wrap: .45,                          // 0 = lambert, .5 = half-wrapped (shadow side keeps colour)
  time: { value: 0 },                 // shared foliage clock
};

/* ---------- geometry ---------- */
function weld(geo, tol = 1e-4){
  // merge vertices that share a position (ignores uv/normal) so normals average -> smooth
  geo = geo.index ? geo.toNonIndexed() : geo.clone();
  const p = geo.attributes.position, map = new Map(), idx = [], pos = [], col = geo.attributes.color, cols = [];
  const k = 1/tol;
  for (let i = 0; i < p.count; i++){
    const key = Math.round(p.getX(i)*k) + "," + Math.round(p.getY(i)*k) + "," + Math.round(p.getZ(i)*k);
    let j = map.get(key);
    if (j === undefined){ j = pos.length/3; map.set(key, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); if (col) cols.push(col.getX(i), col.getY(i), col.getZ(i)); }
    idx.push(j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function rbox(w, h, d, r = .08, seg = 4){
  // Rounded box: subdivided box, every vertex pulled onto (inner box + radius). seg = steps per rounded edge.
  r = Math.min(r, w/2 - 1e-3, h/2 - 1e-3, d/2 - 1e-3);
  const sx = Math.max(2, seg*2), geo = new THREE.BoxGeometry(w, h, d, sx, sx, sx), p = geo.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3();
  const hx = w/2 - r, hy = h/2 - r, hz = d/2 - r;
  for (let i = 0; i < p.count; i++){
    v.set(p.getX(i), p.getY(i), p.getZ(i));
    // redistribute so most verts sit in the rounded band, not the flat middle
    const rx = Math.sign(v.x)*Math.min(Math.abs(v.x), hx), ry = Math.sign(v.y)*Math.min(Math.abs(v.y), hy), rz = Math.sign(v.z)*Math.min(Math.abs(v.z), hz);
    inner.set(rx, ry, rz); v.sub(inner);
    if (v.lengthSq() < 1e-12) continue;
    v.normalize().multiplyScalar(r).add(inner);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return weld(geo);
}

function rcyl(rt, rb, h, r = .05, seg = 24){
  // lathe profile with rounded top + bottom rims
  const pts = [], n = 5; r = Math.min(r, rt*.9, rb*.9, h/2);
  pts.push(new THREE.Vector2(0, -h/2));
  for (let i = 0; i <= n; i++){ const a = -Math.PI/2 + i/n*Math.PI/2; pts.push(new THREE.Vector2(rb - r + Math.cos(a)*r, -h/2 + r + Math.sin(a)*r)); }
  for (let i = 0; i <= n; i++){ const a = i/n*Math.PI/2; pts.push(new THREE.Vector2(rt - r + Math.cos(a)*r, h/2 - r + Math.sin(a)*r)); }
  pts.push(new THREE.Vector2(0, h/2));
  return weld(new THREE.LatheGeometry(pts, seg));
}

function pill(r, len, seg = 16){
  const pts = [], n = 8;
  for (let i = 0; i <= n; i++){ const a = -Math.PI/2 + i/n*Math.PI/2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a)*r), -len/2 + Math.sin(a)*r)); }
  for (let i = 0; i <= n; i++){ const a = i/n*Math.PI/2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a)*r), len/2 + Math.sin(a)*r)); }
  return weld(new THREE.LatheGeometry(pts, seg));
}

function blob(r = 1, detail = 3, amp = .12, freq = 1.6, seed = 1){
  const geo = weld(new THREE.IcosahedronGeometry(r, detail)), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.set(p.getX(i), p.getY(i), p.getZ(i));
    const n = n3(v.x*freq + seed*7.1, v.y*freq + seed*3.3, v.z*freq + seed*1.7)*.7 + n3(v.x*freq*2.3, v.y*freq*2.3 + seed, v.z*freq*2.3)*.3;
    v.multiplyScalar(1 + n*amp);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function bendNormals(geo, centre, k = .7){
  const p = geo.attributes.position, n = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    a.set(p.getX(i) - centre.x, p.getY(i) - centre.y, p.getZ(i) - centre.z).normalize();
    b.set(n.getX(i), n.getY(i), n.getZ(i)).lerp(a, k).normalize();
    n.setXYZ(i, b.x, b.y, b.z);
  }
  n.needsUpdate = true; return geo;
}

function mergeGeos(list){
  // minimal merge for indexed geos with position/normal/color (lab-side; the game uses mergeGeometries)
  const pos = [], nor = [], col = [], idx = []; let off = 0;
  for (const g of list){
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    for (let i = 0; i < p.count; i++){ pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (c) col.push(c.getX(i), c.getY(i), c.getZ(i)); else col.push(1, 1, 1); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); return g;
}

/** Tree crowns / hedges: blobs scattered in an ellipsoid, merged, normals bent outward so the
 *  whole crown shades like ONE soft cloud (the anime-tree look), not 30 separate balls. */
function cloudCrown({ rx = 2, ry = 1.6, rz = 2, puffs = 9, puffR = .9, seed = 1, bend = .75, flatBottom = .35 } = {}){
  const rnd = rng(seed), list = [];
  for (let i = 0; i < puffs; i++){
    // golden-spiral-ish spread over the upper shell, plus a few inner fillers
    const t = (i + .5)/puffs, phi = Math.acos(1 - t*1.6), th = i*2.39996 + rnd()*.6;
    const x = Math.sin(phi)*Math.cos(th)*rx*.62, z = Math.sin(phi)*Math.sin(th)*rz*.62, y = Math.cos(phi)*ry*.55 - ry*.05;
    const r = puffR*(.75 + rnd()*.5);
    const g = blob(r, SOFT.crownDetail, .1, 1.4, seed*13 + i);   // crownDetail 2 = hero, 1 = scattered/far LOD (4x fewer triangles)
    g.translate(x, y, z); list.push(g);
  }
  let geo = mergeGeos(list);
  // squash the underside a little so crowns sit like cotton, not balls
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++){ const y = p.getY(i); if (y < -ry*flatBottom) p.setY(i, -ry*flatBottom + (y + ry*flatBottom)*.45); }
  geo.computeVertexNormals();
  return bendNormals(geo, new THREE.Vector3(0, -ry*.25, 0), bend);
}

/* ---------- colour ---------- */
function paintSmooth(geo, fn){
  const p = geo.attributes.position, n = geo.attributes.normal, cols = new Float32Array(p.count*3), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.set(p.getX(i), p.getY(i), p.getZ(i)); nn.set(n.getX(i), n.getY(i), n.getZ(i));
    const c = fn(v, nn, i); cols[i*3] = c.r; cols[i*3 + 1] = c.g; cols[i*3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  return geo;
}
/** three-tone helper used by every soft builder: shade -> mid -> light by t, with tiny noise */
function tone3(shade, mid, light, t, nz = 0){
  t = Math.max(0, Math.min(1, t + nz));
  return t < .5 ? mixC(shade, mid, t*2) : mixC(mid, light, (t - .5)*2);
}

/* ---------- materials ---------- */
const _softCache = new Map();
function patchSoft(mat, o){
  mat.userData.soft = { uRim: { value: (o.rim || SOFT.rim).clone() }, uRimK: { value: o.rimStrength ?? SOFT.rimStrength }, uWrap: { value: o.wrap ?? SOFT.wrap }, uTime: SOFT.time, uSway: { value: o.sway || 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, mat.userData.soft);
    if (o.sway){
      sh.vertexShader = "uniform float uTime; uniform float uSway;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        { vec4 wp = modelMatrix * vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
          wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          #endif
          float k = uSway * smoothstep(0.0, 1.0, max(transformed.y, 0.0) * .35);
          transformed.x += sin(uTime * 1.3 + wp.x * .35 + wp.z * .21) * k;
          transformed.z += cos(uTime * 1.1 + wp.z * .31) * k * .7; }`);
    }
    sh.fragmentShader = "uniform vec3 uRim; uniform float uRimK; uniform float uWrap;\n" + sh.fragmentShader
      // wrap lighting on the sun: the shadow side keeps a warm, coloured fill instead of going dead
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float nl = dot(normal, directionalLights[0].direction);
          float wl = clamp((nl + uWrap) / (1.0 + uWrap), 0.0, 1.0) - clamp(nl, 0.0, 1.0);
          reflectedLight.indirectDiffuse += wl * .6 * directionalLights[0].color * diffuseColor.rgb; }
        #endif`)
      // soft sky rim (fresnel) on silhouettes
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
          totalEmissiveRadiance += uRim * fr * uRimK * diffuseColor.rgb * 1.6; }`);
  };
  mat.customProgramCacheKey = () => "soft" + (o.sway ? "s" : "");
  return mat;
}
function softMat(o = {}){
  const k = JSON.stringify(o);
  if (_softCache.has(k)) return _softCache.get(k);
  const m = patchSoft(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: o.rough ?? .92, metalness: 0, side: o.side ?? THREE.FrontSide }, o.extra || {})), o);
  _softCache.set(k, m); return m;
}
function softSolid(hex, o = {}){
  const k = hex + JSON.stringify(o);
  if (_softCache.has(k)) return _softCache.get(k);
  const m = patchSoft(new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: o.rough ?? .85, metalness: o.metal ?? 0 }, o.extra || {})), o);
  _softCache.set(k, m); return m;
}
const sway = (amp = .08) => softMat({ sway: amp, side: THREE.DoubleSide });

/* ---------- soft glow (lanterns, windows) ---------- */
function softGlow(hex, base = 1){ return glow(hex, base); }

/* ============================================================
   RULES FOR EVERY SOFT BUILDER (the "cozy test")
   - No edge sharper than a 2 cm bevel at 1 m scale (rbox r >= 4% of the smallest side).
   - Planks/slats: max 3 visible seams per surface; seams are colour dips (paintSmooth), never gaps.
   - Steps/terraces: round the nose of each step (rbox) and blend colour between treads.
   - Foliage: cloudCrown, never stacked cones. Silhouette is lumpy; shading is one big soft volume.
   - Rocks: blob(detail 3, amp .15-.25) half buried, moss painted on n.y > .55.
   - Colours: 3 tones per material (shade/mid/light) via tone3, saturation <= 55%.
============================================================ */
