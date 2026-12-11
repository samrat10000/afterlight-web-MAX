
/* ---------- smooth curves through timed keys (Hermite, non-uniform tangents) ---------- */
function curve(keys, limit = true){ // keys: [{t, v:[...], smooth?}]
  const n = keys.length, D = keys[0].v.length;
  for (let i = 0; i < n; i++){ const k = keys[i]; k.m = new Array(D).fill(0);
    const a = keys[i - 1], b = keys[i + 1];
    if (!a || !b){ const p = a || k, q = b || k; for (let d = 0; d < D; d++) k.m[d] = (q.v[d] - p.v[d])/(q.t - p.t); if (k.rest) k.m.fill(0); continue; }
    const same = (x, y) => x.v.every((v, d) => Math.abs(v - y.v[d]) < 1e-9); if (same(a, k) || same(k, b)) continue;
    const h0 = k.t - a.t, h1 = b.t - k.t;
    for (let d = 0; d < D; d++){ const d0 = (k.v[d] - a.v[d])/h0, d1 = (b.v[d] - k.v[d])/h1; let m = (h1*d0 + h0*d1)/(h0 + h1);
      if (limit && !k.smooth){ if (d0*d1 <= 0) m = 0; else { const c = 3*Math.min(Math.abs(d0), Math.abs(d1)); m = clamp(m, -c, c); } }
      k.m[d] = m; } }
  return { keys, t0: keys[0].t, t1: keys[n - 1].t, at(t, out = new Array(D), dv){
    t = clamp(t, keys[0].t, keys[n - 1].t); let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
    const A = keys[i], B = keys[i + 1], h = B.t - A.t, s = (t - A.t)/h, s2 = s*s, s3 = s2*s;
    const h00 = 2*s3 - 3*s2 + 1, h10 = s3 - 2*s2 + s, h01 = -2*s3 + 3*s2, h11 = s3 - s2;
    for (let d = 0; d < D; d++){ out[d] = h00*A.v[d] + h10*h*A.m[d] + h01*B.v[d] + h11*h*B.m[d];
      if (dv) dv[d] = ((6*s2 - 6*s)*A.v[d] + (3*s2 - 4*s + 1)*h*A.m[d] + (-6*s2 + 6*s)*B.v[d] + (3*s2 - 2*s)*h*B.m[d])/h; }
    return out; } };
}
// C2 spline (continuous acceleration) for the camera: no kinks where keys meet
function curveC2(keys){
  const n = keys.length, D = keys[0].v.length, t = keys.map(k => k.t), M = [];
  for (let d = 0; d < D; d++){ const y = keys.map(k => k.v[d]), h = [], a = new Array(n).fill(0), b = new Array(n).fill(0), c = new Array(n).fill(0), r = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) h.push(t[i + 1] - t[i]);
    const s0 = (y[1] - y[0])/h[0], s1 = (y[n - 1] - y[n - 2])/h[n - 2];
    b[0] = 2*h[0]; c[0] = h[0]; r[0] = 6*((y[1] - y[0])/h[0] - s0);
    for (let i = 1; i < n - 1; i++){ a[i] = h[i - 1]; b[i] = 2*(h[i - 1] + h[i]); c[i] = h[i]; r[i] = 6*((y[i + 1] - y[i])/h[i] - (y[i] - y[i - 1])/h[i - 1]); }
    a[n - 1] = h[n - 2]; b[n - 1] = 2*h[n - 2]; r[n - 1] = 6*(s1 - (y[n - 1] - y[n - 2])/h[n - 2]);
    for (let i = 1; i < n; i++){ const m = a[i]/b[i - 1]; b[i] -= m*c[i - 1]; r[i] -= m*r[i - 1]; }
    const m2 = new Array(n); m2[n - 1] = r[n - 1]/b[n - 1]; for (let i = n - 2; i >= 0; i--) m2[i] = (r[i] - c[i]*m2[i + 1])/b[i];
    M.push(m2); }
  return { keys, at(tt, out = new Array(D)){ tt = clamp(tt, t[0], t[n - 1]); let i = 0; while (i < n - 2 && tt > t[i + 1]) i++;
    const h = t[i + 1] - t[i], A = (t[i + 1] - tt)/h, B = 1 - A;
    for (let d = 0; d < D; d++){ const y0 = keys[i].v[d], y1 = keys[i + 1].v[d], m0 = M[d][i], m1 = M[d][i + 1];
      out[d] = A*y0 + B*y1 + ((A*A*A - A)*m0 + (B*B*B - B)*m1)*h*h/6; }
    return out; } };
}
const K = (t, v, o) => Object.assign({ t, v }, o);

