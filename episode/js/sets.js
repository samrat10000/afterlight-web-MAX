/* ============================================================
   AFTERLIGHT EPISODE SETS (AE0): the fixed sets Episode 1 is staged on, built from the shared kit
   (lab/js: kit, look, props, cast, vehicles, world). Nothing in lab/ or city/ is changed by this file.
   Plan coordinates from Sam's shot pack (lighting/PLAN_*.png, schematic metres) map to world as
   x = plan x, z = -plan y, y up. Each set is a THREE.Group with its origin at the plan origin.
     EP.laundromat()  P1 interior: west glass front, CRT on a bracket in the north-west corner, washer row on the
                      north wall, teal chairs on the middle mark, counter in the south-east (PLAN_laundromat)
     EP.street()      P1 exterior: shop front with lit glass, forecourt, the hatchback (PLAN_laundromat_ext)
     EP.archive()     P1_S03 archive footage at Lantern Crossing, its own scene, drawn into the TV
     EP.portrait()    P1_S02 the archive photo of Haru, its own scene, drawn into the TV
     EP.screenMat()   the CRT picture: barrel, scanlines, static, power-on bloom, banner overlay
============================================================ */
const EP = { lights(car, on){ if (car.lightsOn){ car.lightsOn(on); return; } if (!!car._lit !== !!on){ car.setState("lights"); car._lit = !!on; } }, C: { amber: "#f3b665", violet: "#b05aff", crt: "#8fb4ff", rain: "#3a4f7a" } };

/* a soft night street painted on a canvas: what the laundromat window looks out on */
EP.streetTex = () => TK.canvas(1024, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#070a12"); g.addColorStop(.55, "#0d1424"); g.addColorStop(1, "#05070c"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++){ const bx = i*120 - 20 + (i % 2)*30, bw = 90 + (i*37 % 50), bh = 160 + (i*53 % 140); x.fillStyle = i % 2 ? "#0b0f19" : "#0e1320"; x.fillRect(bx, h*.62 - bh, bw, bh + 4);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++){ const k = TK.hash(i, r, c); if (k < .7) continue; x.fillStyle = k > .93 ? "#ffcf8a" : k > .82 ? "#e8a35a" : "#7f9cc9"; x.globalAlpha = .55; x.fillRect(bx + 8 + c*20, h*.62 - bh + 12 + r*19, 11, 8); } x.globalAlpha = 1; }
  for (const [lx, col, r] of [[180, "#ffc27a", 90], [610, "#9fb8e6", 120], [880, "#ff9a5a", 60]]){ const rg = x.createRadialGradient(lx, h*.5, 0, lx, h*.5, r); rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)"); x.globalAlpha = .55; x.fillStyle = rg; x.fillRect(lx - r, h*.5 - r, r*2, r*2); }
  x.globalAlpha = 1; const rg2 = x.createLinearGradient(0, h*.62, 0, h); rg2.addColorStop(0, "#1a2236"); rg2.addColorStop(1, "#06080d"); x.fillStyle = rg2; x.fillRect(0, h*.62, w, h*.38);
  for (let i = 0; i < 40; i++){ x.fillStyle = TK.hash(i, 2, 9) > .5 ? "rgba(255,200,130,.18)" : "rgba(140,170,230,.16)"; x.fillRect(TK.hash(i, 5, 1)*w, h*.64 + TK.hash(i, 7, 3)*h*.3, 3, 30 + TK.hash(i, 1, 1)*60); } // wet streaks
});

/* glass with rain on it: beads and runoff move over whatever is behind (the pane is see-through) */
EP.rainGlassMat = (o = {}) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 }, uTint: { value: TK.lin(o.tint || "#9fb4d6") }, uK: { value: o.k ?? 1 }, uScale: { value: new THREE.Vector2(o.sx || 4, o.sy || 2.4) } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
  fragmentShader: `uniform float uTime, uK; uniform vec3 uTint; uniform vec2 uScale; varying vec2 vUv;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
    void main(){ vec2 p = vUv*uScale*10.; vec2 id = floor(p), f = fract(p) - .5; float r = h21(id);
      float bead = smoothstep(.22, .08, length(f*vec2(1., .8) + vec2(0., .1)))*step(.55, r);
      vec2 q = vec2(vUv.x*uScale.x*26., vUv.y*uScale.y*3. + uTime*(.35 + h21(vec2(floor(vUv.x*uScale.x*26.), 3.))*.5));
      float lane = h21(vec2(floor(q.x), 7.)); float run = step(.82, lane)*smoothstep(.5, .0, abs(fract(q.x) - .5))*smoothstep(.0, .25, fract(q.y))*smoothstep(1., .55, fract(q.y));
      float a = .05 + bead*.32 + run*.28; gl_FragColor = vec4(uTint*(.25 + bead*.9 + run*.8)*uK, a*uK); }` });
  m.userData.fxOnly = true; return m; };

