/* ============================================================
   AFTERLIGHT RAILWAY TOWN (AT0): the walkable set.
   Built from the lab kit (kit.js + look.js surfaces) at town scale:
   a seeded street grid, shop houses, family houses, apartment blocks, a school, a shrine,
   a goods yard with the Halcyon garage, the station and Lantern Crossing on a single electrified line,
   poles with sagging wires, vending machines, lit windows that come on after dusk.
   Everything static is merged per 64 m tile and per material so the whole town draws in a few hundred calls.
   No outlines, no town name anywhere on screen.
============================================================ */
const TOWN = (() => {
const S = TK.SURF, V3 = THREE.Vector3, M4 = THREE.Matrix4;
const T = { staff: [], coll: [], floors: [], districts: [], poi: {}, lamps: [], pools: [], npcPaths: [], carLoops: [], roadsMap: [], lotsMap: [], tiles: new Map(), updaters: [], bounds: [-240, -230, 240, 230] };
const TILE = 64;
const linC = {}; const lin = h => linC[h] || (linC[h] = TK.lin(h));
let seed = 1977; const rnd = () => { seed = (seed*16807) % 2147483647; return (seed - 1)/2147483646; };
const R = (a, b) => a + rnd()*(b - a), RI = (a, b) => Math.floor(R(a, b + 1)), pick = a => a[Math.floor(rnd()*a.length)], chance = p => rnd() < p;
T.rnd = rnd; T.reseed = s => { seed = s; };

/* ---------- growable buffers ---------- */
class Buf {
  constructor(uv, seedAttr){ this.cap = 4096; this.ic = 8192; this.vn = 0; this.inn = 0;
    this.p = new Float32Array(this.cap*3); this.n = new Float32Array(this.cap*3); this.c = new Float32Array(this.cap*3); this.m = new Float32Array(this.cap*3);
    this.uv = uv ? new Float32Array(this.cap*2) : null; this.sd = seedAttr ? new Float32Array(this.cap*2) : null; this.i = new Uint32Array(this.ic); }
  grow(nv, ni){
    if (this.vn + nv > this.cap){ let c = this.cap; while (this.vn + nv > c) c *= 2; const g = (a, k) => { if (!a) return a; const b = new Float32Array(c*k); b.set(a); return b; };
      this.p = g(this.p, 3); this.n = g(this.n, 3); this.c = g(this.c, 3); this.m = g(this.m, 3); this.uv = g(this.uv, 2); this.sd = g(this.sd, 2); this.cap = c; }
    if (this.inn + ni > this.ic){ let c = this.ic; while (this.inn + ni > c) c *= 2; const b = new Uint32Array(c); b.set(this.i); this.i = b; this.ic = c; } }
  v(x, y, z, nx, ny, nz, r, g, b, s, occ, u, w, s0, s1){ const k = this.vn*3;
    this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.n[k] = nx; this.n[k + 1] = ny; this.n[k + 2] = nz;
    this.c[k] = r; this.c[k + 1] = g; this.c[k + 2] = b; this.m[k] = s; this.m[k + 1] = occ; this.m[k + 2] = 0;
    if (this.uv){ this.uv[this.vn*2] = u; this.uv[this.vn*2 + 1] = w; } if (this.sd){ this.sd[this.vn*2] = s0; this.sd[this.vn*2 + 1] = s1; }
    return this.vn++; }
  t(a, b, c){ this.i[this.inn++] = a; this.i[this.inn++] = b; this.i[this.inn++] = c; }
  geometry(){ if (!this.vn) return null; const g = new THREE.BufferGeometry(), n = this.vn;
    g.setAttribute("position", new THREE.BufferAttribute(this.p.slice(0, n*3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.n.slice(0, n*3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.c.slice(0, n*3), 3)); g.setAttribute("aMat", new THREE.BufferAttribute(this.m.slice(0, n*3), 3));
    if (this.uv) g.setAttribute("uv", new THREE.BufferAttribute(this.uv.slice(0, n*2), 2)); if (this.sd) g.setAttribute("aSeed", new THREE.BufferAttribute(this.sd.slice(0, n*2), 2));
    g.setIndex(new THREE.BufferAttribute(this.i.slice(0, this.inn), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
const tileOf = (x, z) => { const key = Math.floor(x/TILE) + "," + Math.floor(z/TILE); let t = T.tiles.get(key);
  if (!t){ t = { key, b: {}, glow: {} }; T.tiles.set(key, t); } return t; };
const bufOf = (tile, kind) => tile.b[kind] || (tile.b[kind] = new Buf(kind === "win" || kind === "sign" || kind === "lit" || kind === "fence" || kind === "skirt" || kind === "pool" || kind === "zebra", kind === "win"));

/* ---------- writing geometry into the buffers ---------- */
const _v = new V3(), _n = new V3(), _c = new THREE.Color(), _nm = new THREE.Matrix3(), _cen = new V3(), _cn = new V3();
const WEAR = .05;
// geo: a BufferGeometry in local space; M: local to world; col: hex | fn(localCentroid, localNormal) -> hex; occFn(world y, world normal) -> 0..1
function emit(buf, geo, M, col, surf, gy, o = {}){
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, ix = geo.index, nt = ix ? ix.count/3 : P.count/3;
  _nm.getNormalMatrix(M); const fixed = typeof col === "string" ? lin(col) : null;
  const vert = (i, cr, cg, cb) => { _v.fromBufferAttribute(P, i).applyMatrix4(M); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
    const h = TK.hash(_v.x*1.3, _v.y*1.7, _v.z*1.1), w = 1 + (h - .5)*WEAR;
    let occ = 0; const dy = _v.y - gy; if (dy < .55 && _n.y < .5) occ = (1 - dy/.55)*.42*(1 - Math.max(0, _n.y)); if (o.occ) occ = Math.max(occ, o.occ);
    return buf.v(_v.x, _v.y, _v.z, _n.x, _n.y, _n.z, cr*w, cg*w, cb*w, surf, occ, UV ? UV.getX(i)*(o.us || 1) + (o.u0 || 0) : 0, UV ? UV.getY(i)*(o.vs || 1) + (o.v0 || 0) : 0, o.s0 || 0, o.s1 || 0); };
  if (fixed){ buf.grow(P.count, nt*3); const base = buf.vn; for (let i = 0; i < P.count; i++) vert(i, fixed.r, fixed.g, fixed.b);
    if (ix) for (let k = 0; k < ix.count; k += 3) buf.t(base + ix.getX(k), base + ix.getX(k + 1), base + ix.getX(k + 2)); else for (let k = 0; k < P.count; k += 3) buf.t(base + k, base + k + 1, base + k + 2); return; }
  buf.grow(nt*3, nt*3);
  for (let t = 0; t < nt; t++){ const a = ix ? ix.getX(t*3) : t*3, b = ix ? ix.getX(t*3 + 1) : t*3 + 1, c = ix ? ix.getX(t*3 + 2) : t*3 + 2;
    _cen.set(0, 0, 0); _cn.set(0, 0, 0); for (const q of [a, b, c]){ _cen.x += P.getX(q)/3; _cen.y += P.getY(q)/3; _cen.z += P.getZ(q)/3; _cn.x += N.getX(q); _cn.y += N.getY(q); _cn.z += N.getZ(q); }
    const cc = lin(col(_cen, _cn.normalize(), t)); const i0 = vert(a, cc.r, cc.g, cc.b), i1 = vert(b, cc.r, cc.g, cc.b), i2 = vert(c, cc.r, cc.g, cc.b); buf.t(i0, i1, i2); }
}
/* shared geometry cache: boxes, cylinders, planes in local space */
const GC = new Map();
const gBox = (w, h, d, sx = 1, sy = 1, sz = 1) => { const k = "b" + w.toFixed(3) + h.toFixed(3) + d.toFixed(3) + sx + sy + sz; let g = GC.get(k); if (!g){ g = new THREE.BoxGeometry(w, h, d, sx, sy, sz); GC.set(k, g); } return g; };
const gCyl = (rt, rb, h, n = 12, open = false) => { const k = "c" + rt.toFixed(3) + rb.toFixed(3) + h.toFixed(3) + n + open; let g = GC.get(k); if (!g){ g = gK("CylinderGeometry", rt, rb, h, n, 1, open); GC.set(k, g); } return g; };
const gPlane = (w, h, sx = 1, sy = 1) => { const k = "p" + w.toFixed(3) + h.toFixed(3) + sx + sy; let g = GC.get(k); if (!g){ g = new THREE.PlaneGeometry(w, h, sx, sy); GC.set(k, g); } return g; };
// any other shape, made once per set of arguments; rounded blocks drop to one bevel segment when small
const gK = (type, ...a) => { const k = type + a.map(v => typeof v === "number" ? v.toFixed(3) : v).join(","); let g = GC.get(k); if (!g){ g = new THREE[type](...a); GC.set(k, g); } return g; };
const blk = (w, h, d, r = .2, o) => { const q = v => Math.max(.05, Math.round(v*20)/20); w = q(w); h = q(h); d = q(d); const k = "k" + [w, h, d, r].map(v => v.toFixed(3)).join(",") + (o ? JSON.stringify(o) : ""); let g = GC.get(k); if (!g){ g = TK.blk(w, h, d, r, Object.assign({ seg: Math.max(w, h, d) > 1.2 ? 2 : 1 }, o)); GC.set(k, g); } return g; };
T.gBox = gBox; T.gCyl = gCyl;
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new V3(), _p = new V3();
const mat = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new M4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s.set(sx, sy, sz));

/* A drawing context for one object placed in the world: origin (x, z), facing rotation ry, ground y. */
class Ctx {
  constructor(x, z, ry = 0, gy = 0){ this.M = mat(x, gy, z, ry); this.x = x; this.z = z; this.ry = ry; this.gy = gy; this.tile = tileOf(x, z); }
  W(L){ return new M4().multiplyMatrices(this.M, L); }
  geo(g, col, fin = "", surf = S.plaster, L = new M4(), o){ emit(bufOf(this.tile, fin || "matte"), g, this.W(L), col, surf, this.gy, o); return this; }
  box(w, h, d, x, y, z, col, fin, surf, ry = 0, rx = 0, rz = 0, seg){ return this.geo(seg ? gBox(w, h, d, seg[0], seg[1], seg[2]) : gBox(w, h, d), col, fin, surf, mat(x, y, z, ry, rx, rz)); }
  cyl(rt, rb, h, x, y, z, col, fin, surf, n = 12, ry = 0, rx = 0, rz = 0){ return this.geo(gCyl(rt, rb, h, n), col, fin, surf, mat(x, y, z, ry, rx, rz)); }
  // a lit-from-inside window quad, local normal +z (seed: when it turns on, 0 = always; tint: room colour; curtain: 0..1)
  win(x, y, z, w, h, on, tint = "#ffd7a0", curtain = rnd(), ry = 0){ emit(bufOf(this.tile, "win"), gPlane(w, h), this.W(mat(x, y, z, ry)), tint, 0, -99, { s0: on, s1: curtain }); return this; }
  // night lamps (dim by day, bright at night)
  lamp(g, L, hex = "#fff1d6"){ emit(bufOf(this.tile, "lamp"), g, this.W(L), hex, 0, -99); return this; }
  glow(g, L, hex, k = 1.6){ const key = hex + ":" + k; const b = this.tile.glow[key] || (this.tile.glow[key] = new Buf()); emit(b, g, this.W(L), "#ffffff", 0, -99); return this; }
  sign(slot, x, y, z, w, h, ry = 0, both = false){ const s = ATLAS.slot(slot); emit(bufOf(this.tile, "sign"), gPlane(w, h), this.W(mat(x, y, z, ry)), "#ffffff", S.paint, -99, { us: s.w, vs: s.h, u0: s.u, v0: s.v });
    if (both) emit(bufOf(this.tile, "sign"), gPlane(w, h), this.W(mat(x, y, z, ry + Math.PI)), "#ffffff", S.paint, -99, { us: s.w, vs: s.h, u0: s.u, v0: s.v }); return this; }
  tex(kind, g, L, o){ emit(bufOf(this.tile, kind), g, this.W(L), "#ffffff", S.metal, -99, o); return this; }
  // world-space AABB from a local rect (rotations are multiples of 90 degrees)
  rect(x0, z0, x1, z1){ const a = new V3(x0, 0, z0).applyMatrix4(this.M), b = new V3(x1, 0, z1).applyMatrix4(this.M); return [Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]; }
  coll(x0, z0, x1, z1, y0 = 0, y1 = 30){ const r = this.rect(x0, z0, x1, z1); T.coll.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], y0: this.gy + y0, y1: this.gy + y1 }); return this; }
  pt(x, y, z){ return new V3(x, y, z).applyMatrix4(this.M); }
}
T.Ctx = Ctx; T.mat = mat; T.emit = emit; T.bufOf = bufOf; T.tileOf = tileOf;

/* ============================================================
   ATLAS: one canvas texture holds every painted flat thing in town:
   shop signs, noren crests, posters, the drinks behind vending glass, manhole lids, road words, the clock.
   Painted by hand-ish rules: a little wobble on every edge, ink that is never pure black, sun fade on the old ones.
============================================================ */
const ATLAS = (() => {
  const S = 2048, cv = document.createElement("canvas"); cv.width = cv.height = S; const x = cv.getContext("2d");
  const A = { slots: {}, cx: 0, cy: 0, row: 0, cv, x };
  A.add = (name, w, h, draw) => { if (A.slots[name]) return A.slots[name];
    if (A.cx + w > S){ A.cx = 0; A.cy += A.row + 2; A.row = 0; } if (A.cy + h > S) { console.warn("atlas full", name); return A.slots[name] = A.slots.__blank; }
    const px = A.cx, py = A.cy; A.cx += w + 2; A.row = Math.max(A.row, h);
    x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); x.translate(px, py); draw(x, w, h); x.restore();
    return A.slots[name] = { u: px/S, v: 1 - (py + h)/S, w: w/S, h: h/S, pw: w, ph: h }; };
  A.slot = name => A.slots[name] || A.slots.__blank;
  A.add("__blank", 4, 4, (c, w, h) => { c.fillStyle = "#888"; c.fillRect(0, 0, w, h); });
  A.tex = null;
  A.texture = () => { if (A.tex) return A.tex; const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return A.tex = t; };
  return A; })();
T.ATLAS = ATLAS;
const JP = "'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP','Noto Serif CJK JP',serif", JPG = "'Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans JP','Noto Sans CJK JP',sans-serif";
// a few ink helpers
const wob = (c, pts, close) => { c.beginPath(); pts.forEach((p, i) => { const j = (Math.sin(p[0]*.31 + p[1]*.17)*.8); i ? c.lineTo(p[0] + j, p[1] - j) : c.moveTo(p[0] + j, p[1] - j); }); if (close) c.closePath(); };
const grime = (c, w, h, k = .25, seedv = 1) => { // water streaks and sun fade, painted
  let s = seedv*9301; const r = () => (s = (s*16807) % 2147483647)/2147483647;
  for (let i = 0; i < 14; i++){ const gx = r()*w, gw = 2 + r()*w*.05; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(40,32,24,${k*.5*r()})`); g.addColorStop(1, "rgba(40,32,24,0)"); c.fillStyle = g; c.fillRect(gx, 0, gw, h*(.3 + r()*.7)); }
  const f = c.createLinearGradient(0, 0, w, h); f.addColorStop(0, `rgba(255,248,230,${k*.3})`); f.addColorStop(1, "rgba(255,248,230,0)"); c.fillStyle = f; c.fillRect(0, 0, w, h); };
const SHOPS = [
  // [kanji, small latin line, board colour, ink colour, kind]
  ["ラーメン", "RAMEN", "#efe3c8", "#7a1d14", "food"], ["喫茶", "COFFEE", "#2b231d", "#e8d6b0", "cafe"], ["薬", "PHARMACY", "#f2efe6", "#1d5a3a", "shop"], ["たばこ", "TOBACCO", "#c8352a", "#f6ecd8", "shop"],
  ["本屋", "BOOKS", "#1f3550", "#efe3c8", "shop"], ["魚屋", "FISH", "#e6eef0", "#163e66", "food"], ["酒", "SAKE", "#3b2a1c", "#f0dcb0", "bar"], ["米", "RICE", "#f1e7d2", "#3b2a1c", "shop"],
  ["花", "FLOWERS", "#e9e2d6", "#6a3d7a", "shop"], ["時計", "CLOCKS", "#25262b", "#d9c48f", "shop"], ["豆腐", "TOFU", "#f4f1e8", "#2a4a6a", "food"], ["文具", "STATIONERY", "#e8d9b8", "#2a2a2a", "shop"],
  ["居酒屋", "IZAKAYA", "#5a1a14", "#f3d9a0", "bar"], ["そば", "SOBA", "#2c2418", "#efe0bf", "food"], ["電気", "ELECTRIC", "#e3e6e8", "#c0332a", "shop"], ["パン", "BAKERY", "#f3e3c3", "#8a4a1e", "food"],
  ["自転車", "CYCLES", "#2d4a3a", "#f0e6cf", "shop"], ["床屋", "BARBER", "#f4f0e8", "#b8302a", "shop"], ["銭湯", "BATH", "#2a3a5a", "#f3e6c8", "bath"], ["質", "PAWN", "#1c1a18", "#e7c98a", "shop"],
  ["写真", "PHOTO", "#e7e2d8", "#2a2a2a", "shop"], ["茶", "TEA", "#3a4a2a", "#efe6c8", "shop"], ["金物", "HARDWARE", "#3d3e40", "#e6dcc6", "shop"], ["和菓子", "SWEETS", "#f2e4e0", "#7a2a3a", "food"],
];
T.SHOPS = SHOPS;
SHOPS.forEach((s, i) => {
  ATLAS.add("shop" + i, 384, 96, (c, w, h) => { // a long board over the shop front
    c.fillStyle = s[2]; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = s[3]; c.textBaseline = "middle"; c.font = `700 ${s[0].length > 2 ? 54 : 62}px ${JP}`; c.textAlign = "center"; c.fillText(s[0], w*.5, h*.46);
    c.font = `600 13px ${TK.MONO}`; c.globalAlpha = .7; c.fillText(s[1].split("").join(" "), w*.5, h*.86); c.globalAlpha = 1; grime(c, w, h, .35, i + 3); });
});
SHOPS.forEach((s, i) => {
  ATLAS.add("tate" + i, 72, 300, (c, w, h) => { // the vertical board on a bracket
    c.fillStyle = s[2]; c.fillRect(0, 0, w, h); c.strokeStyle = s[3]; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = s[3]; c.textAlign = "center"; c.textBaseline = "middle"; const ch = [...s[0]], fs = Math.min(54, (h - 30)/ch.length*.9); c.font = `700 ${fs}px ${JP}`;
    ch.forEach((k, j) => c.fillText(k, w/2, 18 + (j + .5)*(h - 36)/ch.length)); grime(c, w, h, .3, i + 11); });
});
// noren: indigo, madder red, ochre, with a white crest
[["#24324f", "#efe8da", "circle"], ["#7c2a22", "#f1e5cf", "wave"], ["#a5793a", "#f3ead8", "diamond"], ["#2f3a2a", "#e8e0c8", "circle"], ["#3a2840", "#eadfcf", "wave"]].forEach((n, i) => ATLAS.add("noren" + i, 256, 160, (c, w, h) => {
  c.fillStyle = n[0]; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.04)"; for (let k = 0; k < w; k += 3) c.fillRect(k, 0, 1, h);
  c.fillStyle = n[1]; c.strokeStyle = n[1]; c.lineWidth = 7; const cx = w/2, cy = h*.4;
  if (n[2] === "circle"){ c.beginPath(); c.arc(cx, cy, 34, 0, 7); c.stroke(); c.font = `700 40px ${JP}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(SHOPS[i*3][0][0], cx, cy + 2); }
  if (n[2] === "wave"){ for (let r = 3; r > 0; r--){ c.beginPath(); c.arc(cx, cy + 18, r*14, Math.PI, 0); c.stroke(); } }
  if (n[2] === "diamond"){ wob(c, [[cx, cy - 34], [cx + 34, cy], [cx, cy + 34], [cx - 34, cy]], true); c.stroke(); c.fillRect(cx - 6, cy - 6, 12, 12); }
  c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(0, h - 10, w, 10); grime(c, w, h, .2, i + 40); }));
// drinks behind vending glass
ATLAS.add("vend", 128, 256, (c, w, h) => { c.fillStyle = "#e9eef2"; c.fillRect(0, 0, w, h);
  const cols = ["#c8352a", "#2a5aa8", "#e9b83a", "#2f7a4a", "#f0f0ea", "#1d1d1d", "#e07a2a", "#7a3aa0", "#58b8d8", "#b8a070"];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++){ const cx = 12 + k*18.5, cy = 18 + r*40; c.fillStyle = cols[(r*7 + k*3) % cols.length]; c.fillRect(cx - 6, cy - 12, 12, 24); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(cx - 4, cy - 10, 3, 20);
    c.fillStyle = "#2a2a2a"; c.fillRect(cx - 7, cy + 16, 14, 6); c.fillStyle = "#ff5a3a"; c.fillRect(cx - 5, cy + 17.5, 4, 3); }
  c.fillStyle = "#c9ced2"; c.fillRect(0, 172, w, 84); c.fillStyle = "#1a1a1a"; c.fillRect(10, 200, 40, 26); c.fillStyle = "#3a3a3a"; c.fillRect(70, 186, 46, 60); });
ATLAS.add("manhole", 128, 128, (c, w, h) => { c.fillStyle = "#4b4844"; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.strokeStyle = "#2f2d2a"; c.lineWidth = 4;
  for (let r = 14; r < 62; r += 12){ c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } for (let a = 0; a < 16; a++){ c.save(); c.translate(64, 64); c.rotate(a*Math.PI/8); c.fillStyle = "#5c5853"; c.fillRect(-2, 14, 4, 46); c.restore(); }
  c.fillStyle = "#6a655e"; c.font = `700 20px ${JP}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("下水", 64, 64); });
ATLAS.add("tomare", 256, 96, (c, w, h) => { c.fillStyle = "#fff"; c.font = `700 84px ${JPG}`; c.textAlign = "center"; c.textBaseline = "middle"; c.save(); c.scale(1, 1); c.fillText("止まれ", w/2, h/2 + 4); c.restore(); });
ATLAS.add("clock", 128, 128, (c, w, h) => { c.fillStyle = "#f1ece0"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = "#1c1c1c"; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 12; i++){ c.save(); c.translate(64, 64); c.rotate(i*Math.PI/6); c.fillStyle = "#1c1c1c"; c.fillRect(-2, -56, 4, i % 3 ? 8 : 14); c.restore(); } });
ATLAS.add("poster0", 96, 136, (c, w, h) => { c.fillStyle = "#e8dcc0"; c.fillRect(0, 0, w, h); c.fillStyle = "#c0332a"; c.fillRect(0, 0, w, 40); c.fillStyle = "#fff"; c.font = `700 22px ${JPG}`; c.textAlign = "center"; c.fillText("夏祭り", w/2, 28);
  c.fillStyle = "#2a2a2a"; c.font = `600 11px ${TK.MONO}`; c.fillText("SUMMER FESTIVAL", w/2, 58); c.fillText("7.24 - 7.25", w/2, 74); c.fillStyle = "#e0a030"; for (let i = 0; i < 5; i++){ c.beginPath(); c.arc(20 + i*14, 104, 6, 0, 7); c.fill(); } grime(c, w, h, .4, 5); });
ATLAS.add("poster1", 96, 136, (c, w, h) => { c.fillStyle = "#1f2a3a"; c.fillRect(0, 0, w, h); c.fillStyle = "#f3b665"; c.font = `700 15px ${JPG}`; c.textAlign = "center"; c.fillText("最終電車", w/2, 30); c.font = `600 10px ${TK.MONO}`; c.fillStyle = "#e9e0cc"; c.fillText("LAST TRAIN 23:58", w/2, 50);
  c.strokeStyle = "#e9e0cc"; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 110); c.lineTo(86, 110); c.stroke(); for (let i = 0; i < 8; i++) c.fillRect(12 + i*10, 106, 4, 8); grime(c, w, h, .3, 6); });
ATLAS.add("poster2", 96, 136, (c, w, h) => { c.fillStyle = "#efe8d8"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a2a2a"; c.font = `700 14px ${JPG}`; c.textAlign = "center"; c.fillText("たずね人", w/2, 22); c.fillStyle = "#b9b0a0"; c.fillRect(22, 32, 52, 56);
  c.fillStyle = "#5a4a40"; c.beginPath(); c.arc(48, 56, 13, 0, 7); c.fill(); c.fillRect(32, 70, 32, 18); c.fillStyle = "#2a2a2a"; c.font = `600 9px ${TK.MONO}`; c.fillText("HAVE YOU SEEN", w/2, 102); c.fillText("THIS MAN?", w/2, 114); grime(c, w, h, .3, 7); });
ATLAS.add("poster3", 96, 136, (c, w, h) => { c.fillStyle = "#d8e4e8"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a5a8a"; c.font = `700 18px ${JPG}`; c.textAlign = "center"; c.fillText("防犯", w/2, 30); c.fillStyle = "#2a2a2a"; c.font = `600 10px ${TK.MONO}`; c.fillText("LOCK YOUR BIKE", w/2, 54);
  c.strokeStyle = "#2a5a8a"; c.lineWidth = 3; c.beginPath(); c.arc(34, 96, 14, 0, 7); c.arc(66, 96, 14, 0, 7); c.stroke(); grime(c, w, h, .25, 8); });
ATLAS.add("departures", 384, 128, (c, w, h) => { c.fillStyle = "#121314"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a2c2e"; c.fillRect(0, 0, w, 22); c.fillStyle = "#e8e4d8"; c.font = `700 13px ${JPG}`; c.textAlign = "left"; c.textBaseline = "middle";
  c.fillText("発車", 8, 11); c.font = `600 9px ${TK.MONO}`; c.fillText("DEPARTURES", 44, 12); c.textAlign = "right"; c.fillText("TRACK", w - 8, 12);
  const rows = [["21:04", "普通", "LOCAL", "KAIHIN", "1"], ["21:12", "快速", "RAPID", "THE CITY", "2"], ["21:31", "普通", "LOCAL", "THE YARDS", "1"], ["21:47", "普通", "LOCAL", "THE CITY", "2"]];
  rows.forEach((r, i) => { const y = 36 + i*24; c.fillStyle = i % 2 ? "#17191a" : "#121314"; c.fillRect(0, y - 12, w, 24); c.fillStyle = r[1] === "快速" ? "#ff8a4a" : "#ffb648"; c.textAlign = "left"; c.font = `700 15px ${TK.MONO}`; c.fillText(r[0], 8, y);
    c.font = `700 13px ${JPG}`; c.fillText(r[1], 70, y); c.font = `600 9px ${TK.MONO}`; c.fillText(r[2], 104, y + 1); c.fillStyle = "#e9e0c8"; c.font = `700 13px ${TK.MONO}`; c.fillText(r[3], 160, y); c.textAlign = "right"; c.fillStyle = "#7affa0"; c.fillText(r[4], w - 12, y); });
  c.globalAlpha = .12; c.fillStyle = "#000"; for (let y = 0; y < h; y += 2) c.fillRect(0, y, w, 1); c.globalAlpha = 1; });
ATLAS.add("fares", 256, 128, (c, w, h) => { c.fillStyle = "#f3f1ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#1c1c1c"; c.font = `700 12px ${JPG}`; c.textAlign = "left"; c.fillText("運賃表", 8, 16); c.font = `600 8px ${TK.MONO}`; c.fillText("FARES FROM HERE", 54, 16);
  c.strokeStyle = "#1b4a8a"; c.lineWidth = 5; c.beginPath(); c.moveTo(16, 70); c.lineTo(240, 70); c.stroke(); c.strokeStyle = "#c0332a"; c.lineWidth = 3; c.beginPath(); c.moveTo(128, 70); c.lineTo(128, 112); c.lineTo(220, 112); c.stroke();
  const st = [[16, 70, 190], [52, 70, 160], [88, 70, 140], [128, 70, 0], [168, 70, 140], [204, 70, 190], [240, 70, 230], [174, 112, 170], [220, 112, 210]];
  for (const [x, y, f] of st){ c.fillStyle = f ? "#fff" : "#c0332a"; c.beginPath(); c.arc(x, y, f ? 5 : 7, 0, 7); c.fill(); c.strokeStyle = "#1c1c1c"; c.lineWidth = 1.5; c.stroke(); if (f){ c.fillStyle = "#1c1c1c"; c.font = `700 10px ${TK.MONO}`; c.textAlign = "center"; c.fillText(String(f), x, y - 12); } }
  grime(c, w, h, .2, 11); });
ATLAS.add("lost", 96, 136, (c, w, h) => { c.fillStyle = "#f2ecd8"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a2a2a"; c.font = `700 15px ${JPG}`; c.textAlign = "center"; c.fillText("お忘れ物", w/2, 24); c.font = `600 9px ${TK.MONO}`; c.fillText("LOST PROPERTY", w/2, 42); c.fillText("ASK AT THE WINDOW", w/2, 56);
  c.strokeStyle = "#2a2a2a"; c.lineWidth = 2; c.strokeRect(26, 72, 44, 30); c.beginPath(); c.moveTo(40, 72); c.lineTo(40, 64); c.lineTo(56, 64); c.lineTo(56, 72); c.stroke(); grime(c, w, h, .3, 12); });
ATLAS.add("platform1", 192, 64, (c, w, h) => { c.fillStyle = "#f3f1ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#1b4a8a"; c.fillRect(0, 0, 54, h); c.fillStyle = "#fff"; c.font = `700 40px ${JPG}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("1", 27, h/2 + 2);
  c.fillStyle = "#1c1c1c"; c.font = `700 24px ${JPG}`; c.fillText("のりば", 122, h/2 - 6); c.font = `600 10px ${TK.MONO}`; c.fillText("PLATFORM 1", 122, h/2 + 18); });
ATLAS.add("platform2", 192, 64, (c, w, h) => { c.fillStyle = "#f3f1ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#1b4a8a"; c.fillRect(0, 0, 54, h); c.fillStyle = "#fff"; c.font = `700 40px ${JPG}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("2", 27, h/2 + 2);
  c.fillStyle = "#1c1c1c"; c.font = `700 24px ${JPG}`; c.fillText("のりば", 122, h/2 - 6); c.font = `600 10px ${TK.MONO}`; c.fillText("PLATFORM 2", 122, h/2 + 18); });
ATLAS.add("fumikiri", 96, 96, (c, w, h) => { c.fillStyle = "#f0c22a"; c.fillRect(0, 0, w, h); c.fillStyle = "#1c1c1c"; for (let i = -4; i < 8; i += 2){ c.beginPath(); c.moveTo(i*16, 0); c.lineTo(i*16 + 16, 0); c.lineTo(i*16 + 16 + h, h); c.lineTo(i*16 + h, h); c.fill(); } });
ATLAS.add("kiosk", 256, 64, (c, w, h) => { c.fillStyle = "#1e5a3a"; c.fillRect(0, 0, w, h); c.fillStyle = "#f4ecd8"; c.font = `700 30px ${JPG}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("売店", w*.3, h/2); c.font = `600 13px ${TK.MONO}`; c.fillText("NEWS  DRINKS", w*.7, h/2); });
ATLAS.add("konbini", 512, 80, (c, w, h) => { c.fillStyle = "#f6f6f2"; c.fillRect(0, 0, w, h); const st = ["#2a8a4a", "#f0a030", "#d8452f"]; st.forEach((s, i) => { c.fillStyle = s; c.fillRect(0, 10 + i*8, w, 6); });
  c.fillStyle = "#1d5a3a"; c.font = `800 30px ${JPG}`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("24", 16, 58); c.font = `700 22px ${TK.FONT}`; c.fillText("OPEN ALL NIGHT", 66, 60); });
ATLAS.add("halcyon", 256, 96, (c, w, h) => { c.fillStyle = "#1e1d1b"; c.fillRect(0, 0, w, h); c.strokeStyle = "#c9a54a"; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12);
  c.fillStyle = "#c9a54a"; c.beginPath(); c.arc(44, 54, 22, Math.PI, 0); c.fill(); for (let i = 0; i < 7; i++){ c.save(); c.translate(44, 54); c.rotate(Math.PI + i*Math.PI/6); c.fillRect(24, -2, 10, 4); c.restore(); }
  c.font = `700 26px ${TK.FONT}`; c.textBaseline = "middle"; c.fillText("HALCYON", 82, 42); c.font = `600 12px ${TK.MONO}`; c.fillText("GUILD  SOUTH GARAGE", 84, 68); });
ATLAS.add("laundry", 384, 80, (c, w, h) => { c.fillStyle = "#e6eef0"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a5a8a"; c.font = `700 34px ${JPG}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("コインランドリー", w/2, h*.45);
  c.font = `600 12px ${TK.MONO}`; c.fillStyle = "#4a6a7a"; c.fillText("COIN LAUNDRY  OPEN 24H", w/2, h*.84); grime(c, w, h, .2, 9); });
ATLAS.add("bus", 64, 96, (c, w, h) => { c.fillStyle = "#f3f1ea"; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.strokeStyle = "#c0332a"; c.lineWidth = 6; c.stroke(); c.fillStyle = "#1c1c1c"; c.font = `700 18px ${JPG}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("バス", 32, 32);
  c.fillStyle = "#e6e0d0"; c.fillRect(6, 66, 52, 26); c.fillStyle = "#333"; for (let i = 0; i < 4; i++) c.fillRect(10, 70 + i*5, 30 + (i*7) % 14, 2); });
ATLAS.add("ema", 128, 64, (c, w, h) => { c.fillStyle = "#c9a878"; c.fillRect(0, 0, w, h); c.fillStyle = "#3a2a1c"; c.font = `600 13px ${TK.HAND}`; for (let i = 0; i < 4; i++) c.fillText("— ".repeat(3 + i % 3), 10, 16 + i*13); });
ATLAS.add("shimenawa", 64, 64, (c, w, h) => { c.fillStyle = "#f6f2e6"; c.fillRect(0, 0, w, h); });
ATLAS.add("rail_notice", 128, 96, (c, w, h) => { c.fillStyle = "#f3f1ea"; c.fillRect(0, 0, w, h); c.fillStyle = "#c0332a"; c.fillRect(0, 0, w, 22); c.fillStyle = "#fff"; c.font = `700 14px ${JPG}`; c.textAlign = "center"; c.fillText("線路内立入禁止", w/2, 16);
  c.fillStyle = "#1c1c1c"; c.font = `600 10px ${TK.MONO}`; c.fillText("KEEP OFF THE TRACKS", w/2, 44); c.fillText("DANGER", w/2, 62); grime(c, w, h, .3, 12); });
// Kagari and Mina's house: the nameplate on the gate, the kitchen calendar, the note on the rice cooker, the plate left out, Mina's star chart, a run sheet
ATLAS.add("homePlate", 128, 48, (c, w, h) => { c.fillStyle = "#d9c9a4"; c.fillRect(0, 0, w, h); c.strokeStyle = "#7a5f3c"; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
  c.fillStyle = "#2a2018"; c.font = `700 30px ${JP}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("石田", w/2, h/2 + 2); grime(c, w, h, .4, 61); });
ATLAS.add("homeCal", 96, 128, (c, w, h) => { c.fillStyle = "#f4f1e8"; c.fillRect(0, 0, w, h); c.fillStyle = "#6a8a9a"; c.fillRect(0, 0, w, 46); c.fillStyle = "#e8eef0"; for (let i = 0; i < 6; i++){ c.beginPath(); c.arc(12 + i*15, 24 + (i % 2)*6, 3 + (i % 3), 0, 7); c.fill(); }
  c.fillStyle = "#2a2a2a"; c.textAlign = "left"; c.font = `600 6px ${TK.MONO}`;
  for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++){ const d = r*7 + k - 2; if (d < 1 || d > 30) continue; const x = 6 + k*12.5, y = 70 + r*12; c.fillStyle = k === 0 ? "#c0332a" : "#3a3a3a"; c.fillText(String(d), x, y); }
  c.strokeStyle = "#c0332a"; c.lineWidth = 1.2; for (const [k, r] of [[3, 1], [5, 2], [2, 3], [4, 4]]){ c.beginPath(); c.arc(9 + k*12.5, 68 + r*12, 5, 0, 7); c.stroke(); }
  c.fillStyle = "#2a3a6a"; c.font = `600 7px ${TK.HAND}`; for (const [k, r] of [[1, 1], [6, 2], [3, 3], [1, 4]]) c.fillText("run", 4 + k*12.5, 74 + r*12); grime(c, w, h, .15, 62); });
ATLAS.add("homeNote", 96, 72, (c, w, h) => { c.fillStyle = "#f2e27a"; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(0,0,0,.08)"; c.fillRect(0, 0, w, 10);
  c.fillStyle = "#2a2a3a"; c.font = `600 15px ${TK.HAND}`; c.textAlign = "left"; c.fillText("2 cups.", 8, 28); c.fillText("water to the 2.", 8, 45); c.fillText("left button. -K", 8, 62); });
ATLAS.add("homeNote2", 96, 56, (c, w, h) => { c.fillStyle = "#f4f0e2"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(60,90,140,.25)"; for (let y = 14; y < h; y += 12){ c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = "#2a2a3a"; c.font = `600 16px ${TK.HAND}`; c.textAlign = "left"; c.fillText("eat this.", 8, 24); c.fillText("back late.", 8, 44); });
ATLAS.add("homeStars", 128, 128, (c, w, h) => { c.fillStyle = "#16203a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(220,230,255,.35)"; c.lineWidth = 1; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); c.beginPath(); c.arc(64, 64, 30, 0, 7); c.stroke();
  let s = 77; const r = () => { s = (s*16807) % 2147483647; return s/2147483647; }; for (let i = 0; i < 140; i++){ c.fillStyle = `rgba(235,240,255,${.3 + r()*.7})`; const a = r()*6.28, d = Math.sqrt(r())*58; c.fillRect(64 + Math.cos(a)*d, 64 + Math.sin(a)*d, r() < .1 ? 2 : 1, r() < .1 ? 2 : 1); }
  c.strokeStyle = "rgba(200,220,255,.8)"; c.lineWidth = 1; const L = [[30, 40], [44, 34], [56, 42], [70, 38], [84, 30], [92, 44], [78, 52]]; c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  c.fillStyle = "#eef2ff"; for (const [x, y] of L){ c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); } c.fillStyle = "#c8d4f0"; c.font = `600 8px ${TK.MONO}`; c.textAlign = "center"; c.fillText("THE WINTER SKY", 64, 118); });
ATLAS.add("homeFusuma", 96, 192, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#e9dcb8"); g.addColorStop(1, "#ddcda4"); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(255,250,235,.45)"; for (const [y, k] of [[40, 1], [118, -1]]){ c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x*.09 + k)*4); c.lineTo(w, y + 18); for (let x = w; x >= 0; x -= 8) c.lineTo(x, y + 18 + Math.sin(x*.07)*3); c.fill(); } // bands of mist
  c.strokeStyle = "rgba(70,60,45,.75)"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(30, h); c.bezierCurveTo(36, 150, 22, 120, 44, 92); c.bezierCurveTo(56, 76, 50, 60, 62, 44); c.stroke(); // a pine, brushed in
  c.fillStyle = "rgba(58,78,52,.7)"; for (const [x, y, r] of [[44, 92, 16], [60, 48, 13], [30, 124, 12], [70, 70, 10]]){ c.beginPath(); c.ellipse(x, y, r*1.5, r*.55, -.1, 0, 7); c.fill(); }
  c.strokeStyle = "rgba(120,95,55,.35)"; c.lineWidth = 1; c.strokeRect(1, 1, w - 2, h - 2); grime(c, w, h, .12, 64); });
ATLAS.add("homePhoto", 64, 80, (c, w, h) => { c.fillStyle = "#2a2622"; c.fillRect(0, 0, w, h); c.fillStyle = "#efe9dc"; c.fillRect(4, 4, w - 8, h - 8);
  const g = c.createLinearGradient(0, 8, 0, h - 8); g.addColorStop(0, "#9ab0b8"); g.addColorStop(1, "#c8b48a"); c.fillStyle = g; c.fillRect(8, 8, w - 16, h - 22);
  c.fillStyle = "#3a3b3e"; c.beginPath(); c.ellipse(w/2, h - 14, 16, 14, 0, Math.PI, 0); c.fill(); c.fillStyle = "#d8b090"; c.beginPath(); c.ellipse(w/2, 34, 8, 10, 0, 0, 7); c.fill(); // a man, head and shoulders
  c.fillStyle = "#1e1a18"; c.beginPath(); c.ellipse(w/2, 27, 9, 6, 0, Math.PI, 0); c.fill(); c.strokeStyle = "#6a1e2a"; c.lineWidth = 1.6; for (const sx of [-1, 1]) c.strokeRect(w/2 + sx*4.5 - 3.5, 31, 7, 4.5); // the dark wine-red glasses
  grime(c, w, h, .2, 65); });
ATLAS.add("homeRun", 96, 128, (c, w, h) => { c.fillStyle = "#efece2"; c.fillRect(0, 0, w, h); c.fillStyle = "#1f2a36"; c.fillRect(0, 0, w, 20); c.fillStyle = "#c9a54a"; c.font = `700 9px ${TK.FONT}`; c.textAlign = "left"; c.fillText("HALCYON  RUN SHEET", 6, 13);
  c.fillStyle = "#3a3a3a"; c.font = `600 6px ${TK.MONO}`; for (let i = 0; i < 9; i++){ const y = 32 + i*10; c.fillRect(6, y + 2, w - 12, .6); c.fillText(["PICKUP", "DROP", "LOAD", "SIGN"][i % 4], 6, y); }
  c.fillStyle = "#2a3a6a"; c.font = `600 8px ${TK.HAND}`; c.fillText("crates x4", 40, 32); c.fillText("east yard", 40, 42); c.fillText("ok", 40, 72); grime(c, w, h, .25, 63); });

/* ============================================================
   LAYOUT: the town on a 1 m grid.
   Core (y 0) from the river road to the foot of the stone wall, the upper terrace (y 6) behind it,
   one electrified double line through the middle (east to west), two level crossings, the station square,
   the shopping street running south from the station, lanes, the riverside road. Beyond: paddies over the river, hills, mountains.
============================================================ */
const HALF = 600; // half the town's width, east to west
const GX0 = -HALF, GX1 = HALF, GZ0 = -240, GZ1 = 240, GW = GX1 - GX0, GD = GZ1 - GZ0;
const C = { OUT: 255, LOT: 0, ROAD: 1, WALK: 2, RAIL: 3, PLAZA: 4, BLD: 5, GREEN: 6, LANE: 7, CROSS: 8, STREET: 9, STAIR: 10 };
T.C = C;
const grid = new Uint8Array(GW*GD).fill(C.OUT), lvl = new Float32Array(GW*GD);
const gi = (x, z) => (Math.floor(z) - GZ0)*GW + (Math.floor(x) - GX0);
const inG = (x, z) => x >= GX0 && x < GX1 && z >= GZ0 && z < GZ1;
const cell = (x, z) => inG(x, z) ? grid[gi(x, z)] : C.OUT;
const fillR = (x0, z0, x1, z1, v, onlyIf) => { for (let z = Math.max(GZ0, Math.floor(z0)); z < Math.min(GZ1, Math.ceil(z1)); z++) for (let x = Math.max(GX0, Math.floor(x0)); x < Math.min(GX1, Math.ceil(x1)); x++){ const i = (z - GZ0)*GW + (x - GX0); if (onlyIf === undefined || onlyIf(grid[i])) grid[i] = v; } };
T.cell = cell;
// rails and levels
const RAIL = { z1: 18.5, z2: 23.5, zc: 21, gauge: 1.067, x0: -1400, x1: 1400, cor0: 12, cor1: 30 }; T.RAIL = RAIL;
const TER = { x0: -280, x1: 220, z0: 122, z1: 238, y: 6 }; T.TER = TER;
const CORE = { x0: -HALF, x1: HALF, z0: -240, z1: 122 }; T.HALF = HALF;
fillR(CORE.x0, CORE.z0, CORE.x1, CORE.z1, C.LOT);
fillR(TER.x0, TER.z0, TER.x1, TER.z1, C.LOT);
for (let z = TER.z0; z < TER.z1; z++) for (let x = TER.x0; x < TER.x1; x++) lvl[gi(x, z)] = TER.y;
fillR(CORE.x0, RAIL.cor0, CORE.x1, RAIL.cor1, C.RAIL);
// roads: [x0, z0, x1, z1, kind]  (rectangles; kind ROAD gets 2.5 m walks, LANE gets painted edges, STREET is paved shopping street)
const ROADS = [
  [-HALF, 2.5, -40, 9.5, C.ROAD], [40, 2.5, HALF, 9.5, C.ROAD],                // south rail road (split by the station square)
  [-HALF, 36.5, HALF, 43.5, C.ROAD],                                            // north rail road
  [-HALF, 97, HALF, 103, C.LANE],                                               // under the wall
  [-HALF, -74, HALF, -66, C.ROAD], [-HALF, -153.5, HALF, -146.5, C.ROAD], [-HALF, -232, HALF, -224, C.ROAD],
  [-HALF, -232, -(HALF - 8), 103, C.ROAD], [HALF - 8, -232, HALF, 103, C.ROAD],             // west and east edges
  // the outer quarters past the old edge roads: the west houses and the east yards, lanes north and south of the line
  [-HALF + 8, -112, -364, -108, C.LANE], [364, -112, HALF - 8, -108, C.LANE], [-HALF + 8, -192, -364, -188, C.LANE], [364, -192, HALF - 8, -188, C.LANE],
  [-462.5, -224, -457.5, 2.5, C.LANE], [-522.5, -224, -517.5, 2.5, C.LANE], [457.5, -224, 462.5, 2.5, C.LANE], [517.5, -224, 522.5, 2.5, C.LANE],
  [-436, -224, -428, 97, C.ROAD], [428, -224, 436, 97, C.ROAD],             // the old edge roads moved out a quarter; these are the new through roads
  [-462.5, 43.5, -457.5, 97, C.LANE], [-532.5, 43.5, -527.5, 97, C.LANE], [457.5, 43.5, 462.5, 97, C.LANE], [527.5, 43.5, 532.5, 97, C.LANE],
  [-HALF + 8, 68, -364, 72, C.LANE], [364, 68, HALF - 8, 72, C.LANE],
  [-4.5, -224, 4.5, -36, C.STREET],                                            // the shopping street
  [-153.5, -224, -146.5, 97, C.ROAD], [186.5, -224, 193.5, 97, C.ROAD],      // Lantern lane and the east road, both over the line
  [-252.5, -224, -247.5, 2.5, C.LANE], [-77.5, -224, -72.5, 2.5, C.LANE], [92.5, -224, 97.5, 2.5, C.LANE], [267.5, -224, 272.5, 2.5, C.LANE],
  [-252.5, 43.5, -247.5, 97, C.LANE], [-62.5, 43.5, -57.5, 97, C.LANE], [57.5, 43.5, 62.5, 97, C.LANE], [267.5, 43.5, 272.5, 97, C.LANE],
  [-44, -40, -37, 9.5, C.ROAD], [37, -40, 44, 9.5, C.ROAD], [-44, -43, 44, -36, C.ROAD],   // around the square
  // terrace
  [-280, 137, 220, 143, C.LANE], [-153, 103, -147, 238, C.ROAD], [147.5, 143, 152.5, 238, C.LANE], [-232.5, 143, -227.5, 238, C.LANE],
];
T.ROADS = ROADS;
for (const r of ROADS) fillR(r[0], r[1], r[2], r[3], r[4], c => (c !== C.OUT || r[1] >= TER.z0 - 20) && !(c === C.ROAD && r[4] !== C.ROAD));
// level crossings: road over the corridor
for (const xc of [-432, -150, 190, 432]){ fillR(xc - 3.5, RAIL.cor0, xc + 3.5, RAIL.cor1, C.CROSS); }
T.CROSSINGS = [-432, -150, 190, 432];
// the ramp up to the terrace on Lantern lane (core side of the wall) and the shrine stair
const RAMP = { x0: -153, x1: -147, z0: 103, z1: 134 }; T.RAMP = RAMP;
const STAIR = { x0: -4, x1: 4, z0: 104, z1: 122 }; T.STAIR = STAIR;
fillR(RAMP.x0, RAMP.z0, RAMP.x1, RAMP.z1, C.ROAD);
fillR(STAIR.x0, STAIR.z0, STAIR.x1, STAIR.z1, C.STAIR);
// station square (paved plaza) and the station footprint
fillR(-37, -36, 37, 2.5, C.PLAZA);
const STATION = { x0: -18, x1: 18, z0: -4, z1: 12 }; T.STATION = STATION;
// sidewalks: 2.5 m beside every ROAD, 1.8 m beside the STREET is part of the paving already
{ const add = []; for (let z = GZ0; z < GZ1; z++) for (let x = GX0; x < GX1; x++){ const v = grid[gi(x, z)]; if (v !== C.ROAD) continue;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++){ if (Math.abs(dx) + Math.abs(dz) > 3 || (dx && dz)) continue; const xx = x + dx, zz = z + dz; if (!inG(xx, zz)) continue; const k = gi(xx, zz); if (grid[k] === C.LOT && (Math.abs(dx) <= 2 && Math.abs(dz) <= 2)) add.push(k); } }
  for (const k of add) grid[k] = C.WALK; }
// the river bank road edge: keep a green strip on the embankment
fillR(CORE.x0, CORE.z0, CORE.x1, -234, C.GREEN, c => c === C.LOT || c === C.WALK);

/* ---------- heights: town plates, the ramp, the stair, then terrain outside ---------- */
const sm = TK.sm, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx*fx*(3 - 2*fx), w = fz*fz*(3 - 2*fz), h = (a, b) => { const s = Math.sin(a*127.1 + b*311.7)*43758.5453; return s - Math.floor(s); };
  return TK.lerp(TK.lerp(h(i, j), h(i + 1, j), u), TK.lerp(h(i, j + 1), h(i + 1, j + 1), u), w); };
const fbm2 = (x, z) => vn(x, z)*.5 + vn(x*2.03 + 5, z*2.03)*.25 + vn(x*4.1, z*4.1 + 9)*.125 + vn(x*8.3 + 3, z*8.3)*.0625;
const RIVER = { z0: -262, z1: -240, y: -2.6, bed: -4.2 }; T.RIVER = RIVER;
const PADDY = { x0: -HALF - 60, x1: HALF + 60, z0: -450, z1: -266, y: -.7 }; T.PADDY = PADDY;
const CITY = { x0: 520, x1: 1500, z0: -1500, z1: -820 }; T.CITY = CITY;
const BRIDGES = [{ x: 0, w: 9 }, { x: -150, w: 7 }, { x: 190, w: 7 }]; T.BRIDGES = BRIDGES;
// distance from a point to the flat zones (core, terrace, paddies); hills rise from there
const dRect = (x, z, r) => { const dx = Math.max(r.x0 - x, 0, x - r.x1), dz = Math.max(r.z0 - z, 0, z - r.z1); return Math.hypot(dx, dz); };
function terrainRaw(x, z){
  const dC = dRect(x, z, { x0: CORE.x0, x1: CORE.x1, z0: RIVER.z0 - 4, z1: CORE.z1 }), dT = dRect(x, z, TER), dP = dRect(x, z, PADDY);
  const dK = dRect(x, z, CITY), d = Math.min(dC, dT + 4, dP, dK);
  if (dK < 1e-6) return -1;
  let base = dC < 1 && z > RIVER.z1 ? 0 : 0;
  // hills: north rises highest (behind the terrace), mountains past 600 m
  const ridge = fbm2(x*.004 + 3, z*.004)*1.4, n2 = fbm2(x*.02, z*.02);
  let h = sm(0, 180, d)*(26 + ridge*40) + sm(120, 520, d)*(90 + ridge*120) + (n2 - .5)*sm(10, 80, d)*14;
  if (z > TER.z1) h += sm(TER.z1, TER.z1 + 160, z)*30*(.6 + ridge*.5);
  const inTer = dT < 1e-6, inP = dP < 1e-6;
  if (inTer) return TER.y;
  if (inP) return PADDY.y;
  if (dC < 1e-6 && z >= RIVER.z1) return 0;
  // river channel
  if (z < RIVER.z1 + 6 && z > RIVER.z0 - 6 && x > PADDY.x0 - 60 && x < PADDY.x1 + 60){ const q = Math.min(z - (RIVER.z0 - 6), (RIVER.z1 + 6) - z); return Math.min(h, TK.lerp(0, RIVER.bed, sm(0, 6, q))); }
  // the terrace sits on the slope: behind it the hill, at its sides a bank
  return h + (z > TER.z0 && z < TER.z1 + 40 ? sm(0, 30, dT)*TER.y : 0);
}
// the rail corridor is cut through the hills at rail level; the cut walls rise to the hill
function terrain(x, z){
  let h = terrainRaw(x, z);
  const dz = Math.abs(z - RAIL.zc);
  if (Math.abs(x) > 300){ const cut = dz < 9 ? 0 : (dz - 9)*1.3; if (h > cut) h = Math.min(h, cut + Math.max(0, h - cut)*sm(9, 60, dz)); }
  return h;
}
T.terrain = terrain;
// where the line goes into the hills: tunnel portals
T.PORTALS = []; for (const s of [-1, 1]){ for (let x = 300; x < 1300; x += 2){ if (terrainRaw(s*x, RAIL.zc + 12) > 11){ T.PORTALS.push(s*x); break; } } }
// the level you stand on (plates, ramp, stair, bridges), or the terrain outside the plates
function groundAt(x, z, y = Infinity){
  if (T.SURF){ let best = -Infinity; for (const s of T.SURF) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1){ const h = s.y(x, z); if (h <= y + .6 && h > best) best = h; } if (best > -Infinity) return best; }
  if (x >= RAMP.x0 && x <= RAMP.x1 && z >= RAMP.z0 && z <= RAMP.z1) return clamp((z - RAMP.z0)/(RAMP.z1 - RAMP.z0 - 3), 0, 1)*TER.y;
  if (x >= STAIR.x0 && x <= STAIR.x1 && z >= STAIR.z0 && z <= STAIR.z1) return clamp((z - STAIR.z0)/(STAIR.z1 - STAIR.z0), 0, 1)*TER.y;
  for (const b of BRIDGES) if (Math.abs(x - b.x) < b.w/2 + .5 && z > RIVER.z0 - 6 && z < RIVER.z1 + 6) return .35;
  if (inG(x, z)){ const v = grid[gi(x, z)]; if (v !== C.OUT) return lvl[gi(x, z)] + (v === C.WALK || v === C.GREEN ? .15 : v === C.PLAZA ? .12 : 0); }
  return terrain(x, z);
}
T.groundAt = groundAt;
T.grid = grid; T.gi = gi; T.inG = inG; T.GX0 = GX0; T.GZ0 = GZ0; T.GW = GW; T.GD = GD;

/* ============================================================
   GROUND: plates merged from the grid (cut at tile edges), curbs, painted lines, gutters, manholes.
============================================================ */
const U1 = gBox(1, 1, 1);
// an axis-aligned slab in world space, any size: a unit box scaled
function slab(x0, z0, x1, z1, y0, y1, col, surf, fin = "matte", o){ const t = tileOf((x0 + x1)/2, (z0 + z1)/2);
  emit(bufOf(t, fin), U1, mat((x0 + x1)/2, (y0 + y1)/2, (z0 + z1)/2, 0, 0, 0, x1 - x0, y1 - y0, z1 - z0), col, surf, Math.min(y0, 0), o); }
T.slab = slab;
// any box in world space with a yaw
function wbox(x, y, z, w, h, d, ry, col, surf, fin = "matte", o){ emit(bufOf(tileOf(x, z), fin), U1, mat(x, y, z, ry, 0, 0, w, h, d), col, surf, y - h/2, o); }
T.wbox = wbox;
const PLATE = {
  [C.ROAD]:   { top: 0,   col: "#3d3b38", surf: S.asphalt },
  [C.CROSS]:  { top: 0,   col: "#3d3b38", surf: S.asphalt },
  [C.LANE]:   { top: 0,   col: "#4a4844", surf: S.asphalt },
  [C.WALK]:   { top: .15, col: "#8e897f", surf: S.paving },
  [C.PLAZA]:  { top: .12, col: "#9b9284", surf: S.paving },
  [C.STREET]: { top: .05, col: "#8a8072", surf: S.paving },
  [C.LOT]:    { top: .04, col: "#6b6352", surf: S.ballast },
  [C.BLD]:    { top: .04, col: "#6b6352", surf: S.ballast },
  [C.GREEN]:  { top: .15, col: "#56663a", surf: S.foliage },
  [C.RAIL]:   { top: -.02, col: "#6a645c", surf: S.ballast },
};
function buildGround(){
  const seen = new Uint8Array(GW*GD);
  for (let z = GZ0; z < GZ1; z++) for (let x = GX0; x < GX1; x++){
    const i = gi(x, z); if (seen[i]) continue; const v = grid[i]; if (v === C.OUT || v === C.STAIR){ seen[i] = 1; continue; }
    const L = lvl[i], tx = Math.floor(x/TILE)*TILE + TILE, tz = Math.floor(z/TILE)*TILE + TILE;
    let x1 = x; while (x1 + 1 < Math.min(GX1, tx) && !seen[gi(x1 + 1, z)] && grid[gi(x1 + 1, z)] === v && lvl[gi(x1 + 1, z)] === L) x1++;
    let z1 = z; outer: while (z1 + 1 < Math.min(GZ1, tz)){ for (let q = x; q <= x1; q++){ const k = gi(q, z1 + 1); if (seen[k] || grid[k] !== v || lvl[k] !== L) break outer; } z1++; }
    for (let zz = z; zz <= z1; zz++) for (let q = x; q <= x1; q++) seen[gi(q, zz)] = 1;
    const P = PLATE[v] || PLATE[C.LOT]; slab(x, z, x1 + 1, z1 + 1, L - .6, L + P.top, P.col, P.surf);
  }
}
const isRoadish = v => v === C.ROAD || v === C.CROSS || v === C.LANE;
const isRaised = v => v === C.WALK || v === C.GREEN || v === C.PLAZA;
// curbs between raised walks and roads; white edge lines and gutters on lanes
function buildEdges(){
  const run = (horiz, test, emitRun) => {
    if (horiz){ for (let z = GZ0 + 1; z < GZ1; z++){ let s = null, kind = 0; for (let x = GX0; x <= GX1; x++){ const k = x < GX1 ? test(cell(x, z - 1), cell(x, z)) : 0;
      if (k && s === null){ s = x; kind = k; } else if ((k !== kind) && s !== null){ emitRun(s, x, z, kind); s = k ? x : null; kind = k; } } } }
    else { for (let x = GX0 + 1; x < GX1; x++){ let s = null, kind = 0; for (let z = GZ0; z <= GZ1; z++){ const k = z < GZ1 ? test(cell(x - 1, z), cell(x, z)) : 0;
      if (k && s === null){ s = z; kind = k; } else if ((k !== kind) && s !== null){ emitRun(s, z, x, kind); s = k ? z : null; kind = k; } } } } };
  // kind 1: raised on the low side (-), kind 2: raised on the high side (+)
  const curbT = (a, b) => (isRaised(a) && isRoadish(b)) ? 1 : (isRoadish(a) && isRaised(b)) ? 2 : 0;
  const curb = (a0, a1, c, k, horiz) => { const L = lvl[gi(horiz ? a0 : c, horiz ? c : a0)] || 0, off = k === 1 ? -.12 : .12;
    for (let a = a0; a < a1; a += 1.0){ const b = Math.min(a1, a + 1.0) - .02; if (horiz) wbox((a + b)/2, L + .09, c + off, b - a, .2, .24, 0, "#a8a399", S.concrete); else wbox(c + off, L + .09, (a + b)/2, .24, .2, b - a, 0, "#a8a399", S.concrete); } };
  run(true, curbT, (a0, a1, z, k) => curb(a0, a1, z, k, true)); run(false, curbT, (a0, a1, x, k) => curb(a0, a1, x, k, false));
  // lanes: a painted white edge line and a row of concrete gutter lids along each side
  const laneT = (a, b) => (a === C.LANE && b !== C.LANE && !isRoadish(b) && b !== C.STREET) ? 1 : (b === C.LANE && a !== C.LANE && !isRoadish(a) && a !== C.STREET) ? 2 : 0;
  const lane = (a0, a1, c, k, horiz) => { const L = lvl[gi(horiz ? a0 : c, horiz ? c : a0)] || 0, s = k === 1 ? 1 : -1; // s points into the lane
    for (let a = a0; a < a1; a += 1){ const b = Math.min(a1, a + 1) - .03, mid = (a + b)/2, lid = (Math.floor(a) % 6 === 0);
      if (horiz){ wbox(mid, L + .015, c + s*.25, b - a, .03, .48, 0, lid ? "#5c5a55" : "#8b877e", S.concrete); } else wbox(c + s*.25, L + .015, mid, .48, .03, b - a, 0, lid ? "#5c5a55" : "#8b877e", S.concrete); }
    if (horiz) wbox((a0 + a1)/2, L + .006, c + s*.7, a1 - a0, .012, .14, 0, "#e9e6dc", S.paint); else wbox(c + s*.7, L + .006, (a0 + a1)/2, .14, .012, a1 - a0, 0, "#e9e6dc", S.paint); };
  run(true, laneT, (a0, a1, z, k) => lane(a0, a1, z, k, true)); run(false, laneT, (a0, a1, x, k) => lane(a0, a1, x, k, false));
}
// road paint: dashed centre lines, stop lines with the painted word, zebras where the street crosses a road, manholes
function buildPaint(){
  const free = (x, z) => { const v = cell(x, z); return !(isRoadish(v) || v === C.STREET || v === C.PLAZA || v === C.CROSS); };
  for (const r of ROADS){ if (r[4] !== C.ROAD) continue; const w = r[2] - r[0], d = r[3] - r[1], along = w > d, L = lvl[gi(r[0] + .5, r[1] + .5)] || 0;
    const half = (along ? d : w)/2, cA = along ? (r[1] + r[3])/2 : (r[0] + r[2])/2, a0 = along ? r[0] : r[1], a1 = along ? r[2] : r[3];
    for (let a = a0 + 2; a < a1 - 2; a += 6){ const px = along ? a + 1.5 : cA, pz = along ? cA : a + 1.5;
      const ok = along ? (free(px, cA + half + 1.5) || free(px, cA - half - 1.5)) && cell(px, cA) !== C.CROSS : (free(cA + half + 1.5, pz) || free(cA - half - 1.5, pz)) && cell(cA, pz) !== C.CROSS;
      if (!ok) continue; if (along) wbox(px, L + .006, pz, 3, .012, .15, 0, "#e9e6dc", S.paint); else wbox(px, L + .006, pz, .15, .012, 3, 0, "#e9e6dc", S.paint); }
    for (let a = a0 + 17; a < a1 - 10; a += 41 + (Math.abs(a*7) % 13)){ const px = along ? a : cA + 1.2, pz = along ? cA - 1.2 : a; if (!isRoadish(cell(px, pz))) continue;
      emit(bufOf(tileOf(px, pz), "sign"), gPlane(.66, .66), mat(px, L + .012, pz, 0, -Math.PI/2), "#ffffff", S.metal, -99, slotUV("manhole")); }
  }
  for (const r of ROADS){ if (r[4] !== C.LANE) continue; const w = r[2] - r[0], d = r[3] - r[1], along = w > d, L = lvl[gi(r[0] + .5, r[1] + .5)] || 0, cA = along ? (r[1] + r[3])/2 : (r[0] + r[2])/2;
    for (const end of [0, 1]){ const a = along ? (end ? r[2] : r[0]) : (end ? r[3] : r[1]), dir = end ? 1 : -1, beyond = along ? cell(a + dir*1.5, cA) : cell(cA, a + dir*1.5);
      if (beyond !== C.ROAD) continue; const sA = a - dir*1.5, tA = a - dir*4.2, wid = (along ? d : w) - 1.6;
      if (along){ wbox(sA, L + .006, cA, .4, .012, wid, 0, "#e9e6dc", S.paint); emit(bufOf(tileOf(tA, cA), "sign"), gPlane(wid*.8, 1.3), mat(tA, L + .012, cA, -dir*Math.PI/2, -Math.PI/2), "#ffffff", S.paint, -99, slotUV("tomare")); }
      else { wbox(cA, L + .006, sA, wid, .012, .4, 0, "#e9e6dc", S.paint); emit(bufOf(tileOf(cA, tA), "sign"), gPlane(wid*.8, 1.3), mat(cA, L + .012, tA, end ? Math.PI : 0, -Math.PI/2), "#ffffff", S.paint, -99, slotUV("tomare")); } } }
  // zebras: the shopping street over the main roads, the square's south road, Lantern lane over the rail roads
  const zebra = (cx, cz, roadW, band, roadAlongX) => { for (let k = -roadW/2 + .6; k < roadW/2 - .3; k += .9) roadAlongX ? wbox(cx, .006, cz + k, band, .012, .45, 0, "#ecebe4", S.paint) : wbox(cx + k, .006, cz, .45, .012, band, 0, "#ecebe4", S.paint); };
  zebra(0, -70, 8, 3.2, true); zebra(0, -150, 7, 3.2, true); zebra(0, -228, 8, 3.2, true); zebra(0, -39.5, 7, 3.2, true);
  zebra(-150, -2, 7, 3, false); zebra(190, -2, 7, 3, false); zebra(-40.5, -20, 7, 3, false); zebra(40.5, -20, 7, 3, false);
}
const slotUV = name => { const s = ATLAS.slot(name); return { us: s.w, vs: s.h, u0: s.u, v0: s.v }; };
T.slotUV = slotUV;

/* ============================================================
   BUILDING KIT (the sheets' modules A, B, C and their cousins).
   A building is drawn in its own frame: street face on z = 0, body back to z = -d, x across -w/2..w/2, ground y = 0.
   Chunky on purpose: every beam is a real box, every roof is rows of fired tile rolls with a stacked ridge and end tiles.
============================================================ */
const WOOD = ["#4b3627", "#5a4130", "#3e2c20", "#634a36"], WOODW = ["#6e5d4b", "#7a6654", "#665443"], PLAS = ["#e4d9c3", "#d9ceb4", "#cfc5ae", "#e8e0cc", "#d6c9ae"];
const ROOF = ["#3a3e45", "#43464c", "#353a40", "#4a4440", "#2f3a48", "#3e4148"], STONE = "#7d776c";
const GPR = new Map();
// a triangle prism for gable ends: base d along z (from 0 to -d), rise h, thickness t along x
const gGable = (d, h, t) => { const k = d.toFixed(2) + h.toFixed(2) + t; let g = GPR.get(k); if (g) return g;
  const P = [[0, 0], [-d, 0], [-d/2, h]], X = [t/2, -t/2], v = [], tri = (a, b, c) => v.push(...a, ...c, ...b), q = (i, x) => [x, P[i][1], P[i][0]];
  tri(q(0, X[0]), q(2, X[0]), q(1, X[0])); tri(q(0, X[1]), q(1, X[1]), q(2, X[1]));
  for (let i = 0; i < 3; i++){ const j = (i + 1) % 3; tri(q(i, X[0]), q(j, X[0]), q(j, X[1])); tri(q(i, X[0]), q(j, X[1]), q(i, X[1])); }
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); GPR.set(k, g); return g; };
T.gGable = gGable;
Object.assign(Ctx.prototype, {
  // a roof of tile rolls. gable ridge along x. y0: wall top at the eaves, p: pitch, oh: eave overhang, os: side overhang
  tileRoof(w, d, y0, o = {}){ const p = o.p ?? .5, oh = o.oh ?? .7, os = o.os ?? .35, col = o.col || pick(ROOF), z0 = o.z0 ?? 0, zb = z0 - d;
    const half = d/2, rise = half*Math.tan(p), yr = y0 + rise, L = (half + oh)/Math.cos(p), W = w + os*2, cz = z0 - half;
    for (const s of [1, -1]){ // s = 1 the street slope, -1 the back slope
      const ze = cz + s*(half + oh), ye = y0 - oh*Math.tan(p), zm = (cz + ze)/2, ym = (yr + ye)/2, ax = s > 0 ? p + Math.PI/2 : -(p + Math.PI/2);
      const nz = s*Math.sin(p), ny = Math.cos(p);
      this.geo(U1, "#2c2a28", "", S.wood, mat(0, ym - ny*.04, zm - nz*.04, 0, s > 0 ? p : -p, 0, W, .1, L));          // boards under the tiles
      const n = Math.round(W/.29), step = W/n;
      for (let i = 0; i < n; i++){ const x = -W/2 + (i + .5)*step;
        this.geo(gCyl(.12, .12, L, 6, true), col, "s", S.tiles, mat(x, ym + ny*.05, zm + nz*.05, 0, ax, 0, 1, 1, .62));   // the roll, flattened
        this.geo(gCyl(.125, .125, .07, 8), shade(col, .9), "s", S.tiles, mat(x, ye + ny*.05 - .03*Math.sin(p)*0, ze + nz*.05, 0, ax, 0, 1, 1, .62)); } // the end tile at the eave
      this.geo(U1, WOOD[0], "", S.wood, mat(0, ye - .12, ze - s*.04, 0, s > 0 ? p : -p, 0, W, .16, .12));  // fascia board
      if (o.gutter !== false){ this.geo(gCyl(.07, .07, W, 8, true), "#6d6a62", "m", S.metal, mat(0, ye - .2, ze + s*.08, 0, 0, Math.PI/2)); }
    }
    // ridge: stacked flat tiles, a round cap, end tiles
    this.geo(U1, shade(col, .85), "s", S.tiles, mat(0, yr + .1, cz, 0, 0, 0, W - .1, .22, .5)); this.geo(U1, shade(col, .9), "s", S.tiles, mat(0, yr + .26, cz, 0, 0, 0, W - .2, .12, .38));
    this.geo(gCyl(.13, .13, W - .1, 8), col, "s", S.tiles, mat(0, yr + .36, cz, 0, 0, Math.PI/2));
    for (const sx of [-1, 1]){ this.geo(U1, shade(col, .8), "s", S.tiles, mat(sx*(W/2 - .05), yr + .3, cz, 0, 0, 0, .18, .62, .62)); this.geo(gCyl(.2, .2, .12, 10), shade(col, .75), "s", S.tiles, mat(sx*(W/2 + .02), yr + .5, cz, 0, 0, Math.PI/2)); }
    // gable ends: a plaster triangle and the barge boards along the rake
    if (o.gable !== false) for (const sx of [-1, 1]){ this.geo(gGable(d, rise, .2), o.gableCol || pick(PLAS), "", S.plaster, mat(sx*(w/2 - .1), y0, z0));
      for (const s of [1, -1]){ const ze = cz + s*(half + oh*.9), ye = y0 - oh*.9*Math.tan(p); const zm = (cz + ze)/2, ym = (yr + ye)/2;
        this.geo(U1, WOOD[2], "", S.wood, mat(sx*(W/2 - .04), ym + .02, zm, 0, s > 0 ? p : -p, 0, .1, .26, L*.98)); } }
    return { yr, rise };
  },
  // a short pent roof over the shop front, held on brackets
  pentRoof(w, y, dep = 1.1, col){ col = col || pick(ROOF); const p = .42, L = dep/Math.cos(p), ym = y - dep*Math.tan(p)/2, zm = dep/2;
    this.geo(U1, "#2c2a28", "", S.wood, mat(0, ym, zm, 0, p, 0, w + .2, .08, L));
    const n = Math.round((w + .2)/.29), st = (w + .2)/n; for (let i = 0; i < n; i++){ const x = -(w + .2)/2 + (i + .5)*st; this.geo(gCyl(.11, .11, L, 6, true), col, "s", S.tiles, mat(x, ym + .07, zm + .03, 0, p + Math.PI/2, 0, 1, 1, .6));
      this.geo(gCyl(.115, .115, .06, 8), shade(col, .9), "s", S.tiles, mat(x, y - dep*Math.tan(p) + .06, dep + .02, 0, p + Math.PI/2, 0, 1, 1, .6)); }
    this.geo(U1, shade(col, .85), "s", S.tiles, mat(0, y + .08, .06, 0, 0, 0, w + .2, .16, .2));
    for (let x = -w/2 + .3; x <= w/2 - .2; x += Math.max(1.6, w/4)){ this.geo(U1, WOOD[0], "", S.wood, mat(x, y - .35, .45, 0, -.6, 0, .1, .1, .9)); }
    this.geo(U1, WOOD[0], "", S.wood, mat(0, y - dep*Math.tan(p) - .08, dep - .04, 0, p, 0, w + .2, .12, .1));
  },
  // corrugated metal roof, mono pitch falling to the back (or front)
  metalRoof(w, d, yF, yB, col = "#8a4a34", o = {}){ const L = Math.hypot(d + 1, yF - yB), p = Math.atan2(yF - yB, d + 1), cz = -d/2, ym = (yF + yB)/2;
    this.geo(U1, col, "s", S.metal, mat(0, ym, cz, 0, -p, 0, w + .6, .05, L));
    for (let x = -w/2 - .2; x <= w/2 + .2; x += .19) this.geo(U1, col, "s", S.metal, mat(x, ym + .04, cz, 0, -p, 0, .05, .04, L));
    this.geo(U1, shade(col, .8), "s", S.metal, mat(0, yF + .02, .45, 0, 0, 0, w + .6, .12, .08));
  },
  // a lattice (koshi) panel: thin vertical slats over a dark back
  koshi(x, y, z, w, h, col = WOOD[1], gap = .085){ this.geo(U1, "#191513", "", S.wood, mat(x, y, z - .05, 0, 0, 0, w, h, .03));
    for (let q = -w/2 + gap/2; q < w/2; q += gap) this.geo(U1, col, "", S.wood, mat(x + q, y, z, 0, 0, 0, .035, h, .05));
    this.geo(U1, col, "", S.wood, mat(x, y + h/2, z, 0, 0, 0, w + .06, .06, .08)); this.geo(U1, col, "", S.wood, mat(x, y - h/2, z, 0, 0, 0, w + .06, .06, .08)); },
  // a window: frame, mullions, a lit-at-night pane (shoji, glass or curtained)
  window(x, y, z, w, h, o = {}){ const fc = o.frame || WOOD[0];
    this.win(x, y, z + .005, w - .08, h - .08, o.on ?? rnd(), o.tint || pick(["#ffd7a0", "#ffe6bf", "#ffcf8f", "#fff0d6", "#f5d2a8"]), o.curtain ?? rnd());
    this.geo(U1, fc, "", S.wood, mat(x, y + h/2, z + .03, 0, 0, 0, w + .1, .07, .1)); this.geo(U1, fc, "", S.wood, mat(x, y - h/2, z + .05, 0, 0, 0, w + .14, .08, .14));
    this.geo(U1, fc, "", S.wood, mat(x - w/2, y, z + .03, 0, 0, 0, .07, h, .1)); this.geo(U1, fc, "", S.wood, mat(x + w/2, y, z + .03, 0, 0, 0, .07, h, .1));
    if (o.lattice){ for (let q = -w/2 + .12; q < w/2 - .05; q += .12) this.geo(U1, fc, "", S.wood, mat(x + q, y, z + .04, 0, 0, 0, .025, h - .06, .03)); }
    else { this.geo(U1, fc, "", S.wood, mat(x, y, z + .025, 0, 0, 0, .04, h, .05)); if (h > 1) this.geo(U1, fc, "", S.wood, mat(x, y + h*.12, z + .025, 0, 0, 0, w, .035, .05)); }
    if (o.rail){ this.geo(U1, "#5b5650", "m", S.metal, mat(x, y - h/2 + .35, z + .2, 0, 0, 0, w + .1, .04, .04)); for (let q = -w/2; q <= w/2 + .01; q += w/Math.ceil(w/.25)) this.geo(U1, "#5b5650", "m", S.metal, mat(x + q, y - h/2 + .16, z + .2, 0, 0, 0, .025, .4, .025)); }
  },
  // noren: three or four cloth panels hanging from a pole over the door
  noren(x, y, z, w, slot){ const n = w > 1.5 ? 4 : 3, pw = w/n - .03, sl = ATLAS.slot(slot);
    this.geo(gCyl(.025, .025, w + .3, 6), "#3a2c20", "", S.wood, mat(x, y + .04, z, 0, 0, Math.PI/2));
    for (let i = 0; i < n; i++){ const px = x - w/2 + (i + .5)*w/n, L = mat(px, y - .45, z + .01, 0, .03*(i % 2 ? 1 : -1));
      emit(bufOf(this.tile, "sign"), gPlane(pw, .9), this.W(L), "#ffffff", S.cloth, -99, { us: sl.w/n, vs: sl.h, u0: sl.u + i*sl.w/n, v0: sl.v });
      emit(bufOf(this.tile, "sign"), gPlane(pw, .9), this.W(mat(px, y - .45, z - .005, Math.PI, -.03*(i % 2 ? 1 : -1))), "#ffffff", S.cloth, -99, { us: sl.w/n, vs: sl.h, u0: sl.u + (n - 1 - i)*sl.w/n, v0: sl.v }); } },
  // a hanging red paper lantern (glows at night)
  chochin(x, y, z, col = "#c8402c"){ this.geo(gCyl(.16, .16, .05, 10), "#1d1a18", "", S.wood, mat(x, y + .3, z)); this.geo(gCyl(.16, .16, .05, 10), "#1d1a18", "", S.wood, mat(x, y - .3, z));
    this.lampG(gK("SphereGeometry", .24, 10, 8), mat(x, y, z, 0, 0, 0, 1, 1.3, 1), col); },
  lampG(g, L, hex){ emit(bufOf(this.tile, "lamp"), g, this.W(L), hex, 0, -99); return this; },
  // an AC outdoor unit on a bracket, with its pipe
  ac(x, y, z){ this.geo(blk(.8, .55, .28, .08), "#e7e4dc", "s", S.plastic, mat(x, y, z + .2)); this.geo(gCyl(.19, .19, .02, 14), "#2a2a2a", "", S.plastic, mat(x - .12, y, z + .345, 0, Math.PI/2));
    for (let i = -2; i <= 2; i++) this.geo(U1, "#cfccc4", "s", S.plastic, mat(x - .12 + i*.07, y, z + .36, 0, 0, 0, .02, .36, .01));
    this.geo(U1, "#7a7670", "m", S.metal, mat(x, y - .32, z + .2, 0, 0, 0, .8, .04, .3)); this.geo(gCyl(.025, .025, .5, 6), "#e8e4da", "", S.plastic, mat(x + .36, y + .3, z + .1)); },
  // a downpipe from the eave to the ground
  pipe(x, z, h){ this.geo(gCyl(.045, .045, h, 8), "#77736a", "m", S.metal, mat(x, h/2, z)); this.geo(U1, "#77736a", "m", S.metal, mat(x, h - .1, z + .1, 0, .7, 0, .09, .09, .3)); },
  // a utility meter box
  meter(x, y, z){ this.geo(blk(.26, .34, .14, .1), "#c9c6bd", "s", S.plastic, mat(x, y, z + .07)); this.geo(U1, "#2b2b2b", "", S.plastic, mat(x, y + .05, z + .145, 0, 0, 0, .14, .08, .01)); },
  // laundry: a pole across a balcony with a few things hung out
  laundry(x, y, z, w){ this.geo(gCyl(.018, .018, w, 6), "#c9c4b8", "m", S.metal, mat(x, y, z, 0, 0, Math.PI/2));
    for (let q = -w/2 + .25; q < w/2 - .2; q += .32 + rnd()*.2){ const c = pick(["#e8e2d6", "#8aa0b8", "#c8a070", "#d26a5a", "#f0efe8", "#5a6a7a", "#e6c84a"]), h = .35 + rnd()*.4;
      this.geo(U1, c, "", S.cloth, mat(x + q, y - h/2 - .02, z, 0, 0, (rnd() - .5)*.06, .26 + rnd()*.12, h, .02)); } },
  // a bicycle leaning on its stand (mama-chari, front basket)
  bike(x, z, ry = 0, col){ col = col || pick(["#c8c3b8", "#2a4a6a", "#8a2a2a", "#3a5a3a", "#e0d6b8", "#2b2b2b"]); const L = (a, b, c, r2 = 0, rx = 0, rz = 0) => this.W(mat(x, 0, z, ry)).multiply(mat(a, b, c, r2, rx, rz));
    const fin = "s", b = bufOf(this.tile, fin);
    for (const s of [-.52, .52]){ emit(b, gK("TorusGeometry", .31, .022, 6, 18), L(0, .33, s, Math.PI/2), "#1c1c1c", S.rubber, this.gy); emit(b, gCyl(.02, .02, .05, 6), L(0, .33, s, 0, 0, Math.PI/2), "#9a9a9a", S.metal, this.gy); }
    emit(b, U1, L(0, .55, -.02, 0, -.15, 0).multiply(new M4().makeScale(.04, .04, .9)), col, S.paint, this.gy); emit(b, U1, L(0, .48, -.24, 0, .9, 0).multiply(new M4().makeScale(.04, .04, .55)), col, S.paint, this.gy);
    emit(b, U1, L(0, .8, -.36, 0, 0, 0).multiply(new M4().makeScale(.16, .05, .26)), "#2b2622", S.leather, this.gy); emit(b, U1, L(0, .9, .48, 0, 0, 0).multiply(new M4().makeScale(.56, .03, .03)), "#a9a9a9", S.metal, this.gy);
    emit(b, U1, L(0, .78, .6, 0, 0, 0).multiply(new M4().makeScale(.34, .22, .26)), "#8f8f8f", S.metal, this.gy); emit(b, U1, L(0, .58, .45, 0, -.3, 0).multiply(new M4().makeScale(.035, .5, .035)), col, S.paint, this.gy); },
  // a potted plant (ceramic pot, a block of leaves)
  pot(x, z, s = 1, y = 0){ const pc = pick(["#8a4a32", "#3a4a5a", "#6a5a4a", "#a87a5a"]); this.geo(gCyl(.16*s, .12*s, .26*s, 10), pc, "s", S.enamel, mat(x, y + .13*s, z));
    this.geo(blk(.4*s, .36*s, .4*s, .45), pick(["#3f5a2c", "#4a6a30", "#55703a", "#36502a"]), "", S.foliage, mat(x, y + .42*s, z, rnd()*3)); },
  // a hydrangea shrub: leaves and big flower heads, blue to violet
  hydrangea(x, z, s = 1, y = 0){ const leaf = pick(["#3c5a2a", "#365326", "#44622e"]); this.geo(blk(1.1*s, .7*s, .9*s, .5), leaf, "", S.foliage, mat(x, y + .35*s, z, rnd()*3));
    const fl = pick([["#6f86d6", "#8a9ae0", "#9a7ad8"], ["#8a6ad0", "#b08ae0", "#7a8ae0"], ["#5a7ad0", "#7a9ae8", "#c0c8f0"], ["#c07ab8", "#9a6ad0", "#e0a8d0"]]);
    for (let i = 0; i < 5; i++){ const a = rnd()*6.28, r = rnd()*.42*s; this.geo(gK("IcosahedronGeometry", .19, 0), fl[i % 3], "", S.foliage, mat(x + Math.cos(a)*r, y + (.6 + rnd()*.25)*s, z + Math.sin(a)*r*.8, rnd()*3, 0, 0, s, s, s)); } },
});
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
T.shade = shade;

/* ---------- building types ---------- */
const B = {};
// stone footing along the base of a wall run
const footing = (c, x, z, len, alongX = true, h = .28) => alongX ? c.geo(U1, STONE, "", S.stonewall, mat(x, h/2, z, 0, 0, 0, len, h, .3)) : c.geo(U1, STONE, "", S.stonewall, mat(x, h/2, z, 0, 0, 0, .3, h, len));
// the plain walls of a box body (sides and back), with a few side windows, a pipe, an AC, a meter
function body(c, w, d, h0, h1, o = {}){ const up = o.upper || pick(PLAS), lo = o.lower || pick(WOOD), H = h0 + h1, sides = o.sides ?? true;
  // lower storey in boards, upper in plaster with exposed posts at the corners and the floor line
  if (o.door){ const [da, db, dt] = o.door, T2 = .2, ls = o.lowerSurf ?? S.boards;
    // a lower storey you can walk into: four walls with a doorway in the front, the caller fits the inside and the colliders
    c.geo(U1, lo, "", ls, mat(0, h0/2, -d + T2/2 + .01, 0, 0, 0, w, h0, T2)); for (const sx of [-1, 1]) c.geo(U1, lo, "", ls, mat(sx*(w/2 - T2/2), h0/2, -d/2, 0, 0, 0, T2, h0, d - .02));
    for (const [a, b] of [[-w/2, da], [db, w/2]]) c.geo(U1, lo, "", ls, mat((a + b)/2, h0/2, -T2/2 - .01, 0, 0, 0, b - a, h0, T2));
    c.geo(U1, lo, "", ls, mat((da + db)/2, (h0 + dt)/2, -T2/2 - .01, 0, 0, 0, db - da, h0 - dt, T2)); for (const x of [da, db]) c.geo(U1, WOOD[2], "", S.wood, mat(x, dt/2, -.05, 0, 0, 0, .12, dt, .26)); }
  else c.geo(U1, lo, "", o.lowerSurf ?? S.boards, mat(0, h0/2, -d/2, 0, 0, 0, w, h0, d - .02));
  c.geo(U1, up, "", o.upperSurf ?? S.plaster, mat(0, h0 + h1/2, -d/2, 0, 0, 0, w - .02, h1, d - .04));
  for (const sx of [-1, 1]) for (const sz of [0, -d]) c.geo(U1, WOOD[2], "", S.wood, mat(sx*(w/2 - .06), H/2, sz + (sz ? .06 : -.06), 0, 0, 0, .16, H, .16));
  c.geo(U1, WOOD[2], "", S.wood, mat(0, h0 + .02, -d/2, 0, 0, 0, w + .06, .16, d + .06));
  footing(c, 0, -d + .1, w + .1); for (const sx of [-1, 1]) footing(c, sx*(w/2 - .05), -d/2, d, false);
  if (sides){ for (const sx of [-1, 1]){ if (rnd() < .6) c.side(sx, w, -d*.45).window(0, h0 + h1*.5, 0, .9, .8, { lattice: true }); if (rnd() < .35) c.side(sx, w, -d*.7).window(0, 1.5, 0, .7, .7, {}); } }
  const xs = rnd() < .5 ? -1 : 1; c.pipe(xs*(w/2 - .2), .15, H - .1); c.pipe(-xs*(w/2 - .2), -d - .15, H - .1);
  const back = c.sub(mat(0, 0, -d, Math.PI)); if (rnd() < .7) back.ac(xs*(w/2 - .9), h0 + .7, 0); if (rnd() < .5) back.window(-xs*w*.2, h0 + 1.3, 0, 1.0, .9, {}); if (rnd() < .5) back.window(xs*w*.2, 1.5, 0, .8, .8, { lattice: true });
  if (rnd() < .8) c.side(-xs, w, -d*.3).meter(0, 1.4, 0);
  if (!o.door) c.coll(-w/2, -d, w/2, 0);
}
// a context on a side wall (facing +x or -x) at depth z, or any sub frame
Ctx.prototype.sub = function(L){ const c = Object.create(Ctx.prototype); c.M = this.W(L); c.tile = this.tile; c.gy = this.gy; c.x = this.x; c.z = this.z; c.ry = this.ry; return c; };
Ctx.prototype.side = function(sx, w, z){ return this.sub(mat(sx*w/2, 0, z, sx > 0 ? Math.PI/2 : -Math.PI/2)); };

B.shopA = (c, w, d, o = {}) => { const h0 = 3.15, h1 = 2.55, H = h0 + h1, si = o.shop ?? RI(0, SHOPS.length - 1), shop = SHOPS[si];
  body(c, w, d, h0, h1, { upper: o.upper, lower: pick(WOOD), sides: false });
  // the street face, ground floor: posts, bays of lattice and glass, the door with its noren
  const bays = Math.max(2, Math.round(w/1.8)), bw = w/bays, door = RI(0, bays - 1);
  for (let i = 0; i <= bays; i++) c.geo(U1, WOOD[0], "", S.wood, mat(-w/2 + i*bw, h0/2, .04, 0, 0, 0, .16, h0, .18));
  c.geo(U1, WOOD[0], "", S.wood, mat(0, h0 - .12, .06, 0, 0, 0, w + .1, .24, .2));               // the beam over the front
  c.geo(U1, STONE, "", S.stonewall, mat(0, .1, .1, 0, 0, 0, w, .2, .3));
  for (let i = 0; i < bays; i++){ const x = -w/2 + (i + .5)*bw;
    if (i === door){ c.win(x, 1.25, .02, bw - .2, 2.2, rnd() < .85 ? .02 : .9, "#ffcf98", .1); for (let q = -bw/2 + .2; q < bw/2 - .1; q += .3) c.geo(U1, WOOD[1], "", S.wood, mat(x + q, 1.25, .05, 0, 0, 0, .03, 2.2, .04));
      c.geo(U1, WOOD[1], "", S.wood, mat(x, 1.25, .05, 0, 0, 0, bw - .16, .04, .04)); c.noren(x, 2.75, .14, bw - .1, "noren" + (si % 5)); }
    else if ((i + si) % 3 === 0){ c.win(x, 1.6, .02, bw - .2, 1.7, rnd() < .9 ? .05 : .8, "#ffe2b0", .05); c.geo(U1, WOOD[1], "", S.wood, mat(x, .45, .08, 0, 0, 0, bw - .14, .6, .16));
      for (let k = 0; k < 3; k++) c.geo(blk(.3, .18, .25, .3), pick(["#d8b070", "#c8452f", "#e8d8a0", "#6a8a3a"]), "", S.plastic, mat(x - bw*.3 + k*bw*.3, .85, .35)); }
    else c.koshi(x, 1.45, .09, bw - .18, 2.3, pick(WOOD)); }
  c.pentRoof(w, h0 + .05, 1.0);
  // the board on the pent roof
  const bwid = Math.min(w*.8, 4.2); c.geo(U1, "#2b241e", "", S.wood, mat(0, h0 + .75, .28, 0, -.08, 0, bwid + .16, .86, .1)); c.sign("shop" + si, 0, h0 + .75, .34, bwid, bwid/4, -.08*0);
  // upper floor: lattice windows or mushiko slits in the plaster
  const old = rnd() < .4; if (old){ for (let q = -w/2 + .9; q < w/2 - .6; q += .55) c.geo(U1, "#2c2622", "", S.plaster, mat(q, h0 + 1.25, .03, 0, 0, 0, .12, .9, .05)); c.win(0, h0 + 1.25, .005, w - 1.5, .9, rnd(), "#ffcf90", .3); }
  else { const nw = w > 6 ? 2 : 1; for (let k = 0; k < nw; k++) c.window(nw === 1 ? 0 : (k ? w/4 : -w/4), h0 + 1.25, 0, Math.min(2.2, w/nw - 1), 1.1, { lattice: true, rail: rnd() < .5 }); }
  // vertical sign on its bracket at a front corner, lanterns for the food and drink places
  if (rnd() < .55){ const sx = rnd() < .5 ? -1 : 1; c.geo(U1, "#2b2b2b", "m", S.metal, mat(sx*(w/2 + .02), h0 + 1.1, .45, 0, 0, 0, .06, .06, .9)); c.sign("tate" + si, sx*(w/2 + .02), h0 + 1.05, .62, .4, 1.65, Math.PI/2, true); }
  if (shop[4] === "bar" || shop[4] === "food" && rnd() < .5){ c.chochin(-w/2 + .35, h0 - .55, .55, shop[4] === "bar" ? "#c8402c" : "#f0e2c0"); c.chochin(w/2 - .35, h0 - .55, .55, shop[4] === "bar" ? "#c8402c" : "#f0e2c0"); }
  c.tileRoof(w, d, H + .05, { p: .48, oh: .75 });
  if (rnd() < .5) c.pot(-w/2 + .4, .5, 1.1); if (rnd() < .4) c.pot(w/2 - .45, .45, .9);
  if (rnd() < .35) c.bike(w/2 + .6, .9, Math.PI/2*(rnd() < .5 ? 1 : -1));
  return { h: H + 2, kind: shop[4] };
};

B.houseB = (c, w, d, o = {}) => { const h0 = 2.9, h1 = 2.7, H = h0 + h1;
  body(c, w, d, h0, h1, { sides: true });
  // street face: board lower with a door under a small canopy, plaster upper behind a wooden balcony
  const dx = (rnd() < .5 ? -1 : 1)*(w/2 - 1.1);
  c.win(dx, 1.1, .02, 1.0, 2.0, rnd() < .7 ? .04 : .8, "#ffd9a8", .2); c.geo(U1, WOOD[0], "", S.wood, mat(dx, 1.1, .05, 0, 0, 0, 1.15, 2.12, .05)); for (let q = -.35; q <= .36; q += .14) c.geo(U1, WOOD[1], "", S.wood, mat(dx + q, 1.1, .08, 0, 0, 0, .03, 1.9, .03));
  c.geo(U1, pick(ROOF), "s", S.tiles, mat(dx, 2.45, .45, 0, .3, 0, 1.6, .08, 1.0)); for (const s of [-.65, .65]) c.geo(U1, WOOD[2], "", S.wood, mat(dx + s, 2.2, .55, 0, .9, 0, .06, .06, .7));
  c.window(-dx*.6, 1.55, 0, Math.min(2.2, w - 3), 1.2, { lattice: rnd() < .6, rail: true });
  c.geo(U1, STONE, "", S.stonewall, mat(0, .1, .08, 0, 0, 0, w, .2, .22));
  // the balcony: a deck on brackets, a wooden rail, laundry, a hydrangea in a pot
  const bw = w*.78, by = h0 + .15; c.geo(U1, pick(WOODW), "", S.wood, mat(0, by, .55, 0, 0, 0, bw, .1, 1.1));
  for (const s of [-1, 1]) c.geo(U1, WOOD[2], "", S.wood, mat(s*bw*.45, by - .35, .4, 0, -.8, 0, .1, .1, .9));
  c.geo(U1, WOOD[1], "", S.wood, mat(0, by + .95, 1.08, 0, 0, 0, bw + .08, .08, .1)); for (let q = -bw/2; q <= bw/2 + .01; q += bw/Math.round(bw/.16)) c.geo(U1, WOOD[1], "", S.wood, mat(q, by + .5, 1.08, 0, 0, 0, .05, .9, .05));
  c.geo(U1, WOOD[1], "", S.wood, mat(0, by + .2, 1.08, 0, 0, 0, bw, .06, .08));
  for (let k = -1; k <= 1; k += 2) c.window(k*w/4, h0 + 1.3, 0, Math.min(1.7, w/2 - .8), 1.6, { lattice: false });
  if (rnd() < .75) c.laundry(0, by + 1.9, .85, bw - .3); c.pot(bw/2 - .35, .82, .9, by + .05);
  c.tileRoof(w, d, H + .05, { p: .5, oh: .7 });
  if (o.garden !== false){ c.hydrangea(-w/2 + .8, 1.2, .9); if (rnd() < .6) c.hydrangea(w/2 - .7, 1.3, .8); }
  if (rnd() < .5) c.bike(dx + (dx > 0 ? -1.4 : 1.4), 1.0, Math.PI/2);
  return { h: H + 2 };
};

B.shopC = (c, w, d, o = {}) => { const h0 = 3.2, h1 = o.one ? 0 : 2.4, H = h0 + h1;
  const wall = pick(["#b9b4a8", "#a7a397", "#c8c2b2", "#9c988c"]);
  c.geo(U1, wall, "", S.concrete, mat(0, H/2, -d/2, 0, 0, 0, w, H, d)); c.coll(-w/2, -d, w/2, 0);
  for (let y = .6; y < H; y += .4) c.geo(U1, shade(wall, .9), "", S.concrete, mat(0, y, .006, 0, 0, 0, w, .02, .02)); // block courses on the face
  // the roller shutter: ribbed, rusty at the bottom, half up on some
  const sw = w - .8, up = rnd(), sh = 2.6, open = up < .35 ? .75 : up < .6 ? .35 : 0, rest = sh*(1 - open), sc = pick(["#9aa0a2", "#7d8a84", "#a89f8e", "#8a8f99"]);
  if (open > 0) c.win(0, rest/2 + (sh - rest), .02, sw, sh - rest, .02, "#ffe4bc", .02);
  for (let y = sh - .06; y > sh - rest; y -= .12) c.geo(U1, sc, "s", S.metal, mat(0, y, .06, 0, 0, 0, sw, .1, .05));
  c.geo(U1, "#5b5650", "m", S.metal, mat(0, sh + .2, .14, 0, 0, 0, sw + .2, .4, .3)); for (const s of [-1, 1]) c.geo(U1, "#5b5650", "m", S.metal, mat(s*(sw/2 + .06), sh/2, .06, 0, 0, 0, .1, sh, .12));
  // a striped awning over it, the painted name above
  const aw = pick([["#c8452f", "#efe6d2"], ["#2a5a8a", "#efe6d2"], ["#2f6a4a", "#efe6d2"], ["#d8a030", "#3b2a1c"]]);
  for (let i = 0, n = Math.round(w/.5); i < n; i++) c.geo(U1, aw[i % 2], "", S.cloth, mat(-w/2 + (i + .5)*w/n, 3.0, .55, 0, .45, 0, w/n + .005, .04, 1.1));
  const si = o.shop ?? RI(0, SHOPS.length - 1); c.sign("shop" + si, 0, 3.75, .03, Math.min(w*.8, 3.8), Math.min(w*.8, 3.8)/4);
  if (h1) { c.window(-w/4, h0 + 1.2, 0, 1.4, 1.1, { frame: "#6a6a6a" }); c.window(w/4, h0 + 1.2, 0, 1.4, 1.1, { frame: "#6a6a6a" }); }
  c.metalRoof(w, d, H + .1, H - .6, pick(["#8a4a34", "#3d6a6a", "#6a6a60", "#7a3a2c", "#4a5a6a"]));
  c.pipe(-w/2 + .2, .15, H); if (rnd() < .6) c.sub(mat(0, 0, -d, Math.PI)).ac(-w/2 + .9, h0 + .5, 0);
  if (o.vend !== false && rnd() < .75) vending(c, w/2 + .55, .45, 0);
  return { h: H + 1 };
};

// a drinks vending machine (lit front, always on)
function vending(c, x, z, ry = 0, col){ col = col || pick(["#e8e6e0", "#c8352a", "#2a5aa8", "#f0f0ea"]); const L = (a, b, d2) => mat(x, 0, z, ry).multiply(mat(a, b, d2));
  c.geo(blk(1.0, 1.83, .72, .06), col, "s", S.plastic, L(0, .915, -.2)); const sl = ATLAS.slot("vend");
  emit(bufOf(c.tile, "lit"), gPlane(.82, 1.0), c.W(L(0, 1.25, .165)), "#ffffff", S.plastic, -99, { us: sl.w, vs: sl.h*.67, u0: sl.u, v0: sl.v + sl.h*.33 });
  emit(bufOf(c.tile, "sign"), gPlane(.82, .55), c.W(L(0, .5, .165)), "#ffffff", S.plastic, -99, { us: sl.w, vs: sl.h*.33, u0: sl.u, v0: sl.v });
  c.geo(U1, "#2b2b2b", "", S.plastic, L(0, .12, .16)); c.geo(U1, "#d8d4ca", "s", S.plastic, L(0, 1.85, -.2).multiply(new M4().makeScale(1.0, .05, .74)));
  const q = new V3(x, 0, z).applyMatrix4(c.M); T.coll.push({ x0: q.x - .55, z0: q.z - .55, x1: q.x + .55, z1: q.z + .55, y0: c.gy, y1: c.gy + 2 }); }
T.vending = vending;

B.house = (c, w, d, o = {}) => { // a detached family house behind its wall and gate
  const set = o.set ?? 2.6, h0 = 2.8, h1 = 2.6, H = h0 + h1;
  const wallK = rnd(); // concrete block wall with a hedge, or a stone wall
  const sub = c.sub(mat(0, 0, -set));
  body(sub, w, d - set, h0, h1, { sides: true });
  const dx = (rnd() < .5 ? -1 : 1)*(w/2 - 1.2);
  sub.win(dx, 1.1, .02, 1.0, 2.0, rnd() < .7 ? .04 : .8, "#ffd9a8", .3); sub.geo(U1, WOOD[0], "", S.wood, mat(dx, 1.1, .05, 0, 0, 0, 1.15, 2.12, .05));
  sub.geo(U1, pick(ROOF), "s", S.tiles, mat(dx, 2.45, .45, 0, .3, 0, 1.6, .08, 1.0));
  sub.window(-dx*.55, 1.5, 0, Math.min(2.4, w - 3), 1.3, { lattice: rnd() < .4, rail: rnd() < .5 }); sub.window(-w/4, h0 + 1.3, 0, 1.5, 1.2, {}); sub.window(w/4, h0 + 1.3, 0, 1.5, 1.2, { rail: true });
  if (rnd() < .6) sub.laundry(w/4, h0 + 1.95, .5, 1.6);
  sub.tileRoof(w, d - set, H + .05, { p: .46, oh: .7 });
  // front wall and gate
  const gw = 1.6, gx = dx;
  const wallSeg = (x0, x1) => { const len = x1 - x0; if (len < .2) return; const xm = (x0 + x1)/2;
    if (wallK < .55){ c.geo(U1, "#b7b2a6", "", S.concrete, mat(xm, .6, -.15, 0, 0, 0, len, 1.2, .16)); for (let y = .2; y < 1.2; y += .2) c.geo(U1, "#a9a499", "", S.concrete, mat(xm, y, -.06, 0, 0, 0, len, .015, .02));
      c.geo(U1, "#c5c0b4", "", S.concrete, mat(xm, 1.22, -.15, 0, 0, 0, len + .02, .06, .2)); c.geo(blk(len, .7, .6, .4), "#3f5a2c", "", S.foliage, mat(xm, 1.5, -.5)); }
    else { c.geo(U1, STONE, "", S.stonewall, mat(xm, .5, -.2, 0, 0, 0, len, 1.0, .35)); c.geo(blk(len, .8, .7, .45), "#3a5428", "", S.foliage, mat(xm, 1.35, -.55)); } };
  wallSeg(-w/2, gx - gw/2); wallSeg(gx + gw/2, w/2);
  for (const s of [-1, 1]) c.geo(U1, "#9a958a", "", S.concrete, mat(gx + s*(gw/2 + .1), .7, -.15, 0, 0, 0, .25, 1.4, .25));
  for (let q = -gw/2 + .1; q < gw/2; q += .11) c.geo(U1, "#3c3e40", "m", S.metal, mat(gx + q, .55, -.1, 0, 0, 0, .025, 1.0, .025));
  c.geo(U1, "#3c3e40", "m", S.metal, mat(gx, 1.05, -.1, 0, 0, 0, gw, .04, .04)); c.geo(U1, "#3c3e40", "m", S.metal, mat(gx, .08, -.1, 0, 0, 0, gw, .04, .04));
  c.geo(U1, "#c8352a", "s", S.paint, mat(gx + gw/2 + .1, 1.15, .0, 0, 0, 0, .26, .3, .14)); // mailbox on the gate post
  // the yard: stepping stones, a garden tree, a hydrangea, a bike
  for (let k = 0; k < 3; k++) c.geo(gCyl(.28, .3, .06, 9), "#9b958a", "", S.paving, mat(gx + (rnd() - .5)*.2, .04, -.6 - k*.7));
  if (rnd() < .7) gardenTree(c, -gx*.8, -set*.55, .9 + rnd()*.4); c.hydrangea(gx > 0 ? gx - 1.5 : gx + 1.5, -set*.5, .8);
  if (rnd() < .4) c.bike(gx + (gx > 0 ? -1.2 : 1.2), -1.2, 0);
  c.coll(-w/2, -.3, w/2, 0, 0, 1.4); c.coll(-w/2, -.3, gx - gw/2, 0); c.coll(gx + gw/2, -.3, w/2, 0);
  return { h: H + 2 };
};
// a clipped garden tree (pine-ish layered pads on a crooked trunk)
function gardenTree(c, x, z, s = 1){ c.geo(gCyl(.08*s, .12*s, 1.6*s, 7), "#4a3a2c", "", S.wood, mat(x, .8*s, z, 0, 0, .15));
  for (let k = 0; k < 4; k++){ const a = rnd()*6.28, r = (.2 + rnd()*.4)*s; c.geo(blk((.9 - k*.12)*s, .32*s, (.8 - k*.1)*s, .6), pick(["#2f4a26", "#36522a", "#2a4222"]), "", S.foliage, mat(x + Math.cos(a)*r, (1.1 + k*.38)*s, z + Math.sin(a)*r, rnd()*3)); } }
T.gardenTree = gardenTree;

B.warehouse = (c, w, d, o = {}) => { const H = o.h || 6.5, wall = pick(["#8f9597", "#9a8f80", "#7f8a86", "#a39c8c"]);
  c.geo(U1, "#9a958a", "", S.concrete, mat(0, .6, -d/2, 0, 0, 0, w, 1.2, d));
  c.geo(U1, wall, "s", S.metal, mat(0, 1.2 + (H - 1.2)/2, -d/2, 0, 0, 0, w - .04, H - 1.2, d - .04));
  for (let x = -w/2; x <= w/2; x += .25){ c.geo(U1, shade(wall, .92), "s", S.metal, mat(x, 1.2 + (H - 1.2)/2, .0, 0, 0, 0, .06, H - 1.2, .05)); }
  for (let z = -d; z <= 0; z += .5) for (const s of [-1, 1]) c.geo(U1, shade(wall, .92), "s", S.metal, mat(s*w/2, 1.2 + (H - 1.2)/2, z, 0, 0, 0, .05, H - 1.2, .07));
  // big sliding door, a man door, a faded painted name
  const dw = Math.min(5, w*.45); c.geo(U1, pick(["#5a6a6a", "#6a5040", "#4a5a4a"]), "s", S.metal, mat(-w*.15, 2.1, .12, 0, 0, 0, dw, 4.2, .1)); c.geo(U1, "#3b3b3b", "m", S.metal, mat(-w*.15, 4.35, .2, 0, 0, 0, dw*2, .12, .12));
  c.win(w*.3, 1.05, .02, .9, 2.0, .3, "#fff0d0", .1); c.geo(U1, "#4b4b4b", "m", S.metal, mat(w*.3, 2.2, .3, 0, .3, 0, 1.3, .05, .7)); c.lampG(gCyl(.09, .12, .14, 8), mat(w*.3, 2.55, .18), "#ffd6a0");
  c.sign("shop" + (o.shop ?? 22), w*.15, H - 1.0, .06, Math.min(4.8, w*.6), Math.min(4.8, w*.6)/4);
  const p = .22, rise = d/2*Math.tan(p); c.metalRoof(w, d/2, H, H + rise, pick(["#6a6a60", "#7a3a2c", "#4a5a6a"]));
  const back = c.sub(mat(0, 0, -d, Math.PI)); back.metalRoof(w, d/2, H, H + rise, "#6a6a60");
  for (const sx of [-1, 1]) c.geo(gGable(d, rise, .1), wall, "s", S.metal, mat(sx*(w/2 - .05), H, 0));
  c.coll(-w/2, -d, w/2, 0);
  // pallets and drums by the door
  for (let k = 0; k < 3; k++) c.geo(U1, "#9a7a52", "", S.wood, mat(w*.05 + k*1.3, .08 + (k % 2)*.15, 1.1, rnd()*.2, 0, 0, 1.1, .14, 1.1));
  for (let k = 0; k < 3; k++) c.geo(gCyl(.29, .29, .88, 12), pick(["#2a4a7a", "#8a2a22", "#3a5a3a"]), "s", S.paint, mat(-w/2 + .6 + k*.62, .44, .8));
  return { h: H + 2 };
};

B.apartment = (c, w, d, o = {}) => { const F = o.floors || 3, fh = 2.85, H = F*fh, wall = pick(["#d9d3c4", "#cfc9b8", "#e0d8c6", "#c2c6c0"]);
  c.geo(U1, wall, "", S.concrete, mat(0, H/2, -d/2 - 1.2, 0, 0, 0, w, H, d - 2.4)); c.coll(-w/2, -d, w/2, -1.2);
  // exterior corridor on the street face: slabs, parapets, doors, meters; the stair at one end
  const units = Math.max(2, Math.floor((w - 3)/3.6)), uw = (w - 3)/units, sx = rnd() < .5 ? -1 : 1, x0 = sx > 0 ? -w/2 : -w/2 + 3;
  for (let f = 0; f < F; f++){ const y = f*fh;
    if (f) { c.geo(U1, shade(wall, .95), "", S.concrete, mat(0, y, -.6, 0, 0, 0, w, .22, 1.2)); c.geo(U1, shade(wall, 1.03), "", S.concrete, mat(0, y + .55, -.05, 0, 0, 0, w, 1.1, .14)); }
    for (let u = 0; u < units; u++){ const ux = x0 + (u + .5)*uw;
      c.geo(U1, pick(["#7a5a42", "#5a6a7a", "#8a7a62", "#6a4a3a"]), "s", S.paint, mat(ux - uw*.25, y + 1.05, -1.18, 0, 0, 0, .85, 2.0, .06)); c.meter(ux + .2, y + 1.5, -1.2);
      c.window(ux + uw*.22, y + 1.6, -1.19, 1.0, .9, { frame: "#8a8a8a" }); if (f && rnd() < .5) c.geo(blk(.25, .3, .25, .3), "#3a5a2a", "", S.foliage, mat(ux, y + 1.25, -.25)); } }
  c.geo(U1, shade(wall, 1.03), "", S.concrete, mat(0, H + .4, -d/2, 0, 0, 0, w + .1, .8, d + .1)); // parapet band
  // stair tower
  const stx = sx > 0 ? w/2 - 1.5 : -w/2 + 1.5; c.geo(U1, shade(wall, .9), "", S.concrete, mat(stx, H/2 + .5, -.7, 0, 0, 0, 3, H + 1, 1.4));
  for (let f = 0; f <= F; f++) c.lampG(U1.clone(), mat(stx, f*fh + 2.4, .02, 0, 0, 0, .4, .12, .06), "#e8f0ff");
  // the far side gets balconies with laundry and AC units
  const back = c.sub(mat(0, 0, -d, Math.PI));
  for (let f = 0; f < F; f++) for (let u = 0; u < units; u++){ const ux = -(x0 + (u + .5)*uw), y = f*fh;
    back.window(ux, y + 1.3, 0, uw*.7, 1.9, {}); back.geo(U1, shade(wall, .97), "", S.concrete, mat(ux, y + .1, .5, 0, 0, 0, uw - .1, .16, 1.0)); back.geo(U1, "#8f9594", "m", S.metal, mat(ux, y + .65, .98, 0, 0, 0, uw - .1, .9, .04));
    if (rnd() < .6) back.laundry(ux, y + 2.2, .6, uw*.7); if (rnd() < .7) back.ac(ux + uw*.35, y + .55, .5); }
  // water tank on the roof
  c.geo(blk(1.6, 1.3, 1.6, .2), "#bfc4c2", "s", S.metal, mat(-sx*w*.25, H + 1.5, -d/2)); for (const s of [-.6, .6]) c.geo(U1, "#7a7a76", "m", S.metal, mat(-sx*w*.25 + s, H + .9, -d/2, 0, 0, 0, .1, .6, 1.4));
  // bicycle shelter
  for (let k = 0; k < 4; k++) c.bike(-w/2 + 1 + k*.7, .6, 0);
  return { h: H + 2 };
};
T.B = B;

/* ============================================================
   STREET FURNITURE: poles and their sagging wires, lantern posts, street lamps, mirrors, signs.
============================================================ */
const WIRES = []; T.WIRES = WIRES;
// a sagging wire as a thin three-sided tube
function wire(a, b, sag = .5, r = .013, col = "#1b1b1b"){ const n = 10, pts = [];
  for (let i = 0; i <= n; i++){ const t = i/n; pts.push(new V3(TK.lerp(a.x, b.x, t), TK.lerp(a.y, b.y, t) - 4*sag*t*(1 - t), TK.lerp(a.z, b.z, t))); }
  const P = [], I = [], up = new V3(0, 1, 0), tan = new V3(), nx = new V3(), ny = new V3();
  for (let i = 0; i <= n; i++){ tan.subVectors(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]).normalize(); nx.crossVectors(tan, up).normalize(); ny.crossVectors(nx, tan).normalize();
    for (let k = 0; k < 3; k++){ const a2 = k/3*Math.PI*2; P.push(pts[i].x + (nx.x*Math.cos(a2) + ny.x*Math.sin(a2))*r, pts[i].y + (nx.y*Math.cos(a2) + ny.y*Math.sin(a2))*r, pts[i].z + (nx.z*Math.cos(a2) + ny.z*Math.sin(a2))*r); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++){ const a0 = i*3 + k, a1 = i*3 + (k + 1) % 3, b0 = a0 + 3, b1 = a1 + 3; I.push(a0, b0, a1, a1, b0, b1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  emit(bufOf(tileOf((a.x + b.x)/2, (a.z + b.z)/2), "s"), g, new M4(), col, S.rubber, -99); }
T.wire = wire;
// a concrete utility pole with its yellow and black guard, crossarm, insulators, sometimes a transformer
function pole(x, z, ry = 0, o = {}){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy), H = o.h || 9.2;
  c.geo(gCyl(.13, .18, H, 10), "#a9a59b", "", S.concrete, mat(0, H/2, 0)); c.geo(gCyl(.19, .2, 1.8, 10), "#e8c23a", "s", S.plastic, mat(0, .9, 0));
  for (let k = 0; k < 4; k++) c.geo(gCyl(.2, .205, .14, 10, true), "#1d1d1d", "s", S.plastic, mat(0, .3 + k*.42, 0, 0, 0, 0, 1, 1, 1).multiply(new M4().makeRotationZ(0)));
  for (let y = 2.2; y < H - 1.5; y += .45) c.geo(U1, "#5b5650", "m", S.metal, mat(0, y, 0, (y*3.1) % 3, 0, 0, .4, .03, .03));        // step bolts
  const arms = [H - .5, H - 1.4], tips = [];
  for (const ay of arms){ c.geo(U1, "#7a7670", "m", S.metal, mat(0, ay, 0, 0, 0, 0, 1.8, .09, .09));
    for (const s of [-.8, -.3, .3, .8]){ c.geo(gCyl(.04, .05, .16, 8), "#e9e4d8", "s", S.enamel, mat(s, ay + .12, 0)); tips.push(c.pt(s, ay + .18, 0)); } }
  if (o.trans){ c.geo(gCyl(.32, .32, 1.0, 12), "#8f9594", "s", S.metal, mat(.42, H - 3.2, 0)); c.geo(gCyl(.34, .34, .06, 12), "#7a7f7e", "m", S.metal, mat(.42, H - 2.68, 0)); }
  if (o.plate) c.geo(U1, "#e8e2d2", "s", S.enamel, mat(0, 2.3, .2, 0, 0, 0, .22, .5, .02));
  T.coll.push({ x0: x - .22, z0: z - .22, x1: x + .22, z1: z + .22, y0: gy, y1: gy + H });
  return { tips, top: c.pt(0, H, 0) }; }
T.pole = pole;
// a wooden lantern post: post, arm, a square paper lantern that glows at night
function lanternPost(x, z, ry = 0){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy);
  c.geo(blk(.2, 3.1, .2, .1), "#4a3626", "", S.wood, mat(0, 1.55, 0)); c.geo(U1, STONE, "", S.stonewall, mat(0, .12, 0, 0, 0, 0, .4, .24, .4));
  c.geo(U1, "#3a2a1e", "", S.wood, mat(0, 2.95, .35, 0, 0, 0, .1, .1, .8)); c.geo(gCyl(.015, .015, .25, 4), "#1c1c1c", "m", S.metal, mat(0, 2.78, .65));
  c.geo(U1, "#2a1f18", "", S.wood, mat(0, 2.62, .65, 0, 0, 0, .44, .05, .44)); c.geo(U1, "#2a1f18", "", S.wood, mat(0, 2.05, .65, 0, 0, 0, .4, .05, .4));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.geo(U1, "#2a1f18", "", S.wood, mat(sx*.19, 2.33, .65 + sz*.19, 0, 0, 0, .035, .55, .035));
  c.lampG(U1, mat(0, 2.33, .65, 0, 0, 0, .34, .5, .34), "#ffc27a"); T.lamps.push({ x: c.pt(0, 2.33, .65), col: "#ffb46a", r: 7 });
  T.coll.push({ x0: x - .2, z0: z - .2, x1: x + .2, z1: z + .2, y0: gy, y1: gy + 3 }); }
T.lanternPost = lanternPost;
// a street lamp on a steel pole with a curved arm
function streetLamp(x, z, ry = 0){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy);
  c.geo(gCyl(.06, .09, 6.2, 8), "#6d7072", "m", S.metal, mat(0, 3.1, 0)); c.geo(gCyl(.04, .04, 1.4, 6), "#6d7072", "m", S.metal, mat(0, 6.35, .55, 0, 1.2, 0));
  c.geo(blk(.5, .14, .26, .4), "#5b5e60", "s", S.metal, mat(0, 6.5, 1.15)); c.lampG(U1, mat(0, 6.42, 1.15, 0, 0, 0, .42, .03, .2), "#fff1d8");
  T.lamps.push({ x: c.pt(0, 6.3, 1.15), col: "#ffe6c0", r: 10 }); T.coll.push({ x0: x - .15, z0: z - .15, x1: x + .15, z1: z + .15, y0: gy, y1: gy + 6 }); }
T.streetLamp = streetLamp;
// a curve mirror at a blind corner: orange pole, round mirror in a frame
function curveMirror(x, z, ry = 0){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy);
  c.geo(gCyl(.05, .05, 3.0, 8), "#e0752a", "s", S.paint, mat(0, 1.5, 0)); c.geo(gCyl(.4, .4, .08, 18), "#e0752a", "s", S.paint, mat(0, 3.0, .1, 0, Math.PI/2));
  c.geo(gCyl(.35, .35, .02, 18), "#cfe0ea", "m", S.metal, mat(0, 3.0, .15, 0, Math.PI/2)); for (let k = 0; k < 3; k++) c.geo(U1, "#1d1d1d", "", S.paint, mat(0, .4 + k*.5, 0, 0, 0, 0, .11, .2, .11)); }
T.curveMirror = curveMirror;
// the red inverted-triangle stop sign
function stopSign(x, z, ry = 0){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy);
  c.geo(gCyl(.03, .03, 2.4, 6), "#9a9a9a", "m", S.metal, mat(0, 1.2, 0)); const tri = gK("CylinderGeometry", .42, .42, .03, 3); c.geo(tri, "#c8352a", "s", S.paint, mat(0, 2.35, .05, 0, Math.PI/2, Math.PI));
  c.geo(gK("CylinderGeometry", .34, .34, .035, 3), "#f3efe6", "s", S.paint, mat(0, 2.35, .045, 0, Math.PI/2, Math.PI)); c.geo(gK("CylinderGeometry", .28, .28, .04, 3), "#c8352a", "s", S.paint, mat(0, 2.35, .04, 0, Math.PI/2, Math.PI)); }
T.stopSign = stopSign;
// red post box, green phone box, bench, bin, bike rack
function postBox(x, z, ry = 0){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy); c.geo(gCyl(.25, .25, 1.0, 16), "#c8352a", "s", S.paint, mat(0, .7, 0)); c.geo(gK("SphereGeometry", .25, 16, 8, 0, 6.3, 0, 1.6), "#c8352a", "s", S.paint, mat(0, 1.2, 0));
  c.geo(U1, "#1d1d1d", "", S.paint, mat(0, 1.0, .24, 0, 0, 0, .26, .04, .03)); c.geo(gCyl(.12, .14, .2, 10), "#3a3a3a", "", S.concrete, mat(0, .1, 0)); T.coll.push({ x0: x - .3, z0: z - .3, x1: x + .3, z1: z + .3, y0: gy, y1: gy + 1.4 }); }
function bench(x, z, ry = 0, len = 1.8){ const gy = groundAt(x, z), c = new Ctx(x, z, ry, gy); for (let k = 0; k < 4; k++) c.geo(U1, "#7a5a3c", "", S.wood, mat(0, .45, -.18 + k*.12, 0, 0, 0, len, .05, .1));
  for (const s of [-1, 1]) c.geo(U1, "#3a3a3a", "m", S.metal, mat(s*(len/2 - .15), .22, 0, 0, 0, 0, .06, .44, .46)); for (let k = 0; k < 2; k++) c.geo(U1, "#7a5a3c", "", S.wood, mat(0, .66 + k*.14, -.28, 0, -.15, 0, len, .09, .04)); }
T.postBox = postBox; T.bench = bench;
// a hanging line of paper lanterns across the shopping street
function lanternString(x0, z, x1, y, n = 6){ const a = new V3(x0, y, z), b = new V3(x1, y, z); wire(a, b, .35, .01);
  const t = tileOf((x0 + x1)/2, z);
  for (let i = 1; i <= n; i++){ const k = i/(n + 1), px = TK.lerp(x0, x1, k), py = y - 4*.35*k*(1 - k) - .35, col = i % 2 ? "#c8402c" : "#f3e6c8";
    emit(bufOf(t, "lamp"), gK("SphereGeometry", .22, 10, 7), mat(px, py, z, 0, 0, 0, 1, 1.35, 1), col, 0, -99);
    emit(bufOf(t, "matte"), gCyl(.14, .14, .05, 8), mat(px, py + .3, z), "#1d1a18", S.wood, -99); emit(bufOf(t, "matte"), gCyl(.14, .14, .05, 8), mat(px, py - .3, z), "#1d1a18", S.wood, -99);
    T.lamps.push({ x: new V3(px, py, z), col: i % 2 ? "#ff8a5a" : "#ffd8a0", r: 4 }); } }
T.lanternString = lanternString;

// poles along every road and lane, wired pole to pole
function buildPoles(){
  for (const r of ROADS){ const w = r[2] - r[0], d = r[3] - r[1], along = w > d, L = lvl[gi(r[0] + .5, r[1] + .5)] || 0, k = r[4];
    if (k === C.STREET) continue;
    const side = (Math.round(r[0] + r[1]) % 2) ? 1 : -1, half = (along ? d : w)/2, cA = along ? (r[1] + r[3])/2 : (r[0] + r[2])/2;
    const off = k === C.ROAD ? half + .55 : half - .25, a0 = along ? r[0] : r[1], a1 = along ? r[2] : r[3];
    let prev = null, idx = 0;
    for (let a = a0 + 9; a < a1 - 4; a += 26 + ((a*13) % 7)){ const px = along ? a : cA + side*off, pz = along ? cA + side*off : a;
      const v = cell(px, pz), ok = k === C.ROAD ? v === C.WALK : v === C.LANE; const near = cell(along ? px : px + side*1.8, along ? pz + side*1.8 : pz);
      if (!ok || near === C.ROAD || near === C.LANE || near === C.CROSS || near === C.RAIL || near === C.STREET || near === C.PLAZA){ prev = null; continue; }
      const p = pole(px, pz, along ? 0 : Math.PI/2, { trans: idx % 3 === 1, plate: idx % 2 === 0 }); idx++;
      if (prev && prev.top.distanceTo(p.top) < 40){ for (let i = 0; i < p.tips.length; i++) if (i % 2 === 0 || i === 5) wire(prev.tips[i], p.tips[i], .35 + (i % 3)*.15); }
      // a service drop from the pole to the nearest house front
      const hx = along ? px : px + side*3.5, hz = along ? pz + side*3.5 : pz; if (cell(hx, hz) === C.BLD || rnd() < .5) wire(p.tips[0], new V3(hx, L + 5.2, hz), .4, .008);
      prev = p; }
  }
}

/* ============================================================
   PLACING BUILDINGS: walk every street frontage and set buildings shoulder to shoulder, facing the street.
============================================================ */
const reserve = (x0, z0, x1, z1) => fillR(x0, z0, x1, z1, C.BLD, c => c === C.LOT || c === C.GREEN || c === C.WALK);
T.reserve = reserve;
const free = (x0, z0, x1, z1) => { for (let z = Math.floor(z0); z < Math.ceil(z1); z++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) if (cell(x + .5, z + .5) !== C.LOT) return false; return true; };
function style(x, z, L, kind){
  if (L > 3) return rnd() < .6 ? "house" : "houseB";
  if (kind === C.STREET) return rnd() < .68 ? "shopA" : "shopC";
  if (x > 200 && z > -200) { const r = rnd(); return r < .45 ? "warehouse" : r < .62 ? "shopC" : r < .82 ? "houseB" : "apartment"; }
  if (Math.abs(x) < 170 && z > -90 && z < 100){ const r = rnd(); return r < .38 ? "shopA" : r < .6 ? "shopC" : r < .85 ? "houseB" : "apartment"; }
  const r = rnd(); return r < .45 ? "house" : r < .78 ? "houseB" : r < .88 ? "shopA" : r < .95 ? "apartment" : "shopC";
}
const DIM = { shopA: [[5, 8.5], [10, 14], .12], shopC: [[5, 8], [8, 12], .3], houseB: [[7, 9.5], [8, 11], .6], house: [[8.5, 11], [11, 14], 1.0], warehouse: [[14, 22], [14, 20], 2], apartment: [[14, 19], [10, 12], 2] };
T.buildings = [];
function placeAlong(r){ const w = r[2] - r[0], d = r[3] - r[1], along = w > d, kind = r[4];
  for (const side of [-1, 1]){ const a0 = along ? r[0] : r[1], a1 = along ? r[2] : r[3], edge = along ? (side > 0 ? r[3] : r[1]) : (side > 0 ? r[2] : r[0]);
    let a = a0 + 1.5;
    while (a < a1 - 4){ const probe = (e) => along ? cell(a + 2, edge + side*(e + .5)) : cell(edge + side*(e + .5), a + 2);
      let f = -1; for (let e = 0; e < 5; e++){ const v = probe(e); if (v === C.LOT){ f = e; break; } if (v !== C.WALK && v !== C.GREEN) break; }
      if (f < 0){ a += 2; continue; }
      const front = edge + side*f, px = along ? a : front, pz = along ? front : a, L = lvl[gi(along ? a + 2 : front + side*.5, along ? front + side*.5 : a + 2)];
      const st = style(px, pz, L, kind), D = DIM[st]; let bw = R(D[0][0], D[0][1]), bd = R(D[1][0], D[1][1]); if (a + bw > a1 - 1) bw = a1 - 1 - a; if (bw < D[0][0]*.8){ a += 2; continue; }
      const rx0 = along ? a : (side > 0 ? front : front - bd), rx1 = along ? a + bw : (side > 0 ? front + bd : front), rz0 = along ? (side > 0 ? front : front - bd) : a, rz1 = along ? (side > 0 ? front + bd : front) : a + bw;
      if (!free(rx0, rz0, rx1, rz1)){ // try shallower before giving up
        bd *= .7; const qx0 = along ? a : (side > 0 ? front : front - bd), qx1 = along ? a + bw : (side > 0 ? front + bd : front), qz0 = along ? (side > 0 ? front : front - bd) : a, qz1 = along ? (side > 0 ? front + bd : front) : a + bw;
        if (bd < 7 || !free(qx0, qz0, qx1, qz1)){ a += 2; continue; } }
      const cx = along ? a + bw/2 : front, cz = along ? front : a + bw/2, ry = along ? (side > 0 ? Math.PI : 0) : (side > 0 ? -Math.PI/2 : Math.PI/2);
      const c = new Ctx(cx, cz, ry, L); const res = B[st](c, bw, bd, {});
      fillR(along ? a : Math.min(front, front + side*bd), along ? Math.min(front, front + side*bd) : a, along ? a + bw : Math.max(front, front + side*bd), along ? Math.max(front, front + side*bd) : a + bw, C.BLD, v => v === C.LOT);
      T.buildings.push({ x: cx, z: cz, ry, w: bw, d: bd, st, L, kind: res && res.kind });
      a += bw + D[2] + (kind === C.STREET ? 0 : rnd()*1.2); } } }
function buildBuildings(){ for (const k of [C.STREET, C.ROAD, C.LANE]) for (const r of ROADS) if (r[4] === k) placeAlong(r); }

/* trees: broadleaf (chunky leaf blocks), cedar (stacked cones), cherry (pink in spring, green now) */
function tree(x, z, s = 1, kind = "broad", gy){ gy = gy ?? groundAt(x, z); const c = new Ctx(x, z, rnd()*6.28, gy);
  if (kind === "cedar"){ c.geo(gCyl(.12*s, .2*s, 3*s, 7), "#4a3628", "", S.wood, mat(0, 1.5*s, 0)); for (let k = 0; k < 4; k++) c.geo(gK("ConeGeometry", (1.5 - k*.3)*s, 2.2*s, 8), pick(["#2a3f26", "#2f4628", "#263a22"]), "", S.foliage, mat(0, (2.4 + k*1.3)*s, 0, k)); }
  else { c.geo(gCyl(.12*s, .2*s, 2.4*s, 7), "#4f3d2e", "", S.wood, mat(0, 1.2*s, 0, 0, 0, .06)); const leaf = kind === "cherry" ? ["#4a6a34", "#56763a", "#5a7a40"] : ["#3f5e2c", "#4a6a30", "#56743a", "#3a5628"];
    for (let k = 0; k < 5; k++){ const a = rnd()*6.28, r = rnd()*1.0*s; c.geo(blk((1.4 + rnd()*.8)*s, (1.0 + rnd()*.5)*s, (1.3 + rnd()*.7)*s, .55, { seg: 1 }), pick(leaf), "", S.foliage, mat(Math.cos(a)*r, (2.6 + rnd()*1.3)*s, Math.sin(a)*r, rnd()*3)); } }
  T.coll.push({ x0: x - .25*s, z0: z - .25*s, x1: x + .25*s, z1: z + .25*s, y0: gy, y1: gy + 3 }); }
T.tree = tree;
// what grows in the leftover lots: gardens, vegetable rows, a parking corner, weeds
function buildFill(){
  for (let z = GZ0 + 3; z < GZ1 - 3; z += 6) for (let x = GX0 + 3; x < GX1 - 3; x += 6){ const jx = x + (rnd() - .5)*3, jz = z + (rnd() - .5)*3;
    if (cell(jx, jz) !== C.LOT) continue; let ok = true; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (cell(jx + dx, jz + dz) !== C.LOT) ok = false;
    const L = lvl[gi(jx, jz)], r = rnd(), c = new Ctx(jx, jz, rnd() < .5 ? 0 : Math.PI/2, L);
    if (!ok){ if (r < .25) c.hydrangea(0, 0, .8); continue; }
    if (r < .3) tree(jx, jz, .8 + rnd()*.5, rnd() < .2 ? "cedar" : "broad", L);
    else if (r < .45){ for (let k = -2; k <= 2; k++){ c.geo(U1, "#5a4632", "", S.ballast, mat(k*.9, .12, 0, 0, 0, 0, .55, .2, 4)); for (let q = -1.6; q <= 1.6; q += .55) c.geo(gK("IcosahedronGeometry", .22, 0), pick(["#4f7a34", "#5a8a3a", "#6a8a30"]), "", S.foliage, mat(k*.9, .34, q, rnd()*3, 0, 0, 1, .7, 1)); } }
    else if (r < .6){ c.hydrangea(-1, 0, 1); c.hydrangea(1.2, .6, .9); gardenTree(c, 0, -1.5, .8); }
    else if (r < .7){ for (let k = 0; k < 5; k++) c.geo(blk(.6, .4, .6, .6), pick(["#6a7a3a", "#7a8a44", "#5a6a30"]), "", S.foliage, mat((rnd() - .5)*4, .2, (rnd() - .5)*4, rnd())); }
    else if (r < .74) vending(c, 0, 0, rnd() < .5 ? 0 : Math.PI);
  } }

/* ============================================================
   THE LINE: ballast, wooden sleepers, rails, catenary, fences, tunnel portals. The station and its platforms.
   Corridor ground sits 0.45 m under the street; rail heads are flush with the road at the two crossings.
============================================================ */
PLATE[C.RAIL].top = -.45;
const SURF = []; T.SURF = SURF; // raised walkable surfaces (platforms, ramps, stairs, decks): { x0, x1, z0, z1, y(x, z) }
const flat = y => () => y;
let fenceTex = null;
T.fenceTexture = () => fenceTex || (fenceTex = (() => { const t = TK.canvas(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = "rgba(190,196,196,1)"; x.lineWidth = 3;
  for (let i = -w; i < w*2; i += 16){ x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
function fence(x0, z0, x1, z1, h = 1.8){ const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0) - Math.PI/2, cx = (x0 + x1)/2, cz = (z0 + z1)/2, gy = groundAt(cx, cz);
  emit(bufOf(tileOf(cx, cz), "fence"), gPlane(len, h - .1), mat(cx, gy + h/2, cz, ry), "#ffffff", S.metal, -99, { us: len/1.0, vs: (h - .1)/1.0 });
  const c = new Ctx(cx, cz, ry, gy); c.geo(gCyl(.025, .025, len, 6), "#9aa0a0", "m", S.metal, mat(0, h, 0, 0, 0, Math.PI/2)); c.geo(gCyl(.02, .02, len, 6), "#9aa0a0", "m", S.metal, mat(0, .12, 0, 0, 0, Math.PI/2));
  for (let a = -len/2; a <= len/2 + .01; a += 2.5) c.geo(gCyl(.03, .03, h, 6), "#9aa0a0", "m", S.metal, mat(a, h/2, 0));
  const minx = Math.min(x0, x1) - .05, maxx = Math.max(x0, x1) + .05, minz = Math.min(z0, z1) - .05, maxz = Math.max(z0, z1) + .05; T.coll.push({ x0: minx, z0: minz, x1: maxx, z1: maxz, y0: gy, y1: gy + h }); }
T.fence = fence;
// the two tracks between x0 and x1: ballast, sleepers (none on the crossing panels), rails
function layTrack(pX0, pX1){ const RY = -.45;
  for (const tz of [RAIL.z1, RAIL.z2]){
    // ballast bed per tile (a trapezoid made of two boxes), sleepers, rails
    for (let x = Math.ceil(pX0/TILE)*TILE - TILE; x < pX1; x += TILE){ const a = Math.max(pX0, x), b = Math.min(pX1, x + TILE); if (b <= a) continue; const cx = (a + b)/2, L = b - a, gy = Math.abs(cx) > 360 ? terrain(cx, tz) : 0;
      slab(a, tz - 1.6, b, tz + 1.6, RY - .2 + gy*0, RY + .12, "#77706a", S.ballast); slab(a, tz - 1.2, b, tz + 1.2, RY + .1, RY + .25, "#7d766e", S.ballast);
      for (const s of [-1, 1]){ const rz = tz + s*RAIL.gauge/2; wbox(cx, RY + .47, rz, L, .05, .07, 0, "#8a8580", S.metal, "m"); wbox(cx, RY + .4, rz, L, .09, .022, 0, "#4a3f38", S.metal, "m"); wbox(cx, RY + .35, rz, L, .02, .13, 0, "#4a3f38", S.metal, "m"); } }
    for (let x = pX0; x < pX1; x += .62){ const isX = T.CROSSINGS.some(c => Math.abs(x - c) < 3.6); if (isX) continue;
      wbox(x, RY + .3, tz, .2, .14, 2.1, (rnd() - .5)*.03, pick(["#4a3a2c", "#55432f", "#3f3226", "#5b4a38"]), S.wood);
      if (Math.abs(x) < HALF) for (const s of [-1, 1]) wbox(x, RY + .39, tz + s*RAIL.gauge/2, .16, .03, .18, 0, "#3a3633", S.metal, "m"); }
  }
}
T.layTrack = layTrack;
function buildLine(){
  const RY = -.45, pX0 = (T.PORTALS[0] ?? -420) - 30, pX1 = (T.PORTALS[1] ?? 420) + 30;
  layTrack(pX0, pX1);
  // catenary: H-section masts outside the tracks, an arm over each track, messenger and contact wires
  const masts = []; for (let x = -(HALF - 20); x <= HALF - 20; x += 48) if (!T.CROSSINGS.some(c => Math.abs(x - c) < 8) && !(x > -55 && x < 55)) masts.push(x); masts.push(-55, 55);
  masts.sort((a, b) => a - b);
  let prev = null;
  for (const x of masts){ for (const s of [-1, 1]){ const mz = s < 0 ? RAIL.z1 - 3 : RAIL.z2 + 3, c = new Ctx(x, mz, 0, RY);
      c.geo(U1, "#7d8486", "m", S.metal, mat(0, 3.6, 0, 0, 0, 0, .22, 7.2, .14)); c.geo(U1, "#6d7476", "m", S.metal, mat(0, 3.6, 0, 0, 0, 0, .04, 7.2, .3));
      c.geo(U1, "#7d8486", "m", S.metal, mat(0, 6.8, -s*1.8, 0, 0, 0, .1, .1, 3.8)); c.geo(U1, "#7d8486", "m", S.metal, mat(0, 6.1, -s*1.4, 0, -s*.4, 0, .06, .06, 3.2));
      for (const k of [.3, .9]) c.geo(gCyl(.05, .05, .2, 8), "#5a4a42", "s", S.enamel, mat(0, 6.8 - k*.4, -s*.2)); }
    if (prev !== null) for (const tz of [RAIL.z1, RAIL.z2]){ wire(new V3(prev, RY + 6.4, tz), new V3(x, RY + 6.4, tz), .32, .011); wire(new V3(prev, RY + 5.5, tz + .1), new V3(x, RY + 5.5, tz - .1), .02, .009);
      for (let k = 1; k < 6; k++){ const px = TK.lerp(prev, x, k/6), sg = 4*.32*(k/6)*(1 - k/6); wbox(px, RY + 5.5 + (.9 - sg)/2, tz, .01, .9 - sg, .01, 0, "#2a2a2a", S.metal, "m"); } }
    prev = x; }
  // corridor walls and fences (gaps at the crossings and the station)
  for (const z of [RAIL.cor0 + .1, RAIL.cor1 - .1]){ let a = -HALF; const stops = [...T.CROSSINGS.map(c => [c - 4, c + 4]), [-48, 48]].sort((p, q) => p[0] - q[0]);
    for (const [s0, s1] of [...stops, [HALF, HALF + 1]]){ const b = s0; if (b - a > 2){ for (let x = a; x < b - .1; x += 24){ const e = Math.min(b, x + 24); fence(x, z, e, z, 1.7); }
        slab(a, z - .12, b, z + .12, RY, .1, "#9b968c", S.concrete); } a = s1; } }
  // the tunnels: a portal face with an arch, wing walls, and black inside
  for (const px of T.PORTALS) portal(px);
}
// a tunnel mouth at x: the arched face, the cap, wing walls, the lining going in, black at the back
function portal(px){ const RY = -.45; { const s = Math.sign(px) || 1, c = new Ctx(px, RAIL.zc, s > 0 ? -Math.PI/2 : Math.PI/2, RY);
    const shape = new THREE.Shape(); shape.moveTo(-9, 0); shape.lineTo(9, 0); shape.lineTo(9, 11); shape.lineTo(-9, 11); shape.closePath();
    const hole = new THREE.Path(); hole.moveTo(-5.4, 0); hole.lineTo(-5.4, 4.4); hole.absarc(0, 4.4, 5.4, Math.PI, 0, true); hole.lineTo(5.4, 0); hole.closePath(); shape.holes.push(hole);
    const face = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false, curveSegments: 18 }); c.geo(face, "#9a958a", "", S.concrete, mat(0, 0, 0, Math.PI));
    c.geo(U1, "#8a857a", "", S.concrete, mat(0, 11.3, -.6, 0, 0, 0, 18.6, .6, 1.8)); for (const sx of [-1, 1]) c.geo(U1, "#8f8a80", "", S.stonewall, mat(sx*11, 4, -3, sx*.5, 0, 0, 5, 8, 1.2));
    for (const sx of [-1, 1]) c.geo(U1, "#2a2826", "", S.concrete, mat(sx*5.6, 4, -40, 0, 0, 0, .6, 8.8, 79));
    c.geo(U1, "#232120", "", S.concrete, mat(0, 9.2, -40, 0, 0, 0, 11.8, .8, 79)); for (const sx of [-1, 1]) c.geo(U1, "#2a2826", "", S.concrete, mat(sx*4.2, 8.2, -40, 0, 0, sx*.75, 3.6, .6, 79));
    c.geo(U1, "#0a0a0a", "", S.concrete, mat(0, 4, -78, 0, 0, 0, 12, 10, .5)); }
}
T.portal = portal;

/* ---------- the station: hall, platforms, canopies, footbridge ---------- */
function buildStation(){
  const S0 = STATION, cx = 0, hz = (S0.z0 + S0.z1)/2, PL = { x0: -46, x1: 46 }, PY = .95;
  reserve(S0.x0, S0.z0, S0.x1, S0.z1);
  // the hall: board walls on a stone footing, a big tile roof, a gabled porch over the entrance, the clock
  const c = new Ctx(0, S0.z0, 0, .12), w = S0.x1 - S0.x0, d = S0.z1 - S0.z0, h = 4.4;
  const wallBox = (x0, x1, z0, z1, col, surf) => { c.geo(U1, col, "", surf, mat((x0 + x1)/2, h/2, (z0 + z1)/2, 0, 0, 0, x1 - x0, h, z1 - z0)); c.coll(x0, z0, x1, z1); };
  // front wall with a 6 m opening, back wall with a 6 m opening to the platform, side walls
  wallBox(-w/2, -3, -.2, .2, "#6e5a46", S.boards); wallBox(3, w/2, -.2, .2, "#6e5a46", S.boards);
  wallBox(-w/2, -3, d - .2, d + .2, "#6e5a46", S.boards); wallBox(3, w/2, d - .2, d + .2, "#6e5a46", S.boards);
  wallBox(-w/2 - .2, -w/2 + .2, 0, d, "#6e5a46", S.boards); wallBox(w/2 - .2, w/2 + .2, 0, d, "#6e5a46", S.boards);
  const fr = c.sub(mat(0, 0, 0, Math.PI)); fr.geo(U1, "#e3d8c2", "", S.plaster, mat(0, h - .6, .23, 0, 0, 0, w, 1.2, .05)); footing(c, 0, -.25, w + .4); footing(c, 0, d + .25, w + .4);
  for (let x = -w/2; x <= w/2 + .01; x += w/8) fr.geo(U1, "#3e2c20", "", S.wood, mat(x, h/2, .26, 0, 0, 0, .2, h, .2));
  for (let k = -1; k <= 1; k += 2) for (let q = 0; q < 3; q++) fr.window(k*(5 + q*3.6), 2.2, .22, 2.4, 1.6, { lattice: q === 2, on: .02, tint: "#ffe8c4" });
  // the floor inside and the ramp to platform level
  c.geo(U1, "#b5ad9c", "", S.paving, mat(0, .02, d/2, 0, 0, 0, w - .4, .06, d - .4));
  SURF.push({ x0: S0.x0 + .2, x1: S0.x1 - .2, z0: S0.z0 + .2, z1: S0.z1 - .2, y: flat(.17) }); // the hall floor, so feet sit on the paving
  SURF.push({ x0: -3, x1: 3, z0: S0.z0 + 7, z1: S0.z1 + .3, y: (x, z) => TK.lerp(.12, PY, clamp((z - (S0.z0 + 7))/(S0.z1 - S0.z0 - 7), 0, 1)) });
  c.geo(U1, "#a8a090", "", S.paving, mat(0, (PY - .12)/2 - .05, d - 4.5, 0, -Math.atan2(PY - .12, 9), 0, 6, .12, 9.1));
  // ticket gates, the window, benches, the kiosk inside; warm light all night
  for (let k = -2; k <= 2; k++){ c.geo(blk(.22, 1.0, 1.6, .2), "#c9c6bd", "s", S.plastic, mat(k*1.1, .62, 5.6)); c.lampG(U1, mat(k*1.1, 1.15, 4.85, 0, 0, 0, .14, .04, .1), k % 2 ? "#7affa0" : "#ff8a6a"); }
  c.geo(U1, "#2e241c", "", S.wood, mat(-8, 1.0, 9.5, 0, 0, 0, 6, 2.0, .6)); c.win(-8, 2.0, 9.18, 5, .7, .02, "#fff0d0", .1, Math.PI); c.geo(U1, "#3e2c20", "", S.wood, mat(-8, 1.05, 9.1, 0, 0, 0, 6, .08, .5));
  bench(-12, 6 + S0.z0, 0, 2.4); bench(12, 6 + S0.z0, 0, 2.4); bench(-12, 3 + S0.z0, Math.PI, 2.4);
  c.geo(U1, "#1e5a3a", "", S.paint, mat(10, 1.1, 10.2, 0, 0, 0, 3, 2.2, 1.4)); c.sign("kiosk", 10, 2.4, 9.47, 2.8, .7, Math.PI); c.win(10, 1.35, 9.48, 2.6, 1.0, .02, "#fff2d8", .05, Math.PI);
  for (let x = -14; x <= 14; x += 4) c.lampG(U1, mat(x, h - .1, d/2, 0, 0, 0, .8, .05, .25), "#fff6e6");
  T.lamps.push({ x: c.pt(0, 3, 4), col: "#ffe8c8", r: 16 }); { const hp = c.pt(0, 0, 2.4); T.poi.hall = { x: hp.x, z: hp.z }; }
  // Version 5: the hall dressed for use. Departure board over the gates, ticket machines and the fare chart on the west wall,
  // a row of seats on the east wall, the clock, posters, bins, the yellow guide line, and the people who work here
  c.geo(U1, "#1c1d1e", "m", S.metal, mat(0, 3.45, 5.05, 0, 0, 0, 3.9, 1.3, .14)); c.sign("departures", 0, 3.45, 4.97, 3.7, 1.18, Math.PI); c.sign("departures", 0, 3.45, 5.13, 3.7, 1.18);
  for (const sx of [-1.6, 1.6]) c.geo(U1, "#2a2a2a", "m", S.metal, mat(sx, 4.15, 5.05, 0, 0, 0, .04, .3, .04));
  for (let k = 0; k < 3; k++){ const z = 2.2 + k*1.4; c.geo(blk(.62, 1.55, 1.0, .08), "#6f8a9e", "s", S.plastic, mat(-w/2 + .55, .8, z)); c.geo(U1, "#3a4a56", "s", S.plastic, mat(-w/2 + .86, 1.3, z, 0, 0, -.35, .04, .42, .7));
    c.lampG(U1, mat(-w/2 + .885, 1.32, z, 0, 0, -.35, .01, .34, .56), "#bfe6ff"); c.geo(U1, "#1a1a1a", "m", S.metal, mat(-w/2 + .87, .95, z - .3, 0, 0, 0, .02, .12, .05)); c.geo(U1, "#2a2a2a", "m", S.metal, mat(-w/2 + .87, .5, z, 0, 0, 0, .04, .08, .4)); }
  c.coll(-w/2, 1.5, -w/2 + 1.1, 5.4); c.geo(U1, "#2a2a2a", "m", S.metal, mat(-w/2 + .24, 2.75, 3.6, 0, 0, 0, .04, 1.7, 3.3)); c.sign("fares", -w/2 + .27, 2.75, 3.6, 3.2, 1.6, Math.PI/2);
  for (let k = 0; k < 7; k++){ const z = 2 + k*.62; c.geo(blk(.5, .1, .48, .3), "#2a5aa8", "s", S.plastic, mat(w/2 - .7, .46, z)); c.geo(blk(.08, .5, .46, .3), "#2a5aa8", "s", S.plastic, mat(w/2 - .42, .72, z)); }
  c.geo(U1, "#8a8f90", "m", S.metal, mat(w/2 - .65, .38, 3.86, 0, 0, 0, .1, .06, 4.4)); for (const z of [1.9, 5.8]) c.geo(U1, "#8a8f90", "m", S.metal, mat(w/2 - .65, .2, z, 0, 0, 0, .06, .4, .06)); c.coll(w/2 - 1, 1.6, w/2, 6.1);
  c.geo(gCyl(.4, .4, .1, 24), "#2a221c", "", S.wood, mat(-6, 3.4, d - .3, 0, Math.PI/2)); c.sign("clock", -6, 3.4, d - .36, .7, .7, Math.PI);
  for (let k = 0; k < 4; k++) c.sign("poster" + k, w/2 - .25, 1.75, 9 + k*.7, .5, .7, -Math.PI/2); c.sign("lost", -w/2 + .25, 1.7, 8.6, .5, .7, Math.PI/2);
  for (const [bx, col] of [[-4.2, "#2a6ab0"], [-4.8, "#3a8a4a"], [4.5, "#c0a030"]]){ c.geo(gCyl(.24, .22, .8, 14), col, "s", S.plastic, mat(bx, .4, .6)); c.geo(gCyl(.25, .25, .05, 14), "#2a2a2a", "s", S.plastic, mat(bx, .82, .6)); }
  c.coll(-5.1, .3, -3.9, .9); c.coll(4.2, .3, 4.8, .9);
  for (let z = .4; z < 5.2; z += .3) c.geo(U1, "#e8c23a", "s", S.plastic, mat(.55, .06, z, 0, 0, 0, .3, .02, .26));
  c.geo(gCyl(.3, .24, .5, 12), "#7a4a30", "", S.wood, mat(-16.6, .25, 13.5)); for (let i = 0; i < 9; i++){ const a = i*.7; c.geo(blk(.06, .9 + (i % 3)*.2, .2, .4), "#3e6a3a", "", S.foliage, mat(-16.6 + Math.cos(a)*.12, .9, 13.5 + Math.sin(a)*.12, a, Math.cos(a)*.3, Math.sin(a)*.3)); }
  { const p0 = c.pt(-8, 0, 10.5), q0 = c.pt(-8, 0, 9.2); T.staff.push({ kind: "worker", x: p0.x, z: p0.z, ry: Math.atan2(q0.x - p0.x, q0.z - p0.z), act: "idle", talk: true, role: "ticket window" });
    const p1 = c.pt(3.5, 0, 6.3), q1 = c.pt(3.5, 0, 4); T.staff.push({ kind: "worker", x: p1.x, z: p1.z, ry: Math.atan2(q1.x - p1.x, q1.z - p1.z), act: "idle", talk: true, role: "gate" }); }
  c.tileRoof(w + .6, d + .6, h + .05, { p: .46, oh: 1.2, os: .6, z0: d + .3 });
  // the entrance porch: posts and a gable facing the square, the clock in it
  const porch = c.sub(mat(0, 0, 0, Math.PI)); for (const sx of [-1, 1]) porch.geo(blk(.3, 3.6, .3, .1), "#3e2c20", "", S.wood, mat(sx*3.6, 1.8, 3.8));
  porch.geo(U1, "#3e2c20", "", S.wood, mat(0, 3.6, 3.8, 0, 0, 0, 7.6, .3, .3)); const pr = porch.sub(mat(0, 0, 4.4, Math.PI/2)); pr.tileRoof(4.5, 8.4, 3.75, { p: .55, oh: .4, os: .2, z0: 4.2 });
  porch.geo(gCyl(.55, .55, .14, 24), "#2a221c", "", S.wood, mat(0, 4.75, 6.72, 0, Math.PI/2)); porch.sign("clock", 0, 4.75, 6.8, .96, .96);
  T.clock = { pos: porch.pt(0, 4.75, 6.84), ry: Math.PI };
  // platforms: concrete slabs with a yellow tactile line and a white edge; canopies over the middle
  const plat = (z0, z1, edgeZ, label) => { slab(PL.x0, z0, PL.x1, z1, -.45, PY, "#a6a196", S.concrete); SURF.push({ x0: PL.x0, x1: PL.x1, z0, z1, y: flat(PY) });
    wbox(0, PY + .005, edgeZ, PL.x1 - PL.x0, .012, .12, 0, "#ecebe4", S.paint); const tz = edgeZ + (edgeZ > (z0 + z1)/2 ? -.95 : .95); wbox(0, PY + .01, tz, PL.x1 - PL.x0, .02, .3, 0, "#e8c23a", S.plastic);
    for (let x = PL.x0 + .2; x < PL.x1; x += .3) wbox(x, PY + .025, tz, .26, .015, .05, 0, "#d9b232", S.plastic);
    T.coll.push({ x0: PL.x0, z0: Math.min(z0, z1), x1: PL.x1, z1: Math.max(z0, z1), y0: -.45, y1: PY - .3 });
    // canopy
    const cz = (z0 + z1)/2, cc = new Ctx(0, cz, 0, PY); for (let x = -27; x <= 27; x += 9){ cc.geo(gCyl(.09, .1, 3.2, 10), "#6d7476", "m", S.metal, mat(x, 1.6, 0)); cc.geo(U1, "#6d7476", "m", S.metal, mat(x, 3.15, 0, 0, 0, 0, .14, .2, 4.6)); }
    cc.geo(U1, "#6d7476", "m", S.metal, mat(0, 3.3, 0, 0, 0, 0, 56, .18, .16)); cc.sub(mat(0, 0, 2.1)).metalRoof(56, 4.2, 3.45, 3.62, "#5b6a74");
    for (let x = -24; x <= 24; x += 6) cc.lampG(U1, mat(x, 3.18, 0, 0, 0, 0, 1.2, .05, .14), "#f4f8ff");
    for (let x = -24; x <= 24; x += 12) T.lamps.push({ x: new V3(x, PY + 3, cz), col: "#eef4ff", r: 9 });
    for (const x of [-18, 0, 18]) bench(x, cz + (edgeZ > cz ? -1.1 : 1.1), edgeZ > cz ? Math.PI : 0, 2.2);
    const sgn = new Ctx(0, cz, 0, PY); sgn.geo(U1, "#2b2b2b", "m", S.metal, mat(-9, 2.75, 0, 0, 0, 0, .05, .5, .05)); sgn.sign(label, -9, 2.4, .04, 1.6, .54); sgn.sign(label, -9, 2.4, -.04, 1.6, .54, Math.PI);
    vending(new Ctx(30, edgeZ > cz ? z0 + .8 : z1 - .8, edgeZ > cz ? 0 : Math.PI, PY), 0, 0, 0); vending(new Ctx(31.2, edgeZ > cz ? z0 + .8 : z1 - .8, edgeZ > cz ? 0 : Math.PI, PY), 0, 0, 0, "#c8352a");
    // notice board with posters
    sgn.geo(U1, "#4a3a2c", "", S.wood, mat(-30, 1.4, 0, 0, 0, 0, 2.2, 1.3, .08)); for (let k = 0; k < 4; k++) sgn.sign("poster" + k, -30.8 + k*.55, 1.4, .05, .45, .64);
    for (const ex of [PL.x0, PL.x1]){ sgn.geo(U1, "#9aa0a0", "m", S.metal, mat(ex - Math.sign(ex)*.05, .55, 0, 0, 0, 0, .06, 1.1, z1 - z0)); }
    // people waiting for the train, a step back from the yellow line, facing the track
    const ry = edgeZ > cz ? 0 : Math.PI, wz = edgeZ + (edgeZ > cz ? -2.1 : 2.1), KD = ["suit", "varsity", "elder", "suit", "striped", "worker", "laundry"], AC = ["idle", "phone", "look", "read", "idle", "phone", "look"];
    [-22, -13.5, -5, 6.5, 13, 20.5].forEach((x, i) => { const j = (i + (edgeZ > cz ? 0 : 3)) % KD.length; T.staff.push({ kind: KD[j], x, z: wz + ((i*7) % 3 - 1)*.25, ry: ry + ((i*5) % 3 - 1)*.25, act: AC[j], talk: false, role: "waiting" }); });
  };
  plat(RAIL.cor0, RAIL.z1 - 1.5, RAIL.z1 - 1.5, "platform1"); plat(RAIL.z2 + 1.5, RAIL.cor1 - .6, RAIL.z2 + 1.5, "platform2");
  // footbridge: stairs from each platform up to a deck across both tracks
  const FX = 36, DY = PY + 6.2, deck = new Ctx(FX, RAIL.zc, 0, 0);
  deck.geo(U1, "#8a8f90", "s", S.metal, mat(0, DY - .1, 0, 0, 0, 0, 2.6, .2, 17)); for (const s of [-1, 1]){ deck.geo(U1, "#b5b7b2", "s", S.metal, mat(s*1.3, DY + .6, 0, 0, 0, 0, .06, 1.2, 17)); deck.geo(U1, "#6d7476", "m", S.metal, mat(s*1.3, DY + 2.6, 0, 0, 0, 0, .08, .08, 17)); }
  deck.metalRoof(3.0, 17, DY + 2.9, DY + 2.7, "#5b6a74"); for (const z of [-7.8, 7.8]) for (const s of [-1, 1]) deck.geo(gCyl(.12, .12, DY, 10), "#6d7476", "m", S.metal, mat(s*1.2, DY/2, z));
  SURF.push({ x0: FX - 1.3, x1: FX + 1.3, z0: RAIL.zc - 8.5, z1: RAIL.zc + 8.5, y: flat(DY) });
  for (const [pz, s] of [[RAIL.cor0 + 2.4, -1], [RAIL.cor1 - 2.4, 1]]){ const sx0 = FX - 1.4, sx1 = FX - 1.4 - 12, st = new Ctx(0, 0, 0, 0);
    SURF.push({ x0: Math.min(sx0, sx1), x1: Math.max(sx0, sx1), z0: pz - 1.1, z1: pz + 1.1, y: (x) => TK.lerp(PY, DY, clamp((x - sx1)/(sx0 - sx1), 0, 1)) });
    for (let k = 0; k < 36; k++){ const t = k/36, x = TK.lerp(sx1, sx0, t), y = TK.lerp(PY, DY, t); st.geo(U1, "#9a9a92", "", S.concrete, mat(x, y - .08, pz, 0, 0, 0, 12/36 + .02, .17, 2.1)); }
    for (const s2 of [-1, 1]) st.geo(U1, "#b5b7b2", "s", S.metal, mat((sx0 + sx1)/2, (PY + DY)/2 + .9, pz + s2*1.05, 0, 0, Math.atan2(DY - PY, 12), 12.4, .06, .06));
    SURF.push({ x0: FX - 1.4, x1: FX + 1.3, z0: pz - 1.1, z1: pz + 1.1, y: flat(DY) }); deck.geo(U1, "#8a8f90", "s", S.metal, mat(-0.05, DY - .1, pz - RAIL.zc, 0, 0, 0, 2.7, .2, 2.2)); }
  T.platforms = { x0: PL.x0, x1: PL.x1, y: PY };
}

/* ---------- level crossings: posts with the crossbuck and the two red lamps, the barrier machines, rubber panels ---------- */
T.xings = [];
function buildCrossings(){ for (const xc of T.CROSSINGS) crossing(xc); }
function crossing(xc){ {
    for (let x = xc - 3.5; x < xc + 3.5; x += 1.2) for (const tz of [RAIL.z1, RAIL.z2]) wbox(x + .6, .015, tz, 1.15, .03, 2.0, 0, "#2b2a28", S.rubber);
    for (const [zs, s] of [[RAIL.cor0 - .6, -1], [RAIL.cor1 + .6, 1]]){
      // the warning post on the left of the approaching traffic, the barrier machine with it
      const px = xc + (s < 0 ? -4.3 : 4.3), c = new Ctx(px, zs, s < 0 ? Math.PI : 0, groundAt(px, zs));
      c.geo(gCyl(.08, .08, 4.2, 10), "#e8e6e0", "s", S.paint, mat(0, 2.1, 0)); for (let k = 0; k < 6; k++) c.geo(gCyl(.085, .085, .3, 10, true), "#1d1d1d", "s", S.paint, mat(0, .3 + k*.6, 0));
      for (const r of [.68, -.68]) c.geo(U1, "#f2c230", "s", S.paint, mat(0, 3.75, .1, 0, 0, r, 1.6, .2, .03));
      for (const r of [.68, -.68]) for (let q = -2; q <= 2; q++) c.geo(U1, "#1d1d1d", "s", S.paint, mat(Math.cos(r)*q*.3, 3.75 + Math.sin(r)*q*.3, .115, 0, 0, r, .1, .205, .01));
      c.geo(U1, "#1d1d1d", "s", S.metal, mat(0, 3.05, .05, 0, 0, 0, 1.3, .12, .1)); const lamps = [];
      for (const lx of [-.48, .48]){ c.geo(gCyl(.2, .2, .1, 16), "#1d1d1d", "s", S.metal, mat(lx, 3.05, .14, 0, Math.PI/2)); c.geo(gCyl(.24, .24, .02, 16, true), "#1d1d1d", "s", S.metal, mat(lx, 3.05, .2, 0, Math.PI/2)); lamps.push(c.pt(lx, 3.05, .22)); }
      c.sign("fumikiri", 0, 2.35, .06, .72, .72); c.sign("rail_notice", 0, 1.55, .06, .5, .62);
      const mx = c.pt(s < 0 ? 1.0 : -1.0, 0, 0), m = new Ctx(mx.x, mx.z, c.ry, c.gy); m.geo(blk(.5, 1.1, .4, .08), "#e8c23a", "s", S.paint, mat(0, .55, 0)); for (let k = 0; k < 3; k++) m.geo(U1, "#1d1d1d", "s", S.paint, mat(0, .2 + k*.32, .205, 0, 0, .7, .45, .1, .01));
      T.coll.push({ x0: px - .2, z0: zs - .2, x1: px + .2, z1: zs + .2, y0: 0, y1: 4.3 });
      T.xings.push({ x: xc, z: zs, lamps, pivot: new V3(mx.x, c.gy + .95, mx.z), dir: s < 0 ? 1 : -1, len: 4.0, ry: c.ry });
    }
    T.poi["crossing" + xc] = { x: xc - 6, z: RAIL.cor0 - 5 };
  }
}
T.crossing = crossing;

/* ---------- the terrace wall, the shrine stair, the shrine ---------- */
function buildTerrace(){ terraceWall(); buildStair(); buildShrine(); }
function terraceWall(){
  const wz = TER.z0 - .4, gaps = [[STAIR.x0, STAIR.x1], [RAMP.x0, RAMP.x1]];
  let a = TER.x0;
  for (const [g0, g1] of [...gaps.sort((p, q) => p[0] - q[0]), [TER.x1, TER.x1 + 1]]){ for (let x = a; x < g0 - .1; x += 32){ const e = Math.min(g0, x + 32);
      slab(x, wz - .1, e, wz + .5, -.6, TER.y + .25, "#8a8378", S.stonewall); slab(x, wz - .15, e, wz + .55, TER.y + .15, TER.y + .4, "#9a948a", S.concrete); }
    a = g1; }
  // the ramp walls and rails
  for (const x of [RAMP.x0 - .25, RAMP.x1 + .25]) for (let z = RAMP.z0; z < RAMP.z1; z += 3){ const y0 = groundAt(RAMP.x0 + 1, z), y1 = groundAt(RAMP.x0 + 1, z + 3);
    wbox(x, (y0 + y1)/2 - .5 + .45, z + 1.5, .3, 1.0 + Math.abs(y1 - y0), 3, 0, "#9b968c", S.concrete); }
}
function buildStair(){
  // the stair: stone steps, a landing halfway, iron rails, stone lanterns at the foot
  const st = new Ctx(0, STAIR.z0, 0, 0), n = 36, run = (STAIR.z1 - STAIR.z0)/n, rise = TER.y/n;
  for (let k = 0; k < n; k++){ const z = k*run + run/2, y = (k + 1)*rise; st.geo(U1, k % 9 === 8 ? "#958f84" : pick(["#8f897e", "#958f84", "#8a8479"]), "", S.stonewall, mat(0, y/2, z, 0, 0, 0, STAIR.x1 - STAIR.x0, y, run + .02)); }
  for (const sx of [-1, 1]){ st.geo(U1, "#8a8378", "", S.stonewall, mat(sx*4.3, TER.y/2, (STAIR.z1 - STAIR.z0)/2, 0, -Math.atan2(TER.y, STAIR.z1 - STAIR.z0)*0, 0, .6, TER.y + .4, STAIR.z1 - STAIR.z0));
    st.geo(gCyl(.03, .03, Math.hypot(18, 6), 6), "#3a3633", "m", S.metal, mat(sx*1.2, TER.y/2 + .9, 9, 0, Math.PI/2 - Math.atan2(TER.y, 18), 0));
    for (let z = 0; z <= 18; z += 3) st.geo(gCyl(.025, .025, .9, 6), "#3a3633", "m", S.metal, mat(sx*1.2, z/18*TER.y + .45, z)); stoneLantern(sx*5.6, STAIR.z0 - 1.2, 0, 1.0); }
  torii(0, STAIR.z1 + 1.2, 0, TER.y, 1.0, "#c0432c");
}
function buildShrine(){
  // the shrine on the terrace: a paved approach with stone lanterns, the hall, the offering box, ema, cedar trees
  const S0 = { x0: -28, x1: 28, z0: 144, z1: 204 }; reserve(S0.x0, S0.z0, S0.x1, S0.z1);
  slab(-2, 143, 2, 182, TER.y + .04, TER.y + .14, "#a49d90", S.paving); slab(S0.x0, S0.z0, S0.x1, S0.z1, TER.y - .1, TER.y + .06, "#b8ab8c", S.ballast);
  torii(0, 147, 0, TER.y, 1.25, "#c0432c");
  for (let z = 152; z < 178; z += 6) for (const sx of [-1, 1]) stoneLantern(sx*3.2, z, sx > 0 ? -Math.PI/2 : Math.PI/2, .9, TER.y);
  const hall = new Ctx(0, 182, Math.PI, TER.y); // front at z 182, facing the approach (south)
  hall.geo(U1, "#8a8378", "", S.stonewall, mat(0, .35, -6, 0, 0, 0, 14.6, .7, 12.6));
  for (let k = 0; k < 3; k++) hall.geo(U1, "#958f84", "", S.stonewall, mat(0, .12 + k*.12, .7 - k*.35, 0, 0, 0, 4, .24 + k*.24, .7));
  const hw = 12, hd = 10, hh = 3.4, hz0 = -1;
  for (let x = -hw/2; x <= hw/2 + .01; x += hw/4) for (const z of [hz0, hz0 - hd]) hall.geo(gCyl(.16, .16, hh, 10), "#7a2e22", "s", S.wood, mat(x, .7 + hh/2, z));
  hall.geo(U1, "#4a3626", "", S.boards, mat(0, .7 + hh/2, hz0 - hd + .1, 0, 0, 0, hw, hh, .15)); for (const sx of [-1, 1]) hall.geo(U1, "#4a3626", "", S.boards, mat(sx*hw/2, .7 + hh/2, hz0 - hd/2, 0, 0, 0, .15, hh, hd));
  hall.geo(U1, "#2a1f18", "", S.wood, mat(0, .7 + hh/2, hz0 - 2.5, 0, 0, 0, hw - .4, hh, .1)); for (let x = -hw/2 + .6; x < hw/2; x += .9) hall.koshi(x, .7 + hh*.5, hz0 - 2.4, .8, hh*.8, "#6a2a1e", .1);
  hall.geo(U1, "#6e5a46", "", S.boards, mat(0, .75, hz0 - hd/2, 0, 0, 0, hw + 1.6, .1, hd + 1.6)); for (const sx of [-1, 1]) hall.geo(U1, "#7a2e22", "", S.wood, mat(sx*(hw/2 + .8), 1.25, hz0 - hd/2, 0, 0, 0, .06, .06, hd + 1.6));
  hall.geo(U1, "#7a2e22", "", S.wood, mat(0, .7 + hh, hz0, 0, 0, 0, hw + .6, .3, .3)); hall.geo(U1, "#7a2e22", "", S.wood, mat(0, .7 + hh, hz0 - hd, 0, 0, 0, hw + .6, .3, .3));
  hall.sub(mat(0, 0, hz0 + .5)).tileRoof(hw + 1, hd + 1, .7 + hh + .1, { p: .62, oh: 1.6, os: 1.1, col: "#2e3a36", gableCol: "#e8e0cc" });
  hall.geo(U1, "#3b2a1c", "", S.wood, mat(0, 1.15, hz0 + 1.1, 0, 0, 0, 1.6, .9, .8)); for (let q = -.7; q <= .7; q += .14) hall.geo(U1, "#2a1f18", "", S.wood, mat(q, 1.62, hz0 + 1.1, 0, 0, 0, .05, .05, .82));
  hall.sign("shimenawa", 0, .7 + hh - .45, hz0 + .22, 6.5, .9); hall.geo(gCyl(.04, .04, 2.6, 6), "#d8c8a0", "", S.cloth, mat(-.6, .7 + hh - 1.4, hz0 + .3)); hall.geo(gK("SphereGeometry", .2, 10, 8), "#b89a50", "m", S.metal, mat(-.6, .7 + hh - .2, hz0 + .3));
  hall.geo(U1, "#4a3626", "", S.wood, mat(-8, 1.1, -2, 0, 0, 0, 3.2, 2.2, .12)); for (let k = 0; k < 12; k++) hall.sign("ema", -9.3 + (k % 6)*.5, .9 + Math.floor(k/6)*.5, -1.92, .4, .32);
  hall.sub(mat(-8, 2.2, -2)).geo(U1, "#2e3a36", "s", S.tiles, mat(0, .1, .3, 0, .3, 0, 3.6, .08, 1.0));
  for (const sx of [-1, 1]){ const k = hall.sub(mat(sx*3.2, 0, 3.5, sx*.4)); k.geo(U1, "#8a8378", "", S.stonewall, mat(0, .45, 0, 0, 0, 0, .9, .9, .9)); k.geo(blk(.6, .9, .8, .4), "#9a948a", "", S.stonewall, mat(0, 1.3, 0)); k.geo(blk(.45, .45, .5, .45), "#9a948a", "", S.stonewall, mat(0, 1.9, .25)); }
  hall.geo(gCyl(.5, .5, .9, 14), "#7d776c", "", S.stonewall, mat(6, .45, 6)); hall.geo(U1, "#7a2e22", "", S.wood, mat(6, 2.2, 6, 0, 0, 0, 2.2, .14, 2.2)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) hall.geo(gCyl(.06, .06, 2.2, 6), "#7a2e22", "", S.wood, mat(6 + sx*.9, 1.1, 6 + sz*.9));
  hall.coll(-hw/2 - .8, hz0 - hd - .8, hw/2 + .8, hz0 + .2);
  for (let k = 0; k < 26; k++){ const a = k/26*Math.PI*2, r = 24 + rnd()*5; const x = Math.cos(a)*r, z = 176 + Math.sin(a)*r*.8; if (z < 150 && Math.abs(x) < 8) continue; tree(x, z, 1.4 + rnd()*.6, "cedar", TER.y); }
  T.poi.shrine = { x: 0, z: 158 }; T.poi.stair = { x: 0, z: STAIR.z0 - 4 };
}
T.buildStair = buildStair; T.buildShrine = buildShrine; T.buildStation = () => buildStation();
function stoneLantern(x, z, ry, s = 1, gy){ gy = gy ?? groundAt(x, z); const c = new Ctx(x, z, ry, gy), st = "#8f897e";
  c.geo(U1, st, "", S.stonewall, mat(0, .12*s, 0, 0, 0, 0, .7*s, .24*s, .7*s)); c.geo(gCyl(.12*s, .14*s, .9*s, 8), st, "", S.stonewall, mat(0, .69*s, 0)); c.geo(U1, st, "", S.stonewall, mat(0, 1.2*s, 0, 0, 0, 0, .56*s, .14*s, .56*s));
  c.geo(U1, "#6f6a60", "", S.stonewall, mat(0, 1.47*s, 0, 0, 0, 0, .42*s, .4*s, .42*s)); c.lampG(U1, mat(0, 1.47*s, 0, 0, 0, 0, .3*s, .26*s, .44*s), "#ffc488");
  c.geo(gK("ConeGeometry", .52*s, .34*s, 4), st, "", S.stonewall, mat(0, 1.84*s, 0, Math.PI/4)); c.geo(gK("SphereGeometry", .09*s, 8, 6), st, "", S.stonewall, mat(0, 2.05*s, 0));
  T.lamps.push({ x: c.pt(0, 1.47*s, 0), col: "#ffb87a", r: 4.5 }); T.coll.push({ x0: x - .35*s, z0: z - .35*s, x1: x + .35*s, z1: z + .35*s, y0: gy, y1: gy + 2 }); }
T.stoneLantern = stoneLantern;
function torii(x, z, ry, gy, s = 1, col = "#c0432c"){ const c = new Ctx(x, z, ry, gy), w = 4.6*s, h = 4.6*s;
  for (const sx of [-1, 1]){ c.geo(gCyl(.24*s, .27*s, h, 14), col, "s", S.paint, mat(sx*w/2, h/2, 0, 0, 0, sx*.03)); c.geo(gCyl(.32*s, .32*s, .5*s, 14), "#1d1d1d", "s", S.paint, mat(sx*w/2, .25*s, 0)); }
  c.geo(U1, col, "s", S.paint, mat(0, h*.8, 0, 0, 0, 0, w + .9*s, .26*s, .24*s)); c.geo(U1, "#1d1d1d", "s", S.paint, mat(0, h + .12*s, 0, 0, 0, 0, w + 1.8*s, .26*s, .38*s));
  c.geo(U1, col, "s", S.paint, mat(0, h - .1*s, 0, 0, 0, 0, w + 1.5*s, .22*s, .3*s)); for (const sx of [-1, 1]) c.geo(U1, "#1d1d1d", "s", S.paint, mat(sx*(w/2 + .95*s), h + .22*s, 0, 0, 0, -sx*.18, .5*s, .2*s, .38*s));
  c.geo(U1, "#2a1f18", "", S.wood, mat(0, h*.9, .14*s, 0, 0, 0, .5*s, .7*s, .06*s)); for (const sx of [-1, 1]) T.coll.push({ x0: c.pt(sx*w/2, 0, 0).x - .3, z0: c.pt(sx*w/2, 0, 0).z - .3, x1: c.pt(sx*w/2, 0, 0).x + .3, z1: c.pt(sx*w/2, 0, 0).z + .3, y0: gy, y1: gy + h }); }
T.torii = torii;

/* ---------- other places with a name: the school, the corner store, the laundromat, the garage, the bathhouse, the pagoda ---------- */
function buildPlaces(){ for (const k of ["school", "konbini", "laundry", "garage", "bath", "pagoda", "home"]) PLACE[k](); }
const PLACE = {}; T.PLACE = PLACE;
PLACE.school = () => {
  // school on the terrace: a three-storey block, the yard, goalposts, a fence, the gate
  { const X0 = -224, X1 = -158, Z0 = 148, Z1 = 234; reserve(X0, Z0, X1, Z1); slab(X0, Z0, X1, Z1 - 16, TER.y - .1, TER.y + .07, "#a8946e", S.ballast);
    const c = new Ctx((X0 + X1)/2, Z1 - 15, 0, TER.y), w = 56, d = 12, fh = 3.6;
    c.geo(U1, "#d8d2c4", "", S.concrete, mat(0, fh*1.5, -d/2, 0, 0, 0, w, fh*3, d)); c.coll(-w/2, -d, w/2, 0);
    for (let f = 0; f < 3; f++){ c.geo(U1, "#c8c2b2", "", S.concrete, mat(0, f*fh + .05, .6, 0, 0, 0, w, .12, 1.3)); c.geo(U1, "#b5b0a2", "", S.concrete, mat(0, f*fh + .65, 1.2, 0, 0, 0, w, 1.1, .12));
      for (let x = -w/2 + 2; x < w/2 - 1; x += 3.2) c.window(x, f*fh + 2.0, .01, 2.6, 1.7, { frame: "#9aa0a0", tint: "#f4f8ff", on: f === 0 ? .4 : .7 }); }
    c.geo(U1, "#d8d2c4", "", S.concrete, mat(0, fh*3 + .5, -1, 0, 0, 0, 7, 3, 2)); c.geo(gCyl(.9, .9, .12, 24), "#f0ede4", "s", S.enamel, mat(0, fh*3 + .7, .02, 0, Math.PI/2)); c.sign("clock", 0, fh*3 + .7, .09, 1.5, 1.5);
    for (let x = -w/2; x <= w/2; x += 4) c.geo(gCyl(.03, .03, 1.6, 6), "#9aa0a0", "m", S.metal, mat(x, fh*3 + .8, -.2));
    fence(X0, Z0, X1, Z0, 2.2); fence(X0, Z0, X0, Z1, 2.2); fence(X1, Z0, X1, Z0 + 40, 2.2); fence(X1, Z0 + 46, X1, Z1, 2.2);
    for (const gz of [Z0 + 8, Z1 - 24]){ const g = new Ctx((X0 + X1)/2, gz, 0, TER.y); for (const sx of [-1, 1]) g.geo(gCyl(.06, .06, 2.4, 8), "#f0ede4", "s", S.paint, mat(sx*3.6, 1.2, 0)); g.geo(gCyl(.06, .06, 7.3, 8), "#f0ede4", "s", S.paint, mat(0, 2.4, 0, 0, 0, Math.PI/2)); }
    T.poi.school = { x: X1 + 6, z: Z0 + 43 }; }
};
PLACE.konbini = () => {
  // the corner store by the square: glass front you can walk through, fridges along the back, three aisles, the till by the door
  { reserve(46.5, -46, 64, -20); const c = new Ctx(46.5, -33, -Math.PI/2, .05), w = 13, d = 11, h = 3.8, zF = -6, zB = -6 - d, DX0 = 2.4, DX1 = 4.2;
    const box = (col, fin, surf, x, y, z, sx, sy, sz, ry = 0) => c.geo(U1, col, fin, surf, mat(x, y, z, ry, 0, 0, sx, sy, sz));
    // shell: back and side walls, roof slab, a pale ceiling, a vinyl floor with a darker border
    box("#e9e6de", "", S.concrete, 0, h/2, zB + .1, w, h, .2); for (const sx of [-1, 1]) box("#e9e6de", "", S.concrete, sx*(w/2 - .1), h/2, zF - d/2, .2, h, d);
    box("#dedad0", "", S.concrete, 0, h + .15, zF - d/2, w + .1, .3, d + .1); box("#f3f2ee", "", S.plaster, 0, h - .03, zF - d/2, w - .4, .04, d - .3);
    box("#d8d6ce", "s", S.paint, 0, .03, zF - d/2, w - .4, .04, d - .3); box("#8d9290", "s", S.paint, 0, .052, zF - d/2, w - 1.2, .006, d - 1.1); box("#dcdad3", "s", S.paint, 0, .056, zF - d/2, w - 1.4, .006, d - 1.3);
    c.coll(-w/2, zB, w/2, zB + .2); c.coll(-w/2, zB, -w/2 + .2, zF); c.coll(w/2 - .2, zB, w/2, zF);
    // front: sign band, glass in steel mullions, the door gap with its two sliding panels pushed open
    box("#f4f2ec", "s", S.plastic, 0, h + .3, zF + .2, w + .3, .9, .5); c.sign("konbini", 0, h + .3, zF + .46, w, .82);
    box("#9aa0a0", "m", S.metal, 0, .1, zF + .02, w, .2, .08); box("#9aa0a0", "m", S.metal, 0, 2.75, zF + .02, w, .12, .1);
    for (const [a, b] of [[-w/2, DX0], [DX1, w/2]]){ box("#cfe0e6", "g", S.plastic, (a + b)/2, 1.45, zF + .02, b - a, 2.5, .03);
      for (let x = a + .05; x <= b - .04; x += Math.max(1, (b - a)/Math.round((b - a)/2.4))) box("#9aa0a0", "m", S.metal, x, 1.4, zF + .04, .08, 2.6, .08); box("#9aa0a0", "m", S.metal, b - .04, 1.4, zF + .04, .08, 2.6, .08);
      c.coll(a, zF - .1, b, zF + .1); }
    for (const sd of [-1, 1]){ box("#cfe0e6", "g", S.plastic, (sd < 0 ? DX0 - .45 : DX1 + .45), 1.35, zF - .14, .9, 2.4, .03); box("#9aa0a0", "m", S.metal, (sd < 0 ? DX0 - .45 : DX1 + .45), 2.6, zF - .14, .92, .07, .06); }
    box("#5d6360", "m", S.metal, (DX0 + DX1)/2, 2.72, zF - .14, DX1 - DX0 + 1.2, .14, .16); box("#7fbf8a", "s", S.plastic, (DX0 + DX1)/2, .055, zF - .7, 1.6, .012, 1.1);
    // ceiling light strips in three rows, one lamp for the room
    for (const x of [-3.6, 0, 3.6]) for (let z = zF - 1.6; z > zB + 1; z -= 2.6) c.lampG(U1, mat(x, h - .08, z, 0, 0, 0, .22, .04, 1.9), "#f4f8ff");
    T.lamps.push({ x: c.pt(0, 3, -11.5), col: "#eef6ff", r: 11 }); T.lamps.push({ x: c.pt(0, 2.5, -4), col: "#eef6ff", r: 12 });
    // the fridge wall: lit cases behind glass doors, rows of cans and bottles
    const DR = ["#c8352a", "#2a6ab0", "#f0b030", "#3a9a4a", "#e9e6de", "#7a3a8a", "#e06a20", "#2a2a2e", "#9ad0e0"];
    for (let k = 0; k < 8; k++){ const x = -w/2 + 1.15 + k*1.5; box("#3a3e42", "m", S.metal, x, 1.15, zB + .55, 1.46, 2.3, .8); c.lampG(U1, mat(x, 1.25, zB + .22, 0, 0, 0, 1.3, 2.0, .02), "#eaf4ff");
      for (let r = 0; r < 5; r++){ const y = .35 + r*.42; box("#c4c8ca", "m", S.metal, x, y - .02, zB + .55, 1.3, .02, .6);
        for (let n = 0; n < 7; n++){ const col = DR[(k*5 + r*3 + n*(1 + (k % 3))) % DR.length], tall = r === 4 ? .3 : (k + n) % 3 ? .14 : .24; box(col, "s", S.plastic, x - .54 + n*.18, y + tall/2, zB + .7, .1, tall, .1); } }
      box("#cfe0e6", "g", S.plastic, x, 1.2, zB + .97, 1.4, 2.2, .02); box("#9aa0a0", "m", S.metal, x + .6, 1.2, zB + 1.0, .03, .9, .04); }
    c.coll(-w/2, zB, w/2, zB + 1.02);
    // three aisles of shelving, both faces stocked
    const PK = ["#e8d6a0", "#d8452f", "#2a8a4a", "#f0a030", "#3a6ab0", "#f2f0ea", "#b04a6a", "#8a6a3a", "#c9c2b0", "#4ab0b0"];
    for (const [ai, ax] of [[0, -4.3], [1, -1.6], [2, 1.1]]){ const z0 = zB + 2.6, z1 = zF - 2.2, L = z0 < z1 ? z1 - z0 : z0 - z1, zm = (z0 + z1)/2;
      box("#e4e2dc", "s", S.paint, ax, .78, zm, .34, 1.56, L); box("#cfccc4", "s", S.paint, ax, 1.62, zm, .9, .06, L + .1); box("#2a8a4a", "s", S.plastic, ax, 1.42, zm - L/2 - .02, .9, .2, .03);
      for (const sd of [-1, 1]) for (let r = 0; r < 4; r++){ const y = .14 + r*.38; box("#d6d3cb", "s", S.paint, ax + sd*.32, y, zm, .3, .03, L);
        for (let n = 0; n < Math.floor(L/.22); n++){ const col = PK[(ai*7 + r*3 + n*(2 + ai) + (sd > 0 ? 5 : 0)) % PK.length], ph = .14 + ((n*7 + r) % 4)*.05; box(col, "s", S.plastic, ax + sd*.36, y + ph/2 + .015, zm - L/2 + .14 + n*.22, .2, ph, .17); }
        box("#f4d040", "s", S.paint, ax + sd*.48, y + .01, zm, .01, .05, L); }
      c.coll(ax - .48, zm - L/2, ax + .48, zm + L/2); }
    // magazines along the window, the till counter by the door, a hot case, the coffee machine
    box("#c9c6bc", "s", S.paint, -3.6, .45, zF - .45, 5, .9, .5); for (let n = 0; n < 20; n++){ const x = -5.9 + n*.24; c.geo(U1, PK[(n*3) % PK.length], "s", S.paint, mat(x, .98, zF - .5, 0, -.35, 0, .2, .26, .02)); } c.coll(-6.1, zF - .7, -1.1, zF - .2);
    box("#e9e6de", "s", S.plastic, 5.1, .5, -9.6, .7, 1.0, 5); box("#cfccc4", "s", S.plastic, 5.0, 1.03, -9.6, .9, .06, 5.1); box("#2a8a4a", "s", S.plastic, 4.74, .55, -9.6, .02, .5, 5);
    box("#2a2a2e", "s", S.plastic, 5.05, 1.2, -8.2, .4, .28, .32); c.lampG(U1, mat(4.84, 1.3, -8.2, 0, 0, 0, .02, .16, .26), "#9ad0e0"); box("#3a3a40", "s", S.plastic, 5.05, 1.1, -7.6, .3, .1, .3);
    box("#3a3e42", "m", S.metal, 5.05, 1.36, -10.6, .7, .6, 1.1); c.lampG(U1, mat(4.72, 1.36, -10.6, 0, 0, 0, .02, .48, 1.0), "#ffd7a0");
    for (let n = 0; n < 6; n++) box(n % 2 ? "#c88a3a" : "#e8c070", "s", S.plastic, 5.0 - (n % 2)*.12, 1.15 + Math.floor(n/2)*.18, -10.95 + (n % 3)*.35, .14, .08, .2);
    box("#1f1f22", "m", S.metal, 5.1, 1.35, -11.8, .5, .64, .45); box("#c8352a", "s", S.plastic, 4.86, 1.5, -11.8, .02, .16, .3);
    box("#c9c2b0", "s", S.paint, 6.0, 1.1, -12.9, .4, 2.2, 1.6); for (let r = 0; r < 4; r++) for (let n = 0; n < 6; n++) box(PK[(r*4 + n) % PK.length], "s", S.plastic, 5.85, .5 + r*.45, -13.5 + n*.22, .12, .3, .16);
    c.coll(4.7, -12.1, 5.5, -7.1); c.coll(5.75, -13.7, 6.3, -12.1);
    // outside: car park bays, two vending machines, the bin
    for (let k = -2; k <= 2; k++) wbox(c.pt(k*2.6, 0, -3).x, .065, c.pt(k*2.6, 0, -3).z, .1, .01, 4.8, 0, "#ecebe4", S.paint);
    vending(c, -w/2 - .7, -6.6, 0); vending(c, -w/2 - 1.8, -6.6, 0, "#c8352a"); box("#5a6a5a", "s", S.plastic, w/2 - .6, .45, zF + .5, 1.4, .9, .5);
    const ck = c.pt(5.85, 0, -9.6), cf = c.pt(5.1, 0, -9.6); T.poi.konbini = { x: 42, z: -30 }; T.poi.clerk = { x: ck.x, z: ck.z, ry: Math.atan2(cf.x - ck.x, cf.z - ck.z) }; T.staff.push({ kind: "apron", x: ck.x, z: ck.z, ry: T.poi.clerk.ry, act: "idle", talk: true, role: "till" });
    const door = c.pt((DX0 + DX1)/2, 0, zF - 1.4); T.poi.storeDoor = { x: door.x, z: door.z }; const bk = c.pt(-.3, 0, zB + 2); T.poi.storeBack = { x: bk.x, z: bk.z };
    T.parked.push({ x: c.pt(-2.6, 0, -3).x, z: c.pt(-2.6, 0, -3).z, ry: -Math.PI/2 }); }
};
PLACE.laundry = () => {
  // the laundromat on the shopping street: open all night, washers behind the glass
  { const c = new Ctx(4.5, -128, -Math.PI/2, .05), w = 8, d = 9, h = 3.2; reserve(4.5, -132, 13.5, -124);
    body(c, w, d, h, 2.6, { lower: "#d6d2c8", upper: "#cfc9ba" }); c.win(0, 1.4, .03, w - 1.0, 2.2, 0, "#e4f2ff", 0);
    for (let k = 0; k < 5; k++){ const x = -w/2 + 1 + k*1.5; c.geo(blk(.75, .9, .7, .1), "#eceae4", "s", S.enamel, mat(x, .5, -1)); c.geo(gCyl(.24, .24, .05, 16), "#3a4048", "g", S.plastic, mat(x, .55, -.64, 0, Math.PI/2)); }
    c.geo(U1, "#2b3a4a", "s", S.plastic, mat(0, h + .35, .25, 0, 0, 0, w - .2, .7, .2)); c.sign("laundry", 0, h + .35, .36, w - .6, .62); c.lampG(U1, mat(0, h - .15, -.5, 0, 0, 0, w - 1, .04, .3), "#f2f8ff");
    c.tileRoof(w, d, h + 2.6, {}); T.lamps.push({ x: c.pt(0, 2.2, 1.0), col: "#e6f2ff", r: 9 }); T.poi.laundry = { x: 0, z: -128 }; }
};
PLACE.garage = () => {
  // Halcyon: the garage on the east road. Two bays you can walk into: the lift on the left, the work bay and the office on the right
  { const c = new Ctx(196, -101, -Math.PI/2, .05), w = 18, d = 15, h = 5.2; reserve(196, -110, 212, -92);
    const box = (col, fin, surf, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => c.geo(U1, col, fin, surf, mat(x, y, z, ry, rx, rz, sx, sy, sz));
    c.geo(U1, "#9a9c96", "", S.concrete, mat(0, h/2, -d + .2, 0, 0, 0, w, h, .4)); for (const sx of [-1, 1]) c.geo(U1, "#8a8c86", "", S.concrete, mat(sx*(w/2 - .2), h/2, -d/2, 0, 0, 0, .4, h, d));
    c.geo(U1, "#8a8c86", "", S.concrete, mat(0, h - .7, 0, 0, 0, 0, w, 1.4, .4)); c.geo(U1, "#8a8c86", "", S.concrete, mat(0, (h - 1.4)/2, 0, 0, 0, 0, .8, h - 1.4, .4));
    c.coll(-w/2, -d, w/2, -d + .4); for (const sx of [-1, 1]) c.coll(sx < 0 ? -w/2 : w/2 - .4, -d, sx < 0 ? -w/2 + .4 : w/2, 0); c.coll(-.4, -.2, .4, .2);
    for (const sx of [-1, 1]){ c.geo(U1, "#7d8a84", "s", S.metal, mat(sx*w/4, h - 1.6, .05, 0, 0, 0, w/2 - 1.2, 1.1, .1)); for (let y = h - 2.1; y < h - 1.1; y += .1) c.geo(U1, "#6d7a74", "s", S.metal, mat(sx*w/4, y, .11, 0, 0, 0, w/2 - 1.2, .02, .02)); }
    c.geo(U1, "#3a3836", "", S.concrete, mat(0, .03, -d/2, 0, 0, 0, w - .8, .06, d - .6)); c.metalRoof(w + .4, d, h + .1, h - .5, "#7a7a72");
    c.geo(U1, "#1f2a36", "s", S.paint, mat(0, h - .7, .26, 0, 0, 0, w*.7, 1.2, .1)); c.sign("halcyon", 0, h - .7, .32, w*.66, 1.05);
    // the floor: painted bay lines, old oil stains, a drain grate, the inside face of the walls painted pale to waist height
    for (const x of [-w/2 + .9, -.9, .9, w/2 - .9]) box("#d8b830", "s", S.paint, x, .065, -d/2 + .6, .12, .006, d - 2.6);
    for (const [x, z, r] of [[-4.6, -6.4, 1.1], [-4.1, -8.6, .7], [3.6, -5.2, .8], [5.2, -7.4, .5], [-6.2, -4.2, .45]]) c.geo(gCyl(r, r, .004, 18), "#1a1a1a", "s", S.paint, mat(x, .064, z, 0, 0, 0, 1, 1, .7 + (x % 1)*.2));
    box("#4a4c4a", "m", S.metal, 0, .066, -7, .5, .01, 5); for (let z = -9.3; z < -4.7; z += .18) box("#1e1e1e", "", S.metal, 0, .07, z, .42, .006, .05);
    box("#c9c6b8", "", S.paint, 0, .6, -d + .42, w - 1, 1.2, .02); for (const sx of [-1, 1]) box("#c9c6b8", "", S.paint, sx*(w/2 - .42), .6, -d/2, .02, 1.2, d - 1);
    // bay 1: the two-post lift, its arms swung out, the control box, a creeper and a trolley jack on the floor
    for (const sx of [-1, 1]){ box("#c8352a", "s", S.paint, -w/4 + sx*1.6, 1.6, -8, .32, 3.2, .32); box("#3a3a3a", "m", S.metal, -w/4 + sx*1.6, .9, -6.8, .14, .08, 2.2); box("#3a3a3a", "m", S.metal, -w/4 + sx*1.6, .9, -9.2, .14, .08, 2.2, sx*.5);
      box("#5a5a58", "m", S.metal, -w/4 + sx*1.6, .03, -8, .7, .06, .7); c.coll(-w/4 + sx*1.6 - .2, -8.2, -w/4 + sx*1.6 + .2, -7.8); }
    box("#c8352a", "s", S.paint, -w/4, 3.25, -8, 3.5, .14, .2); box("#2a2a2c", "s", S.plastic, -w/4 - 1.95, 1.3, -8.25, .3, .4, .18); c.lampG(U1, mat(-w/4 - 1.95, 1.38, -8.15, 0, 0, 0, .06, .06, .02), "#7aff8a");
    box("#2a2a2c", "s", S.plastic, -w/4 + .6, .12, -5.2, .5, .06, 1.2, .3); for (const dz of [-.45, .45]) for (const dx of [-.2, .2]) c.geo(gCyl(.05, .05, .04, 8), "#111", "", S.rubber, mat(-w/4 + .6 + dx, .05, -5.2 + dz, .3, 0, Math.PI/2));
    box("#c8352a", "s", S.paint, -w/4 - 2.6, .16, -4.6, .5, .18, 1.0); box("#3a3a3a", "m", S.metal, -w/4 - 2.6, .55, -3.8, .05, .8, .05, 0, .6); c.geo(gCyl(.12, .12, .06, 12), "#3a3a3a", "m", S.metal, mat(-w/4 - 2.6, .28, -5.05));
    // the left wall: steel racking full of boxed parts, the air compressor, a hose reel
    for (const z0 of [-13.8, -11.6]){ for (const sx of [-1, 1]) for (const sz of [-1, 1]) box("#2f5a8a", "s", S.paint, -w/2 + .5 + sx*.38, 1.2, z0 + sz*.95, .05, 2.4, .05);
      for (let r = 0; r < 4; r++){ const y = .2 + r*.62; box("#b8b6ae", "m", S.metal, -w/2 + .5, y, z0, .82, .03, 1.96);
        for (let n = 0; n < 4; n++){ const tall = .22 + ((n + r) % 3)*.08; box(["#c9a86a", "#b08a50", "#2a5a9a", "#c8352a", "#d8d2c0"][(n*2 + r) % 5], "s", S.paint, -w/2 + .5, y + tall/2 + .015, z0 - .7 + n*.46, .6, tall, .4); } } }
    c.coll(-w/2 + .4, -14.8, -w/2 + .95, -10.6);
    c.geo(gCyl(.32, .32, 1.3, 16), "#c8352a", "s", S.paint, mat(-w/2 + .9, .45, -9.4, 0, Math.PI/2)); box("#2a2a2c", "m", S.metal, -w/2 + .9, .95, -9.4, .35, .3, .5); c.geo(gCyl(.12, .12, .12, 12), "#c8c8c8", "m", S.metal, mat(-w/2 + .9, 1.16, -9.1)); c.coll(-w/2 + .4, -10.1, -w/2 + 1.25, -8.7);
    c.geo(gCyl(.32, .32, .14, 18), "#e0b020", "s", S.paint, mat(-w/2 + .36, 2.2, -7.2, 0, 0, Math.PI/2)); c.geo(gK("TorusGeometry", .26, .04, 6, 18), "#1c1c1c", "", S.rubber, mat(-w/2 + .44, 2.2, -7.2, Math.PI/2));
    // the back wall: the old bench under a pegboard of spanners, the extinguisher, a calendar
    box("#4a4a48", "s", S.metal, -w/2 + 2.7, .5, -d + 1.0, 3.2, 1.0, .7); box("#6a4a30", "", S.wood, -w/2 + 2.7, 1.03, -d + 1.0, 3.3, .06, .78); box("#3a3a3c", "m", S.metal, -w/2 + 1.7, 1.14, -d + .8, .2, .16, .14);
    box("#b5a888", "", S.boards, -w/2 + 2.7, 2.0, -d + .43, 3.2, 1.4, .03); c.coll(-w/2 + 1.0, -d + .4, -w/2 + 4.4, -d + 1.45);
    for (let n = 0; n < 11; n++){ const x = -w/2 + 1.3 + n*.28, L = .16 + (n % 4)*.05; box(n % 3 ? "#9aa0a2" : "#c8352a", "m", S.metal, x, 2.25 - L/2, -d + .46, .04, L, .015); if (n % 2) box("#9aa0a2", "m", S.metal, x + .1, 1.65, -d + .46, .1, .1, .015, 0, 0, .7); }
    for (let n = 0; n < 5; n++) c.geo(gCyl(.035, .035, .3 - n*.03, 8), ["#c8352a", "#e0b020", "#2a5a9a", "#2a2a2c", "#3a9a4a"][n], "s", S.plastic, mat(-w/2 + 3.2 + n*.1, 1.55, -d + .48));
    c.geo(gCyl(.08, .08, .5, 12), "#c8352a", "s", S.paint, mat(-.9, 1.1, -d + .5)); box("#f2f0ea", "", S.paint, 1.2, 2.2, -d + .43, .5, .7, .01); box("#c8352a", "", S.paint, 1.2, 2.47, -d + .44, .5, .14, .01);
    // bay 2: the drums and an engine hoist with a block hanging off it
    for (let k = 0; k < 3; k++) c.geo(gCyl(.29, .29, .88, 14), ["#2a4a7a", "#7a2a2a", "#3a5a3a"][k], "s", S.paint, mat(1.8 + (k % 2)*.7, .44, -d + 1.0 + Math.floor(k/2)*.7));
    c.coll(1.4, -d + .5, 2.9, -d + 2.1);
    box("#2a5a9a", "s", S.paint, 3.6, .1, -4.6, .12, .12, 2.0); box("#2a5a9a", "s", S.paint, 3.6, 1.1, -5.4, .14, 2.0, .14); box("#2a5a9a", "s", S.paint, 3.6, 2.1, -4.7, .14, .14, 1.6, 0, -.25);
    box("#3a3a3a", "m", S.metal, 3.6, 1.6, -4.0, .02, 1.0, .02); box("#5a5c5c", "m", S.metal, 3.6, .9, -4.0, .6, .5, .5); c.geo(gCyl(.16, .16, .1, 12), "#3a3a3a", "m", S.metal, mat(3.9, .9, -4.0, 0, 0, Math.PI/2)); c.coll(3.2, -6.0, 4.0, -3.6);
    for (let k = 0; k < 4; k++) c.geo(gK("TorusGeometry", .32, .12, 8, 16), "#1c1c1c", "", S.rubber, mat(w/2 - 1.4, .12 + k*.24, -2.4, 0, Math.PI/2)); c.coll(w/2 - 1.9, -2.9, w/2 - .9, -1.9);
    // the right wall: the long workbench, a vice, the red roll cabinet, pegboard and a shop lamp
    box("#4a4a48", "s", S.metal, w/2 - .75, .48, -7.6, .8, .96, 3.6); box("#7a5a3a", "", S.wood, w/2 - .78, .99, -7.6, .9, .07, 3.7); box("#3a3a3c", "m", S.metal, w/2 - 1.05, 1.12, -6.2, .22, .2, .16); box("#9aa0a2", "m", S.metal, w/2 - 1.2, 1.15, -6.2, .2, .03, .03);
    box("#2a2a2c", "s", S.plastic, w/2 - .7, 1.15, -8.4, .3, .22, .5); c.lampG(U1, mat(w/2 - .86, 1.16, -8.4, 0, 0, 0, .01, .1, .3), "#ffb070");
    box("#b5a888", "", S.boards, w/2 - .43, 1.85, -7.6, .03, 1.4, 3.4); for (let n = 0; n < 12; n++){ const z = -9.0 + n*.26, L = .14 + (n % 3)*.07; box(n % 4 ? "#9aa0a2" : "#e0b020", "m", S.metal, w/2 - .46, 2.1 - L/2, z, .015, L, .04); }
    box("#c8352a", "s", S.paint, w/2 - .8, .55, -10.4, .75, 1.1, .9); for (let r = 0; r < 6; r++) box("#9aa0a2", "m", S.metal, w/2 - 1.18, .2 + r*.16, -10.4, .01, .03, .5); box("#c8352a", "s", S.paint, w/2 - .8, 1.25, -10.4, .7, .3, .85);
    c.coll(w/2 - 1.25, -10.9, w/2 - .4, -5.8);
    c.lampG(U1, mat(w/2 - .9, 2.7, -7.6, 0, 0, 0, .14, .04, 1.4), "#fff4e0"); T.lamps.push({ x: c.pt(w/2 - 1.2, 2.4, -7.6), col: "#fff0d8", r: 6 });
    // the office in the back right corner: a waist wall with glass above, the desk, a CRT, the filing cabinet, the till drawer
    { const x0 = 4.2, x1 = w/2 - .4, z0 = -d + .4, z1 = -10.8, DX = 5.0, DW = .95;
      const gA = DX - DW/2, gB = DX + DW/2;
      for (const [a, b] of [[x0, gA], [gB, x1]]){ box("#d8d4c6", "", S.plaster, (a + b)/2, .55, z1, b - a, 1.1, .12); box("#cfe0e6", "g", S.plastic, (a + b)/2, 1.8, z1, b - a, 1.4, .03); c.coll(a, z1 - .1, b, z1 + .1); }
      box("#d8d4c6", "", S.plaster, x0, .55, (z0 + z1)/2, .12, 1.1, z1 - z0); box("#cfe0e6", "g", S.plastic, x0, 1.8, (z0 + z1)/2, .03, 1.4, z1 - z0); c.coll(x0 - .1, z0, x0 + .1, z1);
      box("#8a8c86", "m", S.metal, (x0 + x1)/2, 2.55, z1, x1 - x0, .1, .14); box("#8a8c86", "m", S.metal, x0, 2.55, (z0 + z1)/2, .14, .1, z1 - z0); box("#d8d4c6", "", S.plaster, (x0 + x1)/2, 2.6, (z0 + z1)/2, x1 - x0, .06, z1 - z0);
      for (const x of [gA, gB]) box("#6a6c68", "m", S.metal, x, 1.25, z1, .08, 2.5, .14); box("#5a4a3a", "", S.wood, gA + .05, 1.05, z1 - DW/2, .04, 2.1, DW - .05);
      box("#8a6a48", "", S.wood, 7.4, .76, -12.6, .8, .05, 1.8); for (const dz of [-.8, .8]) box("#5a4a3a", "", S.wood, 7.4, .38, -12.6 + dz, .7, .76, .05); c.coll(6.9, -13.6, 7.9, -11.7);
      box("#d8d2bc", "s", S.plastic, 7.55, 1.0, -12.3, .38, .34, .4); box("#2a3a34", "g", S.plastic, 7.35, 1.0, -12.3, .01, .26, .32); c.lampG(U1, mat(7.34, 1.0, -12.3, 0, 0, 0, .004, .22, .28), "#8ad0a0");
      box("#3a3a3c", "s", S.plastic, 6.9, .5, -13.4, .5, .08, .5); box("#3a3a3c", "s", S.plastic, 6.65, .8, -13.4, .06, .6, .45); c.geo(gCyl(.04, .04, .4, 8), "#5a5a5a", "m", S.metal, mat(6.9, .25, -13.4));
      box("#7a8278", "m", S.metal, 5.0, .7, -d + .75, .55, 1.4, .6); for (let r = 0; r < 3; r++) box("#9aa0a2", "m", S.metal, 5.0, .35 + r*.45, -d + 1.06, .2, .03, .02);
      for (let n = 0; n < 6; n++) box(["#f2f0ea", "#c9c2b0", "#e0c890"][n % 3], "", S.paint, 7.5 - n*.08, .81 + n*.012, -13.2 + (n % 2)*.05, .21, .012, .3);
      c.lampG(U1, mat((x0 + x1)/2, 2.54, (z0 + z1)/2, 0, 0, 0, 1.2, .04, .2), "#f4f8ff"); T.lamps.push({ x: c.pt(6.6, 2.2, -12.6), col: "#eef6ff", r: 5 }); c.coll(4.6, -d + .4, 5.4, -d + 1.1); }
    for (let x = -w/2 + 2; x < w/2 - 1; x += 3) c.lampG(U1, mat(x, h - .25, -d/2, 0, 0, 0, 1.2, .05, .14), "#f4f8ff");
    T.lamps.push({ x: c.pt(0, 3.5, -4), col: "#eef4ff", r: 10 }); T.lamps.push({ x: c.pt(-w/4, 3.2, -10), col: "#eef4ff", r: 9 });
    // out front: traffic cones in a row and the A-board with today's offer
    for (let k = 0; k < 3; k++){ const x = 5.2 + k*1.1; c.geo(gK("ConeGeometry", .17, .62, 12), "#e8602a", "s", S.plastic, mat(x, .36, 1.6)); c.geo(gCyl(.1, .12, .09, 12), "#f2f0ea", "s", S.paint, mat(x, .42, 1.6)); c.geo(U1, "#e8602a", "s", S.plastic, mat(x, .025, 1.6, 0, 0, 0, .4, .05, .4)); }
    for (const s of [-1, 1]) c.geo(U1, "#2a2622", "", S.wood, mat(1.9, .5, 1.6 + s*.13, 0, -s*.24, 0, .6, 1.0, .03)); c.geo(U1, "#e8e0cc", "", S.paint, mat(1.9, .52, 1.6 + .15, 0, -.24, 0, .46, .6, .005)); c.coll(1.55, 1.35, 2.25, 1.85); c.coll(4.9, 1.3, 7.7, 1.9);
    // the people: a mechanic at the bench, the manager in the office
    const mk = c.pt(w/2 - 1.6, 0, -7.4), mf = c.pt(w/2 - .7, 0, -7.4); T.staff.push({ kind: "worker", x: mk.x, z: mk.z, ry: Math.atan2(mf.x - mk.x, mf.z - mk.z), act: "idle", talk: true, role: "mechanic" });
    const ok = c.pt(6.75, 0, -12.6), of = c.pt(7.5, 0, -12.6); T.staff.push({ kind: "halcyonB", x: ok.x, z: ok.z, ry: Math.atan2(of.x - ok.x, of.z - ok.z), act: "read", talk: true, role: "office" });
    T.poi.garage = { x: 190, z: -101 }; const gin = c.pt(3, 0, -9); T.poi.garageIn = { x: gin.x, z: gin.z }; T.garage = { x: c.pt(-w/4, 0, -6).x, z: c.pt(-w/4, 0, -6).z, ry: -Math.PI/2 }; }
};
PLACE.bath = () => {
  // the bathhouse on the lane: a big gabled roof, a tall chimney, the indigo noren. Walk in: shoe lockers, the attendant's counter,
  // the men's changing room, then the tiled bath hall with its wash stations and the mountain painted over the big tub
  { const c = new Ctx(-72.5, -103, -Math.PI/2, 0), w = 14, d = 14, h0 = 3.4, DA = -1.1, DB = 1.1; reserve(-72.5, -110, -58, -96);
    body(c, w, d, h0, 2.8, { lower: "#4b3627", upper: "#e4d9c3", door: [DA, DB, 2.45] }); const bi = SHOPS.findIndex(s => s[4] === "bath");
    c.geo(U1, "#2b241e", "", S.wood, mat(0, h0 + .9, .3, 0, 0, 0, 5.2, 1.1, .1)); c.sign("shop" + bi, 0, h0 + .9, .36, 5, 1.25);
    c.noren(0, 2.35, .4, 2.2, "noren0"); c.pentRoof(w, h0 + .2, 1.2, "#2f3a48");
    c.tileRoof(w, d, h0 + 2.8, { p: .55, oh: 1.0, os: .6, col: "#2f3a48" });
    const ch = c.sub(mat(w/2 - 2, 0, -d + 1.5)); ch.geo(gCyl(.55, .8, 19, 14), "#8a5a44", "", S.stonewall, mat(0, 9.5, 0)); ch.geo(gCyl(.6, .6, .3, 14), "#5a3a2c", "", S.stonewall, mat(0, 19.1, 0));
    for (let k = 1; k < 4; k++) ch.geo(gCyl(.82 - k*.06, .82 - k*.06, .12, 14, true), "#3a3a3a", "m", S.metal, mat(0, k*4.5, 0));
    const box = (col, fin, surf, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => c.geo(U1, col, fin, surf, mat(x, y, z, ry, rx, rz, sx, sy, sz));
    const X0 = -w/2 + .2, X1 = w/2 - .2, ZB = -d + .2, ZP = -3.0, ZG = -8.2, H = h0 - .05;
    c.coll(-w/2, -d, w/2, ZB); c.coll(-w/2, -d, X0, 0); c.coll(X1, -d, w/2, 0); c.coll(-w/2, -.2, DA, .1); c.coll(DB, -.2, w/2, .1);
    // the glass doors slid open, the lit glass over them, the ceiling
    for (const sx of [-1, 1]){ box("#ffe2b0", "g", S.plastic, sx*(DB + .5), 1.2, -.24, 1.0, 2.3, .03); box("#5a4030", "", S.wood, sx*(DB + .5), 1.2, -.27, 1.04, 2.36, .02); }
    box("#e9e2d2", "", S.plaster, 0, H, -d/2, w - .4, .04, d - .4);
    // the lobby: a stone floor at the door, the raised wooden step, shoe lockers both sides, the milk fridge, a bench
    box("#8a8a84", "", S.paving, 0, .04, -.9, w - .4, .08, 1.4); box("#7a5a3a", "", S.boards, 0, .1, (ZP - 1.6)/2, w - .4, .2, -ZP - 1.6); box("#5a4030", "", S.wood, 0, .1, -1.6, w - .4, .2, .08);
    box("#efe6d4", "", S.plaster, 0, H/2, -.24, w - .4, H, .02);
    for (const [a, b] of [[X0 + .1, DA - .4], [DB + .4, X1 - .1]]){ box("#8a6a48", "", S.wood, (a + b)/2, .8, -.5, b - a, 1.5, .5);
      for (let x = a + .22; x < b - .1; x += .36) for (let r = 0; r < 4; r++){ box("#9a7a52", "", S.wood, x, .3 + r*.34, -.24, .32, .3, .02); box("#e8dcc0", "", S.paint, x, .38 + r*.34, -.225, .12, .06, .01); } c.coll(a, -.8, b, -.2); }
    box("#e4e8ea", "s", S.enamel, X1 - .45, .95, -2.2, .7, 1.9, .6); box("#cfe0e6", "g", S.plastic, X1 - .79, 1.05, -2.2, .01, 1.5, .5); c.lampG(U1, mat(X1 - .78, 1.1, -2.2, 0, 0, 0, .005, 1.4, .46), "#eaf4ff");
    for (let r = 0; r < 3; r++) for (let n = 0; n < 4; n++) c.geo(gCyl(.035, .04, .16, 8), ["#f6f4ee", "#e8c890", "#d8a8b0"][r], "s", S.plastic, mat(X1 - .55, .55 + r*.45, -2.38 + n*.12));
    c.coll(X1 - .8, -2.5, X1, -1.9);
    box("#7a5a3a", "", S.wood, -5.7, .42, -2.4, 1.8, .08, .45); for (const dx of [-.75, .75]) box("#5a4030", "", S.wood, -5.7 + dx, .2, -2.4, .08, .4, .4); c.coll(-6.6, -2.65, -4.8, -2.15);
    // the attendant's counter, raised, facing the door, with the ticket box and a little lamp
    box("#6a4a30", "", S.wood, .9, .7, -2.3, 2.2, 1.2, .5); box("#8a6a48", "", S.wood, .9, 1.33, -2.25, 2.4, .06, .7); box("#3a3a3c", "s", S.plastic, .4, 1.45, -2.15, .3, .18, .22); c.lampG(gCyl(.07, .1, .12, 8), mat(1.6, 1.5, -2.2), "#ffd6a0");
    box("#f2ead8", "", S.paint, .9, 2.25, ZP + .03, 1.6, .5, .01); c.coll(-.25, -2.6, 2.05, -2.0);
    // the partition: the men's way in under indigo, the women's under red, which stays closed
    const MA = -4.4, MB = -2.9, FA = 3.2, FB = 4.7;
    for (const [a, b] of [[X0, MA], [MB, FA], [FB, X1]]){ box("#efe6d4", "", S.plaster, (a + b)/2, H/2, ZP, b - a, H, .16); c.coll(a, ZP - .1, b, ZP + .1); }
    for (const [a, b] of [[MA, MB], [FA, FB]]){ box("#efe6d4", "", S.plaster, (a + b)/2, (H + 2.3)/2, ZP, b - a, H - 2.3, .16); for (const x of [a, b]) box("#5a4030", "", S.wood, x, 1.15, ZP, .08, 2.3, .2); }
    c.noren((MA + MB)/2, 2.2, ZP + .12, MB - MA - .1, "noren0"); c.noren((FA + FB)/2, 2.2, ZP + .12, FB - FA - .1, "noren1");
    box("#efe6d4", "", S.plaster, (FA + FB)/2, 1.15, ZP - .5, FB - FA + .2, 2.3, .1); c.coll(FA, ZP - .6, FB, ZP);
    box("#efe6d4", "", S.plaster, 0, H/2, (ZP + ZB)/2, .16, H, ZB - ZP); c.coll(-.1, ZB, w/2, ZP);
    // the men's changing room: tatami-brown floor, wooden lockers, wicker baskets, a bench, the scale, a standing fan, mirrors and basins
    box("#b89a68", "", S.boards, (X0 - .1)/2, .06, (ZP + ZG)/2, -X0 - .1, .12, ZP - ZG);
    for (let z = ZP - .5; z > ZG + .4; z -= .8){ box("#8a6a48", "", S.wood, X0 + .35, 1.1, z, .6, 2.1, .76);
      for (let r = 0; r < 3; r++){ box("#9a7a52", "", S.wood, X0 + .66, .45 + r*.62, z, .02, .56, .7); box("#d8c8a0", "", S.paint, X0 + .675, .6 + r*.62, z + .22, .01, .1, .14); c.geo(gCyl(.02, .02, .03, 6), "#c8b060", "m", S.metal, mat(X0 + .68, .45 + r*.62, z - .2, 0, 0, Math.PI/2)); } }
    c.coll(X0, ZG + .2, X0 + .7, ZP - .1);
    for (let n = 0; n < 5; n++){ const z = ZP - .7 - n*.95; box("#7a5a3a", "", S.wood, -.55, .55, z, .7, .05, .8); c.geo(gCyl(.3, .24, .26, 14, true), "#c8a868", "", S.knit, mat(-.55, .72, z)); if (n % 2) box(["#e8e8f0", "#3a5a8a"][n % 2 ? 1 : 0], "", S.cloth, -.55, .64, z, .4, .06, .5); }
    box("#7a5a3a", "", S.wood, -.55, 1.45, (ZP + ZG)/2, .7, .05, ZP - ZG - .4); c.coll(-.95, ZG + .3, -.1, ZP - .2);
    box("#7a5a3a", "", S.wood, -5.3, .42, -5.6, .45, .08, 2.6); for (const dz of [-1.1, 1.1]) box("#5a4030", "", S.wood, -5.3, .2, -5.6 + dz, .4, .4, .08); c.coll(-5.55, -6.9, -5.05, -4.3);
    box("#dcdcd6", "s", S.enamel, -2.0, .05, -7.4, .5, .1, .5); box("#dcdcd6", "s", S.enamel, -2.0, .55, -7.65, .3, 1.0, .1); c.geo(gCyl(.16, .16, .04, 16), "#f2f2ea", "s", S.plastic, mat(-2.0, 1.1, -7.62, 0, Math.PI/2));
    c.geo(gCyl(.03, .03, 1.3, 8), "#c8c8c8", "m", S.metal, mat(-1.6, .65, -3.6)); c.geo(gCyl(.25, .25, .1, 16), "#7ac0c8", "s", S.plastic, mat(-1.6, 1.35, -3.55, 0, Math.PI/2));
    for (let n = 0; n < 2; n++){ const x = -5.6 + n*1.5; box("#e9e6de", "s", S.enamel, x, .85, ZP - .3, 1.2, .08, .42); box("#9ab0b8", "g", S.plastic, x, 1.7, ZP - .1, 1.0, .9, .02); c.lampG(U1, mat(x, 2.25, ZP - .12, 0, 0, 0, .9, .04, .04), "#fff4e0"); }
    // the glass wall to the bath hall with its sliding door, the steam-fogged panes
    const GA = -4.6, GB = -3.2;
    for (const [a, b] of [[X0, GA], [GB, -.1]]){ box("#d8e8ee", "g", S.plastic, (a + b)/2, 1.25, ZG, b - a, 2.3, .04); box("#6a6c68", "m", S.metal, (a + b)/2, 2.45, ZG, b - a, .1, .1); box("#6a6c68", "m", S.metal, (a + b)/2, .06, ZG, b - a, .12, .1);
      for (let x = a + .9; x < b - .2; x += .9) box("#6a6c68", "m", S.metal, x, 1.25, ZG, .05, 2.4, .06); c.coll(a, ZG - .08, b, ZG + .08); }
    box("#efe6d4", "", S.plaster, (X0 - .1)/2, (H + 2.5)/2, ZG, -X0 - .1, H - 2.5, .14); box("#d8e8ee", "g", S.plastic, GA - .6, 1.25, ZG + .06, 1.3, 2.3, .03);
    // the bath hall: pale blue tiles on floor and walls, wash stations down the side, the big tub and the hot one at the back
    box("#bcd4d8", "s", S.tiles, (X0 - .1)/2, .04, (ZG + ZB)/2, -X0 - .1, .08, ZG - ZB); box("#cfe2e6", "", S.tiles, X0 + .02, H/2, (ZG + ZB)/2, .02, H, ZG - ZB);
    box("#cfe2e6", "", S.tiles, -.12, H/2, (ZG + ZB)/2, .02, H, ZG - ZB); box("#9fb8c0", "s", S.tiles, (X0 - .1)/2, .05, (ZG + ZB)/2 + .2, .3, .02, ZG - ZB - 1);
    for (let n = 0; n < 4; n++){ const z = ZG - .9 - n*1.0;
      box("#e9e6de", "s", S.enamel, X0 + .2, .7, z, .3, .06, .8); box("#c8ccce", "g", S.plastic, X0 + .05, 1.4, z, .02, .7, .55); c.lampG(U1, mat(X0 + .06, 1.82, z, 0, 0, 0, .02, .03, .5), "#fff4e0");
      for (const dz of [-.18, .18]) c.geo(gCyl(.04, .04, .1, 8), dz < 0 ? "#c84a3a" : "#3a6ab0", "m", S.metal, mat(X0 + .2, .82, z + dz)); c.geo(gCyl(.015, .015, .5, 6), "#c8c8c8", "m", S.metal, mat(X0 + .08, 1.15, z + .3));
      c.geo(gCyl(.16, .14, .24, 12), "#f0d020", "s", S.plastic, mat(X0 + .75, .2, z + .2)); c.geo(gCyl(.15, .17, .26, 12), "#e8e4da", "s", S.plastic, mat(X0 + .8, .15, z - .2)); }
    c.coll(X0, ZG - 4.4, X0 + .5, ZG - .4);
    const TZ0 = ZB, TZ1 = ZB + 2.4, TX0 = X0 + .6, TX1 = -.2, TM = -2.6;
    box("#a8c4ca", "s", S.tiles, (TX0 + TX1)/2, .32, TZ1 - .1, TX1 - TX0, .64, .2); box("#a8c4ca", "s", S.tiles, TM, .32, (TZ0 + TZ1)/2, .2, .64, TZ1 - TZ0); box("#a8c4ca", "s", S.tiles, TX0 - .1, .32, (TZ0 + TZ1)/2, .2, .64, TZ1 - TZ0);
    box("#4aa0b8", "g", S.plastic, (TX0 + TM)/2, .5, (TZ0 + TZ1 - .2)/2, TM - TX0 - .2, .02, TZ1 - TZ0 - .3); box("#3a8a6a", "g", S.plastic, (TM + TX1)/2, .5, (TZ0 + TZ1 - .2)/2, TX1 - TM - .2, .02, TZ1 - TZ0 - .3);
    c.geo(gCyl(.08, .08, .3, 10), "#d8b040", "m", S.metal, mat(TM + .4, .8, TZ0 + .3)); c.coll(TX0 - .2, TZ0, TX1, TZ1);
    // the mountain on the back wall: sky, a pale snow-capped peak, sea and a band of pines
    box("#7ab0d8", "", S.paint, (X0 - .1)/2, 2.2, ZB + .03, -X0 - .3, 2.1, .02); box("#a8d0ea", "", S.paint, (X0 - .1)/2, 2.9, ZB + .04, -X0 - .3, .7, .01);
    c.geo(gCyl(0, 1.9, 1.5, 4), "#4a6a9a", "", S.paint, mat(-3.4, 2.05, ZB + .06, Math.PI/4, 0, 0, 1, 1, .02)); c.geo(gCyl(0, .62, .5, 4), "#f4f4f6", "", S.paint, mat(-3.4, 2.55, ZB + .08, Math.PI/4, 0, 0, 1, 1, .02));
    box("#2a6aa0", "", S.paint, (X0 - .1)/2, 1.25, ZB + .07, -X0 - .3, .25, .01); for (let n = 0; n < 9; n++) c.geo(gCyl(0, .16, .4, 5), "#2f5a3a", "", S.paint, mat(X0 + .5 + n*.32, 1.45, ZB + .09, 0, 0, 0, 1, 1, .05));
    // lights: warm in the lobby, soft white in the changing room, steamy white over the baths
    for (const [x, z] of [[-3.5, -1.6], [3.5, -1.6]]) c.lampG(gCyl(.25, .25, .06, 14), mat(x, H - .05, z), "#ffe2b8");
    for (const z of [-4.4, -6.8]) c.lampG(U1, mat(-3.5, H - .05, z, 0, 0, 0, 1.6, .04, .3), "#f6f4ec");
    for (const z of [-9.4, -11.6]) c.lampG(gCyl(.3, .3, .06, 14), mat(-3.5, H - .05, z), "#f2fbff");
    T.lamps.push({ x: c.pt(0, 2.2, 1.2), col: "#ffc890", r: 6 }); T.lamps.push({ x: c.pt(0, 2.6, -1.6), col: "#ffd8a8", r: 7 }); T.lamps.push({ x: c.pt(-3.5, 2.6, -5.6), col: "#fff4e6", r: 6 }); T.lamps.push({ x: c.pt(-3.5, 2.6, -10.6), col: "#eef8ff", r: 7 });
    // the attendant behind the counter, and a regular drying off by the lockers
    const ak = c.pt(.9, 0, -2.76), af = c.pt(.9, 0, -1.5); T.staff.push({ kind: "elder", x: ak.x, z: ak.z, ry: Math.atan2(af.x - ak.x, af.z - ak.z), act: "read", talk: true, role: "bath" });
    const rk = c.pt(-2.4, 0, -4.4), rf = c.pt(-1.6, 0, -3.6); T.staff.push({ kind: "laundry", x: rk.x, z: rk.z, ry: Math.atan2(rf.x - rk.x, rf.z - rk.z), act: "phone", talk: false, role: "bather" });
    T.poi.bath = { x: -76, z: -103 }; const bin = c.pt(-3.6, 0, -1.4); T.poi.bathIn = { x: bin.x, z: bin.z }; T.chimneys.push(c.pt(w/2 - 2, 19.3, -d + 1.5)); }
};
PLACE.home = (o = {}) => {
  // Kagari and Mina's house (a proposal: the bible gives them no home yet). Two storeys on the quiet lane under the wall, a few streets
  // west of Lantern Crossing. In through the gate: the genkan with the shoe shelf and the step up, the living room with the kotatsu and
  // the kitchen behind it (the rice cooker, the low table, a plate left out), Kagari's tatami room open up to the roof, a big roof window over his futon and a glass wall onto the engawa and the side garden,
  // then up the steep stair to Mina's room under the roof: a skylight over the bed, the telescope on the sill, a balcony open to the sky.
  // o.cut: 1 leaves the roofs and ceilings off, 2 the upper storey too (the lab shows the rooms that way)
  const cut = o.cut || 0, up = cut < 2, roofs = cut < 1;
  reserve(-247.5, 70, -232, 86);
  const c = new Ctx(-245, 77, -Math.PI/2, 0), inv = new M4().copy(c.M).invert(), _l = new V3();
  const box = (col, fin, sf, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => c.geo(U1, col, fin, sf, mat(x, y, z, ry, rx, rz, sx, sy, sz));
  const rb = (col, fin, sf, x0, x1, z0, z1, y0, y1) => box(col, fin, sf, (x0 + x1)/2, (y0 + y1)/2, (z0 + z1)/2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0));
  const cyl = (rt, rb2, h, col, fin, sf, x, y, z, rx = 0, rz = 0, n = 12) => c.geo(gCyl(rt, rb2, h, n), col, fin, sf, mat(x, y, z, 0, rx, rz));
  const surf = (x0, z0, x1, z1, fn) => { const r = c.rect(x0, z0, x1, z1); SURF.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], y: (wx, wz) => { _l.set(wx, 0, wz).applyMatrix4(inv); return fn(_l.x, _l.z); } }); };
  const lamp = (x, y, z, col, r) => T.lamps.push({ x: c.pt(x, y, z), col, r });
  const FL = .45, GY = .12, CH = 2.8, UF = 3.0, UH = 5.35, BY = 3.25;
  const PL = "#e2d5bb", POST = "#5e4330", CEIL = "#9a7a58", BRD = "#9a744e", OUTL = "#3d2d21", OUTU = "#d9cfb9", RC = "#3a3e45";
  // a wall run: ax "x" runs along x at depth k, "z" runs along z at x = k. holes: [a, b, bottom, top, fill]; fill "glass", "shoji", "fusuma", "door" or none (open)
  const wall = (ax, k, a0, a1, y0, y1, holes = [], col = PL, sf = S.plaster, t = .12, trim = POST) => {
    const piece = (a, b, ya, yb, cc, s2, tt, fin = "") => { if (b - a < .005 || yb - ya < .005) return; const m = (a + b)/2, ym = (ya + yb)/2;
      if (ax === "x") box(cc, fin, s2, m, ym, k, b - a, yb - ya, tt); else box(cc, fin, s2, k, ym, m, tt, yb - ya, b - a); };
    const cl = (a, b, ya, yb) => { if (b - a < .005 || yb - ya < .005) return; if (ax === "x") c.coll(a, k - t/2, b, k + t/2, ya, yb); else c.coll(k - t/2, a, k + t/2, b, ya, yb); };
    const solid = (a, b, ya, yb) => { piece(a, b, ya, yb, col, sf, t); cl(a, b, ya, yb); };
    const offp = (a, b, ya, yb, cc, off, tt) => { const m = (a + b)/2, ym = (ya + yb)/2; if (ax === "x") box(cc, "", S.wood, m, ym, k + off, b - a, yb - ya, tt); else box(cc, "", S.wood, k + off, ym, m, tt, yb - ya, b - a); };
    let a = a0; for (const [ha, hb, hy0, hy1, fill, flag] of holes.slice().sort((p, q) => p[0] - q[0])){
      solid(a, ha, y0, y1); solid(ha, hb, y0, hy0); if (flag === "ranma" && y1 - hy1 > .3){ piece(ha, hb, hy1, hy1 + .07, col, sf, t); piece(ha, hb, y1 - .05, y1, col, sf, t); } else solid(ha, hb, hy1, y1); a = hb;
      piece(ha - .035, ha + .035, hy0, hy1, trim, S.wood, t + .04); piece(hb - .035, hb + .035, hy0, hy1, trim, S.wood, t + .04); piece(ha - .035, hb + .035, hy1, hy1 + .07, trim, S.wood, t + .05);
      if (hy0 > y0 + .05) piece(ha - .04, hb + .04, hy0 - .04, hy0 + .015, trim, S.wood, t + .1);
      else if (fill !== "door"){ piece(ha, hb, hy0 - .01, hy0 + .012, "#8a6644", S.wood, t + .06); for (const o of [-.025, .025]) offp(ha, hb, hy0 + .011, hy0 + .014, "#3a2a1c", o, .012); } // the shiki: the grooved sill the panels slide in
      if (flag === "ranma" && y1 - hy1 > .3){ // an open lattice transom over the opening, between the rooms
        for (let x = ha + .1; x < hb - .05; x += .11) piece(x - .012, x + .012, hy1 + .07, y1 - .08, "#5e4330", S.wood, .03); piece(ha, hb, y1 - .08, y1 - .05, "#4e3424", S.wood, t + .02); }
      if (!fill) continue; cl(ha, hb, hy0, hy1); const cm = (ha + hb)/2;
      if (fill === "glass"){ piece(ha, hb, hy0, hy1, "#d4e4ea", S.plastic, .02, "g"); piece(cm - .025, cm + .025, hy0, hy1, trim, S.wood, .06); if (hy1 - hy0 > 1.2) piece(ha, hb, hy0 + (hy1 - hy0)*.35, hy0 + (hy1 - hy0)*.35 + .04, trim, S.wood, .05); }
      else if (fill === "door"){ piece(ha, hb, hy0, hy1, "#76583a", S.wood, .05); piece(ha + .12, hb - .12, hy0 + 1.15, hy1 - .2, "#dfe6e6", S.plastic, .06, "g"); piece(hb - .2, hb - .12, hy0 + .9, hy0 + .98, "#b8a060", S.metal, .09, "m"); }
      else { // shoji (paper on a fine lattice) or fusuma (paper panels with dark frames)
        const sh = fill === "shoji", pc = sh ? "#f2ecdc" : "#e3d8bf", n = Math.max(1, Math.round((hb - ha)/.9)), pw = (hb - ha)/n;
        piece(ha, hb, hy0, hy1, pc, S.cloth, .025);
        for (let i = 0; i <= n; i++) piece(ha + i*pw - .025, ha + i*pw + .025, hy0, hy1, sh ? "#c9ae84" : "#2e2620", S.wood, .045);
        if (sh){ for (let x = ha + .3; x < hb - .1; x += .3) piece(x - .01, x + .01, hy0, hy1, "#c9ae84", S.wood, .04); for (let y = hy0 + .35; y < hy1 - .1; y += .3) piece(ha, hb, y - .01, y + .01, "#c9ae84", S.wood, .04); }
        else for (let i = 0; i < n; i++){ const cx = ha + (i + .5)*pw, ym = (hy0 + hy1)/2; // painted panels both sides, round recessed pulls
          for (const sd of [1, -1]){ const ry = ax === "x" ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI/2 : -Math.PI/2), o = sd*.016;
            if (ax === "x") c.sign("homeFusuma", cx, ym, k + o, pw - .06, hy1 - hy0 - .05, ry); else c.sign("homeFusuma", k + o, ym, cx, pw - .06, hy1 - hy0 - .05, ry);
            const px = cx + pw*.36; if (ax === "x") c.geo(gCyl(.03, .03, .006, 12), "#6a5a3a", "m", S.metal, mat(px, hy0 + .9, k + o*1.1, 0, Math.PI/2)); else c.geo(gCyl(.03, .03, .006, 12), "#6a5a3a", "m", S.metal, mat(k + o*1.1, hy0 + .9, px, 0, 0, Math.PI/2)); } } } }
    solid(a, a1, y0, y1); };
  // tatami: mats about 0.9 x 1.8 with dark cloth borders along the long sides, laid to fill the room
  const tatami = (x0, x1, z0, z1, y) => { const W = x1 - x0, D = z0 - z1, nx = Math.max(1, Math.round(W/.9)), mw = W/nx, nz = Math.floor(D/1.8 + .05), rest = D - nz*1.8; let k = 0;
    const one = (a, b, za, zb, along) => { rb(k++ % 2 ? "#c3b47a" : "#bcad72", "", S.knit, a + .008, b - .008, za - .008, zb + .008, y - .06, y);
      if (along) for (const e of [a + .03, b - .03]) rb("#2f3529", "", S.cloth, e - .022, e + .022, za - .01, zb + .01, y - .05, y + .004);
      else for (const e of [za - .03, zb + .03]) rb("#2f3529", "", S.cloth, a + .01, b - .01, e + .022, e - .022, y - .05, y + .004); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) one(x0 + i*mw, x0 + (i + 1)*mw, z0 - j*1.8, z0 - (j + 1)*1.8, true);
    if (rest > .25){ const nr = Math.max(1, Math.round(W/1.8)), rw = W/nr; for (let i = 0; i < nr; i++) one(x0 + i*rw, x0 + (i + 1)*rw, z1 + rest, z1, false); } };
  const boards = (x0, x1, z0, z1, y, col = BRD) => { rb(col, "", S.boards, x0, x1, z0, z1, y - .05, y); for (let x = x0 + .3; x < x1 - .05; x += .3) rb(shade(col, .82), "", S.boards, x - .006, x + .006, z0, z1, y - .04, y + .002); };
  // a sloped run of tile rolls in a frame whose +z runs down the slope: width w across, horizontal run L, top at yTop, foot at yLow;
  // hole [x0, x1, s0, s1] leaves a gap for a skylight; under: the colour of the boards seen from below
  const slope = (cc, w, L, yTop, yLow, col, hole, under = "#2c2a28") => { const p = Math.atan2(yTop - yLow, L), yAt = s => yTop - (yTop - yLow)*s/L, ax = p + Math.PI/2;
    const plank = (x0, x1, s0, s1) => { if (x1 - x0 < .01 || s1 - s0 < .01) return; const sm = (s0 + s1)/2; cc.geo(U1, under, "", S.wood, mat((x0 + x1)/2, yAt(sm) - .05, sm, 0, p, 0, x1 - x0, .08, (s1 - s0)/Math.cos(p))); };
    const rolls = (s0, s1, x0, x1) => { const n = Math.max(1, Math.round((x1 - x0)/.29)), st = (x1 - x0)/n, sm = (s0 + s1)/2, len = (s1 - s0)/Math.cos(p);
      for (let i = 0; i < n; i++) cc.geo(gCyl(.12, .12, len, 6, true), col, "s", S.tiles, mat(x0 + (i + .5)*st, yAt(sm) + .02, sm, 0, ax, 0, 1, 1, .62)); };
    if (hole){ const [h0, h1, s0, s1] = hole; plank(-w/2, h0, 0, L); plank(h1, w/2, 0, L); plank(h0, h1, 0, s0); plank(h0, h1, s1, L);
      rolls(0, L, -w/2, h0); rolls(0, L, h1, w/2); rolls(0, s0, h0, h1); rolls(s1, L, h0, h1);
      const sm = (s0 + s1)/2; cc.geo(U1, "#cfe0e6", "g", S.plastic, mat((h0 + h1)/2, yAt(sm) + .06, sm, 0, p, 0, h1 - h0, .02, (s1 - s0)/Math.cos(p)));
      for (const x of [h0, h1]) cc.geo(U1, "#4a4c4e", "m", S.metal, mat(x, yAt(sm) + .06, sm, 0, p, 0, .06, .14, (s1 - s0)/Math.cos(p) + .06));
      for (const s of [s0, s1]) cc.geo(U1, "#4a4c4e", "m", S.metal, mat((h0 + h1)/2, yAt(s) + .06, s, 0, p, 0, h1 - h0 + .06, .14, .06)); }
    else { plank(-w/2, w/2, 0, L); rolls(0, L, -w/2, w/2); }
    const n = Math.round(w/.29), st = w/n; for (let i = 0; i < n; i++) cc.geo(gCyl(.125, .125, .07, 8), shade(col, .9), "s", S.tiles, mat(-w/2 + (i + .5)*st, yLow + .03, L, 0, ax, 0, 1, 1, .62));
    cc.geo(U1, WOOD[0], "", S.wood, mat(0, yLow - .1, L - .03, 0, p, 0, w, .14, .1)); cc.geo(gCyl(.06, .06, w, 8, true), "#6d6a62", "m", S.metal, mat(0, yLow - .17, L + .06, 0, 0, Math.PI/2)); return yAt; };

  /* ---- the base and the floors: a concrete skirt outside, the raised floor inside, the genkan's floor lower ---- */
  rb("#8f8a80", "", S.concrete, -5, 2.6, 0, -9, 0, FL - .05); rb("#8f8a80", "", S.concrete, 2.6, 5, -1.6, -9, 0, FL - .05); rb("#5f5c57", "", S.paving, 2.6, 5, 0, -1.6, 0, GY);
  for (let x = -4.5; x < 4.6; x += 1.8) rb("#2a2826", "", S.metal, x - .12, x + .12, .01, -.02, .12, .22); // vents in the skirt
  tatami(-3.95, -.6, -.12, -4.1, FL);   // Kagari's room
  tatami(-.6, 2.6, -.12, -5.0, FL);     // the living room
  boards(-4.88, -3.95, -.12, -4.1, FL, "#a8845a"); // the engawa
  boards(-4.88, 2.6, -5.0, -8.88, FL, "#8e6a46"); // the kitchen
  boards(2.6, 4.88, -1.6, -6.6, FL);   // the hall and the passage by the stair
  rb("#4e3424", "", S.wood, 2.6, 4.88, -1.54, -1.66, GY, FL + .005);    // agari-kamachi: the edge of the step up from the genkan
  rb("#8a857c", "", S.stonewall, 3.3, 4.3, -1.18, -1.52, GY, .3);      // the stone you take your shoes off on
  surf(2.55, .3, 4.9, -1.58, () => GY); surf(3.3, -1.18, 4.3, -1.55, () => .3);
  surf(-4.9, -.1, 2.62, -1.6, () => FL); surf(-4.9, -1.55, 4.9, -8.9, () => FL);
  // the stair: twelve steep steps up the right wall, from the hall to the top floor
  const SX0 = 3.79, SX1 = 4.86, SZ0 = -3.3, SZ1 = -6.6, NS = 12, rise = (UF - FL)/NS, run = (SZ0 - SZ1)/NS;
  { for (let i = 0; i < NS; i++){ const z = SZ0 - i*run; rb("#7a5638", "", S.wood, SX0, SX1, z, z - run - .02, FL, FL + (i + 1)*rise); rb("#8a6442", "", S.wood, SX0, SX1, z + .015, z - run + .02, FL + (i + 1)*rise - .03, FL + (i + 1)*rise + .01); }
    surf(SX0, SZ0, SX1, SZ1, (x, z) => FL + (UF - FL)*clamp((SZ0 - z)/(SZ0 - SZ1), 0, 1));
    const hl = Math.hypot(SZ0 - SZ1, UF - FL); c.geo(gCyl(.025, .025, hl, 8), "#6a4a30", "", S.wood, mat(4.8, (FL + UF)/2 + .85, (SZ0 + SZ1)/2, 0, Math.PI/2 - Math.atan2(UF - FL, SZ0 - SZ1), 0)); }

  /* ---- the outside walls: boards below, plaster above, the floor band between ---- */
  const T2 = .15;
  wall("x", -.075, -5, 5, 0, CH + .15, [[-4.6, -4.05, FL + .9, FL + 1.75, "glass"], [-3.5, -1.2, FL + .8, FL + 1.85, "glass"], [-.2, 2.2, FL + .7, FL + 1.85, "glass"], [3.1, 4.5, GY, 2.32]], OUTL, S.boards, T2);
  wall("x", -8.925, -5, 5, 0, CH + .15, [[-3.7, -2.2, FL + 1.0, FL + 1.85, "glass"], [.6, 1.6, FL + 1.0, FL + 1.8, "glass"]], OUTL, S.boards, T2);
  wall("z", -4.925, -9, 0, 0, CH + .15, [[-8.3, -7.45, FL, FL + 1.9, "door"], [-4.05, -.2, FL + .02, CH - .03]], OUTL, S.boards, T2);
  // Kagari's garden wall: four tall glass doors on two tracks, two slid together by the garden step so it stands open, clear glass over them to the eaves
  { const X = -4.925, y0 = FL + .02, yh = FL + 1.95, y1 = CH - .03, fr = "#5a3e2a";
    const door = (za, zb, off) => { const x = X + off; rb(fr, "", S.wood, x - .025, x + .025, za, zb, y0, y0 + .26); rb(fr, "", S.wood, x - .025, x + .025, za, zb, yh - .05, yh);
      for (const z of [za, zb]) rb(fr, "", S.wood, x - .025, x + .025, z - .025, z + .025, y0, yh); rb(fr, "", S.wood, x - .02, x + .02, za, zb, y0 + 1.05, y0 + 1.08);
      rb("#dcebf0", "g", S.plastic, x - .006, x + .006, za, zb, y0 + .26, yh - .05); };
    door(-4.05, -3.09, -.035); door(-4.0, -3.04, .035); door(-2.13, -1.17, -.035); door(-1.17, -.2, .035);
    rb("#4e3424", "", S.wood, X - .075, X + .075, -4.05, -.2, yh, yh + .07); rb("#dcebf0", "g", S.plastic, X - .006, X + .006, -4.05, -.2, yh + .07, y1);
    for (const z of [-3.09, -2.13, -1.17]) rb("#4e3424", "", S.wood, X - .03, X + .03, z - .02, z + .02, yh + .07, y1);
    c.coll(X - .08, -4.05, X + .08, -3.0, 0, CH); c.coll(X - .08, -2.16, X + .08, -.2, 0, CH);
    // a linen curtain gathered at the front end of its rod, a plant and his mug on the boards by the glass
    rb("#e9dcc2", "", S.cloth, -4.86, -4.79, -.22, -.66, FL + .04, yh + .04); cyl(.012, .012, 3.9, "#6a4a32", "", S.wood, -4.8, yh + .08, -2.15, Math.PI/2);
    cyl(.13, .1, .22, "#8a4a32", "s", S.enamel, -4.65, FL + .11, -3.65); for (let k = 0; k < 7; k++) c.geo(blk(.1, .42, .02, .5), "#4a7a3a", "", S.foliage, mat(-4.65 + Math.cos(k)*.05, FL + .4, -3.65 + Math.sin(k)*.05, k*.9, Math.cos(k*1.7)*.35, Math.sin(k*1.3)*.35));
    c.coll(-4.8, -3.5, -4.5, -3.8, 0, 1); cyl(.04, .035, .09, "#e8d8b0", "s", S.enamel, -4.6, FL + .045, -1.35); }
  wall("z", 4.925, -9, 0, 0, CH + .15, [[-2.95, -2.05, FL + 1.0, FL + 1.8, "glass"], [-8.4, -7.7, FL + 1.3, FL + 1.8, "glass"]], OUTL, S.boards, T2);
  // inside faces in plaster to waist height and above, the outside boards stay outside
  for (const [x0, x1, z0, z1] of [[-4.86, 4.86, -.15, -.17], [-4.86, 4.86, -8.83, -8.85]]) rb(PL, "", S.plaster, x0, x1, z0, z1, CH - .02, CH);
  for (const [x0, x1, z0, z1] of [[-5.05, 5.05, .05, -.15], [-5.05, 5.05, -8.85, -9.05], [-5.05, -4.85, .05, -9.05], [4.85, 5.05, .05, -9.05]]) rb(OUTL, "", S.wood, x0, x1, z0, z1, CH + .1, CH + .22); // the band at the eaves of the ground floor
  // the front door: two lattice-and-glass panels slid open to the left on their outside track, a light over the door
  for (const [k, z] of [[0, .05], [1, .11]]){ const x0 = 1.75 + k*.1, x1 = x0 + .72; rb("#4a3626", "", S.wood, x0, x1, z, z + .05, GY, 2.3); rb("#d8e4e8", "g", S.plastic, x0 + .07, x1 - .07, z - .005, z + .055, GY + .3, 2.2, ); for (let q = x0 + .14; q < x1 - .1; q += .09) rb("#3a2a1e", "", S.wood, q - .012, q + .012, z + .05, z + .065, GY + .3, 2.2); }
  rb("#6a6058", "m", S.metal, 1.6, 4.6, .02, .14, GY - .01, GY + .02); c.lampG(gCyl(.08, .1, .16, 10), mat(4.75, 2.45, .1), "#ffe2b0"); lamp(4.6, 2.3, .6, "#ffd9a8", 4);
  c.sub(mat(0, 0, 0, Math.PI)).meter(-4.5, 1.5, 9);
  // the AC unit at the back, two gas bottles by the back door, a water pipe
  { const b = c.sub(mat(0, 0, -9, Math.PI)); b.ac(-1.2, .4, 0); b.pipe(-3.6, .15, CH); }
  for (const dz of [-.3, .3]){ cyl(.17, .17, 1.15, "#9ab8c0", "s", S.paint, -5.4, .6, -6.2 + dz); cyl(.07, .1, .14, "#6a6c6a", "m", S.metal, -5.4, 1.25, -6.2 + dz); } c.coll(-5.65, -6.75, -5.15, -5.65, 0, 1.3);
  rb("#8f8a80", "", S.concrete, -5.6, -4.95, -7.35, -8.4, 0, .25); surf(-5.6, -7.35, -4.95, -8.4, () => .25); // the back step
  for (const [dz, col] of [[0, "#2a6a3a"], [.5, "#3a5aa8"]]){ rb(col, "s", S.plastic, -5.75, -5.3, -8.75 - dz, -9.2 - dz, 0, .6); } c.coll(-5.8, -8.7, -5.25, -9.75, 0, .7);

  /* ---- the genkan and the hall ---- */
  wall("z", 2.6, -9, -.15, FL, CH, [[-6.25, -5.3, FL, FL + 1.85], [-3.15, -1.75, FL, FL + 1.85, null, "ranma"]]); rb(PL, "", S.plaster, 2.54, 2.66, -.15, -1.6, GY, FL);
  rb("#76583a", "", S.wood, 4.42, 4.86, -.28, -1.5, GY, GY + .92); rb("#8a6a48", "", S.wood, 4.38, 4.88, -.25, -1.53, GY + .92, GY + .96); c.coll(4.4, -.25, 4.9, -1.55, 0, 1.1);
  for (let z = -.5; z > -1.4; z -= .4) rb("#b8a060", "m", S.metal, 4.405, 4.41, z - .02, z + .02, GY + .5, GY + .6); // the shoe shelf, brass pulls
  cyl(.09, .09, .02, "#e8e0d0", "s", S.enamel, 4.62, GY + .975, -.5); cyl(.06, .05, .09, "#a8684a", "s", S.enamel, 4.62, GY + 1.02, -1.25); for (let k = 0; k < 3; k++) cyl(.035, .03, .1, "#5a7a3a", "", S.foliage, 4.6 + (k - 1)*.025, GY + 1.12, -1.25 + (k % 2)*.02);
  rb("#2f2a26", "m", S.metal, 4.86, 4.88, -.45, -1.35, 1.55, 1.58); for (const z of [-.6, -.95, -1.25]) cyl(.01, .01, .08, "#b8a060", "m", S.metal, 4.84, 1.53, z, 0, Math.PI/2); // the hook rail by the door
  rb("#1f2a36", "s", S.plastic, 4.83, 4.85, -.55, -.65, 1.28, 1.42); rb("#c9a54a", "", S.paint, 4.828, 4.83, -.57, -.63, 1.38, 1.40); cyl(.004, .004, .2, "#1f2a36", "", S.cloth, 4.84, 1.46, -.6); // a Halcyon lanyard on its hook
  cyl(.13, .12, .45, "#5a5a5a", "m", S.metal, 3.32, GY + .23, -.35); for (const [dx, col] of [[-.04, "#eef2f2"], [.04, "#2a3a5a"]]){ c.geo(gK("ConeGeometry", .045, .8, 8), col, "s", S.cloth, mat(3.32 + dx, GY + .55, -.35, 0, 0, dx*2)); cyl(.007, .007, .14, "#7a5a3a", "", S.wood, 3.32 + dx*1.6, GY + 1.0, -.35); }
  // shoes on the stone floor: her yellow rain boots, house sandals, a pair of work boots
  for (const s of [-.07, .07]){ rb("#f0c030", "s", S.rubber, 3.95 + s - .045, 3.95 + s + .045, -.75, -.98, GY, GY + .34); rb("#3a3028", "", S.leather, 3.55 + s - .045, 3.55 + s + .045, -.82, -1.1, GY, GY + .05); rb("#4a3a2a", "", S.leather, 4.25 + s - .05, 4.25 + s + .05, -.75, -1.05, GY, GY + .16); }
  for (const [x, col] of [[3.45, "#6a7a9a"], [3.75, "#c87a8a"]]) for (const s of [-.06, .06]) rb(col, "", S.cloth, x + s - .045, x + s + .045, -1.72, -1.98, FL, FL + .04); // slippers waiting on the step
  c.lampG(gCyl(.16, .16, .05, 16), mat(3.7, CH - .03, -.8), "#fff1d6"); lamp(3.7, 2.4, -1.0, "#ffe6c0", 4);
  // the hall: the house phone on its stand, a calendar of school notices, the light
  rb("#76583a", "", S.wood, 4.55, 4.86, -2.35, -2.85, FL, FL + .78); rb("#e8e4da", "s", S.plastic, 4.6, 4.82, -2.45, -2.7, FL + .78, FL + .86); rb("#2a2a2c", "s", S.plastic, 4.62, 4.8, -2.46, -2.69, FL + .86, FL + .9); c.coll(4.5, -2.3, 4.9, -2.9, 0, 1.3);
  c.lampG(gCyl(.14, .14, .05, 16), mat(3.7, CH - .03, -2.5), "#fff1d6"); lamp(3.7, 2.4, -2.5, "#ffe6c0", 4);
  // the wall up the stair, the passage beside it, the closed door of the bath and the toilet at the end
  wall("z", 3.75, -6.6, -3.3, FL, CH, [], PL, S.plaster, .08);
  wall("x", -6.6, 2.6, 4.88, FL, CH, [[2.75, 3.6, FL, FL + 1.85, "door"]]); c.coll(2.6, -6.6, 4.9, -8.9, 0, CH);
  rb("#e8e6e0", "s", S.enamel, 2.62, 2.7, -6.7, -6.75, FL + 1.4, FL + 1.55); // a little sign on the door

  /* ---- the living room ---- */
  wall("z", -.6, -5.0, -.15, FL, CH, [[-2.95, -1.55, FL, FL + 1.85, null, "ranma"]]);
  for (const [z0, z1, x] of [[-3.0, -3.72, -.53], [-3.7, -4.42, -.67]]) rb("#e3d8bf", "", S.cloth, x - .015, x + .015, z0, z1, FL, FL + 1.85); // the fusuma slid back
  wall("x", -5.0, -.6, 2.6, FL, CH, [[0, 2.2, FL, FL + 1.85]]);
  for (let k = 0; k < 4; k++){ const x = .05 + (k + .5)*.525; rb("#2c3a5c", "", S.cloth, x - .25, x + .25, -4.98, -5.02, FL + 1.25, FL + 1.85); rb("#efe8da", "", S.cloth, x - .25, x + .25, -4.975, -5.025, FL + 1.32, FL + 1.38); } // a navy noren over the kitchen opening
  // the kotatsu: the quilt, the board on top, a bowl of mandarins, two mugs; two cushions; her school bag dropped beside it
  c.geo(blk(1.5, .3, 1.5, .5), "#8a3a32", "", S.knit, mat(1.0, FL + .16, -2.45)); rb("#7a5a3c", "", S.wood, .55, 1.45, -2.0, -2.9, FL + .33, FL + .37);
  cyl(.13, .09, .06, "#2a2a2a", "s", S.enamel, 1.0, FL + .4, -2.45); for (const [dx, dz] of [[-.04, 0], [.05, .03], [0, -.05], [.01, .02]]) c.geo(gK("SphereGeometry", .04, 10, 8), "#e88a2a", "s", S.plastic, mat(1.0 + dx, FL + .45 + (dz > .01 ? .03 : 0), -2.45 + dz));
  cyl(.04, .035, .09, "#efe8da", "s", S.enamel, .72, FL + .42, -2.2); cyl(.04, .035, .09, "#6a8ab0", "s", S.enamel, 1.28, FL + .42, -2.75); rb("#2a2a2c", "s", S.plastic, .7, .78, -2.6, -2.78, FL + .37, FL + .39);
  c.coll(.35, -1.8, 1.65, -3.1, 0, FL + .45);
  for (const [x, z, col] of [[1.0, -1.45, "#3a4a6a"], [-.05, -2.45, "#5a4a6a"]]) c.geo(blk(.58, .08, .6, .5), col, "", S.cloth, mat(x, FL + .04, z));
  rb("#26314d", "", S.cloth, 1.95, 2.25, -1.4, -1.75, FL, FL + .28); rb("#f0c030", "", S.cloth, 1.95, 2.25, -1.55, -1.6, FL + .28, FL + .5);
  // the television on its low stand, the old chest of drawers, a basket of folded washing
  rb("#5a4030", "", S.wood, 2.08, 2.55, -3.45, -4.75, FL, FL + .42); rb("#15181c", "s", S.plastic, 2.32, 2.4, -3.6, -4.6, FL + .47, FL + 1.07); rb("#2a2c30", "s", S.plastic, 2.25, 2.45, -3.95, -4.25, FL + .42, FL + .47); c.coll(2.0, -3.4, 2.6, -4.8, 0, 1.6);
  rb("#4e3424", "", S.wood, -.56, -.26, -.25, -1.4, FL, FL + .95); for (let r = 0; r < 4; r++){ rb("#5e4330", "", S.wood, -.27, -.25, -.3, -1.35, FL + .08 + r*.22, FL + .26 + r*.22); for (const z of [-.55, -1.1]) rb("#2a2420", "m", S.metal, -.25, -.23, z - .06, z + .06, FL + .15 + r*.22, FL + .19 + r*.22); } // the old chest of drawers by the front window
  c.coll(-.6, -.2, -.25, -1.45, 0, 1.5); rb("#e8e4da", "", S.paint, -.5, -.32, -.4, -.7, FL + .95, FL + 1.0); cyl(.07, .05, .16, "#3a5a4a", "s", S.enamel, -.42, FL + 1.03, -1.15); for (let k = 0; k < 4; k++) c.geo(blk(.09, .22, .02, .5), "#4a7a3a", "", S.foliage, mat(-.42 + (k - 1.5)*.03, FL + 1.2, -1.15, k*.8));
  cyl(.24, .2, .22, "#c8a868", "", S.knit, -.3, FL + .11, -4.4); for (let k = 0; k < 3; k++) rb(["#e8e8f0", "#8aa0c0", "#f0e8d8"][k], "", S.cloth, -.45, -.15, -4.28, -4.52, FL + .2 + k*.04, FL + .24 + k*.04);
  // the round ceiling light with its pull cord, the clock
  c.lampG(gCyl(.3, .3, .07, 24), mat(1.0, CH - .06, -2.45), "#f6f8ff"); cyl(.004, .004, .5, "#d8d0c0", "", S.cloth, 1.18, CH - .32, -2.45); lamp(1.0, 2.3, -2.45, "#f4f2ea", 6);
  c.geo(gCyl(.16, .16, .05, 20), "#f2ede0", "s", S.enamel, mat(2.53, FL + 1.95, -4.1, 0, 0, Math.PI/2)); rb("#2a2a2a", "", S.paint, 2.5, 2.51, -4.1, -4.12, FL + 1.88, FL + 2.0);
  rb("#e8e2d4", "", S.cloth, -.1, .35, -.2, -.24, FL + .7, FL + 1.85); // the curtain pulled to one side of the street window

  /* ---- Kagari's room: tatami, the futon left out, the low desk under the window, car parts on newspaper ---- */
  wall("x", -4.1, -4.88, -.6, FL, CH, [[-3.92, -2.25, FL, FL + 1.85, "fusuma"], [-2.25, -.62, FL, FL + 1.85, "fusuma"]]); rb("#2a2420", "", S.cloth, -3.9, -.65, -4.1 + .07, -4.1 + .09, FL, FL + 1.85); // the oshiire across the back
  c.coll(-4.9, -4.1, -.6, -5.0, 0, CH); wall("x", -5.0, -4.88, -.6, FL, CH); // the kitchen side of the oshiire rb("#3a3430", "", S.wood, -4.88, -.62, -4.16, -4.98, FL, CH - .3);
  wall("z", -3.95, -4.1, -.12, FL, CH, [[-1.15, -.2, FL, FL + 1.8, "shoji"], [-4.02, -1.15, FL, CH - .1]], PL, S.plaster, .08);
  for (const x of [-3.97, -3.93]){ rb("#f2ecdc", "", S.cloth, x - .012, x + .012, -3.12, -4.02, FL, FL + 1.8); for (const z of [-3.12, -4.02]) rb("#c9ae84", "", S.wood, x - .016, x + .016, z - .02, z + .02, FL, FL + 1.8); } // the shoji slid right back to the corner, so the room and the engawa are one, open to the glass
  // the futon laid out under the roof window, by the open shoji: the mattress and sheet, the quilt thrown back, a mustard knit blanket over the foot, two pillows
  const fy = FL; rb("#ebe5d6", "", S.cloth, -3.78, -2.72, -1.45, -3.55, fy, fy + .1); rb("#f4efe4", "", S.cloth, -3.74, -2.76, -1.5, -3.5, fy + .1, fy + .125);
  c.geo(blk(1.12, .16, 1.45, .8), "#4a5a7a", "", S.knit, mat(-3.22, fy + .2, -2.8, .06)); c.geo(blk(1.0, .1, .5, .8), "#c8a050", "", S.knit, mat(-3.25, fy + .32, -3.3, -.04));
  c.geo(blk(.55, .13, .32, .7), "#ece4d4", "", S.cloth, mat(-3.35, fy + .19, -1.68, .1)); c.geo(blk(.45, .1, .28, .7), "#8a9ab0", "", S.cloth, mat(-3.0, fy + .17, -1.76, -.2));
  // the andon by his pillow, warm through its paper; the alarm clock; books at the foot, one open face down on the quilt; a tray with the teapot and a cup
  { const ax = -3.72, az = -1.3; rb("#5e4330", "", S.wood, ax - .13, ax + .13, az + .13, az - .13, FL, FL + .04); for (const [dx, dz] of [[-.11, -.11], [.11, -.11], [-.11, .11], [.11, .11]]) rb("#5e4330", "", S.wood, ax + dx - .015, ax + dx + .015, az + dz - .015, az + dz + .015, FL, FL + .6);
    c.lampG(U1, mat(ax, FL + .33, az, 0, 0, 0, .2, .5, .2), "#ffcf90"); rb("#5e4330", "", S.wood, ax - .13, ax + .13, az + .13, az - .13, FL + .58, FL + .61); lamp(ax + .2, FL + .5, az - .3, "#ffc488", 3.5); c.coll(ax - .14, az + .14, ax + .14, az - .14, 0, FL + .65); }
  for (let k = 0; k < 5; k++) rb(["#2a4a6a", "#c8352a", "#e8d8b0", "#3a5a3a", "#d8a030"][k], "", S.paint, -2.62 + (k % 2)*.02, -2.38 - (k % 3)*.02, -3.38, -3.6 + (k % 2)*.02, FL + k*.035, FL + .03 + k*.035);
  for (const s2 of [-1, 1]) box("#e8dcc0", "", S.paint, -3.05 + s2*.07, fy + .31, -2.45, .15, .01, .21, .4, 0, s2*.35);
  rb("#7a5a3c", "", S.wood, -2.6, -2.3, -2.7, -2.92, FL, FL + .02); c.geo(gK("SphereGeometry", .065, 12, 8), "#3a4a5a", "s", S.enamel, mat(-2.5, FL + .08, -2.8, 0, 0, 0, 1, .8, 1)); cyl(.03, .025, .05, "#efe8da", "s", S.enamel, -2.38, FL + .045, -2.84);
  rb("#7a5a3c", "", S.wood, -3.25, -1.95, -.25, -.85, FL + .3, FL + .35); for (const [x, z] of [[-3.2, -.3], [-2.0, -.3], [-3.2, -.8], [-2.0, -.8]]) rb("#5e4330", "", S.wood, x - .025, x + .025, z + .025, z - .025, FL, FL + .3); c.coll(-3.3, -.2, -1.9, -.9, 0, FL + .4);
  c.geo(blk(.55, .07, .55, .5), "#5a4a3a", "", S.cloth, mat(-2.6, FL + .035, -1.2));
  rb("#efe8d6", "", S.paint, -3.0, -2.62, -.4, -.66, FL + .35, FL + .37); rb("#2a2a2a", "", S.paint, -2.82, -2.8, -.4, -.66, FL + .35, FL + .375); // the ledger, open
  c.sub(mat(-2.3, FL + .356, -.55, Math.PI, -Math.PI/2)).sign("homeRun", 0, 0, 0, .2, .27); // the run sheet, flat on the desk
  cyl(.04, .035, .1, "#c8352a", "s", S.enamel, -2.1, FL + .4, -.75); rb("#1d1d1d", "s", S.plastic, -3.12, -2.95, -.72, -.8, FL + .35, FL + .39); // a mug, the empty glasses case
  rb("#3a3a3c", "s", S.plastic, -2.05, -1.98, -.3, -.5, FL + .35, FL + .48); cyl(.02, .02, .35, "#3a3a3c", "m", S.metal, -2.02, FL + .55, -.4, .6); c.lampG(gK("SphereGeometry", .05, 10, 8), mat(-2.12, FL + .7, -.52), "#ffe4b0"); // the desk lamp
  rb("#5e4330", "", S.wood, -1.12, -.65, -.2, -.55, FL, FL + 1.1); for (let r = 0; r < 3; r++){ rb("#4e3424", "", S.wood, -1.12, -.65, -.2, -.55, FL + .02 + r*.36, FL + .05 + r*.36); for (let n = 0; n < 9; n++) rb(["#c8352a", "#e8d8b0", "#2a4a6a", "#3a3a3a", "#d8a030", "#6a8a5a"][(n + r*2) % 6], "", S.paint, -1.1 + n*.05, -1.06 + n*.05, -.25, -.5, FL + .05 + r*.36, FL + .3 + r*.36 - (n % 3)*.03); } c.coll(-1.15, -.15, -.6, -.6, 0, 1.6);
  // car parts on newspaper in the corner: a headlamp, the toolbox, spark plugs, a rag
  rb("#d8d2c0", "", S.paint, -1.55, -.68, -3.2, -4.0, FL + .003, FL + .008); rb("#c8352a", "s", S.metal, -1.35, -.85, -3.3, -3.55, FL, FL + .26); rb("#a82a22", "s", S.metal, -1.37, -.83, -3.28, -3.57, FL + .26, FL + .3);
  c.geo(gK("SphereGeometry", .12, 14, 10, 0, 6.3, 0, 1.6), "#d8e0e4", "g", S.plastic, mat(-1.1, FL + .01, -3.8, 0, -Math.PI/2)); cyl(.13, .13, .05, "#3a3a3a", "m", S.metal, -1.1, FL + .03, -3.8, Math.PI/2);
  for (let k = 0; k < 4; k++) cyl(.012, .012, .09, "#c8c8c8", "m", S.metal, -1.45 + k*.05, FL + .02, -3.75, 0, Math.PI/2); rb("#5a5048", "", S.cloth, -1.5, -1.25, -3.85, -3.98, FL, FL + .03); c.coll(-1.4, -3.25, -.8, -3.6, 0, .6);
  // his hoodie on a hanger from the lintel, cargo trousers folded on the floor
  cyl(.006, .006, .42, "#8a8a8a", "m", S.metal, -.7, FL + 1.8, -3.45, 0, Math.PI/2); c.geo(blk(.06, .68, .48, .3), "#3a3b3e", "", S.knit, mat(-.72, FL + 1.45, -3.45)); c.geo(blk(.3, .08, .34, .3), "#5a5a3a", "", S.denim, mat(-1.0, FL + .04, -2.6));
  c.geo(gK("SphereGeometry", .26, 16, 12), "#f4ead6", "", S.cloth, mat(-1.2, CH - .55, -2.1)); c.lampG(gK("SphereGeometry", .2, 12, 8), mat(-1.2, CH - .55, -2.1), "#ffe4b8"); cyl(.004, .004, 1.2, "#2a2a2a", "", S.cloth, -1.2, CH + .3, -2.1); lamp(-1.2, 2.05, -2.1, "#ffdcae", 5); // the paper lamp, on a long cord from the sloped ceiling
  // the engawa: a cushion, the garden sandals on the stone, a wind chime under the eave
  c.geo(blk(.5, .07, .5, .5), "#7a8aa8", "", S.cloth, mat(-4.4, FL + .035, -1.0));
  rb("#8a857c", "", S.stonewall, -5.75, -5.0, -2.1, -3.0, 0, .25); surf(-5.75, -2.1, -5.0, -3.0, () => .25); for (const s of [-.07, .07]) rb("#2a2a2a", "", S.rubber, -5.45 + s - .045, -5.45 + s + .045, -2.4, -2.66, .25, .29);
  c.geo(gK("SphereGeometry", .06, 10, 8, 0, 6.3, 0, 1.7), "#cfe0ee", "g", S.plastic, mat(-5.55, 2.4, -1.4)); rb("#f2ecdc", "", S.cloth, -5.56, -5.54, -1.38, -1.42, 2.05, 2.3); c.geo(gCyl(.004, .004, .35, 4), "#d8d0c0", "", S.cloth, mat(-5.55, 2.62, -1.4));

  /* ---- the kitchen: counter along the back, the rice cooker, the fridge, the dish cupboard, the low table with a plate left out ---- */
  rb("#d8d2c4", "s", S.enamel, -4.85, -1.4, -8.25, -8.85, FL, FL + .82); rb("#b8bcbe", "m", S.metal, -4.86, -1.38, -8.2, -8.86, FL + .82, FL + .86); c.coll(-4.9, -8.2, -1.35, -8.9, 0, FL + .9);
  for (let x = -4.6; x < -1.5; x += .6) rb("#b8b0a0", "", S.enamel, x - .27, x + .27, -8.24, -8.25, FL + .08, FL + .78); // cupboard doors
  rb("#6a6e70", "m", S.metal, -3.25, -2.55, -8.3, -8.75, FL + .66, FL + .865); cyl(.015, .015, .3, "#c8c8c8", "m", S.metal, -2.9, FL + 1.0, -8.75); rb("#c8c8c8", "m", S.metal, -2.92, -2.88, -8.58, -8.76, FL + 1.13, FL + 1.16);
  rb("#2a2a2c", "s", S.metal, -4.65, -3.75, -8.3, -8.78, FL + .86, FL + .93); for (const x of [-4.4, -4.0]) c.geo(gK("TorusGeometry", .09, .015, 6, 16), "#5a5a5a", "m", S.metal, mat(x, FL + .935, -8.55, 0, Math.PI/2));
  cyl(.11, .13, .17, "#c8c0b0", "m", S.metal, -4.4, FL + 1.02, -8.55); cyl(.015, .015, .2, "#2a2a2a", "", S.plastic, -4.4, FL + 1.13, -8.55, 0, Math.PI/2); // the kettle
  rb("#c8c8c4", "m", S.metal, -4.7, -3.7, -8.4, -8.85, FL + 1.65, FL + 1.95); rb("#d8d2c4", "s", S.enamel, -2.12, -1.3, -8.5, -8.85, FL + 1.55, FL + 2.2); // the hood, the wall cupboards (clear of the back window)
  // the rice cooker on the counter: keep-warm light on, Kagari's note taped to the front
  c.geo(blk(.32, .24, .3, .5), "#efece4", "s", S.plastic, mat(-1.8, FL + .98, -8.52)); c.geo(gK("SphereGeometry", .15, 16, 8, 0, 6.3, 0, 1.4), "#e6e2d8", "s", S.plastic, mat(-1.8, FL + 1.06, -8.52, 0, 0, 0, 1, .45, 1));
  rb("#2a2c30", "s", S.plastic, -1.88, -1.72, -8.36, -8.37, FL + .93, FL + .98); c.lampG(U1, mat(-1.7, FL + .955, -8.365, 0, 0, 0, .02, .02, .005), "#ffa040"); c.sign("homeNote", -1.85, FL + 1.03, -8.365, .11, .085);
  rb("#e8dcc0", "", S.cloth, -1.35, -.9, -8.25, -8.6, FL, FL + .38); rb("#c8352a", "", S.paint, -1.35, -.9, -8.24, -8.25, FL + .14, FL + .2); // a sack of rice
  // dishes drying by the sink: two of everything
  for (const dx of [-.12, .12]){ cyl(.06, .04, .06, "#f0ece2", "s", S.enamel, -2.35 + dx, FL + .9, -8.4); cyl(.04, .035, .08, "#5a6a8a", "s", S.enamel, -2.35 + dx, FL + .9, -8.65); }
  rb("#e8e6e0", "s", S.enamel, -1.3, -.62, -8.2, -8.85, FL, FL + 1.7); rb("#c8c8c8", "m", S.metal, -.68, -.66, -8.25, -8.35, FL + .9, FL + 1.4); c.coll(-1.35, -8.15, -.6, -8.9, 0, 2.2);
  for (const [x, y, col] of [[-1.15, 1.4, "#c8352a"], [-.9, 1.25, "#2a6ab0"], [-1.05, 1.0, "#f0c030"]]) rb(col, "", S.paint, x - .04, x + .04, -8.195, -8.2, FL + y, FL + y + .08);
  rb("#f2efe6", "", S.paint, -1.2, -.95, -8.193, -8.196, FL + 1.1, FL + 1.38); // a school notice under a magnet
  c.sign("homeCal", -.35, FL + 1.55, -8.84, .36, .48); rb("#2a2a2a", "", S.paint, -.36, -.34, -8.845, -8.85, FL + 1.8, FL + 1.83);
  rb("#76583a", "", S.wood, -4.85, -4.45, -5.25, -6.75, FL, FL + 1.8); rb("#d4e4ea", "g", S.plastic, -4.45, -4.44, -5.3, -6.7, FL + .95, FL + 1.75); for (let r = 0; r < 2; r++) for (let n = 0; n < 6; n++) cyl(.07, .07, .02, ["#f0ece2", "#6a8ab0", "#c8a070"][n % 3], "s", S.enamel, -4.65, FL + 1.05 + r*.35 + n*.012, -5.5 - n*.2, 0, Math.PI/2);
  c.coll(-4.9, -5.2, -4.4, -6.8, 0, 2);
  for (const [z, col] of [[-7.1, "#3a7a4a"], [-6.9, "#c8c8c8"]]) rb(col, "s", S.plastic, -4.82, -4.5, z, z - .32 + .1, FL, FL + .55); c.coll(-4.9, -6.8, -4.45, -7.25, 0, .7); // the bins
  // the low table: a plate under cling film with his note, the soy sauce, the teapot, two cushions
  cyl(.5, .5, .04, "#7a5236", "", S.wood, .9, FL + .31, -7.0); for (const [dx, dz] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) rb("#5e4330", "", S.wood, .9 + dx - .025, .9 + dx + .025, -7.0 + dz + .025, -7.0 + dz - .025, FL, FL + .29);
  cyl(.13, .11, .03, "#f0ece2", "s", S.enamel, .85, FL + .345, -7.05); c.geo(gK("SphereGeometry", .12, 12, 8, 0, 6.3, 0, 1.2), "#e6ecee", "g", S.plastic, mat(.85, FL + .34, -7.05, 0, 0, 0, 1, .4, 1)); for (const [dx, dz, col] of [[-.04, .02, "#c88a3a"], [.04, -.03, "#3a7a3a"], [.02, .04, "#e8d8b0"]]) c.geo(blk(.07, .04, .07, .5), col, "", S.plastic, mat(.85 + dx, FL + .37, -7.05 + dz));
  c.sub(mat(1.12, FL + .333, -6.8, 0, -Math.PI/2)).sign("homeNote2", 0, 0, 0, .14, .085); // his note by the plate
  cyl(.06, .07, .1, "#6a5a4a", "s", S.enamel, .62, FL + .38, -7.25); cyl(.018, .022, .12, "#2a1a10", "s", S.plastic, 1.18, FL + .39, -7.18); c.coll(.35, -6.45, 1.45, -7.55, 0, FL + .4);
  for (const [x, z] of [[.9, -6.25], [.9, -7.75]]) c.geo(blk(.55, .08, .55, .5), "#6a3a3a", "", S.cloth, mat(x, FL + .04, z));
  c.lampG(U1, mat(-1.5, CH - .05, -6.9, 0, 0, 0, 1.1, .05, .16), "#f4f8ff"); lamp(-1.5, 2.3, -6.9, "#eef2ff", 6);

  /* ---- the top floor: Mina's room under the roof ---- */
  if (up){
    // the floor over the rooms below (open over the stair), the ceiling the camera stays under, the walls round the room
    for (const [x0, x1, z0, z1] of [[-.6, SX0, -2.0, -8.9], [SX0, 4.9, -2.0, SZ0], [SX0, 4.9, SZ1, -8.9]]){ rb("#5a4a3a", "", S.wood, x0, x1, z0, z1, CH, UF - .05); boards(x0, x1, z0, z1, UF, "#a8865e"); surf(x0, z0, x1, z1, () => UF); c.coll(x0, z0, x1, z1, CH, UF); }
    if (roofs) c.coll(-.6, -2.0, 4.9, -8.9, UH + .55, UH + .75);
    wall("x", -2.075, -.675, 5, CH, UH, [[-.3, .7, UF + .85, UF + 1.85, "glass"], [1.3, 2.3, BY, BY + 1.8], [2.9, 3.6, UF + .85, UF + 1.85, "glass"]], OUTU, S.plaster, .15);
    wall("x", -8.925, -.675, 5, CH, UH, [[3.75, 4.6, UF + .9, UF + 1.9, "glass"]], OUTU, S.plaster, .15);
    wall("z", -.6, -9, -2.0, CH, UH, [[-6.3, -4.5, UF + 1.0, UF + 2.05, "glass"]], OUTU, S.plaster, .15);
    wall("z", 4.925, -9, -2.0, CH + .15, UH, [[-5.6, -4.4, UF + .5, UF + 1.4, "glass"]], OUTU, S.plaster, .15);
    rb(POST, "", S.wood, -.68, 5.0, -1.98, -9.0, UH, UH + .1); rb(POST, "", S.wood, -.66, 5.0, -2.0, -8.95, CH + .05, CH + .2);
    // the rail round the stairwell
    for (const [x0, x1, z0, z1] of [[SX0 - .04, SX0 + .02, SZ0, SZ1 + .6], [SX0, 4.86, SZ0 + .02, SZ0 - .04]]){ rb("#6a4a30", "", S.wood, x0, x1, z0, z1, UF + .85, UF + .92); c.coll(Math.min(x0, x1) - .02, z0, Math.max(x0, x1) + .02, z1, UF, UF + 1.0); }
    for (let z = SZ0; z > SZ1 + .5; z -= .3) rb("#6a4a30", "", S.wood, SX0 - .03, SX0 + .01, z, z - .04, UF, UF + .86); for (let x = SX0 + .3; x < 4.85; x += .3) rb("#6a4a30", "", S.wood, x, x + .04, SZ0 + .01, SZ0 - .03, UF, UF + .86);
    // her bed under the skylight: a low frame, the blue-white duvet, a pillow, a stuffed bear (well loved)
    rb("#a8865e", "", S.wood, -.52, .55, -2.22, -4.3, UF, UF + .26); rb("#f0eee8", "", S.cloth, -.5, .53, -2.24, -4.28, UF + .26, UF + .42); c.geo(blk(1.05, .12, 1.55, .8), "#c8d6ec", "", S.knit, mat(.01, UF + .47, -3.4, .03)); c.geo(blk(.6, .12, .35, .7), "#f4f2ee", "", S.cloth, mat(0, UF + .5, -2.45));
    c.geo(gK("SphereGeometry", .11, 12, 10), "#b08a5a", "", S.knit, mat(.32, UF + .6, -2.5)); c.geo(gK("SphereGeometry", .075, 12, 10), "#b08a5a", "", S.knit, mat(.32, UF + .76, -2.5)); c.coll(-.55, -2.2, .58, -4.32, UF, UF + .6);
    // the desk under the side window: books, a pencil cup, the lamp; the telescope on the sill; a stool
    rb("#e8e4da", "s", S.paint, -.52, .1, -4.6, -6.2, UF + .7, UF + .74); for (const z of [-4.65, -6.15]) rb("#c8c4ba", "s", S.paint, -.5, .08, z + .02, z - .02, UF, UF + .7); c.coll(-.55, -4.55, .15, -6.25, UF, UF + 1.0);
    for (let k = 0; k < 5; k++) rb(["#2a4a7a", "#e8d8b0", "#c8352a", "#3a6a5a", "#f0c030"][k], "", S.paint, -.48, -.2, -5.8 + k*.012, -6.05, UF + .74 + k*.035, UF + .77 + k*.035);
    rb("#f2efe6", "", S.paint, -.2, .05, -5.0, -5.35, UF + .74, UF + .75); rb("#3a4a6a", "", S.paint, -.2, -.18, -5.0, -5.35, UF + .74, UF + .752); cyl(.04, .04, .12, "#c8d6ec", "s", S.plastic, -.4, UF + .8, -4.8);
    cyl(.07, .09, .03, "#e8e6e0", "s", S.plastic, -.38, UF + .755, -5.6); cyl(.012, .012, .3, "#e8e6e0", "s", S.plastic, -.38, UF + .9, -5.6, 0, .3); c.lampG(gK("ConeGeometry", .08, .1, 12, 1, true), mat(-.32, UF + 1.03, -5.6, 0, 0, Math.PI), "#f4f8ff");
    c.geo(gCyl(.022, .026, .17, 12), "#c9a24a", "m", S.metal, mat(-.5, UF + 1.03, -5.4, 0, Math.PI/2)); c.geo(gCyl(.026, .026, .02, 12), "#2a2a2a", "m", S.metal, mat(-.5, UF + 1.03, -5.48, 0, Math.PI/2)); // the pocket telescope on the sill
    rb("#a8865e", "", S.wood, -.52, -.42, -4.5, -6.3, UF + .98, UF + 1.0);
    // the star chart over the desk side, glow stars stuck on the sloped ceiling, her uniform blazer on its hanger, the bookshelf, the wardrobe
    c.sign("homeStars", 1.0, UF + 1.45, -8.84, .8, .8, 0); rb("#2c3a5c", "", S.cloth, 3.0, 3.5, -8.78, -8.84, UF + 1.1, UF + 1.75); rb("#26314d", "", S.cloth, 3.08, 3.42, -8.8, -8.83, UF + .65, UF + 1.12); cyl(.006, .006, .5, "#8a8a8a", "m", S.metal, 3.25, UF + 1.78, -8.78, 0, Math.PI/2);
    for (const k of [0, 1, 2, 3]) rb("#c4973e", "m", S.metal, 3.24, 3.26, -8.775, -8.78, UF + 1.6 - k*.12, UF + 1.62 - k*.12);
    rb("#e8e4da", "s", S.paint, 1.7, 2.7, -8.45, -8.85, UF, UF + 1.4); for (let r = 0; r < 3; r++){ rb("#d8d4ca", "s", S.paint, 1.7, 2.7, -8.45, -8.85, UF + .02 + r*.46, UF + .05 + r*.46); for (let n = 0; n < 16; n++) rb(["#2a4a7a", "#c8d6ec", "#e8d8b0", "#3a3a5a", "#a8c0d8"][(n + r) % 5], "", S.paint, 1.72 + n*.058, 1.76 + n*.058, -8.5, -8.8, UF + .05 + r*.46, UF + .33 + r*.46 - (n % 4)*.025); }
    c.geo(gK("SphereGeometry", .12, 16, 12), "#16203a", "s", S.plastic, mat(2.5, UF + 1.53, -8.65)); c.coll(1.65, -8.4, 2.75, -8.9, UF, UF + 1.5);
    rb("#e8e4da", "s", S.paint, 3.85, 4.82, -2.18, -3.2, UF, UF + 1.85); rb("#c8c4ba", "s", S.paint, 4.32, 4.35, -3.2, -3.21, UF + .1, UF + 1.75); c.coll(3.8, -2.15, 4.9, -3.25, UF, UF + 2);
    c.geo(blk(1.4, .02, 1.4, 1), "#b8c8d8", "", S.knit, mat(1.7, UF + .01, -5.6)); c.geo(blk(.5, .08, .5, .5), "#e8e0f0", "", S.cloth, mat(1.4, UF + .06, -5.9));
    // the ceiling light, a desk light for the evening, her lamp's glow
    c.lampG(gCyl(.25, .25, .06, 24), mat(1.6, UH + .35, -5.5), "#f6f8ff"); lamp(1.6, UH - .3, -5.5, "#f2f4ff", 6); lamp(-.3, UF + 1.1, -5.4, "#f4f6ff", 3);
    // the balcony: a deck on brackets over the lower roof, a rail, the pole with a towel drying, a stool to sit out on under the sky
    rb("#8a8f90", "m", S.metal, -.4, 2.9, -.6, -2.0, BY - .06, BY); for (let x = -.3; x < 2.85; x += .12) rb("#7a7f80", "m", S.metal, x, x + .03, -.62, -1.98, BY, BY + .012);
    surf(-.4, -.6, 2.9, -2.0, () => BY); surf(1.3, -1.9, 2.3, -2.25, () => BY); rb("#6a6058", "m", S.metal, 1.25, 2.35, -2.0, -2.16, UF, BY);
    for (const [x0, x1, z0, z1] of [[-.4, 2.9, -.58, -.64], [-.43, -.37, -.6, -2.0], [2.87, 2.93, -.6, -2.0]]){ rb("#5a5f60", "m", S.metal, x0, x1, z0, z1, BY + .95, BY + 1.0); c.coll(Math.min(x0, x1) - .02, z0, Math.max(x0, x1) + .02, z1, BY, BY + 1.15); }
    for (let x = -.4; x <= 2.91; x += .12) rb("#5a5f60", "m", S.metal, x - .01, x + .01, -.6, -.62, BY, BY + .96); for (let z = -.72; z > -2.0; z -= .12) for (const x of [-.4, 2.9]) rb("#5a5f60", "m", S.metal, x - .01, x + .01, z, z - .02, BY, BY + .96);
    for (const [x, z] of [[-.4, -.6], [2.9, -.6]]) rb("#5a5f60", "m", S.metal, x - .04, x + .04, z + .04, z - .04, 2.75, BY);
    for (const x of [-.25, 2.75]) cyl(.015, .015, .8, "#8a8a8a", "m", S.metal, x, BY + 1.35, -1.3); cyl(.015, .015, 3.1, "#c8c8c8", "m", S.metal, 1.25, BY + 1.75, -1.3, 0, Math.PI/2);
    rb("#a8c8e0", "", S.cloth, -.15, .35, -1.29, -1.31, BY + 1.15, BY + 1.74); rb("#f4f2ee", "", S.cloth, 2.4, 2.75, -1.29, -1.31, BY + 1.3, BY + 1.74); // towels at the ends of the pole, clear of the door
    cyl(.17, .17, .04, "#5a7a9a", "s", S.plastic, 2.4, BY + .42, -1.1); for (const [dx, dz] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) cyl(.012, .012, .42, "#8a8a8a", "m", S.metal, 2.4 + dx, BY + .21, -1.1 + dz);
    rb("#cfe0e6", "g", S.plastic, 2.32, 3.23, -2.17, -2.19, BY + .04, BY + 1.76); // the glass door slid back behind the wall, in an aluminium frame
    for (const [x0, x1, y0, y1] of [[2.28, 2.33, BY, BY + 1.8], [3.22, 3.27, BY, BY + 1.8], [2.28, 3.27, BY, BY + .05], [2.28, 3.27, BY + 1.75, BY + 1.8]]) rb("#6a6058", "m", S.metal, x0, x1, -2.15, -2.21, y0, y1);
    rb("#6a6058", "m", S.metal, 1.27, 1.32, -2.0, -2.15, BY, BY + 1.8); rb("#8a8470", "m", S.metal, 1.34, 1.4, -2.02, -2.06, BY + .85, BY + 1.05); // the door's outer frame and its pull
    cyl(.14, .1, .2, "#a8684a", "s", S.enamel, .3, BY + .1, -.85); for (let k = 0; k < 5; k++) c.geo(blk(.06, .2, .02, .5), "#4a7a3a", "", S.foliage, mat(.3 + (k - 2)*.035, BY + .3, -.85, k*.7));
  }

  /* ---- the roofs: a gable over the top floor with the skylight, lean-tos over the ground floor ---- */
  if (roofs){
    for (const [x0, x1, z0, z1] of [[-4.86, -.6, -4.1, -8.86], [-.6, SX0, -.14, -8.86], [SX0, 4.86, -.14, SZ0], [SX0, 4.86, SZ1, -8.86]]) rb(CEIL, "", S.boards, x0, x1, z0, z1, CH - .04, CH - .005); // the ceiling downstairs, open over the stair and over Kagari's room
    c.coll(-4.9, -4.1, -.6, -8.9, CH, UF); c.coll(-.6, -.1, SX0, -8.9, CH, UF); c.coll(SX0, -.1, 4.9, SZ0, CH, UF);
    for (let x = -4.9; x < -.6; x += .48) c.coll(x, -.1, x + .48, -4.1, 3.79 + .2*(x + .6), 4.1 + .2*(x + .6)); // the sloped ceiling over Kagari's room c.coll(SX0, SZ1, 4.9, -8.9, CH, UF);
    // the left lean-to over Kagari's room, the engawa and the kitchen, falling to the garden
    { const s = c.sub(mat(-.6, 0, -4.5, -Math.PI/2)); slope(s, 10.0, 5.0, 3.9, 2.9, RC, [1.0, 3.8, .9, 4.25], "#a07c56"); }
    // Kagari's room opens to the roof: boards on the slope, a big roof window over the futon and the engawa, a purlin and two rafters, plaster up to the slope front and back
    { const und = x => 3.81 + .2*(x + .6), top = x => und(x) + .07, ang = Math.atan(.2);
      const tri = (z, t, col, sf) => { const sh = new THREE.Shape(); sh.moveTo(-4.93, CH); sh.lineTo(-.6, CH); sh.lineTo(-.6, top(-.6)); sh.lineTo(-4.93, top(-4.93)); sh.closePath();
        c.geo(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), col, "", sf, mat(0, 0, z - t/2)); };
      tri(-.075, .15, OUTL, S.boards); tri(-.165, .01, PL, S.plaster); tri(-4.1, .1, PL, S.plaster);
      for (const x of [-1.05]) rb("#7a5638", "", S.wood, x - .06, x + .06, -.17, -4.05, und(x) - .14, und(x) + .01);
      for (const z of [-.42, -3.82]) box("#7a5638", "", S.wood, -2.75, und(-2.75) - .05, z, 4.3/Math.cos(ang), .1, .08, 0, 0, ang);
      for (const x of [-1.5, -4.85]) rb("#c8a878", "", S.wood, x - .03, x + .03, -.7, -3.5, und(x) - .12, und(x) + .02);
      for (const z of [-.7, -3.5]) box("#c8a878", "", S.wood, -3.175, und(-3.175) - .05, z, 3.4, .14, .05, 0, 0, ang); }
    // the front lean-to over the genkan and the living room, falling to the street
    { const s = c.sub(mat(2.2, 0, -2.0)); slope(s, 5.9, 2.75, 3.22, 2.78, RC); rb(OUTU, "", S.plaster, -.68, -.52, .75, -2.0, CH, 3.9); }
    if (up){ // the gable: ridge along the room, the skylight over the bed in the street slope, plaster gable ends
      const xm = 2.15, w = 5.65 + .7, zr = -5.45, L = 3.45 + .65, yr = UH + .05 + 3.45*Math.tan(.45), yl = yr - L*Math.tan(.45);
      slope(c.sub(mat(xm, 0, zr)), w, L, yr, yl, RC, [-2.63, -1.57, 1.45, 2.75], "#b08a62"); slope(c.sub(mat(xm, 0, zr, Math.PI)), w, L, yr, yl, RC, null, "#b08a62");
      rb(shade(RC, .85), "s", S.tiles, xm - w/2, xm + w/2, zr + .25, zr - .25, yr, yr + .2); c.geo(gCyl(.13, .13, w, 8), RC, "s", S.tiles, mat(xm, yr + .28, zr, 0, 0, Math.PI/2));
      for (const x of [-.6, 4.925]) c.geo(T.gGable(6.9, yr - UH - .05, .15), OUTU, "", S.plaster, mat(x, UH + .05, -2.0));
      rb("#b08a62", "", S.wood, -.55, 4.85, zr + .06, zr - .06, yr - .35, yr - .2); // the ridge beam inside
      // glow stars on the sloped ceiling over her bed
      const ys = s => yr - .12 - s*Math.tan(.45); [[1.0, -3.1], [1.5, -3.7], [1.2, -4.4], [2.0, -2.8], [2.4, -3.9], [3.0, -3.2], [2.6, -4.6], [.4, -6.6], [1.8, -7.1], [2.9, -6.4], [3.2, -7.8], [1.1, -8.0]].forEach(([x, z], i) => {
        const s = Math.abs(z - zr); c.lampG(U1, mat(x, ys(s) - .02, z, i*.7, z > zr ? -.45 : .45, 0, .07, .006, .07), "#d8ffb8"); });
    }
  }

  /* ---- the plot: the block wall with the gate, the nameplate, the carport, the side garden ---- */
  const bw = (x0, x1, z0, z1, h = 1.25) => { rb("#b7b2a6", "", S.concrete, x0, x1, z0, z1, 0, h); rb("#c5c0b4", "", S.concrete, x0 - .01, x1 + .01, z0 + .01, z1 - .01, h, h + .05); c.coll(Math.min(x0, x1), Math.max(z0, z1), Math.max(x0, x1), Math.min(z0, z1), 0, h + .1);
    for (let y = .2; y < h; y += .2) rb("#a9a499", "", S.concrete, x0 - .005, x1 + .005, z0 + .005, z1 - .005, y, y + .012); };
  bw(-7, 3.05, 2.45, 2.25); bw(4.55, 5.15, 2.45, 2.25); bw(-7.1, -6.9, 2.45, -12); bw(8.4, 8.6, 2.45, -12); bw(-7.1, 8.6, -11.9, -12.1);
  c.geo(blk(10.0, .6, .55, .4), "#3f5a2c", "", S.foliage, mat(-2.0, 1.55, 2.35)); c.geo(blk(.55, .55, 14, .4), "#3a5428", "", S.foliage, mat(-7.0, 1.5, -4.8));
  for (const x of [3.0, 4.6]) rb("#9a958a", "", S.concrete, x - .13, x + .13, 2.48, 2.22, 0, 1.45);
  c.sign("homePlate", 4.6, 1.15, 2.49, .26, .1); rb("#4a6a5a", "s", S.paint, 4.48, 4.72, 2.5, 2.62, .75, 1.0); // the nameplate (a proposal) and the post box
  rb("#3c3e40", "m", S.metal, 2.85, 2.9, 2.2, .9, .08, 1.08); for (let z = 2.1; z > .95; z -= .11) rb("#3c3e40", "m", S.metal, 2.86, 2.89, z, z - .025, .1, 1.05); // the gate, swung open against the wall
  for (const [x, z] of [[3.8, 1.6], [3.85, .8]]) cyl(.32, .34, .06, "#9b958a", "", S.paving, x, .03, z); surf(3.4, 2.45, 4.3, 0, () => 0);
  c.hydrangea(1.4, 1.2, .8); c.pot(-1.2, 1.4, 1.0); c.pot(-.6, 1.6, .8);
  // the carport where the hatchback lives, empty while it's out: posts, a clear roof, an oil stain, a spare wheel, the fuel can, a bicycle
  rb("#8f8b84", "", S.concrete, 5.15, 8.4, 2.45, -4.8, 0, .06);
  for (const [x, z] of [[5.3, 2.2], [8.25, 2.2], [5.3, -4.6], [8.25, -4.6]]){ rb("#c8c8c4", "m", S.metal, x - .05, x + .05, z + .05, z - .05, 0, 2.5); c.coll(x - .08, z + .08, x + .08, z - .08, 0, 2.6); }
  rb("#c8c8c4", "m", S.metal, 5.2, 8.35, 2.25, 2.15, 2.45, 2.55); rb("#c8c8c4", "m", S.metal, 5.2, 8.35, -4.55, -4.65, 2.45, 2.55); rb("#d8e6e6", "g", S.plastic, 5.1, 8.5, 2.5, -4.9, 2.55, 2.58);
  c.geo(gCyl(.55, .55, .004, 18), "#1a1a1a", "s", S.paint, mat(6.8, .065, -1.4, 0, 0, 0, 1, 1, .7)); c.geo(gCyl(.3, .3, .004, 14), "#1a1a1a", "s", S.paint, mat(6.5, .065, .6));
  c.geo(gK("TorusGeometry", .29, .1, 8, 18), "#1c1c1c", "", S.rubber, mat(8.2, .4, -2.6, Math.PI/2)); rb("#b83a2a", "s", S.metal, 8.0, 8.32, -3.4, -3.62, .06, .5); rb("#2a2a2a", "m", S.metal, 8.12, 8.2, -3.45, -3.57, .5, .56); c.coll(7.9, -2.2, 8.4, -3.7, 0, .8);
  c.bike(5.9, -3.9, Math.PI/2, "#2a4a6a"); c.coll(5.5, -3.3, 6.3, -4.5, 0, 1.1);
  // the side garden off the engawa: gravel, the drying poles, a clipped tree, a stone lantern, pots
  rb("#a8a294", "", S.ballast, -6.9, -5.0, 2.2, -11.9, 0, .04);
  for (const z of [-5.0, -8.0]){ cyl(.03, .03, 1.9, "#c8c8c8", "m", S.metal, -6.4, .95, z); c.coll(-6.5, z + .1, -6.3, z - .1, 0, 2); } cyl(.015, .015, 3.1, "#c8c8c8", "m", S.metal, -6.4, 1.85, -6.5, Math.PI/2);
  gardenTree(c, -6.2, 1.2, .95); { const sl = c.pt(-6.3, 0, -10.6); stoneLantern(sl.x, sl.z, c.ry, .55, 0); } c.pot(-5.4, -.6, .9); c.pot(-5.45, -9.4, 1.1);

  /* ---- the second pass: the frame of the house showing inside, the light, and more of the two of them ---- */
  // posts at the corners of the rooms, dark and a little proud of the plaster; the rail along the tatami rooms at door height
  for (const [x, z] of [[2.6, -.15], [2.6, -1.6], [2.6, -5.0], [2.6, -6.6], [2.6, -8.85], [-.6, -.15], [-.6, -4.1], [-.6, -5.0], [-3.95, -.15], [-3.95, -4.1], [-4.85, -.15], [-4.85, -4.1], [-4.85, -8.85], [-4.85, -5.0], [4.85, -.15], [4.85, -8.85], [3.75, -3.3], [3.75, -6.6]])
    rb("#5a3e2a", "", S.wood, x - .065, x + .065, z + .065, z - .065, FL, CH);
  const rail = (x0, x1, z0, z1) => rb("#6a4a32", "", S.wood, x0, x1, z0, z1, FL + 1.93, FL + 2.03);
  rail(-3.95, -.6, -.15, -.21); rail(-3.95, -.6, -4.04, -4.1 + .04 - .1); rail(-.66, -.6, -.15, -4.1); rail(-.6, 2.6, -.15, -.21); rail(-.6, 2.6, -4.94, -5.0); rail(-.54, -.6, -.15, -5.0); rail(2.54, 2.6, -.15, -5.0);
  // skirting boards in the rooms with wooden floors
  const skirt = (x0, x1, z0, z1, y) => rb("#5e4330", "", S.wood, x0, x1, z0, z1, y, y + .07);
  skirt(-4.85, 2.54, -8.77, -8.8, FL); skirt(-4.82, -4.79, -5.0, -8.85, FL); skirt(2.54, 2.57, -5.0, -8.85, FL); skirt(2.66, 2.69, -1.6, -6.6, FL); skirt(4.79, 4.82, -1.6, -6.6, FL);
  if (up){ skirt(-.55, 4.85, -8.79, -8.82, UF); skirt(-.55, -.52, -2.15, -8.85, UF); skirt(-.55, 3.8, -2.15, -2.18, UF); }
  // a shoji screen slid right back beside Kagari's street window, so the glass is clear, a sudare blind rolled up over the living room's
  { const x0 = -4.0, x1 = -3.52, z = -.23, y0 = FL + .8, y1 = FL + 1.85; rb("#f2ecdc", "", S.cloth, x0, x1, z, z - .02, y0, y1); for (const x of [x0, x1]) rb("#c9ae84", "", S.wood, x - .02, x + .02, z + .01, z - .03, y0, y1);
    for (let x = x0 + .25; x < x1 - .05; x += .25) rb("#c9ae84", "", S.wood, x - .008, x + .008, z + .005, z - .025, y0, y1); for (let y = y0 + .3; y < y1 - .05; y += .3) rb("#c9ae84", "", S.wood, x0, x1, z + .005, z - .025, y - .008, y + .008); }
  cyl(.06, .06, 2.4, "#b89a62", "", S.wood, 1.0, FL + 1.78, -.24, 0, Math.PI/2);
  // the living room: a photograph of Haru on the chest (a proposal: his glasses are the ones Kagari wears now)
  { const pf = c.sub(mat(-.42, FL + 1.06, -.95, Math.PI/2)); pf.geo(U1, "#2a2622", "s", S.wood, mat(0, 0, -.012, 0, 0, 0, .135, .17, .02)); pf.sign("homePhoto", 0, 0, 0, .12, .15); pf.geo(U1, "#2a2622", "", S.wood, mat(0, -.07, -.04, 0, .5, 0, .03, .12, .01)); }
  // the kitchen: a pendant over the low table, the fridge's door light and its notes, two lunch boxes drying, the pans, the cutting board, a clock
  cyl(.004, .004, .7, "#2a2a2a", "", S.cloth, .9, CH - .35, -7.0); c.geo(gK("ConeGeometry", .24, .2, 20, 1, true), "#c87a3a", "s", S.enamel, mat(.9, CH - .78, -7.0)); c.lampG(gK("SphereGeometry", .07, 10, 8), mat(.9, CH - .86, -7.0), "#ffd9a0"); lamp(.9, CH - .95, -7.0, "#ffd8a0", 4);
  c.lampG(U1, mat(-.66, FL + 1.55, -8.22, 0, 0, 0, .006, .012, .04), "#8ad0ff");
  c.sub(mat(-.95, FL + .8, -8.196, 0)).sign("homeNote", 0, 0, 0, .11, .085);
  for (const [dx, col] of [[-.1, "#2c3a5c"], [.1, "#3a3a3a"]]){ rb(col, "s", S.plastic, -1.64 + dx - .09, -1.64 + dx + .09, -8.26, -8.36, FL + .86, FL + .92); rb(shade(col, 1.3), "s", S.plastic, -1.64 + dx - .09, -1.64 + dx + .09, -8.26, -8.36, FL + .92, FL + .94); }
  rb("#3a3a3a", "m", S.metal, -2.15, -1.4, -8.83, -8.85, FL + 1.38, FL + 1.4); for (const [x, r, col] of [[-2.0, .09, "#5a5a5a"], [-1.62, .08, "#b8683a"]]){ cyl(r, r*.9, .08, col, "m", S.metal, x, FL + 1.22, -8.78, Math.PI/2); }
  rb("#d8c49a", "", S.wood, -3.75, -3.35, -8.3, -8.55, FL + .86, FL + .885);
  c.geo(gCyl(.13, .13, .03, 20), "#f2ede0", "s", S.enamel, mat(-1.0, FL + 1.98, -8.83, 0, Math.PI/2)); rb("#2a2a2a", "", S.paint, -1.01, -.99, -8.79, -8.8, FL + 1.93, FL + 2.03);
  // the genkan: his Halcyon work jacket on a hook by the door, the house keys on the rail, a mat on the step, a shoehorn
  cyl(.01, .01, .1, "#b8a060", "m", S.metal, 2.72, 1.95, -.7, 0, Math.PI/2); c.geo(blk(.07, .7, .46, .25), "#1f2a36", "", S.denim, mat(2.71, 1.56, -.7)); rb("#c9a54a", "", S.paint, 2.745, 2.755, -.5, -.9, 1.68, 1.72); rb("#c9a54a", "", S.paint, 2.75, 2.76, -.58, -.66, 1.76, 1.82);
  c.geo(gK("TorusGeometry", .02, .004, 6, 12), "#c8c8c8", "m", S.metal, mat(4.83, 1.47, -1.25, Math.PI/2)); for (const dz of [-.015, .015]) rb("#b8a060", "m", S.metal, 4.825, 4.835, -1.25 + dz - .006, -1.25 + dz + .006, 1.38, 1.45); c.geo(gK("SphereGeometry", .014, 8, 6), "#e8706a", "s", S.plastic, mat(4.83, 1.37, -1.23));
  rb("#8a5a4a", "", S.knit, 3.0, 4.6, -1.68, -2.2, FL, FL + .012); cyl(.012, .02, .5, "#b88a3a", "s", S.plastic, 4.36, GY + .97 + .02, -.27, .1);
  // Kagari's room: a calendar from the garage, the alarm clock by the futon, a phone charging on the floor
  rb("#2a2a2c", "s", S.plastic, -3.5, -3.38, -1.2, -1.25, FL, FL + .09); c.lampG(U1, mat(-3.44, FL + .05, -1.195, 0, 0, 0, .07, .03, .004), "#ff6a4a");
  rb("#1a1a1c", "s", S.plastic, -2.66, -2.58, -2.05, -2.2, FL, FL + .01); cyl(.002, .002, .5, "#e8e8e8", "", S.plastic, -2.4, FL + .003, -2.1, 0, Math.PI/2);
  if (up){ // Mina's room: fairy lights along the front wall, a cork board of photos and notes by the desk, her desk chair, a mirror on the wardrobe
    for (let i = 0; i < 22; i++){ const x = -.4 + i*.2, y = UH - .25 - Math.sin(i*.9)*.05; c.lampG(gK("SphereGeometry", .018, 6, 4), mat(x, y, -2.2), i % 3 ? "#ffe2a8" : "#bfe0ff"); }
    rb("#a88a5a", "", S.wood, -.53, -.5, -6.7, -7.7, UF + .95, UF + 1.6); for (const [z, y, col] of [[-6.85, 1.45, "#f2e27a"], [-7.1, 1.3, "#e8eef4"], [-7.45, 1.45, "#c8d6ec"], [-7.0, 1.1, "#f4c0c8"], [-7.35, 1.08, "#eef0e0"]]) rb(col, "", S.paint, -.5, -.49, z - .08, z + .08, UF + y - .07, UF + y + .07);
    for (const [z, y] of [[-6.85, 1.51], [-7.1, 1.36], [-7.45, 1.51], [-7.0, 1.16], [-7.35, 1.14]]) c.geo(gK("SphereGeometry", .012, 6, 4), "#c0332a", "s", S.plastic, mat(-.485, UF + y, z));
    rb("#e8e4da", "s", S.paint, .2, .6, -5.2, -5.6, UF + .42, UF + .46); for (const [dx, dz] of [[.22, -5.22], [.58, -5.22], [.22, -5.58], [.58, -5.58]]) cyl(.012, .012, .42, "#c8c8c8", "m", S.metal, dx, UF + .21, dz); rb("#e8e4da", "s", S.paint, .56, .6, -5.2, -5.6, UF + .46, UF + .9);
    rb("#cfe0e6", "g", S.plastic, 3.95, 4.3, -3.2, -3.206, UF + .6, UF + 1.6); }
  // outside: downpipes at the front corners, a pot of morning glory climbing a net by the door, the light by the gate
  for (const x of [-4.98, 4.98]) cyl(.04, .04, CH, "#7a786e", "m", S.metal, x, CH/2, .12);
  rb("#4a6a3a", "", S.foliage, 4.62, 4.9, .25, .2, .15, 1.9); cyl(.17, .14, .28, "#8a4a32", "s", S.enamel, 4.76, .14, .35); for (const [y, x] of [[.7, 4.7], [1.1, 4.82], [1.5, 4.68], [1.8, 4.8]]) c.geo(gK("SphereGeometry", .035, 8, 6), "#6a7ad8", "s", S.plastic, mat(x, y, .19));
  c.lampG(gCyl(.06, .06, .12, 10), mat(4.6, 1.52, 2.5), "#ffe2b0"); lamp(4.6, 1.6, 2.8, "#ffdcae", 3);
  T.poi.home = c.pt(3.8, 0, 4.2); T.poi.homeIn = c.pt(3.8, 0, -.8); T.home = { gate: c.pt(3.8, 0, 2.35), stair: c.pt(4.3, 0, -3.0), mina: c.pt(1.6, 0, -5.4) };
  // the rooms, for the room cameras in play mode: [name, x0, z0, x1, z1 (local), floor, ceiling]; the first that holds the player wins
  T.home.rooms = [["the balcony", -.4, -.6, 2.9, -2.0, BY, BY + 2.6], ["Mina's room", -.6, -2.0, 4.9, -8.9, UF, UH - .15], ["Kagari's room", -4.9, -.1, -.6, -4.1, FL, CH - .1],
    ["the living room", -.6, -.15, 2.6, -5.0, FL, CH - .1], ["the kitchen", -4.9, -5.0, 2.6, -8.9, FL, CH - .1], ["the genkan and hall", 2.6, .0, 4.9, -6.6, GY, CH - .1], ["the bathroom", 2.6, -6.6, 4.9, -8.9, FL, CH - .1]]
    .map(([n, x0, z0, x1, z1, y0, y1]) => { const r = c.rect(x0, z0, x1, z1); return { n, x0: r[0], z0: r[1], x1: r[2], z1: r[3], y0: c.gy + y0, y1: c.gy + y1 }; });
};
PLACE.pagoda = () => {
  // the pagoda on the north hill
  { const px = 70, pz = 330, gy = terrain(px, pz) - .2, c = new Ctx(px, pz, .3, gy);
    c.geo(U1, "#8a8378", "", S.stonewall, mat(0, .6, 0, 0, 0, 0, 9, 1.2, 9)); let y = 1.2, w = 6.4;
    for (let k = 0; k < 5; k++){ const hgt = k === 0 ? 3.0 : 2.1; c.geo(U1, "#e8dcc4", "", S.plaster, mat(0, y + hgt/2, 0, 0, 0, 0, w, hgt, w)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.geo(U1, "#7a2e22", "", S.wood, mat(sx*w/2, y + hgt/2, sz*w/2, 0, 0, 0, .25, hgt, .25));
      y += hgt; const rw = w + 3.2; for (let q = 0; q < 4; q++){ const r = c.sub(mat(0, 0, 0, q*Math.PI/2)); r.geo(U1, "#2e3a36", "s", S.tiles, mat(0, y + .5, rw/4 + .2, 0, .42, 0, rw, .22, rw/2 + .4)); r.geo(U1, "#7a2e22", "", S.wood, mat(0, y + .02, rw/2 - .1, 0, 0, 0, rw, .25, .25)); }
      y += .9; w *= .86; }
    c.geo(gCyl(.12, .2, 7, 8), "#6a5a3a", "m", S.metal, mat(0, y + 3.5, 0)); for (let k = 0; k < 7; k++) c.geo(gCyl(.45 - k*.03, .45 - k*.03, .08, 12), "#7a6a3a", "m", S.metal, mat(0, y + 1 + k*.55, 0));
    T.poi.pagoda = { x: px, z: pz - 12 }; T.pagoda = c.pt(0, y + 7, 0); }
};
T.parked = []; T.chimneys = [];

/* ---------- lights along the streets: lantern strings, lantern posts, street lamps, mirrors and stop signs ---------- */
function buildStreetLights(){
  for (let z = -220; z <= -42; z += 10) lanternString(-4.3, z, 4.3, 4.9, 5);
  for (let z = -220; z < 96; z += 14) for (const sx of [-1, 1]){ const x = -150 + sx*4.9, zz = z + (sx > 0 ? 7 : 0); const v = cell(x, zz); if (v === C.WALK) lanternPost(x, zz, sx > 0 ? -Math.PI/2 : Math.PI/2); }
  for (let x = -34; x <= 34; x += 11) for (const z of [-34, .5]) if (cell(x, z) === C.PLAZA) lanternPost(x, z, z < 0 ? 0 : Math.PI);
  for (const r of ROADS){ if (r[4] !== C.ROAD) continue; const w = r[2] - r[0], d = r[3] - r[1], along = w > d; if (r[0] === -153.5) continue;
    const a0 = along ? r[0] : r[1], a1 = along ? r[2] : r[3], half = (along ? d : w)/2, cA = along ? (r[1] + r[3])/2 : (r[0] + r[2])/2;
    let i = 0; for (let a = a0 + 15; a < a1 - 10; a += 34, i++){ const s = i % 2 ? 1 : -1, x = along ? a : cA + s*(half + 2.1), z = along ? cA + s*(half + 2.1) : a; if (cell(x, z) !== C.WALK) continue;
      const near = (along ? [[0, 2], [0, -2]] : [[2, 0], [-2, 0]]).some(([dx, dz]) => cell(x + dx, z + dz) === C.CROSS); if (near) continue;
      streetLamp(x, z, along ? (s > 0 ? Math.PI : 0) : (s > 0 ? -Math.PI/2 : Math.PI/2)); } }
  // lanes meeting roads: a curve mirror on the corner and a stop line sign
  for (const r of ROADS){ if (r[4] !== C.LANE) continue; const w = r[2] - r[0], d = r[3] - r[1], along = w > d; if (along) continue; const cx = (r[0] + r[2])/2;
    for (const [z, s] of [[r[1], 1], [r[3], -1]]){ const out = cell(cx, z - s*1.5); if (out !== C.WALK && out !== C.ROAD) continue;
      curveMirror(r[2] + .6, z + s*.8, s > 0 ? Math.PI*.75 : -Math.PI*.25); stopSign(r[0] - .5, z + s*1.6, s > 0 ? Math.PI : 0); } }
  // a few post boxes, benches and bus stops on the main road
  postBox(-6.2, -34); postBox(48, 4.5); bench(-25, -18, Math.PI/2); bench(25, -18, -Math.PI/2); bench(-25, -8, Math.PI/2); bench(25, -8, -Math.PI/2);
  for (const [x, z, ry] of [[-110, 1.2, 0], [130, 1.2, 0], [-20, 45.0, Math.PI]]){ const c = new Ctx(x, z, ry, groundAt(x, z)); c.geo(gCyl(.04, .04, 2.6, 6), "#9a9a9a", "m", S.metal, mat(0, 1.3, 0));
    c.geo(gCyl(.32, .32, .04, 18), "#f0ede4", "s", S.enamel, mat(0, 2.5, 0, 0, Math.PI/2)); c.sign("bus", 0, 2.5, .03, .6, .6); c.geo(gCyl(.2, .26, .1, 12), "#4a4a4a", "", S.concrete, mat(0, .05, 0)); bench(x + 2.4, z, ry, 1.6); }
}

/* ---------- the river: banks, water, bridges with railings and piers ---------- */
T.water = [];
function buildRiver(){
  const X0 = PADDY.x0 - 60, X1 = PADDY.x1 + 60;
  T.water.push({ x0: X0, x1: X1, z0: RIVER.z0 - 3, z1: RIVER.z1 + 3, y: RIVER.y, kind: "river" });
  for (const [z, s] of [[RIVER.z1, 1], [RIVER.z0, -1]]) for (let x = X0; x < X1; x += 32){ const e = Math.min(X1, x + 32), cx = (x + e)/2;
    if (BRIDGES.some(b => Math.abs(b.x - cx) < 1)) {}
    emit(bufOf(tileOf(cx, z), "matte"), U1, mat(cx, (RIVER.bed + .1)/2 + .6, z + s*1.8, 0, s*.62, 0, e - x, .5, 7.6), "#8f8a80", S.concrete, -99);
    slab(x, z + s*5.2 - .4, e, z + s*5.2 + .4, -.3, .3, "#9a958a", S.concrete); }
  for (const b of BRIDGES){ const c = new Ctx(b.x, (RIVER.z0 + RIVER.z1)/2, 0, 0), L = RIVER.z1 - RIVER.z0 + 14;
    c.geo(U1, b.w > 8 ? "#3d3b38" : "#4a4844", "", S.asphalt, mat(0, .2, 0, 0, 0, 0, b.w, .3, L)); c.geo(U1, "#9a958a", "", S.concrete, mat(0, -.3, 0, 0, 0, 0, b.w + .4, .7, L));
    for (const sx of [-1, 1]){ c.geo(U1, "#a8a296", "", S.concrete, mat(sx*(b.w/2 + .1), .55, 0, 0, 0, 0, .3, .7, L)); c.geo(U1, "#b5b0a2", "s", S.metal, mat(sx*(b.w/2 + .1), 1.05, 0, 0, 0, 0, .12, .1, L));
      for (let z = -L/2 + 1; z < L/2; z += 2) c.geo(gCyl(.04, .04, .5, 6), "#b5b0a2", "m", S.metal, mat(sx*(b.w/2 + .1), .95, z));
      c.geo(U1, "#9a958a", "", S.concrete, mat(sx*(b.w/2 + .1), .9, -L/2 + .6, 0, 0, 0, .5, 1.4, .5)); c.geo(U1, "#9a958a", "", S.concrete, mat(sx*(b.w/2 + .1), .9, L/2 - .6, 0, 0, 0, .5, 1.4, .5)); }
    for (const z of [-5.5, 5.5]) c.geo(gCyl(.7, .9, 5, 12), "#8f8a80", "", S.concrete, mat(0, -2.6, z, 0, 0, 0, b.w*.35, 1, 1));
    T.coll.push({ x0: b.x - b.w/2 - .3, z0: RIVER.z0 - 7, x1: b.x - b.w/2 + .05, z1: RIVER.z1 + 7, y0: 0, y1: 1.2 }, { x0: b.x + b.w/2 - .05, z0: RIVER.z0 - 7, x1: b.x + b.w/2 + .3, z1: RIVER.z1 + 7, y0: 0, y1: 1.2 }); }
  T.poi.river = { x: 6, z: RIVER.z1 + 4 };
}

/* ---------- the paddies: fields set between grass ridges, some flooded, some green; farm roads; a few farmhouses ---------- */
function buildPaddies(){
  const Y = PADDY.y, roadX = [0, -150, 190], roadZ = [-340];
  for (const x of roadX) slab(x - 2.2, PADDY.z0, x + 2.2, PADDY.z1, Y - .3, Y + .45, "#8a7f6a", S.ballast);
  for (const z of roadZ) slab(PADDY.x0, z - 2, PADDY.x1, z + 2, Y - .3, Y + .44, "#8a7f6a", S.ballast);
  const fw = 28, fd = 20; let k = 0;
  for (let z = PADDY.z1 - 2; z - fd > PADDY.z0; z -= fd + .8) for (let x = PADDY.x0 + 2; x + fw < PADDY.x1; x += fw + .8){
    const cx = x + fw/2, cz = z - fd/2; if (roadX.some(r => Math.abs(r - cx) < fw/2 + 2.4) || roadZ.some(r => Math.abs(r - cz) < fd/2 + 2.2)) continue;
    k++; const flooded = fbm2(cx*.02, cz*.02) > .52;
    slab(x - .4, z - fd - .4, x + fw + .4, z + .4, Y - .4, Y + .25, "#5f6e36", S.foliage);
    if (flooded){ slab(x, z - fd, x + fw, z, Y - .5, Y + .02, "#4d4a3a", S.ballast); T.water.push({ x0: x, x1: x + fw, z0: z - fd, z1: z, y: Y + .1, kind: "paddy" }); T.fields.push({ x0: x, x1: x + fw, z0: z - fd, z1: z, y: Y + .1 }); }
    else { const g = pick(["#7a9a3c", "#86a442", "#6f8f36", "#90a848"]); slab(x, z - fd, x + fw, z, Y - .5, Y + .42, g, S.foliage); }
  }
  // farmhouses at the paddy edges, a shed, a scarecrow
  for (const [x, z, ry] of [[-300, -282, Math.PI], [120, -282, Math.PI], [330, -400, -Math.PI/2], [-380, -360, Math.PI/2]]){ const c = new Ctx(x, z, ry, Y + .45); slab(x - 9, z - 9, x + 9, z + 9, Y - .3, Y + .45, "#8a7f6a", S.ballast); B.house(c, 10, 12, { set: 1.5 }); }
  for (const [x, z] of [[-60, -300], [240, -380]]){ const c = new Ctx(x, z, rnd()*3, Y + .3); c.geo(gCyl(.04, .04, 1.8, 6), "#5a4632", "", S.wood, mat(0, .9, 0)); c.geo(gCyl(.03, .03, 1.4, 6), "#5a4632", "", S.wood, mat(0, 1.4, 0, 0, 0, Math.PI/2));
    c.geo(U1, "#8a5a3a", "", S.cloth, mat(0, 1.25, 0, 0, 0, 0, .5, .6, .25)); c.geo(gK("ConeGeometry", .45, .25, 12), "#c8b070", "", S.cloth, mat(0, 1.85, 0)); }
  T.poi.paddies = { x: 4, z: -300 };
}
T.fields = [];

/* ---------- the far city across the valley: towers with window grids, the arched viaduct, the lights at night ---------- */
function buildFar(){
  const fac = (x, z, w, d, h, col) => { const t = tileOf(x, z); emit(bufOf(t, "matte"), U1, mat(x, h/2 - 2, z, 0, 0, 0, w, h, d), col, S.concrete, -99);
    for (const [fx, fz, fw, ry] of [[0, d/2 + .05, w, 0], [0, -d/2 - .05, w, Math.PI], [w/2 + .05, 0, d, Math.PI/2], [-w/2 - .05, 0, d, -Math.PI/2]]){
      const L = mat(x, 0, z, 0).multiply(mat(fx, h/2, fz, ry)); emit(bufOf(t, "win"), gPlane(fw - .6, h - 3), L, pick(["#ffe2b0", "#fff4dc", "#dff0ff", "#ffd8a0"]), 0, -99, { us: fw - .6, vs: h - 3, s0: R(.1, .9), s1: 2 + rnd()*.9 }); } };
  for (let i = 0; i < 520; i++){ const x = R(CITY.x0 + 40, CITY.x1 - 40), z = R(CITY.z0 + 40, CITY.z1 - 40), core = Math.exp(-((x - 1000)**2 + (z + 1150)**2)/2e5);
    const h = 12 + rnd()*30 + core*R(40, 160), w = R(14, 34), d = R(14, 30); fac(x, z, w, d, h, pick(["#8a8c90", "#9a9690", "#7a7e86", "#a8a49c", "#6e727a"]));
    if (core > .4 && chance(.3)){ const t = tileOf(x, z); emit(bufOf(t, "lamp"), U1, mat(x, h - 1.5, z, 0, 0, 0, .6, .6, .6), "#ff3a2a", 0, -99); } }
  // the viaduct: concrete arches carrying a second line from the paddies to the city
  for (let x = 440; x < 1300; x += 18){ const z = TK.lerp(-560, -900, clamp((x - 440)/700, 0, 1)), y = 14, t = tileOf(x, z), gy = terrain(x, z);
    emit(bufOf(t, "matte"), U1, mat(x, (y + gy)/2, z, 0, 0, 0, 2.2, y - gy, 7), "#a8a296", S.concrete, -99);
    emit(bufOf(t, "matte"), U1, mat(x + 9, y + .6, z, 0, 0, 0, 18, 1.4, 8), "#b5b0a2", S.concrete, -99);
    const arch = gK("TorusGeometry", 7.8, .7, 6, 14, Math.PI); emit(bufOf(t, "matte"), arch, mat(x + 9, y - 7.8, z, 0, 0, 0, 1, 1, 4.8), "#a8a296", S.concrete, -99);
    if ((x/18) % 4 < 1) emit(bufOf(t, "lamp"), U1, mat(x, y + 2.4, z + 3.6, 0, 0, 0, .3, .3, .3), "#ffd9a0", 0, -99); }
  T.poi.viaduct = { x: 340, z: -430 };
}

/* ============================================================
   TERRAIN: a fine mesh around town and a coarse one out to the mountains. Grass, bare earth on the steep parts, rock up high.
============================================================ */
const NEAR = { x0: -HALF - 200, x1: HALF + 200, z0: -560, z1: 640, step: 4 }; T.NEAR = NEAR;
function hAt(x, z){ // the terrain mesh height: under the plates where the town is, the land elsewhere
  if (inG(x, z) && grid[gi(x, z)] !== C.OUT) return lvl[gi(x, z)] - .7;
  if (x > PADDY.x0 - 1 && x < PADDY.x1 + 1 && z > PADDY.z0 - 1 && z < PADDY.z1 + 1) return PADDY.y - .5;
  return terrain(x, z); }
T.hAt = hAt;
function terrainColor(x, y, z, slope){ const n = fbm2(x*.03, z*.03), n2 = fbm2(x*.2 + 7, z*.2), c = new THREE.Color();
  const grass = new THREE.Color().setHSL(.21 + n*.05, .32 + n2*.12, .22 + n*.08), earth = new THREE.Color("#6a5a44"), rock = new THREE.Color("#7a766c"), dry = new THREE.Color("#8a8250");
  c.copy(grass); if (n2 > .62) c.lerp(dry, (n2 - .62)*1.6); c.lerp(earth, sm(.45, .8, slope)); c.lerp(rock, Math.max(sm(.75, 1.1, slope), sm(160, 260, y)*.7));
  if (y < -1.5 && z < RIVER.z1 + 8 && z > RIVER.z0 - 8) c.lerp(new THREE.Color("#4a4636"), .7);
  return c; }
function gridMesh(X0, X1, Z0, Z1, step, H, skip){ const nx = Math.round((X1 - X0)/step) + 1, nz = Math.round((Z1 - Z0)/step) + 1, P = new Float32Array(nx*nz*3), Cc = new Float32Array(nx*nz*3), M = new Float32Array(nx*nz*3), I = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++){ const x = X0 + i*step, z = Z0 + j*step, k = (j*nx + i)*3, y = H(x, z); P[k] = x; P[k + 1] = y; P[k + 2] = z; }
  const N = new Float32Array(nx*nz*3);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++){ const k = (j*nx + i)*3, yl = P[(j*nx + Math.max(0, i - 1))*3 + 1], yr = P[(j*nx + Math.min(nx - 1, i + 1))*3 + 1], yd = P[(Math.max(0, j - 1)*nx + i)*3 + 1], yu = P[(Math.min(nz - 1, j + 1)*nx + i)*3 + 1];
    const v = new V3(yl - yr, 2*step, yd - yu).normalize(); N[k] = v.x; N[k + 1] = v.y; N[k + 2] = v.z; const slope = Math.sqrt(1 - v.y*v.y)/Math.max(.05, v.y);
    const c = terrainColor(P[k], P[k + 1], P[k + 2], slope).convertSRGBToLinear(); Cc[k] = c.r; Cc[k + 1] = c.g; Cc[k + 2] = c.b; M[k] = S.foliage; M[k + 1] = 0; M[k + 2] = 0; }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++){ const a = j*nx + i, b = a + 1, c = a + nx, d = c + 1; if (skip && skip(P[a*3], P[a*3 + 2], P[d*3], P[d*3 + 2])) continue; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(Cc, 3)); g.setAttribute("aMat", new THREE.BufferAttribute(M, 3));
  g.setIndex(I); g.computeBoundingSphere(); return g; }
function buildTerrain(){
  // the near land is cut into strips so each can be culled
  const parts = [], SZ = 160;
  for (let z = NEAR.z0; z < NEAR.z1; z += SZ) for (let x = NEAR.x0; x < NEAR.x1; x += SZ) parts.push(gridMesh(x, Math.min(NEAR.x1, x + SZ), z, Math.min(NEAR.z1, z + SZ), NEAR.step, hAt));
  const far = gridMesh(-3600, 3600, -3600, 3600, 48, (x, z) => { const inside = x > NEAR.x0 + 8 && x < NEAR.x1 - 8 && z > NEAR.z0 + 8 && z < NEAR.z1 - 8; return terrain(x, z) - (inside ? 4 : x > NEAR.x0 - 40 && x < NEAR.x1 + 40 && z > NEAR.z0 - 40 && z < NEAR.z1 + 40 ? 1.2 : 0); },
    (ax, az, bx, bz) => ax > NEAR.x0 + 8 && bx < NEAR.x1 - 8 && az > NEAR.z0 + 8 && bz < NEAR.z1 - 8);
  T.terrainGeos = { near: parts, far }; }

/* ---------- forests on the hills: cedar on the high slopes, broadleaf lower down, in chunks so they cull ---------- */
function treeGeo(kind, lod){ const parts = [], add = (g, col, surf, M) => { g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(M); const n = g.attributes.position.count, c = new Float32Array(n*3), m = new Float32Array(n*3), cc = lin(col);
    for (let i = 0; i < n; i++){ c[i*3] = cc.r; c[i*3 + 1] = cc.g; c[i*3 + 2] = cc.b; m[i*3] = surf; } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("aMat", new THREE.BufferAttribute(m, 3)); g.deleteAttribute("uv"); parts.push(g); };
  if (lod){ add(gK("ConeGeometry", 2.4, 9, 6), kind === "cedar" ? "#ffffff" : "#ffffff", S.foliage, mat(0, 5, 0)); }
  else if (kind === "cedar"){ add(gK("CylinderGeometry", .14, .26, 4, 5), "#3a2c22", S.wood, mat(0, 2, 0)); for (let k = 0; k < 3; k++) add(gK("ConeGeometry", 2.0 - k*.5, 3.6, 7), k % 2 ? "#e8f0e4" : "#ffffff", S.foliage, mat(0, 3.6 + k*2.2, 0, k)); }
  else { add(gK("CylinderGeometry", .16, .26, 3.4, 5), "#3e3024", S.wood, mat(0, 1.7, 0, 0, 0, .05)); for (let k = 0; k < 4; k++){ const a = k*1.9; add(gK("IcosahedronGeometry", 1.6 - k*.12, 0), k % 2 ? "#f0f4ea" : "#ffffff", S.foliage, mat(Math.cos(a)*.9*(k > 0), 3.8 + k*.55, Math.sin(a)*.9*(k > 0), a)); } }
  const g = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeBufferGeometries(parts) : merge(parts); g.computeVertexNormals(); return g; }
function merge(parts){ let n = 0; for (const p of parts) n += p.attributes.position.count; const out = new THREE.BufferGeometry(); for (const k of ["position", "normal", "color", "aMat"]){ const a = new Float32Array(n*3); let o = 0; for (const p of parts){ a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return out; }
T.forest = [];
function buildForest(){
  const chunks = new Map(), put = (x, z, kind, lod, s, col) => { const key = Math.floor(x/200) + "," + Math.floor(z/200) + kind + lod; let ch = chunks.get(key); if (!ch){ ch = { kind, lod, list: [] }; chunks.set(key, ch); } ch.list.push([x, z, s, col]); };
  const ok = (x, z) => { if (inG(x, z) && grid[gi(x, z)] !== C.OUT) return false; if (x > PADDY.x0 - 6 && x < PADDY.x1 + 6 && z > PADDY.z0 - 6 && z < PADDY.z1 + 8) return false;
    if (z > RIVER.z0 - 10 && z < RIVER.z1 + 4 && Math.abs(x) < 560) return false; if (Math.abs(z - RAIL.zc) < 16) return false; if (dRect(x, z, CITY) < 10) return false; if (x > 50 && x < 92 && z > 312 && z < 350) return false; return true; };
  const colOf = (kind, n) => { const c = new THREE.Color(kind === "cedar" ? "#2c4228" : "#3f5e2c"); c.offsetHSL((n - .5)*.05, (n - .5)*.15, (n - .5)*.08); if (kind !== "cedar" && n > .7) c.lerp(new THREE.Color("#7a6a2c"), .35); return c; };
  for (let z = -1100; z < 1500; z += 6.5) for (let x = -1400; x < 1400; x += 6.5){ const far = Math.abs(x) > 700 || z > 900 || z < -620; if (far && ((Math.round(x/6.5) + Math.round(z/6.5)*3) % 5)) continue;
    const jx = x + (vn(x*.7, z*.7) - .5)*6, jz = z + (vn(x*.7 + 9, z*.7) - .5)*6; if (!ok(jx, jz)) continue; const y = terrain(jx, jz); if (y < 1.2) continue;
    const dens = fbm2(jx*.008, jz*.008) + sm(0, 60, y)*.25 - .3; if (vn(jx*.5, jz*.5) > dens + .25) continue;
    const kind = y > 45 || fbm2(jx*.02 + 4, jz*.02) > .55 ? "cedar" : "broad", n = vn(jx*.3, jz*.3), s = .8 + n*.7 + sm(40, 200, y)*.3;
    put(jx, jz, kind, far, s, colOf(kind, n)); }
  T.forestChunks = [...chunks.values()]; }

/* ---------- the small things: what collects at the foot of every wall and along the kerbs ---------- */
// weeds in the joints, pots on the doorsteps, crates and buckets outside the shops, a closed umbrella against a wall,
// a menu board on the shopping street, bags at the collection points. Nothing here blocks the way.
T.small = {};
function buildSmall(){
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], greens = ["#4f7a34", "#5a8a3a", "#6a8a3a", "#3f6a2c", "#7a8a44"];
  const weeds = (c, n = 5, s = 1) => { for (let k = 0; k < n; k++) { const r = (.6 + rnd()*.8)*s; c.geo(gK("IcosahedronGeometry", .1, 0), pick(greens), "", S.foliage, mat((rnd() - .5)*.5*s, .03*s, (rnd() - .2)*.18*s, rnd()*3, 0, 0, r, r*(.55 + rnd()*.6), r)); } };
  const crate = (c, x, y, z, col) => { c.geo(U1, col, "s", S.plastic, mat(x, y + .15, z, 0, 0, 0, .46, .3, .34)); c.geo(U1, "#1d1a18", "", S.plastic, mat(x, y + .295, z, 0, 0, 0, .4, .012, .28));
    for (const sx of [-1, 1]) c.geo(U1, "#1d1a18", "", S.plastic, mat(x + sx*.231, y + .22, z, 0, 0, 0, .005, .07, .16)); };
  const items = {
    weeds: c => weeds(c, 4 + Math.floor(rnd()*5)),
    pots: c => { const n = 1 + Math.floor(rnd()*3); for (let k = 0; k < n; k++) c.pot((k - (n - 1)/2)*.42, .05 + rnd()*.1, .7 + rnd()*.6); },
    crates: c => { const col = pick(["#e8b830", "#c8352a", "#2a5aa8", "#3a7a4a"]), n = 1 + Math.floor(rnd()*4); for (let k = 0; k < n; k++) crate(c, (k % 2)*.5 - .25, Math.floor(k/2)*.3, .1, k === 3 ? pick(["#e8b830", "#c8352a"]) : col); },
    bucket: c => { const col = pick(["#c8352a", "#2a5aa8", "#8a8a84", "#e0d6b8"]); c.geo(gCyl(.15, .12, .28, 12, true), col, "s", S.plastic, mat(0, .14, .12)); c.geo(gCyl(.12, .12, .01, 12), "#3a3a3a", "", S.plastic, mat(0, .02, .12));
      c.geo(gK("TorusGeometry", .14, .008, 4, 12, Math.PI), "#6a6a6a", "m", S.metal, mat(0, .28, .12, 0, .3)); if (rnd() < .4) c.geo(gCyl(.012, .012, 1.1, 5), "#a08050", "", S.wood, mat(.25, .55, .05, 0, 0, .18)); },
    umbrella: c => { const col = pick(["#1d1f24", "#2a3a5a", "#7a2a2a", "#e8e6e0", "#3a5a3a"]); c.geo(gK("ConeGeometry", .06, .78, 8), col, "s", S.cloth, mat(0, .48, .07, 0, -.15, 0, 1, 1, 1)); c.geo(gCyl(.008, .008, .12, 5), "#9a9a9a", "m", S.metal, mat(0, .05, .1, 0, -.15)); c.geo(gK("TorusGeometry", .035, .009, 4, 8, Math.PI), "#2a2622", "", S.wood, mat(0, .9, .02, 0, Math.PI/2)); },
    boxes: c => { const n = 2 + Math.floor(rnd()*3); for (let k = 0; k < n; k++) c.geo(U1, pick(["#b08a5a", "#a07a4a", "#c09a6a"]), "", S.cloth, mat((rnd() - .5)*.1, .03 + k*.05, .25, rnd()*.4, 0, 0, .7, .045, .5)); },
    tank: c => { c.geo(gCyl(.22, .24, .5, 12), "#2a6ab0", "s", S.plastic, mat(0, .25, .2)); c.geo(gCyl(.06, .06, .05, 8), "#e8e6e0", "s", S.plastic, mat(.1, .52, .2)); },
    board: c => { const col = pick(["#2a2622", "#3a2c20", "#1d2a24"]); for (const s of [-1, 1]) c.geo(U1, col, "", S.wood, mat(0, .45, .35 + s*.12, s*.22, 0, 0, .5, .9, .03)); c.geo(U1, "#e8e0cc", "", S.paint, mat(0, .5, .35 + .135, .22, 0, 0, .38, .55, .005)); },
    bags: c => { for (let k = 0; k < 3 + Math.floor(rnd()*3); k++) { const r = 1 + rnd()*.4; c.geo(gK("IcosahedronGeometry", .2, 1), pick(["#e8ebe6", "#dfe6ea", "#cfd8d0"]), "s", S.plastic, mat((rnd() - .5)*.8, .17*r, .2 + rnd()*.3, rnd()*3, 0, 0, r, .8*r, r)); }
      c.geo(U1, "#2a6ab0", "", S.cloth, mat(0, .32, .35, 0, 0, 0, 1.1, .005, .7)); },
  };
  const wallPick = street => { const r = rnd(); return street ? (r < .22 ? "crates" : r < .4 ? "pots" : r < .55 ? "board" : r < .68 ? "bucket" : r < .8 ? "umbrella" : r < .9 ? "boxes" : "weeds")
    : (r < .42 ? "weeds" : r < .64 ? "pots" : r < .72 ? "bucket" : r < .79 ? "umbrella" : r < .85 ? "crates" : r < .9 ? "boxes" : r < .95 ? "tank" : "bags"); };
  for (let z = GZ0 + 1; z < GZ1 - 1; z++) for (let x = GX0 + 1; x < GX1 - 1; x++){ const v = grid[gi(x, z)]; if (v !== C.WALK && v !== C.STREET && v !== C.LANE) continue;
    let d = null; for (const q of D){ const n = grid[gi(x + q[0], z + q[1])]; if (n === C.BLD || n === C.LOT){ d = q; break; } }
    if (d){ if (rnd() > (v === C.STREET ? .16 : v === C.LANE ? .045 : .055)) continue;
      const px = x + .5 + d[0]*.32, pz = z + .5 + d[1]*.32, ry = Math.atan2(-d[0], -d[1]); const c = new Ctx(px, pz, ry, groundAt(px, pz));
      const it = wallPick(v === C.STREET); items[it](c); T.small[it] = (T.small[it] || 0) + 1; continue; }
    // the kerb: weeds where the joints have opened, now and then
    if (v === C.WALK && rnd() < .012){ let k = null; for (const q of D) if (grid[gi(x + q[0], z + q[1])] === C.ROAD || grid[gi(x + q[0], z + q[1])] === C.LANE){ k = q; break; }
      if (k){ const px = x + .5 + k[0]*.42, pz = z + .5 + k[1]*.42, c = new Ctx(px, pz, Math.atan2(-k[0], -k[1]), groundAt(px, pz)); weeds(c, 3 + Math.floor(rnd()*3), .8); T.small.kerb = (T.small.kerb || 0) + 1; } }
  } }

// Version 6 street life: parked scooters, utility cabinets, rubbish points under their green nets. Its own random stream, so nothing
// placed before it moves
function buildStreetLife(){ let sd = 0x5eed6; const r = () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let q = Math.imul(sd ^ sd >>> 15, 1 | sd); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0)/4294967296; };
  const pk = a => a[Math.floor(r()*a.length)], D = [[1, 0], [-1, 0], [0, 1], [0, -1]], used = new Set(), n = T.street = { scooter: 0, cabinet: 0, rubbish: 0 };
  const scooter = c => { const col = pk(["#e8e4da", "#c8352a", "#2a4a7a", "#3a6a5a", "#e0b030", "#1d1f24"]), z = .42;
    for (const x of [-.6, .6]){ c.geo(gK("TorusGeometry", .2, .065, 8, 16), "#151515", "", S.rubber, mat(x, .27, z)); c.geo(gCyl(.1, .1, .1, 10), "#9a9c9e", "m", S.metal, mat(x, .27, z, 0, Math.PI/2)); }
    c.geo(blk(.9, .26, .34, .45), col, "s", S.paint, mat(-.05, .5, z)); c.geo(blk(.5, .1, .3, .45), "#1d1d1f", "s", S.leather, mat(-.2, .7, z)); c.geo(blk(.22, .46, .3, .45), col, "s", S.paint, mat(.46, .62, z, 0, 0, -.25));
    c.geo(gCyl(.02, .02, .58, 6), "#2a2a2a", "m", S.metal, mat(.56, .98, z, 0, Math.PI/2)); c.geo(blk(.12, .1, .14, .5), "#e8e6de", "s", S.plastic, mat(.66, .86, z)); c.lampG(U1, mat(.725, .86, z, 0, 0, 0, .01, .06, .08), "#fff4d8");
    if (r() < .5) c.geo(U1, "#3a3a3a", "m", S.metal, mat(.7, .74, z, 0, 0, 0, .26, .2, .3)); c.geo(gCyl(.012, .012, .3, 5), "#3a3a3a", "m", S.metal, mat(-.1, .15, z + .16, 0, 0, .5));
    c.coll(-.85, z - .3, .85, z + .3); n.scooter++; };
  const cabinet = c => { c.geo(U1, "#9a9a92", "", S.concrete, mat(0, .05, .3, 0, 0, 0, .8, .1, .5)); c.geo(blk(.66, 1.2, .38, .2), pk(["#a8ada8", "#b8b4a4", "#8a9a8a"]), "s", S.paint, mat(0, .7, .3));
    for (let k = 0; k < 4; k++) c.geo(U1, "#6a6e6a", "", S.metal, mat(0, .25 + k*.05, .495, 0, 0, 0, .4, .015, .01)); c.geo(U1, "#e8d040", "", S.paint, mat(.18, 1.05, .495, 0, 0, 0, .14, .12, .005)); c.geo(U1, "#f2f0e8", "", S.paint, mat(-.15, .85, .495, 0, 0, 0, .18, .1, .005));
    c.coll(-.4, .05, .4, .55); n.cabinet++; };
  const rubbish = c => { for (let k = 0; k < 5 + Math.floor(r()*4); k++){ const s = .9 + r()*.5; c.geo(gK("IcosahedronGeometry", .22, 1), pk(["#e8ebe6", "#dfe6ea", "#e8e0c8", "#cfd8d0"]), "s", S.plastic, mat((r() - .5)*1.1, .18*s, .3 + r()*.35, r()*3, 0, 0, s, .8*s, s)); }
    c.geo(blk(1.5, .5, .9, .6), "#2f6a3a", "", S.cloth, mat(0, .24, .45, 0, 0, 0, 1, 1, 1)); c.geo(gCyl(.025, .025, 1.1, 6), "#6a6a6a", "m", S.metal, mat(.85, .55, .1));
    c.geo(U1, "#f2f0e8", "", S.paint, mat(.85, 1.0, .12, 0, 0, 0, .42, .3, .02)); c.geo(U1, "#2a6a3a", "", S.paint, mat(.85, 1.1, .135, 0, 0, 0, .42, .07, .005)); n.rubbish++; };
  for (let z = GZ0 + 2; z < GZ1 - 2; z += 2) for (let x = GX0 + 2; x < GX1 - 2; x += 2){ const v = grid[gi(x, z)]; if (v !== C.WALK && v !== C.STREET && v !== C.LANE) continue;
    let d = null; for (const q of D){ if (grid[gi(x + q[0], z + q[1])] === C.BLD){ d = q; break; } } if (!d) continue;
    const kind = v === C.LANE ? (r() < .03 ? "rubbish" : r() < .02 ? "scooter" : null) : v === C.STREET ? (r() < .045 ? "scooter" : null) : (r() < .022 ? "scooter" : r() < .012 ? "cabinet" : r() < .006 ? "rubbish" : null);
    if (!kind) continue; const key = Math.floor(x/8) + "," + Math.floor(z/8); if (used.has(key)) continue; used.add(key);
    const px = x + .5 + d[0]*.25, pz = z + .5 + d[1]*.25, c = new Ctx(px, pz, Math.atan2(-d[0], -d[1]), groundAt(px, pz)); ({ scooter, cabinet, rubbish })[kind](c); } }

/* ============================================================
   BUILD: everything in order; the client calls the steps one per frame so the loading line can move.
============================================================ */
T.steps = () => [
  ["Laying the streets", () => { buildGround(); buildEdges(); buildPaint(); }],
  ["Laying the line", () => { buildLine(); buildStation(); buildCrossings(); }],
  ["The shrine and the terrace", () => { buildTerrace(); buildPlaces(); }],
  ["Raising the houses", () => { buildBuildings(); }],
  ["Lamps", () => { buildStreetLights(); }], ["Poles and wires", () => { buildPoles(); }], ["Gardens", () => { buildFill(); }],
  ["The river and the paddies", () => { buildRiver(); buildPaddies(); buildFar(); }],
  ["The hills", () => { buildTerrain(); }],
  ["The forest", () => { buildForest(); buildPaths(); }],
  ["The small things", () => { buildSmall(); buildStreetLife(); }],
];
// walking lines for the crowd and the loops the traffic drives
function buildPaths(){
  for (const r of ROADS){ const w = r[2] - r[0], d = r[3] - r[1], along = w > d, half = (along ? d : w)/2, cA = along ? (r[1] + r[3])/2 : (r[0] + r[2])/2;
    const a0 = (along ? r[0] : r[1]) + 3, a1 = (along ? r[2] : r[3]) - 3, L = lvl[gi(r[0] + .5, r[1] + .5)] || 0;
    const offs = r[4] === C.ROAD ? [-(half + 1.25), half + 1.25] : r[4] === C.STREET ? [-2.2, 0, 2.2] : [-(half - .6)];
    for (const o of offs) for (let a = a0; a < a1; a += 40){ const b = Math.min(a1, a + 40), A = along ? new V3(a, L, cA + o) : new V3(cA + o, L, a), Bp = along ? new V3(b, L, cA + o) : new V3(cA + o, L, b);
      if (cell(A.x, A.z) === C.RAIL || cell(Bp.x, Bp.z) === C.RAIL) continue; T.npcPaths.push({ a: A, b: Bp, kind: r[4] }); } }
  T.npcPaths.push({ a: new V3(-30, 0, -30), b: new V3(30, 0, -30), kind: C.PLAZA }, { a: new V3(-30, 0, -10), b: new V3(30, 0, -10), kind: C.PLAZA }, { a: new V3(0, 0, -34), b: new V3(0, 0, -6), kind: C.PLAZA });
  for (const z of [14.2, 27.2]) T.npcPaths.push({ a: new V3(-40, .95, z), b: new V3(30, .95, z), kind: "platform" });
  const lane = (pts) => T.carLoops.push(pts.map(p => new V3(p[0], 0, p[1])));
  lane([[-(HALF - 4), -70], [HALF - 4, -70], [HALF - 4, -228], [-(HALF - 4), -228]]); lane([[-(HALF - 4), -150], [HALF - 4, -150], [HALF - 4, -70], [-(HALF - 4), -70]]);
  lane([[-150, 6], [-150, 40], [190, 40], [190, 6]]); lane([[-(HALF - 4), 40], [-150, 40], [-150, 6], [-(HALF - 4), 6]]); lane([[190, 6], [190, 40], [HALF - 4, 40], [HALF - 4, 6]]);
  lane([[-150, -228], [-150, 6], [-40.5, 6], [-40.5, -39.5], [40.5, -39.5], [40.5, 6], [190, 6], [190, -228]]);
  lane([[-432, -228], [-432, 40], [-(HALF - 4), 40], [-(HALF - 4), -228]]); lane([[432, -228], [HALF - 4, -228], [HALF - 4, 40], [432, 40]]); // the outer quarters
}
T.build = () => { for (const s of T.steps()) s[1](); };

/* ============================================================
   MATERIALS AND MESHES
============================================================ */
T.U = { uNight: { value: 0 }, uTime: { value: 0 }, uSky: { value: new THREE.Color("#9ab4c8") }, uWetSheen: { value: 0 } };
const winMat = () => { const m = winMat0(); Object.assign(m.uniforms, { uNight: T.U.uNight, uSky: T.U.uSky, uTime: T.U.uTime }); return m; };
const winMat0 = () => new THREE.ShaderMaterial({ fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uNight: { value: 0 }, uSky: { value: new THREE.Color() }, uTime: { value: 0 } }]),
  vertexShader: `attribute vec3 color; attribute vec2 aSeed; varying vec3 vCol; varying vec2 vUv; varying vec2 vSeed; varying vec3 vW; varying vec3 vN;
    #include <fog_pars_vertex>
    void main(){ vCol = color; vUv = uv; vSeed = aSeed; vec4 wp = modelMatrix*vec4(position, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix)*normal); vec4 mvPosition = viewMatrix*wp; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `uniform float uNight; uniform vec3 uSky; uniform float uTime; varying vec3 vCol; varying vec2 vUv; varying vec2 vSeed; varying vec3 vW; varying vec3 vN;
    #include <fog_pars_fragment>
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
    void main(){ vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - max(dot(V, vN), 0.0), 3.0);
      vec3 glass = mix(vec3(.035, .04, .045), uSky*.55, .18 + fr*.6);
      vec3 col;
      if (vSeed.y > 1.5){ // a facade: a grid of windows in metres
        vec2 g = vUv/vec2(3.2, 3.4), c = floor(g), f = fract(g); if (f.x < .14 || f.x > .86 || f.y < .22 || f.y > .82) discard;
        float h = h21(c + vSeed.y*7.0), on = step(h, (vSeed.x*.8 + .1)*smoothstep(.2, .9, uNight)); float blind = step(.6, h21(c*1.7 + 3.0));
        col = mix(glass, vCol*(blind > .5 ? 1.1 : 2.2)*(.7 + .6*h21(c + 9.0)), on);
      } else {
        float lit = step(vSeed.x, uNight*1.05 - .02); float cur = vSeed.y; float edge = min(vUv.x, 1.0 - vUv.x);
        float inCur = step(edge, cur*.32); vec3 room = vCol*(1.5 + .5*vUv.y);
        vec3 day = mix(glass, vCol*.32, inCur*.85) + vec3(.03)*smoothstep(.7, 1.0, vUv.y);
        vec3 night = mix(vec3(.02, .022, .03), mix(room*1.6, vCol*1.0, inCur), lit);
        col = mix(day, night, smoothstep(.15, .85, uNight));
      }
      gl_FragColor = vec4(col, 1.0);
      #include <fog_fragment>
    }` });
const lampMat = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }); m.onBeforeCompile = sh => { sh.uniforms.uNight = T.U.uNight;
  sh.fragmentShader = "uniform float uNight;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb*(.04 + uNight*3.2);"); }; return m; };
T.materials = () => { if (T._mats) return T._mats; const atlas = ATLAS.texture(); atlas.encoding = THREE.sRGBEncoding; atlas.anisotropy = 8;
  const sign = TK.patchMat(new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: .75 }));
  const lit = new THREE.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: .9, roughness: .3 });
  const fenceM = new THREE.MeshStandardMaterial({ map: T.fenceTexture(), alphaTest: .5, side: THREE.DoubleSide, metalness: .6, roughness: .5, color: new THREE.Color("#9aa0a0") });
  T._mats = { matte: TK.M.matte, s: TK.M.satin, m: TK.M.metal, p: TK.M.paint, g: TK.M.glass, gd: TK.M.glassDark, win: winMat(), lamp: lampMat(), sign, lit, fence: fenceM, glow: {} };
  return T._mats; };
const glowMat = key => { const M = T.materials(); if (M.glow[key]) return M.glow[key]; const [hex, k] = key.split(":"); const c = lin(hex).clone().multiplyScalar(+k); return (M.glow[key] = new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); };
T.meshes = () => { const M = T.materials(), root = new THREE.Group(); root.name = "town";
  for (const t of T.tiles.values()){ const g = new THREE.Group(); g.name = "tile " + t.key; root.add(g); { const [i, j] = t.key.split(",").map(Number); g.userData.tile = { x: (i + .5)*TILE, z: (j + .5)*TILE }; }
    for (const [kind, b] of Object.entries(t.b)){ const geo = b.geometry(); if (!geo) continue; const m = new THREE.Mesh(geo, M[kind] || M.matte); m.matrixAutoUpdate = false;
      m.castShadow = !(kind === "win" || kind === "lamp" || kind === "lit"); m.receiveShadow = kind !== "win"; if (kind === "g") m.renderOrder = 3; g.add(m); }
    for (const [key, b] of Object.entries(t.glow)){ const geo = b.geometry(); if (geo){ const m = new THREE.Mesh(geo, glowMat(key)); m.matrixAutoUpdate = false; g.add(m); } } }
  // terrain
  const tm = TK.patchMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }));
  for (const geo of T.terrainGeos.near){ const m = new THREE.Mesh(geo, tm); m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; root.add(m); }
  { const m = new THREE.Mesh(T.terrainGeos.far, tm); m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); }
  // forest
  const fm = TK.patchMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })), geos = {};
  for (const ch of T.forestChunks){ const key = ch.kind + ch.lod, geo = geos[key] || (geos[key] = treeGeo(ch.kind, ch.lod)); const im = new THREE.InstancedMesh(geo, fm, ch.list.length);
    ch.list.forEach(([x, z, s, col], i) => { const y = terrain(x, z) - .2; im.setMatrixAt(i, mat(x, y, z, (x*7.3 + z) % 6.28, 0, 0, s, s*(.9 + ((x*3.1) % 1)*.25), s)); im.setColorAt(i, col.clone().convertSRGBToLinear()); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = !ch.lod; im.receiveShadow = true; root.add(im);
    { const xs = ch.list.map(q => q[0]), zs = ch.list.map(q => q[1]); im.frustumCulled = false; im.userData.chunk = { x: (Math.min(...xs) + Math.max(...xs))/2, z: (Math.min(...zs) + Math.max(...zs))/2, lod: ch.lod }; im.name = "forest"; } }
  return root; };


/* ---------- pieces on their own (the model lab shows these one at a time) ---------- */
// run fn against an empty set of tiles and return what it built as one group; the town itself is left as it was
T.piece = (fn, s = 7) => { const keep = { tiles: T.tiles, coll: T.coll, lamps: T.lamps }; T.tiles = new Map(); T.coll = []; T.lamps = []; seed = s; const root = new THREE.Group();
  try { fn(T); const M = T.materials();
    for (const t of T.tiles.values()){ for (const [kind, b] of Object.entries(t.b)){ const geo = b.geometry(); if (!geo) continue; const m = new THREE.Mesh(geo, M[kind] || M.matte);
        m.castShadow = !(kind === "win" || kind === "lamp" || kind === "lit"); m.receiveShadow = kind !== "win"; if (kind === "g") m.renderOrder = 3; root.add(m); }
      for (const [key, b] of Object.entries(t.glow)){ const geo = b.geometry(); if (geo) root.add(new THREE.Mesh(geo, glowMat(key))); } }
  } finally { Object.assign(T, keep); } return root; };
/* ---------- the town's own cars: kei vans, kei trucks, a taxi, a delivery van. Boxy, small, honest. ---------- */
const CSF = TK.SURF || {}, CBOX = new THREE.BoxGeometry(1, 1, 1), CM4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => mat(x, y, z, ry, rx, rz, sx, sy, sz);
function carMerge(parts){ // parts: [geometry, matrix4, "#hex", surfaceId]
  let n = 0; const gs = parts.map(([g, M]) => { const q = (g.index ? g.toNonIndexed() : g.clone()); q.applyMatrix4(M); if (!q.attributes.normal) q.computeVertexNormals(); n += q.attributes.position.count; return q; });
  const P = new Float32Array(n*3), N = new Float32Array(n*3), Cc = new Float32Array(n*3), A = new Float32Array(n*3); let o = 0;
  gs.forEach((q, i) => { const c = TK.lin(parts[i][2]), s = parts[i][3] || 0, k = q.attributes.position.count; P.set(q.attributes.position.array, o*3); N.set(q.attributes.normal.array, o*3);
    for (let j = 0; j < k; j++){ Cc[(o + j)*3] = c.r; Cc[(o + j)*3 + 1] = c.g; Cc[(o + j)*3 + 2] = c.b; A[(o + j)*3] = s; } o += k; q.dispose(); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(Cc, 3)); g.setAttribute("aMat", new THREE.BufferAttribute(A, 3)); g.computeBoundingSphere(); return g; }
T.car = function(kind, col){
  const p = [], add = (g, M, c, s = CSF.paint ?? 3) => p.push([g, M, c, s]); const tyre = new THREE.CylinderGeometry(.27, .27, .18, 16), hub = new THREE.CylinderGeometry(.15, .15, .19, 10);
  let L = 3.4, W = 1.48, wb = 2.35;
  if (kind === "kei"){ // tall kei wagon
    add(TK.blk(W, .55, L, .18), CM4(0, .58, 0), col); add(TK.blk(W - .06, .82, L*.62, .22), CM4(0, 1.22, -.32), col);
    add(CBOX, CM4(0, 1.18, .88, -.45, 0, 0, W - .16, .66, .05), "#20262c", CSF.metal ?? 5); add(CBOX, CM4(0, 1.26, -1.69, .08, 0, 0, W - .2, .5, .04), "#20262c", CSF.metal ?? 5);
    for (const s of [-1, 1]) add(CBOX, CM4(s*(W/2 - .02), 1.28, -.3, 0, 0, 0, .04, .5, L*.52), "#20262c", CSF.metal ?? 5);
  } else if (kind === "truck"){ // kei truck: cab and flat bed with drop sides
    L = 3.39; add(TK.blk(W, 1.0, 1.25, .16), CM4(0, 1.02, 1.02), col); add(CBOX, CM4(0, 1.3, 1.66, -.12, 0, 0, W - .16, .48, .04), "#20262c", CSF.metal ?? 5);
    add(CBOX, CM4(0, .7, -.62, 0, 0, 0, W, .12, 2.05), "#5a5f63", CSF.metal ?? 5); for (const s of [-1, 1]) add(CBOX, CM4(s*(W/2 - .02), .92, -.62, 0, 0, 0, .04, .36, 2.05), col); add(CBOX, CM4(0, .92, -1.63, 0, 0, 0, W, .36, .04), col);
    add(CBOX, CM4(0, 1.12, .3, 0, 0, 0, W, .05, .06), "#3a3c3e", CSF.metal ?? 5);
  } else if (kind === "taxi"){ L = 4.6; W = 1.7; wb = 2.7;
    add(TK.blk(W, .6, L, .2), CM4(0, .66, 0), col); add(TK.blk(W - .14, .52, 2.3, .26), CM4(0, 1.2, -.2), col); add(CBOX, CM4(0, 1.2, .98, -.6, 0, 0, W - .3, .5, .04), "#1a2026", CSF.metal ?? 5);
    add(CBOX, CM4(0, 1.2, -1.36, .6, 0, 0, W - .3, .48, .04), "#1a2026", CSF.metal ?? 5); for (const s of [-1, 1]) add(CBOX, CM4(s*(W/2 - .07), 1.22, -.2, 0, 0, 0, .04, .36, 2.0), "#1a2026", CSF.metal ?? 5);
    add(TK.blk(.42, .16, .2, .3), CM4(0, 1.55, -.2), "#f0e6c8", CSF.plastic ?? 6); add(CBOX, CM4(0, .5, L/2 + .01, 0, 0, 0, W - .2, .14, .04), "#c9c6be", CSF.metal ?? 5);
  } else { // delivery van
    L = 4.2; W = 1.69; wb = 2.55; add(TK.blk(W, 1.75, L - .5, .14), CM4(0, 1.3, -.25), col); add(TK.blk(W, .9, .9, .2), CM4(0, .82, L/2 - .45), col);
    add(CBOX, CM4(0, 1.55, 1.52, -.35, 0, 0, W - .18, .6, .04), "#1a2026", CSF.metal ?? 5); add(CBOX, CM4(0, 1.35, -.2, 0, 0, 0, W + .01, .28, 2.6), "#2d6b4a", CSF.paint ?? 3);
  }
  for (const s of [-1, 1]) for (const z of [wb/2, -wb/2]){ add(tyre, CM4(s*(W/2 - .12), .27, z, 0, 0, Math.PI/2), "#1a1a1a", CSF.rubber ?? 4); add(hub, CM4(s*(W/2 - .11), .27, z, 0, 0, Math.PI/2), "#b8b8b4", CSF.metal ?? 5); }
  add(CBOX, CM4(0, .36, L/2 - .02, 0, 0, 0, W - .04, .18, .1), "#2a2a2a", CSF.plastic ?? 6); add(CBOX, CM4(0, .36, -L/2 + .02, 0, 0, 0, W - .04, .18, .1), "#2a2a2a", CSF.plastic ?? 6);
  add(CBOX, CM4(0, .58, L/2 + .02, 0, 0, 0, .34, .11, .02), "#f2f0e2", CSF.plastic ?? 6); add(CBOX, CM4(0, .58, -L/2 - .02, 0, 0, 0, .34, .11, .02), "#f2f0e2", CSF.plastic ?? 6);
  const mesh = new THREE.Mesh(carMerge(p), TK.M.matte); mesh.castShadow = true; mesh.receiveShadow = true; const g = new THREE.Group(); g.add(mesh);
  // lights: head and tail, brighter at night
  const hm = new THREE.MeshBasicMaterial({ color: TK.lin("#fff2d8"), toneMapped: false }), tm = new THREE.MeshBasicMaterial({ color: TK.lin("#ff3a2a"), toneMapped: false });
  for (const s of [-1, 1]){ const h = new THREE.Mesh(new THREE.PlaneGeometry(.26, .14), hm); h.position.set(s*(W/2 - .25), kind === "truck" ? .78 : .76, L/2 + .02); g.add(h);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(.18, .22), tm); t.position.set(s*(W/2 - .14), .8, -L/2 - .02); t.rotation.y = Math.PI; g.add(t); }
  g.userData = { L, W, hm, tm }; return g; }

return T;
})();
