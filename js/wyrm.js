// wyrm.js : the Sand Wyrm of Kesh for Starfall (Three.js r149, plain script). One file, wyrm.glb.
//   parseGlb('wyrm').then(g => { const W = new WyrmBody(g); scene.add(W.root); W.eye(1); });      each frame: W.breathe(seconds); W.distance(metresToCamera)
// W.root: x forward, top of the back at y = 0, body from x -67 to 66, head node at (70, 0.9, 0). W.head may be turned freely (about 0.4 to each side before the neck shows).
(function () {
  const T = { value: 0 }, SWELL = { value: 1 };
  // It swims: a slow bend runs down the body from the neck to the tail, wider towards the tail. The same sum in GLSL and in JS (key, dust).
  const SWIM = 'vec2 wySwim(float x) { float k = 1.0 - smoothstep(4.0, 60.0, x); return vec2(2.3 * k * sin(x * 0.07 + wyT * 0.8), 0.6 * k * sin(x * 0.055 + wyT * 0.6 + 1.0)); }\n';
  const swim = (x, t) => { const q = Math.max(0, Math.min(1, (x - 4) / 56)), k = 1 - q * q * (3 - 2 * q); return [2.3 * k * Math.sin(x * 0.07 + t * 0.8), 0.6 * k * Math.sin(x * 0.055 + t * 0.6 + 1)]; };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = s => { s.uniforms.wyT = T; s.vertexShader = 'uniform float wyT;\n' + SWIM + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.zy += wySwim(position.x);'); }; depth.customProgramCacheKey = () => 'wyrm-depth';
  // Skin: fine pores that the picture is too small for, and a slow breath that runs along the body. where: 'body' | 'head' | 'lid'
  function skin(m, where) {
    const q = m.clone(); q.name = m.name + '_' + where; q.vertexColors = true;
    q.onBeforeCompile = s => {
      s.uniforms.wyT = T; s.uniforms.wySwell = SWELL;
      s.vertexShader = 'uniform float wyT, wySwell; varying vec3 vWy;\n' + SWIM + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vWy = position;` + (where === 'body' ? `
        { float ph = wyT * 0.9 + position.x * 0.055, near = smoothstep(66.0, 50.0, position.x) , side = smoothstep(-0.6, -4.5, position.y);
          transformed.z += sign(position.z) * side * near * wySwell * 0.16 * sin(ph); transformed.y += near * wySwell * 0.07 * sin(ph - 0.6); transformed.zy += wySwim(position.x); }` : ''));
      s.fragmentShader = `varying vec3 vWy;
        float wyH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float wyN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(wyH(i), wyH(i + vec3(1,0,0)), f.x), mix(wyH(i + vec3(0,1,0)), wyH(i + vec3(1,1,0)), f.x), f.y), mix(mix(wyH(i + vec3(0,0,1)), wyH(i + vec3(1,0,1)), f.x), mix(wyH(i + vec3(0,1,1)), wyH(i + vec3(1,1,1)), f.x), f.y), f.z); }
        ` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float d = length(vViewPosition), k = smoothstep(26.0, 7.0, d) * smoothstep(0.55, 0.18, length(fwidth(vWy)) * 21.0); // pores and fine cracks, only near the camera
          if (k > 0.0) { float h = wyN(vWy * 21.0) * 0.6 + wyN(vWy * 47.0) * 0.4; vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(dt) * normal + gr * 0.008 * k); diffuseColor.rgb *= 1.0 + (h - 0.5) * 0.26 * k; } }`);
    };
    q.customProgramCacheKey = () => 'wyrm-' + where; return q;
  }
  // The eye: iris behind a wet cornea, slit pupil, a dark ring, the grey haze of great age.
  function wetEye(m) {
    const q = m.clone(); q.name = 'Wyrm_eye_wet'; q.userData.pupil = { value: 1 };
    q.onBeforeCompile = s => {
      s.uniforms.wyPupil = q.userData.pupil; s.vertexShader = 'varying vec2 vIr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIr = (uv - vec2(IRX, IRY)) / IRR;'.replace('IRX', IR[0].toFixed(6)).replace('IRY', IR[1].toFixed(6)).replace('IRR', IR[2].toFixed(6)));
      s.fragmentShader = `uniform float wyPupil; varying vec2 vIr; vec3 wyIris;
        float eH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float eN(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(eH(i), eH(i + vec2(1,0)), f.x), mix(eH(i + vec2(0,1)), eH(i + vec2(1,1)), f.x), f.y); }
        ` + s.fragmentShader.replace('#include <map_fragment>', `
        { vec3 N = normalize(vNormal), Vw = normalize(vViewPosition), dx = dFdx(vViewPosition), dy = dFdy(vViewPosition); vec2 ux = dFdx(vIr), uy = dFdy(vIr);
          vec3 r1 = cross(dy, N), r2 = cross(N, dx); vec3 gT = r1 * ux.x + r2 * uy.x, gB = r1 * ux.y + r2 * uy.y; float dt = dot(dx, r1); // screen to iris plane
          vec3 Rr = refract(-Vw, N, 0.75); vec2 shift = -vec2(dot(gT, Rr), dot(gB, Rr)) / (abs(dt) + 1e-9) * sign(dt); vec2 p = vIr; float flatK = smoothstep(0.95, 0.55, length(vIr)); p += clamp(shift * 0.24, vec2(-0.22), vec2(0.22)) * flatK;
          float r = length(p), a = atan(p.y, p.x), q = r / 0.72, fib = eN(vec2(a * 26.0, q * 3.0)) * 0.5 + eN(vec2(a * 58.0, q * 5.0 + 3.0)) * 0.3 + eN(vec2(a * 9.0, q * 9.0)) * 0.2;
          vec3 c = mix(vec3(0.80, 0.42, 0.075), vec3(0.34, 0.12, 0.022), smoothstep(0.30, 0.95, q)); c *= 0.35 + 1.25 * fib; c = mix(c, vec3(0.95, 0.70, 0.30), 0.55 * exp(-pow((q - 0.40 - 0.08 * fib) / 0.13, 2.0)));
          c *= 1.0 - 0.5 * smoothstep(0.55, 0.62, eN(p * 14.0 + 4.0)) * smoothstep(0.3, 0.6, q); c = mix(c, vec3(0.012, 0.007, 0.004), smoothstep(0.82, 1.0, q)); // freckles, dark ring
          float w = 0.215 * wyPupil * sqrt(max(0.0, 1.0 - pow(p.y / 0.60, 2.0))) + 0.012 * eN(vec2(p.y * 22.0, 1.0)); c = mix(vec3(0.0025, 0.0018, 0.0015), c, smoothstep(-0.012, 0.035, abs(p.x) - w));
          float vein = smoothstep(0.09, 0.0, abs(eN(vec2(a * 7.0, r * 5.0)) - 0.5)); vec3 wh = mix(vec3(0.085, 0.040, 0.020), vec3(0.17, 0.045, 0.026), vein * 0.6) * (0.7 + 0.6 * eN(p * 6.0)); c = mix(c, wh, smoothstep(0.94, 1.18, length(vIr) / 0.72));
          float haze = smoothstep(0.66, 0.98, length(vIr) / 0.72) * smoothstep(1.16, 0.96, length(vIr) / 0.72); c = mix(c, vec3(0.30, 0.33, 0.34), 0.13 * haze + 0.03); // old
          c *= mix(0.45, 1.0, smoothstep(0.75, 0.0, vIr.y)); // shade of the heavy lid
          wyIris = c; diffuseColor.rgb = c; }`).replace('#include <emissivemap_fragment>', `{ float fr = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, rf = reflect(-normalize(vViewPosition), normalize(vNormal)); float h = dot(rf, up);
          totalEmissiveRadiance = wyIris * 0.34 + (0.05 + 0.5 * fr) * mix(vec3(0.42, 0.26, 0.15) * 0.5, vec3(0.62, 0.52, 0.50), smoothstep(-0.05, 0.25, h)) * smoothstep(1.0, 0.35, h) * 0.5 * smoothstep(1.15, 0.6, length(vIr)); } // the bright low sky mirrored in it`);
    };
    q.customProgramCacheKey = () => 'wyrm-eye'; q.roughness = 0.07; return q;
  }
  // Star glass: dark and deep where one looks into it, white-blue along its edges, lighter towards the tip.
  function glass(m) {
    const q = m.clone(); q.name = 'Wyrm_splinter_glass'; q.onBeforeCompile = s => { s.vertexShader = 'varying float vUpK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUpK = clamp(position.y / 2.6 + 0.5, 0.0, 1.0);');
      s.fragmentShader = 'varying float vUpK;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float f = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance *= 0.55 + 1.6 * f * f + 0.9 * vUpK * vUpK; totalEmissiveRadiance += vec3(0.30, 0.55, 0.75) * pow(f, 4.0) * emissive.b; }`); }; q.customProgramCacheKey = () => 'wyrm-glass'; return q;
  }
  let IR = [0.735352, 0.947266, 0.05]; // middle of the iris on the sheet and its radius; read from the mesh below
  const OPEN = { up: [0.10, -0.38], low: [-0.10, 0.60] }; // turn of the lids: shut, open
  class WyrmBody {
    constructor(g) {
      const src = g.scene.getObjectByName('Wyrm'); this.root = src.clone(true); this.root.visible = true; this.head = this.root.getObjectByName('head'); this.lid = []; this.t = 0; this.isFar = false; this.k = -1; const M = g.userData.wyrmMats || (g.userData.wyrmMats = {}); this.near = []; this.farM = [];
      this.root.traverse(o => { if (!o.isMesh) return; const n = o.name; o.geometry.userData.shared = true; // the game's freeWorld leaves shared shapes alone
        if (n === 'eyes') { if (!M.eye) { const u = o.geometry.attributes.uv; IR = [(u.getX(0) + 0), u.getY(0), 0]; let r = 0; for (let i = 0; i < u.count; i++) r = Math.max(r, u.getY(i) - IR[1]); IR[2] = r * 0.638; M.eye = wetEye(o.material); } o.material = M.eye; o.castShadow = false; this.eyes = o; }
        else if (n === 'splinter') { this.key = o; M.key = M.key || glass(o.material); o.material = M.key; o.castShadow = false; }
        else { const w = /^body/.test(n) ? 'body' : /^lid/.test(n) ? 'lid' : 'head'; o.material = M[w] || (M[w] = skin(o.material, w)); if (w === 'body') o.customDepthMaterial = depth; o.castShadow = w !== 'lid'; o.receiveShadow = true; if (w === 'lid') this.lid.push([o, /upper/.test(n) ? OPEN.up : OPEN.low]); }
        if (/_near$/.test(n)) this.near.push(o); if (/_far$/.test(n)) this.farM.push(o); });
      this.mat = M; this.keyPlace = new THREE.Vector3(6, 1.0, 0); this.far(false); this.eye(1);
    }
    eye(k) { k = Math.max(0, Math.min(1.25, k)); if (k !== this.k) { this.k = k; for (const [o, [a, b]] of this.lid) o.rotation.x = a + (b - a) * k; } return this; }       // 0 shut .. 1 open as it looks at you (heavy lids) .. 1.25 wide awake
    breathe(t, k = 1) { T.value = t; SWELL.value = k; { const [z, y] = swim(this.keyPlace.x, t); this.key.position.set(this.keyPlace.x, this.keyPlace.y + y, this.keyPlace.z + z); } this.mat.key.emissiveIntensity = 1.1 + 0.4 * Math.sin(t * 5) * Math.sin(t * 1.7); return this; }            // t in seconds; k 0..2 how deep
    pupil(k) { this.mat.eye.userData.pupil.value = k; return this; }                                                                                            // 1 calm, 0.5 bright light, 1.6 dark
    splinter(on) { this.key.visible = !!on; return this; }
    far(on) { this.isFar = !!on; for (const o of this.near) o.visible = !on; for (const o of this.farM) o.visible = !!on; for (const [o] of this.lid) o.visible = true; return this; }
    distance(d) { const f = d > (this.isFar ? 85 : 95); if (f !== this.isFar) this.far(f); return this; }                                                      // metres from the camera to the nearest part of the beast
    // Single pieces for the race track, unit plates like the old tile: x across, z towards the head, free edge at -z. { broad0..2, keel0..1, flank0..1, spine, fin, ring } : geometries; skin: their material
    static parts(g) { const o = {}; g.scene.getObjectByName('Parts').traverse(m => { if (m.isMesh) { m.geometry.userData.shared = true; o[m.name.slice(5)] = m.geometry; o.skin = m.material; } }); return o; }
  }
  WyrmBody.swim = swim; WyrmBody.T = T; WyrmBody.SWIM = SWIM; window.WyrmBody = WyrmBody;
})();
