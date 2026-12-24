// The stopped wave of Glacius: one mesh, one draw. loadIceWave() once, then iceWave() instead of the mesh built in buildWave().
// It keeps the three shapes of the old one (hanging, falling, lying) and reads the same LAKE_TIME, so films and quests stay as they are.
const ICE = {};
async function loadIceWave() {
  if (ICE.src || !window.SF_ASSETS || !SF_ASSETS.wave) return;
  const g = await parseGlb('wave'); g.scene.traverse(o => { if (o.isMesh) ICE.src = o; });
}
function iceWave() {
  if (!ICE.src) return null;
  const g = track(ICE.src.geometry.clone()), src = ICE.src.material, L = LAKE, T = new THREE.BufferGeometry(); T.setIndex(g.index);
  // It was sculpted 22.6 m from the middle of the lake and 21 m high, upright. Here it is wider than the Hall, and bent: from its foot it
  // leans further and further over the lake, until its torn crest hangs above the end of the glass roof. Then the light on each shape.
  const { sin, cos, pow } = Math, wide = 1.45, tear = seededRandom(77), jag = Array.from({ length: 64 }, () => tear()), rag = z => { const q = (z + 40) * 0.62, i = Math.floor(q), f = q - i, a = jag[((i % 64) + 64) % 64], b = jag[(((i + 1) % 64) + 64) % 64]; return mix(a, b, f * f * (3 - 2 * f)); };
  const arc = (long, turn, p) => { const o = [[0, 0, 0]]; let x = 0, y = 0; for (let i = 1; i <= 260; i++) { const t = turn * pow(i / 200, p); x += sin(t) * long / 200; y += cos(t) * long / 200; o.push([x, y, t]); } return u => { const q = clamp(u, 0, 1.299) * 200, i = Math.floor(q), a = o[i], b = o[i + 1]; return [mix(a[0], b[0], q - i), mix(a[1], b[1], q - i), a[2]]; }; };
  const BEND = { position: [arc(L.high * 1.6, 2.1, 1.7), 1, 1.15], _fall: [arc(L.high * 1.35, 1.7, 1.3), 1.5, 2.3], _lie: [arc(21, 0, 1), 1, 1] };
  for (const k of ['position', '_fall', '_lie']) {
    const a = g.attributes[k], [spine, up, fore] = BEND[k];
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), z = a.getZ(i), y = a.getY(i), q = Math.hypot(x, z) - 22.6; let d = Math.atan2(z, x) + 2.36; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; // which way it looked: -2.36
      const wz = -19.6 * d * wide, n = q < 0 ? q * fore : q; let u = Math.max(0, y) / 21 * up; if (k === 'position') u += sstep(0.80, 0.97, u) * 0.17 * pow(rag(wz), 2.2); // the crest is torn into claws
      const [sx, sy, t] = spine(u), X = -L.foot + 22.6 * (1 - cos(d)) * 0.7 + sx - n * cos(t), Y = Math.min(0, y) + sy + n * sin(t); a.setXYZ(i, X, Y + (q > 5.6 ? hillAt(L.x + X, L.z + wz) * 0.9 * sstep(5.6, 11, q) * (1 - sstep(0.45, 0.8, u)) : 0), wz);
    }
    T.setAttribute('position', a); T.computeVertexNormals(); g.setAttribute(k === 'position' ? 'normal' : k + 'n', T.attributes.normal.clone());
  }
  T.dispose();
  const ice = src.map, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 0, side: THREE.DoubleSide, vertexColors: true, normalMap: src.normalMap, normalScale: new THREE.Vector2(0.85, -0.85), envMapIntensity: 1.35 });
  ice.encoding = THREE.LinearEncoding; ice.anisotropy = m.normalMap.anisotropy = 8; ice.needsUpdate = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLake: LAKE_TIME, uSunD: R.skyUniforms.sunDir, uSunC: { value: R.sun.color }, uIce: { value: ice } });
    s.vertexShader = 'attribute vec3 _fall, _lie, _falln, _lien; uniform vec4 uLake;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'float k1 = smoothstep(0.0, 0.62, uLake.x), k2 = smoothstep(0.62, 1.0, uLake.x); vec3 objectNormal = normalize(mix(mix(normal, _falln, k1), _lien, k2));\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = mix(mix(position, _fall, k1), _lie, k2); transformed.y += 0.5 * sin(k1 * 3.14159) * (1.0 - k2) * sin(uv.x * 10.0 + uv.y * 9.0);');
    s.fragmentShader = 'uniform vec4 uLake; uniform vec3 uSunD, uSunC; uniform sampler2D uIce;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `
        float dimIn = 0.0, thin = vColor.r, foamy = vColor.g, frozen = smoothstep(0.7, 1.0, uLake.x);
        vec2 q = vUv - vec2(0.0, uLake.z * 0.06);
        // How far a look into the ice slides along its surface, for every metre of depth.
        vec3 ePos = -vViewPosition, dpx = dFdx(ePos), dpy = dFdy(ePos), gn = normalize(cross(dpx, dpy)), eye = normalize(ePos);
        vec2 dux = dFdx(vUv), duy = dFdy(vUv); vec3 c1 = cross(dpy, gn), c2 = cross(gn, dpx); float dt = dot(dpx, c1); dt = abs(dt) < 1e-9 ? 1e-9 : dt;
        vec3 gu = (c1 * dux.x + c2 * duy.x) / dt, gv = (c1 * dux.y + c2 * duy.y) / dt; float face = max(0.32, abs(dot(eye, gn)));
        vec2 slide = clamp(vec2(dot(eye, gu), dot(eye, gv)) / face * 0.62, -0.5, 0.5);
        vec3 t0 = texture2D(uIce, q).rgb, t1 = texture2D(uIce, q + slide * 0.22).rgb, t2 = texture2D(uIce, q * 0.61 + 0.37 + slide * 0.52).rgb, t3 = texture2D(uIce, q * 1.7 + slide * 0.2).rgb;
        float low = texture2D(uIce, q * 0.19 + 0.11).r, milk = smoothstep(0.22, 0.62, low + 0.25 * t2.r - 0.12);
        vec3 body = mix(vec3(0.006, 0.040, 0.075), vec3(0.018, 0.175, 0.255), smoothstep(0.0, 0.55, thin + low * 0.35));
        body = mix(body, vec3(0.13, 0.46, 0.54), smoothstep(0.45, 1.0, thin) * 0.75);
        body = mix(body, vec3(0.20, 0.42, 0.52), milk * 0.42);
        body += vec3(0.30, 0.62, 0.74) * t1.g * 0.62 + vec3(0.05, 0.25, 0.35) * t2.g * 0.8 + vec3(0.42, 0.68, 0.78) * (t3.b * 0.34 + t2.b * 0.16);
        float upN = (vec4(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), 0.0) * viewMatrix).y;
        float white = smoothstep(1.0 - foamy, 1.32 - foamy * 0.9, t0.r + 0.3 * low), snowy = smoothstep(0.42, 0.80, upN + 0.35 * (t0.r - 0.3)) * smoothstep(0.35, 0.62, foamy + frozen);
        // Deep inside it is nearly black, darkest where it leans over you; and there is something in it, longer than the Hall is high.
        float belly = smoothstep(0.15, -0.75, upN); body *= mix(0.62, 0.20, belly) * mix(1.0, 0.65, milk);
        #ifndef LITE
        { vec3 wp = cameraPosition + (vec4(ePos, 0.0) * viewMatrix).xyz, lk = (vec4(eye, 0.0) * viewMatrix).xyz; if (lk.x < -0.05) { vec3 at = wp + lk * max(0.0, (wp.x - 13.0) / -lk.x); vec2 b = at.zy - vec2(33.5, 17.0); b = mat2(0.83, -0.56, 0.56, 0.83) * b; b.y -= 0.018 * b.x * b.x - 2.0;
          float s1 = clamp(b.x / 17.0, -1.0, 1.0), wd = 5.4 * pow(1.0 - s1 * s1, 0.55) * (0.62 - 0.38 * s1), fluke = max(0.0, 1.0 - abs(b.x - 17.5) / 3.4) * 4.6, fin = max(0.0, 1.0 - abs(b.x + 4.0 + 0.55 * b.y) / 2.2) * step(b.y, 0.0) * 9.0; float shape = smoothstep(1.6, -1.2, abs(b.y) - max(max(wd, fluke), fin)) * step(abs(b.x), 21.0) * (1.0 - smoothstep(0.0, 0.12, uLake.x));
          body *= 1.0 - 0.80 * shape * (0.72 + 0.28 * low); white *= 1.0 - 0.75 * shape; dimIn = shape; } }
        #endif
        diffuseColor.rgb = mix(body, vec3(0.62, 0.74, 0.82) * mix(1.0, 0.5, belly), white * 0.86);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.64, 0.76), frozen * 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.90, 0.97), snowy * 0.95) * mix(0.5, 1.0, vColor.b);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.07, 0.72, clamp(white * 0.8 + snowy, 0.0, 1.0));')
      .replace('#include <emissivemap_fragment>', `{ // light comes through where the ice is thin
        vec3 look = (vec4(eye, 0.0) * viewMatrix).xyz; float back = pow(max(dot(look, normalize(uSunD)), 0.0), 4.0), edge = pow(1.0 - face, 2.0);
        vec3 through = vec3(0.02, 0.34, 0.42) * thin * (0.30 + 1.5 * back * uSunC) + vec3(0.004, 0.030, 0.045) + vec3(0.05, 0.22, 0.27) * thin * edge * 0.6;
        totalEmissiveRadiance += through * (0.55 + 0.9 * t1.g + 0.5 * t3.b + 0.35 * low) * (1.0 - 0.75 * max(white, snowy)) * mix(1.0, 0.4, frozen) * mix(0.70, 0.30, belly) * (1.0 - 0.85 * dimIn); }`);
  };
  m.customProgramCacheKey = () => 'icewave';
  const w = new THREE.Mesh(g, m); w.position.set(L.x, 0, L.z); return w;
}
