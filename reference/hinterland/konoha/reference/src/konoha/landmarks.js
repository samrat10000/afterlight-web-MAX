/* ============================================================
   LANDMARKS (KL1) — the big set pieces of Konoha.
   hokage_rock, hokage_building, great_gate, ichiraku, academy, konoha_wall, nin_lantern
   Origin = ground centre, front faces +z, y up, metres.
============================================================ */
(function(){
const PI = Math.PI, sn = Math.sin, cs = Math.cos, V3 = THREE.Vector3;
const sm = TK.sm, lerp = TK.lerp, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const defB = (id, meta, build) => TK.def("building", id, Object.assign({ group: "Landmarks", actions: ["idle"] }, meta), build);

/* ---------- noise ---------- */
const hash = (x, y, z) => { const h = Math.sin(x*127.1 + y*311.7 + z*74.7)*43758.5453; return h - Math.floor(h); };
function vnoise(x, y, z){ const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx*fx*(3 - 2*fx); fy = fy*fy*(3 - 2*fy); fz = fz*fz*(3 - 2*fz);
  const L = (a, b, t) => a + (b - a)*t, h = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return L(L(L(h(0,0,0), h(1,0,0), fx), L(h(0,1,0), h(1,1,0), fx), fy), L(L(h(0,0,1), h(1,0,1), fx), L(h(0,1,1), h(1,1,1), fx), fy), fz); }
const fbm = (x, y, z = 0, o = 4) => { let a = .5, s = 0, f = 1; for (let i = 0; i < o; i++){ s += a*(vnoise(x*f, y*f, z*f)*2 - 1); f *= 2.03; a *= .5; } return s; };
let seed = 1; const rnd = () => { seed = (seed*16807) % 2147483647; return (seed - 1)/2147483646; };
const R = (a, b) => a + (b - a)*rnd();

/* ---------- colour ---------- */
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
const mix = (a, b, t) => "#" + _c1.set(a).lerp(_c2.set(b), clamp(t, 0, 1)).getHexString();

/* ---------- geometry shorthands ---------- */
const box = (w, h, d, p, r, rad, seg = 1) => TK.xf(TK.rbox(w, h, d, rad ?? Math.min(w, h, d)*.12, seg), p, r);
const cyl = (rt, rb, h, p, seg = 16, r, open) => TK.xf(new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open), p, r);
const cone = (r, h, p, seg = 12, rot) => TK.xf(new THREE.ConeGeometry(r, h, seg), p, rot);
const ell = (p, rx, ry, rz, ws = 10, hs = 7) => TK.ellip(p, rx, ry, rz, ws, hs);
const tor = (r, t, p, rot, rs = 6, ts = 32, arc = PI*2) => TK.xf(new THREE.TorusGeometry(r, t, rs, ts, arc), p, rot);
const tube = (pts, w0, w1 = w0, radial = 6, seg = 6, o = {}) => TK.tube(pts, t => { const w = lerp(w0, w1, t); return [w*(o.wk || 1), w]; }, radial, Object.assign({ seg }, o));
const lathe = (pts, p, seg = 32) => TK.xf(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg), p);
/* per-triangle painted geometry (keeps smooth normals); fn(centroid, normal) -> hex */
function painted(geo, fn){
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal;
  const cc = new Float32Array(p.count*3), c = new V3(), nn = new V3(), col = new THREE.Color();
  for (let f = 0; f < p.count; f += 3){ c.set(0, 0, 0); nn.set(0, 0, 0);
    for (let q = 0; q < 3; q++){ c.x += p.getX(f + q)/3; c.y += p.getY(f + q)/3; c.z += p.getZ(f + q)/3; nn.x += n.getX(f + q); nn.y += n.getY(f + q); nn.z += n.getZ(f + q); }
    nn.normalize(); col.copy(TK.lin(fn(c, nn, f/3)));
    for (let q = 0; q < 3; q++){ cc[(f + q)*3] = col.r; cc[(f + q)*3 + 1] = col.g; cc[(f + q)*3 + 2] = col.b; } }
  g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); return g;
}
/* smooth per-vertex colours: fn(pos, normal) -> hex */
function vcol(geo, fn){ if (!geo.attributes.normal) geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal, cc = new Float32Array(p.count*3), v = new V3(), nn = new V3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); nn.set(n.getX(i), n.getY(i), n.getZ(i)); c.copy(TK.lin(fn(v, nn))); cc[i*3] = c.r; cc[i*3 + 1] = c.g; cc[i*3 + 2] = c.b; }
  geo.setAttribute("color", new THREE.BufferAttribute(cc, 3)); return geo; }
const tris = o => { let n = 0; o.traverse(m => { if (m.isMesh && !m.material.isShaderMaterial && m.geometry.index) n += m.geometry.index.count/3; else if (m.isMesh && !m.material.isShaderMaterial) n += m.geometry.attributes.position.count/3; }); return Math.round(n); };

/* ---------- canvas signs ---------- */
const JP = `"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP","IPAMincho","IPAGothic","WenQuanYi Zen Hei",serif`;
function canvasTex(w, h, draw){ const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function texMat(tex, o = {}){ const m = new THREE.MeshToonMaterial(Object.assign({ map: tex, gradientMap: TK.grad }, o)); m.toneMapped = false; return m; }
/* textured mesh with its own ink hull */
function inked(geo, mat, w = .002){
  if (!geo.index) { const n = geo.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); geo.setIndex(ix); }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.color){ const n = geo.attributes.position.count, a = new Float32Array(n*3).fill(.8); geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); }
  TK.smoothNormalsAttr(geo);
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  if (w) m.add(new THREE.Mesh(geo, TK.outline(false, w))); return m;
}
function kanji(x, ch, cx, cy, size, col, o = {}){ x.save(); x.fillStyle = col; x.font = `${o.weight || "bold"} ${size}px ${o.font || JP}`; x.textAlign = "center"; x.textBaseline = "middle";
  x.translate(cx, cy); if (o.rot) x.rotate(o.rot); if (o.sx) x.scale(o.sx, 1); x.fillText(ch, 0, 0); if (o.stroke){ x.lineWidth = o.stroke; x.strokeStyle = col; x.strokeText(ch, 0, 0); } x.restore(); }
function vtext(x, str, cx, cy, size, col, gap = 1.05, o){ [...str].forEach((ch, i) => kanji(x, ch, cx, cy + i*size*gap, size, col, o)); }
/* the Konoha leaf mark: spiral + pointed leaf tip + stem */
function leafMark(x, cx, cy, s, col, lw){
  x.save(); x.translate(cx, cy); x.strokeStyle = col; x.lineWidth = lw || s*.1; x.lineCap = "round"; x.lineJoin = "round";
  const TE = PI*4 - PI/6; x.beginPath();
  for (let a = 0; a <= TE + 1e-3; a += .06){ const r = s*(.03 + .39*a/TE); x.lineTo(cs(a)*r, sn(a)*r); }       // spiral, ends upper right
  x.quadraticCurveTo(s*.62, s*.36, s*.04, s*.56); x.quadraticCurveTo(-s*.5, s*.5, -s*.52, s*.02);               // round belly of the leaf
  x.lineTo(-s*.66, -s*.66); x.lineTo(-s*.06, -s*.46); x.stroke();                                               // the pointed tip
  x.beginPath(); x.moveTo(s*.32, s*.44); x.lineTo(s*.64, s*.76); x.stroke();                                    // stem
  x.restore();
}
/* swirl (Uzumaki crest) */
function swirlMark(x, cx, cy, s, col, lw){ x.save(); x.translate(cx, cy); x.strokeStyle = col; x.lineWidth = lw || s*.12; x.lineCap = "round";
  x.beginPath(); for (let a = 0; a <= PI*5; a += .08){ const r = s*a/(PI*5); x.lineTo(cs(a)*r, sn(a)*r); } x.stroke(); x.beginPath(); x.arc(0, 0, s, 0, PI*2); x.stroke(); x.restore(); }


/* merge textured geometries (position/normal/uv) into one */
function mergeUV(list){ const P = [], N = [], U = [], I = []; let o = 0;
  for (let g of list){ if (!g.index){ const n = g.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); } if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); o += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
/* plane showing a sub-rect [u0,v0,u1,v1] of an atlas */
function aplane(w, h, rect, p, rot, bend){ const g = new THREE.PlaneGeometry(w, h, bend ? 12 : 1, 1), u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, lerp(rect[0], rect[2], u.getX(i)), lerp(rect[1], rect[3], u.getY(i)));
  if (bend){ const q = g.attributes.position; for (let i = 0; i < q.count; i++){ const x = q.getX(i), a = x/bend; q.setXYZ(i, sn(a)*bend, q.getY(i), cs(a)*bend - bend); } g.computeVertexNormals(); }
  return TK.xf(g, p, rot); }
/* an atlas of sign cells: cells = [[w, h, draw(x, w, h)], ...] packed into rows; returns { mat, rect[i] } */
function signAtlas(W, H, cells){ const rects = []; let cx = 0, cy = 0, rowH = 0;
  const tex = canvasTex(W, H, x => { for (const [w, h, draw] of cells){ if (cx + w > W){ cx = 0; cy += rowH; rowH = 0; }
      x.save(); x.translate(cx, cy); x.beginPath(); x.rect(0, 0, w, h); x.clip(); draw(x, w, h); x.restore();
      rects.push([(cx + 1)/W, 1 - (cy + h - 1)/H, (cx + w - 1)/W, 1 - (cy + 1)/H]); cx += w; rowH = Math.max(rowH, h); } });
  return { mat: texMat(tex), rects, tex }; }
function signMesh(list, atlas, w = .003, o = {}){ const g = mergeUV(list), m = inked(g, o.mat || atlas.mat, w); return m; }
/* windows on a drum: frame + glass, facing outward */
function drumWindows(parts, r, y, n, w, h, skip, a0 = 0, cols = ["#F2E6CC", "#33465F"]){
  for (let i = 0; i < n; i++){ const a = a0 + i/n*PI*2; if (skip && skip(a)) continue;
    parts.push([box(w + .3, h + .3, .22, [sn(a)*(r + .02), y, cs(a)*(r + .02)], [0, a, 0], .08), cols[0]]);
    parts.push([box(w, h, .2, [sn(a)*(r + .1), y, cs(a)*(r + .1)], [0, a, 0], .05), cols[1]]);
    parts.push([box(w + .5, .16, .4, [sn(a)*(r + .2), y - h/2 - .2, cs(a)*(r + .2)], [0, a, 0], .05), cols[0]]); }
}
/* gable roof: triangular prism along x (w), slopes front/back (d), height h, with thick eaves */
function gable(w, d, h, p, t = .3){ const sh = new THREE.Shape(); sh.moveTo(-d/2, 0); sh.lineTo(0, h); sh.lineTo(d/2, 0); sh.lineTo(d/2 - .01, -t); sh.lineTo(0, h - t*1.2); sh.lineTo(-d/2 + .01, -t); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.deleteAttribute("uv"); g.translate(0, 0, -w/2); g.rotateY(PI/2); return TK.xf(TK.weld(g.index ? g : (() => { const n = g.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); return g; })()), p); }
const angd = (a, b) => Math.abs(Math.atan2(sn(a - b), cs(a - b)));
const glowAt = (g, p, col, size) => { const s = FX.sprite(FX.glowTex(), col, size); s.position.set(...p); g.add(s); return s; };
function paperLantern(parts, x, y, z, s = 1, col = "#D8402E", band = "#2A2226"){
  parts.push([lathe([[0, -.42*s], [.2*s, -.4*s], [.3*s, -.2*s], [.32*s, 0], [.3*s, .2*s], [.2*s, .4*s], [0, .42*s]], [x, y, z], 12), col]);
  parts.push([cyl(.17*s, .17*s, .08*s, [x, y + .43*s, z], 10), band]); parts.push([cyl(.17*s, .17*s, .08*s, [x, y - .43*s, z], 10), band]);
}

