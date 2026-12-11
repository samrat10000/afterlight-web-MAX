/* ============================================================
   FESTIVAL — J26 Lantern Matsuri kit (port to src/game/festival/*.ts; spec docs/plan/FESTIVAL.md)
   People, the ORIGINAL cast, stalls, fairy lights, the yagura drum tower, the temple with its
   walk-around stage. Forward = -Z, origin on the ground, metres. Soft kit only (soft.js).
   Cast rule: original characters. Never names, faces, outfits, catchphrases or gadgets from
   existing franchises.
============================================================ */
const FEST = {
  yukata: [["#2F4A7A", "#E8C26A"], ["#E9A3B4", "#7A3E5E"], ["#F3EEE2", "#3E6E8C"], ["#6E8F5A", "#F2D59A"], ["#C8463C", "#F3EEE2"], ["#7B5EA7", "#F2C6D1"], ["#3E7C78", "#F0B24F"], ["#E7C873", "#C8463C"]],
  skin: ["#F2D3BC", "#E8C0A0", "#D9A982", "#C58E6A"], hair: ["#2B2421", "#3E2E26", "#5A4234", "#1F1D22"],
};
const fm = (hex, o) => softSolid(hex, Object.assign({ rough: .75 }, o || {}));

/* ============ P0 PERSON — yukata walker. 1.62 m adult (kid: scale .62). ~2.6k tris.
   Parts in userData for the walk cycle: legs[2], arms[2], head. animPerson(g, phase, speed). ============ */
function buildPerson(o = {}){
  const R = rng(o.seed || 1), g = new THREE.Group(), [yk, obi] = o.yukata || FEST.yukata[(o.seed || 0) % FEST.yukata.length];
  const skin = fm(o.skin || FEST.skin[(o.seed || 0) % 4]), hair = fm(o.hair || FEST.hair[(o.seed || 0) % 4]), cloth = fm(yk), band = fm(obi);
  const body = new THREE.Group(); g.add(body);
  // robe: a soft tapered column with a crossed collar, obi sash and a bow at the back
  add(body, rcyl(o.wide ? .25 : .19, o.wide ? .27 : .23, .95, .08, o.lod ? 8 : 16), cloth, [0, .62, 0]);
  add(body, rcyl(o.wide ? .24 : .18, o.wide ? .25 : .19, .4, .1, o.lod ? 8 : 16), cloth, [0, 1.2, 0]);
  add(body, rcyl(o.wide ? .255 : .195, o.wide ? .265 : .2, .13, .03, o.lod ? 8 : 16), band, [0, 1.0, 0]);
  if (!o.noBow) add(body, rbox(.26, .14, .08, .05, o.lod ? 1 : 2), band, [0, 1.0, .2]);
  add(body, rbox(.12, .2, .02, .01, 1), fm("#F3EEE2"), [0, 1.3, -.17], [.2, 0, .5]); // collar cross
  const head = new THREE.Group(); head.position.set(0, 1.5, 0); g.add(head);
  add(head, blob(.13, o.lod ? 1 : 2, .02, 1, o.seed || 1), skin, [0, 0, 0], null, [1, 1.08, 1]);
  add(head, new THREE.SphereGeometry(.14, o.lod ? 10 : 16, o.lod ? 6 : 10, 0, Math.PI*2, 0, Math.PI*.55), hair, [0, .02, .015]);
  if (o.bun) add(head, blob(.06, 1, .02), hair, [0, .1, .1]);
  for (const s of [-1, 1]) add(head, new THREE.SphereGeometry(.014, 8, 6), fm("#2B2421"), [s*.045, .0, -.12]);
  const arms = [], legs = [];
  for (const s of [-1, 1]){
    const arm = new THREE.Group(); arm.position.set(s*(o.wide ? .27 : .21), 1.36, 0); g.add(arm);
    add(arm, pill(.065, .34, o.lod ? 5 : 8), cloth, [0, -.22, 0]); add(arm, blob(.045, 1, .02), skin, [0, -.47, 0]); arms.push(arm);
    const leg = new THREE.Group(); leg.position.set(s*.08, .18, 0); g.add(leg);
    add(leg, rcyl(.045, .05, .2, .02, 8), skin, [0, -.06, 0]); add(leg, rbox(.09, .04, .22, .015, 1), fm("#8A6446"), [0, -.16, -.02]); legs.push(leg);
  }
  if (o.prop === "fan") add(arms[1], rcyl(.13, .13, .01, .004, 16), fm("#F2E3C2"), [0, -.5, -.12], [Math.PI/2, 0, 0]);
  if (o.prop === "goldfish"){ add(arms[0], blob(.07, 1, .02), new THREE.MeshStandardMaterial({ color: C("#CFE6F2"), transparent: true, opacity: .55, roughness: .1 }), [0, -.6, 0]); add(arms[0], blob(.02, 1, .02), fm("#E8632F"), [0, -.6, 0]); }
  if (o.prop === "apple") add(arms[1], new THREE.SphereGeometry(.045, 12, 8), fm("#C8241F", { rough: .2 }), [0, -.62, -.04]);
  g.userData = { arms, legs, head, body, h: 1.62 };
  if (o.kid) g.scale.setScalar(.62);
  return g;
}
function animPerson(g, phase, speed){
  const u = g.userData, sw = Math.min(1, speed/1.4), s = Math.sin(phase);
  u.legs[0].rotation.x = s*.5*sw; u.legs[1].rotation.x = -s*.5*sw; u.arms[0].rotation.x = -s*.35*sw; u.arms[1].rotation.x = s*.35*sw;
  u.body.position.y = Math.abs(Math.cos(phase))*.03*sw; u.head.position.y = 1.5 + u.body.position.y;
}

