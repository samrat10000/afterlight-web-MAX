/* ============================================================
   AFTERLIGHT APP (AL0) — forked from the Konoha Model Lab (renderer, sky, turntable, blueprint, line-up)
   and extended: turnaround sheets, finishes (colour / 3D print with a live build / clay / wire), exploded view,
   states, expression strip, light presets with rain, scale figure and ruler, bloom, the screens gallery.
============================================================ */
const $ = id => document.getElementById(id);
const APP = { t: 0, mode: null, glow: true, light: "studio" };
const canvas = $("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95; renderer.physicallyCorrectLights = false;
TK.envCache = {};
const ov = $("ov"), ovx = ov.getContext("2d");
const narrow = () => innerWidth <= 860;
function toast(msg){ const t = $("toast"); t.textContent = msg; t.classList.remove("on"); void t.offsetWidth; t.classList.add("on"); }
APP.toast = toast;
const store = { get(k){ try { return localStorage.getItem("afterlight.lab." + k); } catch (e) { return null; } }, set(k, v){ try { localStorage.setItem("afterlight.lab." + k, v); } catch (e) {} } };
function copyText(text){
  const done = () => toast("Copied");
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  function fallback(){ const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Copy didn't work here"); } ta.remove(); }
}
APP.copy = copyText;

/* ---------- sky + light presets ---------- */
function makeSky(){
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glowDir: { value: new THREE.Vector3(0, 1, 0) }, glowCol: { value: new THREE.Color() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*.9999; }",
    fragmentShader: `uniform vec3 top, mid, bot, glowCol; uniform vec3 glowDir; varying vec3 vP;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
      void main(){ float h = vP.y; vec3 c = h > 0. ? mix(mid, top, smoothstep(0., .6, h)) : mix(mid, bot, smoothstep(0., -.3, h));
        float s = max(dot(normalize(vP), normalize(glowDir)), 0.); c += glowCol*(pow(s, 6.)*.22);
        vec2 q = vec2(atan(vP.z, vP.x)*60., h*60.); float st = step(.997, h21(floor(q)))*smoothstep(.08, .4, h); c += vec3(st*.55);
        gl_FragColor = linearToOutputTexel(vec4(c, 1.)); }` });
  m.toneMapped = false;
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); s.scale.setScalar(5000); s.frustumCulled = false; s.renderOrder = -10; return s;
}
const LIGHTS = {
  studio: { top: "#14121a", mid: "#2a2531", bot: "#0f0d13", key: "#fff1e0", ki: .95, kd: [.55, .85, .6], rim: "#9fb0ff", ri: .55, rd: [-.6, .5, -.7], hs: "#cfc8dc", hg: "#3a3036", hi: .6, fog: "#17151d", glow: "#f3b665", rain: 0 },
  rain: { top: "#04060d", mid: "#18223a", bot: "#0b0f19", key: "#9db2ff", ki: .5, kd: [.3, .8, .5], rim: "#f3b665", ri: .6, rd: [-.7, .35, -.4], hs: "#4c5c99", hg: "#231e2a", hi: .5, fog: "#121a2c", glow: "#9db2ff", rain: 1 },
  rift: { top: "#0a0514", mid: "#3a1560", bot: "#10091a", key: "#d9b8ff", ki: .55, kd: [.4, .75, .5], rim: "#b05aff", ri: 1.1, rd: [-.5, .4, -.75], hs: "#6a4c99", hg: "#170e20", hi: .5, fog: "#1f0e33", glow: "#b05aff", rain: -1 },
  garage: { top: "#17110b", mid: "#3a2915", bot: "#120d08", key: "#ffb04a", ki: 1.0, kd: [.1, 1, .25], rim: "#7d7a74", ri: .3, rd: [-.6, .3, -.7], hs: "#ffd29a", hg: "#2a2018", hi: .42, fog: "#211810", glow: "#ffb04a", rain: 0 },
  dusk: { top: "#26306a", mid: "#f08f58", bot: "#3a2a30", key: "#ffb070", ki: .95, kd: [-.6, .3, .45], rim: "#6f86d6", ri: .5, rd: [.6, .4, -.6], hs: "#f7c9a8", hg: "#6e5048", hi: .55, fog: "#c07a62", glow: "#ffb070", rain: 0 },
};
function lightRig(scene){
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .5), key = new THREE.DirectionalLight(0xffffff, .8), rim = new THREE.DirectionalLight(0xffffff, .5);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0003; key.shadow.normalBias = .015; key.shadow.radius = 3;
  scene.add(hemi, key, key.target, rim, rim.target); const sky = makeSky(); scene.add(sky);
  const L = { hemi, key, rim, sky, kd: new THREE.Vector3(.5, .8, .6).normalize(), rd: new THREE.Vector3(-.6, .5, -.7).normalize() };
  applyLight(scene, L, APP.light, 1); return L;
}
function applyLight(scene, L, name, k){ const p = LIGHTS[name], lc = (c, h) => c.lerp(TK.lin(h), k);
  lc(L.key.color, p.key); L.key.intensity += (p.ki - L.key.intensity)*k; lc(L.rim.color, p.rim); L.rim.intensity += (p.ri - L.rim.intensity)*k;
  lc(L.hemi.color, p.hs); lc(L.hemi.groundColor, p.hg); L.hemi.intensity += (p.hi*.4 - L.hemi.intensity)*k;
  if (L.envName !== name){ L.envName = name; try { scene.environment = TK.envFor(renderer, p, TK.envCache); } catch (e) { scene.environment = null; } }
  TK.LOOK.wet.value += ((p.rain > 0 ? 1 : 0) - TK.LOOK.wet.value)*k;
  const u = L.sky.material.uniforms; u.top.value.lerp(TK.lin(p.top), k); u.mid.value.lerp(TK.lin(p.mid), k); u.bot.value.lerp(TK.lin(p.bot), k); u.glowCol.value.lerp(TK.lin(p.glow), k);
  L.kd.lerp(new THREE.Vector3(...p.kd).normalize(), k).normalize(); L.rd.lerp(new THREE.Vector3(...p.rd).normalize(), k).normalize(); u.glowDir.value.copy(L.rd).multiplyScalar(-1).setY(.25);
  if (scene.fog) scene.fog.color.lerp(TK.lin(p.fog), k); }

