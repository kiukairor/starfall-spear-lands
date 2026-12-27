// Graphics extras: real bloom and colour grading (post-processing), textured ground, wind-blown grass
// that bends around you, rippling water, and the quality levels (js/speed.js chooses between them).

// What each level draws. px: most pixels per frame (a big high-density screen is drawn a little coarser and sharpened),
// samples: edge smoothing, shadow: picture size and how often it is renewed, reach: how many metres around the hero it covers, far: how far scenery is drawn.
// Changing level never needs new shader programs, so it does not make the game stop.
const GFX_LEVELS = {
  high: { name: 'Beautiful', px: 2.5e6, most: 2, samples: 4, shadow: 2048, every: 2, grass: 1, far: 1, near: 1, ao: 1, post: 1, sharp: 1 },
  mid: { name: 'Balanced', px: 1.42e6, most: 1.5, samples: 2, shadow: 1536, every: 2, grass: 0.53, far: 0.8, near: 0.75, ao: 1, post: 1, sharp: 1 },
  low: { name: 'Fast', px: 0.89e6, most: 1, samples: 0, shadow: 1024, reach: 18, every: 3, grass: 0.35, far: 0.6, near: 0.55, ao: 0, post: 0, sharp: 0.7, mist: 0 },
  // LIGHT (js/light.js): for a small old laptop; also cheaper materials, a painted sky, half-size pictures and an even 30 pictures a second.
  light: { name: 'Light', px: 0.52e6, most: 1, samples: 0, shadow: 1024, every: 2, grass: 0.36, far: 0.58, near: 0.45, ao: 0, post: 0, sharp: 0, mist: 1, rain: 0.33, pano: 2048 },
};
const GFX_KEY = 'starfall.gfx';
const GFX = {
  quality: GFX_LEVELS[localStorage.getItem(GFX_KEY)] ? localStorage.getItem(GFX_KEY) : 'high',
  auto: !GFX_LEVELS[localStorage.getItem(GFX_KEY)], // finds the right level by itself
  clock: 0, scale: 1, frame: 0,
  fps: { t: 0, frames: 0, checks: 0 },
};
const gfxLevel = () => GFX_LEVELS[GFX.quality];
const POST = {};
const GRASS = { uniforms: { uMask: { value: null }, uHt: { value: null }, uCam: { value: new THREE.Vector2() }, uSpan: { value: new THREE.Vector2(0, 1) }, uTime: { value: 0 }, uPlayer: { value: new THREE.Vector2() }, uWind: { value: 1 }, uBare: { value: new THREE.Vector4(0, 0, 1, 0) }, uPainted: { value: 0 }, uFew: { value: 0 }, uLie: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) } } }; // uBare: a place where nothing grows (x, z, radius, how much); uPainted: from its middle to here it grows again
const GROUND_TEX = {};
let WATER_NORMAL = null;

const isHighGfx = () => GFX.quality !== 'low' && GFX.quality !== 'light'; // LIGHT

// Which detail texture each theme's ground uses, and whether grass grows there (colour, density 0..1).
const GROUND_KIND = {
  outpost: 'grass', ruins: 'grass', forest: 'grass', jungle: 'grass', swamp: 'mud', mushroom: 'grass',
  scrap: 'sand', desert: 'sand', temple: 'sand', den: 'rock',
  snow: 'snow', ice: 'snow', lab: 'tile',
  graveyard: 'rock', hollow: 'rock', citadel: 'tile', volcano: 'rock', dragon: 'rock', voidgate: 'rock',
};
const GRASS_THEMES = {
  outpost: { base: '#20331f', tip: '#6b6a45', density: 0.35 },
  ruins: { base: '#20331f', tip: '#77744a', density: 1 },
  forest: { base: '#182b1a', tip: '#586a3c', density: 1 },
  jungle: { base: '#1c4a22', tip: '#5b9040', density: 1 },
  swamp: { base: '#3a4a2a', tip: '#7a8a4a', density: 0.6 },
  mushroom: { base: '#26402a', tip: '#708a4e', density: 0.75 },
  graveyard: { base: '#3a3a32', tip: '#7a7a5a', density: 0.35 },
  hollow: { base: '#2e2a38', tip: '#6a5a7a', density: 0.3 },
  // clump: only here and there, in tussocks
  desert: { base: '#7d6a3c', tip: '#c8ac66', density: 0.6, clump: 0.74 },
  temple: { base: '#7a6a40', tip: '#bca468', density: 0.5, clump: 0.8 },
};

// ---------- Setup ----------

