// Zapachou's body, a real small animal: coat, eleven lamps in the dark skin of his back, ears that listen, stalks that swing, gaze, soot.
//   const body = new ZapBody(gltf.scene);       or a SkeletonUtils clone of it
//   mixer.update(dt); body.update(dt);          once per frame, in this order
//   body.charge(0..1)                           lights the eleven lamps on his back one after the other
//   body.puff = 1..1.7                          the coat stands up (on top of the clip); body.tail = 1..2.4 the tail bursts; body.level = 1..3 (from 2 on the end of the tail is a third bigger)
//   body.glow = 1..5                            lures, lamps and tail; above 2 light also comes out of the depth of the coat
//   body.soot = 0..1                            black from the hold of the ship; let it fall to 0 while the clip 'shake' plays
//   body.look(point, 0..1)                      a THREE.Vector3 in the world; look(null) lets go
// New, all by themselves: the ears listen, each on its own; he is out of breath after a run; the stalks swing behind every step, the lamps of the back breathe one after another and burn bright only when glow goes up.
//   body.sad = 0..1                             the stalks and the ears hang (goes there slowly by itself)
//   body.hear(point)                            both ears turn there for a moment (a step behind him, a door, a shot)
//   ZapBody.PACE = { walk, run }                metres per second at size 1 at which the paws do not slide (at size 1.4 times 1.4)
(function () {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), [v1, v2, v3, v4] = [V(), V(), V(), V()], [q1, q2, q3, q4] = [Q(), Q(), Q(), Q()], eu = new THREE.Euler(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const AREAS = `
    bool aEye = vUv.x > .75 && vUv.x < .875 && vUv.y > .375 && vUv.y < .5, aStalk = vUv.x > .7805 && vUv.x < .875 && vUv.y > .5 && vUv.y < .75, aBulb = vUv.x > .875 && vUv.y > .5 && vUv.y < .625, aLamp = vUv.x > .875 && vUv.y > .625 && vUv.y < .75, aHair = vUv.x < .75 || vUv.y < .25;`;
  function paint(m, u) {
    const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (before) before(s, r); Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
      s.fragmentShader = `varying vec3 vRest; uniform float uSoot, uIn, uTime, uJoy; uniform vec2 uZ, uY;
        float zh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float zn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(zh(i), zh(i + e.yxx), f.x), mix(zh(i + e.xyx), zh(i + e.yyx), f.x), f.y), mix(mix(zh(i + e.xxy), zh(i + e.yxy), f.x), mix(zh(i + e.xyy), zh(i + 1.0), f.x), f.y), f.z); }\n` + s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>' + AREAS + `
          float fy = (vRest.y - uY.x) * uY.y, fz = (vRest.z - uZ.x) * uZ.y, deep = aHair ? smoothstep(.20, .56, fy) * smoothstep(.90, .70, fz) * smoothstep(.32, .52, fz) * (vUv.y > .25 ? .55 : vUv.x < .5 ? smoothstep(.150, .245, vUv.y) : smoothstep(.20, .25, vUv.y)) : 0.0;     // the depth of the coat of the trunk
          if (uSoot > .001 && !aEye) { float n = zn(vRest * 48.0) * .6 + zn(vRest * 120.0) * .4, c = smoothstep(1.05 - 1.15 * uSoot, 1.35 - 1.15 * uSoot, n * .55 + .55); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .017, .019) * (.6 + .9 * n), .95 * c); }`)
        .replace('#include <alphatest_fragment>', `if (aHair) diffuseColor.a = clamp((diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), .02) + .5, 0.0, 1.0); if (diffuseColor.a < .3) discard;`)      // sharp hair at every distance
        .replace('#include <emissivemap_fragment>', `{ vec3 g = texture2D(emissiveMap, vUv).rgb;
          if (aEye) { float c = dot(normalize(vNormal), vec3(-.275, .310, .910)); totalEmissiveRadiance = g * .5 + diffuseColor.rgb * .10 + vec3(.80, .92, .95) * smoothstep(.980, .990, c); }      // the one small light in the eye, from wherever one looks
          else { totalEmissiveRadiance *= g * (1.0 - .75 * uSoot);
            if (aLamp) { float w = .5 + .5 * sin(uTime * 1.7 - (vRest.z - uZ.x) * uZ.y * 17.0); totalEmissiveRadiance *= mix(.16 + .62 * w * w, 1.5, uJoy); }    // dim, one breathes after the other
            if (aBulb) { float f = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance *= .16 + 1.25 * f * f * f * f; }
            #ifndef LITE
            if (aStalk) totalEmissiveRadiance *= .95 + 1.5 * pow(.5 + .5 * sin(vUv.y * 75.0 - uTime * 5.0), 3.0) * (1.0 + uIn);
            #endif
            totalEmissiveRadiance += vec3(.16, .95, .66) * uIn * deep * .32; } }`); };
    m.customProgramCacheKey = () => 'zapbody2'; m.alphaToCoverage = true; m.needsUpdate = true;
  }
  class ZapBody {
    constructor(root) {
      this.root = root; this.bones = {}; this.meshes = []; this.puff = this.tail = this.level = this.glow = 1; this.soot = this.effort = this.phase = 0; this.gaze = { p: V(), at: V(), k: 0, want: 0 }; this.sad = this.low = 0; this.u = { uJoy: { value: 0 }, uZ: { value: new THREE.Vector2(0, 1) }, uY: { value: new THREE.Vector2(0, 1) }, uSoot: { value: 0 }, uIn: { value: 0 }, uTime: { value: 0 } }; this.old = V(); this.whip = { L: { p: V(), n: 0, s: Array.from({ length: 5 }, () => [0, 0, 0, 0]) }, R: { p: V(), n: 0, s: Array.from({ length: 5 }, () => [0, 0, 0, 0]) } }; this.ear = { L: { y: 0, x: 0, ty: 0, tx: 0, t: 1 }, R: { y: 0, x: 0, ty: 0, tx: 0, t: 2.2 } }; this.sound = { p: V(), t: 0 };
      const mats = new Map(); root.traverse(o => {
        if (o.isBone) this.bones[o.name] = o; if (!o.isMesh) return; this.meshes.push(o); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; if (!/low/.test(o.name)) { this.u.uZ.value.set(bb.min.z, 1 / (bb.max.z - bb.min.z)); this.u.uY.value.set(bb.min.y, 1 / (bb.max.y - bb.min.y)); } let m = mats.get(o.material); if (!m) { m = o.material.clone(); mats.set(o.material, m); paint(this.material = m, this.u); }
        const d = o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: m.alphaTest }); d.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>' + AREAS + ' if (aStalk || aBulb) discard;'); }; o.material = m;   // a lamp throws no shadow
      });
      this.freckles = Array.from({ length: 11 }, (_, i) => this.bones['freckle' + String(i + 1).padStart(2, '0')]); this.charge(1);
    }
    charge(k) { const n = Math.round(clamp(k, 0, 1) * 11); this.freckles.forEach((b, i) => b && b.scale.setScalar(i < n ? 1 : .001)); this.lit = n; return this; }
    look(p, k = 1) { this.gaze.want = p ? k : 0; if (p) this.gaze.p.copy(p); return this; }
    hear(p) { this.sound.p.copy(p); this.sound.t = 1.6 + Math.random(); return this; }
    // The clip writes these bones every frame; what is set here comes on top. A bone the clip leaves alone keeps its own start value.
    times(b, k, l = k) { if (!b) return; const d = b.userData; if (d.sOut && b.scale.equals(d.sOut)) b.scale.copy(d.sIn); d.sIn = (d.sIn || V()).copy(b.scale); b.scale.x *= k; b.scale.y *= k; b.scale.z *= l; d.sOut = (d.sOut || V()).copy(b.scale); }
    on(b, q) { const d = b.userData; if (d.out && b.quaternion.equals(d.out)) b.quaternion.copy(d.in); d.in = (d.in || Q()).copy(b.quaternion); if (q) b.quaternion.premultiply(q); d.out = (d.out || Q()).copy(b.quaternion); }
    update(dt) {
      const b = this.bones, u = this.u; u.uTime.value = (u.uTime.value + dt) % 628.318;
      this.root.getWorldPosition(v1); const sp = Math.min(v1.distanceTo(this.old) / Math.max(dt, 1e-3), 8); this.old.copy(v1); this.effort += ((sp > 1.2 ? 1 : 0) - this.effort) * (1 - Math.exp(-dt * (sp > 1.2 ? .30 : .16))); this.phase += dt * (9 + 11 * this.effort);
      const pant = 1 + Math.sin(this.phase) * .055 * this.effort, l = 1 + .3 * (this.puff - 1); for (const n of ['fluff', 'fluffC', 'fluffR']) this.times(b[n], this.puff * (n === 'fluffR' ? 1 : pant), l); this.times(b.fluffH, 1 + (this.puff - 1) * .7);
      this.times(b.seeds, this.tail); this.times(b.pom, this.level > 1 ? 1.33 : 1); if (this.material) this.material.emissiveIntensity = this.glow; u.uIn.value = Math.max(0, this.glow - 2) * .5; u.uSoot.value = this.soot; u.uJoy.value = clamp((this.glow - 1) / 1.6, 0, 1); this.low += (this.sad - this.low) * (1 - Math.exp(-dt * 3)); this.turn(dt); this.listen(dt); this.sway(dt);
    }
    // The stalks are whips: the root goes with the head, every joint follows the one below a little later and swings out.
    sway(dt) {
      const b = this.bones; if (!b.feelL1 || !(dt > 0)) return; const h = Math.min(dt, .05), n = h > .02 ? 3 : 1, st = h / n;
      for (const s of 'LR') {
        const W = this.whip[s]; b['feel' + s + 1].getWorldPosition(v1); v2.subVectors(v1, W.p).divideScalar(h); W.p.copy(v1); if (!W.n++ || v2.lengthSq() > 400) v2.set(0, 0, 0); b.head.getWorldQuaternion(q1).invert(); v2.applyQuaternion(q1); let tx = clamp(-v2.z * .055, -.17, .17), tz = clamp(v2.x * .055, -.17, .17);
        for (let i = 0; i < 5; i++) { const a = W.s[i], w = 13 - i * 1.3; for (let k = 0; k < n; k++) { a[2] += ((tx - a[0]) * w * w - a[2] * w * .5) * st; a[3] += ((tz - a[1]) * w * w - a[3] * w * .5) * st; a[0] += a[2] * st; a[1] += a[3] * st; } tx = a[0]; tz = a[1]; this.on(b['feel' + s + (i + 1)], q4.setFromEuler(eu.set(clamp(a[0], -.4, .4) + this.low * [.10, .42, .50, .34, .10][i], 0, clamp(a[1], -.4, .4)))); }
      }
    }
    listen(dt) {
      const b = this.bones, S = this.sound; S.t -= dt; if (!b.earL) return; let a = null; if (S.t > 0) { b.head.worldToLocal(v1.copy(S.p)); a = Math.atan2(v1.x, v1.z); }
      for (const s of 'LR') { const e = this.ear[s], m = s === 'L' ? 1 : -1; e.t -= dt; if (a !== null) { e.ty = clamp((a - m * .45) * .75, -1.25, 1.25); e.tx = -.10; e.t = .4 + Math.random() * .5; } else if (e.t < 0) { const r = Math.random(); if (r < .45) { e.ty = 0; e.tx = 0; e.t = .8 + Math.random() * 2.6; } else if (r < .85) { e.ty = m * (Math.random() * 1.15 - .25); e.tx = (Math.random() - .5) * .3; e.t = .5 + Math.random() * 1.6; } else { e.y += m * .5; e.x -= .25; e.t = .12; } } // the last one is a twitch
        const k = 1 - Math.exp(-dt * 16); e.y += (e.ty - e.y) * k; e.x += (e.tx - e.x) * k; this.on(b['ear' + s], q4.setFromEuler(eu.set(e.x - this.low * .5, e.y * (1 - .7 * this.low), -m * this.low * .55))); }
    }
    aim(b, p, max, k) {
      const d = b.userData; if (d.out && b.quaternion.equals(d.out)) b.quaternion.copy(d.in); d.in = (d.in || Q()).copy(b.quaternion); b.updateWorldMatrix(true, false); const f = v2.set(0, 0, 1).applyQuaternion(b.getWorldQuaternion(q1)), w = v3.copy(p).sub(v1.setFromMatrixPosition(b.matrixWorld)).normalize(), ang = f.angleTo(w), turn = Math.min(ang, max) * k * (ang > 1.9 ? Math.max(0, 1 - (ang - 1.9) * 2) : 1);
      if (turn > 1e-4) { w.crossVectors(f, w).normalize(); q2.setFromAxisAngle(w, turn).multiply(q1); b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(q2)); b.updateMatrixWorld(true); } d.out = (d.out || Q()).copy(b.quaternion);
    }
    turn(dt) {
      const g = this.gaze, b = this.bones; g.k += (g.want - g.k) * Math.min(1, dt * 5); if (!b.head) return; if (g.k < .02) g.at.copy(g.p); else g.at.lerp(g.p, Math.min(1, dt * 7)); if (g.k < .01 && !b.head.userData.out) return;
      this.aim(b.neck, g.at, .45, .35 * g.k); this.aim(b.head, g.at, .70, .8 * g.k); for (const s of 'LR') this.aim(b['eye' + s], g.at, .20, g.k);
    }
  }
  ZapBody.PACE = { walk: 0.27, run: 1.88 };
  window.ZapBody = ZapBody;
})();
