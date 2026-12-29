// What every surface of the city shares: one map of all lamps and signs seen from above, headlights, the shadow and glow of cars.
import * as T from './lib/three.module.min.js';
import { MAP } from './route.js';
export const NC = 7, U = { // one set of values for all materials
  uLM: { value: null }, uMap: { value: new T.Vector3(MAP.x, MAP.z, MAP.size) }, uT: { value: 0 }, uAmb: { value: new T.Color(.013, .016, .030) }, uWet: { value: 1 },
  uCar: { value: Array.from({ length: NC }, () => new T.Vector4(0, 0, 0, 0)) }, uCarC: { value: Array.from({ length: NC }, () => new T.Vector4(0, 0, 0, 0)) }, // place, heading, 1 = there | colour of the glow under it, brake light
  uFlash: { value: 0 } };
export const COMMON = `
precision highp float;
uniform sampler2D uLM; uniform vec3 uMap,uAmb; uniform float uT; uniform vec4 uCar[${NC}],uCarC[${NC}];
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
vec3 lampAt(vec2 xz,float lod){ vec2 u=(xz-uMap.xy)/uMap.z; vec2 e=step(vec2(0.),u)*step(u,vec2(1.)); return textureLod(uLM,u,lod).rgb*e.x*e.y; }
// light that falls on a point: from lamps above and signs beside it
vec3 city(vec3 P,vec3 N){ float h=max(P.y-3.,0.); vec3 a=lampAt(P.xz+N.xz*1.7,1.+h*.12); return a*(.52+.48*N.y+.12*abs(N.x))*exp(-h*.14); }
// headlights of the cars near by, low beam
vec3 beams(vec3 P,vec3 N){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ if(uCar[i].w<.5) continue; vec2 f=vec2(sin(uCar[i].z),cos(uCar[i].z)); vec3 d=P-vec3(uCar[i].x+f.x*2.,.62,uCar[i].y+f.y*2.); float z=dot(d.xz,f); if(z<.2||z>75.) continue; float x=dot(d.xz,vec2(f.y,-f.x)), v=d.y/z; float a=x/(z+1.); float k=exp(-a*a*7.)*(smoothstep(.03,-.03,v)*.95+.05*exp(-v*v*20.))*smoothstep(.2,2.,z); float r=1./(1.+z*z*.012); s+=(uCarC[i].w<-.5?vec3(.75,.85,1.25):vec3(1.2,1.05,.86))*k*r*max(dot(N,-normalize(d+vec3(0.,-.0,0.)))*.9+.06,0.); } return s*3.2; }
vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 c=mix(vec3(.115,.088,.135),vec3(.016,.021,.045),smoothstep(0.,.55,y)); float n=fb(d.xz/(y+.22)*1.1+uT*.006); return c+vec3(.075,.052,.075)*smoothstep(.35,.8,n)*smoothstep(1.1,.05,y)*smoothstep(0.,.10,y); }
// what a shiny thing sees: sky above, the lamps and signs of the street around it
vec3 night(vec3 P,vec3 R,float rough){ float up=smoothstep(-.10,.35,R.y); vec3 c=mix(vec3(.012,.012,.018),sky(R),smoothstep(-.1,.1,R.y)); vec2 q=normalize(R.xz+1e-4); float b=exp(-abs(R.y-.10)*mix(5.,2.2,rough)); float l=1.+rough*4.; c+=(lampAt(P.xz+q*6.,l)+lampAt(P.xz+q*14.,l+1.)*.8+lampAt(P.xz+q*30.,l+1.5)*.6)*b*.55; return c; }
`;
export const VERT = `varying vec3 vP,vN; varying vec2 vUv; `;
export const mat = (vs, fs, extra = {}, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: COMMON + fs, uniforms: { ...U, ...extra }, ...o });
