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

/* ============================ PART 4 · The last train ============================ */

/* the crossing bell winding down: each strike a little later, a little weaker, a little flatter, till the last one rings out alone
   (the last strike lands about 5.4 s in) */
G.p4bell = c => { const sr = c.sampleRate, B = bus(sr, 8), r = rng(1401), part = [[1, 1, .5], [2.0, .42, .3], [2.76, .32, .2], [4.07, .18, .12], [5.4, .11, .08], [8.93, .05, .05]];
  const iv = [.5, .5, .52, .57, .64, .74, .88, 1.06]; let t0 = 0; const hits = [0]; for (const d of iv){ t0 += d; hits.push(t0); }
  hits.forEach((h, k) => { const f = 760*(1 - .006*k*k*.35)*(k % 2 ? .996 : 1.004), a = (1 - .07*k)*(.92 + .08*sin(k*1.7)), a0 = Math.round(h*sr), dec = k === hits.length - 1 ? 1.8 : 1;
    for (let j = 0; j < Math.round(3*sr) && a0 + j < B.n; j++){ const u = j/sr; let v = 0; for (const [rr, g, tau] of part) v += g*exp(-u/(tau*dec))*sin(TAU*f*rr*u); v += .5*r()*exp(-u/.004); pan(B, a0 + j, v*a*.5, -.35); } });
  // the street throws it back: a few slap echoes off the buildings, then the rain room
  const D = bus(sr, 8); for (const [dt, g, p] of [[.031, .3, .3], [.047, .24, -.2], [.071, .17, .5], [.113, .11, -.4], [.167, .07, .2]]){ const o = Math.round(dt*sr); for (let j = o; j < B.n; j++){ D.L[j] += B.L[j - o]*g*(1 - p)*.6; D.R[j] += B.R[j - o]*g*(1 + p)*.6; } }
  mixIn(B, D, 1); mixIn(B, hall(B, { room: .82, damp: .45, lo: 200 }), .9);
  return out(c, B, .8, .2); };

/* the stopped train: its transformers humming, a compressor chugging, rain on the roof; at 5.45 s the power dies with a relay's clunk
   and the hum sinks away under the rain */
G.p4hum = c => { const sr = c.sampleRate, D = 7, B = bus(sr, D), OFF = 5.45, r = rng(1411), bl = brown(rng(1412)), lp = biq("lp", 300, .7, sr), comp = biq("bp", 90, 2, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr, dn = u < OFF ? 1 : exp(-(u - OFF)/.35), sag = u < OFF ? 1 : 1 - .3*(1 - exp(-(u - OFF)/.4)), f = 100*sag;
    let hum = 0; for (let h = 1; h <= 7; h++) hum += sin(TAU*f*h*u + h*1.3)/(h*h*.7 + .3); hum *= .22*dn;
    const chug = run(comp, bl())*(.6 + .4*sin(TAU*1.6*u))*1.4*dn, air = run(lp, r())*.05*dn;
    B.L[j] += hum + chug + air; B.R[j] += hum*.9 + chug*.8 + air; }
  { const a0 = Math.round(OFF*sr), bp = biq("bp", 380, 3, sr); for (let j = 0; j < Math.round(.4*sr); j++){ const u = j/sr, v = (sin(TAU*62*u)*exp(-u/.05)*1.2 + run(bp, r())*exp(-u/.02)*3); pan(B, a0 + j, v*.5, .2); } }
  mixIn(B, hall(B, { room: .7, damp: .5, lo: 80 }), .5); bassHarm(B, .6, 4);
  return out(c, B, .7, .16); };

/* a train door on its last air: a long pneumatic hiss, the leaves thudding into their pockets */
G.doorhiss = c => { const sr = c.sampleRate, B = bus(sr, 2.2), r = rng(1421), hp = biq("hp", 2400, .7, sr), hp2 = biq("hp", 2600, .7, sr), bp = biq("bp", 5200, 1.2, sr);
  for (let j = 0; j < Math.round(1.5*sr); j++){ const u = j/sr, e = sm(0, .03, u)*exp(-u/.55); B.L[j] += (run(hp, r()) + run(bp, r())*.6)*e*.6; B.R[j] += (run(hp2, r()) + run(bp, r())*.6)*e*.6; }
  for (const [t0, p] of [[.42, -.4], [.47, .4]]){ const a0 = Math.round(t0*sr), lo = biq("lp", 220, 1, sr); for (let j = 0; j < Math.round(.5*sr); j++){ const u = j/sr; pan(B, a0 + j, (sin(TAU*70*u)*exp(-u/.07) + run(lo, r())*exp(-u/.03)*2)*.55, p); } }
  mixIn(B, hall(B, { room: .6, damp: .5 }), .5); return out(c, B, .75, .2); };

/* footsteps on a wet platform: five people walking, each a soft heel, a scuff, a splash now and then */
G.steps = c => { const sr = c.sampleRate, D = 3.6, B = bus(sr, D), r = rng(1431);
  for (let w = 0; w < 5; w++){ const per = .5 + w*.035, ph = w*.13 + .05, p = -.6 + w*.3, g = w === 0 ? .8 : .55;
    for (let t = ph; t < D - .2; t += per + r()*.02){ const a0 = Math.round(t*sr), bp = biq("bp", 900 + r()*500, 1.2, sr), lo = biq("lp", 180, .9, sr), sp = biq("bp", 3500, 1.5, sr), wet = r() > 0;
      for (let j = 0; j < Math.round(.22*sr) && a0 + j < B.n; j++){ const u = j/sr, heel = run(lo, r())*exp(-u/.018)*6, sc = run(bp, r())*exp(-u/.05)*sm(0, .01, u)*1.5, sl = wet ? run(sp, r())*exp(-(u - .02)*(u - .02)/.0009)*.8 : 0;
        pan(B, a0 + j, (heel + sc + sl)*g*.4, p); } } }
  mixIn(B, hall(B, { room: .55, damp: .55 }), .35); return out(c, B, .7, .18); };

/* the air tears: a crackling shimmer that rises, a sub that drops away under it */
G.rifttear = c => { const sr = c.sampleRate, D = 3.4, B = bus(sr, D), r = rng(1441), r2 = rng(1442), bp = biq("bp", 600, 1.5, sr), bp2 = biq("bp", 640, 1.5, sr); let ph = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, k = clamp(u/1.6, 0, 1), e = sm(0, 1.2, u)*exp(-Math.max(0, u - 1.6)/.6);
    if (j % 64 === 0){ tune(bp, "bp", 500 + 4200*k*k, 1.5, sr); tune(bp2, "bp", 540 + 4400*k*k, 1.5, sr); }
    const cr = (r() > .996 ? r()*3 : 0)*e, f = 70 - 38*k; ph += TAU*f/sr;
    B.L[j] += run(bp, r())*e*1.2 + cr + tanh(sin(ph)*2)*e*.5; B.R[j] += run(bp2, r2())*e*1.2 + cr*.8 + tanh(sin(ph)*2)*e*.5; }
  mixIn(B, hall(B, { room: .9, damp: .3, lo: 120 }), 1.2); bassHarm(B, .7, 4); return out(c, B, .85, .25); };

/* the car goes through: its engine note pulled down and away, a rush of air, and a deep thump as the light closes behind it (1.1 s in) */
G.riftin = c => { const sr = c.sampleRate, D = 3.6, B = bus(sr, D), HIT = 1.1, r = rng(1451), lp = biq("lp", 900, .8, sr), ns = biq("bp", 1200, .7, sr), ns2 = biq("bp", 1300, .7, sr); let ph = 0, ph2 = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, pull = u < HIT ? 1 : exp(-(u - HIT)*2.2), f = 54*(u < HIT ? 1 + .25*u/HIT : (1.25)*pull*.8 + .2), e = sm(0, .2, u)*(u < HIT ? 1 : exp(-(u - HIT)/.35));
    ph += TAU*f/sr; ph2 += TAU*f*1.5/sr; const eng = run(lp, tanh((sin(ph) + .5*sin(ph2) + .3*sin(ph*3))*1.6 + r()*.2))*e*.7;
    if (j % 64 === 0){ const k = clamp(u/HIT, 0, 1); tune(ns, "bp", 500 + 3000*k, .7, sr); tune(ns2, "bp", 560 + 3100*k, .7, sr); }
    const wa = sm(.1, HIT, u)*(u < HIT ? 1 : exp(-(u - HIT)/.15)); B.L[j] += eng + run(ns, r())*wa*1.1; B.R[j] += eng*.9 + run(ns2, r())*wa*1.1; }
  { const a0 = Math.round(HIT*sr); let p2 = 0; for (let j = 0; j < Math.round(2.2*sr) && a0 + j < B.n; j++){ const u = j/sr, f = 30 + 50*exp(-u/.08); p2 += TAU*f/sr; const v = tanh(sin(p2)*2.5)*exp(-u/.7)*.9; B.L[a0 + j] += v; B.R[a0 + j] += v; } }
  mixIn(B, hall(B, { room: .93, damp: .3, lo: 100 }), 1.3); bassHarm(B, .9, 5); return out(c, B, .9, .3); };

