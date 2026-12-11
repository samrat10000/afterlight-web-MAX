/* HINOKI RUNTIME — reference for the on-foot controller, foot camera rig, talk/dialog, map sheet, captions and time-of-day blend.
   This is the demo's runtime (plain three.js). In the game, port the NUMBERS and behaviour into the R3F/Rapier structure named in each task; don't copy the DOM code. */
/* ============================================================
   RUNTIME: renderer, sky, terrain, assembly, player, camera, people, UI
============================================================ */
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 90, 1500);
const camera = new THREE.PerspectiveCamera(55, 1, .3, 4000);
function resize(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w/h; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();

const LIGHTS = {
  morning: { label: "Morning", sun: "#FFF1DA", si: 2.4, el: .5, az: .9, top: "#8FB6D9", hor: "#EADFD2", hemiS: "#CFE0EA", hemiG: "#5A4A3E", hi: .75, glow: .3, rim: "#FFF4E0", exp: 1.05 },
  day:     { label: "Midday", sun: "#FFF6EA", si: 2.3, el: 1.05, az: .5, top: "#6E9ED0", hor: "#DCE9EE", hemiS: "#CFE2F0", hemiG: "#6A5A48", hi: .7, glow: .12, rim: "#FFF6E8", exp: .95 },
  golden:  { label: "Golden hour", sun: "#FFC98A", si: 2.6, el: .28, az: 2.3, top: "#7E9CC4", hor: "#F5D2A6", hemiS: "#F0D6B4", hemiG: "#6A4E3A", hi: .7, glow: .8, rim: "#FFD9A6", exp: 1.05 },
  night:   { label: "Lantern night", sun: "#9DB2E6", si: .55, el: .9, az: -1, top: "#0E1838", hor: "#2E416E", hemiS: "#4E5F96", hemiG: "#1E2236", hi: .6, glow: 2.2, rim: "#8FA8D8", exp: .85 },
};
const TOD_ORDER = ["golden", "night", "morning", "day"];
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); const SC = sun.shadow.camera; SC.left = -70; SC.right = 70; SC.top = 70; SC.bottom = -70; SC.near = 1; SC.far = 400;
sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .7); scene.add(hemi);

/* ---------- sky dome with sun glow, haze band and stars ---------- */
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, night: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `uniform vec3 top, hor, sunCol, sunDir; uniform float night; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
    void main(){ vec3 d = normalize(vD); float y = d.y;
      vec3 col = mix(hor, top, pow(clamp(y, 0., 1.), .55));
      col = mix(col, hor*1.04 + vec3(.04), exp(-abs(y)*22.)*.55);              // anime haze band
      if (y < 0.) col = mix(hor*.96, hor*.8, clamp(-y*3., 0., 1.));
      float s = max(dot(d, normalize(sunDir)), 0.);
      col += sunCol*(pow(s, 900.)*4. + pow(s, 12.)*.22 + pow(s, 3.)*.06)*(1. - night*.6);
      vec3 cell = floor(d*420.); float st = step(.9986, h(cell))*night*smoothstep(.0, .25, y);
      col += vec3(st)*(.6 + .4*sin(h(cell + 3.)*80. + y*40.));
      gl_FragColor = vec4(col, 1.); }`,
}));
sky.renderOrder = -1; scene.add(sky);

/* ---------- terrain (HV0): one soft, vertex-painted heightfield ---------- */
function groundColor(x, z, nx, ny, nz){
  const h = H(x, z), slope = 1 - ny, nz2 = n2(x*.05, z*.05);
  let c = tone3(C("#5E7A40"), C("#86A055"), C("#B6C27A"), .5 + ny*.2 + nz2*.25 + n2(x*.3, z*.3)*.08);
  const r = Math.hypot(x, z);
  c = mixC(c, tone3(C("#7A7A4E"), C("#969866"), C("#B4B484"), .5 + nz2*.3), (1 - ss(70, 135, r))*.45);       // trodden village grass
  const p = pathAt(x, z);
  if (p.d < 1.6){ const k = 1 - ss(-.6, 1.6, p.d); c = mixC(c, p.kind === 0 ? tone3(C("#857A66"), C("#A39882"), C("#BDB29A"), .5 + n2(x*.8, z*.8)*.2) : tone3(C("#7A6046"), C("#957A58"), C("#AE9470"), .5 + n2(x*.6, z*.6)*.2), k); }
  c = mixC(c, tone3(PAL.cliff[0], PAL.cliff[1], PAL.cliff[2], .5 + n3(x*.04, h*.3, z*.04)*.35 + ny*.2), ss(.32, .55, slope));   // sandstone where steep
  c = mixC(c, tone3(C("#3E5530"), C("#566E3C"), C("#7A8A4E"), .5 + nz2*.4), ss(150, 190, r)*.75);                          // forest floor
  if (h < -.3) c = mixC(c, C("#8C8460"), ss(-.3, -1.5, h));                                                                     // banks
  const ds = Math.hypot(x - SHRINE.x, z - SHRINE.z); c = mixC(c, C("#4E6A3A"), (1 - ss(14, 40, ds))*.5);                  // mossy hill
  return c;
}
function buildTerrain(){
  const S = 720, N = 300, geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI/2);
  const p = geo.attributes.position, nor = new Float32Array(p.count*3), col = new Float32Array(p.count*3), e = .6;
  for (let i = 0; i < p.count; i++){
    const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
    const dx = H(x + e, z) - H(x - e, z), dz = H(x, z + e) - H(x, z - e), n = new THREE.Vector3(-dx, 2*e, -dz).normalize();
    nor[i*3] = n.x; nor[i*3 + 1] = n.y; nor[i*3 + 2] = n.z;
    const c = groundColor(x, z, n.x, n.y, n.z); col[i*3] = c.r; col[i*3 + 1] = c.g; col[i*3 + 2] = c.b;
  }
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, softMat({ rough: 1, rimStrength: .05 })); m.receiveShadow = true; scene.add(m);
  // skirt beyond the playable square: a huge soft plain that melts into fog
  const sk = new THREE.Mesh(new THREE.RingGeometry(360, 3000, 64, 1), softSolid("#7C9455", { rough: 1 })); sk.rotation.x = -Math.PI/2; sk.position.y = 14; scene.add(sk);
}
function buildWater(){
  const mat = new THREE.MeshStandardMaterial({ color: lin("#4E8A92"), roughness: .12, metalness: .05, transparent: true, opacity: .82, emissive: lin("#1E3A48"), emissiveIntensity: .25 });
  V.waterMat = mat;
  const pts = []; for (let z = -96; z <= 290; z += 4) pts.push(z);
  const pos = [], idx = [];
  pts.forEach((z, i) => { const x = RIVER(z); pos.push(x - 13, -1.1, z, x + 13, -1.1, z); if (i) idx.push(i*2 - 2, i*2, i*2 - 1, i*2 - 1, i*2, i*2 + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const river = new THREE.Mesh(g, mat); river.receiveShadow = true; scene.add(river);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 1, 40), mat); pond.rotation.x = -Math.PI/2; pond.position.set(POND.x, -.7, POND.z); scene.add(pond);
}
function buildFar(){
  // distant ridges in two layers, soft blue-lilac, so the horizon is never empty
  for (const [R, Hm, col, seed] of [[1150, 260, "#7E8FB0", 1], [1700, 420, "#9AA6C4", 2]]){
    const N = 220, pos = [], cols = [], idx = [], c0 = C(col);
    for (let i = 0; i <= N; i++){
      const a = i/N*Math.PI*2, h = Hm*(.35 + .65*Math.pow(Math.abs(fbm(Math.cos(a)*3 + seed*5, Math.sin(a)*3)), .8)) + (a > 3.6 && a < 5.6 ? Hm*.5 : 0);
      pos.push(Math.cos(a)*R, -30, Math.sin(a)*R, Math.cos(a)*(R + 60), h, Math.sin(a)*(R + 60));
      cols.push(c0.r*.8, c0.g*.8, c0.b*.85, c0.r, c0.g, c0.b);
      if (i) idx.push(i*2 - 2, i*2 - 1, i*2, i*2 - 1, i*2 + 1, i*2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: true, side: THREE.DoubleSide })); scene.add(m);
  }
  // big soft clouds
  const clouds = new THREE.Group(); V.clouds = clouds; scene.add(clouds);
  const r = rng(77);
  for (let i = 0; i < 12; i++){
    const cc = cloudCrown({ rx: 70 + r()*60, ry: 26 + r()*14, rz: 46 + r()*30, puffs: 14, puffR: 26, seed: 300 + i, bend: .9, flatBottom: .4 });
    paintSmooth(cc, (v, n) => tone3(C("#B9B4CC"), C("#EDE6E4"), C("#FFFFFF"), n.y*.5 + .5, 0));
    const a = i/12*Math.PI*2 + r(), d = 700 + r()*500;
    const m = new THREE.Mesh(cc, softMat({ rough: 1, rimStrength: .4 })); m.position.set(Math.cos(a)*d, 260 + r()*120, Math.sin(a)*d); clouds.add(m);
  }
}

