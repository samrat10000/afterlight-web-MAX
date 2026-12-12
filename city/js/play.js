/* ============================================================
   AFTERLIGHT TOWN: the walkable set. Pick anyone from the cast, walk the town, drive the hatchback,
   wait at the crossing while the train goes by. Sky, sun, moon, stars, rain and the rift; a paper map to jump around.
   Built on the lab kit (kit, look, anim, props, cast, vehicles) and town.js.
============================================================ */
(() => {
const $ = id => document.getElementById(id);
const V3 = THREE.Vector3, PI = Math.PI;
const G = { t: 0, clock: 17.4, speed: 0, weather: "dry", wetK: 0, riftK: 0, quality: "high", mode: "load", cam: "follow", ui: true, guide: false, keys: {}, who: "kagari" };
const canvas = $("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x9ab0c0, .0016);
const cam = new THREE.PerspectiveCamera(50, innerWidth/innerHeight, .1, 9000);
TK.envCache = {};
const store = { get(k){ try { return localStorage.getItem("afterlight.town." + k); } catch (e) { return null; } }, set(k, v){ try { localStorage.setItem("afterlight.town." + k, v); } catch (e) {} } };
const lin = h => TK.lin(h), sm = TK.sm, lerp = TK.lerp, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- the sky: gradient by sun height, the sun and its glow, the moon with its dark side, stars that twinkle, slow clouds, the rift ---------- */
const SKY = (() => {
  const U = { uSun: { value: new V3(0, 1, 0) }, uMoon: { value: new V3(0, 1, 0) }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uCloud: { value: .45 }, uTime: { value: 0 }, uRift: { value: 0 }, uRain: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: new V3(0, 1, 0) } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); vec4 p = modelViewMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*.99999; }",
    fragmentShader: `uniform vec3 uSun, uMoon, uTop, uHor, uBot, uSunCol; uniform float uNight, uCloud, uTime, uRift, uRain, uFlash; uniform vec3 uFlashDir; varying vec3 vP;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*n2(p); p = p*2.03 + 7.1; a *= .5; } return s; }
      void main(){ vec3 d = normalize(vP); float h = d.y;
        vec3 c = h > 0. ? mix(uHor, uTop, pow(smoothstep(0., .7, h), .6)) : mix(uHor, uBot, smoothstep(0., -.25, h));
        float sd = max(dot(d, uSun), 0.); c += uSunCol*(pow(sd, 8.)*.35 + pow(sd, 64.)*.6)*(1. - uRain*.7); c += uSunCol*smoothstep(.9994, .9997, sd)*6.*(1. - uRain);
        // horizon warmth near the sun
        c += uSunCol*.25*pow(sd, 3.)*smoothstep(.35, 0., abs(h))*(1. - uRain);
        // stars and the band of the galaxy
        if (h > 0.){ vec2 q = vec2(atan(d.z, d.x)*120., asin(h)*120.); vec2 cell = floor(q); float r = h21(cell); float st = step(.9965, r)*(.5 + .5*sin(uTime*(1.5 + r*4.) + r*30.));
          float band = smoothstep(.55, .0, abs(d.z*.8 - d.y*.6 + .1))*fbm(d.xz*6.)*.25;
          c += (vec3(st)*1.6 + vec3(.6, .65, .9)*band)*uNight*smoothstep(.02, .25, h)*(1. - uRain); }
        // the moon: a lit disc with a soft halo
        float md = dot(d, normalize(uMoon)); float disc = smoothstep(.99955, .9997, md); vec3 mc = vec3(.95, .93, .86)*(.85 + .15*fbm(d.xy*400.));
        c = mix(c, mc*1.6, disc*uNight*(1. - uRain*.8)); c += vec3(.5, .55, .7)*pow(max(md, 0.), 300.)*.25*uNight;
        // clouds: two layers drifting, lit from the sun side, dark at night
        if (h > 0.){ vec2 uv = d.xz/(h + .12); float cl = fbm(uv*.9 + vec2(uTime*.004, uTime*.002)); cl = smoothstep(.62 - uCloud*.35 - uRain*.25, .92, cl);
          float cl2 = smoothstep(.55, .85, fbm(uv*2.3 - vec2(uTime*.007, 0.)))*.5;
          vec3 cc = mix(uHor*1.05 + uSunCol*.25*pow(sd, 2.), vec3(.06, .07, .1), uNight*.85); cc = mix(cc, vec3(.35, .37, .4)*(1. - uNight*.8), uRain*.6);
          c = mix(c, cc, clamp((cl + cl2*.5)*smoothstep(0., .18, h), 0., 1.)*.92); }
        // the rift: an eye that opens in the sky
        if (uRift > 0.){ vec3 rd = normalize(vec3(-.3, .42, -.86)); float a = dot(d, rd); vec3 tx = normalize(cross(rd, vec3(0, 1, 0))), ty = cross(tx, rd);
          vec2 p = vec2(dot(d, tx), dot(d, ty))/(.28); float lid = abs(p.y) - (1. - p.x*p.x)*.42; float eye = smoothstep(.06, -.02, lid)*step(abs(p.x), 1.)*step(0., a);
          float edge = smoothstep(.16, 0., abs(lid))*step(abs(p.x), 1.1)*step(0., a); float pupil = smoothstep(.12, .05, length(p*vec2(1., .55)));
          vec3 rc = mix(vec3(.45, .12, .8), vec3(.95, .7, 1.), fbm(p*3. + uTime*.2))*eye*1.8 + vec3(.7, .35, 1.)*edge*1.2; rc = mix(rc, vec3(.03, 0., .05), pupil*eye);
          c = mix(c, c*.55 + vec3(.06, .01, .1), uRift*.6); c += rc*uRift; }
        // lightning: the sky and the cloud bellies light up round the strike (0 unless a storm is playing)
        if (uFlash > 0.){ float fd = max(dot(d, normalize(uFlashDir)), 0.); float cb = h > 0. ? fbm(d.xz/(h + .12)*1.7 + 3.1) : .5;
          c += vec3(.72, .78, 1.)*uFlash*(.16 + 2.2*pow(fd, 6.)*(.45 + cb) + .5*pow(fd, 40.))*(.35 + .65*smoothstep(-.06, .25, h)); }
        gl_FragColor = vec4(c, 1.); }` });
  m.toneMapped = true; const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), m); mesh.scale.setScalar(8000); mesh.frustumCulled = false; mesh.renderOrder = -10; scene.add(mesh);
  return { U, mesh };
})();

/* ---------- light: sun (with a shadow that follows you), moon, sky fill, and the lamps of the town ---------- */
const hemi = new THREE.HemisphereLight(0xbcd0e8, 0x4a4234, .55); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.00025; sun.shadow.normalBias = .03; sun.shadow.radius = 2.5;
const SC = sun.shadow.camera; SC.left = -90; SC.right = 90; SC.top = 90; SC.bottom = -90; SC.near = 1; SC.far = 900; scene.add(sun, sun.target);
const moon = new THREE.DirectionalLight(0x8aa0d8, 0); scene.add(moon, moon.target);
const nearLamps = []; for (let i = 0; i < 10; i++){ const l = new THREE.PointLight(0xffc88a, 0, 14, 2); scene.add(l); nearLamps.push(l); }

/* time of day: 0..24. sun path tilted south, the moon opposite. Colours from a table, blended. */
const KEYS = [ // hour, sky top, horizon, ground, sun colour, sun power, fog, exposure
  [0, "#05070f", "#141a2c", "#07080c", "#8aa0d8", 0, "#0d121c", 1.15], [4.6, "#0a1024", "#26304c", "#0a0b10", "#8aa0d8", 0, "#1a2030", 1.1],
  [5.6, "#2a3a6a", "#e0907a", "#2a2224", "#ffb080", .5, "#9a8890", 1.0], [7, "#5a86c0", "#e8d2b8", "#4a4238", "#ffe2b8", 1.2, "#c4c4c4", 1.0],
  [12, "#4a7cc0", "#c8dcec", "#5a5244", "#fff6ea", 1.55, "#b8c8d6", .95], [16, "#5480bc", "#e0d8c8", "#564c40", "#ffe4c0", 1.35, "#c8c4bc", .97],
  [17.6, "#4a64a0", "#f4b078", "#4a3a30", "#ffb468", 1.15, "#d8a888", 1.0], [18.5, "#2a3470", "#f08858", "#2c2228", "#ff8a50", .45, "#a8706a", 1.05],
  [19.4, "#121838", "#6a4a66", "#141218", "#c07aa0", .05, "#3a3040", 1.12], [21, "#060a18", "#1c2440", "#08090e", "#8aa0d8", 0, "#141a28", 1.15], [24, "#05070f", "#141a2c", "#07080c", "#8aa0d8", 0, "#0d121c", 1.15]];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function keyAt(h){ let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++; const a = KEYS[i], b = KEYS[i + 1], k = sm(0, 1, (h - a[0])/(b[0] - a[0]));
  const mix = j => _c1.copy(lin(a[j])).lerp(lin(b[j]), k).clone(); return { top: mix(1), hor: mix(2), bot: mix(3), sun: mix(4), pow: lerp(a[5], b[5], k), fog: mix(6), exp: lerp(a[7], b[7], k) }; }
const sunDir = new V3(), moonDir = new V3(), _fogSun = new THREE.Color();
function setSky(dt){
  const h = G.clock, a = (h - 6)/12*PI; sunDir.set(Math.cos(a)*.86, Math.sin(a), -.42 - Math.cos(a)*.1).normalize(); moonDir.set(-Math.cos(a)*.7, -Math.sin(a)*.9 + .15, .5).normalize();
  const K = keyAt(h), night = sm(.08, -.18, sunDir.y), wet = G.wetK, rift = G.riftK;
  const U = SKY.U; U.uSun.value.copy(sunDir); U.uMoon.value.copy(moonDir); U.uNight.value = night; U.uRain.value = wet; U.uRift.value = rift; U.uTime.value = G.t; U.uCloud.value = .45 + wet*.5;
  const grey = new THREE.Color("#5a6068"), dk = new THREE.Color("#1a1d24");
  U.uTop.value.copy(K.top).lerp(night > .5 ? dk : grey, wet*.65).lerp(new THREE.Color("#1a0a2c"), rift*.7); U.uHor.value.copy(K.hor).lerp(night > .5 ? dk : grey.clone().multiplyScalar(1.3), wet*.65).lerp(new THREE.Color("#3a1858"), rift*.6);
  U.uBot.value.copy(K.bot); U.uSunCol.value.copy(K.sun);
  scene.fog.color.copy(K.fog).lerp(night > .5 ? new THREE.Color("#141820") : new THREE.Color("#7a8088"), wet*.7).lerp(new THREE.Color("#2a1440"), rift*.6);
  scene.fog.density = (G.quality === "low" ? .0022 : .0014) + wet*.0035 + rift*.0012;
  // Version 6: height fog (thick in the valley, thin on the hills), the sun's colour in it when you look toward the sun
  { const mist = sm(4.5, 5.8, h)*sm(7.8, 6.2, h); // a morning mist in the valley
    const dens = .0009 + wet*.0042 + rift*.0016 + night*.0003 + mist*.0035, fall = .022 - wet*.008 + mist*.03;
    _fogSun.copy(K.sun).multiplyScalar(sm(-.05, .1, sunDir.y)*(.55 - wet*.4)*(1 - rift*.7)); TK.setFog(true, dens, fall, -2, 6 - wet*3, sunDir, _fogSun); }
  const above = Math.max(0, sunDir.y); sun.intensity = K.pow*sm(-.02, .12, sunDir.y)*(1 - wet*.75)*(1 - rift*.6); sun.color.copy(K.sun);
  moon.intensity = night*.32*(1 - wet*.6); moon.color.set(rift > .5 ? 0x9a70e0 : 0x8aa0d8);
  hemi.color.copy(K.hor).lerp(K.top, .4).multiplyScalar(1.0); hemi.groundColor.copy(K.bot).multiplyScalar(1.4); hemi.intensity = .42 + (1 - night)*.18 - wet*.05 + night*.12;
  if (rift > 0){ hemi.color.lerp(new THREE.Color("#7a4ab0"), rift*.6); }
  renderer.toneMappingExposure = K.exp*(1 + night*.15);
  TOWN.U.uNight.value = clamp(night + wet*.25*(1 - night) + rift*.35, 0, 1); TOWN.U.uSky.value.copy(U.uHor.value); TOWN.U.uTime.value = G.t;
  TK.LOOK.wet.value = wet; TK.LOOK.time.value = G.t;
  WATER.U.uSky.value.copy(U.uHor.value); WATER.U.uTop.value.copy(U.uTop.value); WATER.U.uSun.value.copy(sunDir); WATER.U.uSunCol.value.copy(K.sun).multiplyScalar(sun.intensity); WATER.U.uNight.value = night; WATER.U.uTime.value = G.t; WATER.U.uRain.value = wet;
  POOLS.U.uNight.value = TOWN.U.uNight.value;
  return night; }

