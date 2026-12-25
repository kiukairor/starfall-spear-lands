// The people of the rainy city who have a name. Closed models: a face that looks at you, blinks and speaks, and its own clips.
//   const p = new EarthFolk(gltf, 'voss');  parent.add(p.root);        gltf: what GLTFLoader gives; each is there once, so the scene itself is used. Origin on the floor, looks along +z
//   p.play('idle');                          'idle' 'listen' 'talk' go round; the others run once and go back to the last round one, except 'look_up' and 'give', which stay until the next play
//   p.look = camera.position (or null)       world place the eyes, then the head go to. null: the eyes wander by themselves. p.lookW 0..1: how much
//   p.talk = 0..1                            how loud they speak: moves the jaw. Set it while a line stands on the screen, 0 after it
//   p.update(dt);                            every frame. Nothing else may turn head, neck or eyes
//   p.lids = 0..1 (default .36: the upper lid covers a fifth of the iris)   how tired the eyes are; p.blink() closes them once
//   p.prop = true / false / null             the thing in the hand (Voss: an apple; Leonie: her key). null: as the clip says (the key appears in 'give', the apple is always there)
//   EarthFolk.RAIN.value = 0..1 (default .8)  the rain on all of them: shoulders, hats, laps and hems grow dark and shine. p.wet.value = 0..1 (default 1): how much of it one person gets (under a roof 0)
//   p.low(true)                              the light version, from about 8 m
// voss (sits; bench top at .4675 m, origin under the middle of the seat):  idle (bent over his knees, apple between the hands), listen (sits up), talk, look_up, eat (6 s: one bite at 1.5 s, then chews), shrug
// leonie (sits; chair seat at .47 m):  idle (hands in her lap), listen, talk (shows the jar), look_up, point (up, at number nine; 1.2 to 3.4 s), give (from 3.4 s the key lies in her open left hand; p.hold(v) = its place)
// Those who stand all have: idle, listen, talk, look_up (stays), walk (on the spot: move the root at the speed given here), and:
// colette (walk 1.24 m/s):  write (goes round), ticket (2.4 s: tears one off, from 1.8 s she holds it out; stays). The pad is always in her left hand
// haru (bent, 1.45 m; walk .46 m/s):  hark (4.6 s, a hand behind the ear)
// sana (small, 1.53 m; walk 1.2 m/s):  give (1.8 s, holds the ball out in both hands; stays). Without the ball: p.prop = false
// odile (walk 1.36 m/s):  watch (4.2 s, looks at her wrist)
// basile (walk .9 m/s):  halt (2.4 s, one hand up: not one step further)
// marius (walk 1.28 m/s):  signal (2.8 s, the disc goes up over his head)
// pym (long, 1.9 m; walk 1.23 m/s):  peer (3.8 s, a hand over his eyes, looks for a vessel)
// tosca (walk 1.15 m/s):  point (3.4 s, over there, to her right). The oar stands on the floor and is 2.3 m long: mind low roofs
// aldo (walk .76 m/s):  sign (goes round: signs on top of his pile of forms)
// emile (walk 1.0 m/s):  call (4.2 s, calls his cows; from 1.1 to 2.3 s the mouth is open). His stick stands on the floor
(() => {
  const GAP = { voss: 51, leonie: 43, colette: 46, haru: 42, emile: 50, sana: 46, odile: 44, basile: 48, marius: 48, pym: 47, tosca: 46, aldo: 44 }, HOLD = { look_up: 1, give: 1, ticket: 1 }, LOOP = { idle: 1, listen: 1, talk: 1, walk: 1, write: 1, sign: 1 }, D = Math.PI / 180, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), turn = (yaw, pitch) => q1.setFromAxisAngle(Y, yaw).multiply(q2.setFromAxisAngle(X, -pitch));
  // Rain: what looks up is dark and shiny, down the front it runs in threads, from the street it climbs up the hem; the face keeps most of its colour. No extra picture, no extra call.
  const RAIN = { value: .8 };
  const soak = (m, own) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (f) f(s, r); s.uniforms.nfRain = RAIN; s.uniforms.nfWet = own;
      s.vertexShader = 'varying vec4 vNf;\n' + s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vNf = vec4(position, dot(viewMatrix[1].xyz, normalize(transformedNormal)));');
      s.fragmentShader = `uniform float nfRain, nfWet; varying vec4 vNf;
        float nfH(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float nfN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(nfH(i), nfH(i + vec3(1,0,0)), f.x), mix(nfH(i + vec3(0,1,0)), nfH(i + vec3(1,1,0)), f.x), f.y), mix(mix(nfH(i + vec3(0,0,1)), nfH(i + vec3(1,0,1)), f.x), mix(nfH(i + vec3(0,1,1)), nfH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n` + s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        { float w = nfRain * nfWet; if (w > .001) { vec3 q = vNf.xyz; float n = nfN(q * vec3(16., 13., 16.)), t = nfN(q * vec3(70., 5., 70.)), face = smoothstep(.150, .105, distance(q, vec3(0., 1.585, .05)));
          float k = .20 + 1.05 * smoothstep(-.12, .72, vNf.w + .55 * (n - .5) + .22 * (t - .5)) + .55 * smoothstep(.46, .12, q.y + .16 * (n - .5)) + .30 * smoothstep(.60, .85, t) * step(-.5, vNf.w); k = clamp(k, 0., 1.) * w;
          diffuseColor.rgb *= mix(1., .46, k * (1. - .72 * face)); roughnessFactor = mix(roughnessFactor, mix(.24, .50, smoothstep(.42, .72, roughnessFactor)) + .12 * n, k * mix(.90, .45 * smoothstep(.52, .78, t), face));      // wet wool is dark but dull, wet leather shines
 } }`); }; m.customProgramCacheKey = () => 'nfwet' + (f ? f.toString().length : 0); m.needsUpdate = true; };
  class EarthFolk {
    constructor(gltf, who) {
      const r = this.root = gltf.scene, B = this.bones = {}; this.who = who; this.wet = { value: 1 }; const seen = new Set(); r.traverse(o => { if (o.isSkinnedMesh && !seen.has(o.material)) { seen.add(o.material); soak(o.material, this.wet); } }); r.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = !/low/.test(o.name); } });
      this.mix = new THREE.AnimationMixer(r); this.acts = {}; for (const c of gltf.animations) { const a = this.acts[c.name] = this.mix.clipAction(c); a.setLoop(LOOP[c.name] ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; }
      this.mix.addEventListener('finished', e => { const n = e.action.getClip().name; if (n === this.now && !HOLD[n]) this.play(this.round || 'idle', .5); });
      this.own = ['neck', 'head', 'jaw', 'eye_l', 'eye_r', 'lidu_l', 'lidu_r', 'lidd_l', 'lidd_r', 'prop'].filter(n => B[n]).map(n => ({ b: B[n], q: B[n].quaternion.clone(), s: B[n].scale.clone() })); this.look = null; this.lookW = 1; this.talk = 0; this.lids = .36; this.prop = null; this.t = Math.random() * 9; this.shut = 0; this.next = 1 + Math.random() * 3; this.hy = this.hp = this.ey = this.ep = this.jaw = 0; this.wy = this.wp = 0; this.wn = 0;
      r.userData.hands = [B.hand_r, B.hand_l]; r.userData.elbows = [B.fore_r, B.fore_l]; r.userData.head = B.head; this.play('idle', 0);
    }
    play(name, fade = .35) { const a = this.acts[name]; if (!a || name === this.now) return; if (LOOP[name]) this.round = name; const o = this.acts[this.now]; a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play(); if (o) a.crossFadeFrom(o, fade, false); this.now = name; }
    blink() { this.next = 0; }
    hold(v) { return (this.bones.prop || this.bones.hand_l).getWorldPosition(v); }
    low(on) { this.root.traverse(o => { if (o.isSkinnedMesh) o.visible = /low/.test(o.name) === !!on; }); this.far = !!on; }
    update(dt) {
      const B = this.bones; for (const o of this.own) { o.b.quaternion.copy(o.q); o.b.scale.copy(o.s); }      // the mixer writes only what has changed: give it back its own values
      this.mix.update(dt); for (const o of this.own) { o.q.copy(o.b.quaternion); o.s.copy(o.b.scale); } this.t += dt; const t = this.t;
      if (B.prop && this.prop !== null) B.prop.scale.setScalar(this.prop ? 1 : .001); if (this.far) return;
      // the gaze: the eyes go first, the head follows and takes most of the way
      let ty = 0, tp = 0; const w = this.look ? this.lookW : 0; if (w > 0) { this.root.updateWorldMatrix(true, false); B.neck.parent.updateWorldMatrix(true, true); B.head.getWorldQuaternion(q1); q2.copy(q1).invert(); B.eye_l.getWorldPosition(v1); B.eye_r.getWorldPosition(v2); v1.add(v2).multiplyScalar(.5).negate().add(this.look).applyQuaternion(q2); ty = Math.atan2(v1.x, v1.z); tp = Math.atan2(v1.y, Math.hypot(v1.x, v1.z)); if (Math.abs(ty) > 1.9) ty = tp = 0; }
      const kh = 1 - Math.exp(-dt * 3.2), ke = 1 - Math.exp(-dt * 22), gy = clamp(ty * w, -1.05, 1.05), gp = clamp(tp * w, -.5, .7); this.hy += (gy * .80 - this.hy) * kh; this.hp += (gp * .75 - this.hp) * kh; B.neck.quaternion.premultiply(turn(this.hy * .38, this.hp * .38)); B.head.quaternion.premultiply(turn(this.hy * .62, this.hp * .62));
      if ((this.wn -= dt) < 0) { this.wn = w > 0 ? .5 + Math.random() * 1.6 : 1 + Math.random() * 2.8; const a = w > 0 ? .022 : .16; this.wy = (Math.random() - .5) * 2 * a; this.wp = (Math.random() - .6) * a; }
      this.ey += (clamp((ty - this.hy) * w + this.wy, -.52, .52) - this.ey) * ke; this.ep += (clamp((tp - this.hp) * w + this.wp, -.42, .34) - this.ep) * ke; for (const k of 'lr') B['eye_' + k].quaternion.copy(turn(this.ey, this.ep));
      // lids: a blink every few seconds, sometimes two; the upper lid goes with the eye
      if ((this.next -= dt) < 0) { this.shut = 1e-4; this.next = Math.random() < .18 ? .32 : 2.2 + Math.random() * 3.8; } let c = 0; if (this.shut > 0) { this.shut += dt; const u = this.shut; c = u < .07 ? u / .07 : u < .11 ? 1 : 1 - (u - .11) / .15; if (c <= 0) { c = 0; this.shut = 0; } c = c * c * (3 - 2 * c); }
      const g = (GAP[this.who] || 46) * D, up = clamp(this.lids * .5 * g - this.ep * .62, -.16, g * .5), u = up + (g * .74 - up) * c, l = clamp(-this.ep * .22, -.08, .10) - g * .29 * c; for (const k of 'lr') { B['lidu_' + k].quaternion.setFromAxisAngle(X, u); B['lidd_' + k].quaternion.setFromAxisAngle(X, l); B['lidu_' + k].scale.setScalar(1 + .045 * clamp((u + .05) / (g * .74), 0, 1)); }      // over the bulge of the cornea
      // the jaw: syllables of uneven length, a pause now and then
      const s = Math.sin(t * 13.1) * .5 + Math.sin(t * 21.7 + 1.3) * .32 + Math.sin(t * 7.3 + .4) * .28, pause = Math.sin(t * 1.7) + Math.sin(t * 2.9 + 2) > -.9 ? 1 : 0, j = this.talk * pause * clamp(.25 + .75 * s, 0, 1) * 10.5 * D; this.jaw += (j - this.jaw) * (1 - Math.exp(-dt * 26)); if (this.jaw > 1e-4) B.jaw.quaternion.multiply(q1.setFromAxisAngle(X, this.jaw));
    }
  }
  EarthFolk.SCALE = 1; EarthFolk.RAIN = RAIN; window.EarthFolk = EarthFolk;
})();
