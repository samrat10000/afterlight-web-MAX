/* ============================================================
   BEASTS (KB1) — tailed beasts, summons and village animals.
   Each creature is built in design units inside a scaled "body" group (real-world size),
   static parts merged with TK.mesh, animated parts (head, jaw, eyelids, tails, legs, wings,
   tentacles) kept as child groups. update(t, dt, action) eases between named actions.
============================================================ */
(() => {
const DET = { k: 1 }, dk = n => Math.max(3, Math.round(n*DET.k));
const X = TK.xf, E = (c, rx, ry, rz, ws = 16, hs = 12) => TK.ellip(c, rx, ry, rz, dk(ws), dk(hs)), LO = TK.loft, TU = TK.tube, S = Math.sin, CO = Math.cos, P2 = Math.PI*2;
const INK = { w: .002 };
const M = (parts, w) => TK.mesh(parts.filter(Boolean), { w: w || INK.w });
const G = (parent, p = [0, 0, 0], r = [0, 0, 0], s) => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.set(r[0], r[1], r[2], r[3] || "XYZ"); if (s) typeof s === "number" ? g.scale.setScalar(s) : g.scale.set(s[0], s[1], s[2]); if (parent) parent.add(g); return g; };
const lerpA = (a, t) => { const f = Math.max(0, Math.min(1, t))*(a.length - 1), i = Math.min(a.length - 2, Math.floor(f)); return a[i] + (a[i + 1] - a[i])*(f - i); };
const mid = (a, b, k = .5) => a.map((v, i) => v + (b[i] - v)*k);
const add3 = (a, b) => a.map((v, i) => v + b[i]);
const mir = p => [-p[0], p[1], p[2]];
// tapered spike / horn / fur tuft / claw from a to b, base half-width w
const spike = (a, b, w, o = {}) => { const m = o.mid || add3(mid(a, b), o.bend || [0, 0, 0]);
  return TU([a, m, b], t => { const k = Math.pow(1 - t, o.p || 1)*(1 - (o.end || 0)) + (o.end || 0); return [w*k, w*k*(o.flat || 1)]; }, dk(o.rad || 6), { seg: o.seg || 6, side: o.side }); };
// limb: tube through pts with radii list (interpolated), optional width/thickness ratio
const limb = (pts, rs, o = {}) => TU(pts, t => { const r = lerpA(rs, t); return [r*(o.wx || 1), r*(o.wy || 1)]; }, dk(o.rad || 10), { seg: o.seg || 12, side: o.side, n: o.n });
// horizontal body loft along z: rings [z, y, rx, ry, n?]
const bodyZ = (rings, rad = 18, o = {}) => LO(rings.map(r => ({ c: [r[5] || 0, r[1], r[0]], rx: r[2], rz: r[3], n: r[4] || 2 })), dk(rad), Object.assign({ axis: "z" }, o));
const bodyY = (rings, rad = 18, o = {}) => LO(rings.map(r => ({ c: [r[3] || 0, r[0], r[4] || 0], rx: r[1], rz: r[2], n: r[5] || 2 })), dk(rad), o);
const onE = (rx, ry, rz, d, k = 1, c = [0, 0, 0]) => { const l = Math.hypot(d[0]/rx, d[1]/ry, d[2]/rz); return [c[0] + d[0]/l*k, c[1] + d[1]/l*k, c[2] + d[2]/l*k]; };
const tris = g => { let n = 0; g.traverse(o => { if (o.isMesh && o.geometry.index && !o.material.isShaderMaterial) n += o.geometry.index.count/3; }); return Math.round(n); };

/* anime eye: sclera merged into `parts` (with the head), iris/pupil/highlight in `fine` (thin ink), eyelid group pushed to lids.
   c = centre, rot = [pitch, yaw, roll], w/h half sizes. o: iris, sclera, pupil, slit, ir, lid, look:[x,y], noHi */
function eye(parts, fine, lids, parent, c, rot, w, h, o = {}){
  const d = Math.min(w, h)*.5, ir = o.ir || Math.min(w, h)*.85, lk = o.look || [0, 0], R = [rot[0], rot[1], rot[2], "YXZ"];
  const tf = g => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "YXZ")); g.applyMatrix4(m); g.translate(c[0], c[1], c[2]); return g; };
  parts.push([tf(E([0, 0, 0], w, h, d, 18, 12)), o.sclera || "#FFFFFF"]);
  const ix = lk[0]*w*.3, iy = lk[1]*h*.25;
  fine.push([tf(E([ix, iy, d*.72], ir*(o.irx || 1), ir*(o.iry || 1), d*.42, 16, 12)), o.iris || "#3A6AD0"]);
  if (o.ring) fine.push([tf(E([ix, iy, d*.76], ir*.72*(o.irx || 1), ir*.72*(o.iry || 1), d*.42, 16, 10)), o.ring]);
  if (o.hslit) fine.push([tf(E([ix, iy, d*.9], ir*.86, ir*(o.slitW || .2), d*.3, 10, 10)), o.pupil || "#140C10"]);
  else if (o.slit) fine.push([tf(E([ix, iy, d*.9], ir*(o.slitW || .17), ir*.86, d*.3, 10, 10)), o.pupil || "#140C10"]);
  else if (o.pupil !== false) fine.push([tf(E([ix, iy, d*.9], ir*.44*(o.irx || 1), ir*.48*(o.iry || 1), d*.3, 12, 10)), o.pupil || "#140C10"]);
  if (!o.noHi){ fine.push([tf(E([ix - ir*.34, iy + ir*.36, d*1.12], ir*.2, ir*.2, d*.12, 8, 6)), "#FFFFFF"]);
    fine.push([tf(E([ix + ir*.3, iy - ir*.3, d*1.1], ir*.09, ir*.09, d*.1, 6, 5)), "#FFFFFF"]); }
  if (o.lid !== false){ const lg = G(parent, c, R), pv = G(lg, [0, h*1.04, 0]);
    pv.add(M([[E([0, -h*1.04, d*.08], w*1.1, h*1.12, d*1.42, 16, 10), o.lid || "#888888"]], o.lidInk)); pv.visible = false; pv.scale.y = .05; lids.push(pv); }
}
const blinkK = (t, seed = 0) => { const p = (t + seed*1.7) % 4.6; return p < .2 ? S(p/.2*Math.PI) : 0; };
const setLids = (lids, k) => { for (const l of lids){ l.visible = k > .04; l.scale.y = Math.max(.05, k); } };

/* tail / tentacle chain (skinned, seamless): bones along local +y. spec.segs = [len...], spec.r(s) radius along s∈[0,1],
   dir: unit vector the chain starts along; curlDir: the side it curls toward; spec.curl[i]: rest bend per bone (rad, about local x).
   spec.extra(add, s, y) may add tufts: add(geo, col) in chain space (straight, along +y). returns { root, joints } */
function chain(parent, base, dir, curlDir, spec){
  const y = new THREE.Vector3(...dir).normalize(), zc = new THREE.Vector3(...curlDir); zc.sub(y.clone().multiplyScalar(zc.dot(y))).normalize();
  const x = new THREE.Vector3().crossVectors(y, zc).normalize(), m = new THREE.Matrix4().makeBasis(x, y, zc);
  const root = G(parent, base); root.quaternion.setFromRotationMatrix(m); if (spec.scale) root.scale.setScalar(spec.scale);
  const segs = spec.segs, total = segs.reduce((a, b) => a + b, 0), cum = [0]; segs.forEach(l => cum.push(cum[cum.length - 1] + l));
  const bones = segs.map(() => new THREE.Bone()); bones.forEach((b, i) => { if (i){ b.position.y = segs[i - 1]; bones[i - 1].add(b); } }); root.add(bones[0]);
  const wt = v => { const yy = Math.max(0, Math.min(total, v.y)); let i = 0; while (i < segs.length - 1 && yy > cum[i + 1]) i++;
    const bl = Math.min(segs[i]*.35, total*.06), dn = yy - cum[i], up = cum[i + 1] - yy;
    if (i < segs.length - 1 && up < bl){ const k = .5 - .5*up/bl; return [[i, 1 - k], [i + 1, k]]; }
    if (i > 0 && dn < bl){ const k = .5 - .5*dn/bl; return [[i, 1 - k], [i - 1, k]]; }
    return [[i, 1]]; };
  const acc = new TK.Acc(), n = spec.seg || segs.length*8, pts = []; for (let k = 0; k <= n; k++) pts.push([0, total*k/n, 0]);
  acc.add(TU(pts, t => { const r = spec.r(t); return [r*(spec.wx || 1), r*(spec.wy || 1)]; }, dk(spec.rad || 12), { seg: n, side: [1, 0, 0] }), spec.col || "#F06A1E", wt);
  if (spec.extra) spec.extra((g, c) => acc.add(g, c, wt), total);
  const geo = acc.geometry(true), skel = new THREE.Skeleton(bones);
  const mesh = new THREE.SkinnedMesh(geo, TK.body), ink = new THREE.SkinnedMesh(geo, TK.outline(true, spec.ink || INK.w));
  mesh.castShadow = mesh.receiveShadow = true; root.add(mesh, ink); root.updateMatrixWorld(true); mesh.bind(skel); ink.bind(skel); mesh.frustumCulled = ink.frustumCulled = false;
  bones.forEach((b, i) => { b.rotation.x = spec.curl ? (spec.curl[i] || 0) : 0; if (spec.twist) b.rotation.z = spec.twist[i] || 0; b.userData.r0 = b.rotation.clone(); });
  return { root, joints: bones, mesh, total, ph: (spec.ph !== undefined ? spec.ph : Math.random()*P2) };
}
const swayChain = (c, t, amp, f = 1, ampX) => c.joints.forEach((j, i) => { const r = j.userData.r0;
  j.rotation.z = r.z + S(t*f + c.ph + i*.75)*amp; j.rotation.x = r.x + S(t*f*.8 + c.ph*1.3 + i*.6)*(ampX === undefined ? amp*.6 : ampX); });

/* common rig wrapper: eases action weights, blinks, calls tick(t, dt, W, a) */
function rig(group, acts, R, tick){
  const W = {}; acts.forEach(a => W[a] = a === "idle" ? 1 : 0);
  return { group, actions: acts, tris: tris(group), R, update(t, dt, a){
    if (!acts.includes(a)) a = "idle";
    const k = 1 - Math.exp(-dt*6); for (const n of acts) W[n] += ((n === a ? 1 : 0) - W[n])*k;
    setLids(R.lids || [], Math.max(blinkK(t, R.seed || 0), W.sleep || 0));
    tick(t, dt, W, a);
  } };
}
const glowBall = (parent, pos, col, size, core) => { const g = G(parent, pos); const halo = FX.sprite(FX.glowTex(), col, size*1.5); halo.renderOrder = 5; g.add(halo);
  if (core){ const m = new THREE.Mesh(new THREE.SphereGeometry(size*.3, 20, 14), new THREE.MeshBasicMaterial({ color: TK.lin(core) })); m.material.toneMapped = false; g.add(m);
    const rim = FX.sprite(FX.glowTex(), col, size*.75); rim.renderOrder = 6; g.add(rim); }
  else { const w = FX.sprite(FX.glowTex(), "#FFFFFF", size*.35); w.renderOrder = 6; g.add(w); }
  g.visible = false; return g; };
const pulse = (g, w, t, size = 1) => { g.visible = w > .15; g.scale.setScalar(Math.max(.01, w)*(1 + S(t*14)*.08)*size); g.rotation.z = t*3; };

const defB = (id, meta, build, det = 1.4) => TK.def("beast", id, Object.assign({ group: "Tailed Beasts" }, meta), () => { DET.k = det; return build(); });
const defA = (id, meta, build, det = 1) => TK.def("animal", id, Object.assign({ group: "Summons & Animals" }, meta), () => { DET.k = det; return build(); });

/* ---------- legs: upper group at hip, lower group at knee; foot kinds paw | hoof | toad | hand ---------- */
function mkLeg(parent, at, o){
  const l1 = o.l1, kz = o.kz || 0, fh = o.foot === "hoof" ? o.r[2]*1.5 : o.r[2]*.8, l2 = at[1] - l1 - fh*.55, up = G(parent, at), P = [], Q = [];
  P.push([limb([[0, o.r[0]*.3, 0], [0, -l1*.5, kz*.6], [0, -l1, kz]], [o.r[0], (o.r[0] + o.r[1])/2, o.r[1]], { rad: o.rad || 10, seg: 8 }), o.col]);
  if (o.thigh) P.push([E([0, -l1*.25, kz*.1 - o.r[0]*.15], o.r[0]*o.thigh*.9, o.r[0]*o.thigh*1.2, o.r[0]*o.thigh, 12, 8), o.col]);
  up.add(M(P, o.ink));
  const lo = G(up, [0, -l1, kz]), fz = -kz*.3;
  Q.push([limb([[0, 0, 0], [0, -l2*.5, fz*.5], [0, -l2, fz]], [o.r[1], (o.r[1] + o.r[2])/2, o.r[2]], { rad: o.rad || 10, seg: 8 }), o.col2 || o.col]);
  Q.push([E([0, 0, 0], o.r[1]*1.12, o.r[1]*1.15, o.r[1]*1.12, 10, 8), o.col2 || o.col]);
  const r2 = o.r[2], fy = -l2;
  if (o.foot === "hoof") Q.push([X(new THREE.CylinderGeometry(r2*.95, r2*1.2, fh, 12), [0, fy - fh*.45, fz]), o.footCol || "#3A2A22"]);
  else if (o.foot === "trotter") { Q.push([X(new THREE.CylinderGeometry(r2*.9, r2*1.1, fh, 10), [0, fy - fh*.45, fz]), o.footCol || "#C77A88"]); }
  else { const pw = o.pawW || 1.25; Q.push([E([0, fy - fh*.2, fz + r2*.5], r2*pw, fh*.55, r2*1.7, 12, 8), o.footCol || o.col2 || o.col]);
    if (o.toes) for (let k = 0; k < 3; k++) Q.push([E([(k - 1)*r2*.62, fy - fh*.3, fz + r2*1.9], r2*.38, fh*.32, r2*.45, 8, 6), o.footCol || o.col2 || o.col]);
    if (o.claws) for (let k = 0; k < (o.claws > 1 ? o.claws : 3); k++){ const n = o.claws > 1 ? o.claws : 3, xx = (k - (n - 1)/2)*r2*.62; Q.push([spike([xx, fy - fh*.25, fz + r2*2.1], [xx, fy - fh*.55, fz + r2*2.75], r2*.16, { rad: 5 }), o.clawCol || "#2A1C20"]); } }
  if (o.extraLo) o.extraLo(Q, fy, fz);
  lo.add(M(Q, o.ink));
  return { up, lo, ph: o.ph || 0 };
}
const walkLegs = (legs, t, w, f = 6, a = .45) => legs.forEach(L => { const p = t*f + L.ph; L.up.rotation.x = S(p)*a*w; L.lo.rotation.x = Math.max(0, -CO(p))*a*1.3*w*(L.hindBend || 1); });

