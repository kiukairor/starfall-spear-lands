// beau2.js: the new set of the quarter Beaubreuil by day. Only with the new look (look2For), for the places `beaubreuil`, `last` (The Last Key) and `after` (4:13).
// beaubreuil.js builds the quarter as always. With the switch on it calls open2() right after makeSite(), and N2.build() / N2.close() around K.done().
// With the switch off nothing of this file is loaded. The dark home (darkhome2.js) is not touched: it builds the quarter by night and has its own set.
//   windows: every window of the blocks is a room of its own (a faked room behind the glass, net curtains, drapes, blinds, a plant on the sill, here and there a lamp)
//   loggias: things of the people who live there (washing on a rack, towels and rugs over the rail, reed screens, flower boxes, dishes, chairs, a bike, a cupboard)
//   ground: lawns worn by feet (paths across the corners, bare earth under trees and behind the hoop, dry patches, daisies), paint of the court that peels,
//     and the small things of the shared kit (clutter.js): gum, tar seams, cracks, damp, covers, oil under the cars, litter at the bins, chalk
// Hidden old pieces: only the flat glass of the block windows (their frames and bars stay). Ways, spots, people and collision are the old ones.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, noise, fbm, rng, canvas, pic } from './kit.js';
import { M } from './moves.js'; import { low } from './skins.js'; import { Night } from './site.js'; import { clutter2 } from './clutter.js';

const soft = e => { e.userData.look2 = 1; e.userData.soft = 1; return e; };
// the lawns of the court (x0, x1, z0, z1), as in beaubreuil.js, and the trees that stand on them
const LAWNS = [[-24, -6.4, 4, 22], [-24, -10, -32, -1], [-3.2, 14.8, 11.5, 22], [-6.4, 14.8, -35, -19]];
const TREES = [[-19, 16], [-10.5, 9], [-20, -8], [-14, -24], [1.5, 17.5], [11, 18], [-1, -29], [10, -26]];
// the map of wear covers this piece of the world
const MX = -25, MZ = -36, MW = 41, MH = 59, MS = 24;

// ---- before the quarter is built: every window of a block is written down (where, how big) and its flat glass is left out
export function open2(K, scene, Q, id) {
  const wins = [], old = K.window;
  K.window = (h, z, col, o = {}) => {
    if (o.glass === null || o.ny !== 1 || h.w < .9 || h.arch) return old(h, z, col, o);
    wins.push({ m: K.B.plain.m.clone(), x: h.x, y: h.y, w: h.w, h: h.h, z, door: h.h > 1.8 ? 1 : 0 });
    return old(h, z, col, { ...o, glass: null });
  };
  const N2 = { id, wins }, done = K.done;
  // K.done() closes the merged shapes: just before it the things of this file go in, just after it the lawn and the small things follow
  K.done = (...a) => { build(K, scene, Q, N2, K.W); const W = done(...a); close(K, scene, Q, N2, W); return W; };
  return N2;
}

