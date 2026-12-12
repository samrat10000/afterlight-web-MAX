/* ============================================================
   AFTERLIGHT LOOK (AR0) — the "real" layer on top of the kit, shared by the lab and the town.
   1. Surfaces: every vertex carries aMat = (surface id, occlusion, edge). The patched materials read it and add
      micro detail in the shader (cloth weave, skin pores, hair strands, orange-peel paint with chips and rust,
      rubber, brushed metal, plastic, plaster/concrete with streaks, wood grain, leather, enamel, asphalt),
      roughness that varies, grime in the creases, worn convex edges, rain wetness, skin wrap light, fabric sheen.
   2. Bake: voxel ambient occlusion and edge convexity per vertex (TK.bake), run once per built model.
   3. Light: an image-based studio (softboxes in the key and rim directions) through PMREM, per light preset.
   Surface ids are picked from the part's finish and the model kind, or named on a part: [geo, col, finish, "wood"].
============================================================ */
TK.SURF = { cloth: 0, skin: 1, hair: 2, paint: 3, rubber: 4, metal: 5, plastic: 6, plaster: 7, wood: 8, leather: 9, enamel: 10, asphalt: 11, concrete: 12, knit: 13, denim: 14, chitin: 15, paving: 16, stonewall: 17, boards: 18, tiles: 19, ballast: 20, foliage: 21 };
TK.kindNow = "prop"; TK.surfNow = null; TK.skinCols = new Set(); TK.hairCols = new Set();
TK.LOOK = { wet: { value: 0 }, time: { value: 0 }, detail: { value: 1 }, baked: true, noise: { value: null } };
/* default surface for a part: explicit > painter's override > colour role (skin, hair) > finish x model kind */
TK.surfFor = (col, finish, explicit) => {
  if (explicit !== undefined && explicit !== null) return typeof explicit === "number" ? explicit : (TK.SURF[explicit] ?? 0);
  if (TK.surfNow !== null) return TK.surfNow;
  if (typeof col === "string"){ const c = col.toLowerCase(); if (TK.skinCols.has(c)) return 1; if (TK.hairCols.has(c)) return 2; }
  const k = TK.kindNow;
  if (finish === "m") return 5;
  if (finish === "s") return k === "vehicle" ? 6 : k === "set" ? 6 : k === "creature" ? 15 : 6;
  if (finish === "p") return 3;
  if (k === "cast") return 0;
  if (k === "vehicle"){ if (typeof col === "string"){ const l = TK.lin(col); if (l.r + l.g + l.b < .09) return 4; } return 3; }
  if (k === "set") return 7;
  if (k === "creature") return 15;
  return 6;
};
/* wrap TK.def so every build knows which kind it is building (sets the default surfaces) */
{ const def0 = TK.def; TK.def = (kind, id, meta, build) => def0(kind, id, meta, (...a) => { const k0 = TK.kindNow; TK.kindNow = kind; try { return build(...a); } finally { TK.kindNow = k0; } }); }

/* ---------- the shader patch ---------- */
TK.GLSL_NOISE = `
float lk_h(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float lk_n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f);
  return mix(mix(mix(lk_h(i), lk_h(i + vec3(1,0,0)), f.x), mix(lk_h(i + vec3(0,1,0)), lk_h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(lk_h(i + vec3(0,0,1)), lk_h(i + vec3(1,0,1)), f.x), mix(lk_h(i + vec3(0,1,1)), lk_h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float lk_fbm(vec3 p){ return lk_n(p)*.5 + lk_n(p*2.03 + 7.1)*.25 + lk_n(p*4.01 + 3.3)*.125 + lk_n(p*8.02 + 1.7)*.0625; }
#ifdef LK_BAKED
// speed pass: the same kind of noise, read from a texture made once at load (TK.noiseTex) instead of 8 hashes per lookup.
// Three planar reads blended by the surface's facing (triplanar), so it sits on any face without seams.
uniform sampler2D uLkNoise; vec3 lkW;
float lk_nB(vec3 x){ x *= .03125; return texture2D(uLkNoise, x.yz).r*lkW.x + texture2D(uLkNoise, x.zx + vec2(.37, .61)).r*lkW.y + texture2D(uLkNoise, x.xy + vec2(.83, .19)).r*lkW.z; }
float lk_fbmB(vec3 x){ x *= .03125; return texture2D(uLkNoise, x.yz).g*lkW.x + texture2D(uLkNoise, x.zx + vec2(.37, .61)).g*lkW.y + texture2D(uLkNoise, x.xy + vec2(.83, .19)).g*lkW.z; }
#define lk_n(x) lk_nB(x)
#define lk_fbm(x) lk_fbmB(x)
#endif
`;
/* the noise texture: R = value noise, G = four-octave fbm, both repeating every 32 units, made once and shared.
   Levels matched to the shader's own noise (mean and spread) so the surfaces keep the same contrast. */