/* ---------- placing things: builders return local colliders; place() moves them into the world ---------- */
const staticRoot = new THREE.Group();
function groundAt(x, z, y = 9999){
  let g = Math.max(H(x, z), waterAt(x, z));
  for (const c of COL){
    if (c.top > y + .65 || c.top < g) continue;
    if (c.t === "b" ? (Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd) : ((x - c.x)**2 + (z - c.z)**2 < c.r*c.r)) g = c.top;
  }
  return g;
}
function place(obj, x, z, ry = 0, y){
  const n0 = COL.length;
  const g = typeof obj === "function" ? obj() : obj;
  const base = y ?? H(x, z);
  g.position.set(x, base, z); g.rotation.y = ry; staticRoot.add(g);
  const q = Math.round(ry/(Math.PI/2)) & 3, cs = [1, 0, -1, 0][q], sn = [0, 1, 0, -1][q];
  for (let i = n0; i < COL.length; i++){
    const c = COL[i], lx = c.x, lz = c.z;
    c.x = x + lx*cs + lz*sn; c.z = z - lx*sn + lz*cs;
    if (c.t === "b" && (q & 1)){ const t = c.hw; c.hw = c.hd; c.hd = t; }
    c.top += base; c.bot = c.bot > -40 ? c.bot + base : -50;
  }
  return g;
}

