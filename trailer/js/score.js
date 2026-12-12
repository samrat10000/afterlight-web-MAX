/* ============================================================
   AFTERLIGHT trailer: the score and every sound effect, made in the page (no sound files).
   Each EP.GEN.<name>(audioContext) returns an AudioBuffer, used as src "gen/<name>" in the trailer's sound list.
   The copy published without sound files uses these; the narration still comes from the viewer's own files (Add sound).
   Everything is computed from seeded noise and maths, so every load sounds the same and the MP4 export matches the player.
   ============================================================ */
(() => {
const TAU = Math.PI*2, exp = Math.exp, sin = Math.sin, cos = Math.cos, pow = Math.pow, tanh = x => { const e = exp(2*x); return (e - 1)/(e + 1); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { const t = clamp((x - a)/(b - a), 0, 1); return t*t*(3 - 2*t); };
const rng = s => { s = (s >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0)/2147483648 - 1; }; // -1..1
const hz = m => 440*pow(2, (m - 69)/12); // MIDI note to frequency

/* ---------- the toolkit ---------- */
// RBJ biquads; tune() changes the coefficients and keeps the state, so a filter can sweep without clicks
function biq(type, f, q, sr, g){ const F = { x1: 0, x2: 0, y1: 0, y2: 0 }; tune(F, type, f, q, sr, g); return F; }
function tune(F, type, f, q, sr, g = 0){ f = clamp(f, 10, sr*.45); const w = TAU*f/sr, cs = cos(w), a = sin(w)/(2*q); let b0, b1, b2, a0, a1, a2;
  if (type === "lp"){ b0 = (1 - cs)/2; b1 = 1 - cs; b2 = b0; } else if (type === "hp"){ b0 = (1 + cs)/2; b1 = -(1 + cs); b2 = b0; }
  else if (type === "bp"){ b0 = a; b1 = 0; b2 = -a; }
  if (type === "pk"){ const A = pow(10, g/40); b0 = 1 + a*A; b1 = -2*cs; b2 = 1 - a*A; a0 = 1 + a/A; a1 = -2*cs; a2 = 1 - a/A; } else { a0 = 1 + a; a1 = -2*cs; a2 = 1 - a; }
  F.b0 = b0/a0; F.b1 = b1/a0; F.b2 = b2/a0; F.a1 = a1/a0; F.a2 = a2/a0; return F; }
const run = (F, x) => { const y = F.b0*x + F.b1*F.x1 + F.b2*F.x2 - F.a1*F.y1 - F.a2*F.y2; F.x2 = F.x1; F.x1 = x; F.y2 = F.y1; F.y1 = y; return y; };
// a band-limited sawtooth (polyBLEP): no fizz on the high notes
const blep = (t, dt) => t < dt ? (t /= dt, t + t - t*t - 1) : t > 1 - dt ? (t = (t - 1)/dt, t*t + t + t + 1) : 0;
function Saw(f, sr, ph = 0){ return { p: ph, dt: f/sr, next(){ const v = 2*this.p - 1 - blep(this.p, this.dt); this.p += this.dt; if (this.p >= 1) this.p -= 1; return v; } }; }
// a stereo bus: n samples a channel
const bus = (sr, secs) => { const n = Math.ceil(secs*sr); return { sr, n, L: new Float32Array(n), R: new Float32Array(n) }; };
const pan = (B, j, v, p) => { const a = (clamp(p, -1, 1) + 1)*Math.PI/4; B.L[j] += v*cos(a); B.R[j] += v*sin(a); }; // equal-power, p -1 left .. 1 right
// a stereo hall (Freeverb's combs and all-passes, scaled to the sample rate); returns the wet signal only
function hall(B, o = {}){ const { sr, n } = B, k = sr/44100, room = o.room ?? .86, damp = o.damp ?? .35, pre = Math.round((o.pre ?? .025)*sr), lo = o.lo ? biq("hp", o.lo, .7, sr) : null, loR = o.lo ? biq("hp", o.lo, .7, sr) : null;
  const W = bus(sr, n/sr), CT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], AT = [556, 441, 341, 225];
  [[B.L, W.L, 0, lo], [B.R, W.R, 23, loR]].forEach(([inp, out, sp, hpF]) => {
    const cb = CT.map(t => ({ b: new Float32Array(Math.max(1, Math.round((t + sp)*k))), i: 0, f: 0 })), ap = AT.map(t => ({ b: new Float32Array(Math.max(1, Math.round((t + sp)*k))), i: 0 }));
    for (let j = 0; j < n; j++){ let x = j >= pre ? (B.L[j - pre] + B.R[j - pre])*.5*.03 : 0; if (hpF) x = run(hpF, x); let y = 0;
      for (const c of cb){ const v = c.b[c.i]; c.f = v*(1 - damp) + c.f*damp; c.b[c.i] = x + c.f*room; if (++c.i >= c.b.length) c.i = 0; y += v; }
      for (const a of ap){ const v = a.b[a.i]; a.b[a.i] = y + v*.5; y = v - y; if (++a.i >= a.b.length) a.i = 0; }
      out[j] = y; } });
  return W; }
const mixIn = (A, B, g = 1) => { for (let j = 0; j < A.n; j++){ A.L[j] += B.L[j]*g; A.R[j] += B.R[j]*g; } return A; };
// into an AudioBuffer, scaled so the loudest sample sits at pk (or the loudest tenth of a second at rms, whichever is quieter)
function out(c, B, pk = .9, rms = 0){ dcb(B); let m = 0; for (let j = 0; j < B.n; j++) m = Math.max(m, Math.abs(B.L[j]), Math.abs(B.R[j])); let g = m ? pk/m : 1;
  if (rms){ const w = Math.max(1, Math.round(B.sr*.1)); let s = 0, r = 0; for (let j = 0; j < B.n; j++){ s += B.L[j]*B.L[j] + B.R[j]*B.R[j]; if (j >= w) s -= B.L[j - w]*B.L[j - w] + B.R[j - w]*B.R[j - w]; r = Math.max(r, s); } r = Math.sqrt(r/(2*w)); if (r) g = Math.min(g, rms/r); }
  const b = c.createBuffer(2, B.n, B.sr), L = b.getChannelData(0), R = b.getChannelData(1); for (let j = 0; j < B.n; j++){ L[j] = B.L[j]*g; R[j] = B.R[j]*g; } return b; }
// a loop: the last `x` seconds are faded into the first, so the buffer repeats without a seam
function loopify(B, x){ const sr = B.sr, m = Math.round(x*sr), n = B.n - m, A = bus(sr, n/sr);
  for (let j = 0; j < n; j++){ let l = B.L[j], r = B.R[j]; if (j < m){ const u = j/m, a = sin(u*Math.PI/2), b = cos(u*Math.PI/2); l = l*a + B.L[n + j]*b; r = r*a + B.R[n + j]*b; } A.L[j] = l; A.R[j] = r; } return A; }
// phone speakers drop almost everything under about 150 Hz, so the low hits also get its overtones: the sub is saturated and its 120-500 Hz
// harmonics mixed back in. The ear hears the missing low note from them (the "missing fundamental"), so a boom still lands on a phone
function bassHarm(B, g, drive = 5){ const { sr, n } = B; for (const ch of [B.L, B.R]){ const lo = biq("lp", 120, .7, sr), bp = biq("bp", 240, .6, sr), hp = biq("hp", 110, .7, sr);
    for (let j = 0; j < n; j++){ const y = run(lo, ch[j]); ch[j] += run(hp, run(bp, tanh(y*drive)))*g; } } return B; }
// a DC blocker (a one-pole high-pass near 10 Hz), so no sound leans off the centre line
function dcb(B){ const R = 1 - TAU*10/B.sr; for (const ch of [B.L, B.R]){ let x1 = 0, y1 = 0; for (let j = 0; j < B.n; j++){ const x = ch[j], y = x - x1 + R*y1; x1 = x; y1 = y; ch[j] = y; } } return B; }
// brown noise (a leaky sum of white): the body of rumbles and wind
const brown = rnd => { let v = 0; return () => (v = v*.996 + rnd()*.06); };

const G = EP.GEN = EP.GEN || {};

/* ---------- rain: a steady wash on the road, drops ticking on metal and glass close by, and drips off the barrier ---------- */
G.rain = c => { const sr = c.sampleRate, B = bus(sr, 8.6), rL = rng(11), rR = rng(29), rd = rng(5);
  const lpL = biq("lp", 5200, .6, sr), lpR = biq("lp", 5200, .6, sr), hpL = biq("hp", 260, .6, sr), hpR = biq("hp", 260, .6, sr), bodyL = biq("bp", 900, .5, sr), bodyR = biq("bp", 900, .5, sr);
  for (let j = 0; j < B.n; j++){ const a = rL(), b = rR(), slow = .85 + .15*sin(j/sr*.7) + .05*sin(j/sr*2.3);
    B.L[j] += (run(lpL, run(hpL, a))*.6 + run(bodyL, a)*.5)*slow; B.R[j] += (run(lpR, run(hpR, b))*.6 + run(bodyR, b)*.5)*slow; }
  // drops: thousands of tiny ticks, each a short ring at its own pitch, placed across the stereo field
  const nd = Math.round(8.6*260); for (let i = 0; i < nd; i++){ const at = Math.floor((rd()*.5 + .5)*B.n), f = 1800 + (rd()*.5 + .5)*5200, d = .0015 + (rd()*.5 + .5)*.004, g = .04 + pow(rd()*.5 + .5, 3)*.22, p = rd()*.9;
    const L = Math.min(B.n - at, Math.round(d*6*sr)); for (let j = 0; j < L; j++){ const u = j/sr; pan(B, at + j, g*exp(-u/d)*sin(TAU*f*u), p); } }
  // heavier drips off the barrier arm and the lamp hoods, near and to the sides
  for (let i = 0; i < 70; i++){ const at = Math.floor((rd()*.5 + .5)*B.n), f = 600 + (rd()*.5 + .5)*900, p = rd() < 0 ? -.7 : .7;
    const L = Math.min(B.n - at, Math.round(.05*sr)); for (let j = 0; j < L; j++){ const u = j/sr, fr = f*(1 + 2.2*exp(-u/.006)); pan(B, at + j, .35*exp(-u/.012)*sin(TAU*fr*u), p); } }
  return out(c, loopify(B, .6), .8, .16); };

/* ---------- thunder: the crack, a tearing crackle, then the long roll across the valley ---------- */
const thunder = (seed, far) => c => { const sr = c.sampleRate, D = far ? 6.5 : 7, B = bus(sr, D), r = rng(seed), rb = rng(seed + 9), rc = rng(seed + 31), b0 = brown(rb), b1 = brown(rc), bl = () => b0() + rb()*.05, bR = () => b1() + rc()*.05; // brown, with a little white for grit
  if (!far){ // the crack: a hard broadband tear in the first 60 ms
    const hp = biq("hp", 1200, .7, sr); for (let j = 0; j < Math.round(.12*sr); j++){ const u = j/sr, e = (u < .002 ? u/.002 : 1)*exp(-u/.03); pan(B, j, run(hp, r())*e*1.4, .1); }
    // the crackle: sparks thinning out over half a second
    for (let i = 0; i < 160; i++){ const at = Math.round(pow(i/160, 1.7)*.55*sr) + Math.round((r()*.5 + .5)*.01*sr), g = .6*(1 - i/160), p = r()*.6;
      for (let j = 0; j < Math.round(.004*sr) && at + j < B.n; j++) pan(B, at + j, g*r()*exp(-j/sr/.0012), p); } }
  // the roll: rolling bursts of low noise, each a little later and further off, sweeping a filter down
  const bursts = []; let t = far ? .25 : .08; for (let i = 0; i < 9; i++){ bursts.push([t, .35 + (r()*.5 + .5)*.9, (1 - i/10)*(.7 + .3*(r()*.5 + .5)), r()*.8]); t += .25 + (r()*.5 + .5)*.6; }
  const lpL = biq("lp", 600, .7, sr), lpR = biq("lp", 600, .7, sr), sub = biq("lp", 90, .8, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr; if (j % 64 === 0){ const fc = (far ? 380 : 900)*exp(-u/2.2) + 90; tune(lpL, "lp", fc, .7, sr); tune(lpR, "lp", fc*1.08, .7, sr); }
    let e = 0, p = 0; for (const [t0, w, g, pp] of bursts){ const x = (u - t0)/w; if (x > -1.5 && x < 4){ const k = x < 0 ? exp(-x*x*4) : exp(-x*.9); e += g*k; p += pp*g*k; } }
    const fade = 1 - sm(D - 1.2, D, u); const a = bl()*e*fade, b = bR()*e*fade;
    B.L[j] += run(lpL, a)*2.2 + run(sub, a)*.7; B.R[j] += run(lpR, b)*2.2; }
  bassHarm(B, .9);
  mixIn(B, hall(B, { room: .9, damp: .5, pre: .04 }), far ? 1.4 : .9);
  return out(c, B, .95, far ? .26 : .33); };
G.thunder = thunder(3, false); G.thunder2 = thunder(17, false); G.thunderFar = thunder(41, true);

/* ---------- boom: the trailer hit. A sub that drops, a hard transient, a low metal ring, a hall ---------- */
const boom = (big) => c => { const sr = c.sampleRate, B = bus(sr, big ? 5.5 : 4), r = rng(big ? 77 : 63), lp = biq("lp", 2400, .7, sr);
  let ph = 0; for (let j = 0; j < B.n; j++){ const u = j/sr, f = 30 + 52*exp(-u/.16); ph += TAU*f/sr; const e = (u < .004 ? u/.004 : 1)*exp(-u/(big ? 1.6 : 1.1));
    let v = sin(ph)*e*1.2 + run(lp, r())*exp(-u/.07)*.9;
    for (const [fr, g, d] of [[55, .35, 1.4], [112.6, .22, .9], [171.3, .14, .6], [233.9, .1, .45], [347, .05, .3]]) v += g*exp(-u/d)*sin(TAU*fr*u*(1 - .02*exp(-u/.2)));
    v = tanh(v*1.9)*.8; pan(B, j, v, 0); }
  bassHarm(B, 1.1, 6);
  if (big){ // the title: a wide low braam under the hit, opening and closing
    const sw = [hz(26), hz(38), hz(45), hz(50)].flatMap((f, i) => [Saw(f*1.003, sr, .1*i), Saw(f*.997, sr, .3 + .1*i)]), fl = biq("lp", 200, 1.2, sr), fr = biq("lp", 200, 1.2, sr);
    for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, .08, u)*exp(-u/1.9); if (j % 64 === 0){ const fc = 150 + 1300*sm(0, .25, u)*exp(-u/.9); tune(fl, "lp", fc, 1.2, sr); tune(fr, "lp", fc*1.1, 1.2, sr); }
      let a = 0, b = 0; sw.forEach((o, i) => { const v = o.next(); if (i % 2) b += v; else a += v; }); B.L[j] += tanh(run(fl, a)*.5)*e*.55; B.R[j] += tanh(run(fr, b)*.5)*e*.55; } }
  mixIn(B, hall(B, { room: .88, damp: .45, lo: 120 }), .9);
  return out(c, B, .95, .6); };