/* ---------- water: the river and flooded paddies; sky reflection with fresnel, slow ripples, rain rings ---------- */
const WATER = (() => {
  const U = { uSky: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uSun: { value: new V3() }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uRain: { value: 0 } };
  const m = new THREE.ShaderMaterial({ fog: true, transparent: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `attribute float aKind; varying vec3 vW; varying float vK;
      #include <fog_pars_vertex>
      void main(){ vK = aKind; vec4 wp = modelMatrix*vec4(position, 1.); vW = wp.xyz; vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uSky, uTop, uSun, uSunCol; uniform float uNight, uTime, uRain; varying vec3 vW; varying float vK;
      #include <fog_pars_fragment>
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vW.xz; float flow = vK < .5 ? uTime*.6 : 0.;
        float e = .08; float hA = n2(p*.35 + vec2(flow, 0.)) + .5*n2(p*1.3 - vec2(uTime*.2, flow*1.7)), hB = n2((p + vec2(e, 0.))*.35 + vec2(flow, 0.)) + .5*n2((p + vec2(e, 0.))*1.3 - vec2(uTime*.2, flow*1.7)), hC = n2((p + vec2(0., e))*.35 + vec2(flow, 0.)) + .5*n2((p + vec2(0., e))*1.3 - vec2(uTime*.2, flow*1.7));
        vec3 N = normalize(vec3((hA - hB)*.9, 1., (hA - hC)*.9));
        if (uRain > 0.){ vec2 c = floor(p*1.3); vec2 f = fract(p*1.3) - .5; float r = h21(c); float ph = fract(uTime*.8 + r); float ring = smoothstep(.04, 0., abs(length(f) - ph*.45))*(1. - ph)*step(.4, r); N = normalize(N + vec3(f*ring*2., 0.)*uRain); }
        vec3 V = normalize(cameraPosition - vW); vec3 R = reflect(-V, N); float fr = .03 + .97*pow(1. - max(dot(N, V), 0.), 5.);
        vec3 refl = mix(uSky, uTop, smoothstep(0., .5, R.y)); float sp = pow(max(dot(R, uSun), 0.), 180.)*3.;
        vec3 deep = vK < .5 ? vec3(.035, .05, .045) : vec3(.05, .055, .04);
        vec3 col = mix(deep*(1. - uNight*.7), refl, fr) + uSunCol*sp;
        gl_FragColor = vec4(col, vK < .5 ? .93 : .86);
        #include <fog_fragment>
      }` });
  Object.assign(m.uniforms, U);
  return { U, m, build(list){ const P = [], K = [], I = []; for (const w of list){ const b = P.length/3, k = w.kind === "river" ? 0 : 1; P.push(w.x0, w.y, w.z0, w.x1, w.y, w.z0, w.x0, w.y, w.z1, w.x1, w.y, w.z1); K.push(k, k, k, k); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aKind", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; mesh.receiveShadow = false; scene.add(mesh); return mesh; } };
})();

/* ---------- pools of lamp light on the ground at night, one soft disc per lamp, all in one mesh ---------- */
const POOLS = (() => {
  const U = { uNight: { value: 0 } };
  const tex = TK.canvas(128, 128, (x, w, h) => { const g = x.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const m = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
  m.onBeforeCompile = sh => { sh.uniforms.uNight = U.uNight; sh.fragmentShader = "uniform float uNight;\n" + sh.fragmentShader.replace("#include <fog_fragment>", "gl_FragColor.rgb *= uNight*.75;\n#include <fog_fragment>"); };
  return { U, build(lamps){ const P = [], C = [], UV = [], I = []; for (const L of lamps){ const gy = TOWN.groundAt(L.x.x, L.x.z, L.x.y) + .03, r = L.r*.55, c = lin(L.col), b = P.length/3;
      P.push(L.x.x - r, gy, L.x.z - r, L.x.x + r, gy, L.x.z - r, L.x.x - r, gy, L.x.z + r, L.x.x + r, gy, L.x.z + r); UV.push(0, 0, 1, 0, 0, 1, 1, 1); for (let k = 0; k < 4; k++) C.push(c.r, c.g, c.b); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 1; scene.add(mesh); return mesh; } };
})();

/* ---------- small helpers: merge coloured parts into one geometry that the look shader understands ---------- */
const SF = TK.SURF || {};
function mergeParts(parts){ // parts: [geometry, matrix4, "#hex", surfaceId]
  let n = 0; const gs = parts.map(([g, M]) => { const q = (g.index ? g.toNonIndexed() : g.clone()); q.applyMatrix4(M); if (!q.attributes.normal) q.computeVertexNormals(); n += q.attributes.position.count; return q; });
  const P = new Float32Array(n*3), N = new Float32Array(n*3), Cc = new Float32Array(n*3), A = new Float32Array(n*3); let o = 0;
  gs.forEach((q, i) => { const c = lin(parts[i][2]), s = parts[i][3] || 0, k = q.attributes.position.count; P.set(q.attributes.position.array, o*3); N.set(q.attributes.normal.array, o*3);
    for (let j = 0; j < k; j++){ Cc[(o + j)*3] = c.r; Cc[(o + j)*3 + 1] = c.g; Cc[(o + j)*3 + 2] = c.b; A[(o + j)*3] = s; } o += k; q.dispose(); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(Cc, 3)); g.setAttribute("aMat", new THREE.BufferAttribute(A, 3)); g.computeBoundingSphere(); return g; }
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => TOWN.mat(x, y, z, ry, rx, rz, sx, sy, sz);
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = (r0, r1, h, s = 12) => new THREE.CylinderGeometry(r0, r1, h, s);

/* ---------- collision: the town's boxes in a grid of 8 m cells ---------- */
const COL = (() => { const S = 8, map = new Map(); const key = (i, j) => i*100003 + j;
  return { build(list){ for (const b of list){ for (let i = Math.floor(b.x0/S); i <= Math.floor(b.x1/S); i++) for (let j = Math.floor(b.z0/S); j <= Math.floor(b.z1/S); j++){ const k = key(i, j); let a = map.get(k); if (!a) map.set(k, a = []); a.push(b); } } },
    near(x, z){ const a = map.get(key(Math.floor(x/S), Math.floor(z/S))); return a || []; },
    // push a circle (x, z, r) at height y..y+h out of every box it overlaps; returns the push
    push(p, r, y0, y1){ let hit = 0; for (let pass = 0; pass < 2; pass++){ const seen = new Set();
      for (const dx of [-r, 0, r]) for (const dz of [-r, 0, r]) for (const b of this.near(p.x + dx, p.z + dz)){ if (seen.has(b)) continue; seen.add(b); if (b.y1 <= y0 + .05 || b.y0 >= y1) continue;
        const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), ddx = p.x - cx, ddz = p.z - cz, d2 = ddx*ddx + ddz*ddz; if (d2 >= r*r) continue;
        if (d2 > 1e-8){ const d = Math.sqrt(d2), k = (r - d)/d; p.x += ddx*k; p.z += ddz*k; }
        else { const l = p.x - b.x0, rr = b.x1 - p.x, f = p.z - b.z0, bk = b.z1 - p.z, m = Math.min(l, rr, f, bk); if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === f) p.z = b.z0 - r; else p.z = b.z1 + r; }
        hit++; } } return hit; } }; })();

/* ---------- people: the cast as players, the crowd as clones that share one body each ---------- */
const PEOPLE = [
  { id: "kagari", name: "Kagari Ishida", line: "the lead, nineteen, unranked", make: () => CAST.kagari() },
  { id: "mina", name: "Mina Ishida", line: "Kagari's sister, fifteen, S rank", make: () => CAST.mina() },
  { id: "haru", name: "Haru Ishida", line: "their father, missing since the crossing", make: () => CAST.haru() },
  { id: "kade", name: "Kade", line: "runs the Halcyon crew", make: () => CAST.kade() },
  { id: "nia", name: "Nia", line: "Halcyon, says nothing in episode one", make: () => CAST.nia() },
  { id: "sugi", name: "Director Sugi", line: "runs the Guild office", make: () => CAST.sugi() },
  { id: "varsity", name: "A student", line: "one of the town kids", make: () => CAST.crowd("varsity") },
  { id: "laundry", name: "A neighbour", line: "on the way back from the laundromat", make: () => CAST.crowd("laundry") }];
function hideProps(rig){ for (const k in rig.props) if (!rig.props[k].userData.always) rig.props[k].visible = false; }
function cloneRig(t){ // share geometry and material, give the clone its own bones
  const ud = []; t.group.traverse(o => { ud.push([o, o.userData]); o.userData = {}; }); const g = t.group.clone(true); for (const [o, u] of ud) o.userData = u; const src = [], dst = []; t.group.traverse(o => src.push(o)); g.traverse(o => dst.push(o));
  const map = new Map(src.map((o, i) => [o, dst[i]])), bones = {};
  dst.forEach(o => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh){ const s = src[dst.indexOf(o)]; const sk = s.skeleton; o.bind(new THREE.Skeleton(sk.bones.map(b => map.get(b)), sk.boneInverses), s.bindMatrix); o.frustumCulled = false; } });
  return { group: g, bones, rest: t.rest, P: t.P, H: t.H, props: {}, face: null, noFx: true, isRig: true }; }
function placeRig(rig, x, y, z, ry){ rig.group.position.set(x, y, z); rig.group.rotation.y = ry; }

/* ---------- the town's own cars: kei vans, kei trucks, a taxi, a delivery van. Boxy, small, honest. ---------- */
const townCar = (kind, col) => TOWN.car(kind, col);

/* ---------- the hatchback you drive: arcade weight, real-ish steering, right-hand drive ---------- */
const CAR = { obj: null, p: new V3(), yaw: 0, v: 0, steer: 0, pitch: 0, roll: 0, wheels: [], y: 0, lights: false, horn: 0 };
function buildHero(){ const h = VEH.hatch(); CAR.obj = h; scene.add(h.group); h.group.traverse(o => { if (o.isMesh){ const see = o.material && (o.material.transparent || (o.material.userData && o.material.userData.fxOnly)); o.castShadow = !see; o.receiveShadow = !see; } if (o.name === "wheel") CAR.wheels.push(o); });
  const s = TOWN.garage || TOWN.parked[0] || { x: 0, z: -20, ry: 0 }; CAR.p.set(s.x, 0, s.z); CAR.yaw = s.ry; CAR.y = TOWN.groundAt(s.x, s.z, 2); h.update(0, .016); }
function carStep(dt, input){
  const maxF = 22, maxR = 6;
  if (input.f > 0) CAR.v += (CAR.v < -.3 ? 14 : 6.5*(1 - clamp(CAR.v/maxF, 0, 1)*.7))*dt;
  else if (input.f < 0) CAR.v += (CAR.v > .5 ? -11 : -4.5)*dt;
  if (!input.f) CAR.v -= Math.sign(CAR.v)*Math.min(Math.abs(CAR.v), (1.4 + Math.abs(CAR.v)*.06)*dt);
  if (input.brake) CAR.v -= Math.sign(CAR.v)*Math.min(Math.abs(CAR.v), 16*dt);
  CAR.v = clamp(CAR.v, -maxR, maxF);
  const steerMax = lerp(.55, .14, clamp(Math.abs(CAR.v)/maxF, 0, 1)); CAR.steer += ((input.s*steerMax) - CAR.steer)*(1 - Math.exp(-dt*6));
  const wb = 2.53; CAR.yaw += CAR.v*Math.tan(CAR.steer)/wb*dt*-1;
  const fx = Math.sin(CAR.yaw), fz = Math.cos(CAR.yaw); CAR.p.x += fx*CAR.v*dt; CAR.p.z += fz*CAR.v*dt;
  // body: two circles, front and back
  const y0 = CAR.y + .25, y1 = CAR.y + 1.4; let hit = 0;
  for (const o of [1.15, -1.05]){ const q = new V3(CAR.p.x + fx*o, 0, CAR.p.z + fz*o), q0 = q.clone(); hit += COL.push(q, .86, y0, y1); CAR.p.x += q.x - q0.x; CAR.p.z += q.z - q0.z; }
  if (hit && Math.abs(CAR.v) > 2){ CAR.v *= -.25; shake(.35); } else if (hit) CAR.v *= .6;
  // ground under each axle: pitch; under each side: roll
  const gF = TOWN.groundAt(CAR.p.x + fx*1.3, CAR.p.z + fz*1.3, CAR.y + 1), gB = TOWN.groundAt(CAR.p.x - fx*1.2, CAR.p.z - fz*1.2, CAR.y + 1);
  const rx = Math.cos(CAR.yaw), rz = -Math.sin(CAR.yaw), gL = TOWN.groundAt(CAR.p.x + rx*.7, CAR.p.z + rz*.7, CAR.y + 1), gR = TOWN.groundAt(CAR.p.x - rx*.7, CAR.p.z - rz*.7, CAR.y + 1);
  const gy = (gF + gB + gL + gR)/4; if (gy < CAR.y - .02) CAR.y = Math.max(gy, CAR.y - dt*9); else CAR.y = gy;
  CAR.pitch += (Math.atan2(gB - gF, 2.5) - CAR.pitch)*(1 - Math.exp(-dt*10)); CAR.roll += (Math.atan2(gL - gR, 1.4) - CAR.v*CAR.steer*.006 - CAR.roll)*(1 - Math.exp(-dt*8));
  const g = CAR.obj.group; g.position.set(CAR.p.x, CAR.y, CAR.p.z); g.rotation.set(CAR.pitch, CAR.yaw, CAR.roll, "YXZ");
  for (const w of CAR.wheels){ if (w.children[0]) w.children[0].rotation.x += CAR.v*dt/.3; if (w.position.z > 0) w.rotation.y = -CAR.steer; }
}

/* ---------- the environment light for reflections, made from the current sky; remade when the hour moves ---------- */
const ENV = (() => { let last = null, tex = null; const sc = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), cols = new Float32Array(g.attributes.position.count*3);
  // Version 6: the env sees the real sky. Its own copy of the sky shader that writes in the env target's encoding: PMREM renders into
  // RGBE targets, and the sky's plain linear output read as RGBE was ~2^127 times too bright, which made every lit surface black.
  const skyEnvM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: SKY.U, vertexShader: SKY.mesh.material.vertexShader,
    fragmentShader: SKY.mesh.material.fragmentShader.replace(/gl_FragColor = vec4\(c, 1\.\); }\s*$/, "gl_FragColor = linearToOutputTexel(vec4(c, 1.)); }") });
  if (skyEnvM.fragmentShader === SKY.mesh.material.fragmentShader) console.warn("env sky: encoding patch not applied");
  const skyCopy = new THREE.Mesh(SKY.mesh.geometry, skyEnvM); skyCopy.scale.setScalar(50); skyCopy.frustumCulled = false; let safe = false;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: 0x3a342c })); ground.rotation.x = -Math.PI/2; ground.position.y = -1.5;
  g.setAttribute("color", new THREE.BufferAttribute(cols, 3)); const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); sc.add(new THREE.Mesh(g, m));
  return { update(force){ const key = Math.round(G.clock*3) + G.weather + G.quality; if (!force && key === last) return; last = key; const U = SKY.U, p = g.attributes.position;
      for (let i = 0; i < p.count; i++){ const y = p.getY(i)/10; const c = y > 0 ? U.uHor.value.clone().lerp(U.uTop.value, Math.pow(y, .6)) : U.uHor.value.clone().lerp(U.uBot.value, Math.min(1, -y*4));
        const sd = Math.max(0, (p.getX(i)*sunDir.x + p.getY(i)*sunDir.y + p.getZ(i)*sunDir.z)/10); c.add(U.uSunCol.value.clone().multiplyScalar(Math.pow(sd, 6)*sun.intensity*.8)); cols.set([c.r, c.g, c.b], i*3); }
      g.attributes.color.needsUpdate = true;
      if (G.quality !== "low" && !safe){ if (!skyCopy.parent){ sc.children[0].visible = false; sc.add(skyCopy, ground); } ground.material.color.copy(U.uBot.value).multiplyScalar(1.6); }
      else if (skyCopy.parent){ sc.remove(skyCopy, ground); sc.children[0].visible = true; }
      const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(sc, .04, .1, 1000); pm.dispose(); if (tex) tex.dispose(); tex = rt.texture; scene.environment = tex; PROBE.soon(); },
    skyEnvM, get safe(){ return safe; }, set safe(v){ safe = v; } }; })();
/* ---------- safety: a lit-surface probe. A white ball with our surface shader, lit by a soft sky light and the town's environment, rendered
   into a 4 x 4 target and read back. If it comes out black, something upstream is broken on this device: fall back one step at a time
   (the plain environment, then the baked surface noise, then the height fog) and look again. Runs a few times after load and after each env rebuild. ---------- */
