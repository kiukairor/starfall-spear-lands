// "Light": the fourth level, for a small old laptop (built-in graphics of 2015 to 2018, two slow cores, 8 GB).
// The rules of the game never ask for it: only the picture, the sound and the memory change.
//   - Every material built on MeshStandardMaterial gets a cheap version by itself: lightShaders() below puts a second branch into the
//     shared shader pieces of three.js. It is chosen by LITE, which is true on this level and nowhere else, so any
//     shader of the game can ask for it too: #ifdef LITE ... #else ... #endif
//   - The sky is painted into a panorama, a small piece in every picture, instead of being worked out for every point again.
//   - Pictures arrive at half size (LIGHT.small), so that memory falls and not only time.
//   - 30 pictures a second, evenly, instead of 38 unevenly.
// How it is chosen: the name of the graphics chip on the first visit, the ladder in js/speed.js later, ?light in the address, or the menu.

const LIGHT = { small: false, on: false, asked: /[?&]light\b/i.test(location.search + location.hash), chip: '', weak: false, last: 0, epoch: 0, world: 0 };
const LIGHT_CHIP = /intel.*\b(hd|uhd)\b(?!.*\b7[3-7]0\b)|\bgma\b|mali|adreno(?!.*(x[12]|[78]\d\d))|powervr|radeon.*\br[2-5]\b|swiftshader|llvmpipe|softpipe|basic render|software/i;

// ---------- Before anything is loaded: which computer is this? ----------

(function lightAsk() {
  let gl = null; const c = document.createElement('canvas'); c.width = c.height = 4;
  try { gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) { /* no 3D */ }
  if (!gl) { LIGHT.no3d = true; lightNo3d(); return; }
  try { const d = gl.getExtension('WEBGL_debug_renderer_info'); LIGHT.chip = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) { /* unknown */ }
  LIGHT.soft = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(LIGHT.chip);
  LIGHT.weak = LIGHT_CHIP.test(LIGHT.chip) && !(LIGHT.soft && navigator.webdriver); // a test machine without a graphics chip shall show the level it was asked for
  const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
  let was = null, own = null; try { own = localStorage.getItem('starfall.gfx'); was = JSON.parse(localStorage.getItem('starfall.speed')); } catch (e) { /* private window */ }
  if (LIGHT.asked) { try { localStorage.setItem('starfall.gfx', 'light'); } catch (e) { /* only for this visit */ } own = 'light'; }
  LIGHT.small = own ? own === 'light' : was && was.level ? was.level === 'light' && (LIGHT.weak || was.fell > 1) : LIGHT.weak; // a strong computer that fell down here once gets another chance
  LIGHT.keep = LIGHT.small ? 256 : (own ? own === 'low' : was && was.level ? was.level === 'low' : /intel.*\b(hd|uhd)\b/i.test(LIGHT.chip) && !LIGHT.soft) ? 1024 : 0; // pictures up to this size stay whole
})();

// Its own few lines of style: nothing blurred behind panels (that costs a small chip more than a hundred trees), and the three texts of this file.
{ const s = document.createElement('style'); s.textContent = `
  body[data-light] *, body[data-light] *::before, body[data-light] *::after { backdrop-filter: none !important; }
  #light-veil { position: fixed; inset: 0; z-index: 90; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; background: #05070d; color: #cfd8e6; text-align: center; font-size: 17px; line-height: 1.5; transition: opacity 0.6s; } #light-veil b { font-size: 26px; font-weight: 500; letter-spacing: 0.06em; color: #fff; } #light-veil.go { opacity: 0; }
  #light-way { position: fixed; right: 26px; bottom: 20px; z-index: 60; color: #aebccf; font: 14px/1.4 system-ui, sans-serif; text-decoration: underline; }
  #no-3d { position: fixed; inset: 0; z-index: 99; display: flex; flex-direction: column; justify-content: center; padding: 0 max(8vw, calc(50vw - 330px)); background: #070b14; color: #cfd8e6; font: 18px/1.6 system-ui, sans-serif; } #no-3d b { font-size: 26px; color: #fff; }`; document.head.appendChild(s); }

function lightNo3d() {
  const show = () => { const d = document.createElement('div'); d.id = 'no-3d'; d.innerHTML = '<b>This browser cannot draw 3D here.</b><p>Starfall needs WebGL. Most of the time it is only switched off:</p><p>In Chrome or Edge open Settings, System, switch on "Use graphics acceleration when available", and start the browser again. A current Chrome, Edge, Firefox or Safari works.</p>'; document.body.appendChild(d); };
  if (document.body) show(); else addEventListener('DOMContentLoaded', show);
}

// While loading takes long: one small line with the way out. It goes away with the title screen.
const LIGHT_WAIT = setTimeout(() => { if (LIGHT.no3d || LIGHT.small || LIGHT.ready || !document.body) return; const a = document.createElement('a'); a.id = 'light-way'; a.href = '?light'; a.textContent = 'Slow computer? Start the light version'; document.body.appendChild(a); LIGHT.line = a; }, 7000);

// ---------- Half-size pictures ----------
// Everything packed in a model arrives through createImageBitmap, the photographs through imageFromAsset (js/scenery.js) and folk.js, which ask lightImage().

