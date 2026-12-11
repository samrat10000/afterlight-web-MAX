/* FEEL reference (docs/plan/FEEL.md). Extracted from the concept demos' engine, three r128.
   `E` is the demo engine object (E.height = terrain height, E.instance/E.bake = instanced pools, E.t = time).
   Port the NUMBERS and the order of operations; the game's own physics/useVehicle replace E.vehicle's arcade bits.
   Banners: BUMPS · ROCKS · SCATTER · VEHICLE (suspension inside, after "// ---- suspension"). */

/* ============ BUMPS + ROCKS + SCATTER ============ */
/* ---------- bumps: rocks, roots and ruts the wheels can feel (E.addBump / E.rocks) ---------- */
E.bumps = new Map();
const bkey = (x, z) => (Math.floor(x/4) + 4096)*8192 + Math.floor(z/4) + 4096;
E.addBump = (x, z, r, h) => { for (let a = Math.floor((x - r)/4); a <= Math.floor((x + r)/4); a++) for (let b = Math.floor((z - r)/4); b <= Math.floor((z + r)/4); b++){ const k = (a + 4096)*8192 + b + 4096; if (!E.bumps.has(k)) E.bumps.set(k, []); E.bumps.get(k).push([x, z, r, h]); } };
E.bumpAt = (x, z, rough = 0) => {
  let h = rough ? rough*(n3(x*1.9, 0, z*1.9)*.7 + n3(x*5.3, 3, z*5.3)*.3) : 0;
  const l = E.bumps.get(bkey(x, z)); if (l) for (const [bx, bz, r, bh] of l){ const d = Math.hypot(x - bx, z - bz); if (d < r) h += bh*(Math.cos(d/r*Math.PI) + 1)/2; }
  return h;
};
// soft rocks scattered naturally: clumps, random size, tilt and yaw; each one is a bump the wheels ride over
E.rocks = function(pts, o = {}){
  const R = rng(o.seed || 7), kinds = [0, 1, 2].map((i) => { const g = new THREE.Group(); const geo = blob(.5, 2, .28, 1.3, 31 + i*17 + (o.seed || 0)); geo.scale(1, .55 + i*.1, .85);
    paintSmooth(geo, (q, n) => tone3(C(o.dark || "#6F6A62"), C(o.mid || "#9A948A"), C(o.light || "#C9C2B4"), n.y*.5 + .4, n3(q.x*4, q.y*4, q.z*4)*.15)); add(g, geo, softMat({ rough: .9 }), [0, .12, 0]); return { g, m: [] }; });
  for (const p of pts){ const s = p.s ?? (.15 + R()*R()*.6), k = kinds[Math.floor(R()*3)];
    k.m.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, E.height(p.x, p.z) - s*.12, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - .5)*.4, R()*6.28, (R() - .5)*.4)), new THREE.Vector3(s, s, s)));
    if (o.bump !== false) E.addBump(p.x, p.z, s*.55, s*.42); }
  for (const k of kinds) if (k.m.length) E.instance(E.bake(k.g), k.m, { cell: 60, far: o.far || 400 });
};
// natural scatter: Poisson-ish clumps (never rows). Returns [{x, z, s, yaw, k}] for k kinds.
E.scatter = function({ n, seed = 1, area, ok = () => true, clump = .6, spread = 6, kinds = 1, minD = 1.2, s = [.7, 1.3] }){
  const R = rng(seed), out = [], grid = new Map(), cell = minD, key = (x, z) => Math.floor(x/cell) + "," + Math.floor(z/cell);
  const free = (x, z) => { const cx = Math.floor(x/cell), cz = Math.floor(z/cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++){ const l = grid.get((cx + a) + "," + (cz + b)); if (l) for (const q of l) if (Math.hypot(q.x - x, q.z - z) < minD) return false; } return true; };
  let tries = 0, seedP = null;
  while (out.length < n && tries++ < n*30){
    let x, z;
    if (seedP && R() < clump){ const a = R()*6.28, r = spread*Math.sqrt(R()); x = seedP.x + Math.cos(a)*r; z = seedP.z + Math.sin(a)*r; }
    else { const p = area(R); x = p[0]; z = p[1]; seedP = { x, z }; }
    if (!ok(x, z) || !free(x, z)) continue;
    const q = { x, z, s: s[0] + (s[1] - s[0])*R()*R()*1.4, yaw: R()*6.28, k: Math.floor(R()*kinds) }; q.s = Math.min(q.s, s[1]);
    out.push(q); const kk = key(x, z); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(q);
  }
  return out;
};