/* ============ C1 PON — helper robot (original). 1.0 m. Mint and cream, cat-like ears, a paper-lantern antenna,
   a furoshiki bundle of inventions on its back. Not blue, no pocket, no bell. ============ */
function buildPon(){
  const g = new THREE.Group(), mint = fm("#9CCFBF", { rough: .35 }), cream = fm("#F3EEE2", { rough: .4 }), ink = fm("#2B2622");
  add(g, blob(.32, 3, .01), mint, [0, .38, 0], null, [1, .95, .9]);
  add(g, rcyl(.22, .22, .02, .01, 24), cream, [0, .4, -.27], [Math.PI/2 - .1, 0, 0]);
  add(g, blob(.36, 3, .01), mint, [0, .92, 0]);
  add(g, blob(.28, 3, .01), cream, [0, .88, -.12], null, [1, .9, .8]);
  for (const s of [-1, 1]){
    add(g, new THREE.ConeGeometry(.1, .18, 12), mint, [s*.22, 1.24, 0], [0, 0, -s*.35]);
    add(g, blob(.06, 2, .01), ink, [s*.11, .96, -.33], null, [.8, 1.2, .5]); add(g, new THREE.SphereGeometry(.018, 8, 6), cream, [s*.1, .99, -.36]);
    add(g, pill(.07, .1, 8), mint, [s*.33, .45, -.02], [0, 0, s*.5]); add(g, blob(.07, 2, .01), cream, [s*.42, .3, -.04]);
    add(g, blob(.09, 2, .01), cream, [s*.13, .06, -.04], null, [1, .55, 1.3]);
  }
  add(g, new THREE.TorusGeometry(.06, .012, 6, 16, Math.PI), ink, [0, .82, -.36], [0, 0, Math.PI]); // smile
  add(g, pill(.012, .3, 6), ink, [0, 1.42, 0]); const lamp = add(g, rcyl(.08, .08, .14, .04, 14), glow("#FFD08A", 1.6), [0, 1.66, 0]);
  add(g, blob(.24, 2, .1, 2, 7), fm("#C8463C"), [0, .62, .3], null, [1, .9, .8]); add(g, blob(.07, 1, .05), fm("#C8463C"), [0, .85, .44]); // furoshiki + knot
  for (let i = 0; i < 12; i++) add(g, new THREE.SphereGeometry(.035, 8, 6), fm("#F3EEE2"), [Math.cos(i)*.2, .62 + Math.sin(i*3)*.15, .45 + Math.sin(i)*.05]); // white dots on the cloth
  g.userData.lamp = lamp; return g;
}

