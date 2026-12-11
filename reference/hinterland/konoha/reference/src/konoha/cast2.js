const defChar2 = (id, meta, build) => TK.def("character", id, meta, build);
/* ============================================================
   CAST 2 (KC2) — the Konoha 11 (Shippuden look). Head space: x = character's left, y up, z forward, units of head radius R.
============================================================ */
const C2 = {
  // a point on the hair shell over the deformed skull: a = yaw (0 front, +x left), b = pitch (up), s = shell scale
  surf(a, b, s = 1.08){ const v = new THREE.Vector3(Math.sin(a)*Math.cos(b), Math.sin(b), Math.cos(a)*Math.cos(b)); TK.headDeform(v, 0, 0, 1); return [v.x*s, v.y*s, v.z*s]; },
  // a hair lock along explicit head-space points (ordered, no zig-zag); o: taper, endW, col, wt (bone or weight fn), seg
  lock(k, pts, w, t, o = {}){ const R = k.P.R, a = new THREE.Vector3(...pts[0]), b = new THREE.Vector3(...pts[pts.length - 1]);
    const d = b.clone().sub(a).normalize(), out = a.clone().normalize(), side = o.side || [out.y*d.z - out.z*d.y, out.z*d.x - out.x*d.z, out.x*d.y - out.y*d.x];
    const taper = o.taper ?? 1, eW = o.endW ?? 0;
    const g = TK.tube(pts.map(q => k.hp(...q)), q => { const kk = Math.pow(1 - q, taper*.9)*(o.belly ? 1 + Math.sin(q*Math.PI)*o.belly : 1); return [Math.max(w*R*eW, w*R*kk), Math.max(t*R*eW, t*R*kk)]; }, o.radial || 6, { seg: o.seg || 10, side, capEnd: eW > 0 });
    k.add(g, o.col || k.hairCol, o.wt ?? TK.BI.head); },
  // spike with an ordered optional mid2 (base -> bent mid -> mid2 -> tip)
  sp(k, base, tip, w, t = .1, o = {}){ const a = base, m2 = o.mid2, e = m2 || tip, bd = o.bend || [0, 0, 0];
    const m = [(a[0] + e[0])/2 + bd[0], (a[1] + e[1])/2 + bd[1], (a[2] + e[2])/2 + bd[2]];
    C2.lock(k, m2 ? [a, m, m2, tip] : [a, m, tip], w, t, Object.assign({ seg: o.seg || 7 }, o)); },
  // hair shell with a clean, clamped hairline (no jagged trimmed triangles); same options as k.hairCap
  cap(k, col, o = {}){ const P = k.P, R = P.R, sc = o.s || 1.07, g = new THREE.SphereGeometry(1, o.ws || 40, o.hs || 30), p = g.attributes.position, v = new THREE.Vector3();
    const front = o.front ?? .42, side = o.side ?? -.1, back = o.back ?? -.7;
    for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, 0, 0, o.wide ?? 1); v.multiplyScalar(sc); if (o.puff) v.y += Math.max(0, v.y)*o.puff; if (o.backPuff) v.z -= Math.max(0, -v.z)*o.backPuff;
      const a = Math.atan2(v.x, v.z), fz = Math.cos(a), hl = fz > 0 ? TK.lerp(side, front, Math.pow(fz, o.fp || 1.5)) : TK.lerp(side, back, Math.pow(-fz, .8));
      if (v.y < hl){ const q = Math.min(1, (hl - v.y)*3); v.y = hl; v.x *= 1 - q*.35; v.z *= 1 - q*.35; }
      p.setXYZ(i, v.x*R, v.y*R + P.headC, v.z*R); }
    g.deleteAttribute("uv"); g.computeVertexNormals(); k.add(g, col, TK.BI.head); k.hairCol = typeof col === "string" ? col : k.hairCol; },
  // a point on the face surface (jaw as in k.head) at head-space x, y; returns z
  faceZ(x, y, jaw = .42){ let best = 1e9, bz = .8; const v = new THREE.Vector3();
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++){ const th = -1.2 + i/39*2.4, ph = -1.1 + j/39*2.2; v.set(Math.sin(th)*Math.cos(ph), Math.sin(ph), Math.cos(th)*Math.cos(ph)); TK.headDeform(v, jaw, 1, 1); const d = (v.x - x)**2 + (v.y - y)**2; if (d < best){ best = d; bz = v.z; } }
    return bz; },
  wHair(k){ const P = k.P, H = P.H; return v => { const q = TK.sm(P.chin, P.shY - H*.08, v.y); return [[TK.BI.head, 1 - q], [TK.BI.chest, q]]; }; },
  // a solid curtain of long hair behind the head and back: prof = [[y, rx, rz, cz], ...] head units, then strands on its surface
  mane(k, prof, o = {}){ const R = k.P.R, col = o.col || k.hairCol, wt = C2.wHair(k);
    const rings = prof.map(p => ({ c: k.hp(0, p[0], p[3]), rx: p[1]*R, rz: p[2]*R, n: o.n || 2.2 }));
    k.add(TK.loft(rings, o.radial || 26, { bot: 0 }), col, wt);
    const ns = o.strands || 0;
    for (let i = 0; i < ns; i++){ const u = i/(ns - 1), th = Math.PI + (u - .5)*2*(o.arc || 1.9), sn = Math.sin(th), cn = Math.cos(th), e = 2/(o.n || 2.2);
      const sx = Math.sign(sn)*Math.pow(Math.abs(sn), e), sz = Math.sign(cn)*Math.pow(Math.abs(cn), e), L = (o.tip || .5)*(1 + .4*Math.sin(i*5.3));
      const pts = prof.slice(o.from ?? 1).map(p => [sx*p[1]*1.03, p[0], p[3] + sz*p[2]*1.06]);
      const lp = pts[pts.length - 1], lp2 = pts[pts.length - 2]; pts.push([lp[0] + (lp[0] - lp2[0])*.15, lp[1] - L, lp[2] + (lp[2] - lp2[2])*.1]);
      C2.lock(k, pts, o.w || .2, o.t || .07, { taper: o.taper ?? .25, seg: o.seg || 16, col: i % 3 === 1 && o.col2 ? o.col2 : col, wt, side: [cn, 0, -sn] }); } },
  // a blunt-cut fringe: locks hugging the forehead from yaw a0..a1, ending at pitch b1
  fringe(k, o){ const n = o.n;
    for (let i = 0; i < n; i++){ const u = i/(n - 1), a = TK.lerp(o.a0, o.a1, u), b1 = (o.b1 ?? .25) + (o.bj ? Math.sin(i*5.7)*o.bj : 0) + (o.arc ? Math.abs(u - .5)*o.arc : 0);
      const base = C2.surf(a*.7, o.b0 ?? 1.1, 1.05), mid = C2.surf(a*.95, (b1 + (o.b0 ?? 1.1))*.5, o.s || 1.12), tip = C2.surf(a, b1, (o.s || 1.12) + .02);
      C2.sp(k, base, tip, o.w || .2, o.t || .06, { bend: [mid[0] - (base[0] + tip[0])/2, mid[1] - (base[1] + tip[1])/2, mid[2] - (base[2] + tip[2])/2], taper: o.taper ?? .25, endW: o.endW ?? .35, col: o.col, seg: 8 }); } },
  ring(k, y, rx, rz, th, col, wt, z = 0, n = 20, ex = 2){ const e = 2/ex, f = q => Math.sign(q)*Math.pow(Math.abs(q), e); k.add(TK.tube(Array.from({ length: n + 1 }, (_, i) => { const a = i/n*Math.PI*2; return [f(Math.sin(a))*rx, y, z + f(Math.cos(a))*rz]; }), () => [th, th], 6, { seg: n*2 }), col, wt); },
  // forehead protector worn around the neck (Hinata) or arm
  neckGuard(k, cloth){ const P = k.P, H = P.H, y = P.shY + H*.022;
    k.add(TK.loft([{ c: [0, y - H*.011, -H*.006], rx: H*.046, rz: H*.044 }, { c: [0, y + H*.011, -H*.008], rx: H*.044, rz: H*.042 }], 20, { top: 0, bot: 0 }), cloth, v => [[TK.BI.chest, .5], [TK.BI.neck, .5]]);
    const pl = TK.bendZ(TK.rbox(H*.05, H*.022, H*.005, H*.004, 2), 1/(H*.05)); TK.xf(pl, [0, y, H*.046]);
    k.add(pl, "#B9C2CC", TK.BI.neck);
    k.add(TK.xf(TK.tube(Array.from({ length: 10 }, (_, i) => { const a = i*.55; const r = H*(.001 + a*.0011); return [Math.cos(a + 1.6)*r, Math.sin(a + 1.6)*r, 0]; }), () => [H*.0009, H*.0009], 4, { seg: 14 }), [0, y, H*.049]), "#5E6A78", TK.BI.neck); },
  armGuard(k, side, cloth){ const P = k.P, H = P.H, X = side*k.armX, y = P.arm - H*.06, r = H*.033;
    k.add(TK.loft([{ c: [X, y - H*.012, 0], rx: r, rz: r }, { c: [X, y + H*.012, 0], rx: r, rz: r }], 16, { top: 0, bot: 0 }), cloth, k.wArm(side));
    const pl = TK.bendZ(TK.rbox(H*.006, H*.02, H*.04, H*.003, 1), 0); TK.xf(pl, [X + side*r, y, 0]); k.add(pl, "#B9C2CC", k.wArm(side)); },
  scrollProp(k, len, rad, body, cap, at, rot){ return k.prop("scroll", "chest", g => { g.add(TK.mesh([[new THREE.CylinderGeometry(rad, rad, len, 16), body], [TK.xf(new THREE.CylinderGeometry(rad*1.08, rad*1.08, len*.06, 16), [0, len*.3, 0]), cap], [TK.xf(new THREE.CylinderGeometry(rad*1.08, rad*1.08, len*.06, 16), [0, -len*.3, 0]), cap],
    [TK.xf(new THREE.CylinderGeometry(rad*.5, rad*.6, len*.08, 12), [0, len*.54, 0]), "#3A2A26"], [TK.xf(new THREE.CylinderGeometry(rad*.6, rad*.5, len*.08, 12), [0, -len*.54, 0]), "#3A2A26"]])); g.position.set(...at); g.rotation.set(...rot); g.userData.always = true; }); },
};

