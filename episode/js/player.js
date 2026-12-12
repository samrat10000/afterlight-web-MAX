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
  { n: 1, title: "The Butcher of Lantern Crossing", len: 60 }, { n: 2, title: "Dims carry", len: 60 }, { n: 3, title: "Starlight", len: 54 },
  { n: 4, title: "The last train", len: 55 }, { n: 5, title: "Bait", len: 55 }, { n: 6, title: "Chosen", len: 50 }, { n: 7, title: "My turn", len: 60 }];
/* sounds made in the page (src "gen/<name>"): fn(audioContext) -> AudioBuffer. No file needed, so they also work in the MP4 export */
EP.GEN = EP.GEN || {};
/* a level-crossing bell: one struck bell about twice a second with a short ring from the street. The tails wrap round, so it loops without a seam */
EP.GEN.xbell = c => { const sr = c.sampleRate, per = .5, n = 8, L = Math.round(per*n*sr), b = c.createBuffer(1, L, sr), d = b.getChannelData(0), f0 = 760;
  const part = [[1, 1, .5], [2.0, .42, .3], [2.76, .32, .2], [4.07, .18, .12], [5.4, .11, .08], [8.93, .05, .05]]; // ratio, level, decay (s)
  const dry = new Float32Array(L); let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647*2 - 1;
  for (let k = 0; k < n; k++){ const at = Math.round(k*per*sr), f = f0*(1 + (k % 2 ? -.004 : .004)), a = .92 + .08*Math.sin(k*1.7);
    for (let j = 0; j < L; j++){ const u = j/sr; let v = 0; for (const [r, g, tau] of part) v += g*Math.exp(-u/tau)*Math.sin(2*Math.PI*f*r*u);
      v += .5*rnd()*Math.exp(-u/.004); dry[(at + j) % L] += a*v; } }
  const taps = [[.031, .3], [.047, .24], [.071, .17], [.113, .11], [.167, .07], [.233, .04]];
  for (let j = 0; j < L; j++){ let v = dry[j]; for (const [dt, g] of taps) v += g*dry[(j - Math.round(dt*sr) + L) % L]; d[j] = v; }
  let pk = 0; for (let j = 0; j < L; j++) pk = Math.max(pk, Math.abs(d[j])); for (let j = 0; j < L; j++) d[j] *= .8/pk; return b; };