/* ============ C2 KENTA — cheeky kid, 5 (original). 1.05 m. Big round head, green dinosaur hoodie with soft spikes,
   beige shorts, a plaster on one knee. ============ */
function buildKenta(){
  const g = new THREE.Group(), skin = fm("#F2D3BC"), green = fm("#7FB069"), shorts = fm("#D9C49A");
  add(g, rcyl(.17, .2, .36, .08, 16), green, [0, .52, 0]); add(g, rcyl(.17, .17, .16, .05, 16), shorts, [0, .3, 0]);
  for (const s of [-1, 1]){ add(g, pill(.05, .16, 8), skin, [s*.08, .14, 0]); add(g, rbox(.08, .06, .16, .02, 1), fm("#F3EEE2"), [s*.08, .03, -.02]); add(g, pill(.05, .2, 8), green, [s*.22, .56, 0], [0, 0, s*.3]); }
  add(g, rbox(.05, .04, .01, .01, 1), fm("#F2C9A0"), [-.08, .16, -.05]); // plaster
  add(g, blob(.25, 3, .02), skin, [0, .92, 0], null, [1.1, 1, 1]);
  add(g, new THREE.SphereGeometry(.27, 20, 12, 0, Math.PI*2, 0, Math.PI*.5), green, [0, .95, .04]); // hood up
  for (let i = 0; i < 5; i++) add(g, new THREE.ConeGeometry(.04, .09, 8), fm("#F0B24F"), [0, 1.2 - i*.06, .1 + i*.06], [.6 + i*.25, 0, 0]); // dino spikes
  for (const s of [-1, 1]){ add(g, new THREE.SphereGeometry(.03, 10, 8), fm("#2B2421"), [s*.09, .95, -.24]); add(g, new THREE.SphereGeometry(.04, 10, 8), fm("#F2A0A0"), [s*.15, .87, -.21], null, [1, .6, .4]); }
  add(g, new THREE.TorusGeometry(.07, .014, 6, 16, Math.PI), fm("#7A3E3E"), [0, .84, -.24], [0, 0, Math.PI]); // big grin
  return g;
}

/* ============ C3 THE HOSHINO FAMILY + DAIFUKU (original). Mum Yui, Dad Taro, baby Momo in a sling, Daifuku the round shiba. ============ */
function buildYui(){ const p = buildPerson({ seed: 2, yukata: ["#3E6E8C", "#F2D59A"], hair: "#3E2E26", bun: true, prop: "fan" }); return p; }
function buildTaro(){
  const p = buildPerson({ seed: 5, yukata: ["#E6E1D6", "#5A6B7A"], hair: "#2B2421", noBow: true, wide: true });
  add(p.userData.body, rbox(.05, .26, .02, .01, 1), fm("#7A3E5E"), [.1, 1.25, -.2]); // tie in the shirt pocket
  add(p.userData.body, rbox(.42, .5, .3, .08, 2), fm("#E7A15E"), [0, 1.15, .12]); // baby sling
  const baby = add(p.userData.body, blob(.1, 2, .02), fm("#F2D3BC"), [0, 1.37, .2]); add(p.userData.body, new THREE.SphereGeometry(.105, 12, 8, 0, Math.PI*2, 0, Math.PI*.45), fm("#F2C6D1"), [0, 1.39, .2]);
  return p;
}
function buildDaifuku(){ // round brown shiba
  const g = new THREE.Group(), fur = fm("#C98A4B"), white = fm("#F3EEE2");
  add(g, blob(.22, 2, .02), fur, [0, .28, 0], null, [.9, .85, 1.3]); add(g, blob(.13, 2, .02), white, [0, .24, -.2]);
  add(g, blob(.16, 2, .02), fur, [0, .48, -.28]); add(g, blob(.08, 2, .02), white, [0, .43, -.4]); add(g, new THREE.SphereGeometry(.025, 8, 6), fm("#2B2421"), [0, .45, -.48]);
  for (const s of [-1, 1]){ add(g, new THREE.ConeGeometry(.05, .1, 8), fur, [s*.08, .62, -.27]); add(g, new THREE.SphereGeometry(.018, 8, 6), fm("#2B2421"), [s*.06, .52, -.42]); add(g, pill(.04, .1, 6), white, [s*.1, .08, -.15]); add(g, pill(.04, .1, 6), white, [s*.1, .08, .15]); }
  add(g, new THREE.TorusGeometry(.07, .035, 8, 16, Math.PI*1.5), fur, [0, .45, .28], [0, Math.PI/2, 0]); // curled tail
  return g;
}