G.boom = boom(false); G.boomTitle = boom(true);

/* ---------- risers: air that rises and tightens into the next hit, with a tone climbing under it; dur = the gap to that hit ---------- */
const riser = (dur, seed) => c => { const sr = c.sampleRate, B = bus(sr, dur + .05), rL = rng(seed), rR = rng(seed + 1), bL = biq("bp", 300, 1.4, sr), bR = biq("bp", 300, 1.4, sr);
  const tones = [Saw(hz(50), sr), Saw(hz(57)*1.004, sr, .4), Saw(hz(62)*.996, sr, .7)], tl = biq("lp", 400, 1, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr, k = u/dur, e = pow(clamp(k, 0, 1), 2.2)*(u < dur ? 1 : exp(-(u - dur)/.004));
    if (j % 32 === 0){ const fc = 300*pow(28, clamp(k, 0, 1)); tune(bL, "bp", fc, 1.4, sr); tune(bR, "bp", fc*1.06, 1.4, sr); tune(tl, "lp", 300 + 5000*k*k, .9, sr); }
    const gl = pow(2, 2*k); let t = 0; tones.forEach(o => { t += o.next(); }); tones.forEach((o, i) => { o.dt = [hz(50), hz(57)*1.004, hz(62)*.996][i]*gl/sr; });
    const tone = run(tl, t)*.18*e; B.L[j] += run(bL, rL())*e*1.4 + tone; B.R[j] += run(bR, rR())*e*1.4 + tone; }
  mixIn(B, hall(B, { room: .8, damp: .3 }), .5);
  return out(c, B, .9, .3); };
