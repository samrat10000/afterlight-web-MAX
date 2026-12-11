const defChar3 = (id, meta, build) => TK.def("character", id, meta, build);
/* ============================================================
   CAST 3 (KC3) — Konoha jōnin, Hokage and friends.
   Helpers live on C3 (cut / lined shells, long hair locks weighted head→chest, canvas kanji decals).
   Head space: x right (char left), y up, z forward, units of head radius R.
============================================================ */
const C3 = {};
// drop triangles whose centroid matches drop(x, y, z) (open fronts of haori, mouth holes...)
C3.cut = (geo, drop) => { if (!geo.index){ const n = geo.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); geo.setIndex(ix); }
  const p = geo.attributes.position, ix = geo.index, out = [];
  for (let i = 0; i < ix.count; i += 3){ const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
    const x = (p.getX(a) + p.getX(b) + p.getX(c))/3, y = (p.getY(a) + p.getY(b) + p.getY(c))/3, z = (p.getZ(a) + p.getZ(b) + p.getZ(c))/3;
    if (!drop(x, y, z)) out.push(a, b, c); }
  geo.setIndex(out); return geo; };
// inward-facing copy so an open garment shows a lining instead of a see-through hole
C3.lining = (geo, inset) => { const g = geo.clone(); if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - n.getX(i)*inset, p.getY(i) - n.getY(i)*inset, p.getZ(i) - n.getZ(i)*inset);
  const ix = g.index, arr = []; for (let i = 0; i < ix.count; i += 3) arr.push(ix.getX(i), ix.getX(i + 2), ix.getX(i + 1)); g.setIndex(arr); g.computeVertexNormals(); return g; };
// open front with a clean edge: front verts inside the gap slide to its edge, triangles bridging the gap go
C3.open = (geo, gw) => { const p = geo.attributes.position, side = new Int8Array(p.count);
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = gw(y); if (z > 0 && w > 0 && Math.abs(x) < w){ side[i] = x > 1e-6 ? 1 : x < -1e-6 ? -1 : 2; p.setX(i, (x >= 0 ? 1 : -1)*w); } }
  const ix = geo.index, out = []; for (let i = 0; i < ix.count; i += 3){ const a = side[ix.getX(i)], b = side[ix.getX(i + 1)], c = side[ix.getX(i + 2)];
    if (a === 2 || b === 2 || c === 2 || a*b < 0 || b*c < 0 || a*c < 0 || (a && b && c)) continue; out.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
  geo.setIndex(out); geo.computeVertexNormals(); return geo; };
// run fn() with every k.add() routed through a cut (fn(x,y,z) -> drop) or an opening ({gap: y -> half width}) + optional lining
C3.within = (k, drop, lin, inset, fn) => { const o = k.add; k.add = function(g, c, w){ if (!g.index){ const n = g.attributes.position.count, ix = []; for (let i = 0; i < n; i++) ix.push(i); g.setIndex(ix); }
    if (drop && drop.gap) C3.open(g, drop.gap); else if (drop) C3.cut(g, drop); o.call(k, g, c, w); if (lin) o.call(k, C3.lining(g, inset), lin, w); return k; }; try { fn(); } finally { k.add = o; } };
// long hair blends from the head to the chest so it rests on the back
C3.hairW = k => { const P = k.P, BI = TK.BI; return v => { const y = v.y ?? v[1];
  const a = TK.sm(P.chin, P.shY - P.H*.02, y); if (a < 1) return [[BI.head, 1 - a], [BI.chest, a]];
  const b = TK.sm(P.shY - P.H*.1, P.leg + P.H*.08, y); return [[BI.chest, 1 - b*.6], [BI.spine, b*.6]]; }; };
// a lock of hair through head-space points; width faces around the head (curtain), belly bulges mid-length
C3.lock = (k, pts, w, t, o = {}) => { const R = k.P.R, V = pts.map(q => new THREE.Vector3(...k.hp(q[0], q[1], q[2])));
  const a = new THREE.Vector3(...pts[0]), b = new THREE.Vector3(...pts[pts.length - 1]), d = b.clone().sub(a).normalize(), out = new THREE.Vector3(a.x, 0, a.z);
  if (out.lengthSq() < 1e-4) out.set(0, 0, -1); out.normalize();
  const side = o.side || new THREE.Vector3().crossVectors(out, d).toArray();
  const taper = o.taper ?? .7, endW = o.endW ?? 0, belly = o.belly ?? .25;
  const g = TK.tube(V, q => { const kk = Math.pow(1 - q, taper*.9)*(1 + Math.sin(q*Math.PI)*belly); return [Math.max(w*R*endW, w*R*kk), Math.max(t*R*endW, t*R*kk)]; }, o.radial || 6, { seg: o.seg || 10, side, capEnd: endW > 0 });
  k.add(g, o.col || k.hairCol, o.wt || C3.hairW(k)); return k; };
// a shell shaped like the (deformed) skull: beards, goatees, face guards; keep(x,y,z) in head units
C3.shell = (k, col, o, keep, wt) => { const P = k.P, R = P.R, g = new THREE.SphereGeometry(1, o.ws || 36, o.hs || 28), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, o.jaw ?? .4, o.chin ?? 1, o.wide ?? 1); v.multiplyScalar(o.s || 1.05); p.setXYZ(i, v.x, v.y, v.z); }
  C3.cut(g, (x, y, z) => !keep(x, y, z));
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i)*R, p.getY(i)*R + P.headC, p.getZ(i)*R + (o.dz || 0)*R);
  g.deleteAttribute("uv"); g.computeVertexNormals(); k.add(g, col, wt ?? TK.BI.head); return g; };
// soft shell: mask(x,y,z) 0..1 per vertex; covered verts lift to scale s, the rest sink under the skin (smooth edges, no stair-steps)
C3.softShell = (k, col, o, mask, wt) => { const P = k.P, R = P.R, g = new THREE.SphereGeometry(1, o.ws || 48, o.hs || 36), p = g.attributes.position, v = new THREE.Vector3(), m = [];
  for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, o.jaw ?? .4, o.chin ?? 1, o.wide ?? 1); const q = mask(v.x, v.y, v.z); m.push(q); v.multiplyScalar(TK.lerp(o.sIn || .96, o.s || 1.05, q)); p.setXYZ(i, v.x, v.y, v.z); }
  const ix = g.index, out = []; for (let i = 0; i < ix.count; i += 3){ const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (m[a] > .01 || m[b] > .01 || m[c] > .01) out.push(a, b, c); } g.setIndex(out);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i)*R, p.getY(i)*R + P.headC, p.getZ(i)*R);
  g.deleteAttribute("uv"); g.computeVertexNormals(); k.add(g, col, wt ?? TK.BI.head); return g; };
// thick edge along a hairCap hairline (bowl cuts, bobs): same front/side/back params as hairCap
C3.hl = (o, a) => { const fz = Math.cos(a); return fz > 0 ? TK.lerp(o.side, o.front, Math.pow(fz, 1.5)) : TK.lerp(o.side, o.back, Math.pow(-fz, .8)); };
C3.capPt = (o, a, y0, grow = 1) => { const r = Math.sqrt(Math.max(0, 1 - y0*y0)), v = new THREE.Vector3(Math.sin(a)*r, y0, Math.cos(a)*r); TK.headDeform(v, 0, 0, o.wide ?? 1); v.multiplyScalar((o.s || 1.07)*grow); if (o.puff) v.y += Math.max(0, v.y)*o.puff; return [v.x, v.y, v.z]; };
// the point on a hairCap's cut edge at angle a (head units)
C3.edge = (o, a, grow = 1) => { const hl = C3.hl(o, a); let lo = -1, hi = 1; for (let it = 0; it < 22; it++){ const y0 = (lo + hi)/2; if (C3.capPt(o, a, y0)[1] > hl) hi = y0; else lo = y0; } return C3.capPt(o, a, (lo + hi)/2, grow); };
C3.rim = (k, col, o) => { const pts = [], N = 40;
  for (let i = 0; i <= N; i++){ const e = C3.edge(o, i/N*Math.PI*2, o.grow || 1.01); pts.push(k.hp(e[0], e[1] + (o.dy || 0), e[2])); }
  const R = k.P.R; k.add(TK.tube(pts, () => [R*(o.t || .07), R*(o.t || .07)*(o.flat || .8)], 6, { seg: 80, capStart: false, capEnd: false }), col, TK.BI.head); return k; };
// front surface z of everything built so far at (x, y): raycast the accumulated bind-pose mesh
C3.surf = k => { const a = k.acc, g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a.P, 3)); g.setIndex(a.I.slice());
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster();
  return (x, y, z0 = 2) => { rc.set(new THREE.Vector3(x, y, z0), new THREE.Vector3(0, 0, -1)); const h = rc.intersectObject(m); return h.length ? h[0].point.z : 0; }; };
