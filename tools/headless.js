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
g.window = g; g.self = g; g.globalThis = g; vm.createContext(g);
const run = (file, code) => vm.runInContext(code, g, { filename: file });
const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
for (const s of srcs){ let file;
  if (/three\.min\.js$/.test(s)) file = path.join(THREEPKG, "build/three.min.js");
  else if (/examples\/js\//.test(s)) file = path.join(THREEPKG, "examples/js", s.split("examples/js/")[1]);
  else if (/^https?:/.test(s)) { console.log("skip", s); continue; } else file = path.join(root, s);
  if (!fs.existsSync(file)){ console.log("missing", s); continue; }
  if (/three\.min\.js$/.test(s)){ run(file, fs.readFileSync(file, "utf8"));
    const T = g.THREE, props = new WeakMap();
    T.WebGLRenderer = class { constructor(o){ this.domElement = (o && o.canvas) || mkEl("canvas"); this.shadowMap = { enabled: false, type: 0 }; this.capabilities = { isWebGL2: true, getMaxAnisotropy: () => 8, maxTextureSize: 8192 };
        this.info = { programs: [], render: { calls: 0, triangles: 0 }, memory: {} }; this.properties = { get: m => { if (!props.has(m)) props.set(m, {}); return props.get(m); } }; this.autoClear = true; this.outputEncoding = 3000; this.toneMapping = 0; this.toneMappingExposure = 1; this.pr = 1; this.w = 1440; this.h = 900; this._rt = null; this.extensions = { get: () => null, has: () => false }; this.state = { buffers: { stencil: { setTest(){}, setFunc(){}, setOp(){}, setLocked(){}, setClear(){} }, color: { setLocked(){}, setMask(){} }, depth: { setLocked(){}, setMask(){} } } }; }
      setPixelRatio(p){ this.pr = p; } getPixelRatio(){ return this.pr; } setSize(w, h){ this.w = w; this.h = h; } getSize(v){ return v.set(this.w, this.h); } getDrawingBufferSize(v){ return v.set(this.w*this.pr, this.h*this.pr); }
      setClearColor(){} getClearColor(c){ return c ? c.set(0) : new T.Color(); } getClearAlpha(){ return 1; } setClearAlpha(){} clear(){} clearDepth(){} setRenderTarget(t){ this._rt = t; } getRenderTarget(){ return this._rt; } setScissorTest(){} setViewport(){} setScissor(){}
      render(scene, camera){ this.info.render.calls++; if (scene && scene.isScene){ scene.updateMatrixWorld(); if (camera.parent === null) camera.updateMatrixWorld(); scene.traverseVisible(o => { if (o.onBeforeRender && o.isMesh) {} }); } }
      compile(){} dispose(){} getContext(){ return { getExtension: () => null, getParameter: () => 0 }; } readRenderTargetPixels(){} initTexture(){} copyFramebufferToTexture(){} getActiveCubeFace(){ return 0; } getActiveMipmapLevel(){ return 0; } resetState(){} forceContextLoss(){} };
    T.PMREMGenerator = class { constructor(){} fromScene(){ return { texture: new T.Texture(), dispose(){} }; } fromEquirectangular(){ return { texture: new T.Texture(), dispose(){} }; } fromCubemap(){ return { texture: new T.Texture(), dispose(){} }; } compileEquirectangularShader(){} compileCubemapShader(){} dispose(){} };
    continue; }
  try { run(file, fs.readFileSync(file, "utf8")); } catch (e) { errors.push(s + ": " + (e.stack || e)); }
}
(async () => {
  const frame = async (dt = 1/60) => { now += dt*1000; const list = rafs.splice(0); for (const f of list){ try { f(now); } catch (e) { errors.push("frame: " + (e.stack || e)); } } await new Promise(r => setImmediate(r)); };
  for (let i = 0; i < 400 && !(g.TOWNPLAY && g.TOWNPLAY.G.mode !== "load") && !(which === "lab"); i++) await frame();
  const T = g.TOWNPLAY, report = { page: which, errors, warns: warns.slice(0, 12) };
  if (T){ // play: walk, run the clock, rain at night, map jump, drive, rift, lighter quality, cinematic cameras
    T.startPlay(); for (let i = 0; i < 60; i++) await frame();
    T.G.keys.KeyW = true; for (let i = 0; i < 120; i++) await frame(); T.G.keys.KeyW = false;
    T.setHour(22.3); T.setWeather("rain"); for (let i = 0; i < SECS*20; i++) await frame(1/20);
    for (const c of ["low", "drone", "still", "shoulder", "follow"]){ T.setCam(c); for (let i = 0; i < 30; i++) await frame(); }
    T.teleport(190, -101); for (let i = 0; i < 30; i++) await frame();
    T.toggleCar(); T.teleport(T.CAR.p.x, T.CAR.p.z); T.toggleCar(); T.G.keys.KeyW = true; for (let i = 0; i < 90; i++) await frame(); T.G.keys.KeyW = false;
    T.setWeather("rift"); T.setHour(17.4); for (let i = 0; i < 120; i++) await frame(1/20);
    T.setQuality("low"); for (let i = 0; i < 60; i++) await frame(); T.setQuality("high"); for (let i = 0; i < 30; i++) await frame();
    // Version 6 checks: walk-in rooms are open along their paths, and platform waiters board a standing train
    const TW = g.TOWN || vm.runInContext("typeof TOWN !== 'undefined' ? TOWN : null", g), hit = (x, z) => (TW.coll || []).some(b => x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3 && b.y0 < 1.5);
    const walk = (o, pts) => { const bad = []; for (let i = 1; i < pts.length; i++){ const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; for (let k = 0; k <= 20; k++){ const lx = ax + (bx - ax)*k/20, lz = az + (bz - az)*k/20, wx = o[0] - lz, wz = o[1] + lx; if (hit(wx, wz)) { bad.push([lx.toFixed(1), lz.toFixed(1)]); break; } } } return bad.length ? bad : "open"; };
    const paths = { bathhouse: walk([-72.5, -103], [[0, 2], [0, -1.2], [-3.65, -1.4], [-3.65, -5], [-3.9, -7], [-3.9, -10.2], [-2, -10.2]]), garage: walk([196, -101], [[3.4, 2.4], [2.6, 0], [2, -2], [2, -9], [5.0, -9.5], [5.0, -12], [6.2, -12.4]]) };
    if (T.PL.inCar) T.toggleCar(); for (let i = 0; i < 5; i++) await frame(); T.teleport(TW.poi.bathIn.x, TW.poi.bathIn.z); for (let i = 0; i < 10; i++) await frame(); const inBath = [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1), T.placeNow];
    T.teleport(TW.poi.garageIn.x, TW.poi.garageIn.z); for (let i = 0; i < 10; i++) await frame(); const inGarage = [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1), T.placeNow];
    T.teleport(0, TW.RAIL.z1 + 6); const W = T.STAFF.filter(s => s.role === "waiting"); let seenBoard = 0, seenGone = 0, back = 0;
    for (let i = 0; i < 260*20; i++){ await frame(1/20); if (i % 20 === 0){ seenBoard = Math.max(seenBoard, W.filter(s => s.st === "board").length); seenGone = Math.max(seenGone, W.filter(s => s.st === "gone").length); } }
    back = W.filter(s => s.st === "wait").length;
    report.v6 = { street: TW.street, paths, inBath, inGarage, waiters: W.length, maxWalkingToTrain: seenBoard, maxAboard: seenGone, waitingAtEnd: back, staff: T.STAFF.length };
    let meshes = 0, tris = 0; T.scene.traverse(o => { if (o.isMesh){ meshes++; const g2 = o.geometry; tris += (g2.index ? g2.index.count : (g2.attributes.position ? g2.attributes.position.count : 0))/3*(o.isInstancedMesh ? o.count : 1); } });
    Object.assign(report, { mode: T.G.mode, quality: T.G.quality, place: T.placeNow, player: [T.PL.p.x.toFixed(1), T.PL.p.z.toFixed(1)], meshes, triangles: Math.round(tris), fog: vm.runInContext("typeof TK !== 'undefined' && TK.FOG ? TK.FOG.H : null", g), extra: T.v6 ? T.v6() : null });
  } else { for (let i = 0; i < 200; i++) await frame(); report.models = vm.runInContext("typeof MODELS !== 'undefined' ? Object.keys(MODELS).length : '?'", g); if (g.LAB && g.LAB.test) report.lab = await g.LAB.test(frame); }
  console.log(JSON.stringify(report, null, 1)); process.exit(errors.length ? 1 : 0);
})();