// ---- the glass of the blocks: one mesh, one material. Each window has a seed; the shader builds a room behind it
function windowMat() {
  // the seed of a window is a whole number and is rounded again here: a value that comes through a varying is not exactly the same in every pixel, and a hash makes dots out of that
  const frag = `{ float sd=floor(vS.z+.5), w=vS.x, hh=vS.y, door=step(.5,vS.w);
    float r1=h21(vec2(sd,1.7)), r2=h21(vec2(sd,5.3)), r3=h21(vec2(sd,9.1)), r4=h21(vec2(sd,13.9)), r5=h21(vec2(sd,21.3));
    vec3 Tn=normalize(vT2), Nn=normalize(cross(Tn,vec3(0.,1.,0.))), Rv=normalize(vW-cameraPosition);
    vec3 d=vec3(dot(Rv,Tn),Rv.y,-dot(Rv,Nn)); d.z=max(d.z,.06);
    vec2 p=vec2(vQ.x*w,vQ.y*hh);
    float mx=.5+1.4*r2, sill=mix(.95,.12,door), top=.30, D=2.8+1.6*r3;
    float tx=abs(d.x)<1e-4?1e5:(d.x>0.?(w+mx-p.x):(-mx-p.x))/d.x, ty=abs(d.y)<1e-4?1e5:(d.y>0.?(hh+top-p.y):(-sill-p.y))/d.y, tz=D/d.z, t=min(tx,min(ty,tz));
    vec3 hit=vec3(p,0.)+d*t;
    vec3 wc=r1<.22?vec3(.74,.70,.60):r1<.42?vec3(.78,.74,.55):r1<.58?vec3(.60,.68,.72):r1<.72?vec3(.66,.70,.58):r1<.86?vec3(.76,.64,.58):vec3(.80,.79,.76);
    vec3 rc;
    if(t==tz){ vec2 bu=vec2((hit.x+mx)/(w+2.*mx),(hit.y+sill)/(hh+sill+top)); rc=wc*.9;
      float fx=.25+.5*r4; vec2 fq=abs(bu-vec2(fx,.62))-vec2(.07+.05*r5,.09); float fm=max(fq.x,fq.y);
      if(fm<0.) rc=mix(vec3(.25,.18,.12),vec3(.5+.4*r2,.45,.3+.5*r3),smoothstep(-.006,-.016,fm));
      float dx=fract(fx+.45); if(r5>.45&&bu.x>dx&&bu.x<dx+.20&&bu.y<.74) rc=wc*.28;
      if(r4>.5&&bu.y<.36&&abs(bu.x-fract(fx+.2))<.16) rc=vec3(.30,.20,.12); }
    else if(t==ty){ rc=d.y>0.?vec3(.82,.81,.78):(r2<.5?vec3(.34,.24,.15):vec3(.42,.40,.36)); }
    else rc=wc*(d.x>0.?.78:.92);
    float dep=hit.z/D; rc*=mix(1.,.30,smoothstep(0.,1.,dep))*.30;
    float lit=step(.91,h21(vec2(sd,31.7)));
    vec3 Lp=vec3(w*.5+(r4-.5)*mx,hh+top-.55,D*.62), dl=hit-Lp; float glow=exp(-dot(dl,dl)*.8);
    vec3 em=vec3(1.,.64,.32)*(.9*glow+.10)*lit*uLamp; rc*=1.+1.5*lit*glow;
    float c0=.10; vec2 q=p+d.xy/d.z*c0; vec2 cu=vec2(q.x/w,q.y/hh); float inW=step(0.,cu.x)*step(cu.x,1.)*step(0.,cu.y)*step(cu.y,1.);
    float kind=h21(vec2(sd,41.3)), pal=h21(vec2(sd,47.9)); vec3 cc=vec3(0.); float ca=0.; float fw=fwidth(q.x)+fwidth(q.y), k1=clamp(1.3-fw*30.,0.,1.), k2=clamp(1.3-fw*18.,0.,1.);
    vec3 dr=pal<.18?vec3(.78,.74,.62):pal<.34?vec3(.72,.55,.22):pal<.48?vec3(.62,.34,.22):pal<.62?vec3(.22,.36,.46):pal<.74?vec3(.36,.42,.26):pal<.86?vec3(.50,.50,.52):vec3(.82,.80,.76);
    vec3 net=vec3(.84,.83,.78);
    if(kind<.30){ float f=mix(.5,.5+.5*sin(cu.x*w*42.+sin(cu.y*2.6+sd*9.)*1.3),k1); cc=net*(.70+.30*f); ca=(.58+.26*f)*smoothstep(.015,.05,cu.y); }
    else if(kind<.60){ float op=.08+.34*r4, op2=.08+.34*r5; float m=max(smoothstep(op+.008,op-.008,cu.x),smoothstep(1.-op2-.008,1.-op2+.008,cu.x)); float f=mix(.5,.5+.5*sin(cu.x*w*30.+sd*7.),k1); cc=dr*(.62+.38*f); ca=m;
      if(r2>.5){ float f2=mix(.5,.5+.5*sin(cu.x*w*46.),k1); vec3 n2=net*(.72+.28*f2); cc=mix(n2,cc,m); ca=max(m,.50+.2*f2); } }
    else if(kind<.74){ float bl=.25+.65*r4; float m=smoothstep(bl-.006,bl+.006,cu.y); float sl=mix(.92,.84+.16*smoothstep(.40,.60,abs(fract(cu.y*hh*22.)-.5)*2.),k2); cc=mix(vec3(.80,.79,.74),dr,step(.6,r5))*sl; ca=m; }
    ca*=inW;
    if(h21(vec2(sd,53.1))>.62&&door<.5){ vec2 pc=vec2(w*(.2+.6*r2),.17); vec2 e=(q-pc)/vec2(.19,.21); float pm=smoothstep(1.,.72,length(e)+.22*sin(atan(e.y,e.x)*7.+sd*30.))*inW; cc=mix(cc,vec3(.10,.19,.07)*(.8+.4*vn(q*23.)*k2),pm); ca=max(ca,pm); }
    vec3 col=mix(rc,cc*.74,ca);
    col+=vec3(.012)*fb(p*2.6+sd*.37)*k2;
    diffuseColor.rgb=col; totalEmissiveRadiance+=em*(1.-ca*.75); }`;
  const m = low(new T.MeshPhysicalMaterial({ roughness: .045, ior: 1.8, specularIntensity: 1, envMapIntensity: 1.5 }), frag, { head: 'varying vec4 vS; varying vec3 vT2; varying vec2 vQ; uniform float uLamp;', u: { uLamp: { value: 1 } }, key: 'beau2win' });
  const f0 = m.onBeforeCompile; m.onBeforeCompile = s => { f0(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; attribute vec3 aT; varying vec4 vS; varying vec3 vT2; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=aS; vT2=aT; vQ=uv;'); };
  return m;
}
function windows(scene, N2) {
  const P = [], Nn = [], U = [], S = [], Tn = [], I = [], a = V(), b = V(), c = V(), d = V(), t = V(), n = V(), up = V(0, 1, 0);
  N2.wins.forEach((w, i) => { const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, y0 = w.y, y1 = w.y + w.h, z = w.z - .02, k = P.length / 3;
    a.set(x0, y0, z).applyMatrix4(w.m); b.set(x1, y0, z).applyMatrix4(w.m); c.set(x1, y1, z).applyMatrix4(w.m); d.set(x0, y1, z).applyMatrix4(w.m); t.subVectors(b, a).normalize(); n.crossVectors(t, up).normalize();
    const sd = 1 + (i * 7919 + 131) % 997;
    for (const [q, u, v] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]]) { P.push(q.x, q.y, q.z); Nn.push(n.x, n.y, n.z); U.push(u, v); S.push(w.w, w.h, sd, w.door); Tn.push(t.x, t.y, t.z); }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3); w.at = a.clone().add(c).multiplyScalar(.5); w.n = n.clone(); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 4)); g.setAttribute('aT', new T.Float32BufferAttribute(Tn, 3)); g.setIndex(I);
  const e = new T.Mesh(g, windowMat()); e.receiveShadow = true; e.castShadow = false; e.userData.look2 = 1; scene.add(e); return e;
}