/* rain played backwards: every drop swells up out of nothing and stops dead. Loops */
G.revrain = c => { const sr = c.sampleRate, D = 9, B = bus(sr, D), r = rng(1461), hp = biq("hp", 1400, .6, sr), hp2 = biq("hp", 1500, .6, sr), wash = biq("bp", 2600, .5, sr), wash2 = biq("bp", 2800, .5, sr);
  for (let j = 0; j < B.n; j++){ B.L[j] += run(wash, r())*.12; B.R[j] += run(wash2, r())*.12; }
  for (let i = 0; i < 900; i++){ const t0 = (r()*.5 + .5)*(D - .4), len = .05 + (r()*.5 + .5)*.35, f = 1800 + (r()*.5 + .5)*5200, p = r()*.9, g = (r()*.5 + .5)*.12, a0 = Math.round(t0*sr), n = Math.round(len*sr);
    for (let j = 0; j < n && a0 + j < B.n; j++){ const u = j/n, e = pow(u, 3)*(u > .97 ? (1 - u)/.03 : 1); pan(B, a0 + j, sin(TAU*f*j/sr*(1 + .3*u))*e*g, p); } }
  for (const ch of [[B.L, hp], [B.R, hp2]]) for (let j = 0; j < B.n; j++) ch[0][j] = run(ch[1], ch[0][j]);
  mixIn(B, hall(B, { room: .88, damp: .4, lo: 400 }), .8); return out(c, loopify(B, 1.2), .6, .16); };

/* something very heavy dragging itself over steel: grinding plates, a low groan, hooks knocking down one by one. 7 s */
G.scrape = c => { const sr = c.sampleRate, D = 7.5, B = bus(sr, D), r = rng(1471), bl = brown(rng(1472)), modes = [[173, 14], [241, 11], [389, 18], [612, 22], [877, 25], [1290, 30]].map(([f, q]) => [biq("bp", f, q, sr), biq("bp", f*1.013, q, sr)]), gr = biq("lp", 160, .9, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, .6, u)*(1 - sm(D - 1.2, D, u)), drag = .6 + .4*sin(TAU*.7*u) + .3*sin(TAU*1.9*u + 1), x = (r()*.6 + bl()*3)*drag*e;
    let L = 0, R = 0; modes.forEach(([a, b], i) => { L += run(a, x)*(1.2 - i*.12); R += run(b, x)*(1.2 - i*.12); });
    const groan = run(gr, bl())*e*8*(.5 + .5*sin(TAU*.31*u)); B.L[j] += L*.6 + groan; B.R[j] += R*.6 + groan*.9; }
  for (let k = 0; k < 9; k++){ const t0 = .6 + k*.72 + r()*.08, a0 = Math.round(t0*sr), lo = biq("lp", 260, 1, sr), mt = biq("bp", 720 + r()*300, 9, sr), p = (k % 2 ? .45 : -.45);
    for (let j = 0; j < Math.round(.6*sr) && a0 + j < B.n; j++){ const u = j/sr, v = run(lo, r())*exp(-u/.03)*9 + sin(TAU*48*u)*exp(-u/.12)*1.2 + run(mt, r())*exp(-u/.09)*2.5; pan(B, a0 + j, v*.32, p); } }
  mixIn(B, hall(B, { room: .94, damp: .35, pre: .04, lo: 60 }), 1.5); bassHarm(B, .9, 5); return out(c, B, .85, .3); };

/* five people trying to breathe without a sound: short shaking breaths through the nose and mouth, close, uneven. Loops */
G.breath = c => { const sr = c.sampleRate, D = 10.5, B = bus(sr, D), r = rng(1481);
  for (let w = 0; w < 5; w++){ const p = -.7 + w*.35, g = [.9, .6, .5, .45, .4][w]; let t = .2 + w*.37;
    while (t < D - 1){ const inh = .55 + (r()*.5 + .5)*.5, ex = .7 + (r()*.5 + .5)*.6, f1 = biq("bp", 900 + w*120, .9, sr), f2 = biq("bp", 2400 + w*200, 1.4, sr), shake = 7 + w;
      for (const [a, len, br] of [[t, inh, 1], [t + inh + .05, ex, .7]]){ const a0 = Math.round(a*sr), n = Math.round(len*sr);
        for (let j = 0; j < n && a0 + j < B.n; j++){ const u = j/n, e = sin(Math.PI*u)**1.5*(1 + .35*sin(TAU*shake*j/sr)), x = r(); pan(B, a0 + j, (run(f1, x)*.9 + run(f2, x)*.35*br)*e*g*.5, p); } }
      t += inh + ex + .3 + (r()*.5 + .5)*.7; } }
  mixIn(B, hall(B, { room: .8, damp: .4, lo: 300 }), .45); return out(c, loopify(B, 1.0), .6, .14); };

/* a flashlight's switch */
G.click = c => { const sr = c.sampleRate, B = bus(sr, .3), r = rng(1491), bp = biq("bp", 3800, 3, sr), bp2 = biq("bp", 1700, 4, sr);
  for (const [t0, g] of [[0, 1], [.018, .6]]){ const a0 = Math.round(t0*sr); for (let j = 0; j < Math.round(.06*sr); j++){ const u = j/sr, x = r(); pan(B, a0 + j, (run(bp, x)*2 + run(bp2, x))*exp(-u/.004)*g, 0); } }
  mixIn(B, hall(B, { room: .85, damp: .3 }), .5); return out(c, B, .7, .2); };

/* Part 4's score. 0-6: nothing but a high violin note that wavers in at 3.8 as the windows go violet. 6.2-12: a low D pedal and a
   minor third over it under the narrator, opening into a swell as the car goes through (11.3). 12-25: the carriage, a drone that
   isn't quite in tune (clustered low strings, beating), a glass harmonic high up. 25-35: the drone climbs a semitone at a time,
   a slow pulse under it like a heart. 35.4: cut to almost nothing; 36-55 one low note under the breathing, a thin high one at 45 */
G.p4score = async c => { const sr = c.sampleRate, D = 55, B = bus(sr, D);
  strings(B, [[3.8, 6.4, 88, .16, .25, 1.4, .8]], { bright: 1.1 }); await tick();
  strings(B, [[6.3, 12.0, 38, .45, -.1, 1.6, 1.2], [6.5, 12.0, 45, .3, .15, 1.8, 1.2], [7.2, 12.0, 53, .24, -.25, 2.0, 1.2], [9.4, 11.6, 62, .2, .3, 1.4, .8]]); await tick();
  strings(B, [[12.2, 25.4, 37, .42, -.25, 2.4, 1.6], [12.3, 25.4, 38, .4, .25, 2.4, 1.6], [12.6, 25.4, 44, .26, 0, 2.6, 1.6], [16, 25.2, 86, .07, .4, 3, 1.6]], { bright: .6 }); await tick();
  strings(B, [[25.2, 28.4, 39, .4, -.2, 1.2, .3], [25.2, 28.4, 40, .38, .2, 1.2, .3], [28.3, 31.6, 41, .45, -.2, .6, .3], [28.3, 31.6, 42, .42, .2, .6, .3],
    [31.5, 35.4, 43, .55, -.2, .4, .08], [31.5, 35.4, 44, .52, .2, .4, .08], [31.5, 35.4, 55, .3, 0, .5, .08], [30.6, 35.4, 79, .12, .35, .8, .08]], { bright: .8 }); await tick();
  strings(B, [[36.2, 54.2, 26, .3, 0, 3.4, 1.4], [45.2, 52.5, 81, .045, .3, 2.6, 1.6]], { bright: .5 }); await tick();
  sub(B, 12.2, 25.4, 25, .5); sub(B, 25.2, 35.4, 27, .6); sub(B, 36.4, 54.4, 26, .35);
  // the pulse 25-35.4, quickening
  { let t = 25.4, per = 1.05; while (t < 35.3){ const a0 = Math.round(t*sr); let ph = 0; for (let j = 0; j < Math.round(.45*sr) && a0 + j < B.n; j++){ const u = j/sr, f = 44 + 30*exp(-u/.05); ph += TAU*f/sr; const v = sin(ph)*exp(-u/.16)*.5; B.L[a0 + j] += v; B.R[a0 + j] += v; }
      t += per; per = Math.max(.52, per*.93); } }
  // the glass harmonic in the carriage, and the motif's note when the beam finds it (30.6)
  bell(B, 13.0, 93, .05, .5, 3); bell(B, 19.4, 91, .04, -.5, 3); bell(B, 30.6, 74, .1, 0, 2.6);
  await tick(); for (let j = 0; j < B.n; j++){ const u = j/sr, cut = u < 35.35 ? 1 : u < 35.5 ? 1 - (u - 35.35)/.15 : 0; if (u > 35.35 && u < 36.2){ B.L[j] *= cut; B.R[j] *= cut; } }
  mixIn(B, hall(B, { room: .93, damp: .3, pre: .035, lo: 100 }), 1.4);
  for (let j = 0; j < B.n; j++){ const f = 1 - sm(53.8, 55, j/sr); B.L[j] *= f; B.R[j] *= f; }
  bassHarm(B, .5, 4); return out(c, B, .6, .14); };


/* ============================ PART 5 · Bait ============================ */

