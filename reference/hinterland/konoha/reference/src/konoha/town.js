/* ============================================================
   TOWN (KB1) — Konoha everyday buildings, shops, clan gates and street props.
   Every model: origin = ground centre, front faces +z, metres, merged into one toon mesh
   (+ a few canvas signs / glow sprites). House builders take a numeric seed that varies
   roof colour, height, window layout and clutter: TOWN.houseRound(seed) etc.
============================================================ */
const TOWN = (() => {
const V3 = THREE.Vector3, PI = Math.PI, PI2 = Math.PI*2;
const rng = seed => { let a = Math.imul((Math.floor(seed*9973) ^ 0x2F6B1D) >>> 0, 0x9E3779B1) ^ 0x85EBCA6B; a = Math.imul(a ^ (a >>> 13), 0xC2B2AE35) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0)/4294967296; }; };
const C = { cream: "#F4E6C8", cream2: "#EAD7B0", white: "#F7F2E4", peach: "#F2D6BA", wood: "#A8723F", woodL: "#CB9A5C", woodD: "#6A4428", woodK: "#4A2F1E",
  glass: "#3D628C", glint: "#BFE4F6", stone: "#C2B9A8", stoneD: "#958C7E", steel: "#A9BCC6", steelD: "#7A8C98", pipe: "#8C979E", red: "#D63A2E", redD: "#A3271F",
  leaf: "#62B04A", leafL: "#8CCB52", leafD: "#3C8338", paper: "#F6EFDC", ink: "#2A2224", rope: "#CDB78A", soil: "#6A4A30", gold: "#E8B840", inside: "#4A3428" };
const ROOF = { orange: ["#F39A33", "#E2801F", "#A9561A"], teal: ["#36AEA4", "#27968D", "#1B6964"], blue: ["#4A8BD8", "#3874C2", "#28548E"],
  green: ["#6EB84B", "#59A13C", "#3D7A2C"], terra: ["#D75D3C", "#C04A2F", "#8A3322"] };
const ROOFK = ["orange", "orange", "teal", "blue", "green", "terra", "orange", "teal"];
const CLOTH = ["#F3F0E8", "#E85A4A", "#4C7FD0", "#F2C94C", "#7CC06A", "#E98FB0", "#5B4F8C", "#F39A33", "#FFFFFF"];
const FLOWER = ["#F25C78", "#F7D046", "#FFFFFF", "#B070E0", "#FF8A3C", "#F4A0C0", "#E8323C"];
const LIN = {}; const lin = h => LIN[h] || (LIN[h] = TK.lin(h));
const xf = (g, p, r, s) => TK.xf(g, p, r, s);
/* per-triangle paint in the geometry's own (local) frame -> colour attribute (Acc keeps it) */
const paint = (geo, fn) => {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, nr = g.attributes.normal, cc = new Float32Array(p.count*3), cv = new V3(), cn = new V3();
  for (let f = 0; f < p.count; f += 3){ cv.set(0, 0, 0); cn.set(0, 0, 0);
    for (let q = 0; q < 3; q++){ cv.x += p.getX(f + q)/3; cv.y += p.getY(f + q)/3; cv.z += p.getZ(f + q)/3; cn.x += nr.getX(f + q); cn.y += nr.getY(f + q); cn.z += nr.getZ(f + q); }
    const c = lin(fn(cv, cn.normalize(), f/3)); for (let q = 0; q < 3; q++){ cc[(f + q)*3] = c.r; cc[(f + q)*3 + 1] = c.g; cc[(f + q)*3 + 2] = c.b; } }
  g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); return g;
};
/* ---------- canvas signs ---------- */
const FONT = '"IPAMincho","IPAPMincho","Noto Serif CJK JP","IPAGothic","WenQuanYi Zen Hei",serif';
const MATS = {};
const signMat = (key, w, h, o) => {
  if (MATS[key]) return MATS[key];
  const k = Math.min(160, 512/Math.max(w, h)), W = Math.max(16, Math.round(w*k)), H = Math.max(16, Math.round(h*k));
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  if (o.draw) o.draw(x, W, H); else {
    x.fillStyle = o.bg || C.paper; x.fillRect(0, 0, W, H);
    if (o.border !== false){ const lw = Math.min(W, H)*.07; x.strokeStyle = o.bc || o.fg || C.ink; x.lineWidth = lw; x.strokeRect(lw*.9, lw*.9, W - lw*1.8, H - lw*1.8); }
    x.fillStyle = o.fg || C.ink; x.textAlign = "center"; x.textBaseline = "middle"; const ch = [...o.text];
    if (o.vertical){ const fs = Math.min(W*.7, H*.84/ch.length); x.font = `bold ${fs}px ${FONT}`; ch.forEach((s, i) => x.fillText(s, W/2, H/2 + (i - (ch.length - 1)/2)*fs*1.04)); }
    else { const fs = Math.min(H*.66, W*.86/Math.max(1, ch.length*.92)); x.font = `bold ${fs}px ${FONT}`; x.fillText(o.text, W/2, H/2 + fs*.05, W*.88); }
    if (o.after) o.after(x, W, H);
  }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: TK.grad });
  if (o.lit){ m.emissive = new THREE.Color(o.lit); m.emissiveMap = t; }
  m.toneMapped = false; return MATS[key] = m;
};
const leafMark = (x, cx, cy, s, col) => { // Konoha leaf: spiral + tip
  x.save(); x.strokeStyle = col; x.lineWidth = s*.12; x.lineCap = "round"; x.beginPath();
  for (let a = 0; a < 10; a += .2){ const r = s*.06 + a/10*s*.42; x.lineTo(cx + Math.cos(a + 1.2)*r, cy + Math.sin(a + 1.2)*r); }
  x.lineTo(cx + s*.75, cy - s*.55); x.lineTo(cx + s*.35, cy - s*.3); x.stroke(); x.restore(); };

/* ---------- builder: parts list + local frames ---------- */
class Bld {
  constructor(seed = 1, salt = 0){ this.seed = seed; this.r = rng(seed*131 + salt*7 + 1); this.P = []; this.g = new THREE.Group(); this.ups = []; this.extra = 0; this.T = null; this.w = .0022; }
  rnd(a, b){ return a + (b - a)*this.r(); }
  pick(a){ return a[Math.floor(this.r()*a.length)]; }
  chance(p){ return this.r() < p; }
  pal(){ return ROOF[this.pick(ROOFK)]; }
  add(g, col){ if (typeof col !== "string" && typeof col !== "function") throw new Error("bad col " + col); if (this.T) g.applyMatrix4(this.T); this.P.push([g, col]); return g; }
  at(p, ry, fn){ const prev = this.T, m = new THREE.Matrix4().makeRotationY(ry || 0).setPosition(p[0], p[1], p[2]); this.T = prev ? prev.clone().multiply(m) : m; fn(); this.T = prev; }
  obj(o, p, ry){ o.position.set(p[0], p[1], p[2]); if (ry) o.rotation.y = ry; if (this.T) o.applyMatrix4(this.T); this.g.add(o); return o; }
  box(w, h, d, p, col, rot){ return this.add(xf(new THREE.BoxGeometry(w, h, d), p, rot), col); }
  rbox(w, h, d, rad, p, col, rot, seg = 1){ return this.add(xf(TK.rbox(w, h, d, rad, seg), p, rot), col); }
  cyl(r0, r1, h, p, col, seg = 10, rot){ return this.add(xf(new THREE.CylinderGeometry(r0, r1, h, seg), p, rot), col); }
  ball(p, rx, ry, rz, col, ws = 10, hs = 7){ return this.add(TK.ellip(p, rx, ry ?? rx, rz ?? rx, ws, hs), col); }
  tube(pts, rad, col, radial = 6, seg){ return this.add(TK.tube(pts, typeof rad === "function" ? rad : () => [rad, rad], radial, { seg: seg || Math.max(4, pts.length*3) }), col); }
  body(x, y, z, w, h, d, col, n = 8, radial = 24){ return this.add(TK.loft([{ c: [x, y, z], rx: w/2, rz: d/2, n }, { c: [x, y + h, z], rx: w/2, rz: d/2, n }], radial, { top: 0 }), col); }
  drum(x, y, z, R, h, col, radial = 24){ return this.add(TK.loft([{ c: [x, y, z], rx: R, rz: R }, { c: [x, y + h, z], rx: R, rz: R }], radial, { top: 0 }), col); }
  slab(x, y, z, w, h, d, top, side, n = 10, radial = 28){ return this.add(TK.loft([{ c: [x, y, z], rx: w/2, rz: d/2, n }, { c: [x, y + h, z], rx: w/2, rz: d/2, n }], radial, { top: 0, bot: 0 }), (c, nr) => nr.y > .5 ? top : side); }
  /* hipped / conical tiled roof with tile courses. y = eave top. rIn -> open ring roof (a skirt around a drum) */
  roof(o){
    const ov = o.ov ?? .6, rx0 = o.w/2 + ov, rz0 = o.d/2 + ov, K = o.courses ?? 4, rad = o.radial ?? 28, n = o.n ?? 2;
    const m0 = Math.min(rx0, rz0), endIns = o.rIn != null ? m0 - o.rIn : m0 - (o.tip ?? .05);
    const R = [], type = [], ring = (y, ins) => R.push({ c: [o.x || 0, (o.y || 0) + y, o.z || 0], rx: rx0 - ins, rz: rz0 - ins, n });
    ring(-(o.fascia ?? .24), 0); ring(0, 0); type.push("f");
    for (let k = 1; k <= K; k++){ const t = k/K, y = o.h*Math.pow(t, o.curve ?? 1.45), ins = endIns*t; ring(y, ins); type.push("s");
      if (k < K){ ring(y + (o.step ?? .09), ins + .02); type.push("r"); } }
    const g = TK.loft(R, rad, { bot: 0, top: o.rIn != null ? undefined : 0 }), nq = (R.length - 1)*rad*2, pal = o.pal;
    this.add(paint(g, (c, nr, ti) => { if (ti >= nq) return nr.y < 0 ? (o.under || C.woodD) : pal[2];
      const i = Math.floor(ti/(2*rad)), j = Math.floor(ti/2) % rad; return type[i] === "s" ? (j % 2 ? pal[1] : pal[0]) : pal[2]; }), "#fff");
    if (o.finial){ const top = (o.y || 0) + o.h; this.cyl(.05, .14, .55, [o.x || 0, top + .2, o.z || 0], pal[2], 8); this.ball([o.x || 0, top + .55, o.z || 0], .15, .15, .15, o.finial === true ? C.gold : o.finial, 8, 6); }
  }
  /* gable roof, ridge along local x; y = wall top (eave line at the wall) */
  gable(o){
    const ov = o.ov ?? .6, ovx = o.ovx ?? .45, W = o.w + 2*ovx, half = o.d/2, ang = Math.atan2(o.h, half), L = (half + ov)/Math.cos(ang), t = .17;
    const segX = Math.max(4, Math.round(W/(o.stripe || .36))), cx = o.x || 0, cz = o.z || 0, top = (o.y || 0) + o.h, sw = W/segX, pal = o.pal;
    for (const s of [1, -1]){
      const g = new THREE.BoxGeometry(W, t, L, segX, 1, o.zs ?? 4); g.translate(0, -t/2 + .05, L/2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++){ const u = p.getZ(i)/L, ex = Math.abs(p.getX(i))/(W/2); p.setY(i, p.getY(i) - (o.sag ?? .12)*Math.sin(u*PI) + .14*Math.pow(u, 5) + .16*Math.pow(ex, 3)*Math.pow(u, 2)); }
      g.computeVertexNormals();
      const pg = paint(g, (c, nr) => nr.y > .3 ? (Math.floor((c.x + W/2)/sw + 1e-3) % 2 ? pal[1] : pal[0]) : nr.y < -.3 ? (o.under || C.woodD) : pal[2]);
      pg.rotateX(ang); if (s < 0) pg.rotateY(PI); pg.translate(cx, top, cz); this.add(pg, "#fff");
    }
    this.cyl(.13, .13, W*.98, [cx, top + .1, cz], pal[2], 8, [0, 0, PI/2]);
    for (const s of [-1, 1]) this.rbox(.3, .42, .38, .06, [cx + s*W*.49, top + .16, cz], pal[2]);
    if (o.wall){ const sh = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(half/2, o.h/2 - .22), new THREE.Vector2(0, o.h - .1), new THREE.Vector2(-half/2, o.h/2 - .22)]);
      for (const s of [-1, 1]){ const eg = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); eg.rotateY(PI/2); eg.translate(cx + s*(o.w/2) - .06, o.y || 0, cz); this.add(eg, o.wall);
        this.box(.16, .16, o.d*.5, [cx + s*(o.w/2 + .03), (o.y || 0) + o.h*.2, cz], C.woodD); this.box(.16, o.h*.62, .16, [cx + s*(o.w/2 + .03), (o.y || 0) + o.h*.31, cz], C.woodD); } }
  }
  /* single sloped slab from a wall (eave / awning). starts at (x,y,z), runs +z for D, tilted down by ang */
  slope(o){
    const W = o.w, D = o.D, segX = Math.max(3, Math.round(W/(o.stripe || .36))), sw = W/segX, pal = o.pal, t = o.t ?? .12;
    const g = new THREE.BoxGeometry(W, t, D, segX, 1, 2); g.translate(0, -t/2, D/2);
    const pg = paint(g, (c, nr) => nr.y > .3 ? (Math.floor((c.x + W/2)/sw + 1e-3) % 2 ? pal[1] : pal[0]) : nr.y < -.3 ? (o.under || pal[2]) : pal[2]);
    pg.rotateX(o.ang ?? .4); pg.translate(o.x || 0, o.y, o.z || 0); this.add(pg, "#fff");
    if (o.valance){ const vz = (o.z || 0) + Math.cos(o.ang ?? .4)*D, vy = o.y - Math.sin(o.ang ?? .4)*D; this.box(W, .3, .05, [o.x || 0, vy - .12, vz], o.valance); }
  }
  /* window on the local wall plane z=0 (facing +z) */
  win(x, y, o = {}){
    const w = o.w || .8, h = o.h || 1, fr = o.frame || C.woodD;
    this.box(w + .16, h + .16, .08, [x, y, .02], fr);
    this.box(w, h, .07, [x, y, .05], o.glass || C.glass);
    if (o.simple){ if (o.curtain) this.box(w*.4, h*.85, .02, [x + w*.26, y, .09], o.curtain); return; }
    if (o.cross !== false){ this.box(.05, h, .05, [x, y, .095], fr); if (h > 1.1) this.box(w, .05, .05, [x, y + h*.12, .095], fr); }
    if (o.glint !== false) this.box(w*.13, h*.5, .02, [x - w*.25, y + h*.1, .092], C.glint);
    this.box(w + .28, .07, .17, [x, y - h/2 - .1, .07], o.sill || fr);
    if (o.shutter) for (const s of [-1, 1]) this.box(w*.48, h + .06, .05, [x + s*(w*.74 + .08), y, .05], o.shutter);
    if (o.awning) this.box(w + .44, .06, .55, [x, y + h/2 + .26, .24], o.awning, [.5, 0, 0]);
    if (o.curtain) this.box(w*.4, h*.85, .02, [x + w*.26, y + h*.04, .09], o.curtain);
    if (o.flowers){ this.box(w + .12, .22, .24, [x, y - h/2 - .25, .16], C.wood);
      for (let i = 0; i < 3; i++){ this.ball([x - w*.34 + i*w*.34, y - h/2 - .08, .17], .19, .13, .12, i % 2 ? C.leaf : C.leafD, 6, 4); this.ball([x - w*.3 + i*w*.34, y - h/2 + .02, .25], .06, .06, .06, this.pick(FLOWER), 4, 3); } }
  }
  door(x, o = {}){
    const w = o.w || 1, h = o.h || 2.05;
    this.box(w + .2, h + .12, .08, [x, h/2 + .02, .02], o.frame || C.woodD);
    this.box(w, h, .07, [x, h/2, .05], o.col || C.wood);
    this.box(.04, h, .02, [x, h/2, .09], o.frame || C.woodD);
    if (o.step !== false) this.box(w + .5, .14, .55, [x, .07, .3], C.stone);
    if (o.noren) for (let i = 0; i < 3; i++) this.box(w/3 - .03, .75, .03, [x + (i - 1)*w/3, h - .4, .14], o.noren);
    if (o.canopy) this.slope({ x, y: h + .5, z: .05, w: w + .8, D: .8, ang: .42, pal: o.canopy, t: .08 });
  }
  ac(p, ry){ this.at(p, ry, () => { this.box(.8, .56, .3, [0, 0, .16], "#ECE8DE"); this.cyl(.19, .19, .04, [.13, 0, .32], "#5A626C", 8, [PI/2, 0, 0]);
    this.box(.2, .4, .02, [-.24, 0, .31], "#CFC9BD"); this.tube([[-.3, -.22, .08], [-.31, -.6, .07], [-.3, -1.3, .07]], .025, C.pipe, 4, 5); }); }
  tank(p, s = 1, o = {}){ this.at(p, 0, () => { const R = .62*s, H = 1.15*s, L = (o.legs ?? .7)*s, col = o.col || C.steel, dk = o.dark || C.steelD;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) this.add(xf(new THREE.CylinderGeometry(.05*s, .06*s, L, 4, 1, true), [a*R*.62, L/2, b*R*.62]), dk);
    this.tube([[-R*.62, .1, R*.62], [R*.62, L - .05, R*.62]], .025*s, dk, 4, 2); this.tube([[-R*.62, .1, -R*.62], [-R*.62, L - .05, R*.62]], .025*s, dk, 4, 2);
    this.add(TK.loft([{ c: [0, L, 0], rx: R, rz: R }, { c: [0, L + H, 0], rx: R, rz: R }], 14, { bot: 0 }), col); this.drum(0, L + .12*s, 0, R + .03, .1*s, dk, 14); this.drum(0, L + H*.82, 0, R + .03, .1*s, dk, 14);
    this.add(TK.ellip([0, L + H, 0], R, .3*s, R, 14, 4), col); this.cyl(.16*s, .16*s, .14*s, [R*.3, L + H + .2*s, 0], dk, 6);
    this.tube([[0, L + .02, 0], [0, L*.4, R*.2], [0, -.05, R*.7]], .05*s, C.pipe, 4, 4);
    if (o.ladder){ for (const s2 of [-1, 1]) this.box(.04, L + H, .04, [s2*.2, (L + H)/2, R + .08], dk); for (let y = .3; y < L + H; y += .3) this.box(.4, .03, .03, [0, y, R + .08], dk); } }); }
  laundry(a, b, n){ const sag = .22, mid = a.map((v, i) => (v + b[i])/2); mid[1] -= sag; this.tube([a, mid, b], .014, C.rope, 3, 10);
    const dx = b[0] - a[0], dz = b[2] - a[2], ry = Math.atan2(-dz, dx);
    for (let i = 0; i < n; i++){ const t = Math.min(.95, Math.max(.05, (i + .5 + (this.r() - .5)*.4)/n)), py = a[1] + (b[1] - a[1])*t - 4*t*(1 - t)*sag;
      const cw = this.rnd(.3, .55), chh = this.rnd(.4, .7); this.box(cw, chh, .03, [a[0] + dx*t, py - chh/2, a[2] + dz*t], this.pick(CLOTH), [0, ry, 0]); } }
  pot(x, z, s = 1, y = 0){ const col = this.pick(["#C8643C", "#B05A3A", "#3E6EA8", "#D9C9A8", "#8A5A3C"]);
    this.add(TK.loft([{ c: [x, y, z], rx: .15*s, rz: .15*s }, { c: [x, y + .3*s, z], rx: .22*s, rz: .22*s }, { c: [x, y + .36*s, z], rx: .24*s, rz: .24*s }], 8, { bot: 0 }), col);
    const k = this.r(); if (k < .5){ this.ball([x, y + .5*s, z], .28*s, .24*s, .28*s, C.leaf, 7, 5); this.ball([x + .1*s, y + .62*s, z + .05*s], .17*s, .15*s, .17*s, C.leafL, 6, 4);
      if (this.chance(.6)) for (let i = 0; i < 3; i++) this.ball([x + (this.r() - .5)*.36*s, y + .62*s + this.r()*.1, z + .2*s], .06*s, .06*s, .06*s, this.pick(FLOWER), 4, 3); }
    else if (k < .8){ for (let i = 0; i < 5; i++){ const a = i*1.3 + this.r(); this.tube([[x, y + .3*s, z], [x + Math.cos(a)*.14*s, y + .6*s, z + Math.sin(a)*.14*s], [x + Math.cos(a)*.3*s, y + (.75 + this.r()*.25)*s, z + Math.sin(a)*.3*s]], t => [.035*s*(1 - t*.8), .012*s], i % 2 ? C.leaf : C.leafD, 4, 4); } }
    else { this.tube([[x, y + .3*s, z], [x + .08*s, y + .55*s, z], [x - .06*s, y + .75*s, z]], .045*s, C.woodD, 5, 5); this.ball([x - .1*s, y + .85*s, z], .24*s, .13*s, .22*s, C.leafD, 7, 4); this.ball([x + .16*s, y + .7*s, z + .05*s], .16*s, .09*s, .15*s, C.leaf, 6, 4); } }
  sign(text, w, h, p, ry = 0, o = {}){
    const key = text + "|" + w.toFixed(2) + "|" + h.toFixed(2) + "|" + JSON.stringify(o, (k, v) => typeof v === "function" ? String(v).length + (o.key || "") : v);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(key, w, h, Object.assign({ text }, o))); this.obj(m, p, ry); this.extra += 2;
    if (o.board !== false){ const s = Math.sin(ry), c = Math.cos(ry), b = o.bd ?? .06; this.box(w + (o.rim ?? .12), h + (o.rim ?? .12), b, [p[0] - s*(b/2 + .006), p[1], p[2] - c*(b/2 + .006)], o.boardCol || C.woodD, [0, ry, 0]); }
    return m;
  }
  glow(p, col = "#FFB060", size = .9){ const s = FX.sprite(FX.glowTex(), col, size); this.obj(s, p); const ph = this.r()*10, base = size;
    this.ups.push(t => s.scale.setScalar(base*(1 + .06*Math.sin(t*7 + ph) + .04*Math.sin(t*13.1 + ph*2)))); return s; }
  lantern(p, s = 1, col = C.red, glow = true){ // hanging paper chochin; p = top hook
    const rings = []; for (let i = 0; i <= 8; i++){ const t = i/8; rings.push({ c: [p[0], p[1] - .1*s - t*.62*s, p[2]], rx: (.13 + .14*Math.sin(t*PI))*s, rz: (.13 + .14*Math.sin(t*PI))*s }); }
    this.add(paint(TK.loft(rings.reverse(), 12, {}), (c, n, ti) => Math.floor(ti/24) % 2 ? col : (col === C.red ? "#E85A44" : "#FFFFFF")), "#fff");
    this.cyl(.15*s, .15*s, .08*s, [p[0], p[1] - .08*s, p[2]], C.ink, 10); this.cyl(.15*s, .15*s, .08*s, [p[0], p[1] - .76*s, p[2]], C.ink, 10);
    if (glow) this.glow([p[0], p[1] - .42*s, p[2] + .05], "#FFB060", 1.1*s); }
  crest(p, ry, s){ this.at(p, ry, () => { // Uchiha fan
    this.add(new THREE.CircleGeometry(s, 20, 0, PI).translate(0, 0, .02), "#D8302A"); this.add(new THREE.CircleGeometry(s, 20, PI, PI).translate(0, 0, .02), "#F6F2EA");
    this.add(new THREE.TorusGeometry(s, .035*s + .01, 3, 20).translate(0, 0, .02), C.ink); this.box(s*2, .03*s + .01, .03, [0, 0, .03], C.ink);
    this.rbox(.22*s, .75*s, .06, .03, [0, -s - .33*s, .02], "#F6F2EA"); }); }
  done(extraTris = 0){ const m = TK.mesh(this.P, { w: this.w }); this.g.add(m); const ups = this.ups;
    let tris = m.geometry.index.count/3 + this.extra + extraTris;
    return { group: this.g, update(t, dt){ for (const u of ups) u(t, dt); }, actions: ["idle"], tris }; }
}

