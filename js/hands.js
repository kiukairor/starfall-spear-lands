// The hands you see in first person: a modelled pair (assets/critters.js, see assets/CREDITS.md) with fingers that open and close.
// js/viewmodel.js says where each fist is, what it holds and where the elbow goes; this class bends the wrist, the forearm and the sleeve.
class HandsRig {
  constructor(gltf) {
    this.root = gltf.scene; this.clips = gltf.animations; this.b = {}; this.m = {}; this.side = {};
    this.root.traverse(o => { if (o.isBone) this.b[o.name] = o; if (o.isMesh) { this.m[o.name] = o; o.frustumCulled = false; } });
    for (const s of ['R', 'L']) this.side[s] = { mixer: new THREE.AnimationMixer(this.root), kind: '', act: null, rest: ['root', 'sleeve'].map(n => this.b[n + s].quaternion.clone()), want: null };
    this.t = { X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), A: new THREE.Vector3(), B: new THREE.Vector3(), M: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Quaternion() };
  }
  // The skin texture is stored at 0.8, so that nails and palms can be lighter than the tone. Hex colours are sRGB.
  tint(skin, cloth) {
    const lin = h => { const c = new THREE.Color(h); return THREE.ColorManagement && THREE.ColorManagement.legacyMode === false ? c : c.convertSRGBToLinear(); };
    const S = lin(skin), C = lin(cloth), m = this.m.skinR.material; m.color.copy(S).multiplyScalar(1.25);
    if (!m.userData.palm) { // palms and nails of a dark hand are lighter and pinker: the blue channel of the roughness map says where
      m.userData.palm = true; m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n { float dk = 1.0 - smoothstep(0.06, 0.42, dot(diffuse, vec3(0.33))); vec3 lp = mix(diffuseColor.rgb, vec3(0.50, 0.27, 0.19) * (diffuseColor.rgb / max(diffuse, vec3(0.02))) * 0.9, 0.55); diffuseColor.rgb = mix(diffuseColor.rgb, lp, texelRoughness.b * dk); }'); };
    }
    for (const n of ['clothR', 'clothL']) {
      const g = this.m[n].geometry, k = g.attributes._cloth, c0 = g.userData.c0 || (g.userData.c0 = g.attributes.color.clone()), out = new Float32Array(k.count * 3);
      for (let i = 0; i < k.count; i++) { const w = k.getX(i), r = c0.getX(i), gr = c0.getY(i), b = c0.getZ(i); out[i * 3] = r * (w ? C.r * 1.5 : 1); out[i * 3 + 1] = gr * (w ? C.g * 1.5 : 1); out[i * 3 + 2] = b * (w ? C.b * 1.5 : 1); }
      g.setAttribute('color', new THREE.BufferAttribute(out, 3));
    }
  }
  pose(s, kind, fade = 0.12) {
    const S = this.side[s]; if (S.kind === kind) return; S.kind = kind;
    const a = S.mixer.clipAction(THREE.AnimationClip.findByName(this.clips, s + '_' + kind)); a.reset().setEffectiveWeight(1).play();
    if (S.act && S.act !== a) { if (fade) a.crossFadeFrom(S.act, fade, false); else S.act.stop(); } S.act = a;
  }
  pull() { const S = this.side.R, a = S.fire || (S.fire = S.mixer.clipAction(THREE.AnimationClip.findByName(this.clips, 'R_fire'))); a.setLoop(THREE.LoopOnce); a.reset().play(); } // the trigger finger, 0.27 s
  hide(s, on = true) { this.m['skin' + s].visible = this.m['cloth' + s].visible = !on; }
  // P: middle of the fist, dir: where the thumb points, elbow: where the arm goes, all in the space of this.root (the eyes)
  place(s, kind, P, dir, elbow, knuckles = null, fade) { this.hide(s, false); this.pose(s, kind, fade); this.side[s].want = [P.clone(), dir.clone().normalize(), elbow.clone ? elbow.clone() : new THREE.Vector3(...elbow), knuckles && knuckles.clone()]; }
  update(dt) {
    const { X, Y, Z, A, B, M, q, p } = this.t;
    for (const s of ['R', 'L']) {
      const S = this.side[s]; S.mixer.update(dt); if (!S.want) continue;
      const [P, dir, E, kn] = S.want, root = this.b['root' + s], hand = this.b['hand' + s], fore = this.b['foreArm' + s], sl = this.b['sleeve' + s];
      Y.copy(dir); if (kn) Z.copy(kn).negate(); else Z.copy(E).sub(P); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
      const Q = q.setFromRotationMatrix(M.makeBasis(X, Y, Z)).clone(); root.position.copy(P); root.quaternion.copy(Q).multiply(S.rest[0]); root.updateMatrixWorld(true);
      // everything below works in the space of this.root
      const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert(), rq = new THREE.Quaternion().setFromRotationMatrix(inv);
      const W = A.setFromMatrixPosition(fore.matrixWorld).applyMatrix4(inv).clone(), to = B.copy(E).sub(W).normalize().addScaledVector(Z, 0.35).normalize().clone();
      const cur = new THREE.Quaternion().setFromRotationMatrix(fore.matrixWorld).premultiply(rq), d = new THREE.Vector3(0, 1, 0).applyQuaternion(cur); // bones run along their own +Y
      cur.premultiply(p.setFromUnitVectors(d, to)); hand.updateMatrixWorld(true); fore.quaternion.copy(new THREE.Quaternion().setFromRotationMatrix(hand.matrixWorld).premultiply(rq).invert().multiply(cur)).normalize();
      // the sleeve keeps its wrist unit or buckle on top, whichever way the hand is turned
      X.set(0, 1, 0).addScaledVector(to, -to.y).normalize(); Y.crossVectors(X, to); const sw = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(Y, X, to)).multiply(S.rest[1]), rw = new THREE.Quaternion().setFromRotationMatrix(root.matrixWorld).premultiply(rq);
      sl.quaternion.copy(rw.clone().invert().multiply(sw)).normalize(); sl.position.copy(W.sub(P).applyQuaternion(rw.invert()));
    }
    this.root.updateMatrixWorld(true);
  }
}
