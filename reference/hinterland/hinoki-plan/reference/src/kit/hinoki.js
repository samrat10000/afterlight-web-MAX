/* HINOKI KIT — layout, height, builders and people for Hinoki Village (port to src/game/world/hinoki/*.ts).
   Depends on core helpers (kit.ts: C, mixC, add, rng, n3, glow, halo, tube, catenary) and soft.js, nature2.js, japan.js from plan v2.
   Spec: docs/plan/NINJA.md. Banner ids HV0…HV17 match its sections. */
/* ============================================================
   HINOKI VILLAGE — a ninja village in the leaves (Hinterland map demo)
   Original setting inspired by classic shinobi anime. Soft kit only (soft.js, nature2.js, japan.js).
   World: x east, z south, +y up. Village floor y=0, Founders' Cliff to the north.
   Port notes: every builder below has a banner id (HV1…) matching docs/plan/NINJA.md.
============================================================ */
const V = {};               // shared village state
const smooth01 = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3 - 2*t);
const ss = (a, b, x) => smooth01((x - a)/(b - a));
const lerp = (a, b, t) => a + (b - a)*t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function n2(x, z){ return n3(x, 0.37, z); }
function fbm(x, z){ return n2(x, z)*.6 + n2(x*2.1 + 5, z*2.1 - 3)*.28 + n2(x*4.3 - 9, z*4.3 + 2)*.12; }

/* ---------- world layout (HV0) ---------- */
const RIVER = z => 104 + 12*Math.sin(z*.016 + .4);
const SHRINE = { x: 152, z: -112, h: 17 };
const POND = { x: -146, z: 96, r: 13 };
const PATHS = [ // [x1,z1,x2,z2,halfWidth,kind]  kind 0 paved, 1 dirt
  [0, 172, 0, -84, 5, 0],            // Lantern Street (gate -> tower)
  [-112, 40, 98, 40, 4, 0],          // Market Cross
  [98, 40, 124, 40, 3, 1],           // to the bridge
  [124, 40, 128, -40, 2.6, 1],       // east road
  [128, -40, 140, -86, 2.4, 1],      // shrine approach
  [140, -86, 150, -106, 2.2, 0],     // shrine steps (paved)
  [-112, 40, -126, 56, 3, 1],        // to the training field
  [-80, -40, 62, -40, 3.2, 0],       // Academy Lane
  [-96, 100, 92, 100, 3.2, 1],       // south lane
  [-80, -40, -80, 100, 3, 1],        // west lane
  [0, -84, 0, -126, 6, 0],           // tower plaza to cliff foot
];
function segDist(px, pz, s){
  const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx*dx + dz*dz;
  const t = clamp(((px - s[0])*dx + (pz - s[1])*dz)/L2, 0, 1);
  return Math.hypot(px - s[0] - dx*t, pz - s[1] - dz*t);
}
function pathAt(x, z){ let best = 99, kind = -1; for (const s of PATHS){ const d = segDist(x, z, s) - s[4]; if (d < best){ best = d; kind = s[5]; } } return { d: best, kind }; }

/* height(): the single source of truth (port as world/hinoki/height.ts) */
function H(x, z){
  const r = Math.hypot(x, z);
  let h = fbm(x*.006, z*.006)*4 + fbm(x*.03, z*.03)*.6;
  h = lerp(h, 0, 1 - ss(118, 150, r));                       // flat village floor
  h += ss(190, 320, r)*(16 + fbm(x*.01 + 3, z*.01)*14);       // outer hills
  // Founders' Cliff: a 46 m sandstone wall across the north, fading out at the ends
  const ends = 1 - ss(150, 230, Math.abs(x + 20));
  h += ends*46*ss(-130, -146, z)*(1 + fbm(x*.02, 7)*.08) + ss(-150, -230, z)*6*ends;
  // Fox Shrine hill
  const ds = Math.hypot(x - SHRINE.x, z - SHRINE.z); h += SHRINE.h*Math.exp(-(ds*ds)/(34*34));
  // river channel (the water walks on top; ninja rule)
  const rd = Math.abs(x - RIVER(z)), rk = ss(-96, -70, z)*(1 - ss(230, 280, z));
  h -= rk*3.2*(1 - ss(6, 15, rd));
  // training-field pond
  const dp = Math.hypot(x - POND.x, z - POND.z); h -= 2.2*(1 - ss(POND.r - 6, POND.r + 2, dp));
  return h;
}
function waterAt(x, z){
  const rk = ss(-96, -70, z)*(1 - ss(230, 280, z));
  if (rk > .2 && Math.abs(x - RIVER(z)) < 13) return -1.1;
  if (Math.hypot(x - POND.x, z - POND.z) < POND.r) return -.7;
  return -99;
}

/* ---------- geometry cache + merge (bake) ---------- */
const _gcache = new Map();
function memo(key, make){ if (!_gcache.has(key)) _gcache.set(key, make()); return _gcache.get(key).clone(); }
const RB = (w, h, d, r = .08, seg = 3) => memo(`rb${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)},${r},${seg}`, () => rbox(w, h, d, r, seg));
const RC = (rt, rb_, h, r = .05, seg = 20) => memo(`rc${rt.toFixed(2)},${rb_.toFixed(2)},${h.toFixed(2)},${r},${seg}`, () => rcyl(rt, rb_, h, r, seg));
const P3 = (geo, pal, bias = 0, nz = .1, f = 1.2) => paintSmooth(geo, (v, n) => tone3(pal[0], pal[1], pal[2], n.y*.35 + .45 + bias, n3(v.x*f, v.y*f, v.z*f)*nz));
const pal = (a, b, c) => [C(a), C(b), C(c)];

function mergeList(items){ // items: [{geo, matrix}] -> one indexed geo with position/normal/color
  let nv = 0, ni = 0;
  for (const it of items){ const g = it.geo; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv*3), nor = new Float32Array(nv*3), col = new Float32Array(nv*3), idx = nv > 65000 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const it of items){
    const g = it.geo, p = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal, c = g.attributes.color; nm.getNormalMatrix(it.matrix);
    for (let i = 0; i < p.count; i++){
      v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(it.matrix); pos[(vo + i)*3] = v.x; pos[(vo + i)*3 + 1] = v.y; pos[(vo + i)*3 + 2] = v.z;
      v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(nm).normalize(); nor[(vo + i)*3] = v.x; nor[(vo + i)*3 + 1] = v.y; nor[(vo + i)*3 + 2] = v.z;
      if (c){ col[(vo + i)*3] = c.getX(i); col[(vo + i)*3 + 1] = c.getY(i); col[(vo + i)*3 + 2] = c.getZ(i); } else { col[(vo + i)*3] = col[(vo + i)*3 + 1] = col[(vo + i)*3 + 2] = 1; }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < p.count; i++) idx[io + i] = vo + i;
    vo += p.count; io += g.index ? g.index.count : p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
/* bake(): merge every static mesh under root into one mesh per material (draw calls ~ materials). */
function bake(root, parent){
  root.updateMatrixWorld(true);
  const groups = new Map();
  // group by material AND by 90 m cell, so the camera and the shadow pass can cull baked chunks
  root.traverse(o => { if (o.isMesh && !o.userData.keep){ const e = o.matrixWorld.elements, k = o.material.uuid + ":" + Math.floor(e[12]/120) + "," + Math.floor(e[14]/120); if (!groups.has(k)) groups.set(k, { mat: o.material, items: [], shadow: o.castShadow }); groups.get(k).items.push({ geo: o.geometry, matrix: o.matrixWorld.clone() }); } });
  for (const g of groups.values()){
    // split very large groups so each chunk stays culled + under 4M verts
    const chunks = []; let cur = [], cnt = 0;
    for (const it of g.items){ cur.push(it); cnt += it.geo.attributes.position.count; if (cnt > 400000){ chunks.push(cur); cur = []; cnt = 0; } }
    if (cur.length) chunks.push(cur);
    for (const ch of chunks){ const m = new THREE.Mesh(mergeList(ch), g.mat); m.castShadow = g.shadow !== false; m.receiveShadow = true; parent.add(m); }
  }
  const keep = []; root.traverse(o => { if ((o.isMesh && o.userData.keep) || o.isSprite || o.isLight) keep.push(o); });
  for (const o of keep){ o.updateMatrixWorld(true); const m = o.matrixWorld.clone(); o.parent.remove(o); m.decompose(o.position, o.quaternion, o.scale); parent.add(o); }
}
/* instance(): one InstancedMesh per part of a model, placed by a list of matrices (forests, lamps). */
function instance(model, mats, parent, shadow = true){
  model.updateMatrixWorld(true);
  const tmp = new THREE.Matrix4();
  // merge the model per material first so each instanced draw = one material
  const groups = new Map();
  model.traverse(o => { if (o.isMesh){ const k = o.material.uuid; if (!groups.has(k)) groups.set(k, { mat: o.material, items: [] }); groups.get(k).items.push({ geo: o.geometry, matrix: o.matrixWorld.clone() }); } });
  for (const g of groups.values()){
    const geo = mergeList(g.items), im = new THREE.InstancedMesh(geo, g.mat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; parent.add(im);
  }
}
const M4 = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

/* ---------- colliders (port as world/hinoki/colliders.ts; Rapier boxes + cylinders in game) ---------- */
const COL = [];   // {t:'b', x,z,hw,hd,top,bot} | {t:'c', x,z,r,top,bot}
const box2 = (x, z, w, d, top, bot = -50) => COL.push({ t: "b", x, z, hw: w/2, hd: d/2, top, bot });
const cyl2 = (x, z, r, top, bot = -50) => COL.push({ t: "c", x, z, r, top, bot });

/* ---------- canvas text (kanji signs, noren) ---------- */
function textTex(txt, o = {}){
  const w = o.w || 256, h = o.h || 256, c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.fillStyle = o.bg || "#EFE5CF"; x.fillRect(0, 0, w, h);
  if (o.border){ x.strokeStyle = o.border; x.lineWidth = w*.04; x.strokeRect(w*.05, h*.05, w*.9, h*.9); }
  x.fillStyle = o.fg || "#2A2522"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `${o.weight || 700} ${o.size || h*.62}px "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif`;
  if (o.vertical){ const ch = [...txt], step = h/(ch.length + .6); ch.forEach((k, i) => x.fillText(k, w/2, step*(i + .8))); }
  else x.fillText(txt, w/2, h*.54);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
function sign(parent, txt, w, h, p, ry = 0, o = {}){
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTex(txt, o), roughness: .8, side: o.double ? THREE.DoubleSide : THREE.FrontSide }));
  m.position.set(p[0], p[1], p[2]); m.rotation.y = ry; m.userData.keep = true; m.castShadow = false; parent.add(m); return m;
}

/* ---------- palettes ---------- */
const PAL = {
  plaster: pal("#B9A88C", "#E2D4B8", "#F4EBD8"),
  ochre: pal("#B98A55", "#D9AE73", "#EED2A0"),
  peach: pal("#C08B72", "#E0B096", "#F3D4C0"),
  sand: pal("#A8957A", "#CDBB9C", "#E6D9C0"),
  terra: pal("#8E3E2C", "#B5563A", "#D5805E"),
  teal: pal("#3D6662", "#5A8A80", "#88B0A2"),
  roofG: pal("#4E6A46", "#6E8C58", "#97B077"),
  wood: pal("#4F3626", "#7A5538", "#A47A55"),
  darkwood: pal("#2E241E", "#45362C", "#5D4A3C"),
  stone: pal("#6F6A60", "#9A9485", "#C4BDAD"),
  cliff: pal("#8A7358", "#B59B78", "#DCC6A2"),
  metal: pal("#5A6068", "#8A9098", "#C0C6CC"),
  cloth: pal("#2C3F5C", "#3E5A80", "#6683A8"),
};
/* ============================================================
   BUILDERS (port each banner to world/hinoki/*.ts)
============================================================ */
const WIN = {
  lit: new THREE.MeshStandardMaterial({ color: lin("#4A4440"), emissive: lin("#FFB45E"), emissiveIntensity: 1, roughness: .5 }),
  dark: new THREE.MeshStandardMaterial({ color: lin("#39414F"), roughness: .35, metalness: .1 }),
};
emissives.push({ m: WIN.lit, base: 1.1 });

