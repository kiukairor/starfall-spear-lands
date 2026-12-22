// Graphics extras: real bloom and colour grading (post-processing), textured ground, wind-blown grass
// that bends around you, rippling water, and a Beautiful / Fast quality setting.

const GFX_KEY = 'starfall.gfx';
const GFX = {
  quality: localStorage.getItem(GFX_KEY) || 'high', // 'high' = Beautiful, 'low' = Fast
  auto: !localStorage.getItem(GFX_KEY), // drop to Fast by itself if the game runs slowly
  clock: 0, scale: 1,
  fps: { t: 0, frames: 0, checks: 0 },
};
const POST = {};
const GRASS = { uniforms: { uMask: { value: null }, uHt: { value: null }, uCam: { value: new THREE.Vector2() }, uSpan: { value: new THREE.Vector2(0, 1) }, uTime: { value: 0 }, uPlayer: { value: new THREE.Vector2() }, uWind: { value: 1 } } };
const GROUND_TEX = {};
let WATER_NORMAL = null;

const isHighGfx = () => GFX.quality === 'high';

// Which detail texture each theme's ground uses, and whether grass grows there (colour, density 0..1).
const GROUND_KIND = {
  outpost: 'grass', ruins: 'grass', forest: 'grass', jungle: 'grass', swamp: 'mud', mushroom: 'grass',
  scrap: 'sand', desert: 'sand', temple: 'sand', den: 'rock',
  snow: 'snow', ice: 'snow', lab: 'tile',
  graveyard: 'rock', hollow: 'rock', citadel: 'tile', volcano: 'rock', dragon: 'rock', voidgate: 'rock',
};
const GRASS_THEMES = {
  outpost: { base: '#45603a', tip: '#7d8f56', density: 0.35 },
  ruins: { base: '#38602e', tip: '#7f9a4e', density: 1 },
  forest: { base: '#2a5228', tip: '#6a9a48', density: 1 },
  jungle: { base: '#1c4a22', tip: '#5b9040', density: 1 },
  swamp: { base: '#3a4a2a', tip: '#7a8a4a', density: 0.6 },
  mushroom: { base: '#4a3a5a', tip: '#a08ac8', density: 0.7 },
  graveyard: { base: '#3a3a32', tip: '#7a7a5a', density: 0.35 },
  hollow: { base: '#2e2a38', tip: '#6a5a7a', density: 0.3 },
};

// ---------- Setup ----------

