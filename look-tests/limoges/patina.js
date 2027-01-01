// Surfaces with a history (pilot of the new look). A wall is never one colour and one shine from end to end:
//   no two metres alike (slow patches of lighter and darker, so that a tiled photograph does not repeat),
//   rain streaks that run down a wall from above, splash and green at its foot,
//   worn places shine a little, dusty places do not (the roughness moves with the same patches),
//   a fine relief of a few millimetres near the camera.
// It is laid over a material that exists: the old shader runs first, then these lines. Nothing is drawn twice, no texture is loaded.
// Only called from clutter.js, so only with the new look and only in the pilot places. Strengths for a place: PLACE below.
// How to bring it to a new place: one row in PLACE, and that place calls clutter2(id, { scene, W }).
import * as T from './lib/three.module.min.js';
// breakup, streaks, foot, relief | height of the ground, roughness, green at the foot, streaks begin this high above the ground
const PLACE = {
  street: { a: [.30, .60, .95, 1.5], b: [0, 1, 1, .5], keys: ['stone', 'rubble', 'brick', 'plaster', 'wood', 'paint', 'slate'], chip: { paint: .85, wood: .30 } },
  school: { a: [.28, .60, .95, 1.3], b: [0, 1, 1.4, .3], scene: 1 },
  roof: { a: [.24, .60, .90, 1.3], b: [0, 1, .5, .35], keys: ['room', 'paint', 'iron'], chip: { paint: .55 } },
  newyork: { a: [.17, .55, .85, 1.3], b: [.14, 1, .3, .6], keys: ['stone', 'rubble', 'brick', 'plaster', 'wood', 'paint', 'slate'] },
  reunion: { a: [.22, .50, .70, 1.2], b: [2.3, 1, .6, .5], keys: ['paint', 'wood', 'stone', 'rubble'], chip: { paint: .5 } },
  // the take-off: no key. This wear is drawn in the space of the world, and the land of the take-off turns and sinks under the ship: it would swim. liftoff2.js paints its own wear in the space of the land
  liftoff: { a: [.22, .50, .80, 1.3], b: [-1.62, 1, 1.2, .6], keys: [] },
  darkhome: { a: [.14, .16, .55, 1.2], b: [0, 1, .8, .5], keys: ['stone', 'rubble', 'brick', 'plaster', 'wood', 'slate'] },
  // no 'slate' here: with it the underside of the shed roofs turns black in the puddles that mirror them
  china: { a: [.30, .60, .95, 1.4], b: [0, 1, .5, .4], keys: ['stone', 'brick', 'plaster', 'wood'] },
  // the cell: walls, bars and floor paint their own wear (cell2.js); only wood and cloth take a little from here
  cell: { a: [.22, .0, .0, 1.2], b: [0, 1, 0, 9], keys: ['wood', 'cloth'] },
  // Mafate: no key. The path climbs and falls by sixteen metres, and this wear knows only one height of the ground; mafate2.js paints the wear of its ground itself
  mafate: { a: [.22, .50, .70, 1.2], b: [0, 1, .6, .5], keys: [] },
  wish: { a: [.26, .55, .90, 1.3], b: [0, 1, 1.2, .4], keys: ['plaster', 'brick', 'wood', 'paint', 'slate', 'stone'], chip: { paint: .6, wood: .25 } },
  // wave 2, Beaubreuil by day (beau2.js): concrete with rain streaks and a dark foot, painted bands that have lost a little
  beaubreuil: { a: [.22, .40, .75, 1.3], b: [0, 1, .7, .5], keys: ['stone', 'plaster', 'brick', 'paint', 'slate', 'wood'], chip: { paint: .14 } },
  last: { a: [.22, .40, .75, 1.3], b: [0, 1, .7, .5], keys: ['stone', 'plaster', 'brick', 'paint', 'slate', 'wood'], chip: { paint: .14 } },
  after: { a: [.22, .40, .75, 1.3], b: [0, 1, .7, .5], keys: ['stone', 'plaster', 'brick', 'paint', 'slate', 'wood'], chip: { paint: .14 } },
  // the home in London: only what stands outside in the rain. Inside, london2.js lays its own marks (the wood of the floor must not go green)
  london: { a: [.16, .34, .50, 1.0], b: [0, 1, .45, .5], keys: ['brick', 'stone', 'slate'] },
};
const PARS = `
uniform vec4 uH2, uH2b; uniform float uH2c; varying vec3 vH2, vH2n;
float h2h(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float h2n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2h(i),h2h(i+vec2(1.,0.)),f.x),mix(h2h(i+vec2(0.,1.)),h2h(i+vec2(1.,1.)),f.x),f.y); }
float h2f(vec2 p){ return h2n(p)*.55+h2n(p*2.13+7.1)*.30+h2n(p*4.7+3.3)*.15; }
float h2h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float h2n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h2h3(i),h2h3(i+vec3(1.,0.,0.)),f.x),mix(h2h3(i+vec3(0.,1.,0.)),h2h3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h2h3(i+vec3(0.,0.,1.)),h2h3(i+vec3(1.,0.,1.)),f.x),mix(h2h3(i+vec3(0.,1.,1.)),h2h3(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
float h2f3(vec3 p){ return h2n3(p)*.6+h2n3(p*2.13+7.1)*.4; }
vec3 h2q(){ vec3 n=normalize(vH2n); float wall=1.-smoothstep(.35,.75,abs(n.y)); float al=vH2.z*n.x-vH2.x*n.z; return vec3(mix(vH2.xz,vec2(al,vH2.y),wall),wall); }
`;
const TONE = `
{ vec3 q3=h2q(); vec2 q=q3.xy; float wall=q3.z, hy=vH2.y-uH2b.x;
  float big=h2f3(vH2*.31+3.7), mid=h2f3(vH2*1.9+11.), fine=h2n3(vH2*17.+5.);
  float st=smoothstep(.44,.74,h2f(vec2(q.x*4.3,q.y*.28)+1.3))*wall*smoothstep(uH2b.w,uH2b.w+1.6,hy);
  float foot=wall*smoothstep(1.05,.0,hy+(mid-.5)*.9), gd=(1.-wall)*smoothstep(.50,.74,h2f3(vH2*.8+21.));
  vec3 c=diffuseColor.rgb; c*=mix(1.-uH2.x,1.+uH2.x*.45,big)*mix(1.-uH2.x*.35,1.+uH2.x*.2,mid);
  c*=1.-uH2.y*st*(.55+.45*fine); c*=1.-uH2.x*.9*gd;
  if(uH2c>0.){ float ch=smoothstep(.60,.66,h2f3(vH2*9.+2.))*smoothstep(.42,.60,h2f3(vH2*1.6+5.)); c=mix(c,vec3(.50,.46,.40)*(.55+.45*fine),ch*uH2c); }
  c=mix(c,c*vec3(.50,.55,.42)+vec3(.006,.011,.003)*uH2b.z*smoothstep(.45,.7,mid),foot*uH2.z);
  diffuseColor.rgb=c;
  roughnessFactor=clamp(roughnessFactor+uH2b.y*((big-.5)*.50+(fine-.5)*.20)+st*uH2.y*.12-foot*uH2.z*.10-gd*.22,.05,1.); }
`;
const BUMP = `
{ float k=uH2.w*smoothstep(15.,2.5,length(vViewPosition))*.006;
  float hg=h2n3(vH2*23.)*.6+h2n3(vH2*61.+9.)*.4; vec2 dh=vec2(dFdx(hg),dFdy(hg))*k;
  vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
  normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2)); }
`;
function wrap(m, u) {
  if (!m || m.userData.h2 || !m.isMeshStandardMaterial) return 0;
  const old = m.onBeforeCompile, k0 = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = function (s, r) {
    old?.call(this, s, r); const v = s.vertexShader, f = s.fragmentShader;
    if (!v.includes('#include <common>') || !v.includes('#include <project_vertex>') || !f.includes('#include <common>') || !f.includes('#include <metalnessmap_fragment>')) return;
    s.uniforms.uH2 = u.a; s.uniforms.uH2b = u.b; s.uniforms.uH2c = u.c || { value: 0 };
    s.vertexShader = v.replace('#include <common>', '#include <common>\nvarying vec3 vH2, vH2n;').replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 h2p=vec4(transformed,1.); vec3 h2m=objectNormal;
#ifdef USE_INSTANCING
  h2p=instanceMatrix*h2p; h2m=mat3(instanceMatrix)*h2m;
#endif
  vH2=(modelMatrix*h2p).xyz; vH2n=mat3(modelMatrix)*h2m; }`);
    let g = f.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <metalnessmap_fragment>', TONE + '\n#include <metalnessmap_fragment>');
    if (g.includes('#include <emissivemap_fragment>')) g = g.replace('#include <emissivemap_fragment>', BUMP + '\n#include <emissivemap_fragment>');
    s.fragmentShader = g;
  };
  m.customProgramCacheKey = () => k0 + '|h2c'; m.userData.h2 = 1; m.needsUpdate = true; return 1;
}
// o: { scene, W }. Gives back how many materials have a history now
export function patina2(id, o) {
  const P = PLACE[id]; if (!P) return 0; const u = { a: { value: new T.Vector4(...P.a) }, b: { value: new T.Vector4(...P.b) } }, W = o.W; let n = 0;
  for (const k of P.keys || []) n += wrap(W.S?.[k], P.chip?.[k] ? { ...u, c: { value: P.chip[k] } } : u);
  if (P.scene) { const skip = new Set([...(W.soft || []), ...(W.hide || []), W.ground].filter(Boolean)); const walk = e => { if (skip.has(e) || e.userData.soft || e.userData.look2) return; if (e.isMesh && !e.isSkinnedMesh && !e.isInstancedMesh) { const m = e.material; if (m && !Array.isArray(m) && !m.transparent && !m.alphaTest && m.map && !(m.emissiveIntensity > 1.5 && m.emissiveMap)) n += wrap(m, u); } for (const c of e.children) walk(c); }; walk(o.scene); }
  return n;
}
