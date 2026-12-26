// Look 1, the picture as a whole: key P, old and new. Only on look.html. The world is drawn as always (js/gfx.js); what comes after the drawing is new:
//   contact shadows   from the depths, in arcs (how far the horizon rises on both sides of a point), two sizes at once, brought to full size along the edges of things
//   glow              out of the picture itself, in six sizes: whatever is bright shines, not only what is on a list; the largest ones are the light that wet air scatters
//   edges             a lamp or a lit window keeps its steps even when everything is drawn four times: smoothed after the film, not before
//   colours           a film with deep, clean blacks and room in the lights; dark parts of a picture are lifted by their surroundings, not by a grey veil
// The level "Light" gets the colours and the edges only: no further pass. LPIC.off switches single pieces off, for measuring: { ao, glow, air, edge, film }.
const LPIC = { side: { now: true, old: false }, off: {}, rt: null, made: false, ms: {} };
function lookPicture(on) { const s = lookOld() ? 'old' : 'now'; if (on !== undefined) LPIC.side[s] = !!on; return LPIC.side[s]; } // the old side shows the old picture until one asks for the new one there, too
const LP_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LP_DEPTH = `uniform highp sampler2D tDepth; uniform vec4 proj; float dist(vec2 uv) { float z = texture2D(tDepth, uv).r * 2.0 - 1.0; return 2.0 * proj.z * proj.w / (proj.w + proj.z - z * (proj.w - proj.z)); }`; // proj: tan x, tan y, near, far
function lpicMake() {
  const M = (u, f, d = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: LP_VERT, fragmentShader: f, defines: d, depthTest: false, depthWrite: false, toneMapped: false }), U = v => ({ value: v }), T = (type, near) => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: near ? THREE.NearestFilter : THREE.LinearFilter, magFilter: near ? THREE.NearestFilter : THREE.LinearFilter });
  const P = LPIC; P.proj = new THREE.Vector4(); P.px = new THREE.Vector2(); P.rt = { ao: T(THREE.HalfFloatType, true), ao2: T(THREE.HalfFloatType, true), g: [], u: [] }; for (let i = 0; i < 6; i++) { P.rt.g.push(T(THREE.HalfFloatType)); if (i < 5) P.rt.u.push(T(THREE.HalfFloatType)); }
  P.aoM = M({ tDepth: U(null), proj: U(P.proj), px: U(new THREE.Vector2()), size: U(new THREE.Vector4(0.35, 1.6, 0, 0)) }, `${LP_DEPTH} uniform vec2 px; uniform vec4 size; varying vec2 vUv;
    vec3 at(vec2 uv) { float d = dist(uv); return vec3((uv * 2.0 - 1.0) * proj.xy * d, -d); }
    float ac(float x) { return (-0.69813170 * x * x - 0.87266463) * x + 1.57079633; } // arc cosine, near enough
    void main() {
      vec3 p = at(vUv); float d = -p.z; if (d > size.w) { gl_FragColor = vec4(1.0, d, 0.0, 1.0); return; }
      vec3 l = p - at(vUv - vec2(px.x, 0.0)), r = at(vUv + vec2(px.x, 0.0)) - p, b = p - at(vUv - vec2(0.0, px.y)), t = at(vUv + vec2(0.0, px.y)) - p, n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t)), v = normalize(-p);
      float g = 52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))), spin = fract(g), jit = fract(g * 7.31 + 0.37), sum = 0.0, world = mix(size.x, size.y, smoothstep(1.0, 14.0, d)), flat0 = 0.004 + 0.0022 * d, /* paint on a road and the grain of the depths throw no shade */ rad = clamp(world / (d * proj.y) * 0.5, px.y * 4.0, 0.25);
      for (int s = 0; s < SLICES; s++) {
        float phi = (float(s) + spin) * 3.14159265 / float(SLICES); vec2 o = vec2(cos(phi), sin(phi)); vec3 dir = vec3(o, 0.0), od = dir - dot(dir, v) * v, ax = normalize(cross(od, v)), pn = n - ax * dot(n, ax);
        float len = max(length(pn), 1e-4), cn = clamp(dot(pn, v) / len, -1.0, 1.0), gm = sign(dot(od, pn)) * ac(cn), h1 = cos(gm + 1.57079633), h2 = cos(gm - 1.57079633), lo1 = h1, lo2 = h2; vec2 st = o * vec2(px.x / px.y, 1.0) * rad;
        for (int i = 0; i < STEPS; i++) {
          float k = (float(i) + jit) / float(STEPS); k = k * k + 0.012; vec3 a = at(vUv + st * k) - p, c = at(vUv - st * k) - p; float la = length(a), lc = length(c);
          h1 = max(h1, mix(lo1, dot(a, v) / max(la, 1e-4), (1.0 - smoothstep(world * 0.45, world, la)) * smoothstep(flat0, flat0 * 2.5, dot(a, n)))); h2 = max(h2, mix(lo2, dot(c, v) / max(lc, 1e-4), (1.0 - smoothstep(world * 0.45, world, lc)) * smoothstep(flat0, flat0 * 2.5, dot(c, n))));
        }
        float a1 = ac(clamp(h1, -1.0, 1.0)), a2 = -ac(clamp(h2, -1.0, 1.0)); sum += len * 0.25 * (-cos(2.0 * a1 - gm) + cn + 2.0 * a1 * sin(gm) - cos(2.0 * a2 - gm) + cn + 2.0 * a2 * sin(gm));
      }
      float ao = clamp(sum / float(SLICES), 0.0, 1.0); gl_FragColor = vec4(mix(ao, 1.0, smoothstep(size.w * 0.5, size.w, d)), d, 0.0, 1.0);
    }`, { SLICES: 2, STEPS: 4 });
  P.aoB = M({ tAO: U(null), dir: U(new THREE.Vector2()) }, `uniform highp sampler2D tAO; uniform vec2 dir; varying vec2 vUv;
    void main() { vec2 c = texture2D(tAO, vUv).rg; float s = c.r, w = 1.0, t = 1.0 / (0.02 + c.g * 0.02); vec2 q; float k;
      for (int i = 1; i < 4; i++) { float f = float(i), g = 1.0 - f * 0.2; q = texture2D(tAO, vUv + dir * f).rg; k = g * max(0.0, 1.0 - abs(q.g - c.g) * t); s += q.r * k; w += k; q = texture2D(tAO, vUv - dir * f).rg; k = g * max(0.0, 1.0 - abs(q.g - c.g) * t); s += q.r * k; w += k; }
      gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`);
  P.down = M({ t: U(null), px: U(new THREE.Vector2()), first: U(0), white: U(1.2) }, `uniform sampler2D t; uniform vec2 px; uniform float first, white; varying vec2 vUv; // thirteen looks; the first step holds single hot points down, or they flicker. a: how much of it is brighter than a white thing can be, that is: what shines by itself
    vec4 S; float N; vec4 q(vec2 o) { vec4 a = min(texture2D(t, vUv + o * px), vec4(24.0)); if (first > 0.5) a.a = max(dot(a.rgb, vec3(0.3, 0.6, 0.1)) - white, 0.0); return a; } void add(vec4 a, float k) { float w = k * mix(1.0, 1.0 / (1.0 + dot(a.rgb, vec3(0.2, 0.7, 0.1))), first); S += a * w; N += w; }
    void main() { S = vec4(0.0); N = 0.0;
#ifdef FEW
      add(q(vec2(-1.0, 1.0)), 1.0); add(q(vec2(1.0, 1.0)), 1.0); add(q(vec2(-1.0, -1.0)), 1.0); add(q(vec2(1.0, -1.0)), 1.0);
#else
      vec4 a = q(vec2(-2.0, 2.0)), b = q(vec2(0.0, 2.0)), c = q(vec2(2.0, 2.0)), d = q(vec2(-2.0, 0.0)), e = q(vec2(0.0)), f = q(vec2(2.0, 0.0)), h = q(vec2(-2.0, -2.0)), i = q(vec2(0.0, -2.0)), j = q(vec2(2.0, -2.0));
      add((q(vec2(-1.0, 1.0)) + q(vec2(1.0, 1.0)) + q(vec2(-1.0, -1.0)) + q(vec2(1.0, -1.0))) * 0.25, 0.5); add((a + b + d + e) * 0.25, 0.125); add((b + c + e + f) * 0.25, 0.125); add((d + e + h + i) * 0.25, 0.125); add((e + f + i + j) * 0.25, 0.125);
#endif
      gl_FragColor = max(S / N, 0.0);
    }`); P.down4 = new THREE.ShaderMaterial({ uniforms: P.down.uniforms, vertexShader: LP_VERT, fragmentShader: P.down.fragmentShader, defines: { FEW: '' }, depthTest: false, depthWrite: false, toneMapped: false });
  P.up = M({ t: U(null), tB: U(null), px: U(new THREE.Vector2()), mixK: U(0.5) }, `uniform sampler2D t, tB; uniform vec2 px; uniform float mixK; varying vec2 vUv;
    void main() { vec2 a = px, b = vec2(px.x, -px.y); vec4 s = texture2D(t, vUv) * 4.0 + (texture2D(t, vUv + vec2(px.x, 0.0)) + texture2D(t, vUv - vec2(px.x, 0.0)) + texture2D(t, vUv + vec2(0.0, px.y)) + texture2D(t, vUv - vec2(0.0, px.y))) * 2.0 + texture2D(t, vUv + a) + texture2D(t, vUv - a) + texture2D(t, vUv + b) + texture2D(t, vUv - b);
      gl_FragColor = mix(texture2D(tB, vUv), s / 16.0, mixK); }`);
  P.film = { exp: U(1), con: U(1.12), sat: U(1.06), local: U(0.22), warm: U(new THREE.Vector3(1.02, 1.0, 0.975)), cool: U(new THREE.Vector3(0.94, 1.0, 1.09)), toe: U(0.0), edgeDark: U(0.24), grain: U(0.012) };
  P.head = `uniform float exp0, con, sat0, local, toe, edgeDark, grain, time; uniform vec3 warm, cool;
    // Film. In: light. Out: what the screen shows (already with its curve). A shoulder that lets strong light go to white slowly, a short toe; hue is held by mixing the curve per colour with the curve of the brightest one.
    vec3 lpCurve(vec3 x) { return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); }
    vec3 lpFilm(vec3 c, float around) {
      float gl = pow(clamp(0.18 / max(around, 0.004), 0.12, 12.0), local); c *= exp0 * gl; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, sat0), 0.0);
      c = 0.18 * pow(c / 0.18 + 1e-5, vec3(con)); float m = max(c.r, max(c.g, c.b)) + 1e-5; vec3 a = lpCurve(c * 0.72), b = c / m * lpCurve(vec3(m * 0.72)); b = mix(b, vec3(1.0), pow(clamp(b.r * 0.33 + b.g * 0.34 + b.b * 0.33, 0.0, 1.0), 4.0) * 0.5); c = clamp(mix(a, b, 0.45), 0.0, 1.0);
      float y = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(cool, warm, smoothstep(0.02, 0.45, y)); c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c)); }`;
  const F = P.film; P.last = M({ tScene: U(null), tAO: U(null), tDepth: U(null), proj: U(P.proj), px: U(P.px), tG1: U(null), tG2: U(null), glow: U(0.05), halo: U(0.1), haze: U(new THREE.Vector4(0, 0, 0, 0)), aoK: U(1), time: U(0), exp0: F.exp, con: F.con, sat0: F.sat, local: F.local, warm: F.warm, cool: F.cool, toe: F.toe, edgeDark: F.edgeDark, grain: F.grain, tLens: U(null), lens: U(0), aoPx: U(new THREE.Vector2()), flash: U(new THREE.Vector4()) }, `${LP_DEPTH} ${P.head}
    uniform highp sampler2D tAO; uniform sampler2D tScene, tG1, tG2, tLens; uniform vec2 px, aoPx; uniform vec4 haze, flash; uniform float glow, aoK, lens, halo; varying vec2 vUv;
    float lpL(vec2 o) { vec3 q = texture2D(tScene, vUv + o * px).rgb * exp0; float l = dot(q, vec3(0.3, 0.6, 0.1)); return l / (0.22 + l); }
    vec3 lpT(vec3 c) { return c / (1.0 + max(c.r, max(c.g, c.b))); } vec3 lpI(vec3 c) { return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.004); }
    void main() {
      vec2 c0 = vUv - 0.5; float r2 = dot(c0, c0); vec3 c = texture2D(tScene, vUv).rgb;
#ifdef EDGE
      { float m = dot(c * exp0, vec3(0.3, 0.6, 0.1)); m = m / (0.22 + m); float a = lpL(vec2(-0.5, -0.5)), b = lpL(vec2(0.5, -0.5)), d = lpL(vec2(-0.5, 0.5)), e = lpL(vec2(0.5, 0.5)), lo = min(m, min(min(a, b), min(d, e))), hi = max(m, max(max(a, b), max(d, e)));
        if (hi - lo > max(0.035, hi * 0.10)) { vec2 dir = vec2(-((a + b) - (d + e)), (a + d) - (b + e)); float s = 1.0 / (min(abs(dir.x), abs(dir.y)) + 0.02); dir = clamp(dir * s, -8.0, 8.0) * px;
          vec3 n = 0.5 * (lpT(texture2D(tScene, vUv + dir * 0.1667).rgb) + lpT(texture2D(tScene, vUv - dir * 0.1667).rgb)), w = n * 0.5 + 0.25 * (lpT(texture2D(tScene, vUv + dir * 0.5).rgb) + lpT(texture2D(tScene, vUv - dir * 0.5).rgb)); float lw = dot(lpI(w) * exp0, vec3(0.3, 0.6, 0.1)); lw = lw / (0.22 + lw); c = lpI(lw < lo || lw > hi ? n : w); }
#ifndef PLAIN
        else { vec3 a3 = texture2D(tScene, vUv + vec2(px.x, 0.0)).rgb, b3 = texture2D(tScene, vUv - vec2(px.x, 0.0)).rgb, d3 = texture2D(tScene, vUv + vec2(0.0, px.y)).rgb, e3 = texture2D(tScene, vUv - vec2(0.0, px.y)).rgb; vec3 av = (a3 + b3 + d3 + e3) * 0.25; c = clamp(c + (c - av) * 0.35, min(c, min(min(a3, b3), min(d3, e3))) * 0.92, max(c, max(max(a3, b3), max(d3, e3))) * 1.08); } // quiet parts: a little crisper instead
#endif
      }
#endif
      c = max(c, 0.0); if (lens > 0.0) { vec4 q = texture2D(tLens, vUv); c = mix(c, q.rgb, smoothstep(0.02, 0.22, q.a) * lens); }
      float d = dist(vUv);
#ifdef AO
      { // four half-size points around this one, the ones at the same distance count
        vec2 u = vUv / aoPx - 0.5, f = fract(u), b = (floor(u) + 0.5) * aoPx; vec2 q0 = texture2D(tAO, b).rg, q1 = texture2D(tAO, b + vec2(aoPx.x, 0.0)).rg, q2 = texture2D(tAO, b + vec2(0.0, aoPx.y)).rg, q3 = texture2D(tAO, b + aoPx).rg; vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y) * (1.0 / (0.004 * d + 0.002 + abs(vec4(q0.g, q1.g, q2.g, q3.g) - d)));
        float o = mix(1.0, dot(w, vec4(q0.r, q1.r, q2.r, q3.r)) / max(dot(w, vec4(1.0)), 1e-6), aoK), lm = dot(c, vec3(0.3, 0.6, 0.1)) * exp0; o = mix(o, 1.0, smoothstep(0.5, 2.0, lm) * 0.8); // what shines keeps its light
        vec3 al = clamp(c / max(max(c.r, max(c.g, c.b)), 1e-4), 0.0, 1.0) * 0.45; c *= max(vec3(o), ((o * (2.0404 * al - 0.3324) - (4.7951 * al - 0.6417)) * o + (2.7552 * al + 0.6903)) * o); } // light goes back and forth in a corner and takes the colour of its walls
#endif
#ifdef PLAIN
      float around = 0.18;
#else
      vec4 h1 = texture2D(tG1, vUv), h2 = texture2D(tG2, vUv); vec3 g1 = h1.rgb, g2 = h2.rgb; float around = dot(g2, vec3(0.2126, 0.7152, 0.0722)) * exp0;
      if (haze.x > 0.0) { float a = (1.0 - exp(-max(d - haze.y, 0.0) * haze.x)) * haze.z; c = mix(c, g2, a); }
      c = mix(c, g1, glow) + g1 / max(dot(g1, vec3(0.3, 0.6, 0.1)), 1e-4) * (h1.a * 0.4 + h2.a) * halo; // the air round what shines by itself; a white wall has none
#endif
      c = lpFilm(c, around); c *= 1.0 - smoothstep(0.16, 0.72, r2) * edgeDark;
      c += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * grain * (1.6 - dot(c, vec3(0.33))); c = mix(c, flash.rgb, flash.a); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`, { AO: '', EDGE: '' }); LPIC.made = true;
}
function lpicSize() { // half size for shadows and the first glow, then halves of halves
  const P = LPIC, w = POST.w, h = POST.h, R2 = P.rt; if (P.w === w && P.h === h) return; P.w = w; P.h = h; const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); R2.ao.setSize(hw, hh); R2.ao2.setSize(hw, hh); let a = hw, b = hh; for (let i = 0; i < 6; i++) { R2.g[i].setSize(Math.max(2, a), Math.max(2, b)); if (i < 5) R2.u[i].setSize(Math.max(2, a), Math.max(2, b)); a = Math.ceil(a / 2); b = Math.ceil(b / 2); }
  P.px.set(1 / w, 1 / h); P.last.uniforms.aoPx.value.set(1 / hw, 1 / hh);
}
// What a room wants from the new picture: api.look({ pic: { exp, con, sat, local, warm, cool, glow, halo: [how strong the light round what shines, from which brightness on (1.2: brighter than white paper)], haze: [how thick, from where, how much], ao, size: [near, far] } }).
const LP_USUAL = { exp: 1, con: 1.12, sat: 1.06, local: 0.2, warm: [1.02, 1, 0.975], cool: [0.94, 1, 1.09], glow: 0.075, halo: [0.12, 1.2], haze: [0, 0, 0], ao: 1, size: [0.35, 1.6], edge: 0.24 }, LP_TOWN = { exp: 1.75, con: 1.32, sat: 1.22, local: 0.2, warm: [1.05, 1, 0.95], cool: [0.90, 0.99, 1.13], glow: 0.07, halo: [0.12, 1.2], haze: [0.010, 6, 0.40], ao: 1, size: [0.4, 2.2], edge: 0.2 };
const LP_ROOM = { ship: { local: 0.04, glow: 0.05, halo: [0.8, 1.2] }, face: { sat: 0.86, con: 1.05, local: 0.16, warm: [1.005, 1, 0.99], cool: [0.96, 1, 1.05] }, street: { haze: [0.013, 10, 0.42], glow: 0.09 } }; // what a room gets from here, unless it says otherwise itself
function lpicWants() { const A = LKR.draw, w = Object.assign({}, A ? LP_USUAL : LP_TOWN, A && LP_ROOM[LKR.id], A && A.film.pic), F = LPIC.film; F.exp.value = R.renderer.toneMappingExposure * w.exp; F.con.value = w.con; F.sat.value = w.sat * (A ? A.film.sat ?? 1 : 1); F.local.value = w.local; F.warm.value.set(...w.warm); F.cool.value.set(...w.cool); F.edgeDark.value = w.edge; return w; }
const lpicOn = () => LPIC.side[lookOld() ? 'old' : 'now'] && !!POST.w && !G.flight;
function lpicDraw() {
  if (typeof LST === 'object' && LST.ao) { LST.ao[0].ao = LST.ao[1]; LST.ao = null; } // the street sends the old contact shadows away (js/look-street.js); the new ones may stay
  const P = LPIC, r = R.renderer, L = gfxLevel(), c = R.camera, off = P.off; if (!P.made) lpicMake(); lpicSize(); GFX.frame++; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = GFX.shadowDue || GFX.frame % L.every === 0 || !R.sun.shadow.map; GFX.shadowDue = false;
  paintMix(r, false); moodPano(); fogKind(); r.setRenderTarget(POST.rt); FOLK.cover.value = POST.rt.samples ? 1 : 0; lightDraw(() => r.render(R.scene, R.camera)); r.shadowMap.needsUpdate = false;
  const w = lpicWants(), th = Math.tan(c.fov * Math.PI / 360), u = P.last.uniforms, high = GFX.quality === 'high', low = !L.ao, plain = LIGHT.on; P.proj.set(th * c.aspect, th, c.near, c.far);
  const ao = !off.ao && w.ao > 0 && !low, edge = !off.edge, D = P.last.defines; if (ao !== (D.AO !== undefined)) { if (ao) D.AO = ''; else delete D.AO; P.last.needsUpdate = true; } if (plain !== (D.PLAIN !== undefined)) { if (plain) D.PLAIN = ''; else delete D.PLAIN; P.last.needsUpdate = true; } if (edge !== (D.EDGE !== undefined)) { if (edge) D.EDGE = ''; else delete D.EDGE; P.last.needsUpdate = true; }
  if (ao) { const a = P.aoM, b = P.aoB.uniforms, s = high ? 3 : 2, n = high ? 5 : 4; if (a.defines.SLICES !== s) { a.defines.SLICES = s; a.defines.STEPS = n; a.needsUpdate = true; } a.uniforms.tDepth.value = POST.rt.depthTexture; a.uniforms.px.value.set(1 / P.rt.ao.width, 1 / P.rt.ao.height); a.uniforms.size.value.set(w.size[0], w.size[1], 0, Math.min(c.far * 0.95, 90)); drawPass(a, P.rt.ao);
    b.tAO.value = P.rt.ao.texture; b.dir.value.set(1 / P.rt.ao.width, 0); drawPass(P.aoB, P.rt.ao2); b.tAO.value = P.rt.ao2.texture; b.dir.value.set(0, 1 / P.rt.ao.height); drawPass(P.aoB, P.rt.ao); u.tAO.value = P.rt.ao.texture; u.aoK.value = w.ao; }
  if (!plain) { const d = P.down.uniforms, p = P.up.uniforms, g = P.rt.g, last = high ? 0 : 1; let src = POST.rt; // Balanced and Fast: fewer looks for the first step, and the glow stays at a quarter
    for (let i = 0; i < 6; i++) { d.t.value = src.texture; d.white.value = w.halo[1] / P.film.exp.value; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = src === POST.rt ? 1 : 0; drawPass(high || i ? P.down : P.down4, g[i]); src = g[i]; }
    for (let i = 4; i >= last; i--) { p.t.value = src.texture; p.tB.value = g[i].texture; p.px.value.set(1 / src.width, 1 / src.height); p.mixK.value = i > 2 ? 0.62 : 0.5; drawPass(P.up, P.rt.u[i]); src = P.rt.u[i]; } u.tG1.value = src.texture; u.tG2.value = P.rt.u[3].texture; }
  // the lens of a conversation, as before (js/gfx.js)
  const A = LKR.draw, B = A && A.film.blur, lens = L.post && (B || typeof TALK !== 'undefined' && !A && TALK.k > 0.15) ? B ? B.much ?? 1 : TALK.k * TALK.k : 0; u.lens.value = lens > 0.02 ? 1 : 0;
  if (lens > 0.02) { if (!POST.f) POST.f = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); if (POST.f.width !== POST.g.width || POST.f.height !== POST.g.height) POST.f.setSize(POST.g.width, POST.g.height); const q = POST.lens.uniforms; q.tDiffuse.value = POST.rt.texture; q.tDepth.value = POST.rt.depthTexture; q.px.value.set(1 / POST.f.width, 1 / POST.f.height); q.proj.value.set(c.near, c.far); q.at.value.set(Math.max(0.3, B ? B.at : c.position.distanceTo(TALK.look)), lens, 0.02); drawPass(POST.lens, POST.f); u.tLens.value = POST.f.texture; }
  u.tScene.value = POST.rt.texture; u.tDepth.value = POST.rt.depthTexture; u.glow.value = off.glow ? 0 : w.glow; u.halo.value = off.glow ? 0 : w.halo[0]; u.haze.value.set(off.air ? 0 : w.haze[0], w.haze[1], w.haze[2], 0); u.time.value = GFX.clock; { const f = POST.comp.uniforms.flash; if (f) u.flash.value.copy(f.value); }
  if (off.film) P.film.local.value = 0; if (P.show) { if (!P.grey) P.grey = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: LP_VERT, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(t, vUv).rrr, 1.0); }', depthTest: false, depthWrite: false }); P.grey.uniforms.t.value = P.show === 'old' ? POST.o.texture : P.rt.ao.texture; drawPass(P.grey, null); return; } /* the contact shadows alone */ drawPass(P.last, null);
}
{ const was = window.drawAll; window.drawAll = function () { if (lpicOn()) lpicDraw(); else was.apply(this, arguments); }; }