/* ---------- the take: who is where, when ---------- */
const TAKE = 36.2, ENDFADE = 33.2, TELEPORT = 15.0;
const HERO = curve([K(0, [0, 168]), K(3.7, [0, 124]), K(4.9, [1.8, 111]), K(5.8, [5.2, 103.2]), K(6.5, [7.15, 100.7]), K(6.9, TALK.hero), K(TELEPORT, TALK.hero)]);
const HERO_YAW = curve([K(0, [Math.PI]), K(4.0, [Math.PI]), K(5.0, [2.95]), K(5.8, [2.35]), K(6.5, [1.85]), K(6.9, [Math.PI/2]), K(9.2, [Math.PI/2]), K(9.7, [1.45]), K(11.0, [1.45]), K(11.6, [1.62]), K(TELEPORT, [1.62])]);
const VAL_YAW = Math.PI/2; // in the valley he faces Gorai (east)
const SUBS = [[6.95, 9.05, "Genzo", "Riku! Day one, and you're already hungry?"], [9.25, 11.85, "Riku", "Starving. Two bowls, then I'm off to meet the guardians!"]];
const CAPS = [[4.6, 6.6, "星ラーメン", "Hoshi Ramen"], [14.0, 15.95, "見張りの塔", "The Watch Tower"], [20.9, 23.6, "七つの守り神", "The Seven Guardians"], [28.9, 31.2, "雷獅子 ゴライ", "Gorai, the Thunder Lion"]];
const speaking = (T, who) => SUBS.some(s => s[2] === who && T > s[0] + .1 && T < s[1] - .35);

/* camera keys: position, look-at point, horizontal field of view */
const CK = [];
const ck = (t, p, l, f, o) => CK.push(K(t, [...p, ...l, f], o));
ck(0.0, [22, 46, 250], [0, 12, 140], 58); ck(1.1, [9, 24, 214], [0, 5, 140], 56); ck(2.0, [2.6, 7.4, 182], [0, 2.6, 128], 52); ck(2.8, [1.6, 2.6, 147], [0, 1.8, 118], 50);
for (const t of [3.6, 4.1, 4.6, 5.1]){ const [x, z] = HERO.at(t); ck(t, [x + 1.2, 1.7, z + 5.4], [x - .3, 1.5, z - 12], 48); }
ck(5.75, [3.9, 1.78, 106.4], [9.9, 1.6, 96.0], 42);
ck(6.6, [4.2, 1.85, 102.2], [10.3, 1.55, 100.6], 34); ck(9.2, [4.6, 1.8, 102.6], [10.6, 1.52, 100.5], 34); ck(11.4, [5.2, 1.78, 103.0], [9.0, 1.5, 100.4], 40);
ck(12.0, [5.6, 2.0, 103.2], [8.6, 2.4, 97.8], 42); ck(13.0, [5.6, 7.5, 96.5], [4, 8, 52], 50); ck(14.2, [3.2, 19, 64], [0, 26, -110], 54);
ck(15.5, [8, 33, 12], [14, 28, -120], 56); ck(16.8, [52, 41, -22], [150, 18, -40], 58); ck(18.2, [112, 30, -27], [190, 8, -22], 56); ck(19.4, [152, 16, -30], [190, 6, -20], 52);
// the orbit: one turn around the hero among the guardians, easing out
const ORB0 = 20.4, ORB1 = 27.2, PSI = curve([K(ORB0, [3.74]), K(ORB1, [9.55])], false);
PSI.keys[0].m = [1.0]; PSI.keys[1].m = [.3];
function orbitAt(t){ const u = (t - ORB0)/(ORB1 - ORB0), psi = PSI.at(t)[0], r = 17 + 1.8*sin(Math.PI*u), h = lerp(7.2, 6.6, u) + 1.2*sin(Math.PI*u);
  return [VAL.x + r*cos(psi), h, VAL.z + r*sin(psi), VAL.x, .55*h + 1.5, VAL.z, 50]; }