/* ============================== HOMES ============================== */
function houseRound(seed = 1){
  const B = new Bld(seed, 11), pal = B.pal(), r = () => B.r();
  const R = B.rnd(2.2, 3.1), fl = B.chance(.5) ? 3 : 2, fh = 2.7, base = .4, H1 = base + fl*fh;
  const wall = B.pick([C.cream, C.cream, C.white, C.peach]), trim = B.pick([pal[2], C.woodD, C.wood]);
  const upper = B.chance(.75), lowSkirt = !upper || B.chance(.55);
  B.drum(0, 0, 0, R + .16, base, C.stoneD, 24);
  B.drum(0, base, 0, R, fl*fh + .1, wall, 24);
  for (let f = 1; f < fl; f++) if (!(lowSkirt && f === 1)) B.drum(0, base + f*fh - .1, 0, R + .06, .2, trim, 24);
  const frame = trim === C.wood ? C.woodD : trim;
  for (let f = 0; f < fl; f++){
    const n = Math.max(4, Math.round(PI2*R/2.2)), off = r()*PI2, wy = base + f*fh + 1.4, tall = r() < .3;
    for (let j = 0; j < n; j++){ const a = off + j/n*PI2 + (r() - .5)*.25, fa = Math.atan2(Math.sin(a), Math.cos(a));
      if (f === 0 && Math.abs(fa) < .75) continue; if (r() < .25) continue;
      B.at([Math.sin(a)*(R - .03), wy, Math.cos(a)*(R - .03)], a, () => B.win(0, 0, { w: tall ? .6 : .78, h: tall ? 1.2 : .92, frame, glint: Math.abs(fa) < 1.3, cross: Math.abs(fa) < 2.2, shutter: r() < .15 ? pal[0] : null, flowers: f > 0 && r() < .15, awning: r() < .12 ? pal[1] : null, curtain: r() < .2 ? B.pick(CLOTH) : null })); }
  }
  B.at([0, base, R - .06], 0, () => B.door(0, { step: false, canopy: pal, noren: r() < .45 ? B.pick(["#2E4C80", "#7A2E2A", "#2F6A4A"]) : null }));
  B.box(1.7, .2, .5, [0, .1, R + .42], C.stone); B.box(1.7, .2, .4, [0, .3, R + .2], C.stone);
  if (lowSkirt) B.roof({ y: base + fh + .1, w: 2*R, d: 2*R, ov: .85, h: .7, rIn: R - .12, pal, radial: 28, courses: 2 });
  if (upper){
    const R2 = R*B.rnd(.55, .68), H2 = B.rnd(2.1, 2.8);
    B.roof({ y: H1, w: 2*R, d: 2*R, ov: .7, h: .95, rIn: R2 - .1, pal, radial: 28, courses: 3 });
    B.drum(0, H1 + .2, 0, R2, H2, wall, 18); B.drum(0, H1 + H2 - .05, 0, R2 + .05, .18, trim, 18);
    const n = Math.max(3, Math.round(PI2*R2/1.7)), off = r()*PI2;
    for (let j = 0; j < n; j++){ if (r() < .3) continue; const a = off + j/n*PI2; B.at([Math.sin(a)*(R2 - .03), H1 + .3 + H2*.55, Math.cos(a)*(R2 - .03)], a, () => B.win(0, 0, { w: .55, h: .7, frame, simple: true })); }
    B.roof({ y: H1 + H2 + .1, w: 2*R2, d: 2*R2, ov: .6, h: R2*1.15 + .7, pal, radial: 24, courses: 4, curve: 1.6, finial: true });
  } else B.roof({ y: H1, w: 2*R, d: 2*R, ov: .75, h: R*.95 + .7, pal, radial: 28, courses: 4, curve: 1.6, finial: true });
  // lived-in clutter, placed irregularly
  if (B.chance(.45)){ const sd = B.chance(.5) ? 1 : -1, aw = B.rnd(2.8, 3.6), ad = B.rnd(2.8, 3.4), ah = fh - .3, cx = sd*(R + aw/2 - .6), cz = -B.rnd(.3, 1.2);
    B.body(cx, 0, cz, aw, ah, ad, wall, 10, 24); B.slab(cx, ah, cz, aw + .3, .26, ad + .3, pal[0], pal[2]);
    B.at([cx, 1.5, cz + ad/2], 0, () => B.win(sd*.4, 0, { w: .9, h: .9, frame }));
    B.at([cx + sd*aw/2, 1.5, cz], sd*PI/2, () => B.win(0, 0, { w: .7, h: .9, frame, glint: false }));
    if (B.chance(.6)) B.tank([cx + sd*.3, ah + .26, cz - .2], .8);
    else for (let i = 0; i < 3; i++) B.pot(cx - .9 + i*.8 + B.r()*.2, cz + B.rnd(-1, 1), .8, ah + .26); }
  const nAc = 1 + (r() < .5); for (let i = 0; i < nAc; i++){ const a = PI*.6 + r()*PI*.8 + (r() < .5 ? PI*.5 : 0), y = base + fh*(.5 + Math.floor(r()*fl)) + .3; B.ac([Math.sin(a)*R, y, Math.cos(a)*R], a); }
  for (let i = 0, n = 1 + Math.floor(r()*3); i < n; i++){ const s = r() < .5 ? -1 : 1; B.pot(s*B.rnd(1.1, 1.7), R + B.rnd(.2, .7), B.rnd(.8, 1.2)); }
  if (r() < .6){ const a = PI*.75 + r()*PI*.5; B.tube([[Math.sin(a)*(R + .1), H1 + .1, Math.cos(a)*(R + .1)], [Math.sin(a)*(R + .12), .2, Math.cos(a)*(R + .12)]], .06, C.pipe, 6, 3); }
  if (r() < .5){ const a = (r() < .5 ? 1 : -1)*B.rnd(1.1, 1.9), px = Math.sin(a)*(R + 2.4), pz = Math.cos(a)*(R + 2.4);
    B.cyl(.05, .06, 2.3, [px, 1.15, pz], C.woodD, 6); B.laundry([Math.sin(a)*R, 2.2, Math.cos(a)*R], [px, 2.25, pz], 3 + Math.floor(r()*3)); }
  return B.done();
}

