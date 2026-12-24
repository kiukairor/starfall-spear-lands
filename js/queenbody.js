// The Queen of Verdant, half moth, half black orchid; a small helper for Three.js r149 (plain script). It paints her sick, healed, or as the Blight.
//   const Q = new QueenBody(gltf);  scene.add(Q.root);  Q.root.scale.setScalar(2.4)      size 1 = 12 m long; 2.4 = the colossus of about 30 m
//   Q.play('ill');  Q.play('lift_head');  Q.play('wings_open', { then: 'stand' });  Q.play('rest', { fade: 2 })
//   Q.colour(i, k)   one of the five colours comes back, k 0..1: 0 blue fore wings, 1 orange hind wings, 2 gold head and fur, 3 magenta orchid, 4 green body, legs and crown
//   Q.heal(k)        all five together; from 0.8 on the dead wood of her crown breaks into blossom.   Q.bloom(k) only the blossoms
//   Q.sick(colour)   the colour of the sickness (black ink to begin with).   Q.glow = 0.55 how much her wings burn from inside when healed
//   Q.blight(k)      0..1: she becomes a flat black shape with white scratches (the Blight in her own body)
//   Q.look(vec3 | null)  neck and head follow a place in the world.   Q.bones.nose, .crown, .head, .eye_l   Q.point('nose', out)
//   Q.reach = 0.45      where the light version takes over (1 = 70 m times her scale); on a weak level use gfxLevel().near
//   each frame: Q.update(dt, metresToCamera)
(() => {
  const ONCE = { lift_head: 1, wings_open: 1, bow: 1, torn: 1 }, V = () => new THREE.Vector3(), a = V(), q = new THREE.Quaternion(), e = new THREE.Euler(), NEAR = 70, FAR = 60;     // metres at size 1 from which the light version is enough
  const HEAD = 'uniform float uQ[6]; uniform vec3 uInk; uniform float uGlow, uBlight, uTime; varying vec2 vQ; float qR = 0., qI = 0., qG = 0.;\n';
  function paint(m, u) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec4 _part; varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = vec2(floor(_part.x * 5. + .5), _part.y);');
      s.fragmentShader = HEAD + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        qI = clamp((diffuseColor.a - .56) / .44, 0., 1.); int qi = int(vQ.x + .5); if (qi == 5 && uQ[5] < vQ.y) discard;
        float qK = qi == 5 ? 1. : uQ[qi]; qR = smoothstep(0., .10, qK * 1.32 - vQ.y * .72 - qI * .48); vec3 qC = diffuseColor.rgb; float qL = dot(qC, vec3(.3, .55, .15)), qB = smoothstep(.40, .62, qI);
        vec3 qS = mix(vec3(qL) * vec3(.62, .64, .70) + qC * .15, uInk + qL * .10, qB * .92); diffuseColor.rgb = mix(qS, qC, qR); diffuseColor.a = 1.;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n qG = texelRoughness.b; roughnessFactor = mix(mix(roughnessFactor, .22, qB * .85), roughnessFactor, qR);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += qC * qC * (qG * uGlow * qR * 1.6) + qC * qR * (1. - qR) * 3.2;')
        .replace('#include <output_fragment>', 'if (uBlight > 0.) { float l = abs(fract(qI * 2.3 + vQ.y * 5.) - .5), w = fwidth(qI * 2.3 + vQ.y * 5.); float sc = (1. - smoothstep(.0, .9 * w + .003, l)) * step(w, .34) * smoothstep(.55, .75, fract(vQ.y * 11. + qI * 3.)); outgoingLight = mix(outgoingLight, mix(vec3(.004, .004, .006), vec3(.80, .82, .86), sc * .85), uBlight); }\n#include <output_fragment>');
    }; m.customProgramCacheKey = () => 'queen1'; m.needsUpdate = true;
  }
  class QueenBody {
    constructor(gltf, own) {
      const r = this.root = own || gltf.scene; this.bones = {}; this.now = ''; this.mixer = new THREE.AnimationMixer(r); this.clips = {}; this.lk = this.yaw = this.nod = 0; this.lookAt = null; this.glow = 0.55; this.u = { uQ: { value: [0, 0, 0, 0, 0, 0] }, uInk: { value: new THREE.Color('#050507') }, uGlow: { value: 0.55 }, uBlight: { value: 0 }, uTime: { value: 0 } };
      r.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { this[/low/.test(o.name) ? 'low' : 'high'] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.low.visible = false;
      const m = this.material = this.high.material.clone(); this.high.material = this.low.material = m; paint(m, this.u);
      for (const k of gltf.animations) { const x = this.clips[k.name] = this.mixer.clipAction(k); if (ONCE[k.name]) { x.setLoop(THREE.LoopOnce); x.clampWhenFinished = true; } }
      this.mixer.addEventListener('finished', () => { if (this.next) { const n = this.next; this.next = null; this.play(n, { fade: 0.6 }); } });
    }
    play(name, o = {}) { const x = this.clips[name]; if (!x) return; if (this.now === name && !o.again) return x; const f = o.fade ?? 0.6; for (const k in this.clips) if (k !== name && (this.clips[k].isRunning() || k === this.now)) this.clips[k].fadeOut(f); x.reset().setEffectiveWeight(1).fadeIn(f).play(); x.timeScale = o.speed || 1; this.now = name; this.next = o.then || null; return x; }
    colour(i, k) { this.u.uQ.value[i] = k; }
    bloom(k) { this.u.uQ.value[5] = k; }
    heal(k) { for (let i = 0; i < 5; i++) this.u.uQ.value[i] = k; this.bloom(Math.max(0, (k - 0.8) / 0.2)); }
    sick(c) { this.u.uInk.value.set(c); }
    blight(k) { this.u.uBlight.value = k; }
    look(p) { this.lookAt = p; }
    point(n, out) { return this.bones[n].getWorldPosition(out || V()); }
    update(dt, far) {
      if (far !== undefined) { const s = this.root.scale.x * (this.reach || 1), f = this.low.visible ? far > FAR * s : far > NEAR * s; this.low.visible = f; this.high.visible = !f; }
      this.u.uGlow.value = this.glow; this.u.uTime.value += dt; this.mixer.update(dt); const B = this.bones, k = 1 - Math.exp(-dt * 1.6); let y = 0, x = 0, on = 0;
      if (this.lookAt && this.now !== 'torn') { this.root.updateWorldMatrix(true, true); B.neck.worldToLocal(a.copy(this.lookAt)).sub(B.head.position); y = Math.max(-0.8, Math.min(0.8, Math.atan2(a.x, a.z))); x = Math.max(-0.5, Math.min(0.7, -Math.atan2(a.y, Math.hypot(a.x, a.z)))); on = 1; }
      this.lk += (on - this.lk) * k; this.yaw += (y - this.yaw) * k; this.nod += (x - this.nod) * k;       // she is heavy: the head follows slowly
      if (this.lk > 0.01) { q.setFromEuler(e.set(this.nod, this.yaw, 0, 'YXZ')); B.head.quaternion.slerp(q, this.lk * 0.6); }
    }
  }
  window.QueenBody = QueenBody;
})();