/* the hatch's driver door: the latch, a dry hinge, the door's weight settling */
G.cardoor = c => { const sr = c.sampleRate, B = bus(sr, 1.6), r = rng(1501), lat = biq("bp", 2600, 3, sr), hin = biq("bp", 1350, 14, sr), lo = biq("lp", 180, 1, sr);
  for (let j = 0; j < Math.round(.08*sr); j++){ const u = j/sr; pan(B, j, run(lat, r())*exp(-u/.006)*2.4 + sin(TAU*210*u)*exp(-u/.02)*.4, .2); }
  { const a0 = Math.round(.1*sr); for (let j = 0; j < Math.round(.7*sr); j++){ const u = j/sr, e = sm(0, .05, u)*(1 - sm(.45, .7, u)), sq = 1 + .5*sin(TAU*9*u); pan(B, a0 + j, run(hin, r())*e*sq*1.6, .25); } }
  { const a0 = Math.round(.78*sr); for (let j = 0; j < Math.round(.5*sr); j++){ const u = j/sr; pan(B, a0 + j, (run(lo, r())*exp(-u/.04)*3 + sin(TAU*85*u)*exp(-u/.08)*.6)*.6, .25); } }
  mixIn(B, hall(B, { room: .9, damp: .35 }), .7); return out(c, B, .75, .2); };

/* a car key ring: the key turned back and drawn out of the ignition, then the bunch jingling in a hand */
G.keys = c => { const sr = c.sampleRate, B = bus(sr, 1.4), r = rng(1511);
  const ting = (t0, f, g, p) => { const a0 = Math.round(t0*sr); for (let j = 0; j < Math.round(.35*sr) && a0 + j < B.n; j++){ const u = j/sr; pan(B, a0 + j, (sin(TAU*f*u) + .5*sin(TAU*f*2.76*u + 1) + .3*sin(TAU*f*5.4*u))*exp(-u/.07)*g, p); } };
  { const bp = biq("bp", 1800, 2, sr); for (let j = 0; j < Math.round(.12*sr); j++){ const u = j/sr; pan(B, j, run(bp, r())*exp(-u/.01)*2 + sin(TAU*420*u)*exp(-u/.015)*.5, 0); } } // the click of the barrel
  { const bp = biq("bp", 3400, 1.2, sr); for (let j = Math.round(.16*sr); j < Math.round(.42*sr); j++){ const u = j/sr - .16; pan(B, j, run(bp, r())*sm(0, .04, u)*(1 - sm(.18, .26, u))*.7, 0); } } // drawn out
  for (let k = 0; k < 16; k++){ const t0 = .38 + k*.042 + r()*.02; ting(t0, 2900 + (r()*.5 + .5)*3800, .12 + .1*(r()*.5 + .5), (r() - 0)*.3); }
  mixIn(B, hall(B, { room: .85, damp: .3 }), .5); return out(c, B, .7, .18); };

/* keys dropped into a coat pocket: a muffled chink through cloth, the cloth's rustle */
G.pocket = c => { const sr = c.sampleRate, B = bus(sr, .9), r = rng(1521), cl = biq("bp", 1500, .9, sr), mu = biq("lp", 2200, .8, sr);
  for (let j = 0; j < Math.round(.45*sr); j++){ const u = j/sr; pan(B, j, run(cl, r())*sm(0, .05, u)*exp(-u/.15)*.9, -.1); }
  for (let k = 0; k < 6; k++){ const a0 = Math.round((.16 + k*.03)*sr), f = 2400 + k*530; for (let j = 0; j < Math.round(.2*sr) && a0 + j < B.n; j++){ const u = j/sr; pan(B, a0 + j, run(mu, sin(TAU*f*u)*exp(-u/.04))*.25, -.1); } }
  mixIn(B, hall(B, { room: .8, damp: .4 }), .35); return out(c, B, .7, .16); };

/* the hatch's horn, held down: two cheap disc horns a third apart, a little rough, the voltage sagging at first; it rings down the
   carriage in a long echo. D = the held time; it lets go at D */
G.carhorn = c => { const sr = c.sampleRate, D = 4.2, B = bus(sr, D + 2.4), r = rng(1531), hs = [[415, -.15], [520, .15]].map(([f, p]) => ({ f, p, ph: 0, bp: biq("bp", f*2.2, 1.2, sr), bp2: biq("bp", f*4.1, 2, sr) }));
  for (let j = 0; j < Math.round(D*sr); j++){ const u = j/sr, e = sm(0, .025, u)*(1 - sm(D - .04, D, u)), sag = 1 - .04*exp(-u/.25) + .004*sin(TAU*5.5*u);
    for (const h of hs){ h.ph += h.f*sag/sr; const x = (h.ph % 1)*2 - 1, sq = tanh(x*3 + .3*sin(TAU*h.ph*2)); const v = (sq*.35 + run(h.bp, sq)*.9 + run(h.bp2, sq)*.5 + r()*.01)*e; pan(B, j, v*.45, h.p); } }
  mixIn(B, hall(B, { room: .96, damp: .25, pre: .05, lo: 150 }), 1.2); return out(c, B, .8, .24); };

/* five people running away down the carriage floor: quick, uneven, going off into the dark (getting quieter, more room) */
G.runsteps = c => { const sr = c.sampleRate, D = 5.2, B = bus(sr, D), r = rng(1541);
  for (let w = 0; w < 5; w++){ const per = .29 + w*.018, p = -.5 + w*.25, t1 = 3.6 + w*.3; let t = .05 + w*.09;
    while (t < t1){ const far = clamp(t/t1, 0, 1), g = (w === 1 ? .9 : .6)*(1 - .75*far), a0 = Math.round(t*sr), lo = biq("lp", 220, .9, sr), sc = biq("bp", 1100 + r()*400, 1.4, sr), pl = biq("bp", 600, 3, sr);
      for (let j = 0; j < Math.round(.18*sr) && a0 + j < B.n; j++){ const u = j/sr; pan(B, a0 + j, (run(lo, r())*exp(-u/.014)*7 + run(sc, r())*exp(-u/.035)*1.2 + run(pl, r())*exp(-u/.05)*1.4)*g*.4, p*(1 - far*.4)); }
      t += per + r()*.03; } }
  mixIn(B, hall(B, { room: .94, damp: .35, pre: .03 }), 1.3); return out(c, B, .7, .2); };

/* the Collector's lanterns waking: six warm hums slightly out of tune with each other, beating, with a buzzing edge like a
   filament; swells over ~10 s. Loops */
G.lanternhum = c => { const sr = c.sampleRate, D = 10, B = bus(sr, D), r = rng(1551), fs = [110, 110.7, 164.8, 165.9, 220.6, 329.2];
  const bz = biq("bp", 1900, 4, sr), bz2 = biq("bp", 2100, 4, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr; let L = 0, R = 0; fs.forEach((f, i) => { const v = sin(TAU*f*u + i)*(1 + .3*sin(TAU*(.13 + i*.05)*u + i))/(1 + i*.35); if (i % 2) L += v; else R += v; });
    const fil = (.5 + .5*sin(TAU*120*u))**6*.6; B.L[j] += L*.16 + run(bz, r())*fil*.5; B.R[j] += R*.16 + run(bz2, r())*fil*.5; }
  mixIn(B, hall(B, { room: .9, damp: .4, lo: 60 }), .9); return out(c, loopify(B, 1.2), .6, .16); };

/* hooks on metal: the Collector's claws setting down on the floor panels, one by one, steel on steel, a ring after each */
G.hooks = c => { const sr = c.sampleRate, D = 8, B = bus(sr, D), r = rng(1561);
  const hits = []; let t = .2; for (let k = 0; k < 14; k++){ hits.push([t, k % 2 ? .4 : -.4, .6 + .4*(r()*.5 + .5)]); t += .38 + (r()*.5 + .5)*.3; }
  for (const [t0, p, g] of hits){ const a0 = Math.round(t0*sr), modes = [[1120, .25], [1730, .18], [2650, .12], [3920, .08], [610, .3]].map(([f, d]) => [f*(1 + (r()*.04)), d]), lo = biq("lp", 300, 1, sr), tk = biq("bp", 4200, 2, sr);
    for (let j = 0; j < Math.round(1.4*sr) && a0 + j < B.n; j++){ const u = j/sr; let v = run(tk, r())*exp(-u/.003)*2 + run(lo, r())*exp(-u/.02)*4;
      for (const [f, d] of modes) v += sin(TAU*f*u)*exp(-u/d)*.22; pan(B, a0 + j, v*g*.4, p); } }
  mixIn(B, hall(B, { room: .95, damp: .3, pre: .04, lo: 80 }), 1.4); return out(c, B, .85, .26); };

/* the hit: a breath of nothing (the swing), then steel through a small car: a huge low thump, the roof folding with a metal
   crunch, every window bursting, glass raining, the horn's last bark, metal settling. HIT at .35 s */