TK.noiseTex = () => { if (TK._noiseTex) return TK._noiseTex;
  const S = 1024, C = 32, data = new Uint8Array(S*S*4), sm = t => t*t*(3 - 2*t); // the levels below keep every value inside 12..238, so nothing wraps
  const hi = (a, b, c) => { let h = (a*374761393 + b*668265263 + c*2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0)/4294967296; };
  // per octave: the lattice, and for each pixel column/row its two lattice cells and the eased weight between them
  const oct = [1, 2, 4, 8].map((k, o) => { const P = C*k, L = new Float32Array(P*P), c0 = new Int32Array(S), c1 = new Int32Array(S), w = new Float32Array(S);
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) L[j*P + i] = hi(i, j, o + 1);
    for (let x = 0; x < S; x++){ const f = x*P/S, i = Math.floor(f); c0[x] = i; c1[x] = (i + 1) % P; w[x] = sm(f - i); } return { P, L, c0, c1, w }; });
  const row = new Float32Array(S*2);
  for (let y = 0; y < S; y++){ row.fill(0);
    for (let o = 0; o < 4; o++){ const O = oct[o], P = O.P, L = O.L, r0 = O.c0[y]*P, r1 = O.c1[y]*P, b = O.w[y], amp = .5/(1 << o);
      for (let x = 0; x < S; x++){ const i0 = O.c0[x], i1 = O.c1[x], a = O.w[x], v0 = L[r0 + i0] + (L[r0 + i1] - L[r0 + i0])*a, v1 = L[r1 + i0] + (L[r1 + i1] - L[r1 + i0])*a, v = v0 + (v1 - v0)*b;
        if (o === 0) row[x] = v; row[S + x] += v*amp; } }
    for (let x = 0, k = y*S*4; x < S; x++, k += 4){ data[k] = 255*(.4986 + (row[x] - .5105)*.8835) + .5; data[k + 1] = 255*(.467 + (row[S + x] - .4736)*.854) + .5; data[k + 3] = 255; } }
  const tx = new THREE.DataTexture(data, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.anisotropy = 8; tx.needsUpdate = true;
  return (TK._noiseTex = tx); };