/* ============ C4 THE KAZE TROUPE — festival ninja performers (original). Raiden (indigo jacket, red scarf),
   Sora (teal braid, first-aid satchel), Kage (grey cloak, sketchbook). ============ */
function buildNinja(who = "raiden"){
  const L = { raiden: [["#33406E", "#C8463C"], "#2B2421"], sora: [["#3E7C78", "#F3EEE2"], "#2F6E6A"], kage: [["#7E7A76", "#3A3532"], "#C9C5BA"] }[who];
  const p = buildPerson({ seed: 9, yukata: L[0], hair: L[1], noBow: true });
  const b = p.userData.body, h = p.userData.head;
  add(h, rbox(.3, .05, .02, .02, 1), fm("#F3EEE2"), [0, .06, -.12]); add(h, rbox(.08, .04, .015, .01, 1), fm("#B8693F", { rough: .3, metal: .4 }), [0, .06, -.135]); // headband + plate
  if (who === "raiden"){ add(b, new THREE.TorusGeometry(.17, .05, 8, 20), fm("#C8463C"), [0, 1.36, 0], [Math.PI/2, 0, 0]); add(b, rbox(.12, .5, .03, .03, 1), fm("#C8463C"), [.08, 1.1, .2], [.2, 0, .1]); }
  if (who === "sora"){ add(h, pill(.04, .4, 8), fm(L[1]), [0, -.2, .12], [.3, 0, 0]); add(b, rbox(.2, .16, .08, .04, 2), fm("#F3EEE2"), [.2, .82, .05]); add(b, rbox(.06, .06, .01, .01, 1), fm("#C8463C"), [.2, .84, .01]); }
  if (who === "kage"){ add(b, rcyl(.3, .36, .9, .04, 16), fm("#6E6A66"), [0, .95, .03]); add(p.userData.arms[0], rbox(.16, .22, .03, .01, 1), fm("#E9DFC9"), [0, -.5, -.08]); }
  return p;
}