G.crash = c => { const sr = c.sampleRate, D = 6, HIT = .35, B = bus(sr, D), r = rng(1571), bl = brown(rng(1572)), a0 = Math.round(HIT*sr);
  { let ph = 0; for (let j = 0; j < Math.round(1.6*sr); j++){ const u = j/sr, f = 32 + 70*exp(-u/.06); ph += TAU*f/sr; pan(B, a0 + j, (sin(ph)*exp(-u/.35)*1.3 + bl()*exp(-u/.25)*5), 0); } }
  { const mm = [[190, 12], [287, 10], [431, 14], [655, 16], [940, 20], [1430, 22]].map(([f, q]) => [biq("bp", f, q, sr), biq("bp", f*1.02, q, sr)]), cr = biq("bp", 2400, .8, sr);
    for (let j = 0; j < Math.round(1.8*sr); j++){ const u = j/sr, e = exp(-u/.22) + .25*exp(-u/.9)*(.5 + .5*sin(TAU*13*u)), x = r()*(1 + 2*(r() > .97)); let L = 0, R = 0; mm.forEach(([a, b], i) => { L += run(a, x); R += run(b, x); });
      B.L[a0 + j] += (L*.5 + run(cr, x)*.8)*e; B.R[a0 + j] += (R*.5 + run(cr, x)*.8)*e; } }
  for (let k = 0; k < 220; k++){ const t0 = HIT + .005 + Math.pow(r()*.5 + .5, 2.2)*2.2, b0 = Math.round(t0*sr), f = 3000 + (r()*.5 + .5)*7000, p = r()*.9, g = .05 + .2*(r()*.5 + .5)*exp(-(t0 - HIT)/.7);
    for (let j = 0; j < Math.round(.08*sr) && b0 + j < B.n; j++){ const u = j/sr; pan(B, b0 + j, (sin(TAU*f*u)*.6 + sin(TAU*f*1.62*u)*.4 + r()*.4)*exp(-u/.012)*g, p); } }
  { const hn = Math.round((HIT + .03)*sr); let ph = 0; for (let j = 0; j < Math.round(.32*sr); j++){ const u = j/sr, f = 470*(1 - .25*u/.32); ph += f/sr; pan(B, hn + j, tanh(((ph % 1)*2 - 1)*3)*sm(0, .01, u)*(1 - sm(.2, .32, u))*.3, .1); } }
  for (const [t0, f] of [[2.1, 160], [2.9, 230], [3.6, 120]]){ const b0 = Math.round(t0*sr), bp = biq("bp", f, 8, sr); for (let j = 0; j < Math.round(1.2*sr) && b0 + j < B.n; j++){ const u = j/sr; pan(B, b0 + j, run(bp, bl())*sm(0, .2, u)*exp(-u/.4)*6, -.2); } }
  mixIn(B, hall(B, { room: .95, damp: .3, pre: .03, lo: 60 }), 1.2); bassHarm(B, 1.1, 5); return out(c, B, .95, .32); };

/* the ringing after: a high whine in the ears (slightly different in each, beating), the world under it muffled away; it thins
   over 8 s and at 5.6 s turns into the motif's first note, soft */
G.ringing = c => { const sr = c.sampleRate, D = 11, B = bus(sr, D);
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, .08, u)*(.35 + .65*exp(-u/1.6))*(1 - sm(5.4, 7.2, u)); B.L[j] += sin(TAU*3980*u)*e*.16 + sin(TAU*7960*u)*e*.03; B.R[j] += sin(TAU*3993*u)*e*.16 + sin(TAU*7986*u)*e*.03; }
  bell(B, 5.6, 74, .32, 0, 2.6); bell(B, 5.62, 62, .1, 0, 3.2);
  mixIn(B, hall(B, { room: .9, damp: .3, pre: .03 }), .8); return out(c, B, .7, .22); };

/* the glovebox lid dropping open slowly: a catch letting go, the hinge, the lid's bump at the stop */
G.glove = c => { const sr = c.sampleRate, B = bus(sr, 2.4), r = rng(1581), ca = biq("bp", 3000, 4, sr), hi = biq("bp", 950, 16, sr), lo = biq("lp", 240, 1, sr);
  for (let j = 0; j < Math.round(.05*sr); j++){ const u = j/sr; pan(B, j, run(ca, r())*exp(-u/.004)*1.8, .15); }
  for (let j = Math.round(.08*sr); j < Math.round(1.5*sr); j++){ const u = j/sr - .08; pan(B, j, run(hi, r())*sm(0, .2, u)*(1 - sm(1.1, 1.42, u))*(1 + .6*sin(TAU*4*u))*.7, .15); }
  { const a0 = Math.round(1.5*sr); for (let j = 0; j < Math.round(.4*sr); j++){ const u = j/sr; pan(B, a0 + j, (run(lo, r())*exp(-u/.03)*3 + sin(TAU*140*u)*exp(-u/.05)*.3)*.5, .15); } }
  mixIn(B, hall(B, { room: .5, damp: .5 }), .3); return out(c, B, .6, .16); };

/* Part 5's score. 0-8: a soft low cluster under the dark, the horn takes over. 8-14: one sad chord under "Sorry, kid" (D minor, high
   and thin). 14-20: the script's "silence on music". 20-30: a dark low swell rising under the lantern hum, a slow pulse that quickens;
   30-32.5: everything leans in and cuts on the hit. 32.5-38: nothing (the ringing carries it). 38-48: one soft motif note (in
   G.ringing) and a held amber pad that warms; 48-55: under the narrator, the pad and a low D, fading */
G.p5score = async c => { const sr = c.sampleRate, D = 55, B = bus(sr, D);
  strings(B, [[0, 8.2, 26, .26, 0, 2.4, 1.2], [.4, 8.2, 33, .18, .2, 2.4, 1.2]], { bright: .5 }); await tick();
  strings(B, [[8.6, 14.2, 74, .12, .2, 1.4, 1.6], [8.7, 14.2, 77, .1, -.2, 1.6, 1.6], [8.9, 14.2, 81, .08, .35, 1.8, 1.6], [8.6, 14.2, 50, .22, 0, 1.4, 1.6]]); await tick();
  strings(B, [[20.2, 32.5, 25, .4, -.2, 3.2, .05], [20.4, 32.5, 26, .38, .2, 3.4, .05], [24.0, 32.5, 32, .3, 0, 3.0, .05], [27.2, 32.5, 37, .26, .3, 2.4, .05], [29.4, 32.5, 85, .07, -.35, 1.6, .05]], { bright: .7 }); await tick();
  strings(B, [[40.2, 54.4, 62, .12, -.25, 3.2, 1.6], [40.6, 54.4, 69, .1, .25, 3.2, 1.6], [41.2, 54.4, 74, .07, 0, 3.4, 1.6], [47.6, 54.4, 38, .22, 0, 2.6, 1.4]], { bright: .7 }); await tick();
  sub(B, 20.2, 32.6, 25, .55); sub(B, 47.8, 55, 26, .3);
  { let t = 22.0, per = 1.2; while (t < 32.2){ const a0 = Math.round(t*sr); let ph = 0; for (let j = 0; j < Math.round(.45*sr) && a0 + j < B.n; j++){ const u = j/sr, f = 42 + 32*exp(-u/.05); ph += TAU*f/sr; const v = sin(ph)*exp(-u/.16)*.55; B.L[a0 + j] += v; B.R[a0 + j] += v; }
      t += per; per = Math.max(.34, per*.9); } }
  bell(B, 11.6, 86, .04, .4, 2.4); bell(B, 44.0, 81, .06, -.3, 3); bell(B, 46.2, 77, .05, .3, 3);
  await tick(); for (let j = 0; j < B.n; j++){ const u = j/sr; if (u > 32.5 && u < 40.2){ const cut = u < 32.56 ? 1 - (u - 32.5)/.06 : 0; B.L[j] *= cut; B.R[j] *= cut; } }
  mixIn(B, hall(B, { room: .93, damp: .3, pre: .035, lo: 100 }), 1.4);
  for (let j = 0; j < B.n; j++){ const f = 1 - sm(53.6, 55, j/sr); B.L[j] *= f; B.R[j] *= f; }
  bassHarm(B, .5, 4); return out(c, B, .6, .14); };


/* ============================ PART 6 · Chosen ============================ */

/* the book going into his hand: a warm low hum swelling under thousands of tiny glass glints, a liquid shimmer that climbs */
G.melt = c => { const sr = c.sampleRate, D = 9.5, B = bus(sr, D), r = rng(1601);
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, 2.5, u)*(1 - sm(D - 2, D, u)); let v = 0; for (const [f, g] of [[73.4, 1], [110, .6], [146.8, .35], [220, .2]]) v += sin(TAU*f*u*(1 + .002*sin(TAU*.3*u)))*g; pan(B, j, v*e*.12, 0); }
  for (let k = 0; k < 900; k++){ const t0 = Math.pow(r()*.5 + .5, .8)*(D - 1.5), a0 = Math.round(t0*sr), f = 1800 + (t0/D)*5000 + (r()*.5 + .5)*2200, g = .02 + .05*(r()*.5 + .5)*sm(0, 3, t0), p = r()*.8;
    for (let j = 0; j < Math.round(.12*sr) && a0 + j < B.n; j++){ const u = j/sr; pan(B, a0 + j, sin(TAU*f*u + 2*sin(TAU*f*.5*u)*exp(-u/.02))*exp(-u/.025)*g, p); } }
  mixIn(B, hall(B, { room: .9, damp: .25, pre: .03 }), 1.2); return out(c, B, .65, .22); };

