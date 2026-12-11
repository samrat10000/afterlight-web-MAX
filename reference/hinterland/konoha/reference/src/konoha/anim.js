/* ============================================================
   KONOHA ACTIONS (KA0) — procedural poses, smooth blends, jutsu FX.
   Bone axes (rest = identity): arm +x swings back, -x forward; armL +z out, armR -z out;
   forearm -x bends the elbow; thigh -x lifts forward; shin +x bends the knee; spine +x leans forward.
   An action is fn(t, rig) -> { bones: {name: [x,y,z]}, hipY, hipZ, face, fx } ; the rig eases toward it.
============================================================ */
const ACT = {};
const sn = Math.sin, cs = Math.cos, PI = Math.PI;
const base = (t, o = {}) => { const b = sn(t*1.6)*.02; return {
  spine: [b*.5, 0, 0], chest: [-b, 0, 0], neck: [0, 0, 0], head: [sn(t*.7)*.03, sn(t*.43)*.06, 0],
  upperArmL: [.04, 0, .1 + b], foreArmL: [-.22, 0, 0], handL: [0, 0, -.05], upperArmR: [.04, 0, -.1 - b], foreArmR: [-.22, 0, 0], handR: [0, 0, .05],
  thighL: [0, 0, .02], shinL: [.02, 0, 0], footL: [-.02, 0, 0], thighR: [0, 0, -.02], shinR: [.02, 0, 0], footR: [-.02, 0, 0], hips: [0, 0, 0] }; };
const pose = (t, over) => Object.assign(base(t), over);
ACT.idle = t => ({ bones: base(t), face: "neutral" });
ACT.walk = (t, r) => { const p = t*5.6, s = sn(p), c = cs(p); return { bones: pose(t, {
  thighL: [-s*.42, 0, .02], shinL: [Math.max(0, c)*.7 + .05, 0, 0], footL: [s*.15, 0, 0],
  thighR: [s*.42, 0, -.02], shinR: [Math.max(0, -c)*.7 + .05, 0, 0], footR: [-s*.15, 0, 0],
  upperArmL: [s*.38, 0, .1], foreArmL: [-.3 - Math.max(0, -s)*.3, 0, 0], upperArmR: [-s*.38, 0, -.1], foreArmR: [-.3 - Math.max(0, s)*.3, 0, 0],
  spine: [.04, -s*.06, 0], chest: [0, s*.1, 0], hips: [0, s*.08, 0], head: [0, -s*.05, 0] }), hipY: Math.abs(c)*.025 - .012, face: "neutral" }; };
ACT.run = (t, r) => { const p = t*10, s = sn(p), c = cs(p); return { bones: pose(t, { // the ninja run: arms swept back, chest low
  thighL: [-s*.85 - .25, 0, .03], shinL: [Math.max(0, c)*1.5 + .2, 0, 0], footL: [s*.3, 0, 0],
  thighR: [s*.85 - .25, 0, -.03], shinR: [Math.max(0, -c)*1.5 + .2, 0, 0], footR: [-s*.3, 0, 0],
  upperArmL: [1.15, 0, .28], foreArmL: [-.15, 0, 0], upperArmR: [1.15, 0, -.28], foreArmR: [-.15, 0, 0],
  spine: [.38, s*.05, 0], chest: [.12, -s*.08, 0], neck: [-.25, 0, 0], head: [-.12, 0, 0] }), hipY: Math.abs(c)*.06 - .08, face: "fierce" }; };
ACT.wave = t => ({ bones: pose(t, { upperArmR: [-.25, 0, -2.5], foreArmR: [-.6 + sn(t*7)*.35, 0, 0], handR: [0, 0, sn(t*7)*.2], head: [-.05, -.1, .06] }), face: "happy" });
ACT.cheer = t => ({ bones: pose(t, { upperArmR: [-.3, 0, -2.7 - sn(t*6)*.15], foreArmR: [-.2, 0, 0], upperArmL: [-.3, 0, 2.7 + sn(t*6)*.15], foreArmL: [-.2, 0, 0], head: [-.25, 0, 0] }), hipY: Math.abs(sn(t*6))*.06, face: "happy" });
ACT.talk = t => ({ bones: pose(t, { upperArmR: [-.35 - sn(t*2.2)*.15, 0, -.25], foreArmR: [-1.1 + sn(t*3.1)*.25, 0, 0], handR: [0, 0, .4], head: [sn(t*1.8)*.05, sn(t*.9)*.12, 0] }), face: (t*3.3 % 1) < .5 ? "talk" : "neutral" });
ACT.handsign = t => { const k = Math.floor(t*2.2) % 4; return { bones: pose(t, {
  upperArmL: [-.55, 0, -.32 + k*.02], foreArmL: [-1.55, -.2, 0], handL: [0, -.6, -.1], upperArmR: [-.55, 0, .32 - k*.02], foreArmR: [-1.55, .2, 0], handR: [0, .6, .1],
  spine: [.05, 0, 0], head: [.12, 0, 0], thighL: [-.1, 0, .12], thighR: [.05, 0, -.12], shinL: [.15, 0, 0] }), hipY: -.02, face: "fierce", fx: "chakra" }; };
