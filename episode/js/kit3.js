/* ============================================================
   EPISODE 1, PARTS 3-7 · the shared kit (Claude, 12-12).
   EP.K3(ctx): the camera, focus, grade, lens and rig helpers the parts share (as in Parts 1-2, plus the trailer's film look:
     gate weave, lens bend, grain at 24 a second, highlight roll-off).
   EP.hud(ctx): Haru's amber handwriting (the POP-UPs), the quest timer and the end card, drawn on a canvas that sits in front of
     the camera. It is rendered after the depth of field and before the bloom, so the writing stays sharp and glows; in the
     lighter look (no post chain) it is drawn last in the scene. It is part of the picture, so it is in the MP4 too.
   EP.skyDome(o): a sky that follows the camera: moving cloud cover from a noise field, a hole that can open in it (uBreak),
     stars behind, and a violet eye-shaped crack (uEye) for the post-credit shot.
   EP.cityRing(o): the city round a set, far off in the haze: blocks with windows, roof tanks and masts, day or night.
   Everything is a pure function of t, so scrubbing and the MP4 export land on the same frame as playing.
============================================================ */
EP.K3 = (ctx) => {
  const { cam } = ctx, V = (x, y, z) => new THREE.Vector3(x, y, z), sn = Math.sin, PI = Math.PI;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = TK.sm, lerp = TK.lerp || ((a, b, k) => a + (b - a)*k);
  const K = { T: 0, focusD: 3, V, sn, PI, clamp, sm, lerp };
  K.look = (pos, at, mm, roll = 0, hh = 0) => { const T = K.T; cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(at);
    if (hh){ cam.rotateY(hh*(sn(T*.83 + 1.1)*.55 + sn(T*1.91 + .3)*.3 + sn(T*4.7)*.08)); cam.rotateX(hh*(sn(T*1.07 + 2.2)*.5 + sn(T*2.33)*.28 + sn(T*5.9 + 1)*.07)); roll += hh*.6*(sn(T*.61 + .7)*.7 + sn(T*1.7)*.3); }
    const fr = Math.floor(T*24), hw = k => (Math.sin(fr*12.9898 + k*78.233)*43758.5453 % 1); cam.rotateX(hw(1)*.00045); cam.rotateY(hw(2)*.00035); // gate weave
    if (roll) cam.rotateZ(roll); if (mm) cam.fov = EP.fov(mm); cam.updateProjectionMatrix();
    const LP = PLAYER.post && PLAYER.post.lens; if (LP && LP.uniforms.uBarrel){ const f = mm || 35; LP.uniforms.uBarrel.value = .05 + .3*clamp((40 - f)/20); LP.uniforms.uSoft.value = f > 60 ? .35 : .6; } };
  // a camera shake on top of a shot (impacts): k is the strength, decaying on its own
  K.shake = (k, f = 23) => { if (k <= .0001) return; const T = K.T; cam.rotateX(k*(sn(T*f) + .6*sn(T*f*1.7 + 1))*.5); cam.rotateY(k*(sn(T*f*.9 + 2) + .5*sn(T*f*2.3))*.5); cam.rotateZ(k*.4*sn(T*f*1.3 + .5)); cam.updateMatrixWorld(true); };
  const camDir = V();
  K.focus = (p, ap = .003, mb = .01) => { if (!p){ PLAYER.dof(0); return; } cam.updateMatrixWorld(true); cam.getWorldDirection(camDir); K.focusD = Math.max(.2, p.clone().sub(cam.position).dot(camDir)); PLAYER.dof(K.focusD, ap, mb); };
  K.grade = o => { PLAYER.grade(o); const P = PLAYER.post; if (!P || !P.grade) return; const R = P.grade.uniforms; if (!R.uRoll) return;
    R.uRoll.value = .9; R.uGrainS.value = 1.6; R.uGrain.value = o.grain ?? .05; R.uFlick.value = .016;
    R.uShadowT.value.add(V(-.006, .004, .012)); R.uHighT.value.add(V(.014, .006, -.008)); };
  // the lens: rain on the glass, streaks, halation, and light shafts from a point in the world (sun: a Vector3, shaft: strength)
  K.lens = o => { const P = PLAYER.post; if (!P || !P.lens) return; const L = P.lens.uniforms; L.uWet.value = o.wet || 0; L.uSheet.value = o.sheet || 0; L.uDrops.value = o.drops || 0;
    L.uStreak.value = o.streak ?? .3; if (L.uHal) L.uHal.value = o.hal ?? .4; L.uShaft.value = 0;
    if (o.sun && o.shaft){ cam.updateMatrixWorld(true); const q = o.sun.clone().project(cam), vis = q.z < 1 ? clamp(1.4 - Math.max(Math.abs(q.x), Math.abs(q.y))*.7) : 0;
      L.uSun.value.set(q.x*.5 + .5, q.y*.5 + .5, vis); L.uShaft.value = o.shaft; if (o.sunCol) L.uSunCol.value.copy(o.sunCol); } };
  K.pose = (rig, name, t, bones, face, snap, dt) => { rig.exprLock = face || null; const a = driveRig(rig, name, t, snap ? 1 : Math.max(dt || 0, 1/60));
    if (bones) for (const n in bones){ const b = rig.bones[n]; if (!b) continue; const v = bones[n]; b.rotation.set(v[0], v[1], v[2]); } return a; };
  K.place = (rig, x, z, yaw, y = 0, parent) => { if (parent && rig.group.parent !== parent) parent.add(rig.group); rig.group.position.set(x, y, z); rig.group.rotation.set(0, yaw, 0); rig.group.visible = true; };
  K.wp = o => { o.updateMatrixWorld(true); return o.getWorldPosition(V()); };
  K.yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  K.angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))*k;
  // a mouth cycle while a line plays; segs are [start, end] in the clock the caller passes
  K.talk = (t, segs) => { for (const [a, b] of segs) if (t >= a && t < b) return (t*9.3 % 1) < .45 ? "mouthA" : ((t*4.1 % 1) < .5 ? "mouthO" : "talk"); return null; };
  // walk a polyline over [t0, t1]: { p, yaw, moving }
  K.path = (pts, t0, t1, t) => { const ls = []; let L = 0; for (let i = 1; i < pts.length; i++){ const d = pts[i].distanceTo(pts[i - 1]); ls.push(d); L += d; }
    const k = clamp((t - t0)/(t1 - t0)), want = L*sm(0, 1, k)*.15 + L*k*.85; let acc = 0;
    for (let i = 0; i < ls.length; i++){ if (acc + ls[i] >= want || i === ls.length - 1){ const f = clamp((want - acc)/ls[i]); return { p: pts[i].clone().lerp(pts[i + 1], f), yaw: K.yawTo(pts[i], pts[i + 1]), moving: k > 0 && k < 1 }; } acc += ls[i]; }
    return { p: pts[pts.length - 1].clone(), yaw: 0, moving: false }; };
  // pupils slide in the face's own space: x -1 (their right) .. 1, y -1 (down) .. 1
  K.eyes = (rig, x, y = 0) => { const f = rig.face; if (!f || !f.pup) return; if (!f._p0){ f._p0 = f.pup.map(p => p.position.clone()); const b = new THREE.Box3().setFromObject(f.pup[0]), s = b.getSize(V()); f._w = Math.max(.006, s.x); f._h = Math.max(.006, s.y); }
    f.pup.forEach((p, i) => { p.position.x = f._p0[i].x + x*f._w*.5; p.position.y = f._p0[i].y + y*f._h*.25; }); };
  K.fade = (a, b, c, d) => t => sm(a, b, t)*(1 - sm(c, d, t));
  return K; };