/* Haru's pen writing on paper: a nib's dry scratch in strokes, a lift between words */
G.pen = c => { const sr = c.sampleRate, D = 2.6, B = bus(sr, D), r = rng(1611), bp = biq("bp", 4200, 1.2, sr), bp2 = biq("bp", 2200, 2, sr);
  let t = .05; while (t < D - .4){ const L = .07 + (r()*.5 + .5)*.18, a0 = Math.round(t*sr), n = Math.round(L*sr), sp = 6 + (r()*.5 + .5)*10;
    for (let j = 0; j < n && a0 + j < B.n; j++){ const u = j/n, e = sin(Math.PI*u)**.7*(.6 + .4*sin(TAU*sp*j/sr)), x = r(); pan(B, a0 + j, (run(bp, x)*.9 + run(bp2, x)*.4)*e*.55, .1); }
    t += L + (r() > .7 ? .14 : .02); }
  mixIn(B, hall(B, { room: .5, damp: .4 }), .25); return out(c, B, .55, .16); };

/* the timer: a pen tapping on a wooden desk, once */
G.tick = c => { const sr = c.sampleRate, B = bus(sr, .6), r = rng(1621), bp = biq("bp", 1250, 5, sr), bp2 = biq("bp", 2700, 6, sr), lo = biq("bp", 420, 4, sr);
  for (let j = 0; j < Math.round(.25*sr); j++){ const u = j/sr, x = r()*exp(-u/.0015); pan(B, j, (run(bp, x)*3 + run(bp2, x)*2 + run(lo, x)*2.2 + sin(TAU*1250*u)*exp(-u/.02)*.15), 0); }
  mixIn(B, hall(B, { room: .55, damp: .45 }), .3); return out(c, B, .6, .2); };

/* the Collector rearing: plates grinding, a groan from deep in it (low formants), the lanterns flaring with a rush of air */
G.groan = c => { const sr = c.sampleRate, D = 7, B = bus(sr, D), r = rng(1631), bl = brown(rng(1632)), fm = [[180, 6], [420, 8], [720, 10]].map(([f, q]) => biq("bp", f, q, sr)); let ph = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, 1.2, u)*(1 - sm(D - 2.2, D, u)), f0 = 38 + 10*sm(.5, 3, u) - 6*sm(4, 6.5, u) + 2*sin(TAU*3.1*u); ph += f0/sr;
    const src = ((ph % 1) - .5)*2 + bl()*.6; let v = 0; fm.forEach((b, i) => { v += run(b, src)*(1.4 - i*.35); }); v = tanh(v*1.4)*e;
    const air = run(fm[2], r())*.3*sm(2, 3, u)*(1 - sm(3.5, 5, u)); B.L[j] += v*.5 + air; B.R[j] += v*.46 + air*.8; }
  mixIn(B, hall(B, { room: .96, damp: .3, pre: .05, lo: 50 }), 1.4); bassHarm(B, .9, 5); return out(c, B, .8, .3); };

/* "Kagari?": the pen's scratch run backwards for four frames, a faint warm tone, cut dead */
G.penrev = c => { const sr = c.sampleRate, D = .45, B = bus(sr, D), r = rng(1641), bp = biq("bp", 3800, 1.3, sr), n = Math.round(.17*sr);
  for (let j = 0; j < n; j++){ const u = j/n, e = pow(u, 2.2)*(.7 + .3*sin(TAU*14*j/sr)); pan(B, j, run(bp, r())*e*.9, -.05); }
  for (let j = 0; j < Math.round(.1*sr); j++){ const u = j/sr, e = sm(0, .01, u)*(1 - sm(.08, .1, u)); pan(B, n + j, (sin(TAU*293.7*u) + .4*sin(TAU*587.3*u))*e*.18, 0); }
  return out(c, B, .5, .14); };

/* Part 6's score. 0-6: nothing (the script's total silence). 6-15.5: a deep warm swell, D major building from the bottom.
   15.5-28: it settles into a held chord the pop-ups write over; the motif's first three notes as the book's words appear.
   28.45-29: gone. 29-40: low clustered dread as it rears. 40-50: nothing; only the ticks */
G.p6score = async c => { const sr = c.sampleRate, D = 50, B = bus(sr, D);
  strings(B, [[6.2, 15.8, 38, .42, 0, 3.2, 1.4], [6.6, 15.8, 45, .32, -.2, 3.2, 1.4], [7.4, 15.8, 50, .26, .2, 3.0, 1.4], [9.0, 15.8, 54, .22, -.3, 2.6, 1.4], [11.0, 15.8, 57, .18, .3, 2.4, 1.4], [12.6, 15.8, 62, .15, 0, 2.2, 1.4], [13.8, 15.8, 69, .08, .2, 2.0, 1.4]], { bright: .9 }); await tick();
  strings(B, [[15.3, 28.3, 50, .16, -.2, 1.6, .1], [15.3, 28.3, 57, .13, .2, 1.6, .1], [15.3, 28.3, 62, .1, 0, 1.6, .1], [15.3, 28.3, 38, .2, 0, 1.6, .1]], { bright: .7 }); await tick();
  sub(B, 6.2, 16, 26, .5); sub(B, 15.3, 28.4, 26, .25);
  bell(B, 15.7, 74, .18, -.3, 1.6); bell(B, 16.1, 81, .16, .3, 1.6); bell(B, 16.5, 77, .16, 0, 2.2); bell(B, 22.6, 69, .12, 0, 2.4);
  strings(B, [[29.2, 40.2, 25, .42, -.2, 2.6, .05], [29.4, 40.2, 26, .38, .2, 2.6, .05], [31.0, 40.2, 31, .3, 0, 2.6, .05], [33.0, 40.2, 32, .26, .3, 2.2, .05], [35.4, 40.2, 86, .05, -.3, 2, .05]], { bright: .6 }); await tick();
  sub(B, 29.2, 40.3, 25, .5);
  await tick(); for (let j = 0; j < B.n; j++){ const u = j/sr; if (u > 28.4 && u < 29.15){ const cut = u < 28.45 ? 1 - (u - 28.4)/.05 : 0; B.L[j] *= cut; B.R[j] *= cut; } if (u > 40.2){ const cut = u < 40.26 ? 1 - (u - 40.2)/.06 : 0; B.L[j] *= cut; B.R[j] *= cut; } }
  mixIn(B, hall(B, { room: .93, damp: .3, pre: .035, lo: 100 }), 1.4);
  for (let j = 0; j < B.n; j++){ const u = j/sr; if (u > 28.4 && u < 29.1){ B.L[j] *= .0; B.R[j] *= .0; } if (u > 40.4){ const f = exp(-(u - 40.4)/.6); B.L[j] *= f; B.R[j] *= f; } }
  bassHarm(B, .5, 4); return out(c, B, .6, .14); };


/* ============================ PART 7 · My turn ============================ */

/* the strike: a long whoosh coming down a tone, hooks slamming, a sub. The part cuts away to silence at 1.6 s, so the hit is never heard */
G.strike = c => { const sr = c.sampleRate, D = 2.4, B = bus(sr, D), r = rng(1701), bp = biq("bp", 600, .9, sr), bp2 = biq("bp", 300, 1.2, sr); let ph = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = pow(sm(0, 1.55, u), 2.2)*(u < 1.62 ? 1 : 0); bp.set ? 0 : 0;
    const w = run(bp, r())*1.2 + run(bp2, r())*.8; ph += TAU*(70 - 28*sm(0, 1.6, u))/sr; pan(B, j, (w*.7 + sin(ph)*.6)*e, .05*sin(u*7)); }
  return out(c, B, .85, .3); };

/* the memory: a wood-and-leather wheel creaking under a hand, rain on a windscreen far off, one warm low tone */
G.wheelcreak = c => { const sr = c.sampleRate, D = 3.6, B = bus(sr, D), r = rng(1711), bp = biq("bp", 900, 6, sr), bp2 = biq("bp", 1700, 8, sr), rn = biq("bp", 3000, .6, sr);
  for (const [t0, L] of [[.35, .5], [1.5, .7], [2.4, .35]]){ const a0 = Math.round(t0*sr), n = Math.round(L*sr);
    for (let j = 0; j < n; j++){ const u = j/n, f = sin(PI_*u)**.6, g = (sin(TAU*(18 + 30*u)*j/sr) > .2 ? 1 : .25)*r(); pan(B, a0 + j, (run(bp, g)*1.4 + run(bp2, g)*.7)*f*.8, -.1); } }
  for (let j = 0; j < B.n; j++){ const u = j/sr; pan(B, j, run(rn, r())*.05*sm(0, .5, u)*(1 - sm(3, 3.6, u)) + (sin(TAU*146.8*u) + .5*sin(TAU*220*u))*.12*sm(.1, 1, u)*(1 - sm(2.6, 3.6, u)), 0); }
  mixIn(B, hall(B, { room: .6, damp: .5 }), .4); return out(c, B, .55, .17); };
const PI_ = Math.PI;

/* the rebuild, 11.5 s: a crumple run backwards, ratchets speeding up, creaks bending upward as metal straightens; glass running back
   into the frames from both sides; at 7.6 s the cracks catch: lava crackle and a whoosh of heat; cooling ticks */
