/* ============================================================
   NATURE 2 — soft trees, bushes, rocks (port to src/game/world/flora/*.ts + props/rocks.ts)
   Each banner = one model. Its sheet (dims, palette, 4 views) is in docs/plan/MODELS.md under the same id.
   All builders: origin at ground centre, +Y up, return THREE.Group. Use soft.js helpers only.
   In game: build ONE of each seed variant (4-6 seeds), then instance (kit.ts instanced()).
============================================================ */

/* ============ N1 CLOUD PINE (replaces the cone pine; Japanese black pine) ============ */
const PINE2 = { shade: C("#24402F"), mid: C("#3D6145"), light: C("#7A9A5C"), bark: C("#4A3A31"), barkL: C("#7A6152") };
function trunkGeo(pts, seg = 10, seed = 1, wob = .06){
  // a bent trunk: tube along a curve, radius tapering; smooth + painted bark gradient
  const curve = new THREE.CatmullRomCurve3(pts), tg = new THREE.TubeGeometry(curve, 24, 1, seg, false), p = tg.attributes.position;
  // TubeGeometry radius 1 -> rescale per ring by height fraction
  const rings = 25, per = seg + 1;
  for (let r = 0; r < rings; r++){
    const t = r/(rings - 1), c = curve.getPointAt(t), rad = (1 - t*.72)*pts.rad + (h3(r, seed, 2) - .5)*wob*pts.rad;
    for (let k = 0; k < per; k++){ const i = r*per + k; p.setXYZ(i, c.x + (p.getX(i) - c.x)*rad, c.y + (p.getY(i) - c.y)*rad, c.z + (p.getZ(i) - c.z)*rad); }
  }
  tg.computeVertexNormals();
  return paintSmooth(weld(tg), (v, n) => mixC(PINE2.bark, PINE2.barkL, n3(v.x*4, v.y*9, v.z*4)*.35 + .45 + n.y*.2));
}
function buildCloudPine(seed = 1, H = 7.5){
  const g = new THREE.Group(), rnd = rng(seed);
  const lean = (rnd() - .5)*1.6, pts = [new THREE.Vector3(0, -.3, 0), new THREE.Vector3(lean*.2, H*.3, 0), new THREE.Vector3(lean*.7, H*.62, (rnd() - .5)*.8), new THREE.Vector3(lean, H*.9, 0)];
  pts.rad = .42;
  add(g, trunkGeo(pts, 10, seed), softMat());
  // 4-6 horizontal cloud pads on short branches: the silhouette that says "Japan"
  const pads = 4 + Math.floor(rnd()*3);
  for (let i = 0; i < pads; i++){
    const t = .42 + i/(pads - 1)*.55, a = i*2.4 + rnd(), out = (1 - t)*2.4 + .5;
    const base = new THREE.Vector3(lean*t, H*t, 0), tip = new THREE.Vector3(base.x + Math.cos(a)*out, base.y + .25, Math.sin(a)*out);
    const br = [base, base.clone().lerp(tip, .5).add(new THREE.Vector3(0, .25, 0)), tip]; br.rad = .09;
    add(g, trunkGeo(br, 6, seed + i, 0), softMat());
    const w = 1.5 + (1 - t)*1.5, crown = cloudCrown({ rx: w, ry: .7, rz: w*.85, puffs: 10, puffR: .55 + w*.14, seed: seed*31 + i, flatBottom: .1, bend: .8 });
    paintSmooth(crown, (v, n) => tone3(PINE2.shade, PINE2.mid, PINE2.light, n.y*.45 + .45 + v.y*.25, n3(v.x*2, v.y*2, v.z*2 + seed)*.1));
    add(g, crown, sway(.05), [tip.x, tip.y + .15, tip.z]);
  }
  return g;
}

