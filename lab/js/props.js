/* ============================================================
   AFTERLIGHT PROPS (AP0) — hand props, the ledger, guild kit, screens in the world.
   Every builder returns a THREE.Group in metres, resting on y = 0 unless noted.
   Hand props are built around their grip at the origin, long axis down -y like a held object.
============================================================ */
const PROP = {};
const C = { amber: "#f3b665", violet: "#b05aff", star: "#cfe6ff", ink: "#0c0b10", maroon: "#6b2230", brass: "#b8893e", gold: "#c9a54a", cream: "#e8dcc6", halcyon: "#ece8dd" };
TK.extrude = (shape, depth, bev = .002, seg = 2) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: seg, curveSegments: 10 }); g.translate(0, 0, -depth/2); g.deleteAttribute("uv"); return g; };
TK.shieldShape = (w, h) => { const s = new THREE.Shape(), r = w*.12; s.moveTo(-w/2 + r, h/2); s.lineTo(w/2 - r, h/2); s.quadraticCurveTo(w/2, h/2, w/2, h/2 - r); s.lineTo(w/2, h*.05);
  s.quadraticCurveTo(w/2, -h*.28, 0, -h/2); s.quadraticCurveTo(-w/2, -h*.28, -w/2, h*.05); s.lineTo(-w/2, h/2 - r); s.quadraticCurveTo(-w/2, h/2, -w/2 + r, h/2); return s; };
/* the Halcyon crest: a shield with a sunrise (half sun, five rays) over a horizon bar. Faces +z. */
PROP.crest = (w = .1, o = {}) => { const h = w*1.18, t = w*.08, parts = [];
  parts.push([TK.extrude(TK.shieldShape(w, h), t, t*.25), o.base || "#f4f1ea", "s"]);
  const rim = TK.shieldShape(w*1.08, h*1.08); rim.holes.push(TK.shieldShape(w*.94, h*.94)); parts.push([TK.extrude(rim, t*1.2, t*.15), o.gold || C.gold, "m"]);
  const sun = new THREE.Shape(); sun.absarc(0, 0, w*.2, 0, PI, false); sun.lineTo(w*.2, 0); parts.push([TK.at(TK.extrude(sun, t*.6, t*.1), [0, -h*.02, t*.55]), o.sun || C.gold, "m"]);
  for (let i = 0; i < 5; i++){ const a = PI*(.12 + i*.19); parts.push([TK.at(TK.blk(w*.045, w*.15, t*.5, .3), [cs(a)*w*.31, -h*.02 + sn(a)*w*.31, t*.55], [0, 0, a - PI/2]), o.sun || C.gold, "m"]); }
  parts.push([TK.at(TK.blk(w*.62, w*.05, t*.5, .3), [0, -h*.07, t*.55]), o.sun || C.gold, "m"]);
  return TK.model(parts, { wear: .03 }); };

