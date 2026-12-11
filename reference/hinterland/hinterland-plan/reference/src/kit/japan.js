/* ============================================================
   JAPAN KIT — shrine, street and village props (port to src/game/world/props/japan/*.ts)
   Soft style only (soft.js). Origin at ground centre, +Y up, front faces -Z (like the vehicles).
   Each banner id (S1…) matches its sheet in docs/plan/MODELS.md (dims, palette, 4 views, LOD, colliders).
============================================================ */
const JP = {
  vermilion: [C("#A8402C"), C("#D2553A"), C("#E98663")],
  ink: [C("#262321"), C("#3A3532"), C("#55504A")],
  stone: [C("#7E786D"), C("#A7A194"), C("#CFC8B8")],
  wood: [C("#5E412E"), C("#8A6446"), C("#B88E66")],
  tile: [C("#3E4652"), C("#56606E"), C("#7C8796")],
  plaster: [C("#C9BFAA"), C("#E6DECB"), C("#F6F1E4")],
  moss: [C("#4D6436"), C("#728B48")],
};
const paintTone = (geo, P, bias = 0, nz = .12, f = 1.4) => paintSmooth(geo, (v, n) => tone3(P[0], P[1], P[2], n.y*.35 + .45 + bias, n3(v.x*f, v.y*f, v.z*f)*nz));

/* ============ S1 TORII (vermilion gate; shrine paths, hilltops, one standing in the sea) ============ */
function buildTorii(W = 4.2, H = 4.6){
  const g = new THREE.Group(), ver = softMat(), inkM = softMat();
  for (const s of [-1, 1]){
    const post = paintTone(rcyl(.2, .24, H, .05, 20), JP.vermilion, 0, .05); add(g, post, ver, [s*W/2, H/2, 0], [0, 0, -s*.025]);
    const foot = paintTone(rcyl(.3, .32, .45, .08, 20), JP.ink); add(g, foot, inkM, [s*W/2, .22, 0]);
  }
  // nuki (lower beam) + kasagi (top lintel, curved up at the ends) + shimaki (black cap)
  add(g, paintTone(rbox(W + .9, .26, .2, .06, 3), JP.vermilion, .05, .04), ver, [0, H*.74, 0]);
  const curve = (len, h, d, lift, P, y, r = .07) => {
    const geo = rbox(len, h, d, r, 4), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i)/(len/2); p.setY(i, p.getY(i) + lift*x*x*x*x); }
    geo.computeVertexNormals(); paintTone(geo, P, 0, .04); add(g, geo, softMat(), [0, y, 0]);
  };
  curve(W + 1.7, .3, .42, .32, JP.vermilion, H + .08);
  curve(W + 2.0, .16, .48, .4, JP.ink, H + .3, .06);
  add(g, paintTone(rbox(.22, .6, .16, .04, 3), JP.vermilion), ver, [0, H*.86, 0]);   // gakuzuka (centre strut)
  return g;
}

/* ============ S2 TŌRŌ (stone lantern; glows warm at dusk) ============ */
function buildToro(H = 1.9){
  const g = new THREE.Group(), st = softMat();
  const part = (geo, y) => add(g, paintTone(geo, JP.stone, 0, .18, 3), st, [0, y, 0]);
  part(rcyl(.42, .48, .22, .06, 6), .11);          // base (hexagonal = 6 segs, rounded)
  part(rcyl(.13, .16, H*.4, .04, 16), .22 + H*.2);  // post
  part(rcyl(.36, .3, .16, .05, 6), .3 + H*.4);      // platform
  const firebox = rbox(.42, .38, .42, .05, 3); part(firebox, .57 + H*.4);
  add(g, new THREE.PlaneGeometry(.2, .2), glow("#FFC879", 1.4), [0, .57 + H*.4, -.215]);
  add(g, new THREE.PlaneGeometry(.2, .2), glow("#FFC879", 1.4), [0, .57 + H*.4, .215], [0, Math.PI, 0]);
  const roof = rcyl(.04, .58, .3, .06, 6); part(roof, .92 + H*.4);
  part(blob(.09, 2, .05), 1.12 + H*.4);             // hōju (jewel)
  // moss collar on the roof
  const mc = rcyl(.3, .5, .08, .03, 6); paintSmooth(mc, () => mixC(JP.moss[0], JP.moss[1], .5)); add(g, mc, st, [0, .99 + H*.4, 0]);
  return g;
}

