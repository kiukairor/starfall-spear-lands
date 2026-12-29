// Surfaces of the old town: stone, plaster, old wood, slate, glass, wet setts.
import * as T from './lib/three.module.min.js';
import { pic, canvas, rng } from './kit.js';
export const SUN = new T.Vector3(-.075, .53, -.85).normalize();
export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }`;
// the sky after a shower: washed blue, big broken clouds lit from behind
export const SKY = NOISE + `
vec3 sky(vec3 d,vec3 sun,float disc,float t){ float y=max(d.y,0.), s=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.60,.74,.92),vec3(.13,.31,.72),smoothstep(0.,.50,y)); c+=vec3(1.,.72,.42)*(pow(s,6.)*.42+pow(s,60.)*1.4);
  vec2 q=d.xz/(d.y+.20); vec2 w=vec2(fb(q*.6+t*.006),fb(q*.6+9.)); float n=fb(q*vec2(.70,.85)+w*1.5+vec2(t*.008,0.)); float cl=smoothstep(.50,.68,n)*smoothstep(-.02,.10,d.y), edge=smoothstep(.74,.48,n);
  vec3 lit=mix(vec3(.42,.46,.54),vec3(1.25,1.14,1.02),edge*(.45+.55*s)+.18); lit=mix(lit,vec3(4.2,3.4,2.5),pow(s,14.)*edge); c=mix(c,lit,cl*.92);
  c+=vec3(90.,74.,52.)*smoothstep(.99965,.99985,dot(d,sun))*disc*(1.-cl*.85); return c; }`;
export const wind = { value: 0 };
const VW = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
  #endif
  vW=(modelMatrix*q).xyz; }`); };
// light that comes from everywhere: less of it down in the narrow street, more under the sky
const LOW = `{ float k=mix(1.0,1.7,smoothstep(0.,10.5,vW.y)); reflectedLight.indirectDiffuse*=k; reflectedLight.indirectSpecular*=mix(.75,1.2,smoothstep(0.,9.,vW.y)); }`;
export function low(m, frag = '', o = {}) { m.onBeforeCompile = s => { VW(s); Object.assign(s.uniforms, { wind }, o.u || {}); let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float wind;' + NOISE + (o.head || ''));
  if (o.packed) f = f.replace('#include <map_fragment>', `vec4 pk=texture2D(map,vMapUv); float br=pk.b;`).replace('#include <normal_fragment_maps>', `{ vec3 mapN=vec3(texture2D(normalMap,vNormalMapUv).xy*2.-1.,0.); mapN.xy*=normalScale; mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); normal=normalize(tbn*mapN); }`);
  f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LOW + (o.end || '')); if (o.rough) f = f.replace('#include <roughnessmap_fragment>', o.rough); s.fragmentShader = f; }; m.customProgramCacheKey = () => (o.key || '') + frag + (o.packed ? 'p' : '') + (o.end || '') + (o.rough || ''); return m; }