/* ============ N2 SAKURA (cherry blossom; petals fall in spring) ============ */
const SAKURA = { shade: C("#D98AA2"), mid: C("#F2B8C8"), light: C("#FFE7EE"), bark: C("#4B3536"), barkL: C("#7C5D5A") };
function buildSakura(seed = 1, H = 6, season = "spring"){
  const g = new THREE.Group(), rnd = rng(seed);
  const pts = [new THREE.Vector3(0, -.3, 0), new THREE.Vector3(.2, H*.28, .1), new THREE.Vector3(-.1, H*.5, 0)]; pts.rad = .42;
  add(g, trunkGeo(pts, 10, seed), softMat());
  // 5 limbs arching out, then one wide umbrella crown + 4 hanging lobes
  for (let i = 0; i < 5; i++){
    const a = i/5*6.28 + rnd()*.5, o = H*.42;
    const br = [new THREE.Vector3(-.1, H*.42, 0), new THREE.Vector3(Math.cos(a)*o*.5, H*.62, Math.sin(a)*o*.5), new THREE.Vector3(Math.cos(a)*o, H*.66, Math.sin(a)*o)]; br.rad = .2;
    add(g, trunkGeo(br, 7, seed + i), softMat());
  }
  const pal = season === "autumn" ? [C("#A5532E"), C("#D48443"), C("#EDBB6A")] : season === "summer" ? [C("#3F5E3A"), C("#5F8449"), C("#9DB86A")] : season === "winter" ? null : [SAKURA.shade, SAKURA.mid, SAKURA.light];
  if (pal){
    // wide umbrella crown + 5 lower lobes that droop over the limbs (one soft volume, many small puffs)
    const crown = cloudCrown({ rx: H*.62, ry: H*.26, rz: H*.58, puffs: 26, puffR: H*.12, seed: seed*7, flatBottom: .3, bend: .85 });
    const paint = (geo) => paintSmooth(geo, (v, n) => tone3(pal[0], pal[1], pal[2], n.y*.5 + .42 + v.y*.05, n3(v.x*1.8, v.y*1.8, v.z*1.8 + seed)*.16));
    add(g, paint(crown), sway(.05), [0, H*.82, 0]);
    for (let i = 0; i < 5; i++){ const a = i/5*6.28 + .3, lobe = cloudCrown({ rx: H*.2, ry: H*.12, rz: H*.2, puffs: 8, puffR: H*.07, seed: seed*11 + i, bend: .85 }); add(g, paint(lobe), sway(.06), [Math.cos(a)*H*.42, H*.66, Math.sin(a)*H*.42]); }
  } else {
    // winter: bare twigs + snow caps on limbs (snow added by patchGround in game)
    for (let i = 0; i < 9; i++){ const a = i*.7 + rnd(), r = H*.3 + rnd()*H*.15; const tw = [new THREE.Vector3(Math.cos(a)*r*.6, H*.68, Math.sin(a)*r*.6), new THREE.Vector3(Math.cos(a)*r, H*.82 + rnd(), Math.sin(a)*r)]; tw.rad = .04; add(g, trunkGeo(tw, 5, i), softMat()); }
  }
  return g;
}

/* ============ N3 MOMIJI (Japanese maple; layered fan crown, best in autumn) ============ */
function buildMomiji(seed = 1, H = 4.5, season = "autumn"){
  const g = new THREE.Group(), rnd = rng(seed);
  const pal = { spring: ["#7FA04E", "#A9C46A", "#D6E39A"], summer: ["#3C5E33", "#5C8443", "#93B266"], autumn: ["#A8352A", "#D9573B", "#F2A65A"], winter: null }[season];
  const pts = [new THREE.Vector3(0, -.2, 0), new THREE.Vector3(.3, H*.35, 0), new THREE.Vector3(.1, H*.55, .1)]; pts.rad = .16;
  add(g, trunkGeo(pts, 8, seed), softMat());
  if (!pal) return g;
  const P = pal.map(C);
  // 3 stacked flat tiers, slightly offset: the layered maple look, but soft
  for (let i = 0; i < 3; i++){
    const w = H*(.5 - i*.1), cr = cloudCrown({ rx: w, ry: H*.13, rz: w*.9, puffs: 9, puffR: w*.32, seed: seed*5 + i, flatBottom: .05, bend: .8 });
    paintSmooth(cr, (v, n) => tone3(P[0], P[1], P[2], n.y*.45 + .35 + i*.12, n3(v.x*1.5, v.y, v.z*1.5 + seed)*.15));
    add(g, cr, sway(.05), [(rnd() - .5)*.4, H*(.55 + i*.17), (rnd() - .5)*.4]);
  }
  return g;
}