// ---- the loggias: what people keep there. Everything goes into the merged shapes of the quarter (no new draw call). Origin: the middle of the floor at the face of the block, +z looks out.
function loggias(K, N2) {
  const { B } = K, R = rng(4120), CL = [[.62, .60, .55], [.14, .24, .42], [.56, .30, .16], [.60, .50, .24], [.24, .36, .26], [.50, .18, .30], [.66, .64, .60], [.20, .20, .22]], pick = A => A[R() * A.length | 0];
  const chair = (x, z, ry, c) => K.move(x, 0, z, ry, () => { const p = B.paint.color(...c); p.box(.40, .03, .40, 0, .43, 0).box(.40, .40, .03, 0, .66, -.19); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.box(.03, .43, .03, i * .18, .215, j * .18); });
  const rack = (x, z, ry) => K.move(x, 0, z, ry, () => { const ir = B.iron.color(.55, .56, .58); for (const s of [-1, 1]) { ir.tube([V(s * .42, 0, -.30), V(s * .42, 1.28, 0), V(s * .42, 0, .30)], .009, 4); ir.box(.012, .012, .9, s * .42, 1.22, 0); } for (let i = 0; i < 7; i++) ir.box(.86, .008, .008, 0, 1.22, -.42 + i * .14);
    for (let i = 0; i < 6; i++) { if (R() < .3) continue; const c = pick(CL), zz = -.42 + i * .14 + .07 * (R() - .5), wd = .30 + R() * .42, x0 = -.40 + R() * (.8 - wd), len = .30 + R() * .55; B.cloth.color(...c.map(v => v * (.85 + R() * .3))); B.cloth.sheet(2, 3, (u, v) => [x0 + u * wd, 1.225 - v * len, zz + .012 * Math.sin(u * 5 + v * 4 + i)], 1, 1); } });
  const bike = (x, z, ry, c) => K.move(x, 0, z, ry, () => { const ir = B.iron.color(.03, .03, .03), ring = (cx) => ir.tube(Array.from({ length: 13 }, (_, i) => V(cx + Math.cos(i / 12 * 6.2832) * .33, .34 + Math.sin(i / 12 * 6.2832) * .33, 0)), .018, 4); ring(-.52); ring(.52);
    const p = B.paint.color(...c); p.tube([V(-.52, .34, 0), V(-.12, .34, 0), V(.30, .80, 0), V(-.22, .82, 0), V(-.12, .34, 0)], .016, 4); p.tube([V(.52, .34, 0), V(.34, .92, 0)], .016, 4); p.tube([V(-.52, .34, 0), V(-.22, .82, 0), V(-.26, .95, 0)], .014, 4); ir.box(.22, .04, .10, -.27, .97, 0); ir.tube([V(.34, .92, -.22), V(.34, .96, .22)], .012, 4); }, .13);
  const cloth = (x0, wd, len, c) => { B.cloth.color(...c); B.cloth.sheet(3, 4, (u, v) => [x0 + u * wd, 1.0 - Math.max(0, v - .12) * len / .88, v < .12 ? -.05 + v / .12 * .09 : .04 + .012 * Math.sin(u * 8 + v * 3)], 1, 1); };
  const box = (x, z, n) => { for (let i = 0; i < n; i++) B.plain.color(.40 + R() * .1, .30 + R() * .06, .18 + R() * .04).box(.44 - i * .04, .28, .34, x + (R() - .5) * .05, .14 + i * .285, z, 1); };
  for (const w of N2.wins) { if (!w.door) continue; K.spot(0, 0, 0, 0);
    const fy = w.y - .03, low = w.at.y < 8.5, high = w.at.y > 17;
    K.inside(w.m.clone().multiply(new T.Matrix4().makeTranslation(w.x, fy, w.z + 1.28)), () => {
      // over the rail, seen from the ground: towels and rugs, a reed screen, flower boxes, a dish
      const a = R(); if (a < .16) { B.wood.color(.46, .38, .22).box(2.38, .90, .02, 0, .52, .012, 3); for (let i = 0; i < 4; i++) B.iron.color(.1, .1, .1).box(.012, .03, .03, -1 + i * .66, .9, .03); }
      else if (a < .50) { let x = -1.1 + R() * .4; const n = 1 + (R() * 3 | 0); for (let i = 0; i < n && x < .75; i++) { const wd = .38 + R() * .5; cloth(x, Math.min(wd, 1.15 - x), .35 + R() * .55, pick(CL).map(v => v * (.85 + R() * .3))); x += wd + .06 + R() * .3; } }
      if (R() < .30) { const x = (R() - .5) * 1.2, c = pick([[.42, .20, .12], [.62, .60, .56], [.10, .16, .10]]); B.paint.color(...c).box(.86, .15, .19, x, .90, .14); K.leaves(x, .97, .14, .40, .20, .09, 14, .075, [.55, .80, .42]); K.leaves(x, 1.04, .15, .40, .16, .09, 8, .05, pick([[1.4, .35, .45], [1.3, .9, .3], [1.25, .55, .95], [1.3, 1.25, 1.15]]), 1); }
      if (R() < .22) K.move((R() < .5 ? -.75 : .8), 1.22, .12, (R() - .5) * .6, () => { B.paint.color(.60, .595, .57).lathe([[.001, .10], [.18, .06], [.34, 0]], 14, 1, 1); B.iron.color(.16, .16, .16).tube([V(0, .05, 0), V(.02, .30, .10)], .010, 4); }, 1.25);
      // behind the rail: what stands higher than the rail is seen from below, the rest only from the blocks opposite and on the low floors
      const b2 = R(); if (b2 < .26) rack((R() - .5) * 1.0, -.62, (R() - .5) * .5); else if (b2 < .38) bike((R() - .5) * .5, -1.0, (R() - .5) * .2, pick([[.10, .22, .50], [.55, .10, .08], [.12, .12, .13], [.62, .50, .10]]));
      else if (b2 < .50) { B.paint.color(.62, .61, .58).box(.62, 1.55, .40, (R() < .5 ? -.85 : .85), .775, -.98); }
      else if (b2 < .60) K.move((R() - .5) * 1.4, 0, -.55, 0, () => { B.iron.color(.5, .5, .5).tube([V(0, 0, 0), V(0, 1.95, 0)], .016, 5); B.cloth.color(...pick([[.62, .20, .12], [.14, .30, .46], [.66, .62, .50], [.20, .36, .22]])).lathe([[.001, 1.98], [.09, 1.6], [.075, 1.05], [.02, .98]], 8, 1, 1); });
      if (!high && R() < .55) { const c = pick([[.62, .61, .58], [.10, .24, .16], [.22, .22, .23]]), x = (R() - .5) * 1.1; chair(x, -.72, .3 + R() * .6, c); if (R() < .6) chair(x + .75, -.62, -.5 - R() * .5, c); if (low && R() < .5) B.paint.color(...c).box(.52, .03, .52, x + .38, .68, -.20).box(.05, .68, .05, x + .38, .34, -.20); }
      if (R() < .28) box((R() < .5 ? -.9 : .9), -.95, 1 + (R() * 3 | 0));
      if (R() < .30) { const x = (R() - .5) * 1.8, z = -.30 - R() * .2; K.move(x, 0, z, 0, () => B.paint.color(.44, .22, .13).turn([[.17, .32], [.12, 0]], 9, 1, 1)); K.leaves(x, .36, z, .26, .85 + R() * .5, .24, 16, .10, [.5, .78, .40]); }
    }); }
  K.spot(0, 0, 0, 0);
}

