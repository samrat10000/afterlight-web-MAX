/* ============================================================
   AFTERLIGHT OVERLAND CARS (AV5): Sam's TREX_HILL cars brought into AFTERLIGHT.
   The Hill Kit (lab/js/hillkit.js) builds each car as it always did. Then this file:
   - adds an interior through the windows: dash, steering wheel on the right (right-hand drive, like the hatch),
     front seats with headrests, rear benches where the cab is long, rows of seats in the bus, a dark floor;
   - turns it into car space (metres, nose at +z, the car's left at +x, base at y=0), the same as the hatchback;
   - rebuilds every piece as AFTERLIGHT parts (TK.model), so colours go through the same colour conversion,
     shading is smooth, and the look layer (paint, rubber, metal, wet, baked occlusion) and the lab finishes work;
   - swaps the kit's dark glass for AFTERLIGHT's clear glass;
   - splits lamps into an off look and a lit look (head, tail, roof lamps, light bar, camper windows), with halos;
   - keeps each wheel as its own group around its axle so the town can spin and steer it later.
   Left out: the cloth flags (they live in world space in the kit; the flag poles stay) and the rally number roundel.
============================================================ */
const OVL = {};
OVL.R = new THREE.Matrix4().makeRotationY(-Math.PI/2); // kit space (+x nose, +z right) -> car space (+z nose, -x right)
OVL.IN = { seat: "#4a3f39", seatDark: "#3a322e", dash: "#2b2624", floor: "#211c1a", wheel: "#1e1c1c", gauge: "#151315" };

/* ---- interior, built in the kit's body space before the conversion ---- */
OVL.interior = (body, s) => {
  const [rb, rt, ft, fb] = s.cab.p, cw = s.cab.w, belt = s.top[s.top.length - 1][1];
  const roof = Math.min(rt[1], ft[1]) - .05, mats = {};
  const M = h => mats[h] || (mats[h] = new THREE.MeshStandardMaterial({ color: new THREE.Color(h), roughness: .85 }));
  const put = (geo, col, x, y, z, rz = 0, ry = 0) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.userData.ovl = "interior"; body.add(m); return m; };
  const xw = y => fb[0] + (ft[0] - fb[0])*(y - fb[1])/Math.max(.01, ft[1] - fb[1]); // windscreen x at height y
  const xr = y => rb[0] + (rt[0] - rb[0])*(y - rb[1])/Math.max(.01, rt[1] - rb[1]); // back wall x at height y
  const front = xw(belt + .08) - .03, back = xr(belt + .2) + .06, room = front - back, bus = s.L > 8;
  // floor seen through the glass, over the body's top
  put(TK.rbox(Math.max(.2, front - back + .04), .02, cw - .05, .008, 1), OVL.IN.floor, (front + back)/2, belt + .012, 0);
  // dash with the instrument hood, the steering wheel on the right (+z in kit space) and its column
  const dd = Math.min(.36, room*.3);
  put(TK.rbox(dd, .12, cw - .08, .03, 2), OVL.IN.dash, front - dd/2, belt + .03, 0);
  put(TK.rbox(.14, .07, .34, .02, 2), OVL.IN.dash, front - dd + .1, belt + .11, cw*.25);
  const wx = front - dd - .12, wy = belt + .17, wz = cw*.25;
  const wheel = put(new THREE.TorusGeometry(.16, .018, 8, 28), OVL.IN.wheel, wx, wy, wz);
  wheel.rotation.order = "ZYX"; wheel.rotation.set(0, PI/2, -.45); // face the driver, top leaning toward the dash
  put(TK.rbox(.03, .03, .28, .01, 1), OVL.IN.wheel, wx, wy, wz);
  const col = new THREE.CylinderGeometry(.022, .03, .34, 10); col.rotateZ(-(PI/2 + .45)); put(col, OVL.IN.wheel, wx + .17*Math.cos(.45), wy - .17*Math.sin(.45), wz);
  // a seat: back leaning rearward, cushion mostly under the belt, headrest kept under the roof
  const seat = (x, z, w, head = true) => {
    const top = Math.min(belt + .46, roof - (head ? .22 : .04)), h = top - (belt - .14);
    put(TK.rbox(.12, h, w, .04, 2), OVL.IN.seat, x, belt - .14 + h/2, z, .16);
    put(TK.rbox(.42, .1, w, .04, 2), OVL.IN.seatDark, x + .24, belt - .06, z);
    if (head) put(TK.rbox(.1, .15, w*.6, .04, 2), OVL.IN.seat, x - .04, top + .1, z, .1);
  };
  if (bus){
    seat(wx - .55, cw*.25, .5);
    for (let x = wx - 1.5; x > back + .3; x -= .86) for (const sz of [-1, 1]) seat(x, sz*(cw/2 - .38), .62, false);
    return;
  }
  const fx = Math.max(back + .18, Math.min(wx - .5, front - 1.05)), pw = Math.min(.5, cw/2 - .16);
  for (const sz of [-1, 1]) seat(fx, sz*cw*.25, pw);
  for (let x = fx - .86; x > back + .25; x -= .86) seat(x, 0, cw - .2);
};