/* generic quadruped (dog, cat, deer, pig, horse, cat-beast): o in design units, scaled by o.scale */
function quad(o){
  INK.w = o.ink || .002;
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], o.scale || 1), R = { lids: [], legs: [], tails: [], seed: o.seed || 0, body };
  const P = [[bodyZ(o.body, o.rad || 24, { dense: o.dense || .12, top: o.top !== undefined ? o.top : .2, bot: o.bot !== undefined ? o.bot : .2 }), o.col]];
  const np = o.neck ? o.neck[0][0] : [0, 0, 0], ng = G(body, np); R.neck = ng;
  if (o.neck) ng.add(M([[limb(o.neck[0].map(q => q.map((v, i) => v - np[i])), o.neck[1], { rad: 16, seg: 10, wx: o.neckWx || 1 }), o.neckCol || o.col]]));
  if (o.extra) o.extra(P, R, body);
  body.add(M(P));
  for (const L of o.legs) R.legs.push(mkLeg(body, L.at, Object.assign({ col: o.legCol || o.col, foot: o.foot, toes: o.toes, claws: o.claws, footCol: o.footCol, col2: o.legCol2 }, o.leg, L)));
  R.legs.forEach((L, i) => { L.ph = [0, Math.PI, Math.PI, 0][i % 4] + (o.legPh || 0); L.hindBend = i > 1 ? -.6 : 1; });
  const hg = G(ng, o.head.at.map((v, i) => v - np[i]), o.head.rot || [0, 0, 0], o.head.s || 1); R.head = hg;
  o.head.build(hg, R);
  if (o.tail) for (const T of [].concat(o.tail)) R.tails.push(chain(body, T.at, T.dir, T.curlDir, T));
  const acts = o.acts || ["idle", "walk"];
  return rig(root, acts, R, (t, dt, W, a) => {
    const br = S(t*(o.breath || 2.2));
    body.position.y = br*.01*(o.bob || 1) + Math.abs(S(t*(o.walkF || 6)))*.02*W.walk*(o.bob || 1);
    walkLegs(R.legs, t, W.walk || 0, o.walkF || 6, o.walkA || .45);
    hg.rotation.y = (o.head.rot ? o.head.rot[1] : 0) + S(t*.45)*.3*(W.idle || 0);
    hg.rotation.x = (o.head.rot ? o.head.rot[0] : 0) + S(t*.6)*.04; ng.rotation.x = S(t*.5)*.03;
    R.tails.forEach((c, i) => swayChain(c, t, (o.tailAmp || .12) + (W.wag || 0)*.35, (o.tailF || 1.5) + (W.wag || 0)*8 + i*.1));
    if (o.tick) o.tick(t, dt, W, R, a);
  });
}

/* canine / feline head in head space (origin = cranium centre, +z forward) */
function petHead(hg, R, o){
  const H = [], F = [], [rx, ry, rz] = o.r, [ml, mw, mh] = o.muzzle, z0 = rz*.45, my = -ry*(o.my || .3);
  H.push([E([0, 0, 0], rx, ry, rz, 18, 14), o.col]);
  if (o.cheeks) for (const s of [-1, 1]) H.push([E([s*rx*.55, -ry*.35, rz*.3], rx*.55, ry*.5, rz*.55, 12, 8), o.cheekCol || o.col]);
  H.push([bodyZ([[z0 - ml*.2, my, mw, mh], [z0 + ml*.5, my - mh*.05, mw*.85, mh*.85], [z0 + ml, my - mh*.1, mw*.68, mh*.68]], 14, { top: mh*.55 }), o.muzzleCol || o.col]);
  const nz = z0 + ml + mh*.48, ny = my - mh*.1 + mh*.42;
  H.push([E([0, ny, nz], mw*.42, mh*.3, mh*.25, 10, 8), o.nose || "#2A1E22"]);
  H.push([TU([[-mw*.4, my - mh*.62, nz - mh*.7], [0, my - mh*.52, nz - mh*.3], [mw*.4, my - mh*.62, nz - mh*.7]], () => [mh*.06, mh*.06], 5, { seg: 6 }), "#2A1E22"]);
  for (const s of [-1, 1]){
    const ed = o.eyeDir || [.48, .2, .86];
    eye(H, F, R.lids, hg, onE(rx, ry, rz, [s*ed[0], ed[1], ed[2]], o.eyeIn || .97), [o.eyePitch || -.05, s*(o.eyeYaw || .5), -s*(o.eyeRoll || 0)], o.eyeW || rx*.3, o.eyeH || ry*.3,
      Object.assign({ iris: o.iris || "#4A3020", lid: o.col, look: [-s*.1, 0] }, o.eyeO, o.eyeOs ? o.eyeOs(s) : {}));
    const eb = [s*rx*.55, ry*.75, -rz*.1];
    if (o.ears === "point"){ const et = [s*rx*(o.earX || 1.0), ry*(o.earH || 2.1), -rz*.25];
      H.push([TU([eb, add3(mid(eb, et), [s*rx*.08, 0, rz*.1]), et], t => [rx*.42*Math.pow(1 - t, .8) + .002, rx*.13*(1 - t) + .002], 8, { seg: 8, side: [0, 0, 1] }), (v, n) => (n.z > .3 && Math.abs(v.x) < Math.abs(et[0])*.95 ? o.earIn || o.col : (v.y > ry*(o.earH || 2.1)*.78 && o.earTip ? o.earTip : o.col))]); }
    else if (o.ears === "flop"){ const e1 = [s*rx*.95, ry*.95, -rz*.05], e2 = [s*rx*1.25, ry*.1, rz*.05];
      H.push([TU([eb, e1, e2], t => [rx*.36*(1 - t*.3), rx*.08], 8, { seg: 8, side: [0, 0, 1] }), (v) => (v.y < ry*.22 && o.earTip ? o.earTip : (o.earCol || o.col))]); }
  }
  if (o.extra) o.extra(H, F, hg);
  hg.add(M(H)); if (F.length) hg.add(M(F, INK.w*.4));
  if (o.jaw){ const jg = G(hg, [0, my - mh*.55, z0]); R.jaw = jg;
    jg.add(M([[bodyZ([[-ml*.1, 0, mw*.8, mh*.3], [ml*.85, -mh*.05, mw*.55, mh*.22]], 12, { top: mh*.2, bot: mh*.2 }), o.muzzleCol || o.col], [E([0, mh*.12, ml*.45], mw*.45, mh*.12, ml*.4, 10, 6), o.tongue || "#E0607A"]])); }
}

/* ==================================================================================
   SUMMONS & ANIMALS
================================================================================== */
defA("akamaru", { name: "Akamaru", role: "Kiba's ninja hound. Huge, fluffy, loyal, barks first.", palette: ["#F4F1EA", "#D8D2C6", "#C8322A", "#2A1E22", "#E0607A", "#5A4A40"],
  actions: ["idle", "walk", "wag", "bark"], does: "Patrols the streets with Kiba, sniffs out lost cats, naps at the Inuzuka compound.", size: "0.9×2.2×1.9 m" }, () => {
  const W = "#F4F1EA", W2 = "#E2DCD0";
  return quad({ scale: 1, ink: .0022, col: W, seed: .7,
    body: [[-1.0, 1.22, .3, .34], [-.65, 1.25, .42, .45], [0, 1.28, .4, .44], [.45, 1.3, .45, .52], [.8, 1.38, .36, .44]],
    neck: [[[0, 1.4, .72], [0, 1.68, .95], [0, 1.9, 1.08]], [.38, .34, .28]],
    extra: (P) => { for (let i = 0; i < 9; i++){ const a = (i/8 - .5)*2.4; P.push([spike([S(a)*.34, 1.5, .9 + CO(a)*.12], [S(a)*.44, 1.2 - (i % 2)*.06, 1.06 + CO(a)*.14], .16, { flat: .5, bend: [0, .06, .08], side: [CO(a), 0, -S(a)] }), i % 2 ? W : W2]); }
      for (let i = 0; i < 5; i++) P.push([spike([0, 1.68, -.4 + i*.25], [0, 1.82, -.6 + i*.25], .1, { flat: .5, side: [1, 0, 0] }), W]); },
    legs: [{ at: [.24, 1.05, .62] }, { at: [-.24, 1.05, .62] }, { at: [.26, 1.08, -.72], thigh: 1.6, kz: .12 }, { at: [-.26, 1.08, -.72], thigh: 1.6, kz: .12 }],
    leg: { l1: .48, r: [.15, .11, .1], toes: true }, footCol: W,
    head: { at: [0, 2.0, 1.15], rot: [.05, 0, 0], build: (hg, R) => petHead(hg, R, { col: W, r: [.3, .27, .3], muzzle: [.28, .17, .14], ears: "flop", earTip: "#C8322A", iris: "#3A2A1E", eyeW: .085, eyeH: .085, jaw: true, cheeks: true,
      extra: H => { for (const s of [-1, 1]) H.push([spike([s*.28, -.08, .05], [s*.44, -.22, -.1], .07, { flat: .5 }), W]); for (const s of [-1, 1]) H.push([TU([[s*.05, -.02, .4], [s*.12, -.08, .3]], () => [.012, .012], 4, { seg: 2 }), "#C8322A"]); } }) },
    tail: { at: [0, 1.4, -1.05], dir: [0, .6, -.8], curlDir: [0, 1, .4], segs: [.22, .22, .2, .18], curl: [0, .5, .5, .5], col: W, r: s => .12*(1 + S(Math.PI*s)*.6)*(1 - Math.pow(s, 3)) + .01, ph: 0 },
    acts: ["idle", "walk", "wag", "bark"],
    tick: (t, dt, W_, R) => { R.jaw.rotation.x = W_.bark*Math.max(0, S(t*9))*.5; R.head.rotation.x += -W_.bark*.15; } });
}, .85);

defA("pakkun", { name: "Pakkun", role: "Kakashi's ninja pug. Grumpy, wise, wears a headband and a tiny vest.", palette: ["#B98A58", "#5A3E2A", "#2E4E92", "#BFC4CC", "#2A1E22", "#E8D2B0"],
  actions: ["idle", "walk", "wag", "bark"], does: "Tracks scents for Kakashi and complains about the weather.", size: "0.25×0.55×0.45 m" }, () => {
  const T = "#C49460", DK = "#4A3426", BL = "#2E4E92";
  return quad({ scale: .3, ink: .0012, col: T, seed: 1.1, walkF: 9, bob: .5,
    body: [[-.7, 1.0, .32, .34], [-.4, 1.02, .42, .44], [.1, 1.05, .46, .5], [.55, 1.12, .42, .5], [.75, 1.18, .32, .4]],
    neck: [[[0, 1.2, .55], [0, 1.4, .75]], [.36, .34]],
    extra: (P) => { // blue vest + scroll pouch
      P.push([bodyZ([[-.25, 1.04, .45, .48], [.1, 1.06, .5, .54], [.5, 1.13, .46, .54], [.68, 1.18, .38, .46]], 18, { top: 0, bot: 0 }), BL]);
      P.push([X(TK.rbox(.22, .16, .12, .04, 2), [.38, 1.12, .38]), "#5A6A40"]); },
    legs: [{ at: [.26, .75, .45] }, { at: [-.26, .75, .45] }, { at: [.27, .78, -.5], thigh: 1.4, kz: .06 }, { at: [-.27, .78, -.5], thigh: 1.4, kz: .06 }],
    leg: { l1: .34, r: [.15, .11, .1] }, footCol: T,
    head: { at: [0, 1.65, .85], rot: [.05, 0, 0], s: 1.35, build: (hg, R) => petHead(hg, R, { col: T, muzzleCol: DK, r: [.42, .38, .38], muzzle: [.1, .22, .17], my: .32, ears: "flop", earCol: DK, iris: "#2A1A12", eyeW: .11, eyeH: .1, eyeDir: [.5, .12, .86], eyeO: { sclera: "#FFFFFF" }, cheeks: true, jaw: true,
      extra: (H) => { // wrinkles, headband
        for (let k = 0; k < 3; k++) H.push([TU([[-.18, .3 - k*.07, .33 + k*.02], [0, .27 - k*.07, .37], [.18, .3 - k*.07, .33 + k*.02]].map(p => onE(.42, .38, .38, p, 1.01)), () => [.012, .008], 4, { seg: 6 }), DK]);
        H.push([LO([{ c: [0, .2, -.02], rx: .43, rz: .39 }, { c: [0, .3, -.03], rx: .42, rz: .385 }], 22, {}), "#2C3550"]);
        H.push([X(TK.rbox(.24, .1, .03, .015, 2), [0, .25, .38], [-.25, 0, 0]), "#BFC4CC"]);
        H.push([TU([[-.06, .26, .4], [0, .23, .405], [.06, .26, .4]], () => [.008, .006], 4, { seg: 4 }), "#4A4E58"]); } }) },
    tail: { at: [0, 1.15, -.72], dir: [0, .8, -.4], curlDir: [0, 0, 1], segs: [.12, .12, .1], curl: [0, .9, .9], col: T, r: s => .08*(1 - s*.5), ph: 0 },
    acts: ["idle", "walk", "wag", "bark"],
    tick: (t, dt, W_, R) => { R.jaw.rotation.x = W_.bark*Math.max(0, S(t*9))*.45; } });
}, .9);

defA("cat", { name: "Ninja Cat", role: "A Konoha alley cat in a ninja headband. Knows every rooftop shortcut.", palette: ["#8E8F99", "#55565E", "#F2EEE6", "#6FBF4A", "#2C3550", "#F2A0A8"],
  actions: ["idle", "walk", "wag", "sit"], does: "Sleeps on warm roof tiles and steals fish from Ichiraku's back door.", size: "0.2×0.5×0.3 m" }, () => {
  const G1 = "#8E8F99", G2 = "#5E5F68", WH = "#F2EEE6";
  return quad({ scale: .25, ink: .0011, col: (v) => (v.y < .9 ? WH : (Math.sin(v.z*14) > .55 ? G2 : G1)), seed: 2.1, walkF: 7, legCol: G1, legCol2: WH,
    body: [[-.85, .98, .26, .28], [-.45, 1.0, .32, .33], [.1, .98, .3, .32], [.55, 1.02, .3, .36], [.8, 1.08, .24, .3]],
    neck: [[[0, 1.1, .7], [0, 1.32, .88]], [.24, .22]], neckCol: G1,
    legs: [{ at: [.17, .85, .62] }, { at: [-.17, .85, .62] }, { at: [.19, .9, -.65], thigh: 1.6, kz: .1 }, { at: [-.19, .9, -.65], thigh: 1.6, kz: .1 }],
    leg: { l1: .42, r: [.1, .07, .065] }, footCol: WH,
    head: { at: [0, 1.48, .98], build: (hg, R) => petHead(hg, R, { col: G1, muzzleCol: WH, r: [.3, .26, .26], muzzle: [.06, .13, .09], my: .42, ears: "point", earIn: "#F2A0A8", earH: 2.0, earX: 1.0, iris: "#6FBF4A",
      eyeW: .1, eyeH: .085, eyeDir: [.45, .12, .88], eyeYaw: .42, eyeO: { slit: true, slitW: .14 }, nose: "#E58A9A",
      extra: (H) => { H.push([LO([{ c: [0, .1, -.01], rx: .31, rz: .27 }, { c: [0, .2, -.02], rx: .29, rz: .25 }], 22, {}), "#2C3550"]); H.push([X(TK.rbox(.18, .08, .025, .012, 2), [0, .15, .27], [-.3, 0, 0]), "#BFC4CC"]);
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) H.push([TU([[s*.12, -.12, .32], [s*.32, -.1 + (k - 1)*.04, .3]], () => [.004, .004], 3, { seg: 2 }), "#2A1E22"]); } }) },
    tail: { at: [0, 1.05, -.88], dir: [0, .5, -.85], curlDir: [0, 1, 0], segs: [.25, .25, .25, .2], curl: [0, .35, .35, .35], col: (v) => (Math.sin(v.y*30) > .3 ? G2 : G1), r: s => .06*(1 - s*.3), ph: 0 },
    acts: ["idle", "walk", "wag", "sit"],
    tick: (t, dt, W_, R) => { R.body.rotation.x = -W_.sit*.5; R.body.position.y -= W_.sit*.05; R.legs[2].up.rotation.x += W_.sit*-.9; R.legs[3].up.rotation.x += W_.sit*-.9; R.legs[2].lo.rotation.x += W_.sit*1.4; R.legs[3].lo.rotation.x += W_.sit*1.4;
      R.legs[0].up.rotation.x += W_.sit*.5; R.legs[1].up.rotation.x += W_.sit*.5; R.head.rotation.x += W_.sit*.45; } });
});

