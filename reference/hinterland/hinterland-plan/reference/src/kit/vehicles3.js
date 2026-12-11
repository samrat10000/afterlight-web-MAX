/* ============================================================
   VEHICLES 3 — the garage: 12 new vehicles, realistic proportions, cozy finish
   (port each to src/game/vehicle/<name>/<Name>Model.ts; sheets in docs/plan/VEHICLES.md)
   Forward = -Z, origin = ground under the axle midpoint, metres. Visual only.
   Realism comes from: real dimensions, side-profile bodies with real wheel arches, see-through
   glass with an interior behind it, panel seams, plates, wipers, mirrors, lamps with bezels.
   Coziness comes from: 4-8 cm rounded edges everywhere (creased normals, no facets), soft paints,
   and lived-in props (a thermos, curtains, a kite on the roof).
   Every builder sets g.userData:
     wheels: [{ pivot, spin, r, steer }]  spin -= speed*dt/r; pivot.rotation.y = steer*0.45 if steer
     lean:   0..1  two-wheelers bank into turns (roll = -steer*lean*min(1, speed/8)*0.35)
     anim(dt, t, v)  optional idle life: exhaust puffs, swinging lanterns, bobbing on water
     feel:   { max, accel, steerRate, wb, tr }  starting tuning row (copy into tuning.ts)
============================================================ */

/* ---------- body helpers ---------- */
// smooth where surfaces flow, crisp where they fold: per-face normals averaged only within `deg`
function creased(geo, deg = 50){
  geo = geo.index ? geo.toNonIndexed() : geo;
  const p = geo.attributes.position, n = p.count, cos = Math.cos(deg*Math.PI/180), fn = [], map = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), key = (i) => Math.round(p.getX(i)*1e3) + "," + Math.round(p.getY(i)*1e3) + "," + Math.round(p.getZ(i)*1e3);
  for (let f = 0; f < n/3; f++){
    a.fromBufferAttribute(p, f*3); b.fromBufferAttribute(p, f*3 + 1); c.fromBufferAttribute(p, f*3 + 2);
    fn.push(new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize());
    for (let k = 0; k < 3; k++){ const kk = key(f*3 + k); if (!map.has(kk)) map.set(kk, []); map.get(kk).push(f); }
  }
  const nor = new Float32Array(n*3), s = new THREE.Vector3();
  for (let i = 0; i < n; i++){ const f = (i/3) | 0; s.set(0, 0, 0); for (const g of map.get(key(i))) if (fn[g].dot(fn[f]) > cos) s.add(fn[g]); s.normalize(); nor[i*3] = s.x; nor[i*3 + 1] = s.y; nor[i*3 + 2] = s.z; }
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return geo;
}
// a side-view outline [[z, y], ...] extruded across the width with a rounded bevel
function sideBody(pts, width, bevel = .06){
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const d = Math.max(.005, width - bevel*2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel*.8, bevelOffset: -bevel*.8, bevelSegments: 4, curveSegments: 6 });
  g.rotateY(-Math.PI/2); g.translate(d/2, 0, 0);
  return creased(g, 46);
}
// wheel arch points, rear -> front, for a bottom edge at height y
const arch = (zc, r, y, n = 10) => { const o = []; for (let i = 0; i <= n; i++){ const a = i/n*Math.PI; o.push([zc + Math.cos(a)*r, y + Math.sin(a)*r]); } return o; };
const fender = (z, r, y, t = .07) => arch(z, r + t, y, 14).concat(arch(z, r, y, 14).reverse());
// polyline strip (thickened inward/outward) as a polygon for sideBody
function strip(line, t){
  const L = [], R = [];
  for (let i = 0; i < line.length; i++){
    const p = line[i], q = line[Math.min(i + 1, line.length - 1)], o = line[Math.max(i - 1, 0)];
    let dz = q[0] - o[0], dy = q[1] - o[1]; const l = Math.hypot(dz, dy) || 1; dz /= l; dy /= l;
    L.push([p[0], p[1]]); R.push([p[0] - dy*t, p[1] + dz*t]);
  }
  return L.concat(R.reverse());
}

/* ---------- shared materials ---------- */
const V3M = {
  glass: new THREE.MeshStandardMaterial({ color: C("#22343A"), roughness: .06, metalness: .5, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false }),
  chrome: softSolid("#C9CCCB", { rough: .22, metal: .85 }),
  rubber: softSolid("#2A2928", { rough: .9 }),
  trim: softSolid("#3A3B3B", { rough: .7 }),
  seat: softSolid("#6E5B4B", { rough: .95 }),
  dash: softSolid("#3F3A36", { rough: .9 }),
  wood: softSolid("#9A6B45", { rough: .7 }),
};
const paint = (hex, o = {}) => softSolid(hex, Object.assign({ rough: .38 }, o));

// greenhouse: see-through glass volume + roof + pillars. G = [bottomFront, ...topLine..., bottomBack]
function cabin(g, G, wg, roofHex, o = {}){
  add(g, sideBody(G, wg - .04, .03), V3M.glass);
  const top = G.slice(1, -1), roofT = o.roofT ?? .07, pw = o.pillarW ?? .07;
  add(g, sideBody(strip(top, roofT), wg + .02, .035), paint(roofHex));
  const pillar = (a, b, w) => { const poly = strip([a, b], -w); for (const s of [-1, 1]){ const m = add(g, sideBody(poly, .07, .02), paint(o.pillarHex || roofHex)); m.position.x = s*(wg/2 - .02); } };
  pillar(G[0], G[1], pw); pillar(G[G.length - 2], G[G.length - 1], pw*1.4);
  for (const z of o.b || []){ // B pillars: vertical-ish strips at z
    const yb = lerpLine([G[0], G[G.length - 1]], z), yt = lerpLine(top, z);
    for (const s of [-1, 1]){ const m = add(g, rbox(.07, yt - yb + .02, pw*1.2, .025, 2), paint(o.pillarHex || roofHex)); m.position.set(s*(wg/2 - .02), (yb + yt)/2, z); }
  }
}
function lerpLine(line, z){ for (let i = 0; i < line.length - 1; i++){ const [z0, y0] = line[i], [z1, y1] = line[i + 1]; if ((z - z0)*(z - z1) <= 0) return y0 + (y1 - y0)*((z - z0)/((z1 - z0) || 1)); } return line[0][1]; }