/* ============ N4 SUGI (Japanese cedar; tall soft column for shrine avenues) ============ */
function buildSugi(seed = 1, H = 16){
  const g = new THREE.Group(), rnd = rng(seed);
  const pts = [new THREE.Vector3(0, -.4, 0), new THREE.Vector3(0, H*.5, 0), new THREE.Vector3((rnd() - .5)*.3, H, 0)]; pts.rad = .45;
  add(g, paintSmooth(trunkGeo(pts, 10, seed), (v) => mixC(C("#6A3F2C"), C("#9A6748"), n3(v.x*3, v.y*1.2, v.z*3)*.5 + .5)), softMat());
  const pal = [C("#22392B"), C("#35553C"), C("#5F7F4E")];
  for (let i = 0; i < 6; i++){
    const t = i/5, w = H*.14*(1 - t*.7) + .5;
    const cr = cloudCrown({ rx: w, ry: H*.09, rz: w, puffs: 7, puffR: w*.5, seed: seed*9 + i, flatBottom: .2 });
    paintSmooth(cr, (v, n) => tone3(pal[0], pal[1], pal[2], n.y*.4 + .35 + t*.15, n3(v.x, v.y, v.z)*.1));
    add(g, cr, sway(.04), [0, H*(.38 + t*.58), 0]);
  }
  return g;
}

/* ============ N5 BAMBOO CLUMP (culms sway; leaves are soft fans) ============ */
function buildBamboo(seed = 1, n = 9, H = 9){
  const g = new THREE.Group(), rnd = rng(seed), stem = [C("#6F8F4A"), C("#9DB866"), C("#C8D98F")];
  for (let i = 0; i < n; i++){
    const a = rnd()*6.28, r = rnd()*1.1, h = H*(.7 + rnd()*.4), x = Math.cos(a)*r, z = Math.sin(a)*r;
    const culm = rcyl(.075, .09, h, .03, 10);
    culm.translate(0, h/2, 0);
    // nodes = soft colour bands, not geometry ridges
    paintSmooth(culm, (v) => { const node = Math.abs(((v.y/.55) % 1) - .5) < .04; return node ? stem[2] : tone3(stem[0], stem[1], stem[2], .35 + v.y/h*.4, 0); });
    const m = add(g, culm, sway(.18), [x, -.1, z], [(rnd() - .5)*.12, 0, (rnd() - .5)*.12]);
    // leaf fans near the top: flat soft blobs, double sided
    for (let k = 0; k < 10; k++){
      const lf = blob(.55, SOFT.crownDetail, .2, 1.8, seed + i*7 + k); lf.scale(1.7, .12, .32);
      paintSmooth(lf, (v, nn) => tone3(C("#4E6E35"), C("#7A9A4C"), C("#B2C978"), nn.y*.4 + .5, 0));
      add(g, lf, sway(.25), [x + Math.cos(k*2.1)*.6, h*(.5 + k*.05), z + Math.sin(k*2.1)*.6], [0, -k*2.1 + rnd()*.4, -.25 - rnd()*.2]);
    }
  }
  return g;
}