function initGfx() {
  const r = R.renderer;
  const gl2 = r.capabilities.isWebGL2;
  // Rendered in high dynamic range (half floats); tone mapping happens in the final pass.
  const hdr = { type: THREE.HalfFloatType };
  POST.rt = new THREE.WebGLRenderTarget(1, 1, Object.assign({ samples: gl2 ? 4 : 0 }, hdr));
  // Half size: what glows, and how far away everything is. The contact shadows are worked out from that distance.
  POST.g = new THREE.WebGLRenderTarget(1, 1, hdr);
  POST.g.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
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
  POST.copy = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: vert,
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = texture2D(tDiffuse, vUv); }', depthTest: false, depthWrite: false });
  // Contact shadows: how much of the sky each spot can see, from the distances around it. Near things darken where they meet:
  // feet and ground, walls and floor, leaves inside a bush, fingers round a grip. r = light, g = distance (for the soft edge).
  POST.ao = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, px: { value: new THREE.Vector2() }, proj: { value: new THREE.Vector4() } }, vertexShader: vert,
    fragmentShader: `uniform sampler2D tDepth; uniform vec2 px; uniform vec4 proj; varying vec2 vUv; // proj: tan x, tan y, near, far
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
        for (int i = 0; i < 14; i++) {
          float k = (float(i) + 0.5) / 14.0, a = spin + float(i) * 2.39996;
          vec3 v = at(vUv + vec2(cos(a) * px.x / px.y, sin(a)) * rad * k * (0.35 + 0.65 * k)) - p;
          float q = dot(v, v), len = sqrt(q);
          sum += max(0.0, dot(v, n) / (len + 0.001) - 0.09 - d * 0.0012) * (1.0 - smoothstep(world * 0.6, world * 1.5, len));
        }
        float ao = clamp(1.0 - sum / 14.0 * 2.5, 0.0, 1.0);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(28.0, 70.0, d)), sqrt(d / 80.0), 0.0, 1.0);
      }`, depthTest: false, depthWrite: false });
  POST.aoBlur = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: vert,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
      void main() { vec2 c = texture2D(tDiffuse, vUv).rg; float s = c.r, w = 1.0;
        for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tDiffuse, vUv + dir * float(i)).rg; float k = exp(-abs(q.g - c.g) * 90.0) * (1.0 - abs(float(i)) * 0.16); s += q.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`, depthTest: false, depthWrite: false });
  // Final image: scene + two bloom sizes, film tone mapping, then a gentle grade (contrast, saturation, warm highlights).
  POST.comp = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: null }, tBloom1: { value: null }, tBloom2: { value: null }, tRays: { value: null }, tAO: { value: null }, ao: { value: 0 }, strength: { value: 0.6 },
      saturation: { value: 1.04 }, contrast: { value: 1.05 }, night: { value: 0 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) },
      rayCol: { value: new THREE.Color() }, time: { value: 0 }, aspect: { value: 1.6 }, shock: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
      punch: { value: 0 }, rush: { value: 0 }, focus: { value: 0 }, danger: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) } },
    vertexShader: vert,
    fragmentShader: `uniform sampler2D tScene, tBloom1, tBloom2, tRays, tAO; uniform float ao, strength, saturation, contrast, night, time, aspect, punch, rush, focus, danger;
      uniform vec3 lift, gain, rayCol; uniform vec4 shock, flash; varying vec2 vUv;
      void main() {
        vec2 uv = vUv, c0 = vUv - 0.5;
        // A shockwave bends the picture as it passes.
        if (shock.w > 0.001) {
          vec2 q = vUv - shock.xy; q.x *= aspect; float r = length(q);
          float k = exp(-pow((r - shock.z) * 16.0, 2.0)) * shock.w;
          uv -= (q / max(r, 0.001)) * vec2(1.0 / aspect, 1.0) * k * 0.035;
        }
        float r2 = dot(c0, c0);
        vec3 c;
        float ca = punch * 0.012 * r2 * 4.0;
        if (ca > 0.00002) c = vec3(texture2D(tScene, uv + c0 * ca).r, texture2D(tScene, uv).g, texture2D(tScene, uv - c0 * ca).b);
        else c = texture2D(tScene, uv).rgb;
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
        vec3 b = texture2D(tBloom1, uv).rgb * 0.8 + texture2D(tBloom2, uv).rgb * 0.9;
        c += b * strength * (1.0 + night * 0.35);
        c += rayCol * texture2D(tRays, uv).r;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        c = gl_FragColor.rgb;
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, saturation * (1.0 - 0.7 * focus));
        c = (c - 0.5) * contrast + 0.5;
        c = c * gain + lift * (1.0 - l);
        c = mix(c, c * vec3(0.78, 0.98, 1.2) + vec3(0.0, 0.015, 0.05), focus);
        c *= 1.0 - smoothstep(0.18, 0.7, r2) * (0.42 + 0.35 * focus);
        c = mix(c, vec3(0.55, 0.02, 0.04), danger * smoothstep(0.08, 0.5, r2) * 0.55);
        c = mix(c, flash.rgb, flash.a);
        c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });

  // A soft light from the camera side keeps faces and trunks readable (placed in updateLook).
  R.rim = new THREE.DirectionalLight(0x9fd8ff, 0.28);
  R.scene.add(R.rim, R.rim.target);

  patchWaterMaterial();
  applyQuality();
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
  const high = isHighGfx();
  const r = R.renderer;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1) * (high ? GFX.scale : 1));
  const size = high ? 2048 : 1024;
  if (R.sun.shadow.mapSize.x !== size) {
    R.sun.shadow.mapSize.set(size, size);
    if (R.sun.shadow.map) { R.sun.shadow.map.dispose(); R.sun.shadow.map = null; }
  }
  if (R.grass) R.grass.count = high ? R.grass.userData.full : Math.floor(R.grass.userData.full * 0.4);
  if (typeof resizeRenderer === 'function' && R.overlay) resizeRenderer();
  const label = `Graphics: ${isHighGfx() ? 'beautiful' : 'fast'}`;
  for (const id of ['pause-gfx', 'gfx-info']) document.getElementById(id).textContent = label;
}

function toggleGraphics() {
  GFX.quality = isHighGfx() ? 'low' : 'high';
  GFX.auto = false; GFX.scale = 1;
  localStorage.setItem(GFX_KEY, GFX.quality);
  applyQuality();
}