defA("deer", { name: "Nara Deer", role: "Sacred deer of the Nara clan forest. Shy, spotted, antlered.", palette: ["#B9773E", "#F1E2C4", "#5A3A22", "#E6D2A8", "#2A1E22", "#8A6A4A"],
  actions: ["idle", "walk", "graze"], does: "Grazes in the Nara forest; the clan brews medicine from fallen antlers.", size: "0.5×1.6×1.7 m" }, () => {
  const BR = "#B9773E", CR = "#F1E2C4";
  const spots = (v) => (v.y < .9 ? CR : BR);
  return quad({ scale: 1, ink: .0018, col: spots, seed: 1.7, walkF: 5, walkA: .4, legCol: BR,
    body: [[-.62, 1.0, .19, .22], [-.4, 1.02, .24, .27], [0, 1.0, .23, .26], [.35, 1.04, .24, .3], [.55, 1.1, .2, .26]],
    neck: [[[0, 1.15, .45], [0, 1.4, .62], [0, 1.6, .7]], [.15, .12, .1]], neckCol: BR,
    extra: P => { P.push([E([0, 1.0, -.66], .08, .1, .05, 8, 6), CR]);
    },
    legs: [{ at: [.13, .85, .42] }, { at: [-.13, .85, .42] }, { at: [.14, .9, -.45], thigh: 1.6, kz: .1 }, { at: [-.14, .9, -.45], thigh: 1.6, kz: .1 }],
    leg: { l1: .42, r: [.07, .045, .038], foot: "hoof", footCol: "#3A2A22" },
    head: { at: [0, 1.7, .76], rot: [.25, 0, 0], s: 1.45, build: (hg, R) => petHead(hg, R, { col: BR, muzzleCol: BR, r: [.1, .09, .11], muzzle: [.14, .06, .05], my: .25, ears: "point", earIn: CR, earH: 1.5, earX: 2.3, iris: "#2A1A12",
      eyeW: .035, eyeH: .035, eyeDir: [.65, .25, .7], eyeYaw: .9, eyeO: { pupil: false, sclera: "#2A1A12", iris: "#2A1A12" },
      extra: (H) => { for (const s of [-1, 1]){ const b = [s*.05, .08, -.02], a1 = [s*.13, .22, -.08], a2 = [s*.17, .33, .01];
        H.push([limb([b, a1, a2], [.016, .012, .007], { rad: 6, seg: 8 }), "#E6D2A8"]);
        H.push([spike(a1, [s*.07, .31, .03], .01, { rad: 5 }), "#E6D2A8"]); H.push([spike(mid(a1, a2), [s*.23, .37, -.1], .009, { rad: 5 }), "#E6D2A8"]); } } }) },
    tail: { at: [0, 1.08, -.66], dir: [0, .3, -1], curlDir: [0, 1, 0], segs: [.06, .06], col: BR, r: s => .045*(1 - s*.6), ph: 0 },
    acts: ["idle", "walk", "graze"],
    tick: (t, dt, W_, R) => { R.neck.rotation.x += W_.graze*1.7; R.head.rotation.x += W_.graze*(.5 + S(t*3)*.08); } });
});

defA("tonton", { name: "Tonton", role: "Tsunade's ninja piglet, in a red vest and pearl necklace.", palette: ["#F4AFC0", "#E07E98", "#C8323A", "#FFFFFF", "#2A1E22", "#F7D2DA"],
  actions: ["idle", "walk", "wag"], does: "Trots after Shizune and sniffs out Tsunade when she hides from paperwork.", size: "0.25×0.5×0.35 m" }, () => {
  const PK = "#F4AFC0", PK2 = "#E9899F";
  return quad({ scale: .25, ink: .0011, col: PK, seed: .4, walkF: 10, bob: .6,
    body: [[-.65, .95, .45, .45], [-.3, .98, .55, .55], [.2, 1.0, .55, .56], [.55, 1.05, .45, .5]], top: .25, bot: .3,
    extra: P => { P.push([bodyZ([[.05, 1.0, .575, .575], [.25, 1.01, .565, .575], [.42, 1.035, .53, .55]], 18, { top: 0, bot: 0 }), "#C8323A"]);
      for (let i = 0; i < 16; i++){ const a = (i/16)*P2; P.push([E([S(a)*.42, 1.05 + CO(a)*.4, .66], .06, .06, .06, 8, 6), "#FFFFFF"]); } },
    legs: [{ at: [.25, .55, .35] }, { at: [-.25, .55, .35] }, { at: [.25, .55, -.4] }, { at: [-.25, .55, -.4] }],
    leg: { l1: .2, r: [.14, .12, .11], foot: "trotter", footCol: PK2 },
    head: { at: [0, 1.25, .7], build: (hg, R) => petHead(hg, R, { col: PK, r: [.45, .42, .4], muzzle: [.12, .2, .16], my: .3, nose: PK2, ears: "point", earIn: PK2, earH: 1.55, earX: .95, iris: "#2A1A12",
      eyeW: .09, eyeH: .1, eyeDir: [.42, .2, .88], eyeO: { sclera: "#2A1A12", iris: "#2A1A12", pupil: false }, cheeks: true, cheekCol: PK,
      extra: H => { for (const s of [-1, 1]) H.push([E([s*.06, -.07, .7], .03, .045, .02, 6, 5), "#9A4A5E"]); for (const s of [-1, 1]) H.push([E([s*.28, -.12, .3], .08, .05, .03, 8, 6), "#F38AA2"]); } }) },
    tail: { at: [0, 1.15, -.68], dir: [0, .4, -1], curlDir: [1, 0, 0], segs: [.07, .07, .07], curl: [0, 1.2, 1.2], col: PK, r: () => .025, ph: 0 },
    acts: ["idle", "walk", "wag"] });
});

/* ---------- birds ---------- */
function bird(o){
  INK.w = o.ink || .0012; o.t = 0;
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], o.scale || 1), R = { lids: [], seed: o.seed || 0 }, P = [];
  const c = o.cols; // body, belly, wing, dark, beak, legs
  P.push([bodyZ([[-.55, .95, .2, .2], [-.3, 1.0, .34, .36], [0, 1.05, .4, .42], [.3, 1.15, .36, .4], [.45, 1.25, .26, .3]], 18, { top: .15, bot: .2 }), (v, n) => (n.y < -.2 && v.z > -.35 ? c[1] : c[0])]);
  // tail fan
  for (let k = 0; k < 5; k++){ const a = (k - 2)*.16; P.push([TU([[0, 1.0, -.45], [S(a)*.25, .95 + o.tailUp*.4, -.45 - CO(a)*.45], [S(a)*.45, .9 + o.tailUp, -.45 - CO(a)*o.tail]], t => [.07 + t*.06, .015], 6, { seg: 6, side: [1, 0, 0] }), c[2]]); }
  // legs + toes
  for (const s of [-1, 1]){ const a = [s*.12, .75, .05], b = [s*.12, .08, .08];
    P.push([limb([a, b], [.035, .025], { rad: 6, seg: 4 }), c[5]]);
    for (let k = 0; k < 3; k++) P.push([limb([b, [s*.12 + (k - 1)*.09, .03, .3]], [.022, .012], { rad: 5, seg: 3 }), c[5]]); P.push([limb([b, [s*.12, .03, -.18]], [.02, .01], { rad: 5, seg: 2 }), c[5]]); }
  body.add(M(P));
  const hg = G(body, [0, 1.48, .48]); R.head = hg; const H = [], F = [];
  H.push([E([0, 0, 0], .3, .3, .3, 16, 12), (v, n) => (o.cap && v.y > .1 && n.z < .7 ? o.cap : (o.bib && v.y < -.1 && v.z > 0 ? o.bib : (o.cheek && Math.abs(v.x) > .2 && v.y < .05 ? o.cheek : c[0])))]);
  H.push([spike([0, -.02, .22], [0, -.06 - o.beakDown, .22 + o.beak], .1, { flat: .8, rad: 8 }), c[4]]);
  for (const s of [-1, 1]) eye(H, F, R.lids, hg, onE(.3, .3, .3, [s*.7, .2, .7], .93), [-.1, s*.85, 0], .1, .1, { iris: o.iris, ir: .085, lid: c[0], look: [0, 0] });
  hg.add(M(H)); hg.add(M(F, INK.w*.5));
  R.wings = [-1, 1].map(s => { const g = G(body, [s*.33, 1.25, .2]), W = [];
    const pts = [[0, 0, 0], [s*.35, .02, -.12], [s*.7, -.02, -.3], [s*.95, -.08, -.55]];
    W.push([TU(pts, t => [.24*(1 - t*.55), .035*(1 - t*.5)], 8, { seg: 10, side: [0, 0, 1] }), c[2]]);
    for (let k = 0; k < 4; k++){ const b = [s*(.55 + k*.12), -.03, -.35 - k*.06]; W.push([spike(b, [s*(.75 + k*.18), -.08, -.75 - k*.04], .07, { flat: .25, side: [0, 0, 1] }), o.tip || c[3]]); }
    g.add(M(W)); g.rotation.set(-.05, 0, s*-1.2); g.rotation.order = "ZYX"; return g; });
  // folded pose: wings lie along the body
  const fold = (w, k) => R.wings.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.set(-.15*(1 - k), s*1.45*(1 - k), s*(-.2*(1 - k)) + s*k*(.1 + S(o.t*22)*.8)); });
  fold(0, 0);
  return rig(root, ["idle", "fly", "peck"], R, (t, dt, W) => { o.t = t;
    body.position.y = W.fly*(.8 + S(t*11)*.06); body.rotation.x = -W.fly*.15 + W.peck*.25*Math.max(0, S(t*7));
    hg.rotation.set(W.peck*.8*Math.max(0, S(t*7)), S(t*.9)*.6*W.idle, 0);
    fold(0, W.fly); });
}
defA("crow", { name: "Crow", role: "A Konoha crow. Watches from the eaves; some say they belong to the Uchiha.", palette: ["#24262E", "#3A3E4E", "#1A1C22", "#5A6A9A", "#2E2E34", "#3A3A40"],
  actions: ["idle", "fly", "peck"], does: "Caws from rooftops and telephone wires; scatters into feathers on cue.", size: "0.2×0.45×0.3 m" }, () =>
  bird({ scale: .26, cols: ["#2A2C36", "#33364A", "#1E2028", "#14151A", "#2E2E34", "#2E2E34"], tail: .55, tailUp: .02, beak: .35, beakDown: .04, iris: "#C8202A", seed: .5 }));
defA("sparrow", { name: "Sparrow", role: "A fat little village sparrow that begs crumbs at Ichiraku.", palette: ["#9A6A42", "#F1E2C8", "#7A5234", "#2A2224", "#5A4A3A", "#C8A080"],
  actions: ["idle", "fly", "peck"], does: "Hops between noodle stands collecting dropped crumbs.", size: "0.08×0.15×0.12 m" }, () =>
  bird({ scale: .085, cols: ["#A87648", "#F2E6CE", "#7A5234", "#3A2A24", "#4A3A30", "#C8A080"], cap: "#8A4E2C", bib: "#2A2224", cheek: "#F6EEDC", tip: "#4A3426", tail: .3, tailUp: .12, beak: .16, beakDown: .02, iris: "#1E1416", seed: 1.3 }));

/* ---------- koi ---------- */
defA("koi", { name: "Koi", role: "A fat kohaku koi from the Hokage residence pond.", palette: ["#FFFFFF", "#F0521E", "#F7A040", "#2A1E22", "#F4EEE4", "#D84A1A"],
  actions: ["idle", "swim"], does: "Circles the pond lazily, begging for rice crackers.", size: "0.15×0.6×0.15 m" }, () => {
  INK.w = .0012;
  const root = new THREE.Group(), body = G(root, [0, .12, 0], [0, 0, 0], .6), R = { lids: [], seed: .2 };
  const spot = v => ((S(v.z*7 + 1.3)*S(v.x*5 + v.y*6 + .7) > .05 && v.y > -.02) || (v.z > .3 && v.y > .02) ? "#F0521E" : "#FBF8F2");
  const fins = G(body, [0, 0, 0]);
  const P = [[bodyZ([[-.25, 0, .07, .09], [0, .01, .12, .14], [.25, .01, .12, .14], [.42, 0, .09, .1], [.5, -.01, .06, .07]], 18, { top: .04, bot: .02, dense: .05 }), spot]];
  P.push([TU([[0, .13, .2], [0, .19, .05], [0, .17, -.12], [0, .12, -.2]], t => [.002 + .01, .045*S(Math.PI*Math.min(1, t*1.2))], 6, { seg: 10, side: [0, 0, 1] }), "#F7A040"]); // dorsal
  for (const s of [-1, 1]){ P.push([TU([[s*.1, -.07, .3], [s*.2, -.11, .22]], t => [.05*(1 - t*.3), .006], 6, { seg: 4, side: [0, 0, 1] }), "#F6EEDC"]);
    P.push([TU([[s*.06, -.05, .52], [s*.1, -.08, .55], [s*.13, -.11, .5]], () => [.004, .004], 4, { seg: 5 }), "#F7A040"]); // barbels
    eye(P, [], R.lids, body, [s*.065, .03, .44], [0, s*1.0, 0], .022, .022, { iris: "#1E1416", ir: .019, lid: false }); }
  body.add(M(P));
  const tail = G(body, [0, 0, -.25]); R.tail = tail;
  tail.add(M([[TU([[0, 0, 0], [0, 0, -.12], [0, 0, -.2]], t => [.025 + t*.0, .03 + t*.08], 8, { seg: 6, side: [1, 0, 0] }), "#FBF8F2"],
    [TU([[0, 0, -.18], [0, .08, -.32]], t => [.006, .05*(1 - t*.4)], 6, { seg: 5, side: [0, 0, 1] }), "#F7A040"], [TU([[0, 0, -.18], [0, -.08, -.32]], t => [.006, .05*(1 - t*.4)], 6, { seg: 5, side: [0, 0, 1] }), "#F7A040"]]));
  return rig(root, ["idle", "swim"], R, (t, dt, W) => { const f = 2 + W.swim*5, a = .25 + W.swim*.25;
    tail.rotation.y = S(t*f)*a; body.rotation.y = -S(t*f - .6)*a*.25; body.position.z = W.swim*S(t*.5)*.2; body.position.y = .12 + S(t*1.3)*.01; });
});