function buildWorld(progress){
  const R = rng(2026);
  // landmarks
  place(buildGate, POS.gate.x, POS.gate.z);
  place(buildTower, POS.tower.x, POS.tower.z);
  place(buildRamen, POS.ramen.x, POS.ramen.z, Math.PI);
  place(buildTraining, POS.training.x, POS.training.z);
  place(buildAcademy, POS.academy.x, POS.academy.z);
  place(buildSwingTree, POS.academy.x - 22, POS.academy.z + 14);
  const br = buildBridge(32, 4.6, 2.2); place(br, POS.bridge.x, POS.bridge.z, 0, 0);
  for (let i = 0; i < 16; i++){ const t0 = i/16, t1 = (i + 1)/16, yy = Math.max(br.userData.yAt(t0), br.userData.yAt(t1)) + .18; COL.push({ t: "b", x: POS.bridge.x - 16 + (t0 + t1)/2*32, z: POS.bridge.z, hw: 1.05, hd: 2.3, top: yy, bot: yy - 1 }); }
  // founders' faces carved into the cliff
  [[-54, 3], [-27, 1], [0, 0], [27, 2], [54, 4]].forEach(([x, st], i) => {
    const f = buildFace(st, i*13 + 3); f.position.set(x, 27, -142); f.scale.setScalar(1.75); staticRoot.add(f);
    COL.push({ t: "c", x, z: -140, r: 8.6, top: 27 + 6.4*1.75, bot: 12 });
  });
  progress("Raising the rooftops");
  // townhouses on a jittered grid, kept off streets and landmarks
  const reserved = [[-34, 34, -146, -64], [26, 96, -84, -28], [-30, 0, 38, 58], [16, 36, -24, -4], [-30, 30, 138, 182], [32, 52, 42, 58], [-16, 16, -66, -36], [-150, -100, 40, 110]];
  const clear = (x, z, w, d) => {
    if (Math.hypot(x, z) > 138 || x + w/2 > RIVER(z) - 18) return false;
    for (const r of reserved) if (x + w/2 > r[0] && x - w/2 < r[1] && z + d/2 > r[2] && z - d/2 < r[3]) return false;
    for (const [px, pz] of [[0, 0], [-w/2, -d/2], [w/2, -d/2], [-w/2, d/2], [w/2, d/2], [0, -d/2], [0, d/2], [-w/2, 0], [w/2, 0]]) if (pathAt(x + px, z + pz).d < 1.8) return false;
    return true;
  };
  let seed = 1;
  for (let gx = -118; gx <= 92; gx += 16.5) for (let gz = -78; gz <= 152; gz += 16.5){
    const w = 8 + R()*4.5, d = 8 + R()*4.5, x = gx + (R() - .5)*3, z = gz + (R() - .5)*3;
    if (!clear(x, z, w + 1, d + 1)) continue;
    const centre = 1 - ss(30, 120, Math.hypot(x, z + 40));
    const h = 5.2 + R()*5 + centre*4 + (R() < .1 ? 4 : 0);
    // face the nearest street (+z front = door + awning)
    const pz = pathAt(x, z + d), nzp = pathAt(x, z - d), px = pathAt(x + w, z), nxp = pathAt(x - w, z);
    const opts = [[pz.d, 0], [nzp.d, Math.PI], [px.d, Math.PI/2], [nxp.d, -Math.PI/2]].sort((a, b) => a[0] - b[0]);
    const ry = opts[0][1], swap = Math.abs(Math.sin(ry)) > .5;
    const kind = R() < .22 ? "drum" : "box", bw = swap ? d : w, bd = swap ? w : d;
    place(() => buildTownhouse(seed++, bw, bd, h, kind), x, z, ry);
    LOTS.push({ x, z, w: bw, d: bd, ry, kind, top: H(x, z) + h + .5 });
  }
  place(() => buildTownhouse(777, 11, 11, 14, "box"), 26, -14, Math.PI);          // Sora's roof
  progress("Hanging the lanterns");
  // Lantern Street: tōrō pairs + chōchin strings
  for (let z = 150; z > -70; z -= 18) for (const s of [-1, 1]){
    place(() => buildToro(1.9), s*6.6, z);
    halo(staticRoot, [s*6.6, H(s*6.6, z) + 1.33, z], "#FFC879", 1.4);
    cyl2(s*6.6, z, .45, 1.8);
  }
  for (const z of [128, 100, 72, 20, -12, -40]){ const st = buildChochinString(11.8, 9, .9, true, 4.6); place(st, 0, z, 0); }
  for (const x of [22, 40, 58, 76, -40, -62, -84]){ const st = buildChochinString(9.8, 7, .7, true, 4.2); place(st, x, 40, Math.PI/2); }
  // market stalls
  for (const [x, z, ry] of [[30, 47, Math.PI], [52, 47, Math.PI], [70, 33, 0], [-50, 33, 0], [-70, 47, Math.PI], [42, 33, 0]]){ place(buildYatai, x, z, ry); box2(x, z, 2.6, 1.4, 1.1); }
  place(() => { const g = new THREE.Group(); const y = buildYatai(); g.add(y); for (let i = 0; i < 6; i++){ const hb = blob(.18, 2, .1); paintSmooth(hb, () => C(["#6E8C58", "#A8B46A", "#8C6A42"][i % 3])); add(g, hb, sway(.1), [-1 + i*.4, 2.1, -.6]); } return g; }, 42, 51, Math.PI);   // Hana's herb stall
  for (const [x, z] of [[8, 60], [-8, 24], [9, -20], [-9, 112]]) place(buildPostBox, x, z);
  place(buildVending, 8.5, 82, -Math.PI/2); place(buildVending, -8.5, 6, Math.PI/2);
  place(buildBusShelter, 9.5, 150, -Math.PI/2);
  progress("Planting the shrine hill");
  // Fox Shrine Hill: torii avenue, sugi, lanterns, hokora, jizō
  const sp = [[138, -80], [141, -88], [144, -96], [147, -103]];
  sp.forEach(([x, z], i) => { place(() => buildTorii(4.2, 4.8), x, z, 0); COL.push({ t: "c", x: x - 2.1, z, r: .3, top: H(x, z) + 5 }, { t: "c", x: x + 2.1, z, r: .3, top: H(x, z) + 5 }); });
  for (const [x, z] of [[130, -76], [146, -76], [133, -92], [153, -90], [136, -104], [158, -100], [124, -60], [134, -58]]){ place(() => buildSugi(Math.floor(x*z) & 63, 15 + (x % 5)), x, z); cyl2(x, z, .7, H(x, z) + 10); }
  for (const s of [-1, 1]){ place(() => buildToro(2.2), 150 + s*4, -108); halo(staticRoot, [150 + s*4, H(150 + s*4, -108) + 1.5, -108], "#FFC879", 1.4); }
  place(buildHokora, 162, -116, -2.2); for (let i = 0; i < 5; i++) place(() => buildJizo(i + 1), 132 + i*1.3, -70 - i*.6, -.6);
  place(() => buildMinka(5), 160, -126, -.7);
  const fox = buildFox(); fox.scale.setScalar(1.8); fox.position.set(SHRINE.x, H(SHRINE.x, SHRINE.z) - .2, SHRINE.z); fox.rotation.y = -.55; scene.add(fox); V.fox = fox;
  fox.traverse(o => { if (o.isMesh) o.castShadow = true; });
  cyl2(SHRINE.x, SHRINE.z - 2, 7, H(SHRINE.x, SHRINE.z) + 12.5);
  // kitsunebi: foxfire wisps orbiting the hill
  V.wisps = [];
  for (let i = 0; i < 9; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color("#9FD8FF"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(1.4); scene.add(s); V.wisps.push(s); }
  progress("Growing the Cedar Deep");
  // village trees (low-poly broadleaf + a few sakura near the tower)
  for (let i = 0; i < 70; i++){
    const a = R()*Math.PI*2, d = 20 + R()*125, x = Math.cos(a)*d, z = Math.sin(a)*d;
    if (pathAt(x, z).d < 3 || groundAt(x, z) > H(x, z) + .5 || Math.abs(x - RIVER(z)) < 16 || z < -126) continue;
    let ok = true; for (const c of COL){ const dd = c.t === "b" ? Math.max(Math.abs(x - c.x) - c.hw, Math.abs(z - c.z) - c.hd) : Math.hypot(x - c.x, z - c.z) - c.r; if (dd < 3){ ok = false; break; } }
    if (!ok) continue;
    place(() => buildBroadleaf(i + 3, 6 + R()*4), x, z, R()*6); cyl2(x, z, .45, H(x, z) + 6);
  }
  for (const [x, z] of [[-22, -70], [22, -70], [-24, -50], [24, -50], [70, -20], [86, -64]]){ place(() => buildSakura(Math.floor(Math.abs(x*z)) % 9 + 1, 6.4), x, z); cyl2(x, z, .5, H(x, z) + 5); }
  for (let i = 0; i < 6; i++){ const x = -150 + i*5.5, z = 42 + (i % 2)*4; place(() => buildBamboo(i + 1, 9, 8), x, z); }
  for (let i = 0; i < 26; i++){ const a = R()*6.28, d = 60 + R()*230, x = Math.cos(a)*d, z = Math.sin(a)*d; if (pathAt(x, z).d < 3 || groundAt(x, z) > H(x, z) + .5 || Math.abs(x - RIVER(z)) < 14) continue; place(() => buildMochiRocks(i + 1, 1.2 + R()*1.6), x, z); }
  // the forest ring: giant cedars + broadleaf understory, instanced
  const giants = [[], [], []], unders = [[], []];
  for (let i = 0; i < 1300; i++){
    const a = R()*Math.PI*2, d = 150 + R()*200, x = Math.cos(a)*d, z = Math.sin(a)*d;
    if (Math.abs(x) > 355 || Math.abs(z) > 355 || pathAt(x, z).d < 5 || Math.abs(x - RIVER(z)) < 18) continue;
    if (Math.hypot(x - SHRINE.x, z - SHRINE.z) < 30) continue;
    const y = H(x, z), sl = Math.abs(H(x + 2, z) - H(x - 2, z)) + Math.abs(H(x, z + 2) - H(x, z - 2));
    if (sl > 3.2) continue;
    if (Math.abs(x) < 26 && z > 150) continue;
    const dens = .35 + .65*(1 - ss(-260, -60, x))*.8 + (z < -150 ? .2 : 0);
    if (R() > dens) continue;
    if (R() < .62) { giants[i % 3].push(M4(x, y - .5, z, R()*6, .85 + R()*.45)); cyl2(x, z, 1.5, y + 30); }
    else unders[i % 2].push(M4(x, y - .2, z, R()*6, .9 + R()*.6));
  }
  giants.forEach((list, i) => list.length && instance(buildGiantTree(91 + i, 28 + i*5), list, scene, false));
  unders.forEach((list, i) => list.length && instance(buildBroadleaf(51 + i, 8, true), list, scene, false));
  // mosslings
  V.moss = MOSS.map(([x, z], i) => { const m = buildMossling(i + 1); const y = groundAt(x, z); m.position.set(x, y, z); m.scale.setScalar(1.6); scene.add(m); return { m, x, z, y, found: false }; });
  progress("Scattering the little things"); buildDetails(R);
  progress("Baking");
  bake(staticRoot, scene);
}

/* ---------- falling leaves around the player ---------- */
function buildLeaves(){
  const N = 260, g = new THREE.PlaneGeometry(.16, .1);
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 });
  const im = new THREE.InstancedMesh(g, m, N); im.frustumCulled = false; scene.add(im);
  const r = rng(5), cols = ["#7FA04E", "#B9A040", "#D9853A", "#9DB862", "#C4602E"];
  const L = []; for (let i = 0; i < N; i++){ L.push({ x: (r() - .5)*60, y: r()*24, z: (r() - .5)*60, s: r()*6, sp: .6 + r()*.8 }); im.setColorAt(i, C(cols[i % cols.length])); }
  V.leaves = { im, L };
}
/* ---------- people ---------- */
const NPCS = [];
function spawnPeople(){
  for (const p of PEOPLE){
    if (p.fox){ NPCS.push({ ...p, x: p.at[0], z: p.at[2], y: H(p.at[0], p.at[2]), fox: true }); continue; }
    const P = buildPerson({ ...p.look, seed: p.id.length });
    const x = p.at[0], z = p.at[2], y = p.roof ? groundAt(x, z) : Math.max(H(x, z), waterAt(x, z));
    P.g.position.set(x, y, z); P.g.rotation.y = p.face; scene.add(P.g);
    NPCS.push({ ...p, P, x, z, y, yaw0: p.face });
  }
  // wanderers: villagers walking between street points
  V.walkers = [];
  const looks = [
    { top: PAL.teal, bot: PAL.darkwood, style: "bun", hair: "#2E2420" }, { top: PAL.ochre, bot: PAL.cloth, style: "cap", hair: "#4A3A30" },
    { top: pal("#5A6E42", "#788E58", "#A2B47E"), vest: pal("#5A6E42", "#788E58", "#A2B47E"), bot: PAL.cloth, style: "spiky", hair: "#2A2420", band: true },
    { top: PAL.terra, bot: PAL.darkwood, style: "long", hair: "#1E1A18" }, { top: PAL.plaster, bot: PAL.cloth, style: "bob", hair: "#6A4A30" },
    { top: PAL.cloth, bot: PAL.cloth, style: "spiky", hair: "#8A5A30", band: true, scarf: PAL.ochre }, { top: PAL.peach, bot: PAL.darkwood, style: "bun", hair: "#D8D4CC", h: .88 },
  ];
  const r = rng(9);
  for (let i = 0; i < 14; i++){
    const P = buildPerson({ ...looks[i % looks.length], seed: i + 2, skin: ["#C99A78", "#E3B896", "#B88A68", "#D9A98A"][i % 4], h: (looks[i % looks.length].h || 1)*(i % 5 === 0 ? .72 : .95 + r()*.1) });
    const seg = PATHS[i % 9], t = r(); const x = lerp(seg[0], seg[2], t), z = lerp(seg[1], seg[3], t);
    P.g.position.set(x, H(x, z), z); scene.add(P.g);
    V.walkers.push({ P, x, z, tx: x, tz: z, wait: r()*4, r: rng(100 + i) });
  }
}
function pickTarget(w){ const s = PATHS[Math.floor(w.r()*9)], t = w.r(); w.tx = lerp(s[0], s[2], t) + (w.r() - .5)*4; w.tz = lerp(s[1], s[3], t) + (w.r() - .5)*4; }