/* ---------- the lab ---------- */
const LAB = (() => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 20000);
  scene.fog = new THREE.Fog(0x17151d, 30, 200); const L = lightRig(scene);
  const GROUPS = ["Cast", "Crowd kit", "Creatures", "Vehicles", "Town cars", "Sets", "Town places", "Town buildings", "Street", "Props", "Effects"];
  // stage: a dark disc with an amber ring, and a 3D printer bed for the print finish
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: TK.lin("#141219"), roughness: .95 })); ground.rotation.x = -PI/2; ground.position.y = -.002; ground.receiveShadow = true; scene.add(ground);
  const deck = new THREE.Group(); scene.add(deck);
  deck.add(TK.model([[TK.loft([{ c: [0, -.04, 0], rx: 1.02, rz: 1.02 }, { c: [0, 0, 0], rx: 1, rz: 1 }], 72, { top: 0 }), (p) => (Math.floor((Math.atan2(p.x, p.z) + PI)/(PI*2)*48) % 2 ? "#1d1a23" : "#211d28"), "s"]]));
  deck.children[0].traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  const ringM = TK.glowMat("#f3b665", 1.4).clone(); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.005, .004, 6, 120), ringM); ring.rotation.x = PI/2; ring.position.y = .002; deck.add(ring);
  for (let i = 0; i < 24; i++){ const a = i/24*PI*2, t = new THREE.Mesh(new THREE.BoxGeometry(.004, .002, i % 6 ? .02 : .05), ringM); t.position.set(sn(a)*.975, .002, cs(a)*.975); t.rotation.y = a; deck.add(t); }
  const bedTex = TK.canvas(512, 512, (x, w, h) => { x.fillStyle = "#26252b"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(255,255,255,.08)"; x.lineWidth = 1; for (let i = 0; i <= 32; i++){ x.beginPath(); x.moveTo(i*16, 0); x.lineTo(i*16, h); x.stroke(); x.beginPath(); x.moveTo(0, i*16); x.lineTo(w, i*16); x.stroke(); }
    x.strokeStyle = "rgba(243,182,101,.35)"; x.lineWidth = 2; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = "rgba(243,182,101,.5)"; x.font = `600 18px ${TK.MONO}`; x.fillText("AFTERLIGHT RESIN BED", 20, h - 20); });
  const bed = new THREE.Group(); scene.add(bed); bed.visible = false;
  bed.add(new THREE.Mesh(new THREE.BoxGeometry(2, .04, 2), [new THREE.MeshStandardMaterial({ color: TK.lin("#5a5a62"), metalness: .7, roughness: .35 }), new THREE.MeshStandardMaterial({ color: TK.lin("#5a5a62"), metalness: .7, roughness: .35 }), new THREE.MeshStandardMaterial({ map: bedTex, roughness: .6 }), new THREE.MeshStandardMaterial({ color: TK.lin("#3a3a40") }), new THREE.MeshStandardMaterial({ color: TK.lin("#5a5a62"), metalness: .7 }), new THREE.MeshStandardMaterial({ color: TK.lin("#5a5a62"), metalness: .7 })]));
  bed.children[0].position.y = -.021; bed.children[0].receiveShadow = true;
  const cutM = new THREE.LineBasicMaterial({ color: TK.lin("#ffcf8a"), transparent: true, opacity: .95 }); cutM.toneMapped = false;
  const cutLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]].map(p => new THREE.Vector3(...p))), cutM); scene.add(cutLine); cutLine.visible = false;
  const nozzle = TK.halo(scene, [0, 0, 0], "#ffb35a", .6, .9); nozzle.visible = false;
  // weather around the stage
  const wx = new THREE.Group(); scene.add(wx); const rainDown = SET.rainKit(wx, [10, 7, 10], false, 260), rainUp = SET.rainKit(wx, [10, 7, 10], true, 200, "#d9c4ff");
  // scale aids: Kagari in clay and a ruler pole
  let scaleFig = null; const ruler = new THREE.Group(); scene.add(ruler); ruler.visible = false;
  const st = { list: [], idx: 0, inst: null, inst2: [], act: "idle", view: "34", spin: true, yaw: .6, pitch: .12, dist: 6, tYaw: .6, tPitch: .12, tDist: 6, target: new THREE.Vector3(0, 1, 0), tTarget: new THREE.Vector3(0, 1, 0), size: new THREE.Vector3(1, 1, 1),
    t: 0, built: false, finish: "colour", resin: "#a9a8ad", print: null, explode: 0, scale: false, expr: null, state: null, toggles: new Set(), lastInput: -9 };
  const groupOf = m => m.group || "Props";
  const isHelper = o => o.isSprite || o.userData.halo || (o.material && (o.material.isShaderMaterial || (o.material.userData && o.material.userData.fxOnly) || o.material.blending === THREE.AdditiveBlending));
  function visBox(g){ const b = new THREE.Box3(), t = new THREE.Box3(); g.updateMatrixWorld(true);
    g.traverseVisible(o => { if ((o.isMesh || o.isSkinnedMesh) && o.geometry && !isHelper(o)){ if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); b.union(t); } });
    return b.isEmpty() ? new THREE.Box3(new THREE.Vector3(-.5, 0, -.5), new THREE.Vector3(.5, 1, .5)) : b; }
  function tris(g){ let n = 0; g.traverse(o => { if (o.isMesh && o.geometry && !isHelper(o)){ const q = o.geometry; n += (q.index ? q.index.count : q.attributes.position.count)/3; } }); return Math.round(n); }
  function build(m){
    const r = m.build(); const inst = r.isRig ? { rig: r, group: r.group, isRig: true } : Object.assign({}, r, { isRig: false });
    inst.meta = m; inst.holder = new THREE.Group(); inst.holder.add(inst.group);
    inst.group.traverse(o => { if (o.isMesh && !isHelper(o)){ o.castShadow = true; o.receiveShadow = true; } });
    if (inst.update) inst.update(0, .016);
    const b = visBox(inst.holder), c = b.getCenter(new THREE.Vector3());
    if (!inst.isRig) inst.group.position.add(new THREE.Vector3(-c.x, -b.min.y, -c.z)); else inst.group.position.x -= c.x;
    inst.bb = visBox(inst.holder); inst.ntris = tris(inst.group);
    if (TK.bake){ try { TK.bake(inst.group); } catch (e) { console.warn("bake", m.id, e); } }
    { const sz = inst.bb.getSize(new THREE.Vector3()), ext = Math.max(sz.x, sz.z); if (ext < 7){ // soft contact shadow where it meets the floor
      const cm = new THREE.MeshBasicMaterial({ map: TK.contactTex(), color: 0x000000, transparent: true, opacity: .55, depthWrite: false }); cm.toneMapped = false; cm.userData.fxOnly = true;
      const cp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cm); cp.rotation.x = -PI/2; cp.position.set(0, .004, 0); cp.scale.set(sz.x*1.25 + .25, sz.z*1.25 + .25, 1); cp.renderOrder = 1; cp.userData.contact = true; inst.holder.add(cp); } }
    inst.parts = []; inst.group.traverse(o => { if (o.userData.ex && o !== inst.group){ const e = o.userData.ex; inst.parts.push({ o, p0: o.position.clone(), ex: e.isVector3 ? e.clone() : new THREE.Vector3(...e) }); } });
    if (st.finish !== "colour") TK.applyFinish(inst.group, st.finish);
    return inst; }
  function dispose(inst){ if (!inst) return; scene.remove(inst.holder); inst.holder.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const sun = L.key; sun.shadowFit = (r, c) => { const sc = sun.shadow.camera; Object.assign(sc, { left: -r, right: r, top: r, bottom: -r, near: .5, far: r*8 + 100 }); sc.updateProjectionMatrix(); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(L.kd, r*3 + 20); L.rim.target.position.copy(c); L.rim.position.copy(c).addScaledVector(L.rd, r*3 + 20); };
  function fitStage(size, ctr){ const R = Math.max(size.x, size.z)*.62 + .35; deck.scale.set(R, Math.max(1, R*.6), R); deck.visible = R < 40 && st.finish !== "print"; ground.scale.setScalar(Math.max(60, R*14));
    bed.scale.set(Math.max(size.x*.62 + .15, .3), 1, Math.max(size.z*.62 + .15, .3)); const ws = Math.max(1, Math.max(size.x, size.y, size.z)/7); wx.scale.setScalar(ws); wx.position.set(ctr.x, 0, ctr.z);
    sun.shadowFit(R*1.6 + size.y*.5, ctr); }
  /* ---- selection ---- */
  function select(i, keep){
    if (!st.list.length) return;
    st.idx = (i + st.list.length) % st.list.length; const m = st.list[st.idx];
    clearLineup(); stopPrint(); dispose(st.inst);
    const inst = build(m); st.inst = inst; scene.add(inst.holder);
    const s = inst.bb.getSize(new THREE.Vector3()); st.size.copy(s); const c = inst.bb.getCenter(new THREE.Vector3());
    fitStage(s, c); st.tTarget.set(c.x, inst.isRig ? s.y*.55 : c.y, c.z);
    const big = Math.max(s.x, s.y*1.25, s.z); st.tDist = big*(inst.isRig ? 2.3 : 1.75) + .5; if (st.view === "top") st.tDist = big*1.7;
    if (!st.built){ st.dist = st.tDist; st.target.copy(st.tTarget); st.built = true; }
    st.act = keep && inst.isRig ? st.act : "idle"; st.t = 0; st.expr = null; st.state = null; st.toggles.clear();
    if (inst.isRig){ inst.rig.exprLock = null; inst.rig.amberEyes = false; }
    applyExplode(); placeScale(); renderCard(m, inst); highlight();
    store.set("id", m.id); try { history.replaceState(null, "", "#" + m.id); } catch (e) {}
  }
  const fmt = n => n >= 10 ? n.toFixed(1) : n.toFixed(2);
  function renderCard(m, inst){
    $("c-file").textContent = "FILE " + (m.num || "—");
    const sb = $("c-status"); sb.className = "badge " + (m.status === "bible" ? "bible" : m.status === "town" ? "town" : m.status === "kit" ? "kit" : "art"); sb.textContent = m.status === "bible" ? "Proposal" : m.status === "town" ? "From the town" : m.status === "kit" ? "From TREX HILL" : "From art";
    sb.title = m.status === "bible" ? "Built from the bible text only. Check it before it's locked." : m.status === "kit" ? "Sam's TREX_HILL car, brought into AFTERLIGHT with clear glass, an interior and the AFTERLIGHT look. Check it before it's locked." : m.status === "town" ? "Made by the same code that builds the town set, so it matches the street exactly." : "Built from your approved art in the repo.";
    $("c-group").textContent = groupOf(m); $("c-name").textContent = m.name || m.id; $("c-role").textContent = m.role || "";
    const s = st.size; $("c-size").textContent = inst.isRig ? `${(m.height || s.y).toFixed(2)} m tall, ${((m.height || s.y)/1.6*100).toFixed(0)}% of Kagari's height` : `${fmt(s.x)} × ${fmt(s.z)} m, ${fmt(s.y)} m high`;
    $("c-tris").textContent = inst.ntris.toLocaleString("en") + " triangles" + (inst.parts.length ? ` in ${inst.parts.length} parts` : "");
    $("c-pal").innerHTML = (m.palette || []).map(h => `<i style="background:${h}" title="${h}"></i>`).join("");
    $("c-parts").innerHTML = (m.parts || []).map(p => `<li>${p}</li>`).join("");
    $("c-notes").textContent = m.notes || ""; $("c-src").textContent = "Source: " + (m.src || "—");
    $("s-explode").hidden = !inst.parts.length; $("explode").value = Math.round(st.explode*100); $("ex-v").textContent = Math.round(st.explode*100) + "%";
    // states
    let states = [], labels = {};
    if (inst.isRig && m.states){ states = m.states; labels = { normal: "Normal", amber: "Amber (chosen)" }; } else if (inst.states){ states = inst.states; labels = inst.stateLabels || {}; }
    $("s-states").hidden = !states.length; st.state = states[0] || null;
    $("states").innerHTML = states.map((k, i) => `<button data-s="${k}" aria-pressed="${i === 0}">${labels[k] || k}</button>`).join("");
    if (states.length && inst.setState) inst.setState(states[0]);
    // expressions + actions
    $("s-expr").hidden = !inst.isRig; $("s-acts").hidden = !inst.isRig;
    if (inst.isRig){ $("exprs").innerHTML = (m.expr || TK.EXPR_ORDER).map(e => `<button data-e="${e}" aria-pressed="false">${TK.EXPR_NAMES[e] || e}</button>`).join("");
      $("acts").innerHTML = Object.keys(ACT_INFO).map(a => `<button data-a="${a}" aria-pressed="${a === st.act}">${ACT_INFO[a].label}</button>`).join(""); }
  }
  function spec(){ const m = st.inst.meta, s = st.size;
    return [`AFTERLIGHT ${m.num || ""}: ${m.name}`, `${groupOf(m)}: ${m.role || ""}`, `Status: ${m.status === "bible" ? "proposal from the bible text" : m.status === "kit" ? "from Sam's TREX_HILL kit" : m.status === "town" ? "piece of the town set" : "built from approved art"}`, `Source: ${m.src || "—"}`,
      `Size: ${st.inst.isRig ? (m.height || s.y).toFixed(2) + " m tall" : fmt(s.x) + " x " + fmt(s.z) + " m, " + fmt(s.y) + " m high"}`, `Mesh: ${st.inst.ntris} triangles`, `Palette: ${(m.palette || []).join(" ")}`,
      `Parts: ${(m.parts || []).join("; ")}`, m.notes ? `Notes: ${m.notes}` : ""].filter(Boolean).join("\n"); }
  $("copyspec").onclick = () => st.inst && copyText(spec());
  // states / toggles
  const TOGGLES = ["lights", "glovebox"];
  $("states").addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !st.inst) return; const s = b.dataset.s, inst = st.inst;
    if (inst.isRig){ inst.rig.amberEyes = s === "amber"; st.state = s; for (const o of $("states").children) o.setAttribute("aria-pressed", o === b); return; }
    if (TOGGLES.includes(s)){ inst.setState(s); st.toggles.has(s) ? st.toggles.delete(s) : st.toggles.add(s); b.setAttribute("aria-pressed", st.toggles.has(s)); return; }
    inst.setState(s); st.state = s; for (const o of $("states").children) if (!TOGGLES.includes(o.dataset.s)) o.setAttribute("aria-pressed", o === b);
    if (s === "redline"){ st.toggles.add("lights"); const lb = $("states").querySelector('[data-s="lights"]'); if (lb) lb.setAttribute("aria-pressed", true); } });
  $("exprs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !st.inst || !st.inst.isRig) return; st.expr = b.dataset.e; st.inst.rig.exprLock = st.expr; for (const o of $("exprs").children) o.setAttribute("aria-pressed", o === b); });
  $("ex-auto").onclick = () => { if (!st.inst || !st.inst.isRig) return; st.expr = null; st.inst.rig.exprLock = null; for (const o of $("exprs").children) o.setAttribute("aria-pressed", false); };
  function setAct(a){ st.act = a; st.t = 0; for (const b of $("acts").children) b.setAttribute("aria-pressed", b.dataset.a === a); }
  $("acts").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setAct(b.dataset.a); });
  // explode
  function applyExplode(){ const inst = st.inst; if (!inst) return; const k = TK.sm(0, 1, st.explode), sc = Math.max(.6, Math.max(st.size.x, st.size.y, st.size.z)/6);
    for (const p of inst.parts){ p.o.position.copy(p.p0).addScaledVector(p.ex, k*sc*.9); } }
  $("explode").addEventListener("input", e => { st.explode = e.target.value/100; $("ex-v").textContent = e.target.value + "%"; applyExplode(); });
  /* ---- finishes and the printer ---- */
  function setFinish(f){ st.finish = f; for (const b of $("finish").children) b.setAttribute("aria-pressed", b.dataset.f === f); $("printopts").hidden = f !== "print";
    stopPrint(); const all = [st.inst, ...st.inst2, scaleFig].filter(Boolean); for (const it of all) TK.applyFinish(it.group || it, f);
    bed.visible = f === "print"; deck.visible = f !== "print" && st.view !== "lineup"; TK.U.resin.value.copy(TK.lin(st.resin)); store.set("finish", f); }
  $("finish").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setFinish(b.dataset.f); });
  $("resins").addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (!b) return; st.resin = b.dataset.r; TK.U.resin.value.copy(TK.lin(st.resin)); for (const o of $("resins").querySelectorAll("button[data-r]")) o.setAttribute("aria-pressed", o === b); });
  function startPrint(){ if (!st.inst) return; if (st.finish !== "print") setFinish("print"); const b = st.inst.bb; const h = b.max.y - b.min.y;
    st.print = { y0: b.min.y, y1: b.max.y, t: 0, dur: Math.min(12, 5 + h*.6) }; TK.U.layer.value = Math.max(.0025, Math.min(.06, h/160));
    const s = st.size; cutLine.scale.set(s.x*.55 + .05, 1, s.z*.55 + .05); cutLine.visible = true; nozzle.visible = true; $("printbar").hidden = false; st.spin = false; syncSpin(); }
  function stopPrint(){ st.print = null; TK.U.cut.value = 1e6; TK.clip.constant = 1e6; cutLine.visible = false; nozzle.visible = false; $("printbar").hidden = true; }
  $("printgo").onclick = startPrint;
  /* ---- scale figure + ruler ---- */
  function placeScale(){ ruler.clear(); if (scaleFig){ scene.remove(scaleFig.group); scaleFig = null; } ruler.visible = false;
    if (!st.scale || !st.inst || st.view === "lineup") return; const s = st.size, b = st.inst.bb, h = Math.max(s.y, 1.6);
    const step = h > 12 ? 2 : h > 4 ? 1 : h > 1.2 ? .25 : .1, top = Math.ceil(h/step)*step, x = b.max.x + Math.max(.35, s.x*.12);
    for (let y = 0, i = 0; y < top - 1e-6; y += step, i++){ const seg = new THREE.Mesh(new THREE.BoxGeometry(step*.08 + .01, step*.995, step*.08 + .01), new THREE.MeshStandardMaterial({ color: TK.lin(i % 2 ? "#ece2d2" : "#d8452f"), roughness: .6 })); seg.position.set(x, y + step/2, b.max.z*.0); ruler.add(seg); }
    const lab = TK.decal(TK.label(`${top.toFixed(step < 1 ? 2 : 0)} m`, { w: 256, h: 64, size: 44, col: "#ece2d2", font: TK.MONO }), top*.22, top*.055, { side: THREE.DoubleSide }); lab.position.set(x, top + top*.05, 0); ruler.add(lab); ruler.userData.lab = lab; ruler.visible = true;
    const small = /Shown at/.test(st.inst.meta.notes || ""); if (st.inst.isRig && st.inst.meta.id === "kagari") return;
    if (!small){ const km = MODELS.find(q => q.id === "kagari"); const r = km.build(); scaleFig = { group: r.group, rig: r }; TK.applyFinish(r.group, st.finish === "colour" ? "clay" : st.finish); r.group.position.set(b.min.x - .55, 0, 0); scene.add(r.group); }
    else toast("Props marked 'Shown at' are enlarged; the ruler shows the enlarged size"); }
  /* ---- library ---- */
  function renderList(){
    const q = $("q").value.trim().toLowerCase();
    st.list = MODELS.filter(m => !q || [m.name, m.id, m.group, m.role, m.num, m.notes].join(" ").toLowerCase().includes(q));
    const by = new Map(); for (const m of st.list){ const g = groupOf(m); if (!by.has(g)) by.set(g, []); by.get(g).push(m); }
    const order = [...by.keys()].sort((a, b) => (GROUPS.indexOf(a) + 1 || 99) - (GROUPS.indexOf(b) + 1 || 99));
    st.list = order.flatMap(g => by.get(g));
    $("list").innerHTML = order.map(g => `<h3>${g}<span>${by.get(g).length}</span></h3>` + by.get(g).map(m => `<button data-id="${m.id}"><i class="sw" style="background:${(m.palette || ["#777"])[0]}"></i><span class="nm">${m.name || m.id}${m.status === "bible" ? '<i class="pr" title="Proposal"></i>' : ""}<small>${m.role || ""}</small></span><span class="no">${m.num || ""}</span></button>`).join("")).join("") || `<p style="padding:8px;color:var(--cream3)">Nothing matches.</p>`;
    $("count").textContent = MODELS.length + " files"; highlight(); }
  function highlight(){ const cur = st.inst && st.inst.meta.id; for (const b of $("list").querySelectorAll("button")){ const on = b.dataset.id === cur; b.setAttribute("aria-current", on); if (on && !narrow()) b.scrollIntoView({ block: "nearest" }); } }
  $("list").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const i = st.list.findIndex(m => m.id === b.dataset.id); if (i >= 0){ if (st.view === "lineup" || st.view === "turn" || st.view === "blueprint") setView("34"); select(i); if (narrow()) sheet(null); } });
  $("q").addEventListener("input", renderList);
  /* ---- views ---- */
  const VIEWS = { "34": [.6, .12], front: [0, .04], side: [PI/2, .04], back: [PI, .06], top: [0, 1.48] };
  const syncSpin = () => $("views").querySelector('[data-v="spin"]').setAttribute("aria-pressed", st.spin);
  function setView(v){
    if (v === "spin"){ st.spin = !st.spin; syncSpin(); return; }
    if (v === "scale"){ st.scale = !st.scale; $("views").querySelector('[data-v="scale"]').setAttribute("aria-pressed", st.scale); placeScale(); if (st.inst){ const b = st.inst.bb, s = st.size; const extra = st.scale ? 1.3 : 1; st.tDist = Math.max(s.x*extra, s.y*1.25, s.z)*(st.inst.isRig ? 2.3 : 1.75)*extra + .5; } return; }
    const prev = st.view; st.view = v;
    for (const b of $("views").querySelectorAll("button")) if (!["spin", "scale"].includes(b.dataset.v)) b.setAttribute("aria-pressed", b.dataset.v === v);
    if (VIEWS[v]){ st.tYaw = VIEWS[v][0]; st.tPitch = VIEWS[v][1]; if (v !== "34"){ st.spin = false; syncSpin(); } }
    if (v === "lineup") buildLineup(); else if (prev === "lineup"){ clearLineup(); select(st.idx, true); }
    if (VIEWS[v] && st.inst){ const s = st.size, big = Math.max(s.x, s.y*1.25, s.z); st.tDist = big*(st.inst.isRig ? 2.3 : 1.75) + .5; if (v === "top") st.tDist = big*1.7; }
    $("hint").textContent = v === "turn" ? "Turnaround: front, three-quarter, side, three-quarter back, back" : v === "blueprint" ? "Blueprint: orthographic front, side, back and top, with a real-scale grid" : v === "lineup" ? "Everything in this group, side by side at true scale" : "Drag to turn, pinch or scroll to zoom, arrow keys for the next file";
  }
  $("views").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setView(b.dataset.v); });
  function clearLineup(){ for (const it of st.inst2) dispose(it); st.inst2 = []; if (st.inst) st.inst.holder.visible = true; }
  function buildLineup(){
    clearLineup(); placeScale(); const m0 = st.list[st.idx], g = groupOf(m0), ms = st.list.filter(m => groupOf(m) === g).slice(0, 16);
    if (st.inst) st.inst.holder.visible = false;
    let x = 0; const out = [];
    for (const m of ms){ const it = build(m); const s = it.bb.getSize(new THREE.Vector3()); it.holder.position.x = x - it.bb.min.x; x += s.x + Math.max(.25, s.x*.15); out.push(it); scene.add(it.holder); if (it.states && it.setState) it.setState(it.states[0]); }
    for (const it of out){ it.holder.position.x -= x/2; it.holder.updateMatrixWorld(true); it.bb = visBox(it.holder); }
    st.inst2 = out; const all = new THREE.Box3(); out.forEach(it => all.union(it.bb)); const s = all.getSize(new THREE.Vector3()), c = all.getCenter(new THREE.Vector3());
    fitStage(new THREE.Vector3(s.x*.6, s.y, s.z), c); deck.visible = false;
    st.tTarget.set(c.x, s.y*.5, c.z); st.tDist = Math.max(s.x*.95, s.y*2.4) + 1; st.tYaw = 0; st.tPitch = .08; st.spin = false; syncSpin();
    toast(`${out.length} in ${g}`); }
  /* ---- input ---- */
  const ptrs = new Map();
  canvas.addEventListener("pointerdown", e => { if (APP.mode !== "lab") return; canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); st.lastInput = APP.t; });
  canvas.addEventListener("pointermove", e => { if (APP.mode !== "lab" || !ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1];
    if (ptrs.size === 1){ st.tYaw -= dx*.008; st.tPitch = Math.max(-.2, Math.min(1.5, st.tPitch + dy*.006)); if (st.spin){ st.spin = false; syncSpin(); } }
    else { const o = [...ptrs.values()].find(v => v !== p), d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); st.tDist *= d0/Math.max(1, d1); }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]); st.lastInput = APP.t; });
  const up = e => ptrs.delete(e.pointerId); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", e => { if (APP.mode !== "lab") return; e.preventDefault(); st.tDist *= Math.exp(e.deltaY*.0012); }, { passive: false });
  addEventListener("keydown", e => { if (APP.mode !== "lab" || e.target === $("q")) return; if (e.key === "ArrowRight" || e.key === "ArrowDown"){ select(st.idx + 1); e.preventDefault(); } if (e.key === "ArrowLeft" || e.key === "ArrowUp"){ select(st.idx - 1); e.preventDefault(); } });
  /* ---- multi-view sheets (turnaround + blueprint) ---- */
  const ocams = [0, 1, 2, 3, 4].map(() => new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000));
  function sheetArea(w, h){ const wide = w > 860; return { x: wide ? 300 : 8, y: 64, w: w - (wide ? 300 + 342 : 16), h: h - 64 - (wide ? 70 : 74) }; }
  function sheet(views, bg, opts){
    const inst = st.inst, s = st.size, b = inst.bb, ctr = b.getCenter(new THREE.Vector3()), w = innerWidth, h = innerHeight, A = sheetArea(w, h);
    const n = views.length, cols = opts.cols(A), rows = Math.ceil(n/cols), cw = A.w/cols, ch = A.h/rows;
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.setClearColor(new THREE.Color(bg)); renderer.clear(); renderer.setScissorTest(true);
    scene.background = new THREE.Color(bg); L.sky.visible = false; const fogWas = scene.fog; scene.fog = null; ground.visible = false; const dv = deck.visible; deck.visible = false; wx.visible = false; renderer.shadowMap.enabled = false;
    const horiz = opts.span === "x" ? Math.max(s.x, s.z) : Math.max(s.x, s.y, s.z), vert = s.y; const rects = [];
    views.forEach(([label, yaw], i) => {
      const x = A.x + (i % cols)*cw, y = A.y + Math.floor(i/cols)*ch, c = ocams[i], asp = cw/ch;
      let vh = Math.max(vert*1.18, horiz*1.15/asp)/2; const vw = vh*asp; Object.assign(c, { left: -vw, right: vw, top: vh, bottom: -vh }); c.updateProjectionMatrix();
      if (label === "top"){ c.position.set(ctr.x, ctr.y + 900, ctr.z); c.up.set(0, 0, -1); c.lookAt(ctr); vh = Math.max(s.z*1.18, s.x*1.15/asp)/2; Object.assign(c, { left: -vh*asp, right: vh*asp, top: vh, bottom: -vh }); c.updateProjectionMatrix(); }
      else { c.up.set(0, 1, 0); c.position.set(ctr.x + sn(yaw)*900, ctr.y, ctr.z + cs(yaw)*900); c.lookAt(ctr.x, ctr.y, ctr.z); }
      const vy = h - (y + ch); renderer.setViewport(x, vy, cw, ch); renderer.setScissor(x, vy, cw, ch); renderer.render(scene, c);
      const ppm = ch/(vh*2); rects.push({ x, y, w: cw, h: ch, label, ppm, gy: label === "top" ? ch/2 : ch/2 + (ctr.y - b.min.y)*ppm, half: (label === "side" ? s.z : s.x)/2 }); });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h); renderer.shadowMap.enabled = true;
    scene.background = null; L.sky.visible = true; ground.visible = true; scene.fog = fogWas; deck.visible = dv; wx.visible = true;
    drawSheet(w, h, rects, opts, A);
  }
  function drawSheet(w, h, rects, opts, A){
    const dpr = ov.width/w; ovx.setTransform(dpr, 0, 0, dpr, 0, 0); ovx.clearRect(0, 0, w, h); const m = st.inst.meta, s = st.size, line = opts.line, txt = opts.text;
    for (const r of rects){ ovx.save(); ovx.beginPath(); ovx.rect(r.x, r.y, r.w, r.h); ovx.clip();
      const stp = r.ppm*(s.y > 20 ? 5 : s.y > 6 ? 1 : s.y > 1.2 ? .25 : .05);
      ovx.strokeStyle = opts.grid; ovx.lineWidth = 1;
      if (opts.gridAll){ for (let x = (r.w/2) % stp; x < r.w; x += stp){ ovx.beginPath(); ovx.moveTo(r.x + x, r.y); ovx.lineTo(r.x + x, r.y + r.h); ovx.stroke(); } }
      for (let y = r.gy % stp; y < r.h; y += stp){ ovx.beginPath(); ovx.moveTo(r.x, r.y + y); ovx.lineTo(r.x + r.w, r.y + y); ovx.stroke(); }
      if (r.label !== "top"){ ovx.strokeStyle = line; ovx.beginPath(); ovx.moveTo(r.x + 10, r.y + r.gy); ovx.lineTo(r.x + r.w - 10, r.y + r.gy); ovx.stroke();
        const yt = r.y + r.gy - s.y*r.ppm; ovx.setLineDash([4, 4]); ovx.beginPath(); ovx.moveTo(r.x + 10, yt); ovx.lineTo(r.x + r.w - 10, yt); ovx.stroke(); ovx.setLineDash([]);
        if (st.inst.isRig && opts.heads){ const hh = (st.inst.rig.P && st.inst.rig.P.H) ? st.inst.rig.P.H - (st.inst.rig.pos ? 0 : 0) : 0; } }
      ovx.strokeStyle = line; ovx.strokeRect(r.x + 6.5, r.y + 6.5, r.w - 13, r.h - 13);
      ovx.fillStyle = txt; ovx.font = `600 10.5px ${TK.FONT}, sans-serif`; ovx.textAlign = "left"; ovx.fillText(r.label.toUpperCase(), r.x + 16, r.y + 24);
      if (r.label !== "top" && rects.indexOf(r) === 0){ const x0 = r.x + r.w/2 - r.ppm*r.half - 18, yb = r.y + r.gy, yt = yb - r.ppm*s.y;
        ovx.strokeStyle = txt; ovx.beginPath(); ovx.moveTo(x0, yb); ovx.lineTo(x0, yt); ovx.stroke(); for (const yy of [yb, yt]){ ovx.beginPath(); ovx.moveTo(x0 - 5, yy); ovx.lineTo(x0 + 5, yy); ovx.stroke(); }
        ovx.save(); ovx.translate(x0 - 8, (yb + yt)/2); ovx.rotate(-PI/2); ovx.textAlign = "center"; ovx.fillText(s.y.toFixed(2) + " m", 0, 0); ovx.restore(); }
      ovx.restore(); }
    ovx.fillStyle = txt; ovx.font = `500 ${narrow() ? 15 : 19}px Cinzel, serif`; ovx.textAlign = "left";
    ovx.fillText(`${m.name}     ${m.num || ""}     ${opts.title}`, A.x + 14, A.y + A.h + (narrow() ? -10 : 34));
  }
  const TURN = [["front", 0], ["3/4 front", PI/4], ["side", PI/2], ["3/4 back", PI*3/4], ["back", PI]];
  const BP = [["front", 0], ["side", PI/2], ["back", PI], ["top", 0]];
  const api = {
    scene, cam, st, select, setView, setFinish,
    enter(){ $("lab").hidden = false; if (!st.list.length) renderList(); if (!st.inst){ const want = (location.hash || "").slice(1) || store.get("id") || "kagari"; const i = Math.max(0, st.list.findIndex(m => m.id === want)); select(i); } },
    leave(){ $("lab").hidden = true; ovx.clearRect(0, 0, ov.width, ov.height); },
    resize(w, h){ cam.aspect = w/h; cam.updateProjectionMatrix(); },
    renderList,
    frame(dt){
      st.t += dt; applyLight(scene, L, APP.light, 1 - Math.exp(-dt*2.5));
      if (window.TOWN && TOWN.U){ const nt = { studio: 0, dusk: .55, garage: .8, rain: 1, rift: .9 }[APP.light] ?? 0; TOWN.U.uNight.value += (nt - TOWN.U.uNight.value)*(1 - Math.exp(-dt*2.5)); TOWN.U.uTime.value = st.t; } // shop windows and lanterns light up in the night lights
      const p = LIGHTS[APP.light]; rainDown.grp.visible = p.rain > 0 && st.finish === "colour"; rainUp.grp.visible = p.rain < 0 && st.finish === "colour"; if (rainDown.grp.visible) rainDown.tick(APP.t); if (rainUp.grp.visible) rainUp.tick(APP.t);
      ringM.color.copy(TK.lin(p.glow)).multiplyScalar(1.3 + sn(APP.t*1.4)*.15);
      if (st.spin && APP.t - st.lastInput > 1.5) st.tYaw += dt*.32;
      const k = 1 - Math.exp(-dt*6);
      st.yaw += (st.tYaw - st.yaw)*k; st.pitch += (st.tPitch - st.pitch)*k; st.dist += (st.tDist - st.dist)*k; st.target.lerp(st.tTarget, k);
      const cp = cs(st.pitch); cam.position.set(st.target.x + sn(st.yaw)*cp*st.dist, st.target.y + sn(st.pitch)*st.dist, st.target.z + cs(st.yaw)*cp*st.dist);
      cam.lookAt(st.target); scene.fog.near = st.dist*2.4; scene.fog.far = st.dist*10 + 60; cam.near = Math.max(.02, st.dist*.01); cam.far = st.dist*60 + 3000; cam.updateProjectionMatrix();
      const drive = (it, act) => { if (it.isRig) driveRig(it.rig, act, st.t, dt); else if (it.update) it.update(st.t, dt); };
      if (st.view === "lineup") for (const it of st.inst2) drive(it, "idle"); else if (st.inst) drive(st.inst, st.act);
      if (scaleFig) driveRig(scaleFig.rig, "idle", st.t, dt);
      if (ruler.visible && ruler.userData.lab) ruler.userData.lab.quaternion.copy(cam.quaternion);
      if (st.print){ const P = st.print; P.t += dt; const f = Math.min(1, P.t/P.dur), cut = P.y0 + (P.y1 - P.y0)*TK.sm(0, 1, f)*1.002; TK.U.cut.value = cut; TK.clip.constant = cut; cutLine.position.y = cut; nozzle.position.set(sn(APP.t*9)*st.size.x*.3, cut + .01, cs(APP.t*7)*st.size.z*.3);
        const layers = Math.round((P.y1 - P.y0)/TK.U.layer.value); $("printbar").textContent = `Printing layer ${Math.round(f*layers)} of ${layers}, ${Math.round(f*100)}% done`;
        if (P.t > P.dur + 1.2){ stopPrint(); toast("Print done"); } }
      const w = innerWidth, h = innerHeight;
      if (st.inst && st.view === "turn") sheet(TURN, "#0f0e15", { cols: A => (A.w > A.h*1.25 ? 5 : A.w > A.h*.7 ? 3 : 2), span: "x", line: "rgba(243,182,101,.55)", grid: "rgba(236,226,210,.06)", text: "rgba(236,226,210,.9)", title: "turnaround" });
      else if (st.inst && st.view === "blueprint") sheet(BP, "#132a4a", { cols: () => 2, gridAll: true, line: "rgba(214,232,250,.7)", grid: "rgba(170,205,240,.16)", text: "rgba(214,232,250,.95)", title: "blueprint sheet" });
      else { ovx.clearRect(0, 0, ov.width, ov.height); POST.render(scene, cam); }
    }
  };
  return api;
})();