// ---- the lawns: where feet have cut paths, where nothing grows under a tree, where the summer has dried the grass. One picture seen from above, read by the lawn
function wornMap() {
  const R = rng(733), X = x => (x - MX) * MS, Z = z => (z - MZ) * MS;
  return canvas(Math.round(MW * MS), Math.round(MH * MS), g => { g.fillStyle = '#000'; g.fillRect(0, 0, 9999, 9999); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    const path = (P, w = .8, k = 1) => { const Q = []; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], n = Math.max(2, Math.hypot(bx - ax, bz - az) / 1.2 | 0); for (let j = 0; j < n; j++) { const t = j / n, x = mix(ax, bx, t), z = mix(az, bz, t); Q.push([x + (noise(x * .6, z * .6 + 3) - .5) * .9, z + (noise(x * .6 + 9, z * .6) - .5) * .9]); } } Q.push(P[P.length - 1]);
      for (const [ww, a] of [[2.3, .10], [1.6, .16], [1.1, .26], [.7, .42]]) { g.strokeStyle = `rgba(255,0,0,${a * k})`; g.lineWidth = ww * w * MS; g.beginPath(); Q.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); } };
    const blob = (x, z, r, k = 1, ch = '255,0,0') => { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * MS); q.addColorStop(0, `rgba(${ch},${.85 * k})`); q.addColorStop(.55, `rgba(${ch},${.5 * k})`); q.addColorStop(1, `rgba(${ch},0)`); g.fillStyle = q; g.fillRect(X(x - r), Z(z - r), 2 * r * MS, 2 * r * MS); };
    // the short ways that everybody takes
    path([[-6.0, 22.2], [-12, 16.5], [-18, 10.5], [-24.4, 4.4]]); path([[-6.0, 7.5], [-8.8, 3.8]], .7);
    path([[15.0, 22.2], [9, 17.6], [3, 13.6], [-1.4, 11.2]]); path([[5.6, 22.4], [5.0, 17], [5.3, 11.2]], .7, .8);
    path([[-9.8, -1.2], [-14, -6], [-19, -10.5], [-24.4, -15.2]]); path([[-9.8, -16.5], [-12.5, -21], [-14.2, -24.2]], .8);
    path([[-6.6, -19.2], [0, -25], [7, -30], [15, -34.8]], 1, .9);
    // behind the hoop, where every ball is fetched; round the playground; beside the benches
    blob(4.4, -19.9, 2.6, 1.1); blob(2.6, -19.6, 1.4); blob(6.4, -19.7, 1.5); blob(-6.9, 14, 1.5); blob(-10.5, -8, 1.5); blob(-6.8, 21.6, 1.4); blob(14.4, 21.6, 1.3);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = 1.1 + .25 * noise(i * .7, 2); blob(-17 + Math.cos(a) * 4.1 * r, -27.5 + Math.sin(a) * 3.3 * r, .9, .6); }
    // under the trees
    for (const [x, z] of TREES) { blob(x, z, 1.5 + R() * .7, .75); blob(x + (R() - .5) * 1.5, z + (R() - .5) * 1.5, 1.0, .5); }
    // along the kerbs, and at every corner that is cut
    for (const [a, b, c, d] of LAWNS) { g.strokeStyle = 'rgba(255,0,0,.20)'; g.lineWidth = .55 * MS; g.strokeRect(X(a), Z(c), (b - a) * MS, (d - c) * MS); for (const [x, z] of [[a, c], [b, c], [a, d], [b, d]]) blob(x, z, 1.3 + R() * .8, .7);
      for (let i = 0; i < 10; i++) { const e = R() * 4 | 0, t = R(); blob(e < 2 ? mix(a, b, t) : e === 2 ? a : b, e === 0 ? c : e === 1 ? d : mix(c, d, t), .5 + R() * .7, .5); } }
    // dry patches (green channel)
    for (const [a, b, c, d] of LAWNS) for (let i = 0; i < 14; i++) blob(mix(a, b, R()), mix(c, d, R()), 1.2 + R() * 2.6, .5 + R() * .4, '0,255,0');
  });
}
function lawnMat(N2) {
  const cv = N2.worn = wornMap(), tex = pic(cv, { clamp: 1, data: 1 }); tex.flipY = false; tex.needsUpdate = true;
  const frag = `{ vec2 wu=(vW.xz-vec2(${MX}.,${MZ}.))/vec2(${MW}.,${MH}.); vec4 wm=texture2D(worn2,wu)*step(0.,wu.x)*step(wu.x,1.)*step(0.,wu.y)*step(wu.y,1.);
    float a=fb(vW.xz*.7), b=vn(vW.xz*38.), c=vn(vW.xz*vec2(90.,70.));
    vec3 g=diffuseColor.rgb*(.45+.75*b*.6+.55*c)*(.65+.7*a);
    float dry=clamp(wm.g*1.1+smoothstep(.52,.80,fb(vW.xz*.23+4.))*.55,0.,1.); g=mix(g,vec3(.150,.135,.050)*(.7+.6*c),dry*.60);
    g=mix(g,vec3(.16,.13,.05),smoothstep(.60,.80,fb(vW.xz*1.7+9.))*.5);
    float e=wm.r+(fb(vW.xz*2.7)-.5)*.55+(vn(vW.xz*17.)-.5)*.22; float bare=smoothstep(.40,.62,e);
    vec3 earth=vec3(.150,.112,.070)*(.70+.6*vn(vW.xz*9.))*(.85+.3*c); earth=mix(earth,vec3(.215,.185,.140),smoothstep(.72,.98,e)*.7);
    g=mix(g,earth,bare);
    float ds=step(.988,h21(floor(vW.xz*13.)))*smoothstep(.50,.66,fb(vW.xz*.45+20.))*(1.-bare); g=mix(g,vec3(.62,.62,.52),ds*.85);
    diffuseColor.rgb=g; }`;
  return low(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), frag, { head: 'uniform sampler2D worn2;', u: { worn2: { value: tex } }, key: 'beau2lawn' });
}

