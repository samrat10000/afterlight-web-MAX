(() => {
"use strict";
/* Hinterland: Day 1 reel. An original ninja village, hero and seven guardian beasts, filmed by one continuous camera move. */
const TEST = !!window.__REEL_TEST;
const $ = id => document.getElementById(id);
const TAU = Math.PI*2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a)*t;
const sm = (a, b, x) => { x = clamp((x - a)/(b - a), 0, 1); return x*x*(3 - 2*x); };
const s5 = (a, b, x) => { x = clamp((x - a)/(b - a), 0, 1); return x*x*x*(x*(x*6 - 15) + 10); };
const win = (t, a, b, f = .35) => sm(a, a + f, t)*(1 - sm(b - f, b, t)); // 0 to 1 to 0 window
let SEED = 1;
const srand = s => { SEED = s; };
const rnd = () => (SEED = (SEED*16807) % 2147483647, (SEED - 1)/2147483646);
const rr = (a, b) => a + (b - a)*rnd();
const pick = a => a[Math.floor(rnd()*a.length)];
const hash2 = (x, z) => { const s = Math.sin(x*127.1 + z*311.7)*43758.5453; return s - Math.floor(s); };
function vnoise(x, z){ const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf*xf*(3 - 2*xf), v = zf*zf*(3 - 2*zf);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v); }
const fbm = (x, z) => vnoise(x, z)*.55 + vnoise(x*2.07 + 5.3, z*2.07 + 9.1)*.3 + vnoise(x*4.3 + 11.7, z*4.3 + 3.2)*.15;
const lin = h => new THREE.Color(h).convertSRGBToLinear();

/* ---------- where things are (x east, z south, y up, metres) ---------- */
const VAL = { x: 190, z: -20 };            // the guardians' valley; the hero stands here at the end
const GATE_Z = 182;
const TOWER = { x: 0, z: -122 };
const PLAZA = { x: 0, z: -88 };
const STALL = { x0: 9.4, x1: 13.8, z0: 96.4, z1: 104.4 };
const TALK = { hero: [7.75, 100.4], cook: [11.5, 100.4] };
function rectDist(x, z, x0, x1, z0, z1){ const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1); return Math.hypot(dx, dz); }
function groundH(x, z){
  const d = Math.min(rectDist(x, z, -50, 50, -186, 215), Math.max(0, Math.hypot(x - VAL.x, z - VAL.z) - 150), rectDist(x, z, 40, 130, -75, 45));
  const m = sm(0, 110, d), far = sm(420, 820, Math.hypot(x - 80, z));
  const h = m*(3 + fbm(x*.011 + 1.7, z*.011 + 4.2)*30) + far*(30 + fbm(x*.0035 + 2, z*.0035 + 8)*170);
  const back = sm(-192, -222, z)*sm(300, 170, Math.abs(x - 10))*62; // plateau above the cliff
  return Math.max(h, back);
}

/* ---------- renderer ---------- */
const canvas = $("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FOG = lin("#efc89b");
scene.fog = new THREE.FogExp2(FOG, .0017);
const cam = new THREE.PerspectiveCamera(60, 16/9, .15, 5000);

/* ---------- materials ---------- */
const GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([92, 92, 92, 255, 172, 172, 172, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const MATS = new Map();
function toon(hex, o){ const key = hex + (o ? JSON.stringify(o) : ""); let m = MATS.get(key); if (m) return m;
  const p = Object.assign({ color: lin(hex), gradientMap: GRAD }, o || {}); if (typeof p.emissive === "string") p.emissive = lin(p.emissive);
  m = new THREE.MeshToonMaterial(p); MATS.set(key, m); return m; }
function glow(hex, o){ const key = "g" + hex + (o ? JSON.stringify(o) : ""); let m = MATS.get(key); if (m) return m;
  m = new THREE.MeshBasicMaterial(Object.assign({ color: lin(hex) }, o || {})); m.toneMapped = false; MATS.set(key, m); return m; }
const VCOL = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GRAD });
const VGLOW = new THREE.MeshBasicMaterial({ vertexColors: true }); VGLOW.toneMapped = false;

// ink outline: the back faces pushed out along smoothed normals, at least a set fraction of the distance so lines stay crisp far away
function inkMat(thick, k){
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uThick: { value: thick }, uK: { value: k }, uCol: { value: lin("#17121c") } }]),
    vertexShader: `uniform float uThick; uniform float uK;
#include <fog_pars_vertex>
void main(){
  mat4 mm = modelMatrix;
#ifdef USE_INSTANCING
  mm = modelMatrix * instanceMatrix;
#endif
  vec4 wp = mm * vec4(position, 1.0);
  vec3 wn = normalize(mat3(mm) * normal);
  vec4 vp = viewMatrix * wp;
  wp.xyz += wn * max(uThick, -vp.z * uK);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform vec3 uCol;
#include <common>
#include <fog_pars_fragment>
void main(){
  gl_FragColor = vec4(uCol, 1.0);
#include <fog_fragment>
#include <encodings_fragment>
}`, side: THREE.BackSide, fog: true });
  m.toneMapped = false; return m;
}
const INK = inkMat(.011, .0014), INK_MID = inkMat(.03, .0015), INK_BIG = inkMat(.09, .0017);
const SMOOTH = new Map();
function smoothGeo(geo){ // same shape, normals averaged across hard edges so the outline shell stays closed
  let g = SMOOTH.get(geo.uuid); if (g) return g;
  g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute("uv");
  const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), key = i => Math.round(p.getX(i)*1e3) + "," + Math.round(p.getY(i)*1e3) + "," + Math.round(p.getZ(i)*1e3);
  for (let i = 0; i < p.count; i++){ const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
  for (let i = 0; i < p.count; i++){ const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0]/l, a[1]/l, a[2]/l); }
  SMOOTH.set(geo.uuid, g); return g;
}
function ink(mesh, mat){ const o = new THREE.Mesh(smoothGeo(mesh.geometry), mat || INK); o.userData.ink = true; o.raycast = () => {}; mesh.add(o); return mesh; }

