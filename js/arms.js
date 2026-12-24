// The weapons themselves: spears, blades, axes, hammers and guns, built from shaped parts with worn surfaces.
// Each model ends up as one mesh per material, so a detailed weapon costs no more to draw than a plain one.

// A surface with a history: fine scratches, dull patches and dirt, worked out from the point on the object itself.
const FINISH = {};
function finish(color, { metal = 0.9, rough = 0.38, grain = 'steel', glow = 0 } = {}) {
  const key = [color, metal, rough, grain, glow].join();
  if (FINISH[key]) return FINISH[key];
  const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
  if (glow) { m.emissive = new THREE.Color(color); m.emissiveIntensity = glow; }
  // Each kind: how deep the marks are, the marks themselves, what they do to the colour. The kind is a number handed over: one program for all four.
  const G0 = {
    steel: [0.0016, 'h = scN(q * vec3(420.0, 36.0, 420.0)) * 0.45 + scN(q * 150.0) * 0.35;', 'float gr = smoothstep(0.5, 0.85, scN(q * 26.0) * 0.6 + scN(q * 90.0) * 0.4); diffuseColor.rgb *= mix(1.1, 0.62, gr); roughnessFactor = clamp(roughnessFactor + gr * 0.28 + (scN(q * 60.0) - 0.5) * 0.16, 0.12, 1.0); metalnessFactor *= 1.0 - gr * 0.35;'],
    wood: [0.0030, 'gn = sin((q.x + q.z) * 260.0 + scN(q * vec3(40.0, 9.0, 9.0)) * 9.0); h = gn * 0.25 + scN(q * vec3(300.0, 24.0, 24.0)) * 0.5;', 'diffuseColor.rgb *= 0.62 + 0.3 * scN(q * vec3(60.0, 7.0, 7.0)) + 0.16 * gn + 0.2 * scN(q * 8.0); roughnessFactor = clamp(roughnessFactor + 0.15 * gn, 0.3, 1.0);'],
    wrap: [0.0050, 'float tw = fract((q.y + q.z) * 62.0 + atan(q.x, q.y + 0.0001) * 0.159); h = smoothstep(0.0, 0.18, tw) * smoothstep(1.0, 0.8, tw) + scN(q * 300.0) * 0.2;', 'diffuseColor.rgb *= 0.5 + 0.5 * h; roughnessFactor = 0.86;'],
    paint: [0.0012, 'h = scN(q * 260.0) * 0.4;', 'float ch = smoothstep(0.63, 0.7, scN(q * 34.0) * 0.55 + scN(q * 110.0) * 0.45); float gr = smoothstep(0.4, 0.8, scN(q * 17.0)); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.05, 0.66, gr), vec3(0.34, 0.33, 0.32), ch); metalnessFactor = mix(metalnessFactor, 0.9, ch); roughnessFactor = clamp(mix(roughnessFactor + gr * 0.2, 0.36, ch), 0.15, 1.0);'],
  }, kinds = Object.keys(G0), pick = i => kinds.map((k, n) => `${n ? 'else ' : ''}${n < kinds.length - 1 ? `if (fnK.x < ${n}.5) ` : ''}{ ${G0[k][i]} }`).join('\n      ');
  m.onBeforeCompile = sh => {
    sh.uniforms.fnK = { value: new THREE.Vector2(kinds.indexOf(grain), G0[grain][0]) };
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
    sh.fragmentShader = 'varying vec3 vRest; uniform vec2 fnK;\n' + SC_NOISE + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 q = vRest; float h = 0.0, gn = 0.0; ${pick(1)}
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
        float far = clamp(1.0 - length(vViewPosition) / 7.0, 0.0, 1.0); normal = normalize(abs(det) * normal - fnK.y * far * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
      ${pick(2)}`);
  };
  m.customProgramCacheKey = () => 'finish';
  return (FINISH[key] = m);
}

// One mesh per material, from a group of parts.
function packParts(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), by = new Map(), keep = [];
  g.traverse(o => {
    if (o.isSprite) keep.push(o);
    if (!o.isMesh) return;
    const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && o.material.vertexColors)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(q);
  });
  g.clear();
  for (const [m, list] of by) { const o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeBufferGeometries(list), m); o.castShadow = true; g.add(o); }
  for (const s of keep) g.add(s);
  return g;
}

// The same for scenery that stands still: every attribute stays, moving parts (keep) and glows are left alone.
function packStill(g, keep = []) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), by = new Map(), skip = new Set(keep.filter(Boolean)), gone = [];
  const walk = o => { for (const c of o.children) { if (skip.has(c)) continue; if (c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && !c.material.transparent) gone.push(c); walk(c); } };
  walk(g);
  for (const o of gone) {
    const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)), k = o.material.uuid + Object.keys(q.attributes).sort().join() + Object.values(q.attributes).map(a => a.array.constructor.name).join();
    if (!by.has(k)) by.set(k, { m: o.material, cast: false, get: false, list: [] });
    const b = by.get(k); b.cast = b.cast || o.castShadow; b.get = b.get || o.receiveShadow; b.list.push(q);
  }
  if (by.size === gone.length) return g;
  for (const o of gone) { o.isMesh = false; o.visible = !!o.children.length; if (!o.children.length) o.parent.remove(o); else { o.geometry = EMPTY_SHAPE; o.isMesh = true; } }
  for (const b of by.values()) { const o = new THREE.Mesh(THREE.BufferGeometryUtils.mergeVertices(THREE.BufferGeometryUtils.mergeBufferGeometries(b.list), 1e-4), b.m); o.castShadow = b.cast; o.receiveShadow = b.get; g.add(o); }
  return g;
}
const EMPTY_SHAPE = new THREE.BufferGeometry();

// A forged blade: diamond section, width by a profile of [distance along it, half width]; runs along -Y with its edges in X.
function bladeShape(profile, thick, curve = 0) {
  const pos = [], q = (a, b, c) => pos.push(...a, ...b, ...c), bend = y => curve * y * y;
  for (let i = 0; i < profile.length - 1; i++) {
    const [y0, w0] = profile[i], [y1, w1] = profile[i + 1], t0 = thick * Math.min(1, w0 / 0.02), t1 = thick * Math.min(1, w1 / 0.02), x0 = bend(y0), x1 = bend(y1);
    for (const s of [1, -1]) for (const z of [1, -1]) {
      const a = [x0 + s * w0, -y0, 0], b = [x0, -y0, z * t0], c = [x1 + s * w1, -y1, 0], d = [x1, -y1, z * t1];
      if (s * z > 0) { q(a, b, c); q(b, d, c); } else { q(a, c, b); q(b, c, d); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// The luminous edge of an energy weapon: a thin line round the same outline.
function edgeShape(profile, out = 0.004, thick = 0.003, curve = 0) {
  const pos = [], q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), bend = y => curve * y * y;
  for (let i = 0; i < profile.length - 1; i++) for (const s of [1, -1]) {
    const [y0, w0] = profile[i], [y1, w1] = profile[i + 1], x0 = bend(y0), x1 = bend(y1);
    const a = [x0 + s * (w0 - 0.003), -y0, thick], b = [x0 + s * (w0 + out), -y0, 0], c = [x1 + s * (w1 + out), -y1, 0], d = [x1 + s * Math.max(0, w1 - 0.003), -y1, thick], a2 = [a[0], a[1], -thick], d2 = [d[0], d[1], -thick];
    if (s > 0) { q(a, d, c, b); q(a2, b, c, d2); } else { q(a, b, c, d); q(a2, d2, c, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// A box with cut edges, which is what makes metal look machined.
function plateShape(w, h, d, b = 0.006) {
  return geo(`plate${w},${h},${d},${b}`, () => {
    b = Math.min(b, w / 3, h / 3, d / 3);
    const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
    s.moveTo(-x, -y - b); s.lineTo(x, -y - b); s.lineTo(x + b, -y); s.lineTo(x + b, y); s.lineTo(x, y + b); s.lineTo(-x, y + b); s.lineTo(-x - b, y); s.lineTo(-x - b, -y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: -b * 0.001 + b * 0.6, bevelOffset: -b * 0.6, bevelSegments: 1 });
    g.translate(0, 0, -(d - b * 2) / 2);
    return g;
  });
}
// A turned part: [distance along -Y, radius] pairs.
const turned = (pts, seg = 16) => geo('turn' + pts.join('|'), () => { const g = new THREE.LatheGeometry(pts.map(([y, r]) => new THREE.Vector2(Math.max(r, 0.0001), -y)).reverse(), seg); return g; });

const LEATHER = '#5a4030';

// Spear with its tip at z = 0, shaft running back along -Z.
function makeSpearModel(w) {
  const g = new THREE.Group(), v = new THREE.Group(), L = spearGeometry(w, 0).length / PX;
  g.add(v); v.rotation.x = Math.PI / 2; // built along -Y from the tip at 0, then laid down
  const wood = w.id === 'scrap_spear' || w.style === 'halberd' || w.id === 'solar_lance';
  const shaft = w.id === 'scrap_spear' ? finish('#8b6a48', { metal: 0, rough: 0.72, grain: 'wood' }) : finish(w.shaft, { metal: wood ? 0.5 : 0.75, rough: 0.42, grain: 'paint' });
  const steel = finish(w.id === 'scrap_spear' ? '#c9ccd0' : '#b4bac2', { metal: 0.8, rough: 0.34 }), dark = finish('#6b717c', { metal: 0.6, rough: 0.5 }), wrap = finish(LEATHER, { metal: 0, rough: 0.85, grain: 'wrap' });
  const tipM = w.glow ? finish(shadeHex(w.tip, -0.45), { metal: 0.85, rough: 0.25 }) : steel, lit = w.glow ? neon(w.glow) : null;
  const add = (geometry, m, x = 0, y = 0, z = 0) => mesh(geometry, m, x, y, z, v);
  add(turned([[0.36, 0.0175], [0.42, 0.0195], [L * 0.6, 0.0205], [L + 0.10, 0.019], [L + 0.12, 0.012]], 14), shaft);
  add(turned([[0.30, 0.014], [0.32, 0.024], [0.36, 0.0255], [0.375, 0.0215], [0.44, 0.0225], [0.45, 0.026], [0.47, 0.026], [0.48, 0.020]], 14), steel); // socket
  add(turned([[L + 0.06, 0.0205], [L + 0.075, 0.026], [L + 0.12, 0.024], [L + 0.17, 0.006], [L + 0.175, 0.0]], 12), steel); // butt spike
  for (const at of [0.62, 0.98]) if (at < L - 0.1) add(turned([[at, 0.0205], [at + 0.006, 0.0232], [at + 0.2, 0.0232], [at + 0.206, 0.0205]], 14), wrap); // the two grips
  if (w.style === 'trident') {
    add(plateShape(0.4, 0.045, 0.034, 0.01), tipM, 0, -0.34);
    for (const x of [-0.18, 0, 0.18]) { const P = [[x ? 0.05 : 0, 0], [0.09, 0.024], [0.15, 0.016], [0.33, 0.012]]; add(bladeShape(P, 0.011), tipM, x, 0.02); if (lit) add(edgeShape(P), lit, x, 0.02); }
  } else {
    const long = w.reach > 100 ? 1.25 : 1, P = [[0, 0.0005], [0.05, 0.014], [0.12 * long, 0.033], [0.2 * long, 0.041], [0.255 * long, 0.034], [0.285 * long, 0.012], [0.33 * long, 0.012]];
    if (long > 1) v.children[1].position.y = -0.06;
    add(bladeShape(P, 0.013), tipM);
    if (lit) { add(edgeShape(P), lit); add(plateShape(0.006, 0.13, 0.03, 0.002), lit, 0, -0.19 * long); }
    if (w.style === 'halberd') { const A = new THREE.Shape(); A.moveTo(0, 0.03); A.quadraticCurveTo(0.12, 0.05, 0.22, 0.17); A.quadraticCurveTo(0.27, 0, 0.2, -0.2); A.quadraticCurveTo(0.12, -0.06, 0, -0.04);
      const a = geo('halberd', () => { const e = new THREE.ExtrudeGeometry(A, { depth: 0.004, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.009, bevelSegments: 1, curveSegments: 9 }); e.translate(0, 0, -0.002); return e; }); add(a, tipM, 0.015, -0.42); if (lit) add(plateShape(0.012, 0.3, 0.012, 0.003), lit, 0.228, -0.42); }
    if (w.id === 'scrap_spear') { // wire and a strip of red cloth: made from what was lying about
      add(turned([[0.335, 0.0185], [0.34, 0.0275], [0.35, 0.022], [0.355, 0.0275], [0.365, 0.022], [0.37, 0.0275], [0.38, 0.0185]], 10), finish('#b08a4a', { rough: 0.4 }));
      const rag = mesh(plateShape(0.012, 0.15, 0.05, 0.004), finish('#a8362c', { metal: 0, rough: 0.95, grain: 'wrap' }), 0.022, -0.56, 0.012, v); rag.rotation.z = 0.12;
    } else add(turned([[0.5, 0.020], [0.505, 0.0265], [0.53, 0.0265], [0.535, 0.020]], 12), lit || dark);
  }
  if (w.glow) glow(w.glow, 0.42, 0, 0, -0.18, g, 0.55);
  packParts(g);
  g.userData.length = L;
  return g;
}

// A bearded axe head in the YZ plane, edge towards +Z, thin at the edge.
function axeHead() {
  return geo('axehead', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.03, 0.06); s.quadraticCurveTo(0.14, 0.07, 0.27, 0.2); s.quadraticCurveTo(0.36, 0.0, 0.25, -0.27);
    s.quadraticCurveTo(0.16, -0.1, -0.03, -0.06); s.lineTo(-0.03, 0.06);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.036, bevelEnabled: false, curveSegments: 12 });
    g.translate(0, 0, -0.018); g.rotateY(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * clamp(1.25 - p.getZ(i) * 4, 0.12, 1));
    g.computeVertexNormals();
    return g;
  });
}

// Hand-held weapons (everything except spears). The grip sits in the hand and the weapon
// extends along the hand's -Y axis, i.e. along the arm. userData.tip is the far end.
function makeWeaponModel(w) {
  if (w.cls === 'spear') return makeSpearModel(w);
  const g = new THREE.Group(), add = (q, m, x = 0, y = 0, z = 0, rx = 0) => { const o = mesh(q, m, x, y, z, g); if (rx) o.rotation.x = rx; return o; };
  const dark = finish('#6b717c', { metal: 0.6, rough: 0.5 }), steel = finish('#c3c8ce', { metal: 0.8, rough: 0.32 }), wrap = finish(LEATHER, { metal: 0, rough: 0.85, grain: 'wrap' });
  const lit = neon(w.glow || w.color || w.blade);
  let tip = 0.6;
  if (w.cls === 'blade' || w.cls === 'daggers') {
    const L = (w.reach - (w.cls === 'daggers' ? 40 : 35)) / PX, kat = w.id === 'plasma_katana', W = w.cls === 'daggers' ? 0.021 : kat ? 0.021 : 0.03, cv = kat ? 0.035 : 0;
    add(turned([[-0.09, 0.0155], [-0.085, 0.018], [0.0, 0.0165], [0.085, 0.018], [0.09, 0.0155]], 14), wrap);
    add(turned([[-0.135, 0.0], [-0.13, 0.014], [-0.115, 0.0225], [-0.1, 0.021], [-0.088, 0.015]], 12), steel);
    if (kat) add(turned([[0.09, 0.02], [0.094, 0.044], [0.104, 0.044], [0.108, 0.02]], 18), steel);
    else { add(plateShape(0.17, 0.026, 0.03, 0.008), steel, 0, -0.103); for (const s of [-1, 1]) add(plateShape(0.03, 0.04, 0.034, 0.009), dark, s * 0.078, -0.112); }
    add(plateShape(0.044, 0.05, 0.026, 0.006), dark, 0, -0.135);
    const P = kat ? [[0, W], [L * 0.86, W * 0.86], [L * 0.95, W * 0.6], [L, 0.0005]] : [[0, W * 0.86], [L * 0.1, W], [L * 0.78, W * 0.86], [L * 0.92, W * 0.62], [L, 0.0005]];
    const bm = w.glow ? finish(shadeHex(w.blade, -0.5), { metal: 0.9, rough: 0.22 }) : finish(w.blade, { rough: 0.22 });
    add(bladeShape(P, 0.0085, cv), bm, 0, -0.15);
    if (w.glow) { add(edgeShape(P, 0.005, 0.0035, cv), lit, 0, -0.15); add(plateShape(0.0055, L * 0.62, 0.0215, 0.002), lit, cv * 0.1, -0.17 - L * 0.31); glow(w.glow, 0.36, 0, -0.15 - L * 0.5, 0, g, 0.35); }
    tip = 0.15 + L;
  } else if (w.cls === 'axe') {
    add(turned([[-0.12, 0.0], [-0.115, 0.017], [-0.09, 0.022], [-0.06, 0.018], [0.1, 0.0175], [0.4, 0.0195], [0.9, 0.0205], [0.93, 0.012]], 14), finish(w.handle || '#5a3a22', { metal: 0, rough: 0.6, grain: 'wood' }));
    for (const y of [-0.05, 0.17]) add(turned([[y, 0.018], [y + 0.004, 0.0215], [y + 0.12, 0.0215], [y + 0.124, 0.018]], 14), wrap);
    const hm = finish(w.glow ? shadeHex(w.blade, -0.35) : '#d9a55c', { metal: 0.75, rough: 0.36 });
    add(axeHead(), hm, 0, -0.78); add(plateShape(0.062, 0.17, 0.085, 0.012), dark, 0, -0.78); add(turned([[0.68, 0.02], [0.685, 0.03], [0.7, 0.03], [0.705, 0.02]], 12), steel); add(turned([[0.86, 0.02], [0.865, 0.03], [0.88, 0.03], [0.91, 0.014], [0.93, 0.0]], 12), steel);
    const spike = add(new THREE.ConeGeometry(0.026, 0.14, 4), hm, 0, -0.78, -0.1); spike.rotation.x = -Math.PI / 2;
    if (w.glow) { add(plateShape(0.01, 0.38, 0.012, 0.003), lit, 0, -0.80, 0.285); glow(w.glow, 0.5, 0, -0.78, 0.2, g, 0.5); }
    tip = 0.95;
  } else if (w.cls === 'hammer') {
    add(turned([[-0.12, 0.0], [-0.115, 0.02], [-0.09, 0.026], [-0.06, 0.0185], [0.4, 0.0195], [0.92, 0.023]], 14), dark);
    for (const y of [-0.05, 0.17]) add(turned([[y, 0.018], [y + 0.004, 0.022], [y + 0.13, 0.022], [y + 0.134, 0.018]], 14), wrap);
    const hd = finish(w.head, { metal: 0.7, rough: 0.46, grain: 'paint' });
    add(plateShape(0.3, 0.26, 0.26, 0.03), hd, 0, -1.0);
    for (const s of [-1, 1]) { add(plateShape(0.07, 0.31, 0.31, 0.03), dark, s * 0.19, -1.0); add(plateShape(0.045, 0.26, 0.26, 0.022), steel, s * 0.235, -1.0); add(plateShape(0.014, 0.28, 0.28, 0.005), lit, s * 0.145, -1.0); }
    add(plateShape(0.12, 0.05, 0.12, 0.014), steel, 0, -0.85); for (const z of [-1, 1]) add(turned([[-0.012, 0.0], [-0.01, 0.035], [0.01, 0.035], [0.012, 0.0]], 6), steel, 0, -1.0, z * 0.136, Math.PI / 2);
    glow(w.glow, 0.7, 0, -1.0, 0, g, 0.45);
    tip = 1.1;
  } else tip = gunParts(g, w, add, { dark, steel, wrap, lit });
  packParts(g);
  g.userData.tip = tip;
  return g;
}

// Guns: barrel along -Y, sights towards +Z, the handle in the fist below.
function gunParts(g, w, add, M) {
  const { dark, steel, wrap, lit } = M, u = g.userData, K = w.kind;
  const body = finish({ pistol: '#8d98a6', smg: '#6f838f', rifle: '#8f8a66', shotgun: '#8a6f5c', rail: '#7580a8', launcher: '#8d7fa3' }[K] || '#59616c', { metal: 0.35, rough: 0.5, grain: 'paint' });
  if (K === 'bow') {
    const limb = finish('#b98f4a', { metal: 0.75, rough: 0.35 });
    for (const s of [1, -1]) {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.02, s * 0.06), new THREE.Vector3(0, -0.12, s * 0.34), new THREE.Vector3(0, 0.15, s * 0.6));
      add(new THREE.TubeGeometry(curve, 16, 0.013, 7), limb); add(plateShape(0.03, 0.06, 0.1, 0.01), limb, 0, -0.03, s * 0.1);
      add(new THREE.SphereGeometry(0.018, 8, 6), lit, 0, 0.15, s * 0.6);
      const st = new THREE.LineCurve3(new THREE.Vector3(0, 0.15, s * 0.6), new THREE.Vector3(0, 0.17, 0)); add(new THREE.TubeGeometry(st, 1, 0.0028, 4), lit);
    }
    const h = add(turned([[-0.07, 0.016], [-0.065, 0.0195], [0.065, 0.0195], [0.07, 0.016]], 14), wrap); h.rotation.x = Math.PI / 2;
    glow(w.color, 0.35, 0, 0.05, 0, g, 0.4);
    u.boreY = 0;
    return 0.1;
  }
  const len = { pistol: 0.27, smg: 0.46, rifle: 0.92, shotgun: 0.7, rail: 0.95, launcher: 0.82 }[K] || 0.4, z = 0.085; // the barrel sits above the hand
  const tube = (y0, y1, r, m = dark, x = 0, zz = z, seg = 14) => add(turned([[y0, 0], [y0, r * 0.92], [y0 + 0.006, r], [y1 - 0.006, r], [y1, r * 0.92], [y1, r * 0.55], [y1 - 0.02, r * 0.5]], seg), m, x, 0, zz);
  // Handle, trigger and its guard.
  add(plateShape(0.034, 0.046, 0.115, 0.01), wrap, 0, 0.008, -0.025, -0.24); add(plateShape(0.038, 0.052, 0.016, 0.005), dark, 0, 0.022, -0.083, -0.24);
  add(new THREE.TorusGeometry(0.027, 0.0035, 6, 14), dark, 0, -0.045, 0.022).rotation.y = Math.PI / 2; add(plateShape(0.007, 0.008, 0.024, 0.002), steel, 0, -0.04, 0.03, 0.3);
  if (K === 'pistol') {
    add(plateShape(0.04, 0.235, 0.05, 0.009), body, 0, -0.08, z + 0.006); add(plateShape(0.034, 0.17, 0.03, 0.007), dark, 0, -0.07, z - 0.03);
    tube(0.17, 0.27, 0.0125, steel); add(plateShape(0.012, 0.13, 0.0065, 0.002), lit, 0, -0.09, z + 0.033);
    for (let i = 0; i < 5; i++) add(plateShape(0.043, 0.005, 0.034, 0.002), dark, 0, 0.012 + i * 0.008, z + 0.01);
    for (const s of [-1, 1]) add(plateShape(0.004, 0.07, 0.012, 0.001), lit, s * 0.0205, -0.1, z + 0.004);
    add(plateShape(0.006, 0.008, 0.016, 0.002), steel, 0, -0.185, z + 0.037);
    u.foreY = 0.03;
    return len;
  }
  const wide = K === 'launcher' ? 0.085 : K === 'shotgun' ? 0.056 : 0.05, back = K === 'smg' ? 0.09 : 0.12;
  add(plateShape(wide, 0.3, 0.085, 0.012), body, 0, -0.03, z); add(plateShape(wide * 0.8, 0.22, 0.03, 0.008), dark, 0, -0.03, z - 0.052);
  // Stock with a cheek rest, except on the short one.
  add(plateShape(0.03, back + 0.12, 0.034, 0.008), dark, 0, 0.13 + back / 2, z + 0.004); add(plateShape(0.036, 0.035, 0.12, 0.01), body, 0, 0.2 + back, z - 0.03); if (K !== 'smg') add(plateShape(0.036, 0.13, 0.024, 0.008), wrap, 0, 0.2, z + 0.026);
  const r = { smg: 0.016, rifle: 0.0135, shotgun: 0.021, rail: 0.014, launcher: 0.052 }[K];
  tube(0.16, len, r, K === 'launcher' ? body : steel);
  // The part the other hand holds.
  const f0 = 0.17, f1 = Math.min(len - 0.1, K === 'smg' ? 0.34 : 0.42), fm = K === 'launcher' ? dark : wrap;
  u.fore = (f0 + f1) / 2; u.foreY = K === 'launcher' ? 0.05 : z - 0.012;
  if (K === 'launcher') { u.over = 0.055; u.ahead = 0.16; tube(f0, f1, 0.034, wrap, 0, 0.045); tube(len - 0.1, len + 0.01, 0.064, dark); tube(0.13, 0.18, 0.066, dark); for (let i = 0; i < 3; i++) add(plateShape(0.02, 0.05, 0.012, 0.003), lit, 0, -0.3 - i * 0.11, z + 0.055); glow(w.color, 0.4, 0, -len, z, g, 0.5); }
  else add(plateShape(0.05, f1 - f0, 0.05, 0.016), fm, 0, -u.fore, z - 0.012);
  // Sight rail, sights and light cells.
  add(plateShape(0.016, 0.24, 0.01, 0.003), dark, 0, -0.03, z + 0.047); for (let i = 0; i < 8; i++) add(plateShape(0.02, 0.012, 0.006, 0.002), dark, 0, 0.07 - i * 0.028, z + 0.053);
  for (const s of [-1, 1]) add(plateShape(0.004, 0.12, 0.014, 0.001), lit, s * (wide / 2 + 0.0015), -0.05, z + 0.014);
  if (K === 'smg') { add(plateShape(0.026, 0.036, 0.15, 0.007), dark, 0, -0.105, z - 0.115, 0.16); add(plateShape(0.028, 0.012, 0.09, 0.003), lit, 0, -0.127, z - 0.1, 0.16); tube(0.37, len, 0.0225, dark); }
  if (K === 'rifle') { u.over = 0.066; tube(-0.02, 0.17, 0.02, dark, 0, z + 0.085); tube(0.13, 0.19, 0.026, steel, 0, z + 0.085); for (const y of [0.02, 0.12]) add(plateShape(0.014, 0.02, 0.04, 0.004), dark, 0, -y, z + 0.062); add(plateShape(0.024, 0.05, 0.09, 0.006), dark, 0, -0.1, z - 0.085); tube(len - 0.09, len + 0.01, 0.021, dark); add(new THREE.CircleGeometry(0.021, 14), lit, 0, -0.191, z + 0.085, Math.PI / 2); }
  if (K === 'shotgun') { tube(0.16, len - 0.05, 0.017, dark, 0, z - 0.034); for (let i = 0; i < 4; i++) tube(0.0, 0.055, 0.0095, lit, wide / 2 + 0.011, z - 0.022 + i * 0.019, 8); add(plateShape(0.006, 0.01, 0.014, 0.002), steel, 0, -len + 0.03, z + 0.026); }
  if (K === 'rail') { for (const s of [-1, 1]) add(plateShape(0.014, len - 0.24, 0.036, 0.004), body, s * 0.028, -(len + 0.2) / 2, z); for (let i = 0; i < 6; i++) add(plateShape(0.03, 0.02, 0.014, 0.003), lit, 0, -0.28 - i * 0.11, z + 0.004); for (let i = 0; i < 3; i++) add(plateShape(0.088, 0.026, 0.062, 0.01), dark, 0, -0.46 - i * 0.19, z); }
  return len;
}