for (let t = ORB0; t < ORB1 + 1e-6; t += .2) CK.push(K(+t.toFixed(2), orbitAt(t), { smooth: true }));
ck(28.3, [182.4, 1.8, -22.3], [238, 16.5, -18.4], 46); ck(30.7, [181.3, 2.3, -22.6], [246, 23, -18.6], 46); ck(33.3, [163, 14, -14.8], [252, 27, -20], 50); ck(34.4, [159, 16.5, -14], [252, 28, -20], 50);
CK.sort((a, b) => a.t - b.t);
{ const p = curve(CK.map(k => K(k.t, k.v.slice(), { smooth: k.smooth }))).at(16.15); CK.push(K(16.15, [p[0], p[1], p[2], 92, 24, -98, 57])); CK.sort((a, b) => a.t - b.t); } // turn toward the valley without bending the flight line
{ const a = CK[0].v, b = CK[1].v, k = .6/(CK[1].t - CK[0].t); CK.unshift(K(-.6, a.map((v, d) => v + (v - b[d])*k))); } // lead-in, so the blend starts already moving
const CAMR = curve(CK);
// a short Gaussian blend over the keyed path: keeps it on the keys' line, removes the small kinks where keys meet
const GK = [-.3, -.225, -.15, -.075, 0, .075, .15, .225, .3].map(o => [o, Math.exp(-o*o/(2*.13*.13))]), GKS = GK.reduce((a, b) => a + b[1], 0), _gk = new Array(7);
const CAM = { at(t, out = new Array(7)){ out.fill(0); for (const [o, w] of GK){ CAMR.at(clamp(t + o, -.6, 34.4), _gk); for (let d = 0; d < 7; d++) out[d] += _gk[d]*w/GKS; } return out; } };
// beasts roar as the orbit brings each one into the middle of the frame (behind the hero, across the valley)
const BEAST_ANGLE = {}; BEAST_SPOTS.forEach(s => BEAST_ANGLE[s.id] = s.a*Math.PI/180);
const ROAR = {}; for (const b of BEASTS){ const want = BEAST_ANGLE[b.id] + Math.PI - .62; let best = ORB0, bd = 9;
  for (let t = ORB0; t < ORB1 - 1.6; t += .02){ const p = PSI.at(t)[0]; let d = ((p - want) % TAU + TAU) % TAU; d = Math.min(d, TAU - d); if (d < bd - 1e-6){ bd = d; best = t; } if (d < .03) break; }
  ROAR[b.id] = best; }
const CHARGE = { gorai: 28.0 }; ["bear", "stag", "ram", "sala", "jelly", "owl"].forEach((id, i) => CHARGE[id] = 28.4 + i*.22);

const _v3 = new THREE.Vector3(), _cv = new Array(7), _cv2 = new Array(7);
function camAt(T, out = _cv){ return CAM.at(T, out); }
function heroAt(T){ if (T >= TELEPORT) return { x: VAL.x, z: VAL.z, yaw: VAL_YAW, speed: 0 };
  const d = [0, 0], p = HERO.at(T, [0, 0], d); return { x: p[0], z: p[1], yaw: HERO_YAW.at(T)[0], speed: Math.hypot(d[0], d[1]) }; }
function vfov(hf, aspect){ const v = 2*Math.atan(Math.tan(hf*Math.PI/360)/aspect)*180/Math.PI; return clamp(v, aspect > 1 ? 50 : 40, 78); }
function setCam(c){ cam.position.set(c[0], c[1], c[2]); _v3.set(c[3], c[4], c[5]); cam.up.set(0, 1, 0); cam.lookAt(_v3);
  const f = vfov(c[6], cam.aspect); if (Math.abs(cam.fov - f) > 1e-4){ cam.fov = f; cam.updateProjectionMatrix(); } }
