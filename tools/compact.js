// Make a small GLB holding only the skeleton and the chosen animations of a glTF animation library.
// Keeps rotation tracks for every bone and translation for the hips; drops meshes and scale tracks.
const fs = require('fs'), path = require('path');
const [src, out, keepList] = process.argv.slice(2);
const j = JSON.parse(fs.readFileSync(src, 'utf8'));
const bin = fs.readFileSync(path.join(path.dirname(src), j.buffers[0].uri));
const keep = new Set(keepList.split(','));
const hips = j.nodes.findIndex(n => n.name === 'DEF-hips');
const chunks = []; let off = 0;
const accessors = [], bufferViews = [];
function copyAccessor(i) {
  const a = j.accessors[i], bv = j.bufferViews[a.bufferView];
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType] * comps;
  const start = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const stride = bv.byteStride || size;
  const buf = Buffer.alloc(a.count * size);
  for (let k = 0; k < a.count; k++) bin.copy(buf, k * size, start + k * stride, start + k * stride + size);
  while (off % 4) { chunks.push(Buffer.alloc(1)); off++; }
  bufferViews.push({ buffer: 0, byteOffset: off, byteLength: buf.length });
  chunks.push(buf); off += buf.length;
  const na = { bufferView: bufferViews.length - 1, componentType: a.componentType, count: a.count, type: a.type };
  if (a.min) na.min = a.min; if (a.max) na.max = a.max;
  accessors.push(na);
  return accessors.length - 1;
}
const animations = [];
for (const an of j.animations) {
  if (!keep.has(an.name)) continue;
  const samplers = [], channels = [];
  for (const c of an.channels) {
    const p = c.target.path;
    if (p === 'scale' || (p === 'translation' && c.target.node !== hips)) continue;
    const s = an.samplers[c.sampler];
    samplers.push({ input: copyAccessor(s.input), output: copyAccessor(s.output), interpolation: s.interpolation || 'LINEAR' });
    channels.push({ sampler: samplers.length - 1, target: c.target });
  }
  animations.push({ name: an.name, samplers, channels });
}
const nodes = j.nodes.map(n => { const m = Object.assign({}, n); delete m.mesh; delete m.skin; return m; });
const g = { asset: { version: '2.0', generator: 'starfall compact.js' }, scene: 0, scenes: j.scenes, nodes, animations, accessors, bufferViews, buffers: [{ byteLength: off }] };
const missing = [...keep].filter(k => !animations.find(a => a.name === k));
if (missing.length) console.log('missing', missing);
let json = Buffer.from(JSON.stringify(g)); while (json.length % 4) json = Buffer.concat([json, Buffer.from(' ')]);
let data = Buffer.concat(chunks); while (data.length % 4) data = Buffer.concat([data, Buffer.alloc(1)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + data.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4E4F534A, 4);
const dh = Buffer.alloc(8); dh.writeUInt32LE(data.length, 0); dh.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([head, jh, json, dh, data]));
console.log(out, animations.length, 'clips', (fs.statSync(out).size / 1e6).toFixed(2), 'MB');