G.riser = riser(1.535, 101); G.riser2 = riser(3.76, 211); // 12.99 -> 14.52 and 29.64 -> 33.4 (real seconds)

/* ---------- rumble: the rift tearing open over the tracks: the ground shakes, the air rips like cloth ---------- */
G.rumble = c => { const sr = c.sampleRate, B = bus(sr, 6), r = rng(301), bl = brown(r), br = brown(rng(302)), lp = biq("lp", 85, .9, sr), lp2 = biq("lp", 85, .9, sr), tear = biq("bp", 1400, 2.5, sr), tear2 = biq("bp", 2600, 3, sr);
  let ph = 0; for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, .4, u)*(1 - sm(3.5, 6, u)), shake = .7 + .3*sin(TAU*7.3*u)*sin(TAU*.9*u);
    ph += TAU*(31 + 4*sin(u*1.3))/sr; const sub = sin(ph)*.6*e;
    const rip = (run(tear, r()) + run(tear2, r())*.6)*pow(Math.abs(sin(TAU*13*u + 3*sin(u*5))), 6)*sm(.2, .6, u)*(1 - sm(1.8, 3.2, u));
    B.L[j] += (run(lp, bl())*5 + sub)*e*shake + rip*1.6; B.R[j] += (run(lp2, br())*5 + sub)*e*shake + rip*1.1; }
  bassHarm(B, 1.2, 6);
  mixIn(B, hall(B, { room: .85, damp: .5, lo: 200 }), .6);
  return out(c, B, .8, .25); };