/* ---------------- the CRT picture ---------------- */
EP.screenMat = () => { const m = new THREE.ShaderMaterial({
  uniforms: { tPic: { value: null }, tOver: { value: null }, uOver: { value: 0 }, uPower: { value: 1 }, uStatic: { value: 0 }, uTime: { value: 0 }, uArchive: { value: 0 }, uGain: { value: 1.35 }, uZoom: { value: new THREE.Vector4(0, 0, 1, 1) } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
  fragmentShader: `uniform sampler2D tPic, tOver; uniform float uOver, uPower, uStatic, uTime, uArchive, uGain; varying vec2 vUv;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
    void main(){ vec2 q = vUv - .5; vec2 uv = .5 + q*(1. - .06*dot(q, q)*4.);
      float wob = uArchive*(sin(uv.y*40. + uTime*7.)*.0015 + (h21(vec2(floor(uv.y*120.), floor(uTime*24.))) - .5)*.003);
      vec2 cv = q*dot(q, q)*.012;                                      // convergence error: red and blue land a hair apart toward the edges
      vec3 c = vec3(texture2D(tPic, vec2(uv.x + wob, uv.y) + cv).r, texture2D(tPic, vec2(uv.x + wob, uv.y)).g, texture2D(tPic, vec2(uv.x + wob, uv.y) - cv).b);
      if (uArchive > 0.){ float l = dot(c, vec3(.3, .55, .15)); c = mix(c, vec3(l)*vec3(1.02, .98, 1.06), .35*uArchive); c *= .92 + .08*h21(vec2(floor(uTime*24.), 1.)); }
      vec4 o = texture2D(tOver, uv); c = mix(c, o.rgb, o.a*uOver);
      float n = h21(uv*vec2(320., 240.) + fract(uTime*31.)*vec2(91., 17.)); c = mix(c, vec3(n*.9), uStatic);
      c *= .82 + .18*sin(uv.y*240.*3.1416);                             // scanlines
      float col = fract(uv.x*420.)*3.; vec3 mask = vec3(step(col, 1.), step(1., col)*step(col, 2.), step(2., col)); c *= mix(vec3(1.), .55 + mask*.9, .32);  // aperture grille, faint
      c *= 1. + .05*smoothstep(.06, 0., abs(fract(uv.y*.5 - uTime*.11) - .5));   // the slow refresh band rolling down
      c *= 1.06 - .22*dot(q, q)*2.;                                     // phosphor brighter in the middle of the tube
      c += vec3(.05, .055, .07)*smoothstep(.55, -.1, length(q - vec2(-.24, .26)))*.55*uPower;  // the room's soft sheen on the curved glass
      float edge = smoothstep(.5, .43, abs(q.x))*smoothstep(.5, .41, abs(q.y)); c *= edge;   // rounded tube corners
      float bloom = smoothstep(0., .6, uPower), dot0 = smoothstep(.4, .0, length(q*vec2(1., 1.3)))*(1. - smoothstep(.2, .9, uPower))*step(.01, uPower);
      gl_FragColor = vec4(c*bloom*uGain + vec3(.7, .8, 1.)*dot0*2.5, 1.); }` });
  m.toneMapped = false; m.userData.fxOnly = true; return m; };

/* the news overlay: the banner and headline drawn over the archive photo (bible: 204 DEAD, Haru Ishida) */
EP.newsOverlay = (o = {}) => TK.canvas(640, 480, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  x.fillStyle = "#c8261f"; x.beginPath(); x.moveTo(26, 40); x.lineTo(330, 40); x.lineTo(306, 96); x.lineTo(26, 96); x.fill();
  x.fillStyle = "#fff"; x.font = `800 44px ${TK.FONT}`; x.textBaseline = "middle"; x.fillText("BREAKING", 44, 69);
  for (let i = 0; i < 3; i++){ x.fillStyle = "#c8261f"; x.beginPath(); x.moveTo(344 + i*22, 40); x.lineTo(358 + i*22, 40); x.lineTo(334 + i*22, 96); x.lineTo(320 + i*22, 96); x.fill(); }
  x.fillStyle = "rgba(10,14,22,.86)"; x.fillRect(0, h - 128, w, 82);
  x.fillStyle = "#f4efe6"; x.font = `800 ${o.big || 40}px ${TK.FONT}`; x.textAlign = "center"; x.fillText(o.line || "204 DEAD AT LANTERN CROSSING", w/2, h - 87);
  x.fillStyle = "#c8261f"; x.fillRect(0, h - 46, w, 46); x.fillStyle = "#fff"; x.font = `600 22px ${TK.FONT}`; x.fillText(o.strap || "HARU ISHIDA, STILL LISTED AS MISSING", w/2, h - 22);
});
/* the second channel after the click: a late-night weather map, nothing to read */
EP.weatherTex = () => TK.canvas(640, 480, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1d4a7a"); g.addColorStop(1, "#0d2a4a"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = "#3f7a4a"; x.beginPath(); x.moveTo(120, 420); x.bezierCurveTo(200, 300, 260, 260, 330, 120); x.bezierCurveTo(380, 60, 470, 90, 450, 170); x.bezierCurveTo(430, 260, 360, 330, 300, 430); x.fill();
  for (let i = 0; i < 6; i++){ x.fillStyle = "rgba(220,230,255,.55)"; x.beginPath(); x.ellipse(160 + i*80, 120 + (i % 3)*90, 70, 34, .3, 0, 7); x.fill(); }
  x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, h - 70, w, 70); x.fillStyle = "#f3d27a"; x.fillRect(30, h - 50, 120, 30); x.fillStyle = "#cfe0f5"; x.fillRect(170, h - 50, 300, 30); });

/* ---------------- P1_S02: the archive photo of Haru (bible: red glasses), drawn into a render target ---------------- */
EP.portrait = () => { const scene = new THREE.Scene(); scene.background = TK.lin("#2a3448");
  const haru = CAST.haru(); scene.add(haru.group); haru.group.rotation.y = .12;
  driveRig(haru, "idle", 0, 1); haru.face && haru.face.setState("neutral");
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ map: TK.canvas(256, 192, (x, w, h) => { const g = x.createRadialGradient(w*.5, h*.4, 10, w*.5, h*.5, w*.7); g.addColorStop(0, "#56637a"); g.addColorStop(1, "#1d2433"); x.fillStyle = g; x.fillRect(0, 0, w, h); }) }));
  back.position.set(0, 1.3, -1.2); scene.add(back);
  scene.add(new THREE.HemisphereLight(0xc9d6ee, 0x2a2420, .8)); const key = new THREE.DirectionalLight(0xfff0dc, 1.6); key.position.set(1.5, 2.5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb8ff, .9); rim.position.set(-2, 2, -2); scene.add(rim);
  const head = new THREE.Vector3(); haru.group.updateMatrixWorld(true); haru.bones.head.getWorldPosition(head);
  const cam = new THREE.PerspectiveCamera(24, 4/3, .05, 20); cam.position.set(head.x + .05, head.y + .06, head.z + 1.55); cam.lookAt(head.x, head.y - .02, head.z);
  const rt = new THREE.WebGLRenderTarget(640, 480, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.texture.encoding = THREE.sRGBEncoding;
  return { scene, cam, rt, rig: haru, head, render(renderer, t){ driveRig(haru, "idle", t*.4, .05); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); } };
};

