// EARTH, the mended cracks: gold runs from one end to the other, cools to a dull seam, and from then on it is ground like any other.
// earthMend('heart-avenue') lets it run (jobDone calls it with jobs[id].seam); a loaded save has it cold and finished.
const EG = { list: [], run: 26 }; // run: metres a second
// How far the gap reaches from its middle to one side, a little under the broken edge
function earthGapSide(x, z, nx, nz, w) { const P = earthPlan(); let r = w / 2; while (r < w * 1.6 + 2 && earthAt(P.hole, x + nx * r, z + nz * r) < 0.15) r += 0.4; return r + 0.9; }
function earthGoldGeo(parts) { // parts: [[crack, first point, last point], ...] of EARTH_SEAMS
  const p = [], n = [], u = [], ix = []; let v = 0, along = 0; for (const [k, a, b] of parts) { const s = EARTH_SEAMS[k], Q = []; for (let i = a; i <= b; i++) Q.push([s[1 + i * 2], s[2 + i * 2]]);
    const pts = []; for (let i = 0; i + 1 < Q.length; i++) { const l = Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]), m = Math.max(1, Math.ceil(l / 3)); for (let j = 0; j < m; j++) pts.push([mix(Q[i][0], Q[i + 1][0], j / m), mix(Q[i][1], Q[i + 1][1], j / m)]); } pts.push(Q[Q.length - 1]);
    const C = 6; pts.forEach((q, i) => { const r = pts[Math.max(0, i - 1)], t = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(t[0] - r[0], t[1] - r[1]) || 1, dx = (t[0] - r[0]) / l, dz = (t[1] - r[1]) / l; if (i) along += Math.hypot(q[0] - r[0], q[1] - r[1]); const wl = earthGapSide(q[0], q[1], -dz, dx, s[0]), wr = earthGapSide(q[0], q[1], dz, -dx, s[0]); for (let c = 0; c <= C; c++) { const o = mix(-wr, wl, c / C), x = q[0] - dz * o, z = q[1] + dx * o; p.push(x, earthY(x, z) - 0.05, z); n.push(0, 1, 0); u.push(c / C * 2 - 1, along); } if (i) for (let c = 0; c < C; c++) { const A = v + (i - 1) * (C + 1) + c, B = A + C + 1; ix.push(A, A + 1, B, A + 1, B + 1, B); } }); v += pts.length * (C + 1); along += 4; }
  const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere(); g.userData.len = along; return g;
}
function earthGoldMat(fill) {
  const m = earthMat('gold', new THREE.MeshStandardMaterial({ metalness: 0, side: THREE.DoubleSide }), ['varying vec3 vWp; varying vec2 vS;\n', ' vWp = position; vS = uv;'], 'uniform vec2 uFill; varying vec3 vWp; varying vec2 vS; vec3 gLight;\n', `
    float fr = uFill.x - vS.y + (en2(vWp.xz * 0.8) - 0.5) * 5.0; if (fr < 0.0) discard; float a = en2(vWp.xz * 0.7), b = en2(vWp.xz * 2.9 + a * 2.0), hot = max(exp(-fr * 0.05) * uFill.y, uFill.y * uFill.y * 0.35), cool = 1.0 - smoothstep(0.02, 0.30, hot);
    vec4 st = texture(uSt, vec3(vWp.xz / 7.5 + 0.31, 6.0)); vec2 sid = vec2(0.5); float joint, side = smoothstep(1.0, 0.90, abs(vS.x) + 0.10 * a);
    #ifdef LITE
      joint = smoothstep(0.42, 0.50, st.w);
    #else
      { vec2 q = vWp.xz * 0.62 + (vec2(a, b) - 0.5) * 0.35, g = floor(q), f = q - g; float d1 = 9.0, d2 = 9.0; for (int k = 0; k < 9; k++) { vec2 o = vec2(float(k % 3) - 1.0, float(k / 3) - 1.0), id = g + o, r = o + vec2(eh2(id), eh2(id + 57.0)) * 0.94 - f; float d = length(r); if (d < d1) { d2 = d1; d1 = d; sid = id; } else d2 = min(d2, d); } float e = d2 - d1, aa = fwidth(q.x) + fwidth(q.y) + 0.004, wd = 0.030 + 0.050 * a; joint = smoothstep(wd - aa, wd + aa, e); }
    #endif
    float s1 = eh2(sid + 3.0), s2 = eh2(sid + 11.0), shard = joint * cool * side * step(0.10, s1); vec2 pw = vWp.xz + (vec2(s1, s2) - 0.5) * 0.30, pi0 = floor(pw / 5.6), pc = fract(pw / 5.6) - 0.5; float pr = length(pc) * 5.6, own = step(0.45, eh2(pi0 + 5.0)), rim = (smoothstep(0.07, 0.03, abs(pr - 2.15)) + smoothstep(0.17, 0.13, abs(pr - 2.48))) * own + smoothstep(0.05, 0.02, abs(pr - 0.9)) * own;
    float petal = smoothstep(0.05, -0.05, pr - 0.62 - 0.30 * cos(atan(pc.y, pc.x) * 6.0)) * own; gN = normalize(vec3((st.x - 0.5) * mix(1.0, 0.16, shard) + (s1 - 0.5) * 0.05 * shard, 1.0, (0.5 - st.y) * mix(1.0, 0.16, shard) + (s2 - 0.5) * 0.05 * shard));
    diffuseColor.rgb = mix(mix(vec3(0.15, 0.074, 0.013), vec3(0.34, 0.190, 0.042), b), mix(vec3(0.155, 0.160, 0.158), vec3(0.010, 0.022, 0.085), clamp(rim + petal, 0.0, 1.0) * 0.9) * (0.55 + 0.35 * s2 + 0.45 * a + 0.25 * st.z), shard); gRough = mix(0.26, 0.12 + 0.10 * s1, shard); gFlood = 0.0;
    gLight = mix(vec3(0.85, 0.17, 0.015), vec3(1.7, 0.80, 0.20), b * b + 0.25 * a) * hot * 1.25 + vec3(1.0, 0.50, 0.13) * (0.05 + 0.08 * b) * (1.0 - shard) * smoothstep(1.0, 0.8, abs(vS.x));`, ' totalEmissiveRadiance += gLight;');
  const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.uniforms.uFill = fill; }; return m;
}
// The gap becomes land: nearer to the middle of the crack than its half width counts as open ground.
function earthGoldLand(parts) {
  const N = LAND.n, H = (N - 1) / EARTH.S, P = earthPlan(); for (const [k, a, b] of parts) { const s = EARTH_SEAMS[k]; for (let i = a; i < b; i++) { const x0 = s[1 + i * 2], z0 = s[2 + i * 2], x1 = s[3 + i * 2], z1 = s[4 + i * 2], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l, r = s[0] * 1.6 + 5;
    for (let z = Math.max(0, Math.floor((Math.min(z0, z1) - r) * H)); z <= Math.min(N - 1, (Math.max(z0, z1) + r) * H); z++) for (let x = Math.max(0, Math.floor((Math.min(x0, x1) - r) * H)); x <= Math.min(N - 1, (Math.max(x0, x1) + r) * H); x++) { const X = x / H, Z = z / H, t = clamp(((X - x0) * (x1 - x0) + (Z - z0) * (z1 - z0)) / (l * l), 0, 1), mx = mix(x0, x1, t), mz = mix(z0, z1, t), e = (X - mx) * nx + (Z - mz) * nz >= 0 ? 1 : -1, d = Math.hypot(X - mx, Z - mz); if (d > r) continue; const c = d - earthGapSide(mx, mz, nx * e, nz * e, s[0]) + 0.4; if (c < LAND.d[z * N + x] && earthAt(P.solid, X, Z) > 0.4) LAND.d[z * N + x] = c; } } }
}
function earthMend(name, cold = false) {
  const parts = EARTH_MENDS[name]; if (!parts || !parts.length || !EC.root || EG.list.some(q => q.name === name)) return false; const g = earthGoldGeo(parts), fill = { value: new THREE.Vector2(cold ? 1e5 : 0, cold ? 0 : 1) }, o = new THREE.Mesh(g, earthGoldMat(fill)); o.renderOrder = 2; EC.root.add(o); EG.list.push({ name, parts, fill, len: g.userData.len, t: 0, cold, open: cold, o }); if (cold) earthGoldLand(parts); else sfx('tick', 0.8); return true;
}
function earthGoldBuild() { EG.list = []; LAND.d.set(earthPlan().d); // the land is kept between visits: begin with every crack open
  const S = earthProg().seams; for (const k in S) if (S[k]) earthMend(k, true); }
function earthGoldStep(dt) {
  for (const q of EG.list) { if (q.cold) continue; q.t += dt; const f = q.fill.value, L = q.len + 30; f.x = Math.min(L, q.t * EG.run); const over = Math.max(0, q.t - L / EG.run); f.y = Math.exp(-over / 14); if (!q.open && f.x >= L) { q.open = true; earthGoldLand(q.parts); earthFences(EC.root); // nobody needs a fence there any more
      } if (over > 80) { q.cold = true; f.set(1e5, 0); earthLight('gold', null); continue; }
    let d = f.x - 6, at = null; for (const [k, a, b] of q.parts) { const s = EARTH_SEAMS[k]; for (let i = a; i < b && !at; i++) { const x0 = s[1 + i * 2], z0 = s[2 + i * 2], x1 = s[3 + i * 2], z1 = s[4 + i * 2], l = Math.hypot(x1 - x0, z1 - z0); if (d < l) at = [mix(x0, x1, Math.max(0, d) / l), mix(z0, z1, Math.max(0, d) / l)]; d -= l; } d -= 4; } if (at) earthLight('gold', at[0], earthY(at[0], at[1]) + 2.5, at[1], 34, [16, 8, 2.4]); else earthLight('gold', null); }
}