ACT.rasengan = t => ({ bones: pose(t, { upperArmR: [-1.35, 0, -.05], foreArmR: [-.2, 0, 0], handR: [0, 0, -.2], upperArmL: [-1.0, 0, -.45], foreArmL: [-.75, 0, 0], handL: [0, 0, 0],
  spine: [.18, .2, 0], chest: [.05, .1, 0], thighL: [-.55, 0, .1], shinL: [.6, 0, 0], thighR: [.35, 0, -.08], shinR: [.25, 0, 0], head: [-.12, -.25, 0] }), hipY: -.08, face: "fierce", fx: "rasengan" });
ACT.chidori = t => ({ bones: pose(t, { upperArmL: [.15, 0, .55], foreArmL: [-.3, 0, 0], upperArmR: [-.6, 0, -.25], foreArmR: [-.6, 0, 0], handR: [0, 0, 0],
  spine: [.3, -.3, 0], thighL: [-.6, 0, .25], shinL: [.9, 0, 0], thighR: [.45, 0, -.15], shinR: [.4, 0, 0], head: [-.3, .3, 0] }), hipY: -.16, face: "fierce", fx: "chidori" });
ACT.fireball = t => ({ bones: pose(t, { upperArmR: [-.9, 0, .25], foreArmR: [-1.9, 0, 0], handR: [0, 0, 0], upperArmL: [.1, 0, .3], spine: [-.12, 0, 0], neck: [-.15, 0, 0], head: [-.2, 0, 0], thighL: [-.35, 0, .15], shinL: [.35, 0, 0], thighR: [.2, 0, -.1] }), hipY: -.04, face: "fierce", fx: "fire" });
ACT.clones = t => ({ ...ACT.handsign(t), fx: "clones" });
ACT.read = t => ({ bones: pose(t, { upperArmR: [-.45, 0, .12], foreArmR: [-1.75, 0, 0], handR: [.2, 0, 0], upperArmL: [.05, 0, .12], foreArmL: [-.35, 0, 0], head: [.28, 0, 0], neck: [.12, 0, 0] }), face: "neutral", props: { book: 1 } });
ACT.heal = t => ({ bones: pose(t, { upperArmL: [-.9, 0, -.12], foreArmL: [-.6, 0, 0], upperArmR: [-.9, 0, .12], foreArmR: [-.6, 0, 0], spine: [.35, 0, 0], head: [.2, 0, 0], thighL: [-.6, 0, .1], shinL: [.9, 0, 0], thighR: [-.2, 0, -.1], shinR: [.5, 0, 0] }), hipY: -.12, face: "neutral", fx: "heal" });
ACT.punch = t => { const k = (t*2.4) % 2, L = k < 1, ph = sn((k % 1)*PI); return { bones: pose(t, {
  upperArmR: [L ? -1.5*ph - .3 : -.4, 0, -.15], foreArmR: [L ? -.15 : -1.9, 0, 0], upperArmL: [!L ? -1.5*ph - .3 : -.4, 0, .15], foreArmL: [!L ? -.15 : -1.9, 0, 0],
  spine: [.15, (L ? 1 : -1)*ph*.4, 0], thighL: [-.4, 0, .15], shinL: [.5, 0, 0], thighR: [.3, 0, -.12], shinR: [.3, 0, 0] }), hipY: -.08, face: "fierce" }; };