/* ---------- post (Version 6, js/post.js): MSAA or FXAA, bloom, the lens, the grade; the "colour" finish gets the film look ---------- */
const POST = (() => { const P = TK.post(renderer, LAB.scene, LAB.cam, { quality: "high" }); P.scene = LAB.scene; let n = 0;
  if (!P.comp || !P.bloom){ $("glowbtn").hidden = true; }
  const TINT = { studio: [[-.006, 0, .012], [.01, .005, -.006], 1.02], rain: [[-.012, 0, .024], [.0, .006, .014], .88], rift: [[.008, -.006, .02], [.02, .0, .02], .96],
    garage: [[.0, -.004, -.01], [.024, .01, -.016], 1.04], dusk: [[-.01, -.002, .018], [.03, .012, -.02], 1.08] };
  return { render(scene, cam){ if (!P.comp){ renderer.render(scene, cam); return; } const col = LAB.st.finish === "colour", t = APP.t || 0, tn = TINT[APP.light] || TINT.studio, rain = APP.light === "rain";
      if (P.bloom) P.bloom.enabled = !!APP.glow;
      const R = P.grade.uniforms; R.uTime.value = t; R.uGrain.value = col ? .026 : 0; R.uVig.value = col ? .32 : 0; R.uCon.value = col ? .2 : 0; R.uSat.value = col ? tn[2] : 1;
      R.uShadowT.value.set(...(col ? tn[0] : [0, 0, 0])); R.uHighT.value.set(...(col ? tn[1] : [0, 0, 0])); R.uBox.value = 0;
      if (P.lens){ P.lens.enabled = col; const L = P.lens.uniforms; L.uTime.value = t; L.uHal.value = APP.light === "rift" || APP.light === "garage" ? .7 : .4; L.uCA.value = .5; L.uWet.value = rain ? .7 : 0;
        L.uStreak.value = rain || APP.light === "rift" ? .5 : .15; L.uSheet.value = rain ? .6 : 0; L.uSheetCol.value.setRGB(.35, .42, .6); L.uShaft.value = 0; L.uDrops.value = 0; }
      if (++n === 30 || n === 240) TK.checkPrograms(renderer, P, LAB.scene);
      P.render(); },
    resize(w, h){ P.setSize(w, h); } };
})();