// ---------- Sky reflections ----------
// Image-based lighting: a blurred copy of the sky lights every material softly from all sides and
// gives metal and water their reflections. Rebuilt when the sky colours change (planet, sector, night).
const ENV = { scene: null, uniforms: null, target: null, pmrem: null, sig: '', t: -99 };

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
  u.sunColor.value.copy(R.sun.color).multiplyScalar(R.sun.intensity * 0.3);
  u.sunDir.value.copy(R.skyUniforms.sunDir.value);
  const q = c => [c.r, c.g, c.b].map(v => Math.round(v * 25)).join(',');
  const sig = `${q(u.top.value)}|${q(u.horizon.value)}|${q(u.ground.value)}|${Math.round(night * 20)}`;
  const now = performance.now() / 1000;
  if (!force && (sig === ENV.sig || now - ENV.t < 1)) return;
  ENV.sig = sig;
  ENV.t = now;
  const old = ENV.target;
  ENV.target = ENV.pmrem.fromScene(ENV.scene, 0.02);
  R.scene.environment = ENV.target.texture;
  if (old) old.dispose();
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
  return new THREE.PMREMGenerator(renderer).fromScene(scene, 0.04).texture;
}

// ---------- Every frame ----------

function updateGfx(dt) {
  updateEnvironment();
  const frozen = G.running && timeFrozen();
  if (!G.paused && !frozen) GFX.clock += dt;
  GRASS.uniforms.uTime.value = GFX.clock;
  if (G.player) GRASS.uniforms.uPlayer.value.set(G.player.x / PX, G.player.y / PX);
  if (WATER_NORMAL) {
    WATER_NORMAL.offset.set(GFX.clock * 0.02, GFX.clock * 0.013);
  }
  watchSpeed();
}

// Keep it smooth by itself. Below 48 frames a second for a while: fewer pixels, in two steps nobody notices much.
// Still below 32, or far too slow from the start: Fast. A choice made in the menu is never overruled.
function watchSpeed() {
  const f = GFX.fps, now = performance.now(), gap = clamp((now - (f.last || now)) / 1000, 0, 0.25);
  f.last = now;
  if (!GFX.auto || !isHighGfx() || !G.running || G.paused || G.dialogue || G.cine || document.hidden) return;
  if (f.world !== R.world) { f.world = R.world; f.t = f.frames = 0; f.rest = 3; } // the first seconds on a world are always uneven
  if (f.rest > 0) { f.rest -= gap; return; }
  f.t += gap; f.frames++;
  if (f.t < 3) return;
  const fps = f.frames / f.t;
  f.t = f.frames = 0; f.now = fps;
  f.slow = fps < 48 ? (f.slow || 0) + 1 : 0;
  if (f.slow < 2) return;
  f.slow = 0; f.rest = 1;
  if (fps > 24 && (GFX.scale > 0.65)) GFX.scale -= 0.2;
  else if (fps < 32) { GFX.quality = 'low'; toast('Graphics set to Fast for smoother play (change it in the pause menu)', '#8fb0c8'); }
  else return;
  applyQuality();
}

function renderScene() {
  const r = R.renderer;
  if (!isHighGfx() || !POST.w) {
    r.render(R.scene, R.camera);
    return;
  }
  r.setRenderTarget(POST.rt);
  r.render(R.scene, R.camera);
  const pass = (material, target) => {
    POST.quad.material = material;
    r.setRenderTarget(target);
    r.render(POST.scene, POST.cam);
  };
  renderGlowSource(POST.g);
  POST.copy.uniforms.tDiffuse.value = POST.g.texture;
  pass(POST.copy, POST.a);
  const shade = G.flight ? 0 : 1; // nothing touches anything in space
  if (shade) {
    const c = R.camera, th = Math.tan(c.fov * Math.PI / 360), q = POST.ao.uniforms;
    q.tDepth.value = POST.g.depthTexture; q.px.value.set(1 / POST.g.width, 1 / POST.g.height); q.proj.value.set(th * c.aspect, th, c.near, c.far);
    pass(POST.ao, POST.o);
    const u = POST.aoBlur.uniforms;
    u.tDiffuse.value = POST.o.texture; u.dir.value.set(1.4 / POST.g.width, 0); pass(POST.aoBlur, POST.o2);
    u.tDiffuse.value = POST.o2.texture; u.dir.value.set(0, 1.4 / POST.g.height); pass(POST.aoBlur, POST.o);
  }
  POST.comp.uniforms.tAO.value = POST.o.texture; POST.comp.uniforms.ao.value = shade;
  // Sun shafts: smear the visible sunlight away from the sun, wherever it is near the screen.
  tmpV.copy(R.skyUniforms.sunDir.value).multiplyScalar(300).add(R.camera.position).applyMatrix4(R.camera.matrixWorldInverse);
  const ahead = tmpV.z < 0;
  tmpV.applyMatrix4(R.camera.projectionMatrix);
  const off = Math.max(Math.abs(tmpV.x), Math.abs(tmpV.y));
  const ray = ahead && !G.flight ? clamp((2.4 - off) / 1.2, 0, 1) : 0;
  if (ray > 0) {
    POST.rays.uniforms.tDiffuse.value = POST.a.texture;
    POST.rays.uniforms.sun.value.set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5);
    pass(POST.rays, POST.s);
  }
  const blur = (src, dst, x, y, w, h) => {
    POST.blur.uniforms.tDiffuse.value = src.texture;
    POST.blur.uniforms.dir.value.set(x / w, y / h);
    pass(POST.blur, dst);
  };
  const aw = POST.a.width, ah = POST.a.height, cw = POST.c.width, ch = POST.c.height;
  blur(POST.a, POST.b, 1, 0, aw, ah);
  blur(POST.b, POST.a, 0, 1, aw, ah);
  blur(POST.a, POST.d, 1, 0, cw, ch);
  blur(POST.d, POST.c, 0, 1, cw, ch);
  const u = POST.comp.uniforms;
  u.tScene.value = POST.rt.texture;
  u.tBloom1.value = POST.a.texture;
  u.tBloom2.value = POST.c.texture;
  u.night.value = G.planet ? nightAmount() : 0;
  u.tRays.value = POST.s.texture;
  u.rayCol.value.copy(R.skyUniforms.sunColor.value).multiplyScalar(ray * 0.75 * lookOf(G.planet).fogSun);
  u.time.value = GFX.clock;
  u.aspect.value = POST.w / POST.h;
  pass(POST.comp, null);
}

