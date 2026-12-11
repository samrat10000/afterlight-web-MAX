const { T, R } = require('./h.js');
const { cam, scene, RIKU, GENZO, BEASTS, groundH } = R;
const ASPECT = +(process.argv[2] || .5625);
cam.aspect = ASPECT; cam.updateProjectionMatrix();
// raycast targets: solid things only
const targets = []; scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !o.userData.ink && !o.userData.fx && !o.userData.sky && !o.isSprite && o.visible !== false && o.material && !o.material.transparent && !o.userData.who) targets.push(o); });
const ray = new T.Raycaster(); const v = new T.Vector3(), w = new T.Vector3(), hp = new T.Vector3(), cp = new T.Vector3(), fr = new T.Frustum(), pm = new T.Matrix4();
const issues = {}; const note = (k, T_, s) => { (issues[k] = issues[k] || []).push(T_.toFixed(2) + ' ' + s); };
const head = ch => { ch.J.head.updateMatrixWorld(true); return ch.J.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, .2, 0)); };
function occluded(from, to, ignoreWho){ ray.set(from, w.copy(to).sub(from).normalize()); ray.far = from.distanceTo(to) - .25; ray.near = .05;
  const hits = ray.intersectObjects(targets, false); return hits.length ? (hits[0].object.name || hits[0].object.userData.beast || hits[0].object.type) + '@' + hits[0].distance.toFixed(1) : null; }
function inside(p){ // ray straight up and to 4 sides; a back face first means we're inside something
  for (const d of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]){ ray.set(p, w.set(...d)); ray.near = 0; ray.far = 60; const h = ray.intersectObjects(targets, false)[0];
    if (h && h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(w) > 0.2 && h.distance < 6 && !h.object.userData.ground) { let o = h.object, nm = []; while (o){ nm.push(o.type + (o.userData.beast || o.userData.who || '')); o = o.parent; } return nm.slice(0, 3).join('<') + ' dir' + d + '@' + h.distance.toFixed(1); } }
  return null; }
const dt = 1/60; let prev = null, prevDir = null, prevVel = null; const stats = { maxAng: [0], maxAcc: [0], maxSpeed: [0] };
for (let i = 0; i <= Math.round(34.4/dt); i++){
  const t = i*dt; R.direct(t, dt); cam.updateMatrixWorld(true); scene.updateMatrixWorld(true);
  const p = cam.position.clone(), dir = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  if (prev){ const vel = p.clone().sub(prev).divideScalar(dt); const sp = vel.length(); if (sp > stats.maxSpeed[0]) stats.maxSpeed = [sp, t];
    const ang = Math.acos(Math.min(1, dir.dot(prevDir)))*180/Math.PI/dt; if (ang > stats.maxAng[0]) stats.maxAng = [ang, t]; if (ang > 75) note('fast turn >75deg/s', t, ang.toFixed(0));
    if (prevVel){ const acc = vel.clone().sub(prevVel).length()/dt; if (acc > stats.maxAcc[0]) stats.maxAcc = [acc, t]; if (acc > 60) note('jerk acc>60', t, acc.toFixed(0)); }
    prevVel = vel; }
  prev = p; prevDir = dir;
  if (i % 6) continue; // every 0.1 s for the heavy checks
  const gh = p.y - groundH(p.x, p.z); if (gh < 1.0) note('low cam', t, gh.toFixed(2));
  const ins = inside(p); if (ins) note('inside', t, ins);
  for (const b of BEASTS){ b.root.updateMatrixWorld(true); const box = new T.Box3(); b.root.traverse(o => { if (o.isMesh && !o.userData.fx && !o.userData.ink) box.expandByObject(o); }); const d = box.distanceToPoint(p); if (d < 3) note('near beast', t, b.id + ' ' + d.toFixed(1)); }
  pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
  const rh = head(RIKU), gz = head(GENZO), dH = rh.distanceTo(p);
  if (dH < 1.2) note('too close hero', t, dH.toFixed(2));
  const heroShot = (t > 3.4 && t < 12.0) || (t > 19.6 && t < 33.0), cookShot = t > 6.9 && t < 11.8;
  if (heroShot){ if (!fr.containsPoint(rh)) note('hero head off frame', t, ''); else { const o = occluded(p, rh); if (o) note('hero hidden', t, o); } }
  if (cookShot){ if (!fr.containsPoint(gz)) note('cook head off frame', t, ''); else { const o = occluded(p, gz); if (o) note('cook hidden', t, o); } }
  if (t >= 14.6 && t <= 15.4){ if (fr.containsPoint(rh)) note('teleport seen', t, ''); }
}
console.log('aspect', ASPECT, 'max speed', stats.maxSpeed.map(x => x.toFixed(2)).join(' @'), 'max turn deg/s', stats.maxAng.map(x => x.toFixed(2)).join(' @'), 'max acc', stats.maxAcc.map(x => x.toFixed(2)).join(' @'));
for (const k in issues) console.log(k, issues[k].length, issues[k].slice(0, 14).join(' | '));
console.log('roars', JSON.stringify(R.ROAR));