/* ---------- foliage ---------- */
const GREENS = ["#4F8A3A", "#5E9B42", "#447A34", "#6AA84A", "#3F7231"];
function roundTree(parts, x, y, z, s = 1, o = {}){
  const h = (o.h || 3.2)*s, lean = o.lean || [R(-.15, .15), 0, R(-.15, .15)];
  parts.push([tube([[x, y - .3, z], [x + lean[0]*h*.5, y + h*.5, z + lean[2]*h*.5], [x + lean[0]*h, y + h, z + lean[2]*h]], .16*s*(o.trunk || 1), .09*s*(o.trunk || 1), 6, 4), o.bark || "#7A5236"]);
  const n = o.n || 4, cx = x + lean[0]*h, cz = z + lean[2]*h, cy = y + h;
  for (let i = 0; i < n; i++){ const a = i/n*PI*2 + R(0, 1), r = (i ? R(.7, 1.1) : 0)*s*(o.spread || 1.1);
    parts.push([ell([cx + cs(a)*r, cy + (i ? R(-.3, .5) : .5)*s, cz + sn(a)*r], R(1, 1.35)*s*(o.blob || 1), R(.8, 1.05)*s*(o.blob || 1), R(1, 1.3)*s*(o.blob || 1), 9, 6), o.leaf || GREENS[(i + (o.ci || 0)) % GREENS.length]]); }
}
function pineTree(parts, x, y, z, s = 1, o = {}){
  parts.push([cyl(.12*s, .2*s, 1.6*s, [x, y + .6*s, z], 6), "#6E4A32"]);
  for (let i = 0; i < 4; i++) parts.push([cone((1.6 - i*.33)*s, (1.7 - i*.15)*s, [x, y + (1.6 + i*.9)*s, z], 9), o.leaf || (i % 2 ? "#3E6E34" : "#4A7E3B")]);
}
function bush(parts, x, y, z, s = 1, col){ for (let i = 0; i < 3; i++) parts.push([ell([x + R(-.5, .5)*s, y + .35*s, z + R(-.4, .4)*s], .6*s, .45*s, .55*s, 8, 5), col || GREENS[i % 5]]); }
function pot(parts, x, y, z, s = 1, col = "#B8643A"){
  parts.push([lathe([[0, 0], [.16*s, 0], [.2*s, .28*s], [.23*s, .32*s], [.2*s, .33*s], [0, .3*s]], [x, y, z], 10), col]);
  for (let i = 0; i < 3; i++) parts.push([ell([x + R(-.1, .1)*s, y + (.45 + i*.07)*s, z + R(-.1, .1)*s], .2*s, .17*s, .2*s, 7, 5), GREENS[(i + 1) % 5]]);
}
function waterTank(parts, x, y, z, s = 1, col = "#8FA3AE"){
  for (const [dx, dz] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) parts.push([cyl(.05*s, .05*s, 1*s, [x + dx*s, y + .5*s, z + dz*s], 5), "#5A4A40"]);
  parts.push([cyl(.75*s, .75*s, 1.3*s, [x, y + 1.65*s, z], 14), col]);
  parts.push([lathe([[.78*s, 0], [.6*s, .25*s], [0, .32*s]], [x, y + 2.3*s, z], 14), mix(col, "#40505A", .25)]);
  parts.push([tor(.76*s, .04*s, [x, y + 1.3*s, z], [PI/2, 0, 0], 4, 16), "#5C6E78"]);
}
function pipeRun(parts, pts, r = .07, col = "#7D8C93"){ parts.push([tube(pts, r, r, 6, Math.max(4, pts.length*3)), col]); }

function rock(s, p, k = .25){ const g = TK.ellip([0, 0, 0], s, s*.8, s, 8, 6), a = g.attributes.position; for (let i = 0; i < a.count; i++){ const f = 1 + k*fbm(a.getX(i)*1.3/s + p[0], a.getY(i)*1.3/s, a.getZ(i)*1.3/s + p[2]); a.setXYZ(i, a.getX(i)*f, a.getY(i)*f, a.getZ(i)*f); } g.computeVertexNormals(); return g.translate(p[0], p[1], p[2]); }
/* ============================================================
   HOKAGE ROCK — the cliff with five carved faces
============================================================ */
const STONE = "#DCAE72", STONE_L = "#E8C08A", STONE_D = "#B9864F", STONE_DD = "#8E5F38", HAIRS = "#D3A065";
const ROCK = { W: 120, D: 30, H: 45, R: 6, headY: 30, headZ: 3.2, xs: [-34, -17, 0, 17, 34] };
const topH = x => { const ax = Math.abs(x);
  return (37.5 + 3*fbm(x*.045, 1.3) + 7*Math.exp(-(((x + 49)/8)**2)) + 7.5*Math.exp(-(((x - 50)/9)**2)) + 2.5*Math.exp(-(((x - 8)/14)**2)))*(.1 + .9*sm(61, 47, ax)) - 3*sm(55, 61, ax); };
