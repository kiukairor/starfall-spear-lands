// La Réunion, the new set. Only loaded with the new look (look2For('reunion')); with the old look nothing of this file runs.
// reunion.js builds the old place as always, says mark2('name') after each of its parts, and calls build() at its end. build() takes away the old pieces it replaces and puts the new ones there.
// Nothing here changes where one walks: the near ground keeps its shape (only its surface is new), W.height is the old one, and everything new is far away, flat on the ground, or in W.soft.
// New: the wide land (two walls of rock beside the field of lava, capes that fall into the sea, the volcano behind), the beach (dull dry sand, a dark wet band, a mirror where the water has just been),
// the sea of water2.js, light of the lava on the ground around it, and room: far palms and the rocks in the lava as copies with few triangles, small things not drawn in the mirror picture.
import * as T from './lib/three.module.min.js';
import { V, mix, smooth, noise, rng, Build, canvas, pic } from './kit.js';
import { GROUND } from './nature.js';
import { water2, SWASH } from './water2.js';
import { clutter2 } from './clutter.js';
export const LEVEL = -.45;
// reunion.js calls the answer of marks() after each part: M[name] is the list of things that part has put into the scene
export function marks(scene) { let n = scene.children.length; const M = {}, f = k => { M[k] = scene.children.slice(n); n = scene.children.length; }; f.M = M; return f; }
const N2 = 'float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float f2(vec2 p){ return n2(p)*.5+n2(p*2.1+3.)*.25+n2(p*4.3+7.)*.125+n2(p*8.7)*.0625; }';
// the rivers of fire on the mountain: the same lines as in the old place, so that they come down where they always did
const RIVERS = 'float rvL(vec2 w){ float cx=20.+8.*sin(w.y*.03)+3.*sin(w.y*.11); float L=1e3; for(int i=0;i<3;i++){ float f=float(i); float c=cx+(f-1.)*mix(15.,2.,smoothstep(-90.,-220.,w.y))*(.6+.4*sin(w.y*.05+f*2.))+2.4*(n2(vec2(w.y*.16,f*9.))-.5)*2.; float wd=mix(2.6,1.0,smoothstep(-60.,-230.,w.y))*(.6+.7*n2(vec2(w.y*.1,f*5.))); L=min(L,abs(w.x-c)/wd); } return L; } vec3 rvE(vec2 w,float L,float tt){ float fl=n2(vec2(w.x*.7,w.y*.25+tt*.35)); return mix(vec3(1.4,.16,.02),vec3(3.6,1.25,.20),smoothstep(.35,.75,fl))*smoothstep(1.,.45,L)*(.55+.6*fl); }';
// ---- the wide land. Near the way it is the old ground H; far away: the old mountain, and beside the field of lava two high shelves of old rock with broken edges, that run out into the sea as capes
export function wide({ H }) {
  const ridge = (x, z) => 1 - Math.abs(2 * noise(x, z) - 1),
    xL = z => -27 + .05 * (z + 60) + 9 * (noise(z * .045, 3.1) - .5) + 3.4 * (noise(z * .19, 7.7) - .5), xR = z => 86 - .06 * (z + 60) + 11 * (noise(z * .04, 11.3) - .5) + 3.4 * (noise(z * .2, 5.2) - .5),
    zF = x => -53 + 9 * (noise(x * .04, 9.3) - .5) + 3.4 * (noise(x * .17, 2.1) - .5) + 104 * smooth(-96, -150, x) + 100 * smooth(138, 190, x),
    M0 = (x, z) => { const d = Math.hypot((x - 10) * .72, z + 236), n = noise(x * .035, z * .035) * 12 + noise(x * .11, z * .11) * 3.4; return 9 + 92 * Math.pow(Math.max(0, 1 - d / 205), 1.7) * (1 - .10 * smooth(14, 0, d)) + n * smooth(-46, -90, z) - 8 * smooth(-60, -44, z) - 3.5 * Math.exp(-(((x - 20 - 8 * Math.sin(z * .03)) / 9) ** 2)); };
  return (x, z) => { const base = z > -46 ? H(x, z) : M0(x, z) + 4.5 * ridge(x * .05, z * .05) * smooth(-80, -130, z), top = 31 + 13 * noise(x * .018, z * .018 + 5) + 7 * ridge(x * .045, z * .045) + .09 * Math.max(0, -z - 60) - 9 * smooth(20, 52, z),
    q = Math.min(Math.max(xL(z) - x, x - xR(z)), zF(x) - z) + 3 * (noise(x * .3, z * .3) - .5) + 7 * (noise(x * .11 + 3, z * .11) - .5), ms = .55 * smooth(-4, 1.5, q) + .45 * smooth(3.5, 9 + 5 * noise(x * .07, z * .07 + 9), q), mw = smooth(-26, 6, q); return [base + (Math.max(top, base + 3) - base) * (.86 * ms + .14 * mw * mw), ms]; };
}
const steps = (a, b, f) => { const r = []; for (let x = a; x < b; x += f(x)) r.push(x); r.push(b); return r; };
const grid = (xs, zs, f) => { const p = [], k = [], ix = [], nx = xs.length; zs.forEach((z, j) => xs.forEach((x, i) => { const [y, m] = f(x, z); p.push(x, y, z); k.push(m); if (i && j) { const a = (j - 1) * nx + i - 1, d = a + nx; ix.push(a, d, d + 1, a, d + 1, a + 1); } })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(k, 1)); g.setIndex(ix); g.computeVertexNormals(); return g; };
// the surface of the far land: forest on what is flat, rock in layers on what is steep, black young lava between the two walls, bare rock high on the mountain
function hillMat(W) { const m = new T.MeshStandardMaterial({ roughness: .95 }), U = { value: 0 }; W.up.push(t => { U.value = t; });
  m.onBeforeCompile = s => { s.uniforms.tt = U; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying vec3 vW,vNw; varying float vK;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vNw=normal; vK=aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNw; varying float vK; uniform float tt; ${N2} ${RIVERS} vec3 em; vec3 gB;`).replace('#include <map_fragment>', `vec2 w=vW.xz; float a=f2(w*.05),b=f2(w*.35),c=f2(w*1.7); float up=normalize(vNw).y;
      float cr=n2(w*.55)*.6+n2(w*1.3+7.)*.4, crx=n2(w*.55+vec2(.25,0.))*.6+n2(w*1.3+7.+vec2(.6,0.))*.4, crz=n2(w*.55+vec2(0.,.25))*.6+n2(w*1.3+7.+vec2(0.,.6))*.4;
      vec3 gr=mix(vec3(.014,.040,.010),vec3(.070,.120,.028),smoothstep(.25,.80,cr))*(.65+.7*a); gr=mix(gr,vec3(.105,.135,.036),smoothstep(.56,.74,f2(w*.021+3.))*.55);
      float ly=vW.y*.85+f2(w*.06)*9.+n2(w*.5)*1.3; float band=n2(vec2(ly,1.7)), bandu=n2(vec2(ly+.35,1.7)), fine=n2(vec2(ly*3.7,9.1));
      vec3 rk=mix(vec3(.028,.025,.027),vec3(.110,.084,.068),band*band)*(.60+.5*fine)*(.70+.6*c); rk*=1.-.50*smoothstep(.45,.75,n2(vec2(w.x*.45+w.y*.33,vW.y*.04)));
      float steep=smoothstep(.86,.62,up); float veg=smoothstep(.44,.70,n2(vec2(w.x*.22+w.y*.17,vW.y*.30))*.55+f2(w*.12+5.)*.55+.45*(up-.35));
      vec3 al=mix(gr,mix(rk,gr*.72,veg*.85),steep);
      vec3 lv=mix(vec3(.020,.018,.020),vec3(.062,.047,.040),b)*(.65+.7*c); lv=mix(lv,gr*.75,smoothstep(.50,.72,f2(w*.09+11.))*.6);
      float out2=smoothstep(.02,.40,vK); al=mix(lv,al,out2);
      float hh=smoothstep(30.,58.,vW.y+a*26.)*(1.-out2); al=mix(al,mix(vec3(.050,.042,.042),vec3(.125,.086,.068),b)*(.7+.5*band),hh);
      float L=rvL(w); al=mix(al,vec3(.030,.026,.028),smoothstep(5.5,2.0,L)*(1.-out2)); em=rvE(w,L,tt)*smoothstep(-24.,-44.,w.y)*(1.-out2);
      gB=vec3(cr-crx,0.,cr-crz)*2.6*(1.-steep)*(1.-hh)+vec3(0.,(band-bandu)*1.6,0.)*steep; diffuseColor.rgb=al;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gB,0.)).xyz);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;'); };
  m.customProgramCacheKey = () => 'reunion2-hill'; return m; }