const PROBE = (() => { let rt = null, sc = null, pc = null, due = 20; const buf = new Uint8Array(64);
  const P = { tries: 0, fixes: [], last: -1, soon(){ if (!P.done && P.tries < 12 && (due < 0 || due > 2)) due = 2; },
    check(){ if (!rt){ rt = new THREE.WebGLRenderTarget(4, 4); sc = new THREE.Scene(); pc = new THREE.PerspectiveCamera(30, 1, .1, 10); pc.position.set(0, 0, 4.2); pc.lookAt(0, 0, 0);
        sc.add(new THREE.HemisphereLight(0xffffff, 0xffffff, .6)); sc.add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), TK.patchMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8 })))); }
      sc.environment = scene.environment; const old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); let lum = 255;
      try { renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(sc, pc); renderer.readRenderTargetPixels(rt, 1, 1, 2, 2, buf);
        lum = 0; for (let i = 0; i < 16; i += 4) lum = Math.max(lum, buf[i], buf[i + 1], buf[i + 2]); } catch (e) { lum = 255; } finally { renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); }
      P.tries++; P.last = lum; if (lum >= 10) return true;
      // black: undo the newest suspect first
      if (!ENV.safe){ ENV.safe = true; ENV.update(true); P.fixes.push("plain environment"); }
      else if (TK.LOOK.baked){ TK.LOOK.baked = false; scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.needsUpdate = true; }); }); sc.traverse(o => { if (o.material) o.material.needsUpdate = true; }); P.fixes.push("baked surfaces"); }
      else if (!TK.FOG.restored){ TK.FOG.restored = true; Object.assign(THREE.ShaderChunk, TK.FOG.chunks0); TK.FOG.H.w = 0; scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.needsUpdate = true; }); }); P.fixes.push("height fog"); }
      else { P.fixes.push("nothing left to switch off"); P.done = true; due = -1; return false; }
      console.warn("lit surfaces came out black on this device; switched off:", P.fixes[P.fixes.length - 1]); due = 3; return false; },
    step(){ if (due < 0) return; if (--due === 0){ P.check(); if (due === 0) due = P.tries < 3 ? 120 : -1; } } };
  return P; })();

/* ---------- you: the player on foot ---------- */
const PL = { rig: null, p: new V3(), y: 0, vy: 0, v: new V3(), yaw: 0, ta: 0, act: "idle", inCar: false, id: "kagari", spd: 0, emote: null, emoteT: 0 };
function setPlayer(id){ const def = PEOPLE.find(q => q.id === id) || PEOPLE[0]; if (PL.rig){ (PL.rig.group.parent || scene).remove(PL.rig.group); }
  const r = def.make(); hideProps(r); r.group.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } }); scene.add(r.group); PL.rig = r; PL.id = def.id; G.who = def.id; store.set("who", def.id);
  if (PL.inCar) seatPlayer(); return def; }
function seatPlayer(){ const r = PL.rig; if (CAR.obj.seatRig){ CAR.obj.seatRig(r); return; } CAR.obj.group.add(r.group); const P = r.P || {}; const leg = (P.leg || .8); r.group.position.set(-.36, .56 - leg*.78, -.12); r.group.rotation.set(0, 0, 0); r.group.scale.setScalar(1); }
function unseatPlayer(){ const r = PL.rig; CAR.obj.group.remove(r.group); scene.add(r.group);
  const rx = Math.cos(CAR.yaw), rz = -Math.sin(CAR.yaw); PL.p.set(CAR.p.x - rx*1.6, 0, CAR.p.z - rz*1.6); PL.y = TOWN.groundAt(PL.p.x, PL.p.z, CAR.y + 1); PL.yaw = CAR.yaw; }
const trainBoxes = [];
function playerStep(dt, input){
  const a = CAMR.yaw, fx = Math.sin(a), fz = Math.cos(a), wx = fx*input.f - fz*input.s, wz = fz*input.f + fx*input.s, wl = Math.hypot(wx, wz);
  const run = input.run && wl > 0, top = run ? 4.4 : 1.5, tx = wl ? wx/wl*top : 0, tz = wl ? wz/wl*top : 0, k = 1 - Math.exp(-dt*(wl ? 7 : 10));
  PL.v.x += (tx - PL.v.x)*k; PL.v.z += (tz - PL.v.z)*k;
  const ox = PL.p.x, oz = PL.p.z; PL.p.x += PL.v.x*dt; PL.p.z += PL.v.z*dt;
  COL.push(PL.p, .3, PL.y + .35, PL.y + 1.7);
  for (const b of trainBoxes) if (PL.p.x > b.x0 - .3 && PL.p.x < b.x1 + .3 && PL.p.z > b.z0 - .3 && PL.p.z < b.z1 + .3 && PL.y < 3){ PL.p.z = PL.p.z < (b.z0 + b.z1)/2 ? b.z0 - .3 : b.z1 + .3; }
  const g = TOWN.groundAt(PL.p.x, PL.p.z, PL.y);
  if (g > PL.y + .7){ PL.p.x = ox; PL.p.z = oz; PL.v.multiplyScalar(.3); }
  else if (g < PL.y - .05){ PL.vy -= 18*dt; PL.y = Math.max(g, PL.y + PL.vy*dt); if (PL.y === g) PL.vy = 0; }
  else { PL.y += (g - PL.y)*(1 - Math.exp(-dt*18)); PL.vy = 0; }
  const sp = Math.hypot(PL.v.x, PL.v.z); PL.spd = sp;
  if (sp > .15){ const ty = Math.atan2(PL.v.x, PL.v.z); let d = ty - PL.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); PL.yaw += d*(1 - Math.exp(-dt*9)); }
  if (G.cam === "eyes") PL.yaw = CAMR.yaw; // in first person the body faces where you look
  let act = sp < .25 ? "idle" : sp < 2.6 ? "walk" : "run"; if (act === "idle" && PL.emote){ act = PL.emote; }
  if (act !== "idle" && act !== PL.emote) PL.emote = null;
  PL.ta += act === "walk" ? dt*sp/1.45 : act === "run" ? dt*sp/4.4 : dt; PL.act = act;
  placeRig(PL.rig, PL.p.x, PL.y, PL.p.z, PL.yaw); driveRig(PL.rig, act, PL.ta, dt);
}

/* ---------- the camera: follows like a camera operator would, with a few set-ups for filming ---------- */
const CAMR = { yaw: 0, pitch: .22, dist: 5.2, tgt: new V3(), pos: new V3(), drag: false, lastDrag: -9, shake: 0, still: null, orbit: 0, look: .1, eye: null, fov: 72, corner: null, shrunk: null };
// the views: number keys 1-8 or V to step through, and the camera buttons on the page
const VIEWS = ["follow", "shoulder", "low", "drone", "still", "eyes", "high", "corner"];
const VIEW_NAMES = { follow: "Follow", shoulder: "Over the shoulder", low: "Low", drone: "Drone", still: "Tripod", eyes: "First person", high: "High over the room", corner: "Room corner" };
function roomAt(x, z, y){ const R = (TOWN.home && TOWN.home.rooms) || []; for (const r of R) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y > r.y0 - .35 && y < r.y1) return r; return null; }
function shrinkHead(on){ const h = PL.rig && PL.rig.bones && PL.rig.bones.head; if (CAMR.shrunk && CAMR.shrunk !== h){ CAMR.shrunk.scale.setScalar(1); CAMR.shrunk = null; }
  if (!h) return; if (on){ h.scale.setScalar(.001); CAMR.shrunk = h; } else if (CAMR.shrunk === h){ h.scale.setScalar(1); CAMR.shrunk = null; } }
function shake(k){ CAMR.shake = Math.max(CAMR.shake, k); }
const CAMS = { follow: { d: 5.2, h: 1.45, p: .2, side: 0 }, shoulder: { d: 2.4, h: 1.55, p: .08, side: .55 }, low: { d: 3.6, h: .45, p: -.12, side: .2 }, drone: { d: 26, h: 2, p: .62, side: 0 }, still: {} };
function cameraStep(dt){
  const inCar = PL.inCar, base = inCar && (G.cam === "follow" || G.cam === "shoulder") ? { d: 7.2, h: 1.3, p: .16, side: 0 } : inCar && G.cam === "low" ? { d: 5.2, h: .5, p: -.1, side: 1.1 } : CAMS[G.cam] || CAMS.follow;
  const tp = inCar ? new V3(CAR.p.x, CAR.y, CAR.p.z) : new V3(PL.p.x, PL.y, PL.p.z), heading = inCar ? CAR.yaw : PL.yaw;
  const fov = G.cam === "eyes" && !inCar ? CAMR.fov : G.cam === "corner" || G.cam === "high" ? 62 : 50; if (Math.abs(cam.fov - fov) > .01){ cam.fov = fov; cam.near = G.cam === "eyes" ? .04 : .1; cam.updateProjectionMatrix(); }
  shrinkHead(G.cam === "eyes" && !inCar);
  if (G.cam === "eyes"){ // first person: the camera at eye height, the head shrunk away so nothing gets in the way; drag to look round and up
    const H = (PL.rig && PL.rig.H) || 1.7, eyeY = inCar ? CAR.y + 1.15 : PL.y + H*.93, fx = Math.sin(CAMR.yaw), fz = Math.cos(CAMR.yaw);
    const e = new V3(tp.x + fx*.1, eyeY, tp.z + fz*.1); if (!CAMR.eye || CAMR.eye.distanceTo(e) > 3) CAMR.eye = e.clone(); else { CAMR.eye.x = e.x; CAMR.eye.z = e.z; CAMR.eye.y += (e.y - CAMR.eye.y)*(1 - Math.exp(-dt*14)); }
    const tk = G.keys || keys; if (!inCar) CAMR.yaw += ((tk.ArrowLeft ? 1 : 0) - (tk.ArrowRight ? 1 : 0))*dt*1.9;
    if (inCar){ let d = heading - CAMR.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); CAMR.yaw += d*(1 - Math.exp(-dt*4)); }
    const q = clamp(CAMR.look, -1.25, 1.4); cam.position.copy(CAMR.eye); cam.lookAt(CAMR.eye.x + fx*Math.cos(q), CAMR.eye.y + Math.sin(q), CAMR.eye.z + fz*Math.cos(q)); return; }
  const room = inCar ? null : roomAt(tp.x, tp.z, tp.y);
  if (G.cam === "high"){ // up under the ceiling (or eight metres up outdoors), a little behind, looking down on him
    const top = room ? room.y1 - .2 : tp.y + 8, b = room ? .9 : 3.5; const w = new V3(tp.x - Math.sin(CAMR.yaw)*b, top, tp.z - Math.cos(CAMR.yaw)*b);
    if (room){ w.x = clamp(w.x, room.x0 + .3, room.x1 - .3); w.z = clamp(w.z, room.z0 + .3, room.z1 - .3); }
    CAMR.pos.lerp(w, 1 - Math.exp(-dt*5)); cam.position.copy(CAMR.pos); const l = tp.clone(); l.y += .9; cam.lookAt(l); return; }
  if (G.cam === "corner" && room){ // a fixed camera high in a corner of whichever room he is in; it moves only when he changes rooms (press 8 again for the next corner)
    if (!CAMR.corner || CAMR.corner.room !== room){ const cs = [[room.x0, room.z0], [room.x1, room.z0], [room.x1, room.z1], [room.x0, room.z1]]; let best = 0, bd = -1;
      cs.forEach(([x, z], i) => { const d = Math.hypot(x - tp.x, z - tp.z); if (d > bd){ bd = d; best = i; } }); CAMR.corner = { room, i: best }; G.noteTxt = room.n; G.noteUntil = G.t + 2; }
    const r = CAMR.corner.room, k = CAMR.corner.i % 4, cx = k === 0 || k === 3 ? r.x0 + .32 : r.x1 - .32, cz = k < 2 ? r.z0 + .32 : r.z1 - .32;
    cam.position.set(cx, r.y1 - .25, cz); const l = tp.clone(); l.y += 1.0; cam.lookAt(l); CAMR.pos.copy(cam.position); return; }
  if (G.cam === "corner") CAMR.corner = null; // outside the house the corner view acts like Follow
  if (G.cam === "still" && CAMR.still){ cam.position.copy(CAMR.still); const l = tp.clone(); l.y += 1.3; cam.lookAt(l); return; }
  if (G.cam === "drone"){ CAMR.orbit += dt*.05; }
  const moving = inCar ? Math.abs(CAR.v) > 1 : PL.spd > .3;
  if (!CAMR.drag && moving && G.t - CAMR.lastDrag > 1.2 && G.cam !== "drone" && G.cam !== "high"){ let d = heading - CAMR.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); CAMR.yaw += d*(1 - Math.exp(-dt*(inCar ? 2.6 : 1.1))); }
  const yaw = CAMR.yaw + (G.cam === "drone" ? CAMR.orbit : 0), pitch = clamp(CAMR.pitch + base.p - .2, -.35, 1.2), dist = (CAMR.dist/5.2)*base.d;
  const tgt = tp.clone(); tgt.y += base.h; const sx = Math.cos(yaw)*base.side, sz = -Math.sin(yaw)*base.side; tgt.x -= sx; tgt.z -= sz;
  CAMR.tgt.lerp(tgt, 1 - Math.exp(-dt*(inCar ? 10 : 8)));
  const back = new V3(-Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch));
  // pull in when a wall is between us and the subject
  let d = dist; for (let s = .6; s < dist; s += .5){ const q = CAMR.tgt.clone().addScaledVector(back, s); let blocked = false;
    for (const b of COL.near(q.x, q.z)) if (q.x > b.x0 - .15 && q.x < b.x1 + .15 && q.z > b.z0 - .15 && q.z < b.z1 + .15 && q.y > b.y0 && q.y < b.y1 + .3){ blocked = true; break; }
    if (blocked){ d = Math.max(.8, s - .4); break; } }
  const want = CAMR.tgt.clone().addScaledVector(back, d); const gy = TOWN.groundAt(want.x, want.z, want.y + 1) + .35; if (want.y < gy) want.y = gy;
  CAMR.pos.lerp(want, 1 - Math.exp(-dt*(d < dist - .1 ? 14 : 9)));
  cam.position.copy(CAMR.pos); if (CAMR.shake > 0){ CAMR.shake = Math.max(0, CAMR.shake - dt*1.6); cam.position.x += (Math.random() - .5)*CAMR.shake*.3; cam.position.y += (Math.random() - .5)*CAMR.shake*.3; }
  cam.lookAt(CAMR.tgt); }