function rockFrontZ(x, y, H){
  const rid = 1 - Math.abs(sn(x*.42 + 3*fbm(x*.05, y*.015))); let z = 1.6*rid*rid + .8*sn(x*.83 + 2*fbm(x*.07, y*.02)) + 2.2*fbm(x*.18, y*.035, 3) + .5*fbm(x*.9, y*.3, 7);
  z += 7*(1 - y/H)**2.4;                                    // talus at the foot
  for (const hx of ROCK.xs){ const dx = (x - hx)/7.5;
    z += 2.6*Math.exp(-dx*dx)*sm(ROCK.headY - 6, ROCK.headY - 9, y);           // the pillar / shoulders under each face
    z -= 4.2*Math.exp(-(((x - hx)/9.5)**2))*sm(ROCK.headY - 10, ROCK.headY - 4, y); } // carved recess behind each head
  z -= 3*sm(40, 60, Math.abs(x))*(y/H);
  return z;
}
function cliffGeo(){
  const nx = 150, rows = [], W = ROCK.W, pos = [], idx = [];
  const nF = 40, nL = 5, nT = 14, nB = 6;
  for (let i = 0; i <= nx; i++){
    const x = -W/2 + i/nx*W, H = Math.max(.01, topH(x));
    const col = [];
    for (let k = 0; k <= nF; k++){ const t = k/nF, y = H*(1 - (1 - t)**1.3)*.97; col.push([x, y, rockFrontZ(x, y, H)]); }
    const zt = rockFrontZ(x, H*.97, H);
    for (let k = 1; k <= nL; k++){ const a = k/nL*PI/2; col.push([x, H*.97 + H*.03*sn(a) + .6*sn(a), zt - 2.5*(1 - cs(a))]); }
    for (let k = 1; k <= nT; k++){ const t = k/nT, z = lerp(zt - 2.5, -ROCK.D + 3, t); col.push([x, H + .6 + 2.2*fbm(x*.08, z*.08, 3)*sm(0, .2, t) + 3*sn(t*PI)*sm(30, 20, Math.abs(x - 10)), z]); }
    for (let k = 1; k <= nB; k++){ const t = k/nB; col.push([x, (H + .6)*(1 - t), -ROCK.D + 3 - 2.5*sn(t*PI*.5)]); }
    rows.push(col);
  }
  const ns = rows[0].length;
  for (const col of rows) for (const p of col) pos.push(...p);
  for (let i = 0; i < nx; i++) for (let k = 0; k < ns - 1; k++){ const a = i*ns + k, b = (i + 1)*ns + k; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const cliffPaint = (c, n) => {
  const H = topH(c.x), m = fbm(c.x*.12, c.y*.12, c.z*.12 + 5);
  if (n.y > .72 && c.y > H - 4) return mix(fbm(c.x*.3, c.z*.3, 9) > 0 ? "#6E9E46" : "#5F8E3E", "#8A7A48", sm(.2, .4, m));
  const v = fbm(c.x*.22, c.y*.02, 2);
  let b = v > 0 ? mix(STONE, STONE_D, sm(.05, .35, v)) : mix(STONE, STONE_L, sm(-.05, -.35, v));
  b = mix(b, "#C99860", sm(.3, 0, c.y/H)*.6);
  if (n.y > .5 && c.y > 4) b = mix(b, "#7FA04C", sm(.05, .3, m));             // moss on shelves
  if (c.y < 2.5) b = mix(b, "#86904A", sm(0, .3, m));
  return b;
};
/* drawn crack lines: dark thin tubes running down the face */
function cracks(parts){
  for (let i = 0; i < 46; i++){ let x = R(-52, 52); const H = topH(x); if (H < 10) continue;
    let y = R(H*.35, H*.95); if (ROCK.xs.some(h => Math.abs(h - x) < 7.5) && y > ROCK.headY - 9) y = ROCK.headY - 9 - R(0, 5);
    const pts = [], n = 4 + (rnd()*4 | 0), dy = R(2.5, 5);
    for (let k = 0; k < n && y > 1; k++){ pts.push([x, y, rockFrontZ(x, y, H) + .12]); x += R(-.8, .8); y -= dy*R(.6, 1.2); }
    if (pts.length > 2) parts.push([TK.tube(pts, t => [.13*(1 - t*.7), .1], 4, { seg: pts.length*2 }), STONE_DD]);
    if (pts.length > 3 && rnd() < .5){ const b = pts[1], q = [b, [b[0] + R(1, 2.5)*(rnd() < .5 ? -1 : 1), b[1] - R(1.5, 3), b[2]]]; q[1][2] = rockFrontZ(q[1][0], q[1][1], H) + .12; parts.push([TK.tube(q, t => [.1*(1 - t*.8), .08], 4, { seg: 3 }), STONE_DD]); }
  }
}
/* one carved head: deformed sphere + features; vertex colours = stone, uv into the face atlas */
const HY0 = -1.3, HY1 = 1.15;
function headGeo(F, tile, tiles){
  const parts = [new THREE.SphereGeometry(1, 60, 64, PI/2 - 1.35, 2.7, .04, PI - .08), new THREE.SphereGeometry(1, 16, 14, PI/2 + 1.35, PI*2 - 2.7)];
  const out = [];
  for (const g of parts){
    const p = g.attributes.position, uv = g.attributes.uv, v = new V3();
    for (let i = 0; i < p.count; i++){
      v.set(p.getX(i), p.getY(i), p.getZ(i)); const uz = v.z;
      TK.headDeform(v, F.jaw, F.chin || 1, (F.wide || 1)*.93);
      const x = v.x, y = v.y, ax = Math.abs(x), fr = sm(.05, .5, uz);
      let d = 0;
      d += 1.4*(F.brow || .06)*Math.exp(-(((y - .13 + (F.browTilt || 0)*(ax - .3))/.085)**2))*sm(.78, .3, ax);
      for (const s of [-1, 1]){ const r2 = ((x - s*.33)/.2)**2 + ((y + .05)/.12)**2; d += -.12*Math.exp(-r2) + .07*Math.exp(-r2*2.2); }
      d -= .05*Math.exp(-(((ax - .72)/.12)**2) - ((y - .05)/.2)**2);                        // temples
      d += .045*Math.exp(-((x/.3)**2) - ((y + .66)/.17)**2);                                  // muzzle
      d -= .04*sm(.45, .75, ax)*sm(-.2, -.6, y);                                              // cheek planes fall away to the jaw
      const k = sm(.1, -.43, y)*sm(-.56, -.44, y);
      d += .27*(F.nose || 1)*k*Math.exp(-((x/(.065 + .07*k))**2));
      d += .05*Math.exp(-((x/.11)**2) - ((y + .41)/.07)**2) + .035*Math.exp(-(((ax - .11)/.05)**2) - ((y + .44)/.05)**2);
      d += .035*Math.exp(-(((ax - .46)/.17)**2) - ((y + .3)/.14)**2);
      d += (F.lip || .035)*Math.exp(-((x/.19)**2) - ((y + .6)/.045)**2) + (F.lip || .035)*1.1*Math.exp(-((x/.16)**2) - ((y + .72)/.045)**2) - .022*Math.exp(-((x/.2)**2) - ((y + .655)/.016)**2);
      d += .05*Math.exp(-((x/.25)**2) - ((y + .98)/.12)**2);
      if (F.diamond) d += .035*Math.exp(-((x/.07)**2) - ((y - .48)/.08)**2);
      const zz = v.z + d*fr;
      uv.setXY(i, (tile + (x + 1)/2)/tiles, (y - HY0)/(HY1 - HY0));
      p.setXYZ(i, x, y, zz);
    }
    g.computeVertexNormals(); out.push(g);
  }
  // ears (in the same textured mesh; uv points at a blank corner)
  for (const s of [-1, 1]){ const e = TK.ellip([s*.9, -.12, -.06], .11, .23, .15, 10, 8), uv = new Float32Array(e.attributes.position.count*2).fill(.0005); e.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); out.push(e); }
  return out;
}
/* face atlas: stone-carved line work (eyes without pupils, brows, nose, mouth, marks) */
function drawFace(x, F, ox, S){
  const fx = u => ox + (u + 1)/2*S, fy = v => (1 - (v - HY0)/(HY1 - HY0))*S, U = S/2;
  const ink = "rgba(84,48,26,.92)", soft = "rgba(110,66,36,.55)";
  x.lineCap = "round"; x.lineJoin = "round";
  for (const s of [-1, 1]){
    const ex = s*.34, ey = -.06, w = F.eyeW || .17, h = F.eyeH || .07, tilt = (F.eyeTilt || 0)*s;
    x.strokeStyle = ink; x.lineWidth = U*.032;
    x.beginPath(); x.moveTo(fx(ex - w*s), fy(ey - .01 + tilt)); x.quadraticCurveTo(fx(ex - w*s*.2), fy(ey + h*1.6), fx(ex + w*s), fy(ey + .02 - tilt)); x.stroke();
    x.lineWidth = U*.014; x.beginPath(); x.moveTo(fx(ex - w*s*.85), fy(ey - .02 + tilt)); x.quadraticCurveTo(fx(ex + w*s*.1), fy(ey - h*1.1), fx(ex + w*s*.95), fy(ey + .005 - tilt)); x.stroke();
    if (F.lash){ x.lineWidth = U*.02; x.beginPath(); x.moveTo(fx(ex + w*s), fy(ey + .015 - tilt)); x.lineTo(fx(ex + (w + .06)*s), fy(ey + .05 - tilt)); x.stroke(); }
    // brow
    const bi = F.browIn ?? .14, bo = F.browOut ?? .12;
    x.lineWidth = U*(F.browW || .045); x.strokeStyle = ink; x.beginPath(); x.moveTo(fx(s*.14), fy(bi)); x.quadraticCurveTo(fx(s*.32), fy(Math.max(bi, bo) + .05), fx(s*.55), fy(bo)); x.stroke();
    // crease under the eye
  }
  x.strokeStyle = ink; x.lineWidth = U*.022; x.beginPath(); x.moveTo(fx(.06), fy(-.1)); x.quadraticCurveTo(fx(.1), fy(-.3), fx(.07), fy(-.44)); x.stroke();
  x.fillStyle = ink; for (const s of [-1, 1]){ x.beginPath(); x.ellipse(fx(s*.075), fy(-.47), U*.03, U*.014, 0, 0, PI*2); x.fill(); }
  const mw = F.mouthW || .17, mc = F.mouthCurve || 0;
  x.lineWidth = U*.026; x.beginPath(); x.moveTo(fx(-mw), fy(-.655 - mc)); x.quadraticCurveTo(fx(0), fy(-.655 + mc), fx(mw), fy(-.655 - mc)); x.stroke();
  x.strokeStyle = soft; x.lineWidth = U*.012; x.beginPath(); x.moveTo(fx(-.08), fy(-.78)); x.quadraticCurveTo(fx(0), fy(-.8), fx(.08), fy(-.78)); x.stroke();
  for (const m of F.marks || []) m(x, U, fx, fy, ink, soft);
}
const ROCK_MARKS = {
  tobirama: (x, U, fx, fy) => { x.strokeStyle = "rgba(150,60,40,.9)"; x.lineWidth = U*.04; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.36), fy(-.17)); x.lineTo(fx(s*.4), fy(-.5)); x.stroke(); } x.beginPath(); x.moveTo(fx(0), fy(-.82)); x.lineTo(fx(0), fy(-1.02)); x.stroke(); },
  wrinkles: (x, U, fx, fy, ink, soft) => { x.strokeStyle = soft; x.lineWidth = U*.016;
    for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.14), fy(-.42)); x.quadraticCurveTo(fx(s*.27), fy(-.56), fx(s*.25), fy(-.74)); x.stroke();
      for (let k = 0; k < 2; k++){ x.beginPath(); x.moveTo(fx(s*.52), fy(-.02 - k*.06)); x.lineTo(fx(s*.62), fy(.02 - k*.08)); x.stroke(); }
      x.beginPath(); x.moveTo(fx(s*.22), fy(-.2)); x.quadraticCurveTo(fx(s*.34), fy(-.25), fx(s*.46), fy(-.19)); x.stroke(); }
    for (let k = 0; k < 3; k++){ x.beginPath(); x.moveTo(fx(-.3 + k*.03), fy(.36 + k*.07)); x.quadraticCurveTo(fx(0), fy(.39 + k*.07), fx(.3 - k*.03), fy(.36 + k*.07)); x.stroke(); } },
  diamond: (x, U, fx, fy) => { x.fillStyle = "rgba(120,60,90,.75)"; x.beginPath(); x.moveTo(fx(0), fy(.58)); x.lineTo(fx(.06), fy(.48)); x.lineTo(fx(0), fy(.38)); x.lineTo(fx(-.06), fy(.48)); x.closePath(); x.fill(); },
  minato: (x, U, fx, fy, ink, soft) => { x.strokeStyle = soft; x.lineWidth = U*.012; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.2), fy(-.17)); x.lineTo(fx(s*.25), fy(-.22)); x.stroke(); } },
};
/* hair masses: chunky stone spikes / locks in head units */
function hairFor(F, add){
  const spike = (b, tip, w, t, o = {}) => { const mid = [lerp(b[0], tip[0], .5) + (o.bend ? o.bend[0] : 0), lerp(b[1], tip[1], .5) + (o.bend ? o.bend[1] : 0), lerp(b[2], tip[2], .5) + (o.bend ? o.bend[2] : 0)];
    const pts = o.mid2 ? [b, mid, o.mid2, tip] : [b, mid, tip], ta = o.taper ?? 1, ew = o.endW ?? 0;
    add(TK.tube(pts, s => [w*Math.max(ew, (1 - s*ta))*(1 + .25*sn(s*PI)), t*Math.max(ew*.6, (1 - s*ta*.9))], 6, { seg: o.seg || 6, side: o.side }), o.col); };
  const cap = (o) => { // a hair shell over the skull, trimmed at a hairline
    const g = new THREE.SphereGeometry(1, 40, 26), p = g.attributes.position, v = new V3();
    for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); const u = v.clone(), fz = sm(-.3, .7, u.z);
      let line = lerp(o.back ?? -.55, o.front ?? .45, fz) - (o.side ?? .25)*Math.abs(u.x)*fz; if (o.part) line += o.part*Math.exp(-((u.x/.12)**2))*fz;
      const s = sm(line - .1, line + .03, u.y), r = lerp(.8, (o.s || 1.08) + (o.puff || .08)*sm(.2, 1, u.y), s);
      TK.headDeform(v, F.jaw, F.chin || 1, (F.wide || 1)*.93); v.multiplyScalar(r); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); add(g); };
  const ring = (n, y, len, w, o = {}) => { for (let i = 0; i < n; i++){ const a = (o.a0 ?? PI*.3) + i/(n - 1)*(o.arc ?? PI*1.4), j = sn(i*12.9898 + y*7)*.5;
      const bx = sn(a)*(o.r || .9), bz = cs(a)*(o.r || .9), L = len*(1 + j*(o.lj || .3)), up = o.up ?? .5;
      spike([bx, y, bz], [bx + sn(a)*L*(o.out ?? .85), y + up*L + j*.15, bz + cs(a)*L*.6 - L*(o.back ?? .3)], w*(1 + .3*j), w*.55, { bend: [0, o.bendY ?? .12, 0] }); } };
  if (F.hair === "long"){ // Hashirama: centre-parted long straight hair to the shoulders
    cap({ front: .5, part: .25, side: .18 });
    for (const s of [-1, 1]){
      spike([s*.08, .98, .55], [s*.78, .1, .82], .32, .12, { bend: [s*.1, .1, .1], mid2: [s*.72, .35, .86], taper: .5 });
      for (let i = 0; i < 6; i++){ const a = .5 + i*.38, bx = s*sn(a)*.95, bz = cs(a)*.95;
        spike([bx*.9, .55 - i*.04, bz*.9], [s*(1.05 + i*.03), -2.0 + R(-.2, .2), bz*.8 - .15], .3, .14, { mid2: [s*1.08, -.9, bz*.9], bend: [s*.12, 0, 0], taper: .45, endW: .3, seg: 8 }); }
    }
    spike([0, .5, -.9], [0, -2.1, -.95], .7, .25, { taper: .3, seg: 6 });
  }
  if (F.hair === "tobi"){ // Tobirama: short spiky, swept up
    cap({ front: .55, side: .3, back: -.45, puff: .12 });
    ring(13, .4, .5, .46, { up: 1.0, out: .55, a0: PI*.3, arc: PI*1.4, r: .86, lj: .35, back: .4 });
    ring(9, .72, .5, .46, { up: 1.0, a0: PI*.4, arc: PI*1.2, r: .6, back: .45 });
    ring(5, .95, .4, .4, { up: 1.2, a0: PI*.6, arc: PI*.8, r: .3, back: .5 });
    for (const b of [[-.4, .8, .6], [-.1, .9, .65], [.25, .88, .62], [.5, .75, .55]]) spike(b, [b[0]*1.3, b[1] + .45, b[2] + .25], .26, .12, { bend: [0, .08, .08] });
  }
  if (F.hair === "hiruzen"){ // Hiruzen: short upswept hair, a goatee
    cap({ front: .62, side: .35, back: -.4, puff: .1 });
    ring(13, .5, .42, .44, { up: 1.5, out: .4, a0: PI*.25, arc: PI*1.5, r: .82, lj: .4, back: .5 });
    ring(8, .8, .4, .42, { up: 1.6, out: .4, a0: PI*.45, arc: PI*1.1, r: .5, back: .55 });
    spike([0, -.98, .55], [0, -1.62, .42], .22, .15, { mid2: [0, -1.38, .52], bend: [0, 0, .05], taper: .85 });
    for (const s of [-1, 1]) spike([s*.13, -.92, .56], [s*.05, -1.38, .48], .11, .08, { taper: .8 });
  }
  if (F.hair === "minato"){ // Minato: big spiky crown, long bangs framing the face
    cap({ front: .6, side: .2, back: -.55, puff: .15 });
    ring(12, .35, .75, .34, { up: .55, a0: PI*.2, arc: PI*1.6, r: .9, lj: .3 });
    ring(8, .75, .75, .34, { up: 1.2, a0: PI*.35, arc: PI*1.3, r: .6 });
    for (const s of [-1, 1]) spike([s*.5, .7, .62], [s*.9, -.85, .5], .26, .13, { mid2: [s*.86, -.2, .66], bend: [s*.1, 0, .06], taper: .8, seg: 8 });
    for (const b of [[-.42, .85, .6, -.62, .22, .98], [-.14, .93, .65, -.22, .24, 1.04], [.15, .93, .65, .24, .24, 1.04], [.43, .85, .6, .62, .22, .98]])
      spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .3, .13, { bend: [0, .12, .08] });
  }
  if (F.hair === "tsunade"){ // Tsunade: bangs parted, two low pigtails
    cap({ front: .55, part: .2, side: .2, back: -.6, puff: .06 });
    for (const s of [-1, 1]){
      spike([s*.1, .95, .55], [s*.86, -.65, .55], .34, .14, { mid2: [s*.82, .1, .78], bend: [s*.2, .15, .15], taper: .7, seg: 8 });
      spike([s*.55, .7, .4], [s*.98, -.3, .3], .28, .12, { bend: [s*.08, 0, 0], taper: .7 });
      spike([s*.72, -.35, -.45], [s*.95, -2.4, -.55], .42, .3, { mid2: [s*1.02, -1.4, -.5], bend: [s*.1, 0, 0], taper: .55, endW: .25, seg: 8 });
      add(TK.ellip([s*.78, -.35, -.45], .2, .16, .2, 8, 6));
    }
    spike([0, .4, -.85], [0, -1.3, -.95], .7, .25, { taper: .4 });
  }
}
const ROCK_FACES = [
  { id: "hashirama", jaw: .3, wide: 1.02, hair: "long", brow: .05, browIn: .14, browOut: .14, eyeH: .06, mouthCurve: .015 },
  { id: "tobirama", jaw: .35, hair: "tobi", brow: .08, browTilt: -.08, browIn: .08, browOut: .17, eyeTilt: -.02, eyeH: .065, mouthCurve: -.01, marks: ["tobirama"] },
  { id: "hiruzen", jaw: .22, wide: 1.03, hair: "hiruzen", brow: .07, browIn: .15, browOut: .1, eyeH: .05, mouthW: .19, marks: ["wrinkles"] },
  { id: "minato", jaw: .42, hair: "minato", brow: .05, browIn: .12, browOut: .15, eyeH: .075, marks: ["minato"] },
  { id: "tsunade", jaw: .46, chin: 1.1, wide: .97, hair: "tsunade", brow: .04, browIn: .16, browOut: .16, browW: .03, lash: 1, eyeH: .075, lip: .045, diamond: 1, nose: .85, marks: ["diamond"] },
];
defB("hokage_rock", { name: "Hokage Rock", role: "The cliff with the five Hokage carved into it, watching over the village.",
  does: "Naruto paints graffiti on the faces; ninja sit on the heads at sunset to look over Konoha.",
  palette: ["#DCAE72", "#B9864F", "#8E5F38", "#6E9E46", "#E8C08A", "#4F8A3A"], size: "120×30×45 m" }, () => {
  seed = 11;
  const group = new THREE.Group(), parts = [];
  parts.push([vcol(cliffGeo(), cliffPaint), "#fff"]); cracks(parts);
  // ledges, boulders, moss shelves (placed irregularly)
  for (let i = 0; i < 26; i++){ let x = R(-55, 55); if (ROCK.xs.some(h => Math.abs(h - x) < 6) && rnd() < .7) x += 9; const H = topH(x); if (H < 8) continue;
    const y = R(4, H*.8), z = rockFrontZ(x, y, H), w = R(2, 6);
    parts.push([painted(box(w, R(.6, 1.2), R(1.4, 2.6), [x, y, z + .4], [R(-.1, .1), R(-.3, .3), R(-.1, .1)], .35, 1), (c, n) => n.y > .5 ? "#6E9E46" : STONE_D), "#fff"]);
    if (rnd() < .5) bush(parts, x + R(-1, 1), y + .4, z + .6, R(.8, 1.3)); }
  for (let i = 0; i < 22; i++){ const x = R(-58, 58), H = topH(x); if (H < 3) continue; const z = rockFrontZ(x, 1, H) + R(1, 5), s = R(.8, 2.4);
    parts.push([painted(rock(s, [x, s*.5, z]), (c, n) => n.y > .6 ? "#7E9A4A" : c.y > .6*s ? STONE : STONE_D), "#fff"]); }
  // heads
  const S = 512, tiles = ROCK_FACES.length, atlas = canvasTex(S*tiles, S, (x) => { x.fillStyle = "#fff"; x.fillRect(0, 0, S*tiles, S);
    ROCK_FACES.forEach((F, i) => drawFace(x, Object.assign({}, F, { marks: (F.marks || []).map(m => ROCK_MARKS[m]) }), i*S, S)); });
  const headParts = [];
  ROCK_FACES.forEach((F, i) => {
    const hx = ROCK.xs[i] + (i - 2)*.3, hy = ROCK.headY + (i % 2 ? .4 : -.2), hz = ROCK.headZ, Rr = ROCK.R*(F.id === "tsunade" ? .96 : 1), yaw = -(ROCK.xs[i])/140;
    const place = g => { g.scale(Rr, Rr, Rr); g.rotateY(yaw); g.rotateX(.06); g.translate(hx, hy, hz); return g; };
    for (const g of headGeo(F, i, tiles)) headParts.push(painted(place(g), (c, n) => n.y < -.5 ? mix(STONE, STONE_D, .5) : (i === 4 ? "#E2B680" : STONE)));
    hairFor(F, (g, col) => parts.push([painted(place(g), (c, n) => col || (n.y > .6 ? "#D8A86C" : HAIRS)), "#fff"]));
    // neck + shoulders carved into the pillar
    parts.push([painted(place(TK.loft([{ c: [0, -.6, -.2], rx: .6, rz: .55 }, { c: [0, -1.3, -.1], rx: .66, rz: .6 }, { c: [0, -1.75, -.3], rx: 1.45, rz: .75, n: 2.4 }, { c: [0, -2.2, -.45], rx: 1.8, rz: .9, n: 2.6 }, { c: [0, -3.4, -.7], rx: 1.7, rz: .8, n: 2.6 }], 18)), (c, n) => n.y > .55 ? "#C8955C" : STONE), "#fff"]);
  });
  // trees and moss on top, sides and foot
  for (let i = 0; i < 34; i++){ const x = R(-56, 56), H = topH(x); if (H < 6) continue; const z = R(-24, -4), y = H + .3;
    if (rnd() < .7) roundTree(parts, x, y, z, R(1.4, 2.4), { h: 3.5 }); else pineTree(parts, x, y, z, R(1.4, 2.2)); }
  for (let i = 0; i < 9; i++){ const x = (rnd() < .5 ? -1 : 1)*R(42, 58), H = topH(x), y = H*R(.2, .6); roundTree(parts, x, y, rockFrontZ(x, y, H) - .5, R(1.2, 1.8), { h: 2.4, lean: [0, 0, .35] }); }
  for (let i = 0; i < 18; i++){ const x = R(-58, 58), H = topH(x); if (H < 3) continue; roundTree(parts, x, 0, rockFrontZ(x, 0, H) + R(2, 8), R(1.6, 2.6), { h: 3 }); }
  // a lookout rail on top of the heads and a stair path down the right side
  for (let i = 0; i < 5; i++){ const x = ROCK.xs[i], y = topH(x) + .55;
    for (let k = -3; k <= 3; k++) parts.push([cyl(.07, .07, 1.1, [x + k*1.1, y + .55, -4.5], 5), "#7A5236"]);
    parts.push([box(7, .1, .1, [x, y + 1.05, -4.5], null, .03), "#7A5236"]); }
  const cliff = TK.mesh(parts, { w: .012 }); group.add(cliff);
  const hm = new THREE.MeshToonMaterial({ map: atlas, vertexColors: true, gradientMap: TK.grad }); hm.toneMapped = false; TK.rimPatch(hm, .15);
  const acc = new TK.Acc(); for (const g of headParts){ acc.add(g, "#fff", 0); }
  const hg = acc.geometry(false); { const uv = []; for (const g of headParts){ const a = g.attributes.uv; for (let i = 0; i < a.count; i++) uv.push(a.getX(i), a.getY(i)); } hg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); }
  const heads = new THREE.Mesh(hg, hm); heads.castShadow = heads.receiveShadow = true; heads.add(new THREE.Mesh(hg, TK.outline(false, .012))); group.add(heads);
  group.userData.faces = ROCK_FACES.map((F, i) => ({ id: F.id, top: [ROCK.xs[i], ROCK.headY + ROCK.R*1.3, ROCK.headZ - 1] }));
  return { group, update(){}, actions: ["idle"], tris: tris(group) };
});

