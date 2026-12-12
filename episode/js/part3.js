/* ============================================================
   EPISODE 1, PART 3 · "Starlight" (54 s), staged from SCRIPT.md v2.1 and shots.json P3_S01-P3_S06 (Claude, 12-12).
   A grey afternoon on the school roof. Mina calls the starlight: the cloud opens over her, a spear of cold light falls onto the
   training target and leaves crystals round its foot, and three students film it. Director Sugi comes out of the stair door with
   the Bureau's offer (S01). Her phone buzzes: KAGARI. She looks at the students, who are filming her, and declines. The clouds
   close, the rain comes, the light in her hand goes out. The voicemail comes in; we hear it (G02), she doesn't play it.
   Sam's rule (12-12): every shot reads on its own, so three shots are added: P3_S02b (the students filming), P3_S03b (Mina
   listening) and P3_S04a/S04b (the phone ringing, the thumb on Decline), and the part ends on a wide of Mina alone (P3_S06b).
   The narrator's line (N04) isn't recorded yet: it's on screen as a caption, and the file slot vo/N04_v2.mp3 is wired.
   The world is a pure function of t; each shot only places the camera.
============================================================ */
EP.PARTS[3] = (ctx) => {
  const { scene, cam } = ctx, K = EP.K3(ctx), { V, sn, PI, clamp, sm, lerp } = K, cs = Math.cos;
  const S = window.SHOTS ? SHOTS.shots.filter(s => s.part === 3 && s.variant === "primary") : [], meta = id => S.find(s => s.id === id) || {};
  const shot = (id, t0, t1, mm, size, label) => ({ id, t0, t1, mm: mm || meta(id).lens_mm, size: size || meta(id).shot_size, label });
  const SH = [
    shot("P3_S01", 0, 5, 32, "WS", "P3 S01  WS 32 mm. The school roof, a grey afternoon. Mina alone in the middle, facing the training target. Three students by the stair hut, phones out."),
    shot("P3_S02", 5, 11.6, 35, "WS", "P3 S02  WS 35 mm, low. The cloud opens over Mina; she lifts her hand to it, and a spear of starlight falls onto the target. Crystals."),
    shot("P3_S02b", 11.6, 15, 40, "MS", "P3 S02b  MS 40 mm. Added: over a student's shoulder, the phone recording the light, the crystals beyond."),
    shot("P3_S03", 15, 21.3, 55, "MS", "P3 S03  MS 55 mm, over Mina's shoulder. Director Sugi comes out of the stair door with a contract. \"Your brother does honest work for us.\""),
    shot("P3_S03b", 21.3, 25, 70, "CU", "P3 S03b  CU 70 mm. Added: Mina listening. \"It's safer. For both of you.\""),
    shot("P3_S04a", 25, 28.4, 100, "ECU", "P3 S04a  ECU 100 mm. Added: her phone buzzing in her hand. KAGARI."),
    shot("P3_S04", 28.4, 31.2, 85, "CU", "P3 S04  CU 85 mm. Mina looks up at the students. They're filming her."),
    shot("P3_S04b", 31.2, 33, 100, "ECU", "P3 S04b  ECU 100 mm. Added: her thumb on Decline."),
    shot("P3_S05", 33, 40, 55, "CU", "P3 S05  CU 55 mm. The cloud closes, the rain comes, and the light in her hand goes out."),
    shot("P3_S06", 40, 48.6, 70, "CU", "P3 S06  CU 70 mm. A voicemail, KAGARI, 0:11, rain on the glass. She doesn't play it. We hear it."),
    shot("P3_S06b", 48.6, 54, 28, "WS", "P3 S06b  WS 28 mm. Added: Mina alone on the roof in the rain. \"She kept that message. Eleven seconds. Most of it rain.\"")];

  /* ---------- build ---------- */
  const root = new THREE.Group(); root.name = "part 3"; scene.add(root);
  const RD = EP.roofDay(); root.add(RD.group);
  const sky = EP.skyDome({ hole: RD.holeDir, cover: .8, lo: "#5e6772", hi: "#b1b9c2", hor: "#a3abb4", deep: "#0f1d40", rim: "#eaf2ff" }); root.add(sky.mesh);
  const mina = CAST.mina(), sugi = CAST.sugi(), kids = ["varsity", "striped", "varsity"].map(k => CAST.crowd(k));
  for (const r of [mina, sugi, ...kids]){ RD.group.add(r.group); r.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  // the light that stays in her hand after the throw
  const glow = FX.sprite(FX.glowTex(), "#cfe6ff", .42); glow.userData.halo = true; glow.position.set(0, -.07, .02); mina.bones.handR.add(glow);
  const glow2 = FX.sprite(FX.starTex(), "#ffffff", .5); glow2.userData.halo = true; glow2.position.copy(glow.position); mina.bones.handR.add(glow2);
  const hLight = new THREE.PointLight(TK.lin("#cfe6ff"), 0, 2.2, 2); hLight.position.copy(glow.position); mina.bones.handR.add(hLight);
  // her phone: the call, the decline, the voicemail; a thumb that presses Decline
  const mPhone = mina.props.phone, mScr = mPhone && mPhone.children[0] && mPhone.children[0].userData.screen, PT = EP.minaPhoneTex();
  if (mScr) mScr.material.map = PT.tex;
  const pLight = new THREE.PointLight(TK.lin("#bcd2ff"), 0, .9, 2); pLight.position.set(0, 0, .1); if (mPhone) mPhone.children[0].add(pLight);
  const thumb = new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 8), new THREE.MeshStandardMaterial({ color: TK.lin("#e7bd98"), roughness: .6 })); thumb.scale.set(1, 1.9, .8); thumb.visible = false; if (mPhone) mPhone.children[0].add(thumb);
  // the students' phones show what they're recording
  kids.forEach((r, i) => { if (!r.props.phone){ const w = new THREE.Group(), ph = PROP.phone("generic"); ph.position.set(-.01, -.09, .03); w.add(ph); r.bones.handR.add(w); w.visible = false; r.props.phone = w; }
    const p = r.props.phone && r.props.phone.children[0], sc = p && p.userData.screen; if (sc) sc.material.map = EP.recTex(i + 1);
    if (p){ const l = new THREE.PointLight(TK.lin("#dce8ff"), 0, .9, 2); l.position.set(0, 0, .12); p.add(l); r.pl = l; } });
  const fog = new THREE.FogExp2(TK.lin("#a3abb4"), .011);

  /* ---------- the marks (SET.roof: floor at y 0, parapet at x ±6, z ±4.5, stair hut door at (-4.2, -1.67) facing +z) ---------- */
  const M0 = V(.6, 0, -1.0), MS = V(-.55, 0, -1.1), SG = V(-2.45, 0, -1.15), DOOR = V(-4.2, 0, -1.3), IN = V(-4.2, 0, -2.0);
  const KIDS = [V(-2.55, 0, .35), V(-3.2, 0, .95), V(-2.0, 0, 1.15)];
  const disc = RD.disc, sky0 = RD.sky;

  /* ---------- the clock of the light ---------- */
  const brk = t => sm(5.0, 8.6, t)*(1 - .3*sm(13, 30, t))*(1 - sm(32.4, 36.5, t)); // how far the cloud is open
  const SP0 = 9.6, HIT = 10.3;
  const hitK = t => t < HIT ? 0 : Math.exp(-(t - HIT)*2.6);
  const grow = t => sm(HIT, HIT + .9, t);
  const rainK = t => sm(32.8, 36.0, t);
  const flick = t => .72 + .28*sn(t*31)*sn(t*7.3 + 1) + (sn(t*53) > .8 ? -.4 : 0);
  const glowK = t => { if (t < 6.8) return 0; if (t < 9.6) return sm(6.8, 8.6, t)*(1 + .06*sn(t*9)); if (t < 10.5) return 1 + .7*sm(9.6, 10.0, t)*(1 - sm(10.0, 10.5, t)) - .5*sm(10.1, 10.5, t);
    if (t < 33.4) return .5 + .04*sn(t*5); return .5*(1 - sm(33.4, 39.0, t))*flick(t); };

  /* ---------- the people, as a function of t ---------- */
  const glance = (rig, k) => K.eyes(rig, k, 0);
  function minaAt(t, dt, snap){
    let p = M0.clone(), yaw = PI/2, act = "idle", face = "determined", B = {}; const R = mina.bones;
    if (t < 12.4){ // the call of the light: reach up 6.8-8.2, bring it down onto the target 9.4-10.1, lower 11.6-12.6
      const up = sm(6.6, 8.2, t)*(1 - sm(9.45, 9.95, t)), pt = sm(9.45, 9.95, t)*(1 - sm(11.6, 12.6, t)), br = sn(t*1.3)*.012;
      B = { spine: [-.06*up + .05*pt + br, 0, 0], neck: [-.15*up, 0, 0], head: [-.42*up + .05*pt, 0, 0],
        upperArmR: [lerp(lerp(-.08, -2.75, up), -1.5, pt), 0, lerp(-.06, .22, up)], foreArmR: [lerp(-.35, -.12, Math.max(up, pt)), 0, 0], handR: [lerp(0, .5, up), 0, 0],
        upperArmL: [-.1 + .15*pt, 0, .12 + .1*up], foreArmL: [-.35, 0, 0] };
      face = t < 6.6 ? "determined" : t < 11 ? "determined" : "flat"; }
    else if (t < 15.2){ const w = K.path([M0, V(.1, 0, -1.08), MS], 12.9, 14.9, t); p = w.p; B = {};
      yaw = t < 12.9 ? K.angLerp(PI/2, -PI/2, sm(12.4, 12.9, t)) : (w.moving ? w.yaw : -PI/2); act = w.moving ? "walk" : "idle"; face = "flat"; }
    else if (t >= 15.2 && t < 17.6){ p = MS.clone(); yaw = -PI/2; face = "flat"; B = { head: [-.04, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0], upperArmR: [-.05, 0, -.08], foreArmR: [-.3, 0, 0] }; }
    else { p = MS.clone(); yaw = -PI/2; face = "flat";
      if (t < 25){ const dn = sm(22.6, 23.2, t); B = { head: [.03 + .22*dn, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0], upperArmR: [-.05, 0, -.08], foreArmR: [-.3, 0, 0] }; face = t > 22.6 ? "worried" : "flat"; }
      else if (t < 33){ // the phone: out 25.0-25.5; she looks up at the students 28.6-30.6; Decline at 31.65; away 32.4-32.9
        const out = sm(25.0, 25.5, t)*(1 - sm(32.4, 32.9, t)), lk = sm(28.6, 29.2, t)*(1 - sm(30.6, 31.1, t)), buzz = t > 25.6 && t < 31.65 ? ((t - 25.6) % 1.3 < .36 || ((t - 25.6) % 1.3 > .55 && (t - 25.6) % 1.3 < .91) ? 1 : 0) : 0;
        B = { upperArmR: [lerp(-.05, -.85, out), 0, lerp(-.08, .15, out)], foreArmR: [lerp(-.3, -1.32, out) + buzz*.012*sn(t*190), 0, 0], handR: [lerp(0, .28, out), 0, 0],
          head: [lerp(.03, .32, out)*(1 - lk) + .02*lk, .62*lk, 0], neck: [.1*out*(1 - lk), .12*lk, 0], spine: [.05*out, .12*lk, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0] };
        face = lk > .5 ? "worried" : t > 31.7 ? "flat" : "worried"; act = "idle"; }
      else if (t < 40){ // rain: she looks at her hand, palm up, while the light goes out
        const hu = sm(33.2, 34.2, t)*(1 - sm(39.2, 39.9, t)), sk = sm(33.8, 35.0, t)*(1 - sm(36.6, 37.4, t));
        B = { upperArmR: [lerp(-.05, -.55, hu), 0, lerp(-.08, .3, hu)], foreArmR: [lerp(-.3, -1.5, hu), 0, 0], handR: [0, 0, 0],
          head: [lerp(.05, .4, hu) - .5*sk, .18*hu, 0], neck: [.1*hu - .15*sk, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0] };
        face = sk > .5 ? "worried" : "tired"; }
      else { const out = sm(40.15, 40.7, t)*(1 - sm(49.2, 50.2, t)), upk = sm(50.0, 51.6, t);
        B = { upperArmR: [lerp(-.05, -.85, out), 0, lerp(-.08, .15, out)], foreArmR: [lerp(-.3, -1.32, out), 0, 0], handR: [lerp(0, .28, out), 0, 0],
          head: [lerp(.05, .36, out) - .32*upk, -.1*upk, 0], neck: [.1*out - .1*upk, 0, 0], upperArmL: [-.05, 0, .08], foreArmL: [-.3, 0, 0] };
        face = t > 46 ? "tired" : "worried"; } }
    K.place(mina, p.x, p.z, yaw); K.pose(mina, act, t, act === "walk" ? null : B, face, snap, dt);
    const phoneOn = (t > 25.0 && t < 32.9) || t > 40.15 && t < 50.2; if (mPhone) mPhone.visible = phoneOn;
    PT.draw(t < 31.7 ? "call" : t < 40.2 ? "declined" : "voicemail"); pLight.intensity = phoneOn ? .6 : 0;
    // the thumb comes onto Decline at 31.65 and lifts away
    const th = sm(31.25, 31.62, t)*(1 - sm(31.85, 32.25, t)); thumb.visible = phoneOn && th > .02 && t < 33;
    thumb.position.set(lerp(-.055, -.0142, th), lerp(-.1, -.041, th), lerp(.03, .0075 + (t > 31.6 && t < 31.75 ? -.0015 : 0), th)); thumb.rotation.set(0, 0, -.55);
    // the eyes: to the target before the call, to Sugi, down, to the students
    glance(mina, t < 15 ? 0 : t < 28.6 ? 0 : t < 31 ? .7 : 0);
    const gk = glowK(t); glow.material.opacity = Math.min(1, gk); glow.scale.setScalar(.32 + .3*gk); glow2.material.opacity = Math.min(1, gk*.8); glow2.scale.setScalar(.25 + .55*gk); glow2.material.rotation = t*.4;
    glow.visible = glow2.visible = gk > .01; hLight.intensity = 2.4*gk; }

  function sugiAt(t, dt, snap){ const on = t > 14.9 && t < 27.3; sugi.group.visible = on; if (!on) return;
    let p = SG.clone(), yaw = K.yawTo(SG, MS), act = "clipboard", B = null;
    if (t < 16.3){ const w = K.path([IN, DOOR, SG], 14.9, 16.3, t); p = w.p; yaw = w.moving ? w.yaw : yaw; act = "walk"; }
    else if (t > 25.4){ const w = K.path([SG, DOOR, IN], 25.4, 27.3, t); p = w.p; yaw = w.moving ? w.yaw : yaw; act = "walk"; }
    else if (t > 19.6 && t < 23.6){ const o = sm(19.6, 20.2, t)*(1 - sm(23.0, 23.6, t)); B = { upperArmL: [lerp(-.75, -1.05, o), 0, -.1], foreArmL: [lerp(-1.4, -.85, o), 0, 0], handL: [.3, 0, 0], head: [.05, 0, 0], upperArmR: [-.05, 0, -.08], foreArmR: [-.3, 0, 0] }; }
    else B = { head: [.05, 0, 0], upperArmR: [-.05, 0, -.08], foreArmR: [-.3, 0, 0] };
    K.place(sugi, p.x, p.z, yaw); const segs = [[15.82, 17.83], [18.33, 19.15], [19.74, 21.22], [21.68, 22.32], [22.80, 23.44]];
    K.pose(sugi, act, t, B, K.talk(t, segs) || "flat", snap, dt); if (act === "walk" && sugi.props.clipboard) sugi.props.clipboard.visible = true; }

  function kidsAt(t, dt, snap){ kids.forEach((r, i) => { const home = KIDS[i], gone = t > 38.6 + i*.25; r.group.visible = !gone; if (gone) return;
      let p = home.clone(), act = "idle", look = t < 15.5 ? disc : V(MS.x, 1.2, MS.z);
      if (t > 34 + i*.3){ const w = K.path([home, V(-3.4 + i*.3, 0, -.6), IN], 34 + i*.3, 38.6 + i*.25, t); p = w.p; act = "walk"; K.place(r, p.x, p.z, w.moving ? w.yaw : K.yawTo(home, IN)); }
      else { const film = (t > 1.2 && t < 33.6); act = film ? "phone" : "idle"; K.place(r, p.x, p.z, K.yawTo(home, look) + (i - 1)*.06); }
      const B = act === "phone" ? { head: [.12 - (t > 9.8 && t < 12 ? .18 : 0), 0, 0], spine: [-.04*(t > 10.3 && t < 12 ? 1 : 0), 0, 0] } : null;
      K.pose(r, act, t + i*.9, B, t > 10.3 && t < 15 ? (i === 1 ? "mouthO" : "fear") : act === "walk" ? "worried" : "neutral", snap, dt);
      if (r.pl) r.pl.intensity = act === "phone" ? .7 : 0; }); }

  /* ---------- the light: sky, shaft, spear, burst, crystals, rain ---------- */
  function lightAt(t){ const b = brk(t), L = RD.L, hk = hitK(t), g = grow(t), rk = rainK(t);
    sky.U.uBreak.value = b; sky.U.uCover.value = .8 + .15*rk; sky.update(t);
    sky.U.uLo.value.copy(TK.lin("#5e6772")).lerp(TK.lin("#3e454f"), rk); sky.U.uHi.value.copy(TK.lin("#b1b9c2")).lerp(TK.lin("#717a85"), rk); sky.U.uHor.value.copy(TK.lin("#a3abb4")).lerp(TK.lin("#6d757f"), rk);
    fog.color.copy(sky.U.uHor.value); fog.density = .011 + .012*rk;
    L.hemi.intensity = .72 - .22*rk + .1*b; L.sun.intensity = (1.0 - .45*rk)*(1 - .25*b);
    L.star.intensity = 7*b + 30*hk; L.hit.intensity = 26*hk + 2.2*g*(1 - .9*rk);
    RD.shaft.set(sky0.clone().lerp(disc, .55), disc.clone().add(V(-.9, -1.45, .2)), b*(.75 + .25*sn(t*1.7)));
    // dust in the shaft: drifting slowly, catching the light
    RD.motes.children.forEach((m, i) => { const u = TK.hash(i, 3, 3), v = TK.hash(i, 5, 5), w = TK.hash(i, 7, 7), h = ((u*7 + t*.08*(.5 + v)) % 7);
      m.position.set(disc.x - .9 + (v - .5)*1.6 - .2*h*RD.holeDir.x*-1, .2 + h, disc.z + (w - .5)*1.6 + h*RD.holeDir.z*.25); m.material.opacity = b*.75*sn(h/7*PI)*(.5 + .5*sn(t*1.3 + i)); });
    // the spear: from the cloud to the disc in .7 s, tip first, with a trail
    const k = clamp((t - SP0)/(HIT - SP0)), fly = t >= SP0 && t < HIT, d = disc.clone().sub(sky0).normalize();
    RD.spear.visible = fly || (t >= HIT && t < 33.6); RD.spear.scale.setScalar(2.6);
    const e = k*k*(3 - 2*k)*.35 + k*.65, sp = fly ? sky0.clone().lerp(disc, e) : disc.clone().addScaledVector(d, -1.9);
    RD.spear.position.copy(sp); RD.spear.quaternion.setFromUnitVectors(V(0, 0, 1), d);
    RD.spear.traverse(o => { if (o.material && o.material.opacity !== undefined && o.isSprite) o.material.opacity = fly ? .9 : .5*(1 - rainK(t)); });
    RD.trail.visible = fly && k > .02; if (RD.trail.visible){ const tail = sky0.clone().lerp(disc, Math.max(0, e - .5)); const mid = tail.clone().lerp(sp, .5), L2 = tail.distanceTo(sp);
      RD.trail.position.copy(mid); RD.trail.quaternion.setFromUnitVectors(V(0, 1, 0), d); RD.trail.scale.set(2.2, L2, 2.2); }
    RD.star.visible = fly || hk > .02; RD.star.position.copy(fly ? sp.clone().addScaledVector(d, 3) : disc); RD.star.scale.setScalar(fly ? 3 : 9*hk); RD.star.material.opacity = fly ? .9 : hk;
    RD.burst.material.opacity = Math.min(1, hk*1.4); RD.burst.scale.setScalar(2 + 7*(1 - hk));
    RD.crystals.children.forEach(c => { if (!c.isMesh) return; const s = c.userData.s; c.scale.set(s.x*g, s.y*g, s.z*g); c.visible = g > .01; });
    RD.cMat.color.copy(TK.lin("#cfe6ff")).multiplyScalar(lerp(1.8, .55, rk) + 2.5*hk); RD.cLight.intensity = g*3*(1 - .8*rk);
    RD.rain.grp.visible = rk > .01; RD.rainNear.grp.visible = rk > .01; const nOn = Math.floor(RD.rain.grp.children.length*rk);
    RD.rain.grp.children.forEach((d, i) => { d.visible = i < nOn; });
    TK.LOOK.wet.value = .3 + .7*rk; }

  /* ---------- captions, cards, cues, sound ---------- */
  const cards = [{ id: "tag", t0: .25, t1: 3.4, fin: .45, fout: .6, cls: "tagcard", html: `<div class="ptag"><b>PART 3</b><span>Starlight</span></div>` }];
  const captions = [
    { t0: 15.82, t1: 17.9, who: "SUGI", line: "Your brother does honest work for us." }, { t0: 18.3, t1: 19.3, who: "SUGI", line: "Carries things." },
    { t0: 19.7, t1: 21.3, who: "SUGI", line: "We'd rather see you at the front." }, { t0: 21.6, t1: 22.5, who: "SUGI", line: "It's safer." }, { t0: 22.75, t1: 23.6, who: "SUGI", line: "For both of you." },
    { t0: 40.6, t1: 43.0, who: "KAGARI", line: "Hey. Late one tonight." }, { t0: 43.35, t1: 46.1, who: "KAGARI", line: "There's rice in the… the cooker thing." },
    { t0: 46.45, t1: 47.5, who: "KAGARI", line: "Eat something, okay?" }, { t0: 48.1, t1: 49.4, who: "KAGARI", line: "…Okay. Bye." },
    { t0: 49.8, t1: 51.2, who: "NARRATOR", line: "She kept that message." }, { t0: 51.3, t1: 52.3, who: "NARRATOR", line: "Eleven seconds." }, { t0: 52.4, t1: 53.6, who: "NARRATOR", line: "Most of it rain." }];
  const fade = K.fade;
  /* the sound, all made in the page except the voices: the score (strings, bells), the wind over the roof, the starfall, the
     phone buzzing and the decline, the rain and far thunder, the voicemail chime. Sugi (S01) and Kagari's voicemail (G02, through a
     phone speaker) are Sam's recorded takes. The narrator (N04) has no take yet: the slot is wired */
  const sounds = [
    { src: "gen/p3score", t0: 0, t1: 54, vol: .85 },
    { src: "gen/roofwind", t0: 0, t1: 54, loop: true, vol: t => (.34 - .16*rainK(t))*fade(0, 1.2, 52.8, 54)(t) },
    { src: "gen/starfall", t0: HIT - 1.4, vol: 1 },
    { src: "vo/S01_v2.mp3", t0: 15.6, vol: 1 },
    ...[25.6, 26.9, 28.2, 29.5, 30.8].map((t0, i) => ({ src: "gen/buzz", t0, t1: Math.min(t0 + 1.05, 31.66), vol: [.5, .42, .5, .36, .3][i] })),
    { src: "gen/decline", t0: 31.66, vol: .7 },
    { src: "gen/rain", t0: 32.8, t1: 54, loop: true, vol: t => .55*rainK(t)*fade(0, .1, 52.6, 54)(t) },
    { src: "gen/thunderFar", t0: 34.3, vol: .55 },
    { src: "gen/vmnote", t0: 40.2, vol: .6 },
    { src: "vo/G02_v2.mp3", t0: 40.6, vol: 1.15, hp: 420, lp: 3600 },
    { src: "vo/N04_v2.mp3", t0: 49.8, vol: 1.25 }];
  const cues = [
    { t: 0, id: "3.1", label: "wind over the roof", hold: 3 }, { t: 5.2, id: "3.2", label: "the cloud opens", hold: 2.5 }, { t: 9.6, id: "3.3", label: "starlight falls", hold: 1.4 },
    { t: 10.3, id: "3.4", label: "the hit, glass and bells", hold: 2 }, { t: 15.0, id: "3.5", label: "the stair door", hold: 1.6 }, { t: 25.6, id: "3.6", label: "phone buzzing: KAGARI", hold: 2.4 },
    { t: 31.66, id: "3.7", label: "declined", hold: 1.6 }, { t: 33.0, id: "3.8", label: "the cloud closes, rain", hold: 2.4 }, { t: 40.2, id: "3.9", label: "voicemail", hold: 2 }, { t: 49.8, id: "3.10", label: "narrator", hold: 2 }];

  /* ---------- the shots: only the camera ---------- */
  const wp = K.wp, head = r => wp(r.bones.head), scrW = () => mScr ? wp(mScr) : head(mina), scrN = () => { const n = V(); if (mScr){ mScr.updateMatrixWorld(true); mScr.getWorldDirection(n); } return n; };
  const thumbAim = () => mPhone ? mPhone.children[0].localToWorld(V(-.012, -.03, .01)) : head(mina);
  const scrUp = () => { const u = V(0, 1, 0); if (mScr) u.applyQuaternion(mScr.getWorldQuaternion(new THREE.Quaternion())); return u; };
  let sun = null, shaft = 0;
  const CAMS = [
    t => { const k = sm(0, 5, t); K.look(V(lerp(-3.3, -2.8, k), lerp(3.0, 2.8, k), lerp(3.3, 2.9, k)), V(lerp(1.15, 1.35, k), lerp(.8, .78, k), -1.1), 32, 0, .0016);
      K.focus(head(mina), .0012, .006); K.grade({ con: .04, warm: -.3, sat: .88, vig: .1 }); },
    t => { const lt = t - 5, up = sm(0, 2.6, lt)*(1 - sm(4.55, 5.35, lt)), A = V(2.0, .42, 4.2), aim = V(2.02, 1.15, -1.25).lerp(V(1.9, 4.1, -2.6), up);
      K.look(A.clone().add(V(-.1*sm(5.2, 6.6, lt), 0, -.16*sm(0, 6.6, lt))), aim, 35, 0, .0022); K.shake(.012*hitK(t));
      K.focus(t < HIT ? head(mina) : disc, .0012, .006); K.grade({ con: .05, warm: -.45 - .3*hitK(t), sat: .88, vig: .12 }); sun = sky0; shaft = .8*brk(t); },
    t => { const lt = t - 11.6, r = kids[2], h = head(r), f = V(Math.sin(r.group.rotation.y), 0, Math.cos(r.group.rotation.y)), side = V(f.z, 0, -f.x);
      const ph = r.props.phone ? wp(r.props.phone) : h, pos = h.clone().addScaledVector(f, -.62).addScaledVector(side, -.24).add(V(0, .08, 0));
      K.look(pos.add(V(0, 0, .04*lt)), ph.clone().lerp(disc, .25 + .1*sm(0, 3.4, lt)), 40, 0, .0016); K.focus(ph, .002, .008); K.grade({ con: .05, warm: -.4, sat: .9, vig: .12 }); },
    t => { const at = head(sugi).lerp(V(-1.6, 1.3, -1.12), t < 16.3 ? .3 : .2), pos = V(.82, 1.64, -.62);
      K.look(pos.add(V(.1*sm(15, 21.3, t), 0, .05*sm(15, 21.3, t))), at, 55, 0, .0011); K.focus(head(sugi), .0022, .009); K.grade({ con: .05, warm: -.3, sat: .9, vig: .14 }); },
    t => { const h = head(mina), f = V(-1, 0, 0), pos = h.clone().addScaledVector(f, 1.2).add(V(0, .02, .42 - .06*sm(21.3, 25, t)));
      K.look(pos, h.clone().add(V(0, -.04, 0)), 70, 0, .0009); K.focus(h, .006, .012); K.grade({ con: .05, warm: -.35, sat: .9, vig: .16 }); },
    t => { const c = scrW(), n = scrN(), u = scrUp(), pos = c.clone().addScaledVector(n, .56).addScaledVector(u, -.05);
      cam.position.copy(pos); cam.up.copy(u); K.look(pos, c.clone().addScaledVector(u, .006), 100, 0, .0005); cam.up.set(0, 1, 0);
      K.focus(c, .008, .012); K.grade({ con: .05, warm: -.4, sat: .95, vig: .18 }); },
    t => { const h = head(mina), pos = h.clone().add(V(-1.95, .02, .55)); K.look(pos, h.clone().add(V(0, -.03, 0)), 85, 0, .0008);
      K.focus(h, .007, .012); K.grade({ con: .05, warm: -.4, sat: .88, vig: .16 }); },
    t => { const c = thumbAim(), n = scrN(), u = scrUp(), pos = c.clone().addScaledVector(n, .5).addScaledVector(u, -.06).add(V(0, .01, 0));
      K.look(pos, c, 100, 0, .0005); K.focus(c, .008, .012); K.grade({ con: .05, warm: -.45, sat: .9, vig: .2 }); },
    t => { const hd = wp(mina.bones.handR), h = head(mina), aim = hd.clone().lerp(h, .4), pos = aim.clone().add(V(-1.25, .12, .75));
      K.look(pos, aim, 55, 0, .0012); K.focus(hd, .0035, .01); K.grade({ con: .05, warm: -.55, sat: .82 - .1*rainK(t), vig: .16 }); },
    t => { const c = scrW(), n = scrN(), u = scrUp(), pos = c.clone().addScaledVector(n, .34).addScaledVector(u, -.07).add(V(0, .03, 0));
      K.look(pos, c.clone().addScaledVector(u, -.012), 70, 0, .0008); K.focus(c, .006, .012); K.grade({ con: .05, warm: -.55, sat: .8, vig: .2 }); },
    t => { const lt = t - 48.6, at = MS.clone().add(V(.6, .7, .1)); K.look(V(4.6 - .35*lt/5.4, 3.2 + .15*lt/5.4, 3.9), at, 28, 0, .001);
      K.focus(head(mina), .0008, .005); K.grade({ con: .04, warm: -.6, sat: .76, vig: .16 }); }];
  const shotAt = t => { for (let i = SH.length - 1; i >= 0; i--) if (t >= SH[i].t0) return i; return 0; };

  const apply = (t, dt, snap) => { K.T = t; scene.fog = fog; if (TK.setFog) TK.setFog(false, .02, .2, -1, 3, V(0, 1, 0), new THREE.Color(0, 0, 0));
    RD.update(t); lightAt(t); minaAt(t, dt, snap); sugiAt(t, dt, snap); kidsAt(t, dt, snap);
    RD.door.rotation.y = -1.5*(sm(14.6, 15.1, t)*(1 - sm(16.1, 16.7, t)) + sm(26.6, 27.0, t)*(1 - sm(27.6, 28.3, t)));
    sun = null; shaft = 0; const i = shotAt(t); CAMS[i](t);
    sky.follow(cam); const rk = rainK(t); RD.rainNear.grp.position.copy(cam.position).add(cam.getWorldDirection(V()).multiplyScalar(1.6)).add(V(-1.5, -1.6, -1.5));
    const close = SH[i].mm >= 70; K.lens({ wet: .15 + .55*rk, sheet: 0, drops: rk*(close ? .7 : .45), streak: .25, hal: .45 + .2*hitK(t), sun, shaft, sunCol: TK.lin("#dfeaff") }); };

  /* the points each shot is about, for the frame check (tools/episode-check.js) */
  const probe = id => { const h = r => r.group.visible ? head(r) : null;
    return ({ P3_S01: { minaHead: h(mina), target: disc.clone(), kid: h(kids[2]) }, P3_S02: { minaHead: h(mina), minaHand: wp(mina.bones.handR), target: disc.clone(), spear: RD.spear.visible ? wp(RD.spear) : null },
      P3_S02b: { phone: kids[2].props.phone ? wp(kids[2].props.phone) : null, crystals: wp(RD.crystals).add(V(0, .75, 0)) }, P3_S03: { sugiHead: h(sugi), minaHead: h(mina) },
      P3_S03b: { minaHead: h(mina) }, P3_S04a: { screen: mScr && mPhone.visible ? scrW() : null }, P3_S04: { minaHead: h(mina) }, P3_S04b: { screen: mScr && mPhone.visible ? scrW() : null, thumb: thumb.visible ? wp(thumb) : null },
      P3_S05: { hand: wp(mina.bones.handR), minaHead: h(mina), glow: +glowK(K.T).toFixed(2) }, P3_S06: { screen: mScr && mPhone.visible ? scrW() : null }, P3_S06b: { minaHead: h(mina), minaFeet: wp(mina.group) } })[id] || {}; };

  const black = t => (t < .15 ? 1 : 0) + (t > 53.2 ? sm(53.2, 54, t) : 0);
  return { title: "Starlight", dur: 54, shots: SH, captions, cues, sounds, cards, black, apply, probe, root, mina, sugi, kids, RD,
    dispose(){ scene.remove(root); scene.fog = null; TK.LOOK.wet.value = 0; } };
};