// kimono lapels: a crossing collar band glued to the chest surface, from behind the neck down to the V point
C3.lapels = (k, col, vTop, slope, o = {}) => { const P = k.P, H = P.H, R = P.R, sz = C3.surf(k), w = H*(o.w || .012), lift = H*(o.lift || .006), pts = [];
  const side = s => { const out = []; for (let i = 0; i <= 10; i++){ const t = i/10, y = TK.lerp(P.shY + H*.012, vTop, t), x = s*((y - vTop)*slope + w*.6); out.push([x, y, sz(x, y) + lift]); } return out; };
  pts.push(...side(-1).reverse());
  if (o.back !== false) for (let i = 1; i < 8; i++){ const a = -Math.PI/2 - i/8*Math.PI; pts.push([Math.cos(a)*R*.5*(o.r || 1) * -1, P.shY + H*.022, Math.sin(a)*R*.46*(o.r || 1) - R*.1]); }
  pts.push(...side(1));
  if (o.back === false){ const l = side(-1), r = side(1); for (const q of [l, r]) k.add(TK.tube(q, () => [w, H*.004], 6, { seg: 20, side: [0, 1, 0] }), col, k.wTorso()); return k; }
  k.add(TK.tube(pts, () => [w, H*.004], 6, { seg: 60, side: [0, 1, 0] }), col, v => { const t = TK.sm(P.shY + H*.005, P.shY + H*.03, v.y); return [[TK.BI.chest, 1 - t*.5], [TK.BI.neck, t*.5]]; });
  return k; };
// canvas kanji / crest texture
C3.tex = (txt, o = {}) => { const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
  if (o.disc){ x.fillStyle = o.disc; x.beginPath(); x.arc(S/2, S/2, S*.47, 0, 7); x.fill(); }
  if (o.ring){ x.strokeStyle = o.ring; x.lineWidth = S*.06; x.beginPath(); x.arc(S/2, S/2, S*.43, 0, 7); x.stroke(); }
  if (o.rect){ x.fillStyle = o.rect; x.fillRect(S*.08, S*.02, S*.84, S*.96); }
  x.fillStyle = o.fg || "#141014"; x.font = `bold ${Math.round(S*(o.fs || .62))}px "IPAGothic", "Noto Sans CJK JP", "WenQuanYi Zen Hei", serif`; x.textAlign = "center"; x.textBaseline = "middle";
  if (o.stroke){ x.strokeStyle = o.stroke; x.lineWidth = S*.03; x.strokeText(txt, S/2, S/2 + S*.02); }
  x.fillText(txt, S/2, S/2 + S*.02);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
// a textured card glued to a bone (always visible); pos in bind/world space, rot euler
C3.decal = (k, name, bone, pos, w, h, tex, rot = [0, 0, 0], bend = 0) => k.prop(name, bone, g => {
  const geo = new THREE.PlaneGeometry(w, h, 8, 1); if (bend){ const p = geo.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i); p.setZ(i, -x*x*bend); } geo.computeVertexNormals(); }
  const mat = new THREE.MeshToonMaterial({ map: tex, gradientMap: TK.grad, transparent: true, alphaTest: .35 }); mat.toneMapped = false;
  const m = new THREE.Mesh(geo, mat); m.rotation.set(rot[0], rot[1], rot[2]); g.add(m);
  const b = k.pos[bone]; g.position.set(pos[0] - b[0], pos[1] - b[1], pos[2] - b[2]); g.userData.always = true; });
// heeled sandal: a block under each heel
C3.heels = (k, col) => { const H = k.P.H, sc = H/1.65; for (const s of [-1, 1]){ const w = k.pos[s > 0 ? "footL" : "footR"]; k.add(TK.xf(TK.rbox(.045*sc, .045*sc, .045*sc, .008*sc, 1), [w[0] + s*.004, w[1] - .082*sc, -.03*sc]), col, TK.BI[s > 0 ? "footL" : "footR"]); } return k; };
C3.lips = col => (x, U, fx, fy) => { x.strokeStyle = col; x.lineWidth = U*.03; x.beginPath(); x.moveTo(fx(-.08), fy(-.655)); x.quadraticCurveTo(fx(0), fy(-.69), fx(.08), fy(-.655)); x.stroke(); };
C3.eyeShadow = col => (x, U, fx, fy) => { x.fillStyle = col; x.globalAlpha = .35; for (const s of [-1, 1]){ x.beginPath(); x.ellipse(fx(s*.37), fy(.05), U*.17, U*.06, 0, 0, Math.PI*2); x.fill(); } x.globalAlpha = 1; };
// hand props
C3.cupProp = (k, col) => k.prop("cup", "handR", g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.034, .02, .018, 14), [0, 0, 0]), col], [TK.xf(new THREE.CylinderGeometry(.03, .03, .004, 14), [0, .008, 0]), "#F2EEE4"]])); g.position.set(-.02, -.1, .05); g.visible = false; });
C3.pipeProp = (k, col) => k.prop("pipe", "handR", g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.005, .006, .17, 6), [0, 0, 0], [Math.PI/2, 0, 0]), col], [TK.xf(new THREE.CylinderGeometry(.016, .012, .03, 10), [0, .012, -.085]), "#3A2A1E"], [TK.xf(new THREE.CylinderGeometry(.006, .006, .02, 6), [0, 0, .09], [Math.PI/2, 0, 0]), "#C9A24A"]])); g.position.set(-.01, -.09, .06); g.rotation.set(0, 1.1, 0); g.visible = false; });
C3.brushProp = k => k.prop("brush", "handR", g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.006, .006, .18, 6), [0, 0, 0]), "#C8A060"], [TK.xf(new THREE.ConeGeometry(.009, .035, 8), [0, -.105, 0], [Math.PI, 0, 0]), "#151318"]])); g.position.set(-.01, -.08, .03); g.rotation.set(-.5, 0, 0); g.visible = false; });

/* ------------------------------------------------------------------ MIGHT GUY */
defChar3("gai", { name: "Might Guy", group: "Teachers", role: "Team Guy sensei. Youth! Eternal rival of Kakashi.", h: 1.84,
  palette: ["#3E9A48", "#5E6E3C", "#F07A22", "#15151C", "#F3CDA6", "#B8282E"],
  actions: ["idle", "walk", "run", "pose", "kick", "pushups", "punch", "cheer"], jutsu: ["Eight Inner Gates", "Leaf Hurricane", "Dynamic Entry", "Night Guy"],
  does: "Does one-thumb pushups round the village and challenges Kakashi to rock-paper-scissors." }, () => {
  const k = new TK.Char({ h: 1.84, heads: 7, sex: "m", build: .55, skin: SKIN.fair, shoulders: 1.06 });
  const P = k.P, H = P.H, R = P.R, GR = "#3E9A48", GD = "#2E7A38", OR = "#F07A22";
  k.vest({ under: GR, col: "#5E6E3C", dark: "#4A5830" });
  k.arms([[0, .99, GR, 1.1]]);
  k.legs([[0, .53, GR, 1.1], [.51, .91, OR, 1.36, { cuff: "#D9661A", flare: .25 }], [.9, 1, GR, 1.02]]);
  // leg-warmer folds
  for (const s of [-1, 1]) for (const t of [.62, .74]){ const y = TK.lerp(P.thighY, P.ankle, t), r = H*.036*1.4; k.add(TK.loft([{ c: [s*(k.legX + H*.003), y - H*.004, -H*.003], rx: r, rz: r }, { c: [s*(k.legX + H*.003), y + H*.004, -H*.003], rx: r*1.01, rz: r*1.01 }], 14, { top: 0, bot: 0 }), "#D9661A", k.wLeg(s)); }
  // the forehead protector worn as a belt
  k.belt("#B8282E", { puff: 1.16 });
  k.add(TK.xf(TK.bendZ(TK.rbox(H*.07, H*.032, H*.008, H*.004, 2), 1/(H*.16)), [0, P.leg + H*.07, H*.079]), "#B9C2CC", k.wTorso());
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.012, H*.009, H*.003, 8, 6), [0, P.leg + H*.07, H*.084]), "#5E6A78", k.wTorso());
  k.neck(); k.hands(k.skin); k.feet("sandal", SANDAL);
  k.head({ jaw: .36, face: { eye: { iris: "#15131A", irisLight: "#3A3640", w: .3, h: .3, x: .36, iw: .2, ih: .34 }, brow: { col: "#111116", t: .06, thick: true, y: .2, w: .62 }, mouth: "smile", smile: "grin", mouthW: .2 } });
  // glossy bowl cut: cap + rim + highlight streaks
  const HC = "#15151C", HL = "#6A7898", hairO = { s: 1.12, front: .42, side: -.62, back: -1.0, puff: .06 };
  const gloss = v => { const hy = (v.y - P.headC)/R, a = Math.atan2(v.x, v.z); return (hy > .56 && hy < .7 + .03*Math.sin(a*3) && Math.cos(a*3 + .4) > -.75 && Math.abs(a) < 2.0) ? HL : HC; };
  k.hairCap(gloss, hairO);
  // blunt straight locks all round: gives the bowl its thickness and the clean cut fringe
  for (let i = 0; i < 30; i++){ const a = i/30*Math.PI*2, e = C3.edge(hairO, a, 1.05), hl = C3.hl(hairO, a);
    C3.lock(k, [C3.capPt(hairO, a, .9, 1.0), C3.capPt(hairO, a, Math.min(.75, hl + .45), 1.04), e], .36, .1, { col: gloss, wt: TK.BI.head, endW: .9, taper: .2, belly: .1, seg: 8 }); }
  C3.rim(k, HC, Object.assign({ t: .08, grow: 1.05 }, hairO));
  return k.finish();
});