// an interior that reads through the glass: seats, dash, steering wheel
function interior(g, o){
  const { w, seats = [], dashZ, dashY, wheelX = -.36, wheelY, floorY = .5 } = o;
  for (const [z, n = 2, sw = .46] of seats) for (let i = 0; i < n; i++){
    const x = n === 1 ? (o.soloX ?? wheelX) : (i - (n - 1)/2)*(w*.9/n) ;
    add(g, rbox(sw, .14, .48, .06, 2), V3M.seat, [x, floorY + .3, z]);
    add(g, rbox(sw, .58, .12, .05, 2), V3M.seat, [x, floorY + .62, z + .22], [-.18, 0, 0]);
  }
  if (dashZ !== undefined){
    add(g, rbox(w*.92, .2, .38, .08, 2), V3M.dash, [0, dashY, dashZ]);
    const sw = add(g, new THREE.TorusGeometry(.17, .022, 8, 28), V3M.dash, [wheelX, wheelY ?? dashY + .14, dashZ + .3], [-.95, 0, 0]);
    sw.castShadow = false;
  }
}
// lamps
function headlamp(g, x, y, z, r = .1, hex = "#FFE7B4"){ add(g, new THREE.CircleGeometry(r, 24), glow(hex, 1.1), [x, y, z - .012], [0, Math.PI, 0]); add(g, new THREE.TorusGeometry(r*1.04, r*.16, 8, 26), V3M.chrome, [x, y, z]); }
function rectLamp(g, x, y, z, w, h, hex, base, back = false){ add(g, rbox(w, h, .04, Math.min(w, h)*.3, 2), glow(hex, base), [x, y, z + (back ? .01 : -.01)]); }
// number plates (canvas texture; kei cars are yellow in Japan, regular cars white)
const _plates = new Map();
function plate(g, text, x, y, z, back, kind = "white"){
  const k = text + kind;
  if (!_plates.has(k)){
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const c = cv.getContext("2d");
    c.fillStyle = kind === "kei" ? "#F2D24B" : "#F3F1EA"; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = kind === "kei" ? "#2E2A1E" : "#2F5A3D"; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116);
    c.fillStyle = c.strokeStyle; c.font = "bold 64px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 128, 70);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; _plates.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: .5 }));
  }
  add(g, new THREE.PlaneGeometry(.34, .17), _plates.get(k), [x, y, z], [0, back ? 0 : Math.PI, 0]);
}
// seams: thin dark lines laid on the panels (doors, hood) — the cheapest realism there is
function seam(g, x, y, z, h, d, rot = 0){ add(g, rbox(.012, h, d, .004, 1), V3M.trim, [x, y, z], [rot, 0, 0]).castShadow = false; }
function mirror(g, x, y, z, s = 1){ add(g, rbox(.05*s, .14*s, .2*s, .03*s, 2), V3M.trim, [x, y, z]); add(g, rbox(.12*s, .1*s, .16*s, .04*s, 2), V3M.trim, [x + Math.sign(x)*.06*s, y + .06*s, z]); }
function wiper(g, x, y, z, len, tilt){ add(g, pill(.008, len, 4), V3M.trim, [x, y, z], [0, 0, Math.PI/2 + .25]).rotation.x = tilt; }

// spoked wheel for bikes: tyre + rim tori, 18 spokes, hub
function buildSpokeWheel(r, w = .05){
  const g = new THREE.Group(), t = Math.max(.022, w*.45);
  add(g, new THREE.TorusGeometry(r - t, t, 10, 40), V3M.rubber, null, [0, Math.PI/2, 0]);
  add(g, new THREE.TorusGeometry(r - t*2.2, t*.35, 6, 40), V3M.chrome, null, [0, Math.PI/2, 0]);
  add(g, rcyl(.035, .035, w*1.6, .01, 12), V3M.chrome, null, [0, 0, Math.PI/2]);
  for (let i = 0; i < 18; i++){ const a = i/18*Math.PI*2, m = add(g, new THREE.CylinderGeometry(.004, .004, r - t*2.2, 3), V3M.chrome, [(i % 2 ? 1 : -1)*w*.25, Math.cos(a)*(r - t*2.2)/2, Math.sin(a)*(r - t*2.2)/2], [a, 0, 0]); m.castShadow = false; }
  return g;
}
// wheel rig: each wheel sits in a steer pivot and a spin group
function wheels(g, list, r, w, rim = "#D8D2C4"){
  g.userData.wheels = g.userData.wheels || [];
  for (const [x, z, steer, rr = r, ww = w] of list){
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.position.set(x, rr, z); pivot.add(spin);
    const spoke = rim === "spoke", wh = spoke ? buildSpokeWheel(rr, ww) : buildSoftWheel(rr, ww, rim); spin.add(wh);
    // a few lug nuts so the spin reads
    if (!spoke) for (let i = 0; i < 5; i++){ const a = i/5*Math.PI*2; add(spin, rcyl(.022, .022, .03, .008, 8), V3M.chrome, [Math.sign(x || 1)*ww*.5, Math.cos(a)*rr*.17, Math.sin(a)*rr*.17], [0, 0, Math.PI/2]); }
    g.add(pivot); g.userData.wheels.push({ pivot, spin, r: rr, steer: !!steer });
  }
}
function puffs(g, x, y, z, n = 6){ // little exhaust/steam puffs for anim()
  const list = []; for (let i = 0; i < n; i++){ const m = add(g, blob(.07, 1, .1, 2, i + 3), new THREE.MeshStandardMaterial({ color: C("#E8E4DC"), transparent: true, opacity: .5, roughness: 1, depthWrite: false }), [x, y, z]); m.castShadow = false; list.push(m); }
  return (t) => list.forEach((m, i) => { const k = (t*.6 + i/n) % 1; m.position.set(x + Math.sin(i*7 + t)*.05*k, y + k*.9, z + k*.35); m.scale.setScalar(.6 + k*2.2); m.material.opacity = .45*(1 - k); });
}

/* ============ V3 MAME — kei van (Suzuki Every / Honda Acty class). 3.40 × 1.47 × 1.89 m, wb 2.43.
   Sliding doors, roof rack with a crate and a folded kite, curtains in the back. Paint "Rain blue" #9DBCC6, roof cream. ============ */
