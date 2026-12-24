// The Countess, 2.6 m with her crown: the grandest of the drowned court. A mask on a stick before an empty hood; one white glove, one bare arm. Needs only THREE (r149).
//   countess.glb: meshes Countess_high, Countess_low; one material, one draw call; bones head, neck, chest, arm_/fore_/hand_ l and r, mask (child of hand_l) and others.
//
//   const c = new CountessActor(gltf);  scene.add(c.root);  c.play('idle');      origin on the ground (or on the roof of the coach) under her, she looks along +z
//   c.play('show', { then: 'show_idle' });     third key: fade in seconds; speed: 1
//   c.look(place, 1);                          chest, neck and head turn to a point in the world; 0 = look away again
//   c.fade = 1;                                0..1, 1 = there. The hem dissolves by itself and sways.
//   c.update(dt);                              once per picture
//   c.at('hand_r', out)                        place of a bone in the world
//   c.mask(true / false);                      the mask with its stick, in her hand or gone
//   c.far = true;                              the cheap mesh
//
// Clips: idle (loop, the mask before the hood), speak (loop, the mask nods with the words, the bare hand talks), show 3.0 s (holds out the bare arm and looks at it; stays), show_idle (loop),
//        lower 2.4 s (the mask sinks to her breast: there is nobody behind it; stays), bare (loop, the same), lift 2.0 s (the mask goes up again), curtsey 3.2 s, wave 3.0 s (goodnight).
(function () {
  const LOOP = { idle: 1, speak: 1, show_idle: 1, bare: 1 }, TIME = { value: 0 }, V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  // the hem: thin cloth is left out point by point, and what is low sways
  const VERT = `#include <begin_vertex>
    cnThin = _tint; { float y = transformed.y, low = 1.0 - smoothstep(0.15, 1.15, y); transformed.x += (0.030 * sin(cnTime * 1.1 + y * 2.6) + 0.012 * sin(cnTime * 2.3 + y * 5.0 + transformed.z * 4.0)) * low; transformed.z += (0.040 * sin(cnTime * 0.8 + y * 2.0) + 0.012 * sin(cnTime * 1.9 + y * 4.3 + transformed.x * 5.0)) * low; }`;
  function patch(m, u) {
    m.onBeforeCompile = s => { s.uniforms.cnTime = TIME; s.uniforms.cnFade = u; s.vertexShader = 'attribute float _tint; uniform float cnTime; varying float cnThin;\n' + s.vertexShader.replace('#include <begin_vertex>', VERT);
      s.fragmentShader = 'uniform float cnFade; varying float cnThin;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float cnA = cnThin * cnThin * 1.15 * cnFade; if (cnA < 0.999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > cnA) discard;'); };
    m.customProgramCacheKey = () => 'countess' + m.type; return m;
  }
  class CountessActor {
    constructor(gltf, { clone = null } = {}) {
      this.root = clone ? clone(gltf.scene) : gltf.scene; this.bones = {}; this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (o.name.endsWith('_low')) this.low = o; else this.high = o; this.material = o.material; } });
      this._fade = { value: 1 }; const m = this.material = patch(this.high.material.clone(), this._fade), dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: m.alphaTest, side: THREE.DoubleSide }), this._fade); for (const o of [this.high, this.low]) if (o) { o.material = m; o.customDepthMaterial = dm; }
      this.mixer = new THREE.AnimationMixer(this.root); this.clips = {}; for (const c of gltf.animations) { const a = this.mixer.clipAction(c); if (!LOOP[c.name]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.clips[c.name] = a; }
      this.now = null; this.then = null; this.aim = null; this.k = 0; this.want = 0; this.yaw = this.pitch = 0; this.far = false; this.own = ['chest', 'neck', 'head'].map(n => [this.bones[n], new THREE.Quaternion(), false]);
      this.mixer.addEventListener('finished', e => { if (this.clips[this.now] === e.action && this.then) { const n = this.then; this.then = null; this.play(n, { fade: .25 }); } });
    }
    get fade() { return this._fade.value; }
    set fade(v) { this._fade.value = v; }
    mask(on) { this.bones.mask.scale.setScalar(on ? 1 : 0.0001); }
    get far() { return this._far; }
    set far(v) { this._far = v; if (this.low) this.low.visible = v; if (this.high) this.high.visible = !v; }
    play(name, { then = null, fade = .35, speed = 1, again = false } = {}) { const a = this.clips[name]; if (!a) return 0; this.then = then; if (this.now === name && LOOP[name] && !again) return a.getClip().duration; const b = this.clips[this.now]; a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (b && b !== a && fade > 0) a.crossFadeFrom(b, fade, false); else if (b && b !== a) b.stop(); this.now = name; return a.getClip().duration / speed; }
    get time() { const a = this.clips[this.now]; return a ? a.time : 0; }
    look(place, k = 1) { if (place) this.aim = (this.aim || new THREE.Vector3()).copy(place); this.want = place ? k : 0; }
    at(bone, out = new THREE.Vector3()) { return this.bones[bone].getWorldPosition(out); }
    update(dt, metres) {
      TIME.value += dt; for (const o of this.own) if (o[2]) { o[0].quaternion.copy(o[1]); o[2] = false; }   // take back what look() added: the mixer writes only what changes
      this.mixer.update(dt);
      this.k += (this.want - this.k) * Math.min(1, dt * 2.2); if (!this.aim || this.k < .002) return;
      for (const o of this.own) { o[1].copy(o[0].quaternion); o[2] = true; }
      const h = this.bones.head, n = this.bones.neck, c = this.bones.chest; this.root.updateMatrixWorld(true); h.getWorldPosition(V); this.root.worldToLocal(V); const hx = V.x, hy = V.y + .4, hz = V.z; V.copy(this.aim); this.root.worldToLocal(V); V.x -= hx; V.y -= hy; V.z -= hz;
      const yaw = Math.max(-1.25, Math.min(1.25, Math.atan2(V.x, V.z))), pit = Math.max(-.5, Math.min(.95, Math.atan2(-V.y, Math.hypot(V.x, V.z)))); const f = Math.min(1, dt * 3); this.yaw += (yaw - this.yaw) * f; this.pitch += (pit - this.pitch) * f;
      const put = (b, a) => { b.parent.getWorldQuaternion(Q); const R = this.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q); const T = new THREE.Quaternion().setFromEuler(E.set(this.pitch * a * .6, this.yaw * a, 0, 'YXZ')); b.quaternion.premultiply(R.clone().invert().multiply(T).multiply(R)); b.updateMatrixWorld(true); };
      put(c, .22 * this.k); put(n, .30 * this.k);
      h.getWorldQuaternion(Q); const R = this.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q), T = new THREE.Quaternion().setFromEuler(E.set(this.pitch, this.yaw, 0, 'YXZ')); R.slerp(T, .8 * this.k); h.parent.getWorldQuaternion(Q); h.quaternion.copy(Q.invert().multiply(this.root.getWorldQuaternion(new THREE.Quaternion())).multiply(R)); h.updateMatrixWorld(true);
    }
  }
  window.CountessActor = CountessActor;
})();