function houseBlock(seed = 1){
  const B = new Bld(seed, 23), pal = B.pal(), r = () => B.r();
  const w = B.rnd(5, 7), d = B.rnd(4.6, 5.8), fl = B.chance(.45) ? 3 : 2, fh = 2.7;
  const wall = B.pick([C.cream, C.cream2, C.white, C.peach, C.cream]), trim = B.pick([pal[2], C.woodD, "#BFAE90"]), frame = trim === "#BFAE90" ? C.woodD : trim;
  let y = 0, prev = null; const lv = [];
  for (let f = 0; f < fl; f++){
    const sw = f ? Math.max(3.6, prev.w - B.rnd(.3, 1.8)) : w, sd = f ? Math.max(3.4, prev.d - B.rnd(.2, 1.4)) : d;
    const ox = f ? prev.x + (r() - .5)*(prev.w - sw) : 0, oz = f ? prev.z - r()*(prev.d - sd)*.6 : 0;
    B.body(ox, y, oz, sw, fh, sd, wall, 10, 28);
    lv.push(prev = { x: ox, z: oz, w: sw, d: sd, y0: y, y1: y + fh }); y += fh;
    B.slab(ox, y - .03, oz, sw + .3, .28, sd + .3, f === fl - 1 ? pal[0] : pal[1], pal[2]); y += .25;
  }
  const doorX = (r() - .5)*(w - 2.6);
  lv.forEach((L, f) => {
    for (const [ry, off, len] of [[0, L.d/2, L.w], [PI, L.d/2, L.w], [PI/2, L.w/2, L.d], [-PI/2, L.w/2, L.d]]){
      const n = Math.max(1, Math.floor((len - .6)/1.8));
      for (let k = 0; k < n; k++){ if (r() < .22) continue; const x = (k - (n - 1)/2)*(len/n) + (r() - .5)*.4;
        if (f === 0 && ry === 0 && Math.abs(x - doorX) < 1.1) continue;
        const tall = f === 0 && ry === 0 && r() < .4;
        B.at([L.x + Math.sin(ry)*(L.w/2 === off ? off : 0) + (ry === 0 || ry === PI ? 0 : 0), L.y0 + (tall ? 1.3 : 1.55), L.z + Math.cos(ry)*(ry === 0 || ry === PI ? off : 0)], ry,
          () => B.win(x, 0, { w: tall ? 1.3 : B.pick([.7, .8, .9]), h: tall ? 1.3 : .9, frame, glint: ry === 0, simple: ry === PI && r() < .6, shutter: r() < .12 ? pal[1] : null, awning: r() < .18 ? pal[0] : null, flowers: f > 0 && r() < .12, curtain: r() < .2 ? B.pick(CLOTH) : null })); }
    }
  });
  B.at([0, 0, d/2], 0, () => B.door(doorX, { canopy: pal, noren: r() < .3 ? B.pick(["#2E4C80", "#7A2E2A"]) : null }));
  const T = lv[lv.length - 1], ty = T.y1 + .25;
  if (B.chance(.85)){ const tx = T.x + (r() - .5)*(T.w - 1.8), tz = T.z + (r() - .5)*(T.d - 1.8); B.tank([tx, ty, tz], B.rnd(.85, 1.1));
    const ex = T.x + T.w/2 + .12; B.tube([[tx + .1, ty + .1, tz + .5], [tx + .1, ty + .1, T.z + T.d*.3], [ex - .2, ty + .1, T.z + T.d*.3], [ex, ty - .2, T.z + T.d*.3], [ex, T.y0 + .1, T.z + T.d*.3]], .055, C.pipe, 6, 18); }
  if (B.chance(.35)){ const hx = T.x - T.w/2 + 1, hz = T.z - T.d/2 + .9; B.body(hx, ty, hz, 1.4, 1.9, 1.4, wall, 10, 20); B.roof({ x: hx, y: ty + 1.9, z: hz, w: 1.4, d: 1.4, ov: .3, h: .5, n: 6, pal, radial: 20, courses: 2 }); B.at([hx, ty, hz + .7], 0, () => B.door(0, { w: .8, h: 1.7, step: false })); }
  if (B.chance(.55)){ const z0 = T.z + (r() - .5)*T.d*.5, x0 = T.x - T.w/2 + .4, x1 = T.x + T.w/2 - .4;
    B.cyl(.03, .03, 1.5, [x0, ty + .75, z0], C.steelD, 5); B.cyl(.03, .03, 1.5, [x1, ty + .75, z0], C.steelD, 5); B.laundry([x0, ty + 1.45, z0], [x1, ty + 1.45, z0], 3 + Math.floor(r()*3)); }
  if (lv.length > 1){ const L0 = lv[0], L1 = lv[1], fz = L0.z + L0.d/2 - .5, by = L0.y1 + .25; if (L0.z + L0.d/2 - (L1.z + L1.d/2) > .8){ for (let i = 0, n = 2 + Math.floor(r()*3); i < n; i++) B.pot(L0.x + (r() - .5)*(L0.w - 1), fz - r()*.3, .8, by); }
    else if (B.chance(.5)) for (let i = 0; i < 2; i++) B.pot(L0.x + L0.w/2 - .5 - i*.6, L0.z - L0.d/2 + .5, .7, by); }
  for (let i = 0, n = 1 + Math.floor(r()*2); i < n; i++){ const L = lv[Math.floor(r()*lv.length)], sd = r() < .5 ? 1 : -1; B.ac([L.x + sd*L.w/2, L.y0 + B.rnd(1, 2), L.z + (r() - .5)*L.d*.5], sd*PI/2); }
  for (let i = 0, n = Math.floor(r()*3); i < n; i++) B.pot(doorX + (i ? -1 : 1)*(.9 + r()*.5), d/2 + .35 + r()*.3, B.rnd(.8, 1.1));
  return B.done();
}

function houseWood(seed = 1){
  const B = new Bld(seed, 37), pal = B.pal(), r = () => B.r();
  const w = B.rnd(5.4, 7.2), d = B.rnd(4.8, 5.8), h1 = 2.8, h2 = B.rnd(2.4, 2.8), base = .3, y2 = base + h1 + .2;
  const plaster = B.pick([C.cream, C.white, C.cream2]), wd = B.pick([C.wood, C.woodL, "#9C6B3E"]), dk = B.pick([C.woodD, C.woodK]);
  B.rbox(w + .3, base, d + .3, .05, [0, base/2, 0], C.stone);
  B.body(0, base, 0, w, .95, d, wd, 8, 24); B.body(0, base + .95, 0, w, h1 - .95, d, plaster, 8, 24);
  B.slab(0, base + h1 - .05, 0, w + .2, .25, d + .2, dk, dk, 8, 24);
  B.body(0, y2, 0, w - .1, h2, d - .1, plaster, 8, 24);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]){ B.box(.2, h1, .2, [sx*(w/2 - .02), base + h1/2, sz*(d/2 - .02)], dk); B.box(.18, h2, .18, [sx*(w/2 - .06), y2 + h2/2, sz*(d/2 - .06)], dk); }
  B.box(w, .16, .12, [0, y2 + h2 - .3, d/2 - .02], dk);
  // ground front: lattice window + sliding shoji entrance
  const ex = (r() < .5 ? -1 : 1)*B.rnd(.6, 1.2);
  B.at([0, base, d/2], 0, () => {
    for (let i = 0; i < 2; i++){ const px = ex + (i - .5)*.95; B.box(.92, 2, .06, [px, 1.02, .04], "#F4EEDA"); B.box(.92, .06, .08, [px, .7, .07], dk); B.box(.92, .06, .08, [px, 1.4, .07], dk); B.box(.06, 2, .08, [px, 1.02, .07], dk); B.box(.92, .3, .08, [px, .17, .07], wd); }
    B.box(2.1, .14, .14, [ex, 2.08, .08], dk);
    if (r() < .7) for (let i = 0; i < 3; i++) B.box(.6, .8, .03, [ex + (i - 1)*.64, 1.7, .16], B.pick(["#2E4C80", "#7A2E2A", "#2F6A4A", "#F3EEE0"]));
    B.box(2.4, .14, .6, [ex, -.07 + .07, .32], C.stone);
    const kx = ex > 0 ? ex - 2.3 : ex + 2.3; B.box(1.6, 1.1, .05, [kx, 1.25, .03], C.inside);
    for (let i = 0; i < 9; i++) B.box(.06, 1.1, .08, [kx - .72 + i*.18, 1.25, .08], wd); B.box(1.7, .1, .12, [kx, 1.85, .08], dk); B.box(1.7, .1, .12, [kx, .67, .08], dk);
  });
  // upper floor windows + optional balcony
  const balc = B.chance(.6);
  B.at([0, y2 + 1.2, (d - .1)/2], 0, () => { const n = w > 6.3 ? 3 : 2; for (let i = 0; i < n; i++){ if (balc && r() < .3) continue; B.win((i - (n - 1)/2)*w/n, 0, { w: .9, h: 1.0, frame: dk, shutter: !balc && r() < .2 ? pal[1] : null, flowers: !balc && r() < .3, curtain: r() < .3 ? B.pick(CLOTH) : null }); } });
  if (balc){ const bw = w*B.rnd(.6, .85), bx = (r() - .5)*(w - bw), bz = d/2 + .55, by = y2 + .05;
    B.box(bw, .12, 1.1, [bx, by, bz - .05], wd); for (const s of [-1, 1]) B.tube([[bx + s*bw*.42, by - .05, d/2], [bx + s*bw*.42, by - .5, d/2 + .1], [bx + s*bw*.42, by - .8, d/2]], .05, dk, 4, 4);
    const np = Math.round(bw/.5); for (let i = 0; i <= np; i++) B.box(.06, .9, .06, [bx - bw/2 + .05 + i*(bw - .1)/np, by + .5, bz + .45], dk);
    B.box(bw, .08, .1, [bx, by + .95, bz + .45], dk); B.box(bw, .05, .06, [bx, by + .5, bz + .45], dk);
    for (const s of [-1, 1]) B.box(.08, .9, 1, [bx + s*(bw/2 - .04), by + .5, bz - .05], dk);
    if (r() < .7){ const fx = bx + (r() - .5)*bw*.4; B.rbox(1.3, .07, .62, .03, [fx, by + .99, bz + .45], B.pick(CLOTH)); B.rbox(1.3, .55, .07, .03, [fx, by + .7, bz + .78], B.pick(CLOTH)); }
    if (r() < .6) B.pot(bx + bw/2 - .4, bz, .7, by + .06);
    B.slope({ x: 0, y: y2 + h2 - .05, z: d/2 - .05, w: w + .4, D: .9, ang: .5, pal, t: .1 });
  } else B.slope({ x: 0, y: base + h1 + .25, z: d/2 + .05, w: w + .5, D: 1.05, ang: .42, pal, t: .12 });
  for (const s of [-1, 1]) if (r() < .75) B.at([s*w/2, y2 + 1.2, (r() - .5)*d*.4], s*PI/2, () => B.win(0, 0, { w: .8, h: .8, frame: dk, glint: false }));
  B.at([0, y2 + 1.2, -(d - .1)/2], PI, () => { for (let i = 0; i < 2; i++) if (r() < .8) B.win((i - .5)*w*.45 + (r() - .5)*.4, 0, { w: .75, h: .8, frame: dk, simple: true, curtain: r() < .3 ? B.pick(CLOTH) : null }); });
  B.at([0, base + 1.4, -d/2], PI, () => B.win((r() - .5)*w*.5, 0, { w: .9, h: .7, frame: dk, simple: true }));
  B.gable({ y: y2 + h2, w: w - .1, d: d - .1, h: (d - .1)*B.rnd(.26, .34), ov: .7, ovx: .5, pal, wall: plaster });
  // clutter
  if (r() < .6) B.lantern([ex + (ex > 0 ? 1.25 : -1.25), base + 2.4, d/2 + .25], .7, r() < .5 ? C.red : "#F6EFDC");
  for (let i = 0, n = 1 + Math.floor(r()*3); i < n; i++) B.pot(ex + (r() < .5 ? -1 : 1)*B.rnd(1.3, 2.2), d/2 + B.rnd(.4, .8), B.rnd(.7, 1.1));
  if (r() < .5){ const sx = (r() < .5 ? -1 : 1)*(w/2 + .45); B.add(new THREE.CylinderGeometry(.34, .3, .8, 10).translate(sx, .4, -d*.25), "#7A5636"); B.drum(sx, .2, -d*.25, .35, .06, C.woodK, 10); B.drum(sx, .62, -d*.25, .35, .06, C.woodK, 10);
    B.tube([[sx, y2 + h2, -d*.25], [sx - Math.sign(sx)*.3, y2 + h2 - .1, -d*.25], [sx, .9, -d*.25]], .05, C.pipe, 5, 6); }
  if (r() < .5) B.ac([w/2, base + 1.6, -d*.15], PI/2);
  if (r() < .4){ const sx = (r() < .5 ? -1 : 1); for (let i = 0; i < 4; i++) B.cyl(.11, .11, 1.1, [sx*(w/2 + .3), .12 + i*.21, -d*.1 + (i % 2)*.02], "#B88A58", 7, [PI/2, 0, 0]); }
  return B.done();
}

function apartment(seed = 1){
  const B = new Bld(seed, 53), pal = B.pal(), r = () => B.r();
  const w = B.rnd(10, 12.5), d = 6.4, fl = 4, fh = 2.8, H = fl*fh + .3;
  const wall = B.pick([C.cream, C.cream2, "#EFE3CF", C.peach, "#E6E2D2"]), band = B.pick([pal[2], "#B8A588", pal[1]]);
  B.rbox(w + .3, .3, d + .3, .05, [0, .15, 0], C.stoneD);
  B.body(0, .3, 0, w, H - .3, d, wall, 10, 28);
  for (let f = 1; f < fl; f++) B.slab(0, .3 + f*fh - .12, 0, w + .14, .2, d + .14, band, band, 10, 28);
  B.slab(0, H, 0, w + .45, .34, d + .45, pal[0], pal[2]);
  const nU = Math.floor(w/2.3);
  for (let f = 0; f < fl; f++){
    const y = .3 + f*fh + 1.5;
    B.at([0, y, d/2], 0, () => { for (let k = 0; k < nU; k++){ const x = (k - (nU - 1)/2)*(w/nU);
      if (f === 0 && k === Math.floor(nU/2)) continue;
      B.win(x, 0, { w: 1.1, h: 1.15, frame: C.woodD, curtain: r() < .35 ? B.pick(CLOTH) : null, shutter: r() < .12 ? pal[1] : null, flowers: r() < .12, glint: (k + f) % 3 === 0, cross: (k + f) % 2 === 0, awning: f === fl - 1 && r() < .2 ? pal[0] : null });
      if (r() < .18) B.ac([x + .9, -.75, 0], 0);
      if (f > 0 && r() < .14) B.laundry([x - .75, .75, .25], [x + .75, .75, .25], 2 + Math.floor(r()*2)); } });
    B.at([0, y + .2, -d/2], PI, () => { for (let k = 0; k < nU; k++){ if (r() < .2) continue; B.win((k - (nU - 1)/2)*(w/nU) + (r() - .5)*.3, 0, { w: .6, h: .6, frame: C.woodD, simple: true }); } });
    B.at([-w/2, y, 0], -PI/2, () => B.win((r() - .5)*2, 0, { w: .8, h: 1, frame: C.woodD, simple: true }));
    B.at([w/2, .3 + f*fh, d*.25], PI/2, () => B.door(0, { w: .9, step: false, col: B.pick([C.wood, "#4F6E8C", "#8C4A3A"]) }));
  }
  B.at([0, .3, d/2], 0, () => B.door(0, { w: 1.6, canopy: pal, col: "#5A7A98" }));
  B.sign("木ノ葉荘", 1.4, .4, [0, 3.0, d/2 + .06], 0, { bg: "#F6EFDC", fg: C.ink });
  // external stair on +x
  const sx = w/2 + .8, sw = 1.3;
  for (let f = 0; f < fl; f++){
    const y0 = .3 + f*fh, dir = f % 2 ? 1 : -1, z0 = dir < 0 ? d/2 - .3 : -d/2 + .3, z1 = -z0, n = 7;
    for (let i = 0; i < n; i++){ const t = (i + .5)/n; B.box(sw, .1, (Math.abs(z1 - z0))/n + .05, [sx, y0 + t*fh, z0 + (z1 - z0)*t], "#B9B2A6"); }
    B.tube([[sx + sw/2 - .05, y0 + .1, z0], [sx + sw/2 - .05, y0 + fh + .1, z1]], .07, "#8A847A", 4, 2);
    B.tube([[sx + sw/2, y0 + 1, z0], [sx + sw/2, y0 + fh + 1, z1]], .035, C.steelD, 5, 2);
    if (f > 0){ B.box(sw + .1, .14, d*.55, [sx, y0 + .05, z0 - dir*.0 + (dir < 0 ? -d*.22 : d*.22)*0], "#B9B2A6"); }
    B.box(.05, 1, d - .2, [sx + sw/2 + .04, y0 + fh + .6, 0], C.steelD); B.box(.04, .04, d - .2, [sx + sw/2 + .04, y0 + fh + 1.05, 0], C.steelD);
    for (const zz of [-d/2 + .2, d/2 - .2]) B.cyl(.05, .05, fh, [sx + sw/2 + .02, y0 + fh/2, zz], C.steelD, 5);
  }
  B.box(sw + .1, .14, d - .1, [sx, .3 + fl*fh + .05, 0], "#B9B2A6");
  // roof
  const ty = H + .34; B.tank([-w*.25 + r()*1.5, ty, -.8], 1.15); if (r() < .6) B.tank([w*.1 + r(), ty, -1.2], .9);
  B.body(w*.3, ty, .6, 2, 2.1, 2, wall, 10, 20); B.roof({ x: w*.3, y: ty + 2.1, z: .6, w: 2, d: 2, ov: .35, h: .6, n: 6, pal, radial: 20, courses: 2 });
  B.tube([[w/2 - .2, ty, -d/2 + .4], [w/2 + .12, ty - .3, -d/2 + .3], [w/2 + .12, .3, -d/2 + .3]], .07, C.pipe, 6, 6);
  B.pot(-w/2 + 1, d/2 - .6, .9, ty);
  B.cyl(.04, .04, 1.4, [-w/2 + .6, ty + .7, .8], C.steelD, 5); B.cyl(.04, .04, 1.4, [-w/2 + 3.6, ty + .7, .8], C.steelD, 5); B.laundry([-w/2 + .6, ty + 1.35, .8], [-w/2 + 3.6, ty + 1.35, .8], 4);
  for (let i = 0; i < 2; i++) B.pot(-1.6 - i*.6 + r()*.2, d/2 + .5, B.rnd(.8, 1.1));
  B.rbox(.4, .9, .3, .04, [1.4, .75, d/2 + .2], C.red);
  return B.done();
}

