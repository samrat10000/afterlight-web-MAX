/* Headless check for the lab and the town: runs a page's own scripts in a Node vm with real three.js geometry,
   a stubbed DOM and a stubbed renderer (no WebGL, so nothing is drawn and no shader is compiled).
   Usage: node tools/headless.js city|lab <path to an unpacked three@0.128.0 npm package> [seconds]
   Get the package with: npm pack three@0.128.0 && tar xzf three-0.128.0.tgz  (gives ./package) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const which = process.argv[2] || "city", THREEPKG = process.argv[3] || "/tmp/t128/package", SECS = +(process.argv[4] || 20);
const root = path.join(__dirname, "..", which), html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const noop = () => {}, errors = [], warns = [];
const ctx2d = new Proxy({}, { get(t, k){ if (k in t) return t[k]; if (k === "measureText") return () => ({ width: 10 });
  if (k === "getImageData") return (x, y, w, h) => ({ data: new Uint8ClampedArray(w*h*4), width: w, height: h });
  if (k === "createImageData") return (w, h) => ({ data: new Uint8ClampedArray(w*h*4), width: w, height: h });
  if (/^create(Linear|Radial|Conic)Gradient$/.test(k)) return () => ({ addColorStop: noop }); if (k === "createPattern") return () => ({}); return noop; }, set(t, k, v){ t[k] = v; return true; } });
function mkEl(tag){ const e = { tagName: (tag || "div").toUpperCase(), value: "", style: { setProperty(){}, removeProperty(){} }, dataset: {}, hidden: false, textContent: "", innerHTML: "", width: 300, height: 150, children: [], childNodes: [], options: [],
  classList: { _s: new Set(), add(c){ this._s.add(c); }, remove(c){ this._s.delete(c); }, toggle(c, on){ (on ?? !this._s.has(c)) ? this._s.add(c) : this._s.delete(c); }, contains(c){ return this._s.has(c); } },
  getContext: () => ctx2d, setAttribute: noop, getAttribute: () => null, removeAttribute: noop, addEventListener: noop, removeEventListener: noop, appendChild(c){ this.children.push(c); return c; }, append(){}, prepend(){}, insertBefore(c){ return c; }, removeChild(c){ return c; }, remove: noop, replaceChildren: noop,
  querySelector: () => mkEl(), querySelectorAll: () => [], closest: () => null, focus: noop, blur: noop, click: noop, scrollIntoView: noop, setPointerCapture: noop, releasePointerCapture: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }),
  toDataURL: () => "", toBlob: noop, get firstElementChild(){ return mkEl(); }, get offsetWidth(){ return 1; }, get clientWidth(){ return 800; }, get clientHeight(){ return 600; }, onclick: null };
  return e; }
const els = {};
const rafs = []; let now = 0;
const document = { getElementById: id => els[id] || (els[id] = mkEl(/^(c|canvas|view|gl)$/.test(id) ? "canvas" : "div")), createElement: t => mkEl(t), createElementNS: (n, t) => mkEl(t), body: mkEl("body"), documentElement: mkEl("html"), head: mkEl("head"),
  querySelector: () => mkEl(), querySelectorAll: () => [], addEventListener: noop, removeEventListener: noop, fonts: { ready: Promise.resolve(), load: () => Promise.resolve() }, hidden: false, visibilityState: "visible" };
const g = { console: { log: console.log, warn: (...a) => { warns.push(a.join(" ")); }, error: (...a) => { errors.push(a.map(x => x && x.stack || x).join(" ")); }, info: noop, debug: noop },
  document, Math, Date, JSON, Promise, Map, Set, WeakMap, WeakSet, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Uint8ClampedArray, Float64Array, ArrayBuffer, DataView, Array, Object, Number, String, Boolean, Symbol, Error, TypeError, RangeError, RegExp, Reflect, Proxy,
  parseInt, parseFloat, isNaN, isFinite, Infinity, NaN, encodeURIComponent, decodeURIComponent, btoa: s => Buffer.from(s).toString("base64"), atob: s => Buffer.from(s, "base64").toString(),
  setTimeout: (f, ms) => { Promise.resolve().then(f); return 0; }, clearTimeout: noop, setInterval: () => 0, clearInterval: noop, queueMicrotask,
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, performance: { now: () => now }, requestAnimationFrame: f => { rafs.push(f); return rafs.length; }, cancelAnimationFrame: noop,
  addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }), localStorage: { _m: {}, getItem(k){ return this._m[k] ?? null; }, setItem(k, v){ this._m[k] = String(v); } },
  navigator: { userAgent: "node", clipboard: { writeText: () => Promise.resolve() } }, location: { search: "", hash: "", href: "http://x/" }, history: { replaceState: noop }, Image: class { set src(v){ setTimeout(() => this.onload && this.onload()); } },
  MutationObserver: class { observe(){} disconnect(){} }, ResizeObserver: class { observe(){} disconnect(){} }, IntersectionObserver: class { observe(){} disconnect(){} }, HTMLCanvasElement: class {}, ImageData: class {}, Blob: class {}, URL: { createObjectURL: () => "blob:x", revokeObjectURL: noop }, getComputedStyle: () => ({ getPropertyValue: () => "" }) };
g.__hr = () => Number(process.hrtime.bigint())/1e6; g.__times = []; g.window = g; g.self = g; g.globalThis = g; vm.createContext(g);
const run = (file, code) => vm.runInContext(code, g, { filename: file });
const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
for (const s of srcs){ let file;
  if (/three\.min\.js$/.test(s)) file = path.join(THREEPKG, "build/three.min.js");
  else if (/examples\/js\//.test(s)) file = path.join(THREEPKG, "examples/js", s.split("examples/js/")[1]);
  else if (/^https?:/.test(s)) { console.log("skip", s); continue; } else file = path.join(root, s);
  if (!fs.existsSync(file)){ console.log("missing", s); continue; }
  if (/three\.min\.js$/.test(s)){ run(file, fs.readFileSync(file, "utf8"));
    const T = g.THREE, props = new WeakMap();
    T.WebGLRenderer = class { constructor(o){ this.domElement = (o && o.canvas) || mkEl("canvas"); this.shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false, renders: 0, render(lights, scene, cam){ if (!this.enabled) return; if (this.autoUpdate === false && this.needsUpdate === false) return; this.renders++; const L = lights[0]; if (L && L.shadow){ if (!L.shadow.map) L.shadow.map = new T.WebGLRenderTarget(L.shadow.mapSize.x, L.shadow.mapSize.y); L.shadow.updateMatrices(L); let n = 0, tr = 0; const fr = L.shadow.getFrustum(); const walk = o => { if (o.visible === false) return; if (o.isMesh && o.castShadow && (!o.frustumCulled || fr.intersectsObject(o))){ n++; const gg = o.geometry; tr += (gg.index ? gg.index.count : gg.attributes.position.count)/3*(o.isInstancedMesh ? o.count : 1); } for (const c of o.children) walk(c); }; walk(scene); this.casterCalls = (this.casterCalls || 0) + n; this.casterTris = (this.casterTris || 0) + tr; } this.needsUpdate = false; } }; this.capabilities = { isWebGL2: true, getMaxAnisotropy: () => 8, maxTextureSize: 8192 };
        this.info = { programs: [], render: { calls: 0, triangles: 0 }, memory: {} }; this.properties = { get: m => { if (!props.has(m)) props.set(m, {}); return props.get(m); } }; this.autoClear = true; this.outputEncoding = 3000; this.toneMapping = 0; this.toneMappingExposure = 1; this.pr = 1; this.w = 1440; this.h = 900; this._rt = null; this.extensions = { get: () => null, has: () => false }; this.state = { buffers: { stencil: { setTest(){}, setFunc(){}, setOp(){}, setLocked(){}, setClear(){} }, color: { setLocked(){}, setMask(){} }, depth: { setLocked(){}, setMask(){} } } }; }
      setPixelRatio(p){ this.pr = p; } getPixelRatio(){ return this.pr; } setSize(w, h){ this.w = w; this.h = h; } getSize(v){ return v.set(this.w, this.h); } getDrawingBufferSize(v){ return v.set(this.w*this.pr, this.h*this.pr); }
      setClearColor(){} getClearColor(c){ return c ? c.set(0) : new T.Color(); } getClearAlpha(){ return 1; } setClearAlpha(){} clear(){} clearDepth(){} setRenderTarget(t){ this._rt = t; } getRenderTarget(){ return this._rt; } setScissorTest(){} setViewport(){} setScissor(){}
      render(scene, camera){ this.info.render.calls++; if (scene && scene.isScene && this.shadowMap.enabled){ const ls = []; scene.traverseVisible(o => { if (o.isDirectionalLight && o.castShadow) ls.push(o); }); if (ls.length) this.shadowMap.render(ls, scene, camera); } if (scene && scene.isScene){ scene.updateMatrixWorld(); if (camera.parent === null) camera.updateMatrixWorld(); scene.traverseVisible(o => { if (o.onBeforeRender && o.isMesh) {} }); } }
      compile(){} dispose(){} getContext(){ return { getExtension: () => null, getParameter: () => 0 }; } readRenderTargetPixels(rt, x, y, w, h, buf){ buf.fill(+(process.env.PROBE_LUM || 128)); } initTexture(){} copyFramebufferToTexture(){} getActiveCubeFace(){ return 0; } getActiveMipmapLevel(){ return 0; } resetState(){} forceContextLoss(){} };
    T.PMREMGenerator = class { constructor(){} fromScene(){ return { texture: new T.Texture(), dispose(){} }; } fromEquirectangular(){ return { texture: new T.Texture(), dispose(){} }; } fromCubemap(){ return { texture: new T.Texture(), dispose(){} }; } compileEquirectangularShader(){} compileCubemapShader(){} dispose(){} };
    continue; }
  try { run(file, fs.readFileSync(file, "utf8")); } catch (e) { errors.push(s + ": " + (e.stack || e)); }
  if (s === "js/town.js" && which === "city") run("time-steps", `{ const s0 = TOWN.steps; const vc = () => { let v = 0; for (const tl of TOWN.tiles.values()){ for (const k in tl.b) v += tl.b[k].vn; for (const k in tl.glow) v += tl.glow[k].vn; } return v; };
    TOWN.steps = () => s0().map(([n, f]) => [n, () => { const t = __hr(), v0 = vc(); f(); __times.push([n, Math.round(__hr() - t), Math.round((vc() - v0)/1e3) + "k verts"]); }]); }`);
}
(async () => {
  const frame = async (dt = 1/60) => { now += dt*1000; const list = rafs.splice(0); for (const f of list){ try { f(now); } catch (e) { errors.push("frame: " + (e.stack || e)); } } await new Promise(r => setImmediate(r)); };
  for (let i = 0; i < 400 && !(g.TOWNPLAY && g.TOWNPLAY.G.mode !== "load") && !(which === "lab"); i++) await frame();
  const T = g.TOWNPLAY, report = { page: which, errors, warns: warns.slice(0, 12) };
  { // speed pass: the patched surface shader still assembles (both ways), and what the baked noise texture costs to make
    const TKg = vm.runInContext("TK", g), TH = g.THREE, m = TKg.M.matte, sh = () => ({ uniforms: {}, vertexShader: TH.ShaderLib.standard.vertexShader, fragmentShader: TH.ShaderLib.standard.fragmentShader });
    const a = sh(); m.onBeforeCompile(a); const k1 = m.customProgramCacheKey(); TKg.LOOK.baked = false; const b0 = sh(); m.onBeforeCompile(b0); const k0 = m.customProgramCacheKey(); TKg.LOOK.baked = true;
    const t0 = g.__hr(); TKg._noiseTex = null; const tx = TKg.noiseTex(), ms = Math.round(g.__hr() - t0), d = tx.image.data; let s0 = 0, s1 = 0; for (let i = 0; i < d.length; i += 4){ s0 += d[i]; s1 += d[i + 1]; }
    const inc = ["lk_surface(cc)", "lk_perturb(", "roughnessFactor = clamp(gR"]; report.bake = { bakedDefine: a.fragmentShader.includes("#define LK_BAKED"), plainHasNoDefine: !b0.fragmentShader.includes("#define LK_BAKED"),
      patchesApplied: inc.every(s => a.fragmentShader.includes(s) && b0.fragmentShader.includes(s)), uniform: !!a.uniforms.uLkNoise, cacheKeys: [k1, k0], textureMs: ms, meanR: +(s0/(d.length/4)/255).toFixed(3), meanG: +(s1/(d.length/4)/255).toFixed(3) }; }
  if (T){ // play: walk, run the clock, rain at night, map jump, drive, rift, lighter quality, cinematic cameras
    T.startPlay(); for (let i = 0; i < 60; i++) await frame();
    T.G.keys.KeyW = true; let pd = 0, ps = 0; for (let i = 0; i < 120; i++){ await frame(); if (T.VIEW){ pd += T.VIEW.drawn; ps += T.VIEW.skipped; } } T.G.keys.KeyW = false;
    T.setHour(22.3); T.setWeather("rain"); for (let i = 0; i < SECS*20; i++) await frame(1/20);
    for (const c of ["low", "drone", "still", "shoulder", "follow"]){ T.setCam(c); for (let i = 0; i < 30; i++) await frame(); }
    T.teleport(190, -101); for (let i = 0; i < 30; i++) await frame();
    T.toggleCar(); T.teleport(T.CAR.p.x, T.CAR.p.z); T.toggleCar(); T.G.keys.KeyW = true; for (let i = 0; i < 90; i++) await frame(); T.G.keys.KeyW = false;
    T.setWeather("rift"); T.setHour(17.4); for (let i = 0; i < 120; i++) await frame(1/20);
    T.setQuality("low"); for (let i = 0; i < 60; i++) await frame(); T.setQuality("high"); for (let i = 0; i < 30; i++) await frame();
    // cost: build time per step, town geometry size, what one frame would draw and shadow from a few views
    { const TW0 = vm.runInContext("TOWN", g), TH = g.THREE, cam = T.cam, frus = new TH.Frustum(), m4 = new TH.Matrix4(), sph = new TH.Sphere();
      let verts = 0, bytes = 0; T.scene.traverse(o => { if (o.isMesh && o.geometry){ const a = o.geometry.attributes; if (a.position) verts += a.position.count*(o.isInstancedMesh ? 1 : 1); for (const k in a) bytes += a[k].array.byteLength; if (o.geometry.index) bytes += o.geometry.index.array.byteLength; } });
      const views = [["street", 20, -40, 1.7, 0], ["square", 46, -33, 1.7, 2], ["station", 0, 30, 1.7, 3], ["drone", 0, -60, 90, 1]], vr = {};
      for (const [nm, x, z, y, ry] of views){ T.teleport(x, z); for (let i = 0; i < 20; i++) await frame(); cam.updateMatrixWorld(); m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(m4);
        let draw = 0, tri = 0, caster = 0, ctri = 0, people = 0, peopleSeen = 0; const sc = T.sun, sf = new TH.Frustum();
        if (sc){ sc.shadow.updateMatrices(sc); sf.setFromProjectionMatrix(new TH.Matrix4().multiplyMatrices(sc.shadow.camera.projectionMatrix, sc.shadow.camera.matrixWorldInverse)); }
        T.scene.traverseVisible(o => { if (!o.isMesh || !o.geometry) return; const gg = o.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); sph.copy(gg.boundingSphere).applyMatrix4(o.matrixWorld);
          const tc = (gg.index ? gg.index.count : gg.attributes.position.count)/3*(o.isInstancedMesh ? o.count : 1);
          if (!o.frustumCulled || o.isInstancedMesh || frus.intersectsSphere(sph)){ draw++; tri += tc; } if (o.castShadow && sc && (o.isInstancedMesh || sf.intersectsSphere(sph))){ caster++; ctri += tc; } });
        vr[nm] = { draws: draw, tris: Math.round(tri/1e3) + "k", shadowCasters: caster, shadowTris: Math.round(ctri/1e3) + "k" }; }
      // shadow work per frame: meshes drawn into the shadow map, with the cache off (as Version 6) and on (speed pass)
      const smr = T.renderer.shadowMap, shadowPerFrame = {}; T.teleport(20, -40); for (let i = 0; i < 30; i++) await frame();
      for (const mode of ["version6", "shadowCache", "shadowCacheAndPeopleSkip"]){ if (T.VIEW) T.VIEW.on = mode === "shadowCacheAndPeopleSkip"; if (T.SHADOW){ if (mode === "version6"){ T.SHADOW.on = false; smr.autoUpdate = true; } else if (!T.SHADOW.on) T.SHADOW.init(); }
        for (let i = 0; i < 20; i++) await frame(); smr.casterCalls = 0; smr.casterTris = 0; const c0 = T.SHADOW ? T.SHADOW.captures : 0; T.G.keys.KeyW = true; let pd = 0, ps = 0; for (let i = 0; i < 120; i++){ await frame(); if (T.VIEW){ pd += T.VIEW.drawn; ps += T.VIEW.skipped; } } T.G.keys.KeyW = false;
        shadowPerFrame[mode] = { meshesPerFrame: Math.round(smr.casterCalls/120), trianglesPerFrame: Math.round(smr.casterTris/120/1e3) + 'k', townRedrawsIn120Frames: T.SHADOW ? T.SHADOW.captures - c0 : null, restorePatches: T.SHADOW ? T.SHADOW.quads : null, peoplePosedAndDrawn: Math.round(pd/120), peopleSkipped: Math.round(ps/120) }; }
      if (T.SHADOW && T.SHADOW.on){ const c0 = T.SHADOW.captures, tr = T.G.timeRuns; T.G.timeRuns = true; for (let i = 0; i < 600; i++) await frame(); const run = T.SHADOW.captures - c0; T.G.timeRuns = tr;
        const c1 = T.SHADOW.captures; T.setHour && T.setHour(17.5); for (let i = 0; i < 300; i++) await frame(); shadowPerFrame.townRedraws = { clockRunning10s: run, pickingNewHour5s: T.SHADOW.captures - c1, standingStill: shadowPerFrame.shadowCache.townRedrawsIn120Frames }; }
      report.probe = { tries: T.PROBE.tries, last: T.PROBE.last, fixes: T.PROBE.fixes, envSafe: T.ENV.safe, envSkyEncoded: /linearToOutputTexel/.test(T.ENV.skyEnvM.fragmentShader) };
      report.cost = { shadowPerFrame, buildMs: g.__times, buildTotalMs: g.__times.reduce((a, b) => a + b[1], 0), townVerts: verts, geometryMB: +(bytes/1048576).toFixed(1), views: vr }; }
    // Version 6 checks: walk-in rooms are open along their paths, and platform waiters board a standing train
    const TW = g.TOWN || vm.runInContext("typeof TOWN !== 'undefined' ? TOWN : null", g), hit = (x, z) => (TW.coll || []).some(b => x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3 && b.y0 < 1.5);
    const walk = (o, pts) => { const bad = []; for (let i = 1; i < pts.length; i++){ const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; for (let k = 0; k <= 20; k++){ const lx = ax + (bx - ax)*k/20, lz = az + (bz - az)*k/20, wx = o[0] - lz, wz = o[1] + lx; if (hit(wx, wz)) { bad.push([lx.toFixed(1), lz.toFixed(1)]); break; } } } return bad.length ? bad : "open"; };
    const paths = { bathhouse: walk([-72.5, -103], [[0, 2], [0, -1.2], [-3.65, -1.4], [-3.65, -5], [-3.9, -7], [-3.9, -10.2], [-2, -10.2]]), garage: walk([196, -101], [[3.4, 2.4], [2.6, 0], [2, -2], [2, -9], [5.0, -9.5], [5.0, -12], [6.2, -12.4]]) };
    if (T.PL.inCar) T.toggleCar(); for (let i = 0; i < 5; i++) await frame(); T.teleport(TW.poi.bathIn.x, TW.poi.bathIn.z); for (let i = 0; i < 10; i++) await frame(); const inBath = [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1), T.placeNow];
    T.teleport(TW.poi.garageIn.x, TW.poi.garageIn.z); for (let i = 0; i < 10; i++) await frame(); const inGarage = [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1), T.placeNow];
    // Kagari's home: in at the genkan, a real walk (keys and camera, the player's own physics) through every room, out to the garden, up the stair to Mina's room and onto the balcony
    let inHome = null, homeWalk = null; if (TW.poi.homeIn){ const HO = [-245, 77], hw = (lx, lz) => [HO[0] - lz, HO[1] + lx];
      T.toggleMap(false); T.teleport(TW.poi.homeIn.x, TW.poi.homeIn.z); for (let i = 0; i < 10; i++) await frame(); inHome = [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1), T.PL.y.toFixed(2), T.placeNow]; homeWalk = [];
      const route = [["genkan step", 3.8, -1.3], ["hall", 3.8, -2.4], ["living", 2.15, -2.45], ["living front", 2.15, -1.0], ["living", .2, -1.2], ["living", -.2, -2.2], ["Kagari's room", -1.2, -2.2], ["Kagari's room", -3.0, -2.0], ["engawa", -4.4, -2.0], ["engawa", -4.4, -2.5], ["garden stone", -5.4, -2.5], ["engawa", -4.4, -2.5], ["engawa", -4.4, -2.0], ["Kagari's room", -1.2, -2.2], ["living", -.2, -2.2], ["living", -.1, -3.6], ["living", .9, -4.3], ["kitchen", .9, -5.6], ["kitchen", 1.9, -5.8], ["passage", 3.2, -5.8], ["passage", 3.2, -3.15], ["foot of stair", 4.3, -3.15], ["top of stair", 4.3, -7.4], ["Mina's room", 2.5, -6.5], ["Mina's room", 1.8, -3.0], ["balcony", 1.8, -1.2]];
      for (const [nm, lx, lz] of route){ const [tx, tz] = hw(lx, lz); let ok = false; for (let i = 0; i < 300; i++){ const dx = tx - T.PL.p.x, dz = tz - T.PL.p.z; if (Math.hypot(dx, dz) < .3){ ok = true; break; } T.CAMR.yaw = Math.atan2(dx, dz); T.G.keys.KeyW = true; await frame(1/30); }
        T.G.keys.KeyW = false; for (let i = 0; i < 6; i++) await frame(1/30); homeWalk.push([nm, ok ? "ok" : "stuck at " + ((HO[1] - 0, T.PL.p.z - HO[1]).toFixed(1)) + "," + (HO[0] - T.PL.p.x).toFixed(1), +T.PL.y.toFixed(2)]); if (!ok) break; } }
    // the sky from Kagari's futon: rays from his pillow up through the roof window and out through the garden glass must reach open sky
    let homeSky = null; if (TW.poi.homeIn){ const TH = g.THREE, o = new TH.Vector3(-245 - (-1.7), .45 + .35, 77 + (-3.3)), near = []; T.scene.updateMatrixWorld(true);
      T.scene.traverse(m => { if (!m.isMesh || m.isInstancedMesh || !m.geometry || m.renderOrder === 3) return; /* glass lets the sky through */ const gg = m.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); const sp = gg.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (sp.center.distanceTo(o) < sp.radius + 60) near.push(m); });
      const rc = new TH.Raycaster(); homeSky = {}; for (const [nm, d] of [["straight up", [0, 1, 0]], ["up toward the garden", [0, 1, -.45]], ["up toward the street", [-.3, 1, 0]], ["up toward his feet", [.3, 1, 0]], ["out through the garden glass", [0, .6, -1]], ["level out to the garden", [0, .25, -1]]]){
        rc.set(o, new TH.Vector3(...d).normalize()); rc.far = 400; const h = rc.intersectObjects(near, false)[0]; homeSky[nm] = h ? "blocked at " + h.distance.toFixed(1) + " m" : "sky"; } }
    // every window and glass door seen from inside: a level ray out through each pane (beside the middle bar) must get well past the wall
    let homeWindows = null, homeViews = null; if (TW.poi.homeIn){ const TH = g.THREE, P = (x, y, z) => new TH.Vector3(-245 - z, y, 77 + x), D = (x, y, z) => new TH.Vector3(-z, y, x).normalize(), all = [];
      T.scene.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry && m.renderOrder !== 3 && m.visible){ const gg = m.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere(); const sp = gg.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (sp.center.distanceTo(P(0, 2, -4)) < sp.radius + 14) all.push(m); } });
      const rc = new TH.Raycaster(); homeWindows = {};
      for (const [nm, o, d, wd] of [["Mina's street window, left", [.45, 4.35, -2.6], [0, 0, 1], .53], ["the balcony door", [1.8, 4.25, -2.6], [0, 0, 1], .53], ["Mina's street window, right", [3.02, 4.35, -2.6], [0, 0, 1], .53],
        ["Mina's back window", [4.42, 4.4, -8.3], [0, 0, -1], .63], ["Mina's desk window", [.1, 4.5, -5.05], [-1, 0, 0], .7], ["Mina's stair-side window", [4.3, 3.95, -4.72], [1, 0, 0], .63],
        ["Kagari's street window", [-2.3, 1.75, -.8], [0, 0, 1], .73], ["Kagari's small window", [-4.3, 1.75, -.8], [0, 0, 1], .73], ["the living room window", [1.45, 1.75, -.8], [0, 0, 1], .73],
        ["the kitchen back window", [-2.62, 1.85, -8.0], [0, 0, -1], .93], ["the kitchen side-back window", [1.35, 1.85, -8.0], [0, 0, -1], .93], ["the hall window", [4.3, 1.85, -2.75], [1, 0, 0], .63], ["the garden glass wall", [-4.4, 1.3, -2.6], [-1, 0, 0], .53]]){
        rc.set(P(...o), D(...d)); rc.far = 60; const h = rc.intersectObjects(all, false)[0]; homeWindows[nm] = !h || h.distance > wd + .25 ? "clear" + (h ? " (first thing outside at " + h.distance.toFixed(1) + " m" + (h.distance < 2 ? ", #" + (h.object.material && h.object.material.color ? h.object.material.color.getHexString() : "?") + " at y " + h.point.y.toFixed(2) : "") + ")" : "") : "blocked at " + h.distance.toFixed(2) + " m by " + (h.object.material && h.object.material.color ? "#" + h.object.material.color.getHexString() : "?"); }
      // the views: each must run and keep the camera somewhere sensible
      homeViews = {}; const spots = [["Kagari's room", [-2.3, -2.2]], ["Mina's room", [1.8, -4.0]], ["the balcony", [1.8, -1.2]]];
      for (const [rn, [lx, lz]] of spots){ const w = P(lx, 0, lz); T.teleport(w.x, w.z); if (rn !== "Kagari's room"){ T.PL.y = rn === "the balcony" ? 3.25 : 3.0; } for (let i = 0; i < 4; i++) await frame(1/30);
        for (const v of ["follow", "shoulder", "low", "drone", "still", "eyes", "high", "corner"]){ T.setCam(v); for (let i = 0; i < 12; i++) await frame(1/30); const c = T.cam.position;
          homeViews[rn + " / " + v] = [c.x, c.y, c.z].every(Number.isFinite) ? "cam " + (c.y - T.PL.y).toFixed(2) + " m over the floor" + (v === "corner" && T.CAMR.corner ? ", in " + T.CAMR.corner.room.n : "") : "bad camera"; }
        T.setCam("follow"); } }
    T.teleport(0, TW.RAIL.z1 + 6); const W = T.STAFF.filter(s => s.role === "waiting"); let seenBoard = 0, seenGone = 0, back = 0;
    for (let i = 0; i < 260*20; i++){ await frame(1/20); if (i % 20 === 0){ seenBoard = Math.max(seenBoard, W.filter(s => s.st === "board").length); seenGone = Math.max(seenGone, W.filter(s => s.st === "gone").length); } }
    back = W.filter(s => s.st === "wait").length;
    report.v6 = { street: TW.street, paths, inBath, inGarage, inHome, homeWalk, homeSky, homeWindows, homeViews, waiters: W.length, maxWalkingToTrain: seenBoard, maxAboard: seenGone, waitingAtEnd: back, staff: T.STAFF.length };
    let meshes = 0, tris = 0; T.scene.traverse(o => { if (o.isMesh){ meshes++; const g2 = o.geometry; tris += (g2.index ? g2.index.count : (g2.attributes.position ? g2.attributes.position.count : 0))/3*(o.isInstancedMesh ? o.count : 1); } });
    Object.assign(report, { mode: T.G.mode, quality: T.G.quality, place: T.placeNow, player: [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1)], meshes, triangles: Math.round(tris), fog: vm.runInContext("typeof TK !== 'undefined' && TK.FOG ? TK.FOG.H : null", g), extra: T.v6 ? T.v6() : null });
  } else { for (let i = 0; i < 200; i++) await frame(); report.models = vm.runInContext("typeof MODELS !== 'undefined' ? Object.keys(MODELS).length : '?'", g); report.homeModels = vm.runInContext(`(typeof MODELS !== 'undefined' ? MODELS : []).filter(m => /^phome/.test(m.id)).map(m => { try { const r = m.build(), g0 = r.group || r; let n = 0, v = 0; g0.traverse(o => { if (o.isMesh){ n++; v += o.geometry.attributes.position.count; } }); const b = new THREE.Box3().setFromObject(g0); return [m.id, m.num, n + " meshes", Math.round(v/1e3) + "k verts", [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(q => +q.toFixed(1))]; } catch (e) { return [m.id, "error " + e.message]; } })`, g); if (g.LAB && g.LAB.test) report.lab = await g.LAB.test(frame); }
  console.log(JSON.stringify(report, null, 1)); process.exit(errors.length ? 1 : 0);
})();
