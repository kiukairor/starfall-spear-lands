// The night panther of Verdant, a small helper for Three.js r149 (plain script, optional: the GLB also works alone).
//   const P = new PantherBody(gltf);  scene.add(P.root);      size 1 = 1.4 m from nose to rump, 0.65 m at the shoulder
//   P.play('stare');  P.play('pounce', { then: 'crouch' });  P.speed('walk', 1.2)
//   P.move(metresPerSecond)        picks stand, walk, trot or run by itself and lets the paws keep step; P.move(v, 'prowl') circles low
//   P.look(vec3 | null)            head and eyes follow a place in the world
//   P.ember(k)                     the fire in its coat: 0 out, 1 as painted, 2 to 3 burning; it breathes by itself, slowly and unevenly
//   P.eyes(k)                      the shine of the eyes: 0 out, 1 as painted, 3 eyes in the dark
//   P.wave()                       one bright wave runs from the head to the end of the tail
//   P.hue('#ff7420' | null)        another colour for the embers
//   P.place(name, out)             'nose', 'paw_l', 'paw_r', 'back', 'tail' in the world
//   P.reach = 0.45                 where the light version takes over (1 = 13 m times its size); on a weak level use gfxLevel().near
//   each frame: P.update(dt, metresToCamera)
(() => {
  const ONCE = { slowblink: 1, bow: 1, pounce: 1, swipe: 1, snarl: 1, shake: 1, offer: 1 }, V = () => new THREE.Vector3(), a = V(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const PACE = { prowl: 0.433, walk: 0.757, trot: 1.818, run: 6.17 }, NEAR = 13, FAR = 11;      // metres per second at which the paws do not slide
  const PLACES = { nose: ['head', 0, 0.02, 0.236], paw_l: ['fl_to', 0, 0, 0.06], paw_r: ['fr_to', 0, 0, 0.06], back: ['body', 0, 0.08, 0], tail: ['tail9', 0, 0.07, -0.06] };
  function fire(m, u) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = 'varying float vAlong, vSide;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAlong = position.z; vSide = position.x;');
      s.fragmentShader = 'uniform vec4 uFire; uniform vec3 uHue; uniform float uTime, uHued; varying float vAlong, vSide;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `
        { vec3 g = texture2D(emissiveMap, vUv).rgb; bool eye = vUv.x > .75 && vUv.x < .875 && vUv.y > .375 && vUv.y < .5;
          if (eye) totalEmissiveRadiance *= g * uFire.y;
          else { float k = uFire.x; g = mix(g, uHue * (g.b + g.r), uHued);
            #ifdef LITE
            k *= .72 + .28 * sin(uTime * .9 + vAlong * 5.);
            #else
            { float s = vSide * 13.; k *= .30 + .85 * smoothstep(-.9, .9, sin(uTime * .83 + 2.6 * sin(vAlong * 4.7 + s) + 1.9 * sin(uTime * .19 - vAlong * 2.1)) * .7 + .3 * sin(uTime * 1.37 - vAlong * 11. + s * 1.7)); }
            #endif
            float w = (vAlong - uFire.z) * 5.; totalEmissiveRadiance *= g * (k + uFire.w * exp(-w * w)); } }`);
    }; m.customProgramCacheKey = () => 'panther2'; m.needsUpdate = true;
  }
  class PantherBody {
    constructor(gltf, own) {
      const r = this.root = own || gltf.scene; this.bones = {}; this.now = ''; this.mixer = new THREE.AnimationMixer(r); this.clips = {}; this.lk = this.yaw = this.nod = 0; this.lookAt = null; this.reach = 1; this.w = -1; this.u = { uFire: { value: new THREE.Vector4(1, 1, 9, 0) }, uHue: { value: new THREE.Color() }, uTime: { value: 0 }, uHued: { value: 0 } };
      r.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { this[/low/.test(o.name) ? 'low' : 'high'] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.low.visible = false; const m = this.material = this.high.material.clone(); this.high.material = this.low.material = m; fire(m, this.u);
      for (const k of gltf.animations) { const x = this.clips[k.name] = this.mixer.clipAction(k); if (ONCE[k.name]) { x.setLoop(THREE.LoopOnce); x.clampWhenFinished = true; } }
      this.mixer.addEventListener('finished', () => { if (this.next) { const n = this.next; this.next = null; this.play(n, { fade: 0.25 }); } });
    }
    play(name, o = {}) { const x = this.clips[name]; if (!x) return; if (this.now === name && !o.again) return x; const f = o.fade ?? (name === 'pounce' || name === 'swipe' ? 0.08 : 0.25); for (const k in this.clips) if (k !== name && (this.clips[k].isRunning() || k === this.now)) this.clips[k].fadeOut(f); x.reset().setEffectiveWeight(1).fadeIn(f).play(); x.timeScale = o.speed || 1; this.now = name; this.next = o.then || null; return x; }
    speed(name, s) { this.clips[name].timeScale = s; }
    move(v, how) { const s = this.root.scale.x, n = how || (v < 0.05 * s ? 'stand' : v < 1.25 * s ? 'walk' : v < 3.4 * s ? 'trot' : 'run'); this.play(n); if (PACE[n]) this.clips[n].timeScale = Math.max(0.5, Math.min(2.2, v / s / PACE[n])); }
    look(p) { this.lookAt = p; }
    ember(k) { this.u.uFire.value.x = k; }
    eyes(k) { this.u.uFire.value.y = k; }
    wave() { this.w = 0; }
    hue(c) { this.u.uHued.value = c ? 1 : 0; if (c) this.u.uHue.value.set(c); }
    place(n, out) { const p = PLACES[n]; return this.bones[p[0]].localToWorld((out || V()).set(p[1], p[2], p[3])); }
    update(dt, far) {
      if (far !== undefined) { const f = far > (this.low.visible ? FAR : NEAR) * this.root.scale.x * this.reach; this.low.visible = f; this.high.visible = !f; }
      const F = this.u.uFire.value; this.u.uTime.value = (this.u.uTime.value + dt) % 628.3; if (this.w >= 0) { this.w += dt / 1.1; F.z = 0.7 - 2.3 * this.w; F.w = 2.6 * Math.sin(Math.PI * Math.min(this.w, 1)); if (this.w >= 1) { this.w = -1; F.w = 0; } }
      this.mixer.update(dt); const B = this.bones, k = 1 - Math.exp(-dt * 5); this.root.updateWorldMatrix(true, true);
      const still = !{ sleep: 1, shake: 1, run: 1, pounce: 1, swipe: 1, cling: 1, bow: 1 }[this.now]; let y = 0, x = 0, on = 0;
      if (this.lookAt && still) { B.neck2.worldToLocal(a.copy(this.lookAt)).sub(B.head.position); y = Math.max(-1.05, Math.min(1.05, Math.atan2(a.x, a.z))); x = Math.max(-1.0, Math.min(0.5, -Math.atan2(a.y - 0.02, Math.hypot(a.x, a.z)))); on = a.z > -0.4 || Math.abs(y) < 1.04 ? 1 : 0; }
      this.lk += (on - this.lk) * k; this.yaw += (y - this.yaw) * k; this.nod += (x - this.nod) * k;
      if (this.lk > 0.01) { q.setFromEuler(e.set(0, this.yaw * 0.35 * this.lk, 0)); B.neck2.quaternion.multiply(q); q.setFromEuler(e.set(this.nod, this.yaw * 0.65, -this.yaw * 0.12, 'YXZ')); B.head.quaternion.slerp(q, this.lk * 0.9); }
    }
  }
  window.PantherBody = PantherBody;
})();