/* ============================== SHOPS ============================== */
function shopHouse(B, o){ // two-storey wooden shop, open ground-floor front. returns key heights
  const w = o.w, d = o.d, h1 = o.h1 ?? 3, h2 = o.h2 ?? 2.6, pal = o.pal, wall = o.wall ?? C.cream, wd = o.wood ?? C.wood, dk = o.dark ?? C.woodD, base = .25, y1 = base + h1;
  B.rbox(w + .3, base, d + .3, .05, [0, base/2, 0], C.stone);
  for (const s of [-1, 1]) B.box(.22, h1, d, [s*(w/2 - .11), base + h1/2, 0], wall);
  B.box(w, h1, .2, [0, base + h1/2, -d/2 + .1], wall); B.box(w - .44, h1 - .1, .04, [0, base + h1/2, -d/2 + .22], C.inside);
  B.box(w - .4, .06, d - .3, [0, base + .03, 0], C.woodL);
  for (const s of [-1, 1]) B.box(.26, h1, .26, [s*(w/2 - .13), base + h1/2, d/2 - .13], dk);
  if (w > 5.5) for (const s of [-1, 1]) B.box(.2, h1, .2, [s*w/6, base + h1/2, d/2 - .13], dk);
  B.box(w + .1, .32, .3, [0, y1 - .16, d/2 - .13], dk);
  if (o.counter !== false){ const cw = o.counterW ?? w*.5, cx = o.counterX ?? -w*.18; B.box(cw, .9, .55, [cx, base + .45, d/2 - .6], wd); B.box(cw + .1, .07, .65, [cx, base + .93, d/2 - .6], C.woodL); }
  B.body(0, y1, 0, w + .05, h2, d, wall, 8, 24);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(.2, h2, .2, [sx*(w/2 - .02), y1 + h2/2, sz*(d/2 - .02)], dk);
  B.box(w + .1, .2, .14, [0, y1 + .1, d/2], dk);
  if (o.upWin !== false) B.at([0, y1 + 1.35, d/2], 0, () => { const n = o.upN ?? (w > 6 ? 3 : 2); for (let i = 0; i < n; i++) B.win((i - (n - 1)/2)*w/n*1.05, 0, { w: .95, h: .95, frame: dk, curtain: B.chance(.4) ? B.pick(CLOTH) : null, flowers: B.chance(.25) }); });
  if (o.eave !== false) B.slope(Object.assign({ x: 0, y: y1 + .3, z: d/2 + .05, w: w + .5, D: 1.1, ang: .42, pal: o.eavePal || pal, t: .12 }, o.eave || {}));
  if (o.roof === "hip") B.roof({ y: y1 + h2, w, d, h: o.rh ?? 1.6, n: 7, ov: .7, pal, radial: 32, courses: 3 });
  else B.gable({ y: y1 + h2, w, d, h: o.rh ?? d*.3, ov: .7, ovx: .5, pal, wall });
  return { y1, top: y1 + h2, base };
}

TK.def("building", "yamanaka_flowers", { name: "Yamanaka Flowers", group: "Shops", role: "Ino's family flower shop — buckets of colour spill onto the street.", does: "Sells bouquets; Ino minds the counter and gossips with passers-by.",
  palette: ["#6EB84B", "#F25C78", "#F7D046", "#F4E6C8", "#A8723F", "#B070E0"], size: "8×8×8 m" }, (seed = 1) => {
  const B = new Bld(seed, 101), pal = ROOF.green, w = 6.4, d = 5.4;
  const S = shopHouse(B, { w, d, pal, wall: C.cream, counterW: 2.2, counterX: 1.6, eave: { w: w + .6 } });
  B.sign("山中花店", 3.2, .7, [0, S.y1 + .32 + .02, d/2 + .3], 0, { bg: "#F6EFDC", fg: "#2F7A3A", after: (x, W, H) => { x.fillStyle = "#F25C78"; for (const cx of [W*.07, W*.93]){ for (let k = 0; k < 5; k++){ x.beginPath(); x.arc(cx + Math.cos(k*1.26)*H*.12, H/2 + Math.sin(k*1.26)*H*.12, H*.1, 0, PI2); x.fill(); } } } });
  B.sign("花", .5, 1.2, [-w/2 - .05, S.y1 - .2, d/2 + .3], 0, { bg: "#F25C78", fg: "#FFFFFF", vertical: true });
  B.box(.08, .08, .5, [-w/2 - .05, S.y1 + .45, d/2 + .1], C.woodD);
  // stepped flower shelves and buckets
  const bk = ["#5C8FC9", "#9AA8B2", "#5C8FC9", "#C9C2B0"];
  for (const [sx, n] of [[-1.6, 6], [2.6, 4]]){
    for (let t = 0; t < 3; t++) B.box(n*.42 + .2, .08, .5, [sx, .45 + t*.42, d/2 + .5 - t*.42], C.woodL);
    for (const s of [-1, 1]) B.tube([[sx + s*(n*.21 + .05), .25, d/2 + 1], [sx + s*(n*.21 + .05), 1.4, d/2 - .1]], .04, C.woodD, 4, 2);
    for (let t = 0; t < 3; t++) for (let i = 0; i < n - t; i++){ const bx = sx - (n - t - 1)*.21 + i*.42, by = .5 + t*.42, bz = d/2 + .5 - t*.42;
      B.add(new THREE.CylinderGeometry(.16, .12, .3, 7, 1, true).translate(bx, by + .15, bz), bk[(i + t) % 4]);
      const fc = B.pick(FLOWER); B.ball([bx, by + .4, bz], .19, .13, .19, (i + t) % 2 ? C.leaf : C.leafD, 6, 4);
      for (let k = 0; k < 3; k++){ const a = k*2.1 + B.r(); B.ball([bx + Math.cos(a)*.11, by + .5 + B.r()*.1, bz + Math.sin(a)*.11], .085, .07, .085, k === 2 ? B.pick(FLOWER) : fc, 5, 3); } }
  }
  for (const s of [-1.8, 1.8]){ B.tube([[s, S.y1 + .2, d/2 + .9], [s, S.y1 - .3, d/2 + .9]], .012, C.rope, 3, 2); B.ball([s, S.y1 - .45, d/2 + .9], .26, .18, .26, "#9A6A3A", 8, 5); B.ball([s, S.y1 - .3, d/2 + .9], .3, .18, .3, C.leaf, 8, 5);
    for (let k = 0; k < 6; k++){ const a = k*1.05; B.ball([s + Math.cos(a)*.24, S.y1 - .34 - (k % 2)*.12, d/2 + .9 + Math.sin(a)*.24], .07, .07, .07, B.pick(FLOWER), 5, 4); } }
  for (let i = 0; i < 4; i++) B.pot(-w/2 + .6 + i*.55 + B.r()*.1, d/2 - .3 - (i % 2)*.4, 1, .25);
  B.rbox(.9, .5, .5, .05, [1.6, 1.45, d/2 - .6], "#F6EFDC"); for (let k = 0; k < 7; k++) B.ball([1.3 + k*.1, 1.85 + (k % 3)*.06, d/2 - .6], .07, .07, .07, FLOWER[k % 7], 5, 4);
  return B.done();
});

TK.def("building", "bbq_q", { name: "Yakiniku Q", group: "Shops", role: "Barbecue restaurant where Team Asuma celebrates (and Choji never stops eating).", does: "Grills meat all evening; red lanterns glow at the door, smoke curls from the vent.",
  palette: ["#D75D3C", "#D63A2E", "#2E3A5A", "#F4E6C8", "#6A4428", "#F7D046"], size: "10×9×8 m" }, (seed = 1) => {
  const B = new Bld(seed, 102), pal = ROOF.terra, w = 8.4, d = 6.8;
  const S = shopHouse(B, { w, d, pal, wall: C.cream2, roof: "hip", rh: 1.9, counter: false, upN: 3 });
  B.box(w - .6, 2.4, .1, [0, .25 + 1.2, d/2 - .2], "#7A4E2E");
  for (const s of [-1, 1]){ B.at([s*1.9, .25, d/2 - .15], 0, () => { B.box(1.4, 1.2, .06, [0, 1.45, .06], "#F6E7C4"); for (let i = 0; i < 5; i++) B.box(.05, 1.2, .07, [-.6 + i*.3, 1.45, .1], C.woodD); }); }
  B.at([0, .25, d/2 - .1], 0, () => { B.box(1.6, 2.3, .06, [0, 1.15, .05], C.inside); for (let i = 0; i < 4; i++) B.box(.38, .9, .03, [-.6 + i*.4, 1.9, .16], "#2E3A5A"); });
  B.sign("焼肉Q", 3.4, .9, [0, S.y1 + .65, d/2 + .3], 0, { bg: "#C8302A", fg: "#FFF4D8", bc: "#FFE08A", after: (x, W, H) => { x.strokeStyle = "#FFE08A"; x.lineWidth = H*.06; x.beginPath(); x.arc(W*.86, H/2, H*.3, 0, PI2); x.stroke(); } });
  B.sign("焼肉", .45, 1.3, [-.95, 1.9, d/2 + .2], 0, { bg: "#F6EFDC", fg: "#C8302A", vertical: true, rim: .05 });
  for (const s of [-1, 1]){ B.box(.06, .06, .6, [s*(w/2 - .1), S.y1 - .1, d/2 + .2], C.woodD); B.lantern([s*(w/2 - .1), S.y1 - .12, d/2 + .5], 1.05, C.red); }
  const vx = w/2 + .35; B.rbox(.6, .6, .6, .05, [vx, 2.2, -1], "#9AA0A4"); B.tube([[vx, 2.5, -1], [vx, S.top + 1.2, -1], [vx, S.top + 2.6, -1]], .22, "#9AA0A4", 10, 4); B.cyl(.32, .25, .3, [vx, S.top + 2.75, -1], "#7D8488", 10);
  const puffs = []; const sm = new Bld(seed, 9); for (let i = 0; i < 4; i++){ const s = FX.sprite(FX.smokeTex(), "#E8E2DA", .9, false); s.material.opacity = .45; s.position.set(vx, S.top + 3, -1); B.g.add(s); puffs.push(s); }
  B.ups.push(t => puffs.forEach((s, i) => { const k = (t*.25 + i/4) % 1; s.position.set(vx + k*.8 + Math.sin(t + i)*.15, S.top + 3 + k*2.6, -1 - k*.4); s.scale.setScalar(.6 + k*1.6); s.material.opacity = .5*(1 - k); }));
  B.at([-w/2 - .9, 0, 1.2], PI/2, () => { B.rbox(1.8, .1, .45, .03, [0, .5, 0], C.woodL); for (const s of [-1, 1]) B.box(.08, .45, .4, [s*.75, .25, 0], C.woodD); });
  B.rbox(.7, .45, .5, .04, [w/2 + .2, .23, 2.4], "#3A6EC0"); for (let i = 0; i < 6; i++) B.cyl(.06, .06, .3, [w/2 + .03 + (i % 3)*.17, .6, 2.3 + Math.floor(i/3)*.2], "#7A4A20", 6);
  return B.done();
});

