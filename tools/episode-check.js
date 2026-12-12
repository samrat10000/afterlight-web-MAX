/* Headless check for the Episode 1 player: runs episode/index.html's scripts in a Node vm with real three.js maths and a stubbed
   DOM and renderer (no WebGL: nothing is drawn, no shader compiles). It seeks through every shot of Part 1 and checks that each
   shot's subject projects inside the 9:16 frame, that the camera stays inside the set, and that nothing throws.
   Usage: node tools/episode-check.js <path to an unpacked three@0.128.0 npm package>   (same set-up as tools/headless.js) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const which = process.env.ROOT || "episode", THREEPKG = process.argv[2] || "/tmp/t128/package", PARTN = +(process.argv[3] || process.env.PART || 1); // PART 2 etc: checks that part, subjects from part.probe(id)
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
// sound: a stand-in AudioContext that logs each start, and fetch that reads the assets/ submodule's audio (durations from the WAV size; MP3s count as 3 s)
const AUD = path.join(__dirname, "..", "assets/audio/ep01/"), started = [];
g.AUDIO_BASE = AUD; g.AUDIO_SFX = ".wav";
g.fetch = url => Promise.resolve(fs.existsSync(url) ? { ok: true, arrayBuffer: () => Promise.resolve({ url, size: fs.statSync(url).size }) } : { ok: false, status: 404 });
const node = () => ({ gain: { value: 1, setTargetAtTime(){} }, frequency: { value: 0 }, connect: noop, disconnect: noop });
g.AudioContext = class { constructor(){ this.state = "running"; this.destination = node(); } get currentTime(){ return now/1000; } resume(){ this.state = "running"; return Promise.resolve(); }
  createGain(){ return node(); } createBiquadFilter(){ return node(); } createDynamicsCompressor(){ const n = node(); for (const k of ["threshold", "knee", "ratio", "attack", "release"]) n[k] = { value: 0 }; return n; } get sampleRate(){ return 8000; }
  createBuffer(ch, len, sr){ const d = [...Array(ch)].map(() => new Float32Array(len)); return { url: path.join(AUD, "gen"), duration: len/sr, length: len, sampleRate: sr, numberOfChannels: ch, getChannelData: i => d[i] }; }
  decodeAudioData(b, ok){ ok({ url: b.url, duration: /\.wav$/.test(b.url) ? (b.size - 44)/96000 : 3 }); }
  createBufferSource(){ const n = node(); n.start = (w, off) => { started.push({ src: path.relative(AUD, n.buffer.url), off: +off.toFixed(2) }); }; n.stop = noop; return n; } };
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
  try { vm.runInContext("PLAYER.start()", g); } catch (e) { errors.push("start: " + (e.stack || e)); } // the page's inline starter is not run by the loader
  for (let i = 0; i < 6; i++) await frame();
  const P = vm.runInContext("PLAYER", g), T = g.THREE; if (PARTN !== 1) P.load(PARTN); const part = P.G.part, cam = P.ctx.cam, out = { errors, warns: warns.slice(0, 10), size: [P.G.W, P.G.H], shots: {} };
  if (!part){ out.fatal = "no part loaded: " + document.getElementById("loading").textContent; console.log(JSON.stringify(out, null, 1)); process.exit(1); }
  const V = (x, y, z) => new T.Vector3(x, y, z), wp = o => { o.updateMatrixWorld(true); return o.getWorldPosition(V()); };
  const ndc = p => { cam.updateMatrixWorld(true); const q = p.clone().project(cam); return { x: +q.x.toFixed(2), y: +q.y.toFixed(2), in: Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1 && q.z < 1 }; };
  const LA = part.LA, ST = part.ST, K = part.kag, P1 = PARTN === 1 && which === "episode";
  const scr = () => wp(LA.tv.userData.screen), head = () => wp(K.bones.head), gl = () => { const b = new T.Box3().setFromObject(K.group.getObjectByName("glasses")); return b.getCenter(V()); };
  const subjects = { // what each shot is about, and where in the frame it should sit (NDC, x and y from -1 to 1)
    P1_S01: () => ({ tv: ndc(scr()) }), P1_S02: () => ({ tv: ndc(scr()) }), P1_S03: () => ({ tv: ndc(scr()) }),
    P1_S04: () => ({ kagariHead: ndc(head()), kagariVisible: K.group.visible }),
    P1_S05: t => t < 25.7 ? ({ tvGlassesLead: ndc(cam.getWorldDirection(V()).multiplyScalar(1).add(cam.position)) }) : ({ kagariGlasses: ndc(gl()), camToGlasses: +cam.position.distanceTo(gl()).toFixed(2), kagariVisible: K.group.visible }),
    P1_S06: () => ({ workerHead: ndc(wp(part.wkr.bones.head)), workerFeet: ndc(wp(part.wkr.group)), remote: ndc(wp(part.wkr.bones.handR)), tv: ndc(scr()), kagariHead: ndc(head()) }),
    P1_S06b: () => ({ keys: ndc(wp(part.keys)), kagariHead: ndc(head()), kagariChest: ndc(wp(K.bones.chest)), kagariHandR: ndc(wp(K.bones.handR)), keysInHand: part.keys.parent === K.bones.handR }),
    P1_S07: () => ({ kagariHead: ndc(head()), headInCar: inCar(), car: ndc(wp(ST.car.group).add(V(0, .8, 0))), podL: ndc(ST.car.lampWorld(1)), lights: ST.car.pods[1].rotation.x < -.9 }),
    P1_S08: () => ({ podL: ndc(ST.car.lampWorld(1)), headInCar: inCar(), lights: ST.car.pods[1].rotation.x < -.9 }) };
  // Kagari's head top in the car's own space: under the headliner (inner roof about 1.53) and inside the cabin's width when seated
  const inCar = () => { const hb = ST.car.group.worldToLocal(wp(K.bones.head)); return { x: +hb.x.toFixed(2), y: +hb.y.toFixed(2), z: +hb.z.toFixed(2) }; };
  const RC = new T.Raycaster(); RC.camera = cam; const occl = (p) => { cam.updateMatrixWorld(true); const o = cam.position, d = p.clone().sub(o), L = d.length(); RC.set(o, d.normalize()); RC.near = .02; RC.far = L;
    const hit = RC.intersectObjects(P.ctx.scene.children, true).find(h => (() => { for (let o = h.object; o; o = o.parent) if (!o.visible) return false; return true; })() && h.object.isMesh && !(h.object.material && h.object.material.transparent && h.object.material.opacity < .5)); return hit && hit.distance < L - .35 ? (() => { let o = hit.object; while (o && !o.name) o = o.parent; return o ? o.name : "mesh"; })() + "@" + hit.distance.toFixed(2) + "/" + L.toFixed(2) + " at " + hit.point.toArray().map(v => v.toFixed(1)).join(",") : null; };
  const inRoom = p => p.x > .05 && p.x < 7.95 && p.z < -.05 && p.z > -5.95 && p.y > .05 && p.y < 3.0;
  const t0 = Date.now();
  for (const s of part.shots){ const rows = [];
    for (const f of [.02, .5, .98]){ const t = s.t0 + (s.t1 - s.t0)*f; P.seek(t); await frame(1/60); await frame(1/60);
      const c = cam.position, inside = P1 && s.id < "P1_S07" ? inRoom(c) : null;
      rows.push({ t: +t.toFixed(2), cam: [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)], fov: +cam.fov.toFixed(1), camInsideRoom: inside, ...(P1 ? subjects[s.id](t) : Object.fromEntries(Object.entries(part.probe(s.id)).map(([k, v]) => [k, typeof v === "object" && v && v.isVector3 ? Object.assign(ndc(v), { occ: occl(v) }) : v]))), dof: P.dofInfo, caption: (part.captions.find(q => t >= q.t0 && t < q.t1) || {}).line || "" }); }
    out.shots[s.id] = rows; }
  // AT=t1,t2,...: pose those times and print part.probe("AT") (for tuning contact points)
  if (process.env.AT) { out.at = {}; for (const t of process.env.AT.split(",").map(Number)){ P.seek(t); await frame(1/60); await frame(1/60); out.at[t] = part.probe("AT"); } }
  // play straight through once at 30 fps to catch anything that only breaks while easing
  P.seek(0); P.play(true); for (let i = 0; i < Math.ceil(part.dur*30) + 20; i++) await frame(1/30);
  out.sounds = { listed: (part.sounds || []).length, started: started.length, first: started.slice(0, 40).map(x => x.src + "@" + x.off) };
  out.playedTo = +P.G.t.toFixed(2); out.ended = P.G.ended; out.ms = Date.now() - t0;
  // EXPORT=1: a dry run of "Save as video" with stand-in WebCodecs, offline audio and muxer: every frame posed and encoded once, the
  // sound list mixed, and the player's size and time put back afterwards. Nothing is drawn or written; it checks the control flow
  if (process.env.EXPORT){ const X = { frames: 0, keys: 0, audio: 0, mixed: 0, ts: [] }, fakeBuf = (ch, len) => { const d = [...Array(ch)].map(() => new Float32Array(len)); return { length: len, numberOfChannels: ch, sampleRate: 48000, duration: len/48000, getChannelData: i => d[i] }; };
    Object.assign(g, { VideoFrame: class { constructor(src, o){ this.t = o.timestamp; } close(){} }, AudioData: class { constructor(o){ this.n = o.numberOfFrames; } close(){} },
      VideoEncoder: class { static isConfigSupported(c){ return Promise.resolve({ supported: c.codec === "avc1.640033" }); } constructor(o){ this.o = o; this.encodeQueueSize = 0; } configure(c){ X.vcfg = c.codec; } encode(f, k){ X.frames++; X.ts.push(f.t); if (k && k.keyFrame) X.keys++; this.o.output({ v: 1 }, {}); } flush(){ return Promise.resolve(); } close(){} },
      AudioEncoder: class { static isConfigSupported(c){ return Promise.resolve({ supported: c.codec === "mp4a.40.2" }); } constructor(o){ this.o = o; } configure(){} encode(d){ X.audio += d.n; this.o.output({ a: 1 }, {}); } flush(){ return Promise.resolve(); } close(){} },
      OfflineAudioContext: class { constructor(ch, len){ this.len = len; this.destination = {}; } createGain(){ return { gain: { value: 1, setValueCurveAtTime(){} }, connect(){} }; } createBiquadFilter(){ return { frequency: { value: 0 }, connect(){} }; } createDynamicsCompressor(){ return { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 }, connect(){} }; }
        createBufferSource(){ return { connect(){}, start(){ X.mixed++; }, stop(){} }; } startRendering(){ return Promise.resolve(fakeBuf(2, this.len)); } },
      Mp4Muxer: { ArrayBufferTarget: class { constructor(){ this.buffer = new ArrayBuffer(8); } }, Muxer: class { constructor(o){ this.target = o.target; X.muxAudio = o.audio && o.audio.codec; } addVideoChunk(){ X.vChunks = (X.vChunks || 0) + 1; } addAudioChunk(){ X.aChunks = (X.aChunks || 0) + 1; } finalize(){ X.final = true; } } } });
    P.layout(); const pr0 = P.ctx.renderer.getPixelRatio(), size0 = [P.ctx.renderer.w, P.ctx.renderer.h]; P.seek(12.3); // the page's own ratio and size, which the export must put back
    let r = null; try { r = await P.exportVideo({ fps: 30, ss: 2 }); } catch (e) { errors.push("export: " + (e.stack || e)); }
    const N = Math.round(part.dur*30), mono = X.ts.every((v, i) => !i || v > X.ts[i - 1]);
    out.export = { ok: !!r, name: r && r.name, frames: X.frames, want: N, keyframes: X.keys, monotonic: mono, lastFrameS: +(X.ts[X.ts.length - 1]/1e6).toFixed(3), codec: X.vcfg, audioCodec: X.muxAudio, audioSeconds: +(X.audio/48000).toFixed(2),
      soundsMixed: X.mixed, missing: r && r.missing, finalized: !!X.final, pixelRatioAfter: P.ctx.renderer.getPixelRatio(), sizeAfter: [P.ctx.renderer.w, P.ctx.renderer.h], tAfter: +P.G.t.toFixed(2) };
    if (!r || X.frames !== N || !mono || !X.final || P.ctx.renderer.getPixelRatio() !== pr0 || P.ctx.renderer.w !== size0[0] || P.ctx.renderer.h !== size0[1] || Math.abs(P.G.t - 12.3) > .01) errors.push("export dry run failed"); }
  let meshes = 0, tris = 0; P.ctx.scene.traverse(o => { if (o.isMesh){ meshes++; const q = o.geometry; tris += (q.index ? q.index.count : (q.attributes.position ? q.attributes.position.count : 0))/3; } });
  Object.assign(out, { meshes, triangles: Math.round(tris) });
  console.log(JSON.stringify(out, null, 1)); process.exit(errors.length ? 1 : 0);
})();
