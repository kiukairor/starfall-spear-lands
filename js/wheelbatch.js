// EARTH on wheels, one call for all of it: every car that stands or drives, near or far, its wheels, wipers, doors, the bar in your hands, whatever its form.
// A call can draw many copies of ONE form only. So the forms lie in a picture (four numbers a point: place and slope; colour and stuff), cut into pieces of 44 triangles, and what is copied is an
// empty piece: each copy knows which piece of which form it is and to which thing it belongs; where the things stand is a second, small picture, written anew for every picture you see.
//   wheelRow(form, most, rank, lit, who) = a list of things of one form: count, setMatrixAt, setColorAt. rank: what is drawn first (you, then what drives, then what stands). who: 0 nobody, 1 somebody in a coat, 2 you
//   packForms(list)   puts forms into the picture before they are needed (js/carbodies.js), so nothing stops when the first of a kind comes round the corner
const WB = { forms: new Map(), used: 0, rows: 0, a: null, b: null, things: null, mesh: null, seen: 0, pieces: 0 };
const WB_TRI = 44, WB_V = WB_TRI * 3, WB_W = 1024, WB_THINGS = 512, WB_MOST = 5000;

const wbPicture = (d, w, h) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
function wbGrow(points) { // more room: the old numbers come along
  const rows = Math.ceil(points / WB_W); if (rows <= WB.rows) return; WB.rows = Math.max(rows + 8, 416);
  for (const n of ['a', 'b']) { const old = WB[n], d = new Float32Array(WB_W * WB.rows * 4); if (old) { d.set(old.image.data); old.dispose(); } WB[n] = wbPicture(d, WB_W, WB.rows); if (WS.u['uForm' + n]) WS.u['uForm' + n].value = WB[n]; else WS.u['uForm' + n] = { value: WB[n] }; track(WB[n]); }
}
// slope of the skin in one number: the ball folded onto a square, twelve bits each way; stuff in one number: painted, lamp kind, roughness, metal
const wbSlope = (x, y, z) => { const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let u = x / l, w = z / l; if (y < 0) { const a = u; u = (1 - Math.abs(w)) * (a < 0 ? -1 : 1); w = (1 - Math.abs(a)) * (w < 0 ? -1 : 1); } return Math.round((u * 0.5 + 0.5) * 4095) * 4096 + Math.round((w * 0.5 + 0.5) * 4095); };
const wbStuff = (p, lamp, rough, metal) => Math.round(clamp(p, 0, 1)) * 524288 + Math.round(clamp(lamp, 0, 3.1) * 10) * 16384 + Math.round(clamp(rough, 0, 1.27) * 100) * 128 + Math.round(clamp(metal, 0, 1.27) * 100);
function packForm(g) {
  const F = WB.forms.get(g); if (F) return F; const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, K = g.attributes.aK, I = g.index, v = I ? I.count : P.count, n = Math.ceil(v / WB_V), from = WB.used; WB.used += n; wbGrow(WB.used * WB_V); if (!g.boundingSphere) g.computeBoundingSphere();
  const A = WB.a.image.data, B = WB.b.image.data; for (let i = 0, o = from * WB_V * 4; i < n * WB_V; i++, o += 4) { const q = Math.min(i, v - 1), j = I ? I.getX(q) : q; A[o] = P.getX(j); A[o + 1] = P.getY(j); A[o + 2] = P.getZ(j); A[o + 3] = wbSlope(N.getX(j), N.getY(j), N.getZ(j)); B[o] = C.getX(j); B[o + 1] = C.getY(j); B[o + 2] = C.getZ(j); B[o + 3] = wbStuff(K.getX(j), K.getY(j), K.getZ(j), K.getW(j)); } // what is over at the end of the last piece falls onto its last point
  WB.a.needsUpdate = WB.b.needsUpdate = true; const f = { from, n, s: g.boundingSphere }; WB.forms.set(g, f); return f;
}
function packForms(list) { for (const g of list) if (g && g.attributes && g.attributes.aK) packForm(g); }

function wheelRow(g, most, rank, lit = true, who = 1) {
  const M = new Float32Array(most * 16), C = new Float32Array(most * 3).fill(1), N = new Uint16Array(most), r = { g, most, rank, lit, who, M, C, N, count: 0, setNumber(i, n, d, w) { N[i] = 1 + Math.abs(n | 0) % 4095 + 4096 * (d ? Math.min(3, Math.ceil(d)) : 0) + 16384 * (w ? Math.min(3, w | 0) : 0); /* the number on its plate, how badly its nose is dented (0 to 3), and how far whoever waits there has turned to something else (0 to 3) */ }, setMatrixAt(i, m) { m.toArray(M, i * 16); }, setColorAt(i, c) { c.toArray(C, i * 3); } }; WV.rows.push(r); WV.rows.sort((a, b) => a.rank - b.rank); return r;
}