/* ============ S3 HOKORA (tiny roadside shrine with rope + paper streamers) ============ */
function buildHokora(){
  const g = new THREE.Group();
  add(g, paintTone(rbox(1.4, .5, 1.1, .08, 3), JP.stone, 0, .2, 3), softMat(), [0, .25, 0]);          // stone plinth
  add(g, paintTone(rbox(.9, .8, .7, .05, 3), JP.wood), softMat(), [0, .9, 0]);                          // body
  const roof = rbox(1.3, .12, 1.1, .05, 3), p = roof.attributes.position;
  for (let i = 0; i < p.count; i++){ const z = p.getZ(i); p.setY(i, p.getY(i) - Math.abs(z)*.45 + (Math.abs(p.getX(i)) > .55 ? .05 : 0)); }
  roof.computeVertexNormals(); add(g, paintTone(roof, JP.tile), softMat(), [0, 1.45, 0]);
  add(g, paintTone(rbox(.5, .5, .04, .02, 2), JP.wood, -.3), softMat(), [0, .9, -.36]);                  // doors
  // shimenawa rope + 3 shide streamers
  const rope = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.5, 1.22, -.38), new THREE.Vector3(0, 1.1, -.42), new THREE.Vector3(.5, 1.22, -.38)), 16, .035, 8);
  paintSmooth(rope, () => C("#D9C79A")); add(g, rope, softMat());
  for (const x of [-.25, 0, .25]){ const sd = rbox(.07, .22, .01, .004, 1); paintSmooth(sd, () => C("#F7F4EC")); add(g, sd, sway(.05), [x, 1.0, -.43]); }
  // offerings: two tiny cups + a red pinwheel (spins in wind)
  for (const x of [-.2, .2]) add(g, paintSmooth(rcyl(.05, .04, .06, .015, 12), () => C("#EDE7DA")), softMat(), [x, .53, -.45]);
  return g;
}

/* ============ S4 VENDING MACHINE (glows at night; buy a warm drink = small heal of the soul) ============ */
function buildVending(hue = "#5C86B8"){
  const g = new THREE.Group();
  const body = rbox(1.0, 1.85, .78, .06, 3); paintSmooth(body, (v, n) => tone3(C("#CFCBC2"), C("#E9E6DE"), C("#F8F6F0"), n.y*.3 + .5, 0));
  add(g, body, softMat(), [0, .95, 0]);
  add(g, paintSmooth(rbox(.92, .55, .04, .02, 2), () => C(hue)), softMat(), [0, 1.55, -.39]);                  // header
  add(g, new THREE.PlaneGeometry(.84, .62), glow("#F3EBD8", .9), [0, 1.05, -.395]);                              // lit display
  const cols = ["#D9574B", "#F0B44C", "#5B9E6E", "#6E8FC9", "#E7E2D3", "#9C6B4A"];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++){ const can = rcyl(.045, .045, .14, .015, 10); paintSmooth(can, () => C(cols[(c + r*2) % 6])); add(g, can, softMat(), [-.33 + c*.132, .86 + r*.19, -.41]); }
  add(g, paintSmooth(rbox(.56, .14, .1, .03, 2), () => C("#4A4A4A")), softMat(), [0, .3, -.4]);                // pickup slot
  return g;
}

/* ============ S5 UTILITY POLE (wooden pole + crossarm + transformer; wires sag between poles) ============ */
function buildPole(H = 8.5){
  const g = new THREE.Group();
  add(g, paintSmooth(rcyl(.12, .16, H, .03, 12), (v) => mixC(C("#6D5A49"), C("#8E7A63"), n3(0, v.y*1.5, 0)*.3 + .5)), softMat(), [0, H/2, 0]);
  add(g, paintTone(rbox(1.7, .1, .12, .03, 2), JP.wood), softMat(), [0, H - .5, 0]);
  for (const x of [-.7, 0, .7]) add(g, paintSmooth(rcyl(.04, .05, .14, .02, 10), () => C("#E8E2D4")), softMat(), [x, H - .38, 0]);
  add(g, paintSmooth(rcyl(.22, .22, .55, .06, 16), () => C("#9DA3A2")), softMat(), [.28, H - 1.6, 0]); // transformer can
  // in game: wires = catenary() tubes between neighbouring poles, sag 4% of span, radius 1.2 cm, colour #2D2B2A
  return g;
}