/* ---------- unit shapes ---------- */
const GEO = {
  sph: new THREE.SphereGeometry(1, 22, 16), sphLo: new THREE.SphereGeometry(1, 12, 9), box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cylLo: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 12), cone6: new THREE.ConeGeometry(1, 1, 6),
  ico: new THREE.IcosahedronGeometry(1, 1), dode: new THREE.DodecahedronGeometry(1, 0),
};
const TAPER = new Map();
const taper = (rt, rb, seg = 12) => { const k = rt + "," + rb + "," + seg; let g = TAPER.get(k); if (!g){ g = new THREE.CylinderGeometry(rt, rb, 1, seg); TAPER.set(k, g); } return g; };
const hang = g => { const c = g.clone(); c.translate(0, -.5, 0); return c; }; // pivot at the top, hangs down along -y
const GH = { cyl: hang(GEO.cyl), limb: hang(taper(1, .86, 12)) };

// a part: mesh with toon colour, optional ink, added to parent
function part(parent, geo, hex, pos, rot, scl, o = {}){
  const m = new THREE.Mesh(geo, o.mat || (o.glow ? glow(hex, o.glowO) : toon(hex, o.m)));
  if (pos) m.position.set(pos[0], pos[1], pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2], rot[3] || "XYZ");
  if (scl != null){ if (typeof scl === "number") m.scale.setScalar(scl); else m.scale.set(scl[0], scl[1], scl[2]); }
  m.castShadow = o.cast !== false && !o.glow; m.receiveShadow = o.recv !== false && !o.glow;
  if (o.ink !== false && !o.glow) ink(m, o.ink);
  parent.add(m); return m;
}
const grp = (parent, pos, rot) => { const g = new THREE.Group(); if (pos) g.position.set(pos[0], pos[1], pos[2]); if (rot) g.rotation.set(rot[0], rot[1], rot[2], rot[3] || "XYZ"); if (parent) parent.add(g); return g; };

/* ---------- canvas textures ---------- */
function canvasTex(w, h, draw){ const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
const GLOWTEX = canvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.55)"); g.addColorStop(.6, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const DOTTEX = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.5, "rgba(255,255,255,.8)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, w); });
function glowSprite(hex, size, opacity = 1){ const m = new THREE.SpriteMaterial({ map: GLOWTEX, color: lin(hex), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }); m.toneMapped = false; const s = new THREE.Sprite(m); s.scale.setScalar(size); s.raycast = () => {}; return s; }
const JP = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif';
function signTex(text, bg, fg, w = 512, h = 256, size = 150, vertical = false){
  return canvasTex(w, h, (x) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.globalAlpha = .55; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, h - 28); x.globalAlpha = 1;
    x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${size}px ${JP}`;
    if (vertical){ const cs = [...text]; cs.forEach((c, i) => x.fillText(c, w/2, h/2 + (i - (cs.length - 1)/2)*size*1.05)); } else x.fillText(text, w/2, h/2 + 6); });
}