/* a phone buzzing on a hard surface: two pulses of a small vibration motor (spin-up, hum and the clack of the case) */
EP.GEN.buzz = c => { const sr = c.sampleRate, L = Math.round(1.05*sr), b = c.createBuffer(1, L, sr), d = b.getChannelData(0), pulses = [[0, .36], [.55, .91]];
  for (const [p0, p1] of pulses){ let ph = 0; for (let j = Math.round(p0*sr); j < Math.min(L, Math.round((p1 + .06)*sr)); j++){ const u = j/sr - p0, f = 168*(1 - .18*Math.exp(-u/.045));
      ph += 2*Math.PI*f/sr; const env = Math.min(1, u/.025)*(j/sr < p1 ? 1 : Math.exp(-(j/sr - p1)/.018)); let v = 0; for (let h = 1; h <= 9; h++) v += Math.sin(h*ph + h*.7)/Math.pow(h, 1.15);
      const cu = (ph % (2*Math.PI))/(2*Math.PI*f); // seconds since this turn of the motor began: the case clacks once a turn v += .45*Math.exp(-cu/.0016)*Math.sin(2*Math.PI*2350*cu);
      d[j] += .5*env*v; } }
  let pk = 0; for (let j = 0; j < L; j++) pk = Math.max(pk, Math.abs(d[j])); for (let j = 0; j < L; j++) d[j] *= .75/pk; return b; };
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
     loop, lp, o (seconds into the file to start from) }], src as "vo/A01_v2.mp3" or "sfx/rain" (the extension is added: .wav in the repo, .mp3 in the published copy).
     Buffers are decoded once; while playing, each sound runs from the right offset, so scrubbing and shot jumps stay in sync ---------- */
  const AU = { ctx: null, master: null, buf: {}, live: new Map(), epoch: 0, on: window.AUDIO_BASE !== null, off: window.AUDIO_BASE === null }; // AUDIO_BASE null: this copy carries no audio
  /* AUDIO_MADE: the page makes its own music and effects (EP.GEN), so a copy with no sound files still plays those; the file sounds (the narration) wait for "Add narration" */
  AU.made = window.AUDIO_BASE === null && window.AUDIO_MADE === true; if (AU.made){ AU.on = true; AU.off = false; AU.nofiles = true; }
  AU.genQ = []; // page-made sounds still to make: one per tick, so the page stays responsive while the score is built
  /* AU.local: File objects the viewer picked from their own device ("Add sound" on a copy without audio), keyed "vo/A01_v2" / "sfx/rain" */
  AU.local = null; const auKey = src => src.replace(/\.[a-z0-9]+$/i, "");
  const auURL = src => AU.local ? AU.local[auKey(src)] : (window.AUDIO_BASE || "audio/") + src + (/\.[a-z0-9]+$/.test(src) ? "" : (window.AUDIO_SFX || ".mp3"));
  function auPick(files){ const m = {}; let n = 0; for (const f of files){ if (!/\.(mp3|wav|ogg|m4a)$/i.test(f.name)) continue; const path = (f.webkitRelativePath || f.name).split("/"), dir = path.length > 1 ? path[path.length - 2] : (/^[AGKS]\d\d/.test(f.name) ? "vo" : "sfx");
      const base = f.name.replace(/\.[a-z0-9]+$/i, ""); if (path.length < 2){ for (const d of ["vo", "sfx", "tr"]) if (!m[d + "/" + base]) m[d + "/" + base] = f; n++; continue; } // loose files: any folder
      if (dir !== "vo" && dir !== "sfx" && dir !== "tr") continue; m[dir + "/" + base] = f; n++; }
    if (!n) return 0; AU.local = m; AU.off = false; AU.on = true; AU.nofiles = false; for (const k in AU.buf) if (!/^gen\//.test(k)) delete AU.buf[k]; auAll(); if (G.part && G.part.sounds) auLoad(G.part.sounds); return n; }
  function auCtx(){ if (AU.off) return null; if (AU.ctx) return AU.ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AU.ctx = new C(); AU.master = AU.ctx.createGain(); AU.master.gain.value = .85; AU.master.connect(auLimit(AU.ctx)); return AU.ctx; }
  /* a limiter after the master level, so stacked hits never go past full scale (live and in the MP4) */
  function auLimit(c){ const l = c.createDynamicsCompressor(); l.threshold.value = -2; l.knee.value = 0; l.ratio.value = 20; l.attack.value = .002; l.release.value = .2; l.connect(c.destination); return l; }
  AU.bad = new Set(); // sounds that could not load (the MP4 export says which)
  function auLoad(list){ const c = auCtx(); if (!c) return; for (const s of list){ if (AU.buf[s.src] !== undefined) continue;
      if (/^gen\//.test(s.src)){ const fn = EP.GEN[s.src.slice(4)]; if (!fn){ AU.buf[s.src] = null; AU.bad.add(s.src); continue; } AU.buf[s.src] = null; AU.genQ.push([s.src, fn, c]); if (AU.genQ.length === 1) setTimeout(auGen, 0); continue; }
      if (AU.nofiles) continue; // no sound files in this copy yet
      const u = auURL(s.src); if (!u) continue; AU.buf[s.src] = null;
      (AU.local ? u.arrayBuffer() : fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(d => { AU.buf[s.src] = d; }).catch(e => { console.warn("sound", s.src, e); AU.bad.add(s.src); }); } }
  function auGen(){ const q = AU.genQ.shift(); if (!q) return; const [src, fn, c] = q, next = () => { if (AU.genQ.length) setTimeout(auGen, 0); }, bad = e => { console.warn("sound", src, e); AU.bad.add(src); };
    try { const r = fn(c); if (r && r.then){ r.then(b => { AU.buf[src] = b; }, bad).then(next); return; } AU.buf[src] = r; } catch (e) { bad(e); } next(); } // a maker may return a buffer or a promise of one
  /* the filters a sound goes through on its way to its level: lp (low-pass, heard through glass or a wall), hp (high-pass, a small speaker) */
  function auChain(c, n, s, g){ let at = n; for (const [k, type] of [["hp", "highpass"], ["lp", "lowpass"]]) if (s[k]){ const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = s[k]; if (s.q) fl.Q.value = s.q; at.connect(fl); at = fl; } at.connect(g); }
  function auStop(k){ const v = AU.live.get(k); if (!v) return; try { v.n.stop(); } catch (e) {} v.n.disconnect(); v.g.disconnect(); AU.live.delete(k); }
  function auAll(){ for (const k of [...AU.live.keys()]) auStop(k); }
  function auTick(){ const P = G.part, c = AU.ctx; if (!P || !P.sounds || !c) return; const t = G.t, run = G.playing && AU.on && c.state === "running";
    P.sounds.forEach((s, i) => { const b = AU.buf[s.src], t1 = s.t1 ?? (b ? s.t0 + b.duration - (s.o || 0) : s.t0 + .01), want = run && b && t >= s.t0 && t < t1, v = AU.live.get(i);
      const vol = typeof s.vol === "function" ? s.vol(t) : (s.vol ?? 1);
      if (!want){ if (v) auStop(i); return; }
      const off = s.loop ? (t - s.t0) % b.duration : (s.o || 0) + t - s.t0; // o: start this many seconds into the file
      if (v){ const at = s.loop ? ((c.currentTime - v.c0) + v.o0) % b.duration : (c.currentTime - v.c0) + v.o0; if (v.ep === AU.epoch && Math.abs(at - off) < .3){ v.g.gain.setTargetAtTime(vol, c.currentTime, .06); return; } auStop(i); }
      const n = c.createBufferSource(), g = c.createGain(); n.buffer = b; n.loop = !!s.loop; g.gain.value = vol; auChain(c, n, s, g); g.connect(AU.master); // lp: heard through glass or a TV speaker; hp: a phone speaker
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
  function frame(){ requestAnimationFrame(frame); if (XP.on) return; // the MP4 export drives the picture itself
    const now = performance.now(), dt = Math.min(.1, (now - G.last)/1000); G.last = now;
    if (!G.part) return;
    if (G.playing){ G.t += dt; if (G.t >= G.part.dur){ G.t = G.part.dur; G.playing = false; G.ended = true; $("play").textContent = "Play"; $("endcard").hidden = false; } }
    const shotNow = G.part.shots.find(s => G.t >= s.t0 && G.t < s.t1); if (shotNow && shotNow !== G.shot){ G.shot = shotNow; G.snap = true; }
    try { G.part.apply(G.t, G.playing ? dt : 0, G.snap); } catch (e) { console.error(e); }
    G.snap = false; overlays(); auTick();
    if (POST && POST.lens){ POST.lens.uniforms.uTime.value = G.t; } if (POST && POST.grade) POST.grade.uniforms.uTime.value = G.t;
    if (POST && !G.lite){ DOF.fit(); POST.render(); } else renderer.render(scene, cam);
  }


  /* ---------- save as video: a smooth MP4 made frame by frame (WebCodecs + mp4-muxer), not a screen recording.
     Every frame is posed at exactly t = i/fps (apply(t) is a pure function of t), drawn at 1080x1920 (or twice that and scaled down),
     the page's caption, title card and fade are drawn on top, and the sound is mixed offline from the same sound list ---------- */
  const XP = { on: false, stop: false };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  /* draw the text of the live overlays (#card, #cap) and the fade onto the export frame, at the page's own fonts, colours and places */
  function xpShadows(v){ if (!v || v === "none") return []; const out = []; let depth = 0, cur = "";
    for (const ch of v){ if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && !depth){ out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim());
    return out.map(x => { const col = (x.match(/rgba?\([^)]*\)|#[0-9a-f]+/i) || ["rgba(0,0,0,.8)"])[0], n = x.replace(col, "").trim().split(/\s+/).map(parseFloat); return { col, x: n[0] || 0, y: n[1] || 0, blur: n[2] || 0 }; }); }
  function xpText(c, el, sr, K, alpha){
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").replace(/\s+/g, " ").trim(), cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.display === "none" || cs.visibility === "hidden") return;
    const a = alpha*(+cs.opacity || 1), x = (r.left - sr.left)*K, y = (r.top - sr.top)*K, w = r.width*K, h = r.height*K;
    const bg = cs.backgroundColor; if (bg && bg !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(bg)){ const rad = (parseFloat(cs.borderTopLeftRadius) || 0)*K;
      c.save(); c.globalAlpha = a; c.fillStyle = bg; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, rad); else c.rect(x, y, w, h); c.fill(); c.restore(); }
    for (const ch of el.children) xpText(c, ch, sr, K, a);
    if (!own) return;
    const fs = parseFloat(cs.fontSize)*K, pl = (parseFloat(cs.paddingLeft) || 0)*K, pr = (parseFloat(cs.paddingRight) || 0)*K, pt = (parseFloat(cs.paddingTop) || 0)*K, pb = (parseFloat(cs.paddingBottom) || 0)*K;
    const lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize)*1.25)*K, cw = w - pl - pr, text = cs.textTransform === "uppercase" ? own.toUpperCase() : own;
    c.save(); c.globalAlpha = a; c.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`; c.fillStyle = cs.color; c.textBaseline = "middle";
    if ("letterSpacing" in c) c.letterSpacing = ((parseFloat(cs.letterSpacing) || 0)*K) + "px";
    const lines = []; let cur = ""; for (const word of text.split(" ")){ const tr = cur ? cur + " " + word : word; if (cur && c.measureText(tr).width > cw + 1){ lines.push(cur); cur = word; } else cur = tr; } if (cur) lines.push(cur);
    const top = y + pt + (h - pt - pb - lines.length*lh)/2, sh = xpShadows(cs.textShadow);
    lines.forEach((ln, i) => { const lw = c.measureText(ln).width, lx = cs.textAlign === "center" ? x + pl + (cw - lw)/2 : cs.textAlign === "right" || cs.textAlign === "end" ? x + w - pr - lw : x + pl, ly = top + lh*(i + .5);
      for (const s of sh){ c.shadowColor = s.col; c.shadowOffsetX = s.x*K; c.shadowOffsetY = s.y*K; c.shadowBlur = s.blur*K; c.fillText(ln, lx, ly); }
      c.shadowColor = "transparent"; c.fillText(ln, lx, ly); });
    c.restore(); }
  function xpOverlay(c){ const sr = stage.getBoundingClientRect(), K = c.canvas.height/sr.height;
    for (const id of ["card", "cap"]){ const el = $(id), a = +el.style.opacity || 0; if (a > .001) for (const ch of el.children) xpText(c, ch, sr, K, a); }
    const f = +$("fade").style.opacity || 0; if (f > .001){ c.save(); c.globalAlpha = Math.min(1, f); c.fillStyle = "#000"; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); } }
  /* the part's whole sound list mixed offline, the same way the player plays it (start, end, file offset, loop, level over time, low-pass) */
  async function xpAudio(P, say){ const c = auCtx(); if (!c || !P.sounds || !P.sounds.length || !window.OfflineAudioContext) return null; auLoad(P.sounds);
    const w0 = performance.now(); while (P.sounds.some(s => AU.buf[s.src] === null && !AU.bad.has(s.src)) && performance.now() - w0 < 30000){ say("Loading the sound…"); await sleep(150); }
    const SR = 48000, oc = new OfflineAudioContext(2, Math.ceil(P.dur*SR), SR), m = oc.createGain(); m.gain.value = AU.master ? AU.master.gain.value : .85; m.connect(auLimit(oc));
    const missing = [];
    for (const s of P.sounds){ const b = AU.buf[s.src]; if (!b){ if (!(AU.nofiles && !/^gen\//.test(s.src))) missing.push(s.src); continue; } const o = s.loop ? 0 : (s.o || 0), t1 = Math.min(P.dur, s.t1 ?? (s.t0 + b.duration - o)); if (t1 <= s.t0) continue;
      const n = oc.createBufferSource(), g = oc.createGain(); n.buffer = b; n.loop = !!s.loop;
      if (typeof s.vol === "function"){ const N = Math.max(2, Math.ceil((t1 - s.t0)*200)), cv = new Float32Array(N); for (let k = 0; k < N; k++) cv[k] = Math.max(0, s.vol(s.t0 + (t1 - s.t0)*k/(N - 1)) || 0);
        g.gain.value = cv[0]; g.gain.setValueCurveAtTime(cv, s.t0, t1 - s.t0); } else g.gain.value = s.vol ?? 1;
      auChain(oc, n, s, g); g.connect(m);
      n.start(s.t0, o); n.stop(t1); }
    say("Mixing the sound…"); return { buf: await oc.startRendering(), missing: [...new Set(missing)] }; }
  async function xpPick(list, test){ for (const x of list){ try { const r = await test(x); if (r && r.supported) return x; } catch (e) {} } return null; }
  /* opts: { fps 30|60, ss 1|2 (2 = drawn at 2160x3840 and scaled down), say(msg, frac) }. Resolves with { blob, name, missing } */
  async function exportVideo(o = {}){ const P = G.part, say = o.say || (() => {}); if (!P || XP.on) return null;
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error("This browser can't make video files. Use desktop Chrome or Edge.");
    if (!window.Mp4Muxer) throw new Error("The video writer didn't load. Check the connection and reload the page.");
    const fps = o.fps || 30, ss = o.ss || 1, W = 1080, H = 1920, N = Math.round(P.dur*fps);
    const vcfg = await xpPick(["avc1.640033", "avc1.4d0033", "avc1.640034", "avc1.42003e"].map(codec => ({ codec, width: W, height: H, bitrate: fps > 30 ? 24e6 : 16e6, framerate: fps, avc: { format: "avc" } })), x => VideoEncoder.isConfigSupported(x));
    if (!vcfg) throw new Error("This browser can't write H.264 video. Use desktop Chrome or Edge.");
    play(false); XP.on = true; XP.stop = false;
    const keep = { pr: renderer.getPixelRatio(), lite: G.lite, t: G.t };
    try {
      const au = AU.off ? null : await xpAudio(P, say);
      const acfg = au && window.AudioEncoder ? await xpPick([{ mux: "aac", cfg: { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 } }, { mux: "opus", cfg: { codec: "opus", sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 } }], x => AudioEncoder.isConfigSupported(x.cfg)) : null;
      const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: "avc", width: W, height: H, frameRate: fps },
        audio: acfg ? { codec: acfg.mux, numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: "in-memory", firstTimestampBehavior: "offset" });
      let err = null;
      if (acfg){ say("Writing the sound…", 0); const ae = new AudioEncoder({ output: (ch, m) => muxer.addAudioChunk(ch, m), error: e => { err = e; } }); ae.configure(acfg.cfg);
        const B = au.buf, L = B.length, c0 = B.getChannelData(0), c1 = B.numberOfChannels > 1 ? B.getChannelData(1) : c0, F = 4096;
        for (let p = 0; p < L; p += F){ const n = Math.min(F, L - p), d = new Float32Array(n*2); d.set(c0.subarray(p, p + n), 0); d.set(c1.subarray(p, p + n), n);
          const ad = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(p*1e6/48000), data: d }); ae.encode(ad); ad.close(); }
        await ae.flush(); ae.close(); }
      const ve = new VideoEncoder({ output: (ch, m) => muxer.addVideoChunk(ch, m), error: e => { err = e; } }); ve.configure(vcfg);
      G.lite = false; renderer.setPixelRatio(1); renderer.setSize(W*ss, H*ss, false); cam.aspect = 9/16; cam.updateProjectionMatrix();
      if (POST && POST.comp && POST.comp.setPixelRatio) POST.comp.setPixelRatio(1); if (POST) POST.setSize(W*ss, H*ss);
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c2 = cv.getContext("2d", { alpha: false }); c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = "high";
      let shot = null, t0 = performance.now();
      for (let i = 0; i < N; i++){ if (XP.stop) throw new Error("stopped"); if (err) throw err;
        const t = i/fps, s = P.shots.find(x => t >= x.t0 && t < x.t1) || shot, snap = i === 0 || s !== shot; shot = s; G.shot = s; G.t = t;
        P.apply(t, i ? 1/fps : 0, snap); overlays();
        if (POST && POST.lens) POST.lens.uniforms.uTime.value = t; if (POST && POST.grade) POST.grade.uniforms.uTime.value = t;
        if (POST){ DOF.fit(); POST.render(); } else renderer.render(scene, cam);
        c2.drawImage(canvas, 0, 0, W, H); xpOverlay(c2);
        const vf = new VideoFrame(cv, { timestamp: Math.round(i*1e6/fps), duration: Math.round(1e6/fps) }); ve.encode(vf, { keyFrame: i % (fps*2) === 0 }); vf.close();
        while (ve.encodeQueueSize > 4) await sleep(2);
        if (i % 2 === 0){ const el = (performance.now() - t0)/1000, left = el/(i + 1)*(N - i - 1); say(`Frame ${i + 1} of ${N}` + (i > 20 ? ` · about ${Math.ceil(left/60)} min left` : ""), (i + 1)/N); await sleep(0); } }
      say("Finishing the file…", 1); await ve.flush(); ve.close(); if (err) throw err; muxer.finalize();
      const name = `afterlight-${(P.title || "part").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-1080x1920-${fps}fps.mp4`;
      return { blob: new Blob([muxer.target.buffer], { type: "video/mp4" }), name, missing: au ? au.missing : [], audio: acfg ? acfg.mux : (AU.off ? "none (this copy has no sound)" : "none") };
    } finally {
      // shrink the post chain back to the page size before it takes the screen's pixel ratio again, so it never allocates the export size times that ratio
      XP.on = false; G.lite = keep.lite; renderer.setPixelRatio(keep.pr); if (POST && POST.comp){ POST.comp.setSize(G.W, G.H); if (POST.comp.setPixelRatio) POST.comp.setPixelRatio(keep.pr); } layout(); seek(keep.t); }
  }
  /* saving: inside claude.ai the page is sandboxed, so the file goes through the page's downloads capability (the viewer confirms it);
     anywhere else (the repo, a local server) a plain download link */
  let xpDL = null; const xpDownloads = () => xpDL || (xpDL = (window.claude && typeof window.claude.use === "function")
    ? Promise.race([window.claude.use("downloads").catch(() => null), sleep(6000).then(() => null)]) : Promise.resolve(null));
  async function xpSave(r, msg){ const d = await xpDownloads();
    if (d){ try { await d.save({ filename: r.name, data: r.blob }); msg.textContent = "Saved " + r.name + "."; } catch (e) { msg.textContent = e && e.code === "declined" ? "Not saved. Press Save again when you want it." : "This view can't save files" + (e && e.code ? " (" + e.code + ")" : "") + ". Open the page in Chrome on a computer and try again."; } return; }
    const url = URL.createObjectURL(r.blob), a = document.createElement("a"); a.href = url; a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); msg.textContent = "Saved " + r.name + " to your downloads."; }
  /* the small panel behind the "Save as video" button (E) */
  function xpPanel(){ if (!G.part) return; let el = $("xp");
    if (!el){ el = document.createElement("div"); el.id = "xp"; stage.appendChild(el);
      el.innerHTML = `<b>Save as video</b><p>Makes a smooth 1080×1920 MP4 frame by frame, with the sound mixed in. It runs slower than real time, so keep this tab open and in front.</p>
        <div class="xrow"><span>Frame rate</span><button data-fps="30" class="on">30 fps</button><button data-fps="60">60 fps</button></div>
        <div class="xrow"><span>Sharpness</span><button data-ss="2" class="on">Extra sharp</button><button data-ss="1">Normal</button></div>
        <p class="xcap"></p><div class="xbar"><i></i></div><p class="xmsg" aria-live="polite"></p>
        <div class="xrow"><button class="xgo">Make the MP4</button><button class="xclose">Close</button></div>`;
      el.querySelectorAll("[data-fps],[data-ss]").forEach(b => b.onclick = () => { const k = b.dataset.fps ? "fps" : "ss"; el.querySelectorAll(`[data-${k}]`).forEach(x => x.classList.toggle("on", x === b)); });
      el.querySelector(".xclose").onclick = () => { if (XP.on){ XP.stop = true; return; } el.hidden = true; };
      el.querySelector(".xgo").onclick = async () => { const go = el.querySelector(".xgo"), msg = el.querySelector(".xmsg"), bar = el.querySelector(".xbar i");
        const fps = +el.querySelector("[data-fps].on").dataset.fps, ss = +el.querySelector("[data-ss].on").dataset.ss;
        go.disabled = true; el.querySelector(".xclose").textContent = "Stop"; el.querySelectorAll("[data-fps],[data-ss]").forEach(b => b.disabled = true);
        const old = el.querySelector(".xsave"); if (old) old.remove();
        try { const r = await exportVideo({ fps, ss, say: (m, f) => { msg.textContent = m; if (f != null) bar.style.width = (f*100).toFixed(1) + "%"; } });
          if (r){ const b = document.createElement("button"); b.className = "xsave xgo"; b.textContent = `Save the MP4 (${(r.blob.size/1048576).toFixed(1)} MB)`;
            b.onclick = () => xpSave(r, msg); msg.textContent = "Done." + (r.missing.length ? ` These sounds were missing: ${r.missing.join(", ")}.` : "") + (AU.nofiles ? " The narration isn't in it yet: press Add narration first to include the voice." : "") + (r.audio === "opus" ? " This browser wrote the sound as Opus, which some apps don't play; Chrome or Edge on Windows or Mac writes AAC." : ""); msg.after(b); } }
        catch (e) { msg.textContent = /stopped/.test(e.message) ? "Stopped. Nothing was saved." : "It didn't work: " + e.message + (ss > 1 ? " Try Normal sharpness." : ""); console.error(e); }
        finally { go.disabled = false; el.querySelector(".xclose").textContent = "Close"; el.querySelectorAll("[data-fps],[data-ss]").forEach(b => b.disabled = false); } }; }
    xpDownloads(); el.querySelector(".xcap").textContent = G.caps ? "Captions are on, so they are drawn into the video. Turn Captions off first for a clean picture." : "Captions are off, so the video has none.";
    el.hidden = false; }

  /* ---------- controls ---------- */
  function wire(){
    $("play").onclick = () => play(); $("back").onclick = () => seek(0);
    $("scrub").oninput = e => { seek(+e.target.value); };
    const tog = (id, k, fn) => { const b = $(id); const set = () => { b.classList.toggle("on", !!G[k]); b.setAttribute("aria-pressed", !!G[k]); }; b.onclick = () => { G[k] = !G[k]; set(); fn && fn(); }; set(); };
    const bs = $("bsound"), pick = $("pickaudio");
    if (bs){ if (AU.made && pick && !$("bvoice")){ const bv = document.createElement("button"); bv.id = "bvoice"; bv.textContent = "Add narration"; bv.title = "The music and effects are made in the page. Pick the ep01 audio folder (ASSESTS-MAX audio/ep01) from this device to add the narrator's voice"; bv.onclick = () => pick.click(); bs.after(bv); }
      const set = () => { const bv = $("bvoice"); if (bv) bv.hidden = !AU.nofiles; bs.textContent = AU.off ? "Add sound" : "Sound"; bs.title = AU.off ? "Pick the ep01 audio folder (ASSESTS-MAX audio/ep01) from this device to hear the voices and effects" : "Voices and sound effects. M to switch"; bs.classList.toggle("on", AU.on && !AU.off); bs.setAttribute("aria-pressed", AU.on && !AU.off); };
      bs.onclick = () => { if (AU.off){ if (pick) pick.click(); return; } AU.on = !AU.on; if (AU.on){ const c = auCtx(); if (c) c.resume(); } else auAll(); set(); }; set();
      if (pick) pick.onchange = () => { const n = auPick(pick.files); if (n){ const c = auCtx(); if (c) c.resume(); } bs.title = n ? n + " sound files from this device" : "No vo/ or sfx/ files in that folder"; set(); pick.value = ""; }; }
    tog("bcaps", "caps"); tog("bcues", "cues"); tog("bclean", "clean", clean); tog("blite", "lite", () => { layout(); });
    $("again").onclick = () => { seek(0); play(true); };
    addEventListener("keydown", e => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== "range") return; const P = G.part; if (!P || XP.on) return;
      if (e.key.toLowerCase() === "e" && $("bexport")){ xpPanel(); return; }
      const k = e.key.toLowerCase(), shots = P.shots, i = shots.findIndex(s => G.t >= s.t0 && G.t < s.t1);
      if (k === " "){ e.preventDefault(); play(); } else if (k === "arrowleft"){ seek(G.t - 1); } else if (k === "arrowright"){ seek(G.t + 1); }
      else if (k === ","){ seek(G.t - 1/24); } else if (k === "."){ seek(G.t + 1/24); }
      else if (k === "["){ seek(shots[Math.max(0, (i < 0 ? shots.length : i) - 1)].t0 + .001); } else if (k === "]"){ const s = shots[Math.min(shots.length - 1, i + 1)]; seek(s.t0 + .001); }
      else if (k === "m"){ if ($("bsound")) $("bsound").click(); } else if (k === "c") $("bcaps").click(); else if (k === "s") $("bcues").click(); else if (k === "h" || (k === "escape" && G.clean)) $("bclean").click(); else if (k === "l") $("blite").click(); else if (k === "home") seek(0); });
    stage.addEventListener("click", e => { if (G.clean && !XP.on && !(e.target.closest && e.target.closest("#xp"))) play(); });
    if ($("bexport")) $("bexport").onclick = xpPanel;
  }
  function clean(){ document.body.classList.toggle("clean", G.clean); layout(); }

  function start(){
    layout(); POST = TK.post(renderer, scene, cam, { quality: "high" }); if (POST && POST.grade){ const R = POST.grade.uniforms; R.uVig.value = .42; R.uGrain.value = .03; R.uCon.value = .12; R.uSat.value = 1.02; R.uShadowT.value.set(-.01, .0, .025); R.uHighT.value.set(.02, .01, -.01); }
    if (POST && POST.bloom){ POST.bloom.strength = .55; POST.bloom.radius = .5; POST.bloom.threshold = .82; }
    if (POST && POST.grade) GRADE0 = { con: POST.grade.uniforms.uCon.value, sat: POST.grade.uniforms.uSat.value, vig: POST.grade.uniforms.uVig.value, sh: POST.grade.uniforms.uShadowT.value.clone(), hi: POST.grade.uniforms.uHighT.value.clone(), lift: POST.grade.uniforms.uLift.value.clone() };
    layout(); wire(); document.body.classList.toggle("clean", G.clean);
    $("loading").hidden = true;
    let hp = null; try { hp = /^#part([1-7])$/.exec(location.hash || ""); } catch (e) {} load(hp && EP.PARTS[+hp[1]] ? +hp[1] : 1); requestAnimationFrame(frame); // #part3 opens on Part 3
    if (typeof addEventListener === "function") addEventListener("hashchange", () => { const m = /^#part([1-7])$/.exec(location.hash || ""); if (m && EP.PARTS[+m[1]] && +m[1] !== G.n) load(+m[1]); });
  }
  return { start, G, ctx, seek, play, load, layout, dof, grade, exportVideo, get post(){ return POST; }, get dofInfo(){ return DOF.pass ? { on: DOF.pass.enabled, focus: +DOF.want[0].toFixed(2) } : null; } };
})();
