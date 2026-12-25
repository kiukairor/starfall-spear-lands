// Photographed surfaces (CC0 scans, see assets/CREDITS.md) on everything that is sculpted: plaster, stone, planks, bark, painted
// metal. The scan is projected from the three sides of the thing at rest, so it needs no texture coordinates and follows a limb
// when it bends. Its brightness varies around 1 (the sculpt keeps its own colours); its relief bends the light; its third
// channel says how rough each spot is.

const SCANS = {};
function scan(key) {
  if (SCANS[key]) return SCANS[key];
  const d = new THREE.Texture(flatImage(128, 128, 128)), n = new THREE.Texture(flatImage(128, 128, 190));
  for (const t of [d, n]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; }
  if (window.SF_ASSETS && SF_ASSETS['skin_' + key + '_diff']) {
    imageFromAsset('skin_' + key + '_diff').then(i => i && swapImage(d, i));
    imageFromAsset('skin_' + key + '_nor').then(i => i && swapImage(n, i));
  }
  return (SCANS[key] = { d: { value: d }, n: { value: n } });
}

// use: [scan, copies per unit of rest position, size of one unit in metres, strength of the relief, strength of the picture].
// metal: the same, for the parts that are metal (a copper roof on a plaster house).
SC_HIDES.plaster.scan = { use: ['plaster', 1.05, 4, 0.9, 0.8], metal: ['paint', 1.5, 4, 0.8, 1] };
SC_HIDES.masonry.scan = { use: ['stone', 1.3, 4, 1.1, 0.95], metal: ['paint', 1.5, 4, 0.8, 1] };
SC_HIDES.wood.scan = { use: ['bark', 1.5, 4, 1.2, 0.95], metal: ['paint', 1.5, 4, 0.8, 1] };
SC_HIDES.plate.scan = { use: ['paint', 1.3, 4, 1.1, 1.1], metal: ['paint', 1.3, 4, 1.1, 1.1] };
SC_HIDES.metal.scan = { use: ['paint', 0.75, 1, 1.0, 1.15], metal: ['paint', 0.75, 1, 1.0, 1.15] };

const SCAN_PARS = `uniform sampler2D scA, scAn, scB, scBn; varying vec3 vRestN; vec4 scSurf; vec3 scSlope;
  void scRead(sampler2D dm, sampler2D nm, vec3 p, vec3 dx, vec3 dy, vec3 w) {
    vec3 c = vec3(0.0), g = vec3(0.0); float r = 0.0;
    if (w.x > 0.02) { c += textureGrad(dm, p.zy, dx.zy, dy.zy).rgb * w.x; vec3 n = textureGrad(nm, p.zy, dx.zy, dy.zy).xyz; g.zy -= (n.xy * 2.0 - 1.0) * w.x; r += n.z * w.x; }
    if (w.y > 0.02) { c += textureGrad(dm, p.xz, dx.xz, dy.xz).rgb * w.y; vec3 n = textureGrad(nm, p.xz, dx.xz, dy.xz).xyz; g.xz -= (n.xy * 2.0 - 1.0) * w.y; r += n.z * w.y; }
    if (w.z > 0.02) { c += textureGrad(dm, p.xy, dx.xy, dy.xy).rgb * w.z; vec3 n = textureGrad(nm, p.xy, dx.xy, dy.xy).xyz; g.xy -= (n.xy * 2.0 - 1.0) * w.z; r += n.z * w.z; }
    scSurf = vec4(c * 2.0, r); scSlope = g;
  }
  float scWeave(vec3 p, vec3 n) { // canvas and linen: threads from close by, slubs and soft folds from further away, a seam every arm's length
    vec3 a = abs(n); vec2 u = a.y > max(a.x, a.z) ? p.xz : a.x > a.z ? p.zy : p.xy; float f = fwidth(u.x) + fwidth(u.y), t = sin(u.x * 690.0) * sin(u.y * 690.0) * (1.0 - smoothstep(0.0012, 0.0036, f));
    float s = sin(u.x * 83.0 + 2.0 * sin(u.y * 5.0)) * sin(u.y * 61.0 + 2.0 * sin(u.x * 7.0)) * (1.0 - smoothstep(0.02, 0.06, f)), d = sin(u.x * 8.0 + 1.3 * sin(u.y * 2.3)) * 0.6 + sin(u.y * 5.0 + 1.7 * sin(u.x * 3.1)) * 0.4, m = abs(fract(u.x / 0.74 + 0.31) - 0.5) * 0.74;
    return 0.86 + 0.20 * t + 0.018 * s + 0.09 * d - 0.22 * (1.0 - smoothstep(0.004, 0.004 + max(0.006, f), m)); }
`;
// Read the scan (before the relief is worked out) and lay it on the colour (after the sculpt's own paint).
function scanCode(H) {
  if (!H.scan) return { pars: '', read: 'const float scPic = 0.0; vec3 scSlope = vec3(0.0); const float scUnit = 1.0, scRel = 0.0;', lay: '' };
  const f = v => v.toFixed(3), [, a1, a2, a3, a4] = H.scan.use, [, b1, b2, b3, b4] = H.scan.metal;
  return { pars: SCAN_PARS,
    read: `vec3 scW = pow(abs(normalize(vRestN)), vec3(6.0)); scW /= scW.x + scW.y + scW.z; bool scM = metalnessFactor > 0.24; float scPic = ${f(a4)}, scRel = ${f(a3)}; float scUnit = ${f(a2)};
      vec3 scDx = dFdx(q), scDy = dFdy(q);
      if (scM) { scPic = ${f(b4)}; scRel = ${f(b3)}; scRead(scB, scBn, q * ${f(b1)}, scDx * ${f(b1)}, scDy * ${f(b1)}, scW); } else scRead(scA, scAn, q * ${f(a1)}, scDx * ${f(a1)}, scDy * ${f(a1)}, scW);
      scPic *= 1.0 - step(0.05, vSurf.z); scRel *= 1.0 - step(0.05, vSurf.z);`,
    lay: `{ vec3 k = pow(max(scSurf.rgb, 0.0), vec3(1.5)); diffuseColor.rgb *= mix(vec3(1.0), k, scPic); roughnessFactor = clamp(mix(roughnessFactor, roughnessFactor * 0.45 + scSurf.a * 0.62, scPic * 0.8), 0.16, 1.0); metalnessFactor *= 1.0 - 0.45 * scPic; }` };
}

