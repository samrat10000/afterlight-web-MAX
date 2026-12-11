const defChar4 = (id, meta, build) => TK.def("character", id, meta, build);
/* ============================================================
   CAST 4 (KC4) — Ichiraku, the Fourth and Kushina, Itachi, the Sand siblings,
   the Hyuga, the gate guards and six Konoha villagers.
   Helpers live on C4 so they never collide with other cast files.
============================================================ */
const C4 = {};
/* thick cloth shell (robes, haori, aprons, cloaks): rings [{y, rx, rz, z, n}] in metres, any order.
   o.arc = [a0, a1] angle range (0 = front, +x side first); default closed. Inner side + hem/edge strips so it reads as cloth. */
C4.shell = (k, rings, col, o = {}) => {
  rings = rings.slice().sort((a, b) => a.y - b.y);
  const H = k.P.H, radial = o.radial || 40, th = o.th ?? H*.005, closed = !o.arc, a0 = closed ? 0 : o.arc[0], a1 = closed ? Math.PI*2 : o.arc[1];
  const cols = closed ? radial : radial + 1, pos = [], idx = [], rows = rings.length;
  for (const side of [0, 1]) for (const r of rings){ const n = r.n || 2, e = 2/n;
    for (let j = 0; j < cols; j++){ const a = a0 + (a1 - a0)*j/radial, s = Math.sin(a), c = Math.cos(a);
      const rx = side ? Math.max(.001, r.rx - th) : r.rx, rz = side ? Math.max(.001, r.rz - th) : r.rz;
      pos.push((r.x || 0) + Math.sign(s)*Math.pow(Math.abs(s), e)*rx, r.y, (r.z || 0) + Math.sign(c)*Math.pow(Math.abs(c), e)*rz); } }
  const O = (i, j) => i*cols + (j % cols), I = (i, j) => rows*cols + i*cols + (j % cols), jn = closed ? cols : cols - 1;
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < jn; j++){
    idx.push(O(i, j), O(i, j + 1), O(i + 1, j), O(i, j + 1), O(i + 1, j + 1), O(i + 1, j));
    idx.push(I(i, j), I(i + 1, j), I(i, j + 1), I(i, j + 1), I(i + 1, j), I(i + 1, j + 1)); }
  for (let j = 0; j < jn; j++){ // hem (bottom) and top lips
    idx.push(O(0, j), I(0, j), O(0, j + 1), I(0, j), I(0, j + 1), O(0, j + 1));
    const t = rows - 1; idx.push(O(t, j), O(t, j + 1), I(t, j), I(t, j), O(t, j + 1), I(t, j + 1)); }
  if (!closed) for (let i = 0; i < rows - 1; i++){ const e = cols - 1;
    idx.push(O(i, 0), O(i + 1, 0), I(i, 0), I(i, 0), O(i + 1, 0), I(i + 1, 0));
    idx.push(O(i, e), I(i, e), O(i + 1, e), I(i, e), I(i + 1, e), O(i + 1, e)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  k.add(g, col, o.wt || k.wRobe()); return g;
};
// resample a ring list so painted patterns (flames, clouds) have enough rows
C4.dense = (rings, step) => { rings = rings.slice().sort((a, b) => a.y - b.y); const out = [rings[0]];
  for (let i = 1; i < rings.length; i++){ const a = rings[i - 1], b = rings[i], n = Math.max(1, Math.ceil((b.y - a.y)/step));
    for (let q = 1; q <= n; q++){ const t = q/n, L = (u, v) => (u || 0) + ((v || 0) - (u || 0))*t; out.push({ y: L(a.y, b.y), rx: L(a.rx, b.rx), rz: L(a.rz, b.rz), z: L(a.z, b.z), x: L(a.x, b.x), n: a.n || b.n }); } }
  return out; };
// inside of a shell (normal pointing toward the body axis) -> lining colour
C4.inner = (v, n, cx = 0, cz = 0) => (v.x - cx)*n.x + (v.z - cz)*n.z < 0;
// Akatsuki-style cloud test in units of size s: 0 none, 1 outline, 2 fill
C4.cloud = (u, w) => { const C = [[0, .18, .42], [-.48, 0, .33], [.48, 0, .33], [-.82, -.12, .2], [.82, -.12, .2], [-.22, .26, .3], [.25, .22, .3]];
  let fill = false, line = false;
  for (const c of C){ const d = Math.hypot(u - c[0], w - c[1]); if (d < c[2] && w > -.3) fill = true; if (d < c[2] + .11 && w > -.41) line = true; }
  return fill ? 2 : line ? 1 : 0; };
// cloud decal: discs (union = cloud), flat bottom, mapped onto a surface surf(theta, y, off) -> [x,y,z]; white rim under the red fill
C4.CL = [[0, .18, .42], [-.48, 0, .33], [.48, 0, .33], [-.82, -.12, .2], [.82, -.12, .2], [-.22, .26, .3], [.25, .22, .3]];
C4.cloudDecal = (k, surf, a, y, sz, rr, wt, o = {}) => { const H = k.P.H, mir = o.mirror ? -1 : 1;
  for (const [pad, floor, off, col] of [[.11, -.41, H*.0026, o.white || "#F2EEE8"], [0, -.3, H*.0042, o.red || "#C42028"]]) for (const c of C4.CL){
    const g = new THREE.CircleGeometry(c[2] + pad, 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++){ const u = (c[0] + p.getX(i))*sz, w = Math.max(floor, c[1] + p.getY(i))*sz; p.setXYZ(i, ...surf(a + mir*u/rr, y + w, off + (pad ? 0 : (c[2] > .4 ? .0004 : 0)))); }
    g.deleteAttribute("uv"); g.computeVertexNormals(); k.add(g, col, wt); } };
C4.ringSurf = rings => (th, y, off) => { const r = C4.ringAt(rings, y); return [(r.x || 0) + Math.sin(th)*(r.rx + off), y, (r.z || 0) + Math.cos(th)*(r.rz + off)]; };
// five-petal flower decal (yukata prints)
C4.flowerDecal = (k, surf, a, y, sz, rr, wt, petal, mid) => { const H = k.P.H;
  const disc = (cx, cy, r, off, col) => { const g = new THREE.CircleGeometry(r, r > .4 ? 7 : 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...surf(a + (cx + p.getX(i))*sz/rr, y + (cy + p.getY(i))*sz, off)); g.deleteAttribute("uv"); g.computeVertexNormals(); k.add(g, col, wt); };
  for (let q = 0; q < 5; q++){ const t = q/5*Math.PI*2 + a*3; disc(Math.cos(t)*.62, Math.sin(t)*.62, .5, H*.0024, petal); }
  disc(0, 0, .32, H*.0036, mid); };
// paint clouds on a surface around an axis (cx, cz): list [{a, y, s}]
C4.clouds = (list, base, red, white, cx = 0, cz = 0, flip = 1) => (v, n) => {
  const ang = Math.atan2((v.x - cx)*flip, v.z - cz), rr = Math.hypot(v.x - cx, v.z - cz);
  for (const c of list){ let d = ang - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const q = C4.cloud(d*rr/c.s, (v.y - c.y)/c.s); if (q === 2) return red; if (q === 1) return white; }
  return base; };
// the torso() ring stack (metres) so cloth layers can hug it: pf = puff, belly as torso()
C4.torsoRings = (k, pf = 1, belly = 0) => { const P = k.P, H = P.H, b = k.bulk, f = P.f, sw = P.shW, hw = P.hipW;
  const r = (y, rx, rz, z = 0, n = 2.4) => ({ y, rx: rx*pf, rz: rz*pf, z, n });
  return [r(P.leg - H*.012, hw*.62, H*.05), r(P.leg + H*.025, hw, H*(.06 + belly*.02), 0, 2.2), r(P.leg + H*.075, hw*(f ? .92 : .95)*(1 + belly*.3), H*(.056 + belly*.05), belly*H*.02, 2.2),
    r(P.leg + H*.12, H*(f ? .074 : .082)*(1 + b*.2)*(1 + belly*.4), H*(.054 + belly*.06), H*(.004 + belly*.025)), r(P.leg + H*.17, H*(f ? .08 : .092)*(1 + b*.2)*(1 + belly*.3), H*(.058 + belly*.05), H*(.006 + belly*.02)),
    r(P.shY - H*.075, sw*(f ? .86 : .92), H*(f ? .066 : .068)*(1 + b*.2), H*.008, 2.3), r(P.shY - H*.035, sw*.98, H*.062*(1 + b*.15), H*.002), r(P.shY - H*.008, sw*.86, H*.052*(1 + b*.1), -H*.004),
    r(P.shY + H*.01, sw*.52, H*.042, -H*.006, 2.2), r(P.shY + H*.02, H*.034, H*.032, -H*.006, 2)]; };
C4.ringAt = (rs, y) => { rs = rs.slice().sort((a, b) => a.y - b.y); if (y <= rs[0].y) return rs[0]; for (let i = 1; i < rs.length; i++) if (y <= rs[i].y){ const a = rs[i - 1], b = rs[i], t = (y - a.y)/(b.y - a.y), L = (u, v) => u + (v - u)*t; return { y, rx: L(a.rx, b.rx), rz: L(a.rz, b.rz), z: L(a.z || 0, b.z || 0), n: L(a.n || 2, b.n || 2) }; } return rs[rs.length - 1]; };
// front surface z of the torso at (x, y)
C4.tz = (k, x, y, pf = 1, belly = 0) => { const r = C4.ringAt(C4.torsoRings(k, pf, belly), y), u = Math.min(1, Math.abs(x)/r.rx); return r.z + r.rz*Math.pow(1 - Math.pow(u, r.n), 1/r.n); };
// a cloth layer hugging the torso between y0..y1 (bodice, bib, cloak top); o.scale grows it; o.bust pushes the front out
C4.bodice = (k, col, y0, y1, o = {}) => { const P = k.P, H = P.H, rs = C4.torsoRings(k, o.pf || 1, o.belly || 0), out = [], sc = o.scale || 1.04, N = o.rows || 8;
  for (let i = 0; i <= N; i++){ const y = TK.lerp(y0, y1, i/N), r = C4.ringAt(rs, y), bb = o.bust ? o.bust*Math.exp(-Math.pow((y - (P.shY - H*.085))/(H*.055), 2)) : 0;
    out.push({ y, rx: r.rx*sc + (o.add || 0), rz: r.rz*sc + (o.add || 0) + bb*H*.012, z: r.z + bb*H*.012, n: r.n }); }
  return C4.shell(k, out, col, Object.assign({ wt: k.wTorso(), radial: 32, th: H*.004 }, o)); };
// kimono: torso body colour with the under-layer showing in a V at the neck; C4.vcollar lays the collar edges over it
C4.kimono = (k, body, under, o = {}) => { const P = k.P, H = P.H, top = P.shY + H*.02, yB = P.shY - H*(o.deep ?? .11), w0 = H*(o.w ?? .042);
  return v => { if (v.z > 0 && v.y > yB){ const w = w0*Math.min(1, (v.y - yB)/(top - yB)); if (Math.abs(v.x) < w) return under; }
    return typeof body === "function" ? body(v) : body; }; };
C4.vcollar = (k, col, o = {}) => { const P = k.P, H = P.H, pf = o.pf || 1.1, top = P.shY + H*.02, yB = P.shY - H*(o.deep ?? .11), w0 = H*(o.w ?? .042), wd = H*(o.band ?? .011);
  for (const s of [-1, 1]){ const pts = [[0, P.shY + H*.03, -H*.045], [s*H*.042, P.shY + H*.03, -H*.022]];
    for (let i = 0; i <= 5; i++){ const y = TK.lerp(top - H*.004, yB - (s > 0 ? H*.012 : 0), i/5), x = s*(w0*Math.max(0, (y - yB)/(top - yB)) + wd*.6) - (s > 0 ? 0 : 0); pts.push([x, y, C4.tz(k, x, y, pf, o.belly || 0) + H*.003]); }
    k.add(TK.tube(pts, () => [wd, H*.004], 6, { seg: 22, side: [1, 0, 0] }), col, k.wTorso()); }
  return k; };
// obi / sash: a wide band around the waist
C4.obi = (k, col, y0, y1, o = {}) => { const P = k.P, H = P.H, pf = o.puff || 1.16, bw = k.bulk;
  const rx = H*(P.f ? .078 : .086)*(1 + bw*.2)*pf, rz = H*.06*pf;
  k.add(TK.loft([{ c: [0, y0, 0], rx, rz, n: 2.3 }, { c: [0, y1, 0], rx: rx*.98, rz: rz*.98, n: 2.3 }], 28, { top: 0, bot: 0 }), col, k.wTorso()); return k; };
// lean the upper body forward (old folk): rotates torso/head verts and moves the bones to match
C4.bend = (k, th, thH = th*.3) => { const P = k.P, H = P.H, acc = k.acc, BI = TK.BI, py = P.leg + H*.08;
  const ang = y => th*TK.sm(py, P.shY, y);
  const rot = (p, a, cy, cz) => { const y = p[1] - cy, z = p[2] - cz, c = Math.cos(a), s = Math.sin(a); return [p[0], cy + y*c - z*s, cz + y*s + z*c]; };
  const head0 = k.pos.head.slice(), head1 = rot(head0, th, py, 0);
  const sh = [k.armX, P.arm, 0], sh1 = rot(sh, ang(P.arm), py, 0), dA = [0, sh1[1] - sh[1], sh1[2] - sh[2]];
  const torsoB = new Set([BI.spine, BI.chest, BI.neck]), armB = new Set(["upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR"].map(n => BI[n]));
  const xfHead = (p, isN) => { let q = rot(p, th, isN ? 0 : py, 0); return rot(q, thH - th, isN ? 0 : head1[1], isN ? 0 : head1[2]); };
  for (let i = 0; i < acc.n; i++){ let best = 0, bw = -1; for (let q = 0; q < 3; q++) if (acc.SW[i*4 + q] > bw){ bw = acc.SW[i*4 + q]; best = acc.SI[i*4 + q]; }
    const p = [acc.P[i*3], acc.P[i*3 + 1], acc.P[i*3 + 2]], nn = [acc.N[i*3], acc.N[i*3 + 1], acc.N[i*3 + 2]];
    let p2 = p, n2 = nn;
    if (best === BI.head){ p2 = xfHead(p); n2 = xfHead(nn, true); }
    else if (torsoB.has(best)){ const a = ang(p[1]); p2 = rot(p, a, py, 0); n2 = rot(nn, a, 0, 0); }
    else if (armB.has(best)) p2 = [p[0], p[1] + dA[1], p[2] + dA[2]];
    acc.P[i*3] = p2[0]; acc.P[i*3 + 1] = p2[1]; acc.P[i*3 + 2] = p2[2]; acc.N[i*3] = n2[0]; acc.N[i*3 + 1] = n2[1]; acc.N[i*3 + 2] = n2[2]; }
  if (k.faceGeo){ const fp = k.faceGeo.attributes.position, fn = k.faceGeo.attributes.normal;
    for (let i = 0; i < fp.count; i++){ const a = xfHead([fp.getX(i), fp.getY(i), fp.getZ(i)]), b = xfHead([fn.getX(i), fn.getY(i), fn.getZ(i)], true); fp.setXYZ(i, ...a); fn.setXYZ(i, ...b); } }
  k.pos.chest = rot(k.pos.chest, ang(k.pos.chest[1]), py, 0); k.pos.neck = rot(k.pos.neck, th, py, 0); k.pos.head = head1;
  for (const n of ["upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR"]) k.pos[n] = [k.pos[n][0], k.pos[n][1] + dA[1], k.pos[n][2] + dA[2]];
  return k; };
// one hair lock through head-space points; lower part follows the chest so long hair moves with the body
C4.lock = (k, pts, w, t, col, o = {}) => { const P = k.P, H = P.H, R = P.R, BI = TK.BI, yN = P.chin - H*.01, yC = P.shY - H*.04;
  const wt = v => { const q = TK.sm(yN, yC, v.y); return q <= 0 ? [[BI.head, 1]] : q >= 1 ? [[BI.chest, 1]] : [[BI.head, 1 - q], [BI.chest, q]]; };
  const tp = o.taper ?? .6;
  k.add(TK.tube(pts.map(q => k.hp(...q)), u => { const f = Math.pow(1 - u, tp) * (1 + (o.belly || 0)*Math.sin(u*Math.PI)); return [Math.max(.004*R, w*R*f), Math.max(.004*R, t*R*Math.max(.35, f))]; }, o.radial || 6, { seg: o.seg || 16, side: o.side, capEnd: false }),
    col || k.hairCol, o.headOnly ? BI.head : wt); return k; };
// long straight hair: a curtain of locks hugging the skull, falling behind the shoulders down to yTip (metres)
C4.longHair = (k, col, o = {}) => { const P = k.P, H = P.H, R = P.R, hu = m => m/R, n = o.n || 16, yTip = hu((o.yTip ?? P.leg + H*.12) - P.headC);
  const yS = hu(P.shY - P.headC), back = hu(o.back ?? H*.075), wide = hu(o.wide ?? H*.09), arc = o.arc ?? 1.85;
  for (let i = 0; i < n; i++){ const t = n === 1 ? .5 : i/(n - 1), a = Math.PI + (t - .5)*2*arc, s = Math.sin(a), c = Math.cos(a), j = Math.sin(i*7.31), j2 = Math.cos(i*4.1);
    const sd = Math.abs(s), cb = Math.max(0, -c); // cb: how much this lock is at the back
    const by = (o.by ?? .45) + .3*cb + j*.05, r0 = o.r0 || 1.04;
    const pts = [[s*.9, by, c*.9], [s*r0*1.01, -.2, c*r0*1.03 - .02], [s*(.85 + .2*sd), yS*.55, Math.min(c*1.0, -.55) - .1*sd]];
    const xS = s*wide*(.8 + .2*sd), zS = -back - .25*sd*.2;
    pts.push([xS, yS + .2, zS + (o.lift || 0)]);
    const ym = TK.lerp(yS, yTip, .55); pts.push([xS*(o.tipSpread || 1.02), ym, zS - .08 - .05*cb]);
    pts.push([xS*(o.tipSpread || 1.02)*1.02 + j2*.05, yTip + j*(o.jag ?? .3) - (o.vshape ? cb*o.vshape : 0), zS - .1 - .05*cb]);
    C4.lock(k, pts, o.w || .42, o.t || .12, col, { side: [Math.cos(a), 0, -Math.sin(a)], taper: o.taper ?? .45, seg: 20 }); }
  return k; };
// vertical kanji painted on a cloak back (Fourth Hokage haori): a small textured plane on the chest bone
C4.backText = (k, text, col, yc, hgt, z, o = {}) => k.prop(o.name || "backText", "chest", g => {
  const n = [...text].length, c = document.createElement("canvas"); c.width = 96; c.height = 96*n; const x = c.getContext("2d");
  x.fillStyle = col; x.font = `bold 84px serif`; x.textAlign = "center"; x.textBaseline = "middle"; [...text].forEach((ch, i) => x.fillText(ch, 48, 48 + i*96));
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: TK.grad, transparent: true, alphaTest: .3, side: THREE.DoubleSide }); m.toneMapped = false;
  const pl = new THREE.PlaneGeometry(hgt/n, hgt); if (o.bend) TK.bendZ(pl, -o.bend);
  const me = new THREE.Mesh(pl, m); me.rotation.y = Math.PI; me.userData.noInk = true; g.add(me);
  g.position.set(0, yc - k.pos.chest[1], z); g.userData.always = true; });
