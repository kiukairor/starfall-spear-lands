// The look of each world: sky, sun, fog, colour grade and a giant landmark on the horizon.
// Everything here is presentation only; the simulation never reads it.
// Loaded before the renderer starts, because it extends three.js' fog for every material.

// day / night: sky top, horizon and light. sun.dir points towards the sun (the default camera looks north, -z,
// so a negative z puts the sun ahead of you: long shadows towards the camera and lit edges on everything).
// body: the big planet or moon drawn by the sky shader. fog: [density, how much it hugs the ground].
const LOOKS = {
  // real: 1 = the sky, the mist, the film and the weather of js/mood.js (docs: the art bible of the dark fairy tale, table 1.3)
  // cloud: [shaded side, lit side], gap: how open the sky is under the edge of the clouds where the sun stands, front: where the storm stands
  // low: smoke over the ground on Fast, where the last pass has no mist
  // air: [mist, how quickly it ends with height, how torn it is], tone: [depth of the shadows, how cold they are, how quiet the colours are]
  haven: {
    real: 1, cloud: ['#232b36', '#a0a8b2'], gap: 0.95, front: [-0.75, 0, -0.66], broken: 1, air: [0.013, 0.34, 0.85], airLum: 0.62, tone: [0.16, 0.030, 0.98], shadeCol: '#1c3038', rain: 1, wet: 0.35, leaf: 0.6, bars: 0.82,
    haze: '#6f8196', fillSky: '#8ea6bf', fillLand: '#4a4a3c', nightSky: '#5f7fb8', lit: 4,
    grace: { clouds: 0.36, exp: 1.18, fill: 0.75, sat: 1.04 },
    day: { top: '#141c2c', horizon: '#8f6c54', sun: '#ffb878', power: 3.3, fill: 0.55 },
    night: { top: '#03060f', horizon: '#141e30', sun: '#8fb4ff', power: 1.0, fill: 0.52 },
    dusk: '#8f4a28', sunDir: [0.66, 0.16, -0.7], fog: [0.0078, 0.16], fogSun: 0.8, exp: 1.02,
    body: { dir: [-0.42, 0.12, -0.88], size: 0.30, a: '#6a5a66', b: '#1c1a2e', ring: '#8a7f8f', tilt: [0.32, 0.93, 0.2] },
    body2: { dir: [0.16, 0.40, -0.9], size: 0.055, a: '#b9b2a4', b: '#5c5750' },
    stars: 1, band: 0.7, meteors: 1, clouds: 0.62, aurora: 0,
    grade: { lift: [-0.006, 0.0, 0.012], gain: [1.03, 1.0, 0.96], sat: 0.96, con: 1.10 }, landmark: 'ring', shade: [0.75, 0],
  },
  glacius: {
    real: 1, cloud: ['#121c34', '#6f88ae'], gap: 0.8, front: [0.85, 0, -0.5], air: [0.013, 0.30, 0.8], airLum: 0.75, tone: [0.22, 0.014, 0.78], shadeCol: '#122846', rain: 0, wet: 0, leaf: 0.6, bolts: 0,
    haze: '#4d6b96', fillSky: '#7f9fd0', fillLand: '#5a7096', nightSky: '#5f86c8', lit: 4.4, skySun: '#5e443e', grace: { aurora: 1, fill: 0.6, exp: 0.90 },
    day: { top: '#060b1c', horizon: '#33507f', sun: '#ffab78', power: 1.7, fill: 0.36 },
    night: { top: '#030717', horizon: '#27406e', sun: '#a8c8ff', power: 1.3, fill: 0.38 },
    dusk: '#3d5480', sunDir: [-0.95, 0.10, -0.3], fog: [0.0085, 0.14], fogSun: 0.5, exp: 0.89,
    body: { dir: [0.5, 0.06, -0.86], size: 0.36, a: '#3f5c94', b: '#0e1c40', ring: '#7f93b4', tilt: [-0.45, 0.86, 0.22] },
    stars: 1.6, band: 0.5, meteors: 0, clouds: 0.46, aurora: 0.8,
    grade: { lift: [-0.006, 0.0, 0.012], gain: [1.0, 1.0, 1.0], sat: 0.88, con: 1.10 }, landmark: 'wreck', shade: [0.55, 0],
  },
  verdant: {
    day: { top: '#1b5f7c', horizon: '#b4bc94', sun: '#ffe0a0', power: 2.9, fill: 1.0 },
    night: { top: '#02100f', horizon: '#14433a', sun: '#8affd0', power: 0.75, fill: 0.55 },
    dusk: '#ffb04a', sunDir: [0.34, 0.4, -0.8], fog: [0.0078, 0.18], fogSun: 0.75, exp: 1.08,
    body: { dir: [-0.5, 0.33, -0.8], size: 0.085, a: '#f4e2a8', b: '#a87f4a' },
    body2: { dir: [-0.33, 0.42, -0.85], size: 0.035, a: '#c8f4dc', b: '#5a9a88' },
    stars: 0.8, band: 0.3, meteors: 0, clouds: 0.62, aurora: 0,
    grade: { lift: [0.0, 0.004, 0.006], gain: [1.03, 0.99, 0.95], sat: 1.00, con: 1.08 }, landmark: 'worldtree', shade: [0.32, 0.36],
  },
  kesh: {
    real: 1, cloud: ['#2c2830', '#a08c82'], gap: 0.7, front: [-0.95, 0, 0.3], air: [0.012, 0.42, 0.9], airLum: 0.75, airTint: '#e6d2bf', tone: [0.22, 0.030, 0.84], shadeCol: '#2a1c2c', rain: 0, wet: 0, bolts: 1,
    haze: '#85705f', fillSky: '#8496bc', fillLand: '#6e5a4a', nightSky: '#6a80c0', lit: 3.6,
    day: { top: '#18223f', horizon: '#d9703a', sun: '#ffa062', power: 3.2, fill: 0.40 },
    night: { top: '#080d26', horizon: '#2a3a66', sun: '#a8c0ff', power: 0.95, fill: 0.36 },
    dusk: '#c8623a', sunDir: [0.95, 0.11, -0.24], sink: 1.9, fog: [0.0058, 0.20], fogSun: 0.6, exp: 0.81, behind: 1,
    body: { dir: [-0.05, 0.5, -0.86], size: 0.05, a: '#a8643f', b: '#3a1c18' },
    body2: { dir: [0.25, 0.32, 0.9], size: 0.16, a: '#a8643f', b: '#3a1c18' },
    stars: 1.7, band: 0.9, meteors: 0, clouds: 0.34, aurora: 0, sunSize: 2.3,
    grade: { lift: [0.004, -0.002, -0.004], gain: [1.02, 0.99, 0.98], sat: 0.90, con: 1.14 }, landmark: 'pyramid', shade: [0.4, 0],
  },
  nocturne: { // moonlit and sunDir change with the first morning (nocturneSky, js/moonrise.js)
    day: { top: '#3f6fae', horizon: '#f0b89c', sun: '#ffd9a0', power: 2.7, fill: 1.05 },
    night: { top: '#070313', horizon: '#46337e', sun: '#b8a4ff', power: 1.5, fill: 0.7 },
    dusk: '#e0708a', sunDir: [0.36, 0.42, -0.84], fog: [0.0076, 0.18], fogSun: 0.75, moonlit: true, exp: 1.04,
    body: { dir: [0.36, 0.42, -0.84], size: 0.0001, a: '#fff4dc', b: '#d9d2c4' },
    stars: 1, band: 0.4, meteors: 0.4, clouds: 0.2, aurora: 0, sunHaze: 1,
    grade: { lift: [0.006, 0.003, 0.010], gain: [1.02, 0.99, 0.98], sat: 1.08, con: 1.06 }, landmark: 'citadel', shade: [0.4, 0],
  },
  // Black rock and fire. The sky is ash, lit from below by the lava: copper bellies, dark backs, never black; there is no day and no night, and the Gate is the only sun.
  pyra: {
    real: 1, cloud: ['#17131a', '#5e4a44'], gap: 0.35, front: [0.4, 0, -0.9], air: [0.014, 0.26, 0.9], airLum: 0.8, tone: [0.20, 0.010, 1.00], shadeCol: '#1a1424', rain: 0, wet: 0, bolts: 1, lit: 1.9, haze: '#54433d', smog: '#33292a',
    day: { top: '#1a161e', horizon: '#7a3219', sun: '#e2d6ff', power: 1.8, fill: 1.9 },
    night: { top: '#1a161e', horizon: '#7a3219', sun: '#e2d6ff', power: 1.8, fill: 1.9 }, skySun: '#2a0f08', ambient: '#767270', below: '#8e5a40',
    dusk: '#4a1a12', sunDir: [0.5, 0.34, -0.8], fog: [0.0098, 0.14], fogSun: 0.5, exp: 1.28, moonlit: true,
    body: { dir: [0.6, -0.8, 0.1], size: 0.001, a: '#1a0a2a', b: '#1a0a2a' },
    stars: 0.04, band: 0, meteors: 0, clouds: 0.8, aurora: 0, sunSize: 1, smoke: 1, glare: 2.6, envSun: 0.25,
    grade: { lift: [0.004, 0.0, 0.002], gain: [1.05, 0.99, 0.97], sat: 1.00, con: 1.10 }, landmark: 'volcano', burn: [-70, -112, 0.75], shade: [0.2, 0], low: 0.045,
  },
};
const lookOf = planet => LOOKS[(planet && planet.id) || 'haven'] || LOOKS.haven;

