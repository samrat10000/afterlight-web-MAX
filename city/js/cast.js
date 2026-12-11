/* ============================================================
   AFTERLIGHT CAST (AC0) — soft-block figures built on the shared 18-bone rig.
   Kagari is built to his blueprint sheet (B01: 160 cm, head 38.6 x 28.4 x 28.5 cm, landmarks below).
   Everyone else uses the same landmark rules, blended toward adult proportions.
============================================================ */
const CAST = {};
/* landmarks from a skull-top height T (m) and an adult blend a (0 = Kagari's chibi build, 1 = adult) */
CAST.spec = (T, a, o = {}) => { const L = (k, ad) => TK.lerp(k, ad, a)*T;
  const chin = L(.7977, .845), shY = L(.724, .79), crotch = L(.38, .455), knee = L(.2236, .255), ankle = L(.1029, .075);
  const headH = T - chin, s = Object.assign({ h: T + (o.hairH || .1), chin, headH, headW: headH*TK.lerp(1.355, 1.2, a), headD: headH*TK.lerp(1, .98, a), shY, shX: L(.1395, .125), crotch, knee, ankle, hipX: L(.079, .066), armLen: L(.277, .335), skin: "#C08457" }, o);
  return s; };
CAST.kagariSpec = () => ({ h: 1.6, chin: 1.124, headH: .285, headW: .386, headD: .285, shY: 1.02, shX: .1965, crotch: .535, knee: .315, ankle: .145, hipX: .111, armLen: .39, skin: "#C08457" });
/* clothing helpers */
CAST.top = (c, col, o = {}) => { const s = c.o, y0 = o.hem ?? s.crotch + (s.shY - s.crotch)*.12, y1 = s.shY + .03*s.h/1.6, W = o.w || s.shX*2.25, D = o.d || W*.62;
  const keys = o.keys || [[0, W*(o.flare || 1.02), D*1.02], [.35, W*.98, D], [.75, W*1.0, D*.98], [.93, W*.9, D*.9], [1, W*.62, D*.72]];
  c.torso(o.colFn || col, { y0, y1, keys, n: o.n || 3.4, radial: 32, bot: o.open ? undefined : .004, top: .02, wt: o.skirt ? c.wSkirt() : undefined });
  c.topInfo = { y0, y1, W, D, keys }; return c; };
CAST.zAt = (c, y) => { const T = c.topInfo, t = Math.max(0, Math.min(1, (y - T.y0)/(T.y1 - T.y0))); let d = T.keys[0][2];
  for (let i = 1; i < T.keys.length; i++){ const a = T.keys[i - 1], b = T.keys[i]; if (t <= b[0]){ d = TK.lerp(a[2], b[2], (t - a[0])/(b[0] - a[0] || 1)); break; } d = b[2]; } return d/2; };
CAST.front = (c, y, w, h, t, col, o = {}) => { c.add(TK.at(TK.blk(w, h, t, o.r ?? .3), [o.x || 0, y, CAST.zAt(c, y) + t/2 - (o.sink ?? .004)], o.rot || null), col, c.wT()); return c; };
CAST.back = (c, y, w, h, t, col, o = {}) => { c.add(TK.at(TK.blk(w, h, t, o.r ?? .3), [o.x || 0, y, -CAST.zAt(c, y) - t/2 + (o.sink ?? .004)], o.rot || null), col, c.wT()); return c; };
CAST.neck = (c, col) => { const s = c.o, r = s.headW*.16; c.add(TK.loft([TK.ring(s.shY - .02, r*1.1, r, 2.6), TK.ring(s.chin + .03, r, r*.92, 2.6)], 16, {}), col || c.skin, v => v.y > s.shY + .03 ? [[BI.neck, 1]] : [[BI.chest, .5], [BI.neck, .5]]); return c; };
CAST.sleeves = (c, col, o = {}) => { const r0 = (o.r0 || .068)*c.o.h/1.6, r1 = (o.r1 || .058)*c.o.h/1.6;
  c.arms(o.t0 ?? 0, o.t1 ?? .86, r0, r1, o.colFn || col, { n: o.n || 3.2, N: 8, sz: o.sz || .95, cap: r0*.5 });
  if (o.cuff !== false) for (const s of [-1, 1]) c.add(TK.loft([TK.ring(c.aY - c.o.armLen*(o.t1 ?? .86) + .002, r1*1.06, r1*1.0, 3), TK.ring(c.aY - c.o.armLen*((o.t1 ?? .86) + .09), r1*.92, r1*.88, 3)].map(r => (r.c[0] = s*(c.o.shX + .012*.9), r)), 14, { bot: .002 }), o.cuffCol || col, c.wA(s));
  return c; };
CAST.pants = (c, col, o = {}) => { const s = c.o, r0 = (o.r0 || .095)*s.h/1.6, r1 = (o.r1 || .085)*s.h/1.6;
  c.torso(col, { y0: s.crotch - .03, y1: s.crotch + (s.shY - s.crotch)*.25, keys: [[0, s.hipX*2 + r0*1.6, r0*2.1], [1, s.hipX*2 + r0*1.7, r0*2.2]], n: 3.2, radial: 28, bot: .02, top: undefined, wt: c.wT() });
  c.legs(0, o.t1 ?? .97, r0, r1, col, { n: o.n || 3.3, N: 10, cap: .01 });
  if (o.cuffRoll) for (const side of [-1, 1]) c.add(TK.at(TK.blk(r1*2.15, .035*s.h/1.6, r1*2.15, .35), [side*s.hipX, TK.lerp(s.crotch, s.ankle, (o.t1 ?? .97) - .03), 0]), o.cuffRoll, c.wL(side));
  return c; };
CAST.mitts = (c, col) => c.hands(col);
/* a face with the defaults tuned for the block head; extras: blush, stubble, freckles */
CAST.face = (c, o = {}) => c.face(Object.assign({ brow: o.brow || c.hairCol }, o));