/* ============ S20 STALL — 12 festival stall types on the S9 yatai cart. noren + painted sign + goods + vendor. ============ */
const STALLS = {
  takoyaki: ["たこ焼き", "#E7A15E"], taiyaki: ["たい焼き", "#C98A4B"], yakisoba: ["焼そば", "#D9573B"], kakigori: ["かき氷", "#7FB3D5"],
  ringoame: ["りんご飴", "#C8463C"], wataame: ["わたあめ", "#F2C6D1"], chocoban: ["チョコバナナ", "#7B4A33"], ramune: ["ラムネ", "#5C9EC2"],
  kingyo: ["金魚すくい", "#3E7C9E"], shateki: ["射的", "#6E8F5A"], wanage: ["輪投げ", "#E8C26A"], omen: ["お面", "#7B5EA7"],
};
const _signs = new Map();
function signMat(text, hex){
  const k = text + hex; if (_signs.has(k)) return _signs.get(k);
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 128; const c = cv.getContext("2d");
  c.fillStyle = "#F6EEDD"; c.fillRect(0, 0, 512, 128); c.fillStyle = hex; c.fillRect(0, 0, 512, 10); c.fillRect(0, 118, 512, 10);
  c.fillStyle = "#2B2622"; c.font = "bold 72px serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: C("#FFE2B8"), emissiveMap: t, emissiveIntensity: .35 }); _signs.set(k, m); return m;
}
function buildStall(type = "takoyaki", withVendor = true){
  const [label, hex] = STALLS[type], g = buildYatai(), M = fm(hex);
  add(g, new THREE.PlaneGeometry(2.6, .55), signMat(label, hex), [0, 2.3, -.82], [0, Math.PI, 0]);
  for (let i = 0; i < 5; i++) add(g, new THREE.PlaneGeometry(.5, .42), fm(i % 2 ? hex : "#F3EEE2", { extra: { side: THREE.DoubleSide } }), [-1.04 + i*.52, 1.92, -.78]); // noren
  add(g, new THREE.SphereGeometry(.09, 10, 8), glow("#FFD08A", 1.6), [0, 1.98, -.3]);
  const top = 1.14, G = (geo, mat, p, r, s) => add(g, geo, mat, p, r, s);
  if (type === "takoyaki"){ G(rbox(1.1, .1, .5, .03, 2), fm("#3A3532", { rough: .4 }), [0, top, -.1]); for (let i = 0; i < 12; i++) G(new THREE.SphereGeometry(.05, 8, 6), fm("#D9A05A"), [-.42 + (i % 6)*.17, top + .07, -.2 + Math.floor(i/6)*.2]); }
  if (type === "taiyaki") for (let i = 0; i < 6; i++) G(blob(.08, 1, .05), fm("#C98A4B"), [-.4 + i*.16, top + .03, -.1], null, [1.4, .4, .8]);
  if (type === "yakisoba"){ G(rbox(1.2, .06, .55, .02, 1), fm("#4A4644", { rough: .3, metal: .4 }), [0, top, -.1]); G(blob(.25, 2, .2, 3), fm("#B8803F"), [0, top + .06, -.1], null, [1.6, .25, .9]); }
  if (type === "kakigori") for (let i = 0; i < 5; i++){ G(rcyl(.05, .05, .24, .01, 10), fm(["#E9476A", "#5AA9E6", "#F2D24B", "#7FC97F", "#C27FE6"][i], { rough: .1, extra: { transparent: true, opacity: .8 } }), [-.4 + i*.2, top + .12, -.25]); }
  if (type === "ringoame") for (let i = 0; i < 10; i++){ G(new THREE.SphereGeometry(.06, 12, 8), fm("#C8241F", { rough: .15 }), [-.45 + (i % 5)*.22, top + .16, -.15 + Math.floor(i/5)*.18]); }
  if (type === "wataame") for (let i = 0; i < 8; i++) G(blob(.11, 2, .15), fm(["#F2C6D1", "#C9E3FF", "#F7E6A6", "#D9C9F2"][i % 4]), [-.95 + i*.27, 1.62, -.62]);
  if (type === "chocoban") for (let i = 0; i < 9; i++){ G(pill(.03, .14, 6), fm("#5A3A2A"), [-.45 + i*.11, top + .14, -.2]); G(new THREE.SphereGeometry(.012, 6, 4), fm(["#F2C6D1", "#7FC97F", "#F2D24B"][i % 3]), [-.45 + i*.11, top + .2, -.23]); }
  if (type === "ramune"){ G(rcyl(.38, .34, .26, .05, 18), fm("#5C9EC2", { rough: .2 }), [0, top + .1, -.15]); for (let i = 0; i < 8; i++) G(rcyl(.03, .03, .2, .01, 8), fm("#BFE3E8", { rough: .05, extra: { transparent: true, opacity: .7 } }), [Math.cos(i)*.22, top + .26, -.15 + Math.sin(i)*.18]); }
  if (type === "kingyo"){ G(rcyl(1.0, .95, .3, .08, 28), fm("#5C9EC2", { rough: .3 }), [0, .4, -1.4]); G(new THREE.CircleGeometry(.92, 28), fm("#9CCBE0", { rough: .05, extra: { transparent: true, opacity: .8 } }), [0, .54, -1.4], [-Math.PI/2, 0, 0]); for (let i = 0; i < 14; i++) G(blob(.035, 1, .05), fm(i % 4 ? "#E8632F" : "#2B2421"), [Math.cos(i*2.4)*.6*((i % 3 + 1)/3), .5, -1.4 + Math.sin(i*2.4)*.6*((i % 3 + 1)/3)], null, [1.6, .6, .8]); }
  if (type === "shateki"){ for (let r = 0; r < 3; r++){ G(rbox(2.2, .04, .3, .01, 1), V3M.wood, [0, 1.25 + r*.32, .3]); for (let i = 0; i < 6; i++) G(rbox(.14, .18, .1, .03, 1), fm(["#C8463C", "#F2D24B", "#5C9EC2", "#7FB069"][(i + r) % 4]), [-.9 + i*.36, 1.36 + r*.32, .3]); } }
  if (type === "wanage") for (let i = 0; i < 9; i++) G(rbox(.16, .16 + (i % 3)*.08, .16, .03, 1), fm(["#C8463C", "#F2D24B", "#5C9EC2"][i % 3]), [-.8 + (i % 3)*.8 + (i > 2 ? .2 : 0), .2, -1.2 - Math.floor(i/3)*.4]);
  if (type === "omen") for (let i = 0; i < 12; i++){ const f = G(new THREE.CircleGeometry(.12, 18), fm(["#F3EEE2", "#9CCFBF", "#E9A3B4", "#F2D24B"][i % 4], { extra: { side: THREE.DoubleSide } }), [-.9 + (i % 6)*.36, 1.45 + Math.floor(i/6)*.3, .45], [0, Math.PI, 0]); for (const s of [-1, 1]) G(new THREE.SphereGeometry(.014, 6, 4), fm("#2B2421"), [-.9 + (i % 6)*.36 + s*.04, 1.47 + Math.floor(i/6)*.3, .44]); }
  if (withVendor){ const v = buildPerson({ seed: label.length*7, yukata: [hex, "#F3EEE2"], noBow: true }); v.position.set(0, 0, .7); add(v.userData.head, rbox(.3, .06, .3, .03, 1), fm("#F3EEE2"), [0, .1, 0]); g.add(v); }
  return g;
}