// ---------- Fog ----------
// Distance fog that thickens near the ground and glows around the sun. The shared arrays below are handed to
// every built-in material by reference, so one write per frame reaches all of them.
// uCloud: how far the clouds have drifted (x, z in metres), how dark their shadow is, how much light falls in flecks through leaves.
// How much of the sun arrives at a point: shadows of clouds, bands of shade behind far trees, flecks under big ones. In the light of every surface; grass works it out at its corners (js/gfx.js).
const CLOUD_SHADE = `float cloudShade(vec3 w) { vec2 p = (w.xz + uCloud.xy) * 0.062; float a = sin(p.x + 1.7 * sin(p.y * 0.71)) * cos(p.y * 0.93 + 1.3 * sin(p.x * 0.57)); a += 0.42 * sin(p.x * 2.3 + p.y * 1.9 + a * 2.0) + 0.2 * sin(p.y * 5.1 - p.x * 4.3 + a * 3.0); float s = 1.0 - uCloud.z * smoothstep(-0.05, 0.75, a);
      if (uBars.z > 0.0) { // mood: the low sun comes through what stands beyond the shadow map: long bands of shade across the land, upright planes, so houses and people cross them too
        float a1 = dot(w.xz, vec2(-uBars.y, uBars.x)), t1 = dot(w.xz, uBars.xy), n1 = sin(a1 * 0.34 + 1.2 * sin(t1 * 0.023 + a1 * 0.09)) + 0.55 * sin(a1 * 0.83 + 2.1 + 0.7 * sin(t1 * 0.04)) + 0.3 * sin(a1 * 1.9 + t1 * 0.05); s *= 1.0 - uBars.z * smoothstep(0.12, 0.42 + 0.02 * abs(t1 - uBars.w), n1); }
      if (uCloud.w > 0.0) { vec2 q = w.xz * 1.15 + 0.05 * uCloud.xy; float b = sin(q.x + 1.9 * sin(q.y * 0.83)) * cos(q.y * 1.07 + 1.6 * sin(q.x * 0.69)) + 0.5 * sin(q.x * 2.7 - q.y * 2.2 + 0.04 * uCloud.x); s *= 1.0 - uCloud.w * (1.0 - smoothstep(-0.35, 0.45, b)); }
      return s; }`;