/* ---------------- KAGARI ISHIDA (B01, C01-C03, D01-D03, E01, F01-F03) ---------------- */
CAST.kagari = (o = {}) => {
  const c = new BChar(CAST.kagariSpec()); c.hairCol = "#3E302B";
  const hoodie = o.hoodie || "#4A4048", rib = "#3d343b", pant = "#5B5A3C", pantD = "#4E4C33", shoe = "#E8DCC6";
  c.skull({ r: .2, jaw: .1, chin: .06 });
  CAST.neck(c);
  // oversized hoodie: wide body, dropped shoulders, ribbed hem band, kangaroo pocket, lowered hood, two drawcords with square tips
  CAST.top(c, hoodie, { hem: .6, w: .468, d: .3, keys: [[0, .46, .29], [.3, .468, .3], [.72, .47, .3], [.92, .43, .27], [1, .3, .21]] });
  c.add(TK.loft([TK.ring(.555, .232, .146, 3.3), TK.ring(.61, .236, .149, 3.3)], 32, { bot: .004 }), rib, c.wT());
  CAST.front(c, .69, .3, .15, .025, hoodie, { r: .25 }); CAST.front(c, .7, .26, .012, .03, rib, { r: .4 }); // pocket + its top seam
  for (const s of [-1, 1]) CAST.front(c, .7, .012, .12, .032, rib, { x: s*.135, r: .4, rot: [0, 0, s*.35] });
  c.add(TK.tube([[-.12, 1.03, .06], [-.16, 1.05, -.05], [0, 1.06, -.125], [.16, 1.05, -.05], [.12, 1.03, .06]], q => [.04 + sn(q*PI)*.02, .032], 14, { seg: 24, n: 3 }), hoodie, c.wT()); // lowered hood
  c.add(TK.tube([[-.1, 1.06, -.03], [0, 1.085, -.135], [.1, 1.06, -.03]], q => [.028, .02], 10, { seg: 14, n: 3 }), rib, c.wT());
  for (const s of [-1, 1]){ c.add(TK.strip([[s*.045, 1.03, .14], [s*.05, .96, .155], [s*.052, .9, .158]], .009, .006, { seg: 8 }), "#d8cdbd", c.wT()); c.add(TK.at(TK.blk(.016, .022, .016, .3), [s*.052, .885, .158]), "#8b7f72", c.wT()); }
  CAST.sleeves(c, hoodie, { r0: .072, r1: .062, t1: .84, cuffCol: rib });
  c.hands(c.skin);
  // olive cargo pants: wide straight legs, bellows pockets with flaps, rolled cuffs
  CAST.pants(c, pant, { r0: .1, r1: .092, cuffRoll: pantD, t1: .985 });
  for (const s of [-1, 1]){ c.blockAt(s, "leg", .36, .1, .15, .05, pant, { dx: .045, dz: .08, r: .25 }); c.blockAt(s, "leg", .235, .105, .035, .055, pantD, { dx: .045, dz: .085, r: .3 }); c.blockAt(s, "leg", .36, .012, .13, .052, pantD, { dx: .045, dz: .083, r: .4 }); }
  c.shoes(shoe, { len: .323, ht: .15, w: .135, sole: "#d4c7ae", toe: "#efe5d2", laces: "#f6f0e4", stripe: "#d9ccb4" });
  // hair (H01 crown substrate, H02 grey-brown S forelock, H05-H12 rear tiers, side plates over the ears)
  const hc = "#3E302B", hd = "#33271f";
  c.clump([0, 1.5, -.1], [2.85, 1.55, 2.35], null, hc, { r: .38, taper: .86 });
  c.clump([0, 1.95, -.15], [2.3, .9, 2.0], [-.08, 0, 0], hc, { r: .42, taper: .7 });
  for (let i = 0; i < 6; i++) c.clump([0, .2 + i*.3, -1.08 - (i % 2)*.03], [2.65 + sn(i)*.1, .42, .55], [-.12 + i*.04, 0, (i % 2 ? .03 : -.03)], i % 2 ? hd : hc, { r: .4 });
  for (const s of [-1, 1]){ c.clump([s*1.22, .9, -.15], [.5, 1.3, 1.6], [0, 0, s*.12], hc, { r: .42, taper: .8 }); c.clump([s*1.05, .55, .3], [.35, .8, .7], [.1, 0, s*.2], hd, { r: .45, taper: .6 }); }
  for (let i = 0; i < 5; i++){ const x = -.85 + i*.42; c.clump([x, 1.05 + Math.abs(x)*.12, .95], [.62, .75, .55], [-.5, 0, -x*.25], i % 2 ? hd : hc, { r: .45, taper: .55 }); }
  c.swoop([[.95, 1.9, .7], [.55, 1.62, 1.05], [.05, 1.3, 1.2], [-.5, .98, 1.14], [-.95, .62, .98]], .62, .22, "#6E625C", { taper: .3, side: [0, 1, .35] });
  c.swoop([[1.1, 2.05, .3], [.6, 1.98, .75], [0, 1.72, 1.0], [-.6, 1.4, 1.02], [-1.1, 1.0, .8]], .55, .2, "#7a6e66", { taper: .35, side: [0, 1, .5] });
  c.swoop([[1.2, 1.5, .5], [.9, 1.2, .9], [.55, .95, 1.08]], .4, .18, "#4a3c35", { taper: .3, side: [0, 1, .3] });
  for (const sd of [-1, 1]) c.swoop([[sd*1.15, 1.7, -.2], [sd*1.4, 1.1, -.1], [sd*1.3, .4, .0], [sd*1.15, .0, .1]], .5, .22, sd > 0 ? hd : hc, { taper: .45, side: [0, 0, 1] });
  c.glasses("#8E2A2B", { y: .015, lw: .36, lh: .42, gap: .106, t: .063, z: .02 });
  CAST.face(c, { brow: "#2b211d", iris: "#3B2419", catch: "#FFF4E0", sclera: "#E9E5D7", glowEye: "#f3b665", lid: c.skin });
  // props
  c.prop("book", "handR", g => { const b = PROP.book({ tag: false }); b.rotation.set(PI/2, 0, PI/2); b.position.set(-.08, -.08, .1); g.add(b); g.userData.book = b; });
  c.prop("phone", "handR", g => { const p = PROP.phone("kagari"); p.position.set(-.01, -.09, .03); p.rotation.set(0, .3, 0); g.add(p); });
  return c.finish({ id: "kagari" });
};
/* ---------------- HARU ISHIDA (approved design 04): curly hair with a grey streak, red glasses, stubble, leather jacket ---------------- */
CAST.haru = () => { const s = CAST.spec(1.62, .85, { skin: "#B57A50", hairH: .14 }), c = new BChar(s); c.hairCol = "#2a221e";
  c.skull({ r: .17, jaw: .06, chin: .04 }); CAST.neck(c);
  c.add(TK.at(TK.blk(s.headW*.84, s.headH*.36, s.headD*.2, .4), [0, s.chin + s.headH*.17, s.headD*.42]), "#8d5c3c", BI.head); // stubble shadow
  CAST.top(c, "#c9c2b0", { hem: s.crotch + .06 });
  CAST.front(c, s.shY - .02, .14, .05, .03, "#b8b09c", { r: .4 }); // shirt collar
  // brown leather jacket, open front: two panels plus a back, collar, zip pockets
  const J = "#6b4430", Jd = "#56351f", jw = s.shX*2.45;
  c.torso((p) => Math.abs(p.x) < .035 && p.z > 0 ? "#c9c2b0" : (p.y < s.crotch + .12 ? Jd : J), { y0: s.crotch + .02, y1: s.shY + .035, keys: [[0, jw*1.02, jw*.64], [.5, jw, jw*.64], [.9, jw*.92, jw*.6], [1, jw*.66, jw*.48]], n: 3.3, radial: 32, bot: undefined, top: .02 });
  for (const sd of [-1, 1]){ c.add(TK.at(TK.blk(.1, .12, .03, .35), [sd*.09, s.shY + .02, .06], [.3, 0, sd*.5]), J, c.wT()); CAST.front(c, s.crotch + .2, .07, .012, .02, "#c9b08a", { x: sd*.1, r: .5, sink: -.004 }); }
  CAST.sleeves(c, J, { r0: .075, r1: .065, t1: .9, cuffCol: Jd });
  c.hands(c.skin);
  CAST.pants(c, "#5B5A3C", { r0: .085, r1: .078 });
  for (const sd of [-1, 1]) c.blockAt(sd, "leg", .38, .04, .13, .11, "#4E4C33", { dx: .075 });
  c.shoes("#e4d9c2", { len: .3, ht: .13, w: .12, boot: .07, sole: "#5a4a3a" });
  // curly hair: a mass of small rounded blocks, a grey streak over the right temple
  c.clump([0, 1.35, -.15], [2.25, 1.0, 2.25], null, c.hairCol, { r: .45 });
  for (let i = 0; i < 26; i++){ const a = i*2.4, r = .65 + (i % 3)*.18, x = cs(a)*r, z = sn(a)*r*.9 - .15, y = 1.55 + (i % 4)*.1 - Math.abs(x)*.15;
    c.clump([x, y, z], [.6, .55, .6], [sn(i)*.4, a, cs(i)*.3], (x < -.45 && z > -.2 && y > 1.5) ? "#8a837d" : (i % 3 ? "#2a221e" : "#3a2f28"), { r: .48 }); }
  for (let i = 0; i < 10; i++){ const x = -1 + i*.22; c.clump([x, 1.05 + (i % 2)*.12, .88 - Math.abs(x)*.2], [.38, .45, .4], [.3, 0, sn(i)*.4], i < 3 ? "#8a837d" : "#2a221e", { r: .48 }); }
  for (const sd of [-1, 1]) c.clump([sd*1.08, .55, -.25], [.3, .9, 1.1], null, c.hairCol, { r: .45 });
  c.glasses("#8E2A2B", { y: .03, lw: .34, lh: .36, gap: .1, t: .06 });
  CAST.face(c, { brow: "#231b17", iris: "#2e1d14", ex: .44, eh: .38, my: -.6 });
  return c.finish({ id: "haru" }); };

