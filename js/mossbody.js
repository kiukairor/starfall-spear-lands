// The old moss-back of Verdant ("the Old Hill"), a small helper for Three.js r149 (plain script, optional: the GLB also works alone).
//   const M = new OldMoss(gltf);  scene.add(M.root);  M.root.scale.setScalar(2)      size 1 = 5 m long, 3.1 m at the back; 2 = the hill of 10 m
//   M.play('stand');  M.play('lower', { then: 'low' });  M.play('pulled', { then: 'low' });  M.play('kneel', { then: 'breath' })
//   each frame: M.update(dt, metresToCamera)
//   M.reach = 0.45                 where the light version takes over (1 = 24 m times its scale); on a weak level use gfxLevel().near
//   M.look(vec3 | null)            the head follows a place in the world (slowly, it is heavy)
//   M.point(vec3 | null)           the nearer ear points at a place in the world
//   M.thorn(i, object | null)      puts a thorn (thorn.glb, 1.8 m) into place i (0..2) on the moving back, or takes it out again
//   M.wound(i, k)                  0..1: ink that spreads through moss and hide around place i; let it run back to 0 when the thorn is out
//   M.place(i, out)                place i in the world
//   M.ground(x, z)                 height of moss, back or tail under a place in the world, or null beside it; follows every pose
(() => {
  const ONCE = { lower: 1, raise: 1, sigh: 1, pulled: 1, kneel: 1, breath: 1, getup: 1, liedown: 1, lookback: 1, give: 1, bump: 1 }, V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const BACK = [[1.0, 3.39], [0.75, 3.24], [0.5, 3.12], [0, 3.09], [-0.5, 3.10], [-1.0, 3.10], [-1.5, 3.04], [-1.8, 3.06]], NEAR = 24, FAR = 21;
  const THORN = [[0.05, 3.09, -0.30], [0.35, 3.04, -1.35], [-0.45, 3.07, 0.50]], LEAN = [[-0.10, -0.22], [0.16, 0.20], [-0.20, -0.12]];
  function ink(m, u) {         // black veins that run out from each place, in the space of the resting body
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = 'uniform mat4 uRest; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = (uRest * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'uniform vec4 uWound[3]; varying vec3 vRest; float wI = 0., wD = 0.;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        for (int i = 0; i < 3; i++) { if (uWound[i].w < .004) continue; vec3 d = vRest - uWound[i].xyz; float l = length(d * vec3(1., .8, 1.)), a = atan(d.z, d.x), g = dot(diffuseColor.rgb, vec3(1.6)); wD = max(wD, smoothstep(uWound[i].w * 1.45, uWound[i].w * .75, l + g * .35)); // Verdant: round the thorn the moss is dead
          #ifdef LITE
          wI = max(wI, smoothstep(uWound[i].w * .62, uWound[i].w * .30, l + abs(sin(a * 3.5 + float(i))) * .2 + g * .16));
          #else
          float v = abs(sin(a * 3.5 + sin(l * 9. + a) * .7 + float(i))), w = abs(sin(a * 8. + 5. * sin(l * 6.) + 2.));
          float R = uWound[i].w * .95; wI = max(wI, max(smoothstep(R * .40, R * .24, l + g * .16), max(smoothstep(.30, .12, v + l / R * .22), smoothstep(.20, .06, w + l / R * .16) * .85) * smoothstep(R, R * .55, l + g * .12)));
          #endif
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .59, .11)) * vec3(1.15, 1.17, 1.20) + vec3(.060, .063, .066), wD * .95); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0035, .0035, .005), wI * .96);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .12, wI);');
    }; m.customProgramCacheKey = () => 'oldmoss2'; m.needsUpdate = true;
  }
  class OldMoss {
    constructor(gltf, own) {
      const r = this.root = own || gltf.scene; this.bones = {}; this.now = ''; this.mixer = new THREE.AnimationMixer(r); this.clips = {}; this.lk = 0; this.pt = [0, 0]; this.lookAt = this.pointAt = null; this.yaw = this.nod = 0; this.ear = [[0, 0], [0, 0]]; this.u = { uRest: { value: new THREE.Matrix4() }, uWound: { value: THORN.map(p => new THREE.Vector4(p[0], p[1], p[2], 0)) } }; this.held = []; this.reach = 1;
      r.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) { this[/low/.test(o.name) ? 'low' : 'high'] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); this.low.visible = false; const m = this.material = this.high.material.clone(); this.high.material = this.low.material = m; ink(m, this.u);
      for (const k of gltf.animations) { const x = this.clips[k.name] = this.mixer.clipAction(k); if (ONCE[k.name]) { x.setLoop(THREE.LoopOnce); x.clampWhenFinished = true; } }
      this.mixer.addEventListener('finished', () => { if (this.next) { const n = this.next; this.next = null; this.play(n, { fade: 0.5 }); } });
      // points of the ground in the space of the bones that carry them
      const sk = this.high.skeleton, ri = sk.bones.findIndex(b => b.name === 'root'), rest = n => new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.findIndex(b => b.name === n)].clone().invert().premultiply(sk.boneInverses[ri])), mix = (z, l, h) => Math.min(Math.max((z - l) / (h - l), 0), 1);
      const on = (x, y, z) => { const w = [['chest', mix(z, -0.26, 0.46)], ['hips', 1 - mix(z, -1.16, -0.44)]]; w.push(['body', 1 - w[0][1] - w[1][1]]); return w.filter(k => k[1] > 0.01).map(k => [k[0], k[1], new THREE.Vector3(x, y, z).sub(rest(k[0]))]); };
      this.line = BACK.map(p => [on(0, p[1], p[0]), 1.02]); this.u.uRest.value.copy(sk.boneInverses[ri]); const n = 9, half = [0.62, 0.54, 0.50, 0.47, 0.45, 0.43, 0.41, 0.34, 0.18];
      for (let i = 0; i < n; i++) { const t = rest('tail' + (i + 1)), u = i < n - 1 ? rest('tail' + (i + 2)) : t.clone().add(t.clone().sub(rest('tail' + i))), d = u.clone().sub(t), up = new THREE.Vector3(0, -d.z, d.y).normalize(); if (up.y < 0) up.negate(); const thick = [0.43, 0.34, 0.34, 0.315, 0.29, 0.275, 0.255, 0.21, 0.155][i]; for (const f of i ? (i === n - 1 ? [0.45, 0.98] : [0.45]) : [0.75]) this.line.push([[['tail' + (i + 1), 1, d.clone().multiplyScalar(f).addScaledVector(up, thick)]], half[i]]); }
      this.pts = this.line.map(() => V());
    }
    world(list, out) { out.set(0, 0, 0); for (const [n, w, p] of list) out.addScaledVector(a.copy(p).applyMatrix4(this.bones[n].matrixWorld), w); return out; }
    place(i, out) { return this.bones['thorn' + (i + 1)].getWorldPosition(out || V()); }
    thorn(i, o) { const B = this.bones['thorn' + (i + 1)]; if (this.held[i]) { this.held[i].removeFromParent(); this.held[i] = null; } if (o) { o.position.set(0, 0, 0); o.rotation.set(LEAN[i][0], i * 2.1, LEAN[i][1]); o.scale.setScalar(1 / this.root.scale.x); B.add(o); this.held[i] = o; this.wound(i, 1); } return o; }
    wound(i, k) { this.u.uWound.value[i].w = k; }
    play(name, o = {}) { const x = this.clips[name]; if (!x) return; if (this.now === name && !o.again) return x; const f = o.fade ?? 0.5; for (const k in this.clips) if (k !== name && (this.clips[k].isRunning() || k === this.now)) this.clips[k].fadeOut(f); x.reset().setEffectiveWeight(1).fadeIn(f).play(); if (o.speed) x.timeScale = o.speed; this.now = name; this.next = o.then || null; return x; }
    speed(name, s) { this.clips[name].timeScale = s; }
    look(p) { this.lookAt = p; }
    point(p) { this.pointAt = p; }
    update(dt, far) {
      if (far !== undefined) { const s = this.root.scale.x * this.reach, f = far > (this.low.visible ? FAR : NEAR) * s; this.low.visible = f; this.high.visible = !f; }
      this.mixer.update(dt); const B = this.bones, k = 1 - Math.exp(-dt * 1.8); this.root.updateWorldMatrix(true, true);
      let y = 0, x = 0, on = 0; if (this.lookAt) { B.neck.worldToLocal(a.copy(this.lookAt)).sub(B.head.position); y = Math.max(-0.9, Math.min(0.9, Math.atan2(a.x, a.z))); x = Math.max(-0.5, Math.min(0.6, -Math.atan2(a.y - 0.1, Math.hypot(a.x, a.z)))); on = a.z > -0.6 || Math.abs(y) < 0.89 ? 1 : 0; }
      this.lk += (on - this.lk) * k; this.yaw += (y - this.yaw) * k; this.nod += (x - this.nod) * k; if (this.lk > 0.01) { q.setFromEuler(e.set(this.nod, this.yaw, 0, 'YXZ')); B.head.quaternion.slerp(q, this.lk * 0.7); }
      const side = this.pointAt ? (this.root.worldToLocal(b.copy(this.pointAt)).x >= 0 ? 0 : 1) : -1;
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, E = B[i ? 'ear_r' : 'ear_l'], g = side === i ? 1 : 0; this.pt[i] += (g - this.pt[i]) * k; if (g) { B.head.updateWorldMatrix(true, false); B.head.worldToLocal(c.copy(this.pointAt)).sub(E.position); this.ear[i][0] = Math.atan2(-c.z, c.x * s); this.ear[i][1] = Math.atan2(c.y, Math.hypot(c.x, c.z)); }
        if (this.pt[i] > 0.01) { q.setFromEuler(e.set(0, this.ear[i][0] * s, (this.ear[i][1] + 0.25) * s, 'YZX')); E.quaternion.slerp(q, this.pt[i]); q.identity(); for (const n of ['2', '3']) B[(i ? 'ear_r' : 'ear_l') + n].quaternion.slerp(q, this.pt[i]); } }
      this.root.updateWorldMatrix(true, true); for (let i = 0; i < this.pts.length; i++) this.world(this.line[i][0], this.pts[i]);
    }
    ground(x, z) {
      let best = null, near = 1; const P = this.pts, up = this.bones.body.matrixWorld.elements; if (up[5] / Math.hypot(up[4], up[5], up[6]) < 0.7) return null;
      for (let i = 0; i < P.length - 1; i++) { const p = P[i], r = P[i + 1], dx = r.x - p.x, dz = r.z - p.z, l = dx * dx + dz * dz; if (l < 1e-6) continue; const t = Math.max(i ? 0 : -0.3, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / l)), d = Math.hypot(x - p.x - dx * t, z - p.z - dz * t), w = (this.line[i][1] + (this.line[i + 1][1] - this.line[i][1]) * t) * this.root.scale.x; if (d / w < near - 1e-3) { near = d / w; best = p.y + (r.y - p.y) * t - 0.07 * near * near; } }
      return best;
    }
  }
  window.OldMoss = OldMoss;
})();