const FOGU = { wash: new Float32Array([0, 0, 0, 0]), cloud: new Float32Array([0, 0, 0, 0]), a: new Float32Array([0.008, 0.12, 0.6, 0]), sunDir: new Float32Array([0, 0.5, -1]), sunCol: new Float32Array([1, 0.8, 0.5]) };
const SUN_BARS = new Float32Array(4); // towards the sun (x, z), how dark, where along it they are sharp (without bars: how much a gleam is held back)
const FIG_EDGE = new Float32Array(4); // released worlds: people and creatures get an edge of sky light and a little of their own colour, so that they are found at once in the dark (art bible 1.5)
(function patchFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogRay; varying float vFig;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogRay = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n vFig = 0.0;\n #if defined( USE_SKINNING ) || defined( FIGURE )\n  vFig = 1.0;\n #endif\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogNear; uniform float fogFar; varying float vFogDepth; varying vec3 vFogRay;
    uniform vec4 uFogA; uniform vec3 uFogSunDir; uniform vec3 uFogSunCol;
  #endif`;
  C.fog_fragment = `#ifdef USE_FOG
    float fogD = length( vFogRay );
    float fogY = max( 0.0, cameraPosition.y + vFogRay.y );
    float fogK = uFogA.x * ( 0.55 + 0.9 * exp( - fogY * uFogA.y ) );
    if ( uFogA.w > 0.0 ) fogK += uFogA.w * exp( - fogY * 1.5 ) * ( 0.6 + 0.4 * sin( ( cameraPosition.x + vFogRay.x ) * 0.13 + 1.9 * sin( ( cameraPosition.z + vFogRay.z ) * 0.08 ) ) ); // mood: smoke that lies on the ground, where there is no mist in the last pass (Fast)
    float fogFactor = 1.0 - exp( - pow( max( 0.0, fogD - fogNear ) * fogK, 1.25 ) );
    float fogS = pow( max( dot( vFogRay / max( fogD, 0.001 ), uFogSunDir ), 0.0 ), 7.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + uFogSunCol * fogS * uFogA.z, fogFactor );
  #endif`;
  // Shadows of clouds wander over the land, and under big trees the sun arrives in flecks: only the sun itself, never the light of the sky.
  const sun = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  if (!C.lights_fragment_begin.includes(sun)) throw new Error('light code of three.js has changed');
  C.lights_pars_begin = `uniform vec4 uCloud, uBars;
    float shadeOnce = 1.0; // mood: grass brings its shade along (js/gfx.js)
    ${CLOUD_SHADE}\n` + C.lights_pars_begin;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(sun, '#ifdef SHADE_ONCE\n directLight.color *= shadeOnce;\n#elif !defined( NO_CLOUD )\n if (uCloud.z + uCloud.w + uBars.z > 0.0) directLight.color *= cloudShade( cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );\n#endif\n' + sun);
  // A lamp that is out, or too far away to reach this point, is not computed: it would add nothing. The lamp of the hero (by day) and the flash of a fight are out most of the time.
  { const add = 'RE_Direct( directLight, geometry, material, reflectedLight );', at = C.lights_fragment_begin.indexOf(add); if (at < 0 || at > C.lights_fragment_begin.indexOf('NUM_SPOT_LIGHTS')) throw new Error('light code of three.js has changed'); C.lights_fragment_begin = C.lights_fragment_begin.slice(0, at) + 'if ( directLight.visible ) ' + C.lights_fragment_begin.slice(at); }
  // Flat washes (Verdant, js/paint.js): what is not a figure loses the small pattern of its pictures and its relief, and tells the last pass so (alpha 0).
  C.fog_pars_fragment += '\n#ifdef USE_FOG\nvarying float vFig; // three.js tells only the vertex shader that a thing has bones\n#endif'; const flat = '#ifdef FOG_EXP2\n if ( vFig < 0.5 )'; // mood: FOG_EXP2 is only there in a painted world (fogKind below): everywhere else these lines are not in the program at all
  const put = (chunk, a, b) => { if (!C[chunk].includes(a)) throw new Error('shader code of three.js has changed: ' + chunk); C[chunk] = C[chunk].replace(a, b); };
  // The picture of the shadows has an end: they fade over its last metres instead of being cut off along a line.
  { const c = C.shadowmap_pars_fragment, i = c.indexOf('float getShadow('), j = c.indexOf('return shadow;', i); if (i < 0 || j < 0) throw new Error('shadow code of three.js has changed'); C.shadowmap_pars_fragment = c.slice(0, j) + 'vec2 se = abs( shadowCoord.xy - 0.5 ); return mix( shadow, 1.0, smoothstep( 0.44, 0.5, max( se.x, se.y ) ) );' + c.slice(j + 14); }
  C.map_pars_fragment += '\nuniform vec4 uWash;'; // x: how flat, y: how much coarser the pictures are, z: how wet, w: 1 while the last pass wants to know what is a figure
  put('map_fragment', 'vec4 sampledDiffuseColor = texture2D( map, vUv );', `vec4 sampledDiffuseColor = texture2D( map, vUv );\n ${flat} if ( uWash.x > 0.0 ) sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, texture2D( map, vUv, uWash.y ).rgb, uWash.x );\n#endif`);
  put('normal_fragment_maps', 'mapN.xy *= normalScale;', `mapN.xy *= normalScale;\n ${flat} mapN.xy *= 1.0 - uWash.x;\n#endif`);
  put('roughnessmap_fragment', 'float roughnessFactor = roughness;', 'float roughnessFactor = roughness;'); C.roughnessmap_fragment += `\n ${flat} roughnessFactor = mix( roughnessFactor, 1.0, uWash.x );\n#endif`;
  C.normal_fragment_maps += `\n#if defined( STANDARD ) && defined( FOG_EXP2 )\n if ( uWash.z > 0.0 ) { // rain: what looks up is dark and shines, what hangs over stays dry
    vec3 wp = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; float wu = inverseTransformDirection( normal, viewMatrix ).y, wn = 0.5 + 0.5 * sin( wp.x * 0.9 + 1.7 * sin( wp.z * 0.7 ) ) * cos( wp.z * 1.1 + 1.3 * sin( wp.x * 0.6 ) ), ww = uWash.z * smoothstep( -0.35, 0.75, wu ) * ( 0.55 + 0.45 * wn );
    roughnessFactor = mix( roughnessFactor, 0.24, 0.8 * ww ); diffuseColor.rgb *= 1.0 - 0.42 * ww;
   if ( vFig > 0.5 ) { float fr = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ); totalEmissiveRadiance += uWash.z * vec3( 0.23, 0.29, 0.33 ) * fr * fr * fr * ( 0.45 + 0.55 * clamp( wu, -0.6, 1.0 ) ); } // the grey light of the sky along every edge of whoever lives
 }\n#endif`;
  put('output_fragment', 'diffuseColor.a = 1.0;', `diffuseColor.a = 1.0;\n ${flat} diffuseColor.a = 1.0 - uWash.w;\n#endif`);
  C.fog_pars_fragment += '\n#if defined( STANDARD ) && defined( USE_FOG )\nuniform vec4 uFigEdge;\n#endif';
  C.lights_physical_fragment = `#if defined( STANDARD ) && defined( USE_FOG )\n if ( uFigEdge.w > 0.0 && vFig > 0.5 ) { vec3 dc = diffuseColor.rgb; float hi = max( dc.r, max( dc.g, dc.b ) ), ch = ( hi - min( dc.r, min( dc.g, dc.b ) ) ) / max( hi, 0.001 ), l = dot( dc, vec3( 0.3, 0.59, 0.11 ) ); diffuseColor.rgb = mix( dc, vec3( l ) * vec3( 0.94, 0.98, 1.06 ), 0.62 * smoothstep( 0.0, 0.35, ( dc.b - dc.r ) / max( hi, 0.001 ) ) * smoothstep( 0.1, 0.6, ch ) ); } // blue cloth is worn grey-blue cloth here\n#endif\n` + C.lights_physical_fragment;
  C.lights_fragment_end += '\n#if defined( STANDARD ) && defined( USE_FOG )\n if ( uFigEdge.w > 0.0 ) { float gk = uBars.z > 0.0 ? 1.5 : max( 1.5, uBars.w ); reflectedLight.directSpecular /= 1.0 + gk * max( reflectedLight.directSpecular.r, reflectedLight.directSpecular.b ); reflectedLight.indirectSpecular /= 1.0 + gk * max( reflectedLight.indirectSpecular.r, reflectedLight.indirectSpecular.b ); }\n#endif'; // mood: against a low sun every metal went white with black specks: a gleam has an end now, on Pyra (soot on everything) sooner
  C.output_fragment = `#if defined( STANDARD ) && defined( USE_FOG )\n if ( vFig > 0.5 ) outgoingLight += uFigEdge.rgb * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 2.6 ) * ( 0.16 + 0.9 * diffuseColor.rgb ) + diffuseColor.rgb * uFigEdge.w;\n#endif\n` + C.output_fragment;
  for (const k in THREE.ShaderLib) {
    const u = THREE.ShaderLib[k].uniforms;
    if (u) { u.uFigEdge = { value: FIG_EDGE }; u.uBars = { value: SUN_BARS }; u.uCloud = { value: FOGU.cloud }; u.uWash = { value: FOGU.wash }; }
    if (!u || !u.fogColor) continue;
    u.uFogA = { value: FOGU.a };
    u.uFogSunDir = { value: FOGU.sunDir };
    u.uFogSunCol = { value: FOGU.sunCol };
  }
})();