/* ---------------- Hinata ---------------- */
defChar2("hinata", { name: "Hinata Hyuga", group: "Team 8", role: "Gentle Byakugan heiress who never gives up.", h: 1.6,
  palette: ["#2C2F5E", "#E9E1EF", "#9C88C4", "#262B4C", "#F6D2B0", "#D8D0EA"],
  actions: ["idle", "walk", "run", "byakugan", "gentle", "bow", "wave"], jutsu: ["Byakugan", "Gentle Fist", "Twin Lion Fists"],
  does: "Trains her Gentle Fist at dawn and quietly watches Naruto from behind a fence." }, () => {
  const k = new TK.Char({ h: 1.6, heads: 6.2, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, JK = "#E9E1EF", LV = "#C9B9E2", TR = "#9C88C4", NV = "#262B4C";
  // jacket: cream body, lavender shoulders & zip, darker hem
  k.torso(v => (v.y > P.shY - H*.035 ? LV : Math.abs(v.x) < H*.004 && v.z > 0 ? TR : JK), { puff: 1.16, bust: 1.05 });
  k.robe(JK, P.leg + H*.07, P.leg - H*.06, { w0: P.hipW*1.22, w1: P.hipW*1.5, d0: H*.078, d1: H*.094 });
  C2.ring(k, P.leg - H*.06, P.hipW*1.5, H*.094, H*.006, TR, k.wRobe(), 0, 26);
  k.add(TK.xf(TK.rbox(H*.006, H*.15, H*.006, H*.002, 1), [0, P.leg + H*.02, H*.087]), TR, k.wTorso());
  for (const s of [-1, 1]) k.pouch(LV, [s*H*.05, P.leg + H*.03, H*.082], { w: .035, h: .028, d: .012 });
  k.arms([[0, .9, v => (v.y > P.arm - H*.05 ? LV : JK), 1.22, { cuff: TR, flare: .15 }], [.9, 1, k.skin]]);
  k.legs([[0, .84, NV, 1.12], [.82, 1, NV, 1.05]]);
  k.wraps("leg", 1, .55, .82, "#ECE6DA", { puff: 1.14 });
  // hood resting on the shoulders + collar
  k.add(TK.loft([{ c: [0, P.shY + H*.004, -H*.012], rx: H*.072, rz: H*.062 }, { c: [0, P.shY + H*.028, -H*.012], rx: H*.06, rz: H*.054 }], 22, { top: 0, bot: 0 }), LV, TK.BI.chest);
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.07, H*.05, H*.032, 16, 10), [0, P.shY - H*.035, -H*.072], [-.25, 0, 0]), LV, TK.BI.chest);
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.05, H*.033, H*.02, 14, 8), [0, P.shY - H*.032, -H*.08], [-.25, 0, 0]), "#8F7DB6", TK.BI.chest);
  C2.neckGuard(k, "#2D3A6A");
  k.neck(); k.hands(k.skin); k.feet("sandal", NV);
  k.head({ jaw: .44, face: { eye: { iris: "#D8D0EA", w: .33, h: .31, x: .37, fem: true, style: "pale", veins: true, iw: .34, ih: .55 }, brow: { col: "#2C2F5E", t: .018, tilt: -.02, y: .24 }, mouth: "small", smile: "smile", blush: "#F28AA0" } });
  // hair: indigo, straight to mid-back, hime-cut fringe and long side locks
  const HC = "#2C2F5E", HL = "#3B4078";
  C2.cap(k, HC, { s: 1.08, front: .33, side: -.8, back: -1.0, backPuff: .06 });
  C2.fringe(k, { n: 11, a0: -.85, a1: .85, b0: 1.15, b1: .3, s: 1.1, w: .18, t: .05, arc: .1, bj: .02, col: HC });
  C2.mane(k, [[.05, .98, .62, -.3], [-.4, 1.07, .64, -.42], [-1.0, 1.1, .56, -.62], [-1.6, 1.14, .4, -.95], [-2.2, 1.16, .3, -1.2], [-3.4, 1.12, .27, -1.26], [-4.5, 1.06, .24, -1.28]],
    { col: HC, col2: HL, strands: 15, arc: 1.75, w: .2, t: .07, tip: .45, from: 1 });
  for (const s of [-1, 1]){ // hime side locks, straight past the collarbone, in front of the ears
    for (let j = 0; j < 3; j++){ const z = .5 - j*.2, L = [2.5, 2.2, 1.8][j];
      C2.lock(k, [[s*(.86 + j*.04), .35, z], [s*(.93 + j*.03), -.5, z + .04], [s*(.93 + j*.02), -1.3, z + .15 - j*.05], [s*(.86 + j*.02), -L, z + .5 - j*.18]], .19, .085, { taper: .35, endW: .35, seg: 14, radial: 8, wt: C2.wHair(k), side: [1, 0, .3*s] }); } }
  return k.finish();
});