/* ---------- engine: the hatchback's little four at a steady pull: firing pulses, intake hiss, exhaust burble. Loops on a whole number of firings ---------- */
G.engine = c => { const sr = c.sampleRate, ff = 56, D = 4.05, B = bus(sr, D), r = rng(401), lp = biq("lp", 900, .8, sr), ex = biq("lp", 260, 1.1, sr), ex2 = biq("lp", 260, 1.1, sr), hs = biq("bp", 2200, .9, sr);
  const cyl = [1, .86, .95, .9]; // each cylinder a little different: the pattern repeats every four firings, as a real engine's does
  for (let j = 0; j < B.n; j++){ const u = j/sr, ph = (u*ff) % 1, k = Math.floor(u*ff) % 4, g = cyl[k];
    const pulse = g*(exp(-ph*7)*sin(TAU*ph*2.5) + .35*exp(-ph*14)), noise = r()*(.25 + .75*exp(-ph*5));
    const body = run(lp, pulse*1.2 + noise*.15), burble = run(ex, pulse + noise*.4), b2 = run(ex2, pulse*.9 + noise*.5), hiss = run(hs, r())*(.5 + .5*exp(-ph*4))*.08;
    B.L[j] += tanh((body + burble*1.6)*1.4) + hiss; B.R[j] += tanh((body*.9 + b2*1.7)*1.4) + hiss*.8; }
  return out(c, loopify(dcb(B), .05), .8, .4); };