/* ============ S6 FUMIKIRI (level crossing: striped arm, twin red lamps that blink + ding) ============ */
function buildCrossing(){
  const g = new THREE.Group();
  add(g, paintSmooth(rcyl(.07, .08, 3.2, .02, 12), () => C("#3D3B38")), softMat(), [0, 1.6, 0]);
  // X sign: yellow + black bands painted, not separate boxes
  for (const s of [-1, 1]){ const b = rbox(1.1, .16, .04, .03, 2); paintSmooth(b, (v) => (Math.floor((v.x + .55)/.18) % 2 ? C("#2A2826") : C("#EBC54A"))); add(g, b, softMat(), [0, 2.85, -.08], [0, 0, s*.62]); }
  for (const x of [-.32, .32]){ add(g, paintSmooth(rcyl(.17, .17, .1, .04, 16), () => C("#2E2C2A")), softMat(), [x, 2.25, -.1], [Math.PI/2, 0, 0]); add(g, new THREE.CircleGeometry(.12, 20), glow("#FF5A3C", 1.6), [x, 2.25, -.16], [0, Math.PI, 0]); }
  // barrier arm (rotates up 85° when the train has passed)
  const arm = rbox(4.2, .1, .08, .04, 2); arm.translate(2.1, 0, 0);
  paintSmooth(arm, (v) => (Math.floor(v.x/.4) % 2 ? C("#2A2826") : C("#EBC54A")));
  const pivot = new THREE.Group(); pivot.position.set(.15, 1.0, -.1); g.add(pivot); add(pivot, arm, softMat());
  g.userData.arm = pivot;
  return g;
}

/* ============ S7 JIZŌ (small stone guardian with red bib + knitted cap; travelers leave pinwheels) ============ */
function buildJizo(seed = 1){
  const g = new THREE.Group();
  add(g, paintTone(rcyl(.26, .3, .14, .04, 14), JP.stone, -.1, .25, 3), softMat(), [0, .07, 0]);             // round base stone
  const body = pill(.19, .3, 18); body.scale(1, 1, .85); paintTone(body, JP.stone, .05, .2, 4); add(g, body, softMat(), [0, .48, 0]);
  const head = blob(.15, 3, .02, 2, seed); head.scale(1, 1.08, 1); paintTone(head, JP.stone, .15, .12, 4); add(g, head, softMat(), [0, .9, 0]);
  // bib: a soft cone collar under the chin, red cloth
  const bib = rcyl(.13, .27, .26, .05, 22); paintSmooth(bib, (v, n) => tone3(C("#8E2E26"), C("#C2463A"), C("#E0705E"), n.y*.3 + .5 + v.y, 0));
  add(g, bib, softMat(), [0, .66, -.02]);
  // knitted cap: half dome on top of the head + a little rolled brim
  const cap = new THREE.SphereGeometry(.16, 22, 10, 0, Math.PI*2, 0, Math.PI*.38); paintSmooth(cap, (v) => mixC(C("#B03E33"), C("#D45A4A"), (Math.sin(v.y*90)*.5 + .5)*.35));
  add(g, weld(cap), softMat(), [0, .93, 0]);
  const brim = new THREE.TorusGeometry(.125, .025, 8, 24); brim.rotateX(Math.PI/2); paintSmooth(brim, () => C("#C2463A")); add(g, weld(brim), softMat(), [0, 1.0, 0]);
  // calm closed eyes = two short soft dark arcs (the only face detail)
  for (const s of [-1, 1]){ const e = new THREE.TorusGeometry(.028, .006, 4, 10, Math.PI); add(g, e, softSolid("#3A3530", { rimStrength: 0 }), [s*.055, .9, -.148], [0, 0, Math.PI]); }
  return g;
}

