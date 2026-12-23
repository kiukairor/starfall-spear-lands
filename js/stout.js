// One more body for the game's people: "stout", a broad, older figure in a quilted parka. Load after js/people.js, js/humans.js (and hairdress.js, if used).
//   SF_ASSETS.stout holds stout.glb like the other bodies; then { kind: 'humanoid', figure: 'stout', ... } works everywhere a 'man' does, with the same clips, haircuts and hats.
// Colours: skin; shirt (or over, with a coat) = parka; pants; boots; under = fur; trim = belt, pouches, scarf; hairColor = brows, hair and beard. beard: 'none' or 'stubble' = shaved.
(function () {
  if (typeof HUMAN_BASES === 'undefined' || !window.SF_ASSETS || !SF_ASSETS.stout) return;
  HUMAN_BASES.stout = 'stout';
  const BUILT_IN = ['coat', 'robe', 'jacket', 'shirt', 'skirt', 'belt', 'vest', 'ruff', 'tie', 'tails', 'hood'], ARM_OUT = 0.44, KIND = { 7: [0.85, 0, 0, 1], 8: [0.62, 0, 1, 1], 11: [0.95, 0, 0, 0], 12: [0.6, 0, 0, 0] };
  const make = onePiece;
  onePiece = base => {
    if (base.kind !== 'stout') return make(base);
    let m = null; base.scene.traverse(o => { if (o.isSkinnedMesh) m = o; });
    const tag = m.geometry.attributes._part, avg = m.material.userData; make(base);
    const all = base.pieces[PART.top], P = base.pieces = {}, to = new Int32Array(tag.count), out = {};
    for (let i = 0; i < tag.count; i++) {
      const k = Math.round(tag.getX(i)), q = P[k] || (P[k] = rawPiece()); to[i] = q.pos.length / 3; q.part.push(k);
      for (const [a, n] of [['pos', 3], ['nor', 3], ['uv', 2], ['si', 4], ['sw', 4]]) for (let j = 0; j < n; j++) q[a].push(all[a][i * n + j]);
    }
    for (let i = 0; i < all.idx.length; i += 3) P[Math.round(tag.getX(all.idx[i]))].idx.push(to[all.idx[i]], to[all.idx[i + 1]], to[all.idx[i + 2]]);
    const man = HUMANS.bases.man; if (man) { base.headAt.copy(man.headAt); base.headR = man.headR; } // the skull was fitted to his, so all his haircuts sit right
    base.kind = 'man'; base.stout = true; base.scalp = P[PART.face]; base.tone0 = new THREE.Color(...avg.skin); base.tone1 = new THREE.Color(...avg.hand); base.blank = avg.blank; base.fur = P[PART.under]; base.cuffs = cutPiece(base.fur, (x, y) => y < 1.35);
    armsOut(base);
  };
  // The library's arms hang close to a slim body: hanging arms go outwards here, raised arms stay as they are.
  function armsOut(base) {
    const B = findBones(base.scene), n = base.ids.length, q = new THREE.Quaternion(), t = new THREE.Quaternion(), d = new THREE.Vector3(), w = new THREE.Quaternion();
    for (const [s, g] of [['L', 1], ['R', -1]]) {
      const i = base.ids.indexOf('arm' + s), inv = B['arm' + s].parent.getWorldQuaternion(w).clone().invert().multiply(base.frame), down = new THREE.Vector3(0, -1, 0).applyQuaternion(inv), side = new THREE.Vector3(g, 0, 0).applyQuaternion(inv), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(inv);
      for (const k in base.clips) for (let c = base.clips[k], f = 0; f < c.n; f++) {
        const o = (f * n + i) * 4; q.fromArray(c.q, o); d.set(0, 1, 0).applyQuaternion(q); const lo = d.dot(down), turn = Math.max(0, ARM_OUT - Math.atan2(d.dot(side), Math.max(0.2, lo))) * THREE.MathUtils.smoothstep(lo, 0.35, 0.8);
        t.setFromAxisAngle(ahead, g * turn).multiply(q).toArray(c.q, o);
      }
      // Hands that would sink into the belly: the upper arm swings forward until wrist and knuckles are outside.
      const chain = ['spine1', 'spine2', 'shoulder' + s, 'arm' + s, 'foreArm' + s, 'hand' + s, 'middle' + s + '1'].filter(id => B[id]), ix = chain.map(id => base.ids.indexOf(id)), at = B.spine1.getWorldPosition(new THREE.Vector3()), spin = B.spine1.getWorldQuaternion(new THREE.Quaternion()), rest = B.spine1.quaternion.clone().invert(), p = new THREE.Vector3(), r = new THREE.Quaternion();
      const inBelly = (c, f, last) => { p.set(0, 0, 0); for (let j = last; j > 0; j--) { r.fromArray(c.q, (f * n + ix[j]) * 4); if (j < last) p.applyQuaternion(r); p.add(B[chain[j]].position); } r.fromArray(c.q, (f * n + ix[0]) * 4).premultiply(rest); p.applyQuaternion(r.normalize()).applyQuaternion(spin).add(at); return p.y > 0.8 && p.y < 1.42 && Math.hypot(p.x / 0.3, (p.z + 0.02) / 0.345) < 1; };
      const step = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-1, 0, 0).applyQuaternion(inv), 0.06), aside = new THREE.Quaternion().setFromAxisAngle(ahead, g * 0.02);
      for (const k in base.clips) for (let c = base.clips[k], f = 0; f < c.n; f++) for (let tries = 0; tries < 12 && (inBelly(c, f, chain.length - 1) || inBelly(c, f, chain.indexOf('hand' + s))); tries++) { const o = (f * n + i) * 4; q.fromArray(c.q, o).premultiply(step).premultiply(aside).toArray(c.q, o); }
    }
  }
  // How far the parka reaches forward at (x, y), and what moves there: for things that lie on the belly.
  function onBelly(base) {
    if (base.belly) return base.belly;
    const p = base.pieces[PART.top], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setIndex(p.idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), r = new THREE.Raycaster(), from = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, -1);
    return (base.belly = (x, y) => { r.set(from.set(x, y, 1), dir); const h = r.intersectObject(m)[0]; if (!h) return null; const i = h.face.a; return { z: h.point.z, si: p.si.slice(i * 4, i * 4 + 4), sw: p.sw.slice(i * 4, i * 4 + 4) }; });
  }
  // A piece of cloth that hangs on the front of the parka; shape(v) gives the middle and half width of a row, v runs from top (0) to hem (1).
  function drape(base, y0, y1, nx, ny, lift, shape) {
    const at = onBelly(base), p = rawPiece(), n = nx + 1; let last = { z: 0.2, si: [base.boneIx.spine2, 0, 0, 0], sw: [1, 0, 0, 0] };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const v = j / ny, u = i / nx * 2 - 1, y = y0 + (y1 - y0) * v, [c, w] = shape(v), x = c + u * w; last = at(x, y) || at(x * 0.8, y) || last;
      p.pos.push(x, y, last.z + lift * (1 - 0.55 * u ** 4) + 0.003 * v * Math.sin(u * 7)); p.part.push(PART.trim); p.si.push(...last.si); p.sw.push(...last.sw); p.uv.push(0, 0);
    }
    for (let k = 0; k < 3; k++) for (let j = 1; j < ny; j++) for (let i = 0; i <= nx; i++) { const o = (j * n + i) * 3 + 2; p.pos[o] = Math.max(p.pos[o], (p.pos[o - n * 3] + p.pos[o + n * 3]) / 2); } // straight over the seams
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * n + i, b = a + n; p.idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setIndex(p.idx); g.computeVertexNormals(); p.nor = Array.from(g.attributes.normal.array); return p;
  }
  const plainUv = (base, p) => { for (let i = 0; i < p.uv.length; i += 2) { p.uv[i] = base.blank[0]; p.uv[i + 1] = base.blank[1]; } return p; }; // the game's pieces have no picture of their own
  const locks = hairExtras; hairExtras = (base, style) => base.stout ? [...locks(base, style), ...(style === 'tousled' || style === 'spiky' ? [shellPiece(base, 'crop', PART.hair)] : [])].map(p => plainUv(base, p)) : locks(base, style);
  const shell = shellPiece; shellPiece = (base, ...a) => base.stout ? plainUv(base, shell(base, ...a)) : shell(base, ...a);
  // The light copy for the distance: like the game's, but it never mixes two places of the picture (this body's picture has more seams).
  const light = lightPiece; let mine = false;
  lightPiece = (p, cell) => {
    if (!mine) return light(p, cell);
    const n = p.part.length, up = new Int32Array(n).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, spot = new Map(), seen = new Map(), to = new Int32Array(n), out = rawPiece();
    for (let i = 0; i < p.idx.length; i += 3) { const a = root(p.idx[i]); up[root(p.idx[i + 1])] = a; up[root(p.idx[i + 2])] = a; }
    for (let i = 0; i < n; i++) {
      const k = p.part[i], c = k <= 1 || k >= 5 && k <= 8 ? cell * 0.75 : cell, place = Math.floor(p.pos[i * 3] / c) + ',' + Math.floor(p.pos[i * 3 + 1] / c) + ',' + Math.floor(p.pos[i * 3 + 2] / c) + ',' + k, key = place + ',' + root(i);
      if (!spot.has(place)) spot.set(place, i);
      if (!seen.has(key)) { const s = spot.get(place); seen.set(key, out.part.length); out.part.push(k); for (const [a, m, from] of [['pos', 3, s], ['nor', 3, i], ['uv', 2, i], ['si', 4, s], ['sw', 4, s]]) for (let j = 0; j < m; j++) out[a].push(p[a][from * m + j]); }
      to[i] = seen.get(key);
    }
    for (let i = 0; i < p.idx.length; i += 3) { const a = to[p.idx[i]], b = to[p.idx[i + 1]], c = to[p.idx[i + 2]]; if (a !== b && b !== c && a !== c) out.idx.push(a, b, c); }
    return out;
  };
  const worn = wearPieces;
  wearPieces = (base, list) => {
    if (!base.stout) return worn(base, list);
    const L = [], move = (what, f, k) => { for (const p of worn(base, [what]).slice(0, k)) { const v = [0, 0, 0]; for (let i = 0; i < p.pos.length; i += 3) { v[0] = p.pos[i]; v[1] = p.pos[i + 1]; v[2] = p.pos[i + 2]; f(v); p.pos[i] = v[0]; p.pos[i + 1] = v[1]; p.pos[i + 2] = v[2]; } L.push(p); } };
    for (const what of list) {
      if (what === 'scarf') { move(what, v => { v[0] *= 1.34; v[2] = v[2] * 1.36 - 0.004; v[1] += 0.004; }, 2); L.push(drape(base, 1.49, 1.15, 4, 10, 0.031, v => [0.062 + 0.012 * v, 0.04 + 0.006 * v])); }
      else if (what === 'pack') move(what, v => { v[2] -= 0.13; });
      else if (what === 'pads') move(what, v => { v[0] += Math.sign(v[0]) * 0.03; v[1] += 0.02; });
      else if (what === 'apron') L.push(drape(base, 1.4, 0.78, 12, 16, 0.036, v => [0, 0.1 + 0.105 * THREE.MathUtils.smoothstep(v, 0.12, 0.42)]));
      else L.push(...worn(base, [what]));
    }
    for (const p of L) plainUv(base, p);
    return L;
  };
  const person = makeRealHuman; makeRealHuman = (o, figure) => person(figure === 'stout' && o.hat === 'hood' ? Object.assign({}, o, { hat: 'none' }) : o, figure); // the hood of the parka stays on the back
  const dress = dressOne;
  dressOne = (base, root, o, figure) => {
    if (!base.stout) return dress(base, root, o, figure);
    const wear = (o.wear || []).filter(w => !BUILT_IN.includes(w)), b = buildOf(o, 'man') || {}, q = Object.assign({}, o, { wear, puff: 0, hair: o.hair || 'ring', beard: ['none', 'stubble'].includes(o.beard) ? 'none' : 'short' });
    q.shirt = (o.wear || []).some(w => w === 'coat' || w === 'robe' || w === 'jacket') && o.over || o.shirt || '#34566a'; q.under = o.under || '#d8cfbe'; q.vest = o.trim || '#6a4a30'; // the parka is the coat, and it has its own belt
    q.build = { belly: 0, hips: 0, chest: (b.chest || 0) * 0.4, limbs: (b.limbs || 0) * 0.5, jaw: (b.jaw || 0) * 0.6, nose: b.nose || 0, cheeks: (b.cheeks || 0) * 0.7, brow: (b.brow || 0) * 0.6 };
    base.pieces[PART.under] = wear.includes('scarf') ? base.cuffs : base.fur; mine = true; const main = dress(base, root, q, figure); mine = false; main.material.shape.kinds = { value: PART_KIND.map((k, i) => new THREE.Vector4(...(KIND[i] || k))) };
    return main;
  };
})();
