// The Doorkeeper, 4 m: an empty suit of plate of about 1450 with a two-handed sword. Needs only THREE (r149).
//   keeper.glb: meshes Keeper_body_high, Keeper_helmet_high, Keeper_sword_high and the same three as ..._low; one material; bones head, visor, neck, chest, hand_l, hand_r, sword (child of hand_r) and others.
//
//   const k = new KeeperActor(gltf);  scene.add(k.root);  k.play('kneel');
//   k.root.position / k.root.rotation.y        origin on the ground between his feet, he looks along +z
//   k.play('rise', { then: 'stand' });         third key: fade in seconds; speed: 1
//   k.update(dt, metres);                      metres = how far he walked in this picture; leave it out otherwise
//   k.look(place, 1);                          chest, collar and helmet turn to a point in the world, also without the helmet; 0 = look away again
//   const h = k.takeHelmet(); scene.add(h);    the helmet as a mesh of its own, where it is now: let it fly, fall, look (rotation is free, its face looks along +z). The collar is empty: you can look in.
//   k.helmet(true / false);                    put on / leave off, without the loose one
//   k.far = true;                              the cheap meshes (more than about 25 m away)
//   k.at('sword', out)                         place of the grip in the world; the point of the blade is 1.95 m down the bone's own -y
//
// Clips: kneel (loop, on one knee, both hands on the sword, its point on the ground), rise 3.0 s, stand (loop, both hands on the planted sword), walk (loop, 1.81 m in 2.2 s, the sword dragged behind),
//        swing 1.8 s (from his right to his left, the blade passes the front at 1.1), slam 2.0 s (the blade meets the ground at 1.2, about 2.7 m in front of him), stagger 1.3 s,
//        kneel_down 3.4 s (stays), feel 4.2 s (after the helmet is gone: his left hand goes up to where the face was, and finds nothing).
(function () {
  const LOOP = { kneel: 1, stand: 1, walk: 1 }, STEP = 1.81, V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  class KeeperActor {
    constructor(gltf, { clone = null } = {}) {
      this.root = clone ? clone(gltf.scene) : gltf.scene; this.bones = {}; this.mesh = {}; this._bare = false; this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const [, part, k] = o.name.split('_'); this.mesh[part + (k === 'low' ? '_low' : '')] = o; this.material = o.material; } });
      this.mixer = new THREE.AnimationMixer(this.root); this.clips = {}; for (const c of gltf.animations) { const a = this.mixer.clipAction(c); if (!LOOP[c.name]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.clips[c.name] = a; }
      this.now = null; this.then = null; this.aim = null; this.k = 0; this.want = 0; this.yaw = this.pitch = 0; this.far = false; this.own = ['chest', 'neck', 'head'].map(n => [this.bones[n], new THREE.Quaternion(), false]);
      this.mixer.addEventListener('finished', e => { if (this.clips[this.now] === e.action && this.then) { const n = this.then; this.then = null; this.play(n, { fade: .25 }); } });
    }
    get far() { return this._far; }
    set far(v) { this._far = v; for (const p of ['body', 'helmet', 'sword']) { const on = !(p === 'helmet' && this._bare); if (this.mesh[p]) this.mesh[p].visible = on && !v; if (this.mesh[p + '_low']) this.mesh[p + '_low'].visible = on && v; } }
    helmet(on) { this._bare = !on; this.far = this._far; }
    takeHelmet() {          // -> a mesh of its own in the place where the helmet is now; its origin is the middle of the helmet
      const m = this.mesh.helmet, g = new THREE.BufferGeometry(), h = this.bones.head; g.setIndex(m.geometry.index); for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, m.geometry.attributes[a].clone());
      const c = new THREE.Vector3(0, 3.66, 0), b = new THREE.Matrix4().copy(m.skeleton.boneInverses[m.skeleton.bones.indexOf(h)]).invert(), at = new THREE.Vector3().setFromMatrixPosition(b); g.translate(-c.x, -c.y, -c.z);
      const o = new THREE.Mesh(g, m.material); o.name = 'Keeper_helmet_loose'; o.castShadow = o.receiveShadow = true; this.root.updateMatrixWorld(true); new THREE.Matrix4().multiplyMatrices(h.matrixWorld, new THREE.Matrix4().makeTranslation(c.x - at.x, c.y - at.y, c.z - at.z)).decompose(o.position, o.quaternion, o.scale); this.helmet(false); return o;
    }
    play(name, { then = null, fade = .35, speed = 1, again = false } = {}) { const a = this.clips[name]; if (!a) return 0; this.then = then; if (this.now === name && LOOP[name] && !again) return a.getClip().duration; const b = this.clips[this.now]; a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (b && b !== a && fade > 0) a.crossFadeFrom(b, fade, false); else if (b && b !== a) b.stop(); this.now = name; return a.getClip().duration / speed; }
    get time() { const a = this.clips[this.now]; return a ? a.time : 0; }
    look(place, k = 1) { if (place) this.aim = (this.aim || new THREE.Vector3()).copy(place); this.want = place ? k : 0; }
    at(bone, out = new THREE.Vector3()) { return this.bones[bone].getWorldPosition(out); }
    update(dt, metres) {
      const w = this.clips.walk; if (this.now === 'walk' && metres !== undefined && dt > 0) w.timeScale = Math.min(3, metres / dt / (STEP / w.getClip().duration)); for (const o of this.own) if (o[2]) { o[0].quaternion.copy(o[1]); o[2] = false; }   // take back what look() added: the mixer writes only what changes
      this.mixer.update(dt);
      this.k += (this.want - this.k) * Math.min(1, dt * 2.2); if (!this.aim || this.k < .002) return;
      for (const o of this.own) { o[1].copy(o[0].quaternion); o[2] = true; }
      const h = this.bones.head, n = this.bones.neck, c = this.bones.chest; this.root.updateMatrixWorld(true); h.getWorldPosition(V); this.root.worldToLocal(V); const hx = V.x, hy = V.y + .3, hz = V.z; V.copy(this.aim); this.root.worldToLocal(V); V.x -= hx; V.y -= hy; V.z -= hz;
      const yaw = Math.max(-1.25, Math.min(1.25, Math.atan2(V.x, V.z))), pit = Math.max(-.5, Math.min(.95, Math.atan2(-V.y, Math.hypot(V.x, V.z)))); const f = Math.min(1, dt * 3); this.yaw += (yaw - this.yaw) * f; this.pitch += (pit - this.pitch) * f;
      const put = (b, a) => { b.parent.getWorldQuaternion(Q); const R = this.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q); const T = new THREE.Quaternion().setFromEuler(E.set(this.pitch * a * .6, this.yaw * a, 0, 'YXZ')); b.quaternion.premultiply(R.clone().invert().multiply(T).multiply(R)); b.updateMatrixWorld(true); };
      put(c, .22 * this.k); put(n, .30 * this.k);
      h.getWorldQuaternion(Q); const R = this.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q), T = new THREE.Quaternion().setFromEuler(E.set(this.pitch, this.yaw, 0, 'YXZ')); R.slerp(T, .8 * this.k); h.parent.getWorldQuaternion(Q); h.quaternion.copy(Q.invert().multiply(this.root.getWorldQuaternion(new THREE.Quaternion())).multiply(R)); h.updateMatrixWorld(true);
    }
  }
  window.KeeperActor = KeeperActor;
})();
