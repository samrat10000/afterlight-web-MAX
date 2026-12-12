/* ============================================================
   EPISODE 1, PARTS 3-7 · the music and sound effects, made in the page (Claude, 12-12). No sound files: each
   EP.GEN.<name>(audioContext) returns an AudioBuffer, used as src "gen/<name>". Built with the trailer's toolkit (trailer/js/score.js,
   EP.SND), so the same seeded noise and filters make the same sound on every load and in the MP4 export.
   The voices stay Sam's recorded takes (ASSESTS-MAX audio/ep01/vo, the _v2 files).
============================================================ */
(() => {
const S = EP.SND; if (!S) { console.warn("sound.js: load trailer/js/score.js first"); return; }
const { TAU, exp, sin, cos, pow, tanh, clamp, sm, rng, hz, biq, tune, run, Saw, bus, pan, hall, mixIn, out, loopify, bassHarm, dcb, brown } = S;
const G = EP.GEN;
const tick = () => new Promise(ok => setTimeout(ok, 0)); // long pieces are built in steps, so the page keeps running

/* ---------- instruments ---------- */
// a string section voice: three detuned saws, a slow bow, vibrato that arrives late, a low-pass that opens with the dynamic.
// notes: [t0, t1, midi, level, pan, attack, release]
function strings(B, notes, o = {}){ const { sr } = B, bright = o.bright ?? 1;
  for (const [t0, t1, m, v = 1, p = 0, att = .9, rel = 1.8] of notes){ const f = hz(m), a0 = Math.round(t0*sr), a1 = Math.min(B.n, Math.round((t1 + rel*2.2)*sr)), L = t1 - t0;
    const det = [-6, .5, 7], sw = det.map((c, i) => Saw(f*pow(2, c/1200), sr, i*.37)), base = det.map(c => f*pow(2, c/1200)/sr);
    const lp = biq("lp", clamp((700 + f*2.4)*(.6 + .4*v)*bright, 300, 6000), .6, sr), lp2 = biq("lp", clamp((700 + f*2.4)*(.6 + .4*v)*bright, 300, 6000), .6, sr), bow = rng(m*7 + a0);
    for (let j = a0; j < a1; j++){ const u = (j - a0)/sr, e = sm(0, att, u)*(u > L ? exp(-(u - L)/(rel*.45)) : 1); if (e < 1e-4 && u > L) break;
      const vib = 1 + .0032*sin(TAU*5.1*u + m)*sm(.5, 1.4, u) + .0009*sin(TAU*.31*u + m*.7);
      let s = 0; for (let k = 0; k < 3; k++){ sw[k].dt = base[k]*vib; s += sw[k].next(); }
      const y = run(lp2, run(lp, s/3 + bow()*.02))*e*v*.32; pan(B, j, y, p); } }
  return B; }
// a soft glassy bell (the motif's colour): FM with a fast-decaying index
function bell(B, t0, m, v = 1, p = 0, dec = 1.4){ const { sr } = B, f = hz(m), a0 = Math.round(t0*sr), N = Math.min(B.n - a0, Math.round(dec*5*sr));
  for (let j = 0; j < N; j++){ const u = j/sr, e = (u < .003 ? u/.003 : 1)*exp(-u/dec), idx = 2*exp(-u/.3);
    pan(B, a0 + j, (sin(TAU*f*u + idx*sin(TAU*f*3.5*u))*.6 + sin(TAU*f*2.01*u)*.12*exp(-u/.4))*e*v, p); } }
// a sub that breathes: low sine with a slow swell
function sub(B, t0, t1, m, v = 1){ const { sr } = B, f = hz(m), a0 = Math.round(t0*sr), a1 = Math.min(B.n, Math.round(t1*sr)); let ph = 0;
  for (let j = a0; j < a1; j++){ const u = (j - a0)/sr, e = sm(0, 1.2, u)*(1 - sm(t1 - t0 - 1.5, t1 - t0, u)); ph += TAU*f/sr; pan(B, j, sin(ph)*e*v*.5, 0); } }
// a small phone speaker: nothing low, nothing very high, a little crunch
function phoneSpk(B){ for (const ch of [B.L, B.R]){ const hp = biq("hp", 450, .8, B.sr), hp2 = biq("hp", 450, .8, B.sr), lp = biq("lp", 4200, .9, B.sr), pk = biq("pk", 1800, 1.2, B.sr, 5);
  for (let j = 0; j < B.n; j++) ch[j] = tanh(run(pk, run(lp, run(hp2, run(hp, ch[j]))))*2.2)*.6; } return B; }

/* ============================ PART 3 · Starlight ============================ */

/* the roof: wind in gusts over the parapet, a thin whistle in the railing, the city far below (traffic hush, a bus sighing).
   Loops on a crossfade */
G.roofwind = c => { const sr = c.sampleRate, D = 11, B = bus(sr, D), r = rng(901), bL = brown(r), bR = brown(rng(902)), w = rng(903);
  const bpL = biq("bp", 380, .45, sr), bpR = biq("bp", 420, .45, sr), wh = biq("bp", 1250, 14, sr), wh2 = biq("bp", 1870, 16, sr), city = biq("lp", 220, .7, sr), city2 = biq("bp", 700, .6, sr), cb = brown(rng(904));
  for (let j = 0; j < B.n; j++){ const u = j/sr, gust = .55 + .3*sin(TAU*u/D*2 + .4) + .15*sin(TAU*u/D*5 + 1.9) + .08*sin(TAU*u*1.3);
    if (j % 64 === 0){ tune(bpL, "bp", 280 + 260*gust, .45, sr); tune(bpR, "bp", 300 + 280*gust, .45, sr); tune(wh, "bp", 1150 + 220*gust, 14, sr); }
    const windL = run(bpL, bL())*3.2*gust*gust, windR = run(bpR, bR())*3.2*gust*gust, whistle = (run(wh, w()) + run(wh2, w())*.6)*.9*sm(.72, .95, gust);
    const town = run(city, cb())*1.4 + run(city2, w())*.05; B.L[j] += windL + whistle*.6 + town; B.R[j] += windR + whistle + town*.9; }
  // a bus far below, sighing to a stop once in the loop
  { const t0 = 6.2, a0 = Math.round(t0*sr), hs = biq("bp", 2600, 1.5, sr), r2 = rng(905); for (let j = 0; j < Math.round(1.2*sr); j++){ const u = j/sr, e = sm(0, .08, u)*exp(-u/.45); pan(B, a0 + j, run(hs, r2())*e*.12, .5); } }
  return out(c, loopify(dcb(B), 1.2), .7, .2); };

/* the starlight: the air pulls tight (a rising shimmer as the spear forms), then the hit: a crack of cold air, a deep boom under
   it, and the crystals ringing out like struck glass in a big space. The hit lands 1.4 s into the buffer */
G.starfall = c => { const sr = c.sampleRate, HIT = 1.4, B = bus(sr, 7.5), r = rng(1101), r2 = rng(1102);
  // the pull: sines gliding up, a whoosh closing in
  const sw = biq("bp", 900, 1.2, sr), sw2 = biq("bp", 950, 1.2, sr);
  for (let j = 0; j < Math.round(HIT*sr); j++){ const u = j/sr, k = u/HIT, e = pow(k, 2.2);
    if (j % 64 === 0){ tune(sw, "bp", 700 + 5200*k*k, 1.2, sr); tune(sw2, "bp", 740 + 5600*k*k, 1.2, sr); }
    let sh = 0; for (let i = 0; i < 5; i++){ const f = (1800 + i*730)*(1 + .6*k*k); sh += sin(TAU*f*u + i*1.7)*(.5 + .5*sin(TAU*(7 + i)*u)); }
    B.L[j] += run(sw, r())*e*1.4 + sh*e*.05; B.R[j] += run(sw2, r2())*e*1.4 + sh*e*.05; }
  const a0 = Math.round(HIT*sr);
  // the crack and the body
  const hp = biq("hp", 1800, .7, sr), hp2 = biq("hp", 1800, .7, sr), th = biq("lp", 240, 1, sr); let ph = 0;
  for (let j = 0; j < Math.round(3*sr) && a0 + j < B.n; j++){ const u = j/sr, f = 32 + 70*exp(-u/.09); ph += TAU*f/sr;
    const boom = tanh(sin(ph)*2.2)*exp(-u/1.1)*.9, crack = (run(hp, r()) + run(hp2, r2()))*.5*exp(-u/.035)*1.6, body = run(th, r())*exp(-u/.22)*2.4;
    B.L[a0 + j] += boom + crack + body; B.R[a0 + j] += boom + crack*.9 + body; }
  // the crystals: inharmonic glass partials, each its own decay and place
  const rr = rng(1103); for (let i = 0; i < 22; i++){ const f = 1200 + (rr()*.5 + .5)*6200, dec = .5 + (rr()*.5 + .5)*2.2, p = rr()*.8, t0 = HIT + .01 + (rr()*.5 + .5)*.12*(i % 3), at = Math.round(t0*sr), g = .05 + (rr()*.5 + .5)*.07;
    for (let j = 0; j < Math.round(dec*4*sr) && at + j < B.n; j++){ const u = j/sr; pan(B, at + j, sin(TAU*f*u + .3*sin(TAU*f*1.51*u))*exp(-u/dec)*g, p); } }
  // a deep bell under the glass, D: the motif's root
  for (const [m, g, d] of [[38, .5, 3.2], [50, .35, 2.6], [62, .16, 2]]) bell(B, HIT + .005, m, g, 0, d);
  bassHarm(B, .9, 5);
  mixIn(B, hall(B, { room: .93, damp: .3, pre: .03, lo: 160 }), 1.6);
  return out(c, B, .9, .34); };

/* Part 3's score: strings, written around the lines (part seconds). 4.6-15.5 the starlight: a D minor chord builds under the motif
   and blooms at the hit (10.3); 15.5-25 under Sugi: a low drone that leans; 25.5-30.6 one high note held while the phone buzzes,
   gone when she declines; 33-41 the light dies: G minor sinking to D minor; 41-53 under the voicemail and the narrator: almost nothing */
G.p3score = async c => { const sr = c.sampleRate, D = 54, B = bus(sr, D);
  strings(B, [[4.6, 15.2, 50, .55, -.2, 2.2, 2.2], [5.4, 15.2, 57, .5, .25, 2.2, 2.2], [6.2, 15.2, 65, .45, -.3, 2.0, 2.0], [7.0, 15.0, 76, .32, .35, 2.4, 2.0]]); await tick();
  strings(B, [[7.4, 8.5, 74, .5, .1, .5, .7], [8.4, 9.4, 81, .5, -.1, .4, .6], [9.3, 10.2, 77, .5, .1, .35, .5], [10.35, 14.4, 86, .42, 0, .25, 2.2], [10.35, 14.6, 81, .32, .2, .3, 2.0]], { bright: 1.15 }); await tick();
  strings(B, [[15.6, 25.2, 34, .5, 0, 2.4, 1.8], [15.8, 25.2, 41, .32, -.2, 2.4, 1.8], [19.2, 25.0, 64, .14, .3, 2.6, 1.6]], { bright: .7 }); await tick();
  strings(B, [[25.6, 30.6, 81, .18, .2, 1.6, .25]]); await tick();
  strings(B, [[33.2, 37.0, 43, .4, -.2, 1.6, 1.4], [33.4, 37.0, 50, .32, .2, 1.6, 1.4], [33.6, 37.0, 58, .26, -.1, 1.6, 1.4],
    [36.6, 41.5, 38, .36, 0, 1.4, 2.2], [36.8, 41.5, 45, .28, -.2, 1.4, 2.2], [37.0, 41.5, 53, .22, .2, 1.4, 2.2]], { bright: .75 }); await tick();
  strings(B, [[41.4, 52.4, 50, .12, -.2, 2.6, 1.6], [41.8, 52.4, 57, .1, .2, 2.6, 1.6], [49.9, 52.6, 77, .08, 0, 1.4, 1.4]], { bright: .6 }); await tick();
  sub(B, 9.9, 15.4, 26, .6); sub(B, 15.6, 25.2, 22, .35);
  bell(B, 10.32, 74, .25, -.2, 1.8); bell(B, 10.74, 81, .18, .25, 1.6); bell(B, 11.16, 77, .16, 0, 1.6); bell(B, 11.9, 69, .12, -.1, 2.2); // the motif rings out of the hit
  await tick(); mixIn(B, hall(B, { room: .92, damp: .32, pre: .035, lo: 120 }), 1.4);
  for (let j = 0; j < B.n; j++){ const f = 1 - sm(52.6, 54, j/sr); B.L[j] *= f; B.R[j] *= f; }
  return out(c, B, .6, .14); };

/* the phone: Mina declines the call (two soft falling tones), and the voicemail lands (a little two-note chime). Both through a phone speaker */
G.decline = c => { const sr = c.sampleRate, B = bus(sr, .6);
  [[0, 1046.5], [.11, 783.99]].forEach(([t0, f]) => { const a0 = Math.round(t0*sr); for (let j = 0; j < Math.round(.2*sr); j++){ const u = j/sr, e = sm(0, .006, u)*exp(-u/.05); pan(B, a0 + j, (sin(TAU*f*u) + .3*sin(TAU*f*2*u))*e, 0); } });
  return out(c, phoneSpk(B), .7, .15); };
G.vmnote = c => { const sr = c.sampleRate, B = bus(sr, 1.4);
  [[0, 1318.5], [.16, 987.8]].forEach(([t0, f]) => { const a0 = Math.round(t0*sr); for (let j = 0; j < Math.round(1*sr) && a0 + j < B.n; j++){ const u = j/sr, e = sm(0, .004, u)*exp(-u/.22); pan(B, a0 + j, (sin(TAU*f*u + .8*exp(-u/.05)*sin(TAU*f*3*u)) + .2*sin(TAU*f*2*u))*e, 0); } });
  phoneSpk(B); mixIn(B, hall(B, { room: .5, damp: .5 }), .2);
  return out(c, B, .7, .16); };

})();
