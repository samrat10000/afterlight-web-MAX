/* ============================================================
   CAST 1 (KC1) — Team 7 and teachers. Each entry: meta + build(k).
   Head space: x right(char left), y up, z forward, units of head radius R.
============================================================ */
const defChar = (id, meta, build) => TK.def("character", id, meta, build);
const SKIN = { light: "#F6D2B0", fair: "#F3CDA6", warm: "#EBC096", tan: "#D9A77C", dark: "#B9845E" };
const SANDAL = "#2C3550";

defChar("naruto", { name: "Naruto Uzumaki", group: "Team 7", role: "You. Future Hokage, ramen loyalist.", h: 1.66,
  palette: ["#F28A1E", "#232327", "#F6C935", "#3C8DE0", "#F3CDA6", "#27324A"],
  actions: ["idle", "walk", "run", "wave", "eat", "handsign", "rasengan", "clones", "cheer"], jutsu: ["Rasengan", "Shadow Clone Jutsu", "Sage Mode"],
  does: "Slurps ramen at Ichiraku, trains with clones, waves at everyone." }, () => {
  const k = new TK.Char({ h: 1.66, heads: 6.1, sex: "m", build: .3, skin: SKIN.fair });
  const P = k.P, H = P.H, OR = "#F28A1E", BK = "#232327";
  k.torso(v => (v.y > P.shY - H*.075 ? BK : OR), { puff: 1.1 });
  k.collar("#F3F0E8", { h: .05, r: 1.06, flare: 1.06 });
  k.add(TK.xf(TK.rbox(H*.006, H*.2, H*.008, H*.002, 1), [0, P.shY - H*.08, H*.077]), "#E8E4DA", k.wTorso());
  k.swirlDecal([0, P.shY - H*.12, -H*.078], H*.055, "#C8322A", TK.BI.chest, true);
  k.arms([[0, .93, v => (v.y > P.arm - H*.07 ? BK : OR), 1.14, { cuff: OR }], [.92, 1, k.skin]]);
  k.swirlDecal([k.armX + H*.042, P.arm - H*.04, 0], H*.018, "#F1EEE6", TK.BI.upperArmL, false, { turns: 1.6 });
  k.legs([[0, .82, OR, 1.18, { cuff: OR }], [.8, 1, SANDAL, 1.05]]);
  k.holster(-1, "#2C3550"); k.pouch("#7C5A3A", [H*.04, P.leg + H*.06, -H*.075]);
  k.belt(BK, { puff: 1.12 });
  k.neck(); k.hands(k.skin); k.feet("sandal", SANDAL);
  k.head({ jaw: .42, face: { eye: { iris: "#2E7FE0", irisLight: "#8CC8FF", w: .32, h: .28, x: .37 }, brow: { col: "#C9962A", t: .03 }, mouth: "smile", smile: "grin", marks: [TK.MARK.whiskers] } });
  // hair: a full crown of chunky spikes (the silhouette), a few bangs over the headband
  const Y = "#F6C935";
  k.hairCap(Y, { s: 1.07, front: .5, side: -.25, back: -.75 });
  for (let i = 0; i < 13; i++){ const a = Math.PI*.25 + i/12*Math.PI*1.5, up = .35 + .3*Math.cos((a - Math.PI)*.9);
    const bx = Math.sin(a)*.85, bz = Math.cos(a)*.85, L = .72 + .2*Math.sin(i*2.7);
    k.spike([bx, .3, bz], [bx + Math.sin(a)*L, .3 + up*L + .1, bz + Math.cos(a)*L*.9], .3, .14, { bend: [0, .12, 0] }); }
  for (let i = 0; i < 9; i++){ const a = Math.PI*.15 + i/8*Math.PI*1.7, bx = Math.sin(a)*.6, bz = Math.cos(a)*.6;
    k.spike([bx, .8, bz - .05], [bx*1.9, 1.55 + .1*Math.sin(i*3.1), bz*1.7 - .25], .32, .14, { bend: [0, .1, 0] }); }
  k.spike([0, .95, .1], [0, 1.6, -.5], .35, .16, {}); k.spike([.2, .95, -.2], [.4, 1.5, -.9], .3, .14, {}); k.spike([-.25, .9, -.25], [-.5, 1.45, -.95], .3, .14, {});
  for (const b of [[-.55, .62, .6, -.75, .15, 1.05], [-.15, .7, .75, -.2, .1, 1.18], [.25, .7, .72, .3, .12, 1.15], [.6, .6, .55, .82, .2, 1.0]])
    k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .26, .1, { bend: [0, 0, .12] });
  for (const s of [-1, 1]) k.spike([s*.86, .1, .3], [s*1.0, -.55, .42], .2, .08, { bend: [s*.08, 0, .05] });
  for (let i = 0; i < 7; i++){ const a = Math.PI*.62 + i/6*Math.PI*.76, bx = Math.sin(a)*.85, bz = Math.cos(a)*.85;
    k.spike([bx, -.1, bz], [bx*1.25, -.75, bz*1.3 - .15], .3, .12, { bend: [0, .1, -.1] }); }
  k.headband({ y: .38, cloth: "#1E1E24", tailLen: 1.4 });
  return k.finish();
});