/* ------------------------------------------------------------------ ASUMA SARUTOBI */
defChar3("asuma", { name: "Asuma Sarutobi", group: "Teachers", role: "Team 10 sensei. Chain-smoker, shogi player, Third's son.", h: 1.9,
  palette: ["#5F6B3A", "#2B3550", "#26221F", "#D8D4C8", "#EBC096", "#B8282E"],
  actions: ["idle", "walk", "talk", "pipe", "handsign", "punch", "sit"], jutsu: ["Flying Swallow (Chakra Blades)", "Burning Ash", "Wind Style"],
  does: "Plays shogi with Shikamaru on the porch, smoke curling from his cigarette." }, () => {
  const k = new TK.Char({ h: 1.9, heads: 7.1, sex: "m", build: .55, skin: SKIN.warm, shoulders: 1.05 });
  const P = k.P, H = P.H, R = P.R, NV = "#2B3550";
  k.vest({ under: NV });
  k.arms([[0, .92, NV, 1.12], [.9, 1, NV, 1.16, { cuff: "#E2DED4" }]]);
  k.legs([[0, .84, NV, 1.1], [.82, 1, "#E9E6E0", 1.05]]); k.holster(1, NV, { band: "#EDE8DC" });
  // 火 sash: pale cloth around the waist, knot + hanging flap at his left hip
  const SA = "#D9D3C2";
  k.belt(SA, { puff: 1.17, y: P.leg + H*.055 });
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.02, H*.016, H*.014, 10, 8), [H*.07, P.leg + H*.055, H*.058]), SA, k.wTorso());
  k.add(TK.xf(TK.rbox(H*.055, H*.12, H*.008, H*.006, 2), [H*.075, P.leg - H*.008, H*.06], [0, .5, .06]), SA, k.wRobe());
  C3.decal(k, "ka", "hips", [H*.079, P.leg - H*.004, H*.066], H*.05, H*.05, C3.tex("火", { fg: "#B8282E" }), [0, .5, .06]);
  k.neck(); k.hands(k.skin, { glove: "#2A2630", fingerCol: k.skin }); k.feet("sandal", NV);
  k.collar(NV, { h: .03, r: .98 });
  k.head({ jaw: .38, face: { eye: { iris: "#2A2420", w: .27, h: .2, x: .36, iw: .26 }, brow: { col: "#1E1A18", t: .045, tilt: .03 }, mouth: "flat", marks: [TK.MARK.stubble] } });
  const HC = "#26221F";
  // full beard shell from sideburns round the jaw, a moustache line, hole for the mouth
  C3.softShell(k, "#2C2622", { jaw: .38, s: 1.04 }, (x, y, z) => { const ax = Math.abs(x), top = -.5 + .4*TK.sm(.55, .9, ax);
    const mouth = TK.sm(.14, .08, ax)*TK.sm(-.78, -.72, y)*TK.sm(-.56, -.6, y)*TK.sm(.1, .3, z);
    return TK.sm(top + .04, top - .05, y)*TK.sm(-.45, -.25, z)*(1 - mouth)*(1 - TK.sm(.1, .05, ax)*TK.sm(-.6, -.54, y)); });
  k.hairCap(HC, { s: 1.07, front: .55, side: -.1, back: -.9, puff: .04 });
  for (let i = 0; i < 12; i++){ const a = Math.PI*.3 + i/11*Math.PI*1.4, bx = Math.sin(a)*.82, bz = Math.cos(a)*.82;
    k.spike([bx, .45, bz], [bx*1.35, .7 + .15*Math.sin(i*2.3), bz*1.2 - .45], .34, .14, { bend: [0, .15, 0] }); }
  for (let i = 0; i < 7; i++){ const a = -.9 + i/6*1.8, bx = Math.sin(a)*.55, bz = Math.cos(a)*.55;
    k.spike([bx, .85, bz], [bx*1.3, 1.45 + .08*Math.sin(i*3.3), bz - .55], .36, .15, { bend: [0, .1, .1] }); }
  for (let i = 0; i < 5; i++){ const a = Math.PI*.75 + i/4*Math.PI*.5; k.spike([Math.sin(a)*.6, .8, Math.cos(a)*.6], [Math.sin(a)*1.0, 1.15, Math.cos(a)*1.0 - .35], .34, .14, {}); }
  k.headband({ y: .4, cloth: "#1E2230", tailLen: 1.0 });
  // cigarette (always in his mouth)
  const cg = TK.xf(new THREE.CylinderGeometry(R*.045, R*.045, R*.55, 6), null, [1.25, .35, 0]); TK.xf(cg, k.hp(.2, -.75, 1.0));
  k.add(cg, v => (v.z > P.R*1.15 ? "#E8813A" : "#F4F1EA"), TK.BI.head);
  return k.finish();
});