/* weathered stucco: damp darker base, rain streaks under the roof line, soft patches of repair */
function weatherWall(geo, P, h, seed){
  return paintSmooth(geo, (v, n) => {
    const y = v.y + h/2, base = tone3(P[0], P[1], P[2], n.y*.3 + .52 + n3(v.x*.35 + seed, v.y*.35, v.z*.35)*.12, 0);
    const damp = 1 - smooth01(y/1.1), streak = smooth01((y - (h - 2.6))/2.4)*Math.max(0, n3(v.x*3.2 + v.z*3.2 + seed, 0, 0))*.9;
    const patch = n3(v.x*.6 + seed*3, v.y*.6, v.z*.6) > .45 ? .06 : 0;
    return base.clone().multiplyScalar(1 - damp*.22 - streak*.16 + patch);
  });
}
/* ============ HV1 TOWNHOUSE (stucco block, flat walkable roof, water tank, awning; the village's rooftop highway) ============ */
function buildTownhouse(seed, w, d, h, kind){
  const g = new THREE.Group(), rnd = rng(seed);
  const walls = [PAL.plaster, PAL.ochre, PAL.peach, PAL.sand][Math.floor(rnd()*4)];
  const trim = rnd() < .55 ? PAL.terra : rnd() < .5 ? PAL.teal : PAL.roofG;
  const round = kind === "drum";
  if (round){
    const r = Math.min(w, d)/2;
    add(g, weatherWall(RC(r, r, h, .25, 28), walls, h, seed), softMat(), [0, h/2, 0]);
    add(g, P3(RC(r + .35, r + .35, .7, .2, 28), trim, .1, .05), softMat(), [0, h + .2, 0]);          // roof rim
    add(g, P3(RC(r - .2, r - .2, .2, .08, 28), PAL.stone, .2, .1), softMat(), [0, h + .45, 0]);      // walkable roof
    const floors = Math.max(1, Math.floor(h/3.1));
    for (let f = 0; f < floors; f++) for (let i = 0; i < 8; i++){
      const a = i/8*Math.PI*2 + f*.39 + seed, y = 1.8 + f*3.1; if (y > h - 1) continue;
      const wm = add(g, new THREE.BoxGeometry(1, 1.1, .3), rnd() < .45 ? WIN.lit : WIN.dark, [Math.sin(a)*(r - .08), y, Math.cos(a)*(r - .08)], [0, a, 0]); wm.castShadow = false;
    }
    cyl2(0, 0, r + .35, h + .55);
  } else {
    add(g, weatherWall(RB(w, h, d, .22, 3), walls, h, seed), softMat(), [0, h/2, 0]);
    add(g, P3(RB(w + .12, .5, d + .12, .08, 2), PAL.stone, -.1, .2, 2), softMat(), [0, .25, 0]);          // stone plinth
    if (rnd() < .7){ const sx = (rnd() < .5 ? -1 : 1)*(w/2 + .06), sz = d/2 - .4; add(g, paintSmooth(RC(.07, .07, h, .02, 8), () => C("#5A5048")), softMat({ rough: .5 }), [sx, h/2, sz]); }   // drainpipe
    add(g, P3(RB(w + .6, .55, d + .6, .18, 3), trim, .1, .05), softMat(), [0, h + .15, 0]);         // roof band
    add(g, P3(RB(w - .4, .2, d - .4, .06, 2), PAL.stone, .25, .1), softMat(), [0, h + .4, 0]);      // roof deck
    // windows on all four faces, one row per floor
    const floors = Math.max(1, Math.floor(h/3.1));
    for (let f = 0; f < floors; f++){
      const y = 1.9 + f*3.1; if (y > h - .9) continue;
      for (const [fx, fz, len, ry] of [[0, d/2, w, 0], [0, -d/2, w, Math.PI], [w/2, 0, d, Math.PI/2], [-w/2, 0, d, -Math.PI/2]]){
        const n = Math.max(1, Math.floor(len/3.2));
        for (let i = 0; i < n; i++){
          const t = (i + .5)/n*len - len/2, px = fx ? fx : t, pz = fz ? fz : t;
          if (f === 0 && i === Math.floor(n/2) && fz > 0) continue; // door goes here
          const wm = add(g, new THREE.BoxGeometry(1.05, 1.25, .3), rnd() < .4 ? WIN.lit : WIN.dark, [px, y, pz], [0, ry, 0]); wm.castShadow = false;
          const ox = fx ? Math.sign(fx) : 0, oz = fz ? Math.sign(fz) : 0;
          // frame: four soft timber bars + a cross bar (shōji-like), sill below
          const fr = new THREE.Group(); fr.position.set(px + ox*.16, y, pz + oz*.16); fr.rotation.y = ry; g.add(fr);
          for (const [bx, by, bw2, bh] of [[0, .66, 1.25, .1], [-.58, 0, .1, 1.35], [.58, 0, .1, 1.35], [0, .05, 1.1, .05], [0, 0, .05, 1.25]]) add(fr, paintSmooth(new THREE.BoxGeometry(bw2, bh, .08), () => PAL.darkwood[1]), softMat(), [bx, by, 0]).castShadow = false;
          add(fr, P3(RB(1.4, .12, .4, .04, 1), trim), softMat(), [0, -.72, .1]);
          const deco = fz > 0 || rnd() < .25 ? rnd() : 1;   // ornaments mostly on the street side
          if (deco < .28){ // shutters swung open
            for (const s of [-1, 1]) add(fr, paintSmooth(new THREE.BoxGeometry(.55, 1.3, .06), (v) => trim[1].clone().multiplyScalar(Math.abs(Math.sin(v.y*14)) < .2 ? .8 : 1)), softMat(), [s*.95, 0, .12], [0, s*.35, 0]);
          } else if (deco < .55){ // flower box
            add(fr, P3(RB(1.2, .22, .26, .04, 2), PAL.wood), softMat(), [0, -.56, .22]);
            const fb = lowCrown({ rx: .6, ry: .2, rz: .16, puffs: 5, puffR: .15, seed: (seed*31 + i + f*7) % 40 });
            const fc = [C("#E8A0B4"), C("#F2D27A"), C("#C9483A"), C("#B8A0E0"), C("#F4F0E6")][Math.floor(rnd()*5)];
            paintSmooth(fb, (v, n) => n3(v.x*16, v.y*16, v.z*16) > .25 ? fc : tone3(C("#2F4A30"), C("#557A45"), C("#8CA866"), n.y*.5 + .45, 0));
            add(fr, fb, sway(.03), [0, -.36, .24]);
          } else if (deco < .65){ // bamboo blind half down
            add(fr, paintSmooth(RB(1.1, .7, .03, .01, 1), (v) => mixC(C("#B89A5E"), C("#D4BA80"), Math.abs(Math.sin(v.y*60))*.5)), softMat(), [0, .3, .1]);
          }
        }
      }
    }
    // door + striped awning on the front (+z)
    add(g, P3(RB(1.5, 2.3, .3, .06, 2), PAL.darkwood), softMat(), [0, 1.15, d/2 + .02]);
    const aw = RB(Math.min(w*.8, 5.2), .1, 1.5, .04, 2), ap = aw.attributes.position;
    for (let i = 0; i < ap.count; i++) ap.setY(i, ap.getY(i) - ap.getZ(i)*.35);
    aw.computeVertexNormals();
    const stripeA = trim[1], stripeB = C("#F1E8D6");
    paintSmooth(aw, (v) => (Math.floor((v.x + 9)/.55) % 2 ? stripeA : stripeB));
    add(g, aw, softMat(), [0, 3.0, d/2 + .75]);
    box2(0, 0, w + .6, d + .6, h + .5);
  }
  // rooftop life: water tank, laundry, little stair hut, potted plants
  if (rnd() < .7){
    const tx = (rnd() - .5)*w*.4, tz = (rnd() - .5)*d*.4;
    for (let i = 0; i < 4; i++){ const a = i/4*Math.PI*2 + .78; add(g, P3(RC(.07, .07, 1.2, .02, 8), PAL.metal), softMat(), [tx + Math.cos(a)*.8, h + 1.1, tz + Math.sin(a)*.8]); }
    add(g, P3(RC(1.1, 1.1, 1.8, .2, 20), rnd() < .5 ? PAL.metal : PAL.wood, 0, .1, 2), softMat({ rough: .6 }), [tx, h + 2.6, tz]);
    add(g, P3(RC(.2, 1.2, .5, .08, 20), PAL.metal, .2), softMat({ rough: .6 }), [tx, h + 3.7, tz]);
    cyl2(tx, tz, 1.15, h + 3.9);
  }
  if (!round && rnd() < .45){
    const hx = -w/2 + 1.6, hz = -d/2 + 1.6;
    add(g, P3(RB(2.4, 2.1, 2.2, .12, 2), walls), softMat(), [hx, h + 1.4, hz]);
    add(g, P3(RB(2.8, .3, 2.6, .1, 2), trim), softMat(), [hx, h + 2.5, hz]);
    box2(hx, hz, 2.8, 2.6, h + 2.65);
  }
  if (rnd() < .5){ // laundry line
    const a = new THREE.Vector3(-w/2 + .6, h + 1.6, d/2 - .8), b = new THREE.Vector3(w/2 - .6, h + 1.6, d/2 - .8);
    add(g, paintSmooth(tube(catenary(a, b, .3), .015, 16, 4), () => C("#3A3632")), softMat());
    for (let i = 1; i < 5; i++){ const p = catenary(a, b, .3).getPoint(i/5); const cl = RB(.55, .7, .03, .01, 1); paintSmooth(cl, () => C(["#E8E1D2", "#C7563F", "#5D7FA3", "#E6C36A"][i % 4])); add(g, cl, sway(.06), [p.x, p.y - .38, p.z]); }
  }
  for (let i = 0; i < 2; i++) if (rnd() < .6){ // potted plants on the roof edge
    const px = (rnd() - .5)*(w - 1.2), pz = d/2 - .8;
    add(g, P3(RC(.3, .22, .45, .06, 12), PAL.terra), softMat(), [px, h + .75, pz]);
    const b = cloudCrown({ rx: .45, ry: .4, rz: .45, puffs: 4, puffR: .26, seed: seed + i }); paintSmooth(b, (v, n) => tone3(C("#3D5A33"), C("#5E8048"), C("#94B06B"), n.y*.5 + .4, 0)); add(g, b, sway(.04), [px, h + 1.25, pz]);
  }
  return g;
}

/* ============ HV2 WARDEN'S TOWER (round red drum hall, kanji crest, balcony roof where the Warden stands) ============ */
function buildTower(){
  const g = new THREE.Group(), red = pal("#8E3A28", "#B44E34", "#D2785A"), R = 14, H1 = 16;
  add(g, P3(RC(R + 1.5, R + 2, 1.2, .3, 48), PAL.stone, 0, .15, .5), softMat(), [0, .5, 0]);
  add(g, P3(RC(R, R, H1, .4, 48), red, 0, .06, .3), softMat(), [0, H1/2 + 1, 0]);
  for (const y of [5.5, 10.5]) add(g, P3(RC(R + .25, R + .25, .5, .15, 48), PAL.plaster, .2), softMat(), [0, y, 0]);   // cream bands
  for (let f = 0; f < 3; f++) for (let i = 0; i < 18; i++){ const a = i/18*Math.PI*2, y = 3.2 + f*5; const wm = add(g, new THREE.BoxGeometry(1.4, 2, .4), (i + f) % 3 ? WIN.lit : WIN.dark, [Math.sin(a)*(R - .1), y, Math.cos(a)*(R - .1)], [0, a, 0]); wm.castShadow = false; }
  add(g, P3(RC(R + 1.2, R + 1.2, .9, .3, 48), red, .15), softMat(), [0, H1 + 1.4, 0]);                // roof rim
  add(g, P3(RC(R + .2, R + .2, .25, .1, 48), PAL.stone, .25), softMat(), [0, H1 + 1.75, 0]);
  // upper drum + balcony
  add(g, P3(RC(7, 7, 4, .3, 40), red, .05), softMat(), [0, H1 + 3.8, 0]);
  add(g, P3(RC(7.6, 7.6, .5, .2, 40), PAL.plaster, .2), softMat(), [0, H1 + 6, 0]);
  for (let i = 0; i < 40; i++){ const a = i/40*Math.PI*2; add(g, P3(RC(.06, .06, 1, .02, 6), PAL.darkwood), softMat(), [Math.sin(a)*(R + .9), H1 + 2.4, Math.cos(a)*(R + .9)]); }
  add(g, paintSmooth(new THREE.TorusGeometry(R + .9, .07, 6, 96), () => C("#3A2E26")), softMat(), [0, H1 + 2.9, 0], [Math.PI/2, 0, 0]);
  // front door + steps + big crest
  add(g, P3(RB(5, 5, 1, .15, 3), PAL.darkwood), softMat(), [0, 3.5, R + .2]);
  for (let i = 0; i < 4; i++) add(g, P3(RB(9 - i*.6, .35, 1.2, .08, 2), PAL.stone, .2), softMat(), [0, .17 + i*.35, R + 3.8 - i*1.1]);
  const crestBack = RC(3.4, 3.4, .5, .2, 40); crestBack.rotateX(Math.PI/2); add(g, P3(crestBack, PAL.plaster, .3), softMat(), [0, H1 - 3.2, R + .3]);
  sign(g, "檜", 5.6, 5.6, [0, H1 - 3.2, R + .62], 0, { bg: "#F1E6CE", fg: "#9B3A26", size: 190 });
  box2(0, 0, 2, 2, 0); cyl2(0, 0, R + 1.2, H1 + 1.85); cyl2(0, 0, 7.6, H1 + 6.3);
  return g;
}