/* ---------- traffic: town cars on the loops, keeping left, stopping for people, cars and the crossing ---------- */
const TRAF = [], LOOPS = [];
function buildLoops(){ for (const pts of TOWN.carLoops){ const seg = []; let tot = 0; for (let i = 0; i < pts.length; i++){ const a = pts[i], b = pts[(i + 1) % pts.length], L = a.distanceTo(b); seg.push({ a, b, L, s0: tot }); tot += L; } LOOPS.push({ seg, tot }); } }
function loopAt(lp, s, out){ s = ((s % lp.tot) + lp.tot) % lp.tot; let sg = lp.seg[0]; for (const q of lp.seg) if (s >= q.s0) sg = q; const k = (s - sg.s0)/sg.L;
  out.lerpVectors(sg.a, sg.b, k); const fx = (sg.b.x - sg.a.x)/sg.L, fz = (sg.b.z - sg.a.z)/sg.L; out.x += fz*1.85; out.z -= fx*1.85; return out; }
const _a = new V3(), _b = new V3(), _c = new V3();
function buildTraffic(n){ const kinds = ["kei", "kei", "truck", "kei", "taxi", "van", "kei", "truck"], cols = ["#e9e6dc", "#c8cdd0", "#e9e6dc", "#8a9ba4", "#1d1f22", "#f0efe8", "#b33a2e", "#dfe3e6", "#4f6b5a", "#e8d9a8"];
  for (let i = 0; i < n; i++){ const li = i % LOOPS.length, lp = LOOPS[li], kind = kinds[i % kinds.length], g = townCar(kind, kind === "taxi" ? "#1d1f22" : cols[(i*7) % cols.length]); scene.add(g);
    TRAF.push({ g, lp, s: (i/LOOPS.length*.37 + (i % 3)*.31)*lp.tot, v: 0, vmax: 8 + (i % 4)*1.2, yaw: 0, y: 0, wait: 0 }); } }
function trafficStep(dt){ const cp = cam.position;
  for (const c of TRAF){ const lp = c.lp; loopAt(lp, c.s, _a);
    let lim = c.vmax; // the car ahead on the same loop
    for (const o of TRAF) if (o !== c && o.lp === lp){ let d = ((o.s - c.s) % lp.tot + lp.tot) % lp.tot; if (d < 11) lim = Math.min(lim, Math.max(0, (d - 6)*1.4)); }
    loopAt(lp, c.s + 6, _b); const fx = _b.x - _a.x, fz = _b.z - _a.z, fl = Math.hypot(fx, fz) || 1;
    // corners: slow down when the road turns ahead
    loopAt(lp, c.s + 14, _c); const turn = 1 - ((_c.x - _b.x)*fx + (_c.z - _b.z)*fz)/((Math.hypot(_c.x - _b.x, _c.z - _b.z) || 1)*fl); if (turn > .2) lim = Math.min(lim, 4.5);
    // people and the hatch in front
    const px = PL.inCar ? CAR.p.x : PL.p.x, pz = PL.inCar ? CAR.p.z : PL.p.z, rx = px - _a.x, rz = pz - _a.z, ahead = (rx*fx + rz*fz)/fl, side = Math.abs((rx*fz - rz*fx)/fl);
    if (ahead > 0 && ahead < 12 && side < 2.2) lim = Math.min(lim, Math.max(0, (ahead - 4.5)*1.2));
    for (const n of CROWD) if (n.vis){ const qx = n.p.x - _a.x, qz = n.p.z - _a.z, ah = (qx*fx + qz*fz)/fl, sd = Math.abs((qx*fz - qz*fx)/fl); if (ah > 0 && ah < 9 && sd < 1.6) lim = Math.min(lim, Math.max(0, (ah - 3.5)*1.2)); }
    // the crossing: stop at the line while the barriers are down
    for (const X of XING) if (X.down > .02 && Math.abs(_a.x - X.x) < 3.6){ const R = TOWN.RAIL, toLine = fz > 0 ? (R.cor0 - 3) - _a.z : _a.z - (R.cor1 + 3); if (toLine > -.4 && toLine < 32) lim = Math.min(lim, Math.max(0, (toLine - .6)*.9)); }
    c.v += clamp(lim - c.v, -7*dt, 2.4*dt); c.s += c.v*dt;
    const y = TOWN.groundAt(_a.x, _a.z, 3); c.y += (y - c.y)*(1 - Math.exp(-dt*12)); const ty = Math.atan2(fx, fz); let d = ty - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d*(1 - Math.exp(-dt*6));
    const far = Math.hypot(_a.x - cp.x, _a.z - cp.z) > 420; c.g.visible = !far; if (far) continue;
    c.g.position.set(_a.x, c.y, _a.z); c.g.rotation.y = c.yaw; const n = TOWN.U.uNight.value; c.g.userData.hm.color.copy(lin("#fff2d8")).multiplyScalar(.3 + n*3); c.g.userData.tm.color.copy(lin("#ff3a2a")).multiplyScalar(.25 + n*1.6 + (c.v < lim - .5 || lim < 1 ? 1.6 : 0)); }
}

/* ---------- the crowd: townspeople on the pavements, platforms and the square; only the near ones move ---------- */
const CROWD = [], TEMPL = {}; let ADJ = null;
function buildCrowd(n){ for (const k of ["suit", "halcyonA", "worker", "varsity", "elder", "halcyonB", "apron", "striped", "laundry"]){ try { const r = CAST.crowd(k); hideProps(r); TEMPL[k] = r; } catch (e) {} }
  const MIX = ["suit", "varsity", "worker", "striped", "elder", "laundry", "suit", "halcyonB", "varsity", "apron", "elder", "halcyonA", "worker", "striped"], keys = MIX.filter(k => TEMPL[k]); if (!keys.length) return;
  // join path ends so walkers can carry on round corners
  ADJ = new Map(); const key = v => Math.round(v.x/2) + "," + Math.round(v.z/2); TOWN.npcPaths.forEach((s, i) => { for (const e of [s.a, s.b]){ const k = key(e); if (!ADJ.has(k)) ADJ.set(k, []); ADJ.get(k).push(i); } });
  for (let i = 0; i < n; i++){ const t = TEMPL[keys[i % keys.length]], r = cloneRig(t); r.group.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
    const sc = .93 + ((i*37) % 11)/100; r.group.scale.setScalar(sc); scene.add(r.group);
    const c = { rig: r, p: new V3(), y: 0, yaw: 0, seg: 0, k: 0, dir: 1, sp: 1.05 + ((i*13) % 7)/14, side: (((i*29) % 9) - 4)*.32, ta: i*.7, vis: true, stand: i % 6 === 0 ? ["talk", "phone", "read", "look"][i % 4] : null, standT: 0 };
    spawnWalker(c, true); CROWD.push(c); }
  // the cast live here too: each one walks the town on their own, and you keep running into them
  CAST_IN_TOWN.forEach((id, i) => { const def = PEOPLE.find(q => q.id === id); if (!def) return; let r; try { r = def.make(); } catch (e) { return; } hideProps(r);
    r.group.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } }); scene.add(r.group);
    const c = { rig: r, castId: id, name: def.name.split(" ")[0] === "Director" ? "Sugi" : def.name.split(" ")[0], p: new V3(), y: 0, yaw: 0, seg: 0, k: 0, dir: 1, sp: 1.15 + i*.05, side: (i - 2)*.4, ta: i*1.3, vis: true, stand: id === "sugi" ? "phone" : id === "nia" ? "look" : null, standT: 0 };
    spawnWalker(c, true); CROWD.push(c); });
  // people who stay at their post: station staff, the shop clerk, and everyone waiting on the platforms
  for (const st of (TOWN.staff || [])){ const t = TEMPL[st.kind]; if (!t) continue; const r = cloneRig(t); r.group.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } }); scene.add(r.group);
    STAFF.push({ rig: r, x: st.x, z: st.z, ry: st.ry, y: TOWN.groundAt(st.x, st.z, 3), ta: st.x*.37, act0: st.act || "idle", act: st.act || "idle", talk: !!st.talk, role: st.role }); } }
const STAFF = [];
// people waiting on a platform: when their train stands at the station they walk to the nearest door and step aboard; new ones turn up once it has gone
function boardStep(s, dt, cp){ if (!TRAINS.length) return false; if (!s.T){ s.T = TRAINS.reduce((a, b) => Math.abs(b.tz - s.z) < Math.abs(a.tz - s.z) ? b : a); s.x0 = s.x; s.z0 = s.z; s.st = "wait"; s.bt = 0; }
  const T = s.T, stopped = T.v === 0 && Math.abs(T.x) < 100;
  if (s.st === "wait"){ if (!stopped){ s.bt = 0; return false; } s.bt += dt; if (s.bt < 2.5 + (Math.abs(s.x0*7.3) % 6)) return false;
    let bx = 0, bd = 1e9; for (let i = 0; i < 4; i++){ const cx = T.x - i*20.6*T.dir; for (const o of [-5.8, 5.8]){ const dx = Math.abs(cx + o - s.x); if (dx < bd){ bd = dx; bx = cx + o; } } }
    s.tx = bx + ((s.x0*13) % 1 - .5)*.5; s.tz = T.tz + Math.sign(s.z0 - T.tz)*1.45; s.st = "board"; }
  if (s.st === "board"){ if (!stopped && T.v > 1.5){ s.st = "gone"; s.rig.group.visible = false; return true; }
    const dx = s.tx - s.x, dz = s.tz - s.z, L = Math.hypot(dx, dz); if (L < .25){ s.st = "gone"; s.rig.group.visible = false; return true; }
    const sp = Math.min(1.3, L*2), k = sp*dt/Math.max(L, 1e-3); s.x += dx*k; s.z += dz*k; s.ta += dt*sp/1.45;
    const want = Math.atan2(dx, dz); let dd = Math.atan2(Math.sin(want - s.yaw0), Math.cos(want - s.yaw0)); s.yaw0 += dd*(1 - Math.exp(-dt*6));
    s.rig.group.visible = Math.hypot(s.x - cp.x, s.z - cp.z) < 120; placeRig(s.rig, s.x, s.y, s.z, s.yaw0); if (s.rig.group.visible) VIEW.want(s.rig, "walk", s.ta, dt); return true; }
  if (s.st === "gone"){ s.rig.group.visible = false; if (Math.abs(T.x) > 300 && Math.hypot(s.x0 - cp.x, s.z0 - cp.z) > 25){ s.x = s.x0; s.z = s.z0; s.yaw0 = s.ry; s.st = "wait"; s.bt = 0; return false; } return true; }
  return false; }
function staffStep(dt){ const cp = cam.position; for (const s of STAFF){ if (s.role === "waiting" && s.yaw0 !== undefined && boardStep(s, dt, cp)) continue;
  const d = Math.hypot(s.x - cp.x, s.z - cp.z); s.rig.group.visible = d < 120; if (!s.rig.group.visible) continue;
  s.ta += dt; const near = s.talk && Math.hypot(s.x - PL.p.x, s.z - PL.p.z) < 3.2 && !PL.inCar; s.act = near ? "talk" : s.act0; let want = s.ry; if (near) want = Math.atan2(PL.p.x - s.x, PL.p.z - s.z);
  let dd = want - s.yaw0; if (s.yaw0 === undefined){ s.yaw0 = s.ry; dd = 0; } dd = Math.atan2(Math.sin(dd), Math.cos(dd)); s.yaw0 += dd*(1 - Math.exp(-dt*3));
  placeRig(s.rig, s.x, s.y, s.z, s.yaw0); VIEW.want(s.rig, s.act, s.ta, dt); } }
/* ---------- people out of view (speed pass): anyone whose body and shadow can't reach the screen is neither drawn, shadowed nor posed.
   The steps above only queue a pose; VIEW.flush() runs after the camera has moved, so nobody turns into view a frame late. ---------- */
const VIEW = (() => { const Q = [], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(), _p = new V3(); let n = 0;
  const V = { on: true, drawn: 0, skipped: 0,
    want(rig, act, ta, dt){ let q = Q[n]; if (!q) q = Q[n] = {}; q.rig = rig; q.act = act; q.ta = ta; q.dt = dt; n++; },
    flush(){ cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
      const L = sunDir.y > .02 ? sunDir : moonDir, hl = Math.max(1e-4, Math.hypot(L.x, L.z)), hx = L.x/hl, hz = L.z/hl, reach = Math.min(25, 1.9/Math.max(Math.abs(L.y)/hl, .076));
      V.drawn = V.skipped = 0;
      for (let i = 0; i < n; i++){ const q = Q[i], g = q.rig.group;
        // the body, and the strip of ground its shadow falls on, away from the light
        _p.set(g.position.x - hx*reach*.5, g.position.y + .9, g.position.z - hz*reach*.5); sph.set(_p, 1.4 + reach*.5);
        const inView = !V.on || fr.intersectsSphere(sph);
        g.visible = inView; if (!inView){ V.skipped++; continue; }
        V.drawn++; if (q.act) driveRig(q.rig, q.act, q.ta, q.dt); }
      n = 0; } };
  return V; })();
const CAST_IN_TOWN = ["kagari", "mina", "kade", "nia", "sugi"];
function spawnWalker(c, anywhere){ const P = TOWN.npcPaths, cx = PL.inCar ? CAR.p.x : PL.p.x, cz = PL.inCar ? CAR.p.z : PL.p.z;
  for (let tries = 0; tries < 40; tries++){ const i = Math.floor(Math.random()*P.length), s = P[i], m = s.a.clone().lerp(s.b, Math.random()), d = Math.hypot(m.x - cx, m.z - cz);
    if (anywhere ? d < 160 : (d > 45 && d < 120)){ c.seg = i; c.k = s.a.distanceTo(m)/Math.max(.01, s.a.distanceTo(s.b)); c.dir = Math.random() < .5 ? 1 : -1; c.y = TOWN.groundAt(m.x, m.z, s.a.y + .5); return; } }
  c.seg = Math.floor(Math.random()*P.length); c.k = .5; }
