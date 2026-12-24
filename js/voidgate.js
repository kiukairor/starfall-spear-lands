// The Void Gate's stone and bronze. loadVoidGate() runs once, before Pyra or the last flight is built; js/gate.js uses it.
const GATE_LIB = {};
async function loadVoidGate() {
  if (GATE_LIB.near || !window.SF_ASSETS || !SF_ASSETS.gate) return;
  const g = await parseGlb('gate'); g.scene.traverse(o => { if (o.isMesh) GATE_LIB[o.name.replace('gate_', '')] = o; });
}
// u: the uniforms makeGate() already has (T, open, heat, lit, glow). The carved lines glow with them, and the void lights the inside of the ring.
function gateMaterial(u, ring) {
  const m = GATE_LIB.near.material.clone(); m.color.set('#8a7c74'); m.roughness = 1; m.metalness = 0; // mood: basalt with ember seams
  m.emissive.set('#000000'); m.envMapIntensity = 0.8; m.fog = !ring; if (ring) m.defines.NO_HILL = '';
  for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 8;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { gT: u.T, gOpen: u.open, gHeat: u.heat, gGlow: u.glow });
    s.vertexShader = 'varying vec3 vG, vGn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position; vGn = normal;');
    s.fragmentShader = 'varying vec3 vG, vGn; uniform float gT, gOpen, gHeat, gGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `{
      float cut = texture2D(emissiveMap, vUv).r, run = 0.62 + 0.38 * sin(${ring ? 'atan(vG.y, vG.x) * 3.0 - gT * 0.9 + length(vG.xy) * 0.35' : 'vG.y * 0.30 - gT * 0.8'});
      totalEmissiveRadiance += mix(vec3(1.0, 0.62, 0.24), vec3(1.0, 0.10, 0.20), gHeat) * cut * (0.35 + 2.4 * gOpen + 1.6 * gGlow) * run;
      ${ring ? `float r = length(vG.xy), k = smoothstep(42.0, 29.0, r) * max(0.0, 0.25 + 0.75 * dot(normalize(vGn), vec3(-vG.xy / max(r, 1.0), 0.35)));
      totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.45, 0.75, 1.3), vec3(1.0, 0.20, 0.85), gHeat) * k * (0.22 + 2.2 * gOpen);` : ''} }`);
  };
  m.customProgramCacheKey = () => 'voidgate' + !!ring; return m;
}
// Adds the ring to the group g of makeGate(). R0: its inner radius (30 on Pyra). far: distance in metres from which the light version is drawn (for a ring of 30 m).
function gateBody(g, u, R0 = 30, far = 190) {
  if (!GATE_LIB.near) return null;
  const l = new THREE.Group(), m = gateMaterial(u, true), v = new THREE.Vector3(), [a, b] = ['near', 'far'].map(k => { const o = new THREE.Mesh(GATE_LIB[k].geometry, m); o.frustumCulled = false; l.add(o); return o; });
  // The level follows the distance measured in gate sizes, so it is right for the small ring, the big one and the one in the sky.
  l.isLOD = l.autoUpdate = true; l.update = c => { a.visible = v.setFromMatrixPosition(l.matrixWorld).distanceTo(c.position) < far * l.matrixWorld.getMaxScaleOnAxis(); b.visible = !a.visible; };
  l.scale.setScalar(R0 / 30); g.add(l); return l;
}
// The six watch-stones as one mesh; put it at (GATE.x, 0, GATE.z).
function gateStones(u) {
  if (!GATE_LIB.stones) return null;
  const o = new THREE.Mesh(GATE_LIB.stones.geometry, gateMaterial(u, false)); o.frustumCulled = false; o.userData.landmark = true; return o;
}