/* ============ HV3 FOUNDER FACE (carved sandstone head, 12 m; five styles) ============ */
function buildFace(style, seed){
  const g = new THREE.Group(), st = PAL.cliff, mat = softMat();
  const paint = (geo, b = 0) => paintSmooth(geo, (v, n) => {
    const streak = n3(v.x*.6 + seed, v.y*3.2, v.z*.6)*.12 + n3(v.x*3, v.y*3, v.z*3)*.05;
    const base = tone3(st[0], st[1], st[2], n.y*.35 + .5 + b + n.z*.08, streak);
    const moss = n.y > .6 ? smooth01((n.y - .6)*2.5 + n3(v.x, v.y, v.z)*.5) : 0;
    return mixC(base, C("#6E7F4A"), moss*.55);
  });
  const part = (geo, p, s, r, b) => { if (s) geo.scale(s[0], s[1], s[2]); add(g, paint(geo, b), mat, p, r); };
  part(blob(1, 4, .03, 1.2, seed), [0, 0, 0], [5, 6.2, 3.6]);                            // head
  part(blob(1, 3, .04, 1.4, seed + 1), [0, -3.6, .6], [3.4, 2.4, 2.8]);                  // jaw + chin
  part(RB(7.4, 1.1, 2.4, .5, 3), [0, 1.4, 2.6], null, [-.15, 0, 0], .05);               // brow ridge
  part(blob(1, 3, .02, 1, seed + 2), [0, -.4, 3.5], [.9, 1.9, 1.15], [.15, 0, 0]);       // nose
  for (const s of [-1, 1]){
    part(blob(1, 3, .02, 1, seed + 3), [s*1.75, .55, 2.9], [1.05, .55, .5], null, -.35);  // eye socket (shaded)
    part(blob(1, 3, .02, 1, seed + 4), [s*1.75, .6, 3.05], [.7, .32, .35], null, -.15);   // eyelid
    part(blob(1, 3, .03, 1, seed + 5), [s*2.4, -1.4, 2.5], [1.3, 1.1, 1]);                 // cheek
    part(blob(1, 2, .04, 1, seed + 6), [s*4.7, 0, -.4], [.6, 1.4, .9]);                    // ear
  }
  part(RB(2.2, .35, .8, .15, 2), [0, -2.5, 3], null, null, -.3);                         // mouth line
  const hair = (geo, p, r, s) => part(geo, p, s, r, .1);
  if (style === 0){ // spiky crown
    for (let i = 0; i < 11; i++){ const a = -1.3 + i/10*2.6; hair(RC(.05, 1.5, 4.2, .2, 10), [Math.sin(a)*3.6, 4.4 + Math.cos(a)*1.2, -1 + Math.cos(a*2)*.6], [-.5 + Math.cos(a)*.2, 0, -a*.9]); }
    hair(blob(1, 3, .1), [0, 3.6, -.6], [5.2, 2.4, 3.6]);
  } else if (style === 1){ // wide travel hat
    hair(RC(.3, 7.2, 2.6, .3, 32), [0, 5.6, 0]); hair(RC(7.6, 7.6, .4, .18, 32), [0, 4.4, 0]);
  } else if (style === 2){ // long hair + headband
    hair(blob(1, 3, .08), [0, 2.6, -1.2], [5.6, 4.2, 3.8]);
    for (const s of [-1, 1]) hair(blob(1, 3, .1), [s*4.6, -2.4, -1.4], [1.6, 4.6, 2]);
    hair(RB(10.4, 1.1, 7.6, .5, 3), [0, 3.3, .2]);
  } else if (style === 3){ // topknot elder with beard
    hair(blob(1, 3, .06), [0, 3.4, -.6], [5.3, 3, 3.8]); hair(blob(1, 3, .1), [0, 6.6, -.9], [1.6, 1.6, 1.6]);
    hair(blob(1, 3, .1), [0, -5.2, 1.8], [2.6, 2.6, 1.6]);
  } else { // swept fringe + scarf collar
    hair(blob(1, 3, .1), [0, 3.4, -.8], [5.4, 3.2, 4]);
    for (let i = 0; i < 6; i++) hair(RC(.05, 1.2, 3.6, .2, 10), [-3 + i*1.1, 3.2, 2.2], [1.35, 0, .5]);
  }
  return g;
}

/* ============ HV4 GREAT GATE (two 14 m posts, curved roof beam, open doors, crest plaque) ============ */
function buildGate(){
  const g = new THREE.Group(), red = pal("#7E3424", "#A2472F", "#C66A4D"), W = 14;
  for (const s of [-1, 1]){
    add(g, P3(RB(2.6, 14, 2.6, .25, 3), red, 0, .05, .3), softMat(), [s*W/2, 7, 0]);
    add(g, P3(RB(3.4, 1, 3.4, .2, 3), PAL.stone, .1), softMat(), [s*W/2, .5, 0]);
    box2(s*W/2, 0, 2.8, 2.8, 14.5);
    // open door leaf, swung inward
    const door = new THREE.Group(); door.position.set(s*(W/2 - 1.2), 0, -1.2); door.rotation.y = s*1.35; g.add(door);
    add(door, P3(RB(5.6, 11, .5, .12, 3), PAL.wood, 0, .08, .5), softMat(), [-s*2.8, 5.6, 0]);
    for (const y of [2.5, 6, 9.5]) add(door, P3(RB(5.8, .35, .7, .08, 2), PAL.darkwood), softMat(), [-s*2.8, y, 0]);
  }
  add(g, P3(RB(W + 6, 1.4, 3.4, .3, 3), red, .1), softMat(), [0, 13.6, 0]);
  const roof = RB(W + 9, .7, 5.2, .3, 5), p = roof.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i)/((W + 9)/2); p.setY(i, p.getY(i) + Math.pow(Math.abs(x), 4)*1.1 - Math.abs(p.getZ(i))*.25); }
  roof.computeVertexNormals(); add(g, paintSmooth(roof, (v) => mixC(C("#2E3A44"), C("#4C5A68"), Math.sin(v.x*6)*.25 + .5)), softMat(), [0, 15, 0]);
  add(g, P3(RB(5, 2, .4, .1, 2), PAL.darkwood), softMat(), [0, 11.6, 1.5]);
  sign(g, "檜 里", 4.4, 1.6, [0, 11.6, 1.72], 0, { bg: "#2E241E", fg: "#F1DDB0", w: 512, h: 186, size: 130 });
  sign(g, "檜 里", 4.4, 1.6, [0, 11.6, 1.28], Math.PI, { bg: "#2E241E", fg: "#F1DDB0", w: 512, h: 186, size: 130 });
  return g;
}

/* ============ HV5 TSUKIMI RAMEN (ramen stand: counter, 5 stools, noren with kana, steam, red lanterns) ============ */
function buildRamen(){
  const g = new THREE.Group();
  add(g, P3(RB(9, 4.2, 3.6, .2, 3), PAL.plaster, 0, .08), softMat(), [0, 2.1, -2]);                   // kitchen
  add(g, P3(RB(8, 1.1, 1.2, .1, 3), PAL.wood, .05), softMat(), [0, .55, 1.3]);                         // counter
  add(g, P3(RB(8.4, .14, 1.6, .05, 3), PAL.wood, .3), softMat(), [0, 1.15, 1.4]);                      // counter top
  for (let i = 0; i < 5; i++){
    const x = -3.2 + i*1.6;
    add(g, P3(RC(.32, .32, .12, .05, 16), PAL.terra, .2), softMat(), [x, .78, 2.6]);
    add(g, P3(RC(.06, .1, .74, .02, 8), PAL.darkwood), softMat(), [x, .37, 2.6]);
    add(g, paintSmooth(RC(.2, .13, .14, .04, 16), (v) => v.y > .05 ? C("#B34736") : C("#F2EADA")), softMat(), [x, 1.3, 1.25]);   // bowl
  }
  const roof = RB(10, .3, 5.6, .1, 4), p = roof.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getZ(i)*.32);
  roof.computeVertexNormals(); add(g, P3(roof, PAL.terra, .1), softMat(), [0, 4.3, .4]);
  box2(0, -2, 9, 3.8, 4.3); box2(0, 1.3, 8.4, 1.4, 1.22); box2(0, .3, 10, 5.8, 4.7, 3.9);
  ["ら", "ー", "め", "ん"].forEach((k, i) => {
    const t = textTex(k, { w: 128, h: 192, bg: "#F3ECDD", fg: "#9C2E22", size: 96 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.35, 1, 6), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .9 }));
    m.position.set(-2.7 + i*1.8, 3.15, 2.65); m.userData.keep = true; m.userData.noren = i; g.add(m); V.noren = V.noren || []; V.noren.push(m);
  });
  sign(g, "月見", 3, 1.1, [0, 3.95, 2.75], 0, { bg: "#2E241E", fg: "#F2D9A6", w: 384, h: 140, size: 100 });
  for (const s of [-1, 1]){ // big red chochin
    const lan = blob(.5, 3, 0); lan.scale(1, 1.35, 1); add(g, lan, glow("#E2553A", 1.2), [s*4.6, 3.3, 2.5]).userData.keep = false;
    halo(g, [s*4.6, 3.3, 2.5], "#FF9A6A", 3.2);
  }
  add(g, paintSmooth(RC(.5, .45, .6, .08, 16), () => C("#4E4A46")), softMat({ rough: .4 }), [-1.5, 1.6, -.2]);   // stock pot
  add(g, paintSmooth(RC(.5, .45, .6, .08, 16), () => C("#4E4A46")), softMat({ rough: .4 }), [1.2, 1.6, -.2]);
  return g;
}

/* ============ HV6 TRAINING FIELD (three posts, straw dummies, targets with kunai, memorial stone) ============ */
function buildTraining(){
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++){
    const x = -6 + i*6;
    add(g, P3(RC(.38, .42, 2.6, .1, 16), PAL.wood, 0, .15, 3), softMat(), [x, 1.3, 0]);
    add(g, paintSmooth(new THREE.TorusGeometry(.42, .05, 6, 24), () => C("#C9B48A")), softMat(), [x, 1.7, 0], [Math.PI/2, 0, 0]);
    add(g, paintSmooth(new THREE.TorusGeometry(.42, .05, 6, 24), () => C("#C9B48A")), softMat(), [x, 1.1, 0], [Math.PI/2, 0, 0]);
    cyl2(x, 0, .45, 2.6);
  }
  for (let i = 0; i < 3; i++){ // straw dummies
    const x = -10 + i*10, z = 8;
    add(g, P3(RC(.06, .06, 1.2, .02, 8), PAL.wood), softMat(), [x, .6, z]);
    const body = pill(.32, .7); add(g, paintSmooth(body, (v) => mixC(C("#B89A5A"), C("#E0C88C"), n3(v.x*9, v.y*20, v.z*9)*.5 + .5)), softMat(), [x, 1.5, z]);
    add(g, paintSmooth(blob(.26, 2, .05), () => C("#D8C088")), softMat(), [x, 2.3, z]);
    add(g, paintSmooth(pill(.08, .9), () => C("#C9AE70")), softMat(), [x, 1.7, z], [0, 0, Math.PI/2]);
  }
  for (let i = 0; i < 2; i++){ // targets with kunai
    const x = 8 + i*3.5, z = -6;
    const t = RC(.8, .8, .2, .06, 32); t.rotateX(Math.PI/2);
    add(g, paintSmooth(t, (v) => { const r = Math.hypot(v.x, v.y); return r < .18 ? C("#B8402E") : r < .38 ? C("#EFE5D0") : r < .58 ? C("#B8402E") : C("#EFE5D0"); }), softMat(), [x, 1.4, z]);
    add(g, P3(RC(.06, .06, 1.2, .02, 8), PAL.wood), softMat(), [x, .5, z - .1]);
    for (let k = 0; k < 3; k++){ const kp = new THREE.Group(); kp.position.set(x + (k - 1)*.25, 1.4 + (k % 2)*.2, z + .25); kp.rotation.x = -.2; g.add(kp); add(kp, paintSmooth(RC(.02, .06, .3, .01, 6), () => C("#4D545C")), softMat({ rough: .3, extra: { metalness: .5 } }), [0, 0, .12], [Math.PI/2, 0, 0]); add(kp, paintSmooth(RC(.015, .015, .18, .005, 6), () => C("#2C2622")), softMat(), [0, 0, .33], [Math.PI/2, 0, 0]); }
  }
  // memorial stone: dark polished, names as soft carved lines
  const ms = blob(1, 3, .08, 1.1, 9); ms.scale(1.1, 1.8, .55);
  paintSmooth(ms, (v, n) => mixC(tone3(C("#2E3236"), C("#4A5056"), C("#7A8088"), n.y*.3 + .5, 0), C("#262A2E"), (Math.abs(v.z) > .4 && Math.sin(v.y*14) > .7 && Math.abs(v.x) < .6) ? .8 : 0));
  add(g, ms, softMat({ rough: .3 }), [-14, 1.4, -8], [0, .5, 0]); cyl2(-14, -8, 1, 3);
  for (let i = 0; i < 5; i++){ const f = blob(.12, 2, .1); paintSmooth(f, () => C(["#F2EEE4", "#E9B9C4", "#F3D88A"][i % 3])); add(g, f, softMat(), [-14 + (i - 2)*.3, .15, -7]); }
  return g;
}

