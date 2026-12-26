// "Light": the fourth level, for a small old laptop (built-in graphics of 2015 to 2018, two slow cores, 8 GB).
// The rules of the game never ask for it: only the picture, the sound and the memory change.
//   - Every material built on MeshStandardMaterial gets a cheap version by itself: lightShaders() below puts a second branch into the
//     shared shader pieces of three.js. It is chosen by LITE, which is true on this level and nowhere else, so any
//     shader of the game can ask for it too: #ifdef LITE ... #else ... #endif
//   - The sky is painted into a panorama, a small piece in every picture, instead of being worked out for every point again.
//   - Pictures arrive at half size (LIGHT.small), so that memory falls and not only time.
//   - 30 pictures a second, evenly, instead of 38 unevenly.
// How it is chosen: the name of the graphics chip on the first visit, the ladder in js/speed.js later, ?light in the address, or the menu.

const LIGHT = { small: false, on: false, asked: /[?&]light\b/i.test(location.search + location.hash), chip: '', weak: false, last: 0, epoch: 0, world: 0, casting: false, drawing: false, lens: 1, eye: null };
// Only names that are surely weak begin on Light. In doubt (no number, "or similar" as one browser writes, a new name): Fast or above, and the ladder decides.
const LIGHT_CHIP = /\bhd graphics\b(?!.*or similar)|\buhd graphics 6\d\d\b|\bgma\b|mali-[t4]|mali-g[35]\d\b|adreno.*\b[3-6]\d\d\b|powervr|radeon.*\br[2-5]\b|swiftshader|llvmpipe|softpipe|basic render|software/i;
// And these never go there by themselves, however slow a moment is (another program at work, a saving battery): only the menu or ?light puts them on Light.
const LIGHT_NEVER = /\bapple\b|\brtx\b|\bgtx\b|radeon(\(tm\))? (rx|pro)\b|\barc\b/i;

// ---------- Before anything is loaded: which computer is this? ----------