// a simple ladle (Ichiraku): long handle, steel cup with broth
C4.ladle = g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.007, .008, .34, 6), [0, -.2, .03], [.12, 0, 0]), "#C9CDD2"],
  [TK.xf(new THREE.SphereGeometry(.048, 12, 8, 0, Math.PI*2, Math.PI/2, Math.PI/2), [0, -.37, .06]), "#AEB6C0"],
  [TK.xf(new THREE.CircleGeometry(.044, 12), [0, -.375, .06], [-Math.PI/2, 0, 0]), "#D9A35A"]])); g.visible = false; };
// a hood: skull shell with an oval face opening, plus a cowl down to the shoulders (open at the front)
C4.hood = (k, col, o = {}) => { const P = k.P, R = P.R, H = P.H, g = new THREE.SphereGeometry(1, 36, 26), p = g.attributes.position, v = new THREE.Vector3(), sc = o.s || 1.12;
  for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, .15, 0, o.wide || 1.04); v.multiplyScalar(sc); p.setXYZ(i, v.x, v.y, v.z); }
  const cy = (o.oy0 + o.oy1)/2, ry = (o.oy1 - o.oy0)/2, hole = i => p.getZ(i) > 0 && Math.pow(p.getX(i)/o.ox, 2) + Math.pow((p.getY(i) - cy)/ry, 2) < 1;
  const ix = g.index, out = []; for (let i = 0; i < ix.count; i += 3){ const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (!(hole(a) && hole(b) && hole(c)) && p.getY(a) > -1.0*sc + .02) out.push(a, b, c); }
  g.setIndex(out); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i)*R, p.getY(i)*R + P.headC, p.getZ(i)*R); g.deleteAttribute("uv"); g.computeVertexNormals();
  k.add(g, col, TK.BI.head);
  C4.shell(k, [{ y: P.headC - R*.55, rx: R*1.0, rz: R*.95, z: -R*.2 }, { y: P.chin, rx: R*.85, rz: R*.8, z: -R*.25 }, { y: P.shY + H*.01, rx: H*.075, rz: H*.06, z: -H*.01 }],
    col, { arc: [.95, Math.PI*2 - .95], radial: 22, wt: v => { const q = TK.sm(P.chin, P.shY, v.y); return [[TK.BI.head, 1 - q], [TK.BI.neck, q*.5], [TK.BI.chest, q*.5]]; } });
  return k; };
// eye bandage across the nose (Kotetsu)
C4.noseBandage = (x, U, fx, fy) => { x.fillStyle = "#F1E6D2"; x.strokeStyle = "rgba(120,90,70,.7)"; x.lineWidth = U*.012; x.beginPath(); x.rect(fx(-.32), fy(-.24), fx(.32) - fx(-.32), U*.11); x.fill(); x.stroke();
  x.strokeStyle = "rgba(150,130,110,.6)"; for (let i = -2; i <= 2; i++){ x.beginPath(); x.moveTo(fx(i*.11), fy(-.24)); x.lineTo(fx(i*.11 + .03), fy(-.24) + U*.11); x.stroke(); } };
C4.cheeks = (x, U, fx, fy) => { x.fillStyle = "rgba(230,120,110,.35)"; for (const s of [-1, 1]){ x.beginPath(); x.ellipse(fx(s*.48), fy(-.38), U*.12, U*.05, 0, 0, Math.PI*2); x.fill(); } };
C4.crow = (x, U, fx, fy) => { x.strokeStyle = "rgba(110,70,55,.55)"; x.lineWidth = U*.012; for (const s of [-1, 1]) for (let i = 0; i < 2; i++){ x.beginPath(); x.moveTo(fx(s*.58), fy(-.06 - i*.06)); x.lineTo(fx(s*.7), fy(-.02 - i*.1)); x.stroke(); }
  x.beginPath(); x.moveTo(fx(-.18), fy(.36)); x.lineTo(fx(.18), fy(.36)); x.stroke(); x.beginPath(); x.moveTo(fx(-.14), fy(.43)); x.lineTo(fx(.14), fy(.43)); x.stroke(); };