TK.def("building", "tea_shop", { name: "Dango Tea House", group: "Shops", role: "Sweet shop with a red parasol and a felt bench — Itachi and Kisame once sat here.", does: "Serves tea and tricolour dango to shinobi on a break.",
  palette: ["#D63A2E", "#F4E6C8", "#F4A0C0", "#7CC06A", "#A8723F", "#3D7A2C"], size: "9×8×5 m" }, (seed = 1) => {
  const B = new Bld(seed, 103), pal = ROOF.green, w = 5.6, d = 4.4, h = 2.9;
  B.rbox(w + .3, .25, d + .3, .05, [0, .125, 0], C.stone);
  for (const s of [-1, 1]) B.box(.2, h, d, [s*(w/2 - .1), .25 + h/2, 0], C.cream); B.box(w, h, .2, [0, .25 + h/2, -d/2 + .1], C.cream); B.box(w - .4, h - .1, .04, [0, .25 + h/2, -d/2 + .22], C.inside);
  for (const s of [-1, 1]) B.box(.24, h, .24, [s*(w/2 - .12), .25 + h/2, d/2 - .12], C.woodD); B.box(w + .1, .3, .3, [0, .25 + h - .15, d/2 - .12], C.woodD);
  B.box(w - .4, .06, d - .3, [0, .28, 0], C.woodL);
  B.box(3.2, .95, .55, [-.8, .25 + .48, d/2 - .6], C.wood); B.box(3.3, .07, .65, [-.8, .25 + .96, d/2 - .6], C.woodL);
  for (let i = 0; i < 5; i++){ const x = -2 + i*.5, y = 1.32; B.tube([[x, y - .1, d/2 - .55], [x + .02, y + .42, d/2 - .55]], .012, "#E8D2A0", 3, 2); ["#F4A0C0", "#FFFFFF", "#7CC06A"].forEach((c, k) => B.ball([x + .01, y + .05 + k*.12, d/2 - .55], .06, .06, .06, c, 7, 5)); }
  B.cyl(.18, .14, .25, [.6, 1.35, d/2 - .6], "#5A4A3E", 8); B.cyl(.2, .2, .06, [1, 1.27, d/2 - .6], "#E8E0D0", 10);
  for (let i = 0; i < 3; i++) B.box(.7, .8, .03, [1.6 + (i - 1)*.75, .25 + h - .7, d/2 + .05], "#8C2A2A");
  B.roof({ y: .25 + h, w, d, h: 1.5, n: 7, ov: .8, pal, radial: 32, courses: 3 });
  B.sign("甘味処", 2.2, .55, [0, .25 + h - .42, d/2 + .06], 0, { bg: "#F6EFDC", fg: "#B8302A" });
  // bench with red felt + parasol
  const bx = .6, bz = d/2 + 1.8;
  B.box(2.2, .1, .75, [bx, .5, bz], C.woodL); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(.08, .45, .08, [bx + sx*.95, .23, bz + sz*.3], C.woodD);
  B.rbox(2.1, .05, .85, .02, [bx, .57, bz], "#D23A30"); B.box(2.1, .25, .03, [bx, .44, bz + .42], "#D23A30");
  B.cyl(.1, .07, .1, [bx + .5, .64, bz], "#E8E0D0", 8); B.cyl(.06, .05, .08, [bx + .7, .63, bz + .1], "#F0EAD8", 8);
  for (let i = 0; i < 2; i++){ B.box(.4, .03, .14, [bx - .4 + i*.25, .61, bz + .1 - i*.05], "#F0EAD8"); for (let k = 0; k < 3; k++) B.ball([bx - .5 + i*.25 + k*.1, .66, bz + .1 - i*.05], .045, .045, .045, ["#F4A0C0", "#FFFFFF", "#7CC06A"][k], 6, 4); }
  const px = bx + 1.25, pz = bz - .3; B.cyl(.04, .04, 2.8, [px, 1.4, pz], C.woodD, 6);
  const prof = [[.05, 2.55], [1.7, 2.3], [1.65, 2.36], [.9, 2.72], [.12, 2.92]];
  B.add(paint(TK.loft(prof.map(([rr, yy]) => ({ c: [px, yy, pz], rx: rr, rz: rr })), 20, { top: 0 }), (c, n, ti) => n.y < 0 ? (Math.floor(ti/2) % 2 ? "#F0D8B0" : "#E6C89A") : (Math.floor(ti/2) % 2 ? "#D63A2E" : "#C42E26")), "#fff");
  B.ball([px, 2.98, pz], .09, .09, .09, C.ink, 6, 4);
  // nobori banner
  const nx = -w/2 - .5, nz = d/2 + .8; B.cyl(.035, .035, 3.4, [nx, 1.7, nz], C.woodD, 6); B.box(.04, .04, .7, [nx, 3.25, nz + .3], C.woodD);
  B.sign("だんご", .62, 2.1, [nx, 2.15, nz + .32], PI/2, { bg: "#F6EFDC", fg: "#C42E26", vertical: true, board: false, after: (x, W, H) => { x.fillStyle = "#C42E26"; x.fillRect(0, 0, W*.12, H); } });
  B.sign("だんご ", .62, 2.1, [nx - .01, 2.15, nz + .32], -PI/2, { bg: "#F6EFDC", fg: "#C42E26", vertical: true, board: false });
  for (let i = 0; i < 2; i++) B.pot(-w/2 + .4 + i*.6, d/2 + .5, .9);
  return B.done();
});

TK.def("building", "weapon_shop", { name: "Ninja Tool Shop", group: "Shops", role: "Weapons and ninja tools — Tenten's favourite window display.", does: "Sells kunai, shuriken, scrolls and swords; the blacksmith sharpens out back.",
  palette: ["#3874C2", "#9FB0BC", "#2A2224", "#F4E6C8", "#6A4428", "#D63A2E"], size: "8×8×8 m" }, (seed = 1) => {
  const B = new Bld(seed, 104), pal = ROOF.blue, w = 6.6, d = 5.6, steel = "#B8C6CE", dk = "#2E3036";
  const S = shopHouse(B, { w, d, pal, wall: C.cream2, wood: "#7A5232", counterW: 2.6, counterX: 1.4, eavePal: ["#5A6470", "#4E5864", "#2E3440"] });
  B.sign("忍具", 2.6, .8, [0, S.y1 + .55, d/2 + .3], 0, { bg: C.ink, fg: "#F2D04A", bc: "#C8A030" });
  B.sign("武器", .45, 1.2, [w/2 + .05, S.y1 - .5, d/2 + .2], 0, { bg: "#F6EFDC", fg: C.red, vertical: true });
  // big shuriken sign on the roof edge
  const sh = new THREE.Shape(); for (let i = 0; i < 8; i++){ const a = i/8*PI2 + PI/4, rr = i % 2 ? .22 : .9; i ? sh.lineTo(Math.cos(a)*rr, Math.sin(a)*rr) : sh.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); }
  const sg = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }); sg.translate(0, 0, -.05);
  B.add(sg.translate(-w/2 + .9, S.top + .8, d/2 + .1), steel); B.cyl(.12, .12, .2, [-w/2 + .9, S.top + .8, d/2 + .1], dk, 10, [PI/2, 0, 0]); B.box(.1, 1, .1, [-w/2 + .9, S.top + .1, d/2 - .1], C.woodD);
  // outside display rack with swords + kunai board
  B.at([-1.6, 0, d/2 + .9], 0, () => {
    for (const s of [-1, 1]) B.box(.1, 1.6, .1, [s*1, .8, 0], C.woodD); B.box(2.1, .1, .12, [0, 1.5, 0], C.woodD); B.box(2.1, .1, .12, [0, .45, 0], C.woodD);
    for (let i = 0; i < 5; i++){ const x = -.75 + i*.38; B.box(.06, .85, .015, [x, 1.0, .08], steel, [0, 0, .04]); B.box(.15, .03, .06, [x - .01, .55, .08], C.gold); B.box(.06, .3, .05, [x - .02, .38, .08], i % 2 ? C.redD : dk); }
  });
  B.at([2.1, 0, d/2 + .2], 0, () => { B.box(1.4, 1.1, .08, [0, 1.35, 0], "#8A5A34"); B.box(.08, .8, .08, [-.5, .4, 0], C.woodD); B.box(.08, .8, .08, [.5, .4, 0], C.woodD);
    for (let i = 0; i < 6; i++){ const x = -.45 + (i % 3)*.45, y = 1.6 - Math.floor(i/3)*.5; B.box(.05, .3, .02, [x, y, .06], steel, [0, 0, .4]); B.cyl(.05, .05, .04, [x - .07, y - .16, .06], dk, 6, [PI/2, 0, 0]); } });
  B.at([0, 0, d/2 - .6], 0, () => { for (let i = 0; i < 3; i++) B.ball([.9 + i*.35, 1.32, 0], .07, .07, .07, i === 1 ? C.red : "#F0E6C8", 6, 4); B.cyl(.06, .06, .5, [1.9, 1.3, 0], "#F0E6C8", 8, [0, 0, PI/2]); });
  B.cyl(.5, .5, .12, [-w/2 - .6, 1.3, .4], "#E8DCC0", 16, [PI/2, 0, PI/2]); B.cyl(.33, .33, .13, [-w/2 - .6, 1.3, .4], C.red, 14, [PI/2, 0, PI/2]); B.cyl(.14, .14, .14, [-w/2 - .6, 1.3, .4], "#E8DCC0", 10, [PI/2, 0, PI/2]); B.box(.08, 1.2, .08, [-w/2 - .6, .6, .4], C.woodD);
  return B.done();
});

TK.def("building", "shop_row", { name: "Market Street Row", group: "Shops", role: "Three little shops under blue awnings — the busy heart of the main street.", does: "General store, greengrocer and bookshop; shopkeepers call out to the crowd.",
  palette: ["#3C78C8", "#F4E6C8", "#F39A33", "#A8723F", "#36AEA4", "#7CC06A"], size: "15×8×8 m" }, (seed = 1) => {
  const B = new Bld(seed, 105), units = [["雑貨", ROOF.orange, 4.6, 2.6], ["八百屋", ROOF.teal, 4.8, 2.3], ["本屋", ROOF.terra, 4.4, 2.8]], aw = ["#3C78C8", "#F6F2EA", "#2A548E"];
  const tot = units.reduce((a, u) => a + u[2], 0); let x = -tot/2;
  units.forEach(([txt, pal, w, h2], i) => { const cx = x + w/2; x += w; const d = 5.6 - (i % 2)*.4;
    B.at([cx, 0, 0], 0, () => {
      const S = shopHouse(B, { w, d, pal, h2, wall: i === 1 ? C.cream2 : C.cream, eave: { pal: aw, stripe: .45, ang: .3, D: 1.5, w: w + .2, t: .06, valance: "#2A548E", y: 3.2 }, counterW: w*.6, counterX: 0, upN: 2 });
      B.sign(txt, 1.9, .55, [0, S.y1 + .7, d/2 + .15], 0, { bg: "#F6EFDC", fg: C.ink });
      for (const s of [-1, 1]) B.tube([[s*(w/2 - .1), 3.15, d/2 + .05], [s*(w/2 - .1), 2.62, d/2 + 1.45]], .025, C.steelD, 4, 2);
      if (i === 1){ for (let k = 0; k < 4; k++){ const bx = -1.5 + k*1, c = ["#E8432E", "#F39A33", "#7CC06A", "#8A4FB0"][k]; B.box(.8, .35, .5, [bx, .43, d/2 + .5], C.woodL); for (let q = 0; q < 6; q++) B.ball([bx - .25 + (q % 3)*.25, .7, d/2 + .38 + Math.floor(q/3)*.22], .12, .11, .12, c, 7, 5); } }
      if (i === 0){ B.box(1, .5, .6, [-1.3, .5, d/2 + .45], C.woodL); for (let k = 0; k < 4; k++) B.cyl(.1, .1, .3, [-1.6 + k*.2, .9, d/2 + .45], B.pick(CLOTH), 7); B.add(new THREE.CylinderGeometry(.4, .34, .7, 10).translate(1.4, .6, d/2 + .5), "#B5884E"); for (let k = 0; k < 5; k++) B.cyl(.03, .03, 1.1, [1.3 + k*.05, 1.1, d/2 + .5], C.woodL, 4, [0, 0, (k - 2)*.12]); }
      if (i === 2){ B.box(1.6, .9, .5, [0, .7, d/2 + .4], C.wood); for (let k = 0; k < 9; k++) B.box(.13, .4 + (k % 3)*.05, .3, [-.65 + k*.16, 1.35, d/2 + .4], B.pick(["#C8402E", "#3C78C8", "#F2C94C", "#4E8A40", "#F3F0E8"]), [0, 0, (k % 4 === 3) ? .2 : 0]); }
    });
  });
  B.ac([tot/2, 4.5, -1], PI/2); B.tank([-tot/2 + 1.6, 6.15, -1.8], .7, { legs: .4 });
  return B.done();
});

TK.def("building", "hospital", { name: "Konoha Hospital", group: "Shops", role: "The village hospital — medical ninja on call day and night.", does: "Treats injured shinobi; Sakura and Tsunade's medics work the wards.",
  palette: ["#F7F2E4", "#36AEA4", "#D63A2E", "#3D628C", "#C2B9A8", "#F39A33"], size: "24×14×17 m" }, (seed = 1) => {
  const B = new Bld(seed, 106), w = 17, d = 9.5, fl = 4, fh = 3.2, H = fl*fh + .4, wall = "#F7F2E6", teal = ROOF.teal, band = "#7CC4C0";
  B.rbox(w + .5, .4, d + .5, .06, [0, .2, 0], C.stoneD);
  B.body(0, .4, 0, w, H - .4, d, wall, 12, 32);
  for (let f = 1; f < fl; f++) B.slab(0, .4 + f*fh - .14, 0, w + .2, .24, d + .2, band, band, 12, 32);
  B.slab(0, H, 0, w + .5, .4, d + .5, "#6CC0B8", teal[2], 12, 32);
  for (let f = 0; f < fl; f++){ const y = .4 + f*fh + 1.7, n = 7;
    B.at([0, y, d/2], 0, () => { for (let k = 0; k < n; k++){ const x = (k - (n - 1)/2)*2.3; if (f === 0 && Math.abs(x) < 3) continue; B.win(x, 0, { w: 1.3, h: 1.3, frame: "#B8C8D0", sill: "#D8D2C4", curtain: B.chance(.3) ? "#E8F0F2" : null }); } });
    B.at([0, y, -d/2], PI, () => { for (let k = 0; k < n; k++) B.win((k - (n - 1)/2)*2.3, 0, { w: 1.2, h: 1.2, frame: "#B8C8D0", simple: true }); });
    B.at([-w/2, y, 0], -PI/2, () => { for (let k = 0; k < 2; k++) B.win((k - .5)*3.6, 0, { w: 1.2, h: 1.2, frame: "#B8C8D0", simple: true }); });
  }
  // entrance block
  B.body(0, .4, d/2 + 1.3, 6, 3.4, 2.8, wall, 10, 24); B.slab(0, 3.8, d/2 + 1.6, 7.4, .3, 3.6, band, teal[2]);
  B.at([0, .4, d/2 + 2.7], 0, () => { B.box(3, 2.5, .08, [0, 1.25, .02], "#6A9AC0"); B.box(.08, 2.5, .1, [0, 1.25, .08], "#B8C8D0"); B.box(3.2, .12, .12, [0, 2.55, .08], "#B8C8D0"); B.box(4, .2, .9, [0, -.1, .5], C.stone); });
  for (const s of [-1, 1]) B.cyl(.14, .14, 3.4, [s*3.4, 2.1, d/2 + 3.1], wall, 10);
  B.sign("木ノ葉病院", 4.2, .75, [0, 3.2, d/2 + 2.72], 0, { bg: "#F6EFDC", fg: "#2A3A50", rim: .1 });
  const cross = (p, s) => { B.cyl(s, s, .14, p, "#FFFFFF", 24, [PI/2, 0, 0]); B.add(TK.ellip([p[0], p[1], p[2]], s + .07, s + .07, .05, 24, 4), C.red); B.box(s*1.2, s*.38, .1, [p[0], p[1], p[2] + .08], C.red); B.box(s*.38, s*1.2, .1, [p[0], p[1], p[2] + .08], C.red); };
  cross([0, H - 1.3, d/2 + .1], .95);
  // round stair tower + roof gear
  const tx = w/2 + .8; B.drum(tx, 0, -.5, 2.3, H + 2.4, wall, 24);
  for (let f = 1; f < 6; f++) B.drum(tx, f*3, -.5, 2.35, .18, band, 24);
  for (let f = 0; f < 5; f++){ const a = PI*.35 + (f % 2)*.25; B.at([tx + Math.sin(a)*2.27, f*3 + 1.6, -.5 + Math.cos(a)*2.27], a, () => B.win(0, 0, { w: .6, h: 1.1, frame: "#B8C8D0", simple: true })); }
  B.roof({ x: tx, z: -.5, y: H + 2.4, w: 4.6, d: 4.6, ov: .6, h: 3, pal: teal, radial: 28, courses: 4, curve: 1.6, finial: true });
  B.at([tx, H + 1.3, -.5 + 2.32], 0, () => cross([0, 0, 0], .55));
  B.tank([-w*.3, H + .4, -1.5], 1.4); B.tank([-w*.3 + 2.4, H + .4, -2], 1.1);
  B.body(-2, H + .4, 1, 3, 2.2, 2.6, wall, 10, 20); B.slab(-2, H + 2.6, 1, 3.4, .25, 3, "#6CC0B8", teal[2]);
  for (let i = 0; i < 4; i++) B.ac([-w/2, 1.4 + i*3.2, 2.5 - (i % 2)*1.3], -PI/2);
  for (let i = 0; i < 4; i++) B.pot(-4 + i*.7 + (i > 1 ? 7 : 0), d/2 + 2.6, 1.1);
  return B.done();
});