(function lightAsk() {
  let gl = null; const c = document.createElement('canvas'); c.width = c.height = 4;
  try { gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) { /* no 3D */ }
  if (!gl) { LIGHT.no3d = true; lightNo3d(); return; }
  try { const d = gl.getExtension('WEBGL_debug_renderer_info'); LIGHT.chip = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (e) { /* unknown */ }
  LIGHT.soft = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(LIGHT.chip);
  LIGHT.weak = LIGHT_CHIP.test(LIGHT.chip) && !(LIGHT.soft && navigator.webdriver); // a test machine without a graphics chip shall show the level it was asked for
  LIGHT.strong = LIGHT_NEVER.test(LIGHT.chip) && !LIGHT.weak;
  const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
  let was = null, own = null; try { own = localStorage.getItem('starfall.gfx'); was = JSON.parse(localStorage.getItem('starfall.speed')); } catch (e) { /* private window */ }
  if (LIGHT.asked) { try { localStorage.setItem('starfall.gfx', 'light'); } catch (e) { /* only for this visit */ } own = 'light'; }
  LIGHT.small = own ? own === 'light' : was && was.level ? was.level === 'light' && !LIGHT.strong && (LIGHT.weak || was.fell > 1) : LIGHT.weak; // a strong computer that fell down here once gets another chance
  LIGHT.keep = LIGHT.small ? 256 : (own ? own === 'low' : was && was.level ? was.level === 'low' : /intel.*\b(hd|uhd)\b/i.test(LIGHT.chip) && !LIGHT.soft) ? 1024 : 0; // pictures up to this size stay whole
})();

// Its own few lines of style: nothing blurred behind panels (that costs a small chip more than a hundred trees), and the three texts of this file.
{ const s = document.createElement('style'); s.textContent = `
  body[data-light] *, body[data-light] *::before, body[data-light] *::after { backdrop-filter: none !important; }
  #light-veil { position: fixed; inset: 0; z-index: 90; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; background: #05070d; color: #cfd8e6; text-align: center; font-size: 17px; line-height: 1.5; transition: opacity 0.6s; } #light-veil b { font-size: 26px; font-weight: 500; letter-spacing: 0.06em; color: #fff; } #light-veil.go { opacity: 0; pointer-events: none; }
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
  // The edge of a shadow on Light: nine looks with soft weights, three points wide, instead of sixteen. With four looks the edge went across a back in stairs of five centimetres.
  put('shadowmap_pars_fragment', 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', `vec2 lp = shadowCoord.xy * shadowMapSize, lc = floor( lp ) + 0.5, lf = lp - lc, lt = 1.0 / shadowMapSize, la = 0.5 * ( 0.5 - lf ) * ( 0.5 - lf ), lb = 0.75 - lf * lf, le = 1.0 - la - lb; vec3 lw = vec3( la.x, lb.x, le.x ); lc *= lt;
    #define LIT_AT( x, y ) texture2DCompare( shadowMap, lc + vec2( x, y ) * lt, shadowCoord.z )
    shadow = la.y * dot( lw, vec3( LIT_AT( -1.0, -1.0 ), LIT_AT( 0.0, -1.0 ), LIT_AT( 1.0, -1.0 ) ) ) + lb.y * dot( lw, vec3( LIT_AT( -1.0, 0.0 ), LIT_AT( 0.0, 0.0 ), LIT_AT( 1.0, 0.0 ) ) ) + le.y * dot( lw, vec3( LIT_AT( -1.0, 1.0 ), LIT_AT( 0.0, 1.0 ), LIT_AT( 1.0, 1.0 ) ) );`);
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

const LIGHT_LAWN = { value: 0 };
function lightLand() {
  const own = (name, cheap) => { const make = window[name]; if (typeof make !== 'function') return; window[name] = function () {
    const m = make.apply(this, arguments); if (!m || m.userData.lite) return m; m.userData.lite = true; const full = m.onBeforeCompile;
    m.onBeforeCompile = function (s, r) { const plain = s.fragmentShader; full.call(this, s, r); Object.assign(s.uniforms, { uMask: GRASS.uniforms.uMask, uSpan: GRASS.uniforms.uSpan, uLawn: LIGHT_LAWN }); /* on every level: back on Light three.js takes the old program again, but the uniforms of the level in between; without these three the ground turned white */ if (r && r.shadowMap.type === THREE.BasicShadowMap) { const f = cheap(plain, s, arguments[0]); if (f) s.fragmentShader = f; } };
    return m; }; };
  // The mountains at the edge of the world: 60 times 2880 triangles in every picture, wherever one looks. A coarser net over the same corners shows the same ridges.
  { const peak = window.ridgedPeak; window.ridgedPeak = function () { const g = peak.apply(this, arguments), A = 72, N = 20; if (!LIGHT.on || g.attributes.position.count !== A * (N + 1)) return g; const ix = []; for (let j = 0; j < N; j += 4) for (let i = 0; i < A; i += 4) { const p = j * A + i, q = j * A + (i + 4) % A, d = A * 4; ix.push(p, q, p + d, q, q + d, p + d); } g.setIndex(ix); return g; }; }
  // The land: one photograph and its large copy, the trails, and rock from the one side it faces most, without relief.
  own('terrainMaterial', (plain, s) => {
    if (!s.uniforms.uRock || !s.uniforms.uMud) return null; const G0 = GRASS.uniforms; Object.assign(s.uniforms, { uMask: G0.uMask, uSpan: G0.uSpan, uLawn: LIGHT_LAWN }); const hot = /attribute float hot/.test(s.vertexShader);
    return `uniform sampler2D uRock, uMud, uMask; uniform vec2 uSpan; uniform float uLawn; uniform vec3 uRockCol; uniform float uM, uGrey, uBlowT, uRoll, uRollV; uniform vec4 uBlow; varying vec2 vBlend; varying vec3 vWp; varying vec3 vWn; ${hot ? 'varying float vHot;' : ''}\n` + plain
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
        }
        vec4 lawn = vec4(0.0); if (uLawn > 0.0) { lawn = texture2D(uMask, (vWp.xz - uSpan.x) / uSpan.y); lawn = vec4(mix(lawn.rgb, dot(lawn.rgb, vec3(0.3, 0.6, 0.1)) * vec3(1.12, 1.0, 0.5), 0.5) * (0.13 + 0.6 * ga.g * (0.4 + 0.6 * gb.g)), uLawn * smoothstep(0.03, 0.40, lawn.a) * (1.0 - gRock)); } // the meadow as one wash: between the few tufts the ground has their colour`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n { float gl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), gn = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) / max(diffuseColor.g, 0.001) * 4.0, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(gl) * vec3(0.98, 1.0, 0.72), 0.27 * gn) * mix(1.0, 0.9, gn); } diffuseColor.rgb = mix(diffuseColor.rgb, gRockCol * (0.4 + 0.6 * smoothstep(0.0, 0.5, dot(vColor.rgb, vec3(0.6)))), gRock); diffuseColor.rgb = mix(diffuseColor.rgb, lawn.rgb, lawn.a);')
      .replace('#include <normal_fragment_maps>', '')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (hot ? '\n { float hk = vHot * vHot; totalEmissiveRadiance += (0.05 + diffuseColor.rgb * 2.6) * vec3(1.0, 0.34, 0.07) * hk; }' : ''));
  });
}