function initGfx() {
  const r = R.renderer;
  const gl2 = r.capabilities.isWebGL2;
  // Rendered in high dynamic range (half floats); tone mapping happens in the final pass.
  const hdr = { type: THREE.HalfFloatType };
  POST.gl2 = gl2;
  POST.rt = new THREE.WebGLRenderTarget(1, 1, Object.assign({ samples: gl2 ? 4 : 0 }, hdr));
  // How far away everything is, kept from the one time the world is drawn. The contact shadows are worked out from it,
  // and it hides the glow of whatever stands behind something.
  POST.rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  POST.g = new THREE.WebGLRenderTarget(1, 1, hdr); // half size: what glows
  const flat = { type: THREE.UnsignedByteType, depthBuffer: false };
  POST.o = new THREE.WebGLRenderTarget(1, 1, flat);
  POST.o2 = new THREE.WebGLRenderTarget(1, 1, flat);
  POST.a = new THREE.WebGLRenderTarget(1, 1, hdr);
  POST.b = new THREE.WebGLRenderTarget(1, 1, hdr);
  POST.c = new THREE.WebGLRenderTarget(1, 1, hdr);
  POST.d = new THREE.WebGLRenderTarget(1, 1, hdr);
  POST.s = new THREE.WebGLRenderTarget(1, 1, hdr); // sun shafts
  POST.rays = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, sun: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    // The sky writes how much sunlight it lets through into alpha (1 + light); everything solid writes 1.
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 sun; varying vec2 vUv;
      void main() {
        vec2 stp = (sun - vUv) * 0.034; vec2 p = vUv + stp * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
        float sum = 0.0, w = 1.0;
        for (int i = 0; i < 26; i++) { sum += clamp(texture2D(tDiffuse, clamp(p, 0.002, 0.998)).a - 1.0, 0.0, 3.0) * w; w *= 0.955; p += stp; }
        gl_FragColor = vec4(vec3(sum / 26.0), 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  POST.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  POST.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  POST.quad.frustumCulled = false;
  POST.scene = new THREE.Scene();
  POST.scene.add(POST.quad);
  const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  POST.blur = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } },
    vertexShader: vert,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227;
        c += (texture2D(tDiffuse, vUv + dir * 1.385).rgb + texture2D(tDiffuse, vUv - dir * 1.385).rgb) * 0.316;
        c += (texture2D(tDiffuse, vUv + dir * 3.231).rgb + texture2D(tDiffuse, vUv - dir * 3.231).rgb) * 0.070;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  POST.depth = new THREE.ShaderMaterial({ uniforms: { tDepth: { value: null } }, vertexShader: vert, depthFunc: THREE.AlwaysDepth,
    fragmentShader: 'uniform highp sampler2D tDepth; varying vec2 vUv; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); gl_FragDepthEXT = texture2D(tDepth, vUv).r; }' });
  POST.depth.extensions.fragDepth = true;
  POST.copy = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: vert,
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = texture2D(tDiffuse, vUv); }', depthTest: false, depthWrite: false });
  // Contact shadows: how much of the sky each spot can see, from the distances around it. Near things darken where they meet:
  // feet and ground, walls and floor, leaves inside a bush, fingers round a grip. r = light, g = distance (for the soft edge).
  POST.ao = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, px: { value: new THREE.Vector2() }, proj: { value: new THREE.Vector4() }, taps: { value: 12 } }, vertexShader: vert,
    fragmentShader: `uniform highp sampler2D tDepth; uniform vec2 px; uniform vec4 proj; uniform float taps; varying vec2 vUv; // proj: tan x, tan y, near, far
      float dist(vec2 uv) { float z = texture2D(tDepth, uv).r * 2.0 - 1.0; return 2.0 * proj.z * proj.w / (proj.w + proj.z - z * (proj.w - proj.z)); }
      vec3 at(vec2 uv) { float d = dist(uv); return vec3((uv * 2.0 - 1.0) * proj.xy * d, -d); }
      void main() {
        vec3 p = at(vUv);
        float d = -p.z;
        if (d > 70.0) { gl_FragColor = vec4(1.0); return; }
        vec3 l = p - at(vUv - vec2(px.x, 0.0)), r = at(vUv + vec2(px.x, 0.0)) - p, b = p - at(vUv - vec2(0.0, px.y)), t = at(vUv + vec2(0.0, px.y)) - p;
        vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
        float spin = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), sum = 0.0;
        float world = mix(0.35, 1.5, smoothstep(1.0, 12.0, d)), rad = clamp(world / (d * proj.y) * 0.5, px.y * 3.0, 0.22);
        for (int i = 0; i < 12; i++) {
          if (float(i) >= taps) break;
          float k = (float(i) + 0.5) / taps, a = spin + float(i) * 2.39996;
          vec3 v = at(vUv + vec2(cos(a) * px.x / px.y, sin(a)) * rad * k * (0.35 + 0.65 * k)) - p;
          float q = dot(v, v), len = sqrt(q);
          sum += max(0.0, dot(v, n) / (len + 0.001) - 0.09 - d * 0.0012) * (1.0 - smoothstep(world * 0.6, world * 1.5, len));
        }
        float ao = clamp(1.0 - sum / taps * 2.5, 0.0, 1.0);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(28.0, 70.0, d)), sqrt(d / 80.0), 0.0, 1.0);
      }`, depthTest: false, depthWrite: false });
  POST.aoBlur = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vert,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
      void main() { vec2 c = texture2D(tDiffuse, vUv).rg; float s = c.r, w = 1.0;
        for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tDiffuse, vUv + dir * float(i)).rg; float k = exp(-abs(q.g - c.g) * 90.0) * (1.0 - abs(float(i)) * 0.16); s += q.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`, depthTest: false, depthWrite: false });
  // The lens of a conversation: whoever speaks is sharp, what lies far behind melts into soft discs. Half size, only while somebody talks.
  // A single broken point (no number: a power of something just below zero, for instance) would become a whole white disc full of dots: whole() counts it as dark.
  POST.lens = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, proj: { value: new THREE.Vector2() }, at: { value: new THREE.Vector3() } }, vertexShader: vert,
    fragmentShader: `uniform sampler2D tDiffuse; uniform highp sampler2D tDepth; uniform vec2 px, proj; uniform vec3 at; varying vec2 vUv; // proj: near, far; at: sharp distance, how much, largest disc (share of the height)
      float soft(vec2 uv) { float z = texture2D(tDepth, uv).r * 2.0 - 1.0, d = 2.0 * proj.x * proj.y / (proj.y + proj.x - z * (proj.y - proj.x)); return clamp((1.0 - at.x / d - 0.16) * 1.35, 0.0, 1.0) * at.y; }
      vec3 whole(vec2 uv) { vec3 c = texture2D(tDiffuse, uv).rgb; float l = c.r + c.g + c.b; return l >= 0.0 && l < 60000.0 ? min(c, 64.0) : vec3(0.0); }
      void main() {
        float c0 = soft(vUv), spin = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))); float top = mix(6.0, 1.7, smoothstep(0.0, 0.25, c0)), w = 1.0, aspect = px.y / px.x; /* top: no single sample is brighter, or the lamps of a bus far off tear the soft picture into white specks */ vec3 s = whole(vUv); s /= max(1.0, max(s.r, max(s.g, s.b)) / top);
        if (c0 > 0.01) for (int i = 1; i < 30; i++) { float r = sqrt(float(i) / 30.0), a = float(i) * 2.39996 + spin; vec2 uv = vUv + vec2(cos(a) / aspect, sin(a)) * r * at.z * c0; float c = soft(uv), k = smoothstep(r * c0 - 0.12, r * c0 + 0.02, c); vec3 q = whole(uv); q /= max(1.0, max(q.r, max(q.g, q.b)) / top); k *= 1.0 + 0.7 * dot(q, vec3(0.33)); s += q * k; w += k; } // what is sharp never bleeds into the blur
        s /= w; vec2 odd = (fract(floor(gl_FragCoord.xy) * 0.5) * 2.0 - 0.5) * smoothstep(0.1, 0.3, c0); s -= dFdx(s) * odd.x; s -= dFdy(s) * odd.y; /* four neighbours share what they found: a point of light becomes a soft disc and no spray of dots */ gl_FragColor = vec4(s, c0);
      }`, depthTest: false, depthWrite: false });
  // Final image: scene + two bloom sizes, film tone mapping, then a gentle grade (contrast, saturation, warm highlights).
  POST.comp = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: null }, tBloom1: { value: null }, tBloom2: { value: null }, tRays: { value: null }, tAO: { value: null }, ao: { value: 0 }, strength: { value: 0.6 },
      saturation: { value: 1.04 }, contrast: { value: 1.05 }, night: { value: 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) },
      rayCol: { value: new THREE.Color() }, time: { value: 0 }, aspect: { value: 1.6 }, shock: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
      film: { value: 0.42 }, tLens: { value: null }, lens: { value: 0 }, sharpAt: { value: new THREE.Vector2(1, 0) }, sharp: { value: 0 }, px: { value: new THREE.Vector2() }, punch: { value: 0 }, rush: { value: 0 }, focus: { value: 0 }, danger: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, ...PAINT_UNIFORMS(), ...MOOD_UNIFORMS() }, // js/paint.js, js/mood.js
    vertexShader: vert,
    fragmentShader: `uniform sampler2D tScene, tBloom1, tBloom2, tRays, tAO, tLens; uniform float film, lens, ao, strength, saturation, contrast, night, time, aspect, punch, rush, focus, danger, sharp; uniform vec2 px;
      uniform vec3 lift, gain, rayCol; uniform vec4 shock, flash; varying vec2 vUv;
      ${PAINT_HEAD}
      // The soft background of a talk lies behind whoever speaks. Its picture has half the size: a mask out of it made stairs along shoulders and ears. So the mask is soft() of the lens once more, from the distances of the full picture, smoothed over one point.
      uniform vec2 sharpAt; // sharp distance, how much
#ifdef NO_MIST
      vec4 melted(vec2 uv) { return vec4(0.0); } // this level has no lens, and does not read the distances here at all
#else
      float behind(vec2 uv) { return smoothstep(0.02, 0.22, clamp((1.0 - sharpAt.x / fxFar(fxZ(uv)) - 0.16) * 1.35, 0.0, 1.0) * sharpAt.y); }
      vec4 melted(vec2 uv) { float m = (behind(uv) * 2.0 + behind(uv + vec2(0.8, 0.3) * px) + behind(uv + vec2(-0.3, 0.8) * px) + behind(uv + vec2(-0.8, -0.3) * px) + behind(uv + vec2(0.3, -0.8) * px)) / 6.0; if (m < 0.004) return vec4(0.0);
        vec4 q = texture2D(tLens, uv), s = vec4(q.rgb, 1.0) * q.a; for (int i = 0; i < 4; i++) { vec4 e = texture2D(tLens, uv + vec2(i < 2 ? -2.6 : 2.6, i == 0 || i == 2 ? -2.6 : 2.6) * px); s += vec4(e.rgb, 1.0) * e.a; } return vec4(s.a > 0.02 ? s.rgb / s.a : q.rgb, m); } // four more looks at the soft picture: its grain melts, and nothing sharp runs into it