TK.def("building", "market_stall", { name: "Market Stall", group: "Shops", role: "A fruit and vegetable stall under a striped cloth canopy.", does: "Sells apples, persimmons and greens; the grocer weighs them on a hand scale.",
  palette: ["#F39A33", "#F6EFDC", "#E8432E", "#7CC06A", "#CB9A5C", "#8A4FB0"], size: "4×3×3 m" }, (seed = 1) => {
  const B = new Bld(seed, 107), w = 3.2, d = 1.8, cl = B.pick([["#F39A33", "#F6EFDC", "#C46A1E"], ["#3C78C8", "#F6EFDC", "#2A548E"], ["#D63A2E", "#F6EFDC", "#A3271F"]]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(.1, sz > 0 ? 2.25 : 2.65, .1, [sx*w/2, sz > 0 ? 1.125 : 1.325, sz*d/2], C.woodD);
  B.slope({ x: 0, y: 2.75, z: -d/2 - .1, w: w + .4, D: d + .7, ang: .24, pal: cl, stripe: .4, t: .06, valance: cl[2] });
  B.box(w, .1, d, [0, .9, 0], C.woodL); B.box(w - .1, .7, d - .1, [0, .5, 0], C.wood); for (let i = 0; i < 5; i++) B.box(.04, .7, .02, [-w/2 + .3 + i*.65, .5, d/2 - .03], C.woodD);
  const fr = [["#E8432E", .11], ["#F39A33", .1], ["#7CC06A", .16], ["#8A4FB0", .09], ["#F2C94C", .1], ["#B8302A", .1]];
  for (let k = 0; k < 6; k++){ const bx = -1.15 + (k % 3)*1.15, bz = k < 3 ? .4 : -.35, [c, fs] = fr[(k + Math.floor(B.r()*2)) % 6], by = k < 3 ? .95 : 1.25;
    if (k >= 3) B.box(1, .3, .5, [bx, 1.1, bz], C.woodL);
    B.add(paint(new THREE.CylinderGeometry(.45, .32, .2, 10, 1, true), () => "#C8A060").translate(bx, by + .1, bz), "#fff"); B.cyl(.32, .32, .02, [bx, by + .01, bz], "#C8A060", 10);
    for (let q = 0; q < 7; q++){ const a = q*.9, rr = q ? .22 : 0; B.ball([bx + Math.cos(a)*rr, by + .22 + (q ? 0 : .08), bz + Math.sin(a)*rr*.8], fs, fs*.9, fs, c, 7, 5); } }
  B.sign("八百屋", 1.4, .4, [0, 2.45, d/2 + .45], 0, { bg: "#F6EFDC", fg: C.ink });
  for (let i = 0; i < 2; i++){ B.box(.6, .4, .45, [-1.2 + i*2.4, .2, d/2 + .5], C.woodL); for (let q = 0; q < 4; q++) B.ball([-1.35 + i*2.4 + (q % 2)*.3, .48, d/2 + .4 + Math.floor(q/2)*.2], .14, .12, .14, i ? "#F2C94C" : "#7CC06A", 7, 5); }
  B.tube([[1.3, 2.4, .6], [1.3, 2.0, .6]], .01, C.rope, 3, 2); B.cyl(.2, .2, .03, [1.3, 1.96, .6], "#A9BCC6", 10);
  return B.done();
});

/* ============================== CLAN & SHRINES ============================== */
const wallRun = (B, x0, x1, o) => { // plaster wall on stone footing with a little tiled coping roof, from x0 to x1 at z
  const L = Math.abs(x1 - x0), cx = (x0 + x1)/2, h = o.h ?? 2.6, z = o.z ?? 0;
  B.rbox(L, .6, .75, .06, [cx, .3, z], o.stone || C.stoneD); B.box(L, h - .6, .5, [cx, .6 + (h - .6)/2, z], o.wall || C.white);
  B.box(L, .18, .54, [cx, h - .55, z], o.trim || C.woodD);
  B.gable({ x: cx, y: h, z, w: L, d: .5, h: .32, ov: .28, ovx: .05, pal: o.pal, sag: .03, stripe: .5, zs: 1 });
};

TK.def("building", "hyuga_gate", { name: "Hyuga Compound Gate", group: "Clan & Shrines", role: "Main gate of the Hyuga clan estate — strict, old and dignified.", does: "Branch-house guards watch the gate; Hinata and Neji train in the courtyard beyond.",
  palette: ["#4A5A70", "#F7F2E4", "#6A4428", "#C2B9A8", "#E8B840", "#2A2224"], size: "18×5×6 m" }, (seed = 1) => {
  const B = new Bld(seed, 201), pal = ["#56677E", "#4A5A70", "#2E3A4A"], dk = C.woodK;
  for (const s of [-1, 1]) wallRun(B, s*3, s*8.5, { pal, wall: C.white, h: 2.7 });
  for (const s of [-1, 1]){ B.rbox(.5, 4.2, .5, .05, [s*2.2, 2.1, .2], dk); B.rbox(.34, 3.6, .34, .04, [s*2.2, 1.8, -1.3], dk); B.rbox(.6, .4, .6, .04, [s*2.2, .2, .2], C.stoneD);
    B.box(.3, .22, 1.7, [s*2.2, 3.1, -.55], dk); B.box(.8, 3, .7, [s*2.6, 1.5, .2], C.white); }
  B.box(5.2, .4, .46, [0, 3.9, .2], dk); B.box(5, .26, .3, [0, 3.2, .2], dk); B.box(4.6, .2, .3, [0, 3.6, -1.3], dk);
  B.at([0, 0, .15], 0, () => { for (const s of [-1, 1]){ B.box(1.92, 3.05, .14, [s*.98, 1.6, 0], C.wood);
    for (const y of [.5, 1.6, 2.7]){ B.box(1.92, .1, .05, [s*.98, y, .09], "#3A3A3E"); for (let i = 0; i < 5; i++) B.cyl(.04, .04, .05, [s*(.2 + i*.38), y, .11], C.gold, 6, [PI/2, 0, 0]); }
    B.ball([s*.18, 1.5, .12], .07, .07, .04, C.gold, 8, 5); } });
  B.gable({ y: 4.3, z: -.55, w: 5.4, d: 2.6, h: 1.0, ov: .55, ovx: .7, pal }); B.box(4.4, .3, 2.2, [0, 4.2, -.55], dk);
  B.sign("日向", .6, .9, [0, 3.25, .46], 0, { bg: C.ink, fg: "#F2E6C4", vertical: true, bc: C.gold });
  for (const s of [-1, 1]){ const lx = s*3.6, lz = 1.8; // stone lantern
    B.cyl(.4, .48, .25, [lx, .13, lz], C.stoneD, 8); B.cyl(.12, .15, .9, [lx, .7, lz], C.stone, 8); B.cyl(.32, .25, .18, [lx, 1.2, lz], C.stone, 6);
    B.rbox(.48, .42, .48, .04, [lx, 1.5, lz], C.stone); B.box(.26, .22, .5, [lx, 1.5, lz], "#E8C070"); B.cyl(.06, .55, .32, [lx, 1.86, lz], C.stoneD, 6); B.ball([lx, 2.07, lz], .09, .1, .09, C.stoneD, 6, 4); B.glow([lx, 1.5, lz], "#FFC070", .7); }
  return B.done();
});

TK.def("building", "uchiha_gate", { name: "Uchiha District Gate", group: "Clan & Shrines", role: "Entrance to the Uchiha district — the red-white fan crest on every wall.", does: "Once the Military Police clan's home; Sasuke still walks these quiet streets.",
  palette: ["#D8302A", "#F6F2EA", "#2A3550", "#C04A2F", "#F4E6C8", "#2A2224"], size: "18×4×7 m" }, (seed = 1) => {
  const B = new Bld(seed, 202), pal = ROOF.terra, dk = "#3A2A24";
  for (const s of [-1, 1]){ wallRun(B, s*3.2, s*8.6, { pal, wall: C.cream, stone: "#8E7E70", h: 2.8 }); B.crest([s*5.9, 1.75, .27], 0, .62); }
  for (const s of [-1, 1]){ B.rbox(.45, 5.2, .45, .05, [s*2.6, 2.6, 0], dk); B.rbox(.65, .5, .65, .05, [s*2.6, .25, 0], C.stoneD); }
  B.box(6.6, .45, .55, [0, 5.0, 0], dk); B.box(5.4, .3, .35, [0, 4.1, 0], dk);
  B.gable({ y: 5.25, w: 6.2, d: 1.2, h: .55, ov: .5, ovx: .55, pal, sag: .06 });
  B.crest([0, 4.6, .2], 0, .42);
  for (const s of [-1, 1]){ B.at([s*1.25, 0, .02], 0, () => { B.box(1.7, 2.3, .04, [0, 2.75, 0], "#2A3550"); B.box(1.8, .1, .1, [0, 3.9, 0], dk); }); B.crest([s*1.25, 2.95, .04], 0, .42); }
  for (const s of [-1, 1]){ B.box(.06, .06, .7, [s*2.6, 3.8, .45], dk); B.lantern([s*2.6, 3.78, .8], 1.0, C.red); }
  B.sign("うちは", 1.5, .45, [0, 4.1, .18], 0, { bg: "#F6EFDC", fg: C.ink, rim: .08 });
  for (let i = 0; i < 2; i++) B.pot(-3.8 + i*.6, 1, 1); B.pot(4, .9, 1.1);
  return B.done();
});

TK.def("building", "naka_shrine", { name: "Naka Shrine", group: "Clan & Shrines", role: "The Uchiha clan's shrine, a red torii and a small wooden hall.", does: "Hides the Uchiha stone tablet beneath the floor; quiet except for the bell rope.",
  palette: ["#D63A2E", "#2A2224", "#4C8877", "#A8723F", "#C2B9A8", "#F6EFDC"], size: "8×14×6 m" }, (seed = 1) => {
  const B = new Bld(seed, 203), red = "#D84A30", blk = C.ink, cp = ["#5AA08C", "#4C8877", "#2F5E52"];
  const tz = 5.2; // torii
  for (const s of [-1, 1]){ B.cyl(.2, .24, 4.2, [s*1.8, 2.1, tz], red, 12, [0, 0, s*.025]); B.cyl(.27, .3, .45, [s*1.8, .22, tz], blk, 12); }
  B.box(4.8, .24, .2, [0, 3.35, tz], red); B.box(.2, .55, .18, [0, 3.75, tz], red);
  B.add(TK.tube([[-3, 4.5, tz], [-1.5, 4.25, tz], [0, 4.2, tz], [1.5, 4.25, tz], [3, 4.5, tz]], () => [.22, .14], 8, { seg: 16, side: [0, 0, 1], n: 6 }), red);
  B.add(TK.tube([[-3.15, 4.72, tz], [-1.5, 4.46, tz], [0, 4.42, tz], [1.5, 4.46, tz], [3.15, 4.72, tz]], () => [.26, .12], 8, { seg: 16, side: [0, 0, 1], n: 6 }), blk);
  B.sign("南賀ノ神社", .42, 1.05, [0, 3.85, tz + .13], 0, { bg: C.ink, fg: C.gold, vertical: true, rim: .07, bc: C.gold });
  // stone path
  for (let i = 0; i < 9; i++){ const z = tz + 1 - i*.95; B.rbox(1.1 + (i % 2)*.2, .08, .8, .03, [(i % 3 - 1)*.08, .04, z], i % 2 ? C.stone : "#B2A998"); }
  // hall
  const hz = -2.6;
  B.rbox(5, .7, 4.4, .06, [0, .35, hz], C.stoneD); B.box(4.4, .12, 3.9, [0, .76, hz], C.wood);
  for (let i = 0; i < 3; i++) B.box(1.6, .2, .4, [0, .1 + i*.22, hz + 2.4 - i*.3], C.stone);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl(.13, .13, 2.45, [sx*1.9, 2.02, hz + sz*1.7], red, 8);
  B.box(3.6, 2.3, 3.2, [0, 1.98, hz - .1], C.wood); B.box(3.85, .2, 3.5, [0, 3.2, hz], C.woodD);
  B.at([0, .82, hz + 1.5], 0, () => { B.box(3.2, 2.1, .05, [0, 1.05, .06], C.inside); for (let i = 0; i < 15; i++) B.box(.05, 2.1, .08, [-1.5 + i*.215, 1.05, .1], C.woodL); for (const y of [.3, 1.05, 1.8]) B.box(3.2, .07, .09, [0, y, .11], C.woodD); });
  B.gable({ y: 3.3, z: hz, w: 3.9, d: 3.5, h: 1.4, ov: 1.0, ovx: .7, pal: cp, wall: C.woodL });
  B.add(TK.tube([[-1.8, 2.72, hz + 1.95], [0, 2.45, hz + 2.05], [1.8, 2.72, hz + 1.95]], t => [.08 + .06*Math.sin(t*PI), .08 + .06*Math.sin(t*PI)], 6, { seg: 12 }), "#E8D8A8");
  for (let i = 0; i < 4; i++){ const x = -1.2 + i*.8, y = 2.72 - .27*Math.sin((i/3*.8 + .1)*PI) - .18; B.box(.12, .2, .02, [x, y, hz + 2.08], "#FFFFFF", [0, 0, .3]); B.box(.12, .2, .02, [x + .06, y - .17, hz + 2.08], "#FFFFFF", [0, 0, -.3]); }
  B.tube([[0, 2.5, hz + 2.05], [.03, 1.9, hz + 2.1], [0, 1.25, hz + 2.1]], .035, "#D84A30", 5, 6); B.ball([0, 2.55, hz + 2.05], .16, .16, .16, C.gold, 8, 6);
  B.rbox(1.2, .55, .6, .04, [0, 1.12, hz + 2.3], C.woodD); for (let i = 0; i < 5; i++) B.box(1.1, .03, .05, [0, 1.4, hz + 2.05 + i*.12], C.woodL);
  for (const s of [-1, 1]){ const lx = s*2.2, lz = .9;
    B.cyl(.38, .46, .25, [lx, .13, lz], C.stoneD, 8); B.cyl(.12, .14, .9, [lx, .7, lz], C.stone, 8); B.cyl(.3, .24, .18, [lx, 1.2, lz], C.stone, 6);
    B.rbox(.44, .4, .44, .04, [lx, 1.48, lz], C.stone); B.box(.24, .2, .46, [lx, 1.48, lz], "#E8C070"); B.cyl(.06, .52, .3, [lx, 1.83, lz], C.stoneD, 6); B.ball([lx, 2.03, lz], .09, .1, .09, C.stoneD, 6, 4); }
  for (let i = 0; i < 5; i++){ const a = i*1.3, rr = 3.2 + B.r(); B.ball([Math.cos(a)*rr*.9, .25, hz + Math.sin(a)*rr*.5 - 1], .5, .4, .5, i % 2 ? C.leaf : C.leafD, 8, 6); }
  return B.done();
});

TK.def("building", "training_ground", { name: "Training Ground 3", group: "Clan & Shrines", role: "The memorial stone and three wooden posts of Kakashi's bell test.", does: "Team 7 trains here; Kakashi visits the memorial stone every morning.",
  palette: ["#5E6B78", "#9A6A3E", "#CDB78A", "#62B04A", "#C2B9A8", "#3C8338"], size: "12×5×3 m" }, (seed = 1) => {
  const B = new Bld(seed, 204);
  // memorial stone: irregular slab on a footing
  const st = TK.rbox(1.5, 2.5, .5, .12, 2), p = st.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i); p.setX(i, x*(1 - (y + 1.25)*.08) + Math.sin(y*3)*.04); if (y > 1) p.setY(i, y + Math.sin(x*3.3 + 1)*.18); } st.computeVertexNormals();
  B.add(st.translate(-4.2, 1.6, -.4), (c, n) => n.y > .6 ? "#7E8C98" : "#5E6B78"); B.rbox(2.2, .4, 1, .08, [-4.2, .2, -.4], C.stoneD); B.rbox(2.6, .14, 1.6, .05, [-4.2, .07, -.3], C.stone);
  B.sign("慰霊碑", .9, 1.6, [-4.2, 1.6, -.14], 0, { board: false, draw: (x, W, H) => { x.fillStyle = "#5E6B78"; x.fillRect(0, 0, W, H); x.fillStyle = "#3A4450"; x.font = `bold ${W*.26}px ${FONT}`; x.textAlign = "center"; ["慰", "霊", "碑"].forEach((s, i) => x.fillText(s, W/2, H*.18 + i*W*.3));
    x.fillStyle = "rgba(40,48,58,.75)"; for (let c = 0; c < 6; c++) for (let r = 0; r < 9; r++) if ((c*7 + r*3) % 5) x.fillRect(W*.1 + c*W*.14, H*.56 + r*H*.045, W*.07, H*.03); } });
  B.ball([-3.5, .25, .4], .1, .12, .1, "#F2F0E8", 6, 4); B.cyl(.1, .08, .2, [-3.2, .25, .3], "#D8C8A8", 8); for (let k = 0; k < 4; k++) B.ball([-3.5 + (k - 1.5)*.06, .32, .4], .05, .05, .05, FLOWER[k], 5, 4);
  // three training posts
  [[0, 0, .03], [2.3, -.5, -.05], [4.4, .2, .02]].forEach(([x, z, lean], i) => {
    B.add(paint(new THREE.CylinderGeometry(.2, .22, 1.6, 12, 1), (c, n) => n.y > .7 ? "#D9B07A" : "#9A6A3E").translate(0, .8, 0).rotateZ(lean).translate(x, 0, z), "#fff");
    for (const y of [.95, 1.2]) B.add(new THREE.TorusGeometry(.215, .03, 4, 14).rotateX(PI/2).translate(0, y, 0).rotateZ(lean).translate(x, 0, z), C.rope);
    for (let k = 0; k < 6; k++){ const a = k/6*PI2 + i; B.add(TK.tube([[x + Math.cos(a)*.3, 0, z + Math.sin(a)*.3], [x + Math.cos(a)*.38 + .03, .22 + (k % 3)*.06, z + Math.sin(a)*.38]], t => [.05*(1 - t), .015], 3, { seg: 2 }), k % 2 ? C.leaf : C.leafL); }
  });
  B.add(paint(new THREE.CylinderGeometry(.36, .42, .35, 12), (c, n) => n.y > .7 ? "#D9B07A" : "#8A5E36").translate(1.2, .17, 1.2), "#fff");
  for (let i = 0; i < 6; i++){ const x = -6 + i*2.4 + B.r(), z = 1.3 + B.r()*.8; if (B.chance(.5)) B.ball([x, .12, z], .3 + B.r()*.2, .2, .3, i % 2 ? "#A49C8E" : "#8E877B", 7, 5);
    else for (let k = 0; k < 5; k++){ const a = k*1.25; B.add(TK.tube([[x + Math.cos(a)*.1, 0, z + Math.sin(a)*.1], [x + Math.cos(a)*.22, .35 + (k % 2)*.12, z + Math.sin(a)*.22]], t => [.06*(1 - t), .02], 3, { seg: 2 }), k % 2 ? C.leaf : C.leafL); } }
  return B.done();
});