/* ---------------- P1_S03: archive footage, Lantern Crossing in the rain, the hatchback drives into the violet ---------------- */
EP.archive = () => { const scene = new THREE.Scene(); scene.background = TK.lin("#0a0c14"); scene.fog = new THREE.FogExp2(TK.lin("#0e1220"), .055);
  const cross = SET.crossing(); scene.add(cross.group); cross.setState("ringing");
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: TK.lin("#16181e"), roughness: .25, metalness: .1 })); ground.rotation.x = -PI/2; ground.position.y = -.06; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 60), new THREE.MeshStandardMaterial({ color: TK.lin("#24262c"), roughness: .18, metalness: .15 })); road.rotation.x = -PI/2; road.position.set(3.5, -.04, 0); scene.add(road);
  const rift = FXM.rift(); rift.setState("web"); rift.group.position.set(3.5, -.2, -6.5); rift.group.scale.set(1.2, 2.1, 1); scene.add(rift.group);
  const tear = new THREE.Mesh(new THREE.PlaneGeometry(.5, 4.2), new THREE.MeshBasicMaterial({ map: FX.glowTex(), color: TK.lin("#d9a8ff").multiplyScalar(2.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); tear.material.toneMapped = false; tear.position.set(3.5, 2.0, -6.4); scene.add(tear);
  const car = VEH.hatch(); car.group.rotation.y = PI; scene.add(car.group); car.setState("normal"); EP.lights(car, true);
  const rl = new THREE.PointLight(TK.lin("#b05aff"), 6, 16, 1.6); rl.position.set(3.5, 2, -5.5); scene.add(rl);
  const hl = new THREE.SpotLight(TK.lin("#fff2d6"), 9, 22, .5, .6, 1.4); scene.add(hl); scene.add(hl.target);
  scene.add(new THREE.HemisphereLight(0x5a6a90, 0x0a0a10, .35));
  const lamp = new THREE.PointLight(TK.lin("#ff4a3a"), 2.2, 8, 2); lamp.position.set(4.9, 2.2, 2.3); scene.add(lamp);
  const rain = SET.rainKit(scene, [14, 7, 18], false, 420, "#aebdd6"); rain.grp.position.set(3.5, 0, -1);
  const cam = new THREE.PerspectiveCamera(2*Math.atan(22.5/50)*180/PI*1.0, 4/3, .1, 120);
  const rt = new THREE.WebGLRenderTarget(640, 480, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); rt.texture.encoding = THREE.sRGBEncoding;
  /* k: 0..1 over the shot. The car rolls from the near road over the tracks toward the tear and is half swallowed at the end */
  const api = { scene, cam, rt, car, rift, set(k, t, dt){
      const z = TK.lerp(7.5, -6.0, TK.sm(0, 1, k)*.85 + k*.15); car.group.position.set(3.5 + .25, 0, z);
      car.update(t, Math.max(dt, .016)); cross.update(t); rift.update(t); rain.tick(t);
      tear.scale.set(1 + sn(t*9)*.08 + k*.6, 1 + k*.25, 1); tear.material.opacity = .7 + sn(t*13)*.15;
      const sw = TK.sm(.72, 1, k); car.group.visible = sw < .97;
      hl.position.set(3.75, .9, z - 1.6); hl.target.position.set(3.6, .3, z - 9);
      rl.intensity = 5 + sn(t*5)*1.5 + k*4;
      // camera: low, rear three quarter, tracking with the car and letting it pull away
      const cz = z + TK.lerp(4.2, 7.0, k); cam.position.set(5.3 - k*.6, .8, cz); cam.lookAt(3.6, 1.0 + k*.4, z - 3.2);
    },
    render(renderer){ renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); } };
  return api;
};

/* ---------------- the laundromat interior (PLAN_laundromat) ---------------- */
EP.laundromat = () => { const g = new THREE.Group(); g.name = "laundromat"; const W = 8, D = 6, H = 3.05, p = [];
  const tile = (q) => ((Math.floor(q.x/.4) + Math.floor(-q.z/.4)) % 2 ? "#2d333d" : "#3a414c");
  p.push([TK.at(TK.blk(W, .08, D, .02), [W/2, -.04, -D/2]), tile, "s", "enamel"]);
  const wall = (q) => (q.y < 1.15 ? (Math.floor(q.y*6) % 2 ? "#41645e" : "#476b64") : "#a9a293");
  p.push([TK.at(TK.blk(W, H, .16, .02), [W/2, H/2, -D - .08]), wall, "", "plaster"]);                 // north wall (behind the washers)
  p.push([TK.at(TK.blk(.16, H, D, .02), [W + .08, H/2, -D/2]), wall, "", "plaster"]);                 // east wall
  p.push([TK.at(TK.blk(W, H, .16, .02), [W/2, H/2, .08]), wall, "", "plaster"]);                      // south wall
  p.push([TK.at(TK.blk(W + .3, .1, D + .3, .02), [W/2, H + .05, -D/2]), "#5d5a55", "", "plaster"]);   // ceiling
  // west wall: the glass front. Sill, transom, mullions; the door near the north end
  p.push([TK.at(TK.blk(.2, .55, D, .03), [-.1, .275, -D/2]), "#40433f", "s", "concrete"], [TK.at(TK.blk(.2, .5, D, .03), [-.1, H - .25, -D/2]), "#6a665e", "", "plaster"]);
  for (let z = 0; z >= -D; z -= 1.2) p.push([TK.at(TK.blk(.12, H - 1.05, .08, .2), [-.06, .55 + (H - 1.05)/2, z]), "#2a2c2e", "m", "metal"]);
  p.push([TK.at(TK.blk(.12, .06, D, .2), [-.06, .58, -D/2]), "#2a2c2e", "m", "metal"], [TK.at(TK.blk(.12, .06, D, .2), [-.06, H - .52, -D/2]), "#2a2c2e", "m", "metal"]);
  // counter: service counter on the south-east mark, a back shelf behind it
  p.push([TK.at(TK.blk(1.7, .98, .7, .06), [6.65, .49, -1.05]), "#7a6a58", "", "wood"], [TK.at(TK.blk(1.86, .05, .82, .1), [6.65, 1.0, -1.05]), "#c9c2b2", "s", "plastic"]);
  p.push([TK.at(TK.blk(1.9, 1.6, .32, .05), [6.65, 1.25, -.16]), "#5a4e42", "", "wood"]);
  for (let k = 0; k < 6; k++) p.push([TK.at(TK.blk(.2, .28, .14, .2), [5.95 + k*.28, 1.25 + (k % 2)*.4, -.32]), ["#e2573c", "#3d7bc4", "#f0d24a", "#e8e2d4", "#4caf73", "#d94f8a"][k], "s", "plastic"]); // detergent boxes
  p.push([TK.at(TK.blk(.3, .22, .22, .2), [7.25, 1.13, -1.15]), "#6d6f72", "m", "metal"]);           // coin changer
  // chairs: a row of teal plastic shells on a steel beam, middle mark, facing the washers
  const CH = [];
  for (let k = 0; k < 6; k++){ const x = 1.25 + k*.62; CH.push([TK.at(TK.blk(.48, .06, .46, .3), [x, .45, -2.85]), "#2f8b86", "s", "plastic"], [TK.at(TK.blk(.48, .5, .06, .3), [x, .74, -2.62], [.12, 0, 0]), "#2f8b86", "s", "plastic"]); }
  CH.push([TK.at(TK.blk(3.9, .06, .08, .2), [2.8, .38, -2.8]), "#8d9298", "m", "metal"]); for (const x of [1.0, 4.6]) CH.push([TK.at(TK.blk(.06, .38, .5, .2), [x, .19, -2.8]), "#8d9298", "m", "metal"]);
  p.push(...CH);
  // a folding table on the east wall, a bin, a plant
  p.push([TK.at(TK.blk(.7, .05, 2.2, .1), [7.55, .9, -3.6]), "#d8d2c4", "s", "plastic"], [TK.at(TK.blk(.06, .9, 2.0, .2), [7.8, .45, -3.6]), "#8d9298", "m", "metal"]);
  p.push([TK.at(new THREE.CylinderGeometry(.18, .15, .5, 16), [4.9, .25, -1.9]), "#3a3d42", "s", "plastic"]);
  g.add(TK.model(p, { wear: .04 }));
  for (let i = 0; i < 9; i++){ const w = PROP.washer(i); w.position.set(2.15 + i*.66, 0, -D + .38); g.add(w); }
  for (const [x, col] of [[2.5, "#3d6fc4"], [4.5, "#e8e2d4"], [6.6, "#3d6fc4"]]){ const b = TK.model([[TK.at(TK.blk(.46, .26, .34, .15), [0, .13, 0]), col, "s", "plastic"]]); b.position.set(x, .86, -D + .4); g.add(b); }
  const pl = []; for (let k = 0; k < 9; k++) pl.push([TK.ellip([7.5 + sn(k*2.4)*.2, .55 + (k % 3)*.15, -5.4 + cs(k*2.4)*.2], .15, .28, .1, 8, 6), k % 2 ? "#3f6e46" : "#4f8452"]);
  pl.push([TK.at(new THREE.CylinderGeometry(.2, .16, .4, 14), [7.5, .2, -5.4]), "#9a5a3a"]); g.add(TK.model(pl));
  // notice board on the south wall: pinned papers, nothing readable
  const nb = [[TK.at(TK.blk(1.4, .9, .04, .1), [3.2, 1.6, -.05]), "#8a6a48"]]; for (let k = 0; k < 7; k++) nb.push([TK.at(TK.blk(.22, .3, .01, .05), [2.7 + (k % 4)*.3, 1.75 - Math.floor(k/4)*.38, -.08], [0, 0, (TK.hash(k, 1, 2) - .5)*.2]), ["#efe9da", "#f3e3a0", "#dfe9f2"][k % 3]]); g.add(TK.model(nb));
  // the CRT on its bracket, north-west corner, turned to the chairs (bible: one old CRT)
  const tvYaw = Math.atan2(2.8 - 1.0, -2.85 - -5.3);
  const tvPivot = new THREE.Group(); tvPivot.position.set(1.0, 2.0, -5.3); tvPivot.rotation.y = tvYaw; g.add(tvPivot);
  const tvTilt = new THREE.Group(); tvTilt.rotation.x = .2; tvPivot.add(tvTilt);
  const tv = PROP.crt(); tv.position.set(0, 0, 0); tvTilt.add(tv);
  tv.children.filter(o => o.isSprite || (o.userData && o.userData.halo)).forEach(o => o.visible = false);
  g.add(TK.model([[TK.at(TK.blk(.07, .9, .07, .3), [.55, 2.15, -5.95]), "#3a3a3e", "m", "metal"], [TK.at(TK.blk(.07, .07, .75, .3), [.55, 2.0, -5.6], [0, 0, 0]), "#3a3a3e", "m", "metal"], [TK.at(TK.blk(.72, .05, .6, .3), [1.0, 1.97, -5.32], [0, tvYaw, 0]), "#3a3a3e", "m", "metal"]]));
  const scrMat = EP.screenMat(); tv.userData.screen.material = scrMat; tv.userData.screen.renderOrder = 2;
  // windows: the street backdrop, rain outside, rain on the glass
  const across = EP.streetAcross({ x0: -9.2, z0: 9, z1: -15 }); g.add(across.group);   // the real street across the road (Version 2 window view)
  const outGround = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 26), new THREE.MeshStandardMaterial({ color: TK.lin("#101217"), roughness: .12, metalness: .25, envMapIntensity: 1.4 })); outGround.rotation.x = -PI/2; outGround.position.set(-4.6, -.02, -3); g.add(outGround);
  g.add(TK.model([[TK.at(TK.blk(1.6, .14, 26, .02), [-.8, .05, -3]), "#4a4b4d", "", "concrete"], [TK.at(TK.blk(.14, .16, 26, .02), [-1.6, .06, -3]), "#8a8a86", "", "concrete"],
    ...[-4.6].flatMap(x => [...Array(9)].map((_, i) => [TK.at(TK.blk(.14, .01, 1.6, .02), [x, -.012, 8 - i*3]), "#b9b6a8", "", "paint"]))]));    // pavement, kerb, the road's centre dashes
  const rainOut = SET.rainKit(g, [3, H + .4, D + 2], false, 240, "#9fb0cf"); rainOut.grp.position.set(-1.8, 0, -3);
  const rainRoad = SET.rainKit(g, [6, 7, 20], false, 420, "#8fa0c0"); rainRoad.grp.position.set(-5.4, 0, -3);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(D, H - 1.05), EP.rainGlassMat({ sx: 6, sy: 2 })); glass.position.set(-.02, .55 + (H - 1.05)/2, -D/2); glass.rotation.y = PI/2; glass.renderOrder = 4; g.add(glass);
  // ceiling tubes: three fixtures, only the one over the counter is on
  const tubes = []; for (const [x, z] of [[2.0, -3.8], [4.6, -3.8], [6.6, -1.4]]){ const on = x > 6; const t = new THREE.Mesh(TK.at(TK.blk(1.3, .05, .12, .3), [x, H - .06, z]), on ? TK.glowMat("#fff1d6", 1.5).clone() : new THREE.MeshStandardMaterial({ color: TK.lin("#cfd2d6"), roughness: .4 })); g.add(t); tubes.push(t);
    g.add(TK.model([[TK.at(TK.blk(1.45, .06, .22, .2), [x, H - .02, z]), "#d8dad8", "s", "metal"]])); }
  // lights: the CRT (cool, follows the picture), the counter tube, the street through the glass, washer LEDs
  const L = {};
  L.crt = new THREE.PointLight(TK.lin("#8fb4ff"), 0, 7, 1.7); L.crt.position.set(1.2, 1.9, -4.85); g.add(L.crt);
  L.tube = new THREE.PointLight(TK.lin("#ffe2b8"), 1.4, 5.5, 1.8); L.tube.position.set(6.6, H - .3, -1.4); g.add(L.tube);
  L.street = new THREE.SpotLight(TK.lin("#7f9cc9"), 5, 16, .55, .7, 1.2); L.street.position.set(-3.2, 3.6, -2.4); L.street.target.position.set(3.5, 0, -3.8); g.add(L.street, L.street.target);
  L.street.castShadow = true; L.street.shadow.mapSize.set(1024, 1024); L.street.shadow.bias = -.0008;
  L.fill = new THREE.HemisphereLight(0x3a4a6a, 0x0c0d10, .22); g.add(L.fill);
  const marks = { tv, tvPivot, chair: new THREE.Vector3(2.8, .48, -2.85), counterTop: 1.025, keysAt: new THREE.Vector3(6.25, 1.03, -1.25), workerAt: new THREE.Vector3(6.85, 0, -.45) };
  return { group: g, tv, scrMat, tubes, L, marks, glass, across, update(t){ rainOut.tick(t); rainRoad.tick(t*1.07); glass.material.uniforms.uTime.value = t; scrMat.uniforms.uTime.value = t; } };
};