/* ---------- player ---------- */
const player = { x: 0, y: 0, z: 146, vx: 0, vy: 0, vz: 0, yaw: Math.PI, onGround: true, jumps: 0, wall: false, onWater: false };
let ME;
const input = { f: 0, s: 0, run: false, jump: false, jumpHeld: false };
const keys = new Set();
const cam = { yaw: 0, pitch: .2, dist: 7.5, tYaw: 0, tPitch: .2, tDist: 7.5, x: 0, y: 5, z: 160, tx: 0, ty: 0, tz: 0, lastDrag: -9 };
const R_PLAYER = .38;

function collide(p){
  p.wall = false;
  for (const c of COL){
    if (p.y >= c.top - .05 || p.y + 1.7 < c.bot) continue;
    if (c.t === "b"){
      const dx = p.x - c.x, dz = p.z - c.z, ox = c.hw + R_PLAYER - Math.abs(dx), oz = c.hd + R_PLAYER - Math.abs(dz);
      if (ox > 0 && oz > 0){ if (ox < oz) p.x += Math.sign(dx)*ox; else p.z += Math.sign(dz)*oz; p.wall = true; }
    } else {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + R_PLAYER;
      if (d < m && d > 1e-4){ p.x += dx/d*(m - d); p.z += dz/d*(m - d); p.wall = true; }
    }
  }
}
function stepPlayer(dt){
  const fwd = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), right = new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
  const mv = fwd.multiplyScalar(input.f).add(right.multiplyScalar(input.s)); const mag = Math.min(1, mv.length()); if (mag > 0) mv.normalize();
  const speed = (input.run ? 12.5 : 5.2)*mag;
  const k = 1 - Math.exp(-(player.onGround ? 10 : 2.6)*dt);
  player.vx = lerp(player.vx, mv.x*speed, k); player.vz = lerp(player.vz, mv.z*speed, k);
  player.x += player.vx*dt; player.z += player.vz*dt;
  collide(player);
  // ninja wall-run: run into a wall and keep going up it
  if (player.wall && input.run && mag > .3){ player.vy = Math.max(player.vy, 9.5); player.wallRun = .2; } else player.wallRun = Math.max(0, (player.wallRun || 0) - dt);
  const rr = Math.hypot(player.x, player.z); if (rr > 352){ player.x *= 352/rr; player.z *= 352/rr; }
  if (input.jump){ if (player.onGround || player.jumps < 2){ player.vy = player.onGround ? 9.2 : 8.4; player.jumps++; player.onGround = false; } input.jump = false; }
  player.vy -= 24*dt; player.y += player.vy*dt;
  const g = groundAt(player.x, player.z, player.y);
  player.onWater = waterAt(player.x, player.z) >= H(player.x, player.z) && g === waterAt(player.x, player.z);
  if (player.y <= g || (player.onGround && player.y - g < .55 && player.vy <= 0)){ player.y = g; player.vy = 0; player.onGround = true; player.jumps = 0; }
  else player.onGround = false;
  if (player.y < -30){ player.x = 0; player.z = 146; player.y = 0; }
  const hs = Math.hypot(player.vx, player.vz);
  if (hs > .4) player.yaw = lerpAngle(player.yaw, Math.atan2(player.vx, player.vz), 1 - Math.exp(-12*dt));
  return hs;
}
function lerpAngle(a, b, t){ let d = ((b - a + Math.PI) % (Math.PI*2) + Math.PI*2) % (Math.PI*2) - Math.PI; return a + d*t; }
function stepCamera(dt, t){
  // auto-follow behind the player when they move and you haven't dragged for a while (calm, never springy)
  if (t - cam.lastDrag > 2.2 && Math.hypot(player.vx, player.vz) > 2) cam.tYaw = lerpAngle(cam.tYaw, player.yaw + Math.PI, 1 - Math.exp(-.9*dt));
  const k = 1 - Math.exp(-6*dt);
  cam.yaw = lerpAngle(cam.yaw, cam.tYaw, k); cam.pitch = lerp(cam.pitch, cam.tPitch, k); cam.dist = lerp(cam.dist, cam.tDist, k);
  const kt = 1 - Math.exp(-9*dt);
  cam.tx = lerp(cam.tx, player.x, kt); cam.ty = lerp(cam.ty, player.y + 1.55, 1 - Math.exp(-5*dt)); cam.tz = lerp(cam.tz, player.z, kt);
  let d = cam.dist;
  const dir = new THREE.Vector3(Math.sin(cam.yaw)*Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw)*Math.cos(cam.pitch));
  for (let i = 1; i <= 8; i++){ // pull in front of walls
    const s = d*i/8, x = cam.tx + dir.x*s, y = cam.ty + dir.y*s, z = cam.tz + dir.z*s;
    let hit = false; for (const c of COL){ if (y > c.top || y < c.bot) continue; if (c.t === "b" ? (Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd) : ((x - c.x)**2 + (z - c.z)**2 < c.r*c.r)){ hit = true; break; } }
    if (hit){ d = Math.max(1.2, s - .6); break; }
  }
  camera.position.set(cam.tx + dir.x*d, cam.ty + dir.y*d, cam.tz + dir.z*d);
  const gy = H(camera.position.x, camera.position.z) + .6; if (camera.position.y < gy) camera.position.y = gy;
  camera.lookAt(cam.tx, cam.ty, cam.tz);
}