/* ---- the AFTERLIGHT ledger (bible: maroon cloth, stitched spine, brass corners, two-square sigil, amber page edges, strap, paper tag) ---- */
PROP.book = (o = {}) => {
  const W = .2, D = .27, T = .046, ct = .0045, g = new THREE.Group(); g.name = "ledger";
  const cloth = (p, n) => { const s = Math.sin(p.x*900)*Math.sin(p.z*900); return s > .6 ? "#5f1d29" : "#6b2230"; };
  const back = TK.part(g, "back cover", [[TK.at(TK.blk(W, ct, D, .25), [0, ct/2, 0]), cloth]], { ex: [0, -1, 0] });
  const pages = TK.part(g, "pages", [[TK.at(TK.blk(W - .012, T - ct*2, D - .012, .08), [.003, T/2, 0]), (p, n) => Math.abs(n.y) > .8 ? "#efe3c8" : (Math.sin(p.y*2200) > 0 ? "#e2a457" : "#f0bd6e")]], { ex: [0, 0, 0] });
  const edgeGlow = new THREE.Mesh(TK.at(TK.blk(W - .009, T - ct*2 - .002, D - .009, .08), [.003, T/2, 0]), TK.glowMat(C.amber, 1.8)); edgeGlow.visible = false; edgeGlow.userData.fxOnly = true; edgeGlow.material = edgeGlow.material.clone(); edgeGlow.material.userData.fxOnly = true; pages.add(edgeGlow);
  const spine = TK.part(g, "spine", [[TK.at(TK.blk(.012, T + .002, D + .002, .45), [-W/2 + .002, T/2, 0]), "#5a1b26"],
    ...[...Array(9)].map((_, i) => [TK.at(TK.blk(.004, .0025, .008, .4), [-W/2 - .004, T/2 + (i % 2 ? .007 : -.007), -D/2 + .02 + i*.029]), "#e8c890"])], { ex: [-1, 0, 0] }); // stitches
  const hinge = new THREE.Group(); hinge.position.set(-W/2 + .004, T - ct/2, 0); g.add(hinge); hinge.name = "cover hinge"; hinge.userData.part = "front cover"; hinge.userData.ex = new THREE.Vector3(0, 1, 0);
  const cov = [[TK.at(TK.blk(W, ct, D, .25), [W/2 - .004, 0, 0]), cloth]];
  for (const [sx, sz] of [[1, 1], [1, -1]]) cov.push([TK.at(TK.blk(.03, ct*1.5, .03, .3), [W - .019, 0, sz*(D/2 - .011)]), C.brass, "m"]);
  // two-square sigil (embossed amber) and the title plate
  cov.push([TK.at(TK.blk(.05, .0016, .05, .1), [W*.5, ct/2 + .0008, -.02], [0, PI/4, 0]), "#d9a052", "m"], [TK.at(TK.blk(.034, .0018, .034, .1), [W*.5 + .012, ct/2 + .0016, -.008], [0, PI/4, 0]), "#f3c27a", "m"]);
  cov.push([TK.at(TK.blk(.15, .001, .028, .3), [W*.5, ct/2 + .0005, .072]), "#55192a"]);
  hinge.add(TK.model(cov));
  const sig = new THREE.Mesh(TK.at(TK.blk(.052, .0012, .052, .1), [W*.5 - .004, ct/2 + .002, -.02], [0, PI/4, 0]), TK.glowMat(C.amber, 2.2)); sig.material = sig.material.clone(); sig.material.userData.fxOnly = true; sig.visible = false; hinge.add(sig);
  const title = TK.decal(TK.label("AFTERLIGHT", { size: 52, col: "#f3b665", spacing: 8, font: "'Cinzel', 'Spline Sans', serif" }), .13, .032); title.rotation.x = -PI/2; title.position.set(W*.5 - .004, ct/2 + .0015, .072); hinge.add(title);
  for (const sz of [1, -1]) back.add(TK.model([[TK.at(TK.blk(.03, ct*1.5, .03, .3), [W/2 - .015, ct/2, sz*(D/2 - .011)]), C.brass, "m"]]));
  // strap: a cloth band around the closed book, latched by a brass stud
  const strap = TK.part(g, "strap", [[TK.at(TK.blk(.018, .002, D*.3, .3), [W/2 + .006, T - .002, 0], [0, PI/2, 0]), "#3e1018"], [TK.at(TK.blk(.002, T + .004, .018, .3), [W/2 + .011, T/2, 0]), "#3e1018"], [TK.at(TK.blk(.012, .006, .012, .45), [W/2 + .0135, T*.6, 0]), C.brass, "m"]], { ex: [1, 0, 0] });
  // first page writing, seen when open
  const page = TK.decal(TK.canvas(256, 340, (x, w, h) => { x.fillStyle = "#efe3c8"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(120,80,40,.18)"; for (let y = 40; y < h; y += 22){ x.beginPath(); x.moveTo(18, y); x.lineTo(w - 18, y); x.stroke(); }
    x.fillStyle = "#9a5a22"; x.font = `600 30px ${TK.HAND}`; x.textAlign = "center"; x.fillText("AFTERLIGHT", w/2, 70); x.font = `400 22px ${TK.HAND}`; x.fillText("has chosen you.", w/2, 104);
    x.strokeStyle = "#c58a3a"; x.lineWidth = 3; x.strokeRect(w/2 - 22, 150, 30, 30); x.strokeRect(w/2 - 8, 164, 30, 30); }), W - .02, D - .02, { transparent: false, dim: .95 });
  page.rotation.x = -PI/2; page.position.set(.003, T - ct - .0002, 0); page.visible = false; pages.add(page); g.userData.page = page;
  // the separate paper tag, tied to the strap by string
  const tag = PROP.tag(); tag.position.set(W/2 + .07, .001, D*.18); tag.rotation.y = -.3; g.add(tag); tag.name = "tag"; tag.userData.part = "tag"; tag.userData.ex = new THREE.Vector3(1, 0, .4);
  const str = TK.model([[TK.strip([[W/2 + .013, T*.6, 0], [W/2 + .04, .01, .03], [W/2 + .055, .002, .045]], .0016, .0016, { seg: 8, n: 2 }), "#d8c9a7"]]); g.add(str);
  g.userData.halo = TK.halo(g, [0, T + .03, 0], C.amber, .5, 0); g.userData.halo.visible = false;
  g.userData.set = st => { const open = st === "open" || st === "glow", glow = st === "glow";
    g.userData.openT = open ? 1 : 0; edgeGlow.visible = glow; sig.visible = glow; page.visible = open; g.userData.halo.visible = glow; g.userData.halo.userData.vis0 = glow; strap.visible = !open; tag.visible = !open && o.tag !== false; str.visible = tag.visible; };
  g.userData.tick = (t, dt) => { const k = 1 - Math.exp(-dt*5), a = (g.userData.openT || 0)*PI*.96; hinge.rotation.z += (a - hinge.rotation.z)*k;
    if (edgeGlow.visible){ const p = 1.4 + Math.sin(t*3)*.5; edgeGlow.material.color.copy(TK.lin(C.amber)).multiplyScalar(p); g.userData.halo.material.opacity = .35 + Math.sin(t*3)*.12; } };
  g.userData.set(o.state || "closed"); if (o.tag === false){ tag.visible = false; str.visible = false; }
  return g;
};
PROP.tag = () => { const g = new THREE.Group(), s = new THREE.Shape(), w = .045, h = .075, n = .012;
  s.moveTo(-w/2, -h/2); s.lineTo(w/2, -h/2); s.lineTo(w/2, h/2 - n); s.lineTo(w/2 - n, h/2); s.lineTo(-w/2 + n, h/2); s.lineTo(-w/2, h/2 - n); s.lineTo(-w/2, -h/2);
  const hole = new THREE.Path(); hole.absarc(0, h/2 - .01, .0035, 0, PI*2, true); s.holes.push(hole);
  const m = TK.model([[TK.at(TK.extrude(s, .0006, 0), [0, .0003, 0], [-PI/2, 0, 0]), "#efe2c4"], [TK.at(TK.blk(.009, .0008, .009, .5), [0, .0006, -h/2 + .01]), "#c9b48a"]]); g.add(m);
  const d = TK.decal(TK.canvas(128, 200, (x, W, H) => { x.fillStyle = "#3a2516"; x.font = `600 34px ${TK.HAND}`; x.textAlign = "center"; x.save(); x.translate(W/2, H*.6); x.rotate(-.12); x.fillText("For", 0, -18); x.fillText("Kagari.", 0, 18); x.restore(); }), w*.95, h*.8);
  d.rotation.x = -PI/2; d.position.set(0, .0012, .004); g.add(d); return g; };

