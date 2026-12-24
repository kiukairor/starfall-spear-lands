// The look of each world: sky, sun, fog, colour grade and a giant landmark on the horizon.
// Everything here is presentation only; the simulation never reads it.
// Loaded before the renderer starts, because it extends three.js' fog for every material.

// day / night: sky top, horizon and light. sun.dir points towards the sun (the default camera looks north, -z,
// so a negative z puts the sun ahead of you: long shadows towards the camera and lit edges on everything).
// body: the big planet or moon drawn by the sky shader. fog: [density, how much it hugs the ground].
const LOOKS = {
  haven: {
    day: { top: '#1c4f9e', horizon: '#eaa98c', sun: '#ffd2a4', power: 2.75, fill: 1.12 },
    night: { top: '#050a20', horizon: '#26375f', sun: '#8fb4ff', power: 0.85, fill: 0.5 },
    dusk: '#ff7a5a', sunDir: [0.66, 0.27, -0.7], fog: [0.0062, 0.10], fogSun: 0.6, exp: 0.88,
    body: { dir: [-0.42, 0.24, -0.88], size: 0.215, a: '#f0b48e', b: '#7a62a4', ring: '#f2d2e8', tilt: [0.32, 0.93, 0.2] },
    body2: { dir: [0.24, 0.34, -0.9], size: 0.03, a: '#ffe9cf', b: '#b8937a' },
    stars: 1, band: 0.7, meteors: 1, clouds: 0.42, aurora: 0,
    grade: { lift: [0.0, 0.004, 0.016], gain: [1.04, 1.0, 0.95], sat: 1.04, con: 1.06 }, landmark: 'ring', shade: [0.5, 0],
  },
  glacius: {
    day: { top: '#122a6c', horizon: '#7f9ed0', sun: '#ffae78', power: 2.2, fill: 0.62 },
    night: { top: '#040a22', horizon: '#27406e', sun: '#a8c8ff', power: 0.9, fill: 0.55 },
    dusk: '#ff8f86', sunDir: [-0.66, 0.2, -0.7], fog: [0.0055, 0.10], fogSun: 1.15, exp: 0.8,
    body: { dir: [0.5, 0.06, -0.86], size: 0.36, a: '#7fa6e6', b: '#2c4c95', ring: '#d8ecff', tilt: [-0.45, 0.86, 0.22] },
    stars: 1.6, band: 0.5, meteors: 0, clouds: 0.26, aurora: 0.7,
    grade: { lift: [-0.002, 0.004, 0.026], gain: [1.0, 0.99, 1.04], sat: 0.98, con: 1.05 }, landmark: '', shade: [0.34, 0],
  },
  verdant: {
    day: { top: '#1b5f7c', horizon: '#b4bc94', sun: '#ffe0a0', power: 2.9, fill: 1.0 },
    night: { top: '#02100f', horizon: '#14433a', sun: '#8affd0', power: 0.75, fill: 0.55 },
    dusk: '#ffb04a', sunDir: [0.34, 0.4, -0.8], fog: [0.0092, 0.18], fogSun: 0.75, exp: 0.92,
    body: { dir: [-0.5, 0.33, -0.8], size: 0.085, a: '#f4e2a8', b: '#a87f4a' },
    body2: { dir: [-0.33, 0.42, -0.85], size: 0.035, a: '#c8f4dc', b: '#5a9a88' },
    stars: 0.8, band: 0.3, meteors: 0, clouds: 0.62, aurora: 0,
    grade: { lift: [0.0, 0.004, 0.006], gain: [1.03, 0.99, 0.95], sat: 0.88, con: 1.03 }, landmark: 'worldtree', shade: [0.32, 0.36],
  },
  kesh: {
    day: { top: '#2f6aa2', horizon: '#ffb05c', sun: '#ffbf72', power: 3.7, fill: 0.74 },
    night: { top: '#080d26', horizon: '#2a3a66', sun: '#a8c0ff', power: 0.95, fill: 0.62 },
    dusk: '#ff5a2a', sunDir: [0.95, 0.165, -0.24], sink: 1.9, fog: [0.0044, 0.10], fogSun: 0.65, exp: 0.78, behind: 1,
    body: { dir: [-0.05, 0.5, -0.86], size: 0.05, a: '#ffcf9a', b: '#b06a4a' },
    body2: { dir: [0.25, 0.32, 0.9], size: 0.1, a: '#e8a06a', b: '#8a4030' },
    stars: 1.7, band: 0.9, meteors: 0, clouds: 0.18, aurora: 0, sunSize: 3.9,
    grade: { lift: [0.012, 0.002, -0.004], gain: [1.06, 0.975, 0.93], sat: 1.06, con: 1.07 }, landmark: 'pyramid', shade: [0.24, 0],
  },
  nocturne: { // moonlit and sunDir change with the first morning (nocturneSky, js/moonrise.js)
    day: { top: '#3f6fae', horizon: '#f0b89c', sun: '#ffd9a0', power: 2.7, fill: 1.05 },
    night: { top: '#070313', horizon: '#46337e', sun: '#b8a4ff', power: 1.5, fill: 0.7 },
    dusk: '#e0708a', sunDir: [0.36, 0.42, -0.84], fog: [0.0085, 0.18], fogSun: 0.75, moonlit: true,
    body: { dir: [0.36, 0.42, -0.84], size: 0.0001, a: '#fff4dc', b: '#d9d2c4' },
    stars: 1, band: 0.4, meteors: 0.4, clouds: 0.2, aurora: 0,
    grade: { lift: [0.006, 0.003, 0.010], gain: [1.02, 0.99, 0.98], sat: 1.05, con: 1.04 }, landmark: 'citadel', shade: [0.4, 0],
  },
  // Black rock and fire. The sky is ash, lit from below by the lava: copper bellies, dark backs, never black; there is no day and no night, and the Gate is the only sun.
  pyra: {
    day: { top: '#1e1319', horizon: '#6e2d17', sun: '#e2d6ff', power: 1.8, fill: 2.35 },
    night: { top: '#1e1319', horizon: '#6e2d17', sun: '#e2d6ff', power: 1.8, fill: 2.35 }, skySun: '#2a0f08', ambient: '#8d8794', below: '#b0653c',
    dusk: '#4a1a12', sunDir: [0.5, 0.34, -0.8], fog: [0.0088, 0.12], fogSun: 0.5, moonlit: true,
    body: { dir: [0.6, -0.8, 0.1], size: 0.001, a: '#1a0a2a', b: '#1a0a2a' },
    stars: 0.04, band: 0, meteors: 0, clouds: 0.8, aurora: 0, sunSize: 1, smoke: 1,
    grade: { lift: [0.010, 0.007, 0.008], gain: [1.05, 0.99, 0.97], sat: 1.0, con: 1.05 }, landmark: 'volcano', shade: [0.2, 0],
  },
};
const lookOf = planet => LOOKS[(planet && planet.id) || 'haven'] || LOOKS.haven;

