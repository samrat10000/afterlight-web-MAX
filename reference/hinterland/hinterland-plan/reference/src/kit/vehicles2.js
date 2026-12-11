/* ============================================================
   VEHICLES 2 — soft refits + new vehicles (port to src/game/vehicle/<name>/<Name>Model.ts)
   Forward = -Z, origin = ground under the axle midpoint. Visual only: colliders + tuning stay in
   useVehicle/tuning.ts (sheet in docs/plan/MODELS.md lists the collider box and the FEEL row).
============================================================ */

/* ---------- soft wheel (V0: use for EVERY vehicle in the soft pass; replaces buildWheel's 22 hard tread boxes with a rounded tyre + soft rim) ---------- */
function buildSoftWheel(r = .46, w = .32, rimHex = "#D8D2C4"){
  const g = new THREE.Group();
  const tyre = rcyl(r, r, w, w*.42, 32); tyre.rotateZ(Math.PI/2);
  // tread = colour ripple around the circumference, not geometry
  paintSmooth(tyre, (v) => { const a = Math.atan2(v.y, v.z); return mixC(C("#262422"), C("#3A3734"), (Math.sin(a*22) > .3 ? .6 : 0) * (Math.abs(v.x) < w*.35 ? 1 : .2)); });
  add(g, tyre, softMat({ rough: .95 }));
  const rim = rcyl(r*.58, r*.58, w*.9, .03, 24); rim.rotateZ(Math.PI/2);
  paintSmooth(rim, (v, n) => mixC(C(rimHex).multiplyScalar(.7), C(rimHex), Math.abs(n.x)*.6 + .3));
  add(g, rim, softMat({ rough: .5 }));
  const hub = rcyl(r*.2, r*.24, w*.98, .03, 16); hub.rotateZ(Math.PI/2); paintSmooth(hub, () => C("#6F6A61")); add(g, hub, softMat({ rough: .45 }));
  return g;
}

/* ============ V1 HAKO (NEW: kei mini-truck, the Japan journeys' workhorse). 3.4 × 1.48 × 1.8 m,
   cab-over, flat bed with drop sides, paint "Hako white" #ECE7DA or "Pale mint" #A9C9B5.
   Feel: light, nimble, tops out at 16 m/s, steer 1.9 rad/s, bed carries 4 crates / 12 persimmon baskets. ============ */