/* ---- phones: Kagari's (rugged brown case), Mina's (cream sticker case), a generic one ---- */
PROP.phone = (kind = "kagari", screen) => { const g = new THREE.Group(), W = .072, H = .152, T = .009;
  const body = kind === "kagari" ? "#5c4030" : kind === "mina" ? "#efe4cf" : "#2a2b30";
  const parts = [[TK.blk(W, H, T, .22), body, kind === "generic" ? "s" : undefined], [TK.at(TK.blk(W*.9, H*.94, .002, .12), [0, 0, T/2]), "#101014", "s"]];
  if (kind === "kagari"){ for (const sx of [-1, 1]) for (const sy of [-1, 1]) parts.push([TK.at(TK.blk(.016, .016, T*1.3, .45), [sx*(W/2 - .006), sy*(H/2 - .006), 0]), "#3e2a1f"]); parts.push([TK.at(TK.blk(.02, .02, .003, .4), [-.016, H/2 - .022, -T/2 - .001]), "#22201e"]); }
  if (kind === "mina"){ const st = ["#f2c230", "#8fc6e8", "#e88f8f", "#b9e08a"]; for (let i = 0; i < 5; i++) parts.push([TK.at(TK.blk(.016 + (i % 2)*.006, .016, .0015, .5), [(sn(i*3.7))*.02, -.045 + i*.022, -T/2 - .0008], [0, 0, i*.6]), st[i % 4]]); parts.push([TK.at(TK.blk(.018, .018, .003, .4), [-.017, H/2 - .022, -T/2 - .001]), "#2a2a2e"]); }
  g.add(TK.model(parts));
  const scr = TK.decal(screen || PROP.lockTex(), W*.86, H*.9, { glow: true, transparent: false }); scr.position.z = T/2 + .0015; g.add(scr); g.userData.screen = scr;
  return g; };
