/* ============================================================
   KONOHA APP (KB0) — shared renderer, title card, the Model Lab (turntable, views, blueprint sheet, line-up).
   The Village mode lives in village.js and plugs in through APP.modes.vil.
============================================================ */
const $ = id => document.getElementById(id);
const APP = { modes: {}, tod: "day", mode: null, t: 0 };
const canvas = $("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
APP.renderer = renderer;
const ov = $("ov"), ovx = ov.getContext("2d");
function resize(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); ov.width = w*Math.min(devicePixelRatio || 1, 2); ov.height = h*Math.min(devicePixelRatio || 1, 2); for (const m of Object.values(APP.modes)) m.resize && m.resize(w, h); }
addEventListener("resize", resize);
function toast(msg){ const t = $("toast"); t.textContent = msg; t.classList.remove("on"); void t.offsetWidth; t.classList.add("on"); }
APP.toast = toast;

/* ---------- sky dome shared by both modes ---------- */
function makeSky(){
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*.9999; }",
    fragmentShader: `uniform vec3 top, mid, bot, sunCol; uniform vec3 sunDir; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0. ? mix(mid, top, smoothstep(0., .55, h)) : mix(mid, bot, smoothstep(0., -.25, h));
        float s = max(dot(normalize(vP), normalize(sunDir)), 0.); c += sunCol*(pow(s, 220.)*1.4 + pow(s, 8.)*.18);
        // painted cloud bands
        float b = sin(vP.x*7. + vP.z*3.)*.5 + sin(vP.x*13. - vP.z*9. + 1.7)*.3; float cl = smoothstep(.55, .75, b*.5 + .5)*smoothstep(.05, .2, h)*(1. - smoothstep(.35, .6, h));
        c = mix(c, mix(vec3(1.), sunCol, .35), cl*.35);
        gl_FragColor = vec4(c, 1.); }` });
  m.toneMapped = false;
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); s.scale.setScalar(5000); s.frustumCulled = false; s.renderOrder = -10; return s;
}
APP.makeSky = makeSky;
const TOD = {
  day: { top: "#5FA0E6", mid: "#BFDDF5", bot: "#E8E0CC", sun: "#FFF6E6", si: .68, hemiS: "#E6EEFF", hemiG: "#B9A68C", hi: .55, dir: [.45, .8, .55], fog: "#C8DDF0", lamp: 0 },
  golden: { top: "#5C6FB0", mid: "#F49A5A", bot: "#F3C998", sun: "#FFB070", si: .74, hemiS: "#F7C9A8", hemiG: "#8E6A58", hi: .5, dir: [-.6, .28, .45], fog: "#E8A878", lamp: .6 },
  night: { top: "#070A1C", mid: "#1F2A55", bot: "#2A2C40", sun: "#9DB2FF", si: .26, hemiS: "#4C5C99", hemiG: "#2A2430", hi: .42, dir: [.3, .7, -.4], fog: "#1B2244", lamp: 1 },
};
APP.TOD = TOD;
function applyTod(scene, L, name, k = 1){ // ease light rig toward a preset
  const p = TOD[name], lc = (c, h) => c.lerp(TK.lin(h), k);
  lc(L.sun.color, p.sun); L.sun.intensity += (p.si - L.sun.intensity)*k;
  lc(L.hemi.color, p.hemiS); lc(L.hemi.groundColor, p.hemiG); L.hemi.intensity += (p.hi - L.hemi.intensity)*k;
  const u = L.sky.material.uniforms; u.top.value.lerp(new THREE.Color(p.top), k); u.mid.value.lerp(new THREE.Color(p.mid), k); u.bot.value.lerp(new THREE.Color(p.bot), k); u.sunCol.value.lerp(new THREE.Color(p.sun), k);
  const d = new THREE.Vector3(...p.dir).normalize(); L.dir.lerp(d, k).normalize(); u.sunDir.value.copy(L.dir);
  if (scene.fog) scene.fog.color.lerp(TK.lin(p.fog), k);
  L.lamp = (L.lamp ?? 0) + (p.lamp - (L.lamp ?? 0))*k;
}
APP.applyTod = applyTod;
function lightRig(scene){
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, .5); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, .6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  const sky = makeSky(); scene.add(sky);
  const L = { hemi, sun, sky, dir: new THREE.Vector3(.4, .8, .5).normalize() };
  applyTod(scene, L, APP.tod, 1); return L;
}
APP.lightRig = lightRig;