ACT.kick = t => { const k = (t*1.3) % 1, ph = sn(Math.min(1, k*1.6)*PI); return { bones: pose(t, {
  thighR: [-1.9*ph, 0, -.1], shinR: [.9 - ph*.85, 0, 0], thighL: [.1, 0, .05], shinL: [.15, 0, 0], spine: [-.2*ph, 0, 0], upperArmL: [-.5, 0, .5], foreArmL: [-1.2, 0, 0], upperArmR: [.5, 0, -.5], foreArmR: [-1.2, 0, 0] }), hipY: -.03, face: "fierce" }; };
ACT.sit = t => ({ bones: pose(t, { thighL: [-1.5, 0, .08], shinL: [1.45, 0, 0], footL: [.1, 0, 0], thighR: [-1.5, 0, -.08], shinR: [1.45, 0, 0], footR: [.1, 0, 0], upperArmL: [-.35, 0, .05], foreArmL: [-.9, 0, 0], upperArmR: [-.35, 0, -.05], foreArmR: [-.9, 0, 0], spine: [.05, 0, 0] }), sit: true, face: "neutral" });
ACT.eat = t => { const s = (t*1.4) % 1, up = sn(Math.min(1, s*2)*PI)*.5 + .5; return { bones: pose(t, {
  thighL: [-1.5, 0, .08], shinL: [1.45, 0, 0], thighR: [-1.5, 0, -.08], shinR: [1.45, 0, 0],
  upperArmL: [-.55, 0, -.1], foreArmL: [-1.3, 0, 0], upperArmR: [-.45 - up*.25, 0, -.05], foreArmR: [-1.5 - up*.55, 0, 0], spine: [.2, 0, 0], head: [.25 - up*.1, 0, 0] }), sit: true, face: up > .8 ? "happy" : "talk", props: { chopsticks: 1, bowl: 1 } }; };