PROP.lockTex = () => TK.canvas(144, 300, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#1b1530"); g.addColorStop(1, "#3a1f2e"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = "#f2ead8"; x.font = `300 46px ${TK.FONT}`; x.textAlign = "center"; x.fillText("11:58", w/2, 92); x.font = `500 12px ${TK.FONT}`; x.fillText("Thursday", w/2, 112); });

PROP.keys = () => { const g = new THREE.Group(), parts = [];
  const ring = new THREE.TorusGeometry(.016, .0018, 8, 24); parts.push([ring, "#b9b5ad", "m"]);
  parts.push([TK.at(TK.blk(.012, .05, .003, .3), [.004, -.04, 0], [0, 0, .15]), "#c7c2b8", "m"], [TK.at(TK.blk(.022, .02, .006, .35), [.0, -.014, 0], [0, 0, .15]), "#1c1c1e", "s"]);
  parts.push([TK.at(TK.blk(.01, .042, .0025, .3), [-.008, -.036, .003], [0, 0, -.25]), "#cdb56a", "m"]);
  // red hatchback charm on a short chain
  const car = [[TK.at(TK.blk(.032, .011, .016, .35), [-.024, -.058, 0]), "#9d2f22"], [TK.at(TK.blk(.019, .008, .014, .35, { taper: .7 }), [-.026, -.049, 0]), "#9d2f22"], [TK.at(TK.blk(.016, .005, .0145, .4), [-.026, -.048, 0]), "#24303a", "s"],
    [TK.at(TK.blk(.007, .009, .0162, .4), [-.013, -.058, 0]), "#e8dcc6"]];
  for (const x of [-.034, -.014]) car.push([TK.at(new THREE.CylinderGeometry(.004, .004, .017, 10), [x, -.064, 0], [PI/2, 0, 0]), "#1a1a1a"]);
  parts.push(...car, [TK.strip([[0, -.016, 0], [-.012, -.03, 0], [-.022, -.044, 0]], .0016, .0016, { seg: 6, n: 2 }), "#a9a59c", "m"]);
  g.add(TK.model(parts)); return g; };
PROP.flashlight = () => TK.model([[TK.at(new THREE.CylinderGeometry(.017, .017, .16, 16), [0, -.06, 0]), "#f2f0ea", "s"], [TK.at(new THREE.CylinderGeometry(.026, .018, .045, 16), [0, -.16, 0]), "#1b1b1e", "s"],
  [TK.at(new THREE.CylinderGeometry(.021, .021, .004, 16), [0, -.184, 0]), "#fff3d6", "e#fff3d6:2"], [TK.at(TK.blk(.012, .024, .006, .4), [0, -.04, .016]), "#1b1b1e"], [TK.at(TK.blk(.02, .004, .02, .3), [0, .02, 0]), "#1b1b1e"],
  [TK.at(new THREE.CylinderGeometry(.0172, .0172, .02, 16), [0, -.11, 0]), C.gold, "m"]]);
PROP.telescope = () => TK.model([[TK.at(new THREE.CylinderGeometry(.013, .013, .07, 16), [0, -.03, 0]), "#b98d43", "m"], [TK.at(new THREE.CylinderGeometry(.016, .016, .06, 16), [0, -.09, 0]), "#a67a36", "m"], [TK.at(new THREE.CylinderGeometry(.019, .019, .05, 16), [0, -.14, 0]), "#8c6530", "m"],
  [TK.at(new THREE.CylinderGeometry(.021, .021, .012, 16), [0, -.166, 0]), "#2b2520", "s"], [TK.at(new THREE.CylinderGeometry(.0175, .0175, .003, 16), [0, -.172, 0]), "#9ec4ee", "g"], [TK.at(new THREE.CylinderGeometry(.015, .015, .016, 16), [0, .008, 0]), "#2b2520", "s"]]);
PROP.remote = () => { const p = [[TK.blk(.045, .16, .02, .35), "#2a2a2e", "s"]]; for (let i = 0; i < 12; i++) p.push([TK.at(TK.blk(.009, .007, .004, .5), [-.012 + (i % 3)*.012, .04 - Math.floor(i/3)*.014, .01]), i === 0 ? "#c83a2a" : "#8a8a90"]); return TK.model(p); };
/* clipboard with the contract: red wax seal and ribbon (Director Sugi) */
PROP.clipboard = () => { const p = [[TK.blk(.23, .32, .008, .08), "#8a6a48"], [TK.at(TK.blk(.21, .29, .002, .05), [0, -.006, .005]), "#f1ead9"], [TK.at(TK.blk(.09, .03, .014, .35), [0, .15, .006]), "#a7a8ab", "m"]];
  for (let i = 0; i < 9; i++) p.push([TK.at(TK.blk(.15 - (i % 3)*.03, .004, .001, .3), [-.015 + (i % 3)*.015, .1 - i*.022, .0065]), "#8d877a"]);
  p.push([TK.at(new THREE.CylinderGeometry(.022, .024, .006, 14), [.06, -.1, .009], [PI/2, 0, 0]), "#a3262a", "s"], [TK.strip([[.06, -.1, .008], [.075, -.13, .008], [.085, -.165, .008]], .012, .002, { seg: 6 }), "#8e1f24", "s"], [TK.strip([[.06, -.1, .008], [.045, -.135, .008], [.04, -.168, .008]], .012, .002, { seg: 6 }), "#8e1f24", "s"]);
  const g = TK.model(p), cr = PROP.crest(.03); cr.position.set(-.07, .11, .009); g.add(cr); return g; };
PROP.folder = () => { const g = TK.model([[TK.blk(.25, .33, .016, .1), "#6a4630"], [TK.at(TK.blk(.012, .33, .018, .4), [-.12, 0, 0]), "#56371f"], [TK.at(TK.blk(.2, .28, .002, .15), [.005, 0, .0085]), "#7a5236"]]); const c = PROP.crest(.07); c.position.set(.005, .03, .012); g.add(c); return g; };
PROP.crate = () => { const g = new THREE.Group(), S = .55, parts = [[TK.blk(S, S*.7, S*.75, .06), "#efece4", "s"]];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) parts.push([TK.at(TK.blk(.06, .06, .06, .2), [sx*(S/2 - .022), S*.35 + sy*(S*.35 - .022), sz*(S*.375 - .022)]), C.gold, "m"]);
  for (const sx of [-1, 1]) parts.push([TK.at(TK.blk(.012, .05, .14, .4), [sx*(S/2 + .004), S*.15, 0]), "#2a2a2e"]);
  for (const y of [S*.12, S*.58]) parts.push([TK.at(TK.blk(S*1.005, .012, S*.755, .1), [0, y, 0]), "#d9d4c6", "s"]);
  g.add(TK.model(parts)); g.children[0].position.y = S*.35; const c = PROP.crest(.14); c.position.set(0, S*.36, S*.375 + .006); g.add(c); return g; };