/* ============ S8 CHŌCHIN STRING (paper lanterns on a sagging rope; festival nights) ============ */
function buildChochinString(span = 10, n = 9, sag = .8, posts = true, y0 = 3.4){
  const g = new THREE.Group(), cols = ["#F2E3C2", "#E86B4E", "#F2E3C2", "#F0B24F"];
  if (!posts) y0 = 0;
  const a = new THREE.Vector3(-span/2, y0, 0), b = new THREE.Vector3(span/2, y0, 0), cur = catenary(a, b, sag);
  if (posts) for (const x of [-span/2, span/2]) add(g, paintTone(rcyl(.07, .09, y0 + .3, .02, 10), JP.wood), softMat(), [x, (y0 + .3)/2, 0]);
  add(g, paintSmooth(new THREE.TubeGeometry(cur, 30, .012, 5), () => C("#2E2B28")), softMat());
  for (let i = 1; i <= n; i++){
    const p = cur.getPoint(i/(n + 1)), lan = new THREE.Group(); lan.position.copy(p); g.add(lan);
    const body = blob(.2, 2, .0); body.scale(1, 1.25, 1);
    add(lan, body, glow(cols[i % cols.length], 1.1), [0, -.32, 0]).castShadow = false;
    for (const y of [-.06, -.58]) add(lan, paintSmooth(rcyl(.1, .1, .05, .02, 12), () => C("#2E2B28")), softMat(), [0, y, 0]);
  }
  return g;
}

/* ============ S9 YATAI (festival food stall: noren curtain, steam, glow) ============ */
function buildYatai(){
  const g = new THREE.Group();
  add(g, paintTone(rbox(2.4, .95, 1.1, .06, 3), JP.wood), softMat(), [0, .62, 0]);                   // counter cart
  for (const x of [-1.05, 1.05]) for (const z of [-.45, .45]) add(g, paintTone(rcyl(.04, .04, 1.4, .015, 8), JP.wood, -.1), softMat(), [x, 1.8, z]);
  const roof = rbox(2.8, .1, 1.6, .05, 3), p = roof.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getZ(i)*.3); roof.computeVertexNormals();
  add(g, paintSmooth(roof, (v) => (Math.floor((v.x + 1.4)/.35) % 2 ? C("#C7493B") : C("#F1E9D8"))), softMat(), [0, 2.55, 0]);
  // noren: 4 cloth panels that sway
  for (let i = 0; i < 4; i++){ const nr = rbox(.6, .45, .015, .005, 1); paintSmooth(nr, () => C("#2F4A6B")); add(g, nr, sway(.08), [-.9 + i*.6, 2.2, -.78]); }
  // pots + bowls
  add(g, paintSmooth(rcyl(.22, .2, .22, .05, 16), () => C("#5A5652")), softMat({ rough: .5 }), [-.5, 1.2, 0]);
  for (let i = 0; i < 3; i++) add(g, paintSmooth(rcyl(.09, .06, .06, .02, 12), () => C("#EFE8D8")), softMat(), [.2 + i*.25, 1.13, -.3]);
  const str = buildChochinString(2.4, 3, .1, false); str.position.set(0, 2.4, -.8); g.add(str);
  return g;
}

/* ============ S10 POST BOX (round red Japanese post box; J7/J22 deliveries) ============ */
function buildPostBox(){
  const g = new THREE.Group();
  add(g, paintSmooth(rcyl(.28, .28, 1.15, .1, 24), (v, n) => tone3(C("#8F2A22"), C("#C23D30"), C("#E46B57"), n.y*.3 + .5, 0)), softMat({ rough: .55 }), [0, .78, 0]);
  add(g, paintSmooth(blob(.28, 3, 0), (v, n) => tone3(C("#8F2A22"), C("#C23D30"), C("#E46B57"), n.y*.5 + .4, 0)), softMat({ rough: .55 }), [0, 1.36, 0], null, [1, .5, 1]);
  add(g, paintSmooth(rbox(.3, .05, .06, .02, 2), () => C("#2C2826")), softMat(), [0, 1.12, -.27]);
  add(g, paintSmooth(rcyl(.3, .32, .2, .05, 24), () => C("#3A3633")), softMat(), [0, .1, 0]);
  return g;
}