/* ---- kit meshes -> AFTERLIGHT parts in car space ---- */
OVL.hex = c => "#" + c.getHexString();
OVL.finish = m => m.metalness >= .3 ? "m" : m.roughness <= .5 ? "s" : null;
OVL.isGlass = m => m.color && m.color.getHex() === 0x22323e && m.roughness === .2 && !m.emissive.getHex();
OVL.lampKind = (m, rig) => {
  if (!m.emissive) return null;
  if (rig && m === rig.lens) return "head"; if (rig && m === rig.auxMat) return "aux";
  if ((rig && m === rig.tail) || m.emissive.getHex() === 0xff2a1a) return "tail";
  if (KIT.lamps.has(m)) return "lamp";
  return null;
};
OVL.GLOW = { head: ["#fff1d6", 2.4], aux: ["#fff4e4", 2.2], tail: ["#ff3a24", 1.9], lamp: ["#ffc27a", 1.6] };
OVL.convert = (root, wheelNodes, rig) => {
  root.updateMatrixWorld(true);
  const R = OVL.R, inWheel = new Map(), out = { body: [], trim: [], glass: [], interior: [], lampsOff: [], lampsOn: {}, halos: [], wheels: [] };
  wheelNodes.forEach((n, i) => n.traverse(o => inWheel.set(o, i)));
  const wheelParts = wheelNodes.map(() => []), centres = wheelNodes.map(n => n.getWorldPosition(new THREE.Vector3()).applyMatrix4(R));
  const M = new THREE.Matrix4();
  root.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.material || Array.isArray(o.material)) return;
    for (let q = o; q && q !== root; q = q.parent) if (!q.visible) return;
    const m = o.material;
    if (m.map || m.blending === THREE.AdditiveBlending || (m.transparent && !OVL.isGlass(m))) return;
    M.multiplyMatrices(R, o.matrixWorld); const geo = o.geometry.clone(); geo.applyMatrix4(M);
    for (const k of Object.keys(geo.attributes)) if (k !== "position" && k !== "normal") geo.deleteAttribute(k);
    const wi = inWheel.get(o);
    if (wi !== undefined){ geo.translate(-centres[wi].x, -centres[wi].y, -centres[wi].z); wheelParts[wi].push([geo, OVL.hex(m.color), OVL.finish(m)]); return; }
    if (o.userData.ovl === "interior"){ out.interior.push([geo, OVL.hex(m.color), null]); return; }
    if (OVL.isGlass(m)){ out.glass.push([geo, "#ffffff", "g"]); return; }
    const lk = OVL.lampKind(m, rig);
    if (lk){ out.lampsOff.push([geo, OVL.hex(m.color), "s"]); (out.lampsOn[lk] = out.lampsOn[lk] || []).push(geo.clone());
      if (lk !== "lamp"){ geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); out.halos.push([lk, c]); } return; }
    (m.userData && m.userData.U ? out.body : out.trim).push([geo, OVL.hex(m.color), OVL.finish(m)]);
  });
  out.wheels = wheelParts.map((p, i) => ({ parts: p, c: centres[i] }));
  return out;
};