ACT.meditate = t => ({ bones: pose(t, { thighL: [-1.45, 0, .95], shinL: [2.45, 0, 0], footL: [0, 0, 0], thighR: [-1.45, 0, -.95], shinR: [2.45, 0, 0], upperArmL: [-.35, 0, .2], foreArmL: [-.7, 0, 0], upperArmR: [-.35, 0, -.2], foreArmR: [-.7, 0, 0], head: [.05 + sn(t*.8)*.02, 0, 0] }), sitFloor: true, face: "blink" });
ACT.lie = t => ({ bones: pose(t, { upperArmL: [-2.6, 0, .6], foreArmL: [-2, 0, 0], upperArmR: [-2.6, 0, -.6], foreArmR: [-2, 0, 0], thighL: [-.6, 0, .05], shinL: [1.1, 0, 0], thighR: [0, 0, -.05] }), lie: true, face: "blink" });
ACT.cook = t => ({ bones: pose(t, { upperArmR: [-.6 + sn(t*4)*.12, 0, -.15 + cs(t*4)*.12], foreArmR: [-1.0, 0, 0], upperArmL: [-.4, 0, .15], foreArmL: [-1.2, 0, 0], spine: [.2, 0, 0], head: [.25, 0, 0] }), face: "happy", props: { ladle: 1 } });
ACT.sweep = t => ({ bones: pose(t, { upperArmR: [-.5 + sn(t*2.5)*.3, 0, .1], foreArmR: [-.8, 0, 0], upperArmL: [-.9 + sn(t*2.5)*.3, 0, -.2], foreArmL: [-.5, 0, 0], spine: [.25, sn(t*2.5)*.15, 0] }), face: "neutral", props: { broom: 1 } });
ACT.bow = t => ({ bones: pose(t, { spine: [.45, 0, 0], chest: [.15, 0, 0], head: [.15, 0, 0], upperArmL: [0, 0, .02], upperArmR: [0, 0, -.02], foreArmL: [-.1, 0, 0], foreArmR: [-.1, 0, 0] }), face: "blink" });
ACT.throw = t => { const k = (t*1.1) % 1, w = k < .6 ? k/.6 : 1 - (k - .6)/.4*1.0; return { bones: pose(t, { upperArmR: [TK.lerp(.9, -1.5, k < .6 ? 0 : (k - .6)/.4), 0, -.5], foreArmR: [-1.2*w, 0, 0], upperArmL: [-.9, 0, .3], foreArmL: [-.4, 0, 0], spine: [.1, -.4 + (k > .6 ? .7 : 0), 0], thighL: [-.5, 0, .1], shinL: [.5, 0, 0], thighR: [.3, 0, 0] }), hipY: -.05, face: "fierce", fx: k > .6 && k < .7 ? "kunai" : null }; };
ACT.crouch = t => ({ bones: pose(t, { thighL: [-1.7, 0, .25], shinL: [2.2, 0, 0], footL: [-.4, 0, 0], thighR: [-1.2, 0, -.2], shinR: [2.4, 0, 0], footR: [-.6, 0, 0], spine: [.35, 0, 0], upperArmR: [-.9, 0, -.1], foreArmR: [-.5 + sn(t*3)*.2, 0, 0], head: [.2, 0, 0] }), hipY: -.42, face: "happy" });
ACT.stretch = t => ({ bones: pose(t, { upperArmR: [-.2, 0, -2.9], upperArmL: [-.2, 0, 2.9], foreArmR: [-.3, 0, 0], foreArmL: [-.3, 0, 0], spine: [-.1, 0, sn(t*.9)*.25], head: [-.2, 0, 0] }), face: "blink" });
ACT.pushups = t => ({ bones: pose(t, { upperArmL: [-1.5 + sn(t*4)*.3, 0, .2], foreArmL: [-sn(t*4)*.6 - .6, 0, 0], upperArmR: [-1.5 + sn(t*4)*.3, 0, -.2], foreArmR: [-sn(t*4)*.6 - .6, 0, 0], head: [-.3, 0, 0] }), plank: .2 + sn(t*4)*.06, face: "fierce" });
ACT.shadow = t => ({ bones: pose(t, { upperArmL: [-.55, 0, -.25], foreArmL: [-1.55, -.2, 0], upperArmR: [-.55, 0, .25], foreArmR: [-1.55, .2, 0], spine: [.25, 0, 0], thighL: [-.7, 0, .3], shinL: [1.1, 0, 0], thighR: [-.7, 0, -.3], shinR: [1.1, 0, 0], head: [-.1, 0, 0] }), hipY: -.2, face: "neutral", fx: "shadow" });
ACT.byakugan = t => ({ bones: pose(t, { upperArmL: [-1.0, 0, .5], foreArmL: [-.4, 0, 0], upperArmR: [-.2, 0, -.4], foreArmR: [-.8, 0, 0], spine: [.12, -.4, 0], thighL: [-.55, 0, .3], shinL: [.6, 0, 0], thighR: [.2, 0, -.25], shinR: [.4, 0, 0], head: [0, .3, 0] }), hipY: -.1, face: "jutsu", fx: "palm" });
ACT.fang = t => ({ bones: pose(t, { upperArmL: [-1.2, 0, .6], upperArmR: [-1.2, 0, -.6], foreArmL: [-.6, 0, 0], foreArmR: [-.6, 0, 0], spine: [.6, 0, 0], thighL: [-.9, 0, .2], shinL: [1.2, 0, 0], thighR: [-.9, 0, -.2], shinR: [1.2, 0, 0] }), spin: 14, hipY: .1, face: "fierce", fx: "tornado" });
ACT.expand = t => ({ bones: pose(t, { upperArmL: [-.5, 0, 1.2], upperArmR: [-.5, 0, -1.2], foreArmL: [-.5, 0, 0], foreArmR: [-.5, 0, 0], head: [-.2, 0, 0] }), grow: 1 + Math.min(1, (t % 4)/1.2)*.7*(t % 4 < 3 ? 1 : 1 - ((t % 4) - 3)), face: "fierce" });
ACT.summon = t => ({ bones: pose(t, { upperArmR: [-.4, 0, -.2], foreArmR: [-.4, 0, 0], handR: [.6, 0, 0], spine: [.55, 0, 0], thighL: [-1.2, 0, .3], shinL: [1.6, 0, 0], thighR: [-.3, 0, -.2], shinR: [1.9, 0, 0] }), hipY: -.36, face: "fierce", fx: "summon" });
ACT.sand = t => ({ bones: pose(t, { upperArmR: [-1.1, 0, -.4], foreArmR: [-.3, 0, 0], upperArmL: [.05, 0, .1], foreArmL: [-.2, 0, 0] }), face: "neutral", fx: "sand" });
ACT.fan = t => ({ bones: pose(t, { upperArmR: [-2.0 + sn(t*3)*.5, 0, -.3], foreArmR: [-.4, 0, 0], spine: [.1, sn(t*3)*.3, 0] }), face: "fierce", fx: "wind" });
ACT.flowers = t => ({ bones: pose(t, { upperArmL: [-.6, 0, .05], foreArmL: [-1.2, 0, 0], upperArmR: [-.6 + sn(t*1.2)*.1, 0, -.05], foreArmR: [-1.1, 0, 0], spine: [.25, 0, 0], head: [.3, 0, 0] }), face: "happy", props: { flowers: 1 } });
ACT.dance = t => ({ bones: pose(t, { upperArmR: [-.4, 0, -1.6 + sn(t*4)*.6], upperArmL: [-.4, 0, 1.6 + sn(t*4 + 1)*.6], foreArmR: [-.8, 0, 0], foreArmL: [-.8, 0, 0], hips: [0, sn(t*4)*.2, sn(t*4)*.06], thighL: [-Math.max(0, sn(t*4))*.6, 0, .05], shinL: [Math.max(0, sn(t*4))*.8, 0, 0] }), hipY: Math.abs(sn(t*4))*.05, face: "happy" });
ACT.sleep = t => ({ ...ACT.meditate(t), face: "blink" });
ACT.sharingan = t => ({ bones: pose(t, { upperArmR: [-.5, 0, .2], foreArmR: [-2.0, 0, 0], head: [-.05, -.2, 0], spine: [.05, -.2, 0] }), face: "jutsu" });
ACT.gentle = t => { const k = (t*2) % 2, L = k < 1, ph = sn((k % 1)*PI); return { bones: pose(t, {
  upperArmR: [L ? -1.4*ph - .2 : -.2, 0, -.3], foreArmR: [L ? -.1 : -1.2, 0, 0], upperArmL: [!L ? -1.4*ph - .2 : -.6, 0, .4], foreArmL: [-.2, 0, 0],
  spine: [.1, (L ? -1 : 1)*.35, 0], thighL: [-.6, 0, .35], shinL: [.6, 0, 0], thighR: [.3, 0, -.3], shinR: [.4, 0, 0] }), hipY: -.12, face: "jutsu", fx: "palm" }; };