/* ============ S11 BUS STOP SHELTER (tin roof, wooden bench, timetable, a lost umbrella) ============ */
function buildBusShelter(){
  const g = new THREE.Group();
  for (const x of [-1.3, 1.3]) for (const z of [-.5, .5]) add(g, paintTone(rcyl(.06, .07, 2.3, .02, 10), JP.wood), softMat(), [x, 1.15, z]);
  add(g, paintTone(rbox(2.8, 1.6, .06, .03, 2), JP.wood, -.1), softMat(), [0, 1.25, .55]);                                     // back wall
  const roof = rbox(3.2, .08, 1.7, .04, 3), p = roof.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + p.getZ(i)*.2); roof.computeVertexNormals();
  add(g, paintSmooth(roof, (v) => mixC(C("#6E8B8A"), C("#94ADA8"), (Math.sin(v.x*18)*.5 + .5)*.4 + n3(v.x, 0, v.z)*.2)), softMat({ rough: .6 }), [0, 2.38, 0]);  // corrugated tin = soft colour ripple
  add(g, paintTone(rbox(2.4, .08, .42, .03, 2), JP.wood, .1), softMat(), [0, .5, .3]);
  for (const x of [-1, 1]) add(g, paintTone(rbox(.08, .45, .38, .02, 2), JP.wood, -.1), softMat(), [x, .25, .3]);
  // stop sign: round plate on a pole
  add(g, paintSmooth(rcyl(.035, .035, 2.2, .01, 8), () => C("#C9C6BE")), softMat(), [1.9, 1.1, -.3]);
  add(g, paintSmooth(rcyl(.3, .3, .05, .02, 24), (v) => (v.y > 0 ? C("#E9E4D6") : C("#3F7FB6"))), softMat(), [1.9, 2.25, -.3], [Math.PI/2, 0, 0]);
  // lost umbrella leaning on the bench
  add(g, paintSmooth(rcyl(.02, .14, .9, .01, 10), () => C("#4E6C9C")), softMat(), [-.9, .5, .1], [0, 0, .25]);
  return g;
}

/* ============ S12 MINKA HOUSE (farmhouse: plaster + timber, tiled hip roof, engawa porch, lit shōji) ============ */
function buildMinka(seed = 1){
  const g = new THREE.Group(), rnd = rng(seed), W = 7, D = 5.2, H = 2.7;
  add(g, paintTone(rbox(W + .6, .5, D + .6, .1, 3), JP.stone, -.1, .2, 2), softMat(), [0, .1, 0]);                      // plinth (sinks into pad)
  // walls: plaster panels framed by soft timber posts (posts are colour, panels inset 3 cm, no hard gaps)
  add(g, paintTone(rbox(W, H, D, .06, 3), JP.plaster, 0, .05), softMat(), [0, .35 + H/2, 0]);
  for (let i = 0; i <= 5; i++) for (const z of [-D/2 - .02, D/2 + .02]) add(g, paintTone(rbox(.18, H, .08, .03, 2), JP.wood), softMat(), [-W/2 + i*W/5, .35 + H/2, z]);
  add(g, paintTone(rbox(W + .1, .2, D + .1, .04, 2), JP.wood, -.1), softMat(), [0, .35 + H - .1, 0]);
  // shōji windows glow at dusk
  for (let i = 0; i < 3; i++) add(g, new THREE.PlaneGeometry(1, .9), glow("#FFE2AE", .8), [-2.2 + i*2.2, 1.7, -D/2 - .07], [0, Math.PI, 0]);
  // engawa porch along the front
  add(g, paintTone(rbox(W, .14, 1.1, .04, 2), JP.wood, .15), softMat(), [0, .62, -D/2 - .55]);
  // hip roof: a soft pyramid-ish shell with lifted eaves (one mesh, colour ripples for tile rows)
  const roof = new THREE.ConeGeometry(1, 1, 4, 6, true); roof.rotateY(Math.PI/4);
  const rp = roof.attributes.position;
  for (let i = 0; i < rp.count; i++){ const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), t = .5 - y; rp.setXYZ(i, x*(W*.78), y*2.4 + Math.pow(t, 3)*.6, z*(D*.82)); }
  const roofG = weld(roof); paintSmooth(roofG, (v, n) => tone3(JP.tile[0], JP.tile[1], JP.tile[2], n.y*.45 + .3 + (Math.sin(v.y*14)*.5 + .5)*.12, 0));
  add(g, roofG, softMat({ side: THREE.DoubleSide }), [0, .35 + H + 1.15, 0]);
  add(g, paintTone(rbox(1.2, .3, .3, .1, 3), JP.tile, .2), softMat(), [0, .35 + H + 2.3, 0]);   // ridge cap
  // the life: a bicycle by the porch, potted plants, a wind chime (furin) that tinkles
  for (let i = 0; i < 3; i++) add(g, paintSmooth(rcyl(.16, .12, .26, .04, 12), () => C("#A9603D")), softMat(), [2.6 - i*.4, .82, -D/2 - .8]);
  return g;
}