/* ============================================================
   HOKAGE BUILDING — round tiered terracotta tower, 火 emblem, three horns
============================================================ */
defB("hokage_building", { name: "Hokage Residence", role: "The round red tower where the Hokage works, under the cliff of faces.",
  does: "Mission assignments, paperwork towers, Naruto bursting in through the window.",
  palette: ["#C8503A", "#F0E2C0", "#D58A3E", "#E8E4DA", "#33465F", "#3C6FB0"], size: "48×34×30 m" }, () => {
  seed = 21;
  const group = new THREE.Group(), parts = [], RED = "#C8503A", RED2 = "#BA4634", CREAM = "#F0E2C0", ROOF = "#D58A3E", ROOF2 = "#C27632", WOOD = "#6A4430";
  const panel = (a, b) => (c) => ((Math.atan2(c.x, c.z)/(PI*2)*40 + 40) | 0) % 2 ? a : b;
  // plinth + lower drum
  parts.push([cyl(15.6, 16, .7, [0, .35, 0], 48), "#CFC2A8"]);
  parts.push([painted(cyl(13.7, 14, 9, [0, 5.2, 0], 48), panel(RED, RED2)), "#fff"]);
  parts.push([cyl(14.2, 14.2, .5, [0, .95, 0], 48), "#9E3A2C"]);
  parts.push([cyl(14.05, 14.05, .9, [0, 9.9, 0], 48), CREAM]);
  const door = a => angd(a, 0) < .3 || angd(a, PI/2) < .45;
  drumWindows(parts, 13.8, 3.4, 22, 1.3, 1.7, door, .14);
  drumWindows(parts, 13.75, 7, 22, 1.3, 1.6, a => angd(a, 0) < .15 || angd(a, PI/2) < .45, .0);
  // the wide ring roof (tiled ribs)
  parts.push([painted(lathe([[11.2, 12.7], [17.2, 9.7], [18, 9.75], [17.8, 10.1], [11.2, 13.6]], [0, 0, 0], 64), (c, n) => n.y < -.3 ? "#8E4E28" : ((Math.atan2(c.x, c.z)/(PI*2)*96 + 96) | 0) % 2 ? ROOF : ROOF2), "#fff"]);
  parts.push([tor(17.85, .22, [0, 9.95, 0], [PI/2, 0, 0], 6, 64), "#9E5A2A"]);
  // upper drum
  parts.push([painted(cyl(11, 11.2, 7.6, [0, 16.3, 0], 48), panel(RED, RED2)), "#fff"]);
  drumWindows(parts, 11.05, 15.4, 18, 1.1, 1.5, a => angd(a, 0) < .5, PI/18);
  parts.push([cyl(11.25, 11.25, .8, [0, 20.3, 0], 48), CREAM]);
  parts.push([cyl(11.5, 11.5, .25, [0, 20.8, 0], 48), "#9E3A2C"]);
  // roof terrace: parapet with rail
  parts.push([lathe([[11.4, 20.8], [11.4, 22], [11.0, 22], [11.0, 20.8]], [0, 0, 0], 48), RED2]);
  parts.push([tor(11.2, .14, [0, 22.05, 0], [PI/2, 0, 0], 5, 48), CREAM]);
  // top drum + three horns
  parts.push([painted(cyl(6.6, 6.8, 3, [0, 22.3, 0], 32), panel(RED, RED2)), "#fff"]);
  parts.push([cyl(6.9, 6.9, .5, [0, 23.9, 0], 32), CREAM]);
  parts.push([lathe([[7.2, 24.1], [6.2, 24.7], [0, 24.9]], [0, 0, 0], 32), ROOF]);
  drumWindows(parts, 6.65, 22.2, 12, .7, .9, null, PI/12, [CREAM, "#2E3E55"]);
  for (const a of [-.75, .75, PI]){ const b = [sn(a)*6.4, 23.6, cs(a)*6.4], up = [sn(a)*7.1, 26.5, cs(a)*7.1], tip = [sn(a)*6.5, 29.6, cs(a)*6.5];
    parts.push([TK.tube([b, up, tip], t => [.9*(1 - t*.95), .9*(1 - t*.95)], 10, { seg: 10 }), "#ECE8DE"]);
    parts.push([tor(.95, .14, [b[0], 24.4, b[2]], [PI/2, 0, 0], 5, 14), "#9E3A2C"]); }
  // front entrance: portico, door, steps, little roof
  parts.push([box(7, 5.6, 1.6, [0, 3.5, 14.1], null, .2), CREAM]);
  parts.push([box(4, 4.2, .4, [0, 2.8, 14.85], null, .1), WOOD]);
  parts.push([box(.15, 4.2, .1, [0, 2.8, 15.08], null, .02), "#4A2E20"]);
  parts.push([box(8.4, .35, 3.2, [0, 6.6, 15.2], [.22, 0, 0], .12), ROOF2]); parts.push([box(8.6, .2, .3, [0, 6.3, 16.75], null, .05), "#9E5A2A"]);
  for (let k = 0; k < 4; k++) parts.push([box(8 - k*.4, .22, 1.2, [0, .11 + k*.22, 16.8 - k*.5], null, .05), k % 2 ? "#D9CDB4" : "#CFC2A8"]);
  for (const s of [-1, 1]){ parts.push([cyl(.28, .32, 4.8, [s*3.2, 3.1, 15.4], 10), CREAM]); pot(parts, s*4.6, .7, 16.4, 2.4, "#9E5A3A"); paperLantern(parts, s*2.6, 4.6, 15.3, 1.1); }
  // pipes and a few lived-in bits on the drum
  for (const a of [-1.3, 2.2, 2.9]) pipeRun(parts, [[sn(a)*14.15, .7, cs(a)*14.15], [sn(a)*14.15, 9, cs(a)*14.15], [sn(a)*14.3, 9.6, cs(a)*14.3], [sn(a)*16.5, 10.5, cs(a)*16.5]], .1);
  for (const a of [-2.4, 1.0]) parts.push([box(1.2, .8, .6, [sn(a)*14.2, 8.4, cs(a)*14.2], [0, a, 0], .1), "#A9B4B8"]);
  // annex block (east): flat roof, signs, water tanks
  const AX = 24.6, AZ = -1;
  parts.push([box(6, 3.6, 5, [16.2, 5.4, AZ], null, .2), "#EFE3C8"]); parts.push([box(6.3, .4, 5.4, [16.2, 7.4, AZ], null, .1), "#3C6FB0"]);
  for (const dx of [-1.2, 1.2]){ parts.push([box(1.3, 1.1, .2, [16.2 + dx, 5.6, AZ + 2.55], null, .05), "#33465F"]); }
  for (const dx of [-2, 2]) parts.push([cyl(.25, .25, 3.6, [16.2 + dx, 1.8, AZ + 2], 8), "#D9CDB4"]);
  parts.push([painted(box(12, 10, 11, [AX, 5, AZ], null, .3, 2), (c, n) => n.y > .7 ? "#B9AE98" : c.y < 1 ? "#B8A992" : "#EFE3C8"), "#fff"]);
  parts.push([box(12.6, .8, 11.6, [AX, 10.2, AZ], null, .2), "#3C6FB0"]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++){ if (r === 0 && c === 1) continue; if (r === 2 && c < 3) continue; const wx = AX - 4.3 + c*2.9, wy = 2.2 + r*3;
    parts.push([box(1.7, 1.5, .2, [wx, wy, AZ + 5.55], null, .06), "#F7EEDC"]); parts.push([box(1.4, 1.2, .2, [wx, wy, AZ + 5.62], null, .05), "#33465F"]);
    if (rnd() < .4) parts.push([box(1.8, .5, .5, [wx, wy - .95, AZ + 5.8], null, .1), "#8E6A48"]); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){ const wz = AZ - 3 + c*3, wy = 2.2 + r*3; parts.push([box(.2, 1.5, 1.7, [AX + 6.05, wy, wz], null, .06), "#F7EEDC"]); parts.push([box(.2, 1.2, 1.4, [AX + 6.1, wy, wz], null, .05), "#33465F"]); }
  parts.push([box(2.2, 3.2, .4, [AX - 1.4, 1.6, AZ + 5.6], null, .1), WOOD]);
  parts.push([box(3.4, .25, 1.4, [AX - 1.4, 3.6, AZ + 6.1], [.15, 0, 0], .08), "#3C6FB0"]);
  waterTank(parts, AX + 3.5, 10.6, AZ - 2.5, 1.5); waterTank(parts, AX + 1, 10.6, AZ - 3.5, 1.1, "#B9A27A");
  parts.push([box(2.5, 1.2, 1.6, [AX - 3.5, 11.2, AZ - 2], null, .15), "#A9B4B8"]);
  pipeRun(parts, [[AX + 3.5, 11.7, AZ - 2.5], [AX + 5.5, 11.7, AZ - 2.5], [AX + 6.2, 11, AZ - 2.5], [AX + 6.2, .2, AZ - 2.5]], .12);
  pipeRun(parts, [[AX - 5.9, 10, AZ + 5.6], [AX - 5.9, .2, AZ + 5.6]], .09, "#6E7D86");
  for (let i = 0; i < 4; i++) pot(parts, AX + 2 + i*.9 + R(-.2, .2), 0, AZ + 6.2 + R(0, .4), R(1.4, 2));
  // trees around
  roundTree(parts, -17, 0, 9, 1.8, { h: 3.4 }); roundTree(parts, -15, 0, -10, 2.2, { h: 4 }); roundTree(parts, 9, 0, 16.5, 1.4, { h: 2.8 }); bush(parts, -11, 0, 14.5, 1.4); bush(parts, 14, 0, 10, 1.2);
  group.add(TK.mesh(parts, { w: .006 }));
  // signs: 火 emblem, blue leaf banner, 忍 vertical sign, 火影 plaque
  const A = signAtlas(1024, 512, [
    [512, 512, (x, w, h) => { x.fillStyle = "#B8362A"; x.fillRect(0, 0, w, h); x.fillStyle = "#F6EEDC"; x.beginPath(); x.arc(256, 256, 236, 0, PI*2); x.fill(); x.strokeStyle = "#B8362A"; x.lineWidth = 34; x.beginPath(); x.arc(256, 256, 200, 0, PI*2); x.stroke(); kanji(x, "火", 256, 270, 300, "#B8362A", { stroke: 8 }); }],
    [512, 256, (x, w, h) => { x.fillStyle = "#3C6FB0"; x.fillRect(0, 0, w, h); x.strokeStyle = "#E8F0F8"; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28); leafMark(x, w/2, h/2 + 6, 110, "#F2F6FA", 16); }],
    [128, 512, (x, w, h) => { x.fillStyle = "#B8362A"; x.fillRect(0, 0, w, h); x.fillStyle = "#F6EEDC"; x.fillRect(10, 10, w - 20, h - 20); vtext(x, "忍", 64, 120, 110, "#B8362A"); vtext(x, "火影", 64, 300, 96, "#2A2226"); }],
    [384, 256, (x, w, h) => { x.fillStyle = "#6A4430"; x.fillRect(0, 0, w, h); x.fillStyle = "#F2E6CC"; x.fillRect(12, 12, w - 24, h - 24); kanji(x, "火影", w/2, h/2 + 6, 150, "#2A2226"); }],
  ]);
  group.add(signMesh([
    aplane(6.4, 6.4, A.rects[0], [0, 16.6, 11.42]),
    aplane(5.4, 2.7, A.rects[1], [AX - 1, 8.1, AZ + 5.62]),
    aplane(1.3, 5.2, A.rects[2], [AX + 6.12, 6.4, AZ + 4.2], [0, PI/2, 0]),
    aplane(3.4, 1.3, A.rects[3], [0, 5.6, 14.95]),
  ], A, .004));
  const ring = TK.mesh([[cyl(3.55, 3.55, .7, [0, 16.6, 11.05], 32, [PI/2, 0, 0]), "#8E2C22"], [tor(3.3, .2, [0, 16.6, 11.45], null, 6, 40), "#F0E2C0"]], { w: .004 }); group.add(ring);
  const glows = [glowAt(group, [-2.6, 4.6, 15.6], "#FFB060", 1.6), glowAt(group, [2.6, 4.6, 15.6], "#FFB060", 1.6)];
  group.userData.door = [0, 0, 16.8, 0];
  group.userData.colliders = [{ type: "cyl", c: [0, 0], r: 14.2, h: 24 }, { type: "box", c: [AX, AZ], w: 12, d: 11, h: 10.6 }];
  return { group, update(t){ for (const g of glows) g.material.opacity = .75 + .1*sn(t*3 + g.position.x); }, actions: ["idle"], tris: tris(group) };
});