// mood: two kinds of the same fog. three.js builds a program of its own for the second kind (it says FOG_EXP2 there) and looks again as soon as the fog of a scene is another one.
// The fog itself is ours in both. So washes, rain on everything, the bare grove and the Citadel under the feet are only in the programs of Verdant and Nocturne,
// and wherever else one of them is switched on; a question about a number would be asked for every point of every picture.
const hazeSecond = id => id === 'verdant' || id === 'nocturne' || lookOf(PLANET_BY_ID[id]).rain > 0; // the worlds that have the second kind from the start. Where it can rain, too: no new programs when the first drop falls
function fogKind() {
  const S = R.scene; if (!R.fogs) { if (G.flight || !S.fog) return; R.fogs = [S.fog, null]; } const F = R.fogs; if (S.fog !== F[0] && S.fog !== F[1]) return; // a scene with a fog of its own, or none
  if (!F[1]) { const f = F[1] = new THREE.Fog(0, 1, 2), one = F[0]; f.isFogExp2 = true; for (const k of ['color', 'near', 'far']) Object.defineProperty(f, k, { get: () => one[k], set: v => { one[k] = v; } }); }
  const id = G.planet && G.planet.id, w = FOGU.wash, u = GRASS.uniforms; S.fog = F[id && hazeSecond(id) || w[0] > 0 || w[2] > 0 || w[3] > 0 || HILL[DECK + 3] === 1 /* the Citadel; 2 is Earth */ || u.uBare.value.w > 0 || u.uFew.value > 0 ? 1 : 0];
}