/* ---------------- KADE (approved design 03): Halcyon leader, blond block hair, white jacket, gold trim, winged back emblem, B badge ---------------- */
CAST.kade = () => { const s = CAST.spec(1.66, 1, { skin: "#d9a982", hairH: .16 }), c = new BChar(s); c.hairCol = "#d9b45a";
  c.skull({ r: .15, jaw: .1, chin: .05 }); CAST.neck(c);
  const W = "#ece6d6", G = "#c9a54a";
  CAST.top(c, (p) => (Math.abs(p.x) < .02 && p.z > 0 ? G : W), { hem: s.crotch - .01, w: s.shX*2.4 });
  CAST.front(c, s.shY - .005, .12, .06, .03, "#1c1a1e", { r: .4 }); // black inner collar
  c.add(TK.loft([TK.ring(s.crotch - .02, s.shX*1.2, s.shX*.78, 3.4), TK.ring(s.crotch + .02, s.shX*1.21, s.shX*.79, 3.4)], 32, {}), G, c.wT()); // gold hem trim
  for (const sd of [-1, 1]) c.add(TK.at(TK.blk(.13, .1, .04, .35), [sd*.1, s.shY + .015, .045], [.35, 0, sd*.55]), W, c.wT());
  CAST.sleeves(c, W, { r0: .075, r1: .064, t1: .9, cuffCol: G });
  for (const sd of [-1, 1]) c.blockAt(sd, "arm", .12, .03, .1, .14, G, { dx: .065 }); // shoulder bars
  c.hands("#efe9dd");
  CAST.pants(c, "#2a2a30", { r0: .085, r1: .076 });
  c.shoes("#e4d9c2", { len: .31, ht: .13, w: .12, boot: .1, sole: "#3a3530", laces: "#c9a54a" });
  // blond chunky block hair swept up and back
  c.clump([0, 1.3, -.2], [2.3, .9, 2.2], null, c.hairCol, { r: .42 });
  for (let i = 0; i < 7; i++){ const x = -.9 + i*.3; c.clump([x, 1.55 + sn(i*1.7)*.08, .5 - (i % 2)*.35], [.55, 1.1, .75], [-.75, 0, -x*.35], i % 2 ? "#cfa64a" : "#e3c06a", { r: .42, taper: .45 }); }
  for (let i = 0; i < 5; i++){ const x = -.7 + i*.35; c.clump([x, 1.2, -.95], [.6, .9, .7], [.6, 0, -x*.2], "#cfa64a", { r: .42, taper: .5 }); }
  for (const sd of [-1, 1]) c.clump([sd*1.1, .75, -.2], [.32, .75, 1.2], [0, 0, sd*.1], "#c79e45", { r: .45 });
  CAST.face(c, { brow: "#b38a3c", iris: "#3a4a5a", ex: .42, eh: .34, ih: .8, by: .44, bw: .36, my: -.6, lip: "#7a4a3a" });
  // emblem + badge as separate meshes on the chest bone
  c.extras.push({ bone: "chest", g: (() => { const g = new THREE.Group(), b = PROP.badge("B"); b.position.set(-.08, s.shY - .1, CAST.zAt(c, s.shY - .1) + .004); b.scale.setScalar(.9); g.add(b);
    const wing = TK.model([...[-1, 1].flatMap(sd => [0, 1, 2, 3].map(i => [TK.at(TK.blk(.11 - i*.018, .022, .01, .4), [sd*(.07 + i*.025), s.shY - .1 - i*.026, 0], [0, 0, sd*(.35 - i*.1)]), "#c9a54a", "m"]))]);
    wing.position.z = -CAST.zAt(c, s.shY - .14) - .004; wing.rotation.y = PI; g.add(wing); const cr = PROP.crest(.075); cr.rotation.y = PI; cr.position.set(0, s.shY - .14, -CAST.zAt(c, s.shY - .14) - .012); g.add(cr); return g; })() });
  c.prop("keys", "handR", g => { const k = PROP.keys(); k.position.set(0, -.09, .03); g.add(k); });
  c.prop("flashlight", "handR", g => { const f = PROP.flashlight(); f.rotation.x = -PI/2; f.position.set(0, -.08, .02); g.add(f); });
  return c.finish({ id: "kade" }); };