/* ============================== STREET PROPS ============================== */
const prop = (id, meta, fn) => TK.def("prop", id, Object.assign({ group: "Street props" }, meta), fn);

prop("power_pole", { name: "Utility Pole", role: "Wooden utility pole with sagging wires to the next one (12 m along +x).", does: "Carries power across the rooftops; crows sit on the wires.",
  palette: ["#7A5434", "#2A2224", "#F2F0E8", "#7A8C98", "#A9BCC6", "#CDB78A"], size: "2.4×0.6×9 m (wires reach x+12)" }, (seed = 1) => {
  const B = new Bld(seed, 301), H = 8.6, L = 12, wood = "#7A5434";
  B.cyl(.1, .15, H, [0, H/2, 0], wood, 10); B.cyl(.11, .11, .12, [0, H + .06, 0], "#4E3524", 10);
  const bars = [[H - .5, 2.2], [H - 1.4, 1.7]], pts = [], W = [];
  for (const [y, bw] of bars){ B.box(bw, .14, .14, [0, y, 0], wood); B.tube([[-bw*.3, y - .05, 0], [0, y - .6, 0]], .025, C.steelD, 4, 2); B.tube([[bw*.3, y - .05, 0], [0, y - .6, 0]], .025, C.steelD, 4, 2);
    for (const x of [-bw/2 + .15, -bw*.15, bw*.15, bw/2 - .15]){ if (Math.abs(x) < .2) continue; B.cyl(.025, .025, .1, [x, y + .12, 0], C.steelD, 4); B.cyl(.06, .05, .14, [x, y + .23, 0], "#F2F0E8", 8); B.cyl(.075, .075, .03, [x, y + .26, 0], "#F2F0E8", 8); pts.push([x, y + .3, 0]); } }
  B.drum(.32, H - 3, .1, .28, .75, "#8A9AA2", 12); B.ball([.32, H - 2.25, .1], .28, .08, .28, "#7A8A92", 12, 4); B.box(.1, .1, .5, [.15, H - 2.6, .1], C.steelD);
  for (let y = 1.8; y < H - 1.6; y += .45) B.box(.32, .035, .035, [0, y, 0], C.steelD, [0, (Math.floor(y/.45) % 2)*PI/2, 0]);
  B.box(.3, .5, .03, [0, 2.5, .15], "#F2E6C4"); B.box(.22, .1, .02, [0, 2.6, .17], C.red);
  for (const p of pts){ const q = [p[0] + L, p[1], p[2]], sag = .55 + Math.abs(p[0])*.06; const cs = []; for (let i = 0; i <= 8; i++){ const t = i/8; cs.push([p[0] + (q[0] - p[0])*t, p[1] - 4*t*(1 - t)*sag, p[2]]); }
    W.push([TK.tube(cs, () => [.022, .022], 3, { seg: 16 }), "#2A2426"]); }
  const cs = []; for (let i = 0; i <= 6; i++){ const t = i/6; cs.push([.3 - .3*t, H - 2.9 - 1.2*Math.sin(t*PI), .1 + t*-.1]); } B.add(TK.tube(cs, () => [.03, .03], 4, { seg: 10 }), C.ink);
  const dl = []; for (let i = 0; i <= 8; i++){ const t = i/8; dl.push([.6*t, H - 1.1 - 4*t*(1 - t)*.6 - t*2.2, -6*t]); } W.push([TK.tube(dl, () => [.02, .02], 3, { seg: 14 }), "#2A2426"]);
  const wm = TK.mesh(W, { ink: false }); B.g.add(wm);
  return B.done(wm.geometry.index.count/3);
});

prop("street_lantern", { name: "Street Lantern", role: "Wooden lamp post with a swaying red paper lantern.", does: "Lights the lanes at dusk.",
  palette: ["#D63A2E", "#6A4428", "#2A2224", "#FFB060", "#C2B9A8", "#E85A44"], size: "0.8×1×3 m" }, (seed = 1) => {
  const B = new Bld(seed, 302), A = new Bld(seed, 303);
  B.rbox(.5, .25, .5, .04, [0, .12, 0], C.stoneD); B.box(.15, 2.9, .15, [0, 1.55, 0], C.woodD); B.box(.1, .1, .7, [0, 2.85, .3], C.woodD); B.tube([[0, 2.45, 0], [0, 2.75, .45]], .035, C.woodD, 4, 2);
  B.rbox(.24, .1, .24, .03, [0, 3.03, 0], C.woodK);
  A.cyl(.012, .012, .2, [0, -.1, 0], C.ink, 4); A.lantern([0, -.18, 0], .85, B.r() < .7 ? C.red : "#F6EFDC");
  const piv = new THREE.Group(); piv.position.set(0, 2.8, .6); B.g.add(piv); const r = A.done(); piv.add(r.group); const ph = B.r()*6;
  B.ups.push((t, dt) => { piv.rotation.z = Math.sin(t*1.3 + ph)*.06; piv.rotation.x = Math.sin(t*.9 + ph)*.04; r.update(t, dt); });
  return B.done(r.tris);
});

prop("bench", { name: "Wooden Bench", role: "A weathered slatted street bench.", does: "Villagers rest and chat; Shikamaru naps on it.",
  palette: ["#CB9A5C", "#6A4428", "#A8723F", "#C2B9A8", "#4A2F1E", "#F4E6C8"], size: "1.8×0.6×0.85 m" }, (seed = 1) => {
  const B = new Bld(seed, 304), back = seed % 2 === 1;
  for (let i = 0; i < 3; i++) B.rbox(1.8, .06, .15, .025, [0, .46, -.17 + i*.17], i === 1 ? C.wood : C.woodL);
  for (const s of [-1, 1]){ B.rbox(.09, .44, .5, .02, [s*.75, .22, 0], C.woodD); B.box(.08, .07, .52, [s*.75, .4, 0], C.woodD); }
  B.box(1.5, .06, .06, [0, .15, 0], C.woodD);
  if (back){ for (const s of [-1, 1]) B.box(.07, .5, .07, [s*.75, .72, -.22], C.woodD, [-.12, 0, 0]); for (let i = 0; i < 2; i++) B.rbox(1.8, .12, .05, .02, [0, .66 + i*.2, -.24 - i*.024], C.woodL, [-.12, 0, 0]); }
  return B.done();
});

prop("vending", { name: "Vending Machine", role: "A humming drink machine on the street corner.", does: "Sells cold tea and juice; kids fish for dropped coins underneath.",
  palette: ["#D63A2E", "#F2F0E8", "#3C78C8", "#F2C94C", "#2A2224", "#A9BCC6"], size: "1.4×0.8×1.9 m" }, (seed = 1) => {
  const B = new Bld(seed, 305), col = seed % 2 ? "#D63A2E" : "#3C78C8";
  B.rbox(1, 1.85, .78, .06, [0, .95, 0], col, null, 2); B.rbox(1.04, .1, .82, .03, [0, .05, 0], "#3A3A40");
  B.box(.82, .2, .06, [0, .32, .38], "#2A2A30"); B.box(.16, .3, .05, [.32, .9, .4], "#D8D8D8");
  B.sign("drink", .82, 1.05, [0, 1.25, .4], 0, { board: false, lit: "#666666", draw: (x, W, H) => {
    x.fillStyle = "#F2F6FA"; x.fillRect(0, 0, W, H); x.fillStyle = col; x.fillRect(0, 0, W, H*.14); x.fillStyle = "#FFFFFF"; x.font = `bold ${H*.09}px ${FONT}`; x.textAlign = "center"; x.fillText("つめた〜い", W/2, H*.1);
    const cc = ["#E8432E", "#3C78C8", "#F2C94C", "#4E9A40", "#F39A33", "#8A4FB0", "#2A2224", "#F3F0E8"];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++){ const cx = W*.12 + c*W*.19, cy = H*.24 + r*H*.25; x.fillStyle = cc[(r*5 + c*3) % 8]; x.fillRect(cx - W*.06, cy, W*.12, H*.15); x.fillStyle = "rgba(255,255,255,.6)"; x.fillRect(cx - W*.04, cy + H*.02, W*.02, H*.11);
      x.fillStyle = "#2A2224"; x.fillRect(cx - W*.06, cy + H*.17, W*.12, H*.035); x.fillStyle = "#F04040"; x.beginPath(); x.arc(cx, cy + H*.19 + H*.012, H*.012, 0, PI2); x.fill(); } } });
  B.add(new THREE.CylinderGeometry(.22, .2, .7, 12).translate(.8, .35, .1), "#4C7FD0"); B.cyl(.17, .17, .04, [.8, .72, .1], "#2A2A30", 10);
  return B.done();
});

prop("water_tank", { name: "Water Tank", role: "A rooftop-style water tower on steel legs, ladder up the side.", does: "Stores water for the block; a favourite perch for rooftop-hopping ninja.",
  palette: ["#A9BCC6", "#7A8C98", "#8C979E", "#C2B9A8", "#2A2224", "#F4E6C8"], size: "1.8×1.8×4.2 m" }, (seed = 1) => {
  const B = new Bld(seed, 306); B.rbox(1.8, .2, 1.8, .04, [0, .1, 0], C.stone); B.tank([0, .2, 0], 1.45, { legs: 1.6, ladder: true });
  return B.done();
});

prop("notice_board", { name: "Ninja Registration Board", role: "忍者登録所 — the notice board for missions and registrations.", does: "Posts mission lists and exam notices; genin crowd around it.",
  palette: ["#F6EFDC", "#6A4428", "#D63A2E", "#2A2224", "#36AEA4", "#CB9A5C"], size: "2.4×0.8×2.9 m" }, (seed = 1) => {
  const B = new Bld(seed, 307), pal = ROOF.teal;
  for (const s of [-1, 1]){ B.rbox(.14, 2.7, .14, .03, [s*1.05, 1.35, 0], C.woodD); B.rbox(.3, .15, .3, .03, [s*1.05, .07, 0], C.stoneD); }
  B.gable({ y: 2.65, w: 2.2, d: .5, h: .3, ov: .25, ovx: .15, pal, sag: .03 });
  B.sign("忍者登録所", 1.9, 1.6, [0, 1.48, .05], 0, { rim: .14, key: "nb", draw: (x, W, H) => {
    x.fillStyle = "#E9DDBF"; x.fillRect(0, 0, W, H); x.fillStyle = "#F7F0DC"; x.fillRect(W*.04, H*.03, W*.92, H*.94);
    x.fillStyle = C.ink; x.font = `bold ${H*.11}px ${FONT}`; x.textAlign = "center"; x.fillText("忍者登録所", W/2, H*.15);
    x.strokeStyle = "#C8302A"; x.lineWidth = H*.018; x.beginPath(); x.arc(W*.3, H*.42, H*.13, 0, PI2); x.stroke(); x.fillStyle = "#C8302A"; x.font = `bold ${H*.15}px ${FONT}`; x.fillText("忍", W*.3, H*.47);
    x.fillStyle = "rgba(42,34,36,.75)"; for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) if ((r + c) % 4) x.fillRect(W*.52 + c*W*.13, H*.3 + r*H*.032, W*.1, H*.014);
    const papers = [[.08, .63, .26, .3, "#FFFFFF"], [.38, .6, .24, .34, "#F6E7B8"], [.66, .64, .26, .28, "#E8F0F8"]];
    for (const [px, py, pw, ph, pc] of papers){ x.fillStyle = pc; x.fillRect(W*px, H*py, W*pw, H*ph); x.fillStyle = "rgba(42,34,36,.6)"; for (let r = 0; r < 6; r++) x.fillRect(W*(px + .03), H*(py + .05 + r*.04), W*pw*.8*(r % 3 ? 1 : .6), H*.012); x.fillStyle = "#C8302A"; x.beginPath(); x.arc(W*(px + pw/2), H*(py + .015), H*.012, 0, PI2); x.fill(); }
    leafMark(x, W*.84, H*.42, H*.12, "#2F6A4A"); } });
  B.box(2.2, .12, .12, [0, .65, 0], C.woodD);
  return B.done();
});