G.rebuild = c => { const sr = c.sampleRate, D = 11.5, B = bus(sr, D), r = rng(1721), bpC = biq("bp", 700, 3, sr), lo = biq("lp", 400, .8, sr), hp = biq("hp", 3500, .7, sr), wh = biq("bp", 500, .7, sr);
  // reversed crumples: noise bursts that swell and stop dead
  for (let k = 0; k < 14; k++){ const t1 = .8 + k*.5 + (r()*.5 + .5)*.3, L = .35 + (r()*.5 + .5)*.5, a1 = Math.round(t1*sr), n = Math.round(L*sr), g = .5 + .5*(k/14);
    for (let j = 0; j < n; j++){ const u = j/n, x = r(); const v = (run(bpC, x)*1.6 + run(lo, x)*.9)*pow(u, 2.5)*g; pan(B, a1 - n + j, v, (k % 2 ? .35 : -.35)); } }
  // ratchets: clicks whose rate climbs, creaks that bend up
  let t = .6; while (t < 7.6){ const a0 = Math.round(t*sr); for (let j = 0; j < Math.round(.012*sr); j++){ const x = r()*exp(-j/sr/.002); pan(B, a0 + j, x*.5, sin(t*3)*.5); } t += .16 - .12*(t/7.6); }
  for (const [t0, L, f0] of [[1.2, 1.4, 180], [3.0, 1.6, 240], [5.0, 1.8, 320]]){ const a0 = Math.round(t0*sr), n = Math.round(L*sr), bp = biq("bp", f0, 9, sr); let ph = 0;
    for (let j = 0; j < n; j++){ const u = j/n; ph += TAU*f0*(1 + .9*u)/sr; const g = (sin(ph) > .7 ? 1 : 0)*r(); pan(B, a0 + j, run(bp, g)*sin(PI_*u)*1.6, -.2); } }
  // glass flying back: tinkles panned from the sides toward the middle, rising
  for (let k = 0; k < 120; k++){ const t0 = 2 + (k/120)*5.2 + (r()*.5 + .5)*.2, a0 = Math.round(t0*sr), f = 2400 + (r()*.5 + .5)*5000, p = (k % 2 ? 1 : -1)*(1 - k/120)*.9;
    for (let j = 0; j < Math.round(.09*sr); j++){ const u = j/sr; pan(B, a0 + j, sin(TAU*f*u)*exp(-u/.02)*.05, p); } }
  // the cracks catch: lava crackle and a heat whoosh
  for (let j = Math.round(7.4*sr); j < B.n; j++){ const u = j/sr - 7.4, e = sm(0, .4, u)*(1 - sm(2.8, 4.1, u)), x = r();
    const crack = (r() > .9965 ? (r()*.5 + .5)*1.4 : 0) + run(hp, x)*.08, w = run(wh, x)*sm(0, .25, u)*exp(-u/.9)*1.6; pan(B, j, (crack + w)*e, (r() - .5)*.4); }
  for (let k = 0; k < 7; k++){ const a0 = Math.round((9 + k*.33)*sr); for (let j = 0; j < Math.round(.05*sr); j++) pan(B, a0 + j, sin(TAU*2100*j/sr)*exp(-j/sr/.008)*.12, (k % 2 ? .3 : -.3)); }
  mixIn(B, hall(B, { room: .85, damp: .35, pre: .02 }), .8); return out(c, B, .85, .26); };

/* REDLINE wakes: the engine catching and roaring, with a big cat under it a long way down */
G.roar = c => { const sr = c.sampleRate, D = 4.6, B = bus(sr, D), r = rng(1731), fm = [[260, 5], [560, 7], [1100, 8]].map(([f, q]) => biq("bp", f, q, sr)), lp = biq("lp", 1400, .8, sr); let ph = 0, ph2 = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, rpm = u < .5 ? 14 + 10*u : 19 + 52*sm(.5, 1.6, u) - 18*sm(2.2, 4.2, u), e = sm(0, .08, u)*(1 - sm(3.4, 4.6, u));
    ph += rpm/sr; const fire = (ph % 1) < .22 ? 1 : -.25; const eng = tanh(run(lp, fire + r()*.3)*2.2);
    ph2 += (46 + 14*sm(.6, 1.6, u) - 8*sm(2.6, 4, u))/sr; const src = ((ph2 % 1) - .5)*2 + r()*.5; let cat = 0; fm.forEach((b, i) => { cat += run(b, src)*(1.3 - i*.35); });
    const v = eng*.75 + tanh(cat*1.6)*.55*sm(.5, 1, u)*(1 - sm(2.8, 4, u)); B.L[j] += v*e; B.R[j] += v*e*.94; }
  mixIn(B, hall(B, { room: .9, damp: .3, lo: 60 }), .7); bassHarm(B, .8, 5); return out(c, B, .9, .32); };

/* the drive, 10 s: the engine whining up through the gears, the rail clack every half second and speeding up, tyres scrubbing */
G.drive = c => { const sr = c.sampleRate, D = 10, B = bus(sr, D), r = rng(1741), lp = biq("lp", 1800, .8, sr), sc = biq("bp", 1800, .7, sr), cl = biq("bp", 1100, 4, sr), cl2 = biq("bp", 2600, 6, sr); let ph = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, gear = u < 2.2 ? u/2.2 : u < 5 ? (u - 2.2)/2.8 : (u - 5)/3.6, rpm = 30 + 55*Math.min(1, gear) + 20*sm(0, 8.6, u), e = sm(0, .15, u)*(u < 8.62 ? 1 : 0);
    ph += rpm/sr; const fire = (ph % 1) < .2 ? 1 : -.2; const whine = sin(TAU*rpm*7*u)*.06*sm(1, 4, u);
    pan(B, j, (tanh(run(lp, fire + r()*.25)*2)*.6 + whine + run(sc, r())*.12*sm(0, .4, u)*(1 - sm(1, 2, u)))*e, 0); }
  let t = .3; while (t < 8.6){ const a0 = Math.round(t*sr); for (let j = 0; j < Math.round(.06*sr); j++){ const x = r()*exp(-j/sr/.006); pan(B, a0 + j, (run(cl, x)*2.4 + run(cl2, x)*1.2), .15); } t += Math.max(.11, .5 - .045*t); }
  return out(c, B, .8, .26); };

/* the Collector in pain: a roar far below its voice, a growl lower still, metal tearing, choking off */
G.pain = c => { const sr = c.sampleRate, D = 4.4, B = bus(sr, D), r = rng(1751), fm = [[150, 5], [330, 7], [640, 9]].map(([f, q]) => biq("bp", f, q, sr)), tear = biq("bp", 2400, 3, sr); let ph = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr, e = sm(0, .06, u)*(1 - sm(2.2, 3.4, u)), f0 = 52 - 16*sm(0, 3, u) + 6*sin(TAU*7*u)*sm(0, .5, u); ph += f0/sr;
    const src = ((ph % 1) - .5)*2 + r()*.8; let v = 0; fm.forEach((b, i) => { v += run(b, src)*(1.4 - i*.35); }); v = tanh(v*2.2);
    const t2 = run(tear, r())*(sin(TAU*31*u) > 0 ? 1 : .2)*sm(.1, .3, u)*(1 - sm(1.2, 1.8, u))*.6; B.L[j] += (v*.6 + t2)*e; B.R[j] += (v*.56 + t2*.7)*e; }
  mixIn(B, hall(B, { room: .95, damp: .3, lo: 50 }), 1.1); bassHarm(B, .8, 5); return out(c, B, .85, .3); };

/* violet blood: a thick wet splat, a sizzle on hot metal, short crackles */
G.splat = c => { const sr = c.sampleRate, D = 2.2, B = bus(sr, D), r = rng(1761), lo = biq("lp", 500, 1.2, sr), hp = biq("hp", 4000, .7, sr);
  for (let j = 0; j < B.n; j++){ const u = j/sr, x = r(); const splat = run(lo, x)*exp(-u/.08)*2.2*(1 + sin(TAU*9*u)*.4), siz = run(hp, x)*.18*sm(.05, .2, u)*exp(-(u - .2)/.9), cr = r() > .997 ? r()*.6*exp(-u/.8) : 0;
    pan(B, j, splat + siz + cr, (r() - .5)*.3); }
  return out(c, B, .7, .22); };

/* deep in the dark: a sub at 30 Hz fading in, a slow breath far bigger than anything, wet lids */
G.bossbreath = c => { const sr = c.sampleRate, D = 6.5, B = bus(sr, D), r = rng(1771), br = biq("bp", 180, 1.2, sr), br2 = biq("bp", 420, 1.5, sr), lid = biq("bp", 900, 2, sr); let ph = 0;
  for (let j = 0; j < B.n; j++){ const u = j/sr; ph += TAU*30/sr; const sub = sin(ph)*sm(0, 2, u)*(1 - sm(5.6, 6.5, u))*.7;
    const cyc = sin(TAU*u/3.2 - 1.2), bre = (run(br, r())*1.2 + run(br2, r())*.4)*Math.max(0, cyc)**1.5*sm(.4, 1.5, u)*.5;
    const lids = (u > 1.0 && u < 1.35 ? run(lid, r())*sin(PI_*(u - 1)/.35)*.35 : 0); pan(B, j, sub + bre + lids, 0); }
  mixIn(B, hall(B, { room: .97, damp: .4, lo: 30 }), 1.3); return out(c, B, .8, .2); };