/* ============================================================
   GREAT GATE — あ / ん doors, plaque, guard booth, wall stubs
============================================================ */
function wallBody(parts, x0, x1, h, t, z, o = {}){ // terracotta planked wall running along x, centred on z
  const L = x1 - x0, cx = (x0 + x1)/2, n = Math.max(1, Math.round(L/1.3));
  parts.push([box(L + .1, .9, t + .5, [cx, .45, z], null, .15), o.base || "#9C8E78"]);
  parts.push([painted(box(L, h - 1.8, t, [cx, .9 + (h - 1.8)/2, z], null, .06, 1), c => ((c.x - x0)/L*n | 0) % 2 ? "#BE5C40" : "#B4533A"), "#fff"]);
  for (let i = 1; i < n; i++) parts.push([box(.08, h - 2.2, t + .06, [x0 + i*L/n, .9 + (h - 1.8)/2, z], null, .02), "#9A4430"]);
  parts.push([box(L, .9, t + .14, [cx, h - .9 - .45, z], null, .1), "#F0E2C0"]);
  parts.push([box(L + .2, .5, t + .7, [cx, h - .25, z], null, .12), "#7A4A32"]);
}
defB("great_gate", { name: "Great Gate (A-Un Gate)", role: "The village's main entrance: two green doors marked あ and ん.",
  does: "Izumo and Kotetsu check passes at the booth; teams leave on missions and come home here.",
  palette: ["#4E9A5E", "#C8362A", "#E3CFA4", "#BE5C40", "#F0E2C0", "#7A4A32"], size: "40×12×17 m" }, () => {
  seed = 31;
  const group = new THREE.Group(), parts = [], TAN = "#E3CFA4", TAN2 = "#D2BC90", WOOD = "#7A4A32";
  // pillars: layered tan towers
  for (const s of [-1, 1]){ const x = s*9.6;
    parts.push([box(4.2, 1, 5, [x, .5, 0], null, .15), "#BFAE90"]);
    parts.push([box(3.6, 12.2, 4.4, [x, 7, 0], null, .1), TAN]);
    for (let k = 1; k < 7; k++) parts.push([box(3.7, .14, 4.5, [x, 1 + k*1.7, 0], null, .05), TAN2]);
    for (const dz of [-1.6, 1.6]) parts.push([box(.5, 12, .5, [x - s*1.75, 7, dz], null, .1), "#C9B285"]);
    parts.push([box(4.1, .5, 4.8, [x, 13.1, 0], null, .12), WOOD]); }
  // the head beam + roof
  parts.push([box(23.8, 3.4, 4.6, [0, 14.6, 0], null, .2), TAN]); parts.push([box(24, .3, 4.8, [0, 13.05, 0], null, .08), TAN2]);
  parts.push([box(25, .45, 5.6, [0, 16.5, 0], null, .15), WOOD]);
  parts.push([gable(25.4, 6.4, 1.5, [0, 16.75, 0], .3), "#8E5A3A"]);
  parts.push([box(25.6, .4, .4, [0, 18.2, 0], null, .12), "#6A3E28"]);
  parts.push([box(10.6, 2.7, .3, [0, 14.4, 2.35], null, .08), "#6A3E28"]);         // plaque frame
  // door frame stops and floor sill
  parts.push([box(15.4, .3, 4.4, [0, .15, 0], null, .05), "#BFAE90"]);
  // wall stubs both sides
  for (const s of [-1, 1]){ wallBody(parts, s > 0 ? 11.4 : -20, s > 0 ? 20 : -11.4, 10, 2.6, -.4);
    parts.push([box(2.2, 11, 3.2, [s*20.6, 5.5, -.4], null, .2), "#A84A34"]); parts.push([box(2.5, .6, 3.5, [s*20.6, 11.2, -.4], null, .15), WOOD]); }
  // big pipes on the right wall stub (as in the anime)
  for (const [x, r] of [[12.6, .45], [13.6, .35], [14.4, .3]]) parts.push([cyl(r, r, 9.4, [x, 5.2, 1.1], 10), "#C4B79E"]);
  for (const x of [12.6, 13.6]) for (const y of [2.5, 7.5]) parts.push([tor(.5, .08, [x, y, 1.1], [PI/2, 0, 0], 4, 12), "#8E8270"]);
  // lanterns on the pillars
  for (const s of [-1, 1]) paperLantern(parts, s*7.4, 9.5, 2.5, 1.2);
  // guard booth (inside, right): roofed hut with a desk
  const BX = 7.2, BZ = -7.5;
  parts.push([box(5, .3, 3.4, [BX, .15, BZ], null, .05), "#BFAE90"]);
  parts.push([painted(box(5, 2.8, .25, [BX, 1.7, BZ - 1.55], null, .05), () => "#EFE3C8"), "#fff"]);
  for (const s of [-1, 1]) parts.push([box(.25, 2.8, 3.2, [BX + s*2.4, 1.7, BZ], null, .05), "#EFE3C8"]);
  for (const s of [-1, 1]) parts.push([box(.25, 2.9, .25, [BX + s*2.4, 1.75, BZ + 1.6], null, .05), WOOD]);
  parts.push([box(5.9, .25, 4.6, [BX, 3.35, BZ + .3], [-.12, 0, 0], .1), "#C8503A"]);
  parts.push([box(6, .12, .3, [BX, 3.2, BZ + 2.5], null, .04), "#8E3A2C"]);
  parts.push([box(4.4, .12, 1.0, [BX, .95, BZ + 1.2], null, .04), "#A8774E"]);   // desk top
  parts.push([box(4.4, .8, .1, [BX, .5, BZ + 1.68], null, .03), "#8A5E3C"]);
  for (const s of [-1, 1]) parts.push([box(.1, .9, .9, [BX + s*2.1, .48, BZ + 1.2], null, .03), "#8A5E3C"]);
  for (let i = 0; i < 5; i++) parts.push([box(.32, .02 + rnd()*.08, .24, [BX - 1.6 + i*.75 + R(-.1, .1), 1.04, BZ + 1.1 + R(-.15, .15)], [0, R(-.4, .4), 0], .01), i % 2 ? "#F6F2E6" : "#EDE3C8"]);
  parts.push([cyl(.06, .05, .1, [BX + .6, 1.07, BZ + .95], 8), "#E8E4DA"]); parts.push([cyl(.05, .05, .2, [BX - .9, 1.1, BZ + 1.3], 6), "#5A4A40"]);
  for (const dx of [-1, 1]){ parts.push([cyl(.2, .2, .08, [BX + dx, .5, BZ + .2], 10), "#8A5E3C"]); parts.push([cyl(.04, .04, .45, [BX + dx, .25, BZ + .2], 5), "#5A4030"]); }
  parts.push([box(2.2, .5, .1, [BX, 2.75, BZ + 1.7], null, .03), "#F2E6CC"]);
  pot(parts, BX + 2.9, 0, BZ + 1.7, 2); pot(parts, -BX - 2, 0, BZ + 1, 2.2);
  // trees
  roundTree(parts, -16, 0, 4.5, 2, { h: 3.6 }); roundTree(parts, 17, 0, -5, 2.2, { h: 4 }); roundTree(parts, -14, 0, -6, 1.8); bush(parts, -12.5, 0, 2.6, 1.3); bush(parts, 16, 0, 2.4, 1.1);
  group.add(TK.mesh(parts, { w: .005 }));
  // doors (hinged groups: rotate .y to open/close)
  const A = signAtlas(1024, 1024, [
    [512, 768, (x, w, h) => { x.fillStyle = "#4E9A5E"; x.fillRect(0, 0, w, h); for (let i = 1; i < 8; i++){ x.fillStyle = "rgba(30,60,35,.35)"; x.fillRect(i*w/8 - 2, 0, 4, h); } x.strokeStyle = "rgba(30,60,35,.6)"; x.lineWidth = 10; x.strokeRect(6, 6, w - 12, h - 12); kanji(x, "あ", w/2, h*.52, 400, "#C8362A", { font: JP, stroke: 10 }); }],
    [512, 768, (x, w, h) => { x.fillStyle = "#4E9A5E"; x.fillRect(0, 0, w, h); for (let i = 1; i < 8; i++){ x.fillStyle = "rgba(30,60,35,.35)"; x.fillRect(i*w/8 - 2, 0, 4, h); } x.strokeStyle = "rgba(30,60,35,.6)"; x.lineWidth = 10; x.strokeRect(6, 6, w - 12, h - 12); kanji(x, "ん", w/2, h*.52, 420, "#C8362A", { font: JP, stroke: 10 }); }],
    [1024, 256, (x, w, h) => { x.fillStyle = "#F2E8D2"; x.fillRect(0, 0, w, h); x.strokeStyle = "#C8A878"; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20); ["火", "の", "国"].forEach((ch, i) => kanji(x, ch, w/2 + (i - 1)*250, h/2 + 8, 170, "#C8362A")); }],
    [512, 128, (x, w, h) => { x.fillStyle = "#F2E6CC"; x.fillRect(0, 0, w, h); kanji(x, "あうん受付", w/2, h/2 + 4, 84, "#2A2226"); }],
  ]);
  const doors = [];
  for (const s of [-1, 1]){ const piv = new THREE.Group(); piv.position.set(s*7.75, 0, 1.6);
    const dp = []; dp.push([box(7.6, 11.8, .5, [-s*3.8, 6.2, 0], null, .08), "#3F8550"]);
    for (const y of [1.2, 6.2, 11.2]) dp.push([box(7.4, .35, .2, [-s*3.8, y, -.32], null, .05), "#356F44"]);
    for (const y of [2.5, 9.9]) for (const k of [.3, .5]) dp.push([cyl(.14, .14, .16, [-s*(7.6 - k), y, .3], 8, [PI/2, 0, 0]), "#C9A040"]);
    piv.add(TK.mesh(dp, { w: .004 }));
    piv.add(signMesh([aplane(7.4, 11.4, A.rects[s < 0 ? 0 : 1], [-s*3.8, 6.2, .26])], A, 0));
    group.add(piv); doors.push(piv); }
  group.add(signMesh([aplane(10, 2.4, A.rects[2], [0, 14.4, 2.52]), aplane(2.1, .48, A.rects[3], [BX, 2.75, BZ + 1.76])], A, .003));
  const glows = [glowAt(group, [-7.4, 9.5, 2.9], "#FFB060", 2), glowAt(group, [7.4, 9.5, 2.9], "#FFB060", 2)];
  const setOpen = k => { doors[0].rotation.y = -1.25*k; doors[1].rotation.y = 1.25*k; };
  setOpen(.62);
  Object.assign(group.userData, { doors, setOpen, booth: [BX, 0, BZ + .2, PI], colliders: [{ type: "box", c: [-9.6, 0], w: 3.6, d: 4.4, h: 13 }, { type: "box", c: [9.6, 0], w: 3.6, d: 4.4, h: 13 }, { type: "box", c: [-16, -.4], w: 9, d: 2.6, h: 10 }, { type: "box", c: [16, -.4], w: 9, d: 2.6, h: 10 }, { type: "box", c: [BX, BZ], w: 5, d: 3.4, h: 3 }] });
  return { group, update(t){ for (const g of glows) g.material.opacity = .7 + .1*sn(t*2.6 + g.position.x); }, actions: ["idle"], tris: tris(group) };
});