defChar("sasuke", { name: "Sasuke Uchiha", group: "Team 7", role: "Rival. Quiet, sharp, secretly kind to cats.", h: 1.68,
  palette: ["#E9E6EE", "#2A2A3A", "#4A3D7A", "#1C1B2A", "#F3CDA6", "#B5A07A"],
  actions: ["idle", "walk", "run", "handsign", "chidori", "fireball", "sharingan"], jutsu: ["Chidori", "Fireball Jutsu", "Sharingan"],
  does: "Practises Chidori by the river and pretends not to watch Naruto." }, () => {
  const k = new TK.Char({ h: 1.68, heads: 6.3, sex: "m", build: .2, skin: SKIN.light });
  const P = k.P, H = P.H, W = "#ECE9F0", NV = "#2B2A3E", PU = "#5C4E8E";
  k.torso(v => (v.z > 0 && Math.abs(v.x) < (P.shY + H*.02 - v.y)*.42 && v.y > P.shY - H*.13 ? k.skin : W), { puff: 1.14 });
  k.arms([[0, .62, W, 1.32, { cuff: W, flare: .2 }], [.6, 1, k.skin]]);
  k.robe(PU, P.leg + H*.1, P.leg - H*.03, { w0: P.hipW*1.25, w1: P.hipW*1.35, d0: H*.075, d1: H*.08 });
  k.robe(NV, P.leg - H*.02, P.knee + H*.06, { w0: P.hipW*1.3, w1: P.hipW*1.7, d0: H*.08, d1: H*.11 });
  k.add(TK.tube(Array.from({ length: 30 }, (_, i) => { const a = i/29*Math.PI*2; return [Math.sin(a)*P.hipW*1.36, P.leg + H*.06 + Math.cos(a)*H*.01, Math.cos(a)*H*.085]; }), () => [H*.012, H*.012], 6, { seg: 40 }), "#7E6AB0", k.wTorso());
  k.legs([[0, .8, NV, 1.12], [.78, 1, NV, 1.06]]);
  k.neck(); k.hands(k.skin, { glove: "#2A2A3A" }); k.feet("sandal", "#2A2A3A");
  k.head({ jaw: .45, face: { eye: { iris: "#2A2630", irisLight: "#4B4656", w: .3, h: .22, x: .36 }, brow: { col: "#1A1A26", t: .03, tilt: .03 }, mouth: "flat", smile: "smirk" } });
  const HC = "#232436";
  k.hairCap(HC, { s: 1.07, front: .55, side: -.3, back: -.62, backPuff: .1 });
  for (let i = 0; i < 8; i++){ const a = Math.PI*.62 + i/7*Math.PI*.76, bx = Math.sin(a)*.75, bz = Math.cos(a)*.75;
    k.spike([bx, .55, bz], [bx*1.6, .9 + .2*Math.sin(i*1.7), bz*1.1 - .9], .38, .16, { bend: [0, .25, 0] }); }
  for (let i = 0; i < 6; i++){ const a = Math.PI*.7 + i/5*Math.PI*.6, bx = Math.sin(a)*.7, bz = Math.cos(a)*.7;
    k.spike([bx, .1, bz], [bx*1.5, .25, bz - .75], .32, .14, { bend: [0, .2, 0] }); }
  for (const s of [-1, 1]){ k.spike([s*.55, .7, .55], [s*.72, -.75, .62], .2, .08, { bend: [s*.25, 0, .15], mid2: [s*.85, -.1, .75] }); }
  k.spike([-.1, .85, .55], [-.35, .15, 1.0], .22, .08, { bend: [0, .1, .2] }); k.spike([.2, .8, .6], [.4, .25, 1.0], .2, .08, { bend: [0, .1, .2] });
  k.prop("sword", "spine", g => { g.add(TK.mesh([[TK.xf(new THREE.CylinderGeometry(.012, .014, .95, 8), [0, 0, 0]), "#4A3D6A"], [TK.xf(new THREE.CylinderGeometry(.016, .016, .2, 8), [0, .55, 0]), "#E9E6EE"], [TK.xf(new THREE.CylinderGeometry(.03, .03, .012, 10), [0, .44, 0]), "#B59A50"]])); g.position.set(-.06, .02, -.13); g.rotation.set(0, 0, -.5); });
  return k.finish();
});