function headingAt(T){ const c = CAM.at(T, _cv2); return Math.atan2(c[3] - c[0], c[5] - c[2]); }
function rollAt(T){ let d = headingAt(T + .08) - headingAt(T - .08); d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; return clamp(d/.16*.06, -.12, .12); }

/* ---------- direct one moment of the take ---------- */
function direct(T, dt){
  const h = heroAt(T), inV = T >= TELEPORT;
  const acts = {};
  if (!inV){ if (T > 6.9 && T < 9.2) acts.listen = 1; if (T > 9.3 && T < 11.0) acts.talk = 1; if (T >= 11.0 && T < 12.4) acts.cheer = 1; }
  else { if (T < 28.5) acts.stance = 1; else acts.charge = 1; }
  RIKU.mouth = speaking(T, "Riku") ? .35 + .65*Math.abs(sin(T*13)) : 0;
  drive(RIKU, T, dt, h.x, h.z, h.yaw, h.speed, acts);
  const w = s5(28.7, 29.6, T); RIKU.orb.visible = w > .01; RIKU.orb.scale.setScalar(Math.max(w, .01)*(1 + .06*sin(T*11)));
  const cacts = T > 6.9 && T < 9.0 ? { talk: 1 } : T >= 9.0 && T < 12.6 ? { listen: 1 } : {};
  GENZO.mouth = speaking(T, "Genzo") ? .35 + .65*Math.abs(sin(T*12 + 1)) : 0;
  drive(GENZO, T, dt, TALK.cook[0], TALK.cook[1], -Math.PI/2, 0, cacts);
  for (const b of BEASTS){ const r = ROAR[b.id], c = CHARGE[b.id]; driveBeast(b, T, dt, T >= c ? "charge" : (T > r && T < r + 1.6) ? "roar" : "idle"); }
  const c = camAt(T); setCam(c); cam.rotateZ(rollAt(T));
  return c;
}

/* ---------- overlays ---------- */
const UI = { title: $("title"), cap: $("cap"), capJ: $("capJ"), capE: $("capE"), sub: $("sub"), who: $("who"), line: $("line"), cover: $("cover"), card: $("card"), count: $("count"), start: $("start"), play: $("play"), capT: $("capT"), frameT: $("frameT"), stage: $("stage"), loading: $("loading") };
let lastCap = -1, lastSub = -1;
function overlays(T){
  const on = UI.capT.checked;
  UI.title.style.opacity = on ? win(T, .15, 2.7, .4) : 0;
  let ci = -1, co = 0; CAPS.forEach((c, i) => { const o = win(T, c[0], c[1], .35); if (o > co){ co = o; ci = i; } });
  if (ci !== lastCap && ci >= 0){ UI.capJ.textContent = CAPS[ci][2]; UI.capE.textContent = CAPS[ci][3]; lastCap = ci; }
  UI.cap.style.opacity = on ? co : 0; UI.cap.style.transform = `translateY(${(1 - co)*8}px)`;
  let si = -1, so = 0; SUBS.forEach((s, i) => { const o = win(T, s[0], s[1], .2); if (o > so){ so = o; si = i; } });
  if (si !== lastSub && si >= 0){ UI.who.textContent = SUBS[si][2]; UI.line.textContent = SUBS[si][3]; lastSub = si; }
  UI.sub.style.opacity = on ? so : 0;
  UI.cover.style.opacity = Math.max(1 - sm(0, .25, T), sm(ENDFADE, ENDFADE + .8, T));
  UI.card.style.opacity = win(T, ENDFADE + .8, TAKE, .45);
}