/* ---------------- Neji ---------------- */
defChar2("neji", { name: "Neji Hyuga", group: "Team Guy", role: "Hyuga prodigy who learned to fight his own fate.", h: 1.72,
  palette: ["#EDE6D6", "#3A2B26", "#2E2C40", "#D8D4E2", "#F3CDA6", "#5A5068"],
  actions: ["idle", "walk", "run", "byakugan", "gentle", "meditate", "handsign"], jutsu: ["Byakugan", "Eight Trigrams Sixty-Four Palms", "Rotation"],
  does: "Spars with Hinata in the Hyuga courtyard and meditates under the training-ground trees." }, () => {
  const k = new TK.Char({ h: 1.72, heads: 6.5, sex: "m", build: .25, skin: SKIN.light });
  const P = k.P, H = P.H, W = "#EDE6D6", W2 = "#D6CDB8", DK = "#2E2C40", HC = "#3A2B26";
  // wrap top: V overlap showing a dark undershirt, seam line, sash
  k.torso(W, { puff: 1.16 });
  for (const s of [-1, 1]) k.add(TK.tube([[0, P.shY + H*.03, -H*.05], [s*H*.04, P.shY + H*.022, -H*.03], [s*H*.05, P.shY + H*.008, H*.04], [s*H*.016, P.shY - H*.07, H*.084], ...(s > 0 ? [[-H*.01, P.shY - H*.13, H*.086], [-H*.05, P.leg + H*.075, H*.077]] : [[-H*.002, P.shY - H*.11, H*.082]])], t => [H*.011, H*.004], 6, { seg: 30, side: [0, 0, 1] }), W2, k.wTorso());
  k.robe(W, P.leg + H*.06, P.leg - H*.04, { w0: P.hipW*1.25, w1: P.hipW*1.32, d0: H*.08, d1: H*.084 });
  k.robe(DK, P.leg + H*.075, P.knee + H*.08, { w0: P.hipW*1.36, w1: P.hipW*1.68, d0: H*.088, d1: H*.11 });
  k.belt("#4A4258", { y: P.leg + H*.07, puff: 1.24 });
  k.add(TK.tube([[-P.hipW*.9, P.leg + H*.06, H*.095], [-P.hipW*1.1, P.leg + H*.0, H*.1], [-P.hipW*1.2, P.leg - H*.09, H*.098]], t => [H*.012*(1 - t*.3), H*.004], 6, { seg: 8, side: [1, 0, 0] }), "#4A4258", k.wRobe());
  k.arms([[0, .86, W, 1.26, { cuff: W2, flare: .25 }], [.86, 1, "#ECE6DA", 1.06]]);
  k.legs([[0, .84, "#33314A", 1.12], [.82, 1, "#33314A", 1.05]]);
  k.wraps("leg", -1, .5, .8, "#ECE6DA", { puff: 1.16 });
  k.holster(1, "#33314A", { band: "#ECE6DA" });
  k.neck(); k.hands(k.skin); k.feet("sandal", "#33314A");
  k.head({ jaw: .44, face: { eye: { iris: "#D8D4E2", w: .3, h: .22, x: .36, style: "pale", veins: true, iw: .34, ih: .6 }, brow: { col: "#2A1E1A", t: .026, tilt: .04 }, mouth: "flat", smile: "smirk" } });
  C2.cap(k, HC, { s: 1.07, front: .5, side: -.3, back: -1.0, backPuff: .06 });
  // long hair gathered into one tail that is tied low near the end
  const tieY = -5.3, tieZ = -1.55;
  for (let i = 0; i < 11; i++){ const a = Math.PI*.55 + i/10*Math.PI*.9, sa = Math.sin(a), ca = Math.cos(a), base = C2.surf(a, .6, 1.05);
    C2.sp(k, base, [sa*.12, tieY, tieZ], .3, .1, { mid2: [sa*.9, -1.6, Math.min(-.7, ca*1.15)], bend: [sa*.25, 0, Math.min(0, ca*.25)], taper: .2, endW: .3, seg: 14, col: HC }); }
  for (let i = 0; i < 4; i++){ const s = i < 2 ? -1 : 1, q = i % 2; C2.sp(k, [s*.08*q, tieY + .05, tieZ - .02], [s*(.12 + q*.12), tieY - 1.0 - q*.2, tieZ - .1 - .05*q], .16, .07, { taper: .6, seg: 6, col: HC }); }
  C2.ring(k, (tieY + .05)*P.R + P.headC, P.R*.17, P.R*.12, P.R*.05, "#E9E2D2", TK.BI.head, tieZ*P.R, 12);
  // centre-parted fringe and two long face-framing locks
  for (const s of [-1, 1]){
    for (let j = 0; j < 3; j++) C2.sp(k, C2.surf(s*(.08 + j*.18), 1.15, 1.05), C2.surf(s*(.35 + j*.25), .1 - j*.08, 1.15), .2, .07, { bend: [s*.1, .1, .15], taper: .55, seg: 8 });
    C2.lock(k, [C2.surf(s*.9, .75, 1.06), [s*.97, .1, .38], [s*1.0, -.7, .42], [s*.98, -1.5, .6], [s*.85, -2.2, 1.0], [s*.78, -2.55, 1.08]], .22, .07, { taper: .55, seg: 16, wt: C2.wHair(k) });
    C2.lock(k, [C2.surf(s*1.2, .5, 1.06), [s*1.05, -.3, -.05], [s*1.04, -1.0, -.15], [s*.98, -1.5, -.25]], .24, .08, { taper: .55, seg: 10 }); }
  k.headband({ y: .45, cloth: "#2E2C40", tailLen: 1.2 });
  return k.finish();
});

