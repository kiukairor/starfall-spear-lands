// Trees of the worlds: several shapes per kind, three levels each (near, middle, a picture for the distance).
// One atlas and one material per world, alpha-tested, no blending. Works with buildDecor and streamDecor as they are:
// js/world.js plants them where it planted the older ones.
const TREE_SETS = [
  // planet and kind of the THEMES tables: the packed GLB, the name of its shapes and how often each stands there (fiftieths of the places)
  { planet: 'glacius', kind: 'snowpine', glb: 'pines', name: 'pine', shapes: { a: 18, b: 17, c: 12, d: 3 }, cold: 1 },
  { planet: 'haven', kind: 'tree', glb: 'haven_trees', name: 'haven', shapes: { a: 20, b: 14, c: 16 }, tone: [0.40, 0.46, 0.35], bark: [0.36, 0.34, 0.31] },
  { planet: 'haven', kind: 'pine', glb: 'haven_trees', name: 'haven', shapes: { b: 25, c: 25 }, tone: [0.40, 0.46, 0.35], bark: [0.36, 0.34, 0.31] },
  { planet: 'verdant', kind: 'tree', glb: 'verdant_trees', name: 'verdant', shapes: { a: 25, b: 25 }, tone: [0.74, 0.76, 0.70] },
  { planet: 'verdant', kind: 'palm', glb: 'verdant_trees', name: 'verdant', shapes: { c: 30, d: 20 }, tone: [0.50, 0.55, 0.46] },
]; // a set whose GLB is not packed is left out, and the old trees stay
const TREE_NEAR = 19.7, TREE_MID = 43, TREE_FAR = 115; // metres, times the "far" of the quality level
const TREE_BLEND = [1.3, 2.3]; // no tree pops: around these distances one level dissolves into the next (half width), and for a little longer both are drawn, because the lists are only made anew after a metre
const DECOR_MIN = {};
const TREE_LIB = {}; // glb name: { mesh name: geometry, material }

async function loadWorldTrees() {
  for (const key of new Set(TREE_SETS.map(s => s.glb))) {
    if (!window.SF_ASSETS || !SF_ASSETS[key] || TREE_LIB[key]) continue;
    const g = await parseGlb(key), lib = {}; let m = null;
    g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (o.isMesh) { lib[o.name] = o.geometry; m = m || o.material; } });
    const { cold, tone, bark } = TREE_SETS.find(s => s.glb === key);
    lib.farMaterial = treeMaterial(m.clone(), cold, tone, true, bark); lib.material = treeMaterial(m, cold, tone, false, bark); TREE_LIB[key] = lib;
  }
  for (const set of TREE_SETS) set.far = set.far || farTrees(set);
}

// The distance pictures of all shapes of a kind in one geometry, one draw: each point knows which share of the places it stands for.
function farTrees(set) {
  const lib = TREE_LIB[set.glb]; if (!lib) return null;
  const size = { position: 3, normal: 3, uv: 2, color: 3, share: 2 }, out = {}, index = []; let s = 0, base = 0;
  for (const k in size) out[k] = [];
  for (const k in set.shapes) {
    const g = lib[`${set.name}_${k}_2`], n = g.attributes.position.count, e = s + set.shapes[k];
    for (let i = 0; i < n; i++) { for (const q of ['position', 'normal', 'uv', 'color']) for (let j = 0; j < size[q]; j++) out[q].push(g.attributes[q]['get' + 'XYZ'[j]](i)); out.share.push(s, e); }
    for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i));
    base += n; s = e;
  }
  const g = new THREE.BufferGeometry(); for (const k in size) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], size[k])); g.setIndex(index); return g;
}