#endif
      ${MOOD_HEAD}
      // A softer film: strong light loses its colour before it burns out, and no single channel shouts (the AgX curve of Troy Sobotka, in the short form by Benjamin Wrensch).
      vec3 agx(vec3 v) {
        v = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104) * v;
        v = clamp((log2(max(v, 1e-6)) + 12.47393) / 16.5, 0.0, 1.0); vec3 a = v * v, b = a * a;
        v = 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + 0.4298 * a + 0.1191 * v - 0.00232;
        v = pow(max(v, 0.0), vec3(1.18)); float l = dot(v, vec3(0.2126, 0.7152, 0.0722)); v = max(mix(vec3(l), v, 1.22), 0.0);
        return clamp(mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116) * v, 0.0, 1.0);
      }
      void main() {
        vec2 uv = vUv, c0 = vUv - 0.5;
        // A shockwave bends the picture as it passes.
        if (shock.w > 0.001) {
          vec2 q = vUv - shock.xy; q.x *= aspect; float r = length(q);
          float k = exp(-pow((r - shock.z) * 16.0, 2.0)) * shock.w;
          uv -= (q / max(r, 0.001)) * vec2(1.0 / aspect, 1.0) * k * 0.035;
        }
        float r2 = dot(c0, c0);
#ifdef BRUSH
        ${PAINT_PICK}
#endif
        vec3 c;
        float ca = punch * 0.012 * r2 * 4.0;
#ifdef BRUSH
        if (fxOn > 0.5 && fx.x > 0.0) c = mix(texture2D(tScene, fxUv).rgb, fxPaint(fxUv, dot1 * mix(6.0, 2.4, step(0.6, fxFig))), fx.x * mix(1.0, 0.75, step(0.6, fxFig)));
        else
#endif
        if (ca > 0.00002) c = vec3(texture2D(tScene, uv + c0 * ca).r, texture2D(tScene, uv).g, texture2D(tScene, uv - c0 * ca).b);
        else {
          c = texture2D(tScene, uv).rgb;
          if (sharp > 0.0) { // drawn a little coarser than the screen: bring fine detail back, without halos round bright edges
            vec3 a = texture2D(tScene, uv + vec2(px.x, 0.0)).rgb, b2 = texture2D(tScene, uv - vec2(px.x, 0.0)).rgb, d = texture2D(tScene, uv + vec2(0.0, px.y)).rgb, e = texture2D(tScene, uv - vec2(0.0, px.y)).rgb;
            vec3 lo = min(c, min(min(a, b2), min(d, e))), hi = max(c, max(max(a, b2), max(d, e)));
            vec3 w = sqrt(clamp(min(lo, 2.0 - hi) / max(hi, 0.001), 0.0, 1.0)) * -0.16 * sharp;
            c = clamp((c + (a + b2 + d + e) * w) / (1.0 + 4.0 * w), lo, hi);
          }
        }
        if (lens > 0.0) { vec4 q = melted(uv); if (q.a > 0.0) c = min(c, max(q.rgb * 1.5, vec3(0.7))); /* a lamp behind the edge is no white point on it */ c = mix(c, q.rgb, q.a * lens); }
        if (rush > 0.01) { // streaks towards the edge while dashing
          for (int i = 1; i < 6; i++) c += texture2D(tScene, uv - c0 * float(i) * 0.016 * rush * smoothstep(0.02, 0.3, r2)).rgb;
          c /= 6.0;
        }
        c = max(c, 0.0);
        if (ao > 0.0) { // bright, lit and glowing things keep their light; shade gets deeper and a little warmer
          float o = mix(1.0, texture2D(tAO, uv).r, ao), lm = dot(c, vec3(0.3, 0.6, 0.1));
          o = mix(o, 1.0, smoothstep(0.7, 2.2, lm) * 0.75);
          c *= pow(vec3(o), vec3(0.94, 1.0, 1.05));
        }
#ifndef NO_MIST
        ${MOOD_AIR} // mood:
#endif
        vec3 b = texture2D(tBloom1, uv).rgb * 0.8 + texture2D(tBloom2, uv).rgb * 0.9;
        c += b * strength * (1.0 + night * 0.35);
        vec2 rp = px * 3.2; c += rayCol * 0.25 * (texture2D(tRays, uv + rp).r + texture2D(tRays, uv - rp).r + texture2D(tRays, uv + vec2(rp.x, -rp.y)).r + texture2D(tRays, uv + vec2(-rp.x, rp.y)).r); // the four of them wash out the grain of the shafts
        c *= bright.x; vec3 raw = c * toneMappingExposure;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        c = mix(gl_FragColor.rgb, agx(raw * 1.24), film);
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        { float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), ch = (hi - lo) / max(hi, 0.001); c = mix(c, vec3(l), 0.18 * smoothstep(0.45, 0.95, ch) * smoothstep(0.02, 0.25, hi)); } // what is already loud is turned down a little
        c = mix(vec3(l), c, saturation * (1.0 - 0.7 * focus));
        c = (c - 0.5) * contrast + 0.5;
        c = c * gain + lift * (1.0 - l);
        c = mix(c, c * vec3(0.78, 0.98, 1.2) + vec3(0.0, 0.015, 0.05), focus);
        c *= 1.0 - smoothstep(0.18, 0.7, r2) * (bright.z + 0.30 * focus) * (1.0 - fxOn * fx.x * 0.85);
        ${MOOD_FILM} // mood:
#ifdef BRUSH
        ${PAINT_TAIL}
#endif
        ${MOOD_BRIGHT} // mood:
        c = mix(c, vec3(0.55, 0.02, 0.04), danger * smoothstep(0.08, 0.5, r2) * 0.55);
        c = mix(c, flash.rgb, flash.a);
        c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * mix(0.018, 0.026, step(0.001, tone.x));
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
    defines: { BRUSH: '' }, depthTest: false, depthWrite: false,
  });
  POST.plain = new THREE.ShaderMaterial({ uniforms: POST.comp.uniforms, vertexShader: vert, fragmentShader: POST.comp.fragmentShader, defines: {}, depthTest: false, depthWrite: false }); // mood: the same pass for worlds that are not painted

  // A soft light from the camera side keeps faces and trunks readable (placed in updateLook).
  R.rim = new THREE.DirectionalLight(0x9fd8ff, 0.28);
  R.scene.add(R.rim, R.rim.target);

  patchWaterMaterial();
  testDepth();
  initSpeed();
  applyQuality();
}

// Some graphics drivers cannot hand over the depth of a smoothed picture. Try it once on a tiny picture; if it fails,
// the world is drawn without edge smoothing instead of with wrong shadows.
function testDepth() {
  const r = R.renderer; if (!POST.gl2) return;
  const a = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType }), b = new THREE.WebGLRenderTarget(4, 4), px = new Uint8Array(4);
  a.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mk = f => new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.5, 1.0); }', fragmentShader: f });
  const m1 = mk('void main() { gl_FragColor = vec4(1.0); }'), m2 = mk('uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(t, vUv).r, 0.0, 0.0, 1.0); }');
  POST.quad.material = m1; r.setRenderTarget(a); r.render(POST.scene, POST.cam);
  m2.uniforms.t.value = a.depthTexture; POST.quad.material = m2; r.setRenderTarget(b); r.render(POST.scene, POST.cam);
  r.readRenderTargetPixels(b, 1, 1, 1, 1, px); r.setRenderTarget(null);
  POST.flat = Math.abs(px[0] - 191) > 3; // 0.5 in clip space is 0.75 in depth
  if (POST.flat) { console.info('No depth from smoothed pictures here: drawing without edge smoothing.'); r.getContext().getError(); }
  for (const x of [a, b, m1, m2]) x.dispose(); a.depthTexture.dispose();
}

