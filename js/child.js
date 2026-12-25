// The child of the last room. One closed model, sitting; one clip for every act of roomDef. The origin is on the floor under the middle of the chair, it looks along +z (so rotation.y = Math.PI, position 0, 0, 0 in F.chair; the seat is at .425 m).
//   const c = new RoomChild(gltf);  F.chair.add(c.root);         gltf: what GLTFLoader gives for child.glb. Only one is needed, so the scene itself is used, no clone
//   c.act(F.act, F.actT);                                        every frame: puts the body where it is at that second of that act. A change of act is blended over .35 s. Nothing else moves the arms: no aimArm, no head.rotation
//       come (4 s, round)  right hand on the keys, left fist loosely closed in the lap, feet swing · turn 6.4  listens, turns the head first, looks at the floor, looks up, a breath that is half a laugh
//       open 6.2           the fist comes out, the fingers open one by one 2.5 to 3.75 · keep 8.2  points at your shoulder 2.35 to 3.25, at the skylight 3.95 to 5.0, then closes the hand in front of the body: keep them
//       false 5.6          looks round at the keyboard and back · on 7  thumb over the shoulder at the screen .8 to 2.4, an enormous yawn 2.8 to 4.5, rubs an eye, back to the keys · spear (4 s, round)  types with both hands
//   c.palm('l', v)                                               world place in the hollow of a hand: the key and its light belong there
//   c.tap                                                        1 at the moment a finger is on a key, else falls to 0 (for the sound and the light of the keys)
//   c.dim.value                                              light on the head as a whole: face, ears, neck and hair together, fading out under the collar. 1 = nothing is dimmed (default). For the room .6 to .8 if the face shows too much. The skin itself has one colour everywhere; no shadow is painted
// The face is invented: a free sculpted base head (CC0) reshaped by script. No photograph and no likeness of a real child was used.
//   c.low(true)                                                  the light version (2,000 triangles)
// The chair is yours: rotation of F.chair as now; it should turn from 1.2 to 3.6 s in 'turn' and back from 4.6 to 6.6 s in 'on' (as it does).
(() => {
  const LOOP = { come: 1, spear: 1 }, HITS = { come: [.10, .32, .50, .95, 1.12, 1.60, 2.45, 2.62, 2.80, 3.20, 3.38], spear: [.10, .22, .32, .50, .70, .82, .95, 1.12, 1.34, 1.60, 1.90, 2.06, 2.45, 2.62, 2.80, 2.95, 3.10, 3.20, 3.38, 3.62] };
  class RoomChild {
    constructor(gltf) {
      const r = this.root = gltf.scene; this.bones = {}; r.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = !/low/.test(o.name); } });
      this.mix = new THREE.AnimationMixer(r); this.acts = {}; for (const c of gltf.animations) { const a = this.acts[c.name] = this.mix.clipAction(c); a.setLoop(LOOP[c.name] ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; }
      this.dim = { value: 1 }; const done = new Set(); r.traverse(o => { const m = o.material; if (!m || done.has(m)) return; done.add(m); m.onBeforeCompile = s => { s.uniforms.uDim = this.dim; s.vertexShader = 'uniform float uDim; varying float vDim;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDim = mix(1.0, uDim, smoothstep(.845, .895, position.y) * (1.0 - smoothstep(.095, .115, abs(position.x))));'); s.fragmentShader = 'varying float vDim;\n' + s.fragmentShader.replace('#include <output_fragment>', 'outgoingLight *= vDim;\n#include <output_fragment>'); }; m.customProgramCacheKey = () => 'room-child'; });      // in the resting body, before the bones
      this.names = Object.keys(this.bones); this.from = {}; this.k = 1; this.now = null; this.tap = 0; this.t = 0; const B = this.bones; r.userData.hands = [B.hand_r, B.hand_l]; r.userData.elbows = [B.fore_r, B.fore_l]; r.userData.head = B.head;
    }
    act(name, t, dt = 1 / 60) {
      const a = this.acts[name]; if (!a) return; const d = a.getClip().duration; t = LOOP[name] ? t % d : Math.min(t, d - 1e-4);
      if (name !== this.now) { if (this.now) { for (const n of this.names) this.from[n] = [this.bones[n].quaternion.clone(), this.bones[n].position.clone()]; this.k = 0; } this.mix.stopAllAction(); a.reset().play(); this.now = name; this.t = 0; }
      const h = HITS[name]; this.tap = Math.max(0, this.tap - dt * 8); if (h) for (const q of h) if (this.t < q && t >= q) this.tap = 1; this.t = t;
      for (const n of this.names) if (this.last && this.last[n]) { this.bones[n].quaternion.copy(this.last[n][0]); this.bones[n].position.copy(this.last[n][1]); }      // the mixer writes only what has changed: give it back its own values
      a.time = t; a.paused = false; this.mix.update(0);
      this.last = this.last || {}; for (const n of this.names) { const l = this.last[n] || (this.last[n] = [new THREE.Quaternion(), new THREE.Vector3()]); l[0].copy(this.bones[n].quaternion); l[1].copy(this.bones[n].position); }
      if (this.k < 1) { this.k = Math.min(1, this.k + dt / .35); const w = this.k * this.k * (3 - 2 * this.k); for (const n of this.names) { const f = this.from[n], b = this.bones[n], l = this.last[n]; b.quaternion.copy(f[0]).slerp(l[0], w); b.position.copy(f[1]).lerp(l[1], w); } }
    }
    palm(k, v) { return this.bones['palm_' + k].getWorldPosition(v); }
    low(on) { this.root.traverse(o => { if (o.isSkinnedMesh) o.visible = /low/.test(o.name) === !!on; }); }
  }
  window.RoomChild = RoomChild;
})();