/* ============ HV7 ACADEMY (long two-storey school, tiled roof, the swing tree) ============ */
function buildAcademy(){
  const g = new THREE.Group(), W = 26, D = 10;
  add(g, P3(RB(W, 7, D, .25, 3), PAL.plaster, 0, .08, .3), softMat(), [0, 3.5, 0]);
  for (const y of [.4, 3.6]) add(g, P3(RB(W + .2, .4, D + .2, .1, 2), PAL.darkwood), softMat(), [0, y, 0]);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++){ const x = -W/2 + 2 + i*3.15; for (const s of [-1, 1]){ const wm = add(g, new THREE.BoxGeometry(1.8, 1.6, .3), (i + f) % 2 ? WIN.lit : WIN.dark, [x, 2 + f*3.3, s*D/2]); wm.castShadow = false; } }
  const roof = RB(W + 3, .6, D + 4, .25, 5), p = roof.attributes.position;
  for (let i = 0; i < p.count; i++){ const z = p.getZ(i), x = p.getX(i)/((W + 3)/2); p.setY(i, p.getY(i) + (1 - Math.abs(z)/((D + 4)/2))*3.2 + Math.pow(Math.abs(x), 6)*.6); }
  roof.computeVertexNormals(); add(g, paintSmooth(roof, (v) => mixC(C("#3E5560"), C("#5D7682"), Math.sin(v.z*7)*.25 + .5)), softMat(), [0, 7.4, 0]);
  add(g, P3(RB(3, 3, .4, .1, 2), PAL.darkwood), softMat(), [0, 1.5, D/2 + .1]);
  add(g, P3(RB(2.4, 2.4, .3, .1, 2), PAL.plaster, .2), softMat(), [0, 5.5, D/2 + .25]);
  sign(g, "学", 2, 2, [0, 5.5, D/2 + .42], 0, { bg: "#F2E9D6", fg: "#9B3A26", size: 170 });
  box2(0, 0, W + 1, D + 1, 9.5);
  return g;
}
function buildSwingTree(){
  const g = new THREE.Group();
  const pts = [new THREE.Vector3(0, -.3, 0), new THREE.Vector3(.4, 3, .2), new THREE.Vector3(-.2, 6, 0), new THREE.Vector3(.3, 8, 0)]; pts.rad = .7;
  add(g, trunkGeo(pts, 12, 4), softMat());
  const limb = [new THREE.Vector3(0, 4.6, 0), new THREE.Vector3(2, 5.2, 0), new THREE.Vector3(4.2, 5.4, 0)]; limb.rad = .26; add(g, trunkGeo(limb, 8, 5), softMat());
  const crown = cloudCrown({ rx: 6, ry: 3.6, rz: 5.5, puffs: 22, puffR: 1.8, seed: 21, bend: .85 });
  paintSmooth(crown, (v, n) => tone3(C("#2F4A30"), C("#557A45"), C("#9CB86A"), n.y*.5 + .42, n3(v.x*.6, v.y*.6, v.z*.6)*.12));
  add(g, crown, sway(.06), [.8, 8.6, 0]);
  const sw = new THREE.Group(); sw.position.set(3.4, 5.3, 0); g.add(sw); V.swing = sw;
  for (const z of [-.4, .4]) add(sw, paintSmooth(RC(.025, .025, 4.2, .01, 6), () => C("#C8B48A")), softMat(), [0, -2.1, z]);
  add(sw, P3(RB(.5, .1, 1.1, .04, 2), PAL.wood, .2), softMat(), [0, -4.2, 0]);
  sw.traverse(o => { if (o.isMesh) o.userData.keep = true; });
  cyl2(0, 0, .9, 8);
  return g;
}

/* ============ HV8 ARCH BRIDGE (red rails, walkable deck) ============ */
function buildBridge(len = 30, wdt = 4.4, rise = 2.4){
  const g = new THREE.Group(), segs = 24, red = pal("#7E3424", "#A2472F", "#C66A4D");
  const yAt = t => .4 + Math.sin(t*Math.PI)*rise;
  for (let i = 0; i < segs; i++){
    const t0 = i/segs, t1 = (i + 1)/segs, x0 = -len/2 + t0*len, x1 = -len/2 + t1*len, y0 = yAt(t0), y1 = yAt(t1);
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    add(g, P3(RB(L + .05, .35, wdt, .06, 2), PAL.wood, .1, .1, 3), softMat(), [(x0 + x1)/2, (y0 + y1)/2, 0], [0, 0, a]);
    for (const s of [-1, 1]) add(g, P3(RB(L + .05, .14, .16, .05, 2), red, .1), softMat(), [(x0 + x1)/2, (y0 + y1)/2 + 1.1, s*(wdt/2 - .1)], [0, 0, a]);
    if (i % 4 === 0) for (const s of [-1, 1]) add(g, P3(RC(.1, .12, 1.3, .03, 10), red), softMat(), [x0, y0 + .6, s*(wdt/2 - .1)]);
  }
  for (const x of [-len/4, len/4]) for (const s of [-1, 1]) add(g, P3(RC(.3, .36, 4, .06, 12), PAL.stone), softMat(), [x, -1.6, s*(wdt/2 - .4)]);
  g.userData.yAt = yAt;
  return g;
}

