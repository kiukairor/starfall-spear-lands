// Zapachou's body: fur that catches the light at its edge, wet eyes, gaze, soot, the glow of a full charge.
//   const body = new ZapBody(gltf.scene);       or a SkeletonUtils clone of it
//   mixer.update(dt); body.update(dt);          once per frame, in this order
//   body.charge(0..1)                           lights the eleven freckles one after the other
//   body.puff = 1..1.4                          the fur stands up (on top of the clip); body.tail = 1..2.3 the dandelion bursts; body.level = 1..3 (from 2 on the tail is a third bigger)
//   body.glow = 1..4                            lamps, freckles and tail; above 2 light also comes out of the depth of the fur
//   body.soot = 0..1                            black from the hold of the ship; let it fall to 0 while the clip 'shake' plays
//   body.look(point, 0..1)                      a THREE.Vector3 in the world; look(null) lets go
(function () {
  const [v1, v2, v3, v4] = [0, 0, 0, 0].map(() => new THREE.Vector3()), [q1, q2, q3] = [0, 0, 0].map(() => new THREE.Quaternion());
  class ZapBody {
    constructor(root) {
      this.root = root; this.bones = {}; this.meshes = []; this.puff = this.tail = this.level = this.glow = 1; this.soot = 0; this.gaze = { p: new THREE.Vector3(), at: new THREE.Vector3(), k: 0, want: 0 }; this.u = { uSoot: { value: 0 }, uIn: { value: 0 } }; const mats = new Map();
      root.traverse(o => {
        if (o.isBone) this.bones[o.name] = o; if (!o.isMesh) return; this.meshes.push(o); let m = mats.get(o.material);
        if (!m) { m = o.material.clone(); mats.set(o.material, m); this.material = m; m.alphaToCoverage = true; const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (before) before(s, r); Object.assign(s.uniforms, this.u);
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _fur; varying float vFur; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = _fur; vRest = position;');
          s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
              varying float vFur; varying vec3 vRest; uniform float uSoot, uIn;
              float zh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
              float zn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(zh(i), zh(i + e.yxx), f.x), mix(zh(i + e.xyx), zh(i + e.yyx), f.x), f.y), mix(mix(zh(i + e.xxy), zh(i + e.yxy), f.x), mix(zh(i + e.xyy), zh(i + 1.0), f.x), f.y), f.z); }`)
            .replace('#include <map_fragment>', `#include <map_fragment>
              float isEye = step(vFur, -0.5), shortc = step(1.2, vFur), hair = mix(clamp(vFur, 0.0, 1.0), 0.55, shortc);
              if (uSoot > 0.001 && isEye < 0.5) { float n = zn(vRest * 34.0) * 0.6 + zn(vRest * 90.0) * 0.4, c = smoothstep(1.05 - 1.15 * uSoot, 1.35 - 1.15 * uSoot, n * 0.55 + 0.45 * (0.4 + hair)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.017, 0.019) * (0.6 + 0.9 * n), 0.96 * c); }`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              totalEmissiveRadiance *= 1.0 - 0.75 * uSoot * (1.0 - isEye);
              if (hair > 0.05) totalEmissiveRadiance += vec3(0.16, 0.95, 0.66) * uIn * (1.0 - shortc) * (1.0 - hair) * (1.0 - hair) * 0.9;
              if (isEye > 0.5) { vec3 eV = normalize(vViewPosition), eN = normalize(vNormal), a = normalize(eV + normalize(vec3(-0.50, 0.80, 0.25))), b = normalize(eV + normalize(vec3(0.75, -0.75, 0.35)));
                totalEmissiveRadiance += vec3(0.96, 0.98, 1.0) * (1.05 * smoothstep(0.978, 0.988, dot(eN, a)) + 0.30 * smoothstep(0.989, 0.995, dot(eN, b))); }`)
            // hair: brighter towards the outline, and light from behind comes through the tips
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
              if (hair > 0.02) { float edge = pow(1.0 - clamp(dot(geometry.normal, geometry.viewDir), 0.0, 1.0), 2.2); reflectedLight.indirectDiffuse *= 1.0 + 0.20 * edge * hair;
              #if NUM_DIR_LIGHTS > 0
                for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float nl = dot(geometry.normal, directionalLights[i].direction); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[i].color * hair * (0.03 * smoothstep(-0.55, 0.15, nl) * smoothstep(0.5, 0.0, nl) + 0.18 * edge * smoothstep(0.1, 1.0, dot(-geometry.viewDir, directionalLights[i].direction) + 0.35)); }
              #endif
              }`); }; m.customProgramCacheKey = () => 'zapbody'; }
        o.material = m;
      });
      this.freckles = Array.from({ length: 11 }, (_, i) => this.bones['freckle' + String(i + 1).padStart(2, '0')]); this.pom0 = this.bones.pom && this.bones.pom.scale.x; this.charge(1);
    }
    charge(k) { const n = Math.round(Math.max(0, Math.min(1, k)) * 11); this.freckles.forEach((b, i) => b && b.scale.setScalar(i < n ? 1 : .001)); this.lit = n; return this; }
    look(p, k = 1) { this.gaze.want = p ? k : 0; if (p) this.gaze.p.copy(p); return this; }
    // The clip writes these bones every frame; what is set here comes on top. A bone the clip leaves alone keeps its own start value.
    times(b, k) { if (!b) return; const d = b.userData; if (d.sOut && b.scale.equals(d.sOut)) b.scale.copy(d.sIn); d.sIn = (d.sIn || new THREE.Vector3()).copy(b.scale); b.scale.multiplyScalar(k); d.sOut = (d.sOut || new THREE.Vector3()).copy(b.scale); }
    update(dt) {
      const b = this.bones; this.times(b.fluff, this.puff); this.times(b.fluffH, this.puff); this.times(b.seeds, this.tail); this.times(b.pom, this.level > 1 ? 1.33 : 1); if (this.material) this.material.emissiveIntensity = this.glow; this.u.uIn.value = Math.max(0, this.glow - 2) * .5; this.u.uSoot.value = this.soot; this.turn(dt);
    }
    aim(b, p, max, k) {
      const d = b.userData; if (d.out && b.quaternion.equals(d.out)) b.quaternion.copy(d.in); d.in = (d.in || new THREE.Quaternion()).copy(b.quaternion); b.updateWorldMatrix(true, false); const f = v2.copy(d.fwd).applyQuaternion(b.getWorldQuaternion(q1)), w = v3.copy(p).sub(v1.setFromMatrixPosition(b.matrixWorld)).normalize(), ang = f.angleTo(w), turn = Math.min(ang, max) * k * (ang > 1.9 ? Math.max(0, 1 - (ang - 1.9) * 2) : 1);
      if (turn > 1e-4) { w.crossVectors(f, w).normalize(); q2.setFromAxisAngle(w, turn).multiply(q1); b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(q2)); b.updateMatrixWorld(true); } d.out = (d.out || new THREE.Quaternion()).copy(b.quaternion);
    }
    turn(dt) {
      const g = this.gaze, b = this.bones; g.k += (g.want - g.k) * Math.min(1, dt * 5); if (!b.head) return; if (g.k < .02) g.at.copy(g.p); else g.at.lerp(g.p, Math.min(1, dt * 7)); if (g.k < .01 && !b.head.userData.out) return;
      b.head.userData.fwd = b.head.userData.fwd || new THREE.Vector3(0, 0, 1); for (const s of 'LR') b['eye' + s].userData.fwd = b['eye' + s].userData.fwd || new THREE.Vector3(0, 1, 0);      // an eye bone runs along its gaze; the head bone stands upright
      this.aim(b.head, g.at, .50, .8 * g.k); for (const s of 'LR') this.aim(b['eye' + s], g.at, .26, g.k);
    }
  }
  window.ZapBody = ZapBody;
})();