function crowdStep(dt){ staffStep(dt); const P = TOWN.npcPaths; if (!ADJ) return; const cp = cam.position, key = v => Math.round(v.x/2) + "," + Math.round(v.z/2);
  for (const c of CROWD){ const s = P[c.seg], L = Math.max(.5, s.a.distanceTo(s.b)), fx = (s.b.x - s.a.x)/L*c.dir, fz = (s.b.z - s.a.z)/L*c.dir;
    const d = Math.hypot(c.p.x - cp.x, c.p.z - cp.z); if (d > 190){ spawnWalker(c, false); }
    let sp = c.stand && c.standT > 0 ? 0 : c.sp;
    if (c.stand){ c.standT -= dt; if (c.standT < -18 - (c.sp*10)) c.standT = 6 + (c.sp*9) % 9; }
    // step round the player
    const px = PL.inCar ? CAR.p.x : PL.p.x, pz = PL.inCar ? CAR.p.z : PL.p.z, rx = px - c.p.x, rz = pz - c.p.z, ah = rx*fx + rz*fz, sd = rx*fz - rz*fx;
    let dodge = 0; if (ah > 0 && ah < 3 && Math.abs(sd) < 1.1) dodge = sd > 0 ? -1 : 1;
    c.side = clamp(c.side + dodge*dt*1.6, -1.6, 1.6);
    c.k += sp*dt/L*c.dir; if (c.k > 1 || c.k < 0){ const end = c.k > 1 ? s.b : s.a, list = (ADJ.get(key(end)) || []).filter(j => j !== c.seg); c.k = clamp(c.k, 0, 1);
      if (list.length && Math.random() < .85){ const j = list[Math.floor(Math.random()*list.length)], q = P[j]; c.seg = j; const atA = q.a.distanceTo(end) < q.b.distanceTo(end); c.dir = atA ? 1 : -1; c.k = atA ? 0 : 1; } else c.dir *= -1; }
    const s2 = P[c.seg], L2 = Math.max(.5, s2.a.distanceTo(s2.b)), gx = (s2.b.x - s2.a.x)/L2*c.dir, gz = (s2.b.z - s2.a.z)/L2*c.dir;
    const x = s2.a.x + (s2.b.x - s2.a.x)*c.k + gz*c.side, z = s2.a.z + (s2.b.z - s2.a.z)*c.k - gx*c.side; c.p.set(x, 0, z);
    const vis = d < 150 && c.castId !== PL.id; c.vis = vis; c.rig.group.visible = vis; if (!vis) continue;
    const gy = TOWN.groundAt(x, z, c.y + .5); c.y += (gy - c.y)*(1 - Math.exp(-dt*12));
    const ty = Math.atan2(sp ? gx : (px - x), sp ? gz : (pz - z)); let dy = ty - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.yaw += dy*(1 - Math.exp(-dt*(sp ? 6 : 1.5)));
    placeRig(c.rig, x, c.y, z, c.yaw);
    if (d < 70 || (c.lastA ?? 0) > .12){ const act = sp ? "walk" : c.stand; c.ta += sp ? dt*sp/1.45 : dt; VIEW.want(c.rig, act, c.ta, d < 70 ? dt : dt*3); c.lastA = 0; } else { c.lastA = (c.lastA || 0) + dt; VIEW.want(c.rig, null); } }
}

/* ---------- the trains: four cars each, two lines, a stop at the station, gone into the tunnels ---------- */
const TRAINS = [];
function buildTrains(){ const R = TOWN.RAIL;
  for (const [tz, dir, off] of [[R.z1, 1, 0], [R.z2, -1, 74]]){ const g = new THREE.Group(), cars = [];
    for (let i = 0; i < 4; i++){ const lead = i === 0, tail = i === 3, t = VEH.train({ cab: lead || tail }); const cg = t.group; cg.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
      cg.rotation.y = (tail ? -1 : 1)*PI/2*dir; cg.position.x = -i*20.6*dir; g.add(cg); cars.push(t); }
    g.position.set(-700*dir, .05, tz); scene.add(g); TRAINS.push({ g, cars, tz, dir, off, x: -700*dir, v: 0, len: 4*20.6 }); } }
const TRAIN_D = Math.max(700, ...TOWN.PORTALS.map(Math.abs)) + 60; // starts in the dark of the tunnel, whatever size the town is
function trainX(t, dir){ // the schedule: in from the tunnel, slow into the station, wait, away again; 150 s round
  const D = TRAIN_D, cyc = 150 + (D - 700)*2/16, ph = ((t % cyc) + cyc) % cyc, vc = 16, dDec = 80, tC1 = (D - dDec)/vc, tDec = 2*dDec/vc, tDw = 32, a = 1.0, tAcc = vc/a, dAcc = vc*vc/(2*a), tC2 = (D - dAcc)/vc;
  const lead = 20.6*1.5; let x, v; // the train stops with its middle at the station
  if (ph < tC1){ x = -D + vc*ph; v = vc; }
  else if (ph < tC1 + tDec){ const q = ph - tC1, dd = vc*q - vc*q*q/(2*tDec); x = -D + (D - dDec) + dd; v = vc*(1 - q/tDec); }
  else if (ph < tC1 + tDec + tDw){ x = 0; v = 0; }
  else if (ph < tC1 + tDec + tDw + tAcc){ const q = ph - tC1 - tDec - tDw; x = .5*a*q*q; v = a*q; }
  else if (ph < tC1 + tDec + tDw + tAcc + tC2){ const q = ph - tC1 - tDec - tDw - tAcc; x = dAcc + vc*q; v = vc; }
  else { x = 760; v = 0; }
  return { x: (x + lead)*dir, v }; }
function trainStep(t, dt){ trainBoxes.length = 0;
  for (const T of TRAINS){ const s = trainX(t + T.off, T.dir); T.x = s.x; T.v = s.v; T.g.position.x = T.x; const tail = T.x - T.dir*(T.len - 10.3), head = T.x + T.dir*10.3;
    const x0 = Math.min(tail, head), x1 = Math.max(tail, head); T.x0 = x0; T.x1 = x1; T.g.visible = x1 > TOWN.PORTALS[0] - 20 && x0 < TOWN.PORTALS[1] + 20;
    if (T.g.visible){ trainBoxes.push({ x0, x1, z0: T.tz - 1.5, z1: T.tz + 1.5 }); const n = TOWN.U.uNight.value; for (const c of T.cars) c.setState(G.riftK > .5 ? "rift" : "normal"); } } }

/* ---------- the crossings: lamps blink in turn, the barriers come down when a train is near ---------- */
const XING = [];
function buildXings(){ const stripe = TK.canvas(256, 16, (x, w, h) => { for (let i = 0; i < 8; i++){ x.fillStyle = i % 2 ? "#1a1a1a" : "#f2c230"; x.beginPath(); x.moveTo(i*32, 0); x.lineTo(i*32 + 32, 0); x.lineTo(i*32 + 24, h); x.lineTo(i*32 - 8, h); x.fill(); } });
  stripe.encoding = THREE.sRGBEncoding; const armM = new THREE.MeshStandardMaterial({ map: stripe, roughness: .6 }), glowT = FX.glowTex();
  const byX = new Map();
  for (const X of TOWN.xings){ const piv = new THREE.Group(); piv.position.copy(X.pivot); const arm = new THREE.Mesh(new THREE.BoxGeometry(X.len, .07, .07), armM); arm.position.x = X.len/2*X.dir; arm.castShadow = true; piv.add(arm);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .02), new THREE.MeshBasicMaterial({ color: lin("#ff2a1a"), toneMapped: false })); tip.position.set((X.len - .2)*X.dir, 0, .05); piv.add(tip); scene.add(piv);
    const lamps = X.lamps.map(p => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: lin("#ff2a10"), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })); s.position.copy(p); s.scale.setScalar(.9); scene.add(s);
      const d = new THREE.Mesh(new THREE.CircleGeometry(.17, 16), new THREE.MeshBasicMaterial({ color: lin("#ff2a10"), toneMapped: false })); d.position.copy(p); d.rotation.y = X.ry; d.position.x += Math.sin(X.ry)*.005; d.position.z += Math.cos(X.ry)*.005; scene.add(d); return { s, d }; });
    let G0 = byX.get(X.x); if (!G0){ G0 = { x: X.x, down: 0, arms: [], lamps: [], light: null }; byX.set(X.x, G0); XING.push(G0); } G0.arms.push({ piv, dir: X.dir }); G0.lamps.push(...lamps); }
  for (const G0 of XING){ const l = new THREE.PointLight(0xff3018, 0, 16, 2); l.position.set(G0.x, 3.4, (TOWN.RAIL.cor0 + TOWN.RAIL.cor1)/2); scene.add(l); G0.light = l; } }
function xingStep(t, dt){ for (const X of XING){ let want = 0;
    for (const T of TRAINS){ if (!T.g.visible) continue; const gap = X.x < T.x0 ? T.x0 - X.x : X.x > T.x1 ? X.x - T.x1 : 0; const coming = (T.dir > 0 ? T.x1 < X.x + 1 : T.x0 > X.x - 1);
      if (gap < 4 || (coming && gap < 150 && (T.v > .5 || gap < 60))) want = 1; }
    X.want = want; X.down += ((want ? 1 : 0) - X.down)*(1 - Math.exp(-dt*(want ? .9 : 1.2)));
    const blink = (want || X.down > .05); for (let i = 0; i < X.lamps.length; i++){ const on = blink && (Math.floor(t*1.9) + i) % 2 === 0; X.lamps[i].s.visible = on; X.lamps[i].d.material.color.copy(lin(on ? "#ff3a1a" : "#3a0a06")).multiplyScalar(on ? 3 : 1); }
    X.light.intensity = blink ? (Math.floor(t*1.9) % 2 ? .4 : 1.6)*(.4 + TOWN.U.uNight.value) : 0;
    for (const A of X.arms) A.piv.rotation.z = A.dir*(1 - X.down)*1.5; } }

/* ---------- weather: rain streaks round the camera, splashes, and the rift's violet ash ---------- */
const RAIN = (() => { const N = 7000, P = new Float32Array(N*6), V = new Float32Array(N); for (let i = 0; i < N; i++){ V[i] = 14 + Math.random()*6; const x = (Math.random() - .5)*60, y = Math.random()*30, z = (Math.random() - .5)*60; P.set([x, y, z, x + .05, y + .55, z + .02], i*6); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); const m = new THREE.LineBasicMaterial({ color: 0xb8c8d8, transparent: true, opacity: .32, depthWrite: false, fog: true });
  const mesh = new THREE.LineSegments(g, m); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  return { step(dt){ const on = G.wetK > .05; mesh.visible = on; if (!on) return; m.opacity = .3*G.wetK*(1 - TOWN.U.uNight.value*.35); mesh.position.set(cam.position.x, cam.position.y - 12, cam.position.z);
      for (let i = 0; i < N; i++){ const k = i*6, dy = V[i]*dt; P[k + 1] -= dy; P[k + 4] -= dy; if (P[k + 1] < 0){ const x = (Math.random() - .5)*60, z = (Math.random() - .5)*60; P[k] = x; P[k + 2] = z; P[k + 3] = x + .05; P[k + 5] = z + .02; P[k + 1] = 30; P[k + 4] = 30.55; } }
      g.attributes.position.needsUpdate = true; } }; })();
const ASH = (() => { const N = 1600, P = new Float32Array(N*3); for (let i = 0; i < N; i++) P.set([(Math.random() - .5)*80, Math.random()*30, (Math.random() - .5)*80], i*3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); const m = new THREE.PointsMaterial({ size: .09, color: lin("#c08aff"), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  return { step(dt){ pts.visible = G.riftK > .05; if (!pts.visible) return; m.opacity = G.riftK*.9; pts.position.set(cam.position.x, cam.position.y - 8, cam.position.z);
      for (let i = 0; i < N; i++){ P[i*3 + 1] += dt*(.4 + (i % 7)*.1); P[i*3] += Math.sin(G.t*.5 + i)*dt*.2; if (P[i*3 + 1] > 30) P[i*3 + 1] = 0; } g.attributes.position.needsUpdate = true; } }; })();

/* ---------- grass: tufts that grow round you wherever the ground is grass, bending in the wind ---------- */
const GRASS = (() => { const N = 14000, blades = [], p = [], c = [];
  for (let b = 0; b < 7; b++){ const a = b/7*PI + Math.random()*.4, h = .22 + Math.random()*.2, w = .035, lx = Math.cos(a)*.08, lz = Math.sin(a)*.08, tx = Math.cos(a + 1.1)*.07, tz = Math.sin(a + 1.1)*.07;
    p.push(lx - Math.sin(a)*w, 0, lz + Math.cos(a)*w, lx + Math.sin(a)*w, 0, lz - Math.cos(a)*w, lx + tx, h, lz + tz); for (let k = 0; k < 3; k++) c.push(k === 2 ? 1 : 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aTip", new THREE.Float32BufferAttribute(c, 1)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide }); const U = { uT: { value: 0 }, uWind: { value: .6 } };
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.uniforms.uWind = U.uWind; sh.vertexShader = "attribute float aTip; uniform float uT; uniform float uWind; varying float vTip;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vTip = aTip; vec3 ip = vec3(instanceMatrix[3]); float w = sin(uT*1.7 + ip.x*.35 + ip.z*.21)*.5 + sin(uT*3.1 + ip.x*.9)*.2; transformed.x += aTip*w*.09*uWind; transformed.z += aTip*w*.05*uWind;`);
    sh.fragmentShader = "varying float vTip;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= mix(.45, 1.15, vTip);"); };
  const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; im.receiveShadow = true; im.count = 0; scene.add(im);
  const at = new V3(1e9, 0, 1e9), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), C = TOWN.C;
  const h = (x, z) => { const s = Math.sin(x*127.1 + z*311.7)*43758.5453; return s - Math.floor(s); };
  function grow(cx, cz){ let i = 0; const R = G.quality === "low" ? 26 : 40, step = G.quality === "low" ? 1.05 : .78;
    for (let x = Math.floor((cx - R)/step)*step; x < cx + R && i < N; x += step) for (let z = Math.floor((cz - R)/step)*step; z < cz + R && i < N; z += step){
      const jx = x + (h(x, z) - .5)*step, jz = z + (h(z, x) - .5)*step; if ((jx - cx)**2 + (jz - cz)**2 > R*R) continue; const cl = TOWN.cell(jx, jz); if (!(cl === C.GREEN || cl === C.OUT)) continue;
      if (TOWN.water.some(w => jx > w.x0 - .5 && jx < w.x1 + .5 && jz > w.z0 - .5 && jz < w.z1 + .5)) continue;
      const y = TOWN.groundAt(jx, jz, 400); if (Math.abs(y - TOWN.terrain(jx, jz)) > .3 && cl === C.OUT) continue; const s = .7 + h(jx*3, jz)*.9;
      e.set(0, h(jz, jx*2)*6.28, 0); q.setFromEuler(e); M.compose(_a.set(jx, y - .02, jz), q, _b.set(s, s*(.8 + h(jx, jz*5)*.7), s)); im.setMatrixAt(i, M);
      col.setHSL(.2 + h(jx*2, jz*2)*.06, .35 + h(jx, jz*3)*.2, .26 + h(jz*4, jx)*.12); im.setColorAt(i, col); i++; }
    im.count = i; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; at.set(cx, 0, cz); }
  return { step(t){ U.uT.value = t; U.uWind.value = .6 + G.wetK*.8; const p = PL.inCar ? CAR.p : PL.p; if (Math.hypot(p.x - at.x, p.z - at.z) > 12) grow(p.x, p.z);
      const tone = 1 - TOWN.U.uNight.value*.6; m.color.setRGB(tone, tone, tone); }, reset(){ at.set(1e9, 0, 1e9); } }; })();

/* ---------- small life: smoke from the bathhouse chimney, the station clock telling the real hour ---------- */
let SMOKE = { step(){} }; const makeSmoke = () => { const list = [], tex = FX.glowTex(); for (const c of TOWN.chimneys || []) for (let i = 0; i < 18; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xb8b4ae, transparent: true, depthWrite: false, opacity: 0, fog: true })); s.userData = { c, ph: i/18 }; scene.add(s); list.push(s); }
  return { step(t){ for (const s of list){ const k = (t*.05 + s.userData.ph) % 1, c = s.userData.c; s.position.set(c.x + k*6 + Math.sin(t*.3 + s.userData.ph*9)*.6, c.y + k*14, c.z + k*2); s.scale.setScalar(1.2 + k*7); s.material.opacity = Math.sin(k*PI)*.35*(1 - G.wetK*.5); s.material.color.setScalar(.7 - TOWN.U.uNight.value*.5); } } }; };
