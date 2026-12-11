
/* ---------- light and sky ---------- */
const SUN_DIR = new THREE.Vector3(-.86, .36, .36).normalize();
const hemi = new THREE.HemisphereLight(lin("#ffe1bd"), lin("#55663f"), .62); scene.add(hemi);
const sun = new THREE.DirectionalLight(lin("#ffd3a0"), 1.0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
{ const c = sun.shadow.camera; c.left = -100; c.right = 100; c.top = 100; c.bottom = -100; c.near = 1; c.far = 900; }
sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
scene.add(sun, sun.target);
const LR = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(), LU = new THREE.Vector3().crossVectors(SUN_DIR, LR).normalize();
const _sc = new THREE.Vector3();
function placeSun(fx, fy, fz){ // shadow box follows the shot, snapped to whole shadow texels so edges never crawl
  const texel = 200/2048; _sc.set(fx, fy, fz);
  const a = Math.round(_sc.dot(LR)/texel)*texel, b = Math.round(_sc.dot(LU)/texel)*texel, d = _sc.dot(SUN_DIR);
  _sc.copy(LR).multiplyScalar(a).addScaledVector(LU, b).addScaledVector(SUN_DIR, d);
  sun.target.position.copy(_sc); sun.position.copy(_sc).addScaledVector(SUN_DIR, 420); sun.target.updateMatrixWorld();
}
{ // sky dome
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: lin("#3f6fb8") }, mid: { value: lin("#9fb9d6") }, hor: { value: lin("#f6c58f") }, bot: { value: lin("#f2cfa2") }, sunDir: { value: SUN_DIR }, sunCol: { value: lin("#fff0c8") } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vD;
void main(){ float y = vD.y; vec3 c = y > 0.0 ? mix(mix(hor, mid, smoothstep(0.0, 0.16, y)), top, smoothstep(0.16, 0.7, y)) : mix(hor, bot, smoothstep(0.0, -0.2, y));
  float s = max(dot(normalize(vD), sunDir), 0.0); c += sunCol * (pow(s, 900.0) * 3.0 + pow(s, 24.0) * 0.45 + pow(s, 4.0) * 0.12);
  gl_FragColor = vec4(c, 1.0);
#include <encodings_fragment>
}` });
  m.toneMapped = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 20), m); sky.renderOrder = -10; sky.raycast = () => {}; sky.userData.sky = true; scene.add(sky);
  srand(31); const cm = toon("#fff0de", { fog: false }), cs = toon("#f2c7a8", { fog: false });
  for (let i = 0; i < 14; i++){ const a = rr(0, TAU), r = rr(1500, 2600), g = grp(scene, [Math.cos(a)*r + 90, rr(260, 520), Math.sin(a)*r]); g.userData.cloud = true;
    const n = 4 + Math.floor(rnd()*4); for (let j = 0; j < n; j++){ const s = rr(50, 110); const mm = new THREE.Mesh(GEO.sphLo, j % 3 ? cm : cs); mm.position.set(rr(-140, 140), rr(-10, 25), rr(-60, 60)); mm.scale.set(s*1.6, s*.55, s); mm.raycast = () => {}; g.add(mm); } }
}

/* ---------- ground ---------- */
{
  const S = 2600, N = 260, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI/2); g.translate(90, 0, 40);
  const p = g.attributes.position, col = new Float32Array(p.count*3), c = new THREE.Color(), A = lin("#7ea24c"), B = lin("#5d8a3e"), D = lin("#9aa25a"), F = lin("#6d7f8c");
  for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), h = groundH(x, z); p.setY(i, h);
    const n = fbm(x*.02, z*.02); c.copy(A).lerp(B, n); c.lerp(D, sm(.62, .9, fbm(x*.008 + 9, z*.008 + 2))*.6); c.lerp(F, sm(40, 160, h)*.55);
    col[i*3] = c.r; col[i*3 + 1] = c.g; col[i*3 + 2] = c.b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, VCOL); m.receiveShadow = true; m.userData.ground = true; scene.add(m);
}

/* ---------- merged builders for the static village ---------- */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)).clone();
class Merge {
  constructor(){ this.pos = []; this.nor = []; this.col = []; }
  add(geo, matrix, hex, pre){ const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (pre) g.applyMatrix4(pre); g.applyMatrix4(matrix);
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = lin(hex);
    for (let i = 0; i < p.length; i++){ this.pos.push(p[i]); this.nor.push(n[i]); } for (let i = 0; i < p.length/3; i++) this.col.push(c.r, c.g, c.b); g.dispose(); return this; }
  box(x, y, z, w, h, d, hex, ry = 0, rx = 0, rz = 0){ return this.add(GEO.box, M(x, y, z, rx, ry, rz, w, h, d), hex); }
  mesh(mat, inkM){ const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3)); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, mat); m.castShadow = mat !== VGLOW; m.receiveShadow = mat !== VGLOW; if (inkM) ink(m, inkM); scene.add(m); return m; }
}
const SOLID = new Merge(), LIT = new Merge();
// gable roof prism, ridge along x, unit size: width 1 (x), depth 1 (z), height 1
const ROOF = (() => { const g = new THREE.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.5, 1, 0], f = [.5, 1, 0];
  const t = [a, b, f, a, f, e, c, d, e, c, e, f, a, e, d, b, c, f, a, d, c, a, c, b]; g.setAttribute("position", new THREE.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); return g; })();
// hip roof for the tower tiers: a square frustum
const roofTier = (rb, rt, h) => { const g = new THREE.CylinderGeometry(rt, rb, h, 4, 1); g.rotateY(Math.PI/4); return g; };

const WALLS = ["#efe3c8", "#e6cc98", "#ecc9ac", "#f3ede0", "#e2d4b8"], ROOFS = ["#2f6f73", "#a4492f", "#34426e", "#4b5058", "#6d3b4e"], WOOD = "#5a3b2a";
function house(x, z, side, w, d, floors, seed){
  srand(seed); const wall = pick(WALLS), roof = pick(ROOFS), ry = side > 0 ? -Math.PI/2 : Math.PI/2, h = floors === 2 ? 6.6 : 3.8;
  const L = (lx, ly, lz) => { const v = new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); return [x + v.x, ly, z + v.z]; };
  const B = (lx, ly, lz, bw, bh, bd, hex, rx = 0) => { const p = L(lx, ly, lz); SOLID.add(GEO.box, M(p[0], p[1], p[2], rx, ry, 0, bw, bh, bd), hex); };
  B(0, .3, 0, w + .5, .6, d + .5, "#8d8577");
  B(0, .6 + h/2, 0, w, h, d, wall);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx*(w/2 - .1), .6 + h/2, sz*(d/2 - .1), .38, h, .38, WOOD);
  if (floors === 2) B(0, .6 + 3.5, 0, w + .12, .32, d + .12, WOOD);
  B(0, .6 + h + .12, 0, w + .2, .3, d + .2, WOOD);
  { const p = L(0, .6 + h + .25, 0); SOLID.add(ROOF, M(p[0], p[1], p[2], 0, ry, 0, w + 1.8, 2.6, d + 1.9), roof); const r = L(0, .6 + h + 2.85, 0); SOLID.add(GEO.box, M(r[0], r[1], r[2], 0, ry, 0, w + 2.2, .32, .4), "#2a2220"); }
  const fz = d/2 + .06;
  B(-w*.18, .6 + 1.15, fz, 1.5, 2.3, .14, "#3b2a22");
  B(w*.24, .6 + 1.6, fz, 1.5, 1.05, .12, "#2a2f3c");
  if (floors === 2){ B(-w*.22, 4.7, fz, 1.3, 1.0, .12, "#2a2f3c"); B(w*.22, 4.7, fz, 1.3, 1.0, .12, "#2a2f3c"); B(0, 3.9, fz + .5, w*.9, .14, 1.1, roof); }
  B(-w*.18, .6 + 2.65, fz + .5, 2.4, .12, 1.0, roof, -.25);
  { const p = L(w*.02, 2.55, fz + .3); LIT.add(GEO.sphLo, M(p[0], p[1], p[2], 0, 0, 0, .32, .42, .32), rnd() < .5 ? "#ff6a3d" : "#ffb347"); }
  if (rnd() < .35){ const p = L(-w*.18, 2.35, fz + .2); SOLID.add(GEO.box, M(p[0], p[1], p[2], 0, ry, 0, 1.6, .8, .04), pick(["#2d3f7a", "#8c2f2a", "#2f5f4a"])); }
}

/* the village: houses on both sides of Main Street, gaps for the stall and the plaza */
const HOUSES = [];
{
  let s = 100;
  for (let z = 170; z > -58; z -= 14.5){
    for (const side of [-1, 1]){
      if (side > 0 && z < 110 && z > 88) continue;    // the ramen stall's lot
      const w = 9 + ((s*7) % 3), d = 8 + ((s*3) % 2.5), x = side*(10.2 + d/2 + ((s*5) % 1.2)), fl = (s % 3) ? 2 : 1;
      house(x, z, side, w, d, fl, s++); HOUSES.push({ x, z, w: d, d: w, h: (fl === 2 ? 6.6 : 3.8) + 3.6 });
    }
  }
  // a second row behind, smaller
  for (let z = 160; z > -40; z -= 19) for (const side of [-1, 1]){ const x = side*31 + ((s*3) % 4) - 2; house(x, z, side, 8, 7.5, s % 2 ? 2 : 1, s++); }
}
// street, plaza, wall, gate
{
  const g = new THREE.PlaneGeometry(11, 262); g.rotateX(-Math.PI/2); const st = new THREE.Mesh(g, toon("#c9a272")); st.position.set(0, .03, 60); st.receiveShadow = true; scene.add(st);
  const pg = new THREE.CircleGeometry(34, 48); pg.rotateX(-Math.PI/2); const pl = new THREE.Mesh(pg, toon("#bcae96")); pl.position.set(PLAZA.x, .04, PLAZA.z); pl.receiveShadow = true; scene.add(pl);
  for (let z = 186; z > -64; z -= 3.3) for (const sx of [-1, 1]) SOLID.box(sx*5.7, .08, z, .5, .16, 2.9, "#9c8f7c");
  // palisade wall along the south edge, opening at the gate
  for (const sx of [-1, 1]){ for (let x = 9.5; x < 48; x += 2.2) SOLID.add(GEO.cylLo, M(sx*x, 2.4, GATE_Z + .3, 0, 0, 0, .55, 4.8, .55), "#7a5a3c"); SOLID.box(sx*28.5, 3.6, GATE_Z + .3, 38, .4, .5, "#5a3b2a"); }
  for (const sx of [-1, 1]){ SOLID.add(GEO.cyl, M(sx*7.5, 7, GATE_Z, 0, 0, 0, 1.05, 14, 1.05), "#b23a2c"); SOLID.add(GEO.cyl, M(sx*7.5, .5, GATE_Z, 0, 0, 0, 1.5, 1, 1.5), "#6d6559"); }
  SOLID.box(0, 14.35, GATE_Z, 23, 1.3, 2.0, "#2b2324"); SOLID.box(0, 13.4, GATE_Z, 19, .6, 1.6, "#b23a2c"); SOLID.box(0, 11.55, GATE_Z, 17.4, .9, 1.2, "#b23a2c");
  for (const sx of [-1, 1]) SOLID.box(sx*11.7, 14.9, GATE_Z, 1.8, .6, 2.1, "#2b2324", 0, 0, sx*.22);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.6), new THREE.MeshBasicMaterial({ map: signTex("隠れ里", "#1d1a1e", "#e7b24a", 512, 196, 132) }));
  sign.material.toneMapped = false; sign.position.set(0, 12.5, GATE_Z + .63); scene.add(sign);
  const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = GATE_Z - .63; scene.add(sign2);
  SOLID.box(0, 12.5, GATE_Z, 4.6, 2.0, 1.2, "#1d1a1e");
  // lantern strings across the street
  for (let z = 158; z > -40; z -= 23){ const n = 9;
    for (let i = 0; i <= n; i++){ const u = i/n, x = lerp(-9.6, 9.6, u), y = 7 - Math.sin(u*Math.PI)*1.3; if (i > 0 && i < n) LIT.add(GEO.sphLo, M(x, y - .5, z, 0, 0, 0, .3, .38, .3), i % 2 ? "#ff5a36" : "#ffc04d");
      if (i < n){ const x2 = lerp(-9.6, 9.6, (i + 1)/n), y2 = 7 - Math.sin((i + 1)/n*Math.PI)*1.3, len = Math.hypot(x2 - x, y2 - y); SOLID.add(GEO.cylLo, M((x + x2)/2, (y + y2)/2, z, 0, 0, Math.atan2(y2 - y, x2 - x) - Math.PI/2, .035, len, .035), "#2a2220"); } } }
}
/* the Watch Tower */
{
  const { x, z } = TOWER; SOLID.box(x, 1.5, z, 30, 3, 30, "#a39a8a"); SOLID.box(x, 3.15, z + 16.5, 10, .3, 4, "#a39a8a");
  for (let i = 0; i < 4; i++) SOLID.box(x, .25 + i*.75, z + 15.4 + i*.0, 8, .5, 1.2 + (3 - i)*.9, "#958c7d");
  let y = 3; const sizes = [17, 14, 11.2, 8.6, 6.2];
  sizes.forEach((s, i) => { const h = 6.6 - i*.55;
    SOLID.box(x, y + h/2, z, s, h, s, i % 2 ? "#e9dfc9" : "#efe6d2");
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) SOLID.box(x + sx*(s/2 - .2), y + h/2, z + sz*(s/2 - .2), .5, h, .5, "#9c2f26");
    SOLID.box(x, y + h - .3, z, s + .3, .45, s + .3, WOOD);
    for (const f of [[0, 1], [0, -1], [1, 0], [-1, 0]]) SOLID.box(x + f[0]*(s/2 + .02), y + h*.55, z + f[1]*(s/2 + .02), f[0] ? .1 : s*.5, h*.35, f[1] ? .1 : s*.5, "#2a2f3c");
    y += h; SOLID.add(roofTier((s + 6)*.74, s*.42, 2.4), M(x, y + 1.2, z), "#285e66"); SOLID.add(roofTier((s + 6.6)*.74, (s + 6.6)*.7, .35), M(x, y + .1, z), "#1d4248"); y += 2.4; });
  SOLID.add(GEO.cyl, M(x, y + 3, z, 0, 0, 0, .35, 6, .35), "#d9a441"); for (let i = 0; i < 5; i++) SOLID.add(GEO.cylLo, M(x, y + 1 + i*.9, z, 0, 0, 0, 1.1 - i*.16, .18, 1.1 - i*.16), "#d9a441");
  LIT.add(GEO.sphLo, M(x, y + 6.4, z, 0, 0, 0, .55, .55, .55), "#ffd36b");
  TOWER.top = y + 6.8;
  const em = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c) => { c.fillStyle = "#f3ead6"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.strokeStyle = "#9c2f26"; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 110, 0, TAU); c.stroke(); c.fillStyle = "#9c2f26"; c.font = `700 150px ${JP}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("見", 128, 138); }) }));
  em.material.toneMapped = false; em.position.set(x, 3 + 6.6 + 2.4 + 3.6, z + 7.03); scene.add(em);
}
/* the cliff and waterfall behind the village */
{
  srand(77);
  for (let x = -230; x <= 250; x += 19){ const h = rr(58, 82), w = rr(22, 30), d = rr(18, 26), zz = -204 + rr(-5, 5);
    SOLID.add(GEO.box, M(x, h/2 - 2, zz, rr(-.05, .05), rr(-.3, .3), rr(-.06, .06), w, h, d), pick(["#8a7f72", "#7b7266", "#968a7a"]));
    SOLID.add(GEO.box, M(x + rr(-4, 4), h - 2, zz + rr(-3, 3), 0, rr(0, 1), 0, w*1.05, 5, d*1.02), pick(["#5f7f3a", "#56763a"])); }
  srand(78); for (let i = 0; i < 26; i++) SOLID.add(GEO.dode, M(rr(-220, 240), rr(4, 12), -190 + rr(-2, 3), rr(0, 3), rr(0, 3), 0, rr(5, 11), rr(5, 12), rr(4, 8)), pick(["#8a7f72", "#7b7266"]));
  const wt = canvasTex(64, 256, (c, w, h) => { c.fillStyle = "#cfefff"; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++){ c.fillStyle = `rgba(${90 + (i*37) % 60},${160 + (i*13) % 60},${210 + (i*7) % 40},.55)`; c.fillRect((i*29) % w, (i*53) % h, 2 + (i % 4), 30 + (i*11) % 70); } });
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 3);
  const wm = new THREE.MeshBasicMaterial({ map: wt, transparent: true, opacity: .92 }); wm.toneMapped = false;
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(11, 64), wm); wf.position.set(-36, 30, -190.5); scene.add(wf); scene.userData.waterTex = wt;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(10, 40).rotateX(-Math.PI/2), toon("#3f86a8", { emissive: "#0d2a3a" })); pool.position.set(-36, .06, -183); scene.add(pool);
  for (let i = 0; i < 6; i++){ const s = glowSprite("#ffffff", 9 + i*2, .22); s.position.set(-36 + (i - 2.5)*2.4, 2 + i*.6, -186); scene.add(s); }
}