/* ---------- toads ---------- */
function toad(o){
  INK.w = o.ink;
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], o.scale), R = { lids: [], seed: o.seed || 0 }, P = [], c = o.cols; // skin, belly, mark, eye
  const skin = c[0];
  P.push([E([0, 3.8, -1.0], 5.0, 3.6, 5.0, 26, 18), skin]);
  P.push([E([0, 2.0, 2.0], 4.0, 1.8, 3.2, 22, 14), c[1]]); // chest/throat
  for (const s of [-1, 1]){
    // hind leg folded: thigh, shin, big webbed foot
    P.push([E([s*4.2, 2.3, -2.6], 2.1, 2.1, 3.3, 16, 12), c[0]]);
    P.push([limb([[s*5.0, 1.2, -4.4], [s*5.6, .8, -2.4], [s*5.6, .6, -.6]], [1.0, .8, .7], { rad: 12, seg: 8 }), c[0]]);
    P.push([E([s*5.7, .3, .5], 1.2, .3, 1.8, 12, 6), c[0]]);
    for (let k = 0; k < 4; k++){ const a = (k - 1.5)*.32, b = [s*(5.7 + S(a)*2.4), .25, .6 + CO(a)*2.2]; P.push([limb([[s*5.7, .3, .8], b], [.32, .22], { rad: 8, seg: 4 }), c[0]]); P.push([E(b, .38, .22, .38, 8, 6), c[0]]); }
    // front arm
    P.push([limb([[s*3.4, 3.2, 2.4], [s*3.9, 1.8, 3.2], [s*4.0, .5, 3.6]], [1.0, .85, .7], { rad: 12, seg: 8 }), c[0]]);
    P.push([E([s*4.0, .35, 3.9], 1.0, .35, 1.0, 12, 6), c[0]]);
    for (let k = 0; k < 4; k++){ const a = (k - 1.5)*.42 + s*.15, b = [s*4.0 + S(a)*1.8, .25, 3.9 + CO(a)*1.6]; P.push([limb([[s*4.0, .35, 4.0], b], [.28, .2], { rad: 8, seg: 4 }), c[0]]); P.push([E(b, .34, .2, .34, 8, 6), c[0]]); }
    // back warts / markings
    for (let k = 0; k < 6; k++){ const d = [s*(.35 + (k*.37 % .5)), .8 - (k*.13), -.3 - (k*.21 % .6)]; P.push([E(onE(5.0, 3.6, 5.0, d, .99, [0, 3.8, -1.0]), .35 + (k % 3)*.12, .2, .35 + (k % 2)*.1, 8, 6), c[2]]); }
  }
  if (o.extra) o.extra(P, R, body);
  body.add(M(P));
  // head (wide, flat) — separate so it can look and the jaw can open
  const hg = G(body, [0, 5.2, 1.6]); R.head = hg; const H = [], F = [], hr = [4.6, 2.5, 3.6];
  H.push([E([0, 0, 0], ...hr, 26, 16), c[0]]);
  for (const s of [-1, 1]){
    const ec = [s*2.55, 2.0, 1.7];
    H.push([E(ec, 1.45, 1.3, 1.4, 16, 12), c[0]]); // eye bump
    eye(H, F, R.lids, hg, onE(1.45, 1.3, 1.4, [s*.3, .2, .93], .86, ec), [-.15, s*.32, s*.05], 1.0, o.eyeH || .75, { iris: c[3], sclera: o.sclera || "#FFFFFF", hslit: true, ir: .7, irx: 1.15, slitW: .12, lid: c[0], look: [0, -.1] });
    // markings: around the eye and a sweep down the cheek
    const ring = []; for (let k = 0; k <= 12; k++){ const a = k/12*Math.PI*1.25 - .2; ring.push(add3(ec, [s*CO(a)*1.5, S(a)*1.3 + .1, .55 - S(a)*.3])); }
    H.push([TU(ring, t => [.28*(1 - Math.abs(t - .5)) + .08, .1], 6, { seg: 22, side: [0, 0, 1] }), c[2]]);
    H.push([TU([[s*1.2, .9, 3.0], [s*2.6, .4, 2.6], [s*3.9, -.3, 1.7], [s*4.4, -1.1, .2]].map(p => onE(...hr, p, 1.01)), t => [.32*(1 - t*.5), .1], 6, { seg: 14, side: [0, 0, 1] }), c[2]]);
  }
  // mouth line (wide smile) + lower lip
  const ml = []; for (let k = 0; k <= 16; k++){ const a = (k/16 - .5)*2.7; ml.push(onE(...hr, [S(a), -.18 + Math.abs(S(a))*.12, CO(a)], 1.01)); }
  H.push([TU(ml, () => [.13, .13], 6, { seg: 30 }), o.lip || c[2]]);
  if (o.headExtra) o.headExtra(H, F, hg, R);
  hg.add(M(H)); hg.add(M(F, INK.w*.4));
  const jaw = G(hg, [0, -1.2, -.2]); R.jaw = jaw;
  jaw.add(M([[E([0, -.2, .2], 4.3, 1.1, 3.4, 22, 10), c[1]], [E([0, .4, .5], 3.6, .5, 2.8, 16, 8), "#C8506A"]]));
  R.smoke = []; for (let k = 0; k < 4; k++){ const sp = FX.sprite(FX.smokeTex(), "#E8E4F0", 2.5, false); sp.material.opacity = .7; sp.visible = false; hg.add(sp); R.smoke.push(sp); }
  return rig(root, o.acts, R, (t, dt, W) => {
    const br = S(t*1.4);
    hg.position.y = 5.2 + br*.05; jaw.rotation.x = .02 + Math.max(0, S(t*1.4))*.04 + (W.roar || 0)*.55 + (W.talk || 0)*Math.max(0, S(t*9))*.3;
    hg.rotation.set(-(W.roar || 0)*.25, S(t*.35)*.18*W.idle, 0);
    const jp = W.jump || 0, ph = (t*1.2) % 1, h = jp*Math.max(0, S(ph*Math.PI*2))*(o.jumpH || 3);
    body.position.y = h; body.scale.y = o.scale*(1 - jp*Math.max(0, -S(ph*Math.PI*2))*.15);
    R.smoke.forEach((sp, k) => { const q = ((t*.4 + k/4) % 1); sp.visible = (W.pipe || 0) > .2 && !!o.pipeTip; if (o.pipeTip){ sp.position.set(o.pipeTip[0] + q*.8, o.pipeTip[1] + .8 + q*4, o.pipeTip[2] + q*.5); sp.scale.setScalar((1.2 + q*3)*(W.pipe || 0)); sp.material.opacity = .75*(1 - q); } });
  });
}
defA("gamabunta", { name: "Gamabunta", role: "Chief Toad of Mount Myoboku. Gruff, pipe-smoking, carries a sword the size of a bridge.", palette: ["#D2462A", "#2E4E9A", "#F2C230", "#3050A0", "#E8D8B0", "#6A4A2A"],
  actions: ["idle", "pipe", "jump", "roar"], does: "Answers Naruto's summons with a puff of smoke and complains about being called for small jobs.", size: "34×36×26 m" }, () =>
  toad({ scale: 2.4, ink: .02, seed: .9, cols: ["#D2462A", "#E8754A", "#2C4A98", "#F2C230"], acts: ["idle", "pipe", "jump", "roar"], pipeTip: [8.3, 1.9, 6.9], jumpH: 9,
    extra: (P) => {
      // blue haori over the back with a fur collar
      const hao = new THREE.SphereGeometry(1, 30, 16, Math.PI*.62, Math.PI*1.76, .05, 1.95); X(hao, [0, 3.8, -1.0], 0, [5.25, 3.95, 5.25]);
      P.push([hao, "#2F4FA0"]);
      for (const s of [-1, 1]){ const pts = []; for (let k = 0; k <= 10; k++){ const th = .1 + k/10*1.85, ph = s > 0 ? Math.PI*.62 : Math.PI*2.38;
          pts.push([-CO(ph)*S(th)*5.35, 3.8 + CO(th)*4.05, -1.0 + S(ph)*S(th)*5.35]); }
        P.push([TU(pts, t => [.75 - t*.2, .55 - t*.15], 10, { seg: 20 }), "#E8D8B0"]);
      }
      // kanji-like emblem block on the back
      // dosu (short sword) slung across the back-right
      const sa = [5.25, 2.6, -5.8], sb = [5.75, 3.3, 1.2];
      P.push([limb([sa, mid(sa, sb), sb], [.42, .45, .42], { rad: 10, seg: 10 }), "#4A3428"]);
      for (const k of [.15, .45, .8]) P.push([X(new THREE.TorusGeometry(.47, .1, 6, 14), mid(sa, sb, k), [Math.PI/2 - .1, .07, 0]), "#C8A050"]);
      P.push([X(new THREE.CylinderGeometry(.85, .85, .22, 16), [5.78, 3.34, 1.4], [Math.PI/2 - .1, .07, 0]), "#C8A050"]);
      P.push([limb([[5.8, 3.36, 1.5], [5.95, 3.6, 3.6]], [.34, .3], { rad: 8, seg: 6 }), (v) => (Math.sin(v.z*7) > 0 ? "#2A2A34" : "#E8E4D8")]);
    },
    headExtra: (H, F, hg) => { // scar over the left eye, kiseru pipe
      H.push([TU([[-.4, .7, .9], [-.3, .2, 1.0], [-.15, -.4, .9]].map(p => onE(1.45, 1.3, 1.4, p, 1.02, [-2.55, 2.0, 1.7])), () => [.09, .09], 5, { seg: 8 }), "#7A1A14"]);
      const a = [3.6, -1.1, 2.4], b = [6.6, .3, 5.6], tip = [8.3, 1.2, 6.9];
      H.push([limb([a, b], [.22, .2], { rad: 8, seg: 8 }), "#5A3A26"]);
      H.push([limb([b, mid(b, tip, .6)], [.24, .24], { rad: 8, seg: 4 }), "#C8A050"]);
      H.push([X(new THREE.CylinderGeometry(.55, .35, .9, 12), tip), "#C8A050"]); H.push([X(new THREE.CylinderGeometry(.42, .42, .05, 12), add3(tip, [0, .46, 0])), "#3A2A20"]);
    } }), 1.2);
defA("gamakichi", { name: "Gamakichi", role: "Gamabunta's son. A cheeky little orange toad who loves snacks.", palette: ["#F28A2A", "#F8B868", "#3A4A9A", "#F2C230", "#FFFFFF", "#C8506A"],
  actions: ["idle", "jump", "talk"], does: "Hops onto Naruto's head and demands sweets.", size: "0.5×0.5×0.45 m" }, () =>
  toad({ scale: .045, ink: .0013, seed: 2.2, cols: ["#F28A2A", "#F8C27A", "#3A4A9A", "#F2C230"], acts: ["idle", "jump", "talk"], eyeH: .85, jumpH: .35,
    headExtra: (H) => { for (const s of [-1, 1]) H.push([E([s*3.2, -.7, 2.5], .8, .5, .3, 10, 6), "#F6A0A0"]); } }), .7);

/* ---------- slugs: Katsuyu (and Saiken uses the same body) ---------- */
function slugBody(parent, o){ // chain lying along +z, cross-section flat-bottomed
  const len = o.len, segs = [len*.22, len*.22, len*.2, len*.18, len*.18];
  const c = chain(parent, [0, o.h, -len*.5], [0, 0, 1], [0, 1, 0], { segs, col: o.col, r: s => o.r*(.45 + .75*S(Math.PI*Math.pow(s, .8)))*(s > .86 ? Math.sqrt(Math.max(0, 1 - Math.pow((s - .86)/.14, 2))) : 1) + o.r*.02, wx: 1.15, wy: .8, rad: 24, seg: 48, ph: 0,
    extra: o.extra, curl: [0, 0, 0, -.05, -.25] });
  return c;
}
defA("katsuyu", { name: "Katsuyu", role: "Tsunade's healing slug (a small split-off piece). Polite and gentle.", palette: ["#F2F4FA", "#5C8ED8", "#9AB8EC", "#2A2A34", "#E8EEF8", "#3A6AB8"],
  actions: ["idle", "walk", "heal"], does: "Splits into tiny slugs that heal the injured after village emergencies.", size: "0.3×0.9×0.35 m" }, () => {
  INK.w = .0012;
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], .2), R = { lids: [], seed: 1 };
  const col = v => (Math.abs(Math.abs(v.x) - .45) < .14 && v.z > .2 ? "#5C8ED8" : (v.z < -.35 ? "#DDE6F6" : "#F2F4FA"));
  R.slug = slugBody(body, { len: 4.2, r: 1.0, h: .82, col,
    extra: (add, total) => { for (const s of [-1, 1]){ const b = [s*.35, total*.86, .5], t = [s*.6, total*.93, 1.9];
      add(limb([b, t], [.17, .11], { rad: 8, seg: 6 }), "#F2F4FA"); add(E(t, .26, .26, .26, 12, 10), "#FFFFFF"); add(E(add3(t, [0, .17, .08]), .14, .16, .14, 10, 8), "#2A2A34");
      add(E(add3(t, [s*-.04, .27, .16]), .05, .05, .04, 6, 5), "#FFFFFF"); }
      add(TU([[-.3, total*.99, -.05], [0, total*1.0, -.15], [.3, total*.99, -.05]], () => [.04, .04], 5, { seg: 6 }), "#3A6AB8"); } });
  R.heal = glowBall(body, [0, 2.4, 1.5], "#7CFFB0", 2.2);
  return rig(root, ["idle", "walk", "heal"], R, (t, dt, W) => { const f = 1.5 + W.walk*3;
    R.slug.joints.forEach((j, i) => { const r = j.userData.r0; j.rotation.x = r.x + S(t*f - i*1.1)*(.03 + W.walk*.06); j.rotation.z = S(t*.7 + i*.8)*.04; });
    R.slug.joints[4].rotation.x += -W.heal*.35; body.position.z = W.walk*((t*.15) % .5); pulse(R.heal, W.heal, t); });
});

