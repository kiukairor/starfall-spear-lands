// La Réunion, the new set. Only loaded with the new look (look2For('reunion')); with the old look nothing of this file runs.
// reunion.js builds the old place as always, says mark2('name') after each of its parts, and calls build() at its end. build() takes away the old pieces it replaces and puts the new ones there.
// Nothing here changes where one walks: the near ground keeps its shape (only its surface is new), W.height is the old one, and everything new is far away, flat on the ground, or in W.soft.
// New: the wide land (two walls of rock beside the field of lava, capes that fall into the sea, the volcano behind), the beach (dull dry sand, a dark wet band, a mirror where the water has just been),
// the sea of water2.js, light of the lava on the ground around it, and room: far palms and the rocks in the lava as copies with few triangles, small things not drawn in the mirror picture.
import * as T from './lib/three.module.min.js';
import { V, mix, smooth, noise, rng, Build, canvas, pic } from './kit.js';
import { GROUND, tufts } from './nature.js';
import { palms2, ferns2, blocks2, crowns2, steam2 } from './island2.js';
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
    xL = z => -48 + .22 * (-60 - z) + 9 * (noise(z * .045, 3.1) - .5), xR = z => 88 + .10 * (z + 60) + 11 * (noise(z * .04, 11.3) - .5),
    zF = x => -54 + 9 * (noise(x * .04, 9.3) - .5) + 104 * smooth(-96, -150, x) + 100 * smooth(138, 190, x),
    M0 = (x, z) => { const d = Math.hypot((x - 10) * .72, z + 236), n = noise(x * .035, z * .035) * 12 + noise(x * .11, z * .11) * 3.4; return 9 + 92 * Math.pow(Math.max(0, 1 - d / 205), 1.7) * (1 - .10 * smooth(14, 0, d)) + n * smooth(-46, -90, z) - 8 * smooth(-60, -44, z) - 3.5 * Math.exp(-(((x - 20 - 8 * Math.sin(z * .03)) / 9) ** 2)); };
  // q: metres behind the edge of a shelf. Thin deep cuts run into the edge (gullies), with ribs of rock between them; the wall stands in two steps with a ledge
  return (x, z) => { const base = z > -46 ? H(x, z) : M0(x, z) + 4.5 * ridge(x * .05, z * .05) * smooth(-80, -130, z), top = 31 + 11 * noise(x * .018, z * .018 + 5) + 3 * ridge(x * .045, z * .045) + .09 * Math.max(0, -z - 60) - 9 * smooth(20, 52, z),
    cut = Math.pow(ridge(x * .085 + 3, z * .085), 4), q = Math.min(Math.max(xL(z) - x, x - xR(z)), zF(x) - z) - 7.5 * cut + 2.5 * (noise(x * .33, z * .33) - .5) + 3, ms = .52 * smooth(-2.4, .5, q) + .48 * smooth(2.0, 4.6 + 3 * noise(x * .07, z * .07 + 9), q), mw = smooth(-26, 6, q);
    return [base + (Math.max(top, base + 3) - base) * (.88 * ms + .12 * mw * mw) - 1.5 * cut * ms, ms]; };
}
const steps = (a, b, f) => { const r = []; for (let x = a; x < b; x += f(x)) r.push(x); r.push(b); return r; };
const grid = (xs, zs, f) => { const p = [], k = [], ix = [], nx = xs.length; zs.forEach((z, j) => xs.forEach((x, i) => { const [y, m] = f(x, z); p.push(x, y, z); k.push(m); if (i && j) { const a = (j - 1) * nx + i - 1, d = a + nx; ix.push(a, d, d + 1, a, d + 1, a + 1); } })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(k, 1)); g.setIndex(ix); g.computeVertexNormals(); return g; };
// the surface of the far land. Steep: a photograph of dark layered rock, laid on from the side (twice, in two sizes, so that it does not repeat), with thin white falls of water. Ledges and gentle ground: forest.
// Between the two walls: black young lava with the first green. High on the mountain: bare rock
const FALLS = [[104, -53, 0], [124, -52, 0], [89, -92, 1], [-42, -104, 1], [-66, -53, 0], [84, -140, 1]];
function hillMat(W) { const m = new T.MeshStandardMaterial({ roughness: .95 }), U = { value: 0 }, tl = new T.TextureLoader(), cc = tl.load('data/cliff2_c.jpg'), cn = tl.load('data/cliff2_n.jpg'); for (const t of [cc, cn]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; } cc.colorSpace = T.SRGBColorSpace; W.up.push(t => { U.value = t; });
  m.onBeforeCompile = s => { s.uniforms.tt = U; s.uniforms.tCc = { value: cc }; s.uniforms.tCn = { value: cn }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying vec3 vW,vNw; varying float vK;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vNw=normal; vK=aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNw; varying float vK; uniform float tt; uniform sampler2D tCc,tCn; ${N2} ${RIVERS} vec3 em; vec3 gB; float gRf; const vec3 FALLS[${FALLS.length}]=vec3[${FALLS.length}](${FALLS.map(f => `vec3(${f[0].toFixed(1)},${f[1].toFixed(1)},${f[2].toFixed(1)})`).join(',')});`).replace('#include <map_fragment>', `vec2 w=vW.xz; float a=f2(w*.05),b=f2(w*.35),c=f2(w*1.7); vec3 nW=normalize(vNw); float up=nW.y;
      float cr=n2(w*.55)*.6+n2(w*1.3+7.)*.4, crx=n2(w*.55+vec2(.25,0.))*.6+n2(w*1.3+7.+vec2(.6,0.))*.4, crz=n2(w*.55+vec2(0.,.25))*.6+n2(w*1.3+7.+vec2(0.,.6))*.4;
      vec3 gr=mix(vec3(.014,.040,.010),vec3(.066,.118,.026),smoothstep(.25,.80,cr))*(.65+.7*a); gr=mix(gr,vec3(.100,.130,.034),smoothstep(.56,.74,f2(w*.021+3.))*.5);
      vec2 bw=abs(nW.xz)+1e-3; bw/=bw.x+bw.y; float yy=vW.y+f2(w*.05)*3.; vec2 ux=vec2(w.y,yy), uz=vec2(w.x,yy);
      vec3 cA=texture2D(tCc,ux*.052).rgb*bw.x+texture2D(tCc,uz*.052).rgb*bw.y, cB=texture2D(tCc,ux*.016+.37).rgb*bw.x+texture2D(tCc,uz*.016+.37).rgb*bw.y;
      vec3 nA=texture2D(tCn,ux*.052).xyz*2.-1., nB=texture2D(tCn,uz*.052).xyz*2.-1.; vec3 rN=(vec3(0.,nA.y,nA.x*sign(nW.x))*bw.x+vec3(nB.x*sign(nW.z),nB.y,0.)*bw.y);
      vec3 rk=max(vec3(0.),(cA-vec3(.034,.028,.022))*2.4+vec3(.034,.028,.022))*(.45+2.0*dot(cB,vec3(.333)))*3.8;
      { float al2=w.x*bw.y+w.y*bw.x; float fy=yy*.21+f2(vec2(al2*.03,2.))*2.2; float flow=abs(fract(fy)-.5); rk*=mix(.72,1.18,h2(vec2(floor(fy),3.)))*mix(.35,1.,smoothstep(0.,.07,flow));
        float jx=al2*.62+n2(vec2(floor(fy)*3.7,al2*.25))*1.3; rk*=mix(.50,1.,smoothstep(0.,.09,abs(fract(jx)-.5))*.75+.25); } rk*=mix(vec3(1.),vec3(.62,.70,.52),smoothstep(.55,.80,n2(vec2((w.x*.8+w.y*.6)*.5,vW.y*.10)))*.6);
      float steep=smoothstep(.86,.68,up); vec3 al=mix(gr,rk,steep); al=mix(al,gr*.7,smoothstep(.50,.70,up)*smoothstep(.55,.75,n2(vec2((w.x+w.y)*.7,vW.y*.3)))*steep*.6);
      float wf=0.; for(int i=0;i<${FALLS.length};i++){ vec3 F=FALLS[i]; float dA=F.z>.5?w.y-F.y:w.x-F.x, dB=F.z>.5?w.x-F.x:w.y-F.y; float wob=(n2(vec2(vW.y*.22,float(i)*7.))-.5)*2.4; wf=max(wf,smoothstep(.42,.10,abs(dA+wob))*smoothstep(20.,12.,abs(dB))); }
      wf*=smoothstep(.93,.78,up)*smoothstep(8.,14.,vW.y); float fall=n2(vec2((w.x+w.y)*5.,vW.y*.7+tt*2.6)); al=mix(al,vec3(.62,.68,.72)*(.55+.6*fall),wf*.9);
      vec3 lv=mix(vec3(.020,.018,.020),vec3(.062,.047,.040),b)*(.65+.7*c); lv=mix(lv,gr*.75,smoothstep(.50,.72,f2(w*.09+11.))*.6);
      float out2=smoothstep(.02,.40,vK); al=mix(lv,al,out2);
      float hh=smoothstep(30.,58.,vW.y+a*26.)*(1.-out2); al=mix(al,mix(vec3(.050,.042,.042),vec3(.125,.086,.068),b)*(.7+.5*c),hh);
      float L=rvL(w); al=mix(al,vec3(.030,.026,.028),smoothstep(5.5,2.0,L)*(1.-out2)); em=rvE(w,L,tt)*smoothstep(-24.,-44.,w.y)*(1.-out2);
      gB=vec3(cr-crx,0.,cr-crz)*2.6*(1.-steep)*(1.-hh)+rN*1.9*steep*out2*(1.-wf); gRf=mix(.95,.35,wf); diffuseColor.rgb=al;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gB,0.)).xyz);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRf;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;'); };
  m.customProgramCacheKey = () => 'reunion2-hill'; return m; }