/* ---------------- the street across from the laundromat (Version 2 of the window view, Sam's note: "more realism") ----------------
   Real 3D buildings with depth instead of a painted backdrop: two to four storeys, recessed windows with frames, sills and lit rooms
   behind curtains, shopfronts with awnings and lightboxes, vertical signs, balconies, air-con units, drainpipes, parapets and roof
   tanks; a taller row behind with sparse lit windows; utility poles and sagging wires; a wet road whose puddles carry long coloured
   reflections; rain over the road and layered haze so the far side falls back. Built in laundromat space: the glass front is x = 0,
   the room is z 0..-6, so this street runs along z at negative x. One draw call per finish for the blocks, a few for the glow. */
EP.roomTex = (kind, seed) => TK.canvas(64, 64, (x, w, h) => { // what a lit window shows: a room behind glass, curtains, a lamp
  const warm = kind === "warm", tv = kind === "tv", base = warm ? ["#f6c27a", "#b5713a"] : tv ? ["#9fc3ff", "#3b5a8f"] : ["#e9e3d0", "#9a917c"];
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = "rgba(40,24,16,.55)"; x.fillRect(0, h*.62, w*(.35 + TK.hash(seed, 1, 2)*.4), h*.38);           // furniture in silhouette
  if (TK.hash(seed, 4, 4) > .4){ x.fillStyle = warm ? "rgba(255,236,200,.75)" : "rgba(230,236,255,.6)"; for (let i = 0; i < 7; i++) x.fillRect(i*w/7, 0, w/14, h); } // curtain folds
  x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); });