/* ==================================================================================
   TAILED BEASTS 1–8
================================================================================== */
const flame = (P, a, b, w, cols, o = {}) => { // layered flame lick: dark outer, light inner tongue
  P.push([spike(a, b, w, Object.assign({ flat: .45, p: .8, bend: o.bend || [0, 0, 0], side: o.side }, o)), cols[0]]);
  P.push([spike(add3(a, o.inOff || [0, 0, 0]), mid(a, b, .72), w*.62, Object.assign({ flat: .5, p: .8, bend: (o.bend || [0, 0, 0]).map(v => v*.6), side: o.side }, o)), cols[1]]);
};
const stdTick = (R, body, o = {}) => (t, dt, W) => { // shared idle/roar/bijuudama/walk for upright beasts
  const br = S(t*1.2);
  body.position.y = br*.05*(o.k || 1) - (W.roar || 0)*.15 + (W.walk ? Math.abs(S(t*2.4))*.25*W.walk : 0);
  body.rotation.z = (W.walk || 0)*S(t*2.4)*.05; body.rotation.x = (W.roar || 0)*.06;
  if (R.head){ R.head.rotation.x = (o.hx || 0) + br*.02 - (W.roar || 0)*.3 - (W.bijuudama || 0)*.12; R.head.rotation.y = S(t*.37)*.25*(W.idle || 0); }
  if (R.jaw) R.jaw.rotation.x = .02 + (W.roar || 0)*(o.jawOpen || .5)*(1 + S(t*18)*.06) + (W.bijuudama || 0)*.4 + (W.lava || 0)*.45;
  if (R.legs) R.legs.forEach((L, i) => { const p = t*2.4 + (i ? Math.PI : 0); L.up.rotation.x = S(p)*.35*(W.walk || 0); L.lo.rotation.x = Math.max(0, -CO(p))*.5*(W.walk || 0); });
  if (R.arms) R.arms.forEach((A, i) => { A.rotation.x = -(W.roar || 0)*.5 + S(t*2.4 + (i ? 0 : Math.PI))*.3*(W.walk || 0); A.rotation.z = (i ? 1 : -1)*(W.roar || 0)*.35; });
  (R.tails || []).forEach((c, i) => swayChain(c, t, (o.tailAmp || .07) + (W.roar || 0)*.05, .9 + i*.09));
  if (R.ball) pulse(R.ball, W.bijuudama || 0, t);
  if (R.lava) pulse(R.lava, W.lava || 0, t);
};
// arm group helper: shoulder pivot, geometry in body space translated
const armG = (parent, sh, parts) => { const g = G(parent, sh); const Q = parts.map(([geo, c]) => [geo.translate(-sh[0], -sh[1], -sh[2]), c]); g.add(M(Q)); return g; };

defB("shukaku", { name: "Shukaku (One-Tail)", role: "The sand tanuki. Loud, manic, loves a fight.", palette: ["#D8BE88", "#3A4A9A", "#F0D9A8", "#1E1A22", "#E8C040", "#8A6A40"],
  actions: ["idle", "roar", "bijuudama", "walk"], does: "Rumbles up out of the desert in a storm of sand and cackles.", size: "30×34×42 m" }, () => {
  INK.w = .022;
  const SD = "#D8BE88", IN = "#34449A", SD2 = "#EAD3A2", CL = "#3A3040";
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 3.4), R = { lids: [], seed: .8, arms: [], legs: [] };
  const pat = (v) => { const a = Math.atan2(v.x, v.z), y = v.y; return (S(y*1.7 + 2.0*S(a*2 + y*.3)) > .8 || (Math.abs(a) < .25 && S(y*3) > .7 && v.z > 0)) ? IN : SD; };
  const P = [];
  P.push([bodyY([[1.6, 2.4, 2.3], [3.4, 3.5, 3.3, 0, .2], [5.4, 3.8, 3.6, 0, .4], [7.4, 3.1, 2.9, 0, .2], [9.0, 2.2, 2.1]], 48, { top: .8, bot: .9, dense: .12 }), pat]);
  P.push([E([0, 4.6, 2.4], 2.6, 2.6, 1.5, 18, 12), SD2]); // pale belly
  for (const s of [-1, 1]){
    R.legs.push((() => { const up = G(body, [s*1.9, 2.4, 0]); up.add(M([[limb([[0, .2, 0], [s*.3, -1.0, .3]], [1.35, 1.1], { rad: 12, seg: 6 }), pat]]));
      const lo = G(up, [s*.3, -1.0, .3]); lo.add(M([[limb([[0, 0, 0], [0, -.9, .3]], [1.1, .95], { rad: 12, seg: 4 }), pat], [E([0, -1.1, .9], 1.1, .45, 1.6, 12, 8), SD],
        ...[-1, 0, 1].map(k => [spike([k*.55, -1.15, 2.2], [k*.6, -1.4, 2.9], .2, { rad: 5 }), CL])])); return { up, lo }; })());
    R.arms.push(armG(body, [s*3.0, 7.6, .2], [[E([s*3.0, 7.6, .2], 1.3, 1.3, 1.3, 12, 10), pat], [limb([[s*3.0, 7.6, .2], [s*4.4, 6.4, 1.0], [s*5.2, 5.2, 2.4]], [1.1, .9, .75], { rad: 12, seg: 10 }), pat],
      [E([s*5.4, 4.9, 2.9], .9, .8, .9, 12, 8), SD], ...[-1, 0, 1].map(k => [spike([s*5.5 + k*.4, 4.6, 3.5], [s*5.6 + k*.5, 4.1, 4.3], .2, { rad: 5, bend: [0, -.1, 0] }), CL])]));
  }
  body.add(M(P));
  const head = G(body, [0, 10.3, .5]); R.head = head; const H = [], F = [], hr = [2.5, 2.1, 2.2];
  H.push([E([0, 0, 0], ...hr, 24, 16), (v) => (Math.abs(v.x) < .35 && v.y > .5 ? IN : SD)]);
  H.push([bodyZ([[.8, -.5, 1.3, .9], [1.8, -.6, 1.0, .7], [2.4, -.6, .7, .5]], 16, { top: .3 }), SD2]);
  H.push([E([0, -.25, 2.75], .3, .22, .2, 10, 8), "#2A2230"]);
  for (const s of [-1, 1]){
    const ec = onE(...hr, [s*.62, .32, .72], .97);
    eye(H, F, R.lids, head, ec, [-.05, s*.62, -s*.15], .62, .5, { sclera: "#1E1A2A", iris: "#F2C83A", ir: .34, pupil: "#1E1A2A", lid: SD });
    const ring = []; for (let k = 0; k <= 14; k++){ const a = k/14*P2; ring.push(onE(...hr, [s*.62 + CO(a)*.36, .32 + S(a)*.3, .72], 1.02)); }
    H.push([TU(ring, () => [.12, .06], 6, { seg: 28, side: [0, 0, 1] }), IN]);
    H.push([TU([[s*.4, .9, .9], [s*1.2, .8, .4], [s*1.7, .3, -.2]].map(p => onE(...hr, p, 1.02)), t => [.12*(1 - t*.5), .06], 6, { seg: 10 }), IN]);
    // ears
    const eb = [s*1.4, 1.5, -.3]; H.push([spike(eb, [s*2.1, 3.0, -.6], .75, { flat: .45, bend: [s*.1, 0, .2], side: [0, 0, 1] }), SD]); H.push([spike(add3(eb, [0, .2, .2]), [s*1.95, 2.6, -.4], .4, { flat: .3, side: [0, 0, 1] }), IN]);
    // jagged teeth along the wide mouth
    for (let k = 0; k < 7; k++){ const z = .9 + k*.27, rx = lerpA([1.3, 1.2, 1.1, .98, .86, .74, .62], k/6);
      H.push([spike([s*rx, -1.12, z], [s*rx*.96, -1.55 - (k % 2)*.15, z + .05], .14, { rad: 4, seg: 2 }), "#FFFFFF"]); }
  }
  H.push([TU(Array.from({ length: 15 }, (_, k) => { const a = (k/14 - .5)*2.4; return onE(...hr, [S(a), -.62, CO(a)*1.0], 1.0, [0, 0, .3]); }), () => [.1, .1], 5, { seg: 28 }), "#2A2230"]);
  head.add(M(H)); head.add(M(F, INK.w*.35));
  const jaw = G(head, [0, -1.25, .3]); R.jaw = jaw;
  jaw.add(M([[bodyZ([[-.2, -.25, 1.7, .5], [1.2, -.3, 1.2, .45], [2.0, -.25, .7, .3]], 16, { top: .2, bot: .3 }), SD2], [E([0, .1, 1.0], 1.2, .15, 1.0, 12, 6), "#7A2030"]]));
  R.ball = glowBall(head, [0, -.9, 4.4], "#C9A0FF", 5, "#1A0820");
  R.tails = [chain(body, [0, 2.8, -2.8], [0, .45, -1], [0, 1, .3], { segs: [3, 3, 3, 2.8, 2.4], curl: [0, .3, .35, .45, .5], rad: 22, seg: 90, ph: 0,
    col: (v) => ((S(v.y*1.4 + 1) > .55) ? IN : SD), r: s => 1.8*(.7 + .45*S(Math.PI*Math.pow(s, .7)))*(1 - Math.pow(s, 4)) + .05 })];
  return rig(root, ["idle", "roar", "bijuudama", "walk"], R, stdTick(R, body));
});

defB("matatabi", { name: "Matatabi (Two-Tails)", role: "The blue-flame cat. Polite, elegant, burns hotter than she looks.", palette: ["#2D48B8", "#59B8FF", "#BFE8FF", "#14205A", "#F2D23A", "#5ED07A"],
  actions: ["idle", "walk", "roar", "bijuudama"], does: "Prowls on silent paws wreathed in blue fire; purrs like a furnace.", size: "18×34×30 m" }, () => {
  const BL = "#2D48B8", DK = "#17246A", F1 = ["#3E8CF0", "#BFE8FF"], F2 = ["#2C5ED8", "#7FD0FF"];
  const r = quad({ scale: 17, ink: .022, col: BL, seed: .6, walkF: 2.4, walkA: .35, bob: 20, legCol: DK, legCol2: DK, dense: .1,
    body: [[-.85, .84, .29, .3], [-.45, .86, .35, .36], [.1, .84, .33, .35], [.55, .88, .33, .39], [.8, .94, .27, .33]],
    neck: [[[0, .96, .7], [0, 1.2, .88]], [.27, .25]],
    extra: (P) => { for (let i = 0; i < 9; i++){ const z = -.75 + i*.18, y = 1.15 + S(i*.5)*.02; flame(P, [0, y, z], [(i % 2 ? .06 : -.06), y + .3 + (i % 3)*.06, z - .3], .11, i % 2 ? F1 : F2, { bend: [0, .06, .1], side: [1, 0, 0] }); }
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++){ const z = -.6 + i*.3; flame(P, [s*.3, 1.0, z], [s*.5, 1.15 + (i % 2)*.06, z - .3], .1, F2, { bend: [0, .08, 0] }); } },
    legs: [{ at: [.19, .72, .62] }, { at: [-.19, .72, .62] }, { at: [.21, .76, -.65], thigh: 1.6, kz: .08 }, { at: [-.21, .76, -.65], thigh: 1.6, kz: .08 }],
    leg: { l1: .34, r: [.13, .1, .09], claws: 3, clawCol: "#BFE8FF", extraLo: (Q) => { for (const s of [-1, 1]) flame(Q, [s*.05, -.15, -.04], [s*.1, -.05, -.22], .035, F1, { bend: [0, .03, 0] }); } }, footCol: DK,
    head: { at: [0, 1.36, .98], s: 1.25, build: (hg, R) => petHead(hg, R, { col: BL, muzzleCol: BL, r: [.3, .26, .26], muzzle: [.08, .14, .1], my: .42, ears: "point", earIn: "#59B8FF", earH: 2.2, earX: 1.05, eyeW: .11, eyeH: .085, eyeDir: [.45, .14, .88], eyeYaw: .42, jaw: true, nose: DK,
      eyeOs: s => ({ iris: s > 0 ? "#F2D23A" : "#5ED07A", slit: true, slitW: .14, sclera: "#E8F4FF" }), tongue: "#7FD0FF",
      extra: (H) => { for (const s of [-1, 1]){ for (let k = 0; k < 3; k++) flame(H, [s*.24, -.05 - k*.07, .05], [s*(.48 - k*.03), -.02 - k*.1, -.15], .05, F1, { bend: [0, .05, 0] });
        flame(H, [s*.22, .55, -.08], [s*.34, .75, -.12], .05, F1, {}); H.push([TU([[s*.12, .28, .2], [s*.22, .2, .17], [s*.28, .1, .13]].map(p => onE(.3, .26, .26, p, 1.02)), () => [.012, .006], 5, { seg: 6 }), DK]); }
        for (let k = 0; k < 3; k++) flame(H, [(k - 1)*.08, .2, -.05], [(k - 1)*.12, .45, -.25], .05, F2, { bend: [0, .05, 0] }); } }) },
    tail: [-1, 1].map(s => ({ at: [s*.05, .92, -.9], dir: [s*.35, .7, -.65], curlDir: [s*.6, .4, 0], segs: [.3, .3, .28, .25], curl: [0, .3, .35, .4], col: BL, r: q => .075*(1 - q*.4) + .01, ph: s,
      extra: (add, total) => { for (let k = 0; k < 7; k++){ const y = total*(.25 + k*.11), sd = k % 2 ? 1 : -1; flame(add.P || (add.P = []), [sd*.04, y, 0], [sd*.12, y + .2, -.02], .045, k % 2 ? F1 : F2, {}); } add.P.forEach(([g, c]) => add(g, c));
        flame(add.Q = [], [0, total*.95, 0], [0, total*1.25, .02], .07, F1, {}); add.Q.forEach(([g, c]) => add(g, c)); } })),
    acts: ["idle", "walk", "roar", "bijuudama"],
    tick: (t, dt, W, R) => { R.jaw.rotation.x = W.roar*.6 + W.bijuudama*.45; R.head.rotation.x -= W.roar*.2; pulse(R.ball, W.bijuudama, t); } });
  r.R.ball = glowBall(r.R.head, [0, -.1, .75], "#7FB8FF", .5, "#0A1030");
  return r;
});