let CLOCK = { step(){} }; const makeClock = () => { if (!TOWN.clock) return { step(){} }; const g = new THREE.Group(); g.position.copy(TOWN.clock.pos); g.rotation.y = TOWN.clock.ry; scene.add(g); const m = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .5 });
  const hh = new THREE.Group(), mm = new THREE.Group(); for (const [grp, L, W] of [[hh, .17, .028], [mm, .25, .018]]){ const b = new THREE.Mesh(new THREE.BoxGeometry(W, L, .01), m); b.position.y = L/2 - .03; grp.add(b); grp.position.z = .045; g.add(grp); }
  return { step(){ const h = G.clock; hh.rotation.z = -(h % 12)/12*PI*2; mm.rotation.z = -(h % 1)*PI*2; } }; };

/* ---------- town lamps: the nearest ones become real lights; the rest glow on their own ---------- */
function lampStep(){ const n = TOWN.U.uNight.value, cp = PL.inCar ? CAR.p : PL.p; if (n < .05){ for (const l of nearLamps) l.intensity = 0; return; }
  const near = TOWN.lamps.map(L => [L, (L.x.x - cp.x)**2 + (L.x.z - cp.z)**2]).sort((a, b) => a[1] - b[1]).slice(0, nearLamps.length);
  near.forEach(([L], i) => { const l = nearLamps[i]; l.position.copy(L.x); l.position.y -= .25; l.color.set(L.col); l.distance = L.r*1.7; l.intensity = n*1.5; }); }
let TILES = null;
function tileStep(){ if (!TILES || !TILES.length){ TILES = []; scene.traverse(o => { if (o.userData && o.userData.tile) TILES.push(o); }); } const cp = cam.position, far = G.quality === "low" ? 560 : 900;
  for (const g of TILES){ const t = g.userData.tile; g.visible = Math.hypot(t.x - cp.x, t.z - cp.z) < far; } }
function forestStep(){ const cp = cam.position; for (const im of FOREST){ const c = im.userData.chunk, d = Math.hypot(c.x - cp.x, c.z - cp.z); im.visible = d < (c.lod ? 3400 : (G.quality === "low" ? 500 : 900)); im.castShadow = !c.lod && d < 260 && G.quality !== "low"; } }
const FOREST = [];

/* ---------- shadows (Version 6 speed pass): the town's shadow is drawn once and kept. Each frame only the people, cars, trains and
   barriers are drawn into it, after the patches they covered last frame are put back from the kept copy. The town's shadow is drawn
   again when the sun has turned a hair (0.09 degrees, too small to see a step, so a running clock stays smooth), when you have gone
   12 m, or when the hour, weather or detail changes. Needs WebGL2 or EXT_frag_depth, else shadows work as before. ---------- */
const SHADOW = (() => {
  const S = { on: false, dirty: true, dir: new V3(0, 1, 0), at: new V3(1e9, 0, 0), rects: [], town: null, rt: null, captures: 0, dynMeshes: 0, quads: 0 };
  S.ok = !!(renderer.capabilities.isWebGL2 || (renderer.extensions && renderer.extensions.get("EXT_frag_depth")));
  const qv = "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const restoreM = new THREE.ShaderMaterial({ uniforms: { tS: { value: null }, uSize: { value: new THREE.Vector2(1, 1) } }, vertexShader: qv,
    fragmentShader: "#include <packing>\nuniform sampler2D tS; uniform vec2 uSize;\nvoid main(){ vec4 c = texture2D(tS, gl_FragCoord.xy/uSize); gl_FragColor = c; gl_FragDepthEXT = unpackRGBAToDepth(c); }",
    depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, blending: THREE.NoBlending, toneMapped: false });
  restoreM.extensions = { fragDepth: true };
  const copyM = new THREE.ShaderMaterial({ uniforms: { tS: { value: null }, uSize: { value: new THREE.Vector2(1, 1) } }, vertexShader: qv,
    fragmentShader: "uniform sampler2D tS; uniform vec2 uSize;\nvoid main(){ gl_FragColor = texture2D(tS, gl_FragCoord.xy/uSize); }", depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const QN = 700, qPos = new Float32Array(QN*18), qGeo = new THREE.BufferGeometry(); qGeo.setAttribute("position", new THREE.BufferAttribute(qPos, 3));
  const qMesh = new THREE.Mesh(qGeo, restoreM), qScene = new THREE.Scene(), qCam = new THREE.Camera(); qMesh.frustumCulled = false; qScene.add(qMesh);
  const fGeo = new THREE.BufferGeometry(); fGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  const fMesh = new THREE.Mesh(fGeo, copyM), fScene = new THREE.Scene(); fMesh.frustumCulled = false; fScene.add(fMesh);
  const _s = new THREE.Sphere(), _vp = new THREE.Matrix4(), _c = new V3(), noop = () => {};
  const quadsTo = (target, scn) => { const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(target); renderer.render(scn, qCam); renderer.autoClear = ac; };
  // where in the shadow map the moving things drew this frame (pixel boxes, padded)
  function gather(){ const out = [], size = sun.shadow.mapSize.x, half = (SC.right - SC.left)/2, k = size/2/half; _vp.multiplyMatrices(SC.projectionMatrix, SC.matrixWorldInverse); let n = 0;
    const box = (o) => { const gg = o.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); _s.copy(gg.boundingSphere).applyMatrix4(o.matrixWorld); n++;
      const r = (_s.radius*(o.isSkinnedMesh ? 1.6 : 1.05) + .35)*k + 3; _c.copy(_s.center).applyMatrix4(_vp); const x = (_c.x + 1)/2*size, y = (_c.y + 1)/2*size;
      return [x - r, y - r, x + r, y + r]; };
    for (const root of scene.children){ if (root === S.town || !root.visible) continue; const list = [];
      root.traverseVisible(o => { if (o.isMesh && o.castShadow && o.geometry && !o.isInstancedMesh) list.push(box(o)); }); if (!list.length) continue;
      let u = [1e9, 1e9, -1e9, -1e9]; for (const b of list){ u[0] = Math.min(u[0], b[0]); u[1] = Math.min(u[1], b[1]); u[2] = Math.max(u[2], b[2]); u[3] = Math.max(u[3], b[3]); }
      for (const b of ((u[2] - u[0])*(u[3] - u[1]) > 220*220 ? list : [u])) if (b[2] > 0 && b[3] > 0 && b[0] < size && b[1] < size) out.push([Math.max(0, b[0]), Math.max(0, b[1]), Math.min(size, b[2]), Math.min(size, b[3])]); }
    S.dynMeshes = n; return out; }
  function restore(){ const rs = S.rects, size = sun.shadow.mapSize.x; if (!rs.length) return; let n = 0;
    if (rs.length > QN){ qPos.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]); n = 1; }
    else for (const b of rs){ const x0 = b[0]/size*2 - 1, y0 = b[1]/size*2 - 1, x1 = b[2]/size*2 - 1, y1 = b[3]/size*2 - 1;
      qPos.set([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0], n*18); n++; }
    qGeo.attributes.position.needsUpdate = true; qGeo.setDrawRange(0, n*6); restoreM.uniforms.tS.value = S.rt.texture; restoreM.uniforms.uSize.value.set(size, size);
    quadsTo(sun.shadow.map, qScene); S.quads = n; }
  function drawMoving(){ const sm = renderer.shadowMap, cl = renderer.clear; S.town.visible = false; renderer.clear = noop; sm.needsUpdate = true;
    try { sm.render([sun], scene, cam); } finally { renderer.clear = cl; S.town.visible = true; } }
  function capture(L, f){ const size = sun.shadow.mapSize.x, tx = 180/size, sm = renderer.shadowMap; S.captures++;
    sunSnap.set(Math.round(f.x/tx)*tx, f.y, Math.round(f.z/tx)*tx); sun.position.copy(sunSnap).addScaledVector(L, 400); sun.target.position.copy(sunSnap); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
    S.at.copy(f); S.dir.copy(L); S.dirty = false;
    const hid = []; for (const c of scene.children) if (c !== S.town && c.visible){ c.visible = false; hid.push(c); }
    sm.needsUpdate = true; try { sm.render([sun], scene, cam); } finally { for (const c of hid) c.visible = true; }
    if (!S.rt || S.rt.width !== size){ if (S.rt) S.rt.dispose(); S.rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }); }
    copyM.uniforms.tS.value = sun.shadow.map.texture; copyM.uniforms.uSize.value.set(size, size); quadsTo(S.rt, fScene); S.rects = []; }
  S.init = () => { S.town = scene.getObjectByName("town"); if (!S.ok || !S.town) return; renderer.shadowMap.autoUpdate = false; S.on = true; S.dirty = true; };
  S.update = () => { if (!S.on) return; const L = sunDir.y > .02 ? sunDir : moonDir, f = CAMR.tgt.lengthSq() ? CAMR.tgt : cam.position, size = sun.shadow.mapSize.x;
    scene.updateMatrixWorld();
    try {
      if (S.dirty || !sun.shadow.map || !S.rt || S.rt.width !== size || Math.hypot(f.x - S.at.x, f.z - S.at.z) > 12 || L.dot(S.dir) < .9999989) capture(L, f); else restore();
      drawMoving(); S.rects = gather(); renderer.setRenderTarget(null);
    } catch (e) { console.warn("shadow cache off:", e); S.on = false; renderer.shadowMap.autoUpdate = true; } };
  return S; })();

/* ---------- post (Version 6): MSAA or FXAA, bloom, the lens (halation, shafts, wet streaks, drops, rain sheet), the grade ---------- */
const POST = (() => { const P = TK.post(renderer, scene, cam, { quality: G.quality }); P.scene = scene; return P; })();
const _sunScr = new V3(), _sheet = new THREE.Color();
function postStep(dt){ const night = TOWN.U.uNight.value, wet = G.wetK, rift = G.riftK, hi = G.quality !== "low";
  if (POST.bloom){ POST.bloom.strength = .32 + night*.45 + rift*.3 + wet*.08; POST.bloom.radius = .55 + wet*.15; }
  const cine = G.cam === "low" || G.cam === "drone" || G.cam === "still";
  if (POST.lens){ const L = POST.lens.uniforms; L.uTime.value = G.t; TK.sunOnScreen(cam, sunDir, _sunScr); L.uSun.value.copy(_sunScr); L.uSunCol.value.copy(SKY.U.uSunCol.value);
    L.uShaft.value = hi ? sm(-.02, .08, sunDir.y)*(.35 + .65*sm(.5, .12, sunDir.y))*(1 - wet*.8)*(1 - rift) : 0;
    L.uHal.value = .3 + night*.5 + rift*.4; L.uCA.value = cine ? 1.0 : .55; L.uWet.value = wet*(.45 + night*.55);
    L.uStreak.value = (night*.55 + rift*.25)*(cine ? 1 : .6); L.uDrops.value += ((cine && G.mode === "play" ? wet : 0) - L.uDrops.value)*(1 - Math.exp(-dt*1.5));
    L.uSheet.value = wet*(1 - rift*.5); _sheet.copy(scene.fog.color).multiplyScalar(1.6).addScalar(.06); L.uSheetCol.value.copy(_sheet); }
  if (POST.grade){ const R = POST.grade.uniforms, gold = sm(15.5, 17.6, G.clock)*sm(19.6, 18.4, G.clock); R.uTime.value = G.t; R.uGrain.value = .026 + night*.012; R.uVig.value = .3 + (cine ? .08 : 0);
    R.uCon.value = .22 - wet*.08; R.uSat.value = 1.04 + gold*.06 - wet*.16 - night*.05;
    R.uShadowT.value.set(-.008 - night*.006, .002, .016 + night*.012 + wet*.008); R.uHighT.value.set(.012 + gold*.022, .006 + gold*.006, -.008 - gold*.014);
    R.uBox.value += ((cine ? 1 : 0) - R.uBox.value)*(1 - Math.exp(-dt*3)); }
  if (G.frameN === 30 || G.frameN === 240){ const bad = TK.checkPrograms(renderer, POST, scene); if (bad.length) console.warn("switched off after a shader failed on this device:", bad.join(", ")); }
  // a phone that can't keep up drops to Lighter once, and says so
  if (G.mode === "play" && hi && !G.autoDropped){ G.fpsAcc = (G.fpsAcc || 0) + dt; G.fpsN = (G.fpsN || 0) + 1;
    if (G.fpsAcc > 6){ const fps = G.fpsN/G.fpsAcc; G.fpsAcc = 0; G.fpsN = 0; if (fps < 24){ G.autoDropped = true; setQuality("low"); G.noteTxt = "Switched to Lighter so it runs smoothly"; G.noteUntil = G.t + 5; } } } }