function wheelBatch(parent) {
  if (!WB.geo) { const g = WB.geo = new THREE.InstancedBufferGeometry(), p = new Float32Array(WB_V * 3); for (let i = 0; i < WB_V; i++) p[i * 3] = i; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const a = new THREE.InstancedBufferAttribute(new Uint16Array(WB_MOST * 2), 2); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', a); g.instanceCount = 0; g.userData.shared = true; WB.things = wbPicture(new Float32Array(WB_THINGS * 16), 256, WB_THINGS / 64); WS.u.uThings = { value: WB.things }; }
  wbGrow(1); for (const t of [WB.geo, WB.things, WB.a, WB.b]) track(t); // the card gets its memory back when you leave the town; the numbers stay
  const m = WB.mesh = new THREE.Mesh(WB.geo, wheelOne()); m.frustumCulled = false; m.visible = false; parent.add(m); return m;
}

// Asked by the scene just before it is drawn, when the camera is where it will be: only what is in the picture gets its pieces.
const wbF = new THREE.Frustum(), wbM = new THREE.Matrix4(), wbS = new THREE.Sphere();
function wheelsInPicture(cam) {
  if (!WB.mesh) return; wbF.setFromProjectionMatrix(wbM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const T = WB.things.image.data, at = WB.geo.attributes.aI, A = at.array; let t = 0, n = 0;
  for (const r of WV.rows) { if (!r.count) continue; const F = packForm(r.g), s = F.s.center, M = r.M;
    for (let i = 0, o = 0; i < r.count; i++, o += 16) { const x = M[o] * s.x + M[o + 4] * s.y + M[o + 8] * s.z + M[o + 12], y = M[o + 1] * s.x + M[o + 5] * s.y + M[o + 9] * s.z + M[o + 13], z = M[o + 2] * s.x + M[o + 6] * s.y + M[o + 10] * s.z + M[o + 14]; wbS.center.set(x, y + hillAt(M[o + 12], M[o + 14]), z); wbS.radius = F.s.radius * Math.max(Math.hypot(M[o], M[o + 1], M[o + 2]), Math.hypot(M[o + 8], M[o + 9], M[o + 10])) + 2; /* a bridge or a kerb lifts it a little more */ if (!wbF.intersectsSphere(wbS)) continue;
      if (t >= WB_THINGS || n + F.n > WB_MOST) { WB.full = (WB.full || 0) + 1; break; } const q = t * 16; for (let k = 0; k < 3; k++) { T[q + k * 4] = M[o + k]; T[q + k * 4 + 1] = M[o + 4 + k]; T[q + k * 4 + 2] = M[o + 8 + k]; T[q + k * 4 + 3] = M[o + 12 + k]; } T[q + 12] = r.C[i * 3]; T[q + 13] = r.C[i * 3 + 1]; T[q + 14] = r.C[i * 3 + 2]; T[q + 15] = (r.lit ? 1 : 0) + 2 * r.who + 8 * r.N[i];
      for (let k = 0; k < F.n; k++, n++) { A[n * 2] = F.from + k; A[n * 2 + 1] = t; } t++; } }
  WB.seen = t; WB.pieces = n; WB.geo.instanceCount = n; WB.mesh.visible = n > 0; if (n) { at.updateRange.count = n * 2; at.needsUpdate = true; WB.things.needsUpdate = true; }
}

// ---------- The one paint ----------

const WB_VERT = `#define USE_INSTANCING
#define USE_INSTANCING_COLOR
uniform highp sampler2D uForma, uFormb, uThings; attribute vec2 aI; varying vec4 vKn; varying vec3 vWho; mat4 instanceMatrix; vec3 instanceColor, wbP, wbN, wbC;
void wbPull() {
  int t = int(aI.y + 0.5) * 4, v = int(aI.x + 0.5) * ${WB_V} + int(position.x + 0.5); ivec2 a = ivec2(t & 255, t >> 8), p = ivec2(v & ${WB_W - 1}, v / ${WB_W});
  vec4 r0 = texelFetch(uThings, a, 0), r1 = texelFetch(uThings, a + ivec2(1, 0), 0), r2 = texelFetch(uThings, a + ivec2(2, 0), 0), r3 = texelFetch(uThings, a + ivec2(3, 0), 0), A = texelFetch(uForma, p, 0), B = texelFetch(uFormb, p, 0);
  instanceMatrix = mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0); instanceColor = r3.rgb; vWho = vec3(mod(r3.w, 2.0), floor(mod(r3.w, 8.0) * 0.5), floor(r3.w / 8.0));
  wbP = A.xyz; float u = floor(A.w / 4096.0); vec2 e = vec2(u, A.w - u * 4096.0) / 4095.0 * 2.0 - 1.0; wbN = vec3(e.x, 1.0 - abs(e.x) - abs(e.y), e.y); if (wbN.y < 0.0) wbN.xz = (1.0 - abs(wbN.zx)) * vec2(wbN.x < 0.0 ? -1.0 : 1.0, wbN.z < 0.0 ? -1.0 : 1.0); wbN = normalize(wbN);
  float k = B.w; vKn.x = floor(k / 524288.0); k -= vKn.x * 524288.0; vKn.y = floor(k / 16384.0); k -= vKn.y * 16384.0; vKn.y *= 0.1; vKn.z = floor(k / 128.0); vKn.w = (k - vKn.z * 128.0) * 0.01; vKn.z *= 0.01; wbC = B.rgb * mix(vec3(1.0), instanceColor, vKn.x);
}
`;
function wheelOne() {
  if (WS.one) return WS.one; const m = WS.one = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), Y = (WS.you = WS.you || carDriver(2, '#2b4a78', '#c58c6c', '#2a1c14')), O = carDriver(1, '#23262b', '#a87a5e', '#17130f'), three = D => ({ value: [D.uCoat.value, D.uSkin.value, D.uHair.value] });
  m.onBeforeCompile = s => {
    wheelCoat(s, 'uLampOn * vWho.x'); s.uniforms.uYou = three(Y); s.uniforms.uThey = three(O); for (const n of ['uForma', 'uFormb', 'uThings']) s.uniforms[n] = WS.u[n];
    const put = (t, a, b) => { if (!t.includes(a)) console.warn('Wheels: this piece of the shader has changed:', a); return t.replace(a, b); };
    let v = s.vertexShader; v = put(v, WHEEL_VARY, ''); v = put(v, WHEEL_CORNER, 'wbPull(); vColor = wbC;'); v = put(v, '#include <beginnormal_vertex>', 'vec3 objectNormal = wbN;'); v = put(v, '#include <begin_vertex>', 'vec3 transformed = wbP;'); v = put(v, 'vCo = position; vCn = normal;', 'vCo = wbP; vCn = wbN;'); s.vertexShader = WB_VERT + v;
    let f = s.fragmentShader; f = put(f, 'uniform float uDrv; uniform vec3 uCoat, uSkin, uHair;', 'varying vec3 vWho; uniform vec3 uYou[3], uThey[3]; float uDrv; vec3 uCoat, uSkin, uHair;'); f = put(f, 'float roughnessFactor =', 'uCarNo = floor(vWho.z + 0.5); uDent = floor(uCarNo / 4096.0); uCarNo -= 4096.0 * uDent; float waits = floor(uDent / 4.0); uDent -= 4.0 * waits; uDrv = floor(vWho.y + 0.5); if (uDrv > 1.5) { uCoat = uYou[0]; uSkin = uYou[1]; uHair = uYou[2]; } else { lkWho = fract(uCarNo * 0.6180340); lkMan = floor(fract(lkWho * 7.31 + 0.11) * 6.0); { float w = fract(lkWho * 13.7); lkTurn = w < 0.30 ? vec2(0.04, 0.03) : w < 0.55 ? vec2(0.40, 0.05) : w < 0.80 ? vec2(-0.34, 0.06) : vec2(-0.12, 0.16); lkTurn = mix(lkTurn, w < 0.5 ? vec2(0.10, 0.50) : vec2(1.05, 0.02), waits / 3.0); } float a = fract(lkWho * 5.7), b = fract(lkWho * 11.3), e = fract(lkWho * 23.9); uCoat = a < 0.3 ? uThey[0] : a < 0.5 ? vec3(0.055, 0.075, 0.13) : a < 0.7 ? vec3(0.16, 0.055, 0.045) : a < 0.85 ? vec3(0.17, 0.15, 0.115) : vec3(0.05, 0.10, 0.075); uSkin = b < 0.3 ? uThey[1] : b < 0.55 ? vec3(0.56, 0.36, 0.26) : b < 0.78 ? vec3(0.27, 0.150, 0.092) : vec3(0.175, 0.098, 0.064); uHair = b > 0.55 || e < 0.45 ? uThey[2] : e < 0.7 ? vec3(0.10, 0.052, 0.024) : e < 0.85 ? vec3(0.26, 0.17, 0.085) : vec3(0.30, 0.30, 0.29); }\n float roughnessFactor ='); s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'wheels-all'; return m;
}