PROP.badge = (rank = "B") => { const g = new THREE.Group(), w = .05; g.add(TK.model([[TK.extrude(TK.shieldShape(w, w*1.2), .006, .0015), C.gold, "m"], [TK.at(TK.extrude(TK.shieldShape(w*.8, w*.96), .004, .001), [0, 0, .003]), "#7d5f22", "m"]]));
  const d = TK.decal(TK.label(rank, { w: 128, h: 128, size: 96, col: "#f8e3a8", font: "'Cinzel', serif" }), w*.7, w*.7); d.position.set(0, .002, .0065); g.add(d); return g; };
PROP.glasses = (col = "#8e2a2b") => { const w = .193, parts = [], lw = .139, lh = .119, t = .018, gap = .041, cx = gap/2 + lw/2;
  for (const s of [-1, 1]){ parts.push([TK.at(TK.blk(lw, t, .012, .3), [s*cx, lh/2 - t/2, 0]), col], [TK.at(TK.blk(lw, t, .012, .3), [s*cx, -lh/2 + t/2, 0]), col], [TK.at(TK.blk(t*.95, lh, .012, .3), [s*(gap/2 + t/2), 0, 0]), col], [TK.at(TK.blk(t*.95, lh, .012, .3), [s*(gap/2 + lw - t/2), 0, 0]), col]);
    parts.push([TK.at(TK.blk(.014, .014, .17, .3), [s*(gap/2 + lw - .006), lh/2 - .02, -.085]), col], [TK.at(TK.blk(.014, .04, .02, .35), [s*(gap/2 + lw - .006), lh/2 - .04, -.17], [.5, 0, 0]), col]); }
  parts.push([TK.at(TK.blk(gap + t, t*1.1, .012, .3), [0, lh*.12, 0]), col]);
  for (const s of [-1, 1]) parts.push([TK.at(TK.blk(lw - t*1.6, lh - t*1.6, .002, .3), [s*cx, 0, 0]), "#fff", "g"]);
  const g = TK.model(parts); g.position.y = lh/2 + .005; const o = new THREE.Group(); o.add(g); return o; };