/* ============ L1 FAIRY LIGHTS — bulbs on a sagging wire between two points. Returns { wire, bulbs:[Vector3] } so a scene
   can instance thousands of bulbs in one draw call per colour. ============ */
function fairyLine(a, b, sag = .6, every = .45){
  const cur = catenary(a, b, sag), n = Math.max(2, Math.round(a.distanceTo(b)/every)), bulbs = [];
  for (let i = 1; i < n; i++) bulbs.push(cur.getPoint(i/n));
  return { wire: tube(cur, .008, 24, 4), bulbs };
}

/* ============ Y1 YAGURA — bon-odori drum tower. 5 × 6 × 5 m. Timber frame, red-white bunting, taiko on top. ============ */
function buildYagura(){
  const g = new THREE.Group(), wood = fm("#8A6446"), red = fm("#C8463C"), white = fm("#F3EEE2");
  for (const x of [-2, 2]) for (const z of [-2, 2]) add(g, rcyl(.12, .14, 5.6, .03, 10), wood, [x, 2.8, z]);
  add(g, rbox(4.6, .2, 4.6, .06, 2), wood, [0, 2.6, 0]); add(g, rbox(4.8, .14, 4.8, .05, 2), wood, [0, 4.4, 0]);
  for (let i = 0; i < 16; i++){ const side = i % 4, k = Math.floor(i/4), along = -1.8 + k*1.2, x = side < 2 ? along : (side === 2 ? -2.32 : 2.32), z = side < 2 ? (side ? 2.32 : -2.32) : along;
    add(g, rbox(side < 2 ? 1.2 : .03, 1.0, side < 2 ? .03 : 1.2, .01, 1), k % 2 ? red : white, [x, 2.0, z]); } // kōhaku cloth
  const roof = rbox(5.4, .16, 5.4, .06, 2), p = roof.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - (Math.abs(p.getX(i)) + Math.abs(p.getZ(i)))*.08); roof.computeVertexNormals(); add(g, roof, fm("#5E412E"), [0, 5.8, 0]);
  const drum = add(g, rcyl(.55, .55, .8, .1, 24), fm("#7A3E2E"), [0, 5.05, 0], [Math.PI/2, 0, 0]); add(g, rcyl(.5, .5, .82, .02, 24), fm("#E9DFC9"), [0, 5.05, 0], [Math.PI/2, 0, 0]);
  for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(.08, .08, 5, 6), wood, [Math.cos(i*Math.PI/2 + .78)*1.5, 1.6, Math.sin(i*Math.PI/2 + .78)*1.5], [Math.sin(i*Math.PI/2 + .78)*.5, 0, -Math.cos(i*Math.PI/2 + .78)*.5]); // ladder-ish braces
  g.userData.drum = drum; return g;
}

