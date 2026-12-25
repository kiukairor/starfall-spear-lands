// Dracofour's body: fires, light through the wings, age, gaze. Replaces KilnFire (same calls: play, update, age, set, bones, material, u, stone).
//   const body = new DracoBody(gltf.scene);     or a SkeletonUtils clone of it
//   body.play('act');                            when a clip starts: the oven follows the breath, the stone catches after the flame
//   body.age(0 .. 2);                            ANY number, may change every frame: 0 hatchling, 1 half grown, 2 grown. Proportions only, size is root.scale
//   mixer.update(dt); body.update(dt);           once per frame, in this order (update adds the gaze on top of the clip)
//   body.look(point, 0..1);                      a THREE.Vector3 in the world the eyes and the head turn to; look(null) lets go
//   body.saddle(on);                             shows or hides the harness (high mesh only)
(function () {
  const CURVES = {   // [seconds, oven]; 'stone': the moment the stone catches; hold: steady oven
    act: { oven: [[0, .5], [.15, .5], [.7, 2.0], [.85, 2.4], [1.7, 2.0], [2.4, .8]], stone: 1.0, len: 2.4 }, happy: { oven: [[0, .5], [.4, 1.0], [1.3, 1.5], [1.6, .9], [2.6, .6]], len: 2.6 }, sneeze: { oven: [[0, .5], [.6, 1.8], [.8, 2.2], [1.0, .5], [1.6, .5]], len: 1.6 }, takeoff: { oven: [[0, .5], [.45, 1.4], [1.6, .8]], len: 1.6 },
    roar: { oven: [[0, .5], [.5, 1.6], [.8, 2.1], [1.7, 1.7], [2.4, .8]], len: 2.4 }, eat: { oven: [[0, .4], [1.35, .4], [1.6, 1.9], [2.0, .9]], len: 2.0 }, bite: { hold: 1.1 }, claw: { hold: .9 }, tail_sweep: { hold: .9, stone: 0 }, hurt: { hold: .25 }, scared: { hold: .22, cracks: .5 }, curious: { hold: .6 }, mount: { hold: .7 }, leap: { hold: .9 },
    flyact: { hold: 2.2, stone: .2 }, fire: { hold: 2.2, stone: .4 }, fly: { hold: .75 }, fly_fast: { hold: 1.15 }, dive: { hold: 1.2 }, bank_L: { hold: .8 }, bank_R: { hold: .8 }, hover: { hold: .9 }, sleep: { hold: .28, cracks: .55, sway: .10, T: 5.0 }, peek: { hold: .34, cracks: .55 }, sit: { hold: .7, sway: .15, T: 4 }, bow: { hold: .8 },
  };
  const at = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * u * u * (3 - 2 * u); } return K[K.length - 1][1]; };
  // proportions at the ages 0, 1, 2; the legs get shorter exactly as much as the paws get higher, so he stays on the ground
  const AGE = { young: [1, .48, 0], head: [1.46, 1.16, 1], neck1: [.90, .96, 1], neckLen: [.66, .86, 1], tailLen: [.80, .92, 1], limb: [.85, .93, 1], paw: [1.55, 1.26, 1], wing: [.46, .74, 1], tail1: [.90, .96, 1], tail4: [.90, .96, 1], tail5: [.80, .91, 1] };
  const EYE_AT = [0.0334, -0.0373, -0.0281];   // where the young eye lies, measured from the grown one's (space of the bone 'head')
  const [v1, v2, v3, v4] = [0, 0, 0, 0].map(() => new THREE.Vector3()), [q1, q2, q3] = [0, 0, 0].map(() => new THREE.Quaternion());
  class DracoBody {
    constructor(root) {
      this.root = root; this.t = 0; this.clip = 'idle'; this.stone = 0; this.clock = 0; this.cool = 14; this.u = { value: new THREE.Vector3(1, .5, 0) }; this.young = { value: 0 }; this.eye = { value: new THREE.Vector4(-9, -9, 0, 0) }; this.glass = { value: new THREE.Vector2(.55, .22) }; this.rim = { value: new THREE.Vector2(0, 0) }; this.lid = { value: new THREE.Vector4(-1, -1, -1, -1) }; this.nap = { value: 0 }; /* which bones are his eyelids, and how much one should see that they are shut (js/fifth.js) */ this.bones = {}; this.meshes = []; this.rest = {}; this.gaze = { p: new THREE.Vector3(), at: new THREE.Vector3(), k: 0, want: 0 }; const mats = new Map();
      root.traverse(o => {
        if (o.isBone) this.bones[o.name] = o; if (!o.isMesh) return; if (!this.lidRest && o.skeleton) { this.lidRest = {}; this.lid.value.fromArray(['lidDL', 'lidDR', 'lidUL', 'lidUR'].map(n => o.skeleton.bones.findIndex(b => b.name === n))); o.skeleton.bones.forEach((b, i, all) => { if (/^lid|^eye/.test(b.name)) { const p = all.indexOf(b.parent), m = new THREE.Matrix4().copy(o.skeleton.boneInverses[p]).multiply(new THREE.Matrix4().copy(o.skeleton.boneInverses[i]).invert()); this.lidRest[b.name] = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m)); } }); } this.meshes.push(o); if (/harness/.test(o.name)) this.harness = o; let m = mats.get(o.material);
        if (!m) { m = o.material.clone(); mats.set(o.material, m); this.material = m; const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (before) before(s, r); s.uniforms.uFire = this.u; s.uniforms.uGlass = this.glass; s.uniforms.uRim = this.rim; s.uniforms.uYoung = this.young; s.uniforms.uEye = this.eye; s.uniforms.uLid = this.lid; s.uniforms.uNap = this.nap; if (m.userData.eye) this.eye.value.fromArray(m.userData.eye);
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _oven; attribute float _stone; attribute float _thin; varying vec4 vFire; varying float vLid; uniform vec4 uLid;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFire = vec4(max(0.0, 1.0 - _oven - _stone), _oven, _stone, _thin); vLid = 0.0;\n#ifdef USE_SKINNING\n for (int i = 0; i < 4; i++) vLid += dot(step(abs(skinIndex - vec4(uLid[i])), vec4(0.5)), skinWeight);\n#endif');
          const own = (k, f) => { let c = THREE.ShaderChunk[k].replace(/texture2D\( (\w+), vUv \)/g, 'texture2D( $1, fUv, fSoft )'); return f ? f(c) : c; };
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFire; varying float vLid; uniform float uNap; uniform vec3 uFire; uniform vec2 uGlass, uRim; uniform float uYoung; uniform vec4 uEye;')
            // a young animal: softer hide (the small scales blur away), the slit of the pupil a little wider: the picture of the eye is stretched around its middle
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
              vec2 fUv = vUv; float isEye = step(0.3, vFire.w) * step(vFire.w, 0.7), fSoft = 1.5 * uYoung * (1.0 - isEye);
              if (isEye > 0.5 && uYoung > 0.001) { vec2 d = vUv - uEye.xy, p = 88.0 * vec2(dot(d, uEye.zw), dot(d, vec2(-uEye.w, uEye.z))) / dot(uEye.zw, uEye.zw); float r = length(p) + 1e-4; vec2 n = p / r; float a0 = 1.0 / length(n / vec2(9.8, 25.0)), a1 = 1.0 / length(n / mix(vec2(9.8, 25.0), vec2(12.5, 24.0), uYoung)), R = mix(35.0, 37.0, uYoung);
                float q = r < a1 ? r * a0 / a1 : r < R ? mix(a0, 35.0, (r - a1) / (R - a1)) : 35.0 + (r - R) * 53.0 / (88.0 - R); vec2 t = n * q / 88.0; fUv = uEye.xy + t.x * uEye.zw + t.y * vec2(-uEye.w, uEye.z); }`)
            .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = gl_FrontFacing || vFire.w < 0.75 ? 1.0 : - 1.0;'))   // only the wings have two sides
            .replace('#include <map_fragment>', own('map_fragment') + '\ndiffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(0.86)) * vec3(1.16, 1.10, 1.06), uYoung * (1.0 - isEye)); diffuseColor.rgb *= 1.0 + min(0.0, uRim.y) * (1.0 - isEye); if (uNap > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 2.4 + vec3(0.075, 0.060, 0.050), uNap * smoothstep(0.35, 0.8, vLid) * (1.0 - isEye));\n#ifdef USE_FOG\n if (uFigEdge.w > 0.0) { float fv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb *= mix(1.0, 0.27, fv * (1.0 - isEye)); }\n#endif')
            .replace('#include <roughnessmap_fragment>', own('roughnessmap_fragment')).replace('#include <metalnessmap_fragment>', own('metalnessmap_fragment')).replace('#include <normal_fragment_maps>', own('normal_fragment_maps', c => c.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - 0.32 * uYoung * (1.0 - isEye));')))
            // embers: dark red when weak, orange, then yellow when the oven roars
            .replace('#include <emissivemap_fragment>', own('emissivemap_fragment') + '\nfloat eyeK = isEye, fireK = dot(vFire.xyz, uFire), fireE = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)) * fireK; totalEmissiveRadiance = mix(totalEmissiveRadiance * fireK, fireE * mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.52, 0.12), smoothstep(0.3, 2.6, fireE)), 0.75 * (1.0 - eyeK));\n              if (eyeK > 0.5) { vec3 eV = normalize(vViewPosition), eN = normalize(vNormal), eL = normalize(eV + vec3(-0.55, 0.85, 0.0)), eM = normalize(eV + vec3(1.1, -1.0, 0.0)); totalEmissiveRadiance += vec3(1.0, 0.97, 0.92) * (1.1 * smoothstep(0.984, 0.993, dot(eN, normalize(eL + eV))) + 0.05 * smoothstep(0.985, 0.996, dot(eN, normalize(eM + eV)))); }\n              if (uRim.x > 0.0) { float rN = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(1.0, 0.36, 0.08) * uRim.x * rN * rN * rN * rN + diffuseColor.rgb * vec3(1.0, 0.8, 0.66) * max(0.0, uRim.y); } // in the dark: a warm edge, and a little light of his own\n#ifdef USE_FOG\n if (uFigEdge.w > 0.0 && uBars.z <= 0.0 && uBars.w > 0.0) { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float un = max(0.0, 0.25 - wn.y), bk = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += (diffuseColor.rgb + 0.02) * vec3(1.0, 0.30, 0.07) * (1.1 * un * un + 1.3 * bk * bk * bk) * (1.0 - isEye); }\n#endif')
            // the wings are thin: light that falls on the far side shines through, the skin between the fingers warm, the veins dark
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
              if (vFire.w > 0.75) { vec3 skin = pow(diffuseColor.rgb, vec3(0.8)) * vec3(1.9, 0.95, 0.62) * vFire.w;
              #if NUM_DIR_LIGHTS > 0
                for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float back = max(0.0, dot(-geometry.normal, directionalLights[i].direction)); reflectedLight.directDiffuse += skin * directionalLights[i].color * uGlass.x * (0.35 * back + 0.65 * back * pow(max(0.0, dot(-geometry.viewDir, directionalLights[i].direction)), 3.0) * 1.6); }
              #endif
              #if NUM_HEMI_LIGHTS > 0
                reflectedLight.indirectDiffuse += skin * getHemisphereLightIrradiance(hemisphereLights[0], -geometry.normal) * uGlass.y;
              #endif
              }`); }; m.customProgramCacheKey = () => 'dracobody'; }
        o.material = m;
      });
      for (const k of ['neck2', 'neck3', 'head', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6']) if (this.bones[k]) this.rest[k] = this.bones[k].position.clone();
    }
    play(clip) { this.clip = clip; this.t = 0; return this; }
    set(cracks, oven, stone) { this.u.value.set(cracks, oven, stone); }
    saddle(on) { if (this.harness) this.harness.userData.on = on; return this; }
    look(p, k = 1) { this.gaze.want = p ? k : 0; if (p) this.gaze.p.copy(p); return this; }
    update(dt) {
      const c = CURVES[this.clip] || {}; this.t += dt; this.clock += dt; const sway = Math.sin(this.clock * 2 * Math.PI / (c.T || 4)), oven = c.oven ? at(c.oven, this.t) : (c.hold || .5) + (c.sway || .12) * sway;
      if (c.stone !== undefined && this.t > c.stone && (!c.len || this.t < c.len)) this.stone = Math.min(1.7, this.stone + dt * 1.8); else this.stone = Math.max(0, this.stone - dt * 1.7 / this.cool);
      const u = this.u.value, k = Math.min(1, dt * 10); u.x += ((c.cracks || .9) + .22 * Math.max(0, oven - .6) + .08 * sway - u.x) * k; u.y += (oven * (1 + (this.warm || 0)) - u.y) * k; u.z = Math.max(.10, this.stone * (.93 + .07 * Math.sin(this.clock * 9)));
      if (this.harness) { const hi = this.meshes.find(m => /high/.test(m.name)); this.harness.visible = this.harness.userData.on !== false && (!hi || hi.visible); }
      this.lids(); this.turn(dt); this.seat(); return u;
    }
    // Turn a bone (its +Y looks along) towards a point: at most max radians, k of the way. What the clip gave is kept as the start of every frame.
    aim(b, p, max, k) {
      const d = b.userData; if (d.out && b.quaternion.equals(d.out)) b.quaternion.copy(d.in); d.in = (d.in || new THREE.Quaternion()).copy(b.quaternion); b.updateWorldMatrix(true, false);
      const at = v1.setFromMatrixPosition(b.matrixWorld), f = v2.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(q1)), w = v3.copy(p).sub(at).normalize(), ang = f.angleTo(w), turn = Math.min(ang, max) * k * (ang > 2.2 ? Math.max(0, 1 - (ang - 2.2) * 2) : 1);
      if (turn > 1e-4) { w.crossVectors(f, w).normalize(); q2.setFromAxisAngle(w, turn).multiply(q1); b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(q2)); b.updateMatrixWorld(true); } d.out = (d.out || new THREE.Quaternion()).copy(b.quaternion);
    }
    lids() {        // a young eye is a little wider open: its lids start further back, so every blink of the clips has a longer way to go
      const y = this.young.value; if (!this.lidRest) return; for (const k in this.lidRest) if (k[0] === 'l') { const b = this.bones[k], d = b.userData, r = this.lidRest[k]; if (d.out && b.quaternion.equals(d.out)) b.quaternion.copy(d.in); d.in = (d.in || new THREE.Quaternion()).copy(b.quaternion); if (y < .01) { d.out = null; continue; }
        q1.copy(r).invert().multiply(b.quaternion); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); const a = 2 * Math.acos(Math.min(1, q1.w)); if (a > .003) { v1.set(q1.x, q1.y, q1.z).normalize(); q2.setFromAxisAngle(v1, a * (1 + y * (k[3] === 'U' ? .12 : .25))); b.quaternion.copy(r).multiply(q2); } d.out = (d.out || new THREE.Quaternion()).copy(b.quaternion); }
    }
    seat() {        // the young one's eyes sit a little further back and lower than the bones they hang on: eyeballs and lids still turn about their own middle
      const y = this.young.value; if (!this.lidRest || y < .001 && !this.seated) return; this.seated = y >= .001;
      for (const k in this.lidRest) { const b = this.bones[k]; if (!b) continue; const p = b.userData.seat = b.userData.seat || b.position.clone(), d = v1.set(EYE_AT[0] * (/L$/.test(k) ? 1 : -1), EYE_AT[1], EYE_AT[2]); q1.copy(this.lidRest[k]).invert().premultiply(b.quaternion); v2.copy(d).applyQuaternion(q1); b.position.copy(p).addScaledVector(d.sub(v2), y); }
    }
    turn(dt) {      // the head and the eyes follow a point on top of the clip; without one a young animal still looks straight ahead with both eyes
      const g = this.gaze, b = this.bones, y = this.young.value; g.k += (g.want - g.k) * Math.min(1, dt * 5); if (!b.head || !b.eyeL) return; if (g.k < .02) g.at.copy(g.p); else g.at.lerp(g.p, Math.min(1, dt * 7));
      const awake = /sleep|peek|hurt/.test(this.clip) ? 0 : 1; if (g.k > .01 || b.head.userData.out) { this.aim(b.neck3, g.at, .35, .5 * g.k * awake); this.aim(b.head, g.at, .55, .75 * g.k * awake); }
      if (y > .01 || g.k > .01 || b.eyeL.userData.out) { b.head.updateWorldMatrix(true, true); v4.set(0, 6, 0).applyMatrix4(b.head.matrixWorld); v4.lerp(g.at, g.k); for (const s of 'LR') this.aim(b['eye' + s], v4, .28 + .25 * y, Math.max(g.k, .8 * y) * awake); }
    }
    age(a) {
      a = Math.max(0, Math.min(2, +a || 0)); if (a === this._a) return this; this._a = a; const i = Math.min(1, Math.floor(a)), f = a - i, s = {}; for (const k in AGE) s[k] = AGE[k][i] + (AGE[k][i + 1] - AGE[k][i]) * f; const b = this.bones, put = (k, x) => { if (b[k]) b[k].scale.setScalar(x); };
      for (const k in this.rest) b[k].position.copy(this.rest[k]).multiplyScalar(k[0] === 't' ? s.tailLen : s.neckLen); put('head', s.head); put('neck1', s.neck1); put('tail1', s.tail1); put('tail4', s.tail4); put('tail5', s.tail5); for (const q of 'LR') { put('armU' + q, s.limb); put('legU' + q, s.limb); put('hand' + q, s.paw / s.limb); put('foot' + q, s.paw / s.limb); put('wA_w1' + q, s.wing); put('wB_w1' + q, s.wing); }
      for (const m of this.meshes) if (m.morphTargetInfluences) m.morphTargetInfluences[0] = s.young; this.young.value = s.young; return this;
    }
  }
  window.DracoBody = DracoBody;
})();
