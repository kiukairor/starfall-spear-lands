// The take-off, built again (only with the new look, see look2.js): a mountain field in Kabylia in winter, with the ship on it, and the whole land under it on the way up.
// liftoff.js builds its place as always. With the switch on it calls set2() before the place is closed and W.set2.begin() when the story starts. With the switch off this file is never loaded.
//   the field: short grass that bends in the blast, a track with two ruts, walls without mortar, olive terraces, a stone shed, a fence, telephone poles
//   the land: 15 km of ridges drawn by numbers, with fields, olive rows, tracks and a lake; a village in rows on the next shoulder with people who wave and one chimney that smokes; the snow and rock of the Djurdjura in the north-west, the sea in the north-east
//   the sky: a photograph with clouds, which thins out into the old sky of the Earth as the ship climbs; over the land a layer of real clouds, cut out of that photograph (tools/make/cloud-cuts.py), to rise through: white, streaks, then blue
//   the take-off: the ship stands level and lifts its nose; the beam of the engine with a white core and a blue rim; one ring of dust that runs over the ground and lays the grass down; the ground wobbles and glows under the engine (a fake of hot air: the picture behind the beam is not bent)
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
const SUN0 = [-.765, .476, -.434];
const ridge = (x, z, o = 4) => 1 - Math.abs(fbm(x, z, o) * 2 - 1), VIL = [26, -196], SQ = [14, -174], ROW = 15;
// the track: its middle line z(x), from the shed in the west to the edge of the field in the east
// how far north of the field's edge a point lies, counted along the terraces (13 m each)
export const terr = (x, z) => -z - 16 + 4 * (fbm(x * .02 + 5, z * .02 + 9, 3) - .5);
export const trackZ = x => 7 + 1.2 * Math.sin(x * .12) - 13 * smooth(-4, -16, x);
// the height of the land, in metres above the field. The field is flat; north of it (-z) terraces go down, south of it the slope goes up
function raw(x, z) {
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
  // the Djurdjura in the north-west, where the camera looks before the start
  { const w = -(x * .62 + z * .78), k = smooth(1800, 4400, w), top = ridge(x * .00052 + 11, z * .00056 + 4, 3); h += k * (420 + 1350 * top ** 1.5 * (.65 + .35 * ridge(x * .0017, z * .0015 + 9, 2)) + 90 * (ridge(x * .0041 + 2, z * .0037 + 6, 2) - .5)); }
  // down to the sea in the north-east
  h -= 560 * smooth(2300, 5600, x * .75 - z * .66) * (1 - smooth(1700, 3200, -(x * .62 + z * .78)));
  return h;
}
export const land = (x, z) => Math.max(raw(x, z), SEA);
// ---- haze for everything that stands far away: laid over the finished colour
const HZ = { c: { value: new T.Vector3(.62, .73, .90) }, d: { value: .00021 } };
function hazed(m, key) { const old = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.uHzC = HZ.c; s.uniforms.uHzD = HZ.d; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHzC; uniform float uHzD;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float hz=1.-exp(-length(vViewPosition)*uHzD); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHzC,hz); }'); }; m.customProgramCacheKey = () => k0 + '|hz' + key; return m; }
// ---- the wide land, drawn by numbers in its own space
function wide(Lg) {
  const N = 236, RAD = 7600, p = [], ix = [], av = [], ah = [], R = rng(611), vil = [[VIL[0], VIL[1], 120]];
  // villages sit on crests: throw points, let each climb a little, keep the ones that stand high over their surroundings
  for (let i = 0; i < 900 && vil.length < 26; i++) { let x = (R() - .5) * 9000, z = (R() - .5) * 9000 - 800; if (Math.hypot(x, z) < 500) continue; for (let k = 0; k < 14; k++) { const e = 40, gx = land(x + e, z) - land(x - e, z), gz = land(x, z + e) - land(x, z - e), l = Math.hypot(gx, gz) || 1; x += gx / l * 30; z += gz / l * 30; } const h = land(x, z); if (h > 330 || h < SEA + 60) continue; const around = (land(x + 260, z) + land(x - 260, z) + land(x, z + 260) + land(x, z - 260)) / 4; if (h - around < 22 || vil.some(v => Math.hypot(v[0] - x, v[1] - z) < 520)) continue; vil.push([x, z, 90 + R() * 130]); }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N * 2 - 1, b = j / N * 2 - 1, x = Math.sign(a) * a * a * RAD, z = Math.sign(b) * b * b * RAD; const hr = raw(x, z); let y = Math.max(hr, SEA); ah.push(hr - SEA); const ins = smooth(50, 44, Math.abs(x)) * smooth(50, 44, Math.abs(z + 10)); y -= 2.2 * ins; p.push(x, y - GY, z); let v = 0; for (const q of vil) v = Math.max(v, smooth(q[2], q[2] * .35, Math.hypot(q[0] - x, q[1] - z))); av.push(Math.min(v, .99) + (Math.hypot(x - VIL[0], (z - VIL[1]) * 1.25) < 125 ? 1 : 0)); if (i && j) { const q = (j - 1) * (N + 1) + i - 1, d = q + N + 1; ix.push(q, d, d + 1, q, d + 1, q + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aV', new T.Float32BufferAttribute(av, 1)); g.setAttribute('aH', new T.Float32BufferAttribute(ah, 1)); g.setIndex(ix); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ roughness: 1, transparent: true });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aV,aH; varying vec3 vL,vG; varying float vV,vV1,vH;').replace('#include <project_vertex>', '#include <project_vertex>\nvL=transformed; vG=normal; vV=fract(aV); vV1=step(1.,aV); vH=aH;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL,vG; varying float vV,vV1,vH; float l2sea=0.,l2fill=0.; ${NOISE}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.28,l2sea);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.80,.92,1.18)*l2fill*(1.-l2sea);').replace('#include <map_fragment>', `{ vec2 w=vL.xz; float hg=vL.y+${GY.toFixed(2)}, up=normalize(vG).y, a=fb(w*.0040), b=fb(w*.021+3.), c=fb(w*.11+9.), e=vn(w*.9), dd=length(w);
      vec3 maq=mix(vec3(.028,.052,.020),vec3(.070,.098,.034),b), gr=mix(vec3(.085,.125,.034),vec3(.165,.180,.062),c)*(.8+.4*e), soil=vec3(.21,.155,.095)*(.7+.5*e);
      vec3 al=mix(maq,gr,smoothstep(.36,.62,c*.6+a*.7-smoothstep(120.,900.,dd)*.12));
      // fields: small plots in many colours, where the land is not steep
      vec2 cl=floor(w*.021+vec2(a*2.5,b*1.5)), cf=fract(w*.021+vec2(a*2.5,b*1.5)); float pr=h21(cl), fl=smoothstep(.78,.92,up)*step(.40,pr)*smoothstep(.02,.07,min(min(cf.x,1.-cf.x),min(cf.y,1.-cf.y)));
      vec3 plot=pr<.58?gr*1.25:pr<.74?soil*(.8+.3*sin(dot(w,vec2(cos(pr*40.),sin(pr*40.)))*1.6)):pr<.88?vec3(.20,.21,.07):vec3(.30,.26,.13); al=mix(al,plot,fl*.82);
      // olive groves: trees in rows on pale earth
      float ol=smoothstep(.50,.72,vn(w*.013+7.))*smoothstep(.72,.90,up)*(1.-fl); vec2 og=fract(w/8.5)-.5; al=mix(al,mix(vec3(.19,.16,.10),vec3(.045,.070,.040),smoothstep(.40,.22,length(og))),ol*.85);
      // terraces: a wall every few metres of height on the slopes near the villages
      float tl=smoothstep(.55,.15,abs(fract(hg/6.)-.5)*6.)*smoothstep(.97,.90,up)*smoothstep(.55,.72,up)*(1.-smoothstep(1500.,3200.,dd))*(1.-smoothstep(120.,260.,hg)); al=mix(al,vec3(.27,.245,.20),tl*.45);
      vec3 rock=mix(vec3(.105,.10,.105),vec3(.30,.29,.28),fb(vec2(w.x*.045+hg*.02,hg*.07+w.y*.03))); float cr=abs(fb(vec2(w.x*.012+hg*.01,w.y*.012))*2.-1.); rock*=.55+.75*smoothstep(0.,.25,cr);
      al=mix(al,rock,clamp(smoothstep(.86,.62,up+(c-.5)*.25)+smoothstep(300.,620.,hg+(a-.5)*300.),0.,1.));
      // snow: on everything high that is not a wall of rock; blue in the shade
      float sw=dot(normalize(vG),vec3(${SUN0.map(v => v.toFixed(3)).join(',')})), sn=smoothstep(430.,700.,hg+(b-.5)*260.)*smoothstep(.30,.56,up+(c-.5)*.40-(1.-smoothstep(0.,.18,cr))*.22); al=mix(al,mix(vec3(.46,.58,.84),vec3(.80,.81,.82),smoothstep(-.05,.30,sw))*(.85+.25*b),sn); l2fill=.10+.30*sn+.12*smoothstep(300.,700.,hg);
      // tracks: pale lines that follow the land
      float tk=abs(fb(w*.0011+3.)-.47), rd=(1.-smoothstep(.0012,.0030,tk))*smoothstep(.70,.86,up)*step(hg,520.)*smoothstep(70.,140.,dd); al=mix(al,vec3(.34,.30,.24),rd*.8);
      // the village on the shoulder: lanes between the rows, the square
      { float vk=smoothstep(.05,.5,vV), ln=smoothstep(2.6,1.7,abs(fract((w.y-(${(VIL[1] + ROW * .5).toFixed(1)}))/${ROW.toFixed(1)})-.5)*${ROW.toFixed(1)}), sq=smoothstep(13.,10.,length(w-vec2(${SQ[0].toFixed(1)},${SQ[1].toFixed(1)}))); al=mix(al,vec3(.30,.27,.22)*(.8+.3*e),max(ln,sq)*step(.999,vV1)*.9); }
      // houses of far villages: pale and red specks
      { vec2 hc=floor(w*.085); float hh=h21(hc), on=step(1.-.42*vV,hh)*step(.02,vV)*(1.-step(.999,vV1))*smoothstep(.65,.85,up); vec2 f=fract(w*.085)-.5; on*=step(max(abs(f.x),abs(f.y)),.30); al=mix(al,mix(vec3(.50,.46,.40),vec3(.42,.17,.09),step(.5,h21(hc+3.))*step(f.y,0.)),on); }
      al=mix(al,vec3(.42,.38,.30),smoothstep(9.,2.,vH)*.8); float sea=smoothstep(1.5,-1.5,vH+(e-.5)*2.); al=mix(al,mix(vec3(.060,.16,.25),vec3(.035,.105,.20),smoothstep(0.,-60.,vH)),sea); l2sea=sea;
      diffuseColor.rgb=al; diffuseColor.a=1.-smoothstep(mix(${(RAD * .80).toFixed(0)}.,${(RAD * .42).toFixed(0)}.,sea),mix(${(RAD * .985).toFixed(0)}.,${(RAD * .86).toFixed(0)}.,sea),dd); }`); };
  { const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.uniforms.uHzC = HZ.c; s.uniforms.uHzD = HZ.d; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHzC; uniform float uHzD;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float hz=(1.-exp(-length(vViewPosition)*uHzD))*(1.-.25*l2sea); gl_FragColor.rgb=mix(gl_FragColor.rgb,uHzC,hz); }'); }; } m.customProgramCacheKey = () => 'liftoff2-wide';
  const e = new T.Mesh(g, m); e.receiveShadow = false; e.castShadow = false; e.frustumCulled = false; e.renderOrder = -1; Lg.add(e); return { mesh: e, vil };
}
// ---- the field itself: fine ground with relief, the track, the worn place under the ship
function field(Lg, U) {
  const X = 52, Z0 = -62, Z1 = 42, ST = .5, NX = Math.round(2 * X / ST), NZ = Math.round((Z1 - Z0) / ST), p = [], ix = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = -X + i * ST, z = Z0 + j * ST, edge = i === 0 || j === 0 || i === NX || j === NZ; p.push(x, land(x, z) - GY - (edge ? 2.6 : 0), z); if (i && j) { const q = (j - 1) * (NX + 1) + i - 1, d = q + NX + 1; ix.push(q, d, d + 1, q, d + 1, q + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const look = `{ vec2 bd=w-uBl.xy; float bl=min(uBl.z,1.6)*exp(-length(bd)/3.2); w+=bl*.10*(vec2(vn(w*2.3+vec2(0.,tG*9.)),vn(w*2.3+vec2(7.,-tG*8.)))-.5); l2hot=bl; } float a=fb(w*.32), b=fb(w*2.3), g=vn(w*vec2(150.,120.)), g2=vn(w*46.); al=mix(vec3(.070,.105,.026),vec3(.155,.175,.055),a)*(.55+.75*g)*(.75+.5*b); al=mix(al,vec3(.20,.16,.085)*(.7+.5*g),smoothstep(.52,.70,fb(w*.8+30.))*.75); float st=smoothstep(.80,.84,vn(w*7.3+4.)); al=mix(al,vec3(.23,.21,.175)*(.5+.7*g2),st*.8); H=g*.010*(1.-st)+b*.03+st*.03; vec3 soil=mix(vec3(.185,.130,.082),vec3(.30,.215,.14),b)*(.75+.4*g2);
    float tzc=7.+1.2*sin(w.x*.12)-13.*smoothstep(-4.,-16.,w.x), dz=w.y-tzc, tr=smoothstep(1.75,1.05,abs(dz)+(b-.5)*.7)*step(-19.5,w.x), rut=smoothstep(.30,.10,abs(abs(dz)-.72)+(g2-.5)*.12), mid=smoothstep(.42,.12,abs(dz))*smoothstep(.35,.6,a+b*.3);
    al=mix(al,soil,tr*(1.-.75*mid)); al=mix(al,soil*vec3(.55,.52,.50),rut*tr*.85); H=mix(H,b*.02+g2*.006-rut*.035,tr);
    float pad=smoothstep(8.5,3.,length(w-vec2(0.,.6))+(b-.5)*3.); al=mix(al,mix(al,vec3(.17,.155,.075),.55)*(.85+.3*g),pad*.8);
    vec3 gN=normalize(cross(dFdx(vW),dFdy(vW))); float bank=smoothstep(.80,.62,abs(gN.y))*step(20.,-w.y); vec2 sc=vec2(w.x*2.6+floor(vW.y*6.5)*.37,vW.y*6.5), si=floor(sc), sf=fract(sc); float sr=h21(si), jn=smoothstep(.0,.10,min(min(sf.x,1.-sf.x)*.38,min(sf.y,1.-sf.y)));
    vec3 stn=mix(vec3(.24,.215,.18),vec3(.50,.46,.40),sr)*(.75+.4*g2)*mix(.22,1.,jn); stn=mix(stn,vec3(.10,.13,.05),smoothstep(.55,.75,b)*.4); al=mix(al,stn,bank); H=mix(H,sr*.05+jn*.03,bank);
    { float rr=length(w-uBl.xy), rg=uRg.y*smoothstep(uRg.x-9.,uRg.x-.8,rr)*smoothstep(uRg.x+1.6,uRg.x,rr); al=mix(al,vec3(.50,.44,.34)*(.8+.4*g2),rg*(.35+.65*fb(w*.7+vec2(tG*.8,0.)))*.85); }
    fR=.95-.12*rut*tr;`;
  const m = ground(look), f0 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f0(s, r); s.uniforms.uBl = U.blast; s.uniforms.tG = U.t; s.uniforms.uRg = U.ring; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uBl; uniform vec2 uRg; uniform float tG; float l2hot=0.;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.20,.42,1.0)*l2hot*l2hot*.05*(.8+.4*vn(vW.xz*1.7-vec2(0.,tG*11.)));'); s.vertexShader = s.vertexShader.replace('vW=(modelMatrix*vec4(transformed,1.)).xyz;', 'vW=transformed;'); s.fragmentShader = s.fragmentShader.replace('float far=length(vW-cameraPosition);', 'float far=length(vViewPosition);'); }; m.customProgramCacheKey = () => 'liftoff2-field';
  const e = new T.Mesh(g, m); e.receiveShadow = true; e.castShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
// ---- grass: tufts of seven blades, as copies. It moves in the wind and lies down away from the engine
function grass(Lg, U) {
  const R = rng(5), p = [], nn = [], cc = [], ix = []; for (let b = 0; b < 7; b++) { const a = b * 2.4, s = .55 + R() * .45, dx = Math.cos(a), dz = Math.sin(a), w = .034 * (.7 + R() * .5), r0 = .10 * R(), bend = .30 + R() * .45, k = p.length / 3; for (let j = 0; j <= 2; j++) { const v = j / 2, y = s * (v - v * v * .28), q = r0 + bend * v * v, h = w * (1 - v) ** .8; p.push(dx * q - dz * h, y, dz * q + dx * h, dx * q + dz * h, y, dz * q - dx * h); nn.push(dx * .35, .92, dz * .35, dx * .35, .92, dz * .35); const l = .40 + .75 * v; cc.push(l, l, l, l, l, l); if (j < 2) ix.push(k + j * 2, k + j * 2 + 1, k + j * 2 + 3, k + j * 2, k + j * 2 + 3, k + j * 2 + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); g.setIndex(ix);
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .75, vertexColors: true, envMapIntensity: .8 });
  m.onBeforeCompile = s => { s.uniforms.tG = U.t; s.uniforms.uBl = U.blast; s.uniforms.uRg = U.ring; s.vertexShader = 'uniform float tG; uniform vec4 uBl; uniform vec2 uRg;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 q=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float k=position.y*position.y; transformed.x+=k*.16*(sin(tG*1.7+q.x*.6+q.z*.4)+.4*sin(tG*4.3+q.x*2.1)); transformed.z+=k*.08*sin(tG*2.3+q.z*.9);
    vec2 d=q.xz-uBl.xy; float l=length(d)+.001, f=uBl.z*exp(-l/uBl.w)*(.75+.25*sin(tG*23.+l*2.6+q.x))+uRg.y*1.6*exp(-abs(l-uRg.x)/2.2); vec2 dir=d/l; transformed.xz+=k*f*1.1*vec2(dot(dir,normalize(instanceMatrix[0].xz)),dot(dir,normalize(instanceMatrix[2].xz))); transformed.y-=k*min(f,1.2)*.42; }`); }; m.customProgramCacheKey = () => 'liftoff2-grass';
  const n = 12500, e = new T.InstancedMesh(g, m, n), O = new T.Object3D(), C = new T.Color(), Rg = rng(31); let i = 0;
  for (let k = 0; k < n * 14 && i < n; k++) { const near = Rg() < .62, a = Rg() * 6.283, d = near ? Math.sqrt(Rg()) * 22 : 8 + Rg() * 40, x = (near ? 3 : 0) + Math.cos(a) * d, z = (near ? 3 : -4) + Math.sin(a) * d; if (Math.abs(x) > 50 || z < -58 || z > 38) continue; const dz = Math.abs(z - trackZ(x)), onT = x > -19.5 && dz < 1.5; if (onT && !(dz < .32 && Rg() < .5)) continue; const pad = Math.hypot(x, z - .6); if (pad < 6 && Rg() < .55) continue; const tz = terr(x, z), fr = (tz / 13) % 1; if (tz > 0 && fr > .90) continue; if (x < -15 && x > -23 && z < -5.5 && z > -15) continue;
    const s = mix(.15, .40, Rg() ** 1.6) * (onT ? .55 : 1) * (pad < 8 ? .7 : 1); O.position.set(x, land(x, z) - GY - .015, z); O.rotation.set((Rg() - .5) * .2, Rg() * 6.283, (Rg() - .5) * .2); O.scale.set(s * 1.05, s, s * 1.05); O.updateMatrix(); e.setMatrixAt(i, O.matrix); const l = .72 + Rg() * .6, dry = Rg() < .20 ? 1 : 0; e.setColorAt(i++, C.setRGB(.13 * l * (dry ? 2.1 : 1), .17 * l * (dry ? 1.3 : 1), .045 * l * (dry ? 1.4 : 1))); }
  e.count = i; e.receiveShadow = true; e.castShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
// ---- far trees and the houses of the village on the shoulder: copies, no shadows
function farTrees(Lg) {
  const p = [], nn = [], col = [], ix = []; for (const [cx, cy, cz, rad, d] of [[0, .95, 0, 1, 1], [.62, .62, .3, .62, 0], [-.5, .7, -.42, .55, 0]]) { const g = new T.IcosahedronGeometry(1, d), P = g.attributes.position, k = p.length / 3; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = (.70 + .6 * noise(x * 2.3 + 5 + cx * 9, z * 2.3 + y * 1.7)) * rad, l = .42 + .58 * smooth(-.7, 1, y) * (.75 + .5 * noise(x * 4 + 2, z * 4 + y * 3)); p.push(cx + x * r, cy + y * .72 * r, cz + z * r); nn.push(x * .8, y * .8 + .45, z * .8); col.push(l, l, l); ix.push(k + i); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(ix);
  const R = rng(77), n = 2300, m = hazed(new T.MeshStandardMaterial({ roughness: .9, vertexColors: true }), 't'), e = new T.InstancedMesh(g, m, n), O = new T.Object3D(), C = new T.Color(); let i = 0;
  for (let k = 0; k < n * 30 && i < n; k++) { const a = R() * 6.283, d = 112 + R() ** 1.6 * 1500, x = Math.cos(a) * d, z = Math.sin(a) * d - 60; if (Math.abs(x) < 50 && z > -60 && z < 40) continue; const h = land(x, z); if (h > 300 || h < SEA + 20) continue; const e2 = 6, sl = Math.hypot(land(x + e2, z) - h, land(x, z + e2) - h) / e2; if (sl > .75) continue; const grove = noise(x * .012 + 4, z * .012) > .48; if (!grove && R() < .7) continue; if (Math.hypot(x - VIL[0], (z - VIL[1]) * 1.25) < 112) continue; const oli = grove && R() < .7, s = oli ? 1.9 + R() * 1.3 : 2.2 + R() * 2.6; O.position.set(x, h - GY - s * .1, z); O.rotation.set(0, R() * 6.28, 0); O.scale.set(s * (1 + R() * .4), s * (oli ? .85 : 1.1 + R() * .5), s * (1 + R() * .4)); O.updateMatrix(); e.setMatrixAt(i, O.matrix); const l = .7 + R() * .6; e.setColorAt(i++, oli ? C.setRGB(.165 * l, .20 * l, .135 * l) : C.setRGB(.075 * l, .13 * l, .05 * l)); }
  e.count = i; e.castShadow = e.receiveShadow = false; e.frustumCulled = false; Lg.add(e); return e;
}
// where the houses of the village on the shoulder stand: rows along the ridge, lanes between them, the square left free. [x, z, width, depth, height, turn, colour, old]
function rows() {
  const R = rng(9), L = [], TINT = [[.62, .56, .46], [.70, .66, .58], [.56, .48, .38], [.66, .50, .36], [.74, .72, .68], [.58, .36, .26]];
  for (let j = -3; j <= 3; j++) { const z0 = VIL[1] + j * ROW, half = 78 - Math.abs(j) * 9; let x = VIL[0] - half + R() * 6; while (x < VIL[0] + half) { const w = 6.5 + R() * 4.5, d = 7 + R() * 2.2, xc = x + w / 2, z = z0 + (R() - .5) * 1.2 + 3 * Math.sin(xc * .03 + j); x += w + (R() < .25 ? 2.5 + R() * 5 : .25); if (R() < .10 || Math.hypot(xc - SQ[0], z - SQ[1]) < 15.5 + d * .5) continue; const old = R() < .6; L.push([xc, z, w, d, old ? (R() < .3 ? 5.6 : 3.2) : (R() < .6 ? 5.9 : 8.6), (R() - .5) * .10, old ? TINT[R() * 3 | 0] : TINT[3 + (R() * 3 | 0)], old ? 1 : 0]); } }
  return L;
}
function houses(Lg, vil, U) {
  // one house: walls, a roof of two sides that stands over the walls, a chimney. Colour of each copy tints the walls; the roof keeps its red
  const b = new Build(); b.color(1, 1, 1).box(1, 1, 1, 0, .5, 0, 1).color(.72, .70, .68).box(.09, .34, .13, .28, 1.30, .12, 1); const rf = [.52, .24, .14];
  const g0 = b.geo(), p = Array.from(g0.attributes.position.array), nn = Array.from(g0.attributes.normal.array), cc = Array.from(g0.attributes.color.array), ix = Array.from(g0.index.array), tri = (P, n, c) => { const k = p.length / 3; for (const q of P) { p.push(...q); nn.push(...n); cc.push(...c); } ix.push(k, k + 1, k + 2); if (P.length > 3) ix.push(k, k + 2, k + 3); };
  tri([[-.56, .98, .58], [.56, .98, .58], [.56, 1.34, 0], [-.56, 1.34, 0]], [0, .84, .54], rf); tri([[.56, .98, -.58], [-.56, .98, -.58], [-.56, 1.34, 0], [.56, 1.34, 0]], [0, .84, -.54], rf); tri([[-.5, 1, .5], [-.5, 1.32, 0], [-.5, 1, -.5]], [-1, 0, 0], [1, 1, 1]); tri([[.5, 1, -.5], [.5, 1.32, 0], [.5, 1, .5]], [1, 0, 0], [1, 1, 1]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); g.setIndex(ix);
  const R = rng(19), L = rows(), TINT = [[.62, .56, .46], [.70, .66, .58], [.56, .48, .38], [.66, .50, .36], [.74, .72, .68]];
  for (const v of vil.slice(1, 9)) for (let k = 0; k < 14; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * v[2] * .5, x = v[0] + Math.cos(a) * d, z = v[1] + Math.sin(a) * d; L.push([x, z, 8 + R() * 4, 7 + R() * 3, R() < .5 ? 6 : 3.2, R() * 3, TINT[R() * TINT.length | 0], 1]); }
  const m = new T.MeshStandardMaterial({ roughness: .9, vertexColors: true });
  // walls of stone or plaster with windows and a door, tiles in rows: drawn in the house's own space, in metres
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vSc,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vNo=normal; vSc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vSc,vNo; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 q=vO*vSc; float hgt=vSc.y-.6, yy=q.y-.6, side=step(.5,abs(vNo.x)), u=mix(q.x,q.z,side), wl=mix(vSc.x,vSc.z,side), old=step(hgt,5.7)*step(.5,fract(vSc.x*7.31)), g=vn(vec2(u,yy)*7.)*.5+vn(vec2(u,yy)*23.)*.5;
      if(vO.y<1.001&&abs(vNo.y)<.5){ vec3 c=diffuseColor.rgb; vec2 st=vec2(u*2.2+floor(yy*4.2)*.4,yy*4.2), sf=fract(st); float jn=smoothstep(.0,.16,min(min(sf.x,1.-sf.x)*.5,min(sf.y,1.-sf.y))); c*=mix(.80+.40*g,(.55+.65*h21(floor(st)))*mix(.45,1.,jn),old); c*=.72+.28*smoothstep(0.,1.3,yy);
        float fl=2.9, fy=fract(yy/fl)*fl, cu=fract(u/2.7+.5)-.5, inw=step(abs(cu)*2.7,.42)*step(.95,fy)*step(fy,2.05)*step(abs(u),wl*.5-.7)*step(yy,hgt-.5); float dr=step(abs(u+wl*.18),.55)*step(yy,2.05)*step(.5,vNo.z); c=mix(c,vec3(.035,.04,.05),max(inw,dr)*.92); float fr=step(abs(cu)*2.7,.52)*step(.86,fy)*step(fy,2.14)*step(abs(u),wl*.5-.7)*step(yy,hgt-.5)*(1.-inw)*(1.-old); c=mix(c,vec3(.78,.77,.74),fr*.8); diffuseColor.rgb=c; }
      else if(vO.y>.97){ float rows=fract(length(vec2(q.y-vSc.y,abs(q.z)))*3.2), cols=fract(q.x*4.); diffuseColor.rgb*=(.70+.45*h21(floor(vec2(q.x*4.,length(vec2(q.y,q.z))*3.2))))*(.75+.25*smoothstep(.0,.25,rows))*(.8+.2*abs(cols-.5)*2.)*mix(1.,.72,smoothstep(.55,.80,vn(q.xz*.8+vSc.xz))); } }`); }; m.customProgramCacheKey = () => 'liftoff2-house'; hazed(m, 'h');
  const e = new T.InstancedMesh(g, m, L.length), O = new T.Object3D(), C = new T.Color();
  L.forEach(([x, z, w, d, h, ry, c], i) => { O.position.set(x, land(x, z) - GY - .6, z); O.rotation.set(0, ry, 0); O.scale.set(w, h + .6, d); O.updateMatrix(); e.setMatrixAt(i, O.matrix); e.setColorAt(i, C.setRGB(...c)); });
  e.castShadow = e.receiveShadow = false; e.frustumCulled = false; Lg.add(e);
  // everybody stands on the square and waves: a body, a head, two arms in the air
  { const b = new Build(); b.color(1, 1, 1).box(.40, .78, .24, 0, 1.12, 0, 1).color(.30, .30, .34).box(.36, .76, .22, 0, .38, 0, 1).color(.62, .44, .33).box(.20, .24, .21, 0, 1.64, 0, 1); for (const sd of [-1, 1]) b.color(1, 1, 1).box(.10, .52, .10, sd * .27, 1.66, 0, 1).color(.62, .44, .33).box(.09, .12, .09, sd * .27, 1.98, 0, 1);
    const pm = new T.MeshStandardMaterial({ roughness: .85, vertexColors: true }); pm.onBeforeCompile = s => { s.uniforms.tG = U.t; s.vertexShader = 'uniform float tG;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7, up=max(0.,position.y-1.40); transformed.x+=up*sin(tG*(5.+fract(ph)*3.)+ph)*.55*sign(position.x); transformed.y+=abs(sin(tG*3.+ph))*.05; }`); }; pm.customProgramCacheKey = () => 'liftoff2-folk';
    const n = 34, f = new T.InstancedMesh(b.geo(), pm, n), Rp = rng(5), CL = [[.70, .10, .08], [.85, .62, .10], [.78, .30, .08], [.82, .80, .76], [.12, .20, .42], [.16, .16, .18], [.20, .42, .25], [.55, .12, .30]];
    for (let i = 0; i < n; i++) { const a = Rp() * 6.283, d = 1.5 + Math.sqrt(Rp()) * 7.5, x = SQ[0] + Math.cos(a) * d, z = SQ[1] + Math.sin(a) * d * .8, k = i % 6 === 0 ? .68 : .92 + Rp() * .14; O.position.set(x, land(x, z) - GY, z); O.rotation.set(0, Math.PI + (Rp() - .5) * .8, 0); O.scale.set(k, k, k); O.updateMatrix(); f.setMatrixAt(i, O.matrix); f.setColorAt(i, C.setRGB(...CL[Rp() * CL.length | 0])); }
    f.castShadow = f.receiveShadow = false; f.frustumCulled = false; Lg.add(f); }
  return e;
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
  { const wx = -17.97, wz = -10.6, nx = .84, nz = .54, dx = .54, dz = -.84, y = Y(wx, wz), F = (s, t) => V(wx + nx * .95 * (1 - t) + nx * .03 + dx * s, y + 2.45 * t, wz + nz * .95 * (1 - t) + nz * .03 + dz * s); for (const s of [-.23, .23]) { wood(); b.tube([F(s, 0), F(s, 1.06)], .028, 5); } for (let i = 1; i < 8; i++) { wood(); b.tube([F(-.23, i * .125), F(.23, i * .125)], .018, 5); } }
  { const x = -13.2, z = 2.2, y = Y(x, z); b.color(.42, .40, .36).box(.34, .36, .30, x - .6, y + .16, z, 1).box(.30, .36, .34, x + .6, y + .16, z, 1); wood(); b.box(1.7, .05, .30, x, y + .37, z, 1); }
  const e = b.mesh(std({ roughness: .9 })); Lg.add(e); return e;
}
// ---- clouds to fly through, and dust: soft puffs that always face the camera, as copies
function sprites(parent, n, o = {}) {
  const g = new T.InstancedBufferGeometry(), base = new T.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aP = new Float32Array(n * 4), aQ = new Float32Array(n * 4); g.setAttribute('aP', new T.InstancedBufferAttribute(aP, 4)); g.setAttribute('aQ', new T.InstancedBufferAttribute(aQ, 4)); g.instanceCount = n;
  const U = { uZ: { value: 0 }, uK: { value: 0 }, uC: { value: new T.Vector3(1, 1, 1) }, uS: { value: new T.Vector3(.7, .7, .7) }, uWrap: { value: o.wrap ? 1 : 0 }, uP: { value: o.soft ?? .7 }, uHzC: HZ.c, uHzD: { value: o.haze ?? 0 }, map: { value: o.map || null }, uTex: { value: o.map ? 1 : 0 }, uNear: { value: o.near ?? 0 } };
  // the puff is drawn by numbers in the picture itself: a photograph of a puff, made this big, shows its squares
  const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aP,aQ; uniform float uZ,uWrap,uNear; varying vec2 vQ; varying float vA,vS,vD; void main(){ vec3 c=aP.xyz; float fade=aQ.z; if(uWrap>.5){ c.z=mod(aP.z+uZ,236.)-220.; fade=smoothstep(-220.,-150.,c.z)*(1.-smoothstep(-6.,12.,c.z)); } vec4 mv=modelViewMatrix*vec4(c,1.); float r=aQ.x, cs=cos(r), sn=sin(r); vec2 q=mat2(cs,sn,-sn,cs)*(position.xy*vec2(aP.w*aQ.y,aP.w)); mv.xy+=q; vQ=position.xy; vS=aQ.w; vD=-mv.z; vA=fade*(uWrap>.5?1.:smoothstep(max(aP.w*.12,uNear*.45),max(aP.w*.7,uNear),vD)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uK,uP,uHzD,uTex; uniform vec3 uC,uS,uHzC; uniform sampler2D map; varying vec2 vQ; varying float vA,vS,vD;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ if(uTex>.5){ float ti=floor(mod(vS,4.)); vec2 uv=vQ+.5; if(fract(vS)>.5) uv.x=1.-uv.x; vec4 t=texture2D(map,(clamp(uv,.01,.99)+vec2(mod(ti,2.),1.-floor(ti*.5)))*.5); float a=smoothstep(.04,.75,t.g)*uK*vA; if(a<.004) discard; gl_FragColor=vec4(mix(uC*mix(uS,vec3(1.),smoothstep(.12,.95,t.r)),uHzC,1.-exp(-vD*uHzD)),a); return; }
        vec2 p=vQ*2.; vec2 q=vQ*3.2+vS*17.3; float lump=vn(q*.9+2.)*.7+vn(q*2.1+7.)*.3; p*=vec2(1.,p.y<0.?1.55:1.)*(.78+.75*lump); float r2=dot(p,p); if(r2>1.) discard; float n=vn(q)*.55+vn(q*2.3+4.)*.30+vn(q*5.1+9.)*.15, body=pow(1.-r2,uP*2.), a=smoothstep(.10,.62,body*(.34+n))*min(1.,body*2.5)*uK*vA; if(a<.004) discard; float lit=smoothstep(.22,.85,n*.55+p.y*.50+.30); gl_FragColor=vec4(mix(uC*mix(uS,vec3(1.),lit),uHzC,1.-exp(-vD*uHzD)),a); }` });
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
  const U = { t: { value: 0 }, blast: { value: new T.Vector4(0, 3, 0, 7) }, burn: { value: 0 }, ring: { value: new T.Vector2(0, 0) } }, S2 = W.set2 = { G, L, U, GY };
  S2.field = field(L, U); const wd = wide(L); S2.wide = wd.mesh; S2.grass = grass(L, U); S2.trees = farTrees(L); S2.houses = houses(L, wd.vil, U); S2.things = things(L);
  // stones in the grass, and bigger ones at the foot of the slope
  const Y = (x, z) => land(x, z) - GY, keep = []; S2.Y = Y; { const fake = { add: o => { L.add(o); keep.push(o); } };
    stones(fake, W, { n: 420, seed: 12, size: [.025, .16], tint: [.34, .32, .28], H: Y, at: R => { const a = R() * 6.28, d = 3 + Math.sqrt(R()) * 34, x = Math.cos(a) * d, z = Math.sin(a) * d; return Math.abs(x) < 50 && z > -58 && z < 38 ? [x, z] : null; } });
    stones(fake, W, { n: 46, seed: 4, size: [.25, 1.25], tint: [.40, .385, .35], H: (x, z) => Y(x, z) - .05, at: R => { const x = (R() - .5) * 96, z = R() < .6 ? 15 + R() * 24 : -18 - R() * 40; return Math.abs(x) < 24 && z > -16 && z < 15 ? null : [x, z]; } }); keep[0].castShadow = false;
    // walls without mortar, stone by stone: the edge of the first terrace, and a low wall along the south side of the track (the banks further down are painted as walls, in field())
    const WL = [], zc = -(16 + 13 - .15), wz = x => zc + 4 * (fbm(x * .02 + 5, zc * .02 + 9, 3) - .5); for (let x = -36; x < 36; x += 6) WL.push([V(x, Y(x, wz(x) - .8), wz(x)), V(x + 6, Y(x + 6, wz(x + 6) - .8), wz(x + 6)), 1.78, -.10]);
    for (let x = 12; x < 44; x += 8) { WL.push([V(x, Y(x, trackZ(x) + 3.4), trackZ(x) + 3.4), V(x + 8, Y(x + 8, trackZ(x + 8) + 3.4), trackZ(x + 8) + 3.4), .62, -.05]); }
    const n0 = keep.length; drywall(fake, W, WL); keep.slice(n0 + 1).forEach(o => { o.castShadow = false; });
    // olive trees on the terraces and at the edge of the field
    const A = [], R = rng(318); for (let k = 0; k < 900 && A.length < 64; k++) { const x = (R() - .5) * 94, z = -(16 + R() * 92), tz = terr(x, z), fr = (tz / 13) % 1; if (tz < 2 || tz > 80 || fr > .70 || fr < .20) continue; if (A.some(q => Math.hypot(q[0] - x, q[2] - z) < 5.2)) continue; A.push([x, Y(x, z), z, 1.15 + R() * .5, R() * 6.28]); }
    for (const [x, z] of [[-26, 6], [-29, -4], [31, 9], [-9, 17], [12, 19], [34, -9], [-31, 15], [22, 17], [-36, -12]]) A.push([x, Y(x, z), z, 1.05 + R() * .4, R() * 6.28]);
    const H = rows(); for (let k = 0; k < 900 && A.length < 98; k++) { const a = R() * 6.283, d = 20 + R() * 95, x = VIL[0] + Math.cos(a) * d, z = VIL[1] + Math.sin(a) * d * .8; if (Math.hypot(x - SQ[0], z - SQ[1]) < 15 || H.some(q => Math.abs(q[0] - x) < q[2] * .5 + 2.2 && Math.abs(q[1] - z) < q[3] * .5 + 2.2) || A.some(q => Math.hypot(q[0] - x, q[2] - z) < 6)) continue; A.push([x, Y(x, z), z, .95 + R() * .5, R() * 6.28]); }
    const n1 = keep.length; olives(fake, W, K, { ...Q, leaves: 99 }, A); keep.slice(n1).forEach((o, i) => { if (i % 2 === 0) { o.castShadow = false; const q = o.geometry.attributes.position; for (let j = 0; j < q.count; j++) { const f = .56 + .44 * smooth(.5, 1.5, q.getY(j)); q.setX(j, q.getX(j) * f); q.setZ(j, q.getZ(j) * f); } q.needsUpdate = true; } else { const t = o.material.map; if (t) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1.5, 1.5); t.needsUpdate = true; } o.material.color.setRGB(1.02, 1.14, 1.24); o.material.emissive.setRGB(.020, .030, .022); o.material.alphaTest = .30; } }); S2.olive = A; }
  // a stone shed with round tiles, as the houses of the village are built (it goes into the builders of the place; adopt() moves them into the land)
  const before = new Set(scene.children); axxam(K, -19, Y(-19, -9), -9, 1.0, 5.2, 4.2, { floors: 1, door: 1, dish: 0 }); K.spot(0, 0, 0, 0); const hung = scene.children.filter(o => !before.has(o)); for (const o of hung) L.add(o);
  const done = K.done; K.done = (...a) => { const before2 = new Set(scene.children), w = done(...a); W.reflect = c => { lens(c); if (G.visible && S2.moving) renderer.shadowMap.needsUpdate = true; if (W.S?.gu) W.S.gu.useRef.value = 0; }; for (const o of scene.children.filter(o => !before2.has(o))) { L.add(o); if (o.material) hazed(o.material, 's'); } if (W.tiles) { const fake = { add: o => L.add(o) }; tilesDone(fake, W); } return w; };
  // small true things of the new look (clutter.js): crates of olives, sacks, wood, tracks
  try { clutter2('liftoff', { scene: L, W, Y, trackZ }); } catch (e) { console.warn('liftoff2: no small things', e); }
  // the exact shadow near the camera (look2-world.js) is made for a sun that stands still. Here the sun turns with the ship, and the shadow of the sun itself covers the whole field finely enough: the near one is switched off, which also makes the shadow of the ship softer
  // the camera of the game sees 400 m. The land is 7 km wide: while it is there, the camera sees further (main.js hands the camera to W.reflect for every picture; W.reflect is made when the place is closed, so it is replaced there. Nothing here is a mirror, so the second picture for the mirror is not drawn: that halves the triangles)
  const drop = W.S?.drop?.bind(W.S); let cam = null, n0 = 0, f0 = 0; const lens = c => { const L2 = scene.userData.look2; if (L2 && L2.near && !S2.soft) { S2.soft = 1; L2.q = { ...(L2.q || {}), near: false }; L2.near.light.castShadow = false; } if (c && !cam) { cam = c; n0 = c.near; f0 = c.far; } if (!cam) return; const wide = G.visible && G.parent, n = wide ? .4 : n0, f = wide ? 9600 : f0; if (cam.far !== f || cam.near !== n) { cam.near = n; cam.far = f; cam.updateProjectionMatrix(); } };
    if (W.S) W.S.drop = () => { G.removeFromParent(); lens(); drop?.(); };
  // the sun must reach the whole field
  // a small shadow picture on purpose: over this wide field its points are 9 cm, and the edge of every shadow gets soft
  { const c = W.sun.shadow.camera, z = 46; Object.assign(c, { left: -z, right: z, top: z, bottom: -z, near: 70, far: 225 }); c.updateProjectionMatrix(); W.sun.position.copy(SUN).multiplyScalar(150); const ms = Math.min(1024, W.sun.shadow.mapSize.x); W.sun.shadow.mapSize.set(ms, ms); }
  // the light of the engine on the ground
  // the white inside a cloud: soft streaks that come at the ship
  S2.cloud = sprites(scene, 44, { wrap: 1, order: 4, soft: .9 }); { const R = rng(90), c = S2.cloud; for (let i = 0; i < 44; i++) { c.aP.set([(R() - .5) * 110, (R() - .5) * 60 - 6, -R() * 236, 30 + R() * 40], i * 4); c.aQ.set([(R() - .5) * .3, 2.2 + R() * 1.4, 1, R() * 40], i * 4); } c.U.uC.value.set(1.45, 1.47, 1.52); c.U.uS.value.set(.70, .76, .88); }
  // real clouds over the land, cut out of a photographed sky (tools/make/cloud-cuts.py): a layer to rise through, a few towers, thin ones high up. From the field one does not see them: there the photographed sky does the work
  { const ct = await new Promise(ok => new T.TextureLoader().load('data/clouds-liftoff.jpg', ok, undefined, () => ok(null))); if (ct) { ct.colorSpace = T.NoColorSpace; ct.generateMipmaps = true; ct.minFilter = T.LinearMipmapLinearFilter; ct.needsUpdate = true; }
    const n = 170, c = S2.deck = sprites(L, n, { order: 2, soft: .62, haze: .00007, map: ct }), R = rng(451), ASP = [1.3, 1.9, 2.0, 2.9]; let i = 0;
    const put = (x, y, z, w, tile, fl) => { if (i >= n) return; c.aP.set([x, y - GY, z, w / ASP[tile]], i * 4); c.aQ.set([(R() - .5) * .10, ASP[tile], 1, tile + (fl ? .75 : .25)], i * 4); i++; };
    for (let k = 0; k < 56 && i < n; k++) { const kind = k < 5 ? 2 : k % 5 === 0 ? 1 : 0, a = R() * 6.283, d = (kind === 2 ? 1700 : 240) + Math.sqrt(R()) * 3900, x = Math.cos(a) * d, z = Math.sin(a) * d - 500, w = kind === 2 ? 1000 + R() * 600 : kind === 1 ? 600 + R() * 600 : 240 + R() ** 2 * 620, y = kind === 1 ? 1030 + R() * 110 : 585 + R() * 110 + w * .10;
      if (kind === 1) { put(x, y, z, w, 1, R() < .5); continue; }
      // a body, lumps in front and behind, and for a tower more lumps on top of each other
      put(x, y, z, w, R() < .5 ? 0 : 2, R() < .5); put(x + w * .34, y - w * .05, z + w * .22, w * .72, 2, R() < .5); put(x - w * .30, y - w * .03, z - w * .25, w * .66, 3, R() < .5); if (kind === 2) { put(x + w * .05, y + w * .30, z - w * .05, w * .75, 0, R() < .5); put(x - w * .08, y + w * .58, z + w * .08, w * .52, 0, R() < .5); } }
    c.g.instanceCount = i; c.U.uC.value.set(1.55, 1.56, 1.60); c.U.uS.value.set(.34, .40, .55); c.mesh.visible = false; S2.cloud.mesh.visible = false; }
  // dust: one ring that runs over the field at the start, a little under the engine before it, and the smoke of one chimney in the village
  S2.dust = sprites(L, 72, { order: 5, soft: 1.6, near: 12 }); S2.dust.U.uC.value.set(1.7, 1.55, 1.3); S2.dust.U.uS.value.set(.80, .78, .78); S2.dust.seed = Array.from({ length: 72 }, (_, i) => { const R = rng(i * 7 + 3); return [R(), R(), R(), R()]; });
  { const H = rows().map(q => [Math.abs(Math.hypot(q[0] - SQ[0], q[1] - SQ[1]) - 16), q]).sort((a, b) => a[0] - b[0])[0][1]; S2.chimney = [H[0] + .28 * H[2], Y(H[0], H[1]) + H[4] * 1.42, H[1] + .12 * H[3]]; }
  // the beam of the engine: a white core that is soft at its edge, blue round it, and it flickers
  { const f = W.fire, fm = new T.ShaderMaterial({ uniforms: { tG: U.t, uOn: U.burn }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: `varying vec3 vN,vE; varying vec2 vU; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vE=-mv.xyz; vU=uv; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float tG,uOn; varying vec3 vN,vE; varying vec2 vU; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ float f=abs(dot(normalize(vN),normalize(vE))), v=vU.y, fl=.75+.5*vn(vec2(v*7.-tG*16.,vU.x*5.)), core=pow(f,3.2), len=pow(1.-v,1.4)*smoothstep(0.,.04,v); vec3 c=vec3(1.9,2.1,2.6)*core*fl+vec3(.16,.42,1.6)*pow(f,.9)*(1.-core*.6)*(.7+.6*fl); float dia=.5+.5*sin(v*34.-tG*3.)*smoothstep(.5,.0,v); gl_FragColor=vec4(c*len*(.55+.45*uOn)*(.85+.3*dia)*smoothstep(.0,.35,f),1.); }` });
    fm.userData.old = f.material; f.material = fm; }
  S2.sky = await dome(scene, W, SUN);
  const P0 = -Math.acos(6371 / 6371.4) * .80 + .10 * Math.exp(-.4 / 3) + .06, sunNow = V();
  // ==== called by liftoff.js when the story begins, after its own step is in the list: this step runs after it, every picture
  S2.begin = (s, { U: E, SUN: SN, END }) => {
    let zc = 0, t0 = -1, bl = .22; W.sun.shadow.autoUpdate = true;
    W.up.push((time, dt) => { dt = Math.min(dt, .05); const t = s.t, k = smooth(0, 13, t), drop = 40 * k + 150 * k * k + 900 * smooth(4, 13, t) ** 2, zoff = 40 * k + 170 * k * k;
      // the ship never goes into the ground
      { const lo = -.18 - drop; if (s.y < lo) { s.y = lo; if (s.vy < 0) s.vy = 0; } if (W.ship.position.y < lo) W.ship.position.y = lo; }
      // level on the field, and the nose comes up in the first seconds
      const lv = 1 - smooth(.3, 5.5, t); E.pitch.value -= P0 * lv; W.ship.rotation.x -= P0 * lv;
      const on = t < 13.4; G.visible = on; S2.moving = s.on; W.hills.visible = false; G.rotation.set(-E.pitch.value, -E.yaw.value, 0, 'XYZ'); L.position.set(0, -drop, zoff); U.t.value = time;
      // the photographed sky turns with the land and thins out with the air
      if (S2.sky) { const f = 1 - smooth(2.4, 6.4, s.h); S2.sky.mesh.visible = f > .003; S2.sky.U.fade.value = f; S2.sky.mesh.rotation.copy(G.rotation); }
      HZ.d.value = .00011 * (1 + .5 * smooth(2, 9, t)) + .0012 * smooth(12.4, 13.4, t) ** 2;
      // the sun, as liftoff.js sets it, with the new pitch
      { const c = Math.cos(E.pitch.value), z = Math.sin(E.pitch.value), a = Math.cos(E.yaw.value), b = Math.sin(E.yaw.value), X = a * SN.x - b * SN.z, Z = b * SN.x + a * SN.z; sunNow.set(X, c * SN.y + z * Z, -z * SN.y + c * Z).normalize(); W.sun.position.copy(sunNow).multiplyScalar(150); }
      // the clouds over the land come in as the ship climbs. Inside the layer: white, and streaks that come at the ship; then, all at once, blue
      { const cl = Math.max(smooth(9.45, 9.85, t) * (1 - smooth(10.45, 10.62, t)), .55 * smooth(12.7, 13.3, t) * (1 - smooth(13.8, 16, t))), v = 70 + 90 * smooth(6, 12, t); zc += v * dt; S2.cloud.U.uZ.value = zc; S2.cloud.U.uK.value = cl * .62; S2.cloud.mesh.visible = cl > .003; S2.deck.U.uK.value = smooth(20, 230, drop) * (1 - .6 * smooth(12.6, 13.4, t)); S2.deck.mesh.visible = drop > 20; }
      // the blast: grass lies down, a ring of dust runs over the field, the engine lights the ground
      if (s.on && t0 < 0) t0 = time; const age = t0 < 0 ? -1 : time - t0, near = Math.exp(-drop / 16), want = s.on ? (.55 + 1.5 * smooth(0, 1.2, age)) * near : .22; bl += (want - bl) * Math.min(1, dt * 3);
      U.blast.value.set(W.ship.position.x, 3.6 - zoff, bl, 6 + 9 * smooth(0, 3, age) * near + 2);
      U.burn.value = s.on ? smooth(0, .8, age) : 0; { const life = clamp(age / 3.3); U.ring.value.set(3 + 31 * (1 - (1 - life) ** 2.4), age < 0 ? 0 : smooth(0, .08, life) * (1 - smooth(.45, 1, life)) * near); }
      { const D = S2.dust, n = D.seed.length, cx = W.ship.position.x; let any = 0; for (let i = 0; i < n; i++) { const q = D.seed[i], kind = i < 48 ? 0 : i < 62 ? 1 : 2, o = i * 4; let x, y, z, sz, al, life;
          if (kind === 0) { life = clamp(age / 3.3); const a = (i + q[0] * .7) / 48 * 6.283, r = 3 + 31 * (1 - (1 - life) ** 2.4) - q[3] * 1.5; x = cx + Math.cos(a) * r; z = 3.4 + Math.sin(a) * r; y = .25 + .7 * life * (.5 + q[2]); sz = 1.5 + 2.6 * life; al = age < 0 ? 0 : smooth(0, .10, life) * (1 - smooth(.25, 1, life)) * .16 * near; }
          else if (kind === 1) { life = (time * (.22 + q[1] * .2) + q[2]) % 1; const a = q[0] * 6.283, r = 1.0 + 3.0 * life + q[3]; x = cx + Math.cos(a) * r; z = 5.6 + Math.sin(a) * r * .8; y = .3 + .8 * life; sz = 1.4 + 1.8 * life; al = smooth(0, .2, life) * (1 - smooth(.5, 1, life)) * (s.on ? .13 : .07) * near; }
          else { life = (time * .07 + q[2] + (i - 62) / 10) % 1; x = S2.chimney[0] + life * (9 + 4 * q[0]) + Math.sin(life * 5 + q[1] * 6) * .8; z = S2.chimney[2] + life * 3 * (q[3] - .5); y = life * 14; sz = 1.2 + 9 * life; al = smooth(0, .08, life) * (1 - smooth(.3, 1, life)) * .5; D.aP[o] = x; D.aP[o + 1] = S2.chimney[1] + y; }
          if (kind < 2) { D.aP[o] = x; D.aP[o + 1] = land(clamp(x, -50, 50), clamp(z, -60, 40)) - GY + y; } D.aP[o + 2] = z; D.aP[o + 3] = sz; D.aQ[o] = q[0] * 6 + life * (q[1] - .5) * 2; D.aQ[o + 1] = kind === 0 ? 1.5 : 1.2; D.aQ[o + 2] = al; D.aQ[o + 3] = i * 1.37; if (al > .003) any = 1; }
        D.g.attributes.aP.needsUpdate = D.g.attributes.aQ.needsUpdate = true; D.U.uK.value = 1; D.mesh.visible = !!any && on; } });
  };
  return S2;
}