/* ---------- shell: resize, modes, sheets on phones, lights, boot ---------- */
function resize(){ const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); renderer.setSize(w, h, false); ov.width = w*d; ov.height = h*d; LAB.resize(w, h); POST.resize(w, h); layoutSheets(); }
addEventListener("resize", resize);
let openSheet = null;
function sheet(which){ openSheet = which; layoutSheets(); }
function layoutSheets(){ const n = narrow(); $("lib").hidden = n && openSheet !== "lib"; $("card").hidden = n && openSheet !== "card"; $("b-lib").setAttribute("aria-pressed", openSheet === "lib"); $("b-card").setAttribute("aria-pressed", openSheet === "card"); }
$("b-lib").onclick = () => sheet(openSheet === "lib" ? null : "lib");
$("b-card").onclick = () => sheet(openSheet === "card" ? null : "card");
function setMode(m){ if (APP.mode === m) return; APP.mode = m;
  $("m-lab").setAttribute("aria-pressed", m === "lab"); $("m-scr").setAttribute("aria-pressed", m === "scr");
  if (m === "lab"){ $("screens").hidden = true; SCREENS.stop(); LAB.enter(); $("lights").hidden = false; $("mob").hidden = false; }
  else { LAB.leave(); $("screens").hidden = false; SCREENS.mount(); $("lights").hidden = true; $("mob").hidden = true; }
  store.set("mode", m); resize(); }