/* lowCrown: cloudCrown with detail-1 puffs (¼ the triangles) for instanced forests */
function lowCrown({ rx = 2, ry = 1.6, rz = 2, puffs = 9, puffR = .9, seed = 1, bend = .75, flatBottom = .35 } = {}){
  const rnd = rng(seed), list = [];
  for (let i = 0; i < puffs; i++){
    const t = (i + .5)/puffs, phi = Math.acos(1 - t*1.6), th = i*2.39996 + rnd()*.6;
    const g = blob(puffR*(.75 + rnd()*.5), 1, .1, 1.4, seed*13 + i);
    g.translate(Math.sin(phi)*Math.cos(th)*rx*.62, Math.cos(phi)*ry*.55 - ry*.05, Math.sin(phi)*Math.sin(th)*rz*.62); list.push(g);
  }
  const geo = mergeGeos(list), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++){ const y = p.getY(i); if (y < -ry*flatBottom) p.setY(i, -ry*flatBottom + (y + ry*flatBottom)*.45); }
  geo.computeVertexNormals();
  return bendNormals(geo, new THREE.Vector3(0, -ry*.25, 0), bend);
}
/* ============ HV9 GIANT CEDAR (forest of the village: 26–40 m trees, low-poly for instancing) ============ */
function buildGiantTree(seed, H = 30){
  const g = new THREE.Group(), rnd = rng(seed);
  const pts = [new THREE.Vector3(0, -1, 0), new THREE.Vector3((rnd() - .5)*.8, H*.35, 0), new THREE.Vector3((rnd() - .5)*1.6, H*.7, (rnd() - .5)), new THREE.Vector3(0, H*.95, 0)]; pts.rad = 1.4;
  add(g, trunkGeo(pts, 10, seed, .1), softMat());
  // flared roots
  for (let i = 0; i < 5; i++){ const a = i/5*Math.PI*2 + rnd(); const rt = [new THREE.Vector3(0, 2.5, 0), new THREE.Vector3(Math.cos(a)*1.4, .8, Math.sin(a)*1.4), new THREE.Vector3(Math.cos(a)*2.6, -.3, Math.sin(a)*2.6)]; rt.rad = .55; add(g, trunkGeo(rt, 6, seed + i, 0), softMat()); }
  const tiers = 4;
  for (let i = 0; i < tiers; i++){
    const t = .45 + i/(tiers - 1)*.48, w = (1 - t)*9 + 3.4;
    const c = lowCrown({ rx: w, ry: w*.42, rz: w, puffs: 9, puffR: w*.36, seed: seed*17 + i, bend: .85, flatBottom: .2 });
    paintSmooth(c, (v, n) => tone3(C("#1F3A2C"), C("#3A5E40"), C("#7E9A5A"), n.y*.5 + .4 + i*.03, n3(v.x*.4, v.y*.4, v.z*.4 + seed)*.12));
    add(g, c, sway(.04), [(rnd() - .5)*1.2, H*t, (rnd() - .5)*1.2]);
  }
  return g;
}
function buildBroadleaf(seed, H = 7, low = false){
  const g = new THREE.Group(), rnd = rng(seed);
  const pts = [new THREE.Vector3(0, -.3, 0), new THREE.Vector3((rnd() - .5)*.6, H*.4, 0), new THREE.Vector3((rnd() - .5)*.8, H*.7, 0)]; pts.rad = .32;
  add(g, trunkGeo(pts, 8, seed), softMat());
  const c = (low ? lowCrown : cloudCrown)({ rx: H*.5, ry: H*.36, rz: H*.48, puffs: 12, puffR: H*.16, seed: seed*5, bend: .85 });
  const hue = rnd();
  const P = hue < .2 ? [C("#9C5A2E"), C("#C98445"), C("#EBB86A")] : [C("#2F4A30"), C("#557A45"), C("#9CB86A")];
  paintSmooth(c, (v, n) => tone3(P[0], P[1], P[2], n.y*.5 + .42, n3(v.x, v.y, v.z + seed)*.14));
  add(g, c, sway(.05), [0, H*.78, 0]);
  return g;
}
/* ============ HV10 VILLAGER (soft person, 1.5–1.8 m; jointed limbs for walk / ninja-run / idle) ============ */
function buildPerson(o){
  const g = new THREE.Group(), s = o.h || 1, mat = softMat();
  const skin = pal(o.skin || "#C99A78", o.skin2 || "#E3B896", "#F2D2B4");
  const top = o.top, bot = o.bot || PAL.darkwood;
  const root = new THREE.Group(); root.scale.setScalar(s); g.add(root);
  const body = new THREE.Group(); body.position.y = .82; root.add(body);
  const parts = [];
  const P = (geo, pl, p, r, b = 0) => parts.push({ geo: P3(geo, pl, b, .04, 3), p, r });
  P(RB(.42, .52, .26, .1, 3), top, [0, .36, 0]);                                   // torso
  P(RB(.38, .22, .25, .08, 2), bot, [0, .02, 0]);                                  // hips
  if (o.vest) P(RB(.46, .38, .3, .1, 3), o.vest, [0, .4, .0], null, .05);          // quilted vest
  if (o.belt !== false) P(RB(.43, .07, .28, .03, 2), PAL.darkwood, [0, .14, 0]);
  P(RC(.06, .07, .12, .02, 10), skin, [0, .66, 0]);                                // neck
  const head = blob(.16, 3, .01, 1, o.seed || 1); head.scale(1, 1.12, 1.02); P(head, skin, [0, .84, 0], null, .05);
  for (const sx of [-1, 1]){
    const e = new THREE.SphereGeometry(.022, 10, 8); e.scale(1, o.calm ? .45 : 1.3, .5); parts.push({ geo: paintSmooth(e, () => C("#221C1A")), p: [sx*.06, .86, .15] });
    if (!o.calm){ const hl = new THREE.SphereGeometry(.007, 6, 4); parts.push({ geo: paintSmooth(hl, () => C("#FFFFFF")), p: [sx*.06 + .006, .868, .162] }); }
    parts.push({ geo: paintSmooth(RB(.05, .012, .012, .004, 1), () => C(o.hair || "#2A2220").multiplyScalar(.7)), p: [sx*.062, .905, .148], r: [0, 0, sx*(o.calm ? .05 : -.12)] });   // brow
    const ear = blob(.03, 1, 0); ear.scale(.5, 1, .8); P(ear, skin, [sx*.163, .85, .0]);
  }
  { const nose = blob(.018, 1, 0); nose.scale(1, 1, 1.2); P(nose, skin, [0, .83, .165], null, .1); }
  parts.push({ geo: paintSmooth(RB(.045, .01, .01, .004, 1), () => C("#8A4A40")), p: [0, .79, .152] });            // mouth
  const H = pal(o.hair, o.hair, o.hair2 || o.hair).map((c, i) => c.clone().multiplyScalar([.7, 1, 1.25][i]));
  if (o.style === "spiky"){ for (let i = 0; i < 12; i++){ const a = i/12*Math.PI*2; P(RC(.005, .065, .2, .02, 8), H, [Math.sin(a)*.1, .98 + Math.cos(a)*.03, Math.cos(a)*.08 - .03], [-.6*Math.cos(a) - .3, 0, .8*Math.sin(a)]); } const c = blob(.17, 2, .08); c.scale(1, .8, 1); P(c, H, [0, .9, -.02]); }
  else if (o.style === "bun"){ const c = blob(.17, 2, .04); c.scale(1.02, .9, 1.04); P(c, H, [0, .9, -.03]); P(blob(.08, 2, .05), H, [0, 1.04, -.1]); }
  else if (o.style === "long"){ const c = blob(.17, 2, .04); c.scale(1.04, .95, 1.05); P(c, H, [0, .89, -.03]); P(pill(.12, .32), H, [0, .6, -.1]); }
  else if (o.style === "bob"){ const c = blob(.18, 2, .06); c.scale(1.06, .9, 1.04); P(c, H, [0, .87, -.03]); }
  else if (o.style === "silver"){ for (let i = 0; i < 8; i++){ const a = -.9 + i/7*1.8; P(RC(.005, .06, .26, .02, 8), H, [Math.sin(a)*.08, 1.02, -.04], [-.25, 0, -a*1.1]); } const c = blob(.17, 2, .06); c.scale(1, .85, 1); P(c, H, [0, .9, -.02]); }
  else if (o.style === "hat"){ const c = blob(.17, 2, .03); c.scale(1.02, .85, 1.02); P(c, H, [0, .9, -.03]); P(RC(.02, .46, .18, .04, 24), o.hatPal || PAL.wood, [0, 1.06, 0]); }
  else if (o.style === "cap"){ const c = blob(.17, 2, .03); c.scale(1.02, .85, 1.02); P(c, H, [0, .9, -.03]); }
  if (o.band){ P(RC(.172, .172, .055, .01, 20), pal("#22324A", "#2E4262", "#455C82"), [0, .93, 0]); P(RB(.13, .05, .02, .01, 1), PAL.metal, [0, .93, .17], null, .3); }
  if (o.mask) P(RB(.28, .12, .22, .05, 2), pal("#2A2E36", "#3A404A", "#565E6A"), [0, .79, .03]);
  if (o.scarf) P(RC(.13, .15, .1, .04, 14), o.scarf, [0, .65, 0]);
  const merged = mergeList(parts.map(q => ({ geo: q.geo, matrix: new THREE.Matrix4().compose(new THREE.Vector3(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)) })));
  const bm = new THREE.Mesh(merged, mat); bm.castShadow = true; body.add(bm);
  const limb = (geo, pl, pivot, off, parent) => { const pv = new THREE.Group(); pv.position.set(...pivot); parent.add(pv); const m = new THREE.Mesh(P3(geo, pl), mat); m.position.set(...off); m.castShadow = true; pv.add(m); return pv; };
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const armGeo = mergeList([{ geo: P3(pill(.055, .36), o.sleeve || top), matrix: T(0, -.24, 0) }, { geo: P3(blob(.055, 2, 0), skin), matrix: T(0, -.5, 0) }]);
  const legGeo = mergeList([{ geo: P3(pill(.07, .44), bot), matrix: T(0, -.38, 0) }, { geo: P3(RB(.12, .08, .24, .03, 2), PAL.darkwood), matrix: T(0, -.78, .04) }]);
  const limb2 = (geo, pivot) => { const pv = new THREE.Group(); pv.position.set(...pivot); body.add(pv); const m = new THREE.Mesh(geo, mat); m.castShadow = true; pv.add(m); return pv; };
  const arms = [-1, 1].map(sx => limb2(armGeo, [sx*.27, .58, 0]));
  const legs = [-1, 1].map(sx => limb2(legGeo, [sx*.1, 0, 0]));
  let tail = null;
  if (o.scarf){ tail = new THREE.Group(); tail.position.set(.06, .64, -.12); body.add(tail); const tm = new THREE.Mesh(P3(RB(.1, .5, .03, .012, 2), o.scarf), sway(.0)); tm.position.y = -.25; tm.castShadow = true; tail.add(tm); }
  if (o.sword){ const sw = new THREE.Mesh(P3(RB(.05, .9, .03, .012, 2), pal("#22242A", "#3A3E48", "#5A6070")), mat); sw.position.set(.1, .4, -.18); sw.rotation.z = .6; body.add(sw); }
  if (o.book){ const bk = new THREE.Mesh(P3(RB(.16, .22, .04, .01, 2), pal("#B8542E", "#E07A40", "#F3A868")), mat); bk.position.set(0, -.5, .08); arms[1].add(bk); }
  return { g, root, body, arms, legs, tail, phase: Math.random()*6, speed: 0 };
}
function animPerson(P, dt, speed, t){
  P.speed = lerp(P.speed, speed, 1 - Math.exp(-8*dt));
  const sp = P.speed, run = smooth01((sp - 6)/4);
  P.phase += dt*(2.2 + sp*1.15);
  const sw = Math.min(1, sp/3)*(.75 - run*.15), ph = P.phase;
  P.legs[0].rotation.x = Math.sin(ph)*sw*1.0; P.legs[1].rotation.x = -Math.sin(ph)*sw*1.0;
  // ninja run: arms swept back, body leaning forward
  const armWalk = Math.sin(ph)*sw*.8;
  P.arms[0].rotation.x = lerp(-armWalk, -1.25, run); P.arms[1].rotation.x = lerp(armWalk, -1.25, run);
  P.arms[0].rotation.z = lerp(0, .18, run) - .05; P.arms[1].rotation.z = lerp(0, -.18, run) + .05;
  P.body.rotation.x = lerp(0, .5, run);
  P.body.position.y = .82 + Math.abs(Math.sin(ph))*.04*Math.min(1, sp/2) + Math.sin(t*1.6 + P.phase*.0)*.006;
  if (P.tail) P.tail.rotation.x = -.15 - Math.min(1.2, sp*.1) + Math.sin(t*6 + ph)*.08*Math.min(1, sp/4);
}

/* ============ HV11 KOHAKU, THE FOX SPIRIT (original nine-tailed kitsune: amber + cream, sleepy, kind) ============ */
function buildFox(){
  const g = new THREE.Group(), mat = softMat({ rimStrength: .5 }), fur = pal("#A8602E", "#D58A48", "#F2C285"), cream = pal("#D9C6A8", "#F2E6D0", "#FFF8EC");
  const F = (geo, pl, p, s, r, b = 0, parent = g) => { if (s) geo.scale(...s); return add(parent, P3(geo, pl, b, .08, .8), mat, p, r); };
  F(blob(1, 3, .05, 1, 2), fur, [0, 2.2, -1.6], [3, 2.4, 3.4]);                       // haunches
  F(blob(1, 3, .04, 1, 3), fur, [0, 4.2, .4], [2.3, 3.2, 2.2], [-.3, 0, 0]);          // chest
  F(cloudCrown({ rx: 2.2, ry: 1.6, rz: 1.6, puffs: 10, puffR: .8, seed: 4 }), cream, [0, 5.2, 1.6]);   // ruff
  for (const s of [-1, 1]){
    F(pill(.5, 3), fur, [s*1.1, 1.9, 1.7], null, [.1, 0, 0]);                         // front legs
    F(blob(1, 2, .05), cream, [s*1.1, .35, 2.2], [.65, .4, .9]);                       // paws
    F(blob(1, 3, .05), fur, [s*2.2, 1.2, -.6], [1, .8, 1.8]);                          // hind feet
  }
  const head = new THREE.Group(); head.position.set(0, 7.2, 1.4); g.add(head); V.foxHead = head;
  F(blob(1, 3, .03, 1, 6), fur, [0, 0, 0], [1.7, 1.45, 1.6], null, 0, head);
  F(blob(1, 3, .02, 1, 7), cream, [0, -.45, 1.4], [.8, .62, 1.3], null, 0, head);   // snout
  F(blob(1, 3, .02, 1, 8), cream, [0, -.7, .7], [1.4, .7, 1.2], null, 0, head);     // jaw
  add(head, paintSmooth(blob(.2, 2, 0), () => C("#2A2220")), softMat(), [0, -.25, 2.62]);   // nose
  for (const s of [-1, 1]){
    const ear = F(RC(.03, .75, 1.9, .1, 16), fur, [s*.95, 1.5, -.2], null, [-.15, 0, -s*.32], 0, head);
    F(RC(.02, .5, 1.3, .06, 12), pal("#5A2E2E", "#7A3E3A", "#9A5650"), [s*1.0, 1.42, -.0], null, [-.15, 0, -s*.32], 0, head);
    // red mask markings (kitsune-men style) above the eyes
    F(blob(1, 2, .02), pal("#8E2A22", "#B83A2C", "#D65A44"), [s*.75, .45, 1.25], [.35, .1, .12], [0, 0, s*.5], 0, head);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), glow("#FFD27A", 1.6)); eye.scale.set(1.2, .12, .5); eye.position.set(s*.72, .15, 1.38); eye.rotation.z = -s*.25; head.add(eye); V.foxEyes = V.foxEyes || []; V.foxEyes.push(eye);
  }
  // nine tails fanned behind, each a chain of soft puffs with a cream tip; they sway like seaweed
  V.foxTails = [];
  for (let i = 0; i < 9; i++){
    // fanned like a halo behind her: spread in the x-y plane, leaning back, each tail curling outward
    const a = -1.3 + i/8*2.6, tail = new THREE.Group(); tail.position.set(0, 2.6, -3.4); tail.rotation.set(-.45, 0, -a*.95, "YXZ"); g.add(tail);
    let seg = tail;
    for (let k = 0; k < 7; k++){
      const s2 = new THREE.Group(); s2.position.set(0, k === 0 ? 0 : 1.15, 0); s2.rotation.x = -.1; s2.userData.cz = -Math.sign(a)*.1; seg.add(s2); seg = s2;
      const r = .62 + Math.sin(k/6*Math.PI)*.45 + (k === 6 ? .1 : 0);
      F(blob(r, 2, .08, 1.6, i*9 + k), k >= 5 ? cream : fur, [0, .5, 0], [1, 1.3, 1], null, 0, s2);
      s2.userData.k = k;
    }
    V.foxTails.push({ g: tail, a, i });
  }
  return g;
}