ACT.mind = t => ({ bones: pose(t, { upperArmL: [-1.1, 0, -.3], foreArmL: [-.9, -.3, 0], upperArmR: [-1.1, 0, .3], foreArmR: [-.9, .3, 0], spine: [.05, 0, 0] }), face: "fierce", fx: "chakra" });
ACT.bugs = t => ({ bones: pose(t, { upperArmR: [-1.0, 0, -.3], foreArmR: [-.3, 0, 0], upperArmL: [.05, 0, .15], foreArmL: [-.3, 0, 0] }), face: "neutral", fx: "bugs" });
ACT.paint = t => ({ bones: pose(t, { upperArmR: [-.6, 0, -.1], foreArmR: [-1.2 + sn(t*5)*.2, 0, 0], handR: [0, 0, sn(t*5)*.3], upperArmL: [-.6, 0, .1], foreArmL: [-1.3, 0, 0], spine: [.15, 0, 0], head: [.35, 0, 0] }), face: "neutral", props: { brush: 1 } });
ACT.pipe = t => { const up = Math.max(0, sn(t*.8))**2; return { bones: pose(t, { upperArmR: [-.45 - up*.28, 0, -.05], foreArmR: [-1.45 - up*.62, 0, 0], handR: [.15, 0, 0], head: [.1 - up*.12, 0, 0] }), face: up > .7 ? "blink" : "neutral", props: { pipe: 1 }, fx: "smoke" }; };
ACT.serve = t => ({ bones: pose(t, { upperArmL: [-1.05, 0, -.12], foreArmL: [-.55, 0, 0], upperArmR: [-1.05, 0, .12], foreArmR: [-.55, 0, 0], spine: [.12 + sn(t*1.3)*.03, 0, 0], head: [.1, 0, 0] }), face: "happy", props: { bowl: 1 } });
ACT.drink = t => ({ bones: pose(t, { upperArmR: [-.5, 0, .2], foreArmR: [-1.9 - Math.max(0, sn(t*1.2))*.3, 0, 0], head: [-Math.max(0, sn(t*1.2))*.25, 0, 0] }), face: (sn(t*1.2) > .5 ? "blink" : "happy"), props: { cup: 1 } });
ACT.headpat = t => ({ bones: pose(t, { upperArmR: [-1.3, 0, -.1], foreArmR: [-.8, 0, 0], handR: [.4 + sn(t*5)*.2, 0, 0], spine: [.25, 0, 0], head: [.2, 0, 0] }), face: "happy" });
ACT.pose = t => ({ bones: pose(t, { upperArmR: [-1.4, 0, -.2], foreArmR: [-1.4, 0, 0], handR: [0, 0, 0], upperArmL: [.2, 0, .1], foreArmL: [-1.6, 0, 0], thighR: [-.2, 0, -.15], head: [-.08, 0, -.1] }), face: "happy" }); // nice-guy pose
ACT.shout = t => ({ bones: pose(t, { upperArmR: [-.2, 0, -.6], upperArmL: [-.2, 0, .6], foreArmR: [-1.2, 0, 0], foreArmL: [-1.2, 0, 0], spine: [-.1, 0, 0], head: [-.2, 0, 0] }), face: "fierce" });