/* ---------- light in the air (Version 6): a soft cone under every street lamp at night, thicker in rain ---------- */
const CONES = (() => { const U = { uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 } }; let mesh = null;
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aCol; attribute float aH; varying vec3 vC; varying float vH; varying vec3 vW; varying vec3 vN;
      void main(){ vC = aCol; vH = aH; vec4 wp = modelMatrix*vec4(position, 1.); vW = wp.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform float uNight, uWet, uTime; varying vec3 vC; varying float vH; varying vec3 vW; varying vec3 vN;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
      void main(){ vec3 V = normalize(cameraPosition - vW); float side = pow(abs(dot(normalize(vN), V)), 1.6);
        float d = length(cameraPosition - vW); float far = 1. - smoothstep(60., 160., d); float near = smoothstep(.5, 3., d);
        float fall = pow(vH, 1.4); // bright at the lamp, fading to the ground
        float rain = 1.; if (uWet > 0.){ vec2 q = vec2(atan(vW.z, vW.x)*40., vW.y*6. + uTime*14.); rain = .7 + .6*step(.82, h21(floor(q)))*uWet; }
        float a = side*fall*far*near*uNight*(.10 + uWet*.16)*rain; gl_FragColor = vec4(vC*a, 1.); }` });
  return { U, build(lamps){ const P = [], N = [], C = [], H = [], I = []; const seg = 14;
      for (const L of lamps){ const gy = TOWN.groundAt(L.x.x, L.x.z, L.x.y), hh = L.x.y - gy; if (hh < 4.2 || L.r < 8) continue; const c = lin(L.col), r0 = .18, r1 = Math.min(4.2, L.r*.42), b = P.length/3;
        for (let k = 0; k <= seg; k++){ const a = k/seg*PI*2, cx = Math.cos(a), cz = Math.sin(a);
          P.push(L.x.x + cx*r0, L.x.y - .25, L.x.z + cz*r0, L.x.x + cx*r1, gy + .05, L.x.z + cz*r1); N.push(cx, .3, cz, cx, .3, cz); for (let q = 0; q < 2; q++) C.push(c.r, c.g, c.b); H.push(1, 0); }
        for (let k = 0; k < seg; k++){ const a = b + k*2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      if (!P.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute("aH", new THREE.Float32BufferAttribute(H, 1)); g.setIndex(I); g.computeBoundingSphere(); mesh = new THREE.Mesh(g, m); mesh.renderOrder = 4; mesh.frustumCulled = false; scene.add(mesh); return mesh; },
    step(){ U.uNight.value = sm(.25, .7, TOWN.U.uNight.value); U.uWet.value = G.wetK; U.uTime.value = G.t; if (mesh) mesh.visible = U.uNight.value > .01 && G.quality !== "low"; } }; })();

/* ---------- places: what the map and the title cards call each part of town ---------- */
const PLACES = [
  ["station", "The station", 0, -22], ["hall", "Inside the station", null], ["crossing-150", "Lantern Crossing", -156, 7], ["crossing190", "The east crossing", 184, 7], ["crossingW", "The west crossing", -438, 7], ["crossingE", "The far crossing", 426, 7], ["westq", "The west houses", -505, -110], ["yards", "The yards", 505, -110], ["stair", "The long stair", null], ["shrine", "The shrine on the hill", null],
  ["school", "The school", null], ["konbini", "The corner shop", null], ["storeDoor", "Inside the corner shop", null], ["laundry", "The laundromat", null], ["garage", "Halcyon's garage", null], ["garageIn", "Inside the garage", null], ["bath", "The bathhouse", null], ["bathIn", "Inside the bathhouse", null], ["home", "Kagari's home", null], ["homeIn", "Inside Kagari's home", null],
  ["pagoda", "The pagoda", null], ["river", "The river", null], ["paddies", "The rice fields", null], ["viaduct", "Under the viaduct", null]];
function placeList(){ return PLACES.map(([k, name, x, z]) => { const p = TOWN.poi[k]; return { k, name, x: x ?? (p && p.x), z: z ?? (p && p.z) }; }).filter(p => p.x !== undefined && p.x !== null); }
function placeAt(x, z){ let best = null, bd = 1e9; for (const p of placeList()){ const d = Math.hypot(p.x - x, p.z - z); if (d < bd){ bd = d; best = p; } }
  if (bd < 55) return best.name; if (Math.abs(x) < TOWN.HALF && Math.abs(z) < 230) return z > 40 ? "Up the hill" : z > 0 ? "Along the line" : "The lanes"; return z < -230 ? "Out in the fields" : "The hills"; }

/* ---------- the paper map: drawn once from the town grid, inked like a hand map; tap a place to go there ---------- */
const MAP = (() => { const E = TOWN.HALF + 70, S = 1400; let base = null;
  const toPx = (x, z) => [(x + E)/(2*E)*S, (E - z)/(2*E)*S], toW = (px, py) => [px/S*2*E - E, E - py/S*2*E];
  function draw(){ const c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), C = TOWN.C;
    x.fillStyle = "#efe6d2"; x.fillRect(0, 0, S, S); for (let i = 0; i < 9000; i++){ x.fillStyle = `rgba(90,70,40,${Math.random()*.05})`; x.fillRect(Math.random()*S, Math.random()*S, 1 + Math.random()*2, 1); }
    const col = { [C.ROAD]: "#d8cdb6", [C.STREET]: "#e4d8be", [C.LANE]: "#e6dcc4", [C.CROSS]: "#d8cdb6", [C.PLAZA]: "#e9dfc8", [C.BLD]: "#9c8466", [C.LOT]: "#d7c9a8", [C.GREEN]: "#b9c08e", [C.RAIL]: "#a8a094", [C.STAIR]: "#c8b896", [C.WALK]: "#e2d6bc" };
    const st = 2; for (let wx = -E; wx < E; wx += st) for (let wz = -E; wz < E; wz += st){ const cl = TOWN.cell(wx, wz); let f = col[cl]; if (cl === C.OUT){ const h = TOWN.terrain(wx, wz); f = h > 22 ? "#a9b07c" : h > 8 ? "#bdbf8e" : null; } if (!f) continue; const [px, py] = toPx(wx, wz); x.fillStyle = f; x.fillRect(px, py - st/(2*E)*S, st/(2*E)*S + .6, st/(2*E)*S + .6); }
    for (const w of TOWN.water){ const [a, b] = toPx(w.x0, w.z1), [c2, d] = toPx(w.x1, w.z0); x.fillStyle = w.kind === "river" ? "#8fb0b4" : "#a9bfa8"; x.fillRect(a, b, c2 - a, d - b); }
    // hatching on the hills, contour-like
    x.strokeStyle = "rgba(80,70,50,.18)"; x.lineWidth = 1; for (let wx = -E; wx < E; wx += 7) for (let wz = -E; wz < E; wz += 7){ if (TOWN.cell(wx, wz) !== C.OUT) continue; const h = TOWN.terrain(wx, wz), hx = TOWN.terrain(wx + 2, wz) - h, hz = TOWN.terrain(wx, wz + 2) - h, s = Math.hypot(hx, hz); if (s < .5) continue; const [px, py] = toPx(wx, wz); x.beginPath(); x.moveTo(px, py); x.lineTo(px + hz*2.2, py + hx*2.2); x.stroke(); }
    // the railway: a hand-drawn line with ticks
    const R = TOWN.RAIL; x.strokeStyle = "#3a3026"; x.lineWidth = 2.2; for (const tz of [R.z1, R.z2]){ x.beginPath(); const [a, b] = toPx(-E, tz), [c2] = toPx(E, tz); x.moveTo(a, b); x.lineTo(c2, b); x.stroke(); }
    x.lineWidth = 1.2; for (let wx = -E; wx < E; wx += 6){ const [a, b] = toPx(wx, R.zc); x.beginPath(); x.moveTo(a, b - 6); x.lineTo(a, b + 6); x.stroke(); }
    x.font = "600 36px Caveat, 'Segoe Print', cursive"; x.fillStyle = "#2e261d"; x.textAlign = "left"; x.fillText("the line", toPx(-400, R.zc + 6)[0], toPx(0, R.zc + 8)[1]);
    x.font = "600 22px 'JetBrains Mono', monospace"; x.fillStyle = "#6b5a44"; x.fillText("N", S - 52, 46); x.beginPath(); x.moveTo(S - 45, 56); x.lineTo(S - 45, 96); x.strokeStyle = "#6b5a44"; x.lineWidth = 2; x.stroke();
    // a coffee ring and a fold, because this map has been in a pocket
    x.strokeStyle = "rgba(120,80,40,.12)"; x.lineWidth = 7; x.beginPath(); x.arc(S*.78, S*.82, 62, .3, 5.9); x.stroke(); x.fillStyle = "rgba(60,40,20,.05)"; x.fillRect(S/2 - 1, 0, 2, S); x.fillRect(0, S/2 - 1, S, 2);
    return c; }
  return { toPx, toW, S, get base(){ return base || (base = draw()); } }; })();

/* ---------- input ---------- */
const keys = G.keys; addEventListener("keydown", e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; keys[e.code] = true; onKey(e.code, e); });
addEventListener("keyup", e => { keys[e.code] = false; }); addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
const JOY = { on: false, x: 0, y: 0, id: null, sx: 0, sy: 0 };
canvas.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && e.clientX < innerWidth*.45){ JOY.on = true; JOY.id = e.pointerId; JOY.sx = e.clientX; JOY.sy = e.clientY; JOY.x = JOY.y = 0; showJoy(true, e.clientX, e.clientY); return; }
  CAMR.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => { if (JOY.on && e.pointerId === JOY.id){ JOY.x = clamp((e.clientX - JOY.sx)/60, -1, 1); JOY.y = clamp((e.clientY - JOY.sy)/60, -1, 1); moveJoy(JOY.x, JOY.y); return; }
  const d = CAMR.drag; if (!d || d.id !== e.pointerId) return; CAMR.yaw -= (e.clientX - d.x)*.0055; if (G.cam === "eyes") CAMR.look = clamp(CAMR.look - (e.clientY - d.y)*.0045, -1.25, 1.4); else CAMR.pitch = clamp(CAMR.pitch + (e.clientY - d.y)*.004, -.45, 1.15); d.x = e.clientX; d.y = e.clientY; CAMR.lastDrag = G.t; });
const endPtr = e => { if (JOY.on && e.pointerId === JOY.id){ JOY.on = false; JOY.x = JOY.y = 0; showJoy(false); } if (CAMR.drag && CAMR.drag.id === e.pointerId){ CAMR.drag = false; CAMR.lastDrag = G.t; } };
canvas.addEventListener("pointerup", endPtr); canvas.addEventListener("pointercancel", endPtr);
canvas.addEventListener("wheel", e => { e.preventDefault(); if (G.cam === "eyes") CAMR.fov = clamp(CAMR.fov + Math.sign(e.deltaY)*4, 40, 100); else CAMR.dist = clamp(CAMR.dist*(1 + Math.sign(e.deltaY)*.08), 1.6, 16); }, { passive: false });
function showJoy(on, x, y){ const j = $("joy"); if (!j) return; j.hidden = !on; if (on){ j.style.left = x + "px"; j.style.top = y + "px"; moveJoy(0, 0); } }
function moveJoy(x, y){ const k = $("joyk"); if (k) k.style.transform = `translate(${x*34}px, ${y*34}px)`; }
function readInput(){ const k = keys; const ar = G.cam !== "eyes"; let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), s = (k.KeyD || (ar && k.ArrowRight) ? 1 : 0) - (k.KeyA || (ar && k.ArrowLeft) ? 1 : 0);
  if (JOY.on){ f = -JOY.y; s = JOY.x; } return { f, s, run: !!(k.ShiftLeft || k.ShiftRight) || (JOY.on && Math.hypot(JOY.x, JOY.y) > .92) || G.runLatch, brake: !!k.Space }; }
function onKey(code, e){ if (G.mode !== "play") return;
  if (code === "KeyE") toggleCar(); else if (code === "KeyM") toggleMap(); else if (code === "KeyH") toggleUI(); else if (code === "KeyG") toggleGuide();
  else if (code === "KeyL" && PL.inCar){ CAR.obj.setState("lights"); } else if (code === "KeyT"){ const order = [7, 12, 17.6, 18.7, 22]; const i = order.findIndex(h => h > G.clock + .05); setHour(order[i < 0 ? 0 : i]); }
  else if (/^Digit[1-8]$/.test(code)){ setCam(VIEWS[+code.slice(5) - 1]); } else if (code === "KeyV"){ setCam(VIEWS[(VIEWS.indexOf(G.cam) + 1) % VIEWS.length]); }
  else if (G.cam === "eyes" && (code === "KeyR" || code === "PageUp")){ CAMR.look = clamp(CAMR.look + .35, -1.25, 1.4); } else if (G.cam === "eyes" && (code === "KeyC" || code === "PageDown")){ CAMR.look = clamp(CAMR.look - .35, -1.25, 1.4); }
  else if (!PL.inCar && code === "KeyF"){ const em = ["wave", "phone", "look", "point", "talk"]; PL.emote = em[(em.indexOf(PL.emote) + 1) % em.length]; } }
function toggleCar(){ if (PL.inCar){ if (Math.abs(CAR.v) > 2) return; PL.inCar = false; unseatPlayer(); hint(""); return; }
  const d = Math.hypot(PL.p.x - CAR.p.x, PL.p.z - CAR.p.z); if (d < 3.4){ PL.inCar = true; CAR.v = 0; seatPlayer(); driveRig(PL.rig, "drive", 0, 1); CAMR.yaw = CAR.yaw; } }

/* ---------- the notebook: time, weather, camera, quality ---------- */
const HOURS = { Morning: 7.2, Noon: 12.5, "Golden hour": 17.4, Dusk: 18.75, Night: 22.3 };
function setHour(h){ SHADOW.dirty = true; G.clockTarget = h; G.clockFrom = G.clock; G.clockT = 0; mark("hour", Object.keys(HOURS).find(k => Math.abs(HOURS[k] - h) < .01)); store.set("hour", h); }
function setWeather(w){ SHADOW.dirty = true; G.weather = w; mark("weather", w); store.set("weather", w); }
function setCam(c){ if (!VIEW_NAMES[c]) c = "follow"; const again = G.cam === c; G.cam = c;
  if (c === "still") CAMR.still = cam.position.clone(); if (c === "eyes" && !again){ CAMR.look = .1; CAMR.eye = null; if (!PL.inCar) CAMR.yaw = PL.yaw; }
  if (c === "corner"){ if (again && CAMR.corner) CAMR.corner.i++; else CAMR.corner = null; } if (c === "high" || c === "eyes") CAMR.pos.copy(cam.position);
  if (G.mode === "play"){ G.noteTxt = VIEW_NAMES[c] + (c === "eyes" ? "  ·  drag to look, R up, C down" : c === "corner" ? "  ·  press 8 again for another corner" : ""); G.noteUntil = G.t + 2.5; } mark("cam", c); }
function setQuality(q){ SHADOW.dirty = true; G.quality = q; renderer.setPixelRatio(q === "low" ? 1 : Math.min(devicePixelRatio || 1, 1.75)); sun.shadow.mapSize.set(q === "low" ? 2048 : 4096, q === "low" ? 2048 : 4096); if (sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map = null; }
  if (POST.quality !== q) POST.setQuality(q); ENV.update(true); GRASS.reset(); resize(); mark("quality", q); store.set("quality", q); }
function mark(group, val){ document.querySelectorAll(`[data-${group}]`).forEach(b => b.classList.toggle("on", b.dataset[group] === String(val))); }
function toggleUI(force){ G.ui = force ?? !G.ui; document.body.classList.toggle("clean", !G.ui); }
function toggleGuide(){ G.guide = !G.guide; $("guide").hidden = !G.guide; }
let hintTxt = ""; function hint(t){ if (t === hintTxt) return; hintTxt = t; const h = $("hint"); h.textContent = t; h.classList.toggle("show", !!t); }
let placeNow = "", placeTimer = 0;
function titleCard(name){ const el = $("title"); el.querySelector("b").textContent = name; el.querySelector("i").textContent = clockText(); el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); }
function clockText(){ const h = Math.floor(G.clock), m = Math.floor((G.clock - h)*60), ap = h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : h < 20 ? "in the evening" : "at night"; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ap}`; }

/* ---------- the map sheet ---------- */
function toggleMap(force){ const on = force ?? $("map").hidden; $("map").hidden = !on; if (on) drawMap(); }
function drawMap(){ const cv = $("mapc"), x = cv.getContext("2d"); cv.width = cv.height = MAP.S; x.drawImage(MAP.base, 0, 0);
  x.textAlign = "left"; placeList().forEach((p, i) => { const [px, py] = MAP.toPx(p.x, p.z); x.fillStyle = "#b23a2a"; x.beginPath(); x.arc(px, py, 7, 0, PI*2); x.fill(); x.strokeStyle = "#efe6d2"; x.lineWidth = 2; x.stroke();
    x.font = "700 33px Caveat, 'Segoe Print', cursive"; x.fillStyle = "#2b2219"; const w = x.measureText(p.name).width, lx = px + w + 14 > MAP.S ? px - w - 12 : px + 12; x.fillText(p.name, lx, py + 8); p._hit = [px, py]; });
  const me = PL.inCar ? CAR.p : PL.p, yaw = PL.inCar ? CAR.yaw : PL.yaw, [mx, my] = MAP.toPx(me.x, me.z); x.save(); x.translate(mx, my); x.rotate(-yaw + PI); x.fillStyle = "#1d4f8a"; x.beginPath(); x.moveTo(0, -14); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.fill(); x.restore();
  for (const c of CROWD){ if (!c.castId || c.castId === PL.id) continue; const [cx, cy] = MAP.toPx(c.p.x, c.p.z); x.strokeStyle = "#2b2219"; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, 9, 0, PI*2); x.stroke();
    x.font = "600 27px Caveat, 'Segoe Print', cursive"; x.fillStyle = "#2b2219"; x.fillText(c.name, cx + 12, cy - 8); c._hit = [cx, cy]; }
  const car = MAP.toPx(CAR.p.x, CAR.p.z); if (!PL.inCar){ x.fillStyle = "#8a2a20"; x.fillRect(car[0] - 6, car[1] - 4, 12, 8); x.font = "600 25px Caveat, cursive"; x.fillText("the hatch", car[0] + 9, car[1] + 5); } }
