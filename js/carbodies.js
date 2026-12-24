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
  for (const kind of ['city', 'cab', 'van', 'trolley']) { const key = 'earth_' + kind; if (SF_ASSETS[key]) parseGlb(key).then(g => { SF_ASSETS[key] = null; carMade(kind, carUnpack(g.scene)); }).catch(e => console.warn('The ' + kind + ' keeps its simple shape:', e)); }
}
function carMade(kind, root) {
  const S = roadShape(kind), file = kind === 'trolley' ? 'bus' : kind, at = n => root.getObjectByName(file + '_' + n), join = L => { const g = THREE.BufferGeometryUtils.mergeBufferGeometries(L); g.userData.keep = true; g.computeBoundingSphere(); return g; }, m4 = new THREE.Matrix4(), near = at('near'); if (kind === 'trolley') { trolleyMade(root, near, at('far'), join, m4); return; }
  const run = at('run').geometry, wheel = at('wheel').geometry, round = (g, [x, z, r]) => { const w = g.clone(); if (x < 0) w.rotateY(Math.PI); w.translate(x, r, z); return w; }, K = { run, wheel, far: at('far').geometry, still: join([run, ...S.wheels.map(w => round(wheel, w))]) }, parts = [], blades = [];
  for (const o of near.children) { if (/^wheel_/.test(o.name)) { if (o.name === 'wheel_fl') K.ownWheel = o.geometry; continue; } if (/^wiper_/.test(o.name)) { blades.push(o); continue; } o.updateMatrix(); parts.push(o.geometry.clone().applyMatrix4(m4.copy(o.matrix))); }
  K.own = join(parts); if (blades.length) { K.wiper = blades[0].geometry; K.wipers = blades.map(b => ({ p: b.position.clone(), q: b.quaternion.clone() })); }
  for (const n of ['run', 'wheel', 'far', 'ownWheel', 'wiper']) if (K[n]) K[n].userData.keep = true;
  // where the lamps are: the middle of what glows, on the left side
  const P = run.attributes.position.array, A = run.attributes.aK.array, mid = kindOf => { let n = 0, x = 0, y = 0, z = 0; for (let i = 0; i < P.length / 3; i++) if (Math.round(A[i * 4 + 1]) === kindOf && P[i * 3] > 0.2) { n++; x += P[i * 3]; y += P[i * 3 + 1]; z += P[i * 3 + 2]; } return n ? [x / n, y / n, z / n + Math.sign(z) * 0.05] : null; }, two = (q, old) => (q ? [q, [-q[0], q[1], q[2]]] : old);
  K.lamps = two(mid(1), S.lamps); K.tails = two(mid(2), S.tails); CAR3.wheel = CAR3.wheel || wheel; if (CAR3.wheel === wheel) CAR3.wheelR = S.wheels[0][2]; K.wheelK = S.wheels[0][2] / CAR3.wheelR; CAR3.kinds[kind] = K;
  for (const n of ['+', '-']) { const m = WV.kinds[kind + n]; if (m) { m.removeFromParent(); m.dispose(); delete WV.kinds[kind + n]; } } WHEELS.dirty = true; // drawn anew with the real body
}
// The trolleybus: there is one in the whole town, so it is never an instance of many: the fine one near you, the simple one far away; its poles and its front door move.
function trolleyMade(root, near, far, join, m4) {
  const S = roadShape('trolley'), parts = [], K = { far: far.geometry, wheelK: 1 }; let foot = 0; for (const o of near.children) { o.updateMatrix(); if (o.name === 'wheel_fl') K.ownWheel = o.geometry; if (/^wheel_/.test(o.name)) continue; if (/^pole_/.test(o.name)) { K.pole = o.geometry; foot = o.position.z; continue; } if (o.name === 'door_front') { K.door = o.geometry.clone().translate(0, o.position.y, 0); K.doorAt = o.position.clone().setY(0); continue; } parts.push(o.geometry.clone().applyMatrix4(m4.copy(o.matrix))); }
  K.own = K.run = join(parts); K.still = join([K.own, ...S.wheels.map(([x, z, r]) => { const g = K.ownWheel.clone(); if (x < 0) g.rotateY(Math.PI); return g.translate(x, r, z); }), ...(K.door ? [K.door.clone().translate(...K.doorAt.toArray())] : [])]); for (const n of ['far', 'ownWheel', 'pole', 'door']) if (K[n]) K[n].userData.keep = true; void foot; K.lamps = S.lamps; K.tails = S.tails; CAR3.kinds.trolley = K; for (const n of ['+', '-']) { const m = WV.kinds['trolley' + n]; if (m) { m.removeFromParent(); m.dispose(); delete WV.kinds['trolley' + n]; } } if (JW.poles) { JW.poles.removeFromParent(); JW.poles = null; } WHEELS.dirty = true;
}