/* ---------- MODEL LAB ---------- */
const LAB = APP.modes.lab = (() => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 20000);
  const L = lightRig(scene); scene.fog = new THREE.Fog(0xffffff, 30, 200);
  const GROUPS = ["Team 7", "Konoha 11", "Teachers", "Hokage", "Ichiraku", "Clans", "Visitors", "Villagers", "Tailed Beasts", "Summons & Animals", "Landmarks", "Homes", "Shops", "Clan & Shrines", "Street props"];
  const groupOf = m => m.group || (m.kind === "character" ? "Villagers" : m.kind === "beast" ? "Tailed Beasts" : m.kind === "animal" ? "Summons & Animals" : m.kind === "prop" ? "Street props" : "Landmarks");
  // stage: a round training-ground deck on packed earth
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshToonMaterial({ color: TK.lin("#CDBB98"), gradientMap: TK.grad })); ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; ground.material.toneMapped = false; scene.add(ground);
  const deck = (() => { const parts = [], R = 1;
    const plank = (v) => { const a = Math.atan2(v.x, v.z), k = Math.floor((a + Math.PI)/(Math.PI*2)*36); return k % 3 === 0 ? "#B98A5A" : k % 3 === 1 ? "#C49463" : "#AD7E50"; };
    parts.push([TK.loft([{ c: [0, 0, 0], rx: R*1.02, rz: R*1.02 }, { c: [0, .045, 0], rx: R, rz: R }], 64, { top: 0 }), plank]);
    parts.push([TK.loft([{ c: [0, 0, 0], rx: R*1.06, rz: R*1.06 }, { c: [0, .02, 0], rx: R*1.06, rz: R*1.06 }, { c: [0, .02, 0], rx: R*1.025, rz: R*1.025 }], 64, {}), "#6E5236"]);
    const m = TK.mesh(parts); m.castShadow = false; return m; })();
  scene.add(deck);
  const st = { list: [], idx: 0, inst: null, inst2: [], act: "idle", view: "34", spin: true, yaw: .6, pitch: .1, dist: 6, tYaw: .6, tPitch: .1, tDist: 6, target: new THREE.Vector3(0, 1, 0), tTarget: new THREE.Vector3(0, 1, 0), size: new THREE.Vector3(1, 1, 1), t: 0, drag: null, lastInput: -9, built: false };
  const bp = { cams: ["front", "side", "back", "top"].map(() => new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000)) };
  function tris(inst){ if (inst.tris) return inst.tris; let n = 0; inst.group.traverse(o => { if (o.isMesh && o.geometry && !(o.material && o.material.isShaderMaterial)){ const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count)/3*(o.isInstancedMesh ? o.count : 1); } }); return Math.round(n); }
  function dispose(inst){ if (!inst) return; scene.remove(inst.group); inst.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material !== TK.body) { o.material.map.dispose && o.material.map.dispose(); } }); }
  function visBox(g){ const b = new THREE.Box3(), t = new THREE.Box3(); g.updateMatrixWorld(true); g.traverseVisible(o => { if ((o.isMesh || o.isSkinnedMesh) && !o.isSprite && o.geometry && !(o.material && o.material.isShaderMaterial)){ if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(t); } }); return b.isEmpty() ? new THREE.Box3().setFromObject(g) : b; }
  function build(m){ const inst = m.build(1); inst.meta = m; inst.isRig = !!inst.skel; inst.group.updateMatrixWorld(true); inst.bb = visBox(inst.group); inst.ntris = tris(inst); inst.phase = Math.random()*10; return inst; }
  function measure(inst){ const s = inst.bb.getSize(new THREE.Vector3()); return s; }
  function fitStage(size, ctr){ const R = Math.max(size.x, size.z)*.62 + .35; deck.scale.set(R, 1, R); deck.visible = R < 30; ground.scale.setScalar(Math.max(60, R*12)); sun.shadowFit(R*1.6 + size.y*.5, ctr); }
  const sun = L.sun; sun.shadowFit = (r, c) => { const cam = sun.shadow.camera; Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: .5, far: r*8 + 100 }); cam.updateProjectionMatrix(); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(L.dir, r*3 + 20); };
  function select(i, keepAct){
    if (!st.list.length) return;
    st.idx = (i + st.list.length) % st.list.length; const m = st.list[st.idx];
    clearLineup(); dispose(st.inst);
    const inst = build(m); st.inst = inst; scene.add(inst.group);
    const s = measure(inst); st.size.copy(s); const c = inst.bb.getCenter(new THREE.Vector3());
    fitStage(s, c);
    st.tTarget.set(c.x, inst.isRig ? s.y*.55 : c.y, c.z);
    const big = Math.max(s.x, s.y*1.25, s.z); st.tDist = big*(inst.isRig ? 2.3 : 1.75) + .5; if (st.view === "top") st.tDist = big*1.7;
    if (!st.built){ st.dist = st.tDist; st.target.copy(st.tTarget); st.built = true; }
    st.act = keepAct && (m.actions || inst.actions || ["idle"]).includes(st.act) ? st.act : "idle"; st.t = 0;
    renderCard(m, inst); highlight();
    try { localStorage.setItem("konoha.lab.id", m.id); } catch (e) {}
  }
  function renderCard(m, inst){
    $("c-file").textContent = "File " + String(MODELS.indexOf(m) + 1).padStart(3, "0");
    $("c-group").textContent = groupOf(m); $("c-name").textContent = m.name || m.id; $("c-role").textContent = m.role || "";
    const s = measure(inst);
    $("c-size").textContent = inst.isRig ? `${(m.h || inst.H).toFixed(2)} m tall` : (m.size || `${s.x.toFixed(1)} × ${s.z.toFixed(1)} × ${s.y.toFixed(1)} m`);
    $("c-tris").textContent = inst.ntris.toLocaleString("en") + " triangles";
    $("c-pal").innerHTML = (m.palette || []).map(h => `<i style="background:${h}" title="${h}"></i>`).join("");
    const acts = m.actions || inst.actions || ["idle"];
    $("acts").innerHTML = acts.map(a => `<button data-a="${a}" aria-pressed="${a === st.act}">${a.replace(/-/g, " ")}</button>`).join("");
    $("c-jutsu-s").hidden = !(m.jutsu && m.jutsu.length); $("c-jutsu").textContent = (m.jutsu || []).join(" · ");
    $("c-does").textContent = m.does || "";
  }
  function setAct(a){ st.act = a; st.t = 0; for (const b of $("acts").children) b.setAttribute("aria-pressed", b.dataset.a === a); }
  $("acts").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setAct(b.dataset.a); });
  // library list
  function renderList(){
    const q = $("q").value.trim().toLowerCase();
    st.list = MODELS.filter(m => !q || (m.name + " " + m.id + " " + (m.group || "") + " " + (m.role || "") + " " + (m.jutsu || []).join(" ")).toLowerCase().includes(q));
    const by = new Map(); for (const m of st.list){ const g = groupOf(m); if (!by.has(g)) by.set(g, []); by.get(g).push(m); }
    const order = [...by.keys()].sort((a, b) => (GROUPS.indexOf(a) + 1 || 99) - (GROUPS.indexOf(b) + 1 || 99));
    st.list = order.flatMap(g => by.get(g));
    $("list").innerHTML = order.map(g => `<h3>${g}<span>${by.get(g).length}</span></h3>` + by.get(g).map(m => `<button data-id="${m.id}"><i class="sw" style="background:${(m.palette || ["#999"])[0]}"></i><span class="nm">${m.name || m.id}<small>${m.role || ""}</small></span></button>`).join("")).join("");
    $("count").textContent = MODELS.length + " models";
    highlight();
  }
  function highlight(){ const cur = st.inst && st.inst.meta.id; for (const b of $("list").querySelectorAll("button")) { const on = b.dataset.id === cur; b.setAttribute("aria-current", on); if (on) b.scrollIntoView({ block: "nearest" }); } }
  $("list").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const i = st.list.findIndex(m => m.id === b.dataset.id); if (i >= 0){ if (st.view === "lineup") setView("34"); select(i); } });
  $("q").addEventListener("input", () => { renderList(); });
  // views
  const VIEWS = { "34": [.6, .1], front: [0, .04], side: [Math.PI/2, .04], back: [Math.PI, .06], top: [0, 1.48] };
  function setView(v){
    if (v === "spin"){ st.spin = !st.spin; $("views").querySelector('[data-v="spin"]').setAttribute("aria-pressed", st.spin); return; }
    const prev = st.view; st.view = v;
    for (const b of $("views").querySelectorAll("button")) if (b.dataset.v !== "spin") b.setAttribute("aria-pressed", b.dataset.v === v);
    if (VIEWS[v]){ st.tYaw = VIEWS[v][0]; st.tPitch = VIEWS[v][1]; if (v !== "34") { st.spin = false; $("views").querySelector('[data-v="spin"]').setAttribute("aria-pressed", false); } }
    if (v === "lineup") buildLineup(); else if (prev === "lineup") { clearLineup(); select(st.idx, true); }
    if (v !== "lineup" && st.inst){ const s = st.size, big = Math.max(s.x, s.y*1.25, s.z); st.tDist = big*(st.inst.isRig ? 2.3 : 1.75) + .5; }
  }
  $("views").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setView(b.dataset.v); });
  function clearLineup(){ for (const it of st.inst2) dispose(it); st.inst2 = []; if (st.inst) st.inst.group.visible = true; }
  function buildLineup(){
    clearLineup(); const m0 = st.list[st.idx], g = groupOf(m0), ms = st.list.filter(m => groupOf(m) === g);
    if (st.inst) st.inst.group.visible = false;
    let x = 0; const out = [];
    for (const m of ms){ const it = build(m); const s = measure(it); it.group.position.x = x - it.bb.min.x; x += s.x + Math.max(.25, s.x*.18); out.push(it); scene.add(it.group); it.act = (m.actions || ["idle"])[0]; }
    for (const it of out){ it.group.position.x -= x/2; it.group.updateMatrixWorld(true); it.bb = visBox(it.group); }
    st.inst2 = out; const all = new THREE.Box3(); out.forEach(it => all.union(it.bb)); const s = all.getSize(new THREE.Vector3()), c = all.getCenter(new THREE.Vector3());
    fitStage(new THREE.Vector3(s.x*.6, s.y, s.z), c); deck.visible = false;
    st.tTarget.set(c.x, s.y*.5, c.z); st.tDist = Math.max(s.x*.95, s.y*2.4) + 1; st.tYaw = 0; st.tPitch = .08; st.spin = false; $("views").querySelector('[data-v="spin"]').setAttribute("aria-pressed", false);
    toast(`${ms.length} in ${g}`);
  }
  // input: drag orbit, wheel zoom, pinch, arrows
  const ptrs = new Map();
  canvas.addEventListener("pointerdown", e => { if (APP.mode !== "lab") return; canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); st.lastInput = APP.t; });
  canvas.addEventListener("pointermove", e => { if (APP.mode !== "lab" || !ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (ptrs.size === 1){ st.tYaw -= dx*.008; st.tPitch = Math.max(-.2, Math.min(1.5, st.tPitch + dy*.006)); st.spin = false; $("views").querySelector('[data-v="spin"]').setAttribute("aria-pressed", false); }
    else { const o = [...ptrs.values()].find(v => v !== p), d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); st.tDist *= d0/Math.max(1, d1); }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]); st.lastInput = APP.t; });
  const up = e => ptrs.delete(e.pointerId); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", e => { if (APP.mode !== "lab") return; e.preventDefault(); st.tDist *= Math.exp(e.deltaY*.0012); }, { passive: false });
  addEventListener("keydown", e => { if (APP.mode !== "lab" || e.target === $("q")) return; if (e.key === "ArrowRight" || e.key === "ArrowDown"){ select(st.idx + 1); e.preventDefault(); } if (e.key === "ArrowLeft" || e.key === "ArrowUp"){ select(st.idx - 1); e.preventDefault(); } });
  // blueprint overlay
  function drawBlueprint(w, h, rects, s){
    const dpr = ov.width/w; ovx.setTransform(dpr, 0, 0, dpr, 0, 0); ovx.clearRect(0, 0, w, h);
    for (const r of rects){
      ovx.save(); ovx.beginPath(); ovx.rect(r.x, r.y, r.w, r.h); ovx.clip();
      const step = r.ppm*(s.y > 20 ? 5 : s.y > 6 ? 1 : .25); // grid at a real scale: 25 cm, 1 m or 5 m
      ovx.strokeStyle = "rgba(170,205,240,.16)"; ovx.lineWidth = 1;
      for (let x = r.cx % step; x < r.w; x += step){ ovx.beginPath(); ovx.moveTo(r.x + x, r.y); ovx.lineTo(r.x + x, r.y + r.h); ovx.stroke(); }
      for (let y = r.gy % step; y < r.h; y += step){ ovx.beginPath(); ovx.moveTo(r.x, r.y + y); ovx.lineTo(r.x + r.w, r.y + y); ovx.stroke(); }
      ovx.strokeStyle = "rgba(214,232,250,.7)"; ovx.strokeRect(r.x + 8.5, r.y + 8.5, r.w - 17, r.h - 17);
      ovx.fillStyle = "rgba(214,232,250,.92)"; ovx.font = "500 11px Jost, sans-serif"; ovx.fillText(r.label.toUpperCase(), r.x + 18, r.y + 26);
      if (r.dim){ // dimension line with metre ticks on the left of the model
        const x0 = r.x + r.cx - r.ppm*r.dim.half - 22, yb = r.y + r.gy, yt = yb - r.ppm*r.dim.h;
        ovx.strokeStyle = "rgba(214,232,250,.85)"; ovx.beginPath(); ovx.moveTo(x0, yb); ovx.lineTo(x0, yt); ovx.stroke();
        for (const yy of [yb, yt]){ ovx.beginPath(); ovx.moveTo(x0 - 5, yy); ovx.lineTo(x0 + 5, yy); ovx.stroke(); }
        ovx.save(); ovx.translate(x0 - 8, (yb + yt)/2); ovx.rotate(-Math.PI/2); ovx.textAlign = "center"; ovx.fillText(r.dim.h.toFixed(2) + " m", 0, 0); ovx.restore();
      }
      ovx.restore();
    }
    const m = st.inst.meta; ovx.fillStyle = "rgba(214,232,250,.95)"; ovx.font = "400 20px Marcellus, serif"; ovx.textAlign = "left";
    const bx = rects[0].x + 18, by = rects[2].y + rects[2].h - 22;
    ovx.fillText((m.name || m.id) + "  ·  sheet " + String(MODELS.indexOf(m) + 1).padStart(3, "0"), bx, by);
  }
  function renderBlueprint(w, h){
    const inst = st.inst, s = st.size, ctr = inst.bb.getCenter(new THREE.Vector3());
    const left = innerWidth > 860 ? 304 : 16, right = innerWidth > 860 ? 332 : 16, top = 70, bottom = 70;
    const W = w - left - right, Hh = h - top - bottom, cw = W/2, ch = Hh/2;
    const views = [["front", 0], ["side", Math.PI/2], ["back", Math.PI], ["top", 0]];
    const rects = [];
    renderer.setClearColor(new THREE.Color("#173A63")); renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.clear(); renderer.setScissorTest(true);
    scene.background = new THREE.Color("#173A63"); L.sky.visible = false; const fogWas = scene.fog; scene.fog = null; ground.visible = false; deck.visible = false; renderer.shadowMap.enabled = false;
    const span = Math.max(s.x, s.y, s.z)*1.18;
    views.forEach(([name, yaw], i) => {
      const x = left + (i % 2)*cw, y = top + Math.floor(i/2)*ch, c = bp.cams[i], asp = cw/ch;
      const vh = span/2, vw = vh*asp; Object.assign(c, { left: -vw, right: vw, top: vh, bottom: -vh }); c.updateProjectionMatrix();
      if (name === "top"){ c.position.set(ctr.x, ctr.y + 500, ctr.z); c.up.set(0, 0, -1); c.lookAt(ctr); }
      else { c.up.set(0, 1, 0); c.position.set(ctr.x + Math.sin(yaw)*500, ctr.y, ctr.z + Math.cos(yaw)*500); c.lookAt(ctr.x, ctr.y, ctr.z); }
      const vy = h - (y + ch); renderer.setViewport(x, vy, cw, ch); renderer.setScissor(x, vy, cw, ch); renderer.render(scene, c);
      const ppm = ch/(vh*2);
      rects.push({ x, y, w: cw, h: ch, label: name, ppm, cx: cw/2 + (name === "side" ? 0 : 0), gy: name === "top" ? ch/2 : ch/2 + (ctr.y - inst.bb.min.y)*ppm, dim: name === "top" ? null : { h: s.y, half: (name === "side" ? s.z : s.x)/2 } });
    });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.shadowMap.enabled = true;
    drawBlueprint(w, h, rects, s);
    scene.background = null; L.sky.visible = true; ground.visible = true; scene.fog = fogWas;
  }
  const api = {
    scene, cam,
    enter(){ $("lab").hidden = false; if (!st.list.length) renderList(); if (!st.inst){ let id = null; try { id = localStorage.getItem("konoha.lab.id"); } catch (e) {} const i = Math.max(0, st.list.findIndex(m => m.id === (id || "naruto"))); select(i); } },
    leave(){ $("lab").hidden = true; ovx.clearRect(0, 0, ov.width, ov.height); },
    resize(w, h){ cam.aspect = w/h; cam.updateProjectionMatrix(); },
    setTod(name){ st.todTarget = name; },
    select: id => { const i = st.list.findIndex(m => m.id === id); if (i >= 0) select(i); },
    setView, setAct, st,
    frame(dt){
      st.t += dt; APP.applyTod(scene, L, APP.tod, 1 - Math.exp(-dt*2.5));
      if (st.spin && APP.t - st.lastInput > 1.5) st.tYaw += dt*.35;
      const k = 1 - Math.exp(-dt*6);
      st.yaw += (st.tYaw - st.yaw)*k; st.pitch += (st.tPitch - st.pitch)*k; st.dist += (st.tDist - st.dist)*k; st.target.lerp(st.tTarget, k);
      const cp = Math.cos(st.pitch); cam.position.set(st.target.x + Math.sin(st.yaw)*cp*st.dist, st.target.y + Math.sin(st.pitch)*st.dist, st.target.z + Math.cos(st.yaw)*cp*st.dist);
      cam.lookAt(st.target); scene.fog.near = st.dist*2.2; scene.fog.far = st.dist*9 + 40; cam.near = Math.max(.03, st.dist*.01); cam.far = st.dist*60 + 2000; cam.updateProjectionMatrix();
      const drive = (it, act) => { if (it.isRig) driveRig(it, act, st.t + it.phase*0, dt); else if (it.update) it.update(st.t, dt, act); };
      if (st.view === "lineup") for (const it of st.inst2) drive(it, it.act || "idle");
      else if (st.inst) drive(st.inst, st.act);
      for (const e of emissiveDrivers) e(L.lamp || 0);
      const w = innerWidth, h = innerHeight;
      if (st.view === "blueprint" && st.inst) renderBlueprint(w, h);
      else { ovx.clearRect(0, 0, ov.width, ov.height); renderer.render(scene, cam); }
    }
  };
  return api;
})();
const emissiveDrivers = []; // fns(lampLevel) registered by models with night glow
TK.onLamp = fn => emissiveDrivers.push(fn);