defB("isobu", { name: "Isobu (Three-Tails)", role: "The armoured turtle. Shy, gentle, spikes everywhere.", palette: ["#8E9C9A", "#D9D6C4", "#5E6E70", "#D02A2A", "#F2E4B0", "#3A4448"],
  actions: ["idle", "walk", "roar", "bijuudama"], does: "Sleeps in the lake looking like a spiky island.", size: "28×40×24 m" }, () => {
  INK.w = .022;
  const SH = "#8E9C9A", SH2 = "#6E7E80", SP = "#D9D6C4", SK = "#A9B6AE", CL = "#3A4448";
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 2.8), R = { lids: [], seed: 1.4, legs: [] }, P = [];
  P.push([E([0, 4.2, -.4], 5.6, 3.6, 6.4, 30, 18), (v) => (v.y < 3.0 ? SK : ((S(v.x*1.2)*S(v.z*1.1)) > .25 ? SH2 : SH))]);
  P.push([LO([{ c: [0, 3.0, -.4], rx: 5.9, rz: 6.7 }, { c: [0, 3.5, -.4], rx: 5.75, rz: 6.55 }], 30, {}), SH2]); // rim
  // spikes: big ring along the rim + random over the dome
  let sd = 7; const rnd = () => (sd = (sd*9301 + 49297) % 233280)/233280;
  for (let i = 0; i < 18; i++){ const a = i/18*P2, b = onE(5.8, 1, 6.6, [S(a), 0, CO(a)], 1, [0, 3.3, -.4]); P.push([spike(b, add3(b, [S(a)*2.4, 1.0 + rnd()*.8, CO(a)*2.4]), .7, { rad: 7, bend: [0, .4, 0] }), SP]); }
  for (let i = 0; i < 26; i++){ const a = rnd()*P2, e = .25 + rnd()*.65, d = [S(a)*CO(e), S(e), CO(a)*CO(e)], b = onE(5.6, 3.6, 6.4, d, .97, [0, 4.2, -.4]), L = 1.2 + rnd()*2.4;
    P.push([spike(b, add3(b, d.map(v => v*L)), .45 + L*.18, { rad: 7, bend: [0, .2, 0] }), rnd() > .3 ? SP : "#E8E2CC"]); }
  body.add(M(P));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) R.legs.push(mkLeg(body, [x*4.4, 3.2, z*3.6], { l1: 1.4, r: [1.5, 1.3, 1.25], col: SK, kz: .3, claws: 3, clawCol: CL, ink: INK.w }));
  R.legs.forEach((L, i) => L.ph = [0, Math.PI, Math.PI, 0][i]);
  const head = G(body, [0, 4.0, 7.0], [0, 0, 0], 1.3); R.head = head; const H = [], F = [];
  H.push([bodyZ([[-1.4, 0, 1.7, 1.5], [0, .1, 1.9, 1.6], [1.2, .0, 1.7, 1.35], [2.2, -.25, 1.2, .9]], 18, { top: .5, bot: .5 }), SK]);
  // armoured plate over the left eye + brow crest
  H.push([X(E([0, 0, 0], 1.15, .9, .35, 14, 10), [1.25, .65, .95], [0, .7, -.2]), SH]);
  for (let k = 0; k < 3; k++) H.push([spike([1.2 + k*.15, 1.2, .5 - k*.3], [1.7 + k*.4, 2.6 - k*.2, -.6 - k*.3], .35, { rad: 6 }), SP]);
  H.push([spike([-1.2, 1.2, .5], [-1.8, 2.5, -.6], .35, { rad: 6 }), SP]);
  for (let k = 0; k < 4; k++) H.push([spike([-.5 + k*.35, 1.6, -.2], [-.6 + k*.45, 2.9 + (k % 2)*.4, -1.2], .32, { rad: 6 }), SP]);
  eye(H, F, R.lids, head, [-1.05, .7, 1.05], [-.05, -.7, .1], .62, .5, { iris: "#D02A2A", sclera: "#F2E4B0", ir: .38, ring: "#F07A3A", lid: SK, look: [.2, 0] });
  for (const s of [-1, 1]) H.push([spike([s*.9, -.55, 2.0], [s*.85, -1.3, 2.2], .2, { rad: 5 }), "#FFFFFF"]);
  H.push([TU([[-1.5, -.45, .6], [0, -.6, 2.4], [1.5, -.45, .6]], () => [.1, .1], 5, { seg: 14 }), CL]);
  head.add(M(H)); head.add(M(F, INK.w*.35));
  const jaw = G(head, [0, -.7, .2]); R.jaw = jaw; jaw.add(M([[bodyZ([[-.8, -.3, 1.5, .5], [.8, -.35, 1.3, .45], [1.9, -.3, .8, .3]], 14, { top: .2, bot: .2 }), SK], [E([0, 0, .6], 1.0, .12, 1.0, 10, 6), "#7A2030"]]));
  R.ball = glowBall(head, [0, -.3, 4.4], "#B090FF", 5, "#100818");
  R.tails = [-1, 0, 1].map(s => chain(body, [s*1.6, 3.6, -6.2], [s*.6, .35, -1], [s*.5, 1, 0], { segs: [2.4, 2.4, 2.2, 2.0], curl: [0, .3, .35, .45], rad: 12, seg: 44, ph: s*1.3,
    col: (v) => (S(v.y*3.4) > .3 ? SH : SK), r: q => 1.15*(1 - q*.65)*(1 + .1*S(q*44)) + .08,
    extra: (add, total) => { for (const k of [-1, 0, 1]) add(spike([0, total - .4, 0], [k*1.6, total + 1.4 - Math.abs(k)*.5, 0], .7, { flat: .3, side: [0, 0, 1], bend: [0, .2, 0] }), k ? SH : SK); } }));
  return rig(root, ["idle", "walk", "roar", "bijuudama"], R, (t, dt, W) => {
    const br = S(t*1.1); body.position.y = br*.04 + W.walk*Math.abs(S(t*2))*.15;
    walkLegs(R.legs, t, W.walk, 2, .3);
    head.rotation.set(-W.roar*.3 - W.bijuudama*.1 + br*.02, S(t*.33)*.25*W.idle, 0); jaw.rotation.x = .03 + W.roar*.5 + W.bijuudama*.4;
    R.tails.forEach((c, i) => swayChain(c, t, .08, .8 + i*.1)); pulse(R.ball, W.bijuudama, t); });
});

defB("songoku", { name: "Son Goku (Four-Tails)", role: "The lava ape. Proud warrior, hates being called a 'Four-Tails'.", palette: ["#B8352A", "#F2EEE4", "#E6B08A", "#F28A1E", "#5ED07A", "#5A1A14"],
  actions: ["idle", "roar", "lava", "bijuudama", "walk"], does: "Pounds his chest on the mountain ridge and spits molten rock.", size: "30×28×40 m" }, () => {
  INK.w = .022;
  const RD = "#B8352A", RD2 = "#D04A34", FC = "#E6B08A", HN = "#F2EEE4", CL = "#3A2420";
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 3.0), R = { lids: [], seed: 2.6, arms: [], legs: [] }, P = [];
  P.push([limb([[0, 5.6, -2.2], [0, 7.0, -1.4], [0, 9.0, -.2], [0, 10.7, .7], [0, 11.5, 1.2]], [2.4, 2.8, 3.3, 3.0, 2.0], { wy: .85, side: [1, 0, 0], rad: 20, seg: 16 }), RD]);
  P.push([E([0, 8.8, 1.4], 2.5, 2.0, 1.4, 16, 12), RD2]); // pecs
  for (let i = 0; i < 13; i++){ const a = (i/12 - .5)*3.0; P.push([spike([S(a)*2.3, 11.3, .9 + CO(a)*1.0], [S(a)*3.0, 10.1 - (i % 2)*.3, 1.4 + CO(a)*1.4], .55, { flat: .45, bend: [0, .3, .2], side: [CO(a), 0, -S(a)] }), i % 2 ? RD : RD2]); } // mane
  for (let i = 0; i < 6; i++) P.push([spike([0, 11.8 - i*.9, -.6 - i*.5], [0, 12.6 - i*.9, -1.7 - i*.55], .5, { flat: .4, side: [1, 0, 0] }), RD]);
  for (const s of [-1, 1]){
    const lg = { up: G(body, [s*2.0, 5.6, -2.0]) }; lg.up.add(M([[E([0, -.4, .2], 1.7, 1.9, 1.8, 14, 10), RD], [limb([[0, 0, 0], [s*.7, -2.3, 1.2]], [1.4, 1.05], { rad: 12, seg: 6 }), RD], [E([s*.7, -2.3, 1.2], 1.12, 1.12, 1.12, 12, 8), RD]]));
    lg.lo = G(lg.up, [s*.7, -2.3, 1.2]); lg.lo.add(M([[limb([[0, 0, 0], [0, -2.3, -.9]], [1.05, .8], { rad: 12, seg: 6 }), RD], [E([0, -2.85, -.3], 1.0, .55, 1.7, 12, 8), FC],
      ...[-1, 0, 1].map(k => [E([k*.55, -2.95, 1.25], .32, .32, .45, 8, 6), FC])])); R.legs.push(lg);
    R.arms.push(armG(body, [s*3.6, 10.6, .6], [[E([s*3.6, 10.6, .6], 1.9, 1.7, 1.8, 14, 10), RD], [limb([[s*3.8, 10.4, .6], [s*5.4, 7.0, 1.2], [s*5.6, 5.8, 1.5]], [1.6, 1.3, 1.15], { rad: 14, seg: 10 }), RD],
      [limb([[s*5.6, 5.8, 1.5], [s*5.4, 3.4, 2.4], [s*5.1, 1.6, 2.9]], [1.15, 1.0, .9], { rad: 14, seg: 10 }), RD],
      [X(TK.rbox(1.0, 1.0, 1.0, .45, 2), [s*5.1, 1.0, 3.0], 0, [1.9, 1.5, 1.8]), FC],
      [LO([{ c: [s*5.3, 3.6, 2.3], rx: 1.2, rz: 1.15 }, { c: [s*5.2, 2.6, 2.6], rx: 1.12, rz: 1.08 }], 16, {}), HN],
      ...[0, 1, 2].map(k => [spike([s*(5.9 + k*.05), 6.8 - k*.5, .9], [s*(7.0 + k*.2), 6.2 - k*.6, -.4], .5, { flat: .45, bend: [0, .3, 0] }), RD])]));
  }
  body.add(M(P));
  const head = G(body, [0, 12.2, 2.2]); R.head = head; const H = [], F = [], hr = [1.7, 1.6, 1.55];
  H.push([E([0, 0, 0], ...hr, 22, 16), RD]);
  H.push([E([0, -.5, 1.0], 1.35, 1.1, .9, 16, 12), FC]); // face
  H.push([bodyZ([[.9, -.9, 1.2, .8], [1.6, -1.0, 1.0, .65]], 16, { top: .35 }), FC]);
  for (const s of [-1, 1]) H.push([E([s*.35, -.75, 2.2], .16, .1, .08, 8, 6), "#5A2A20"]);
  H.push([X(E([0, 0, 0], 1.45, .32, .5, 16, 8), [0, .25, 1.3], [-.2, 0, 0]), RD]); // brow ridge
  for (const s of [-1, 1]){
    eye(H, F, R.lids, head, [s*.58, -.05, 1.62], [-.05, s*.35, -s*.12], .42, .26, { iris: "#5ED07A", sclera: "#F6E7A8", ir: .22, lid: FC });
    // white horns sweeping back
    const hb = [s*1.0, 1.0, .1], h1 = [s*2.0, 1.9, -.4], h2 = [s*2.4, 3.2, -1.6];
    H.push([TU([hb, h1, h2], t => [.55*(1 - t*.95), .55*(1 - t*.95)], 10, { seg: 12 }), HN]);
    for (let k = 0; k < 3; k++) H.push([spike([s*1.4, .3 - k*.35, .2], [s*2.4, -.1 - k*.4, -.6], .4, { flat: .45, bend: [0, .2, 0] }), RD]);
  }
  for (let k = 0; k < 5; k++) H.push([spike([(k - 2)*.4, 1.4, -.2], [(k - 2)*.6, 2.4 + (k % 2)*.3, -1.0], .35, { flat: .45, bend: [0, .2, 0] }), RD]);
  head.add(M(H)); head.add(M(F, INK.w*.35));
  const jaw = G(head, [0, -1.25, .9]); R.jaw = jaw;
  jaw.add(M([[bodyZ([[-.3, -.25, 1.1, .45], [.8, -.3, .95, .4]], 14, { top: .2, bot: .3 }), FC], [E([0, .12, .3], .8, .15, .55, 12, 6), "#F25A1E"],
    ...[-1, 1].map(s => [spike([s*.65, -.05, 1.0], [s*.62, .45, 1.05], .14, { rad: 5 }), "#FFFFFF"])]));
  R.lava = glowBall(head, [0, -1.4, 3.2], "#FF7A1E", 4.5, "#FFC23A"); R.ball = glowBall(head, [0, -1.0, 4.5], "#C080FF", 5, "#1A0820");
  R.tails = [0, 1, 2, 3].map(i => { const a = (i/3 - .5)*1.6; return chain(body, [S(a)*.6, 5.8, -3.6], [S(a)*1.0, .3, -.9], [S(a)*.5, 1, .2], { segs: [2.8, 2.8, 2.6, 2.4, 2.2], curl: [0, .35, .4, .45, .5], rad: 14, seg: 50, ph: i*1.7,
    col: RD, r: q => .75*(.8 + .3*S(Math.PI*q))*(1 - Math.pow(q, 3)) + .08,
    extra: (add, total) => { for (let k = 0; k < 3; k++){ const y = total*(.3 + k*.22), sd = k % 2 ? 1 : -1; add(spike([sd*.5, y, 0], [sd*1.3, y + 1.0, 0], .3, { flat: .45, side: [0, 0, 1] }), RD); } } }); });
  return rig(root, ["idle", "roar", "lava", "bijuudama", "walk"], R, stdTick(R, body, { jawOpen: .55 }));
});

defB("kokuo", { name: "Kokuo (Five-Tails)", role: "The horse-dolphin. Calm, dignified, gallops through steam.", palette: ["#F2F0EA", "#D9DCE4", "#D04A50", "#E8DCC0", "#3A2A30", "#9AA0B0"],
  actions: ["idle", "walk", "roar", "bijuudama"], does: "Charges through the hot springs in a cloud of boiling steam.", size: "16×36×34 m" }, () => {
  const WH = "#F2F0EA", GR = "#D6D9E2", RM = "#D04A50", HN = "#E8DCC0";
  const r = quad({ scale: 14, ink: .022, col: WH, seed: 1.9, walkF: 2.6, walkA: .4, bob: 20, dense: .1,
    body: [[-.75, 1.45, .3, .36], [-.4, 1.48, .37, .43], [.1, 1.45, .35, .43], [.5, 1.52, .35, .46], [.75, 1.6, .27, .38]],
    neck: [[[0, 1.62, .66], [0, 1.95, .88], [0, 2.25, 1.0]], [.32, .25, .2]],
    legs: [{ at: [.2, 1.25, .55] }, { at: [-.2, 1.25, .55] }, { at: [.21, 1.3, -.58], thigh: 1.5, kz: .1 }, { at: [-.21, 1.3, -.58], thigh: 1.5, kz: .1 }],
    leg: { l1: .55, r: [.15, .11, .1], foot: "hoof", footCol: GR },
    head: { at: [0, 2.36, 1.12], rot: [.55, 0, 0], s: 1.45, build: (hg, R) => petHead(hg, R, { col: WH, r: [.2, .2, .22], muzzle: [.36, .15, .14], my: .22, nose: GR, iris: "#3A2A30", eyeW: .07, eyeH: .06, eyeDir: [.62, .3, .72], eyeYaw: .75, eyeO: { sclera: "#FFFFFF" }, jaw: true,
      extra: (H) => { for (const s of [-1, 1]){
        H.push([TU([[s*.06, .14, .14], [s*.17, .1, .17], [s*.2, -.02, .12], [s*.12, -.12, .3], [s*.08, -.18, .48]].map(p => onE(.2, .2, .22, p, 1.03)), t => [.02*(1 - t*.4), .008], 5, { seg: 12 }), RM]);
        H.push([TU([[s*.08, .16, -.02], [s*.22, .32, -.12], [s*.3, .38, -.3]], t => [.05*(1 - t*.95), .05*(1 - t*.95)], 8, { seg: 8 }), HN]);
        H.push([TU([[s*.13, .1, -.08], [s*.3, .15, -.2], [s*.42, .1, -.38]], t => [.04*(1 - t*.95), .04*(1 - t*.95)], 8, { seg: 8 }), HN]); }
        H.push([TU([[0, .2, .1], [0, .32, -.02], [0, .36, -.18]], t => [.035*(1 - t*.95), .035*(1 - t*.95)], 8, { seg: 8 }), HN]); } }) },
    tail: [0, 1, 2, 3, 4].map(i => { const a = (i/4 - .5)*1.9; return { at: [S(a)*.05, 1.62, -.82], dir: [S(a)*.9, .35 + CO(a)*.3, -.8], curlDir: [S(a), .7, 0], segs: [.4, .4, .38, .35], curl: [0, .3, .35, .4], col: WH, ph: i*1.3,
      r: q => .085*(1 + .5*S(Math.PI*q))*(1 - Math.pow(q, 3)) + .01, extra: (add, total) => { for (const k of [-1, 1]) add(spike([0, total - .05, 0], [k*.2, total + .12, -.04], .07, { flat: .25, side: [0, 0, 1], bend: [0, .03, 0] }), GR); } }; }),
    acts: ["idle", "walk", "roar", "bijuudama"],
    tick: (t, dt, W, R) => { R.jaw.rotation.x = W.roar*.55 + W.bijuudama*.4; R.neck.rotation.x -= W.roar*.35; pulse(R.ball, W.bijuudama, t); } });
  r.R.ball = glowBall(r.R.head, [0, -.1, .85], "#C0A0FF", .55, "#100818");
  return r;
});