/* ============================================================
   ICHIRAKU RAMEN — the stall: counter, stools, kitchen, noren, lantern
============================================================ */
defB("ichiraku", { name: "Ichiraku Ramen", role: "Naruto's favourite ramen stall; Teuchi and Ayame behind the counter.",
  does: "Miso ramen with extra pork; Naruto eats here every day, Iruka pays.",
  palette: ["#8A5E3C", "#F4EEE0", "#C8362A", "#4E8A6E", "#E8D2A0", "#2A2226"], size: "5.4×4.6×3.6 m" }, () => {
  seed = 41;
  const group = new THREE.Group(), parts = [], WOOD = "#8A5E3C", WOOD2 = "#A8774E", DARK = "#5A3C28", CREAM = "#EFE3C8";
  const W = 4.8, Z0 = -2.2, ZC = .55;               // width, back wall z, counter centre z
  parts.push([box(W + .6, .14, 3.6, [0, .07, -.55], null, .04), "#B8A88E"]);
  // posts + back wall + side walls (half walls with lattice)
  for (const x of [-W/2, W/2]) for (const z of [Z0, 1.15]) parts.push([box(.16, 3.1, .16, [x, 1.55, z], null, .03), DARK]);
  parts.push([painted(box(W, 2.9, .12, [0, 1.6, Z0 - .02], null, .02), c => ((c.x + 10)/.3 | 0) % 2 ? WOOD : "#82583A"), "#fff"]);
  for (const s of [-1, 1]){ parts.push([painted(box(.12, 2.9, 3.3, [s*W/2, 1.6, -.55], null, .02), c => ((c.z + 10)/.3 | 0) % 2 ? WOOD : "#82583A"), "#fff"]); }
  // shed roof sloping back, green-teal, deep front eave
  parts.push([box(W + 1, .16, 4.6, [0, 3.2, -.35], [-.13, 0, 0], .06), "#4E8A6E"]);
  for (let i = 0; i < 12; i++) parts.push([box(.06, .06, 4.5, [-W/2 - .4 + i*(W + .8)/11, 3.29, -.35], [-.13, 0, 0], .02), "#3E7058"]);
  parts.push([box(W + 1, .3, .12, [0, 3.38, 1.92], null, .04), "#3E7058"]);
  parts.push([box(W + .3, .55, .14, [0, 2.73, 1.2], null, .04), CREAM]);          // fascia under the eave (sign goes on it)
  parts.push([box(W + .3, .1, .14, [0, 2.4, 1.2], null, .03), DARK]);
  // front counter (customers' side at +z)
  parts.push([box(W - .2, .08, .62, [0, 1.06, ZC], null, .03), WOOD2]);
  parts.push([painted(box(W - .3, 1.0, .08, [0, .52, ZC + .27], null, .02), c => ((c.x + 10)/.24 | 0) % 2 ? WOOD : "#7E5434"), "#fff"]);
  parts.push([box(W - .3, .06, .3, [0, .25, ZC + .45], null, .02), DARK]);     // foot rail
  parts.push([box(W - .2, .5, .08, [0, 1.35, ZC - .3], null, .02), WOOD]);       // raised shelf back of counter
  parts.push([box(W - .2, .05, .3, [0, 1.6, ZC - .2], null, .02), WOOD2]);
  // stools
  const seats = [];
  for (let i = 0; i < 5; i++){ const x = -1.7 + i*.85 + R(-.05, .05), z = ZC + .95 + R(-.04, .04);
    parts.push([cyl(.2, .19, .07, [x, .72, z], 12), "#C8362A"]); parts.push([cyl(.21, .21, .03, [x, .68, z], 12), DARK]);
    for (let k = 0; k < 3; k++){ const a = k/3*PI*2 + .3; parts.push([tube([[x + cs(a)*.14, 0, z + sn(a)*.14], [x + cs(a)*.09, .67, z + sn(a)*.09]], .025, .022, 4, 1), DARK]); }
    parts.push([tor(.12, .015, [x, .3, z], [PI/2, 0, 0], 3, 10), DARK]);
    seats.push([x, .75, z, PI]); }
  // counter clutter: bowls, chopstick tubs, condiments, menu stands
  for (let i = 0; i < 3; i++){ const x = -1.3 + i*1.4 + R(-.2, .2); parts.push([cyl(.07, .06, .14, [x, 1.17, ZC + .05], 8), "#C8362A"]); for (let k = 0; k < 6; k++) parts.push([cyl(.006, .006, .22, [x + R(-.03, .03), 1.28, ZC + .05 + R(-.03, .03)], 3), "#E8D2A0"]); }
  for (let i = 0; i < 4; i++){ const x = -2 + i*1.25 + R(-.1, .1); parts.push([cyl(.025, .03, .14, [x, 1.17, ZC - .1], 6), i % 2 ? "#3A2A22" : "#C8A040"]); }
  parts.push([lathe([[0, 0], [.08, 0], [.15, .08], [.16, .1], [0, .09]], [-.85, 1.1, ZC + .1], 12), "#F4EEE0"]);
  parts.push([cyl(.15, .15, .01, [-.85, 1.19, ZC + .1], 12), "#E8B860"]);
  parts.push([tor(.155, .012, [-.85, 1.195, ZC + .1], [PI/2, 0, 0], 3, 12), "#C8362A"]);
  // kitchen at the back: stove counter, pots, ladles, shelves, bowls stack
  parts.push([box(W - .4, .9, .7, [0, .45, Z0 + .45], null, .03), "#A9B4B8"]);
  parts.push([box(W - .3, .06, .76, [0, .93, Z0 + .45], null, .02), "#8E9AA0"]);
  const potsAt = [[-1.3, .34, .5], [-.3, .28, .42], [.6, .3, .36], [1.5, .22, .3]];
  for (const [x, r, h] of potsAt){ parts.push([cyl(r, r*.95, h, [x, .96 + h/2, Z0 + .45], 14), "#B9C2C6"]); parts.push([tor(r, .025, [x, .96 + h, Z0 + .45], [PI/2, 0, 0], 4, 14), "#8E9AA0"]);
    for (const s of [-1, 1]) parts.push([tor(.05, .015, [x + s*r, .96 + h*.8, Z0 + .45], [0, PI/2, 0], 3, 8), "#6E7A80"]); }
  parts.push([tube([[-.3, 1.3, Z0 + .45], [-.1, 1.6, Z0 + .6], [.05, 1.75, Z0 + .7]], .015, .015, 4, 4), "#8E9AA0"]);
  for (let k = 0; k < 2; k++) parts.push([box(W - .6, .04, .3, [0, 1.75 + k*.5, Z0 + .16], null, .01), WOOD2]);
  for (let i = 0; i < 9; i++){ const x = -1.9 + i*.45 + R(-.05, .05), sh = i % 3; if (sh === 0) parts.push([cyl(.05, .05, .24, [x, 1.9, Z0 + .18], 6), ["#C8362A", "#3A2A22", "#E8B860"][i % 3]]);
    else if (sh === 1){ for (let k = 0; k < 4; k++) parts.push([lathe([[0, 0], [.06, 0], [.11, .07], [0, .065]], [x, 1.77 + k*.07, Z0 + .18], 8), "#F4EEE0"]); }
    else parts.push([box(.25, .2, .2, [x, 2.35, Z0 + .18], null, .02), ["#E8D2A0", "#C9A060", "#B8C8A0"][i % 3]]); }
  // hanging lamp, stovepipe through the roof, gas bottle, crates, bucket, plant
  parts.push([cyl(.01, .01, .4, [0, 2.75, -.5], 3), DARK]); parts.push([lathe([[0, 0], [.25, -.12], [.27, -.16], [0, -.05]], [0, 2.56, -.5], 12), "#4E8A6E"]);
  pipeRun(parts, [[1.5, 1.4, Z0 + .45], [1.5, 2.6, Z0 + .45], [1.5, 3.1, Z0 + .3], [1.5, 3.9, Z0 + .3]], .08, "#6E6A66");
  parts.push([cyl(.13, .13, .12, [1.5, 3.95, Z0 + .3], 8), "#4E4A46"]);
  parts.push([cyl(.16, .16, .7, [W/2 + .4, .4, Z0 + .4], 10), "#C8C8C0"]); parts.push([cyl(.06, .06, .1, [W/2 + .4, .8, Z0 + .4], 6), "#5A5A5A"]);
  parts.push([box(.6, .4, .45, [W/2 + .45, .27, -.6], [0, .2, 0], .03), WOOD2]); parts.push([box(.5, .35, .4, [W/2 + .4, .64, -.65], [0, -.1, 0], .03), "#C9A060"]);
  parts.push([lathe([[0, 0], [.16, 0], [.19, .3], [0, .29]], [-W/2 - .45, .14, .4], 10), "#6E8EA0"]);
  pot(parts, -W/2 - .5, .14, 1.3, 1.6);
  group.add(TK.mesh(parts, { w: .0022 }));
  // signs: fascia, noren panels, menu boards, lantern
  const NOREN = ["ラ", "ー", "メ", "ン"];
  const cells = [
    [1024, 128, (x, w, h) => { x.fillStyle = "#F4EEE0"; x.fillRect(0, 0, w, h); kanji(x, "ラーメン", w*.38, h/2 + 6, 100, "#C8362A", { sx: 1.2 }); x.fillStyle = "#C8362A"; x.fillRect(w*.72, 10, w*.24, h - 20); kanji(x, "一楽", w*.84, h/2 + 4, 92, "#F4EEE0"); }],
    ...NOREN.map(ch => [128, 160, (x, w, h) => { x.fillStyle = "#F4EEE0"; x.fillRect(0, 0, w, h); x.fillStyle = "#DCCFB8"; x.fillRect(0, 0, w, 10); kanji(x, ch, w/2, h*.55, 100, "#C8362A", ch === "ー" ? { rot: PI/2 } : {}); }]),
    ...["一", "楽"].map(ch => [128, 160, (x, w, h) => { x.fillStyle = "#2E3550"; x.fillRect(0, 0, w, h); kanji(x, ch, w/2, h*.55, 96, "#F4EEE0"); }]),
    [256, 256, (x, w, h) => { x.fillStyle = "#D8402E"; x.fillRect(0, 0, w, h); for (let k = 0; k < 9; k++){ x.fillStyle = "rgba(0,0,0,.14)"; x.fillRect(0, k*h/9, w, 3); } for (const u of [.25, .75]){ kanji(x, "一", w*u, h*.33, 70, "#1E1418", { sx: .8 }); kanji(x, "楽", w*u, h*.66, 70, "#1E1418", { sx: .8 }); } }],
    ...["味噌ラーメン", "塩ラーメン", "醤油ラーメン", "とんこつ"].map((t, i) => [96, 384, (x, w, h) => { x.fillStyle = i % 2 ? "#F2E6CC" : "#E8D2A0"; x.fillRect(0, 0, w, h); x.strokeStyle = "#5A3C28"; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); vtext(x, t, w/2, 46, 48, "#2A2226", 1.0); }]),
    [256, 192, (x, w, h) => { x.fillStyle = "#2A2226"; x.fillRect(0, 0, w, h); x.fillStyle = "#F4EEE0"; ["チャーシュー", "なると", "メンマ"].forEach((t, i) => kanji(x, t + "  ¥" + (100 + i*50), w/2, 40 + i*56, 32, "#F4EEE0", { weight: "normal" })); }],
  ];
  const A = signAtlas(1024, 1024, cells), list = [];
  list.push(aplane(W + .2, .52, A.rects[0], [0, 2.73, 1.28]));
  for (let i = 0; i < 6; i++){ const x = -W/2 + .45 + i*.78 + (i > 3 ? .12 : 0), g = aplane(.7, .78, A.rects[1 + i], [x, 2.0, 1.22], [R(-.04, .04), 0, R(-.02, .02)]); list.push(g); }
  for (let i = 0; i < 4; i++){ const z = Z0 + .5 + i*.62; list.push(aplane(.22, .9, A.rects[8 + i], [-W/2 + .08, 2.1 + R(-.06, .06), z], [0, PI/2, 0])); }
  list.push(aplane(.22, .9, A.rects[9], [W/2 - .08, 2.15, -1.2], [0, -PI/2, 0])); list.push(aplane(.22, .9, A.rects[11], [W/2 - .08, 2.1, -.5], [0, -PI/2, 0]));
  list.push(aplane(.9, .66, A.rects[12], [-.9, 2.35, Z0 + .06]));
  group.add(signMesh(list, A, .002));
  // the red paper lantern with 一楽 (textured lathe, hangs at the front right corner)
  const lg = new THREE.LatheGeometry([[0, -.38], [.18, -.36], [.27, -.18], [.3, 0], [.27, .18], [.18, .36], [0, .38]].map(q => new THREE.Vector2(q[0], q[1])), 16);
  const lu = lg.attributes.uv, r8 = A.rects[7]; for (let i = 0; i < lu.count; i++) lu.setXY(i, lerp(r8[0], r8[2], lu.getX(i)), lerp(r8[1], r8[3], lu.getY(i)));
  lg.rotateY(-PI/2); lg.translate(W/2 + .2, 2.0, 1.55);
  const lanternMat = A.mat.clone(); lanternMat.emissive = new THREE.Color("#FF6A3A"); lanternMat.emissiveIntensity = .25; lanternMat.emissiveMap = A.tex;
  const lantern = inked(lg, lanternMat, .003); group.add(lantern);
  group.add(TK.mesh([[cyl(.16, .16, .07, [W/2 + .2, 2.4, 1.55], 10), "#2A2226"], [cyl(.16, .16, .07, [W/2 + .2, 1.6, 1.55], 10), "#2A2226"], [cyl(.01, .01, .3, [W/2 + .2, 2.58, 1.55], 3), "#2A2226"], [tube([[W/2 + .2, 1.56, 1.55], [W/2 + .2, 1.4, 1.55]], .03, .01, 4, 2), "#C8362A"]], { w: .002 }));
  const glow = glowAt(group, [W/2 + .2, 2.0, 1.6], "#FFB060", 1.4);
  // steam over the pots
  const steam = [];
  for (let i = 0; i < 9; i++){ const p = potsAt[i % 3], s = FX.sprite(FX.smokeTex(), "#FFFFFF", .5, false); s.material.opacity = .4; s.userData = { x: p[0], y0: .96 + p[2], ph: i/9 }; group.add(s); steam.push(s); }
  Object.assign(group.userData, { seats, chef: [0, 0, -.9, 0], counterY: 1.1, colliders: [{ type: "box", c: [0, -.55], w: W + .3, d: 3.4, h: 3.3 }] });
  return { group, update(t){ for (const s of steam){ const k = (t*.35 + s.userData.ph) % 1; s.position.set(s.userData.x + sn(t + s.userData.ph*9)*.08*k, s.userData.y0 + k*1.3, Z0 + .45 + k*.2); s.scale.setScalar(.25 + k*.6); s.material.opacity = .45*(1 - k)*sm(0, .15, k); }
      glow.material.opacity = .8 + .1*sn(t*3); }, actions: ["idle"], tris: tris(group) };
});