/* ---------------- Shikamaru ---------------- */
defChar2("shikamaru", { name: "Shikamaru Nara", group: "Team 10", role: "Genius strategist who finds everything a drag.", h: 1.72,
  palette: ["#5F6B3A", "#22242E", "#2B3550", "#C9A23A", "#F0C8A0", "#3C3A44"],
  actions: ["idle", "walk", "shadow", "lie", "sit", "handsign", "talk"], jutsu: ["Shadow Possession", "Shadow Neck Bind"],
  does: "Lies on the rooftops watching clouds, and wins shogi against the Hokage." }, () => {
  const k = new TK.Char({ h: 1.72, heads: 6.6, sex: "m", build: .25, skin: "#F0C8A0" });
  const P = k.P, H = P.H, NV = "#2B3550", BK = "#2A2C36", HC = "#22242E";
  k.vest({ under: NV, col: "#62703C", dark: "#4E5A2E" });
  k.arms([[0, .9, BK, 1.12], [.86, 1, "#3A3C48", 1.12, { cuff: "#3A3C48" }]]);
  C2.armGuard(k, 1, "#2E3550");
  k.legs([[0, .82, NV, 1.12], [.8, 1, "#ECE6DA", 1.06]]);
  k.holster(-1, NV); k.pouch("#4E5A2E", [-H*.05, P.leg + H*.03, -H*.078]);
  k.belt("#3A3C48", { puff: 1.17 });
  k.neck(); k.hands(k.skin, { glove: "#2A2C36", fingerCol: k.skin }); k.feet("sandal", NV);
  k.collar("#62703C", { h: .045, r: 1.08 });
  k.head({ jaw: .4, face: { eye: { iris: "#2A2630", irisLight: "#4A4250", w: .3, h: .15, x: .36, iw: .36, ih: .7, lash: .055 }, brow: { col: "#1E2028", t: .024, tilt: -.015, y: .22 }, mouth: "flat", smile: "smirk", marks: [(x, U, fx, fy) => { x.strokeStyle = "rgba(60,30,30,.6)"; x.lineWidth = U*.016; for (const s of [-1, 1]){ x.beginPath(); x.moveTo(fx(s*.24), fy(-.01)); x.quadraticCurveTo(fx(s*.36), fy(.03), fx(s*.5), fy(-.01)); x.stroke(); } }] } });
  // slicked back, up into the spiky pineapple tail
  C2.cap(k, HC, { s: 1.045, front: .45, side: -.2, back: -.72 });
  // combed-back strands converging on the tie
  for (let i = 0; i < 13; i++){ const a = -1.75 + i/12*3.5, aa = Math.abs(a);
    C2.lock(k, [C2.surf(a, .4 + aa*.06 - (aa > 1.3 ? .4 : 0), 1.05), C2.surf(a*.85, .95 + (aa > 1.3 ? -.3 : 0), 1.075), C2.surf(Math.PI - a*.06, 1.12, 1.06)], .24, .045, { taper: .35, seg: 10, side: [0, 1, 0] }); }
  for (let i = 0; i < 7; i++){ const a = Math.PI*.6 + i/6*Math.PI*.8; C2.lock(k, [C2.surf(a, -.55, 1.05), C2.surf(a, .3, 1.07), C2.surf(Math.PI + (a - Math.PI)*.15, 1.05, 1.06)], .26, .045, { taper: .35, seg: 10 }); }
  // the pineapple: a tied tuft fanning up and back
  const T = [0, 1.0, -.62];
  k.add(TK.xf(new THREE.CylinderGeometry(.15*P.R, .17*P.R, .16*P.R, 14), k.hp(T[0], T[1] + .08, T[2] - .04), [-.75, 0, 0]), "#3A3C48", TK.BI.head);
  const O = [T[0], T[1] + .16, T[2] - .14];
  const tufts = [[0, 1.0, -.15], [.32, .92, -.2], [-.32, .92, -.2], [.55, .7, -.3], [-.55, .7, -.3], [.18, .95, -.55], [-.18, .95, -.55], [.62, .35, -.5], [-.62, .35, -.5], [0, .75, -.8], [.35, .55, -.75], [-.35, .55, -.75], [0, .3, -.95], [.15, 1.05, .15], [-.15, 1.05, .1]];
  tufts.forEach((d, i) => { const L = 1.0 + .22*Math.sin(i*3.3); C2.sp(k, O, [O[0] + d[0]*L*1.05, O[1] + d[1]*L, O[2] + d[2]*L], .22, .16, { bend: [d[0]*.06, .1, d[2]*.05], taper: 1.0, seg: 6, belly: .25 }); });
  for (const s of [-1, 1]){ C2.sp(k, C2.surf(s*1.05, .5, 1.05), [s*.98, -.15, .3], .14, .06, { bend: [s*.06, 0, .05], taper: .8, seg: 6 });
    k.add(TK.ellip(k.hp(s*.9, -.42, -.08), .07*P.R, .07*P.R, .07*P.R, 8, 6), "#D9B54A", TK.BI.head); }
  return k.finish();
});