/* ------------------------------------------------------------------ KURENAI YUHI */
defChar3("kurenai", { name: "Kurenai Yuhi", group: "Teachers", role: "Team 8 sensei. Genjutsu mistress with crimson eyes.", h: 1.68,
  palette: ["#ECE8E0", "#B8282E", "#1E1B24", "#C42A30", "#F6D2B0", "#27324A"],
  actions: ["idle", "walk", "handsign", "talk", "mind", "wave"], jutsu: ["Demonic Illusion: Tree Binding Death", "Genjutsu Release"],
  does: "Watches over Hinata, Kiba and Shino; catches people in illusions of falling petals." }, () => {
  const k = new TK.Char({ h: 1.68, heads: 6.9, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, R = P.R, W = "#EEEAE2", L = "#B9B2A6", RD = "#B8282E";
  const wrap = (v) => { const u = v.y*1.0 + v.x*.55*(v.z > 0 ? 1 : -1); return Math.floor(u/(H*.022)) % 2 === 0 ? W : (Math.floor(u/(H*.022*7)) % 2 ? L : "#D6CFC2"); };
  const vTop = P.shY - H*.075;
  k.torso(v => (v.z > 0 && v.y > vTop && Math.abs(v.x) < (v.y - vTop)*1.0 ? k.skin : wrap(v)), { puff: 1.06 });
  C3.lapels(k, "#E2DCD0", vTop, 1.08, { w: .012, back: false });
  k.robe(wrap, P.leg + H*.06, P.leg - H*.15, { w0: P.hipW*1.1, w1: P.hipW*1.4, d0: H*.068, d1: H*.082 });
  // right arm: red mesh sleeve; left arm: bandages over the shoulder then bare
  k.limb("arm", -1, 0, .96, v => (Math.floor(v.y/(H*.012)) % 4 === 0 ? "#8E1E24" : RD), 1.12, { cuff: "#8E1E24" });
  k.limb("arm", 1, 0, .3, wrap, 1.1); k.limb("arm", 1, .28, 1, k.skin);
  k.legs([[0, .42, wrap, 1.08], [.4, .8, k.skin], [.78, 1, "#2B2A36", 1.06]]);
  k.neck(); k.hands(k.skin); k.feet("boot", "#2B2A36");
  k.head({ jaw: .44, face: { eye: { iris: "#C42A30", irisLight: "#F37A6E", irisDark: "#4A0A10", w: .33, h: .28, x: .37, fem: true }, brow: { col: "#2A2228", t: .022, tilt: .02 }, mouth: "small", smile: "smile", marks: [C3.lips("#B83040"), C3.eyeShadow("#7A2A5A")] } });
  const HC = "#1E1B24";
  k.hairCap(HC, { s: 1.08, front: .62, side: -.1, back: -.9, puff: .1 });
  // wild wavy locks to the shoulders
  const N = 22; for (let i = 0; i < N; i++){ const a = Math.PI*.3 + i/(N - 1)*Math.PI*1.4, sa = Math.sin(a), ca = Math.cos(a), back = Math.max(0, -ca);
    const len = 2.5 + back*.7 + .25*Math.sin(i*2.7), w = 1.0 + back*.25, wv = .2*(i % 2 ? 1 : -1), r = (y, m) => [sa*m*w + ca*wv*(y), 0, ca*m - sa*wv*(y)];
    const P4 = [[.55, .92, 0], [-.3, 1.18, 1], [-len*.45, 1.32, -1], [-len*.75, 1.38, 1], [-len, 1.4, -.4]].map(q => { const v = r(q[2], q[1]); return [v[0], q[0], v[2] - (q[0] < 0 ? .1 + back*.05 : 0)]; });
    C3.lock(k, P4, .44 + back*.08, .13, { taper: .5, belly: .35, seg: 14 }); }
  for (let i = 0; i < 8; i++){ const a = Math.PI*.55 + i/7*Math.PI*.9, sa = Math.sin(a), ca = Math.cos(a);
    C3.lock(k, [[sa*.6, .95, ca*.6], [sa*1.2, .5, ca*1.15], [sa*1.38, -.4, ca*1.3 - .1], [sa*1.45 + ca*.15, -1.5, ca*1.2 - .3]], .55, .16, { taper: .6, belly: .3 }); }
  // bangs: side-swept framing locks over the headband
  for (const b of [[-.25, .95, .55, -1.0, -1.1, .55, -1], [.25, .95, .55, 1.0, -1.15, .55, 1], [-.05, 1.0, .5, -.5, .25, 1.0, -1], [.4, .95, .4, .92, .0, .72, 1]])
    C3.lock(k, [[b[0], b[1], b[2]], [b[0]*1.6 + b[6]*.2, .55, b[2] + .45], [b[3]*.95, (b[1] + b[4])/2 - .1, b[5] + .1], [b[3], b[4], b[5]]], .3, .1, { taper: .8, belly: .2, wt: TK.BI.head });
  k.headband({ y: .44, cloth: "#27324A", tailLen: .9, r: 1.09 });
  return k.finish();
});

/* ------------------------------------------------------------------ IRUKA UMINO */
defChar3("iruka", { name: "Iruka Umino", group: "Teachers", role: "Academy teacher. Treats Naruto to ramen.", h: 1.78,
  palette: ["#5F6B3A", "#2B3550", "#3A2620", "#D9A77C", "#E9E6E0", "#B9C2CC"],
  actions: ["idle", "walk", "talk", "headpat", "wave", "eat", "shout"], jutsu: ["Substitution Jutsu", "Transformation Jutsu"],
  does: "Teaches the Academy kids and buys Naruto ramen at Ichiraku." }, () => {
  const k = new TK.Char({ h: 1.78, heads: 7, sex: "m", build: .35, skin: SKIN.tan });
  const P = k.P, H = P.H, NV = "#2B3550";
  k.vest({ under: NV });
  k.arms([[0, .93, NV, 1.12, { cuff: NV }], [.9, 1, "#E8E6E0", 1.1]]);
  k.legs([[0, .84, NV, 1.1], [.82, 1, "#E9E6E0", 1.05]]); k.holster(-1, NV, { band: "#EDE8DC" });
  k.neck(); k.hands(k.skin); k.feet("sandal", NV);
  k.head({ jaw: .42, face: { eye: { iris: "#2A1E1A", irisLight: "#5A4036", w: .3, h: .22, x: .36 }, brow: { col: "#2A1C16", t: .035 }, mouth: "smile", smile: "grin", marks: [TK.MARK.scarNose] } });
  const HC = "#3A2620";
  k.hairCap(HC, { s: 1.07, front: .5, side: -.25, back: -.88, puff: .05 });
  // hair pulled back up into a high spiky tuft
  for (let i = 0; i < 9; i++){ const a = Math.PI*.4 + i/8*Math.PI*1.2, bx = Math.sin(a)*.86, bz = Math.cos(a)*.86;
    k.spike([bx, .2, bz], [bx*.4, .85, -.75], .5, .12, { bend: [bx*.15, .1, 0], taper: .3 }); }
  k.add(TK.xf(new THREE.CylinderGeometry(P.R*.16, P.R*.18, P.R*.18, 10), k.hp(0, .88, -.8), [-.9, 0, 0]), "#2B3550", TK.BI.head);
  for (let i = 0; i < 9; i++){ const a = i/9*Math.PI*2, r = .12, L = .55 + .2*Math.sin(i*2.9);
    k.spike([Math.cos(a)*r, .92 + Math.sin(a)*r*.6, -.82], [Math.cos(a)*L*.9, 1.25 + .45*Math.sin(a) + .2, -1.2 - L*.4], .2, .12, { bend: [0, .15, -.05], taper: 1 }); }
  for (const b of [[-.35, .7, .62, -.55, .2, 1.0], [.3, .72, .62, .48, .25, 1.0], [-.75, .4, .45, -.98, -.2, .55], [.75, .4, .45, .98, -.2, .55]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .26, .09, { bend: [0, .05, .1] });
  k.headband({ y: .42, cloth: "#27324A", tailLen: 1.0 });
  return k.finish();
});

/* ------------------------------------------------------------------ YAMATO */
defChar3("yamato", { name: "Yamato", group: "Teachers", role: "Team Kakashi captain. Wood Style. Scary-face discipline.", h: 1.78,
  palette: ["#5F6B3A", "#2B3550", "#3B2A22", "#B9C2CC", "#F3CDA6", "#8A6440"],
  actions: ["idle", "walk", "handsign", "talk", "crouch", "summon"], jutsu: ["Wood Style: Four-Pillar House", "Wood Release: Wood Locking Wall"],
  does: "Raises wooden houses overnight and keeps Naruto's chakra in check." }, () => {
  const k = new TK.Char({ h: 1.78, heads: 7, sex: "m", build: .35, skin: SKIN.fair });
  const P = k.P, H = P.H, R = P.R, NV = "#2B3550", ST = "#B9C2CC";
  k.vest({ under: NV });
  k.arms([[0, .93, NV, 1.12, { cuff: NV }], [.9, 1, "#E8E6E0", 1.1]]);
  k.legs([[0, .84, NV, 1.1], [.82, 1, "#E9E6E0", 1.05]]); k.holster(1, NV, { band: "#EDE8DC" });
  k.neck(NV); k.hands(k.skin, { glove: "#2A2630", fingerCol: k.skin }); k.feet("sandal", NV);
  k.collar(NV, { h: .05, r: .98 });
  k.head({ jaw: .44, face: { eye: { iris: "#121014", irisLight: "#2A2630", w: .32, h: .3, x: .36, iw: .2, ih: .32, lash: .05 }, brow: { col: "#2A1E18", t: .03 }, mouth: "flat", smile: "smile" } });
  const HC = "#3B2A22";
  k.hairCap(HC, { s: 1.09, front: .6, side: .1, back: -.88, puff: .03 });
  for (let i = 0; i < 9; i++){ const a = Math.PI*.6 + i/8*Math.PI*.8, bx = Math.sin(a)*.8, bz = Math.cos(a)*.8;
    k.spike([bx, .5, bz], [bx*1.35, .55 + .12*Math.sin(i*2.1), bz*1.15 - .55], .38, .14, { bend: [0, .18, 0] }); }
  for (let i = 0; i < 5; i++){ const a = -.6 + i/4*1.2; k.spike([Math.sin(a)*.5, .9, Math.cos(a)*.3], [Math.sin(a)*.8, 1.35, Math.cos(a)*.1 - .5], .34, .14, {}); }
  // the face-framing forehead protector: navy hood band + steel plate + long cheek guards down to the jaw
  k.headband({ y: .44, cloth: NV, tails: false, r: 1.1, pitch: -.15 });
  C3.shell(k, NV, { jaw: .44, s: 1.1 }, (x, y, z) => { const a = Math.abs(Math.atan2(x, z)); return y < .55 && y > -.95 && a > .78 && a < 1.85; });
  C3.shell(k, NV, { jaw: .44, s: 1.1 }, (x, y, z) => y > .3 && y < .62 && Math.abs(Math.atan2(x, z)) > 1.8);
  for (const s of [-1, 1]){ // steel cheek plates
    const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++){ v.set(p.getX(i), p.getY(i), p.getZ(i)); TK.headDeform(v, .44, 1, 1); v.multiplyScalar(1.16); p.setXYZ(i, v.x, v.y, v.z); }
    C3.cut(g, (x, y, z) => { const a = Math.atan2(x, z)*s; return !(y < .2 && y > -.75 && a > .82 && a < 1.25); });
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i)*R, p.getY(i)*R + P.headC, p.getZ(i)*R);
    g.deleteAttribute("uv"); g.computeVertexNormals(); k.add(g, ST, TK.BI.head); }
  return k.finish();
});

