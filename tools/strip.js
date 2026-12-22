// Remove animations from a GLB and drop the binary data only they used.
const fs = require('fs');
const [src, out] = process.argv.slice(2);
const b = fs.readFileSync(src);
const jl = b.readUInt32LE(12);
const j = JSON.parse(b.slice(20, 20 + jl).toString());
const binStart = 20 + jl + 8, bin = b.slice(binStart, binStart + b.readUInt32LE(20 + jl));
delete j.animations;
// accessors still used
const usedAcc = new Set();
for (const m of j.meshes || []) for (const p of m.primitives) {
  Object.values(p.attributes).forEach(a => usedAcc.add(a)); if (p.indices != null) usedAcc.add(p.indices);
  for (const t of p.targets || []) Object.values(t).forEach(a => usedAcc.add(a));
}
for (const s of j.skins || []) if (s.inverseBindMatrices != null) usedAcc.add(s.inverseBindMatrices);
const accMap = {}, accessors = [];
[...usedAcc].sort((a, b) => a - b).forEach(i => { accMap[i] = accessors.length; accessors.push(j.accessors[i]); });
const usedBv = new Set(accessors.map(a => a.bufferView).filter(x => x != null));
for (const im of j.images || []) if (im.bufferView != null) usedBv.add(im.bufferView);
const bvMap = {}, bufferViews = [], chunks = []; let off = 0;
[...usedBv].sort((a, b) => a - b).forEach(i => {
  const bv = j.bufferViews[i];
  while (off % 4) { chunks.push(Buffer.alloc(1)); off++; }
  const data = bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
  bvMap[i] = bufferViews.length;
  bufferViews.push(Object.assign({}, bv, { byteOffset: off }));
  chunks.push(data); off += data.length;
});
accessors.forEach(a => { if (a.bufferView != null) a.bufferView = bvMap[a.bufferView]; });
for (const im of j.images || []) if (im.bufferView != null) im.bufferView = bvMap[im.bufferView];
for (const m of j.meshes || []) for (const p of m.primitives) {
  for (const k in p.attributes) p.attributes[k] = accMap[p.attributes[k]];
  if (p.indices != null) p.indices = accMap[p.indices];
  for (const t of p.targets || []) for (const k in t) t[k] = accMap[t[k]];
}
for (const s of j.skins || []) if (s.inverseBindMatrices != null) s.inverseBindMatrices = accMap[s.inverseBindMatrices];
j.accessors = accessors; j.bufferViews = bufferViews; j.buffers = [{ byteLength: off }];
let json = Buffer.from(JSON.stringify(j)); while (json.length % 4) json = Buffer.concat([json, Buffer.from(' ')]);
let data = Buffer.concat(chunks); while (data.length % 4) data = Buffer.concat([data, Buffer.alloc(1)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + data.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4E4F534A, 4);
const dh = Buffer.alloc(8); dh.writeUInt32LE(data.length, 0); dh.writeUInt32LE(0x004E4942, 4);
fs.writeFileSync(out, Buffer.concat([head, jh, json, dh, data]));
console.log(out, (fs.statSync(src).size / 1e6).toFixed(2), '->', (fs.statSync(out).size / 1e6).toFixed(2), 'MB');
