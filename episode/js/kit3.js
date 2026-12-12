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
  const g = new THREE.Group(); g.name = "city"; const night = !!o.night, lit = night && o.lit, R0 = o.r0 || 26, R1 = o.r1 || 150, base = o.base ?? -16, N = o.n || 150, seed = o.seed || 3;
  // o.lit (night only): a city that is awake: more windows on, warmer, the walls catching the street light; o.haze adds the glow it throws up
  const winTex = TK.canvas(256, 512, (x, w, h) => { x.fillStyle = lit ? "#262433" : night ? "#121119" : "#7d848c"; x.fillRect(0, 0, w, h);
    if (lit){ const gr = x.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "rgba(255,170,90,.22)"); gr.addColorStop(.5, "rgba(120,90,140,.08)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
    for (let r = 0; r < 32; r++) for (let c = 0; c < 8; c++){ const k = TK.hash(r, c, seed);
      x.fillStyle = lit ? (k > .9 ? "#fff1cf" : k > .72 ? "#ffd28e" : k > .55 ? "#eaa75c" : k > .44 ? "#a9c0ea" : k > .36 ? "#4b4a66" : "#1d1c28")
        : night ? (k > .7 ? (k > .93 ? "#ffe0a0" : "#e8a85a") : k > .62 ? "#5a6a8a" : "#1b1a22") : (k > .85 ? "#a9b2bb" : k > .5 ? "#3f464e" : "#4c535b");
      x.fillRect(6 + c*31, 6 + r*15.8, 22, 9); }
    if (!night){ x.fillStyle = "rgba(40,44,50,.25)"; for (let r = 0; r < 32; r += 4) x.fillRect(0, r*15.8 + 2, w, 2); } });
  winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
  const mat = night ? new THREE.MeshBasicMaterial({ map: winTex, color: lit ? new THREE.Color(1.5, 1.42, 1.35) : new THREE.Color(1.15, 1.1, 1.05) }) : new THREE.MeshStandardMaterial({ map: winTex, roughness: .85, metalness: 0 });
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
  // the glow the city throws up into the haze: a ring of light standing round it, warm at the street, violet higher up
  if (o.haze){ const ht = TK.canvas(8, 256, (x, w, h) => { const gr = x.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "rgba(255,190,120,1)"); gr.addColorStop(.18, "rgba(255,150,90,.55)");
      gr.addColorStop(.45, "rgba(170,110,190,.22)"); gr.addColorStop(1, "rgba(80,60,120,0)"); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
    [[R0*.9, 70, o.haze], [R1*.75, 110, o.haze*.8]].forEach(([r, hh, k]) => { const hm = new THREE.MeshBasicMaterial({ map: ht, transparent: true, opacity: k, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
      hm.toneMapped = false; const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, hh, 64, 1, true), hm); cyl.position.y = base + hh/2 - 2; cyl.renderOrder = 2; g.add(cyl); });
    // street lights between the blocks: small warm points scattered low
    const sp = [], N2 = 900; for (let i = 0; i < N2; i++){ const a = TK.hash(i, 31, seed)*Math.PI*2, rr = R0*.8 + TK.hash(i, 32, seed)*(R1 - R0*.8); sp.push(Math.cos(a)*rr, base + .5 + TK.hash(i, 33, seed)*3, Math.sin(a)*rr); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    const pm = new THREE.PointsMaterial({ map: FX.glowTex(), color: new THREE.Color(1.6, 1.05, .6), size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); pm.toneMapped = false; g.add(new THREE.Points(sg, pm)); }
  const blinkers = g.children.filter(m => m.userData.blink !== undefined);
  return { group: g, update(t){ blinkers.forEach(m => { m.visible = ((t + m.userData.blink) % 1.6) < .7; }); } };
};

/* ============================================================
   THE SYSTEM SCREEN (Sam's notes, 12-12): the book talks to Kagari through a solid digital screen, not handwriting.
   A dark glass slab with a metal bezel and an amber edge light, set in the air in front of him (EP.sysPanel, a 3D object
   that lights his face and is shot over his shoulder or from his eyes), and the same screen small at the top of his vision
   for the timer and his HP (EP.sysDraw into EP.hud). Type: Oxanium for the words and numbers, Share Tech Mono for the small
   readouts. Colours stay the show's: book amber on near-black, warm white text, red only for damage.
============================================================ */
EP.SYS = { FONT: "'Oxanium', 'Chakra Petch', 'Rajdhani', 'Segoe UI', system-ui, sans-serif", MONO: "'Share Tech Mono', 'JetBrains Mono', ui-monospace, monospace", ready: 0 };
if (typeof document !== "undefined" && document.fonts && document.fonts.load){
  Promise.all(["800 64px Oxanium", "700 64px Oxanium", "600 32px Oxanium", "400 24px 'Share Tech Mono'"].map(f => document.fonts.load(f).catch(() => 0))).then(() => { EP.SYS.ready = 1; }); }
/* sysDraw(x, W, H, s): paint one screen into a 2D canvas box W x H.
   s: { head, tag, lines: [{ s, size (px), y (px from top), k (0..1 typed), col "w"|"a"|"r"|"d", w }], bars: [{ y, label, v, v0, col, txt }],
        foot, open (0..1), a (0..1), glitch (0..1), hit (0..1), t, solid (true: opaque glass) } */
EP.sysDraw = (x, W, H, s = {}) => {
  const A = "243,182,101", HOT = "255,226,168", WH = "255,244,228", RED = "255,84,64", F = EP.SYS.FONT, M = EP.SYS.MONO, t = s.t || 0;
  const open = s.open ?? 1, a = s.a ?? 1; if (open <= 0 || a <= 0) return;
  const e = 1 - Math.pow(1 - Math.min(1, open), 3), hh = Math.max(4, H*e), y0 = (H - hh)/2, cut = Math.min(W, H)*.06;
  x.save(); x.globalAlpha = a;
  const shape = (ins = 0) => { x.beginPath(); x.moveTo(ins + cut, y0 + ins); x.lineTo(W - ins, y0 + ins); x.lineTo(W - ins, y0 + hh - ins - cut); x.lineTo(W - ins - cut, y0 + hh - ins); x.lineTo(ins, y0 + hh - ins); x.lineTo(ins, y0 + ins + cut); x.closePath(); };
  // the glass: near-black with a cold-to-warm sheen, a fine grid, scanlines
  shape(); const bg = x.createLinearGradient(0, y0, W, y0 + hh); bg.addColorStop(0, `rgba(12,15,24,${s.solid === false ? .72 : .94})`); bg.addColorStop(.55, `rgba(8,10,17,${s.solid === false ? .74 : .95})`); bg.addColorStop(1, `rgba(20,14,10,${s.solid === false ? .76 : .95})`);
  x.fillStyle = bg; x.fill(); x.save(); shape(); x.clip();
  x.strokeStyle = `rgba(${A},.055)`; x.lineWidth = 1; const gs = Math.max(14, Math.round(W/36)); x.beginPath(); for (let gx = gs; gx < W; gx += gs){ x.moveTo(gx, y0); x.lineTo(gx, y0 + hh); } for (let gy = y0 + gs; gy < y0 + hh; gy += gs){ x.moveTo(0, gy); x.lineTo(W, gy); } x.stroke();
  x.fillStyle = "rgba(0,0,0,.18)"; for (let sy = Math.floor(y0); sy < y0 + hh; sy += 3) x.fillRect(0, sy, W, 1);
  // a slow sweep of light down the glass
  const sw = y0 + ((t*.35) % 1.4 - .2)*hh, sg = x.createLinearGradient(0, sw - 60, 0, sw + 60); sg.addColorStop(0, `rgba(${A},0)`); sg.addColorStop(.5, `rgba(${A},.06)`); sg.addColorStop(1, `rgba(${A},0)`); x.fillStyle = sg; x.fillRect(0, sw - 60, W, 120);
  if (s.hit > 0){ x.fillStyle = `rgba(${RED},${.28*s.hit})`; x.fillRect(0, y0, W, hh); }
  if (e > .55){ const ca = Math.min(1, (e - .55)/.35);
    // header strip
    const HH = Math.max(26, H*.13), hy = y0; x.fillStyle = `rgba(${A},${.13*ca})`; x.fillRect(0, hy, W, HH);
    x.fillStyle = `rgba(${A},${.9*ca})`; x.fillRect(0, hy + HH - 2, W*.62, 2); x.fillStyle = `rgba(${A},${.35*ca})`; x.fillRect(W*.62 + 6, hy + HH - 2, W*.38 - 6, 2);
    const hs = HH*.5; x.font = `700 ${hs}px ${F}`; x.textBaseline = "middle"; x.textAlign = "left"; if ("letterSpacing" in x) x.letterSpacing = `${hs*.28}px`;
    // the mark: a small diamond with a dot of light
    const mx = cut + HH*.35, my = hy + HH/2; x.save(); x.translate(mx, my); x.rotate(Math.PI/4); x.strokeStyle = `rgba(${HOT},${ca})`; x.lineWidth = 2; x.strokeRect(-hs*.28, -hs*.28, hs*.56, hs*.56); x.fillStyle = `rgba(${HOT},${ca*(.6 + .4*Math.sin(t*4))})`; x.fillRect(-hs*.1, -hs*.1, hs*.2, hs*.2); x.restore();
    x.fillStyle = `rgba(${HOT},${ca})`; x.shadowColor = `rgba(${A},.8)`; x.shadowBlur = hs*.5; x.fillText(s.head || "NOTICE", mx + hs*.75, my + 1); x.shadowBlur = 0;
    if (s.tag){ x.font = `400 ${hs*.62}px ${M}`; if ("letterSpacing" in x) x.letterSpacing = `${hs*.08}px`; x.textAlign = "right"; x.fillStyle = `rgba(${A},${.7*ca})`; x.fillText(s.tag, W - HH*.4, my + 1); }
    if ("letterSpacing" in x) x.letterSpacing = "0px";
    // the lines, typed in with a block cursor
    for (const L of s.lines || []){ const k = Math.min(1, L.k ?? 1); if (k <= 0) continue; const n = Math.ceil(L.s.length*k), str = L.s.slice(0, n), size = L.size || H*.12;
      x.font = `${L.w || 700} ${size}px ${L.mono ? M : F}`; if ("letterSpacing" in x) x.letterSpacing = `${(L.sp ?? .04)*size}px`; x.textAlign = L.al || "center"; x.textBaseline = "alphabetic";
      const col = L.col === "a" ? HOT : L.col === "r" ? RED : L.col === "d" ? A : WH, ly = y0 + (L.y/H)*hh, lx = L.al === "left" ? (L.x ?? W*.08) : W/2;
      x.shadowColor = L.col === "r" ? `rgba(${RED},.8)` : `rgba(${A},.85)`; x.shadowBlur = size*.35; x.fillStyle = `rgba(${col},${ca})`; x.fillText(str, lx, ly);
      x.shadowBlur = 0; if (k < 1 && (t*6 % 1) < .7){ const full = x.measureText(L.s).width, cw = x.measureText(str).width, cx0 = (L.al === "left" ? lx : lx - full/2) + cw + size*.08;
        x.fillStyle = `rgba(${HOT},${ca})`; x.fillRect(cx0, ly - size*.78, size*.42, size*.86); }
      if (L.under && k >= 1){ const full = x.measureText(L.s).width, u = Math.min(1, L.under), ux = L.al === "left" ? lx : lx - full/2; x.fillStyle = `rgba(${A},${ca})`; x.fillRect(ux, ly + size*.18, full*u, Math.max(2, size*.05)); } }
    if ("letterSpacing" in x) x.letterSpacing = "0px";
    // bars: HP, sync, experience; segmented, with the lost part flashing
    for (const B of s.bars || []){ const bx = W*.08, bw = W*.84, by = y0 + (B.y/H)*hh, bh = Math.max(8, H*.045), segs = 24, gap = 3, sgw = (bw - gap*(segs - 1))/segs;
      const col = B.col === "r" ? RED : A; x.font = `600 ${bh*1.15}px ${F}`; x.textAlign = "left"; x.textBaseline = "bottom"; x.fillStyle = `rgba(${HOT},${ca})`; if ("letterSpacing" in x) x.letterSpacing = `${bh*.2}px`; x.fillText(B.label || "", bx, by - 6);
      if (B.txt){ x.textAlign = "right"; x.font = `400 ${bh*1.15}px ${M}`; x.fillText(B.txt, bx + bw, by - 6); } if ("letterSpacing" in x) x.letterSpacing = "0px";
      for (let i = 0; i < segs; i++){ const f = (i + 1)/segs, on = f <= B.v + 1e-6, lost = !on && B.v0 !== undefined && f <= B.v0 + 1e-6;
        x.fillStyle = on ? `rgba(${col},${.92*ca})` : lost ? `rgba(${RED},${ca*(.35 + .5*Math.abs(Math.sin(t*14)))})` : `rgba(${A},${.12*ca})`; x.fillRect(bx + i*(sgw + gap), by, sgw, bh); } }
    // the footer readout
    if (s.foot){ const fs = Math.max(11, H*.04); x.font = `400 ${fs}px ${M}`; x.textAlign = "left"; x.textBaseline = "bottom"; x.fillStyle = `rgba(${A},${.6*ca})`; x.fillText(s.foot, cut + fs, y0 + hh - fs*.7);
      x.textAlign = "right"; x.fillText(("0" + Math.floor(t*7.3 % 100)).slice(-2) + "  " + ("000" + Math.floor(t*61 % 1000)).slice(-3), W - cut - fs, y0 + hh - fs*.7); } }
  x.restore();
  // the frame: a bright amber edge, an inner hairline, corner ticks
  x.lineJoin = "miter"; shape(1.5); x.strokeStyle = `rgba(${A},.95)`; x.lineWidth = 3; x.shadowColor = `rgba(${A},.9)`; x.shadowBlur = 14; x.stroke(); x.shadowBlur = 0;
  shape(9); x.strokeStyle = `rgba(${A},.22)`; x.lineWidth = 1; x.stroke();
  x.strokeStyle = `rgba(${HOT},1)`; x.lineWidth = 4; const c2 = cut*.9; x.beginPath(); x.moveTo(W - c2, y0 + 2); x.lineTo(W - 2, y0 + 2); x.lineTo(W - 2, y0 + c2); x.moveTo(2, y0 + hh - c2); x.lineTo(2, y0 + hh - 2); x.lineTo(c2, y0 + hh - 2); x.stroke();
  // opening: the bright line the screen unfolds from
  if (open < 1){ const lg = x.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, `rgba(${HOT},0)`); lg.addColorStop(.5, `rgba(255,250,235,${1 - e*.7})`); lg.addColorStop(1, `rgba(${HOT},0)`); x.fillStyle = lg; x.fillRect(0, y0 - 2, W, 4); x.fillRect(0, y0 + hh - 2, W, 4); }
  x.restore();
  // glitch: slices of the screen pushed sideways, a red and a cyan ghost
  if (s.glitch > 0){ const g = s.glitch, n = 7, T = (x.getTransform && x.getTransform()) || { e: 0, f: 0 }, ox = T.e|0, oy = T.f|0;
    for (let i = 0; i < n; i++){ const r = Math.sin(i*91.7 + Math.floor(t*30)*13.1)*.5 + .5, sy = y0 + r*hh, sh = 4 + r*hh*.12, dx = (Math.sin(i*7.3 + t*80) )*W*.06*g;
      try { const im = x.getImageData(ox, oy + Math.max(0, sy|0), W|0, Math.max(1, sh|0)); x.putImageData(im, ox + (dx|0), oy + Math.max(0, sy|0)); } catch (err) {} } }
};
/* EP.sysPanel(o): the screen as a thing in the air: glass slab, bezel, edge light, a canvas face, a halo and a light for his face.
   api.set({ ...sysDraw spec }, key) repaints when key changes; api.group is placed by the part (a child of the car, so it rides with it). */
EP.sysPanel = (o = {}) => {
  const w = o.w || .36, h = o.h || .2475, CW = 1024, CH = Math.round(1024*h/w), g = new THREE.Group(); g.name = "system screen";
  const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH; const x = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: new THREE.Color(1.6, 1.6, 1.6) }));
  face.material.toneMapped = false; face.position.z = .0045; face.renderOrder = 5; g.add(face);
  const glassM = new THREE.MeshStandardMaterial({ color: TK.lin("#0a0d15"), roughness: .18, metalness: .55, transparent: true, opacity: .9 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w*1.02, h*1.02, .008), glassM); g.add(slab);
  const bez = new THREE.MeshStandardMaterial({ color: TK.lin("#2b2f37"), roughness: .35, metalness: .85 }), edge = new THREE.MeshBasicMaterial({ color: TK.lin("#f3b665").multiplyScalar(2.4), transparent: true }); edge.toneMapped = false;
  const rail = (bw, bh, px, py, m, z = 0) => { const r = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .014), m); r.position.set(px, py, z); g.add(r); return r; };
  const t = .009; [rail(w*1.06, t, 0, h*.52, bez), rail(w*1.06, t, 0, -h*.52, bez), rail(t, h*1.06, w*.52, 0, bez), rail(t, h*1.06, -w*.52, 0, bez)];
  const edges = [rail(w*.7, .0022, -w*.12, h*.52, edge, .008), rail(w*.3, .0022, w*.3, -h*.52, edge, .008), rail(.0022, h*.5, w*.525, h*.1, edge, .008)];
  // small corner blocks and two side fins, so it reads as a made thing in the air
  [[-1, 1], [1, -1]].forEach(([sx, sy]) => { const c = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .018), bez); c.position.set(sx*w*.52, sy*h*.52, .002); g.add(c); });
  [-1, 1].forEach(sx => { const f = new THREE.Mesh(new THREE.BoxGeometry(.006, h*.4, .03), bez); f.position.set(sx*w*.545, 0, -.006); g.add(f); });
  const halo = FX.sprite(FX.glowTex(), "#f3b665", Math.max(w, h)*2.2, true); halo.position.z = -.03; halo.material.opacity = 0; halo.material.depthWrite = false; halo.userData.halo = true; g.add(halo);
  const lamp = new THREE.PointLight(TK.lin("#ffc887"), 0, 1.6, 2); lamp.position.z = .12; g.add(lamp);
  let key = "";
  const api = { group: g, w, h, face,
    set(spec, k){ const open = spec ? spec.open ?? 1 : 0, a = spec ? spec.a ?? 1 : 0; g.visible = !!spec && open > 0 && a > 0; if (!g.visible){ lamp.intensity = 0; return; }
      const e = 1 - Math.pow(1 - Math.min(1, open), 3); g.scale.set(1, Math.max(.02, e), 1);
      [slab, ...edges].forEach(m => { if (m.material.opacity !== undefined) m.material.transparent = true; }); glassM.opacity = .9*a; face.material.opacity = a; edge.opacity = a;
      halo.material.opacity = .32*a*e; lamp.intensity = 1.1*a*e*(1 + (spec.hit || 0));
      const kk = (k || "") + "|" + EP.SYS.ready; if (kk !== key){ key = kk; x.clearRect(0, 0, CW, CH); EP.sysDraw(x, CW, CH, { ...spec, open: 1, a: 1 }); tex.needsUpdate = true; } },
    dispose(){ tex.dispose(); } };
  g.visible = false; return api; };