// Hull plates (panelled() in js/models.js): thin dark joints with every plate a shade of its own, soot dragged back from the joints by nine thousand years of air. scPan: how small the plates are, 0 = none.
const PANEL_CODE = `
      if (scPan > 0.0) { vec2 q = vec2(abs(vRest.x), vRest.z) * scPan; float row = floor(q.y * 1.3), of = fract(sin(row * 12.9898) * 437.5); vec2 c = vec2(q.x * 2.1 + of, q.y * 1.3), f = abs(fract(c) - 0.5), w = fwidth(c);
        float seam = max(smoothstep(0.488 - w.x, 0.497, f.x) * (1.0 - smoothstep(0.1, 0.4, w.x)), smoothstep(0.49 - w.y, 0.497, f.y) * (1.0 - smoothstep(0.1, 0.4, w.y))), id = fract(sin(dot(floor(c), vec2(12.98, 78.2))) * 437.5);
        float soot = exp(-(1.0 - fract(c.y)) * 3.2) * (0.35 + 0.65 * fract(sin(floor(q.x * 34.0) * 91.7 + row) * 43.7));
        diffuseColor.rgb *= (0.84 + 0.28 * id) * (1.0 - 0.62 * seam) * (1.0 - 0.34 * soot); roughnessFactor = clamp(roughnessFactor + (id - 0.5) * 0.16 + seam * 0.3, 0.12, 1.0); }`;

// The same scans on plain meshes made of boxes and tubes: size is how many metres one copy covers.
const SCAN_MATS = {};
function scanMaterial(color, key, size, extra = {}) {
  const id = [color, key, size, JSON.stringify(extra)].join('|');
  if (SCAN_MATS[id]) return SCAN_MATS[id]; const weave = key === 'weave'; if (weave) key = 'plaster';
  const m = new THREE.MeshStandardMaterial(Object.assign({ color }, extra)), s = scan(key), k = (1 / size).toFixed(3);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { scA: s.d, scAn: s.n, scK: { value: +k }, scPan: { value: m.pan || 0 } }); // numbers, so that all of them share one program (js/ready.js: every program costs a tenth of a second or more)
    sh.vertexShader = 'varying vec3 vRest, vRestN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vRestN = normal;');
    sh.fragmentShader = 'uniform float scK, scPan; varying vec3 vRest;\n' + SCAN_PARS.replace(', scB, scBn', '') + sh.fragmentShader.replace('#include <normal_fragment_maps>', weave ? '#include <normal_fragment_maps>\n diffuseColor.rgb *= scWeave(vRest, vRestN);' : `#include <normal_fragment_maps>
      { vec3 q = vRest * scK, w = pow(abs(normalize(vRestN)), vec3(6.0)), dx = dFdx(q), dy = dFdy(q); w /= w.x + w.y + w.z; scRead(scA, scAn, q, dx, dy, w);
        diffuseColor.rgb *= pow(max(scSurf.rgb, 0.0), vec3(1.5)); roughnessFactor = clamp(roughnessFactor * 0.6 + scSurf.a * 0.45, 0.14, 1.0);
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * (dot(scSlope, dFdx(vRest)) * r1 + dot(scSlope, dFdy(vRest)) * r2)); }`);
    if (!weave) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + PANEL_CODE);
  };
  m.customProgramCacheKey = () => (weave ? 'weave' : 'scan'); m.userData.scan = [weave ? 'weave' : key, size];
  return (SCAN_MATS[id] = m);
}