function buildHako(paint = "#ECE7DA"){
  const g = new THREE.Group(), body = [C(paint).multiplyScalar(.75), C(paint), C(paint).lerp(new THREE.Color(1, 1, 1), .4)], trim = [C("#2B2C2C"), C("#3B3C3C"), C("#5A5B5A")];
  const P = (geo, pal, b = 0) => paintSmooth(geo, (v, n) => tone3(pal[0], pal[1], pal[2], n.y*.35 + .45 + b, 0));
  // cab-over: a tall soft box with a big rounded nose and a wrap-around glass band
  const cab = rbox(1.46, 1.32, 1.3, .2, 5), cp = cab.attributes.position;
  for (let i = 0; i < cp.count; i++){ const y = cp.getY(i), z = cp.getZ(i); if (z < 0 && y > .1) cp.setZ(i, z + (y - .1)*.18); }
  cab.computeVertexNormals();
  paintSmooth(cab, (v, n) => { const glass = v.y > .02 && v.y < .5 && (v.z < -.2 || Math.abs(v.x) > .6) && Math.abs(n.y) < .75; return glass ? mixC(C("#3E5862"), C("#A4C2CB"), n.y*.6 + .5) : tone3(body[0], body[1], body[2], n.y*.35 + .5, 0); });
  add(g, cab, softMat({ rough: .45 }), [0, 1.18, -.95]);
  add(g, P(rbox(1.5, .22, 1.36, .08, 3), trim), softMat(), [0, .52, -.95]);      // lower cab skirt
  // bed: floor + 3 drop sides (rounded), tailgate
  add(g, P(rbox(1.46, .1, 1.9, .03, 2), body, -.1), softMat(), [0, .72, .7]);
  for (const sx of [-.71, .71]) add(g, P(rbox(.05, .32, 1.9, .02, 2), body), softMat(), [sx, .92, .7]);
  add(g, P(rbox(1.46, .32, .05, .02, 2), body), softMat(), [0, .92, 1.64]);
  add(g, P(rbox(1.46, .5, .06, .02, 2), trim), softMat(), [0, 1.1, -.24]);       // guard frame behind cab
  // round headlights, orange indicators, a small chrome bumper
  for (const sx of [-.52, .52]){ add(g, new THREE.CircleGeometry(.11, 24), glow("#FFE7B4", 1.1), [sx, .82, -1.64], [0, Math.PI, 0]); add(g, new THREE.CircleGeometry(.05, 16), glow("#F4A24A", .5), [sx*1.18, .82, -1.62], [0, Math.PI, 0]); }
  add(g, P(rbox(1.5, .14, .12, .05, 2), [C("#8E918F"), C("#C3C5C2"), C("#E7E8E5")]), softMat({ rough: .3 }), [0, .62, -1.66]);
  // mirrors on stalks
  for (const sx of [-1, 1]) add(g, P(rbox(.06, .16, .12, .03, 2), trim), softMat(), [sx*.84, 1.3, -1.4]);
  // a persimmon basket + a folded tarp in the bed (cargo shows life)
  add(g, paintSmooth(rcyl(.26, .2, .26, .05, 16), () => C("#B78A55")), softMat(), [-.35, .9, .55]);
  for (let i = 0; i < 6; i++) add(g, paintSmooth(blob(.065, 2, .05), () => C("#E8823A")), softMat(), [-.35 + Math.cos(i)*.12, 1.05, .55 + Math.sin(i)*.12]);
  add(g, paintSmooth(rbox(.6, .14, .7, .06, 3), () => C("#5F7A63")), softMat(), [.33, .84, 1.05]);
  // ---- detail pass (sam: "every single thing should be there") ----
  const dk = softSolid("#2B2C2C", { rough: .8 }), chrome = softSolid("#D9DCDA", { rough: .22, metal: .8 }), seam = softSolid("#5A5B5A");
  add(g, rbox(1.12, .14, 2.7, .04, 2), dk, [0, .42, .2]);                                   // ladder chassis
  for (const z of [-1.05, 1.0]) add(g, rcyl(.04, .04, 1.2, .01, 8), dk, [0, .3, z], [0, 0, Math.PI/2]); // axles
  for (const sx of [-1, 1]) for (const z of [-1.05, 1.0]) add(g, new THREE.TorusGeometry(.355, .045, 8, 22, Math.PI), dk, [sx*.735, .3, z], [0, Math.PI/2, 0]); // wheel arches
  for (const sx of [-1, 1]) add(g, rbox(.2, .22, .02, .01, 1), dk, [sx*.62, .22, 1.38]);   // mud flaps
  for (let i = 0; i < 4; i++) add(g, rbox(.7, .025, .02, .01, 1), dk, [0, .74 + i*.045, -1.655]); // grille slats
  for (const [z, y, r] of [[-1.735, .6, 0], [1.685, .8, Math.PI]]){ add(g, rbox(.38, .2, .02, .01, 1), dk, [0, y, z], [0, r, 0]); add(g, rbox(.34, .16, .025, .01, 1), softSolid("#F1EEE4"), [0, y, z + (r ? .006 : -.006)], [0, r, 0]); } // number plates
  for (const sx of [-1, 1]){
    add(g, rbox(.16, .2, .04, .03, 2), glow("#D2453A", .35), [sx*.6, .95, 1.68]);           // tail lights
    add(g, rbox(.08, .08, .04, .02, 1), glow("#F4A24A", .3), [sx*.6, .78, 1.68]);
    add(g, rbox(.006, .74, .02, .002, 1), seam, [sx*.732, 1.0, -.42]);                     // door seam
    add(g, rbox(.02, .035, .12, .01, 1), chrome, [sx*.745, 1.02, -.58]);                   // door handle
    add(g, rbox(.03, .03, .42, .01, 1), dk, [sx*.73, 1.56, -.95]);                         // rain gutter
    add(g, rbox(.14, .035, .36, .015, 1), dk, [sx*.8, .44, -.92]);                         // side step
    add(g, rcyl(.012, .012, .2, .004, 6), dk, [sx*.79, 1.25, -1.42], [0, 0, Math.PI/2]);   // mirror stalk
    add(g, rcyl(.008, .008, .5, .003, 6), dk, [sx*.28, 1.3, -1.6], [.5, 0, sx*1.2]);      // wipers
    for (const z of [.05, .7, 1.35]) add(g, rbox(.03, .06, .08, .01, 1), chrome, [sx*.745, .82, z]); // drop-side hinges
    for (const z of [.15, 1.5]) add(g, new THREE.TorusGeometry(.03, .008, 6, 10), chrome, [sx*.75, .74, z], [0, Math.PI/2, 0]); // rope hooks
  }
  add(g, rcyl(.032, .032, .32, .008, 10), chrome, [.45, .34, 1.52], [Math.PI/2, 0, 0]);   // exhaust
  add(g, new THREE.CircleGeometry(.05, 16), chrome, [.736, .9, .3], [0, Math.PI/2, 0]);    // fuel cap
  add(g, rcyl(.006, .006, .7, .002, 5), dk, [-.62, 2.0, -1.25], [0, 0, -.12]);             // whip antenna
  add(g, rbox(.05, .07, .015, .01, 1), softSolid("#C8463C"), [.3, 1.36, -1.5]);            // omamori charm on the mirror
  for (const z of [.85, 1.25]) add(g, rcyl(.012, .012, .8, .004, 6), softSolid("#C9B48A"), [.33, .93, z], [0, 0, Math.PI/2]); // rope over the tarp
  // wheels on a suspension rig (vehicles3.js wheels(): pivot moves with the ground, spin rolls, fronts steer)
  if (typeof wheels === "function") wheels(g, [[-.66, -1.05, true], [.66, -1.05, true], [-.66, 1.0], [.66, 1.0]], .3, .17, "#C9C5BA");
  else for (const sx of [-.66, .66]) for (const z of [-1.05, 1.0]){ const w = buildSoftWheel(.3, .17, "#C9C5BA"); w.position.set(sx, .3, z); g.add(w); }
  g.userData.feel = { max: 16, accel: 9, steerRate: 1.9, wb: 2.05, tr: 1.32 };
  return g;
}