/* ============ T1 TEMPLE + STAGE — hilltop hall with a wooden stage ringing the top (walkable).
   Hall 10 × 9 × 8 m; stage ring outer radius R (default 15), on timber legs reaching `legs` m down. ============ */
function buildTemple(R = 15, legs = 6){
  const g = new THREE.Group(), wood = fm("#8A6446"), dark = fm("#5E412E"), red = fm("#B8402C"), plaster = fm("#EFE6D3"), tile = fm("#4A4E57", { rough: .6 });
  add(g, rbox(11, .6, 10, .1, 2), fm("#A7A194"), [0, .3, 0]);
  add(g, rbox(9, 3.4, 8, .08, 2), plaster, [0, 2.3, 0]);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) for (const z of [-3.9, 3.9]) add(g, rcyl(.18, .2, 3.4, .03, 12), red, [x, 2.3, z]);
  add(g, rbox(3, 2.4, .1, .04, 2), fm("#3A3532"), [0, 1.9, -4.0]); // open doors, dark inside
  add(g, new THREE.SphereGeometry(.4, 14, 10), glow("#FFC27A", 1.2), [0, 2.2, -2.6]);
  // two-slope roof with upturned eaves (bent rbox), ridge
  for (const s of [-1, 1]){ const r = rbox(13, .3, 6.6, .1, 3), p = r.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i); p.setY(i, p.getY(i) + Math.pow(Math.abs(x)/6.5, 3)*.9); } r.computeVertexNormals(); add(g, r, tile, [0, 5.0, s*2.6], [s*.42, 0, 0]); }
  add(g, rbox(12.4, .4, .5, .15, 2), tile, [0, 6.35, 0]);
  // stage ring: deck annulus, railing posts + rail, legs going down the slope
  const deck = new THREE.RingGeometry(7.2, R, 64, 2); deck.rotateX(-Math.PI/2); add(g, deck, fm("#9A7452", { extra: { side: THREE.DoubleSide } }), [0, .62, 0]);
  add(g, new THREE.TorusGeometry(R - .1, .05, 6, 96), dark, [0, 1.62, 0], [Math.PI/2, 0, 0]);
  const posts = [], legsArr = [];
  for (let i = 0; i < 48; i++){ const a = i/48*Math.PI*2; posts.push([Math.cos(a)*(R - .1), Math.sin(a)*(R - .1)]); }
  for (const [x, z] of posts) add(g, rcyl(.05, .05, 1, .02, 6), dark, [x, 1.12, z]);
  for (let i = 0; i < 24; i++){ const a = i/24*Math.PI*2; for (const rr of [R - .6, (R + 7.2)/2]) legsArr.push(add(g, rcyl(.16, .18, legs, .03, 8), wood, [Math.cos(a)*rr, .6 - legs/2, Math.sin(a)*rr])); }
  for (let i = 0; i < 8; i++){ const a = i/8*Math.PI*2; add(g, new THREE.TorusGeometry(R - .6, .07, 6, 96, Math.PI/4), wood, [0, -1.6, 0], [Math.PI/2, 0, a]); }
  // bell + omikuji stand on the stage
  const bell = new THREE.Group(); add(bell, rcyl(.08, .08, 2.4, .02, 8), dark, [-.8, 1.8, 0]); add(bell, rcyl(.08, .08, 2.4, .02, 8), dark, [.8, 1.8, 0]); add(bell, rbox(1.9, .14, .2, .04, 1), dark, [0, 3.0, 0]); add(bell, rcyl(.35, .45, .7, .1, 16), fm("#6E6A56", { rough: .4, metal: .5 }), [0, 2.4, 0]);
  bell.position.set(0, .62, -11); g.add(bell);
  add(g, rbox(1.2, 1.1, .5, .05, 2), fm("#C8463C"), [6, 1.17, -9]);
  g.userData.R = R; return g;
}