// ---------- Fog ----------
// Distance fog that thickens near the ground and glows around the sun. The shared arrays below are handed to
// every built-in material by reference, so one write per frame reaches all of them.
// uCloud: how far the clouds have drifted (x, z in metres), how dark their shadow is, how much light falls in flecks through leaves.
const FOGU = { wash: new Float32Array([0, 0, 0, 0]), cloud: new Float32Array([0, 0, 0, 0]), a: new Float32Array([0.008, 0.12, 0.6, 0]), sunDir: new Float32Array([0, 0.5, -1]), sunCol: new Float32Array([1, 0.8, 0.5]) };
(function patchFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogRay;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogRay = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying float vFogDepth; varying vec3 vFogRay;
    uniform vec4 uFogA; uniform vec3 uFogSunDir; uniform vec3 uFogSunCol;
  #endif`;
  C.fog_fragment = `#ifdef USE_FOG
    float fogD = length( vFogRay );
    float fogY = max( 0.0, cameraPosition.y + vFogRay.y );
    float fogK = uFogA.x * ( 0.55 + 0.9 * exp( - fogY * uFogA.y ) );
    float fogFactor = 1.0 - exp( - pow( max( 0.0, fogD - fogNear ) * fogK, 1.25 ) );
    float fogS = pow( max( dot( vFogRay / max( fogD, 0.001 ), uFogSunDir ), 0.0 ), 7.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + uFogSunCol * fogS * uFogA.z, fogFactor );
  #endif`;
  // Shadows of clouds wander over the land, and under big trees the sun arrives in flecks: only the sun itself, never the light of the sky.
  const sun = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  if (!C.lights_fragment_begin.includes(sun)) throw new Error('light code of three.js has changed');
  C.lights_pars_begin = `uniform vec4 uCloud;
    float cloudShade(vec3 w) { vec2 p = (w.xz + uCloud.xy) * 0.062; float a = sin(p.x + 1.7 * sin(p.y * 0.71)) * cos(p.y * 0.93 + 1.3 * sin(p.x * 0.57)); a += 0.42 * sin(p.x * 2.3 + p.y * 1.9 + a * 2.0) + 0.2 * sin(p.y * 5.1 - p.x * 4.3 + a * 3.0); float s = 1.0 - uCloud.z * smoothstep(-0.05, 0.75, a);
      if (uCloud.w > 0.0) { vec2 q = w.xz * 1.15 + 0.05 * uCloud.xy; float b = sin(q.x + 1.9 * sin(q.y * 0.83)) * cos(q.y * 1.07 + 1.6 * sin(q.x * 0.69)) + 0.5 * sin(q.x * 2.7 - q.y * 2.2 + 0.04 * uCloud.x); s *= 1.0 - uCloud.w * (1.0 - smoothstep(-0.35, 0.45, b)); }
      return s; }\n` + C.lights_pars_begin;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(sun, '#ifndef NO_CLOUD\n if (uCloud.z + uCloud.w > 0.0) directLight.color *= cloudShade( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );\n#endif\n' + sun);
  // Flat washes (Verdant, js/paint.js): what is not a figure loses the small pattern of its pictures and its relief, and tells the last pass so (alpha 0).
  const flat = '#if !defined( USE_SKINNING ) && !defined( FIGURE )\n';
  const put = (chunk, a, b) => { if (!C[chunk].includes(a)) throw new Error('shader code of three.js has changed: ' + chunk); C[chunk] = C[chunk].replace(a, b); };
  C.map_pars_fragment += '\nuniform vec4 uWash;'; // x: how flat, y: how much coarser the pictures are, z: how wet, w: 1 while the last pass wants to know what is a figure
  put('map_fragment', 'vec4 sampledDiffuseColor = texture2D( map, vUv );', `vec4 sampledDiffuseColor = texture2D( map, vUv );\n ${flat} if ( uWash.x > 0.0 ) sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, texture2D( map, vUv, uWash.y ).rgb, uWash.x );\n#endif`);
  put('normal_fragment_maps', 'mapN.xy *= normalScale;', `mapN.xy *= normalScale;\n ${flat} mapN.xy *= 1.0 - uWash.x;\n#endif`);
  put('roughnessmap_fragment', 'float roughnessFactor = roughness;', 'float roughnessFactor = roughness;'); C.roughnessmap_fragment += `\n ${flat} roughnessFactor = mix( roughnessFactor, 1.0, uWash.x );\n#endif`;
  C.normal_fragment_maps += `\n#if defined( STANDARD ) && defined( USE_FOG )\n if ( uWash.z > 0.0 ) { // rain: what looks up is dark and shines, what hangs over stays dry
    vec3 wp = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; float wu = inverseTransformDirection( normal, viewMatrix ).y, wn = 0.5 + 0.5 * sin( wp.x * 0.9 + 1.7 * sin( wp.z * 0.7 ) ) * cos( wp.z * 1.1 + 1.3 * sin( wp.x * 0.6 ) ), ww = uWash.z * smoothstep( -0.35, 0.75, wu ) * ( 0.55 + 0.45 * wn );
    roughnessFactor = mix( roughnessFactor, 0.24, 0.8 * ww ); diffuseColor.rgb *= 1.0 - 0.42 * ww; }\n#endif`;
  put('output_fragment', 'diffuseColor.a = 1.0;', `diffuseColor.a = 1.0;\n ${flat} #ifdef USE_FOG\n diffuseColor.a = 1.0 - uWash.w;\n #endif\n#endif`);
  for (const k in THREE.ShaderLib) {
    const u = THREE.ShaderLib[k].uniforms;
    if (u) { u.uCloud = { value: FOGU.cloud }; u.uWash = { value: FOGU.wash }; }
    if (!u || !u.fogColor) continue;
    u.uFogA = { value: FOGU.a };
    u.uFogSunDir = { value: FOGU.sunDir };
    u.uFogSunCol = { value: FOGU.sunCol };
  }
})();

