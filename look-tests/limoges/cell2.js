// cell2.js: the cell of the dark, built again for the new look (look2.js, key L). cell.js calls build2() once, after its own set is built.
// The room is bare on purpose, so the light does the work:
//   ONE hard lamp in the corridor, aimed through the bars (a real spot light with an exact shadow): bar shadows on the floor, the bed, the back wall and the face,
//   dust in its beam (a box of air that is walked through ray by ray, and reads the lamp's own shadow picture: the bars cut dark blades into the light),
//   a low cold moon through the small window, whose patch falls on the wall where other people have counted,
//   walls with two old coats of paint, flakes, rising damp, streaks and cracks; bars with chipped paint, bright where hands have held them,
//   a bed with a sagging mattress, a pillow and a blanket with folds; a basin with its pipe; a corridor that goes on to both sides.
// Story and play are not touched: the same spots, the same gate (W.gate), the same chalk (W.chalk), the same headphones (W.hp), the same lamp names (W.lampL, W.top, W.key).
// With the old look this file is never loaded.
import * as T from './lib/three.module.min.js';
import { V, Build, clamp, mix, smooth, noise, rng } from './kit.js';
import { floor } from './floor.js';
import { clutter2 } from './clutter.js';

const X0 = -1.75, X1 = 1.75, Z0 = -2.5, Z1 = 2.0, H = 2.9, PI = Math.PI;
// the corridor runs left and right in front of the bars
const CX0 = -4.4, CX1 = 4.4, ZC = 5.95;
// the hard lamp, and where it looks
const LAMP = V(-.55, 2.32, 3.85), AIM = V(.15, .55, -.4);
// numbers to tune, in one place
export const C2 = { lamp: 20, lampC: [1, .80, .54], angle: .90, moon: 1.1, moonC: [.50, .66, 1], win: 3.6, desk: 1.8, spill: 1.5, key: .60, fill: .30, dust: .3, motes: 1.0, face: 1.1 };

const NOISE = `
float ch1(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float cn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch1(i),ch1(i+vec2(1.,0.)),f.x),mix(ch1(i+vec2(0.,1.)),ch1(i+vec2(1.,1.)),f.x),f.y); }
float cf(vec2 p){ return cn(p)*.55+cn(p*2.13+7.1)*.30+cn(p*4.7+3.3)*.15; }
float ch3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float cn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(ch3(i),ch3(i+vec3(1.,0.,0.)),f.x),mix(ch3(i+vec3(0.,1.,0.)),ch3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(ch3(i+vec3(0.,0.,1.)),ch3(i+vec3(1.,0.,1.)),f.x),mix(ch3(i+vec3(0.,1.,1.)),ch3(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
float cf3(vec3 p){ return cn3(p)*.6+cn3(p*2.13+7.1)*.4; }
vec3 gh3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return -1.+2.*fract(sin(p)*43758.5453); }
float gn3(vec3 p){ vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); const vec2 e=vec2(0.,1.);
  return .5+.5*mix(mix(mix(dot(gh3(i),f),dot(gh3(i+e.yxx),f-e.yxx),u.x),mix(dot(gh3(i+e.xyx),f-e.xyx),dot(gh3(i+e.yyx),f-e.yyx),u.x),u.y),mix(mix(dot(gh3(i+e.xxy),f-e.xxy),dot(gh3(i+e.yxy),f-e.yxy),u.x),mix(dot(gh3(i+e.xyy),f-e.xyy),dot(gh3(i+e.yyy),f-e.yyy),u.x),u.y),u.z); }
vec2 vh(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float vedge(vec2 x){ vec2 n=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.); float md=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)),r=g+vh(n+g)-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  md=8.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(float(i),float(j)),r=g+vh(n+g)-f; if(dot(mr-r,mr-r)>1e-5) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return md; }
`;
const BUMP = `
{ float kk=smoothstep(12.,1.2,length(vViewPosition))*cBump; vec2 dh=vec2(dFdx(cH),dFdy(cH))*kk;
  vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
  normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2)); }
`;
const world = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 cW, cN;').replace('#include <project_vertex>', '#include <project_vertex>\ncW=(modelMatrix*vec4(transformed,1.)).xyz; cN=normalize(mat3(modelMatrix)*objectNormal);'); };