/* ======================= ICHIRAKU ======================= */
defChar4("teuchi", { name: "Teuchi", group: "Ichiraku Ramen", role: "Owner-chef of Ichiraku. Naruto's favourite person with a ladle.", h: 1.7,
  palette: ["#F4F2EC", "#D9D4C8", "#8A8580", "#3E4560", "#EBC096", "#C9CDD2"],
  actions: ["idle", "cook", "serve", "talk", "wave", "bow", "walk"], jutsu: [],
  does: "Stirs the broth at Ichiraku, slides bowls across the counter, gives Naruto free refills." }, () => {
  const k = new TK.Char({ h: 1.7, heads: 6.8, sex: "m", build: .45, skin: SKIN.warm });
  const P = k.P, H = P.H, W = "#F4F2EC", W2 = "#DDD8CC", GR = "#8A8580", NV = "#3E4560";
  k.torso(C4.kimono(k, W, W2, { deep: .13, w: .045 }), { puff: 1.12, belly: .2 }); C4.vcollar(k, "#D3CDC0", { deep: .13, w: .045, pf: 1.12, belly: .2, band: .013 });
  k.arms([[0, .7, W, 1.25, { cuff: W2 }], [.68, 1, k.skin]]);
  k.legs([[0, .86, W2, 1.18, { cuff: "#C9C3B6" }], [.84, 1, NV, 1.04]]);
  C4.obi(k, NV, P.leg + H*.06, P.leg + H*.1, { puff: 1.22 });
  // white waist apron (front), tied at the back
  C4.shell(k, C4.dense([{ y: P.leg + H*.09, rx: P.hipW*1.4, rz: H*.09 }, { y: P.knee - H*.03, rx: P.hipW*1.62, rz: H*.11 }], H*.05), v => W, { arc: [-1.25, 1.25], radial: 18 });
  k.add(TK.ellip([0, P.leg + H*.08, -H*.09], H*.02, H*.016, H*.012, 8, 6), W, k.wTorso());
  for (const s of [-1, 1]) k.add(TK.tube([[s*H*.008, P.leg + H*.075, -H*.092], [s*H*.025, P.leg + H*.03, -H*.1], [s*H*.03, P.leg - H*.03, -H*.098]], t => [H*.012*(1 - t*.3), H*.003], 5, { seg: 6, side: [1, 0, 0] }), W, k.wTorso());
  k.neck(); k.hands(k.skin); k.feet("geta", NV);
  k.head({ jaw: .36, wide: 1.04, face: { eye: { w: .28, h: .14, x: .37, style: "closed", y: -.1 }, brow: { col: "#7E776E", t: .045, thick: true, y: .14 }, mouth: "smile", smile: "grin", marks: [TK.MARK.wrinkles, C4.crow] } });
  // short grey hair at the temples under the chef's cap
  k.hairCap(GR, { s: 1.05, front: .5, side: -.3, back: -.8 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.spike([s*.9, .05 - i*.12, .1 - i*.25], [s*1.0, -.35 - i*.08, .05 - i*.3], .22, .07, { bend: [s*.05, 0, 0] });
  // chef's cap: a white cloth crown tied at the back
  const cap = new THREE.SphereGeometry(1, 30, 18, 0, Math.PI*2, 0, Math.PI*.56), cp = cap.attributes.position;
  for (let i = 0; i < cp.count; i++){ const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i); cp.setXYZ(i, ...k.hp(x*1.1, .28 + y*.95 - (z > 0 ? 0 : .0), z*1.13 - .06)); }
  cap.deleteAttribute("uv"); cap.computeVertexNormals(); k.add(cap, v => ((v.y - P.headC)/P.R < .42 ? W2 : W), TK.BI.head);
  k.add(TK.loft([{ c: k.hp(0, .2, -.06), rx: 1.12*P.R, rz: 1.16*P.R }, { c: k.hp(0, .44, -.06), rx: 1.11*P.R, rz: 1.15*P.R }], 30, {}), W2, TK.BI.head);
  k.add(TK.ellip(k.hp(0, .32, -1.22), P.R*.16, P.R*.13, P.R*.1, 10, 8), W, TK.BI.head);
  for (const s of [-1, 1]) k.add(TK.tube([k.hp(s*.06, .3, -1.25), k.hp(s*.2, .0, -1.35), k.hp(s*.28, -.4, -1.3)], t => [P.R*.1*(1 - t*.3), P.R*.02], 5, { seg: 6, side: [1, 0, 0] }), W, TK.BI.head);
  k.prop("ladle", "handR", C4.ladle);
  return k.finish();
});

defChar4("ayame", { name: "Ayame", group: "Ichiraku Ramen", role: "Teuchi's daughter: bright smile, quick hands, remembers your order.", h: 1.6,
  palette: ["#F4F2EC", "#2F3E6E", "#6B3E26", "#B9C2D6", "#F6D2B0", "#E87A8A"],
  actions: ["idle", "talk", "bow", "cook", "serve", "wave", "walk"], jutsu: [],
  does: "Takes orders at the Ichiraku counter, waves customers in, helps her father with the broth." }, () => {
  const k = new TK.Char({ h: 1.6, heads: 6.5, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, W = "#F4F2EC", AP = "#2F3E6E", SK = "#B9C2D6", HC = "#6B3E26";
  // apron bib painted onto the white top
  k.torso(C4.kimono(k, W, "#E6E0D2", { deep: .09 }), { puff: 1.08, bust: .95 }); C4.vcollar(k, "#D9D2C2", { deep: .09, pf: 1.08 });
  C4.bodice(k, AP, P.leg + H*.07, P.shY - H*.065, { arc: [-.78, .78], radial: 14, pf: 1.08, scale: 1.05, bust: 1.1 });
  for (const s of [-1, 1]) k.add(TK.tube([[s*H*.045, P.shY - H*.065, H*.06], [s*H*.07, P.shY + H*.0, H*.02], [s*H*.05, P.shY + H*.012, -H*.03], [s*H*.03, P.shY - H*.06, -H*.06]], () => [H*.007, H*.003], 5, { seg: 10 }), AP, k.wTorso());
  k.arms([[0, .78, W, 1.18, { cuff: "#E6E0D2", flare: .15 }], [.76, 1, k.skin]]);
  C4.shell(k, [{ y: P.leg + H*.08, rx: P.hipW*1.12, rz: H*.068 }, { y: P.leg - H*.1, rx: P.hipW*1.38, rz: H*.088 }, { y: P.knee - H*.1, rx: P.hipW*1.5, rz: H*.1 }], SK, { radial: 30 });
  C4.shell(k, C4.dense([{ y: P.leg + H*.085, rx: P.hipW*1.17, rz: H*.074 }, { y: P.leg - H*.1, rx: P.hipW*1.43, rz: H*.094 }, { y: P.knee - H*.07, rx: P.hipW*1.55, rz: H*.106 }], H*.06), AP, { arc: [-1.3, 1.3], radial: 18 });
  C4.obi(k, AP, P.leg + H*.075, P.leg + H*.1, { puff: 1.12 });
  k.add(TK.ellip([0, P.leg + H*.088, -H*.075], H*.022, H*.016, H*.012, 8, 6), AP, k.wTorso());
  for (const s of [-1, 1]) k.add(TK.tube([[s*H*.01, P.leg + H*.085, -H*.078], [s*H*.025, P.leg + H*.04, -H*.084], [s*H*.022, P.leg - H*.02, -H*.08]], t => [H*.011, H*.003], 5, { seg: 6, side: [1, 0, 0] }), AP, k.wTorso());
  k.legs([[0, .88, k.skin, 1.0], [.86, 1, "#F2EEE6", 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("geta", "#C8323A");
  k.head({ jaw: .44, face: { eye: { iris: "#5A3424", irisLight: "#B07A50", w: .32, h: .3, x: .37, fem: true }, brow: { col: "#5A3220", t: .022 }, mouth: "smile", smile: "grin", blush: "#F29A9A" } });
  k.hairCap(HC, { s: 1.06, front: .5, side: -.3, back: -.95 });
  // bangs fringe and side locks below the scarf
  for (let i = 0; i < 7; i++){ const x = -.62 + i*.21, j = Math.sin(i*2.7)*.06;
    k.spike([x*.9, .62, .78 - Math.abs(x)*.3], [x*1.08 + .05, .12 + j - Math.abs(x)*.15, .95 - Math.abs(x)*.35], .26, .07, { bend: [0, 0, .12], taper: .8 }); }
  for (const s of [-1, 1]){ k.spike([s*.82, .35, .35], [s*.92, -.75, .45], .26, .08, { bend: [s*.1, 0, .05], taper: .7 }); k.spike([s*.88, .2, -.1], [s*.95, -.85, -.05], .3, .09, { bend: [s*.1, 0, 0], taper: .7 }); }
  for (let i = 0; i < 9; i++){ const a = Math.PI*.62 + i/8*Math.PI*.76, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.9, .1, c*.9], [s*1.0, -1.15 - .1*Math.sin(i*3.3), c*1.0 - .1], .36, .1, { bend: [s*.1, 0, c*.1], taper: .6 }); }
  // white headscarf over the crown, knotted at the back
  const sc = new THREE.SphereGeometry(1, 30, 18, 0, Math.PI*2, 0, Math.PI*.5), sp = sc.attributes.position;
  for (let i = 0; i < sp.count; i++){ const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i); const fr = Math.max(0, z); sp.setXYZ(i, ...k.hp(x*1.13, .45 - .5*Math.max(0, -z)*Math.max(0, 1 - y) + y*.72 - fr*fr*.05, z*1.15 - .05)); }
  sc.deleteAttribute("uv"); sc.computeVertexNormals(); k.add(sc, W, TK.BI.head);
  k.add(TK.loft([{ c: k.hp(0, .38, -.06), rx: 1.13*P.R, rz: 1.16*P.R }, { c: k.hp(0, .55, -.06), rx: 1.11*P.R, rz: 1.14*P.R }], 30, {}), "#E6E0D2", TK.BI.head);
  k.add(TK.ellip(k.hp(0, .2, -1.2), P.R*.17, P.R*.13, P.R*.1, 10, 8), W, TK.BI.head);
  for (const s of [-1, 1]) k.add(TK.tube([k.hp(s*.05, .18, -1.22), k.hp(s*.22, -.15, -1.3), k.hp(s*.3, -.55, -1.22)], t => [P.R*.11*(1 - t*.3), P.R*.02], 5, { seg: 6, side: [1, 0, 0] }), W, TK.BI.head);
  k.prop("ladle", "handR", C4.ladle);
  return k.finish();
});

/* ======================= THE FOURTH & KUSHINA ======================= */
defChar4("minato", { name: "Minato Namikaze", group: "Hokage", role: "The Fourth Hokage. The Yellow Flash of the Leaf.", h: 1.79,
  palette: ["#F3C642", "#F6F4EE", "#D8352A", "#5F6B3A", "#2B3550", "#F3CDA6"],
  actions: ["idle", "walk", "run", "rasengan", "handsign", "throw", "wave", "headpat"], jutsu: ["Rasengan", "Flying Thunder God", "Summoning: Gamabunta"],
  does: "Watches over the village from the Hokage Rock, teaches Rasengan, flickers between kunai marks." }, () => {
  const k = new TK.Char({ h: 1.79, heads: 7, sex: "m", build: .32, skin: SKIN.fair });
  const P = k.P, H = P.H, NV = "#2B3550", W = "#F6F4EE", RD = "#D8352A", Y = "#F3C642";
  k.vest({ under: NV });
  k.arms([[0, .92, NV, 1.12], [.9, 1, NV, 1.16]]);
  k.legs([[0, .82, NV, 1.12], [.8, 1, "#ECE8DE", 1.06]]); k.holster(-1, NV, { band: "#EDE8DC" });
  k.neck(NV); k.hands(k.skin); k.feet("sandal", NV);
  // white haori: open front, short wide sleeves, red flame tongues at the hem
  const yH = P.knee - H*.02;
  const flame = (v, n) => { if (C4.inner(v, n)) return W; const a = Math.atan2(v.x, v.z), f = Math.pow(.5 + .5*Math.cos(a*9 + .6), 2.2), g = Math.pow(.5 + .5*Math.cos(a*13 + 2), 3);
    return v.y < yH + H*(.025 + .085*f + .04*g) ? RD : W; };
  C4.shell(k, C4.dense([{ y: P.shY + H*.04, rx: H*.054, rz: H*.05, z: -H*.008 }, { y: P.shY + H*.014, rx: H*.088, rz: H*.066 }, { y: P.shY - H*.025, rx: H*.12, rz: H*.082 },
    { y: P.shY - H*.11, rx: H*.118, rz: H*.086 }, { y: P.leg + H*.1, rx: H*.112, rz: H*.084 }, { y: P.leg, rx: H*.118, rz: H*.09 }, { y: yH, rx: H*.15, rz: H*.11 }], H*.03),
    flame, { arc: [.62, Math.PI*2 - .62], radial: 44, wt: v => (v.y > P.leg ? k.wTorso()(v) : k.wRobe()(v)) });
  for (const s of [-1, 1]){ k.limb("arm", s, 0, .5, W, 1.62, { flare: .35, open: true });
    k.add(TK.tube(Array.from({ length: 20 }, (_, i) => { const a = i/19*Math.PI*2, r = H*.055; return [s*(k.armX + H*.006) + Math.cos(a)*r, TK.lerp(P.arm, P.wrist, .5), Math.sin(a)*r*1.05]; }), () => [H*.006, H*.006], 5, { seg: 30 }), RD, k.wArm(s)); }
  k.head({ jaw: .42, face: { eye: { iris: "#2F78D8", irisLight: "#9CCBFF", w: .3, h: .22, x: .36 }, brow: { col: "#C99A2A", t: .03, tilt: .02 }, mouth: "smile", smile: "smile" } });
  // hair: big swept-back spikes, long bangs framing the face to the jaw
  k.hairCap(Y, { s: 1.07, front: .5, side: -.3, back: -.8 });
  for (let i = 0; i < 12; i++){ const a = Math.PI*.45 + i/11*Math.PI*1.1, s = Math.sin(a), c = Math.cos(a), L = .85 + .25*Math.sin(i*2.3);
    k.spike([s*.82, .35, c*.82], [s*(.82 + L*.75), .2 + L*.35 + .15*Math.cos(i*1.7), c*.82 - L*.75], .36, .14, { bend: [0, .15, 0] }); }
  for (let i = 0; i < 8; i++){ const a = Math.PI*.55 + i/7*Math.PI*.9, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.55, .85, c*.55], [s*1.3, 1.3 + .12*Math.sin(i*2.9), c*.9 - .85], .36, .15, { bend: [0, .2, 0] }); }
  for (let i = 0; i < 7; i++){ const a = Math.PI*.7 + i/6*Math.PI*.6, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.8, -.1, c*.8], [s*1.15, -.6, c*1.05 - .45], .32, .12, { bend: [0, .1, -.1] }); }
  k.spike([0, 1.0, .1], [.1, 1.55, -.6], .36, .15, {}); k.spike([-.3, .95, .2], [-.6, 1.5, -.3], .3, .13, {}); k.spike([.3, .95, .2], [.65, 1.5, -.25], .3, .13, {});
  for (const b of [[-.4, .85, .6, -.78, .5, .95], [-.05, .9, .7, -.18, .55, 1.08], [.3, .88, .65, .55, .55, 1.0], [.55, .8, .5, .95, .55, .75]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .3, .11, { bend: [0, .15, .1] });
  for (const s of [-1, 1]){ k.spike([s*.62, .75, .62], [s*.92, -.95, .55], .3, .09, { bend: [s*.3, 0, .2], mid2: [s*.98, -.15, .72], taper: .6 });
    k.spike([s*.8, .55, .4], [s*1.02, -.6, .3], .26, .09, { bend: [s*.2, 0, .1], taper: .6 }); }
  k.headband({ y: .4, cloth: "#1E2230", tailLen: 1.5, r: 1.08 });
  C4.backText(k, "四代目火影", "#C8261E", P.leg + H*.04, H*.2, -H*.091, { bend: 6 });
  for (const b of [[-.5, .95, .55, -.62, .05, 1.0], [.45, .95, .55, .58, .1, 1.0], [-.15, 1.0, .5, -.25, .35, 1.12]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .28, .09, { bend: [0, .2, .25], taper: .8 });
  return k.finish();
});

defChar4("kushina", { name: "Kushina Uzumaki", group: "Hokage", role: "The Red-Hot Habanero. Naruto's mother, fierce and warm.", h: 1.65,
  palette: ["#C42E2E", "#5F8F48", "#F2EEE4", "#3E6A34", "#F6D2B0", "#E8D9A0"],
  actions: ["idle", "walk", "talk", "cook", "wave", "headpat", "shout"], jutsu: ["Adamantine Sealing Chains"],
  does: "Cooks for her family, scolds anyone who calls her hair a tomato, guards the Nine-Tails seal." }, () => {
  const k = new TK.Char({ h: 1.65, heads: 6.9, sex: "f", build: .12, skin: SKIN.light });
  const P = k.P, H = P.H, GN = "#5F8F48", GD = "#4A7438", W = "#F2EEE4", RD = "#C42E2E";
  // sleeveless green apron dress over a cream long-sleeved blouse
  k.torso(W, { puff: 1.08, bust: .95 }); k.collar(W, { h: .03, r: .95, flare: 1.08 });
  C4.bodice(k, GN, P.leg + H*.08, P.shY - H*.045, { pf: 1.08, scale: 1.05, bust: 1.6, rows: 12 });
  k.arms([[0, .95, W, 1.12, { cuff: W }], [.93, 1, k.skin]]);
  for (const s of [-1, 1]) k.add(TK.tube([[s*H*.05, P.shY - H*.075, H*.062], [s*H*.062, P.shY - H*.022, H*.035], [s*H*.06, P.shY - H*.015, -H*.035], [s*H*.05, P.shY - H*.075, -H*.06]], () => [H*.013, H*.004], 5, { seg: 10 }), GN, k.wTorso());
  C4.shell(k, [{ y: P.leg + H*.09, rx: H*.074*1.14, rz: H*.054*1.14 + H*.004, z: H*.004 }, { y: P.leg, rx: P.hipW*1.2, rz: H*.082 }, { y: P.knee, rx: P.hipW*1.45, rz: H*.1 }, { y: H*.17, rx: P.hipW*1.6, rz: H*.11 }],
    (v, n) => (C4.inner(v, n) ? GD : (v.y < H*.185 ? GD : GN)), { radial: 34 });
  C4.obi(k, GD, P.leg + H*.095, P.leg + H*.11, { puff: 1.06 });
  k.legs([[0, .9, W, 1.0], [.88, 1, "#3A3A44", 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#3A3A44");
  k.head({ jaw: .44, face: { eye: { iris: "#6A6CB2", irisLight: "#B8B8F0", w: .33, h: .3, x: .37, fem: true }, brow: { col: "#A82424", t: .022 }, mouth: "smile", smile: "grin" } });
  k.hairCap(RD, { s: 1.07, front: .6, side: -.25, back: -1.0 });
  // the curtain: very long, straight, down past the hips
  C4.longHair(k, RD, { n: 16, yTip: P.leg - H*.08, back: H*.085, wide: H*.095, w: .46, t: .13, arc: 1.95, jag: .3, vshape: .6 });
  // centre-parted bangs + long locks framing the face, down to the chest
  for (const s of [-1, 1]){ for (let i = 0; i < 3; i++){ const x = s*(.12 + i*.2);
      k.spike([x*.9, .92, .55 - i*.05], [s*(.25 + i*.22), .15 - i*.05, .92 - i*.12], .3, .08, { bend: [s*.08, .05, .12], taper: .8 }); }
    C4.lock(k, [[s*.62, .75, .62], [s*.93, .1, .68], [s*1.0, -.7, .55], [s*1.05, -1.7, .62], [s*1.1, -2.7, .72]], .3, .09, RD, { side: [0, 0, 1], taper: .55 });
    C4.lock(k, [[s*.8, .55, .35], [s*1.04, -.1, .3], [s*1.12, -.9, .15], [s*1.15, -1.8, .25], [s*1.2, -2.4, .3]], .3, .1, RD, { side: [0, 0, 1], taper: .55 }); }
  // hair clip on her left side
  k.add(TK.xf(TK.rbox(P.R*.1, P.R*.34, P.R*.06, P.R*.025, 2), k.hp(.96, .22, .42), [0, .95, -.25]), "#E8D9A0", TK.BI.head);
  k.prop("ladle", "handR", C4.ladle);
  return k.finish();
});

/* ======================= ITACHI ======================= */
const AKA = { blk: "#1D1B24", red: "#C42028", wht: "#F2EEE8", lin: "#9E1A22" };
defChar4("itachi", { name: "Itachi Uchiha", group: "Akatsuki", role: "Sasuke's brother. Quiet, tired eyes; the cloak says the rest.", h: 1.75,
  palette: [AKA.blk, AKA.red, AKA.wht, "#1E1C26", "#F6D2B0", "#5A4A78"],
  actions: ["idle", "walk", "sharingan", "fireball", "handsign", "clones"], jutsu: ["Sharingan", "Fire Style: Fireball", "Tsukuyomi", "Crow Clone"],
  does: "Watches from the rooftops at dusk, gone in a scatter of crows before anyone turns around." }, () => {
  const k = new TK.Char({ h: 1.75, heads: 7, sex: "m", build: .2, skin: SKIN.light });
  const P = k.P, H = P.H, NV = "#2A2A38";
  k.torso(NV, { puff: 1.05 });
  k.legs([[0, .9, NV, 1.12], [.88, 1, NV, 1.04]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#2A2830");
  // the Akatsuki cloak: high collar, wide body to the shins, red clouds with white outlines
  const CR = C4.dense([{ y: P.shY + H*.025, rx: H*.07, rz: H*.064 }, { y: P.shY + H*.004, rx: H*.1, rz: H*.074 },
    { y: P.shY - H*.025, rx: H*.112, rz: H*.082 }, { y: P.shY - H*.12, rx: H*.112, rz: H*.084 }, { y: P.leg + H*.1, rx: H*.11, rz: H*.084 }, { y: P.leg, rx: H*.12, rz: H*.09 }, { y: H*.17, rx: H*.155, rz: H*.115 }], H*.04);
  const cwt = v => (v.y > P.leg ? k.wTorso()(v) : k.wRobe()(v));
  C4.shell(k, CR, AKA.blk, { radial: 40, wt: cwt });
  C4.shell(k, [{ y: P.shY + H*.0, rx: H*.075, rz: H*.068, z: -H*.002 }, { y: P.shY + H*.04, rx: H*.07, rz: H*.064, z: -H*.004 }, { y: P.shY + H*.068, rx: H*.074, rz: H*.068, z: -H*.006 }],
    (v, n) => (C4.inner(v, n) ? AKA.lin : AKA.blk), { arc: [.42, Math.PI*2 - .42], radial: 30, wt: v => { const q = TK.sm(P.shY, P.shY + H*.06, v.y); return [[TK.BI.chest, 1 - q*.6], [TK.BI.neck, q*.6]]; } });
  const surf = C4.ringSurf(CR), rAt = (a, y) => { const r = C4.ringAt(CR, y); return Math.hypot(r.rx*Math.cos(a), r.rz*Math.sin(a)); };
  for (const c of [[.3, P.shY - H*.12, .055], [-.55, P.leg - H*.02, .06], [.45, P.knee - H*.05, .055], [Math.PI, P.shY - H*.15, .065], [Math.PI - 1.0, P.knee + H*.0, .06],
    [Math.PI + .9, P.leg - H*.05, .06], [1.75, P.leg + H*.04, .05], [-1.75, P.knee - H*.07, .055], [Math.PI*.5 + .5, P.shY - H*.2, .045], [Math.PI + .25, H*.24, .05]])
    C4.cloudDecal(k, surf, c[0], c[1], H*c[2], rAt(c[0], c[1]), cwt);
  // closure line down the front
  k.add(TK.tube([[0, P.shY + H*.02, H*.064], [0, P.shY, H*.074], [0, P.leg, H*.091], [0, H*.17, H*.117]], () => [H*.0025, H*.002], 4, { seg: 24 }), "#0E0D12", cwt);
  for (const s of [-1, 1]){ k.limb("arm", s, 0, .86, AKA.blk, 1.5, { flare: .45, n: 2 });
    const b = k.bulk, prof = t => (t < .5 ? TK.lerp(.034, .025, t/.5) + Math.sin(t/.5*Math.PI)*.002 : TK.lerp(.027, .018, (t - .5)/.5) + Math.sin((t - .5)/.5*Math.PI)*.004)*H*(1 + b*.35)*1.5*(1 + .45*Math.pow(t/.86, 2));
    const asurf = (th, y, off) => { const t = (P.arm - y)/(P.arm - P.wrist), r = prof(t), cx = s*(k.armX + H*.012*t); return [cx + s*Math.sin(th)*(r*.92 + off), y, Math.cos(th)*(r + off)]; };
    const yc = TK.lerp(P.arm, P.wrist, .5); C4.cloudDecal(k, asurf, Math.PI*.5, yc, H*.032, prof(.5)*.95, k.wArm(s), { mirror: s < 0 }); }
  k.head({ jaw: .44, face: { eye: { iris: "#C41E24", irisLight: "#FF6A5A", irisDark: "#5A0A0E", w: .3, h: .2, x: .36, style: "sharingan" }, brow: { col: "#1E1C26", t: .026, tilt: .03 }, mouth: "flat", marks: [TK.MARK.lineUnderEyes] } });
  const HC = "#1E1C26";
  k.hairCap(HC, { s: 1.07, front: .6, side: -.4, back: -1.0 });
  // centre-parted fringe and the long locks framing the face
  for (const s of [-1, 1]){
    C4.lock(k, [[s*.12, 1.0, .55], [s*.35, .7, .9], [s*.62, .1, .92], [s*.75, -.5, .78], [s*.82, -.95, .72]], .26, .07, HC, { side: [0, 0, 1], taper: .7, headOnly: true });
    C4.lock(k, [[s*.3, .95, .5], [s*.62, .55, .8], [s*.88, -.05, .6], [s*.95, -.7, .5]], .26, .08, HC, { side: [0, 0, 1], taper: .7, headOnly: true });
    k.spike([s*.5, .85, .55], [s*.32, .3, .98], .22, .07, { bend: [0, .1, .1], taper: .8 }); }
  for (let i = 0; i < 9; i++){ const a = Math.PI*.6 + i/8*Math.PI*.8, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.8, .45, c*.8], [s*.82, -.55, c*1.0 - .05], .36, .1, { bend: [s*.15, 0, c*.15], taper: .6 }); }
  // low ponytail at the nape
  k.add(TK.ellip(k.hp(0, -.55, -.98), P.R*.14, P.R*.12, P.R*.1, 10, 8), "#C9C2B8", TK.BI.head);
  C4.lock(k, [[0, -.55, -1.0], [0, -1.2, -1.15], [0, -2.2, -1.15], [0, -3.6, -1.08]], .26, .14, HC, { taper: .8, side: [1, 0, 0] });
  k.headband({ y: .36, cloth: "#1E1E2A", tailLen: 1.2, r: 1.09, slash: true });
  return k.finish();
});

/* ======================= THE SAND SIBLINGS ======================= */
// a Sand-village forehead plate (hourglass mark) for gear built without k.headband's leaf
C4.sunaPlate = (k, o = {}) => { const P = k.P, R = P.R, y = o.y ?? .42, rr = o.r || 1.06, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.pitch ?? -.18, 0, o.tilt || 0));
  const place = geo => { geo.applyMatrix4(m); geo.translate(0, P.headC + y*R, (o.z || 0)*R); return geo; };
  const pl = TK.bendZ(TK.rbox(R*.92, R*.36, R*.06, R*.025, 3), 1/(R*2.2)); TK.xf(pl, [0, 0, rr*R*1.08]);
  k.add(place(pl), o.steel || "#B9C2CC", TK.BI.head);
  const z = rr*R*1.08 + R*.034, h = R*.11, w = R*.13, line = pts => k.add(place(TK.tube(pts.map(p => [p[0], p[1], z - Math.pow(p[0]/(R*.46), 2)*R*.2]), () => [R*.014, R*.014], 5, { seg: 14 })), "#5E6A78", TK.BI.head);
  line([[-w, h], [w, h], [-w*.15, 0], [-w, -h], [w, -h], [w*.15, 0], [-w, h]]);
  for (const s of [-1, 1]) k.add(place(TK.ellip([s*w*1.6, 0, z], R*.025, R*.025, R*.015, 6, 5)), "#5E6A78", TK.BI.head);
  return k; };

defChar4("gaara", { name: "Gaara", group: "Sand Siblings", role: "Kazekage of the Sand. Love written on his brow, sand at his back.", h: 1.66,
  palette: ["#B62E26", "#7A2A2E", "#8E8A80", "#D9B98A", "#F6D2B0", "#2E2A2C"],
  actions: ["idle", "walk", "sand", "handsign", "meditate", "pose"], jutsu: ["Sand Coffin", "Sand Shield", "Sand Burial"],
  does: "Visits Konoha as Kazekage, stands very still while sand drifts around his feet." }, () => {
  const k = new TK.Char({ h: 1.66, heads: 6.6, sex: "m", build: .2, skin: SKIN.light });
  const P = k.P, H = P.H, MR = "#7A2A2E", MD = "#5E1E24", GV = "#8E8A80", ST = "#6B4A34", PN = "#2E2A2C";
  k.torso(MR, { puff: 1.1 });
  k.arms([[0, .94, MR, 1.16, { cuff: MD }], [.92, 1, k.skin]]);
  k.legs([[0, .82, PN, 1.12], [.8, 1, PN, 1.04]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#3A3230");
  // long coat skirt, open at the front
  C4.shell(k, [{ y: P.leg + H*.1, rx: H*.1, rz: H*.074 }, { y: P.leg, rx: H*.112, rz: H*.084 }, { y: H*.16, rx: H*.14, rz: H*.106 }],
    (v, n) => (C4.inner(v, n) ? MD : (v.y < H*.175 ? MD : MR)), { arc: [.32, Math.PI*2 - .32], radial: 34 });
  // grey vest over the coat, high collar, sash belt and the gourd strap
  C4.bodice(k, GV, P.leg + H*.06, P.shY + H*.0, { pf: 1.1, scale: 1.07, rows: 10 });
  k.collar(MR, { h: .045, r: 1.08, flare: 1.08 });
  C4.obi(k, "#4A3A34", P.leg + H*.07, P.leg + H*.1, { puff: 1.28 });
  { const pts = []; for (let i = 0; i <= 16; i++){ const t = i/16, x = TK.lerp(-H*.085, H*.08, t), y = TK.lerp(P.shY + H*.005, P.leg + H*.09, t); pts.push([x, y, C4.tz(k, x, y, 1.18) + H*.004]); }
    k.add(TK.tube(pts, () => [H*.014, H*.004], 6, { seg: 30, side: [1, 1, 0] }), ST, k.wTorso());
    const bk = []; for (let i = 0; i <= 12; i++){ const t = i/12, x = TK.lerp(-H*.085, H*.08, t), y = TK.lerp(P.shY + H*.005, P.leg + H*.09, t); bk.push([x, y, -C4.tz(k, x, y, 1.18) + H*.008 - H*.006]); }
    k.add(TK.tube(bk, () => [H*.014, H*.004], 6, { seg: 24, side: [1, 1, 0] }), ST, k.wTorso()); }
  k.head({ jaw: .44, face: { eye: { iris: "#7FCBA8", irisLight: "#D6F5E4", irisDark: "#2E6A50", w: .3, h: .24, x: .36, style: "rings", rings: true, iw: .26 }, brow: { none: true }, mouth: "flat", marks: [TK.MARK.ai] } });
  const HC = "#B62E26";
  k.hairCap(HC, { s: 1.06, front: .8, side: -.2, back: -.85 });
  for (let i = 0; i < 13; i++){ const a = Math.PI*.3 + i/12*Math.PI*1.4, s = Math.sin(a), c = Math.cos(a), L = .45 + .15*Math.sin(i*2.7);
    k.spike([s*.85, .4, c*.85], [s*(.85 + L), .45 + L*.25 + .1*Math.cos(i*1.3), c*(.85 + L*.7) - .1], .34, .14, { bend: [0, .12, 0] }); }
  for (let i = 0; i < 8; i++){ const a = Math.PI*.2 + i/7*Math.PI*1.6, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.5, .9, c*.5 - .1], [s*1.05, 1.25 + .1*Math.sin(i*2.1), c*.95 - .25], .34, .14, { bend: [0, .12, 0] }); }
  for (let i = 0; i < 6; i++){ const a = Math.PI*.7 + i/5*Math.PI*.6, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.8, -.05, c*.85], [s*1.0, -.55, c*1.05 - .1], .3, .12, { bend: [0, .1, -.05] }); }
  // short fringe that leaves the 愛 clear on his left brow
  for (const b of [[-.72, .7, .5, -.86, .05, .8], [-.5, .82, .6, -.62, .18, .98], [-.28, .88, .68, -.36, .3, 1.06], [-.06, .9, .7, -.06, .4, 1.1], [.14, .92, .68, .1, .62, 1.08], [.55, .84, .55, .72, .58, .9], [.75, .7, .45, .9, .3, .75]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .26, .1, { bend: [0, .1, .12] });
  for (const s of [-1, 1]) k.spike([s*.86, .25, .3], [s*.98, -.35, .42], .2, .08, { bend: [s*.06, 0, .05] });
  // the gourd: lathe of two bulbs + neck + cork, strapped at the waist, always on his back
  k.prop("gourd", "chest", g => { const pr = [[0, 0], [.09, .01], [.155, .07], [.175, .15], [.16, .24], [.11, .31], [.085, .35], [.11, .4], [.125, .46], [.11, .52], [.07, .56], [.05, .6], [.052, .64], [0, .645]].map(q => new THREE.Vector2(q[0], q[1]));
    const lg = new THREE.LatheGeometry(pr, 22); lg.deleteAttribute("uv");
    g.add(TK.mesh([[TK.weld(lg), (c) => (c.y > .63 ? "#8A6440" : "#D9B98A")], [TK.xf(new THREE.TorusGeometry(.092, .014, 6, 20), [0, .35, 0], [Math.PI/2, 0, 0]), ST],
      [TK.xf(new THREE.CylinderGeometry(.036, .04, .06, 10), [0, .66, 0]), "#8A6440"], [TK.xf(TK.ellip([0, 0, 0], .1, .02, .01, 10, 6), [-.05, .62, .06], [0, 0, .3]), "#E8DCC8"]]));
    g.position.set(.03, P.leg - H*.05 - k.pos.chest[1], -H*.075 - .17); g.rotation.set(-.12, 0, -.22); g.userData.always = true; });
  return k.finish();
});

defChar4("temari", { name: "Temari", group: "Sand Siblings", role: "Wind-style kunoichi of the Sand with a fan taller than her temper is short.", h: 1.6,
  palette: ["#E8C04A", "#2B2838", "#C8323A", "#6B4A36", "#EBC096", "#3E8C7C"],
  actions: ["idle", "walk", "fan", "handsign", "throw", "talk"], jutsu: ["Wind Scythe", "Summoning: Kamatari", "Great Wind Blade"],
  does: "Escorts Sand envoys through Konoha, argues with Shikamaru, swats training dummies with a gust." }, () => {
  const k = new TK.Char({ h: 1.6, heads: 6.4, sex: "f", build: .15, skin: SKIN.warm });
  const P = k.P, H = P.H, DK = "#2B2838", DL = "#3E3A50", RD = "#C8323A", Y = "#E8C04A";
  k.torso(C4.kimono(k, DK, "#4A4558", { deep: .1 }), { puff: 1.08, bust: .85 }); C4.vcollar(k, DL, { deep: .1, pf: 1.08, band: .01 });
  k.arms([[0, .95, DK, 1.14, { cuff: DL }], [.93, 1, k.skin]]);
  C4.shell(k, [{ y: P.leg + H*.09, rx: H*.074*1.12, rz: H*.06, z: H*.004 }, { y: P.leg, rx: P.hipW*1.22, rz: H*.084 }, { y: P.knee, rx: P.hipW*1.42, rz: H*.1 }, { y: H*.2, rx: P.hipW*1.55, rz: H*.11 }],
    (v, n) => (C4.inner(v, n) ? DL : v.y < H*.215 ? DL : DK), { arc: [.22, Math.PI*2 - .1], radial: 34 });
  C4.obi(k, RD, P.leg + H*.06, P.leg + H*.13, { puff: 1.14 });
  k.add(TK.ellip([H*.03, P.leg + H*.095, -H*.075], H*.03, H*.022, H*.014, 10, 8), RD, k.wTorso());
  k.legs([[0, .7, "#3A3448", 1.0], [.68, 1, DK, 1.08]]);
  k.neck(); k.hands(k.skin); k.feet("boot", DK);
  k.head({ jaw: .45, face: { eye: { iris: "#2E8A7A", irisLight: "#8ED8C4", w: .32, h: .26, x: .37, fem: true }, brow: { col: "#B88A2A", t: .024, tilt: .02 }, mouth: "smirk", smile: "grin" } });
  k.hairCap(Y, { s: 1.07, front: .55, side: -.15, back: -.55 });
  for (let i = 0; i < 6; i++){ const x = -.55 + i*.22; k.spike([x*.9, .85, .6 - Math.abs(x)*.25], [x*1.15, .3 + Math.sin(i*2.3)*.06, .95 - Math.abs(x)*.3], .28, .08, { bend: [0, .1, .12], taper: .8 }); }
  for (const s of [-1, 1]) k.spike([s*.82, .4, .3], [s*.95, -.35, .5], .24, .08, { bend: [s*.08, 0, .05] });
  // the four short spiky ponytails
  for (const t of [[.68, .55, -.55, .4], [.78, -.1, -.5, -.2]]) for (const s of [-1, 1]){
    const b = [s*t[0], t[1], t[2]]; k.add(TK.ellip(k.hp(...b), P.R*.12, P.R*.12, P.R*.12, 8, 6), "#7A2A30", TK.BI.head);
    for (let i = 0; i < 5; i++){ const a = i/5*Math.PI*2 + s, L = .55 + .1*Math.sin(i*3.1);
      k.spike(b, [b[0] + s*(.5 + Math.cos(a)*.18)*L*1.4, b[1] + t[3]*L - .15 + Math.sin(a)*.3*L, b[2] - .3*L + Math.cos(a)*.15], .3, .14, { bend: [0, -.05, 0], taper: .9 }); } }
  k.headband({ y: .45, plate: false, cloth: "#2A2A36", tailLen: .8, r: 1.08, pitch: -.3 }); C4.sunaPlate(k, { y: .45, r: 1.08, pitch: -.3 });
  // the giant folded iron fan, slung diagonally on her back
  k.prop("fan", "chest", g => { const parts = [[TK.rbox(.17, 1.25, .085, .04, 2), c => (Math.abs(c.y - .25) < .03 || Math.abs(c.y + .3) < .03 ? "#3A2A20" : c.y > .55 ? "#8A6448" : "#6B4A36")]];
    for (const yy of [-.3, .25]) parts.push([TK.xf(TK.rbox(.19, .05, .1, .015, 1), [0, yy, 0]), "#3A2A20"]);
    parts.push([TK.xf(new THREE.TorusGeometry(.03, .008, 5, 12), [0, -.64, 0]), "#9AA4B0"]);
    g.add(TK.mesh(parts)); g.position.set(0, P.leg + H*.1 - k.pos.chest[1], -H*.085 - .06); g.rotation.set(-.08, 0, .32); g.userData.always = true; });
  return k.finish();
});

defChar4("kankuro", { name: "Kankuro", group: "Sand Siblings", role: "Puppet master of the Sand. Cat-ear hood, war paint, bad jokes.", h: 1.78,
  palette: ["#26242C", "#7A3FA0", "#E6DCC6", "#8A6440", "#F3CDA6", "#B9C2CC"],
  actions: ["idle", "walk", "handsign", "throw", "mind", "pose"], jutsu: ["Puppet Technique: Crow", "Black Secret Technique"],
  does: "Tinkers with his puppets in the inn courtyard and swears they blinked at him." }, () => {
  const k = new TK.Char({ h: 1.78, heads: 6.9, sex: "m", build: .45, skin: SKIN.fair });
  const P = k.P, H = P.H, BK = "#26242C", BD = "#34313C", TN = "#B9A27A";
  k.torso(BK, { puff: 1.12 });
  k.arms([[0, .95, BK, 1.15, { cuff: BD }], [.93, 1, k.skin]]);
  k.legs([[0, .84, BK, 1.14], [.82, 1, BK, 1.06]]); k.holster(1, BK, { band: "#4A4652" });
  C4.obi(k, "#4A4652", P.leg + H*.04, P.leg + H*.07, { puff: 1.22 });
  k.pouch(TN, [-H*.04, P.leg + H*.04, -H*.08]); k.pouch(TN, [H*.06, P.leg + H*.04, -H*.074]);
  k.collar(BD, { h: .035, r: 1.02 });
  k.neck(); k.hands(k.skin, { glove: BK, fingerCol: k.skin }); k.feet("sandal", BK);
  k.head({ jaw: .4, wide: 1.03, face: { eye: { iris: "#3A2A24", irisLight: "#8A6A50", w: .29, h: .22, x: .37 }, brow: { col: "#2A2226", t: .03, tilt: .03 }, mouth: "smirk", smile: "grin", marks: [TK.MARK.paint("#7A3FA0", "kankuro")] } });
  // black hood with cat ears and a Sand plate
  C4.hood(k, BK, { s: 1.13, ox: .8, oy0: -1.3, oy1: .62 });
  for (const s of [-1, 1]){ const c = new THREE.ConeGeometry(P.R*.24, P.R*.55, 4, 1); c.deleteAttribute("uv"); k.add(TK.xf(c, k.hp(s*.55, 1.15, -.1), [0, Math.PI/4, s*-.35]), BK, TK.BI.head);
    k.add(TK.xf(new THREE.ConeGeometry(P.R*.12, P.R*.3, 4, 1), k.hp(s*.56, 1.1, .02), [0, Math.PI/4, s*-.35]), "#4A4652", TK.BI.head); }
  C4.sunaPlate(k, { y: .42, r: 1.15, pitch: -.12 });
  // Crow, wrapped in bandages and strapped to his back
  k.prop("puppet", "chest", g => { const band = c => (Math.floor((c.y + c.x*.4)*24) % 2 ? "#E6DCC6" : "#CFC3A8");
    const body = TK.loft([{ c: [0, -.42, 0], rx: .08, rz: .06 }, { c: [0, -.2, 0], rx: .15, rz: .1 }, { c: [0, .15, 0], rx: .17, rz: .11 }, { c: [0, .38, 0], rx: .12, rz: .09 }, { c: [0, .5, 0], rx: .06, rz: .05 }], 16, { top: .03, bot: .05, dense: .04 });
    g.add(TK.mesh([[body, band], [TK.ellip([0, .62, 0], .1, .11, .1, 12, 10), band], [TK.xf(new THREE.TorusGeometry(.168, .014, 5, 20), [0, .05, 0], [Math.PI/2, 0, 0]), "#3A3230"],
      [TK.xf(new THREE.TorusGeometry(.13, .014, 5, 20), [0, .36, 0], [Math.PI/2, 0, 0]), "#3A3230"]]));
    g.position.set(0, P.shY - H*.1 - k.pos.chest[1], -H*.075 - .13); g.rotation.set(-.1, 0, -.1); g.userData.always = true; });
  for (const s of [-1, 1]) k.add(TK.tube([[s*H*.06, P.shY + H*.01, -H*.02], [s*H*.07, P.shY - H*.02, H*.06], [s*H*.05, P.shY - H*.13, H*.075], [s*H*.03, P.leg + H*.12, H*.07]], () => [H*.008, H*.003], 5, { seg: 14 }), "#3A3230", k.wTorso());
  return k.finish();
});

/* ======================= THE HYUGA ======================= */
defChar4("hiashi", { name: "Hiashi Hyuga", group: "Hyuga Clan", role: "Head of the Hyuga. Stern, formal, quietly proud of his daughters.", h: 1.78,
  palette: ["#E9E1CC", "#5E4E40", "#3B2A22", "#BFB49A", "#F6D2B0", "#C9C2DE"],
  actions: ["idle", "walk", "gentle", "byakugan", "meditate", "bow"], jutsu: ["Byakugan", "Gentle Fist", "Eight Trigrams Palm Rotation"],
  does: "Walks the Hyuga compound at dawn, spars with Hinata and Hanabi in the courtyard." }, () => {
  const k = new TK.Char({ h: 1.78, heads: 7.2, sex: "m", build: .35, skin: SKIN.light });
  const P = k.P, H = P.H, CR = "#E9E1CC", HK = "#BFB49A", HO = "#5E4E40", HD = "#4A3D32";
  k.torso(C4.kimono(k, CR, "#F4F0E6", { deep: .12 }), { puff: 1.1 }); C4.vcollar(k, "#D2C8B0", { deep: .12, pf: 1.1 });
  k.arms([[0, .9, CR, 1.3, { flare: .3 }], [.88, 1, k.skin]]);
  C4.shell(k, [{ y: P.leg + H*.09, rx: H*.098, rz: H*.07 }, { y: P.leg, rx: P.hipW*1.3, rz: H*.088 }, { y: P.knee, rx: P.hipW*1.6, rz: H*.11 }, { y: H*.06, rx: P.hipW*1.8, rz: H*.12 }],
    (v, n) => (C4.inner(v, n) ? "#A89C82" : HK), { radial: 34 });
  C4.obi(k, HD, P.leg + H*.06, P.leg + H*.11, { puff: 1.2 });
  // dark haori: open front, wide sleeves, family crest-like white tie cords
  C4.shell(k, C4.dense([{ y: P.shY + H*.03, rx: H*.06, rz: H*.054, z: -H*.008 }, { y: P.shY + H*.012, rx: H*.09, rz: H*.066 }, { y: P.shY - H*.025, rx: H*.118, rz: H*.08 },
    { y: P.shY - H*.11, rx: H*.115, rz: H*.084 }, { y: P.leg + H*.1, rx: H*.112, rz: H*.086 }, { y: P.leg, rx: H*.122, rz: H*.093 }, { y: P.knee - H*.02, rx: H*.15, rz: H*.112 }], H*.06),
    (v, n) => (C4.inner(v, n) ? "#7A6A58" : HO), { arc: [.6, Math.PI*2 - .6], radial: 36, wt: v => (v.y > P.leg ? k.wTorso()(v) : k.wRobe()(v)) });
  for (const s of [-1, 1]){ k.limb("arm", s, 0, .72, HO, 1.7, { flare: .6, open: true });
    k.add(TK.tube([[s*H*.075, P.shY - H*.13, H*.074], [s*H*.05, P.shY - H*.15, H*.08], [s*H*.03, P.shY - H*.16, H*.082]], () => [H*.003, H*.003], 5, { seg: 8 }), "#F2EEE6", k.wTorso()); }
  k.legs([[0, .9, "#E8E4DA", 1.0], [.88, 1, "#F2EEE6", 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("geta", "#F2EEE6");
  k.head({ jaw: .38, face: { eye: { iris: "#C9C2DE", w: .3, h: .19, x: .36, style: "pale", veins: true }, brow: { col: "#2E2018", t: .034, tilt: .06 }, mouth: "flat", marks: [C4.crow] } });
  const HC = "#3B2A22"; k.hairCap(HC, { s: 1.06, front: .7, side: -.3, back: -1.0 });
  C4.longHair(k, HC, { n: 14, yTip: P.shY - H*.2, back: H*.08, wide: H*.075, w: .44, t: .12, arc: 1.75, jag: .2, vshape: .3 });
  for (const s of [-1, 1]){ C4.lock(k, [[s*.15, .98, .55], [s*.45, .65, .88], [s*.78, .05, .78], [s*.92, -.8, .58], [s*1.0, -1.7, .5]], .3, .08, HC, { side: [0, 0, 1], taper: .6 });
    k.spike([s*.3, .95, .55], [s*.55, .2, 1.0], .26, .07, { bend: [s*.1, .1, .1], taper: .8 }); }
  return k.finish();
});

defChar4("hanabi", { name: "Hanabi Hyuga", group: "Hyuga Clan", role: "Hinata's little sister. Serious, talented, secretly loves sweets.", h: 1.4,
  palette: ["#ECE6F2", "#6A5A9A", "#3A2A24", "#3A3448", "#F6D2B0", "#C9C2DE"],
  actions: ["idle", "walk", "run", "byakugan", "gentle", "bow"], jutsu: ["Byakugan", "Gentle Fist"],
  does: "Trains with her father before school, then buys dango when no one is looking." }, () => {
  const k = new TK.Char({ h: 1.4, heads: 5.7, sex: "f", build: 0, skin: SKIN.light, legs: .46 });
  const P = k.P, H = P.H, LW = "#ECE6F2", PU = "#6A5A9A", SH = "#3A3448";
  k.torso(C4.kimono(k, LW, "#F8F6FA", { deep: .1 }), { puff: 1.1, bust: .5 }); C4.vcollar(k, "#B8AEDA", { deep: .1, pf: 1.1 });
  k.arms([[0, .9, LW, 1.22, { cuff: "#B8AEDA", flare: .25 }], [.88, 1, k.skin]]);
  C4.shell(k, [{ y: P.leg + H*.09, rx: H*.088, rz: H*.066 }, { y: P.leg - H*.04, rx: P.hipW*1.55, rz: H*.1 }], (v, n) => (C4.inner(v, n) ? "#D6CFE4" : LW), { radial: 30 });
  C4.obi(k, PU, P.leg + H*.07, P.leg + H*.12, { puff: 1.16 });
  k.legs([[0, .3, SH, 1.16], [.28, .86, k.skin], [.84, 1, SH, 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", SH);
  k.head({ jaw: .42, face: { eye: { iris: "#CFC8E4", w: .34, h: .3, x: .37, style: "pale", fem: true, veins: true }, brow: { col: "#3A2A24", t: .022 }, mouth: "small", smile: "smile" } });
  const HC = "#3A2A24"; k.hairCap(HC, { s: 1.07, front: .55, side: -.2, back: -1.0 });
  C4.longHair(k, HC, { n: 14, yTip: P.leg + H*.1, back: H*.085, wide: H*.085, w: .46, t: .12, arc: 1.8, jag: .15, vshape: .2 });
  for (let i = 0; i < 7; i++){ const x = -.6 + i*.2; k.spike([x*.9, .85, .62 - Math.abs(x)*.25], [x*1.05, .22, 1.0 - Math.abs(x)*.35], .26, .07, { bend: [0, .08, .12], taper: .5, endW: .5 }); }
  for (const s of [-1, 1]) C4.lock(k, [[s*.68, .6, .6], [s*.92, .0, .66], [s*.98, -.9, .55], [s*1.0, -1.5, .5]], .3, .08, HC, { side: [0, 0, 1], taper: .5 });
  return k.finish();
});

/* ======================= GATE GUARDS ======================= */
defChar4("izumo", { name: "Izumo Kamizuki", group: "Gate Guards", role: "Konoha gate guard. The one with the bandana and the hair over his eye.", h: 1.78,
  palette: ["#5F6B3A", "#2B3550", "#3A2A24", "#B9C2CC", "#F3CDA6", "#E8E2D4"],
  actions: ["idle", "talk", "sit", "walk", "wave", "throw"], jutsu: ["Water Style: Starch Syrup Capture Field"],
  does: "Signs visitors in at the great gate, naps at the desk, swaps gossip with Kotetsu." }, () => {
  const k = new TK.Char({ h: 1.78, heads: 7, sex: "m", build: .35, skin: SKIN.fair });
  const P = k.P, H = P.H, NV = "#2B3550";
  k.vest({ under: NV });
  k.arms([[0, .9, NV, 1.12], [.88, 1, "#E8E2D4", 1.14]]);
  k.legs([[0, .84, NV, 1.1], [.82, 1, "#E9E6E0", 1.05]]); k.holster(1, NV, { band: "#EDE8DC" });
  k.neck(NV); k.hands(k.skin, { glove: "#2A2630", fingerCol: k.skin }); k.feet("sandal", NV);
  k.collar(NV, { h: .03, r: .96 });
  k.head({ jaw: .42, face: { eye: { iris: "#3A2A24", irisLight: "#7A5A48", w: .29, h: .2, x: .36, hide: -1 }, brow: { col: "#2A1E1A", t: .03, tilt: .02 }, mouth: "flat", smile: "grin" } });
  const HC = "#3A2A24";
  k.hairCap(HC, { s: 1.05, front: .45, side: -.35, back: -.9 });
  // bandana-style forehead protector covering the crown, knotted at the back
  const sc = new THREE.SphereGeometry(1, 30, 18, 0, Math.PI*2, 0, Math.PI*.5), sp = sc.attributes.position;
  for (let i = 0; i < sp.count; i++){ const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i); sp.setXYZ(i, ...k.hp(x*1.11, .3 + y*.8 - .35*Math.max(0, -z)*(1 - y), z*1.14 - .05)); }
  sc.deleteAttribute("uv"); sc.computeVertexNormals(); k.add(sc, NV, TK.BI.head);
  k.headband({ y: .38, cloth: NV, r: 1.1, tailLen: 1.1 });
  // the long bang over his right eye, and hair at the nape
  C4.lock(k, [[-.25, .35, .95], [-.42, .1, 1.04], [-.5, -.3, 1.0], [-.45, -.75, .9]], .32, .07, HC, { side: [1, 0, 0], taper: .6, headOnly: true });
  C4.lock(k, [[-.05, .32, .98], [-.25, .05, 1.06], [-.32, -.25, 1.02]], .22, .06, HC, { side: [1, 0, 0], taper: .7, headOnly: true });
  for (let i = 0; i < 7; i++){ const a = Math.PI*.65 + i/6*Math.PI*.7, s = Math.sin(a), c = Math.cos(a); k.spike([s*.85, -.1, c*.85], [s*.95, -.65, c*1.0], .3, .1, { bend: [0, 0, c*.1], taper: .7 }); }
  for (const s of [-1, 1]) k.spike([s*.88, .1, .25], [s*.95, -.45, .35], .22, .08, {});
  return k.finish();
});

defChar4("kotetsu", { name: "Kotetsu Hagane", group: "Gate Guards", role: "Konoha gate guard. Spiky hair, bandage across the nose, big appetite.", h: 1.77,
  palette: ["#5F6B3A", "#2B3550", "#1E1E28", "#F4EFE4", "#EBC096", "#B9C2CC"],
  actions: ["idle", "talk", "sit", "walk", "eat", "throw"], jutsu: ["Mace Technique", "Water Style"],
  does: "Mans the gate desk with Izumo, complains about paperwork, eats dango during shifts." }, () => {
  const k = new TK.Char({ h: 1.77, heads: 7, sex: "m", build: .4, skin: SKIN.warm });
  const P = k.P, H = P.H, NV = "#2B3550";
  k.vest({ under: NV });
  k.arms([[0, .9, NV, 1.12], [.88, 1, NV, 1.16]]);
  k.legs([[0, .84, NV, 1.1], [.82, 1, "#E9E6E0", 1.05]]); k.holster(-1, NV, { band: "#EDE8DC" });
  k.neck(NV); k.hands(k.skin); k.feet("sandal", NV);
  k.collar(NV, { h: .03, r: .96 });
  k.head({ jaw: .42, wide: 1.03, face: { eye: { iris: "#2A2228", irisLight: "#5A4A50", w: .28, h: .2, x: .36 }, brow: { col: "#1E1E28", t: .035, tilt: .03 }, mouth: "flat", smile: "grin", marks: [C4.noseBandage] } });
  const HC = "#1E1E28";
  k.hairCap(HC, { s: 1.07, front: .5, side: -.3, back: -.8 });
  for (let i = 0; i < 12; i++){ const a = Math.PI*.35 + i/11*Math.PI*1.3, s = Math.sin(a), c = Math.cos(a), L = .7 + .2*Math.sin(i*2.7);
    k.spike([s*.75, .55, c*.75], [s*(.75 + L*.55), .7 + L*.6, c*.75 - L*.55], .38, .15, { bend: [0, .12, 0] }); }
  for (let i = 0; i < 6; i++){ const a = Math.PI*.3 + i/5*Math.PI*1.4, s = Math.sin(a), c = Math.cos(a);
    k.spike([s*.4, .95, c*.4 - .1], [s*.7, 1.6 + .1*Math.sin(i*2), c*.5 - .45], .36, .15, { bend: [0, .1, 0] }); }
  for (let i = 0; i < 7; i++){ const a = Math.PI*.65 + i/6*Math.PI*.7, s = Math.sin(a), c = Math.cos(a); k.spike([s*.85, .0, c*.85], [s*1.0, -.5, c*1.05 - .1], .3, .12, { bend: [0, .1, 0] }); }
  for (const s of [-1, 1]) k.spike([s*.86, .25, .3], [s*.96, -.3, .42], .2, .08, {});
  k.headband({ y: .38, cloth: NV, r: 1.07, tailLen: 1.0 });
  return k.finish();
});

/* ======================= VILLAGERS ======================= */
C4.flowers = (base, petal, dot, cell) => v => { const a = Math.atan2(v.x, v.z)*.12/cell, y = v.y/cell, ia = Math.floor(a), iy = Math.floor(y);
  const jx = Math.abs(Math.sin(ia*12.9898 + iy*78.233)*43758.5453 % 1), jy = Math.abs(Math.sin(ia*39.3468 + iy*11.135)*24634.6345 % 1);
  const d = Math.hypot(a - ia - .25 - jx*.5, y - iy - .25 - jy*.5); return d < .1 ? dot : d < .3 ? petal : base; };

defChar4("villager_grandma", { name: "Grandma Toki", group: "Villagers", role: "Bent with age, sharp of tongue. Has watched four Hokage grow up.", h: 1.45,
  palette: ["#7A5A78", "#C9B48A", "#B8B4B0", "#6B4A30", "#E8BE98", "#F2EEE6"],
  actions: ["idle", "walk", "talk", "bow", "sit"], jutsu: [],
  does: "Shuffles to the market with her cane, sweeps her doorstep, tells kids about the Fourth." }, () => {
  const k = new TK.Char({ h: 1.45, heads: 6.2, sex: "f", build: .25, skin: "#E8BE98" });
  const P = k.P, H = P.H, PL = "#7A5A78", OB = "#C9B48A", GR = "#B8B4B0";
  k.torso(C4.kimono(k, PL, "#F2EEE6", { deep: .1 }), { puff: 1.12, bust: false, belly: .2 }); C4.vcollar(k, "#5A3E58", { deep: .1, pf: 1.12, belly: .2 });
  k.arms([[0, .82, PL, 1.4, { flare: .45 }], [.8, 1, k.skin]]);
  C4.shell(k, [{ y: P.leg + H*.09, rx: H*.095, rz: H*.074 }, { y: P.leg, rx: P.hipW*1.25, rz: H*.09 }, { y: H*.05, rx: P.hipW*1.4, rz: H*.1 }], (v, n) => (C4.inner(v, n) ? "#5A3E58" : PL), { radial: 30 });
  C4.obi(k, OB, P.leg + H*.06, P.leg + H*.12, { puff: 1.3 });
  k.add(TK.rbox(H*.07, H*.05, H*.03, H*.01, 2).translate(0, P.leg + H*.09, -H*.095), OB, k.wTorso());
  k.legs([[0, 1, "#F2EEE6", 1.0]]); k.neck(); k.hands(k.skin); k.feet("geta", "#F2EEE6");
  k.head({ jaw: .34, wide: 1.03, face: { eye: { w: .26, h: .12, x: .37, style: "closed", y: -.12 }, brow: { col: "#9A948C", t: .03, y: .12 }, mouth: "smile", smile: "smile", marks: [TK.MARK.wrinkles, C4.crow, C4.cheeks] } });
  k.hairCap(GR, { s: 1.07, front: .55, side: -.2, back: -.75, backPuff: .1 });
  for (let i = 0; i < 10; i++){ const a = -Math.PI*.8 + i/9*Math.PI*1.6, s = Math.sin(a), c = Math.cos(a); k.spike([s*.4, .95, c*.4], [s*.6, .3, c*.85 - .1], .4, .06, { bend: [s*.25, .25, c*.25], taper: .4 }); }
  k.add(TK.ellip(k.hp(0, .75, -.85), P.R*.42, P.R*.36, P.R*.36, 14, 10), GR, TK.BI.head);
  k.add(TK.xf(new THREE.CylinderGeometry(P.R*.025, P.R*.025, P.R*1.1, 6), k.hp(0, .82, -.85), [0, 0, 1.3]), "#8A3A2E", TK.BI.head);
  C4.bend(k, .55, .2);
  k.prop("cane", "handR", g => { const L = k.pos.handR[1] - .06;
    g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.011, .013, L, 7), [0, -.06 - L/2, .01]), "#6B4A30"], [TK.xf(new THREE.TorusGeometry(.04, .012, 6, 10, Math.PI), [-.04, -.06, .01]), "#6B4A30"]]));
    g.userData.always = true; });
  return k.finish();
});

