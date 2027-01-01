// The take-off, built again (only with the new look, see look2.js): a mountain field in Kabylia in winter, with the ship on it, and the whole land under it on the way up.
// liftoff.js builds its place as always. With the switch on it calls set2() before the place is closed and W.set2.begin() when the story starts. With the switch off this file is never loaded.
//   the field: short grass that bends in the blast, a track with two ruts, walls without mortar, olive terraces, a stone shed, a fence, telephone poles
//   the land: 14 km of ridges drawn by numbers, a village on the next shoulder, the snow of the Djurdjura in the haze, the sea far in the north
//   the sky: a photograph with clouds, which thins out into the old sky of the Earth as the ship climbs; clouds to fly through
//   the take-off: the ship stands level and lifts its nose, a ring of dust, the light of the engine on the ground
// Everything hangs in ONE group that turns and sinks under the ship (the ship itself stays at the middle, as before). So every pattern here is drawn in the land's own space, never in the space of the world.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, noise, fbm, Build, rng } from './kit.js';
import { NOISE } from './skins.js'; import { ground } from './wear.js';
import { olives, drywall, axxam, tilesDone, std } from './kabyle-kit.js';
import { stones } from './nature.js';
import { SKIES } from './look2-world.js';
import { clutter2 } from './clutter.js';
// GY: how far the ground lies under the middle of the ship. SEA: the sea, seen from the field
export const GY = 1.62, SEA = -410;
const ridge = (x, z, o = 4) => 1 - Math.abs(fbm(x, z, o) * 2 - 1), VIL = [26, -196];
// the track: its middle line z(x), from the shed in the west to the edge of the field in the east
// how far north of the field's edge a point lies, counted along the terraces (13 m each)
export const terr = (x, z) => -z - 16 + 4 * (fbm(x * .02 + 5, z * .02 + 9, 3) - .5);
export const trackZ = x => 7 + 1.2 * Math.sin(x * .12) - 9.5 * smooth(-5, -17, x);
// the height of the land, in metres above the field. The field is flat; north of it (-z) terraces go down, south of it the slope goes up
export function land(x, z) {
  const d = Math.hypot(x, z), n1 = fbm(x * .02 + 5, z * .02 + 9, 3) - .5, tz = terr(x, z);
  let h = 0;
  if (tz > 0) { const q = tz / 13, S = 1.7 * (Math.floor(q) + smooth(.93, 1, q % 1)), N = tz * .131, k = smooth(96, 74, tz) * smooth(100, 62, Math.abs(x)); h -= mix(N, S, k); }
  if (z > 13) h += 46 * smooth(13, 190, z) + 5 * smooth(13, 40, z) * (noise(x * .08, z * .08) - .3);
  h += (fbm(x * .05, z * .05, 3) - .5) * 5 * smooth(26, 70, Math.max(Math.abs(x), Math.abs(z + 2)));
  // the spur falls into valleys on all sides, then the ridges begin
  h -= 170 * smooth(80, 950, d) * (.45 + .55 * smooth(-200, 300, -z));
  h += 330 * (ridge(x * .00052 + 3.1, z * .00058 + 7.3) - .42) * smooth(260, 2400, d);
  h += 60 * (ridge(x * .0031 + 1, z * .0034 + 2, 3) - .5) * smooth(120, 700, d);
  // the shoulder with the village
  { const k = smooth(120, 46, Math.hypot(x - VIL[0], (z - VIL[1]) * 1.25)); h = mix(h, -27 + 3 * n1, k); }
  // the Djurdjura in the west and north-west
  { const w = -(x * .80 + z * .42), k = smooth(2100, 5200, w); h += k * (430 + 900 * ridge(x * .00075 + 11, z * .0008 + 4, 5) * (.55 + .45 * ridge(x * .0023, z * .0021 + 9, 3))); }
  // down to the sea in the north
  h -= 520 * smooth(2600, 6400, -z + .35 * x);
  return Math.max(h, SEA);
}
// ---- haze for everything that stands far away: laid over the finished colour
const HZ = { c: { value: new T.Vector3(.62, .73, .90) }, d: { value: .00021 } };
function hazed(m, key) { const old = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.uHzC = HZ.c; s.uniforms.uHzD = HZ.d; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHzC; uniform float uHzD;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float hz=1.-exp(-length(vViewPosition)*uHzD); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHzC,hz); }'); }; m.customProgramCacheKey = () => k0 + '|hz' + key; return m; }
// ---- the wide land, drawn by numbers in its own space
function wide(Lg) {
  const N = 236, RAD = 7200, p = [], ix = [], av = [], R = rng(611), vil = [[VIL[0], VIL[1], 120]];
  // villages sit on crests: throw points, let each climb a little, keep the ones that stand high over their surroundings
  for (let i = 0; i < 900 && vil.length < 26; i++) { let x = (R() - .5) * 9000, z = (R() - .5) * 9000 - 800; if (Math.hypot(x, z) < 500) continue; for (let k = 0; k < 14; k++) { const e = 40, gx = land(x + e, z) - land(x - e, z), gz = land(x, z + e) - land(x, z - e), l = Math.hypot(gx, gz) || 1; x += gx / l * 30; z += gz / l * 30; } const h = land(x, z); if (h > 330 || h < SEA + 60) continue; const around = (land(x + 260, z) + land(x - 260, z) + land(x, z + 260) + land(x, z - 260)) / 4; if (h - around < 22 || vil.some(v => Math.hypot(v[0] - x, v[1] - z) < 520)) continue; vil.push([x, z, 90 + R() * 130]); }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N * 2 - 1, b = j / N * 2 - 1, x = Math.sign(a) * a * a * RAD, z = Math.sign(b) * b * b * RAD; let y = land(x, z); const ins = smooth(50, 44, Math.abs(x)) * smooth(50, 44, Math.abs(z + 10)); y -= 2.2 * ins; p.push(x, y - GY, z); let v = 0; for (const q of vil) v = Math.max(v, smooth(q[2], q[2] * .35, Math.hypot(q[0] - x, q[1] - z))); av.push(v); if (i && j) { const q = (j - 1) * (N + 1) + i - 1, d = q + N + 1; ix.push(q, d, d + 1, q, d + 1, q + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aV', new T.Float32BufferAttribute(av, 1)); g.setIndex(ix); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ roughness: 1, transparent: true });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aV; varying vec3 vL,vG; varying float vV;').replace('#include <project_vertex>', '#include <project_vertex>\nvL=transformed; vG=normal; vV=aV;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL,vG; varying float vV; float l2sea=0.; ${NOISE}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.28,l2sea);').replace('#include <map_fragment>', `{ vec2 w=vL.xz; float hg=vL.y+${GY.toFixed(2)}, up=normalize(vG).y, a=fb(w*.0040), b=fb(w*.021+3.), c=fb(w*.11+9.), e=vn(w*.9), dd=length(w);
      vec3 maq=mix(vec3(.028,.052,.020),vec3(.070,.098,.034),b), gr=mix(vec3(.085,.125,.034),vec3(.165,.180,.062),c)*(.8+.4*e), soil=vec3(.21,.155,.095)*(.7+.5*e);
      vec3 al=mix(maq,gr,smoothstep(.36,.62,c*.6+a*.7-smoothstep(120.,900.,dd)*.12));
      vec2 cl=floor(w*.016+vec2(a*2.5,b*1.5)); float fl=smoothstep(.80,.93,up)*step(.52,h21(cl)); al=mix(al,mix(gr*1.15,soil,step(.62,h21(cl+7.))),fl*.55);
      float ol=smoothstep(.50,.72,vn(w*.23))*smoothstep(.40,.58,b)*smoothstep(.70,.88,up); al=mix(al,vec3(.040,.062,.034),ol*.7);
      vec3 rock=mix(vec3(.13,.12,.115),vec3(.33,.315,.29),fb(vec2(w.x*.045+hg*.02,hg*.07+w.y*.03))); float cr=abs(fb(vec2(w.x*.012+hg*.01,w.y*.012))*2.-1.); rock*=.6+.7*smoothstep(0.,.25,cr);
      al=mix(al,rock,clamp(smoothstep(.86,.62,up+(c-.5)*.25)+smoothstep(330.,700.,hg+(a-.5)*320.),0.,1.));
      float sn=smoothstep(520.,760.,hg+(b-.5)*260.)*smoothstep(.40,.66,up+(c-.5)*.45-(1.-smoothstep(0.,.18,cr))*.25); al=mix(al,vec3(.60,.63,.70)*(.85+.25*b),sn);
      // houses of far villages: pale and red specks
      { vec2 hc=floor(w*.085); float hh=h21(hc), on=step(1.-.42*vV,hh)*step(.02,vV)*smoothstep(.65,.85,up); vec2 f=fract(w*.085)-.5; on*=step(max(abs(f.x),abs(f.y)),.30); al=mix(al,mix(vec3(.50,.46,.40),vec3(.42,.17,.09),step(.5,h21(hc+3.))*step(f.y,0.)),on); }
      float sea=step(hg,${(SEA + .6).toFixed(1)}); al=mix(al,vec3(.012,.045,.10),sea); l2sea=sea;
      diffuseColor.rgb=al; diffuseColor.a=1.-smoothstep(${(RAD * .80).toFixed(0)}.,${(RAD * .99).toFixed(0)}.,max(abs(w.x),abs(w.y))); }`); };
  { const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.uniforms.uHzC = HZ.c; s.uniforms.uHzD = HZ.d; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHzC; uniform float uHzD;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float hz=(1.-exp(-length(vViewPosition)*uHzD))*(1.-.55*l2sea); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHzC,hz); }'); }; } m.customProgramCacheKey = () => 'liftoff2-wide';
  const e = new T.Mesh(g, m); e.receiveShadow = false; e.castShadow = false; e.frustumCulled = false; e.renderOrder = -1; Lg.add(e); return { mesh: e, vil };
}
// ---- the field itself: fine ground with relief, the track, the worn place under the ship
function field(Lg) {
  const X = 52, Z0 = -62, Z1 = 42, ST = .5, NX = Math.round(2 * X / ST), NZ = Math.round((Z1 - Z0) / ST), p = [], ix = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = -X + i * ST, z = Z0 + j * ST, edge = i === 0 || j === 0 || i === NX || j === NZ; p.push(x, land(x, z) - GY - (edge ? 2.6 : 0), z); if (i && j) { const q = (j - 1) * (NX + 1) + i - 1, d = q + NX + 1; ix.push(q, d, d + 1, q, d + 1, q + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const look = `float a=fb(w*.32), b=fb(w*2.3), g=vn(w*vec2(150.,120.)), g2=vn(w*46.); al=mix(vec3(.070,.105,.026),vec3(.155,.175,.055),a)*(.55+.75*g)*(.75+.5*b); al=mix(al,vec3(.20,.16,.085)*(.7+.5*g),smoothstep(.52,.70,fb(w*.8+30.))*.75); float st=smoothstep(.80,.84,vn(w*7.3+4.)); al=mix(al,vec3(.23,.21,.175)*(.5+.7*g2),st*.8); H=g*.010*(1.-st)+b*.03+st*.03; vec3 soil=mix(vec3(.185,.130,.082),vec3(.30,.215,.14),b)*(.75+.4*g2);
    float tzc=7.+1.2*sin(w.x*.12)-9.5*smoothstep(-5.,-17.,w.x), dz=w.y-tzc, tr=smoothstep(1.75,1.05,abs(dz)+(b-.5)*.7)*step(-20.5,w.x), rut=smoothstep(.30,.10,abs(abs(dz)-.72)+(g2-.5)*.12), mid=smoothstep(.42,.12,abs(dz))*smoothstep(.35,.6,a+b*.3);
    al=mix(al,soil,tr*(1.-.75*mid)); al=mix(al,soil*vec3(.55,.52,.50),rut*tr*.85); H=mix(H,b*.02+g2*.006-rut*.035,tr);
    float pad=smoothstep(8.5,3.,length(w-vec2(0.,.6))+(b-.5)*3.); al=mix(al,mix(al,vec3(.17,.155,.075),.55)*(.85+.3*g),pad*.8);
    vec3 gN=normalize(cross(dFdx(vW),dFdy(vW))); float bank=smoothstep(.80,.62,abs(gN.y))*step(20.,-w.y); vec2 sc=vec2(w.x*2.6+floor(vW.y*6.5)*.37,vW.y*6.5), si=floor(sc), sf=fract(sc); float sr=h21(si), jn=smoothstep(.0,.10,min(min(sf.x,1.-sf.x)*.38,min(sf.y,1.-sf.y)));
    vec3 stn=mix(vec3(.24,.215,.18),vec3(.50,.46,.40),sr)*(.75+.4*g2)*mix(.22,1.,jn); stn=mix(stn,vec3(.10,.13,.05),smoothstep(.55,.75,b)*.4); al=mix(al,stn,bank); H=mix(H,sr*.05+jn*.03,bank);
    fR=.95-.12*rut*tr;`;
  const m = ground(look), f0 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f0(s, r); s.vertexShader = s.vertexShader.replace('vW=(modelMatrix*vec4(transformed,1.)).xyz;', 'vW=transformed;'); s.fragmentShader = s.fragmentShader.replace('float far=length(vW-cameraPosition);', 'float far=length(vViewPosition);'); }; m.customProgramCacheKey = () => 'liftoff2-field';
  const e = new T.Mesh(g, m); e.receiveShadow = true; e.castShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
// ---- grass: tufts of seven blades, as copies. It moves in the wind and lies down away from the engine
function grass(Lg, U) {
  const R = rng(5), p = [], nn = [], cc = [], ix = []; for (let b = 0; b < 7; b++) { const a = b * 2.4, s = .55 + R() * .45, dx = Math.cos(a), dz = Math.sin(a), w = .034 * (.7 + R() * .5), r0 = .10 * R(), bend = .30 + R() * .45, k = p.length / 3; for (let j = 0; j <= 2; j++) { const v = j / 2, y = s * (v - v * v * .28), q = r0 + bend * v * v, h = w * (1 - v) ** .8; p.push(dx * q - dz * h, y, dz * q + dx * h, dx * q + dz * h, y, dz * q - dx * h); nn.push(dx * .35, .92, dz * .35, dx * .35, .92, dz * .35); const l = .40 + .75 * v; cc.push(l, l, l, l, l, l); if (j < 2) ix.push(k + j * 2, k + j * 2 + 1, k + j * 2 + 3, k + j * 2, k + j * 2 + 3, k + j * 2 + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); g.setIndex(ix);
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .75, vertexColors: true, envMapIntensity: .8 });
  m.onBeforeCompile = s => { s.uniforms.tG = U.t; s.uniforms.uBl = U.blast; s.vertexShader = 'uniform float tG; uniform vec4 uBl;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 q=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float k=position.y*position.y; transformed.x+=k*.16*(sin(tG*1.7+q.x*.6+q.z*.4)+.4*sin(tG*4.3+q.x*2.1)); transformed.z+=k*.08*sin(tG*2.3+q.z*.9);
    vec2 d=q.xz-uBl.xy; float l=length(d)+.001, f=uBl.z*exp(-l/uBl.w)*(.75+.25*sin(tG*23.+l*2.6+q.x)); vec2 dir=d/l; transformed.xz+=k*f*1.1*vec2(dot(dir,normalize(instanceMatrix[0].xz)),dot(dir,normalize(instanceMatrix[2].xz))); transformed.y-=k*min(f,1.2)*.42; }`); }; m.customProgramCacheKey = () => 'liftoff2-grass';
  const n = 12500, e = new T.InstancedMesh(g, m, n), O = new T.Object3D(), C = new T.Color(), Rg = rng(31); let i = 0;
  for (let k = 0; k < n * 14 && i < n; k++) { const near = Rg() < .62, a = Rg() * 6.283, d = near ? Math.sqrt(Rg()) * 22 : 8 + Rg() * 40, x = (near ? 3 : 0) + Math.cos(a) * d, z = (near ? 3 : -4) + Math.sin(a) * d; if (Math.abs(x) > 50 || z < -58 || z > 38) continue; const dz = Math.abs(z - trackZ(x)), onT = x > -20.5 && dz < 1.5; if (onT && !(dz < .32 && Rg() < .5)) continue; const pad = Math.hypot(x, z - .6); if (pad < 6 && Rg() < .55) continue; const tz = terr(x, z), fr = (tz / 13) % 1; if (tz > 0 && fr > .90) continue; if (x < -16.5 && x > -23.5 && z < -1 && z > -10.5) continue;
    const s = mix(.15, .40, Rg() ** 1.6) * (onT ? .55 : 1) * (pad < 8 ? .7 : 1); O.position.set(x, land(x, z) - GY - .015, z); O.rotation.set((Rg() - .5) * .2, Rg() * 6.283, (Rg() - .5) * .2); O.scale.set(s * 1.05, s, s * 1.05); O.updateMatrix(); e.setMatrixAt(i, O.matrix); const l = .72 + Rg() * .6, dry = Rg() < .20 ? 1 : 0; e.setColorAt(i++, C.setRGB(.13 * l * (dry ? 2.1 : 1), .17 * l * (dry ? 1.3 : 1), .045 * l * (dry ? 1.4 : 1))); }
  e.count = i; e.receiveShadow = true; e.castShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
// ---- far trees and the houses of the village on the shoulder: copies, no shadows
function farTrees(Lg) {
  const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position, col = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = .72 + .5 * noise(x * 2.3 + 5, z * 2.3 + y * 1.7), l = .50 + .5 * smooth(-.6, 1, y) * (.8 + .4 * r); col.push(l, l, l); P.setXYZ(i, x * r, y * .8 * r + .75, z * r); } g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const R = rng(77), n = 2600, m = hazed(new T.MeshStandardMaterial({ roughness: .9, vertexColors: true }), 't'), e = new T.InstancedMesh(g, m, n), O = new T.Object3D(), C = new T.Color(); let i = 0;
  for (let k = 0; k < n * 30 && i < n; k++) { const a = R() * 6.283, d = 112 + R() ** 1.6 * 1500, x = Math.cos(a) * d, z = Math.sin(a) * d - 60; if (Math.abs(x) < 50 && z > -60 && z < 40) continue; const h = land(x, z); if (h > 300 || h < SEA + 20) continue; const e2 = 6, sl = Math.hypot(land(x + e2, z) - h, land(x, z + e2) - h) / e2; if (sl > .75) continue; const grove = noise(x * .012 + 4, z * .012) > .48; if (!grove && R() < .7) continue; if (Math.hypot(x - VIL[0], (z - VIL[1]) * 1.25) < 60 && R() < .8) continue; const oli = grove && R() < .7, s = oli ? 1.9 + R() * 1.3 : 2.2 + R() * 2.6; O.position.set(x, h - GY + s * .2, z); O.rotation.set(0, R() * 6.28, 0); O.scale.set(s * (1 + R() * .4), s * (oli ? .85 : 1.1 + R() * .5), s * (1 + R() * .4)); O.updateMatrix(); e.setMatrixAt(i, O.matrix); const l = .7 + R() * .6; e.setColorAt(i++, oli ? C.setRGB(.125 * l, .16 * l, .10 * l) : C.setRGB(.055 * l, .105 * l, .04 * l)); }
  e.count = i; e.castShadow = e.receiveShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
function houses(Lg, vil) {
  // one house: walls, a roof of two sides. Colour of each copy tints the walls; the roof keeps its red
  const b = new Build(); b.color(1, 1, 1).box(1, 1, 1, 0, .5, 0, 1); const rf = [.40, .17, .10];
  const g0 = b.geo(), p = Array.from(g0.attributes.position.array), nn = Array.from(g0.attributes.normal.array), cc = Array.from(g0.attributes.color.array), ix = Array.from(g0.index.array), tri = (P, n, c) => { const k = p.length / 3; for (const q of P) { p.push(...q); nn.push(...n); cc.push(...c); } ix.push(k, k + 1, k + 2); if (P.length > 3) ix.push(k, k + 2, k + 3); };
  tri([[-.56, 1, .56], [.56, 1, .56], [.56, 1.36, 0], [-.56, 1.36, 0]], [0, .84, .54], rf); tri([[.56, 1, -.56], [-.56, 1, -.56], [-.56, 1.36, 0], [.56, 1.36, 0]], [0, .84, -.54], rf); tri([[-.5, 1, .5], [-.5, 1.36, 0], [-.5, 1, -.5]], [-1, 0, 0], [1, 1, 1]); tri([[.5, 1, -.5], [.5, 1.36, 0], [.5, 1, .5]], [1, 0, 0], [1, 1, 1]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); g.setIndex(ix);
  const R = rng(9), L = [], TINT = [[.62, .56, .46], [.70, .66, .58], [.56, .48, .38], [.66, .50, .36], [.74, .72, .68], [.58, .36, .26]];
  for (let k = 0; k < 900 && L.length < 64; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * 84, x = VIL[0] + Math.cos(a) * d, z = VIL[1] + Math.sin(a) * d * .7, w = 7 + R() * 4, dd = 6.5 + R() * 2.5; if (L.some(q => Math.hypot(q[0] - x, q[1] - z) < 11.5)) continue; L.push([x, z, w, dd, R() < .4 ? 5.6 : 3.1, Math.round(R() * 3) * .4 + (R() - .5) * .3 + .2, TINT[R() * TINT.length | 0]]); }
  for (const v of vil.slice(1, 9)) for (let k = 0; k < 14; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * v[2] * .5, x = v[0] + Math.cos(a) * d, z = v[1] + Math.sin(a) * d; L.push([x, z, 8 + R() * 4, 7 + R() * 3, R() < .5 ? 6 : 3.2, R() * 3, TINT[R() * TINT.length | 0]]); }
  const m = hazed(new T.MeshStandardMaterial({ roughness: .9, vertexColors: true }), 'h'), e = new T.InstancedMesh(g, m, L.length), O = new T.Object3D(), C = new T.Color();
  L.forEach(([x, z, w, d, h, ry, c], i) => { O.position.set(x, land(x, z) - GY - .6, z); O.rotation.set(0, ry, 0); O.scale.set(w, h + .6, d); O.updateMatrix(); e.setMatrixAt(i, O.matrix); e.setColorAt(i, C.setRGB(...c)); });
  e.castShadow = e.receiveShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
// ---- the fence, the telephone poles and the things of the field: one shape
function things(Lg) {
  const b = new Build(), R = rng(23), Y = (x, z) => land(x, z) - GY, wood = () => { const l = .75 + R() * .5; b.color(.30 * l, .235 * l, .165 * l); };
  // stakes and three wires along the east side of the field and along the first wall
  const line = [[27, 12], [27.4, 2], [27, -8], [26.2, -14.6], [14, -15.0], [2, -14.8]], P = []; for (let i = 0; i < line.length - 1; i++) { const [x0, z0] = line[i], [x1, z1] = line[i + 1], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4); for (let k = 0; k < n; k++) P.push([mix(x0, x1, k / n) + (R() - .5) * .12, mix(z0, z1, k / n) + (R() - .5) * .12]); } P.push(line[line.length - 1]);
  P.forEach(([x, z], i) => { const h = 1.12 + R() * .16, lean = (R() - .5) * .10, y = Y(x, z); wood(); b.tube([V(x, y - .1, z), V(x + lean * .5, y + h * .5, z), V(x + lean, y + h, z + (R() - .5) * .05)], [.045, .042, .034], 6, 1, 1); P[i].push(y, lean); });
  b.color(.16, .155, .15); for (const hw of [.38, .72, 1.02]) b.tube(P.map(([x, z, y, lean]) => V(x + lean * hw / 1.2, y + hw, z)), .006, 4);
  // telephone poles down to the village, with one wire
  const TP = [[30.5, 4.5], [47, -22], [52, -62], [48, -104], [40, -146], [33, -176]], tops = []; for (const [x, z] of TP) { const y = Y(x, z); b.color(.20, .165, .13).tube([V(x, y - .3, z), V(x, y + 6.4, z)], [.11, .075], 7, 1, 1); b.color(.18, .15, .12).box(1.1, .07, .07, x, y + 6.0, z, 1); for (const s of [-.45, .45]) b.color(.72, .72, .70).box(.05, .09, .05, x + s, y + 6.08, z, 1); tops.push(V(x, y + 6.12, z)); }
  b.color(.03, .03, .032); for (let i = 0; i < tops.length - 1; i++) for (const s of [-.45, .45]) { const Q = []; for (let k = 0; k <= 10; k++) { const t = k / 10, v = tops[i].clone().lerp(tops[i + 1], t); v.x += s; v.y -= 1.5 * 4 * t * (1 - t); Q.push(v); } b.tube(Q, .012, 4); }
  // a ladder against the wall of the shed, a bench of one plank on two stones, a trough
  { const wx = -18.97, wz = -5.6, nx = .84, nz = .54, dx = .54, dz = -.84, y = Y(wx, wz), F = (s, t) => V(wx + nx * .95 * (1 - t) + nx * .03 + dx * s, y + 2.45 * t, wz + nz * .95 * (1 - t) + nz * .03 + dz * s); for (const s of [-.23, .23]) { wood(); b.tube([F(s, 0), F(s, 1.06)], .028, 5); } for (let i = 1; i < 8; i++) { wood(); b.tube([F(-.23, i * .125), F(.23, i * .125)], .018, 5); } }
  { const x = -13.2, z = 2.2, y = Y(x, z); b.color(.42, .40, .36).box(.34, .36, .30, x - .6, y + .16, z, 1).box(.30, .36, .34, x + .6, y + .16, z, 1); wood(); b.box(1.7, .05, .30, x, y + .37, z, 1); }
  const e = b.mesh(std({ roughness: .9 })); Lg.add(e); return e;
}
// ---- clouds to fly through, and dust: soft puffs that always face the camera, as copies
function sprites(parent, n, o = {}) {
  const g = new T.InstancedBufferGeometry(), base = new T.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aP = new Float32Array(n * 4), aQ = new Float32Array(n * 4); g.setAttribute('aP', new T.InstancedBufferAttribute(aP, 4)); g.setAttribute('aQ', new T.InstancedBufferAttribute(aQ, 4)); g.instanceCount = n;
  const U = { uZ: { value: 0 }, uK: { value: 0 }, uC: { value: new T.Vector3(1, 1, 1) }, uS: { value: new T.Vector3(.7, .7, .7) }, uWrap: { value: o.wrap ? 1 : 0 }, uP: { value: o.soft ?? .7 }, uHzC: HZ.c, uHzD: { value: o.haze ?? 0 } };
  // the puff is drawn by numbers in the picture itself: a photograph of a puff, made this big, shows its squares
  const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aP,aQ; uniform float uZ,uWrap; varying vec2 vQ; varying float vA,vS,vD; void main(){ vec3 c=aP.xyz; float fade=aQ.z; if(uWrap>.5){ c.z=mod(aP.z+uZ,236.)-220.; fade=smoothstep(-220.,-150.,c.z)*(1.-smoothstep(-6.,12.,c.z)); } vec4 mv=modelViewMatrix*vec4(c,1.); float r=aQ.x, cs=cos(r), sn=sin(r); vec2 q=mat2(cs,sn,-sn,cs)*(position.xy*vec2(aP.w*aQ.y,aP.w)); mv.xy+=q; vQ=position.xy; vS=aQ.w; vD=-mv.z; vA=fade*(uWrap>.5?1.:smoothstep(aP.w*.12,aP.w*.7,vD)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uK,uP,uHzD; uniform vec3 uC,uS,uHzC; varying vec2 vQ; varying float vA,vS,vD;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=vQ*2.; vec2 q=vQ*3.2+vS*17.3; float lump=vn(q*.9+2.)*.7+vn(q*2.1+7.)*.3; p*=vec2(1.,p.y<0.?1.55:1.)*(.78+.75*lump); float r2=dot(p,p); if(r2>1.) discard; float n=vn(q)*.55+vn(q*2.3+4.)*.30+vn(q*5.1+9.)*.15, body=pow(1.-r2,uP*2.), a=smoothstep(.10,.62,body*(.34+n))*min(1.,body*2.5)*uK*vA; if(a<.004) discard; float lit=smoothstep(.22,.85,n*.55+p.y*.50+.30); gl_FragColor=vec4(mix(uC*mix(uS,vec3(1.),lit),uHzC,1.-exp(-vD*uHzD)),a); }` });
  const e = new T.Mesh(g, m); e.frustumCulled = false; e.castShadow = e.receiveShadow = false; e.renderOrder = o.order ?? 3; parent.add(e); return { mesh: e, U, aP, aQ, g };
}
// ---- the sky: the photograph above the horizon, thinner with every kilometre; under the horizon the old sky of the Earth shows through
async function dome(scene, W, SUN) {
  const S = SKIES.liftoff; if (!S) return null; const old = scene.children.find(o => o.renderOrder === -1 && o.material?.uniforms?.disc); let tex; try { tex = await new Promise((ok, no) => new T.TextureLoader().load(S.file, ok, undefined, no)); } catch { return null; }
  tex.colorSpace = T.NoColorSpace; tex.wrapS = T.RepeatWrapping; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
  const ph = (S.sunU - .5) * Math.PI * 2, el = S.sunEl * Math.PI / 180, P = new T.Vector3(Math.cos(el) * Math.cos(ph), Math.sin(el), Math.cos(el) * Math.sin(ph)), s = SUN.clone().normalize(), sf = new T.Vector3(s.x, 0, s.z).normalize(), pf = new T.Vector3(P.x, 0, P.z).normalize(), q1 = new T.Quaternion().setFromUnitVectors(sf, pf), q2 = new T.Quaternion().setFromUnitVectors(s.clone().applyQuaternion(q1), P), rot = new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q2.multiply(q1)));
  const U = { tSky: { value: tex }, rot: { value: rot }, k: { value: S.k }, knee: { value: S.knee ?? .5 }, see: { value: S.see ?? 1 }, halo: { value: S.halo ?? 0 }, tint: { value: new T.Vector3(...S.tint) }, low: { value: new T.Vector3(...S.low) }, sun: { value: s }, disc: old?.material.uniforms.disc || { value: 1 }, fade: { value: 1 } };
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, transparent: true, uniforms: U, vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform sampler2D tSky; uniform mat3 rot; uniform vec3 tint,low,sun; uniform float k,knee,see,halo,disc,fade;
      void main(){ vec3 w=normalize(d), n=rot*w; float u=atan(n.z,n.x)*.15915494+.5, e=asin(clamp(n.y,-1.,1.))*.63661977;
        vec3 v=pow(texture2D(tSky,vec2(u,clamp(e,.004,.997))).rgb,vec3(2.2)); vec3 c=v/max(1.-v,vec3(.016));
        float l=dot(c,vec3(.2126,.7152,.0722)); c*=tint*k/(1.+l*knee); float s=dot(w,sun); c*=mix(1.,see,disc); float sp=max(s,0.); c+=vec3(1.,.86,.66)*(smoothstep(.99965,.99985,s)*70.+pow(sp,260.)*1.6)*disc*smoothstep(-.02,.02,w.y)+vec3(1.,.78,.50)*(pow(sp,60.)*2.2+pow(sp,9.)*.32)*halo*disc*smoothstep(-.06,.06,w.y);
        c=mix(c,low,smoothstep(.10,-.02,w.y)*.75); gl_FragColor=vec4(c,fade*smoothstep(-.035,.012,w.y)); }` });
  const e = new T.Mesh(new T.SphereGeometry(10, 48, 32), m); e.frustumCulled = false; e.renderOrder = -1.5; scene.add(e); return { mesh: e, U, tex };
}
// ==== called by liftoff.js before the place is closed
export async function set2(renderer, scene, Q, K, W, SUN) {
  const G = new T.Group(), L = new T.Group(); G.add(L); scene.add(G); W.soft.push(G); W.hills.visible = false; for (const p of W.puffs) p.visible = false;
  const U = { t: { value: 0 }, blast: { value: new T.Vector4(0, 3, 0, 7) } }, S2 = W.set2 = { G, L, U, GY };
  S2.field = field(L); const wd = wide(L); S2.wide = wd.mesh; S2.grass = grass(L, U); S2.trees = farTrees(L); S2.houses = houses(L, wd.vil); S2.things = things(L);
  // stones in the grass, and bigger ones at the foot of the slope
  const Y = (x, z) => land(x, z) - GY, keep = []; { const fake = { add: o => { L.add(o); keep.push(o); } };
    stones(fake, W, { n: 420, seed: 12, size: [.025, .16], tint: [.34, .32, .28], H: Y, at: R => { const a = R() * 6.28, d = 3 + Math.sqrt(R()) * 34, x = Math.cos(a) * d, z = Math.sin(a) * d; return Math.abs(x) < 50 && z > -58 && z < 38 ? [x, z] : null; } });
    stones(fake, W, { n: 46, seed: 4, size: [.25, 1.25], tint: [.40, .385, .35], H: (x, z) => Y(x, z) - .05, at: R => { const x = (R() - .5) * 96, z = R() < .6 ? 15 + R() * 24 : -18 - R() * 40; return Math.abs(x) < 24 && z > -16 && z < 15 ? null : [x, z]; } }); keep[0].castShadow = false;
    // walls without mortar, stone by stone: the edge of the first terrace, and a low wall along the south side of the track (the banks further down are painted as walls, in field())
    const WL = [], zc = -(16 + 13 - .15), wz = x => zc + 4 * (fbm(x * .02 + 5, zc * .02 + 9, 3) - .5); for (let x = -36; x < 36; x += 6) WL.push([V(x, Y(x, wz(x) - .8), wz(x)), V(x + 6, Y(x + 6, wz(x + 6) - .8), wz(x + 6)), 1.78, -.10]);
    for (let x = -20; x < 44; x += 8) { if (x === -4 || x === 4) continue; WL.push([V(x, Y(x, trackZ(x) + 3.4), trackZ(x) + 3.4), V(x + 8, Y(x + 8, trackZ(x + 8) + 3.4), trackZ(x + 8) + 3.4), .62, -.05]); }
    const n0 = keep.length; drywall(fake, W, WL); keep.slice(n0 + 1).forEach(o => { o.castShadow = false; });
    // olive trees on the terraces and at the edge of the field
    const A = [], R = rng(318); for (let k = 0; k < 400 && A.length < 46; k++) { const x = (R() - .5) * 92, z = -(16 + R() * 92), tz = terr(x, z), fr = (tz / 13) % 1; if (tz < 2 || tz > 80 || fr > .68 || fr < .22) continue; if (A.some(q => Math.hypot(q[0] - x, q[2] - z) < 6.2)) continue; A.push([x, Y(x, z), z, 1.5 + R() * .75, R() * 6.28]); }
    for (const [x, z] of [[-26, 6], [-29, -6], [31, 9], [-9, 17], [12, 19], [34, -9], [-31, 15]]) A.push([x, Y(x, z), z, 1.6 + R() * .6, R() * 6.28]);
    const n1 = keep.length; olives(fake, W, K, Q, A); keep.slice(n1).forEach((o, i) => { if (i % 2 === 0) o.castShadow = false; }); S2.olive = A; }
  // a stone shed with round tiles, as the houses of the village are built (it goes into the builders of the place; adopt() moves them into the land)
  const before = new Set(scene.children); axxam(K, -20, Y(-20, -4), -4, 1.0, 5.2, 4.2, { floors: 1, door: 1, dish: 0 }); K.spot(0, 0, 0, 0); const hung = scene.children.filter(o => !before.has(o)); for (const o of hung) L.add(o);
  const done = K.done; K.done = (...a) => { const before2 = new Set(scene.children), w = done(...a); W.reflect = c => { lens(c); if (G.visible && S2.moving) renderer.shadowMap.needsUpdate = true; if (W.S?.gu) W.S.gu.useRef.value = 0; }; for (const o of scene.children.filter(o => !before2.has(o))) { L.add(o); if (o.material) hazed(o.material, 's'); } if (W.tiles) { const fake = { add: o => L.add(o) }; tilesDone(fake, W); } return w; };
  // small true things of the new look (clutter.js): crates of olives, sacks, wood, tracks
  try { clutter2('liftoff', { scene: L, W, Y, trackZ }); } catch (e) { console.warn('liftoff2: no small things', e); }
  // the camera of the game sees 400 m. The land is 7 km wide: while it is there, the camera sees further (main.js hands the camera to W.reflect for every picture; W.reflect is made when the place is closed, so it is replaced there. Nothing here is a mirror, so the second picture for the mirror is not drawn: that halves the triangles)
  const drop = W.S?.drop?.bind(W.S); let cam = null, n0 = 0, f0 = 0; const lens = c => { if (c && !cam) { cam = c; n0 = c.near; f0 = c.far; } if (!cam) return; const wide = G.visible && G.parent, n = wide ? .4 : n0, f = wide ? 9600 : f0; if (cam.far !== f || cam.near !== n) { cam.near = n; cam.far = f; cam.updateProjectionMatrix(); } };
    if (W.S) W.S.drop = () => { G.removeFromParent(); lens(); drop?.(); };
  // the sun must reach the whole field
  { const c = W.sun.shadow.camera, z = 46; Object.assign(c, { left: -z, right: z, top: z, bottom: -z, near: 70, far: 225 }); c.updateProjectionMatrix(); W.sun.position.copy(SUN).multiplyScalar(150); }
  // the light of the engine on the ground
  S2.lamp = new T.PointLight(new T.Color(.55, .78, 1.0), 0, 46, 1.8); S2.lamp.position.set(0, -.3, 5.4); W.ship.add(S2.lamp);
  S2.cloud = sprites(scene, 40, { wrap: 1, order: 4 }); { const R = rng(90), c = S2.cloud; for (let i = 0; i < 40; i++) { c.aP.set([(R() - .5) * 110, (R() - .5) * 60 - 6, -R() * 236, 26 + R() * 38], i * 4); c.aQ.set([(R() - .5) * .5, 1.5 + R() * .5, 1, R() * 40], i * 4); } c.U.uC.value.set(1.5, 1.53, 1.6); c.U.uS.value.set(.62, .70, .86); }
  // real clouds over the land, in two layers: the ship rises to them, goes through, and sees them from above
  { const n = 120, c = S2.deck = sprites(L, n, { order: 2, soft: .62, haze: .00009 }), R = rng(451); for (let i = 0; i < n; i++) { const hi = i % 3 === 0, a = R() * 6.283, d = 260 + Math.sqrt(R()) * 3600, w = hi ? 300 + R() * 380 : 190 + R() * 300; c.aP.set([Math.cos(a) * d, (hi ? 980 + R() * 150 : 540 + R() * 230) - GY, Math.sin(a) * d - 500, w], i * 4); c.aQ.set([(R() - .5) * .24, 1.7 + R() * .7, 1, R() * 40], i * 4); } c.U.uC.value.set(1.5, 1.52, 1.58); c.U.uS.value.set(.52, .60, .78); c.U.uK.value = .94; }
  S2.dust = sprites(L, 72, { order: 5, soft: 1.5 }); S2.dust.U.uC.value.set(.78, .70, .58); S2.dust.U.uS.value.set(.66, .64, .64); S2.dust.seed = Array.from({ length: 72 }, (_, i) => { const R = rng(i * 7 + 3); return [R(), R(), R(), R()]; });
  S2.sky = await dome(scene, W, SUN);
  const P0 = -Math.acos(6371 / 6371.4) * .80 + .10 * Math.exp(-.4 / 3) + .06, sunNow = V();
  // ==== called by liftoff.js when the story begins, after its own step is in the list: this step runs after it, every picture
  S2.begin = (s, { U: E, SUN: SN, END }) => {
    let zc = 0, t0 = -1, bl = .22; W.sun.shadow.autoUpdate = true;
    // the exact shadow near the camera (look2-world.js) was set for a sun that stands still: here the sun turns with the ship
    { const L2 = scene.userData.look2, ins = W.inside; if (L2?.near) W.inside = p => { const r = ins(p), n = L2.near.light; n.position.copy(n.target.position).addScaledVector(sunNow, 150); n.updateMatrixWorld(); return r; }; }
    W.up.push((time, dt) => { dt = Math.min(dt, .05); const t = s.t, k = smooth(0, 13, t), drop = 40 * k + 150 * k * k + 900 * smooth(4, 13, t) ** 2, zoff = 40 * k + 170 * k * k;
      // the ship never goes into the ground
      { const lo = -.18 - drop; if (s.y < lo) { s.y = lo; if (s.vy < 0) s.vy = 0; } if (W.ship.position.y < lo) W.ship.position.y = lo; }
      // level on the field, and the nose comes up in the first seconds
      const lv = 1 - smooth(.3, 5.5, t); E.pitch.value -= P0 * lv; W.ship.rotation.x -= P0 * lv;
      const on = t < 13.4; G.visible = on; S2.moving = s.on; W.hills.visible = false; G.rotation.set(-E.pitch.value, -E.yaw.value, 0, 'XYZ'); L.position.set(0, -drop, zoff); U.t.value = time;
      // the photographed sky turns with the land and thins out with the air
      if (S2.sky) { const f = 1 - smooth(2.4, 6.4, s.h); S2.sky.mesh.visible = f > .003; S2.sky.U.fade.value = f; S2.sky.mesh.rotation.copy(G.rotation); }
      HZ.d.value = .00021 * (1 + .6 * smooth(0, 9, t));
      // the sun, as liftoff.js sets it, with the new pitch
      { const c = Math.cos(E.pitch.value), z = Math.sin(E.pitch.value), a = Math.cos(E.yaw.value), b = Math.sin(E.yaw.value), X = a * SN.x - b * SN.z, Z = b * SN.x + a * SN.z; sunNow.set(X, c * SN.y + z * Z, -z * SN.y + c * Z).normalize(); W.sun.position.copy(sunNow).multiplyScalar(150); }
      // clouds come towards the ship, as the old ones did
      { const cl = Math.max(smooth(9.3, 10.2, t) * (1 - smooth(10.9, 11.8, t)), smooth(12.3, 13.2, t) * (1 - smooth(14, 17.5, t))), v = 46 + 60 * smooth(0, 20, t); zc += v * dt; S2.cloud.U.uZ.value = zc; S2.cloud.U.uK.value = cl * .34; S2.cloud.mesh.visible = cl > .003; }
      // the blast: grass lies down, a ring of dust runs over the field, the engine lights the ground
      if (s.on && t0 < 0) t0 = time; const age = t0 < 0 ? -1 : time - t0, near = Math.exp(-drop / 16), want = s.on ? (.55 + 1.5 * smooth(0, 1.2, age)) * near : .22; bl += (want - bl) * Math.min(1, dt * 3);
      U.blast.value.set(W.ship.position.x, 3.6 - zoff, bl, 6 + 9 * smooth(0, 3, age) * near + 2);
      S2.lamp.intensity = (s.on ? 14 + 46 * smooth(0, 1, age) : 8) * (.85 + .3 * noise(time * 21, 3));
      { const D = S2.dust, n = D.seed.length, cx = W.ship.position.x, cz = 3.2 - zoff * 0; let any = 0; for (let i = 0; i < n; i++) { const q = D.seed[i], ring = i < 52, a = q[0] * 6.283 + (ring ? 0 : 0), life = ring ? clamp((age - q[1] * .5) / (3.6 + q[2] * 1.6)) : ((time * (.22 + q[1] * .2) + q[2]) % 1), o = i * 4; let r, y, sz, al;
          if (ring) { r = 2.5 + 34 * (1 - (1 - life) ** 2.2) * (.8 + .4 * q[3]); y = .7 + 2.6 * life * q[2] + 1.0 * life; sz = 3.4 + 9 * life; al = age < 0 ? 0 : smooth(0, .12, life) * (1 - smooth(.35, 1, life)) * .42; }
          else { r = 1.5 + 6 * life + q[3] * 2; y = .5 + 1.4 * life; sz = 2.0 + 3.0 * life; al = smooth(0, .2, life) * (1 - smooth(.5, 1, life)) * (s.on ? .26 : .10) * near; }
          const x = cx + Math.cos(a) * r, z = 3.2 + Math.sin(a) * r * (ring ? 1 : .8) + (ring ? 0 : 1.5); D.aP[o] = x; D.aP[o + 1] = land(clamp(x, -50, 50), clamp(z, -60, 40)) - GY + y; D.aP[o + 2] = z; D.aP[o + 3] = sz; D.aQ[o] = q[0] * 6 + life * (q[1] - .5) * 2; D.aQ[o + 1] = 1.25; D.aQ[o + 2] = al; D.aQ[o + 3] = i * 1.37; if (al > .003) any = 1; }
        D.g.attributes.aP.needsUpdate = D.g.attributes.aQ.needsUpdate = true; D.U.uK.value = 1; D.mesh.visible = !!any && on; } });
  };
  return S2;
}