defChar("sakura", { name: "Sakura Haruno", group: "Team 7", role: "Medic-nin with a terrifying punch.", h: 1.6,
  palette: ["#C8323A", "#F3A9C3", "#3A3A44", "#8FD08E", "#F6D2B0", "#B9B4AA"],
  actions: ["idle", "walk", "heal", "punch", "wave"], jutsu: ["Medical Ninjutsu", "Cherry Blossom Impact"],
  does: "Heals bruised training partners and lifts boulders that Naruto can't." }, () => {
  const k = new TK.Char({ h: 1.6, heads: 6.2, sex: "f", build: .1, skin: SKIN.light });
  const P = k.P, H = P.H, RD = "#C8323A", PK = "#F3A9C3";
  k.torso(v => (v.y < P.leg + H*.03 ? "#3A3A44" : RD), { puff: 1.08 });
  k.add(TK.xf(TK.rbox(H*.05, H*.006, H*.004, H*.002, 1), [0, P.shY - H*.03, H*.067]), "#F2EEE6", TK.BI.chest);
  k.robe(PK, P.leg + H*.06, P.leg - H*.13, { w0: P.hipW*1.12, w1: P.hipW*1.55, d0: H*.07, d1: H*.09 });
  k.add(TK.loft([{ c: [0, P.leg + H*.055, 0], rx: P.hipW*1.16, rz: H*.074 }, { c: [0, P.leg + H*.075, 0], rx: P.hipW*1.12, rz: H*.072 }], 22, { top: 0, bot: 0 }), "#3A3A44", k.wTorso());
  k.arms([[0, .97, k.skin], [.88, 1, "#3A3A44", 1.1]]);
  k.legs([[0, .52, "#3A3A44", 1.06], [.5, .82, k.skin], [.8, 1, "#3A3A44", 1.06]]);
  k.neck(); k.hands(k.skin, { glove: "#3A3A44" }); k.feet("boot", "#3A3A44");
  k.head({ jaw: .44, face: { eye: { iris: "#3EA066", irisLight: "#9AE0A0", w: .33, h: .32, x: .37, fem: true }, brow: { col: "#C77A92", t: .02 }, mouth: "smile", smile: "grin", marks: [TK.MARK.diamond] } });
  const HC = PK;
  k.hairCap(HC, { s: 1.07, front: .62, side: -.2, back: -.9 });
  for (let i = 0; i < 18; i++){ const a = Math.PI*.38 + i/17*Math.PI*1.24, bx = Math.sin(a)*.95, bz = Math.cos(a)*.95;
    k.spike([bx, .3, bz], [bx*1.12, -.85 - .15*Math.sin(i*1.9), bz*1.15 - .1], .34, .1, { bend: [bx*.12, 0, bz*.12], taper: .6 }); }
  for (const s of [-1, 1]) k.spike([s*.5, .75, .6], [s*.8, -.5, .78], .3, .08, { bend: [s*.2, 0, .25], taper: .7 });
  k.spike([-.15, .9, .5], [-.55, .4, .95], .32, .08, { bend: [0, .05, .15] });
  k.headband({ y: .62, cloth: "#C8323A", plate: true, tails: false, r: 1.08, pitch: -.4 });
  return k.finish();
});