/* ============================================================
   PLACES, PEOPLE AND THE WORLD
============================================================ */
const POS = {
  gate: { x: 0, z: 160 }, tower: { x: 0, z: -100 }, ramen: { x: -15, z: 47 }, training: { x: -126, z: 66 },
  academy: { x: 58, z: -58 }, bridge: { x: RIVER(40), z: 40 }, shrine: { x: SHRINE.x, z: SHRINE.z },
};
const PLACES = [
  { id: "gate", name: "The Great Gate", sub: "Where every journey into the leaves begins", x: 0, z: 150, r: 22 },
  { id: "street", name: "Lantern Street", sub: "The long road to the Warden", x: 0, z: 95, r: 30 },
  { id: "ramen", name: "Tsukimi Ramen", sub: "Moon-viewing noodles since three Wardens ago", x: -14, z: 50, r: 13, lx: -1, ly: 1 },
  { id: "market", name: "Market Cross", sub: "Rice crackers, kunai, umbrellas, gossip", x: 45, z: 40, r: 20, ly: 2.6 },
  { id: "tower", name: "Warden's Tower", sub: "The heart of Hinoki", x: 0, z: -100, r: 26 },
  { id: "cliff", name: "Founders' Cliff", sub: "Five faces watch over the village", x: 0, z: -128, r: 20 },
  { id: "clifftop", name: "Above the Faces", sub: "The whole village, at once", x: 0, z: -160, r: 22 },
  { id: "academy", name: "The Academy", sub: "Where small ninjas learn to walk on water", x: 58, z: -50, r: 26 },
  { id: "training", name: "The Old Training Field", sub: "Three posts, one pond, a stone of names", x: -128, z: 70, r: 32 },
  { id: "river", name: "Moonlight River", sub: "Ninjas walk on it. You can too.", x: RIVER(40), z: 40, r: 18, lx: 1, ly: 1 },
  { id: "shrine", name: "Fox Shrine Hill", sub: "Something very old is sleeping here", x: SHRINE.x, z: SHRINE.z, r: 30 },
  { id: "forest", name: "The Cedar Deep", sub: "Trees older than the village", x: -210, z: -40, r: 70 },
  { id: "rooftops", name: "The Rooftop Road", sub: "The fastest way across town", x: 0, z: 0, r: 0 },
];
const PEOPLE = [
  { id: "genzo", name: "Genzo", role: "Ramen master", at: [-15, 0, 46.75], face: Math.PI, look: { top: pal("#D8D2C4", "#F1ECE2", "#FFFFFF"), bot: PAL.cloth, style: "cap", hair: "#F1ECE2", skin: "#B98A68", calm: true, h: 1.02 },
    lines: ["Ah, a new face. Sit, sit. The broth has been going since before sunrise.", "Pork bone, kelp, and one secret. My father's secret. I'll tell you when you've had a hundred bowls.", "Every ninja in this village has cried into one of my bowls at least once. Good tears, mostly."] },
  { id: "mei", name: "Mei", role: "Genzo's daughter", at: [-18.9, 0, 44.6], face: Math.PI, look: { top: pal("#C9483A", "#E06A55", "#F2A08C"), bot: PAL.cloth, style: "long", hair: "#3A2A24", skin: "#D9A98A", h: .96 },
    lines: ["Welcome to Tsukimi! Dad says the moon tastes better in a bowl.", "If you see Ren, tell him his tab is up to forty-two bowls.", "The best seat is the far left stool. You can see the faces on the cliff from there."] },
  { id: "ren", name: "Ren", role: "Loudest student of the Academy", at: [-120, 0, 66], face: 2.4, look: { top: pal("#5A6E8A", "#7088A8", "#9AB0CA"), bot: pal("#4A3A2C", "#62503E", "#806A54"), style: "spiky", hair: "#3A2A20", hair2: "#5A4232", band: true, scarf: pal("#A8322A", "#CC4636", "#E8705C"), skin: "#D9A47E", h: .92 },
    lines: ["Hey! You! Are you here to train? I've been hitting these posts since dawn!", "One day my face is going up on that cliff. Biggest one. Right in the middle.", "Run at a wall and keep running. Seriously. Hold Shift and go straight up it. Easy!"] },
  { id: "sora", name: "Sora", role: "Quiet swordsman", at: [26, 0, -14], roof: true, face: 3.1, look: { top: pal("#1F2632", "#2E3646", "#4A5468"), bot: pal("#1F2632", "#2E3646", "#4A5468"), style: "bob", hair: "#1C1C24", skin: "#E0B898", calm: true, band: true, sword: true, h: .95 },
    lines: ["...", "You climbed all the way up here. Hm. Not bad.", "From up here the village looks small. It isn't. Remember that."] },
  { id: "hana", name: "Hana", role: "Herbalist and medic", at: [42, 0, 49], face: 3.14, look: { top: pal("#5E8A7E", "#7FA89A", "#B2D0C2"), bot: PAL.darkwood, style: "bun", hair: "#3E8A86", hair2: "#7CC0B8", skin: "#E3B596", band: true, h: .94 },
    lines: ["Scraped knee? Chakra burn? Broken heart? I have a tea for each.", "That bitter one is for Ren. He doesn't know yet.", "The fox on the hill? My grandmother left it rice cakes every spring. I still do."] },
  { id: "kaito", name: "Kaito", role: "Sensei, always late", at: [RIVER(40) - 18, 0, 47], face: 1.8, look: { top: pal("#4A5E3E", "#647C52", "#8EA472"), vest: pal("#5A6E42", "#788E58", "#A2B47E"), bot: pal("#2C3346", "#3C4560", "#56628A"), style: "bob", hair: "#4A3A30", hair2: "#6A5444", skin: "#D8B092", band: true, book: true, calm: true, h: 1.04 },
    lines: ["Oh. Hello. I was on my way to class. A black cat crossed my path, so I took the long way.", "This book? It's... educational. Mostly.", "Try walking on the river. Keep your feet light. Chakra is just confidence with better posture."] },
  { id: "fuyu", name: "Lady Fuyu", role: "Warden of Hinoki", at: [0, 0, -89], roof: true, face: 0, look: { top: pal("#D8D0C0", "#EEE8DC", "#FFFFFF"), sleeve: pal("#B8402E", "#D25A42", "#E8826A"), bot: pal("#B8402E", "#D25A42", "#E8826A"), style: "hat", hatPal: pal("#2E3A5A", "#40507A", "#62749E"), hair: "#5A4A40", skin: "#D4A684", calm: true, h: 1.0 },
    lines: ["A visitor on my roof. Most people use the door. I like you already.", "Five faces on that cliff, and every one of them told me the same thing: the village is its people.", "Go and meet them all. Then come back and tell me who made you laugh."] },
  { id: "nao", name: "Teacher Nao", role: "Academy teacher", at: [52, 0, -50], face: 0, look: { top: pal("#3E4A5C", "#556378", "#7A889E"), vest: pal("#5A6E42", "#788E58", "#A2B47E"), bot: pal("#2C3346", "#3C4560", "#56628A"), style: "bun", hair: "#3A2A24", skin: "#C49270", band: true, h: 1.0 },
    lines: ["Lesson one: never run on the rooftops. Lesson two: everyone runs on the rooftops.", "Ren sat on that swing every day for a year before anyone talked to him. Now look at him. Too loud.", "Class is out. Go explore. The forest is safe if you stay calm."] },
  { id: "kazu", name: "Old Kazu", role: "Keeper of the stone", at: [-138, 0, 60], face: 2.0, look: { top: pal("#6A5A48", "#8A7660", "#AE987E"), bot: PAL.darkwood, style: "cap", hair: "#D8D4CC", skin: "#B88A6A", calm: true, h: .9 },
    lines: ["I polish the stone every morning. Names don't mind being remembered.", "Your shoes are dusty. Good. That means you've been walking.", "Sit a while. The pond is best when nobody says anything."] },
  { id: "kohaku", name: "Kohaku", role: "The nine-tailed fox spirit", fox: true, at: [SHRINE.x - 6, 0, SHRINE.z + 10], face: 0,
    lines: ["...mm. A small warm one has climbed my hill.", "I was here before the gate, before the faces, before the first bowl of noodles. I like the noodles best.", "Rest when you're tired, little traveler. I'll keep the tails curled around the village a while longer."] },
];

/* ---------- mosslings (5 hidden; the plan's collectable) ---------- */
const MOSS = [ [-60, -168], [118, -42], [-205, -30], [-2, -100], [88, 132] ];
/* ============================================================
   DETAIL PASS (HV12–HV16): the small things that make a place feel lived in.
   Rule for every scatter here: NEVER a line. Poisson-ish spacing + clumping noise +
   random yaw, scale (±25%) and tint (±8%). Lines are only allowed where people build lines
   (street lamps, lantern strings, torii avenue).
============================================================ */
const LOTS = [];
const _rng = rng(4242);
const jitterC = (c, k = .08) => c.clone().multiplyScalar(1 + (_rng() - .5)*2*k);

/* ---------- HV12 street clutter (doorstep life) ---------- */
function buildBarrel(){
  const g = new THREE.Group(), body = RC(.32, .3, .8, .08, 18), p = body.attributes.position;
  for (let i = 0; i < p.count; i++){ const y = p.getY(i), k = 1 + .1*Math.cos(y/.4*Math.PI/2); p.setX(i, p.getX(i)*k); p.setZ(i, p.getZ(i)*k); }
  body.computeVertexNormals();
  paintSmooth(body, (v, n) => { const band = Math.abs(Math.abs(v.y) - .26) < .035 ? 1 : 0; return band ? C("#3A3632") : tone3(PAL.wood[0], PAL.wood[1], PAL.wood[2], n.y*.3 + .5, n3(Math.atan2(v.x, v.z)*6, v.y*.5, 0)*.15); });
  add(g, body, softMat(), [0, .4, 0]);
  return g;
}
function buildCrateStack(seed){
  const g = new THREE.Group(), r = rng(seed), n = 1 + Math.floor(r()*3);
  for (let i = 0; i < n; i++){
    const s = .45 + r()*.2, geo = RB(s, s*.8, s, .03, 2);
    paintSmooth(geo, (v, n2_) => { const seam = Math.abs(Math.sin(v.y/(s*.8)*Math.PI*1.5)) < .12 ? .7 : 1; return tone3(C("#8C6A42"), C("#B8935E"), C("#D4B07A"), n2_.y*.3 + .5, 0).multiplyScalar(seam); });
    add(g, geo, softMat(), [(r() - .5)*.2, s*.4 + (i ? .62*i*.8 : 0), (r() - .5)*.2], [0, r()*.6, 0]);
  }
  return g;
}
function buildPots(seed){
  const g = new THREE.Group(), r = rng(seed), n = 2 + Math.floor(r()*4);
  const greens = [[C("#2F4A30"), C("#557A45"), C("#9CB86A")], [C("#3A5A3A"), C("#6A8E52"), C("#A8C47A")]];
  for (let i = 0; i < n; i++){
    const s = .55 + r()*.6, x = (r() - .5)*1.2, z = (r() - .5)*.6;
    add(g, P3(RC(.22*s, .16*s, .34*s, .04, 14), [PAL.terra, PAL.stone, PAL.teal][Math.floor(r()*3)]), softMat(), [x, .17*s, z]);
    if (r() < .35){ // little flowering shrub
      const b = cloudCrown({ rx: .3*s, ry: .26*s, rz: .3*s, puffs: 5, puffR: .17*s, seed: seed*7 + i });
      const fl = [C("#E8A0B4"), C("#F2D27A"), C("#F4F0E6"), C("#B8A0E0")][Math.floor(r()*4)], G = greens[i % 2];
      paintSmooth(b, (v, nn) => n3(v.x*14, v.y*14, v.z*14) > .35 ? fl : tone3(G[0], G[1], G[2], nn.y*.5 + .45, 0));
      add(g, b, sway(.04), [x, .5*s, z]);
    } else { // leafy plant: a fan of soft leaves
      for (let k = 0; k < 6; k++){ const lf = blob(.08*s, 1, .05); lf.scale(.5, .2, 2.6); paintSmooth(lf, () => jitterC(greens[k % 2][1], .12)); add(g, lf, sway(.06), [x + Math.cos(k)*.1*s, .42*s, z + Math.sin(k)*.1*s], [-.6, k*1.05, 0]); }
    }
  }
  return g;
}
function buildBench(){
  const g = new THREE.Group();
  add(g, P3(RB(1.6, .07, .42, .03, 2), PAL.wood, .2), softMat(), [0, .44, 0]);
  for (const x of [-.65, .65]) add(g, P3(RB(.08, .44, .36, .02, 2), PAL.darkwood), softMat(), [x, .22, 0]);
  return g;
}
function buildUmbrellaStand(seed){
  const g = new THREE.Group(), r = rng(seed);
  add(g, P3(RC(.16, .14, .5, .03, 12), PAL.stone), softMat(), [0, .25, 0]);
  const cols = ["#C9483A", "#3E5A80", "#E6C36A", "#5A8A80"];
  for (let i = 0; i < 2 + Math.floor(r()*2); i++){ const u = RC(.012, .09, .9, .01, 10); paintSmooth(u, () => C(cols[Math.floor(r()*4)])); add(g, u, softMat(), [Math.cos(i*2)*.06, .7, Math.sin(i*2)*.06], [(r() - .5)*.25, 0, (r() - .5)*.25]); }
  return g;
}
function buildWagasa(){ // an open paper umbrella drying on the ground
  const g = new THREE.Group(), r = _rng(), col = ["#C9483A", "#3E5A80", "#D98A3A", "#6A8E5A"][Math.floor(r*4)];
  const can = RC(.02, .62, .32, .02, 24);
  paintSmooth(can, (v) => mixC(C(col), C("#F4ECD8"), Math.abs(Math.sin(Math.atan2(v.x, v.z)*12))*.18));
  add(g, can, softMat({ side: THREE.DoubleSide }), [0, .45, 0], [.9, 0, 0]);
  add(g, paintSmooth(RC(.012, .012, .8, .005, 6), () => C("#5A4030")), softMat(), [0, .25, .3], [.9, 0, 0]);
  return g;
}
function buildBucket(){
  const g = new THREE.Group();
  add(g, P3(RC(.18, .15, .3, .03, 14), PAL.wood, .1), softMat(), [0, .15, 0]);
  add(g, paintSmooth(new THREE.TorusGeometry(.17, .012, 5, 18, Math.PI), () => C("#3A3632")), softMat(), [0, .3, 0]);
  return g;
}
function buildKanban(txt){ // standing shop sign board
  const g = new THREE.Group();
  add(g, P3(RB(.5, 1.1, .08, .02, 2), PAL.darkwood), softMat(), [0, .62, 0], [-.08, 0, 0]);
  sign(g, txt, .4, .9, [0, .64, .05], 0, { w: 96, h: 216, bg: "#2E241E", fg: "#F1DDB0", vertical: true, size: 72 }).rotation.x = -.08;
  return g;
}
/* ---------- HV13 cats (they sleep where the sun is) ---------- */
function buildCat(seed){
  const g = new THREE.Group(), r = rng(seed);
  const coat = [pal("#5A4A40", "#8A7060", "#B89A80"), pal("#B8682E", "#E0954A", "#F2C08A"), pal("#2A2624", "#3E3836", "#5A5250"), pal("#B8B0A4", "#E6E0D6", "#FFFFFF")][Math.floor(r()*4)];
  const body = blob(.22, 2, .03); body.scale(1.3, .62, .9); add(g, P3(body, coat, 0, .06, 4), softMat(), [0, .14, 0]);
  const head = blob(.11, 2, .02); add(g, P3(head, coat, .05), softMat(), [.22, .12, .12]);
  for (const s of [-1, 1]){ const e = RC(.005, .045, .08, .01, 6); add(g, P3(e, coat), softMat(), [.22 + s*.05, .22, .14], [0, 0, -s*.3]); }
  const tail = tube(new THREE.CatmullRomCurve3([new THREE.Vector3(-.26, .1, 0), new THREE.Vector3(-.3, .06, .2), new THREE.Vector3(-.05, .05, .3), new THREE.Vector3(.1, .06, .28)]), .035, 12, 6);
  add(g, P3(tail, coat), softMat());
  return g;
}

