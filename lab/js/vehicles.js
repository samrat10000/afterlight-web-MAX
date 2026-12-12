/* ============================================================
   AFTERLIGHT VEHICLES (AV0) — the hatchback in all its states, its cockpit, the train, the rift carriage.
   States change the same model in place: a deform pass for the crush, amber fissures for REDLINE,
   hinged parts (pop-up lights, glovebox, doors) and exploded offsets for the lab.
============================================================ */
const VEH = {};
const RUST = "#9d2f22", RUSTD = "#7e2519", PRIMER = "#e3d6bf";
/* ---- AV1 shape tools for the hatch: a thick skin from a grid of points, and a flat panel bent to the tumblehome ---- */
VEH.skin = (rows, t, out) => { // rows[r][c] = [x, y, z]; out(x, y, z) -> outward direction. Returns { outer, inner } (inner carries the rims)
  const R = rows.length, Cn = rows[0].length, pos = [], idx = [];
  for (const row of rows) for (const p of row) pos.push(p[0], p[1], p[2]);
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < Cn - 1; c++){ const a = r*Cn + c, b = a + 1, d = a + Cn, e = d + 1; idx.push(a, d, b, b, d, e); }
  const mk = (p, ix) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  let g = mk(pos, idx); const P = g.attributes.position; let N = g.attributes.normal, s = 0;
  for (let i = 0; i < P.count; i++){ const o = out(P.getX(i), P.getY(i), P.getZ(i)); s += N.getX(i)*o[0] + N.getY(i)*o[1] + N.getZ(i)*o[2]; }
  if (s < 0){ for (let i = 0; i < idx.length; i += 3){ const k = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = k; } g = mk(pos, idx); N = g.attributes.normal; }
  const ip = []; for (let i = 0; i < P.count; i++) ip.push(P.getX(i) - N.getX(i)*t, P.getY(i) - N.getY(i)*t, P.getZ(i) - N.getZ(i)*t);
  const ii = []; for (let i = 0; i < idx.length; i += 3) ii.push(idx[i], idx[i + 2], idx[i + 1]);
  const edge = (a, b) => { const n = ip.length/3; ip.push(P.getX(a), P.getY(a), P.getZ(a), P.getX(b), P.getY(b), P.getZ(b), ip[a*3], ip[a*3 + 1], ip[a*3 + 2], ip[b*3], ip[b*3 + 1], ip[b*3 + 2]);
    ii.push(n, n + 1, n + 3, n, n + 3, n + 2, n, n + 3, n + 1, n, n + 2, n + 3); }; // both windings: the rim is a few millimetres and shows from either side
  for (let c = 0; c < Cn - 1; c++){ edge(c, c + 1); edge((R - 1)*Cn + c, (R - 1)*Cn + c + 1); }
  for (let r = 0; r < R - 1; r++){ edge(r*Cn, (r + 1)*Cn); edge(r*Cn + Cn - 1, (r + 1)*Cn + Cn - 1); }
  return { outer: g, inner: mk(ip, ii) }; };
VEH.flip = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3){ const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); } return g; };
VEH.sidePanel = (pts, t, xAt, s) => { // a flat outline in (z, y) laid on the car's side at x = s*xAt(y), t thick inward
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) sh.lineTo(p[0], p[1]);
  let g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 4 }); g.deleteAttribute("normal"); g.deleteAttribute("uv"); if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const z = p.getX(i), y = p.getY(i), w = p.getZ(i); p.setXYZ(i, s*(xAt(y) - w), y, z); }
  if (s < 0) VEH.flip(g); g.computeVertexNormals(); return g; };
