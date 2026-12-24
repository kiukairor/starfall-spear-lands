// lumen.js : the new Lumen for Starfall (Three.js r149, plain script). One file, lumen.glb, holds the ship and her wreck.
//   parseGlb('lumen').then(g => { const L = new LumenShip(g); scene.add(L.root); L.look('mended'); });
// L.root stands where the old `ship` pivot stood: nose +Z, engines at x ±1.12, y -0.12, z -3.4, wing-tip lamps at ±4.12, -0.42, 1.0.
(function () {
  const LIGHTS = { Lumen_light: 1.1, Lumen_engine: 1.5, Lumen_running: 1.2, Lumen_aria: 1.0, Lumen_flicker: 1.4 };
  // Lamps are bulbs, not flat discs: white-hot where one looks straight into them, deep colour at the rim.
  function bulb(m) {
    if (m.userData.bulb) return m; m.userData.bulb = 1;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fz = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0); totalEmissiveRadiance = totalEmissiveRadiance * mix(0.16, 1.15, fz * fz) + vec3(dot(totalEmissiveRadiance, vec3(0.33))) * 2.6 * pow(fz, 5.0); }`); };
    m.customProgramCacheKey = () => 'lumen-bulb'; return m;
  }
  function ready(root, own) { // shadows, bulbs; own = give this copy its own lamp materials, so that two ships can glow differently
    const mats = {}, got = {};
    root.traverse(o => {
      if (!o.isMesh) return; const n = o.material.name; got[n] = got[n] || (own && (LIGHTS[n] || n === 'Lumen_seam') ? o.material.clone() : o.material); o.material = mats[n] = got[n];
      const lamp = LIGHTS[n] !== undefined, glass = n === 'Lumen_glass'; o.castShadow = !lamp && !glass; o.receiveShadow = !lamp && !glass; o.frustumCulled = false; if (glass) { o.renderOrder = 2; o.material.depthWrite = false; } if (lamp) bulb(o.material);
    });
    return mats;
  }
  class LumenShip {
    constructor(g) {   // every ship is a copy that shares the geometry and the pictures; the file itself stays untouched, so make as many as you need
      this.root = THREE.SkeletonUtils.clone(g.scene.getObjectByName('Lumen')); this.clips = g.animations; this.mat = ready(this.root, true); this.bones = {}; this.mesh = {};
      this.root.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh) this.mesh[o.name] = o; }); this.mix = new THREE.AnimationMixer(this.root); this.state = { look: 'mended', far: false, broken: false, act: {} }; this.anchors = { engineL: [1.12, -0.12, -3.4], engineR: [-1.12, -0.12, -3.4], tipL: [4.12, -0.42, 1.0], tipR: [-4.12, -0.42, 1.0], aria: [0, -0.146, 4.185], cockpit: [0, 0.35, 0.95] }; this.show();
    }
    show() { const s = this.state; for (const k in this.mesh) { const m = /^Lumen_(low|high)_(body|plain|mended|broken)/.exec(k); if (m) this.mesh[k].visible = (m[1] === 'low') === s.far && (m[2] === 'body' || m[2] === s.look || (m[2] === 'broken' && s.broken)); } return this; }
    look(k) { this.state.look = k === 'plain' ? 'plain' : 'mended'; return this.show(); }          // 'plain' (before Pyra) or 'mended' (gold seams, pot lid, five lamps)
    far(on) { if (on !== this.state.far) { this.state.far = !!on; this.show(); } return this; }        // the light version, from about 40 m
    distance(d) { return this.far(d > (this.state.far ? 38 : 42)); }
    // One clip on its own part of the ship; now = jump to its end. Clips of different parts run side by side.
    play(name, now) {
      const c = THREE.AnimationClip.findByName(this.clips, name); if (!c) return 0; const part = name.split('_')[0], a = this.mix.clipAction(c), old = this.state.act[part]; if (old && old !== a) old.stop();
      a.reset().setLoop(name === 'rest' ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; a.play(); if (now) a.time = c.duration; this.state.act[part] = a; if (name === 'rest' && this.state.act.feathers) this.state.act.feathers.stop(); if (part === 'feathers' && this.state.act.rest) this.state.act.rest.stop(); if (now) this.mix.update(0); return c.duration;
    }
    gear(down, now) { return this.play(down ? 'gear_down' : 'gear_up', now); }
    canopy(open, now) { this.play(open ? 'ladder_down' : 'ladder_up', now); return this.play(open ? 'canopy_open' : 'canopy_close', now); }
    parked() { this.gear(true, true); this.canopy(false, true); this.play('rest'); return this; }          // on the pad: standing on her feet, ladder away, feathers breathing
    flying() { this.gear(false, true); this.canopy(false, true); this.play('feathers_close', true); return this; }
    split(on) { this.state.broken = !!on; this.show(); if (on) return this.play('break'); if (this.state.act.break) this.state.act.break.stop(); return 0; }   // the last flight: she breaks behind the cockpit
    lamps(n) { for (let i = 1; i <= 5; i++) this.bones['lamp' + i].scale.setScalar(i <= n ? 1 : 0.001); return this; }   // ARIA's five lamps
    glow(engine = 1, running = 1, aria = 1, line = 1) { const M = this.mat; M.Lumen_engine.emissiveIntensity = LIGHTS.Lumen_engine * engine; M.Lumen_running.emissiveIntensity = LIGHTS.Lumen_running * running; M.Lumen_aria.emissiveIntensity = LIGHTS.Lumen_aria * aria; M.Lumen_light.emissiveIntensity = LIGHTS.Lumen_light * line; return this; }
    heat(k) { const m = this.mat.Lumen_seam, c = m.userData.cold || (m.userData.cold = m.color.clone()); m.color.setRGB(c.r * (1 - 0.72 * k), c.g * (1 - 0.92 * k), c.b * (1 - 0.97 * k)); m.emissive.setRGB(k, 0.17 * k * k, 0.012 * k * k * k); m.emissiveIntensity = 1.35; return this; }   // fresh from the dragon's flame 1 .. cold gold 0
    update(dt) { this.mix.update(dt); return this; }
  }
  // The wreck: root stands on the ground. pieces[name] = { node, home } : home is where the piece belongs on the ship (LumenShip.root space, no turn).
  class LumenWreck {
    constructor(g) {
      this.root = g.scene.getObjectByName('Wreck').clone(true); this.mat = ready(this.root, true); this.pieces = {}; this.aria = this.root.getObjectByName('AriaLight'); this.ship = this.root.getObjectByName('Wreck_ship'); this.mesh = [];
      this.root.traverse(o => { if (/^Piece_[a-zA-Z0-9]+$/.test(o.name) && o.userData.home) this.pieces[o.name.slice(6)] = { node: o, home: new THREE.Vector3(...o.userData.home), lie: { p: o.position.clone(), q: o.quaternion.clone() } }; if (o.isMesh) this.mesh.push(o); }); this.lampMesh = this.root.getObjectByName('AriaLamps'); this.lampMesh.geometry = this.lampMesh.geometry.clone(); this.far(false);
    }
    far(on) { for (const m of this.mesh) if (/_(high|low)/.test(m.name)) m.visible = /_low/.test(m.name) === !!on; else if (/^Piece_/.test(m.name)) m.castShadow = !on; return this; }   // from about 40 m; the small pieces then throw no shadow
    flicker(t) { const n = Math.sin(t * 13.7) * Math.sin(t * 5.1 + 1) + Math.sin(t * 47) * 0.35, on = n > -0.15 && Math.sin(t * 0.9) > -0.55; this.mat.Lumen_flicker.emissiveIntensity = on ? LIGHTS.Lumen_flicker * (0.75 + 0.25 * n) : 0.03; return on ? 1 : 0; }   // returns 1 while it is lit, for a glow of your own
    lamps(n) { const q = this.lampMesh; q.visible = n > 0; q.geometry.setDrawRange(0, q.geometry.index.count / 5 * Math.max(0, Math.min(5, n))); return this; }   // the first n of ARIA's five lamps are lit, the others are dark glass
  }
  window.LumenShip = LumenShip; window.LumenWreck = LumenWreck;
})();