/* ============================================================
   NINJA ACADEMY — red-roofed two-storey school + the swing tree
============================================================ */
function hipRoof(w, d, h, p, over = .8){ // rectangular hip roof: 4-sided frustum + ridge
  const a = w/2 + over, b = d/2 + over, r = Math.max(0, a - b), t = .25, P = [], I = [];
  const v = (x, y, z) => (P.push(x, y, z), P.length/3 - 1);
  const e = [v(-a, 0, b), v(a, 0, b), v(a, 0, -b), v(-a, 0, -b)], q = [v(-a, -t, b), v(a, -t, b), v(a, -t, -b), v(-a, -t, -b)], R0 = v(-r, h, 0), R1 = v(r, h, 0);
  I.push(e[0], e[1], R1, e[0], R1, R0, e[2], e[3], R0, e[2], R0, R1, e[1], e[2], R1, e[3], e[0], R0);
  for (let i = 0; i < 4; i++){ const j = (i + 1) % 4; I.push(q[i], q[j], e[j], q[i], e[j], e[i]); } I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const n = g.toNonIndexed(); n.computeVertexNormals(); return n.translate(p[0], p[1], p[2]); }
defB("academy", { name: "Ninja Academy", role: "The school where every Konoha ninja starts; Iruka's classroom.",
  does: "Kids practise the transformation jutsu; Naruto sits alone on the swing out front.",
  palette: ["#C8463A", "#F1E4C6", "#B4533A", "#4E8A3A", "#33465F", "#7A5236"], size: "34×24×14 m" }, () => {
  seed = 51;
  const group = new THREE.Group(), parts = [], CREAM = "#F1E4C6", RED = "#C8463A", TERRA = "#B4533A", WOOD = "#7A5236", GL = "#33465F";
  const W = 26, D = 11, H = 8.4;
  parts.push([box(W + 1, .5, D + 1, [0, .25, -3], null, .1), "#C9BCA2"]);
  parts.push([painted(box(W, H, D, [0, .5 + H/2, -3], null, .2), c => c.y < 1.6 ? TERRA : CREAM), "#fff"]);
  parts.push([box(W + .2, .35, D + .2, [0, .5 + H/2, -3], null, .1), TERRA]);           // floor band
  parts.push([painted(hipRoof(W, D, 3.2, [0, H + .5, -3]), c => ((c.x + 50)/.7 | 0) % 2 ? RED : "#B83C32"), "#fff"]);
  parts.push([box(W - D + .6, .3, .3, [0, H + 3.75, -3], null, .1), "#8E2C24"]);
  // central entrance block (3 storeys, projecting)
  parts.push([box(8, H + 3, 4, [0, .5 + (H + 3)/2, D/2 - 3 + 1.6], null, .2), CREAM]);
  parts.push([box(8.2, 1.4, 4.2, [0, 1.2, D/2 - 1.4], null, .1), TERRA]);
  parts.push([painted(hipRoof(8, 4, 2.4, [0, H + 3.5, D/2 - 1.4], .7), c => ((c.x + 50)/.6 | 0) % 2 ? RED : "#B83C32"), "#fff"]);
  parts.push([box(3.4, 3, .3, [0, 2, D/2 + .65], null, .1), WOOD]); parts.push([box(.1, 3, .1, [0, 2, D/2 + .82], null, .02), "#4A2E20"]);
  parts.push([box(5, .3, 2, [0, 3.8, D/2 + 1.5], [.12, 0, 0], .1), RED]);
  for (const s of [-1, 1]) parts.push([cyl(.16, .16, 3.4, [s*2.2, 1.9, D/2 + 2.3], 8), WOOD]);
  for (let k = 0; k < 3; k++) parts.push([box(5.5 - k*.5, .2, 1, [0, .1 + k*.2, D/2 + 3 - k*.45], null, .05), "#D9CDB4"]);
  // windows: two rows on the long front, a few on sides
  for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++){ const x = -W/2 + 1.6 + i*2.55; if (Math.abs(x) < 4.6) continue; const y = 3 + r*3.8;
    parts.push([box(1.8, 1.9, .2, [x, y, D/2 - 2.95], null, .06), "#F8F0DC"]); parts.push([box(1.5, 1.6, .2, [x, y, D/2 - 2.9], null, .05), GL]);
    parts.push([box(.06, 1.6, .22, [x, y, D/2 - 2.85], null, .01), "#F8F0DC"]); parts.push([box(2, .15, .4, [x, y - 1.05, D/2 - 2.8], null, .04), TERRA]);
    if (rnd() < .25) pot(parts, x + R(-.5, .5), y - .98, D/2 - 2.65, 1); }
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++){ const z = -7 + i*3, y = 3 + r*3.8; parts.push([box(.2, 1.9, 1.8, [s*(W/2 + .02), y, z], null, .06), "#F8F0DC"]); parts.push([box(.2, 1.6, 1.5, [s*(W/2 + .06), y, z], null, .05), GL]); }
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]){ if (r === 0) continue; parts.push([box(1.4, 1.7, .2, [s*2.4, 2 + r*3.4, D/2 + .55], null, .05), "#F8F0DC"]); parts.push([box(1.1, 1.4, .2, [s*2.4, 2 + r*3.4, D/2 + .6], null, .04), GL]); }
  // rooftop & sides: water tank, pipes, AC boxes, gutter pipes
  waterTank(parts, 9, H + 2.6, -5, 1.3); pipeRun(parts, [[-W/2 + .15, H + .3, D/2 - 2.8], [-W/2 + .15, .5, D/2 - 2.8]], .1);
  pipeRun(parts, [[W/2 - .15, H + .3, D/2 - 2.8], [W/2 - .15, .5, D/2 - 2.8]], .1);
  parts.push([box(1.2, .8, .6, [W/2 + .3, 2.2, -6], null, .1), "#A9B4B8"]); parts.push([box(1.2, .8, .6, [-W/2 - .3, 6, -1], null, .1), "#A9B4B8"]);
  // the yard: low fence, gate posts, flower beds, practice log posts, target
  for (let i = 0; i < 32; i++){ const x = -16 + i; if (Math.abs(x) < 2.5) continue; parts.push([box(.12, 1, .12, [x, .5, 11.5], null, .03), "#E8DCC0"]); }
  for (const s of [-1, 1]) parts.push([box(15.5, .1, .08, [s*9.2, .82, 11.5], null, .02), "#E8DCC0"]), parts.push([box(15.5, .1, .08, [s*9.2, .45, 11.5], null, .02), "#E8DCC0"]);
  for (const s of [-1, 1]) parts.push([box(.8, 2.4, .8, [s*2.6, 1.2, 11.5], null, .1), TERRA]), parts.push([box(1, .25, 1, [s*2.6, 2.5, 11.5], null, .06), "#8E2C24"]);
  for (const x of [-11, -6.5, 6.5, 11]) { parts.push([box(3.2, .4, 1, [x, .2, D/2 - 1.7], null, .1), "#9E7A58"]); for (let k = 0; k < 3; k++) bush(parts, x - 1 + k, .35, D/2 - 1.7, .6, k === 1 ? "#E87A9A" : null); }
  for (let i = 0; i < 3; i++){ const x = 8 + i*1.8; parts.push([cyl(.22, .25, 1.6 + i*.3, [x, .8 + i*.15, 8.5], 8), "#A8774E"]); parts.push([tor(.23, .04, [x, 1 + i*.2, 8.5], [PI/2, 0, 0], 3, 8), "#E8DCC0"]); }
  parts.push([cyl(.6, .6, .12, [13.5, 1.6, 7.6], 16, [PI/2, 0, 0]), "#F4EEE0"]); parts.push([cyl(.4, .4, .13, [13.5, 1.6, 7.6], 16, [PI/2, 0, 0]), "#C8362A"]); parts.push([cyl(.18, .18, .14, [13.5, 1.6, 7.6], 12, [PI/2, 0, 0]), "#F4EEE0"]);
  parts.push([box(.15, 1.6, .15, [13.5, .8, 7.45], null, .03), WOOD]);
  // THE SWING TREE: thick trunk, long branch, rope swing
  const TX = -10, TZ = 7.5;
  parts.push([tube([[TX, -.2, TZ], [TX + .2, 2, TZ - .1], [TX - .2, 4.2, TZ], [TX - .6, 6, TZ - .2]], .75, .4, 9, 8), "#6E4A32"]);
  for (let k = 0; k < 4; k++){ const a = k*1.6; parts.push([tube([[TX, .3, TZ], [TX + cs(a)*.9, .05, TZ + sn(a)*.9], [TX + cs(a)*1.3, -.1, TZ + sn(a)*1.3]], .28, .1, 6, 3), "#6E4A32"]); }
  const BR = [[TX - .1, 4.0, TZ], [TX + 1.6, 4.5, TZ + .2], [TX + 3.4, 4.45, TZ + .3], [TX + 5, 4.8, TZ + .2]];
  parts.push([tube(BR, .34, .16, 7, 8), "#6E4A32"]);
  parts.push([tube([[TX - .4, 5, TZ], [TX - 2, 6, TZ - .5], [TX - 3.2, 6.6, TZ - .4]], .3, .14, 7, 5), "#6E4A32"]);
  const SX = TX + 3, SZ = TZ + .3;
  for (const dx of [-.42, .42]) parts.push([tube([[SX + dx, 4.42, SZ], [SX + dx, .62, SZ]], .025, .025, 4, 2), "#D8C8A0"]);
  parts.push([box(1.05, .07, .38, [SX, .58, SZ], null, .02), "#A8774E"]);
  for (let i = 0; i < 9; i++){ const a = i/9*PI*2, r = i % 3 === 0 ? 0 : R(2, 3.2); parts.push([ell([TX + .6 + cs(a)*r, 7.4 + R(-.8, .9), TZ + sn(a)*r*.8 - .2], R(2.2, 2.9), R(1.6, 2.1), R(2, 2.6), 10, 7), GREENS[i % 5]]); }
  parts.push([ell([TX + 4.6, 5.9, TZ + .3], 1.7, 1.2, 1.5, 9, 6), GREENS[1]]);
  roundTree(parts, 15.5, 0, 4, 2, { h: 3.8 }); roundTree(parts, -15.5, 0, -8, 2.2, { h: 4 }); roundTree(parts, 15, 0, -9, 1.8, { h: 3.5 });
  group.add(TK.mesh(parts, { w: .004 }));
  // signs: big leaf emblem on the entrance gable, 忍 banner, school plaque on the gate post
  const A = signAtlas(1024, 512, [
    [512, 512, (x, w, h) => { x.fillStyle = "#C8463A"; x.fillRect(0, 0, w, h); x.fillStyle = "#F6EEDC"; x.beginPath(); x.arc(256, 256, 236, 0, PI*2); x.fill(); x.strokeStyle = "#C8463A"; x.lineWidth = 24; x.beginPath(); x.arc(256, 256, 206, 0, PI*2); x.stroke(); leafMark(x, 256, 250, 260, "#C8463A", 30); }],
    [128, 512, (x, w, h) => { x.fillStyle = "#C8362A"; x.fillRect(0, 0, w, h); x.fillStyle = "#F6EEDC"; x.fillRect(8, 8, w - 16, h - 16); vtext(x, "忍", 64, 110, 120, "#C8362A"); vtext(x, "学校", 64, 290, 100, "#2A2226"); }],
    [384, 128, (x, w, h) => { x.fillStyle = "#6A4430"; x.fillRect(0, 0, w, h); x.fillStyle = "#F2E6CC"; x.fillRect(8, 8, w - 16, h - 16); kanji(x, "忍者学校", w/2, h/2 + 4, 76, "#2A2226"); }],
  ]);
  group.add(signMesh([aplane(4.2, 4.2, A.rects[0], [0, H + 1.4, D/2 + .62]), aplane(1, 4, A.rects[1], [-3.6, 6.5, D/2 + .58]), aplane(2.6, .85, A.rects[2], [0, 3.05, D/2 + .82])], A, .003));
  // the swing sways
  const swingG = new THREE.Group(); swingG.position.set(SX, 4.42, SZ); group.add(swingG);
  Object.assign(group.userData, { swing: [SX, .62, SZ + .05, 0], door: [0, 0, D/2 + 3.2, 0], colliders: [{ type: "box", c: [0, -3], w: W, d: D, h: H + 3 }, { type: "cyl", c: [TX, TZ], r: .8, h: 6 }] });
  return { group, update(){}, actions: ["idle"], tris: tris(group) };
});

