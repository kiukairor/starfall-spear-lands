// The drowned dancers. Needs only THREE (r149). Two ways to use dancers.glb:
//
// A) the whole ball in four draw calls (gentlemen and ladies, near and far), whatever their number:
//      const ball = new DancerCrowd(gltf, 7, 7);  scene.add(ball.root);
//      const d = ball.list[i];                    // 0..6 gentlemen, 7..13 ladies: plain fields, change them whenever you like
//      d.x, d.y, d.z, d.turn (radians, 0 = looks along +z), d.scale, d.show
//      d.play('waltz_lead', fade = 0.3)           // any clip or pose of the file; d.t = its time in seconds; d.speed (0 = frozen)
//      d.head = yaw, d.nod = pitch                // the skull alone, on top of the clip; any angle, also half a turn
//      d.look(x, y, z)                            // -> the yaw that faces a place in the world (does not set it)
//      d.tint.set('#6a1620')                      // the colour of coat or gown; lace, gold thread, bones keep theirs
//      ball.update(dt, camera.position)           // once per picture, after the changes; changes near and far at ball.far metres
// B) one body with a skeleton of its own, as any GLB: new DancerBody(gltf, 'Gentleman' | 'Lady'): .root .bones .play(name, {fade, speed}) .update(dt, metres) .tint(colour)
(function () {
  const HEAD = `
    uniform highp sampler2D dnBones; uniform vec3 dnNeck; uniform float dnHeadIx; attribute vec4 dnClip; attribute vec4 dnHead; attribute vec3 dnTint; attribute float _tint; attribute vec4 skinIndex, skinWeight; varying vec4 vDnTint;
    mat4 dnBone(float i, float f) { int x = int(i + 0.5) * 3, y = int(f + 0.5); vec4 a = texelFetch(dnBones, ivec2(x, y), 0), b = texelFetch(dnBones, ivec2(x + 1, y), 0), c = texelFetch(dnBones, ivec2(x + 2, y), 0); return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }
    mat4 dnSkin() {
      mat4 m = mat4(0.0); for (int k = 0; k < 4; k++) { float w = skinWeight[k], i = skinIndex[k]; if (w <= 0.0) continue; mat4 b = dnBone(i, dnClip.x) * (1.0 - dnClip.y) + dnBone(i, dnClip.x + 1.0) * dnClip.y; if (dnHead.w > 0.0) b = b * (1.0 - dnHead.w) + dnBone(i, dnHead.z) * dnHead.w;
        if (abs(i - dnHeadIx) < 0.5) { float s = sin(dnHead.x), c = cos(dnHead.x), n = sin(dnHead.y), d = cos(dnHead.y); mat3 r = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, d, n, 0.0, -n, d); b = b * mat4(vec4(r[0], 0.0), vec4(r[1], 0.0), vec4(r[2], 0.0), vec4(dnNeck - r * dnNeck, 1.0)); }
        m += b * w; } return m; }`;
  function patch(m, u) {
    m.vertexColors = false; m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mat3(dnSkin()) * objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (dnSkin() * vec4(transformed, 1.0)).xyz; vDnTint = vec4(dnTint, _tint);');
      if (s.fragmentShader.includes('#include <metalnessmap_fragment>')) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vDnTint;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), vDnTint.rgb * 1.7, vDnTint.a * (1.0 - metalnessFactor));');
    }; m.customProgramCacheKey = () => 'dancers' + m.type; return m;
  }
  const FPS = 15, TINTS = ['#5e1218', '#16382f', '#6b4a14', '#1a2748', '#3c1638', '#4a4640', '#17161a'], v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), mt = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  class Dancer {
    constructor(ball, lady, i) { this.ball = ball; this.lady = lady; this.x = this.y = this.z = 0; this.turn = 0; this.scale = 1; this.show = true; this.t = 0; this.speed = 1; this.clip = 'pose1'; this.head = this.nod = 0; this.tint = new THREE.Color(TINTS[i % TINTS.length]); this.from = 0; this.mix = 0; this.fade = 0; }
    play(name, fade = 0.3) { if (name === this.clip) return this; const c = this.ball.clips[this.clip]; this.from = Math.round(this.frame(c)); this.mix = fade > 0 ? 1 : 0; this.fade = fade; this.clip = name; this.t = 0; return this; }
    frame(c) { return c.n < 2 ? c.at : c.at + (c.loop ? (this.t % c.len + c.len) % c.len : Math.min(Math.max(this.t, 0), c.len)) / c.len * (c.n - 1); }
    look(x, y, z) { let a = Math.atan2(x - this.x, z - this.z) - this.turn - (this.ball.clips[this.clip].yaw || 0); a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; }
  }
  const LOOP = /waltz|idle|walk|escort/;
  class DancerCrowd {
    constructor(gltf, men = 7, women = 7) {
      this.root = new THREE.Group(); this.root.name = 'DancerCrowd'; this.far = 13; this.clips = {}; const src = {}; gltf.scene.traverse(o => { if (o.isSkinnedMesh) src[o.name] = o; }); const one = src.Lady_high || src.Gentleman_high, B = one.skeleton.bones, nb = B.length; let rows = 0;
      for (const a of gltf.animations) { const n = a.duration < 0.2 ? 1 : Math.round(a.duration * FPS) + 1; this.clips[a.name] = { at: rows, n, len: a.duration, loop: LOOP.test(a.name) }; rows += n; }
      // every clip, picture by picture, written into a small picture of numbers
      const T = new Float32Array(nb * 3 * rows * 4), mixer = new THREE.AnimationMixer(gltf.scene), hd = B.findIndex(b => b.name === 'head'), keep = gltf.scene.matrixWorld.clone(); gltf.scene.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
      for (const a of gltf.animations) { const c = this.clips[a.name], act = mixer.clipAction(a); act.setLoop(THREE.LoopOnce); act.clampWhenFinished = true; act.reset().play(); for (let k = 0; k < c.n; k++) { act.time = c.n < 2 ? 0 : Math.min(k / (c.n - 1) * c.len, c.len - 1e-4); mixer.update(0); gltf.scene.updateMatrixWorld(true); for (let i = 0; i < nb; i++) { mt.copy(inv).multiply(B[i].matrixWorld).multiply(one.skeleton.boneInverses[i]); const e = mt.elements, o = ((c.at + k) * nb + i) * 12; for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) T[o + r * 4 + j] = e[j * 4 + r]; if (i === hd && !k) c.yaw = Math.atan2(e[8], e[10]); } } act.stop(); }
      mixer.uncacheRoot(gltf.scene); void keep; one.skeleton.pose(); const tex = this.tex = new THREE.DataTexture(T, nb * 3, rows, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; const neck = new THREE.Vector3().setFromMatrixPosition(mt.copy(one.skeleton.boneInverses[hd]).invert()), u = { dnBones: { value: tex }, dnNeck: { value: neck }, dnHeadIx: { value: hd } };
      const mat = this.material = patch(one.material.clone(), u), dep = this.depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: one.material.map, alphaTest: one.material.alphaTest, side: THREE.DoubleSide }), u); this.parts = [];
      for (const [k, n] of [['Gentleman', men], ['Lady', women]]) for (const lod of ['high', 'low']) { const s = src[k + '_' + lod]; if (!s || !n) continue; const g = new THREE.BufferGeometry(); g.setIndex(s.geometry.index); for (const a of ['position', 'normal', 'uv', '_tint', 'skinIndex', 'skinWeight']) if (s.geometry.attributes[a]) g.setAttribute(a, s.geometry.attributes[a]); const at = {}; for (const [a, z] of [['dnClip', 4], ['dnHead', 4], ['dnTint', 3]]) { at[a] = new THREE.InstancedBufferAttribute(new Float32Array(n * z), z); at[a].setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, at[a]); }
        const m = new THREE.InstancedMesh(g, mat, n); m.name = k + '_' + lod; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.customDepthMaterial = dep; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; this.root.add(m); this.parts.push({ m, at, lady: k === 'Lady', low: lod === 'low' }); }
      this.list = []; for (let i = 0; i < men + women; i++) this.list.push(new Dancer(this, i >= men, i >= men ? i - men + 3 : i)); this.men = this.list.slice(0, men); this.ladies = this.list.slice(men);
    }
    update(dt, eye) {
      for (const p of this.parts) p.m.count = 0; for (const d of this.list) { d.t += dt * d.speed; if (d.mix > 0) d.mix = Math.max(0, d.mix - dt / Math.max(d.fade, 1e-3)); if (!d.show) continue; const dist = eye ? Math.hypot(eye.x - d.x, eye.y - d.y - 1, eye.z - d.z) : 0; d.low = dist > this.far * (d.low ? 0.92 : 1); const p = this.parts.find(p => p.lady === d.lady && p.low === d.low) || this.parts.find(p => p.lady === d.lady); if (!p) continue; const i = p.m.count++, f = d.frame(this.clips[d.clip]), f0 = Math.floor(f), k = d.mix * d.mix * (3 - 2 * d.mix);
        p.m.setMatrixAt(i, mt.compose(v.set(d.x, d.y, d.z), q.setFromAxisAngle(UP, d.turn), sc.setScalar(d.scale))); p.at.dnClip.setXYZW(i, f0, f - f0, 0, 0); p.at.dnHead.setXYZW(i, d.head, d.nod, d.from, k); p.at.dnTint.setXYZ(i, d.tint.r, d.tint.g, d.tint.b); }
      for (const p of this.parts) { p.m.visible = p.m.count > 0; p.m.instanceMatrix.needsUpdate = true; for (const a in p.at) p.at[a].needsUpdate = true; }
    }
    dispose() { this.tex.dispose(); this.material.dispose(); this.depth.dispose(); for (const p of this.parts) p.m.dispose(); }
  }
  class DancerBody {
    constructor(gltf, who = 'Gentleman') { this.root = gltf.scene; this.bones = {}; this.lod = []; this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) { o.visible = false; if (o.name.startsWith(who)) this.lod[/low/.test(o.name) ? 1 : 0] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.mixer = new THREE.AnimationMixer(this.root); this.anims = gltf.animations; this.update(0, 0); }
    play(name, { fade = 0.3, speed = 1, then } = {}) { const a = this.mixer.clipAction(THREE.AnimationClip.findByName(this.anims, name)); a.setLoop(LOOP.test(name) ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.timeScale = speed; if (a !== this.now) { a.reset().play(); if (this.now) a.crossFadeFrom(this.now, fade, false); this.now = a; } if (then) { const f = e => { if (e.action === a) { this.mixer.removeEventListener('finished', f); this.play(then, { fade }); } }; this.mixer.addEventListener('finished', f); } return this; }
    tint(c) { const k = new THREE.Color(c); for (const m of this.lod) { if (!m) continue; const t = m.geometry.attributes._tint, a = new Float32Array(t.count * 3); for (let i = 0; i < t.count; i++) { const w = t.getX(i); a[i * 3] = 1 + (k.r * 1.7 - 1) * w; a[i * 3 + 1] = 1 + (k.g * 1.7 - 1) * w; a[i * 3 + 2] = 1 + (k.b * 1.7 - 1) * w; } m.geometry = m.geometry.clone(); m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)); } return this; }
    update(dt, metres = 0) { this.mixer.update(dt); if (this.lod[0]) this.lod[0].visible = metres < 13 || !this.lod[1]; if (this.lod[1]) this.lod[1].visible = !this.lod[0].visible; }
  }
  window.DancerCrowd = DancerCrowd; window.DancerBody = DancerBody; window.DANCER_TINTS = TINTS;
})();