/* ---------------- Ino ---------------- */
defChar2("ino", { name: "Ino Yamanaka", group: "Team 10", role: "Mind-transfer kunoichi and the florist's daughter.", h: 1.62,
  palette: ["#F2E4A6", "#6E3F8E", "#4E2C66", "#5BA4D8", "#F6D2B0", "#ECE6DA"],
  actions: ["idle", "walk", "mind", "flowers", "wave", "heal", "cheer"], jutsu: ["Mind Transfer Jutsu", "Medical Ninjutsu"],
  does: "Runs the Yamanaka flower shop and knows every rumour in the village." }, () => {
  const k = new TK.Char({ h: 1.62, heads: 6.3, sex: "f", build: .05, skin: SKIN.light });
  const P = k.P, H = P.H, PU = "#6E3F8E", PD = "#4E2C66", BN = "#ECE6DA", HC = "#F2E4A6", HS = "#D9C27A";
  // crop top over a bare midriff, mesh at the sides
  k.torso(v => (v.y > P.leg + H*.15 ? PU : v.y > P.leg + H*.06 ? (Math.abs(v.x) > H*.06 ? "#C9B7A6" : k.skin) : PD), { puff: 1.06, bust: 1.08 });
  k.add(TK.loft([{ c: [0, P.leg + H*.15, H*.006], rx: H*.083, rz: H*.062 }, { c: [0, P.leg + H*.165, H*.007], rx: H*.085, rz: H*.063 }], 24, { top: 0, bot: 0 }), PD, k.wTorso());
  k.add(TK.xf(TK.rbox(H*.008, H*.05, H*.006, H*.002, 1), [0, P.shY - H*.03, H*.07]), PD, TK.BI.chest);
  k.collar(PU, { h: .03, r: .98 });
  k.robe(PU, P.leg + H*.065, P.leg - H*.15, { w0: P.hipW*1.1, w1: P.hipW*1.62, d0: H*.07, d1: H*.095 });
  k.add(TK.loft([{ c: [0, P.leg + H*.05, 0], rx: P.hipW*1.13, rz: H*.073 }, { c: [0, P.leg + H*.075, 0], rx: P.hipW*1.1, rz: H*.071 }], 22, { top: 0, bot: 0 }), PD, k.wTorso());
  // bare shoulders, purple arm warmers with bandages above
  k.arms([[0, .38, k.skin], [.36, .5, BN, 1.1], [.5, 1, PU, 1.18, { cuff: PD, flare: .2 }]]);
  for (const s of [-1, 1]) k.wraps("leg", s, .14, .45, BN, { puff: 1.04 });
  k.legs([[0, .16, k.skin]]);
  k.legs([[.43, .82, k.skin], [.8, 1, "#3A3046", 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("boot", "#3A3046");
  k.head({ jaw: .44, face: { eye: { iris: "#5BA4D8", irisLight: "#BFE4FF", w: .32, h: .29, x: .37, fem: true, hide: -1 }, brow: { col: "#C9AE60", t: .018 }, mouth: "smile", smile: "grin" } });
  // hair: pulled up into a long high ponytail, long fringe over her right eye
  C2.cap(k, HC, { s: 1.06, front: .6, side: -.25, back: -.8 });
  for (let i = 0; i < 10; i++){ const a = -1.5 + i/9*3; if (a < -.2 && a > -1.2) continue; C2.sp(k, C2.surf(a, .45, 1.05), C2.surf(Math.PI + a*.1, .95, 1.03), .24, .05, { bend: [0, .2, 0], taper: .3, seg: 8 }); }
  const T = [0, .78, -.92];
  k.add(TK.loft([{ c: [0, -.08*P.R, 0], rx: .17*P.R, rz: .17*P.R }, { c: [0, .08*P.R, 0], rx: .16*P.R, rz: .16*P.R }], 12, { top: 0, bot: 0 }).rotateX(-1.1).translate(...k.hp(...T)), PD, TK.BI.head);
  const C = [[0, .86, -1.02], [0, .98, -1.38], [0, .45, -1.68], [0, -.8, -1.72], [0, -2.6, -1.58], [0, -4.4, -1.55], [0, -6.0, -1.6]];
  const prof = t => (t < .12 ? .55 + t*3.5 : 1 - (t - .12)*.75);
  k.add(TK.tube(C.map(q => k.hp(...q)), t => [P.R*.4*prof(t), P.R*.3*prof(t)], 10, { seg: 30, side: [1, 0, 0] }), HC, C2.wHair(k));
  for (let i = 0; i < 12; i++){ const ph = i/12*Math.PI*2, L = .6 + .5*Math.abs(Math.sin(i*2.7));
    const pts = C.slice(1).map((q, j) => { const t = (j + 1)/(C.length - 1), r = prof(t); return [q[0] + Math.cos(ph)*.36*r, q[1], q[2] + Math.sin(ph)*.26*r]; });
    const e = pts[pts.length - 1]; pts.push([e[0]*1.3, e[1] - L, e[2] + .04]);
    C2.lock(k, pts, .14, .06, { taper: .3, seg: 20, col: i % 3 ? HC : HS, wt: C2.wHair(k), side: [-Math.sin(ph), 0, Math.cos(ph)] }); }
  // the bang over her right eye and a thin lock on the other side
  C2.sp(k, C2.surf(-.15, 1.15, 1.06), [-.52, -.95, .9], .36, .07, { mid2: [-.48, .1, 1.06], bend: [-.15, .1, .1], taper: .55, seg: 12 });
  C2.sp(k, C2.surf(-.45, .9, 1.06), [-.82, -1.0, .6], .26, .07, { mid2: [-.8, .0, .82], taper: .6, seg: 10 });
  C2.sp(k, C2.surf(-.05, 1.0, 1.06), [-.2, .15, 1.0], .2, .06, { bend: [0, .05, .12], taper: .7, seg: 6 });
  C2.sp(k, C2.surf(.85, .7, 1.06), [.88, -1.2, .42], .14, .05, { mid2: [.93, -.2, .5], taper: .6, seg: 10 });
  k.prop("flowers", "handR", g => { const parts = [[TK.xf(new THREE.CylinderGeometry(.006, .006, .2, 5), [0, .06, 0]), "#4E8A3A"]];
    [["#F06A8A", 0, .17, 0], ["#F7D24A", .03, .15, .02], ["#9A6AD0", -.03, .16, -.01], ["#FFFFFF", .015, .19, -.02], ["#F06A8A", -.02, .18, .03]].forEach(f => parts.push([TK.ellip([f[1], f[2], f[3]], .022, .016, .022, 8, 6), f[0]]));
    g.add(TK.mesh(parts)); g.position.set(-.01, -.11, .04); g.rotation.set(.3, 0, 0); g.visible = false; });
  return k.finish();
});

/* ---------------- Choji ---------------- */
defChar2("choji", { name: "Choji Akimichi", group: "Team 10", role: "Big-hearted Akimichi; never call him fat.", h: 1.72,
  palette: ["#C23A2E", "#8E4A28", "#2A2A30", "#EDE3C6", "#EBC096", "#7A2420"],
  actions: ["idle", "walk", "expand", "eat", "punch", "sit"], jutsu: ["Expansion Jutsu", "Human Boulder", "Butterfly Mode"],
  does: "Shares chips (mostly) and eats barbecue with Team 10 every payday." }, () => {
  const k = new TK.Char({ h: 1.72, heads: 6, sex: "m", build: 1, skin: SKIN.warm, shoulders: 1.08, hips: 1.1 });
  const P = k.P, H = P.H, RD = "#C23A2E", RS = "#8E2620", BK = "#2A2A30", HC = "#8E4A28";
  // red armour shell with plate seams over a black body suit
  k.torso(v => (v.y > P.shY - H*.025 || v.y < P.leg + H*.05 ? BK : RD), { puff: 1.1, belly: 1 });
  C2.ring(k, P.leg + H*.12, H*.082*1.2*1.4*1.1*1.012, H*.114*1.1*1.012, H*.005, RS, k.wTorso(), H*.029, 30, 2.4);
  C2.ring(k, P.leg + H*.17, H*.092*1.2*1.3*1.1*1.012, H*.108*1.1*1.012, H*.005, RS, k.wTorso(), H*.026, 30, 2.4);
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.034, H*.034, H*.008, 18, 8), [0, P.shY - H*.075, H*.105]), "#EDE3C6", TK.BI.chest);
  k.add(TK.xf(TK.tube(Array.from({ length: 21 }, (_, i) => { const a = i/20*Math.PI*2; return [Math.sin(a)*H*.026, Math.cos(a)*H*.026, 0]; }), () => [H*.003, H*.003], 5, { seg: 40 }), [0, P.shY - H*.075, H*.112]), RS, TK.BI.chest);
  for (const s of [-1, 1]) k.add(TK.xf(TK.loft([{ c: [0, -H*.03, 0], rx: H*.05, rz: H*.05 }, { c: [0, 0, 0], rx: H*.052, rz: H*.054 }], 16, { top: H*.03 }), [s*(k.armX + H*.005), P.arm - H*.005, 0], [0, 0, -s*.35]), RD, s > 0 ? TK.BI.upperArmL : TK.BI.upperArmR);
  k.robe(v => (Math.abs(Math.atan2(v.x, v.z)) % .9 < .04 ? RS : RD), P.leg + H*.05, P.leg - H*.11, { w0: P.hipW*1.5, w1: P.hipW*1.75, d0: H*.11, d1: H*.125 });
  k.belt("#EDE3C6", { y: P.leg + H*.055, puff: 1.42 });
  k.arms([[0, .82, BK, 1.08], [.6, .86, RD, 1.18, { cuff: RS }], [.86, 1, k.skin]]);
  k.legs([[0, .82, BK, 1.08], [.8, 1, "#ECE6DA", 1.06]]);
  k.neck(); k.hands(k.skin, { scale: 1.15 }); k.feet("sandal", BK, { scale: 1.08 });
  k.head({ jaw: .12, wide: 1.14, chin: .7, face: { eye: { iris: "#3A2A22", w: .22, h: .18, x: .38, iw: .3, ih: .5, lash: .055 }, brow: { col: "#6A3418", t: .05, tilt: .03 }, mouth: "smile", smile: "grin", marks: [TK.MARK.swirls] } });
  // long, wild, spiky reddish-brown mane flowing back from under the headband
  C2.cap(k, HC, { s: 1.08, front: .5, side: -.05, back: -1.0, backPuff: .1 });
  for (let i = 0; i < 15; i++){ const a = Math.PI*.62 + i/14*Math.PI*.76, sa = Math.sin(a), ca = Math.cos(a), L = 1 + .18*Math.sin(i*2.3);
    const side = Math.abs(sa) > .8 ? .55 : 1; C2.lock(k, [C2.surf(a, .45, 1.05), C2.surf(a, -.1, 1.22), [sa*1.45*L, -.9*L*side - .3, Math.min(ca*1.4, -.6)], [sa*(1.5 + .25*side)*L, -1.7*L*side - .35*Math.abs(ca) - .2, Math.min(ca*1.55, -.8)]], .38, .15, { taper: 1.0, seg: 10 }); }
  for (let i = 0; i < 11; i++){ const a = Math.PI*.6 + i/10*Math.PI*.8, sa = Math.sin(a), ca = Math.cos(a);
    C2.lock(k, [C2.surf(a, .95, 1.05), C2.surf(a, .2, 1.25), [sa*1.15, -1.4, Math.min(ca*1.45, -.9)], [sa*1.2, -2.7 - .3*Math.sin(i*1.7), Math.min(ca*1.4, -1.05)]], .32, .13, { taper: 1.0, seg: 10 }); }
  for (let i = 0; i < 7; i++){ const a = Math.PI*.75 + i/6*Math.PI*.5; C2.sp(k, C2.surf(a, .8, 1.05), [Math.sin(a)*1.5, .9 + .2*Math.sin(i*2.1), Math.cos(a)*1.4], .3, .13, { bend: [0, .2, 0], taper: 1.0 }); }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) C2.sp(k, C2.surf(s*(1.35 + j*.25), .35 - j*.1, 1.06), [s*(1.55 + j*.1), -.1 - j*.35, -.3 - j*.3], .26, .12, { bend: [s*.1, .1, 0], taper: 1.0, seg: 6 });
  for (let i = 0; i < 6; i++){ const a = -.6 + i*.24; C2.sp(k, C2.surf(a*.8, 1.0, 1.05), [Math.sin(a)*1.0, 1.32 + .1*Math.sin(i*2.7), .7], .22, .1, { bend: [0, .1, .05], taper: 1.0, seg: 6 }); }
  k.headband({ y: .48, cloth: "#2A2A30", tailLen: 1.0, r: 1.1 });
  k.prop("chopsticks", "handR", g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.003, .004, .2, 5), [.008, -.06, .05], [1.2, 0, 0]), "#C8A070"], [TK.xf(new THREE.CylinderGeometry(.003, .004, .2, 5), [-.008, -.06, .05], [1.2, 0, 0]), "#C8A070"]])); g.position.set(0, -.04, .02); g.visible = false; });
  k.prop("bowl", "handL", g => { g.add(TK.mesh([[TK.xf(TK.rbox(.12, .16, .04, .012, 2), [0, 0, 0]), "#E8B030"], [TK.xf(TK.rbox(.1, .05, .042, .01, 1), [0, .02, .001]), "#C8322A"]])); g.position.set(.02, -.13, .06); g.rotation.set(-.4, 0, 0); g.visible = false; });
  return k.finish();
});