/* ---- KA1 driver: ease the skeleton toward the action, handle sitting/lying/spin/props/face ---- */
const TMP_E = new THREE.Euler();
function driveRig(rig, name, t, dt){
  const fn = ACT[name] || ACT.idle, a = fn(t, rig), k = 1 - Math.exp(-dt*(a.snap || 9));
  for (const n in a.bones){ const b = rig.bones[n]; if (!b) continue; const v = a.bones[n];
    b.rotation.x += (v[0] - b.rotation.x)*k; b.rotation.y += (v[1] - b.rotation.y)*k; b.rotation.z += (v[2] - b.rotation.z)*k; }
  const P = rig.P, hips = rig.bones.hips, rest = rig.rest.hips;
  let hy = a.hipY || 0, hz = 0;
  if (a.sit) hy = -(P.leg - P.H*.27)*1 + (rig.seatH ?? 0);
  if (a.sitFloor) hy = -(P.leg - P.H*.06);
  rig.cHy = (rig.cHy ?? 0) + (hy - (rig.cHy ?? 0))*k; hips.position.y = rest.y + rig.cHy;
  const root = rig.bones.root;
  const lie = a.lie ? -PI/2 : 0, plank = a.plank !== undefined ? -PI/2 + .25 : 0;
  root.rotation.x += ((lie || plank) - root.rotation.x)*k;
  root.position.y += ((a.lie ? P.H*.08 : a.plank !== undefined ? a.plank : 0) - root.position.y)*k;
  root.position.z += ((a.lie ? -P.leg : a.plank !== undefined ? -P.leg*.95 : 0) - root.position.z)*k;
  if (a.spin) root.rotation.y += dt*a.spin; else root.rotation.y += (0 - (((root.rotation.y + PI) % (2*PI)) - PI))*k*.5;
  const g = a.grow || 1; rig.cGrow = (rig.cGrow ?? 1) + (g - (rig.cGrow ?? 1))*k; root.scale.setScalar(rig.cGrow);
  if (rig.face){ // blink every few seconds unless the action dictates
    let st = a.face || "neutral"; const bl = (t + (rig.blinkSeed || 0)) % 3.7; if ((st === "neutral" || st === "talk") && bl < .12) st = "blink"; rig.face.setState(st); }
  for (const p in rig.props) rig.props[p].visible = !!(a.props && a.props[p]) || !!rig.props[p].userData.always;
  FX.drive(rig, a.fx, t, dt);
  return a;
}