/* ---------- time of day (smooth blend between presets) ---------- */
const TOD = { cur: null, target: "golden", k: 1, night: 0 };
const _c = new THREE.Color();
function lightVals(name){ const L = LIGHTS[name]; return { sun: new THREE.Color(L.sun), si: L.si, el: L.el, az: L.az, top: new THREE.Color(L.top), hor: new THREE.Color(L.hor), hemiS: new THREE.Color(L.hemiS), hemiG: new THREE.Color(L.hemiG), hi: L.hi, glow: L.glow, rim: new THREE.Color(L.rim), exp: L.exp, night: name === "night" ? 1 : 0 }; }
function setTod(name, now){ TOD.target = name; if (now) TOD.cur = lightVals(name); try { localStorage.setItem("hinoki.tod", name); } catch (e){} updateHud(); }
function stepTod(dt){
  if (!TOD.cur) TOD.cur = lightVals("golden");
  const T = lightVals(TOD.target), k = 1 - Math.exp(-1.6*dt), c = TOD.cur;
  for (const key of Object.keys(T)){ if (T[key] instanceof THREE.Color) c[key].lerp(T[key], k); else c[key] = lerp(c[key], T[key], k); }
  const r = 160; sun.position.set(player.x + Math.cos(c.az)*Math.cos(c.el)*r, player.y + Math.sin(c.el)*r, player.z + Math.sin(c.az)*Math.cos(c.el)*r);
  sun.target.position.set(player.x, player.y, player.z); sun.color.copy(c.sun); sun.intensity = c.si;
  skyU.top.value.copy(c.top); skyU.hor.value.copy(c.hor); skyU.sunCol.value.copy(c.sun); skyU.night.value = c.night;
  skyU.sunDir.value.set(Math.cos(c.az)*Math.cos(c.el), Math.sin(c.el), Math.sin(c.az)*Math.cos(c.el));
  hemi.color.copy(c.hemiS); hemi.groundColor.copy(c.hemiG); hemi.intensity = c.hi;
  scene.fog.color.copy(c.hor).multiplyScalar(.94);
  renderer.toneMappingExposure = c.exp;
  for (const e of emissives){ if (e.m) e.m.emissiveIntensity = e.base*c.glow; if (e.sprite) e.sprite.material.opacity = Math.min(1, e.base*c.glow*.55); if (e.plight) e.plight.intensity = e.base*c.glow; }
  for (const m of _softCache.values()) if (m.userData.soft) m.userData.soft.uRim.value.copy(c.rim);
  TOD.night = c.night;
}