/* ---- one overland car as a lab model: { group, states, setState, lightsOn, update, wheels, dims } ---- */
OVL.build = (key, cfg = {}) => {
  let root, wheelNodes, rig = null, spec = null;
  if (key === "caravan"){ root = KIT.caravan(cfg); wheelNodes = root.userData.wheels.map(w => w.node); }
  else { rig = KIT.vehicle(key, Object.assign({ flag: "none", lights: "auto" }, cfg)); spec = rig.spec; root = rig.root; wheelNodes = rig.wheels.map(w => w.node);
    OVL.interior(rig.body, spec); }
  const P = OVL.convert(root, wheelNodes, rig), g = new THREE.Group(), part = (name, parts, ex, opt) => parts.length ? TK.part(g, name, parts, Object.assign({ ex }, opt || {})) : null;
  part("body shell", P.body, [0, 0, 0]);
  part("bumpers, trim and kit", P.trim, [0, .7, 0]);
  part("glass", P.glass, [0, 1.6, 0]);
  part("interior", P.interior, [0, 2.6, 0]);
  const off = part("lamps", P.lampsOff, [0, 1, 0]);
  const on = new THREE.Group(); on.name = "lamps lit"; on.visible = false; g.add(on);
  for (const k in P.lampsOn){ const [hex, kk] = OVL.GLOW[k], m = TK.model(P.lampsOn[k].map(q => [q, "#ffffff", `e${hex}:${kk}`])); on.add(m); }
  P.halos.forEach(([k, c]) => TK.halo(on, [c.x, c.y, c.z + (k === "tail" ? -.08 : .08)], OVL.GLOW[k][0], k === "tail" ? .6 : 1.1, k === "tail" ? .45 : .6));
  if (off) on.userData.ex = off.userData.ex;
  const wheels = P.wheels.map((w, i) => { const h = new THREE.Group(); h.position.copy(w.c); h.name = "wheel"; h.userData.part = "wheel " + (i + 1);
    h.userData.ex = new THREE.Vector3(Math.sign(w.c.x)*.9, 0, 0); const spin = TK.model(w.parts); h.add(spin); g.add(h); return h; });
  // base on the ground (the kit puts the wheel bottoms at y=0 already); report the size like the hatch does
  const bb = new THREE.Box3().setFromObject(g), size = bb.getSize(new THREE.Vector3());
  const S = { lights: false };
  const api = { group: g, wheels, states: ["parked", "lights"], stateLabels: { parked: "Parked", lights: "Lights on" },
    dims: { L: size.z, W: size.x, roof: size.y, wheelbase: spec ? Math.max(...spec.axles) - Math.min(...spec.axles) : 0 },
    setState(s){ if (s === "lights") S.lights = !S.lights; else if (s === "parked") S.lights = false; },
    lightsOn(v){ S.lights = !!v; },
    update(){ on.visible = S.lights; if (off) off.visible = !S.lights; } };
  // the kit's own scene objects are no longer needed
  root.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return api;
};