// the surface of the near ground. Grass, road, yard and the old flow are where they were. New: the beach in three bands (a mirror where the water comes back every few seconds, dark wet sand above it, dull dry sand with wind ripples and a line of sea-wrack), green grains in the black sand, and the light of the lava on the ground beside it
function sandMat(W, gu, GT, sea, { F0, F1 }) { const m = new T.MeshStandardMaterial({ roughness: .95 });
  m.onBeforeCompile = s => { GROUND.set(s, GT); Object.assign(s.uniforms, { uT: sea.t, uWl: { value: sea.level }, tRef: gu.tRef, tm: gu.tm, useRef: gu.useRef }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uT,uWl,useRef; uniform sampler2D tRef; uniform mat4 tm; ${N2} ${RIVERS} ${SWASH} float fR; float fFilm; vec3 emG; ${GROUND.head}`).replace('#include <map_fragment>', `vec2 w=vW.xz; float a=f2(w*.6),b=f2(w*3.),c=n2(w*30.)*.35+n2(w*73.)*.35+n2(w*171.)*.3;
      float isS=smoothstep(5.4,8.2,w.y+a*2.); float qH=vW.y-uWl, qNow=qH-w2sw(w.x,uT);
      float qFilm=smoothstep(.20+.06*a,.03,qH)*isS, qDamp=smoothstep(.72+.35*a,.22,qH)*isS, qJust=smoothstep(.10,0.,qNow)*isS;
      vec3 sand=mix(vec3(.034,.033,.038),vec3(.105,.098,.098),c)*(.70+.65*b); float peb=smoothstep(.70,.80,n2(w*15.))*smoothstep(.45,.65,f2(w*.9+4.)); sand=mix(sand,vec3(.135,.128,.125)*(.6+.6*c),peb*.6);
      float qOl=smoothstep(.88,.96,n2(w*230.))*smoothstep(.35,.60,n2(w*9.+3.)); sand=mix(sand,vec3(.20,.22,.07),qOl*.55);
      float qRp=sin((w.y+w.x*.22+f2(w*.3)*4.)*8.5)*(1.-qDamp)*smoothstep(.30,.60,f2(w*.25+2.)); sand*=1.+.14*qRp;
      float qWr=smoothstep(.13,0.,abs(qH-.76-.16*a))*smoothstep(.45,.70,n2(w*vec2(7.,24.)))*isS; sand=mix(sand,vec3(.105,.080,.050)*(.6+.8*c),qWr*.85);
      sand*=1.-.60*qDamp; sand*=1.-.25*qJust;
      vec3 gr=mix(vec3(.060,.110,.022),vec3(.170,.210,.050),a)*(.55+.9*n2(w*vec2(44.,38.))); gr=mix(gr,vec3(.105,.072,.046)*(.6+.8*c),smoothstep(.60,.74,f2(w*.35+5.))*.55);
      vec3 rock=vec3(.055,.050,.052)*(.5+1.1*b); vec3 al=gr; al=mix(al,rock,smoothstep(.50,.62,a)*.75); al=mix(al,sand,isS);
      fR=.95; fR=mix(fR,.50,qDamp); fR=mix(fR,.07,max(qFilm*.9,qJust)); fR=mix(fR,.30,qOl*(1.-qDamp)*isS); float wet=max(qDamp*.5,qFilm); fFilm=max(qFilm,qJust);
      float rd=smoothstep(2.7,2.45,abs(w.y+1.6+.6*sin(w.x*.07)))*step(-90.,w.x); float ln=smoothstep(.09,.06,abs(w.y+1.6+.6*sin(w.x*.07)))*step(fract(w.x/4.6),.42); float ed=smoothstep(.10,.07,abs(abs(w.y+1.6+.6*sin(w.x*.07))-2.25)); vec3 as=vec3(.105,.104,.108)*(.8+.4*c); as=mix(as,vec3(.62,.60,.55),max(ln,ed)*(.6+.4*b)); rd*=smoothstep(34.6,34.0,w.x+b*.5); al=mix(al,as,rd); float gd=smoothstep(5.6,4.4,length((w-vec2(43.6,-.6))*vec2(.62,1.25)))*smoothstep(.30,.42,a+.1); al=mix(al,vec3(.115,.060,.036)*(.6+.8*b),gd*.85); float pa=smoothstep(1.0,.6,abs(w.y+1.2+(w.x-36.)*.10))*smoothstep(35.,36.,w.x)*smoothstep(43.8,42.8,w.x); al=mix(al,vec3(.23,.185,.140)*(.7+.5*b),pa*.9); float fl=smoothstep(5.2,6.6,w.x)*smoothstep(34.8,33.4,w.x)*smoothstep(-200.,-10.,w.y+100.); float cr=f2(w*1.3+9.); al=mix(al,vec3(.028,.026,.028)*(.6+1.2*cr),fl); fR=mix(fR,.55,max(rd,fl)*.8); { vec3 S1=texture2D(gSc,w*.42).rgb,S2=texture2D(gSc,w*1.7+.3).rgb,K1=texture2D(gRc,w*.30).rgb; float sl=dot(S1,vec3(.33))*.6+dot(S2,vec3(.33))*.4,kl=dot(K1,vec3(.33)); float isF=fl; float isR=clamp(smoothstep(.50,.62,a)*.75*(1.-isS)+isF,0.,1.); al*=mix(1.,.35+1.9*sl,max(isS,.5)*(1.-isR)); al*=mix(1.,.25+2.6*kl,isR); vec2 n1=texture2D(gSn,w*.42).xy*2.-1.,n3=texture2D(gSn,w*1.7+.3).xy*2.-1.,n4=texture2D(gRn,w*.30).xy*2.-1.; float nr=1.-.8*rd; gNn.xy=(mix((n1*.55+n3*.35),n4*1.15,isR))*nr*(1.-.75*wet)+vec2(.05,.22)*cos((w.y+w.x*.22+f2(w*.3)*4.)*8.5)*(1.-qDamp)*smoothstep(.30,.60,f2(w*.25+2.))*isS*(1.-isR); }
      float lx=max(max(${F0.toFixed(1)}-w.x,w.x-${F1.toFixed(1)}),0.); float lz=smoothstep(15.,8.,w.y)*smoothstep(-46.,-30.,w.y); al*=1.-.45*exp(-lx*.9)*lz*(1.-fl);
      emG=al*vec3(3.0,.50,.04)*exp(-lx*.55)*lz*step(.001,lx)*(.75+.5*n2(vec2(w.y*.7+uT*.5,uT*.9)));
      { float L=rvL(w), rv=smoothstep(-43.,-52.,w.y)*fl; al=mix(al,vec3(.030,.026,.028),smoothstep(5.5,2.0,L)*rv); emG+=rvE(w,L,uT)*rv; }
      diffuseColor.rgb=al;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GROUND.normal).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emG;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nif(useRef>.5&&fFilm>.01){ vec4 rc=tm*vec4(vW.x,0.,vW.z,1.); vec2 ru=rc.xy/rc.w+gNn.xy*.03; vec3 rf=textureLod(tRef,clamp(ru,.002,.998),1.+3.*(1.-fFilm)).rgb; radiance=mix(radiance,min(rf,vec3(9.)),fFilm*.92); }'); };
  m.customProgramCacheKey = () => 'reunion2-sand'; return m; }
// the same shape with fewer triangles: of every sheet it was built from, only every du-th and dv-th line is kept. parts: [first point, nu, nv, du, dv, turned]
const thin = (geo, parts, count) => { if (!geo.index || geo.attributes.position.count !== count) return null; const ix = []; for (const [b, nu, nv, du, dv, flip] of parts) for (let j = 0; j < nv; j += dv) for (let i = 0; i < nu; i += du) { const j2 = Math.min(nv, j + dv), i2 = Math.min(nu, i + du), q = [b + j * (nu + 1) + i, b + j * (nu + 1) + i2, b + j2 * (nu + 1) + i2, b + j2 * (nu + 1) + i]; if (flip) q.reverse(); ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); } const g = geo.clone(); g.setIndex(ix); return g; };
export async function build(K, scene, W, Q, o, M) {
  const { H, SUN, shore, F0, F1 } = o, gu = K.S.gu, out = e => { scene.remove(e); const i = W.hide.indexOf(e); if (i >= 0) W.hide.splice(i, 1); }, tell = W.set2 = { tris: {} };
  // ---- the wide land instead of the old mountain
  const hf = wide(o), hm = hillMat(W), far = []; { const old = M.mountain.find(e => e.isMesh && e.geometry?.type === 'PlaneGeometry'); if (old) out(old);
    const zs = steps(-50, 64, () => 2.4); for (const g of [grid(steps(-250, 270, x => 2.1 + 6.5 * smooth(70, 190, Math.abs(x - 28))), steps(-290, -46, z => 1.9 + 6.5 * smooth(-95, -230, z)), hf), grid(steps(-250, -88, x => 2.4 + 5 * smooth(-110, -220, x)), zs, hf), grid(steps(128, 270, x => 2.4 + 5 * smooth(150, 250, x)), zs, hf)]) { const e = new T.Mesh(g, hm); e.receiveShadow = true; e.userData.look2 = 1; scene.add(e); W.soft.push(e); far.push(e); } }
  // ---- the sea
  for (const e of M.sea) out(e);
  const sea = W.sea2 = water2(scene, W, { gu, level: LEVEL, bed: (x, z) => hf(x, z)[0] - Math.max(0, z - (shore(x) + 3)) * .12, box: [-270, 290, -2, 78], res: 384, dmax: 7, at: [8, 14.6], size: [760, 300], span: [0, 300], to: [0, -1], sun: SUN, sunC: [1, .86, .64], deep: [.006, .050, .105], shallow: [.022, .150, .165], bedC: [.020, .020, .022], k: 1 });
  // ---- the near ground: the same shape, a new surface
  { const e = M.land.find(q => q.isMesh); if (e) { const GT = await GROUND.load(); e.material = sandMat(W, gu, GT, sea, o); } }
  // ---- room. The rocks at the banks of the lava: the same rocks with an eighth of the triangles. Far palms: a fifth. Grass, pebbles, bushes and the rocks in the lava are not drawn a second time for the mirror picture
  for (const e of M.lava) if (e.isInstancedMesh) { const g = thin(e.geometry, [[0, 68, 16, 4, 2, true]], 69 * 17); if (g) e.geometry = g; W.hide.push(e); } else if (e.isMesh && e.castShadow) W.hide.push(e);
  for (const e of M.grass) if (e.isMesh) W.hide.push(e);
  { const m4 = new T.Matrix4(), p = V(), near = q => q.x > -34 && q.x < 60 && q.z > -26; let nFar = 0;
    for (const e of M.plants) { if (!e.isInstancedMesh) continue; e.geometry.computeBoundingBox(); const bb = e.geometry.boundingBox; if (bb.max.y < 5.5) { if (bb.max.y < 2.2) W.hide.push(e); continue; }
      const trunk = bb.min.y < 1, g = trunk ? thin(e.geometry, [[0, 12, 66, 2, 6, false], ...[0, 1, 2, 3, 4].map(k => [871 + 117 * k, 12, 8, 3, 2, true])], 1456) : thin(e.geometry, Array.from({ length: 17 }, (_, k) => [33 * k, 2, 10, 1, 2, false]), 561); if (!g) continue;
      const A = [], B = []; for (let i = 0; i < e.count; i++) { e.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); (near(p) ? A : B).push(m4.clone()); } A.forEach((q, i) => e.setMatrixAt(i, q)); e.count = A.length; e.instanceMatrix.needsUpdate = true; if (!B.length) continue;
      const f = new T.InstancedMesh(g, e.material, B.length); B.forEach((q, i) => f.setMatrixAt(i, q)); f.receiveShadow = true; f.frustumCulled = false; f.userData.look2 = 1; scene.add(f); W.soft.push(f); W.hide.push(f); nFar += B.length; } tell.farPalms = nFar / 2; }
  // ---- the lava lights what is around it a little more
  if (W.glows) { for (const l of W.glows) l.distance = 19; W.up.push(() => { for (const l of W.glows) l.intensity *= 1.7; }); }
  W.H2 = (x, z) => hf(x, z)[0];
  W.S = K.S; clutter2('reunion', { scene, W, H, o });
}