PROP.lantern = (lit = true) => { const g = new THREE.Group(), H = .5, R = .18, rings = [];
  for (let i = 0; i <= 8; i++){ const t = i/8; rings.push(TK.ring(H*.1 + t*H*.8, R*(.75 + sn(t*PI)*.3), R*(.75 + sn(t*PI)*.3), 2.2)); }
  g.add(TK.model([[TK.loft(rings, 24, {}), (p) => (Math.abs(((p.y - .05)/(H*.8)*8) % 1 - .5) < .06 ? "#8e2e22" : "#d8472f")], [TK.at(new THREE.CylinderGeometry(R*.62, R*.66, H*.1, 18), [0, H*.05, 0]), "#1f1b19", "s"], [TK.at(new THREE.CylinderGeometry(R*.62, R*.6, H*.1, 18), [0, H*.95, 0]), "#1f1b19", "s"],
    [TK.at(TK.blk(.012, .3, .012, .3), [0, H + .15, 0]), "#1f1b19"]]));
  if (lit){ g.add(TK.model([[TK.at(new THREE.SphereGeometry(R*.62, 16, 12), [0, H*.5, 0]), "#ffb46a", "e#ffb46a:1.6"]])); g.children[0].children.forEach(m => { if (m.material && !m.material.userData.glow) { m.material = m.material.clone(); m.material.emissive = TK.lin("#ff7a3a"); m.material.emissiveIntensity = .55; m.material.vertexColors = true; } }); TK.halo(g, [0, H*.5, 0], "#ff9a55", 1.4, .5); }
  return g; };