// Light on leaves and needles: normals point out of the crown on both sides of a card, light comes through, no two trees are
// the same green (snow and bark stay as they are), and thin needles do not vanish in the distance.
function treeMaterial(m, cold, tone, far, bark) { // bark: how dark everything is that is not a green leaf: trunks, yellow leaves
  const t = (tone || [1, 1, 1]).map(v => v.toFixed(3)).join(', ');
  Object.assign(m, { alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, vertexColors: true, envMapIntensity: 0.6 });
  if (m.map) m.map.anisotropy = 4;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, LEAF);
    sh.vertexShader = (far ? 'attribute vec2 share;\n' : 'attribute float lvl;\n') + 'varying float vLeafV, vBig; varying vec2 vKeep; uniform float uTreeFar;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLeafV = 0.5; vBig = 0.0; vKeep = vec2(0.0, 1.0); // the share of the dots of this level: from, to
      #ifdef USE_INSTANCING
        vLeafV = fract(sin(dot(floor(instanceMatrix[3].xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453);
        vBig = smoothstep(1.9, 2.8, length(instanceMatrix[0].xyz)); // mood: an elder, three times the size, and so are its leaves
        float td = distance(instanceMatrix[3].xz, cameraPosition.xz) / uTreeFar, tn = 1.0 - smoothstep(${(TREE_NEAR - TREE_BLEND[0]).toFixed(2)}, ${(TREE_NEAR + TREE_BLEND[0]).toFixed(2)}, td), tm = 1.0 - smoothstep(${(TREE_MID - TREE_BLEND[0]).toFixed(2)}, ${(TREE_MID + TREE_BLEND[0]).toFixed(2)}, td);
        vKeep = ${far ? 'vec2(tm, 1.0)' : 'lvl < 0.5 ? vec2(0.0, tn) : vec2(tn, tm)'};
        ${far ? 'vec2 cell = floor(instanceMatrix[3].xz * 8.0); float at = mod(cell.x * 7.0 + cell.y * 13.0, 50.0); if (at < share.x - 0.5 || at > share.y - 0.5) transformed = vec3(0.0);' : ''}
      #endif`);
    sh.fragmentShader = 'uniform float uLeafNear, uTrunkNear; uniform vec3 uLeafSky, uLeafSun, uLeafDir, uLeafTone; varying float vLeafV, vBig; varying vec2 vKeep;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 tx = dFdx(vUv) * 1024.0, ty = dFdy(vUv) * 1024.0; diffuseColor.a *= 1.0 + 0.3 * max(0.0, 0.5 * log2(max(dot(tx, tx), dot(ty, ty)))); }`)
      .replace('#include <color_fragment>', `float leafy = smoothstep(0.0, 0.015, diffuseColor.g - diffuseColor.r) * (1.0 - smoothstep(0.22, 0.45, diffuseColor.r)), thin = max(leafy, ${cold ? '0.0' : 'smoothstep(0.50, 0.75, (diffuseColor.r - diffuseColor.b) / max(diffuseColor.r, 0.001)) * smoothstep(0.02, 0.10, diffuseColor.g)'}); // thin: light comes through, also through a yellow leaf${bark ? `
        { vec3 q = diffuseColor.rgb; float gold = (1.0 - leafy) * smoothstep(0.35, 0.65, (q.r - q.b) / max(q.r, 0.001)) * smoothstep(0.02, 0.10, q.g); diffuseColor.rgb = mix(q, mix(vec3(0.17, 0.17, 0.08), vec3(0.23, 0.15, 0.065), vLeafV) * (0.2 + 1.1 * dot(q, vec3(0.3, 0.6, 0.1))), gold * 0.88); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.40, 0.36), smoothstep(0.66, 0.86, q.r / max(q.g, 0.001)) * smoothstep(0.30, 0.50, (q.r - q.b) / max(q.r, 0.001))); } // no birch is a lamp: dry olive and a little rust` : ''}
        #include <color_fragment>
        diffuseColor.rgb *= mix(vec3(${(bark || [1, 1, 1]).map(v => v.toFixed(3)).join(', ')}), vec3(${t}) * mix(${cold ? 'vec3(0.56, 0.90, 0.92), vec3(0.84, 1.04, 0.92)' : bark ? 'vec3(0.68, 0.80, 0.78), vec3(0.86, 0.84, 0.68)' : 'vec3(0.76, 0.88, 0.84), vec3(1.26, 1.08, 0.80)'}, vLeafV), leafy); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.56, 0.42) * (0.65 + 0.35 * smoothstep(5.0, 18.0, length(vViewPosition))), vBig * leafy);${cold ? ' diffuseColor.rgb *= uLeafTone;' : ''}`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', far
        // A flat picture has no side of its own: it is lit like the crown it shows, up and towards whoever looks at it. (Its own normal could point at a sun behind it, and the tree went white.)
        ? 'normal = normalize(normalize(vViewPosition) * 0.62 + (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * 0.55);' : ''))
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        { float nd = length(vViewPosition), dots = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); float ln = uLeafNear * (1.0 + 2.6 * vBig); if (nd < ln && dots > smoothstep(0.45, 1.0, nd / ln)) discard; if (leafy < 0.5 && dots > smoothstep(0.80, 0.94, vViewPosition.z / max(uTrunkNear, 0.001))) discard; if (dots < vKeep.x || dots >= vKeep.y && vKeep.y < 1.0) discard; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = max(roughnessFactor, mix(0.8, 1.0, vBig));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 lv = (vec4(-normalize(vViewPosition), 0.0) * viewMatrix).xyz; float bk = pow(max(dot(lv, uLeafDir), 0.0), 3.0);
          totalEmissiveRadiance += diffuseColor.rgb * mix(uLeafSky * 0.35, ${cold ? 'uLeafSky * 0.8 + uLeafSun * bk * vec3(0.25, 0.34, 0.3)' : '(uLeafSky + uLeafSun * bk * 0.6) * vec3(1.05, 1.0, 0.7)'}, leafy); }${far ? `
        #ifdef LITE
          totalEmissiveRadiance += diffuseColor.rgb * uLeafSun * vec3(1.15, 1.0, 0.55) * 0.4 * leafy; // LIGHT: the flat pictures stand closer there, beside real crowns with the sun on them
        #endif` : ''}`); leafShade(sh, 'thin');
  };
  // Ours: snow in low sun is warm white, not sand.
  if (cold) { const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>', `{ float sw = smoothstep(0.30, 0.55, min(diffuseColor.r, diffuseColor.b)) * (1.0 - leafy), l = dot(outgoingLight, vec3(0.3, 0.55, 0.15)); outgoingLight = mix(outgoingLight, l * mix(vec3(0.94, 1.0, 1.10), vec3(1.06, 1.0, 0.94), smoothstep(-0.05, 0.25, outgoingLight.r - outgoingLight.b)), sw * 0.72); }
      #include <output_fragment>`); }; }
  m.customProgramCacheKey = () => 'tree' + !!cold + !!far + !!bark + t;
  return m;
}