// Only things that give off light glow: neon trims, lamps, shots, fire, crystals, sky bodies.
// Everything else is drawn black (so walls still hide the glow behind them) into a small target.
const GLOW_BLACK = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
// The same black, for materials that need care: leaves with holes, the terrain (it carries its own hills), two-sided things.
const GLOW_BLACKS = {};
function blackFor(m) {
  if (Array.isArray(m)) return GLOW_BLACK;
  const cut = m.alphaTest > 0 && m.map, land = m.defines && m.defines.NO_HILL !== undefined;
  if (!cut && !land && m.side === THREE.FrontSide) return GLOW_BLACK;
  const key = (cut ? m.map.uuid : '') + '|' + land + '|' + m.side;
  if (!GLOW_BLACKS[key]) {
    const b = GLOW_BLACKS[key] = GLOW_BLACK.clone(); b.side = m.side;
    if (cut) { b.map = m.map; b.alphaTest = m.alphaTest; }
    if (land) b.defines = { NO_HILL: '' };
  }
  return GLOW_BLACKS[key];
}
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
  m.userData.glow = glow;
  return glow;
}

function renderGlowSource(target) {
  const r = R.renderer, scene = R.scene;
  const swapped = [], hidden = [];
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return;
    const m = o.material;
    if (o === R.grass) { hidden.push(o); return; } // its blades are placed by their own shader
    if (o === R.sky) return; // drawn in mask mode: only the sun
    // Glow sprites already fake a halo; drawing them again here would double it.
    if (!o.isSprite && !Array.isArray(m) && isGlowMaterial(m)) return;
    if (o.isSprite || o.isPoints || o.isLine || (!Array.isArray(m) && m.transparent)) hidden.push(o);
    else swapped.push([o, m]);
  });
  for (const o of hidden) o.visible = false;
  for (const [o, m] of swapped) o.material = blackFor(m);
  const bg = scene.background;
  scene.background = null;
  const autoShadow = r.shadowMap.autoUpdate;
  r.shadowMap.autoUpdate = false;
  r.setRenderTarget(target);
  r.setClearColor(0x000000, 1);
  r.clear();
  R.skyUniforms.uMask.value = 1;
  r.render(scene, R.camera);
  R.skyUniforms.uMask.value = 0;
  r.shadowMap.autoUpdate = autoShadow;
  scene.background = bg;
  for (const o of hidden) o.visible = true;
  for (const [o, m] of swapped) o.material = m;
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
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, GRASS.uniforms);
    shader.vertexShader = 'uniform float uTime; uniform vec2 uPlayer, uCam, uSpan; uniform float uWind; uniform sampler2D uMask, uHt;\n' + shader.vertexShader.replace('#include <project_vertex>', GRASS_VERT);
    // Both sides of a blade face up, so the back of a blade is not black.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 lv = (vec4(-normalize(vViewPosition), 0.0) * viewMatrix).xyz; totalEmissiveRadiance += diffuseColor.rgb * uLeafSun * pow(max(dot(lv, uLeafDir), 0.0), 4.0) * smoothstep(0.02, 0.2, vColor.g) * 0.8; }`);
    Object.assign(shader.uniforms, LEAF);
    shader.fragmentShader = 'uniform vec3 uLeafSun, uLeafDir;\n' + shader.fragmentShader;
  };
  GRASS.material = m;
  return m;
}

