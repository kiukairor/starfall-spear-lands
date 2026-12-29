// The picture: high dynamic range, contact shadows, wet air that glows around lamps, speed blur, depth of field, glow, film colours.
import * as T from './lib/three.module.min.js';
import { COMMON, U as CU } from './glsl.js';
const V = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const NOISE = `float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const DEPTH = `uniform sampler2D tDepth; uniform mat4 iP; uniform float near,far;
float lin(float d){ return near*far/(far-d*(far-near)); }
vec3 vpos(vec2 u){ float d=texture2D(tDepth,u).x; vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }`;
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.mesh = new T.Mesh(g); this.mesh.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.mesh);
    this.q = { ao: true, dof: true, samples: 4, blur: true, air: 12 }; this.set = { focus: 6, aperture: 0, fade: 0, exposure: 1, flash: 0, sat: 1, blur: 1, wet: 0 }; this.prev = new T.Matrix4(); this.first = true;
    const M = (f, u, o = {}) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...o }), U = x => ({ value: x });
    const s = this.shared = { tDepth: U(null), iP: U(new T.Matrix4()), near: U(.1), far: U(500), camW: U(new T.Matrix4()) };
    this.ao = M(`varying vec2 v; uniform float proj; uniform vec2 px; ${DEPTH} ${NOISE}
      void main(){ vec3 P=vpos(v); if(-P.z>90.){ gl_FragColor=vec4(1.); return; }
        vec3 r=vpos(v+vec2(px.x,0.))-P,l=P-vpos(v-vec2(px.x,0.)),t=vpos(v+vec2(0.,px.y))-P,b=P-vpos(v-vec2(0.,px.y));
        vec3 dx=abs(r.z)<abs(l.z)?r:l, dy=abs(t.z)<abs(b.z)?t:b; vec3 N=normalize(cross(dx,dy));
        float R=.95, s=0., a0=ign(gl_FragCoord.xy)*6.2832, rad=min(R*proj/-P.z,.2);
        for(int i=0;i<12;i++){ float k=(float(i)+.5)/12., a=a0+float(i)*2.39996; vec2 o=vec2(cos(a),sin(a))*rad*k; o.x*=px.x/px.y; vec3 q=vpos(v+o)-P; float d2=dot(q,q); s+=max(0.,dot(q,N)-.02+P.z*.0016)/(d2+.03)*step(d2,R*R*1.6); }
        gl_FragColor=vec4(vec3(clamp(1.-s*.10,0.,1.)),1.); }`, { ...s, proj: U(1), px: U(new T.Vector2()) });
    // the glow of lamps in the drizzle: a walk along each line of sight over the map of lamps
    this.air = M(COMMON + `varying vec2 v; uniform mat4 camW; uniform float steps; ${DEPTH.replace('uniform float near,far;', 'uniform float near,far;')} ${NOISE}
      void main(){ vec3 P=vpos(v); float z=-P.z; vec3 W=(camW*vec4(P,1.)).xyz,C=camW[3].xyz,D=W-C; float L=length(D); D/=L; float M=min(L,170.); vec3 s=vec3(0.); float j=ign(gl_FragCoord.xy),pt=0.;
        for(float i=0.;i<steps;i++){ float k=(i+j)/steps, t=M*k*k; vec3 Q=C+D*t; float dt=M*((i+1.)*(i+1.)-i*i)/(steps*steps); s+=lampAt(Q.xz,2.5)*exp(-max(Q.y-1.,0.)*.115)*exp(-t*.010)*dt; }
        gl_FragColor=vec4(s*.0040,1.); }`, { ...CU, ...s, steps: U(12) });
    this.comp = M(COMMON + `varying vec2 v; uniform sampler2D tC,tAO,tR; uniform vec2 px; uniform mat4 camW; uniform float useAO,dens; ${DEPTH}
      void main(){ vec4 c0=texture2D(tC,v); vec3 c=c0.rgb; if(!(c.r+c.g+c.b<4000.)) c=vec3(.05); c=max(c,0.); float d=texture2D(tDepth,v).x; vec3 P=vpos(v); float z=-P.z;
        if(useAO>.5&&z<90.){ float a=0.,w=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 u=v+(vec2(x,y)-.5)*px*2.; float k=exp(-abs(lin(texture2D(tDepth,u).x)-z)*5./(1.+z*.15))+1e-4; a+=texture2D(tAO,u).r*k; w+=k; } a/=w; float lum=max(c.r,max(c.g,c.b)); c*=mix(1.,a,.85*smoothstep(1.4,.3,lum)); }
        vec3 W=(camW*vec4(P,1.)).xyz,C=camW[3].xyz,D=W-C; float L=length(D); D/=L;
        vec3 air=vec3(0.); float w=0.; for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){ vec2 u=v+(vec2(x,y)-.5)*px*4.; float k=1./(1.+abs(lin(texture2D(tDepth,u).x)-z)*.3); air+=texture2D(tR,u).rgb*k; w+=k; } air/=w;
        vec3 fc=mix(vec3(.105,.080,.125),vec3(.035,.036,.066),smoothstep(0.,.30,D.y));
        if(d<.99999){ float b=.018,k=abs(D.y)<1e-3?L:(1.-exp(-b*D.y*L))/(b*D.y); float f=1.-exp(-dens*k*exp(-b*max(C.y,0.))); c=mix(c,fc,clamp(f,0.,.985)); } 
        gl_FragColor=vec4(c+air,c0.a); }`, { ...CU, ...s, tC: U(null), tAO: U(null), tR: U(null), px: U(new T.Vector2()), useAO: U(1), dens: U(.0026) });
    this.mb = M(`varying vec2 v; uniform sampler2D tC; uniform mat4 camW,pVP; uniform float k; ${DEPTH} ${NOISE}
      void main(){ vec4 c=texture2D(tC,v); vec3 P=vpos(v); vec4 q=pVP*camW*vec4(P,1.); vec2 u=(v-(q.xy/q.w*.5+.5))*k; float l=length(u); u*=min(1.,.055/max(l,1e-5)); if(c.a<.5||l<.0006){ gl_FragColor=c; return; } vec4 s=vec4(c.rgb,1.)*.5; float j=ign(gl_FragCoord.xy); for(int i=0;i<11;i++){ vec2 w=v-u*((float(i)+j)/11.-.5); vec4 a=texture2D(tC,w); float o=smoothstep(.4,.6,a.a)*step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.); s+=vec4(min(a.rgb,vec3(24.)),1.)*o; } gl_FragColor=vec4(s.rgb/s.a,1.); }`, { ...s, tC: U(null), pVP: U(new T.Matrix4()), k: U(1) });
    this.dof = M(`varying vec2 v; uniform sampler2D tC; uniform float focus,ap,maxR; uniform vec2 asp; ${DEPTH}
      float coc(float z){ return clamp(ap*abs(z-focus)/z,0.,1.)*maxR; }
      void main(){ float cz=lin(texture2D(tDepth,v).x), cs=coc(cz); vec3 col=texture2D(tC,v).rgb; float tot=1., r=0., a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.28;
        for(int i=0;i<64;i++){ a+=2.39996; r=maxR*sqrt((float(i)+.5)/64.); vec2 u=v+vec2(cos(a),sin(a))*r*asp; vec3 s=min(texture2D(tC,u).rgb,vec3(12.)); float sz=lin(texture2D(tDepth,u).x), ss=coc(sz); if(sz>cz) ss=clamp(ss,0.,cs*2.); float m=smoothstep(r-maxR*.12,r+maxR*.12,ss); col+=mix(col/tot,s,m); tot+=1.; }
        gl_FragColor=vec4(col/tot,1.); }`, { ...s, tC: U(null), focus: U(4), ap: U(.5), maxR: U(.013), asp: U(new T.Vector2(1, 1)) });
    this.down = M(`varying vec2 v; uniform sampler2D tC; uniform vec2 px; uniform float first; void main(){ vec3 s=vec3(0.); float w=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 c=texture2D(tC,v+vec2(x,y)*px).rgb; float k=(x==0?2.:1.)*(y==0?2.:1.); if(first>.5){ c=min(c,vec3(16.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.55,1.9,l); k/=1.+l*.3; } s+=c*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { tC: U(null), px: U(new T.Vector2()), first: U(0) });
    this.up = M(`varying vec2 v; uniform sampler2D tC; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=texture2D(tC,v+vec2(x,y)*px*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(s/16.*.86,1.); }`, { tC: U(null), px: U(new T.Vector2()) }, { blending: T.AdditiveBlending, transparent: true });
    this.fin = M(`varying vec2 v; uniform sampler2D tC,tB; uniform float t,fade,expo,flash,sat,aspect,wet; ${NOISE}
      float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 aces(vec3 c){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=A*c; vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081; return clamp(B*(a/b),0.,1.); }
      vec2 drops(vec2 p,float sc,float th){ vec2 g=p*sc,i=floor(g); vec2 o=vec2(0.); float h=h2(i),l=fract(t*(.10+h*.12)+h*7.); vec2 c=vec2(.3+.4*h2(i+3.),.3+.4*h2(i+7.)),f=fract(g)-c; float r=.05+.16*h2(i+11.); float k=step(th,h)*smoothstep(1.,.75,l)*smoothstep(0.,.02,l); float d=length(f*vec2(1.,.8)); if(d<r) o=f/r*k*(d/r); return o; }
      void main(){ vec2 p=v; vec2 q=v-.5; if(wet>.01){ vec2 a=vec2(aspect,1.); p+=(drops(v*a,9.,.72)*.05+drops(v*a+3.,17.,.8)*.03)*wet; } float r2=dot(q*vec2(aspect,1.),q*vec2(aspect,1.)); vec2 ca=q*r2*.0014; vec3 c=vec3(texture2D(tC,p-ca).r,texture2D(tC,p).g,texture2D(tC,p+ca).b); c+=texture2D(tB,p).rgb*.075; c*=expo;
        c=aces(c*1.18); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat*1.08); c+=vec3(-.006,.003,.014)*(1.-smoothstep(0.,.4,l)); c=mix(c,c*c*(3.-2.*c),.38); c*=1.-r2*.40; c=mix(c,vec3(1.),flash);
        c=pow(max(c,0.),vec3(1./2.2)); c+=(ign(gl_FragCoord.xy+fract(t*7.13)*61.)-.5)*.022; gl_FragColor=vec4(c*(1.-fade),1.); }`, { tC: U(null), tB: U(null), t: U(0), fade: U(0), expo: U(1), flash: U(0), sat: U(1), aspect: U(1), wet: U(0) });
  }
  size(w, h) {
    for (const k of ['main', 'aoT', 'rayT', 'A', 'B', 'C']) this[k] && this[k].dispose(); (this.mips || []).forEach(m => m.dispose()); if (this.main) this.main.depthTexture.dispose();
    const H = { type: T.HalfFloatType, depthBuffer: false }, R = (a, b, o) => new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), o); this.w = w; this.h = h;
    this.main = R(w, h, { type: T.HalfFloatType, samples: this.q.samples, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
    this.aoT = R(w / 2, h / 2, { depthBuffer: false }); this.rayT = R(w / 4, h / 4, H); this.A = R(w, h, H); this.B = R(w, h, H); this.mips = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6; i++) { this.mips.push(R(a, b, H)); a /= 2; b /= 2; }
  }
  pass(m, to) { this.mesh.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, t, dt) {
    const r = this.r, S = this.set, s = this.shared, ac = r.autoClear; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    s.tDepth.value = this.main.depthTexture; s.iP.value.copy(cam.projectionMatrixInverse); s.near.value = cam.near; s.far.value = cam.far; s.camW.value.copy(cam.matrixWorld); const w = this.w, h = this.h; r.autoClear = false;
    if (this.q.ao) { this.ao.uniforms.proj.value = .5 * cam.projectionMatrix.elements[5]; this.ao.uniforms.px.value.set(1 / w, 1 / h); this.pass(this.ao, this.aoT); }
    this.air.uniforms.steps.value = this.q.air; this.pass(this.air, this.rayT);
    const c = this.comp.uniforms; c.tC.value = this.main.texture; c.tAO.value = this.aoT.texture; c.tR.value = this.rayT.texture; c.px.value.set(1 / w, 1 / h); c.useAO.value = this.q.ao ? 1 : 0; this.pass(this.comp, this.A);
    let src = this.A, other = this.B; const VP = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.q.blur && S.blur > .01 && !this.first) { const m = this.mb.uniforms; m.tC.value = src.texture; m.pVP.value.copy(this.prev); m.k.value = S.blur * .62 * (1 / 60) / Math.max(dt, 1 / 240); this.pass(this.mb, other); [src, other] = [other, src]; } this.prev.copy(VP); this.first = false;
    if (this.q.dof && S.aperture > .01) { const d = this.dof.uniforms; d.tC.value = src.texture; d.focus.value = S.focus; d.ap.value = S.aperture; d.asp.value.set(h / w, 1); this.pass(this.dof, other); [src, other] = [other, src]; }
    let prev = src.texture, pw = w, ph = h; this.mips.forEach((m, i) => { const d = this.down.uniforms; d.tC.value = prev; d.px.value.set(1 / pw, 1 / ph); d.first.value = i ? 0 : 1; this.pass(this.down, m); prev = m.texture; pw = m.width; ph = m.height; });
    for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; this.up.uniforms.tC.value = m.texture; this.up.uniforms.px.value.set(1 / m.width, 1 / m.height); this.pass(this.up, this.mips[i - 1]); }
    const F = this.fin.uniforms; F.tC.value = src.texture; F.tB.value = this.mips[0].texture; F.t.value = t; F.fade.value = S.fade; F.expo.value = S.exposure; F.flash.value = S.flash; F.sat.value = S.sat; F.aspect.value = w / h; F.wet.value = S.wet; this.pass(this.fin, null); r.autoClear = ac;
  }
}