// ---------- See-through scenery ----------
// Trees and walls between the camera and the hero dissolve in a soft circle, so the low camera never loses you.
const OCCLUDE = { uHole: { value: new THREE.Vector4(0.5, 0.5, 0, 1) }, uHoleRes: { value: new THREE.Vector2(1, 1) } };
function patchOccluder(material, wide = false) { // wide: long thin things like the wing of a wreck; they leave the whole middle of the picture free, but never in a film
  if (material.userData.occluder || !material.isMeshStandardMaterial) return;
  material.userData.occluder = true;
  const before = material.onBeforeCompile, key = material.customProgramCacheKey;
  const baseKey = key.call(material);
  material.onBeforeCompile = function (shader, r) {
    before.call(this, shader, r);
    Object.assign(shader.uniforms, OCCLUDE);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec4 uHole; uniform vec2 uHoleRes;
      void main() {
        if (vViewPosition.z < uHole.z${wide ? ' * uHole.w' : ''}) {
          vec2 hq = gl_FragCoord.xy / uHoleRes - uHole.xy; hq.x *= uHoleRes.x / uHoleRes.y; hq.y *= 0.8;
          float hn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (hn > ${wide ? 'smoothstep(0.2, 0.55, length(hq)) * 0.9 + 0.03' : 'smoothstep(0.06, 0.2, length(hq)) + 0.06'}) discard;
        }`);
  };
  material.customProgramCacheKey = () => (wide ? 'occw' : 'occ') + baseKey;
  material.needsUpdate = true;
}
function updateOccluder() {
  LEAF.uLeafNear.value = G.cine || G.title ? 6 : 1.9; // no tree may stand in front of a scene
  const p = R.hero ? R.hero.position : null;
  const size = R.renderer.getDrawingBufferSize(tmpSize);
  OCCLUDE.uHoleRes.value.copy(size);
  if (!p || G.title || firstPerson() || !R.hero.visible || G.planet && G.planet.id === 'verdant' && G.player.lift > 1.5) { OCCLUDE.uHole.value.z = 0; return; }
  tmpV.set(p.x, p.y + 1.1 + hillAt(p.x, p.z), p.z).applyMatrix4(R.camera.matrixWorldInverse);
  const depth = -tmpV.z;
  tmpV.applyMatrix4(R.camera.projectionMatrix);
  OCCLUDE.uHole.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, Math.max(0, depth - 1.1), G.cine ? 0 : 1);
}
const tmpSize = new THREE.Vector2();

const LEAF = { uLeafNear: { value: 1.9 }, uTreeFar: { value: 1 }, uLeafSky: { value: new THREE.Color(0) }, uLeafSun: { value: new THREE.Color(0) }, uLeafDir: { value: new THREE.Vector3(0, 1, 0) } };
function leafLight(sh) {
  Object.assign(sh.uniforms, LEAF);
  // No two plants are the same green: some older and yellower, some darker, and the crown is lighter on its sunny side.
  sh.vertexShader = 'varying float vLeafV;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vLeafV = 0.5;
    #ifdef USE_INSTANCING
      vLeafV = fract(sin(dot(floor(instanceMatrix[3].xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453) * 0.75 + 0.25 * fract(sin(dot(floor(position * 2.2), vec3(12.9, 78.2, 37.7))) * 437.58);
    #endif`);
  sh.fragmentShader = 'uniform float uLeafNear; uniform vec3 uLeafSky, uLeafSun, uLeafDir; varying float vLeafV;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb *= mix(vec3(0.74, 0.86, 0.8), vec3(1.3, 1.08, 0.78), vLeafV);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 lv = -normalize(vViewPosition); lv = (vec4(lv, 0.0) * viewMatrix).xyz; float bk = pow(max(dot(lv, uLeafDir), 0.0), 3.0);
      totalEmissiveRadiance += diffuseColor.rgb * (uLeafSky + uLeafSun * bk) * vec3(1.05, 1.0, 0.7); }`);
}

// ---------- Sky ----------

// The black sun of Nocturne: a disc that is darker than the night, a thin burning edge, and slow black rays in a pale crown of light. p: where to look, in radii.
const BLACK_SUN = `
    vec4 blackSun(vec2 p, float t) {
      float r = length(p), a = atan(p.y, p.x), w = 0.5 + 0.5 * sin(a * 5.0 + 1.3 * sin(a * 3.0 - t * 0.05) + t * 0.03), f = 0.5 + 0.5 * sin(a * 23.0 + 3.0 * sin(a * 7.0 + t * 0.11) - r * 5.0 + t * 0.21), out_ = smoothstep(0.985, 1.01, r);
      float rim = exp(-pow((r - 1.012) / 0.020, 2.0)) * (0.9 + 0.5 * w), hot = out_ * exp(-(r - 1.0) * (15.0 - 9.0 * w)) * (0.30 + 0.40 * f * w), ray = smoothstep(0.80, 0.995, 0.5 + 0.5 * sin(a * 7.0 + 0.9 * sin(a * 2.0 + t * 0.02) - t * 0.017)) * smoothstep(1.02, 1.25, r);
      float crown = out_ * (0.20 * exp(-(r - 1.0) * 0.95) + 0.055 * exp(-(r - 1.0) * 0.22)) * (0.82 + 0.18 * f) * (1.0 - 0.93 * ray);
      return vec4(vec3(1.0, 0.955, 0.87) * (rim * 2.6 + hot + crown), 1.0 - out_);
    }`;
const SKY_SHADER = {
  vertex: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragment: `
    uniform vec3 top, horizon, sunColor, sunDir;
    uniform float night, time, cover, uMask, sunSize, starAmt, bandAmt, auroraAmt, meteorAmt, smokeAmt, moonlit, behind;
    uniform vec4 hole, bodyA, bodyB;            // direction, angular radius
    uniform vec3 bodyA1, bodyA2, bodyB1, bodyB2, ringCol, ringN;
    uniform float ringAmt;
    varying vec3 vDir;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return v; }

    float puff(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= 0.5; } return v; }
    // A lit planet: shaded sphere with cloud bands, soft limb and an optional ring. Returns colour and coverage.
    vec4 planet(vec3 d, vec4 body, vec3 c1, vec3 c2, float rings, float haze) {
      vec3 C = body.xyz; float rho = body.w;
      float b = dot(d, C), disc = b * b - (1.0 - rho * rho);
      vec3 L = normalize(vec3(sunDir.x * 1.2, sunDir.y + 0.35, 0.35));
      vec4 res = vec4(0.0);
      float ts = 1e5;
      float edge = smoothstep(-0.0009, 0.0009, disc);
      if (disc > -0.0009) {
        ts = b - sqrt(max(disc, 0.0));
        vec3 n = (d * ts - C) / rho;
        float lat = dot(n, ringN), lon = dot(n, normalize(cross(ringN, vec3(0.0, 0.0, 1.0))));
        float w = fbm(vec2(lon * 2.2 + time * 0.002, lat * 7.0)) - 0.5;
        float bands = fbm(vec2(lat * 9.0 + w * 1.8, 3.7 + lon * 0.4));
        vec3 col = mix(c2, c1, smoothstep(0.25, 0.75, bands));
        float lit = smoothstep(-0.25, 0.85, dot(n, L));
        float rim = pow(1.0 - max(0.0, -dot(n, d)), 3.0);
        col = col * (0.05 + 1.05 * lit) + mix(c1, horizon, 0.5) * rim * lit * 0.8;
        res = vec4(col, edge);
      }
      if (rings > 0.0) {
        float dn = dot(d, ringN);
        float tr = dot(C, ringN) / (abs(dn) < 1e-4 ? 1e-4 : dn);
        vec3 rp = d * tr - C;
        float r = length(rp) / rho;
        if (tr > 0.0 && r > 1.25 && r < 2.35) {
          float g = 0.35 + 0.65 * noise(vec2(r * 26.0, 1.5));
          g *= smoothstep(1.25, 1.36, r) * smoothstep(2.35, 2.1, r) * (1.0 - 0.85 * smoothstep(0.03, 0.0, abs(r - 1.86)));
          float shade = 1.0 - 0.8 * smoothstep(1.05, 0.9, length(rp - L * dot(rp, L)) / rho) * step(dot(rp, L), 0.0);
          float a = g * rings * 0.75;
          if (tr < ts || res.a < 0.5) { res.rgb = mix(res.rgb * res.a, ringCol * shade, a) ; res.a = max(res.a, a); if (res.a > 0.001 && edge < 0.5) res.rgb = ringCol * shade; }
        }
      }
      res.rgb = mix(res.rgb, horizon, haze);
      return res;
    }

    ${BLACK_SUN}
    void main() {
      vec3 d = normalize(vDir);
      float h = d.y;
      float sd = max(dot(d, sunDir), 0.0);
      float disc = smoothstep(1.0 - 0.00035 * sunSize * sunSize, 1.0 - 0.00018 * sunSize * sunSize, sd) * (1.0 - moonlit) * (behind > 0.0 ? 1.0 - smoothstep(0.55, 0.8, night) : 1.0 - night);
      vec2 cuv = d.xz / (max(h, 0.0) + 0.16) * 1.3 + vec2(time * 0.006, time * 0.0025);
      float n = h > -0.02 ? fbm(cuv + fbm(cuv * 0.7) * 0.6) : 0.0;
      float c = smoothstep(0.66 - cover * 0.34, 0.95 - cover * 0.2, n) * smoothstep(0.0, 0.14, h) * (hole.w > 0.0 ? 0.0 : 1.0);
      vec4 pa = planet(d, bodyA, bodyA1, bodyA2, ringAmt, 0.16 + 0.34 * (1.0 - night) * (1.0 - moonlit));
      if (uMask > 0.5) {
        // Light source for the sun shafts: the disc and its halo, hidden by clouds and planets.
        float m = (hole.w > 0.0 ? 0.0 : 1.0) * (disc * 5.0 + pow(sd, 90.0 / sunSize) * 0.9 * (1.0 - night * 0.6)) * (1.0 - c * 0.7) * smoothstep(-0.02, 0.03, h);
        gl_FragColor = vec4(sunColor * disc * 1.6 * (1.0 - c), 1.0 + m);
        return;
      }
      vec3 col = mix(horizon, top, pow(clamp(h * 1.15, 0.0, 1.0), 0.48));
      // Glow of the sun low in the haze.
      float az = pow(max(dot(normalize(d.xz + 1e-4), normalize(sunDir.xz)), 0.0), 3.0);
      float there = 1.0 - step(0.0001, hole.w); // on the first Nocturne nothing shines up there
      col += sunColor * az * exp(-max(h, 0.0) * 6.0) * 0.22 * (1.0 - night * 0.7) * there;
      col += sunColor * (pow(sd, 9.0) * 0.22 + pow(sd, 60.0) * 0.5) * (1.0 - night * 0.6) * there;

      float up = smoothstep(0.0, 0.16, h);
      float dark = max(night, moonlit);
      if (behind > 0.0) { // Kesh: the convoy runs from the night, and it is always there, a blue wall behind you
        float wall = smoothstep(0.10, 0.95, -dot(d, vec3(0.96, 0.0, -0.24)) - 0.18 + 0.10 * h) * behind * (1.0 - night);
        col = mix(col, mix(vec3(0.085, 0.075, 0.20), vec3(0.018, 0.026, 0.085), smoothstep(0.0, 0.5, h)), wall); dark = max(dark, wall * wall * 0.9);
      }
      if (dark > 0.02 && h > 0.0) {
        // Stars in cube cells, some of them twinkling, and a dusty band across the sky.
        vec3 sp = d * 130.0; vec3 id = floor(sp); vec3 f = fract(sp) - 0.5;
        float s = hash3(id);
        float tw = 0.65 + 0.35 * sin(time * (1.0 + s * 4.0) + s * 90.0);
        float st = step(0.965, s) * smoothstep(0.32, 0.0, length(f - (vec3(hash3(id + 7.0), hash3(id + 13.0), hash3(id + 19.0)) - 0.5) * 0.5));
        float hl = length(d - hole.xyz); if (hole.w > 0.0) { st *= smoothstep(hole.w * 1.0, hole.w * 3.2, hl); }
        col += mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.85, 0.7), fract(s * 77.0)) * st * tw * (0.5 + 3.0 * fract(s * 531.0)) * starAmt * dark * up;
        float bd = dot(d, normalize(vec3(0.55, 0.5, 0.62)));
        float bn = fbm(d.xz * 5.0 + d.y * 3.0);
        float band = exp(-bd * bd * 22.0) * bn;
        col += (mix(vec3(0.16, 0.2, 0.42), vec3(0.5, 0.28, 0.5), bn) * band * 0.75 + vec3(0.5, 0.45, 0.4) * pow(band, 3.0) * 1.2) * bandAmt * there * dark * up;
      }
      if (auroraAmt > 0.0 && h > 0.02) {
        // Curtains of light that sway slowly.
        float amt = auroraAmt * (0.16 + 0.84 * dark);
        vec2 q = d.xz / (h + 0.28);
        for (int i = 0; i < 3; i++) {
          float fi = float(i);
          float path = q.y * 0.9 + sin(q.x * 1.3 + time * 0.09 + fi * 2.1) * 0.45 + (fbm(q * 0.9 + time * 0.03 + fi * 9.0) - 0.5) * 1.6 + 1.1 + fi * 0.75;
          float curtain = exp(-abs(path) * 5.0) * smoothstep(-0.12, 0.05, path + 0.06);
          float rays = 0.55 + 0.45 * noise(vec2(q.x * 16.0 + fi * 31.0, time * 0.5));
          col += mix(vec3(0.1, 1.0, 0.55), vec3(0.45, 0.25, 1.0), smoothstep(0.12, 0.6, h + fi * 0.08)) * curtain * rays * amt * 0.75 * up;
        }
      }
      vec4 pb = planet(d, bodyB, bodyB1, bodyB2, 0.0, 0.18 + 0.36 * (1.0 - dark));
      pa.a *= there; pb.a *= there;
      float sink = smoothstep(-0.03, 0.12, h);
      col = mix(col, max(pb.rgb, col * 0.9), pb.a * sink);
      col = mix(col, max(pa.rgb, col * 0.62), pa.a * sink);
      if (behind > 0.0) col = mix(col, mix(vec3(2.1, 1.45, 0.6), vec3(2.8, 0.8, 0.2), smoothstep(0.05, 0.5, night)), disc * smoothstep(-0.012, 0.004, h)); else col += sunColor * disc * 9.0;
      if (meteorAmt > 0.0 && h > 0.03) {
        // Falling stars: every world of Starfall lives under them.
        for (int i = 0; i < 4; i++) {
          float fi = float(i), T = time * 0.16 + fi * 0.37, k = fract(T), id2 = floor(T) + fi * 17.0;
          vec3 a0 = normalize(vec3(hash(vec2(id2, 1.0)) * 2.0 - 1.0, 0.45 + 0.4 * hash(vec2(id2, 2.0)), -1.0));
          vec3 dv = normalize(vec3(-0.75 + 0.4 * hash(vec2(id2, 3.0)), -0.5, 0.0));
          float go = k * 5.0; if (go > 1.0) continue;
          vec3 hd = normalize(a0 + dv * go * 0.55), tl = normalize(a0 + dv * max(0.0, go - 0.3) * 0.55);
          vec3 seg = hd - tl; float u = clamp(dot(d - tl, seg) / max(dot(seg, seg), 1e-5), 0.0, 1.0);
          float dd = length(d - tl - seg * u);
          col += vec3(0.75, 0.9, 1.0) * smoothstep(0.0032, 0.0, dd) * u * u * 5.0 * sin(go * 3.14159) * meteorAmt * (0.25 + 0.75 * dark);
        }
      }
      if (h > 0.0) {
        float lum = 1.0 - dark * 0.86;
        vec3 lit = mix(vec3(1.0, 0.97, 0.94), horizon, 0.45) * lum;
        vec3 edgeLit = sunColor * pow(sd, 5.0) * (1.0 - smoothstep(0.55, 0.95, n)) * 1.4 * (1.0 - night * 0.75);
        float body = 0.0; if (c > 0.003) { vec2 to = normalize(sunDir.xz + 1e-4) * 0.16; body = puff(cuv * 1.7) - puff((cuv + to) * 1.7); } // less cloud towards the sun = this side is lit
        float form = clamp(0.5 + body * 3.4, 0.0, 1.0);
        vec3 cloud = lit * (0.36 + 0.5 * smoothstep(1.0, 0.45, n)) * mix(vec3(0.58, 0.64, 0.78), vec3(1.16, 1.1, 1.02), form) + edgeLit * (0.6 + 0.8 * form) + sunColor * 0.16 * form * lum * smoothstep(0.1, 0.5, c);
        vec3 smoke = vec3(0.0); if (smokeAmt > 0.0) { // where the ash is thinner towards the horizon, the fire below reaches it
          vec2 away = normalize(d.xz + 1e-4) * 0.24; float under = clamp(0.32 + (puff(cuv * 1.35) - puff((cuv + away) * 1.35)) * 4.4, 0.0, 1.0), low = exp(-h * 2.6);
          smoke = mix(vec3(0.040, 0.026, 0.034), horizon * (0.9 + 2.3 * under), clamp(low * (0.18 + 0.95 * under) + 0.16 * under, 0.0, 1.0)); }
        col = mix(col, mix(cloud, smoke, smokeAmt), c * mix(0.82, 0.92, smokeAmt));
      } else col = mix(col, horizon * 0.72, smoothstep(0.0, -0.35, h));
      if (hole.w > 0.0) { vec3 e1 = normalize(cross(hole.xyz, vec3(0.0, 1.0, 0.0))), e2 = cross(e1, hole.xyz); float z = dot(d, hole.xyz); vec4 b = blackSun(z > 0.05 ? vec2(dot(d, e1), dot(d, e2)) / z / hole.w : vec2(40.0), time); col = mix(col, vec3(0.0), b.a) + b.rgb * smoothstep(-0.02, 0.05, h); }
      gl_FragColor = vec4(max(col, 0.0), 1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`,
};

function buildSky() {
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), col = c => ({ value: new THREE.Color(c) }), num = v => ({ value: v });
  R.skyUniforms = {
    top: col('#4a8ad8'), horizon: col('#bfe3ff'), sunColor: col('#fff2d8'), sunDir: v3(0.6, 0.4, -0.7),
    night: num(0), time: num(0), cover: num(0.5), uMask: num(0), sunSize: num(1), starAmt: num(1), bandAmt: num(1), auroraAmt: num(0),
    meteorAmt: num(0), smokeAmt: num(0), moonlit: num(0), behind: num(0), bodyA: { value: new THREE.Vector4(0, 1, 0, 0.1) }, bodyB: { value: new THREE.Vector4(0, 1, 0, 0.001) },
    bodyA1: col('#fff'), bodyA2: col('#888'), hole: { value: new THREE.Vector4(0, -1, 0, 0) }, bodyB1: col('#fff'), bodyB2: col('#888'), ringCol: col('#fff'), ringN: v3(0.3, 0.9, 0.2), ringAmt: num(0),
  };
  R.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({ uniforms: R.skyUniforms, vertexShader: SKY_SHADER.vertex,
    fragmentShader: SKY_SHADER.fragment, side: THREE.BackSide, depthWrite: false, fog: false }));
  R.sky.renderOrder = 2; // last of the solid things: only where nothing covers it
  R.sky.frustumCulled = false;
  R.scene.add(R.sky);
}

// Called when a planet is loaded: everything in the sky that does not change with the time of day.
function applyLook(planet) {
  const L = lookOf(planet), u = R.skyUniforms;
  const setBody = (slot, b) => {
    const v = u[slot].value;
    if (!b) { v.set(0, -1, 0, 0.0001); return; }
    tmpV.set(...b.dir).normalize();
    v.set(tmpV.x, tmpV.y, tmpV.z, b.size);
    u[slot + '1'].value.set(b.a); u[slot + '2'].value.set(b.b);
  };
  setBody('bodyA', L.body);
  setBody('bodyB', L.body2);
  u.ringAmt.value = L.body && L.body.ring ? 1 : 0;
  if (L.body && L.body.ring) u.ringCol.value.set(L.body.ring);
  u.ringN.value.set(...((L.body && L.body.tilt) || [0.2, 0.95, 0.2])).normalize();
  u.cover.value = L.clouds; u.sunSize.value = L.sunSize || 1; u.starAmt.value = L.stars; u.bandAmt.value = L.band;
  u.auroraAmt.value = L.aurora; u.meteorAmt.value = L.meteors; u.smokeAmt.value = L.smoke || 0; u.moonlit.value = L.moonlit ? 1 : 0; u.behind.value = L.behind || 0;
  FOGU.a[1] = L.fog[1];
  R.renderer.toneMappingExposure = L.exp || 0.92;
  if (POST.comp) {
    const c = POST.comp.uniforms, g = L.grade;
    c.lift.value.set(...g.lift); c.gain.value.set(...g.gain); c.saturation.value = g.sat; c.contrast.value = g.con;
  }
}

const lookA = new THREE.Color(), lookB = new THREE.Color(), lookC = new THREE.Color();

// Sky, fog and light for this moment. px, pz: where the hero stands (metres).
function updateLook(dt, px, pz, theme) {
  LAVA_TIME.value += dt || 0;
  const L = lookOf(G.planet), night = nightAmount(), k = 1 - Math.pow(0.2, dt || 0.016);
  const dusk = L.moonlit ? 0 : clamp(1 - Math.abs(night - 0.45) / 0.45, 0, 1);
  // Horizon: the planet's own colour, tinted a little by the sector you are in.
  lookA.set(L.day.horizon).lerp(lookC.set(theme.fog), 0.22).lerp(lookC.set(L.night.horizon), night).lerp(lookC.set(L.dusk), dusk * 0.55);
  R.skyColor.lerp(lookA, R.lookFresh ? 1 : k);
  lookA.set(L.day.top).lerp(lookC.set(L.night.top), night);
  R.skyTop.lerp(lookA, R.lookFresh ? 1 : k);
  R.lookFresh = false;

  const u = R.skyUniforms;
  u.top.value.copy(R.skyTop); u.horizon.value.copy(R.skyColor); u.night.value = L.moonlit ? 0 : night; u.time.value = GFX.clock;
  lookB.set(L.day.sun).lerp(lookC.set(L.dusk), dusk * 0.7);
  u.sunColor.value.copy(lookB); if (L.skySun) u.sunColor.value.set(L.skySun);
  // The sun sinks at dusk; at night the light comes from the big moon side instead.
  tmpV.set(L.sunDir[0], L.sink ? L.sunDir[1] * (1 - L.sink * night) : L.sunDir[1] * (1 - 0.72 * dusk) - (night > 0.5 && !L.moonlit ? 0.25 : 0) * night, L.sunDir[2]).normalize();
  u.sunDir.value.copy(tmpV);
  FOGU.sunDir.set([tmpV.x, tmpV.y, tmpV.z]);
  const fs = L.fogSun * (1 - night * 0.75);
  { const c = L.skySun ? u.sunColor.value : lookB; FOGU.sunCol.set([c.r * 0.55, c.g * 0.55, c.b * 0.55]); }
  // Clear air around the hero, and much clearer while something big and important is trying to kill you.
  R.clearAir = (R.clearAir || 0) + ((G.enemies.some(e => e.storyBoss && !e.dead) ? 1 : 0) - (R.clearAir || 0)) * Math.min(1, (dt || 0.016) * 0.8);
  FOGU.a[0] = L.fog[0] * (1 + 0.25 * night) * (1 - 0.6 * R.clearAir); FOGU.a[2] = fs * (1 - 0.4 * R.clearAir);
  R.scene.fog.near = 7 + 22 * R.clearAir;
  R.scene.background.copy(R.skyColor);
  if (G.clearNight) { R.scene.fog.near = 60; R.scene.fog.far = 420; }
  R.scene.fog.color.copy(R.skyColor);
  R.sky.position.copy(R.camera.position);

  // Key light. After sunset it becomes moonlight from the same side, higher up.
  const P = L.day.power * (1 - night) + L.night.power * night;
  lookB.lerp(lookC.set(L.night.sun), night);
  R.sun.color.copy(lookB);
  R.sun.intensity = P * 1.14 * (1 - 0.25 * dusk) + (R.lightning || 0); // a stronger sun and less fill than before: things get a lit side and a shaded side
  { const q = L.shade || [0, 0], k = G.flight || G.title ? 0 : 1; FOGU.cloud[0] += (dt || 0) * 1.7; FOGU.cloud[1] += (dt || 0) * 0.9; FOGU.cloud[2] = q[0] * k * (1 - 0.6 * night); FOGU.cloud[3] = q[1] * k * (1 - 0.8 * night) * (LAND.dark > 0.5 ? 0 : 1); }
  tmpV.set(L.sunDir[0], Math.max(0.3, L.sunDir[1] * (1 - 0.45 * dusk) + 0.22 * night), L.sunDir[2]).normalize();
  const lift = hillAt(px, pz);
  R.sun.target.position.set(px, lift, pz);
  R.sun.position.set(px + tmpV.x * 60, lift + tmpV.y * 60, pz + tmpV.z * 60);
  // Fill from the camera side and from the sky, so shaded faces keep their colour.
  const F = L.day.fill * (1 - night) + L.night.fill * night;
  R.hemi.intensity = 1.52 * F;
  // Leaves let light through: a share of the sky, and a glow when the sun is behind them.
  LEAF.uLeafSky.value.copy(R.skyColor).lerp(lookC.set('#ffffff'), 0.4).multiplyScalar(0.85 * F);
  LEAF.uLeafSun.value.copy(R.sun.color).multiplyScalar(0.34 * P);
  LEAF.uLeafDir.value.set(FOGU.sunDir[0], FOGU.sunDir[1], FOGU.sunDir[2]);
  // The shade is lit by the sky above, not by the glow at the horizon: warm sun, cooler shadows.
  { const lum = c => c.r * 0.3 + c.g * 0.6 + c.b * 0.1; lookC.copy(R.skyTop); lookC.multiplyScalar(lum(R.skyColor) / Math.max(0.01, lum(lookC))); R.hemi.color.copy(R.skyColor).lerp(lookC, 0.38).lerp(lookC.set('#ffffff'), 0.35); if (L.ambient) R.hemi.color.set(L.ambient); }
  R.hemi.groundColor.set(theme.ground).lerp(lookC.set('#8a8070'), 0.65).multiplyScalar(1.5); if (L.below) R.hemi.groundColor.set(L.below).multiplyScalar(1.35); // light thrown back by the ground: no black undersides
  if (R.rim) {
    const y = R.cam.yaw;
    R.rim.intensity = 0.78 * F;
    R.rim.color.copy(R.skyTop).lerp(lookC.set('#ffffff'), 0.6);
    R.rim.position.set(px - Math.cos(y) * 12 + 6, 9, pz - Math.sin(y) * 12);
    R.rim.target.position.set(px, 1, pz);
  }
  R.lantern.intensity = 1.5 * night;
  R.lantern.position.set(px, 2.6, pz);
}

// ---------- Landmarks ----------
// One giant thing per world, far beyond the edge of the map, straight ahead of the default view.

function mergeAll(list) {
  const g = THREE.BufferGeometryUtils.mergeBufferGeometries(list.map(x => {
    const n = x.index ? x.toNonIndexed() : x;
    for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    return n;
  }));
  return track(g);
}
function placed(g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  return g.applyMatrix4(dummy.matrix);
}

const LANDMARKS = {
  // An Ancient gate, half buried, one side broken off and still floating.
  ring(add, rnd) {
    const stone = [], light = [];
    const RR = 46, N = 34;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, gone = i > 3 && i < 9;
      if (gone && rnd() < 0.55) continue;
      const push = gone ? 5 + rnd() * 9 : 0, x = Math.cos(a) * (RR + push), y = Math.sin(a) * (RR + push) + (gone ? rnd() * 5 : 0);
      const tw = gone ? rnd() - 0.5 : 0;
      stone.push(placed(sculpt(new THREE.BoxGeometry(8.6, 9.2, 7, 2, 2, 2), 0.1, 2, i), x, y, 0, tw, tw, a, gone ? 0.8 : 1));
      if (!gone) light.push(placed(new THREE.BoxGeometry(0.7, 6.6, 7.6), Math.cos(a) * (RR - 4.4), Math.sin(a) * (RR - 4.4), 0, 0, 0, a));
    }
    add(mergeAll(stone), mat('#8d8478', { tex: 'stone', rough: 0.95 }), -30, 26, -150, 0.35, 0.12);
    add(mergeAll(light), neon('#7fefff'), -30, 26, -150, 0.35, 0.12);
  },
  worldtree(add, rnd) {
    const wood = [], crown = [], pods = [];
    const tree = (x, z, h, s) => {
      wood.push(placed(sculpt(new THREE.CylinderGeometry(2.6 * s, 7.5 * s, h, 14, 8), 0.12, 3, x), x, h / 2, z, 0, 0, (rnd() - 0.5) * 0.08));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; wood.push(placed(new THREE.CylinderGeometry(0.5 * s, 2.2 * s, h * 0.42, 6), x + Math.cos(a) * 7 * s, h * 0.86, z + Math.sin(a) * 7 * s, Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8)); }
      for (let i = 0; i < 13; i++) { const a = rnd() * TAU, r = (6 + rnd() * 20) * s; crown.push(placed(sculpt(new THREE.IcosahedronGeometry(1, 2), 0.2, 1.8, i), x + Math.cos(a) * r, h * (0.94 + rnd() * 0.2), z + Math.sin(a) * r * 0.7, 0, rnd() * 6, 0, 13 * s, 5.4 * s, 11 * s)); }
      for (let i = 0; i < 9; i++) { const a = rnd() * TAU, r = (6 + rnd() * 20) * s; pods.push(placed(new THREE.SphereGeometry(0.7 * s, 8, 6), x + Math.cos(a) * r, h * (0.62 + rnd() * 0.24), z + Math.sin(a) * r * 0.7, 0, 0, 0, 1, 1.7, 1)); }
    };
    tree(0, 0, 78, 1); tree(-62, -20, 50, 0.7); tree(54, -30, 56, 0.72); tree(98, 10, 38, 0.55);
    add(mergeAll(wood), mat('#4c4030', { tex: 'bark', rough: 0.95 }), -18, -4, -140, 0, 0);
    add(mergeAll(crown), mat('#3d6b34', { tex: 'leaf', rough: 0.9 }), -18, -4, -140, 0, 0);
    add(mergeAll(pods), neon('#ffd86a'), -18, -4, -140, 0, 0);
  },
  pyramid(add, rnd) {
    const st = [], gold = [];
    for (let i = 0; i < 11; i++) { const w = 104 - i * 9; st.push(placed(new THREE.BoxGeometry(w, 5.6, w), 0, i * 5.4, 0)); }
    st.push(placed(new THREE.BoxGeometry(15, 66, 15), 0, 28, 38, -0.62)); // the great stair
    for (const [x, z, h, t] of [[-78, 30, 62, 0.02], [76, 26, 54, -0.05], [-118, 8, 40, 0.3], [112, -6, 44, 0.04]]) {
      st.push(placed(new THREE.CylinderGeometry(3, 5.4, h, 4), x, h / 2 - 3, z, 0, 0.78, t));
      gold.push(placed(new THREE.ConeGeometry(4.3, 7, 4), x - Math.sin(t) * h * 0.98, h - 0.5, z, 0, 0.78, t));
    }
    gold.push(placed(new THREE.TorusGeometry(10, 1.1, 8, 40), 0, 76, 0));
    gold.push(placed(new THREE.SphereGeometry(4.4, 20, 14), 0, 76, 0));
    add(mergeAll(st), mat('#b98f5c', { tex: 'stone', rough: 0.95 }), 34, -4, -165, 0, 0.22);
    add(mergeAll(gold), neon('#ffc250'), 34, -4, -165, 0, 0.22);
  },
  citadel(add, rnd) {
    const st = [], win = [];
    for (let i = 0; i < 24; i++) {
      const r = Math.pow(rnd(), 0.8) * 46, a = rnd() * TAU, h = 176 * Math.exp(-r / 26) + 14 + rnd() * 14, w = 3.6 + h * 0.045;
      const x = Math.cos(a) * r * 1.35, z = Math.sin(a) * r * 0.4;
      st.push(placed(new THREE.CylinderGeometry(w * 0.62, w, h, 6), x, h / 2, z, 0, rnd()));
      st.push(placed(new THREE.ConeGeometry(w * 0.95, h * 0.34, 6), x, h * 1.16, z, 0, rnd()));
      for (let k = 0; k < h / 9; k++) if (rnd() < 0.62) win.push(placed(new THREE.BoxGeometry(0.75, 2.1, 0.5), x + (rnd() - 0.5) * w * 0.8, 6 + k * 8.5 + rnd() * 3, z + w * 0.86));
    }
    for (let i = 0; i < 9; i++) st.push(placed(sculpt(new THREE.IcosahedronGeometry(3 + rnd() * 4, 1), 0.35, 2, i), (rnd() - 0.5) * 130, 58 + rnd() * 52, (rnd() - 0.5) * 30, rnd(), rnd(), rnd(), 1, 1.7, 1));
    add(mergeAll(st), mat('#1d1828', { rough: 0.7 }), -26, -4, -140, 0, 0);
    add(mergeAll(win), neon('#ff4a6a'), -26, -4, -140, 0, 0);
  },
  volcano(add, rnd) {
    const g = new THREE.ConeGeometry(86, 78, 40, 18, true), pos = g.attributes.position, lava = [];
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), t = (y + 39) / 78, a = Math.atan2(pos.getZ(i), pos.getX(i));
      const flare = 0.55 + 0.45 * (1 - t) + (t > 0.86 ? (t - 0.86) * 2.6 : 0), n = 1 + 0.1 * Math.sin(a * 7 + t * 5) + 0.06 * Math.sin(a * 17);
      const r = Math.hypot(pos.getX(i), pos.getZ(i)) * flare * n + (t > 0.86 ? 11 : t * 9);
      pos.setXYZ(i, Math.cos(a) * r, Math.min(y, 31 + Math.sin(a * 5) * 2.4), Math.sin(a) * r);
    }
    g.computeVertexNormals();
    for (let k = 0; k < 7; k++) {
      let a = 0.5 + k * 0.36 + rnd() * 0.2, r = 17;
      for (let i = 0; i < 15; i++) {
        const t = i / 15, y = 30 - t * 60; r = 17 + t * 34 + t * t * 13; a += (rnd() - 0.5) * 0.09;
        lava.push(placed(new THREE.BoxGeometry(1.1 + (1 - t) * 2.2, 5.4, 1.4), Math.cos(a) * r, y, Math.sin(a) * r, -0.62, Math.PI / 2 - a, 0));
      }
    }
    lava.push(placed(new THREE.CylinderGeometry(15, 15, 1, 24), 0, 29.5, 0));
    add(mergeAll([g]), mat('#2c1d1a', { tex: 'stone', rough: 1 }), -34, 33, -160, 0, 0);
    add(mergeAll(lava), neon('#ff5a1a'), -34, 33, -160, 0, 0);
    const s = glow('#ff5a1a', 110, -34, 74, -158, null, 0.55); s.material.fog = false;
    R.world.add(s);
  },
};

function buildLandmark(planet) {
  const W = WORLD.width / PX;
  const make = LANDMARKS[lookOf(planet).landmark];
  if (!make) return;
  make((geometry, material, x, y, z, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(W / 2 + x, y, z);
    m.rotation.set(0, ry, rz);
    m.frustumCulled = false;
    m.userData.landmark = true;
    R.world.add(m);
  }, seededRandom(planet.id.length * 53 + 3));
}

// A craggy peak (unit size, base at y -0.5): ridges run down from the summit, broken up by noise.
function ridgedPeak(seed) {
  const A = 72, N = 20, pos = [], idx = [], rnd = seededRandom(seed * 97 + 3), ph = [0, 1, 2, 3].map(() => rnd() * TAU);
  const ridge = (a, r) => {
    const w = r * 1.3;
    let v = 1 - Math.abs(Math.sin(a * 2.5 + ph[0] + Math.sin(r * 5 + ph[1]) * 0.5));
    v += 0.5 * (1 - Math.abs(Math.sin(a * 6 + ph[2] + w * 3)));
    v += 0.25 * (1 - Math.abs(Math.sin(a * 13 + ph[3] - w * 9 + Math.sin(r * 17) * 0.6)));
    return v / 1.75;
  };
  for (let j = 0; j <= N; j++) for (let i = 0; i < A; i++) {
    const r = j / N, a = (i / A) * TAU, k = ridge(a, r);
    const y = Math.pow(1 - r, 1.35) * (0.62 + 0.38 * k * (0.4 + r)) + 0.16 * k * r * (1 - r) * 2 - 0.5;
    const rr = r * (0.82 + 0.3 * k);
    pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < A; i++) {
    const p = j * A + i, q = j * A + (i + 1) % A;
    idx.push(p, q, p + A, q, q + A, p + A);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The rock the hero stands on in the title: a jutting ledge above the trees.
function buildLedge(x, z, h) {
  const S = 20, n = 90, g = track(new THREE.PlaneGeometry(S, S, n, n));
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), pz = pos.getZ(i);
    const d = Math.hypot(px * 0.62 - 0.3 * Math.sin(pz), (pz - 2.4) * 0.52) + 0.35 * Math.sin(px * 1.7 + pz) + 0.2 * Math.sin(pz * 3.1 - px * 2);
    const top = h + 0.1 * Math.sin(px * 1.3) * Math.sin(pz * 1.7) * Math.min(1, Math.hypot(px, pz) / 2.5) + 0.05 * Math.sin(px * 7 + pz * 4) * Math.min(1, Math.hypot(px, pz) / 1.5);
    const k = clamp((d - 1.9) / 1.5, 0, 1);
    pos.setY(i, top - (h + 3) * Math.pow(k, 0.7) - 0.5 * k * Math.abs(Math.sin(px * 2.3 + pz * 1.9)));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat('#7d7266', { tex: 'stone', rough: 0.95 }));
  m.position.set(x, 0, z);
  m.castShadow = m.receiveShadow = true;
  R.world.add(m);
}