// One tuft: five thin, curved blades of different heights, dark at the root and lighter at the tip.
// Normals point up so they light like the ground.
function grassGeometry() {
  if (GRASS.geometry) return GRASS.geometry;
  const pos = [], col = [], nor = [];
  const rnd = seededRandom(77);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI + rnd() * 0.6;
    const w = 0.005 + rnd() * 0.0045, h = 0.45 + rnd() * 0.55;
    const ca = Math.cos(a) * w, sa = Math.sin(a) * w;
    const ox = (rnd() - 0.5) * 0.15, oz = (rnd() - 0.5) * 0.15; // blades spread a little at the root
    const la = a + 1.57 + (rnd() - 0.5) * 0.8, lean = 0.05 + rnd() * 0.2;
    const lx = Math.cos(la) * lean, lz = Math.sin(la) * lean;
    // Root, middle (bent a little) and tip.
    const r0 = [ox - ca, 0, oz - sa], r1 = [ox + ca, 0, oz + sa];
    const m0 = [ox - ca * 0.7 + lx * 0.3, h * 0.5, oz - sa * 0.7 + lz * 0.3], m1 = [ox + ca * 0.7 + lx * 0.3, h * 0.5, oz + sa * 0.7 + lz * 0.3];
    const t = [ox + lx, h, oz + lz];
    pos.push(...r0, ...r1, ...m1, ...r0, ...m1, ...m0, ...m0, ...m1, ...t);
    const v = 0.75 + rnd() * 0.4, dry = rnd() < 0.2 ? 1 : 0, A = [0.3, 0.3, 0.3], M = [0.58 * v * (1 + dry * 0.35), 0.58 * v, 0.55 * v * (1 - dry * 0.2)], T = [0.86 * v * (1 + dry * 0.55), 0.84 * v * (1 + dry * 0.1), 0.7 * v]; // one blade in five is dry
    col.push(...A, ...A, ...M, ...A, ...M, ...M, ...M, ...M, ...T);
    for (let k = 0; k < 9; k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); // times the instance colour: darker roots
  GRASS.geometry = g;
  return g;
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
      float heat = (1.0 - smoothstep(0.02, 0.34, c1)) + 0.45 * (1.0 - smoothstep(0.0, 0.25, c2)) + 0.18 + 0.1 * sin(lavaTime * 1.4 + vLp.x);
      heat *= 1.15 - 0.75 * smoothstep(0.55, 1.0, rd);
      diffuseColor.rgb = mix(vec3(0.035, 0.012, 0.01), vec3(1.15, 0.16, 0.015), smoothstep(0.1, 0.6, heat));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(2.1, 0.95, 0.22), smoothstep(0.7, 1.35, heat));`);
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
      color: old.color.clone().lerp(new THREE.Color('#1c3a3c'), 0.82).multiplyScalar(0.8), transparent: true, opacity: 0.92, depthWrite: false,
      roughness: 0.07, metalness: 0, envMapIntensity: 1.3, normalMap: WATER_NORMAL, normalScale: new THREE.Vector2(0.28, 0.28),
    });
    // Look down and you see into it; look across and it carries the sky. Near the bank it thins out over the ground.
    const g = part.geometry; g.computeBoundingSphere(); const rad = g.boundingSphere.radius;
    part.material.onBeforeCompile = sh => {
      sh.uniforms.wSky = { value: R.skyColor }; sh.uniforms.wTop = { value: R.skyTop };
      sh.vertexShader = 'varying float vShore;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vShore = length(position) / ${rad.toFixed(3)};`);
      sh.fragmentShader = 'uniform vec3 wSky, wTop; varying float vShore;\n' + sh.fragmentShader.replace('#include <output_fragment>', `#include <output_fragment>
        { float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(wTop, wSky, 0.35 + 0.6 * fr) * 0.8, 0.12 + 0.72 * fr);
          float sh1 = smoothstep(1.0, 0.8, vShore); gl_FragColor.a *= mix(0.25, mix(0.86, 1.0, fr), sh1); }`);
    };
    part.material.customProgramCacheKey = () => 'water' + rad.toFixed(3);
  }
}