/* ---------- HV14 shop banners (nobori) + door lanterns ---------- */
const NOBORI_TXT = ["団子", "茶屋", "薬", "本屋", "魚", "宿", "甘味", "団扇"];
function buildNobori(txt, col){
  const g = new THREE.Group();
  add(g, paintSmooth(RC(.025, .025, 3.2, .01, 8), () => C("#3A3632")), softMat(), [0, 1.6, 0]);
  const t = textTex(txt, { w: 96, h: 320, bg: col, fg: "#F7F0E2", vertical: true, size: 70 });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.9, 1, 6), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .9 }));
  f.position.set(.3, 2.15, 0); f.userData.keep = true; f.userData.flag = true; g.add(f); V.flags = V.flags || []; V.flags.push(f);
  return g;
}
const NOBORI_COL = ["#8E3A2C", "#2E4A6E", "#3E6A5A", "#A8762E", "#5A3E6E"];

/* ---------- detail placement ---------- */
function colsNear(x, z){
  if (!V.colGrid || V.colGridN !== COL.length){
    V.colGrid = new Map(); V.colGridN = COL.length;
    for (const c of COL){ const e = (c.t === "b" ? Math.max(c.hw, c.hd) : c.r) + 4; for (let i = Math.floor((c.x - e)/20); i <= Math.floor((c.x + e)/20); i++) for (let j = Math.floor((c.z - e)/20); j <= Math.floor((c.z + e)/20); j++){ const k = i + "," + j; if (!V.colGrid.has(k)) V.colGrid.set(k, []); V.colGrid.get(k).push(c); } }
  }
  return V.colGrid.get(Math.floor(x/20) + "," + Math.floor(z/20)) || [];
}
function clearSpot(x, z, rad = .6){
  if (Math.abs(x - RIVER(z)) < 14 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 1) return false;
  for (const c of colsNear(x, z)){
    if (c.top - H(c.x, c.z) < .3) continue;
    const d = c.t === "b" ? Math.max(Math.abs(x - c.x) - c.hw, Math.abs(z - c.z) - c.hd) : Math.hypot(x - c.x, z - c.z) - c.r;
    if (d < rad) return false;
  }
  return true;
}
function buildDetails(R){
  const r = R;
  // doorsteps: 2–5 things per house, offset randomly, never aligned
  for (const L of LOTS){
    const fx = Math.sin(L.ry), fz = Math.cos(L.ry), rx = Math.cos(L.ry), rz = -Math.sin(L.ry);
    const n = 2 + Math.floor(r()*4);
    for (let i = 0; i < n; i++){
      const along = (r() - .5)*(L.w - 1.2), out = L.d/2 + .55 + r()*1.3;
      if (Math.abs(along) < 1.1 && out < L.d/2 + 1.4) continue;  // keep the door clear
      const x = L.x + fx*out + rx*along, z = L.z + fz*out + rz*along;
      if (pathAt(x, z).d < -1.2) continue;
      const pick = r(), ry = r()*Math.PI*2;
      const make = pick < .34 ? () => buildPots(Math.floor(r()*999)) : pick < .46 ? buildBarrel : pick < .58 ? () => buildCrateStack(Math.floor(r()*999)) : pick < .66 ? buildBench : pick < .74 ? () => buildUmbrellaStand(Math.floor(r()*99)) : pick < .8 ? buildBucket : pick < .86 ? buildWagasa : () => buildKanban(NOBORI_TXT[Math.floor(r()*NOBORI_TXT.length)]);
      const o = place(make, x, z, 0); o.rotation.y = pick > .86 ? L.ry + (r() - .5)*.5 : ry; o.scale.setScalar(.85 + r()*.3);
    }
    if (r() < .32){ // shop banner leaning out by the door
      const along = (r() < .5 ? -1 : 1)*(1.4 + r()*.8), out = L.d/2 + .7;
      place(() => buildNobori(NOBORI_TXT[Math.floor(r()*NOBORI_TXT.length)], NOBORI_COL[Math.floor(r()*NOBORI_COL.length)]), L.x + fx*out + rx*along, L.z + fz*out + rz*along, 0).rotation.y = L.ry + Math.PI/2 + (r() - .5)*.3;
    }
    if (r() < .45 && L.kind !== "drum"){ // door chōchin
      const x = L.x + fx*(L.d/2 + .25) + rx*1.05, z = L.z + fz*(L.d/2 + .25) + rz*1.05, y = H(L.x, L.z) + 2.35;
      const lan = blob(.16, 2, 0); lan.scale(1, 1.3, 1);
      V.doorGlow = V.doorGlow || ["#F2E3C2", "#E86B4E", "#F0B24F"].map(c => glow(c, 1.1));
      add(staticRoot, lan, V.doorGlow[Math.floor(r()*3)], [x, y, z]).castShadow = false;
      halo(staticRoot, [x, y, z], "#FFC27A", 1.1);
    }
    if (r() < .35){ // a cat asleep on the roof or the step
      const roof = r() < .6, a = (r() - .5)*(L.w - 2), b = (r() - .5)*(L.d - 2);
      const x = roof ? L.x + rx*a + fx*b : L.x + fx*(L.d/2 + .4) + rx*(r() - .5)*L.w*.6, z = roof ? L.z + rz*a + fz*b : L.z + fz*(L.d/2 + .4) + rz*(r() - .5)*L.w*.6;
      const c = buildCat(Math.floor(r()*999)); c.position.set(x, roof ? L.top : H(x, z), z); c.rotation.y = r()*6.28; staticRoot.add(c);
    }
  }
  // benches and barrels around the plazas, in loose clumps
  for (const [cx, cz, rad, n] of [[0, -62, 12, 6], [44, 40, 10, 7], [-8, 152, 9, 4], [-126, 70, 14, 5], [58, -42, 10, 5]]){
    for (let i = 0; i < n; i++){
      const a = r()*Math.PI*2, d = rad*(.5 + r()*.6), x = cx + Math.cos(a)*d, z = cz + Math.sin(a)*d;
      if (!clearSpot(x, z, 1)) continue;
      place([buildBench, buildBarrel, () => buildPots(Math.floor(r()*999)), () => buildCrateStack(Math.floor(r()*999))][Math.floor(r()*4)], x, z, r()*6.28);
    }
  }
  // the street sakura/maple question: trees in the village are clumped in twos and threes, never rows
  for (let k = 0; k < 9; k++){
    const cx = (r() - .5)*230, cz = -60 + r()*200, m = 1 + Math.floor(r()*3);
    for (let i = 0; i < m; i++){
      const x = cx + (r() - .5)*9, z = cz + (r() - .5)*9;
      if (pathAt(x, z).d < 3 || !clearSpot(x, z, 3) || Math.hypot(x, z) > 140) continue;
      place(() => r() < .5 ? buildMomiji(Math.floor(r()*9) + 1, 4 + r()*1.5) : buildSakura(Math.floor(r()*9) + 1, 5 + r()*1.5), x, z, r()*6.28);
      cyl2(x, z, .45, H(x, z) + 5);
    }
  }
}

