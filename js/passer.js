// People of the rainy city. Four bodies (tall.glb, broad.glb, woman.glb, granny.glb), one skeleton, one material and one draw call each. Needs only THREE (r149).
//   Each file: meshes WHO_high, WHO_low. 1.72 m at scale 1, origin between the feet, looks along +z, its left is +x.
//
//   const p = new PasserBy(gltf, { clone: THREE.SkeletonUtils.clone });  scene.add(p.root);         // clone: for every one after the first of a file
//   p.set({ coat, tall, hat, carry, scarf, scarfColor, hatColor, hair, skin });     only what you name changes; colours as anything THREE.Color takes; coats for a wet night: PasserBy.COATS
//       carry 0 nothing · 1 bag on a strap · 2 case (women: handbag) · 3 newspaper · 4 loaf under the arm.   2, 3 and 4 take the left hand
//       hat 0 none · 1 felt hat · 2 flat cap (women: beret) · 3 knitted cap (women: headscarf, in scarfColor) · scarf true / false · skin: '#ffffff' as painted, darker = darker
//   p.play('walk', { then, fade, speed, again });      p.mood(k)  0 sour .. 1 almost civil: blends walk into walk_easy and stand into stand_easy
//   p.umbrella(true);                                  the arm on the -x side holds an umbrella over any clip: fist closed round the stick at x -0.19, y 1.15, z 0.24, elbow at the body
//   p.pockets(true);                                   hands that have nothing to do go into the coat pockets; they come out by themselves to talk, grumble, look at the watch, run, kick
//   p.update(dt, speed);                               once per picture; speed in m/s, the feet follow it; from 2.0 to 2.6 m/s play('walk') goes over into run
//   p.bones = { head, neck, upper: [r, l], fore: [r, l], hand: [r, l] }     0 = the -x side. Turn them after update(); they are put back before the next clip step
//   p.far = true;  p.at('hand_l', out)
//
// Metres in one round of two steps: walk 1.28 (1.10 s), walk_easy 1.38 (1.10 s), run 2.05 (0.70 s).
// Loops: walk, walk_easy, run, stand 8, stand_easy 8, wait 10 (shifts the weight, looks at the watch), talk 5 (left hand), shelter 8 (arms crossed, back to a wall), sit 8 (seat 0.46 m high).
// Once: grumble 2.8 (shrug, a hand thrown), look_up 1.5 (stays), step_aside 1.2 (turns the right shoulder back), kick 1.2 (right foot, meets the ball at 0.45 to 0.5 s).
(function () {
  const LOOP = { walk: 1, walk_easy: 1, run: 1, stand: 1, stand_easy: 1, wait: 1, talk: 1, shelter: 1, sit: 1, umbrella: 1, pocket: 1, carry: 1, hold: 1 }, BUSY = { talk: 1, grumble: 1, wait: 1, shelter: 1, run: 1, kick: 1, sit: 1 }, ARM = ['arm', 'fore', 'hand', 'fing', 'mid', 'tip', 'thumb', 'thend'], D = { walk: 1.28, walk_easy: 1.38, run: 2.05 }, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion();
  const BUILD = { tall: { stoop: 2, splay: 1, head: 0 }, broad: { stoop: -1, splay: 10, head: 0 }, woman: { stoop: 0, splay: 0, head: 0 }, granny: { stoop: 12, splay: 5, head: -9 } };       // degrees: bent back, arms held away, chin up against it
  const VERT = `#include <begin_vertex>
    { int c = int(_tint * 20.0 + 0.5); ppTint = c == 1 ? ppCoat : c == 2 || c == 3 ? ppHat : c == 4 || c == 7 ? ppScarf : c == 6 || c == 9 ? ppHair : c == 8 ? ppSkin : c == 0 && position.y > 1.5 ? vec3(min(1.0, 0.15 + 1.15 * dot(ppSkin, vec3(0.30, 0.59, 0.11)))) /* the eyeballs: the same white in every face glowed out of the dark ones */ : vec3(1.0); ppBare = c == 8 ? 1.0 : 0.0; if (c >= 2 && c <= 4 && c - 1 != ppWear.x || c == 5 && ppWear.y != 1 || c == 10 && ppWear.y != 2 || c == 11 && ppWear.y != 3 || c == 12 && ppWear.y != 4 || c == 7 && ppWear.z == 0 || c == 9 && ppWear.x == 3) transformed = vec3(0.0, 1.2, 0.0); }`;
  function patch(m, u) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute float _tint; uniform vec3 ppCoat, ppHat, ppScarf, ppHair, ppSkin; uniform ivec3 ppWear; varying vec3 ppTint; varying float ppBare;\n' + s.vertexShader.replace('#include <begin_vertex>', VERT); s.fragmentShader = 'varying vec3 ppTint; varying float ppBare; uniform float ppFace; uniform vec3 ppLamp, ppLampD;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= ppTint;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (ppBare > 0.5) totalEmissiveRadiance += diffuseColor.rgb * ppFace * (0.25 + 0.75 * pow(max(0.0, dot(normal, normalize(vec3(0.42, 0.40, 0.80)))), 2.0)) * vec3(1.0, 0.92, 0.80);\n if (ppLamp.x > 0.001) { float pl = clamp((dot(normal, normalize((viewMatrix * vec4(ppLampD, 0.0)).xyz)) + 0.25) / 1.25, 0.0, 1.0); totalEmissiveRadiance += diffuseColor.rgb * ppLamp * (0.10 + 0.90 * pl * pl); }'); }; // a little light on the bare skin of whoever is near, or nobody has a face by night
    m.customProgramCacheKey = () => 'passer' + m.type; return m;
  }
  class PasserBy {
    constructor(gltf, { clone = null } = {}) {
      this.root = clone ? clone(gltf.scene) : gltf.scene; const B = this.bone = {}; this.root.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (o.name.endsWith('_low')) this.low = o; else this.high = o; } }); this.who = this.high.name.replace('_high', '');
      const col = c => ({ value: new THREE.Color(c) }); this.u = { ppCoat: col('#8a8c92'), ppHat: col('#7a746c'), ppScarf: col('#9a4a44'), ppHair: col('#5a4a3c'), ppSkin: col('#ffffff'), ppWear: { value: new Int32Array([1, 0, 1]) }, ppFace: { value: 0 }, ppLamp: { value: new THREE.Vector3() }, ppLampD: { value: new THREE.Vector3(0, 1, 0) } }; this.material = patch(this.high.material.clone(), this.u);
      const dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.material.map, alphaTest: this.material.alphaTest, side: THREE.DoubleSide }), this.u); for (const o of [this.high, this.low]) if (o) { o.material = this.material; o.customDepthMaterial = dm; }
      this.bones = { head: B.head, neck: B.neck, upper: [B.arm_r, B.arm_l], fore: [B.fore_r, B.fore_l], hand: [B.hand_r, B.hand_l] }; this.mixer = new THREE.AnimationMixer(this.root); this.clips = {}; for (const c of gltf.animations) { const a = this.mixer.clipAction(c); if (!LOOP[c.name]) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.clips[c.name] = a; }
      this.saved = ['chest', 'neck', 'head', ...ARM.map(n => n + '_r'), ...ARM.map(n => n + '_l')].map(n => [B[n], new THREE.Quaternion(), false]);
      const held = (clip, side) => { const g = gltf.animations.find(c => c.name === clip); return { k: 0, L: ARM.map(n => { const t = g && g.tracks.find(t => t.name === n + side + '.quaternion'); return t ? [B[n + side], new THREE.Quaternion().fromArray(t.values)] : null; }).filter(Boolean) }; };
      this.over = { umbrella: held('umbrella', '_r'), pr: held('pocket', '_r'), pl: held('pocket', '_l'), carry: held('carry', '_l'), hold: held('hold', '_l') }; this.um = this.poc = false; this.carry = 0;
      this.build = Object.assign({}, BUILD[this.who]); this.k = 0; this.mix = { easy: 0, run: 0 }; this.now = null; this.then = null; this.far = false; this.mixer.addEventListener('finished', e => { if (this.clips[this.now] === e.action && this.then) { const n = this.then; this.then = null; this.play(n); } });
    }
    get far() { return this._far; }
    set far(v) { this._far = v; if (this.low) this.low.visible = v; this.high.visible = !v; }
    set(o) { const u = this.u, w = u.ppWear.value; for (const [k, n] of [['coat', 'ppCoat'], ['hatColor', 'ppHat'], ['scarfColor', 'ppScarf'], ['hair', 'ppHair'], ['skin', 'ppSkin']]) if (o[k] !== undefined) { u[n].value.set(o[k]); if (k !== 'skin') u[n].value.multiplyScalar(1.9); } if (o.hat !== undefined) w[0] = o.hat; if (o.bag !== undefined) this.carry = w[1] = o.bag ? 1 : 0; if (o.carry !== undefined) this.carry = w[1] = o.carry; if (o.scarf !== undefined) w[2] = o.scarf ? 1 : 0; if (o.tall !== undefined) this.root.scale.setScalar(o.tall); return this; }
    mood(k) { this.k = k; } umbrella(on) { this.um = !!on; if (this.now === null) this.snap(); } pockets(on) { this.poc = !!on; if (this.now === null) this.snap(); }
    want() { const c = this.carry, free = this.poc && !BUSY[this.now] && this.mix.run < .3 ? 1 : 0; return { umbrella: this.um ? 1 : 0, pr: this.um ? 0 : free, pl: c > 1 ? 0 : free, carry: c === 2 || c === 3 ? .86 : 0, hold: c === 4 ? 1 : 0 }; }
    snap() { const w = this.want(); for (const n in w) this.over[n].k = w[n]; }      // no gliding: for somebody who appears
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
const w2 = this.want(); for (const n in w2) { const v = this.over[n]; v.k += (w2[n] - v.k) * Math.min(1, dt * 7); if (v.k > .002) for (const [o, q] of v.L) o.quaternion.slerp(q, v.k); }
    }
  }
  PasserBy.COATS = ['#2a2b2e', '#38322b', '#2e3128', '#20262f', '#3d3a35', '#2f2822', '#26282a', '#453c31', '#2b3134', '#333329', '#1d1f22', '#40352a']; PasserBy.RED = '#4a2422';       // charcoal, wet brown, dark olive, navy; one muted red in a whole street
  window.PasserBy = PasserBy;
})();
