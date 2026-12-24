// People of the rainy city. Four bodies (tall.glb, broad.glb, woman.glb, granny.glb), one skeleton, one material and one draw call each. Needs only THREE (r149).
//   Each file: meshes WHO_high, WHO_low. 1.72 m at scale 1, origin between the feet, looks along +z, its left is +x.
//
//   const p = new PasserBy(gltf, { clone: THREE.SkeletonUtils.clone });  scene.add(p.root);         // clone: for every one after the first of a file
//   p.set({ coat, tall, hat, bag, scarf, scarfColor, hatColor, hair, skin });     only what you name changes; colours as anything THREE.Color takes
//       hat 0 none · 1 felt hat · 2 flat cap (women: beret) · 3 knitted cap (women: headscarf, in scarfColor) · bag, scarf true / false · skin: '#ffffff' as painted, darker = darker
//   p.play('walk', { then, fade, speed, again });      p.mood(k)  0 sour .. 1 almost civil: blends walk into walk_easy and stand into stand_easy
//   p.umbrella(true);                                  the arm on the -x side holds an umbrella over any clip: fist at x -0.19, y 1.15, z 0.24
//   p.update(dt, speed);                               once per picture; speed in m/s, the feet follow it; from 2.0 to 2.6 m/s play('walk') goes over into run
//   p.bones = { head, neck, upper: [r, l], fore: [r, l], hand: [r, l] }     0 = the -x side. Turn them after update(); they are put back before the next clip step
//   p.far = true;  p.at('hand_l', out)
//
// Metres in one round of two steps: walk 1.28 (1.10 s), walk_easy 1.38 (1.10 s), run 2.05 (0.70 s).
// Loops: walk, walk_easy, run, stand 8, stand_easy 8, wait 10 (shifts the weight, looks at the watch), talk 5 (left hand), shelter 8 (arms crossed, back to a wall), sit 8 (seat 0.46 m high).
// Once: grumble 2.8 (shrug, a hand thrown), look_up 1.5 (stays), step_aside 1.2 (turns the right shoulder back), kick 1.2 (right foot, meets the ball at 0.45 to 0.5 s).
(function () {
  const LOOP = { walk: 1, walk_easy: 1, run: 1, stand: 1, stand_easy: 1, wait: 1, talk: 1, shelter: 1, sit: 1, umbrella: 1 }, D = { walk: 1.28, walk_easy: 1.38, run: 2.05 }, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion();
  const BUILD = { tall: { stoop: 2, splay: 1, head: 0 }, broad: { stoop: -1, splay: 10, head: 0 }, woman: { stoop: 0, splay: 0, head: 0 }, granny: { stoop: 12, splay: 5, head: -9 } };       // degrees: bent back, arms held away, chin up against it
  const VERT = `#include <begin_vertex>
    { int c = int(_tint * 10.0 + 0.5); ppTint = c == 1 ? ppCoat : c == 2 || c == 3 ? ppHat : c == 4 || c == 7 ? ppScarf : c == 6 || c == 9 ? ppHair : c == 8 ? ppSkin : vec3(1.0); if (c >= 2 && c <= 4 && c - 1 != ppWear.x || c == 5 && ppWear.y == 0 || c == 7 && ppWear.z == 0 || c == 9 && ppWear.x == 3) transformed = vec3(0.0, 1.2, 0.0); }`;
  function patch(m, u) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute float _tint; uniform vec3 ppCoat, ppHat, ppScarf, ppHair, ppSkin; uniform ivec3 ppWear; varying vec3 ppTint;\n' + s.vertexShader.replace('#include <begin_vertex>', VERT); s.fragmentShader = 'varying vec3 ppTint;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= ppTint;'); };
    m.customProgramCacheKey = () => 'passer' + m.type; return m;
  }
  class PasserBy {
    constructor(gltf, { clone = null } = {}) {
      this.root = clone ? clone(gltf.scene) : gltf.scene; const B = this.bone = {}; this.root.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (o.name.endsWith('_low')) this.low = o; else this.high = o; } }); this.who = this.high.name.replace('_high', '');
      const col = c => ({ value: new THREE.Color(c) }); this.u = { ppCoat: col('#8a8c92'), ppHat: col('#7a746c'), ppScarf: col('#9a4a44'), ppHair: col('#5a4a3c'), ppSkin: col('#ffffff'), ppWear: { value: new Int32Array([1, 1, 1]) } }; this.material = patch(this.high.material.clone(), this.u);
      const dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.material.map, alphaTest: this.material.alphaTest, side: THREE.DoubleSide }), this.u); for (const o of [this.high, this.low]) if (o) { o.material = this.material; o.customDepthMaterial = dm; }
      this.bones = { head: B.head, neck: B.neck, upper: [B.arm_r, B.arm_l], fore: [B.fore_r, B.fore_l], hand: [B.hand_r, B.hand_l] }; this.mixer = new THREE.AnimationMixer(this.root); this.clips = {}; for (const c of gltf.animations) { const a = this.mixer.clipAction(c); if (!LOOP[c.name]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.clips[c.name] = a; }
      this.saved = ['chest', 'neck', 'head', 'arm_r', 'fore_r', 'hand_r', 'fing_r', 'tip_r', 'thumb_r', 'arm_l', 'fore_l', 'hand_l', 'fing_l', 'tip_l', 'thumb_l'].map(n => [B[n], new THREE.Quaternion(), false]);
      const g = gltf.animations.find(c => c.name === 'umbrella'); this.um = ['arm_r', 'fore_r', 'hand_r', 'fing_r', 'tip_r', 'thumb_r'].map(n => { const t = g && g.tracks.find(t => t.name === n + '.quaternion'); return t ? [B[n], new THREE.Quaternion().fromArray(t.values)] : null; }).filter(Boolean); this.umWant = this.umK = 0;
      this.build = Object.assign({}, BUILD[this.who]); this.k = 0; this.mix = { easy: 0, run: 0 }; this.now = null; this.then = null; this.far = false; this.mixer.addEventListener('finished', e => { if (this.clips[this.now] === e.action && this.then) { const n = this.then; this.then = null; this.play(n); } });
    }
    get far() { return this._far; }
    set far(v) { this._far = v; if (this.low) this.low.visible = v; this.high.visible = !v; }
    set(o) { const u = this.u, w = u.ppWear.value; for (const [k, n] of [['coat', 'ppCoat'], ['hatColor', 'ppHat'], ['scarfColor', 'ppScarf'], ['hair', 'ppHair'], ['skin', 'ppSkin']]) if (o[k] !== undefined) { u[n].value.set(o[k]); if (k !== 'skin') u[n].value.multiplyScalar(1.9); } if (o.hat !== undefined) w[0] = o.hat; if (o.bag !== undefined) w[1] = o.bag ? 1 : 0; if (o.scarf !== undefined) w[2] = o.scarf ? 1 : 0; if (o.tall !== undefined) this.root.scale.setScalar(o.tall); return this; }
    mood(k) { this.k = k; } umbrella(on) { this.umWant = on ? 1 : 0; if (this.now === null) this.umK = this.umWant; }
    play(name, { then = null, fade = .25, speed = 1, again = false } = {}) {       // walk and stand each bring their easy brothers along; the weights are set in update
      const a = this.clips[name]; if (!a) return 0; this.then = then; if (this.now === name && LOOP[name] && !again) return a.getClip().duration; const fam = n => n === 'walk' ? ['walk', 'walk_easy', 'run'] : n === 'stand' ? ['stand', 'stand_easy'] : [n]; for (const n of fam(name)) { const c = this.clips[n]; c.reset(); c.timeScale = speed; c.setEffectiveWeight(0); c.play(); }
      this.old = this.now && this.now !== name ? { L: fam(this.now), w: fam(this.now).map(n => this.clips[n].getEffectiveWeight()), t: 0, T: Math.max(fade, 1e-4) } : null; if (this.old && fade <= 0) { for (const n of this.old.L) this.clips[n].stop(); this.old = null; } this.now = name; this.fam = fam(name); this.speed = speed; return a.getClip().duration / speed;
    }
    get time() { const a = this.clips[this.now]; return a ? a.time : 0; }
    at(bone, out = new THREE.Vector3()) { return this.bone[bone].getWorldPosition(out); }
    update(dt, speed) {
      for (const o of this.saved) if (o[2]) o[0].quaternion.copy(o[1]);
      let w = 1; if (this.old) { this.old.t += dt; w = Math.min(1, this.old.t / this.old.T); this.old.L.forEach((n, i) => { if (!this.fam.includes(n)) this.clips[n].setEffectiveWeight(this.old.w[i] * (1 - w)); }); if (w >= 1) { for (const n of this.old.L) if (!this.fam.includes(n)) this.clips[n].stop(); this.old = null; } }
      const s = Math.min(1, dt * 4), C = this.clips; this.mix.easy += (this.k - this.mix.easy) * (this.first ? s : 1); this.first = true; const e = this.mix.easy;
      if (this.now === 'walk') {
        const v = (speed === undefined ? 1.16 : speed) / (this.root.scale.y || 1), r = Math.max(0, Math.min(1, (v - 2.0) / .6)); this.mix.run += (r - this.mix.run) * Math.min(1, dt * 6); const R = this.mix.run, W = [(1 - e) * (1 - R), e * (1 - R), R]; let m = 0; this.fam.forEach((n, i) => { C[n].setEffectiveWeight(W[i] * w); m += W[i] * D[n]; }); const f = Math.min(3.2, v / m); let ph = C.walk.time / 1.10; ph = (ph + dt * f) % 1;
        for (const n of this.fam) { const T = C[n].getClip().duration; C[n].timeScale = 0; C[n].time = ph * T; }
      } else if (this.now === 'stand') { C.stand.setEffectiveWeight((1 - e) * w); C.stand_easy.setEffectiveWeight(e * w); } else if (this.now) { C[this.now].setEffectiveWeight(w); if (D[this.now] && speed !== undefined) C[this.now].timeScale = speed * C[this.now].getClip().duration / D[this.now]; }
      this.mixer.update(dt); for (const o of this.saved) { o[1].copy(o[0].quaternion); o[2] = true; }
      const b = this.build, B = this.bone, d = Math.PI / 180; if (b.stoop) B.chest.quaternion.multiply(Q.setFromAxisAngle(X, b.stoop * d)); if (b.head) B.head.quaternion.multiply(Q.setFromAxisAngle(X, b.head * d)); if (b.splay && this.now !== 'shelter') { B.arm_l.quaternion.premultiply(Q.setFromAxisAngle(Z, b.splay * d)); B.arm_r.quaternion.premultiply(Q.setFromAxisAngle(Z, -b.splay * d)); }
      this.umK += (this.umWant - this.umK) * Math.min(1, dt * 7); if (this.umK > .002) for (const [o, q] of this.um) o.quaternion.slerp(q, this.umK);
    }
  }
  window.PasserBy = PasserBy;
})();
