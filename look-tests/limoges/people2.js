// People of the new look (pilot): they must read well from three metres.
//   skin: the light wraps a little around a face, and is warm red where light turns to shade; a little shine on nose and forehead
//   eyes: a tiny clear shell over each eye, which catches one point of light (a film always has a small "eye light" next to the camera)
//   hair: a band of light that runs across the hair
//   everybody: a thin bright edge against the sun, or against a lamp
// Only with LOOK2, and only in a place that says so: clutter.js sets scene.userData.look2 in the pilot places. Everywhere else the number `on` is 0 and every picture is the old one.
// folk.js calls people2(body) once for each body. Clothes that a chapter puts on later (dress.js) are found by themselves, at the next picture.
import * as T from './lib/three.module.min.js';
import { LOOK2 } from './look2.js';
export const P2 = { on: { value: 0 } };
// strengths, in one place: tune here
const K = { wrap: .50, red: .10, sheen: .05, shine: .14, hair: .30, hair2: .12, rim: 2.6, eye: 2.3, thru: .26, sky: .75 };
const PARS = `
uniform float uL2; varying vec3 vL2; float l2skin=0., l2hair=0.;
void RE_Direct_L2( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  if(uL2<.5) return;
  vec3 lc=directLight.color; float nl=dot(geometryNormal,directLight.direction), nv=clamp(dot(geometryNormal,geometryViewDir),0.,1.);
  if(l2skin>.01){ float w=clamp((nl+.40)/1.40,0.,1.), lam=clamp(nl,0.,1.), band=smoothstep(-.32,.10,nl)*smoothstep(.58,.10,nl), pale=mix(1.5,.55,smoothstep(.04,.40,dot(material.diffuseColor,vec3(.33))));
    reflectedLight.directDiffuse+=lc*material.diffuseColor*RECIPROCAL_PI*l2skin*pale*((w-lam)*smoothstep(.70,.10,nl)*vec3(1.,.54,.40)*${K.wrap.toFixed(2)}+band*vec3(.62,.10,.04)*${K.red.toFixed(2)});
    reflectedLight.directSpecular+=lc*l2skin*lam*pow(clamp(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)),0.,1.),10.)*${K.sheen.toFixed(3)}; }
  if(l2hair>.01){ vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t=up-geometryNormal*dot(up,geometryNormal); float tl=dot(t,t); if(tl>1e-5){ t*=inversesqrt(tl); vec3 h=normalize(directLight.direction+geometryViewDir); float th=dot(t,h), s=sqrt(max(0.,1.-th*th)), lit=smoothstep(-.15,.35,nl);
    reflectedLight.directSpecular+=lc*l2hair*lit*(pow(s,140.)*${K.hair.toFixed(2)}*(material.diffuseColor*5.+.04)+pow(s,14.)*${K.hair2.toFixed(2)}*(material.diffuseColor*5.+.015)); } }
  { float back=smoothstep(.25,-.60,dot(geometryViewDir,directLight.direction)), rim=pow(1.-nv,2.4)*back*smoothstep(-.45,.25,nl);
    reflectedLight.directSpecular+=lc*rim*${K.rim.toFixed(2)}*(vec3(.07)+material.diffuseColor*.60);
    if(l2skin>.01) reflectedLight.directDiffuse+=lc*material.diffuseColor*l2skin*pow(1.-nv,1.6)*back*smoothstep(.35,-.35,nl)*vec3(1.,.46,.30)*${K.thru.toFixed(2)}; }
}
#undef RE_Direct
#define RE_Direct RE_Direct_L2
`;
// the sky lights the upper edges of everybody, also in the shade (the sun does not reach there)
const SKY = `
#if defined( RE_IndirectDiffuse )
if(uL2>.5){ float l2f=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),2.6); vec3 l2u=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float l2s=clamp(dot(geometryNormal,l2u)*.55+.60,0.,1.);
  reflectedLight.indirectSpecular+=irradiance*l2f*l2s*${K.sky.toFixed(2)}*(vec3(.05)+material.diffuseColor*.55);
  reflectedLight.indirectDiffuse+=irradiance*material.diffuseColor*RECIPROCAL_PI*l2skin*vec3(.10,.02,.0); }
#endif
`;
// how[mode]: what is skin, what is hair. Read from the colour after the picture (and after the painting of a chapter): skin is warmer than it is blue; eyes, teeth, brows and cloth are not
const MASK = {
  head: f => `if(uL2>.5){ l2skin=smoothstep(.015,.065,diffuseColor.r-diffuseColor.b)*smoothstep(.02,.06,diffuseColor.r); vec3 q=vL2-vec3(0.,${f.ny},${f.nz}); float tz=smoothstep(.034,.006,abs(q.x))*smoothstep(-.050,-.012,q.y)*smoothstep(-.070,-.030,q.z)+smoothstep(.060,.020,abs(q.x))*smoothstep(${f.brow}-.004,${f.brow}+.022,vL2.y)*smoothstep(-.085,-.045,q.z)+smoothstep(.022,.0,length(vec2(abs(q.x)-.044,q.y-.004)))*.6; roughnessFactor*=1.-${K.shine.toFixed(2)}*l2skin*clamp(tz,0.,1.); }`,
  body: () => `if(uL2>.5){ l2skin=smoothstep(.09,.19,diffuseColor.r-diffuseColor.b)*step(.10,diffuseColor.r)*.7; }`,
  hair: () => `if(uL2>.5){ l2hair=1.; }`, rim: () => '' };