/* ---------- HV15 ground cover: grass clumps, wildflowers, pebbles, in 40 m tiles near you ---------- */
function grassClump(){
  const pos = [], col = [], idx = [];
  const base = C("#4E6A34"), mid = C("#7E9A4E"), tip = C("#C2C88A");
  for (let b = 0; b < 7; b++){
    const a = b/7*Math.PI*2 + _rng(), lean = .15 + _rng()*.35, hgt = .28 + _rng()*.32, w = .035, ox = Math.cos(a)*.08, oz = Math.sin(a)*.08;
    const v0 = pos.length/3;
    for (let s = 0; s <= 3; s++){
      const t = s/3, bend = lean*t*t, ww = w*(1 - t*.9);
      const cx = ox + Math.cos(a)*bend, cz = oz + Math.sin(a)*bend, y = hgt*t;
      pos.push(cx - Math.sin(a)*ww, y, cz + Math.cos(a)*ww, cx + Math.sin(a)*ww, y, cz - Math.cos(a)*ww);
      const c = t < .5 ? mixC(base, mid, t*2) : mixC(mid, tip, (t - .5)*2); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      if (s) idx.push(v0 + s*2 - 2, v0 + s*2 - 1, v0 + s*2, v0 + s*2 - 1, v0 + s*2 + 1, v0 + s*2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); // up-normals: grass shades like the ground
  return g;
}
function flowerGeo(){
  const list = [];
  const stem = RC(.006, .008, .3, .003, 5); stem.translate(0, .15, 0); paintSmooth(stem, () => C("#5E7E3E")); list.push(stem);
  for (let k = 0; k < 5; k++){ const p = blob(.035, 1, 0); p.scale(1, .35, 1.6); const a = k/5*Math.PI*2; p.rotateY(a); p.translate(Math.cos(a)*.03, .31, -Math.sin(a)*.03); paintSmooth(p, () => C("#FFFFFF")); list.push(p); }
  const c = blob(.022, 1, 0); c.translate(0, .32, 0); paintSmooth(c, () => C("#F2C84A")); list.push(c);
  return mergeGeos(list);
}
function pebbleGeo(){ const b = blob(.09, 1, .25, 3, 7); b.scale(1, .5, .8); paintSmooth(b, (v, n) => tone3(C("#7E786D"), C("#A7A194"), C("#CFC8B8"), n.y*.4 + .45, 0)); return b; }
function buildGroundTiles(){
  const T = 40, tiles = [], gGeo = grassClump(), fGeo = flowerGeo(), pGeo = pebbleGeo();
  const gMat = softMat({ sway: .07, side: THREE.DoubleSide, rimStrength: .1 }), fMat = softMat({ sway: .05, side: THREE.DoubleSide, rimStrength: .2 }), pMat = softMat({ rough: .9 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const flowerCols = ["#F4F0E6", "#F2B8C8", "#F2D27A", "#B8A8E8", "#E8806A", "#9EC4F0"];
  for (let tx = -340; tx < 340; tx += T) for (let tz = -340; tz < 340; tz += T){
    const r = rng((tx + 1000)*7919 + tz + 500), G = [], F = [], P = [];
    for (let i = 0; i < 900; i++){
      const x = tx + r()*T, z = tz + r()*T, h = H(x, z);
      const sl = Math.abs(H(x + 1, z) - H(x - 1, z)) + Math.abs(H(x, z + 1) - H(x, z - 1));
      if (sl > 1.4 || h < -.4 || pathAt(x, z).d < .4) continue;
      const rr = Math.hypot(x, z), clump = n2(x*.08, z*.08)*.6 + n2(x*.3, z*.3)*.4;   // clumps, not carpets
      let dens = clump > -.05 ? .55 : .12; if (rr < 130) dens *= .55; if (rr > 160) dens *= .8;
      const pr = r();
      if (pr < .012 && clump > .1) F.push([x, h, z, r()]);
      else if (pr < .02) P.push([x, h, z, r()]);
      else if (pr < dens*.6 && G.length < 520){ let ok = true; if (rr < 140) ok = clearSpot(x, z, .2); if (ok) G.push([x, h, z, r()]); }
    }
    const group = new THREE.Group(); group.userData.c = [tx + T/2, tz + T/2];
    const mk = (geo, mat, list, s0, s1, colFn) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, y, z, k], i) => { q.setFromAxisAngle(up, k*31); const s = s0 + (s1 - s0)*((k*7.3) % 1); im.setMatrixAt(i, m4.compose(p.set(x, y - .02, z), q, sc.set(s, s*(0.8 + ((k*13.1) % 1)*.5), s))); if (colFn) im.setColorAt(i, colFn(k, x, z)); });
      im.receiveShadow = true; im.castShadow = false; group.add(im);
    };
    mk(gGeo, gMat, G, .8, 1.5, (k, x, z) => { const c = new THREE.Color(1, 1, 1); c.offsetHSL((n2(x*.05, z*.05))*.03, 0, ((k*3.7) % 1 - .5)*.12); return c; });
    mk(fGeo, fMat, F, .8, 1.3, (k) => new THREE.Color(flowerCols[Math.floor(k*flowerCols.length)]).convertSRGBToLinear());
    mk(pGeo, pMat, P, .6, 2.2);
    group.visible = false; scene.add(group); tiles.push(group);
  }
  V.groundTiles = tiles;
}

/* ---------- HV16 life: birds, butterflies, koi, dragonflies ---------- */
function buildLife(){
  // swallows circling high over the village
  const birdMat = softSolid("#2E3038");
  V.birds = [];
  for (let i = 0; i < 7; i++){
    const b = new THREE.Group(), body = blob(.12, 1, 0); body.scale(1, .7, 2.2); b.add(new THREE.Mesh(body, birdMat));
    const wings = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.55, .16).translate(s*.28, 0, 0), new THREE.MeshStandardMaterial({ color: lin("#2E3038"), side: THREE.DoubleSide })); b.add(w); return w; });
    scene.add(b); V.birds.push({ b, wings, r: 40 + i*9, h: 34 + (i % 3)*6, sp: .12 + (i % 4)*.03, ph: i*.9, cx: (i % 2 ? 30 : -40), cz: (i % 3)*20 - 30 });
  }
  // butterflies around you, drifting
  V.butterflies = [];
  const bcols = ["#F4E8B8", "#F2B8C8", "#FFFFFF", "#F0A050", "#A8C8F0"];
  for (let i = 0; i < 12; i++){
    const b = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: lin(bcols[i % bcols.length]), side: THREE.DoubleSide, roughness: .7 });
    const wings = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.CircleGeometry(.07, 8).translate(s*.07, 0, 0), mat); b.add(w); return w; });
    scene.add(b); V.butterflies.push({ b, wings, ox: (_rng() - .5)*30, oz: (_rng() - .5)*30, ph: _rng()*9 });
  }
  // koi in the training-field pond
  V.koi = [];
  for (let i = 0; i < 6; i++){
    const k = new THREE.Group(), body = blob(.16, 2, 0); body.scale(.55, .4, 1.6);
    k.add(new THREE.Mesh(paintSmooth(body, (v) => (n3(v.x*20 + i, 0, v.z*12) > .1 ? C("#F4F0E6") : C(i % 2 ? "#E06A2E" : "#D84A3A"))), softMat()));
    scene.add(k); V.koi.push({ k, r: 3 + i*1.3, sp: .2 + i*.05, ph: i*1.7 });
  }
  // dragonflies hovering over the river
  V.dflies = [];
  for (let i = 0; i < 6; i++){
    const d = new THREE.Group(), body = RC(.008, .01, .12, .004, 5); body.rotateX(Math.PI/2);
    d.add(new THREE.Mesh(paintSmooth(body, () => C("#3E7A8A")), softMat()));
    for (const z of [-.01, .02]){ const w = new THREE.Mesh(new THREE.PlaneGeometry(.18, .03), new THREE.MeshStandardMaterial({ color: 0xdde8f0, transparent: true, opacity: .45, side: THREE.DoubleSide })); w.rotation.x = -Math.PI/2; w.position.z = z; d.add(w); }
    scene.add(d); V.dflies.push({ d, z0: -40 + i*30, ph: i*2.3 });
  }
}
function stepDetails(dt, t){
  if (V.groundTiles){ for (const g of V.groundTiles){ const [cx, cz] = g.userData.c; g.visible = Math.hypot(cx - camera.position.x, cz - camera.position.z) < 95; } }
  if (V.flags) V.flags.forEach((f, i) => { f.rotation.y = Math.sin(t*1.3 + i)*.12; f.rotation.x = Math.sin(t*2.1 + i*.7)*.03; });
  if (V.birds) for (const B of V.birds){ const a = t*B.sp + B.ph; B.b.position.set(B.cx + Math.cos(a)*B.r, B.h + Math.sin(a*2)*3, B.cz + Math.sin(a)*B.r); B.b.rotation.y = -a; const f = Math.sin(t*9 + B.ph)*.6*(Math.sin(t*.7 + B.ph) > -.3 ? 1 : .1); B.wings[0].rotation.z = f; B.wings[1].rotation.z = -f; }
  if (V.butterflies) for (const Bf of V.butterflies){
    const x = player.x + Bf.ox + Math.sin(t*.4 + Bf.ph)*3, z = player.z + Bf.oz + Math.cos(t*.33 + Bf.ph)*3;
    Bf.b.position.set(x, H(x, z) + .7 + Math.sin(t*2 + Bf.ph)*.35, z); Bf.b.rotation.y = t*.5 + Bf.ph;
    const f = Math.sin(t*14 + Bf.ph)*1.1; Bf.wings[0].rotation.y = f; Bf.wings[1].rotation.y = -f;
    Bf.b.visible = TOD.night < .5;
  }
  if (V.koi) for (const K of V.koi){ const a = t*K.sp + K.ph; K.k.position.set(POND.x + Math.cos(a)*K.r, -1.05, POND.z + Math.sin(a)*K.r*.8); K.k.rotation.y = -a + Math.sin(t*3 + K.ph)*.15; }
  if (V.dflies) for (const D of V.dflies){ const z = D.z0 + Math.sin(t*.3 + D.ph)*8, x = RIVER(z) + Math.sin(t*.5 + D.ph*2)*5; D.d.position.set(x, -.2 + Math.sin(t*1.7 + D.ph)*.3, z); D.d.rotation.y = Math.sin(t*.4 + D.ph)*2; }
}

/* ---------- HV17 street surfaces: flagstone + dirt ribbons over the terrain ---------- */
function flagstoneTex(){
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), r = rng(11);
  x.fillStyle = "#6A6152"; x.fillRect(0, 0, S, S);
  // irregular stones laid in staggered courses, each a rounded polygon with its own tone
  const rows = 6;
  for (let j = 0; j < rows; j++){
    let u = -r()*60; const h = S/rows;
    while (u < S){
      const w = 60 + r()*70, tone = 134 + r()*38, warm = r()*16;
      x.fillStyle = `rgb(${tone + warm},${tone + warm*.6},${tone - 8})`;
      const pad = 3 + r()*2, x0 = u + pad, y0 = j*h + pad, x1 = u + w - pad, y1 = (j + 1)*h - pad, rad = 10 + r()*8;
      x.beginPath(); x.moveTo(x0 + rad, y0); x.lineTo(x1 - rad, y0 + (r() - .5)*4); x.quadraticCurveTo(x1, y0, x1, y0 + rad); x.lineTo(x1 + (r() - .5)*4, y1 - rad); x.quadraticCurveTo(x1, y1, x1 - rad, y1); x.lineTo(x0 + rad, y1 + (r() - .5)*4); x.quadraticCurveTo(x0, y1, x0, y1 - rad); x.lineTo(x0, y0 + rad); x.quadraticCurveTo(x0, y0, x0 + rad, y0); x.fill();
      // speckle + worn centre
      for (let k = 0; k < 18; k++){ x.fillStyle = `rgba(${r() < .5 ? "60,56,50" : "235,228,212"},${.05 + r()*.08})`; x.beginPath(); x.arc(x0 + r()*(x1 - x0), y0 + r()*(y1 - y0), 1 + r()*5, 0, 7); x.fill(); }
      u += w;
    }
  }
  // repeat across both edges: draw again shifted so it tiles
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
function dirtTex(){
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), r = rng(12);
  x.fillStyle = "#9A7E5A"; x.fillRect(0, 0, S, S);
  for (let k = 0; k < 900; k++){ x.fillStyle = `rgba(${r() < .5 ? "70,54,38" : "200,180,140"},${.05 + r()*.12})`; x.beginPath(); x.arc(r()*S, r()*S, .5 + r()*3, 0, 7); x.fill(); }
  for (const u of [.32, .68]){ x.fillStyle = "rgba(70,54,38,.12)"; x.fillRect(u*S - 10, 0, 20, S); }        // cart ruts
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
}
function edgeAlpha(){ const c = document.createElement("canvas"); c.width = 64; c.height = 4; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "#000"); g.addColorStop(.12, "#fff"); g.addColorStop(.88, "#fff"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 64, 4); return new THREE.CanvasTexture(c); }
function buildStreets(){
  const stoneM = new THREE.MeshStandardMaterial({ map: flagstoneTex(), alphaMap: edgeAlpha(), transparent: true, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const dirtM = new THREE.MeshStandardMaterial({ map: dirtTex(), alphaMap: edgeAlpha(), transparent: true, opacity: .85, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false });
  // the alpha map reads its .g channel along u (across the street); the colour map tiles in metres
  for (const s of PATHS){
    const L = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(2, Math.ceil(L/2)), W = s[4]*2 + 1.2;
    const dx = (s[2] - s[0])/L, dz = (s[3] - s[1])/L, px = -dz, pz = dx;
    const pos = [], uv = [], uv2 = [], idx = [];
    for (let i = 0; i <= n; i++){
      const t = i/n, cx = s[0] + (s[2] - s[0])*t, cz = s[1] + (s[3] - s[1])*t;
      for (let k = 0; k <= 4; k++){
        const w = (k/4 - .5)*W, x = cx + px*w, z = cz + pz*w;
        pos.push(x, H(x, z) + (s[5] === 0 ? .04 : .07), z); uv.push(k/4, 0);
        uv2.push(w/4, t*L/4);
      }
      if (i) for (let k = 0; k < 4; k++){ const a = (i - 1)*5 + k, b = i*5 + k; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv2, 2)); g.setAttribute("uv2", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mat = (s[5] === 0 ? stoneM : dirtM);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }
  // alphaMap uses uv (not uv2) in r128, so swap: put the across-coordinate in a custom attribute via onBeforeCompile
  for (const mat of [stoneM, dirtM]) mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <uv_pars_vertex>", "#include <uv_pars_vertex>\nattribute vec2 uv2; varying vec2 vEdge;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvEdge = uv2;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <alphamap_pars_fragment>", "#include <alphamap_pars_fragment>\nvarying vec2 vEdge;").replace("#include <alphamap_fragment>", "diffuseColor.a *= smoothstep(0.0, 0.12, vEdge.x) * (1.0 - smoothstep(0.88, 1.0, vEdge.x));");
  };
}