function resizeGfx(w, h) {
  const pr = R.renderer.getPixelRatio();
  POST.w = Math.max(1, Math.floor(w * pr));
  POST.h = Math.max(1, Math.floor(h * pr));
  POST.rt.setSize(POST.w, POST.h);
  const gw = Math.ceil(POST.w / 2), gh = Math.ceil(POST.h / 2);
  POST.g.setSize(gw, gh); POST.o.setSize(gw, gh); POST.o2.setSize(gw, gh);
  POST.a.setSize(Math.ceil(POST.w / 4), Math.ceil(POST.h / 4));
  POST.b.setSize(Math.ceil(POST.w / 4), Math.ceil(POST.h / 4));
  POST.c.setSize(Math.ceil(POST.w / 8), Math.ceil(POST.h / 8));
  POST.d.setSize(Math.ceil(POST.w / 8), Math.ceil(POST.h / 8));
  POST.s.setSize(Math.ceil(POST.w / 4), Math.ceil(POST.h / 4));
}

function applyQuality() {
  const r = R.renderer, L = gfxLevel(), w = window.innerWidth, h = window.innerHeight; lightApply(); // LIGHT
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, L.most, Math.sqrt(L.px / (w * h))) * GFX.scale);
  { const c = R.sun.shadow.camera, q = L.reach || 28; if (c.right !== q) { c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); GFX.shadowDue = true; } }
  if (R.sun.shadow.mapSize.x !== L.shadow) {
    R.sun.shadow.mapSize.set(L.shadow, L.shadow);
    if (R.sun.shadow.map) { R.sun.shadow.map.dispose(); R.sun.shadow.map = null; }
    GFX.shadowDue = true;
  }
  const samples = POST.gl2 && !POST.flat && !window.__noMsaa ? L.samples : 0;
  if (POST.rt.samples !== samples) { POST.rt.samples = samples; POST.rt.dispose(); }
  POST.ao.uniforms.taps.value = GFX.quality === 'high' ? 12 : 8;
  { const D = POST.comp.defines, pic = GFX.quality === 'low' || GFX.quality === 'mid'; if (pic !== (D.NOISE_PIC !== undefined)) { if (pic) { D.NOISE_PIC = ''; POST.comp.uniforms.tNoise = { value: liteNoise() }; } else delete D.NOISE_PIC; POST.comp.needsUpdate = true; } } // the brush (js/paint.js) takes its noise out of a picture
  if (typeof resizeRenderer === 'function' && R.overlay) resizeRenderer();
  LAND.seenFrom = null; GRASS.key = ''; earthLevelStep(); // EARTH: the town follows, js/earthlook.js
  if (typeof showQuality === 'function') showQuality();
}

// ---------- Sky reflections ----------
// Image-based lighting: a blurred copy of the sky lights every material softly from all sides and
// gives metal and water their reflections. Rebuilt when the sky colours change (planet, sector, night).
const ENV = { scene: null, uniforms: null, target: null, raw: null, jobs: [], world: null, pmrem: null, sig: '', t: -99 };