EP.signTex = (text, o = {}) => TK.canvas(o.w || 256, o.h || 64, (x, w, h) => { x.fillStyle = o.bg || "#101418"; x.fillRect(0, 0, w, h);
  x.strokeStyle = o.edge || o.col; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = o.col || "#ffd9a0"; x.textAlign = "center"; x.textBaseline = "middle";
  if (o.vert){ const n = text.length, s = Math.min(w*.62, (h - 20)/n); x.font = `700 ${s}px ${TK.FONT}`; for (let i = 0; i < n; i++) x.fillText(text[i], w/2, 10 + s*(i + .5)); }
  else { x.font = `700 ${h*.46}px ${TK.FONT}`; x.fillText(text, w/2, h/2 + 2); } });
EP.glowTexMat = (tex, k = 1.6, op = 1) => { const m = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k), transparent: op < 1, opacity: op }); m.toneMapped = false; m.userData.fxOnly = true; return m; };
EP.streetAcross = (o = {}) => {
  const g = new THREE.Group(); g.name = "street across"; const X0 = o.x0 ?? -9.2, Z0 = o.z0 ?? 9, Z1 = o.z1 ?? -15, p = [], glow = new THREE.Group(); g.add(glow);
  const R = (a, b, c) => TK.hash(a, b, c), WALLS = ["#77746c", "#8e8676", "#5f6468", "#7a6656", "#6d7570", "#94907f", "#5b5450"];
  const winTex = [EP.roomTex("warm", 1), EP.roomTex("warm", 7), EP.roomTex("cool", 3), EP.roomTex("tv", 5)], winMats = winTex.map((t, i) => EP.glowTexMat(t, i === 3 ? 1.1 : 1.35));
  const darkWin = new THREE.MeshStandardMaterial({ color: TK.lin("#0d1117"), roughness: .06, metalness: .4, envMapIntensity: 1.6 });
  const reflTex = TK.canvas(32, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffffff"); gr.addColorStop(.25, "#8a8a8a"); gr.addColorStop(1, "#000000"); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  const streak = (z, y0, col, wdt, len, k = .5) => { // a light's reflection laid on the wet road, pointing at the laundromat
    const m = new THREE.MeshBasicMaterial({ color: TK.lin(col).multiplyScalar(k), alphaMap: reflTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); m.toneMapped = false; m.userData.fxOnly = true;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(wdt, len), m); s.rotation.x = -PI/2; s.rotation.z = PI/2; s.position.set(X0 + .6 + len/2, .012 + y0*0, z); glow.add(s); return s; };
  const win = (x, y, z, w, h, lit, seed) => { // a window: lit room or dark glass on the face, a frame standing proud of it, a deep sill, a lintel
    p.push([TK.at(TK.blk(.08, h + .12, .07, .2), [x + .04, y, z - w/2 - .02]), "#2a2826", "s", "metal"], [TK.at(TK.blk(.08, h + .12, .07, .2), [x + .04, y, z + w/2 + .02]), "#2a2826", "s", "metal"],
      [TK.at(TK.blk(.08, .07, w + .1, .2), [x + .04, y + h/2 + .03, z]), "#2a2826", "s", "metal"], [TK.at(TK.blk(.18, .06, w + .24, .2), [x + .09, y - h/2 - .04, z]), "#9a958a", "", "concrete"],
      [TK.at(TK.blk(.1, .14, w + .36, .2), [x + .05, y + h/2 + .13, z]), "#5a5650", "", "concrete"], [TK.at(TK.blk(.05, h, .03, .2), [x + .035, y, z]), "#2a2826", "s", "metal"]);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit >= 0 ? winMats[lit] : darkWin); pane.position.set(x + .012, y, z); pane.rotation.y = PI/2; glow.add(pane);
    if (lit >= 0 && lit < 3) streak(z, y, lit === 2 ? "#e6e2d6" : "#ffc27a", w*.7, 5.5 + y*.6, .16);
    return pane; };
  let z = Z0, bi = 0; const front = [];
  while (z > Z1){ const bw = 3.4 + R(bi, 2, 1)*2.6, fl = 2 + Math.floor(R(bi, 3, 3)*2.6), FH = 2.95, H = fl*FH + .6, zc = z - bw/2, col = WALLS[bi % WALLS.length], shop = R(bi, 5, 5) > .25;
    const tone = (q, n) => { const k = TK.hash(Math.round(q.y*3), Math.round(q.z*3), bi); return n.x > .5 && k > .8 ? "#4d4a46" : col; };
    p.push([TK.at(TK.blk(6, H, bw - .06, .04), [X0 - 3, H/2, zc]), tone, "", "plaster"]);                                       // the block itself
    p.push([TK.at(TK.blk(.35, .22, bw + .04, .1), [X0 + .1, H - .05, zc]), "#3f3c39", "", "concrete"]);                           // parapet cap
    for (let f = 1; f < fl; f++) p.push([TK.at(TK.blk(.1, .12, bw - .06, .1), [X0 + .04, f*FH, zc]), "#55524d", "", "concrete"]); // floor bands
    // ground floor: a lit shopfront with an awning and a lightbox, or a closed shutter
    if (shop){ const kind = Math.floor(R(bi, 6, 1)*4), sCol = ["#ffcf8a", "#9fe0d0", "#ffb0a0", "#d8e6ff"][kind], name = ["NOODLES", "PHARMACY", "SNACK BAR", "BOOKS"][kind];
      p.push([TK.at(TK.blk(.3, 2.3, .14, .1), [X0 - .05, 1.15, zc - bw/2 + .25]), "#2c2a28", "s", "metal"], [TK.at(TK.blk(.3, 2.3, .14, .1), [X0 - .05, 1.15, zc + bw/2 - .25]), "#2c2a28", "s", "metal"]);
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(bw - .6, 2.0), EP.glowTexMat(EP.roomTex(kind === 2 ? "warm" : "cool", bi + 11), 1.25)); sf.position.set(X0 + .012, 1.1, zc); sf.rotation.y = PI/2; glow.add(sf);
      p.push([TK.at(TK.blk(.05, .06, bw - .5, .1), [X0 - .02, 1.05, zc]), "#2c2a28", "s", "metal"]);
      const aw = TK.at(TK.blk(1.05, .05, bw - .3, .1), [X0 + .5, 2.62, zc], [0, 0, -.32]); p.push([aw, (q) => (Math.floor(q.z*2.5) % 2 ? "#7a2b24" : "#d8cfbd"), "", "cloth"]);
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(bw*.7, .42), EP.glowTexMat(EP.signTex(name, { col: sCol, bg: "#141518" }), 1.4)); lb.position.set(X0 + .02, 2.25 + .55, zc); lb.position.x = X0 + .03; lb.position.y = 3.0; lb.rotation.y = PI/2; glow.add(lb);
      streak(zc, 1, sCol, bw*.75, 7, .32); streak(zc, 3, sCol, bw*.35, 7.5, .22); front.push({ z: zc, col: sCol }); }
    else { p.push([TK.at(TK.blk(.08, 2.3, bw - .5, .1), [X0 - .02, 1.15, zc]), (q) => (Math.floor(q.y*14) % 2 ? "#6f726f" : "#5d605e"), "m", "metal"]); }
    // upper floors: windows, some lit, a balcony here and there, air-con units and a drainpipe
    const nw = Math.max(1, Math.floor((bw - .6)/1.5));
    for (let f = 1; f < fl; f++){ const y = f*FH + 1.45; const balc = R(bi, f, 9) > .7;
      for (let i = 0; i < nw; i++){ const wz = zc - (bw - .6)/2 + (bw - .6)*(i + .5)/nw, r = R(bi*7 + f, i, 3); win(X0, y, wz, 1.05, 1.25, r > .52 ? Math.floor(R(bi, f, i)*4) : -1, bi*31 + f*7 + i);
        if (!balc && R(bi, f, i + 20) > .62) p.push([TK.at(TK.rbox(.36, .5, .7, .04), [X0 + .2, y - .95, wz + .2]), "#c9c6bd", "s", "plastic"], [TK.at(TK.blk(.02, .34, .5, .2), [X0 + .385, y - .95, wz + .2]), "#55544f", "m", "metal"]); }
      if (balc){ p.push([TK.at(TK.blk(.95, .12, bw - .7, .06), [X0 + .47, y - .78, zc]), "#6a6660", "", "concrete"]);
        for (let k = 0; k <= Math.floor((bw - .7)/.14); k++) p.push([TK.at(TK.blk(.025, .9, .025, .2), [X0 + .9, y - .3, zc - (bw - .7)/2 + k*.14]), "#2e2d2b", "m", "metal"]);
        p.push([TK.at(TK.blk(.04, .04, bw - .7, .2), [X0 + .9, y + .16, zc]), "#2e2d2b", "m", "metal"]);
        if (R(bi, f, 33) > .5) for (let k = 0; k < 4; k++) p.push([TK.at(TK.blk(.02, .5 + R(bi, k, 2)*.3, .3, .1), [X0 + .7, y - .3, zc - .8 + k*.42]), ["#d9d2c2", "#8fa6b8", "#c76a5a", "#e6dfc8"][k], "", "cloth"]); } } // washing on the rail
    p.push([TK.at(new THREE.CylinderGeometry(.045, .045, H, 8), [X0 + .1, H/2, zc + bw/2 - .12]), "#4a4a48", "m", "metal"]);
    if (R(bi, 8, 8) > .5) p.push([TK.at(new THREE.CylinderGeometry(.5, .5, 1.1, 14), [X0 - 2.2, H + .55, zc + .6]), "#8f8a80", "m", "metal"], [TK.at(TK.blk(1.2, .3, 1.2, .1), [X0 - 2.2, H + .15, zc + .6]), "#3a3836", "m", "metal"]);
    // a vertical sign on every third block
    if (bi % 3 === 1){ const txt = ["居酒屋", "ラーメン", "薬局", "喫茶"][bi % 4], sc = ["#ff8a5a", "#ffd27a", "#8ff0d8", "#ffb7d0"][bi % 4];
      const vs = new THREE.Mesh(new THREE.BoxGeometry(.5, 2.4, .14), EP.glowTexMat(EP.signTex(txt, { w: 64, h: 256, vert: true, col: sc, bg: "#16110f" }), 1.6)); vs.position.set(X0 + .55, FH + 1.6, zc - bw/2 + .6); vs.rotation.y = PI/2; glow.add(vs);
      p.push([TK.at(TK.blk(.4, .05, .05, .2), [X0 + .2, FH + 2.6, zc - bw/2 + .6]), "#2e2d2b", "m", "metal"], [TK.at(TK.blk(.4, .05, .05, .2), [X0 + .2, FH + .6, zc - bw/2 + .6]), "#2e2d2b", "m", "metal"]);
      streak(zc - bw/2 + .6, 4, sc, .45, 8.5, .45); }
    z -= bw; bi++; }
  // the pavement and kerb on the far side
  p.push([TK.at(TK.blk(1.4, .14, Z0 - Z1, .02), [X0 + .7, .07, (Z0 + Z1)/2]), "#4b4c4e", "", "concrete"], [TK.at(TK.blk(.14, .16, Z0 - Z1, .02), [X0 + 1.4, .08, (Z0 + Z1)/2]), "#8a8a86", "", "concrete"]);
  // utility poles with sagging wires and a transformer, a vending machine, a parked scooter
  const poles = [4.2, -5.6, -14]; for (const pz of poles) p.push([TK.at(new THREE.CylinderGeometry(.13, .16, 8.5, 10), [X0 + 1.2, 4.25, pz]), "#6e6c66", "", "concrete"], [TK.at(TK.blk(.12, .12, 1.6, .2), [X0 + 1.2, 7.6, pz]), "#3c3a37", "m", "metal"],
    [TK.at(new THREE.CylinderGeometry(.22, .22, .6, 12), [X0 + 1.45, 6.4, pz]), "#7d7f7e", "m", "metal"]);
  for (let i = 0; i < poles.length - 1; i++) for (const [dy, dz] of [[7.65, -.7], [7.65, .7], [7.1, 0]]){ const a = [X0 + 1.2, dy, poles[i] + dz], b = [X0 + 1.2, dy, poles[i + 1] + dz];
    p.push([TK.tube([a, [a[0], dy - .55, (a[2] + b[2])/2], b], () => [.012, .012], 4, { seg: 12 }), "#121212", "s", "rubber"]); }
  p.push([TK.at(TK.blk(.7, 1.8, .9, .05), [X0 + .5, .9, -2.3]), "#c8cbd0", "s", "metal"]);
  const vm = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.2), EP.glowTexMat(EP.roomTex("cool", 99), 1.5)); vm.position.set(X0 + .86, 1.1, -2.3); vm.rotation.y = PI/2; glow.add(vm); streak(-2.3, 1, "#d8e6ff", .7, 6, .3);
  p.push([TK.at(TK.rbox(.5, .5, 1.4, .1), [X0 + .9, .55, 1.6]), "#3c5a7a", "p"], [TK.at(new THREE.TorusGeometry(.2, .06, 6, 14), [X0 + .9, .22, 2.15], [0, PI/2, 0]), "#1a1a1a", "s", "rubber"], [TK.at(new THREE.TorusGeometry(.2, .06, 6, 14), [X0 + .9, .22, 1.05], [0, PI/2, 0]), "#1a1a1a", "s", "rubber"]);
  g.add(TK.model(p, { wear: .05 }));
  // the taller row behind, much further back: dark masses with a few lit windows, then the sky's glow over the town
  const farTex = TK.canvas(512, 256, (x, w, h) => { x.fillStyle = "#000"; x.fillRect(0, 0, w, h); for (let r = 0; r < 18; r++) for (let c = 0; c < 40; c++){ const k = TK.hash(r, c, 77); if (k < .86) continue; x.fillStyle = k > .96 ? "#ffcf8a" : k > .92 ? "#e8a35a" : "#7f9cc9"; x.fillRect(c*12.8 + 3, r*14 + 3, 6, 6); } });
  for (let i = 0; i < 7; i++){ const h = 11 + R(i, 1, 9)*12, w = 5 + R(i, 2, 9)*6, zc = Z0 - 2 - i*(Z0 - Z1 + 6)/7; const m = new THREE.Mesh(new THREE.BoxGeometry(6, h, w), new THREE.MeshStandardMaterial({ color: TK.lin("#151a24"), roughness: .9 }));
    m.position.set(X0 - 12, h/2, zc); g.add(m); const t = farTex.clone(); t.needsUpdate = true; t.repeat.set(w/20, h/18); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(w*.9, h*.85), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(.8, .8, .8) })); lw.material.toneMapped = false; lw.material.userData.fxOnly = true;
    lw.position.set(X0 - 8.98, h/2 + .5, zc); lw.rotation.y = PI/2; g.add(lw); }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ map: TK.canvas(16, 128, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#04060c"); gr.addColorStop(.7, "#18203a"); gr.addColorStop(1, "#2b2a3a"); x.fillStyle = gr; x.fillRect(0, 0, w, h); }) }));
  sky.material.toneMapped = false; sky.position.set(X0 - 30, 14, (Z0 + Z1)/2); sky.rotation.y = PI/2; g.add(sky);
  // haze: thin layers between here and the far row so distance reads in the rain
  for (const [dx, op] of [[1.6, .1], [-1.5, .16], [-7.5, .3]]){ const hz = new THREE.Mesh(new THREE.PlaneGeometry(Z0 - Z1 + 20, 26), new THREE.MeshBasicMaterial({ color: TK.lin("#1c2436"), transparent: true, opacity: op, depthWrite: false }));
    hz.material.userData.fxOnly = true; hz.position.set(X0 + dx, 10, (Z0 + Z1)/2); hz.rotation.y = PI/2; hz.renderOrder = 1; g.add(hz); }
  // a car that passes now and then: two headlights, a dark body, red tails; its beams sweep the street and, through the glass, the room
  const car = new THREE.Group(); g.add(car); car.visible = false;
  car.add(TK.model([[TK.at(TK.rbox(1.6, .7, 3.8, .2), [0, .62, 0]), "#1a1d22", "p"], [TK.at(TK.rbox(1.4, .5, 1.9, .2), [0, 1.2, -.2]), "#101318", "gd"]]));
  for (const s of [-1, 1]){ TK.halo(car, [s*.6, .65, 1.95], "#fff1d6", 1.6, .9); TK.halo(car, [s*.62, .7, -1.95], "#ff3a2a", .8, .7); }
  const beamM = new THREE.MeshBasicMaterial({ color: TK.lin("#fff2d6").multiplyScalar(.6), alphaMap: reflTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); beamM.toneMapped = false; beamM.userData.fxOnly = true;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 9), beamM); pool.rotation.x = -PI/2; pool.position.set(0, .03, 6.3); car.add(pool);
  const sweep = new THREE.SpotLight(TK.lin("#fff0d8"), 0, 22, .55, .6, 1.2); g.add(sweep, sweep.target);
  const api = { group: g, front, car, sweep,
    /* k: 0..1 along the street (from +z toward -z), or < 0 for no car. The beam swings into the room as the car passes the window */
    pass(k, back){ if (k < 0 || k > 1){ car.visible = false; sweep.intensity = 0; return; } car.visible = true; const s = back ? -1 : 1, zz = back ? TK.lerp(Z1 - 4, Z0 + 4, k) : TK.lerp(Z0 + 4, Z1 - 4, k);
      car.position.set(back ? -6.2 : -3.4, 0, zz); car.rotation.y = back ? 0 : PI;   // back: the far lane, driving the other way
      const near = Math.exp(-((zz + 3)**2)/18)*(back ? .55 : 1); sweep.position.set(car.position.x + .6, .9, zz - 1.2*s); sweep.target.position.set(4.5, .8, zz - 6*s); sweep.target.updateMatrixWorld(); sweep.intensity = 14*near; } };
  return api;
};