/* ---------- UI ---------- */
const $ = id => document.getElementById(id);
const met = new Set(); let mossFound = 0;
try { (JSON.parse(localStorage.getItem("hinoki.met") || "[]")).forEach(x => met.add(x)); } catch (e){}
function saveMet(){ try { localStorage.setItem("hinoki.met", JSON.stringify([...met])); } catch (e){} }
let caption = null, capT = 0;
function showCaption(name, sub){ $("cap-name").textContent = name; $("cap-sub").textContent = sub; const el = $("caption"); el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); }
function toast(msg){ const el = $("toast"); el.textContent = msg; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); }
function updateHud(){
  $("tod-label").textContent = LIGHTS[TOD.target].label;
  $("met-count").textContent = `${met.size}/${PEOPLE.length}`;
  const list = $("journal-list"); list.innerHTML = "";
  for (const p of PEOPLE){
    const li = document.createElement("li"); li.className = met.has(p.id) ? "met" : "";
    li.innerHTML = `<span class="jn">${met.has(p.id) ? p.name : "Someone"}</span><span class="jr">${met.has(p.id) ? p.role : hintFor(p)}</span>`;
    list.appendChild(li);
  }
  $("moss-count").textContent = `${mossFound} of ${MOSS.length}`;
}
function hintFor(p){ const near = PLACES.reduce((b, pl) => { if (!pl.r) return b; const d = Math.hypot(pl.x - p.at[0], pl.z - p.at[2]); return d < b[0] ? [d, pl] : b; }, [1e9, null])[1]; return `Somewhere near ${near.name}${p.roof ? ", up high" : ""}`; }

let talking = null, lineI = 0, typing = 0;
function nearestNpc(){
  let best = null, bd = 1e9;
  for (const n of NPCS){ const d = Math.hypot(player.x - n.x, player.z - n.z), dy = Math.abs(player.y - n.y), lim = n.fox ? 20 : 3.4; if (d < lim && dy < (n.fox ? 14 : 2.2) && d < bd){ bd = d; best = n; } }
  return best;
}
function talk(){
  if (talking){ if (typing < talking.lines[lineI].length){ typing = 1e9; return; } lineI++; if (lineI >= talking.lines.length){ endTalk(); return; } typing = 0; return; }
  const n = nearestNpc(); if (!n) return;
  talking = n; lineI = 0; typing = 0;
  $("dlg-name").textContent = n.name; $("dlg-role").textContent = n.role; $("dialog").hidden = false; $("prompt").hidden = true;
  if (!met.has(n.id)){ met.add(n.id); saveMet(); updateHud(); setTimeout(() => toast(`Met ${n.name} · ${met.size} of ${PEOPLE.length} villagers`), 600); }
}
function endTalk(){ talking = null; $("dialog").hidden = true; }

/* map */
let mapImg = null;
function drawMapBase(){
  const S = 360, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++){
    const wx = (i/S - .5)*720, wz = (j/S - .5)*720, h = H(wx, wz), sh = (H(wx - 2, wz - 2) - H(wx + 2, wz + 2))*.06;
    let r = 222, g = 210, b = 182;
    const p = pathAt(wx, wz); if (p.d < .5){ r = 176; g = 150; b = 112; }
    if (h > 8){ r -= 18; g -= 22; b -= 30; } if (h > 30){ r = 196; g = 172; b = 136; }
    if (waterAt(wx, wz) > h){ r = 128; g = 168; b = 172; }
    const k = 1 + clamp(sh, -.3, .3), o = (j*S + i)*4; img.data[o] = r*k; img.data[o + 1] = g*k; img.data[o + 2] = b*k; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // forest dots + buildings
  x.fillStyle = "rgba(78,104,70,.55)";
  for (const c2 of COL) if (c2.t === "c" && c2.r > 1.2 && c2.r < 1.6){ x.beginPath(); x.arc((c2.x/720 + .5)*S, (c2.z/720 + .5)*S, 1.6, 0, 7); x.fill(); }
  x.fillStyle = "rgba(150,72,48,.75)";
  for (const c2 of COL){ if (c2.t === "b" && c2.hw > 3 && c2.top < 40) x.fillRect((c2.x - c2.hw)/720*S + S/2, (c2.z - c2.hd)/720*S + S/2, c2.hw*2/720*S, c2.hd*2/720*S); if (c2.t === "c" && c2.r > 4 && c2.r < 16){ x.beginPath(); x.arc((c2.x/720 + .5)*S, (c2.z/720 + .5)*S, c2.r/720*S, 0, 7); x.fill(); } }
  mapImg = c;
}
function drawMap(){
  const cv = $("map-canvas"), S = cv.width = cv.clientWidth*devicePixelRatio, x = cv.getContext("2d"); cv.height = S;
  x.imageSmoothingEnabled = true; x.drawImage(mapImg, 0, 0, S, S);
  const P = (wx, wz) => [(wx/720 + .5)*S, (wz/720 + .5)*S];
  x.textAlign = "center"; x.font = `${Math.round(S*.028)}px Marcellus, Georgia, serif`;
  for (const pl of PLACES){ if (!pl.r) continue; const [px, py] = P(pl.x, pl.z); x.fillStyle = "#2C2823"; x.beginPath(); x.arc(px, py, S*.008, 0, 7); x.fill(); x.fillStyle = "rgba(44,40,35,.9)"; x.textAlign = pl.lx ? (pl.lx > 0 ? "left" : "right") : "center"; x.fillText(pl.name, px + (pl.lx || 0)*S*.014, py + (pl.ly ? pl.ly*S*.012 : -S*.018)); }
  const [qx, qy] = P(player.x, player.z);
  x.save(); x.translate(qx, qy); x.rotate(-player.yaw + Math.PI); x.fillStyle = "#B8402E"; x.beginPath(); x.moveTo(0, -S*.022); x.lineTo(S*.013, S*.013); x.lineTo(-S*.013, S*.013); x.closePath(); x.fill(); x.restore();
}
function travelTo(pl){
  const f = $("fade"); f.classList.add("on");
  setTimeout(() => {
    let tx = pl.x, tz = pl.z + (pl.id === "tower" ? 26 : pl.id === "shrine" ? 22 : pl.id === "clifftop" ? 0 : 6);
    if (pl.id === "clifftop") tz = -160;
    player.x = tx; player.z = tz; player.y = groundAt(tx, tz) + .5; player.vx = player.vz = player.vy = 0;
    cam.tx = tx; cam.tz = tz; cam.ty = player.y + 1.5; cam.tYaw = cam.yaw = Math.atan2(tx - pl.x, tz - pl.z) || 0;
    if (pl.id === "clifftop"){ cam.tYaw = cam.yaw = Math.PI; }
    f.classList.remove("on");
  }, 650);
  toggleMap(false);
}
function toggleMap(on){ $("map").hidden = !on; if (on) drawMap(); }
function toggleJournal(on){ $("journal").hidden = !on; }