function makeEnvScene() {
  ENV.uniforms = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, ground: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(0.6, 0.5, 0.4).normalize() }, sunColor: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({
    uniforms: ENV.uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, horizon, ground, sunDir, sunColor; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 c = d.y > 0.0 ? mix(horizon, top, pow(d.y, 0.5)) : mix(horizon, ground, pow(-d.y, 0.35));
        c += sunColor * pow(max(dot(d, sunDir), 0.0), 40.0) * 6.0;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  ENV.scene = new THREE.Scene();
  ENV.scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  ENV.pmrem = new THREE.PMREMGenerator(R.renderer);
}

function updateEnvironment(force = false) {
  if (!ENV.scene) makeEnvScene();
  const night = G.planet ? nightAmount() : 0;
  const theme = G.zones && G.zones.length ? THEMES[(G.currentZone || G.zones[0]).theme] : null;
  const u = ENV.uniforms;
  // The sky as seen from the ground lights things softly; scaled so it doesn't wash colours out.
  u.top.value.copy(R.skyTop).multiplyScalar(0.95);
  u.horizon.value.copy(R.skyColor).multiplyScalar(0.85);
  u.ground.value.set(theme ? theme.ground : '#5a5a50').multiplyScalar(0.6 * (1 - 0.6 * night));
  u.sunColor.value.copy(R.sun.color).multiplyScalar(R.sun.intensity * 0.3 * (lookOf(G.planet).envSun ?? 1)); // mood: envSun
  u.sunDir.value.copy(R.skyUniforms.sunDir.value);
  const q = c => [c.r, c.g, c.b].map(v => Math.round(v * 14)).join(',');
  const sig = `${q(u.top.value)}|${q(u.horizon.value)}|${q(u.ground.value)}|${Math.round(night * 8)}`;
  const now = performance.now() / 1000;
  if (ENV.jobs.length && !force) { do envStep(); while (ENV.jobs.length && ENV.world !== G.planet); return; } // one part per picture; whoever has left the world meanwhile gets the rest at once
  if (!force && (sig === ENV.sig || now - ENV.t < 2.5)) return;
  ENV.sig = sig;
  ENV.t = now;
  lightSky(u); if (LIGHT.on && ENV.target) { for (const t of [ENV.raw, ENV.pmrem._pingPongRenderTarget]) if (t) t.dispose(); return; } // LIGHT: its materials know the colours of the sky without a picture of it, so the two it was made with (14 MB) go back to the card; on another level the renderer sets them up again
  const once = force || !ENV.target || ENV.world !== G.planet; envBegin(once ? 1 : 36); if (once) while (ENV.jobs.length) envStep(); // a new world: at once, nobody sees it yet
  ENV.world = G.planet;
}
// The light of the surroundings is a picture of the sky, blurred a dozen times. All of it in one go made that picture of the game late, every two seconds at nightfall. Now each picture does a part, and the finished light is put in place with the last one.
// It is copied into a picture that stays: a new one every time would make every material look up its program again.
// The library makes a background material for each of these pictures and throws it away, and its program with it: the first one is kept, so the program stays and nothing waits for a new one.
function envBegin(slow) { // slow: over how many pictures the finished light fades in; put in place at once, trees and houses jumped a little brighter at every renewal
  const P = ENV.pmrem; if (!ENV.raw) { P._setSize(256); ENV.raw = P._allocateTargets(); ENV.raw.depthBuffer = true; }
  const blur = P._blur, list = []; P._blur = (...a) => { list.push(a); }; try { P._applyPMREM(ENV.raw); } finally { P._blur = blur; } // the library says what it would do; it is done below
  const quiet = f => () => { const r = R.renderer, was = r.autoClear; r.autoClear = false; try { f(); } finally { r.autoClear = was; } }, soft = q => quiet(() => { for (const a of q) P._blur(...a); }), A = ENV.raw, B = P._pingPongRenderTarget;
  ENV.jobs = [envSky, quiet(() => P._halfBlur(A, B, 0, 0, 0.02, 'latitudinal')), quiet(() => P._halfBlur(B, A, 0, 0, 0.02, 'longitudinal')), soft(list.slice(0, 2)), soft(list.slice(2))]; for (let left = slow; left > 0; left--) ENV.jobs.push(() => envLay(1 / left)); // the first blur is three quarters of the work: its two halves apart
}
function envSky() {
  const off = THREE.Material.prototype.dispose; if (!ENV.back) THREE.Material.prototype.dispose = function () { if (this.name === 'PMREM.Background') ENV.back = this; else off.call(this); };
  try { ENV.pmrem._sceneToCubeUV(ENV.scene, 0.1, 100, ENV.raw); } finally { THREE.Material.prototype.dispose = off; }
}
function envLay(share) {
  const r = R.renderer, t = ENV.raw.texture;
  if (!ENV.target) {
    ENV.target = new THREE.WebGLRenderTarget(ENV.raw.width, ENV.raw.height, { type: t.type, format: t.format, encoding: t.encoding, minFilter: t.minFilter, magFilter: t.magFilter, generateMipmaps: false, depthBuffer: false });
    ENV.target.texture.mapping = t.mapping; ENV.target.texture.isPMREMTexture = true;
  }
  if (!ENV.lay) ENV.lay = new THREE.ShaderMaterial({ uniforms: { tNew: { value: t }, share: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D tNew; uniform float share; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tNew, vUv).rgb, share); }',
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const auto = r.autoClear; r.autoClear = false; ENV.lay.uniforms.share.value = share; POST.quad.material = ENV.lay; r.setRenderTarget(ENV.target); r.render(POST.scene, POST.cam); r.autoClear = auto;
  R.scene.environment = ENV.target.texture;
}
function envStep() {
  const r = R.renderer, was = r.getRenderTarget(), q = ENV.raw; ENV.jobs.shift()(); r.setRenderTarget(was); q.scissorTest = false; q.viewport.set(0, 0, q.width, q.height); q.scissor.set(0, 0, q.width, q.height);
}

// A soft studio sky for the avatar preview: light from above, a darker floor.
function studioEnvironment(renderer) {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; void main() { vec3 d = normalize(vDir);
      vec3 c = d.y > 0.0 ? mix(vec3(0.35, 0.42, 0.55), vec3(0.9, 0.95, 1.0), d.y) : mix(vec3(0.35, 0.42, 0.55), vec3(0.08, 0.09, 0.1), -d.y);
      c += vec3(1.0, 0.95, 0.85) * pow(max(dot(d, normalize(vec3(0.5, 0.7, 0.6))), 0.0), 20.0) * 3.0;
      gl_FragColor = vec4(c, 1.0); }`,
  })));
  return onFlatGround(() => new THREE.PMREMGenerator(renderer).fromScene(scene, 0.04).texture); // js/avatar.js: on a hill the sphere of light would be culled
}

// ---------- Every frame ----------

function updateGfx(dt) {
  updateEnvironment();
  if (!G.paused) GFX.clock += dt;
  GRASS.uniforms.uTime.value = GFX.clock;
  if (G.player) GRASS.uniforms.uPlayer.value.set(G.player.x / PX, G.player.y / PX);
  if (WATER_NORMAL) {
    WATER_NORMAL.offset.set(GFX.clock * 0.02, GFX.clock * 0.013);
  }
}

// The things that glow, picked from the list of what was just drawn: neon trims, lamps, shots, fire, crystals.
// They are drawn once more, small, behind the same walls (the depth is already there), and blurred into light.
const GLOW_SCENE = { scene: null, list: [] };
function isGlowMaterial(m) {
  if (m.userData.glow !== undefined) return m.userData.glow;
  let glow = false;
  if (m.blending === THREE.AdditiveBlending) glow = true;
  else if (m.isMeshBasicMaterial && !m.vertexColors && m.color && (m.opacity === undefined || m.opacity > 0.3)) {
    // Bright and coloured: neon, fire, lasers. Pale or white things (ice, snow, moons) don't glow.
    const c = m.color;
    const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b);
    glow = mx > 0.45 && (mx - mn) / mx > 0.4;
  }
  if (m.lights || m.isMeshStandardMaterial) glow = false; // lit things need the lights of the real scene
  m.userData.glow = glow;
  return glow;
}
const darkSky = () => typeof EL !== 'undefined' && EL.sky && R.sky.material === EL.sky && EL.u.uDawn.value <= 0 && EL.sky.uniforms.uFlash.value <= 0; // the night sky of Earth lets no sun through: it does not shine over the roofs, and it is not drawn a second time
function renderGlow(target, pass) {
  const r = R.renderer, S = GLOW_SCENE, src = r.renderLists.get(R.scene, 0);
  if (!S.scene) { S.scene = new THREE.Scene(); S.scene.matrixWorldAutoUpdate = false; S.scene.children = S.list; }
  S.list.length = 0;
  for (const l of [src.opaque, src.transparent]) for (let i = 0; i < l.length; i++) {
    const it = l[i], o = it.object;
    // Glow sprites already fake a halo; drawing them again here would double it.
    if (o === R.sky && !darkSky() || (o.isMesh && isGlowMaterial(it.material))) S.list.push(o);
  }
  POST.depth.uniforms.tDepth.value = POST.rt.depthTexture;
  pass(POST.depth, target);
  S.scene.fog = R.scene.fog;
  const auto = r.autoClear; r.autoClear = false;
  R.skyUniforms.uMask.value = 1; // the sky answers with the sunlight it lets through
  r.render(S.scene, R.camera);
  R.skyUniforms.uMask.value = 0;
  r.autoClear = auto;
}

const drawPass = (material, target) => {
  const r = R.renderer;
  POST.quad.material = material;
  r.setRenderTarget(target);
  r.render(POST.scene, POST.cam);
};
function blurPass(src, dst, x, y, w, h) {
  POST.blur.uniforms.tDiffuse.value = src.texture;
  POST.blur.uniforms.dir.value.set(x / w, y / h);
  drawPass(POST.blur, dst);
}

// mood: whoever stands still still has a camera that creeps towards its place, by a tenth of a millimetre a picture, and every program was told. Drawn is the last place until it is a third of a millimetre away
// (less than a fifth of a point); the camera itself moves on. Not in films, not in flight.
const CAM_REST = { p: new THREE.Vector3(1e9, 0, 0), q: new THREE.Quaternion(), p1: new THREE.Vector3(), q1: new THREE.Quaternion() };
function renderScene() {
  const c = R.camera, K = CAM_REST, hold = c && !G.cine && !G.flight && !G.title && K.p.distanceToSquared(c.position) < 1e-7 && 1 - Math.abs(K.q.dot(c.quaternion)) < 1.5e-9;
  if (hold) { K.p1.copy(c.position); K.q1.copy(c.quaternion); c.position.copy(K.p); c.quaternion.copy(K.q); c.updateMatrixWorld(); } else if (c) { K.p.copy(c.position); K.q.copy(c.quaternion); }
  drawAll();
  if (hold) { c.position.copy(K.p1); c.quaternion.copy(K.q1); }
}
function drawAll() {
  const r = R.renderer, L = gfxLevel(), u = POST.comp.uniforms;
  if (!POST.w) return;
  // The picture of the shadows is renewed every second or third frame: nobody sees it, and it is a third of the work.
  GFX.frame++;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = GFX.shadowDue || GFX.frame % L.every === 0 || !R.sun.shadow.map;
  GFX.shadowDue = false;
  paintMix(r, lookFx.paper > 0);
  moodPano(); // mood: the sky is painted once, not for every point
  fogKind(); // mood: which of the two programs of every material (js/look.js)
  r.setRenderTarget(POST.rt); FOLK.cover.value = POST.rt.samples ? 1 : 0;
  lightDraw(() => r.render(R.scene, R.camera)); // LIGHT: with a painted sky
  r.shadowMap.needsUpdate = false;
  u.tScene.value = POST.rt.texture;
  u.sharp.value = r.getPixelRatio() < (window.devicePixelRatio || 1) - 0.05 ? L.sharp : 0;
  u.px.value.set(1 / POST.w, 1 / POST.h);
  u.night.value = G.planet ? nightAmount() : 0;
  u.time.value = GFX.clock;
  u.aspect.value = POST.w / POST.h;
  const land = !G.flight || G.flight.road && G.flight.T.shade !== false, shade = L.ao && land ? 1 : 0; // nothing touches anything in space
  u.ao.value = shade;
  let ray = 0;
  if (L.post) {
    renderGlow(POST.g, drawPass);
    POST.copy.uniforms.tDiffuse.value = POST.g.texture;
    drawPass(POST.copy, POST.a);
    if (shade) {
      const c = R.camera, th = Math.tan(c.fov * Math.PI / 360), q = POST.ao.uniforms, v = POST.aoBlur.uniforms;
      q.tDepth.value = POST.rt.depthTexture; q.px.value.set(1 / POST.g.width, 1 / POST.g.height); q.proj.value.set(th * c.aspect, th, c.near, c.far);
      drawPass(POST.ao, POST.o);
      v.tDiffuse.value = POST.o.texture; v.dir.value.set(1.4 / POST.g.width, 0); drawPass(POST.aoBlur, POST.o2);
      v.tDiffuse.value = POST.o2.texture; v.dir.value.set(0, 1.4 / POST.g.height); drawPass(POST.aoBlur, POST.o);
    }
    // Sun shafts: smear the visible sunlight away from the sun, wherever it is near the screen.
    tmpV.copy(R.skyUniforms.sunDir.value).multiplyScalar(300).add(R.camera.position).applyMatrix4(R.camera.matrixWorldInverse);
    const ahead = tmpV.z < 0;
    tmpV.applyMatrix4(R.camera.projectionMatrix);
    const off = Math.max(Math.abs(tmpV.x), Math.abs(tmpV.y));
    ray = ahead && land ? clamp((2.4 - off) / 1.2, 0, 1) : 0;
    if (ray > 0 || READY.on && !READY.open) { // always behind a cover: every world has a program of its own for it, which was made when one first turned towards the light, at the wheel for instance
      POST.rays.uniforms.tDiffuse.value = POST.a.texture;
      POST.rays.uniforms.sun.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5);
      drawPass(POST.rays, POST.s);
    }
    const aw = POST.a.width, ah = POST.a.height, cw = POST.c.width, ch = POST.c.height;
    blurPass(POST.a, POST.b, 1, 0, aw, ah);
    blurPass(POST.b, POST.a, 0, 1, aw, ah);
    blurPass(POST.a, POST.d, 1, 0, cw, ch);
    blurPass(POST.d, POST.c, 0, 1, cw, ch);
  }
  // Conversation: sharp at the face, soft behind it.
  const lens = L.post && typeof TALK !== 'undefined' && !G.flight ? TALK.k * TALK.k : 0; u.lens.value = lens > 0.02 ? 1 : 0;
  if (lens > 0.02) {
    if (!POST.f) POST.f = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); if (POST.f.width !== POST.g.width || POST.f.height !== POST.g.height) POST.f.setSize(POST.g.width, POST.g.height);
    const q = POST.lens.uniforms, c = R.camera; q.tDiffuse.value = POST.rt.texture; q.tDepth.value = POST.rt.depthTexture; q.px.value.set(1 / POST.f.width, 1 / POST.f.height); q.proj.value.set(c.near, c.far); q.at.value.set(Math.max(0.5, c.position.distanceTo(TALK.look)), lens, 0.02);
    drawPass(POST.lens, POST.f); u.tLens.value = POST.f.texture; u.sharpAt.value.set(q.at.value.x, lens); u.tDepth.value = POST.rt.depthTexture; u.nearFar.value.set(c.near, c.far); /* moodUniforms and paintUniforms set these two only where they have something to do */
  } else if (POST.f) { POST.f.dispose(); POST.f = null; u.tLens.value = null; }
  u.tAO.value = POST.o.texture;
  u.tBloom1.value = POST.a.texture;
  u.tBloom2.value = POST.c.texture;
  u.strength.value = L.post ? 0.6 * walkGlow() : 0;
  u.tRays.value = POST.s.texture;
  u.rayCol.value.copy(R.skyUniforms.sunColor.value).multiplyScalar(ray * 0.75 * lookOf(G.planet).fogSun);
  { const none = L.mist === 0, D = POST.plain.defines; if (none !== (D.NO_MIST !== undefined)) { if (none) D.NO_MIST = ''; else delete D.NO_MIST; POST.plain.needsUpdate = true; } } // mood: without mist the last pass does not read the depth at all, which costs a card more than the mist itself
  moodUniforms(u); paintUniforms(u); drawPass(LIGHT.on ? lightComp() : u.fxOn.value > 0.5 || !lookReal() && G.planet.id !== 'earth' /* EARTH: is not painted either, and the long pass cost its first landing 1.4 s */ || G.planet.id === 'nocturne' ? POST.comp : POST.plain, null); // LIGHT: its own last pass · mood: without the brush the last pass is a third as long
}

// ---------- Ground textures ----------

// Tiling detail textures, close to white so they only add texture to the ground's own colours.
function groundTexture(kind) {
  if (GROUND_TEX[kind]) return GROUND_TEX[kind];
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  const rnd = seededRandom(kind.length * 97 + 13);
  c.fillStyle = '#e6e6e6';
  c.fillRect(0, 0, S, S);
  // Draws a shape at x,y and on the opposite edges so the texture tiles without seams.
  const wrap = draw => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) draw(ox, oy); };
  const blotches = (n, rMin, rMax, light, dark, alpha) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * S, y = rnd() * S, r = rMin + rnd() * (rMax - rMin);
      const v = rnd() < 0.5 ? light : dark;
      c.fillStyle = `rgba(${v},${v},${v},${alpha * (0.4 + rnd() * 0.6)})`;
      wrap((ox, oy) => { c.beginPath(); c.arc(x + ox, y + oy, r, 0, TAU); c.fill(); });
    }
  };
  if (kind === 'tile') {
    blotches(120, 4, 20, 255, 170, 0.15);
    c.strokeStyle = 'rgba(80,90,100,0.45)';
    c.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      c.beginPath(); c.moveTo(i * S / 4, 0); c.lineTo(i * S / 4, S); c.stroke();
      c.beginPath(); c.moveTo(0, i * S / 4); c.lineTo(S, i * S / 4); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.fillRect(i * S / 4 + 3, j * S / 4 + 3, S / 4 - 6, 3);
  } else {
    blotches(kind === 'snow' ? 60 : 140, 6, 26, 255, kind === 'snow' ? 200 : 150, 0.22);
    blotches(kind === 'snow' ? 300 : 900, 0.6, 2.2, 255, kind === 'sand' ? 160 : 110, kind === 'snow' ? 0.25 : 0.4);
    if (kind === 'grass' || kind === 'mud') {
      // Short strokes like blades of grass seen from above.
      for (let i = 0; i < 1400; i++) {
        const x = rnd() * S, y = rnd() * S, a = rnd() * TAU, l = 2 + rnd() * 4;
        const v = rnd() < 0.5 ? 255 : 120;
        c.strokeStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.25})`;
        c.lineWidth = 1;
        wrap((ox, oy) => { c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); });
      }
    }
    if (kind === 'sand') {
      // Wind ripples.
      c.strokeStyle = 'rgba(150,150,150,0.18)';
      c.lineWidth = 2;
      for (let y = 0; y < S; y += 9) {
        c.beginPath();
        for (let x = 0; x <= S; x += 4) c.lineTo(x, y + Math.sin((x / S) * TAU * 2 + y) * 3);
        c.stroke();
      }
    }
    if (kind === 'rock') {
      c.strokeStyle = 'rgba(70,70,70,0.35)';
      c.lineWidth = 1.2;
      for (let i = 0; i < 26; i++) {
        let x = rnd() * S, y = rnd() * S;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 30; y += (rnd() - 0.5) * 30; c.lineTo(x, y); }
        c.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, R.renderer.capabilities.getMaxAnisotropy());
  GROUND_TEX[kind] = tex;
  return tex;
}