PROP.target = () => { const g = new THREE.Group(), p = [];
  p.push([TK.at(TK.blk(.12, 1.25, .12, .1), [0, .625, 0]), "#8b6a45"], [TK.at(TK.blk(.6, .1, .1, .1), [0, 1.05, 0]), "#8b6a45"], [TK.at(TK.blk(.08, .45, .08, .1), [.0, 1.45, 0]), "#8b6a45"]);
  for (const s of [-1, 1]) p.push([TK.at(TK.blk(.08, .3, .32, .1), [0, .06, s*.2], [s*.6, 0, 0]), "#7a5b38"], [TK.at(TK.blk(.08, .3, .32, .1), [s*.2, .06, 0], [0, 0, -s*.6]), "#7a5b38"]);
  const disc = []; for (let i = 0; i < 4; i++) disc.push([TK.at(new THREE.CylinderGeometry(.3 - i*.07, .3 - i*.07, .04 + i*.004, 28), [0, 1.45, .06 + i*.002], [PI/2, 0, 0]), ["#e6d7b6", "#b5452e", "#e6d7b6", "#b5452e"][i]]);
  p.push(...disc); for (let i = 0; i < 5; i++) p.push([TK.at(TK.blk(.02, .02, .07, .4), [sn(i*2.3)*.16, 1.45 + cs(i*1.7)*.15, .1], [.2, .3, 0]), "#5e4a35"]); // nicks from practice
  g.add(TK.model(p)); return g; };
/* CRT TV with the news (Part 7): BREAKING ///, 204 DEAD, LANTERN CROSSING, HARU ISHIDA */
PROP.newsTex = (o = {}) => TK.canvas(512, 384, (x, w, h) => { x.fillStyle = "#16202c"; x.fillRect(0, 0, w, h);
  const g = x.createLinearGradient(0, 0, 0, h*.7); g.addColorStop(0, "#2b3d52"); g.addColorStop(1, "#0f1620"); x.fillStyle = g; x.fillRect(0, 0, w, h*.72);
  x.fillStyle = "#6a3a7a"; x.globalAlpha = .45; for (let i = 0; i < 5; i++){ x.beginPath(); x.ellipse(120 + i*70, 210 - (i % 2)*20, 40, 70, 0, 0, PI*2); x.fill(); } x.globalAlpha = 1;
  x.fillStyle = "#c62828"; x.fillRect(0, h*.62, w, 46); x.fillStyle = "#fff"; x.font = `800 30px ${TK.FONT}`; x.fillText("BREAKING ///", 16, h*.62 + 33);
  x.fillStyle = "#f4efe6"; x.fillRect(0, h*.62 + 46, w, 64); x.fillStyle = "#151515"; x.font = `800 34px ${TK.FONT}`; x.fillText(o.line || "204 DEAD · LANTERN CROSSING", 16, h*.62 + 92);
  x.fillStyle = "#0e0e10"; x.fillRect(0, h - 36, w, 36); x.fillStyle = "#f3b665"; x.font = `600 20px ${TK.FONT}`; x.fillText(o.name || "MISSING: HARU ISHIDA", 16, h - 11);
  x.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1); });
