/* ============================================================
   SCREENS — the in-show 2D graphics of Episode 1, each framed 9:16 the way it sits in a reel.
   System plates (amber handwriting in bevelled brackets), phone screens, the CRT news, title cards,
   rank badges and Kagari's fuel gauge. All HTML/CSS so they stay sharp at any size; tap a frame to replay.
============================================================ */
const SCREENS = (() => {
  const css = `
  .sx{position:absolute;inset:0;overflow:hidden;font-family:var(--sans);color:#ece2d2}
  .sx .bg{position:absolute;inset:0}
  .bg.night{background:radial-gradient(ellipse at 50% 110%,#2a2140 0%,#0c0b12 55%,#050408 100%)}
  .bg.rain{background:linear-gradient(#090c16,#141b2e 60%,#0b0d14)}
  .bg.rain::after,.bg.up::after{content:"";position:absolute;inset:-20% 0;background-image:repeating-linear-gradient(100deg,transparent 0 9px,rgba(170,190,230,.18) 9px 10px);background-size:100% 40px;animation:sxRain .5s linear infinite;opacity:.8}
  .bg.up{background:radial-gradient(ellipse at 50% 30%,#3a1560 0%,#14081f 60%,#07040b)}
  .bg.up::after{background-image:repeating-linear-gradient(80deg,transparent 0 11px,rgba(217,184,255,.22) 11px 12px);animation:sxRainUp .7s linear infinite}
  .bg.black{background:#050407}
  .bg.garage{background:radial-gradient(ellipse at 50% 20%,#4a3215,#120d08 70%)}
  @keyframes sxRain{to{transform:translateY(40px)}} @keyframes sxRainUp{to{transform:translateY(-40px)}}
  /* system plate */
  .plate{position:absolute;left:8cqw;right:8cqw;top:50%;transform:translateY(-50%);padding:8cqw 7cqw;text-align:center;
    background:linear-gradient(180deg,rgba(28,18,8,.55),rgba(10,7,4,.72));backdrop-filter:blur(2px);
    clip-path:polygon(4cqw 0,calc(100% - 4cqw) 0,100% 4cqw,100% calc(100% - 4cqw),calc(100% - 4cqw) 100%,4cqw 100%,0 calc(100% - 4cqw),0 4cqw);
    animation:sxIn .5s cubic-bezier(.2,.8,.2,1) both}
  .plate::before{content:"";position:absolute;inset:0;border:.5cqw solid rgba(243,182,101,.75);clip-path:inherit;box-shadow:inset 0 0 6cqw rgba(243,182,101,.22);pointer-events:none}
  .plate .br{position:absolute;width:9cqw;height:9cqw;border:.9cqw solid #ffcf8a;filter:drop-shadow(0 0 2cqw #f3b665)}
  .plate .br.tl{left:1.5cqw;top:1.5cqw;border-right:0;border-bottom:0}.plate .br.tr{right:1.5cqw;top:1.5cqw;border-left:0;border-bottom:0}
  .plate .br.bl{left:1.5cqw;bottom:1.5cqw;border-right:0;border-top:0}.plate .br.brr{right:1.5cqw;bottom:1.5cqw;border-left:0;border-top:0}
  .hand{font:600 13cqw/1.05 var(--hand);color:#ffcf8a;text-shadow:0 0 3cqw rgba(243,182,101,.9),0 0 9cqw rgba(243,182,101,.45);
    clip-path:inset(0 100% 0 0);animation:sxWrite var(--d,1.4s) steps(36,end) var(--w,.35s) forwards}
  .hand.s{font-size:10cqw}.hand.xs{font-size:7.5cqw}.hand.xl{font-size:17cqw}
  .lbl{font:600 3.6cqw/1 var(--sans);letter-spacing:.35em;text-transform:uppercase;color:rgba(243,182,101,.8);margin-bottom:3cqw;opacity:0;animation:sxFade .4s .2s forwards}
  @keyframes sxWrite{to{clip-path:inset(0 0 0 0)}} @keyframes sxFade{to{opacity:1}}
  @keyframes sxIn{from{opacity:0;transform:translateY(-46%) scale(.94)}to{opacity:1;transform:translateY(-50%) scale(1)}}
  .timer{margin-top:4cqw;font:700 19cqw/1 var(--hand);color:#fff1d6;text-shadow:0 0 4cqw #f3b665;opacity:0;animation:sxFade .3s 1.6s forwards}
  .timer.low{color:#ff8f6a;text-shadow:0 0 5cqw #d8452f}
  .bar{margin:5cqw auto 0;height:2.4cqw;width:80%;border:.4cqw solid rgba(243,182,101,.7);border-radius:2cqw;overflow:hidden;opacity:0;animation:sxFade .3s 1.4s forwards}
  .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f3b665,#fff1d6);box-shadow:0 0 3cqw #f3b665;animation:sxBar 1.6s 1.7s cubic-bezier(.3,.7,.2,1) forwards}
  @keyframes sxBar{to{width:100%}}
  .pulse{animation:sxPulse 1.6s ease-in-out infinite}
  @keyframes sxPulse{50%{filter:brightness(1.35)}}
  .glitch{position:absolute;inset:0;display:grid;place-items:center}
  .glitch b{font:600 16cqw/1 var(--hand);color:#ffcf8a;text-shadow:-1.2cqw 0 #b05aff,1.2cqw 0 #5ad1ff;animation:sxGl 2.2s steps(1) infinite}
  @keyframes sxGl{0%,7%{opacity:1;transform:translate(0)}3%{transform:translate(-2cqw,1cqw) skewX(12deg)}8%,100%{opacity:0}}
  /* phone */
  .ph{position:absolute;inset:3cqw;border-radius:9cqw;background:#0a0a0e;border:1.1cqw solid #1f1e24;box-shadow:0 0 0 .4cqw #34323a;overflow:hidden}
  .ph .scrn{position:absolute;inset:0;background:linear-gradient(170deg,#1b2236,#0d0f17 60%)}
  .ph .stat{display:flex;justify-content:space-between;padding:5cqw 8cqw 0;font:600 3.6cqw/1 var(--sans)}
  .ph .clock{text-align:center;margin-top:12cqw;font:200 20cqw/1 var(--sans);letter-spacing:-.02em}
  .ph .date{text-align:center;font:500 4cqw/1 var(--sans);color:rgba(236,226,210,.7);margin-top:2cqw}
  .alert{margin:9cqw 5cqw 0;border-radius:5cqw;padding:5cqw;background:rgba(40,12,16,.85);border:.4cqw solid rgba(216,69,47,.7);box-shadow:0 0 8cqw rgba(216,69,47,.35);animation:sxDrop .6s .4s cubic-bezier(.2,.9,.3,1.2) both}
  .alert .ah{display:flex;gap:3cqw;align-items:center;font:700 3.6cqw/1 var(--sans);letter-spacing:.14em;color:#ff8f6a}
  .alert .ah i{width:7cqw;height:7cqw;border-radius:2cqw;background:#d8452f;display:grid;place-items:center;font-style:normal;color:#fff;font-size:4.6cqw;animation:sxBlink 1s steps(1) infinite}
  .alert h5{margin:3cqw 0 1cqw;font:700 6cqw/1.1 var(--sans)} .alert p{margin:0;font-size:3.8cqw;color:rgba(236,226,210,.8);line-height:1.35}
  @keyframes sxDrop{from{transform:translateY(-30cqw);opacity:0}} @keyframes sxBlink{50%{opacity:.35}}
  .call{position:absolute;inset:0;display:grid;justify-items:center;align-content:space-between;padding:22cqw 0 16cqw;background:linear-gradient(#2a2238,#0f0d16)}
  .call .who{text-align:center}.call .who small{font-size:4cqw;color:rgba(236,226,210,.65)}
  .call .who h4{margin:2cqw 0 0;font:400 11cqw/1 var(--sans);letter-spacing:.04em}
  .call .av{width:30cqw;height:30cqw;border-radius:50%;margin:8cqw auto 0;background:radial-gradient(circle at 50% 38%,#3a3448 0 35%,#262130 36%);border:.6cqw solid rgba(243,182,101,.5);animation:sxRing 1.2s ease-out infinite}
  @keyframes sxRing{0%{box-shadow:0 0 0 0 rgba(243,182,101,.5)}100%{box-shadow:0 0 0 9cqw rgba(243,182,101,0)}}
  .call .row{display:flex;gap:26cqw}.call .row span{display:grid;justify-items:center;gap:2cqw;font-size:3.6cqw;color:rgba(236,226,210,.75)}
  .call .row i{width:17cqw;height:17cqw;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:7cqw}
  .call .dec{background:#d8452f}.call .acc{background:#3aa65a;animation:sxShake .9s ease-in-out infinite}
  @keyframes sxShake{0%,60%,100%{transform:rotate(0)}10%,30%,50%{transform:rotate(-12deg)}20%,40%{transform:rotate(12deg)}}
  .vm{padding:8cqw 6cqw}.vm h4{margin:4cqw 0 6cqw;font:700 8cqw/1 var(--sans)}
  .vm .it{border-radius:4cqw;padding:5cqw;background:rgba(255,255,255,.06);display:grid;gap:3cqw}
  .vm .it b{font-size:5cqw;font-weight:600}.vm .it small{color:rgba(236,226,210,.6);font-size:3.6cqw}
  .wave{display:flex;align-items:center;gap:1cqw;height:12cqw}.wave i{flex:1;background:#f3b665;border-radius:1cqw;animation:sxWave 1.1s ease-in-out infinite}
  @keyframes sxWave{50%{transform:scaleY(.35)}}
  .prog{height:1cqw;background:rgba(255,255,255,.15);border-radius:1cqw;overflow:hidden}.prog i{display:block;height:100%;width:0;background:#f3b665;animation:sxBar 9s linear forwards}
  /* crt news */
  .crt{position:absolute;left:5cqw;right:5cqw;top:28%;aspect-ratio:4/3;border-radius:7cqw/6cqw;background:#0b0f0d;overflow:hidden;border:2cqw solid #2a2724;box-shadow:0 0 0 1cqw #151311,0 0 14cqw rgba(140,200,255,.12)}
  .crt .pic{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#3a3f4a,#141619 70%)}
  .crt .pic::after{content:"";position:absolute;left:50%;top:36%;width:20%;height:5%;transform:translateX(-50%);border:.7cqw solid #d8452f;border-radius:.6cqw;background:linear-gradient(90deg,transparent 46%,#d8452f 46% 54%,transparent 54%)}
  .crt .pic::before{content:"";position:absolute;left:50%;top:22%;width:24%;height:40%;transform:translateX(-50%);border-radius:50% 50% 30% 30%;background:#1b1d22;box-shadow:0 18cqw 0 6cqw #1b1d22}
  .crt::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 .6cqw,rgba(0,0,0,.35) .6cqw 1.1cqw);pointer-events:none;animation:sxRoll 6s linear infinite}
  @keyframes sxRoll{50%{filter:brightness(1.1)}}
  .lt{position:absolute;left:0;right:0;bottom:0}
  .lt .brk{display:inline-block;padding:1.6cqw 3cqw;background:#d8452f;font:800 4cqw/1 var(--sans);letter-spacing:.08em;animation:sxSlide .5s .2s both}
  .lt .hl{padding:2.6cqw 3cqw;background:rgba(10,12,18,.92);font:700 5cqw/1.1 var(--sans);animation:sxSlide .5s .35s both}
  .lt .tick{overflow:hidden;white-space:nowrap;background:#f3b665;color:#1b1207;font:700 3.4cqw/1 var(--sans);padding:1.6cqw 0}
  .lt .tick span{display:inline-block;padding-left:100%;animation:sxTick 9s linear infinite}
  @keyframes sxSlide{from{transform:translateX(-105%)}} @keyframes sxTick{to{transform:translateX(-100%)}}
  .missing{position:absolute;left:8cqw;right:8cqw;bottom:9%;padding:4cqw;border:.5cqw solid rgba(236,226,210,.4);background:rgba(10,10,14,.7);text-align:center;animation:sxFade .6s 1s both;opacity:0}
  .missing b{display:block;font:800 7cqw/1 var(--sans);letter-spacing:.12em;color:#ff8f6a}.missing span{font:500 4.4cqw/1.6 var(--sans)}
  /* title cards */
  .tc{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:3cqw}
  .tc h3{margin:0;font:700 12cqw/1 var(--title);letter-spacing:.2em;text-shadow:0 0 8cqw rgba(243,182,101,.45);animation:sxTrack 2.4s cubic-bezier(.2,.8,.2,1) both}
  .tc .ep{font:600 4cqw/1 var(--sans);letter-spacing:.4em;text-transform:uppercase;color:#f3b665;animation:sxFade .6s .8s both;opacity:0}
  .tc .nm{font:600 10cqw/1 var(--hand);color:#ffcf8a;animation:sxFade .8s 1.3s both;opacity:0}
  .tc .pt{font:500 3.6cqw/1 var(--mono);letter-spacing:.3em;color:rgba(236,226,210,.6);animation:sxFade .6s 1.8s both;opacity:0}
  .tc .line{width:0;height:.4cqw;margin:0 auto;background:#f3b665;box-shadow:0 0 3cqw #f3b665;animation:sxLine 1s .6s forwards}
  @keyframes sxTrack{from{letter-spacing:.6em;opacity:0;filter:blur(2cqw)}} @keyframes sxLine{to{width:50cqw}}
  .crack{position:absolute;left:50%;top:18%;width:1cqw;height:0;background:#b05aff;box-shadow:0 0 4cqw #b05aff;transform:translateX(-50%) rotate(8deg);animation:sxCrack 1.2s 2.2s forwards}
  @keyframes sxCrack{to{height:22cqw}}
  /* rank badges */
  .ranks{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;align-content:center;gap:5cqw;padding:8cqw}
  .rk{aspect-ratio:1;display:grid;place-items:center;font:700 16cqw/1 var(--title);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);animation:sxPop .5s both}
  .rk span{font-size:inherit} @keyframes sxPop{from{transform:scale(.4);opacity:0}}
  .tag{position:absolute;top:4cqw;left:4cqw;padding:1.6cqw 3cqw;border-radius:9cqw;background:rgba(243,182,101,.16);border:.3cqw solid rgba(243,182,101,.6);font:600 3cqw/1 var(--sans);letter-spacing:.14em;color:#ffcf8a;text-transform:uppercase;z-index:3}
  /* gauge */
  .gauge{position:absolute;left:10cqw;right:10cqw;top:50%;transform:translateY(-50%);aspect-ratio:1.6;background:#141017;border-radius:6cqw;border:1cqw solid #2a242c;overflow:hidden}
  .gauge svg{width:100%;height:100%}
  .gauge .needle{transform-box:view-box;transform-origin:80px 84px;animation:sxNeedle 6s cubic-bezier(.5,0,.3,1) infinite}
  @keyframes sxNeedle{0%,15%{transform:rotate(55deg)}70%,100%{transform:rotate(-58deg)}}
  .gcap{position:absolute;left:0;right:0;bottom:16%;text-align:center;font:600 3.6cqw/1.4 var(--sans);letter-spacing:.2em;text-transform:uppercase;color:rgba(236,226,210,.6)}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const br = `<i class="br tl"></i><i class="br tr"></i><i class="br bl"></i><i class="br brr"></i>`;
  const plate = (bg, label, html) => `<div class="bg ${bg}"></div><div class="plate">${br}${label ? `<div class="lbl">${label}</div>` : ""}${html}</div>`;
  const waveBars = n => Array.from({ length: n }, (_, i) => `<i style="height:${30 + Math.abs(Math.sin(i*1.7))*70}%;animation-delay:${(i%7)*-.15}s"></i>`).join("");
  const gaugeSvg = `<svg viewBox="0 0 160 100"><defs><linearGradient id="gz" x1="0" x2="1"><stop offset="0" stop-color="#d8452f"/><stop offset=".25" stop-color="#f3b665"/><stop offset="1" stop-color="#f3b665"/></linearGradient></defs>
    <path d="M22 84 A58 58 0 0 1 138 84" fill="none" stroke="#2c2630" stroke-width="12" stroke-linecap="round"/>
    <path d="M22 84 A58 58 0 0 1 138 84" fill="none" stroke="url(#gz)" stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 0 3px #f3b665)"/>
    ${Array.from({ length: 9 }, (_, i) => { const a = Math.PI*(1 - i/8), x1 = 80 + Math.cos(a)*48, y1 = 84 - Math.sin(a)*48, x2 = 80 + Math.cos(a)*40, y2 = 84 - Math.sin(a)*40; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ece2d2" stroke-width="${i % 4 ? 1 : 2}" opacity=".7"/>`; }).join("")}
    <text x="28" y="98" fill="#ff8f6a" font-size="10" font-family="Spline Sans" font-weight="700">E</text><text x="126" y="98" fill="#ece2d2" font-size="10" font-family="Spline Sans" font-weight="700">F</text>
    <g class="needle"><line x1="80" y1="84" x2="80" y2="34" stroke="#ff7a3a" stroke-width="2.4" stroke-linecap="round" style="filter:drop-shadow(0 0 3px #ff7a3a)"/></g><circle cx="80" cy="84" r="5" fill="#3a3238" stroke="#ece2d2" stroke-width=".8"/></svg>`;
  const LIST = [
    { id: "chosen", name: "AFTERLIGHT has chosen you.", sub: "The first thing the system ever says to Kagari", text: "AFTERLIGHT has chosen you.",
      html: () => plate("night", "System", `<div class="hand s" style="--d:2s">AFTERLIGHT has<br>chosen you.</div>`) },
    { id: "survive", name: "QUEST: Survive.", sub: "Counts from 3:00, then cuts straight to 0:03", text: "QUEST: Survive.\n3:00",
      html: () => plate("rift up", "New quest", `<div class="hand">QUEST:<br>Survive.</div><div class="timer" data-count="180">3:00</div>`) },
    { id: "complete", name: "QUEST COMPLETE", sub: "When the train finally stops", text: "QUEST COMPLETE",
      html: () => plate("night", "", `<div class="hand xs" style="--d:.9s">QUEST</div><div class="hand pulse" style="--w:1s;--d:1.2s">COMPLETE</div>`) },
    { id: "redline", name: "REWARD: REDLINE", sub: "Kagari gets a power, and it's a car one", text: "REWARD: REDLINE",
      html: () => plate("garage", "Reward", `<div class="hand xs">REWARD:</div><div class="hand xl pulse" style="--w:1.1s;--d:1s;color:#ff9a5a;text-shadow:0 0 4cqw #ff6a2a,0 0 10cqw #d8452f">REDLINE</div>`) },
    { id: "level", name: "LEVEL 1 → 2", sub: "The bar fills once, slowly", text: "LEVEL 1 → 2",
      html: () => plate("night", "Level up", `<div class="hand">LEVEL 1 → 2</div><div class="bar"><i></i></div>`) },
    { id: "myturn", name: "My turn.", sub: "Kagari says it out loud, the plate echoes it", text: "My turn.",
      html: () => `<div class="bg garage"></div><div class="glitch" style="place-items:end center;padding-bottom:22cqw"><div class="hand xl" style="--d:1.1s;--w:.4s">My turn.</div></div>` },
    { id: "boss", name: "QUEST: Kill the boss", sub: "The hook into Episode 2", text: "QUEST: Kill the boss",
      html: () => plate("rift up", "New quest", `<div class="hand">QUEST:</div><div class="hand s" style="--w:1s;--d:1.4s;color:#e0c2ff;text-shadow:0 0 3cqw #b05aff,0 0 9cqw #b05aff">Kill the boss</div>`) },
    { id: "unknown", name: "REWARD: ???", sub: "Nobody knows what this one is yet", text: "REWARD: ???",
      html: () => plate("black", "Reward", `<div class="hand xs">REWARD:</div><div class="hand xl" style="--w:1.1s;--d:.8s">???</div>`) },
    { id: "kagari", name: "Kagari?", sub: "Flashes for one frame, so blink and it's gone", text: "Kagari?",
      html: () => `<div class="bg black"></div><div class="glitch"><b>Kagari?</b></div>` },
    { id: "warn", name: "RIFT: LAST TRAIN, CLASS B", sub: "Every phone in the garage lights up at once", text: "RIFT: LAST TRAIN, CLASS B",
      html: () => `<div class="bg black"></div><div class="ph"><div class="scrn"><div class="stat"><span>11:58</span><span>▮▮▮ ◔</span></div><div class="clock">11:58</div><div class="date">p.m.</div>
        <div class="alert"><div class="ah"><i>!</i></div><h5>RIFT: LAST TRAIN<br>CLASS B</h5></div></div></div>` },
    { id: "call", name: "Incoming call from KAGARI", sub: "Mina lets it ring", text: "Incoming call\nKAGARI",
      html: () => `<div class="bg black"></div><div class="ph"><div class="call"><div class="who"><small>Incoming call</small><h4>KAGARI</h4><div class="av"></div></div>
        <div class="row"><span><i class="dec">✕</i>Decline</span><span><i class="acc">✆</i>Accept</span></div></div></div>` },
    { id: "lock", name: "Lock screen with a voicemail", sub: "Right after the call is declined", text: "1 voicemail",
      html: () => `<div class="bg black"></div><div class="ph"><div class="scrn" style="background:#08080b"><div class="clock" style="margin-top:30cqw;color:rgba(236,226,210,.55)">11:58</div>
        <div style="position:absolute;left:50%;bottom:20cqw;transform:translateX(-50%);display:flex;gap:2cqw;align-items:center;padding:2.4cqw 4cqw;border-radius:9cqw;background:rgba(255,255,255,.07);font-size:3.8cqw;color:rgba(236,226,210,.75);animation:sxFade .6s .6s both;opacity:0"><span style="font-size:5cqw">◌◌</span>1</div></div></div>` },
    { id: "voicemail", name: "Voicemail, 0:11", sub: "Nobody presses play", text: "Voicemail from KAGARI, 0:11",
      html: () => `<div class="bg black"></div><div class="ph"><div class="scrn vm"><div class="stat" style="padding:0"><span></span><span>▮▮ ◔</span></div><h4>Voicemail</h4>
        <div class="it"><b>KAGARI</b><small>0:11</small><div class="wave">${waveBars(28)}</div><div class="prog"><i style="animation-duration:11s"></i></div></div></div></div>` },
    { id: "news", name: "BREAKING: 204 DEAD", sub: "The old CRT in the corner of the garage", text: "BREAKING ///\n204 DEAD AT LANTERN CROSSING\nMISSING: HARU ISHIDA",
      html: () => `<div class="bg night"></div><div class="crt"><div class="pic"></div><div class="lt"><div class="brk">BREAKING ///</div><div class="hl">204 DEAD AT LANTERN CROSSING</div>
        <div class="tick" style="text-align:left;padding-left:3cqw">MISSING: HARU ISHIDA</div></div></div>` },
    { id: "part", name: "Title card, Part 1", sub: "Episode 1, The Last Train", text: "AFTERLIGHT\nEpisode 1: The Last Train\nPart 1",
      html: () => `<div class="bg rain"></div><div class="tc"><h3>AFTERLIGHT</h3><div class="line"></div><div class="ep">Episode 1</div><div class="nm">The Last Train</div><div class="pt">PART 1</div></div>` },
    { id: "end", name: "End card for Episode 2", sub: "Next time: The Boss", text: "AFTERLIGHT\nEpisode 2: The Boss",
      html: () => `<div class="bg up"></div><div class="crack"></div><div class="tc"><h3>AFTERLIGHT</h3><div class="line"></div><div class="ep">Episode 2</div><div class="nm">The Boss</div></div>` },
    { id: "ranks", name: "Bureau rank kiosk", sub: "The six ranks, E up to S", text: "E D C B A S",
      html: () => `<div class="bg rain"></div><div class="ranks">${[["E", "#6f6a76"], ["D", "#8fa7c9"], ["C", "#8fd0a0"], ["B", "#f3b665"], ["A", "#ff8f6a"], ["S", "#b05aff"]].map(([r, c], i) =>
        `<div class="rk" style="background:radial-gradient(circle at 50% 35%,${c}44,#0c0b12 75%);box-shadow:inset 0 0 0 1cqw ${c};color:${c};text-shadow:0 0 4cqw ${c};animation-delay:${i*.12}s"><span>${r}</span></div>`).join("")}</div>` },
    { id: "raid", name: "Live raid chart", sub: "Somebody's rank climbing in real time", text: "Live raid chart",
      html: () => `<div class="bg night"></div><div class="crt" style="top:30%;aspect-ratio:1"><div class="pic" style="background:#0d1014"></div>
        <svg viewBox="0 0 100 100" style="position:absolute;inset:8%;width:84%;height:84%"><g stroke="rgba(236,226,210,.12)" stroke-width=".4">${[20, 40, 60, 80].map(y => `<line x1="0" x2="100" y1="${y}" y2="${y}"/>`).join("")}</g>
        <g fill="rgba(236,226,210,.55)" font-size="5" font-family="Spline Sans">${["S", "A", "B", "C", "D", "E"].map((r, i) => `<text x="1" y="${8 + i*17}">${r}</text>`).join("")}</g>
        <polyline points="8,92 20,88 30,90 40,74 52,70 62,52 72,48 82,30 94,22" fill="none" stroke="#f3b665" stroke-width="1.6" stroke-dasharray="160" stroke-dashoffset="160" style="animation:sxDash 3s .4s ease-out forwards;filter:drop-shadow(0 0 1.5px #f3b665)"/></svg></div>
        <style>@keyframes sxDash{to{stroke-dashoffset:0}}</style>` },
    { id: "gauge", name: "Kagari's fuel gauge", sub: "An old dash gauge, the needle sinking to E", text: "Fuel gauge: E and F only",
      html: () => `<div class="bg garage"></div><div class="gauge">${gaugeSvg}</div><div class="gcap">Kagari's energy readout</div>` },
  ];
  let timers = [], mounted = false;
  const clear = () => { timers.forEach(clearInterval); timers = []; };
  function play(card){
    const f = card.querySelector(".frame"), s = LIST[+card.dataset.i];
    f.innerHTML = `<div class="sx">${s.html()}</div>`;
    const tm = f.querySelector("[data-count]");
    if (tm){ let n = +tm.dataset.count; const tick = () => { tm.textContent = `${Math.floor(n/60)}:${String(n%60).padStart(2, "0")}`; tm.classList.toggle("low", n <= 10); };
      // fast-forward to show the whole run in a few seconds, then hold on 0:01 like the shot
      // as cut in the episode: 3:00, 2:59 and counting, a hard jump to 0:03, then 0:02, 0:01, 0:00
      tick(); let k = 0; const seq = [180, 179, 178, 177, 3, 2, 1, 0]; const h = setInterval(() => { k++; if (k >= seq.length){ clearInterval(h); return; } n = seq[k]; tick(); if (n === 3) tm.animate([{ opacity: 0 }, { opacity: 1 }], 120); }, 1000); timers.push(h); }
  }
  function mount(){
    const g = $("sgrid");
    if (!mounted){ // each print gets its own small tilt, tape and drift, seeded by its place on the wall so it never reshuffles
      const rnd = k => { const x = Math.sin(k*91.7 + 13.1)*43758.5453; return x - Math.floor(x); };
      g.innerHTML = LIST.map((s, i) => { const r = (rnd(i) - .5)*4.2, tx = (rnd(i + 40) - .5)*10, ty = rnd(i + 80)*10, tr = (rnd(i + 7) - .5)*14, tape = rnd(i + 3) > .32;
        return `<article class="scr" data-i="${i}" style="--r:${r.toFixed(2)}deg;--tx:${tx.toFixed(1)}px;--ty:${ty.toFixed(1)}px;--tr:${tr.toFixed(1)}deg">
        ${tape ? `<i class="tape"></i>` : `<i class="pin"></i>`}<div class="frame" role="button" tabindex="0" aria-label="Replay ${s.name}"></div>
        <div class="meta"><b>${s.name}</b><small>${s.sub}</small><div class="btns"><button data-k="replay" aria-label="Play ${s.name} again">play it again</button><button data-k="copy">copy the words</button></div></div>
        <span class="no">${String(i + 1).padStart(2, "0")}</span></article>`; }).join("");
      g.addEventListener("click", e => { const card = e.target.closest(".scr"); if (!card) return; const k = e.target.closest("button") && e.target.closest("button").dataset.k;
        if (k === "copy") return APP.copy(LIST[+card.dataset.i].text); play(card); });
      g.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("frame")){ e.preventDefault(); play(e.target.closest(".scr")); } });
      mounted = true; }
    clear(); for (const c of g.children) play(c);
  }
  return { count: LIST.length, list: LIST, mount, stop: clear };
})();