/* the fuel needle dropping: soft ticks falling, slowing, and the idle stuttering under them */
G.needle = c => { const sr = c.sampleRate, D = 3, B = bus(sr, D), r = rng(1781), bp = biq("bp", 3200, 5, sr), lp = biq("lp", 300, .8, sr); let ph = 0;
  let t = .1, k = 0; while (t < 2.5){ const a0 = Math.round(t*sr), f = 1 - k*.04; for (let j = 0; j < Math.round(.02*sr); j++) pan(B, a0 + j, run(bp, r()*exp(-j/sr/.002))*1.6*f, .1); t += .09 + k*.012; k++; }
  for (let j = 0; j < B.n; j++){ const u = j/sr; ph += (12 - 3*sm(.5, 2.5, u) + (sin(TAU*1.3*u) > .8 ? -4 : 0))/sr; pan(B, j, tanh(run(lp, ((ph % 1) < .25 ? 1 : -.2))*2)*.25, 0); }
  return out(c, B, .5, .14); };

/* Part 7's score, 60 s. 0-4.2: dread held under the ticks, out at 0:01. 8-8.4: nothing. 8.4-12: the memory, a warm low tone and the
   motif on a felt piano. 12-18: QUEST COMPLETE, a heavier warm chord. 18-30: the motif in full, strings and brass and sub, ducked
   at 24 for the lights. 30-34 down 10 dB under "My turn.". 34-42.8: a driving low pulse, out dead at the pin. 44-48: three
   notes up and a ding. 48-54: nothing but what's in the dark. 54-58: one low tone with a reversed cymbal. 58-60: one amber note */
G.p7score = async c => { const sr = c.sampleRate, D = 60, B = bus(sr, D);
  strings(B, [[0, 4.3, 26, .34, -.2, .6, .05], [0, 4.3, 33, .26, .2, .6, .05], [0, 4.3, 38, .2, 0, .6, .05], [1.2, 4.3, 87, .04, .3, 1.2, .05]], { bright: .55 }); sub(B, 0, 4.4, 26, .45); await tick();
  sub(B, 8.4, 12, 38, .3); [[8.7, 62], [9.15, 69], [9.6, 65], [10.6, 57]].forEach(([t0, m], i) => bell(B, t0, m, .26 - i*.03, (i - 1.5)*.15, 1.5));
  strings(B, [[8.6, 12.1, 50, .1, 0, 1.2, .3], [8.6, 12.1, 57, .08, .2, 1.2, .3]], { bright: .5 }); await tick();
  strings(B, [[12.3, 18.2, 38, .3, 0, .4, .6], [12.3, 18.2, 45, .22, -.2, .4, .6], [12.3, 18.2, 50, .2, .2, .4, .6], [14.6, 18.2, 54, .16, -.3, .6, .6], [14.6, 18.2, 57, .14, .3, .6, .6]], { bright: .8 });
  bell(B, 12.9, 62, .3, 0, 2); bell(B, 14.7, 74, .22, -.2, 1.8); bell(B, 15.1, 81, .2, .2, 1.8); bell(B, 15.5, 77, .2, 0, 2.6); sub(B, 12.3, 18.3, 26, .35); await tick();
  // the motif in full: D minor rising to the bright chord as the lights come up
  const M = [[18.4, 21.4, [38, 45, 50, 53, 57]], [21.4, 24.0, [34, 41, 50, 53, 58]], [24.0, 27.2, [36, 43, 48, 52, 55, 60]], [27.2, 30.6, [38, 45, 50, 54, 57, 62, 66]]];
  M.forEach(([a, b, ns], i) => strings(B, ns.map((m, k) => [a, b, m, (.2 + .08*i)*(1 - k*.08), (k % 2 ? .3 : -.3)*(k/ns.length), .5, .5]), { bright: .85 + .1*i })); await tick();
  // brass: the same chords low and buzzy (a fatter, brighter section)
  M.forEach(([a, b, ns], i) => { if (i < 1) return; strings(B, ns.slice(0, 3).map(m => [a + .05, b, m + 12, .16 + .05*i, 0, .25, .4]), { bright: 1.6 }); }); await tick();
  [[18.6, 74], [19.0, 81], [19.4, 77], [24.1, 74], [24.5, 81], [24.9, 77], [27.3, 74], [27.65, 81], [28.0, 77], [28.7, 86]].forEach(([t0, m], i) => bell(B, t0, m, .32, ((i % 3) - 1)*.3, 1.6));
  sub(B, 18.4, 30.8, 26, .6); await tick();
  strings(B, [[30.6, 34.2, 38, .07, 0, .3, .4], [30.6, 34.2, 50, .05, 0, .3, .4], [30.6, 34.2, 57, .04, 0, .3, .4]], { bright: .6 }); await tick();
  // the drive: an eighth-note pulse on D, getting faster with the car
  { let t = 34.3; while (t < 42.75){ const a0 = Math.round(t*sr), f = hz(t < 38 ? 38 : t < 41 ? 41 : 43); for (let j = 0; j < Math.round(.2*sr) && a0 + j < B.n; j++){ const u = j/sr; pan(B, a0 + j, tanh(sin(TAU*f*u)*2.4 + sin(TAU*f*2*u))*exp(-u/.08)*.32, 0); } t += Math.max(.13, .29 - .016*(t - 34.3)); } }
  strings(B, [[34.3, 42.75, 50, .14, -.3, 1.5, .02], [34.3, 42.75, 57, .12, .3, 1.5, .02], [37, 42.75, 62, .12, 0, 1.5, .02], [39.5, 42.75, 69, .1, 0, 1.2, .02]], { bright: 1.1 }); await tick();
  // level up: three warm notes up and a vibraphone ding, a low heartbeat
  bell(B, 44.6, 62, .28, -.2, 1.2); bell(B, 45.0, 66, .28, 0, 1.2); bell(B, 45.4, 69, .3, .2, 1.6); bell(B, 46.2, 86, .22, 0, 2.2);
  for (const t0 of [44.4, 45.3, 46.2, 47.1]) for (const [o, g] of [[0, 1], [.18, .6]]){ const a0 = Math.round((t0 + o)*sr); for (let j = 0; j < Math.round(.25*sr); j++){ const u = j/sr; pan(B, a0 + j, sin(TAU*48*u)*exp(-u/.07)*.4*g, 0); } }
  // the sky: one low tone with a reversed cymbal into it
  { const rr = rng(1791), hp = biq("hp", 5000, .7, sr); for (let j = Math.round(54.2*sr); j < Math.round(56.05*sr); j++){ const u = j/sr - 54.2; pan(B, j, run(hp, rr())*pow(u/1.85, 3)*.35, 0); } }
  sub(B, 55.6, 58.2, 26, .55); strings(B, [[55.8, 58, 38, .14, 0, .3, .3], [55.8, 58, 39, .1, 0, .3, .3]], { bright: .5 });
  bell(B, 58.4, 74, .3, 0, 2.2); await tick();
  // hard edges: silence at 4.2 (0:01), 8.0-8.4, after the pin (42.8-43.0), 48-54.2
  const cutA = (a, b) => { for (let j = Math.round(a*sr); j < Math.min(B.n, Math.round(b*sr)); j++){ B.L[j] = 0; B.R[j] = 0; } };
  for (let j = Math.round(4.0*sr); j < Math.round(4.3*sr); j++){ const k = 1 - (j/sr - 4.0)/.3; B.L[j] *= k; B.R[j] *= k; }
  mixIn(B, hall(B, { room: .93, damp: .3, pre: .035, lo: 90 }), 1.3);
  for (let j = Math.round(30.4*sr); j < Math.round(34.2*sr); j++){ B.L[j] *= .32; B.R[j] *= .32; }
  cutA(4.3, 8.4); cutA(42.78, 43.0); cutA(48, 54.2);
  bassHarm(B, .6, 4); return out(c, B, .72, .16); };


/* ============================ the system screen and the fight (Sam's notes, 12-12) ============================ */
/* the screen opening: a soft low thump, a bright glide up with a glassy shimmer, a clean click as it locks */
G.uiopen = c => { const sr = c.sampleRate, B = bus(sr, 1.6), r = rng(1801), bp = biq("bp", 5200, 2.5, sr); let ph = 0, ph2 = 0;
  for (let j = 0; j < Math.round(.5*sr); j++){ const u = j/sr; ph += TAU*(48 + 30*exp(-u/.05))/sr; pan(B, j, sin(ph)*exp(-u/.12)*.9, 0); }
  for (let j = 0; j < Math.round(.62*sr); j++){ const u = j/sr, f = 380*pow(2, 2.3*sm(0, .42, u)), e = sm(0, .03, u)*(1 - sm(.36, .62, u)); ph2 += TAU*f/sr;
    pan(B, j, (sin(ph2 + 1.6*sin(ph2*2.01))*.32 + sin(ph2*3)*.06)*e, -.3 + .6*u/.62); }
  const cl = Math.round(.44*sr); for (let j = 0; j < Math.round(.05*sr); j++){ const u = j/sr; pan(B, cl + j, (run(bp, r())*2 + sin(TAU*2400*u)*.4)*exp(-u/.006), .1); }
  mixIn(B, hall(B, { room: .6, damp: .5 }), .35); return out(c, B, .7, .2); };