/* ---------------- Kiba ---------------- */
defChar2("kiba", { name: "Kiba Inuzuka", group: "Team 8", role: "Loud, loyal dog-nin who fights fang to fang with Akamaru.", h: 1.72,
  palette: ["#4A4C56", "#D9CFC0", "#4A3022", "#B8282A", "#E3B48C", "#2A2A34"],
  actions: ["idle", "walk", "run", "fang", "crouch", "shout", "headpat"], jutsu: ["Fang Over Fang", "Man Beast Clone"],
  does: "Races Akamaru across the rooftops and picks fights with Naruto about who's faster." }, () => {
  const k = new TK.Char({ h: 1.72, heads: 6.5, sex: "m", build: .35, skin: "#E3B48C" });
  const P = k.P, H = P.H, GR = "#4A4C56", GD = "#363842", FUR = "#D9CFC0", BK = "#2A2A34", HC = "#4A3022";
  k.torso(v => (Math.abs(v.x) < H*.005 && v.z > 0 ? "#22232A" : v.y < P.leg + H*.05 ? GD : GR), { puff: 1.2 });
  k.robe(GR, P.leg + H*.06, P.leg - H*.05, { w0: P.hipW*1.3, w1: P.hipW*1.45, d0: H*.085, d1: H*.092 });
  C2.ring(k, P.leg - H*.05, P.hipW*1.45, H*.092, H*.007, GD, k.wRobe(), 0, 26);
  for (const s of [-1, 1]) k.pouch(GD, [s*H*.055, P.leg + H*.12, H*.09], { w: .035, h: .035, d: .014 });
  // fur-lined hood bunched around the neck and shoulders
  for (let i = 0; i < 16; i++){ const a = (i/16)*Math.PI*2, r = H*.068 + (Math.cos(a) < 0 ? H*.006 : 0);
    k.add(TK.ellip([Math.sin(a)*r, P.shY + H*.012 + Math.sin(i*2.7)*H*.004 - (Math.cos(a) < 0 ? H*.012 : 0), Math.cos(a)*r*.92 - H*.008], H*.024, H*.019, H*.02, 8, 6), FUR, TK.BI.chest); }
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.07, H*.045, H*.018, 16, 10), [0, P.shY - H*.03, -H*.083], [-.35, 0, 0]), GR, TK.BI.chest);
  { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.35, 0, 0)); const pts = Array.from({ length: 25 }, (_, i) => { const a = i/24*Math.PI*2, v = new THREE.Vector3(Math.cos(a)*H*.066, Math.sin(a)*H*.042, H*.006).applyMatrix4(m); return [v.x, v.y + P.shY - H*.03, v.z - H*.083]; });
    k.add(TK.tube(pts, () => [H*.009, H*.009], 6, { seg: 40 }), FUR, TK.BI.chest); }
  k.arms([[0, .9, GR, 1.22, { cuff: FUR }], [.9, 1, k.skin]]);
  k.legs([[0, .82, BK, 1.12], [.8, 1, BK, 1.05]]);
  k.wraps("leg", -1, .55, .8, "#ECE6DA", { puff: 1.14 });
  k.neck(); k.hands(k.skin, { glove: "#2A2A34", fingerCol: k.skin }); k.feet("sandal", BK);
  k.head({ jaw: .42, face: { eye: { iris: "#5A3A20", irisLight: "#8A6038", w: .3, h: .22, x: .37, style: "rings", iw: .34, ih: .55 }, brow: { col: "#3A2418", t: .03, tilt: .05 }, mouth: "smirk", smile: "grin", marks: [TK.MARK.fangs, (x, U, fx, fy, st) => { if (st !== "happy" && st !== "fierce"){ x.fillStyle = "#FFFFFF"; x.beginPath(); x.moveTo(fx(.04), fy(-.62)); x.lineTo(fx(.1), fy(-.62)); x.lineTo(fx(.07), fy(-.71)); x.closePath(); x.fill(); x.strokeStyle = "#2A1A16"; x.lineWidth = U*.008; x.stroke(); } }] } });
  // messy spiky brown hair, wilder at the back
  C2.cap(k, HC, { s: 1.07, front: .5, side: -.25, back: -.75 });
  for (let i = 0; i < 14; i++){ const a = Math.PI*.3 + i/13*Math.PI*1.4, sa = Math.sin(a), ca = Math.cos(a), L = .65 + .2*Math.sin(i*2.9);
    C2.sp(k, C2.surf(a, .3, 1.05), [sa*(.95 + L*.55), .1 + L*.35 - Math.max(0, -ca)*.6, ca*(.95 + L*.5) - .15], .32, .13, { bend: [0, .15, 0], taper: .9, seg: 6 }); }
  for (let i = 0; i < 10; i++){ const a = Math.PI*.2 + i/9*Math.PI*1.6, sa = Math.sin(a), ca = Math.cos(a);
    C2.sp(k, C2.surf(a, .95, 1.03), [sa*1.35, 1.25 + .15*Math.sin(i*3.7), ca*1.25 - .3], .33, .14, { bend: [0, .15, 0], taper: .9, seg: 6 }); }
  C2.sp(k, [0, 1.0, 0], [.1, 1.55, -.5], .3, .14, { taper: .9 }); C2.sp(k, [0, .95, .2], [-.3, 1.5, .2], .28, .13, { taper: .9 });
  for (const b of [[-.45, .7, .7, -.62, .05, 1.0], [-.05, .75, .75, -.1, .1, 1.08], [.35, .7, .72, .5, .08, 1.0]]) C2.sp(k, [b[0], b[1], b[2]], [b[3], b[4], b[5]], .24, .09, { bend: [0, 0, .12], taper: .9 });
  k.headband({ y: .4, cloth: "#2A2A34", tailLen: 1.1 });
  return k.finish();
});

