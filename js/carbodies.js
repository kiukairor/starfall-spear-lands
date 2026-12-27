// EARTH on wheels, the modelled cars (assets/cars-earth.js, three forms of our own: the small car, the cab, the van). Until they are unpacked, and if it ever fails,
// the simple shapes of js/wheelshapes.js drive. Every body is one mesh with one paint (wheelPaint); the wheels of all three are one call.
//   askCars()        asked for when the town's wheels are first drawn (js/wheelview.js)
//   CAR3.kinds[k]    { run: body without wheels, wheel, still: body on its wheels, far: 700 triangles, own: the fine one you sit in, ownWheel, wiper, wipers, lamps, tails }
const CAR3 = { ask: false, kinds: {} };
// The files lie small on the disk (16 bit places, 8 bit slopes and shades). This spreads them out once: metres, node scale 1, aK as floats (painted | lamp kind | roughness | metal).
function carUnpack(root) {
  const done = new Set();
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, k = o.scale.x; o.scale.set(1, 1, 1); o.updateMatrix(); if (done.has(g)) return; done.add(g);
    const flat = (name, to, mul) => { const a = g.attributes[name]; if (!a) return; const d = new Float32Array(a.count * a.itemSize), n = a.itemSize; for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) { const s = a.isInterleavedBufferAttribute, raw = s ? a.data.array[i * a.data.stride + a.offset + j] : a.array[i * n + j]; d[i * n + j] = raw * mul[j]; } g.deleteAttribute(name); g.setAttribute(to, new THREE.BufferAttribute(d, n)); };
    const p = k / 32767, q = 1 / 127, c = 1 / 255; flat('position', 'position', [p, p, p]); flat('normal', 'normal', [q, q, q]); flat('color', 'color', [c, c, c]); flat('_ak', 'aK', [1, 1, 0.01, 0.01]); g.normalizeNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  });
  return root;
}
function askCars() {
  if (CAR3.ask || !window.SF_ASSETS || !THREE.GLTFLoader) return; CAR3.ask = true;
  for (const kind of ['city', 'cab', 'van', 'etown', 'family', 'taxi', 'trolley', 'tug', 'moped', 'trike', 'boat']) { const key = 'earth_' + kind; if (SF_ASSETS[key]) parseGlb(key).then(g => { SF_ASSETS[key] = null; carMade(kind, carUnpack(g.scene)); }).catch(e => console.warn('The ' + kind + ' keeps its simple shape:', e)); }
}
function carMade(kind, root) {
  if (kind === 'tug') { porterMade(root); return; } if (OPEN_HOLD[kind]) { openMade(kind, root); if (kind === 'moped') wardenMade(); dropRows(...['+', '-', '~', '!', 's'].map(n => kind + n)); packWheels(); return; }
  const S = roadShape(kind), file = kind === 'trolley' ? 'bus' : kind, at = n => root.getObjectByName(file + '_' + n), join = L => { const g = THREE.BufferGeometryUtils.mergeBufferGeometries(L); g.userData.keep = true; g.computeBoundingSphere(); return g; }, m4 = new THREE.Matrix4(), near = at('near'); if (kind === 'trolley') { trolleyMade(root, near, at('far'), join, m4); return; }
  if (isToday(kind)) root.traverse(o => { const a = o.isMesh && o.geometry.attributes.aK; if (!a || o.geometry.userData.lit) return; o.geometry.userData.lit = true; for (let i = 0; i < a.count; i++) { const l = a.getY(i); if (l === 1 || l === 2) a.setY(i, l + 0.2); } }); // its lamps are white
  const run = at('run').geometry, wheel = at('wheel').geometry, round = (g, [x, z, r]) => { const w = g.clone(); if (x < 0) w.rotateY(Math.PI); w.translate(x, r, z); return w; }, K = { run, wheel, far: at('far').geometry, still: join([run, ...S.wheels.map(w => round(wheel, w))]) }, parts = [], blades = [];
  for (const o of near.children) { if (/^wheel_/.test(o.name)) { if (o.name === 'wheel_fl') K.ownWheel = o.geometry; continue; } if (/^wiper_/.test(o.name)) { blades.push(o); continue; } o.updateMatrix(); parts.push(o.geometry.clone().applyMatrix4(m4.copy(o.matrix))); }
  K.own = join(parts); if (blades.length) { K.wiper = blades[0].geometry; K.wipers = blades.map(b => ({ p: b.position.clone(), q: b.quaternion.clone() })); }
  for (const n of ['run', 'wheel', 'far', 'ownWheel', 'wiper']) if (K[n]) K[n].userData.keep = true;
  // where the lamps are: the middle of what glows, on the left side
  const P = run.attributes.position.array, A = run.attributes.aK.array, mid = kindOf => { let n = 0, x = 0, y = 0, z = 0; for (let i = 0; i < P.length / 3; i++) if (Math.round(A[i * 4 + 1]) === kindOf && P[i * 3] > 0.2) { n++; x += P[i * 3]; y += P[i * 3 + 1]; z += P[i * 3 + 2]; } return n ? [x / n, y / n, z / n + Math.sign(z) * 0.05] : null; }, two = (q, old) => (q ? [q, [-q[0], q[1], q[2]]] : old);
  K.lamps = two(mid(1), S.lamps); K.tails = two(mid(2), S.tails); if (isToday(kind)) { K.wheelR = S.wheels[0][2]; /* its own wheel */ K.fine = !!K.ownWheel; } else { CAR3.wheel = CAR3.wheel || wheel; if (CAR3.wheel === wheel) CAR3.wheelR = S.wheels[0][2]; K.wheelK = S.wheels[0][2] / CAR3.wheelR; } CAR3.kinds[kind] = K; if (kind === 'taxi') CAR3.taxi = true; if (kind === 'taxi' || kind === 'family' && !CAR3.taxi) { CAR3.kinds.taxi = K; K.roof = 0; /* the family car stands in for the taxi until its own body is there */ for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.35 && P[i + 2] > -0.9 && P[i + 2] < 0.4) K.roof = Math.max(K.roof, P[i + 1]); dropRows('taxi+', 'taxi-'); }
  dropRows(kind + '+', kind + '-', ...(kind === 'family' ? ['taxi+', 'taxi-'] : [])); packWheels(); WHEELS.dirty = true; // drawn anew with the real body
}
// The trolleybus: there is one in the whole town, so it is never an instance of many: the fine one near you, the simple one far away; its poles and its front door move.
function trolleyMade(root, near, far, join, m4) {
  const S = roadShape('trolley'), parts = [], K = { far: far.geometry, wheelK: 1 }; let foot = 0; for (const o of near.children) { o.updateMatrix(); if (o.name === 'wheel_fl') K.ownWheel = o.geometry; if (/^wheel_/.test(o.name)) continue; if (/^pole_/.test(o.name)) { K.pole = o.geometry; foot = o.position.z; continue; } if (o.name === 'door_front') { K.door = o.geometry.clone().translate(0, o.position.y, 0); K.doorAt = o.position.clone().setY(0); continue; } parts.push(o.geometry.clone().applyMatrix4(m4.copy(o.matrix))); }
  K.own = K.run = join(parts); { const g = K.own, P = g.attributes.position, A = g.attributes.aK, C = g.attributes.color, B = K.cab = [9, -9, 9, -9]; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 3.9 && A.getX(i) + A.getY(i) + A.getW(i) < 0.01 && A.getZ(i) < 0.1) { C.setXYZ(i, 0, 0, 4 / 255); B[0] = Math.min(B[0], P.getY(i)); B[1] = Math.max(B[1], P.getY(i)); B[2] = Math.min(B[2], P.getZ(i)); B[3] = Math.max(B[3], P.getZ(i)); } } /* the driver's cab: its glass has something behind it (js/carlook.js, 4) */ K.still = join([K.own, ...S.wheels.map(([x, z, r]) => { const g = K.ownWheel.clone(); if (x < 0) g.rotateY(Math.PI); return g.translate(x, r, z); }), ...(K.door ? [K.door.clone().translate(...K.doorAt.toArray())] : [])]); for (const n of ['far', 'ownWheel', 'pole', 'door']) if (K[n]) K[n].userData.keep = true; void foot; K.lamps = S.lamps; K.tails = S.tails; CAR3.kinds.trolley = K; dropRows('trolley+', 'trolley-'); packWheels(); if (JW.poles) { JW.poles.removeFromParent(); JW.poles = null; } WHEELS.dirty = true;
}
// The porters' tug, its trailers with two loads of other people's luggage, and the suitcase that falls off.
function porterMade(root) {
  const at = n => root.getObjectByName(n), keep = g => { g.userData.keep = true; g.computeBoundingSphere(); return g; }, m4 = new THREE.Matrix4(), parts = [], S = roadShape('tug'), T = roadShape('trailer'), wheel = keep(at('tug_wheel').geometry), K = { run: keep(at('tug_run').geometry), wheelK: 1, lamps: S.lamps, tails: S.tails };
  for (const o of at('tug_near').children) { if (o.name === 'steer') { K.steer = keep(o.geometry); K.steerAt = { p: o.position.clone(), q: o.quaternion.clone() }; continue; } if (/^wheel_/.test(o.name)) { if (o.name === 'wheel_fl') K.ownWheel = keep(o.geometry); continue; } o.updateMatrix(); parts.push(o.geometry.clone().applyMatrix4(m4.copy(o.matrix))); }
  // The wheel comes to the driver: a longer column, and both hands reach it (js/wheelshapes.js, hold).
  { const H = S.hold, p = shapePen(), like = parts[0]; TUG_COLUMN(p); TUG_EYES(p); const g = p.done(); if (like.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const n of Object.keys(like.attributes)) if (!g.attributes[n]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * like.attributes[n].itemSize), like.attributes[n].itemSize)); for (const n of Object.keys(g.attributes)) if (!like.attributes[n]) g.deleteAttribute(n); parts.push(g); if (K.steer) K.steer = keep(K.steer.clone().applyMatrix4(m4.makeRotationX(-Math.PI / 2))); void H; }
  K.own = keep(THREE.BufferGeometryUtils.mergeBufferGeometries(parts)); K.far = K.still = K.run; if (!CAR3.wheel) { CAR3.wheel = wheel; CAR3.wheelR = 0.21; } K.wheelK = 0.21 / CAR3.wheelR; CAR3.kinds.tug = K;
  for (const [kind, n] of [['trailer', 'a'], ['trailerb', 'b']]) { const g = keep(at('trailer_run_' + n).geometry); CAR3.kinds[kind] = { run: g, still: g, far: g, wheelK: 0.17 / CAR3.wheelR, lamps: T.lamps, tails: T.tails }; } CAR3.case = keep(at('case').geometry);
  dropRows('tug+', 'trailer+'); packWheels();
}
// The three that are open: moped, three-wheeler, boat. You sit in the rain, so the bar or the wheel (steer) is a piece by itself, with everything that turns with it: lamp, fork, mudguard.
//   hold.axis   the steering column, a unit vector in the space of holdMatrix, through the middle of the bar.  hold.fork: the front wheel turns with the bar (moped, three-wheeler)
//   hold.spear  its middle, turned to the left, nose up: goes through the two loops of each vehicle. In the boat the head looks to the stern, away from who steers
//   wheelR      the radius ownWheel and wheel were made with: a wheel of another radius r is stretched by r / wheelR
const OPEN_HOLD = {
  moped: { axis: [0, 0.5203, -0.854], fork: true, spear: [0.295, 0.538, 0, 0.0755, 0.0566] },
  trike: { axis: [0, 0.4728, -0.8812], fork: true, spear: [-0.43, 0.9585, -0.385, 0, 0.018] },
  boat: { spear: [-0.298, 0.709, -1.09, 2.983, -0.029] }
};
function openMade(kind, root) {
  const S = roadShape(kind), at = n => root.getObjectByName(kind + '_' + n), near = at('near'), m4 = new THREE.Matrix4(), keep = g => { g.userData.keep = true; g.computeBoundingSphere(); return g; }, one = n => { const o = at(n); return o ? keep(o.geometry) : null; };
  const K = { run: one('run'), far: one('far'), wheel: one('wheel'), wheelR: S.wheels.length ? S.wheels[0][2] : 1 }, parts = [];
  for (const o of near.children) { if (o.name === 'steer') { K.steer = keep(o.geometry); continue; } if (/^wheel_/.test(o.name)) { if (!K.ownWheel) K.ownWheel = keep(o.geometry); continue; } o.updateMatrix(); parts.push(o.geometry.clone().applyMatrix4(m4.copy(o.matrix))); }
  K.own = keep(parts.length > 1 ? THREE.BufferGeometryUtils.mergeBufferGeometries(parts) : parts[0]);
  K.still = S.wheels.length ? keep(THREE.BufferGeometryUtils.mergeBufferGeometries([K.run, ...S.wheels.map(([x, z, r]) => { const w = K.wheel.clone(), q = r / K.wheelR; w.scale(q, q, q); if (x < 0) w.rotateY(Math.PI); return w.translate(x, r, z); })])) : K.run;
  K.wheelK = CAR3.wheelR ? K.wheelR / CAR3.wheelR : 1; K.lamps = S.lamps; K.tails = S.tails; K.hold = Object.assign({}, S.hold, OPEN_HOLD[kind]); CAR3.kinds[kind] = K; WHEELS.dirty = true;
}
// The warden rides the same moped: its person comes from js/wheelshapes.js and is one piece with the machine.
function wardenMade() {
  const M = CAR3.kinds.moped, p = shapePen(); WHEEL_SHAPES.rider(p); const g = p.done(); if (M.run.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const n of Object.keys(g.attributes)) if (!M.run.attributes[n]) g.deleteAttribute(n);
  const run = THREE.BufferGeometryUtils.mergeBufferGeometries([M.run, g]); run.userData.keep = true; run.computeBoundingSphere(); CAR3.kinds.warden = { run, still: run, far: run, wheel: M.wheel, wheelR: M.wheelR, wheelK: M.wheelK, lamps: M.lamps, tails: M.tails }; dropRows('warden+');
}
