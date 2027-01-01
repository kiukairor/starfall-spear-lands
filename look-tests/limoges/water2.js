// One water for every place (new look): waves that roll in, colour by depth, foam where the water meets the land, a wide path of sun glitter, light patterns on the bed.
// How another place uses it (three lines):
//   import { water2 } from './water2.js';
//   const sea = water2(scene, W, { level: 0, bed: (x, z) => height of the ground under the water, box: [x0, x1, z0, z1], at: [x, z], size: [wide, deep], to: [0, -1], sun: SUN });
//   ... and hide the old water (old.visible = false).
// level: height of the calm water. bed + box: the ground is read once, inside the box, into a small picture of depths; outside the box the water is as deep as at its edge.
// at, size: middle and size of the sheet of water; it is fine near `at` (put it on the water line) and coarse far away. span: [z0, z1] instead of the depth of `size`, when the land is near on one side. to: the way the waves travel (towards the land).
// gu: the mirror of the place (K.S.gu of site.js), if it has one.
// Colours (all optional): deep, shallow (the water itself, far out and near the land), bedC (the ground seen through it), foam, sunC, skyH and skyZ (sky at the horizon and above, used when the place has no mirror).
// clear: how fast the bed disappears under the colour of the water (small = clear water).
// k: brightness of everything that is not a mirror picture. glitter: strength of the sun path. waves: height of the swell, times. calm: 1 = a lake (no fronts that roll in).
// The sheet puts itself into W.hide (not drawn in the mirror picture), W.soft (one walks through it) and W.up (time). With the mirror of the place (W.S.gu, made by site.js) it shows the land upside down.
// sea.swash is a piece of shader code, `float w2sw(float x, float t)`: how far the water line is up (+) or down (-) at the moment, in metres of height. A beach that wants a wet film that follows the water uses it with sea.t (the same clock).
import * as T from './lib/three.module.min.js';
export const SWASH = 'float w2sw(float x,float t){ return .085*sin(t*.55+x*.21)+.045*sin(t*.93+x*.47+2.); }';
const NOISE = 'float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 q){ return n(q)*.5+n(q*2.1+3.)*.25+n(q*4.3+7.)*.125+n(q*8.7+1.)*.0625; }';
// four waves: length in metres, height, turn against `to`, speed
const WAVES = [[23, .15, 0, 1.00], [13.5, .085, .38, 1.15], [7.3, .045, -.55, 1.3], [4.1, .024, .85, 1.5]];
const waves = n => `void w2waves(vec2 q, float tt, out float hh, out vec2 g){ hh=0.; g=vec2(0.); ${WAVES.slice(0, n).map(([l, a, r, s], i) => `{ vec2 d=mat2(${Math.cos(r).toFixed(4)},${Math.sin(r).toFixed(4)},${(-Math.sin(r)).toFixed(4)},${Math.cos(r).toFixed(4)})*to; float k=${(6.2832 / l).toFixed(4)}, ph=dot(d,q)*k-tt*${(Math.sqrt(9.8 * 6.2832 / l) * .62 * s).toFixed(3)}+${(i * 1.7).toFixed(1)}; hh+=${a.toFixed(3)}*amp*sin(ph); g+=${a.toFixed(3)}*amp*k*d*cos(ph); }`).join(' ')} }`;
export function water2(scene, W, o = {}) {
  const level = o.level ?? 0, [x0, x1, z0, z1] = o.box, N = o.res || 320, DM = o.dmax || 7, bed = o.bed, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + .5) / N * (x1 - x0), z = z0 + (j + .5) / N * (z1 - z0), v = Math.max(0, Math.min(255, Math.round((level - bed(x, z) + 1) / (DM + 1) * 255))), k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; }
  const tD = new T.DataTexture(d, N, N, T.RGBAFormat, T.UnsignedByteType); tD.minFilter = tD.magFilter = T.LinearFilter; tD.wrapS = tD.wrapT = T.ClampToEdgeWrapping; tD.colorSpace = T.NoColorSpace; tD.generateMipmaps = false; tD.needsUpdate = true;
  // the sheet: fine near its middle, coarse far out
  const [cx, cz] = o.at, [w, dp] = o.size, nx = o.nx || 150, nz = o.nz || 84, P = [], I = [], zA = o.span ? o.span[0] : cz - dp / 2, zB = o.span ? o.span[1] : cz + dp / 2, fx = u => cx + w / 2 * (.12 * u + .88 * u * u * u), fz = v => { const q = Math.abs(v), e = .10 * q + .90 * q * q * q; return v < 0 ? cz - (cz - zA) * e : cz + (zB - cz) * e; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { P.push(fx(i / nx * 2 - 1), 0, fz(j / nz * 2 - 1)); if (i && j) { const a = (j - 1) * (nx + 1) + i - 1, b = a + nx + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const gu = o.gu || W.S?.gu, c3 = (v, q) => new T.Vector3(...(v || q)), to = new T.Vector2(...(o.to || [0, -1])).normalize();
  const U = { t: { value: 0 }, level: { value: level }, sun: { value: o.sun.clone().normalize() }, to: { value: to }, box: { value: new T.Vector4(x0, z0, x1 - x0, z1 - z0) }, dmax: { value: DM }, tD: { value: tD }, amp: { value: o.waves ?? 1 },
    deepC: { value: c3(o.deep, [.008, .060, .115]) }, shalC: { value: c3(o.shallow, [.030, .190, .200]) }, bedC: { value: c3(o.bedC, [.030, .030, .032]) }, foamC: { value: c3(o.foam, [.86, .88, .88]) }, sunC: { value: c3(o.sunC, [1, .88, .70]) }, skyH: { value: c3(o.skyH, [.72, .82, .92]) }, skyZ: { value: c3(o.skyZ, [.12, .32, .70]) },
    k: { value: o.k ?? 1 }, clear: { value: o.clear ?? 1.5 }, glit: { value: o.glitter ?? 1 }, calm: { value: o.calm ? 1 : 0 }, tRef: gu ? gu.tRef : { value: null }, tm: gu ? gu.tm : { value: new T.Matrix4() }, useRef: gu ? gu.useRef : { value: 0 } };
  const head = `uniform float t,level,dmax,amp; uniform vec2 to; uniform vec4 box; uniform sampler2D tD; ${NOISE} ${SWASH} float w2d(vec2 q){ return texture2D(tD,(q-box.xy)/box.zw).r*(dmax+1.)-1.; }`;
  const m = new T.ShaderMaterial({ transparent: true, uniforms: U,
    vertexShader: `varying vec3 p; ${head} ${waves(2)}
      void main(){ vec3 q=(modelMatrix*vec4(position,1.)).xyz; float d=w2d(q.xz)+w2sw(q.x,t); float hh; vec2 g; w2waves(q.xz,t,hh,g);
        // no swell where the water is a hand deep, and none far out where the sheet is coarse
        q.y=level+hh*smoothstep(.25,2.2,d)*smoothstep(210.,70.,length(q.xz-cameraPosition.xz))+min(w2sw(q.x,t),d)*step(0.,d); p=q; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
    fragmentShader: `varying vec3 p; ${head} ${waves(4)} uniform vec3 sun,deepC,shalC,bedC,foamC,sunC,skyH,skyZ; uniform float k,glit,calm,useRef,clear; uniform sampler2D tRef; uniform mat4 tm;
      vec2 rip(vec2 q){ return vec2(n(q+vec2(.21,0.))-n(q-vec2(.21,0.)),n(q+vec2(0.,.21))-n(q-vec2(0.,.21))); }
      void main(){ float sw=w2sw(p.x,t), d=w2d(p.xz)+sw; if(d<-.03) discard;
        vec3 V=normalize(p-cameraPosition); float D=length(p-cameraPosition), nearK=smoothstep(240.,25.,D);
        float hh; vec2 g; w2waves(p.xz,t,hh,g); g*=smoothstep(.02,1.6,d);
        // small ripples: two layers that cross. Far away they melt into a fine shimmer
        vec2 r=rip(p.xz*1.15+to.yx*t*.25+vec2(t*.10,-t*.27))*.85+rip(p.xz*2.9-to*t*.55+vec2(-t*.2,t*.1))*.50; g+=r*mix(.16,.42,nearK)*smoothstep(-.02,.5,d);
        vec3 N=normalize(vec3(-g.x,1.,-g.y)); float fr=.02+.98*pow(1.-max(dot(-V,N),0.),5.); vec3 R=reflect(V,N); R.y=abs(R.y);
        vec3 sky=mix(skyH,skyZ,smoothstep(0.,.55,R.y))*k;
        if(useRef>.5){ vec3 p0=cameraPosition+(p-cameraPosition)*(cameraPosition.y/max(cameraPosition.y-level,.01)); vec4 rc=tm*vec4(p0.x,0.,p0.z,1.); vec2 ru=rc.xy/rc.w+N.xz*vec2(.07,.16); vec3 rf=min(texture2D(tRef,clamp(ru,.002,.998)).rgb,vec3(7.)); sky=mix(sky,rf,.92); }
        // the water itself: the bed shows through where it is shallow, with patterns of light on it; then the colour of the deep
        float ca=pow(1.-abs(n(p.xz*1.1+vec2(t*.45,t*.3))-n(p.xz*1.9-vec2(t*.4,-t*.42)+5.)),7.);
        vec3 bedc=bedC*(1.+3.*ca*max(sun.y,.2)); vec3 body=mix(shalC,deepC,smoothstep(.15,dmax*.62,d));
        vec3 c=mix(bedc,body,1.-exp(-d*clear))*k; c=mix(c,sky,fr);
        // the path of the sun: a hard core, and around it a wide field of single sparks
        float sp=max(dot(R,sun),0.); float spark=smoothstep(.60,.80,n(p.xz*13.+vec2(t*1.3,-t)))*smoothstep(.45,.75,n(p.xz*31.-vec2(t*2.1,t*1.4)));
        vec3 R2=reflect(V,normalize(vec3(-g.x*.25,1.,-g.y*.25))); R2.y=abs(R2.y); float wide=pow(max(dot(R2,sun),0.),18.);
        vec3 gl=sunC*(pow(sp,420.)*26.+wide*spark*9.*mix(.5,1.,nearK)+wide*.35)*glit*smoothstep(-.02,.3,d);
        // foam: lace at the very edge, and lines that roll in, grow, break and leave a trail behind them
        float lace=fb(p.xz*2.3+g*2.5+vec2(0.,t*.22)), fo=smoothstep(.085,0.,d)*(.25+1.1*fb(p.xz*3.3+vec2(t*.1,-t*.2)))*smoothstep(.28,.52,fb(p.xz*vec2(.9,1.7)+vec2(t*.07,0.)));
        if(calm<.5) for(int i=0;i<3;i++){ float fi=float(i), ph=fract(t*.062+fi*.333+.26*(n(vec2(p.x*.045,fi*9.))-.5)), at=mix(1.6,.0,ph), l=d-at+.30*(fb(vec2(p.x*.21,fi*7.+t*.08))-.5);
          float whole=smoothstep(.40,.60,fb(vec2(p.x*.20+fi*5.,t*.05+fi))), th=mix(.020,.070,ph), line=smoothstep(th,0.,abs(l))*smoothstep(0.,.22,ph)*smoothstep(1.,.90,ph)*whole; fo=max(fo,line*(.30+1.25*lace));
          fo=max(fo,smoothstep(0.,.08,l)*smoothstep(.55,.03,l)*ph*smoothstep(.47,.70,lace)*.75*whole); }
        fo=clamp(fo*1.1,0.,1.); c=mix(c+gl,foamC*k*(.75+.5*lace),fo);
        gl_FragColor=vec4(c,max(smoothstep(-.03,.20,d)*mix(.55,1.,clamp(smoothstep(0.,.5,d)+fr,0.,1.)),fo)*smoothstep(-.03,.01,d)); }` });
  const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 1; e.userData.look2 = 1; scene.add(e); (W.soft ||= []).push(e); W.hide.push(e); W.up.push(t => { U.t.value = t; });
  return { mesh: e, U, t: U.t, swash: SWASH, level, drop() { tD.dispose(); g.dispose(); m.dispose(); } };
}