/* ---------- the HUD: Haru's amber handwriting, the timer, the end card ---------- */
EP.hud = (ctx) => {
  const W = 720, H = 1280, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, color: new THREE.Color(1.35, 1.35, 1.35) }); mat.toneMapped = false;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.frustumCulled = false; mesh.renderOrder = 999; mesh.name = "hud"; mesh.visible = false;
  const scene = new THREE.Scene(); scene.add(mesh); let pass = null, comp = null, key = "";
  const api = { mesh, x, W, H, scene, used: false };
  // put the HUD's pass after the depth of field, before the bloom, so the writing is sharp and still glows
  function hook(){ const P = PLAYER.post; if (!P || !P.comp || !THREE.RenderPass) return false; if (comp === P.comp && pass) return true;
    comp = P.comp; pass = new THREE.RenderPass(scene, ctx.cam); pass.clear = false; pass.clearDepth = true; pass.name = "hud";
    const i = comp.passes.findIndex(p => THREE.BokehPass && p instanceof THREE.BokehPass); comp.insertPass(pass, i >= 0 ? i + 1 : 1); return true; }
  // the plane fills the frame one unit in front of the camera
  function fit(){ const c = ctx.cam, h = 2*Math.tan(c.fov*Math.PI/360), w = h*c.aspect; c.updateMatrixWorld(true);
    mesh.position.copy(c.position).add(c.getWorldDirection(new THREE.Vector3())); mesh.quaternion.copy(c.quaternion); mesh.scale.set(w, h, 1); mesh.updateMatrixWorld(true); }
  // draw(k, fn): fn(x, W, H) paints the frame; k is a key that says when it has to be painted again. Call every frame (null hides it)
  api.draw = (k, fn) => { api.used = true; if (!fn){ mesh.visible = false; if (pass) pass.enabled = false; return; }
    const lite = PLAYER.G && PLAYER.G.lite, hooked = !lite && hook(); if (pass) pass.enabled = hooked;
    if (hooked){ if (mesh.parent !== scene) scene.add(mesh); } else if (mesh.parent !== ctx.scene) ctx.scene.add(mesh);
    mesh.visible = true; fit(); if (k !== key){ key = k; x.clearRect(0, 0, W, H); fn(x, W, H); tex.needsUpdate = true; } };
  api.off = () => api.draw(null);
  api.dispose = () => { if (pass && comp){ const i = comp.passes.indexOf(pass); if (i >= 0) comp.passes.splice(i, 1); } if (mesh.parent) mesh.parent.remove(mesh); tex.dispose(); mat.dispose(); };

  /* Haru's hand: each line written left to right as a pen would, the ink a warm amber that glows, the nib a bright point.
     lines: [{ s: text, size, y, k (0..1 how much is written), a (opacity) }] */
  const AMB = "#f3b665", HOT = "#ffe2a8";
  api.write = (x, lines, o = {}) => { x.save(); x.textAlign = "left"; x.textBaseline = "alphabetic";
    for (const L of lines){ if (L.k <= 0 || (L.a ?? 1) <= 0) continue; const size = L.size || 64; x.font = `${L.w || 600} ${size}px ${TK.HAND}`;
      const tw = x.measureText(L.s).width, x0 = (W - tw)/2 + (L.dx || 0), y0 = L.y, k = Math.min(1, L.k), edge = x0 + tw*k;
      x.globalAlpha = L.a ?? 1;
      // the ink: drawn twice, a soft wide pass for the glow and a crisp pass on top, both clipped to what is written so far
      x.save(); x.beginPath(); x.rect(0, y0 - size*1.3, edge, size*1.9); x.clip();
      x.shadowColor = "rgba(243,182,101,.95)"; x.shadowBlur = size*.45; x.fillStyle = AMB; x.fillText(L.s, x0, y0);
      x.shadowBlur = size*.12; x.fillStyle = HOT; x.fillText(L.s, x0, y0); x.restore();
      // the last few letters still wet: a feathered edge, brighter
      if (k < 1){ const gr = x.createLinearGradient(edge - size*.6, 0, edge, 0); gr.addColorStop(0, "rgba(255,226,168,0)"); gr.addColorStop(1, "rgba(255,240,210,.85)");
        x.save(); x.beginPath(); x.rect(edge - size*.6, y0 - size*1.3, size*.6, size*1.9); x.clip(); x.globalCompositeOperation = "lighter"; x.fillStyle = gr; x.fillText(L.s, x0, y0); x.restore();
        // the nib: a point of light that rides the baseline of the letters as they form
        const ny = y0 - size*(.28 + .22*Math.sin(edge*.09)); const ng = x.createRadialGradient(edge, ny, 0, edge, ny, size*.5); ng.addColorStop(0, "rgba(255,248,230,1)"); ng.addColorStop(.25, "rgba(255,214,150,.75)"); ng.addColorStop(1, "rgba(243,182,101,0)");
        x.globalCompositeOperation = "lighter"; x.fillStyle = ng; x.fillRect(edge - size*.5, ny - size*.5, size, size); x.globalCompositeOperation = "source-over"; }
      // an underline stroke after the line is done, drawn quickly from the left
      if (L.under && k >= 1){ const u = Math.min(1, L.under); x.strokeStyle = AMB; x.lineWidth = size*.05; x.lineCap = "round"; x.shadowColor = "rgba(243,182,101,.9)"; x.shadowBlur = size*.3;
        x.beginPath(); const yy = y0 + size*.22; x.moveTo(x0 - size*.1, yy + 2); x.quadraticCurveTo(x0 + tw*.5, yy - size*.06, x0 - size*.1 + (tw + size*.2)*u, yy + 1); x.stroke(); }
    }
    x.restore(); };
  // the frame a quest window opens in: two amber strokes that unfold from the middle (k 0..1), corners ticked like a page
  api.frame = (x, cx, cy, w, h, k, a = 1) => { if (k <= 0) return; x.save(); x.globalAlpha = a; x.strokeStyle = AMB; x.lineWidth = 3; x.lineCap = "round"; x.shadowColor = "rgba(243,182,101,.9)"; x.shadowBlur = 16;
    const hw = w/2*Math.min(1, k*1.6), hh = h/2*TK.sm(.35, 1, k); x.beginPath(); x.moveTo(cx - hw, cy - hh); x.lineTo(cx + hw, cy - hh); x.moveTo(cx - hw, cy + hh); x.lineTo(cx + hw, cy + hh); x.stroke();
    if (k > .6){ const c = 18*TK.sm(.6, 1, k); x.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ x.moveTo(cx + sx*hw, cy + sy*hh - sy*c); x.lineTo(cx + sx*hw, cy + sy*hh); } x.stroke(); }
    x.restore(); };
  return api; };