/* ---------- input ---------- */
addEventListener("keydown", e => {
  if (e.repeat && (e.code === "Space" || e.code === "KeyE")) return;
  keys.add(e.code);
  if (e.code === "Space"){ input.jump = true; e.preventDefault(); }
  if (e.code === "KeyE" || e.code === "Enter") talk();
  if (e.code === "KeyM") toggleMap($("map").hidden);
  if (e.code === "KeyJ") toggleJournal($("journal").hidden);
  if (e.code === "KeyT") cycleTod();
  if (e.code === "Escape"){ toggleMap(false); toggleJournal(false); endTalk(); }
});
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
function cycleTod(){ const i = TOD_ORDER.indexOf(TOD.target); setTod(TOD_ORDER[(i + 1) % TOD_ORDER.length]); }
let drag = null;
canvas.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && e.clientX < innerWidth*.45) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => { if (!drag || drag.id !== e.pointerId) return; cam.tYaw -= (e.clientX - drag.x)*.006; cam.tPitch = clamp(cam.tPitch + (e.clientY - drag.y)*.004, -.25, 1.2); drag.x = e.clientX; drag.y = e.clientY; cam.lastDrag = performance.now()/1000; });
canvas.addEventListener("pointerup", () => drag = null); canvas.addEventListener("pointercancel", () => drag = null);
canvas.addEventListener("wheel", e => { cam.tDist = clamp(cam.tDist + e.deltaY*.01, 3.5, 22); e.preventDefault(); }, { passive: false });
// touch joystick
const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
$("joy").addEventListener("pointerdown", e => { joy.id = e.pointerId; const r = $("joy").getBoundingClientRect(); joy.x0 = r.left + r.width/2; joy.y0 = r.top + r.height/2; $("joy").setPointerCapture(e.pointerId); moveJoy(e); });
$("joy").addEventListener("pointermove", e => { if (e.pointerId === joy.id) moveJoy(e); });
const endJoy = () => { joy.id = null; joy.dx = joy.dy = 0; $("joy-knob").style.transform = ""; };
$("joy").addEventListener("pointerup", endJoy); $("joy").addEventListener("pointercancel", endJoy);
function moveJoy(e){ let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const m = Math.hypot(dx, dy), R = 46; if (m > R){ dx *= R/m; dy *= R/m; } joy.dx = dx/R; joy.dy = dy/R; $("joy-knob").style.transform = `translate(${dx}px, ${dy}px)`; }
$("b-jump").addEventListener("pointerdown", e => { input.jump = true; e.preventDefault(); });
$("b-run").addEventListener("click", () => { touchRun = !touchRun; $("b-run").setAttribute("aria-pressed", touchRun); });
$("b-talk").addEventListener("click", talk);
let touchRun = false;
$("btn-time").addEventListener("click", cycleTod);
$("btn-map").addEventListener("click", () => toggleMap($("map").hidden));
$("btn-journal").addEventListener("click", () => toggleJournal($("journal").hidden));
$("map-close").addEventListener("click", () => toggleMap(false));
$("journal-close").addEventListener("click", () => toggleJournal(false));
$("dialog").addEventListener("click", talk);
$("prompt").addEventListener("click", talk);
$("map-canvas").addEventListener("click", e => {
  const r = $("map-canvas").getBoundingClientRect(), wx = ((e.clientX - r.left)/r.width - .5)*720, wz = ((e.clientY - r.top)/r.height - .5)*720;
  let best = null, bd = 30; for (const pl of PLACES){ if (!pl.r) continue; const d = Math.hypot(pl.x - wx, pl.z - wz); if (d < bd){ bd = d; best = pl; } }
  if (best) travelTo(best);
});

