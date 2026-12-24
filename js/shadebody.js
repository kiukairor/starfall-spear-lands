// Shade, 5.4 m, thin, in a dancer's black coat. shade.glb: meshes Shade_high (12,250 triangles) and Shade_low (1,470), one material, 39 bones. Needs only THREE (r149).
//
//   const s = new ShadeActor(gltf);  scene.add(s.root);  s.play('sit');
//   s.root.position / s.root.rotation.y        origin on the ground under his standing feet, he looks along +z
//   s.play('rise', { then: 'stand' });         fade in seconds is the third key: { then, fade: .35, speed: 1 }
//   s.update(dt, metres);                      metres = how far he walked in this picture (the steps then fit the floor); leave it out otherwise
//   s.look(place, 1);                          head and chest turn to a point in the world (THREE.Vector3), 0 = look away again; soft by itself
//   s.far = true;                              the cheap mesh (more than about 25 m away)
//   s.bones.hand_l / hand_r / head / chest     for effects: s.at('hand_r', out) gives the place in the world
//
// Clips: sit (loop, on a wall 2.2 m high, left hand flat beside him), sit_look (loop, the same with the face raised), rise 3.6 s, sit_down 4.0 s, stand (loop), walk (loop, 2.55 m in 2.5 s),
//        cast 1.4 s (lets go at 0.8), nova 2.0 s (both arms, lets go at 1.1), hurt 1.1 s, kneel 3.6 s (on one knee, stays), kneel_idle (loop), offer 4.2 s (from the kneel: the back comes up, the open right hand reaches out; stays), offer_idle (loop), bow 4.4 s.
// Kneeling he is 0.4 m in front of his origin; the open hand of offer is about 2.2 m in front of it and 1.5 m above the ground.
// The wall: top at y = 2.2, front edge 0.80 m behind the origin (z = -0.80). rise ends and sit_down begins on the origin, so nothing has to be moved. His left hand rests at about (0.88, 2.2, -0.98): lay the cloth there.
(function () {
  const LOOP = { sit: 1, sit_look: 1, stand: 1, walk: 1, kneel_idle: 1, offer_idle: 1 }, STEP = 2.55, V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  class ShadeActor {
    constructor(gltf, { clone = null } = {}) {
      this.root = clone ? clone(gltf.scene) : gltf.scene; this.bones = {}; this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (o.name.endsWith('_low')) this.low = o; else this.high = o; this.material = o.material; } });
      this.mixer = new THREE.AnimationMixer(this.root); this.clips = {}; for (const c of gltf.animations) { const a = this.mixer.clipAction(c); if (!LOOP[c.name]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.clips[c.name] = a; }
      this.now = null; this.then = null; this.aim = null; this.k = 0; this.want = 0; this.yaw = this.pitch = 0; this.far = false; this.own = ['chest', 'neck', 'head'].map(n => [this.bones[n], new THREE.Quaternion(), false]);
      this.mixer.addEventListener('finished', e => { if (this.clips[this.now] === e.action && this.then) { const n = this.then; this.then = null; this.play(n, { fade: .25 }); } });
    }
    get far() { return this._far; }
    set far(v) { this._far = v; if (this.low) this.low.visible = v; if (this.high) this.high.visible = !v; }
    play(name, { then = null, fade = .35, speed = 1, again = false } = {}) { const a = this.clips[name]; if (!a) return 0; this.then = then; if (this.now === name && LOOP[name] && !again) return a.getClip().duration; const b = this.clips[this.now]; a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (b && b !== a && fade > 0) a.crossFadeFrom(b, fade, false); else if (b && b !== a) b.stop(); this.now = name; return a.getClip().duration / speed; }
    get time() { const a = this.clips[this.now]; return a ? a.time : 0; }
    look(place, k = 1) { if (place) this.aim = (this.aim || new THREE.Vector3()).copy(place); this.want = place ? k : 0; }
    at(bone, out = new THREE.Vector3()) { return this.bones[bone].getWorldPosition(out); }
    update(dt, metres) {
      const w = this.clips.walk; if (this.now === 'walk' && metres !== undefined && dt > 0) w.timeScale = Math.min(3, metres / dt / (STEP / w.getClip().duration)); for (const o of this.own) if (o[2]) { o[0].quaternion.copy(o[1]); o[2] = false; }   // take back what look() added: the mixer writes only what changes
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
  window.ShadeActor = ShadeActor;
})();