// "Light" halves everything above 256. "Fast" halves only what is larger than 1024: at its 0.95 million points a head or a dragon never shows more. The other two: nothing.
// Leaves, hair, ferns stay whole: shrinking loses the colour under the transparent points, and every leaf gets a black rim. The first bytes of the file tell.
const lightClear = b => (b[0] === 0x52 ? b[15] === 0x4c || b[15] === 0x58 && (b[20] & 16) > 0 : b[0] === 0x89 ? b[25] === 4 || b[25] === 6 : false); // webp (lossless, or extended with alpha), png
if (typeof createImageBitmap === 'function') {
  const make = window.createImageBitmap.bind(window);
  window.createImageBitmap = function (src, ...a) {
    const r = make(src, ...a); if (!LIGHT.keep || !(src instanceof Blob)) return r; const clear = src.slice(0, 32).arrayBuffer().then(q => lightClear(new Uint8Array(q)));
    return Promise.all([r, clear]).then(([b, whole]) => (whole || Math.max(b.width, b.height) <= LIGHT.keep || a.length > 1 ? b : make(b, { resizeWidth: Math.max(1, b.width >> 1), resizeHeight: Math.max(1, b.height >> 1), resizeQuality: 'medium', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(q => { b.close(); return q; }, () => b)));
  };
}
// An image or a canvas at half size (a canvas), or the same thing if the level is another one.
function lightImage(img) {
  if (!LIGHT.keep || !img || Math.max(img.width, img.height) <= LIGHT.keep) return img;
  const at = img.src ? img.src.indexOf(';base64,') : -1; if (at > 0) { const t = atob(img.src.slice(at + 8, at + 8 + 44)); if (lightClear(Uint8Array.from(t, c => c.charCodeAt(0)))) return img; }
  const c = document.createElement('canvas'); c.width = Math.max(1, img.width >> 1); c.height = Math.max(1, img.height >> 1); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
}

// ---------- Cheap materials ----------

const LIGHT_SKY = new Float32Array(24); // top, horizon, ground; light from above, from the side, from below; colour and direction of the sun's own part
function lightShaders() {
  const C = THREE.ShaderChunk, put = (chunk, a, b) => { if (!C[chunk].includes(a)) { console.warn('Light: this piece of three.js has changed:', chunk); return; } C[chunk] = C[chunk].replace(a, b); };
  const either = (chunk, a, cheap) => put(chunk, a, `#ifdef LITE\n${cheap}\n#else\n${a}\n#endif`);
  // One soft step between four points of the shadow picture instead of sixteen looks.
  put('shadowmap_pars_fragment', 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', `vec2 lp = shadowCoord.xy * shadowMapSize - 0.5, lf = fract( lp ), lt = 1.0 / shadowMapSize, lu = ( floor( lp ) + 0.5 ) * lt;
    lf = smoothstep( 0.0, 1.0, lf );
    shadow = mix( mix( texture2DCompare( shadowMap, lu, shadowCoord.z ), texture2DCompare( shadowMap, lu + vec2( lt.x, 0.0 ), shadowCoord.z ), lf.x ), mix( texture2DCompare( shadowMap, lu + vec2( 0.0, lt.y ), shadowCoord.z ), texture2DCompare( shadowMap, lu + lt, shadowCoord.z ), lf.x ), lf.y );`);
  // The shine of a light: the full one without its two square roots (Hammon's short form for the shadowing of rough ground). The edge reflection stays exact: it is what makes stones shine under a low light.
  either('bsdfs', `float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );`, `{ float la = roughness * roughness, la2 = la * la; vec3 lh = normalize( lightDir + viewDir ); float ln = saturate( dot( normal, lh ) ), lv = saturate( dot( viewDir, lh ) ), nl = saturate( dot( normal, lightDir ) ), nv = saturate( dot( normal, viewDir ) ), ld = ln * ln * ( la2 - 1.0 ) + 1.0;
	  return F_Schlick( f0, f90, lv ) * min( la2 * 0.15915 / ( ld * ld * max( mix( 2.0 * nl * nv, nl + nv, la ), 0.001 ) ), 60.0 ); }
	float alpha = 0.0, dotNL = 0.0; vec3 halfDir = normal;`);
  // The light of the sky: the same colours from which js/gfx.js makes its environment picture, worked out instead of looked up in a blurred cube.
  put('envmap_physical_pars_fragment', '#if defined( USE_ENVMAP )', `#if defined( USE_ENVMAP )
  #ifdef LITE
  uniform vec3 uLite[ 8 ];
  vec3 liteAll( vec3 n ) { return mix( uLite[ 4 ], n.y > 0.0 ? uLite[ 3 ] : uLite[ 5 ], abs( n.y ) ) + uLite[ 6 ] * max( dot( n, uLite[ 7 ] ), 0.0 ); }
  vec3 liteSky( vec3 d, float rough ) { float k = sqrt( abs( d.y ) ); return mix( d.y > 0.0 ? mix( uLite[ 1 ], uLite[ 0 ], k ) : mix( uLite[ 1 ], uLite[ 2 ], k ), liteAll( d ), rough ); }
  #endif`);
  either('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 );', 'vec4 envMapColor = vec4( liteAll( worldNormal ), 1.0 );');
  either('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', 'vec4 envMapColor = vec4( liteSky( reflectVec, roughness ), 1.0 );');
  // Clouds passing over the land: only the large waves of the full ones, so that their shadows lie at the same places.
  const cloud = /float cloudShade\(vec3 w\) \{/; if (cloud.test(C.lights_pars_begin)) C.lights_pars_begin = C.lights_pars_begin.replace(cloud, `$&
    #ifdef LITE
      { vec2 lp = (w.xz + uCloud.xy) * 0.062; float l1 = sin(lp.x + 1.7 * sin(lp.y * 0.71)) * cos(lp.y * 0.93 + 1.3 * sin(lp.x * 0.57)), ls = 1.0 - uCloud.z * smoothstep(-0.05, 0.75, l1); if (uCloud.w > 0.0) { vec2 lq = w.xz * 1.15 + 0.05 * uCloud.xy; ls *= 1.0 - uCloud.w * (1.0 - smoothstep(-0.35, 0.45, sin(lq.x + 1.9 * sin(lq.y * 0.83)) * cos(lq.y * 1.07 + 1.6 * sin(lq.x * 0.69)) * 1.3)); } return ls; }
    #endif
`);
  for (const k of ['standard', 'physical']) if (THREE.ShaderLib[k]) THREE.ShaderLib[k].uniforms.uLite = { value: LIGHT_SKY };
  lightLand();
}

// The colours of uLite, from the uniforms of the environment scene (js/gfx.js calls this instead of blurring a new picture).
function lightSky(u) {
  const S = LIGHT_SKY, t = u.top.value, h = u.horizon.value, g = u.ground.value, s = u.sunColor.value, mix3 = (a, b, k) => [a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k];
  S.set([t.r, t.g, t.b, h.r, h.g, h.b, g.r, g.g, g.b]);
  // Seen with the weight of the cosine, the sky above is 4/5 top (the mean of sin^0.5 is 0.8), the land below 0.85 ground.
  const up = mix3(h, t, 0.8), down = mix3(h, g, 0.85), side = mix3(h, t, 0.53).map((v, i) => (v + mix3(h, g, 0.65)[i]) / 2); S.set(up, 9); S.set(side, 12); S.set(down, 15);
  S.set([s.r * 0.293, s.g * 0.293, s.b * 0.293], 18); u.sunDir.value.toArray(S, 21);
}

// ---------- Sound ----------
// Its thread took 26 to 28 % of a fast core, on every level alike: on an old laptop most of one of its two. Two halls ring all the time (1.8 and 3.4 seconds long),
// and everything is worked out 44 100 or 48 000 times a second. Here: 32 000 (all up to 16 kHz stays), and halls of one second.

if (LIGHT.small && window.AudioContext) {
  const A = window.AudioContext, B = BaseAudioContext.prototype, hall = B.createConvolver, own = Object.getOwnPropertyDescriptor(ConvolverNode.prototype, 'buffer'), most = AudioParam.prototype;
  window.AudioContext = class extends A { constructor(o) { super(Object.assign({ sampleRate: 32000 }, o)); } };
  B.createConvolver = function () {
    const c = hall.call(this), ctx = this; if (!own || !(ctx instanceof A)) return c;
    Object.defineProperty(c, 'buffer', { get() { return own.get.call(c); }, set(b) { const n = b ? Math.min(b.length, Math.round(b.sampleRate)) : 0; if (!b || n === b.length) { own.set.call(c, b); return; }
      const s = ctx.createBuffer(b.numberOfChannels, n, b.sampleRate); for (let k = 0; k < b.numberOfChannels; k++) { const x = s.getChannelData(k), y = b.getChannelData(k); for (let i = 0; i < n; i++) x[i] = y[i] * Math.min(1, (n - i) / n * 2.2); } own.set.call(c, s); } });
    return c; };
  for (const k of ['setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime']) { const f = most[k]; most[k] = function (v, ...a) { return f.call(this, v > this.maxValue ? this.maxValue : v, ...a); }; } // an open filter says 18 000, more than there is here
}

// ---------- Surfaces that need a cheap version of their own ----------
// Each keeps the uniforms and the corners of the full one and only gets another way to paint.

function lightLand() {
  const own = (name, cheap) => { const make = window[name]; if (typeof make !== 'function') return; window[name] = function () {
    const m = make.apply(this, arguments); if (!m || m.userData.lite) return m; m.userData.lite = true; const full = m.onBeforeCompile;
    m.onBeforeCompile = function (s, r) { const plain = s.fragmentShader; full.call(this, s, r); if (r && r.shadowMap.type === THREE.BasicShadowMap) { const f = cheap(plain, s, arguments[0]); if (f) s.fragmentShader = f; } };
    return m; }; };
  // The mountains at the edge of the world: 60 times 2880 triangles in every picture, wherever one looks. A coarser net over the same corners shows the same ridges.
  { const peak = window.ridgedPeak; window.ridgedPeak = function () { const g = peak.apply(this, arguments), A = 72, N = 20; if (!LIGHT.on || g.attributes.position.count !== A * (N + 1)) return g; const ix = []; for (let j = 0; j < N; j += 4) for (let i = 0; i < A; i += 4) { const p = j * A + i, q = j * A + (i + 4) % A, d = A * 4; ix.push(p, q, p + d, q, q + d, p + d); } g.setIndex(ix); return g; }; }
  // The land: one photograph and its large copy, the trails, and rock from the one side it faces most, without relief.
  own('terrainMaterial', (plain, s) => {
    if (!s.uniforms.uRock || !s.uniforms.uMud) return null; const hot = /attribute float hot/.test(s.vertexShader);
    return `uniform sampler2D uRock, uMud; uniform vec3 uRockCol; uniform float uM, uGrey, uBlowT, uRoll, uRollV; uniform vec4 uBlow; varying vec2 vBlend; varying vec3 vWp; varying vec3 vWn; ${hot ? 'varying float vHot;' : ''}\n` + plain
      .replace('#include <map_fragment>', `
        vec3 ga = texture2D(map, uRollV > 0.0 ? vec2(vUv.x, vUv.y) : vUv, uRollV > 0.0 ? 1.5 : 0.0).rgb, gb = texture2D(map, vUv * 0.31 + 0.37).rgb, gnd = ga * (0.45 + 0.75 * gb);
        if (vBlend.x > 0.02) { vec3 md = texture2D(uMud, vWp.xz * 0.3).rgb; gnd = mix(gnd, md * md * 1.15, smoothstep(0.25, 0.75, vBlend.x + (ga.g - 0.62) * 0.7) * 0.85); }
        { float pa = sin(vWp.x * 0.18 + 1.6 * sin(vWp.z * 0.145)) * cos(vWp.z * 0.2); gnd *= mix(vec3(0.86, 0.90, 0.92), vec3(1.16, 1.06, 0.90), smoothstep(-0.9, 0.9, pa)); }
        if (uBlow.a > 0.0) { float lw = (vWp.x + uRoll * 0.6) * 0.33 - uBlowT * 1.9, lz = vWp.z * 2.6; gnd *= 1.0 + uBlow.rgb * smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(lz + 1.7 * sin(lw)) * sin(lw * 0.61 + lz * 0.17)) * 0.6; }
        if (uGrey > 0.9) gnd = mix(gnd, vec3(dot(gnd, vec3(0.34))), 0.85);
        diffuseColor.rgb *= gnd; float gRock = 0.0; vec3 gRockCol = vec3(0.0);
        if (vBlend.y > 0.03) {
          vec3 rp = vWp * 0.21, an = abs(vWn); vec3 ru = an.x > an.y && an.x > an.z ? vec3(rp.zy, 0.4) : an.y > an.z ? vec3(rp.xz, 0.0) : vec3(rp.xy, 0.2); // the same places in the photograph as the full one: light and dark lie where they always lie
          vec3 rk = texture2D(uRock, ru.xy).rgb, rk2 = texture2D(uRock, ru.xy * 0.23 + ru.z).rgb; rk = mix(rk, vec3(dot(rk, vec3(0.36))), uGrey); rk2 = mix(rk2, vec3(dot(rk2, vec3(0.36))), uGrey);
          float strata = 0.8 + 0.2 * sin(vWp.y * 3.1 + rk2.g * 7.0); gRock = smoothstep(0.3, 0.6, vBlend.y + (rk2.g - 0.6) * 0.9); gRockCol = uRockCol * rk * (0.35 + 1.0 * rk2) * strata;
        }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n { float gl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), gn = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) / max(diffuseColor.g, 0.001) * 4.0, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gl) * vec3(0.98, 1.0, 0.72), 0.27 * gn) * mix(1.0, 0.9, gn); } diffuseColor.rgb = mix(diffuseColor.rgb, gRockCol * (0.4 + 0.6 * smoothstep(0.0, 0.5, dot(vColor.rgb, vec3(0.6)))), gRock);')
      .replace('#include <normal_fragment_maps>', '')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (hot ? '\n { float hk = vHot * vHot; totalEmissiveRadiance += (0.05 + diffuseColor.rgb * 2.6) * vec3(1.0, 0.34, 0.07) * hk; }' : ''));
  });
}

// ---------- The sky as a panorama ----------

const LIGHT_PANO = { w: 2048, h: 512, parts: 32, at: 0, sig: null, low: -0.16 };
function lightPano() {
  if (window.__skip) return; // a test that counts pictures without drawing them
  const P = LIGHT_PANO, r = R.renderer, U = R.skyUniforms, src = R.sky.material; if (!src || !src.isShaderMaterial) return;
  if (!P.rt) {
    P.rt = new THREE.WebGLRenderTarget(P.w, P.h, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    // A fine net whose corners carry their direction: across = all round, up = from a little below the horizon to straight up, with more room near the horizon.
    const nx = 96, ny = 48, pos = [], dir = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * TAU, v = j / ny, e = P.low + (Math.PI / 2 - P.low) * v * v; pos.push(i / nx * 2 - 1, v * 2 - 1, 0); dir.push(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lookAt', new THREE.Float32BufferAttribute(dir, 3)); g.setIndex(idx);
    P.net = new THREE.Mesh(g); P.net.frustumCulled = false; P.scene = new THREE.Scene(); P.scene.add(P.net); P.mats = new Map();
    P.show = new THREE.ShaderMaterial({ uniforms: { tSky: { value: P.rt.texture } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: src.vertexShader,
      fragmentShader: `uniform sampler2D tSky; varying vec3 vDir; void main() { vec3 d = normalize(vDir); float e = asin(clamp(d.y, -1.0, 1.0)); vec2 uv = vec2(atan(d.z, d.x) * 0.15915494, sqrt(clamp((e - ${P.low.toFixed(3)}) / ${(Math.PI / 2 - P.low).toFixed(5)}, 0.0, 1.0)));
        gl_FragColor = vec4(textureLod(tSky, uv, 0.0).rgb, 1.0); }` });
  }
  let m = P.mats.get(src); if (!m) { m = new THREE.ShaderMaterial({ uniforms: src.uniforms, defines: Object.assign({}, src.defines), vertexShader: 'attribute vec3 lookAt; varying vec3 vDir; void main() { vDir = lookAt; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: src.fragmentShader, side: THREE.DoubleSide, depthTest: false, depthWrite: false }); P.mats.set(src, m); }
  // A new world, a jump in time, a film: all at once. Otherwise one narrow strip.
  const now = [U.top.value.r, U.top.value.b, U.horizon.value.r, U.horizon.value.g, U.sunDir.value.x, U.sunDir.value.y, U.sunColor.value.r, U.night.value, U.cover.value, U.bodyA.value.x, U.bodyA.value.w, U.behind.value], far = !P.sig || P.src !== src || now.some((v, i) => Math.abs(v - P.sig[i]) > 0.06), n = far ? P.parts : 1;
  if (far) { P.at = 0; P.src = src; } if (far || P.at === 0) P.sig = now;
  const was = r.getRenderTarget(), auto = r.autoClear, flash = U.flash && U.flash.value.w; if (flash) U.flash.value.w = 0; P.net.material = m; r.autoClear = false;
  const sw = P.w / P.parts; P.rt.scissorTest = true; P.rt.scissor.set(P.at * sw, 0, n * sw, P.h); r.setRenderTarget(P.rt); r.render(P.scene, POST.cam); r.setRenderTarget(was); r.autoClear = auto; if (flash) U.flash.value.w = flash;
  P.at = (P.at + n) % P.parts;
}
// Round the drawing of the world: the panorama takes the place of the sky for this one picture.
function lightDraw(draw) {
  if (!LIGHT.on || !R.sky || !R.scene.children.includes(R.sky)) { draw(); return; }
  lightPano(); const m = R.sky.material; if (LIGHT_PANO.show && m && m.isShaderMaterial) R.sky.material = LIGHT_PANO.show; try { draw(); } finally { R.sky.material = m; }
}

// ---------- The last pass ----------
// The same colours, without looking up glow and shafts that are not drawn on this level. What is not found stays in.

// The two painted pieces of js/paint.js and the mist of js/mood.js, for a small graphics chip. The same uniforms, the same places and the same colours; what is
// gone: the strokes of the brush, colour gathering in the shade, the hatching in the black place, the wet reflection of a light, three of the six lights, the engraving (nobody asks for it).
const LITE_HEAD = `
  float liteL(vec2 uv) { vec3 q = texture2D(tScene, uv).rgb; float l = dot(q, vec3(0.3, 0.6, 0.1)); return l / (0.25 + l); }
  // Edges: where light and dark meet hard, a point takes some of its neighbour across the edge. Five looks, instead of drawing everything twice.
  vec3 liteEdge(vec2 uv) { vec3 c = texture2D(tScene, uv).xyz; float m = dot(c, vec3(0.3, 0.6, 0.1)); m = m / (0.25 + m); float a = liteL(uv + px * vec2(-0.5, -0.5)), b = liteL(uv + px * vec2(0.5, -0.5)), d = liteL(uv + px * vec2(-0.5, 0.5)), e = liteL(uv + px * vec2(0.5, 0.5)), lo = min(m, min(min(a, b), min(d, e))), hi = max(m, max(max(a, b), max(d, e)));
    if (hi - lo < max(0.045, hi * 0.11)) return c; vec2 dir = vec2(-((a + b) - (d + e)), (a + d) - (b + e)); float s = 1.0 / (min(abs(dir.x), abs(dir.y)) + 0.03); dir = clamp(dir * s, -6.0, 6.0) * px;
    return min((texture2D(tScene, uv + dir * 0.17).rgb + texture2D(tScene, uv - dir * 0.17).rgb + texture2D(tScene, uv + dir * 0.45).rgb + texture2D(tScene, uv - dir * 0.45).rgb) * 0.25, max(c * 4.0, vec3(4.0))); }
  float liteCloud(vec2 p) { return fxNoise(p) * 0.62 + fxNoise(p * 2.6 + 5.1) * 0.38; }
  vec3 liteWash(vec3 dir, float day) { // fxSky with four looks into the noise instead of thirty
    float h = max(dir.y, 0.0), night = paintSky.x, sun = max(dot(normalize(dir.xz + 1e-4), normalize(sunAt.xz + 1e-4)), 0.0); vec3 lightC = vec3(0.0), darkC = vec3(0.0);
    if (day > 0.0) {
      float warm = pow(sun, 3.0) * exp(-h * 2.6); vec2 q = dir.xz / (h + 0.18) * 0.8 + vec2(time * 0.006, 4.0); float n = liteCloud(q), up = liteCloud(q + vec2(0.10) + normalize(sunAt.xz + 1e-4) * 0.14);
      vec3 c = mix(vec3(0.50, 0.52, 0.46), vec3(0.17, 0.30, 0.42), smoothstep(0.0, 0.5, h)) + vec3(0.78, 0.50, 0.20) * warm + vec3(0.24, 0.15, 0.05) * exp(-h * 3.0) * (0.4 + 0.6 * sun); vec3 cloud = mix(vec3(0.105, 0.125, 0.145), vec3(0.34, 0.36, 0.36), smoothstep(0.02, 0.35, up - n + 0.16)) + vec3(1.0, 0.66, 0.30) * smoothstep(0.62, 0.44, n) * (0.16 + 0.75 * warm);
      c = mix(c, cloud, smoothstep(0.40, 0.60, n) * 0.94); lightC = mix(c, c * vec3(0.16, 0.20, 0.32), night);
    }
    if (day < 1.0) {
      vec2 q = dir.xz / (h + 0.16) * 0.9 + vec2(time * 0.010, time * 0.004); float n = liteCloud(q), low = liteCloud(q * 2.1 + 13.0);
      vec3 c = mix(vec3(0.150, 0.200, 0.195), vec3(0.030, 0.048, 0.056), smoothstep(0.0, 0.55, h)); c *= mix(0.42, 1.55, smoothstep(0.30, 0.68, n)); c = mix(c, vec3(0.012, 0.018, 0.022), 0.72 * smoothstep(0.52, 0.72, low) * smoothstep(0.03, 0.2, h));
      float slit = exp(-pow(abs(h - 0.055 - 0.02 * n) * 17.0, 2.0)) * pow(sun, 5.0), halo = pow(sun, 3.0) * exp(-h * 5.5); c += vec3(0.86, 0.70, 0.42) * (slit * 0.55 + halo * 0.16) * (1.0 - 0.75 * night);
      c *= 1.0 - 0.45 * night; c += vec3(0.62, 0.70, 0.80) * paintMood.y * (0.25 + 0.75 * smoothstep(0.35, 0.65, n)); darkC = c;
    }
    return mix(darkC, lightC, day);
  }
`;
const LITE_PICK = `
        vec2 fxUv = uv; float fxFig = 1.0, fxHere = 0.0, fxRound = 0.0, fxInk = 0.0; if (fxOn > 0.5 && fx.x > 0.0) { // a body of ink has no fixed outline
          fxFig = texture2D(tScene, uv).a; vec2 g = gl_FragCoord.xy; fxInk = max(fxMark(uv), fxMark(uv + (vec2(fxNoise(g * 0.06 + time * 0.7), fxNoise(g * 0.06 + 17.0 - time * 0.6)) - 0.5) * px * 30.0));
        }`;
const LITE_TAIL = `
        if (fxOn > 0.5) { c = max(c, 0.0);
          float z = fxZ(uv), far = fxFar(z); vec3 ray = eyeZ + eyeX * (uv.x * 2.0 - 1.0) + eyeY * (uv.y * 2.0 - 1.0), at = eye + ray * far, dir = normalize(ray); bool sky = z > 0.99995;
          float d = 1e4, out_ = 0.0, hole = 1.0, guard = 0.0, day = paintMood.x, nz = paintSky.x, fig = smoothstep(0.55, 0.85, fxFig), tooth = fxHash(floor(gl_FragCoord.xy * 0.9)), high = at.y - mistY;
          float n1 = 0.5, big = 0.5; if (!sky) { n1 = fxNoise(at.xz * 0.32 + vec2(time * 0.05, -time * 0.04)); big = fxNoise(at.xz * 0.13) * 0.65 + n1 * 0.35; } // two looks into the noise serve everything below
          if (fx.x > 0.0 && !sky) { // whoever carries a light throws it on what is near, and holds the black back
            vec3 add = vec3(0.0); for (int i = 0; i < 3; i++) if (lamps[i].z > 0.0) { vec3 q = vec3(lamps[i].x, lampC[i].w, lamps[i].y) - at; float q2 = dot(q, q), far2 = lamps[i].z * lamps[i].z * 4.0; if (q2 < far2) { add += lampC[i].rgb * 0.62 / (1.5 + q2 * 0.20) * (1.0 - q2 / far2); guard = max(guard, 1.0 - smoothstep(lamps[i].z * 0.72, lamps[i].z, length(q.xz) + (n1 - 0.5) * 1.8)); } }
            add /= 1.0 + 0.8 * max(add.r, max(add.g, add.b)); c += (c * 3.4 + 0.035) * add * (1.0 - 0.7 * day) * mix(1.25, 0.2, fig);
          }
          float lum = dot(c, vec3(0.3, 0.59, 0.11));
          if (bare.w > 0.0 && !sky) { // the black place, its edge that never keeps still, its veins over the ground, and the colour that comes back
            float r = length(at.xz - bare.xy), reach = bare.z + 2.6 + 7.0 * paintMood.z; d = r + max(at.y - eye.y, 0.0) * 0.30 + (n1 - 0.5) * 6.0; out_ = 1.0 - smoothstep(bare.z - 1.6, bare.z - 0.2, d);
            out_ = max(out_, smoothstep(0.80, 0.92, 1.0 - abs(n1 * 2.0 - 1.0)) * (1.0 - smoothstep(bare.z - 1.0, reach, r)) * (1.0 - smoothstep(0.5, 1.4, high))); out_ *= (1.0 - guard) * (1.0 - 0.92 * fig);
            if (painted > 0.0) { float f = d + (big - 0.5) * 5.5 * smoothstep(0.0, 4.0, painted); hole = smoothstep(painted - 0.5, painted + 0.7, f); d = f; day = max(day, (1.0 - smoothstep(painted - 6.0, painted + 1.0, f)) * bare.w); }
          }
          if (fx.x > 0.0) {
            float strong = bare.w > 0.0 ? max(bare.w * (1.0 - smoothstep(bare.z, bare.z + 9.0, d)) * step(painted, 0.0), painted > 0.0 ? 1.0 - smoothstep(1.0, 11.0, abs(d - painted)) : 0.0) : 0.0, much = mix(fx.x, 1.0, 0.8 * strong), rich = paintSky.w; vec3 w;
            if (sky) { w = liteWash(dir, day); if (paintSky.z > 0.0) { vec4 q = fxBow(dir); w += q.rgb * q.a * paintSky.z * 0.26; } }
            else {
              float v = max(max(c.r, max(c.g, c.b)), 0.004), blade = 1.0 - smoothstep(0.1, 0.2, abs(fxFig - 0.5)), rim = far < 70.0 ? fxEdge(uv, mix(1.0, 1.4, fig)) * mix(0.45, 0.8, fig) * (1.0 - 0.9 * blade) * smoothstep(70.0, 30.0, far) : 0.0; vec3 hue = c / v, wd = vec3(0.0), wl = vec3(0.0);
              if (day > 0.0) { // the morning after: gold where the low sun falls, deep cold green where it does not
                float t = clamp(v * mix(1.75, 1.22, rich), 0.0, 1.0) * mix(0.88 + 0.22 * big, 1.0, fig); wl = pow(hue, vec3(mix(0.95, 1.05, fig) + 0.22 * rich)) * t; wl = mix(vec3(dot(wl, vec3(0.3, 0.59, 0.11))), wl, 1.0 + 0.10 * rich);
                wl *= mix(vec3(0.70, 0.90, 1.02), vec3(1.26, 1.03, 0.72), smoothstep(0.05, 0.50, t)); wl += vec3(0.020, 0.034, 0.038) * (1.0 - t); wl *= 0.94; float warm = pow(max(dot(normalize(dir.xz + 1e-4), normalize(sunAt.xz + 1e-4)), 0.0), 3.0);
                wl = mix(wl, mix(vec3(0.34, 0.37, 0.31), vec3(0.98, 0.72, 0.38), warm), smoothstep(12.0, 110.0, far) * mix(0.42, 0.72, warm)); wl *= (1.0 - 0.315 * rim) * mix(1.0, 0.42, nz);
              }
              if (day < 1.0) { // the storm: deep green and blue in the shade, a dull gold where the sun still gets through, ink along every edge
                float t = clamp(v * 1.18, 0.0, 1.0) * mix(0.80 + 0.30 * big, 1.0, fig); t = mix(t, t * t * (3.0 - 2.0 * t), 0.55); wd = pow(hue, vec3(mix(0.85, 1.0, fig))) * t; wd = mix(vec3(dot(wd, vec3(0.3, 0.59, 0.11))), wd, 0.92);
                wd *= mix(vec3(0.60, 0.90, 1.02), vec3(1.20, 1.01, 0.74), smoothstep(0.10, 0.62, t)); wd += (vec3(0.010, 0.022, 0.028) + vec3(0.016, 0.022, 0.020) * smoothstep(2.2, 0.0, high) * smoothstep(60.0, 12.0, far)) * (1.0 - t);
                { float up_ = 1.0 - clamp(-dir.y, 0.0, 1.0); wd += vec3(0.040, 0.053, 0.053) * smoothstep(1.1, 0.0, high) * (1.0 - fig) * (0.35 + 0.65 * big) * (0.7 + 1.1 * up_ * up_ * up_); } // the wet ground gives back a little of the sky
                wd *= 0.92; wd = mix(wd, c * vec3(1.18, 0.96, 0.70), smoothstep(0.80, 0.98, max(lum, v * 0.92)) * 0.9); wd *= 1.0 - 0.53 * rim; wd += vec3(0.42, 0.50, 0.58) * paintMood.y * (0.25 + 0.75 * t) * 0.55;
              }
              w = mix(wd, wl, day); if (paintSky.z > 0.0 && far > 40.0) { vec4 q = fxBow(dir); w += q.rgb * q.a * paintSky.z * 0.10 * smoothstep(40.0, 80.0, far); }
            }
            w += (tooth - 0.5) * mix(0.016, 0.034, day); c = mix(c, w, much);
            if (paintMood.w > 0.0) { vec2 m = min(vUv, 1.0 - vUv) / px; float edge = min(m.x, m.y) + (fxNoise(gl_FragCoord.xy * 0.03) - 0.5) * 26.0; c = mix(c * (1.0 - 0.16 * smoothstep(20.0, 9.0, edge) * paintMood.w), mix(vec3(0.030, 0.034, 0.042), vec3(0.965, 0.95, 0.91), paintMood.x), smoothstep(9.0, 3.0, edge) * paintMood.w); }
          }
          float ink = max(out_ * hole * bare.w, sky ? 0.0 : fxInk);
          if (ink > 0.001) { // black: only the bright line where one thing ends in front of another is scratched into it
            vec3 p = vec3(0.028, 0.029, 0.038) + (tooth - 0.5) * 0.014 + c * 0.055; p = mix(p, vec3(0.74, 0.72, 0.66), clamp(fxEdge(uv, 1.0) + 0.16 * smoothstep(0.25, 0.7, lum) * smoothstep(60.0, 20.0, far), 0.0, 1.0) * mix(0.62, 0.30, smoothstep(20.0, 60.0, far)));
            p += vec3(0.13, 0.16, 0.21) * (1.0 - smoothstep(0.0, 0.5, abs(ink - 0.5))); if (painted > 0.0) p += c / max(max(c.r, max(c.g, c.b)), 0.02) * 0.3 * (1.0 - smoothstep(0.0, 4.5, d - painted)); c = mix(c, p, ink);
          }
          if (fx.x > 0.0 && !sky) { // mist as high as a knee
            float m = exp(-max(high, 0.0) * 1.25) * (1.0 - exp(-max(far - 2.2, 0.0) * 0.085)) * (0.34 + 0.52 * n1); vec3 air_ = mix(mix(vec3(0.225, 0.290, 0.290), vec3(0.150, 0.160, 0.185), out_) + vec3(0.25) * paintMood.y, vec3(0.62, 0.52, 0.34) * mix(1.0, 0.3, nz), day * hole + day * (1.0 - step(0.001, bare.w)) * (1.0 - hole));
            c = mix(c, air_, clamp(m, 0.0, 0.66) * mix(1.0, 0.45, day));
          }
          if (paleK > 0.0) { // light and mist behind something tall: without it the Queen would be black on black
            float s_ = dot(pale.xz - eye.xz, dir.xz) / max(dot(dir.xz, dir.xz), 1e-4), beyond = sky ? 1.0 : smoothstep(s_ + 8.0, s_ + 19.0, far); if (s_ > 0.0 && beyond > 0.0) {
              vec3 near_ = eye + dir * s_; float side = length(near_.xz - pale.xz) / pale.w, high_ = (near_.y - pale.y) / (pale.w * 1.25), across = (near_.x - pale.x) * dir.z - (near_.z - pale.z) * dir.x, body = smoothstep(1.35, 0.05, length(vec2(side, max(high_, 0.0)))); if (body > 0.0) {
              float turn = atan(across, near_.y - pale.y - pale.w * 1.5), ray_ = 0.62 + 0.37 * fxNoise(vec2(turn * 13.0, time * 0.06)), roll = fxNoise(vec2(across + time * 0.5, near_.y * 1.5 - time * 0.2) * 0.11), a = body * smoothstep(0.12, 0.62, roll + body * 0.55);
              vec3 light_ = mix(mix(vec3(0.13, 0.17, 0.18), vec3(0.66, 0.73, 0.70), body * body), mix(vec3(0.42, 0.30, 0.16), vec3(1.0, 0.80, 0.48), body * body) * mix(1.0, 0.3, nz), paintMood.x) * ray_ * (1.0 + 1.6 * paintMood.y);
              c = mix(c, light_, clamp(a, 0.0, 0.96) * beyond * paleK * (sky ? 1.0 : 1.0 - 0.6 * guard)); }
            }
          }
          if (painted > 0.0 && bare.w > 0.0) c += (c * vec3(1.3, 1.0, 0.6) + vec3(0.13, 0.095, 0.04)) * (1.0 - smoothstep(0.0, 2.6, abs(d - painted - 0.2))) * (1.0 - hole) * bare.w; // the wet edge
        }`;
// Mist that thins with height, worked out in one step instead of six along the way; one look into the noise tears it.
const LITE_AIR = `
        if (air.x > 0.0) {
          float z = fxZ(uv), far = fxFar(z); vec3 ray = eyeZ + eyeX * (uv.x * 2.0 - 1.0) + eyeY * (uv.y * 2.0 - 1.0); float len = length(ray), L = min(z > 0.99995 ? 1e4 : far * len, air.w), top_ = max(eye.y - airMove.z, 0.0); vec3 dir = ray / len;
          float down = dir.y < -1e-4 ? min(L, top_ / -dir.y) : L, k = dir.y * air.y, s_ = abs(k * down) < 1e-3 ? down : (1.0 - exp(-k * down)) / k, sum = exp(-top_ * air.y) * s_ + (L - down); vec2 w = (eye + dir * L * 0.35).xz + airMove.xy;
          sum *= mix(1.0, smoothstep(0.30, 0.72, fxNoise(w * 0.06)) * 2.0, air.z * 0.6); float a = 1.0 - exp(-sum * air.x), ph = max(dot(dir, airDir), 0.0); ph *= ph * ph * ph * ph; c = mix(c, airCol + airSun * ph, a);
        }`;

// The last pass on "Light": colours, film and danger as always; no bloom, rays, lens and shade pictures (nobody drew them), and the cheap pieces from above.
function lightComp() {
  if (LIGHT.comp) return LIGHT.comp; const m = POST.comp; let f = m.fragmentShader;
  const put = (a, b, name) => { const g = typeof a === 'string' ? f.includes(a) : a.test(f); if (!g) console.warn('Light: this piece of the last pass has changed:', name); f = f.replace(a, () => b); };
  put(PAINT_PICK, LITE_PICK, 'pick'); put(PAINT_TAIL, LITE_TAIL, 'tail'); put(MOOD_AIR, LITE_AIR, 'air'); put('void main() {', LITE_HEAD + '\n void main() {', 'main'); put(/c = mix\(texture2D\(tScene, fxUv\)[^;]*;/, 'c = liteEdge(fxUv);', 'brush'); put('c = texture2D(tScene, uv).rgb;', 'c = liteEdge(uv);', 'edges');
  for (const a of [/vec3 b = texture2D\(tBloom1, uv\)[^;]*;/, /c \+= b \* strength \* [^;]*;/, /vec2 rp = px \* 3\.2; c \+= rayCol[^;]*;/, /if \(lens > 0\.0\) \{[^}]*\}/]) put(a, '', String(a));
  return (LIGHT.comp = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: f, defines: m.defines, depthTest: false, depthWrite: false }));
}

// ---------- Pictures of a world that was left (all levels) ----------
// freeWorld() (js/render3d.js) gives the shapes back, the pictures stayed for good: 414 MB on the first world, 645 after the third. Some seconds after a new world
// was built, every picture that nothing in it uses leaves the graphics card. The picture itself stays in the page: needed again, three.js sends it again.
const ON_CARD = new Set(), ON_WORK = new Set(), GIVE = { wait: 0, bound: null, freed: 0, programs: 0 };
{ const P = THREE.Texture.prototype, E = THREE.EventDispatcher.prototype; // three.js listens to "dispose" from the moment it sends a picture until it takes it back
  P.addEventListener = function (t, f) { if (t === 'dispose') ON_CARD.add(this); return E.addEventListener.call(this, t, f); };
  P.removeEventListener = function (t, f) { if (t === 'dispose') ON_CARD.delete(this); return E.removeEventListener.call(this, t, f); };
  const M = THREE.Material.prototype; // the same for materials: from their first program until it is given back
  M.addEventListener = function (t, f) { if (t === 'dispose') { ON_WORK.add(this); this.seen = LIGHT.world; } return E.addEventListener.call(this, t, f); };
  M.removeEventListener = function (t, f) { if (t === 'dispose') ON_WORK.delete(this); return E.removeEventListener.call(this, t, f); }; }
function giveSoon() { // from now on note which pictures are really bound
  GIVE.wait = 100; if (GIVE.bound) { GIVE.bound.clear(); return; } GIVE.bound = new Set(); const gl = R.renderer.getContext(), real = gl.bindTexture;
  gl.bindTexture = function (kind, t) { if (t) GIVE.bound.add(t); return real.call(gl, kind, t); }; GIVE.stop = () => { delete gl.bindTexture; if (gl.bindTexture !== real) gl.bindTexture = real; GIVE.bound = null; };
}
// What was painted on the card itself (targets, the distances of the picture, copies of the screen) has no original in the page: thrown away it would be lost for good.
const onlyThere = t => t.isRenderTargetTexture || t.isDepthTexture || t.isFramebufferTexture || t.isVideoTexture || !!t.image && 'data' in t.image && !t.image.data || !!t.image && !(t.image.data || Array.isArray(t.image) || t.image.src !== undefined || typeof t.image.getContext === 'function' || typeof ImageBitmap === 'function' && t.image instanceof ImageBitmap);
function giveBack() {
  const pr = R.renderer.properties, keep = new Set(), see = t => { if (t && t.isTexture) keep.add(t.source); }, mats = new Set(), scenes = [R.scene, G.flight && G.flight.scene];
  for (const S of scenes) if (S) S.traverse(o => { for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) mats.add(m); if (o.skeleton) see(o.skeleton.boneTexture); });
  const all = U => { for (const k in U || {}) { const v = U[k] && U[k].value; if (Array.isArray(v)) v.forEach(see); else see(v); } };
  for (const m of mats) { for (const k in m) see(m[k]); all(m.uniforms); all(pr.get(m).uniforms); } // the second: what onBeforeCompile added
  let n = 0; for (const t of [...ON_CARD]) { const g = pr.get(t).__webglTexture; if (!g || onlyThere(t) || !t.version || !t.image || keep.has(t.source) || GIVE.bound.has(g)) continue; t.dispose(); n++; }
  // "Light" also lets go of the programs with which nothing was drawn in this world and the one before: 98 in the first world, 255 after the eighth, 200 MB in the card's process.
  if (LIGHT.on) for (const m of [...ON_WORK]) if (!mats.has(m) && (m.seen ?? LIGHT.world) < LIGHT.world - 1) { m.dispose(); GIVE.programs++; }
  GIVE.freed += n; GIVE.stop(); return n;
}

// ---------- On and off ----------

// From applyQuality (js/gfx.js). Changing over makes every material look up its program again, once.
function lightApply() {
  const on = GFX.quality === 'light', r = R.renderer; document.body.toggleAttribute('data-light', on); if (on === LIGHT.on) return; LIGHT.on = on;
  r.shadowMap.type = on ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap; ENV.sig = ''; ENV.t = -99; LIGHT_PANO.sig = null; GFX.shadowDue = true;
  if (!r.info.programs || !r.info.programs.length) return; // nothing drawn yet: everything is made for this level from the start
  LIGHT.epoch++; // see lightInit: every material notices when it is drawn next
}
// A new world needs 60 to 80 new programs, and a small computer needs a tenth of a second and more for each. Made one by one at the first sight of
// a thing they turn the first minute into a slide show; here all that is in the world is given to the graphics chip at once, right after building,
// and the next picture waits until it is through (8 seconds at most; the last picture stays on the screen meanwhile).
function lightWarm() {
  if (!LIGHT.on || !R.renderer || !R.scene || !R.camera || !POST.rt) return; const r = R.renderer, gl = r.getContext(), was = r.getRenderTarget(); if (LIGHT.par === undefined) LIGHT.par = gl.getExtension('KHR_parallel_shader_compile') || null;
  const check = r.debug.checkShaderErrors; if (!navigator.webdriver) r.debug.checkShaderErrors = false; // asking for errors would wait for each one
  try { r.setRenderTarget(POST.rt); R.scene.traverse = R.scene.traverseVisible; r.compile(R.scene, R.camera); } catch (e) { console.warn('warm', e); } finally { delete R.scene.traverse; r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
  if (LIGHT.par) LIGHT.until = performance.now() + 8000;
}
function lightWaits() {
  if (!LIGHT.until) return false; const gl = R.renderer.getContext(), left = performance.now() < LIGHT.until && R.renderer.info.programs.some(p => p.program && !p.through && !(p.through = gl.getProgramParameter(p.program, LIGHT.par.COMPLETION_STATUS_KHR)));
  if (!left) LIGHT.until = 0; return left;
}
// From initSpeed (js/speed.js), before the first program is made.
function lightInit() {
  { const p = window.paintUniforms; if (typeof p === 'function') window.paintUniforms = function (u) { const L = lookFx.lights; if (LIGHT.on && L.length > 3) { const e = R.camera.matrixWorld.elements, d = q => Math.hypot(q[0] - e[12], q[1] - e[14]) - q[2]; L.sort((a, b) => d(a) - d(b)); } return p.apply(this, arguments); }; } // three lights: the nearest
  // Every program made on this level begins with "#define LITE": that is how any shader of the game says what it does without (see LIGHT-MODE.md). The type of the
  // shadows is part of the name three.js files a program under, so the programs of the other levels stay their own.
  { const gl = R.renderer.getContext(), src = gl.shaderSource; gl.shaderSource = function (s, t) { return src.call(gl, s, LIGHT.on ? t.replace(/^(#version 300 es\s*\n)?/, '$1#define LITE\n') : t); }; }
  { const load = window.loadPlanet; window.loadPlanet = function () { LIGHT.world++; const v = load.apply(this, arguments); lightWarm(); giveSoon(); return v; }; }
  { const r = R.renderer, real = r.renderBufferDirect; r.renderBufferDirect = function (cam, scene, geo, m) { if (LIGHT.epoch && (m.userData.epoch || 0) !== LIGHT.epoch) { m.userData.epoch = LIGHT.epoch; m.needsUpdate = true; } m.seen = LIGHT.world; return real.apply(this, arguments); }; } // changing over: every material looks up its program again · seen: the last world it was drawn in
  LIGHT.ready = true; clearTimeout(LIGHT_WAIT); if (LIGHT.line) LIGHT.line.remove(); lightShaders();
  if (typeof drawMinimap === 'function') { const map = window.drawMinimap; let n = 0; window.drawMinimap = function () { if (LIGHT.on && n++ % 3) return; map.apply(this, arguments); }; } // the small map, ten times a second: a tenth of the processor's work
  const run = window.frame; window.frame = function (ts) { // evenly every second picture of the screen, never 40 now and 25 then (screens of 60, 90 and 120: 30; of 75: 37)
    if (LIGHT.on && ts >= LIGHT.last && ts - LIGHT.last < 25.5 || LIGHT.until && lightWaits()) { requestAnimationFrame(window.frame); return; } LIGHT.last = ts; const t = performance.now(); run(ts); if (GIVE.wait && !G.flight && !G.cine && !--GIVE.wait) giveBack(); SPEED.busy = (SPEED.busy || 0) * 0.9 + (performance.now() - t) * 0.1;
  };
}