/* ---------- static: Kagari's old CRT: hiss, crackle, mains hum and the flyback whine ---------- */
G.static = c => { const sr = c.sampleRate, B = bus(sr, .9), r = rng(501), bp = biq("bp", 3000, .5, sr), bp2 = biq("bp", 3100, .5, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, .015, u)*(1 - sm(.6, .9, u)), crack = (r() > .985 ? r()*2.2 : 0);
    const whine = sr > 33000 ? .05*sin(TAU*15734*u) : 0, hum = .12*sin(TAU*60*u) + .06*sin(TAU*180*u);
    B.L[j] += (run(bp, r())*1.2 + crack + whine + hum)*e; B.R[j] += (run(bp2, r())*1.2 + crack*.7 + whine + hum)*e; }
  return out(c, B, .8, .16); };

/* ---------- pop-up lamps: two little motors whirr, then each lamp lands with a clunk, a hair apart, left and right ---------- */
G.popup = c => { const sr = c.sampleRate, B = bus(sr, 1), r = rng(601);
  [[-.6, 0, .43, 1], [.6, .03, .47, .97]].forEach(([p, t0, t1, det]) => { const mo = Saw(95*det, sr), bp = biq("bp", 1100, 1.4, sr), th = biq("lp", 320, 1, sr), cl = biq("bp", 3200, 4, sr);
    for (let j = Math.round(t0*sr); j < B.n; j++){ const u = j/sr - t0, run_ = u < t1 - t0, e = run_ ? sm(0, .04, u) : exp(-(u - (t1 - t0))/.02);
      mo.dt = (95 + 40*sm(0, .2, u))*det/sr; let v = run(bp, mo.next())*.5*e;
      const k = u - (t1 - t0); if (k >= 0){ v += run(th, r())*exp(-k/.03)*2.2 + run(cl, r())*exp(-k/.008)*1.2 + sin(TAU*140*k)*exp(-k/.05)*.6; }
      pan(B, j, v, p); } });
  mixIn(B, hall(B, { room: .4, damp: .6 }), .25);
  return out(c, B, .8, .17); };

/* ---------- the AFTERLIGHT motif: three glass-bell notes over a low D, in a big dark hall ---------- */
G.motif = c => { const sr = c.sampleRate, B = bus(sr, 4.5);
  [[0, 74, -.3], [.42, 81, .3], [.84, 77, 0], [1.6, 69, -.15]].forEach(([t0, m, p], i) => { const f = hz(m), at = Math.round(t0*sr);
    for (let j = 0; j + at < B.n; j++){ const u = j/sr, e = (u < .003 ? u/.003 : 1)*exp(-u/(i === 3 ? 1.6 : 1.1)), idx = 2.2*exp(-u/.35);
      const v = sin(TAU*f*u + idx*sin(TAU*f*3.5*u))*.6 + sin(TAU*f*2.01*u)*.15*exp(-u/.4) + sin(TAU*f*.5*u)*.12*exp(-u/1.5); pan(B, at + j, v*e*(i === 3 ? .6 : 1), p); } });
  let ph = 0; for (let j = 0; j < B.n; j++){ const u = j/sr; ph += TAU*hz(38)/sr; pan(B, j, sin(ph)*.25*sm(0, .3, u)*(1 - sm(2.5, 4.5, u)), 0); }
  mixIn(B, hall(B, { room: .92, damp: .25, pre: .03 }), 1.6);
  return out(c, B, .6, .36); };

/* ---------- the hook's train: three commuter cars at speed on the far track, right to left. The wheels clack over the rail joint by the
   crossing (two axles a bogie, two bogies a car), the body roars, the wind follows the tail, and the cab sounds its horn as it goes ---------- */