defChar4("villager_merchant", { name: "Gonta the Grocer", group: "Villagers", role: "Loud, round, generous. Sells the best daikon on the main street.", h: 1.72,
  palette: ["#3A6EA8", "#F4F2EC", "#3A3A40", "#8A8A90", "#E5B489", "#C8323A"],
  actions: ["idle", "walk", "talk", "wave", "cheer", "shout"], jutsu: [],
  does: "Shouts prices from his produce stall, slips apples to Academy kids." }, () => {
  const k = new TK.Char({ h: 1.72, heads: 6.6, sex: "m", build: .75, skin: "#E5B489" });
  const P = k.P, H = P.H, BL = "#3A6EA8", W = "#F4F2EC", AP = "#3A3A40";
  k.torso(C4.kimono(k, BL, W, { deep: .14, w: .05 }), { puff: 1.1, belly: .7 }); C4.vcollar(k, W, { deep: .14, w: .05, pf: 1.1, belly: .7, band: .02 });
  k.arms([[0, .55, BL, 1.3, { cuff: W }], [.53, 1, k.skin]]);
  k.legs([[0, .7, "#8A8A90", 1.2, { cuff: "#7A7A80" }], [.68, 1, k.skin]]);
  C4.shell(k, C4.dense([{ y: P.leg + H*.08, rx: H*.12, rz: H*.12, z: H*.02 }, { y: P.knee - H*.04, rx: H*.13, rz: H*.11 }], H*.05), (v, n) => (C4.inner(v, n) ? "#4A4A52" : AP), { arc: [-1.15, 1.15], radial: 16 });
  C4.obi(k, AP, P.leg + H*.06, P.leg + H*.095, { puff: 1.45 });
  k.neck(); k.hands(k.skin); k.feet("geta", "#6B4A30");
  k.head({ jaw: .3, wide: 1.1, face: { eye: { iris: "#3A2A24", w: .26, h: .18, x: .37 }, brow: { col: "#2A221E", t: .045, thick: true }, mouth: "smile", smile: "grin", marks: [TK.MARK.stubble] } });
  const HC = "#2A221E"; k.hairCap(HC, { s: 1.05, front: .45, side: -.3, back: -.8 });
  for (let i = 0; i < 9; i++){ const a = Math.PI*.5 + i/8*Math.PI, s = Math.sin(a), c = Math.cos(a); k.spike([s*.8, .55, c*.8], [s*1.05, .75, c*1.05], .4, .12, { taper: .8 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.spike([s*.85, .5, .35 - i*.3], [s*1.0, -.1 - i*.08, .3 - i*.32], .32, .08, { taper: .8 });
  // twisted towel headband (hachimaki), knot at his left temple
  k.add(TK.loft([{ c: k.hp(0, .38, -.04), rx: 1.1*P.R, rz: 1.13*P.R }, { c: k.hp(0, .56, -.06), rx: 1.07*P.R, rz: 1.1*P.R }], 28, {}), v => (Math.floor(Math.atan2(v.x, v.z)*4) % 2 ? W : "#E2DED4"), TK.BI.head);
  k.add(TK.ellip(k.hp(.95, .5, .35), P.R*.17, P.R*.15, P.R*.14, 10, 8), W, TK.BI.head);
  for (const d of [[.4, .1], [.15, .35]]) k.add(TK.tube([k.hp(1.0, .5, .35), k.hp(1.15 + d[0]*.4, .4 + d[1], .45), k.hp(1.25 + d[0], .25 + d[1], .55)], t => [P.R*.09*(1 - t*.3), P.R*.02], 5, { seg: 5, side: [0, 1, 0] }), W, TK.BI.head);
  return k.finish();
});

defChar4("villager_kid1", { name: "Academy Kid Taro", group: "Villagers", role: "Academy student with big goggles and bigger dreams.", h: 1.25,
  palette: ["#3D7FD0", "#C9A87A", "#6B4226", "#F28A1E", "#F3CDA6", "#2C3550"],
  actions: ["idle", "walk", "run", "cheer", "handsign", "throw"], jutsu: ["Transformation Jutsu (bad)"],
  does: "Races his friends to the Academy, practises shuriken on fence posts, follows Naruto around." }, () => {
  const k = new TK.Char({ h: 1.25, heads: 5, sex: "m", build: .25, skin: SKIN.fair });
  const P = k.P, H = P.H, BL = "#3D7FD0", SH = "#C9A87A";
  k.torso(v => (v.y > P.shY - H*.015 ? "#F2EEE6" : BL), { puff: 1.1 });
  k.arms([[0, .42, BL, 1.22, { cuff: "#F2EEE6" }], [.4, 1, k.skin]]);
  k.legs([[0, .42, SH, 1.25, { cuff: "#B8966A" }], [.4, .82, k.skin], [.8, 1, SANDAL, 1.05]]);
  k.belt("#6B4A30"); k.pouch("#7C5A3A", [-H*.05, P.leg + H*.05, -H*.08]);
  k.neck(); k.hands(k.skin); k.feet("sandal", SANDAL);
  k.head({ jaw: .36, wide: 1.04, face: { eye: { iris: "#5A3A24", irisLight: "#A07850", w: .34, h: .34, x: .38 }, brow: { col: "#4A2E1A", t: .035 }, mouth: "smile", smile: "grin", marks: [C4.cheeks] } });
  const HC = "#6B4226"; k.hairCap(HC, { s: 1.07, front: .45, side: -.3, back: -.8 });
  for (let i = 0; i < 11; i++){ const a = Math.PI*.3 + i/10*Math.PI*1.4, s = Math.sin(a), c = Math.cos(a), L = .45 + .15*Math.sin(i*2.1);
    k.spike([s*.8, .45, c*.8], [s*(.8 + L), .55 + L*.4, c*(.8 + L*.6) - .15], .36, .14, { bend: [0, .1, 0] }); }
  for (let i = 0; i < 5; i++){ const a = -Math.PI*.6 + i/4*Math.PI*1.2; k.spike([Math.sin(a)*.4, .95, Math.cos(a)*.4 - .2], [Math.sin(a)*.7, 1.45, Math.cos(a)*.4 - .5], .36, .15, {}); }
  for (const b of [[-.4, .7, .7, -.55, .35, 1.0], [0, .75, .75, .05, .4, 1.05], [.4, .7, .7, .55, .35, 1.0]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .3, .1, { bend: [0, .1, .1] });
  // goggles pushed up on the forehead
  k.add(TK.loft([{ c: k.hp(0, .6, -.1), rx: 1.08*P.R, rz: 1.12*P.R }, { c: k.hp(0, .72, -.12), rx: 1.05*P.R, rz: 1.08*P.R }], 28, {}), "#2C2C34", TK.BI.head);
  for (const s of [-1, 1]){ const pos = k.hp(s*.32, .75, .95);
    k.add(TK.xf(new THREE.CylinderGeometry(P.R*.24, P.R*.26, P.R*.16, 16), pos, [Math.PI/2 - .45, 0, 0]), "#9AA4B0", TK.BI.head);
    k.add(TK.xf(TK.ellip([0, 0, 0], P.R*.2, P.R*.05, P.R*.2, 14, 6), [pos[0], pos[1] + P.R*.06, pos[2] + P.R*.04], [Math.PI/2 - .45, 0, 0]), "#F28A1E", TK.BI.head); }
  return k.finish();
});

defChar4("villager_kid2", { name: "Academy Kid Mei", group: "Villagers", role: "Academy girl, proud owner of a brand-new forehead protector.", h: 1.2,
  palette: ["#E87A9A", "#3A3A50", "#2E2230", "#F6D2B0", "#B9C2CC", "#F2EEE6"],
  actions: ["idle", "walk", "run", "wave", "cheer", "dance"], jutsu: ["Clone Jutsu"],
  does: "Shows off her headband to everyone at the market, skips stones at the river." }, () => {
  const k = new TK.Char({ h: 1.2, heads: 5, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, PK = "#E87A9A", NV = "#3A3A50";
  k.torso(v => (v.y > P.shY - H*.015 ? "#F2EEE6" : PK), { puff: 1.1, bust: false });
  k.arms([[0, .45, PK, 1.22, { cuff: "#F2EEE6" }], [.43, 1, k.skin]]);
  C4.shell(k, [{ y: P.leg + H*.06, rx: P.hipW*1.12, rz: H*.07 }, { y: P.leg - H*.12, rx: P.hipW*1.6, rz: H*.11 }], (v, n) => (C4.inner(v, n) ? "#2A2A3C" : v.y < P.leg - H*.1 ? "#F2EEE6" : NV), { radial: 30 });
  k.legs([[0, .82, k.skin], [.8, 1, NV, 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", NV);
  k.head({ jaw: .38, wide: 1.03, face: { eye: { iris: "#4A3A6A", irisLight: "#9A8AC8", w: .36, h: .36, x: .38, fem: true }, brow: { col: "#2E2230", t: .022 }, mouth: "smile", smile: "grin", blush: "#F29A9A" } });
  const HC = "#2E2230"; k.hairCap(HC, { s: 1.07, front: .55, side: -.2, back: -.8 });
  for (let i = 0; i < 7; i++){ const x = -.6 + i*.2; k.spike([x*.9, .8, .62 - Math.abs(x)*.25], [x*1.1, .25, 1.0 - Math.abs(x)*.35], .28, .08, { bend: [0, .08, .12], taper: .7 }); }
  for (const s of [-1, 1]){ k.add(TK.ellip(k.hp(s*.88, .2, -.4), P.R*.13, P.R*.13, P.R*.13, 8, 6), PK, TK.BI.head);
    C4.lock(k, [[s*.9, .2, -.45], [s*1.25, -.1, -.55], [s*1.35, -.7, -.5], [s*1.3, -1.4, -.35]], .38, .2, HC, { side: [0, 0, 1], taper: .9, belly: .3, headOnly: true }); }
  k.headband({ y: .45, cloth: "#2A3A6A", r: 1.08, tailLen: .9 });
  return k.finish();
});

defChar4("villager_farmer", { name: "Farmer Genzo", group: "Villagers", role: "Grows rice outside the walls; comes in on market day under a big straw hat.", h: 1.68,
  palette: ["#3A4A6A", "#F2EEE6", "#D9B86A", "#B8A27A", "#D9A77C", "#6B4A30"],
  actions: ["idle", "walk", "talk", "sit", "stretch", "drink"], jutsu: [],
  does: "Hauls rice sacks to the market, chats about the weather, naps under his hat at noon." }, () => {
  const k = new TK.Char({ h: 1.68, heads: 6.8, sex: "m", build: .5, skin: SKIN.tan });
  const P = k.P, H = P.H, JK = "#3A4A6A", W = "#F2EEE6", TR = "#B8A27A";
  k.torso(C4.kimono(k, v => (v.y > P.shY - H*.03 && Math.abs(v.x) > H*.07 ? W : JK), W, { deep: .16, w: .05 }), { puff: 1.12 });
  C4.vcollar(k, "#2A3650", { deep: .16, w: .05, pf: 1.12, band: .013 });
  k.arms([[0, .16, JK, 1.25], [.14, .4, W, 1.18, { cuff: "#E2DED4" }], [.38, 1, k.skin]]);
  k.legs([[0, .66, TR, 1.2, { cuff: "#A08A62" }], [.64, .84, k.skin], [.82, 1, "#E8E2D4", 1.08]]);
  C4.obi(k, "#6B4A30", P.leg + H*.06, P.leg + H*.1, { puff: 1.22 });
  k.neck(); k.hands(k.skin); k.feet("sandal", "#6B4A30");
  // towel round the neck
  k.add(TK.tube(Array.from({ length: 22 }, (_, i) => { const a = i/21*Math.PI*2; return [Math.sin(a)*H*.05, P.shY + H*.015 - Math.max(0, Math.cos(a))*H*.02, Math.cos(a)*H*.045 - H*.004]; }), () => [H*.011, H*.008], 6, { seg: 34 }), W, k.wTorso());
  k.head({ jaw: .32, wide: 1.06, face: { eye: { iris: "#3A2A24", w: .25, h: .16, x: .37 }, brow: { col: "#3A2E26", t: .04, thick: true }, mouth: "smile", smile: "grin", marks: [TK.MARK.stubble, C4.crow] } });
  k.hairCap("#2A2420", { s: 1.04, front: .4, side: -.3, back: -.8 });
  // conical straw hat (kasa) with a chin cord
  const pr = [[0, 1.75], [.3, 1.7], [1.2, 1.32], [2.55, .7], [2.62, .64], [2.5, .62], [1.2, 1.18], [.3, 1.5], [0, 1.52]].reverse().map(q => new THREE.Vector2(q[0]*P.R, q[1]*P.R));
  const lg = new THREE.LatheGeometry(pr, 26); lg.deleteAttribute("uv"); lg.translate(0, P.headC, -P.R*.05);
  k.add(TK.weld(lg), (v, n) => { const r = Math.hypot(v.x, v.z + P.R*.05)/P.R; return n.y < 0 ? "#B8964E" : (Math.abs(r - 1.05) < .1 ? "#8A6A3A" : (Math.floor(Math.atan2(v.x, v.z)*5) % 2 ? "#D9B86A" : "#CFAE60")); }, TK.BI.head);
  k.prop("cup", "handR", g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.034, .028, .07, 12, 1, true), [0, -.09, .05]), "#5E7A8A"], [TK.xf(new THREE.CircleGeometry(.03, 10), [0, -.075, .05], [-Math.PI/2, 0, 0]), "#8AA060"], [TK.xf(new THREE.CircleGeometry(.028, 10), [0, -.125, .05], [Math.PI/2, 0, 0]), "#4A6270"]])); g.visible = false; });
  for (const s of [-1, 1]) k.add(TK.tube([k.hp(s*1.05, 1.1, 0), k.hp(s*.98, .1, .15), k.hp(s*.5, -.95, .45), k.hp(0, -1.12, .58)], () => [P.R*.018, P.R*.018], 4, { seg: 12 }), "#8A6A3A", TK.BI.head);
  return k.finish();
});

defChar4("villager_shopgirl", { name: "Sachi of the Dango Shop", group: "Villagers", role: "Runs the dango stand near the bridge; knows every bit of gossip.", h: 1.58,
  palette: ["#9FCBE8", "#F2C14E", "#2A2230", "#F4A9C0", "#F6D2B0", "#C8323A"],
  actions: ["idle", "walk", "talk", "bow", "wave", "dance"], jutsu: [],
  does: "Grills dango at her stall, bows to every customer, trades gossip with Ino." }, () => {
  const k = new TK.Char({ h: 1.58, heads: 6.6, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, YB = "#9FCBE8", OB = "#F2C14E", fl = YB;
  k.torso(C4.kimono(k, fl, "#F4F0E6", { deep: .1 }), { puff: 1.08, bust: .9 }); C4.vcollar(k, "#5A8AB8", { deep: .1, pf: 1.08 });
  k.arms([[0, .7, fl, 1.4, { flare: .55 }], [.68, 1, k.skin]]);
  const YR = C4.dense([{ y: P.leg + H*.09, rx: H*.086, rz: H*.068 }, { y: P.leg, rx: P.hipW*1.22, rz: H*.084 }, { y: H*.05, rx: P.hipW*1.3, rz: H*.095 }], H*.05);
  C4.shell(k, YR, (v, n) => (C4.inner(v, n) ? "#7FAFD0" : v.y < H*.065 ? "#7FAFD0" : YB), { radial: 32 });
  { const surf = C4.ringSurf(YR), wr = k.wRobe(); let i = 0;
    for (let y = P.leg - H*.02; y > H*.08; y -= H*.055, i++) for (let a = (i % 2)*.45; a < Math.PI*2 - .1; a += .9){ const aa = a + Math.sin(i*7.1 + a*3)*.15, yy = y + Math.cos(i*3.3 + a*5)*H*.012, r = C4.ringAt(YR, yy);
      C4.flowerDecal(k, surf, aa, yy, H*(.014 + .005*Math.abs(Math.sin(i + a*2))), Math.hypot(r.rx*Math.cos(aa), r.rz*Math.sin(aa)), wr, (i + Math.round(a)) % 3 ? "#F4A9C0" : "#FFFFFF", "#F2C14E"); } }
  { const TR = C4.torsoRings(k, 1.08), surf = C4.ringSurf(TR);
    for (const f of [[.9, P.shY - H*.08], [-1.0, P.shY - H*.14], [2.2, P.shY - H*.05], [-2.4, P.shY - H*.11], [Math.PI, P.shY - H*.16], [1.6, P.leg + H*.16]]){ const r = C4.ringAt(TR, f[1]);
      C4.flowerDecal(k, surf, f[0], f[1], H*.016, Math.hypot(r.rx*Math.cos(f[0]), r.rz*Math.sin(f[0])), k.wTorso(), "#F4A9C0", "#F2C14E"); } }
  C4.obi(k, OB, P.leg + H*.07, P.leg + H*.14, { puff: 1.18 });
  k.add(TK.rbox(H*.11, H*.07, H*.035, H*.015, 2).translate(0, P.leg + H*.11, -H*.09), OB, k.wTorso());
  k.add(TK.tube([[-H*.07, P.leg + H*.105, H*.075], [0, P.leg + H*.1, H*.084], [H*.07, P.leg + H*.105, H*.075]], () => [H*.004, H*.004], 5, { seg: 10 }), "#C8323A", k.wTorso());
  k.legs([[0, 1, "#F4F0E6", 1.0]]); k.neck(); k.hands(k.skin); k.feet("geta", "#C8323A");
  k.head({ jaw: .44, face: { eye: { iris: "#4A3024", irisLight: "#A07050", w: .32, h: .28, x: .37, fem: true }, brow: { col: "#2A2230", t: .022 }, mouth: "smile", smile: "grin", blush: "#F29A9A" } });
  const HC = "#2A2230"; k.hairCap(HC, { s: 1.07, front: .55, side: -.45, back: -.9 });
  for (let i = 0; i < 8; i++){ const a = -Math.PI*.85 + i/7*Math.PI*1.7, s = Math.sin(a), c = Math.cos(a); k.spike([s*.5, .9, c*.5], [s*.95, .1, c*.75 - .3], .45, .08, { bend: [s*.2, .25, c*.1], taper: .4 }); }
  for (const s of [-1, 1]) k.spike([s*.7, .6, .6], [s*.9, -.5, .55], .24, .07, { bend: [s*.12, 0, .1], taper: .7 });
  k.spike([-.2, .9, .6], [-.6, .45, .95], .3, .07, { bend: [0, .1, .1], taper: .8 }); k.spike([.15, .92, .6], [.45, .5, .98], .28, .07, { bend: [0, .1, .1], taper: .8 });
  k.add(TK.ellip(k.hp(0, .85, -.85), P.R*.45, P.R*.38, P.R*.4, 14, 10), HC, TK.BI.head);
  k.add(TK.xf(new THREE.CylinderGeometry(P.R*.03, P.R*.03, P.R*1.3, 6), k.hp(.1, .95, -.85), [0, 0, -1.1]), "#C8323A", TK.BI.head);
  k.add(TK.ellip(k.hp(.62, 1.22, -.85), P.R*.12, P.R*.12, P.R*.12, 8, 6), "#F4A9C0", TK.BI.head);
  return k.finish();
});