function buildMame(col = "#9DBCC6", roof = "#EFE9DC"){
  const g = new THREE.Group(), y0 = .26, wb = 1.215;
  const out = [[-1.66, y0 + .02], [-1.71, .55], [-1.7, .96], [-1.6, 1.06], [1.64, 1.06], [1.69, .96], [1.69, y0 + .04], [1.56, y0]].concat(arch(wb, .36, y0), arch(-wb, .36, y0), [[-1.5, y0]]);
  add(g, sideBody(out, 1.47, .07), paint(col));
  cabin(g, [[-1.6, 1.02], [-1.22, 1.78], [-1.08, 1.86], [1.56, 1.87], [1.64, 1.02]], 1.4, roof, { b: [-.42, .5, 1.12] });
  interior(g, { w: 1.3, seats: [[-.75, 2], [.35, 2]], dashZ: -1.25, dashY: 1.0, floorY: .45 });
  for (const s of [-1, 1]) add(g, new THREE.PlaneGeometry(.9, .42), softSolid("#E8C9A0", { extra: { side: THREE.DoubleSide } }), [s*.68, 1.42, 1.0], [0, s*Math.PI/2, 0]); // curtains
  // bumpers, grille, lamps, plates
  add(g, rbox(1.52, .2, .18, .07, 3), V3M.trim, [0, .38, -1.7]); add(g, rbox(1.52, .2, .16, .07, 3), V3M.trim, [0, .38, 1.68]);
  add(g, rbox(.8, .16, .05, .05, 2), V3M.trim, [0, .74, -1.74]);
  for (const s of [-1, 1]){ rectLamp(g, s*.56, .76, -1.73, .26, .17, "#FFE7B4", 1.1); rectLamp(g, s*.66, .62, -1.73, .08, .06, "#F4A24A", .5); rectLamp(g, s*.66, .78, 1.72, .12, .3, "#D9473B", .45, true); mirror(g, s*.78, 1.22, -1.4); }
  plate(g, "88-12", 0, .55, -1.81, false, "kei"); plate(g, "88-12", 0, .66, 1.73, true, "kei");
  for (const s of [-1, 1]){ seam(g, s*.745, .7, -.42, .62, .012); seam(g, s*.745, .7, .52, .62, .012); add(g, rbox(.03, .03, .16, .01, 1), V3M.chrome, [s*.75, .9, .4]); }
  wiper(g, -.25, 1.06, -1.6, .5, .5); wiper(g, .3, 1.06, -1.6, .5, .5);
  // roof rack + cargo
  for (const z of [-.6, .4, 1.3]) add(g, rbox(1.36, .04, .04, .015, 1), V3M.trim, [0, 1.97, z]);
  for (const s of [-1, 1]) add(g, rbox(.04, .04, 2.1, .015, 1), V3M.trim, [s*.64, 2.0, .35]);
  add(g, rbox(.5, .32, .4, .05, 2), paint("#B98A5E", { rough: .8 }), [-.3, 2.18, .2]);
  add(g, rbox(.7, .06, .5, .03, 2), paint("#D96C5B", { rough: .8 }), [.25, 2.06, .9], [0, .3, 0]); // folded kite
  wheels(g, [[-.6, -wb, 1], [.6, -wb, 1], [-.6, wb], [.6, wb]], .28, .17, "#CFCBC0");
  g.userData.feel = { max: 15, accel: 8, steerRate: 1.9, wb: 2.43, tr: 1.3 };
  return g;
}

/* ============ V4 PEBBLE — round little city car (Subaru 360 / Fiat 500 class). 3.00 × 1.32 × 1.33 m, wb 1.84.
   Canvas sunroof, chrome bumpers, big round eyes. Paint "Butter" #E7C873, roof cream. ============ */
function buildPebble(col = "#E7C873", roof = "#F2ECDD"){
  const g = new THREE.Group(), y0 = .2, wb = .92, out = [];
  // a smooth egg: sample the outline
  for (let i = 0; i <= 24; i++){ const a = Math.PI*(1 - i/24); out.push([Math.cos(a)*1.5, y0 + .1 + Math.max(0, Math.sin(a))*.62*(1 - .25*Math.cos(a))]); }
  const outline = out.concat([[1.48, y0 + .06]], arch(wb, .32, y0), arch(-wb, .32, y0), [[-1.48, y0 + .06]]);
  add(g, sideBody(outline, 1.32, .14), paint(col));
  cabin(g, [[-.78, .84], [-.42, 1.24], [-.1, 1.32], [.45, 1.31], [.78, 1.18], [1.02, .84]], 1.18, roof, { pillarW: .06 });
  add(g, rbox(.62, .03, .7, .015, 2), paint("#5C5650", { rough: .9 }), [0, 1.355, .12]); // canvas roof
  interior(g, { w: 1.1, seats: [[-.05, 2, .42], [.62, 2, .4]], dashZ: -.62, dashY: .82, floorY: .32 });
  for (const s of [-1, 1]){ headlamp(g, s*.48, .7, -1.38, .12); rectLamp(g, s*.52, .64, 1.46, .1, .1, "#D9473B", .45, true); mirror(g, s*.66, .98, -.55, .8); }
  add(g, rbox(1.4, .07, .12, .03, 2), V3M.chrome, [0, .38, -1.52]); add(g, rbox(1.4, .07, .12, .03, 2), V3M.chrome, [0, .38, 1.52]);
  plate(g, "36-03", 0, .5, -1.56, false, "kei"); plate(g, "36-03", 0, .52, 1.56, true, "kei");
  for (const s of [-1, 1]){ seam(g, s*.67, .62, -.6, .5, .012); seam(g, s*.67, .62, .5, .5, .012); add(g, rbox(.03, .03, .14, .01, 1), V3M.chrome, [s*.67, .78, .38]); }
  wiper(g, -.2, .88, -.84, .38, .7);
  add(g, rcyl(.13, .14, .04, .015, 16), V3M.chrome, [0, .72, -1.45], [Math.PI/2, 0, 0]); // badge
  wheels(g, [[-.56, -wb, 1], [.56, -wb, 1], [-.56, wb], [.56, wb]], .26, .15, "#EDE7D8");
  g.userData.feel = { max: 17, accel: 9, steerRate: 2.1, wb: 1.84, tr: 1.12 };
  return g;
}

/* ============ V5 CUB — postal step-through scooter (Honda Super Cub class). 1.86 × 0.70 × 1.04 m, wb 1.2.
   Leg shield, front basket, red mail box on the rack. Leans into turns. Paint "Post red" #C85A4A + cream. ============ */
function buildCub(col = "#C85A4A", shield = "#EFE9DC"){
  const g = new THREE.Group(), r = .3, fz = -.6, bz = .6;
  const frame = tube(new THREE.CatmullRomCurve3([new THREE.Vector3(0, .82, -.5), new THREE.Vector3(0, .5, -.25), new THREE.Vector3(0, .38, .05), new THREE.Vector3(0, .55, .4)]), .045, 24, 8);
  add(g, frame, paint(col));
  add(g, sideBody([[-.6, .3], [-.58, .9], [-.46, .96], [-.38, .45], [-.3, .3]], .46, .06), paint(shield)); // leg shield
  add(g, sideBody([[.0, .45], [.05, .7], [.45, .78], [.72, .66], [.72, .45]], .32, .08), paint(col));   // rear body
  add(g, rbox(.28, .1, .52, .05, 3), V3M.seat, [0, .8, .3]);
  // fork, bars, headlamp
  add(g, pill(.025, .55, 6), V3M.chrome, [0, .62, fz + .08], [-.35, 0, 0]);
  add(g, pill(.02, .64, 6), V3M.chrome, [0, 1.0, -.45], [0, 0, Math.PI/2]);
  for (const s of [-1, 1]) add(g, pill(.026, .08, 6), V3M.rubber, [s*.34, 1.0, -.45], [0, 0, Math.PI/2]);
  add(g, rbox(.22, .16, .16, .06, 2), paint(col), [0, .98, -.52]); headlamp(g, 0, .98, -.6, .065);
  add(g, rbox(.34, .2, .26, .03, 2), paint("#8A7A64", { rough: .9 }), [0, .82, -.76]); // basket
  add(g, rbox(.4, .3, .36, .05, 2), paint("#B84536"), [0, .98, .62]); add(g, rbox(.3, .05, .02, .01, 1), V3M.trim, [0, 1.02, .81]); // mail box + slot
  rectLamp(g, 0, .72, .8, .1, .06, "#D9473B", .45, true); plate(g, "50cc", 0, .58, .74, true, "white");
  for (const z of [fz, bz]) add(g, sideBody(fender(z, .34, .3, .05), .12, .02), paint(col)); // fenders
  wheels(g, [[0, fz, 1], [0, bz]], r, .09, "spoke");
  g.userData.lean = 1; g.userData.feel = { max: 13, accel: 7, steerRate: 2.4, wb: 1.2, tr: .3 };
  return g;
}