// ---------- The sky as a panorama ----------

// Three of them: the one before, the one of now, and the next, which is painted strip by strip with the light of one single moment. While that goes on, the one of now fades in over the one before.
// Painted straight into the picture that is shown, strips of different age lay side by side, and at nightfall the whole sky jumped every 0.8 s.
const LIGHT_PANO = { w: 2048, h: 512, parts: 32, at: 0, sig: null, low: -0.16 };
const lightHold = (to, from) => { for (const k in from) { const v = from[k].value, t = to[k] || (to[k] = { value: v && v.clone && !v.isTexture ? v.clone() : v }); if (t.value && t.value.copy && !t.value.isTexture && v) t.value.copy(v); else t.value = Array.isArray(v) ? v.slice() : v; } if (to.flash) to.flash.value.w = 0; return to; }; // the lightning is not painted
function lightPano() {
  if (window.__skip) return; // a test that counts pictures without drawing them
  const P = LIGHT_PANO, r = R.renderer, U = R.skyUniforms, src = R.sky.material; if (!src || !src.isShaderMaterial) return;
  const wide = gfxLevel().pano; if (P.rts && P.w !== wide) { P.w = wide; P.h = wide / 4; for (const t of P.rts) t.setSize(P.w, P.h); P.sig = null; } // the size belongs to the level (js/gfx.js, `pano`)
  if (!P.rts) {
    P.w = wide; P.h = wide / 4; P.rts = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(P.w, P.h, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    // A fine net whose corners carry their direction: across = all round, up = from a little below the horizon to straight up, with more room near the horizon.
    const nx = 96, ny = 48, pos = [], dir = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx * TAU, v = j / ny, e = P.low + (Math.PI / 2 - P.low) * v * v; pos.push(i / nx * 2 - 1, v * 2 - 1, 0); dir.push(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); if (i < nx && j < ny) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('lookAt', new THREE.Float32BufferAttribute(dir, 3)); g.setIndex(idx);
    P.net = new THREE.Mesh(g); P.net.frustumCulled = false; P.scene = new THREE.Scene(); P.scene.add(P.net); P.mats = new Map();
    P.show = new THREE.ShaderMaterial({ uniforms: { tSky: { value: null }, tWas: { value: null }, come: { value: 1 } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: src.vertexShader,
      fragmentShader: `uniform sampler2D tSky, tWas; uniform float come; varying vec3 vDir; void main() { vec3 d = normalize(vDir); float e = asin(clamp(d.y, -1.0, 1.0)); vec2 uv = vec2(atan(d.z, d.x) * 0.15915494, sqrt(clamp((e - ${P.low.toFixed(3)}) / ${(Math.PI / 2 - P.low).toFixed(5)}, 0.0, 1.0)));
        gl_FragColor = vec4(mix(textureLod(tWas, uv, 0.0).rgb, textureLod(tSky, uv, 0.0).rgb, come), 1.0); }` }); P.plain = P.show;
  }
  // The panorama ends a little below the horizon. Where a world goes on beneath it (Earth: stars under the plate, seen through the hole and from the air) its sky says how: userData.below = { head, color }. Without that the last row of the panorama was drawn out into long white stripes.
  if (P.for !== src) { const B = src.userData.below, F = P.plain.fragmentShader; P.for = src; if (P.under) P.under.dispose(); P.under = null; P.show = P.plain;
    if (B) { P.show = P.under = P.plain.clone(); P.under.uniforms = Object.assign({}, src.uniforms, P.plain.uniforms); P.under.fragmentShader = B.head + F.replace('varying vec3 vDir;', '').replace('vec2 uv =', `if (e < ${P.low.toFixed(3)}) { gl_FragColor = vec4(${B.color}, 1.0); return; } vec2 uv =`); } }
  let m = P.mats.get(src); if (!m) { m = new THREE.ShaderMaterial({ uniforms: lightHold({}, src.uniforms), defines: Object.assign({}, src.defines), vertexShader: 'attribute vec3 lookAt; varying vec3 vDir; void main() { vDir = lookAt; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: src.fragmentShader, side: THREE.DoubleSide, depthTest: false, depthWrite: false }); P.mats.set(src, m); }
  // A new world, a jump in time, a film: all at once. Otherwise one narrow strip, and more of them when the light has gone on a good way since this round began (sunrise on a slow machine).
  const now = [U.top.value.r, U.top.value.b, U.horizon.value.r, U.horizon.value.g, U.sunDir.value.x, U.sunDir.value.y, U.sunColor.value.r, U.night.value, U.cover.value, U.bodyA.value.x, U.bodyA.value.w, U.behind.value], off = q => now.reduce((m, v, i) => Math.max(m, Math.abs(v - q[i])), 0);
  const far = !P.sig || P.src !== src || off(P.sig) > 0.06, late = far ? 0 : off(P.held), n = far ? P.parts : Math.min(P.parts - P.at, late > 0.15 ? 8 : late > 0.06 ? 4 : 1);
  if (far) { P.at = 0; P.src = src; } P.sig = now; if (P.at === 0) { lightHold(m.uniforms, src.uniforms); P.held = now; }
  const to = P.rts[2], was = r.getRenderTarget(), auto = r.autoClear, sw = P.w / P.parts; P.net.material = m; r.autoClear = false;
  to.scissorTest = true; to.scissor.set(P.at * sw, 0, n * sw, P.h); r.setRenderTarget(to); r.render(P.scene, POST.cam); r.setRenderTarget(was); r.autoClear = auto;
  P.at += n; if (P.at >= P.parts) { P.at = 0; P.rts.push(P.rts.shift()); } // the next becomes the one of now
  const w = P.show.uniforms; if (far) P.once = true; else if (P.at === 0) P.once = false; w.tSky.value = P.rts[1].texture; w.tWas.value = P.rts[P.once ? 1 : 0].texture; w.come.value = P.at / P.parts;
}
// Round the drawing of the world: the panorama takes the place of the sky for this one picture.
// Half the size of a thing divided by its distance: 0.006 is about seven of the 540 lines, a grown-up at 14 m has 0.07.
// In the old wood and in the lantern town, where trunks, houses and the dark stand in between, things beyond 60 m have to be larger: 0.03 is a hut, not its bench. Never in a film.
const LIGHT_SMALL = { seen: 0.006, shadow: 0.07, deep: 0.03 };
function lightDraw(draw) {
  if (!gfxLevel().pano || !R.sky || !R.scene.children.includes(R.sky)) { draw(); return; }
  LIGHT.drawing = LIGHT.on; if (LIGHT.swap) LIGHT.swap(LIGHT.on); if (LIGHT.on) { LIGHT.deep = !G.cine && !G.flight && !G.title && !!G.planet && (G.planet.id === 'verdant' || G.planet.id === 'nocturne'); R.camera.getWorldPosition(LIGHT.eye); LIGHT.lens = Math.tan((R.camera.fov || 50) * Math.PI / 360) / 0.466; } // a long lens of a film sees small things large
  LIGHT_LAWN.value = LIGHT.on && R.grass ? 0.8 * (1 - Math.min(1, LAND.dark || 0)) : 0; const tuft = LIGHT.on && GRASS.material; if (tuft) tuft.color.setScalar(1 - 0.55 * Math.min(1, LAND.dark || 0)); /* where the land is black, a lone lit tuft would lie there like a white stick */ lightPano(); const m = R.sky.material; if (LIGHT_PANO.show && m && m.isShaderMaterial) R.sky.material = LIGHT_PANO.show; try { draw(); } finally { R.sky.material = m; LIGHT.drawing = false; if (tuft) tuft.color.setScalar(1); }
}

// ---------- The last pass ----------
// The same colours, without looking up glow and shafts that are not drawn on this level. What is not found stays in.

// Paint, black place and engraving (js/paint.js) are drawn by their own code: what a fight needs stands in there, and a second version would always be one step behind.
// Only what is dear in it is made cheap here: the noise (some forty times a point) comes out of a small picture instead of four sums each, and the strokes of the brush
// (sixteen looks) are the soft edges of every other world. The authors leave more out with #ifdef LITE.
const LITE_NOISE = `uniform sampler2D tNoise; float fxNoise(vec2 p) { vec2 i = floor(p), f = p - i; return texture2D(tNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; }`;
function liteNoise() { // 256 x 256 chance values; between them the card itself mixes
  if (LIGHT.noise) return LIGHT.noise;
  const n = 256, d = new Uint8Array(n * n); let s = 77; for (let i = 0; i < d.length; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; d[i] = (s ^ s >>> 13) & 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return (LIGHT.noise = t);
}
const LITE_HEAD = `
  float liteL(vec2 uv) { vec3 q = texture2D(tScene, uv).rgb; float l = dot(q, vec3(0.3, 0.6, 0.1)); return l / (0.25 + l); }
  // Edges: where light and dark meet hard, a point takes some of its neighbour across the edge. Five looks, instead of drawing everything twice.
  vec3 liteEdge(vec2 uv) { vec3 c = texture2D(tScene, uv).xyz; float m = dot(c, vec3(0.3, 0.6, 0.1)); m = m / (0.25 + m); float a = liteL(uv + px * vec2(-0.5, -0.5)), b = liteL(uv + px * vec2(0.5, -0.5)), d = liteL(uv + px * vec2(-0.5, 0.5)), e = liteL(uv + px * vec2(0.5, 0.5)), lo = min(m, min(min(a, b), min(d, e))), hi = max(m, max(max(a, b), max(d, e)));
    if (hi - lo < max(0.045, hi * 0.11)) return c; vec2 dir = vec2(-((a + b) - (d + e)), (a + d) - (b + e)); float s = 1.0 / (min(abs(dir.x), abs(dir.y)) + 0.03); dir = clamp(dir * s, -6.0, 6.0) * px;
    return min((texture2D(tScene, uv + dir * 0.17).rgb + texture2D(tScene, uv - dir * 0.17).rgb + texture2D(tScene, uv + dir * 0.45).rgb + texture2D(tScene, uv - dir * 0.45).rgb) * 0.25, max(c * 4.0, vec3(4.0))); }
`;
// The last pass on "Light": colours, film and danger as always; no bloom, rays, lens and shade pictures (nobody drew them), and the cheap pieces from above.
function lightComp() {
  if (LIGHT.comp) return LIGHT.comp; const m = POST.comp; let f = m.fragmentShader;
  const put = (a, b, name) => { const g = typeof a === 'string' ? f.includes(a) : a.test(f); if (!g) console.warn('Light: this piece of the last pass has changed:', name); f = f.replace(a, () => b); };
  put(/#ifdef LITE\s*float fxNoise\([^\n]*\n#elif[^\n]*\n[^\n]*\n#else\s*float fxNoise\([^\n]*\n#endif/, LITE_NOISE, 'noise'); m.uniforms.tNoise = { value: liteNoise() }; put('void main() {', LITE_HEAD + '\n void main() {', 'main'); put(/c = mix\(texture2D\(tScene, fxUv\)[^;]*;/, 'c = liteEdge(fxUv);', 'brush'); put('c = texture2D(tScene, uv).rgb;', 'c = liteEdge(uv);', 'edges');
  for (const a of [/vec3 b = texture2D\(tBloom1, uv\)[^;]*;/, /c \+= b \* strength \* [^;]*;/, /vec2 rp = px \* 3\.2; c \+= rayCol[^;]*;/, /if \(lens > 0\.0\) \{[^}]*\}/]) put(a, '', String(a));
  return (LIGHT.comp = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: f, defines: m.defines, depthTest: false, depthWrite: false }));
}

// ---------- Programs of worlds that were left ----------
// js/giveback.js gives pictures back on every level. "Light" also lets go of the programs with which nothing was drawn in this world and the one before:
// 98 in the first world, 255 after the eighth, 200 MB in the card's process.
const ON_WORK = new Set();
{ const M = THREE.Material.prototype, E = THREE.EventDispatcher.prototype; // three.js listens to "dispose" from a material's first program until it is given back
  M.addEventListener = function (t, f) { if (t === 'dispose') { ON_WORK.add(this); this.seen = LIGHT.world; } return E.addEventListener.call(this, t, f); };
  M.removeEventListener = function (t, f) { if (t === 'dispose') ON_WORK.delete(this); return E.removeEventListener.call(this, t, f); }; }
function lightGive(mats) { if (LIGHT.on) for (const m of [...ON_WORK]) if (!mats.has(m) && (m.seen ?? LIGHT.world) < LIGHT.world - 1) { m.dispose(); GIVE.programs++; } }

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
  if (typeof READY === 'object' && READY.hold && READY_BEGIN && BEGUN.ext && !BEGUN.off) return; // behind the cover of a landing they are begun a few at a time (js/ready.js): all in one go stopped one picture for 4.5 seconds
  if (!LIGHT.on || !R.renderer || !R.scene || !R.camera || !POST.rt) return; const r = R.renderer, gl = r.getContext(), was = r.getRenderTarget(); if (LIGHT.par === undefined) LIGHT.par = gl.getExtension('KHR_parallel_shader_compile') || null;
  const check = r.debug.checkShaderErrors; if (!navigator.webdriver) r.debug.checkShaderErrors = false; // asking for errors would wait for each one
  try { r.setRenderTarget(POST.rt); R.scene.traverse = R.scene.traverseVisible; r.compile(R.scene, R.camera); } catch (e) { console.warn('warm', e); } finally { delete R.scene.traverse; r.setRenderTarget(was); r.debug.checkShaderErrors = check; }
  if (LIGHT.par) { LIGHT.moved = performance.now(); LIGHT.until = LIGHT.moved + 8000; LIGHT.through = 0; }
}
function lightWaits() {
  if (!LIGHT.until) return false; const gl = R.renderer.getContext(), now = performance.now(); let left = 0, through = 0; for (const p of R.renderer.info.programs) { if (!p.program || p.through) { through++; continue; } if (left > 2) break; if (p.through = gl.getProgramParameter(p.program, LIGHT.par.COMPLETION_STATUS_KHR)) through++; else left++; }
  if (through > LIGHT.through) { LIGHT.through = through; LIGHT.moved = now; } const stuck = left && now - LIGHT.moved > 6000; if (stuck) LIGHT.par = null; // none ready for six seconds: this browser never says it, and is not asked again
  if (!left || stuck || now > LIGHT.until) { LIGHT.until = 0; return false; } return true;
}
// From initSpeed (js/speed.js), before the first program is made.
function lightInit() {
  // Every program made on this level begins with "#define LITE": that is how any shader of the game says what it does without (see LIGHT-MODE.md). The type of the
  // shadows is part of the name three.js files a program under, so the programs of the other levels stay their own.
  { const gl = R.renderer.getContext(), src = gl.shaderSource; gl.shaderSource = function (s, t) { return src.call(gl, s, LIGHT.on ? t.replace(/^(#version 300 es\s*\n)?/, '$1#define LITE\n') : t); }; }
  { const load = window.loadPlanet; window.loadPlanet = function () { LIGHT.world++; if (LIGHT.asked) { LIGHT.asked = 0; LIGHT.made = LIGHT.world; GFX.quality = 'light'; GFX.scale = 1; applyQuality(); } const v = load.apply(this, arguments); lightWarm(); return v; }; }
  { const r = R.renderer, real = r.renderBufferDirect; r.renderBufferDirect = function (cam, scene, geo, m, o, group) { if (LIGHT.epoch && (m.userData.epoch || 0) !== LIGHT.epoch) { m.userData.epoch = LIGHT.epoch; m.needsUpdate = true; } if (m.seen !== LIGHT.world) m.seen = LIGHT.world; real.call(r, cam, scene, geo, m, o, group); }; } // changing over: every material looks up its program again · seen: the last world it was drawn in
  LIGHT.ready = true; LIGHT.eye = new THREE.Vector3(); clearTimeout(LIGHT_WAIT); if (LIGHT.line) LIGHT.line.remove(); lightShaders();
  { const F = THREE.Frustum.prototype, all = F.intersectsObject, s = new THREE.Sphere(); F.intersectsObject = function (o) { // small things far away are not drawn, and only what is large in the picture throws a shadow
      if (!all.call(this, o)) return false; if (!LIGHT.drawing || o.isInstancedMesh) return true; s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); // the question itself is js/world.js's: it knows hills and decks
      const dx = s.center.x - LIGHT.eye.x, dz = s.center.z - LIGHT.eye.z, d2 = dx * dx + dz * dz, k = (LIGHT.casting ? LIGHT_SMALL.shadow : LIGHT.deep && d2 > 3600 && !o.isSkinnedMesh ? LIGHT_SMALL.deep : LIGHT_SMALL.seen) * LIGHT.lens; return s.radius * s.radius > k * k * d2; };
    const S = R.renderer.shadowMap, cast = S.render; S.render = function () { const due = this.autoUpdate || this.needsUpdate; LIGHT.casting = true; if (due) decorShade(true); try { return cast.apply(this, arguments); } finally { LIGHT.casting = false; if (due) decorShade(false); } }; }
  { // where a hidden thing stands is not worked out while the picture is drawn: in the old wood 2,500 of 3,400 parts are hidden. Code that asks (getWorldPosition, updateMatrixWorld) gets the answer as before.
    // Bones that move a body outside their own hidden group are the exception.
    const P = THREE.Object3D.prototype, all = P.updateMatrixWorld, alone = o => { if (o.alone === undefined) { let bone = false, skin = false; o.traverse(q => { bone = bone || !!q.isBone; skin = skin || !!q.isSkinnedMesh; }); o.alone = skin || !bone; } return o.alone; };
    LIGHT.swap = on => { const f = on ? lite : all; if (P.updateMatrixWorld !== f) P.updateMatrixWorld = f; }; // the other levels keep three.js's own, without a detour at every one of 2,500 parts
    const lite = function (force) {
      if (!LIGHT.drawing) return all.call(this, force); if (this.matrixAutoUpdate) this.updateMatrix();
      if (this.matrixWorldNeedsUpdate || force || this.late) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; if (this.late) this.late = false; force = true; }
      const C = this.children; for (let i = 0, n = C.length; i < n; i++) { const c = C[i]; if (!c.visible && !c.isBone && alone(c)) { if (force && !c.late) c.late = true; } else if (c.matrixWorldAutoUpdate === true || force === true) c.updateMatrixWorld(force); }
    }; }
  const run = window.frame; window.frame = function (ts) { // evenly every second picture of the screen, never 40 now and 25 then (screens of 60, 90 and 120: 30; of 75: 37)
    lightAsked();
    if (LIGHT.on && ts >= LIGHT.last && ts - LIGHT.last < 25.5 || LIGHT.on && LIGHT.until && lightWaits()) return; /* nextPicture (js/game.js) has asked for the next one already */ LIGHT.last = ts; const t = performance.now(); run(ts); SPEED.busy = (SPEED.busy || 0) * 0.9 + (performance.now() - t) * 0.1;
  };
}