/* ============ S13 SPIRIT LANTERN JELLY (original: floating paper-jellyfish lanterns over water at night) ============ */
function buildLanternJelly(seed = 1, hue = "#FFD9A0", y = 2.2){
  const root = new THREE.Group(), g = new THREE.Group(); g.position.y = y; root.add(g);
  const bell = new THREE.SphereGeometry(.45, 24, 12, 0, Math.PI*2, 0, Math.PI*.55); bell.scale(1, .8, 1);
  add(g, bell, new THREE.MeshStandardMaterial({ color: C(hue), emissive: C(hue), emissiveIntensity: 1.2, transparent: true, opacity: .85, side: THREE.DoubleSide, roughness: 1 }), [0, 0, 0]).castShadow = false;
  // 6 ribbon tails (sway), glowing tips
  for (let i = 0; i < 6; i++){
    const a = i/6*6.28, pts = []; for (let k = 0; k < 6; k++) pts.push(new THREE.Vector3(Math.cos(a)*.3, -k*.22, Math.sin(a)*.3 + Math.sin(k + i)*.05));
    const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .022, 5); add(g, t, glow(hue, .9)).castShadow = false;
  }
  // its reflection-glow on the water below is a soft additive disc (game: on the water shader instead)
  return root;
}

/* ============ S14 CLOUD WHALE (original: a whale made of cloud that swims slowly over the cloud sea) ============ */
function buildCloudWhale(seed = 3, L = 22){
  // built along +X, then turned so the head faces -Z like every other model
  const root = new THREE.Group(), g = new THREE.Group(); g.rotation.y = Math.PI/2; g.position.y = L*.14; root.add(g);
  const cloud = [C("#B9C5D6"), C("#E3EAF1"), C("#FFFFFF")], rnd = rng(seed), list = [];
  // puffs placed around a spine: radius profile = big rounded head, long taper to the tail stock
  const R = (t) => t < .22 ? .55 + Math.sin(t/.22*Math.PI/2)*.45 : 1 - Math.pow((t - .22)/.78, 1.6)*.86;
  const n = 40;
  for (let i = 0; i < n; i++){
    const t = i/(n - 1), x = L/2 - t*L, r = R(t)*L*.13;
    const ring = 3 + Math.round(R(t)*4);
    for (let k = 0; k < ring; k++){
      const a = k/ring*6.28 + i*.7, pr = r*(.55 + rnd()*.25);
      const pb = blob(pr, 2, .1, 1.2/pr, seed*100 + i*10 + k);
      pb.translate(x, Math.sin(a)*r*.55 - (t < .25 ? 0 : 0), Math.cos(a)*r*.6); list.push(pb);
    }
  }
  const body = mergeGeos(list);
  // bend normals out from the spine (not a point), so the whole body shades as one soft form
  const p = body.attributes.position, nn = body.attributes.normal, v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){ o.set(0, p.getY(i), p.getZ(i)).normalize(); v.set(nn.getX(i), nn.getY(i), nn.getZ(i)).lerp(o, .65).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  paintSmooth(body, (q, m) => tone3(cloud[0], cloud[1], cloud[2], m.y*.55 + .45, n3(q.x*.3, q.y*.3, q.z*.3)*.06));
  add(g, body, softMat({ wrap: .8, rimStrength: .5 }));
  const P = (geo) => paintSmooth(geo, (q, m) => tone3(cloud[0], cloud[1], cloud[2], m.y*.5 + .45, 0));
  // flukes (flat, swept back) + pectoral fins + two calm dark eyes
  for (const s of [-1, 1]){
    const f = cloudCrown({ rx: L*.16, ry: L*.025, rz: L*.08, puffs: 9, puffR: L*.045, seed: seed + s, bend: .8 });
    add(g, P(f), softMat({ wrap: .8, rimStrength: .5 }), [-L/2 - L*.1, L*.05, s*L*.1], [0, s*.7, .25]);
    const pf = cloudCrown({ rx: L*.09, ry: L*.018, rz: L*.04, puffs: 5, puffR: L*.028, seed: seed + s*3, bend: .8 });
    add(g, P(pf), softMat({ wrap: .8, rimStrength: .5 }), [L*.18, -L*.07, s*L*.1], [s*.5, s*.3, -.35]);
    const eye = new THREE.SphereGeometry(L*.012, 12, 8); add(g, eye, softSolid("#3B4656", { rimStrength: 0 }), [L*.36, L*.01, s*L*.075]);
  }
  return root;
}