/* ============ V6 RIDGE — classic short 4x4 (Land Cruiser FJ40 class). 3.84 × 1.67 × 1.95 m, wb 2.29.
   Hard top, spare wheel on the back, snorkel, roof rack with a jerry can, light bar. Paint "Moss" #6E8466, roof cream. ============ */
function buildRidge(col = "#6E8466", roof = "#ECE5D4"){
  const g = new THREE.Group(), y0 = .42, wb = 1.145;
  const out = [[-1.86, y0 + .05], [-1.9, .95], [-1.86, 1.16], [-.82, 1.2], [-.7, 1.26], [1.86, 1.26], [1.9, 1.16], [1.9, y0 + .1], [1.7, y0]].concat(arch(wb, .5, y0), arch(-wb, .5, y0), [[-1.66, y0]]);
  add(g, sideBody(out, 1.62, .06), paint(col));
  for (const s of [-1, 1]) for (const z of [-wb, wb]) add(g, sideBody(fender(z, .5, y0, .1), .22, .04), paint(col), [s*.76, 0, 0]); // flared arches
  cabin(g, [[-.66, 1.22], [-.6, 1.84], [-.5, 1.92], [1.8, 1.93], [1.86, 1.22]], 1.56, roof, { b: [.1, 1.0] });
  interior(g, { w: 1.4, seats: [[-.1, 2], [.95, 2]], dashZ: -.45, dashY: 1.22, floorY: .62 });
  add(g, rbox(1.2, .5, .06, .05, 2), V3M.trim, [0, .86, -1.92]); for (let i = 0; i < 5; i++) add(g, rbox(.03, .38, .04, .012, 1), V3M.chrome, [-.4 + i*.2, .86, -1.95]);
  for (const s of [-1, 1]){ headlamp(g, s*.66, .98, -1.92, .1); rectLamp(g, s*.74, .72, 1.93, .12, .18, "#D9473B", .45, true); mirror(g, s*.86, 1.42, -.6); }
  add(g, rbox(1.74, .18, .2, .05, 2), V3M.chrome, [0, .55, -2.0]); add(g, rbox(1.74, .18, .2, .05, 2), V3M.trim, [0, .55, 1.98]);
  plate(g, "40-77", 0, .66, -2.11, false); plate(g, "40-77", 0, .8, 1.94, true);
  for (const s of [-1, 1]){ seam(g, s*.815, .95, -.6, .62, .012); seam(g, s*.815, .95, .55, .62, .012); add(g, rbox(.03, .03, .14, .01, 1), V3M.chrome, [s*.82, 1.12, .4]); }
  wiper(g, -.3, 1.25, -.66, .5, .1); wiper(g, .35, 1.25, -.66, .5, .1);
  // snorkel, rack, jerry can, light bar, spare
  add(g, pill(.05, 1.0, 10), V3M.trim, [.84, 1.5, -.7]); add(g, rbox(.12, .1, .18, .04, 2), V3M.trim, [.84, 2.05, -.76]);
  for (const z of [-.3, .6, 1.5]) add(g, rbox(1.5, .04, .04, .015, 1), V3M.trim, [0, 2.04, z]);
  for (const s of [-1, 1]) add(g, rbox(.04, .08, 2.0, .015, 1), V3M.trim, [s*.74, 2.06, .6]);
  add(g, rbox(.18, .42, .32, .04, 2), paint("#B8473C", { rough: .6 }), [-.4, 2.27, 1.2]);
  add(g, rbox(1.1, .1, .1, .04, 2), V3M.trim, [0, 2.06, -.42]); for (let i = 0; i < 4; i++) headlamp(g, -.39 + i*.26, 2.06, -.48, .045);
  const sp = buildSoftWheel(.42, .26, "#CFCBC0"); sp.rotation.y = Math.PI/2; sp.position.set(0, 1.0, 2.08); g.add(sp);
  wheels(g, [[-.7, -wb, 1], [.7, -wb, 1], [-.7, wb], [.7, wb]], .4, .27, "#CFCBC0");
  g.userData.feel = { max: 16, accel: 8.5, steerRate: 1.6, wb: 2.29, tr: 1.42 };
  return g;
}

/* ============ V7 NEST — split-screen camper bus (VW T2 class). 4.50 × 1.72 × 2.05 m (pop top up 2.65), wb 2.40.
   Two-tone, split windscreen, pop-top tent, curtains, spare wheel on the nose, side awning. Paint "Clay" #CF8B67 + cream. ============ */
function buildNest(col = "#CF8B67", cream = "#F1EBDD", popped = true){
  const g = new THREE.Group(), y0 = .3, wb = 1.2;
  const low = [[-2.2, y0 + .05], [-2.27, .6], [-2.28, 1.05], [2.22, 1.05], [2.26, .6], [2.24, y0 + .05], [2.0, y0]].concat(arch(wb, .4, y0), arch(-wb, .4, y0), [[-1.9, y0]]);
  add(g, sideBody(low, 1.72, .1), paint(col));
  // V-shaped cream nose panel (the bus face)
  add(g, sideBody([[-2.3, .78], [-2.31, 1.08], [-2.12, 1.08]], 1.5, .03), paint(cream));
  add(g, sideBody([[-2.26, 1.05], [-2.16, 1.2], [2.22, 1.2], [2.26, 1.05]], 1.7, .08), paint(cream)); // belt band
  cabin(g, [[-2.2, 1.18], [-2.1, 1.82], [-1.92, 1.98], [2.12, 1.98], [2.22, 1.18]], 1.64, cream, { b: [-1.25, -.1, 1.0] });
  add(g, rbox(.06, .66, .06, .02, 2), paint(cream), [0, 1.52, -2.16], [.12, 0, 0]); // split screen bar
  interior(g, { w: 1.5, seats: [[-1.45, 2], [.95, 3, .48]], dashZ: -1.85, dashY: 1.12, floorY: .5 });
  add(g, rbox(1.2, .06, .7, .02, 2), V3M.wood, [0, .95, .0]); // fold-out table
  const cur = softSolid("#E9C47D", { extra: { side: THREE.DoubleSide } });
  for (const s of [-1, 1]) for (const z of [-.6, .45, 1.5]) add(g, new THREE.PlaneGeometry(.5, .5), cur, [s*.76, 1.55, z], [0, s*Math.PI/2, 0]);
  // pop top: striped canvas walls + lifted roof
  if (popped){
    const can = new THREE.Group(); g.add(can);
    add(can, sideBody([[-1.4, 2.0], [-1.4, 2.12], [1.9, 2.62], [1.9, 2.0]], 1.5, .02), softSolid("#D8BE96", { rough: .95 }));
    add(can, rbox(1.66, .08, 3.5, .04, 2), paint(cream), [0, 2.42, .25], [-.15, 0, 0]);
  }
  for (const s of [-1, 1]){ headlamp(g, s*.6, .86, -2.29, .11); rectLamp(g, s*.66, .66, -2.3, .08, .05, "#F4A24A", .5); rectLamp(g, s*.7, .82, 2.27, .1, .2, "#D9473B", .45, true); mirror(g, s*.92, 1.32, -1.95, .9); }
  add(g, new THREE.CircleGeometry(.22, 28), paint(cream), [0, .95, -2.31], [0, Math.PI, 0]); // the round badge
  add(g, rbox(1.76, .14, .16, .06, 2), V3M.chrome, [0, .44, -2.34]); add(g, rbox(1.76, .14, .16, .06, 2), V3M.chrome, [0, .44, 2.32]);
  plate(g, "71-01", 0, .58, -2.42, false); plate(g, "71-01", 0, .62, 2.29, true);
  for (const s of [-1, 1]){ seam(g, s*.86, .78, -1.3, .5, .012); seam(g, s*.86, .78, -.15, .5, .012); seam(g, s*.86, .78, .95, .5, .012); }
  wiper(g, -.35, 1.2, -2.22, .44, .3); wiper(g, .35, 1.2, -2.22, .44, .3);
  // rolled awning on the curb side + a surfboard-ish wooden board on the roof rack
  add(g, pill(.08, 2.6, 10), softSolid("#D9A65B", { rough: .9 }), [.9, 1.95, .2], [Math.PI/2, 0, 0]);
  wheels(g, [[-.72, -wb, 1], [.72, -wb, 1], [-.72, wb], [.72, wb]], .34, .2, "#F1EBDD");
  g.userData.feel = { max: 14, accel: 6.5, steerRate: 1.5, wb: 2.4, tr: 1.44 };
  return g;
}