/* ------------------------------------------------------------------ SAI */
defChar3("sai", { name: "Sai", group: "Team 7", role: "Root ninja learning to smile for real. Draws his jutsu.", h: 1.71,
  palette: ["#1C1B22", "#F8E9DF", "#2E2D36", "#151318", "#C8A060", "#B8282E"],
  actions: ["idle", "walk", "paint", "talk", "summon", "wave"], jutsu: ["Super Beast Imitating Drawing", "Ink Clone"],
  does: "Sketches the village from rooftops; his ink birds carry messages." }, () => {
  const k = new TK.Char({ h: 1.71, heads: 6.6, sex: "m", build: .15, skin: "#F8E9DF" });
  const P = k.P, H = P.H, R = P.R, BK = "#1C1B22", GR = "#2E2D36", hem = P.shY - H*.15;
  k.torso(v => (v.y > hem ? BK : v.y > P.leg + H*.04 ? k.skin : GR), { puff: 1.03 });
  // cropped jacket: a looser shell over the chest, open hem with a lining, high collar
  C3.within(k, (x, y, z) => y < hem - H*.004, "#0E0D12", H*.003, () => k.torso(BK, { puff: 1.1 }));
  k.add(TK.tube(Array.from({ length: 29 }, (_, i) => { const a = i/28*Math.PI*2; return [Math.sin(a)*H*.087, hem + H*.004, Math.cos(a)*H*.069]; }), () => [H*.006, H*.006], 5, { seg: 40 }), "#2C2B34", k.wTorso());
  k.collar(BK, { h: .055, r: 1.02, flare: 1.05 });
  k.limb("arm", -1, 0, .95, BK, 1.14, { cuff: "#2C2B34" });
  k.limb("arm", 1, 0, .3, BK, 1.16, { cuff: "#2C2B34" }); k.limb("arm", 1, .28, 1, k.skin);
  k.legs([[0, .84, GR, 1.12], [.82, 1, "#E9E6E0", 1.04]]);
  k.belt("#3A3842", { puff: 1.1, y: P.leg + H*.035 });
  k.pouch("#3A3842", [-H*.07, P.leg + H*.02, -H*.05], { ry: .6 });
  // back: tanto + small pack with a scroll
  k.add(TK.xf(TK.rbox(H*.11, H*.06, H*.04, H*.01, 2), [0, P.leg + H*.05, -H*.085]), "#3E3A44", TK.BI.spine);
  k.add(TK.xf(new THREE.CylinderGeometry(H*.022, H*.022, H*.16, 12), [0, P.leg + H*.095, -H*.09], [0, 0, Math.PI/2]), v => (Math.abs(v.x) > H*.07 ? "#B8282E" : "#E8DCC0"), TK.BI.spine);
  k.add(TK.xf(new THREE.CylinderGeometry(H*.009, H*.01, H*.25, 8), [-H*.02, P.shY - H*.12, -H*.095], [0, 0, -.45]), v => (v.y > P.shY - H*.05 ? "#C9C2B0" : "#2A2830"), TK.BI.chest);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#24232A");
  k.head({ jaw: .44, face: { eye: { iris: "#121014", irisLight: "#2A2830", w: .29, h: .19, x: .36, iw: .28 }, brow: { col: "#16141A", t: .025 }, mouth: "smile", smile: "smile" } });
  const HC = "#16141C", hO = { s: 1.08, front: .45, side: -.35, back: -.9, puff: .03 };
  k.hairCap(HC, hO);
  for (let i = 0; i < 26; i++){ const a = i/26*Math.PI*2, f = Math.cos(a), cut = f > .5 ? .2 + .1*Math.sin(i*2.1) : f > -.2 ? -.45 : -1.0 + .1*Math.sin(i*1.7);
    const e = C3.capPt(hO, a, .3, 1.04); C3.lock(k, [C3.capPt(hO, a, .95, 1.0), C3.capPt(hO, a, .6, 1.05), [e[0]*1.02, cut, e[2]*1.02 + (f > .5 ? .05 : 0)]], .34, .1, { wt: TK.BI.head, taper: .9, belly: .15, seg: 7 }); }
  C3.brushProp(k);
  return k.finish();
});

