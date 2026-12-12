/* ============================================================
   AFTERLIGHT EPISODE PLAYER (AE1): plays a part of Episode 1 in a 9:16 frame.
   One renderer and one camera; each part (episode/js/part1.js ...) registers EP.PARTS[n] = (ctx) => part,
   where part = { title, dur, shots: [{ id, t0, t1, label }], captions: [{ t0, t1, who, line }], cues: [{ t, id, label }],
   cards: [{ t0, t1, html }], apply(t, dt, snap) }.  apply() poses everything for time t (seconds into the part);
   snap = true after a jump (scrub, shot chip, part change) so actors and lamps land without easing.
   Keys: Space play/pause, Left/Right 1 s, , and . one frame, [ ] previous/next shot, C captions, S sound cues, M sound,
   H clean frame (only the 9:16 picture, for screen recording), L lighter look, Home back to the start.
============================================================ */
EP.PARTS = EP.PARTS || {};
EP.INFO = [ // Episode 1, the bible's seven parts (section 4)
  { n: 1, title: "The Butcher of Lantern Crossing", len: 60 }, { n: 2, title: "Dims carry", len: 50 }, { n: 3, title: "Starlight", len: 50 },
  { n: 4, title: "The last train", len: 55 }, { n: 5, title: "Bait", len: 55 }, { n: 6, title: "Chosen", len: 50 }, { n: 7, title: "My turn", len: 60 }];
EP.fov = mm => 2*Math.atan(22.5/mm)*180/Math.PI; // vertical field of view for a 9:16 frame: lens mm against a 45 mm tall film back

