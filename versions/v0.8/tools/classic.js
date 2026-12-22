// Turn a three.js example ES module into a classic script that reads from / writes to the global THREE.
const fs = require('fs');
const [src, out, ns] = process.argv.slice(2);
let s = fs.readFileSync(src, 'utf8');
s = s.replace(/import\s*\{([^}]*)\}\s*from\s*'three';/, (m, names) => `const {${names}} = THREE;`);
s = s.replace(/import\s*\{([^}]*)\}\s*from\s*'\.\.\/utils\/BufferGeometryUtils\.js';/, (m, names) => `const {${names}} = THREE.BufferGeometryUtils;`);
s = s.replace(/^export function /mg, 'function ');
s = s.replace(/export\s*\{([^}]*)\};?\s*$/, (m, names) => {
  const list = names.split(',').map(x => x.trim()).filter(Boolean);
  return ns ? `THREE.${ns} = { ${list.join(', ')} };\n` : list.map(n => `THREE.${n} = ${n};`).join('\n') + '\n';
});
if (/^\s*(import|export)\b/m.test(s)) throw new Error('module syntax left in ' + src);
fs.writeFileSync(out, `// three.js r149 ${src.split('/').pop().replace('.mjs', '.js')} (MIT), converted to a classic script.\n(function () {\n${s}\n})();\n`);