/* ============ V8 MAMACHARI — the town bicycle. 1.80 × 0.56 × 1.05 m, wb 1.1.
   Step-through frame, front basket, chain guard, kickstand, bell, dynamo lamp. Leans. Paint "Mint" #9CC3B0. ============ */
function buildMamachari(col = "#9CC3B0"){
  const g = new THREE.Group(), r = .33, fz = -.55, bz = .55, M = paint(col), V = (x, y, z) => new THREE.Vector3(x, y, z);
  add(g, tube(new THREE.CatmullRomCurve3([V(0, .92, -.42), V(0, .55, -.28), V(0, .36, .05), V(0, .38, .2)]), .025, 20, 8), M);
  add(g, tube(new THREE.CatmullRomCurve3([V(0, .38, .2), V(0, .62, .14), V(0, .82, .16)]), .022, 12, 8), M);
  for (const s of [-1, 1]){ add(g, tube(new THREE.LineCurve3(V(s*.05, .36, .18), V(s*.05, r, bz)), .012, 4, 6), M); add(g, tube(new THREE.LineCurve3(V(s*.05, .8, .2), V(s*.05, r, bz)), .012, 4, 6), M); add(g, tube(new THREE.LineCurve3(V(s*.045, .9, -.43), V(s*.045, r, fz)), .014, 4, 6), V3M.chrome); }
  add(g, rbox(.2, .07, .3, .035, 2), V3M.seat, [0, .86, .2]);
  add(g, tube(new THREE.CatmullRomCurve3([V(-.3, 1.0, -.32), V(-.12, 1.0, -.44), V(.12, 1.0, -.44), V(.3, 1.0, -.32)]), .014, 16, 6), V3M.chrome);
  for (const s of [-1, 1]) add(g, pill(.02, .08, 6), V3M.rubber, [s*.31, 1.0, -.31], [Math.PI/2, 0, 0]);
  add(g, rbox(.36, .22, .28, .02, 2), paint("#BFB7A8", { rough: .6 }), [0, .9, -.66]); // wire basket
  add(g, paintSmooth(blob(.08, 2, .1), () => C("#7E9A55")), softMat(), [-.05, 1.04, -.66]); add(g, rcyl(.05, .05, .2, .02, 12), paint("#E3DCCB"), [.08, 1.04, -.64], [.4, 0, .2]); // groceries: greens + a leek
  add(g, rbox(.04, .14, .48, .04, 2), M, [.07, .36, .36]); // chain guard
  add(g, rcyl(.04, .04, .03, .01, 12), V3M.chrome, [-.14, .99, -.38], [0, 0, Math.PI/2]); // bell
  headlamp(g, 0, .7, -.62, .04);
  add(g, rbox(.24, .04, .3, .02, 2), V3M.trim, [0, .78, .5]); // rear rack
  for (const z of [fz, bz]) add(g, sideBody(fender(z, .37, .33, .04), .06, .015), M);
  wheels(g, [[0, fz, 1], [0, bz]], r, .045, "spoke");
  g.userData.lean = 1; g.userData.feel = { max: 7, accel: 3.5, steerRate: 2.6, wb: 1.1, tr: .2 };
  return g;
}

/* ============ V9 TILLY — compact farm tractor with a little hay trailer (Kubota class). 2.70 (+2.4 trailer) × 1.20 × 2.05 m, wb 1.55.
   Big rear tyres, roll bar, exhaust stack that puffs, trailer of round bales. Paint "Persimmon" #E07B39. ============ */