/* ------------------------------------------------------------------ KONOHAMARU */
defChar3("konohamaru", { name: "Konohamaru Sarutobi", group: "Academy", role: "The Third's grandson. Calls Naruto 'Boss'.", h: 1.3,
  palette: ["#E2B83A", "#2E64C0", "#5A3A22", "#8A8C96", "#F3CDA6", "#27324A"],
  actions: ["idle", "walk", "run", "clones", "rasengan", "cheer", "wave"], jutsu: ["Shadow Clone Jutsu", "Sexy Jutsu", "Rasengan"],
  does: "Runs after Naruto all over the village with Moegi and Udon, scarf flying." }, () => {
  const k = new TK.Char({ h: 1.3, heads: 5, sex: "m", build: .25, skin: SKIN.fair });
  const P = k.P, H = P.H, R = P.R, YE = "#E2B83A", BL = "#2E64C0", BD = "#244E9A", GR = "#8A8C96";
  k.torso(v => (v.y < P.leg + H*.04 ? GR : YE), { puff: 1.12 });
  k.arms([[0, .95, YE, 1.15, { cuff: "#C99E2A" }], [.93, 1, k.skin]]);
  k.legs([[0, .42, GR, 1.25, { cuff: "#7A7C86" }], [.4, .84, k.skin], [.82, 1, "#2C3550", 1.04]]);
  k.belt("#3A3842", { puff: 1.12, y: P.leg + H*.04 });
  k.add(TK.xf(TK.ellip([0, 0, 0], H*.022, H*.022, H*.004, 12, 6), [0, P.shY - H*.08, H*.08]), "#C8322A", TK.BI.chest);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#2C3550");
  k.head({ jaw: .42, face: { eye: { iris: "#3A2A20", irisLight: "#7A5A40", w: .34, h: .34, x: .38 }, brow: { col: "#4A2E1A", t: .035, tilt: .02 }, mouth: "smile", smile: "grin", blush: "#F09A8A" } });
  // the scarf: a loop round the neck, one very long tail streaming down the back to the ground, one short in front
  const sy = P.shY + H*.012, scW = v => { const y = v.y; const a = TK.sm(P.shY, P.leg + H*.1, y); return [[TK.BI.chest, 1 - a*.6], [TK.BI.spine, a*.6]]; };
  k.add(TK.tube(Array.from({ length: 25 }, (_, i) => { const a = i/24*Math.PI*2; return [Math.sin(a)*H*.05, sy + Math.cos(a)*H*.004, Math.cos(a)*H*.046 - H*.006]; }), () => [H*.018, H*.012], 8, { seg: 36, side: [0, 1, 0] }), BL, TK.BI.chest);
  k.add(TK.tube([[H*.025, sy, -H*.05], [H*.06, sy - H*.06, -H*.09], [H*.04, P.leg + H*.12, -H*.16], [H*.1, P.leg - H*.12, -H*.24], [H*.02, P.knee, -H*.32], [H*.09, H*.12, -H*.42], [H*.05, H*.02, -H*.55]], t => [H*.032*(1 + t*.15), H*.006], 6, { seg: 30, side: [1, 0, 0] }), t => BL, scW);
  k.add(TK.tube([[-H*.03, sy, H*.04], [-H*.05, sy - H*.06, H*.08], [-H*.045, P.shY - H*.16, H*.09]], t => [H*.03, H*.006], 6, { seg: 8, side: [1, 0, 0] }), BD, TK.BI.chest);
  const HC = "#5A3A22";
  k.hairCap(HC, { s: 1.07, front: .5, side: -.25, back: -.75, puff: .06 });
  for (let i = 0; i < 11; i++){ const a = -Math.PI*.85 + i/10*Math.PI*1.7, bx = Math.sin(a)*.6, bz = Math.cos(a)*.6, L = .75 + .2*Math.sin(i*2.3);
    k.spike([bx, .7, bz], [bx*1.6, .9 + L, bz*1.5 - .2], .36, .14, { bend: [0, .05, 0] }); }
  for (let i = 0; i < 7; i++){ const a = Math.PI*.6 + i/6*Math.PI*.8, bx = Math.sin(a)*.85, bz = Math.cos(a)*.85; k.spike([bx, .1, bz], [bx*1.3, -.45, bz*1.25 - .2], .3, .12, { bend: [0, .05, 0] }); }
  for (const b of [[-.3, .7, .62, -.45, .15, 1.0], [.25, .72, .62, .38, .2, 1.0]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .26, .09, { bend: [0, .05, .1] });
  k.headband({ y: .45, cloth: "#2E64C0", tailLen: 1.6, r: 1.08 });
  return k.finish();
});

/* ------------------------------------------------------------------ TSUNADE */
defChar3("tsunade", { name: "Tsunade", group: "Hokage", role: "Fifth Hokage. Legendary medic, legendary gambler.", h: 1.7,
  palette: ["#5E9152", "#BDB8AC", "#F0CF72", "#3A3B4E", "#F6D2B0", "#8A3FB0"],
  actions: ["idle", "walk", "drink", "punch", "heal", "talk", "handsign"], jutsu: ["Strength of a Hundred Seal", "Mystical Palm", "Summoning: Katsuyu"],
  does: "Signs mission papers at the Hokage tower, sneaks sake, and loses at dice." }, () => {
  const k = new TK.Char({ h: 1.7, heads: 7, sex: "f", build: .25, skin: SKIN.light, hips: 1.04 });
  const P = k.P, H = P.H, R = P.R, GY = "#BDB8AC", SA = "#3A3B4E", PN = "#3C3E58", HG = "#5E9152", HGD = "#3F6A38";
  const vTop = P.shY - H*.14;
  k.torso(v => { if (v.y < P.leg + H*.03) return PN; if (v.z > 0 && v.y > vTop && Math.abs(v.x) < (v.y - vTop)*.45) return k.skin; return GY; }, { puff: 1.04, bust: 1.15 });
  C3.lapels(k, "#9C978A", vTop, .5, { w: .013, back: false });
  // dark sash (obi) with a knot at the back
  k.add(TK.loft([{ c: [0, P.leg + H*.028, 0], rx: P.hipW*1.16, rz: H*.07, n: 2.3 }, { c: [0, P.leg + H*.075, 0], rx: P.hipW*1.1, rz: H*.066, n: 2.3 }, { c: [0, P.leg + H*.118, 0], rx: H*.088, rz: H*.064, n: 2.3 }], 24, { top: 0, bot: 0 }), SA, k.wTorso());
  k.legs([[0, .8, PN, 1.14, { cuff: PN, flare: .1 }], [.78, 1, k.skin]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#3A3646"); C3.heels(k, "#3A3646");
  // the haori: open front, lining, wide sleeves, to the knees
  const gap = { gap: y => H*.05 + Math.max(0, P.shY - y)*.14 };
  C3.within(k, gap, HGD, H*.004, () => {
    k.torso(HG, { puff: 1.22, bust: false });
    k.robe(HG, P.leg + H*.075, P.knee - H*.03, { w0: P.hipW*1.16, w1: P.hipW*1.8, d0: H*.07, d1: H*.112, curve: .55 });
  });
  for (const s of [-1, 1]){
    C3.within(k, null, HGD, H*.004, () => k.limb("arm", s, 0, .78, HG, 1.45, { flare: .9, open: true }));
    k.limb("arm", s, .5, 1, k.skin); }
  C3.decal(k, "gamble", "chest", [0, P.shY - H*.11, -H*.093], H*.12, H*.12, C3.tex("賭", { disc: "#F2EEE2", ring: "#2A2622", fs: .6 }), [0, Math.PI, 0], 4);
  k.head({ jaw: .44, face: { eye: { iris: "#9A6A2E", irisLight: "#D8A860", irisDark: "#3A2410", w: .32, h: .26, x: .37, fem: true }, brow: { col: "#C9A04A", t: .022, tilt: .02 }, mouth: "small", smile: "smile", marks: [TK.MARK.diamond, C3.lips("#C04A50")] } });
  const HC = "#F0CF72", HD = "#D9B055", hO = { s: 1.08, front: .6, side: -.3, back: -.9, puff: .05 };
  k.hairCap(HC, hO);
  // centre-parted bangs framing the face
  for (const s of [-1, 1]){
    C3.lock(k, [[s*.05, 1.02, .45], [s*.5, .85, .8], [s*.85, .1, .78], [s*.95, -.85, .55]], .42, .12, { taper: .7, wt: TK.BI.head, seg: 12 });
    C3.lock(k, [[s*.25, .98, .5], [s*.65, .7, .78], [s*.92, -.2, .65], [s*1.0, -1.35, .4]], .38, .12, { taper: .7, wt: TK.BI.head, seg: 12 });
    C3.lock(k, [[s*.15, 1.0, .5], [s*.38, .82, .82], [s*.6, .38, .9]], .3, .1, { taper: .8, wt: TK.BI.head });
    // hair gathered from crown and sides to a low tie behind each ear
    const tie = [s*.55, -.55, -.75];
    for (let i = 0; i < 5; i++){ const a = s*(Math.PI*.42 + i/4*Math.PI*.5); C3.lock(k, [C3.capPt(hO, a, .7, .99), C3.capPt(hO, a, 0, 1.01), tie], .4, .1, { taper: .3, belly: 0, wt: TK.BI.head, col: i % 2 ? HC : HD }); }
    k.add(TK.xf(new THREE.CylinderGeometry(R*.2, R*.2, R*.16, 10), k.hp(...tie), [.5, 0, s*.3]), "#5A4A3A", TK.BI.head);
    // the long low twin tails
    for (let j = 0; j < 3; j++) C3.lock(k, [[tie[0], tie[1] - .05, tie[2]], [s*(.75 + j*.08), -1.6, -1.3 + j*.05], [s*(.72 + j*.1), -3.0, -1.45], [s*(.6 + j*.1), -4.5 - j*.2, -1.32]], .34 - j*.04, .28, { taper: .5, belly: .5, col: j === 1 ? HD : HC, seg: 14 }); }
  C3.cupProp(k, "#E8E2D2");
  return k.finish();
});

/* ------------------------------------------------------------------ JIRAIYA */
defChar3("jiraiya", { name: "Jiraiya", group: "Sannin", role: "Legendary Toad Sage. Naruto's pervy, brilliant mentor.", h: 1.91,
  palette: ["#B8382E", "#6E8A50", "#EFEFEA", "#8B8E7A", "#EBC096", "#E8C040"],
  actions: ["idle", "walk", "summon", "rasengan", "talk", "read", "pose"], jutsu: ["Rasengan", "Summoning: Gamabunta", "Sage Mode", "Needle Jizo"],
  does: "'Researches' his novels by the hot springs and teaches Naruto the Rasengan." }, () => {
  const k = new TK.Char({ h: 1.91, heads: 7.3, sex: "m", build: .75, skin: SKIN.warm, shoulders: 1.1 });
  const P = k.P, H = P.H, R = P.R, GK = "#6E8A50", RV = "#B8382E", RVD = "#7E2420", PT = "#8B8E7A", MS = "#4A4A52";
  const vTop = P.shY - H*.1;
  k.torso(v => (v.z > 0 && v.y > vTop && Math.abs(v.x) < (v.y - vTop)*.28 ? MS : GK), { puff: 1.08, belly: .3 });
  C3.lapels(k, "#5A7440", vTop, .32, { w: .014, r: 1.15 });
  // red haori-vest: sleeveless, open at the front, hem at mid-thigh, yellow crest circles
  const gap = { gap: y => H*.035 + Math.max(0, P.shY - y)*.05 };
  C3.within(k, gap, RVD, H*.004, () => {
    k.torso(RV, { puff: 1.17, belly: .3 });
    k.robe(RV, P.leg + H*.05, P.leg - H*.13, { w0: P.hipW*1.5, w1: P.hipW*1.75, d0: H*.095, d1: H*.105 });
  });
  for (const s of [-1, 1]) k.add(TK.xf(new THREE.CylinderGeometry(H*.022, H*.022, H*.004, 16), [s*H*.06, P.leg - H*.07, H*.1], [Math.PI/2, 0, 0]), "#E8C040", k.wRobe());
  k.belt("#3A2E2A", { puff: 1.2, y: P.leg + H*.06 });
  k.arms([[0, .55, GK, 1.3, { cuff: GK, flare: .15 }], [.52, .95, MS, 1.06], [.93, 1, k.skin]]);
  for (const s of [-1, 1]) k.limb("arm", s, .66, .9, "#9AA0A8", 1.22, { cuff: "#B8382E", n: 3 });
  k.legs([[0, .86, PT, 1.16, { cuff: PT }], [.84, 1, MS, 1.04]]);
  k.neck(); k.hands(k.skin, { scale: 1.08 }); k.feet("geta", "#5A4A3A");
  // the big scroll on his back
  k.add(TK.xf(new THREE.CylinderGeometry(H*.045, H*.045, H*.27, 18), [0, P.leg + H*.07, -H*.135], [0, 0, Math.PI/2]), v => (Math.abs(v.x) > H*.12 ? RVD : Math.abs(v.x) > H*.105 ? "#E8C040" : "#E8DCC0"), TK.BI.spine);
  for (const s of [-1, 1]) k.add(TK.xf(new THREE.CylinderGeometry(H*.03, H*.03, H*.02, 12), [s*H*.142, P.leg + H*.07, -H*.135], [0, 0, Math.PI/2]), "#3A2E2A", TK.BI.spine);
  k.head({ jaw: .34, face: { eye: { iris: "#2A2420", irisLight: "#5A4A40", w: .3, h: .2, x: .36, iw: .26 }, brow: { col: "#E2E2DC", t: .04, thick: true }, mouth: "smirk", smile: "grin", marks: [TK.MARK.tears] } });
  const HC = "#EFEFEA", HS = "#D6D6D2", hO = { s: 1.09, front: .5, side: -.2, back: -.9, puff: .1 };
  k.hairCap(HC, hO);
  // spiky crown
  for (let i = 0; i < 11; i++){ const a = Math.PI*.35 + i/10*Math.PI*1.3, bx = Math.sin(a)*.7, bz = Math.cos(a)*.7, L = .7 + .2*Math.sin(i*2.1);
    k.spike([bx, .75, bz], [bx*1.7, 1.15 + L*.5, bz*1.5 - .55], .42, .16, { bend: [0, .2, 0] }); }
  for (let i = 0; i < 6; i++){ const a = -.7 + i/5*1.4; k.spike([Math.sin(a)*.5, .95, Math.cos(a)*.35], [Math.sin(a)*1.0, 1.6 + .1*Math.sin(i*2.7), Math.cos(a)*.2 - .6], .4, .16, { bend: [0, .1, 0] }); }
  // the mane: three layers of big spiky locks down to the waist, widest across the shoulders
  const yW = (P.leg + H*.1 - P.headC)/R;
  for (let L = 0; L < 3; L++){ const n = 12 - L*2; for (let i = 0; i < n; i++){ const t = i/(n - 1), a = Math.PI*(.56 + t*.88), sa = Math.sin(a), ca = Math.cos(a), mid = 1 - Math.abs(t - .5)*2;
    const tipY = yW*(1 - L*.08) + (1 - mid)*(2.0 - L*.3) + .4*Math.sin(i*3.1 + L), sp = 1.75 - L*.2, zz = -1.35 - L*.2;
    C3.lock(k, [[sa*.88, .55 - L*.35, ca*.88], [sa*1.3, -.4 - L*.2, Math.min(ca*1.15, -.2) - .3], [sa*(sp + .2), -1.9, zz + .1], [sa*(sp + .05), tipY*.62, zz], [sa*(sp - .5) + .12*Math.sin(i*1.9 + L), tipY, zz - .1 - .08*Math.sin(i*2.3)]], .62 - L*.06, .22, { taper: .85, belly: .4, col: (i + L) % 3 ? HC : HS, seg: 14 }); } }
  // side spikes and the long spiky locks framing his face
  for (const s of [-1, 1]){
    for (let j = 0; j < 3; j++) C3.lock(k, [[s*(.7 + j*.08), .55 - j*.15, .5 - j*.18], [s*(1.05 + j*.1), -.4, .55 - j*.2], [s*(1.15 + j*.12), -1.6 - j*.3, .45 - j*.25], [s*(1.2 + j*.15), -2.6 - j*.5 + (j === 1 ? .3 : 0), .3 - j*.3]], .3, .13, { taper: 1, belly: .45, col: j === 1 ? HS : HC });
    k.spike([s*.85, .2, -.1], [s*1.85, -.5, -.55], .42, .15, { bend: [0, .2, 0] });
    k.spike([s*.8, .55, -.3], [s*1.9, .45, -.9], .42, .15, { bend: [0, .25, 0] }); }
  // horned forehead protector with 油
  const y = .5, pitch = -.2, rr = 1.1, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, 0, 0));
  const place = g => { g.applyMatrix4(m); g.translate(0, P.headC + y*R, 0); return g; };
  k.add(place(TK.loft([{ c: [0, -.12*R, 0], rx: rr*R*.98, rz: rr*R*1.04 }, { c: [0, .12*R, 0], rx: rr*R*.98, rz: rr*R*1.04 }], 28, {})), "#3A3A44", TK.BI.head);
  k.add(place(TK.xf(TK.bendZ(TK.rbox(R*1.05, R*.55, R*.07, R*.03, 3), 1/(R*2.2)), [0, .05*R, rr*R*1.08])), "#B9C2CC", TK.BI.head);
  for (const s of [-1, 1]) k.add(place(TK.tube([[s*.34*R, .22*R, rr*R*1.07], [s*.46*R, .5*R, rr*R*1.0], [s*.6*R, .78*R, rr*R*.86], [s*.72*R, .9*R, rr*R*.7]], t => [R*.13*(1 - t*.9), R*.1*(1 - t*.9)], 8, { seg: 10 })), "#B9C2CC", TK.BI.head);
  { const q = new THREE.Vector3(0, .05*R, rr*R*1.12 + R*.012).applyMatrix4(m); q.y += P.headC + y*R;
    C3.decal(k, "abura", "head", [q.x, q.y, q.z], R*.48, R*.48, C3.tex("油", { fg: "#2A2A34", fs: .8 }), [pitch, 0, 0], 2.2); }
  return k.finish();
});

/* ------------------------------------------------------------------ HIRUZEN SARUTOBI */
defChar3("hiruzen", { name: "Hiruzen Sarutobi", group: "Hokage", role: "Third Hokage. 'The Professor', grandfather of the village.", h: 1.63,
  palette: ["#F2F0EA", "#B8302A", "#2E2E3A", "#9A938A", "#E8BD94", "#6B4A30"],
  actions: ["idle", "walk", "pipe", "talk", "handsign", "summon"], jutsu: ["Summoning: Enma", "Reaper Death Seal", "Shuriken Shadow Clone"],
  does: "Smokes his pipe on the Hokage tower balcony, watching the village through his crystal ball." }, () => {
  const k = new TK.Char({ h: 1.63, heads: 6.9, sex: "m", build: .3, skin: "#E8BD94", legs: .45 });
  const P = k.P, H = P.H, R = P.R, WH = "#F2F0EA", WS = "#D9D6CE", RD = "#B8302A", DK = "#2E2E3A";
  const vTop = P.shY - H*.12;
  const robeCol = v => { const a = Math.atan2(v.x, v.z), fl = P.ankle + H*.07 + H*.035*Math.abs(Math.sin(a*7)) - (H*.02)*Math.abs(Math.sin(a*3.5 + 1));
    if (v.y < fl) return RD; return WH; };
  k.torso(v => (v.z > 0 && v.y > vTop && Math.abs(v.x) < (v.y - vTop)*.4 ? DK : WH), { puff: 1.12 });
  C3.lapels(k, RD, vTop, .45, { w: .014 });
  k.add(TK.loft([{ c: [0, P.leg + H*.03, 0], rx: P.hipW*1.32, rz: H*.072, n: 2.3 }, { c: [0, P.leg + H*.075, 0], rx: P.hipW*1.25, rz: H*.07, n: 2.3 }], 24, { top: 0, bot: 0 }), "#3A3A48", k.wTorso());
  k.robe(robeCol, P.leg + H*.06, P.ankle + H*.02, { w0: P.hipW*1.3, w1: P.hipW*1.75, d0: H*.075, d1: H*.1 });
  for (const s of [-1, 1]){ C3.within(k, null, WS, H*.004, () => k.limb("arm", s, 0, .86, v => (v.y < P.wrist + H*.04 ? RD : WH), 1.42, { flare: .7, open: true })); k.limb("arm", s, .6, 1, k.skin); }
  k.legs([[.8, 1, "#F2F0EA", 1.04]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#3A3646");
  k.head({ jaw: .4, face: { eye: { iris: "#3A3028", irisLight: "#6A5848", w: .27, h: .15, x: .36, iw: .3, lines: true }, brow: { col: "#B8B2A8", t: .035, tilt: -.02 }, mouth: "flat", smile: "smile", marks: [TK.MARK.wrinkles] } });
  // grey hair at the sides and back, under the hat
  const HC = "#A39C92";
  k.hairCap(HC, { s: 1.07, front: .6, side: -.3, back: -.85, puff: .02 });
  for (let i = 0; i < 9; i++){ const a = Math.PI*.42 + i/8*Math.PI*1.16, bx = Math.sin(a)*.92, bz = Math.cos(a)*.92; k.spike([bx, .15, bz], [bx*1.3, -.35, bz*1.25 - .1], .34, .12, { bend: [0, .1, 0] }); }
  // goatee + moustache
  C3.softShell(k, "#A39C92", { jaw: .4, s: 1.05 }, (x, y, z) => { const ax = Math.abs(x); return Math.max(TK.sm(.3, .2, ax)*TK.sm(-.8, -.86, y), TK.sm(.26, .18, ax)*TK.sm(-.5, -.54, y)*TK.sm(-.6, -.57, y)*TK.sm(.12, .2, ax))*TK.sm(.1, .3, z); });
  k.spike([0, -1.02, .48], [0, -1.45, .4], .18, .1, { col: "#A39C92", taper: 1 });
  // the Hokage hat: wide red-and-white cone, 火 on the front, white cloth hanging behind
  const hy = .38, prof = [[.6, .62], [.95, .5], [1.4, .3], [2.0, .07], [2.12, .1], [2.05, .16], [1.55, .45], [.9, .85], [.3, 1.18], [.02, 1.32]].map(q => new THREE.Vector2(q[0]*R, q[1]*R));
  const hat = new THREE.LatheGeometry(prof, 36); hat.translate(0, P.headC + hy*R, 0);
  k.add(hat, (v, n) => { const a = Math.atan2(v.x, v.z); if (n.y < 0) return WS; const r = Math.hypot(v.x, v.z)/R; if (r < .32) return RD; return Math.abs(a) < .62 - r*.12 ? RD : WH; }, TK.BI.head);
  C3.decal(k, "hi", "head", [0, P.headC + (hy + .7)*R, 1.2*R], R*.62, R*.62, C3.tex("火", { fg: "#FFFFFF", fs: .78 }), [-1.03, 0, 0], .4);
  const cloth = new THREE.CylinderGeometry(R*1.08, R*1.5, R*1.6, 30, 6, true, Math.PI*.5, Math.PI*1.0);
  { const p = cloth.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), d = (.8*R - y)/(1.6*R), f = 1 + d*.07*Math.sin(a*9); p.setXYZ(i, x*f, y - d*d*R*.12*Math.cos(a*9), z*f); } }
  cloth.translate(0, P.headC - .35*R, -.08*R);
  C3.within(k, null, WS, R*.03, () => k.add(cloth, WH, v => { const a = TK.sm(P.chin, P.shY, v.y); return [[TK.BI.head, 1 - a*.7], [TK.BI.neck, a*.7]]; }));
  C3.pipeProp(k, "#6B4A30");
  return k.finish();
});

/* ------------------------------------------------------------------ SHIZUNE */
defChar3("shizune", { name: "Shizune", group: "Hokage", role: "Tsunade's assistant and medic. Keeper of Tonton.", h: 1.6,
  palette: ["#24222C", "#ECE8E0", "#1C1A22", "#F2B4B8", "#F6D2B0", "#C8323A"],
  actions: ["idle", "walk", "heal", "bow", "talk", "handsign"], jutsu: ["Poison Mist", "Hidden Needle Jutsu", "Mystical Palm"],
  does: "Chases Tsunade with paperwork, Tonton tucked under one arm." }, () => {
  const k = new TK.Char({ h: 1.6, heads: 6.8, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, R = P.R, BK = "#24222C", BL = "#3A3848", WC = "#ECE8E0";
  const vTop = P.shY - H*.1;
  k.torso(v => (v.z > 0 && v.y > vTop && Math.abs(v.x) < (v.y - vTop)*.36 ? k.skin : BK), { puff: 1.08, bust: .9 });
  C3.lapels(k, WC, vTop, .4, { w: .011 });
  k.add(TK.loft([{ c: [0, P.leg + H*.04, 0], rx: P.hipW*1.12, rz: H*.066, n: 2.3 }, { c: [0, P.leg + H*.1, 0], rx: H*.082, rz: H*.06, n: 2.3 }], 24, { top: 0, bot: 0 }), BL, k.wTorso());
  k.add(TK.tube(Array.from({ length: 25 }, (_, i) => { const a = i/24*Math.PI*2; return [Math.sin(a)*H*.088, P.leg + H*.07, Math.cos(a)*H*.069]; }), () => [H*.004, H*.004], 5, { seg: 36 }), WC, k.wTorso());
  k.robe(BK, P.leg + H*.05, P.knee - H*.09, { w0: P.hipW*1.15, w1: P.hipW*1.4, d0: H*.072, d1: H*.085 });
  for (const s of [-1, 1]){ C3.within(k, null, "#121118", H*.004, () => k.limb("arm", s, 0, .9, BK, 1.3, { flare: .6, open: true })); k.limb("arm", s, .6, 1, k.skin); }
  k.legs([[.4, .82, k.skin], [.8, 1, "#24222C", 1.04]]);
  k.neck(); k.hands(k.skin); k.feet("sandal", "#24222C");
  k.head({ jaw: .44, face: { eye: { iris: "#2A2630", irisLight: "#5A5468", w: .31, h: .27, x: .37, fem: true }, brow: { col: "#1C1A22", t: .022 }, mouth: "small", smile: "smile" } });
  // straight black bob, blunt fringe
  const HC = "#1C1A22", hO = { s: 1.08, front: .5, side: -.45, back: -.9, puff: .04 };
  k.hairCap(HC, hO);
  for (let i = 0; i < 30; i++){ const a = i/30*Math.PI*2, f = Math.cos(a), cut = f > .62 ? .28 : f > .25 ? -.6 : -1.05 - .1*Math.max(0, -f);
    const e = C3.capPt(hO, a, .2, 1.06); C3.lock(k, [C3.capPt(hO, a, .95, 1.0), C3.capPt(hO, a, .55, 1.06), [e[0]*1.04, cut, e[2]*1.03 + (f > .62 ? .04 : 0)]], .36, .1, { wt: TK.BI.head, endW: .8, taper: .3, belly: .1, seg: 7 }); }
  // Tonton: pink pig in a little red jacket and pearl necklace, held at her chest
  k.prop("tonton", "chest", g => { const PK = "#F2B4B8", PD = "#E89098", s = H/1.6;
    const parts = [
      [TK.ellip([0, 0, 0], .07*s, .062*s, .085*s, 16, 12), (v, n) => (v.y > -.005*s && v.z < .05*s ? "#C8323A" : PK)],
      [TK.ellip([0, .025*s, .085*s], .055*s, .05*s, .05*s, 14, 10), PK],
      [TK.xf(new THREE.CylinderGeometry(.022*s, .025*s, .025*s, 12), [0, .015*s, .135*s], [Math.PI/2, 0, 0]), PD],
      [TK.ellip([-.008*s, .015*s, .148*s], .004*s, .006*s, .002*s, 6, 5), "#8A4A50"], [TK.ellip([.008*s, .015*s, .148*s], .004*s, .006*s, .002*s, 6, 5), "#8A4A50"],
      [TK.ellip([-.022*s, .045*s, .125*s], .007*s, .008*s, .004*s, 6, 5), "#1A1418"], [TK.ellip([.022*s, .045*s, .125*s], .007*s, .008*s, .004*s, 6, 5), "#1A1418"]];
    for (const sx of [-1, 1]) parts.push([TK.xf(new THREE.ConeGeometry(.018*s, .035*s, 8), [sx*.035*s, .075*s, .075*s], [-.3, 0, -sx*.5]), PD]);
    for (const p of [[-.04, .05], [.04, .05], [-.04, -.05], [.04, -.05]]) parts.push([TK.xf(new THREE.CylinderGeometry(.013*s, .011*s, .04*s, 8), [p[0]*s, -.055*s, p[1]*s]), PK]);
    parts.push([TK.tube([[0, .01*s, -.083*s], [.012*s, .025*s, -.095*s], [-.006*s, .035*s, -.098*s], [0, .022*s, -.09*s]], () => [.004*s, .004*s], 5, { seg: 10 }), PK]);
    for (let i = 0; i < 13; i++){ const a = -Math.PI*.85 + i/12*Math.PI*1.7; parts.push([TK.ellip([Math.sin(a)*.05*s, -.005*s + Math.cos(a)*.012*s - .005*s, .058*s + Math.cos(a)*.03*s], .0075*s, .0075*s, .0075*s, 8, 6), "#F6F2EC"]); }
    g.add(TK.mesh(parts)); const b = k.pos.chest; g.position.set(0, P.shY - H*.2 - b[1], H*.11); g.userData.always = true; });
  return k.finish();
});