defB("saiken", { name: "Saiken (Six-Tails)", role: "The slug beast. Gentle, polite, oozes corrosive bubbles.", palette: ["#E6ECE4", "#C9D6CC", "#C8506A", "#F2C23A", "#9FD8F0", "#7A8A80"],
  actions: ["idle", "walk", "bubbles", "bijuudama"], does: "Wallows in the marsh blowing soap-like bubbles that melt rock.", size: "20×40×26 m" }, () => {
  INK.w = .022;
  const WH = "#E6ECE4", WH2 = "#CAD6CC", root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 3.0), R = { lids: [], seed: 2 };
  const col = v => (v.z < -.6 ? WH2 : WH);
  R.slug = chain(body, [0, 2.0, -6], [0, 0, 1], [0, 1, 0], { segs: [2.4, 2.4, 2.4, 2.3, 2.2], col, ph: 0, rad: 22, seg: 60, wx: 1.1, wy: .85, curl: [0, .05, .18, .28, .12],
    r: q => 2.4*(.55 + .55*S(Math.PI*Math.pow(q, .8)))*(q > .88 ? Math.sqrt(Math.max(0, 1 - Math.pow((q - .88)/.12, 2))) : 1) + .05,
    extra: (add, total) => {
      for (const s of [-1, 1]){ // eye stalks + eyes, little arms, mouth
        const b = [s*.8, total*.88, 1.6], tp = [s*1.7, total*.88 + 2.6, 3.4]; add(limb([b, tp], [.42, .3], { rad: 10, seg: 6 }), WH);
        add(E(tp, .7, .7, .7, 14, 10), "#FFFFFF"); add(E(add3(tp, [0, .5, -.05]), .45, .4, .35, 12, 8), "#F2C23A"); add(E(add3(tp, [0, .66, -.08]), .14, .3, .2, 8, 8), "#1E1414"); add(E(add3(tp, [-s*.12, .8, .05]), .1, .08, .1, 6, 5), "#FFFFFF");
        for (let k = 0; k < 3; k++){ const y = total*(.5 + k*.1), a = [s*2.3, y, -.2], e = [s*3.6, y + .4, -1.3]; add(limb([a, mid(a, e), e], [.42, .35, .28], { rad: 8, seg: 6 }), WH); add(E(e, .38, .3, .38, 8, 6), WH2); } }
      add(TU([[-1.5, total*.93, -1.2], [0, total*.985, -1.0], [1.5, total*.93, -1.2]], () => [.3, .2], 6, { seg: 10 }), "#C8506A");
      for (let k = 0; k < 8; k++) add(E([(k % 2 ? 1 : -1)*(.6 + k*.12), total*(.15 + k*.08), 1.6 + (k % 3)*.2], .35, .35, .2, 8, 6), "#C9D6CC"); } });
  R.tails = [0, 1, 2, 3, 4, 5].map(i => { const a = (i/5 - .5)*2.2; return chain(body, [S(a)*.8, 2.2, -5.6], [S(a)*.8, .3 + CO(a)*.2, -1], [S(a), 1, 0], { segs: [2.2, 2.0, 1.8, 1.6], curl: [0, .3, .35, .4], col: WH, ph: i*1.1, rad: 12, seg: 36,
    r: q => .85*(1 - q*.75)*(1 - Math.pow(q, 6)) + .05 }); });
  R.bub = []; for (let k = 0; k < 10; k++){ const b = FX.sprite(FX.glowTex(), "#9FD8F0", 1, true); b.visible = false; body.add(b); R.bub.push(b); }
  R.ball = glowBall(body, [0, 13, 7.5], "#C0A0FF", 5, "#100818");
  return rig(root, ["idle", "walk", "bubbles", "bijuudama"], R, (t, dt, W) => { const f = 1.2 + W.walk*2.5;
    R.slug.joints.forEach((j, i) => { const r0 = j.userData.r0; j.rotation.x = r0.x + S(t*f - i*1.1)*(.025 + W.walk*.05) - (i === 3 ? W.bijuudama*.2 : 0); j.rotation.z = S(t*.6 + i*.8)*.04; });
    R.tails.forEach((c, i) => swayChain(c, t, .07, .9 + i*.1));
    R.bub.forEach((b, k) => { const q = (t*.25 + k/10) % 1; b.visible = W.bubbles > .2; b.position.set(S(k*2.3)*6 + S(t + k)*.6, 3 + q*12, 2 + CO(k*1.7)*6); b.scale.setScalar((1 + (k % 3))*W.bubbles*(1 - q*.3)); });
    pulse(R.ball, W.bijuudama, t); });
}, 1.65);

defB("chomei", { name: "Chomei (Seven-Tails)", role: "The rhino-beetle. Cheerful, lucky, never stops buzzing.", palette: ["#5DAA3A", "#2E6A2A", "#B8E6F4", "#F29A2A", "#E8F4C0", "#1E3A1E"],
  actions: ["idle", "fly", "roar", "bijuudama"], does: "Buzzes over the treetops scattering glittering scale powder.", size: "34×30×22 m" }, () => {
  INK.w = .02;
  const GN = "#5DAA3A", DG = "#2E6A2A", WG = "#B8E6F4", root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 2.6), R = { lids: [], seed: .4, legs: [], wings: [] }, P = [];
  P.push([E([0, 5.0, 1.0], 2.3, 2.0, 2.4, 20, 14), GN]);
  P.push([E([0, 5.2, -3.0], 2.7, 2.3, 3.8, 22, 16), (v) => (S(v.z*2.2) > .6 ? DG : GN)]);
  P.push([E([0, 6.4, .6], 2.0, .9, 2.2, 16, 10), DG]); // pronotum shield
  for (const s of [-1, 1]) P.push([X(E([0, 0, 0], 1.45, 1.3, 3.7, 16, 12), [s*1.35, 6.0, -3.1], [0, s*.06, 0]), "#3E8A32"]); // elytra
  body.add(M(P));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++){ const z = 2.0 - k*1.4, up = G(body, [s*1.6, 4.0, z]);
    const kn = [s*3.3, .9, (1 - k)*.8], ft = [s*4.4, -3.9, (1 - k)*1.6];
    up.add(M([[limb([[0, 0, 0], kn], [.55, .42], { rad: 8, seg: 5 }), DG], [E(kn, .48, .48, .48, 8, 6), DG], [limb([kn, ft], [.42, .22], { rad: 8, seg: 6 }), GN], [spike(ft, add3(ft, [s*.4, -.15, .6]), .2, { rad: 5 }), DG]]));
    R.legs.push({ up, lo: G(up), ph: k*2.1 + (s > 0 ? 0 : Math.PI) }); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++){ const g = G(body, [s*1.2, 6.6, .2 - k*.9]);
    const L = 8.5 - k*1.3, a = [0, 0, 0], tip = [s*L, .2, -k*1.2 - 1.6];
    g.add(M([[TU([a, [s*L*.35, .2, -.3 - k*.3], [s*L*.75, .25, -k*.8 - 1.0], tip], t => [.3 + S(Math.PI*Math.min(1, t*1.1))*1.7, .08], 8, { seg: 14, side: [0, 0, 1] }), WG],
      [TU([[s*.4, .12, -.1], [s*L*.5, .3, -.5 - k*.5], [s*L*.92, .33, -k*1.1 - 1.4]], () => [.08, .1], 5, { seg: 10 }), "#4A8AA0"]]));
    g.userData.base = [-.05, s*(.15 - k*.22), s*(.55 - k*.15)]; g.rotation.set(...g.userData.base); R.wings.push(g); }
  const head = G(body, [0, 5.4, 3.3]); R.head = head; const H = [], F = [];
  H.push([E([0, 0, 0], 1.55, 1.4, 1.4, 18, 12), GN]);
  H.push([TU([[0, .6, 1.0], [0, 2.6, 2.2], [0, 4.4, 1.6], [0, 5.0, .3]], t => [.65*(1 - t*.9) + .05, .55*(1 - t*.9) + .05], 10, { seg: 16 }), DG]); // horn
  H.push([spike([0, 3.8, 2.1], [0, 4.6, 2.9], .3, { rad: 6 }), DG]);
  for (const s of [-1, 1]){ eye(H, F, R.lids, head, onE(1.55, 1.4, 1.4, [s*.7, .2, .7], .95), [-.05, s*.75, 0], .58, .52, { iris: "#F29A2A", sclera: "#FFE8A0", ir: .44, pupil: "#3A1A0A", lid: GN });
    H.push([spike([s*.6, -.9, 1.0], [s*.3, -1.7, 2.0], .25, { rad: 6, bend: [s*.2, 0, 0] }), DG]); }
  head.add(M(H)); head.add(M(F, INK.w*.35));
  R.tails = [chain(body, [0, 5.0, -6.4], [0, .3, -1], [0, 1, 0], { segs: [2.2, 2.0, 1.8], curl: [0, .25, .35], col: (v) => (S(v.y*3) > .5 ? DG : GN), rad: 12, seg: 36, ph: 0, r: q => .9*(1 - q*.85) + .05 })];
  R.ball = glowBall(head, [0, -.4, 4], "#C0A0FF", 4.5, "#100818");
  return rig(root, ["idle", "fly", "roar", "bijuudama"], R, (t, dt, W) => {
    body.position.y = W.fly*(10 + S(t*3)*1.2) + S(t*1.4)*.1;
    R.wings.forEach((g, i) => { const b = g.userData.base, s = b[1] >= 0 ? 1 : -1; g.rotation.set(b[0], b[1], b[2] + s*(W.fly*S(t*28 + i)*.6 + S(t*2 + i)*.04)); });
    R.legs.forEach((L, i) => { L.up.rotation.x = W.fly*.5 + S(t*1.5 + L.ph)*.03; L.up.rotation.z = (i < 3 ? 1 : -1)*W.fly*.3; });
    head.rotation.set(-W.roar*.3 - W.bijuudama*.15, S(t*.4)*.2*W.idle, 0);
    R.tails.forEach(c => swayChain(c, t, .06 + W.fly*.05, 1.2)); pulse(R.ball, W.bijuudama, t); });
}, 1.65);

defB("gyuki", { name: "Gyuki (Eight-Tails)", role: "The ox-octopus. Wise, sarcastic, raps (badly) with Killer Bee.", palette: ["#7D6A86", "#5A4A66", "#E2D2B4", "#F2C23A", "#E8D8DC", "#3A2A40"],
  actions: ["idle", "roar", "bijuudama", "walk"], does: "Lounges in the sea off Kumo's cliffs, eight tentacles drifting.", size: "40×40×38 m" }, () => {
  INK.w = .022;
  const PU = "#7D6A86", PU2 = "#9A88A2", HN = "#E2D2B4", CL = "#3A2A40";
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 2.9), R = { lids: [], seed: 3.1, arms: [] }, P = [];
  P.push([limb([[0, 6.0, -.4], [0, 7.6, -.1], [0, 9.6, .3], [0, 11.2, .4], [0, 12.0, .3]], [2.6, 2.4, 3.0, 2.8, 1.6], { wy: .82, side: [1, 0, 0], rad: 20, seg: 14 }), PU]);
  P.push([E([0, 5.8, -.3], 3.0, 1.6, 2.6, 18, 10), PU]);
  P.push([E([0, 9.8, 1.6], 2.3, 1.6, 1.0, 14, 10), PU2]);
  for (let k = 0; k < 4; k++) P.push([E([0, 8.4 - k*.8, 1.85 - k*.12], 1.3 - k*.12, .3, .5, 10, 6), PU2]); // abs
  for (const s of [-1, 1]){
    R.arms.push(armG(body, [s*3.2, 11.0, .3], [[E([s*3.3, 11.0, .3], 1.6, 1.4, 1.5, 14, 10), PU], [limb([[s*3.5, 10.8, .3], [s*4.5, 8.0, .8], [s*4.7, 7.0, 1.2]], [1.2, 1.0, .9], { rad: 12, seg: 8 }), PU],
      [limb([[s*4.7, 7.0, 1.2], [s*4.6, 5.0, 2.4], [s*4.4, 4.2, 2.8]], [.9, .75, .65], { rad: 12, seg: 8 }), PU], [E([s*4.35, 3.7, 3.0], .8, .9, .75, 12, 8), PU],
      ...[0, 1, 2].map(k => [spike([s*(4.1 + k*.25), 3.0, 3.3], [s*(4.0 + k*.3), 2.3, 3.7], .18, { rad: 5 }), CL]),
      [spike([s*4.0, 11.9, .3], [s*4.8, 13.2, -.3], .45, { rad: 6 }), HN]]));
  }
  body.add(M(P));
  const head = G(body, [0, 13.2, 1.0]); R.head = head; const H = [], F = [], hr = [1.7, 1.55, 1.6];
  H.push([E([0, 0, 0], ...hr, 22, 16), PU]);
  H.push([bodyZ([[.4, -.65, 1.45, 1.05], [1.4, -.8, 1.3, .9], [2.0, -.85, 1.1, .75]], 18, { top: .4 }), PU2]); // ox muzzle
  for (const s of [-1, 1]) H.push([E([s*.45, -.6, 2.4], .22, .16, .1, 8, 6), CL]);
  H.push([X(E([0, 0, 0], 1.5, .35, .5, 14, 8), [0, .45, 1.25], [-.2, 0, 0]), PU]);
  for (const s of [-1, 1]){
    eye(H, F, R.lids, head, [s*.62, .1, 1.5], [-.05, s*.4, -s*.25], .44, .26, { iris: "#F2C23A", sclera: "#FFF6D8", slit: true, ir: .24, lid: PU });
    const hp = [[s*1.2, .8, -.1], [s*2.8, 1.4, -.6], [s*4.4, 2.0, -.2], [s*5.0, 3.2, .9], [s*4.2, 4.0, 1.8], [s*3.3, 3.6, 2.0]];
    H.push([TU(hp, t => [.75*(1 - t*.85) + .04, .75*(1 - t*.85) + .04], 10, { seg: 28 }), (v) => (S(Math.hypot(v.x, v.y)*5) > .7 ? "#C8B898" : HN)]);
    for (let k = 0; k < 2; k++) H.push([spike([s*1.0, -1.1, 1.8 - k*.5], [s*1.0, -1.7, 1.9 - k*.5], .14, { rad: 5 }), "#FFFFFF"]);
  }
  for (let k = 0; k < 5; k++) H.push([spike([(k - 2)*.35, -1.3, 1.0], [(k - 2)*.42, -2.4 - (k % 2)*.4, .9], .3, { flat: .45, bend: [0, .2, .2] }), PU]); // goatee tufts
  head.add(M(H)); head.add(M(F, INK.w*.35));
  const jaw = G(head, [0, -1.35, .7]); R.jaw = jaw; jaw.add(M([[bodyZ([[-.2, -.15, 1.1, .4], [1.2, -.2, .95, .35]], 14, { top: .2, bot: .2 }), PU2], [E([0, .1, .5], .8, .12, .6, 10, 6), "#7A2030"]]));
  R.ball = glowBall(head, [0, -1.2, 6.2], "#C0A0FF", 5.5, "#100818");
  // eight tentacles: out and down from the hips, tips curling up
  R.tails = [];
  for (let i = 0; i < 8; i++){ const a = (i/8)*P2 + Math.PI/8, o = [S(a), 0, CO(a)];
    R.tails.push(chain(body, [o[0]*1.8, 5.4, o[2]*1.6 - .3], [o[0], -.55, o[2]], [o[0]*.2, 1, o[2]*.2], { segs: [2.4, 2.4, 2.4, 2.2, 2.0], curl: [.15, .35, .45, .55, .6], col: PU, rad: 12, seg: 48, ph: i*.8,
      r: q => 1.25*(1 - q*.82) + .06,
      extra: (add, total) => { for (let k = 0; k < 9; k++){ const q = .12 + k*.095, r = 1.25*(1 - q*.82); add(X(E([0, 0, 0], r*.45, r*.32, r*.18, 8, 5), [0, total*q, -r*.92]), "#E8D8DC"); } } })); }
  return rig(root, ["idle", "roar", "bijuudama", "walk"], R, (t, dt, W) => { stdTick(R, body, { tailAmp: .06 + W.walk*.08 })(t, dt, W); body.position.y = S(t*1.2)*.05 + W.walk*S(t*2)*.2; });
});

