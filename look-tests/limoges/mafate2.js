// Mafate, the new set. Only loaded with the new look (look2For('mafate')); with the old look nothing of this file runs.
// mafate.js builds the old place as always, says mark2('name') after each of its parts, and calls build() at its end. build() takes away the old pieces it replaces and puts the new ones there.
// Nothing here changes where one walks: the near ground keeps its shape (only its surface is new), W.height and W.block are the old ones, and everything new is far away, flat on the ground, or in W.soft.
// New: the wide land (walls in two steps with ribs and gullies, rock in layers with water streaks and thin falls, forest on every ledge, shadows of the ridges stored in the points),
// a sea of cloud in the hole with sun shafts through it, the near ground (grass in patches, a trodden path with roots and stones, the slab of Trois Roches in cracked basalt with a wet film),
// and room: the mirror picture is not drawn here (nothing in Mafate mirrors), pebbles throw no shadow.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, noise, fbm, rng, Build } from './kit.js';
import { GROUND } from './nature.js';
import { clutter2 } from './clutter.js';
const TAU = 6.28319;
// mafate.js calls the answer of marks() after each part: M[name] is the list of things that part has put into the scene
export function marks(scene) { let n = scene.children.length; const M = {}, f = k => { M[k] = scene.children.slice(n); n = scene.children.length; }; f.M = M; return f; }
const N2 = 'float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float f2(vec2 p){ return n2(p)*.5+n2(p*2.1+3.)*.25+n2(p*4.3+7.)*.125+n2(p*8.7)*.0625; }';
const CX = 90, CZ = 620, WALL = 760;   // the middle of the hole, and metres along its wall for one radian
// where the thin falls come down the walls: the angle around the middle of the hole
const FALLS = [.42, .78, 1.12, 1.41, 1.78, 2.16, 2.58, -1.18, -1.52, -1.86, -2.3];
// ---- the wide land. Near the way it is the old ground H. Far away: the floor of the hole with its knives of rock and the gorge of the river, and all around it a wall in two steps,
// cut by gullies with sharp ribs between them. It stands where the old wall stood. Answer: [height, how much wall (0..1), rib (1) or gully (0)]
const rid = (x, z, o = 5) => 1 - Math.abs(fbm(x, z, o) * 2 - 1);
export function wide({ H, RX }) {
  const far = (x, z) => {
    const cx = x - CX, cz = z - CZ, a = Math.atan2(cz, cx), d0 = Math.hypot(cx * .82, cz) + 190 * (fbm(x * .0021 + 4, z * .0021) - .5), s = a * WALL, inW = smooth(560, 700, d0) * smooth(1150, 900, d0);
    const g1 = rid(s * .0068 + 3, d0 * .0009, 3), g2 = rid(s * .019 + 9, d0 * .0026, 2), d = d0 + ((g1 - .55) * 110 + (g2 - .5) * 34) * inW, u = (d - 700) / 170;
    const top = 470 + 90 * Math.sin(a * 3 + 1) + 150 * fbm(a * 3 + 9, 2) + 40 * (rid(s * .011, 5.3, 3) - .5), w = .50 * smooth(0, .34, u) + .06 * smooth(.30, .56, u) + .44 * smooth(.52, 1, u);
    const r1 = rid(x * .0052 + 1, z * .0046 + 2, 6), big = fbm(x * .0016 + 7, z * .0016 + 3, 3);
    let fl = -185 + Math.pow(r1, 2.0) * (170 + 250 * smooth(.38, .70, big)) + 24 * (fbm(x * .02, z * .02) - .5) + (rid(x * .021 + 5, z * .021, 3) - .5) * 36 * smooth(.12, .6, r1);
    const gx = RX + 70 * Math.sin(z * .006) + 45 * Math.sin(z * .0021 + 1); fl -= 60 * Math.exp(-(((x - gx) / 60) ** 2)) * smooth(30, 140, z);
    return [mix(fl, top * (1 - .22 * smooth(900, 1700, d0)), w), w, g1];
  };
  return (x, z) => { const o = Math.max(-104 - x, x - 114, -58 - z, z - 58, 0), k = smooth(0, 150, o), f = far(x, z); if (k >= 1) return f; const h = H(clamp(x, -104, 114), clamp(z, -58, 58)) - .4 - o * (z > 0 ? .55 : -.5) * (1 - k); return [mix(h, f[0], k), f[1] * k, f[2]]; };
}
// the wide land as one sheet around the near ground: fine near, coarse far. In each point: is the sun on it (a ridge between it and the sun makes shade), and rib or gully
function ring(hf, SUN) {
  const NR = 150, NA = 440, p = [], aS = [], aK = [], ix = [], T5 = [18, 45, 100, 200, 360];
  for (let j = 0; j <= NR; j++) { const q = j / NR; for (let i = 0; i <= NA; i++) { const a = i / NA * TAU, bx = Math.cos(a), bz = Math.sin(a), e = Math.min(109 / Math.max(1e-4, Math.abs(bx)), 58 / Math.max(1e-4, Math.abs(bz))) * .985, r = e + 2300 * Math.pow(q, 1.7), x = 5 + bx * r, z = bz * r, [y, , g] = hf(x, z);
    let lit = 1; if (j > 2) for (const t of T5) { const over = hf(x + SUN.x * t, z + SUN.z * t)[0] - (y + SUN.y * t); if (over > 0) lit = Math.min(lit, 1 - smooth(0, 5 + t * .10, over)); }
    p.push(x, y, z); aS.push(lit); aK.push(g); if (i && j) { const c = (j - 1) * (NA + 1) + i - 1, d = c + NA + 1; ix.push(c, c + 1, d + 1, c, d + 1, d); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(aS, 1)); g.setAttribute('aK', new T.Float32BufferAttribute(aK, 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// the surface of the wide land. Steep: a photograph of dark rock laid on from the side in two sizes, in layers as the lava piled up (some of them red), with joints, wet stripes under the seeps and thin white falls.
// Everything that is not a bare face is green: dark forest on ledges and in gullies, lighter fern and grass on the backs. Far things stand in blue air, deep things more than high ones
function farMat(W) {
  const m = new T.MeshStandardMaterial({ roughness: .95 }), U = { value: 0 }, tl = new T.TextureLoader(), cc = tl.load('data/cliff2_c.jpg'), cn = tl.load('data/cliff2_n.jpg'); for (const t of [cc, cn]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; } cc.colorSpace = T.SRGBColorSpace; W.up.push(t => { U.value = t; });
  m.onBeforeCompile = s => { s.uniforms.tt = U; s.uniforms.tCc = { value: cc }; s.uniforms.tCn = { value: cn };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS,aK; varying vec3 vW,vNw; varying float vS,vK;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vNw=normal; vS=aS; vK=aK;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNw; varying float vS,vK; uniform float tt; uniform sampler2D tCc,tCn; ${N2} float puffT(vec2 q){ vec2 i=floor(q),f=fract(q); float d=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), r=o+vec2(h2(i+o),h2(i+o+31.))-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); } vec3 gB; float gRf; vec3 gHz; const float FALLS[${FALLS.length}]=float[${FALLS.length}](${FALLS.map(f => f.toFixed(3)).join(',')});`).replace('#include <map_fragment>', `vec2 w=vW.xz; vec3 nW=normalize(vNw); float up=nW.y, dist=length(vW-cameraPosition);
      float a=f2(w*.006), b=f2(w*.045), c=f2(w*.31);
      vec2 bw=abs(nW.xz)+1e-3; bw/=bw.x+bw.y; float yy=vW.y+(f2(w*.012)-.5)*22.; vec2 ux=vec2(w.y,yy), uz=vec2(w.x,yy); vec2 cc2=w-vec2(${CX}.,${CZ}.); float ang=atan(cc2.y,cc2.x), al2=ang*${WALL}.;
      vec3 cA=texture2D(tCc,ux*.026).rgb*bw.x+texture2D(tCc,uz*.026).rgb*bw.y, cB=texture2D(tCc,ux*.0061+.37).rgb*bw.x+texture2D(tCc,uz*.0061+.37).rgb*bw.y;
      vec3 nA=texture2D(tCn,ux*.026).xyz*2.-1., nB=texture2D(tCn,uz*.026).xyz*2.-1.; vec3 rN=vec3(0.,nA.y,nA.x*sign(nW.x))*bw.x+vec3(nB.x*sign(nW.z),nB.y,0.)*bw.y;
      float lA=dot(cA,vec3(.333)), lB=dot(cB,vec3(.333));
      vec3 rk=mix(vec3(.050,.044,.042),vec3(.33,.28,.24),clamp((lA-.13)*6.5,0.,1.))*(.45+2.6*lB);
      float fy=yy*.045+f2(vec2(al2*.004,2.))*2.5, id=floor(fy), fr=fract(fy), bnd=h2(vec2(id,3.));
      rk*=mix(.62,1.22,bnd); rk*=mix(.45,1.,smoothstep(0.,.10,fr)*smoothstep(1.,.92,fr)); rk*=mix(.78,1.,smoothstep(0.,.55,fr)); rk=mix(rk,rk*vec3(1.50,.80,.58),step(.80,bnd)*.55);
      float jx=al2*.20+n2(vec2(id*3.7,al2*.05))*1.3; rk*=mix(.60,1.,smoothstep(0.,.14,abs(fract(jx)-.5))*.8+.2);
      float wetS=smoothstep(.55,.78,n2(vec2(al2*.075,3.+floor(fy*.25))))*smoothstep(.25,.75,n2(vec2(al2*.31,yy*.012))); rk=mix(rk,rk*vec3(.36,.42,.40),wetS*.8);
      float cr=n2(w*.09)*.55+n2(w*.23+7.)*.30+n2(w*.61)*.15, crx=n2(w*.09+vec2(.14,0.))*.55+n2(w*.23+7.+vec2(.35,0.))*.30+n2(w*.61+vec2(.9,0.))*.15, crz=n2(w*.09+vec2(0.,.14))*.55+n2(w*.23+7.+vec2(0.,.35))*.30+n2(w*.61+vec2(0.,.9))*.15;
      float nr=smoothstep(420.,60.,dist); float tr=puffT(w*.16)*.6+puffT(w*.41+3.)*.4, trx=puffT(w*.16+vec2(.05,0.))*.6+puffT(w*.41+3.+vec2(.12,0.))*.4, trz=puffT(w*.16+vec2(0.,.05))*.6+puffT(w*.41+3.+vec2(0.,.12))*.4; cr=mix(cr,tr,nr*.75); crx=mix(crx,trx,nr*.75); crz=mix(crz,trz,nr*.75);
      vec3 gr=mix(vec3(.015,.044,.011),vec3(.066,.124,.026),smoothstep(.25,.80,cr))*(.65+.7*a); gr*=mix(vec3(1.),mix(vec3(.80,.95,.70),vec3(1.25,1.12,.70),h2(floor(w*.16)+floor(vec2(tr*3.)))),nr*.5); gr=mix(gr,vec3(.125,.155,.038),smoothstep(.50,.72,f2(w*.0045+3.))*.55); gr=mix(gr,vec3(.020,.052,.024),smoothstep(.72,.45,vK)*.5);
      float steep=smoothstep(.74,.46,up+(b-.5)*.30+(c-.5)*.14); float hang=smoothstep(.36,.66,n2(vec2(al2*.035,yy*.010))+.25*(b-.5)); steep*=1.-.85*hang*smoothstep(.06,.30,up);
      vec3 al=mix(gr,rk,steep);
      float wf=0.; for(int i=0;i<${FALLS.length};i++){ float dA=(ang-FALLS[i])*${WALL}.+(n2(vec2(vW.y*.03,float(i)*7.))-.5)*14.; wf=max(wf,smoothstep(1.7+dist*.0013,.25,abs(dA))); }
      wf*=smoothstep(.80,.55,up)*smoothstep(-40.,10.,vW.y)*step(600.,length(cc2)); float fall=n2(vec2(al2*2.,vW.y*.25+tt*2.2)); al=mix(al,vec3(.66,.72,.76)*(.6+.55*fall),wf*.92);
      al*=mix(vec3(.30,.37,.48),vec3(1.),vS);
      float low=smoothstep(60.,-170.,vW.y), hz=1.-exp(-max(dist-80.,0.)/2300.*(1.+2.2*low)); gHz=mix(vec3(.40,.53,.70),vec3(.64,.72,.82),low)*hz*.62;
      gB=vec3(cr-crx,0.,cr-crz)*mix(5.,9.,nr)*(1.-steep)+rN*1.7*steep*(1.-wf); gRf=mix(mix(.95,.80,steep),.40,max(wetS*steep*.6,wf)); diffuseColor.rgb=al*(1.-hz*.85);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gB,0.)).xyz);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRf;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gHz;'); };
  m.customProgramCacheKey = () => 'mafate2-far'; return m;
}
// ---- the sea of cloud that lies in the hole: three sheets over each other, each with holes of its own, so that one looks into it. A sheet ends softly where the land comes up through it
// (the height of the land is read once into a small picture). The side of a billow that looks at the sun is bright, the other side blue. It drifts
function cloudSea(scene, W, hf, SUN) {
  const N = 320, X0 = -1500, X1 = 1700, Z0 = -700, Z1 = 2100, LO = -200, HI = 56, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + (i + .5) / N * (X1 - X0), z = Z0 + (j + .5) / N * (Z1 - Z0), v = clamp(Math.round((hf(x, z)[0] - LO) / (HI - LO) * 255), 0, 255), k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; }
  const tH = new T.DataTexture(d, N, N, T.RGBAFormat, T.UnsignedByteType); tH.minFilter = tH.magFilter = T.LinearFilter; tH.wrapS = tH.wrapT = T.ClampToEdgeWrapping; tH.colorSpace = T.NoColorSpace; tH.generateMipmaps = false; tH.needsUpdate = true;
  const t = { value: 0 }, g = new T.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), out = []; W.up.push(s => { t.value = s; });
  for (const [y, thr, seed, op] of [[-98, .36, 0, 1], [-80, .43, 1, .95]]) {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t, tH: { value: tH }, thr: { value: thr }, seed: { value: seed }, op: { value: op }, sun: { value: SUN }, lit: { value: new T.Vector3(1.62, 1.58, 1.52) }, shade: { value: new T.Vector3(.58, .68, .86) } },
      vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec3 p; uniform float t,thr,seed,op; uniform vec3 sun,lit,shade; uniform sampler2D tH; ${N2}
        float dn(vec2 q){ return f2(q*.0030+seed*7.3)*.55+f2(q*.0105+seed*3.1+1.7)*.30+f2(q*.034+seed)*.15; }
        float puff(vec2 q){ vec2 i=floor(q),f=fract(q); float d=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), r=o+vec2(h2(i+o),h2(i+o+31.))-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
        void main(){ vec2 q=p.xz+vec2(t*2.4,t*1.0)*(1.+seed*.35); float n=dn(q);
          float land=mix(${LO}.,${HI}.,texture2D(tH,(p.xz-vec2(${X0}.,${Z0}.))/vec2(${X1 - X0}.,${Z1 - Z0}.)).r), gap=p.y-land;
          float pf=puff(q*.018+seed*5.)*.6+puff(q*.047+seed*2.)*.4; float gf=smoothstep(-4.,34.+26.*pf,gap);
          float a=smoothstep(thr-.02,thr+.20,n+.09*(pf-.5)+.10*smoothstep(70.,10.,gap))*gf;
          float dist=length(p-cameraPosition); a*=smoothstep(30.,120.,dist)*smoothstep(1560.,1150.,length((p.xz-vec2(${CX}.,${CZ}.))*vec2(.82,1.)));
          float ns=dn(q+sun.xz*55.), ps=puff((q+sun.xz*9.)*.018+seed*5.)*.6+puff((q+sun.xz*5.)*.047+seed*2.)*.4; float sh=clamp((n-ns)*6.+(pf-ps)*2.6+.25+.55*pf,0.,1.); vec3 c=mix(shade,lit,sh)*(.90+.20*f2(q*.03+seed)); c=mix(shade*.92,c,smoothstep(0.,.5,a));
          float hz=1.-exp(-dist/2600.); c=mix(c,vec3(.74,.80,.88)*1.15,hz*.6);
          gl_FragColor=vec4(c,a*op); }` });
    const e = new T.Mesh(g, m); e.position.set((X0 + X1) / 2, y, (Z0 + Z1) / 2); e.renderOrder = 1 + seed * .1; e.frustumCulled = false; e.userData.look2 = 1; scene.add(e); W.soft.push(e); W.hide.push(e); out.push(e);
  }
  // the top of the cloud is a real shape: billows that stand up, so that from the side one sees one behind the other. Rows run from far to near, so that the near ones are drawn over the far ones
  { const GX0 = -1150, GX1 = 1500, GZ0 = 30, GZ1 = 1560, NX = 210, NZ = 150, p = [], ix = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { p.push(mix(GX0, GX1, i / NX), 0, mix(GZ1, GZ0, Math.pow(j / NZ, 1.35))); if (i && j) { const a = (j - 1) * (NX + 1) + i - 1, d = a + NX + 1; ix.push(a, a + 1, d + 1, a, d + 1, d); } }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gg.setIndex(ix);
    const HEAD = `${N2} float puff(vec2 q){ vec2 i=floor(q),f=fract(q); float d=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), r=o+vec2(h2(i+o),h2(i+o+31.))-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
      float dn(vec2 q){ return f2(q*.0030+21.)*.60+f2(q*.0105+5.)*.40; } float top(vec2 q, out float c){ float n=dn(q), pf=puff(q*.0125)*.6+puff(q*.031+4.)*.4; c=smoothstep(.40,.60,n+.12*(pf-.5)); return c*(.30+.70*pf); }`;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t, tH: { value: tH }, sun: { value: SUN }, lit: { value: new T.Vector3(1.55, 1.51, 1.45) }, shade: { value: new T.Vector3(.46, .56, .78) } },
      vertexShader: `uniform float t; varying vec3 p,nr; varying float hh,cv; ${HEAD}
        void main(){ vec3 P=position; vec2 q=P.xz+vec2(t*2.4,t*1.0); float c,c2; float h=top(q,c), hx=top(q+vec2(14.,0.),c2), hz=top(q+vec2(0.,14.),c2); P.y=-70.+24.*h; nr=vec3(-(hx-h)*24./14.,1.,-(hz-h)*24./14.); hh=h; cv=c; p=P; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
      fragmentShader: `uniform float t; uniform vec3 sun,lit,shade; uniform sampler2D tH; varying vec3 p,nr; varying float hh,cv; ${HEAD}
        void main(){ vec2 q=p.xz+vec2(t*2.4,t*1.0); float land=mix(${LO}.,${HI}.,texture2D(tH,(p.xz-vec2(${X0}.,${Z0}.))/vec2(${X1 - X0}.,${Z1 - Z0}.)).r), gap=p.y-land;
          float d1=puff(q*.085), dx=puff(q*.085+vec2(.25,0.)), dz=puff(q*.085+vec2(0.,.25)); vec3 N=normalize(normalize(nr)+vec3(d1-dx,0.,d1-dz)*.8);
          float a=smoothstep(.03,.34,cv+.10*(d1-.5))*smoothstep(-5.,24.+16.*d1,gap); float dist=length(p-cameraPosition); a*=smoothstep(50.,200.,dist)*smoothstep(1560.,1150.,length((p.xz-vec2(${CX}.,${CZ}.))*vec2(.82,1.)));
          vec3 Vd=normalize(cameraPosition-p); float rim=abs(dot(normalize(nr),Vd)); a*=smoothstep(.0,.16,rim); float l=clamp(.42+.30*dot(N,sun)+.40*smoothstep(.05,.80,hh),0.,1.)*(.86+.14*d1); vec3 c=mix(shade,lit,l);
          float hz=1.-exp(-dist/2600.); c=mix(c,vec3(.74,.80,.88)*1.15,hz*.6); if(a<.01) discard; gl_FragColor=vec4(c,a); }` });
    const e = new T.Mesh(gg, m); e.renderOrder = 1.5; e.frustumCulled = false; e.userData.look2 = 1; scene.add(e); W.soft.push(e); W.hide.push(e); out.push(e); }
  return out;
}
// ---- sun shafts through the cloud: long sheets of light that lie along the way of the sun and always turn their face to the camera
function shafts(scene, W, SUN) {
  const R = rng(4117), p = [], q = [], uv = [], sd = [], ix = []; let n = 0;
  for (const [gx, gz, k, sp] of [[70, 330, 5, 46], [-250, 560, 4, 60], [330, 640, 4, 64], [60, 820, 5, 70]]) for (let i = 0; i < k; i++) {
    const bx = gx + (i - k / 2) * sp * (.7 + .6 * R()) + 30 * R(), bz = gz + (R() - .5) * 90, by = -100, L = 430 + R() * 160, wd = 7 + R() * R() * 26, s = R();
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(bx + SUN.x * L * v, by + SUN.y * L * v, bz + SUN.z * L * v); q.push(u * wd); uv.push(u * .5 + .5, v); sd.push(s); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aW', new T.Float32BufferAttribute(q, 1)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aD', new T.Float32BufferAttribute(sd, 1)); g.setIndex(ix);
  const t = { value: 0 }; W.up.push(s => { t.value = s; });
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t, sun: { value: SUN }, col: { value: new T.Vector3(1.0, .90, .70) } },
    vertexShader: 'attribute float aW,aD; uniform vec3 sun; varying vec2 q; varying float d; void main(){ q=uv; d=aD; vec3 sd=normalize(cross(sun,cameraPosition-position)); vec3 p=position+sd*aW; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 q; varying float d; uniform float t; uniform vec3 col; ${N2} void main(){ float e=sin(q.x*3.14159); e*=e; float al=smoothstep(0.,.10,q.y)*smoothstep(1.,.45,q.y); float fl=.55+.45*n2(vec2(d*31.,t*.11+d*9.)); float st=.75+.25*n2(vec2(q.x*9.+d*5.,q.y*.8)); gl_FragColor=vec4(col*e*al*fl*st*.085,1.); }` });
  const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 3; e.userData.look2 = 1; scene.add(e); W.soft.push(e); W.hide.push(e); return e;
}
// ---- the surface of the near ground. The shape is the old one. Grass in patches of three greens with dry places and moss, bare rock where it is steep;
// the path: trodden earth, lighter in the middle, with stones, damp places and roots that cross it; Trois Roches: grey basalt in layers, broken into blocks by cracks, with lichen, hollows that hold water, and a wet film beside the river
function groundMat(GT, { RX }) {
  const m = new T.MeshStandardMaterial({ roughness: .95 });
  m.onBeforeCompile = s => { GROUND.set(s, GT);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNw; attribute vec2 aP; varying vec2 vPath;').replace('#include <project_vertex>', '#include <project_vertex>\nvPath=aP; vW=(modelMatrix*vec4(transformed,1.)).xyz; vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNw; varying vec2 vPath; ${N2} float fR; vec3 gHz; ${GROUND.head}`).replace('#include <map_fragment>', `vec2 w=vW.xz; vec3 nW=normalize(vNw); float st=1.-nW.y, dist=length(vW-cameraPosition);
      float a=f2(w*.35), b=f2(w*2.7), c=n2(w*31.)*.4+n2(w*77.)*.35+n2(w*183.)*.25, big=f2(w*.07+5.);
      vec3 S1=texture2D(gSc,w*.45).rgb, S2=texture2D(gSc,w*1.9+.3).rgb, K1=texture2D(gRc,vec2(w.x+w.y*.4,vW.y*.8+w.y*.6)*.30).rgb, K2=texture2D(gRc,w*.17).rgb; float sl=dot(S1,vec3(.333))*.6+dot(S2,vec3(.333))*.4, kl=dot(K1,vec3(.333));
      vec3 gr=mix(vec3(.026,.064,.013),vec3(.098,.150,.030),a)*(.50+1.0*n2(w*vec2(41.,37.))); gr*=mix(vec3(1.25,1.10,.62),vec3(.70,.98,.74),smoothstep(.30,.70,big)); gr=mix(gr,vec3(.150,.128,.050)*(.6+.8*c),smoothstep(.60,.76,f2(w*.23+11.))*.5);
      gr=mix(gr,vec3(.020,.055,.018)*(.7+.6*b),smoothstep(.55,.72,f2(w*.5+3.))*.6); gr=mix(gr,vec3(.090,.058,.032)*(.6+.8*c),smoothstep(.52,.68,f2(w*.8+7.))*.8);
      float lf=smoothstep(.80,.90,n2(w*19.))*smoothstep(.40,.62,f2(w*.6+2.)); gr=mix(gr,mix(vec3(.16,.085,.030),vec3(.23,.15,.045),n2(w*53.)),lf*.75);
      vec3 rk=mix(vec3(.062,.052,.046),vec3(.200,.165,.135),kl*1.55+.25*b)*(.72+.5*f2(vec2((w.x+w.y)*1.2,vW.y*.3)));
      float isR=smoothstep(.34,.52,st+(b-.5)*.24); vec3 al=mix(gr,rk,isR); fR=mix(.93,.80,isR); float film=0.;
      float d=vPath.x, pw=vPath.y, ed=abs(d)+.34*(f2(w*1.7)-.5)+.10*(n2(w*9.)-.5); float path=smoothstep(1.10,.55,ed), mid=smoothstep(.75,.15,ed);
      vec3 ea=mix(vec3(.105,.066,.040),vec3(.215,.150,.098),mid*.7+.3*a)*(.50+1.0*sl)*(.80+.40*c); float damp=smoothstep(.55,.72,f2(w*.9+4.)); ea*=1.-.42*damp;
      float peb=smoothstep(.74,.84,n2(w*13.))*smoothstep(.35,.6,n2(w*2.3+1.)); ea=mix(ea,vec3(.19,.17,.155)*(.6+.7*c),peb*.75);
      float rt=smoothstep(.060,.018,abs(fract(w.x*.31+.8*n2(vec2(w.x*.12,4.))+.16*sin(w.y*2.1+floor(w.x*.31)))-.5))*smoothstep(.58,.70,n2(vec2(floor(w.x*.31+.8*n2(vec2(w.x*.12,4.))),7.))); ea=mix(ea,vec3(.070,.046,.030)*(.7+.6*c),rt*.85);
      al=mix(al,ea,path*(1.-isR*.4)); fR=mix(fR,mix(.88,.62,damp),path);
      float sb=smoothstep(9.8,7.6,abs(w.x-${RX.toFixed(1)})+1.6*(f2(w*.5)-.5))*smoothstep(-9.,-5.,w.y);
      { vec2 g=w*.42+vec2(f2(w*.3),f2(w*.3+5.))*.8, gi=floor(g), gf=fract(g); float d1=9.,d2=9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)), r=o+vec2(h2(gi+o),h2(gi+o+17.))-gf; float dd=dot(r,r); if(dd<d1){ d2=d1; d1=dd; } else if(dd<d2) d2=dd; }
        float crk=smoothstep(.0,.055,sqrt(d2)-sqrt(d1)), blk=h2(floor(g)+floor(vec2(sqrt(d1)*3.)));
        vec3 slb=mix(vec3(.082,.078,.078),vec3(.225,.210,.195),dot(K2,vec3(.40))+.30*f2(w*.4+2.))*(.80+.35*f2(vec2(w.x*.35,w.y*3.)))*(.88+.24*blk); slb*=mix(.42,1.,crk);
        float lich=smoothstep(.62,.74,f2(w*1.3+9.))*smoothstep(.5,.8,n2(w*23.)); slb=mix(slb,mix(vec3(.30,.31,.24),vec3(.34,.22,.06),step(.6,n2(w*1.1))),lich*.55);
        float wet=smoothstep(5.2,3.3,abs(w.x-${RX.toFixed(1)})+.6*(f2(w*1.3)-.5)), pot=smoothstep(.66,.72,f2(w*.75+13.))*crk; slb*=1.-.55*max(wet,pot);
        al=mix(al,slb,sb); fR=mix(fR,mix(.72,.16,max(wet*.8,pot)),sb); film=max(wet*.8,pot)*sb; isR=max(isR,sb); }
      { vec2 n1=texture2D(gSn,w*.45).xy*2.-1., n3=texture2D(gSn,w*1.9+.3).xy*2.-1., n4=texture2D(gRn,w*.17).xy*2.-1.; gNn.xy=mix(n1*.55+n3*.40,n4*1.2,isR)*(1.-.8*film); }
      float hz=1.-exp(-max(dist-60.,0.)/2600.); gHz=vec3(.40,.53,.70)*hz*.62; diffuseColor.rgb=al*(1.-hz*.75);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GROUND.normal).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gHz;'); };
  m.customProgramCacheKey = () => 'mafate2-ground'; return m;
}
export async function build(K, scene, W, Q, o, M) {
  const { H, SUN } = o, out = e => { scene.remove(e); const i = W.hide.indexOf(e); if (i >= 0) W.hide.splice(i, 1); const j = W.soft?.indexOf(e) ?? -1; if (j >= 0) W.soft.splice(j, 1); e.geometry?.dispose?.(); }, tell = W.set2 = {}, R = rng(9742);
  const put = e => { e.userData.look2 = 1; e.receiveShadow = true; scene.add(e); W.soft.push(e); return e; };
  // ---- room first: nothing in Mafate mirrors, so the mirror picture (every thing drawn a second time) is not made; pebbles of a few centimetres throw no shadow
  Object.defineProperty(W, 'reflect', { get: () => () => { K.S.gu.useRef.value = 0; }, set() { }, configurable: true });
  for (const e of M.grass || []) if (e.isInstancedMesh) e.castShadow = false;
  // ---- the wide land instead of the old one, and the old clouds and roofs go
  const hf = wide(o); W.H2 = (x, z) => hf(x, z)[0];
  { const old = (M.land || []).filter(e => e.isMesh)[1]; if (old) out(old); put(new T.Mesh(ring(hf, SUN), farMat(W))); }
  for (const e of [...(M.clouds || []), ...(M.roofs || [])]) out(e);
  // ---- small places where people live (îlets): a few houses with coloured roofs of sheet iron, on flat shoulders above the cloud
  { const b = new Build(), C = [[.55, .07, .05], [.10, .26, .48], [.62, .60, .55], [.09, .34, .22], [.66, .40, .08]]; let n = 0;
    for (let k = 0; k < 3000 && n < 8; k++) { const x = 60 + (R() - .5) * 900, z = 150 + R() * 700, y = hf(x, z)[0]; if (y < -34 || y > 120 || hf(x, z)[1] > .03 || Math.max(...[[16, 0], [-16, 0], [0, 16], [0, -16]].map(([u, v]) => Math.abs(hf(x + u, z + v)[0] - y))) > 6.5) continue; n++;
      for (let i = 0; i < 6; i++) { const u = x + (R() - .5) * 44, v = z + (R() - .5) * 32, h = hf(u, v)[0], c = C[R() * 5 | 0], a = R() * 3; b.at(u, h + 1.2, v, a).color(.62, .60, .54).box(7, 3.4, 5, 0, 0, 0); b.color(...c).box(8, .5, 6, 0, 1.9, 0); } }
    b.at(); const e = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), { cast: false }); put(e); tell.ilets = n; }
  // ---- the cloud in the hole, and the sun through it
  cloudSea(scene, W, hf, SUN); shafts(scene, W, SUN);
  // ---- the near ground: the same shape, a new surface
  { const e = (M.land || []).find(q => q.isMesh); if (e) { const GT = await GROUND.load(); e.material = groundMat(GT, o); } }
  W.S = K.S; clutter2('mafate', { scene, W, H, o });
}