/* ---------------- the street outside (PLAN_laundromat_ext) ---------------- */
EP.street = () => { const g = new THREE.Group(); g.name = "street"; const p = [];
  // forecourt and road: wet concrete and asphalt, a kerb, a few puddles
  p.push([TK.at(TK.blk(16, .08, 5, .02), [4, -.04, -2.5]), (q) => (TK.hash(Math.floor(q.x*2), 3, Math.floor(q.z*2)) > .85 ? "#3e4048" : "#4a4c52"), "s", "concrete"]);
  p.push([TK.at(TK.blk(16, .1, 8, .02), [4, -.08, 4]), "#26272c", "s", "asphalt"], [TK.at(TK.blk(16, .14, .2, .05), [4, .0, 0]), "#7a7a74", "", "concrete"]);
  for (let x = -3; x < 12; x += 3) p.push([TK.at(TK.blk(1.4, .01, .14, .1), [x, .015, 2.2]), "#d8d2c0"]); // centre line
  // the shop: lower plinth, glass front with mullions, the door on the east, sign band, upper floor
  const F = -4.6; p.push([TK.at(TK.blk(8.6, .5, .3, .03), [3.5, .25, F]), "#3c3f42", "s", "concrete"]);
  p.push([TK.at(TK.blk(8.6, 3.3, .3, .03), [3.5, 5.3, F]), "#c9c4b6", "", "plaster"], [TK.at(TK.blk(.4, 3.6, .4, .03), [-.75, 1.8, F]), "#bdb8aa", "", "plaster"], [TK.at(TK.blk(.4, 3.6, .4, .03), [7.75, 1.8, F]), "#bdb8aa", "", "plaster"]);
  for (let x = -.55; x <= 7.6; x += 1.15) p.push([TK.at(TK.blk(.07, 2.6, .1, .2), [x, 1.8, F + .12]), "#2a2c2e", "m", "metal"]);
  p.push([TK.at(TK.blk(8.3, .08, .12, .2), [3.5, .52, F + .12]), "#2a2c2e", "m", "metal"], [TK.at(TK.blk(8.3, .1, .12, .2), [3.5, 3.1, F + .12]), "#2a2c2e", "m", "metal"]);
  p.push([TK.at(TK.blk(8.6, .72, .34, .1), [3.5, 3.5, F + .1]), "#1d3a5c", "s", "plastic"]);                    // sign band
  for (let x = .3; x < 7; x += 1.8) p.push([TK.at(TK.blk(1.1, .8, .06, .05), [x, 5.2, F + .16]), "#1c2230", "s"], [TK.at(TK.blk(1.2, .06, .1, .05), [x, 4.78, F + .16]), "#8a8476"]);
  p.push([TK.at(TK.blk(.1, 6, .1, .3), [7.95, 3, F + .3]), "#7a7a74", "m", "metal"]);                             // drainpipe
  // a lit drinks machine by the door, a bike, cones of the neighbour buildings either side
  p.push([TK.at(TK.blk(.9, 1.8, .7, .05), [8.6, .9, -4.1]), "#d8dde2", "s", "metal"], [TK.at(TK.blk(.7, 1.1, .02, .05), [8.6, 1.15, -3.74]), "#e8f2ff", "e#e8f2ff:1.4"]);
  for (const [x, w, c] of [[-4.5, 7, "#5a5852"], [12.5, 8, "#4a4c50"]]) p.push([TK.at(TK.blk(w, 7, 6, .02), [x, 3.5, F - 3]), c, "", "plaster"]);
  g.add(TK.model(p, { wear: .05 }));
  // sign and the glow behind the glass: the washers and the TV seen from the street
  const sign = TK.decal(TK.canvas(1024, 96, (x, w, h) => { x.fillStyle = "#e9f1f6"; x.fillRect(0, 0, w, h); x.fillStyle = "#1d4a7a"; x.font = `800 58px ${TK.FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("COIN LAUNDRY  24H", w/2, h/2 + 3); }), 6.6, .56, { glow: true, transparent: false });
  sign.position.set(3.5, 3.5, F + .28); g.add(sign); sign.material.color.multiplyScalar(1.3);
  const inside = TK.canvas(1024, 400, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1a2232"); gr.addColorStop(1, "#0c1018"); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++){ const cx = 80 + i*95; x.fillStyle = "#3c434e"; x.fillRect(cx - 38, 190, 76, 150); x.strokeStyle = "#8fa3b8"; x.lineWidth = 6; x.beginPath(); x.arc(cx, 268, 26, 0, 7); x.stroke(); }
    const rg = x.createRadialGradient(150, 110, 0, 150, 110, 200); rg.addColorStop(0, "rgba(150,190,255,.9)"); rg.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = rg; x.fillRect(0, 0, 420, 320); x.fillStyle = "#cfe0ff"; x.fillRect(120, 88, 60, 44);
    x.fillStyle = "rgba(255,226,180,.35)"; x.fillRect(780, 0, 200, 14); });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.55), new THREE.MeshBasicMaterial({ map: inside, color: TK.lin("#ffffff").multiplyScalar(.9) })); glow.material.toneMapped = false; glow.position.set(3.45, 1.83, F - .4); g.add(glow);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.55), EP.rainGlassMat({ sx: 8, sy: 2.5, k: .8 })); glass.position.set(3.45, 1.83, F + .1); glass.renderOrder = 4; g.add(glass);
  // street lamp at the east end of the forecourt
  g.add(TK.model([[TK.at(TK.blk(.12, 5.2, .12, .3), [9.6, 2.6, -.3]), "#55575a", "m", "metal"], [TK.at(TK.blk(1.2, .1, .12, .3), [9.1, 5.15, -.3]), "#55575a", "m", "metal"], [TK.at(TK.blk(.5, .12, .25, .3), [8.6, 5.06, -.3]), "#f4f0e6", "e#fff1d0:2.2"]]));
  // the car on the forecourt mark, nose west so the cream fender faces the street (see episode/README.md)
  const car = VEH.hatch(); car.group.position.set(3.2, 0, -2.75); car.group.rotation.y = -PI/2; g.add(car.group); car.setState("normal");
  // rain: a big box over the forecourt and a near sheet for the low cameras
  const rain = SET.rainKit(g, [14, 6, 7], false, 520, "#a9b8d6"); rain.grp.position.set(4, 0, -2);
  const rainNear = SET.rainKit(g, [4, 2.5, 3], false, 160, "#c3cfe6"); rainNear.grp.position.set(1, 0, -1);
  const L = {};
  L.glow = new THREE.SpotLight(TK.lin("#a9c3ff"), 7, 12, .9, .8, 1.3); L.glow.position.set(3.4, 2.6, -4.0); L.glow.target.position.set(3.4, 0, -1.2); g.add(L.glow, L.glow.target);
  L.lamp = new THREE.SpotLight(TK.lin("#ffe0b0"), 9, 18, .7, .6, 1.3); L.lamp.position.set(8.6, 5, -.3); L.lamp.target.position.set(4, 0, -2.6); g.add(L.lamp, L.lamp.target);
  L.lamp.castShadow = true; L.lamp.shadow.mapSize.set(1024, 1024); L.lamp.shadow.bias = -.0008;
  L.vend = new THREE.PointLight(TK.lin("#e8f2ff"), 1.5, 5, 2); L.vend.position.set(8.6, 1.2, -3.2); g.add(L.vend);
  L.fill = new THREE.HemisphereLight(0x33405e, 0x0a0a0e, .3); g.add(L.fill);
  L.head = [-1, 1].map(s => { const sp = new THREE.SpotLight(TK.lin("#fff1d6"), 0, 22, .42, .5, 1.3); g.add(sp, sp.target); return sp; });
  L.dome = new THREE.PointLight(TK.lin("#ffd7a3"), 0, 1.9, 2); car.cabin.add(L.dome); // the car's dome light, so you can see who is inside
  return { group: g, car, L, F, update(t, dt){ rain.tick(t); rainNear.tick(t*1.1); glass.material.uniforms.uTime.value = t; car.update(t, dt); } };
};