/* ============ N6 MOCHI ROCKS (1 big + 2 medium + pebbles, half buried, mossy tops) ============ */
function buildMochiRocks(seed = 1, size = 1.6){
  const g = new THREE.Group(), rnd = rng(seed), stone = [C("#6F6B63"), C("#9C978C"), C("#C7C1B3")], moss = [C("#53693A"), C("#7C9450")];
  const pieces = [[0, 0, size], [size*.9, size*.3, size*.55], [-size*.7, size*.5, size*.45], [size*.4, -size*.9, size*.22], [-size*.3, -size*.8, size*.16]];
  for (const [x, z, s] of pieces){
    const geo = blob(s, 3, .22, .9/s, seed + x*3 + z); geo.scale(1, .68, 1);
    paintSmooth(geo, (v, n) => {
      const top = n.y > .5 ? Math.min(1, (n.y - .5)*2.2 + n3(v.x*2, v.y*2, v.z*2)*.4) : 0;
      return mixC(tone3(stone[0], stone[1], stone[2], n.y*.35 + .45, n3(v.x*1.3, v.y*1.3, v.z*1.3)*.2), mixC(moss[0], moss[1], n3(v.x*3, 0, v.z*3)*.5 + .5), top);
    });
    add(g, geo, softMat(), [x, s*.25 - s*.3, z], [0, rnd()*6.28, 0]);
  }
  return g;
}

/* ============ N7 AJISAI (hydrangea bush; rainy season, roadside) ============ */
function buildAjisai(seed = 1, hue = "blue"){ // 2.0 × 1.4 × 1.8 m
  const g = new THREE.Group(), rnd = rng(seed);
  const bush = cloudCrown({ rx: 1, ry: .7, rz: .9, puffs: 7, puffR: .45, seed, flatBottom: .3 });
  paintSmooth(bush, (v, n) => tone3(C("#355434"), C("#55794A"), C("#8CA866"), n.y*.4 + .45, 0));
  add(g, bush, sway(.03), [0, .6, 0]);
  const P = { blue: ["#4E6BC2", "#7F9BE6", "#C4D2F8"], pink: ["#C2658F", "#E893B8", "#F7D2E3"], violet: ["#7A5BC0", "#A98CE0", "#DCCFF5"] }[hue].map(C);
  for (let i = 0; i < 34; i++){
    const t = (i + .5)/34, phi = Math.acos(1 - t*1.2), th = i*2.39996;
    const ball = blob(.13 + rnd()*.04, 2, .14, 10, seed + i);
    const r = .88, a = th, y = .62 + Math.cos(phi)*.6;
    paintSmooth(ball, (v, n) => tone3(P[0], P[1], P[2], n.y*.5 + .5, n3(v.x*12, v.y*12, v.z*12)*.25));
    add(g, ball, softMat(), [Math.cos(a)*Math.sin(phi)*r, y, Math.sin(a)*Math.sin(phi)*r*.85]);
  }
  return g;
}

/* ============ N8 MOSSLING (original creature: a shy moss ball that follows you a little) ============ */
function buildMossling(seed = 1){
  const g = new THREE.Group();
  const body = blob(.32, 3, .08, 3, seed); body.scale(1, .82, 1);
  paintSmooth(body, (v, n) => tone3(C("#3F5A2F"), C("#6E8D45"), C("#A9C26E"), n.y*.5 + .45, n3(v.x*14, v.y*14, v.z*14)*.18));
  add(g, body, softMat(), [0, .26, 0]);
  // two sprout leaves on top (they droop when it rains, perk up in sun)
  for (const s of [-1, 1]){ const lf = blob(.12, 2, .1, 2, seed + s); lf.scale(.5, .12, 1.1); paintSmooth(lf, () => C("#9CC46A")); add(g, lf, sway(.12), [s*.06, .56, 0], [0, s*.6, s*.5]); }
  // dot eyes (the only "face"; no mouth): soft dark ovals
  for (const s of [-1, 1]){ const e = new THREE.SphereGeometry(.035, 12, 8); e.scale(1, 1.4, .5); add(g, e, softSolid("#2A2622", { rimStrength: 0 }), [s*.1, .32, -.29]); }
  return g;
}
