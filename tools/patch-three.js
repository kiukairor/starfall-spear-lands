// Small changes to vendor/three.min.js (r149), kept here so they can be made again on a fresh copy: node tools/patch-three.js
// 1. Shader programs are started together and asked for their details only when first drawn, so a graphics card can compile many at once.
// 2. See-through things with two sides are drawn once, not twice with a new program look-up each time.
// 4. A thing seen from the front only and one seen from both sides share a program: for a front the text says "times one". Only the back alone (flipSided) keeps its own.
// 3. Layer 2 means "only casts a shadow": simple stand-ins can throw the shadow of something detailed.
const fs = require('fs'), path = require('path'), f = path.join(__dirname, '../vendor/three.min.js');
let s = fs.readFileSync(f, 'utf8');
const swap = (a, b, n = 1) => { const k = s.split(a).length - 1; if (k !== n) { if (s.includes(b)) { console.log('already done:', b.slice(0, 60)); return; } throw new Error(`expected ${n}, found ${k}: ${a}`); } s = s.split(a).join(b); };
swap('const d=h.getUniforms(),m=rs.seqWithValue(d.seq,u);return n.currentProgram=h,n.uniformsList=m,h}', 'return n.currentProgram=h,n.uniformsList=null,n.sfUniforms=u,h}');
swap('rs.upload(_t,_.uniformsList,R,Q)', 'rs.upload(_t,_.uniformsList||(_.uniformsList=rs.seqWithValue(_.currentProgram.getUniforms().seq,_.sfUniforms)),R,Q)', 2);
swap('this.forceSinglePass=!1', 'this.forceSinglePass=!0');
swap('doubleSided:2===s.side', 'doubleSided:1!==s.side');
const m = s.match(/function y\((\w),(\w),(\w),(\w),(\w)\)\{if\(!1===\1\.visible\)return;if\(\1\.layers\.test\(\2\.layers\)/);
if (m) s = s.replace(m[0], m[0].replace(`${m[1]}.layers.test(${m[2]}.layers)`, `(${m[1]}.layers.test(${m[2]}.layers)||4&${m[1]}.layers.mask)`)); else console.log('shadow test:', /\|\|4&/.test(s) ? 'already done' : 'NOT FOUND');
if (!s.includes('Changed for Starfall')) s = s.replace(/^\/\*\*/, '/* Changed for Starfall, see tools/patch-three.js */\n/**');
fs.writeFileSync(f, s);
