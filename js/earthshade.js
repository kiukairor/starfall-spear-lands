// EARTH: whoever stands near a lamp has a shadow on the wet stone, and a dark place under the feet. The lamps themselves throw no shadows (ten of them would cost ten more pictures
// of the town), so each shadow is drawn as what it is: a long shape on the ground, away from the lamp, soft towards its head. One call for all; in the morning the sun does the same.
const ESH = { mesh: null, n: 0, max: 48, root: null };
function earthShadeBuild(root) {
  const n = ESH.max, V = 10, g = track(new THREE.BufferGeometry()), I = []; ESH.P = new Float32Array(n * V * 3); ESH.A = new Float32Array(n * V * 2); ESH.K = new Float32Array(n * V * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * V + k * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  for (const [name, arr, s] of [['position', ESH.P, 3], ['aA', ESH.A, 2], ['aS', ESH.K, 4]]) { const q = new THREE.BufferAttribute(arr, s); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, q); } g.setIndex(I); g.setDrawRange(0, 0);
  const m = new THREE.ShaderMaterial({ defines: { NO_HILL: '' }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniforms: { uShade: EL.u.uShade, uDawn: EL.u.uDawn },
    vertexShader: 'attribute vec2 aA; attribute vec4 aS; varying vec2 vA; varying vec4 vS; varying vec3 vW; void main() { vA = aA; vS = aS; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uShade; uniform float uDawn; varying vec2 vA; varying vec4 vS; varying vec3 vW;
      void main() { float k = abs(vS.w), v = vA.y / max(vS.x, 0.05), b = 0.05 + 0.20 * clamp(v, 0.0, 1.0) * min(vS.x * 0.4, 1.0), w = mix(0.17, 0.25, smoothstep(0.0, 0.5, v)) * mix(1.0, 0.55, smoothstep(0.80, 0.88, v)) * vS.y;
        float body = smoothstep(w + b, w - b * 0.6, abs(vA.x)) * smoothstep(-0.06, 0.06, vA.y) * smoothstep(1.0 + b * 0.4, 1.0 - b * 0.4, v);
        if (vS.z > 0.5) { vec2 u = vec2(vA.x, (vA.y - vS.x * 1.02) * 0.62) / (0.62 * vS.y); body = max(body, smoothstep(1.0 + b, 1.0 - b, length(u))); }
        if (vS.w < 0.0) { float su = smoothstep(-0.5, 0.7, vW.y + 0.15 - texture2D(uShade, (vW.xz + 0.5) / 961.0).r); k *= su; }
        float foot = 0.55 * smoothstep(0.52, 0.08, length(vA * vec2(1.0, 0.85))); gl_FragColor = vec4(vec3(0.0), 1.0 - (1.0 - body * k) * (1.0 - foot)); }` });
  ESH.mesh = new THREE.Mesh(g, m); ESH.mesh.frustumCulled = false; ESH.mesh.renderOrder = 1; root.add(ESH.mesh); ESH.root = root;
}
// One shadow: from the feet at x, z in the direction dx, dz, len metres long; wide: how much larger than the figure; k: how dark (below zero: thrown by the sun)
function earthShadeAdd(x, z, dx, dz, len, wide, um, k) {
  if (ESH.n >= ESH.max) return; const i = ESH.n++, W = Math.max(0.6, (um ? 0.85 : 0.5) * wide), end = len + (um ? 1.15 * wide : 0.25); for (let j = 0; j < 5; j++) { const v = mix(-0.6, end, j / 4); for (let s = 0; s < 2; s++) { const u = s ? W : -W, a = (i * 5 + j) * 2 + s, X = x + dx * v - dz * u, Z = z + dz * v + dx * u; ESH.P[a * 3] = X; ESH.P[a * 3 + 1] = earthHigh(X, Z) + 0.03; ESH.P[a * 3 + 2] = Z; ESH.A[a * 2] = u; ESH.A[a * 2 + 1] = v; ESH.K[a * 4] = len; ESH.K[a * 4 + 1] = wide; ESH.K[a * 4 + 2] = um ? 1 : 0; ESH.K[a * 4 + 3] = k; } }
}
function earthShadeOf(x, z, um, tall = 1, fat = 1) {
  const c = R.camera.position, d = Math.hypot(x - c.x, z - c.z), lite = earthLite(), far = lite ? 16 : 32; if (d > far) return; const y = earthHigh(x, z), fade = 1 - (d / far) ** 2, h = (um ? 2.0 : 1.75) * tall, U = EL.u;
  if (U.uDawn.value > 0.5) { const s = U.uSunD.value, q = Math.hypot(s.x, s.z) || 1, len = Math.min(8, h * q / Math.max(0.05, s.y)); return earthShadeAdd(x, z, -s.x / q, -s.z / q, len, 1, um, -0.62 * fade); }
  let sum = 0.05, b1 = null, b2 = null; const L = U.uLp.value, C = U.uLc.value; for (let i = 0; i < L.length; i++) { const l = L[i], ex = x - l.x, ez = z - l.z, H = l.y - y, l2 = ex * ex + ez * ez + H * H, lk = 1 - l2 / (l.w * l.w); if (lk <= 0 || H < 0.8) continue; const p = C[i].x * lk * lk / (1 + 0.09 * l2); sum += p; const q = [p, ex, ez, H]; if (!b1 || p > b1[0]) { b2 = b1; b1 = q; } else if (!b2 || p > b2[0]) b2 = q; }
  let any = false; for (const q of lite ? [b1] : [b1, b2]) { if (!q) continue; const share = q[0] / sum; if (share < 0.14) continue; const D = Math.hypot(q[1], q[2]) || 0.01, up = Math.max(0.35, q[3] - h), len = Math.min(4.8, D * h / up), wide = Math.min(2, (q[3] + 0.6) / (up + 0.6)) * fat; earthShadeAdd(x, z, q[1] / D, q[2] / D, len, wide, um, 0.74 * smoothK(share, 0.14, 0.6) * Math.min(1, q[0] * 3) * fade); any = true; }
  if (!any) earthShadeAdd(x, z, 1, 0, 0.1, 1, false, 0);
}
function earthShadeStep() {
  if (!ESH.mesh || ESH.root !== EC.root) { if (!EC.root || !EL.u) return; earthShadeBuild(EC.root); } ESH.n = 0; const c = R.camera.position, dawn = EL.u.uDawn.value > 0.5;
  if (!R.heroHide && !G.kart && R.hero && R.hero.visible) earthShadeOf(G.player.x / PX, G.player.y / PX, false);
  for (const s of EARTH_SOLIDS) if (s[0].startsWith('column')) earthShadeOf(s[1], s[2], false, 1.9, 3.4);
  for (const v of R.npcViews || []) if (v.model.visible) earthShadeOf(v.model.position.x, v.model.position.z, false, v.npc.sits ? 0.75 : 1); // the ones with a name
  if (typeof CROWD !== 'undefined' && !CROWD.off) { const N = []; for (const w of CROWD.list) { if (w.gone || w.off) continue; const d = Math.abs(w.x - c.x) + Math.abs(w.z - c.z); if (d < 44) N.push([d, w]); } N.sort((a, b) => a[0] - b[0]); for (const [, w] of N.slice(0, earthLite() ? 8 : 26)) earthShadeOf(w.x, w.z, w.um >= 0 && !dawn, w.tall || 1); }
  const g = ESH.mesh.geometry; g.setDrawRange(0, ESH.n * 24); for (const n of ['position', 'aA', 'aS']) g.attributes[n].needsUpdate = true; ESH.mesh.visible = ESH.n > 0;
}