// ---- the basketball court: paint that peels down to the asphalt, most where feet turn under the hoop and along the edges; faded by the sun; cracks with moss
function court(scene) {
  const cx = 4.4, cz = -8.6, w = 14.5, d = 15.5, PX = 52, cw = Math.round(w * PX), ch = Math.round(d * PX), R = rng(91);
  const c = canvas(cw, ch, g => { const im = g.createImageData(cw, ch), D = im.data; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const x = i / PX - w / 2, z = j / PX - d / 2, n1 = fbm(x * .55 + 3, z * .55 + 1), n2 = fbm(x * 5.5, z * 5.5 + 7), n3 = noise(x * 31, z * 31);
      const hoop = Math.exp(-(x * x + (z + 6.2) * (z + 6.2)) / 11), key = Math.exp(-(x * x * .5 + (z + 2.2) * (z + 2.2)) / 6) * .6, edge = smooth01((Math.max(Math.abs(x) - 6.2, Math.abs(z) - 6.7) + .9) / .9) * .55, mid = Math.exp(-(x * x + z * z) / 30) * .3;
      const wz = Math.max(hoop, key, edge, mid), chip = smooth01((n2 * .62 + n1 * .46 + wz * .26 - .86) / .03), k = (j * cw + i) * 4;
      const fadeA = smooth01((n1 - .45) / .25) * .12, gr = 46 + n3 * 18;
      if (chip > .01) { D[k] = gr; D[k + 1] = gr; D[k + 2] = gr + 3; D[k + 3] = 255 * Math.min(1, chip * .96 + fadeA); } else { D[k] = 186; D[k + 1] = 186; D[k + 2] = 172; D[k + 3] = 255 * fadeA * (.6 + .8 * n3); } }
    g.putImageData(im, 0, 0);
    // cracks, and moss in them
    for (let q = 0; q < 5; q++) { let x = R() * cw, y = R() * ch, a = R() * 6.28; const P = [[x, y]]; for (let i = 0; i < 40; i++) { a += (R() - .5) * .8; x += Math.cos(a) * 14; y += Math.sin(a) * 14; P.push([x, y]); } g.strokeStyle = 'rgba(14,14,15,.82)'; g.lineWidth = 2.2; g.beginPath(); P.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
      for (const [px, py] of P) if (R() < .55) { g.fillStyle = `rgba(${52 + R() * 24 | 0},${66 + R() * 24 | 0},${30 + R() * 12 | 0},${.35 + R() * .3})`; g.beginPath(); g.ellipse(px + (R() - .5) * 6, py + (R() - .5) * 6, 2 + R() * 5, 2 + R() * 3, R() * 3, 0, 7); g.fill(); } }
    // dirt that the rain leaves in the low places
    for (let q = 0; q < 26; q++) { const x = R() * cw, y = R() * ch, r = 30 + R() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(58,50,38,.20)'); gr.addColorStop(1, 'rgba(58,50,38,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  const tex = pic(c, { clamp: 1 }), g = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m = new T.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const e = soft(new T.Mesh(g, m)); e.position.set(cx, .024, cz); e.receiveShadow = true; e.castShadow = false; e.renderOrder = 1; scene.add(e); return e;
}
const smooth01 = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---- the small things of the shared kit (clutter.js calls this through PLACES). Nothing stands on a way: the court, the path from the ship to the court,
// the lane to the blue door and the square where one starts stay free; solid things stand against kerbs, walls and bins
export function small(K, o) {
  const R = K.R, HZ = 3, ry = () => R() * 6.28;
  const paved = (x, z) => !LAWNS.some(([a, b, c, d]) => x > a - .2 && x < b + .2 && z > c - .2 && z < d + .2) && !(x > 19.4) && !(Math.abs(x - 4.4) < 7.2 && Math.abs(z + 8.6) < 7.7);
  // chewing gum: where people wait and sit
  const gum = (x, z, r, n) => K.scatter(n, R => { const a = R() * 6.28, q = Math.sqrt(R()) * r, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (paved(px, pz)) K.stain('gum', px, pz, .45 + R() * .45, { ry: ry(), k: .75 + R() * .25 }); });
  gum(3.6, 36.2, 4.5, 26); gum(-4.6, 14, 2.6, 14); gum(-8.0, -8, 2.4, 12); gum(15.6, 16, 2.4, 12); gum(-3.4, 27.4, 3, 12); gum(-2.4, 27.6, 7, 16); gum(4.4, .2, 3.2, 12); gum(12.6, -8, 2.6, 8); gum(-26.2, 14, 6, 10); gum(17.5, 3.5, 3, 8);
  // tar seams, cracks, damp
  K.scatter(26, R => { const x = -22 + R() * 40, z = 22.6 + R() * 11; K.stain('tar', x, z, 1, { ry: (R() < .6 ? 0 : 1.57) + (R() - .5) * .2, sx: 3 + R() * 4, sz: .8, k: .5 }); });
  K.scatter(14, R => { const z = -34 + R() * 52; K.stain('tar', 17.2 + (R() - .5) * 2.4, z, 1, { ry: 1.57 + (R() - .5) * .2, sx: 3 + R() * 4, sz: .8, k: .5 }); });
  K.scatter(46, R => { const x = -24 + R() * 43, z = -38 + R() * 74; if (paved(x, z)) K.stain('crack', x, z, .7 + R() * .9, { ry: ry(), k: .34 }); });
  K.scatter(60, R => { const [a, b, c, d] = LAWNS[R() * 4 | 0], e = R() * 4 | 0, t = R(), x = e === 0 ? a - .35 : e === 1 ? b + .35 : mix(a, b, t), z = e === 2 ? c - .35 : e === 3 ? d + .35 : mix(c, d, t); K.stain(R() < .35 ? 'moss' : 'damp', x, z, 1, { ry: e < 2 ? 1.57 : 0, sx: 1.2 + R() * 1.6, sz: .6 + R() * .5, k: .8 }); });
  K.scatter(24, R => { const x = -24 + R() * 43, z = -38 + R() * 74; if (paved(x, z)) K.stain('damp', x, z, 1, { ry: ry(), sx: 1.6 + R() * 2.4, sz: 1.4 + R() * 1.8, k: .55 + R() * .3 }); });
  // iron covers and grates
  for (const [x, z] of [[3.6, 24.3], [12.2, 27.6], [-6.5, 26.8], [17.3, 14.5], [17.1, -2.5], [-4.8, 8.2], [-8.4, -14.5], [17.0, -24]]) K.flat('cover', x, z, .78, { ry: ry(), y: .006 }).stain('damp', x, z, 1.7, { k: .6 });
  for (const [x, z] of [[-3.3, 22.5], [14.9, 22.4], [19.3, 9.6], [19.3, -3.2], [14.9, 11.0], [-9.7, -1.2], [-24.2, 22.6]]) K.flat('grate', x, z, .48, { ry: 0, y: .006 });
  // where the cars stand: oil, tyre marks
  for (let i = 0; i < 7; i++) { const z = 30 - i * 3.1; K.stain('oil', -26.9 + (R() - .5) * .6, z + (R() - .5) * .5, .7 + R() * .6, { k: .75 }); if (R() < .6) K.stain('tyre', -25.0, z + (R() - .5) * .4, 1, { ry: 1.57, sx: 1.6, sz: 2.6, k: .5 }); }
  for (let i = 0; i < 3; i++) K.stain('oil', 21.8 + (R() - .5) * .4, -19.5 - i * 5.4 + (R() - .5), .8 + R() * .5, { k: .7 });
  K.scatter(8, R => K.stain('tyre', -4 + R() * 14, 36.2 + R() * 1.8, 1, { ry: 1.57 + (R() - .5) * .12, sx: 1.7, sz: 4 + R() * 3, k: .4 }));
  // leaves of the summer that the wind has put at the kerbs, paper near the bins
  K.scatter(90, R => { const [tx, tz] = TREES[R() * TREES.length | 0], a = R() * 6.28, q = 1 + R() * 5, x = tx + Math.cos(a) * q, z = tz + Math.sin(a) * q; if (paved(x, z)) K.flat(R() < .7 ? 'leafA' : 'leafB', x, z, .08 + R() * .05, { ry: ry(), rx: (R() - .5) * .2, c: [.30 + R() * .16, .34 + R() * .12, .10], y: .012 }); });
  for (const [x, z] of [[-7.4, 23.6], [-9.0, -2.6], [11.8, 23.4], [15.9, 27.4]]) { K.scatter(3, R => K.flat('paper', x + (R() - .5) * 2.2, z + (R() - .5) * 2.2, .16 + R() * .12, { ry: ry(), c: [.8, .8, .76], y: .012 })); K.stain('damp', x, z, 1.8, { k: .7 }); }
  // chalk on the square: a hopscotch
  { const x0 = 6.4, z0 = 25.2, C = [.74, .74, .70]; for (const dz of [-.3, .3]) K.flat('paper', x0 + 1.6, z0 + dz, 1, { sx: 3.3, sz: .035, c: C, y: .007 }); for (let i = 0; i < 8; i++) K.flat('paper', x0 + i * .46, z0, 1, { sx: .035, sz: .6, c: C, y: .007 }); }
  // at the bins: a bag that did not fit, a carton
  K.thing('bag', -8.15, 23.55, .4, { s: .8 }).thing('carton', 12.55, 23.5, .5).thing('bag', -9.75, -2.7, 2, { s: .75 });
  for (const [x, z, r] of [[-8.15, 23.55, .34], [12.55, 23.5, .36], [-9.75, -2.7, .32]]) o.W.solid?.push([x, z, r]);
  // pots at the gates of the lane, a cat on a garden wall, pigeons on the lawn far from every way
  K.thing('pot', 19.62, HZ - 13 + 4.3, 1, { s: 1.1 }).thing('pot', 19.62, HZ + 13 - 4.3, 2, { s: .9, c: [1, .85, .5] });
  K.thing('cat', 19.86, HZ + 13 + 2.2, 1.2, { y: .665, soft: 1 });
  for (const [x, z, a] of [[9.2, 15.4, .4], [9.8, 15.9, 2.2], [8.6, 16.2, 4], [10.4, 15.1, 5.2], [-16.5, 18.6, 1], [-15.9, 19.2, 3]]) K.thing('pigeon', x, z, a, { y: .1, soft: 1 });
}

// ---- before K.done(): everything that goes into the merged shapes of the quarter, and the meshes of this file
function build(K, scene, Q, N2, W) {
  N2.glass = windows(scene, N2); loggias(K, N2); N2.court = court(scene);
}
// ---- the old grass blades (tufts() of nature.js, one instanced mesh) do not stand on bare earth: where the map of wear is red, a blade is made very small and put under the ground
function bald(scene, cv) {
  const w = cv.width, h = cv.height, D = cv.getContext('2d').getImageData(0, 0, w, h).data, m = new T.Matrix4(), z0 = new T.Matrix4().makeScale(.001, .001, .001);
  for (const e of scene.children) { if (!e.isInstancedMesh || e.material?.side !== T.DoubleSide || e.material.roughness !== .75 || !e.material.vertexColors) continue; let n = 0;
    for (let i = 0; i < e.count; i++) { e.getMatrixAt(i, m); const x = m.elements[12], z = m.elements[14], u = Math.round((x - MX) * MS), v = Math.round((z - MZ) * MS); if (u < 0 || v < 0 || u >= w || v >= h) continue; if (D[(v * w + u) * 4] > 84) { z0.elements[12] = x; z0.elements[13] = -1; z0.elements[14] = z; e.setMatrixAt(i, z0); n++; } }
    if (n) e.instanceMatrix.needsUpdate = true; }
}
// ---- after K.done(): the lawn reads the map of wear; the small things of the kit. Night.on only says "another sun" here (last.js), so it is put aside for the kit
function close(K, scene, Q, N2, W) {
  if (W.lawn) { W.lawn.material = N2.lawn = lawnMat(N2); bald(scene, N2.worn); }
  const N = Night.on; Night.on = null; try { clutter2(N2.id, { scene, W, small }); } finally { Night.on = N; }
  W.beau2 = N2;
}

// ---- more people, in groups, each in the middle of something (The Last Key: frozen at 4:12; 4:13: the same people, and they move again).
// last.js calls crowd2() when it makes its cast and stand(W, c, frozen) when it places people; after.js calls stand(W, c, 0).
// Nobody stands on a way: the court, the path from the ship to the court, the lane to the blue door and the middle of the square stay free.
// [key, body, clip, x, z, looks at x, z, where in the clip 0..1, a child of the yard (not shown at 4:13, where the real ones come)]
const CROWD = [
  ['b2a', 'p6', 'f_gestic_talk_relaxed_01', -6.3, 29.2, -5.3, 29.9, .35], ['b2b', 'p7', 'm_gestic_listen_accept_01', -5.2, 30.0, -6.3, 29.2, .6], ['b2c', 'p4', 'f_gestic_laugh_low', -5.2, 28.7, -6.1, 29.4, .5],
  ['b2d', 'k2', 'f_wave_01', 10.4, 25.3, 7.5, 25.2, .45, 1], ['b2e', 'a4', 'm_crouch_idle', 5.7, 25.2, 7.5, 25.2, .3, 1], ['b2f', 'k5', 'm_run_fast_01', 8.3, 25.2, 5.7, 25.2, .38, 1],
  ['b2g', 'p3', 'm_cell_phone_textmessage', 13.9, -13.6, 4.4, -16, .5], ['b2h', 'a7', 'm_gestic_talk_neutral_01', 13.2, -12.5, 13.9, -13.6, .42, 1],
];
export async function crowd2(Person, c) {
  for (const [k, body, clip] of CROWD) { const p = await Person.make(body), f = clip.slice(0, 2); p.acts({ walk: f + 'walk_neutral_01', run: f + 'run_neutral_01', idle: [clip] }); p.calm = true; p.think = null; p.root.traverse(m => { if (m.material?.isMeshStandardMaterial) m.material.envMapIntensity = 1.1; }); c[k] = p; }
  return { stand(W, c, frozen, me) { if (me) globalThis.__beau2me = me; for (const [k, , clip, x, z, tx, tz, t, kid] of CROWD) { const p = c[k]; if (!p) continue; const q = M.c[clip]; Object.assign(p, { x, z, yaw: Math.atan2(tx - x, tz - z), v: 0, hands: null, think: null, stop: frozen ? 1 : 0 }); if (q) p.now = { c: q, t: t * Math.max(.2, (q.dur || 2) - 1) }; p.was = null; p.b2 = frozen || !kid; p.root.visible = false; }
    // a group is drawn only within 36 metres of the hero (each body is drawn again for every shadow and for the wet ground); it comes and goes in the haze
    if (!W.beau2crowd) { W.beau2crowd = 1; W.up.push(() => { const me = globalThis.__beau2me; for (const [k, , , x, z] of CROWD) { const p = c[k]; if (!p) continue; const d = me ? Math.hypot(me.x - x, me.z - z) : 0; p.root.visible = !!p.b2 && (p.root.visible ? d < 38 : d < 35); } }); } } };
}