function buildTilly(col = "#E07B39", withTrailer = true){
  const g = new THREE.Group(), fz = -.82, bz = .72;
  add(g, sideBody([[-1.42, .55], [-1.44, .95], [-1.36, 1.12], [-.1, 1.16], [.1, .96], [.1, .55]], .62, .08), paint(col)); // hood
  add(g, rbox(.66, .3, .06, .04, 2), V3M.trim, [0, .85, -1.47]); headlamp(g, -.2, 1.0, -1.45, .06); headlamp(g, .2, 1.0, -1.45, .06);
  add(g, rbox(.9, .2, 1.4, .06, 2), V3M.trim, [0, .55, -.2]); // chassis
  for (const s of [-1, 1]) add(g, sideBody(fender(bz, .64, .58, .09), .42, .04), paint(col), [s*.68, 0, 0]); // rear fenders
  add(g, rbox(.48, .12, .44, .06, 3), V3M.seat, [0, 1.12, .55]); add(g, rbox(.48, .4, .1, .05, 2), V3M.seat, [0, 1.36, .78], [-.2, 0, 0]);
  add(g, pill(.025, .5, 6), V3M.trim, [0, 1.22, -.05], [-.6, 0, 0]); add(g, new THREE.TorusGeometry(.17, .022, 8, 24), V3M.dash, [0, 1.42, .08], [-.95, 0, 0]);
  for (const s of [-1, 1]) add(g, pill(.035, 1.2, 8), V3M.trim, [s*.62, 1.75, 1.02]); add(g, pill(.035, 1.2, 8), V3M.trim, [0, 2.38, 1.02], [0, 0, Math.PI/2]);
  add(g, pill(.045, .72, 8), V3M.trim, [.22, 1.48, -.62]); add(g, rcyl(.06, .05, .06, .02, 10), V3M.chrome, [.22, 1.86, -.62]);
  plate(g, "farm", 0, .9, 1.12, true, "white");
  wheels(g, [[-.5, fz, 1, .32, .2], [.5, fz, 1, .32, .2], [-.66, bz, 0, .58, .34], [.66, bz, 0, .58, .34]], .4, .2, "#E9D9B4");
  if (withTrailer){
    const tr = new THREE.Group(); tr.position.set(0, 0, 2.4); g.add(tr);
    add(tr, pill(.03, 1.0, 6), V3M.trim, [0, .55, -1.05], [Math.PI/2, 0, 0]);
    add(tr, rbox(1.36, .12, 1.9, .05, 2), V3M.wood, [0, .62, .1]);
    for (const s of [-1, 1]) add(tr, rbox(.05, .3, 1.9, .02, 2), V3M.wood, [s*.66, .82, .1]);
    for (const [x, z] of [[-.32, -.3], [.32, -.3], [0, .5]]) add(tr, paintSmooth(rcyl(.4, .4, .6, .12, 20), (v, n) => mixC(C("#C9A85E"), C("#E6CF8E"), Math.abs(n.y)*.6 + n3(v.x*9, v.y*9, v.z*9)*.3)), softMat(), [x, 1.08, z], [0, 0, Math.PI/2]);
    for (const s of [-1, 1]){ const w = buildSoftWheel(.3, .16, "#E9D9B4"); w.position.set(s*.62, .3, .1); tr.add(w); }
    g.userData.trailer = tr;
  }
  const puff = puffs(g, .22, 1.92, -.62);
  g.userData.anim = (dt, t) => puff(t);
  g.userData.feel = { max: 8, accel: 4, steerRate: 1.5, wb: 1.55, tr: 1.2 };
  return g;
}

/* ============ V10 KISSA — little coffee van (Citroën H class) with a serving hatch. 4.30 × 1.98 × 2.30 m, wb 2.50.
   Ribbed sides, hatch up as an awning, counter with cups, menu board, string lights. Paint "Matcha milk" #A8C8B4. ============ */
function buildKissa(col = "#A8C8B4", open = true){
  const g = new THREE.Group(), y0 = .3, wb = 1.25;
  const out = [[-2.08, y0 + .05], [-2.18, .78], [-2.1, 1.0], [-1.95, 1.1], [-1.62, 1.18], [-1.5, 2.12], [-1.3, 2.28], [2.0, 2.28], [2.12, 2.16], [2.14, y0 + .05], [1.9, y0]].concat(arch(wb, .42, y0), arch(-wb, .42, y0), [[-1.8, y0]]);
  add(g, sideBody(out, 1.98, .1), paint(col));
  // windscreen + doors glass inset on the front
  add(g, sideBody([[-1.6, 1.22], [-1.48, 2.06], [-1.0, 2.06], [-1.0, 1.22]], 2.0, .02), V3M.glass);
  interior(g, { w: 1.6, seats: [[-.8, 2]], dashZ: -1.3, dashY: 1.25, floorY: .55 });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) add(g, rbox(.04, .9, .05, .02, 2), paint(col), [s*1.0, .78 + (i % 2)*0, -.6 + i*.38]); // ribs (low)
  add(g, rbox(1.2, .12, .05, .04, 2), V3M.trim, [0, .7, -2.2]); for (const s of [-1, 1]){ headlamp(g, s*.66, .86, -2.12, .1); rectLamp(g, s*.8, .9, 2.15, .1, .16, "#D9473B", .45, true); mirror(g, s*1.05, 1.62, -1.5); }
  add(g, rbox(1.9, .14, .16, .06, 2), V3M.chrome, [0, .45, -2.22]); add(g, rbox(1.9, .14, .16, .06, 2), V3M.trim, [0, .45, 2.2]);
  plate(g, "珈琲", 0, .6, -2.3, false); plate(g, "珈琲", 0, .62, 2.25, true);
  wiper(g, -.4, 1.24, -1.62, .5, .14); wiper(g, .4, 1.24, -1.62, .5, .14);
  // serving hatch on the curb side (+x)
  if (open){
    add(g, rbox(.03, 1.0, 2.1, .01, 2), V3M.dash, [1.0, 1.6, .55]); // dark opening
    const hatch = add(g, rbox(.05, 1.0, 2.2, .03, 2), paint(col), [1.0 + Math.sin(1.92)*.5, 2.1 - Math.cos(1.92)*.5, .55], [0, 0, 1.92]);
    add(g, sideBody([[-.5, 0], [-.5, .04], [1.6, .04], [1.6, 0]], .5, .02), V3M.wood, [1.15, 1.12, 0]); // counter
    for (let i = 0; i < 3; i++) add(g, rcyl(.045, .035, .1, .01, 12), paint(["#F3EEE2", "#E5B79B", "#F3EEE2"][i]), [1.2, 1.21, .1 + i*.32]);
    add(g, rbox(.04, .6, .45, .03, 2), paint("#3E4A44"), [1.25, .6, -1.0], [0, 0, -.25]); // menu board
    const bulbs = []; for (let i = 0; i <= 9; i++){ const z = -.45 + i*.22, sag = Math.sin(i/9*Math.PI)*.12; bulbs.push(add(g, new THREE.SphereGeometry(.035, 10, 8), glow(i % 2 ? "#FFD68A" : "#FFB9A0", .9), [1.9, 2.36 - sag, z])); }
    g.userData.hatch = hatch;
  }
  add(g, rbox(.9, .3, .06, .05, 2), paint("#F3EEE2"), [0, 2.46, -1.15]); add(g, rbox(.6, .08, .065, .03, 1), paint("#7A5A44"), [0, 2.46, -1.16]); // roof sign
  wheels(g, [[-.84, -wb, 1], [.84, -wb, 1], [-.84, wb], [.84, wb]], .36, .22, "#DCD6C8");
  g.userData.feel = { max: 13, accel: 5.5, steerRate: 1.4, wb: 2.5, tr: 1.68 };
  return g;
}

/* ============ V11 KAI — small wooden fishing boat with squid lamps (ika-tsuri-sen). 7.2 × 2.2 × 3.4 m.
   Lofted hull, white wheelhouse, a line of big bulbs that make the night sea glow. Bobs on water (anim). ============ */
