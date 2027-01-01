// Mafate, the new set. Only loaded with the new look (look2For('mafate')); with the old look nothing of this file runs.
// mafate.js builds the old place as always, says mark2('name') after each of its parts, and calls build() at its end. build() takes away the old pieces it replaces and puts the new ones there.
// Nothing here changes where one walks: the near ground keeps its shape (only its surface is new), W.height and W.block are the old ones, and everything new is far away, flat on the ground, or in W.soft.
// New: the wide land (walls in two steps with ribs and gullies, rock in layers with water streaks and thin falls, forest on every ledge, shadows of the ridges stored in the points),
// a sea of cloud in the hole with sun shafts through it, the near ground (grass in patches, a trodden path with roots and stones, the slab of Trois Roches in cracked basalt with a wet film),
// and room: the mirror picture is not drawn here (nothing in Mafate mirrors), pebbles throw no shadow.
// Pass 2: the cloud is photographs of real clouds on soft boards over two soft sheets (cloudSea), leaves are darker and varied (leafMat, twigPic), the small ferns are ferns2 of island2.js,
// the big aloes are built again (choca), the forest goes on beyond the strip one walks in, and far trunks have a coarser net (thin). docs/HANDOFF.md, "Wave 2 of the new look: Mafate", says the rest.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, noise, fbm, rng, Build, canvas, pic } from './kit.js';
import { GROUND } from './nature.js';
import { clutter2 } from './clutter.js';
import { ferns2, blocks2 } from './island2.js';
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
      vec3 gr=mix(vec3(.015,.044,.011),vec3(.066,.124,.026),smoothstep(.25,.80,cr))*(.65+.7*a); gr*=mix(vec3(1.),mix(vec3(.80,.95,.70),vec3(1.25,1.12,.70),h2(floor(w*.16)+floor(vec2(tr*3.)))),nr*.5); gr=mix(gr,vec3(.125,.155,.038),smoothstep(.50,.72,f2(w*.0045+3.))*.55); gr=mix(gr,vec3(.020,.052,.024),smoothstep(.72,.45,vK)*.5); gr*=vec3(1.,.88,.96); { float f1=n2(w*1.9), f3=n2(w*6.3+3.); gr=mix(gr,gr*vec3(.78,.74,.80)*(.45+1.0*f1)*(.70+.60*f3),nr); gr=mix(gr,vec3(.060,.050,.028)*(.6+.8*f3),nr*smoothstep(.62,.80,n2(w*.8+9.))*.6); }
      float steep=smoothstep(.74+.10*nr,.46+.12*nr,up+(b-.5)*.30+(c-.5)*.14); float hang=smoothstep(.36,.66,n2(vec2(al2*.035,yy*.010))+.25*(b-.5)); steep*=1.-.85*hang*smoothstep(.06,.30,up);
      vec3 al=mix(gr,rk,steep);
      float wf=0.; for(int i=0;i<${FALLS.length};i++){ float dA=(ang-FALLS[i])*${WALL}.+(n2(vec2(vW.y*.03,float(i)*7.))-.5)*14.; wf=max(wf,smoothstep(1.7+dist*.0013,.25,abs(dA))); }
      wf*=smoothstep(.80,.55,up)*smoothstep(-40.,10.,vW.y)*step(600.,length(cc2))*smoothstep(170.,400.,dist); float fall=n2(vec2(al2*2.,vW.y*.25+tt*2.2)); al=mix(al,vec3(.66,.72,.76)*(.6+.55*fall),wf*.92);
      al*=mix(vec3(.30,.37,.48),vec3(1.),vS);
      float low=smoothstep(60.,-170.,vW.y), hz=1.-exp(-max(dist-80.,0.)/2300.*(1.+2.2*low)); gHz=mix(vec3(.40,.53,.70),vec3(.64,.72,.82),low)*hz*.62;
      gB=vec3(cr-crx,0.,cr-crz)*mix(5.,9.,nr)*(1.-steep)+rN*1.7*steep*(1.-wf); gRf=mix(mix(.95,.80,steep),.40,max(wetS*steep*.6,wf)); diffuseColor.rgb=al*(1.-hz*.85);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gB,0.)).xyz);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRf;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gHz;'); };
  m.customProgramCacheKey = () => 'mafate2-far'; return m;
}
// ---- the cloud in the hole. Three things together, all soft: two flat sheets deep down (the floor of the cloud), photographs of real clouds as boards that face the camera
// (the billows on top, torn wisps that climb the ridges, and clouds that lie on the rim), and everywhere the cloud thins out where it comes near rock or land:
// the height of the land is read once into two small pictures, a wide one and a fine one around the path. Grey-blue in its own shade, warm white only where the sun hits, below white. It drifts slowly
async function cloudSea(scene, W, hf, SUN) {
  const X0 = -1500, X1 = 1700, Z0 = -700, Z1 = 2100, LO = -200, HI = 56, NB = [-170, 190, -130, 230];
  const shot = (N, x0, x1, z0, z1) => { const d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + .5) / N * (x1 - x0), z = z0 + (j + .5) / N * (z1 - z0), v = clamp(Math.round((hf(x, z)[0] - LO) / (HI - LO) * 255), 0, 255), k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const tH = shot(320, X0, X1, Z0, Z1), tN = shot(256, NB[0], NB[1], NB[2], NB[3]);
  const LAND = `uniform sampler2D tH,tN; float landAt(vec2 q){ float far=mix(${LO}.,${HI}.,texture2D(tH,(q-vec2(${X0}.,${Z0}.))/vec2(${X1 - X0}.,${Z1 - Z0}.)).r); vec2 u=(q-vec2(${NB[0]}.,${NB[2]}.))/vec2(${NB[1] - NB[0]}.,${NB[3] - NB[2]}.); float e=min(min(u.x,1.-u.x),min(u.y,1.-u.y)); if(e<=0.) return far; return mix(far,mix(${LO}.,${HI}.,texture2D(tN,u).r),smoothstep(0.,.08,e)); }`;
  const t = { value: 0 }, g = new T.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), out = [], lit = new T.Vector3(.80, .78, .74), shade = new T.Vector3(.31, .39, .54), hzC = new T.Vector3(.60, .68, .80); W.up.push(s => { t.value = s; });
  for (const [y, thr, seed, op] of [[-100, .34, 0, 1], [-84, .42, 1, .9]]) {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t, tH: { value: tH }, tN: { value: tN }, thr: { value: thr }, seed: { value: seed }, op: { value: op }, sun: { value: SUN }, lit: { value: lit }, shade: { value: shade }, hzC: { value: hzC } },
      vertexShader: 'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec3 p; uniform float t,thr,seed,op; uniform vec3 sun,lit,shade,hzC; ${LAND} ${N2}
        float dn(vec2 q){ return f2(q*.0030+seed*7.3)*.55+f2(q*.0105+seed*3.1+1.7)*.30+f2(q*.034+seed)*.15; }
        float puff(vec2 q){ vec2 i=floor(q),f=fract(q); float d=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), r=o+vec2(h2(i+o),h2(i+o+31.))-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
        void main(){ vec2 q=p.xz+vec2(t*1.1,t*.5)*(1.+seed*.35); float n=dn(q), gap=p.y-landAt(p.xz);
          float pf=puff(q*.018+seed*5.)*.6+puff(q*.047+seed*2.)*.4; float gf=smoothstep(2.,46.+30.*pf,gap);
          float a=smoothstep(thr-.04,thr+.26,n+.09*(pf-.5)+.08*smoothstep(80.,20.,gap))*gf;
          float dist=length(p-cameraPosition); a*=smoothstep(40.,160.,dist)*smoothstep(1560.,1150.,length((p.xz-vec2(${CX}.,${CZ}.))*vec2(.82,1.)));
          float ns=dn(q+sun.xz*55.), ps=puff((q+sun.xz*9.)*.018+seed*5.)*.6+puff((q+sun.xz*5.)*.047+seed*2.)*.4; float sh=clamp((n-ns)*5.+(pf-ps)*2.0+.10+.45*pf,0.,1.); vec3 c=mix(shade,lit,sh*.75)*(.90+.20*f2(q*.03+seed)); c=mix(shade*.9,c,smoothstep(0.,.6,a));
          c=mix(c,hzC,(1.-exp(-dist/2600.))*.7); gl_FragColor=vec4(c,a*op); }` });
    const e = new T.Mesh(g, m); e.position.set((X0 + X1) / 2, y, (Z0 + Z1) / 2); e.renderOrder = 1 + seed * .1; e.frustumCulled = false; e.userData.look2 = 1; scene.add(e); W.soft.push(e); W.hide.push(e); out.push(e);
  }
  // the boards. A row: x, y, z (middle), height, width by height, which photograph (+.75 = turned over), how thick, a number for the drift
  const map = await new Promise(ok => new T.TextureLoader().load('data/clouds-liftoff.jpg', ok, undefined, () => ok(null))); if (!map) return out;
  map.colorSpace = T.NoColorSpace; map.generateMipmaps = true; map.minFilter = T.LinearMipmapLinearFilter; map.needsUpdate = true;
  const R = rng(611), L = [], ASP = [1.3, 1.9, 2.0, 2.9], inHole = (x, z) => Math.hypot((x - CX) * .82, z - CZ) < 1120, add = (x, y, z, h, tile, a) => L.push([x, y, z, h, ASP[tile], tile + (R() < .5 ? .75 : .25), a, R() * 6.28]);
  // billows on the floor of cloud
  for (let k = 0; k < 9000 && L.length < 330; k++) { const x = -1000 + R() * 2300, z = 30 + R() * 1500; if (!inHole(x, z) || hf(x, z)[0] > -92 || fbm(x * .0026 + 3, z * .0026, 3) < .40) continue; const tile = [0, 2, 3, 2, 0, 3, 1][R() * 7 | 0], h = 38 + R() * R() * 58; add(x, -96 + h * .36 + R() * 8, z, h, tile, .92); }
  // wisps that climb the ridges: where the land comes up out of the cloud
  for (let k = 0, n = 0; k < 9000 && n < 110; k++) { const x = -900 + R() * 2100, z = 30 + R() * 1400, y = hf(x, z)[0]; if (!inHole(x, z) || y < -88 || y > -22 || Math.hypot(x - 5, z) < 150 || fbm(x * .004 + 9, z * .004, 3) < .47) continue; const h = 20 + R() * 34; add(x, y + h * .30 + 3, z, h, 0, .34 + R() * .22); n++; }
  // clouds on the rim: they lie on the top of the wall and hang over it, in groups, with gaps of blue between them
  for (let k = 0, n = 0; k < 900 && n < 46; k++) { const a = R() * 6.283; if (fbm(a * 1.4 + 2, .5, 3) < .50) continue; let top = -1e9, rt = 700; for (let r = 640; r < 980; r += 20) { const y = hf(CX + Math.cos(a) * r / .82, CZ + Math.sin(a) * r)[0]; if (y > top) { top = y; rt = r; } } const over = R() < .4, r = rt + (over ? -40 - R() * 50 : 30 + R() * 120), h = 110 + R() * 150; add(CX + Math.cos(a) * r / .82, top + (over ? -h * .12 - R() * 50 : h * .16), CZ + Math.sin(a) * r, h, [0, 1, 2, 3][R() * 4 | 0], over ? .78 : .95); n++; }
  L.sort((p, q) => Math.hypot(q[0] - 5, q[2]) - Math.hypot(p[0] - 5, p[2]));
  const n = L.length, bg = new T.InstancedBufferGeometry(), base = new T.PlaneGeometry(1, 1), aP = new Float32Array(n * 4), aQ = new Float32Array(n * 4); L.forEach((r, i) => { aP.set(r.slice(0, 4), i * 4); aQ.set(r.slice(4), i * 4); });
  bg.index = base.index; bg.setAttribute('position', base.attributes.position); bg.setAttribute('uv', base.attributes.uv); bg.setAttribute('aP', new T.InstancedBufferAttribute(aP, 4)); bg.setAttribute('aQ', new T.InstancedBufferAttribute(aQ, 4)); bg.instanceCount = n;
  const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t, map: { value: map }, tH: { value: tH }, tN: { value: tN }, lit: { value: lit }, shade: { value: shade }, hzC: { value: hzC } },
    vertexShader: `attribute vec4 aP,aQ; uniform float t; varying vec2 vQ; varying vec3 vW; varying float vA,vS,vD;
      void main(){ vec3 c=aP.xyz; c.x+=sin(t*.021+aQ.w)*aP.w*.16; c.z+=cos(t*.017+aQ.w*1.7)*aP.w*.12; c.y+=sin(t*.05+aQ.w*2.3)*aP.w*.02;
        vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 q=position.xy*vec2(aP.w*aQ.x,aP.w);
        vW=c+rt*q.x+up*q.y; vQ=position.xy; vS=aQ.y; vec4 mv=viewMatrix*vec4(vW,1.); vD=-mv.z; vA=aQ.z*smoothstep(aP.w*.55,aP.w*1.9,length(c-cameraPosition)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 lit,shade,hzC; uniform float t; varying vec2 vQ; varying vec3 vW; varying float vA,vS,vD; ${LAND}
      void main(){ float ti=floor(mod(vS,4.)); vec2 uv=vQ+.5; if(fract(vS)>.5) uv.x=1.-uv.x; vec4 tx=texture2D(map,(clamp(uv,.01,.99)+vec2(mod(ti,2.),1.-floor(ti*.5)))*.5);
        float gap=vW.y-landAt(vW.xz), a=smoothstep(.06,.80,tx.g)*vA*smoothstep(1.,26.,gap); if(a<.004) discard;
        float l=smoothstep(.18,.95,tx.r)*(.55+.45*smoothstep(-.22,.12,vQ.y)); vec3 c=mix(shade,lit,l); c=mix(c,hzC,(1.-exp(-vD/2600.))*.7); gl_FragColor=vec4(c,a); }` });
  const e = new T.Mesh(bg, bm); e.frustumCulled = false; e.renderOrder = 1.6; e.userData.look2 = 1; scene.add(e); W.soft.push(e); W.hide.push(e); out.push(e); W.set2 && (W.set2.boards = n);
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
      float isR=smoothstep(.24,.40,st+(b-.5)*.26+(big-.5)*.10); gr=mix(gr,vec3(.018,.046,.014)*(.6+.9*n2(w*vec2(9.,7.)))*(.7+.6*c),smoothstep(.10,.24,st)*.85); gr*=vec3(.98,.84,.92)*.88; vec3 al=mix(gr,rk,isR); fR=mix(.93,.80,isR); float film=0.;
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
        float wet=smoothstep(5.2,3.3,abs(w.x-${RX.toFixed(1)})+.6*(f2(w*1.3)-.5)), pot=smoothstep(.66,.72,f2(w*.75+13.))*crk; slb*=1.-.48*max(wet,pot);
        al=mix(al,slb,sb); fR=mix(fR,mix(.78,.56,max(wet*.8,pot)),sb); film=max(wet*.8,pot)*sb*.6; isR=max(isR,sb); }
      { vec2 n1=texture2D(gSn,w*.45).xy*2.-1., n3=texture2D(gSn,w*1.9+.3).xy*2.-1., n4=texture2D(gRn,w*.17).xy*2.-1.; gNn.xy=mix(n1*.55+n3*.40,n4*1.2,isR)*(1.-.8*film); }
      float hz=1.-exp(-max(dist-60.,0.)/2600.); gHz=vec3(.40,.53,.70)*hz*.62; diffuseColor.rgb=al*(1.-hz*.75);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GROUND.normal).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gHz;'); };
  m.customProgramCacheKey = () => 'mafate2-ground'; return m;
}
// ---- leaves of the new look: darker and more olive, every bunch in a tone of its own, and the sun comes through a leaf only when one looks against the sun. They move a little
function leafMat(W, map, key, o = {}) {
  const m = new T.MeshStandardMaterial({ map, vertexColors: true, alphaTest: o.cut ?? .42, side: T.DoubleSide, roughness: o.rough ?? .72 }), t = W.leafT ||= (() => { const u = { value: 0 }; W.up.push(s => { u.value = s; }); return u; })();
  const amp = (o.wind ?? .035).toFixed(3), sat = (o.sat ?? .62).toFixed(2), dark = (o.dark ?? 1.45).toFixed(2), thr = (o.through ?? .55).toFixed(2), y0 = (o.y0 ?? .6).toFixed(2);
  m.onBeforeCompile = s => { s.uniforms.tL = t;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tL; varying vec3 vLw;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 ip=vec3(0.);\n#ifdef USE_INSTANCING\n ip=instanceMatrix[3].xyz;\n#endif\n float ph=ip.x*.37+ip.z*.23, k=${amp}*smoothstep(${y0},${y0}+2.5,position.y); transformed.x+=k*sin(tL*1.1+ph+position.y*1.3+position.z*.9); transformed.z+=k*cos(tL*.9+ph*1.7+position.x*1.1); transformed.y+=k*.5*sin(tL*1.6+ph+position.x*2.+position.z*2.); vLw=ip*.61+position; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLw; float lfh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float lfn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(lfh(i),lfh(i+vec3(1,0,0)),f.x),mix(lfh(i+vec3(0,1,0)),lfh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lfh(i+vec3(0,0,1)),lfh(i+vec3(1,0,1)),f.x),mix(lfh(i+vec3(0,1,1)),lfh(i+vec3(1,1,1)),f.x),f.y),f.z); }')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.6,.1)), n1=lfn(vLw*.75), n3=lfn(vLw*2.9+7.); c=mix(vec3(l),c,${sat})*${dark}; c*=mix(vec3(1.22,1.02,.58),vec3(.74,.96,.88),smoothstep(.25,.75,n1)); c*=.62+.76*n3; diffuseColor.rgb=c; }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ vec3 L=directionalLights[0].direction; float ag=pow(max(0.,dot(-geometryViewDir,L)),1.5); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.25,1.30,.45)*max(0.,-dot(geometryNormal,L))*(.10+.90*ag)*${thr}; }\n#endif`); };
  m.customProgramCacheKey = () => 'mafate2-leaf' + key; return m;
}
// a spray of a tamarin of the heights, as a picture: twigs that go out from the middle, with long bent leaves to both sides, each leaf shaded and with a rib; young ones yellow-green, a few old ones brown.
// K.card of site.js shows the left half of a picture, so the right half stays empty
const twigPic = () => pic(canvas(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const R = rng(77), S = 512, rgb = (c, k = 1) => `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip();
  for (let b = 0; b < 11; b++) { const L = S * (.27 + R() * .17), P = []; let x = S / 2 + (R() - .5) * 40, y = S / 2 + (R() - .5) * 40, a = b / 11 * 6.283 + R() * .6; for (let i = 0; i <= 12; i++) { P.push([x, y, a]); a += (R() - .5) * .38; x += Math.cos(a) * L / 12; y += Math.sin(a) * L / 12; }
    g.strokeStyle = '#3d3224'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); const age = R();
    P.forEach(([x, y, a], i) => { if (i < 2) return; for (const sd of [-1, 1]) { if (R() < .12) continue; const la = a + sd * (.70 + R() * .55), l = 34 + R() * 24, wd = 8 + R() * 5, q = R(), tone = q < .06 ? [126, 104, 58] : q < .16 + age * .2 ? [166, 172, 86] : [92 + R() * 44, 132 + R() * 44, 76 + R() * 34], bend = (R() - .5) * 10;
        g.save(); g.translate(x, y); g.rotate(la); const gr = g.createLinearGradient(0, -wd, 0, wd); gr.addColorStop(0, rgb(tone, .70)); gr.addColorStop(.46, rgb(tone, 1.04)); gr.addColorStop(.54, rgb(tone, .92)); gr.addColorStop(1, rgb(tone, .58)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -wd + bend, l, bend * .5); g.quadraticCurveTo(l * .55, wd + bend, 0, 0); g.fill();
        g.strokeStyle = rgb(tone, 1.25); g.globalAlpha = .55; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(l * .5, bend * .55, l - 2, bend * .5); g.stroke(); g.globalAlpha = 1; g.restore(); } }); }
  g.restore(); }), { clamp: 1 });
// ---- the choca (a Furcraea, the big green aloe of the island's slopes): a rosette of long folded sword leaves, old ones hanging dry underneath; some carry the dry pole of their one flowering
function choca(scene, W, spots) {
  const mk = pole => { const b = new Build(), R = rng(pole ? 41 : 43), tone = (b0, l, c0, c1, dry) => { for (let i = b0; i < b.p.length / 3; i++) { const d = clamp(Math.hypot(b.p[i * 3], b.p[i * 3 + 1] - .25, b.p[i * 3 + 2]) / l), k = mix(.55, 1, smooth(0, .3, d)) * (.85 + .3 * noise(i * .37, d * 7)); const c = dry ? c0 : [mix(c0[0], c1[0], smooth(.72, 1, d)), mix(c0[1], c1[1], smooth(.72, 1, d)), mix(c0[2], c1[2], smooth(.72, 1, d))]; b.c.splice(i * 3, 3, c[0] * k, c[1] * k, c[2] * k); } };
    for (let i = 0; i < 38; i++) { const a = i * 2.39996 + R() * .3, q = i / 38, dry = i < 6, up = dry ? -.55 + R() * .3 : .12 + 1.22 * Math.pow(q, 1.25), l = (dry ? .9 : 1.25 + .5 * Math.sin(q * 3.1)) * (.9 + R() * .25), wmax = .075 + .03 * R(), droop = dry ? .5 : .42 * (1 - q) + .06, b0 = b.p.length / 3;
      b.color(1, 1, 1).sheet(4, 9, (u, v) => { const s = (u - .5) * 2 * wmax * Math.pow(Math.max(0, Math.sin(Math.min(1, v * 1.02 + .06) * 3.14159)), .55) * (1 - v * .35), r = l * v * Math.cos(up) + l * .12 * v * v * Math.sin(up), y = .25 + l * v * Math.sin(up) - droop * l * v * v + Math.abs(u - .5) * .09 * (1 - v); return [Math.cos(a) * r - Math.sin(a) * s, y, Math.sin(a) * r + Math.cos(a) * s]; }, 1, 1);
      tone(b0, l, dry ? [.19, .15, .085] : [mix(.048, .075, q), mix(.105, .145, q), mix(.045, .050, q)], [.16, .15, .06], dry); }
    if (pole) { const H = 5.6, P = []; for (let i = 0; i <= 8; i++) P.push(V(.10 * Math.sin(i * .5), .3 + H * i / 8, .06 * Math.sin(i * .8 + 1))); b.color(.16, .145, .085).tube(P, P.map((_, i) => .055 - .044 * i / 8), 7);
      for (let i = 0; i < 24; i++) { const v = .42 + .56 * i / 24, p = P[Math.min(8, Math.round(v * 8))], y = .3 + H * v, a = i * 2.39996, l = (1.05 - .85 * Math.pow((v - .42) / .56, 1.3)) * (.8 + R() * .4), e = V(Math.cos(a) * l, y + l * .42, Math.sin(a) * l), m2 = V(Math.cos(a) * l * .5 + p.x, y + l * .30, Math.sin(a) * l * .5 + p.z);
        b.color(.17, .155, .09).tube([V(p.x, y, p.z), m2, V(e.x + p.x, e.y - l * .08, e.z + p.z)], [.014, .009, .004], 4);
        for (let k = 0; k < 5; k++) { const f = .35 + .65 * R(), bx = mix(p.x, e.x + p.x, f) + (R() - .5) * .06, by = mix(y, e.y, f) * 1 + (R() - .5) * .05 + (f > .5 ? l * .10 * Math.sin(f * 3.14) : l * .12 * f), bz = mix(p.z, e.z + p.z, f) + (R() - .5) * .06, c = R(); b.at(bx, by, bz, R() * 6, R() * 2, R() * 2).color(...(c < .6 ? [.21, .23, .10] : [.32, .30, .17])).box(.045 + R() * .03, .07 + R() * .04, .045 + R() * .03); b.at(); } } }
    return b.geo(); };
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: T.DoubleSide }), O = new T.Object3D(), out = [];
  for (const pole of [1, 0]) { const L = spots.filter((_, i) => (i === 0 || i === 1 || i === 5) === !!pole); if (!L.length) continue; const e = new T.InstancedMesh(mk(pole), m, L.length); L.forEach(([x, y, z, s, r], i) => { O.position.set(x, y, z); O.rotation.set(0, r, 0); O.scale.setScalar(s); O.updateMatrix(); e.setMatrixAt(i, O.matrix); }); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.userData.look2 = 1; scene.add(e); W.soft.push(e); out.push(e); }
  return out;
}
export async function build(K, scene, W, Q, o, M) {
  const { H, SUN } = o, out = e => { scene.remove(e); const i = W.hide.indexOf(e); if (i >= 0) W.hide.splice(i, 1); const j = W.soft?.indexOf(e) ?? -1; if (j >= 0) W.soft.splice(j, 1); e.geometry?.dispose?.(); }, tell = W.set2 = {}, R = rng(9742);
  const put = e => { e.userData.look2 = 1; e.receiveShadow = true; scene.add(e); W.soft.push(e); return e; };
  // ---- room first: nothing in Mafate mirrors, so the mirror picture (every thing drawn a second time) is not made; pebbles of a few centimetres throw no shadow
  Object.defineProperty(W, 'reflect', { get: () => () => { K.S.gu.useRef.value = 0; }, set() { }, configurable: true });
  for (const e of M.grass || []) if (e.isInstancedMesh) e.castShadow = false;
  // half of the tufts of grass: the ground itself shows grass now (they were put down in a random order, so the rest is spread evenly)
  { const e = (M.grass || []).find(q => q.isInstancedMesh); if (e) e.count = Math.round(e.count * .5); }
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
  await cloudSea(scene, W, hf, SUN); shafts(scene, W, SUN);
  // ---- the near ground: the same shape, a new surface
  { const e = (M.land || []).find(q => q.isMesh); if (e) { const GT = await GROUND.load(); e.material = groundMat(GT, o); } }
  // ---- plants. The leaves of the old trees get a new picture and a new surface; the beards of lichen and the fronds of the tree ferns the new surface
  { const twig = leafMat(W, twigPic(), 'twig', { wind: .04 }), beard = (M.forest || []).find(e => e.material?.map?.image?.width === 64), bm = beard && leafMat(W, beard.material.map, 'beard', { cut: .5, dark: .50, sat: .5, through: .2, wind: .05, y0: 0 }); let fm = null;
    for (const e of M.forest || []) if (e.isInstancedMesh && e.material.alphaTest) { const w = e.material.map?.image?.width; if (w === 256) e.material = twig; else if (w === 64) e.material = bm; }
    for (const e of M.ferns || []) if (e.isInstancedMesh && e.material.alphaTest && e.material.map) e.material = fm ||= leafMat(W, e.material.map, 'frond', { cut: .4, dark: .44, sat: .56, through: .4, wind: .03, y0: 1.2 }); }
  // the small ferns are the ferns of island2.js, at the old places; the big aloes are built again (choca)
  { const F = M.ferns || [], Mx = new T.Matrix4(), P = V(), Qn = new T.Quaternion(), Sc = V(), read = e => { const L = []; for (let i = 0; i < e.count; i++) { e.getMatrixAt(i, Mx); Mx.decompose(P, Qn, Sc); L.push([P.x, P.y, P.z, Sc.x, 2 * Math.atan2(Qn.y, Qn.w)]); } return L; };
    const small = F.find(e => e.isInstancedMesh && e.count > 100), aloe = F.find(e => e.isInstancedMesh && e.count === 7 && !e.material.map);
    if (small) { const L = read(small).map(([x, y, z, s, r]) => [x, y + .02, z, s * .62, r]); out(small); tell.ferns = ferns2(scene, W, L, { cast: 0 }).length; }
    if (aloe) { const L = read(aloe).map(([x, y, z, s, r]) => [x, y + .04, z, s, r]); out(aloe); choca(scene, W, L); tell.choca = L.length; } }
  // ---- the forest goes on beyond the strip one walks in: real trees for the next fifty metres (no shadows of their own), and further away only crowns
  { const kinds = [0, 1, 2, 3].map(k => (M.forest || []).filter(e => e.isInstancedMesh).slice(k * 3, k * 3 + 2)), mid = [[], [], [], []], rocks = [], RR = rng(5151), PZ = o.PZ, slope = (x, z) => Math.hypot(hf(x + 2, z)[0] - hf(x - 2, z)[0], hf(x, z + 2)[0] - hf(x, z - 2)[0]) / 4;
    for (let k = 0; k < 5200; k++) { const x = -190 + RR() * 400, z = -170 + RR() * 420, d = Math.abs(z - PZ(clamp(x, -100, 110))) + Math.max(0, Math.abs(x - 5) - 105), y = hf(x, z)[0], sl = slope(x, z); if (d < 25 || y < -62 || Math.abs(x - o.RX) < 13 && d < 60) continue;
      if (sl > 1.25) { if (d < 110 && rocks.length < 44 && RR() < .5) rocks.push([x, y - .2, z, .8 + RR() * 1.6]); continue; }
      if (d < 115 && sl < .95 && mid.flat().length < 180 && RR() < (d < 70 ? 1 : .5) && !mid.flat().some(q => Math.hypot(q[0] - x, q[2] - z) < 4.2)) mid[RR() * 4 | 0].push([x, y - .2, z, .9 + RR() * .6, RR() * 6.28]); }
    // a trunk of these trees has 1872 triangles (a trunk and seven limbs, each a grid of 13 points around). For the trees one never stands beside, the same points with a coarser net: 256 triangles
    const thin = g => { if (g.attributes.position.count !== 1118) return g; const ix = [], grid = (b, nu, nv, su, sv) => { for (let j = 0; j < nv; j += sv) for (let i = 0; i < nu; i += su) { const j2 = Math.min(nv, j + sv), a = b + j * (nu + 1) + i, d = a + su, f = b + j2 * (nu + 1) + i, e = f + su; ix.push(a, d, e, a, e, f); } }; grid(0, 12, 22, 3, 2); for (let k = 0; k < 7; k++) grid(299 + k * 117, 12, 8, 4, 2); const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(ix); return o; };
    const O = new T.Object3D(); mid.forEach((L, k) => (kinds[k] || []).forEach((src, j) => { if (!L.length) return; const e = new T.InstancedMesh(j ? src.geometry : thin(src.geometry), src.material, L.length); L.forEach(([x, y, z, s, a], i) => { O.position.set(x, y, z); O.rotation.set(0, a, 0); O.scale.setScalar(s); O.updateMatrix(); e.setMatrixAt(i, O.matrix); }); e.castShadow = false; e.receiveShadow = true; e.frustumCulled = false; put(e); }));
    blocks2(scene, W, rocks, { color: '#4a443e' }); tell.trees = [mid.flat().length, rocks.length]; }
  W.S = K.S; clutter2('mafate', { scene, W, H, o });
}