/* ---------------- MINA ISHIDA (approved design 05): brown block bob with a yellow clip, navy denim coat, brass buttons, yellow rain boots ---------------- */
CAST.mina = () => { const s = CAST.spec(1.34, .2, { hairH: .14 }), c = new BChar(s); c.hairCol = "#5a3b2a";
  c.skull({ r: .22, jaw: .12, chin: .07, cheek: .03 }); CAST.neck(c);
  const N = "#2c3a5c", Nd = "#24304c";
  CAST.top(c, (p) => (Math.sin(p.y*700) > .85 ? Nd : N), { hem: s.crotch - .06, w: s.shX*2.3, skirt: true, keys: [[0, s.shX*2.6, s.shX*1.5], [.35, s.shX*2.35, s.shX*1.4], [.8, s.shX*2.3, s.shX*1.4], [.94, s.shX*2.1, s.shX*1.28], [1, s.shX*1.4, s.shX*.95]] });
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) CAST.front(c, s.shY - .07 - i*.085, .022, .022, .012, "#c4973e", { x: sd*.045, r: .5, sink: -.002 });
  CAST.front(c, s.shY - .005, .13, .05, .025, "#efe6d2", { r: .4 }); // cream shirt collar
  for (const sd of [-1, 1]) c.add(TK.at(TK.blk(.11, .08, .03, .35), [sd*.075, s.shY + .012, .05], [.35, 0, sd*.55]), N, c.wT());
  CAST.sleeves(c, N, { r0: .062, r1: .055, t1: .9, cuffCol: Nd });
  c.hands(c.skin);
  c.torso("#26314d", { y0: s.knee + .03, y1: s.crotch - .05, keys: [[0, s.hipX*2 + .2, .2], [1, s.hipX*2 + .17, .17]], n: 3, radial: 28, bot: .004, wt: c.wSkirt() }); // skirt under the coat
  c.legs(0, .7, .05, .045, c.skin, { n: 2.6, N: 8 });
  c.legs(.66, .98, .07, .07, "#f0c030", { n: 3, N: 4 }); // yellow rain boots
  c.shoes("#f0c030", { len: .25, ht: .1, w: .11, sole: "#b88a20", tongue: false });
  // crossbody bag on a yellow strap
  c.add(TK.strip([[s.shX*.8, s.shY + .01, .1], [0, s.shY - .12, CAST.zAt(c, s.shY - .12) + .01], [-s.shX*1.05, s.crotch + .1, .06]], .022, .006, { seg: 14 }), "#f2c230", c.wT());
  c.add(TK.at(TK.blk(.15, .12, .06, .3), [-s.shX*1.1, s.crotch + .04, .04]), "#7a5236", c.wT()); c.add(TK.at(TK.blk(.15, .05, .062, .3), [-s.shX*1.1, s.crotch + .085, .045]), "#6a4630", c.wT());
  // shoulder-length block bob, blunt fringe, yellow clip
  c.clump([0, 1.3, -.12], [2.7, 1.25, 2.4], null, c.hairCol, { r: .42 });
  for (const sd of [-1, 1]){ c.clump([sd*1.18, .2, -.1], [.62, 2.0, 1.9], [0, 0, sd*.05], c.hairCol, { r: .38 }); c.clump([sd*1.05, -.7, -.25], [.7, .45, 1.6], null, "#4e3324", { r: .45 }); }
  c.clump([0, .1, -1.12], [2.5, 2.0, .55], null, "#4e3324", { r: .38 }); c.clump([0, -.75, -1.0], [2.3, .5, .7], null, c.hairCol, { r: .45 });
  for (let i = 0; i < 5; i++){ const x = -.8 + i*.4; c.clump([x, .95, .97], [.46, .6, .32], [-.2, 0, 0], i % 2 ? "#4e3324" : c.hairCol, { r: .4 }); }
  c.clump([.72, 1.2, .82], [.42, .14, .16], [0, 0, -.35], "#f2c230", { r: .45 });
  CAST.face(c, { brow: "#3a261b", iris: "#3a2418", ex: .44, ew: .4, eh: .48, ih: .9, my: -.62, mw: .32, lip: "#8a4a3a" });
  c.prop("telescope", "handR", g => { const t = PROP.telescope(); t.rotation.x = -PI/2; t.position.set(0, -.07, .06); g.add(t); });
  c.prop("phone", "handR", g => { const p = PROP.phone("mina"); p.position.set(-.01, -.08, .03); g.add(p); });
  return c.finish({ id: "mina" }); };