const GRIME = `float gx=vW.z*.94+vW.x*.34, g1=fb(vec2(gx*.55,vW.y*.45)+7.), g2=fb(vec2(gx*5.5,vW.y*.55)); float dirt=smoothstep(1.4,0.,vW.y+(g1-.5)*1.8); float run=smoothstep(.52,.78,g2)*smoothstep(.3,1.6,vW.y);`;
const std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
export async function makeSkins(renderer, Q) {
  const TL = new T.TextureLoader(), load = async (n, c) => { const t = await TL.loadAsync('data/' + n + '.jpg'); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (c) t.colorSpace = T.SRGBColorSpace; return t; };
  const X = {}; await Promise.all(['setts', 'ashlar', 'rubble', 'brick', 'slate', 'boards', 'setts_h', 'sand_n'].map(async n => X[n] = await load(n)).concat(load('sand_c', 1).then(t => X.sand_c = t)));
  const S = { X };
  const pack = (n, k, frag, o = {}) => low(std({ map: X[n], normalMap: X[n], normalScale: new T.Vector2(k, k), roughness: o.r ?? .85, ...(o.m || {}) }), frag, { packed: 1, key: n, ...o });
  S.stone = pack('ashlar', 1.0, GRIME + `diffuseColor.rgb*=mix(.58,1.32,br)*(.82+.36*g1)*mix(vec3(1.),vec3(.50,.50,.47),dirt*.85)*(1.-run*.28);`);
  S.rubble = pack('rubble', .8, GRIME + `diffuseColor.rgb*=mix(.40,1.30,br)*(.82+.36*g1)*mix(vec3(1.),vec3(.52,.53,.48),dirt*.8)*(1.-run*.2);`, { r: .9 });
  // stone after a fire: black tongues above each opening. soot: x, height of the opening, strength, half width
  S.soot = { value: Array.from({ length: 28 }, () => new T.Vector4(0, 0, 0, 1)) };
  S.scorched = pack('ashlar', 1.0, GRIME + `diffuseColor.rgb*=mix(.58,1.32,br)*(.82+.36*g1)*mix(vec3(1.),vec3(.50,.50,.47),dirt*.7);
    { float so=0.; float w1=(fb(vec2(vW.x*1.1,vW.y*.55))-.5)*1.5; for(int i=0;i<28;i++){ vec4 q=soot[i]; if(q.z<=0.) continue; float up=vW.y-q.y, ax=abs(vW.x-q.x+w1*.55); float wide=q.w*(1.+max(up,0.)*.13); float s=smoothstep(wide+.75,wide-.35,ax)*smoothstep(-1.3,.25,up)*exp(-max(up,0.)*(.30/q.z)); so=max(so,s*min(1.,q.z)); }
      so=clamp(so+(g2-.5)*.35*step(.02,so),0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.027,.025)*(.6+br*.8),so*.94); }`, { key: 'scorched', head: 'uniform vec4 soot[28];', u: { soot: S.soot } });
  S.busbody = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .30, clearcoat: .8, side: T.DoubleSide });
  S.lawn = low(std({ roughness: .95 }), `{ float a=fb(vW.xz*.7), b=vn(vW.xz*38.), c=vn(vW.xz*vec2(90.,70.)); diffuseColor.rgb*=(.45+.75*b*.6+.55*c)*(.65+.7*a); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.05),smoothstep(.60,.80,fb(vW.xz*1.7+9.))*.5); }`, { key: 'lawn' });
  S.copper = low(std({ roughness: .52, metalness: .30 }), `{ float a=fb(vec2(vW.x+vW.z,vW.y*.25)*1.6), b=fb(vec2((vW.x-vW.z)*3.,vW.y*.5)); diffuseColor.rgb*=.70+.55*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.11,.075),smoothstep(.58,.80,b)*.55); }`, { key: 'copper' });
  S.burnt = low(std({ roughness: .93 }), `{ float a=fb(vec2(vW.x+vW.z,vW.y)*3.); diffuseColor.rgb*=.45+1.1*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.18),smoothstep(.62,.75,fb(vec2(vW.x*2.-vW.z,vW.y*5.)))*.5); }`, { key: 'burnt' });
  S.brick = pack('brick', 1.0, `diffuseColor.rgb*=mix(.45,1.25,br);`, { r: .9 });
  S.slate = pack('slate', 1.2, `float g1=fb(vW.xz*.5+vW.y*.4); diffuseColor.rgb*=mix(.50,1.45,br)*(.72+.56*g1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.12,.045),smoothstep(.56,.74,fb(vW.xz*1.9+vW.y+3.))*.5);`, { r: .48 });
  S.plaster = low(std({ map: X.sand_c, normalMap: X.sand_n, normalScale: new T.Vector2(.45, .45), roughness: .93 }), GRIME + `{ float l=dot(diffuseColor.rgb/max(vColor.rgb,vec3(.01)),vec3(.33)); diffuseColor.rgb=vColor.rgb*mix(.80,1.14,smoothstep(.12,.42,l)); } float g3=fb(vec2(gx,vW.y)*1.7+30.); diffuseColor.rgb*=(.86+.28*g1)*(1.-run*.20)*mix(vec3(1.),vec3(.60,.58,.52),dirt*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.42,.36),smoothstep(.66,.70,g3+dirt*.10)*.55);`, { key: 'plaster' });
  S.room = low(std({ map: X.sand_c, normalMap: X.sand_n, normalScale: new T.Vector2(.12, .12), roughness: .93 }), `diffuseColor.rgb=vColor.rgb*(.62+.45*smoothstep(0.,2.6,vW.y));`, { key: 'room', end: `reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.42,.32,.21)*smoothstep(.2,2.8,vW.y);` });
  S.wood = pack('boards', .9, `float g1=fb(vec2(vW.z*2.+vW.x,vW.y*2.)); diffuseColor.rgb*=mix(.55,1.35,br)*(.75+.5*g1);`, { r: .72 });
  S.paint = pack('boards', .28, GRIME + `diffuseColor.rgb*=mix(.86,1.08,br)*(.9+.2*g1)*mix(1.,.72,dirt*.6);`, { r: .42, key: 'paint' });
  S.iron = low(std({ roughness: .50, metalness: .55 })); S.cloth = low(std({ roughness: .92, side: T.DoubleSide }), '', { key: 'cloth', end: `reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*.10;` });
  S.china = low(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .10, clearcoat: 1, clearcoatRoughness: .03, side: T.DoubleSide })); S.gold = new T.MeshStandardMaterial({ color: '#e0a030', metalness: 1, roughness: .25, emissive: '#8a5208', emissiveIntensity: .5 }); S.plain = low(std({ roughness: .7 }));
  S.lamp = new T.MeshBasicMaterial({ color: new T.Color(3.4, 2.5, 1.5) });
  // windows of the upper floors: dark room, curtains, sky and houses mirrored
  const R = rng(5), win = canvas(1024, 512, (c, w, h) => { for (let k = 0; k < 4; k++) { const x = k * 256, q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1b1d20'); q.addColorStop(.7, '#0d0e10'); q.addColorStop(1, '#17150f'); c.fillStyle = q; c.fillRect(x, 0, 256, h); if (k === 2) { const g = c.createRadialGradient(x + 150, 130, 6, x + 150, 140, 240); g.addColorStop(0, '#ffd896'); g.addColorStop(.12, '#b97f3a'); g.addColorStop(1, 'rgba(40,24,12,.4)'); c.fillStyle = g; c.fillRect(x, 0, 256, h); c.fillStyle = '#120c08'; c.fillRect(x + 20, 330, 90, 190); } if (k !== 3) for (const sd of [0, 1]) { const W = k === 1 ? 128 : 58 + k * 8; for (let i = 0; i < W; i++) { const px = sd ? x + 255 - i : x + i, f = .5 + .5 * Math.sin(i * .42 + Math.sin(i * .13) * 2), l = (k === 1 ? 120 : 150) + f * 70; c.fillStyle = `rgba(${l},${l * .97 | 0},${l * .9 | 0},${k === 1 ? .62 : .92})`; c.fillRect(px, 0, 1, k === 1 ? h * .62 : h); } } } });
  S.glass = low(new T.MeshPhysicalMaterial({ map: pic(win, { clamp: 1 }), roughness: .035, specularIntensity: 1, ior: 1.75, vertexColors: true, envMapIntensity: 1.5 }));
  S.pane = new T.MeshPhysicalMaterial({ color: '#0c1112', roughness: .02, transparent: true, opacity: .13, ior: 1.6, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide }); S.pane.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float l=max(reflectedLight.indirectSpecular.r,max(reflectedLight.indirectSpecular.g,reflectedLight.indirectSpecular.b)); diffuseColor.a=clamp(.10+l*.9,0.,.85); outgoingLight=(reflectedLight.indirectSpecular+min(reflectedLight.directSpecular,vec3(3.)))/max(diffuseColor.a,.05); }\n#include <opaque_fragment>`); };
  // leaves and flowers
  const leaf = canvas(256, 128, (c, w, h) => { const L = (x, y, a, l, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .5, -l * .18, l * .52, -l * .8, 0, -l); c.bezierCurveTo(-l * .52, -l * .8, -l * .5, -l * .18, 0, 0); c.fill(); c.strokeStyle = 'rgba(235,245,190,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l * .9); c.stroke(); c.restore(); }; for (let i = 0; i < 9; i++) L(64 + (R() - .5) * 60, 76 + (R() - .5) * 50, R() * 6.28, 34 + R() * 16, `hsl(${88 + R() * 18},${30 + R() * 12}%,${20 + R() * 13}%)`); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, x = 192 + Math.cos(a) * 26, y = 64 + Math.sin(a) * 26; for (let j = 0; j < 5; j++) { const b = j / 5 * 6.28 + a; c.fillStyle = `hsl(0,0%,${82 + R() * 18}%)`; c.beginPath(); c.ellipse(x + Math.cos(b) * 9, y + Math.sin(b) * 9, 9, 6.5, b, 0, 7); c.fill(); } c.fillStyle = '#d8d0b0'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } });
  const lt = pic(leaf, { clamp: 1 }); S.leaf = low(std({ map: lt, alphaTest: .42, side: T.DoubleSide, roughness: .58 }), '', { key: 'leaf', end: `{ float b=pow(clamp(dot(normalize(-vViewPosition),directLight.direction),0.,1.),2.); reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(.95,1.0,.42)*(.05+.20*b); }` });
  { const f = S.leaf.onBeforeCompile; S.leaf.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed+=vec3(sin(wind*1.7+position.x*3.+position.y*2.),sin(wind*2.3+position.z*4.)*.5,cos(wind*1.3+position.z*3.))*.012;`); }; }
  // ---- wet setts, granite slabs along the houses, a channel in the middle
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), tm = new T.Matrix4(); const gu = S.gu = { tRef: { value: rt.texture }, tm: { value: tm }, useRef: { value: 1 }, tSl: { value: X.ashlar }, tH: { value: X.setts_h }, wind, glow: { value: 0 }, clr: { value: new T.Vector4(0, 0, 1, 1) } };
  const gm = S.ground = std({ map: X.setts, normalMap: X.setts, roughness: 1 }); gm.onBeforeCompile = s => { Object.assign(s.uniforms, gu); VW(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D tRef,tSl,tH; uniform mat4 tm; uniform float useRef,wind,glow; uniform vec4 clr; ${NOISE} float gP,gD,gC; vec3 gN;`)
    .replace('#include <map_fragment>', `vec2 w=vW.xz; float l=vColor.r*10.-5.; float al=abs(l); vec2 su=vMapUv/1.62; vec4 a=texture2D(map,su); float hh=texture2D(tH,su).r;
      vec2 ku=vMapUv.yx*vec2(.42,.42)+vec2(0.,.13); vec4 k=texture2D(tSl,ku); float slab=max(smoothstep(-.012,.012,al-2.02)*step(vColor.g,.5),smoothstep(.45,.55,vColor.b)*step(vColor.b,1.45)), asph=smoothstep(1.45,1.55,vColor.b), edge=exp(-pow((al-2.02)*38.,2.))*step(vColor.g,.5);
      float big=fb(w*.42+4.), mid=fb(w*1.6+20.), fine=fb(w*9.); float gap=1.-smoothstep(.10,.32,hh); vec2 cell=floor(su*vec2(9.,10.)); float per=vn(su*9.);
      vec3 st=mix(vec3(.30,.285,.265),vec3(.43,.385,.335),per)*mix(.55,1.25,a.b)*(.75+.5*mid); st=mix(st,vec3(.36,.29,.25)*mix(.6,1.2,a.b),smoothstep(.62,.8,fb(su*4.+8.))*.6); st=mix(st,vec3(.085,.085,.05)*(.7+.6*fine),gap*.85); st=mix(st,vec3(.07,.10,.03),gap*smoothstep(.50,.66,mid)*.7);
      float gr=smoothstep(1.4,1.6,vColor.g), g0=vn(w*55.), g4=vn(w*23.+7.); st=mix(st,mix(vec3(.30,.255,.20),vec3(.50,.45,.37),g0*.6+g4*.4)*(.72+.5*mid)*(.8+.35*big),gr); st=mix(st,mix(vec3(.066),vec3(.100,.098,.095),g0*.55+g4*.45)*(.7+.6*mid),asph); gr=max(gr,asph); gap*=1.-gr; hh=mix(hh,.6,gr); a.xy=mix(a.xy,vec2(.5)+(vec2(g0,g4)-.5)*mix(.7,.22,asph),gr);
      vec3 sl=vec3(.40,.375,.345)*mix(.55,1.28,k.b)*(.78+.44*big); vec3 al3=mix(st,sl,slab)*(1.-edge*.6);
      float ch=exp(-l*l*22.)*step(vColor.g,.5); gP=smoothstep(.47,.57,big*.66+mid*.20+ch*.17+gap*.10*(1.-slab)+(1.-hh)*.05*(1.-slab)); gD=clamp(.40+1.5*(fb(w*.27+60.)-.42)+ch*.5,0.,1.); { vec2 q=abs(w-clr.xy)-clr.zw; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-3.; gC=glow>.001?smoothstep(.03,-.03,d):0.; vec2 jt=abs(fract(w/3.)-.5); float jo=smoothstep(.496,.490,max(jt.x,jt.y)); al3=mix(al3,vec3(.56,.55,.52)*(.86+.16*fine)*(.80+.2*jo)*(.88+.2*big),gC); hh=mix(hh,.6,gC); }
      al3*=mix(1.,.46,max(gD*mix(.85,.45,gr),gP)); al3*=mix(vec3(1.),vec3(.72,.68,.60),gP*.6); diffuseColor.rgb=al3;`)
    .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(mix(.86,.30,gD)+.12*(fine-.5),.03,gP);`)
    .replace('#include <normal_fragment_maps>', `vec2 n1=a.xy*2.-1., n2=(k.xy*2.-1.).yx; vec2 nn=mix(n1*.95,n2*.8,slab)*(1.-gP*.975)*(1.-gC*.92); nn+=(vec2(vn(w*7.+wind*1.2),vn(w*7.-wind*1.1+9.))-.5)*.016*gP; gN=normalize(vec3(nn.x,1.,-nn.y)); normal=normalize((viewMatrix*vec4(gN,0.)).xyz);`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      if(useRef>.5){ vec4 rc=tm*vec4(vW,1.); vec2 ru=rc.xy/rc.w+vec2(gN.x,gN.z)*.09; vec3 rf=textureLod(tRef,ru,clamp(roughnessFactor*9.,0.,6.)).rgb; radiance=mix(radiance,min(rf,vec3(9.)),mix(.72,1.,gP)); }`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float s1=0.; for(int k=0;k<3;k++){ float f=k==0?7.:k==1?15.:31.; vec2 c=vW.xz*f, i=floor(c); vec2 o=vec2(h21(i+float(k)*7.),h21(i.yx+3.1+float(k)))*.6+.2; float r=length(fract(c)-o); float b=h21(i+11.+float(k)); s1+=smoothstep(.22,.02,r)*step(.62,b)*(.4+b)*(k==2?.8:1.); } float on=glow*gC*(.75+.25*sin(wind*.35+vW.x*.12+vW.z*.09)); totalEmissiveRadiance+=vec3(.16,.62,.95)*on*(s1*1.5*smoothstep(46.,8.,vViewPosition.z)+.16+.10*fb(vW.xz*.35+wind*.05)); }
      reflectedLight.indirectDiffuse*=.95; { vec3 ds=reflectedLight.directSpecular; reflectedLight.directSpecular=ds*.62/(1.+max(ds.r,max(ds.g,ds.b))*.75); reflectedLight.directDiffuse*=.62; }`); };
  const mc = new T.PerspectiveCamera(), V3 = T.Vector3; S.size = (w, h) => rt.setSize(Math.max(4, w * Q.ref | 0), Math.max(4, h * Q.ref | 0));
  S.reflect = (scene, cam, hide) => { if (!Q.ref) { gu.useRef.value = 0; return; } gu.useRef.value = 1; const p = cam.position, f = new V3(0, 0, -1).applyQuaternion(cam.quaternion), u = new V3(0, 1, 0).applyQuaternion(cam.quaternion); Object.assign(mc, { fov: cam.fov, aspect: cam.aspect, near: cam.near, far: cam.far }); mc.position.set(p.x, -p.y, p.z); mc.up.set(u.x, -u.y, u.z); mc.lookAt(p.x + f.x, -p.y - f.y, p.z + f.z); mc.updateProjectionMatrix(); mc.updateMatrixWorld(); tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse); for (const o of hide) o.visible = false; const au = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, mc); renderer.shadowMap.needsUpdate = au; for (const o of hide) o.visible = true; };
  S.drop = () => { rt.dispose(); for (const k in X) X[k].dispose(); for (const k in S) if (S[k]?.isMaterial) { for (const q in S[k]) S[k][q]?.isTexture && S[k][q].dispose(); S[k].dispose(); } };
  return S;
}
