/* ============================================================
   AFTERLIGHT CREATURES (AC0) — the Collector (Part 3-5 boss of the train) and the yellow slit eyes.
   The Collector: 12 m long, 4 m tall, eyeless, six jointed limbs with blunt hooks, dark angular plates with gaps
   over six glowing lantern organs, low profile, no antennae. Procedural rig: groups per joint, tripod gait.
============================================================ */
const CRE = {};
CRE.PLATE = (p, n) => (n.y > .62 ? "#2b2533" : n.y < -.3 ? "#0f0d12" : "#1b1820");
CRE.collector = () => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.position.y = 2.05; body.name = "body";
  const organs = [], halos = [], legs = [], segs = [];
  const orgMat = TK.glowMat("#ffb35a", 2.2).clone();
  // six body segments, head to tail, each a stack of angular plates; the organs sit in the gaps between them
  const segZ = [3.45, 2.05, .65, -.75, -2.15, -3.55], segW = [3.0, 3.4, 3.6, 3.5, 3.1, 2.6];
  segZ.forEach((z, i) => { const w = segW[i], s = new THREE.Group(); s.position.z = z; body.add(s); segs.push(s); s.name = "segment " + (i + 1); s.userData.part = "plate segment " + (i + 1); s.userData.ex = new THREE.Vector3(0, 1.2 + i*.1, (i - 2.5)*.6);
    const p = [[TK.blk(w, 1.15, 1.45, .12, { taper: .72, taperZ: .9 }), CRE.PLATE],                                  // main plate, narrower at the top
      [TK.at(TK.blk(w*.45, .5, 1.3, .1, { taper: .3, shear: [0, -.25] }), [0, .78, -.05]), CRE.PLATE], [TK.at(TK.blk(w*.2, .45, .5, .1, { taper: .2, shear: [0, -.4] }), [0, 1.2, -.3]), CRE.PLATE],                               // dorsal ridge
      [TK.at(TK.blk(w*.82, .3, 1.2, .1), [0, -.68, 0]), "#121015"]];                                              // belly
    for (const sx of [-1, 1]) p.push([TK.at(TK.blk(1.0, .95, 1.35, .1, { taper: .6 }), [sx*(w*.5 + .05), -.15, 0], [0, 0, sx*.62]), CRE.PLATE], // side plates angled down
      [TK.at(TK.blk(.05, .04, 1.0, .4), [sx*w*.3, .6, 0], [0, 0, sx*.5]), "#3a3145"]);                          // sheen on the plate edge
    s.add(TK.model(p, { wear: .05 })); });
  // lantern organs between the plates (six), each with a halo: the warm light you see through the gaps
  for (let i = 0; i < 6; i++){ const z = segZ[i] - .7, o = new THREE.Mesh(TK.ellip([0, .15, z], .6, .45, .32, 18, 12), orgMat); body.add(o); organs.push(o);
    const cage = TK.model([[TK.at(TK.blk(segW[i]*.7, .08, .18, .3), [0, .62, z]), "#141217", "s"], [TK.at(TK.blk(.08, .5, .14, .3), [-.3, .2, z], [0, 0, .2]), "#141217", "s"], [TK.at(TK.blk(.08, .5, .14, .3), [.3, .2, z], [0, 0, -.2]), "#141217", "s"]]); body.add(cage);
    halos.push(TK.halo(body, [0, .3, z], "#ffb35a", 2.6, .5)); }
  organs.forEach((o, i) => { o.userData.part = "lantern organ"; });
  // the head: eyeless wedge with two blunt jaw plates; no antennae
  const head = new THREE.Group(); head.position.set(0, -.1, 4.4); body.add(head); head.name = "head"; head.userData.part = "head"; head.userData.ex = new THREE.Vector3(0, .4, 2.2);
  head.add(TK.model([[TK.at(TK.blk(2.7, 1.1, 1.5, .14, { taper: .7, taperZ: .55, shear: [0, -.1] }), [0, .05, .6]), CRE.PLATE], [TK.at(TK.blk(1.5, .4, 1.2, .1, { taper: .45 }), [0, .65, .4]), CRE.PLATE],
    [TK.at(TK.blk(1.6, .12, .3, .2), [0, -.18, 1.2]), "#0b0a0d"], [TK.at(TK.blk(.06, .04, 1.1, .4), [-.5, .38, .55], [0, .2, .4]), "#3a3145"], [TK.at(TK.blk(.06, .04, 1.1, .4), [.5, .38, .55], [0, -.2, -.4]), "#3a3145"]], { wear: .04 }));
  const jaws = [-1, 1].map(sx => { const j = new THREE.Group(); j.position.set(sx*.45, -.3, .95); head.add(j);
    j.add(TK.model([[TK.at(TK.blk(.55, .22, .95, .1, { taper: .55, taperZ: .5 }), [0, 0, .4], [0, sx*-.25, 0]), CRE.PLATE], [TK.at(TK.blk(.3, .1, .3, .3), [sx*-.1, -.05, .85]), "#0e0c10"]])); return j; });
  const mouthGlow = TK.halo(head, [0, -.25, 1.3], "#ffb35a", 1.2, .0);
  // tail: two tapering plates
  const tail = new THREE.Group(); tail.position.set(0, -.05, -4.3); body.add(tail); tail.userData.part = "tail"; tail.userData.ex = new THREE.Vector3(0, .3, -2);
  tail.add(TK.model([[TK.at(TK.blk(2.2, .9, 1.3, .12, { taper: .7, taperZ: .7 }), [0, 0, -.4]), CRE.PLATE], [TK.at(TK.blk(1.3, .6, 1.1, .1, { taper: .5, taperZ: .4 }), [0, -.05, -1.3]), CRE.PLATE]]));
  // six legs on segments 1, 3, 5: coxa (yaw) > femur (lift) > tibia (bend) > blunt hook
  const LF = 2.3, LT = 3.1;
  [0, 2, 4].forEach((si, k) => { for (const sx of [-1, 1]){
    const hip = new THREE.Group(); hip.position.set(sx*segW[si]*.52, -.1, segZ[si]); body.add(hip); hip.userData.part = "limb"; hip.userData.ex = new THREE.Vector3(sx*2, .5, 0);
    const fem = new THREE.Group(); hip.add(fem); const tib = new THREE.Group(); tib.position.x = sx*LF; fem.add(tib);
    hip.add(TK.model([[TK.ellip([0, 0, 0], .5, .45, .5, 14, 10), CRE.PLATE]]));
    fem.add(TK.model([[TK.at(TK.blk(LF, .66, .7, .14, { taper: .75 }), [sx*LF/2, 0, 0]), CRE.PLATE], [TK.at(TK.blk(LF*.8, .14, .2, .3), [sx*LF/2, .27, 0]), "#2b2533"],
      [TK.ellip([sx*LF, 0, 0], .3, .3, .3, 12, 8), "#151219"]]));
    tib.add(TK.model([[TK.at(TK.blk(LT, .55, .58, .12, { taper: .5 }), [sx*LT/2, 0, 0]), CRE.PLATE], [TK.at(TK.blk(LT*.7, .1, .14, .3), [sx*LT*.45, .2, 0]), "#2b2533"],
      ...[.3, .5, .7].map(t => [TK.at(TK.blk(.06, .18, .3, .2), [sx*LT*t, .22, 0]), "#3a3145"])]));
    const hook = new THREE.Group(); hook.position.x = sx*LT; tib.add(hook);
    hook.add(TK.model([[TK.at(TK.blk(.42, .7, .46, .14, { taper: .6, bend: .4 }), [sx*.05, -.25, 0], [0, 0, sx*.4]), "#0f0d12", "s"], [TK.ellip([sx*.18, -.48, 0], .2, .18, .2, 10, 8), "#0f0d12", "s"]]));
    legs.push({ hip, fem, tib, hook, sx, k, tri: (k + (sx > 0 ? 0 : 1)) % 2 }); } });
  // under-glow on the floor: the organs light the ground under it
  const floorGlow = TK.halo(g, [0, .05, 0], "#ffb35a", 9, .14);
  const S = { state: "idle" };
  // solve the leg so the hook rests on the ground (two-bone IK in the leg's vertical plane)
  const solve = (L, reach, h) => { const d = Math.min(Math.hypot(reach, h), LF + LT - .01), a = Math.atan2(h, reach);
    const c1 = (LF*LF + d*d - LT*LT)/(2*LF*d), c2 = (LF*LF + LT*LT - d*d)/(2*LF*LT);
    return [a + Math.acos(Math.max(-1, Math.min(1, c1))), PI - Math.acos(Math.max(-1, Math.min(1, c2)))]; };
  return { group: g, states: ["idle", "crawl", "pulse", "attack"], stateLabels: { idle: "Idle (breathing)", crawl: "Crawl", pulse: "Organ pulse", attack: "Attack (front limbs)" },
    setState(s){ S.state = s; },
    update(t){ const st = S.state, breath = sn(t*1.1);
      body.position.y = 2.05 + breath*.04 + (st === "crawl" ? sn(t*5)*.06 : 0); body.rotation.x = st === "attack" ? -.16 - Math.max(0, sn(t*1.6))*.08 : 0; body.position.z = st === "attack" ? -.4 : 0;
      segs.forEach((s, i) => { s.rotation.y = st === "crawl" ? sn(t*2.5 - i*.7)*.03 : sn(t*.6 - i*.5)*.01; s.position.y = sn(t*1.1 - i*.6)*.03; });
      legs.forEach(L => { const ph = t*(st === "crawl" ? 5 : .8) + L.tri*PI, swing = st === "crawl" ? sn(ph) : sn(ph)*.08, lift = st === "crawl" ? Math.max(0, cs(ph))*.55 : 0;
        L.hip.rotation.y = L.sx*swing*.32 + L.sx*(L.k - 1)*-.45;
        let reach = 2.7, h = -(2.0 + body.position.y - 2.05 - .1) + lift; const front = L.k === 0 && st === "attack";
        if (front){ const st2 = Math.max(0, sn(t*1.6)); reach = 2.6 + st2*1.0; h = 1.4 - st2*2.6; L.hip.rotation.y = L.sx*-.7; }
        const [a1, a2] = solve(L, reach, h); L.fem.rotation.z = L.sx*a1; L.tib.rotation.z = -L.sx*a2; L.hook.rotation.z = L.sx*(a2 - a1)*.6; });
      const pulse = st === "pulse" ? .5 + .5*Math.pow(Math.max(0, sn(t*3)), 3)*1.6 : st === "attack" ? .9 + sn(t*8)*.2 : .75 + sn(t*1.1)*.12;
      orgMat.color.copy(TK.lin("#ffb35a")).multiplyScalar(1.2 + pulse*1.8);
      halos.forEach((hh, i) => { const q = pulse*(1 + sn(t*3 - i*.8)*.15); hh.material.opacity = .35*q; hh.scale.setScalar(2.2*(.8 + q*.4)); });
      floorGlow.material.opacity = .08 + pulse*.08;
      const open = st === "attack" ? Math.max(0, sn(t*1.6 + .6))*.5 : .05; jaws.forEach((j, i) => j.rotation.y = (i ? -1 : 1)*-open); mouthGlow.material.opacity = open*.9; } };
};
/* the yellow slit eyes in the dark (Episode 2 tease). Bible only, no sheet: a proposal */
CRE.eyes = () => { const g = new THREE.Group(), eyes = [];
  const voidM = new THREE.MeshBasicMaterial({ color: 0x050407 }); const v = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48), voidM); v.position.z = -.05; g.add(v); v.userData.part = "darkness";
  for (const sx of [-1, 1]){ const e = new THREE.Group(); e.position.set(sx*.62, 1.6, 0); g.add(e);
    const s = new THREE.Shape(); s.moveTo(-.42, 0); s.quadraticCurveTo(0, .22, .42, 0); s.quadraticCurveTo(0, -.22, -.42, 0);
    const iris = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), TK.glowMat("#ffd23a", 2.2).clone()); e.add(iris); iris.rotation.z = sx*-.12;
    const slit = new THREE.Mesh(TK.at(TK.blk(.06, .4, .01, .5), [0, 0, .01]), new THREE.MeshBasicMaterial({ color: 0x080503 })); e.add(slit); e.userData.slit = slit;
    TK.halo(e, [0, 0, -.02], "#ffd23a", 1.6, .35); eyes.push(e); }
  v.position.y = 1.6;
  const S = { state: "open", t0: 0 };
  return { group: g, states: ["open", "closed", "blink", "narrow"], stateLabels: { open: "Open", closed: "Closed (dark)", blink: "Slow blink", narrow: "Narrowed" },
    setState(s){ S.state = s; },
    update(t){ const st = S.state; let k = st === "closed" ? 0 : st === "narrow" ? .45 : 1; if (st === "blink"){ const ph = (t*.35) % 1; k = ph < .12 ? cs(ph/.12*PI)*.5 + .5 : 1; }
      eyes.forEach(e => { e.scale.y += (Math.max(.02, k) - e.scale.y)*.2; e.visible = e.scale.y > .03; e.userData.slit.scale.x = .8 + sn(t*.7)*.15; }); } };
};
