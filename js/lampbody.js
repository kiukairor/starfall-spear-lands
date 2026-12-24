// The lamplighter, 3 m: a lantern for a head, a coat of waxed canvas, brass hands, iron legs. Needs only THREE (r149).
//   lamp.glb: meshes Lamp_body_high, Lamp_body_low, Lamp_broom_high (hidden until you want it); one material. Origin on the ground, looks along +z, its left is +x.
//   Draw calls: body 1, glass and flame 1. No real light is made: the lamp shines on its own coat and hands inside the material, everything else is yours.
//
//   const a = new LamplighterActor(gltf, { clone: THREE.SkeletonUtils.clone });  scene.add(a.root);       // clone: needed for the second and third figure
//   a.root.position.set(x, y, z);  a.root.rotation.y = Math.PI / 2 - L.body;                               // L: a lamplighter of js/lamplighters.js, angles atan2(z, x)
//   a.head(L.body - L.a);          the lamp alone, about the ring in the neck; any angle; + = to its left, as rotation.y
//   a.tilt(L.tilt);                the lamp to one side, radians        a.nod(k)   the lamp looks down, radians (the hen: about 0.35)
//   a.arm(L.arm);                  0..1, the right hand held out, over any clip (listen and feel have it already)
//   a.lamp(L.on, L.white, red);    on 0..1: flame, glass, glow on the coat, halo (the flame gets smaller too); white 0..1 gold to white; red 0..1 gold to ember. Below 0.3 it reddens a little by itself.
//                                  0 = out: dark glass, the wick glows on for two seconds, you see the burner
//   a.halo = 1;                    0..2, the soft light in the dust round the lamp (3 m wide, in the same draw call as the glass); 0 on weak computers
//   a.play('walk');                second key: { then, fade, speed, again }
//   a.update(dt, metres, tick);    once per picture. metres = how far it really went; tick = the great clock in seconds (LW.t), if you want every foot on its tick: see below
//   a.broom(true);  a.far = true;  a.at('hand_r', out);
//
// Feet. walk and stride are one round of two steps in 2 ticks. With metres given, play('walk') alone does for every speed: up to 1.3 m a tick the steps get shorter, from there to 1.9 longer (walk is mixed with stride),
//   and one foot meets the floor on every tick. Above 1.9 m a second (late, seen) it steps faster than the clock, without sliding. With tick given, the feet also keep the beat of the clock itself, and so do stand and wind.
// Clips (seconds = ticks): walk 2, stride 2 (loops), stand 8, turn 1 (loop, small steps on the spot), wind 4 (loop: both hands on a key 1.5 m above the floor, 0.62 m in front), bow 1.6 (deepest at 0.7; ends with the left arm offered, stays),
//   offer 6 (loop, the same arm), walk_arm 2 (loop), dark 1.2 (the current goes; stays), wake 1.2, listen 6 (loop, head to one side, right hand feels the air), feel 2 (loop, blind steps, 1.8 m a round), window 10 (loop, hands behind its back), sweep 3 (loop, needs broom(true)).
(function () {
  const LOOP = { walk: 1, stride: 1, stand: 1, turn: 1, wind: 1, offer: 1, walk_arm: 1, listen: 1, feel: 1, window: 1, sweep: 1 }, STEP = { walk: 2.6, stride: 3.8, walk_arm: 1.8, feel: 1.8 }, V = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const GOLD = new THREE.Color(1.0, 0.50, 0.155), EMBER = new THREE.Color('#ff3c0e'), WHITE = new THREE.Color('#f4f7ff');
  let glassG = null; const HALO = 1.5;
  function glass() {        // glass, wick flame and its glow, one shape; how much each lights is in the vertex colour (r flame, g glass, b glow)
    if (glassG) return glassG; const P = [], C = [], I = [], U = []; const add = (g, c) => { const o = P.length / 3, p = g.attributes.position, i = g.index; for (let k = 0; k < p.count; k++) { P.push(p.getX(k), p.getY(k), p.getZ(k)); C.push(...c); U.push(0, 0); } for (let k = 0; k < i.count; k++) I.push(i.getX(k) + o); g.dispose(); };
    const L = (a, s) => new THREE.LatheGeometry(a.map(q => new THREE.Vector2(q[0], q[1])), s); add(L([[0.002, 0.140], [0.017, 0.152], [0.024, 0.172], [0.020, 0.200], [0.010, 0.232], [0.001, 0.262]], 12), [1, 0, 0]); add(L([[0.004, 0.120], [0.052, 0.140], [0.078, 0.190], [0.060, 0.260], [0.004, 0.310]], 14), [0, 0, 1]); add(L([[0.122, 0.058], [0.126, 0.130], [0.131, 0.250], [0.133, 0.350]], 24), [0, 1, 0]);
    { const o = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(0, 0.20, 0); C.push(0, 0, 0); U.push(x, y); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }      // the halo: a square that always faces the eye
    glassG = new THREE.BufferGeometry(); glassG.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); glassG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); glassG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); glassG.setIndex(I); glassG.computeVertexNormals(); return glassG;
  }
  const glassM = u => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexColors: true,
    vertexShader: 'varying vec3 vC, vN, vV; varying vec2 vU; varying float vF; uniform float lmT, lmOn; void main(){ vC = color; vU = uv; vF = -9.0; vec3 p = position; if (color.r + color.g + color.b < 0.01) { vec4 h = modelViewMatrix * vec4(p, 1.0); float fc = dot(normalize(normalMatrix * vec3(0.0, 0.0, 1.0)), normalize(-h.xyz)); vF = mix(0.30, 1.0, smoothstep(-0.4, 0.8, fc)); h.xy += uv * 1.5; h.xyz *= 1.0 - 0.60 * smoothstep(-0.25, 0.45, fc) / length(h.xyz); vN = vV = vec3(0.0); gl_Position = projectionMatrix * h; return; } p.y = mix(p.y, 0.145 + (p.y - 0.145) * sqrt(clamp(lmOn, 0.0, 1.0)), color.r); float h = clamp((p.y - 0.15) / 0.11, 0.0, 1.0) * color.r; p.x += 0.006 * h * sin(lmT * 9.0) + 0.004 * h * sin(lmT * 23.0); p.z += 0.005 * h * sin(lmT * 11.0 + 1.0); vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vC, vN, vV; varying vec2 vU; varying float vF; uniform vec3 lmCol; uniform float lmOn, lmT, lmHalo, lmWick; float hs(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float dust(vec2 q, float k){ vec2 i = floor(q), o = vec2(hs(i + k), hs(i + k + 7.1)) * 0.7 + 0.15; return step(0.62, hs(i + k + 3.3)) * smoothstep(0.075, 0.0, length(fract(q) - o)) * (0.5 + 0.5 * sin(lmT * 0.9 + 40.0 * hs(i + k + 1.7))); }
      void main(){ if (vF > -5.0) { float r = length(vU); if (r > 1.0) discard; float a = 1.0 - r, g = 0.085 * a * a * a + 0.10 * exp(-r * r * 26.0); g += (dust(vU * 9.0 + vec2(lmT * 0.10, -lmT * 0.16), 0.0) + 0.7 * dust(vU * 15.0 + vec2(-lmT * 0.12, -lmT * 0.10), 5.0)) * 0.16 * a * a; gl_FragColor = vec4(lmCol * lmOn * lmHalo * vF * g, 1.0); \n#include <tonemapping_fragment>\n#include <encodings_fragment>\n return; }
      float f = abs(dot(vN, vV)); vec3 c = lmCol * lmOn * (vC.r * (1.2 + 2.2 * f) + vC.b * 0.55 * f * f + vC.g * (0.10 + 0.10 * f)) + vC.r * lmOn * f * 0.9 * mix(vec3(1.0), lmCol, 0.5) + vC.r * lmWick * vec3(1.0, 0.16, 0.03) + vC.g * vec3(0.030, 0.034, 0.040) * pow(1.0 - f, 2.0); gl_FragColor = vec4(c, 1.0); \n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}` });
  function patch(m, u) {    // the lamp lights its own figure: falls off with the distance, shines only out of the open front of the hood (and inside it)
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = 'uniform vec3 lmPos, lmDir, lmCol; uniform float lmOn;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 c = (viewMatrix * vec4(lmPos, 1.0)).xyz + vViewPosition, dv = normalize((viewMatrix * vec4(lmDir, 0.0)).xyz); vec3 lm = diffuseColor.rgb * lmCol * lmOn;
        if (length(c) < 0.20) totalEmissiveRadiance += lm * max(dot(normal, normalize(c)), 0.0) * 1.1;      // the mirror behind the flame
        else { vec3 l = c + dv * 0.20; float d = length(l); l /= d; float up = max(0.0, 0.28 + 0.72 * dot(normal, l)), open = smoothstep(0.10, 0.62, dot(-l, dv)); totalEmissiveRadiance += lm * (open * up * min(1.7 / (0.06 + d * d), 9.0) + up * up * 0.55 / (0.05 + d * d)); } }`); };
    m.customProgramCacheKey = () => 'lamplighter'; return m;
  }
  class LamplighterActor {
    constructor(gltf, { clone = null } = {}) {
      this.root = clone ? clone(gltf.scene) : gltf.scene; this.bones = {}; this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (o.name.includes('broom')) this.broomMesh = o; else if (o.name.endsWith('_low')) this.low = o; else this.high = o; } });
      this.u = { lmPos: { value: new THREE.Vector3() }, lmDir: { value: new THREE.Vector3(0, 0, 1) }, lmCol: { value: GOLD.clone() }, lmOn: { value: 1 }, lmHalo: { value: 1 }, lmWick: { value: 0 }, lmT: { value: Math.random() * 50 } }; this.material = patch(this.high.material.clone(), this.u); for (const o of [this.high, this.low, this.broomMesh]) if (o) o.material = this.material;
      this.glass = new THREE.Mesh(glass(), glassM(this.u)); this.glass.renderOrder = 2; this.glass.castShadow = false; this.bones.head.add(this.glass); if (this.broomMesh) this.broomMesh.visible = false;
      this.mixer = new THREE.AnimationMixer(this.root); this.clips = {}; for (const c of gltf.animations) { const a = this.mixer.clipAction(c); if (!LOOP[c.name]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.clips[c.name] = a; }
      const g = gltf.animations.find(c => c.name === 'listen'); this.out = ['arm_r', 'fore_r', 'hand_r', 'fing_r', 'tip_r'].map(n => { const t = g && g.tracks.find(t => t.name === n + '.quaternion'); return t ? [this.bones[n], new THREE.Quaternion().fromArray(t.values), new THREE.Quaternion(), false] : null; }).filter(Boolean);
      this.own = ['neck', 'head'].map(n => [this.bones[n], new THREE.Quaternion(), false]); this.now = null; this.then = null; this._head = this._tilt = this._nod = this._arm = 0; this.mixK = 0; this.phase = 0; this.white = 0; this.far = false;
      this.mixer.addEventListener('finished', e => { if (this.clips[this.now] === e.action && this.then) { const n = this.then; this.then = null; this.play(n, { fade: .25 }); } });
    }
    get far() { return this._far; }
    set far(v) { this._far = v; if (this.low) this.low.visible = v; this.high.visible = !v; }
    broom(on) { if (this.broomMesh) this.broomMesh.visible = !!on; }
    head(yaw) { this._head = yaw; } tilt(k) { this._tilt = k; } nod(k) { this._nod = k; } arm(k) { this._arm = k; }
    lamp(on, white = 0, red = 0) { this.on = on; this.white = white; this.red = red; }
    get halo() { return this.u.lmHalo.value; } set halo(k) { this.u.lmHalo.value = k; }
    play(name, { then = null, fade = .3, speed = 1, again = false } = {}) {
      const a = this.clips[name]; if (!a) return 0; this.then = then; if (this.now === name && LOOP[name] && !again) return a.getClip().duration; const b = this.clips[this.now], w = this.clips.stride; a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (b && b !== a && fade > 0) a.crossFadeFrom(b, fade, false); else if (b && b !== a) b.stop();
      if (name === 'walk') { w.reset(); w.play(); w.setEffectiveWeight(0); this.mixK = 0; } else if (this.now === 'walk' && name !== 'stride') { w.stop(); a.stopFading(); this.clips.walk.stopFading(); a.setEffectiveWeight(1); if (fade > 0) { this.clips.walk.setEffectiveWeight(1); a.crossFadeFrom(this.clips.walk, fade, false); } } this.now = name; return a.getClip().duration / speed;
    }
    get time() { const a = this.clips[this.now]; return a ? a.time : 0; }
    at(bone, out = new THREE.Vector3()) { return this.bones[bone].getWorldPosition(out); }
    update(dt, metres, tick) {
      for (const o of this.own) if (o[2]) { o[0].quaternion.copy(o[1]); o[2] = false; } for (const o of this.out) if (o[3]) { o[0].quaternion.copy(o[2]); o[3] = false; }      // take back what was added: the mixer writes only what changes
      const n = this.now, a = this.clips[n];
      if (metres !== undefined && dt > 0 && STEP[n]) {
        const v = metres / dt; if (n === 'walk') { const k = Math.max(0, Math.min(1, (v - 1.3) / 0.6)); this.mixK += (k - this.mixK) * Math.min(1, dt * 5); const D = STEP.walk + (STEP.stride - STEP.walk) * this.mixK, s = this.clips.stride; a.setEffectiveWeight(1 - this.mixK); s.setEffectiveWeight(this.mixK); let r = 2 * v / D; if (tick !== undefined && r > .7 && r < 1.3) { let e = ((tick - a.time) % 2 + 3) % 2 - 1; if (Math.abs(e) > .5) e -= Math.sign(e); r += Math.max(-.25, Math.min(.25, e * 1.5)); } a.timeScale = s.timeScale = Math.min(3, r); s.time = a.time; }
        else a.timeScale = Math.min(3, v / (STEP[n] / a.getClip().duration));
      }
      if (tick !== undefined && (n === 'stand' || n === 'wind')) { const D = a.getClip().duration; a.time = (((tick - dt) % D) + D) % D; }
      this.mixer.update(dt);
      if (this._arm > .002) for (const o of this.out) { o[2].copy(o[0].quaternion); o[3] = true; o[0].quaternion.slerp(o[1], Math.min(1, this._arm)); }
      const [N, H] = this.own; N[1].copy(N[0].quaternion); H[1].copy(H[0].quaternion); N[2] = H[2] = true; H[0].quaternion.multiply(R.setFromAxisAngle(Y, this._head)); if (this._nod) H[0].quaternion.multiply(R.setFromAxisAngle(V.set(1, 0, 0), this._nod)); if (this._tilt) H[0].quaternion.multiply(R.setFromAxisAngle(V.set(0, 0, 1), this._tilt));
      const u = this.u; u.lmT.value += dt; const on = this.on === undefined ? 1 : this.on; u.lmOn.value = on * (1 + .05 * Math.sin(u.lmT.value * 13) + .04 * Math.sin(u.lmT.value * 7.3)); if (on > .05) u.lmWick.value = .9; else u.lmWick.value = Math.max(0, u.lmWick.value - dt * .45); u.lmCol.value.copy(GOLD).lerp(WHITE, this.white).lerp(EMBER, Math.min(1, Math.max(this.red || 0, .45 * (1 - Math.min(1, on / .3))))); this.root.updateMatrixWorld(true); H[0].getWorldQuaternion(Q); u.lmDir.value.set(0, 0, 1).applyQuaternion(Q); u.lmPos.value.set(0, .20, 0).applyMatrix4(H[0].matrixWorld);
    }
  }
  window.LamplighterActor = LamplighterActor;
})();