// Material for a sector's ground: its vertex colours times a detail texture.
function groundMaterial(theme, metres) {
  const kind = GROUND_KIND[theme];
  // Photo ground with relief where there is one (js/scenery.js).
  const photo = kind !== 'tile' && groundPhoto(kind || 'rock');
  if (photo) {
    return new THREE.MeshStandardMaterial({ vertexColors: true, map: track(groundPhotoClone(photo, photo.map, metres)),
      normalMap: track(groundPhotoClone(photo, photo.normal, metres)), normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: kind === 'snow' ? 0.75 : 0.95, metalness: 0 });
  }
  const base = groundTexture(kind || 'rock');
  const tex = base.clone();
  tex.needsUpdate = true;
  const tile = GROUND_KIND[theme] === 'tile' ? 4 : 3.2;
  tex.repeat.set(metres / tile, metres / tile);
  track(tex);
  return new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: kind === 'snow' ? 0.7 : kind === 'tile' ? 0.6 : 0.97, metalness: kind === 'tile' ? 0.3 : 0 });
}

// ---------- Grass ----------

function grassMaterial() {
  if (GRASS.material) return GRASS.material;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, map: grassPicture() });
  m.alphaToCoverage = true;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, GRASS.uniforms, { cover: FOLK.cover });
    shader.vertexShader = 'uniform vec4 uCloud, uBars; varying float vShadeG;\n' + CLOUD_SHADE + '\nattribute vec4 tuft; uniform float uTime; uniform vec2 uPlayer, uCam, uSpan; uniform float uWind, uPainted, uFew; uniform vec4 uBare; uniform vec3 uLie[4]; uniform sampler2D uMask, uHt;\n' + shader.vertexShader.replace('#include <project_vertex>', GRASS_VERT + '\n  vShadeG = cloudShade(gw); // mood: at the corners of a blade, not for every point of it').replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(gw, 1.0);');
    // Both sides of a blade face up, so the back of a blade is not black.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 lv = (vec4(-normalize(vViewPosition), 0.0) * viewMatrix).xyz; shadeOnce = vShadeG; totalEmissiveRadiance += diffuseColor.rgb * uLeafSun * pow(max(dot(lv, uLeafDir), 0.0), 6.0) * smoothstep(0.02, 0.2, vColor.g) * 0.3 * shadeOnce; }`); // mood: no light through a blade that stands in shade
    Object.assign(shader.uniforms, LEAF);
    // Blades of a picture: they keep their width far away, and their edges are smoothed by the samples of the picture where there are any.
    shader.fragmentShader = '#define SHADE_ONCE\nvarying float vShadeG; uniform vec3 uLeafSun, uLeafDir; uniform float cover;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `
      { vec2 tz = vUv * vec2(512.0, 256.0), du = dFdx(tz), dv = dFdy(tz); float lod = max(0.0, 0.5 * log2(max(dot(du, du), dot(dv, dv)))), a = clamp((diffuseColor.a * (1.0 + 0.30 * lod) - 0.45) / max(fwidth(diffuseColor.a), 0.03) + 0.5, 0.0, 1.0); if (a < (cover > 0.5 && uWash.x < 0.5 ? 0.08 : 0.5)) discard; diffuseColor.a = uWash.x > 0.5 ? 0.5 : cover > 0.5 ? a : 1.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(0.95, 1.5, 0.5) + 0.06, uWash.x * 0.6); }`).replace('#include <output_fragment>', 'gl_FragColor = vec4(outgoingLight, diffuseColor.a);');
  };
  GRASS.material = m;
  return m;
}

// A strip of a meadow, painted once: some hundred thin blades of three kinds, bent, dark at the foot, with stalks and ears of grass between them.
// The top edge is a plain white band for the blades that are real geometry.
function grassPicture() {
  if (GRASS.picture) return GRASS.picture; const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), R = seededRandom(2024);
  const blade = (x, h, w, lean, l, warm) => { const top = [x + lean * h, H - h], mid = [x + lean * h * 0.32, H - h * 0.58], g = c.createLinearGradient(0, H, 0, H - h), t = k => `rgb(${Math.round(l * k * (1 + warm))},${Math.round(l * k)},${Math.round(l * k * (0.94 - warm))})`; g.addColorStop(0, t(0.52)); g.addColorStop(0.45, t(0.86)); g.addColorStop(1, t(1.08)); c.fillStyle = g;
    for (const o of [-W, 0, W]) { c.beginPath(); c.moveTo(x - w + o, H + 2); c.quadraticCurveTo(mid[0] - w * 0.8 + o, mid[1], top[0] + o, top[1]); c.quadraticCurveTo(mid[0] + w * 0.8 + o, mid[1], x + w + o, H + 2); c.fill(); } return top; };
  for (let k = 0; k < 3; k++) for (let i = 0; i < 62; i++) { const h = (0.34 + 0.5 * Math.pow(R(), 1.3)) * 226 * (1.05 - k * 0.12); blade(R() * W, h, 1.7 + R() * 1.9, (R() - 0.5) * 0.85, 132 + k * 34 + R() * 40, R() < 0.22 ? 0.16 : 0.02); }
  for (let i = 0; i < 9; i++) { const q = blade(R() * W, 170 + R() * 56, 0.9, (R() - 0.5) * 0.4, 205, 0.12); for (let e = 0; e < 7; e++) { c.fillStyle = `rgb(${214 - e * 5},${196 - e * 5},${150 - e * 5})`; c.beginPath(); c.ellipse(q[0] + (e % 2 ? 2.2 : -2.2), q[1] + 3 + e * 4.2, 1.7, 3.6, e % 2 ? 0.45 : -0.45, 0, TAU); c.fill(); } }
  // The colour goes on where there is nothing, so that no dark edge appears in the distance.
  const im = c.getImageData(0, 0, W, H), d = im.data; for (let x = 0; x < W; x++) { let l = [120, 120, 112]; for (let y = 0; y < H; y++) { const i = (y * W + x) * 4; if (y < 14) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 255; continue; } if (d[i + 3] > 200) l = [d[i], d[i + 1], d[i + 2]]; else { const k = d[i + 3] / 255; for (let e = 0; e < 3; e++) d[i + e] = d[i + e] * k + (150 - 50 * y / H) * (1 - k); } } } c.putImageData(im, 0, 0);
  const t = new THREE.DataTexture(new Uint8Array(im.data.buffer), W, H); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (GRASS.picture = t);
}

// One tuft: thin, curved blades of different heights, dark at the root and lighter at the tip. Normals point up so they light
// like the ground. Seven bent blades near the camera; further away four plain ones, wider, that cover the same.
function grassGeometry(near) {
  const key = near ? 'near' : 'far';
  if (GRASS[key]) return GRASS[key];
  const pos = [], col = [], nor = [], idx = [], uv = [], rnd = seededRandom(77), white = () => { while (uv.length < pos.length / 3 * 2) uv.push(0.5, 0.02); };
  for (let i = 0; i < (near ? 5 : 0); i++) {
    const a = (i / 7) * Math.PI + rnd() * 0.6;
    const w = (0.005 + rnd() * 0.0045) * (near ? 1 : 2.1), h = 0.45 + rnd() * 0.55;
    const ca = Math.cos(a) * w, sa = Math.sin(a) * w;
    const ox = (rnd() - 0.5) * 0.15, oz = (rnd() - 0.5) * 0.15; // blades spread a little at the root
    const la = a + 1.57 + (rnd() - 0.5) * 0.8, lean = 0.05 + rnd() * 0.2;
    const lx = Math.cos(la) * lean, lz = Math.sin(la) * lean;
    const v = 0.75 + rnd() * 0.4, dry = rnd() < 0.2 ? 1 : 0, A = [0.3, 0.3, 0.3], M = [0.58 * v * (1 + dry * 0.35), 0.58 * v, 0.55 * v * (1 - dry * 0.2)], T = [0.86 * v * (1 + dry * 0.55), 0.84 * v * (1 + dry * 0.1), 0.7 * v]; // one blade in five is dry
    if (!near && i % 2) continue;
    const o = pos.length / 3;
    pos.push(ox - ca, 0, oz - sa, ox + ca, 0, oz + sa); col.push(...A, ...A);
    if (near) { pos.push(ox - ca * 0.7 + lx * 0.3, h * 0.5, oz - sa * 0.7 + lz * 0.3, ox + ca * 0.7 + lx * 0.3, h * 0.5, oz + sa * 0.7 + lz * 0.3); col.push(...M, ...M); idx.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } else idx.push(o, o + 1, o + 2);
    pos.push(ox + lx, h, oz + lz); col.push(...T);
  }
  white();
  // Two pictures of meadow that cross each other fill the space between: as many triangles as the four plain blades of before.
  for (let i = 0; i < 2; i++) { const a = i * 1.5708 + 0.4, w = near ? 0.17 : 0.21, h = near ? 0.92 : 1.0, ca = Math.cos(a) * w, sa = Math.sin(a) * w, o = pos.length / 3, u = 0.5 * i + 0.1, F = near ? 1.15 : 1.3; pos.push(-ca, 0, -sa, ca, 0, sa, -ca + sa * 0.3, h, -sa - ca * 0.3, ca + sa * 0.3, h, sa - ca * 0.3); uv.push(u, 0.995, u + 0.36, 0.995, u, 0.075, u + 0.36, 0.075); col.push(F, F, F * 0.95, F, F, F * 0.95, 2.7, 2.65, 2.3, 2.7, 2.65, 2.3); idx.push(o, o + 1, o + 3, o, o + 3, o + 2); }
  for (let k = 0; k < pos.length; k += 3) nor.push(0, 1, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); // times the tuft's own colour
  g.setIndex(idx);
  return (GRASS[key] = g);
}

// ---------- Water ----------

// A tiling normal map made of overlapping waves; it scrolls slowly so lakes shimmer in the sun.
function waterNormalTexture() {
  const S = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  const img = c.createImageData(S, S);
  const h = (x, y) => {
    const u = (x / S) * TAU, v = (y / S) * TAU;
    return Math.sin(u * 3 + v * 2) * 0.5 + Math.sin(u * 5 - v * 3 + 1.3) * 0.3 + Math.sin(-u * 2 + v * 7 + 0.4) * 0.2 + Math.sin(u * 9 + v * 4) * 0.12;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
    const n = new THREE.Vector3(-dx * 2.2, -dy * 2.2, 1).normalize();
    const i = (y * S + x) * 4;
    img.data[i] = (n.x * 0.5 + 0.5) * 255;
    img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
    img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

// Lava: dark crust plates drifting over a white-hot core, brightest in the cracks.
const LAVA_TIME = { value: 0 };
function patchLavaMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  m.onBeforeCompile = sh => {
    sh.uniforms.lavaTime = LAVA_TIME;
    sh.vertexShader = 'varying vec3 vLp; varying vec2 vLo;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vLo = position.xz; vec4 lw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lw = instanceMatrix * lw;
      #endif
      vLp = (modelMatrix * lw).xyz;`);
    sh.fragmentShader = `uniform float lavaTime; varying vec3 vLp; varying vec2 vLo;
      vec2 lh(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      float cracks(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = 0.5 + 0.4 * sin(lavaTime * 0.35 + 6.28 * lh(i + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        return b - a; }\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = vLp.xz + 0.18 * sin(vLp.zx * 2.3 + lavaTime * 0.3);
      float c1 = cracks(q * 1.5), c2 = cracks(q * 3.6 + 7.0), rd = length(vLo) / 1.4;
      float heat = (1.0 - smoothstep(0.015, 0.15, c1)) + 0.30 * (1.0 - smoothstep(0.0, 0.10, c2)) * (1.0 - smoothstep(0.2, 0.5, c1)) + 0.05 * sin(lavaTime * 1.4 + vLp.x); // mood: black plates that drift, thin cracks, only the middle of a crack is white hot
      heat *= 1.2 - 0.6 * smoothstep(0.6, 1.0, rd); float rim = smoothstep(0.40, 0.16, c1);
      diffuseColor.rgb = mix(vec3(0.010, 0.007, 0.007), vec3(0.16, 0.022, 0.004), rim);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.25, 0.18, 0.016), smoothstep(0.15, 0.6, heat));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(3.0, 1.55, 0.50), smoothstep(0.85, 1.25, heat));`);
  };
  m.customProgramCacheKey = () => 'lava';
  DECOR_DEFS.lava.parts[0].material = m;
  DECOR_DEFS.lava.parts.splice(1, 1); // the old flat bright disc
}

