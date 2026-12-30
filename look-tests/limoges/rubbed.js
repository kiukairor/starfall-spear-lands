// Wear with a reason. Edges that hands and shoulders touch are rubbed, and the lowest hand of a wall is dirty from rain and shoes. Everywhere at once: it is written into the light of three.js itself.
// Only for things built from photographs (they have a picture and colours in the points). People, cars, glass and metal are left alone.
import * as T from './lib/three.module.min.js';
const plain = T.ShaderChunk.lights_physical_fragment;
const code = (rub, dirt) => `
#if defined( USE_MAP ) && defined( USE_COLOR ) && ! defined( USE_TRANSMISSION )
{ float wD=length(vViewPosition); if(wD<14.&&metalnessFactor<.4){ vec3 wN=normalize(vNormal); vec3 wW=cameraPosition-(vViewPosition*mat3(viewMatrix)); float wF=1.-smoothstep(8.,14.,wD);
  // how round is the surface here? a soft edge of a few millimetres is very round, a wall is not
  float wC=length(fwidth(wN))/max(length(fwidth(vViewPosition)),1e-5); float wE=smoothstep(28.,75.,wC)*(1.-smoothstep(420.,700.,wC));
  vec3 wP=wW*vec3(9.,7.,9.); vec3 wI=floor(wP),wG=fract(wP); wG=wG*wG*(3.-2.*wG);
  #define WH(o) fract(sin(dot(wI+o,vec3(127.1,311.7,74.7)))*43758.5453)
  float wK=mix(mix(mix(WH(vec3(0,0,0)),WH(vec3(1,0,0)),wG.x),mix(WH(vec3(0,1,0)),WH(vec3(1,1,0)),wG.x),wG.y),mix(mix(WH(vec3(0,0,1)),WH(vec3(1,0,1)),wG.x),mix(WH(vec3(0,1,1)),WH(vec3(1,1,1)),wG.x),wG.y),wG.z);
  float wR=wE*smoothstep(.34,.72,wK)*wF*${rub.toFixed(2)}; float wL=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*1.55,vec3(wL*1.5),.35)+.035,wR); roughnessFactor=mix(roughnessFactor,.82,wR*.7);
  float wU=(vec4(wN,0.)*viewMatrix).y; float wB=(1.-smoothstep(.0,.16+.42*wK,wW.y))*step(-.2,wW.y)*(1.-smoothstep(.25,.6,abs(wU)))*wF*${dirt.toFixed(2)}; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.45,.38)+vec3(.010,.008,.005),wB); roughnessFactor=mix(roughnessFactor,.95,wB*.6); } }
#endif
`;
// rub, dirt: 0..1. A place says wear: [rub, dirt], or wear: 0 when it is new and clean
export const wear = o => { const [r, d] = o === 0 ? [0, 0] : o || [.7, .55]; T.ShaderChunk.lights_physical_fragment = r || d ? code(r, d) + plain : plain; };