/* ---------------- Shino ---------------- */
defChar2("shino", { name: "Shino Aburame", group: "Team 8", role: "Silent bug-host. Logical. Easily forgotten (he noticed).", h: 1.76,
  palette: ["#6A7058", "#4C5240", "#1A1A22", "#2B2E3A", "#E3BC98", "#2A2420"],
  actions: ["idle", "walk", "bugs", "handsign", "meditate"], jutsu: ["Parasitic Insects", "Insect Clone"],
  does: "Studies beetles in the forest by the training grounds, sunglasses on, always." }, () => {
  const k = new TK.Char({ h: 1.76, heads: 6.8, sex: "m", build: .3, skin: "#E3BC98" });
  const P = k.P, H = P.H, CO = "#6A7058", CD = "#4C5240", NV = "#2B2E3A";
  // long high-collared coat down past the knees
  k.torso(v => (Math.abs(v.x) < H*.005 && v.z > 0 ? CD : CO), { puff: 1.24 });
  k.robe(v => (Math.abs(v.x) < H*.006 && v.z > 0 ? CD : CO), P.leg + H*.07, P.knee - H*.06, { w0: P.hipW*1.4, w1: P.hipW*1.85, d0: H*.095, d1: H*.12 });
  C2.ring(k, P.knee - H*.06, P.hipW*1.85, H*.12, H*.006, CD, k.wRobe(), 0, 28);
  k.belt(CD, { y: P.leg + H*.08, puff: 1.32 });
  for (let i = 0; i < 4; i++) k.add(TK.xf(TK.ellip([0, 0, 0], H*.006, H*.006, H*.004, 6, 4), [H*.012, P.shY - H*.05 - i*H*.045, H*.1 - i*H*.002]), "#2A2420", k.wTorso());
  k.arms([[0, .97, CO, 1.32, { cuff: CD, flare: .25 }]]);

  k.legs([[0, .84, NV, 1.1], [.82, 1, NV, 1.05]]);
  k.neck(CO); k.hands(k.skin, { glove: "#2A2420", fingerCol: "#2A2420" }); k.feet("sandal", NV);
  k.head({ jaw: .4, mask: CO, maskY: -.25, face: { eye: { iris: "#1A1A22", w: .3, h: .2, x: .36, style: "flat" }, brow: { none: true } } });
  // the tall collar hiding the lower face
  const R = P.R, cz = R*.02;
  k.add(TK.loft([{ c: [0, P.shY - H*.01, cz - R*.1], rx: R*1.15, rz: R*1.05 }, { c: [0, P.headC - R*.6, cz], rx: R*1.06, rz: R*1.12 }, { c: [0, P.headC - R*.18, cz + R*.04], rx: R*1.08, rz: R*1.12 }], 26, {}), (v, n) => (v.y > P.headC - R*.24 ? CD : CO), v => { const kk = TK.sm(P.shY, P.headC - R*.5, v.y); return [[TK.BI.chest, 1 - kk*.6], [TK.BI.neck, kk*.6]]; });
  k.add(TK.xf(TK.rbox(R*.06, R*1.0, R*.05, R*.02, 1), [0, P.headC - R*.7, cz + R*1.13]), CD, TK.BI.neck);
  // hood up over short spiky hair
  C2.cap(k, CO, { s: 1.12, front: .58, side: -1.1, back: -1.4, backPuff: .06 });
  k.hairCol = "#2A2420";
  for (let i = 0; i < 5; i++){ const a = -.6 + i*.3; C2.sp(k, C2.surf(a*.8, .85, 1.02), C2.surf(a*1.2 + .12, .5, 1.115), .22, .05, { bend: [0, .05, .1], taper: .9, seg: 5 }); }
  // round dark glasses
  for (const s of [-1, 1]){ k.add(TK.xf(new THREE.CylinderGeometry(.2*R, .2*R, .05*R, 18), k.hp(s*.36, -.05, .86), [Math.PI/2, s*.32, 0]), "#16161E", TK.BI.head);
    k.add(TK.xf(new THREE.TorusGeometry(.2*R, .025*R, 5, 20), k.hp(s*.36, -.05, .88), [0, s*.32, 0]), "#3A3A44", TK.BI.head);
    k.add(TK.tube([k.hp(s*.56, .0, .78), k.hp(s*.85, .02, .45), k.hp(s*.95, .0, .05)], () => [R*.02, R*.02], 4, { seg: 6 }), "#3A3A44", TK.BI.head); }
  k.add(TK.tube([k.hp(-.17, -.02, .9), k.hp(0, .02, .93), k.hp(.17, -.02, .9)], () => [R*.02, R*.02], 4, { seg: 6 }), "#3A3A44", TK.BI.head);
  for (const s of [-1, 1]) k.add(TK.xf(TK.ellip([0, 0, 0], .06*R, .03*R, .01*R, 8, 4), k.hp(s*.42, .05, .9), [0, s*.32, .5*s]), "#8A8EA0", TK.BI.head);
  return k.finish();
});

