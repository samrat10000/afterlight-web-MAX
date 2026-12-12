/* ============================================================
   AFTERLIGHT SHOWCASE: thirty seconds of the town, played live on the town set.
   Loaded before the town's own scripts (city/js), it sets window.FILM; play.js sees it, skips the cast photos and the
   chooser, and hands the camera, the hour, the weather and three hooks a frame (pre, camera, late) to this file.
   Adds what the set didn't have: lightning (branching bolts with real return strokes, sheet lightning in the clouds,
   the flash lighting the whole town), fire (flames, embers, smoke, flickering firelight) and thunder shake.
   Research behind the cut and the effects: docs/RESEARCH-SHOWCASE.md.
============================================================ */
(() => {
const V3 = THREE.Vector3, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a)*k;
const sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
const io = k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3)/2, oSine = k => Math.sin(k*PI/2), ioSine = k => -(Math.cos(PI*k) - 1)/2;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
const hash = n => { const s = Math.sin(n*127.1 + 311.7)*43758.5453; return s - Math.floor(s); };
const noise1 = x => { const i = Math.floor(x), f = x - i, u = f*f*(3 - 2*f); return lerp(hash(i), hash(i + 1), u); };
const $ = id => document.getElementById(id);
const LEN = 30;

const F = window.FILM = { t: 0, phase: "load", paused: false, cur: null, fmt: "wide", flash: 0, flashDir: new V3(0, 1, 0), flashCol: new THREE.Color(1, 1, 1), shake: 0, T: null };
try { const q = new URLSearchParams(location.search); F.startAt = clamp(+(q.get("t") || 0), 0, LEN); F.fmt = q.get("fmt") === "reel" ? "reel" : q.get("fmt") === "wide" ? "wide" : (innerWidth < innerHeight ? "reel" : "wide"); } catch (e) { F.startAt = 0; }

/* ---------- the frame: 16:9 is the whole window; 9:16 is a phone-shaped box in the middle at the same pixel density (never a lower resolution) ---------- */
F.view = () => { const W = innerWidth, H = innerHeight; let w = W, h = H;
  if (F.fmt === "reel"){ h = H; w = Math.round(h*9/16); if (w > W){ w = W; h = Math.round(w*16/9); } }
  const l = Math.round((W - w)/2) + "px", t = Math.round((H - h)/2) + "px";
  for (const el of [$("c"), $("frame")]) if (el && el.style){ el.style.width = w + "px"; el.style.height = h + "px"; el.style.left = l; el.style.top = t; }
  return [w, h]; };

let T = null, scene = null, cam = null, TOWN_ = null;
const _v = new V3(), _w = new V3(), _q = new V3();

/* =====================================================================
   LIGHTNING. A bolt is a jagged channel (midpoint displacement, 8 rounds), with branches and twigs off its upper part,
   drawn as camera-facing ribbons: a white-hot core and a violet-blue glow in one additive pass. Real cloud-to-ground
   flashes have 3 to 5 return strokes a few tens of ms apart down the same channel, so each bolt flickers through
   several strokes, the branches only on the first. Each stroke also lights the town (moon light, sky fill, the clouds).
   ===================================================================== */