function patch(m, mode, f) {
  if (!m || m.userData.l2 || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return; m.userData.l2 = mode;
  const old = m.onBeforeCompile, k0 = m.customProgramCacheKey.call(m), or = m.onBeforeRender;
  m.onBeforeCompile = (s, r) => { old.call(m, s, r); if (!s.fragmentShader.includes('#include <lights_physical_pars_fragment>') || !s.fragmentShader.includes('#include <roughnessmap_fragment>') || !s.vertexShader.includes('#include <begin_vertex>')) return; s.uniforms.uL2 = P2.on;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL2=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PARS).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + MASK[mode](f)).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SKY); };
  m.customProgramCacheKey = () => k0 + '|l2c' + mode + (f ? f.ny + f.nz + f.brow : '');
  m.onBeforeRender = function (r, scene, ...a) { P2.on.value = scene?.userData?.look2 ? 1 : 0; return or?.call(this, r, scene, ...a); };
  m.needsUpdate = true;
}
// the clear shell of an eye: only its point of light is drawn, added to the picture
const shellM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { on: P2.on, lid: { value: 0 } },
  vertexShader: `varying vec3 vN,vV; varying vec2 vU; void main(){ vU=uv*2.-1.; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec3 vN,vV; varying vec2 vU; uniform float on,lid; void main(){ vec3 n=normalize(vN), v=normalize(vV); float s=pow(max(dot(n,normalize(normalize(vec3(-.34,.50,.80))+v)),0.),150.), wet=pow(max(dot(n,normalize(vec3(.1,.7,.7)+v)),0.),14.)*.010+smoothstep(.16,.0,abs(vU.y+.66))*smoothstep(1.,.5,abs(vU.x))*.05, e=smoothstep(1.,.70,length(vU)), open=1.-smoothstep(.22,.65,lid), far=smoothstep(.0,.25,dot(n,v)); gl_FragColor=vec4(vec3(1.,.97,.93)*(s*${K.eye.toFixed(2)}+wet)*e*open*far*on,1.); }` });
function shells(out) {
  const { pos, mat, n } = out.raw, L = out.B[out.ix.LEye], R = out.B[out.ix.REye]; if (!L || !R || !out.parts?.[1]) return null; const g = new T.Group(), F = out.face, m = shellM(), Rs = .0125, P = [], N = [], U = [], I = [];
  for (const E of [L, R]) { const e = E.pos; let z = -9; for (let i = 0; i < n; i++) { if (mat[i] !== 1) continue; const x = pos[i * 3] - e.x, y = pos[i * 3 + 1] - e.y; if (x * x / 49e-6 + y * y / 16e-6 < 1 && pos[i * 3 + 2] > z) z = pos[i * 3 + 2]; } if (z < e.z - .004 || z > e.z + .03) z = e.z + .012;
    const nu = 8, nv = 5, cz = z - Rs, r = Rs + .0009, k0 = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu - .5) * 1.36, b = (j / nv - .5) * .74, nx = Math.sin(a) * Math.cos(b), ny = Math.sin(b), nz = Math.cos(a) * Math.cos(b); P.push(e.x + nx * r, e.y + ny * r, cz + nz * r); N.push(nx, ny, nz); U.push(i / nu, j / nv); if (i && j) { const q = k0 + j * (nu + 1) + i, p = q - 1, c = q - nu - 1, d = c - 1; I.push(d, c, q, d, q, p); } } }
  { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); const s = new T.Mesh(G, m); s.frustumCulled = false; s.castShadow = s.receiveShadow = false; s.renderOrder = 3; s.onBeforeRender = () => { m.uniforms.lid.value = Math.max(F?.lid || 0, F?.asleep || 0); }; g.add(s); }
  g.visible = false; out.stick(g, 'Head'); return g;
}
export function people2(out, o = {}) {
  if (!LOOK2 || !out?.parts) return; const B = out.B, ix = out.ix, nose = B[ix.MNose]?.pos, eye = B[ix.LEye]?.pos, f = nose && eye ? { ny: nose.y.toFixed(4), nz: nose.z.toFixed(4), brow: (eye.y + .018).toFixed(4) } : null;
  const own = new Set(out.parts.filter(Boolean)); if (f) patch(out.parts[1]?.material, 'head', f); patch(out.parts[0]?.material, 'body'); if (out.parts[2]) patch(out.parts[2].material, 'hair');
  let seen = -1; const eyes = f ? shells(out) : null, sweep = () => { let c = 0; out.root.traverse(q => { c++; }); if (c === seen) return; seen = c; out.root.traverse(q => { if (!q.isMesh || own.has(q) || q.material?.isShaderMaterial) return; for (const m of [].concat(q.material || [])) if (!m.transparent && !m.userData.l2) patch(m, /hair/i.test(m.name || '') ? 'hair' : 'rim'); }); };
  sweep(); const hm = out.parts[1]?.material || out.parts[0]?.material; if (hm) { const or = hm.onBeforeRender; let t = 0; hm.onBeforeRender = function (r, scene, cam, ...a) { const on = !!scene?.userData?.look2; if (eyes) { const e = out.root.matrixWorld.elements, c = cam?.position; eyes.visible = on && (!c || (c.x - e[12]) ** 2 + (c.z - e[14]) ** 2 < 100); } if (on && (t++ & 31) === 0) sweep(); return or?.call(this, r, scene, cam, ...a); }; }
  out.look2 = { eyes };
}