/* ---------------- Rock Lee ---------------- */
defChar2("lee", { name: "Rock Lee", group: "Team Guy", role: "Taijutsu-only prodigy of hard work and youth!", h: 1.72,
  palette: ["#3C8E3A", "#F28C28", "#141418", "#62703C", "#F3CDA6", "#C8322A"],
  actions: ["idle", "walk", "run", "punch", "kick", "pose", "pushups", "shout"], jutsu: ["Leaf Hurricane", "Primary Lotus", "Eight Gates"],
  does: "Does five hundred laps of the village on his hands, then five hundred more." }, () => {
  const k = new TK.Char({ h: 1.72, heads: 6.5, sex: "m", build: .3, skin: SKIN.fair });
  const P = k.P, H = P.H, GN = "#3C8E3A", OR = "#F28C28", BK = "#141418";
  k.vest({ under: GN, col: "#62703C", dark: "#4E5A2E" });
  k.arms([[0, .78, GN, 1.06]]);
  for (const s of [-1, 1]) k.wraps("arm", s, .76, 1, "#EFE8DA", { puff: 1.04, step: .012 });
  k.legs([[0, .5, GN, 1.06], [.52, .86, OR, 1.16, { cuff: "#D8701C" }], [.85, 1, GN, 1.05]]);
  for (const s of [-1, 1]){ const X = s*k.legX; k.add(TK.loft([{ c: [X, P.knee + H*.0, 0], rx: H*.045, rz: H*.045 }, { c: [X, P.knee + H*.018, 0], rx: H*.043, rz: H*.043 }], 14, { top: 0, bot: 0 }), "#D8701C", k.wLeg(s)); }
  // red headband worn as a belt, plate in front
  k.belt("#C8322A", { puff: 1.17 });
  k.add(TK.xf(TK.bendZ(TK.rbox(H*.05, H*.024, H*.005, H*.004, 2), 1/(H*.08)), [0, P.leg + H*.07, H*.083]), "#B9C2CC", k.wTorso());
  k.add(TK.xf(TK.tube(Array.from({ length: 12 }, (_, i) => { const a = i*.5, r = H*(.001 + a*.001); return [Math.cos(a + 1.6)*r, Math.sin(a + 1.6)*r, 0]; }), () => [H*.0009, H*.0009], 4, { seg: 14 }), [0, P.leg + H*.07, H*.087]), "#5E6A78", k.wTorso());
  for (const s of [-1, 1]) k.add(TK.tube([[s*H*.03, P.leg + H*.07, -H*.08], [s*H*.04, P.leg + H*.03, -H*.09], [s*H*.05, P.leg - H*.02, -H*.088]], t => [H*.01, H*.003], 6, { seg: 6, side: [1, 0, 0] }), "#C8322A", k.wTorso());
  k.neck(); k.hands("#EFE8DA", { fingerCol: k.skin }); k.feet("sandal", "#2C3550");
  k.head({ jaw: .45, chin: 1.1, face: { eye: { iris: "#121216", irisLight: "#121216", irisDark: "#121216", w: .3, h: .32, x: .37, iw: .2, ih: .3, lash: .06 }, brow: { none: true }, mouth: "smile", smile: "grin", marks: [(x, U, fx, fy) => { x.strokeStyle = "rgba(42,26,22,.6)"; x.lineWidth = U*.014; for (const s of [-1, 1]){ x.beginPath(); x.ellipse(fx(s*.37), fy(-.08), U*.17, U*.17, 0, 0, Math.PI*2); x.stroke(); } }] } });
  // glossy bowl cut with a blunt edge and highlight band, and real 3-D eyebrows
  const R = P.R;
  C2.cap(k, BK, { s: 1.13, front: .4, side: -.05, back: -.45, puff: .06, fp: 3 });
  for (const [a0, a1, b] of [[-.9, -.25, .62], [.25, .9, .62]]){ const pts = []; for (let i = 0; i <= 8; i++){ const p = C2.surf(TK.lerp(a0, a1, i/8), b, 1.14); pts.push(k.hp(p[0], p[1]*1.05, p[2])); }
    k.add(TK.tube(pts, t => [R*.05*Math.sin(Math.max(.06, t)*Math.PI), R*.01], 5, { seg: 14, side: [0, 1, 0] }), "#4A5470", TK.BI.head); }
  for (const s of [-1, 1]){ const bp = [[s*.13, .2], [s*.36, .27], [s*.6, .2]].map(q => k.hp(q[0], q[1], C2.faceZ(q[0], q[1], .45) + .03));
    k.add(TK.tube(bp, t => [R*.085*(1 - t*.3), R*.035], 6, { seg: 10, side: [0, 1, 0] }), BK, TK.BI.head); }
  return k.finish();
});

/* ---------------- Tenten ---------------- */
defChar2("tenten", { name: "Tenten", group: "Team Guy", role: "Weapons mistress; never misses.", h: 1.6,
  palette: ["#E68AA8", "#7A2238", "#4A3024", "#2E2A3A", "#F3CDA6", "#E8D8B0"],
  actions: ["idle", "walk", "run", "throw", "summon", "cheer"], jutsu: ["Twin Rising Dragons", "Manipulated Tools"],
  does: "Hits bullseyes on the training posts and haggles at the weapon shop." }, () => {
  const k = new TK.Char({ h: 1.6, heads: 6.2, sex: "f", build: .15, skin: SKIN.fair });
  const P = k.P, H = P.H, PK = "#E68AA8", BG = "#7A2238", PN = "#2E2A3A", HC = "#4A3024";
  // qipao-style top: pink with burgundy diagonal placket, frog buttons and hem
  k.torso(v => { const vy = P.shY - v.y; if (v.y < P.leg + H*.04) return PN; if (v.z > 0 && Math.abs(v.x + H*.045 - vy*.35) < H*.006 && vy > 0 && vy < H*.13) return BG; return PK; }, { puff: 1.08, bust: 1.02 });
  k.robe(PK, P.leg + H*.05, P.leg - H*.07, { w0: P.hipW*1.22, w1: P.hipW*1.55, d0: H*.078, d1: H*.096 });
  C2.ring(k, P.leg - H*.07, P.hipW*1.55, H*.096, H*.006, BG, k.wRobe(), 0, 26);
  k.collar(BG, { h: .04, r: .95 });
  for (let i = 0; i < 3; i++) k.add(TK.xf(TK.rbox(H*.014, H*.004, H*.004, H*.0015, 1), [-H*.03 + i*H*.012, P.shY - H*.035 - i*H*.035, H*.07 + (i ? H*.01 : 0)]), "#F2E6C8", TK.BI.chest);
  k.belt(BG, { y: P.leg + H*.06, puff: 1.1 });
  k.arms([[0, .12, PK, 1.25, { cuff: BG }], [.1, .8, k.skin], [.78, 1, "#3A2A34", 1.08]]);
  k.legs([[0, .84, PN, 1.08], [.82, 1, PN, 1.05]]);
  k.holster(1, PN);
  k.neck(); k.hands(k.skin, { glove: "#3A2A34", fingerCol: k.skin }); k.feet("sandal", PN);
  k.head({ jaw: .44, face: { eye: { iris: "#6A4028", irisLight: "#B88A5A", w: .32, h: .3, x: .37, fem: true }, brow: { col: "#3A2418", t: .02 }, mouth: "smile", smile: "grin" } });
  // hair pulled up into two Chinese buns, centre-parted short fringe
  const R = P.R;
  C2.cap(k, HC, { s: 1.06, front: .5, side: -.2, back: -.75 });
  for (let i = 0; i < 12; i++){ const a = -1.6 + i/11*3.2, s = Math.sign(a) || 1; C2.sp(k, C2.surf(a, .3 + Math.abs(a)*.08, 1.05), C2.surf(s*.75, 1.0, 1.04), .26, .05, { bend: [0, .15, 0], taper: .3, seg: 8 }); }
  for (let i = 0; i < 10; i++){ const a = Math.PI*.55 + i/9*Math.PI*.9, s = Math.sign(Math.sin(a)) || 1; C2.sp(k, C2.surf(a, -.25, 1.05), C2.surf(s*1.0, 1.0, 1.03), .28, .05, { bend: [0, .1, -.1], taper: .3, seg: 8 }); }
  for (const s of [-1, 1]){ const c = [s*.62, 1.02, -.05];
    k.add(TK.xf(TK.ellip([0, 0, 0], .4*R, .36*R, .4*R, 18, 12), k.hp(...c), [0, 0, -s*.4]), HC, TK.BI.head);
    const sw = []; for (let a = 0; a < Math.PI*5; a += .3){ const r = .4*(1 - a/(Math.PI*5.5)), y = Math.sqrt(Math.max(0, .36*.36 - r*r*.8))*1.02; sw.push([Math.cos(a)*r, y, Math.sin(a)*r]); }
    const g = TK.tube(sw.map(p => [p[0]*R, p[1]*R, p[2]*R]), () => [R*.03, R*.02], 5, { seg: 70 }); TK.xf(g, k.hp(...c), [0, 0, -s*.4]);
    k.add(g, "#3A2418", TK.BI.head);
    C2.sp(k, [s*.6, .8, .3], [s*.82, -.35, .55], .18, .06, { bend: [s*.1, 0, .12], taper: .7, seg: 8 }); }
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) C2.sp(k, C2.surf(s*(.08 + j*.22), 1.1, 1.05), C2.surf(s*(.3 + j*.3), .32 - j*.06, 1.13), .2, .06, { bend: [s*.06, .08, .12], taper: .7, seg: 7 });
  k.headband({ y: .5, cloth: "#2E2A3A", tails: true, tailLen: .9 });
  C2.scrollProp(k, .46, .06, "#E8D8B0", BG, [.0, .02, -.175], [0, 0, .75]);
  return k.finish();
});