TK.GLSL_SURF = `
varying vec3 vObjP; varying vec3 vObjN; varying vec3 vWN; varying vec3 vAMat;
uniform float uWet; uniform float uTime; uniform float uDetail;
float gH; float gR; float gSheen; float gSkin; float gWetK;
${TK.GLSL_NOISE}
// fade detail that would be smaller than a pixel, so it never shimmers
float lk_fade(float scale){ float w = length(fwidth(vObjP)); return uDetail*(1.0 - smoothstep(scale*.35, scale*1.2, w)); }
void lk_surface(inout vec3 col){
  vec3 p = vObjP; float id = floor(vAMat.x + .5), occ = vAMat.y, edge = vAMat.z;
  vec3 n = normalize(vObjN), up = normalize(vWN);
  #ifdef LK_BAKED
  { vec3 aw = n*n; aw *= aw; lkW = aw/(aw.x + aw.y + aw.z); }
  #endif
  float big = lk_fbm(p*3.1), mid = lk_fbm(p*17.0 + 4.0);
  gH = 0.0; gR = .8; gSheen = 0.0; gSkin = 0.0;
  float grime = occ; float wearK = edge;
  if (id < .5){ // cloth: plain weave, dye drift, pilling, lighter worn edges
    float f = lk_fade(.004); float w = sin(p.x*1700.0 + sin(p.y*1700.0)*.6)*sin(p.y*1700.0 + sin(p.z*1700.0)*.6) + sin(p.z*1700.0)*.3;
    float fz = smoothstep(.45, .8, lk_n(p*4.0 + 2.0)); float fold = sin(p.y*68.0 + lk_fbm(p*9.0)*7.0 + p.x*14.0);
    gH = (w*.0004 + lk_n(p*420.0)*.0006)*f + mid*.0015*lk_fade(.03) + fold*fz*.0016*lk_fade(.01);
    gR = .9 - mid*.06; col *= .93 + big*.14; col = mix(col, col*1.12 + .015, wearK*.35); gSheen = .55;
  } else if (id < 1.5){ // skin: pores and soft blotches, a little oil on the high points
    float f = lk_fade(.002); gH = (lk_n(p*900.0)*.0003 - lk_n(p*260.0)*.0004)*f + mid*.0006*lk_fade(.02);
    gR = .55 + mid*.1 - edge*.08; col *= vec3(1.0 + (big - .5)*.08, 1.0 - (big - .5)*.03, 1.0 - (big - .5)*.05); gSkin = 1.0;
  } else if (id < 2.5){ // hair: strands that run along the clump, darker roots in the creases
    vec3 t = normalize(cross(n, abs(n.y) < .9 ? vec3(0, 1, 0) : vec3(0, 0, 1)) + 1e-4);
    float u = dot(p, t), f = lk_fade(.003); float s = sin(u*2300.0 + lk_n(p*60.0)*6.0) + sin(u*900.0 + lk_n(p*30.0)*4.0)*.6;
    gH = s*.00035*f + mid*.002*lk_fade(.02); gR = .42 + (s*.5 + .5)*.12; col *= .86 + (s*.5 + .5)*.2 + big*.08; grime *= 1.25; gSheen = .25;
  } else if (id < 3.5){ // paint: orange peel, chips to primer and bare steel on the edges, rust low down, dirt in the seams
    float f = lk_fade(.006); gH = lk_n(p*190.0)*.00025*f + lk_n(p*35.0)*.0004*lk_fade(.03);
    float chip = smoothstep(.55, .75, wearK*.9 + lk_fbm(p*24.0)*.55 - .12);
    float rust = smoothstep(.62, .82, lk_fbm(p*7.0 + 11.0) + (1.0 - smoothstep(.15, .7, vObjP.y))*.22 + occ*.35);
    gR = .3 + mid*.12; col = mix(col, vec3(.62, .58, .52), chip*.6); col = mix(col, vec3(.22, .09, .045), rust*.75);
    gR = mix(gR, .75, max(chip*.6, rust)); gH += rust*lk_n(p*120.0)*.0012*f;
    col *= .94 + big*.1;
  } else if (id < 4.5){ // rubber: fine grain, grey dust where it faces up
    gH = lk_n(p*500.0)*.0003*lk_fade(.003); gR = .9; col = mix(col, vec3(.13, .12, .11), smoothstep(.3, .9, up.y)*.35*big);
  } else if (id < 5.5){ // metal: brushed along x, scratches, a few dull patches
    float f = lk_fade(.002); float b = lk_n(vec3(p.x*12.0, p.y*900.0, p.z*900.0)); float sc = smoothstep(.985, 1.0, lk_n(vec3(p.x*40.0 + p.z*3.0, p.y*1400.0, p.z*40.0)));
    gH = (b*.0002 - sc*.0006)*f; gR = .3 + b*.12 + big*.12 + sc*.2; col *= .92 + b*.12;
  } else if (id < 6.5){ // plastic: soft grain, tiny scuffs on the edges
    gH = lk_n(p*600.0)*.00012*lk_fade(.002) + mid*.0003*lk_fade(.02); gR = .46 + mid*.1 + wearK*.12; col *= .96 + big*.06; col = mix(col, col*1.18, wearK*.25);
  } else if (id < 7.5 || (id > 11.5 && id < 12.5)){ // plaster / concrete: pitted, mottled, rain streaks under ledges, grime at the foot
    float c = id > 11.5 ? 1.0 : 0.0; float f = lk_fade(.004);
    gH = (lk_n(p*300.0)*.0007 + lk_n(p*80.0)*.0012*(1.0 + c))*f + mid*.004*lk_fade(.05);
    float streak = smoothstep(.55, .9, lk_n(vec3(p.x*18.0 + p.z*18.0, p.y*1.2, p.z*.5)))*(1.0 - abs(up.y));
    gR = .9 + mid*.08; col *= (.88 + big*.22)*(1.0 - streak*.22); col = mix(col, col*vec3(.78, .76, .72), (1.0 - smoothstep(0.0, .6, vObjP.y))*.5);
    if (c > .5 && lk_n(p*55.0) > .78) col *= .8;
  } else if (id < 8.5){ // wood: grain lines along the long axis, a few knots
    vec3 q = p*vec3(1.0, 1.0, 1.0); float a = abs(n.y) > .6 ? q.x : q.y;
    float g = sin((a + lk_fbm(p*vec3(6.0, 1.2, 6.0))*.08)*420.0)*.5 + .5; gH = g*.0004*lk_fade(.003) + mid*.0008*lk_fade(.02);
    gR = .68 + g*.1; col *= .82 + g*.22 + big*.08;
  } else if (id < 9.5){ // leather: pebble grain and soft creases
    float c1 = lk_n(p*350.0), c2 = lk_n(p*90.0 + 2.0); gH = (c1*.0004 + c2*.0005)*lk_fade(.003);
    gR = .52 + c2*.12 + wearK*.15; col *= .9 + c2*.14; col = mix(col, col*1.25, wearK*.4);
  } else if (id < 10.5){ // enamel / ceramic: glossy, almost clean
    gH = lk_n(p*60.0)*.0002*lk_fade(.02); gR = .18 + mid*.08; col *= .97 + big*.04;
  } else if (id < 11.5){ // asphalt: aggregate, tar patches, worn lighter in the middle of the lane
    float ag = lk_n(p*260.0); gH = (ag*.0012 + lk_n(p*40.0)*.002)*lk_fade(.004); gR = .82 + ag*.1;
    col *= .8 + big*.3 + (ag - .5)*.25; if (lk_fbm(p*2.0 + 5.0) > .66) col *= .7;
  } else if (id < 13.5){ // knit: ribbed loops
    float k = sin(p.x*900.0 + sin(p.y*620.0)*1.2)*.5 + .5; gH = k*.0006*lk_fade(.004) + mid*.001*lk_fade(.02); gR = .95; col *= .86 + k*.2; gSheen = .7;
  } else if (id < 14.5){ // denim: twill diagonals, faded on the edges
    float d = sin((p.x + p.y)*2200.0)*.5 + .5; gH = d*.0003*lk_fade(.003) + mid*.001*lk_fade(.02); gR = .9; col *= .88 + d*.16 + big*.1; col = mix(col, col*1.35 + .03, wearK*.45); gSheen = .4;
  } else if (id < 15.5){ // chitin: hard plates, waxy, faint growth bands
    float b = sin(vObjP.y*60.0 + lk_n(p*8.0)*5.0)*.5 + .5; gH = (b*.0008 + lk_n(p*140.0)*.0005)*lk_fade(.006); gR = .34 + b*.15; col *= .85 + b*.2;
  } else if (id < 16.5){ // paving: stone slabs in staggered rows, deep grout, each slab its own tone and a little proud
    vec2 q = abs(n.y) > .6 ? p.xz : (abs(n.x) > abs(n.z) ? p.zy : p.xy); q *= vec2(1.0/.62, 1.0/.42);
    q.x += mod(floor(q.y), 2.0)*.5; vec2 cl = floor(q), fq = fract(q); float hc = fract(sin(dot(cl, vec2(12.9898, 78.233)))*43758.5453);
    vec2 e = min(fq, 1.0 - fq)*vec2(.62, .42); float ed = min(e.x, e.y); float gr = 1.0 - smoothstep(.004, .03, ed);
    gH = (smoothstep(0.0, .035, ed)*.006 + lk_n(p*90.0)*.0009 + (hc - .5)*.002)*lk_fade(.012);
    col *= (.74 + hc*.36)*(1.0 - gr*.6); col = mix(col, col*vec3(.82, .95, .7), smoothstep(.62, .85, lk_n(p*1.3 + hc*4.0))*.35*gr + smoothstep(.7, .95, lk_n(p*2.1))*.12);
    gR = .76 + hc*.14; grime = max(grime, gr*.45);
  } else if (id < 17.5){ // stone wall: rough-cut blocks in courses, deep joints, moss and damp in the joints
    vec2 q = abs(n.y) > .6 ? p.xz : (abs(n.x) > abs(n.z) ? p.zy : p.xy); q *= vec2(1.0/.52, 1.0/.31);
    float row = floor(q.y); q.x += fract(sin(row*7.31)*91.7); vec2 cl = floor(q), fq = fract(q); float hc = fract(sin(dot(cl, vec2(41.3, 289.1)))*43758.5);
    vec2 e = min(fq, 1.0 - fq)*vec2(.52, .31); float ed = min(e.x, e.y); float jt = 1.0 - smoothstep(.008, .045, ed);
    gH = (smoothstep(0.0, .07, ed)*.022 + lk_fbm(p*11.0)*.008)*lk_fade(.02);
    col *= (.68 + hc*.42)*(1.0 - jt*.62); col = mix(col, vec3(.07, .1, .04), jt*smoothstep(.45, .75, lk_n(p*1.7))*.75);
    gR = .86 + hc*.08; grime = max(grime, jt*.55);
  } else if (id < 18.5){ // board siding: weathered planks, dark joints, grain, a few boards lighter than the rest
    vec3 t = abs(n.x) > abs(n.z) ? vec3(p.z, p.y, p.x) : p; if (abs(n.y) > .6) t = vec3(p.x, p.z, p.y);
    float bi = floor(t.x/.17), fb = fract(t.x/.17), hb = fract(sin(bi*17.13 + 3.1)*4375.85); float jt = 1.0 - smoothstep(0.0, .07, min(fb, 1.0 - fb));
    float g = sin(t.y*34.0 + lk_fbm(vec3(bi, t.y*2.2, 1.0))*7.0)*.5 + .5;
    gH = (-jt*.004 + g*.0007 + lk_n(p*160.0)*.0004)*lk_fade(.006); col *= (.74 + hb*.34)*(.9 + g*.14)*(1.0 - jt*.55);
    col = mix(col, col*vec3(1.08, 1.05, 1.0) + .02, (1.0 - smoothstep(0.0, 2.5, vObjP.y))*.15); gR = .8 + g*.08; grime = max(grime, jt*.4);
  } else if (id < 19.5){ // fired roof tile: glazed, darker in the laps
    float b = lk_n(p*30.0); gH = (lk_n(p*220.0)*.0003 + b*.0008)*lk_fade(.006); gR = .32 + b*.14 + edge*.1; col *= .86 + b*.2; col = mix(col, col*1.25, edge*.3);
  } else if (id < 20.5){ // ballast: chunky broken stone
    vec2 q = p.xz*15.0, c0 = floor(q), fq = fract(q); float d1 = 8.0, d2 = 8.0, hid = 0.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++){ vec2 o = vec2(float(i), float(j)), cc = c0 + o;
      vec2 r = fract(sin(vec2(dot(cc, vec2(127.1, 311.7)), dot(cc, vec2(269.5, 183.3))))*43758.5); float d = length(o + r - fq);
      if (d < d1){ d2 = d1; d1 = d; hid = fract(r.x*7.0 + r.y*3.0); } else if (d < d2) d2 = d; }
    float ck = 1.0 - smoothstep(0.0, .14, d2 - d1);
    gH = ((1.0 - d1)*.014 - ck*.008)*lk_fade(.02); col *= (.6 + hid*.55)*(1.0 - ck*.55); gR = .88; grime = max(grime, ck*.5);
  } else { // foliage: leaf clusters, lighter tips, dark gaps between them
    float l = lk_n(p*22.0), l2 = lk_n(p*64.0 + 3.0); gH = (l*.012 + l2*.005)*lk_fade(.012);
    col *= .58 + l*.55 + max(up.y, 0.0)*.18; col = mix(col, col*vec3(1.15, 1.18, .7), smoothstep(.62, .9, l2)*.45); gR = .62 + l2*.22; gSheen = .25;
  }
  // grime: darker, warmer dirt in the creases, a little dust on what faces up
  col *= 1.0 - grime*.55; col = mix(col, col*vec3(.86, .8, .72), smoothstep(.2, .6, grime)*.4);
  // rain: everything wet gets darker and glossier, most where it faces the sky
  float wet = uWet*clamp(.35 + up.y*.65, 0.0, 1.0)*(1.0 - occ*.6);
  if (id > 3.5 && id < 5.5) wet *= .6;
  gWetK = wet; col *= 1.0 - wet*.38; gR = mix(gR, .08 + gR*.1, wet*.85);
  // standing water on flat ground: puddles in the low spots of asphalt, concrete and paving
  if (((id > 10.5 && id < 12.5) || (id > 15.5 && id < 16.5)) && up.y > .9){ float pd = smoothstep(.56, .64, lk_fbm(p*.21 + 3.0))*uWet;
    col = mix(col, col*.42, pd); gR = mix(gR, .02, pd); gH *= 1.0 - pd; }
}
vec3 lk_perturb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float fd){
  vec3 sx = dFdx(surf_pos), sy = dFdy(surf_pos), r1 = cross(sy, surf_norm), r2 = cross(surf_norm, sx);
  float det = dot(sx, r1)*fd; vec3 grad = sign(det)*(dHdxy.x*r1 + dHdxy.y*r2);
  return normalize(abs(det)*surf_norm - grad);
}
`;
TK.patchMat = (m, o = {}) => {
  m.extensions = Object.assign(m.extensions || {}, { derivatives: true });
  m.defaultAttributeValues = Object.assign({}, m.defaultAttributeValues || {}, { aMat: [0, 0, 0] });
  m.userData.real = true;
  m.onBeforeCompile = s => {
    s.uniforms.uWet = TK.LOOK.wet; s.uniforms.uTime = TK.LOOK.time; s.uniforms.uDetail = TK.LOOK.detail;
    const baked = TK.LOOK.baked; if (baked){ if (!TK.LOOK.noise.value) TK.LOOK.noise.value = TK.noiseTex(); s.uniforms.uLkNoise = TK.LOOK.noise; }
    s.vertexShader = "attribute vec3 aMat;\nvarying vec3 vObjP; varying vec3 vObjN; varying vec3 vWN; varying vec3 vAMat;\n" + s.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjP = position; vObjN = normal; vAMat = aMat;")
      .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\nvWN = normalize((modelMatrix*vec4(objectNormal, 0.0)).xyz);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + (baked ? "#define LK_BAKED\n" : "") + TK.GLSL_SURF)
      .replace("#include <color_fragment>", "#include <color_fragment>\n{ vec3 cc = diffuseColor.rgb; lk_surface(cc); diffuseColor.rgb = cc; }")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(gR*(roughness/.8)" + (o.metal ? "*.9" : "") + ", .04, 1.0);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = lk_perturb(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH))*" + (o.bump ?? 1).toFixed(2) + ", faceDirection);")
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        { float ao = 1.0 - vAMat.y*.92; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao*ao;
          reflectedLight.directDiffuse *= mix(1.0, ao, .35); reflectedLight.directSpecular *= mix(1.0, ao, .6); }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float nl = dot(normal, directionalLights[0].direction);
          float wrap = clamp((nl + .5)/1.5, 0.0, 1.0) - clamp(nl, 0.0, 1.0);
          reflectedLight.indirectDiffuse += gSkin*wrap*.7*directionalLights[0].color*diffuseColor.rgb*vec3(1.0, .5, .35); }
        #endif
        { float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.0);
          reflectedLight.indirectDiffuse += gSheen*fr*.35*diffuseColor.rgb*(irradiance + .15);
          reflectedLight.indirectSpecular += gSkin*fr*.04*irradiance; }`);
  };
  m.customProgramCacheKey = () => "lk1" + (TK.LOOK.baked ? "b" : "") + (o.metal ? "m" : "") + (o.bump ?? 1);
  return m;
};
/* patch the kit's shared materials, add the paint (clearcoat) finish and a better glass */
for (const k of ["matte", "matteSk", "satin", "satinSk"]) TK.patchMat(TK.M[k]);
for (const k of ["metal", "metalSk"]) TK.patchMat(TK.M[k], { metal: true });
TK.M.paint = TK.patchMat(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .8, metalness: .05, clearcoat: .85, clearcoatRoughness: .14 }));
TK.M.paintSk = TK.patchMat(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .8, metalness: .05, clearcoat: .85, clearcoatRoughness: .14, skinning: true }));
Object.assign(TK.M.glass, { roughness: .04, opacity: .3, envMapIntensity: 1.6, metalness: .1 }); TK.M.glass.color = TK.lin("#a9bcc9");
/* a dark tinted glass for windows that are lit from inside or show nothing */
TK.M.glassDark = new THREE.MeshStandardMaterial({ color: TK.lin("#0e1318"), roughness: .05, metalness: .2, envMapIntensity: 1.8 });

/* ---------- Acc: carry the surface id per vertex ---------- */
{ const add0 = TK.Acc.prototype.add, geo0 = TK.Acc.prototype.geometry;
  TK.Acc.prototype.add = function(geo, col, wt, surf){ const n0 = this.n; add0.call(this, geo, col, wt); const s = surf === undefined ? TK.surfFor(col, this.fin || "", undefined) : TK.surfFor(col, this.fin || "", surf);
    this.S = this.S || []; for (let i = n0; i < this.n; i++) this.S.push(s); return this; };
  TK.Acc.prototype.geometry = function(skinned){ const g = geo0.call(this, skinned), n = this.n, a = new Float32Array(n*3), S = this.S || [];
    for (let i = 0; i < n; i++) a[i*3] = S[i] || 0; g.setAttribute("aMat", new THREE.BufferAttribute(a, 3)); return g; }; }
/* TK.model: parts [geo, col, finish, surf]; "p" = car paint with a clear coat */
{ const model0 = TK.model;
  TK.model = function(parts, o = {}){
    const paint = parts.filter(p => p[2] === "p"), rest = parts.filter(p => p[2] !== "p");
    const named = rest.some(p => p[3] !== undefined);
    let g;
    if (!named) g = rest.length ? TK.modelSurf(rest, o) : new THREE.Group();
    else g = TK.modelSurf(rest, o);
    if (paint.length){ const w = TK.wear; if (o.wear !== undefined) TK.wear = o.wear; const acc = new TK.Acc(); acc.fin = "p"; for (const p of paint) acc.add(p[0], p[1], 0, p[3]); TK.wear = w;
      const m = new THREE.Mesh(acc.geometry(false), TK.M.paint); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (o.name) g.name = o.name; return g; };
  TK.modelSurf = function(parts, o = {}){
    const by = {}; for (const p of parts){ const f = p[2] || "matte"; (by[f] = by[f] || []).push(p); }
    const g = new THREE.Group();
    for (const f in by){
      let mesh;
      if (f === "g"){ const acc = new TK.Acc(); for (const p of by[f]) acc.add(p[0], "#ffffff", 0); mesh = new THREE.Mesh(acc.geometry(false), TK.M.glass); mesh.renderOrder = 3; }
      else if (f === "gd"){ const acc = new TK.Acc(); for (const p of by[f]) acc.add(p[0], "#ffffff", 0); mesh = new THREE.Mesh(acc.geometry(false), TK.M.glassDark); mesh.castShadow = true; }
      else if (f[0] === "e"){ const [hex, k] = f.slice(1).split(":"); const acc = new TK.Acc(); for (const p of by[f]) acc.add(p[0], "#ffffff", 0); mesh = new THREE.Mesh(acc.geometry(false), TK.glowMat(hex, +(k || 1.6))); mesh.userData.glowPart = true; }
      else { const w = TK.wear; if (o.wear !== undefined) TK.wear = o.wear; const acc = new TK.Acc(); acc.fin = f === "matte" ? "" : f; for (const p of by[f]) acc.add(p[0], p[1], 0, p[3]); TK.wear = w;
        mesh = new THREE.Mesh(acc.geometry(false), TK.M[f === "s" ? "satin" : f === "m" ? "metal" : "matte"]); mesh.castShadow = mesh.receiveShadow = true; }
      g.add(mesh);
    }
    return g; };
}
TK.wear = .035;

/* ---------- AO + edge bake ---------- */
/* Voxelise every solid mesh under root (in root space), then per vertex cast a few cosine-weighted rays through the grid.
   Writes aMat.y (occlusion 0..1) and aMat.z (convex edge 0..1). The ground plane under the model counts as an occluder. */
TK.DIRS = (() => { const d = [], n = 14; for (let i = 0; i < n; i++){ const u = (i + .5)/n, r = Math.sqrt(u), a = i*2.39996; d.push([r*Math.cos(a), r*Math.sin(a), Math.sqrt(1 - u)]); } return d; })();
TK.bake = (root, o = {}) => {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), list = [];
  root.traverse(m => {
    if (!(m.isMesh || m.isSkinnedMesh) || !m.geometry || !m.geometry.attributes.position) return;
    const mat = m.material; if (!mat || Array.isArray(mat)) return;
    if (m.isSprite || m.userData.halo || mat.isShaderMaterial || mat.blending === THREE.AdditiveBlending || (mat.userData && mat.userData.fxOnly) || mat.transparent) return;
    let vis = true; for (let q = m; q && q !== root; q = q.parent) if (!q.visible && !q.userData.part) { vis = false; break; }
    const M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    list.push({ m, M, occluder: vis && !m.userData.glowPart, target: !!m.geometry.attributes.aMat });
  });
  if (!list.length) return;
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const e of list){ if (!e.occluder) continue; const p = e.m.geometry.attributes.position; for (let i = 0; i < p.count; i += 3){ v.fromBufferAttribute(p, i).applyMatrix4(e.M); box.expandByPoint(v); } }
  if (box.isEmpty()) return;
  const size = box.getSize(new THREE.Vector3()), ext = Math.max(size.x, size.y, size.z);
  const vol = Math.max(1e-6, (size.x + ext*.02)*(size.y + ext*.02)*(size.z + ext*.02));
  const cell = Math.max(ext/(o.res || 200), Math.cbrt(vol/(o.cells || 2.5e6)), .004);
  const pad = 2, nx = Math.ceil(size.x/cell) + pad*2, ny = Math.ceil(size.y/cell) + pad*2, nz = Math.ceil(size.z/cell) + pad*2;
  const ox = box.min.x - pad*cell, oy = box.min.y - pad*cell, oz = box.min.z - pad*cell, grid = new Uint8Array(nx*ny*nz);
  const mark = (x, y, z) => { const i = Math.floor((x - ox)/cell), j = Math.floor((y - oy)/cell), k = Math.floor((z - oz)/cell); if (i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz) grid[i + nx*(j + ny*k)] = 1; };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3();
  for (const e of list){ if (!e.occluder) continue; const g = e.m.geometry, p = g.attributes.position, ix = g.index, nt = ix ? ix.count/3 : p.count/3;
    const P = new Float32Array(p.count*3); for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(e.M); P[i*3] = v.x; P[i*3 + 1] = v.y; P[i*3 + 2] = v.z; }
    e.P = P;
    for (let t = 0; t < nt; t++){ const a = ix ? ix.getX(t*3) : t*3, b = ix ? ix.getX(t*3 + 1) : t*3 + 1, c = ix ? ix.getX(t*3 + 2) : t*3 + 2;
      A.set(P[a*3], P[a*3 + 1], P[a*3 + 2]); B.set(P[b*3], P[b*3 + 1], P[b*3 + 2]); Cc.set(P[c*3], P[c*3 + 1], P[c*3 + 2]);
      const L = Math.max(A.distanceTo(B), A.distanceTo(Cc), B.distanceTo(Cc)), s = Math.min(60, Math.ceil(L/cell*1.5) + 1);
      for (let u = 0; u <= s; u++) for (let w = 0; w <= s - u; w++){ const bu = u/s, bw = w/s, bv = 1 - bu - bw; mark(A.x*bv + B.x*bu + Cc.x*bw, A.y*bv + B.y*bu + Cc.y*bw, A.z*bv + B.z*bu + Cc.z*bw); } } }
  const R = o.radius || Math.min(1.4, Math.max(.06, ext*.075)), floorY = o.floor ?? box.min.y, dirs = TK.DIRS;
  const occAt = (x, y, z) => { if (y < floorY - cell*.25) return 1; const i = Math.floor((x - ox)/cell), j = Math.floor((y - oy)/cell), k = Math.floor((z - oz)/cell); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return 0; return grid[i + nx*(j + ny*k)]; };
  const N = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const e of list){ if (!e.target) continue; const g = e.m.geometry, p = g.attributes.position, nr = g.attributes.normal, am = g.attributes.aMat;
    if (!nr){ g.computeVertexNormals(); }
    const P = e.P || (() => { const Q = new Float32Array(p.count*3); for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(e.M); Q[i*3] = v.x; Q[i*3 + 1] = v.y; Q[i*3 + 2] = v.z; } return Q; })();
    nm.getNormalMatrix(e.M); const Nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++){
      N.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
      if (Math.abs(N.x) < .9) T1.set(1, 0, 0); else T1.set(0, 1, 0); T1.cross(N).normalize(); T2.crossVectors(N, T1);
      const x0 = P[i*3] + N.x*cell*1.6, y0 = P[i*3 + 1] + N.y*cell*1.6, z0 = P[i*3 + 2] + N.z*cell*1.6;
      let occ = 0;
      for (const d of dirs){ const dx = T1.x*d[0] + T2.x*d[1] + N.x*d[2], dy = T1.y*d[0] + T2.y*d[1] + N.y*d[2], dz = T1.z*d[0] + T2.z*d[1] + N.z*d[2];
        let s = cell*.9, hit = 0; while (s < R){ if (occAt(x0 + dx*s, y0 + dy*s, z0 + dz*s)){ hit = 1 - (s/R)*.85; break; } s += cell*(.9 + s/R*2.5); }
        occ += hit; }
      occ /= dirs.length; am.setY(i, Math.min(.9, Math.pow(occ, 1.25)*.9*(o.strength || 1)));
    }
    // edge convexity from the mesh's own neighbours
    if (g.index){ const ix = g.index, sum = new Float32Array(p.count), cnt = new Uint16Array(p.count), q = new THREE.Vector3(), nn = new THREE.Vector3();
      const acc = (a, b) => { nn.fromBufferAttribute(Nn, a); q.set(p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)); const l = q.length(); if (l < 1e-6) return; sum[a] += -nn.dot(q)/l; cnt[a]++; };
      for (let t = 0; t < ix.count; t += 3){ const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); acc(a, b); acc(a, c); acc(b, a); acc(b, c); acc(c, a); acc(c, b); }
      for (let i = 0; i < p.count; i++){ const k = cnt[i] ? sum[i]/cnt[i] : 0; am.setZ(i, TK.sm(.06, .4, k)); } }
    am.needsUpdate = true;
  }
};

/* ---------- image-based light: a soft studio per preset ---------- */
TK.envScene = (p) => {
  const s = new THREE.Scene(), lin = h => TK.lin(h);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: lin(p.hs).multiplyScalar(p.envSky ?? .55) }, hor: { value: lin(p.envHor || p.mid).multiplyScalar(p.envHorK ?? .5) }, bot: { value: lin(p.hg).multiplyScalar(p.envGround ?? .35) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
    fragmentShader: "uniform vec3 top, hor, bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0. ? mix(hor, top, pow(smoothstep(0., .8, h), .7)) : mix(hor, bot, smoothstep(0., -.25, h)); gl_FragColor = linearToOutputTexel(vec4(c, 1.)); }" }));
  s.add(dome);
  const box = (dir, col, k, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: lin(col).multiplyScalar(k), side: THREE.DoubleSide }));
    const d = new THREE.Vector3(...dir).normalize(); m.position.copy(d).multiplyScalar(30); m.lookAt(0, 0, 0); s.add(m); return m; };
  box(p.kd, p.key, (p.envKey ?? 5)*p.ki, 16, 12);           // key softbox
  box(p.rd, p.rim, (p.envRim ?? 4)*p.ri, 6, 22);            // rim strip
  box([-p.kd[0], .25, -p.kd[2] + .3], p.hs, (p.envFill ?? .8), 22, 10); // broad fill card
  box([0, 1, .01], p.hs, (p.envTop ?? 1.1), 26, 26);         // overhead
  if (p.envExtra) for (const e of p.envExtra) box(e[0], e[1], e[2], e[3], e[4]);
  return s;
};
TK.envFor = (renderer, p, cache) => {
  const key = JSON.stringify(p); if (cache && cache[key]) return cache[key];
  const pm = new THREE.PMREMGenerator(renderer), sc = TK.envScene(p), rt = pm.fromScene(sc, .02);
  pm.dispose(); sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  if (cache) cache[key] = rt.texture; return rt.texture;
};
/* a soft contact shadow texture (radial falloff) for under models and props */
TK.contactTex = () => TK._ct || (TK._ct = TK.canvas(128, 128, (x, w, h) => { const g = x.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2); g.addColorStop(0, "rgba(0,0,0,.85)"); g.addColorStop(.45, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
/* the final grade: linear to sRGB, a soft vignette and fine film grain (used after bloom) */
TK.gradeShader = { uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: .32 }, uGrain: { value: .035 }, uLift: { value: new THREE.Vector3(0, 0, 0) } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain; uniform vec3 uLift; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      col = mix(vec3(1.055)*pow(max(col, vec3(0.)), vec3(1./2.4)) - vec3(.055), col*12.92, vec3(lessThanEqual(col, vec3(.0031308))));
      vec2 q = vUv - .5; float v = 1. - dot(q, q)*uVig*2.2; col *= clamp(v, 0., 1.);
      col += uLift*(1. - col);
      col += (h(vUv*vec2(1717., 913.) + fract(uTime)*91.) - .5)*uGrain;
      gl_FragColor = vec4(col, c.a); }` };

