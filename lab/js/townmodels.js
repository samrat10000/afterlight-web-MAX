/* ============================================================
   TOWN MODELS — the pieces the town set is built from, shown one at a time in the lab.
   Every one is made by the same code that builds the town, so what you see here is exactly
   what stands on the street when you walk it.
============================================================ */
(() => {
  const P = TOWN, src = "The town set, from the crossing, track and garage references";
  const piece = (fn, s) => () => P.piece(fn, s);
  const one = (fn, s) => piece(T => fn(T, new T.Ctx(0, 0, 0, 0)), s);
  const bdef = (id, num, name, role, palette, notes, parts, build) =>
    TK.def("set", id, { group: "Town buildings", num, name, role, src, status: "town", palette, notes, parts }, () => ({ group: build() }));
  const sdef = (id, num, name, role, palette, notes, parts, build) =>
    TK.def("prop", id, { group: "Street", num, name, role, src, status: "town", palette, notes, parts }, () => ({ group: build() }));
  const cdef = (id, num, name, role, palette, notes, parts, build) =>
    TK.def("vehicle", id, { group: "Town cars", num, name, role, src, status: "town", palette, notes, parts }, () => ({ group: build() }));

  // shop houses: one model for every shop the town has, each with its own board and goods
  const shopParts = ["boarded ground floor, plaster upper floor", "tiled roof, every tile a real roll", "the shop board", "noren curtain or awning", "lattice windows, a meter, a drainpipe", "air conditioner at the back"];
  const what = { shop: "a shop", food: "a food shop", bar: "a drinking place", bath: "the bathhouse front" };
  P.SHOPS.forEach((s, i) => {
    const en = s[1].charAt(0) + s[1].slice(1).toLowerCase();
    bdef("shop" + i, "T-" + String(i + 1).padStart(2, "0"), `${en} shop`, `Two-storey shop house, ${what[s[4]] || "a shop"}`, [s[2], s[3], "#3a2e26", "#d9cfbd"],
      `The board reads ${s[0]} (${s[1]}). Lower floor in boards, upper in plaster, posts showing at the corners.`, shopParts,
      one((T, c) => T.B.shopA(c, 6.4, 10, { shop: i }), 31 + i*7));
  });
  let n = P.SHOPS.length;
  const num = () => "T-" + String(++n).padStart(2, "0");
  bdef("shutter", num(), "Shutter shop", "One floor of trade, a flat above", ["#9aa0a2", "#c8452f", "#b9b4a8"], "Roll shutter half up, an awning, and a vending machine at the corner most days.", ["concrete box", "roll shutter", "striped awning", "shop board", "vending machine"], one((T, c) => T.B.shopC(c, 6.5, 9, {}), 5));
  bdef("shutter2", num(), "Shutter shop, closed", "Single storey, shutter down", ["#7d8a8c", "#2a5a8a", "#c8c2b2"], "The same shop after hours, shutter all the way down.", ["concrete box", "roll shutter", "awning", "shop board"], one((T, c) => T.B.shopC(c, 7, 9, { one: true }), 12));
  bdef("houseB", num(), "Family house with a balcony", "Two floors, a deck at the front", ["#d9cfbd", "#3a2e26", "#5a6a7a"], "Laundry on the rail most mornings and a hydrangea in a pot.", ["boards and plaster", "front porch roof", "balcony on brackets", "laundry pole", "potted plant"], one((T, c) => T.B.houseB(c, 8.5, 10, {}), 17));
  bdef("houseB2", num(), "Corner house", "Two floors, narrower", ["#cfc4ae", "#2c2622", "#6a5040"], "A tighter plot on a corner, same bones as its neighbours.", ["boards and plaster", "porch roof", "balcony", "pipes and meter"], one((T, c) => T.B.houseB(c, 7.2, 9, {}), 44));
  bdef("house", num(), "Old house behind a wall", "Set back, gate and garden", ["#b9b4a8", "#2c2a28", "#3f5e2c"], "A block wall with a hedge or a stone wall, a gate, a garden tree, and the house set back from the lane.", ["garden wall", "gate", "garden tree", "two-storey house", "tiled roofs"], one((T, c) => T.B.house(c, 10, 13, {}), 23));
  bdef("house2", num(), "Old house, stone wall", "Set back, stone wall", ["#8f897e", "#2c2a28", "#4a6a30"], "The same kind of house, a different family.", ["stone wall", "gate", "garden", "house"], one((T, c) => T.B.house(c, 10.5, 13, {}), 61));
  bdef("apt3", num(), "Apartment block, three floors", "Outdoor stair, doors along a walkway", ["#d9d3c4", "#6a6a60", "#3a3c3e"], "Balconies at the back with laundry and air conditioners.", ["concrete floors", "outdoor stair", "walkway rail", "doors and windows", "balconies with laundry", "air conditioners"], one((T, c) => T.B.apartment(c, 14, 9, { floors: 3 }), 8));
  bdef("apt4", num(), "Apartment block, four floors", "Taller, on the busier streets", ["#c2c6c0", "#6a6a60", "#3a3c3e"], "Same block, one floor higher.", ["concrete floors", "outdoor stair", "walkway", "balconies", "air conditioners"], one((T, c) => T.B.apartment(c, 16, 9, { floors: 4 }), 15));
  bdef("warehouse", num(), "Warehouse", "Metal roof, roller door", ["#6a6a60", "#5a6a6a", "#a7a397"], "Out by the line, where the trucks load.", ["concrete walls", "metal roof", "roller door", "small office door"], one((T, c) => T.B.warehouse(c, 18, 14, {}), 9));

  // the street
  let k = 0; const sn = () => "S-" + String(++k).padStart(2, "0");
  sdef("pole", sn(), "Power pole", "Concrete pole with two cross arms", ["#a9a59b", "#e8c23a", "#1d1d1d"], "Yellow and black guard at the foot, step bolts, white insulators. Wires run pole to pole all over town.", ["concrete pole", "yellow guard with black bands", "step bolts", "two cross arms", "eight insulators"], piece(T => T.pole(0, 0, 0, {}), 3));
  sdef("poleT", sn(), "Power pole with transformer", "The one that hums", ["#a9a59b", "#8f9594", "#e8e2d2"], "Same pole with the transformer drum and a number plate.", ["concrete pole", "transformer drum", "number plate", "cross arms"], piece(T => T.pole(0, 0, 0, { trans: true, plate: true }), 3));
  sdef("lantern", sn(), "Lantern post", "Wooden post, paper lantern", ["#4a3626", "#ffc27a", "#2a1f18"], "Lines Lantern lane. Dim by day, warm at night.", ["stone foot", "wooden post and arm", "square paper lantern"], piece(T => T.lanternPost(0, 0, 0), 3));
  sdef("streetlamp", sn(), "Street lamp", "Steel pole, curved arm", ["#6d7072", "#fff1d8"], "On the wider roads and at the crossings.", ["steel pole", "curved arm", "lamp head"], piece(T => T.streetLamp(0, 0, 0), 3));
  sdef("mirror", sn(), "Curve mirror", "At every blind corner", ["#e0752a", "#cfe0ea"], "Orange pole, round mirror. Good for a shot of someone coming round the corner.", ["orange pole", "frame", "convex mirror", "black bands"], piece(T => T.curveMirror(0, 0, 0), 3));
  sdef("stop", sn(), "Stop sign", "Red, upside-down triangle", ["#c8352a", "#f3efe6"], "The local stop sign, at the lane ends.", ["post", "triangle plate", "white border"], piece(T => T.stopSign(0, 0, 0), 3));
  sdef("postbox", sn(), "Post box", "Round, red", ["#c8352a", "#1d1d1d"], "Outside the corner shop.", ["round body", "domed cap", "slot", "foot"], piece(T => T.postBox(0, 0, 0), 3));
  sdef("bench", sn(), "Bench", "Wood slats on steel legs", ["#7a5a3c", "#3a3a3a"], "Station forecourt and the river path.", ["slats", "legs", "back rails"], piece(T => T.bench(0, 0, 0), 3));
  ["#e8e6e0", "#c8352a", "#2a5aa8"].forEach((col, i) => sdef("vend" + i, sn(), ["Vending machine, white", "Vending machine, red", "Vending machine, blue"][i], "Drinks, lit all night", [col, "#1d1d1d", "#ffe9b8"], "The rows of drinks behind the glass are drawn in. The front glows after dark.", ["cabinet", "lit drinks window", "buttons", "coin slot", "bin beside it"], one((T, c) => T.vending(c, 0, 0, 0, col), 3 + i)));
  sdef("stonelantern", sn(), "Stone lantern", "On the shrine approach", ["#8f897e", "#ffc488"], "Base, post, firebox, a four-sided cap and the jewel on top.", ["base", "post", "fire box", "cap", "top jewel"], piece(T => T.stoneLantern(0, 0, 0, 1, 0), 3));
  sdef("torii", sn(), "Shrine gate", "Vermilion, at the top of the long stair", ["#c0432c", "#1d1d1d", "#2a1f18"], "Two posts, two beams, black caps and a name board.", ["two posts with black feet", "lower beam", "upper beam with black cap", "name board"], piece(T => T.torii(0, 0, 0, 0), 3));
  sdef("tree", sn(), "Street tree", "Broad leaves", ["#3f5e2c", "#4f3d2e"], "The common tree in the lanes and gardens.", ["trunk", "five leaf clumps"], piece(T => T.tree(0, 0, 1, "broad", 0), 4));
  sdef("cherry", sn(), "Cherry tree", "On the river path", ["#56763a", "#4f3d2e"], "In leaf for this season.", ["trunk", "leaf clumps"], piece(T => T.tree(0, 0, 1, "cherry", 0), 6));
  sdef("cedar", sn(), "Cedar", "The dark trees on the hill", ["#2a3f26", "#4a3628"], "Tall and stacked. The hills behind town are covered in them.", ["trunk", "four stacked cones"], piece(T => T.tree(0, 0, 1.3, "cedar", 0), 8));
  sdef("fence", sn(), "Wire fence", "Along the line", ["#9aa0a0"], "Chain link on steel posts, between the tracks and the town.", ["steel posts", "top rail", "chain link"], piece(T => T.fence(-4, 0, 4, 0), 3));

  // the places with a name: each one built exactly where it stands in town, then brought to the middle of the stage
  const pdef = (id, num, name, role, palette, notes, parts, build) =>
    TK.def("set", id, { group: "Town places", num, name, role, src, status: "town", palette, notes, parts }, build);
  const place = (fn, s) => () => ({ group: P.piece(fn, s) });
  const R = P.RAIL, C0 = -150;
  // the crossing: posts, crossbucks, lamps and barrier machines from the town, the arms and the lamp faces added here
  const stripe = () => TK.canvas(256, 16, (x, w, h) => { for (let i = 0; i < 8; i++){ x.fillStyle = i % 2 ? "#1a1a1a" : "#f2c230"; x.beginPath(); x.moveTo(i*32, 0); x.lineTo(i*32 + 32, 0); x.lineTo(i*32 + 24, h); x.lineTo(i*32 - 8, h); x.fill(); } });
  const crossingModel = (down) => () => {
    const n0 = P.xings.length;
    const g = P.piece(T => { T.crossing(C0); T.layTrack(C0 - 18, C0 + 18);
      T.slab(C0 - 18, R.cor0, C0 + 18, R.cor1, -.75, -.45, "#6f6a62", TK.SURF.ballast);
      for (const [z0, z1] of [[R.cor0 - 9, R.cor0], [R.cor1, R.cor1 + 9]]){ T.slab(C0 - 3.5, z0, C0 + 3.5, z1, -.3, 0, "#3d3b38", TK.SURF.asphalt); for (const sx of [-1, 1]) T.slab(C0 + sx*3.5 - (sx > 0 ? 0 : 2.5), z0, C0 + sx*3.5 + (sx > 0 ? 2.5 : 0), z1, -.3, .15, "#9b968c", TK.SURF.concrete); }
      T.slab(C0 - 3.5, R.cor0, C0 + 3.5, R.cor1, -.3, -.005, "#3d3b38", TK.SURF.asphalt);
      for (const tz of [R.cor0 + .1, R.cor1 - .1]) for (const sx of [-1, 1]) T.fence(C0 + sx*4.2, tz, C0 + sx*17.5, tz, 1.7); }, 41);
    const xs = P.xings.splice(n0), tex = stripe(); tex.encoding = THREE.sRGBEncoding;
    const armM = new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }), lamps = [];
    for (const X of xs){ const piv = new THREE.Group(); piv.position.copy(X.pivot); const arm = new THREE.Mesh(new THREE.BoxGeometry(X.len, .07, .07), armM); arm.position.x = X.len/2*X.dir; piv.add(arm);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .02), new THREE.MeshBasicMaterial({ color: TK.lin("#ff2a1a"), toneMapped: false })); tip.position.set((X.len - .2)*X.dir, 0, .05); piv.add(tip);
      piv.rotation.z = down ? 0 : X.dir*1.5; g.add(piv);
      X.lamps.forEach((pt, i) => { const d = new THREE.Mesh(new THREE.CircleGeometry(.17, 16), new THREE.MeshBasicMaterial({ color: TK.lin("#3a0a06"), toneMapped: false })); d.position.copy(pt); d.rotation.y = X.ry; d.position.x += Math.sin(X.ry)*.005; d.position.z += Math.cos(X.ry)*.005; g.add(d); lamps.push({ d, i }); }); }
    return { group: g, update(t){ for (const L of lamps){ const on = down && (Math.floor(t*1.9) + L.i) % 2 === 0; L.d.material.color.copy(TK.lin(on ? "#ff3a1a" : "#3a0a06")).multiplyScalar(on ? 3 : 1); } } };
  };
  let q = 0; const pn = () => "P-" + String(++q).padStart(2, "0");
  pdef("pstation", pn(), "The station", "Wooden hall, two platforms, the footbridge", ["#6e5a46", "#e3d8c2", "#a6a196", "#5b6a74"],
    "The hall faces the square with its porch and clock. Walk in through the porch: a departure board hangs over the five ticket gates, three ticket machines and a fare chart line the west wall, a row of blue seats the east wall, with the ticket window, the kiosk, a clock, posters, bins and the yellow guide line. In the town a clerk works the window, an attendant stands by the gates, and people wait on both platforms. Behind it the two platforms with canopies, yellow tactile strips, vending machines and the footbridge over both tracks.",
    ["board hall on a stone footing", "porch with the clock", "five ticket gates", "departure board", "ticket machines and fare chart", "row of seats", "ticket window and kiosk", "two platforms with canopies", "tactile strips and white edges", "footbridge and stairs", "both tracks"],
    place(T => { T.buildStation(); T.layTrack(-50, 50); T.slab(-50, R.cor0, 50, R.cor1, -.75, -.45, "#6f6a62", TK.SURF.ballast); T.slab(-37, -14, 37, -4, 0, .12, "#9b9284", TK.SURF.paving); }, 11));
  pdef("pcrossing", pn(), "Lantern Crossing", "Where the line crosses Lantern lane", ["#f2c230", "#1d1d1d", "#2b2a28", "#ff2a1a"],
    "Both warning posts with the crossbucks and twin red lamps, the barrier machines, rubber panels between the rails, the fences either side. Barriers up, the way it stands most of the day.",
    ["two warning posts", "crossbucks", "twin red lamps", "barrier machines and arms", "rubber crossing panels", "both tracks", "fences"], crossingModel(false));
  pdef("pcrossing2", pn(), "Lantern Crossing, train coming", "Barriers down, lamps going", ["#ff2a1a", "#f2c230", "#1d1d1d"],
    "The same crossing a few seconds before a train. The arms are down and the lamps flash in turn. This is the frame the episode keeps coming back to.",
    ["barrier arms down", "lamps flashing in turn", "warning posts", "both tracks"], crossingModel(true));
  pdef("pportal", pn(), "Tunnel mouth", "Where the line goes into the hill", ["#9a958a", "#8f8a80", "#0a0a0a"],
    "An arched concrete face with a cap and stone wing walls. The lining runs eighty metres in and ends in black.",
    ["arched face", "cap beam", "wing walls", "lining", "black at the back", "track going in"],
    place(T => { const px = T.PORTALS[0] ?? -700; T.portal(px); T.layTrack(px - 80, px + 24); }, 13));
  pdef("pshrine", pn(), "The shrine on the terrace", "Hall, approach, lanterns and cedars", ["#7a2e22", "#2e3a36", "#c0432c", "#8f897e"],
    "A gate at the start of the approach, stone lanterns down both sides, the hall on its stone base with the rope over the front, the offering box, the board of prayer plaques, the guardian statues and the water basin, all inside a ring of cedars.",
    ["vermilion gate", "paved approach", "stone lanterns", "hall on a stone base", "sacred rope", "offering box", "prayer plaques", "guardian statues", "water basin", "ring of cedars"],
    place(T => T.buildShrine(), 17));
  pdef("pstair", pn(), "The long stair", "Up the terrace wall to the shrine", ["#8f897e", "#3a3633", "#c0432c"],
    "Thirty-six stone steps between two walls, iron rails, stone lanterns at the foot and the gate at the top.",
    ["36 stone steps", "side walls", "iron handrails", "stone lanterns", "gate at the top"], place(T => T.buildStair(), 19));
  pdef("pschool", pn(), "The school", "Three floors on the terrace", ["#d8d2c4", "#9aa0a0", "#a8946e", "#f0ede4"],
    "A long concrete block with balconies on every floor, the clock over the middle, a rail along the roof, the sand yard with goalposts at both ends and the fence round it.",
    ["three-storey block", "balconies on every floor", "the clock", "roof rail", "sand yard", "two goals", "fence and gate"], place(T => T.PLACE.school(), 23));
  pdef("pkonbini", pn(), "The corner store", "Open all night, by the square", ["#e9e6de", "#f4f2ec", "#c8352a", "#f2f8ff"],
    "You can walk in. Glass front with the sliding doors pushed open, eight lit fridges along the back, three stocked aisles, magazines under the window, the till with a hot case and a coffee machine. The clerk stands behind the counter in the town.",
    ["glass front, open doors", "lit sign band", "fridge wall", "three aisles", "till counter", "hot case", "coffee machine", "magazine rack", "two vending machines", "car park lines"], place(T => T.PLACE.konbini(), 29));
  pdef("plaundry", pn(), "The laundromat", "Washers behind the glass", ["#d6d2c8", "#2b3a4a", "#e4f2ff"],
    "Five washers in a row behind the front glass, the sign over the door, cold light all night.",
    ["front glass", "five washers", "sign", "tiled roof"], place(T => T.PLACE.laundry(), 31));
  pdef("pgarage", pn(), "Halcyon garage", "Two bays on the east road", ["#9a9c96", "#1f2a36", "#c8352a", "#1c1c1c"],
    "Two open bays under the board, a two-post lift, a stack of tyres, oil drums, the workbench and strip lights.",
    ["two bays", "Halcyon board", "two-post lift", "tyres", "oil drums", "workbench", "strip lights", "metal roof"], place(T => T.PLACE.garage(), 37));
  pdef("pbath", pn(), "The bathhouse", "Big roof, tall chimney", ["#4b3627", "#e4d9c3", "#2f3a48", "#8a5a44"],
    "Boards below and plaster above, the indigo curtain over the door, a big gabled roof and the tall chimney with its iron bands.",
    ["boards and plaster", "the board over the door", "indigo curtain", "pent roof", "gabled roof", "tall chimney"], place(T => T.PLACE.bath(), 43));
  pdef("ppagoda", pn(), "The pagoda", "Five roofs on the north hill", ["#e8dcc4", "#7a2e22", "#2e3a36", "#7a6a3a"],
    "Five storeys on a stone base, each roof a little smaller, red posts at every corner and the bronze spire with its rings.",
    ["stone base", "five storeys", "five roofs", "corner posts", "bronze spire with seven rings"], place(T => T.PLACE.pagoda(), 47));
  const homeParts = ["genkan with shoe shelf and step up", "living room with kotatsu", "kitchen with rice cooker and low table", "Kagari's tatami room", "engawa and side garden", "steep stair", "Mina's room under the roof", "skylight", "balcony", "carport", "block wall and gate"];
  pdef("phome", pn(), "Kagari and Mina's home", "Two storeys on the lane west of Lantern Crossing (a proposal)", ["#3d2d21", "#d9cfb9", "#3a3e45", "#bcad72", "#8a3a32"],
    "Boards below and plaster above, tiled roofs, the gate with the nameplate and the empty carport. Inside: the genkan, the living room with the kotatsu, the kitchen, Kagari's tatami room on the garden, and up the stair Mina's room with the skylight and the balcony.",
    homeParts, place(T => T.PLACE.home(), 53));
  pdef("phome1", pn(), "Kagari and Mina's home, roofs off", "Looking down into Mina's room", ["#a8865e", "#c8d6ec", "#2c3a5c", "#c9a24a"],
    "The same house with the roofs lifted: Mina's bed under where the skylight goes, her desk and telescope at the side window, the star chart, the balcony.",
    homeParts, place(T => T.PLACE.home({ cut: 1 }), 53));
  pdef("phome2", pn(), "Kagari and Mina's home, ground floor", "The rooms downstairs, top floor lifted off", ["#bcad72", "#8a3a32", "#e3d8bf", "#8e6a46"],
    "The ground floor from above: genkan, hall and stair, the living room with the kotatsu and the photograph on the chest, the kitchen and the plate left out, Kagari's room with the futon, the desk and car parts on newspaper.",
    homeParts, place(T => T.PLACE.home({ cut: 2 }), 53));

  // the town's cars
  const cars = [["kei", "Kei wagon", "Tall and narrow, the town's most common car", "#e8e6e0"], ["truck", "Kei truck", "Cab and a flat bed with drop sides", "#f0f0ea"], ["taxi", "Taxi", "Black, with the roof lamp", "#1d1f22"], ["van", "Delivery van", "Box van with a green stripe", "#e9e4d8"]];
  cars.forEach(([kind, name, role, col], i) => cdef("tc" + kind, "V-" + String(5 + i).padStart(2, "0"), name, role, [col, "#20262c", "#1a1a1a"], "Drives the town loops on the left, stops for the crossing barriers and for people.", ["body", "glass", "four wheels", "head and tail lights", "bumpers and plates"], () => P.car(kind, col)));
})();
