// wish2.js: the new set of "The city that waits" (place `wish`). Only with the new look (look2For('wish')); wish.js calls city2() at the end of its make().
// What it builds: towers of mirror glass and white porcelain that show the real sky (towers2), a far town in the haze (inside towers2),
// a floor of polished dark stone with seams that mirrors a little (ground2), robots in small groups that are ready for a wish nobody made (groups2),
// and the light of the held-back morning and of the morning itself (dawn2, driven by W.dawn as before).
// The story, the ways, the rows in the square, Noon, the garden and every word are the old ones: nothing here is solid, and nothing stands where one can walk.
import * as T from './lib/three.module.min.js';
import { V, clamp, mix, smooth, Build, rng } from './kit.js';
import { floor } from './floor.js';
import { clutter2 } from './clutter.js';
const TAU = 6.28319, SHELL = [.70, .725, .745], GLASS = [.030, .046, .050], COBALT = [.035, .085, .34], DARK = [.030, .034, .040];
// ---- the numbers of the two lights. n: the morning is held back (W.dawn 0), d: the sun is there (W.dawn 1)
export const AIR2 = {
  k: [.24, .56], knee: [.45, .55], see: [1.0, .80], halo: [.25, .9],
  tintN: [.80, .84, 1.04], tintD: [1.04, .99, .95], lowN: [.055, .060, .085], lowD: [.38, .35, .35],
};
// ---- outlines of the towers: they are vessels. [radius, height] from the ground up. A piece higher than 4 is glass, a shorter one porcelain
const KINDS = [
  // the flame
  [[3.3, 0], [3.7, 1.2], [3.5, 10], [2.7, 24], [1.5, 36], [.35, 45], [.001, 47]],
  // the stand with three plates
  [[1.9, 0], [1.5, 8.4], [5.0, 9.4], [5.3, 10.0], [5.0, 10.6], [1.5, 11.6], [1.3, 18.4], [4.1, 19.3], [4.3, 19.9], [4.1, 20.5], [1.2, 21.4], [1.0, 27.6], [2.7, 28.3], [2.8, 28.8], [.001, 30.4]],
  // the vase
  [[4.5, 0], [3.6, 6], [2.9, 13], [3.3, 20], [4.1, 26], [4.2, 27.4], [3.4, 27.9], [.001, 28]],
  // the bottle with a long neck
  [[3.0, 0], [3.9, 3.2], [4.1, 9], [3.6, 15], [1.5, 21], [1.15, 24.5], [1.1, 33], [1.7, 35.2], [1.75, 35.8], [1.2, 36.1], [.001, 36.2]],
];
const at = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const a = P[i - 1], b = P[i], t = (y - a[1]) / Math.max(.001, b[1] - a[1]); return mix(a[0], b[0], t * t * (3 - 2 * t)); } return 0; };
// one tower. nu: points around, fine: 1 = near (collars, hoops of blue), 0 = far away
function towerG(P, nu, fine) {
  const b = new Build();
  for (let i = 0; i < P.length - 1; i++) {
    const y0 = P[i][1], y1 = P[i + 1][1], tall = y1 - y0 > 4, n = tall ? Math.max(2, Math.round((y1 - y0) / (fine ? 2.4 : 7))) : (fine ? 3 : 1);
    b.color(...(tall ? GLASS : SHELL)).sheet(nu, n, (u, v) => { const y = mix(y0, y1, v), r = Math.max(.001, at(P, y)), a = u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
    if (!fine) continue;
    // a collar of porcelain round the glass every few floors, with a thin hoop of blue under it
    if (tall) for (let y = y0 + 4.8; y < y1 - 2.4; y += 7.2) {
      b.color(...SHELL).sheet(nu, 3, (u, v) => { const q = y + (v - .5) * .62, r = at(P, q) + .05 + .22 * Math.sin(v * Math.PI), a = u * TAU; return [Math.sin(a) * r, q, Math.cos(a) * r]; });
      b.color(...COBALT).sheet(nu, 1, (u, v) => { const q = y - .50 + (v - .5) * .16, r = at(P, q) + .035, a = u * TAU; return [Math.sin(a) * r, q, Math.cos(a) * r]; });
    }
    // and two hoops of blue where porcelain ends
    else if (y1 - y0 > .45) for (const q0 of [y0 + .10, y1 - .10]) { const r0 = at(P, q0); if (r0 > .5) b.color(...COBALT).sheet(nu, 1, (u, v) => { const q = q0 + (v - .5) * .07, r = at(P, q) + .03, a = u * TAU; return [Math.sin(a) * r, q, Math.cos(a) * r]; }); }
  }
  const g = b.geo(), p = g.attributes.position, o = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) o.set([p.getX(i), p.getY(i), p.getZ(i), .37], i * 4); g.setAttribute('aO', new T.BufferAttribute(o, 4)); return g;
}
// ---- the glass: every pane is flat and a little crooked, so the sky breaks at each seam. The sky it shows is the photograph of the place
function glassM(U) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aO; varying vec3 vW; varying vec3 vO; varying float vId;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vO=aO.xyz;
      #ifdef USE_INSTANCING
        vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vId=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
      #else
        vW=(modelMatrix*vec4(transformed,1.)).xyz; vId=aO.w;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vO; varying float vId; uniform sampler2D tSky; uniform mat3 skyRot; uniform vec3 skyTint,skyLow,sunD,win; uniform float skyK,skyKnee,sunK;
      float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      vec3 skyAt(vec3 w){ vec3 n=skyRot*w; float u=atan(n.z,n.x)*.15915494+.5, e=asin(clamp(n.y,-1.,1.))*.63661977;
        vec3 v=pow(texture2D(tSky,vec2(u,clamp(e,.003,.997))).rgb,vec3(2.2)); vec3 c=v/max(1.-v,vec3(.016)); float l=dot(c,vec3(.2126,.7152,.0722)); c*=skyTint*skyK/(1.+l*skyKnee);
        float s=max(dot(w,sunD),0.); c+=vec3(1.,.86,.66)*(pow(s,1200.)*40.+pow(s,60.)*1.4)*sunK;
        float az=atan(w.x,w.z), top=.03+.20*h1(vec2(floor(az*23.),3.))*h1(vec2(floor(az*7.),5.)); float town=smoothstep(top,top-.012,w.y);
        vec3 tc=skyLow*.55+win*.10*step(.86,h1(floor(vec2(az*170.,w.y*120.))));
        return mix(c,tc,town); }
      float gGl,gSeam,gA,gIa,gIh,gUh,gR1,gR2; vec3 gNw;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { gGl=1.-step(.06,vColor.g); gA=atan(vO.x,vO.z); float fa=gA/6.28319*34., fh=vO.y/1.2; gIa=floor(fa); gIh=floor(fh); float ua=fract(fa); gUh=fract(fh); float tw=floor(vId*97.);
        gR1=h1(vec2(gIa,gIh)+tw); gR2=h1(vec2(gIa,gIh)*1.7+3.1+tw); gSeam=(1.-smoothstep(.0,.045,min(ua,1.-ua))*smoothstep(.0,.06,min(gUh,1.-gUh)))*gGl;
        vec3 tint=mix(vec3(.30,.37,.45),vec3(.43,.42,.39),step(.55,fract(vId*7.)))*(.93+.14*gR1);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(tint,vec3(.05,.055,.06),gSeam),gGl); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.26,mix(.035,.5,gSeam),gGl);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(0.,.9,gGl);')
      .replace('#include <normal_fragment_maps>', `{ vec3 nw=inverseTransformDirection(normal,viewMatrix); float da=((gIa+.5)/34.*6.28319-gA+(gR1-.5)*.016)*gGl, c=cos(da), s=sin(da);
        nw=vec3(nw.x*c+nw.z*s,nw.y+(gR2-.5)*.014*gGl,nw.z*c-nw.x*s); gNw=normalize(nw); normal=normalize((viewMatrix*vec4(gNw,0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float some=step(.42,h1(vec2(gIh,floor(vId*97.)+9.))), line=smoothstep(.11,.05,gUh)*some, room=step(.93,gR2)*(1.-gSeam);
        totalEmissiveRadiance+=win*(line*.42+room*.30*(.5+.5*gR1))*gGl; }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { vec3 vd=normalize(vW-cameraPosition); radiance=skyAt(reflect(vd,gNw)); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=1.-gGl;');
  };
  m.customProgramCacheKey = () => 'wish2glass'; return m;
}
// ---- the towers. list: [x, z, size, kind 0..2, turn] as wish.js makes it; every seventh becomes a bottle. Then the town far away, small copies in the haze
export function towers2(scene, W, list, U) {
  // one shape for the whole town, near and far: one draw call in the picture and one in the mirror. Each point keeps its place in its own tower (aO.xyz) and the number of its tower (aO.w): the glass needs both
  const mat = W.glass2 = glassM(U), R = rng(2027), P = [], Nn = [], C = [], O = [], I = []; let n = 0;
  const add = (g, x, z, sc, t, y0, id) => { const gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color, ct = Math.cos(t), st = Math.sin(t);
    for (let k = 0; k < gp.count; k++) { const px = gp.getX(k), py = gp.getY(k), pz = gp.getZ(k), nx = gn.getX(k), nz = gn.getZ(k); P.push(x + (px * ct + pz * st) * sc, py * sc + y0, z + (pz * ct - px * st) * sc); Nn.push(nx * ct + nz * st, gn.getY(k), nz * ct - nx * st); C.push(gc.getX(k), gc.getY(k), gc.getZ(k)); O.push(px, py, pz, id); }
    const ix = g.index; for (let k = 0; k < ix.count; k++) I.push(ix.getX(k) + n); n += gp.count; };
  // near: the places of the old towers. Every seventh pair is a bottle
  const G1 = KINDS.map(P => towerG(P, 30, 1));
  list.forEach((q, i) => add(G1[i % 7 === 3 || i % 7 === 6 ? 3 : q[3]], q[0], q[1], q[2], q[4] || 0, 0, R()));
  // far away: 150 to 340 m, taller, so that they stand above the near ones. Not where the sun is
  const G2 = KINDS.map(P => towerG(P, 14, 0)), F = [], sunA = Math.atan2(.30, .90);
  for (let i = 0; i < 1400 && F.length < 110; i++) {
    const a = R() * TAU, r = 150 + Math.pow(R(), .8) * 190, x = Math.sin(a) * r, z = Math.cos(a) * r, sc = 1.5 + R() * 1.9 + r * .002, da = Math.abs(Math.atan2(Math.sin(a - sunA), Math.cos(a - sunA)));
    if (da < .20 || F.some(q => Math.hypot(q[0] - x, q[1] - z) < 5.2 * (q[2] + sc))) continue;
    F.push([x, z, sc]); add(G2[i % 4], x, z, sc, R() * 6, -2, R());
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aO', new T.Float32BufferAttribute(O, 4)); g.setIndex(I);
  const e = new T.Mesh(g, mat); e.castShadow = false; e.receiveShadow = true; e.frustumCulled = false; scene.add(e); W.soft.push(e); for (const q of [...G1, ...G2]) q.dispose();
  return [e];
}
// ---- the floor: big slabs of dark polished stone in a running bond, pale veins, fine seams. A band of pale stone leads through the middle, with a line of blue porcelain on each side
const STONE = `float row=floor(w.y/1.5); vec2 p=vec2(w.x+mod(row,2.)*1.5,w.y); vec2 id=vec2(floor(p.x/3.),row); vec2 f=vec2(fract(p.x/3.)*3.,fract(p.y/1.5)*1.5); float ed=min(min(f.x,3.-f.x),min(f.y,1.5-f.y));
  float seam=1.-smoothstep(.004,.012,ed); float r=hq(id), r2=hq(id+9.7), n=fq(w*.55+r*17.), big=fq(w*.07+3.);
  vec3 c=mix(vec3(.100,.108,.128),vec3(.160,.165,.180),r*.6+n*.4); c*=.80+.40*big;
  vec2 q=w*mix(.5,.9,r2)+vec2(r,r2)*31.; float v1=abs(fq(q*.8+fq(q*2.)*.9)-.5); float vein=smoothstep(.020,.004,v1)*smoothstep(.40,.75,fq(q*.31+5.));
  c=mix(c,vec3(.40,.41,.42),vein*.5);
  float way=smoothstep(2.36,2.30,abs(w.x)), ln=smoothstep(.055,.035,abs(abs(w.x)-2.42));
  c=mix(c,c*1.7+vec3(.045,.045,.043),way); c=mix(c,vec3(.022,.060,.26),ln);
  c=mix(c,vec3(.010,.011,.014),seam*.9); al=c;
  fR=mix(.075,.15,r2)+.09*big+.45*seam+.04*vein; fN=(vec2(r,r2)-.5)*.005*(1.-seam);`;
export function ground2(K, scene, W, Z0, Z1) {
  for (const e of [...scene.children]) if (e.isMesh && e.material === W.floorM) { scene.remove(e); e.geometry.dispose(); const i = W.soft.indexOf(e); if (i >= 0) W.soft.splice(i, 1); }
  W.hide ||= [];
  for (const [z0, z1] of [[Z0, 150], [-130, Z1]]) { const e = floor(K.S, W, -150, 150, z0, z1, STONE, { max: 12, mix: .94 }); scene.add(e); W.soft.push(e); }
}
// ---- robots in small groups. Each group is ready for a wish that nobody has made: a ladder, a table for one, a door, three umbrellas over a stool, a stand for winners, three who polish the floor.
// They are the robots that stood about far away in the old set (no place in the rows, no violin). In the morning they walk about like all the others; umbrellas and polishers go with them
export function groups2(scene, W) {
  const C = W.crowd, F = C.P.filter(o => !o.home && !o.viol && o !== W.tom), b = new Build(); let n = 0;
  const put = (x, z, yaw, o = {}) => { const p = F[n++]; if (!p) return null; Object.assign(p, { x, z, yaw, ...o }); if (o.wL !== undefined) p.aL = o.wL; if (o.wR !== undefined) p.aR = o.wR; if (p.sol) { p.sol[0] = x; p.sol[1] = z; } return p; };
  const to = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), ALU = [.60, .62, .65], WOOD = [.30, .20, .12], WHITE = [.80, .81, .80];
  // the ladder: two hold it, one looks up to where it ends
  { const x = -15.0, z = 9.6, H = 2.9; b.color(...ALU); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.tube([V(x + sx * .26, 0, z + sz * .62), V(x + sx * .22, H, z + sz * .05)], .022, 6);
    for (let y = .3; y < H - .1; y += .29) { const q = mix(.62, .05, y / H), w = mix(.26, .22, y / H); b.tube([V(x - w, y, z + q), V(x + w, y, z + q)], .016, 5); } b.box(.52, .05, .16, x, H, z, 1); b.color(.75, .18, .10).box(.50, .012, .20, x, H + .03, z, 1);
    put(x, z + 1.12, Math.PI, { wL: 1.05, wR: 1.05, watch: 0 }); put(x, z - 1.12, 0, { wL: 1.05, wR: 1.05, watch: 0 }); put(x + .95, z - 1.5, to(x + .95, z - 1.5, x, z), { nod: -.42, watch: 0 }); }
  // the table for one: laid, with a chair pulled out, and four who wait to serve
  { const x = 15.0, z = 7.2; b.at(x, 0, z).color(...WHITE).turn([[.001, .765], [.55, .765], [.575, .75], [.60, .46], [.63, .40]], 28, 1, 1).color(...DARK).turn([[.26, 0], [.05, .04], [.04, .74]], 12, 1, 1);
    b.color(.86, .87, .86).turn([[.001, .772], [.13, .772], [.15, .782]], 20, 1, 1).at(x + .2, 0, z - .12).turn([[.03, .772], [.038, .80], [.042, .85], [.001, .852]], 12, 1, 1).at(x - .03, .0, z + .27).color(...COBALT).turn([[.022, .77], [.03, .775], [.012, .80], [.010, .96], [.001, .97]], 10, 1, 1);
    b.at(x - 1.02, 0, z, -Math.PI / 2 + .35).color(...WOOD).box(.42, .035, .42, 0, .45, 0, 1).box(.42, .46, .035, 0, .72, -.20, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.035, .45, .035, sx * .19, .225, sz * .19, 1); b.at();
    for (let i = 0; i < 4; i++) put(x + .92, z - 1.35 + i * .9, -Math.PI / 2, { wR: .85 }); }
  // the door: it stands alone and leads nowhere. Three queue in front of it
  { const x = -15.0, z = 17.0; b.color(...WHITE); for (const s of [-1, 1]) b.box(.09, 2.16, .13, x + s * .52, 1.08, z, 1); b.box(1.13, .09, .13, x, 2.20, z, 1); b.color(.16, .13, .10).box(.85, .02, .5, x, .01, z + .45, 1);
    b.at(x - .47, 0, z, .42).color(.045, .10, .36).box(.93, 2.08, .045, .465, 1.06, 0, 1).color(.02, .05, .20).box(.62, .62, .052, .465, 1.55, 0, 1).box(.62, .80, .052, .465, .68, 0, 1).color(.78, .58, .18).box(.03, .03, .13, .84, 1.05, 0, 1); b.at();
    for (let i = 0; i < 3; i++) put(x + .08, z + 1.15 + i * 1.05, Math.PI, i ? {} : { wR: .95 }); }
  // three umbrellas over a stool, in case somebody sits there, in case it rains
  const um = []; { const x = 15.0, z = 13.8; b.at(x, 0, z).color(...WOOD).turn([[.001, .44], [.17, .44], [.18, .42], [.16, .40], [.001, .40]], 18, 1, 1); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.tube([V(Math.sin(a) * .10, .40, Math.cos(a) * .10), V(Math.sin(a) * .20, 0, Math.cos(a) * .20)], .016, 6); } b.at();
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.0, px = x + Math.sin(a) * .90, pz = z + Math.cos(a) * .90, p = put(px, pz, to(px, pz, x, z), { wR: 1.0, watch: 0 }); if (p) um.push(p); } }
  // the stand for winners, and five who are ready to clap
  { const x = -5.5, z = 27.0; b.color(...WHITE); [[0, .62], [-.78, .42], [.78, .26]].forEach(([dx, h], i) => { b.box(.76, h, .70, x + dx, h / 2, z, 1); b.color(...COBALT).box(.77, .035, .71, x + dx, h - .07, z, 1).color(...WHITE); void i; });
    for (let i = 0; i < 5; i++) { const t = (i - 2) * .40, px = x + Math.sin(t) * 2.5, pz = z + Math.cos(t) * 2.5; put(px, pz, to(px, pz, x, z - 3), { wL: 1.05, wR: 1.05 }); } }
  // three who polish the floor, every night
  const po = []; for (let i = 0; i < 3; i++) { const p = put(3.3 + i * 1.15, 25.0 + i * 1.05, -Math.PI / 2, { wR: .55, watch: 0 }); if (p) po.push(p); }
  const e = b.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, side: T.DoubleSide })); scene.add(e); W.soft.push(e);
  // what they carry goes with them
  const u = new Build(); u.color(.10, .09, .09).tube([V(0, -.10, 0), V(0, .95, 0)], .011, 6).color(1, 1, 1).sheet(24, 6, (s, v) => { const a = s * TAU, r = v * .62 * (1 - .06 * Math.abs(Math.sin(a * 4)) * v); return [Math.sin(a) * r, .95 - .25 * v * v, Math.cos(a) * r]; });
  const q = new Build(); q.color(...ALU).tube([V(-.22, .74, .50), V(-.16, .10, .96)], .014, 6).color(...DARK).at(-.16, 0, .98).turn([[.27, .0], [.27, .05], [.10, .09], [.001, .10]], 20, 1, 1).color(.72, .70, .62).turn([[.285, .0], [.285, .018]], 20, 1, 1); q.at();
  const hm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide }), mu = new T.InstancedMesh(u.geo(), hm, Math.max(1, um.length)), mp = new T.InstancedMesh(q.geo(), hm, Math.max(1, po.length)), M = new T.Matrix4(), col = new T.Color();
  [[.05, .12, .42], [.78, .78, .76], [.50, .09, .07]].forEach((c, i) => { if (i < um.length) mu.setColorAt(i, col.setRGB(...c)); }); for (let i = 0; i < po.length; i++) mp.setColorAt(i, col.setRGB(1, 1, 1));
  for (const m of [mu, mp]) { m.castShadow = m === mu; m.frustumCulled = false; scene.add(m); W.soft.push(m); }
  W.up.push(() => {
    um.forEach((o, i) => { const a = o.aR, s = Math.sin(o.yaw), c = Math.cos(o.yaw), f = Math.sin(a) * .60 + .20, h = 1.16 - Math.cos(a) * .60, k = o.on ? 1 : 1e-4; M.makeRotationY(o.yaw).scale(V(k, k, k)).setPosition(o.x - c * .22 + s * f, o.y + h * o.k + .05, o.z + s * .22 + c * f); mu.setMatrixAt(i, M); });
    po.forEach((o, i) => { const k = o.on ? 1 : 1e-4; M.makeRotationY(o.yaw).scale(V(k, k, k)).setPosition(o.x, o.y, o.z); mp.setMatrixAt(i, M); });
    mu.instanceMatrix.needsUpdate = mp.instanceMatrix.needsUpdate = true;
  });
  return [e, mu, mp];
}
// ---- everything together. Called by wish.js after K.done(); gives back the place
export async function city2({ K, scene, W, D, Z0, Z1, SUN }) {
  const grey = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); grey.needsUpdate = true;
  const U = W.U2 = { tSky: { value: grey }, skyRot: { value: new T.Matrix3() }, skyTint: { value: new T.Vector3(1, 1, 1) }, skyLow: { value: new T.Vector3(.1, .1, .1) }, sunD: { value: SUN.clone().normalize() }, win: { value: W.win.color }, skyK: { value: .3 }, skyKnee: { value: .5 }, sunK: { value: 0 } };
  const keep = new Set(towers2(scene, W, W.L2 || [], U));
  ground2(K, scene, W, Z0, Z1);
  keep.add(groups2(scene, W)[0]);
  try { clutter2('wish', { scene, W }); } catch (e) { console.warn('wish2: the small things were not made', e); }
  // the mirror of the floor shows the sky, the towers, the robots, Noon, the ship, the planet and the hero. Everything else is left out of it for this one pass (it stands on grass, is under the water, or is too small to count).
  // Never put these things into W.hide: the mirror switches everything in that list ON again afterwards, also what the story keeps hidden
  { const n = W.crowd.P.length, off = [], r0 = W.reflect, stay = e => e.isLight || keep.has(e) || e.renderOrder === -1 || e === W.noon?.root || e === W.lum || e === W.planet || e === W.eyeP?.root || (e.isInstancedMesh && e.count === n);
    W.reflect = cam => { off.length = 0; for (const e of scene.children) if (e.visible && !stay(e)) { e.visible = false; off.push(e); } r0(cam); for (const e of off) e.visible = true; }; }
  // the light: the sky of the photograph follows the dawn, and the glass shows the same sky
  const A = AIR2, v3 = (t, a, b, d) => t.set(mix(a[0], b[0], d), mix(a[1], b[1], d), mix(a[2], b[2], d));
  const dawn2 = () => { const d = smooth(0, 1, clamp(W.dawn)), L = scene.userData.look2, su = L && typeof L === 'object' ? L.sky?.material?.uniforms : null, k = mix(A.k[0], A.k[1], d), see = mix(A.see[0], A.see[1], d);
    v3(U.skyTint.value, A.tintN, A.tintD, d); v3(U.skyLow.value, A.lowN, A.lowD, d); U.skyK.value = k; U.skyKnee.value = mix(A.knee[0], A.knee[1], d); U.sunK.value = d;
    if (su?.tSky) { U.tSky.value = su.tSky.value; U.skyRot.value.copy(su.rot.value); su.k.value = k; su.knee.value = U.skyKnee.value; su.see.value = see; su.halo.value = mix(A.halo[0], A.halo[1], d); su.tint.value.copy(U.skyTint.value); su.low.value.copy(U.skyLow.value); }
    if (L && typeof L === 'object') L.id = W.dawn > .5 ? 'wish_am' : 'wish'; };
  const a0 = W.applyDawn; W.applyDawn = () => { a0(); dawn2(); }; const bake = D.bake; D.bake = (...a) => { dawn2(); return bake.apply(D, a); }; dawn2();
  return D;
}