/* ---------- frame, size and the menu ---------- */
function fit(){
  const W = innerWidth, H = innerHeight, portraitFrame = UI.frameT.checked && W > H*.75;
  const w = portraitFrame ? Math.round(H*9/16) : W, h = H;
  UI.stage.style.width = w + "px"; UI.stage.style.height = h + "px"; UI.stage.style.setProperty("--u", (Math.min(w, h*.75)/100) + "px");
  renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix();
}
let mode = "menu", T = 0, menuT = 0, countT = 0, last = 0;
function startTake(){ if (mode !== "menu") return; mode = "count"; countT = 0; T = 0; lastCap = lastSub = -1; UI.start.hidden = true; UI.cover.style.opacity = 1; UI.count.textContent = "3";
  RIKU.phase = 0; for (const b of BEASTS){ b.chargeT = -1; for (const a in b.W) b.W[a] = 0; } direct(0, 1/60); }
function stopTake(){ mode = "menu"; UI.start.hidden = false; UI.count.textContent = ""; for (const k of ["title", "cap", "sub", "card"]) UI[k].style.opacity = 0; UI.cover.style.opacity = 0; RIKU.orb.visible = false; }
function menuShot(t, dt){
  const a = 2.2 + t*.035; cam.position.set(cos(a)*120, 52, 40 + sin(a)*120); cam.up.set(0, 1, 0); cam.lookAt(0, 6, 40);
  const f = vfov(60, cam.aspect); if (cam.fov !== f){ cam.fov = f; cam.updateProjectionMatrix(); }
  drive(RIKU, t, dt, 0, 150, Math.PI, 0, {}); drive(GENZO, t, dt, TALK.cook[0], TALK.cook[1], -Math.PI/2, 0, {});
  for (const b of BEASTS) driveBeast(b, t, dt, "idle");
}
function ambient(t, dt){
  PETALS.update(t); const wt = scene.userData.waterTex; if (wt) wt.offset.y = (wt.offset.y - dt*.9) % 1;
  (scene.userData.steam || []).forEach((s, i) => { const k = (t*.35 + i/3) % 1; s.position.y = 2.1 + k*1.6; s.material.opacity = .22*sin(k*Math.PI); s.scale.setScalar(.7 + k*1.1); });
}
function frame(now){
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (now - last)/1000 : 1/60); last = now;
  if (mode === "menu"){ menuT += dt; menuShot(menuT, dt); }
  else if (mode === "count"){ countT += dt; UI.count.textContent = countT < 1 ? "3" : countT < 2 ? "2" : countT < 3 ? "1" : ""; if (countT >= 3){ mode = "play"; T = 0; } else direct(0, dt); }
  else { T += dt; if (T >= TAKE){ stopTake(); return; } direct(T, dt); overlays(T); }
  ambient(mode === "play" ? T : menuT, dt);
  _v3.set(0, 0, -1).applyQuaternion(cam.quaternion); placeSun(cam.position.x + _v3.x*42, cam.position.y + _v3.y*42, cam.position.z + _v3.z*42);
  renderer.render(scene, cam);
}
UI.play.addEventListener("click", startTake);
UI.frameT.addEventListener("change", fit); addEventListener("resize", fit);
addEventListener("keydown", e => { if (e.key === "Escape" && mode !== "menu") stopTake(); if ((e.key === " " || e.key === "Enter") && mode === "menu") startTake(); });
let lastTap = 0; addEventListener("touchend", () => { const n = performance.now(); if (mode !== "menu" && n - lastTap < 320) stopTake(); lastTap = n; }, { passive: true });
addEventListener("dblclick", () => { if (mode !== "menu") stopTake(); });

fit();
if (TEST){ window.__REEL = { THREE, scene, cam, renderer, groundH, RIKU, GENZO, BEASTS, VAL, TALK, STALL, HOUSES, CAM, HERO, ROAR, CHARGE, TELEPORT, TAKE, ORB0, ORB1, direct, camAt, heroAt, vfov, rollAt, overlays, fit, CAPS, SUBS }; }
else { menuShot(0, 1/60); try { renderer.compile(scene, cam); } catch (e) {} UI.loading.hidden = true; UI.start.hidden = false; requestAnimationFrame(frame); }
})();