/* ---------- mode switch + loop ---------- */
function setMode(m){
  if (APP.mode === m) return;
  if (APP.mode) APP.modes[APP.mode].leave();
  APP.mode = m; $("m-lab").setAttribute("aria-pressed", m === "lab"); $("m-vil").setAttribute("aria-pressed", m === "vil");
  APP.modes[m].enter(); resize();
  try { localStorage.setItem("konoha.mode", m); } catch (e) {}
}
APP.setMode = setMode;
$("m-lab").onclick = () => setMode("lab"); $("m-vil").onclick = () => setMode("vil");
for (const b of $("tod").querySelectorAll("button")) b.onclick = () => { APP.tod = b.dataset.tod; for (const o of $("tod").querySelectorAll("button")) o.setAttribute("aria-pressed", o === b); for (const m of Object.values(APP.modes)) m.setTod && m.setTod(APP.tod); };
let last = performance.now();
function loop(now){
  const dt = Math.min(.05, (now - last)/1000); last = now; APP.t += dt;
  if (APP.mode) APP.modes[APP.mode].frame(dt);
  requestAnimationFrame(loop);
}
function boot(){
  resize();
  $("load").textContent = `${MODELS.filter(m => m.kind === "character").length} shinobi and villagers · ${MODELS.filter(m => m.kind === "beast" || m.kind === "animal").length} beasts and animals · ${MODELS.filter(m => m.kind === "building" || m.kind === "prop").length} buildings and props`;
  const start = m => { $("title").classList.add("off"); setMode(m); canvas.focus(); };
  $("go-lab").onclick = () => start("lab"); $("go-vil").onclick = () => start("vil");
  // the title card sits over the lab, slowly turning Naruto
  APP.mode = null; LAB.enter(); $("lab").hidden = true; APP.mode = "lab"; APP.titleUp = true;
  const tl = $("title"); const obs = () => { if (tl.classList.contains("off")) { $("lab").hidden = APP.mode !== "lab"; } };
  new MutationObserver(obs).observe(tl, { attributes: true });
  requestAnimationFrame(loop);
  window.__ready = true;
}