$("m-lab").onclick = () => setMode("lab"); $("m-scr").onclick = () => setMode("scr");
for (const b of $("lights").querySelectorAll("button")) b.onclick = () => { APP.light = b.dataset.l; for (const o of $("lights").querySelectorAll("button")) o.setAttribute("aria-pressed", o === b); store.set("light", APP.light); };
$("glowbtn").onclick = () => { APP.glow = !APP.glow; $("glowbtn").setAttribute("aria-pressed", APP.glow); };
let last = performance.now();
function loop(now){ const dt = Math.min(.05, (now - last)/1000); last = now; APP.t += dt;
  if (APP.mode === "lab" || APP.titleUp) LAB.frame(dt);
  requestAnimationFrame(loop); }
function boot(){
  const cnt = g => MODELS.filter(m => m.group === g).length;
  $("load").textContent = `${MODELS.length} models on the shelf: ${cnt("Cast")} cast, ${cnt("Crowd kit")} crowd, ${cnt("Town places")} named places in town, ${cnt("Town buildings")} town buildings, ${cnt("Street")} street pieces, ${cnt("Vehicles") + cnt("Town cars")} vehicles and ${cnt("Props")} props, plus ${SCREENS.count} in-show screens`;
  const L0 = store.get("light"); if (L0 && LIGHTS[L0]){ APP.light = L0; for (const o of $("lights").querySelectorAll("button")) o.setAttribute("aria-pressed", o.dataset.l === L0); }
  resize(); LAB.enter(); $("lab").hidden = true; APP.mode = null; APP.titleUp = true;
  const start = m => { $("title").classList.add("off"); APP.titleUp = false; setMode(m); canvas.focus(); };
  $("go-lab").onclick = () => start("lab"); $("go-scr").onclick = () => start("scr");
  if (location.hash.length > 1) start("lab");
  requestAnimationFrame(loop); window.__ready = true; }
boot();