// Which shape stands at a place: always the same one, without storing anything.
function treeShape(set, d) {
  const x = Math.floor(Math.fround(d.x / PX) * 8), z = Math.floor(Math.fround(d.y / PX) * 8), r = (((x * 7 + z * 13) % 50) + 50) % 50;
  let s = 0; const names = Object.keys(set.shapes);
  for (const k of names) if (r < (s += set.shapes[k])) return k;
  return names[0];
}

// Called by buildDecor with its lists: every kind that has a tree set is replaced by its shapes (near, middle) and one far list.
function treeKinds(by) {
  for (const set of TREE_SETS) {
    const lib = TREE_LIB[set.glb], list = by[set.kind], old = DECOR_DEFS[set.kind];
    if (set.planet !== G.planet.id || !lib || !list || !set.far) continue; // still loading: the old trees stand until the version changes
    const put = (id, items, geometry, material, level) => {
      if (!items.length) return;
      DECOR_DEFS[id] = DECOR_DEFS[id] || { tall: old.tall, collide: old.collide, shadow: level < 2, parts: [{ geometry, material, inst: false, shade: 'none', leaves: true }] };
      const b = TREE_BLEND[1]; DECOR_MIN[id] = [0, TREE_NEAR - b, TREE_MID - b][level]; DECOR_FAR[id] = [TREE_NEAR + b, TREE_MID + b, TREE_FAR][level];
      if (level < 2 && !geometry.attributes.lvl) geometry.setAttribute('lvl', new THREE.BufferAttribute(new Uint8Array(geometry.attributes.position.count).fill(level), 1));
      by[id] = items;
    };
    delete by[set.kind];
    const id = `${set.name}_${set.kind}`;
    for (const s in set.shapes) { const items = list.filter(d => treeShape(set, d) === s); for (let l = 0; l < 2; l++) put(`${id}_${s}${l}`, items, lib[`${set.name}_${s}_${l}`], lib.material, l); }
    put(`${id}_far`, list, set.far, lib.farMaterial, 2);
  }
}