prop("cart", { name: "Ramen Delivery Cart", role: "Ichiraku's little two-wheeled delivery cart.", does: "Teuchi pushes it to training grounds when Naruto can't come to the stand.",
  palette: ["#A8723F", "#F6EFDC", "#D63A2E", "#2A2224", "#F39A33", "#6A4428"], size: "2.6×1.4×2.3 m" }, (seed = 1) => {
  const B = new Bld(seed, 308);
  for (const s of [-1, 1]){ B.add(new THREE.TorusGeometry(.42, .05, 5, 20).rotateY(PI/2).translate(s*.68, .45, 0), C.woodD); B.cyl(.07, .07, .14, [s*.68, .45, 0], C.woodK, 8, [0, 0, PI/2]);
    for (let k = 0; k < 6; k++) B.box(.03, .8, .04, [s*.68, .45, 0], C.wood, [k/6*PI, 0, 0]); }
  B.cyl(.03, .03, 1.5, [0, .45, 0], C.woodK, 6, [0, 0, PI/2]);
  B.rbox(1.25, .75, 1.1, .04, [0, .95, 0], C.wood); B.box(1.3, .06, 1.15, [0, 1.35, 0], C.woodL);
  for (const z of [-.3, .3]) B.box(1.27, .5, .02, [0, .95, z + .25*Math.sign(z)], C.woodD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(.06, .9, .06, [sx*.6, 1.8, sz*.5], C.woodD);
  B.slope({ x: 0, y: 2.35, z: -.65, w: 1.5, D: 1.4, ang: .12, pal: ["#E2A040", "#D08A2E", "#8A5A2A"], stripe: .25, t: .06 });
  for (let i = 0; i < 3; i++) B.box(.4, .45, .02, [-.42 + i*.42, 2.0, .58], "#F6EFDC");
  B.sign("一楽", .5, .35, [-.42 + .42, 2.0, .6], 0, { board: false, bg: "#F6EFDC", fg: "#C8302A", border: false });
  for (const s of [-1, 1]) B.tube([[s*.45, 1.05, -.55], [s*.45, .95, -1.2], [s*.45, .85, -1.55]], .035, C.woodD, 5, 5); B.box(.95, .05, .05, [0, .85, -1.55], C.woodD);
  B.cyl(.22, .2, .32, [-.3, 1.55, 0], "#C8A060", 10); B.cyl(.22, .22, .04, [-.3, 1.73, 0], "#B88A50", 10); B.cyl(.2, .18, .26, [.3, 1.52, .1], "#C8302A", 10); B.cyl(.18, .16, .04, [.3, 1.67, .1], C.ink, 10);
  B.lantern([.65, 2.3, .6], .55, C.red);
  return B.done();
});

prop("crates", { name: "Barrels & Crates", role: "A stack of sake barrels, crates and rice sacks outside a shop.", does: "Merchants' stock waiting to be carried in.",
  palette: ["#A8723F", "#CB9A5C", "#4A2F1E", "#E8DCC0", "#D63A2E", "#6A4428"], size: "2.5×1.6×1.4 m" }, (seed = 1) => {
  const B = new Bld(seed, 309), barrel = (x, z, y = 0, s = 1) => { const pts = [[.29, 0], [.35, .2], [.37, .42], [.35, .64], [.29, .84]].map(([rr, yy]) => new THREE.Vector2(rr*s, yy*s));
      const g = new THREE.LatheGeometry(pts, 12); B.add(paint(g, (c, n, ti) => Math.floor(ti/8) % 2 ? "#A8723F" : "#9A6636").translate(x, y, z), "#fff");
      for (const hy of [.12, .72]) B.drum(x, y + hy*s, z, (hy < .2 ? .33 : .325)*s, .05*s, C.woodK, 12); B.cyl(.29*s, .29*s, .03, [x, y + .84*s, z], C.woodL, 12);
      if (B.chance(.4)){ B.box(.3*s, .32*s, .02, [x, y + .45*s, z + .37*s], "#F6EFDC"); B.box(.14*s, .16*s, .02, [x, y + .45*s, z + .38*s], C.red); } };
  const crate = (x, z, y = 0, s = .6, ry = 0) => { B.at([x, y, z], ry, () => { B.box(s, s*.8, s, [0, s*.4, 0], C.woodL); for (const sz of [-1, 1]){ B.box(s + .02, .06, .02, [0, s*.12, sz*s/2], C.wood); B.box(s + .02, .06, .02, [0, s*.68, sz*s/2], C.wood); B.box(s*1.1, .05, .02, [0, s*.4, sz*s/2], C.wood, [0, 0, .6]); } }); };
  const n = 2 + Math.floor(B.r()*2); for (let i = 0; i < n; i++) barrel(-.9 + i*.75 + B.r()*.1, -.3 + B.r()*.25);
  if (B.chance(.6)) barrel(-.5, -.3, .87, .9);
  crate(.9, .3, 0, .7, B.r()*.4); crate(1.0, -.35, 0, .6, -.2); crate(.95, .1, .56, .55, .3 + B.r()*.3);
  for (let i = 0; i < 2; i++){ const x = -.6 + i*.6, z = .5; B.ball([x, .22, z], .3, .24, .22, "#E8DCC0", 10, 7); B.cyl(.05, .1, .14, [x, .44, z], "#E8DCC0", 8); B.add(new THREE.TorusGeometry(.06, .02, 4, 8).rotateX(PI/2).translate(x, .42, z), C.rope); }
  return B.done();
});

prop("pots", { name: "Potted Plants", role: "A cluster of potted plants, a bonsai and flowers by a doorstep.", does: "Grandmothers water them every morning.",
  palette: ["#C8643C", "#62B04A", "#3E6EA8", "#F25C78", "#8CCB52", "#D9C9A8"], size: "1.6×1×0.9 m" }, (seed = 1) => {
  const B = new Bld(seed, 310), n = 5 + Math.floor(B.r()*3);
  for (let i = 0; i < n; i++){ const a = i*2.4 + B.r(), rr = .2 + Math.sqrt(i/n)*.6; B.pot(Math.cos(a)*rr*1.2, Math.sin(a)*rr*.6, B.rnd(.7, 1.3)); }
  B.box(.9, .06, .32, [.2, .4, -.45], C.woodL); for (const s of [-1, 1]) B.box(.06, .4, .3, [.2 + s*.4, .2, -.45], C.woodD); B.pot(0, -.45, .6, .43); B.pot(.4, -.45, .6, .43);
  return B.done();
});

/* ---------- trees ---------- */
function crownBlob(B, c, rx, ry, rz, cols, ph, ws = 12, hs = 9){
  const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09*Math.sin(x*4.1 + ph)*Math.sin(y*3.7 + ph*2) + .07*Math.sin(z*5.3 + ph*1.3) - (y < -.4 ? .12*(-y - .4) : 0);
    p.setXYZ(i, x*k*rx, y*k*ry, z*k*rz); }
  g.computeVertexNormals(); g.translate(c[0], c[1], c[2]);
  const nr = g.attributes.normal, cc = new Float32Array(nr.count*3), c0 = lin(cols[0]), c1 = lin(cols[1]), c2 = lin(cols[2]), t = new THREE.Color();
  for (let i = 0; i < nr.count; i++){ const y = nr.getY(i) + .12*nr.getX(i); if (y > .2) t.copy(c1).lerp(c0, TK.sm(.35, .65, y)); else t.copy(c2).lerp(c1, TK.sm(-.45, -.05, y)); cc[i*3] = t.r; cc[i*3 + 1] = t.g; cc[i*3 + 2] = t.b; }
  g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); B.add(g, "#fff");
}
const LEAFC = [["#92CF55", "#62B04A", "#3C8338"], ["#A3D460", "#72B84A", "#478C3A"], ["#86C850", "#55A243", "#367A36"]];
function treeLeafy(seed = 1, B0){
  const B = B0 || new Bld(seed, 401), cols = B.pick(LEAFC), H = B.rnd(3.2, 4.6), lean = (B.r() - .5)*.6, R = B.rnd(1.8, 2.5);
  B.tube([[0, 0, 0], [lean*.3, H*.4, 0], [lean*.7, H*.8, .1], [lean, H + .4, 0]], t => [.3*(1 - t*.55) + (t < .08 ? .12*(1 - t/.08) : 0), .3*(1 - t*.55) + (t < .08 ? .12*(1 - t/.08) : 0)], "#7A5434", 8, 8);
  for (let i = 0; i < 3; i++){ const a = i*2.1 + B.r(); B.tube([[lean*.6, H*.62, 0], [lean*.6 + Math.cos(a)*R*.4, H*.85, Math.sin(a)*R*.4], [lean*.6 + Math.cos(a)*R*.7, H + .3, Math.sin(a)*R*.7]], t => [.11*(1 - t*.6), .11*(1 - t*.6)], "#7A5434", 6, 5); }
  for (let i = 0; i < 3; i++){ const a = i*2.3 + .5; B.tube([[0, .2, 0], [Math.cos(a)*.45, .06, Math.sin(a)*.45], [Math.cos(a)*.7, -.05, Math.sin(a)*.7]], t => [.12*(1 - t*.7), .08*(1 - t*.7)], "#6A4A30", 5, 4); }
  const cy = H + R*.75, N = 7 + Math.floor(B.r()*3);
  crownBlob(B, [lean, cy, 0], R*.85, R*.7, R*.85, cols, B.r()*9);
  for (let i = 0; i < N; i++){ const a = i/N*PI2 + B.r()*.5, el = (B.r() - .35)*1.1, rr = R*B.rnd(.48, .68);
    crownBlob(B, [lean + Math.cos(a)*Math.cos(el)*R*.8, cy + Math.sin(el)*R*.6, Math.sin(a)*Math.cos(el)*R*.8], rr, rr*.82, rr, cols, B.r()*9, 11, 8); }
  crownBlob(B, [lean + (B.r() - .5)*.6, cy + R*.6, (B.r() - .5)*.6], R*.55, R*.45, R*.55, cols, B.r()*9, 10, 7);
  return B0 ? null : B.done();
}
function treePine(seed = 1){
  const B = new Bld(seed, 402), H = B.rnd(8.5, 11.5), cols = B.pick([["#6FAE52", "#3F8A44", "#2A5E36"], ["#7AB858", "#4A9448", "#2F663A"]]), R0 = B.rnd(1.9, 2.4);
  B.tube([[0, 0, 0], [.05, H*.5, 0], [0, H, 0]], t => [.28*(1 - t*.8) + (t < .05 ? .1 : 0), .28*(1 - t*.8) + (t < .05 ? .1 : 0)], "#7C4F33", 8, 6);
  const tiers = 6 + Math.floor(B.r()*2);
  for (let i = 0; i < tiers; i++){ const t = i/(tiers - 1), y = 2.6 + t*(H - 3.2), rr = R0*(1 - t*.78), ox = (B.r() - .5)*.3, oz = (B.r() - .5)*.3;
    crownBlob(B, [ox, y, oz], rr, rr*.48 + .25, rr, cols, B.r()*9, 12, 7); }
  B.add(TK.loft([{ c: [0, H - .4, 0], rx: .45, rz: .45 }, { c: [0, H + .9, 0], rx: .04, rz: .04 }], 8, { bot: 0, top: 0 }), cols[0]);
  return B.done();
}
TK.def("prop", "tree_leafy", { name: "Leafy Tree", group: "Street props", role: "Round, cloud-crowned broadleaf tree (seeded).", does: "Shades the streets; Konoha is the Village Hidden in the Leaves.",
  palette: ["#92CF55", "#62B04A", "#3C8338", "#7A5434", "#A3D460", "#6A4A30"], size: "5×5×7 m" }, (seed = 1) => treeLeafy(seed));
TK.def("prop", "tree_pine", { name: "Tall Pine", group: "Street props", role: "Tall conifer with soft stacked cloud tiers (seeded).", does: "Lines the forest edge around the village wall.",
  palette: ["#6FAE52", "#3F8A44", "#2A5E36", "#7C4F33", "#7AB858", "#2F663A"], size: "4.5×4.5×11 m" }, (seed = 1) => treePine(seed));

prop("swing_tree", { name: "Academy Swing Tree", role: "The lonely swing on the tree outside the Academy.", does: "Young Naruto sat here alone watching the other kids go home.",
  palette: ["#92CF55", "#62B04A", "#7A5434", "#CDB78A", "#A8723F", "#3C8338"], size: "6×5×7 m" }, (seed = 2) => {
  const B = new Bld(seed, 403); treeLeafy(seed, B);
  const by = 2.75; B.tube([[.1, 2.3, 0], [1, by + .05, .05], [2.1, by + .1, 0], [2.5, by + .3, -.05]], t => [.14*(1 - t*.5), .14*(1 - t*.5)], "#7A5434", 6, 10);
  const A = new Bld(seed, 404); for (const s of [-1, 1]) A.tube([[s*.32, 0, 0], [s*.32, -2.05, 0]], .02, C.rope, 4, 2);
  A.rbox(.8, .07, .3, .02, [0, -2.08, 0], C.wood); A.w = .0022;
  const piv = new THREE.Group(); piv.position.set(1.6, by, 0); B.g.add(piv); const r = A.done(); piv.add(r.group);
  B.ups.push(t => { piv.rotation.x = Math.sin(t*1.1)*.08; });
  B.ball([-.7, .1, 1.3], .3, .18, .3, "#A49C8E", 7, 5);
  return B.done(r.tris);
});

/* ---------- registration: houses (+ seeded variants) ---------- */
const regHouse = (id, fn, meta, seeds) => seeds.forEach((s, i) => TK.def("building", `${id}_${i + 1}`, Object.assign({ group: "Homes" }, meta, { name: `${meta.name} ${["A", "B", "C"][i]}` }), (seed) => fn(seed ?? s)));
regHouse("house_round", houseRound, { name: "Round Tower House", role: "Cream cylindrical home with tiered conical tile roofs — the classic Konoha skyline.", does: "Families live on each floor; laundry and potted plants on the sills.",
  palette: ["#F4E6C8", "#F39A33", "#36AEA4", "#4A8BD8", "#6EB84B", "#6A4428"], size: "6×6×10–15 m" }, [1, 4, 7]);
regHouse("house_block", houseBlock, { name: "Flat-roof Block House", role: "Stacked cream boxes with a coloured flat roof, rooftop water tank and pipes.", does: "Everyday home; the roof is for drying laundry and watching the Hokage faces.",
  palette: ["#F4E6C8", "#6EB84B", "#A9BCC6", "#36AEA4", "#F39A33", "#8C979E"], size: "7×6×7–10 m" }, [1, 2, 6]);
regHouse("house_wood", houseWood, { name: "Wooden Townhouse", role: "Two-storey timber townhouse with a tiled gable roof, shoji front and balcony.", does: "Shopkeepers' homes on the old lanes; futons air on the balcony.",
  palette: ["#A8723F", "#F4E6C8", "#D75D3C", "#6A4428", "#F6EFDC", "#4A8BD8"], size: "8×7×8 m" }, [1, 3, 5]);
regHouse("apartment", apartment, { name: "Apartment Block", role: "Four-storey apartment block with an outside stair — Naruto's kind of place.", does: "Genin and young families rent rooms; laundry flaps from every window.",
  palette: ["#F4E6C8", "#F39A33", "#B9B2A6", "#3D628C", "#7A8C98", "#D63A2E"], size: "15×8×14 m" }, [1, 2, 3]);

return { houseRound, houseBlock, houseWood, apartment, treeLeafy, treePine, Bld, ROOF, C };
})();