/* ============ VEHICLE (arcade drive + suspension) ============ */
E.vehicle = function(model, o = {}){
  const v = { x: o.x || 0, z: o.z || 0, yaw: o.yaw || 0, speed: 0, y: 0, pitch: 0, roll: 0, steer: 0, model, max: o.max || 18, accel: o.accel || 9, steerRate: o.steerRate || 1.7, wb: o.wb || 2.4, tr: o.tr || 1.4, clamp: o.clamp, solid: o.solid };
  E.scene.add(model); model.traverse((m) => { if (m.isMesh){ m.castShadow = true; m.receiveShadow = true; } });
  const GH = o.ground || E.height, NOIN = { th: 0, st: 0, brake: true };
  v.update = (dt) => {
    const a = v.parked ? NOIN : E.axis(); v.steer += (a.st - v.steer)*(1 - Math.exp(-7*dt));
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    const slope = (GH(v.x + fx*1.5, v.z + fz*1.5) - GH(v.x - fx*1.5, v.z - fz*1.5))/3;
    if (a.brake) v.speed -= Math.sign(v.speed)*Math.min(Math.abs(v.speed), 26*dt);
    else if (a.th > 0) v.speed += a.th*v.accel*(1 - Math.max(0, v.speed)/v.max)*dt;
    else if (a.th < 0) v.speed += a.th*(v.speed > 0 ? 16 : 5)*dt;
    else v.speed -= Math.sign(v.speed)*Math.min(Math.abs(v.speed), 3*dt);
    v.speed -= slope*9.8*.45*dt; v.speed = Math.max(-7, Math.min(v.max, v.speed));
    const grip = o.walk ? 1 : Math.min(1, Math.abs(v.speed)/4)*(1 - .35*Math.abs(v.speed)/v.max);
    v.yaw += v.steer*v.steerRate*grip*dt*Math.sign(v.speed || 1);
    let nx = v.x + fx*v.speed*dt, nz = v.z + fz*v.speed*dt;
    if (v.solid && v.solid(nx, nz)){ v.speed *= -.2; nx = v.x; nz = v.z; }
    if (v.clamp){ const c = v.clamp(nx, nz); nx = c[0]; nz = c[1]; }
    v.x = nx; v.z = nz;
    // ---- suspension: every wheel feels the ground (rocks, ruts, grain); the body follows on
    //      critically damped springs (settles, never bounces), squats on throttle, dives on
    //      brakes and leans out of turns. Wheels move up and down in their arches.
    const ud = model.userData, cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), rough = o.rough ?? (o.walk ? 0 : .014);
    if (!v.cp){
      v.cp = ud.wheels ? ud.wheels.map((w) => { w.y0 = w.pivot.position.y; return { lx: w.pivot.position.x, lz: w.pivot.position.z, w }; })
        : [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ lx: a*v.tr/2, lz: b*v.wb/2 }));
      v.vy = 0; v.vp = 0; v.vr = 0; v.ps = v.speed; v.py = v.yaw;
    }
    let hF = 0, hB = 0, hL = 0, hR = 0, nF = 0, nB = 0, nL = 0, nR = 0, zF = 0, zB = 0, xL = 0, xR = 0, hm = 0;
    for (const c of v.cp){
      c.g = GH(v.x + c.lx*cy + c.lz*sy, v.z - c.lx*sy + c.lz*cy) + E.bumpAt(v.x + c.lx*cy + c.lz*sy, v.z - c.lx*sy + c.lz*cy, rough);
      hm += c.g;
      if (c.lz <= 0){ hF += c.g; nF++; zF += c.lz; } if (c.lz >= 0){ hB += c.g; nB++; zB += c.lz; }
      if (c.lx >= 0){ hR += c.g; nR++; xR += c.lx; } if (c.lx <= 0){ hL += c.g; nL++; xL += c.lx; }
    }
    hm /= v.cp.length; hF /= nF || 1; hB /= nB || 1; hR /= nR || 1; hL /= nL || 1;
    const L = Math.max(.3, zB/(nB || 1) - zF/(nF || 1)), T = Math.max(.2, xR/(nR || 1) - xL/(nL || 1));
    const acc = dt > 0 ? (v.speed - v.ps)/dt : 0; let yr = v.yaw - v.py; while (yr > Math.PI) yr -= Math.PI*2; while (yr < -Math.PI) yr += Math.PI*2;
    const lat = dt > 0 ? yr/dt*v.speed : 0; v.ps = v.speed; v.py = v.yaw;
    const tY = hm, tP = Math.atan2(hF - hB, L) + (o.walk ? 0 : Math.max(-.035, Math.min(.035, acc*.0045))),
      tR = (ud.lean || o.walk ? 0 : Math.atan2(hR - hL, T)) - (o.walk || ud.lean ? 0 : Math.max(-.055, Math.min(.055, lat*.011)));
    const spring = (x, vx, t, K) => { vx += (K*(t - x) - 2*Math.sqrt(K)*vx)*dt; return [x + vx*dt, vx]; };
    if (dt > 0 && !o.walk){ [v.y, v.vy] = spring(v.y, v.vy, tY, 120); [v.pitch, v.vp] = spring(v.pitch, v.vp, tP, 80); [v.roll, v.vr] = spring(v.roll, v.vr, tR, 80); }
    else { const k = 1 - Math.exp(-12*dt); v.y += (tY - v.y)*k; v.pitch += (tP - v.pitch)*k; v.roll += (tR - v.roll)*k; }
    const travel = o.travel || .1; v.y = Math.max(v.y, tY - travel*.8);   // never sink through a rock
    const idle = !o.walk && !v.parked && Math.abs(v.speed) < .3 ? Math.sin((E.t || 0)*47)*.0012 : 0;   // engine idle shiver
    model.position.set(v.x, v.y + idle, v.z);
    model.rotation.set(0, 0, 0); model.rotateY(v.yaw); model.rotateX(v.pitch); model.rotateZ(v.roll);
    // wheels: spin with distance, steer, and ride up and down over what's under them
    for (const c of v.cp){ if (!c.w) continue; const w = c.w;
      w.spin.rotation.x -= v.speed*dt/w.r; if (w.steer) w.pivot.rotation.y = v.steer*.45;
      const off = c.g - (v.y + (-c.lz)*Math.sin(v.pitch) + c.lx*Math.sin(v.roll));
      w.pivot.position.y = w.y0 + Math.max(-travel, Math.min(travel, off));
    }
    if (ud.lean){ v.lean = (v.lean || 0) + (v.steer*ud.lean*Math.min(1, Math.abs(v.speed)/8)*.32 - (v.lean || 0))*(1 - Math.exp(-5*dt)); model.rotateZ(v.lean); }
  };
  return v;
};