/* text typing onto it: quick, light clicks with a little pitch on each, about fourteen a second */
G.uitype = c => { const sr = c.sampleRate, D = 1.4, B = bus(sr, D), r = rng(1811), bp = biq("bp", 3600, 4, sr), bp2 = biq("bp", 6800, 5, sr);
  for (let k = 0; k < 16; k++){ const t0 = k*.072 + r()*.01 + .01, b0 = Math.round(t0*sr), f = 1800 + 600*((k*7) % 5); if (b0 >= B.n) break;
    for (let j = 0; j < Math.round(.03*sr); j++){ const u = j/sr, x = r()*exp(-u/.002); pan(B, b0 + j, (run(bp, x)*1.6 + run(bp2, x) + sin(TAU*f*u)*exp(-u/.008)*.25)*.8, .25*sin(k)); } }
  mixIn(B, hall(B, { room: .45, damp: .5 }), .25); return out(c, B, .5, .15); };
/* a time skip: the timer racing, ticks running faster and faster under a rising rush, then a clean lock */
G.skip = c => { const sr = c.sampleRate, D = 1.3, B = bus(sr, D), r = rng(1821), bp = biq("bp", 2700, 6, sr), hp = biq("hp", 1800, .7, sr), hp2 = biq("hp", 1900, .7, sr); let ph = 0;
  let t0 = .02; for (let k = 0; t0 < .82; k++){ const b0 = Math.round(t0*sr); for (let j = 0; j < Math.round(.02*sr); j++){ const u = j/sr; pan(B, b0 + j, run(bp, r()*exp(-u/.0015))*2.2, .3*sin(k*1.3)); } t0 += .09*exp(-t0*3.2) + .012; }
  for (let j = 0; j < Math.round(.9*sr); j++){ const u = j/sr, e = sm(0, .7, u)*(1 - sm(.8, .9, u)); B.L[j] += run(hp, r())*e*.35; B.R[j] += run(hp2, r())*e*.35; }
  const lk = Math.round(.86*sr); for (let j = 0; j < Math.round(.35*sr); j++){ const u = j/sr; ph += TAU*1320/sr; pan(B, lk + j, (sin(ph)*.35 + sin(ph*1.5)*.15)*exp(-u/.07), 0); }
  mixIn(B, hall(B, { room: .55, damp: .45 }), .3); return out(c, B, .62, .2); };
/* damage on the screen: two falling tones through a crushed square, a low hit under them */
G.hpdown = c => { const sr = c.sampleRate, B = bus(sr, 1.1); let ph = 0, pl = 0;
  for (const [t0, f0, f1] of [[0, 880, 740], [.13, 660, 440]]){ const b0 = Math.round(t0*sr); for (let j = 0; j < Math.round(.2*sr); j++){ const u = j/sr, f = f0 + (f1 - f0)*u/.2; ph += f/sr;
    pan(B, b0 + j, tanh(((ph % 1) < .5 ? 1 : -1)*1.2)*.22*sm(0, .005, u)*(1 - sm(.15, .2, u)), 0); } }
  for (let j = 0; j < Math.round(.5*sr); j++){ const u = j/sr; pl += TAU*(55 + 40*exp(-u/.03))/sr; pan(B, j, sin(pl)*exp(-u/.16)*.7, 0); }
  mixIn(B, hall(B, { room: .5, damp: .5 }), .25); return out(c, B, .6, .18); };
/* a glitch in the screen: a burst of crushed noise that stutters */
G.glitch = c => { const sr = c.sampleRate, B = bus(sr, .6), r = rng(1831); let hold = 0, v = 0;
  for (let j = 0; j < Math.round(.42*sr); j++){ const u = j/sr, gate = (Math.floor(u*38) % 3) ? 1 : .15; if (--hold <= 0){ hold = 30 + Math.floor(r()*.5*90 + 45); v = r(); }
    pan(B, j, (Math.round(v*6)/6)*gate*.5*(1 - sm(.3, .42, u)) + sin(TAU*(900 + 700*Math.floor(u*20 % 3))*u)*.08*gate, .4*sin(u*60)); }
  return out(c, B, .5, .15); };
/* the Collector's head coming down on the car: a deep body hit, metal folding, glass bursting, grit raining after */
G.impact = c => { const sr = c.sampleRate, D = 2.6, HIT = .04, B = bus(sr, D), r = rng(1841), bl = brown(rng(1842)), a0 = Math.round(HIT*sr);
  { let ph = 0; for (let j = 0; j < Math.round(1.2*sr); j++){ const u = j/sr; ph += TAU*(30 + 80*exp(-u/.05))/sr; pan(B, a0 + j, sin(ph)*exp(-u/.3)*1.4 + bl()*exp(-u/.18)*4, 0); } }
  { const mm = [[160, 10], [262, 9], [397, 13], [611, 15], [903, 18]].map(([f, q]) => [biq("bp", f, q, sr), biq("bp", f*1.03, q, sr)]);
    for (let j = 0; j < Math.round(1.1*sr); j++){ const u = j/sr, e = exp(-u/.16) + .2*exp(-u/.6), x = r()*(1 + 2*(r() > .96)); let L = 0, R = 0; mm.forEach(([a, b]) => { L += run(a, x); R += run(b, x); });
      B.L[a0 + j] += L*.55*e; B.R[a0 + j] += R*.55*e; } }
  for (let k = 0; k < 140; k++){ const t0 = HIT + .01 + pow(r()*.5 + .5, 2.4)*1.5, b0 = Math.round(t0*sr), f = 2800 + (r()*.5 + .5)*7500, p = r()*.9, g = .04 + .16*(r()*.5 + .5)*exp(-(t0 - HIT)/.5);
    for (let j = 0; j < Math.round(.07*sr) && b0 + j < B.n; j++){ const u = j/sr; pan(B, b0 + j, (sin(TAU*f*u)*.6 + sin(TAU*f*1.58*u)*.4 + r()*.4)*exp(-u/.01)*g, p); } }
  mixIn(B, hall(B, { room: .9, damp: .32, pre: .02, lo: 60 }), 1); bassHarm(B, 1.1, 5); return out(c, B, .95, .3); };
/* the fight's pulse under Part 6 (29-50): low drums on a 6/8 lope, a pedal in the strings, a riser into each strike, held still
   for each skip. 21 s, starting at Part 6's 29.0 */
G.p6fight = async c => { const sr = c.sampleRate, D = 21.2, B = bus(sr, D), r = rng(1851), bl = brown(rng(1852));
  const hits = [6.2, 10.0, 11.5, 14.6].map(h => h), skips = [5.0, 9.4, 13.6, 17.6];
  const drum = (t0, f, v, p = 0) => { const b0 = Math.round(t0*sr); let ph = 0; for (let j = 0; j < Math.round(.7*sr) && b0 + j < B.n; j++){ const u = j/sr; ph += TAU*(f + f*1.4*exp(-u/.03))/sr; pan(B, b0 + j, (sin(ph)*exp(-u/.22) + bl()*exp(-u/.05)*1.2)*v, p); } };
  const quiet = t => skips.some(s => t > s - .05 && t < s + .55) || hits.some(h => t > h - .25 && t < h + .45);
  const beat = .43; for (let t = 1.0; t < 20.6; t += beat){ const k = Math.round((t - 1)/beat); if (quiet(t)) continue; drum(t, 52, k % 3 === 0 ? .9 : .45, k % 2 ? -.25 : .25); if (k % 6 === 4) drum(t + beat*.5, 78, .35, .1); }
  await tick();
  strings(B, [[.4, 20.6, 38, .55, -.3, 2.4, 1.2], [.4, 20.6, 45, .4, .3, 2.4, 1.2], [6.6, 9.3, 57, .3, 0, .4, .6], [10.4, 13.5, 58, .32, 0, .4, .6], [15.0, 17.5, 60, .36, 0, .4, .6], [18.2, 20.6, 61, .4, 0, .4, 1]], { bright: .8 });
  await tick();
  for (const h of hits){ const a = Math.round((h - 1.2)*sr), hp = biq("hp", 900, .7, sr); for (let j = 0; j < Math.round(1.2*sr); j++){ const u = j/sr; pan(B, a + j, run(hp, r())*pow(u/1.2, 3)*.5, 0); } }
  mixIn(B, hall(B, { room: .85, damp: .35 }), .45); bassHarm(B, .6, 4); return out(c, B, .7, .16); };

/* level up: a quick rising run of glassy bells over a soft swell, a bright chord to finish */
G.levelup = c => { const sr = c.sampleRate, B = bus(sr, 3.2);
  [[0, 76], [.09, 79], [.18, 83], [.27, 88]].forEach(([t0, m], i) => bell(B, t0, m, .32, -.4 + i*.27, .5));
  [88, 91, 95].forEach((m, i) => bell(B, .42, m, .2, -.2 + .2*i, 1.4));
  strings(B, [[0, .9, 64, .25, 0, .3, 1.2], [0, .9, 71, .2, .2, .3, 1.2]], { bright: 1.2 });
  mixIn(B, hall(B, { room: .8, damp: .35 }), .55); return out(c, B, .6, .18); };

})();