/* ---------- main loop ---------- */
let last = performance.now(), started = false, curPlace = null;
const tmpQ = new THREE.Vector3();
function frame(now){
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last)/1000); last = now; const t = now/1000;
  SOFT.time.value = t;
  if (started && !talking){
    input.f = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - joy.dy;
    input.s = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + joy.dx;
    input.run = keys.has("ShiftLeft") || keys.has("ShiftRight") || touchRun;
  } else { input.f = input.s = 0; }
  const hs = stepPlayer(dt);
  if (ME){ ME.g.position.set(player.x, player.y, player.z); ME.g.rotation.y = player.yaw; animPerson(ME, dt, player.onGround ? hs : Math.max(hs, 7), t); if (!player.onGround){ ME.legs[0].rotation.x = -.7; ME.legs[1].rotation.x = .3; } }
  stepCamera(dt, t);
  if (window.__camOverride){ const o = window.__camOverride; camera.position.set(o[0], o[1], o[2]); camera.lookAt(o[3], o[4], o[5]); }
  stepTod(dt);
  sky.position.copy(camera.position);
  // npcs: idle breathing, turn toward you when close
  for (const n of NPCS){
    if (n.fox) continue;
    const d = Math.hypot(player.x - n.x, player.z - n.z);
    const want = d < 6 ? Math.atan2(player.x - n.x, player.z - n.z) : n.yaw0;
    n.P.g.rotation.y = lerpAngle(n.P.g.rotation.y, want, 1 - Math.exp(-3*dt));
    animPerson(n.P, dt, 0, t);
    if (n.id === "ren"){ n.P.arms[1].rotation.x = -1.4 + Math.sin(t*9)*.6; }       // punching the post
    if (n.id === "genzo"){ n.P.arms[0].rotation.x = -1 + Math.sin(t*3)*.3; }         // stirring the pot
    if (n.id === "kaito"){ n.P.arms[1].rotation.x = -1.2; n.P.arms[1].rotation.z = .3; }
  }
  for (const w of (V.walkers || [])){
    const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
    let sp = 0;
    if (w.wait > 0) w.wait -= dt; else if (d < .6){ w.wait = 2 + w.r()*6; pickTarget(w); } else { sp = 1.5; w.x += dx/d*sp*dt; w.z += dz/d*sp*dt; w.P.g.rotation.y = lerpAngle(w.P.g.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-5*dt)); }
    w.P.g.position.set(w.x, Math.max(H(w.x, w.z), waterAt(w.x, w.z)), w.z); w.P.g.visible = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) < 140; if (w.P.g.visible) animPerson(w.P, dt, sp, t);
  }
  // fox: breathe, tails sway, wake when you come close
  if (V.fox){
    const fd = Math.hypot(player.x - SHRINE.x, player.z - SHRINE.z), awake = fd < 34 ? 1 : 0;
    V.foxAwake = lerp(V.foxAwake || 0, awake, 1 - Math.exp(-1.5*dt));
    V.fox.children[1] && (V.fox.scale.y = 1.8*(1 + Math.sin(t*.9)*.012));
    for (const tl of V.foxTails){ let k = 0; tl.g.traverse(o => { if (o.userData.k !== undefined){ o.rotation.z = o.userData.cz + Math.sin(t*.7 + tl.i*.7 + o.userData.k*.5)*.08; o.rotation.x = -.1 + Math.sin(t*.5 + tl.i)*.05; } }); }
    for (const e of V.foxEyes) e.scale.y = lerp(.12, .8, V.foxAwake);
    if (V.foxHead){ const want = Math.atan2(player.x - SHRINE.x, player.z - SHRINE.z) - V.fox.rotation.y; V.foxHead.rotation.y = lerpAngle(V.foxHead.rotation.y, clamp(lerpAngle(0, want, 1), -.7, .7)*V.foxAwake, 1 - Math.exp(-1.2*dt)); V.foxHead.rotation.x = lerp(.25, 0, V.foxAwake); }
    V.wisps.forEach((s, i) => { const a = t*.25 + i/9*Math.PI*2, r = 16 + Math.sin(t*.6 + i)*2; s.position.set(SHRINE.x + Math.cos(a)*r, H(SHRINE.x, SHRINE.z) + 8 + Math.sin(t*.9 + i*2)*3, SHRINE.z + Math.sin(a)*r); s.material.opacity = .35 + TOD.night*.6; });
  }
  // little things
  if (V.swing) V.swing.rotation.z = Math.sin(t*1.1)*.25;
  if (V.noren) V.noren.forEach((m, i) => m.rotation.x = Math.sin(t*1.4 + i*.8)*.06);
  if (V.clouds) V.clouds.rotation.y = t*.002;
  for (const m of (V.moss || [])){ if (m.found) { m.m.rotation.y += dt*4; m.m.position.y = m.y + Math.abs(Math.sin(t*5))*.4; continue; }
    m.m.position.y = m.y + Math.abs(Math.sin(t*2 + m.x))*.08; if (Math.hypot(player.x - m.x, player.z - m.z) < 2.4 && Math.abs(player.y - m.y) < 2){ m.found = true; mossFound++; updateHud(); toast(mossFound === MOSS.length ? "All five mosslings found. They'll follow you home in the real game." : `A mossling! ${mossFound} of ${MOSS.length}`); } }
  if (V.leaves){
    const { im, L } = V.leaves, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    L.forEach((l, i) => {
      l.y -= dt*l.sp; l.s += dt; if (l.y < -2){ l.y = 20 + Math.random()*6; l.x = (Math.random() - .5)*60; l.z = (Math.random() - .5)*60; }
      const wx = player.x + l.x + Math.sin(l.s*1.3)*1.2, wz = player.z + l.z + Math.cos(l.s)*.8;
      e.set(l.s*2.1, l.s*1.3, l.s*1.7); q.setFromEuler(e); m4.compose(tmpQ.set(wx, player.y + l.y, wz), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  // ripples when walking on water
  if (V.ripple){ const on = player.onWater && player.onGround; V.ripple.visible = on; if (on){ V.ripple.position.set(player.x, player.y + .03, player.z); const s = 1 + (t*1.5 % 1)*2.2; V.ripple.scale.set(s, s, s); V.ripple.material.opacity = .55*(1 - (t*1.5 % 1)); } }
  // place captions
  if (started){
    let pl = null, bd = 1e9;
    for (const p of PLACES){ if (!p.r) continue; const d = Math.hypot(player.x - p.x, player.z - p.z); if (d < p.r && d < bd){ bd = d; pl = p; } }
    if (!pl && player.y > H(player.x, player.z) + 4 && Math.hypot(player.x, player.z) < 140) pl = PLACES.find(p => p.id === "rooftops");
    if (pl && pl !== curPlace){ curPlace = pl; showCaption(pl.name, pl.sub); $("place").textContent = pl.name; }
    const n = talking ? null : nearestNpc();
    $("prompt").hidden = !n; if (n) $("prompt-name").textContent = n.name;
    if (talking){ typing += dt*42; const s = talking.lines[lineI]; $("dlg-text").textContent = s.slice(0, Math.floor(typing)); if (Math.hypot(player.x - talking.x, player.z - talking.z) > (talking.fox ? 20 : 6)) endTalk(); }
    if (!$("map").hidden) drawMap();
    $("hint-wall").classList.toggle("on", !!player.wallRun);
  }
  if (V.steam) V.steam.forEach((s, i) => { const k = (t*.35 + i/V.steam.length) % 1; s.position.set(V.steamAt.x + Math.sin(t + i)*.2, V.steamAt.y + k*2.2, V.steamAt.z); s.material.opacity = (1 - k)*.35; s.scale.setScalar(.6 + k*1.4); });
  stepDetails(dt, t);
  renderer.render(scene, camera);
}

/* ---------- boot ---------- */
async function boot(){
  const status = $("load-status");
  const step = (msg) => new Promise(r => { status.textContent = msg + "…"; setTimeout(r, 30); });
  try { await Promise.race([document.fonts.load('700 64px "Noto Serif JP"', "檜里らーめん月見学"), new Promise(r => setTimeout(r, 2500))]); } catch (e){}
  await step("Shaping the valley"); buildTerrain(); buildWater(); buildFar();
  await step("Carving the founders");
  const msgs = []; buildWorld(m => msgs.push(m));
  await step("Waking the villagers"); spawnPeople();
  ME = buildPerson({ top: pal("#26324A", "#34446A", "#4E6290"), bot: pal("#26324A", "#34446A", "#4E6290"), style: "spiky", hair: "#2A2220", hair2: "#4A3A30", band: true, scarf: pal("#B86A22", "#E0903A", "#F5BA6A"), skin: "#D8A886", seed: 42 });
  scene.add(ME.g);
  buildLeaves();
  await step("Laying the stones and the grass"); buildStreets(); buildGroundTiles(); buildLife();
  V.ripple = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); V.ripple.rotation.x = -Math.PI/2; scene.add(V.ripple);
  V.steamAt = new THREE.Vector3(POS.ramen.x + 1.5, 2.4, POS.ramen.z + .2);
  V.steam = []; for (let i = 0; i < 6; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffffff, transparent: true, depthWrite: false })); scene.add(s); V.steam.push(s); }
  drawMapBase();
  let tod = "golden"; try { tod = localStorage.getItem("hinoki.tod") || "golden"; } catch (e){}
  if (!LIGHTS[tod]) tod = "golden";
  setTod(tod, true);
  player.y = groundAt(player.x, player.z); cam.tx = player.x; cam.tz = player.z; cam.ty = player.y + 1.5;
  updateHud();
  status.textContent = "Ready";
  $("begin").disabled = false; $("begin").textContent = "Enter the village";
  window.__ready = true;
}
$("begin").addEventListener("click", () => { $("title").classList.add("off"); started = true; setTimeout(() => showCaption("The Great Gate", "Where every journey into the leaves begins"), 700); canvas.focus(); });
requestAnimationFrame(frame);
boot();
window.__scene = scene; window.__hv = { player, cam, setTod, travelTo, PLACES, COL, talk, NPCS, renderer };