// ---- walls and ceilings: two coats of old paint over plaster. Everything is worked out from the place in the room, no picture is loaded
function wallM() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 });
  m.onBeforeCompile = s => {
    world(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 cW, cN; float cRough=.9, cH=0., cBump=.012;\n' + NOISE)
      .replace('#include <map_fragment>', `{ vec3 n=normalize(cN), P=cW; vec2 q=vec2(cW.x*n.z-cW.z*n.x,cW.y);
        float big=cf3(P*.45+3.7), mid=cf3(P*2.1+11.), fine=cn3(P*19.+5.), grit=cn3(P*70.), pxw=length(fwidth(P)); vec3 al; float rough=.9, h=0.;
        if(abs(n.y)<.5){
          float dY=1.25+(cn(vec2(q.x*1.3,7.))-.5)*.014, lowK=1.-smoothstep(dY-.004,dY+.004,q.y);
          vec3 up=vec3(.47,.46,.40)*(.78+.34*big), lo=vec3(.070,.125,.112)*(.72+.46*big);
          al=mix(up,lo,lowK); rough=mix(.92,.40,lowK);
          float band=1.-smoothstep(.011,.017,abs(q.y-dY-.013)); al=mix(al,vec3(.035,.05,.045),band*.9);
          // brush marks in the oil paint
          h+=lowK*.05*cn(vec2(q.x*5.,q.y*26.));
          // damp that rises from the floor, and its tide line
          float dq=q.y+(mid-.5)*.85+(big-.5)*.5, foot=smoothstep(.85,.05,dq), tide=smoothstep(.07,.0,abs(dq-.62));
          // paint that came off in flakes: more of it where the wall is damp
          float pg=smoothstep(.50,.70,cf3(P*.9+5.)+.28*foot+.05*lowK), pf=gn3(P*5.5+5.)*.66+gn3(P*15.+2.)*.34, pth=mix(.75,.585,pg), pe=max(fwidth(pf)*.8,.0035);
          float peel=smoothstep(pth-pe,pth+pe,pf), lipIn=peel*(1.-smoothstep(pth,pth+.011,pf)), lipOut=(1.-peel)*smoothstep(pth-.012,pth,pf);
          vec3 under=mix(mix(vec3(.30,.28,.24),vec3(.45,.43,.38),lowK),mix(vec3(.19,.17,.14),vec3(.30,.26,.21),lowK),smoothstep(pth+.03,pth+.11,pf))*(.76+.42*fine);
          al*=1.+.08*lipOut; al=mix(al,under,peel); al*=1.-.20*lipIn; rough=mix(rough,.96,peel); h-=peel*.8-lipOut*.30;
          al*=mix(1.,.52,foot*.85); al=mix(al,vec3(.25,.23,.13)*(.6+.6*fine),tide*.30); rough=mix(rough,.30,foot*.6*(1.-peel));
          // streaks that run down from the ceiling, and one broad run below the window
          float st=smoothstep(.50,.80,cf(vec2(q.x*5.3,q.y*.26)+1.3))*smoothstep(1.0,2.9,q.y+(big-.5)*1.2);
          float wx=abs(P.x-.60), ws=step(P.z,${(Z0 + .02).toFixed(2)})*smoothstep(.55,.12,wx+(mid-.5)*.3)*smoothstep(2.06,1.95,q.y)*smoothstep(.1,1.5,q.y)*(.45+.55*smoothstep(.35,.7,cn(vec2(P.x*38.,q.y*.9))));
          st=max(st,ws); al*=1.-.50*st*(.6+.4*fine); al=mix(al,al*vec3(1.05,.86,.62),st*.5); rough=mix(rough,.34,st*.5);
          // fine cracks
          float cm=smoothstep(.60,.72,cf(q*.42+4.)), crack=0.; if(cm>0.){ float ed=vedge(q*2.3+(vec2(cn(q*6.),cn(q*6.+9.))-.5)*.5)/2.3, hw=max(.0005,pxw*.55); crack=(1.-smoothstep(hw*.4,hw*1.5,ed))*cm*smoothstep(.36,.50,cn(q*5.+3.)); } al*=1.-.38*crack; h-=crack*.2;
          // scrapes: somebody dragged something along here
          float sc=smoothstep(.92,.97,cn(vec2(q.x*2.2,q.y*190.)))*smoothstep(.55,.72,cf(q*1.3+20.))*step(.35,q.y)*step(q.y,1.75); al=mix(al,vec3(.50,.48,.43),sc*.55*(1.-peel)); h-=sc*.3;
          // dirt where the wall meets the floor, and hands at the height of hands
          al*=mix(.42,1.,smoothstep(.0,.22,q.y+(fine-.5)*.1)); al*=1.-.16*smoothstep(.5,.0,abs(q.y-1.05))*smoothstep(.45,.75,mid);
        } else if(n.y<0.){
          al=vec3(.34,.33,.30)*(.70+.45*big); float s1=cf(P.xz*1.15+4.), ring=smoothstep(.022,.0,abs(s1-.56))*.55+smoothstep(.56,.78,s1)*.40;
          al*=1.-ring*.7; al=mix(al,al*vec3(1.1,.84,.55),ring); rough=.95; h-=ring*.3;
        } else { al=vec3(.17,.17,.16)*(.70+.5*big); rough=.82; }
        al*=.86+.28*fine; h+=fine*.14+grit*.035; cRough=clamp(rough+(mid-.5)*.20,.08,1.); cH=h; diffuseColor.rgb=al; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=cRough;')
      .replace('#include <normal_fragment_maps>', BUMP);
  };
  m.customProgramCacheKey = () => 'cell2wall';
  return m;
}
// ---- iron: chipped paint with rust under it, and bright steel on the bars at the height of hands
function ironM() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .2 });
  m.onBeforeCompile = s => {
    world(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 cW, cN; float cRough=.5, cMet=.2, cH=0., cBump=.006;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float a=gn3(cW*34.+2.)*.65+gn3(cW*90.+7.)*.35, b=cn3(cW*85.), g0=cf3(cW*2.7+9.), cth=mix(.715,.615,smoothstep(.48,.74,g0+smoothstep(.35,.0,cW.y)*.22)), ce=max(fwidth(a)*.8,.004);
        float chip=smoothstep(cth-ce,cth+ce,a), lipIn=chip*(1.-smoothstep(cth,cth+.012,a));
        float hand=smoothstep(.42,.0,abs(cW.y-1.28))*step(${(Z1 - .09).toFixed(2)},cW.z)*step(cW.z,${(Z1 + .09).toFixed(2)})*smoothstep(.25,.6,cn3(cW*vec3(9.,2.,9.)));
        vec3 rust=mix(vec3(.038,.025,.017),vec3(.080,.050,.030),b), steel=vec3(.30,.30,.32);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.84+.32*g0),rust,chip*(1.-hand)); diffuseColor.rgb*=1.-.25*lipIn*(1.-hand); diffuseColor.rgb=mix(diffuseColor.rgb,steel,hand*.8);
        cRough=mix(mix(.74,.92,chip),.55,hand*.8); cMet=mix(mix(.06,.22,chip),.60,hand*.8); cH=-chip*.45; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=cRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cMet;')
      .replace('#include <normal_fragment_maps>', BUMP);
  };
  m.customProgramCacheKey = () => 'cell2iron';
  return m;
}
// ---- the floor: a cement screed with joints, damp places that mirror the lamp, a worn way from the bed to the bars, a drain, a steel sill under the bars
const FLOOR = `float n=fq(w*2.1), f=fq(w*9.), g=nq(w*46.);
  al=vec3(.150,.146,.136)*(.58+.78*n)*(.84+.30*f);
  vec2 jj=abs(fract(w/vec2(1.75,1.5)+vec2(.5,.33))-.5)*vec2(1.75,1.5); float jd=min(jj.x,jj.y), joint=1.-smoothstep(.003,.011,jd+(g-.5)*.004); al*=1.-.62*joint;
  float wear=smoothstep(1.15,.15,length((w-vec2(.30,.1))*vec2(1.15,.62))); al=mix(al,vec3(.215,.21,.195),wear*.42);
  float dp=smoothstep(.47,.66,fq(w*.85+3.1)+.30*smoothstep(1.3,.2,length(w-vec2(1.25,-1.85)))+.16*smoothstep(.9,.0,abs(w.y+2.3))-.22*wear);
  al*=mix(1.,.50,dp); fR=mix(mix(.66+.22*f,.36,wear),.07,dp);
  float cr=abs(fq(w*.9+vec2(11.,2.)+(nq(w*9.)-.5)*.06)-.5), crack=(1.-smoothstep(.0008,.0030,cr))*smoothstep(.50,.62,fq(w*.4+7.))*smoothstep(.38,.52,nq(w*4.+3.)); al*=1.-.55*crack;
  float dr=length(w-vec2(1.02,-1.62)); if(dr<.085){ float sl=step(.45,fract(w.x*48.))*step(dr,.066); al=mix(vec3(.10,.10,.105),vec3(.012),sl); fR=.32; dp=0.; }
  al*=1.-.35*smoothstep(.16,.085,dr)*step(.085,dr);
  float sill=1.-smoothstep(.034,.040,abs(w.y-${Z1.toFixed(2)})); al=mix(al,vec3(.085,.088,.095)*(.7+.6*f),sill*step(abs(w.x),1.76)); fR=mix(fR,.34,sill*step(abs(w.x),1.76));
  al*=mix(.55,1.,smoothstep(.0,.16,min(min(w.x-(${X0.toFixed(2)}),${X1.toFixed(2)}-w.x),w.y-(${Z0.toFixed(2)}))+step(${Z1.toFixed(2)},w.y)));
  fN=(vec2(nq(w*30.),nq(w*30.+9.))-.5)*.05*(1.-dp*.85)+(vec2(nq(w*7.),nq(w*7.+5.))-.5)*.012*dp;`;

// ---- a flat piece of wall as a fine net. o: corner, a: along, b: up (both unit vectors), shade(u, v): how dark a point is (corners)
function panel(B, o, a, b, w, h, shade, st = .3) {
  const n = V().crossVectors(a, b).normalize(), nu = Math.max(1, Math.round(w / st)), nv = Math.max(1, Math.round(h / st)), base = B.p.length / 3, p = V();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = w * i / nu, v = h * j / nv; p.copy(o).addScaledVector(a, u).addScaledVector(b, v); const s = shade ? shade(p.x, p.y, p.z) : 1; B.color(s, s, s); B.v(p.x, p.y, p.z, n.x, n.y, n.z, u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = base + j * (nu + 1) + i; B.quad(q, q + 1, q + nu + 2, q + nu + 1); }
}
const reset = b => { b.m.identity(); b.nm.identity(); return b; };
// run f with a Build moved and turned: its +y axis along `dir`
const along = (b, pos, dir, f) => { b.m.compose(pos, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()), V(1, 1, 1)); b.nm.getNormalMatrix(b.m); f(); reset(b); };
const at = (b, x, y, z, ry, f, rx = 0, rz = 0) => { b.at(x, y, z, ry, rx, rz); f(); reset(b); };
const arc = (c, r, a0, a1, n, f) => { const P = []; for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); P.push(f(c, r, a)); } return P; };

export function build2(W, K, scene, renderer, Q) {
  try { return make2(W, K, scene, renderer, Q); } catch (e) { console.warn('cell2: the new set failed, the old one stays', e); return W; }
}
function make2(W, K, scene, renderer, Q) {
  const S = W.S, R = rng(313), G = new T.Group(), wall = new Build(), ir = new Build(), cl = new Build(), wd = new Build(), ch = new Build(), gl = new Build(), dark = new Build();
  G.userData.look2 = 1;
  // how dark a point of a wall is: near the floor, the ceiling and the corners of its own room
  const shadeIn = (x0, x1, z0, z1) => (x, y, z) => { const e = d => Math.exp(-Math.max(0, d) / .22); return clamp(1 - .30 * e(y) - .30 * e(H - y) - .26 * e(Math.min(x - x0, x1 - x) + Math.min(z - z0, z1 - z)), .2, 1); };
  const sc = shadeIn(X0, X1, Z0, Z1 + 9), sk = shadeIn(CX0, CX1, Z1 - 9, ZC), ex = V(1, 0, 0), ey = V(0, 1, 0), ez = V(0, 0, 1), nx = V(-1, 0, 0), nz = V(0, 0, -1);

  // ==== the cell: three walls and a ceiling. The window is a deep hole in the back wall, its sill slopes into the room
  const WA = .29, WB = .91, WY0 = 2.02, WY1 = 2.48, WD = .40;
  panel(wall, V(X0, 0, Z0), ex, ey, WA - X0, H, sc); panel(wall, V(WB, 0, Z0), ex, ey, X1 - WB, H, sc); panel(wall, V(WA, 0, Z0), ex, ey, WB - WA, WY0, sc); panel(wall, V(WA, WY1, Z0), ex, ey, WB - WA, H - WY1, sc);
  { const q = (P, s) => { wall.color(s, s, s); const a = V(...P[0]), n = V(...P[1]).sub(a).cross(V(...P[3]).sub(a)).normalize(); wall.quad(...P.map(p => wall.v(...p, n.x, n.y, n.z, p[0] + p[2], p[1]))); }, zo = Z0 - WD, a = WA + .05, b = WB - .05, y0 = WY0 + .13, y1 = WY1 - .02;
    q([[WA, WY0, Z0], [WB, WY0, Z0], [b, y0, zo], [a, y0, zo]], .80); q([[WB, WY1, Z0], [WA, WY1, Z0], [a, y1, zo], [b, y1, zo]], .45); q([[WA, WY1, Z0], [WA, WY0, Z0], [a, y0, zo], [a, y1, zo]], .6); q([[WB, WY0, Z0], [WB, WY1, Z0], [b, y1, zo], [b, y0, zo]], .6);
    // the bars of the window, and a frame of flat iron
    ir.color(.05, .055, .06); for (let i = 0; i < 5; i++) ir.tube([V(a + .05 + i * (b - a - .10) / 4, y0 - .02, Z0 - .24), V(a + .05 + i * (b - a - .10) / 4, y1 + .02, Z0 - .24)], .011, 8); ir.box(b - a + .04, .03, .012, (a + b) / 2, (y0 + y1) / 2 + .02, Z0 - .24, 1); }
  panel(wall, V(X0, 0, Z1), nz, ey, Z1 - Z0, H, sc); panel(wall, V(X1, 0, Z0), ez, ey, Z1 - Z0, H, sc);
  panel(wall, V(X0, H, Z1), ex, nz, X1 - X0, Z1 - Z0, (x, y, z) => .55 + .45 * clamp(Math.min(x - X0, X1 - x, z - Z0) / .5));
  // the skirting: a cove of cement, and two heating pipes along the back wall
  wall.color(.8, .8, .8); wall.box(X1 - X0, .09, .03, 0, .045, Z0 + .015, 1).box(.03, .09, Z1 - Z0, X0 + .015, .045, (Z0 + Z1) / 2, 1).box(.03, .09, Z1 - Z0, X1 - .015, .045, (Z0 + Z1) / 2, 1);
  ir.color(.33, .32, .28); for (const y of [.20, .34]) ir.tube([V(X0, y, Z0 + .07), V(X1, y, Z0 + .07)], .021, 10, 1, 1); ir.color(.10, .10, .10); for (const x of [-1.2, -.1, 1.0]) ir.box(.03, .24, .05, x, .27, Z0 + .04, 1);
  // a vent high in the left wall, and the old lamp of the cell on the ceiling: its glass is dark, nobody has changed the bulb
  ir.color(.07, .075, .08); ir.box(.012, .22, .34, X0 + .008, 2.45, -1.2, 1); for (let i = 0; i < 6; i++) ir.box(.02, .012, .30, X0 + .016, 2.37 + i * .032, -1.2, 1);
  ir.color(.12, .125, .13); ir.box(.34, .03, .16, .3, H - .015, .1, 1); at(ir, .3, H - .03, .1, 0, () => { ir.color(.10, .105, .11); for (const s of [-1, 0, 1]) ir.tube(arc(0, .075, -PI / 2, PI / 2, 8, (c, r, a) => V(s * .12, -Math.cos(a) * r, Math.sin(a) * r)), .004, 5); for (const z of [-.05, 0, .05]) ir.tube([V(-.15, -Math.sqrt(.075 * .075 - z * z), z), V(.15, -Math.sqrt(.075 * .075 - z * z), z)], .004, 5); });
  ch.color(.10, .11, .12); at(ch, .3, H - .03, .1, 0, () => ch.sheet(10, 6, (u, v) => { const a = (v - .5) * PI; return [mix(-.13, .13, u), -.055 * Math.cos(a), .055 * Math.sin(a)]; }, 1, 1));

  // ==== the corridor: it goes on to both sides. A back wall, two ends, the wall beside the cell, a ceiling
  panel(wall, V(CX1, 0, ZC), nx, ey, CX1 - CX0, H, sk, .45); panel(wall, V(CX0, 0, Z1), ez, ey, ZC - Z1, H, sk, .45); panel(wall, V(CX1, 0, ZC), nz, ey, ZC - Z1, H, sk, .45);
  panel(wall, V(CX0, 0, Z1), ex, ey, X0 - .16 - CX0, H, sk, .45); panel(wall, V(X1 + .16, 0, Z1), ex, ey, CX1 - X1 - .16, H, sk, .45);
  panel(wall, V(CX0, H, ZC), ex, nz, CX1 - CX0, ZC - Z1, (x, y, z) => .5 + .5 * clamp(Math.min(z - Z1, ZC - z) / .6), .6);
  // the ends of the cell walls, seen from the corridor
  for (const s of [-1, 1]) { wall.color(.7, .7, .7); wall.box(.16, H, .10, s * (X1 + .08), H / 2, Z1 - .05, 1); }
  wall.color(.8, .8, .8); wall.box(CX1 - CX0, .09, .03, 0, .045, ZC - .015, 1);
  // what keeps the sun and the sky out: black boxes behind every wall (one sees them only as the dark behind the window)
  dark.color(0, 0, 0); dark.box(.2, H + .6, 10, X0 - .13, H / 2, 1.5, 1).box(.2, H + .6, 10, X1 + .13, H / 2, 1.5, 1).box(10, .2, 10, 0, H + .13, 1.5, 1).box(10, .2, 10, 0, -.14, 1.5, 1);
  { const z = Z0 - WD - .06; dark.box(5, WY0 + .1, .1, 0, (WY0 + .1) / 2, z, 1).box(5, 1, .1, 0, WY1 + .5, z, 1).box(2.6, 3.2, .1, WA + .05 - 1.3, 1.5, z, 1).box(2.6, 3.2, .1, WB - .05 + 1.3, 1.5, z, 1); }
  dark.box(.2, H + .6, 5, CX0 - .12, H / 2, 4, 1).box(.2, H + .6, 5, CX1 + .12, H / 2, 4, 1).box(10, H + .6, .2, 0, H / 2, ZC + .12, 1).box(3, H + .6, .2, -3.2, H / 2, Z1 - .2, 1).box(3, H + .6, .2, 3.2, H / 2, Z1 - .2, 1);

  // ==== the bars. The same places as before, so the shadows of the old look and the story's pictures keep their sense
  ir.color(.085, .105, .10);
  for (let x = X0 + .06; x < X1; x += .118) { if (x > .30 && x < 1.30) { ir.tube([V(x, 2.14, Z1), V(x, H, Z1)], .0145, 10, 1, 1); continue; } ir.tube([V(x, 0, Z1), V(x, H, Z1)], .0145, 10, 1, 1); }
  // flat rails in pairs, the bars pass between them
  for (const y of [.06, 1.05, 2.12]) for (const s of [-1, 1]) ir.box(X1 - X0, .055, .008, 0, y, Z1 + s * .021, 1);
  ir.box(.07, H, .06, .28, H / 2, Z1, 1).box(.07, H, .06, 1.32, H / 2, Z1, 1).box(.05, H, .05, X0 + .025, H / 2, Z1, 1).box(.05, H, .05, X1 - .025, H / 2, Z1, 1);
  // hinges, and the plate that the bolt goes into
  for (const y of [.30, 1.05, 1.85]) ir.tube([V(1.29, y - .05, Z1 + .045), V(1.29, y + .05, Z1 + .045)], .017, 8); ir.color(.06, .06, .065).box(.025, .20, .075, .305, 1.05, Z1, 1);
  // the gate: the story turns W.gate. Its old bars are hidden, new ones hang in the same group
  const gate = new Build(); gate.color(.085, .105, .10); for (let i = 1; i < 8; i++) gate.tube([V(.045 - i * .122, .05, 0), V(.045 - i * .122, 2.08, 0)], .0145, 10, 1, 1);
  for (const y of [.05, 1.05, 2.08]) for (const s of [-1, 1]) gate.box(.98, .055, .008, -.49, y, s * .021, 1);
  gate.box(.05, 2.08, .04, -.02, 1.065, 0, 1).box(.05, 2.08, .04, -.96, 1.065, 0, 1);
  // the lock: a box of steel, a plate of brass with a keyhole on the inside, a bolt
  gate.color(.07, .075, .08).box(.17, .24, .075, -.875, 1.05, 0, 1); gate.color(.105, .08, .035).box(.07, .11, .004, -.875, 1.06, -.040, 1).box(.07, .11, .004, -.875, 1.06, .040, 1); gate.color(.01, .01, .01).box(.012, .030, .003, -.875, 1.055, -.0425, 1).box(.012, .030, .003, -.875, 1.055, .0425, 1);
  gate.color(.30, .30, .31).box(.05, .024, .024, -.985, 1.05, 0, 1);

  // ==== the bed
  at(ir, -1.25, 0, -.9, 0, () => {
    ir.color(.13, .15, .155); const r = .019;
    // head and foot: two legs joined by a round bow, with thin rods in it
    for (const [z, h] of [[-.95, .86], [.95, .64]]) { const P = [V(-.40, 0, z), V(-.40, h - .08, z), ...arc(0, .08, PI, PI / 2, 5, (c, q, a) => V(-.32 + Math.cos(a) * q, h - .08 + Math.sin(a) * q, z)), ...arc(0, .08, PI / 2, 0, 5, (c, q, a) => V(.32 + Math.cos(a) * q, h - .08 + Math.sin(a) * q, z)), V(.40, 0, z)]; ir.tube(P, r, 9, 1, 1); ir.tube([V(-.40, .36, z), V(.40, .36, z)], .014, 8); for (const x of [-.24, -.08, .08, .24]) ir.tube([V(x, .36, z), V(x, h - .005, z)], .008, 6); }
    // side rails of angle iron, and flat straps that carry the mattress
    for (const x of [-.40, .40]) ir.box(.035, .045, 1.9, x, .37, 0, 1).box(.008, .03, 1.9, x, .40, 0, 1); ir.color(.10, .11, .115); for (let i = 0; i < 9; i++) ir.box(.80, .004, .045, 0, .392, -.84 + i * .21, 1);
    // little feet
    ir.color(.05, .05, .05); for (const x of [-.40, .40]) for (const z of [-.95, .95]) ir.tube([V(x, 0, z), V(x, .03, z)], .026, 8);
  });
  at(cl, -1.25, 0, -.9, 0, () => {
    // the mattress: thin, it sags in the middle, striped ticking where the blanket leaves it bare
    const top = (x, z) => .505 - .018 * Math.exp(-(x * x) / .05 - (z - .1) * (z - .1) / .5) + .004 * noise(x * 9 + 3, z * 9);
    for (let i = 0; i < 20; i++) { const a = -.40 + i * .04, b = a + .04, c = i % 5 === 2 ? [.16, .20, .30] : i % 5 === 3 ? [.42, .40, .36] : [.50, .48, .42]; cl.color(...c); cl.sheet(1, 14, (u, v) => { const x = mix(a, b, u), z = mix(-.93, .93, v); return [x, top(x, z), z]; }, .2, 4, true); }
    cl.color(.40, .38, .33); cl.box(.80, .085, 1.86, 0, .452, 0, 2);
    // the pillow: soft, with a hollow where a head was
    cl.color(.52, .51, .47); cl.sheet(22, 16, (u, v) => { const x = mix(-.31, .31, u), z = mix(-.90, -.50, v), e = Math.pow(Math.max(0, Math.sin(u * PI) * Math.sin(v * PI)), .38), d = Math.exp(-((x - .04) * (x - .04) + (z + .70) * (z + .70)) / .010); return [x, .50 + .105 * e - .034 * d * e + .006 * e * Math.sin(x * 38 + z * 21) * (1 - d), z]; }, 1, 1, true);
    // the blanket: grey wool with one darker band. Folds across it, a soft roll where it was pushed back, pleats where it hangs over the side and the end
    const fold = (x, z) => { const a = 1 - Math.abs(Math.sin(x * 5.2 + z * 3.3 + 1.9 * noise(x * 2 + 3, z * 2))), b = 1 - Math.abs(Math.sin(z * 8.5 - x * 3.6 + 2.4 * noise(z * 3, x * 3 + 7))); return .026 * a * a * a * smooth(.25, .6, noise(x * 1.4 + 5, z * 1.4 + 1)) + .013 * b * b + .005 * noise(x * 24, z * 24); };
    const drape = (u, v) => { const x = mix(-.57, .57, u), z = mix(-.26, 1.06, v), ax = Math.abs(x), sx = Math.sign(x) || 1, over = Math.max(0, ax - .405), drop = Math.max(0, over - .018), oz = Math.max(0, z - .935), dz = Math.max(0, oz - .018);
      let y = top(clamp(x, -.4, .4), Math.min(z, .93)) + .012 + fold(x, z) * (1 - smooth(0, .05, drop + dz)); y += .030 * Math.sin(clamp(v / .09) * PI) * (1 - smooth(0, .03, drop));
      const px = sx * (Math.min(ax, .405) + Math.min(over, .018) + (drop > 0 ? .010 + .013 * Math.sin(z * 19 + sx * 2) * Math.min(1, drop * 14) : 0)), pz = Math.min(z, .935) + Math.min(oz, .018) + (dz > 0 ? .010 + .012 * Math.sin(x * 17) * Math.min(1, dz * 14) : 0);
      y -= drop * 1.85 + dz * 1.7 + (drop > 0 && dz > 0 ? .02 : 0); return [px, Math.max(y, .19), pz]; };
    for (const [v0, v1, c] of [[0, .10, [.20, .205, .215]], [.10, .19, [.34, .25, .09]], [.19, 1, [.20, .205, .215]]]) { cl.color(...c); cl.sheet(44, Math.max(4, Math.round(56 * (v1 - v0))), (u, v) => drape(u, mix(v0, v1, v)), 3, 3 * (v1 - v0), true); }
  });
  // ==== the basin on the right wall, its tap and its pipe; a small shelf with a tin cup
  at(ch, X1 - .20, 0, -1.9, -PI / 2, () => { ch.color(.58, .58, .55).turn([[.001, .73], [.12, .745], [.20, .84], [.215, .855], [.21, .80], [.11, .63], [.05, .52], [.001, .50]], 28, 1, 1); });
  ch.color(.50, .50, .47); ch.box(.02, .30, .46, X1 - .012, .98, -1.9, 1);
  ir.color(.30, .30, .30); ir.tube([V(X1 - .02, 1.02, -1.9), V(X1 - .17, 1.02, -1.9), V(X1 - .20, .99, -1.9), V(X1 - .20, .95, -1.9)], .011, 8); ir.tube([V(X1 - .06, 1.045, -1.9), V(X1 - .06, 1.075, -1.9)], .018, 7);
  ir.color(.17, .17, .16); ir.tube([V(X1 - .20, .50, -1.9), V(X1 - .20, .36, -1.9), V(X1 - .16, .30, -1.9), V(X1 - .10, .33, -1.9), V(X1 - .06, .40, -1.9), V(X1 - .02, .40, -1.9)], .02, 9); ir.tube([V(X1 - .03, 1.02, -1.78), V(X1 - .03, H, -1.78)], .012, 7);
  wd.color(.16, .11, .07); wd.box(.13, .022, .34, X1 - .065, 1.32, -1.05, 1); ir.color(.08, .08, .08); for (const z of [-1.18, -.92]) ir.box(.11, .012, .012, X1 - .06, 1.30, z, 1);
  at(ch, X1 - .07, 1.331, -1.10, 0, () => { ch.color(.50, .52, .55).turn([[.001, 0], [.034, 0], [.038, .075], [.040, .078], [.035, .076], [.031, .006], [.001, .006]], 16, 1, 1); });

  // ==== the corridor: the table, the chair, the desk lamp, and what they took from the hero
  const z = Z1 + 2.35;
  at(wd, -.75, 0, z, 0, () => { wd.color(.24, .16, .095).box(1.25, .035, .62, 0, .742, 0, 1); wd.color(.18, .12, .07).box(1.15, .10, .52, 0, .675, 0, 1); for (const x of [-.56, .56]) for (const q of [-.25, .25]) wd.box(.05, .72, .05, x, .36, q, 1); wd.box(1.07, .03, .03, 0, .16, .25, 1);
    // the chair
    wd.color(.17, .115, .07).box(.42, .035, .42, 0, .44, .62, 1); for (const x of [-.18, .18]) { wd.box(.035, .44, .035, x, .22, .44, 1); wd.box(.035, .98, .035, x, .49, .80, 1); } wd.box(.42, .16, .022, 0, .88, .815, 1).box(.42, .05, .022, 0, .66, .815, 1); });
  at(ir, -.75, 0, z, 0, () => {
    // the drawer pull, the lamp: a heavy foot, a bent arm, a shade of green enamel
    ir.color(.35, .30, .17); ir.tube([V(-.05, .67, -.262), V(-.05, .67, -.285), V(.05, .67, -.285), V(.05, .67, -.262)], .006, 6);
    ir.color(.05, .10, .08).turn([[.001, .785], [.07, .78], [.085, .765], [.085, .76]], 20, 1, 1); });
  at(ir, -1.17, 0, z - .08, 0, () => { ir.color(.05, .10, .08).turn([[.001, .790], [.06, .786], [.085, .768], [.088, .760]], 22, 1, 1); ir.color(.30, .26, .15).tube([V(0, .78, 0), V(0, 1.06, -.02), V(.03, 1.15, .0), V(.075, 1.19, .025)], .009, 8); });
  at(ir, -1.09, 1.165, z - .04, 0, () => { ir.color(.04, .15, .10).turn([[.022, .065], [.05, .05], [.118, -.035], [.122, -.045]], 24, 1, 1); }, .3, -.25);
  // the tray with his things: two shoelaces, and the umbrella with its broken rib. The headphones (W.hp) lie in it
  at(ir, -.42, .76, z - .22, .06, () => { ir.color(.16, .17, .18); ir.box(.50, .006, .30, 0, .004, 0, 1); for (const s of [-1, 1]) ir.box(.50, .028, .008, 0, .016, s * .15, 1).box(.008, .028, .30, s * .25, .016, 0, 1); });
  at(cl, -.42, .772, z - .22, .06, () => { cl.color(.42, .40, .34); for (const [cx, cz, r0] of [[-.15, .05, .030], [-.16, -.06, .026]]) { const P = []; for (let i = 0; i <= 40; i++) { const a = i * .42, r = r0 + i * .0009; P.push(V(cx + Math.cos(a) * r, .004 + (i % 7) * .0006, cz + Math.sin(a) * r)); } cl.tube(P, .0028, 5, 1, 1); } });
  at(cl, -.74, .79, z - .03, .12, () => { cl.color(.055, .06, .09); const P = [], Rr = []; for (let i = 0; i <= 12; i++) { const t = i / 12; P.push(V(mix(-.27, .24, t), .004 + .006 * Math.sin(t * 9), 0)); Rr.push(.012 + .022 * Math.sin(Math.min(1, t * 1.25) * PI) * (.8 + .25 * Math.sin(t * 23))); } cl.tube(P, Rr, 9, 2, 2); });
  at(ir, -.74, .79, z - .03, .12, () => { ir.color(.22, .22, .23); ir.tube([V(-.31, .004, 0), V(.27, .004, 0)], .0045, 6); ir.tube([V(.02, .02, .0), V(.10, .05, .05), V(.19, .035, .10)], .0025, 5); ir.color(.10, .07, .05); ir.tube([V(.27, .004, 0), V(.33, .004, 0), V(.365, .0, .03), V(.35, .0, .06)], .011, 7); });
  // the book of the officer, a pen, a mug
  wd.color(.09, .10, .13); at(wd, -.80, .76, z + .10, -.05, () => { wd.box(.36, .022, .25, 0, .011, 0, 1); }); cl.color(.60, .58, .50); at(cl, -.80, .783, z + .10, -.05, () => { for (const s of [-1, 1]) cl.sheet(6, 2, (u, v) => [s * mix(.005, .17, u), .004 + .007 * Math.sin(u * PI) * (1 - u * .4), mix(-.115, .115, v)], 1, 1, s > 0); });
  ir.color(.03, .03, .04); at(ir, -.62, .778, z + .12, .5, () => ir.tube([V(-.06, 0, 0), V(.07, 0, 0)], .0042, 6));
  at(ch, -.30, .76, z + .16, 0, () => { ch.color(.44, .47, .50).turn([[.001, 0], [.036, 0], [.040, .085], [.042, .088], [.037, .086], [.033, .006], [.001, .006]], 18, 1, 1); });
  ir.color(.44, .47, .50); at(ir, -.30, .76, z + .16, .7, () => ir.tube(arc(0, .026, -PI / 2, PI / 2, 8, (c, r, a) => V(.038 + Math.cos(a) * r, .045 + Math.sin(a) * r, 0)), .005, 6));
  // on the back wall: a board with keys, a round case for the clock, a red bucket of sand, two pipes under the ceiling, a bench at the far end
  wd.color(.15, .10, .06).box(.62, .40, .02, -2.05, 1.52, ZC - .012, 1); for (let i = 0; i < 6; i++) { const x = -2.30 + i * .10; ir.color(.30, .30, .30).tube([V(x, 1.62, ZC - .02), V(x, 1.62, ZC - .045), V(x, 1.635, ZC - .05)], .003, 5); if (i === 2) continue; ir.color(.36, .29, .13); at(ir, x, 1.62, ZC - .045, 0, () => { ir.tube(arc(0, .016, 0, PI * 2, 10, (c, r, a) => V(Math.cos(a) * r, -.016 + Math.sin(a) * r, 0)), .003, 5); ir.box(.007, .075, .004, 0, -.07, 0, 1).box(.018, .012, .004, .008, -.10, 0, 1); }, 0, (R() - .5) * .25); }
  at(ir, .75, 2.15, ZC, 0, () => { ir.color(.06, .06, .065); ir.tube(arc(0, .245, 0, PI * 2, 30, (c, r, a) => V(Math.cos(a) * r, Math.sin(a) * r, -.02)), .020, 7); });
  at(ir, 1.75, 0, ZC - .16, 0, () => { ir.color(.42, .05, .04).turn([[.001, 1.02], [.105, 1.02], [.135, 1.27], [.140, 1.275], [.130, 1.27], [.10, 1.03]], 20, 1, 1); ir.color(.07, .07, .07).tube(arc(0, .135, 0, PI, 10, (c, r, a) => V(Math.cos(a) * r, 1.27 + Math.sin(a) * .16, 0)), .005, 5); ir.box(.03, .03, .16, 0, 1.44, .08, 1); });
  at(cl, 1.75, 0, ZC - .16, 0, () => { cl.color(.42, .38, .30); cl.sheet(10, 4, (u, v) => { const a = u * PI * 2, r = v * .128; return [Math.cos(a) * r, 1.245 + .012 * (1 - v), Math.sin(a) * r]; }, 1, 1, true); });
  ir.color(.30, .29, .26); for (const [y, q] of [[2.72, .10], [2.60, .13]]) ir.tube([V(CX0, y, ZC - q), V(CX1, y, ZC - q)], .024, 9, 1, 1); ir.color(.08, .08, .08); for (let x = -3.6; x < 4; x += 1.8) ir.box(.03, .22, .16, x, 2.68, ZC - .08, 1);
  at(wd, 3.1, 0, ZC - .24, 0, () => { wd.color(.20, .135, .08).box(1.5, .045, .30, 0, .44, 0, 1); for (const x of [-.65, .65]) wd.box(.05, .42, .26, x, .21, 0, 1); wd.box(1.3, .05, .03, 0, .22, 0, 1); });
  // a steel door at the left end, with a small pane of wired glass that is lit from the room behind it
  at(ir, CX0 + .03, 0, 4.1, PI / 2, () => { ir.color(.11, .14, .15).box(.98, 2.06, .045, 0, 1.03, 0, 1); ir.color(.07, .08, .085).box(1.12, .07, .08, 0, 2.10, 0, 1); for (const s of [-1, 1]) ir.box(.07, 2.10, .08, s * .525, 1.05, 0, 1); ir.color(.32, .30, .22).tube([V(.36, 1.02, .03), V(.36, 1.02, .07), V(.36, 1.14, .07), V(.36, 1.14, .03)], .009, 6); for (const y of [.35, 1.75]) for (const x of [-.40, .40]) ir.tube([V(x, y, .02), V(x, y, .03)], .012, 6); ir.color(.06, .06, .06).box(.24, .02, .06, 0, 1.79, .0, 1).box(.24, .02, .06, 0, 1.49, .0, 1).box(.02, .30, .06, -.12, 1.64, .0, 1).box(.02, .30, .06, .12, 1.64, .0, 1); });
  at(gl, CX0 + .03, 0, 4.1, PI / 2, () => { gl.color(.16, .24, .36); const q = gl; q.quad(q.v(-.11, 1.50, .024, 0, 0, 1, 0, 0), q.v(.11, 1.50, .024, 0, 0, 1, 1, 0), q.v(.11, 1.78, .024, 0, 0, 1, 1, 1), q.v(-.11, 1.78, .024, 0, 0, 1, 0, 1)); });

  // ==== the hard lamp: a dish of enamel on a rod from the ceiling, turned at the cell. A cage of wire before the bulb
  const dir = AIM.clone().sub(LAMP).normalize();
  ir.color(.09, .09, .09); ir.tube([V(LAMP.x, H, LAMP.z + .10), V(LAMP.x, LAMP.y + .10, LAMP.z + .10), V(LAMP.x, LAMP.y + .02, LAMP.z + .07)], .012, 8); at(ir, LAMP.x, H, LAMP.z + .10, 0, () => ir.turn([[.001, -.03], [.05, -.03], [.06, 0]], 14, 1, 1));
  // the cable: along the ceiling to the back wall, down to a switch
  ir.color(.05, .05, .05); ir.tube([V(LAMP.x, H - .012, LAMP.z + .10), V(LAMP.x, H - .012, ZC - .02), V(LAMP.x, 1.42, ZC - .02)], .009, 6); ir.color(.14, .14, .13).box(.09, .13, .05, LAMP.x, 1.38, ZC - .025, 1);
  along(ir, LAMP.clone().addScaledVector(dir, -.02), dir, () => { ir.color(.04, .12, .09); ir.turn([[.001, -.115], [.05, -.11], [.12, -.07], [.175, .0], [.185, .012]], 26, 1, 1); ir.color(.08, .08, .08); for (const y of [.03, .075]) ir.tube(arc(0, y < .05 ? .16 : .10, 0, PI * 2, 18, (c, r, a) => V(Math.cos(a) * r, y, Math.sin(a) * r)), .0035, 5); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; ir.tube([V(Math.cos(a) * .178, .008, Math.sin(a) * .178), V(Math.cos(a) * .16, .03, Math.sin(a) * .16), V(Math.cos(a) * .10, .075, Math.sin(a) * .10), V(0, .085, 0)], .0035, 5); } });
  // the inside of the dish is white enamel in the light of its own bulb, and the bulb
  along(gl, LAMP.clone().addScaledVector(dir, -.02), dir, () => { gl.color(1.5, 1.12, .66); gl.sheet(24, 5, (u, v) => { const P = [[.001, -.108], [.05, -.103], [.12, -.063], [.172, .004]], kx = v * 3, i = Math.min(2, Math.floor(kx)), f = kx - i, r = mix(P[i][0], P[i + 1][0], f), y = mix(P[i][1], P[i + 1][1], f), a = u * PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, 1, 1, false); gl.color(15, 11.5, 6.2); gl.sheet(10, 8, (u, v) => { const a = u * PI * 2, b = v * PI; return [Math.sin(b) * Math.cos(a) * .032, -.045 + Math.cos(b) * .042, Math.sin(b) * Math.sin(a) * .032]; }, 1, 1, true); });
  // the bulb of the desk lamp
  at(gl, -1.09, 1.10, z - .03, 0, () => { gl.color(3.4, 2.3, 1.2); gl.turn([[.001, .02], [.045, 0], [.045, -.03], [.001, -.045]], 14, 1, 1); });

  // ==== meshes: one for each kind of surface
  const M = { wall: wallM(), iron: ironM(), glow: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), dark: new T.MeshBasicMaterial({ color: 0x000000 }) };
  const add = (b, m, o = {}) => { const e = b.mesh(m, o); e.userData.soft = 1; e.userData.look2 = 1; G.add(e); return e; };
  add(wall, M.wall); add(ir, M.iron); add(cl, S.cloth); add(wd, S.wood); add(ch, S.china); add(gl, M.glow, { cast: false, receive: false }); const blk = add(dark, M.dark, { receive: false });
  const gm = gate.mesh(M.iron); gm.userData.soft = 1;

  // ==== now the old set leaves. Everything that the story moves stays: the gate group, the chalk, the scratches, the clock face, the headphones
  for (const k of ['plaster', 'iron', 'cloth', 'wood', 'china', 'burnt', 'stone', 'paint', 'lampglass']) if (W[k]) W[k].visible = false;
  for (const c of W.gate.children) c.visible = false; W.gate.add(gm);
  { const old = W.ground; if (old) { old.parent?.remove(old); const i = W.hide.indexOf(old); if (i >= 0) W.hide.splice(i, 1); old.geometry.dispose(); old.material.dispose(); } const f = floor(S, W, CX0, CX1, Z0 - .02, ZC + .02, FLOOR, { max: 4, mix: .78 }); f.userData.soft = 1; G.add(f); }
  scene.add(G); W.hide.push(blk);
  scene.traverse(o => { const g = o.geometry?.parameters, m = o.material; if (!o.isMesh || !g || g.width !== 1.5 || g.height !== .9 || !m?.map?.image?.getContext) return; const a = m.map.image, c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const x = c.getContext('2d'); for (let i = 0; i < 4; i++) x.drawImage(a, 0, 0);
    const t = m.map.clone(); t.image = c; t.needsUpdate = true; o.material = m.clone(); o.material.map = t; o.material.color.setScalar(1.9); o.material.emissive.setScalar(.06); o.material.emissiveMap = t; o.userData.look2 = 1; });

  // ==== light
  // the moon: low, so that its patch with the bars of the window lies on the right wall, on the marks that other people scratched there
  W.SUN.set(-1.15, .66, -2.70).normalize(); W.sun.position.copy(W.SUN).multiplyScalar(150).add(V(0, 1, 0)); W.sun.target.position.set(0, 1, 0); W.sun.color.setRGB(...C2.moonC); W.sun.intensity = C2.moon;
  // the hard lamp
  const sp = new T.SpotLight(new T.Color(...C2.lampC), C2.lamp, 13, C2.angle, .28, 1.5); sp.position.copy(LAMP); sp.target.position.copy(AIM); sp.castShadow = true;
  { const n = Math.min(2048, Q.shadow || 2048); sp.shadow.mapSize.set(n, n); sp.shadow.camera.near = .30; sp.shadow.camera.far = 9.5; sp.shadow.bias = -.0007; sp.shadow.normalBias = .010; sp.shadow.radius = 1.1; }
  G.add(sp, sp.target);
  // what the lamp throws back from its dish into the corridor, the cold of the window, and the old lamps
  let spill = null; scene.traverse(o => { if (o.isPointLight && o !== W.lampL && o !== W.top && o !== W.key) spill = o; });
  if (spill) { spill.position.set(LAMP.x, LAMP.y - .15, LAMP.z + .25); spill.intensity = C2.spill; spill.distance = 5.5; spill.color.setRGB(1, .78, .52); }
  const win = new T.SpotLight(new T.Color(.42, .58, 1), C2.win, 7, .85, .9, 1.4); win.position.set(.6, 2.3, Z0 - .2); win.target.position.set(.2, .2, .6); G.add(win, win.target);
  // the officer at his desk was too dim to read the face: the light of the desk lamp, thrown back by the open book, falls on it. A small warm lamp in front of the chair, no shadow
  { const o = W.cast?.o1 || { x: -.75, z: 4.97 }, fl = new T.PointLight(new T.Color(1, .84, .62), C2.face, 2.3, 1.6); fl.position.set(o.x + .42, 1.42, o.z - .78); fl.castShadow = false; G.add(fl); M.face = fl; }
  // a little light everywhere, so that the bed and the floor can be read on a small screen in daylight
  { const h = new T.HemisphereLight(new T.Color(.50, .60, .85), new T.Color(.26, .21, .16), C2.fill); G.add(h); M.fill = h; }
  if (W.top) W.top.intensity = 0;
  if (W.lampL) { W.lampL.castShadow = false; W.lampL.intensity = C2.desk; W.lampL.distance = 3.4; W.lampL.position.set(-1.09, 1.02, z - .03); }
  // the story's own lamp for close pictures stays, but it moves: it stood in front of the face, beside the camera, and made it flat. Now it comes from the side of the corridor lamp and has its colour, so a face has a lit cheek and a dark one
  if (W.key) W.key.color.setRGB(1, .80, .56);
  { const a = V(), b = V(); W.up.push(() => { const o = W.shot, l = W.key; if (!l || W.fight || !o?.lit) return; a.copy(LAMP).sub(o.q).normalize(); b.copy(o.p).sub(o.q).normalize(); l.position.copy(o.q).addScaledVector(a, .80).addScaledVector(b, .50); l.position.y = Math.max(l.position.y, o.q.y + .22); l.intensity = o.lit * C2.key; }); }

  // ==== dust in the beam
  const U = { tSh: { value: null }, mSh: { value: new T.Matrix4() }, on: { value: 0 }, lp: { value: LAMP.clone() }, ld: { value: dir.clone() }, col: { value: new T.Vector3(...C2.lampC) }, t: { value: 0 }, k: { value: .5 * C2.dust }, tD: { value: null }, res: { value: new T.Vector2(1, 1) }, nf: { value: new T.Vector2(.1, 100) }, fwd: { value: V(0, 0, -1) }, dOn: { value: 0 }, cosO: { value: Math.cos(C2.angle) }, cosI: { value: Math.cos(C2.angle * .72) }, b0: { value: V(X0 - .1, .01, Z0) }, b1: { value: V(X1 + .1, H, LAMP.z + .3) } };
  const LIT = `uniform sampler2D tSh; uniform mat4 mSh; uniform vec3 lp,ld; uniform float on,cosO,cosI;
    #include <packing>
    float beam(vec3 p,out vec3 L,out float d){ L=p-lp; d=length(L); L/=d; float cone=smoothstep(cosO,cosI,dot(L,ld)); if(cone<=0.) return 0.; vec4 h=mSh*vec4(p,1.); vec3 q=h.xyz/h.w; float lit=1.; if(on>.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.) lit=step(q.z-.0012,unpackRGBAToDepth(texture2D(tSh,q.xy))); return cone*lit/(1.+d*d*.22); }`;
  const vol = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW; uniform vec3 col,b0,b1,fwd; uniform float t,k,dOn; uniform sampler2D tD; uniform vec2 res,nf; ${LIT}
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
      void main(){ vec3 ro=cameraPosition, rd=normalize(vW-ro); rd+=step(abs(rd),vec3(1e-5))*2e-5; vec3 i0=(b0-ro)/rd, i1=(b1-ro)/rd, mn=min(i0,i1), mx=max(i0,i1); float tn=max(max(mn.x,mn.y),max(mn.z,0.)), tf=min(mx.x,min(mx.y,mx.z)); if(dOn>.5){ float dz=texture2D(tD,gl_FragCoord.xy/res).x; tf=min(tf,-perspectiveDepthToViewZ(dz,nf.x,nf.y)/max(dot(rd,fwd),.01)); } if(tf<=tn) discard;
        const int N=32; float dt=(tf-tn)/float(N), j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+fract(t)*17.)*43758.5453), s=0.;
        for(int i=0;i<N;i++){ vec3 p=ro+rd*(tn+(float(i)+j)*dt), L; float d, b=beam(p,L,d); if(b<=0.) continue;
          float dust=.50+1.1*n3(p*1.9+vec3(t*.035,-t*.02,t*.03))*n3(p*4.6+vec3(0.,t*.05,t*.02)), ph=.42+1.5*pow(max(dot(rd,-L),0.),5.); s+=b*dust*ph; }
        gl_FragColor=vec4(col*s*dt*k,1.); }` }));
  vol.scale.set(X1 - X0 + .2, H - .01, LAMP.z + .3 - Z0); vol.position.set(0, (H + .01) / 2, (Z0 + LAMP.z + .3) / 2); vol.frustumCulled = false; vol.renderOrder = 50; vol.castShadow = vol.receiveShadow = false; vol.userData.soft = 1; G.add(vol); W.hide.push(vol);
  // the dust must never lie over somebody who stands in front of it: just before the beam is drawn, the room is drawn once more, depth only, and the beam stops there
  { const dT = new T.WebGLRenderTarget(4, 4, { depthTexture: new T.DepthTexture(4, 4), minFilter: T.NearestFilter, magFilter: T.NearestFilter }), dM = new T.MeshBasicMaterial({ colorWrite: false }), sz = new T.Vector2(); let busy = 0, fr = -1;
    vol.onBeforeRender = (r, sc, camera) => { if (busy || !camera.isPerspectiveCamera) return; const f = r.info.render.frame; if (f === fr) return; fr = f; const rt = r.getRenderTarget(); if (rt) sz.set(rt.width, rt.height); else r.getDrawingBufferSize(sz); if (dT.width !== sz.x || dT.height !== sz.y) dT.setSize(sz.x, sz.y);
      busy = 1; const hid = W.hide.filter(o => o.visible), om = sc.overrideMaterial, sh = r.shadowMap.needsUpdate, au = r.shadowMap.autoUpdate; for (const o of hid) o.visible = false; sc.overrideMaterial = dM; r.shadowMap.needsUpdate = false; r.shadowMap.autoUpdate = false;
      try { r.setRenderTarget(dT); r.render(sc, camera); } finally { r.setRenderTarget(rt); sc.overrideMaterial = om; r.shadowMap.needsUpdate = sh; r.shadowMap.autoUpdate = au; for (const o of hid) o.visible = true; busy = 0; }
      U.tD.value = dT.depthTexture; U.res.value.copy(sz); U.nf.value.set(camera.near, camera.far); camera.getWorldDirection(U.fwd.value); U.dOn.value = 1; };
    W.cell2d = dT; }
  // single motes that drift, bright only where the lamp reaches them
  { const n = 420, p = new Float32Array(n * 3), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = mix(X0 + .05, X1 - .05, R()); p[i * 3 + 1] = mix(.15, H - .2, R()); p[i * 3 + 2] = mix(Z0 + .1, Z1 + 1.2, R()); a[i * 3] = R() * 6.28; a[i * 3 + 1] = .5 + R(); a[i * 3 + 2] = .4 + R() * .9; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aR', new T.BufferAttribute(a, 3));
    const m = new T.ShaderMaterial({ uniforms: { ...U, px: { value: 1 }, kM: { value: C2.motes } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 aR; varying float vL; uniform float t,px,kM; ${LIT}
        void main(){ vec3 p=position+vec3(sin(t*.11*aR.y+aR.x),sin(t*.07*aR.y+aR.x*1.7)*.6-fract(t*.004*aR.y+aR.x)*.25,cos(t*.09*aR.y+aR.x*2.3))*.22; vec3 L; float d; vL=beam(p,L,d)*(.55+.45*sin(t*1.7*aR.y+aR.x*5.))*kM; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(px*aR.z*.0075/max(.2,-mv.z),1.,6.); }`,
      fragmentShader: `varying float vL; uniform vec3 col; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(col*vL*2.6*smoothstep(.5,.1,r),1.); }` });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 51; pts.userData.soft = 1; G.add(pts); W.hide.push(pts); W.up.push(() => { const s = renderer.getDrawingBufferSize(new T.Vector2()); m.uniforms.px.value = s.y; }); }
  // a soft glow round the bulb
  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.2, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const sm = new T.SpriteMaterial({ map: new T.CanvasTexture(c), color: new T.Color(...C2.lampC).multiplyScalar(.55), blending: T.AdditiveBlending, depthWrite: false, transparent: true }), h = new T.Sprite(sm); h.position.copy(LAMP).addScaledVector(dir, .05); h.scale.setScalar(1.25); h.userData.soft = 1; G.add(h); W.hide.push(h); }
  W.up.push(t => { U.t.value = t; const map = sp.shadow.map; U.tSh.value = map ? map.texture : null; U.on.value = map ? 1 : 0; U.mSh.value.copy(sp.shadow.matrix); });

  // small things and worn surfaces of the new look (clutter.js, patina.js); this also tells the people that they stand in a place of the new look
  try { clutter2('cell', { scene, W }); } catch (e) { console.warn('cell2: no small things', e); }
  W.cell2 = { G, sp, win, vol, U, M, C2 };
  return W;
}