function hullGeo(L = 7.2, B = 2.2, D = 1.1, tint){
  const nz = 30, nx = 24, pos = [], idx = [];
  for (let i = 0; i <= nz; i++){ const t = i/nz, z = (t - .5)*L, bow = Math.max(0, (.5 - t)/.5);
    const half = B/2*Math.sqrt(Math.max(.55, 1 - Math.pow(Math.max(0, (t - .55)/.45), 6)))*(1 - Math.pow(bow, 1.8)*.97), sheer = D + Math.pow(bow, 2)*.5;
    for (let j = 0; j <= nx; j++){ const a = j/nx*Math.PI; pos.push(Math.cos(a)*half, sheer - Math.sin(a)*(sheer - (1 - Math.cos(a)*Math.cos(a))*0) + (1 - Math.sin(a))*0, z); }
  }
  // re-shape: deck edge at sheer, keel V below
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++){ const k = (i*(nx + 1) + j)*3, a = j/nx*Math.PI, s = Math.sin(a), t = i/nz, bow = Math.max(0, (.5 - t)/.5), sheer = D + Math.pow(bow, 2)*.5;
    pos[k + 1] = sheer - s*(sheer + .15)*(1 - .25*Math.cos(a)*Math.cos(a)); }
  for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++){ const a = i*(nx + 1) + j, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (tint){ const col = []; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++){ const c = tint(Math.sin(j/nx*Math.PI)); col.push(c.r, c.g, c.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); } g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildKai(col = "#3F6F86", band = "#C7533F"){
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const hull = hullGeo(7.2, 2.2, 1.1, (s) => s < .2 ? C("#F1ECDF") : s < .34 ? C(band) : s < .9 ? C(col) : C("#4C3B33"));
  add(body, hull, softMat({ rough: .55, side: THREE.DoubleSide }));
  add(body, rbox(1.9, .06, 6.2, .03, 2), V3M.wood, [0, 1.02, .2]); // deck
  add(body, rbox(1.5, 1.1, .08, .04, 2), paint(col), [0, .5, 3.58]); // transom
  add(body, rbox(1.3, 1.25, 1.4, .1, 3), paint("#F1ECDF"), [0, 1.66, .9]);
  add(body, rbox(1.36, .1, 1.5, .05, 2), paint(col), [0, 2.32, .9]);
  add(body, rbox(1.32, .4, 1.2, .05, 2), softSolid("#41575F", { rough: .15 }), [0, 1.95, .9]);
  add(body, pill(.05, 2.8, 8), paint("#F1ECDF"), [0, 3.0, -.8]); add(body, pill(.035, 4.6, 8), paint("#F1ECDF"), [0, 3.4, .2], [Math.PI/2, 0, 0]);
  const lamps = []; for (let i = 0; i < 9; i++){ const z = -2.0 + i*.5; add(body, pill(.012, .2, 4), V3M.trim, [0, 3.3, z]); lamps.push(add(body, new THREE.SphereGeometry(.11, 14, 10), glow("#FFF1C9", 1.3), [0, 3.16, z])); }
  add(body, rbox(.5, .4, .5, .05, 2), paint("#5C88A0"), [-.5, 1.25, -1.5]); add(body, rbox(.5, .3, .5, .05, 2), paint("#D7B26A"), [.45, 1.2, -1.2]); // fish boxes
  for (let i = 0; i < 4; i++) add(body, rcyl(.17, .17, .1, .05, 14), paint(i % 2 ? "#F1ECDF" : band), [1.02, 1.0, -1.2 + i*.75], [0, 0, Math.PI/2]); // fenders
  g.userData.anim = (dt, t) => { body.position.y = Math.sin(t*1.3)*.06; body.rotation.z = Math.sin(t*.9)*.035; body.rotation.x = Math.sin(t*.7 + 1)*.02; };
  g.userData.water = true; g.userData.lamps = lamps; g.userData.feel = { max: 9, accel: 2.5, steerRate: .7, wb: 4, tr: 1.8 };
  return g;
}

/* ============ V12 MIDGET — three-wheeled mini truck (Daihatsu Midget class). 2.90 × 1.30 × 1.55 m, wb 1.9.
   One front wheel, round cab, open bed with crates of oranges. Paint "Tide teal" #5E9C95. ============ */
function buildMidget(col = "#5E9C95"){
  const g = new THREE.Group(), y0 = .28, fz = -1.0, bz = .9, out = [];
  for (let i = 0; i <= 16; i++){ const a = Math.PI*.5 + i/16*Math.PI*.5; out.push([-.65 + Math.cos(a)*.75, .3 + Math.sin(a)*1.22]); }
  add(g, sideBody(out.concat([[-.1, .3], [-.1, 1.5]]), 1.2, .1), paint(col));
  add(g, sideBody([[-1.35, .82], [-1.1, 1.36], [-.8, 1.5], [-.5, 1.5], [-.5, .82]], 1.12, .03), V3M.glass);
  interior(g, { w: 1.0, seats: [[-.5, 1, .5]], soloX: 0, dashZ: -1.0, dashY: .82, wheelX: 0, floorY: .3 });
  add(g, rbox(1.3, .1, 1.7, .03, 2), paint(col), [0, .62, .62]);
  for (const s of [-1, 1]) add(g, rbox(.05, .3, 1.7, .02, 2), paint(col), [s*.63, .82, .62]); add(g, rbox(1.3, .3, .05, .02, 2), paint(col), [0, .82, 1.46]);
  for (const [x, z] of [[-.3, .3], [.3, .3], [-.3, .95], [.3, .95]]){ add(g, rbox(.48, .26, .5, .03, 2), V3M.wood, [x, .82, z]); for (let i = 0; i < 4; i++) add(g, paintSmooth(blob(.08, 2, .05), () => C("#E8913A")), softMat(), [x - .1 + (i % 2)*.2, .98, z - .1 + (i >> 1)*.2]); }
  headlamp(g, 0, 1.0, -1.38, .1); add(g, sideBody(fender(fz, .36, .3, .06), .26, .04), paint(col));
  for (const s of [-1, 1]){ rectLamp(g, s*.55, .78, 1.49, .1, .1, "#D9473B", .45, true); mirror(g, s*.62, 1.12, -1.15, .8); }
  plate(g, "3輪", 0, .7, 1.5, true, "kei");
  wheels(g, [[0, fz, 1], [-.56, bz], [.56, bz]], .3, .17, "#DCD6C8");
  g.userData.feel = { max: 12, accel: 6, steerRate: 1.9, wb: 1.9, tr: .9 };
  return g;
}

/* ============ V13 WOODY — long estate car with wood side panels (Volvo 245 / Country Squire mood). 4.80 × 1.71 × 1.46 m, wb 2.64.
   Roof bars with a canoe, real wood trim panels, chrome everywhere. Paint "Cream" #EFE4CC + wood. ============ */
function buildWoody(col = "#EFE4CC"){
  const g = new THREE.Group(), y0 = .26, wb = 1.32;
  const out = [[-2.36, y0 + .08], [-2.42, .62], [-2.38, .82], [-1.4, .9], [2.38, .92], [2.42, .8], [2.42, y0 + .1], [2.2, y0]].concat(arch(wb, .38, y0), arch(-wb, .38, y0), [[-2.1, y0]]);
  add(g, sideBody(out, 1.71, .08), paint(col));
  for (const s of [-1, 1]){ add(g, sideBody([[-.7, .46], [-.7, .84], [2.3, .86], [2.3, .46]], .03, .012), V3M.wood, [s*.86, 0, 0]); add(g, sideBody(strip([[-.7, .46], [-.7, .84], [2.3, .86], [2.3, .46], [-.7, .46]], .05), .035, .01), paint("#D9C9A5"), [s*.875, 0, 0]); }
  cabin(g, [[-1.38, .9], [-.8, 1.38], [-.6, 1.44], [2.3, 1.45], [2.38, .92]], 1.6, col, { b: [-.05, 1.0] });
  interior(g, { w: 1.44, seats: [[-.3, 2], [.75, 3, .42]], dashZ: -1.0, dashY: .92, floorY: .3 });
  add(g, rbox(1.1, .26, .06, .05, 2), V3M.chrome, [0, .62, -2.44]); for (let i = 0; i < 6; i++) add(g, rbox(1.0, .02, .03, .01, 1), V3M.trim, [0, .52 + i*.04, -2.46]);
  for (const s of [-1, 1]){ rectLamp(g, s*.66, .62, -2.43, .3, .2, "#FFE7B4", 1.1); rectLamp(g, s*.7, .72, 2.43, .14, .34, "#D9473B", .45, true); mirror(g, s*.86, 1.0, -.95, .9); }
  add(g, rbox(1.76, .14, .16, .06, 2), V3M.chrome, [0, .38, -2.5]); add(g, rbox(1.76, .14, .16, .06, 2), V3M.chrome, [0, .38, 2.48]);
  plate(g, "24-50", 0, .4, -2.6, false); plate(g, "24-50", 0, .58, 2.46, true);
  for (const s of [-1, 1]){ seam(g, s*.855, .68, -.75, .4, .012); add(g, rbox(.03, .03, .14, .01, 1), V3M.chrome, [s*.86, .8, -.6]); }
  wiper(g, -.3, .92, -1.36, .52, .9); wiper(g, .35, .92, -1.36, .52, .9);
  for (const z of [-.3, 1.6]) add(g, rbox(1.5, .05, .06, .02, 1), V3M.trim, [0, 1.52, z]);
  add(g, sideBody([[-2.3, 1.82], [-1.9, 1.6], [1.9, 1.6], [2.3, 1.82], [1.9, 1.86], [-1.9, 1.86]], .62, .12), paint("#C8643E", { rough: .5 }), [0, 0, .65]); // canoe
  wheels(g, [[-.72, -wb, 1], [.72, -wb, 1], [-.72, wb], [.72, wb]], .32, .2, "#D9D4C6");
  g.userData.feel = { max: 19, accel: 8, steerRate: 1.5, wb: 2.64, tr: 1.46 };
  return g;
}

/* ============ V14 TANDEM — motorcycle with a sidecar (Ural class). 2.55 × 1.65 × 1.10 m.
   For two (multiplayer-ready seat in the tub), a picnic basket on the luggage rack, a dog-friendly blanket. Paint "Olive" #7C7A4E + cream tub. ============ */
function buildTandem(col = "#7C7A4E", tub = "#ECE3CC"){
  const g = new THREE.Group(), fz = -.72, bz = .72, V = (x, y, z) => new THREE.Vector3(x, y, z), M = paint(col);
  add(g, tube(new THREE.CatmullRomCurve3([V(0, .95, -.6), V(0, .7, -.3), V(0, .52, .2), V(0, .6, .6)]), .04, 20, 8), M);
  add(g, rbox(.3, .26, .55, .12, 3), M, [0, .86, -.2]); // tank
  add(g, rbox(.26, .1, .62, .05, 2), V3M.seat, [0, .92, .32]);
  add(g, rbox(.34, .26, .3, .08, 2), V3M.chrome, [0, .5, -.12]); // engine
  for (const s of [-1, 1]) add(g, pill(.06, .3, 8), V3M.chrome, [s*.2, .5, -.18], [0, 0, Math.PI/2]); // boxer cylinders
  add(g, pill(.03, .62, 6), V3M.chrome, [0, .76, fz + .05], [-.35, 0, 0]);
  add(g, pill(.022, .74, 6), V3M.chrome, [0, 1.12, -.55], [0, 0, Math.PI/2]); for (const s of [-1, 1]) add(g, pill(.026, .08, 6), V3M.rubber, [s*.4, 1.12, -.55], [0, 0, Math.PI/2]);
  headlamp(g, 0, 1.02, -.74, .09); add(g, rcyl(.1, .11, .12, .03, 18), M, [0, 1.02, -.68], [Math.PI/2, 0, 0]);
  add(g, pill(.04, .8, 8), V3M.chrome, [.2, .4, .5], [Math.PI/2 - .08, 0, 0]); // exhaust
  // sidecar on the right
  const sc = new THREE.Group(); sc.position.set(.95, 0, .1); g.add(sc);
  add(sc, sideBody([[-.95, .45], [-1.0, .62], [-.85, .82], [.55, .86], [.78, .74], [.75, .42], [.4, .34], [-.6, .34]], .72, .16), paint(tub));
  add(sc, rbox(.56, .08, .5, .04, 2), V3M.seat, [0, .8, .22]); add(sc, rbox(.56, .4, .1, .05, 2), V3M.seat, [0, .98, .48]);
  add(sc, sideBody([[-.62, .86], [-.5, 1.12], [-.42, .86]], .6, .02), V3M.glass); // little screen
  add(sc, rbox(.5, .04, .56, .02, 2), paint("#B5523F", { rough: 1 }), [0, .87, -.2]); // tartan blanket
  add(sc, rbox(.36, .22, .3, .05, 2), paint("#B98A5E", { rough: .8 }), [0, .98, .78]); // picnic basket
  for (const z of [-.2, .5]) add(sc, pill(.022, .9, 6), V3M.chrome, [-.5, .42, z], [0, 0, Math.PI/2]);
  rectLamp(g, 0, .82, .98, .1, .06, "#D9473B", .45, true); plate(g, "TANDEM", 0, .62, .98, true);
  for (const z of [fz, bz]) add(g, sideBody(fender(z, .36, .32, .05), .16, .03), M);
  wheels(g, [[0, fz, 1], [0, bz], [1.15, .2]], .32, .12, "spoke");
  g.userData.feel = { max: 15, accel: 7, steerRate: 1.8, wb: 1.44, tr: 1.1 };
  return g;
}

const GARAGE = [
  ["V3", "Mame", "kei van", buildMame], ["V4", "Pebble", "round city car", buildPebble], ["V5", "Cub", "postal scooter", buildCub],
  ["V6", "Ridge", "short 4x4", buildRidge], ["V7", "Nest", "camper bus", buildNest], ["V8", "Mamachari", "town bicycle", buildMamachari],
  ["V9", "Tilly", "tractor + hay trailer", buildTilly], ["V10", "Kissa", "coffee van", buildKissa], ["V11", "Kai", "squid-lamp fishing boat", buildKai],
  ["V12", "Midget", "three-wheel truck", buildMidget], ["V13", "Woody", "estate with wood sides", buildWoody], ["V14", "Tandem", "motorbike + sidecar", buildTandem],
];