VEH.glassMat = (() => { let m = null; return () => m || (m = (() => { const q = new THREE.MeshStandardMaterial({ color: TK.lin("#d6e6ec"), roughness: .03, metalness: 0, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  q.userData.glass = true; return q; })()); })();

/* ---- the hatchback: a boxy 80s three-door, rust-red with a cream primer front-left fender and pop-up headlights (sheet 09 + the hatchback
   checkpoints). Version 7 (Sam's Part 1 notes): a real body made of curved panels with door gaps, a hollow cabin you can see into through clear
   glass, doors on hinges, a full interior, and a driver's seat measured to the cast: the driver sits low behind the wheel, hands on it, and
   clears the roof. Car space: metres, nose at +z, the car's left at +x (the primer side), right-hand drive (wheel at x -.38). ---- */
VEH.hatch = (o = {}) => {
  const g = new THREE.Group(), L = 4.0, W = 1.72, deformables = [];
  const part = (name, parts, ex, opt = {}) => { const m = TK.part(g, name, parts, Object.assign({ ex }, opt)); deformables.push(m); return m; };
  const ss = TK.sm, ZF = 1.36, ZR = -1.28, RA = .4, ROOF = 1.535;
  const beltY = z => z >= .7 ? .72 + (2.0 - z)/1.3*.21 - .05*ss(1.84, 2.03, z) : .93 + (.7 - z)/2.7*.06;
  const hoodY = z => beltY(z) + .03;
  const hw = z => .86 - .05*ss(1.5, 2.02, z)**2 - .035*ss(-1.55, -2.02, z)**2;
  const archY = z => { let y = .27; for (const zc of [ZF, ZR]){ const d = z - zc; if (Math.abs(d) < RA) y = Math.max(y, .3 + Math.sqrt(RA*RA - d*d)); } return y; };
  const inArch = z => Math.abs(z - ZF) < RA - .005 || Math.abs(z - ZR) < RA - .005;
  const hg = y => .8 - (y - .95)/(ROOF - .95)*.1; // greenhouse half width at height y (tumblehome)
  const F = [0, .12, .34, .4, .8, 1], OFF = [.05, .014, 0, .004, .014, .03];
  const sidePts = (z, yb) => { const b = beltY(z), h = hw(z); return F.map((f, i) => [h - OFF[i], b - f*(b - yb)]); };
  const section = (z, full) => { const h = hw(z), yb = full ? archY(z) : .29, half = full ? sidePts(z, yb) : [[h - .07, .43], [h - .06, .4]];
    const xin = full && inArch(z) ? .5 : h - .07, fl = full ? .2 : .165; // the cabin floor (under the doors) sits a little lower: the footwell
    half.push([xin, full ? yb : .27], [xin - .02, fl + .01], [xin*.5, fl]);
    return [...half.map(p => [p[0], p[1], z]), [0, fl, z], ...half.slice().reverse().map(p => [-p[0], p[1], z])]; };
  const stations = (z0, z1, step) => { const n = Math.max(2, Math.round(Math.abs(z1 - z0)/step)); return [...Array(n + 1)].map((_, i) => z0 + (z1 - z0)*i/n); };
  const outSide = (x, y) => [Math.sign(x) || 0, y < .24 ? -1 : 0, 0];
  const paintCol = (p, n) => { if (n.y > .7) return "#a8382b"; const r = TK.hash(Math.round(p.x*9), Math.round(p.y*9), Math.round(p.z*9)); return p.y < .42 && r > .72 ? "#6e2a1e" : r > .93 ? RUSTD : RUST; };
  const innerCol = (p, n) => p.y < .23 ? "#211c1a" : Math.abs(p.x) < hw(p.z) - .05 && inArch(p.z) && p.y < .75 ? "#1d1716" : n.y > .6 ? "#2b2624" : "#4a3f39";
  const underCol = (p, n) => (n.y < -.5 || p.y < .24 ? "#211b19" : inArch(p.z) && Math.abs(p.x) < hw(p.z) - .045 ? "#1b1514" : paintCol(p, n));
  /* body shell: three tubs along the car (front with the fenders, a low sill under the doors, the rear quarters), the hood, nose and tail */
  const tub = (z0, z1, full) => VEH.skin(stations(z0, z1, .025).map(z => section(z, full)), .022, outSide);
  const T1 = tub(.712, 2.0, true), T2 = tub(-.648, .712, false), T3 = tub(-2.0, -.648, true);
  const hoodRows = stations(.69, 2.0, .04).map(z => { const h = hw(z) - .05, b = beltY(z); return [...Array(13)].map((_, i) => { const x = -h + 2*h*i/12; return [x, b + .03*(1 - (x/h)**2), z]; }); });
  const HD = VEH.skin(hoodRows, .02, () => [0, 1, 0]);
  const cap = (z, top, dir) => { const h = hw(z) - .01, s = new THREE.Shape(); s.moveTo(-h, .22); s.lineTo(h, .22); s.lineTo(h, top - .02); s.quadraticCurveTo(0, top + .03, -h, top - .02); s.lineTo(-h, .22);
    const q = TK.extrude(s, .03, .01, 2); q.translate(0, 0, z - dir*.015); return q; };
  const body = part("body shell", [[T1.outer, underCol, "p"], [T2.outer, underCol, "p"], [T3.outer, underCol, "p"], [HD.outer, paintCol, "p"],
    [T1.inner, innerCol], [T2.inner, innerCol], [T3.inner, innerCol], [HD.inner, "#3a2a26"],
    [cap(2.0, beltY(2.0), 1), paintCol, "p"], [cap(-2.0, beltY(-2.0), -1), paintCol, "p"]], [0, 0, 0]);
  // the cream primer front-left fender: a second skin over the left front tub, matte, with a ragged back edge
  const fenRows = stations(.76, 1.94, .03).map(z => sidePts(z, archY(z)).map(p => [p[0] + .004, p[1], z]));
  const FEN = VEH.skin(fenRows, .004, x => [1, 0, 0]);
  part("primer fender", [[FEN.outer, (p) => TK.hash(Math.round(p.y*14), Math.round(p.z*14), 3) > .9 ? "#cfc2aa" : PRIMER], [FEN.inner, PRIMER]], [1.1, 0, .4]);
  // greenhouse: roof (headliner inside), A pillars, blacked-out B pillars, C pillars with the hatch line
  const roofRows = stations(-.13, -1.57, .04).map(z => [...Array(15)].map((_, i) => { const x = -.72 + 1.44*i/14, ax = Math.abs(x); return [x, ROOF + .025*(1 - (x/.72)**2) - .045*ss(.56, .72, ax), z]; }));
  const RF = VEH.skin(roofRows, .028, () => [0, 1, 0]);
  const strip = (pts, w, t, col, fin, surf) => [TK.strip(pts, w, t, { seg: 8 }), col, fin, surf];
  const cab = [[RF.outer, paintCol, "p"], [RF.inner, "#8c867c"]];
  for (const s of [-1, 1]){
    cab.push(strip([[s*.8, .95, .715], [s*.755, 1.24, .3], [s*.705, ROOF, -.13]], .075, .055, paintCol, "p"));
    cab.push(strip([[s*.805, .965, -.655], [s*.705, ROOF - .01, -.655]], .09, .05, "#1b1918", "s", "plastic"));
    cab.push([VEH.sidePanel([[-1.2, .97], [-1.1, ROOF - .02], [-1.57, ROOF - .01], [-2.0, 1.0], [-2.0, .97]], .035, hg, s), paintCol, "p"]); }
  part("roof and pillars", cab, [0, 1.4, 0]);
  // glass: windscreen and hatch (curved sheets), quarter lights; door glass rides with the doors
  const GL = VEH.glassMat(), windows = new THREE.Group(); windows.name = "windows"; windows.userData.part = "windows"; windows.userData.ex = new THREE.Vector3(0, 1.6, 0); g.add(windows);
  const pane = (b0, b1, t0, t1, bow) => { const rows = [...Array(7)].map((_, r) => { const v = r/6; return [...Array(9)].map((_, c) => { const u = c/8, x = TK.lerp(TK.lerp(-b0[0], b0[0], u), TK.lerp(-t0[0], t0[0], u), v), xx = 2*u - 1;
      return [x, TK.lerp(b0[1], t0[1], v), TK.lerp(b1, t1, v) + bow*(1 - xx*xx)]; }); });
    const pos = [], idx = []; rows.forEach(r => r.forEach(p => pos.push(...p))); for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++){ const a = r*9 + c; idx.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q; };
  const glass = (geo) => { const m = new THREE.Mesh(geo, GL); m.renderOrder = 3; windows.add(m); return m; };
  glass(pane([.765, .965], .69, [.685, ROOF - .03], -.115, .03));
  /* the hatch (tailgate): glass in a painted frame, hinged at the back of the roof, opening above the tail panel (the loading sill
     sits at belt height, as on the old hatch). The parcel shelf rides up with it. api.tailgate(k): 0 shut, 1 open */
  const HY = ROOF - .012, HZ = -1.548, gate = new THREE.Group(); gate.name = "hatch hinge"; gate.position.set(0, HY, HZ); gate.userData.part = "hatch"; gate.userData.ex = new THREE.Vector3(0, .6, -1.2); g.add(gate);
  const gateIn = new THREE.Group(); gateIn.position.set(0, -HY, -HZ); gate.add(gateIn);
  const gateGlass = new THREE.Mesh(pane([.735, 1.02], -1.965, [.68, ROOF - .03], -1.55, -.025), GL); gateGlass.renderOrder = 3; gateIn.add(gateGlass);
  for (const s of [-1, 1]) glass(VEH.sidePanel([[-.685, .975], [-.685, ROOF - .045], [-1.095, ROOF - .045], [-1.18, .975]], .006, y => hg(y) - .012, s));
  // the black rubber round the windscreen and the hatch glass, the cowl, wipers
  const trim = [];
  const ring = (b0, b1, t0, t1) => { for (const s of [-1, 1]) trim.push(strip([[s*b0[0], b0[1], b1], [s*t0[0], t0[1], t1]], .035, .02, "#141313", "", "rubber"));
    trim.push(strip([[-b0[0], b0[1], b1], [b0[0], b0[1], b1]], .035, .02, "#141313", "", "rubber"), strip([[-t0[0], t0[1], t1], [t0[0], t0[1], t1]], .035, .02, "#141313", "", "rubber")); };
  ring([.77, .962], .695, [.69, ROOF - .025], -.12);
  const trim0 = trim.length; ring([.74, 1.015], -1.97, [.685, ROOF - .025], -1.555); const gateTrim = trim.splice(trim0);
  trim.push([TK.at(TK.rbox(1.48, .03, .09, .012), [0, .945, .745]), "#151414", "s", "plastic"]);
  for (const x of [-.36, .3]) trim.push([TK.at(TK.rbox(.62, .012, .02, .005), [x, .975, .72], [-.6, 0, -.05]), "#151414", "s", "rubber"]);
  gateTrim.push([TK.at(TK.rbox(.5, .012, .02, .005), [0, 1.1, -1.88], [.35, 0, .08]), "#151414", "s", "rubber"],             // rear wiper
    [TK.at(TK.rbox(1.5, .055, .045, .012), [0, .993, -1.988]), paintCol, "p"], [TK.at(TK.rbox(.16, .03, .03, .01), [0, 1.02, -2.0]), "#2a2826", "m", "metal"], // the hatch's painted lip and its lock
    ...[-1, 1].map(s => [TK.at(TK.rbox(.035, .5, .03, .01), [s*.72, 1.27, -1.78], [.85, 0, 0]), paintCol, "p"]));                              // frame sides
  gateIn.add(TK.model(gateTrim));
  // panel gaps: hood edges, the hatch, the tail panel
  const gap = (pts) => trim.push(strip(pts, .007, .004, "#1c0c0a", "", "paint"));
  for (const s of [-1, 1]) gap(stations(.74, 1.98, .1).map(z => [s*(hw(z) - .052), hoodY(z) - .028, z]));
  gap([[-hw(1.99) + .06, beltY(1.99), 2.0], [hw(1.99) - .06, beltY(1.99), 2.0]]);
  gap([[-.74, .99, -2.005], [.74, .99, -2.005]]);
  part("trim and details", trim, [0, .4, 0]);
  const shards = TK.part(g, "broken glass", [...Array(16)].map((_, i) => [TK.at(TK.blk(.08 + (i % 3)*.04, .006, .06 + (i % 4)*.03, .1), [sn(i*7.1)*1.3, .02, cs(i*3.7)*2.1], [0, i, 0]), "#9fb6c4", "s"]), { ex: [0, 0, 0] }); shards.visible = false;
  // doors: hinged at the A pillar, skin, door card inside, glass in a black frame, handle, mirror, rubbing strip
  const doors = [-1, 1].map(s => { const hz = .705, hx = s*hw(.7), pv = new THREE.Group(); pv.position.set(hx, 0, hz); g.add(pv); pv.name = s > 0 ? "door L" : "door R"; pv.userData.part = pv.name; pv.userData.ex = new THREE.Vector3(s*.6, 0, 0);
    const rows = stations(.702, -.64, .025).map(z => sidePts(z, .29).map(p => [s*p[0] - hx, p[1], z - hz]));
    const D = VEH.skin(rows, .045, x => [s, 0, 0]);
    const dp = [[D.outer, paintCol, "p"], [D.inner, (p, n) => p.y > .82 ? "#2d2724" : "#4a3f39"]];
    const fr = (pts) => dp.push(strip(pts.map(p => [p[0] - hx, p[1], p[2] - hz]), .03, .028, "#171615", "s", "rubber"));
    fr([[s*hg(.97), .97, .69], [s*hg(1.24), 1.24, .3], [s*hg(ROOF - .02), ROOF - .02, -.11]]); fr([[s*hg(ROOF - .02), ROOF - .02, -.11], [s*hg(ROOF - .02), ROOF - .02, -.63]]); fr([[s*hg(.97), .97, -.63], [s*hg(ROOF - .02), ROOF - .02, -.63]]);
    dp.push([TK.at(TK.rbox(.025, .035, .16, .012), [s*(hw(-.45) + .012) - hx, beltY(-.45) - .1, -.45 - hz]), "#262322", "s", "plastic"]);
    dp.push([TK.at(TK.rbox(.03, .045, 1.25, .015), [s*(hw(0) + .006) - hx, .6, .03 - hz]), "#1d1b1a", "s", "rubber"]);
    dp.push([TK.at(TK.rbox(.06, .03, .1, .012), [s*(hw(.6) + .025) - hx, 1.0, .6 - hz]), "#1b1918", "s", "plastic"], [TK.at(TK.rbox(.15, .1, .07, .025), [s*(hw(.6) + .1) - hx, 1.02, .6 - hz]), "#1b1918", "s", "plastic"],
      [TK.at(TK.blk(.012, .075, .11, .3), [s*(hw(.6) + .1) - hx, 1.02, .563 - hz], [0, 0, 0]), "#9fb2c0", "m"]);
    const dm = TK.model(dp); pv.add(dm); deformables.push(dm);
    const dg = new THREE.Mesh(VEH.sidePanel([[.66, .975], [-.085, ROOF - .045], [-.6, ROOF - .045], [-.6, .975]], .006, y => hg(y) - .01, s), GL); dg.geometry.translate(-hx, 0, -hz); dg.renderOrder = 3; pv.add(dg); pv.userData.glass = dg;
    return pv; });
  // bumpers, grille, lamps in the bumper, plates, exhaust
  const bp = [];
  for (const e of [-1, 1]){ const z = e*2.045;
    bp.push([TK.at(TK.rbox(W*.9, .19, .14, .05), [0, .36, z]), "#282626", "s", "plastic"]);
    for (const s of [-1, 1]) bp.push([TK.at(TK.rbox(.16, .19, .46, .05), [s*(W/2 - .1), .36, e*1.86], [0, s*e*.12, 0]), "#282626", "s", "plastic"]);
    bp.push([TK.at(TK.rbox(W*.86, .025, .02, .008), [0, .4, z + e*.072]), "#3a3837", "s", "rubber"]); }
  for (let i = 0; i < 3; i++) bp.push([TK.at(TK.rbox(.66, .022, .03, .008), [0, .5 + i*.045, 2.0]), "#121111", "s", "plastic"]);
  bp.push([TK.at(TK.rbox(.12, .045, .015, .01), [0, .62, 2.012]), "#bdb7ad", "m"]);
  for (const s of [-1, 1]) bp.push([TK.at(TK.rbox(.17, .06, .03, .015), [s*.6, .37, 2.12]), "#e8a33a", "e#ffb347:.9"]);
  bp.push([TK.at(new THREE.CylinderGeometry(.032, .028, .22, 14, 1, true), [-.5, .24, -2.04], [PI/2, 0, 0]), (p) => (p.z < -2.12 ? "#1a1716" : "#7b746c"), "m"]);
  const bumpers = part("bumpers", bp, [0, 0, 1.2]);
  const plateTex = TK.label("AL 2104", { w: 256, h: 64, size: 40, col: "#1a1a1a", bg: "#e9e2cf", font: TK.MONO });
  const plate = TK.decal(plateTex, .4, .1, { transparent: false }); plate.position.set(0, .62, -2.035); plate.rotation.y = PI; body.add(plate);
  const fplate = TK.decal(plateTex, .36, .09, { transparent: false }); fplate.position.set(0, .36, 2.12); bumpers.add(fplate);
  // tail lights: red lenses, lit with the headlights; a white reversing lamp
  const tails = part("tail lights", [-1, 1].flatMap(s => [[TK.at(TK.rbox(.4, .15, .04, .015), [s*.56, .79, -2.02]), "#5e110d", "s", "plastic"], [TK.at(TK.rbox(.1, .15, .04, .015), [s*.31, .79, -2.02]), s > 0 ? "#d9d4cc" : "#c8731f", "s", "plastic"]]), [0, 0, -1]);
  const tailGlow = new THREE.Group(); g.add(tailGlow);
  const tailMat = TK.glowMat("#ff3a2a", 1).clone(); tailMat.userData.fxOnly = true;
  for (const s of [-1, 1]){ const m = new THREE.Mesh(TK.at(TK.rbox(.37, .12, .01, .01), [s*.56, .79, -2.043]), tailMat); tailGlow.add(m); TK.halo(tailGlow, [s*.56, .79, -2.1], "#ff3a2a", .9, .35); }
  // pop-up headlights: pods hinged at their back edge, lids flush with the hood. The lamp sits on the pod's sloped front face, so when the pod
  // swings up 60 degrees the lens looks straight ahead: chrome ring, a reflector dish and a clear lens that light up, a glow and a beam
  const POD_REST = .16, POD_UP = -1.04; // the pod lies along the hood's slope when down
  const lampMat = TK.glowMat("#fff4dc", 2.6).clone(); lampMat.userData.fxOnly = true;
  const pods = [-1, 1].map(s => { const hz = 1.6, h = new THREE.Group(); h.position.set(s*.5, hoodY(hz) + .029, hz); h.rotation.x = POD_REST; g.add(h); h.name = "headlight hinge"; h.userData.part = s > 0 ? "headlight L" : "headlight R"; h.userData.ex = new THREE.Vector3(s*.4, .6, .4);
    const pr = new THREE.Shape(); pr.moveTo(0, 0); pr.lineTo(.3, 0); pr.lineTo(.3, -.035); pr.lineTo(.13, -.135); pr.lineTo(0, -.135); pr.lineTo(0, 0);
    const pg = TK.extrude(pr, .42, .012, 2); pg.rotateY(-PI/2);
    const pod = TK.model([[pg, (p, n) => n.y > .5 ? RUST : n.z > .3 || n.y < -.3 ? "#161515" : RUSTD, "p"]]); h.add(pod); deformables.push(pod);
    const lamp = new THREE.Group(); lamp.position.set(0, -.085, .215); lamp.rotation.x = 1.037; h.add(lamp);
    const ring = new THREE.TorusGeometry(.082, .011, 8, 28); const dish = new THREE.CylinderGeometry(.078, .05, .03, 24); dish.rotateX(PI/2); dish.translate(0, 0, -.012);
    lamp.add(TK.model([[ring, "#c7c4bf", "m"], [dish, "#e8e6e2", "m"]]));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.08, 28), new THREE.MeshStandardMaterial({ color: TK.lin("#dfe7ea"), roughness: .05, metalness: .1, transparent: true, opacity: .45, depthWrite: false })); lens.position.z = .006; lens.material.userData.glass = true; lamp.add(lens);
    const lit = new THREE.Mesh(new THREE.CircleGeometry(.072, 24), lampMat); lit.position.z = .002; lamp.add(lit); h.userData.lit = lit;
    const glow = TK.halo(lamp, [0, 0, .06], "#fff1d6", 1.2, .6); h.userData.glow = glow; h.userData.lamp = lamp;
    return h; });
  // the recess under each pod (seen when the lights are up)
  part("headlight recesses", [-1, 1].map(s => [TK.at(TK.rbox(.4, .012, .28, .005), [s*.5, hoodY(1.75) + .021, 1.75], [POD_REST, 0, 0]), "#0f0e0e", "s"]), [0, 0, 0]);
  const beamTex = TK.canvas(32, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffffff"); gr.addColorStop(.35, "#737373"); gr.addColorStop(1, "#000000"); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const beamMat = new THREE.MeshBasicMaterial({ color: TK.lin("#fff2d6"), alphaMap: beamTex, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); beamMat.toneMapped = false; beamMat.userData.fxOnly = true;
  const beams = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.ConeGeometry(1.25, 10, 28, 1, true), beamMat); const ly = hoodY(1.6) + .029 - .085*Math.cos(POD_UP) - .215*Math.sin(POD_UP), lz = 1.6 - .085*Math.sin(POD_UP) + .215*Math.cos(POD_UP);
    b.rotation.x = -PI/2 - .06; b.position.set(s*.5, ly - Math.sin(.06)*5, lz + Math.cos(.06)*5); b.visible = false; g.add(b); return b; });
  const poolTex = TK.canvas(128, 256, (x, w, h) => { const gr = x.createRadialGradient(w/2, h*.78, 4, w/2, h*.7, h*.7); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(.5, "rgba(255,255,255,.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 8), new THREE.MeshBasicMaterial({ color: TK.lin("#fff0d0"), map: poolTex, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.material.toneMapped = false; pool.material.userData.fxOnly = true; pool.rotation.x = -PI/2; pool.position.set(0, .02, 6.2); pool.visible = false; g.add(pool);
  const wheels = [];
  for (const [sx, sz] of [[1, ZF], [-1, ZF], [1, ZR], [-1, ZR]]){ const w = new THREE.Group(); w.position.set(sx*.72, .3, sz); g.add(w); w.name = "wheel"; w.userData.part = "wheel"; w.userData.ex = new THREE.Vector3(sx*1.2, 0, 0);
    w.add(TK.model(VEH.wheelParts(sx))); wheels.push(w); deformables.push(w.children[0]); }
  /* interior: two front buckets and a rear bench, dash with the binnacle and the fuel gauge (Kagari's energy), console and gear lever,
     steering wheel on its column, pedals, parcel shelf, rear-view mirror, glovebox with the ledger. The driver's hip point SEAT is where seatRig
     puts a rig's hips; the wheel sits where Kagari's hands land in the "drive" action (measured: hands .44 up and .30 ahead of the hips) */
  const SEAT = new THREE.Vector3(-.38, .42, -.33), WHEEL = new THREE.Vector3(-.38, .86, -.03), cloth = "#3d3532", vinyl = "#2a2523";
  const ip = [];
  for (const s of [-1, 1]){ const x = s*.38;
    ip.push([TK.at(TK.rbox(.5, .13, .5, .05), [x, .335, -.33], [-.08, 0, 0]), cloth, "", "cloth"], [TK.at(TK.rbox(.5, .66, .13, .05), [x, .72, -.66], [-.3, 0, 0]), cloth, "", "cloth"],
      [TK.at(TK.rbox(.42, .05, .44, .02), [x, .4, -.33], [-.08, 0, 0]), "#4a403c", "", "cloth"], [TK.at(TK.rbox(.28, .17, .1, .04), [x, 1.13, -.8], [-.3, 0, 0]), cloth, "", "cloth"],
      [TK.at(TK.rbox(.4, .07, .5, .02), [x, .245, -.33]), "#191716", "m"]); }
  ip.push([TK.at(TK.rbox(1.32, .14, .46, .05), [0, .36, -1.12]), cloth, "", "cloth"], [TK.at(TK.rbox(1.32, .56, .12, .05), [0, .7, -1.38], [-.22, 0, 0]), cloth, "", "cloth"],
  );
  gateIn.add(TK.model([[TK.at(TK.rbox(1.46, .02, .38, .01), [0, .975, -1.74]), "#1c1a19", "s", "plastic"]]));   // parcel shelf, lifts with the hatch
  ip.push([TK.at(TK.rbox(1.56, .22, .36, .06), [0, .85, .55]), vinyl, "s", "plastic"], [TK.at(TK.rbox(1.52, .05, .42, .02), [0, .96, .58]), "#1f1b1a", "s", "plastic"],
    [TK.at(TK.rbox(.44, .13, .22, .04), [-.38, 1.0, .42]), "#1c1918", "s", "plastic"], [TK.at(TK.rbox(.36, .09, .02, .01), [-.38, .985, .308]), "#0c0b0b", "s"],
    [TK.at(TK.rbox(.24, .3, .5, .04), [0, .35, .22]), vinyl, "s", "plastic"], [TK.at(TK.rbox(.24, .12, .3, .03), [0, .62, .5]), vinyl, "s", "plastic"],
    [TK.at(new THREE.CylinderGeometry(.009, .009, .16, 8), [0, .57, .12], [-.25, 0, 0]), "#1c1a1a", "m"], [TK.ellip([0, .66, .1], .025, .025, .025, 12, 8), "#1c1a1a", "s"],
    [TK.at(TK.rbox(.08, .1, .02, .01), [-.48, .3, .3], [-.5, 0, 0]), "#1e1c1c", "m"], [TK.at(TK.rbox(.08, .1, .02, .01), [-.3, .3, .3], [-.5, 0, 0]), "#1e1c1c", "m"],
    [TK.at(TK.rbox(.2, .06, .02, .01), [0, ROOF - .1, -.06]), "#1c1a1a", "s"], [TK.at(TK.blk(.18, .045, .005, .2), [0, ROOF - .1, -.072]), "#9fb2c0", "m"]);
  const inside = TK.part(g, "interior", ip, { ex: [0, 2.2, 0] });
  const wheelG = new THREE.Group(); wheelG.position.copy(WHEEL); wheelG.rotation.x = .45; inside.add(wheelG);
  const colLen = .42, col = new THREE.CylinderGeometry(.03, .035, colLen, 10); col.rotateX(PI/2); col.translate(0, 0, colLen/2 + .02);
  wheelG.add(TK.model([[new THREE.TorusGeometry(.165, .02, 10, 32), "#1e1c1c", "s", "rubber"], [TK.at(TK.rbox(.3, .035, .02, .01), [0, -.02, 0]), "#1e1c1c", "s"], [TK.at(TK.rbox(.035, .14, .02, .01), [0, -.08, 0]), "#1e1c1c", "s"],
    [TK.at(new THREE.CylinderGeometry(.05, .05, .05, 16), [0, 0, .01], [PI/2, 0, 0]), "#262323", "s"], [TK.at(new THREE.CylinderGeometry(.018, .018, .01, 12), [0, 0, -.02], [PI/2, 0, 0]), "#c9a54a", "m"], [col, "#1a1818", "s"]]));
  const gaugeTex = TK.canvas(256, 256, (x, w, h) => VEH.drawGauge(x, w, h, .62));
  const gauge = TK.decal(gaugeTex, .085, .085, { glow: true }); gauge.position.set(-.38, .99, .296); gauge.rotation.y = PI; inside.add(gauge); g.userData.gauge = gaugeTex;
  const gbH = new THREE.Group(); gbH.position.set(.4, .82, .37); inside.add(gbH);
  gbH.add(TK.model([[TK.at(TK.rbox(.42, .17, .03, .01), [0, .085, -.015]), "#2a2523", "s", "plastic"], [TK.at(TK.blk(.08, .02, .02, .4), [0, .14, -.035]), "#8d8a84", "m"]]));
  const book = PROP.book({ tag: true }); book.scale.setScalar(.7); book.rotation.set(0, PI/2, 0); book.position.set(.4, .82, .44); inside.add(book); book.visible = false;
  const bookGlow = TK.halo(inside, [.4, .88, .4], C.amber, .7, .0); bookGlow.visible = false;
  const cabin = new THREE.Object3D(); cabin.name = "cabin light point"; cabin.position.set(0, ROOF - .12, -.5); g.add(cabin);
  // REDLINE fissures: amber cracks over the panels, hidden until the rebuild
  const fis = new THREE.Group(); fis.name = "amber fissures"; g.add(fis); const fMat = TK.glowMat("#f3b665", 2.6).clone(); fMat.userData.fxOnly = true;
  const crack = (pts) => { const m = new THREE.Mesh(TK.strip(pts, .03, .02, { seg: 18, n: 2, taper: .2 }), fMat); fis.add(m); };
  const sx = (s, z, y) => [s*(hw(z) + .014), y, z];
  for (const s of [-1, 1]){ crack([sx(s, 1.9, .55), sx(s, 1.1, .76), sx(s, .6, .5), sx(s, 0, .68), sx(s, -.6, .47), sx(s, -1.7, .66), sx(s, -1.9, .55)]);
    crack([sx(s, .4, .82), sx(s, .1, .9), sx(s, -.3, .78)]); crack([[s*(hg(1.2) + .01), 1.1, -1.25], [s*(hg(1.3) + .01), 1.3, -1.45], [s*(hg(1.1) + .01), 1.08, -1.8]]); }
  crack([[-.6, hoodY(1.7) + .01, 1.7], [-.2, hoodY(1.2) + .01, 1.2], [.1, hoodY(.9) + .01, .9], [.5, hoodY(1.3) + .01, 1.3], [.7, hoodY(1.8) + .01, 1.8]]);
  crack([[-.5, ROOF + .03, -.3], [0, ROOF + .035, -.7], [.45, ROOF + .03, -1.1]]); crack([[-.6, .62, -2.04], [0, .7, -2.04], [.6, .6, -2.04]]);
  fis.visible = false; g.userData.fis = fis;
  const sparks = new THREE.Group(); g.add(sparks); sparks.visible = false; const sp = [];
  for (let i = 0; i < 40; i++){ const s = FX.sprite(FX.glowTex(), i % 2 ? "#f3b665" : "#ffe2a8", .08); s.userData.halo = true; sparks.add(s); sp.push(s); }
  const auraR = TK.halo(g, [0, .9, 0], "#f3b665", 6, 0); auraR.visible = false;
  // store the rest pose of every deformable vertex so the crush can be undone
  for (const d of deformables) d.traverse(m => { if (m.isMesh) m.userData.p0 = Float32Array.from(m.geometry.attributes.position.array); });
  const crushV = (v, k) => { // roof caved, driver side punched, nose crumpled, everything a little lumpy
    const dent = Math.exp(-((v.x + .2)**2)/.3 - ((v.z + .2)**2)/1.2)*.46*TK.sm(.9, 1.5, v.y);
    const side = Math.exp(-((v.z - .1)**2)/.5)*.22*TK.sm(.3, .84, Math.abs(v.x))*(v.x < 0 ? 1 : .25)*Math.sign(-v.x);
    const nose = TK.sm(1.4, 2.05, v.z)*.32; const n = (TK.hash(Math.round(v.x*6), Math.round(v.y*6), Math.round(v.z*6)) - .5)*.07;
    return [v.x*(1 - nose*.3) + side*k + n*k, v.y - dent*k - nose*.15*k*TK.sm(.5, 1, v.y) + n*k*.6, v.z - nose*k*(v.z - 1.4)*.6 + n*k]; };
  const V = new THREE.Vector3();
  const applyCrush = k => { for (const d of deformables) d.traverse(m => { if (!m.isMesh || !m.userData.p0) return; const p = m.geometry.attributes.position, p0 = m.userData.p0;
    m.updateMatrixWorld(true); const M = m.matrixWorld, Mi = new THREE.Matrix4().copy(M).invert(), G = new THREE.Matrix4().copy(g.matrixWorld).invert(), Gw = g.matrixWorld;
    for (let i = 0; i < p.count; i++){ V.set(p0[i*3], p0[i*3 + 1], p0[i*3 + 2]).applyMatrix4(M).applyMatrix4(G); const r = k > 0 ? crushV(V, k) : [V.x, V.y, V.z]; V.set(r[0], r[1], r[2]).applyMatrix4(Gw).applyMatrix4(Mi); p.setXYZ(i, V.x, V.y, V.z); }
    p.needsUpdate = true; m.geometry.computeVertexNormals(); }); };
  const S = { state: "normal", lights: false, glove: false, cur: 0, rebuild: 0, door: [0, 0], gate: 0 };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const api = { group: g, states: ["normal", "crushed", "repairing", "redline", "lights", "glovebox"],
    stateLabels: { normal: "Rust-red (as found)", crushed: "Crushed wreck", repairing: "Repairing", redline: "REDLINE", lights: "Headlights up (bait)", glovebox: "Glovebox open" },
    dims: { L, W, roof: ROOF + .025, wheelbase: ZF - ZR, front: ZF, rear: ZR }, seat: SEAT, wheel: WHEEL, cabin, pods,
    setState(s){ if (s === "lights"){ S.lights = !S.lights; return; } if (s === "glovebox"){ S.glove = !S.glove; return; } S.state = s; S.t0 = null;
      if (s === "normal"){ applyCrush(0); S.cur = 0; } if (s === "crushed"){ applyCrush(1); S.cur = 1; } if (s === "redline"){ applyCrush(0); S.cur = 0; S.lights = true; } },
    lightsOn(on){ S.lights = !!on; }, // set, not toggle
    door(side, k){ S.door[side > 0 ? 1 : 0] = Math.max(0, Math.min(1, k)); },
    tailgate(k){ S.gate = Math.max(0, Math.min(1, k)); gate.rotation.x = 1.16*TK.sm(0, 1, S.gate); }, // 0 shut, 1 open (swings up over the roof's back edge) // side +1 the car's left (passenger), -1 the right (driver); 0 shut, 1 open
    lampWorld(s, out = new THREE.Vector3()){ const h = pods[s > 0 ? 1 : 0]; h.userData.lamp.updateMatrixWorld(true); return h.userData.lamp.getWorldPosition(out); },
    /* sit a rig in the driver's seat: the hips (the midpoint of the thigh joints) land on the seat's hip point. The "drive" action is
       measured to it: Kagari's head clears the headliner by about 4 cm and his hands close on the wheel rim */
    seatRig(rig, pose = "drive", t = 0){ if (rig.group.parent !== g) g.add(rig.group); rig.group.position.set(0, 0, 0); rig.group.rotation.set(0, 0, 0); rig.group.scale.setScalar(1);
      if (pose) driveRig(rig, pose, t, 1); g.updateMatrixWorld(true);
      const hip = g.worldToLocal(rig.bones.thighL.getWorldPosition(_a).add(rig.bones.thighR.getWorldPosition(_b)).multiplyScalar(.5));
      rig.group.position.set(SEAT.x - hip.x, SEAT.y - hip.y, SEAT.z - hip.z); return rig.group.position; },
    update(t, dt){ if (S.t0 === null || S.t0 === undefined) S.t0 = t; const k = 1 - Math.exp(-dt*6);
      if (S.state === "repairing"){ const ph = ((t - S.t0)*.25) % 1.3, c = Math.max(0, 1 - ph); applyCrush(c); S.cur = c; }
      const red = S.state === "redline", rep = S.state === "repairing";
      fis.visible = red || (rep && S.cur < .6); fMat.color.copy(TK.lin("#f3b665")).multiplyScalar(red ? 2.2 + sn(t*4)*.6 : 1.6*(1 - S.cur));
      sparks.visible = rep; if (rep) sp.forEach((s, i) => { const ph = (t*1.3 + i/40) % 1, a = i*2.4; s.position.set(cs(a)*(1.2 - ph*.6), .4 + ph*1.4 + sn(i)*.3, sn(a)*2.1*(1 - ph*.3)); s.material.opacity = 1 - ph; });
      auraR.visible = red; auraR.userData.vis0 = red; auraR.material.opacity = red ? .12 + sn(t*2)*.04 : 0;
      const wreck = S.state === "crushed"; shards.visible = wreck || (rep && S.cur > .5); windows.visible = !wreck; gateGlass.visible = !wreck; doors.forEach(d => { d.userData.glass.visible = !wreck; });
      const up = S.lights && !wreck, col = TK.lin(red ? "#f3b665" : "#fff4dc");
      pods.forEach(h => { h.rotation.x += ((up ? POD_UP : POD_REST) - h.rotation.x)*(dt >= 1 ? 1 : k); const on = up && h.rotation.x < -.6; h.userData.lit.visible = on; h.userData.glow.visible = on; h.userData.glow.material.opacity = on ? .65 : 0;
        h.userData.lit.material.color.copy(col).multiplyScalar(2.6); h.userData.glow.material.color.copy(col); });
      const beamOn = up && pods[0].rotation.x < -.9; beamMat.color.copy(TK.lin(red ? "#f3b665" : "#fff2d6")); beamMat.opacity = red ? .2 : .16; beams.forEach(b => { b.visible = beamOn; }); pool.visible = beamOn; pool.material.color.copy(col);
      tailGlow.visible = S.lights && !wreck; tailMat.color.copy(TK.lin("#ff3a2a")).multiplyScalar(1.8);
      doors.forEach((d, i) => { const s = i ? 1 : -1, want = -s*1.05*S.door[i]; d.rotation.y += (want - d.rotation.y)*(dt >= 1 ? 1 : k); });
      gbH.rotation.x += ((S.glove ? -1.3 : 0) - gbH.rotation.x)*k; book.visible = S.glove; bookGlow.visible = S.glove; bookGlow.material.opacity = S.glove ? .3 + sn(t*3)*.1 : 0; if (book.userData.tick) book.userData.tick(t, dt);
      const fuel = red ? 1 : S.state === "crushed" ? .05 : rep ? .1 + (1 - S.cur)*.8 : .62; if (Math.abs((S.fuel ?? -1) - fuel) > .01){ S.fuel = fuel; VEH.drawGauge(gaugeTex.userData.canvas.getContext("2d"), 256, 256, fuel); gaugeTex.needsUpdate = true; }
      if (red || S.state === "normal") wheels.forEach(w => w.children[0].rotation.x = 0);
    } };
  return api;
};
VEH.drawGauge = (x, w, h, f) => { x.clearRect(0, 0, w, h); x.fillStyle = "#151315"; x.beginPath(); x.arc(w/2, h/2, w*.48, 0, PI*2); x.fill();
  x.strokeStyle = "#3a3432"; x.lineWidth = 6; x.stroke(); const a0 = PI*.8, a1 = PI*2.2;
  for (let i = 0; i <= 8; i++){ const a = a0 + (a1 - a0)*i/8; x.strokeStyle = i < 2 ? "#e0533a" : "#e8dcc6"; x.lineWidth = i % 4 ? 3 : 6; x.beginPath(); x.moveTo(w/2 + cs(a)*w*.36, h/2 + sn(a)*w*.36); x.lineTo(w/2 + cs(a)*w*.43, h/2 + sn(a)*w*.43); x.stroke(); }
  x.fillStyle = "#e8dcc6"; x.font = `700 28px ${TK.FONT}`; x.textAlign = "center"; x.fillText("E", w/2 + cs(a0)*w*.26, h/2 + sn(a0)*w*.26 + 10); x.fillText("F", w/2 + cs(a1)*w*.26, h/2 + sn(a1)*w*.26 + 10);
  const a = a0 + (a1 - a0)*f; x.strokeStyle = f > .95 ? "#f3b665" : "#ff7a3a"; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); x.moveTo(w/2, h/2); x.lineTo(w/2 + cs(a)*w*.38, h/2 + sn(a)*w*.38); x.stroke();
  x.fillStyle = "#c9a54a"; x.beginPath(); x.arc(w/2, h/2, 12, 0, PI*2); x.fill(); x.fillStyle = "#8d877a"; x.font = `600 16px ${TK.FONT}`; x.fillText("FUEL", w/2, h*.72); };

/* ---- the commuter train (sheet 11): blue and silver, lit windows; violet inside the rift; the cab shows LAST TRAIN ---- */
VEH.train = (o = {}) => { const g = new THREE.Group(), L = 20, W = 2.9, H = 3.65, cab = !!o.cab;
  /* a commuter car: ribbed stainless sides with the line's blue band, lit interior seen through real glass, sliding doors,
     roof air-con, a scissor pantograph, bolster bogies with springs and axle boxes, underfloor equipment, gangway bellows or a driving cab */
  const zA = cab ? -L/2 : -L/2, zB = cab ? L/2 - 1.7 : L/2, doorsX = cab ? [-6, -1, 4] : [-7, -2.4, 2.4, 7];
  const yF = .72, yR = 3.38, winY0 = 1.95, winY1 = 2.82, doorY0 = .74, doorY1 = 2.86;
  const winZ = []; for (let z = zA + 1.7; z < zB - 1.2; z += 1.6){ if (doorsX.some(d => Math.abs(d - z) < 1.15)) continue; winZ.push(z); }
  const steel = (p, n) => { if (p.y > 1.56 && p.y < 1.74) return "#2f5fa8"; if (p.y > 2.9 && p.y < 2.98) return "#2f5fa8"; return n.y > .7 ? "#b9bec5" : "#c4c8ce"; };
  const B = [], MET = [], DARK = [], RUB = [];
  // side walls built as panels between the openings, so the windows are real holes
  for (const s of [-1, 1]){ const x = s*(W/2 - .03);
    const zs = [...winZ.map(z => [z - .62, z + .62, "w"]), ...doorsX.map(z => [z - .68, z + .68, "d"])].sort((a, b) => a[0] - b[0]);
    let z0 = zA + .05;
    const wall = (za, zb, y0, y1) => { if (zb - za < .01 || y1 - y0 < .01) return; B.push([TK.at(TK.blk(.06, y1 - y0, zb - za, .05), [x, (y0 + y1)/2, (za + zb)/2]), steel, "m", "metal"]); };
    for (const [a, b, k] of zs){ wall(z0, a, yF, yR); if (k === "w"){ wall(a, b, yF, winY0); wall(a, b, winY1, yR); } else wall(a, b, doorY1, yR); z0 = b; }
    wall(z0, zB - .05, yF, yR);
    // stainless beads along the lower body and the skirt line
    for (let i = 0; i < 5; i++) MET.push([TK.at(TK.blk(.012, .02, zB - zA - .3, .5), [s*(W/2 + .002), .95 + i*.12, (zA + zB)/2]), "#d6d9de", "m", "metal"]);
    MET.push([TK.at(TK.blk(.03, .05, zB - zA - .1, .4), [s*(W/2 + .005), 3.36, (zA + zB)/2]), "#9aa0a7", "m", "metal"]); // rain gutter
    for (const z of winZ){ // rubber surrounds, glass, a lowered top-light
      for (const yy of [winY0, winY1]) RUB.push([TK.at(TK.blk(.05, .04, 1.26, .4), [x + s*.01, yy, z]), "#1b1b1c", "", "rubber"]);
      for (const zz of [z - .62, z + .62]) RUB.push([TK.at(TK.blk(.05, winY1 - winY0, .04, .4), [x + s*.01, (winY0 + winY1)/2, zz]), "#1b1b1c", "", "rubber"]);
      RUB.push([TK.at(TK.blk(.04, .035, 1.2, .4), [x, winY0 + (winY1 - winY0)*.32, z]), "#2a2b2d", "m"]); }
    for (const z of doorsX){ // sliding door leaves with their windows, the door pocket edge, the step
      for (const h of [-1, 1]){ const zc = z + h*.33;
        B.push([TK.at(TK.blk(.05, doorY1 - doorY0 - .3, .62, .1), [x + s*.012, doorY0 + (doorY1 - doorY0 - .3)/2 + .02, zc]), "#c9cdd3", "m", "metal"]);
        B.push([TK.at(TK.blk(.05, doorY1 - 2.15, .62, .1), [x + s*.012, (2.15 + doorY1)/2 + .07, zc]), "#c9cdd3", "m", "metal"]);
        RUB.push([TK.at(TK.blk(.06, .62, .4, .3), [x + s*.014, 1.83, zc]), "#151516", "", "rubber"]); }
      RUB.push([TK.at(TK.blk(.07, doorY1 - doorY0, .05, .5), [x + s*.02, (doorY0 + doorY1)/2, z]), "#141414", "", "rubber"]);
      MET.push([TK.at(TK.blk(.12, .04, 1.4, .3), [x + s*.04, doorY0 - .02, z]), "#8d9298", "m", "metal"]);
      DARK.push([TK.at(TK.blk(.02, .1, .16, .3), [x + s*.04, 3.05, z + .5]), "#2a2b2d", "s"]); } // door lamp housing
  }
  // roof: a gently curved shell, air-con units with grilles, a walkway, cables
  const roof = TK.loft([...Array(9)].map((_, i) => { const z = TK.lerp(zA + .05, zB - .05, i/8); return { c: [0, yR - .02, z], rx: W/2 - .02, rz: .001, n: 2 }; }), 4, {});
  B.push([TK.at(TK.blk(W - .04, .34, zB - zA - .1, .4, {}), [0, yR + .12, (zA + zB)/2]), "#a3a8ae", "m", "metal"]);
  for (let i = 0; i < 3; i++){ const z = TK.lerp(zA + 3.5, zB - 3.5, i/2);
    DARK.push([TK.at(TK.blk(1.9, .34, 2.2, .25), [0, yR + .46, z]), "#b5b9be", "m", "metal"]);
    for (let k = 0; k < 9; k++) DARK.push([TK.at(TK.blk(1.5, .02, .05, .3), [0, yR + .64, z - .9 + k*.22]), "#3a3c40", "m"]);
    for (const s of [-1, 1]) DARK.push([TK.at(new THREE.CylinderGeometry(.22, .22, .03, 20), [s*.5, yR + .64, z], [0, 0, 0]), "#2b2c2f", "m"]); }
  MET.push([TK.at(TK.blk(.3, .03, zB - zA - 2, .4), [.9, yR + .3, (zA + zB)/2]), "#77797e", "m"]);
  DARK.push([TK.tube([[-.9, yR + .32, zA + 2], [-.9, yR + .34, 0], [-.6, yR + .4, 3], [0, yR + .6, 3.2]], () => [.02, .02], 6, { seg: 24 }), "#1c1c1e", "s", "rubber"]);
  // end: gangway bellows and door, or the cab front
  if (!cab){ for (let i = 0; i < 6; i++) RUB.push([TK.at(TK.blk(1.3 - (i % 2)*.06, 2.2 - (i % 2)*.06, .06, .3), [0, 1.85, zB + .03 + i*.055]), "#1a1a1b", "", "rubber"]);
    MET.push([TK.at(TK.blk(1.0, 1.9, .05, .1), [0, 1.75, zA - .03]), "#b9bec5", "m", "metal"]); RUB.push([TK.at(TK.blk(.6, .8, .04, .2), [0, 2.2, zA - .06]), "#2b1d3a", "g"]); }
  else { const zc = zB, nose = [];
    nose.push([TK.at(TK.blk(W, yR - yF, 1.7, .25, { taper: .93, shear: [0, -.08] }), [0, (yF + yR)/2, zc + .85]), "#d9dce0", "m", "metal"]);
    nose.push([TK.at(TK.blk(W*.98, .55, .1, .2), [0, 1.0, zc + 1.66]), "#c62f35", "p"]);
    nose.push([TK.at(TK.blk(W*.94, .4, .3, .2, { taper: .8 }), [0, .55, zc + 1.55]), "#2a2b2d", "s"]); // skirt
    for (let i = 0; i < 4; i++) nose.push([TK.at(TK.blk(W*.8, .03, .05, .3), [0, .45 + i*.08, zc + 1.72]), "#1c1c1e", "s"]);
    nose.push([TK.at(TK.blk(.3, .22, .3, .2), [0, .55, zc + 1.9]), "#3a3b3e", "m"]); // coupler head
    B.push(...nose);
    RUB.push([TK.at(TK.blk(W*.84, 1.0, .03, .2), [0, 2.4, zc + 1.69], [-.1, 0, 0]), "#0f1418", "g"]);
    RUB.push([TK.at(TK.blk(.06, 1.05, .06, .4), [-.28, 2.4, zc + 1.71], [-.1, 0, 0]), "#1b1b1c", "", "rubber"]);
    for (const s of [-1, 1]) RUB.push([TK.at(TK.blk(.8, .012, .02, .3), [s*.65, 1.95, zc + 1.75], [0, 0, s*.5]), "#111", "s", "rubber"]);
    for (const s of [-1, 1]) DARK.push([TK.at(TK.blk(.36, .14, .06, .3), [s*.98, 1.35, zc + 1.69]), "#1d1d1f", "s"]);
  }
  // floor slab and frame
  B.push([TK.at(TK.blk(W - .06, .14, zB - zA, .2), [0, yF + .02, (zA + zB)/2]), "#5b5e63", "m"]);
  g.add(TK.part(g, "car body", [...B, ...MET, ...DARK], { ex: [0, 0, 0] }));
  TK.part(g, "windows", RUB, { ex: [0, .8, 0] });
  // glass panes (real, see-through) in the openings
  const G = []; for (const s of [-1, 1]){ const x = s*(W/2 - .03); for (const z of winZ) G.push([TK.at(TK.blk(.012, winY1 - winY0 - .04, 1.2, .1), [x, (winY0 + winY1)/2, z]), "#fff", "g"]);
    for (const z of doorsX) for (const h of [-1, 1]) G.push([TK.at(TK.blk(.012, .6, .38, .2), [x + s*.012, 1.83, z + h*.33]), "#fff", "g"]); }
  TK.part(g, "glass", G, { ex: [0, 1, 0] });
  // the interior: long bench seats in moquette, stanchions, grab rails with straps, the lit ceiling
  const I = [], zIn0 = zA + .4, zIn1 = zB - .4;
  for (const s of [-1, 1]){ for (const z of winZ){ I.push([TK.at(TK.blk(.5, .14, 1.4, .4), [s*(W/2 - .32), 1.17, z]), "#2c5a8a", "", "knit"], [TK.at(TK.blk(.1, .5, 1.4, .4), [s*(W/2 - .1), 1.5, z], [0, 0, -s*.12]), "#2c5a8a", "", "knit"], [TK.at(TK.blk(.46, .3, 1.36, .2), [s*(W/2 - .32), .97, z]), "#4a4d52", "m"]); }
    I.push([TK.tube([[s*(W/2 - .55), 3.02, zIn0], [s*(W/2 - .55), 3.02, zIn1]], () => [.016, .016], 6, { seg: 2 }), "#c9ccd1", "m"]);
    for (let z = zIn0 + .3; z < zIn1; z += .45) I.push([TK.at(TK.blk(.012, .24, .02, .3), [s*(W/2 - .55), 2.88, z]), "#e9e4d8", "s"], [TK.at(new THREE.TorusGeometry(.055, .012, 6, 14), [s*(W/2 - .55), 2.72, z], [0, PI/2, 0]), "#e9e4d8", "s"]); }
  for (const z of doorsX) for (const s of [-1, 1]) I.push([TK.at(new THREE.CylinderGeometry(.02, .02, 2.2, 8), [s*.45, 1.95, z + .9]), "#c9ccd1", "m"]);
  I.push([TK.at(TK.blk(W - .2, .02, zB - zA - .4, .3), [0, .86, (zA + zB)/2]), "#7d7466", "", "plastic"]);
  for (const s of [-1, 1]) I.push([TK.at(TK.blk(.16, .3, zB - zA - .4, .3), [s*(W/2 - .2), 2.95, (zA + zB)/2]), "#d9d6cf", "", "plastic"]);
  TK.part(g, "interior", I, { ex: [0, 3, 0] });
  const winMats = { lit: TK.glowMat("#ffe9c4", 1.3).clone(), rift: TK.glowMat("#b05aff", 2.0).clone() };
  const lightAcc = new TK.Acc(); for (const s of [-1, 1]) lightAcc.add(TK.at(TK.blk(.14, .03, zB - zA - .8, .3), [s*.55, 3.2, (zA + zB)/2]), "#ffffff", 0);
  for (const s of [-1, 1]) for (const z of winZ) lightAcc.add(TK.at(TK.blk(.02, .55, 1.1, .2), [-s*(W/2 - .2), 2.45, z]), "#ffffff", 0); // the far wall catches the light
  const winMesh = new THREE.Mesh(lightAcc.geometry(false), winMats.lit); const winG = g.getObjectByName("interior"); winG.add(winMesh); winMesh.userData.glowPart = true;
  // bogies: side frames, wheels on axles, axle boxes with springs, bolster, brake units
  const U = [];
  for (const zb of [zA + 2.6, zB - 2.6]){
    U.push([TK.at(TK.blk(2.1, .2, .5, .2), [0, .62, zb]), "#2e2c2b", "m"]);
    for (const s of [-1, 1]){ U.push([TK.at(TK.blk(.14, .3, 2.5, .2, { bend: 0 }), [s*.92, .5, zb]), "#2a2827", "m"]);
      for (const dz of [-.9, .9]){ U.push([TK.at(TK.blk(.22, .26, .3, .25), [s*.92, .43, zb + dz]), "#3a3735", "m"]);
        U.push([TK.tube([...Array(16)].map((_, k) => [s*.92 + Math.cos(k*.9)*.07, .58 + k*.01, zb + dz + Math.sin(k*.9)*.07]), () => [.014, .014], 6, { seg: 60 }), "#5c4a3a", "m"]); } }
    for (const dz of [-.9, .9]){ U.push([TK.at(new THREE.CylinderGeometry(.06, .06, 1.75, 12), [0, .43, zb + dz], [0, 0, PI/2]), "#4a4644", "m"]);
      for (const s of [-1, 1]) U.push([TK.at(new THREE.LatheGeometry([[0, -.06], [.36, -.06], [.43, -.04], [.43, .02], [.46, .04], [.46, .06], [.1, .06], [0, .06]].map(q => new THREE.Vector2(q[0], q[1])), 28), [s*.72, .43, zb + dz], [0, 0, PI/2]), "#6a6560", "m"]); }
    U.push([TK.at(TK.blk(.3, .2, .25, .3), [.55, .72, zb + .2]), "#2a2827", "m"]); }
  for (let i = 0; i < 5; i++){ const z = TK.lerp(zA + 4.6, zB - 4.6, i/4); U.push([TK.at(TK.blk(1.9, .45 + (i % 2)*.12, 1.4 + (i % 3)*.3, .15), [(i % 2 ? .1 : -.1), .44, z]), i % 2 ? "#2a2b2d" : "#3a3b3e", "m"]);
    for (let k = 0; k < 6; k++) U.push([TK.at(TK.blk(1.92, .02, .04, .3), [(i % 2 ? .1 : -.1), .5, z - .5 + k*.2]), "#1c1c1e", "m"]); }
  U.push([TK.at(TK.blk(.35, .3, .6, .3), [0, .9, zA - .1]), "#2a2828", "m"], [TK.at(TK.blk(.35, .3, .6, .3), [0, .9, zB + .2]), "#2a2828", "m"]);
  TK.part(g, "bogies", U, { ex: [0, -1.5, 0] });
  // scissor pantograph: frame on insulators, two arms, a pan head with carbon strips
  const zp = cab ? 1.5 : 3, P = [];
  for (const s of [-1, 1]) for (const z of [-.5, .5]) P.push([TK.at(new THREE.CylinderGeometry(.06, .08, .22, 10), [s*.55, yR + .43, zp + z]), "#c9b9a6", "s", "enamel"]);
  P.push([TK.at(TK.blk(1.3, .06, 1.1, .3), [0, yR + .56, zp]), "#3a3838", "m"]);
  for (const s of [-1, 1]){ P.push([TK.at(TK.blk(.05, .95, .05, .4), [s*.35, yR + .98, zp - .22], [.55, 0, 0]), "#2f2f31", "m"], [TK.at(TK.blk(.05, .95, .05, .4), [s*.35, yR + 1.62, zp - .22], [-.55, 0, 0]), "#2f2f31", "m"]); }
  P.push([TK.at(TK.blk(1.7, .05, .12, .3), [0, yR + 2.05, zp - .2]), "#2f2f31", "m"], [TK.at(TK.blk(1.3, .03, .05, .3), [0, yR + 2.09, zp - .24]), "#141414", "", "rubber"], [TK.at(TK.blk(1.3, .03, .05, .3), [0, yR + 2.09, zp - .16]), "#141414", "", "rubber"]);
  TK.part(g, "pantograph", P, { ex: [0, 1.5, 0] });
  if (cab){ TK.part(g, "cab lights", [-1, 1].map(s => [TK.at(TK.blk(.3, .11, .05, .3), [s*.98, 1.35, zB + 1.73]), "#fff4dc", "e#fff4dc:2.2"]), { ex: [0, 0, 1] });
    const sign = TK.decal(TK.label("LAST TRAIN", { w: 512, h: 96, size: 62, col: "#ffcc6a", bg: "#120c06", font: TK.MONO, spacing: 4 }), 1.5, .28, { glow: true, transparent: false }); sign.position.set(0, 3.12, zB + 1.62); sign.rotation.x = -.1; g.add(sign); g.userData.sign = sign; }
  const S = { state: "normal" };
  return { group: g, states: ["normal", "rift"], stateLabels: { normal: "Lit windows", rift: "Inside the rift (violet)" }, setState(s){ S.state = s; winMesh.material = s === "rift" ? winMats.rift : winMats.lit; },
    update(t){ winMats.lit.color.copy(TK.lin("#ffe9c4")).multiplyScalar(1.2 + (sn(t*13) > .96 ? -.4 : 0)); winMats.rift.color.copy(TK.lin("#b05aff")).multiplyScalar(1.8 + sn(t*2)*.4); } };
};
/* ---- rift carriage module set (sheet 12): 4 x 3 x 2.6 m, inverted seats, broken violet windows, gangway door, light rig, hazard paint, upward rain ---- */
VEH.riftModule = (o = {}) => { const g = new THREE.Group(), L = 4, W = 3, H = 2.6, p = [];
  p.push([TK.at(TK.blk(W, .1, L, .1), [0, .05, 0]), (q) => (Math.sin(q.x*12)*Math.sin(q.z*12) > 0 ? "#3b3a40" : "#34333a")]);
  p.push([TK.at(TK.blk(W, .12, L, .1), [0, H, 0]), "#5a5866"]);
  for (const s of [-1, 1]){ p.push([TK.at(TK.blk(.1, .75, L, .1), [s*W/2, .45, 0]), "#9fa4ab"], [TK.at(TK.blk(.1, .5, L, .1), [s*W/2, 2.35, 0]), "#9fa4ab"]); for (const z of [-1.95, -.2, 1.55]) p.push([TK.at(TK.blk(.1, 1.3, .25, .1), [s*W/2, 1.45, z]), "#8d9298"]); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.push([TK.at(TK.blk(.5, .12, .5, .2), [s*1.15, H - .16, -1.6 + i*.62]), "#3c4f7a"], [TK.at(TK.blk(.5, .45, .1, .2), [s*1.15, H - .4, -1.85 + i*.62]), "#3c4f7a"]); // seats on the ceiling, upside down
  for (const s of [-1, 1]) p.push([TK.at(TK.blk(.06, .06, L, .4), [s*.9, H - .7, 0]), "#c9ccd2", "m"]);
  for (let i = 0; i < 4; i++) p.push([TK.at(TK.blk(.04, .5, .04, .4), [-.9 + (i % 2)*1.8, H - .45, -1.2 + i*.8]), "#c9ccd2", "m"]);
  p.push([TK.at(TK.blk(1.2, 2.1, .12, .1), [0, 1.1, -L/2]), "#8d9298"], [TK.at(TK.blk(.7, .9, .04, .1), [0, 1.5, -L/2 + .07]), "#2b1d3a", "s"]); // gangway door
  for (let i = 0; i < 10; i++) p.push([TK.at(TK.blk(.3, .1, .02, .1), [-1.35 + i*.3, .25, -L/2 + .08], [0, 0, .7]), i % 2 ? "#e8c23a" : "#1d1d1f"]); // hazard paint
  g.add(TK.model(p));
  const wins = []; for (const s of [-1, 1]) for (const z of [-1.07, .67]){ const w = new THREE.Mesh(TK.at(TK.blk(.04, 1.1, 1.4, .1), [s*W/2, 1.45, z]), TK.glowMat("#b05aff", 1.8).clone()); g.add(w); wins.push(w);
    for (let k = 0; k < 5; k++) g.add(TK.model([[TK.at(TK.blk(.02, .3 + (k % 2)*.2, .03, .1), [s*(W/2 - .03), 1.25 + sn(k*2)*.3, z + cs(k*3)*.5], [k, 0, .5 + k]), "#e0c8ff", "g"]])); }
  const rig = TK.model([[TK.at(TK.blk(.12, .06, L*.9, .3), [0, H - .08, 0]), "#2a2a2e", "s"], [TK.at(TK.blk(.08, .02, L*.86, .3), [0, H - .12, 0]), "#e9e2ff", "e#e9e2ff:1.6"]]); g.add(rig);
  const rain = new THREE.Group(); g.add(rain); const drops = []; for (let i = 0; i < 80; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FX.dropTex(), color: TK.lin("#d9c4ff"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.material.toneMapped = false; s.scale.set(.03, .35, 1); s.userData.halo = true; rain.add(s); drops.push(s); }
  TK.halo(g, [0, 1.4, 0], "#b05aff", 5, .14);
  return { group: g, update(t){ drops.forEach((d, i) => { const ph = (t*.6 + i*.137) % 1; d.position.set(sn(i*12.9)*1.3, .1 + ph*2.4, cs(i*7.3)*1.8); d.material.opacity = sn(ph*PI)*.8; }); wins.forEach((w, i) => w.material.color.copy(TK.lin("#b05aff")).multiplyScalar(1.6 + sn(t*3 + i)*.4)); } };
};

/* ---- real-car detail for the hatch (AR0): tyres with tread and sidewall, steel wheels, brakes, glass surrounds, wipers, aerial, exhaust,
   grille, mirrors, fuel flap, front plate, seams. Called from VEH.hatch with its part() so the pieces explode and crush with the body. ---- */
VEH.wheelParts = (sx) => {
  const R = .3, Wd = .19, prof = [];
  // tyre cross-section (radius, x): bead, sidewall bulge, rounded shoulder, flat tread
  const sec = [[.19, -.085], [.215, -.095], [.25, -.1], [.28, -.097], [.293, -.088], [.3, -.07], [.3, .07], [.293, .088], [.28, .097], [.25, .1], [.215, .095], [.19, .085]];
  for (const q of sec) prof.push(new THREE.Vector2(q[0], q[1]));
  const tyre = new THREE.LatheGeometry(prof, 56); tyre.rotateZ(PI/2); // lathe around y -> around x
  const tread = (p, n) => { const r = Math.hypot(p.y, p.z), a = Math.atan2(p.y, p.z);
    if (r > .292){ const g1 = Math.abs(p.x) < .012 || Math.abs(Math.abs(p.x) - .045) < .007; const blk = Math.sin(a*36 + (p.x > 0 ? 0 : 1.5)) > .55; return g1 || blk ? "#121111" : "#1f1d1c"; }
    if (r > .24 && Math.abs(p.x) > .09) return Math.sin(a*3) > .97 && r < .27 ? "#3a3734" : "#242221"; // sidewall, a moulded mark
    return "#1c1b1a"; };
  const parts = [[tyre, tread, undefined, "rubber"]];
  // steel wheel: dished disc, rim lip, eight cooling slots, hub cap, five lug nuts
  const disc = new THREE.LatheGeometry([[0, .07], [.06, .07], [.1, .05], [.15, .05], [.185, .07], [.19, .09], [.19, .095]].map(q => new THREE.Vector2(q[0], q[1])), 40); disc.rotateZ(-PI/2*sx);
  const lip = new THREE.TorusGeometry(.19, .008, 6, 40); lip.rotateY(PI/2); lip.translate(sx*.09, 0, 0);
  parts.push([disc, (p) => { const a = Math.atan2(p.y, p.z), r = Math.hypot(p.y, p.z); return r > .11 && r < .15 && Math.cos(a*8) > .6 ? "#1a1918" : "#8f8a82"; }, "m"], [lip, "#a39e95", "m"]);
  parts.push([TK.at(new THREE.CylinderGeometry(.055, .06, .03, 20), [sx*.085, 0, 0], [0, 0, PI/2]), "#b8b3aa", "m"]);
  for (let i = 0; i < 5; i++){ const a = i/5*PI*2; parts.push([TK.at(new THREE.CylinderGeometry(.011, .011, .02, 6), [sx*.078, sn(a)*.075, cs(a)*.075], [0, 0, PI/2]), "#6f6a62", "m"]); }
  // brake disc and caliper behind the wheel
  parts.push([TK.at(new THREE.CylinderGeometry(.15, .15, .018, 32), [-sx*.03, 0, 0], [0, 0, PI/2]), "#6c6660", "m"], [TK.at(TK.blk(.05, .09, .07, .3), [-sx*.03, .1, -.08], [.6, 0, 0]), "#3b3632", "m"]);
  return parts;
};