const BOLTS = (() => {
  const vs = `attribute float aU, aI, aBr, aK; varying float vU, vI, vBr, vK;
    void main(){ vU = aU; vI = aI; vBr = aBr; vK = aK; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;
  const fs = `uniform float uA, uB, uGrow; uniform vec3 uCol; varying float vU, vI, vBr, vK;
    void main(){ if (vK > uGrow) discard; float x = vU*2. - 1.; float core = exp(-x*x*60.), glow = exp(-x*x*4.5);
      float a = mix(uA, uB, vBr)*vI; vec3 c = mix(vec3(1.), uCol, .22)*core*7. + uCol*glow*.85; gl_FragColor = vec4(c*a, 1.); }`;
  const pool = [];
  function slot(){ let s = pool.find(b => !b.live); if (s) return s;
    const m = new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uB: { value: 0 }, uGrow: { value: 1 }, uCol: { value: new THREE.Color() } }, vertexShader: vs, fragmentShader: fs,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; scene.add(mesh);
    s = { mesh, m, live: false }; pool.push(s); return s; }
  // the jagged channel from a to b
  function jag(a, b, gens, rough, R){ let pts = [a.clone(), b.clone()], amp = a.distanceTo(b)*rough;
    for (let g = 0; g < gens; g++){ const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++){ const p = pts[i], q = pts[i + 1], d = _v.subVectors(q, p), L2 = Math.max(1e-6, d.lengthSq());
        const o = new V3((R() - .5)*2, (R() - .5)*2, (R() - .5)*2).multiplyScalar(amp); o.addScaledVector(d, -o.dot(d)/L2*.75);
        out.push(p.clone().add(q).multiplyScalar(.5).add(o), q); }
      pts = out; amp *= .52; }
    return pts; }
  function build(s, from, to, o){ const R = rng(o.seed || 7), W = o.w || 1.2, lines = [], len = from.distanceTo(to);
    const main = jag(from, to, 8, o.rough || .15, R); lines.push({ pts: main, w0: W*.8, w1: W*1.15, I0: .75, I1: 1, br: 0, k0: 0, k1: 1 });
    const nb = o.branches ?? 9;
    for (let b = 0; b < nb; b++){ const i = Math.floor((.06 + R()*(o.horizontal ? .86 : .62))*(main.length - 1)), p = main[i];
      const dir = main[Math.min(main.length - 1, i + 6)].clone().sub(p).normalize();
      dir.add(new V3(R() - .5, o.horizontal ? -.35 - R()*.5 : (R() - .5)*.4, R() - .5).normalize().multiplyScalar(.9 + R()*.9)).normalize();
      const bl = len*(.1 + R()*.28)*(o.horizontal ? 1 : 1 - i/main.length*.6), end = p.clone().addScaledVector(dir, bl), kk = i/(main.length - 1);
      const pts = jag(p, end, 6, .2, R); lines.push({ pts, w0: W*.45, w1: W*.1, I0: .75, I1: .12, br: 1, k0: kk, k1: kk + .22 });
      if (R() < .65){ const j = Math.floor(pts.length*(.25 + R()*.45)), q = pts[j], d2 = pts[Math.min(pts.length - 1, j + 4)].clone().sub(q).normalize().add(new V3(R() - .5, -.25, R() - .5)).normalize();
        lines.push({ pts: jag(q, q.clone().addScaledVector(d2, bl*.45), 5, .24, R), w0: W*.22, w1: W*.05, I0: .5, I1: .05, br: 1, k0: kk + .08, k1: kk + .3 }); } }
    // ribbons that face the camera as it stands at the moment of the strike
    const P = [], U = [], I = [], B = [], K = [], idx = []; const cp = cam.position;
    for (const L of lines){ const n = L.pts.length, base = P.length/3;
      for (let i = 0; i < n; i++){ const p = L.pts[i], t = i/(n - 1), a = L.pts[Math.max(0, i - 1)], b = L.pts[Math.min(n - 1, i + 1)];
        _w.subVectors(b, a).normalize(); _q.subVectors(cp, p); const dist = _q.length(); _v.crossVectors(_w, _q).normalize();
        const w = Math.max(lerp(L.w0, L.w1, t), dist*.0032*(L.br ? .7 : 1)), H = w*4.7;
        P.push(p.x - _v.x*H, p.y - _v.y*H, p.z - _v.z*H, p.x + _v.x*H, p.y + _v.y*H, p.z + _v.z*H); U.push(0, 1);
        const ii = lerp(L.I0, L.I1, t); I.push(ii, ii); B.push(L.br, L.br); const kk = lerp(L.k0, L.k1, t); K.push(kk, kk); }
      for (let i = 0; i < n - 1; i++){ const a = base + i*2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aU", new THREE.Float32BufferAttribute(U, 1));
    g.setAttribute("aI", new THREE.Float32BufferAttribute(I, 1)); g.setAttribute("aBr", new THREE.Float32BufferAttribute(B, 1)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(idx);
    s.mesh.geometry.dispose(); s.mesh.geometry = g; }
  // return strokes: a fast leader draws the channel down, then each stroke flares and dies in a few tens of ms
  function strokes(R, n){ const out = [[.07, 1]]; let t = .07; for (let i = 1; i < n; i++){ t += .05 + R()*.11; out.push([t, .35 + R()*.55]); } return out; }
  const B = { list: [],
    strike(from, to, o = {}){ const s = slot(), R = rng((o.seed || 1)*977); build(s, from, to, o); s.live = true; s.mesh.visible = true; s.t = 0; s.o = o; s.st = strokes(R, o.strokes || 4);
      s.m.uniforms.uCol.value.set(o.col || "#9aa8ff"); s.end = s.st[s.st.length - 1][0] + .5; s.mid = from.clone().lerp(to, .35); s.power = o.power ?? 1; B.list.push(s); return s; },
    // a flash in the clouds with no channel to see: sheet lightning
    sheet(dir, power = .5, seed = 3){ const R = rng(seed*131); B.list.push({ sheetOnly: true, live: true, t: 0, st: strokes(R, 2 + Math.floor(R()*3)), end: 1.1, dirW: dir.clone().normalize(), power }); },
    step(dt){ let fl = 0; const fdir = _v.set(0, 0, 0);
      for (const s of B.list){ s.t += dt; let a = 0; for (const [t0, pk] of s.st){ if (s.t < t0) continue; a = Math.max(a, pk*Math.exp(-(s.t - t0)*20)); }
        const last = s.st[s.st.length - 1][0]; if (s.t > .07 && s.t < last + .18) a = Math.max(a, .1); // the channel keeps a dull glow between strokes
        if (!s.sheetOnly){ const u = s.m.uniforms; u.uGrow.value = clamp(s.t/.07, 0, 1); u.uA.value = s.t < .07 ? .22 : a*1.15; u.uB.value = s.t < .07 ? .22 : a*(s.t < s.st[0][0] + .1 ? 1 : .18);
          _w.subVectors(s.mid, F.focus3 || cam.position).normalize(); }
        else _w.copy(s.dirW);
        const k = (s.t < .07 ? .08 : a)*s.power; if (k > fl){ fl = k; F.flashRift = !!(s.o && s.o.col); } fdir.addScaledVector(_w, k);
        if (s.t > s.end){ s.live = false; if (s.mesh) s.mesh.visible = false; } }
      B.list = B.list.filter(s => s.live); F.flash = fl; if (fdir.lengthSq() > 1e-6) F.flashDir.copy(fdir).normalize(); },
    clear(){ for (const s of B.list){ s.live = false; if (s.mesh) s.mesh.visible = false; } B.list = []; F.flash = 0; },
    warm(){ const s = B.strike(new V3(0, 300, 200), new V3(0, 0, 0), { seed: 1 }); s.m.uniforms.uA.value = .01; } };
  return B; })();

/* =====================================================================
   FIRE. Each fire is a few emitters; each emitter is a handful of flame cards that turn to the camera about the up axis
   (so flames stay upright), with a scrolling noise shader for the licks and a black-body colour ramp (deep red to orange
   to yellow to white). Embers rise, swirl and drift with the wind; smoke billows up dark, lit orange from below;
   two real lights flicker on the walls and the wet ground.
   ===================================================================== */
const FIRE = (() => {
  const U = { uTime: { value: 0 }, uK: { value: 1 }, uFogD: { value: .002 }, uScale: { value: 800 }, uFlash: { value: 0 } };
  const flameM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aC; attribute vec2 aS; attribute float aSeed; uniform float uTime; varying vec2 vUv; varying float vSeed, vD;
      void main(){ vec3 r = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
        float sway = (sin(uTime*1.3 + aSeed*7.) + .5*sin(uTime*2.9 + aSeed*3.))*.07*aS.y*position.y*position.y;
        vec3 wp = aC + r*(position.x*aS.x + sway) + vec3(0., position.y*aS.y, 0.); vUv = vec2(position.x + .5, position.y); vSeed = aSeed;
        vec4 mv = viewMatrix*vec4(wp, 1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uK, uFogD; varying vec2 vUv; varying float vSeed, vD;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a*n2(p); p = p*2.07 + 3.1; a *= .5; } return s; }
      void main(){ float y = vUv.y, t = uTime*(1. + vSeed*.35) + vSeed*20.;
        vec2 q = vec2(vUv.x*3. + vSeed*9., y*2.2 - t*1.9); float n = fbm(q), m = fbm(q*2.3 + vec2(0., -t*1.3));
        float x = (vUv.x - .5)*2. + (n - .5)*.9*y; float w = mix(.95, .12, pow(y, .75)); float body = clamp(1. - abs(x)/w, 0., 1.);
        float f = pow(body, .6)*smoothstep(0., .1, y)*(1. - y)*1.9*(.55 + n*.9) - m*.45; f = clamp(f, 0., 1.); if (f < .02) discard;
        vec3 c = mix(vec3(.5, .04, 0.), vec3(1., .32, .03), smoothstep(.02, .35, f)); c = mix(c, vec3(1., .72, .25), smoothstep(.35, .7, f)); c = mix(c, vec3(1., .95, .8), smoothstep(.7, 1., f));
        float e = (1.1 + 3.6*f*f)*smoothstep(.02, .2, f); float fog = exp(-pow(vD*uFogD, 2.)); gl_FragColor = vec4(c*e*uK*fog, 1.); }` });
  const emberM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aSeed, aLife; uniform float uScale; varying float vS, vL, vD;
      void main(){ vS = aSeed; vL = aLife; vec4 mv = modelViewMatrix*vec4(position, 1.); vD = -mv.z; gl_PointSize = clamp((.05 + aSeed*.09)*uScale/max(vD, .1), 1.2, 16.); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime, uFogD; varying float vS, vL, vD;
      void main(){ vec2 c = gl_PointCoord - .5; float r = dot(c, c)*4.; if (r > 1.) discard; float fl = .55 + .45*sin(uTime*(9. + vS*14.) + vS*40.);
        float a = (1. - r)*fl*smoothstep(0., .08, vL)*smoothstep(1., .55, vL); vec3 col = mix(vec3(1., .3, .04), vec3(1., .78, .38), vS);
        gl_FragColor = vec4(col*a*3.2*exp(-pow(vD*uFogD, 2.)), 1.); }` });
  const fires = [], lights = []; let root = null, on = false;
  function add(o){ // o: { x, y, z, w, d, emit: [[x, y, z, scale]...], embers, smoke, smokeSize, wind: V3 }
    const g = new THREE.Group(); root.add(g); const R = rng(Math.round(o.x*13 + o.z*7));
    // flame cards
    const C = [], S = [], SD = [], P = [], idx = []; let n = 0;
    for (const [ex, ey, ez, sc] of o.emit){ const cards = 4 + Math.floor(R()*2);
      for (let k = 0; k < cards; k++){ const w = sc*(1.6 + R()*1.4)*(k === 0 ? 1.25 : 1), h = sc*(2.6 + R()*2.4)*(k === 0 ? 1.2 : 1), seed = R();
        const cx = ex + (R() - .5)*sc*1.4, cz = ez + (R() - .5)*sc*1.4, cy = ey - sc*.15;
        for (const [px, py] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]){ P.push(px, py, 0); C.push(cx, cy, cz); S.push(w, h); SD.push(seed); }
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); fg.setAttribute("aC", new THREE.Float32BufferAttribute(C, 3));
    fg.setAttribute("aS", new THREE.Float32BufferAttribute(S, 2)); fg.setAttribute("aSeed", new THREE.Float32BufferAttribute(SD, 1)); fg.setIndex(idx);
    const flames = new THREE.Mesh(fg, flameM); flames.frustumCulled = false; flames.renderOrder = 7; g.add(flames);
    // embers
    const N = o.embers || 400, pos = new Float32Array(N*3), vel = new Float32Array(N*3), life = new Float32Array(N), span = new Float32Array(N), seed = new Float32Array(N);
    const spawn = (i, anywhere) => { const e = o.emit[Math.floor(R()*o.emit.length)], sc = e[3];
      pos[i*3] = e[0] + (R() - .5)*sc*2.2; pos[i*3 + 1] = e[1] + R()*sc*2.5; pos[i*3 + 2] = e[2] + (R() - .5)*sc*2.2;
      vel[i*3] = (R() - .5)*2; vel[i*3 + 1] = 3 + R()*6; vel[i*3 + 2] = (R() - .5)*2; span[i] = 2.2 + R()*3.5; life[i] = anywhere ? R() : 0; };
    for (let i = 0; i < N; i++){ seed[i] = R(); spawn(i, true); for (let k = 0; k < 40*life[i]; k++){ /* pre-age so the first frame isn't a burst */ pos[i*3 + 1] += vel[i*3 + 1]*.05; pos[i*3] += (o.wind ? o.wind.x : 0)*.05; pos[i*3 + 2] += (o.wind ? o.wind.z : 0)*.05; } }
    const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); eg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1)); eg.setAttribute("aLife", new THREE.BufferAttribute(life, 1));
    const pts = new THREE.Points(eg, emberM); pts.frustumCulled = false; pts.renderOrder = 8; g.add(pts);
    // smoke
    const smk = [], tex = FX.smokeTex(), SN = o.smoke || 30, ss = o.smokeSize || 8;
    for (let i = 0; i < SN; i++){ const m = new THREE.SpriteMaterial({ map: tex, color: 0x333333, transparent: true, depthWrite: false, opacity: 0, fog: true }); m.rotation = R()*PI*2;
      const sp = new THREE.Sprite(m); sp.renderOrder = 4; sp.userData = { ph: i/SN, e: o.emit[i % o.emit.length], rot: (R() - .5)*.3, jx: (R() - .5), jz: (R() - .5) }; g.add(sp); smk.push(sp); }
    // a soft glow at the heart of the fire for the bloom to catch
    const glow = FX.sprite(FX.glowTex(), "#ff7a2a", (o.w || 10)*2.2); glow.material.depthWrite = false; glow.material.opacity = .55; glow.position.set(o.x, o.y + (o.w || 10)*.25, o.z); g.add(glow);
    const f = { o, g, pos, vel, life, span, seed, eg, N, spawn, smk, ss, glow, R }; fires.push(f); return f; }
  function step(dt, t){ U.uTime.value = t; if (!on) return; const fogD = scene.fog ? scene.fog.density : .002; U.uFogD.value = fogD*.9;
    const pr = T.renderer.getPixelRatio(), hpx = (T.renderer.domElement.height || innerHeight*pr); U.uScale.value = hpx/(2*Math.tan(cam.fov*PI/360));
    for (const f of fires){ const W = f.o.wind || _q.set(0, 0, 0), N = f.N, p = f.pos, v = f.vel;
      for (let i = 0; i < N; i++){ const j = i*3; f.life[i] += dt/f.span[i]; if (f.life[i] >= 1){ f.spawn(i, false); continue; }
        const s = f.seed[i], y = p[j + 1];
        v[j] += (Math.sin(t*1.7 + s*31 + y*.35)*5 + (W.x - v[j])*.8)*dt; v[j + 2] += (Math.cos(t*1.3 + s*17 + y*.29)*5 + (W.z - v[j + 2])*.8)*dt; v[j + 1] += (1.2 - v[j + 1]*.35)*dt;
        p[j] += v[j]*dt; p[j + 1] += v[j + 1]*dt; p[j + 2] += v[j + 2]*dt; }
      f.eg.attributes.position.needsUpdate = true; f.eg.attributes.aLife.needsUpdate = true;
      for (const sp of f.smk){ const u = sp.userData, k = (t*(.055 + f.ss*.002) + u.ph) % 1, e = u.e, rise = k*f.ss*7;
        sp.position.set(e[0] + u.jx*f.ss*.4 + W.x*k*9 + Math.sin(t*.4 + u.ph*9)*1.2, e[1] + f.ss*.3 + rise, e[2] + u.jz*f.ss*.4 + W.z*k*9);
        sp.scale.setScalar(f.ss*(.7 + k*2.6)); sp.material.rotation += u.rot*dt;
        const lit = Math.pow(1 - k, 2.2), fl = F.flash*.5;
        sp.material.color.setRGB(.07 + lit*.95 + fl, .06 + lit*.38 + fl, .06 + lit*.1 + fl*1.15); sp.material.opacity = Math.sin(Math.min(1, k*1.6)*PI*.5)*(1 - k)*.72; }
      f.glow.material.opacity = .45 + .2*noise1(t*6 + f.o.x); }
    // the firelight flickers: two lights, the big fire and the small one
    lights.forEach((l, i) => { const f = fires[i]; if (!f){ l.intensity = 0; return; } const fl = .72 + .28*noise1(t*7.3 + i*11) + .12*noise1(t*19 + i*3);
      l.intensity = (f.o.light || 5)*fl; l.position.set(f.o.lx ?? f.o.x, (f.o.ly ?? f.o.y + 3) + noise1(t*3 + i)*.6, f.o.lz ?? f.o.z); }); }
  return { U, fires, lights, add, step,
    init(){ root = new THREE.Group(); root.name = "film-fire"; root.visible = false; scene.add(root);
      for (let i = 0; i < 2; i++){ const l = new THREE.PointLight(0xff7a2a, 0, 70, 2); scene.add(l); lights.push(l); } },
    show(v){ on = v; root.visible = v; if (!v) for (const l of lights) l.intensity = 0; } }; })();

/* =====================================================================
   THE FILM: eight shots, 30 seconds. Hook first (a strike on the pagoda out of the dark), then the calm the voice
   can sit on (morning mist, the train, the lamps coming on), then it builds (rain, fire, a storm overhead) to Kagari
   on the hill as the rift opens, a last violet strike, and the title.
   Times are seconds; each shot has its hour, wetness, fog, exposure, lens, a camera path and its events.
   ===================================================================== */
const P = (x, y, z) => new V3(x, y, z);
function path(pts, ease){ const c = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, "centripetal") : null; return k => { const e = (ease || ioSine)(clamp(k, 0, 1)); return c ? c.getPoint(e) : pts[0].clone().lerp(pts[1], e); }; }
const G0 = (x, z, add = 0) => (TOWN_ ? TOWN_.groundAt(x, z, 400) : 0) + add;
let SHOTS = [], EVENTS = [];
function defineShots(){ const TW = TOWN_, pag = TW.pagoda ? P(TW.pagoda.x, TW.pagoda.y, TW.pagoda.z) : P(70, 66, 330), gP = G0(70, 318);
  const kag = P(70, gP, 318), toTown = P(-70, 0, -318).normalize(), kagYaw = Math.atan2(toTown.x, toTown.z), side = P(-toTown.z, 0, toTown.x); // side = his right
  const behind = (back, up, right) => kag.clone().addScaledVector(toTown, -back).addScaledVector(side, right).setY(gP + up);
  SHOTS = [
    { id: "strike", t0: 0, t1: 3.2, hour: 23.2, wet: .8, fog: .45, exp: 1.05, fov: 42, focus: [40, 160], drops: 0,
      cam: path([P(36, 31, 138), P(41, 32.5, 152), P(46, 34, 168)], k => k), look: path([P(66, 50, 330), P(69, 55, 330)], k => k) },
    { id: "river", t0: 3.2, t1: 7.2, hour: 6.35, wet: 0, fog: 1, exp: 1, fov: 48, focus: [-50, -230],
      cam: path([P(-96, -1.3, -251.5), P(-62, -1.0, -250.5), P(-30, 4.8, -246)]), look: path([P(60, -1.6, -252), P(60, 1.2, -240), P(40, 9, -150)]) },
    { id: "train", t0: 7.2, t1: 10.6, hour: 17.55, wet: 0, fog: 1, exp: 1, fov: 40, focus: [-140, 10], gt: 33.07,
      cam: path([P(-150, 1.9, 9.6), P(-129.6, 2.5, 9.6)], k => k), look: () => { const tr = T.TRAINS[0]; return P(tr ? tr.x + 10.3*tr.dir - 6 : -170, 2.7, 18.5); } },
    { id: "dusk", t0: 10.6, t1: 14.0, hour: 18.55, hourTo: 19.55, wet: 0, fog: 1, exp: 1.02, fov: 46, focus: [0, -60],
      cam: path([P(-3, 2.1, -72), P(-4, 11, -90), P(-6, 30, -118)]), look: path([P(0, 6, 0), P(0, 6, 30), P(0, 7, 60)]) },
    { id: "rain", t0: 14.0, t1: 17.4, hour: 21.6, wet: 1, fog: .7, exp: 1.08, fov: 52, focus: [-150, -100], drops: .85, car: true,
      cam: path([P(-151.6, .55, -86), P(-151.4, .72, -83)], k => k), look: k => P(-149, 1.0, lerp(-134, -94, k) - 2) },
    { id: "fire", t0: 17.4, t1: 21.4, hour: 22.4, wet: .45, fog: .75, exp: 1.05, fov: 44, focus: [482, -112], fire: true, drops: .35,
      cam: path([P(452, 1.5, -109.6), P(462, 1.9, -109.8), P(472, 2.6, -110)], k => k), look: path([P(500, 10.5, -113.2), P(504, 12, -114)], k => k) },
    { id: "storm", t0: 21.4, t1: 24.6, hour: 23.0, wet: .7, fog: .6, exp: 1.08, fov: 58, focus: [0, -20], drops: .5,
      cam: path([P(9, .9, -33), P(5, 1.4, -27)], oSine), look: path([P(0, 18, 25), P(-4, 34, 40)], oSine) },
    { id: "hero", t0: 24.6, t1: LEN, hour: 23.4, wet: .55, fog: .55, exp: 1.1, fov: 40, fovTo: 47, focus: [60, 290], fire: true, kagari: true, drops: 0, rift: k => sm(.05, .55, k),
      cam: path([behind(1.4, 1.72, .55), behind(4.5, 4.2, 2.2), behind(9, 9.5, 9), behind(13, 16, 15)], k => io(Math.min(1, k*1.05))), look: path([P(18, 6, 20), P(10, 5, -10), P(0, 4, -40)], k => k) } ];
  F.kag = { p: kag, yaw: kagYaw };
  // the events: bolts and sheet flashes, at film seconds
  const gr = (x, z) => P(x, G0(x, z), z);
  EVENTS = [
    { at: .14, bolt: [P(40, 430, 520), pag.clone().add(P(0, .3, 0))], o: { seed: 11, w: 1.6, branches: 11, power: 1.35, strokes: 4 }, shake: [.6, .55] },
    { at: .95, sheet: P(-.6, .5, 1), power: .45 },
    { at: 1.42, bolt: [P(-170, 430, 560), gr(-150, 430)], o: { seed: 23, w: 1.3, branches: 8, power: .85, strokes: 3 }, shake: [.75, .35] },
    { at: 2.28, bolt: [P(190, 430, 520), gr(160, 400)], o: { seed: 31, w: 1.4, branches: 9, power: .95, strokes: 3 } },
    { at: 2.74, bolt: [P(110, 440, 560), pag.clone().add(P(0, .3, 0))], o: { seed: 41, w: 1.9, branches: 13, power: 1.5, strokes: 5 } },
    { at: 18.35, sheet: P(.6, .45, -.5), power: .5 },
    { at: 19.85, bolt: [P(740, 450, -210), gr(700, -150)], o: { seed: 53, w: 1.5, branches: 10, power: .9, strokes: 4 }, shake: [.6, .3] },
    { at: 20.9, sheet: P(.3, .6, -.8), power: .4 },
    { at: 21.62, bolt: [P(-380, 300, 160), P(420, 340, 260)], o: { seed: 61, w: 1.4, branches: 16, power: .95, strokes: 3, horizontal: true, rough: .09 } },
    { at: 22.45, sheet: P(-.4, .7, .6), power: .55 },
    { at: 23.1, bolt: [P(-20, 440, 420), gr(-60, 260)], o: { seed: 71, w: 1.8, branches: 12, power: 1.4, strokes: 5 }, shake: [.4, .7] },
    { at: 23.95, bolt: [P(260, 320, 300), P(-200, 300, 420)], o: { seed: 73, w: 1.0, branches: 10, power: .5, strokes: 2, horizontal: true, rough: .1 } },
    { at: 25.15, sheet: P(.1, .5, -1), power: .5 },
    { at: 26.2, bolt: [P(560, 430, -150), gr(520, -60)], o: { seed: 83, w: 1.4, branches: 9, power: .7, strokes: 4 } },
    { at: 27.35, sheet: P(-.3, .6, -.8), power: .45 },
    { at: 28.15, rift: true, to: gr(-20, -60), o: { seed: 97, w: 2.4, branches: 14, power: 1.6, strokes: 5, col: "#b05aff" }, shake: [.35, .8] } ];
  // more sheet lightning, scattered through the storm shots so the clouds never sit still
  const R = rng(5); for (const [a, b] of [[.3, 3.0], [14.4, 17.2], [17.6, 21.2], [21.5, 24.5], [24.8, 28]]) for (let t = a + R()*.8; t < b; t += 1.1 + R()*1.4) EVENTS.push({ at: t, sheet: P(R() - .5, .4 + R()*.4, R() - .5), power: .18 + R()*.25 });
  EVENTS.sort((x, y) => x.at - y.at); }

/* ---------- the people and the car in the film ---------- */
const ACT = { car: null, rig: null, carLights: false, wheelR: 0 };
function carAt(k, dt){ const C = T.CAR; if (!C.obj) return; const z = lerp(-134, -94, k), x = -148.3, y = G0(x, z), g = C.obj.group;
  g.position.set(x, y, z); g.rotation.set(0, 0, 0); C.p.set(x, 0, z); C.y = y; C.yaw = 0;
  for (const w of C.wheels){ if (w.children[0]) w.children[0].rotation.x += 11.8*dt/.3; } }
function seat(inCar){ const r = ACT.rig; if (!r) return; const C = T.CAR;
  if (inCar){ if (r.group.parent !== C.obj.group){ C.obj.group.add(r.group); const leg = ((r.P || {}).leg || .8); r.group.position.set(-.36, .56 - leg*.78, -.12); r.group.rotation.set(0, 0, 0); } }
  else if (r.group.parent !== scene) scene.add(r.group); }

/* ---------- entering a shot: move the set's attention there, the hour, the weather, who is on screen ---------- */
function enter(s){ F.cur = s; const G = T.G; const [fx, fz] = s.focus;
  if (s.gt !== undefined) G.t = s.gt + Math.max(0, F.t - s.t0); // the train is where the shot needs it, even when you jump in halfway
  G.clock = s.hour; G.clockTarget = undefined; G.timeRuns = false; G.weather = s.wet > .05 ? "rain" : "dry"; G.wetK = s.wet; G.riftK = s.rift ? s.rift(0) : 0;
  T.teleport(fx, fz); T.SHADOW.dirty = true; T.lampStep();
  FIRE.show(!!s.fire); BOLTS.clear(); F.shake = 0;
  const r = ACT.rig; if (r){ if (s.car){ seat(true); r.group.visible = true; } else if (s.kagari){ seat(false); r.group.visible = true; r.group.position.copy(F.kag.p); r.group.rotation.set(0, F.kag.yaw, 0); } else { seat(false); r.group.visible = false; } }
  if (s.car) carAt(0, 0); }

function shotAt(t){ for (const s of SHOTS) if (t < s.t1) return s; return SHOTS[SHOTS.length - 1]; }
let lastT = 0;
F.dbg = { shots: () => SHOTS, events: () => EVENTS, fired: [], fires: () => FIRE.fires, bolts: () => BOLTS.list };
function fire(ev){ F.dbg.fired.push([+ev.at.toFixed(2), ev.sheet ? "sheet" : ev.rift ? "rift bolt" : "bolt"]); if (ev.sheet){ BOLTS.sheet(ev.sheet, ev.power, Math.round(ev.at*100)); return; }
  if (ev.rift){ const rd = P(-.3, .42, -.86).normalize(); BOLTS.strike(cam.position.clone().addScaledVector(rd, 900), ev.to, ev.o); }
  else BOLTS.strike(ev.bolt[0], ev.bolt[1], ev.o);
  if (ev.shake) F.shakeQ.push([ev.at + ev.shake[0], ev.shake[1]]); }
F.shakeQ = [];

/* ---------- the three hooks play.js calls each frame ---------- */
F.pre = dt => { if (!T || !SHOTS.length) return; const G = T.G;
  if (F.phase === "play" && !F.paused){ F.t += dt; if (F.t >= LEN){ F.t = LEN; F.phase = "end"; showBar(true); } }
  const t = F.t, s = shotAt(Math.min(t, LEN - 1e-3)); if (s !== F.cur){ enter(s); lastT = Math.max(lastT, s.t0 - 1e-4); }
  // events between the last frame and this one (none when jumping or warming)
  if (F.phase === "play" || F.phase === "end"){ for (const ev of EVENTS) if (ev.at > lastT && ev.at <= t) fire(ev); }
  lastT = t;
  for (const q of F.shakeQ) if (q[0] <= t && !q.done){ F.shake = Math.max(F.shake, q[1]); q.done = true; } F.shakeQ = F.shakeQ.filter(q => !q.done);
  const k = clamp((t - s.t0)/(s.t1 - s.t0), 0, 1); F.k = k;
  G.clock = s.hourTo !== undefined ? lerp(s.hour, s.hourTo, ioSine(k)) : s.hour; G.clockTarget = undefined; G.wetK = s.wet; G.riftK = s.rift ? s.rift(k) : 0; G.cam = "still";
  T.SKY.U.uFlash.value = 0; // set again in late(), after the env has had its look at the sky
  const sdt = F.paused ? 0 : dt; BOLTS.step(sdt); FIRE.step(sdt, G.t);
  if (s.car) carAt(k, sdt);
  const r = ACT.rig; if (r && r.group.visible) driveRig(r, s.car ? "drive" : "idle", G.t, Math.max(sdt, 1e-3));
  overlay(t); };

const _l = new V3(), _off = new V3();
F.camera = dt => { if (!T || !F.cur) return; const s = F.cur, k = F.k || 0;
  const p = s.cam(k), l = s.look(k); const gy = G0(p.x, p.z) + .35; if (p.y < gy && s.id !== "river") p.y = gy;
  // handheld breath on the low shots, thunder shake when a strike lands close
  const hand = s.id === "rain" || s.id === "storm" || s.id === "fire" ? .03 : s.id === "hero" ? .015 : 0, t = T.G.t;
  _off.set(noise1(t*1.3) - .5, noise1(t*1.1 + 9) - .5, noise1(t*1.2 + 4) - .5).multiplyScalar(hand*2);
  if (F.shake > 0){ F.shake = Math.max(0, F.shake - dt*1.4); const a = F.shake*F.shake*.35; _off.x += (noise1(t*31) - .5)*a; _off.y += (noise1(t*29 + 5) - .5)*a; }
  cam.position.copy(p).add(_off); _l.copy(l).addScaledVector(_off, .5); cam.lookAt(_l);
  if (F.shake > 0) cam.rotateZ((noise1(t*23 + 2) - .5)*F.shake*.02);
  let fov = s.fovTo !== undefined ? lerp(s.fov, s.fovTo, ioSine(k)) : s.fov; if (F.fmt === "reel") fov = Math.min(78, fov*1.38);
  if (Math.abs(cam.fov - fov) > 1e-3){ cam.fov = fov; cam.updateProjectionMatrix(); }
  // the set's attention (shadow box, lamps, grass, walkers) stays on the shot's focus
  const fy = G0(s.focus[0], s.focus[1]); T.CAMR.tgt.set(s.focus[0], fy + 1.4, s.focus[1]); T.PL.p.set(s.focus[0], 0, s.focus[1]); T.PL.y = fy; F.focus3 = T.CAMR.tgt; };

const _fc = new THREE.Color(), _wh = new THREE.Color(.78, .82, 1), _vi = new THREE.Color(.75, .5, 1);
F.late = dt => { if (!T || !F.cur) return; const s = F.cur, R = T.renderer, fl = F.flash, rift = T.G.riftK;
  // per-shot exposure and fog
  R.toneMappingExposure *= (s.exp || 1)*(1 + fl*.55);
  if (scene.fog) scene.fog.density *= s.fog ?? 1; if (TK.FOG && TK.FOG.H) TK.FOG.H.w *= s.fog ?? 1;
  // the flash: moon light swung toward the strike, the sky and clouds lit round it, fog and water brightened
  const col = F.flashRift ? _vi : _wh;
  const mo = T.moon; mo.intensity += fl*3.4; mo.color.lerp(col, clamp(fl*2, 0, 1)); if (fl > .01){ mo.position.copy(mo.target.position).addScaledVector(F.flashDir, 400); }
  T.hemi.intensity += fl*1.5; T.hemi.color.lerp(col, clamp(fl*1.5, 0, 1));
  T.SKY.U.uFlash.value = fl*1.1; T.SKY.U.uFlashDir.value.copy(F.flashDir);
  if (scene.fog) scene.fog.color.lerp(_fc.setRGB(.42, .46, .62), clamp(fl*.8, 0, .8));
  if (TK.FOG && TK.FOG.C) { TK.FOG.C.x += fl*.25; TK.FOG.C.y += fl*.27; TK.FOG.C.z += fl*.35; }
  if (T.WATER && T.WATER.U) T.WATER.U.uSky.value.lerp(_fc.setRGB(.6, .65, .9), clamp(fl, 0, .9));
  FIRE.U.uFlash.value = fl;
  const Po = T.POST; if (Po.bloom) Po.bloom.strength += fl*.55 + (s.fire ? .12 : 0);
  if (Po.lens){ const L = Po.lens.uniforms; L.uDrops.value = s.drops || 0; L.uHal.value += fl*.6; }
  if (Po.grade){ const G = Po.grade.uniforms; G.uBox.value = F.fmt === "reel" ? 0 : 1; if (s.fire) G.uSat.value += .05; } };

/* ---------- fades and the title, drawn over the canvas ---------- */
function overlay(t){ const wh = $("white"), bl = $("black"), tc = $("titlecard"); if (!wh) return;
  let w = 0; w = Math.max(w, sm(2.86, 3.2, t)*(1 - sm(3.2, 3.95, t))); // the last pagoda strike burns out into the morning
  w = Math.max(w, sm(28.55, 28.85, t)*(1 - sm(28.85, 29.3, t)));          // the violet strike, white, then black
  const b = Math.max(1 - sm(0, .12, t), sm(28.95, 29.15, t));
  wh.style.opacity = w.toFixed(3); bl.style.opacity = b.toFixed(3);
  const ti = sm(29.15, 29.95, t); tc.style.opacity = ti.toFixed(3); tc.classList.toggle("show", t > 29.2);
  const pi = $("prog"); if (pi && pi.firstElementChild && pi.firstElementChild.style) pi.firstElementChild.style.width = (t/LEN*100).toFixed(2) + "%"; const tm = $("time"); if (tm) tm.textContent = t.toFixed(1) + " s"; }

/* ---------- controls ---------- */
let barTimer = 0;
function showBar(stay){ const b = $("bar"); if (!b) return; b.classList.remove("away"); clearTimeout(barTimer); if (!stay && F.phase === "play" && !F.paused) barTimer = setTimeout(() => b.classList.add("away"), 2200); }
function note(txt){ const n = $("note"); if (!n) return; n.textContent = txt; n.classList.add("show"); setTimeout(() => n.classList.remove("show"), 2600); }
function setFmt(f){ F.fmt = f; try { history.replaceState(null, "", "?fmt=" + f); } catch (e) {} if (T) T.resize(); else F.view(); $("bwide").classList.toggle("on", f === "wide"); $("breel").classList.toggle("on", f === "reel"); }
function replay(at = 0){ F.t = at; lastT = at; F.cur = null; F.phase = "play"; F.paused = false; F.shakeQ = []; BOLTS.clear(); $("bpause").textContent = "Pause"; showBar(); }
function togglePause(){ if (F.phase === "end"){ replay(0); return; } F.paused = !F.paused; $("bpause").textContent = F.paused ? "Play" : "Pause"; showBar(F.paused); }
function wire(){ $("breplay").onclick = () => replay(0); $("bpause").onclick = togglePause; $("bwide").onclick = () => setFmt("wide"); $("breel").onclick = () => setFmt("reel");
  $("bclean").onclick = () => { document.body.classList.add("clean"); note("H brings the controls back"); };
  addEventListener("keydown", e => { if (e.code === "Space"){ e.preventDefault(); togglePause(); } else if (e.code === "KeyR") replay(0); else if (e.code === "KeyF") setFmt(F.fmt === "wide" ? "reel" : "wide");
    else if (e.code === "KeyH") document.body.classList.toggle("clean"); else if (e.code === "ArrowRight" || e.code === "ArrowLeft"){ const s = shotAt(F.t), i = SHOTS.indexOf(s) + (e.code === "ArrowRight" ? 1 : -1); if (SHOTS[i]) replay(SHOTS[i].t0); } });
  addEventListener("pointermove", () => showBar()); addEventListener("pointerdown", () => showBar());
  const pr = $("prog"); if (pr) pr.onclick = e => { const r = pr.getBoundingClientRect(); replay(clamp((e.clientX - r.left)/r.width, 0, 1)*LEN); };
  $("bwide").classList.toggle("on", F.fmt === "wide"); $("breel").classList.toggle("on", F.fmt === "reel"); }

/* ---------- ready: the town is built. Light the fires, fetch Kagari, warm every shot behind the loading sheet, then roll ---------- */
F.ready = async (handle) => { T = F.T = handle; scene = T.scene; cam = T.cam; TOWN_ = typeof TOWN !== "undefined" ? TOWN : window.TOWN; const steps = $("steps");
  const add = txt => { const li = document.createElement("li"); li.textContent = txt; if (steps) steps.appendChild(li); return li; }, tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  try {
    let li = add("Fire in the yards, storm in the sky"); await tick();
    T.setQuality(T.G.quality === "low" ? "low" : "high");
    FIRE.init(); defineShots();
    // the burning shed in the yards: flames along its roof and out of its north side, a smaller fire of crates in the road
    const roof = roofAt(502.2, -121.3, 30) ?? 8, gy = G0(502, -110); F.dbg.roof = roof;
    const big = FIRE.add({ x: 502, y: roof, z: -121, w: 20, d: 18, light: 7, lx: 501, ly: roof + 2, lz: -108,
      emit: [[495, roof, -126, 2.6], [502, roof, -125, 3.1], [509, roof, -126, 2.4], [496, roof, -117, 2.8], [504, roof, -116, 3.4], [510, roof, -118, 2.2], [497, gy + .2, -111.6, 1.7], [506, gy + .2, -111.8, 1.9]],
      embers: 900, smoke: 46, smokeSize: 9, wind: P(-3.2, 0, 2.2) });
    const small = FIRE.add({ x: 482, y: gy, z: -109.8, w: 4, d: 3, light: 3.2, ly: gy + 1.6, emit: [[482, gy + .1, -109.8, .9], [483.3, gy + .1, -110.5, .7]], embers: 220, smoke: 12, smokeSize: 2.6, wind: P(-2.4, 0, 1.6) });
    // a pile of crates and a barrel under the small fire, charred dark
    { const m = new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: .95 }), g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1);
      for (const [x, y, z, sx, sy, sz, ry] of [[482, .4, -109.8, 1.2, .8, 1, .3], [483.2, .35, -110.6, 1, .7, .9, -.4], [482.6, 1.05, -110.2, .9, .6, .8, .9]]){ const b = new THREE.Mesh(box, m); b.position.set(x, gy + y, z); b.scale.set(sx, sy, sz); b.rotation.y = ry; b.castShadow = true; b.receiveShadow = true; g.add(b); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 14), m); bar.position.set(481, gy + .45, -110.9); g.add(bar); g.name = "film-crates"; scene.add(g); }
    li.classList.add("done");
    li = add("Kagari and the hatchback"); await tick();
    T.setPlayer("kagari"); ACT.rig = T.PL.rig; if (ACT.rig) ACT.rig.group.visible = false;
    if (T.CAR.obj && T.CAR.obj.setState){ T.CAR.obj.setState("lights"); ACT.carLights = true;
      for (const sx of [-.56, .56]){ const s = FX.sprite(FX.glowTex(), "#fff2d8", 2.2); s.material.color.multiplyScalar(2.6); s.position.set(sx, .72, 1.95); s.material.depthWrite = false; T.CAR.obj.group.add(s); }
      for (const sx of [-.6, .6]){ const s = FX.sprite(FX.glowTex(), "#ff2a1a", .9); s.material.color.multiplyScalar(1.6); s.position.set(sx, .8, -1.85); T.CAR.obj.group.add(s); } }
    li.classList.add("done");
    li = add("Lighting every shot once"); await tick();
    // warm: a bolt, the fires and each shot drawn once behind the sheet, so no shader or shadow is built mid-film
    FIRE.show(true); BOLTS.warm(); try { T.renderer.compile(scene, cam); } catch (e) {}
    F.phase = "warm"; for (const s of SHOTS){ F.t = s.t0 + .02; await new Promise(r => requestAnimationFrame(() => r())); await new Promise(r => requestAnimationFrame(() => r())); }
    BOLTS.clear(); li.classList.add("done");
    wire(); setFmt(F.fmt); replay(F.startAt || 0); const ld = $("load"); if (ld) ld.classList.add("gone");
  } catch (e) { console.error(e); add("The film couldn't start: " + (e && e.message || e)).classList.add("err"); } };

// how high the roof is at (x, z): a ray down through the town's meshes near that spot
function roofAt(x, z, r){ const town = scene.getObjectByName("town"); if (!town) return null; const c = [], sp = new THREE.Sphere(); town.updateMatrixWorld(true);
  town.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sp.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    if (Math.hypot(sp.center.x - x, sp.center.z - z) < sp.radius + r) c.push(o); });
  const rc = new THREE.Raycaster(new V3(x, 150, z), new V3(0, -1, 0), 0, 300); let best = null;
  for (const [dx, dz] of [[0, 0], [-5, -4], [5, 4], [-5, 4], [5, -4]]){ rc.ray.origin.set(x + dx, 150, z + dz); const h = rc.intersectObjects(c, false)[0]; if (h && (best === null || h.point.y > best)) best = h.point.y; }
  return best !== null && best > G0(x, z) + 2 ? best : null; }
})();
