/* ============================================================
   EPISODE 1, PART 6 · "Chosen" (50 s), staged from SCRIPT.md v2.1 (Part 6), the shot pack (P6_S01-S07) and SOUND_CUES.md (Claude, 12-12).
   The title drop. His fingertip touches the book and everything goes silent. The book melts into his hand like light into water;
   amber lines climb his arm and his eyes glow amber behind the red glasses. Then the system screen: a solid dark glass panel that
   unfolds in the air in front of him (seen over his shoulder, then through his eyes) and types "AFTERLIGHT has chosen you.", then
   "QUEST: Survive. 3:00" and his HP. For a moment a broken screen: "Kagari?". Gone.
   v2 (Sam's notes, 12-12): the three minutes are no longer a stand-off. The Collector rears and comes down on the car four times
   (the bonnet, the roof over him, the passenger side, the windscreen); glass bursts, the car bucks, his HP drops 100, 71, 48, 23, 9,
   and between the blows the picture skips ahead while the timer races (2:59, 2:21, 1:38, 0:52, 0:11). He is hurt and still there.
   No dialogue: the screens are drawn into the picture, so they are in the MP4 too; the captions track carries the same words.
   Picks up where Part 5 ends: the crushed car in the carriage, the glovebox open on the book, his hand just short of it, the
   Collector's head down on the bonnet. Ends where Part 7 starts: the Collector reared over the car, the timer near 0:08.
============================================================ */
EP.PARTS[6] = (ctx) => {
  const { scene, cam } = ctx, K = EP.K3(ctx), { V, sn, PI, clamp, sm, lerp } = K, cs = Math.cos;
  const shot = (id, t0, t1, mm, size, label) => ({ id, t0, t1, mm, size, label });
  const SH = [
    shot("P6_S01", 0, 6, 90, "ECU", "P6 S01  ECU 90 mm, tactile side. One fingertip touches the book and holds. Total silence."),
    shot("P6_S02", 6, 15, 85, "ECU", "P6 S02  ECU 85 mm, side macro. The book melts into his hand like light into water; amber lines climb his arm."),
    shot("P6_S03", 15, 16.6, 85, "CU", "P6 S03  CU 85 mm, inside his eyeline. Amber in his eyes behind the red glasses."),
    shot("P6_S03b", 16.6, 22, 28, "MS", "P6 S03b  beside him, 28 mm: his face lit by it. A screen unfolds in the air in front of him. NOTICE: AFTERLIGHT has chosen you."),
    shot("P6_S04", 22, 28, 26, "POV", "P6 S04  his eyes, 26 mm. The screen turns over: QUEST. Survive. 3:00. His HP fills."),
    shot("P6_S05", 28, 29, 85, "ECU", "P6 S05  ECU 85 mm, the glasses. For a moment the screen breaks: \"Kagari?\" Gone."),
    shot("P6_S06", 29, 34, 24, "WS", "P6 S06  WS 24 mm, up from his seat. The Collector rears back above the wreck, lanterns flaring. The timer starts: 2:59."),
    shot("P6_S07", 34, 38.4, 28, "MS", "P6 S07  MS 28 mm, from the passenger seat. Skip to 2:21. It comes down on the bonnet: glass everywhere, HP 71. He's still there."),
    shot("P6_S08", 38.4, 42.6, 24, "WS", "P6 S08  low WS 24 mm, outside. Skip to 1:38. Two more blows, the roof over him, then the other side. HP 48, 23."),
    shot("P6_S09", 42.6, 46.6, 50, "CU", "P6 S09  CU 50 mm, from the dash. Skip to 0:52. The head hits the windscreen in front of his face. HP 9. He doesn't look away."),
    shot("P6_S10", 46.6, 50, 24, "WS", "P6 S10  WS 24 mm, up from his seat. Skip to 0:11. It rears high over him again.")];
  const TOUCH = 2.4, MELT0 = 6.6, MELT1 = 11.6, CLIMB0 = 8.0, CLIMB1 = 14.2, EYES = 13.9, REAR0 = 29.4, REAR1 = 32.6;
  const HITS = [35.2, 39.0, 40.5, 43.6], SKIPS = [34.0, 38.4, 42.6, 46.6], HPV = [100, 71, 48, 23, 9];
  const imp = (t, tau = .22) => HITS.reduce((a, h) => a + (t >= h && t < h + 1.6 ? Math.exp(-(t - h)/tau) : 0), 0);
  const lastHit = t => { let i = -1; HITS.forEach((h, k) => { if (t >= h) i = k; }); return i; };

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "part 6"; scene.add(root);
  const IN = EP.riftCarriage(); root.add(IN.group);
  const kag = CAST.kagari(); root.add(kag.group); kag.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); kag.noFx = true;
  const car = VEH.hatch(); car.setState("crushed"); car._st = "crushed"; car.setState("glovebox"); car.lightsOn(false); root.add(car.group);
  car.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); car.group.position.set(0, 0, 0); car.group.rotation.set(0, PI, 0); car.group.updateMatrixWorld(true);
  let gbH = null; car.group.traverse(o => { if (!gbH && o.isGroup && Math.abs(o.position.x - .4) < .01 && Math.abs(o.position.y - .82) < .01 && Math.abs(o.position.z - .37) < .01) gbH = o; });
  // the car's own book, made to give itself up: its materials are copied once so they can go to amber light and fade
  const book = car.group.getObjectByName("ledger"); const bookMats = [];
  if (book) book.traverse(o => { if (o.isMesh && o.material && !o.material.userData.fxOnly){ o.material = o.material.clone(); o.material.transparent = true; if (o.material.emissive) bookMats.push(o.material); else bookMats.push(o.material); } });
  let bookHalo = null; car.group.traverse(o => { if (!bookHalo && o.isSprite && o.parent && o.parent !== book && Math.abs(o.position.x - .4) < .01 && Math.abs(o.position.y - .88) < .01) bookHalo = o; });
  const L2W = (x, y, z) => car.group.localToWorld(V(x, y, z)), BOOK0 = L2W(.4, .86, .44), BOOKP = BOOK0.clone(), bookPos = () => BOOKP;
  const bookRest = book ? { p: book.position.clone(), r: book.rotation.clone() } : null;
  const bookL = new THREE.PointLight(TK.lin("#f3b665"), 0, 2.2, 2); bookL.position.copy(L2W(.4, .96, .3)); root.add(bookL);
  const armL = new THREE.PointLight(TK.lin("#ffb760"), 0, 1.6, 2); root.add(armL);
  const eyeL = new THREE.PointLight(TK.lin("#f3b665"), 0, 1.1, 2); root.add(eyeL);
  const rimL = new THREE.PointLight(TK.lin("#b05aff"), 0, 4.5, 1.6); root.add(rimL);
  // the Collector: on a pivot under its middle, so it can rear back over the car with its tail on the floor
  const col = CRE.collector(), CS = .75; col.group.scale.setScalar(CS); col.group.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const rearG = new THREE.Group(); root.add(rearG); rearG.add(col.group); col.group.position.set(0, 0, .56);
  const cHead = col.group.getObjectByName("head");
  const colL = new THREE.PointLight(TK.lin("#ffb35a"), 1, 18, 1.5); root.add(colL);
  const flare = FX.sprite(FX.glowTex(), "#ffb35a", 5, true); flare.material.opacity = 0; flare.userData.halo = true; root.add(flare);
  const fog = new THREE.FogExp2(TK.lin("#120a1f"), .026);

  // amber light: the book's last light running into his fingertip, and three vein lines that climb his arm to his eyes
  const glow = FX.glowTex(), mkS = (c, s) => { const p = FX.sprite(glow, c, s, true); p.material.opacity = 0; p.material.depthWrite = false; p.userData.halo = true; root.add(p); return p; };
  const NP = 150, drops = [...Array(NP)].map((_, i) => ({ s: mkS(i % 3 ? "#f3b665" : "#ffe2a8", .012 + (i % 5)*.002), r0: MELT0 + (i/NP)*(MELT1 - MELT0 - 1.2) + TK.hash(i, 1, 1)*.9,
    lp: V(TK.hash(i, 2, 2)*.18 - .09, TK.hash(i, 3, 3)*.04, TK.hash(i, 4, 4)*.24 - .12), dur: .7 + TK.hash(i, 5, 5)*.6 }));
  const NV = 3, MV = 90, veins = [...Array(NV)].map((_, l) => [...Array(MV)].map((_, i) => mkS(i % 7 ? "#f3b665" : "#ffe9c2", .011 + (l === 0 ? .003 : 0))));
  const tip = mkS("#fff0d0", .05), core = mkS("#f3b665", .34);
  const lensG = [-1, 1].map(() => mkS("#ffcf8a", .03));

  /* ---------- the car: crushed, still, the glovebox open; the book gives itself up 6.6-11.6 ---------- */
  function carAt(t){ car.update(t, 1); if (gbH) gbH.rotation.x = -1.3;
    // each blow: the car is driven down on its springs and bucks
    { let dip = 0, rx = 0, rz = 0; HITS.forEach((h, i) => { const u = t - h; if (u < 0 || u > 1.6) return; const e = Math.exp(-u/.3), o = Math.cos(u*21)*Math.exp(-u/.38);
        dip += e*(i === 1 || i === 2 ? 1.3 : 1); rx += o*(i === 0 || i === 3 ? 1 : .4); rz += o*(i === 1 ? 1 : i === 2 ? -1 : .2); });
      car.group.position.set(0, -.065*dip, 0); car.group.rotation.set(.03*rx, PI, .035*rz); }
    const m = sm(MELT0 + 1.2, MELT1, t), lit = sm(6.2, 8.6, t);
    if (book){ book.visible = m < .995; book.scale.setScalar(.7*(1 - .25*m));
      // it comes to him: lifts off the dropped lid and drifts the last half metre to his fingertip, turning a little as it goes
      const f = sm(.35, TOUCH, t), tp = tipPt(), to = tp.clone().add(BOOK0.clone().sub(tp).normalize().multiplyScalar(.085)).add(V(0, -.01, 0));
      const w = BOOK0.clone().lerp(to, f).add(V(0, .07*Math.sin(f*PI) + .004*sn(t*1.3)*f, 0)); BOOKP.copy(w).add(V(0, .02, 0));
      book.position.copy(book.parent.worldToLocal(w.clone())); book.rotation.set(bookRest.r.x + .25*f, bookRest.r.y - .5*f, bookRest.r.z + .12*f + .015*sn(t*.9)*f);
      bookMats.forEach(mt => { mt.opacity = 1 - m; if (mt.emissive){ mt.emissive.copy(TK.lin("#f3b665")).multiplyScalar(2.2*lit*(1 - .4*m)); } }); }
    if (bookHalo){ bookHalo.position.copy(bookHalo.parent.worldToLocal(BOOKP.clone())); bookHalo.visible = m < .99; bookHalo.material.opacity = (.3 + .7*lit)*(1 - m); bookHalo.scale.setScalar(.7 + 1.2*lit); }
    bookL.position.copy(BOOKP).add(V(0, .1, .05)); bookL.intensity = .45 + 2.6*lit*(1 - sm(MELT1 - .8, MELT1 + .6, t)) + .1*sn(t*7)*lit; }

  /* ---------- Kagari: pinned in the seat. The last of the reach (0-2.4) and the fingertip holds; the light climbs; eyes open
     amber (13.9); the arm comes back to his lap and his head comes up (15-19); he looks up at it rearing (29-36) and holds ---------- */
  function kagAt(t){ car.seatRig(kag, "reach", t); const B = kag.bones;
    const reach = t < 15 ? 1 + .055*sm(0, TOUCH, t) : 1.055 - 1.055*sm(15.2, 18.6, t), k = reach, still = sm(TOUCH - .2, TOUCH + .4, t);
    const sh = .03*(1 - still)*(sn(t*31) + .6*sn(t*47 + 1)), pulse = sm(CLIMB0, CLIMB0 + .5, t)*(1 - sm(CLIMB1, CLIMB1 + 1, t))*.012*sn(t*19);
    const lift = sm(15.4, 19.2, t), up = sm(REAR0 + .6, REAR1 - .6, t), breath = .012*sn(t*1.6);
    B.spine.rotation.set(lerp(.14 + .3*Math.min(1, k), .06, lift) + breath, .36*Math.min(1, k), -.06 + .04*lift);
    B.head.rotation.set(lerp(.14 - .12*sm(9, 13.6, t), -.08, lift) - .34*up + .01*sn(t*.7), lerp(.35, .1, lift) - .06*up, lerp(-.12, -.05, lift));
    B.neck.rotation.set(-.1*up, 0, 0);
    B.upperArmR.rotation.set(-.35, 0, .1); B.foreArmR.rotation.set(-1.0, 0, 0); B.handR.rotation.set(.3, 0, 0);
    B.upperArmL.rotation.set(lerp(-.1, -1.62, k) + sh + pulse, 0, lerp(.08, .2, Math.min(1, k))); B.foreArmL.rotation.set(lerp(-.75, -.12, k) + sh*1.4, 0, 0);
    B.handL.rotation.set(-.15*k + .22*sm(MELT1 - 1, MELT1 + .8, t)*(1 - lift), 0, sh*2.2 - .2*Math.min(1, k));
    // the blows: his head snaps with each one, his right arm comes up over his face, the body thrown against the belt
    const jo = HITS.reduce((a, h) => a + (t >= h && t < h + 1.6 ? Math.exp(-(t - h)/.22)*Math.cos((t - h)*24) : 0), 0);
    const sd = Math.min(1, HITS.reduce((a, h) => a + sm(h - .42, h - .1, t)*(1 - sm(h + .45, h + 1.15, t)), 0));
    B.head.rotation.x += -.24*jo; B.head.rotation.z += .13*jo; B.spine.rotation.x += -.09*jo; B.spine.rotation.z += .04*jo;
    if (sd > 0){ B.upperArmR.rotation.set(lerp(-.35, -1.7, sd), 0, lerp(.1, -.4, sd)); B.foreArmR.rotation.set(lerp(-1.0, -1.75, sd), 0, 0); B.handR.rotation.set(lerp(.3, -.25, sd), 0, 0);
      B.head.rotation.x += .12*sd; B.head.rotation.y += -.12*sd; }
    kag.amberEyes = t >= EYES;
    const wince = HITS.some(h => t > h - .12 && t < h + .75), dread = t > HITS[0] - .9 && t < HITS[0] - .12;
    kag.exprLock = t < TOUCH ? "fear" : t < 8.6 ? "worried" : t < EYES ? "closed" : t < 29 ? "amber" : wince ? "closed" : dread ? "fear" : "determined";
    K.eyes(kag, t < 15 ? .9*(1 - sm(13.9, 15.5, t)) : 0, t < 15 ? -.4 : .35*up + .05); }

  /* ---------- the Collector: on the bonnet, breathing slow; it rears back over the wreck (29.4-32.6), then comes down on the car four
     times. Each blow is solved once from the models: the head lands on the car's real surface (found by a ray) at the bonnet, the
     roof over him, the roof over the passenger seat and the windscreen ---------- */
  const colT = t => 38 + (t + 17)*.22;   // its clock runs on from Part 5's slow motion
  const cclk = t => colT(t) + (t > REAR0 ? (t - REAR0)*.6 : 0);
  const C0 = car.group.matrixWorld.clone(), C0I = C0.clone().invert(), C0W = (x, y, z) => V(x, y, z).applyMatrix4(C0), C0L = w => w.clone().applyMatrix4(C0I);
  let headL = null, sg = 1, STK = null; const IMP = [];
  const baseHead = t => .18 - .4*sm(REAR0 + .4, REAR0 + 3, t) + .78*sm(REAR1 - .4, REAR1 + 3.5, t);
  function solve(){ if (STK) return; kagAt(30.5); kag.group.updateMatrixWorld(true); headL = C0L(K.wp(kag.bones.head)); sg = Math.sign(headL.x) || 1;
    const meshes = []; car.group.traverse(o => { if (o.isMesh && o.visible){ for (let q = o; q; q = q.parent) if (q === kag.group) return; meshes.push(o); } });
    const RC = new THREE.Raycaster(), surf = (lx, lz) => { RC.set(C0W(lx, 6, lz), V(0, -1, 0)); const h = RC.intersectObjects(meshes, false)[0]; return h ? h.point.y : 1.0; };
    const hb = new THREE.Box3().setFromObject(cHead || col.group), hs = hb.getSize(V()), rad = Math.min(hs.x, hs.y, hs.z)*.5;
    const T4 = [[0, 1.02, -.03, .14], [headL.x, headL.z + .02, -.14, .08], [-headL.x*1.05, headL.z - .15, -.13, .08], [headL.x*.45, headL.z + .72, -.07, .12]];
    STK = T4.map(([lx, lz, rx, hd], i) => { const ts = HITS[i], tw = C0W(lx, 0, lz); tw.y = surf(lx, lz) + rad*.72;
      const yaw = Math.atan2(tw.x, 7)*.9; col.setState("attack"); col.update(cclk(ts)); rearG.rotation.set(rx, yaw, 0); rearG.position.set(0, 0, 0); if (cHead) cHead.rotation.x = hd;
      rearG.updateMatrixWorld(true); const h0 = wpH(); IMP[i] = tw.clone().add(V(0, -rad*.6, 0)); return { x: tw.x - h0.x, y: tw.y - h0.y, z: tw.z - h0.z, rx, yaw, hd }; }); }
  const mixP = (a, b, k) => { const o = {}; for (const q in a) o[q] = lerp(a[q], b[q], k); return o; };
  function poseAt(t){ const r = sm(REAR0, REAR1, t) + (.06*sm(REAR1 - 1, REAR1, t)*(1 - sm(REAR1, REAR1 + 2.4, t)))/.64;
    let P = { x: 0, y: .35*r, z: -6.66 + .55*r, rx: -.64*r + .012*sn(t*1.1)*r, yaw: 0, hd: baseHead(t) };
    HITS.forEach((h, i) => { const u = t - h, prev = i ? HITS[i - 1] : REAR1 - .6, pre = Math.min(1.0, h - prev - .3);
      const aw = sm(-pre, -.32, u)*(1 - sm(-.2, -.06, u)), ah = u < -.2 ? 0 : u < 0 ? Math.pow((u + .2)/.2, 3) : u < .14 ? 1 : 1 - sm(.14, i === 3 ? 2.6 : 1.25, u);
      if (aw > 0) P = mixP(P, { x: 0, y: .5, z: -6.5, rx: -.8, yaw: STK[i].yaw*.4, hd: .46 }, aw);
      if (ah > 0){ const S = STK[i], tr = u > 0 && u < .14 ? .008*sn(u*90) : 0; P = mixP(P, { ...S, rx: S.rx + tr }, ah); } });
    return P; }
  function collectorAt(t){ solve(); const P = poseAt(t), near = HITS.some(h => t > h - 1.2 && t < h + .8);
    col.setState(t < REAR0 ? "idle" : t < REAR1 + .8 || near ? "attack" : "pulse");
    rearG.position.set(P.x, P.y, P.z); rearG.rotation.set(P.rx, P.yaw, 0);
    col.update(cclk(t));
    if (cHead) cHead.rotation.x = P.hd + .02*sn(t*1.3);
    const hp = wpH(), hot = sm(REAR0 + 1, REAR1, t), hi = imp(t, .3);
    colL.position.copy(hp).add(V(0, -.6, 1.2)); colL.intensity = 1.2 + 3.6*hot + .5*sn(t*2.3)*sm(REAR0, REAR1, t) + 2.5*hi;
    flare.position.copy(hp).add(V(0, -1.0, -1.6)); flare.material.opacity = .32*hot*(.8 + .2*sn(t*3.1));
    rimL.position.copy(hp).add(V(-1.6, .4, -1.2)); rimL.intensity = .3 + 1.6*sm(REAR0, REAR1, t); }
  const wpH = () => cHead ? K.wp(cHead) : V(0, 1.5, -2);

  /* ---------- the blows: glass and sparks out of each impact, a flash, a hard light ---------- */
  const shards = [];
  HITS.forEach((h, i) => { for (let k = 0; k < 46; k++){ const glass = k % 3 !== 0, p = FX.sprite(FX.glowTex(), glass ? (k % 2 ? "#e4f1ff" : "#b9d6ff") : (k % 5 ? "#ffc070" : "#c08cff"), glass ? .022 + .024*TK.hash(i, k, 7) : .014, true);
    p.material.opacity = 0; p.material.depthWrite = false; p.userData.halo = true; root.add(p);
    const a = TK.hash(i, k, 1)*PI*2, el = .1 + TK.hash(i, k, 2)*1.15, sp = (glass ? 1.8 : 3.4)*(.35 + TK.hash(i, k, 3));
    shards.push({ p, h, i, v: V(Math.cos(a)*Math.cos(el), Math.sin(el), Math.sin(a)*Math.cos(el)).multiplyScalar(sp), life: .7 + TK.hash(i, k, 4)*1.0, glass }); } });
  const hitFlash = FX.sprite(FX.glowTex(), "#ffd9a0", 1.6, true); hitFlash.material.opacity = 0; hitFlash.userData.halo = true; root.add(hitFlash);
  const hitL = new THREE.PointLight(TK.lin("#ffc887"), 0, 7, 1.6); root.add(hitL);
  function blowsAt(t){ const li = lastHit(t);
    shards.forEach(s => { const u = t - s.h; if (u < 0 || u > s.life || !IMP[s.i]){ s.p.material.opacity = 0; return; }
      s.p.position.copy(IMP[s.i]).addScaledVector(s.v, u).add(V(0, -4.9*u*u, 0)); s.p.material.opacity = (s.glass ? .85 : 1)*(1 - u/s.life)*(s.glass ? .6 + .4*sn(u*40 + s.v.x*9) : 1); });
    if (li >= 0 && IMP[li]){ const u = t - HITS[li]; hitFlash.position.copy(IMP[li]); hitFlash.material.opacity = 1.1*Math.exp(-u/.09); hitFlash.scale.setScalar(1.2 + 2*u);
      hitL.position.copy(IMP[li]).add(V(0, .3, 0)); hitL.intensity = 9*Math.exp(-u/.16); } else { hitFlash.material.opacity = 0; hitL.intensity = 0; } }

  /* ---------- the amber: drops off the book into his fingertip, veins up the arm, then the eyes ---------- */
  // where his glasses sit, in the head's own frame: measured once from the model, so the lens shots and glints land on the lenses
  let LENS = null; const lensAt = i => { if (!LENS){ const g = kag.group.getObjectByName("glasses"), H = kag.bones.head; kag.group.updateMatrixWorld(true);
      if (g){ const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V()), q = (b.max.x - b.min.x)*.26; LENS = [c, V(c.x + q, c.y, c.z + .004), V(c.x - q, c.y, c.z + .004)].map(p => H.worldToLocal(p.clone())); }
      else LENS = [V(0, .085, .12), V(.034, .085, .12), V(-.034, .085, .12)]; }
    return kag.bones.head.localToWorld(LENS[i].clone()); };
  const tipPt = () => { const h = K.wp(kag.bones.handL), f = K.wp(kag.bones.foreArmL); return h.clone().add(h.clone().sub(f).normalize().multiplyScalar(.085)); };
  const FRONT = V();
  function amberAt(t){ const tp = tipPt(), cp = cam.position;
    tip.position.copy(tp); tip.material.opacity = t < TOUCH ? 0 : (.35 + .3*sm(MELT0, 8, t))*(1 - sm(EYES, EYES + 2, t))*(.85 + .15*sn(t*9)); tip.scale.setScalar(.04 + .03*sm(MELT0, 9, t));
    core.position.copy(BOOKP).add(V(0, .03, 0)); core.material.opacity = .45*sm(6.2, 8.5, t)*(1 - sm(MELT1 - .6, MELT1 + .4, t));
    if (book) book.updateMatrixWorld(true);
    drops.forEach((d, i) => { const k = clamp((t - d.r0)/d.dur), s = d.s; if (k <= 0 || k >= 1 || !book){ s.material.opacity = 0; return; }
      const p0 = book.localToWorld(d.lp.clone().multiplyScalar(1/.7)), e = k*k*(3 - 2*k), mid = p0.clone().lerp(tp, .5).add(V(0, .04*sn(i), 0));
      const a = p0.clone().lerp(mid, e), b = mid.clone().lerp(tp, e); s.position.copy(a.lerp(b, e)); s.material.opacity = .9*sn(k*PI); });
    // the vein path: fingertip, wrist, elbow, shoulder, neck, the eyes
    const B = kag.bones, path = [tp, K.wp(B.handL), K.wp(B.foreArmL), K.wp(B.upperArmL), K.wp(B.neck), lensAt(1)];
    const seg = []; let L = 0; for (let i = 1; i < path.length; i++){ const d = path[i].distanceTo(path[i - 1]); seg.push(d); L += d; }
    const at = u => { let w = u*L; for (let i = 0; i < seg.length; i++){ if (w <= seg[i] || i === seg.length - 1) return path[i].clone().lerp(path[i + 1], clamp(w/seg[i])); w -= seg[i]; } return path[0].clone(); };
    let front = sm(CLIMB0, CLIMB1, t)*.86 + .14*sm(CLIMB1 - .6, EYES + .3, t), fade = 1 - .55*sm(EYES + 2, EYES + 6, t);
    veins.forEach((line, l) => line.forEach((s, i) => { const u = i/(MV - 1); if (u > front || t < CLIMB0){ s.material.opacity = 0; return; }
      const p = at(u), toCam = cp.clone().sub(p).normalize(), off = .022 + .008*l;
      p.addScaledVector(toCam, off*(u < .85 ? 1 : .3)).add(V(.011*sn(i*.61 + l*2.1) + .006*sn(i*1.7 + l), .011*cs(i*.47 + l*1.3), .009*sn(i*.83 + l*3)).multiplyScalar(u < .85 ? 1 : .25));
      s.position.copy(p); const edge = Math.max(0, 1 - (front - u)/.06), trav = .5 + .5*sn(u*40 - t*6 + l);
      s.material.opacity = (u < .86 ? 1 : .5)*fade*(.35 + .25*trav + .5*edge)*(l === 0 ? 1 : .75); s.scale.setScalar((.010 + .012*edge)*(l === 0 ? 1.2 : 1)); }));
    const fp = at(Math.min(front, .84)); FRONT.copy(fp); armL.position.copy(fp).addScaledVector(cp.clone().sub(fp).normalize(), .12); armL.intensity = t < CLIMB0 ? 0 : (.8 + .4*sn(t*5))*(1 - sm(EYES, EYES + 3, t)) + .15;
    const hd = K.wp(B.head), hf = new THREE.Vector3(); B.head.getWorldDirection(hf); eyeL.position.copy(hd).addScaledVector(hf, .16).add(V(0, .05, 0));
    eyeL.intensity = t < EYES ? 0 : .5*sm(EYES, EYES + 1.2, t)*(1 + .15*sn(t*2.1)) + (t > 15.6 && t < 28.2 ? .25 : 0);
    // a soft amber catch on each lens of the glasses once the eyes are lit
    lensG.forEach((g, i) => { g.position.copy(lensAt(1 + i));
      g.material.opacity = t < EYES ? 0 : .5*sm(EYES, EYES + 1.5, t)*(.85 + .15*sn(t*3 + i)); g.scale.setScalar(.018 + .006*sn(t*2 + i)); }); }

  /* ---------- the system screen: a real panel in the air in front of him (16.6-28.3), then small at the top of his vision ---------- */
  const PAN = EP.sysPanel({ w: .3, h: .36 }); car.group.add(PAN.group); const PCH = Math.round(1024*.36/.3);
  const hud = EP.hud(ctx);
  const mmss = n => `${Math.floor(n/60)}:${String(n % 60).padStart(2, "0")}`;
  // the clock: it counts in real seconds, and at each skip it races down to where the picture lands
  const SEGS = [[29, 179], [34.0, 141], [38.4, 98], [42.6, 52], [46.6, 11]];
  const clockAt = t => { let i = 0; SEGS.forEach((g, k) => { if (t >= g[0]) i = k; }); const [t0, n0] = SEGS[i], n = n0 - Math.floor(t - t0);
    if (i > 0 && t < t0 + .55){ const [p0, q0] = SEGS[i - 1], from = q0 - Math.floor(t0 - p0), e = sm(0, .55, t - t0); return { n: Math.round(lerp(from, n0, e)), skip: 1 - sm(.4, .55, t - t0) }; }
    return { n, skip: 0 }; };
  const hpAt = t => { const i = HITS.filter(h => t >= h + .06).length; return { hp: HPV[i], lost: i && t < HITS[i - 1] + 1.4 ? HPV[i - 1] : null, k: i ? Math.exp(-(t - HITS[i - 1] - .06)/.35) : 0 }; };
  function panelAt(t){ const W = (a, b) => clamp((t - a)/(b - a));
    if (t < 16.7 || t >= 28.3 || !headL){ PAN.set(null); return; }
    PAN.group.position.set(headL.x - .05*sg, headL.y + .03, headL.z + .4); PAN.group.rotation.set(-.05, PI, 0);
    const T = Math.floor(t*24)/24;
    if (t < 22.15){ const op = sm(16.75, 17.25, t)*(1 - sm(21.7, 22.15, t)), k1 = W(17.35, 18.05), k2 = W(18.3, 19.15), un = W(19.3, 19.7);
      PAN.set({ open: op, head: "NOTICE", tag: "SYSTEM", foot: "SYNC 100%", t: T, lines: [
        { s: "AFTERLIGHT", size: 112, y: PCH*.45, k: k1, col: "a", w: 800, sp: .06, under: un }, { s: "has chosen you.", size: 70, y: PCH*.58, k: k2, col: "w", w: 600 },
        { s: "Welcome, Player.", size: 40, y: PCH*.72, k: W(19.9, 20.6), col: "d", w: 400, mono: true, sp: .08 }] }, `N${k1.toFixed(2)}${k2.toFixed(2)}${un.toFixed(2)}${T}`); return; }
    const op = sm(22.2, 22.6, t)*(1 - sm(27.9, 28.28, t)), k1 = W(22.85, 23.4), k2 = W(23.9, 24.2), k3 = W(24.35, 24.6), un = W(24.7, 25.0), hp = sm(25.3, 26.2, t);
    PAN.set({ open: op, head: "QUEST", tag: "NEW", foot: "FAIL: DEATH", t: T, lines: [
      { s: "Survive.", size: 150, y: PCH*.37, k: k1, col: "w", w: 800 }, { s: "TIME LIMIT", size: 44, y: PCH*.5, k: k2, col: "d", w: 400, mono: true, sp: .2 },
      { s: "3:00", size: 220, y: PCH*.72, k: k3, col: "a", w: 800, sp: .04, under: un }],
      bars: hp > 0 ? [{ y: PCH*.85, label: "HP", v: hp, txt: `${Math.round(100*hp)} / 100` }] : [] }, `Q${k1.toFixed(2)}${k2.toFixed(2)}${k3.toFixed(2)}${un.toFixed(2)}${hp.toFixed(2)}${T}`); }
  function hudAt(t){
    if (t >= 28.38 && t < 28.62){ hud.draw("K" + Math.floor(t*60), (x, W, H) => { x.save(); x.translate(120, 520); EP.sysDraw(x, 480, 230, { head: "NOTICE", tag: "ERROR", t, open: 1, glitch: .9,
        lines: [{ s: "Kagari?", size: 96, y: 172, k: 1, col: "a", w: 800 }] }); x.restore(); }); return; }
    if (t < 29){ hud.off(); return; }
    const c = clockAt(t), H = hpAt(t), op = sm(29.0, 29.4, t), T = Math.floor(t*30)/30, ph = (t - 29) % 1, tickF = c.skip ? 0 : 1 - sm(0, .3, ph);
    hud.draw(`T${c.n}${H.hp}${T}`, (x, W, Hh) => {
      // a hit: the edges of his vision go red for a moment
      if (H.k > .02){ const g = x.createRadialGradient(W/2, Hh/2, Hh*.28, W/2, Hh/2, Hh*.75); g.addColorStop(0, "rgba(255,40,30,0)"); g.addColorStop(1, `rgba(255,40,30,${.5*H.k})`); x.fillStyle = g; x.fillRect(0, 0, W, Hh); }
      // a skip: the picture tears into racing lines for half a second
      if (c.skip > .02){ x.save(); x.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++){ const y = (TK.hash(i, Math.floor(t*40), 3)*Hh), w = W*(.2 + .8*TK.hash(i, 2, Math.floor(t*40)));
          x.fillStyle = `rgba(255,214,150,${.16*c.skip})`; x.fillRect(TK.hash(i, 5, Math.floor(t*40))*(W - w), y, w, 1 + 3*TK.hash(i, 9, 1)); }
        x.font = `700 46px ${EP.SYS.FONT}`; x.textAlign = "center"; if ("letterSpacing" in x) x.letterSpacing = "18px"; x.fillStyle = `rgba(255,226,168,${.85*c.skip})`; x.shadowColor = "rgba(243,182,101,.9)"; x.shadowBlur = 18;
        x.fillText(">>  TIME SKIP  >>", W/2 + 9, Hh*.5);
        // how much time went by, and a dark roll bar running down the picture like fast-forwarded tape
        const j = SEGS.findIndex(g => t >= g[0] && t < g[0] + .6); if (j > 0){ const [p0, q0] = SEGS[j - 1], gone = q0 - Math.floor(SEGS[j][0] - p0) - SEGS[j][1];
          x.font = `400 34px ${EP.SYS.MONO}`; if ("letterSpacing" in x) x.letterSpacing = "10px"; x.shadowBlur = 10; x.fillStyle = `rgba(243,182,101,${.8*c.skip})`; x.fillText(`+${mmss(gone)}`, W/2 + 5, Hh*.5 + 58);
          const ry = ((t - SEGS[j][0])/.55)*Hh*1.2 - Hh*.1; x.globalCompositeOperation = "source-over"; x.shadowBlur = 0; const gr = x.createLinearGradient(0, ry - 90, 0, ry + 90);
          gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.5, `rgba(6,5,10,${.55*c.skip})`); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, ry - 90, W, 180); }
        x.restore(); }
      x.save(); x.translate(110, 84);
      EP.sysDraw(x, 500, 270, { open: op, a: 1 - sm(49.75, 50, t), head: "QUEST", tag: c.skip ? "SKIP" : "SURVIVE", t: T, hit: H.k, glitch: Math.max(c.skip*.6, H.k*.55),
        lines: [{ s: mmss(c.n), size: 98, y: 188, k: 1, col: c.n < 15 ? "r" : "a", w: 800, sp: .05 }],
        bars: [{ y: 228, label: "HP", v: H.hp/100, v0: H.lost !== null ? H.lost/100 : undefined, col: H.hp < 25 ? "r" : "a", txt: `${H.hp} / 100` }] });
      if (tickF > .02 && !c.skip){ x.globalCompositeOperation = "lighter"; const g = x.createRadialGradient(250, 150, 0, 250, 150, 150); g.addColorStop(0, `rgba(255,214,150,${.22*tickF})`); g.addColorStop(1, "rgba(243,182,101,0)"); x.fillStyle = g; x.fillRect(100, 40, 300, 220); }
      x.restore(); }); }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 6</b><span>Chosen</span></div>` }];
  const captions = [
    { t0: 17.4, t1: 21.6, who: "THE BOOK", line: "AFTERLIGHT has chosen you." }, { t0: 22.9, t1: 27.8, who: "THE BOOK", line: "QUEST: Survive. 3:00" },
    { t0: 28.38, t1: 28.62, who: "THE BOOK", line: "Kagari?" }];
  const fade = K.fade;
  // a tick for every real second the clock shows; none while it races
  const ticks = []; SEGS.forEach(([t0], i) => { const t1 = i < SEGS.length - 1 ? SEGS[i + 1][0] : 50; for (let u = t0 + (i ? 1 : 0); u < t1 - .05; u += 1) if (!HITS.some(h => u > h - .3 && u < h + .5)) ticks.push({ src: "gen/tick", t0: u, vol: .5 }); });
  const sounds = [
    { src: "gen/p6score", t0: 0, t1: 50, vol: t => .9*(1 - .45*sm(33, 34, t)) },
    { src: "gen/p6fight", t0: 29, t1: 50, vol: .85 },
    { src: "gen/melt", t0: 6.3, vol: .8 },
    { src: "gen/uiopen", t0: 16.7, vol: .8 }, { src: "gen/uitype", t0: 17.35, vol: .55 }, { src: "gen/uitype", t0: 18.3, vol: .5 }, { src: "gen/tick", t0: 19.3, vol: .45 }, { src: "gen/uitype", t0: 19.9, vol: .35 },
    { src: "gen/glitch", t0: 22.1, vol: .35 }, { src: "gen/uiopen", t0: 22.2, vol: .75 }, { src: "gen/uitype", t0: 22.85, vol: .55 }, { src: "gen/uitype", t0: 23.9, vol: .4 }, { src: "gen/tick", t0: 24.62, vol: .6 },
    { src: "gen/uitype", t0: 25.3, vol: .45 },
    { src: "gen/glitch", t0: 28.36, vol: .7 },
    { src: "gen/uiopen", t0: 29.0, vol: .5 },
    { src: "gen/groan", t0: REAR0 - .2, vol: .85 },
    ...HITS.map((h, i) => ({ src: "gen/strike", t0: h - 1.6, t1: h, vol: .45 })),
    ...HITS.map((h, i) => ({ src: "gen/impact", t0: h - .04, vol: i === 3 ? 1 : .9 })),
    ...HITS.map(h => ({ src: "gen/hpdown", t0: h + .1, vol: .55 })),
    ...SKIPS.map(s => ({ src: "gen/skip", t0: s - .02, vol: .7 })),
    { src: "gen/pain", t0: HITS[2] + .15, vol: .35 },
    { src: "gen/lanternhum", t0: REAR0, t1: 50, loop: true, vol: t => (.32 + .3*sm(REAR0 + 1, REAR1, t))*fade(REAR0, REAR0 + 1.5, 49.4, 50)(t) },
    { src: "gen/revrain", t0: 29, t1: 50, loop: true, vol: t => .12*fade(29, 31, 48, 50)(t) },
    { src: "gen/breath", t0: 44.2, t1: 50, loop: true, vol: t => .3*fade(44.2, 45.5, 49.3, 50)(t) },
    ...ticks];
  const cues = [
    { t: 0, id: "6.1", label: "total silence", hold: 3 }, { t: 6.3, id: "6.2", label: "the book melts into his hand", hold: 3 }, { t: 8.4, id: "6.3", label: "amber lines climb his arm", hold: 3 },
    { t: 16.7, id: "6.4", label: "SCREEN: AFTERLIGHT has chosen you.", hold: 3 }, { t: 22.2, id: "6.5", label: "SCREEN: QUEST: Survive. 3:00", hold: 3 },
    { t: 28.38, id: "6.6", label: "one frame: Kagari?", hold: 1 }, { t: REAR0, id: "6.7", label: "the Collector rears", hold: 3 }, { t: 29.0, id: "6.8", label: "the timer starts", hold: 2 },
    ...HITS.map((h, i) => ({ t: h, id: `6.${9 + i}`, label: `blow ${i + 1}, HP ${HPV[i + 1]}`, hold: 1.5 })), ...SKIPS.map((s, i) => ({ t: s, id: `6.s${i + 1}`, label: "time skip", hold: 1 }))];

  /* ---------- the shots ---------- */
  const wp = K.wp, head = () => wp(kag.bones.head), hdir = () => { const d = V(); kag.bones.head.getWorldDirection(d); return d; };
  const GRADE = { con: .08, warm: .08, sat: .92, vig: .3, lift: -.004 };
  const PANW = () => PAN.group.getWorldPosition(V());
  const LW = (dx, dy, dz) => C0W(headL.x + dx, headL.y + dy, headL.z + dz);
  const shakeHit = (t, k = 1) => K.shake(.035*k*imp(t, .18), 19);
  const CAMS = [
    t => { const tp = tipPt(), aim = tp.clone().lerp(BOOKP, .5*sm(1.2, 2.6, t)), pos = L2W(.82, 1.02, -.12).lerp(L2W(.8, 1.0, -.06), sm(0, 6, t)); K.look(pos, aim, 90, 0, .0004);
      K.focus(tp, .006, .014); K.grade({ ...GRADE, warm: .04, sat: .85, lift: -.008 }); },
    t => { const tp = tipPt(), B = kag.bones, el = wp(B.foreArmL), sh = wp(B.upperArmL), u = sm(CLIMB0, CLIMB1, t);
      const aim = u < .5 ? tp.clone().lerp(el, u*2) : el.clone().lerp(sh, (u - .5)*2), pos = L2W(.62, 1.12, -.52).lerp(L2W(.42, 1.2, -.62), sm(9, 15, t));
      K.look(pos, aim.lerp(BOOKP, .25*(1 - sm(8, 11, t))), 85, 0, .0005); K.focus(aim, .005, .012); K.grade({ ...GRADE, warm: .16, lift: .01*sm(7, 9, t) }); },
    t => { const h = head(), pos = h.clone().add(V(-.3, .02, -.78)).add(V(.02*sm(15, 16.6, t), 0, .03*sm(15, 16.6, t))); K.look(pos, h.clone().add(V(0, .03, 0)), 85, 0, .0005);
      K.focus(h, .004, .011); K.grade({ ...GRADE, warm: .1 }); },
    // beside him, from the passenger seat: his face lit amber by the screen, the screen sharp in front of him
    t => { const u = sm(16.6, 22, t), pos = LW(-sg*(.46 - .03*u), .03, -.2 + .04*u), pw = PANW(); K.look(pos, pw.clone().lerp(head(), .55), 24, 0, .0005);
      K.focus(pw, .004, .012); K.grade({ ...GRADE, warm: .1, lift: .004 }); },
    // through his eyes: the screen fills the view, the bonnet and the Collector's head soft beyond it
    t => { const pw = PANW(), pos = LW(0, .06, .15), aim = pw.clone().add(V(.004*sn(t*.7), .003*sn(t*.9) - .008, 0)); K.look(pos, aim, 26, .01*sn(t*.4), .0004);
      K.focus(pw, .006, .016); K.grade({ ...GRADE, warm: .06, vig: .4 }); },
    t => { const h = head(), lens = lensAt(1), pos = lens.clone().addScaledVector(hdir(), .26).add(V(0, .01, 0)); K.look(pos, lens, 85, 0, .0002);
      K.focus(lens, .008, .015); K.grade({ ...GRADE, warm: .14, lift: -.01 }); },
    t => { const h = head(), pos = h.clone().add(V(-.22, -.04, -.14)), aim = wpH().clone().lerp(V(0, 1.6, -4), .45 - .2*sm(REAR0, REAR1, t));
      K.look(pos, aim, 24, 0, .0011); K.shake(.004*sm(REAR0 + 1, REAR0 + 2, t)*(1 - sm(REAR1, REAR1 + 1.5, t)), 11); K.focus(wpH(), .0008, .004);
      K.grade({ con: .1, warm: -.06, sat: .9, vig: .26, lift: .006 }); },
    // from behind the passenger seat: his head and shoulder, and past him through the glass the bonnet the head comes down on
    t => { const pos = LW(-sg*.6, .08, -.55 + .05*sm(34, 38.4, t)), aim = LW(sg*.08, -.02, .79); K.look(pos, aim, 24, 0, .0009); shakeHit(t);
      K.focus(head(), .002, .008); K.grade({ con: .12, warm: -.02, sat: .92, vig: .3, lift: .004 }); },
    // outside, low, on his side: the whole car, the Collector coming down on the roof over him
    t => { const pos = LW(sg*1.83, -.52, -2.88 + .2*sm(38.4, 42.6, t)), aim = LW(-sg*.07, .78, 1.82); K.look(pos, aim, 24, 0, .0012); shakeHit(t, .6);
      K.focus(head(), .001, .005); K.grade({ con: .12, warm: -.04, sat: .9, vig: .28, lift: .006 }); },
    // from the dash: his face, the windscreen behind the camera bursting toward him
    t => { const h = head(), pos = LW(-sg*.1, .03, .56), aim = h.clone().add(V(0, .015, 0)); K.look(pos, aim, 50, 0, .0006); shakeHit(t, 1.3);
      K.focus(h, .004, .011); K.grade({ con: .12, warm: .02, sat: .9, vig: .34, lift: -.004 }); },
    t => { const h = head(), pos = h.clone().add(V(-.22, -.04, -.14)), aim = wpH().clone().lerp(V(0, 1.6, -4), .25); K.look(pos, aim, 24, 0, .0011); shakeHit(t);
      K.focus(wpH(), .0008, .004); K.grade({ con: .1, warm: -.06, sat: .9, vig: .3, lift: .004 }); }];
  const shotAt = t => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].t0) return i; return 0; };

  const apply = (t, dt, snap) => { K.T = t; scene.fog = fog; if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    IN.update(colT(t), dt); TK.LOOK.wet.value = .35;
    kagAt(t); carAt(t); collectorAt(t);
    solve(); const i = shotAt(t); blowsAt(t); panelAt(t); CAMS[i](t); amberAt(t); hudAt(t);
    const close = SH[i].mm >= 70; K.lens({ wet: .06, sheet: 0, drops: 0, streak: .2, hal: close ? .8 : .6, sun: null, shaft: 0 }); };

  const probe = id => { const T = K.T;
    return ({ P6_S01: { fingertip: tipPt(), book: BOOKP.clone() }, P6_S02: { veinFront: FRONT.clone(), fingertip: tipPt() }, P6_S03: { kagariHead: head() },
      P6_S03b: { screen: PANW(), kagariHead: head() }, P6_S04: { screen: PANW() }, P6_S05: { lens: lensAt(1) }, P6_S06: { collectorHead: wpH() },
      P6_S07: { kagariHead: head(), bonnetHit: IMP[0], collectorHead: wpH() }, P6_S08: { kagariHead: head(), roofHit: IMP[1], collectorHead: wpH() }, P6_S09: { kagariHead: head() }, P6_S10: { collectorHead: wpH() },
      AT: { colHead: wpH(), hits: IMP.map(p => p.toArray().map(v => +v.toFixed(2))), headL: headL && headL.toArray().map(v => +v.toFixed(2)), gap: IMP.map(p => +p.distanceTo(wpH()).toFixed(2)),
        handToHead: +K.wp(kag.bones.handR).distanceTo(head()).toFixed(2) } })[id] || {}; };
  const black = t => (t < .5 ? 1 - sm(0, .5, t) : 0) + (t > 49.7 ? sm(49.7, 50, t) : 0);
  return { title: "Chosen", dur: 50, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, kag, car, col, IN,
    dispose(){ hud.dispose(); PAN.dispose(); scene.remove(root); scene.fog = null; TK.LOOK.wet.value = 0; } };
};