/* ---------------- NIA (approved design 06): dark block locs, gold hoop, olive hooded jacket with grey reflective stripes ---------------- */
CAST.nia = () => { const s = CAST.spec(1.56, .8, { skin: "#8a5a3c", hairH: .2 }), c = new BChar(s); c.hairCol = "#1f1a18";
  c.skull({ r: .17, jaw: .1, chin: .06 }); CAST.neck(c);
  const O = "#5d6240", Od = "#4c5034", R = "#a9adb0";
  CAST.top(c, O, { hem: s.crotch - .02, w: s.shX*2.35 });
  c.add(TK.tube([[-.11, s.shY + .03, .04], [-.14, s.shY + .06, -.07], [0, s.shY + .08, -.15], [.14, s.shY + .06, -.07], [.11, s.shY + .03, .04]], q => [.045 + sn(q*PI)*.02, .03], 14, { seg: 22, n: 3 }), O, c.wT());
  CAST.front(c, s.shY - .2, .012, .36, .018, Od, { r: .45, sink: -.002 }); // zip line
  CAST.sleeves(c, O, { r0: .068, r1: .058, t1: .9, cuffCol: Od });
  for (const sd of [-1, 1]) for (const t of [.3, .62]) c.add(TK.loft([TK.ring(c.aY - c.o.armLen*t, .0715, .068, 3.2), TK.ring(c.aY - c.o.armLen*(t + .05), .07, .066, 3.2)].map(r => (r.c[0] = sd*(s.shX + .012*t), r)), 16, {}), R, c.wA(sd));
  c.hands(c.skin);
  CAST.pants(c, "#2f2f2a", { r0: .08, r1: .07 });
  c.shoes("#3a3430", { len: .29, ht: .12, w: .115, boot: .08, sole: "#1e1a18" });
  // locs: rounded strands from a crown, tied back
  c.clump([0, 1.3, -.1], [2.3, .95, 2.25], null, c.hairCol, { r: .45 });
  for (let i = 0; i < 16; i++){ const a = -PI*.95 + i/15*PI*.9, x = cs(a)*1.05, z = sn(a)*1.0 - .1; c.swoop([[x*.9, 1.55, z*.9], [x, 1.0, z - .1], [x*1.05, .2, z - .3], [x*1.0, -.5 - (i % 3)*.2, z - .35]], .22, .2, i % 3 ? "#1f1a18" : "#2c2420", { n: 2.4, taper: .7 }); }
  for (let i = 0; i < 5; i++){ const x = -.7 + i*.35; c.clump([x, 1.1, .9], [.3, .55, .3], [-.3, 0, 0], c.hairCol, { r: .48 }); }
  c.add(TK.at(new THREE.TorusGeometry(.022, .004, 8, 20), c.hp(-1.03, -.25, .05), [0, PI/2, 0]), "#d4a83c", BI.head);
  CAST.face(c, { brow: "#151110", iris: "#24150e", ex: .42, eh: .36, ih: .82, my: -.6, lip: "#5a2f25", sclera: "#ece6da" });
  c.prop("flashlight", "handR", g => { const f = PROP.flashlight(); f.rotation.x = -PI/2; f.position.set(0, -.08, .02); g.add(f); });
  return c.finish({ id: "nia" }); };

/* ---------------- DIRECTOR SUGI (approved design 07): grey block hair, black glasses, turtleneck, long herringbone coat, lanyard, clipboard ---------------- */
CAST.sugi = () => { const s = CAST.spec(1.6, .95, { skin: "#cf9f78", hairH: .1 }), c = new BChar(s); c.hairCol = "#8f8c88";
  c.skull({ r: .15, jaw: .08, chin: .05 }); CAST.neck(c, "#1a1a1d");
  CAST.top(c, "#1a1a1d", { hem: s.crotch + .04 });
  const herring = p => ((Math.floor(p.y*70) % 2 === 0) !== ((p.x*90 + (Math.floor(p.y*70) % 2 ? p.y*90 : -p.y*90)) % 2 < 1) ? "#6b5240" : "#5e4636");
  c.torso(herring, { y0: s.knee - .02, y1: s.shY + .035, keys: [[0, s.shX*2.7, s.shX*1.55], [.4, s.shX*2.55, s.shX*1.5], [.75, s.shX*2.45, s.shX*1.5], [.93, s.shX*2.3, s.shX*1.42], [1, s.shX*1.6, s.shX*1.1]], n: 3.3, radial: 32, top: .02, wt: c.wSkirt() });
  for (const sd of [-1, 1]){ c.add(TK.at(TK.blk(.1, .22, .03, .3), [sd*.08, s.shY - .07, .1], [.12, 0, sd*.35]), "#5e4636", c.wT()); }
  CAST.sleeves(c, herring, { r0: .072, r1: .064, t1: .92, cuffCol: "#5e4636" });
  c.hands(c.skin);
  CAST.pants(c, "#2a2826", { r0: .07, r1: .066 });
  c.shoes("#4a3426", { len: .29, ht: .1, w: .11, sole: "#2a1d15", tongue: false });
  c.clump([0, 1.18, -.08], [2.2, .62, 2.2], null, c.hairCol, { r: .3 });
  for (let i = 0; i < 4; i++) c.clump([-.6 + i*.4, 1.12, .8], [.5, .42, .5], [-.2, 0, 0], i % 2 ? "#7f7c78" : "#9a9792", { r: .35 });
  for (const sd of [-1, 1]) c.clump([sd*1.05, .45, -.25], [.28, .9, 1.2], null, "#7f7c78", { r: .4 });
  c.clump([0, .3, -1.05], [2.1, 1.3, .3], null, c.hairCol, { r: .35 });
  c.glasses("#151515", { y: .04, lw: .33, lh: .26, gap: .1, t: .05 });
  CAST.face(c, { brow: "#5f5c58", iris: "#2a1e18", ex: .42, eh: .3, ih: .78, by: .42, bt: .08, my: -.6, mw: .34, lip: "#7a4b3a" });
  c.add(TK.strip([[-.07, s.shY + .02, .08], [-.04, s.shY - .12, CAST.zAt(c, s.shY - .12) + .005], [0, s.shY - .2, CAST.zAt(c, s.shY - .2) + .008]], .016, .003, { seg: 10 }), "#2d4f8a", c.wT());
  c.add(TK.strip([[.07, s.shY + .02, .08], [.04, s.shY - .12, CAST.zAt(c, s.shY - .12) + .005], [0, s.shY - .2, CAST.zAt(c, s.shY - .2) + .008]], .016, .003, { seg: 10 }), "#2d4f8a", c.wT());
  CAST.front(c, s.shY - .26, .07, .1, .006, "#f2efe8", { r: .2, sink: -.006 });
  c.prop("clipboard", "handL", g => { const b = PROP.clipboard(); b.rotation.set(-.4, PI*.92, 0); b.position.set(.04, -.12, .08); b.scale.setScalar(.9); g.add(b); });
  return c.finish({ id: "sugi" }); };