function mapClick(e){ const cv = $("mapc"), r = cv.getBoundingClientRect(), px = (e.clientX - r.left)/r.width*MAP.S, py = (e.clientY - r.top)/r.height*MAP.S;
  let best = null, bd = 40; for (const p of placeList()){ const [qx, qy] = MAP.toPx(p.x, p.z), d = Math.hypot(qx - px, qy - py); if (d < bd){ bd = d; best = p; } }
  for (const c of CROWD){ if (!c.castId || c.castId === PL.id) continue; const [qx, qy] = MAP.toPx(c.p.x, c.p.z), d = Math.hypot(qx - px, qy - py); if (d < bd){ bd = d; best = { x: c.p.x + Math.sin(c.yaw)*4, z: c.p.z + Math.cos(c.yaw)*4 }; } }
  const [wx, wz] = best ? [best.x, best.z] : MAP.toW(px, py); teleport(wx, wz); toggleMap(false); }
// teleport pushes out of what stands at head height only, so a ceiling overhead (a walk-in room) does not push the player out of the room
function teleport(x, z){ SHADOW.dirty = true; const p = new V3(x, 0, z), gy = TOWN.groundAt(x, z, 200); COL.push(p, .4, gy + .2, gy + 1.8); if (PL.inCar){ CAR.p.set(p.x, 0, p.z); CAR.v = 0; CAR.y = TOWN.groundAt(p.x, p.z, 200); } else { PL.p.copy(p); PL.y = TOWN.groundAt(p.x, p.z, 200); PL.v.set(0, 0, 0); }
  CAMR.pos.set(p.x - Math.sin(CAMR.yaw)*5, PL.y + 3, p.z - Math.cos(CAMR.yaw)*5); CAMR.tgt.set(p.x, PL.y + 1.4, p.z); GRASS.reset(); for (const c of CROWD) spawnWalker(c, true); placeNow = ""; cam.position.copy(CAMR.pos); tileStep(); forestStep(); }

/* ---------- who are we following: a contact sheet of the cast, each shot under the same light ---------- */
async function portraits(){ const out = {}, sc = new THREE.Scene(), pc = new THREE.PerspectiveCamera(24, 4/5, .1, 50), key = new THREE.DirectionalLight(0xfff0dc, 2.2), fill = new THREE.HemisphereLight(0xcfd8e8, 0x6a5a48, .9);
  key.position.set(2, 3, 4); sc.add(key, fill); sc.environment = scene.environment; const W = 240, H = 300, rt = document.createElement("canvas"); rt.width = W; rt.height = H; const cx = rt.getContext("2d");
  const keep = { w: renderer.domElement.width, h: renderer.domElement.height, pr: renderer.getPixelRatio() };
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  for (const p of PEOPLE){ try { const r = p.make(); hideProps(r); sc.add(r.group); const Hh = r.H || 1.6; pc.position.set(.35, Hh*.86, 2.4); pc.lookAt(0, Hh*.82, 0); driveRig(r, "idle", 0, 1);
      renderer.setClearColor(0xe9dfca, 1); renderer.render(sc, pc); cx.clearRect(0, 0, W, H); cx.drawImage(renderer.domElement, 0, 0, W, H); out[p.id] = rt.toDataURL("image/jpeg", .86); sc.remove(r.group); } catch (e) { out[p.id] = null; }
    await new Promise(r => setTimeout(r, 0)); }
  renderer.setClearColor(0x000000, 1); renderer.setPixelRatio(keep.pr); resize(); return out; }
function chooser(pics){ const box = $("cards"); box.innerHTML = ""; PEOPLE.forEach((p, i) => { const b = document.createElement("button"); b.className = "card"; b.style.setProperty("--tilt", ((i*37) % 7 - 3)*.6 + "deg");
    b.innerHTML = `<span class="ph">${pics[p.id] ? `<img alt="" src="${pics[p.id]}">` : ""}</span><b></b><i></i>`; b.querySelector("b").textContent = p.name; b.querySelector("i").textContent = p.line;
    if (p.id === G.who) b.classList.add("on"); b.onclick = () => { document.querySelectorAll(".card").forEach(c => c.classList.remove("on")); b.classList.add("on"); G.who = p.id; }; box.appendChild(b); }); }
function startPlay(){ $("choose").hidden = true; const first = !PL.rig; const def = setPlayer(G.who); G.mode = "play"; document.body.classList.add("playing");
  if (first){ const st = TOWN.poi.plaza || { x: 0, z: -24 }; PL.p.set(st.x ?? 0, 0, st.z ?? -24); PL.y = TOWN.groundAt(PL.p.x, PL.p.z, 5); PL.yaw = 0; CAMR.yaw = 0; CAMR.pos.set(PL.p.x, PL.y + 3, PL.p.z - 6); CAMR.tgt.set(PL.p.x, PL.y + 1.4, PL.p.z); }
  $("who").textContent = def.name; placeNow = ""; }

/* ---------- loading: the town is built a piece at a time, each step crossed off ---------- */
async function boot(){ const list = $("steps"), add = (t) => { const li = document.createElement("li"); li.textContent = t; list.appendChild(li); return li; }, tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  try {
    for (const [name, fn] of TOWN.steps()){ const li = add(name); await tick(); fn(); li.classList.add("done"); }
    let li = add("Putting it all on the set"); await tick(); const town = TOWN.meshes(); scene.add(town); SHADOW.init(); town.traverse(o => { if (o.isInstancedMesh && o.name === "forest") FOREST.push(o); }); COL.build(TOWN.coll); li.classList.add("done");
    li = add("The water, the lamps and the sky"); await tick(); WATER.build(TOWN.water); POOLS.build(TOWN.lamps); CONES.build(TOWN.lamps); SMOKE = makeSmoke(); CLOCK = makeClock(); li.classList.add("done");
    li = add("The hatchback and the town's cars"); await tick(); buildHero(); buildLoops(); buildTraffic(G.quality === "low" ? 12 : 20); li.classList.add("done");
    li = add("Trains and the crossings"); await tick(); buildTrains(); buildXings(); li.classList.add("done");
    li = add("People"); await tick(); buildCrowd(G.quality === "low" ? 24 : 44); li.classList.add("done");
    li = add("Developing the cast photos"); await tick(); G.clock = +(store.get("hour") || 17.4); setSky(0); ENV.update(true); const pics = window.FILM ? {} : await portraits(); li.classList.add("done");
    setWeather(store.get("weather") || "dry"); setQuality(store.get("quality") || "high"); mark("hour", Object.keys(HOURS).find(k => Math.abs(HOURS[k] - G.clock) < .01)); mark("cam", "follow");
    if (window.FILM){ G.who = "kagari"; G.mode = "film"; window.FILM.ready(window.TOWNPLAY); return; } // the showcase page: no cast photos, no chooser
    G.who = store.get("who") || "kagari"; chooser(pics); $("load").classList.add("gone"); $("choose").hidden = false; G.mode = "choose";
  } catch (e) { console.error(e); add("Something on the set broke: " + (e && e.message || e)).classList.add("err"); } }

/* ---------- the loop ---------- */
function resize(){ const [w, h] = window.FILM && window.FILM.view ? window.FILM.view() : [innerWidth, innerHeight]; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); POST.setSize(w, h); }
addEventListener("resize", resize);
let last = performance.now(), sunSnap = new V3();
function frame(now){ requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last)/1000)); last = now; G.t += dt;
  if (G.mode === "load") return;
  // the hour eases toward what was picked, over a few seconds, the long way round if it has to
  if (G.clockTarget !== undefined){ G.clockT = Math.min(1, G.clockT + dt/3.5); let d = G.clockTarget - G.clockFrom; if (d < 0) d += 24; G.clock = (G.clockFrom + d*sm(0, 1, G.clockT)) % 24; if (G.clockT >= 1){ G.clock = G.clockTarget; G.clockTarget = undefined; } }
  else if (G.timeRuns) G.clock = (G.clock + dt/60) % 24;
  G.wetK += ((G.weather === "rain" ? 1 : 0) - G.wetK)*(1 - Math.exp(-dt*.8)); G.riftK += ((G.weather === "rift" ? 1 : 0) - G.riftK)*(1 - Math.exp(-dt*.6));
  if (G.mode === "film") window.FILM.pre(dt); // the showcase film sets the hour, the weather and the action before the sky is worked out
  setSky(dt); ENV.update(false);
  if (G.mode === "play"){ const input = readInput(); if ($("map").hidden){ if (PL.inCar){ carStep(dt, input); driveRig(PL.rig, "drive", G.t, dt); } else playerStep(dt, input); }
    const near = !PL.inCar && Math.hypot(PL.p.x - CAR.p.x, PL.p.z - CAR.p.z) < 3.4; hint(G.noteUntil > G.t ? G.noteTxt : PL.inCar ? (Math.abs(CAR.v) < 2 ? "E  get out" : "") : near ? "E  get in the hatchback" : "");
    const me = PL.inCar ? CAR.p : PL.p, nm = placeAt(me.x, me.z); if (nm !== placeNow){ placeTimer += dt; if (placeTimer > 1.2 || !placeNow){ placeNow = nm; placeTimer = 0; titleCard(nm); } } else placeTimer = 0;
    $("clock").textContent = clockText(); }
  CAR.obj && CAR.obj.update(G.t, dt); if (CAR.obj){ const lit = TOWN.U.uNight.value > .45; }
  trainStep(G.t, dt); xingStep(G.t, dt); trafficStep(dt); crowdStep(dt); RAIN.step(dt); ASH.step(dt); GRASS.step(G.t); SMOKE.step(G.t); CLOCK.step();
  if ((G.frameN = (G.frameN || 0) + 1) % 20 === 0){ lampStep(); forestStep(); tileStep(); }
  if (G.mode === "play") cameraStep(dt); else if (G.mode === "film") window.FILM.camera(dt); else { const a = G.t*.04; cam.position.set(Math.sin(a)*60, 24, -40 + Math.cos(a)*60); cam.lookAt(0, 4, 0); }
  VIEW.flush();
  // the sun's shadow box follows the camera, snapped to its texels so edges don't crawl
  const f = CAMR.tgt.lengthSq() ? CAMR.tgt : cam.position, tx = 180/sun.shadow.mapSize.x; if (!SHADOW.on) sunSnap.set(Math.round(f.x/tx)*tx, f.y, Math.round(f.z/tx)*tx);
  const L = sunDir.y > .02 ? sunDir : moonDir; if (!SHADOW.on){ sun.position.copy(sunSnap).addScaledVector(L, 400); sun.target.position.copy(sunSnap); } moon.position.copy(sunSnap).addScaledVector(moonDir, 400); moon.target.position.copy(sunSnap);
  CONES.step(); postStep(dt); if (G.mode === "film") window.FILM.late(dt); SHADOW.update(); POST.render(); PROBE.step(); }

/* ---------- wire the page ---------- */
function wire(){ document.querySelectorAll("[data-hour]").forEach(b => b.onclick = () => setHour(HOURS[b.dataset.hour]));
  document.querySelectorAll("[data-weather]").forEach(b => b.onclick = () => setWeather(b.dataset.weather));
  document.querySelectorAll("[data-cam]").forEach(b => b.onclick = () => setCam(b.dataset.cam));
  document.querySelectorAll("[data-quality]").forEach(b => b.onclick = () => setQuality(b.dataset.quality));
  $("go").onclick = startPlay; $("bmap").onclick = () => toggleMap(); $("mapx").onclick = () => toggleMap(false); $("mapc").onclick = mapClick;
  $("bwho").onclick = () => { $("choose").hidden = false; G.mode = "choose"; }; $("bclean").onclick = () => toggleUI(false); $("bguide").onclick = toggleGuide; $("bcar").onclick = toggleCar;
  $("brun").onpointerdown = () => { G.runLatch = true; }; $("brun").onpointerup = $("brun").onpointerleave = () => { G.runLatch = false; };
  $("btime").onclick = () => { G.timeRuns = !G.timeRuns; $("btime").classList.toggle("on", G.timeRuns); };
  document.addEventListener("click", e => { if (!G.ui && G.mode === "play" && e.target === canvas && e.detail === 2) toggleUI(true); });
  $("unhide").onclick = () => toggleUI(true); }
wire(); resize(); requestAnimationFrame(frame); boot();
// a handle for tests and for the console
window.TOWNPLAY = { G, sun, SHADOW, VIEW, PROBE, ENV, PL, CAR, CAMR, TRAF, CROWD, STAFF, TEMPL, TRAINS, XING, FOREST, nearLamps, renderer, cam, scene, SKY, POST, WATER, CONES, GRASS, moon, hemi, sunDir, moonDir, setPlayer, lampStep, tileStep, forestStep, resize, setHour, setWeather, setCam, setQuality, toggleCar, toggleMap, drawMap, mapClick, startPlay, teleport, get placeNow(){ return placeNow; } };
})();