function patchWaterMaterial() {
  patchLavaMaterial();
  WATER_NORMAL = waterNormalTexture();
  for (const kind of ['pond', 'lake']) {
    const part = DECOR_DEFS[kind].parts[0];
    const old = part.material;
    // Glossy and slightly see-through: reflects the sky (environment map) and sparkles in the sun.
    part.material = new THREE.MeshStandardMaterial({
      color: old.color.clone().lerp(new THREE.Color('#12343a'), 0.85), transparent: true, opacity: 0.92, depthWrite: false,
      roughness: 0.07, metalness: 0, envMapIntensity: 1.3, normalMap: WATER_NORMAL, normalScale: new THREE.Vector2(0.42, 0.42),
    });
    // Look down and you see into it; look across and it carries the sky. Near the bank it thins out over the ground.
    const g = part.geometry; g.computeBoundingSphere(); const rad = g.boundingSphere.radius;
    part.material.onBeforeCompile = sh => {
      sh.uniforms.wSky = { value: R.skyColor }; sh.uniforms.wTop = { value: R.skyTop };
      sh.vertexShader = 'varying float vShore;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vShore = length(position) / ${rad.toFixed(3)};`);
      sh.fragmentShader = 'uniform vec3 wSky, wTop; varying float vShore;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = (texture2D( normalMap, vUv ).xyz + texture2D( normalMap, vUv.yx * vec2(2.3, -2.1) ).xyz + texture2D( normalMap, vUv * 0.37 + 0.2 ).xyz) * 0.6667 - 1.0;')).replace('#include <output_fragment>', `#include <output_fragment>
        { float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(wTop, wSky, 0.2 + 0.6 * fr) * vec3(0.62, 0.74, 0.78), 0.06 + 0.6 * fr);
          float sh1 = smoothstep(1.0, 0.8, vShore); gl_FragColor.a *= mix(0.12, mix(0.80, 1.0, fr), sh1); }`);
    };
    part.material.customProgramCacheKey = () => 'water' + rad.toFixed(3);
  }
}
