// Headless build of the Konoha village: real three.js geometry, stubbed DOM and renderer.
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get(t, k){ if (k in t) return t[k];
  if (k === 'measureText') return () => ({ width: 10 });
  if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w*h*4), width: w, height: h });
  if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w*h*4), width: w, height: h });
  if (/^create(Linear|Radial|Conic)Gradient$/.test(k)) return () => ({ addColorStop: noop });
  if (k === 'createPattern') return () => ({});
  return noop; }, set(t, k, v){ t[k] = v; return true; } });
function mkEl(tag){ const e = { tagName: (tag || 'div').toUpperCase(), value: '', style: { setProperty(){} }, dataset: {}, hidden: false, textContent: '', innerHTML: '', width: 300, height: 150, children: [],
  classList: { _s: new Set(), add(c){ this._s.add(c); }, remove(c){ this._s.delete(c); }, toggle(c, on){ (on ?? !this._s.has(c)) ? this._s.add(c) : this._s.delete(c); }, contains(c){ return this._s.has(c); } },
  getContext: () => ctx2d, setAttribute: noop, getAttribute: () => null, addEventListener: noop, removeEventListener: noop, appendChild(c){ return c; }, insertBefore(c){ return c; }, remove: noop,
  querySelector: () => mkEl(), querySelectorAll: () => [], focus: noop, setPointerCapture: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), toDataURL: () => '', get firstElementChild(){ return mkEl(); }, get offsetWidth(){ return 1; } };
  return e; }
const els = {};
const document = { getElementById: id => els[id] || (els[id] = mkEl(id === 'c' || id === 'ov' ? 'canvas' : 'div')), createElement: t => mkEl(t), body: mkEl('body'), querySelector: () => mkEl(), querySelectorAll: () => [], addEventListener: noop, fonts: { ready: Promise.resolve() } };
const g = { console, document, Math, Date, JSON, Promise, Map, Set, WeakMap, Float32Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Uint8ClampedArray, Float64Array, ArrayBuffer, DataView, Array, Object, Number, String, Boolean, Symbol, Error, TypeError, RegExp, parseInt, parseFloat, isNaN, isFinite, Infinity, NaN, setTimeout: (f) => 0, clearTimeout: noop, setInterval: () => 0,
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, performance: { now: () => 0 }, requestAnimationFrame: noop, addEventListener: noop, removeEventListener: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop }), localStorage: { getItem: () => null, setItem: noop }, navigator: { userAgent: 'node' }, location: { search: '', hash: '' }, Image: class { }, MutationObserver: class { observe(){} }, HTMLCanvasElement: class {}, ImageData: class {} };
g.window = g; g.self = g; g.globalThis = g;
vm.createContext(g);
vm.runInContext(fs.readFileSync('/tmp/hl-src/repo/hinterland-all/artifacts/lib/three.min.js', 'utf8'), g);
const T = g.THREE;
T.WebGLRenderer = class { constructor(){ this.shadowMap = {}; this.capabilities = { getMaxAnisotropy: () => 1, isWebGL2: true }; this.domElement = mkEl('canvas'); } setPixelRatio(){} setSize(w, h){ this.w = w; this.h = h; } getSize(v){ v.x = this.w || 1440; v.y = this.h || 900; return v; } render(){} setClearColor(){} getPixelRatio(){ return 1; } compile(){} dispose(){} };
g.__REEL_TEST = true;
const t0 = Date.now();
vm.runInContext(fs.readFileSync('/tmp/hl-app.js', 'utf8'), g, { filename: 'app.js' });
const R = g.__REEL; console.log('built in', Date.now() - t0, 'ms; meshes', (() => { let n = 0; R.scene.traverse(o => { if (o.isMesh) n++; }); return n; })());
module.exports = { g, T, R };