G.train = c => { const sr = c.sampleRate, B = bus(sr, 4.6), r = rng(701), bl = brown(r), br = brown(rng(702)), lpL = biq("lp", 700, .7, sr), lpR = biq("lp", 700, .7, sr), hiL = biq("bp", 2400, .6, sr), hiR = biq("bp", 2400, .6, sr), rbL = biq("bp", 420, .5, sr), rbR = biq("bp", 470, .5, sr);
  // the train as the trailer moves it: front car at x(t) = -19.8 - 15.2 t, cars 20.6 m apart, the joint by the camera at x = 2
  const v = 15.2, x0 = -19.8, joint = 2, axles = [];
  [[0, -1], [20.6, -1], [41.2, 1]].forEach(([off, s]) => { for (const zb of [-7.4, 7.4]) for (const dz of [-.9, .9]) axles.push(x0 + off + s*(zb + dz)); });
  const tail = x0 + 41.2 + 10.2, tEnd = (tail - joint)/v + .15; // the tail passes the camera about here
  for (const ax of axles){ const t0 = (ax - joint)/v; if (t0 < -.02 || t0 > 4.4) continue; const at = Math.round(Math.max(0, t0)*sr), g = .8 + .2*r(), p = clamp(.3 - t0*.25, -.8, .5), th = biq("lp", 260, 1.3, sr), mt = biq("bp", 1700, 2.5, sr);
    for (let j = 0; j < Math.round(.12*sr) && at + j < B.n; j++){ const u = j/sr, e = exp(-u/.02); pan(B, at + j, (run(th, r())*3.2 + run(mt, r())*1.3)*e*g + sin(TAU*95*u)*exp(-u/.035)*.5*g, p); } }
  let hph = 0; for (let j = 0; j < B.n; j++){ const u = j/sr, body = 1 - sm(tEnd - .5, tEnd + .9, u), wind = sm(tEnd - .9, tEnd - .1, u)*(1 - sm(tEnd + .2, tEnd + 1.6, u)), p = clamp(.15 - sm(tEnd - .8, tEnd + 1.2, u)*.9, -1, 1);
    if (j % 64 === 0){ const fc = 450 + 500*body; tune(lpL, "lp", fc, .7, sr); tune(lpR, "lp", fc, .7, sr); }
    const roarL = (run(lpL, bl())*3 + run(rbL, r())*.9)*body, roarR = (run(lpR, br())*3 + run(rbR, r())*.9)*body, squeal = sin(TAU*(3150 + 40*sin(u*9))*u)*.025*body*(.5 + .5*sin(u*3.1)), air = (run(hiL, r()) + run(hiR, r()))*.6*(wind + .25*body);
    const a = (clamp(p, -1, 1) + 1)*Math.PI/4; B.L[j] += (roarL + squeal)*cos(a)*1.3 + air*.7; B.R[j] += (roarR + squeal)*sin(a)*1.3 + air*.5;
    // the horn: the cab is already past and going away, so its two tones are a little flat (Doppler) and off to the left
    if (u < 1.25){ const e = sm(0, .06, u)*(1 - sm(.95, 1.25, u)), dop = 343/(343 + v); hph += TAU*dop/sr; let h = 0; for (const [f, g] of [[349, 1], [415, .8]]) for (let k = 1; k <= 7; k++) h += g*sin(hph*f*k + k)/k*(k % 2 ? 1 : .6);
      pan(B, j, tanh(h*.6)*.22*e, -.6); } }
  bassHarm(B, .6);
  mixIn(B, hall(B, { room: .8, damp: .45, lo: 150 }), .5);
  return out(c, B, .9, .42); };

/* ---------- the score: one piece for the whole 36 s, in D minor, written around the narration (real seconds) ----------
   0-8.3 the storm: a low drone with a cluster that leans on it, swelling into the light
   8.3-12.4 dawn: the drone falls away; a warm open B flat chord, high shimmer
   12.4-23.6 powers and Kagari: a plucked ostinato and a heartbeat sub, the chords move (Bb, Gm, Dm, C)
   23.6-28.7 the road and the alert: ticks join, the pulse doubles, it builds, and drops out for the phone
   28.7-30.6 the reindeer: nothing but a low cluster and a slow heartbeat
   30.6-33.4 the lookout: everything rises into the title; 33.4 the title chord, choir and shimmer, a long tail to 36
   Under every narration line the middle of the score dips, so the voice sits on top. */
