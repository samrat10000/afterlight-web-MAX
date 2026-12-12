/* ============================================================
   EPISODE 1, PART 6 · "Chosen" (50 s), staged from SCRIPT.md v2.1 (Part 6), the shot pack (P6_S01-S07) and SOUND_CUES.md (Claude, 12-12).
   The title drop. His fingertip touches the book and everything goes silent. The book melts into his hand like light into water;
   amber lines climb his arm and his eyes glow amber behind the red glasses. In his vision, stroke by stroke in Haru's hand:
   "AFTERLIGHT has chosen you." Then "QUEST: Survive. 3:00". For a moment a different line, "Kagari?", in the same hand. Gone.
   The Collector rears back above the wreck, its lanterns flaring; the timer, 2:59 and counting, ticks like a pen tapping.
   Kagari, pinned, looks up at it and doesn't look away. No dialogue: the writing is drawn into the picture (EP.hud), so it is in
   the MP4 too, and the captions track carries the same words for anyone watching with captions on.
   Picks up where Part 5 ends: the crushed car in the carriage, the glovebox open on the book, his hand just short of it, the
   Collector's head down on the bonnet.
============================================================ */
EP.PARTS[6] = (ctx) => {
  const { scene, cam } = ctx, K = EP.K3(ctx), { V, sn, PI, clamp, sm, lerp } = K, cs = Math.cos;
  const shot = (id, t0, t1, mm, size, label) => ({ id, t0, t1, mm, size, label });
  const SH = [
    shot("P6_S01", 0, 6, 90, "ECU", "P6 S01  ECU 90 mm, tactile side. One fingertip touches the book and holds. Total silence."),
    shot("P6_S02", 6, 15, 85, "ECU", "P6 S02  ECU 85 mm, side macro. The book melts into his hand like light into water; amber lines climb his arm."),
    shot("P6_S03", 15, 22, 85, "CU", "P6 S03  CU 85 mm, inside his eyeline. Amber in his eyes behind the red glasses. In his vision: \"AFTERLIGHT has chosen you.\""),
    shot("P6_S04", 22, 28, 65, "CU", "P6 S04  CU 65 mm, over the seat. \"QUEST: Survive. 3:00\""),
    shot("P6_S05", 28, 29, 85, "ECU", "P6 S05  ECU 85 mm, the glasses. For a moment a different line in the same hand: \"Kagari?\" Gone."),
    shot("P6_S06", 29, 40, 24, "WS", "P6 S06  WS 24 mm, up from his seat. The Collector rears back above the wreck, lanterns flaring. The timer: 2:59, and counting."),
    shot("P6_S07", 40, 50, 85, "CU", "P6 S07  CU 85 mm, under his eyeline. Pinned, he looks up at it and doesn't look away. Only the timer ticks.")];
  const TOUCH = 2.4, MELT0 = 6.6, MELT1 = 11.6, CLIMB0 = 8.0, CLIMB1 = 14.2, EYES = 13.9, REAR0 = 29.4, REAR1 = 35.2;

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
    kag.amberEyes = t >= EYES;
    kag.exprLock = t < TOUCH ? "fear" : t < 8.6 ? "worried" : t < EYES ? "closed" : t < 40 ? "amber" : "determined";
    K.eyes(kag, t < 15 ? .9*(1 - sm(13.9, 15.5, t)) : 0, t < 15 ? -.4 : .35*up + .05); }

  /* ---------- the Collector: on the bonnet, breathing slow; it rears back over the wreck (29.4-35.2), its lanterns flare, the head
     comes down to look at him ---------- */
  const colT = t => 38 + (t + 17)*.22;   // its clock runs on from Part 5's slow motion
  function collectorAt(t){ const r = sm(REAR0, REAR1, t), ov = .06*sm(REAR1 - 1, REAR1, t)*(1 - sm(REAR1, REAR1 + 2.4, t));
    col.setState(t < REAR0 ? "idle" : t < REAR1 + .8 ? "attack" : "pulse");
    rearG.position.set(0, .35*r, -6.66 + .55*r); rearG.rotation.set(-(.64*r + ov) + .012*sn(t*1.1)*r, 0, 0);
    col.update(colT(t) + (t > REAR0 ? (t - REAR0)*.6 : 0));
    if (cHead) cHead.rotation.x = .18 - .4*sm(REAR0 + .4, REAR0 + 3, t) + .78*sm(REAR1 - .4, REAR1 + 3.5, t) + .02*sn(t*1.3);
    const hp = wpH(); colL.position.copy(hp).add(V(0, -.6, 1.2)); colL.intensity = 1.2 + 3.6*sm(REAR0 + 1, REAR1, t) + .5*sn(t*2.3)*sm(REAR0, REAR1, t);
    flare.position.copy(hp).add(V(0, -1.0, -1.6)); flare.material.opacity = .32*sm(REAR0 + 1.5, REAR1, t)*(.8 + .2*sn(t*3.1));
    rimL.position.copy(hp).add(V(-1.6, .4, -1.2)); rimL.intensity = .3 + 1.6*sm(REAR0, REAR1, t); }
  const wpH = () => cHead ? K.wp(cHead) : V(0, 1.5, -2);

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

  /* ---------- the writing in his vision (EP.hud): Haru's hand, stroke by stroke ---------- */
  const hud = EP.hud(ctx);
  const tleft = t => Math.max(0, 179 - Math.floor(t - 29.0));
  const mmss = n => `${Math.floor(n/60)}:${String(n % 60).padStart(2, "0")}`;
  function hudAt(t){ const W = (a, b) => clamp((t - a)/(b - a)), F = (a, b, c, d) => sm(a, b, t)*(1 - sm(c, d, t));
    if (t >= 15.6 && t < 21.9){ const a = F(15.5, 15.7, 21.2, 21.9), k1 = W(15.8, 17.0), k2 = W(17.3, 18.6), un = W(18.8, 19.3), key = `A${k1.toFixed(3)}${k2.toFixed(3)}${un.toFixed(2)}${a.toFixed(2)}`;
      hud.draw(key, x => hud.write(x, [{ s: "AFTERLIGHT", size: 104, y: 560, k: k1, a, w: 700, under: un }, { s: "has chosen you.", size: 70, y: 660, k: k2, a }])); return; }
    if (t >= 22.3 && t < 28.0){ const a = F(22.2, 22.4, 27.5, 28.0), fk = W(22.4, 23.2), k1 = W(23.0, 24.3), k2 = W(24.6, 25.15), un = W(25.3, 25.7), key = `Q${fk.toFixed(3)}${k1.toFixed(3)}${k2.toFixed(3)}${un.toFixed(2)}${a.toFixed(2)}`;
      hud.draw(key, x => { hud.frame(x, 360, 620, 560, 330, fk, a); hud.write(x, [{ s: "QUEST: Survive.", size: 70, y: 590, k: k1, a }, { s: "3:00", size: 130, y: 735, k: k2, a, w: 700, under: un }]); }); return; }
    if (t >= 28.38 && t < 28.62){ hud.draw("K", x => hud.write(x, [{ s: "Kagari?", size: 92, y: 650, k: 1, a: 1 }])); return; }
    if (t >= 29.0){ const n = tleft(t), ph = (t - 29) % 1, a = F(29.0, 29.25, 49.6, 50), k1 = W(29.05, 29.5), flash = 1 - sm(0, .35, ph), key = `T${n}${k1.toFixed(3)}${flash.toFixed(2)}${a.toFixed(2)}`;
      hud.draw(key, x => { hud.write(x, [{ s: "QUEST: Survive.", size: 44, y: 150, k: k1, a: a*.8 }, { s: mmss(n), size: 96, y: 250, k: k1, a: a*(.82 + .18*flash) }]);
        if (flash > .02){ x.save(); x.globalAlpha = .35*flash*a; x.globalCompositeOperation = "lighter"; const g = x.createRadialGradient(360, 220, 0, 360, 220, 140); g.addColorStop(0, "rgba(255,214,150,.6)"); g.addColorStop(1, "rgba(243,182,101,0)"); x.fillStyle = g; x.fillRect(200, 100, 320, 240); x.restore(); } }); return; }
    hud.off(); }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 6</b><span>Chosen</span></div>` }];
  const captions = [
    { t0: 15.8, t1: 21.6, who: "THE BOOK", line: "AFTERLIGHT has chosen you." }, { t0: 23.0, t1: 27.8, who: "THE BOOK", line: "QUEST: Survive. 3:00" },
    { t0: 28.38, t1: 28.62, who: "THE BOOK", line: "Kagari?" }];
  const fade = K.fade;
  const sounds = [
    { src: "gen/p6score", t0: 0, t1: 50, vol: .9 },
    { src: "gen/melt", t0: 6.3, vol: .8 },
    { src: "gen/pen", t0: 8.4, vol: .22 }, { src: "gen/pen", t0: 10.2, vol: .2 }, { src: "gen/pen", t0: 12.0, vol: .24 },
    { src: "gen/pen", t0: 15.8, vol: .55 }, { src: "gen/pen", t0: 17.3, vol: .5 }, { src: "gen/tick", t0: 18.75, vol: .5 },
    { src: "gen/pen", t0: 23.0, vol: .55 }, { src: "gen/pen", t0: 24.6, t1: 25.3, vol: .5 }, { src: "gen/tick", t0: 25.3, vol: .55 },
    { src: "gen/penrev", t0: 28.4, vol: .6 },
    { src: "gen/groan", t0: REAR0 - .2, vol: .85 },
    { src: "gen/lanternhum", t0: REAR0, t1: 50, loop: true, vol: t => (.32 + .3*sm(REAR0 + 1, REAR1, t) - .28*sm(40, 41.5, t))*fade(REAR0, REAR0 + 1.5, 49.4, 50)(t) },
    { src: "gen/revrain", t0: 29, t1: 50, loop: true, vol: t => .14*fade(29, 31, 39.5, 41)(t) },
    { src: "gen/breath", t0: 40, t1: 50, loop: true, vol: t => .3*fade(40, 41.5, 49.3, 50)(t) },
    ...[...Array(21)].map((_, i) => ({ src: "gen/tick", t0: 29.0 + i, vol: .62 - (i % 2)*.06 }))];
  const cues = [
    { t: 0, id: "6.1", label: "total silence", hold: 3 }, { t: 6.3, id: "6.2", label: "the book melts into his hand", hold: 3 }, { t: 8.4, id: "6.3", label: "amber lines climb his arm", hold: 3 },
    { t: 15.8, id: "6.4", label: "POP-UP: AFTERLIGHT has chosen you.", hold: 3 }, { t: 23.0, id: "6.5", label: "POP-UP: QUEST: Survive. 3:00", hold: 3 },
    { t: 28.38, id: "6.6", label: "one frame: Kagari?", hold: 1 }, { t: REAR0, id: "6.7", label: "the Collector rears", hold: 3 }, { t: 29.0, id: "6.8", label: "timer tick, pen on wood", hold: 2 },
    { t: 40, id: "6.9", label: "silence, only ticks", hold: 3 }];

  /* ---------- the shots ---------- */
  const wp = K.wp, head = () => wp(kag.bones.head), hdir = () => { const d = V(); kag.bones.head.getWorldDirection(d); return d; };
  const GRADE = { con: .08, warm: .08, sat: .92, vig: .3, lift: -.004 };
  const CAMS = [
    t => { const tp = tipPt(), aim = tp.clone().lerp(BOOKP, .5*sm(1.2, 2.6, t)), pos = L2W(.82, 1.02, -.12).lerp(L2W(.8, 1.0, -.06), sm(0, 6, t)); K.look(pos, aim, 90, 0, .0004);
      K.focus(tp, .006, .014); K.grade({ ...GRADE, warm: .04, sat: .85, lift: -.008 }); },
    t => { const tp = tipPt(), B = kag.bones, el = wp(B.foreArmL), sh = wp(B.upperArmL), u = sm(CLIMB0, CLIMB1, t);
      const aim = u < .5 ? tp.clone().lerp(el, u*2) : el.clone().lerp(sh, (u - .5)*2), pos = L2W(.62, 1.12, -.52).lerp(L2W(.42, 1.2, -.62), sm(9, 15, t));
      K.look(pos, aim.lerp(BOOKP, .25*(1 - sm(8, 11, t))), 85, 0, .0005); K.focus(aim, .005, .012); K.grade({ ...GRADE, warm: .16, lift: .01*sm(7, 9, t) }); },
    t => { const h = head(), pos = h.clone().add(V(-.3, .02, -.78)).add(V(.02*sm(15, 22, t), 0, .03*sm(15, 22, t))); K.look(pos, h.clone().add(V(0, .03, 0)), 85, 0, .0005);
      K.focus(h, .004, .011); K.grade({ ...GRADE, warm: .1 }); },
    t => { const h = head(), pos = L2W(.42, 1.3, -1.05).lerp(L2W(.36, 1.28, -.98), sm(22, 28, t)); K.look(pos, h.clone().add(V(0, -.02, 0)), 65, 0, .0006);
      K.focus(h, .004, .011); K.grade({ ...GRADE, warm: .06, vig: .34 }); },
    t => { const h = head(), lens = lensAt(1), pos = lens.clone().addScaledVector(hdir(), .26).add(V(0, .01, 0)); K.look(pos, lens, 85, 0, .0002);
      K.focus(lens, .008, .015); K.grade({ ...GRADE, warm: .14, lift: -.01 }); },
    t => { const h = head(), pos = h.clone().add(V(-.22, -.04, -.14)), aim = wpH().clone().lerp(V(0, 1.6, -4), .45 - .2*sm(REAR0, REAR1, t));
      K.look(pos, aim, 24, 0, .0011); K.shake(.004*sm(REAR0 + 1, REAR0 + 2, t)*(1 - sm(REAR1, REAR1 + 1.5, t)), 11); K.focus(wpH(), .0008, .004);
      K.grade({ con: .1, warm: -.06, sat: .9, vig: .26, lift: .006 }); },
    t => { const h = head(), pos = h.clone().add(V(-.36, -.05, -.94)).add(V(.02, .015, .05).multiplyScalar(sm(40, 50, t)));
      K.look(pos, h.clone().add(V(0, .02, 0)), 85, 0, .0004); K.focus(h, .004, .011); K.grade({ con: .1, warm: 0, sat: .9, vig: .34, lift: -.006 }); }];
  const shotAt = t => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].t0) return i; return 0; };

  const apply = (t, dt, snap) => { K.T = t; scene.fog = fog; if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    IN.update(colT(t), dt); TK.LOOK.wet.value = .35;
    kagAt(t); carAt(t); collectorAt(t);
    const i = shotAt(t); CAMS[i](t); amberAt(t); hudAt(t);
    const close = SH[i].mm >= 70; K.lens({ wet: .06, sheet: 0, drops: 0, streak: .2, hal: close ? .8 : .6, sun: null, shaft: 0 }); };

  const probe = id => { const T = K.T;
    return ({ P6_S01: { fingertip: tipPt(), book: BOOKP.clone() }, P6_S02: { veinFront: FRONT.clone(), fingertip: tipPt() }, P6_S03: { kagariHead: head() }, P6_S04: { kagariHead: head() },
      P6_S05: { lens: lensAt(1) }, P6_S06: { collectorHead: wpH() }, P6_S07: { kagariHead: head() } })[id] || {}; };

  const black = t => (t < .5 ? 1 - sm(0, .5, t) : 0) + (t > 49.7 ? sm(49.7, 50, t) : 0);
  return { title: "Chosen", dur: 50, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, kag, car, col, IN,
    dispose(){ hud.dispose(); scene.remove(root); scene.fog = null; TK.LOOK.wet.value = 0; } };
};