defChar("kakashi", { name: "Kakashi Hatake", group: "Teachers", role: "Team 7 sensei. Always late, always reading.", h: 1.81,
  palette: ["#5F6B3A", "#2B3550", "#D8DCE2", "#2A2630", "#F3CDA6", "#C23A2E"],
  actions: ["idle", "walk", "read", "handsign", "chidori", "wave"], jutsu: ["Lightning Blade", "Sharingan", "Summoning: Pakkun"],
  does: "Reads his orange book on rooftops, lifts his headband for the Sharingan." }, () => {
  const k = new TK.Char({ h: 1.81, heads: 7, sex: "m", build: .35, skin: SKIN.fair });
  const P = k.P, H = P.H, NV = "#2B3550";
  k.vest({ under: NV });
  k.arms([[0, .9, NV, 1.12], [.86, 1, "#E8E6E0", 1.14]]);
  for (const s of [-1, 1]) k.add(TK.xf(TK.ellip([0, 0, 0], H*.022, H*.016, H*.022, 10, 8), [s*(k.armX + H*.004), P.arm - H*.04, 0]), "#C23A2E", s > 0 ? TK.BI.upperArmL : TK.BI.upperArmR);
  k.legs([[0, .84, NV, 1.1], [.82, 1, "#E9E6E0", 1.05]]); k.holster(-1, NV, { band: "#EDE8DC" });
  k.neck(NV); k.hands(k.skin, { glove: "#2A2630", fingerCol: k.skin }); k.feet("sandal", NV);
  k.collar(NV, { h: .055, r: .98 });
  k.head({ jaw: .4, mask: NV, maskY: -.3, face: { eye: { iris: "#2C2830", w: .28, h: .16, x: .36, hide: 1, style: "flat" }, brow: { col: "#9AA0A8", t: .022, tilt: .04 }, marks: [TK.MARK.scarEye] } });
  const HC = "#D8DCE2";
  k.hairCap(HC, { s: 1.06, front: .5, side: -.2, back: -.6 });
  for (let i = 0; i < 14; i++){ const a = Math.PI*.3 + i/13*Math.PI*1.4, bx = Math.sin(a)*.8, bz = Math.cos(a)*.8, L = 1.0 + .25*Math.sin(i*2.1);
    k.spike([bx, .55, bz], [bx + Math.sin(a)*L*.55 + .55, .55 + L*.95, bz + Math.cos(a)*L*.4 - .25], .38, .15, { bend: [.15, .1, 0] }); }
  for (let i = 0; i < 6; i++){ const a = Math.PI*.1 + i/5*Math.PI*.4 - .3, bx = Math.sin(a)*.6, bz = Math.cos(a)*.7;
    k.spike([bx, .9, bz], [bx + .6, 1.6 + .1*i, bz - .1], .34, .14, { bend: [0, .1, .1] }); }
  for (const b of [[-.4, .65, .7, -.5, .1, 1.0], [.1, .7, .75, .15, .05, 1.08]]) k.spike([b[0], b[1], b[2]], [b[3], b[4], b[5]], .26, .09, { bend: [0, .05, .1] });
  k.headband({ y: .1, tilt: -.38, pitch: -.1, r: 1.06, cloth: "#1E2230", tailLen: 1.1 });
  k.prop("book", "handR", g => { g.add(TK.mesh([[TK.rbox(.11, .15, .022, .004, 1), "#F08A24"], [TK.xf(TK.rbox(.104, .144, .024, .002, 1), [0, 0, 0]), "#F5EEDC"]])); g.position.set(-.02, -.12, .06); g.rotation.set(-.3, .5, 0); g.visible = false; });
  return k.finish();
});
