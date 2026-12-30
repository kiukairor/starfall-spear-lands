// The picture: high dynamic range, then contact shadows, air, light shafts, depth of field, glow, film colours.
import * as T from './lib/three.module.min.js';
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
    this.q = { ao: true, dof: true, samples: 4 }; this.set = { focus: 4, aperture: 0.5, fade: 0, exposure: 1, flash: 0, sat: 1, pix: 0 };  // pix: how many rows of big square points, 0 for a normal picture
    const M = (f, u, o = {}) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, ...o }), U = x => ({ value: x });
    this.shared = { tDepth: U(null), iP: U(new T.Matrix4()), near: U(.1), far: U(500) };
    this.ao = M(`varying vec2 v; uniform float proj; uniform vec2 px; ${DEPTH} ${NOISE}
      void main(){ vec3 P=vpos(v); if(-P.z>90.){ gl_FragColor=vec4(1.); return; }
        vec3 r=vpos(v+vec2(px.x,0.))-P,l=P-vpos(v-vec2(px.x,0.)),t=vpos(v+vec2(0.,px.y))-P,b=P-vpos(v-vec2(0.,px.y));
        vec3 dx=abs(r.z)<abs(l.z)?r:l, dy=abs(t.z)<abs(b.z)?t:b; vec3 N=normalize(cross(dx,dy));
        float R=.55, s=0., a0=ign(gl_FragCoord.xy)*6.2832, rad=min(R*proj/-P.z,.22);
        for(int i=0;i<14;i++){ float k=(float(i)+.5)/14., a=a0+float(i)*2.39996; vec2 o=vec2(cos(a),sin(a))*rad*k; o.x*=px.x/px.y; vec3 q=vpos(v+o)-P; float d2=dot(q,q); s+=max(0.,dot(q,N)-.012+P.z*.0012)/(d2+.012)*step(d2,R*R*1.6); }
        gl_FragColor=vec4(vec3(clamp(1.-s*.055,0.,1.)),1.); }`, { ...this.shared, proj: U(1), px: U(new T.Vector2()) });
    this.rays = M(`varying vec2 v; uniform sampler2D tC,tDepth; uniform vec2 sun; uniform float on; ${NOISE}
      void main(){ vec2 d=(sun-v)/42.; vec2 u=v+d*ign(gl_FragCoord.xy); vec3 s=vec3(0.); float w=1.;
        for(int i=0;i<42;i++){ vec2 c=clamp(u,.001,.999); float k=step(.99999,texture2D(tDepth,c).x); vec3 q=min(texture2D(tC,c).rgb,vec3(5.)); float near_=smoothstep(.75,.0,distance(c,sun)); s+=q*k*w*near_; w*=.968; u+=d; }
        gl_FragColor=vec4(s/42.*on,1.); }`, { tC: U(null), tDepth: this.shared.tDepth, sun: U(new T.Vector2()), on: U(1) });
    this.comp = M(`varying vec2 v; uniform sampler2D tC,tAO,tR; uniform vec2 px; uniform mat4 camW; uniform vec3 sunDir,cool,warm; uniform vec3 rays; uniform float useAO,dens; ${DEPTH}
      void main(){ vec3 c=texture2D(tC,v).rgb; if(!(c.r+c.g+c.b<4000.)) c=vec3(.2,.15,.12); c=max(c,0.); float d=texture2D(tDepth,v).x; vec3 P=vpos(v); float z=-P.z;
        if(useAO>.5&&z<90.){ float a=0.,w=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 u=v+(vec2(x,y)-.5)*px*2.; float k=exp(-abs(lin(texture2D(tDepth,u).x)-z)*6./(1.+z*.15))+1e-4; a+=texture2D(tAO,u).r*k; w+=k; } a/=w; c*=mix(vec3(1.),mix(vec3(.10,.09,.09),vec3(1.),a),.90); }
        vec3 W=(camW*vec4(P,1.)).xyz, C=camW[3].xyz, D=W-C; float L=length(D); D/=L; float s=max(dot(D,sunDir),0.);
        vec3 fc=mix(cool,warm,pow(s,3.5))+warm*1.1*pow(s,28.);
        if(d<.99999){ float b=.30, k=abs(D.y)<1e-3?L:(1.-exp(-b*D.y*L))/(b*D.y); float f=1.-exp(-dens*(k*exp(-b*max(C.y,0.))+L*.16)); c=mix(c,fc,clamp(f,0.,.97)); }
        else { float h=exp(-max(D.y,0.)*13.); c=mix(c,fc,h*.45); }
        c+=texture2D(tR,v).rgb*rays; gl_FragColor=vec4(c,1.); }`, { ...this.shared, tC: U(null), tAO: U(null), tR: U(null), px: U(new T.Vector2()), camW: U(new T.Matrix4()), sunDir: U(new T.Vector3()), cool: U(new T.Color(.50, .56, .64)), warm: U(new T.Color(1.25, .95, .62)), useAO: U(1), dens: U(.0046), rays: U(new T.Color(.20, .168, .124)) });
    this.dof = M(`varying vec2 v; uniform sampler2D tC; uniform float focus,ap,maxR; uniform vec2 asp; ${DEPTH} ${NOISE}
      float coc(float z){ return clamp(ap*abs(z-focus)/z,0.,1.)*maxR; }
      void main(){ float cz=lin(texture2D(tDepth,v).x), cs=coc(cz); vec3 col=texture2D(tC,v).rgb; float tot=1., r=maxR*.06, a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.28;
        for(int i=0;i<64;i++){ a+=2.39996; r=maxR*sqrt((float(i)+.5)/64.); vec2 u=v+vec2(cos(a),sin(a))*r*asp; vec3 s=min(texture2D(tC,u).rgb,vec3(9.)); float sz=lin(texture2D(tDepth,u).x), ss=coc(sz); if(sz>cz) ss=clamp(ss,0.,cs*2.); float m=smoothstep(r-maxR*.12,r+maxR*.12,ss); col+=mix(col/tot,s,m); tot+=1.; }
        gl_FragColor=vec4(col/tot,1.); }`, { ...this.shared, tC: U(null), focus: U(4), ap: U(.5), maxR: U(.012), asp: U(new T.Vector2(1, 1)) });
    this.down = M(`varying vec2 v; uniform sampler2D tC; uniform vec2 px; uniform float first; void main(){ vec3 s=vec3(0.); float w=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 c=texture2D(tC,v+vec2(x,y)*px).rgb; float k=(x==0?2.:1.)*(y==0?2.:1.); if(first>.5){ c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); k/=1.+l*.35; } s+=c*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { tC: U(null), px: U(new T.Vector2()), first: U(0) });
    this.up = M(`varying vec2 v; uniform sampler2D tC; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=texture2D(tC,v+vec2(x,y)*px*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(s/16.*.8,1.); }`, { tC: U(null), px: U(new T.Vector2()) }, { blending: T.AdditiveBlending, transparent: true });
    this.fin = M(`varying vec2 v; uniform sampler2D tC,tB; uniform float t,fade,expo,flash,sat,aspect; uniform vec2 cells; uniform vec2 edge; ${DEPTH} ${NOISE}
      vec3 aces(vec3 c){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=A*c; vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081; return clamp(B*(a/b),0.,1.); }
      void main(){ vec2 q=v-.5; float r2=dot(q*vec2(aspect,1.),q*vec2(aspect,1.)); vec2 ca=q*r2*.0010; vec3 c=vec3(texture2D(tC,v-ca).r,texture2D(tC,v).g,texture2D(tC,v+ca).b); if(cells.y>0.){ vec2 o=(floor(v*cells)+.5)/cells; c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=min(texture2D(tC,o+vec2(x,y)/cells*.30).rgb,vec3(6.)); c/=9.; float z=lin(texture2D(tDepth,o).x), n=min(min(lin(texture2D(tDepth,o+vec2(1.,0.)/cells).x),lin(texture2D(tDepth,o-vec2(1.,0.)/cells).x)),min(lin(texture2D(tDepth,o+vec2(0.,1.)/cells).x),lin(texture2D(tDepth,o-vec2(0.,1.)/cells).x))); float e=smoothstep(1.15,1.30,z-n)*(1.-smoothstep(edge.y,edge.y*1.5,abs(n-edge.x))); c=mix(c,vec3(.020,.012,.035),e*.95); }
        c+=texture2D(tB,v).rgb*.06; c*=expo;
        c=aces(c*1.12); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat*1.06); c+=vec3(-.010,.002,.016)*(1.-smoothstep(0.,.4,l)); c=mix(c,c*c*(3.-2.*c),.22); c*=1.-r2*.30; c=mix(c,vec3(1.,.93,.82),flash);
        c=pow(max(c,0.),vec3(1./2.2)); if(cells.y>0.){ vec2 k=mod(floor(v*cells),4.); float b=mod(k.x*2.+k.y*3.+floor(k.y*.5)*k.x,4.)/4.-.375; c=floor(c*22.+.5+b*.55)/22.; gl_FragColor=vec4(clamp(c,0.,1.)*(1.-fade),1.); return; } c+=(ign(gl_FragCoord.xy+fract(t*7.13)*61.)-.5)*.022; gl_FragColor=vec4(c*(1.-fade),1.); }`, { tC: U(null), tB: U(null), t: U(0), fade: U(0), expo: U(1), flash: U(0), sat: U(1), aspect: U(1), cells: U(new T.Vector2()), edge: U(new T.Vector2(1, 2)), ...this.shared });
  }
  size(w, h) {
    for (const k of ['main', 'aoT', 'rayT', 'A', 'B']) this[k] && this[k].dispose(); (this.mips || []).forEach(m => m.dispose()); if (this.main) this.main.depthTexture.dispose();
    const H = { type: T.HalfFloatType, depthBuffer: false }, R = (a, b, o) => new T.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), o); this.w = w; this.h = h;
    this.main = R(w, h, { type: T.HalfFloatType, samples: this.q.samples, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
    this.aoT = R(w / 2, h / 2, { depthBuffer: false }); this.rayT = R(w / 4, h / 4, H); this.A = R(w, h, H); this.B = R(w, h, H); this.mips = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6; i++) { this.mips.push(R(a, b, H)); a /= 2; b /= 2; }
  }
  pass(m, to) { this.mesh.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, sunDir, t) {
    const r = this.r, S = this.set, s = this.shared, ac = r.autoClear; r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    s.tDepth.value = this.main.depthTexture; s.iP.value.copy(cam.projectionMatrixInverse); s.near.value = cam.near; s.far.value = cam.far; const w = this.w, h = this.h; r.autoClear = false;
    if (this.q.ao) { this.ao.uniforms.proj.value = .5 * cam.projectionMatrix.elements[5]; this.ao.uniforms.px.value.set(1 / w, 1 / h); this.pass(this.ao, this.aoT); }
    const p = sunDir.clone().multiplyScalar(300).add(cam.position).project(cam), f = new T.Vector3(); cam.getWorldDirection(f); const facing = f.dot(sunDir); this.rays.uniforms.sun.value.set(p.x * .5 + .5, p.y * .5 + .5); this.rays.uniforms.on.value = T.MathUtils.smoothstep(facing, .35, .7); this.rays.uniforms.tC.value = this.main.texture; this.pass(this.rays, this.rayT);
    const c = this.comp.uniforms; c.tC.value = this.main.texture; c.tAO.value = this.aoT.texture; c.tR.value = this.rayT.texture; c.px.value.set(1 / w, 1 / h); c.camW.value.copy(cam.matrixWorld); c.sunDir.value.copy(sunDir); c.useAO.value = this.q.ao ? 1 : 0; this.pass(this.comp, this.A);
    let src = this.A; if (this.q.dof && S.aperture > .01) { const d = this.dof.uniforms; d.tC.value = src.texture; d.focus.value = S.focus; d.ap.value = S.aperture; d.asp.value.set(h / w, 1); this.pass(this.dof, this.B); src = this.B; }
    let prev = src.texture, pw = w, ph = h; this.mips.forEach((m, i) => { const d = this.down.uniforms; d.tC.value = prev; d.px.value.set(1 / pw, 1 / ph); d.first.value = i ? 0 : 1; this.pass(this.down, m); prev = m.texture; pw = m.width; ph = m.height; });
    for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; this.up.uniforms.tC.value = m.texture; this.up.uniforms.px.value.set(1 / m.width, 1 / m.height); this.pass(this.up, this.mips[i - 1]); }
    const F = this.fin.uniforms; F.tC.value = src.texture; F.tB.value = this.mips[0].texture; F.t.value = t; F.fade.value = S.fade; F.expo.value = S.exposure; F.flash.value = S.flash; F.sat.value = S.sat; F.aspect.value = w / h; if (S.pix) { const n = Math.max(1, Math.round(h / S.pix)); F.cells.value.set(w / n, h / n); F.edge.value.set(S.focus, 2.2); } else F.cells.value.set(0, 0); this.pass(this.fin, null); r.autoClear = ac;
  }
}