/* ---- KA2 jutsu FX (sprites + small meshes; all additive, cheap) ---- */
const FX = { tex: {} };
FX.canvasTex = (key, draw, S = 128) => FX.tex[key] || (FX.tex[key] = (() => { const c = document.createElement("canvas"); c.width = c.height = S; draw(c.getContext("2d"), S); const t = new THREE.CanvasTexture(c); return t; })());
FX.glowTex = () => FX.canvasTex("glow", (x, S) => { const g = x.createRadialGradient(S/2, S/2, 0, S/2, S/2, S/2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); });
FX.swirlTex = () => FX.canvasTex("swirl", (x, S) => { x.translate(S/2, S/2); for (let i = 0; i < 5; i++){ x.rotate(PI*2/5); x.beginPath(); for (let a = 0; a < 3; a += .05){ const r = a/3*S*.46; x.lineTo(cs(a*2)*r, sn(a*2)*r); } x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = S*.04; x.stroke(); } });
FX.smokeTex = () => FX.canvasTex("smoke", (x, S) => { for (let i = 0; i < 7; i++){ const a = i/7*PI*2, r = S*.18; const g = x.createRadialGradient(S/2 + cs(a)*r, S/2 + sn(a)*r, 0, S/2 + cs(a)*r, S/2 + sn(a)*r, S*.26); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); } });
FX.sprite = (tex, col, size, add = true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(col), transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.scale.setScalar(size); s.material.toneMapped = false; return s; };
FX.make = {
  rasengan(rig){ const g = new THREE.Group(); g.add(FX.sprite(FX.glowTex(), "#3E8EF0", .34), FX.sprite(FX.swirlTex(), "#BFE6FF", .24), FX.sprite(FX.swirlTex(), "#4F9CF5", .21), FX.sprite(FX.glowTex(), "#E8F6FF", .1));
    const core = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshBasicMaterial({ color: TK.lin("#BFE6FF"), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(core);
    g.position.set(0, -.13*rig.H/1.65, .07); rig.bones.handR.add(g); return g; },
  chidori(rig){ const g = new THREE.Group(), segs = 8, lines = [];
    for (let i = 0; i < 7; i++){ const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segs*3), 3)); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: TK.lin(i % 2 ? "#E8F4FF" : "#7FB8FF"), transparent: true, blending: THREE.AdditiveBlending })); lines.push(l); g.add(l); }
    g.add(FX.sprite(FX.glowTex(), "#6FA8FF", .55)); g.add(FX.sprite(FX.glowTex(), "#FFFFFF", .2)); g.userData.lines = lines;
    g.position.set(0, -.12*rig.H/1.65, 0); rig.bones.handR.add(g); return g; },
  fire(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 16; i++){ const s = FX.sprite(FX.glowTex(), i % 3 ? "#FF8A2A" : "#FFD24A", .3); g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  heal(rig){ const g = new THREE.Group(); g.add(FX.sprite(FX.glowTex(), "#7CF0A0", .5)); g.add(FX.sprite(FX.glowTex(), "#D8FFE0", .22)); rig.bones.chest.add(g); g.position.set(0, -.25, .45); return g; },
  palm(rig){ const g = new THREE.Group(); g.add(FX.sprite(FX.glowTex(), "#A9C8FF", .3)); rig.bones.handR.add(g); g.position.set(0, -.1, .05); return g; },
  chakra(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 10; i++){ const s = FX.sprite(FX.glowTex(), "#6FC0FF", .12); g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  smoke(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 5; i++){ const s = FX.sprite(FX.smokeTex(), "#DDD8D0", .06, false); s.material.opacity = .5; g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  shadow(rig){ const m = new THREE.Mesh(new THREE.PlaneGeometry(.35, 4), new THREE.MeshBasicMaterial({ color: "#14101A", transparent: true, opacity: .75, depthWrite: false })); m.rotation.x = -PI/2; m.position.set(0, .015, 2.1); const g = new THREE.Group(); g.add(m); g.userData.m = m; rig.group.add(g); return g; },
  tornado(rig){ const g = new THREE.Group(); for (let i = 0; i < 3; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(.5 - i*.08, .25, 1.6, 18, 1, true), new THREE.MeshBasicMaterial({ color: TK.lin(i ? "#C9B79A" : "#E8DCC8"), transparent: true, opacity: .25, side: THREE.DoubleSide, depthWrite: false })); c.position.y = .8; g.add(c); } rig.group.add(g); return g; },
  sand(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 40; i++){ const s = FX.sprite(FX.glowTex(), "#D9B878", .07, false); s.material.opacity = .8; g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  bugs(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 40; i++){ const s = FX.sprite(FX.glowTex(), "#2A2830", .035, false); g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  wind(rig){ return FX.make.tornado(rig); },
  summon(rig){ const g = new THREE.Group(); g.userData.parts = []; for (let i = 0; i < 12; i++){ const s = FX.sprite(FX.smokeTex(), "#F2EEE8", .6, false); s.material.opacity = .9; g.add(s); g.userData.parts.push(s); } rig.group.add(g); return g; },
  clones(rig){ const g = FX.make.summon(rig); g.userData.clones = true; return g; },
  kunai(rig){ const g = new THREE.Group(); g.add(TK.mesh([[TK.xf(new THREE.ConeGeometry(.018, .12, 4), [0, 0, 0], [PI/2, 0, 0]), "#9AA4B0"], [TK.xf(new THREE.CylinderGeometry(.008, .008, .08, 6), [0, 0, -.09], [PI/2, 0, 0]), "#3A3030"]])); rig.group.add(g); return g; },
};
FX.drive = function(rig, name, t, dt){
  rig.fx = rig.fx || {};
  for (const n in rig.fx) if (n !== name){ const f = rig.fx[n]; f.userData.fade = Math.max(0, (f.userData.fade ?? 1) - dt*3); f.visible = f.userData.fade > .02; f.scale.setScalar(Math.max(.001, f.userData.fade)); }
  if (!name) return;
  const f = rig.fx[name] || (rig.fx[name] = FX.make[name](rig)); f.visible = true;
  f.userData.fade = Math.min(1, (f.userData.fade ?? 0) + dt*2.5); f.scale.setScalar(f.userData.fade);
  const H = rig.H;
  if (name === "rasengan"){ f.children[1].material.rotation = t*9; f.children[2].material.rotation = -t*13; const s = 1 + sn(t*30)*.06; f.children[0].scale.setScalar(.34*s); }
  if (name === "chidori"){ for (const l of f.userData.lines){ const p = l.geometry.attributes.position; let x = 0, y = 0, z = 0; const dir = [Math.random() - .5, Math.random() - .5, Math.random() - .5];
      for (let i = 0; i < p.count; i++){ p.setXYZ(i, x, y, z); x += dir[0]*.12 + (Math.random() - .5)*.08; y += dir[1]*.12 + (Math.random() - .5)*.08; z += dir[2]*.12 + (Math.random() - .5)*.08; } p.needsUpdate = true; }
    f.children[7].scale.setScalar(.5 + Math.random()*.15); }
  if (name === "fire"){ f.userData.parts.forEach((s, i) => { const ph = (t*1.2 + i/16) % 1; s.position.set(sn(i*7.3)*.2*ph, H*.86 + sn(i*3.1)*.15*ph, .25 + ph*2.6); s.scale.setScalar(.15 + ph*.95); s.material.opacity = 1 - ph; }); }
  if (name === "chakra"){ f.userData.parts.forEach((s, i) => { const ph = (t*.8 + i/10) % 1, a = i*2.4 + t; s.position.set(cs(a)*.35, ph*H*.9, sn(a)*.35); s.material.opacity = sn(ph*PI)*.8; }); }
  if (name === "smoke"){ f.userData.parts.forEach((s, i) => { const ph = (t*.35 + i/5) % 1; s.position.set(-.05 + ph*.05, H*.86 + ph*.5, .2 + ph*.1); s.scale.setScalar(.04 + ph*.2); s.material.opacity = (1 - ph)*.5; }); }
  if (name === "shadow"){ const m = f.userData.m; const L = 1 + (sn(t*.8)*.5 + .5)*3; m.scale.y = L/4; m.position.z = .4 + L/2; }
  if (name === "tornado" || name === "wind"){ f.rotation.y = t*12; f.children.forEach((c, i) => c.rotation.y = -t*(4 + i*3)); }
  if (name === "sand"){ f.userData.parts.forEach((s, i) => { const a = t*(1.2 + (i % 5)*.2) + i*.9, r = .5 + (i % 7)*.08, h = .2 + ((i*.37 + t*.15) % 1)*1.6; s.position.set(cs(a)*r, h, sn(a)*r); }); }
  if (name === "bugs"){ f.userData.parts.forEach((s, i) => { const a = t*(2 + (i % 4)*.6) + i*1.7, r = .3 + (i % 9)*.07; s.position.set(.35 + cs(a)*r, 1.1 + sn(a*1.3)*.3, .4 + sn(a)*r); }); }
  if (name === "summon" || name === "clones"){ const ph = (t*.5) % 1; f.userData.parts.forEach((s, i) => { const a = i/12*PI*2; const r = .3 + ph*1.2; s.position.set(cs(a)*r + (name === "clones" ? (i % 2 ? 1.2 : -1.2) : 0), .3 + sn(i*1.3)*.3 + ph*.4, (name === "clones" ? 0 : 1.2) + sn(a)*r); s.scale.setScalar(.4 + ph*1.0); s.material.opacity = (1 - ph)*.9; }); }
  if (name === "kunai"){ const ph = (t*1.1) % 1; f.position.set(-.2, H*.75, .3 + Math.max(0, ph - .6)*14); }
};
