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

})();