/* ==================================================================================
   9 — KURAMA, the Nine-Tails (hero creature). Design units ×3.6 → ~40 m tall crouch.
================================================================================== */
defB("kurama", { name: "Kurama (Nine-Tails)", role: "The Nine-Tailed Fox. Grumpy, proud, secretly Naruto's best friend.",
  palette: ["#F2661C", "#FF9A3C", "#1E1416", "#D8231C", "#FFFFFF", "#5A0F14"], actions: ["idle", "roar", "bijuudama", "walk"],
  does: "Naps inside Naruto; in emergencies towers over the gate, grinning, nine tails fanned.", size: "30×46×42 m" }, () => {
  INK.w = .022;
  const OR = "#F2661C", OR2 = "#FF8530", BK = "#22161A", CL = "#2A1C20";
  const root = new THREE.Group(), body = G(root, [0, 0, 0], [0, 0, 0], 3.4), R = { lids: [], seed: .3 };
  const P = [];
  // torso: broad chest, leaning forward ~40°
  P.push([limb([[0, 4.3, -3.2], [0, 5.3, -2.0], [0, 7.0, -.6], [0, 8.7, .5], [0, 9.9, 1.3]], [1.75, 2.15, 2.65, 2.45, 1.55], { wy: .9, side: [1, 0, 0], rad: 20, seg: 16 }), OR]);
  P.push([E([0, 7.2, .4], 2.3, 2.1, 1.9, 18, 12), OR]); // pecs / chest mass
  for (const s of [-1, 1]){
    P.push([E([s*2.25, 8.5, .45], 1.45, 1.35, 1.4, 14, 10), OR]);
    P.push([limb([[s*2.4, 8.5, .5], [s*3.25, 6.9, .6], [s*3.4, 5.5, 1.0], [s*3.15, 3.2, 2.0], [s*2.95, 1.0, 2.9]], [1.6, 1.5, 1.25, 1.0, .78], { rad: 14, seg: 16 }), OR]);
    for (let k = 0; k < 4; k++) P.push([spike([s*3.5, 5.9 - k*.4, .8 - k*.12], [s*(4.5 + k*.15), 5.0 - k*.45, -.6 - k*.3], .48 - k*.07, { bend: [0, .25, 0], flat: .45, side: [0, 0, 1] }), OR]); // elbow tufts
    for (let k = 0; k < 3; k++) P.push([spike([s*2.9, 9.0 - k*.45, 0], [s*(4.1 + k*.25), 8.9 - k*.7, -1.1], .55, { bend: [0, .35, 0], flat: .45, side: [0, 0, 1] }), OR]); // shoulder fur
    // hand
    P.push([E([s*2.95, .66, 3.35], .9, .5, .95, 14, 8), OR]);
    for (let f = 0; f < 4; f++){ const fx = s*(2.4 + f*.34), a = [fx, .7, 3.8], b = [fx + s*(f - 1.5)*.14, .38, 4.75];
      P.push([limb([a, add3(mid(a, b), [0, .14, 0]), b], [.24, .22, .17], { rad: 8, seg: 6 }), OR]);
      P.push([spike(b, [b[0], .02, b[2] + .55], .15, { bend: [0, .1, 0], rad: 5 }), CL]); }
    P.push([limb([[s*2.3, .75, 3.2], [s*1.95, .5, 3.8]], [.24, .18], { rad: 8, seg: 4 }), OR]); P.push([spike([s*1.95, .5, 3.8], [s*1.75, .2, 4.25], .14, { rad: 5 }), CL]);
    // hind leg (crouched, digitigrade)
    P.push([E([s*1.85, 3.9, -2.4], 1.55, 2.0, 2.05, 16, 10), OR]);
    P.push([limb([[s*1.9, 3.9, -2.4], [s*2.35, 2.5, -.6], [s*2.25, 1.5, -2.0], [s*2.15, .9, -3.0]], [1.35, 1.0, .66, .52], { rad: 12, seg: 14 }), OR]);
    P.push([E([s*2.15, .9, -3.0], .58, .6, .58, 10, 8), OR]);
    P.push([limb([[s*2.15, .9, -3.0], [s*2.15, .45, -2.1], [s*2.15, .35, -1.3]], [.52, .46, .42], { rad: 10, seg: 8 }), OR]);
    for (let f = 0; f < 3; f++){ const b = [s*(1.88 + f*.27), .3, -1.15]; P.push([E(b, .24, .24, .32, 8, 6), OR]); P.push([spike([b[0], .3, -.95], [b[0], .02, -.5], .13, { rad: 5 }), CL]); }
    for (let k = 0; k < 3; k++) P.push([spike([s*2.7, 2.9 - k*.3, -.8], [s*3.5, 2.5 - k*.5, -2.1], .38, { flat: .45, bend: [0, .25, 0], side: [0, 0, 1] }), OR]); // knee tuft
    for (let k = 0; k < 3; k++) P.push([spike([s*3.0, 4.6 - k*.5, -2.6], [s*3.9, 4.0 - k*.6, -3.6], .4, { flat: .45, bend: [0, .25, 0] }), OR]); // haunch tuft
  }
  // chest ruff — two rows of hanging tufts
  for (let i = 0; i < 15; i++){ const a = (i/14 - .5)*2.7, y0 = 9.0 + CO(a)*.3 + (i % 2)*.3;
    const b = [S(a)*2.0, y0, 1.25 + CO(a)*1.05], tip = [S(a)*2.4, y0 - 1.7 - (i % 3)*.3, b[2] + 1.0];
    P.push([spike(b, tip, .62 - (i % 2)*.12, { bend: [0, .4, .25], flat: .42, side: [CO(a), 0, -S(a)] }), i % 2 ? OR : OR2]); }
  for (let i = 0; i < 9; i++){ const a = (i/8 - .5)*1.9; P.push([spike([S(a)*1.4, 7.6, 1.7 + CO(a)*.8], [S(a)*1.7, 6.1 - (i % 2)*.35, 2.5 + CO(a)*.5], .5, { flat: .42, bend: [0, .25, .2], side: [CO(a), 0, -S(a)] }), OR2]); }
  // back ridge fur
  for (let i = 0; i < 6; i++){ const y = 5.4 + i*.75, z = -2.2 + i*.6; P.push([spike([0, y + 1.3, z - .9], [0, y + 2.3, z - 2.0], .55, { flat: .4, side: [1, 0, 0], bend: [0, .25, 0] }), OR]); }
  body.add(M(P));
  // ---------- head (big, fox) ----------
  const head = G(body, [0, 11.1, 2.3], [.1, 0, 0], 1.55); R.head = head;
  const H = [], F = [], hr = [1.75, 1.42, 1.65];
  H.push([E([0, 0, 0], ...hr, 22, 16), OR]);
  H.push([bodyZ([[.4, -.32, 1.2, 1.0], [1.4, -.44, 1.0, .82], [2.4, -.52, .72, .6], [3.15, -.54, .5, .42]], 18, { top: .35 }), OR]);
  H.push([E([0, -.17, 3.48], .34, .26, .24, 12, 8), BK]);
  H.push([E([0, .62, .9], 1.25, .42, .75, 14, 8), OR]);
  for (const s of [-1, 1]){
    // markings: dark sweep from the eye's outer corner up to the ear base, and a thin cheek stroke
    const pts = [[s*.55, -.08, 1.55], [s*1.05, .1, 1.2], [s*1.45, .6, .6], [s*1.15, 1.2, .05]].map(p => onE(...hr, p, 1.012));
    H.push([TU(pts, t => [.24*(1 - t*.55) + .05, .05], 6, { seg: 14, side: [0, 0, 1] }), BK]);
    const p2 = [[s*.75, -.55, 1.45], [s*1.25, -.4, .95], [s*1.6, -.1, .35]].map(p => onE(...hr, p, 1.015));
    H.push([TU(p2, t => [.08*(1 - t*.7) + .025, .035], 6, { seg: 8, side: [0, 0, 1] }), BK]);
    // big toothy grin: upper fangs along the lip
    for (let k = 0; k < 8; k++){ const z = .45 + k*.36, rx = lerpA([1.15, 1.08, .98, .86, .74, .62, .53, .46], k/7)*.96, big = k === 4 || k === 1;
      H.push([spike([s*rx, -.92, z], [s*rx*.97, -1.36 + (big ? -.18 : 0) + k*.02, z + .04], .12 + (big ? .05 : 0), { rad: 5, seg: 3 }), "#FFFFFF"]); }
    H.push([TU([[s*.48, -1.0, 3.0], [s*.9, -.94, 2.0], [s*1.18, -.84, .9], [s*1.35, -.55, .25]], () => [.075, .075], 5, { seg: 10 }), BK]);
    for (let k = 0; k < 4; k++) H.push([spike([s*1.45, -.3 - k*.22, .25 - k*.1], [s*(2.6 - k*.1), -.6 - k*.45, -.45 - k*.2], .42 - k*.05, { flat: .42, bend: [0, .28, 0], side: [0, 1, 0] }), OR]);
    for (let k = 0; k < 2; k++) H.push([spike([s*1.5, .15 - k*.3, -.3], [s*2.45, .45 - k*.55, -1.25], .36, { flat: .42, bend: [0, .22, 0] }), OR]);
    // long ears, dark inner
    const eb = [s*.95, 1.0, -.3], et = [s*2.1, 5.0, -1.25];
    H.push([TU([eb, add3(mid(eb, et), [s*.28, 0, .25]), et], t => [.82*Math.pow(1 - t, .7) + .02, .32*(1 - t) + .02], 10, { seg: 12, side: [0, 0, 1] }), OR]);
    H.push([TU([add3(eb, [0, .2, .24]), add3(mid(eb, et), [s*.28, 0, .5]), add3(et, [0, -.7, .22])], t => [.52*Math.pow(1 - t, .8) + .01, .1*(1 - t) + .02], 8, { seg: 10, side: [0, 0, 1] }), BK]);
    eye(H, F, R.lids, head, onE(...hr, [s*.6, .2, .8], .985), [-.08, s*.6, -s*.3], .55, .3, { iris: "#E82A1E", ring: "#FF7A2A", sclera: "#FFF4D0", slit: true, ir: .27, irx: .92, lid: OR, look: [-s*.15, 0] });
    H.push([TU([onE(...hr, [s*.18, .6, 1.0], 1.02), onE(...hr, [s*.7, .58, .72], 1.04), onE(...hr, [s*1.15, .68, .42], 1.02)], t => [.12*(1 - t*.4), .08], 6, { seg: 8 }), BK]);
  }
  for (let i = 0; i < 7; i++){ const a = (i/6 - .5)*1.7; H.push([spike(onE(...hr, [S(a)*.6, 1, -.3], .9), [S(a)*1.7, 1.9 + (i % 2)*.35, -1.8], .4, { flat: .42, bend: [0, .28, 0] }), OR]); }
  head.add(M(H)); head.add(M(F, .006));
  const jaw = G(head, [0, -1.02, .25]); R.jaw = jaw; const J = [];
  J.push([bodyZ([[.05, -.15, 1.0, .42], [1.2, -.22, .8, .36], [2.2, -.22, .6, .28], [2.85, -.2, .43, .22]], 14, { top: .2, bot: .3 }), OR]);
  J.push([E([0, .1, 1.5], .62, .1, 1.1, 12, 6), "#8A1A22"]);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++){ const z = .7 + k*.45, rx = lerpA([.88, .76, .64, .53, .43], k/4)*.92;
    J.push([spike([s*rx, -.05, z], [s*rx*.97, .34, z], .1, { rad: 5, seg: 3 }), "#FFFFFF"]); }
  jaw.add(M(J));
  R.ball = glowBall(head, [0, -.8, 5.6], "#B36CFF", 6, "#1A0820");
  // ---------- nine tails (skinned chains, fanned behind) ----------
  R.tails = [];
  const tr = s => 1.55*(.62 + .62*S(Math.PI*Math.pow(s, .7)))*(1 - Math.pow(s, 4)) + .03;
  for (let i = 0; i < 9; i++){ const f = i/8 - .5, a = f*2.7;
    const tail = chain(body, [S(a)*.5, 4.6 + CO(a)*.3, -3.9], [S(a)*1.0, .5 + CO(a)*.5, -.8], [S(a)*1.3, .6, -.1], {
      segs: [3.2, 3.2, 3.2, 3.2, 2.8], curl: [0, .22, .3, .36, .42], col: OR, rad: 14, seg: 44, r: tr, wy: 1, ph: i*1.9,
      extra: (add, total) => { for (let q = 0; q < 6; q++){ const s = .18 + q*.13, yy = total*s, r = tr(s), sd = (q + i) % 2 ? 1 : -1;
        add(spike([sd*r*.6, yy, 0], [sd*(r + 1.0), yy + 1.5, -.15], r*.42, { flat: .45, bend: [-sd*.25, .1, 0], side: [0, 0, 1] }), OR); } } });
    R.tails.push(tail); }
  return rig(root, ["idle", "roar", "bijuudama", "walk"], R, (t, dt, W) => {
    const br = S(t*1.3);
    body.position.y = br*.06 - W.roar*.2; body.rotation.x = W.roar*.06 + W.bijuudama*.04;
    head.rotation.set(.1 + br*.02 - W.roar*.35 - W.bijuudama*.15, S(t*.37)*.25*W.idle, S(t*.5)*.04);
    jaw.rotation.x = .02 + W.roar*(.55 + S(t*20)*.04) + W.bijuudama*.45;
    R.tails.forEach((c, i) => swayChain(c, t, .06 + W.roar*.05 + W.walk*.04, 1 + i*.07));
    pulse(R.ball, W.bijuudama, t);
    body.position.z = W.walk*S(t*2)*.3; body.rotation.z = W.walk*S(t*2)*.03;
  });
});

})();