/* ============================================================
   KONOHA WALL — tileable 30 m straight piece + a corner piece
============================================================ */
function crestAtlas(){ return signAtlas(256, 256, [[256, 256, (x, w, h) => { x.fillStyle = "#B4533A"; x.fillRect(0, 0, w, h); x.fillStyle = "#F0E2C0"; x.beginPath(); x.arc(128, 128, 118, 0, PI*2); x.fill(); swirlMark(x, 128, 128, 92, "#B4533A", 16); }]]); }
function wallPiece(parts, L, H, T){ // along x from -L/2..L/2, outside face +z; walkway on the inside
  const n = Math.round(L/1.5);
  parts.push([box(L, 1.2, T + .8, [0, .6, 0], null, .2), "#9C8E78"]);
  parts.push([painted(box(L, H - 2.6, T, [0, 1.2 + (H - 2.6)/2, 0], null, .05), c => (((c.x + L/2)/(L/n)) | 0) % 2 ? "#BE5C40" : "#B4533A"), "#fff"]);
  for (let i = 1; i < n; i++) parts.push([box(.1, H - 3, T + .08, [-L/2 + i*L/n, 1.2 + (H - 2.6)/2, 0], null, .03), "#9A4430"]);
  parts.push([box(L, 1, T + .16, [0, H - 1.9, 0], null, .1), "#F0E2C0"]);
  parts.push([box(L, .4, T + .9, [0, H - 1.2, 0], null, .12), "#7A4A32"]);
  parts.push([box(L, .9, .35, [0, H - .55, T/2 + .2], null, .1), "#BE5C40"]);          // outer parapet
  for (let i = 0; i < n; i++) parts.push([box(.2, .7, .2, [-L/2 + (i + .5)*L/n, H - .65, -T/2 - .1], null, .04), "#7A4A32"]);
  parts.push([box(L, .12, .14, [0, H - .3, -T/2 - .1], null, .04), "#7A4A32"]);
}
defB("konoha_wall", { name: "Konoha Wall", role: "The red perimeter wall that rings the village.",
  does: "Sentries walk the top; tile the 30 m straight piece and use userData.pieces.corner at the turns.",
  palette: ["#BE5C40", "#B4533A", "#F0E2C0", "#7A4A32", "#9C8E78", "#9A4430"], size: "30×4×10 m" }, () => {
  const group = new THREE.Group(), L = 30, H = 10, T = 3;
  const ps = []; wallPiece(ps, L, H, T); const straight = new THREE.Group(); straight.add(TK.mesh(ps, { w: .005 }));
  const A = crestAtlas(); straight.add(signMesh([aplane(4.2, 4.2, A.rects[0], [0, 4.9, T/2 + .02])], A, .003));
  // corner: a squat tower with two 3 m stubs (outside faces +z and +x)
  const pc = [], C = 4.4;
  pc.push([box(C + .8, 1.2, C + .8, [0, .6, 0], null, .2), "#9C8E78"]);
  pc.push([box(C, H + 1.2, C, [0, (H + 1.2)/2, 0], null, .2), "#B4533A"]);
  pc.push([box(C + .2, 1, C + .2, [0, H - 1.9, 0], null, .1), "#F0E2C0"]);
  pc.push([box(C + .9, .5, C + .9, [0, H + 1.2, 0], null, .15), "#7A4A32"]);
  pc.push([hipRoof(C, C, 1.4, [0, H + 1.4, 0], .5), "#C8463A"]);
  const sub = []; wallPiece(sub, 3, H, T); for (const [g, col] of sub){ pc.push([g.clone().translate(-C/2 - 1.5, 0, 0), col]); pc.push([g.clone().rotateY(PI/2).translate(0, 0, -C/2 - 1.5), col]); }
  const corner = new THREE.Group(); corner.add(TK.mesh(pc, { w: .005 }));
  corner.add(signMesh([aplane(2.4, 2.4, A.rects[0], [0, 5.5, C/2 + .02]), aplane(2.4, 2.4, A.rects[0], [C/2 + .02, 5.5, 0], [0, PI/2, 0])], A, .003));
  corner.position.set(L/2 + C/2 + 3, 0, 0); corner.rotation.y = 0;
  group.add(straight, corner);
  Object.assign(group.userData, { pieces: { straight, corner }, length: L, walkY: H - 1, colliders: [{ type: "box", c: [0, 0], w: L, d: T, h: H }] });
  return { group, update(){}, actions: ["idle"], tris: tris(group) };
});

/* ============================================================
   GIANT 忍 LANTERN TOWER
============================================================ */
defB("nin_lantern", { name: "Great 忍 Lantern", role: "A giant paper lantern on a red post tower, a village landmark.",
  does: "Glows over the rooftops at night; Naruto perches on it to watch the village.",
  palette: ["#F6F2E8", "#C8362A", "#4E9A5E", "#2A2226", "#B4533A", "#3C6FB0"], size: "6×6×19 m" }, () => {
  seed = 61;
  const group = new THREE.Group(), parts = [], RED = "#C8362A", RED2 = "#A82E24";
  parts.push([cyl(2.6, 2.9, .6, [0, .3, 0], 16), "#9C8E78"]);
  parts.push([painted(cyl(1.9, 2.1, 3.2, [0, 2.2, 0], 16), c => ((c.y*1.6) | 0) % 3 === 0 ? "#3C6FB0" : RED), "#fff"]);
  for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) parts.push([box(.42, 7.6, .42, [x, 7.4, z], null, .06), RED]);
  for (const y of [5.6, 8, 10.4]) for (const s of [-1, 1]){ parts.push([box(3.2, .3, .3, [0, y, s*1.3], null, .05), RED2]); parts.push([box(.3, .3, 3.2, [s*1.3, y, 0], null, .05), RED2]); }
  for (const s of [-1, 1]) parts.push([tube([[-1.3, 5.7, s*1.32], [1.3, 7.9, s*1.32]], .07, .07, 4, 1), "#8E2C24"]), parts.push([tube([[s*1.32, 8.1, -1.3], [s*1.32, 10.3, 1.3]], .07, .07, 4, 1), "#8E2C24"]);
  parts.push([box(4, .4, 4, [0, 11.3, 0], null, .1), "#7A4A32"]);
  for (let i = 0; i < 12; i++){ const a = i/12*PI*2; parts.push([cyl(.05, .05, .9, [sn(a)*1.9, 11.9, cs(a)*1.9], 4), "#7A4A32"]); }
  parts.push([tor(1.9, .06, [0, 12.3, 0], [PI/2, 0, 0], 3, 24), "#7A4A32"]);
  for (let k = 0; k < 6; k++) parts.push([box(.5, .06, .1, [1.4, 1 + k*1.6, 1.42], null, .02), "#5A3C28"]);  // ladder rungs
  for (const dx of [1.15, 1.65]) parts.push([box(.07, 10.5, .07, [dx, 6.2, 1.42], null, .02), "#5A3C28"]);
  // lantern rims + roof cap
  parts.push([cyl(2.25, 2.25, .45, [0, 11.75, 0], 24), "#2A2226"]); parts.push([cyl(2.0, 2.0, .3, [0, 12, 0], 24), RED]);
  parts.push([cyl(2.0, 2.0, .3, [0, 17.4, 0], 24), RED]); parts.push([cyl(2.25, 2.25, .4, [0, 17.7, 0], 24), "#2A2226"]);
  parts.push([painted(lathe([[3.3, 17.8], [3.4, 18.05], [1.2, 19.2], [.3, 19.4], [0, 19.45]], [0, 0, 0], 20), (c, n) => n.y < 0 ? "#2E5E3A" : ((Math.atan2(c.x, c.z)/(PI*2)*40 + 40) | 0) % 2 ? "#4E9A5E" : "#438A52"), "#fff"]);
  parts.push([cyl(.12, .2, 1.2, [0, 19.9, 0], 8), "#C9A040"]); parts.push([ell([0, 20.6, 0], .25, .3, .25, 8, 6), "#C9A040"]);
  for (let i = 0; i < 4; i++){ const a = i*PI/2 + PI/4; paperLantern(parts, sn(a)*3.1, 17.2, cs(a)*3.1, .7); parts.push([cyl(.01, .01, .6, [sn(a)*3.1, 17.75, cs(a)*3.1], 3), "#2A2226"]); }
  group.add(TK.mesh(parts, { w: .004 }));
  // the paper lantern itself (textured lathe; 忍 front and back, leaf on the sides)
  const tex = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = "#F6F2E8"; x.fillRect(0, 0, w, h);
    for (let k = 1; k < 14; k++){ x.fillStyle = "rgba(120,100,80,.18)"; x.fillRect(0, k*h/14, w, 4); }
    for (const [u, ch] of [[.25, "忍"], [.75, "忍"]]){ x.fillStyle = "#C8362A"; x.beginPath(); x.arc(u*w, h/2, 150, 0, PI*2); x.fill(); x.fillStyle = "#F6F2E8"; x.beginPath(); x.arc(u*w, h/2, 124, 0, PI*2); x.fill(); kanji(x, ch, u*w, h/2 + 10, 190, "#C8362A"); }
    for (const u of [0, .5, 1]){ x.strokeStyle = "#C8362A"; x.lineWidth = 12; x.beginPath(); x.arc(u*w, h/2, 100, 0, PI*2); x.stroke(); leafMark(x, u*w, h/2, 120, "#C8362A", 14); } });
  const pts = []; for (let i = 0; i <= 12; i++){ const t = i/12, y = 12.1 + t*5.2; pts.push(new THREE.Vector2(2.0 + 1.05*sn(t*PI), y)); }
  const lg = new THREE.LatheGeometry(pts, 32); lg.rotateY(-PI/2);
  const mat = texMat(tex); mat.emissive = new THREE.Color("#FFD08A"); mat.emissiveMap = tex; mat.emissiveIntensity = .15;
  group.add(inked(lg, mat, .004));
  const glow = glowAt(group, [0, 14.7, 0], "#FFB060", 9); glow.material.opacity = .25;
  const halos = []; for (let i = 0; i < 4; i++){ const a = i*PI/2 + PI/4; halos.push(glowAt(group, [sn(a)*3.1, 17.2, cs(a)*3.1], "#FFB060", 1.4)); }
  let night = 0;
  const setNight = k => { night = k; mat.emissiveIntensity = .15 + .85*k; glow.material.opacity = .25 + .6*k; for (const h of halos) h.material.opacity = .4 + .6*k; };
  setNight(0);
  Object.assign(group.userData, { setNight, perch: [0, 19.5, 0, 0], colliders: [{ type: "cyl", c: [0, 0], r: 2.9, h: 19 }] });
  return { group, update(t){ glow.material.opacity = (.25 + .6*night)*(1 + .05*sn(t*2.3)); }, actions: ["idle"], tris: tris(group) };
});

})();
