// greencub.js : the panther cub's modelled body (assets/green.js). Until it is unpacked, or if it ever fails, js/greenfolk.js draws the sculpted one.
//   it picks its own gait from q.v and lets the paws keep step; q.clip = { name, once, speed } plays one clip instead (same as the moss-back)
// Clips: stand walk trot run crouch creep peek dart sniff bat reach dip sit pounce tumble climb shake sleep. The bone `hat` is the middle of the brim.
const CUBB = { ask: null, gltf: null, size: 1.85 }; // size: q.size 0.62 becomes a cub of about 0.6 m to the tips of its ears
const CUB_ONCE = { dart: 1, bat: 1, dip: 1, pounce: 1, tumble: 1, reach: 1, shake: 1 }, CUB_PACE = { walk: 0.361, trot: 1.035, run: 2.851, creep: 0.167 };
function loadCub() { if (CUBB.ask || !window.SF_ASSETS || !SF_ASSETS.cub || !THREE.GLTFLoader) return; CUBB.ask = parseGlb('cub').then(g => { SF_ASSETS.cub = null; CUBB.gltf = g; }).catch(e => console.warn('The cub keeps its simple shape', e)); }
const cubV = new THREE.Vector3(), cubQ = new THREE.Quaternion(), cubE = new THREE.Euler(), CUB_STILL = { tumble: 1, sleep: 1, shake: 1, run: 1, dart: 1 };
class CubBody {
  constructor(gltf) {
    this.g = new THREE.Group(); this.model = gltf.scene; this.model.scale.setScalar(CUBB.size); this.g.add(this.model); this.tall = 1; this.bones = {}; this.now = ''; this.mixer = new THREE.AnimationMixer(this.model); this.acts = {}; this.lk = this.yaw = this.nod = 0;
    this.model.traverse(o => { if (o.isMesh && !o.material.userData.calm) { o.material.userData.calm = 1; o.material.color.set('#ffe6bd'); } if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { this[/low/.test(o.name) ? 'low' : 'high'] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    for (const k of gltf.animations) { const x = this.acts[k.name] = this.mixer.clipAction(k); if (CUB_ONCE[k.name]) { x.setLoop(THREE.LoopOnce); x.clampWhenFinished = true; } }
  }
  free() { this.mixer.stopAllAction(); this.model.removeFromParent(); }
  play(name, fade = 0.18, speed = 1, again) {
    const x = this.acts[name]; if (!x) return; if (this.now === name && !again) { x.timeScale = speed; return; }
    for (const k in this.acts) if (k !== name && (this.acts[k].isRunning() || k === this.now)) this.acts[k].fadeOut(fade); x.reset().setEffectiveWeight(1).fadeIn(fade).play(); x.timeScale = speed; this.now = name;
  }
  wear(o) { if (this.bones.hat) this.bones.hat.add(o); }
  pose(q, dt) {
    const v = q.v / q.size, s = CUBB.size, c = q.clip;
    if (c) { if (c !== this.clip) this.play(c.name, 0.15, c.speed || 1, true); this.clip = c; }
    else { this.clip = null; if (q.paw > 0 && !this.pawed) { this.play('bat', 0.1, 1.15, true); this.pawT = 1.05; } this.pawed = q.paw > 0;
      if (this.pawT > 0) this.pawT -= dt; else if (q.fell > 0) q.fell -= dt;
      else if (v > 0.06 * s) { const n = q.low > 0.5 && v < 2.2 * s ? 'creep' : v < 0.72 * s ? 'walk' : v < 1.9 * s ? 'trot' : 'run'; this.play(n, 0.16, clamp(v / s / CUB_PACE[n], 0.5, n === 'creep' ? 4 : 2.4)); }
      else if (q.jolt > 0.92 && Math.random() < 0.3) { this.play('tumble', 0.1, 1, true); q.fell = 1.2; } // sometimes it runs into the one in front and goes head over heels
      else this.play(q.peeks ? 'peek' : q.low > 0.45 ? 'crouch' : q.sit > 0.45 ? 'sit' : 'stand', 0.22); }
    const far = dist(q.x, q.z, R.camera.position.x, R.camera.position.z) > (this.low.visible && !this.high.visible ? 9 : 11) * 1.4 * gfxLevel().near; this.low.visible = far; this.high.visible = !far; this.mixer.update(dt);
    const B = this.bones, k = 1 - Math.exp(-dt * 7); let y = 0, x = 0, on = 0; if (q.look && !CUB_STILL[this.now] && B.neck && B.head) { this.model.updateWorldMatrix(true, true); cubV.set(q.look.x, hillAt(q.look.x, q.look.z) + (q.look === GREEN.queen ? 1.6 : q.look.body ? 0.8 : 1.45), q.look.z); B.neck.worldToLocal(cubV).sub(B.head.position); y = clamp(Math.atan2(cubV.x, cubV.z), -1, 1); x = clamp(-Math.atan2(cubV.y - 0.03, Math.hypot(cubV.x, cubV.z)), -0.75, 0.6); on = cubV.z > -0.1 || Math.abs(y) < 0.99 ? 1 : 0; }
    this.lk += (on - this.lk) * k; this.yaw += (y - this.yaw) * k; this.nod += (x - this.nod) * k; if (this.lk > 0.01) { cubQ.setFromEuler(cubE.set(this.nod, this.yaw, -this.yaw * 0.25, 'YXZ')); B.head.quaternion.slerp(cubQ, this.lk * 0.8); for (const e of ['eye_l', 'eye_r']) if (B[e]) { cubQ.setFromEuler(cubE.set(this.nod * 0.25, this.yaw * 0.22, 0, 'YXZ')); B[e].quaternion.slerp(cubQ, this.lk); } }
  }
}
{ const plain = GF_BODY.cub; GF_BODY.cub = q => { if (q.sleeps) return plain(q); loadCub(); if (!CUBB.gltf) { const b = plain(q); b.waits = () => CUBB.gltf; return b; } return new CubBody(CUBB.gltf); }; } // the big one who sleeps at the end of a trail stays as she was