/* ---- the twelve cars as they stand in AFTERLIGHT: new names, the kit's key underneath ---- */
OVL.CARS = [
  { key: "ranger40", id: "ov-hopper", num: "V-05", name: "Hill hopper", role: "Short two-door 4x4, 3.9 m", palette: ["#d9622b", "#f1ede4", "#d6e6ec", "#2b2a2a"],
    notes: "The little one: short wheelbase, round lamps, slotted grille, white roof, roof rack, spare on the back.", parts: ["body shell", "white roof and pillars", "clear glass", "interior: dash, wheel, two seats", "round headlights, tail lights", "roof rack", "spare wheel", "four wheels"] },
  { key: "trek110", id: "ov-wagon", num: "V-06", name: "Long-roof wagon", role: "Long wagon for big loads, 4.5 m", palette: ["#7cc4d6", "#f1ede4", "#d6e6ec", "#2b2a2a"],
    notes: "Long body, flat roof, roof lamps on the rack, cargo up top.", parts: ["body shell", "roof and pillars", "clear glass", "interior: dash, wheel, two seats, rear bench", "roof lamps", "cargo on the rack", "four wheels"] },
  { key: "bronc", id: "ov-runabout", num: "V-07", name: "Soft-top runabout", role: "Two-door with a light bar, 3.9 m", palette: ["#93b23c", "#f1ede4", "#d6e6ec", "#2b2a2a"],
    notes: "Bull bar, light bar, mud tyres. The kit's cloth flag is left off here; the pole stays.", parts: ["body shell", "roof", "clear glass", "interior: dash, wheel, two seats", "bull bar", "light bar", "flag pole", "four mud tyres"] },
  { key: "blazer", id: "ov-kayak", num: "V-08", name: "Kayak hauler", role: "Full-size two-door, two kayaks on the roof, 4.7 m", palette: ["#4a74b4", "#f1ede4", "#b6d43a", "#d8442e"],
    notes: "Square lamps, two kayaks on the rack.", parts: ["body shell", "roof", "clear glass", "interior: dash, wheel, two seats, rear bench", "square headlights", "roof rack", "two kayaks", "four wheels"] },
  { key: "cruiser60", id: "ov-family", num: "V-09", name: "Family wagon", role: "Boxy wagon that outlives everyone, 4.7 m", palette: ["#e9e0ca", "#d6e6ec", "#2b2a2a"],
    notes: "Cream, dual lamps, roof lamps, cargo on the roof, well worn.", parts: ["body shell", "roof", "clear glass", "interior: dash, wheel, two seats, rear bench", "dual headlights", "roof lamps", "cargo", "four wheels"] },
  { key: "hauler70", id: "ov-pickup", num: "V-10", name: "Work pickup", role: "Single-cab pickup, 5.0 m", palette: ["#cd3a35", "#d6e6ec", "#2b2a2a"],
    notes: "Cargo rides in the bed. Fog lamps in the bumper.", parts: ["body shell", "cab", "clear glass", "interior: dash, wheel, bench", "pickup bed with cargo", "fog lamps", "four wheels"] },
  { key: "van", id: "ov-camper", num: "V-11", name: "Camper van", role: "Split-window van, two-tone, 4.6 m", palette: ["#7cc4d6", "#f1ede4", "#d6e6ec"],
    notes: "Slow, loved, unstoppable. Windows all round, so the whole inside shows.", parts: ["body shell", "two-tone roof", "window band", "interior: dash, wheel, two seats, two benches", "round lamps", "roof cargo", "four wheels"] },
  { key: "army6", id: "ov-sixwheel", num: "V-12", name: "Six-wheel tilt truck", role: "Ex-army six-wheeler with a canvas tilt, 6.9 m", palette: ["#5f6b3c", "#6d7248", "#d6e6ec"],
    notes: "Diesel, mud tyres, jerry cans, canvas over hoops.", parts: ["body shell", "cab", "clear glass", "interior: dash, wheel, two seats", "canvas tilt and hoops", "jerry cans", "aerial", "six wheels"] },
  { key: "expedition", id: "ov-campertruck", num: "V-13", name: "Camper truck", role: "Expedition truck with a living box, 6.6 m", palette: ["#e2a72c", "#ece6d6", "#d6e6ec"],
    notes: "Tall tyres, beadlock rims, ladder, light bar; the living box windows glow when the lights are on.", parts: ["body shell", "cab", "clear glass", "interior: dash, wheel, two seats", "living box: windows, door, lamp, awning, solar panels", "light bar", "ladder", "four wheels"] },
  { key: "bus", id: "ov-bus", num: "V-14", name: "Old school bus", role: "Retired bus, seats twenty, 9.2 m", palette: ["#e2a72c", "#1b1b1c", "#d6e6ec"],
    notes: "Yellow with black stripes, a long window band, rows of seats inside, driver on the right.", parts: ["body shell", "roof", "window band", "interior: driver's seat, dash, wheel, rows of seats", "stripes", "round lamps", "four wheels"] },
  { key: "scrapjaw", id: "ov-scrap", num: "V-15", name: "Scrap pickup", role: "Welded plate, ram and grates, 5.0 m", palette: ["#8c4b2b", "#5d5852", "#3d3a36"],
    notes: "Rusted through, a ram on the nose, grates over the glass, a light bar. The kit's flag is left off; the pole stays.", parts: ["body shell", "cab", "clear glass under grates", "interior: dash, wheel, bench", "ram", "plates and grates", "light bar", "cargo", "four wheels"] },
  { key: "caravan", id: "ov-caravan", num: "V-16", name: "Little caravan", role: "Two-wheel caravan, 4.6 m with the hitch", palette: ["#f2ede2", "#d06a3a", "#2b3c48"],
    notes: "Rounded shell, stripes, warm windows that glow with the lights on, a hitch on the nose.", parts: ["shell", "stripes", "windows (lit)", "door and lamp", "hitch, jockey wheel and gas bottles", "two wheels"] },
];