/* ---------------- CROWD KIT (approved design 08): faceless base body, swappable heads, hair and outfits ---------------- */
CAST.crowd = (kind) => { const tall = { halcyonA: 1.62, halcyonB: 1.6, varsity: 1.5, striped: 1.46, laundry: 1.5, base: 1.55, suit: 1.64, worker: 1.62, elder: 1.48, apron: 1.52 }[kind];
  const s = CAST.spec(tall, kind === "varsity" || kind === "striped" ? .5 : .85, { skin: { halcyonB: "#9a6a48", varsity: "#c59573", striped: "#d6a884", laundry: "#b98a66", base: "#b8b0a6", suit: "#c9966f", worker: "#a8714c", elder: "#c08a68", apron: "#d0a07c" }[kind] || "#c08457", hairH: .12 });
  const c = new BChar(s); const face = kind !== "base" && kind !== "halcyonA";
  c.hairCol = { halcyonB: "#201a17", varsity: "#3a2a20", striped: "#6e4a30", laundry: "#47403c", suit: "#1c1816", worker: "#2a221d", elder: "#a8a49e", apron: "#3d2a1f" }[kind] || "#2b2420";
  c.skull({ r: kind === "base" ? .3 : .18, jaw: .1, chin: .05, ears: kind !== "base", nose: kind !== "base" }); CAST.neck(c);
  if (kind === "halcyonA" || kind === "halcyonB"){ // white padded suit with quilted bands, gold details, sunrise patch
    const Wh = "#e9e7e1", q = p => (Math.sin(p.y*90) > .82 ? "#d6d3cb" : Wh);
    CAST.top(c, q, { hem: s.crotch - .03, w: s.shX*2.5, keys: [[0, s.shX*2.6, s.shX*1.7], [.5, s.shX*2.62, s.shX*1.72], [.9, s.shX*2.45, s.shX*1.6], [1, s.shX*1.7, s.shX*1.2]] });
    CAST.front(c, s.shY - .005, .16, .08, .04, Wh, { r: .4 });
    CAST.sleeves(c, q, { r0: .08, r1: .07, t1: .9, cuffCol: "#c9a54a" }); c.hands("#2a2a2e");
    CAST.pants(c, q, { r0: .095, r1: .088 }); c.shoes("#2a2a2e", { len: .3, ht: .13, w: .125, boot: .1, sole: "#141414" });
    c.extras.push({ bone: "chest", g: (() => { const g = new THREE.Group(), cr = PROP.crest(.07); cr.position.set(-.08, s.shY - .1, CAST.zAt(c, s.shY - .1) + .01); g.add(cr); return g; })() });
    if (kind === "halcyonA"){ // helmet with a dark visor and gold ear pieces
      const hh = c.head; c.add(TK.at(TK.blk(hh.w*1.16, hh.h*1.18, hh.d*1.16, .38), [0, hh.c[1] + hh.h*.04, 0]), Wh, BI.head);
      c.add(TK.at(TK.blk(hh.w*.98, hh.h*.42, .03, .4, { bend: .02 }), [0, hh.c[1] + hh.h*.02, hh.d*.585]), "#1d2530", BI.head);
      for (const sd of [-1, 1]) c.add(TK.at(TK.blk(.03, hh.h*.36, hh.d*.38, .4), [sd*hh.w*.59, hh.c[1], 0]), "#c9a54a", BI.head);
      c.add(TK.at(TK.blk(hh.w*.3, .025, hh.d*.8, .4), [0, hh.c[1] + hh.h*.62, -.01]), "#c9a54a", BI.head);
    } else { c.clump([0, 1.25, -.1], [2.3, .9, 2.25], null, c.hairCol, { r: .45 }); for (let i = 0; i < 18; i++){ const a = i*2.4, r = .6 + (i % 3)*.2; c.clump([cs(a)*r, 1.5 + (i % 3)*.08, sn(a)*r*.9 - .1], [.55, .5, .55], [i, a, 0], i % 2 ? "#201a17" : "#2d2520", { r: .48 }); } }
  } else if (kind === "varsity"){ const M = "#6a1e2a", Cr = "#e9e0cc";
    CAST.top(c, M, { hem: s.crotch - .01 }); c.add(TK.loft([TK.ring(s.crotch - .02, s.shX*1.16, s.shX*.73, 3.4), TK.ring(s.crotch + .025, s.shX*1.17, s.shX*.74, 3.4)], 30, {}), (p) => (Math.sin(p.y*300) > 0 ? M : Cr), c.wT());
    CAST.front(c, s.shY - .005, .13, .05, .03, (p) => (Math.sin(p.y*500) > 0 ? M : Cr), { r: .4 });
    const m = TK.model([[TK.at(TK.blk(.022, .09, .01, .3), [-.03, 0, 0], [0, 0, 0]), Cr], [TK.at(TK.blk(.022, .09, .01, .3), [.03, 0, 0]), Cr], [TK.at(TK.blk(.02, .06, .01, .3), [-.012, .01, .001], [0, 0, .5]), Cr], [TK.at(TK.blk(.02, .06, .01, .3), [.012, .01, .001], [0, 0, -.5]), Cr]]);
    m.position.set(-.08, s.shY - .12, CAST.zAt(c, s.shY - .12) + .004); const mg = new THREE.Group(); mg.add(m); c.extras.push({ bone: "chest", g: mg });
    CAST.sleeves(c, Cr, { cuffCol: M }); c.hands(c.skin); CAST.pants(c, "#3a4a66", { r0: .08, r1: .072 }); c.shoes("#f2f0ea", { len: .28, ht: .11, w: .11, stripe: "#6a1e2a", laces: "#fff" });
    c.clump([0, 1.3, -.1], [2.4, 1.0, 2.3], null, c.hairCol, { r: .42 }); for (let i = 0; i < 6; i++) c.clump([-.9 + i*.36, 1.15, .85], [.5, .65, .4], [-.3, 0, sn(i)*.2], c.hairCol, { r: .45, taper: .6 });
    for (const sd of [-1, 1]) c.clump([sd*1.12, .6, -.1], [.35, .9, 1.4], null, c.hairCol, { r: .45 });
  } else if (kind === "striped"){ const st = p => (Math.floor((p.y - s.crotch)*30) % 2 ? "#3f5a7a" : "#d8cbb0");
    CAST.top(c, st, { hem: s.crotch - .02 }); CAST.front(c, s.shY + .005, .14, .04, .03, "#3f5a7a", { r: .45 });
    CAST.sleeves(c, st, { cuffCol: "#3f5a7a" }); c.hands(c.skin); CAST.pants(c, "#b9a582", { r0: .08, r1: .07 }); c.shoes("#4a4a50", { len: .27, ht: .1, w: .11, stripe: "#f2f0ea" });
    c.clump([0, 1.3, -.1], [2.5, 1.0, 2.35], null, c.hairCol, { r: .42 }); for (const sd of [-1, 1]) c.clump([sd*1.1, .35, -.1], [.5, 1.5, 1.6], null, c.hairCol, { r: .42 }); c.clump([0, .35, -1.05], [2.3, 1.5, .5], null, c.hairCol, { r: .4 });
    for (let i = 0; i < 4; i++) c.clump([-.6 + i*.4, 1.0, .92], [.48, .5, .3], [-.2, 0, 0], c.hairCol, { r: .45 });
    c.prop("phone", "handR", g => { const p = PROP.phone("generic"); p.position.set(-.01, -.09, .03); g.add(p); });
  } else if (kind === "laundry"){ const Kc = "#8b6f5a", knit = p => (Math.sin(p.x*400)*Math.sin(p.y*400) > .3 ? "#7e6350" : Kc);
    CAST.top(c, "#d7cdbd", { hem: s.crotch }); c.torso(knit, { y0: s.crotch - .02, y1: s.shY + .03, keys: [[0, s.shX*2.45, s.shX*1.5], [.5, s.shX*2.4, s.shX*1.5], [.9, s.shX*2.3, s.shX*1.45], [1, s.shX*1.65, s.shX*1.1]], n: 3.3, radial: 30, top: .02 });
    CAST.sleeves(c, knit, { r0: .07, r1: .062, t1: .88, cuffCol: "#6e5544" }); c.hands(c.skin); CAST.pants(c, "#3c3a40", { r0: .078, r1: .07 }); c.shoes("#2c2a28", { len: .27, ht: .09, w: .11 });
    c.clump([0, 1.2, -.15], [2.2, .7, 2.2], null, c.hairCol, { r: .4 }); c.clump([0, 1.5, -.85], [.9, .7, .7], null, "#5a524e", { r: .45 }); for (let i = 0; i < 4; i++) c.clump([-.6 + i*.4, 1.05, .85], [.5, .4, .4], [-.3, 0, 0], c.hairCol, { r: .4 });
    c.prop("remote", "handR", g => { const r = PROP.remote(); r.rotation.x = -PI/2*.9; r.position.set(0, -.08, .04); g.add(r); });
  } else if (kind === "suit"){ // office worker on the way to the station: charcoal suit, white shirt, narrow tie
    const Ch = "#2e3036", sh = "#ecebe6", vee = p => (Math.abs(p.x) < (p.y - (s.shY - .2))*.55 && p.z > 0 && p.y > s.shY - .2 ? sh : (Math.sin(p.x*260) > .96 ? "#3a3c43" : Ch));
    CAST.top(c, vee, { hem: s.crotch - .05 }); CAST.front(c, s.shY - .1, .028, .17, .012, "#5a2a30", { r: .3 }); CAST.front(c, s.shY - .015, .05, .03, .012, "#5a2a30", { r: .3 });
    CAST.sleeves(c, Ch, { cuffCol: sh }); c.hands(c.skin); CAST.pants(c, Ch, { r0: .078, r1: .07 }); c.shoes("#141210", { len: .29, ht: .09, w: .11, tongue: false, sole: "#0c0b0a" });
    c.clump([0, 1.28, -.1], [2.3, .85, 2.25], null, c.hairCol, { r: .4 }); c.clump([.3, 1.05, .8], [1.4, .45, .45], [-.2, 0, -.15], c.hairCol, { r: .4 });
    for (const sd of [-1, 1]) c.clump([sd*1.08, .75, -.15], [.3, .6, 1.2], null, c.hairCol, { r: .4 });
    c.prop("bag", "handR", g => { const b = TK.model([[TK.blk(.34, .25, .08, .2), "#1d1a17", "s"], [TK.at(TK.blk(.1, .04, .02, .4), [0, .14, 0]), "#1d1a17"], [TK.at(TK.blk(.04, .02, .084, .3), [.1, .06, 0]), "#a8924e"]]); b.position.set(0, -.2, 0); g.add(b); }, { always: true });
  } else if (kind === "worker"){ // rail crew: navy work jacket with a reflective band, khaki trousers, boots, cap
    const Nv = "#24304a", band = p => (Math.abs(p.y - (s.shY - .2)) < .018 ? "#c8cfb4" : (Math.sin(p.y*120 + p.x*40) > .97 ? "#1d283f" : Nv));
    CAST.top(c, band, { hem: s.crotch - .02 }); CAST.front(c, s.shY - .06, .02, .3, .02, "#9aa0a8", { r: .2 });
    CAST.sleeves(c, Nv, { cuffCol: "#1a2236" }); c.hands("#3a3226"); CAST.pants(c, p => (Math.sin(p.y*70) > .95 ? "#86795c" : "#948664"), { r0: .085, r1: .078 });
    c.shoes("#3a2c20", { len: .3, ht: .14, w: .12, boot: .09, sole: "#1a1410" });
    const hh = c.head; c.add(TK.at(TK.blk(hh.w*1.08, hh.h*.42, hh.d*1.08, .45), [0, hh.c[1] + hh.h*.42, -.005]), Nv, BI.head);
    c.add(TK.at(TK.blk(hh.w*.9, .018, hh.d*.42, .3), [0, hh.c[1] + hh.h*.25, hh.d*.62]), "#1a2236", BI.head);
    for (const sd of [-1, 1]) c.clump([sd*1.08, .55, -.2], [.3, .45, 1.0], null, c.hairCol, { r: .4 });
  } else if (kind === "elder"){ // a neighbour from the hill houses: beige quilted jacket, grey slacks, cane
    const Be = "#bfae8c", qj = p => (Math.sin(p.y*70) > .85 ? "#ab9a78" : Be);
    CAST.top(c, qj, { hem: s.crotch - .04, keys: [[0, s.shX*2.5, s.shX*1.7], [.5, s.shX*2.45, s.shX*1.68], [.9, s.shX*2.3, s.shX*1.62], [1, s.shX*1.6, s.shX*1.2]] });
    CAST.front(c, s.shY - .005, .15, .05, .035, "#a89676", { r: .4 });
    CAST.sleeves(c, qj, { r0: .075, r1: .066, t1: .9, cuffCol: "#9d8b6b" }); c.hands(c.skin); CAST.pants(c, "#6c6a68", { r0: .08, r1: .074 }); c.shoes("#3d2f26", { len: .27, ht: .1, w: .115, tongue: false });
    c.clump([0, 1.05, -.25], [2.2, .7, 2.0], null, c.hairCol, { r: .5 }); for (const sd of [-1, 1]) c.clump([sd*1.08, .7, -.15], [.32, .65, 1.2], null, c.hairCol, { r: .45 });
    c.prop("cane", "handR", g => { const k = TK.model([[TK.at(new THREE.CylinderGeometry(.012, .014, .7, 6), [0, -.35, 0]), "#4a3424"], [TK.at(new THREE.TorusGeometry(.04, .012, 5, 8, Math.PI), [.04, 0, 0]), "#4a3424"], [TK.at(new THREE.CylinderGeometry(.015, .015, .03, 6), [0, -.7, 0]), "#1a1a1a"]]); k.position.set(0, 0, .02); g.add(k); }, { always: true });
  } else if (kind === "apron"){ // corner store clerk: striped shirt, dark canvas apron, rolled sleeves, headband
    const St = p => (Math.floor(p.x*60) % 2 ? "#e4e1da" : "#9fb2c4"), Ap = "#2f3b33", ap = p => (p.z > 0 && Math.abs(p.x) < s.shX*.85 && p.y < s.shY - .04 ? (Math.abs(p.y - (s.shY - .32)) < .01 ? "#c2b28a" : Ap) : St(p));
    CAST.top(c, ap, { hem: s.crotch - .01 }); CAST.front(c, s.crotch - .14, s.shX*1.7, .32, .012, Ap, { r: .1 }); CAST.front(c, s.shY - .32, .14, .08, .014, "#26302a", { r: .3 });
    CAST.sleeves(c, St, { t1: .7, cuffCol: "#e4e1da" }); c.hands(c.skin); CAST.pants(c, "#2b2a2c", { r0: .078, r1: .07 }); c.shoes("#e6e2da", { len: .27, ht: .1, w: .11, stripe: "#2f3b33" });
    c.clump([0, 1.28, -.12], [2.35, .95, 2.3], null, c.hairCol, { r: .42 }); c.clump([0, .1, -1.1], [.8, .9, .6], null, c.hairCol, { r: .45 });
    const hh = c.head; c.add(TK.at(TK.blk(hh.w*1.12, .035, hh.d*1.12, .48), [0, hh.c[1] + hh.h*.36, -.01]), "#b33a2e", BI.head);
  } else { // the faceless base body: a clean mannequin for the crowd kit
    const B = "#b8b0a6"; CAST.top(c, B, { hem: s.crotch - .02 }); CAST.sleeves(c, B, { cuff: false, t1: .95 }); c.hands(B); CAST.pants(c, B, { r0: .075, r1: .065 }); c.shoes("#a39b91", { len: .27, ht: .1, w: .11, tongue: false });
    for (const y of [s.shY - .02, s.crotch + .02]) c.add(TK.loft([TK.ring(y, s.shX*1.13, s.shX*.71, 3.4), TK.ring(y + .006, s.shX*1.13, s.shX*.71, 3.4)], 30, {}), "#8e867c", c.wT());
  }
  if (face) CAST.face(c, { brow: c.hairCol, ex: .43, eh: .36, ih: .84, my: -.6, iris: "#2a1c14" });
  return c.finish({ id: kind }); };