// the surface of the near ground. Grass, road, yard and the old flow are where they were. New: the beach in three bands (a mirror where the water comes back every few seconds, dark wet sand above it, dull dry sand with wind ripples and a line of sea-wrack), green grains in the black sand, and the light of the lava on the ground beside it
function sandMat(W, gu, GT, sea, { F0, F1 }) { const m = new T.MeshStandardMaterial({ roughness: .95 });
  m.onBeforeCompile = s => { GROUND.set(s, GT); Object.assign(s.uniforms, { uT: sea.t, uWl: { value: sea.level }, tRef: gu.tRef, tm: gu.tm, useRef: gu.useRef }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uT,uWl,useRef; uniform sampler2D tRef; uniform mat4 tm; ${N2} ${RIVERS} ${SWASH} float fR; float fFilm; vec3 emG; ${GROUND.head}`).replace('#include <map_fragment>', `vec2 w=vW.xz; float a=f2(w*.6),b=f2(w*3.),c=n2(w*30.)*.35+n2(w*73.)*.35+n2(w*171.)*.3;
      float isS=smoothstep(5.4,8.2,w.y+a*2.); float qH=vW.y-uWl, qNow=qH-w2sw(w.x,uT);
      float qFilm=smoothstep(.30+.08*a,.05,qH)*isS, qDamp=smoothstep(.72+.35*a,.22,qH)*isS, qJust=smoothstep(.10,0.,qNow)*isS;
      vec3 sand=mix(vec3(.024,.025,.031),vec3(.070,.070,.079),c)*(.70+.65*b); float peb=smoothstep(.70,.80,n2(w*15.))*smoothstep(.45,.65,f2(w*.9+4.)); sand=mix(sand,vec3(.100,.099,.104)*(.6+.6*c),peb*.6);
      float qOl=smoothstep(.88,.96,n2(w*230.))*smoothstep(.35,.60,n2(w*9.+3.)); sand=mix(sand,vec3(.20,.22,.07),qOl*.55);
      float qRp=sin((w.y+w.x*.22+f2(w*.3)*4.)*8.5)*(1.-qDamp)*smoothstep(.30,.60,f2(w*.25+2.)); sand*=1.+.14*qRp;
      float qWr=smoothstep(.13,0.,abs(qH-.76-.16*a))*smoothstep(.45,.70,n2(w*vec2(7.,24.)))*isS; sand=mix(sand,vec3(.105,.080,.050)*(.6+.8*c),qWr*.85);
      float qFp=0.; { float px=w.x+w.y*.18; float k=floor(px/.66), sd=mod(k,2.)*2.-1.; vec2 e=vec2((fract(px/.66)-.5)*.66,w.y-(10.9+.9*sin(w.x*.19)+.5*sin(w.x*.47+1.))-sd*.10); qFp=smoothstep(1.,.72,length(e/vec2(.135,.052)))*smoothstep(-15.,-13.,w.x)*smoothstep(4.,2.,w.x);
        float pz=w.y-w.x*.10; float k2=floor(pz/.62), s2=mod(k2,2.)*2.-1.; vec2 e2=vec2(w.x-(-7.4+.5*sin(w.y*.4))-s2*.10,(fract(pz/.62)-.5)*.62); qFp=max(qFp,smoothstep(1.,.72,length(e2/vec2(.052,.135)))*smoothstep(7.2,8.2,w.y)*smoothstep(.16,.30,qH)); }
      sand*=1.-.34*qFp*(1.-.5*qDamp); sand*=1.-.60*qDamp; sand*=1.-.25*qJust;
      vec3 gr=mix(vec3(.060,.110,.022),vec3(.170,.210,.050),a)*(.55+.9*n2(w*vec2(44.,38.))); gr=mix(gr,vec3(.105,.072,.046)*(.6+.8*c),smoothstep(.60,.74,f2(w*.35+5.))*.55); gr*=mix(vec3(1.30,1.12,.58),vec3(.66,.96,.72),smoothstep(.30,.70,f2(w*.07+1.))); gr=mix(gr,vec3(.034,.030,.032)*(.6+1.0*b),smoothstep(.58,.68,f2(w*.11+8.))*smoothstep(-11.,-19.,w.y)*.85);
      vec3 rock=vec3(.055,.050,.052)*(.5+1.1*b); vec3 al=gr; al=mix(al,rock,smoothstep(.50,.62,a)*.75); al=mix(al,sand,isS);
      fR=.95; fR=mix(fR,.50,qDamp); fR=mix(fR,.07,max(qFilm*.9,qJust)); fR=mix(fR,.30,qOl*(1.-qDamp)*isS); float wet=max(qDamp*.5,qFilm); fFilm=max(qFilm,qJust);
      float rd=smoothstep(2.7,2.45,abs(w.y+1.6+.6*sin(w.x*.07)))*step(-90.,w.x); float ln=smoothstep(.09,.06,abs(w.y+1.6+.6*sin(w.x*.07)))*step(fract(w.x/4.6),.42); float ed=smoothstep(.10,.07,abs(abs(w.y+1.6+.6*sin(w.x*.07))-2.25)); vec3 as=vec3(.105,.104,.108)*(.8+.4*c); as=mix(as,vec3(.62,.60,.55),max(ln,ed)*(.6+.4*b)); rd*=smoothstep(34.6,34.0,w.x+b*.5); al=mix(al,as,rd); float gd=smoothstep(5.6,4.4,length((w-vec2(43.6,-.6))*vec2(.62,1.25)))*smoothstep(.30,.42,a+.1); al=mix(al,vec3(.115,.060,.036)*(.6+.8*b),gd*.85); float pa=smoothstep(1.0,.6,abs(w.y+1.2+(w.x-36.)*.10))*smoothstep(35.,36.,w.x)*smoothstep(43.8,42.8,w.x); al=mix(al,vec3(.23,.185,.140)*(.7+.5*b),pa*.9); float fl=smoothstep(5.2,6.6,w.x)*smoothstep(34.8,33.4,w.x)*smoothstep(-200.,-10.,w.y+100.); float cr=f2(w*1.3+9.); al=mix(al,vec3(.028,.026,.028)*(.6+1.2*cr),fl); fR=mix(fR,.55,max(rd,fl)*.8); { vec3 S1=texture2D(gSc,w*.42).rgb,S2=texture2D(gSc,w*1.7+.3).rgb,K1=texture2D(gRc,w*.30).rgb; float sl=dot(S1,vec3(.33))*.6+dot(S2,vec3(.33))*.4,kl=dot(K1,vec3(.33)); float isF=fl; float isR=clamp(smoothstep(.50,.62,a)*.75*(1.-isS)+isF,0.,1.); al*=mix(1.,.35+1.9*sl,max(isS,.5)*(1.-isR)); al*=mix(1.,.25+2.6*kl,isR); vec2 n1=texture2D(gSn,w*.42).xy*2.-1.,n3=texture2D(gSn,w*1.7+.3).xy*2.-1.,n4=texture2D(gRn,w*.30).xy*2.-1.; float nr=1.-.8*rd; gNn.xy=(mix((n1*.55+n3*.35),n4*1.15,isR))*nr*(1.-.75*wet)+vec2(.05,.22)*cos((w.y+w.x*.22+f2(w*.3)*4.)*8.5)*(1.-qDamp)*smoothstep(.30,.60,f2(w*.25+2.))*isS*(1.-isR); }
      float lx=max(max(${F0.toFixed(1)}-w.x,w.x-${F1.toFixed(1)}),0.); float lz=smoothstep(15.,8.,w.y)*smoothstep(-46.,-30.,w.y); al*=1.-.45*exp(-lx*.9)*lz*(1.-fl);
      emG=al*vec3(3.0,.50,.04)*exp(-lx*.55)*lz*step(.001,lx)*(.75+.5*n2(vec2(w.y*.7+uT*.5,uT*.9)));
      { float L=rvL(w), rv=smoothstep(-43.,-52.,w.y)*fl; al=mix(al,vec3(.030,.026,.028),smoothstep(5.5,2.0,L)*rv); emG+=rvE(w,L,uT)*rv; }
      diffuseColor.rgb=al;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GROUND.normal).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emG;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nif(useRef>.5&&fFilm>.01){ vec3 p0=cameraPosition+(vW-cameraPosition)*(cameraPosition.y/max(cameraPosition.y-vW.y,.01)); vec4 rc=tm*vec4(p0.x,0.,p0.z,1.); vec2 ru=rc.xy/rc.w+gNn.xy*.03; vec3 rf=textureLod(tRef,clamp(ru,.002,.998),1.+3.*(1.-fFilm)).rgb; radiance=mix(radiance,min(rf,vec3(9.)),fFilm*.92); float fz=pow(1.-max(dot(geometryNormal,geometryViewDir),0.),4.); reflectedLight.indirectSpecular+=min(rf,vec3(9.))*fFilm*(.05+.45*fz); }'); };
  m.customProgramCacheKey = () => 'reunion2-sand'; return m; }
// the same shape with fewer triangles: of every sheet it was built from, only every du-th and dv-th line is kept. parts: [first point, nu, nv, du, dv, turned]
const thin = (geo, parts, count) => { if (!geo.index || geo.attributes.position.count !== count) return null; const ix = []; for (const [b, nu, nv, du, dv, flip] of parts) for (let j = 0; j < nv; j += dv) for (let i = 0; i < nu; i += du) { const j2 = Math.min(nv, j + dv), i2 = Math.min(nu, i + du), q = [b + j * (nu + 1) + i, b + j * (nu + 1) + i2, b + j2 * (nu + 1) + i2, b + j2 * (nu + 1) + i]; if (flip) q.reverse(); ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); } const g = geo.clone(); g.setIndex(ix); return g; };
export async function build(K, scene, W, Q, o, M) {
  const { H, SUN, shore, F0, F1, HOUSE, CAMP } = o, gu = K.S.gu, out = e => { scene.remove(e); const i = W.hide.indexOf(e); if (i >= 0) W.hide.splice(i, 1); }, tell = W.set2 = {}, R = rng(9741);
  const since = f => { const n = scene.children.length; f(); return scene.children.slice(n); };
  // where nothing new may grow: the lava, the road, the yard and the house, the camp and the van of Voss's people
  const road = (x, z) => Math.abs(z + 1.6 + .6 * Math.sin(x * .07)) < 3.5 && x < 35.5, lava = (x, m = 2.6) => x > F0 - m && x < F1 + m, yard = (x, z) => ((x - 43.6) * .62) ** 2 + ((z + .6) * 1.25) ** 2 < 27 || (Math.abs(x - HOUSE.x) < 5.2 && z > HOUSE.z - 5 && z < HOUSE.z + 5.5) || (x > 34.5 && x < 44.5 && Math.abs(z + 1.2) < 1.6), camp = (x, z) => Math.hypot(x - CAMP.x - .6, z - CAMP.z) < 5 || Math.hypot(x + 23.6, z + 1.5) < 3.8;
  // ---- the wide land instead of the old mountain
  const hf = wide(o), hm = hillMat(W); { const old = M.mountain.find(e => e.isMesh && e.geometry?.type === 'PlaneGeometry'); if (old) out(old);
    const zs = steps(-50, 64, () => 2.2); for (const g of [grid(steps(-250, 270, x => 1.25 + 7.3 * smooth(70, 190, Math.abs(x - 28))), steps(-290, -46, z => 1.15 + 7.2 * smooth(-95, -230, z)), hf), grid(steps(-250, -88, x => 2.2 + 5 * smooth(-110, -220, x)), zs, hf), grid(steps(128, 270, x => 2.2 + 5 * smooth(150, 250, x)), zs, hf)]) { const e = new T.Mesh(g, hm); e.receiveShadow = true; e.userData.look2 = 1; scene.add(e); W.soft.push(e); } }
  // ---- forest on the two shelves: crowns along their rims and on the ledges make the skyline. Far from every way
  { const L = []; for (let i = 0; i < 26000 && L.length < 800; i++) { const x = -175 + R() * 400, z = -220 + R() * 280, a = hf(x, z); if (a[1] < .985 || a[0] < 14) continue; const edge = Math.min(hf(x + 7, z)[1], hf(x, z + 7)[1], hf(x - 7, z)[1], hf(x, z - 7)[1]) < .8; if (!edge && R() < .62) continue; L.push([x, a[0], z, 1.2 + R() * R() * 2.6]); } crowns2(scene, W, L); tell.crowns = L.length; }
  // ---- the sea
  for (const e of M.sea) out(e);
  const sea = W.sea2 = water2(scene, W, { gu, level: LEVEL, bed: (x, z) => hf(x, z)[0] - Math.max(0, z - (shore(x) + 3)) * .12, box: [-270, 290, -2, 78], res: 384, dmax: 7, at: [8, 14.6], size: [760, 300], span: [0, 300], to: [0, -1], sun: SUN, sunC: [1, .90, .72], deep: [.006, .060, .210], shallow: [.030, .400, .370], bedC: [.050, .060, .058], skyH: [.62, .78, .95], skyZ: [.10, .30, .72], clear: 2.2, k: 1 });
  // ---- the near ground: the same shape, a new surface
  { const e = M.land.find(q => q.isMesh); if (e) { const GT = await GROUND.load(); e.material = sandMat(W, gu, GT, sea, o); } }
  // ---- room. The rocks at the banks of the lava: the same rocks with an eighth of the triangles. Grass, pebbles, low bushes and the rocks in the lava are not drawn a second time for the mirror picture
  for (const e of M.lava) if (e.isInstancedMesh) { const g = thin(e.geometry, [[0, 68, 16, 4, 2, true]], 69 * 17); if (g) e.geometry = g; W.hide.push(e); } else if (e.isMesh && e.castShadow) W.hide.push(e);
  for (const e of M.grass) if (e.isMesh) { W.hide.push(e); if (e.isInstancedMesh && e.count > 3000) e.count = 3000; }
  // ---- the palms: the old ones go, new ones stand on the same spots (so the circles that stop the walker still fit). Far ones throw no shadow and are not in the mirror picture
  { const m4 = new T.Matrix4(), p = V(), q4 = new T.Quaternion(), sc = V(), eu = new T.Euler(), P = [];
    for (const e of M.plants) { if (!e.isInstancedMesh) continue; e.geometry.computeBoundingBox(); const bb = e.geometry.boundingBox; if (bb.max.y < 5.5) { if (bb.max.y < 2.2) W.hide.push(e); else if (e.material?.vertexColors && e.material.alphaTest) { const m0 = e.material, m1 = m0.clone(); m1.onBeforeCompile = m0.onBeforeCompile; m1.customProgramCacheKey = m0.customProgramCacheKey; m1.color.setRGB(.34, .50, .27); e.material = m1; } continue; }
      if (bb.min.y < 1) for (let i = 0; i < e.count; i++) { e.getMatrixAt(i, m4); m4.decompose(p, q4, sc); eu.setFromQuaternion(q4, 'YXZ'); P.push([p.x, p.y, p.z, sc.x, eu.y]); } out(e); }
    P.sort((a, b) => a[0] - b[0] || a[2] - b[2]); palms2(scene, W, P, { far: q => !(q[0] > -34 && q[0] < 60 && q[2] > -26) }); tell.palms = P.length; }
  // ---- what grows behind the road and on the slope: ferns in groups, tall grass, black blocks of old lava (all blocks out of reach: behind z -13)
  { const F = []; for (let i = 0; i < 5000 && F.length < 230; i++) { const x = -34 + R() * 94, z = -47 + R() * 43; if (road(x, z) || lava(x) || yard(x, z) || camp(x, z) || noise(x * .13 + 4, z * .13) < .47) continue; F.push([x, H(x, z), z, .8 + R() * .9, R() * 6.28]); }
    for (let i = 0; i < 400 && F.length < 262; i++) { const x = -26 + R() * 76, z = 5.6 + R() * 2.2; if (lava(x, 4) || camp(x, z) || Math.abs(x + 4) < 5) continue; F.push([x, H(x, z), z, .6 + R() * .5, R() * 6.28]); } ferns2(scene, W, F, { cast: 0 }); tell.ferns = F.length;
    const B = []; for (let i = 0; i < 3000 && B.length < 80; i++) { const s = .3 + R() * R() * 1.5, x = -45 + R() * 125, z = -48 + R() * (35 - s * 1.4); if (lava(x, 1) || (x > 33 && x < 53 && z > -17) || noise(x * .09, z * .09 + 7) < .42) continue; B.push([x, H(x, z), z, s]); }
    for (let i = 0; i < 46; i++) { const s = .4 + R() * .9, sd = i % 2 ? 1 : -1, z = -46 + R() * (33 - s * 1.4), x = (sd < 0 ? F0 - .6 : F1 + .6) + sd * R() * 2.4; B.push([x, H(x, z), z, s]); } blocks2(scene, W, B); tell.blocks = B.length;
    const tg = since(() => tufts(scene, W, { n: Math.min(900, Math.round(Q.grass * 1.7)), seed: 88, H, size: [.42, 1.0], tint: [.125, .175, .045], wind: .30, at: r => { const x = -34 + r() * 94, z = -40 + r() * 35.2; return road(x, z) || lava(x) || yard(x, z) || camp(x, z) || noise(x * .10 + 9, z * .10) < .50 ? null : [x, z, 1]; } })); for (const e of tg) { e.userData.look2 = 1; W.hide.push(e); } }
  // ---- steam where the lava meets the sea, and the cloud of the mountain: the old soft columns go
  { const sp = M.mountain.filter(e => e.isSprite); for (const e of sp) out(e);
    steam2(scene, W, V(21, -.2, 20.6), { n: 120, wide: 2.6, high: 19, wind: [.75, 0, -.40], sun: SUN, op: .34 }); steam2(scene, W, V(25.2, -.2, 19.6), { n: 50, wide: 1.6, high: 10, wind: [.75, 0, -.40], sun: SUN, op: .30, seed: 9 });
    steam2(scene, W, V(10, 95, -232), { n: 90, wide: 9, high: 80, wind: [.8, 0, .1], sun: SUN, op: .42, color: [.80, .70, .68], shade: [.30, .28, .33], seed: 3 }); }
  // ---- the mirror plane lies a little above the sea: what lies under it (the rocks on the sea bed) must not be in the mirror picture, or it shows as dark blots on the water
  { const m4 = new T.Matrix4(), bb = new T.Box3(); for (const e of scene.children) { if (!e.isInstancedMesh || e.userData.look2 || W.hide.includes(e)) continue; e.geometry.computeBoundingBox(); for (let i = 0; i < e.count; i++) { e.getMatrixAt(i, m4); if (bb.copy(e.geometry.boundingBox).applyMatrix4(m4).max.y < .05) { W.hide.push(e); break; } } } }
  // ---- a reflector, as a film crew holds one: soft light from the side away from the sun and from a little below (the sea and the sand give it back), so that a face under a hat in the shade can be read.
  // It is a light probe and not a lamp: it has no shine of its own (a low lamp made the black lava glitter)
  if (W.sun) { const d = V(-SUN.x, -.30, -SUN.z).normalize(), pr = new T.LightProbe(), c = [.86, .93, 1.0], sh = pr.sh.coefficients; sh[0].set(...c).multiplyScalar(1 / .886227); sh[1].set(...c).multiplyScalar(d.y / 1.023328); sh[2].set(...c).multiplyScalar(d.z / 1.023328); sh[3].set(...c).multiplyScalar(d.x / 1.023328); pr.intensity = 0; pr.userData.look2 = 1; scene.add(pr); W.up.push(() => { pr.intensity = W.sun.intensity * .085; }); }
  // ---- the lava lights what is around it a little more
  if (W.glows) { for (const l of W.glows) l.distance = 19; W.up.push(() => { for (const l of W.glows) l.intensity *= 1.7; }); }
  W.H2 = (x, z) => hf(x, z)[0];
  W.S = K.S; clutter2('reunion', { scene, W, H, o });
}