G.score = async c => { const tick = () => new Promise(ok => setTimeout(ok, 0)); /* built in steps, so the page keeps running while it is made */ const sr = c.sampleRate, D = 36.2, B = bus(sr, D), S = bus(sr, D), r = rng(901);
  const VO = [[2.7, 8.4], [8.6, 12.2], [12.5, 17.1], [17.1, 19.95], [20.5, 23.45], [23.75, 27.1], [27.6, 30.2], [31.0, 32.75]];
  const DK = new Float32Array(Math.ceil(D*1000) + 2); for (let i = 0; i < DK.length; i++){ const u = i/1000; let d = 0; for (const [a, b] of VO) d = Math.max(d, sm(a - .25, a, u)*(1 - sm(b, b + .35, u))); DK[i] = 1 - .5*d; }
  const duck = u => DK[(u*1000) | 0]; // a table, a millisecond a step
  // pads: three detuned saws a note, filtered, both channels a little different; chords as [start, end, notes, level, cutoff]
  const chords = [
    [0, 8.6, [26, 38, 45], .55, 260], [3.5, 8.4, [51, 52], .18, 700],                // the storm: D drone, and E flat rubbing on D
    [8.25, 12.6, [46, 53, 60, 62, 65], .5, 1500],                                    // dawn: B flat add 9
    [12.4, 15.9, [43, 50, 58, 62], .42, 1100], [15.9, 19.4, [38, 50, 57, 62, 65], .42, 1100], [19.4, 23.6, [36, 48, 55, 64, 67], .4, 900],
    [23.6, 24.9, [38, 50, 57, 65], .45, 1200], [24.9, 26.2, [34, 46, 53, 62], .45, 1300], [26.2, 27.45, [41, 53, 60, 65], .5, 1500],
    [27.5, 28.7, [69, 76], .22, 3000],                                               // the alert: a high fifth hangs
    [28.6, 30.8, [26, 27, 33], .5, 220],                                             // the reindeer: D, E flat, A below
    [30.6, 33.45, [38, 50, 57, 62, 65, 69], .6, 900],                                // the rise
    [33.4, 36.2, [26, 38, 45, 50, 53, 57, 62, 65], .75, 1800]];                      // the title: D minor, wide
  chords.forEach(([t0, t1, notes, lev, fc], ci) => { const a0 = Math.round(t0*sr), a1 = Math.min(B.n, Math.round((t1 + (ci === chords.length - 1 ? 0 : 1.2))*sr));
    const att = ci === 0 ? 1.5 : ci === 2 || ci === 12 ? .05 : .6, rel = 1.1;
    notes.forEach((m, ni) => { const f = hz(m), oL = [Saw(f*1.004, sr, r()*.5 + .5), Saw(f*.996, sr, r()*.5 + .5)], oR = [Saw(f*1.002, sr, r()*.5 + .5), Saw(f*.998, sr, r()*.5 + .5)];
      const fl = biq("lp", fc, .8, sr), fr = biq("lp", fc, .8, sr), low = m < 40, g = lev/Math.sqrt(notes.length)*(low ? 1.3 : 1);
      for (let j = a0; j < a1; j++){ const u = j/sr, k = u - t0, e = sm(0, att, k)*(1 - sm(t1 - t0, t1 - t0 + rel, k));
        if (j % 128 === 0){ let cut = fc*(1 + .25*sin(u*.9 + ni)); if (ci === 12) cut = fc*(.4 + 2.2*exp(-k/1.2)); if (ci === 11) cut = fc*(1 + 2*sm(0, 2.8, k)); tune(fl, "lp", cut, .8, sr); tune(fr, "lp", cut*1.05, .8, sr); }
        const dk = low ? 1 : duck(u), vL = run(fl, oL[0].next() + oL[1].next())*g*e*dk, vR = run(fr, oR[0].next() + oR[1].next())*g*e*dk;
        B.L[j] += vL; B.R[j] += vR; S.L[j] += vL*.6; S.R[j] += vR*.6; } }); });
  await tick();
  // the storm's swell into the light: air rising 6.6 -> 8.28, cut dead on the boom
  { const bL = biq("bp", 400, 1.2, sr), bR = biq("bp", 400, 1.2, sr); for (let j = Math.round(6.6*sr); j < Math.round(8.28*sr); j++){ const u = j/sr, k = (u - 6.6)/1.68;
      if (j % 32 === 0){ tune(bL, "bp", 400*pow(20, k), 1.2, sr); tune(bR, "bp", 420*pow(20, k), 1.2, sr); } const e = pow(k, 2.5)*.5; B.L[j] += run(bL, r())*e; B.R[j] += run(bR, r())*e; } }
  // shimmer: high glassy partials that twinkle, for dawn and Mina's light, and over the title
  [[8.3, 15.5, [86, 89, 93, 96], .05], [33.4, 36.2, [86, 89, 93, 98], .06]].forEach(([t0, t1, ms, lev]) => ms.forEach((m, i) => { const f = hz(m);
    for (let j = Math.round(t0*sr); j < Math.min(B.n, Math.round((t1 + 1)*sr)); j++){ const u = j/sr, k = u - t0, e = sm(0, .8, k)*(1 - sm(t1 - t0, t1 - t0 + 1, k))*(.5 + .5*sin(TAU*(.37 + i*.11)*u + i*2));
      const v = sin(TAU*f*u)*lev*e; pan(B, j, v, (i % 2 ? .6 : -.6)*sin(u*.4 + i)); pan(S, j, v*1.5, 0); } }));
  await tick();
  // the ostinato: a plucked string (Karplus-Strong), eighths at 92 bpm, D A D F / D A C A ..., from 12.4 to 27.45 with a gap at the card
  { const bpm = 92, st = 60/bpm/2, pat = [[50, 57, 62, 65], [50, 57, 62, 57], [46, 53, 58, 62], [48, 55, 60, 55]];
    for (let t = 12.4, i = 0; t < 27.45; t += st, i++){ if (t > 19.0 && t < 20.6) continue; if (t > 23.6 && i % 2 && t < 25) continue;
      const m = pat[Math.floor(i/4) % 4][i % 4], f = hz(m), N = Math.max(2, Math.round(sr/f)), buf = new Float32Array(N), at = Math.round(t*sr), acc = (i % 4 === 0 ? 1 : .7)*(t > 23.6 ? 1.25 : 1);
      for (let q = 0; q < N; q++) buf[q] = r()*(1 - q/N*.3); let idx = 0, prev = 0; const p = i % 2 ? .35 : -.35, L = Math.min(B.n - at, Math.round(1.4*sr));
      for (let j = 0; j < L; j++){ const x = buf[idx], y = (x + prev)*.497; prev = x; buf[idx] = y; idx = (idx + 1) % N; const v = x*.16*acc*duck((at + j)/sr)*exp(-j/sr/.9); pan(B, at + j, v, p); pan(S, at + j, v*.4, -p); } } }
  // the heartbeat: a sub thump with a pitch drop; one a beat from the burst at 14.5, doubled 23.6-27.4, slow and alone for the reindeer, then rising into the title
  { const hits = []; for (let t = 14.52; t < 23.6; t += 60/92) hits.push([t, .7]); for (let t = 23.6; t < 27.4; t += 30/92) hits.push([t, .8]); for (const t of [28.9, 29.55, 30.2]) hits.push([t, .95]);
    for (let t = 30.6, s = .5; t < 33.3; t += s, s *= .86) hits.push([t, .6 + .4*(t - 30.6)/2.7]);
    for (const [t0, g] of hits){ const at = Math.round(t0*sr); let ph = 0; for (let j = 0; j < Math.round(.45*sr) && at + j < B.n; j++){ const u = j/sr; ph += TAU*(42 + 60*exp(-u/.03))/sr; const v = sin(ph)*exp(-u/.16)*(u < .002 ? u/.002 : 1)*g*.55; pan(B, at + j, v, 0); } } }
  // ticks: closed, airy sixteenths that drive the road (23.6-27.4) and the rise (31.2-33.3)
  { const hp = biq("hp", 7000, .7, sr); for (const [a, b, g] of [[23.6, 27.4, .1], [31.2, 33.3, .12]]) for (let t = a, i = 0; t < b; t += 15/92, i++){ const at = Math.round(t*sr), acc = i % 4 === 2 ? 1.4 : i % 2 ? .6 : 1;
      for (let j = 0; j < Math.round(.03*sr); j++) pan(B, at + j, run(hp, r())*exp(-j/sr/.006)*g*acc, i % 2 ? .4 : -.2); } }
  await tick();
  // the title choir: an "ah" over the chord, saws through two vowel formants
  { const ms = [50, 57, 62, 65, 69], fm = [[800, 1.0], [1150, .6], [2900, .2]];
    ms.forEach((m, i) => { const o = Saw(hz(m)*(1 + (i - 2)*.0015), sr, r()*.5 + .5), F = fm.map(([f]) => biq("bp", f, 6, sr)); let vib = 0;
      for (let j = Math.round(33.42*sr); j < B.n; j++){ const u = j/sr, k = u - 33.42, e = sm(0, .5, k)*(1 - sm(2.0, 2.78, k)); vib += TAU*5.2/sr; o.dt = hz(m)*(1 + .004*sin(vib + i))/sr; const x = o.next(); let v = 0; F.forEach((fl, q) => v += run(fl, x)*fm[q][1]);
        v *= .09*e; pan(B, j, v, (i - 2)*.3); pan(S, j, v*1.4, 0); } }); }
  await tick(); mixIn(B, hall(S, { room: .9, damp: .35, pre: .035, lo: 140 }), 1.3);
  // the last half second fades out under the end of the film
  for (let j = 0; j < B.n; j++){ const f = 1 - sm(35.4, 36.2, j/sr); B.L[j] *= f; B.R[j] *= f; }
  return out(c, B, .7, .16); };
/* the toolkit, for the episode's own sounds (episode/js/sound.js) */
EP.SND = { TAU, exp, sin, cos, pow, tanh, clamp, sm, rng, hz, biq, tune, run, blep, Saw, bus, pan, hall, mixIn, out, loopify, bassHarm, dcb, brown };
})();