// ---------- See-through scenery ----------
// Trees and walls between the camera and the hero dissolve in a soft circle, so the low camera never loses you.
const OCCLUDE = { uHole: { value: new THREE.Vector4(0.5, 0.5, 0, 1) }, uHoleRes: { value: new THREE.Vector2(1, 1) } };
function patchOccluder(material, wide = false) { // wide: long thin things like the wing of a wreck; they leave the whole middle of the picture free, but never in a film
  if (material.userData.occluder || !material.isMeshStandardMaterial && !(material.isMeshBasicMaterial && !material.transparent)) return; const Z = material.isMeshBasicMaterial ? '(1.0 / gl_FragCoord.w)' : 'vViewPosition.z'; // a glowing strip on a pillar goes with its pillar
  material.userData.occluder = true;
  const before = material.onBeforeCompile, key = material.customProgramCacheKey;
  const baseKey = key.call(material);
  material.onBeforeCompile = function (shader, r) {
    before.call(this, shader, r);
    Object.assign(shader.uniforms, OCCLUDE);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform vec4 uHole; uniform vec2 uHoleRes;
      void main() {
        if (${Z} < uHole.z${wide ? ' * uHole.w' : ''}) {
          vec2 hq = gl_FragCoord.xy / uHoleRes - uHole.xy; hq.x *= uHoleRes.x / uHoleRes.y; hq.y *= 0.8; float nk = uHole.w * (1.0 - smoothstep(0.34, 0.66, ${Z} / (uHole.z + 1.1))); hq /= 1.0 + 3.6 * nk; // the closer to the lens, the wider it steps aside: a leaning trunk may not cross half the picture
          float hn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (hn > ${wide ? 'smoothstep(0.2, 0.55, length(hq)) * 0.9 + 0.03' : 'smoothstep(0.06 + 0.115 * nk, 0.2, length(hq)) + 0.06 * (1.0 - nk)'}) discard;
        }`);
  };
  material.customProgramCacheKey = () => (wide ? 'occw' : 'occ') + baseKey;
  material.needsUpdate = true;
}
// A creature or a friend between the lens and the hero steps aside, the whole body at once: gone when it stands right before the lens, a veil of dots while it covers the hero from close by.
// Its shadow, its ring and its warnings stay, so that you know it is there; nothing about the fight changes. Not for the great ones (whoever is a boss, or taller than a door), and never in a film, in a talk or in first person.
const ASIDE = new Set();
function stepAside(view, shared, tall) { // shared: others may wear the same material, so this one gets its own
  const u = view.userData.lens = view.userData.lens || { value: 1 }, own = new Map(), cached = new Set(Object.values(MAT_CACHE)); if (tall) view.userData.tall = tall; ASIDE.add(view);
  view.traverse(o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || o.material.transparent) return; let m = o.material; if (m.lensOf === u || !m.isMeshStandardMaterial && !m.isMeshBasicMaterial) return;
    if (cached.has(m) || m.lensOf || shared && m.isMeshStandardMaterial) { // its colours may be changed later by whoever made it: a glowing face keeps its own material, only what is truly shared is copied
      if (!own.has(m)) { const src = m, c = src.clone(), key = src.customProgramCacheKey(); if (src.defines) c.defines = { ...src.defines }; c.outside = src.outside; /* clone() forgets them, and with FIGURE went the edge of light of the Silent Ones; and that a body is painted from outside only (js/folk.js) */ c.onBeforeCompile = (sh, r) => src.onBeforeCompile(sh, r); c.customProgramCacheKey = () => key; own.set(src, c); } m = o.material = own.get(m); o.userData.rimmed = true; // (rimmed: freeView gives it back)
    }
    if (m.lensOf === u) return; m.lensOf = u; const before = m.onBeforeCompile, base = m.customProgramCacheKey.call(m), again = base.includes('lens'); // whoever has the line from the beginning (js/folk.js) may have got a rim or something else round it since: rimlensfolk
    m.onBeforeCompile = function (sh, r) { before.call(this, sh, r); sh.uniforms.uLens = u; if (/uniform float uLens\b/.test(sh.fragmentShader)) return; // never twice: a program with it twice does not compile, and the body is not drawn
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uLens;\nvoid main() {\n  if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uLens) discard;'); };
    m.customProgramCacheKey = () => (again ? base : 'lens' + base); m.needsUpdate = true;
  });
}
function bodiesAside(free) { // free: nobody has to step aside now
  const c = R.camera.position, h = R.hero ? R.hero.position : c, hx = h.x - c.x, hz = h.z - c.z, far = Math.hypot(hx, hz) || 1;
  for (const one of COMPANY.list) for (const f of one.all()) if (f.view) { if (!f.view.userData.lens) stepAside(f.view, f.shared, f.tall); f.view.userData.friend = true; } // js/company.js: everybody who goes with the hero
  for (const v of ASIDE) {
    const L = v.userData.lens; if (!v.parent && v !== BD.view && (v.userData.gone = (v.userData.gone || 0) + 1) > 600) { ASIDE.delete(v); continue; } if (free) { L.value = 1; continue; } if (!v.visible || !v.parent) continue;
    const x = v.position.x - c.x, z = v.position.z - c.z, d = Math.hypot(x, z), tall = clamp(v.userData.tall || v.userData.height || 1.8, 0.8, 2.2), more = L.value < 0.95 ? 0.25 : 0, along = (x * hx + z * hz) / far, side = Math.abs(x * hz - z * hx) / far;
    if (v.userData.friend) { // a friend is never more important than the hero: whoever really covers the chest is seen through, however far from the lens
      const k = along / far, line = mix(c.y - hillAt(h.x, h.z), h.y + 1.05, k), top = v.position.y + (v.userData.tall || 1.4), veil = along > 0 && along < far - 0.12 + more * 0.4 && side < 0.45 + more * 0.6 && top > line - more * 0.6;
      const want = along < far - 0.7 && d < tall * 0.85 + more ? 0 : veil ? 0.25 : 1; L.value += clamp(want - L.value, -(R.realDt || 0.016) * 5, (R.realDt || 0.016) * 3); continue;
    }
    const want = along < far - 0.7 && d < tall * 0.85 + more ? 0 : along > 0 && along < far - 1.1 + more && d < tall * 1.25 + more && side < 0.55 + more * 0.6 ? 0.3 : 1;
    L.value += clamp(want - L.value, -(R.realDt || 0.016) * 7, (R.realDt || 0.016) * 4);
  }
}
function updateOccluder() {
  bodiesAside(!!(G.cine || G.title || G.dialogue || TALK.k > 0 || !R.hero || !R.hero.visible || firstPerson()));
  LEAF.uLeafNear.value = G.cine || G.title ? 6 : 1.9; // no tree may stand in front of a scene
  LEAF.uTrunkNear.value = 0; const p = R.hero ? R.hero.position : null;
  const size = R.renderer.getDrawingBufferSize(tmpSize);
  OCCLUDE.uHoleRes.value.copy(size);
  if (!p || G.title || firstPerson() || !R.hero.visible || G.planet && G.planet.id === 'verdant' && G.player.lift > 1.5) { OCCLUDE.uHole.value.z = 0; return; }
  tmpV.set(p.x, p.y + 1.1 + hillAt(p.x, p.z), p.z).applyMatrix4(R.camera.matrixWorldInverse);
  const depth = -tmpV.z;
  tmpV.applyMatrix4(R.camera.projectionMatrix);
  OCCLUDE.uHole.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5, Math.max(0, depth - 1.1), G.cine ? 0 : 1);
  if (!G.cine) LEAF.uTrunkNear.value = Math.max(0, depth); // a trunk nearer to the lens than the hero is not there: js/worldtrees.js
}
const tmpSize = new THREE.Vector2();

const LEAF = { uShadeDeep: { value: 119 }, uLeafTone: { value: new THREE.Color(1, 1, 1) }, uLeafNear: { value: 1.9 }, uTreeFar: { value: 1 }, uTrunkNear: { value: 0 }, uLeafSky: { value: new THREE.Color(0) }, uLeafSun: { value: new THREE.Color(0) }, uLeafDir: { value: new THREE.Vector3(0, 1, 0) } };
// A leaf in the shade of other leaves is not in the shade of a wall. The picture of the shadows knows how far behind the outermost leaf it hangs: the first metre and a half glows warm, and the heart of a crown keeps a rest. A dark leaf lets through more than it throws back, hence the root. leafy: how much of a leaf this point is.
const LEAF_DEEP = 'float leafThrough( sampler2D m, vec4 c, float s ) { vec3 p = c.xyz / c.w; if ( s > 0.99 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0 ) return 0.0; return ( 1.0 - s ) * ( 0.36 + 0.20 * exp( - max( 0.0, p.z - unpackRGBAToDepth( texture2D( m, p.xy ) ) ) * uShadeDeep / 1.5 ) ); }';
function leafShade(sh, leafy) {
  const C = THREE.ShaderChunk, a = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \] \)) : 1\.0;/; if (!a.test(C.lights_fragment_begin)) throw new Error('light code of three.js has changed');
  sh.fragmentShader = 'uniform float uShadeDeep;\n' + sh.fragmentShader.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n${LEAF_DEEP}\n#endif`).replace('#include <lights_fragment_begin>', C.lights_fragment_begin.replace(a, (_, get) => `if ( directLight.visible && receiveShadow ) { float ls = ${get}; reflectedLight.directDiffuse += directLight.color * vec3( 1.0, 0.86, 0.46 ) * BRDF_Lambert( 0.35 * sqrt( material.diffuseColor ) ) * ( ${leafy} ) * leafThrough( directionalShadowMap[ i ], vDirectionalShadowCoord[ i ], ls ); directLight.color *= ls; }`));
}
function leafLight(sh) {
  Object.assign(sh.uniforms, LEAF); leafShade(sh, '1.0');
  // No two plants are the same green: some older and yellower, some darker, and the crown is lighter on its sunny side.
  sh.vertexShader = 'varying float vLeafV;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vLeafV = 0.5;
    #ifdef USE_INSTANCING
      vLeafV = fract(sin(dot(floor(instanceMatrix[3].xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453) * 0.75 + 0.25 * fract(sin(dot(floor(position * 2.2), vec3(12.9, 78.2, 37.7))) * 437.58);
    #endif`);
  sh.fragmentShader = 'uniform float uLeafNear; uniform vec3 uLeafSky, uLeafSun, uLeafDir, uLeafTone; varying float vLeafV;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb *= mix(vec3(0.74, 0.86, 0.8), vec3(1.3, 1.08, 0.78), vLeafV) * uLeafTone;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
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
    meteorAmt: num(0), smokeAmt: num(0), moonlit: num(0), sunHaze: num(0), behind: num(0), bodyA: { value: new THREE.Vector4(0, 1, 0, 0.1) }, bodyB: { value: new THREE.Vector4(0, 1, 0, 0.001) },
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
  fogKind(); // mood
  if (planet && planet.id === 'nocturne' && typeof morningLook === 'function') morningLook(morningCame() || MN.dawn, true); const L = lookOf(planet), u = R.skyUniforms; moodSky(L); MOOD.fresh = true; // js/mood.js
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
  u.cover.value = L.clouds; u.sunSize.value = L.sunSize || 1; u.sunHaze.value = L.sunHaze || 0; u.starAmt.value = L.stars; u.bandAmt.value = L.band;
  u.auroraAmt.value = L.aurora; u.meteorAmt.value = L.meteors; u.smokeAmt.value = L.smoke || 0; u.moonlit.value = L.moonlit ? 1 : 0; u.behind.value = L.behind || 0;
  FOGU.a[1] = L.fog[1]; LEAF.uLeafTone.value.setScalar(L.leaf || 1);
  R.renderer.toneMappingExposure = L.exp || 0.92;
  if (POST.comp) {
    const c = POST.comp.uniforms, g = L.grade;
    c.lift.value.set(...g.lift); c.gain.value.set(...g.gain); c.saturation.value = g.sat; c.contrast.value = g.con;
  }
}

const lookA = new THREE.Color(), lookB = new THREE.Color(), lookC = new THREE.Color();

// Sky, fog and light for this moment. px, pz: where the hero stands (metres).
// mood: the weather breathes, so sun, sky light and haze moved by a millionth in every picture, and three.js told each of thirty programs about it, three hundred numbers a picture.
// They go in steps that nobody can see; in between nothing is sent.
const oneStep = v => { const q = Math.round(Math.sqrt(Math.max(0, v)) * 2048) / 2048; return q * q; }, inSteps = c => { c.r = oneStep(c.r); c.g = oneStep(c.g); c.b = oneStep(c.b); return c; }; // finer in the dark: the eye is, too
function lightSteps() {
  const S = R.sun, H = R.hemi, f = R.scene.fog; inSteps(S.color); inSteps(H.color); inSteps(H.groundColor); if (f) inSteps(f.color); inSteps(LEAF.uLeafSky.value); inSteps(LEAF.uLeafSun.value);
  S.intensity = oneStep(S.intensity / 4) * 4; H.intensity = oneStep(H.intensity / 4) * 4; for (let i = 0; i < 4; i++) FIG_EDGE[i] = oneStep(FIG_EDGE[i]); SUN_BARS[2] = Math.round(SUN_BARS[2] * 256) / 256; if (SUN_BARS[2] > 0) SUN_BARS[3] = Math.round(SUN_BARS[3] * 8) / 8;
}
// Since houses, trees and hills throw shadows, more of the dark is dark. The sky gives back what the ground lost there: measured, so that paths and enemies are as easy to find as before. By day, at night, in a storm.
const FIG_SHADE = { verdant: 3.3 }; // in the shade of the giant trees by day people and creatures get an edge of sky light, the ground does not: as easy to find as in the sun
const SHADE_SKY = { none: [0, 0, 0], haven: [0.30, 0.15, 0], verdant: [0.30, 0.35, 0.34], kesh: [0.36, 0.35, 0], nocturne: [0, 0.7, 0] };
// The box of the shadows follows the hero, but only in whole points of its picture: between two points every edge would crawl along with each step.
const snapX = new THREE.Vector3(), snapY = new THREE.Vector3();
function sunSnap(at, d) { // at: where the box looks, d: towards the sun
  const S = R.sun.shadow, c = S.camera, t = (c.right - c.left) / S.mapSize.x; snapX.set(d.z, 0, -d.x).normalize(); snapY.crossVectors(d, snapX);
  const x = at.dot(snapX), y = at.dot(snapY); return at.addScaledVector(snapX, Math.round(x / t) * t - x).addScaledVector(snapY, Math.round(y / t) * t - y);
}
function updateLook(dt, px, pz, theme) {
  LAVA_TIME.value += dt || 0; moodStep(dt || 0); const storm = MOOD.storm; // js/mood.js
  const L = lookOf(G.planet), night = nightAmount(), k = 1 - Math.pow(0.2, dt || 0.016);
  const dusk = L.moonlit ? 0 : clamp(1 - Math.abs(night - 0.45) / 0.45, 0, 1);
  // Horizon: the planet's own colour, tinted a little by the sector you are in.
  lookA.set(L.haze || L.day.horizon).lerp(lookC.set(theme.fog), L.real ? 0.12 : 0.22).lerp(lookC.set(L.night.horizon), night).lerp(lookC.set(L.dusk), dusk * (L.haze ? 0.18 : 0.55));
  if (!L.real) R.skyColor.lerp(lookA, R.lookFresh ? 1 : k);
  if (L.real) lookA.lerp(lookC.set(L.cloud[1]).multiplyScalar(0.42), 0.55 * storm);
  if (L.real) R.skyColor.lerp(lookA, R.lookFresh ? 1 : k); lookA.set(L.day.top).lerp(lookC.set(L.night.top), night); if (L.real) lookA.lerp(lookC.set(L.cloud[0]), 0.5 * storm);
  R.skyTop.lerp(lookA, R.lookFresh ? 1 : k);
  const fresh = !!R.lookFresh; R.lookFresh = false;

  const u = R.skyUniforms;
  u.top.value.copy(R.skyTop); u.horizon.value.copy(R.skyColor); u.night.value = L.moonlit ? 0 : night; u.time.value = GFX.clock;
  lookB.set(L.day.sun).lerp(lookC.set(L.dusk), dusk * 0.7);
  u.sunColor.value.copy(lookB); if (L.skySun) u.sunColor.value.set(L.skySun);
  // The sun sinks at dusk; at night the light comes from the big moon side instead. It goes below the horizon bit by bit: at half night it used to leap seven degrees in one picture.
  tmpV.set(L.sunDir[0], L.sink ? L.sunDir[1] * (1 - L.sink * night) : L.sunDir[1] * (1 - 0.72 * dusk) - (L.moonlit ? 0 : 0.25 * sstep(0.3, 0.75, night)) * night, L.sunDir[2]).normalize();
  u.sunDir.value.copy(tmpV);
  FOGU.sunDir.set([tmpV.x, tmpV.y, tmpV.z]);
  const fs = L.fogSun * (1 - night * 0.75);
  { const c = L.skySun ? u.sunColor.value : lookB; FOGU.sunCol.set([c.r * 0.55, c.g * 0.55, c.b * 0.55]); }
  // Clear air around the hero, and much clearer while something big and important is trying to kill you.
  R.clearAir = (R.clearAir || 0) + ((G.enemies.some(e => e.storyBoss && !e.dead) ? 1 : 0) - (R.clearAir || 0)) * Math.min(1, (dt || 0.016) * 0.8);
  FOGU.a[0] = L.fog[0] * (1 + 0.25 * night) * (1 - 0.6 * R.clearAir) * (L.real && gfxLevel().mist === 0 ? 1.3 : 1); FOGU.a[2] = fs * (1 - 0.4 * R.clearAir);
  FOGU.a[3] = L.low && gfxLevel().mist === 0 ? Math.round(L.low * (1 + 0.8 * storm) * (1 - 0.65 * R.clearAir) * 2000) / 2000 : 0; // mood: it stands still, because a number that moves would go to every program in every picture
  R.scene.fog.near = 7 + 22 * R.clearAir;
  R.scene.background.copy(R.skyColor);
  if (G.clearNight) { R.scene.fog.near = 60; R.scene.fog.far = 420; }
  R.scene.fog.color.copy(R.skyColor); if (L.smog) R.scene.fog.color.lerp(lookC.set(L.smog), 0.7); // ash in the air is grey, only the horizon burns
  R.sky.position.copy(R.camera.position); if (L.burn && u.burn) { const x = L.burn[0] - R.camera.position.x, z = L.burn[1] - R.camera.position.z, l = Math.hypot(x, z) || 1; u.burn.value.x = x / l; u.burn.value.y = z / l; } // the burning land lies behind the titan from everywhere

  // Key light. After sunset it becomes moonlight from the same side, higher up.
  const P = L.day.power * (1 - night) + L.night.power * night;
  lookB.lerp(lookC.set(L.night.sun), night);
  R.sun.color.copy(lookB);
  if (u.storm) { u.storm.value = storm; u.glowCol.value.set(L.day.horizon).lerp(lookC.set(L.dusk), dusk * 0.6).lerp(lookC.set(L.night.horizon), night); }
  R.sun.intensity = P * 1.14 * (1 - 0.25 * dusk) * (1 - 0.55 * storm) + (R.lightning || 0); // a stronger sun and less fill than before: things get a lit side and a shaded side
  { const q = L.shade || [0, 0], k = G.flight || G.title ? 0 : 1; FOGU.cloud[0] += (dt || 0) * 1.7; FOGU.cloud[1] += (dt || 0) * 0.9; FOGU.cloud[2] = q[0] * k * (1 - 0.6 * night); FOGU.cloud[3] = q[1] * k * (1 - 0.8 * night) * (LAND.dark > 0.5 ? 0 : 1); }
  { const x = FOGU.sunDir[0], z = FOGU.sunDir[2], l = Math.hypot(x, z) || 1; SUN_BARS[0] = x / l; SUN_BARS[1] = z / l; SUN_BARS[2] = L.bars && !G.flight && LAND.dark < 0.5 ? L.bars * (1 - night) * (1 - 0.4 * storm) : 0; SUN_BARS[3] = SUN_BARS[2] > 0 ? (x * px + z * pz) / l + 34 : G.flight ? 0 : L.glare || 0; }
  tmpV.set(L.sunDir[0], Math.max(L.low || 0.3, L.sunDir[1] * (1 - 0.45 * dusk) + 0.22 * night), L.sunDir[2]).normalize();
  const lift = hillAt(px, pz);
  sunSnap(R.sun.target.position.set(px, lift, pz), tmpV);
  R.sun.position.copy(R.sun.target.position).addScaledVector(tmpV, 60);
  { const c = R.sun.shadow.camera, n = L.real && L.sunDir[1] < 0.35 ? 16 : 1; if (c.near !== n) { c.near = n; c.far = n > 1 ? 96 : 120; LEAF.uShadeDeep.value = c.far - c.near; R.sun.shadow.bias = n > 1 ? -0.0007 : -0.0005; c.updateProjectionMatrix(); GFX.shadowDue = true; } } // under a low sun the box of the shadows lies flat and swallowed half a town
  // Fill from the camera side and from the sky, so shaded faces keep their colour.
  const F = L.day.fill * (1 - night) * (L.real ? MOOD.fill || 1 : 1) + L.night.fill * night;
  const K = SHADE_SKY[G.planet && G.planet.id] || SHADE_SKY.none;
  R.hemi.intensity = 1.52 * F * (L.lit || 1) * (1 + 0.15 * storm) * (1 + mix(K[0], K[1], night) + K[2] * storm) + 0.7 * MOOD.flash;
  // Leaves let light through: a share of the sky, and a glow when the sun is behind them.
  LEAF.uLeafSky.value.copy(R.skyColor).lerp(lookC.set('#ffffff'), L.real ? 0.12 : 0.4).multiplyScalar((L.real ? 0.55 : 0.85) * F); // bible 1.3: leaves are not lamps
  LEAF.uLeafSun.value.copy(R.sun.color).multiplyScalar((L.real ? 0.22 : 0.34) * P * (1 - 0.5 * storm));
  LEAF.uLeafDir.value.set(FOGU.sunDir[0], FOGU.sunDir[1], FOGU.sunDir[2]);
  // The shade is lit by the sky above, not by the glow at the horizon: warm sun, cooler shadows.
  { const lum = c => c.r * 0.3 + c.g * 0.6 + c.b * 0.1; lookC.copy(R.skyTop); lookC.multiplyScalar(lum(R.skyColor) / Math.max(0.01, lum(lookC))); R.hemi.color.copy(R.skyColor).lerp(lookC, L.real ? 0.6 : 0.38).lerp(lookC.set('#ffffff'), L.real ? 0.22 : 0.35); if (L.ambient) R.hemi.color.set(L.ambient); if (L.fillSky) R.hemi.color.set(L.fillSky).lerp(lookC.set(L.nightSky), night); }
  R.hemi.groundColor.set(theme.ground).lerp(lookC.set('#8a8070'), 0.65).multiplyScalar(L.real ? 1.0 : 1.5); if (L.below) R.hemi.groundColor.set(L.below).multiplyScalar(1.35); if (L.fillLand) R.hemi.groundColor.set(L.fillLand).multiplyScalar(1 - 0.4 * night); // the shade is cold: only the sun and the fires are warm
  { const c = R.hemi.color, l = (c.r + c.g + c.b) / 3, k = 0.72 * (L.real ? 1 : (G.planet && FIG_SHADE[G.planet.id] || 0) * (1 - night)); FIG_EDGE.set([mix(c.r, l, 0.5) * k, mix(c.g, l, 0.5) * k, mix(c.b, l, 0.5) * k, L.real ? 0.06 : 0]); }
  // light thrown back by the ground: no black undersides
  lightSteps();
  if (R.rim) {
    const y = R.cam.yaw;
    R.rim.intensity = L.real ? 0.42 : 0.78 * F; // faces stay readable in the dark, the land does not get flat
    inSteps(R.rim.color.copy(R.skyTop).lerp(lookC.set('#ffffff'), 0.6)); R.rim.intensity = oneStep(R.rim.intensity);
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
    const RR = 74, N = 44; // art bible 2.1: it towers, and its top is in the clouds
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, gone = i > 3 && i < 9;
      if (gone && rnd() < 0.55) continue;
      const push = gone ? 5 + rnd() * 9 : 0, x = Math.cos(a) * (RR + push), y = Math.sin(a) * (RR + push) + (gone ? rnd() * 5 : 0);
      const tw = gone ? rnd() - 0.5 : (rnd() - 0.5) * 0.06, fat = 0.86 + rnd() * 0.34, bit = !gone && rnd() < 0.24 ? 0.62 : 1; // blocks of all sizes, some broken away, deep enough to show a side
      stone.push(placed(sculpt(new THREE.BoxGeometry(12.6, 11.2, 24, 4, 3, 5), 0.16, 1.4, i), x, y, gone ? (rnd() - 0.5) * 16 : (rnd() - 0.5) * 2.4, tw, tw, a, (gone ? 0.75 : fat) * bit, gone ? 0.75 : 1, gone ? 0.7 : 0.9 + rnd() * 0.2));
      if (!gone && i % 4 === 1) stone.push(placed(sculpt(new THREE.CylinderGeometry(1.2, 4.6, 15, 6, 4), 0.14, 1.2, i + 90), Math.cos(a) * (RR + 11), Math.sin(a) * (RR + 11), 0, 0, 0, a - Math.PI / 2 + (rnd() - 0.5) * 0.3)); // broken teeth on the outer rim
      if (!gone) light.push(placed(new THREE.BoxGeometry(0.6, 2.2, 5.4), Math.cos(a) * (RR - 6.2), Math.sin(a) * (RR - 6.2), 0, 0, 0, a));
    }
    add(mergeAll(stone), hazyStone('#3a3733', 64, 122), -30, 40, -165, 0.62, 0.12);
    add(mergeAll(light), hazyStone('#10282c', 64, 122, '#1d5a62'), -30, 40, -165, 0.62, 0.12); // the old light is almost out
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
    add(mergeAll(st), mat('#5e4532', { tex: 'stone', rough: 0.95 }), 34, -4, -165, 0, 0.22);
    add(mergeAll(gold), mat('#8a5a2a', { rough: 0.45, metal: true }), 34, -4, -165, 0, 0.22);
  },
  // Glacius: a warship of the old war, as long as a street of the city is, that came down on its bow and froze there. One mesh.
  wreck(add, rnd) {
    const G0 = [], hull = [[-150, 3], [-138, 10], [-112, 19], [-70, 26], [-20, 28], [22, 27], [38, 25]], P = [], I = [], S = 14;
    hull.forEach(([x, r], j) => { for (let i = 0; i < S; i++) { const a = i / S * TAU, q = Math.pow(Math.pow(Math.abs(Math.cos(a)), 3) + Math.pow(Math.abs(Math.sin(a)), 3), -1 / 3), torn = j === hull.length - 1 ? (rnd() - 0.35) * 26 : (rnd() - 0.5) * 2; P.push(x + torn, Math.sin(a) * r * q * 0.92 + (rnd() - 0.5) * 1.6, Math.cos(a) * r * q * 0.55 + (rnd() - 0.5) * 1.2); } });
    for (let j = 0; j + 1 < hull.length; j++) for (let i = 0; i < S; i++) { const p = j * S + i, q = j * S + (i + 1) % S; I.push(p, q, p + S, q, q + S, p + S); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 2 }, (_, i) => i % 2 ? g.attributes.position.getY(i >> 1) / 22 : g.attributes.position.getX(i >> 1) / 22), 2)); G0.push(g);
    const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => G0.push(placed(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz)), cyl = (a, b, h, x, y, z, rx = 0, ry = 0, rz = 0) => G0.push(placed(new THREE.CylinderGeometry(a, b, h, 9), x, y, z, rx, ry, rz));
    // The bridge, stepped like a castle, with bare masts; guns that point nowhere.
    box(62, 9, 20, -34, 28, 0); box(40, 10, 16, -30, 37, 0); box(22, 13, 12, -26, 47, 0, 0, 0, 0.03); box(12, 8, 10, -27, 57, 0, 0, 0, -0.05); for (const [x, h, t] of [[-24, 30, 0.10], [-31, 22, -0.06], [-12, 26, 0.22], [-48, 16, -0.3]]) cyl(0.35, 0.9, h, x, 58 + h * 0.3, 0, 0, 0, t);
    for (const [x, y, t] of [[-92, 21, 0.12], [-72, 25, 0.05], [4, 29, -0.35]]) { box(13, 6, 13, x, y, 0, 0, 0.2, t); for (const z of [-2.6, 2.6]) cyl(0.9, 1.2, 30, x - 17, y + 2.5, z, 0, 0, Math.PI / 2 + t); }
    // Behind the break only the bones are left: a keel, ribs, torn plates, and the engine block still hanging on them.
    box(84, 5, 8, 74, -20, 0, 0, 0, 0.04); box(70, 3.4, 5, 70, 20, 0, 0, 0, -0.05); for (let i = 0; i < 9; i++) if (i !== 5) { const r = 25 - i * 0.9; G0.push(placed(new THREE.TorusGeometry(r, 1.25, 5, 18, TAU * (i % 3 === 1 ? 0.62 : i % 4 === 2 ? 0.8 : 1)), 46 + i * 8, 0, 0, 0, Math.PI / 2, i % 2 ? 0.6 : 2.4, 0.56, 0.92, 1)); }
    for (let i = 0; i < 9; i++) box(8 + rnd() * 10, 7 + rnd() * 12, 0.9, 44 + rnd() * 64, (rnd() - 0.5) * 34, 12.5 * (i % 2 ? 1 : -1), 0.1, 0, rnd() - 0.5);
    box(30, 34, 24, 124, 0, 0, 0, 0, -0.03); for (const [y, z] of [[12, 0], [-3, -7], [-3, 7], [-15, 0]]) cyl(5.6, 8.4, 17, 146, y, z, 0, 0, Math.PI / 2); box(26, 40, 2.4, 118, 30, 0, 0, 0, -0.42); box(20, 26, 2.2, 122, -26, 0, 0, 0, 0.4);
    // The ice that has grown round the bow, and what fell off on the way down.
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU, h = 26 + rnd() * 46; G0.push(placed(new THREE.CylinderGeometry(1.2 + rnd() * 3, 9 + rnd() * 8, h, 6), -120 + Math.cos(a) * 58, -46 + h * 0.2, Math.sin(a) * 34, (rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.7 - 0.25)); }
    add(mergeAll(G0.map(q => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; })), hazyStone('#5b6672', 84, 160, null, '#a3b4c8', 'metal'), -62, 42, 272, -0.24, 0.30); // far in the south: the north and the view over the lake stay free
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
        lava.push(placed(new THREE.BoxGeometry(0.5 + (1 - t) * 1.4, 5.4, 1.4), Math.cos(a) * r, y, Math.sin(a) * r, -0.62, Math.PI / 2 - a, 0));
      }
    }
    lava.push(placed(new THREE.CylinderGeometry(15, 15, 1, 24), 0, 29.5, 0));
    add(mergeAll([g]), mat('#2c1d1a', { tex: 'stone', rough: 1 }), -34, 33, -160, 0, 0);
    add(mergeAll(lava), neon('#ff5a1a'), -34, 33, -160, 0, 0);
    for (const g of [glow('#ff5a1a', 110, 36, 74, -158, null, 0.55)]) { g.material.fog = false; R.world.add(g); } // over the crater (it hung seventy metres beside it)
    fallenTitan(add, rnd);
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