/* ---------- characters: skin, hair, shoes and glasses get their own surfaces ---------- */
{ const B = TK.BChar.prototype, lc = c => typeof c === "string" ? c.toLowerCase() : c;
  const add0 = B.add;
  B.add = function(geo, col, wt){
    let s;
    if (TK.surfNow === null && typeof col === "string"){ const c = lc(col); if (this.skin && c === lc(this.skin)) s = 1; else if (this.hairCol && c === lc(this.hairCol)) s = 2; }
    if (s === undefined) { this.acc.add(geo, col, wt); return this; }
    const k = TK.surfNow; TK.surfNow = s; try { this.acc.add(geo, col, wt); } finally { TK.surfNow = k; } return this; };
  const as = (name, surf) => { const f = B[name]; if (!f) return; B[name] = function(...a){ const k = TK.surfNow; TK.surfNow = surf; try { return f.apply(this, a); } finally { TK.surfNow = k; } }; };
  as("clump", 2); as("swoop", 2); as("shoes", 9); as("glasses", 6); as("hands", 1); as("skull", 1);
  /* the face decal sits on the skull: keep it skin. A garment painter can name its own: c.withSurf("denim", () => c.legs(...)) */
  B.withSurf = function(surf, fn){ const k = TK.surfNow; TK.surfNow = typeof surf === "number" ? surf : TK.SURF[surf]; try { fn(); } finally { TK.surfNow = k; } return this; };
}
TK.withSurf = (surf, fn) => { const k = TK.surfNow; TK.surfNow = typeof surf === "number" ? surf : TK.SURF[surf]; try { return fn(); } finally { TK.surfNow = k; } };