const PLAYER = (() => {
  const $ = id => document.getElementById(id);
  const stage = $("stage"), canvas = $("view");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = TK.lin("#05060a");
  const cam = new THREE.PerspectiveCamera(50, 9/16, .03, 200);
  const G = { t: 0, playing: false, part: null, n: 1, caps: true, cues: true, clean: false, lite: false, last: performance.now(), snap: true, ended: false, W: 360, H: 640 };
  try { const q = new URLSearchParams(location.search); if (q.get("lite") === "1") G.lite = true; if (q.get("caps") === "0") G.caps = false; if (q.get("cues") === "0") G.cues = false; if (q.get("clean") === "1") G.clean = true; } catch (e) {}
  let POST = null;
  /* depth of field for the film shots (three's BokehPass, after the scene and before the bloom). A part sets it per shot with
     PLAYER.dof(focus metres, aperture, max blur), or PLAYER.dof(0) for none. Off in the lighter mode and if the pass is missing */
  let GRADE0 = null;
  const DOF = { pass: null, comp: null, want: [0, 0, 0],
    fit(){ const P = POST; if (!P || !P.comp || !THREE.BokehPass) return; if (DOF.comp !== P.comp){ DOF.comp = P.comp;
        try { DOF.pass = new THREE.BokehPass(scene, cam, { focus: 2, aperture: .002, maxblur: .01, width: innerWidth, height: innerHeight }); P.comp.insertPass(DOF.pass, 1);
          // rain, glass, glows and haze write no depth in the picture, so they stay out of the depth the blur reads (else the rain would set the focus)
          const orig = DOF.pass.render.bind(DOF.pass); DOF.pass.render = (...a) => { if (DOF.listFor !== G.part){ DOF.listFor = G.part; DOF.list = []; scene.traverse(o => { const m = o.material; if (m && !Array.isArray(m) && (m.transparent && !m.depthWrite || m.blending === THREE.AdditiveBlending || o.isPoints || o.isLineSegments)) DOF.list.push(o); }); }
            const was = DOF.list.map(o => o.visible); DOF.list.forEach(o => o.visible = false); try { orig(...a); } finally { DOF.list.forEach((o, i) => o.visible = was[i]); } }; } catch (e) { console.warn("dof off", e); DOF.pass = null; } }
      if (!DOF.pass) return; const bs = renderer.getDrawingBufferSize(DOF.v2 || (DOF.v2 = new THREE.Vector2())), rt = DOF.pass.renderTargetDepth; if (rt.width !== bs.x || rt.height !== bs.y) rt.setSize(bs.x, bs.y);
      const [f, a, m] = DOF.want; DOF.pass.enabled = f > 0; if (f > 0){ const U = DOF.pass.uniforms; U.focus.value = f; U.aperture.value = a; U.maxblur.value = m; U.aspect.value = cam.aspect; } } };
  const dof = (f, a = .0025, m = .01) => { DOF.want = [f, a, m]; };
  /* per-shot grade on top of the film look: { con, sat, vig, warm (-1 cool .. 1 warm), lift } added to the base the player set */
  const grade = (o = {}) => { if (!POST || !POST.grade || !GRADE0) return; const R = POST.grade.uniforms, w = o.warm || 0;
    R.uCon.value = GRADE0.con + (o.con || 0); R.uSat.value = GRADE0.sat*(o.sat ?? 1); R.uVig.value = GRADE0.vig + (o.vig || 0);
    R.uShadowT.value.copy(GRADE0.sh).add(new THREE.Vector3(-.012*w, 0, .02*Math.max(0, -w) - .004*w)); R.uHighT.value.copy(GRADE0.hi).add(new THREE.Vector3(.02*w, .008*w, -.016*w));
    R.uLift.value.copy(GRADE0.lift).add(new THREE.Vector3(o.lift || 0, o.lift || 0, (o.lift || 0)*1.25)); };
  const ctx = { scene, cam, renderer, G };

  /* ---------- sound: Sam's voices and effects (ASSESTS-MAX audio/ep01). A part lists sounds: [{ src, t0, t1?, vol (number or fn(t)),
     loop }], src as "vo/A01_v2.mp3" or "sfx/rain" (the extension is added: .wav in the repo, .mp3 in the published copy).
     Buffers are decoded once; while playing, each sound runs from the right offset, so scrubbing and shot jumps stay in sync ---------- */
  const AU = { ctx: null, master: null, buf: {}, live: new Map(), epoch: 0, on: window.AUDIO_BASE !== null, off: window.AUDIO_BASE === null }; // AUDIO_BASE null: this copy carries no audio
  /* AU.local: File objects the viewer picked from their own device ("Add sound" on a copy without audio), keyed "vo/A01_v2" / "sfx/rain" */
  AU.local = null; const auKey = src => src.replace(/\.[a-z0-9]+$/i, "");
  const auURL = src => AU.local ? AU.local[auKey(src)] : (window.AUDIO_BASE || "audio/") + src + (/\.[a-z0-9]+$/.test(src) ? "" : (window.AUDIO_SFX || ".mp3"));
  function auPick(files){ const m = {}; let n = 0; for (const f of files){ if (!/\.(mp3|wav|ogg|m4a)$/i.test(f.name)) continue; const path = (f.webkitRelativePath || f.name).split("/"), dir = path.length > 1 ? path[path.length - 2] : (/^[AGKS]\d\d/.test(f.name) ? "vo" : "sfx");
      if (dir !== "vo" && dir !== "sfx") continue; m[dir + "/" + f.name.replace(/\.[a-z0-9]+$/i, "")] = f; n++; }
    if (!n) return 0; AU.local = m; AU.off = false; AU.on = true; AU.buf = {}; auAll(); if (G.part && G.part.sounds) auLoad(G.part.sounds); return n; }
  function auCtx(){ if (AU.off) return null; if (AU.ctx) return AU.ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AU.ctx = new C(); AU.master = AU.ctx.createGain(); AU.master.gain.value = .9; AU.master.connect(AU.ctx.destination); return AU.ctx; }
  function auLoad(list){ const c = auCtx(); if (!c) return; for (const s of list){ if (AU.buf[s.src] !== undefined) continue; const u = auURL(s.src); if (!u) continue; AU.buf[s.src] = null;
      (AU.local ? u.arrayBuffer() : fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(d => { AU.buf[s.src] = d; }).catch(e => { console.warn("sound", s.src, e); }); } }
  function auStop(k){ const v = AU.live.get(k); if (!v) return; try { v.n.stop(); } catch (e) {} v.n.disconnect(); v.g.disconnect(); AU.live.delete(k); }
  function auAll(){ for (const k of [...AU.live.keys()]) auStop(k); }
  function auTick(){ const P = G.part, c = AU.ctx; if (!P || !P.sounds || !c) return; const t = G.t, run = G.playing && AU.on && c.state === "running";
    P.sounds.forEach((s, i) => { const b = AU.buf[s.src], t1 = s.t1 ?? (b ? s.t0 + b.duration : s.t0 + .01), want = run && b && t >= s.t0 && t < t1, v = AU.live.get(i);
      const vol = typeof s.vol === "function" ? s.vol(t) : (s.vol ?? 1);
      if (!want){ if (v) auStop(i); return; }
      const off = s.loop ? (t - s.t0) % b.duration : t - s.t0;
      if (v){ const at = s.loop ? ((c.currentTime - v.c0) + v.o0) % b.duration : (c.currentTime - v.c0) + v.o0; if (v.ep === AU.epoch && Math.abs(at - off) < .3){ v.g.gain.setTargetAtTime(vol, c.currentTime, .06); return; } auStop(i); }
      const n = c.createBufferSource(), g = c.createGain(); n.buffer = b; n.loop = !!s.loop; g.gain.value = vol; if (s.lp){ const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = s.lp; n.connect(fl); fl.connect(g); } else n.connect(g); g.connect(AU.master); // lp: heard through glass or a TV speaker
      n.start(0, Math.max(0, off)); AU.live.set(i, { n, g, c0: c.currentTime, o0: off, ep: AU.epoch }); }); }

  /* ---------- layout: the 9:16 frame as big as the window allows ---------- */
  function layout(){
    const clean = G.clean, ctrl = clean ? 0 : ($("controls").offsetHeight || 150) + 24, top = clean ? 0 : ($("bar").offsetHeight || 44);
    const availH = Math.max(240, innerHeight - ctrl - top - (clean ? 0 : 16)), availW = Math.max(180, innerWidth - (clean ? 0 : 24));
    let h = availH, w = h*9/16; if (w > availW){ w = availW; h = w*16/9; }
    w = Math.floor(w); h = Math.floor(h); G.W = w; G.H = h;
    stage.style.width = w + "px"; stage.style.height = h + "px"; stage.style.setProperty("--u", (h/100) + "px");
    renderer.setPixelRatio(G.lite ? 1 : Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    cam.aspect = w/h; cam.updateProjectionMatrix(); if (POST) POST.setSize(w, h);
  }
  addEventListener("resize", layout);

  /* ---------- the part shelf (Episode 1, seven parts) ---------- */
  function shelf(){ const el = $("shelf"); el.innerHTML = "";
    for (const p of EP.INFO){ const ready = !!EP.PARTS[p.n], b = document.createElement("button"); b.className = "tile" + (p.n === G.n ? " on" : "") + (ready ? "" : " later");
      b.innerHTML = `<b>Part ${p.n}</b><span>${p.title}</span><i>${ready ? "about " + p.len + " s" : "next"}</i>`; b.disabled = !ready; b.onclick = () => load(p.n); el.appendChild(b); } }
  function chips(){ const el = $("chips"), P = G.part; el.innerHTML = "";
    for (const s of P.shots){ const b = document.createElement("button"); b.className = "chip"; b.style.flex = (s.t1 - s.t0) + " 1 0"; b.title = s.label; b.dataset.id = s.id;
      b.innerHTML = `<b>${s.id.replace("_", " ")}</b><span>${s.size || ""}</span>`; b.onclick = () => seek(s.t0 + .001); el.appendChild(b); } }

  /* ---------- load a part ---------- */
  function load(n){ if (!EP.PARTS[n]) return; G.n = n;
    if (G.part && G.part.dispose) G.part.dispose();
    auAll(); G.part = EP.PARTS[n](ctx); if (G.part.sounds) auLoad(G.part.sounds); $("ptitle").textContent = `Part ${n}`;
    const nx = EP.INFO.find(p => p.n === n + 1); if ($("endnext")) $("endnext").textContent = nx ? `Part ${nx.n}, ${nx.title}, is ${EP.PARTS[nx.n] ? "ready" : "next"}.` : "That's the end of Episode 1.";
    if ($("endcard").firstChild) $("endcard").firstChild.textContent = `END OF PART ${n}`; $("psub").textContent = G.part.title;
    $("scrub").max = G.part.dur; shelf(); chips(); seek(0); }

  /* ---------- time ---------- */
  function seek(t){ G.t = Math.max(0, Math.min(G.part.dur, t)); G.snap = true; AU.epoch++; G.ended = false; $("endcard").hidden = true; }
  function play(on){ G.playing = on ?? !G.playing; if (G.playing){ const c = auCtx(); if (c && c.state !== "running") c.resume(); } else auAll(); if (G.playing && G.t >= G.part.dur - .01) seek(0); $("play").textContent = G.playing ? "Pause" : "Play"; $("play").setAttribute("aria-pressed", G.playing); G.last = performance.now(); }
  const fmt = t => { const s = Math.max(0, t); return Math.floor(s/60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") + "." + Math.floor((s % 1)*10); };

  /* ---------- overlays: captions, sound cue marks, title cards ---------- */
  function overlays(){ const P = G.part, t = G.t;
    const cap = P.captions.find(c => t >= c.t0 && t < c.t1), ce = $("cap");
    if (G.caps && cap){ const k = Math.min(1, (t - cap.t0)/.18, (cap.t1 - t)/.18); ce.style.opacity = k; if (ce.dataset.k !== cap.line){ ce.dataset.k = cap.line; ce.innerHTML = (cap.who ? `<small>${cap.who}</small>` : "") + `<span>${cap.line}</span>`; } }
    else ce.style.opacity = 0;
    const cu = $("cues"); if (G.cues && !G.clean){ const on = P.cues.filter(c => t >= c.t && t < c.t + (c.hold || 2.4)); const key = on.map(c => c.id).join(",");
      if (cu.dataset.k !== key){ cu.dataset.k = key; cu.innerHTML = on.map(c => `<span class="cue">${c.label}<em>${c.id}</em></span>`).join(""); } } else if (cu.dataset.k !== ""){ cu.dataset.k = ""; cu.innerHTML = ""; }
    const card = P.cards.find(c => t >= c.t0 && t < c.t1), fe = $("card");
    if (card){ const k = Math.min(1, (t - card.t0)/(card.fin || .5), (card.t1 - t)/(card.fout || .6)); fe.style.opacity = Math.max(0, k); if (fe.dataset.k !== card.id){ fe.dataset.k = card.id; fe.className = "card " + (card.cls || ""); fe.innerHTML = card.html; } }
    else fe.style.opacity = 0;
    $("fade").style.opacity = P.black ? P.black(t) : 0;
    const shot = P.shots.find(s => t >= s.t0 && t < s.t1) || P.shots[P.shots.length - 1];
    if ($("chips").dataset.on !== shot.id){ $("chips").dataset.on = shot.id; for (const b of $("chips").children) b.classList.toggle("on", b.dataset.id === shot.id); $("shotinfo").textContent = shot.label; }
    $("tag").textContent = shot.id.replace("_", " ") + "  " + (shot.size || "") + " " + (shot.mm ? shot.mm + " mm" : "");
    $("time").textContent = fmt(t) + " / " + fmt(P.dur);
    if (document.activeElement !== $("scrub")) $("scrub").value = t;
    const pr = $("prog"); pr.style.width = (t/P.dur*100) + "%";
  }

  /* ---------- the frame loop ---------- */
  function frame(){ requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(.1, (now - G.last)/1000); G.last = now;
    if (!G.part) return;
    if (G.playing){ G.t += dt; if (G.t >= G.part.dur){ G.t = G.part.dur; G.playing = false; G.ended = true; $("play").textContent = "Play"; $("endcard").hidden = false; } }
    const shotNow = G.part.shots.find(s => G.t >= s.t0 && G.t < s.t1); if (shotNow && shotNow !== G.shot){ G.shot = shotNow; G.snap = true; }
    try { G.part.apply(G.t, G.playing ? dt : 0, G.snap); } catch (e) { console.error(e); }
    G.snap = false; overlays(); auTick();
    if (POST && POST.lens){ POST.lens.uniforms.uTime.value = G.t; } if (POST && POST.grade) POST.grade.uniforms.uTime.value = G.t;
    if (POST && !G.lite){ DOF.fit(); POST.render(); } else renderer.render(scene, cam);
  }

  /* ---------- controls ---------- */
  function wire(){
    $("play").onclick = () => play(); $("back").onclick = () => seek(0);
    $("scrub").oninput = e => { seek(+e.target.value); };
    const tog = (id, k, fn) => { const b = $(id); const set = () => { b.classList.toggle("on", !!G[k]); b.setAttribute("aria-pressed", !!G[k]); }; b.onclick = () => { G[k] = !G[k]; set(); fn && fn(); }; set(); };
    const bs = $("bsound"), pick = $("pickaudio");
    if (bs){ const set = () => { bs.textContent = AU.off ? "Add sound" : "Sound"; bs.title = AU.off ? "Pick the ep01 audio folder (ASSESTS-MAX audio/ep01) from this device to hear the voices and effects" : "Voices and sound effects. M to switch"; bs.classList.toggle("on", AU.on && !AU.off); bs.setAttribute("aria-pressed", AU.on && !AU.off); };
      bs.onclick = () => { if (AU.off){ if (pick) pick.click(); return; } AU.on = !AU.on; if (AU.on){ const c = auCtx(); if (c) c.resume(); } else auAll(); set(); }; set();
      if (pick) pick.onchange = () => { const n = auPick(pick.files); if (n){ const c = auCtx(); if (c) c.resume(); } bs.title = n ? n + " sound files from this device" : "No vo/ or sfx/ files in that folder"; set(); pick.value = ""; }; }
    tog("bcaps", "caps"); tog("bcues", "cues"); tog("bclean", "clean", clean); tog("blite", "lite", () => { layout(); });
    $("again").onclick = () => { seek(0); play(true); };
    addEventListener("keydown", e => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== "range") return; const P = G.part; if (!P) return;
      const k = e.key.toLowerCase(), shots = P.shots, i = shots.findIndex(s => G.t >= s.t0 && G.t < s.t1);
      if (k === " "){ e.preventDefault(); play(); } else if (k === "arrowleft"){ seek(G.t - 1); } else if (k === "arrowright"){ seek(G.t + 1); }
      else if (k === ","){ seek(G.t - 1/24); } else if (k === "."){ seek(G.t + 1/24); }
      else if (k === "["){ seek(shots[Math.max(0, (i < 0 ? shots.length : i) - 1)].t0 + .001); } else if (k === "]"){ const s = shots[Math.min(shots.length - 1, i + 1)]; seek(s.t0 + .001); }
      else if (k === "m"){ if ($("bsound")) $("bsound").click(); } else if (k === "c") $("bcaps").click(); else if (k === "s") $("bcues").click(); else if (k === "h" || (k === "escape" && G.clean)) $("bclean").click(); else if (k === "l") $("blite").click(); else if (k === "home") seek(0); });
    stage.addEventListener("click", () => { if (G.clean) play(); });
  }
  function clean(){ document.body.classList.toggle("clean", G.clean); layout(); }

  function start(){
    layout(); POST = TK.post(renderer, scene, cam, { quality: "high" }); if (POST && POST.grade){ const R = POST.grade.uniforms; R.uVig.value = .42; R.uGrain.value = .03; R.uCon.value = .12; R.uSat.value = 1.02; R.uShadowT.value.set(-.01, .0, .025); R.uHighT.value.set(.02, .01, -.01); }
    if (POST && POST.bloom){ POST.bloom.strength = .55; POST.bloom.radius = .5; POST.bloom.threshold = .82; }
    if (POST && POST.grade) GRADE0 = { con: POST.grade.uniforms.uCon.value, sat: POST.grade.uniforms.uSat.value, vig: POST.grade.uniforms.uVig.value, sh: POST.grade.uniforms.uShadowT.value.clone(), hi: POST.grade.uniforms.uHighT.value.clone(), lift: POST.grade.uniforms.uLift.value.clone() };
    layout(); wire(); document.body.classList.toggle("clean", G.clean);
    $("loading").hidden = true;
    load(1); requestAnimationFrame(frame);
  }
  return { start, G, ctx, seek, play, load, layout, dof, grade, get post(){ return POST; }, get dofInfo(){ return DOF.pass ? { on: DOF.pass.enabled, focus: +DOF.want[0].toFixed(2) } : null; } };
})();