/* ---------- a sky that follows the camera: cloud cover, a hole that opens in it, stars behind, an eye-shaped crack ---------- */
EP.skyDome = (o = {}) => {
  const C = (h, k = 1) => TK.lin(h).multiplyScalar(k);
  const U = { uTime: { value: 0 }, uBreak: { value: 0 }, uHole: { value: (o.hole || new THREE.Vector3(0, 1, 0)).clone().normalize() }, uEye: { value: 0 }, uEyeDir: { value: new THREE.Vector3(0, .35, -1).normalize() },
    uLo: { value: C(o.lo || "#5d6672") }, uHi: { value: C(o.hi || "#aab3bd") }, uHor: { value: C(o.hor || "#9aa3ad") }, uDeep: { value: C(o.deep || "#0d1a3a") }, uRim: { value: C(o.rim || "#e6f0ff", 1.6) },
    uCover: { value: o.cover ?? .78 }, uNight: { value: o.night ? 1 : 0 }, uGlow: { value: C(o.glow || "#2b1d3a") } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
    fragmentShader: `uniform float uTime, uBreak, uEye, uCover, uNight; uniform vec3 uHole, uEyeDir, uLo, uHi, uHor, uDeep, uRim, uGlow; varying vec3 vD;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*n2(p); p = p*2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
      void main(){ vec3 d = normalize(vD); float el = d.y;
        vec2 uv = d.xz/(max(el, 0.) + .18); // the cloud deck as a plane overhead
        float c = fbm(uv*.55 + vec2(uTime*.012, uTime*.004)), c2 = fbm(uv*1.4 - vec2(uTime*.02, 0.) + c*1.3);
        float cover = smoothstep(.25, .75, c*.7 + c2*.5 + uCover - .55);
        // the hole: an opening that grows round uHole, its edge broken by the cloud noise
        float ang = acos(clamp(dot(d, normalize(uHole)), -1., 1.)), r = .42*uBreak, edge = ang + (c2 - .5)*.22;
        float hole = uBreak > .001 ? smoothstep(r, r*.55, edge) : 0.;
        float rim = uBreak > .001 ? smoothstep(r*1.45, r, edge)*(1. - hole) : 0.;
        vec3 deck = mix(uLo, uHi, smoothstep(.35, .85, c2)*.8 + .2*smoothstep(-.1, .6, el));
        vec3 col = mix(uHor, deck, smoothstep(-.02, .32, el));
        col = mix(col*.92, col, cover);
        // through the hole: the deep sky, stars, and a bright core where the light comes from
        float st = step(.9965, h2(floor(d.xz/(el + .3)*260.)))*smoothstep(.0, .3, el);
        vec3 deep = uDeep + vec3(st)*1.6 + uRim*.35*smoothstep(r*.9, 0., ang);
        col = mix(col, deep, hole) + uRim*rim*.55*smoothstep(.2, .8, c2);
        // night: the town's glow on the cloud base and nothing else
        col = mix(col, uGlow*(.35 + .65*smoothstep(.45, -.05, el))*(.6 + .4*c2) + vec3(st)*.25*(1. - cover), uNight);
        // the eye: a violet slit opening across the sky
        if (uEye > .001){ vec3 e = normalize(uEyeDir), r1 = normalize(cross(vec3(0., 1., 0.), e)), u1 = cross(e, r1); vec2 q = vec2(dot(d, r1), dot(d, u1))/max(dot(d, e), .01);
          float w = .55, lid = .16*uEye*(1. - pow(abs(q.x)/w, 2.)); float inEye = step(abs(q.x), w)*smoothstep(lid + .006, lid - .006, abs(q.y));
          float glow = exp(-abs(abs(q.y) - lid)*60.)*step(abs(q.x), w*1.05)*uEye; float slit = exp(-abs(q.x)*40.)*inEye;
          col = mix(col, vec3(.02, .005, .04), inEye*.92) + vec3(.69, .35, 1.)*(glow*2.2 + slit*2.5) + vec3(.4, .15, .7)*exp(-length(q)*3.)*uEye*.4; }
        gl_FragColor = vec4(col, 1.); }` });
  mat.toneMapped = false;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(o.r || 400, 48, 24), mat); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.name = "sky";
  return { mesh, U, follow(cam){ mesh.position.copy(cam.position); }, update(t){ U.uTime.value = t; } };
};