PROP.crt = () => { const g = new THREE.Group(), W = .58, H = .46, D = .46;
  g.add(TK.model([[TK.at(TK.blk(W, H, D*.55, .12), [0, H/2, D*.18]), "#3a3632"], [TK.at(TK.blk(W*.74, H*.7, D*.5, .25, { taper: .9 }), [0, H/2, -D*.28]), "#33302c"], [TK.at(TK.blk(W*.78, H*.76, .02, .2), [-.04, H/2 + .01, D*.45 + .005]), "#141414", "s"],
    [TK.at(TK.blk(.09, H*.7, .02, .2), [W/2 - .06, H/2, D*.45 + .005]), "#2a2725"], ...[0, 1].map(i => [TK.at(new THREE.CylinderGeometry(.014, .014, .02, 12), [W/2 - .06, H*.7 - i*.07, D*.46 + .006], [PI/2, 0, 0]), "#8a8580", "m"]),
    [TK.at(TK.blk(.005, .26, .005, .3), [-.09, H + .12, -.05], [0, 0, .5]), "#a9a6a0", "m"], [TK.at(TK.blk(.005, .26, .005, .3), [.06, H + .12, -.05], [0, 0, -.45]), "#a9a6a0", "m"]]));
  const scr = TK.decal(PROP.newsTex(), W*.72, H*.66, { glow: true, transparent: false }); scr.position.set(-.04, H/2 + .01, D*.45 + .017); g.add(scr); g.userData.screen = scr;
  TK.halo(g, [-.04, H/2, D*.5 + .2], "#8fb4ff", .9, .18); return g; };
PROP.washer = (n = 0) => { const g = new THREE.Group(), W = .6, H = .85, D = .62, p = [[TK.at(TK.blk(W, H, D, .04), [0, H/2, 0]), "#eceae4", "s"], [TK.at(TK.blk(W*.98, .14, .02, .2), [0, H - .08, D/2 + .006]), "#d8d4cc", "s"],
  [TK.at(new THREE.TorusGeometry(.19, .03, 12, 36), [0, H*.46, D/2 + .02]), "#b7b9bd", "m"], [TK.at(new THREE.CylinderGeometry(.165, .165, .02, 32), [0, H*.46, D/2 + .01], [PI/2, 0, 0]), "#9fb6c4", "g"],
  [TK.at(new THREE.CylinderGeometry(.16, .16, .01, 32), [0, H*.46, D/2 - .03], [PI/2, 0, 0]), n % 2 ? "#5577a0" : "#c9b38c"], [TK.at(new THREE.CylinderGeometry(.028, .028, .02, 16), [.2, H - .08, D/2 + .02], [PI/2, 0, 0]), "#3a3a40", "s"],
  [TK.at(TK.blk(.09, .04, .01, .3), [-.17, H - .08, D/2 + .02]), "#1e2a22", "s"], [TK.at(TK.blk(.06, .018, .004, .3), [-.17, H - .08, D/2 + .026]), "#7dff9a", "e#7dff9a:1.4"]];
  g.add(TK.model(p)); return g; };
PROP.plaque = () => { const g = new THREE.Group(); g.add(TK.model([[TK.at(TK.blk(.9, .5, .04, .08), [0, .25, 0]), "#1d1c20", "s"], [TK.at(TK.blk(.86, .46, .01, .08), [0, .25, .022]), "#26252a", "s"]]));
  const c = PROP.crest(.24); c.position.set(-.26, .25, .04); g.add(c); const d = TK.decal(TK.label("HALCYON", { size: 70, col: "#e8c86e", spacing: 10, font: "'Cinzel', serif" }), .5, .12); d.position.set(.13, .29, .028); g.add(d);
  const d2 = TK.decal(TK.label("GUILD · SOUTH GARAGE", { size: 34, col: "#b9ad93", spacing: 6 }), .5, .07); d2.position.set(.13, .19, .028); g.add(d2); return g; };