/* ============ V2 LOCAL TRAIN CAR (NEW: one-car seaside/rice-field train; runs on rails, you race it gently or wait at crossings).
   16 × 2.7 × 3.6 m, cream + a single faded colour band, round headlamps, pantograph. ============ */
function buildTrainCar(band = "#5E8F86"){
  const g = new THREE.Group(), cream = [C("#C9C1AE"), C("#E7E0CE"), C("#F7F2E6")];
  const shell = rbox(2.7, 2.7, 16, .45, 5);
  paintSmooth(shell, (v, n) => {
    const win = v.y > .2 && v.y < .95 && Math.abs(n.y) < .6 && (Math.abs(v.z) < 7.4) && ((v.z + 16) % 1.6 > .3 || Math.abs(n.z) > .7);
    if (win) return mixC(C("#3B5560"), C("#A8C3CA"), n.y*.5 + .55);
    if (v.y < -.25 && v.y > -.6) return C(band);
    return tone3(cream[0], cream[1], cream[2], n.y*.35 + .5, 0);
  });
  add(g, shell, softMat({ rough: .5 }), [0, 2.05, 0]);
  for (const z of [-8, 8]) for (const sx of [-.7, .7]) add(g, new THREE.CircleGeometry(.14, 20), glow("#FFE7B4", 1.0), [sx, 1.35, z + Math.sign(z)*.03], [0, z < 0 ? Math.PI : 0, 0]);
  // bogies (soft dark blocks) + pantograph (thin tubes)
  for (const z of [-5.5, 5.5]) add(g, paintSmooth(rbox(2.2, .55, 2.6, .12, 3), () => C("#2E2D2B")), softMat(), [0, .55, z]);
  const pan = [new THREE.Vector3(-.6, 3.45, 0), new THREE.Vector3(0, 4.1, .2), new THREE.Vector3(.6, 3.45, 0)];
  add(g, paintSmooth(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pan), 12, .03, 5), () => C("#3A3A3A")), softMat());
  add(g, paintSmooth(pill(.04, 1.6, 6), () => C("#3A3A3A")), softMat(), [0, 4.12, .2], [0, 0, Math.PI/2]);
  return g;
}