/* ---------- the city round a set, far off: blocks with windows, roof tanks and masts. Day: grey and hazy; night: lit windows ---------- */
EP.cityRing = (o = {}) => {
  const g = new THREE.Group(); g.name = "city"; const night = !!o.night, R0 = o.r0 || 26, R1 = o.r1 || 150, base = o.base ?? -16, N = o.n || 150, seed = o.seed || 3;
  const winTex = TK.canvas(256, 512, (x, w, h) => { x.fillStyle = night ? "#121119" : "#7d848c"; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 32; r++) for (let c = 0; c < 8; c++){ const k = TK.hash(r, c, seed);
      x.fillStyle = night ? (k > .7 ? (k > .93 ? "#ffe0a0" : "#e8a85a") : k > .62 ? "#5a6a8a" : "#1b1a22") : (k > .85 ? "#a9b2bb" : k > .5 ? "#3f464e" : "#4c535b");
      x.fillRect(6 + c*31, 6 + r*15.8, 22, 9); }
    if (!night){ x.fillStyle = "rgba(40,44,50,.25)"; for (let r = 0; r < 32; r += 4) x.fillRect(0, r*15.8 + 2, w, 2); } });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const mat = night ? new THREE.MeshBasicMaterial({ map: winTex, color: new THREE.Color(1.15, 1.1, 1.05) }) : new THREE.MeshStandardMaterial({ map: winTex, roughness: .85, metalness: 0 });
  if (night) mat.toneMapped = false;
  const roofMat = new THREE.MeshStandardMaterial({ color: TK.lin(night ? "#16151c" : "#6c7076"), roughness: .9 });
  const geoms = [], roofs = [];
  for (let i = 0; i < N; i++){ const a = TK.hash(i, 1, seed)*Math.PI*2, rr = R0 + Math.pow(TK.hash(i, 2, seed), .7)*(R1 - R0);
    if (o.gap && Math.abs(Math.atan2(Math.sin(a - o.gap[0]), Math.cos(a - o.gap[0]))) < o.gap[1]) continue;
    const w = 5 + TK.hash(i, 3, seed)*12, d = 5 + TK.hash(i, 4, seed)*10, tall = TK.hash(i, 5, seed), h = 8 + tall*tall*(30 + rr*.18);
    const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k)*w/8 + TK.hash(i, 6, seed), uv.getY(k)*h/16);
    geo.translate(Math.cos(a)*rr, base + h/2, Math.sin(a)*rr); geo.rotateY(0); geoms.push(geo);
    const top = base + h; if (TK.hash(i, 7, seed) > .55) roofs.push([Math.cos(a)*rr, top, Math.sin(a)*rr, w, d, i]); }
  for (const gg of geoms){ const m = new THREE.Mesh(gg, mat); m.receiveShadow = false; g.add(m); }
  for (const [x0, y0, z0, w, d, i] of roofs){ const kind = TK.hash(i, 8, seed);
    if (kind > .7){ const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10), roofMat); tank.position.set(x0 + w*.2, y0 + 1.6, z0); g.add(tank); const legs = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1, 1.8), roofMat); legs.position.set(x0 + w*.2, y0 + .5, z0); g.add(legs); }
    else if (kind > .4){ const box = new THREE.Mesh(new THREE.BoxGeometry(w*.35, 2.2, d*.35), roofMat); box.position.set(x0 - w*.15, y0 + 1.1, z0 + d*.1); g.add(box); }
    else { const mast = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, 7, 5), roofMat); mast.position.set(x0, y0 + 3.5, z0); g.add(mast);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), TK.glowMat("#ff3b2e", 3)); lamp.position.set(x0, y0 + 7.1, z0); lamp.userData.blink = TK.hash(i, 9, seed)*6; g.add(lamp); } }
  const blinkers = g.children.filter(m => m.userData.blink !== undefined);
  return { group: g, update(t){ blinkers.forEach(m => { m.visible = ((t + m.userData.blink) % 1.6) < .7; }); } };
};
